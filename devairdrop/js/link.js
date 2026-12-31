// The direct link between the two pages: finds the other side through the pairing service, then connects over WebRTC.
//
// The joiner says "hello" until it is connected. The host answers with an offer, so there is always one side that
// asks and one side that offers. The same hello also repairs a link that broke.

import { randomToken } from './bytes.js';
import { deriveKey, seal, unseal } from './crypto.js';
import { SignalChannel } from './signal.js';
import { createJoiner, decodeChunk, parseMessage, splitText } from './protocol.js';

const HELLO_GAP_MS = 2_000; // Never ask more often than this.
const ATTEMPT_MS = 12_000; // Give one attempt this long before starting over.
const BLIP_MS = 4_000; // Short network hiccups heal by themselves.
const KEEP_PLACE_MS = 20_000; // A phone that dropped out keeps its place this long.
const ICE_BATCH_MS = 200;

export const helloDelay = (elapsed) => {
  if (elapsed < 30_000) return 2_500;
  return elapsed < 120_000 ? 5_000 : 10_000;
};

const isToken = (value) => typeof value === 'string' && /^[\w-]{8,64}$/.test(value);

export class Link {
  #options;
  #session = randomToken(16);
  #key = null;
  #signal = null;
  #closed = false;
  #inOrder = Promise.resolve();
  #outOrder = Promise.resolve();
  #counter = 0;
  #seen = new Map();

  #peer = null; // { id, session }
  #attempt = null; // The current RTCPeerConnection and everything that belongs to it.
  #up = false;
  #upAt = 0;
  #lostAt = 0;
  #wasUp = false;
  #left = false;
  #busy = false;
  #heard = false;
  #since = 0;
  #lastHello = 0;
  #helloTimer = 0;

  /** options: { role, id, secret, config, onChange(), onUp(), onMessage(msg), onChunk(chunk), onBye(left) } */
  constructor(options) {
    this.#options = options;
    this.#since = options.role === 'joiner' ? Date.now() : 0;
    this.#begin();
  }

  /** 'up', 'busy', 'lost', 'connecting', 'waiting' or 'offline' */
  get status() {
    if (this.#up) return 'up';
    if (this.#busy) return 'busy';
    if (this.#wasUp) return 'lost';
    if (this.#heard) return 'connecting';
    return this.#signal?.joined ? 'waiting' : 'offline';
  }

  /** How long we have been trying to connect, in ms. */
  get trying() {
    return this.#up || !this.#since ? 0 : Date.now() - this.#since;
  }

  get heard() { return this.#heard; }

  get online() { return Boolean(this.#signal?.joined); }

  get dataChannel() { return this.#up ? this.#attempt.data : null; }

  say(message) {
    if (!this.#up) return false;
    try {
      for (const piece of splitText(JSON.stringify(message))) this.#attempt.ctl.send(piece);
      return true;
    } catch {
      return false;
    }
  }

  wake() {
    this.#signal?.wake();
    if (this.#options.role === 'joiner' && !this.#up) this.#hello();
  }

  /** `left`: the person ended the link on purpose. Otherwise the page is only going away, maybe to reload. */
  close(left) {
    if (this.#closed) return;
    this.say({ t: 'bye', left });
    this.#closed = true;
    this.#up = false;
    clearTimeout(this.#helloTimer);
    this.#signal?.close();
    const attempt = this.#attempt;
    this.#attempt = null;
    // Give the goodbye a moment to go out.
    if (attempt) setTimeout(() => shut(attempt), 250);
  }

  async #begin() {
    const { config, secret, role } = this.#options;
    this.#key = await deriveKey(secret);
    if (this.#closed) return;
    this.#signal = new SignalChannel({
      url: config.supabaseUrl,
      key: config.supabaseKey,
      room: secret.room,
      onMessage: (payload) => this.#receive(payload),
      onState: (joined) => {
        if (joined && role === 'joiner' && !this.#up) this.#hello();
        this.#changed();
      },
    });
  }

  #changed() {
    if (!this.#closed) this.#options.onChange();
  }

  // Pairing messages

  #send(body) {
    this.#counter += 1;
    const numbered = { ...body, n: this.#counter };
    this.#outOrder = this.#outOrder
      .then(() => seal(this.#key, this.#options.role, this.#session, numbered))
      .then((sealed) => { if (!this.#closed) this.#signal.send(sealed); })
      .catch(() => {});
  }

  #receive(payload) {
    const other = this.#options.role === 'host' ? 'joiner' : 'host';
    this.#inOrder = this.#inOrder
      .then(() => unseal(this.#key, other, payload))
      .then((opened) => { if (opened && !this.#closed && this.#isNew(opened)) return this.#handle(opened); })
      .catch(() => {}); // A broken attempt is replaced by the next hello.
  }

  /** Messages are numbered, so an old one that is played back is ignored. */
  #isNew({ session, body }) {
    if (!Number.isSafeInteger(body.n) || body.n <= (this.#seen.get(session) ?? 0)) return false;
    this.#seen.delete(session);
    this.#seen.set(session, body.n);
    if (this.#seen.size > 50) this.#seen.delete(this.#seen.keys().next().value);
    return true;
  }

  async #handle({ session, body }) {
    if (this.#options.role === 'host') {
      if (body.t === 'hello' && isToken(body.id)) await this.#onHello(session, body);
      else if (body.to !== this.#session || session !== this.#peer?.session) return;
      else if (body.t === 'answer') await this.#onAnswer(body);
      else if (body.t === 'ice') await this.#onIce(body);
      return;
    }
    if (body.to !== this.#session) return;
    if (body.t === 'offer') await this.#onOffer(session, body);
    else if (body.t === 'ice' && session === this.#peer?.session) await this.#onIce(body);
    else if (body.t === 'busy' && !this.#up && !this.#busy) {
      this.#busy = true;
      this.#changed();
    }
  }

  // Joiner

  #hello() {
    clearTimeout(this.#helloTimer);
    if (this.#closed || this.#up || this.#options.role !== 'joiner') return;
    const now = Date.now();
    const early = this.#lastHello + HELLO_GAP_MS - now;
    if (early > 0) {
      this.#helloTimer = setTimeout(() => this.#hello(), early);
      return;
    }
    if (this.online) {
      this.#lastHello = now;
      this.#send({ t: 'hello', id: this.#options.id, c: this.#attempt?.c ?? '' });
    }
    this.#helloTimer = setTimeout(() => this.#hello(), this.#busy ? 5_000 : helloDelay(now - this.#since));
  }

  async #onOffer(session, body) {
    if (!isToken(body.c) || !Number.isInteger(body.g) || typeof body.sdp !== 'string') return;
    if (this.#up && session !== this.#peer.session) return;
    this.#peer = { id: '', session };
    this.#heard = true;
    this.#busy = false;
    let attempt = this.#attempt;
    if (attempt?.c !== body.c) attempt = this.#newAttempt(body.c);
    else if (body.g < attempt.g) return;
    else if (body.g === attempt.g && attempt.pc.localDescription) {
      this.#describe(attempt, 'answer'); // Our first answer got lost.
      return;
    }
    attempt.g = body.g;
    this.#changed();
    await attempt.pc.setRemoteDescription({ type: 'offer', sdp: body.sdp });
    await this.#addWaiting(attempt);
    await attempt.pc.setLocalDescription(await attempt.pc.createAnswer());
    this.#describe(attempt, 'answer');
  }

  // Host

  async #onHello(session, body) {
    const now = Date.now();
    const attempt = this.#attempt;
    if (this.#peer && this.#peer.id !== body.id) {
      if (this.#up || (this.#wasUp && !this.#left && now - this.#lostAt < KEEP_PLACE_MS)) {
        this.#send({ t: 'busy', to: session });
        return;
      }
      if (attempt && now - attempt.at < ATTEMPT_MS) return; // One phone at a time.
    }
    if (!this.#heard) {
      this.#heard = true;
      this.#since ||= now;
      this.#changed();
    }
    const samePeer = this.#peer?.session === session;
    this.#peer = { id: body.id, session };
    if (!samePeer || !attempt) {
      await this.#freshOffer();
      return;
    }
    if (this.#up && now - this.#upAt < BLIP_MS) return; // It is just about to notice.
    const age = now - attempt.at;
    if (attempt.wasUp && !attempt.repairing) await this.#repair(attempt);
    else if (age > ATTEMPT_MS) await this.#freshOffer();
    else if (body.c !== attempt.c && age > 1_500 && attempt.pc.localDescription) this.#describe(attempt, 'offer');
  }

  async #freshOffer() {
    const attempt = this.#newAttempt(randomToken(9));
    await attempt.pc.setLocalDescription(await attempt.pc.createOffer());
    this.#describe(attempt, 'offer');
  }

  /** Same connection, new network path. */
  async #repair(attempt) {
    attempt.repairing = true;
    attempt.at = Date.now();
    attempt.g += 1;
    await attempt.pc.setLocalDescription(await attempt.pc.createOffer({ iceRestart: true }));
    this.#describe(attempt, 'offer');
  }

  async #onAnswer(body) {
    const attempt = this.#attempt;
    if (!attempt || body.c !== attempt.c || body.g !== attempt.g || typeof body.sdp !== 'string') return;
    if (attempt.pc.signalingState !== 'have-local-offer') return;
    await attempt.pc.setRemoteDescription({ type: 'answer', sdp: body.sdp });
    await this.#addWaiting(attempt);
  }

  // Both

  #describe(attempt, t) {
    this.#send({ t, to: this.#peer.session, c: attempt.c, g: attempt.g, sdp: attempt.pc.localDescription.sdp });
  }

  async #onIce(body) {
    const attempt = this.#attempt;
    if (!attempt || body.c !== attempt.c || !Array.isArray(body.list) || body.list.length > 50) return;
    for (const item of body.list) {
      if (typeof item?.candidate === 'string' && item.candidate.length < 1_000 && attempt.waiting.length < 200) {
        attempt.waiting.push({
          candidate: item.candidate,
          sdpMid: typeof item.sdpMid === 'string' ? item.sdpMid : null,
          sdpMLineIndex: Number.isInteger(item.sdpMLineIndex) ? item.sdpMLineIndex : 0,
        });
      }
    }
    await this.#addWaiting(attempt);
  }

  async #addWaiting(attempt) {
    if (!attempt.pc.remoteDescription) return;
    for (const candidate of attempt.waiting.splice(0)) {
      try { await attempt.pc.addIceCandidate(candidate); } catch { /* From an older path. */ }
    }
  }

  #newAttempt(c) {
    if (this.#attempt) {
      const old = this.#attempt;
      this.#down(old);
      shut(old);
    }
    const pc = new RTCPeerConnection({ iceServers: this.#options.config.iceServers });
    const attempt = {
      c,
      g: 0,
      pc,
      at: Date.now(),
      ctl: pc.createDataChannel('ctl', { negotiated: true, id: 0 }),
      data: pc.createDataChannel('data', { negotiated: true, id: 1 }),
      waiting: [],
      found: [],
      iceTimer: 0,
      blipTimer: 0,
      wasUp: false,
      repairing: false,
    };
    this.#attempt = attempt;
    attempt.data.binaryType = 'arraybuffer';

    const current = () => this.#attempt === attempt && !this.#closed;
    const collect = createJoiner();
    attempt.ctl.onmessage = ({ data }) => {
      if (!current()) return;
      const message = parseMessage(collect(data));
      if (message?.t === 'bye') this.#onBye(attempt, message.left);
      else if (message) this.#options.onMessage(message);
    };
    attempt.data.onmessage = ({ data }) => {
      const chunk = current() && decodeChunk(data);
      if (chunk) this.#options.onChunk(chunk);
    };
    for (const channel of [attempt.ctl, attempt.data]) {
      channel.onopen = () => { if (current()) this.#checkUp(attempt); };
      channel.onclose = () => { if (current()) this.#end(attempt); };
    }
    pc.onicecandidate = ({ candidate }) => {
      if (!candidate?.candidate || !current()) return;
      attempt.found.push(candidate.toJSON());
      attempt.iceTimer ||= setTimeout(() => {
        attempt.iceTimer = 0;
        const list = attempt.found.splice(0);
        if (current()) this.#send({ t: 'ice', to: this.#peer.session, c, list });
      }, ICE_BATCH_MS);
    };
    pc.onconnectionstatechange = () => {
      if (!current()) return;
      clearTimeout(attempt.blipTimer);
      if (pc.connectionState === 'connected') this.#checkUp(attempt);
      if (pc.connectionState === 'failed') this.#broken(attempt);
      if (pc.connectionState === 'disconnected') {
        attempt.blipTimer = setTimeout(() => { if (current()) this.#broken(attempt); }, BLIP_MS);
      }
    };
    return attempt;
  }

  #checkUp(attempt) {
    const ready = attempt.ctl.readyState === 'open' && attempt.data.readyState === 'open'
      && attempt.pc.connectionState === 'connected';
    if (!ready || this.#up) return;
    clearTimeout(this.#helloTimer);
    attempt.wasUp = true;
    attempt.repairing = false;
    this.#up = true;
    this.#upAt = Date.now();
    this.#wasUp = true;
    this.#left = false;
    this.#busy = false;
    this.#heard = true;
    this.#since = 0;
    this.#changed();
    this.#options.onUp();
  }

  #down(attempt) {
    if (!this.#up || this.#attempt !== attempt) return;
    this.#up = false;
    this.#lostAt = Date.now();
    this.#since = this.#lostAt;
    this.#signal?.check(); // Often the whole network changed, for example to the phone's hotspot.
    this.#changed();
  }

  /** The path is gone but the connection may still be saved. */
  #broken(attempt) {
    this.#down(attempt);
    if (this.#options.role === 'joiner') this.#hello();
    else if (attempt.wasUp && !attempt.repairing && this.online) this.#repair(attempt).catch(() => {});
  }

  /** The connection is over. */
  #end(attempt) {
    this.#down(attempt);
    this.#attempt = null;
    shut(attempt);
    this.#hello();
  }

  #onBye(attempt, left) {
    this.#left = true;
    this.#end(attempt);
    this.#options.onBye(left);
  }
}

function shut(attempt) {
  clearTimeout(attempt.iceTimer);
  clearTimeout(attempt.blipTimer);
  attempt.pc.onconnectionstatechange = null;
  attempt.pc.onicecandidate = null;
  try { attempt.pc.close(); } catch { /* Already closed. */ }
}

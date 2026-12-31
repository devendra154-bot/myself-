// A small client for Supabase Realtime broadcast. It only carries sealed pairing messages, never file data.

const HEARTBEAT_MS = 25_000;
const JOIN_TIMEOUT_MS = 10_000;
const CHECK_MS = 4_000;

export function socketUrl(url, key) {
  const address = new URL('/realtime/v1/websocket', url);
  address.protocol = 'wss:';
  address.searchParams.set('apikey', key);
  address.searchParams.set('vsn', '1.0.0');
  return address.href;
}

/** 1 s, 2 s, 4 s ... up to 30 s, spread out a little so two devices do not retry in step. */
export function backoff(attempt, random = Math.random) {
  return Math.min(30_000, 1000 * 2 ** Math.min(attempt, 10)) * (0.75 + random() * 0.5);
}

export class SignalChannel {
  #options;
  #socket = null;
  #closed = false;
  #ref = 0;
  #joinRef = '';
  #attempt = 0;
  #pendingBeat = '';
  #beatTimer = 0;
  #retryTimer = 0;
  #joinTimer = 0;
  #checkTimer = 0;

  joined = false;

  /** options: { url, key, room, onMessage(payload), onState(joined), WebSocket? } */
  constructor(options) {
    this.#options = options;
    this.topic = `realtime:pd-${options.room}`;
    this.#connect();
  }

  /** Returns false when the message could not go out. Callers repeat themselves, so nothing is queued. */
  send(payload) {
    if (!this.joined) return false;
    return Boolean(this.#frame(this.topic, 'broadcast', { type: 'broadcast', event: 's', payload }, this.#joinRef));
  }

  /** Try again now, for example when the page comes back to the front. */
  wake() {
    if (this.#closed) return;
    this.#attempt = 0;
    if (this.#socket) this.check();
    else this.#connect();
  }

  /** After a change of network the old line is dead, but the browser may not notice for a minute. So ask. */
  check() {
    if (!this.joined || this.#checkTimer) return;
    const socket = this.#socket;
    this.#pendingBeat ||= this.#frame('phoenix', 'heartbeat', {});
    const beat = this.#pendingBeat;
    this.#checkTimer = setTimeout(() => {
      this.#checkTimer = 0;
      if (!beat || this.#pendingBeat === beat) this.#lost(socket);
    }, CHECK_MS);
  }

  close() {
    this.#closed = true;
    this.#drop();
  }

  #connect() {
    clearTimeout(this.#retryTimer);
    const Socket = this.#options.WebSocket ?? globalThis.WebSocket;
    let socket;
    try {
      socket = new Socket(socketUrl(this.#options.url, this.#options.key));
    } catch {
      this.#again();
      return;
    }
    this.#socket = socket;
    this.#joinTimer = setTimeout(() => this.#lost(socket), JOIN_TIMEOUT_MS);
    socket.onopen = () => {
      if (socket !== this.#socket) return;
      this.#joinRef = String(this.#ref + 1);
      this.#frame(this.topic, 'phx_join', {
        config: {
          broadcast: { self: false, ack: false },
          presence: { key: '' },
          postgres_changes: [],
          private: false,
        },
      }, this.#joinRef);
    };
    socket.onmessage = (event) => { if (socket === this.#socket) this.#receive(event.data); };
    socket.onclose = () => this.#lost(socket);
    socket.onerror = () => this.#lost(socket);
  }

  /** Returns the reference of the message, or '' when it was not sent. */
  #frame(topic, event, payload, joinRef) {
    if (this.#socket?.readyState !== 1) return '';
    const ref = String(++this.#ref);
    const message = { topic, event, payload, ref };
    if (joinRef) message.join_ref = joinRef;
    this.#socket.send(JSON.stringify(message));
    return ref;
  }

  #receive(data) {
    let message;
    try { message = JSON.parse(data); } catch { return; }
    if (!message || typeof message !== 'object') return;
    const { topic, event, payload, ref } = message;
    if (topic === 'phoenix') {
      if (event === 'phx_reply' && ref === this.#pendingBeat) this.#pendingBeat = '';
      return;
    }
    if (topic !== this.topic) return;
    if (event === 'phx_reply' && ref === this.#joinRef && !this.joined) {
      if (payload?.status === 'ok') this.#ready();
      else this.#lost(this.#socket);
    } else if (event === 'phx_error' || event === 'phx_close') {
      this.#lost(this.#socket);
    } else if (event === 'broadcast' && payload?.event === 's') {
      this.#options.onMessage(payload.payload);
    }
  }

  #ready() {
    clearTimeout(this.#joinTimer);
    clearInterval(this.#beatTimer);
    this.#attempt = 0;
    this.#pendingBeat = '';
    this.joined = true;
    this.#beatTimer = setInterval(() => {
      // The last heartbeat was never answered: the connection is dead even if the socket looks open.
      if (this.#pendingBeat) this.#lost(this.#socket);
      else this.#pendingBeat = this.#frame('phoenix', 'heartbeat', {});
    }, HEARTBEAT_MS);
    this.#options.onState(true);
  }

  #drop() {
    clearTimeout(this.#retryTimer);
    clearTimeout(this.#joinTimer);
    clearInterval(this.#beatTimer);
    clearTimeout(this.#checkTimer);
    this.#checkTimer = 0;
    const socket = this.#socket;
    this.#socket = null;
    this.joined = false;
    try { socket?.close(); } catch { /* Already closed. */ }
  }

  #lost(socket) {
    if (this.#closed || !socket || socket !== this.#socket) return;
    this.#drop();
    this.#options.onState(false);
    this.#again();
  }

  #again() {
    this.#retryTimer = setTimeout(() => this.#connect(), backoff(this.#attempt));
    this.#attempt += 1;
  }
}

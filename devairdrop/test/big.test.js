import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeChunk, encodeChunk, parseMessage, LIMITS } from '../js/protocol.js';
import { Inbox, pump } from '../js/pipes.js';
import { createPace, formatLeft, isSlow, paceWords } from '../js/pace.js';
import { start, step } from '../js/transfer.js';
import { hotspotStatus, hotspotSteps, panelWords } from '../js/words.js';

test('offsets above 4 GB survive', () => {
  for (const offset of [0, 2 ** 32 - 1, 2 ** 32, 9_876_543_210]) {
    assert.equal(decodeChunk(encodeChunk(1, 2, offset, new Uint8Array(3)).buffer).offset, offset);
  }
});

class SlowStore {
  parts = new Map();
  removed = false;
  constructor({ delay = 0, failAt = Infinity } = {}) { Object.assign(this, { delay, failAt, size: 0 }); }
  async write(index, blob) {
    await new Promise((resolve) => { setTimeout(resolve, this.delay); });
    this.size += blob.size;
    if (this.size > this.failAt) throw new DOMException('full', 'QuotaExceededError');
    this.parts.set(index, [...(this.parts.get(index) ?? []), blob]);
  }
  async finish(index) { return new Blob(this.parts.get(index)); }
  async remove() { this.removed = true; }
}
const chunk = (index, offset, bytes) => ({ id: 1, index, offset, bytes });

test('with a store everything goes to the disk, in order, and is counted once written', async () => {
  const acks = [];
  const store = new SlowStore({ delay: 5 });
  const files = [{ name: 'a', type: 'a/b', size: 9_000_000 }, { name: 'none', type: 'a/b', size: 0 }, { name: 'c', type: 'a/b', size: 10 }];
  const inbox = new Inbox(1, files, { store, onAck: (n) => acks.push(n) });
  const data = Uint8Array.from({ length: 9_000_000 }, (_, i) => (i * 7) % 253);
  for (let at = 0; at < data.length; at += 60_000) assert.equal(inbox.accept(chunk(0, at, data.slice(at, at + 60_000))), 'ok');
  inbox.accept(chunk(2, 0, new Uint8Array(10)));
  assert.ok(inbox.complete);
  assert.ok((acks.at(-1) ?? 0) < 9_000_000, 'not counted before it is written');
  const [a, none, c] = await inbox.finish();
  assert.equal(acks.at(-1), 9_000_010);
  assert.deepEqual([none.size, c.size], [0, 10]);
  assert.ok(Buffer.from(await a.arrayBuffer()).equals(Buffer.from(data)));
});

test('a full disk ends the transfer once, and says so on both sides', async () => {
  let fails = 0;
  const inbox = new Inbox(1, [{ name: 'a', type: 'a/b', size: 12_000_000 }], { store: new SlowStore({ failAt: 5e6 }), onFail: () => { fails += 1; } });
  for (let at = 0; at < 12_000_000; at += 50_000) inbox.accept(chunk(0, at, new Uint8Array(50_000)));
  await assert.rejects(inbox.finish());
  assert.equal(fails, 1);

  const files = [{ name: 'a', type: 'a/b', size: 5 }];
  const receiving = step(start('receive'), { type: 'peer', now: 0, msg: { t: 'offer', id: 1, phase: 'held', files } }).state;
  const { state, send } = step(receiving, { type: 'cancel', reason: 'space' });
  assert.equal(state.reason, 'space');
  const heard = parseMessage(JSON.stringify(send[0]));
  assert.deepEqual(heard, { t: 'cancel', id: 1, why: 'space' });
  const sending = step(start('send'), { type: 'pick', id: 1, files }).state;
  const out = step(sending, { type: 'peer', msg: heard }).state;
  const words = panelWords(out, start('receive'), 'out', { other: 'laptop', self: 'phone', camera: false, secondsLeft: 0 });
  assert.match(words.note, /laptop does not have enough free space/);
});

test('discard removes what was written', async () => {
  const store = new SlowStore();
  const inbox = new Inbox(1, [{ name: 'a', type: 'a/b', size: 10 }], { store });
  inbox.discard();
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  assert.ok(store.removed);
  assert.equal(inbox.accept(chunk(0, 0, new Uint8Array(5))), 'bad');
});

test('the sender waits for a slow disk', async () => {
  let acked = 0;
  let sent = 0;
  let furthest = 0;
  const channel = Object.assign(new EventTarget(), {
    readyState: 'open',
    bufferedAmount: 0,
    send: (frame) => { sent += frame.length - 16; furthest = Math.max(furthest, sent - acked); },
  });
  const timer = setInterval(() => { acked = Math.min(sent, acked + 20_000_000); }, 10);
  const done = await pump({ id: 1, files: [new Blob([new Uint8Array(150_000_000)])], got: [0], channel, alive: () => true, acked: () => acked });
  clearInterval(timer);
  assert.ok(done && sent === 150_000_000);
  assert.ok(furthest < 64 * 1024 * 1024 + 100_000, `was ${furthest} ahead`);
});

test('messages about room and progress are checked', () => {
  const who = 'a'.repeat(22);
  assert.deepEqual(parseMessage(JSON.stringify({ t: 'hi', who, out: 0, max: 5e9 })), { t: 'hi', who, out: 0, max: 5e9 });
  assert.deepEqual(parseMessage(JSON.stringify({ t: 'hi', who, out: 0, max: -1 })), { t: 'hi', who, out: 0 });
  assert.deepEqual(parseMessage('{"t":"ack","id":3,"n":7}'), { t: 'ack', id: 3, n: 7 });
  assert.equal(parseMessage(`{"t":"ack","id":3,"n":${LIMITS.total + 1}}`), null);
});

test('speed, time left, and when the hotspot is worth a hint', () => {
  const pace = createPace();
  let rate = 0;
  for (let t = 0; t <= 10_000; t += 250) rate = pace.push(t * 5_000, t);
  assert.ok(Math.abs(rate - 5_000_000) < 1);
  assert.equal(pace.push(0, 10_300), 0, 'a new transfer starts afresh');
  assert.equal(paceWords(1e9, 4e9, 1e7), '1.0 GB of 4.0 GB, 10 MB a second, about 5 minutes left');
  assert.equal(formatLeft(3), 'a few seconds left');
  assert.equal(isSlow(0, 4e9, 2e6), true);
  assert.equal(isSlow(0, 4e9, 4e7), false);
  assert.equal(isSlow(0, 4e7, 2e6), false);
});

test('hotspot help fits the device it is on', () => {
  assert.match(hotspotSteps('joiner')[0], /this phone/);
  assert.match(hotspotSteps('host')[1], /this laptop/);
  assert.match(hotspotStatus('after', 0), /Linked again/);
  assert.match(hotspotStatus('switching', 20_000), /Use hand gestures/);
});

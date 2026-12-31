import test from 'node:test';
import assert from 'node:assert/strict';
import { fromBase64Url, toBase64Url } from '../js/bytes.js';
import { createSecret, createTabId, isSecret, linkFor, readFragment, recall, remember } from '../js/pairing.js';
import { deriveKey, seal, unseal } from '../js/crypto.js';
import { SignalChannel, backoff, socketUrl } from '../js/signal.js';
import { helloDelay } from '../js/link.js';

test('base64url round trip, and junk is refused', () => {
  const bytes = crypto.getRandomValues(new Uint8Array(33));
  assert.deepEqual(fromBase64Url(toBase64Url(bytes)), bytes);
  for (const junk of ['a', 'a b=', '+/', null, 5]) assert.equal(fromBase64Url(junk), null);
});

test('the secret is only in the fragment and works from a sub-path', () => {
  const secret = createSecret();
  assert.equal(fromBase64Url(secret.key).length, 32);
  const url = new URL(linkFor(secret, 'https://someone.example/myself-/devairdrop/?x=1#old'));
  assert.equal(url.pathname + url.search, '/myself-/devairdrop/');
  assert.deepEqual(readFragment(url.hash), { ok: true, secret });
});

test('no link, damaged link', () => {
  assert.equal(readFragment(''), null);
  assert.equal(readFragment('#main'), null);
  const { hash } = new URL(linkFor(createSecret(), 'https://a.example/'));
  assert.deepEqual(readFragment(hash.slice(0, -3)), { ok: false });
  assert.deepEqual(readFragment(`${hash}.x`), { ok: false });
  assert.deepEqual(readFragment(hash.replace('#1.', '#2.')), { ok: false });
  assert.equal(isSecret({ room: 'x', key: 'y' }), false);
});

test('the pairing is remembered, and damaged memory is ignored', () => {
  const map = new Map();
  const store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  assert.equal(recall(store), null);
  const entry = { role: 'joiner', secret: createSecret(), id: createTabId() };
  remember(entry, store);
  assert.deepEqual(recall(store), entry);
  remember({ ...entry, role: 'boss' }, store);
  assert.equal(recall(store), null);
});

test('sealed messages open only with the right key, role and session', async () => {
  const secret = createSecret();
  const key = await deriveKey(secret);
  const session = createTabId();
  const sealed = await seal(key, 'host', session, { t: 'offer', sdp: 'v=0' });
  assert.deepEqual(await unseal(await deriveKey(secret), 'host', sealed), { session, body: { t: 'offer', sdp: 'v=0' } });
  assert.ok(!JSON.stringify(sealed).includes('v=0'));

  assert.equal(await unseal(await deriveKey({ ...secret, key: createSecret().key }), 'host', sealed), null);
  assert.equal(await unseal(await deriveKey({ ...secret, room: createSecret().room }), 'host', sealed), null);
  assert.equal(await unseal(key, 'joiner', sealed), null);
  assert.equal(await unseal(key, 'joiner', { ...sealed, r: 'joiner' }), null);
  assert.equal(await unseal(key, 'host', { ...sealed, s: createTabId() }), null);
  const flipped = (sealed.d[5] === 'A' ? 'B' : 'A');
  assert.equal(await unseal(key, 'host', { ...sealed, d: sealed.d.slice(0, 5) + flipped + sealed.d.slice(6) }), null);
  for (const junk of [null, 1, {}, { ...sealed, iv: 'AAAA' }, { ...sealed, d: 5 }]) {
    assert.equal(await unseal(key, 'host', junk), null);
  }
  const again = await seal(key, 'host', session, { t: 'offer', sdp: 'v=0' });
  assert.notEqual(again.iv, sealed.iv);
});

test('never asks more often than every 2 seconds, and slows down', () => {
  assert.ok(helloDelay(0) >= 2000);
  assert.ok(helloDelay(60_000) > helloDelay(0));
  assert.ok(helloDelay(600_000) > helloDelay(60_000));
  assert.ok(backoff(0, () => 0.5) === 1000 && backoff(3, () => 0.5) === 8000);
  assert.ok(backoff(50, () => 1) <= 37_500);
});

test('the pairing service client joins, sends, receives and reconnects', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const sockets = [];
  class FakeSocket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(text) { this.sent.push(JSON.parse(text)); }
    close() { this.readyState = 3; }
    open() { this.readyState = 1; this.onopen(); }
    hear(message) { this.onmessage({ data: typeof message === 'string' ? message : JSON.stringify(message) }); }
  }
  const got = [];
  const states = [];
  const channel = new SignalChannel({
    url: 'https://x.example', key: 'k&1', room: 'abc', WebSocket: FakeSocket,
    onMessage: (m) => got.push(m), onState: (s) => states.push(s),
  });
  const [first] = sockets;
  assert.equal(first.url, socketUrl('https://x.example', 'k&1'));
  assert.equal(first.url, 'wss://x.example/realtime/v1/websocket?apikey=k%261&vsn=1.0.0');
  assert.equal(channel.send({ a: 1 }), false);
  first.open();
  assert.deepEqual(first.sent[0], {
    topic: 'realtime:pd-abc', event: 'phx_join', ref: '1', join_ref: '1',
    payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } },
  });
  first.hear({ topic: 'realtime:pd-abc', event: 'phx_reply', ref: '1', payload: { status: 'ok' } });
  assert.equal(channel.send({ a: 1 }), true);
  assert.deepEqual(first.sent[1].payload, { type: 'broadcast', event: 's', payload: { a: 1 } });

  first.hear('not json');
  first.hear({ topic: 'realtime:pd-other', event: 'broadcast', payload: { event: 's', payload: { no: 1 } } });
  first.hear({ topic: 'realtime:pd-abc', event: 'broadcast', payload: { event: 's', payload: { b: 2 } } });
  assert.deepEqual(got, [{ b: 2 }]);

  t.mock.timers.tick(25_000);
  const beat = first.sent.at(-1);
  assert.equal(beat.event, 'heartbeat');
  first.hear({ topic: 'phoenix', event: 'phx_reply', ref: beat.ref, payload: { status: 'ok' } });
  t.mock.timers.tick(25_000);
  assert.deepEqual(states, [true]);
  t.mock.timers.tick(25_000); // This heartbeat was never answered.
  assert.deepEqual(states, [true, false]);
  t.mock.timers.tick(1_300);
  assert.equal(sockets.length, 2);
  channel.close();
  t.mock.timers.tick(60_000);
  assert.equal(sockets.length, 2);
});

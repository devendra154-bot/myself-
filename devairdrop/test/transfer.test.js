import test from 'node:test';
import assert from 'node:assert/strict';
import { HOLD_MS, start, step } from '../js/transfer.js';

const files = [{ name: 'a.jpg', type: 'image/jpeg', size: 10 }, { name: 'b.pdf', type: 'application/pdf', size: 0 }];

/** Two devices with an instant, perfect link. `cut` keeps messages from arriving. */
function pair() {
  const world = { out: start('send'), in: start('receive'), now: 0, cut: false, log: [] };
  world.sender = (event) => {
    const { state, send } = step(world.out, { now: world.now, ...event });
    world.out = state;
    for (const msg of send) {
      world.log.push(msg.t);
      if (!world.cut) world.receiver({ type: 'peer', msg: structuredClone(msg) });
    }
  };
  world.receiver = (event) => {
    const { state, send } = step(world.in, { now: world.now, ...event });
    world.in = state;
    for (const msg of send) {
      world.log.push(msg.t);
      if (!world.cut) world.sender({ type: 'peer', msg: structuredClone(msg) });
    }
  };
  world.phases = () => [world.out.phase, world.in.phase];
  world.reconnect = () => {
    world.cut = false;
    const has = ['offered', 'held', 'dropped'].includes(world.out.phase) ? world.out.id : 0;
    world.receiver({ type: 'peer-has', out: has });
    world.sender({ type: 'link' });
  };
  world.sender({ type: 'pick', id: 7, files });
  return world;
}

test('grab, drop, received', () => {
  const w = pair();
  assert.deepEqual(w.phases(), ['offered', 'offered']);
  w.sender({ type: 'grab' });
  assert.deepEqual(w.phases(), ['held', 'held']);
  w.receiver({ type: 'complete' });
  assert.deepEqual(w.phases(), ['held', 'held'], 'nothing lands without a drop');
  w.receiver({ type: 'drop' });
  assert.deepEqual(w.phases(), ['received', 'received']);
});

test('a drop before the last byte finishes when the bytes are in', () => {
  const w = pair();
  w.sender({ type: 'grab' });
  w.receiver({ type: 'drop' });
  assert.deepEqual(w.phases(), ['dropped', 'dropped']);
  w.receiver({ type: 'complete' });
  assert.deepEqual(w.phases(), ['received', 'received']);
});

test('"Send now" is a grab and a drop in one step', () => {
  const w = pair();
  w.sender({ type: 'send-now' });
  assert.deepEqual(w.log, ['offer', 'grab', 'drop']);
  assert.deepEqual(w.phases(), ['dropped', 'dropped']);
  w.receiver({ type: 'complete' });
  assert.deepEqual(w.phases(), ['received', 'received']);
});

test('"Send now" also works while holding', () => {
  const w = pair();
  w.sender({ type: 'grab' });
  w.sender({ type: 'send-now' });
  assert.deepEqual(w.phases(), ['dropped', 'dropped']);
});

test('held files go back after 30 seconds, and can be grabbed again', () => {
  const w = pair();
  w.now = 1000;
  w.sender({ type: 'grab' });
  w.now = 1000 + HOLD_MS - 1;
  w.sender({ type: 'tick' });
  assert.deepEqual(w.phases(), ['held', 'held']);
  w.now += 1;
  w.sender({ type: 'tick' });
  assert.deepEqual(w.phases(), ['offered', 'offered']);
  assert.equal(w.out.reason, 'timeout');
  w.receiver({ type: 'drop' });
  assert.deepEqual(w.phases(), ['offered', 'offered'], 'nothing to drop any more');
  w.sender({ type: 'grab' });
  assert.deepEqual(w.phases(), ['held', 'held']);
});

test('cancel works in every active phase', () => {
  for (const before of [[], ['grab'], ['send-now']]) {
    const w = pair();
    before.forEach((type) => w.sender({ type }));
    w.sender({ type: 'cancel' });
    assert.deepEqual(w.phases(), ['cancelled', 'cancelled']);
    w.receiver({ type: 'complete' });
    w.receiver({ type: 'drop' });
    assert.equal(w.in.phase, 'cancelled');
  }
});

test('a drop made while the link is down counts after the reconnect, also past the timeout', () => {
  const w = pair();
  w.sender({ type: 'grab' });
  w.cut = true;
  w.receiver({ type: 'drop' });
  w.now += HOLD_MS;
  w.sender({ type: 'tick' });
  assert.deepEqual(w.phases(), ['offered', 'dropped']);
  w.reconnect();
  assert.deepEqual(w.phases(), ['dropped', 'dropped']);
});

test('a cancel made while the link is down reaches the receiver', () => {
  const w = pair();
  w.sender({ type: 'grab' });
  w.cut = true;
  w.sender({ type: 'cancel' });
  w.reconnect();
  assert.deepEqual(w.phases(), ['cancelled', 'cancelled']);
});

test('a lost "received" is repeated after the reconnect', () => {
  const w = pair();
  w.sender({ type: 'send-now' });
  w.cut = true;
  w.receiver({ type: 'complete' });
  assert.deepEqual(w.phases(), ['dropped', 'received']);
  w.reconnect();
  assert.deepEqual(w.phases(), ['received', 'received']);
});

test('messages for another transfer, and drops without a grab, are ignored', () => {
  const w = pair();
  const before = w.out;
  w.sender({ type: 'peer', msg: { t: 'drop', id: 7 } });
  w.sender({ type: 'peer', msg: { t: 'received', id: 7 } });
  w.sender({ type: 'peer', msg: { t: 'cancel', id: 8 } });
  assert.equal(w.out, before);
  w.sender({ type: 'pick', id: 9, files });
  assert.equal(w.out.id, 7, 'no second pick while one is active');
  w.receiver({ type: 'drop' });
  assert.equal(w.in.phase, 'offered');
});

test('the next transfer starts clean', () => {
  const w = pair();
  w.sender({ type: 'send-now' });
  w.receiver({ type: 'complete' });
  w.sender({ type: 'pick', id: 8, files });
  assert.deepEqual(w.phases(), ['offered', 'offered']);
  assert.equal(w.in.complete, false);
  assert.equal(w.out.wasHeld, false);
});

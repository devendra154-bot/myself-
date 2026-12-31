import test from 'node:test';
import assert from 'node:assert/strict';
import { actionFor, createHandReader, openness } from '../js/gesture.js';

/** A made-up hand: wrist at 0, middle knuckle 9 cm away, fingertips at `reach` times that distance. */
function hand(reach, size = 0.09) {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  points[9] = { x: 0, y: -size, z: 0 };
  for (const [i, turn] of [[8, -0.2], [12, 0], [16, 0.2], [20, 0.4]]) {
    points[i] = { x: Math.sin(turn) * size * reach, y: -Math.cos(turn) * size * reach * 0.8, z: Math.cos(turn) * size * reach * 0.6 };
  }
  return points;
}
const OPEN = 1.8;
const FIST = 1.0;

/** Plays [reach or null, duration] steps at 15 readings a second and returns the events. */
function play(reader, steps, from = 0) {
  const events = [];
  let now = from;
  for (const [reach, ms] of steps) {
    for (const end = now + ms; now < end; now += 66) {
      const { event } = reader.push(reach === null ? null : hand(reach), now);
      if (event) events.push(event);
    }
  }
  return events;
}

test('openness does not depend on hand size', () => {
  assert.ok(Math.abs(openness(hand(1.8)) - 1.8) < 1e-9);
  assert.ok(Math.abs(openness(hand(1.8, 0.2)) - 1.8) < 1e-9);
});

test('openness refuses unusable points', () => {
  assert.equal(openness(null), null);
  assert.equal(openness([]), null);
  assert.equal(openness(Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }))), null);
  assert.equal(openness(hand(NaN)), null);
});

test('open then closed is one close', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 500], [FIST, 1500]]), ['close']);
});

test('closed then open is one open, then steady', () => {
  assert.deepEqual(play(createHandReader(), [[FIST, 500], [OPEN, 600]]), ['open']);
  assert.deepEqual(play(createHandReader(), [[FIST, 500], [OPEN, 3000]]), ['open', 'steady-open']);
});

test('a hand that is already closed does not grab', () => {
  assert.deepEqual(play(createHandReader(), [[FIST, 2000]]), []);
});

test('a steadily open hand is reported once', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 4000]]), ['steady-open']);
});

test('a short twitch does not count', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 600], [FIST, 100], [OPEN, 200]]), []);
});

test('between the two thresholds the last pose stays', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 500], [1.4, 3000]]).filter((e) => e !== 'steady-open'), []);
  assert.deepEqual(play(createHandReader(), [[FIST, 500], [1.4, 3000]]), []);
});

test('a hand that left and came back closed does not grab', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 500], [null, 800], [FIST, 1000]]), []);
});

test('one missed reading does not break a grab', () => {
  assert.deepEqual(play(createHandReader(), [[OPEN, 500], [null, 100], [FIST, 1000]]), ['close']);
});

test('reset forgets the open hand', () => {
  const reader = createHandReader();
  play(reader, [[OPEN, 500]]);
  reader.reset();
  assert.deepEqual(play(reader, [[FIST, 1000]], 600), []);
});

test('events only do what is possible right now', () => {
  assert.equal(actionFor('close', { canGrab: true, canDrop: false }), 'grab');
  assert.equal(actionFor('close', { canGrab: false, canDrop: true }), null);
  assert.equal(actionFor('open', { canGrab: false, canDrop: true }), 'drop');
  assert.equal(actionFor('steady-open', { canGrab: false, canDrop: true }), 'drop');
  assert.equal(actionFor('open', { canGrab: true, canDrop: false }), null);
  assert.equal(actionFor(null, { canGrab: true, canDrop: true }), null);
});

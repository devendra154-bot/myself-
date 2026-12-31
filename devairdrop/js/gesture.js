// Reads an open or closed hand from MediaPipe's 21 hand points. Pure: it gets points and a time, nothing else.

const WRIST = 0;
const MIDDLE_KNUCKLE = 9;
const FINGERTIPS = [8, 12, 16, 20]; // Not the thumb: its tip stays about as far from the wrist in a fist.

export const DEFAULTS = {
  openAbove: 1.55, // Openness of a flat hand is about 1.8, of a fist about 1.
  closedBelow: 1.25, // Between the two, the last pose stays.
  smoothMs: 80,
  holdMs: 180, // A pose has to last this long before it counts.
  steadyMs: 900, // An open hand held this long also means "drop".
  lostMs: 500, // Without a hand for this long, start over.
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Mean fingertip-to-wrist distance, measured in hand sizes. null when the points are unusable. */
export function openness(points) {
  if (!points || points.length < 21) return null;
  const size = distance(points[WRIST], points[MIDDLE_KNUCKLE]);
  const reach = FINGERTIPS.reduce((sum, i) => sum + distance(points[i], points[WRIST]), 0) / FINGERTIPS.length;
  const value = reach / size;
  return Number.isFinite(value) ? value : null;
}

/** push(points, time in ms) returns { pose, event }. The event is 'close', 'open', 'steady-open' or null. */
export function createHandReader(options = {}) {
  const o = { ...DEFAULTS, ...options };
  let smooth;
  let lastSeen;
  let pose;
  let poseSince;
  let candidate;
  let candidateSince;
  let steadySent;

  function reset() {
    smooth = null;
    lastSeen = null;
    pose = null;
    poseSince = 0;
    candidate = null;
    candidateSince = 0;
    steadySent = false;
  }
  reset();

  function push(points, now) {
    if (lastSeen !== null && now - lastSeen > o.lostMs) reset();
    const value = openness(points);
    if (value === null) return { pose, event: null };

    smooth = smooth === null ? value : smooth + (value - smooth) * (1 - Math.exp((lastSeen - now) / o.smoothMs));
    lastSeen = now;

    let seen = pose;
    if (smooth >= o.openAbove) seen = 'open';
    else if (smooth <= o.closedBelow) seen = 'closed';
    if (seen !== candidate) {
      candidate = seen;
      candidateSince = now;
    }

    let event = null;
    if (candidate !== pose && candidate !== null && now - candidateSince >= o.holdMs) {
      if (pose !== null) event = candidate === 'closed' ? 'close' : 'open';
      pose = candidate;
      poseSince = now;
      steadySent = false;
    } else if (pose === 'open' && candidate === 'open' && !steadySent && now - poseSince >= o.steadyMs) {
      steadySent = true;
      event = 'steady-open';
    }
    return { pose, event };
  }

  return { push, reset };
}

/** What a hand event does, given what this device can do right now. */
export function actionFor(event, { canGrab, canDrop }) {
  if (canDrop && (event === 'open' || event === 'steady-open')) return 'drop';
  if (canGrab && event === 'close') return 'grab';
  return null;
}

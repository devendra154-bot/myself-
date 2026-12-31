// How fast a transfer goes and how long it still takes. Pure: it gets byte counts and times.

import { formatSize } from './names.js';

const SPAN_MS = 6_000; // Look at the last few seconds only.
export const BIG = 500_000_000; // From here the hotspot is worth a hint before sending.
const SLOW_LEFT_S = 90;
const SLOW_RATE = 8_000_000;

export function createPace() {
  let points = [];
  return {
    reset() { points = []; },
    /** Returns bytes per second, or 0 while it is too early to say. */
    push(bytes, now) {
      if (points.length && bytes < points.at(-1).bytes) points = [];
      if (!points.length || now - points.at(-1).now >= 200) points.push({ bytes, now });
      while (points.length > 2 && now - points[1].now >= SPAN_MS) points.shift();
      const time = now - points[0].now;
      return time < 1_500 ? 0 : ((bytes - points[0].bytes) / time) * 1000;
    },
  };
}

export function formatLeft(seconds) {
  if (seconds < 10) return 'a few seconds left';
  if (seconds < 55) return `about ${Math.ceil(seconds / 10) * 10} seconds left`;
  if (seconds < 90) return 'about a minute left';
  if (seconds < 5400) return `about ${Math.round(seconds / 60)} minutes left`;
  return `about ${Math.round(seconds / 3600)} hours left`;
}

export function paceWords(done, total, rate) {
  const words = `${formatSize(done)} of ${formatSize(total)}`;
  return rate > 0 && done < total ? `${words}, ${formatSize(rate)} a second, ${formatLeft((total - done) / rate)}` : words;
}

/** True when the hotspot would probably help: it takes long and the connection is not fast. */
export const isSlow = (done, total, rate) => rate > 0 && rate < SLOW_RATE && (total - done) / rate > SLOW_LEFT_S;

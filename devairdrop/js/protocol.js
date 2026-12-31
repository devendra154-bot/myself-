// What the two pages say to each other over the direct link. Anything that does not fit these rules is dropped.

import { sanitizeName, sanitizeType } from './names.js';

export const LIMITS = {
  files: 300,
  total: 10 * 1024 ** 3, // The receiving device may have less room; it says so when the pages meet.
  message: 400_000,
};

export const HEADER = 16;
export const MAX_FRAME = 64 * 1024;
export const MAX_CHUNK = MAX_FRAME - HEADER;
const FRAME_MARK = 0x50443031; // "PD01"

const isId = (n) => Number.isInteger(n) && n > 0 && n <= 0xffffffff;
const isSize = (n) => Number.isSafeInteger(n) && n >= 0 && n <= LIMITS.total;

function cleanFiles(list) {
  if (!Array.isArray(list) || list.length < 1 || list.length > LIMITS.files) return null;
  let total = 0;
  const files = [];
  for (const item of list) {
    if (!item || typeof item !== 'object' || !isSize(item.size)) return null;
    total += item.size;
    files.push({ name: sanitizeName(item.name), type: sanitizeType(item.type), size: item.size });
  }
  return total <= LIMITS.total ? files : null;
}

/** Returns a clean copy of the message, or null. */
export function parseMessage(text) {
  if (typeof text !== 'string' || text.length > LIMITS.message) return null;
  let m;
  try { m = JSON.parse(text); } catch { return null; }
  if (!m || typeof m !== 'object') return null;
  switch (m.t) {
    case 'hi': {
      const known = typeof m.who === 'string' && /^[\w-]{16,64}$/.test(m.who);
      if (!known || !(m.out === 0 || isId(m.out))) return null;
      return { t: 'hi', who: m.who, out: m.out, ...(isSize(m.max) && { max: m.max }) };
    }
    case 'offer': {
      const files = cleanFiles(m.files);
      const phase = ['offered', 'held', 'dropped'].includes(m.phase);
      return isId(m.id) && phase && files ? { t: 'offer', id: m.id, phase: m.phase, files } : null;
    }
    case 'have': {
      const valid = isId(m.id) && Array.isArray(m.got) && m.got.length <= LIMITS.files && m.got.every(isSize);
      return valid ? { t: 'have', id: m.id, got: [...m.got] } : null;
    }
    case 'ack':
      return isId(m.id) && isSize(m.n) ? { t: 'ack', id: m.id, n: m.n } : null;
    case 'cancel':
      return isId(m.id) ? { t: 'cancel', id: m.id, ...(m.why === 'space' && { why: 'space' }) } : null;
    case 'grab':
    case 'release':
    case 'drop':
    case 'received':
      return isId(m.id) ? { t: m.t, id: m.id } : null;
    case 'bye':
      return { t: 'bye', left: m.left === true };
    default:
      return null;
  }
}

/** Frame: mark (4 bytes), transfer id (4), file number (2), offset (6), then the file's bytes. */
export function encodeChunk(id, index, offset, bytes) {
  if (bytes.length > MAX_CHUNK) throw new RangeError('Chunk too large');
  const frame = new Uint8Array(HEADER + bytes.length);
  const view = new DataView(frame.buffer);
  view.setUint32(0, FRAME_MARK);
  view.setUint32(4, id);
  view.setUint16(8, index);
  view.setUint16(10, Math.floor(offset / 2 ** 32));
  view.setUint32(12, offset % 2 ** 32);
  frame.set(bytes, HEADER);
  return frame;
}

export function decodeChunk(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength <= HEADER || buffer.byteLength > MAX_FRAME) return null;
  const view = new DataView(buffer);
  if (view.getUint32(0) !== FRAME_MARK) return null;
  return {
    id: view.getUint32(4),
    index: view.getUint16(8),
    offset: view.getUint16(10) * 2 ** 32 + view.getUint32(12),
    bytes: new Uint8Array(buffer, HEADER),
  };
}

// Long messages, like a list of 300 names, are cut up: some browsers refuse big single messages.
const PIECE = 12_000;

export function splitText(text) {
  const pieces = [];
  let at = 0;
  do {
    const next = at + PIECE;
    pieces.push((next < text.length ? '+' : '.') + text.slice(at, next));
    at = next;
  } while (at < text.length);
  return pieces;
}

/** Feed it the pieces in order. It returns the whole text with the last piece, otherwise null. */
export function createJoiner() {
  let held = '';
  return (piece) => {
    if (typeof piece !== 'string') return null;
    held += piece.slice(1);
    if (held.length > LIMITS.message) {
      held = '';
      return null;
    }
    if (piece[0] === '+') return null;
    const whole = held;
    held = '';
    return whole;
  };
}

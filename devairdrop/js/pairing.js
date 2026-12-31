// The pairing secret: how it is made, put in a link, read from a link and remembered for this tab.

import { fromBase64Url, randomToken } from './bytes.js';

const STORE = 'devairdrop.pairing';
const ROOM_BYTES = 16;
const KEY_BYTES = 32;

export const createSecret = () => ({ room: randomToken(ROOM_BYTES), key: randomToken(KEY_BYTES) });

/** Tells this tab apart from another phone, also after a reload. It is not part of the link. */
export const createTabId = () => randomToken(16);

export function isSecret(value) {
  return Boolean(value)
    && fromBase64Url(value.room)?.length === ROOM_BYTES
    && fromBase64Url(value.key)?.length === KEY_BYTES;
}

export function linkFor(secret, pageUrl) {
  const url = new URL(pageUrl);
  url.search = '';
  url.hash = `1.${secret.room}.${secret.key}`;
  return url.href;
}

/** null: no pairing link at all. { ok: false }: there is one, but it is damaged. */
export function readFragment(hash) {
  const text = String(hash || '').replace(/^#/, '');
  if (!/^\d+\./.test(text)) return null;
  const [version, room, key, ...rest] = text.split('.');
  const secret = { room, key };
  if (version !== '1' || rest.length || !isSecret(secret)) return { ok: false };
  return { ok: true, secret };
}

export function remember(entry, store = globalThis.sessionStorage) {
  try { store.setItem(STORE, JSON.stringify(entry)); } catch { /* Storage is off: lasts until the page closes. */ }
}

export function recall(store = globalThis.sessionStorage) {
  try {
    const entry = JSON.parse(store.getItem(STORE));
    const known = entry && (entry.role === 'host' || entry.role === 'joiner');
    return known && isSecret(entry.secret) && /^[\w-]{16,64}$/.test(entry.id) ? entry : null;
  } catch {
    return null;
  }
}

export function forget(store = globalThis.sessionStorage) {
  try { store.removeItem(STORE); } catch { /* Nothing was stored. */ }
}

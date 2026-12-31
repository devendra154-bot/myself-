// Locks every pairing message with a key that only the two paired pages know.
// AES-256-GCM, key from HKDF-SHA-256, a fresh 96-bit IV per message, sender role and session as additional data.

import { fromBase64Url, fromUtf8, toBase64Url, toUtf8 } from './bytes.js';

const MAX_SEALED = 96 * 1024;
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

const context = (role, session) => toUtf8(`devairdrop/1|${role}|${session}`);

export async function deriveKey(secret) {
  const base = await crypto.subtle.importKey('raw', fromBase64Url(secret.key), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: toUtf8(secret.room), info: toUtf8('devairdrop/1 signalling') },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function seal(key, role, session, body) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: context(role, session) },
    key,
    toUtf8(JSON.stringify(body)),
  );
  return { v: 1, r: role, s: session, iv: toBase64Url(iv), d: toBase64Url(new Uint8Array(data)) };
}

/** Returns { session, body }, or null for anything not sealed by `role` with this key. */
export async function unseal(key, role, sealed) {
  if (!sealed || sealed.v !== 1 || sealed.r !== role) return null;
  if (typeof sealed.s !== 'string' || !TOKEN.test(sealed.s)) return null;
  if (typeof sealed.d !== 'string' || sealed.d.length > MAX_SEALED) return null;
  const iv = fromBase64Url(sealed.iv);
  const data = fromBase64Url(sealed.d);
  if (iv?.length !== 12 || !data) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: context(role, sealed.s) },
      key,
      data,
    );
    const body = JSON.parse(fromUtf8(new Uint8Array(plain)));
    return body && typeof body === 'object' ? { session: sealed.s, body } : null;
  } catch {
    return null;
  }
}

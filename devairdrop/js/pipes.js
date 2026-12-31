// Moves the bytes: `pump` sends files in small chunks, `Inbox` collects them and checks every one.

import { MAX_CHUNK, encodeChunk } from './protocol.js';

const SLAB = MAX_CHUNK * 16; // Read from disk about 1 MB at a time.
const HIGH_WATER = 1024 * 1024; // Stop above this much waiting data ...
const LOW_WATER = 256 * 1024; // ... and go on below this.
const FOLD = 4 * 1024 * 1024; // Hand chunks to the browser as one Blob, so they can leave memory.
const ACK_EVERY = 2 * 1024 * 1024;
const WINDOW = 64 * 1024 * 1024; // Never be further ahead than this of what the other device has put away.

/** The other side's offsets are only used when they fit the files. */
export const offsetsFit = (files, got) => got.length === files.length && got.every((n, i) => n <= files[i].size);

/** Resolves to true when everything went out, false when `alive()` said stop. Throws if a file can't be read. */
export async function pump({ id, files, got, channel, alive, onProgress, acked }) {
  channel.bufferedAmountLowThreshold = LOW_WATER;
  let sent = got.reduce((sum, n) => sum + n, 0);
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    let at = got[index];
    while (at < file.size) {
      const end = Math.min(at + SLAB, file.size);
      const slab = new Uint8Array(await file.slice(at, end).arrayBuffer());
      if (slab.length !== end - at) throw new Error('The file changed while it was being read.');
      for (let i = 0; i < slab.length; i += MAX_CHUNK) {
        if (channel.bufferedAmount > HIGH_WATER) await drained(channel, alive);
        while (acked && sent - acked() > WINDOW && alive() && channel.readyState === 'open') {
          await new Promise((resolve) => { setTimeout(resolve, 20); }); // Its disk is slower than the link.
        }
        if (!alive() || channel.readyState !== 'open') return false;
        const bytes = slab.subarray(i, i + MAX_CHUNK);
        channel.send(encodeChunk(id, index, at + i, bytes));
        sent += bytes.length;
      }
      at = end;
      onProgress?.(Math.max(0, sent - channel.bufferedAmount));
    }
  }
  while (channel.bufferedAmount > 0) { // Keep the progress honest while the last megabyte leaves.
    onProgress?.(sent - channel.bufferedAmount);
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    if (!alive() || channel.readyState !== 'open') return false;
  }
  onProgress?.(sent);
  return true;
}

function drained(channel, alive) {
  return new Promise((resolve) => {
    let timer = 0;
    const done = () => {
      clearInterval(timer);
      channel.removeEventListener('bufferedamountlow', done);
      channel.removeEventListener('close', done);
      resolve();
    };
    timer = setInterval(() => {
      if (!alive() || channel.readyState !== 'open' || channel.bufferedAmount <= LOW_WATER) done();
    }, 500);
    channel.addEventListener('bufferedamountlow', done);
    channel.addEventListener('close', done);
  });
}

/**
 * Collects one transfer. With a `store` the bytes go to the disk, otherwise they stay in Blobs.
 * onAck(n): n bytes are dealt with, so the sender may send more. onFail(error): the disk refused.
 */
export class Inbox {
  #folded;
  #loose;
  #looseSize;
  #store;
  #onAck;
  #onFail;
  #queue = Promise.resolve();
  #queued = 0; // Bytes on their way to the disk.
  #acked = 0;
  #over = false;
  #finishing = null;

  constructor(id, files, { store = null, onAck = null, onFail = null } = {}) {
    this.id = id;
    this.files = files;
    this.got = files.map(() => 0);
    this.total = files.reduce((sum, file) => sum + file.size, 0);
    this.received = 0;
    this.#store = store;
    this.#onAck = onAck;
    this.#onFail = onFail;
    this.#folded = files.map(() => []);
    this.#loose = files.map(() => []);
    this.#looseSize = files.map(() => 0);
  }

  get complete() {
    return this.received === this.total;
  }

  get store() { return this.#store; }

  /** 'ok', 'gap' (something before this chunk is missing) or 'bad' (it does not belong here). */
  accept({ id, index, offset, bytes }) {
    const file = this.files[index];
    if (this.#over || id !== this.id || !file || offset + bytes.length > file.size) return 'bad';
    const have = this.got[index];
    if (offset > have) return 'gap';
    const fresh = bytes.subarray(have - offset); // After a reconnect the start may be here already.
    if (!fresh.length) return 'ok';
    this.#loose[index].push(fresh);
    this.#looseSize[index] += fresh.length;
    this.got[index] += fresh.length;
    this.received += fresh.length;
    if (this.#looseSize[index] >= FOLD || this.got[index] === file.size) this.#fold(index);
    this.#ack();
    return 'ok';
  }

  #fold(index) {
    const blob = new Blob(this.#loose[index]);
    this.#loose[index] = [];
    this.#looseSize[index] = 0;
    if (!this.#store) {
      this.#folded[index].push(blob);
      return;
    }
    this.#queued += blob.size;
    this.#queue = this.#queue.then(async () => {
      if (this.#over) return;
      await this.#store.write(index, blob);
      this.#queued -= blob.size;
      this.#ack();
    }).catch((error) => {
      if (this.#over) return;
      this.#over = true;
      this.#onFail?.(error);
    });
  }

  #ack() {
    const n = this.received - this.#queued;
    if (this.#over || n - this.#acked < ACK_EVERY && !(n === this.total && n > this.#acked)) return;
    this.#acked = n;
    this.#onAck?.(n);
  }

  /** Resolves to the finished files. Every size is checked once more. */
  finish() {
    this.#finishing ??= (async () => {
      await this.#queue;
      if (this.#over) throw new Error('The transfer is over.');
      const files = [];
      for (const [i, meta] of this.files.entries()) {
        const parts = this.#store && meta.size ? [await this.#store.finish(i)] : this.#folded[i];
        const file = new File(parts, meta.name, { type: meta.type });
        if (file.size !== meta.size) throw new Error('The size does not match.');
        files.push(file);
      }
      return files;
    })();
    return this.#finishing;
  }

  /** Throws everything away. */
  discard() {
    this.#over = true;
    this.#folded = this.#loose = [];
    if (this.#store) this.#queue.then(() => this.#store.remove());
  }
}

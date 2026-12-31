// Big transfers wait on the disk instead of in memory, in a private folder that only this site can see.
// Every open page has its own folder and holds a lock on it. Folders without a lock are left over, and are removed.

const HOME = 'devairdrop-landing';
export const MEMORY_MAX = 200 * 1024 ** 2; // Up to here memory is fine and simpler.
export const MEMORY_LIMIT = 2 * 1024 ** 3; // Without disk storage nothing bigger is accepted.

const page = crypto.randomUUID();
let home = null;

export const hasDisk = () => typeof navigator !== 'undefined'
  && typeof navigator.storage?.getDirectory === 'function'
  && typeof navigator.locks?.request === 'function'
  && typeof globalThis.FileSystemFileHandle?.prototype?.createWritable === 'function';

async function clean(folder) {
  const names = [];
  for await (const name of folder.keys()) if (name !== page) names.push(name);
  for (const name of names) {
    await navigator.locks.request(`${HOME}/${name}`, { ifAvailable: true }, async (lock) => {
      if (lock) await folder.removeEntry(name, { recursive: true }).catch(() => {});
    });
  }
}

/** Takes this page's folder and throws away what closed pages left behind. */
export function openDisk() {
  home ??= (async () => {
    if (!hasDisk()) throw new Error('No disk storage in this browser');
    await new Promise((resolve, reject) => {
      navigator.locks.request(`${HOME}/${page}`, () => { resolve(); return new Promise(() => {}); }).catch(reject);
    });
    const root = await navigator.storage.getDirectory();
    const folder = await root.getDirectoryHandle(HOME, { create: true });
    await clean(folder).catch(() => {});
    return folder.getDirectoryHandle(page, { create: true });
  })();
  return home;
}

/** How many bytes this device can take in one go, never more than `limit`. */
export async function capacity(limit) {
  try {
    await openDisk();
    const { quota, usage } = await navigator.storage.estimate();
    const free = Math.max(0, quota - usage);
    return Math.min(limit, Math.max(free, MEMORY_MAX));
  } catch {
    return Math.min(limit, MEMORY_LIMIT);
  }
}

/** Where one transfer is written. Calls must come one after the other; Inbox takes care of that. */
export class DiskStore {
  #folder;
  #writers = new Map();

  constructor(id) {
    this.name = String(id);
    this.#folder = openDisk().then((own) => own.getDirectoryHandle(this.name, { create: true }));
    this.#folder.catch(() => {}); // The first write reports it.
  }

  async write(index, blob) {
    let writer = this.#writers.get(index);
    if (!writer) {
      const handle = await (await this.#folder).getFileHandle(String(index), { create: true });
      writer = await handle.createWritable();
      this.#writers.set(index, writer);
    }
    await writer.write(blob);
  }

  /** Closes the file and returns it. It stays on the disk; nothing is read into memory. */
  async finish(index) {
    await this.#writers.get(index).close();
    this.#writers.delete(index);
    return (await (await this.#folder).getFileHandle(String(index))).getFile();
  }

  async remove() {
    for (const writer of this.#writers.values()) await writer.abort().catch(() => {});
    this.#writers.clear();
    try { await (await openDisk()).removeEntry(this.name, { recursive: true }); } catch { /* Gone already. */ }
  }
}

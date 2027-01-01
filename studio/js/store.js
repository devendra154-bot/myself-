// Everything the studio saves lives in this browser's IndexedDB.
let dbp;
const open = () => (dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open("bommalata", 1);
  r.onupgradeneeded = () => {
    for (const s of ["projects", "assets", "presenters", "voices"]) r.result.createObjectStore(s, { keyPath: "id" });
    r.result.createObjectStore("kv");
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
const run = async (store, mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, mode);
    const q = fn(tx.objectStore(store));
    tx.oncomplete = () => res(q?.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
};
export const all = (s) => run(s, "readonly", (o) => o.getAll());
export const get = (s, id) => run(s, "readonly", (o) => o.get(id));
export const put = (s, v) => run(s, "readwrite", (o) => o.put(v));
export const del = (s, id) => run(s, "readwrite", (o) => o.delete(id));
export const kvGet = (k) => run("kv", "readonly", (o) => o.get(k));
export const kvPut = (k, v) => run("kv", "readwrite", (o) => o.put(v, k));
export const uid = () => crypto.randomUUID().slice(0, 13).replace("-", "");

// Assets: {id, name, kind: image|video|audio, blob}. Loaded media is cached for drawing.
const cache = new Map();
export async function addAsset(file, kind, name) {
  const a = { id: uid(), name: name || file.name || kind, kind, blob: file, created: Date.now() };
  await put("assets", a);
  return a;
}
export function loadAsset(id) {
  if (!id) return Promise.resolve(null);
  if (!cache.has(id)) cache.set(id, (async () => {
    const a = await get("assets", id);
    if (!a) return null;
    const url = URL.createObjectURL(a.blob);
    if (a.kind === "image") {
      const el = new Image(); el.src = url;
      await el.decode();
      return { ...a, url, el, w: el.naturalWidth, h: el.naturalHeight };
    }
    if (a.kind === "video") {
      const el = document.createElement("video");
      Object.assign(el, { src: url, muted: true, playsInline: true, preload: "auto" });
      await new Promise((ok, no) => { el.onloadeddata = ok; el.onerror = () => no(new Error(`This browser can't play “${a.name}”.`)); });
      if (!isFinite(el.duration)) { // recordings made in the browser carry no length until they are seeked
        await new Promise((ok) => { el.onseeked = ok; el.currentTime = 1e6; });
        el.onseeked = null; 
      }
      el.currentTime = 0;
      return { ...a, url, el, w: el.videoWidth, h: el.videoHeight, duration: el.duration };
    }
    return { ...a, url };
  })().catch((e) => { cache.delete(id); throw e; }));
  return cache.get(id);
}

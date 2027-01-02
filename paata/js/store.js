import { gone, plain } from "./telugu.js";
// Everything the listener saves stays in this browser.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem("paata:" + k)) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem("paata:" + k, JSON.stringify(v)); return true; } catch { return false; } };
export const load = read;
export const lib = { likes: read("likes", []), lists: read("lists", []), artists: read("artists", []), history: read("history", []) };
{ const has = [...lib.likes, ...lib.history, ...lib.lists.flatMap((l) => l.tracks)].some(gone); lib.likes = lib.likes.filter((t) => !gone(t)); lib.history = lib.history.filter((t) => !gone(t)); lib.lists.forEach((l) => (l.tracks = l.tracks.filter((t) => !gone(t)))); if (has) ["likes", "history", "lists"].forEach((k) => save(k, lib[k])); }
const keep = (k) => { if (!save(k, lib[k])) dispatchEvent(new CustomEvent("full")); dispatchEvent(new CustomEvent("library")); };
export const uid = () => Math.random().toString(36).slice(2, 10);
export const liked = (id) => lib.likes.some((t) => t.id === id);
export function toggleLike(t) { const on = liked(t.id); lib.likes = on ? lib.likes.filter((x) => x.id !== t.id) : [t, ...lib.likes]; keep("likes"); return !on; }
export function newList(name) { const l = { id: uid(), name: name.trim().slice(0, 80) || "My playlist", tracks: [] }; lib.lists.unshift(l); keep("lists"); return l; }
export function addTo(l, t) { if (l.tracks.some((x) => x.id === t.id)) return false; l.tracks.push(t); keep("lists"); return true; }
export const changed = () => keep("lists");
export function dropList(id) { lib.lists = lib.lists.filter((l) => l.id !== id); keep("lists"); }
export const follows = (id) => lib.artists.some((a) => a.id === id);
export function toggleArtist(a) { const on = follows(a.id); lib.artists = on ? lib.artists.filter((x) => x.id !== a.id) : [a, ...lib.artists]; keep("artists"); return !on; }
export function played(t) { lib.history = [t, ...lib.history.filter((x) => x.id !== t.id)].slice(0, 100); keep("history"); }
export function forget(id) { lib.likes = lib.likes.filter((t) => t.id !== id); lib.history = lib.history.filter((t) => t.id !== id); lib.lists.forEach((l) => (l.tracks = l.tracks.filter((t) => t.id !== id))); ["likes", "history", "lists"].forEach(keep); }
export const backup = () => JSON.stringify({ paata: 1, likes: lib.likes, lists: lib.lists, artists: lib.artists });
export function restore(text) {
  const d = JSON.parse(text), okT = (t) => t && typeof t.id === "string" && typeof t.title === "string";
  if (d.paata !== 1) throw new Error("not a backup");
  const merge = (a, b) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];
  lib.likes = merge(lib.likes, (d.likes || []).filter(okT)); lib.artists = merge(lib.artists, (d.artists || []).filter((a) => a?.id && a.name));
  lib.lists = merge(lib.lists, (d.lists || []).filter((l) => l?.id && Array.isArray(l.tracks)).map((l) => ({ id: String(l.id), name: String(l.name), tracks: l.tracks.filter(okT) })));
  ["likes", "artists", "lists"].forEach(keep);
}
// Songs added from this device
let dbp; const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open("paata", 1); r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("files", mode), r = f(t.objectStore("files")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const files = { all: () => tx("readonly", (s) => s.getAll()), get: (id) => tx("readonly", (s) => s.get(id)), put: (f) => tx("readwrite", (s) => s.put(f)), drop: (id) => tx("readwrite", (s) => s.delete(id)) };

// The person's own full copies of songs that are otherwise clips
let own = []; export let ownReady; export const loadOwn = () => (ownReady = files.all().then((l) => { own = l.map(({ blob, pic, ...t }) => t); return l; }).catch(() => []));
const names = (s) => plain(String(s || "").replace(/[,&]/g, " ")).split(" ").filter((w) => w.length > 2);
export function fullFor(t) {
  if (!t?.clip) return; const linked = own.find((o) => o.song === t.id); if (linked) return linked;
  const title = plain(t.title); return own.find((o) => { if (o.song || plain(o.title.replace(/^\d+[\s.\-_]+/, "")) !== title) return false; const about = [...names(o.film), ...(o.artist === "On this device" ? [] : names(o.artist))], its = new Set([...names(t.film), ...names(t.artist)]); return !about.length || about.some((w) => its.has(w)); });
}
loadOwn();

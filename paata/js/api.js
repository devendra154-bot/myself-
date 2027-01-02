// Music comes from Audius, an open network where artists publish full songs. No key or account is needed.
import { load, save } from "./store.js";
import { clip, isTelugu, unique, playable } from "./telugu.js";
const BASE = "https://api.audius.co/v1", APP = "Paata";
const pic = (a, n = "480x480") => { const u = a?.[n] || a?.["150x150"]; return typeof u === "string" && u.startsWith("https://") ? u : ""; };
// Covers live on many servers; keep one spare address in case the first is down.
const spare = (a) => { const u = pic(a), m = a?.mirrors?.find((x) => typeof x === "string" && x.startsWith("https://")); return u && m ? m.replace(/\/$/, "") + new URL(u).pathname : ""; };
const track = (t) => ({ id: t.id, title: t.title, artist: t.user?.name || "Unknown artist", artistId: t.user?.id, art: pic(t.artwork), art2: spare(t.artwork), dur: t.duration, genre: t.genre || "", plays: t.play_count || 0, date: t.release_date || t.created_at || "", link: t.permalink || "" });
const usable = (t) => t?.id && t.user && t.is_streamable !== false && !t.is_delete && !t.is_stream_gated && t.access?.stream !== false && t.duration > 30;
const artist = (u) => ({ id: u.id, name: u.name, art: pic(u.profile_picture), art2: spare(u.profile_picture), fans: u.follower_count || 0, bio: u.bio || "" });
const list = (p) => ({ id: p.id, name: p.playlist_name, by: p.user?.name || "", art: pic(p.artwork), art2: spare(p.artwork), count: p.track_count });
const memo = new Map();
async function ask(path, q = {}) {
  const url = `${BASE}${path}?${new URLSearchParams({ ...q, app_name: APP })}`, hit = memo.get(url);
  if (hit && Date.now() - hit.at < 6e5) return hit.data;
  let r; try { r = await fetch(url, { signal: AbortSignal.timeout(15000) }); } catch { throw new Error(navigator.onLine ? "The music service didn't answer. Try again in a moment." : "You're offline. Songs you added from this device still play."); }
  if (!r.ok) throw new Error(r.status === 404 ? "That isn't available any more." : "The music service is busy. Try again in a moment.");
  const data = (await r.json()).data; memo.set(url, { at: Date.now(), data }); return data;
}
const tracks = async (path, q) => ((await ask(path, q)) || []).filter(usable).map(track);
export const streamUrl = (id) => `${BASE}/tracks/${encodeURIComponent(id)}/stream?app_name=${APP}`;
export const trending = (q = {}) => tracks("/tracks/trending", { time: "week", limit: 100, ...q });
export const findTracks = (query) => tracks("/tracks/search", { query, limit: 40 });
export const findArtists = async (query) => ((await ask("/users/search", { query, limit: 12 })) || []).filter((u) => u.track_count > 0).map(artist);
export const findLists = async (query) => ((await ask("/playlists/search", { query, limit: 12 })) || []).filter((p) => !p.is_private).map(list);
export const topLists = async () => ((await ask("/playlists/trending", { time: "week", limit: 12 })) || []).map(list);
export const getTrack = async (id) => { if (/^[ai]-/.test(id)) { const s = (await telugu()).all.find((x) => x.id === id); if (!s) throw new Error("That song isn't in the list any more."); return s; } const t = await ask(`/tracks/${encodeURIComponent(id)}`); if (!usable(t)) throw new Error("That song isn't available any more."); return track(t); };
export const getArtist = async (id) => artist(await ask(`/users/${encodeURIComponent(id)}`));
export const artistTracks = (id) => tracks(`/users/${encodeURIComponent(id)}/tracks`, { sort: "plays", limit: 60 });
export const getList = async (id) => { const p = await ask(`/playlists/${encodeURIComponent(id)}`); return list(Array.isArray(p) ? p[0] : p); };
export const listTracks = (id) => tracks(`/playlists/${encodeURIComponent(id)}/tracks`);

/* ---- The daily edition ---- */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function seeded(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
// Thirty songs picked for one date: no repeats from the last three days, one song per artist.
export function pickMix(pool, day, recent = []) {
  const r = seeded(day), old = new Set(recent), one = new Set(), seen = new Set(), all = pool.filter((t) => !seen.has(t.id) && seen.add(t.id)).map((t) => [r(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const who = (t) => t.artistId || t.id, pick = [...all.filter((t) => !old.has(t.id)), ...all.filter((t) => old.has(t.id))].filter((t) => !one.has(who(t)) && one.add(who(t)));
  return pick.slice(0, 30);
}
// 30 songs with an even share of each kind, so one big collection does not fill the day
export function pickEach(pool, day, recent) {
  const by = [...new Set(pool.map((t) => t.kind))].map((k) => pickMix(pool.filter((t) => t.kind === k), day, recent)), out = [];
  for (let i = 0; i < 30; i++) for (const l of by) if (l[i]) out.push(l[i]);
  return out.slice(0, 30);
}
// Telugu songs, listed in telugu.json, which the website rebuilds every day.
let te; export function telugu() {
  const day = dayKey(); if (te?.day === day && Date.now() - te.at < 36e5) return te.p;
  te = { day, at: Date.now(), p: (async () => {
    let d; try { const r = await fetch(`telugu.json?${day}`, { cache: "no-cache", signal: AbortSignal.timeout(15000) }); if (!r.ok) throw 0; d = await r.json(); save("telugu", d); } catch { d = load("telugu", null); }
    const ok = (d?.songs || []).filter(playable), full = (d?.full || []).filter(playable); if (!ok.length && !full.length) { te = null; throw new Error("Telugu songs couldn't load. Check your connection."); }
    const past = load("temixes", []).filter((m) => m.day !== day && m.full).slice(0, 3), old = past.flatMap((m) => [...m.ids, ...m.full]), mix = pickMix(ok, day, old), fullMix = pickEach(full, day, old);
    save("temixes", [{ day, ids: mix.map((t) => t.id), full: fullMix.map((t) => t.id) }, ...past]);
    return { all: [...ok, ...full], clips: ok, full, mix, fullMix, top: ok.filter((t) => t.rank).sort((a, b) => a.rank - b.rank), fresh: [...ok].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 200), at: d.at };
  })() }; return te.p;
}
// Any Telugu film song in Apple's catalogue, as its 30-second clip
export async function findTelugu(term) {
  const r = await fetch("https://itunes.apple.com/search?" + new URLSearchParams({ term, country: "in", media: "music", entity: "song", limit: 100 }), { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error("search");
  return unique((await r.json()).results.filter(isTelugu).map(clip)).filter(playable);
}
export async function today() {
  const day = dayKey(), c = load("today", null); if (c?.day === day && Date.now() - c.at < 36e5) return c;
  try {
    const got = await Promise.allSettled([trending(), trending({ time: "month" }), tracks("/tracks/trending/underground", { limit: 60 })]), ok = got.flatMap((g) => (g.status === "fulfilled" ? [g.value] : []));
    if (!ok.length || got[0].status === "rejected") throw got[0].reason;
    const song = (t) => t.dur >= 60 && t.dur <= 480; // charts also hold hour-long DJ sets and talks
    const pool = ok.flat().filter(song), past = (load("mixes", []) || []).filter((m) => m.day !== day).slice(0, 3);
    const mix = c?.day === day ? c.mix : pickMix(pool, day, past.flatMap((m) => m.ids)), fresh = pool.filter((t, i) => t.date && Date.now() - new Date(t.date) < 21 * 864e5 && pool.findIndex((x) => x.id === t.id) === i).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 24);
    const out = { day, at: Date.now(), mix, chart: got[0].value.filter(song).slice(0, 50), fresh }; save("today", out); save("mixes", [{ day, ids: mix.map((t) => t.id) }, ...past]); return out;
  } catch (e) { if (c) return { ...c, stale: true }; throw e; }
}

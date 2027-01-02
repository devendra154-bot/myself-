// Music comes from Audius, an open network where artists publish full songs. No key or account is needed.
import { load, save } from "./store.js";
import { playable, clip, isSong, unique, plain, filmOf, songKey, STARS, byFilm } from "./telugu.js";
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
// Apple's whole catalogue, kept to Telugu and Tamil
const LANGS = ["Telugu", "Tamil"], found = new Map();
const raw = async (path, q) => { const r = await fetch(`https://itunes.apple.com/${path}?${new URLSearchParams({ country: "in", ...q })}`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status === 403 ? "Too many searches just now. Wait a minute and try again." : "More songs couldn't load. Try again in a moment."); return (await r.json()).results; };
const apple = async (path, q) => unique((await raw(path, q)).flatMap((x) => LANGS.filter((l) => isSong(x, l)).map((l) => clip(x, l))).filter(playable));
export async function searchAll(q) { const k = q.toLowerCase(); if (!found.has(k)) found.set(k, await apple("search", { term: q, media: "music", entity: "song", limit: 200 })); return found.get(k); }
// Films whose name matches, each with all of its songs, Telugu before Tamil
const films = new Map();
export async function searchFilms(q) {
  const key = plain(q), words = key.split(" ").filter((w) => w && !/^(songs?|movie|film|cinema|telugu|tamil)$/.test(w)); if (!words.length) return []; if (films.has(key)) return films.get(key);
  const groups = new Map();
  for (const a of await raw("search", { term: words.join(" "), media: "music", entity: "album", limit: 100 })) {
    const film = filmOf(a.collectionName || ""), name = plain(film); if (!LANGS.includes(a.primaryGenreName) || !words.every((w) => name.includes(w))) continue;
    const id = a.primaryGenreName + name, g = groups.get(id) || { film, name, lang: a.primaryGenreName, albums: [] }; g.albums.push(a); groups.set(id, g);
  }
  // Songs come before background music
  const score = (a) => /background|score|\bbgm\b|\bost\b|karaoke|dialogue/i.test(a.collectionName), big = (g) => Math.max(...g.albums.map((a) => (score(a) ? 0 : a.trackCount))), exact = (g) => g.name === words.join(" ");
  const pick = [...groups.values()].sort((a, b) => exact(b) - exact(a) || (big(a) === 0) - (big(b) === 0) || LANGS.indexOf(a.lang) - LANGS.indexOf(b.lang) || big(b) - big(a)).slice(0, 10);
  pick.forEach((g) => (g.albums = g.albums.sort((a, b) => score(a) - score(b) || b.trackCount - a.trackCount).slice(0, 12)));
  const ids = pick.flatMap((g) => g.albums.map((a) => a.collectionId)), got = []; for (let i = 0; i < ids.length && i < 80; i += 40) got.push(...(await raw("lookup", { id: ids.slice(i, i + 40).join(","), entity: "song", limit: 200 })));
  // Film dialogues are sold as albums too, often without saying so, but their tracks are short. They go after the songs.
  const talk = new Set(ids.filter((id) => { const l = got.filter((x) => x.wrapperType === "track" && x.collectionId === id && x.trackTimeMillis).map((x) => x.trackTimeMillis).sort((x, y) => x - y); return l.length && l[l.length >> 1] < 9e4; }));
  const out = pick.map((g) => { g.albums.sort((a, b) => (score(a) || talk.has(a.collectionId)) - (score(b) || talk.has(b.collectionId))); const seen = new Set(); return { film: g.film, lang: g.lang, songs: g.albums.flatMap((a) => got.filter((x) => x.wrapperType === "track" && x.collectionId === a.collectionId && x.previewUrl && new Date(x.releaseDate) <= Date.now()).sort((x, y) => x.discNumber - y.discNumber || x.trackNumber - y.trackNumber)).map((x) => ({ ...clip(x, g.lang), film: g.film })).filter((s) => playable(s) && !seen.has(plain(s.title)) && seen.add(plain(s.title))) }; }).filter((g) => g.songs.length);
  films.set(key, out); return out;
}
export const getTrack = async (id) => { if (/^[ai]-/.test(id)) { const s = (await telugu()).all.find((x) => x.id === id) || (id[0] === "a" && (await apple("lookup", { id: id.slice(2) }).catch(() => []))[0]); if (!s) throw new Error("That song isn't in the list any more."); return s; } const t = await ask(`/tracks/${encodeURIComponent(id)}`); if (!usable(t)) throw new Error("That song isn't available any more."); return track(t); };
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
// Telugu and Tamil songs, listed in telugu.json, which the website rebuilds every day.
let te, yt = load("telugu", null)?.yt || {}; const blocked = new Set();
// The YouTube video that has the full song, if one is known
export const ytFor = (t) => { const v = t?.clip && yt[songKey(t)]; return /^[\w-]{11}$/.test(v || "") && !blocked.has(v) ? v : ""; };
export const ytBad = (v) => blocked.add(v);
export function telugu() {
  const day = dayKey(); if (te?.day === day && Date.now() - te.at < 36e5) return te.p;
  te = { day, at: Date.now(), p: (async () => {
    let d; try { const r = await fetch(`telugu.json?${day}`, { cache: "no-cache", signal: AbortSignal.timeout(15000) }); if (!r.ok) throw 0; d = await r.json(); save("telugu", d); } catch { d = load("telugu", null); }
    yt = d?.yt || {}; const clips = (d?.songs || []).filter(playable), full = (d?.full || []).filter(playable), all = [...clips, ...full]; if (!all.length) { te = null; throw new Error("Songs couldn't load. Check your connection."); }
    const past = load("temixes", []).filter((m) => m.day !== day).slice(0, 3), old = past.flatMap((m) => m.ids || []), langs = {};
    for (const lang of ["Telugu", "Tamil"]) { const l = clips.filter((t) => t.genre === lang), more = l.filter((t) => !t.rank); langs[lang] = { top: l.filter((t) => t.rank).sort((a, b) => a.rank - b.rank), more, mix: pickMix(more, day + lang, old) }; }
    save("temixes", [{ day, ids: Object.values(langs).flatMap((l) => l.mix.map((t) => t.id)) }, ...past]);
    return { all, langs, full, films: unique(clips.filter(ytFor)), stars: STARS.map(([id, name, list]) => ({ id, name, films: byFilm(list, unique(clips)).map((f) => ({ ...f, songs: [...f.songs].sort((a, b) => !!ytFor(b) - !!ytFor(a)) })) })).filter((s) => s.films.length), kinds: [...new Set(full.map((t) => t.kind))], at: d.at };
  })() }; return te.p;
}

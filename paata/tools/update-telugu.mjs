// Builds paata/telugu.json. Audio only, no key needed.
//   songs: Apple's Telugu chart and top albums, as the official 30-second clips
//   full:  whole songs from Internet Archive collections that are old or openly licensed
//   node paata/tools/update-telugu.mjs [address of the previous telugu.json]
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { clip, isTelugu, unique, playable } from "../js/telugu.js";
const APPLE = "https://itunes.apple.com", TELUGU = 1265;
export const FULL = [
  { item: "uesiap", by: "UESI-AP", kind: "Christian", licence: "CC BY-NC-ND 3.0" },
  { item: "jamendo-186004", by: "Lakshmi Valli Devi Bijibilla", kind: "Devotional", licence: "CC BY-NC-ND 3.0" },
  { item: "pnm-workers-songs", by: "Praja Natya Mandali", kind: "Folk", licence: "CC BY-NC-SA 4.0" },
  { item: "bhagavansreekrishna", by: "Lord Krishna songs", kind: "Devotional", licence: "CC0" },
  { item: "Telugu_songs_1932-1939", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
  { item: "1939pasupatastram", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
];
export const PEOPLE = ["S. Thaman telugu", "Devi Sri Prasad telugu", "M.M. Keeravani telugu", "Anirudh Ravichander telugu", "Sid Sriram telugu", "S.P. Balasubrahmanyam telugu", "Shreya Ghoshal telugu", "Mani Sharma telugu", "Ghantasala", "Mickey J. Meyer telugu"];
const MAX = 1500;
// Earlier songs stay after the new ones, so the list grows and a bad day cannot shrink it
export const topUp = (now, before) => unique([...now, ...before.map(({ rank, ...s }) => s)]).filter((s, i, l) => l.findIndex((x) => x.id === s.id) === i).slice(0, MAX);
const get = async (u, tries = 3) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(25000) }); if (r.ok) return r.json();
  if (tries > 1 && [403, 429, 500, 502, 503].includes(r.status)) { await new Promise((done) => setTimeout(done, 25000)); return get(u, tries - 1); } // Apple limits requests per minute
  throw new Error(`${r.status} from ${new URL(u).host}`);
};
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
const nice = (s) => { s = s.replace(/_/g, " ").replace(/\s+/g, " ").trim(); return /[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s.toLowerCase().replace(/(^|\s)([a-z])/g, (m) => m.toUpperCase()); };
const secs = (v) => (String(v || "").includes(":") ? String(v).split(":").reduce((a, x) => a * 60 + +x, 0) : Math.round(+v || 0));
export function fullSongs(c, files) {
  return files.filter((f) => /\.mp3$/i.test(f.name) && !/intro(duction)?\b|english|demo\b|title music|dialogue/i.test(f.name) && secs(f.length) >= 60 && secs(f.length) <= 720).map((f) => {
    const base = f.name.split("/").pop().replace(/\.mp3$/i, ""); let title, artist = c.by, film = "", date = "";
    if (c.old) { const p = base.split("-").map((x) => x.trim()); date = p[0]; film = p[1] || ""; artist = /^x+$/i.test(p[2] || "x") ? c.by : p[2].replace(/,\s*/g, ", "); title = p[3] || p[2] || base; }
    else { const t = f.title && !/^(\d+|new)$/i.test(f.title) ? f.title : base.replace(/([a-z])([A-Z])/g, "$1 $2"); title = t.replace(/^.*-\s*\d+[\s.-]+/, "").replace(/^\d+[\s.-]*/, ""); if (c.item === "pnm-workers-songs" && f.artist) artist = `${f.artist}, ${c.by}`; }
    return { id: `i-${hash(c.item + "/" + f.name)}`, title: nice(title || base), artist, film, art: "", src: `https://archive.org/download/${c.item}/${f.name.split("/").map(encodeURIComponent).join("/")}`, dur: secs(f.length), genre: "Telugu full", kind: c.kind, date, link: `https://archive.org/details/${c.item}`, licence: c.licence };
  }).filter(playable);
}
async function apple() {
  const ids = async (k) => (await get(`${APPLE}/in/rss/${k}/limit=100/genre=${TELUGU}/json`)).feed.entry.map((e) => e.id.attributes["im:id"]);
  const look = async (l, n, more = "") => { const out = []; for (let i = 0; i < l.length; i += n) try { out.push(...(await get(`${APPLE}/lookup?id=${l.slice(i, i + n).join(",")}&country=in${more}`)).results); } catch (e) { console.log("lookup skipped:", e.message); } return out; };
  const chart = await ids("topsongs"), rank = new Map(chart.map((id, i) => [id, i + 1])), top = (await look(chart, 50)).filter((x) => x.previewUrl).map((x) => ({ ...clip(x), rank: rank.get(String(x.trackId)) })).sort((a, b) => a.rank - b.rank);
  if (top.length < 20) throw new Error("the chart came back too short");
  const albums = await ids("topalbums").catch(() => []), rest = (await look(albums, 20, "&entity=song&limit=200")).filter(isTelugu).map(clip);
  const more = []; const turn = Math.floor(Date.now() / 432e5) % PEOPLE.length; // start at a different name each run
  for (const term of [...PEOPLE.slice(turn), ...PEOPLE.slice(0, turn)]) try { more.push(...(await get(`${APPLE}/search?${new URLSearchParams({ term, country: "in", media: "music", entity: "song", limit: 200 })}`, 1)).results.filter(isTelugu).map(clip)); } catch (e) { console.log("searches stopped at", term, e.message); break; }
  return unique([...top, ...rest, ...more]).filter(playable).filter((s, i, l) => l.findIndex((x) => x.id === s.id) === i).slice(0, MAX);
}
async function main() {
  const out = new URL("../telugu.json", import.meta.url), prev = process.argv[2]; let old = {};
  for (const f of [async () => prev && get(prev), async () => JSON.parse(await readFile(out, "utf8"))]) try { const d = await f(); if (d?.songs?.length) { old = { songs: d.songs.filter(playable), full: (d.full || []).filter(playable), at: d.at }; break; } } catch {}
  let songs, at = new Date().toISOString(); try { songs = topUp(await apple(), old.songs || []); } catch (e) { console.log("Chart not refreshed:", e.message); songs = old.songs || []; at = old.at; process.exitCode = 1; }
  const full = []; for (const c of FULL) try { const l = fullSongs(c, (await get(`https://archive.org/metadata/${c.item}`)).files || []); full.push(...l); console.log(c.item, l.length); } catch (e) { const l = (old.full || []).filter((s) => s.link.endsWith("/" + c.item)); full.push(...l); console.log(c.item, "kept from last time:", l.length, e.message); }
  if (!songs.length && !full.length) return;
  await writeFile(out, JSON.stringify({ at, songs, full })); console.log(`${songs.length} chart and album songs, ${full.length} full songs`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

// Builds paata/telugu.json, no key needed:
//   trending Telugu and Tamil songs from Apple's daily charts (30-second clips, which is all Apple shares freely), and
//   full old film songs and folk songs from Internet Archive collections that are old or openly licensed.
//   node paata/tools/update-telugu.mjs [address of the previous telugu.json]
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { playable, clip, isSong, unique, STARS, fromAlbum, byFilm } from "../js/telugu.js";
import { youtube } from "./youtube.mjs";
const APPLE = "https://itunes.apple.com", LANGS = { Telugu: 1265, Tamil: 1264 }, MAX = 1000;
const PEOPLE = { Telugu: ["S. Thaman telugu", "Devi Sri Prasad telugu", "Anirudh Ravichander telugu", "Sid Sriram telugu", "S.P. Balasubrahmanyam telugu", "Mani Sharma telugu"], Tamil: ["Anirudh Ravichander tamil", "A.R. Rahman tamil", "Yuvan Shankar Raja", "Harris Jayaraj", "G.V. Prakash Kumar", "Santhosh Narayanan"] };
export const FULL = [
  { item: "muthalsuvadu", by: "The PRIME8s", kind: "Tamil indie", genre: "Tamil full", licence: "CC BY 3.0", art: "muthalsuvadu_cover.jpg" },
  { item: "uyirinvali", by: "The PRIME8s", kind: "Tamil indie", genre: "Tamil full", licence: "CC BY 3.0", art: "uyirinvali_1_front.jpg" },
  { item: "solanbe", by: "The PRIME8s", kind: "Tamil indie", genre: "Tamil full", licence: "CC BY 3.0", art: "solanbe_1_front.jpg" },
  { item: "pnm-workers-songs", by: "Praja Natya Mandali", kind: "Folk", licence: "CC BY-NC-SA 4.0" },
  { item: "Telugu_songs_1932-1939", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
  { item: "1939pasupatastram", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
  { item: "PrajanatyaMandali-subplan", by: "Praja Natya Mandali", kind: "Folk", licence: "CC BY-NC-SA 4.0" },
];
const get = async (u, tries = 2) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(25000) }).catch((e) => ({ status: e.name })); if (r.ok) return r.json();
  if (tries > 1) { await new Promise((done) => setTimeout(done, 4000)); return get(u, tries - 1); }
  throw new Error(`${r.status} from ${new URL(u).host}`);
};
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
const nice = (s) => { s = s.replace(/_/g, " ").replace(/\s+/g, " ").trim(); return /[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s.toLowerCase().replace(/(^|\s)([a-z])/g, (m) => m.toUpperCase()); };
const secs = (v) => (String(v || "").includes(":") ? String(v).split(":").reduce((a, x) => a * 60 + +x, 0) : Math.round(+v || 0));
export function fullSongs(c, files) {
  return files.filter((f) => /\.mp3$/i.test(f.name) && !/intro(duction)?\b|english|demo\b|title music|dialogue|outro|f4v/i.test(f.name) && secs(f.length) >= (c.min || 60) && secs(f.length) <= 720).map((f) => {
    const base = f.name.split("/").pop().replace(/\.mp3$/i, ""); let title, artist = c.by, film = "", date = "";
    if (c.old) { const p = base.split("-").map((x) => x.trim()); date = p[0]; film = p[1] || ""; artist = /^x+$/i.test(p[2] || "x") ? c.by : p[2].replace(/,\s*/g, ", "); title = p[3] || p[2] || base; }
    else { const t = f.title && !/^(\d+|new)$/i.test(f.title) ? f.title : base; title = (/\s/.test(t) ? t : t.replace(/([a-z])([A-Z])/g, "$1 $2")).replace(/^.*-\s*\d+[\s.-]+/, "").replace(/^\d+[\s.-]*/, ""); if (/^(Folk|Tamil indie)$/.test(c.kind) && f.artist) artist = `${f.artist}, ${c.by}`; }
    return { id: `i-${hash(c.item + "/" + f.name)}`, title: nice(title || base), artist, film, art: c.art ? `https://archive.org/download/${c.item}/${c.art}` : "", src: `https://archive.org/download/${c.item}/${f.name.split("/").map(encodeURIComponent).join("/")}`, dur: secs(f.length), genre: c.genre || "Telugu full", kind: c.kind, date, link: `https://archive.org/details/${c.item}`, licence: c.licence };
  }).filter((s, i, l) => playable(s) && l.findIndex((x) => x.title === s.title) === i);
}
// Earlier songs stay after the new ones, so the list grows and a bad day cannot shrink it
export const topUp = (now, before) => unique([...now, ...before.map(({ rank, ...s }) => s)]).slice(0, MAX);
async function apple(lang) {
  const ids = async (k) => (await get(`${APPLE}/in/rss/${k}/limit=100/genre=${LANGS[lang]}/json`)).feed.entry.map((e) => e.id.attributes["im:id"]);
  const look = async (l, n, more = "") => { const out = []; for (let i = 0; i < l.length; i += n) try { out.push(...(await get(`${APPLE}/lookup?id=${l.slice(i, i + n).join(",")}&country=in${more}`)).results); } catch (e) { console.log("lookup skipped:", e.message); } return out; };
  const chart = await ids("topsongs"), rank = new Map(chart.map((id, i) => [id, i])), top = unique((await look(chart, 50)).filter((x) => x.previewUrl).sort((a, b) => rank.get(String(a.trackId)) - rank.get(String(b.trackId))).map((x) => clip(x, lang)).filter(playable)).map((s, i) => ({ ...s, rank: i + 1 }));
  if (top.length < 20) throw new Error("the chart came back too short");
  const more = (await look(await ids("topalbums").catch(() => []), 20, "&entity=song&limit=200")).filter((x) => isSong(x, lang));
  const turn = Math.floor(Date.now() / 432e5); // two names each run, so Apple is not asked too much
  for (const n of [0, 1]) try { const term = PEOPLE[lang][(turn * 2 + n) % PEOPLE[lang].length]; more.push(...(await get(`${APPLE}/search?${new URLSearchParams({ term, country: "in", media: "music", entity: "song", limit: 200 })}`, 1)).results.filter((x) => isSong(x, lang))); } catch (e) { console.log("search skipped:", e.message); }
  const his = lang === "Telugu" ? (await look(STARS.flatMap((s) => s[2].flatMap((f) => f[1])), 12, "&entity=song&limit=200")).filter(fromAlbum).map((x) => ({ ...clip(x, lang), album: x.collectionId })).filter(playable) : [];
  return [...top, ...his, ...more.map((x) => clip(x, lang)).filter(playable)];
}
async function main() {
  const out = new URL("../telugu.json", import.meta.url), prev = process.argv[2], old = { songs: [], full: [], yt: {}, tried: {} };
  for (const f of [async () => prev && get(prev), async () => JSON.parse(await readFile(out, "utf8"))]) try { const d = await f(); for (const k of ["yt", "tried"]) old[k] = { ...d?.[k], ...old[k] }; for (const k of ["songs", "full"]) { const l = (d?.[k] || []).filter(playable); if (l.length > old[k].length) { old[k] = l; if (k === "songs") old.at = d.at; } } } catch {}
  const songs = []; let at = new Date().toISOString();
  for (const lang of Object.keys(LANGS)) { const before = old.songs.filter((s) => s.genre === lang); try { songs.push(...topUp(await apple(lang), before)); } catch (e) { console.log(`${lang} chart not refreshed:`, e.message); songs.push(...before); at = old.at || at; process.exitCode = 1; } }
  const full = (await Promise.all(FULL.map(async (c) => {
    const before = old.full.filter((s) => s.link.endsWith("/" + c.item));
    try { const l = fullSongs(c, (await get(`https://archive.org/metadata/${c.item}`)).files || []); if (!l.length) throw new Error("came back empty"); console.log(c.item, l.length); return l; }
    catch (e) { console.log(c.item, "kept from last time:", before.length, e.message); return before; }
  }))).flat();
  if (songs.length + full.length < 500) { console.log(`Only ${songs.length + full.length} songs, so the last list stays.`); process.exitCode = 1; return; }
  await writeFile(out, JSON.stringify({ at, songs, full, ...(await youtube(songs, old)) })); for (const l of Object.keys(LANGS)) console.log(l, songs.filter((s) => s.genre === l).length, "songs,", songs.filter((s) => s.genre === l && s.rank).length, "in the chart"); console.log(full.length, "full songs"); for (const [, name, films] of STARS) console.log(byFilm(films, songs).reduce((n, f) => n + f.songs.length, 0), name);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

// Builds paata/telugu.json: full Telugu songs, audio only, no key needed.
// They come from Internet Archive collections that are old or that their makers shared under an open licence.
//   node paata/tools/update-telugu.mjs [address of the previous telugu.json]
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { playable } from "../js/telugu.js";
export const FULL = [
  { item: "uesiap", by: "UESI-AP", kind: "Christian", licence: "CC BY-NC-ND 3.0" },
  { item: "jamendo-186004", by: "Lakshmi Valli Devi Bijibilla", kind: "Devotional", licence: "CC BY-NC-ND 3.0" },
  { item: "pnm-workers-songs", by: "Praja Natya Mandali", kind: "Folk", licence: "CC BY-NC-SA 4.0" },
  { item: "bhagavansreekrishna", by: "Lord Krishna songs", kind: "Devotional", licence: "CC0" },
  { item: "Telugu_songs_1932-1939", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
  { item: "1939pasupatastram", by: "1930s films", kind: "Classic film", licence: "Public domain", old: true },
  { item: "PrajanatyaMandali-subplan", by: "Praja Natya Mandali", kind: "Folk", licence: "CC BY-NC-SA 4.0" },
  { item: "vemanayogi", by: "Vemana poems", kind: "Devotional", licence: "CC0" },
  { item: "annamayya-adhyatma-sankeertanalu-vol.15-madakasira-krishnaprabhavathi-avadhani", by: "Madakasira Krishnaprabhavathi", kind: "Annamayya", licence: "CC0", min: 120 },
  { item: "annamayya-adhyatma-sankeertanalu-vol.2315-vidwan-sukhavasi-mallikarjunarao", by: "Sukhavasi Mallikarjunarao", kind: "Annamayya", licence: "CC0", min: 120 },
  { item: "annamayya-adhyatma-sankeertanalu-vol.12315-dr.-veluvolu-nagarajyalakshmi", by: "Dr. Veluvolu Nagarajyalakshmi", kind: "Annamayya", licence: "CC0", min: 120 },
  { item: "annamayya-adhyatma-sankeertanalu-vol.15-puvvada-tikkana-somayaji", by: "Puvvada Tikkana Somayaji", kind: "Annamayya", licence: "CC0", min: 120 },
  { item: "annamayya-adhyatma-sankeertanalu-vol.15-noori-kodanda-ram", by: "Noori Kodanda Ram", kind: "Annamayya", licence: "CC0", min: 120 },
  { item: "annamayya-adhyatma-sankeertanalu-vol.15-pro.-p.-haripadmarani", by: "Prof. P. Haripadmarani", kind: "Annamayya", licence: "CC0", min: 120 },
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
  return files.filter((f) => /\.mp3$/i.test(f.name) && !/intro(duction)?\b|english|demo\b|title music|dialogue/i.test(f.name) && secs(f.length) >= (c.min || 60) && secs(f.length) <= 720).map((f) => {
    const base = f.name.split("/").pop().replace(/\.mp3$/i, ""); let title, artist = c.by, film = "", date = "";
    if (c.old) { const p = base.split("-").map((x) => x.trim()); date = p[0]; film = p[1] || ""; artist = /^x+$/i.test(p[2] || "x") ? c.by : p[2].replace(/,\s*/g, ", "); title = p[3] || p[2] || base; }
    else { const t = f.title && !/^(\d+|new)$/i.test(f.title) ? f.title : base; title = (/\s/.test(t) ? t : t.replace(/([a-z])([A-Z])/g, "$1 $2")).replace(/^.*-\s*\d+[\s.-]+/, "").replace(/^\d+[\s.-]*/, ""); if (c.kind === "Folk" && f.artist) artist = `${f.artist}, ${c.by}`; }
    return { id: `i-${hash(c.item + "/" + f.name)}`, title: nice(title || base), artist, film, art: "", src: `https://archive.org/download/${c.item}/${f.name.split("/").map(encodeURIComponent).join("/")}`, dur: secs(f.length), genre: "Telugu full", kind: c.kind, date, link: `https://archive.org/details/${c.item}`, licence: c.licence };
  }).filter(playable);
}
async function main() {
  const out = new URL("../telugu.json", import.meta.url), prev = process.argv[2]; let old = [];
  for (const f of [async () => prev && get(prev), async () => JSON.parse(await readFile(out, "utf8"))]) try { const l = ((await f())?.full || []).filter(playable); if (l.length > old.length) old = l; } catch {}
  const full = (await Promise.all(FULL.map(async (c) => {
    const before = old.filter((s) => s.link.endsWith("/" + c.item));
    try { const l = fullSongs(c, (await get(`https://archive.org/metadata/${c.item}`)).files || []); if (!l.length) throw new Error("came back empty"); console.log(c.item, l.length); return l; }
    catch (e) { console.log(c.item, "kept from last time:", before.length, e.message); return before; }
  }))).flat();
  if (full.length < 500) { console.log(`Only ${full.length} songs, so the last list stays.`); process.exitCode = 1; if (old.length > full.length) await writeFile(out, JSON.stringify({ at: new Date().toISOString(), full: old })); return; }
  await writeFile(out, JSON.stringify({ at: new Date().toISOString(), full })); console.log(`${full.length} full songs`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

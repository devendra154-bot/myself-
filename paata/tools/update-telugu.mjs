// Builds paata/telugu.json from the music labels' own YouTube channels, using YouTube's public feeds. No key is needed.
//   node paata/tools/update-telugu.mjs [address of the previous telugu.json]
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const LABELS = { UCNApqoVYJbYSrni4YsbXzyQ: "Aditya Music", "UCyhgNoFwssv3hG-gc29sEnw": "Lahari Music", UCnJjcn5FrgrOEp5_N45ZLEQ: "T-Series Telugu", UC68nKdrLbLL0Vj7ilVkLmmg: "Saregama Telugu", UCWqyzn3cDkRDh3kRGWrIQwA: "Mango Music", "UCSXwEK86-OWEn_QF65X7c7Q": "Junglee Music Telugu", UCWO7fKdX8VDcVjacgMUfI0g: "Think Music Telugu", UC2V5vzgmEmoiWqXfM2jN5_w: "Tips Telugu" };
const text = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, "&");
const NOT = /juke\s?box|trailer|teaser|promo\b|glimpse|#?shorts?\b|scenes?\b|back (to|2) back|\bb2b\b|non.?stop|\bsongs\b|playlist|\bhits\b|full album|\bost\b|\bbgm\b|interview|launch|event|press meet|making|rewind|motion poster|first look|mash.?up|\bmix\b|\bspeech\b|behind the|hindi|tamil|kannada|malayalam|cover version/i;
const YES = /\b(song|lyrical|lyric|audio|video song|full song|4k|8k)\b|పాట/i;
export const isSong = (t) => YES.test(t) && !NOT.test(t) && (t.match(/#/g) || []).length < 3;
// "Srivalli Full Video Song (4K) | Pushpa | Allu Arjun" becomes the song "Srivalli" from "Pushpa"
const tidy = (s) => s.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, "").replace(/[([][^)\]]*(song|video|lyric|audio|4k|8k|hd|telugu)[^)\]]*[)\]]/gi, "").replace(/\b(full|official|new|latest)?\s*(4k|8k|hd|uhd)?\s*(video|lyrical|lyric|audio|full)?\s*(video|lyrical|full)?\s*songs?\b(\s*(with lyrics|4k|8k|hd|telugu))*/gi, "").replace(/\b(lyrical( video)?|lyric video|official video|full video|full audio|4k|8k|uhd|hd)\b/gi, "").replace(/\s+/g, " ").replace(/^[\s\-–:|,.]+|[\s\-–:|,]+$/g, "").trim();
export function names(raw, label) { let p = raw.split(/\s*[|ǁ]+\s*|\s+[-–:]{1,2}\s+/).map(tidy).filter((x) => x.length > 1); if (p[0]?.startsWith("#") && p[1] && !p[1].startsWith("#") && !/movie/i.test(p[1])) p = [p[1], p[0], ...p.slice(2)]; p = p.map((x) => x.replace(/#(?=\w)/g, "").replace(/\s*-?\s*\b(telugu|full|video)$/i, "").replace(/\(\s+/g, "(").trim()).filter(Boolean); const film = p.slice(1).map((x) => x.replace(/\b(telugu )?(movie|film)\b.*$/i, "").trim()).find((x) => x && !/^(telugu|lyrical)$/i.test(x)); return { title: p[0] || raw, artist: film ? `${film.slice(0, 50)}, ${label}` : label }; }
export function parse(xml, label) {
  return xml.split("<entry>").slice(1).map((e) => { const g = (r) => e.match(r)?.[1] || ""; return { yt: g(/<yt:videoId>([\w-]{11})</), raw: text(g(/<media:title>([^<]*)</)), date: g(/<published>([^<]+)</), views: +g(/<media:statistics views="(\d+)"/) || 0, short: /\/shorts\//.test(g(/<link rel="alternate" href="([^"]+)"/)), label }; }).filter((v) => v.yt && v.date && !v.short && isSong(v.raw));
}
export function build(found, before = [], now = Date.now()) {
  const m = new Map(before.filter((s) => s?.yt).map((s) => [s.yt, s]));
  for (const v of found) { const old = m.get(v.yt), day = Math.max(0.5, (now - new Date(old?.seen?.at || v.date)) / 864e5), gain = old?.seen ? (v.views - old.seen.views) / day : v.views / day; m.set(v.yt, { id: "y-" + v.yt, yt: v.yt, ...names(v.raw, v.label), art: `https://i.ytimg.com/vi/${v.yt}/mqdefault.jpg`, date: v.date, views: v.views, heat: Math.round(Math.max(0, gain)), seen: { at: now, views: v.views }, genre: "Telugu" }); }
  const all = [...m.values()].filter((s, i, a) => a.findIndex((x) => x.title.toLowerCase() === s.title.toLowerCase() && x.artist === s.artist) === i);
  // keep what is new, and the best loved of the rest
  const fresh = all.filter((s) => now - new Date(s.date) < 60 * 864e5), rest = all.filter((s) => !fresh.includes(s)).sort((a, b) => b.views - a.views).slice(0, 400); return [...fresh, ...rest];
}
async function main() {
  const out = new URL("../telugu.json", import.meta.url), prev = process.argv[2]; let before = [];
  for (const get of [async () => prev && (await fetch(prev, { signal: AbortSignal.timeout(15000) })).json(), async () => JSON.parse(await readFile(out, "utf8"))]) try { const d = await get(); if (d?.songs?.length) { before = d.songs; break; } } catch {}
  const found = []; for (const [id, label] of Object.entries(LABELS)) for (const kind of ["UULF", "UULP"]) try { const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${kind}${id.slice(2)}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); const v = parse(await r.text(), label); found.push(...v); console.log(label, kind === "UULF" ? "newest" : "most loved", v.length); } catch (e) { console.log(label, kind, "skipped:", e.message); }
  if (!found.length) { console.error("No feed answered, so the old list was kept."); if (before.length) await writeFile(out, JSON.stringify({ at: new Date().toISOString(), songs: before, stale: true })); process.exitCode = 1; return; }
  const songs = build(found, before); await writeFile(out, JSON.stringify({ at: new Date().toISOString(), songs })); console.log(`${songs.length} songs, ${songs.filter((s) => Date.now() - new Date(s.date) < 30 * 864e5).length} from the last 30 days`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

// Finds the full version of chart songs on the music labels' own YouTube channels. Uses YouTube's public feeds, so no key is needed.
// The result is a list of song names and video addresses, and the songs play in YouTube's own player.
import { plain, songKey } from "../js/telugu.js";
export const LABELS = {
  Telugu: { UCNApqoVYJbYSrni4YsbXzyQ: "Aditya Music", "UCyhgNoFwssv3hG-gc29sEnw": "Lahari Music", UCnJjcn5FrgrOEp5_N45ZLEQ: "T-Series Telugu", UC68nKdrLbLL0Vj7ilVkLmmg: "Saregama Telugu", UCWqyzn3cDkRDh3kRGWrIQwA: "Mango Music" },
  Tamil: { UCBnxEdpoZwstJqC1yZpOjRA: "Sun TV", UCLbdVvreihwZRL6kwuEUYsA: "Think Music India", UCzee67JnEcuvjErRyWP3GpQ: "Saregama Tamil" },
};
// Looked up and checked by hand: language, song, film, video
export const KNOWN = [
  ["Telugu", "Rendu Hrudayalu", "SPIRIT", "M8sADD-bLAU"], ["Telugu", "Oo Antava Oo Oo Antava", "Pushpa", "x5OfM36VAHI"], ["Telugu", "Chuttamalle", "Devara", "GWNrPJyRTcA"],
  ["Telugu", "Hukum", "Jailer", "VRLcVIC6IAY"], ["Telugu", "Srivalli", "Pushpa", "IcuFN-tI4yE"],
  ["Tamil", "Veezha Veera", "OM", "-ZnYdmreOrk"], ["Tamil", "Veezha Veera", "O.M", "-ZnYdmreOrk"], ["Tamil", "Vellichudare", "Irandu Vaanam", "8tn3zoWnx7A"],
];
const text = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, "&");
const NOT = /juke\s?box|trailer|teaser|promo\b|glimpse|#?shorts?\b|scenes?\b|back (to|2) back|non.?stop|\bsongs\b|\bhits\b|full album|\bbgm\b|interview|launch|making|first look|mash.?up|\bmix\b|\bremix\b|ringtone|reaction|cover version|karaoke|instrumental/i, OTHER = { Telugu: /hindi|tamil|kannada|malayalam/i, Tamil: /hindi|telugu|kannada|malayalam/i };
export const parse = (xml, lang) => xml.split("<entry>").slice(1).map((e) => ({ yt: e.match(/<yt:videoId>([\w-]{11})</)?.[1], raw: text(e.match(/<media:title>([^<]*)</)?.[1] || ""), lang, short: /rel="alternate" href="[^"]*\/shorts\//.test(e) })).filter((v) => v.yt && !v.short && !NOT.test(v.raw) && !OTHER[lang].test(v.raw));
const flat = (s) => plain(s).replace(/ /g, ""), word = /\b(full|official|video|lyrical|lyric|audio|song|4k|8k|hd|with lyrics|telugu|tamil)\b/gi;
// A video is this song when one part of its name is exactly the song's title and another part names the film
export function match(song, videos) {
  const title = flat(song.title), film = flat(song.film); if (!title || film.length < 3) return;
  return videos.find((v) => { const parts = v.raw.split(/\s*[|:]\s*|\s+[-–]\s+/).map((x) => flat(x.replace(word, " "))).filter(Boolean), at = parts.indexOf(title); return v.lang === song.genre && at >= 0 && parts.some((x, i) => i !== at && (x === film || (x.length > 3 && film.startsWith(x)))); })?.yt;
}
export function build(songs, videos, before = {}) {
  const out = { ...before }; for (const s of songs) { const yt = match(s, videos); if (yt) out[songKey(s)] = yt; }
  for (const [genre, title, film, yt] of KNOWN) out[songKey({ genre, title, film })] = yt; return out;
}
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function feed(list, lang, label) {
  for (let i = 0; i < 4; i++) { try { const r = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${list}`, { signal: AbortSignal.timeout(10000) }); if (r.ok) return parse(await r.text(), lang); } catch {} await pause(700 * (i + 1)); }
  console.log(label, list.slice(0, 4), "did not answer"); return [];
}
// A video its owner removed, or does not let other sites play, is dropped
const gone = async (yt) => { try { return [401, 403, 404].includes((await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + yt)}`, { signal: AbortSignal.timeout(10000) })).status); } catch { return false; } };
export async function youtube(songs, before) {
  const jobs = Object.entries(LABELS).flatMap(([lang, l]) => Object.entries(l).flatMap(([id, label]) => ["UULF", "UULP"].map((k) => feed(k + id.slice(2), lang, label))));
  const videos = (await Promise.all(jobs)).flat(), all = Object.entries(build(songs, videos, before)), out = {};
  for (let i = 0; i < all.length; i += 8) { const part = all.slice(i, i + 8), bad = await Promise.all(part.map(([, yt]) => gone(yt))); part.forEach(([k, yt], j) => { if (!bad[j]) out[k] = yt; else console.log("no longer plays:", k); }); }
  console.log(videos.length, "label videos read,", Object.keys(out).length, "full songs on YouTube"); return out;
}

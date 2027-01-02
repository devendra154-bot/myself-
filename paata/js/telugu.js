// Shared by the page and by tools/update-telugu.mjs: turns one song from Apple's catalogue into a Paata song.
const AUDIO = /^https:\/\/(audio-ssl\.itunes\.apple\.com|archive\.org\/download)\//;
export const playable = (s) => !!s?.id && !!s.title && AUDIO.test(s.src || "");
const cut = (s) => s.replace(/\s*[([](original|telugu|deluxe|from|ost|music)[^)\]]*[)\]]/gi, "").replace(/\s*-\s*(single|ep|telugu)\b/gi, "").trim();
export function clip(x) {
  const from = `${x.trackName} ${x.collectionName || ""}`.match(/from\s+["“']([^"”']+)["”']/i)?.[1], film = (from || cut(x.collectionName || "")).slice(0, 60), title = cut(x.trackName) || x.trackName;
  return { id: "a-" + x.trackId, title, artist: x.artistName, film: film === title ? "" : film, art: (x.artworkUrl100 || "").replace("100x100bb", "300x300bb"), src: x.previewUrl, dur: 30, clip: true, genre: "Telugu", date: x.releaseDate || "", link: (x.trackViewUrl || "").split("&uo")[0] };
}
export const isTelugu = (x) => x.wrapperType === "track" && x.previewUrl && x.primaryGenreName === "Telugu" && new Date(x.releaseDate) <= Date.now();
export const unique = (l) => { const k = new Set(); return l.filter((s) => { const n = (s.title + "|" + (s.film || s.artist)).toLowerCase(); return !k.has(n) && k.add(n); }); };

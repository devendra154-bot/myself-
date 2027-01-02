// Shared by the page and by tools/update-telugu.mjs: what counts as a song here, and Apple's catalogue turned into Paata songs.
const CLIP = /^https:\/\/audio-ssl\.itunes\.apple\.com\//, FULL = /^https:\/\/archive\.org\/download\//;
const WORSHIP = /devotional|spiritual|bhakt|bhajan|gospel|worship|christian|stot(h)?ra|suprabh?atha?m|chalisa|sahasranama|ashtaka|keerthan|kirtan|sankeertan|annamayya|annamacharya|harivarasanam|mantra|temple/i;
const GODS = /\b(krishnam?|shiva|siva|shankara|sankara|govinda|gopala|venkates\w*|balaji|srinivasa|narayana|hanuman|anjaneya\w*|gan(esh|apath?i|esha)|vinayaka|ayyapp\w*|murug\w*|kandha|perumal|lakshmi|durga|kali|amman|sai ?baba|sri ?ram\w*|jai shri|jesus|yes(u|ayya|aiah)|christ|halleluj\w*|om namah?)\b/i;
const FILMS = /ramadasu|shirdi|sri rama rajyam|srikrishna leelalu|draupadi|sasirekha|anasuya|dasavatar|rukmini kalyanam|vipranarayana|satyanarayana|pasupatastram|lavakusa|adhyatma|pandurangadu|manjunatha|om namo/i; // films about gods
const KINDS = ["Annamayya", "Devotional", "Christian"];
// Devotional songs are left out of the whole app
export const devotional = (s) => KINDS.includes(s.kind) || FILMS.test(s.film || "") || WORSHIP.test(`${s.title} ${s.film || ""} ${s.artist}`) || (!!s.clip && GODS.test(s.title));
// Versions of a song in another language, such as "Dheevara (English Version)"
export const foreign = (s) => /\b(english|hindi|malayalam|kannada)\b/i.test(s.title);
export const playable = (s) => !!s?.id && !!s.title && (s.clip ? CLIP.test(s.src || "") : s.dur >= 60 && FULL.test(s.src || "")) && !devotional(s) && !foreign(s);
// Saved by older versions: YouTube videos and devotional songs
export const gone = (s) => !!(s?.yt || KINDS.includes(s?.kind) || (s?.film && FILMS.test(s.film)));
const cut = (s) => s.replace(/\s*[([](original|telugu|tamil|deluxe|from|ost|music)[^)\]]*[)\]]/gi, "").replace(/\s*-\s*(single|ep|telugu|tamil)\b/gi, "").trim();
export function clip(x, lang) {
  const from = `${x.trackName} ${x.collectionName || ""}`.match(/from\s+["“']([^"”']+)["”']/i)?.[1], film = (from || cut(x.collectionName || "")).slice(0, 60), title = cut(x.trackName) || x.trackName;
  return { id: "a-" + x.trackId, title, artist: x.artistName, film: film === title ? "" : film, art: (x.artworkUrl100 || "").replace("100x100bb", "600x600bb"), src: x.previewUrl, dur: 30, clip: true, genre: lang, date: x.releaseDate || "", link: (x.trackViewUrl || "").split("&uo")[0] };
}
export const isSong = (x, lang) => x.wrapperType === "track" && !!x.previewUrl && x.primaryGenreName === lang && new Date(x.releaseDate) <= Date.now();
export const unique = (l) => { const k = new Set(); return l.filter((s) => { const n = (s.title + "|" + (s.film || s.artist)).toLowerCase(); return !k.has(n) && !k.has(s.id) && k.add(n) && k.add(s.id); }); };

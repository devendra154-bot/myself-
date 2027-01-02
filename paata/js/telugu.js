// Shared by the page and by tools/update-telugu.mjs: what counts as a song here, and Apple's catalogue turned into Paata songs.
const CLIP = /^https:\/\/audio-ssl\.itunes\.apple\.com\//, FULL = /^https:\/\/archive\.org\/download\//;
const WORSHIP = /devotional|spiritual|bhakt|bhajan|gospel|worship|christian|stot(h)?ra|suprabh?atha?m|chalisa|sahasranama|ashtaka|keerthan|kirtan|sankeertan|annamayya|annamacharya|harivarasanam|mantra|temple|sri ganga\b|jai ?shambo|irumudi kattu|mallep(oo|u)la pallaki/i;
// Names of gods in a song's title. Whole words, so "Dhooram" and "Sai Pallavi" stay.
const GODS = new RegExp("\\b(" + [
  "gods?", "lord", "dev(a|am|i|ud\\w*|uni|ulu)", "d(ei|ai)v(am|a|angal|angalae?)", "swam[iy]\\w*", "krishn\\w*", "gopal\\w*", "gopi\\w*", "gopemmala", "govind\\w*", "madhava\\w*", "mural[iy]", "mukunda", "narayan\\w*", "vishn\\w*", "hari", "hare", "hara",
  "rama?", "ramu(du|ni|l\\w*)", "ramai?y+a", "raghav\\w*", "raghu\\w*", "sita(mma)?", "see?th?a(mma|aloo)?", "lakshman\\w*", "yasod\\w*", "radh(a|e|amma)", "dasavatar\\w*",
  "s[h]?iv(a|an|am|amu|uni|udu|ay+a|akka|oham)", "s[h]?ankar(a|i|aa)", "mahadev\\w*", "natara[j]\\w*", "parvat\\w*", "brahma", "brahmotsava\\w*", "tripura\\w*", "gan+(esh\\w*|a?path?\\w*)", "vinayak\\w*", "hanuma\\w*", "anjane\\w*", "jai chiranjeeva",
  "venkat\\w*", "balaji", "srinivasa", "tirupat[hi]\\w*", "ayyapp\\w*", "guruvayur\\w*", "murug\\w*", "perumal", "lakshmi\\w*", "durga\\w*", "kaa?li", "amman", "saraswat\\w*", "sai ?(baba|ram|nath)\\w*", "allah", "jesus", "yes(u|ayya|aiah)", "christ", "halleluj\\w*", "om nama\\w*", "om namo",
].join("|") + ")\\b|దేవుడ|దేవా|రాముల|రామా|కృష్ణ|శివ|యేసు|అల్లా", "i");
const FILMS = /ramadasu|shirdi|sri rama rajyam|srikrishna leelalu|draupadi|sasirekha|anasuya|dasavatar|rukmini kalyanam|vipranarayana|satyanarayana|pasupatastram|lavakusa|adhyatma|pandurangadu|manjunatha|om namo|^karuppu\b/i; // films about gods
const KINDS = ["Annamayya", "Devotional", "Christian"];
// Devotional songs are left out of the whole app
export const devotional = (s) => KINDS.includes(s.kind) || FILMS.test(s.film || "") || WORSHIP.test(`${s.title} ${s.film || ""} ${s.artist}`) || GODS.test(s.title);
// Versions of a song in another language, such as "Dheevara (English Version)"
export const foreign = (s) => /\b(english|hindi|malayalam|kannada)\b/i.test(s.title);
export const playable = (s) => !!s?.id && !!s.title && (s.clip ? CLIP.test(s.src || "") : s.dur >= 60 && FULL.test(s.src || "")) && !devotional(s) && !foreign(s);
// Saved by older versions: YouTube videos and devotional songs
export const gone = (s) => !!(s?.yt || (s?.src && devotional(s)));
export const cut = (s) => s.replace(/\s*[([](original|telugu|tamil|deluxe|from|ost|music)[^)\]]*[)\]]/gi, "").replace(/\s*-\s*(single|ep|telugu|tamil)\b/gi, "").trim();
export const filmOf = (s) => (s.match(/from\s+["“']([^"”']+)["”']/i)?.[1] || cut(s).replace(/\s+ost$/i, "")).trim().slice(0, 60);
// Letters and numbers only, so small spelling differences in names still match
export const plain = (s) => cut(String(s || "")).replace(/[([](?!\s*(part|pt|chapter)\b).*?[)\]]/gi, "").toLowerCase().replace(/\bpt\b/g, "part").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
// Finds a song's full version by language, title and the film's first word
// A remix or a second version is a different recording, so it gets its own key
export const version = (title) => (String(title).match(/\b(remix|dj version|female version|version \d)\b/i)?.[1] || "").toLowerCase();
export const songKey = (s) => `${s.genre}|${plain(s.title)}${version(s.title) && !plain(s.title).includes(version(s.title)) ? " " + version(s.title) : ""}|${plain(s.film).replace(/^the /, "").split(" ")[0]}`;
export function clip(x, lang) {
  const from = `${x.trackName} ${x.collectionName || ""}`.match(/from\s+["“']([^"”']+)["”']/i)?.[1], film = (from || filmOf(x.collectionName || "")).slice(0, 60), title = cut(x.trackName) || x.trackName;
  return { id: "a-" + x.trackId, title, artist: x.artistName, film: film === title ? "" : film, art: (x.artworkUrl100 || "").replace("100x100bb", "600x600bb"), src: x.previewUrl, dur: 30, clip: true, genre: lang, date: x.releaseDate || "", link: (x.trackViewUrl || "").split("&uo")[0] };
}
export const isSong = (x, lang) => x.wrapperType === "track" && !!x.previewUrl && x.primaryGenreName === lang && new Date(x.releaseDate) <= Date.now();
export const unique = (l) => { const k = new Set(); return l.filter((s) => { const n = (s.title + "|" + (s.film || s.artist)).toLowerCase(); return !k.has(n) && !k.has(s.id) && k.add(n) && k.add(s.id); }); };
// Prabhas films, newest first: Apple's Telugu album and the start of the film's name as Apple writes it
export const PRABHAS = [["Spirit", 6854801516, "spirit"], ["The Rajasaab", 1867771887, "the rajasaab"], ["Kalki 2898 AD", 1756881322, "kalki"], ["Salaar", 1724206007, "salaar cease fire"], ["Radhe Shyam", 1614202231, "radhe shyam"], ["Saaho", 1478088592, "saaho"],
  ["Baahubali 2", 1836160744, "baahubali 2 the conclusion"], ["Baahubali", 1841899055, "baahubali the beginning"], ["Mirchi", 924428744, "mirchi"], ["Rebel", 924326931, "rebel"], ["Mr. Perfect", 925132484, "mr perfect"], ["Darling", 367939316, "darling"], ["Ek Niranjan", 925477223, "ek niranjan"], ["Billa", 1842004264, "billa"],
  ["Bujjigadu", 927076365, "bujjigadu"], ["Munna", 944011661, "munna"], ["Yogi", 947236641, "yogi"], ["Pournami", 928896346, "pournami"], ["Chatrapathi", 928964488, "chatrapathi"], ["Chakram", 928962356, "chakram"], ["Adavi Ramudu", 1554988259, "adavi ramudu"], ["Varsham", 928890248, "varsham"], ["Raghavendra", 944019362, "raghavendra"], ["Eeswar", 928320883, "eeswar"]];
// Pawan Kalyan films in the same way. Gopala Gopala is left out: it is about gods
export const PSPK = [["Ustaad Bhagat Singh", 1884593449, "ustaad bhagat singh"], ["They Call Him OG", 1841845805, "they call him og"], ["Hari Hara Veera Mallu", [1797822428, 1817055501, 1788625430, 1815469710, 1828461162, 1827501668], "hari hara veera mallu"], ["BRO", 1699549886, "bro"], ["Bheemla Nayak", 1614305546, "bheemla nayak"], ["Vakeel Saab", 1563411024, "vakeel saab"],
  ["Agnyaathavaasi", 1327314743, "agnyaathavaasi"], ["Katamarayudu", 1217345147, "katamarayudu"], ["Sardaar Gabbar Singh", 1848317377, "sardaar gabbar singh"], ["Attarintiki Daredi", 923294763, "attarrintiki daaredi"], ["Cameraman Gangatho Rambabu", 923780840, "cameraman gangatho rambabu"], ["Gabbar Singh", 925485175, "gabbar singh"], ["Panjaa", 924826291, "panjaa"], ["Teenmaar", 925178813, "teenmaar"],
  ["Komaram Puli", 381095159, "komaram puli"], ["Jalsa", 927216154, "jalsa"], ["Annavaram", 927219438, "annavaram"], ["Bangaram", 928964425], ["Balu", 928967257, "balu"], ["Gudumba Shankar", 928957673, "gudumba shankar"], ["Johnny", 1554988580, "johnny"], ["Kushi", 1555052881], ["Badri", 928329444, "badri"], ["Thammudu", 928895766], ["Suswagatham", 928312876, "suswagatham"], ["Gokulamlo Seetha", 1836646806, "gokulamlo seetha"]];
// Pages for one hero: address, name, films
export const STARS = [["prabhas", "Prabhas songs", PRABHAS], ["pspk", "PSPK songs", PSPK]];
// A hero's songs in one list for each film. Films that share a name with another film have no name here, only the album
export const byFilm = (films, songs) => films.map(([film, album, start]) => ({ film, songs: songs.filter((s) => s.genre === "Telugu" && ([album].flat().includes(s.album) || (start && plain(s.film) === start) || (start === "kalki" && plain(s.film).startsWith("kalki 2898")))) })).filter((f) => f.songs.length);
// Background music, trailers and short bits on those albums are not songs
export const fromAlbum = (x) => x.wrapperType === "track" && !!x.previewUrl && x.trackTimeMillis >= 8e4 && !/trailer|final punch|theme music|flute|instrumental|bit song|remix|dj version|music beat|love theme/i.test(x.trackName) && (x.collectionId !== 1756881322 || /bhairava anthem|theme of kalki|takkara|hope of shambala|^shambala$|veera dheera/i.test(x.trackName));

// A real picture for songs that have no cover of their own: museum paintings and old photographs in pics/.
const SETS = {
  krishna: "146117 154754 162447 314477 142546 314369 162094 314493 142535 314429 162469 146038",
  vishnu: "314460 314447 162475 145241 155590 162438 314508 384219 384221 325437 384220 384224",
  god: "162480 314368 162510 314433 314364 162525 130218 314459 375071 314506 154752 161884 162460",
  film: "143654 136418 170864 314472 314473 314505 314444 141218 314434 140088 314496 136469 170083 314436 155591 159533",
  folk: "164466 170907 136477 173542 148363 360444 360442 137507 154260 173169 155865 543772 162511 314498",
  christ: "135311 130982 115394 168322 134237 125248 136922 130377 108541 141639 173180 136911 134072 109239 84371 145450 137331 106093",
  rama: "162480 162510 314368 314433",
};
// The main colour of each picture, used behind the player
const COLOUR = { 146117: "#6B5F3E", 154754: "#6B6243", 162447: "#6B5F4A", 314477: "#6B5732", 142546: "#6B4F47", 314369: "#6B5932", 162094: "#6B624E", 314493: "#6B5732", 142535: "#6B4F46", 314429: "#6B5428", 162469: "#6B634F", 146038: "#6B5048", 314460: "#6B4E4A", 314447: "#6B5928", 162475: "#6B5B43", 145241: "#6B5428", 155590: "#6B562F", 162438: "#6B6048", 314508: "#6B5347", 384219: "#6B665C", 384221: "#6B5E62", 325437: "#6B6455", 384220: "#6B6960", 384224: "#6B645A", 162480: "#6B6045", 314368: "#6B6152", 162510: "#6B6046", 314433: "#6B5629", 314364: "#6B584C", 162525: "#6B5C41", 130218: "#6B564E", 314459: "#6B5B30", 375071: "#6B5B55", 314506: "#6B5E48", 154752: "#6B624E", 161884: "#6B5737", 162460: "#6B362C", 143654: "#6B6136", 136418: "#6B473B", 170864: "#6B5C31", 314472: "#6B5F47", 314473: "#6B582F", 314505: "#6B4132", 314444: "#6B5932", 141218: "#6B443B", 314434: "#6B4439", 140088: "#6B5E41", 314496: "#6B594B", 136469: "#6B6351", 170083: "#6B604B", 314436: "#6B4A40", 155591: "#6B5F45", 159533: "#6B5F4A", 164466: "#6B4D58", 170907: "#6B643E", 136477: "#6B4F42", 173542: "#6B6051", 148363: "#6B5D3F", 360444: "#6B614B", 360442: "#6B4F3A", 137507: "#6B5147", 154260: "#6B512A", 173169: "#6B6048", 155865: "#6B4F47", 543772: "#6B594E", 162511: "#6B5F4A", 314498: "#6B634C", 135311: "#6B614D", 130982: "#6B593D", 115394: "#6B5941", 168322: "#6B3F28", 134237: "#6B5B48", 125248: "#6B5C3F", 136922: "#6B514A", 130377: "#6B6453", 108541: "#6B6251", 141639: "#6B3E2C", 173180: "#6B5445", 136911: "#6B503D", 134072: "#6B5D34", 109239: "#6B604B", 84371: "#6B4F49", 145450: "#6B6153", 137331: "#6B5E43", 106093: "#6B6248" };
for (const k in SETS) SETS[k] = SETS[k].split(" ");
const FILMS = [[/krishna|rukmini|sasirekha|draupadi/i, "krishna"], [/lava ?kusa/i, "rama"], [/vipranarayana|dasavatar|satyanarayana/i, "vishnu"], [/pasupat|anasuya/i, "god"]];
const KIND = { "Classic film": "film", Annamayya: "vishnu", Folk: "folk", Christian: "christ", Devotional: "god" };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
const own = new Map(); // covers stored inside the person's own music files
export const setOwn = (id, blob) => own.set(id, URL.createObjectURL(blob));
export const pickPic = (x) => { const k = (x.film && FILMS.find(([r]) => r.test(x.film))?.[1]) || (/krishna/i.test(`${x.artist} ${x.title}`) && x.kind === "Devotional" ? "krishna" : KIND[x.kind] || "film"); return SETS[k][hash(x.film || x.id || x.title) % SETS[k].length]; };
export const cover = (x) => own.get(x.id) || `pics/${pickPic(x)}.jpg`;
export const colour = (x) => (x.art || own.has(x.id) ? "" : COLOUR[pickPic(x)]);

// A real picture for songs that have no cover of their own: museum paintings and old photographs in pics/.
const SETS = {
  film: "143654 136418 170864 314472 314473 314505 314444 141218 314434 140088 314496 136469 170083 314436 155591 159533",
  folk: "164466 170907 136477 173542 148363 360444 360442 137507 154260 173169 155865 543772 162511 314498",
};
// The main colour of each picture, used behind the player
const COLOUR = { 143654: "#6B6136", 136418: "#6B473B", 170864: "#6B5C31", 314472: "#6B5F47", 314473: "#6B582F", 314505: "#6B4132", 314444: "#6B5932", 141218: "#6B443B", 314434: "#6B4439", 140088: "#6B5E41", 314496: "#6B594B", 136469: "#6B6351", 170083: "#6B604B", 314436: "#6B4A40", 155591: "#6B5F45", 159533: "#6B5F4A", 164466: "#6B4D58", 170907: "#6B643E", 136477: "#6B4F42", 173542: "#6B6051", 148363: "#6B5D3F", 360444: "#6B614B", 360442: "#6B4F3A", 137507: "#6B5147", 154260: "#6B512A", 173169: "#6B6048", 155865: "#6B4F47", 543772: "#6B594E", 162511: "#6B5F4A", 314498: "#6B634C" };
for (const k in SETS) SETS[k] = SETS[k].split(" ");
const KIND = { "Classic film": "film", Folk: "folk" };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
const own = new Map(); // covers stored inside the person's own music files
export const setOwn = (id, blob) => own.set(id, URL.createObjectURL(blob));
export const pickPic = (x) => { const l = SETS[KIND[x.kind] || "film"]; return l[hash(x.film || x.id || x.title) % l.length]; };
export const cover = (x) => own.get(x.id) || `pics/${pickPic(x)}.jpg`;
export const colour = (x) => (x.art || own.has(x.id) ? "" : COLOUR[pickPic(x)]);

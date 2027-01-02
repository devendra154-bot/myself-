// Draws a cover for songs that have none. The same song, or the same film, always gets the same picture.
const PAL = {
  "Classic film": [["#8C1C2B", "#F2B544", "#2A0F1E", "#F8E7C2"], ["#12504F", "#F0A04B", "#0B2530", "#FBE8C8"], ["#2B2F6B", "#F26B4E", "#15173A", "#FCE3C4"], ["#7A3B10", "#F6C95C", "#2C1408", "#FFF0CF"]],
  Devotional: [["#F08A24", "#FFD469", "#5A1A3A", "#FFF1CF"], ["#B5305A", "#FFB45E", "#3B1037", "#FFE9CE"], ["#1E6E86", "#FFCB57", "#0D2C45", "#FDF0D0"], ["#5B3A9B", "#FF9E5E", "#231548", "#FFE8D2"]],
  Annamayya: [["#E9A13B", "#FFE39A", "#5D2417", "#FFF6DC"], ["#2F7D6B", "#FFD36B", "#0F3436", "#FFF3D0"], ["#C2502E", "#FFCF7A", "#4A1522", "#FFF0D6"]],
  Folk: [["#3E8E4B", "#FFD54A", "#143A2A", "#FFF4C7"], ["#D9572B", "#FFD15C", "#4A1A14", "#FFEFCB"], ["#1F7F8C", "#FFC145", "#10363F", "#FDF1CC"]],
  Christian: [["#34508F", "#FFD98A", "#14203F", "#FFF6E0"], ["#6A4A9C", "#FFC58F", "#271A45", "#FFF0E2"], ["#1F7C88", "#FFE08F", "#0C3440", "#F5FBF2"], ["#B4536B", "#FFD9A0", "#45182F", "#FFF3E6"]],
  Music: [["#E0496E", "#FFD83D", "#1B1F3B", "#FFFFFF"], ["#2A9DAA", "#FF9A52", "#12263A", "#FFFFFF"], ["#7B68D9", "#FFD83D", "#1C1A42", "#FFFFFF"], ["#3F9E55", "#FFE06B", "#12302A", "#FFFFFF"]],
};
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const P = (d, f, more = "") => `<path d="${d}" fill="${f}" ${more}/>`, C = (x, y, r, f, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const line = (d, c, w) => P(d, "none", `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
const at = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const rays = (x, y, c, n = 16) => `<g opacity=".3">${range(n, (i) => { const a = (i / n) * 6.2832, b = a + 3.1416 / n; return P(`M${x} ${y}L${(x + 400 * Math.cos(a)).toFixed(0)} ${(y + 400 * Math.sin(a)).toFixed(0)}L${(x + 400 * Math.cos(b)).toFixed(0)} ${(y + 400 * Math.sin(b)).toFixed(0)}z`, c); })}</g>`;
// Each shape stands on y=0 and is centred on x=0
const gopuram = (c, l) => range(6, (i) => { const w = 62 - i * 8, y = -i * 24; return P(`M${-w} ${y}l6 -20h${2 * w - 12}l6 20z`, c) + range(5 - (i >> 1), (k) => { const n = 5 - (i >> 1), x = (k - (n - 1) / 2) * ((2 * w - 26) / n); return `<rect x="${x - 3.5}" y="${y - 15}" width="7" height="11" rx="3.5" fill="${l}"/>`; }); }) + P("M-20 -142q20 -26 40 0z", c) + range(3, (i) => P(`M${-15 + i * 12} -150q3 -14 6 0z`, l)) + P("M-11 0v-16q11 -12 22 0v16z", l);
const palm = (c) => line("M0 0Q6 -50 -4 -104", c, 7) + range(7, (i) => { const a = -3.5 + i * 0.62, x = 46 * Math.cos(a), y = 30 * Math.sin(a); return P(`M-4 -104Q${(x * 0.6).toFixed(0)} ${(-128 + y * 0.5).toFixed(0)} ${x.toFixed(0)} ${(-92 + y).toFixed(0)}Q${(x * 0.45).toFixed(0)} ${(-106 + y * 0.5).toFixed(0)} -4 -104z`, c); });
const lamp = (c, f) => P("M-62 -44Q0 -22 62 -44Q52 -4 0 -4T-62 -44z", c) + P("M-22 -6h44l10 10h-64z", c) + P("M0 -40Q-26 -66 0 -116Q26 -66 0 -40z", f) + P("M0 -44Q-10 -60 0 -84Q10 -60 0 -44z", "#fff", 'opacity=".8"');
const lotus = (c, l) => [-64, -40, 40, 64, -20, 20, 0].map((a, i) => P("M0 0Q-26 -46 0 -98Q26 -46 0 0z", i % 2 ? l : c, `transform="rotate(${a})"`)).join("");
const feather = (c, g) => line("M-34 0Q-8 -60 12 -118", c, 4) + `<g transform="translate(18 -134) rotate(20)"><ellipse rx="30" ry="42" fill="${c}"/><ellipse rx="20" ry="29" cy="5" fill="${g}"/><ellipse rx="12" ry="17" cy="8" fill="#1B3F8F"/></g>` + `<g transform="rotate(-14)"><rect x="-96" y="-34" width="192" height="13" rx="6.5" fill="${g}"/>${range(6, (i) => C(-30 + i * 20, -27.5, 3.4, c))}</g>`;
const tambura = (c, l) => C(0, -44, 44, c) + `<rect x="-7" y="-196" width="14" height="130" rx="5" fill="${c}"/>` + C(0, -44, 30, l, 'opacity=".35"') + range(4, (i) => line(`M${-4.5 + i * 3} -190V-30`, l, 1)) + range(2, (i) => `<rect x="${i ? 6 : -18}" y="${-186 + i * 14}" width="12" height="6" rx="3" fill="${l}"/>`) + `<rect x="-14" y="-32" width="28" height="5" rx="2" fill="${l}"/>`;
const veena = (c, l) => `<g transform="rotate(-24)">${C(-78, -30, 38, c)}${C(74, -22, 22, c)}<rect x="-78" y="-40" width="176" height="15" rx="6" fill="${c}"/>${range(9, (i) => `<rect x="${-36 + i * 12}" y="-42" width="2.5" height="19" fill="${l}"/>`)}${C(-78, -30, 14, l, 'opacity=".5"')}</g>`;
const drum = (c, l) => C(0, -66, 66, c) + C(0, -66, 54, l) + C(0, -66, 20, c, 'opacity=".22"') + line("M46 -128L104 -176M-60 -116L-104 -152", c, 7) + C(46, -128, 7, c) + range(12, (i) => C((60 * Math.cos(i * 0.5236)).toFixed(1), (-66 + 60 * Math.sin(i * 0.5236)).toFixed(1), 2.6, l));
const church = (c, l) => P("M-70 0v-58l34 -26v-40l22 -34l22 34v40l62 26v58z", c) + line("M-14 -158v-34M-25 -180h22", c, 6) + P("M-25 0v-30q11 -16 22 0v30z", l) + C(-14, -98, 9, l) + range(2, (i) => P(`M${20 + i * 24} -14v-22q6 -9 12 0v22z`, l));
const dove = (c) => P("M-70 -40Q-30 -44 -14 -66Q-40 -96 -44 -130Q0 -116 20 -74Q34 -88 52 -78L70 -70L54 -64Q48 -30 4 -28Q-20 -26 -34 -14L-36 -30z", c);
const wheat = (c) => range(9, (i) => { const x = -128 + i * 32, h = 62 + ((i * 37) % 30); return line(`M${x} 0Q${x + 4} ${-h / 2} ${x + 10} ${-h}`, c, 3) + range(5, (k) => `<ellipse cx="${x + 10 + (k % 2 ? 6 : -5)}" cy="${-h + k * 8}" rx="3.6" ry="7" fill="${c}" transform="rotate(${k % 2 ? 28 : -28} ${x + 10} ${-h + k * 8})"/>`); });
const masks = (c, l) => P("M-50 -130h100q6 84 -50 124q-56 -40 -50 -124z", l) + P("M-34 -92q12 -12 24 0q-12 8 -24 0zM10 -92q12 -12 24 0q-12 8 -24 0zM-24 -56q24 26 48 0q-24 46 -48 0z", c);
const record = (c, l, a) => C(0, -90, 92, c) + range(4, (i) => C(0, -90, 82 - i * 11, "none", `stroke="${l}" stroke-opacity=".22" stroke-width="1.5"`)) + C(0, -90, 32, a) + C(0, -90, 5, c);
const hills = (c, y, n, r) => P(`M0 300V${y}${range(n, (i) => { const w = 300 / n; return `Q${(i + 0.5) * w} ${y - 46 - ((r >>> i) % 4) * 11} ${(i + 1) * w} ${y}`; })}V300z`, c);
const SCENE = {
  "Classic film": [(a, b, d, l) => at(150, 218, 1.05, gopuram(d, b)), (a, b, d, l) => at(162, 186, 1.15, veena(d, b)), (a, b, d, l) => at(96, 222, 1.35, palm(d)) + at(214, 222, 1, palm(d)), (a, b, d, l) => at(150, 212, 1.05, masks(d, l)), (a, b, d, l) => at(150, 212, 1.2, lotus(d, l))],
  Devotional: [(a, b, d, l) => at(150, 262, 1.2, gopuram(d, b)), (a, b, d, l) => at(150, 236, 1.35, lamp(d, l)), (a, b, d, l) => at(150, 232, 1.5, lotus(d, l)), (a, b, d, l) => at(150, 236, 1.1, feather(d, l))],
  Annamayya: [(a, b, d, l, r) => hills(a, 226, 7, r) + hills(d, 258, 4, r >>> 5) + at(92, 246, 0.62, gopuram(d, b)) + at(214, 274, 1, tambura(d, b)), (a, b, d, l, r) => at(150, 258, 1.12, tambura(d, l)) + hills(d, 272, 7, r), (a, b, d, l, r) => hills(a, 214, 7, r) + at(150, 262, 0.98, gopuram(d, b)) + hills(d, 276, 5, r >>> 4)],
  Folk: [(a, b, d, l) => at(150, 246, 1.2, drum(d, l)), (a, b, d, l, r) => hills(a, 222, 3, r) + at(70, 250, 1.2, palm(d)) + hills(d, 264, 2, r) + at(160, 290, 1.1, wheat(b)), (a, b, d, l, r) => hills(d, 264, 3, r) + at(150, 300, 1.7, wheat(d)) + at(150, 210, 0.8, drum(d, l))],
  Christian: [(a, b, d, l, r) => at(158, 262, 1.1, church(d, b)) + `<rect y="258" width="300" height="42" fill="${d}"/>`, (a, b, d, l) => at(150, 232, 1.5, dove(l)), (a, b, d, l, r) => hills(a, 228, 3, r) + hills(d, 256, 4, r >>> 3) + line("M150 232V118M116 152h68", d, 11), (a, b, d, l, r) => P("M150 48l9 38l38 9l-38 9l-9 62l-9 -62l-38 -9l38 -9z", l) + hills(a, 236, 4, r) + hills(d, 264, 3, r >>> 4)],
  Music: [(a, b, d, l) => at(150, 246, 1.1, record(d, l, b)), (a, b, d, l, r) => range(11, (i) => { const h = 40 + ((r >>> i) % 7) * 22; return `<rect x="${35 + i * 21.5}" y="${150 - h / 2}" width="14" height="${h}" rx="7" fill="${i % 3 ? d : l}"/>`; }), (a, b, d, l) => at(150, 232, 1.25, drum(d, l))],
};
const made = new Map();
export function coverSvg(x) {
  const kind = SCENE[x.kind] ? x.kind : "Music", r = hash(kind + (x.film || x.id || x.title)), pal = PAL[kind][r % PAL[kind].length], [a, b, d, l] = pal, film = kind === "Classic film", sx = film ? 150 : 70 + ((r >>> 8) % 161), sy = film ? 130 : 84 + ((r >>> 12) % 50);
  const draw = SCENE[kind][(r >>> 4) % SCENE[kind].length], name = film ? (x.film || x.title).split(/\s*\(/)[0] : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 300 300"><rect width="300" height="300" fill="${a}"/>${film || (r >>> 17) % 2 ? rays(sx, sy, b) : ""}${C(sx, sy, film ? 92 : 44 + ((r >>> 18) % 30), b)}${draw(a, b, d, l, r >>> 6)}${film ? `<rect y="232" width="300" height="68" fill="${d}"/><rect y="238" width="300" height="2" fill="${b}"/><text x="150" y="280" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${Math.min(42, Math.round(540 / Math.max(8, name.length)))}" fill="${l}">${esc(name)}</text>` : ""}</svg>`;
}
export function cover(x) { const k = x.film ? "f" + x.film : x.id; if (!made.has(k)) made.set(k, URL.createObjectURL(new Blob([coverSvg(x)], { type: "image/svg+xml" }))); return made.get(k); }
// The phone's lock screen needs a PNG
export async function coverPng(x) {
  const i = new Image(); i.src = cover(x); await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 512; c.getContext("2d").drawImage(i, 0, 0, 512, 512); return c.toDataURL("image/png");
}

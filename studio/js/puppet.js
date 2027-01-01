// Original presenters, drawn entirely in code. Box: 400 wide x 470 tall, anchored at the bottom centre.
export const SKINS = ["#F3C9A2", "#DDA172", "#C07F4E", "#96592F", "#6B3D22"];
export const HAIRS = ["#1C1526", "#3B2218", "#7A4423", "#8C8A94", "#C9492B"];
export const CLOTHS = ["#C2203B", "#F2A71B", "#2F7A4F", "#2B4C9B", "#6A2C70", "#E9E4F2", "#26203F", "#0F8B8D"];
export const HAIR_STYLES = { short: "Short", side: "Side part", curls: "Curls", long: "Long", bun: "Bun", braid: "Braid", none: "None", turban: "Turban" };
export const OUTFITS = { shirt: "Shirt", blazer: "Blazer", kurta: "Kurta", saree: "Saree", tee: "T-shirt", coat: "Lab coat" };
export const BASE = { skin: SKINS[1], hair: HAIRS[0], style: "short", outfit: "shirt", cloth: CLOTHS[3], trim: CLOTHS[1], beard: "none", glasses: false, bindi: false, earrings: false, brow: 1 };

export const PRESENTERS = [
  { id: "p-lasya", name: "Lasya", role: "Storyteller", lang: "te", tone: "f", look: { style: "braid", outfit: "saree", cloth: "#C2203B", trim: "#F2A71B", bindi: true, earrings: true, skin: SKINS[2] } },
  { id: "p-arjun", name: "Arjun", role: "Product expert", tone: "m", look: { style: "side", outfit: "blazer", cloth: "#26203F", trim: "#2F7A4F", beard: "short", skin: SKINS[1] } },
  { id: "p-meher", name: "Meher", role: "Teacher", tone: "f", look: { style: "long", outfit: "kurta", cloth: "#0F8B8D", trim: "#F2A71B", glasses: true, skin: SKINS[0], hair: HAIRS[1] } },
  { id: "p-basava", name: "Basava", role: "Elder", tone: "m", look: { style: "turban", outfit: "kurta", cloth: "#E9E4F2", trim: "#C2203B", beard: "moustache", hair: HAIRS[3], skin: SKINS[3] } },
  { id: "p-noor", name: "Noor", role: "Engineer", tone: "f", look: { style: "curls", outfit: "tee", cloth: "#F2A71B", trim: "#C2203B", skin: SKINS[3] } },
  { id: "p-dev", name: "Dev", role: "Creator", tone: "m", look: { style: "short", outfit: "tee", cloth: "#C2203B", trim: "#E9E4F2", skin: SKINS[2], beard: "full" } },
  { id: "p-anita", name: "Anita", role: "Doctor", tone: "f", look: { style: "bun", outfit: "coat", cloth: "#2B4C9B", trim: "#2F7A4F", skin: SKINS[1], earrings: true } },
  { id: "p-tomas", name: "Tomas", role: "Host", tone: "m", look: { style: "side", outfit: "shirt", cloth: "#2F7A4F", trim: "#F2A71B", skin: SKINS[0], hair: HAIRS[4], glasses: true } },
].map((p) => ({ ...p, kind: "drawn", builtin: true, look: { ...BASE, ...p.look } }));

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

// state: {t: seconds, open: 0..1 jaw, wide: -1 round .. 1 wide, talking: bool}
export function drawPuppet(c, look, x, y, h, state = {}) {
  const L = { ...BASE, ...look }, { t = 0, open = 0, wide = 0 } = state;
  const talk = state.talking ? 1 : 0;
  const ell = (cx, cy, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
  const path = (d, fill, stroke, lw) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = c.lineJoin = "round"; c.stroke(p); } return p; };
  const dots = (pts, r, fill) => { c.fillStyle = fill; c.beginPath(); for (const [a, b] of pts) { c.moveTo(a + r, b); c.arc(a, b, r, 0, 7); } c.fill(); };
  const along = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

  const breathe = Math.sin(t * 1.7) * 2;
  const tilt = Math.sin(t * 0.9) * 0.022 + talk * Math.sin(t * 2.7) * 0.03;
  const nod = talk * Math.sin(t * 4.1) * 2.5 + breathe * 0.5;
  const blink = (t + 1.3) % 3.7 < 0.13 || (t + 0.2) % 9.1 < 0.12;
  const skin = L.skin, dark = shade(skin, -0.2), deep = shade(skin, -0.42);
  const hair = L.hair, hairHi = shade(hair, 0.16), cloth = L.cloth, fold = shade(cloth, -0.22);

  c.save();
  c.translate(x, y);
  const k = h / 470;
  c.scale(k, k);
  c.translate(-200, -470);
  c.beginPath(); c.rect(-60, -60, 520, 530); c.clip();

  const head = (fn) => { c.save(); c.translate(200, 285); c.rotate(tilt); c.translate(-200, -285 + nod); fn(); c.restore(); };

  // hair behind the head
  head(() => {
    if (L.style !== "none" && L.style !== "turban") { c.beginPath(); c.ellipse(200, 142, 82, 74, 0, Math.PI, 0); c.fillStyle = hair; c.fill(); }
    if (L.style === "long") path("M112 150 C96 40 304 40 288 150 C292 220 306 270 296 318 C262 336 138 336 104 318 C94 270 108 220 112 150Z", hair);
    if (L.style === "braid") path("M114 160 C100 46 300 46 286 160 C290 210 282 240 270 256 L130 256 C118 240 110 210 114 160Z", hair);
    if (L.style === "bun") { ell(200, 46, 42, 36, hair); ell(190, 36, 20, 12, hairHi, -0.3); path("M116 170 C104 56 296 56 284 170 L272 220 L128 220Z", hair); }
    if (L.style === "curls") for (const [a, b, r] of [[118, 130, 38], [106, 178, 36], [118, 226, 34], [282, 130, 38], [294, 178, 36], [282, 226, 34], [140, 86, 42], [200, 66, 46], [260, 86, 42]]) ell(a, b, r, r, hair);
  });

  // body
  c.save(); c.translate(0, breathe);
  path("M168 232 L168 300 Q200 340 232 300 L232 232Z", dark);
  const torso = "M36 500 C38 380 62 334 128 312 L166 296 Q200 330 234 296 L272 312 C338 334 362 380 364 500Z";
  const body = path(torso, L.outfit === "coat" ? "#F7F5FB" : cloth);
  c.save(); c.clip(body);
  const neck = (d) => path(d, skin);
  if (L.outfit === "shirt") {
    neck("M160 290 L200 356 L240 290Z");
    path("M158 290 L200 358 L172 384 L136 308Z", shade(cloth, 0.18)); path("M242 290 L200 358 L228 384 L264 308Z", shade(cloth, 0.18));
    path("M200 358 L200 500", null, fold, 3); dots([[200, 396], [200, 436]], 5, L.trim);
  } else if (L.outfit === "blazer" || L.outfit === "coat") {
    const jacket = L.outfit === "coat" ? "#F7F5FB" : cloth, under = L.outfit === "coat" ? cloth : "#F7F5FB";
    path("M150 286 L250 286 L226 500 L174 500Z", under); neck("M164 288 L200 346 L236 288Z");
    path("M192 352 L208 352 L216 440 L200 462 L184 440Z", L.trim);
    const lap = L.outfit === "coat" ? "#DDD8EA" : shade(cloth, 0.14);
    path("M152 290 L112 322 L132 372 L120 384 L180 500 L192 500Z", lap); path("M248 290 L288 322 L268 372 L280 384 L220 500 L208 500Z", lap);
    path("M276 410 h42", null, L.outfit === "coat" ? "#CFC8DF" : shade(jacket, 0.3), 4);
  } else if (L.outfit === "kurta") {
    neck("M168 288 L200 322 L232 288Z");
    path("M160 290 Q200 336 240 290 L248 304 Q200 352 152 304Z", L.trim);
    path("M184 336 L216 336 L214 500 L186 500Z", L.trim); dots([[200, 362], [200, 396], [200, 430]], 5, cloth);
    dots(along(9, (u) => [176, 352 + u * 130]), 2.6, L.trim); dots(along(9, (u) => [224, 352 + u * 130]), 2.6, L.trim);
  } else if (L.outfit === "saree") {
    neck("M142 300 Q200 392 258 300 L234 280 L166 280Z");
    path("M128 312 Q200 414 272 312", null, L.trim, 7);
    const d = "M262 300 C320 318 338 340 346 372 C300 420 220 470 130 510 L30 510 C90 470 220 390 262 300Z";
    path(d, shade(cloth, -0.12)); path("M262 300 C226 390 100 466 36 506", null, L.trim, 15);
    dots(along(13, (u) => { const v = 1 - u; return [v ** 3 * 262 + 3 * v * v * u * 226 + 3 * v * u * u * 100 + u ** 3 * 36, v ** 3 * 300 + 3 * v * v * u * 390 + 3 * v * u * u * 466 + u ** 3 * 506]; }), 3.2, fold);
    for (const q of [0, 1, 2]) path(`M${290 + q * 18} ${326 + q * 16} C${270 + q * 14} ${392 + q * 12} ${190 + q * 20} 460 ${120 + q * 40} 506`, null, fold, 2);
  } else {
    path("M156 288 Q200 350 244 288", skin, L.trim, 10);
    path("M146 430 L200 394 L254 430 L200 466Z", null, L.trim, 7); dots([[200, 430]], 9, L.trim);
  }
  path("M84 500 C88 440 92 410 104 384", null, L.outfit === "coat" ? "#D5CFE4" : fold, 4);
  path("M316 500 C312 440 308 410 296 384", null, L.outfit === "coat" ? "#D5CFE4" : fold, 4);
  c.restore();
  if (L.style === "braid") {
    path("M276 232 C306 270 302 320 292 350", null, hair, 30);
    for (let i = 0; i < 6; i++) ell(293 + Math.sin(i * 0.7) * 6, 292 + i * 21, 17 - i, 13, i % 2 ? hairHi : hair, i % 2 ? 0.35 : -0.35);
    ell(296, 416, 10, 7, L.trim); path("M288 420 Q296 452 304 420Z", hair);
  }
  c.restore();

  head(() => {
    ell(118, 184, 15, 21, dark); ell(282, 184, 15, 21, dark);
    if (L.earrings) { path("M108 206 h18 l-3 16 h-12Z", L.trim); path("M274 206 h18 l-3 16 h-12Z", L.trim); dots([[112, 226], [117, 228], [122, 226], [278, 226], [283, 228], [288, 226]], 2.6, "#F2A71B"); }
    const jaw = open * 7;
    const face = path(`M122 150 C120 84 280 84 278 150 C282 210 268 ${252 + jaw} 200 ${270 + jaw} C132 ${252 + jaw} 118 210 122 150Z`, skin);
    c.save(); c.clip(face);
    c.globalAlpha = 0.28; ell(146, 212, 17, 11, "#D94A3A"); ell(254, 212, 17, 11, "#D94A3A"); c.globalAlpha = 1;
    if (L.beard === "full" || L.beard === "short") {
      c.globalAlpha = L.beard === "short" ? 0.5 : 1;
      path(`M116 176 C134 196 136 214 160 212 Q200 198 240 212 C264 214 266 196 284 176 L284 290 L116 290Z`, hair); c.globalAlpha = 1;
      ell(200, 231 + jaw / 2, 30, 13 + jaw / 2, skin);
    }
    c.restore();

    // eyes: long, puppet-theatre shaped
    const look2 = Math.sin(t * 0.6) * 2.5;
    for (const s of [-1, 1]) {
      const ex = 200 + s * 37, ey = 172;
      if (blink) path(`M${ex - 20} ${ey + 2} Q${ex} ${ey + 11} ${ex + 20} ${ey + 2}`, null, "#1C1526", 5);
      else {
        const e = path(`M${ex - 22} ${ey + 2} Q${ex} ${ey - 20} ${ex + 22} ${ey + 2} Q${ex} ${ey + 17} ${ex - 22} ${ey + 2}Z`, "#fff");
        c.save(); c.clip(e); ell(ex + look2, ey - 1, 10.5, 11.5, "#2A1620"); ell(ex + look2 + 3.5, ey - 5, 3.2, 3.2, "#fff"); c.restore();
        path(`M${ex - 22} ${ey + 2} Q${ex} ${ey - 20} ${ex + 22} ${ey + 2} l${s > 0 ? 6 : 0} -3`, null, "#1C1526", 4.5);
        if (s < 0) path(`M${ex - 22} ${ey + 2} l-6 -3`, null, "#1C1526", 4.5);
      }
      const by = 143 - talk * Math.max(0, Math.sin(t * 2.1)) * 5;
      path(`M${ex - s * 18} ${by + 4} Q${ex + s * 4} ${by - 8} ${ex + s * 25} ${by + 5}`, null, L.hair === HAIRS[3] ? "#77737F" : shade(hair, -0.1), 6);
    }
    path("M198 178 C194 196 188 204 194 210 Q200 214 208 209", null, deep, 3.5);
    if (L.bindi) { ell(200, 140, 6, 6, "#C2203B"); }

    // mouth
    const mw = 23 + wide * 7 - open * 3, mo = open * 21, my = 233;
    if (mo > 2) {
      const m = path(`M${200 - mw} ${my} Q200 ${my - 7} ${200 + mw} ${my} Q200 ${my + 5 + mo * 1.7} ${200 - mw} ${my}Z`, "#4A0F1C");
      c.save(); c.clip(m); c.fillStyle = "#fff"; c.fillRect(200 - mw, my - 8, mw * 2, 9.5); ell(200, my + mo + 8, mw * 0.62, 9, "#D9596A"); c.restore();
      path(`M${200 - mw} ${my} Q200 ${my - 7} ${200 + mw} ${my} Q200 ${my + 5 + mo * 1.7} ${200 - mw} ${my}Z`, null, shade("#B2364A", -0.1), 4);
    } else path(`M${200 - mw} ${my - 2} Q200 ${my + 12} ${200 + mw} ${my - 2}`, null, "#9A2C3E", 5);
    if (L.beard === "moustache" || L.beard === "full") path("M200 214 C184 204 160 212 148 224 C168 226 186 228 200 220 C214 228 232 226 252 224 C240 212 216 204 200 214Z", hair);

    if (L.glasses) { c.globalAlpha = 0.16; ell(163, 172, 30, 27, "#fff"); ell(237, 172, 30, 27, "#fff"); c.globalAlpha = 1; c.strokeStyle = "#26203F"; c.lineWidth = 5; for (const g of [163, 237]) { c.beginPath(); c.roundRect(g - 31, 146, 62, 52, 20); c.stroke(); } path("M194 166 Q200 160 206 166", null, "#26203F", 5); }

    // hair in front
    const cap = { short: "M116 166 C98 62 302 56 284 166 C280 140 268 122 252 116 C214 126 168 122 146 112 C130 126 122 142 116 166Z",
      side: "M114 172 C92 54 306 42 286 172 C282 140 274 126 262 112 C226 118 184 108 164 88 C160 116 128 128 114 172Z",
      long: "M114 180 C96 52 304 52 286 180 C284 132 246 116 200 88 C154 116 116 132 114 180Z",
      braid: "M116 172 C100 56 300 56 284 172 C280 130 242 112 200 90 C158 112 120 130 116 172Z",
      bun: "M118 166 C106 62 294 62 282 166 C272 122 244 104 200 102 C156 104 128 122 118 166Z" }[L.style];
    if (cap) path(cap, hair);
    if (L.style === "side") path("M170 92 C200 110 240 112 262 106", null, hairHi, 4);
    if (L.style === "braid") dots([[200, 84], [200, 95], [200, 106], [200, 117]], 3, "#F2A71B");
    if (L.style === "curls") for (const [a, b, r] of [[134, 118, 25], [162, 98, 27], [200, 90, 28], [238, 98, 27], [266, 118, 25]]) { ell(a, b, r, r * 0.9, hair); ell(a - 5, b - 7, r * 0.35, r * 0.25, hairHi, -0.5); }
    if (L.style === "turban") {
      path("M106 138 C92 24 308 24 294 138 C250 104 150 104 106 138Z", L.trim);
      for (const q of [0, 1, 2]) path(`M${112 + q * 8} ${126 - q * 24} C${160} ${78 - q * 12} ${226} ${74 - q * 10} ${290 - q * 8} ${122 - q * 24}`, null, shade(L.trim, -0.25), 4);
      ell(200, 92, 11, 14, "#F2A71B"); ell(200, 92, 5, 7, shade(L.trim, -0.3));
    }
  });
  c.restore();
}

// "No video editor" Short: 1080x1920, 24 fps. Every picture here is the film's own output, code or sound.
const W = 1080, H = 1920, FPS = 24, DUR = 86.4, cv = document.getElementById('c'), X = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const out = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)), back = t => { t = clamp(t); return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };
const key = (k, t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], ss(k[i][0], k[i + 1][0], t)); return k[k.length - 1][1]; };
const CREAM = '#f4e8d6', INK = '#1d120c', CLAY = '#e0703f', PAPER = '#ece2d0', NIGHT = '#0b1519', DIM = 'rgba(244,232,214,.62)';
// scene starts
const T = { hook: 0, none: 3.5, prompt: 7.6, facts: 11, code: 14.8, demo: 19.2, draft: 25.8, sound: 30.5, frames: 34.6, film: 40.5 };
// captions: [line start in the edit, [[word, time in take], ...] per chunk]; words light up as they are spoken
const CAPS = [
  [.15, [['Ee', .12], ['video', .28], ['ni', .8]], [['okka', 1.4], ['video', 1.8], ['editor', 2.14], ['kooda', 2.48], ['lekunda', 2.72], ['chesaam!', 3.1]]],
  [7.7, [['Mari', .1], ['ela', .24], ['chesaam?', .42]], [['Claude ki', 1.28], ['ila', 2.0], ['oka', 2.18], ['prompt', 2.4], ['ichaam.', 2.72]]],
  [11.1, [['Facts', 1.18], ['anni', 1.64], ['web lo', 2.26], ['thane', 2.68], ['check', 2.94], ['chesindi.', 3.14]]],
  [14.9, [['Animate', .98], ['skill', 1.48], ['load', 1.76], ['chesi,', 1.98]], [['prathi', 2.52], ['scene ni', 2.88], ['code lo', 3.24], ['raasindi.', 3.6]]],
  [19.3, [['Ippudu', .12], ['magic', .4], ['choodandi!', .72]], [['Ee', 1.64], ['okka', 1.76], ['number', 2.02], ['maaristhe', 2.32], ['chaalu.', 2.76]], [['Udayam...', 3.6]], [['Saayanthram...', 4.58]], [['Raathri!', 5.7]]],
  [25.9, [['First', .1], ['draft', .44], ['ila', 1.06], ['vachindi.', 1.28]], [['Thappulu', 2.24], ['thane', 2.6], ['choosi,', 2.9]], [['thane', 3.44], ['fix', 3.74], ['chesindi.', 3.98]]],
  [30.6, [['Voice,', 1.18], ['music,', 1.64], ['sound', 2.12], ['effects,', 2.36]], [['anni', 2.9], ['ElevenLabs', 3.14], ['tho.', 3.74]]],
  [34.7, [['Prathi', 1.94], ['okkati', 2.26], ['code', 3.1], ['nunche', 3.32], ['vachindi!', 3.58]]],
  [38.95, [['Result?', .1]], [['Meere', 1.0], ['choodandi!', 1.26]]],
  // the film itself, starting at 40.5
  [41.7, [['Prathi', 0], ['goppa', .32], ['vishayam', .64]], [['oka', 1.44], ['spark', 1.68], ['thone', 2.02], ['start', 2.28], ['avuthundi.', 2.54]]],
  [46.5, [['Idhe', .04], ['Claude', .62], ['Opus', 1.18], ['5.6.', 1.62]]],
  [50.75, [['Code', .02], ['adhe', .24], ['raasthundi.', .44]], [['Tharvatha,', 1.24], ['adhe', 2.06], ['check', 2.34], ['chesthundi.', 2.54]]],
  [56.4, [['Three', 0], ['dimensions', .26], ['lo', .86], ['choosthundi.', 1.02]], [['Choosindi', 1.9], ['alaage', 2.72], ['build', 3.16], ['chesthundi.', 3.42]]],
  [60.85, [['Oka', .02], ['full', .3], ['skyline', .62], ['nunchi', 1.14]], [['dhaani', 1.8], ['lopala', 2.1], ['unna', 2.44], ['atoms', 2.8], ['varaku.', 3.24]]],
  [67.6, [['55', 1.62], ['nunchi', 2.34], ['65!', 3.1]]], [71.53, [['27', 1.16], ['nunchi', 1.78], ['63!', 2.32]]], [75, [['65', 1.36], ['nunchi', 1.92], ['91!', 2.2]]],
  [78.45, [['Mari,', .04], ['price', .6], ['entha?', .88]]], [80.05, [['Adhe', .08], ['paatha', .34], ['price!', .62]]]];
const STATS = [[27, 31, 30.2, 'General intelligence', 'AA Intelligence Index v5.1', '55', '65', CREAM], [31, 34, 33.4, 'Business workflows', 'AutomationBench 1.5', '27.0%', '63.0%', INK], [34, 37.5, 36.8, 'Visual reasoning', 'BenchCAD 2.1, with tools', '65.3%', '91.4%', CREAM]];
const END = { hook: 3.5, prompt: 11, facts: 14.8, code: 19.2, demo: 25.8, draft: 30.5, sound: 34.6, frames: 38.9, result: 40.85, f1: 45.2, f2: 49, f3: 54.3, f4: 60.75, f5: 65, f6: 71.45, f7: 74.45, f8: 77.95, f9: 79.95, f10: 81.4 }, ENDS = Object.values(END);
const img = {}; let wave, code = [];
const load = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return createImageBitmap(await r.blob()); };
const cache = new Map(); async function clip(n, f, len) { const k = `clips/${n}/${String(clamp(Math.round(f), 0, len - 1)).padStart(4, '0')}.jpg`; if (!cache.has(k)) { if (cache.size > 6) { const o = cache.keys().next().value; cache.get(o).close(); cache.delete(o); } cache.set(k, await load(k)); } return cache.get(k); }
function font(px, w = 700, fam = 'Serif4', it = '') { X.font = `${it} ${w} ${px}px ${fam}`; }
function tx(s, x, y, px, col, o = {}) { X.save(); X.globalAlpha *= o.a ?? 1; font(px, o.w, o.f, o.it); X.fontVariantNumeric = 'lining-nums'; X.textAlign = o.al || 'left'; if (o.ls) X.letterSpacing = o.ls; if (o.sh) { X.shadowColor = 'rgba(0,0,0,.65)'; X.shadowBlur = o.sh; } X.fillStyle = col; X.fillText(s, x, y); const m = X.measureText(s).width; X.restore(); return m; }
const rr = (x, y, w, h, r, c) => { X.beginPath(); X.roundRect(x, y, w, h, r); if (c) { X.fillStyle = c; X.fill(); } };
function full(b, z = 1, dx = 0, dy = 0) { const w = W * z, h = H * z; X.drawImage(b, (W - w) / 2 + dx, (H - h) / 2 + dy, w, h); }
function caption(t, dark, y = 1440) {
  CAPS.forEach(([t0, ...ch], ci) => ch.forEach((c, i) => {
    const a = t0 + c[0][1] - .06, b = i < ch.length - 1 ? t0 + ch[i + 1][0][1] - .06 : ENDS[ci]; if (t < a || t >= b) return;
    let px = 84; font(px); const lay = () => { const L = [[]]; let w = 0; font(px); for (const q of c) { const m = X.measureText(q[0] + ' ').width; if (w + m > 890 && L.at(-1).length) { L.push([]); w = 0; } L.at(-1).push([q[0], q[1], m]); w += m; } return L; };
    const L = lay(), e = back((t - a) / .22); X.save(); X.translate(W / 2 - 20, y); X.scale(lerp(.86, 1, e), lerp(.86, 1, e)); X.globalAlpha = ss(0, .1, t - a);
    L.forEach((ln, li) => { let x = -ln.reduce((s, q) => s + q[2], 0) / 2 + 10; for (const [s, tw, m] of ln) { const on = t >= t0 + tw - .04, cur = on && !(c.some(q => q[1] > tw && t >= t0 + q[1] - .04)); tx(s, x, li * 98, px, cur ? (dark === 2 ? CREAM : dark === 3 ? INK : CLAY) : dark && dark !== 3 ? INK : CREAM, { a: on ? 1 : .32, sh: dark ? 0 : 30 }); x += m; } }); X.restore(); }));
}
function step(n, title, t, dark) { const e = out(t / .5); tx(`Step ${n}`, 100, 250 - (1 - e) * 30, 50, CLAY, { a: e }); tx(title, 98, 352 + (1 - e) * 40, 96, dark ? INK : CREAM, { a: e, ls: '-2px' }); }
const KW = /^(export|const|let|for|of|if|return|function|new|import|from|else|class|vec2|vec3|vec4|float|uniform|varying|void)$/;
function codeLine(s, x, y, px) { font(px, 600, 'Mono'); let cx = x; for (const tk of s.split(/(\s+|[^\w.']+)/)) { if (!tk) continue; X.fillStyle = KW.test(tk) ? '#f08a56' : /^[\d.]+$/.test(tk) ? '#8fd0c4' : /^'/.test(tk) ? '#e9c58f' : '#d9d2c5'; X.fillText(tk, cx, y); cx += X.measureText(tk).width; } }
const S = {
  async hook(t) {
    const cut = [[0, 'burst', 26], [1.05, 'sunset', 20], [1.85, 'atoms', 20], [2.6, 'city', 26]]; let i = 3; while (t < cut[i][0]) i--; const [t0, n, l] = cut[i], u = t - t0;
    full(await clip(n, u * FPS, l), 1.12 - .1 * out(u / .5)); const g = X.createLinearGradient(0, 1150, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, 'rgba(8,5,4,.62)'); g.addColorStop(1, 'rgba(8,5,4,.8)'); X.fillStyle = g; X.fillRect(0, 1150, W, 770);
    const g2 = X.createLinearGradient(0, 0, 0, 620); g2.addColorStop(0, 'rgba(8,5,4,.75)'); g2.addColorStop(1, 'rgba(8,5,4,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 620);
    tx('No video editor.', W / 2, 330, 128, CREAM, { al: 'center', ls: '-3px', sh: 40 }); tx('Claude + code.', W / 2, 460, 128, CLAY, { al: 'center', ls: '-3px', sh: 40 });
  },
  async none(t) {
    full(await clip('ember', t * FPS, 100)); X.fillStyle = 'rgba(0,0,0,.35)'; X.fillRect(0, 0, W, H);
    [['Premiere Pro', .18, .84], ['CapCut', 1.56, 2.06], ['After Effects', 2.86, 3.7]].forEach(([s, a, b], i) => { if (t < a) return; const y = 720 + i * 250, e = out((t - a) / .3), k = out((t - b) / .28), sh = t > b ? Math.sin((t - b) * 60) * 10 * Math.exp(-(t - b) * 12) : 0; const w = tx(s, W / 2 + sh, y + (1 - e) * 50, 148, CREAM, { al: 'center', a: e * (1 - .55 * k), ls: '-4px' });
      if (t > b) { X.strokeStyle = CLAY; X.lineWidth = 16; X.lineCap = 'round'; X.beginPath(); X.moveTo(W / 2 - w / 2 - 24, y - 38); X.lineTo(lerp(W / 2 - w / 2 - 24, W / 2 + w / 2 + 24, k), y - 38 - 16 * k); X.stroke(); } });
  },
  async prompt(t) {
    X.fillStyle = PAPER; X.fillRect(0, 0, W, H); const e = back(t / .4), P = 'Create a 45 seconds video in English about new Claude Opus 5.6, with superior edit. Cinematic level animations and transitions.', n = Math.floor(clamp((t - .25) / 2.3) * P.length);
    X.save(); X.translate(W / 2 - 10, 760); X.scale(lerp(.9, 1, e), lerp(.9, 1, e)); X.shadowColor = 'rgba(60,30,10,.28)'; X.shadowBlur = 70; X.shadowOffsetY = 30; rr(-440, -400, 880, 800, 44, '#1b1512'); X.shadowColor = 'transparent';
    tx('Prompt', -376, -300, 46, CLAY); font(64, 400); let ln = '', y = -190, x = 0; for (const w of P.split(' ')) { if (X.measureText(ln + w).width > 750) { draw(ln); ln = ''; y += 88; } ln += w + ' '; } let used = 0; function draw() {} // measured pass below
    ln = ''; y = -190; const L = []; for (const w of P.split(' ')) { font(64, 400); if (X.measureText(ln + w).width > 750) { L.push(ln); ln = ''; } ln += w + ' '; } L.push(ln);
    for (const l of L) { const s = l.slice(0, Math.max(0, n - used)); if (s) x = tx(s, -376, y, 64, CREAM, { w: 400 }); if (n >= used && n <= used + l.length) { X.fillStyle = CLAY; if (n < P.length || Math.floor(t * 3) % 2) X.fillRect(-376 + (s ? x : 0) + 4, y - 52, 6, 64); } used += l.length; y += 88; } X.restore();
  },
  async facts(t) {
    X.fillStyle = CLAY; X.fillRect(0, 0, W, H); const e = out(t / .5); tx('Step 1', 100, 250 - (1 - e) * 30, 50, INK, { a: e }); tx('Web lo fact check', 98, 352 + (1 - e) * 40, 96, CREAM, { a: e, ls: '-2px' });
    tx('Opus 5.5', 480, 520, 40, INK, { al: 'right', a: e, w: 400 }); tx('Opus 5.6', 850, 520, 40, INK, { al: 'right', a: e });
    [['General intelligence', '55', '65', 1.25], ['Business workflows', '27%', '63%', 1.75], ['Visual reasoning', '65.3%', '91.4%', 2.35]].forEach(([l, a, b, k], i) => { const y = 690 + i * 215, r = out((t - .35 - i * .12) / .5); X.fillStyle = 'rgba(29,18,12,.35)'; X.fillRect(100, y - 130, 850 * r, 3); tx(l, 100, y - 78, 42, INK, { a: r, w: 400 }); tx(a, 480, y + 28, 92, INK, { al: 'right', a: r * .6, w: 400 }); tx(b, 850, y + 28, 110, CREAM, { al: 'right', a: r, ls: '-3px' });
      const c = clamp((t - k) / .22); if (c > 0) { X.strokeStyle = CREAM; X.lineWidth = 12; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(890, y - 8); X.lineTo(lerp(890, 912, clamp(c * 3)), lerp(y - 8, y + 18, clamp(c * 3))); if (c > .33) X.lineTo(lerp(912, 962, (c - .33) / .67), lerp(y + 18, y - 42, (c - .33) / .67)); X.stroke(); } });
    tx('Source: Anthropic announcement, December 21, 2026', 100, 1270, 34, INK, { a: ss(.8, 1.2, t), w: 400 });
  },
  async code(t) {
    X.fillStyle = NIGHT; X.fillRect(0, 0, W, H); const px = 29, lh = 44, sc = Math.pow(clamp(t / 4.4), 1.4) * (code.length - 34); X.save(); X.beginPath(); X.rect(0, 560, W, 770); X.clip(); X.translate(0, 0);
    const i0 = Math.floor(sc); for (let i = i0; i < i0 + 20 && i < code.length; i++) { const y = 610 + (i - sc) * lh; X.globalAlpha = ss(550, 640, y) * ss(1335, 1220, y) ; if (y < 1335) codeLine(code[i], 100, y, px); } X.restore();
    step(2, 'Animate skill + code', t); const n = Math.round(lerp(0, 512, clamp(Math.pow(t / 4, 1.3)))); tx(`${n} lines of code`, 100, 460, 52, CREAM, { w: 400, a: ss(.4, .8, t) });
  },
  async demo(t) {
    full(await clip('demo', t * FPS, 160)); const g = X.createLinearGradient(0, 900, 0, H); g.addColorStop(0, 'rgba(6,8,10,0)'); g.addColorStop(.3, 'rgba(6,8,10,.72)'); g.addColorStop(1, 'rgba(6,8,10,.9)'); X.fillStyle = g; X.fillRect(0, 900, W, 1020);
    const v = key([[0, .42], [3.4, .42], [3.95, .2], [4.45, .22], [5, .64], [5.55, .66], [6.05, 1]], t), e = back(t / .4), y = lerp(1500, 1090, e); // v drives the 3D scene in the same frame
    rr(90, y, 880, 210, 32, 'rgba(11,21,25,.94)'); font(66, 600, 'Mono'); X.fillStyle = '#f08a56'; X.fillText('const ', 134, y + 98); let x = 134 + X.measureText('const ').width; X.fillStyle = '#d9d2c5'; X.fillText('time = ', x, y + 98); x += X.measureText('time = ').width; const hot = Math.max(ss(1.6, 1.9, t) * ss(3.6, 3.2, t), ss(3.4, 3.5, t));
    if (hot > 0) rr(x - 14, y + 34, X.measureText('0.00').width + 28, 86, 14, `rgba(224,112,63,${.9 * hot})`); font(66, 600, 'Mono'); X.fillStyle = hot > .5 ? '#fff6ea' : '#8fd0c4'; X.fillText(v.toFixed(2), x, y + 98);
    rr(134, y + 152, 792, 10, 5, 'rgba(244,232,214,.25)'); rr(134, y + 152, 792 * v, 10, 5, CLAY); X.beginPath(); X.arc(134 + 792 * v, y + 157, 21, 0, 7); X.fillStyle = CREAM; X.fill();
  },
  async draft(t) {
    X.fillStyle = INK; X.fillRect(0, 0, W, H); const card = (b, y, h, a, lab, col, dx = 0) => { X.save(); X.globalAlpha = a; X.translate(dx, 0); tx(lab, 90, y - 28, 58, col); X.beginPath(); X.roundRect(90, y, 880, h, 24); X.clip(); const s = h / 804 * 1.0, w = 1920 * s, z = 1 + .05 * t / 4.7; X.drawImage(b, 530 - w * z / 2, y - h * (z - 1) / 2, w * z, h * z); X.restore(); };
    const f = out((t - 3.45) / .5), solo = lerp(430, 330, f), h = lerp(620, 440, f); card(img.draft, solo, h, 1, 'First draft', CREAM);
    if (t > 2.2 && f < 1) { const k = clamp((t - 2.2) / .35); X.globalAlpha = 1 - f; X.strokeStyle = CLAY; X.lineWidth = 9; X.beginPath(); X.ellipse(270, solo + h * .5, 165, 230, -.06, -1.9, -1.9 + 6.5 * k); X.stroke(); X.globalAlpha = 1; tx('Code chadavalem!', 90, solo + h + 82, 60, CLAY, { a: ss(2.45, 2.7, t) * (1 - f) }); }
    if (f > 0) card(img.final, 890, 440, f, 'Final', CLAY, (1 - f) * 500);
  },
  async sound(t) {
    X.fillStyle = NIGHT; X.fillRect(0, 0, W, H); step(3, 'Voice, music, effects', t); const x0 = 100, w = 850, ph = t / 4.1 * 45 * .98;
    [['Voice: Bunty', wave.voice, CLAY, 1.18], ['Music', wave.music, '#e9c58f', 1.64], ['Sound effects', wave.sfx, '#8fd0c4', 2.12]].forEach(([l, d, c, k], i) => { const y = 560 + i * 265, on = ss(k - .15, k + .1, t); tx(l, x0, y, 46, CREAM, { a: lerp(.45, 1, on) }); X.fillStyle = 'rgba(244,232,214,.07)'; X.fillRect(x0, y + 28, w, 150); X.fillStyle = c; X.globalAlpha = lerp(.35, 1, on);
      for (const [s, p] of d) { const m = Math.max(...p) || 1; p.forEach((v, j) => { const T0 = s + j * .1; if (T0 > 45) return; const hh = Math.max(3, v / m * 66) * (T0 < ph + 1.5 ? 1 : .35) * out((t - .1 - i * .1) / .5); X.fillRect(x0 + T0 / 45 * w, y + 103 - hh, w / 450 * .72, hh * 2); }); } X.globalAlpha = 1; });
    const px = x0 + clamp(ph / 45) * w; X.fillStyle = CREAM; X.fillRect(px - 2, 575, 5, 700);
  },
  async frames(t) {
    X.fillStyle = '#000'; X.fillRect(0, 0, W, H); const q = ss(.25, 2.3, t), z = Math.exp(lerp(Math.log(5.6), Math.log(.235), q)), ih = img.wall.height, iw = img.wall.width, cw = iw / 20, chh = ih / 54, fx = lerp(cw * 9.5, iw / 2, ss(0, 1, q * q)), fy = lerp(chh * 24.5, ih / 2, ss(0, 1, q * q)); // starts on one frame, ends on all 1,080
    X.save(); X.translate(W / 2, lerp(760, 830, q)); X.scale(z, z); X.drawImage(img.wall, -fx, -fy); X.restore();
    const g = X.createLinearGradient(0, 1180, 0, 1500); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.88)'); X.fillStyle = g; X.fillRect(0, 1180, W, 740); const g2 = X.createLinearGradient(0, 0, 0, 520); g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(.7, 'rgba(0,0,0,.7)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g2; X.fillRect(0, 0, W, 520);
    const n = Math.round(1080 * ss(.3, 1.9, t)); tx(n.toLocaleString('en-US') + ' frames', W / 2, 340, 148, CREAM, { al: 'center', ls: '-4px', sh: 40 });
    const k = ss(5.35, 5.9, t); X.fillStyle = `rgba(0,0,0,${k})`; X.fillRect(0, 0, W, H);
  },
  async film(t) {
    full(await clip('film', t * FPS, 1116)); const pale = ss(9, 9.5, t) * ss(22.8, 22, t) + ss(22.9, 23.4, t) * ss(26.95, 26.5, t);
    if (pale > 0) { const g = X.createLinearGradient(0, 1180, 0, H); g.addColorStop(0, 'rgba(12,8,6,0)'); g.addColorStop(.3, `rgba(12,8,6,${.62 * pale})`); g.addColorStop(1, `rgba(12,8,6,${.7 * pale})`); X.fillStyle = g; X.fillRect(0, 1180, W, H - 1180); }
    tx('The full film', W / 2, 800, 120, CREAM, { al: 'center', ls: '-3px', a: ss(.15, .35, t) * ss(1.2, .95, t) });
    for (const [a, b, l, lab, src, from, to, col] of STATS) if (t >= a && t < b) { const e = out((t - a - .08) / .5), d = out((t - l) / .35); tx(lab, 100, 246 + (1 - e) * 30, 88, col, { a: e, ls: '-2px' }); tx(src, 102, 304, 38, col, { a: e * .85, w: 400 }); if (t < l) tx(`Opus 5.5: ${from}`, 100, 390, 60, col, { a: ss(l - .85, l - .65, t), w: 400 }); else tx(`Opus 5.6: ${to}`, 100, 390 + (1 - d) * 24, 72, col, { a: d }); }
    if (t > 39.45 && t < 41) { const a = ss(39.5, 39.8, t) * ss(40.98, 40.8, t); tx('$4 in. $20 out.', W / 2, 1010, 124, CREAM, { al: 'center', a, ls: '-3px', sh: 40 }); tx('Per million tokens, same as Opus 5.5', W / 2, 1080, 42, CREAM, { al: 'center', a: a * .85, w: 400, sh: 30 }); }
    if (t > 41.9) { const u = t - 42.95, a = out(u / .4), b = out((u - 1.25) / .4); tx('Meeru em build', W / 2 - 10, 1010 + (1 - a) * 40, 120, CREAM, { al: 'center', a, ls: '-3px', sh: 40 }); tx('chesthaaru?', W / 2 - 10, 1136 + (1 - a) * 40, 120, CREAM, { al: 'center', a, ls: '-3px', sh: 40 }); tx('Comment lo cheppandi!', W / 2 - 10, 1286 + (1 - b) * 30, 72, CLAY, { al: 'center', a: b, sh: 30 });
      const n = ss(41.9, 42.4, t); tx('Independent fan film, not made by Anthropic.', W / 2 - 10, 1430, 36, DIM, { al: 'center', a: n, w: 400 }); tx('Benchmarks and prices: Anthropic, December 21, 2026', W / 2 - 10, 1480, 36, DIM, { al: 'center', a: n, w: 400 }); }
    X.fillStyle = `rgba(0,0,0,${ss(45.45, 45.85, t)})`; X.fillRect(0, 0, W, H);
  },
};
const N = Object.keys(T);
window.renderFrame = async f => {
  const t = f / FPS; let i = N.length - 1; while (t < T[N[i]]) i--; const n = N[i], u = t - T[n]; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  await S[n](u); if (n !== 'none') caption(t, n === 'facts' ? 2 : n === 'prompt' || (n === 'film' && (u >= 31 && u < 34 ? 1 : u >= 27 && u < 31 ? 3 : 0)), n === 'film' && u >= 27 && u < 31 ? 1510 : 1440);
  // cut transitions: next scene punches in from a clay wipe
  if (i > 0 && !['film', 'demo'].includes(n) && u < .3) { const k = out(u / .3); X.fillStyle = n === 'facts' ? INK : CLAY; X.fillRect(0, 0, W, H * (1 - k)); }
};
window.grab = () => cv.toDataURL('image/jpeg', .95);
(async () => {
  for (const [n, f, w] of [['Serif4', 'source-serif-4-latin-400-normal', '400'], ['Serif4', 'source-serif-4-latin-700-normal', '700'], ['Mono', 'jetbrains-mono-latin-600-normal', '600']]) { const ff = new FontFace(n, `url(../fonts/${f}.woff2)`, { weight: w }); await ff.load(); document.fonts.add(ff); }
  for (const [k, u] of [['wall', 'wall'], ['draft', 'draft_city'], ['final', 'final_city']]) img[k] = await load(`img/${u}.jpg`); wave = await (await fetch('img/wave.json')).json();
  for (const f of ['spark', 'bridge', 'city', 'atoms', 'drums']) for (const l of (await (await fetch(`../src/${f}.js`)).text()).split('\n')) for (let s = l; s.length; s = s.slice(48)) code.push(s.slice(0, 48));
  window.READY = true;
})().catch(e => { console.error(e.stack); window.ERR = String(e); });

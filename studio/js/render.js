import { loadAsset } from "./store.js";
import { drawPuppet } from "./puppet.js";
import { drawFace, smoothEnv } from "./face.js";
import { castImage } from "./cast.js";
import { drawIcon } from "./icons.js";
import { synth, assetAudio, envelope, music, actx } from "./voice.js";

export const RATIOS = { "16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350] };
export const FONT = '"Anek", "Anek Latin", "Nirmala UI", "Noto Sans", sans-serif';
export const BACKDROPS = {
  lamp: "Lamp-lit cloth", dusk: "Dusk", leaf: "Leaf room", studio: "Plain studio", grid: "Workbench", sunrise: "Sunrise",
};
const LEAD = 0.25, TAIL = 0.45, TRANS = 0.5;

export function fillVars(s, vars) { return s.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, k) => vars?.[k.trim()] ?? m); }
export function findVars(p) {
  const all = p.scenes.flatMap((s) => [s.script, ...s.elements.filter((e) => e.type === "text").map((e) => e.text)]).join("\n");
  return [...new Set([...all.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)].map((m) => m[1].trim()))];
}

// Words with times, spread over the voiced stretch by length with pauses at punctuation.
function timeWords(text, start, dur) {
  const w = text.trim().split(/\s+/).filter(Boolean);
  const cost = w.map((x) => [...x].length + 1.5 + (/[.!?।]$/.test(x) ? 7 : /[,;:]$/.test(x) ? 3 : 0));
  const sum = cost.reduce((a, b) => a + b, 0) || 1;
  let t = start;
  return w.map((x, i) => { const d = (cost[i] / sum) * dur; const o = { text: x, start: t, end: t + d }; t += d; return o; });
}
// Studio voices report when each letter is spoken, so captions and lips can follow exactly.
function charWords(ch, lead) {
  const out = []; let w = null;
  ch.forEach(([c, a, b]) => { if (/\s/.test(c)) { w = null; return; } if (!w) out.push((w = { text: "", start: a + lead, end: b + lead, ch: [] })); w.text += c; w.end = Math.max(w.end, b + lead); w.ch.push([c, a + lead, b + lead]); });
  return out.length ? out : [];
}
export function captionGroups(words) {
  const out = []; let g = [];
  words.forEach((w) => { g.push(w); if (g.length >= 7 || /[.!?।]$/.test(w.text) || g.map((x) => x.text).join(" ").length > 38) { out.push(g); g = []; } });
  if (g.length) out.push(g);
  return out.map((g) => ({ words: g, start: g[0].start, end: g.at(-1).end }));
}

// Turns a project into something that can be drawn at any time t.
export async function prepare(project, presenters, { vars, only, onStep } = {}) {
  const list = only != null ? [project.scenes[only]] : project.scenes;
  const scenes = []; let at = 0;
  for (const [i, s] of list.entries()) {
    onStep?.(i, list.length);
    const script = fillVars(s.script, vars);
    const pres = s.avatar.id && presenters.find((p) => p.id === s.avatar.id);
    const P = { scene: s, script, pres, media: {}, buf: null };
    if (pres?.kind === "real") P.media.avatar = await castImage(pres);
    else if (pres?.asset) P.media.avatar = await loadAsset(pres.asset);
    if (s.bg.asset) P.media.bg = await loadAsset(s.bg.asset);
    for (const e of s.elements) if (e.asset) P.media[e.id] = await loadAsset(e.asset);
    if (s.audio) P.buf = await assetAudio(s.audio);
    else if (pres?.kind === "footage") P.buf = await assetAudio(pres.asset);
    else if (script.trim()) P.buf = await synth(script, s.voice);
    P.env = P.buf ? envelope(P.buf) : null; if (P.env && pres?.kind === "real") P.env = smoothEnv(P.env);
    const footage = pres?.kind === "footage" ? P.media.avatar?.duration || 0 : 0;
    P.dur = Math.max(s.minDur || 2, P.buf ? P.buf.duration + LEAD + TAIL : 0, footage);
    P.lead = footage ? 0 : LEAD;
    P.words = P.buf && script.trim() ? (s.audio || !P.buf.chars ? timeWords(script, P.lead, P.buf.duration) : charWords(P.buf.chars, P.lead)) : [];
    P.caps = captionGroups(P.words);
    P.elements = s.elements.map((e) => (e.type === "text" ? { ...e, text: fillVars(e.text, vars) } : e));
    P.start = at; at += P.dur; scenes.push(P);
  }
  let song = null;
  if (project.music?.kind === "asset") song = await assetAudio(project.music.asset);
  else if (project.music && project.music.kind !== "none") song = await music(project.music.kind);
  await Promise.all([400, 700, 800].map((w) => document.fonts.load(`${w} 40px Anek`, "Aa అ अ அ ಅ അ").catch(() => {})));
  return { project, scenes, dur: at, song, size: RATIOS[project.ratio] };
}

function cover(c, el, sw, sh, x, y, w, h) {
  const k = Math.max(w / sw, h / sh), cw = w / k, ch = h / k;
  c.drawImage(el, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h);
}
export function backdrop(c, kind, W, H, t = 0) {
  const R = Math.max(W, H);
  const rad = (x, y, r, ...st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  if (kind === "lamp") {
    rad(W * 0.5, H * 0.62, R * (0.72 + Math.sin(t * 3) * 0.006), "#FFE3A1", "#F9B548", "#D96A1E", "#7E2416");
    const m = Math.min(W, H), b = m * 0.035, n = Math.round(W / (m * 0.045)), q = Math.round(H / (m * 0.045));
    c.fillStyle = "#4A1020"; c.fillRect(0, 0, W, b * 2); c.fillRect(0, H - b * 2, W, b * 2);
    c.fillStyle = "#FFD27A"; c.beginPath();
    for (let i = 0; i <= n; i++) for (const y of [b, H - b]) { const x = (i / n) * W; c.moveTo(x + b * 0.32, y); c.arc(x, y, b * 0.32, 0, 7); }
    c.fill();
  } else if (kind === "dusk") { rad(W * 0.75, H * 0.2, R, "#6B4FA8", "#37306E", "#1D1A3E"); }
  else if (kind === "leaf") {
    c.fillStyle = "#DCE9D8"; c.fillRect(0, 0, W, H);
    for (const [x, y, r, a] of [[0, 1, 0.5, -0.9], [1, 1, 0.55, -2.2], [1, 0, 0.42, 2.4]]) for (let i = -2; i <= 2; i++) { c.save(); c.translate(x * W, y * H); c.rotate(a + i * 0.33); c.fillStyle = i % 2 ? "#3D8A5C" : "#2F7A4F"; c.beginPath(); const l = r * Math.min(W, H); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.16, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.16, 0, 0); c.fill(); c.restore(); }
  } else if (kind === "grid") {
    c.fillStyle = "#23408A"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.13)"; c.lineWidth = R / 1400; const g = R / 32; c.beginPath();
    for (let x = g / 2; x < W; x += g) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = g / 2; y < H; y += g) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  } else if (kind === "sunrise") { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#F7D9E3"); g.addColorStop(0.7, "#FFC58A"); g.addColorStop(1, "#F2A71B"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "#FFF1CF"; c.beginPath(); c.arc(W * 0.5, H, Math.min(W, H) * 0.42, 0, 7); c.fill(); }
  else rad(W / 2, H * 0.4, R * 0.75, "#F4F2FA", "#D6D1E6");
}

export function avatarBox(a, W, H) {
  const h = a.scale * H, w = a.shape === "circle" ? h : h * (400 / 470);
  return { x: a.x * W - w / 2, y: a.y * H - h, w, h };
}
const ROUND = /[ouwóôöúüొోుూౌओऔउऊोौुूஒஓஉஊொோுூಒಓಉಊೊೋುೂഒഓഉഊൊോുൂ]/i, WIDE = /[eiyéèêíെేిీెएऐइईेैिीஎஏஇஈெேிீಎಏಇಈೆೇಿೀഎഏഇഈേിീ]/i;
export function mouthAt(P, t) {
  const i = (t - P.lead) * 60;
  if (!P.env || i < 0 || i >= P.env.length) return { open: 0, wide: 0, talking: false };
  const v = P.env[i | 0] * 0.6 + (P.env[(i | 0) + 2] ?? 0) * 0.4, open = v < 0.07 ? 0 : Math.min(1, v * 1.1);
  const letter = (u) => { const w = P.words.find((x) => u >= x.start && u < x.end); return !w ? "" : w.ch ? w.ch.find((c) => u < c[2])?.[0] || "" : w.text[Math.floor(((u - w.start) / (w.end - w.start)) * w.text.length)]; };
  let wide = 0; for (let k = -3; k <= 3; k++) { const ch = letter(t + k * 0.025); wide += (ROUND.test(ch) ? -1 : WIDE.test(ch) ? 0.8 : 0) / 7; }
  // m, b and p need closed lips; only trusted when the letter timing is exact
  let shut = 0; if (P.buf?.chars) for (let k = -2; k <= 2; k++) if (/[mbp]/i.test(letter(t + 0.02 + k * 0.02))) shut += 0.2;
  return { open: open * (1 - shut * 0.9), wide, talking: true };
}
export function drawAvatar(c, pres, media, a, W, H, state) {
  const b = avatarBox(a, W, H);
  c.save();
  if (a.shape === "circle") {
    const r = b.w / 2, cx = b.x + r, cy = b.y + r;
    if (pres.kind === "photo") { c.strokeStyle = "#F2A71B"; c.globalAlpha = 0.35 + state.open * 0.5; c.lineWidth = r * (0.06 + state.open * 0.16); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.globalAlpha = 1; }
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = a.fill || "#F9B548"; c.fill(); c.save(); c.clip();
    if (pres.kind === "drawn") drawPuppet(c, pres.look, cx, b.y + b.h * 1.04, b.h * 0.98, state);
    else if (pres.kind === "real") { if (media) { const fh = b.h * 1.28, m = pres.face; drawFace(c, media.el, m, cx - (m.mouth[0] / media.w - 0.5) * fh * (media.w / media.h) * 0.8, b.y + fh * 1.02, fh, { ...state, phase: pres.phase }); } }
    else if (media) cover(c, media.el, media.w, media.h, b.x, b.y, b.w, b.h);
    c.restore(); c.lineWidth = r * 0.045; c.strokeStyle = "#fff"; c.beginPath(); c.arc(cx, cy, r * 0.98, 0, 7); c.stroke();
  } else if (pres.kind === "drawn") drawPuppet(c, pres.look, b.x + b.w / 2, b.y + b.h, b.h, state);
  else if (pres.kind === "real") { if (media) drawFace(c, media.el, pres.face, b.x + b.w / 2, b.y + b.h, b.h, { ...state, phase: pres.phase }); }
  else if (media) {
    c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, b.w * 0.05); c.save(); c.clip(); cover(c, media.el, media.w, media.h, b.x, b.y, b.w, b.h); c.restore();
    if (pres.kind === "photo") { c.strokeStyle = "#F2A71B"; c.globalAlpha = state.open; c.lineWidth = b.w * 0.025; c.stroke(); }
  }
  c.restore();
}
function wrap(c, text, max) {
  return text.split("\n").flatMap((line) => { const out = []; let cur = ""; for (const w of line.split(" ")) { const n = cur ? cur + " " + w : w; if (c.measureText(n).width > max && cur) { out.push(cur); cur = w; } else cur = n; } return [...out, cur]; });
}
export function elementBox(c, e, W, H, media) {
  const w = e.w * W;
  if (e.type === "text") { const fs = e.size * Math.min(W, H) / 100; c.font = `${e.weight || 700} ${fs}px ${FONT}`; const lines = wrap(c, e.text || " ", w); return { x: e.x * W, y: e.y * H, w, h: lines.length * fs * 1.16, lines, fs }; }
  const h = e.type === "shape" ? e.h * H : e.type === "icon" ? w : w * (media ? media.h / media.w : 0.6);
  return { x: e.x * W, y: e.y * H, w, h };
}
const ease = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3;
function drawElement(c, e, W, H, t, media) {
  const b = elementBox(c, e, W, H, media), lt = t - (e.at || 0);
  if (lt < 0) return;
  const p = ease(lt / 0.55);
  c.save();
  if (e.anim === "rise") { c.globalAlpha = p; c.translate(0, (1 - p) * H * 0.05); }
  if (e.anim === "pop") { const s = 0.6 + 0.4 * p; c.globalAlpha = p; c.translate(b.x + b.w / 2, b.y + b.h / 2); c.scale(s, s); c.translate(-b.x - b.w / 2, -b.y - b.h / 2); }
  if (e.type === "text") {
    c.textBaseline = "alphabetic";
    let left = e.anim === "type" ? Math.floor(lt * 26) : 1e9;
    if (e.box) { c.fillStyle = e.box; c.beginPath(); const q = b.fs * 0.35; c.roundRect(b.x - q, b.y - q * 0.6, b.w + q * 2, b.h + q * 1.2, q * 0.6); c.fill(); }
    c.font = `${e.weight || 700} ${b.fs}px ${FONT}`; c.fillStyle = e.color; c.textAlign = "left";
    b.lines.forEach((l, i) => { const ch = [...l], s = ch.slice(0, left).join(""); left -= ch.length; const w = c.measureText(l).width; const x = b.x + (e.align === "center" ? (b.w - w) / 2 : e.align === "right" ? b.w - w : 0); if (s) c.fillText(s, x, b.y + b.fs * (0.88 + i * 1.16)); });
  } else if (e.type === "shape") { c.fillStyle = e.color; c.beginPath(); if (e.shape === "circle") c.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 7); else c.roundRect(b.x, b.y, b.w, b.h, Math.min(b.w, b.h) * (e.round ?? 0.08)); c.fill(); }
  else if (e.type === "icon") drawIcon(c, e.icon, b.x, b.y, b.w, e.color);
  else if (media) c.drawImage(media.el, b.x, b.y, b.w, b.h);
  c.restore();
}
function drawCaption(c, P, W, H, t, style) {
  const g = P.caps.find((g) => t >= g.start && t < g.end + 0.12); if (!g) return;
  const fs = Math.min(W, H) * 0.046, max = W * 0.84; c.font = `700 ${fs}px ${FONT}`; c.textBaseline = "alphabetic"; c.textAlign = "left";
  const rows = [[]]; let x = 0; const sp = c.measureText(" ").width;
  for (const w of g.words) { const ww = c.measureText(w.text).width; if (x + ww > max && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push({ ...w, x, ww }); x += ww + sp; }
  const lh = fs * 1.3, top = H * (H > W ? 0.88 : 0.9) - rows.length * lh;
  rows.forEach((r, i) => {
    const rw = r.at(-1).x + r.at(-1).ww, ox = (W - rw) / 2, y = top + i * lh;
    if (style !== "outline") { c.fillStyle = "rgba(28,21,38,.84)"; c.beginPath(); c.roundRect(ox - fs * 0.5, y, rw + fs, lh + 1, fs * 0.22); c.fill(); }
    for (const w of r) {
      const on = style === "word" && t >= w.start && t < w.end, by = y + fs * 0.98;
      if (style === "outline") { c.strokeStyle = "#1C1526"; c.lineWidth = fs * 0.2; c.lineJoin = "round"; c.strokeText(w.text, ox + w.x, by); }
      c.fillStyle = on ? "#FFC44D" : "#fff"; c.fillText(w.text, ox + w.x, by);
    }
  });
}
export function drawScene(c, P, W, H, t, project) {
  const s = P.scene, b = s.bg;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  if (b.type === "color") { c.fillStyle = b.color; c.fillRect(0, 0, W, H); }
  else if (b.type === "asset" && P.media.bg) cover(c, P.media.bg.el, P.media.bg.w, P.media.bg.h, 0, 0, W, H);
  else backdrop(c, b.kind || "studio", W, H, t);
  const under = P.elements.filter((e) => e.type === "shape" || e.behind), over = P.elements.filter((e) => !under.includes(e));
  for (const e of under) drawElement(c, e, W, H, t, P.media[e.id]);
  if (P.pres) drawAvatar(c, P.pres, P.media.avatar, s.avatar, W, H, { t: t + P.start, ...mouthAt(P, t) });
  for (const e of over) drawElement(c, e, W, H, t, P.media[e.id]);
  if (project.captions) drawCaption(c, P, W, H, t, project.captionStyle);
  c.restore();
}
let hold;
export function drawAt(c, plan, W, H, t) {
  let i = plan.scenes.findIndex((s) => t < s.start + s.dur); if (i < 0) i = plan.scenes.length - 1;
  const P = plan.scenes[i], lt = t - P.start, kind = P.scene.transition, prev = plan.scenes[i - 1];
  if (!prev || !kind || kind === "none" || lt >= TRANS) return drawScene(c, P, W, H, lt, plan.project);
  const p = ease(lt / TRANS);
  drawScene(c, prev, W, H, prev.dur - 0.001, plan.project);
  hold ||= document.createElement("canvas"); if (hold.width !== Math.round(W) || hold.height !== Math.round(H)) { hold.width = W; hold.height = H; }
  drawScene(hold.getContext("2d"), P, W, H, lt, plan.project);
  c.save();
  if (kind === "fade") c.globalAlpha = p;
  if (kind === "iris") { c.beginPath(); c.arc(W / 2, H / 2, p * Math.hypot(W, H) / 2, 0, 7); c.clip(); }
  c.drawImage(hold, kind === "slide" ? (1 - p) * W : 0, 0, W, H);
  c.restore();
}
export function videosAt(plan, t) {
  return plan.scenes.flatMap((P) => t >= P.start && t < P.start + P.dur ? Object.values(P.media).filter((m) => m?.kind === "video").map((m) => ({ el: m.el, at: (t - P.start) % (m.duration || 1) })) : []);
}
// Schedules speech and music on a live or offline audio context.
export function schedule(ctx, plan, from = 0, when = ctx.currentTime) {
  const nodes = [];
  const play = (buf, at, vol, loop) => {
    const end = at + (loop ? plan.dur : buf.duration); if (end <= from) return;
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buf; n.loop = !!loop; g.gain.value = vol; n.connect(g).connect(ctx.destination);
    n.start(when + Math.max(0, at - from), loop ? from % buf.duration : Math.max(0, from - at)); if (loop) { const q = when + plan.dur - from; g.gain.setValueAtTime(vol, Math.max(when, q - 1.2)); g.gain.linearRampToValueAtTime(0, q); n.stop(q); }
    nodes.push(n);
  };
  for (const P of plan.scenes) if (P.buf) play(P.buf, P.start + P.lead, 1);
  if (plan.song) play(plan.song, 0, plan.project.music.volume ?? 0.25, true);
  return nodes;
}
export class Player {
  constructor(canvas, onTime) { this.cv = canvas; this.c = canvas.getContext("2d"); this.onTime = onTime; this.t = 0; }
  draw() { if (this.plan) { drawAt(this.c, this.plan, this.cv.width, this.cv.height, this.t); } }
  async play(plan, from = 0) {
    this.stop(); const a = actx(); await a.resume();
    this.plan = plan; this.playing = true; this.base = a.currentTime + 0.06 - from; this.nodes = schedule(a, plan, from, a.currentTime + 0.06);
    const tick = () => {
      if (!this.playing) return;
      this.t = Math.max(from, a.currentTime - this.base);
      if (this.t >= plan.dur) { this.t = plan.dur; this.stop(); this.onTime?.(this.t, true); return; }
      const live = videosAt(plan, this.t), els = live.map((v) => v.el);
      for (const v of live) { if (Math.abs(v.el.currentTime - v.at) > 0.3) v.el.currentTime = v.at; if (v.el.paused) v.el.play().catch(() => {}); }
      for (const e of this.vids || []) if (!els.includes(e)) e.pause(); this.vids = els;
      this.draw(); this.onTime?.(this.t, false); this.raf = requestAnimationFrame(tick);
    };
    tick();
  }
  stop() { this.playing = false; cancelAnimationFrame(this.raf); for (const n of this.nodes || []) try { n.stop(); } catch {} this.nodes = []; for (const e of this.vids || []) e.pause(); this.vids = []; }
}

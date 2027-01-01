import { $, $$, esc, opts, toast, dialog, pickFile, portrait, record, confirmBox, PLAY, STOP } from "./ui.js";
import { put, get, addAsset, loadAsset, uid } from "./store.js";
import { LANGS, voices, voiceById, MUSIC } from "./voice.js";
import { RATIOS, BACKDROPS, prepare, drawAt, drawScene, Player, avatarBox, elementBox, findVars } from "./render.js";
import { exportMp4, toSrt, parseCsv, save } from "./export.js";
import { ICONS } from "./icons.js";
import { LAYOUTS, newScene, text } from "./templates.js";

const INKS = ["#26203F", "#FFFFFF", "#4A1020", "#C2203B", "#F2A71B", "#2F7A4F", "#2B4C9B"];
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export async function editor(root, id, app) {
  const loaded = await get("projects", id);
  if (!loaded) { root.innerHTML = `<div class="wrap"><h1>This video isn't in this browser</h1><p>Videos are saved on the device where you made them. <a href="#/">Go to your videos</a></p></div>`; return () => {}; }
  let p = loaded, cur = 0, sel = null, tab = "script", plan = null, token = 0, dead = false;
  const undo = [], redo = []; let lastKey = "", lastAt = 0;
  const S = () => p.scenes[cur], el = () => S().elements.find((e) => e.id === sel);

  root.innerHTML = `<div class="ed">
    <div class="bar"><input class="name" type="text" aria-label="Video name"><button class="btn bare tiny" data-do="undo">Undo</button><button class="btn bare tiny" data-do="redo">Redo</button><span class="gap"></span>
      <label class="small" for="ratio">Shape</label><select id="ratio">${opts({ "16:9": "Wide 16:9", "9:16": "Tall 9:16", "1:1": "Square 1:1", "4:5": "Portrait 4:5" }, p.ratio)}</select>
      <button class="btn main" data-do="export">Export</button></div>
    <div class="view"><div class="hold"><div class="cv"><canvas></canvas><div class="sel" hidden><i></i></div><div class="busy" hidden role="status"></div></div></div>
      <div class="play"><button class="round" data-do="play" aria-label="Play">${PLAY}</button><input type="range" id="seek" min="0" max="1" step="0.01" value="0" aria-label="Position"><output></output></div></div>
    <aside class="side"><div class="tabs" role="tablist">${Object.entries({ script: "Script", presenter: "Presenter", design: "Design", sound: "Sound" }).map(([k, v]) => `<button role="tab" data-tab="${k}">${v}</button>`).join("")}</div><div class="body"></div></aside>
    <div class="strip" aria-label="Scenes"></div></div>`;
  const cv = $(".cv canvas", root), box = $(".cv", root), selBox = $(".sel", root), busy = $(".busy", root), seek = $("#seek", root), out = $("output", root), body = $(".body", root), strip = $(".strip", root), nameIn = $(".name", root);
  const player = new Player(cv, (t, end) => { seek.value = t; out.textContent = `${clock(t)} / ${clock(plan.dur)}`; const i = sceneAt(t); if (i !== cur) { cur = i; sel = null; marks(); panel(); } if (end) playing(false); });
  const sceneAt = (t) => { const i = plan.scenes.findIndex((s) => t < s.start + s.dur); return i < 0 ? plan.scenes.length - 1 : i; };
  const playing = (on) => { const b = $('[data-do="play"]', root); b.innerHTML = on ? STOP : PLAY; b.setAttribute("aria-label", on ? "Stop" : "Play"); select(); };
  // At rest, show the scene once its entrance animations are done.
  const rest = () => { const P = plan?.scenes[cur]; return P ? P.start + Math.min(P.dur - 0.05, 1.6 + Math.max(0, ...P.scene.elements.filter((e) => e.type !== "text" || e.anim !== "type").map((e) => e.at || 0))) : 0; };

  function size() { const [w, h] = RATIOS[p.ratio], k = 1080 / Math.max(w, h); cv.width = w * k; cv.height = h * k; box.style.setProperty("--r", w / h); box.style.setProperty("--n", w / h); }
  function snap(key) { const now = Date.now(); if (key && key === lastKey && now - lastAt < 900) { lastAt = now; return; } lastKey = key || ""; lastAt = now; undo.push(JSON.stringify(p)); if (undo.length > 80) undo.shift(); redo.length = 0; }
  let saveT; const flush = () => { clearTimeout(saveT); p.updated = Date.now(); return put("projects", p).catch(() => toast("Not saved: this browser's storage is full.")); };
  function changed(quiet) { clearTimeout(saveT); saveT = setTimeout(flush, 400); rebuild(quiet ? 350 : 0); }
  const edit = (key, fn, quiet) => { snap(key); fn(); if (player.playing) { player.stop(); playing(false); } changed(quiet); };
  let buildT; const rebuild = (ms) => { clearTimeout(buildT); buildT = setTimeout(build, ms); };
  async function build() {
    const my = ++token; const slow = setTimeout(() => { busy.hidden = false; busy.textContent = "Preparing voice…"; }, 250);
    try { const n = await prepare(p, app.presenters()); if (my !== token || dead) return; plan = n; player.plan = n; busy.hidden = true; seek.max = n.dur; if (!player.playing) still(); thumbs(); }
    catch (e) { if (my === token && !dead) { busy.hidden = false; busy.textContent = e.message; } }
    finally { clearTimeout(slow); }
  }
  function still(t = rest()) { player.t = t; player.draw(); seek.value = t; out.textContent = `${clock(t)} / ${clock(plan.dur)}`; select(); }
  function thumbs() {
    const [w, h] = plan.size, H = 160, W = Math.round(H * w / h);
    strip.innerHTML = p.scenes.map((s, i) => `<button class="thumb" data-scene="${i}" aria-label="Scene ${i + 1}"><canvas width="${W}" height="${H}"></canvas><b>${i + 1}</b></button>`).join("") + '<button class="btn" data-do="add">Add scene</button><button class="btn" data-do="pics">Add from pictures</button>';
    $$(".thumb canvas", strip).forEach((c, i) => { const P = plan.scenes[i]; if (P) drawScene(c.getContext("2d"), P, W, H, Math.min(P.dur - 0.05, 1.6), { ...p, captions: false }); });
    marks();
  }
  function marks() { $$(".thumb", strip).forEach((b, i) => i === cur ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")); $(".thumb[aria-current]", strip)?.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  function rectOf(what) {
    const W = cv.width, H = cv.height; if (what === "avatar") return S().avatar.id ? avatarBox(S().avatar, W, H) : null;
    const e = S().elements.find((x) => x.id === what); return e && plan?.scenes[cur] ? elementBox(cv.getContext("2d"), plan.scenes[cur].elements.find((x) => x.id === what) || e, W, H, plan.scenes[cur].media[what]) : null;
  }
  function select() { const r = sel && !player.playing && rectOf(sel); selBox.hidden = !r; if (r) Object.assign(selBox.style, { left: `${r.x / cv.width * 100}%`, top: `${r.y / cv.height * 100}%`, width: `${r.w / cv.width * 100}%`, height: `${r.h / cv.height * 100}%` }); }
  function go(i) { player.stop(); playing(false); cur = Math.max(0, Math.min(p.scenes.length - 1, i)); sel = null; panel(); marks(); if (plan) still(); }

  /* ---- dragging on the stage ---- */
  const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  let drag;
  box.onpointerdown = (e) => {
    if (!plan || player.playing) return; const [x, y] = at(e), X = x * cv.width, Y = y * cv.height;
    if (e.target.tagName !== "I") {
      const hit = (r) => r && X >= r.x && X <= r.x + r.w && Y >= r.y && Y <= r.y + r.h;
      const order = [...S().elements.filter((q) => q.type !== "shape").reverse().map((q) => q.id), "avatar", ...S().elements.filter((q) => q.type === "shape").reverse().map((q) => q.id)];
      const n = order.find((k) => hit(rectOf(k))) || null; if (n !== sel) { sel = n; if (n) tab = n === "avatar" ? "presenter" : "design"; panel(); select(); }
    }
    if (!sel) return; const o = sel === "avatar" ? S().avatar : el(); drag = { x, y, o: { ...o }, size: e.target.tagName === "I", moved: false }; box.setPointerCapture(e.pointerId); e.preventDefault();
  };
  box.onpointermove = (e) => {
    if (!drag) return; const [x, y] = at(e), dx = x - drag.x, dy = y - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 0.004) return;
    if (!drag.moved) { snap(); drag.moved = true; } const o = sel === "avatar" ? S().avatar : el(), d = drag.o;
    if (!drag.size) { o.x = d.x + dx; o.y = d.y + dy; if (sel !== "avatar" && Math.abs(o.x + o.w / 2 - 0.5) < 0.012) o.x = 0.5 - o.w / 2; if (sel === "avatar" && Math.abs(o.x - 0.5) < 0.012) o.x = 0.5; }
    else if (sel === "avatar") o.scale = Math.max(0.1, Math.min(2.5, d.scale + dy)), o.y = d.y + (o.scale - d.scale); else { o.w = Math.max(0.04, d.w + dx); if (o.type === "shape") o.h = Math.max(0.02, d.h + dy); }
    const P = plan.scenes[cur]; if (sel !== "avatar") Object.assign(P.elements.find((q) => q.id === sel), { x: o.x, y: o.y, w: o.w, h: o.h }); player.draw(); select();
  };
  box.onpointerup = box.onpointercancel = () => { if (drag?.moved) changed(true); drag = null; };

  /* ---- side panel ---- */
  const swatches = (key, v, list = INKS) => `<div class="sw">${list.map((c) => `<button data-set="${key}" data-val="${c}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${c === v}"></button>`).join("")}<input type="color" data-in="${key}" value="${/^#\w{6}$/.test(v) ? v : "#26203F"}" aria-label="Any colour"></div>`;
  function voiceSelect(v) {
    const g = {}; for (const x of voices()) (g[x.kind === "builtin" ? LANGS[x.lang] : x.kind === "clone" ? "Your voices" : "Studio voices"] ||= []).push(x);
    const known = voices().some((x) => x.id === v); return `<select data-in="voice.id">${known ? "" : `<option value="${esc(v)}" selected>Studio voice (server is off)</option>`}${Object.entries(g).map(([k, a]) => `<optgroup label="${esc(k)}">${a.map((x) => `<option value="${esc(x.id)}"${x.id === v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  }
  function panel() {
    $$("[data-tab]", root).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab)); const s = S(), e = el(), a = s.avatar; nameIn.value = p.name;
    const keep = body.scrollTop;
    if (tab === "script") body.innerHTML = `<label class="field"><span>What the presenter says in scene ${cur + 1}</span><textarea class="script" data-in="script" placeholder="Type the words for this scene.">${esc(s.script)}</textarea></label>
      <div class="tools"><button class="btn tiny" data-do="split">Split into scenes</button><button class="btn tiny" data-do="var">Insert {{name}}</button></div>
      <label class="field"><span>Voice</span>${voiceSelect(s.voice.id)}</label>
      <label class="field"><span>Speed</span><input type="range" min="0.7" max="1.3" step="0.05" data-num="voice.rate" value="${s.voice.rate ?? 1}"></label>
      ${s.voice.id.startsWith("es:") ? `<label class="field"><span>Pitch</span><input type="range" min="-25" max="25" step="1" data-num="voice.pitch" value="${s.voice.pitch ?? 0}"></label>` : ""}
      <button class="btn tiny" data-do="voiceall">Use this voice in every scene</button>
      <h3>Your own audio</h3>${s.audio ? '<p class="small">This scene plays your recording. The script is still used for captions.</p><div class="tools"><button class="btn tiny" data-do="unaudio">Go back to the voice</button></div>' : '<div class="tools"><button class="btn tiny" data-do="rec">Record</button><button class="btn tiny" data-do="upaudio">Upload audio</button></div>'}
      <h3>Scene</h3><div class="tools"><button class="btn tiny" data-do="left">Move earlier</button><button class="btn tiny" data-do="right">Move later</button><button class="btn tiny" data-do="dup">Duplicate</button><button class="btn tiny" data-do="del">Delete scene</button></div>
      <label class="field"><span>Shortest length, in seconds</span><input type="number" min="1" max="120" step="0.5" data-num="minDur" value="${s.minDur}"></label>
      <label class="field"><span>How this scene arrives</span><select data-in="transition">${opts({ none: "Cut", fade: "Fade", slide: "Slide in", iris: "Circle open" }, s.transition)}</select></label>`;
    if (tab === "presenter") {
      body.innerHTML = `<div class="pick">${app.presenters().map((x) => `<button data-pres="${x.id}" aria-pressed="${a.id === x.id}"><canvas width="140" height="140"></canvas><span>${esc(x.name)}</span></button>`).join("")}<button data-pres="" aria-pressed="${!a.id}"><span>No presenter</span></button></div>
      ${a.id ? `<h3>Position</h3><div class="tools">${Object.entries(LAYOUTS).map(([k, l]) => `<button class="btn tiny" data-layout="${k}">${l.name}</button>`).join("")}</div><label class="field"><span>Size</span><input type="range" min="0.15" max="1.8" step="0.01" data-num="avatar.scale" value="${a.scale}"></label>${a.shape === "circle" ? `<div class="field"><span>Circle colour</span>${swatches("avatar.fill", a.fill || "#F9B548", ["#F9B548", "#F7D9E3", "#DCE9D8", "#D6D1E6", "#26203F"])}</div>` : ""}<button class="btn tiny" data-do="presall">Use in every scene</button>` : ""}
      <p class="small" style="margin-top:20px"><a href="#/presenters">Design or record a new presenter</a></p>`;
      $$("[data-pres] canvas", body).forEach((c, i) => portrait(c, app.presenters()[i]));
    }
    if (tab === "design") {
      const b = s.bg;
      body.innerHTML = `<div class="tools"><button class="btn tiny" data-do="text">Add text</button><button class="btn tiny" data-do="image">Add picture or video</button><button class="btn tiny" data-do="shape">Add shape</button><button class="btn tiny" data-do="icon">Add icon</button>${app.brand().logo ? '<button class="btn tiny" data-do="logo">Add logo</button>' : ""}</div>
      ${e ? `<h3>Selected ${e.type === "text" ? "text" : e.type === "shape" ? "shape" : e.type === "icon" ? "icon" : "picture"}</h3>
        ${e.type === "text" ? `<label class="field"><span>Text</span><textarea data-el="text" rows="3">${esc(e.text)}</textarea></label><label class="field"><span>Size</span><input type="range" min="2" max="24" step="0.25" data-eln="size" value="${e.size}"></label><div class="pair"><label><select data-el="align" aria-label="Alignment">${opts({ left: "Left", center: "Centre", right: "Right" }, e.align)}</select></label><label><select data-eln="weight" aria-label="Weight">${opts({ 400: "Regular", 600: "Medium", 800: "Heavy" }, e.weight)}</select></label></div><div class="field"><span>Text colour</span>${swatches("el.color", e.color, brandInks())}</div><label class="check"><input type="checkbox" data-elbox ${e.box ? "checked" : ""}>Solid panel behind the text</label>` : ""}
        ${e.type === "shape" ? `<div class="field"><span>Shape colour</span>${swatches("el.color", e.color, brandInks())}</div><label class="field"><span>Shape</span><select data-el="shape">${opts({ box: "Rectangle", circle: "Circle" }, e.shape)}</select></label>` : ""}
        ${e.type === "icon" ? `<div class="field"><span>Icon colour</span>${swatches("el.color", e.color, brandInks())}</div><label class="field"><span>Icon</span><select data-el="icon">${opts(Object.fromEntries(ICONS.map((k) => [k, k[0].toUpperCase() + k.slice(1)])), e.icon)}</select></label>` : ""}
        <div class="pair"><label class="field"><span>Entrance</span><select data-el="anim">${opts({ none: "None", rise: "Rise", pop: "Pop", ...(e.type === "text" ? { type: "Typed" } : {}) }, e.anim)}</select></label><label class="field"><span>Appears at, s</span><input type="number" min="0" step="0.1" data-eln="at" value="${e.at || 0}"></label></div>
        <div class="tools"><button class="btn tiny" data-do="front">Bring to front</button><button class="btn tiny" data-do="eldup">Duplicate</button><button class="btn tiny" data-do="eldel">Delete</button></div>` : s.elements.length ? '<p class="small muted">Select something on the stage to change it. Drag to move, pull the blue handle to resize.</p>' : ""}
      <h3>Background</h3><div class="pick three">${Object.entries(BACKDROPS).map(([k, n]) => `<button data-bg="${k}" aria-pressed="${b.type === "backdrop" && b.kind === k}"><canvas width="160" height="90"></canvas><span>${n}</span></button>`).join("")}</div>
      <div class="field" style="margin-top:12px"><span>Or a plain colour</span>${swatches("bg.color", b.type === "color" ? b.color : "", brandInks())}</div>
      <div class="tools"><button class="btn tiny" data-do="bgfile">Use a picture or video</button><button class="btn tiny" data-do="bgall">Use in every scene</button></div>`;
      import("./render.js").then((r) => $$("[data-bg] canvas", body).forEach((c) => r.backdrop(c.getContext("2d"), c.parentElement.dataset.bg, 160, 90)));
    }
    if (tab === "sound") body.innerHTML = `<h3>Captions</h3><label class="check"><input type="checkbox" data-pc="captions" ${p.captions ? "checked" : ""}>Show captions on the video</label><label class="field"><span>Caption style</span><select data-p="captionStyle">${opts({ word: "Panel, spoken word lit", box: "Panel", outline: "Outlined" }, p.captionStyle)}</select></label>
      <h3>Music</h3><label class="field"><span>Track</span><select data-p="music.kind">${opts({ ...MUSIC, ...(p.music.asset ? { asset: "Your track" } : {}) }, p.music.kind)}</select></label><label class="field"><span>Music volume</span><input type="range" min="0" max="0.8" step="0.01" data-pn="music.volume" value="${p.music.volume}"></label><div class="tools"><button class="btn tiny" data-do="song">Upload a track</button></div>`;
    body.scrollTop = keep;
  }
  const brandInks = () => [...new Set([...(app.brand().colors || []), ...INKS])];
  const setPath = (o, path, v) => { const k = path.split("."), l = k.pop(); k.reduce((a, b) => a[b], o)[l] = v; };

  body.addEventListener("input", (ev) => {
    const t = ev.target, d = t.dataset, num = t.type === "range" || t.type === "number" ? +t.value : t.value; if (t.type === "number" && (t.value === "" || !Number.isFinite(num) || num < 0)) return;
    if (d.in?.startsWith("el.") || (d.in === "bg.color")) return colour(d.in, t.value);
    if (d.in) { edit("s" + d.in + cur, () => setPath(S(), d.in, t.value), true); if (d.in === "voice.id") panel(); }
    else if (d.num) edit("n" + d.num + cur, () => { const o = S().avatar.scale; setPath(S(), d.num, num); if (d.num === "minDur") S().minDur = Math.min(120, Math.max(1, num)); if (d.num === "avatar.scale" && S().avatar.y > 1) S().avatar.y += num - o; }, true);
    else if (d.el) edit("e" + d.el + sel, () => { el()[d.el] = t.value; }, d.el === "text");
    else if (d.eln) edit("e" + d.eln + sel, () => { el()[d.eln] = num || +t.value; }, true);
    else if ("elbox" in d) edit("", () => { el().box = t.checked ? (el().color === "#FFFFFF" ? "#26203F" : "#FFFFFF") : null; });
    else if (d.pc) edit("", () => { p[d.pc] = t.checked; });
    else if (d.p) edit("", () => setPath(p, d.p, t.value));
    else if (d.pn) edit("p" + d.pn, () => setPath(p, d.pn, num), true);
  });
  function colour(key, v) { edit("c" + key, () => { if (key === "el.color") el().color = v; else if (key === "bg.color") S().bg = { type: "color", color: v }; else setPath(S(), key, v); }, true); }
  const addEl = (e) => { edit("", () => S().elements.push(e)); sel = e.id; tab = "design"; panel(); };
  const media = async (accept = "image/*,video/*") => { const f = await pickFile(accept); if (!f) return null; const a = await addAsset(f, f.type.startsWith("video") ? "video" : "image"); await loadAsset(a.id).catch((e) => { throw new Error(e.message || "That file could not be opened."); }); return a; };
  const logoEl = (b) => ({ id: uid(), type: "image", asset: b.logo, x: 0.82, y: 0.05, w: 0.13, anim: "none", at: 0 });

  const does = {
    undo() { if (undo.length) { redo.push(JSON.stringify(p)); p = JSON.parse(undo.pop()); after(); } }, redo() { if (redo.length) { undo.push(JSON.stringify(p)); p = JSON.parse(redo.pop()); after(); } },
    async play() { if (player.playing) { player.stop(); playing(false); still(player.t); return; } if (!plan) return; const from = +seek.value >= plan.dur - 0.1 ? 0 : Math.abs(+seek.value - rest()) < 0.02 ? plan.scenes[cur].start : +seek.value; await player.play(plan, from); playing(true); },
    add() { edit("", () => { const s = JSON.parse(JSON.stringify(S())); p.scenes.splice(cur + 1, 0, { ...s, id: uid(), script: "", audio: null, elements: [], transition: "fade" }); cur++; }); sel = null; tab = "script"; panel(); $(".script", body)?.focus(); },
    async pics() { const fs = await pickFile("image/*", true); if (!fs.length) return; const as = []; for (const f of fs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) as.push(await addAsset(f, "image")); edit("", () => { p.scenes.splice(cur + 1, 0, ...as.map((a) => newScene({ layout: "bubble", ratio: p.ratio, presenter: S().avatar.id || "p-lasya", voice: { ...S().voice }, bg: { type: "asset", asset: a.id }, minDur: 4, transition: "fade" }))); cur++; }); panel(); toast(`Added ${as.length} scene${as.length > 1 ? "s" : ""}. Write a script for each.`); },
    dup() { edit("", () => { p.scenes.splice(cur + 1, 0, { ...JSON.parse(JSON.stringify(S())), id: uid() }); cur++; }); panel(); },
    del() { if (p.scenes.length < 2) return toast("A video needs at least one scene."); edit("", () => { p.scenes.splice(cur, 1); cur = Math.min(cur, p.scenes.length - 1); }); sel = null; panel(); toast("Scene deleted. Undo brings it back."); },
    left() { if (cur) { edit("", () => { const [s] = p.scenes.splice(cur, 1); p.scenes.splice(--cur, 0, s); }); panel(); } }, right() { if (cur < p.scenes.length - 1) { edit("", () => { const [s] = p.scenes.splice(cur, 1); p.scenes.splice(++cur, 0, s); }); panel(); } },
    async split() { const { splitScript } = await import("./templates.js"); const parts = splitScript(S().script); if (parts.length < 2) return toast("Put each scene's words in its own paragraph first."); edit("", () => p.scenes.splice(cur, 1, ...parts.map((x, i) => ({ ...JSON.parse(JSON.stringify(S())), id: uid(), script: x, elements: i ? [] : S().elements })))); panel(); },
    var() { const t = $(".script", body); t.setRangeText("{{name}}", t.selectionStart, t.selectionEnd, "end"); t.dispatchEvent(new Event("input", { bubbles: true })); t.focus(); },
    voiceall() { edit("", () => p.scenes.forEach((s) => (s.voice = { ...S().voice }))); toast("Every scene now uses this voice."); }, presall() { edit("", () => p.scenes.forEach((s) => (s.avatar.id = S().avatar.id))); toast("Every scene now has this presenter."); }, bgall() { edit("", () => p.scenes.forEach((s) => (s.bg = { ...S().bg }))); toast("Every scene now has this background."); },
    async rec() { const b = await record({ video: false }); if (b) { const a = await addAsset(b, "audio", "Recording"); edit("", () => (S().audio = a.id)); panel(); } },
    async upaudio() { const f = await pickFile("audio/*"); if (f) { const a = await addAsset(f, "audio"); edit("", () => (S().audio = a.id)); panel(); } }, unaudio() { edit("", () => (S().audio = null)); panel(); },
    text() { addEl(text("New text", { x: 0.1, y: 0.4, w: 0.4, size: 8, at: 0 })); }, shape() { addEl({ id: uid(), type: "shape", shape: "box", x: 0.3, y: 0.35, w: 0.3, h: 0.25, color: "#F2A71B", anim: "none", at: 0 }); },
    icon() { addEl({ id: uid(), type: "icon", icon: "star", x: 0.1, y: 0.4, w: 0.15, color: "#B81D37", anim: "pop", at: 0 }); },
    async image() { const a = await media(); if (a) addEl({ id: uid(), type: "image", asset: a.id, x: 0.1, y: 0.2, w: 0.4, anim: "none", at: 0 }); }, logo() { addEl(logoEl(app.brand())); },
    async bgfile() { const a = await media(); if (a) { edit("", () => (S().bg = { type: "asset", asset: a.id })); panel(); } }, async song() { const f = await pickFile("audio/*"); if (f) { const a = await addAsset(f, "audio"); edit("", () => Object.assign(p.music, { kind: "asset", asset: a.id })); panel(); } },
    front() { edit("", () => { const e = el(); S().elements = [...S().elements.filter((x) => x !== e), e]; }); }, eldup() { addEl({ ...JSON.parse(JSON.stringify(el())), id: uid(), x: el().x + 0.03, y: el().y + 0.04 }); }, eldel() { edit("", () => (S().elements = S().elements.filter((x) => x.id !== sel))); sel = null; select(); panel(); },
    export: () => exporter(),
  };
  function after() { cur = Math.min(cur, p.scenes.length - 1); if (!el() && sel !== "avatar") sel = null; lastKey = ""; size(); $("#ratio", root).value = p.ratio; panel(); changed(); }
  root.onclick = async (ev) => {
    const b = ev.target.closest("button"); if (!b) return; const d = b.dataset;
    try {
      if (d.do) await does[d.do]?.(); else if (d.tab) { tab = d.tab; panel(); } else if (d.scene) go(+d.scene); else if (d.set) { colour(d.set, d.val); panel(); }
      else if ("pres" in d) { edit("", () => { S().avatar.id = d.pres || null; const x = app.presenters().find((q) => q.id === d.pres); if (x?.voice) S().voice = { ...S().voice, id: x.voice }; else if (x?.tone && S().voice.id.startsWith("es:")) { const v = voiceById(S().voice.id); if (v.tone !== x.tone) S().voice.id = voices().find((q) => q.kind === "builtin" && q.lang === v.lang && q.tone === x.tone).id; } }); panel(); }
      else if (d.layout) { edit("", () => { const l = newScene({ layout: d.layout, ratio: p.ratio }).avatar; Object.assign(S().avatar, l, { id: S().avatar.id }); }); panel(); } else if (d.bg) { edit("", () => (S().bg = { type: "backdrop", kind: d.bg })); panel(); }
    } catch (e) { toast(e.message); }
  };
  nameIn.oninput = () => edit("name", () => (p.name = nameIn.value || "Untitled video"), true);
  $("#ratio", root).onchange = (e) => { edit("", () => (p.ratio = e.target.value)); size(); };
  seek.oninput = () => { if (!plan) return; player.stop(); playing(false); const i = sceneAt(+seek.value); if (i !== cur) { cur = i; sel = null; marks(); panel(); } still(+seek.value); };
  const keys = (e) => { if (document.querySelector("dialog[open]")) return; const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? does.redo() : does.undo(); } else if (!typing && e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); does.play(); } else if (!typing && sel && sel !== "avatar" && (e.key === "Delete" || e.key === "Backspace")) does.eldel(); else if (!typing && sel && e.key.startsWith("Arrow") && e.target.getAttribute("role") !== "tab") { e.preventDefault(); const o = sel === "avatar" ? S().avatar : el(); edit("nudge", () => { o.x += (e.key === "ArrowRight") * 0.01 - (e.key === "ArrowLeft") * 0.01; o.y += (e.key === "ArrowDown") * 0.01 - (e.key === "ArrowUp") * 0.01; }); } };
  addEventListener("keydown", keys);

  const exporter = () => { player.stop(); playing(false); exportDialog(p, app, { flush, done: () => still() }); };
  size(); panel(); await build();
  return () => { dead = true; player.stop(); removeEventListener("keydown", keys); root.onclick = null; clearTimeout(buildT); flush(); };
}

/* ---- export, shared by the editor and the agent ---- */
export function exportDialog(p, app, { flush, done }) {
    const vars = findVars(p), file = (s) => s.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 70) || "video";
    const d = dialog(`<h2>Export video</h2><div id="set"><label class="field"><span>Quality</span><select id="q"><option value="1080">1080p, sharpest</option><option value="720" selected>720p, quicker</option></select></label>
      ${vars.length ? `<label class="field"><span>This video has blanks: ${vars.map((v) => esc(`{{${v}}}`)).join(", ")}. Paste one row per person to make a video for each.</span><textarea id="csv" rows="5" placeholder="${esc(vars.join(",") + "\nAsha" + ",Rao Motors".repeat(vars.length - 1))}"></textarea></label>` : ""}
      <p class="small muted">Keep this tab open while the video is made.</p></div><div id="run" hidden><p id="msg" role="status"></p><progress max="1" value="0"></progress></div><div id="res"></div><p class="err" id="er" role="alert"></p>
      <div class="foot"><button class="btn" id="srt">Download captions</button><button class="btn" id="bk">Save project file</button><button class="btn" data-close id="cl">Close</button><button class="btn main" id="goo">Make MP4</button></div>`);
    const ac = new AbortController(); d.addEventListener("close", () => ac.abort()); const q = (s) => $(s, d);
    q("#srt").onclick = async () => { try { save(new Blob([toSrt(await prepare(p, app.presenters()))], { type: "text/plain" }), file(p.name) + ".srt"); } catch (e) { q("#er").textContent = e.message; } };
    q("#bk").onclick = async () => { await flush(); app.backup(p); };
    q("#goo").onclick = async () => {
      q("#er").textContent = ""; let rows = [null];
      if (vars.length) { const r = parseCsv(q("#csv").value); const miss = vars.filter((v) => !r.length || !(v in r[0])); if (miss.length) { q("#er").textContent = `The first row needs these column names: ${vars.join(", ")}.`; return; } rows = r; }
      q("#set").hidden = true; q("#run").hidden = false; q("#goo").hidden = true; q("#res").innerHTML = "";
      try {
        await flush();
        for (const [i, v] of rows.entries()) {
          const pre = rows.length > 1 ? `Video ${i + 1} of ${rows.length}: ` : ""; q("#msg").textContent = pre + "preparing voices"; const pl = await prepare(p, app.presenters(), { vars: v });
          const r = await exportMp4(pl, { height: +q("#q").value, signal: ac.signal, onProgress: (x) => { q("progress").value = x; q("#msg").textContent = `${pre}${Math.round(x * 100)}% drawn`; } });
          const nm = `${file(p.name)}${v ? " - " + file(Object.values(v)[0] || String(i + 1)) : ""}.mp4`, url = URL.createObjectURL(r.blob);
          q("#res").insertAdjacentHTML("beforeend", `${i ? "" : `<video class="out" controls src="${url}"></video>`}<p style="margin-top:10px"><a class="btn${i ? "" : " main"}" href="${url}" download="${esc(nm)}">Download ${esc(nm)}</a> <span class="small muted">${(r.blob.size / 1e6).toFixed(1)} MB</span></p>`);
          if ((r.codec !== "avc" || r.audio !== "aac") && !i) q("#res").insertAdjacentHTML("beforeend", '<p class="small">This browser can only make a newer kind of MP4, which some phones, WhatsApp and older players may refuse or play without sound. Chrome or Edge on Windows or Mac makes the widely accepted kind.</p>');
        }
        q("#run").hidden = true;
      } catch (e) { if (e.name !== "AbortError") { q("#er").textContent = e.message; q("#set").hidden = false; q("#run").hidden = true; q("#goo").hidden = false; } }
      done?.();
    };
}

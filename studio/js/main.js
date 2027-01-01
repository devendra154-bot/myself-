import { $, $$, esc, opts, toast, dialog, confirmBox, pickFile, portrait, preview, record, PLAY } from "./ui.js";
import { all, get, put, del, kvGet, kvPut, uid, addAsset, loadAsset } from "./store.js";
import { PRESENTERS, BASE, SKINS, HAIRS, CLOTHS, HAIR_STYLES, OUTFITS, drawPuppet } from "./puppet.js";
import { scriptLang, connect, refreshCloud, server, voices, LANGS, defaultVoice, synth, envelope, actx } from "./voice.js";
import { prepare, drawScene, mouthAt, RATIOS, backdrop } from "./render.js";
import { TEMPLATES, fromScript, newProject, newScene } from "./templates.js";
import { editor } from "./editor.js";
import { REAL, castImage } from "./cast.js";
import { drawFace, smoothEnv } from "./face.js";
import { agentPage, inbox } from "./agent-page.js";
import { setCast } from "./agent.js";
import { save } from "./export.js";

const page = $("#page"); let mine = [], brand = {}, leave = null, turn = 0;
const app = { presenters: () => [...mine, ...REAL, ...PRESENTERS], brand: () => brand, backup };
const NAV = { "": "Home", presenters: "Presenters", voices: "Voices", templates: "Templates", translate: "Translate", brand: "Brand" };
const ago = (t) => { const d = (Date.now() - t) / 1000; return d < 90 ? "just now" : d < 5400 ? `${Math.round(d / 60)} min ago` : d < 129600 ? `${Math.round(d / 3600)} h ago` : new Date(t).toLocaleDateString(); };
const openProject = async (p) => { const b = brand; if (b.logo && b.auto) p.scenes.forEach((s) => s.elements.push({ id: uid(), type: "image", asset: b.logo, x: 0.84, y: 0.05, w: 0.11, anim: "none", at: 0 })); await put("projects", p); location.hash = `#/edit/${p.id}`; };

async function thumb(cv, p) {
  const [w, h] = RATIOS[p.ratio], s = { ...p.scenes[0], script: "", audio: null, minDur: 2 }; cv.width = 480; cv.height = 270;
  const H = 270, W = H * w / h, c = cv.getContext("2d"); c.translate((480 - W) / 2, 0);
  try { const pl = await prepare({ ...p, music: null, scenes: [s] }, app.presenters()); pl.scenes[0].scene = s; drawScene(c, pl.scenes[0], W, H, 1.6, { captions: false }); } catch {}
}
async function home() {
  const list = (await all("projects")).sort((a, b) => b.updated - a.updated);
  const CAST = [...REAL, ...PRESENTERS]; let who = REAL[0], face = null, mode = "describe"; const meet = () => { face = null; if (who.kind === "real") castImage(who).then((m) => (face = m.el)).catch((e) => toast(e.message)); }; meet();
  page.innerHTML = `<div class="stage"><div class="ask"><h1>Say what you need. Watch it performed.</h1><div class="box"><div class="modes" role="radiogroup" aria-label="How to start"><button role="radio" data-mode="describe" aria-checked="true">Describe a video</button><button role="radio" data-mode="script" aria-checked="false">I have a script</button></div><textarea id="say" aria-label="Your video"></textarea>
    <div class="row"><select id="who" aria-label="Presenter">${opts(Object.fromEntries(CAST.map((p) => [p.id, p.name])), who.id)}</select><select id="lang" aria-label="Voice language">${opts(LANGS, "en")}</select><select id="secs" aria-label="Length">${opts({ 20: "20 sec", 40: "40 sec", 60: "1 min", 90: "90 sec" }, "40")}</select><select id="shape" aria-label="Video shape">${opts({ "": "Any shape", "16:9": "Wide", "9:16": "Tall", "1:1": "Square" }, "")}</select><button class="btn" id="hear">Hear it</button><button class="btn main push" id="make"></button></div></div><p class="small writer" id="wr" hidden></p></div><canvas id="live" width="900" height="900" aria-label="Presenter preview" role="img"></canvas></div>
  <div class="wrap"><section><div class="head"><h2>Your videos</h2><div class="row"><button class="btn" id="blank">Start blank</button><button class="btn" id="imp">Open project file</button></div></div>
    ${list.length ? `<div class="cards">${list.map((p) => `<div class="card"><button class="pic" data-open="${p.id}" aria-label="Edit ${esc(p.name)}"><canvas></canvas></button><h3>${esc(p.name)}</h3><p class="small muted">${p.scenes.length} scene${p.scenes.length > 1 ? "s" : ""}, edited ${ago(p.updated)}</p><div class="row"><button class="btn tiny" data-copy="${p.id}">Duplicate</button><button class="btn tiny" data-del="${p.id}">Delete</button></div></div>`).join("")}</div>` : '<div class="empty"><h3>Nothing here yet</h3><p>Paste a script above, or begin with a template. Videos are saved in this browser.</p><a class="btn" href="#/templates">Browse templates</a></div>'}</section></div>`;
  $$(".card canvas", page).forEach((c, i) => thumb(c, list[i]));
  const cv = $("#live"), c = cv.getContext("2d"), t0 = performance.now(); let P = null, started = 0, src = null, raf;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = () => { c.clearRect(0, 0, 900, 900); const t = still && !P ? 1 : (performance.now() - t0) / 1000; const m = P ? mouthAt(P, actx().currentTime - started) : {}; if (who.kind === "real") { if (face) drawFace(c, face, who.face, 450, 900, 900, { t, ...m, phase: who.phase }); } else drawPuppet(c, who.look, 450, 900, 880, { t, ...m }); raf = requestAnimationFrame(frame); }; frame();
  const quiet = () => { if (src) { src.onended = null; src.stop(); src = P = null; $("#hear").textContent = "Hear it"; } };
  $("#who").onchange = (e) => { quiet(); who = CAST.find((p) => p.id === e.target.value); meet(); };
  const setMode = async (m) => { mode = m; $$("[data-mode]", page).forEach((b) => b.setAttribute("aria-checked", b.dataset.mode === m)); const d = m === "describe"; $("#say").placeholder = d ? "A 40-second explainer about our new water-level alarm for farmers, friendly tone. It rings your phone before the tank runs dry." : "Paste your script. Each paragraph becomes a scene."; $("#secs").hidden = !d; $("#lang").hidden = $("#hear").hidden = d; $("#make").textContent = d ? "Plan my video" : "Make video"; const w = await kvGet("writer"); if (!$("#wr")) return; $("#wr").hidden = !d || !w; $("#wr").innerHTML = w ? `Using the ${w === "smart" ? "smart" : "quick"} writer. <button id="sw">Change</button>` : ""; };
  setMode(mode);
  $("#say").oninput = (e) => { const L = scriptLang(e.target.value, $("#lang").value); if (L) $("#lang").value = L; };
  $("#hear").onclick = async () => {
    if (src) return quiet(); const lang = $("#lang").value; const text = $("#say").value.trim() || (await import("./voice.js")).SAMPLES[lang];
    try { const a = actx(); await a.resume(); const b = await synth(text.slice(0, 600), { id: defaultVoice(lang, who.tone) }); if (!cv.isConnected) return; P = { env: who.kind === "real" ? smoothEnv(envelope(b)) : envelope(b), lead: 0, words: [] }; src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.onended = () => { src = P = null; $("#hear").textContent = "Hear it"; }; started = a.currentTime; src.start(); $("#hear").textContent = "Stop"; } catch (e) { toast(e.message); }
  };
  $("#make").onclick = () => { const s = $("#say").value.trim(); if (!s) { $("#say").focus(); return toast(mode === "describe" ? "Describe the video first." : "Write or paste a script first."); } if (mode === "describe") { const id = uid(); inbox.set(id, { text: s, opt: { presenter: who.id, seconds: +$("#secs").value, ratio: $("#shape").value } }); location.hash = `#/agent/${id}`; return; } openProject(fromScript(s, { ratio: $("#shape").value || "16:9", presenter: who.id, lang: $("#lang").value })); };
  $("#blank").onclick = () => openProject(newProject({ scenes: [newScene({ bg: { type: "backdrop", kind: "lamp" } })] })); $("#imp").onclick = restore;
  page.onclick = async (e) => { const d = e.target.closest("button")?.dataset || {}; if (d.mode) setMode(d.mode); if (e.target.id === "sw") { await kvPut("writer", null); setMode(mode); toast("You'll choose a writer when you plan the next video."); } if (d.open) location.hash = `#/${list.find((p) => p.id === d.open)?.agent ? "agent" : "edit"}/${d.open}`; if (d.copy) { const p = await get("projects", d.copy); await put("projects", { ...p, id: uid(), name: p.name + " copy", updated: Date.now() }); route(); } if (d.del) { const p = await get("projects", d.del); if (await confirmBox(`Delete “${p.name}”?`, "It will be removed from this browser for good.", "Delete video")) { await del("projects", d.del); route(); } } };
  return () => { quiet(); cancelAnimationFrame(raf); };
}

async function presenters() {
  page.innerHTML = `<div class="wrap"><div class="head"><div><h1>Presenters</h1><p>Use one of the cast, design your own, or put yourself on stage.</p></div><div class="row"><button class="btn main" id="new">Design a presenter</button><button class="btn" id="cam">Record yourself</button><button class="btn" id="up">Upload photo or video</button></div></div>
    ${mine.length ? '<section><h2>Yours</h2><div class="cards cast" id="m"></div></section>' : ""}<section><h2>Realistic cast</h2><p class="muted" style="margin:-8px 0 14px">These people don't exist. They were made for this studio, so anyone may use them.</p><div class="cards cast" id="r"></div></section><section><h2>Drawn cast</h2><div class="cards cast" id="b"></div></section></div>`;
  const card = (p) => `<div class="card"><button class="pic" data-use="${p.id}" aria-label="Make a video with ${esc(p.name)}"><canvas width="360" height="360"></canvas></button><h3>${esc(p.name)}</h3><p class="small muted">${esc(p.role || { photo: "Photo", footage: "Your footage", drawn: "Your design" }[p.kind])}</p><div class="row">${p.kind === "drawn" ? `<button class="btn tiny" data-edit="${p.id}">${p.builtin ? "Customise" : "Edit"}</button>` : ""}${p.builtin ? "" : `<button class="btn tiny" data-del="${p.id}">Delete</button>`}</div></div>`;
  for (const [s, l] of [["#m", mine], ["#r", REAL], ["#b", PRESENTERS]]) if ($(s)) { $(s).innerHTML = l.map(card).join(""); $$(s + " canvas").forEach((c, i) => portrait(c, l[i])); }
  const own = async (blob, kind, name) => { const a = await addAsset(blob, kind, name); await loadAsset(a.id); const p = { id: uid(), name: name.replace(/\.\w+$/, "").slice(0, 40), kind: kind === "video" ? "footage" : "photo", asset: a.id }; await put("presenters", p); mine.unshift(p); route(); toast(kind === "video" ? "Added. In a video, this presenter speaks with the footage's own sound." : "Added. The frame glows with the voice; the photo itself is not altered."); };
  $("#new").onclick = () => designer({ ...PRESENTERS[2], name: "My presenter" });
  $("#cam").onclick = async () => { const b = await record({ video: true }); if (b) own(b, "video", "Me").catch((e) => toast(e.message)); };
  $("#up").onclick = async () => { const f = await pickFile("image/*,video/*"); if (!f) return; const d = dialog('<h2>Do you have permission?</h2><p>Only add someone else if they agreed to appear in your videos.</p><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn main" id="ok">It\'s me, or they agreed</button></div>'); $("#ok", d).onclick = () => { d.close(); own(f, f.type.startsWith("video") ? "video" : "image", f.name).catch((e) => toast(e.message || "That file could not be opened.")); }; };
  page.onclick = async (e) => { const d = e.target.closest("button")?.dataset || {}; const p = app.presenters().find((x) => x.id === (d.use || d.edit || d.del)); if (!p) return; if (d.use) openProject(newProject({ name: `${p.name} video`, scenes: [newScene({ presenter: p.id, layout: p.kind === "drawn" ? "right" : "centre", bg: { type: "backdrop", kind: "lamp" } })] })); if (d.edit) designer(p); if (d.del && await confirmBox(`Delete ${p.name}?`, "Videos that use this presenter will show an empty stage.", "Delete presenter")) { await del("presenters", p.id); mine = mine.filter((x) => x !== p); route(); } };
}
function designer(from) {
  const look = { ...BASE, ...from.look }; let tone = from.tone;
  const d = dialog(`<h2>Design a presenter</h2><div class="design"><canvas width="600" height="660"></canvas><div><label class="field"><span>Name</span><input type="text" id="n" maxlength="40" value="${esc(from.name)}"></label><div id="c"></div></div></div><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn main" id="s">Save presenter</button></div>`, "wide");
  const sw = (k, l, n) => `<div class="field"><span>${n}</span><div class="sw">${l.map((x) => `<button data-k="${k}" data-v="${x}" style="background:${x}" aria-label="${n} ${x}" aria-pressed="${look[k] === x}"></button>`).join("")}</div></div>`;
  const draw = () => { $("#c", d).innerHTML = `${sw("skin", SKINS, "Skin")}${sw("hair", HAIRS, "Hair colour")}<div class="pair"><label><span class="small">Hair</span><select data-s="style">${opts(HAIR_STYLES, look.style)}</select></label><label><span class="small">Clothes</span><select data-s="outfit">${opts(OUTFITS, look.outfit)}</select></label><label><span class="small">Beard</span><select data-s="beard">${opts({ none: "None", moustache: "Moustache", short: "Stubble", full: "Full" }, look.beard)}</select></label><label><span class="small">Voice</span><select id="tone">${opts({ f: "Higher", m: "Lower" }, tone)}</select></label></div>${sw("cloth", CLOTHS, "Clothes colour")}${sw("trim", CLOTHS, "Trim colour")}${[["glasses", "Glasses"], ["earrings", "Earrings"], ["bindi", "Bindi"]].map(([k, n]) => `<label class="check"><input type="checkbox" data-c="${k}" ${look[k] ? "checked" : ""}>${n}</label>`).join("")}`; paint(); };
  const paint = () => { const c = $("canvas", d).getContext("2d"); backdrop(c, "sunrise", 600, 660); drawPuppet(c, look, 300, 680, 660, { t: 1 }); };
  d.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { look[b.dataset.k] = b.dataset.v; draw(); $(`[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`, d).focus(); } });
  d.addEventListener("input", (e) => { const t = e.target; if (t.dataset.s) look[t.dataset.s] = t.value; else if (t.dataset.c) look[t.dataset.c] = t.checked; else if (t.id === "tone") tone = t.value; paint(); });
  $("#s", d).onclick = async () => { const p = { id: from.builtin ? uid() : from.id, name: $("#n", d).value.trim() || "My presenter", kind: "drawn", look, tone }; await put("presenters", p); mine = [p, ...mine.filter((x) => x.id !== p.id)]; d.close(); route(); }; draw();
}

function voicesPage() {
  const el = server?.elevenlabs; let lang = "en";
  page.innerHTML = `<div class="wrap"><div class="head"><div><h1>Voices</h1><p>${el ? "Studio voices sound human and use your ElevenLabs credits. Built-in voices are free and sound more robotic." : "Built-in voices are free, work offline and sound a little robotic. For human-sounding voices and voice cloning, run the studio server with an ElevenLabs key; the README shows how."}</p></div>${el ? '<button class="btn main" id="clone">Clone a voice</button>' : ""}</div>${server?.error ? `<p class="err">${esc(server.error)}</p>` : ""}
    ${el ? '<section><h2>Studio voices</h2><div class="voices" id="st"></div></section>' : ""}<section><div class="head"><h2>Built-in voices</h2><label class="row"><span>Language</span><select id="l" style="width:auto">${opts(LANGS, lang)}</select></label></div><div class="voices" id="bu"></div></section></div>`;
  const row = (v) => `<div class="voice"><button class="round" data-v="${esc(v.id)}" aria-label="Play ${esc(v.name)}">${PLAY}</button><div><h3>${esc(v.name)}</h3><p class="small muted">${esc(v.kind === "clone" ? "Your voice" : v.desc || `${LANGS[v.lang] || ""}, ${v.tone === "f" ? "higher" : "lower"}`)}</p></div></div>`;
  const fill = () => { $("#bu").innerHTML = voices().filter((v) => v.lang === lang).map(row).join(""); if (el) $("#st").innerHTML = voices().filter((v) => v.kind !== "builtin").sort((a) => (a.kind === "clone" ? -1 : 1)).map(row).join(""); }; fill();
  $("#l").onchange = (e) => { lang = e.target.value; fill(); };
  page.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) preview(b, voices().find((v) => v.id === b.dataset.v)); };
  if (el) $("#clone").onclick = () => {
    const d = dialog('<h2>Clone a voice</h2><p class="muted">Use one to two minutes of clear speech with no music behind it.</p><label class="field" style="margin-top:14px"><span>Name</span><input type="text" id="n" maxlength="60" value="My voice"></label><div class="row"><button class="btn" id="r">Record</button><button class="btn" id="u">Upload audio</button><span id="f" class="small"></span></div><label class="check" style="margin-top:16px"><input type="checkbox" id="c">This is my voice, or I have the speaker\'s permission.</label><p class="err" id="e" role="alert"></p><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn main" id="g">Clone voice</button></div>'); let file; const q = (s) => $(s, d);
    q("#r").onclick = async () => { const b = await record({ video: false }); if (b) { file = new File([b], "sample.webm", { type: b.type }); q("#f").textContent = "Recording ready"; } }; q("#u").onclick = async () => { const f = await pickFile("audio/*"); if (f) { file = f; q("#f").textContent = f.name; } };
    q("#g").onclick = async () => { if (!file) return (q("#e").textContent = "Record or upload a sample first."); if (!q("#c").checked) return (q("#e").textContent = "Confirm you have permission to use this voice."); q("#g").disabled = true; q("#e").textContent = ""; try { const f = new FormData(); f.append("name", q("#n").value); f.append("consent", "yes"); f.append("files", file); const r = await fetch("api/clone", { method: "POST", body: f }), j = await r.json(); if (!r.ok) throw new Error(j.error); await refreshCloud(); d.close(); route(); toast("Voice cloned. Find it under Studio voices."); } catch (e) { q("#e").textContent = e.message; q("#g").disabled = false; } };
  };
}
function templates() {
  const made = TEMPLATES.map((t) => ({ ...t, p: t.make() }));
  page.innerHTML = `<div class="wrap"><div class="head"><div><h1>Templates</h1><p>Each one opens as a full video. Change the words and it's yours.</p></div></div><div class="cards">${made.map((t, i) => `<div class="card"><button class="pic" data-i="${i}" aria-label="Use ${esc(t.name)}"><canvas></canvas></button><h3>${esc(t.name)}</h3><p class="small muted">${esc(t.use)}, ${t.p.scenes.length} scenes, ${t.ratio}</p></div>`).join("")}</div></div>`;
  $$(".card canvas", page).forEach((c, i) => thumb(c, made[i].p)); page.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) openProject(made[b.dataset.i].make()); };
}
async function fill(job, boxes, lines, from, to, st) {
  const o = { sourceLanguage: from, targetLanguage: to };
  if (await Translator.availability(o) === "unavailable") throw new Error("unavailable");
  st.textContent = "Getting the translator ready. The first time can take a minute; you can also type the lines yourself.";
  const tr = await Translator.create(o);
  for (const [i, l] of lines.entries()) {
    if (fill.job !== job || !boxes[i].isConnected) return;
    if (!boxes[i].value) { const t = await tr.translate(l.t); if (!boxes[i].value) boxes[i].value = t; }
  }
  st.textContent = "Check each line, then make the video.";
}
async function translate() {
  const list = (await all("projects")).sort((a, b) => b.updated - a.updated), auto = "Translator" in self, el = server?.elevenlabs;
  page.innerHTML = `<div class="wrap"><div class="head"><div><h1>Translate</h1><p>Make a second version of a video for people who speak another language.</p></div></div>
  <section class="panel"><h2>One of your videos</h2>${list.length ? `<div class="pair"><label><span class="small">Video</span><select id="p">${opts(Object.fromEntries(list.map((p) => [p.id, p.name])))}</select></label><label><span class="small">Written in</span><select id="from">${opts(LANGS, "en")}</select></label><label><span class="small">Translate to</span><select id="to">${opts(LANGS, "te")}</select></label></div><button class="btn main" id="go">${auto ? "Translate script" : "Write the translation"}</button><p class="small muted" style="margin-top:10px">${auto ? "Your browser translates on this device. You can correct every line before the new video is made." : "This browser has no built-in translator, so you'll type or paste each line. Desktop Chrome can fill them in for you."}</p><p id="st" role="status"></p><div id="rows"></div>` : '<p>Make a video first, then come back to translate it.</p>'}</section>
  <section class="panel"><h2>A finished video file</h2>${el ? `<p>Upload a video and get it back with the same speakers talking in another language. This uses ElevenLabs credits, charged by length.</p><div class="pair" style="margin-top:14px"><label><span class="small">Translate to</span><select id="dl">${opts(LANGS, "hi")}</select></label></div><label class="check"><input type="checkbox" id="dc">I have the right to translate this video and the speakers' voices.</label><button class="btn main" id="db">Choose video</button><p id="ds" role="status"></p>` : '<p>Dubbing keeps the original speaker\'s voice. It needs the studio server and an ElevenLabs key; the README shows how.</p>'}</section></div>`;
  let alive = true;
  if (list.length) $("#go").onclick = async () => {
    const src = list.find((p) => p.id === $("#p").value), from = $("#from").value, to = $("#to").value, st = $("#st"); if (from === to) return toast("Choose two different languages.");
    const lines = src.scenes.flatMap((s, i) => [...(s.script.trim() ? [{ k: [i, "script"], t: s.script }] : []), ...s.elements.filter((e) => e.type === "text").map((e) => ({ k: [i, e.id], t: e.text }))]);
    $("#rows").innerHTML = lines.map((l, i) => `<div class="pair"><p class="small">${l.k[1] === "script" ? `Scene ${l.k[0] + 1}, spoken` : `Scene ${l.k[0] + 1}, on screen`}<br><span class="muted">${esc(l.t)}</span></p><textarea rows="3" aria-label="Translation ${i + 1}"></textarea></div>`).join("") + `<button class="btn main" id="mk">Make ${LANGS[to]} video</button>`;
    $("#mk").onclick = async () => { const v = $$("#rows textarea").map((t) => t.value.trim()); if (v.some((x) => !x)) return toast("Fill in every line first."); const n = JSON.parse(JSON.stringify(src)); Object.assign(n, { id: uid(), name: `${src.name} (${LANGS[to]})`, updated: Date.now() }); lines.forEach((l, i) => { const s = n.scenes[l.k[0]]; if (l.k[1] === "script") s.script = v[i]; else s.elements.find((e) => e.id === l.k[1]).text = v[i]; }); n.scenes.forEach((s) => { s.audio = null; if (s.voice.id.startsWith("es:")) s.voice.id = defaultVoice(to, app.presenters().find((p) => p.id === s.avatar.id)?.tone || "f"); }); await put("projects", n); location.hash = `#/edit/${n.id}`; };
    // Lines are editable at once; the browser's translator fills in the ones still empty.
    const job = (fill.job = {}); st.textContent = "";
    if (auto) fill(job, $$("#rows textarea"), lines, from, to, st).catch(() => { if (fill.job === job) st.textContent = `This browser can't translate ${LANGS[from]} to ${LANGS[to]}. Type the lines below.`; });
  };
  if (el) $("#db").onclick = async () => {
    const st = $("#ds"), b = $("#db"); if (!$("#dc").checked) return toast("Confirm you have the right to translate this video."); const f = await pickFile("video/*,audio/*"); if (!f) return; b.disabled = true; const to = $("#dl").value;
    try { st.textContent = `Uploading ${f.name}`; const fd = new FormData(); fd.append("target_lang", to); fd.append("source_lang", "auto"); fd.append("file", f); let r = await fetch("api/dub", { method: "POST", body: fd }), j = await r.json(); if (!r.ok) throw new Error(j.error); const id = j.id;
      for (;;) { st.textContent = "Translating. This usually takes a few minutes; keep this page open."; await new Promise((k) => setTimeout(k, 6000)); if (!alive) return; r = await fetch(`api/dub/${id}`); j = await r.json(); if (!r.ok || j.status === "failed") throw new Error(j.error || "The translation failed."); if (j.status === "dubbed") break; }
      r = await fetch(`api/dub/${id}/${to}`); if (!r.ok) throw new Error("The finished video did not download. Try again."); const blob = await r.blob(), u = URL.createObjectURL(blob); st.innerHTML = `<video class="out" controls src="${u}"></video><a class="btn main" style="margin-top:10px" href="${u}" download="${esc(f.name.replace(/\.\w+$/, ""))} ${to}.${blob.type.includes("audio") ? "mp3" : "mp4"}">Download translated file</a>`;
    } catch (e) { st.textContent = e.message; } b.disabled = false;
  };
  return () => { alive = false; fill.job = null; };
}
async function brandPage() {
  const c = brand.colors || [], logo = brand.logo && (await loadAsset(brand.logo).catch(() => null));
  page.innerHTML = `<div class="wrap"><div class="head"><div><h1>Brand</h1><p>Your colours appear first in every colour picker, and your logo is one tap away in the editor.</p></div></div><section class="panel"><h2>Logo</h2>${logo ? `<p><img src="${logo.url}" alt="Your logo" style="max-width:220px;max-height:120px"></p>` : ""}<div class="row" style="margin:12px 0"><button class="btn" id="lg">${logo ? "Replace logo" : "Upload logo"}</button>${logo ? '<button class="btn" id="lx">Remove logo</button>' : ""}</div><label class="check"><input type="checkbox" id="au" ${brand.auto ? "checked" : ""}>Put the logo on every new video</label><h2 style="margin:20px 0 10px">Colours</h2><div class="row">${[0, 1, 2, 3].map((i) => `<input type="color" data-i="${i}" value="${c[i] || "#D6D1E6"}" aria-label="Brand colour ${i + 1}">`).join("")}</div></section></div>`;
  const keep = () => kvPut("brand", brand); $("#lg").onclick = async () => { const f = await pickFile("image/*"); if (!f) return; try { const a = await addAsset(f, "image"); await loadAsset(a.id); brand.logo = a.id; await keep(); route(); } catch { toast("That picture could not be opened."); } }; if (logo) $("#lx").onclick = async () => { delete brand.logo; await keep(); route(); };
  $("#au").onchange = (e) => { brand.auto = e.target.checked; keep(); }; $$("[data-i]", page).forEach((x) => (x.onchange = () => { brand.colors = $$("[data-i]", page).map((q) => q.value).filter((v) => v.toLowerCase() !== "#d6d1e6"); keep(); toast("Colours saved."); }));
}

/* ---- project files: a whole video with its media, to move between devices ---- */
const b64 = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
async function backup(p) {
  const pres = mine.filter((x) => p.scenes.some((s) => s.avatar.id === x.id)), ids = new Set([p.music.asset, ...pres.map((x) => x.asset), ...p.scenes.flatMap((s) => [s.audio, s.bg.asset, ...s.elements.map((e) => e.asset)])].filter(Boolean)), assets = [];
  for (const id of ids) { const a = await get("assets", id); if (a) assets.push({ ...a, blob: await b64(a.blob) }); } save(new Blob([JSON.stringify({ bommalata: 1, project: p, presenters: pres, assets })], { type: "application/json" }), `${p.name.replace(/[\\/:*?"<>|]+/g, "") || "video"}.bommalata.json`);
}
async function restore() {
  const f = await pickFile(".json,application/json"); if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d.bommalata || !Array.isArray(d.project?.scenes) || !d.project.scenes.length || !RATIOS[d.project.ratio]) throw 0; for (const a of d.assets) { if (!String(a.blob).startsWith("data:")) throw 0; await put("assets", { ...a, blob: await (await fetch(a.blob)).blob() }); } for (const x of d.presenters) { await put("presenters", x); mine = [x, ...mine.filter((q) => q.id !== x.id)]; } const p = { ...d.project, id: uid(), updated: Date.now() }; await put("projects", p); location.hash = `#/edit/${p.id}`; } catch { toast("That isn't a Bommalata project file."); }
}

const ROUTES = { "": home, presenters, voices: voicesPage, templates, translate, brand: brandPage };
async function route() {
  const my = ++turn, [, name = "", arg] = location.hash.split("/"); leave?.(); leave = null; page.onclick = null; page.oninput = null;
  $("#nav").innerHTML = `<a class="brand" href="#/">Bommalata</a>${Object.entries(NAV).map(([k, v]) => `<a class="item" href="#/${k}"${k === name ? ' aria-current="page"' : ""}>${v}</a>`).join("")}<p class="status">${server?.elevenlabs ? "Studio voices are on." : "Free mode: everything runs in this browser."}</p>`;
  const out = name === "edit" ? await editor(page, arg, app) : name === "agent" ? await agentPage(page, arg, app) : await (ROUTES[name] || home)(); if (my !== turn) out?.(); else { leave = out || null; if (name !== "edit") scrollTo(0, 0); }
}
addEventListener("hashchange", route);
[mine, brand] = await Promise.all([all("presenters"), kvGet("brand")]); brand ||= {}; setCast(app.presenters()); await connect(); route();

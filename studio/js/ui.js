import { drawPuppet } from "./puppet.js";
import { backdrop, drawAvatar } from "./render.js";
import { loadAsset } from "./store.js";
import { castImage } from "./cast.js";
import { drawFace } from "./face.js";
import { actx, synth, SAMPLES } from "./voice.js";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}"${k === String(sel) ? " selected" : ""}>${esc(v)}</option>`).join("");
export const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>';
export function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove("on"), 4200); }
export function dialog(html, cls = "") {
  const d = document.createElement("dialog"); d.className = cls; d.innerHTML = html; document.body.append(d);
  d.addEventListener("close", () => d.remove()); d.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) d.close(); });
  d.showModal(); return d;
}
export function confirmBox(title, body, yes) {
  return new Promise((ok) => { const d = dialog(`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="foot"><button class="btn" data-close>Keep it</button><button class="btn main" id="y">${esc(yes)}</button></div>`); let r = false; $("#y", d).onclick = () => { r = true; d.close(); }; d.addEventListener("close", () => ok(r)); });
}
export const pickFile = (accept, multiple = false) => new Promise((ok) => { const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = multiple; i.onchange = () => ok(multiple ? [...i.files] : i.files[0]); i.oncancel = () => ok(multiple ? [] : null); i.click(); });
export async function portrait(cv, p, bg = "lamp") {
  const c = cv.getContext("2d"), W = cv.width, H = cv.height;
  if (p.kind === "drawn") { backdrop(c, bg === "lamp" ? "sunrise" : bg, W, H); drawPuppet(c, p.look, W / 2, H * 1.06, H * 1.02, { t: 1 }); }
  else if (p.kind === "real") { const m = await castImage(p).catch(() => null); backdrop(c, "studio", W, H); if (m) drawFace(c, m.el, p.face, W / 2, H * 1.02, H, { t: 0.4 }); }
  else { const m = await loadAsset(p.asset).catch(() => null); if (m) { if (m.kind === "video") { m.el.currentTime = 0.1; await new Promise((r) => { m.el.addEventListener("seeked", r, { once: true }); setTimeout(r, 800); }); } drawAvatar(c, { kind: "footage" }, m, { x: 0.5, y: 1, scale: H / H, shape: "cut" }, W, H, { open: 0 }); } }
}
let src, srcBtn;
export async function preview(btn, v, text) {
  const was = srcBtn === btn; 
  if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } if (srcBtn) srcBtn.innerHTML = PLAY; srcBtn = null; if (was) return;
  srcBtn = btn; btn.innerHTML = STOP;
  try {
    const a = actx(); await a.resume(); let b;
    if (!text && v.preview) { const r = await fetch(`api/preview?voice=${encodeURIComponent(v.id.slice(3))}`); if (!r.ok) throw new Error("The sample did not load. Try again."); b = await a.decodeAudioData(await r.arrayBuffer()); }
    else b = await synth(text || SAMPLES[v.lang] || SAMPLES.en, { id: v.id });
    if (srcBtn !== btn) return;
    src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.onended = () => { btn.innerHTML = PLAY; srcBtn = src = null; }; src.start();
  } catch (e) { btn.innerHTML = PLAY; srcBtn = null; toast(e.message); }
}
// Records from the camera and/or microphone; resolves to a Blob or null.
export function record({ video }) {
  return new Promise((ok) => {
    const d = dialog(`<h2>${video ? "Record yourself" : "Record your voice"}</h2>${video ? '<video class="out" muted playsinline autoplay></video>' : '<p class="muted">Press record, speak, then press stop.</p>'}<p id="st" role="status" class="small"></p><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn main" id="r" disabled>Record</button></div>`);
    let stream, rec, out = null, k; const st = $("#st", d), b = $("#r", d); st.textContent = "Waiting for permission…";
    navigator.mediaDevices?.getUserMedia({ audio: true, video: video ? { width: 1280, height: 720 } : false }).then((s) => {
      if (!d.isConnected) return s.getTracks().forEach((t) => t.stop());
      stream = s; if (video) $("video", d).srcObject = s; b.disabled = false; st.textContent = "Ready.";
    }).catch(() => (st.textContent = `The browser did not allow the ${video ? "camera" : "microphone"}. Allow it in the address bar and try again.`));
    if (!navigator.mediaDevices) st.textContent = "Recording needs https or localhost.";
    b.onclick = () => {
      if (rec) return rec.stop();
      const parts = []; rec = new MediaRecorder(stream); rec.ondataavailable = (e) => parts.push(e.data); rec.onstop = () => { out = new Blob(parts, { type: rec.mimeType }); d.close(); }; rec.start();
      const t0 = Date.now(); b.textContent = "Stop"; k = setInterval(() => (st.textContent = `Recording, ${Math.round((Date.now() - t0) / 1000)} s`), 250);
    };
    d.addEventListener("close", () => { clearInterval(k); stream?.getTracks().forEach((t) => t.stop()); ok(out); });
  });
}

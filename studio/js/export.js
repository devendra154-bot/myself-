import { Muxer, ArrayBufferTarget } from "../vendor/mp4-muxer/mp4-muxer.mjs";
import { drawAt, schedule, videosAt } from "./render.js";

async function pickVideo(w, h, fps, bitrate) {
  for (const [codec, mux] of [["avc1.640028", "avc"], ["avc1.4d0028", "avc"], ["avc1.42e028", "avc"], ["vp09.00.40.08", "vp9"], ["av01.0.08M.08", "av1"]]) {
    const cfg = { codec, width: w, height: h, framerate: fps, bitrate, ...(mux === "avc" ? { avc: { format: "avc" } } : {}) };
    if ((await VideoEncoder.isConfigSupported(cfg).catch(() => ({}))).supported) return { cfg, mux };
  }
  throw new Error("This browser has no video encoder. Use a current version of Chrome or Edge.");
}
async function pickAudio(sampleRate) {
  for (const [codec, mux] of [["mp4a.40.2", "aac"], ["opus", "opus"]]) {
    const cfg = { codec, sampleRate, numberOfChannels: 2, bitrate: 160000 };
    if ((await AudioEncoder.isConfigSupported(cfg).catch(() => ({}))).supported) return { cfg, mux };
  }
  throw new Error("This browser has no audio encoder. Use a current version of Chrome or Edge.");
}
const seek = (el, t) => new Promise((ok) => { if (Math.abs(el.currentTime - t) < 0.005) return ok(); const done = () => { clearTimeout(k); el.removeEventListener("seeked", done); ok(); }; const k = setTimeout(done, 1500); el.addEventListener("seeked", done); el.currentTime = t; });

export async function exportMp4(plan, { height = 1080, fps = 30, onProgress, signal } = {}) {
  if (!("VideoEncoder" in window) || !("AudioEncoder" in window)) throw new Error("MP4 export needs a current version of Chrome or Edge, opened over https or localhost.");
  const [fw, fh] = plan.size, k = height / Math.min(fw, fh), W = Math.round((fw * k) / 2) * 2, H = Math.round((fh * k) / 2) * 2;
  const v = await pickVideo(W, H, fps, height >= 1080 ? 7e6 : 4e6), a = await pickAudio(48000);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: "in-memory", video: { codec: v.mux, audio: a.mux, width: W, height: H, frameRate: fps }, audio: { codec: a.mux, numberOfChannels: 2, sampleRate: 48000 } });
  let fail; const error = (e) => (fail ||= e);
  const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error }); ve.configure(v.cfg);
  const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error }); ae.configure(a.cfg);
  try {
    const off = new OfflineAudioContext(2, Math.ceil(plan.dur * 48000), 48000); schedule(off, plan, 0, 0);
    const mix = await off.startRendering(), N = 4800;
    for (let i = 0; i < mix.length; i += N) { const n = Math.min(N, mix.length - i), d = new Float32Array(n * 2); d.set(mix.getChannelData(0).subarray(i, i + n)); d.set(mix.getChannelData(1).subarray(i, i + n), n); const ad = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data: d }); ae.encode(ad); ad.close(); }
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    const total = Math.ceil(plan.dur * fps);
    for (let f = 0; f < total; f++) {
      if (signal?.aborted) throw new DOMException("Export cancelled", "AbortError");
      if (fail) throw fail;
      const t = f / fps; for (const m of videosAt(plan, t)) await seek(m.el, m.at);
      drawAt(c, plan, W, H, t);
      const fr = new VideoFrame(cv, { timestamp: Math.round((f / fps) * 1e6), duration: Math.round(1e6 / fps) }); ve.encode(fr, { keyFrame: f % (fps * 2) === 0 }); fr.close();
      if (ve.encodeQueueSize > 8 || f % 6 === 0) { onProgress?.(f / total); await new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = r; ch.port2.postMessage(0); }); while (ve.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4)); }
    }
    await ve.flush(); await ae.flush(); if (fail) throw fail;
    muxer.finalize(); onProgress?.(1);
    return { blob: new Blob([muxer.target.buffer], { type: "video/mp4" }), codec: v.mux, width: W, height: H };
  } finally { for (const e of [ve, ae]) if (e.state !== "closed") e.close(); }
}
const stamp = (t) => { const ms = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
export const toSrt = (plan) => plan.scenes.flatMap((P) => P.caps.map((g) => [P.start + g.start, P.start + g.end, g.words.map((w) => w.text).join(" ")])).map(([a, b, x], i) => `${i + 1}\n${stamp(a)} --> ${stamp(b)}\n${x}\n`).join("\n");
export function parseCsv(text) {
  const rows = [[]]; let cell = "", q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; } else if (ch === '"') q = true; else if (ch === "," || ch === "\t") { rows.at(-1).push(cell.trim()); cell = ""; } else if (ch === "\n") { rows.at(-1).push(cell.trim()); cell = ""; rows.push([]); } else if (ch !== "\r") cell += ch; }
  rows.at(-1).push(cell.trim());
  const [head, ...body] = rows.filter((r) => r.some(Boolean)); return body.map((r) => Object.fromEntries((head || []).map((h, i) => [h, r[i] ?? ""])));
}
export function save(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

import { loadAsset, kvGet, kvPut } from "./store.js";
export const LANGS = { en: "English", te: "Telugu", hi: "Hindi", ta: "Tamil", kn: "Kannada", ml: "Malayalam", mr: "Marathi", bn: "Bengali", gu: "Gujarati", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", id: "Indonesian" };
export const SAMPLES = {
  en: "Hello! I can read any script you give me.", te: "నమస్కారం! మీ స్క్రిప్ట్ ఏదైనా నేను చదువుతాను.", hi: "नमस्ते! मैं आपकी कोई भी स्क्रिप्ट पढ़ सकता हूँ।", ta: "வணக்கம்! உங்கள் கதையை நான் சொல்கிறேன்.",
  kn: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಕಥೆಯನ್ನು ನಾನು ಹೇಳುತ್ತೇನೆ.", ml: "നമസ്കാരം! നിങ്ങളുടെ കഥ ഞാൻ പറയാം.", mr: "नमस्कार! तुमची गोष्ट मी सांगतो.", bn: "নমস্কার! আপনার গল্প আমি বলব।", gu: "નમસ્તે! તમારી વાર્તા હું કહીશ.",
  es: "¡Hola! Puedo leer cualquier guion.", fr: "Bonjour ! Je peux lire votre texte.", de: "Hallo! Ich lese jedes Skript vor.", pt: "Olá! Posso ler qualquer roteiro.", id: "Halo! Saya bisa membaca naskah Anda.",
};
// Which language an Indian-script text is in; null for Latin text.
export function scriptLang(s, hint) {
  const m = s.match(/[\u0900-\u0DFF]/); if (!m) return null;
  const l = [[0x900, "hi"], [0x980, "bn"], [0xA80, "gu"], [0xB80, "ta"], [0xC00, "te"], [0xC80, "kn"], [0xD00, "ml"]].filter(([a]) => m[0].charCodeAt(0) >= a).pop()[1];
  return l === "hi" && hint === "mr" ? "mr" : l;
}
const ES = { en: "en-us", id: "id" };
const TIMBRES = [["f2", "Mridula", "f", 52], ["f4", "Tara", "f", 44], ["m3", "Kiran", "m", 42], ["m7", "Raghav", "m", 30]];
export const BUILTIN = Object.keys(LANGS).flatMap((l) => TIMBRES.map(([v, name, tone, pitch]) => ({ id: `es:${l}:${v}`, name, lang: l, tone, pitch, kind: "builtin", code: `${ES[l] || l}+${v}` })));

export let server = null;      // {elevenlabs: bool} when the studio is opened through server/server.js
let cloud = [];
export async function connect() {
  try {
    const r = await fetch("api/status");
    if (r.ok && r.headers.get("content-type")?.includes("json")) server = await r.json();
  } catch { server = null; }
  if (server?.elevenlabs) await refreshCloud();
}
export async function refreshCloud() {
  const r = await fetch("api/voices"); const d = await r.json();
  if (r.ok) cloud = d.voices.map((v) => ({ id: `el:${v.id}`, name: v.name, lang: "*", tone: v.gender === "female" ? "f" : "m", kind: v.cloned ? "clone" : "studio", desc: v.desc, preview: v.preview }));
  else server.error = d.error;
}
export const voices = () => [...cloud, ...BUILTIN];
export const voiceById = (id) => voices().find((v) => v.id === id) || (id?.startsWith("el:") ? { id, name: "Studio voice", lang: "*", kind: "studio" } : BUILTIN[0]);
export const defaultVoice = (lang = "en", tone = "f") => BUILTIN.find((v) => v.lang === lang && v.tone === tone)?.id || BUILTIN[0].id;

let worker, seq = 0; const waiting = new Map();
function speakLocal(msg) {
  if (!worker) {
    worker = new Worker(new URL("./espeak-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => { const p = waiting.get(data.id); waiting.delete(data.id); data.error ? p.no(new Error(data.error)) : p.ok(data.wav); };
    worker.onerror = () => { for (const p of waiting.values()) p.no(new Error("The built-in voice engine could not start in this browser.")); waiting.clear(); worker = null; };
  }
  return new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); worker.postMessage({ ...msg, id }); });
}

export const actx = () => (actx.c ||= new AudioContext());
const made = new Map();
export function synth(text, voice) {
  text = text.trim();
  const key = JSON.stringify([text, voice.id, voice.rate ?? 1, voice.pitch ?? 0]);
  if (!made.has(key)) made.set(key, (async () => {
    let buf, chars = null;
    const v = voiceById(voice.id);
    if (voice.id.startsWith("el:")) {
      const saved = await kvGet("tts:" + key).catch(() => null); // never pay twice for the same line
      if (saved) { const a = await actx().decodeAudioData(await saved.blob.arrayBuffer()); a.chars = saved.chars; return a; }
      if (!server?.elevenlabs) throw new Error("This scene uses a studio voice. Start the studio server, or pick a built-in voice.");
      const r = await fetch("api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, voice: voice.id.slice(3), speed: voice.rate ?? 1 }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "The voice service did not answer.");
      const j = await r.json(); chars = j.chars; buf = Uint8Array.from(atob(j.audio), (c) => c.charCodeAt(0)).buffer;
      kvPut("tts:" + key, { blob: new Blob([buf]), chars }).catch(() => {});
    } else buf = await speakLocal({ text, voice: v.code, speed: 158 * (voice.rate ?? 1), pitch: Math.max(0, Math.min(99, v.pitch + (voice.pitch ?? 0))) });
    const out = await actx().decodeAudioData(buf); out.chars = chars; return out;
  })().catch((e) => { made.delete(key); throw e; }));
  return made.get(key);
}
const decoded = new Map();
export function assetAudio(id) {
  if (!decoded.has(id)) decoded.set(id, (async () => {
    const a = await loadAsset(id); if (!a) return null;
    try { return await actx().decodeAudioData(await a.blob.arrayBuffer()); } catch { return null; }
  })());
  return decoded.get(id);
}
// Loudness per 1/60 s: this is what moves the presenters' mouths.
export function envelope(buf) {
  const d = buf.getChannelData(0), n = Math.round(buf.sampleRate / 60), out = new Float32Array(Math.ceil(d.length / n));
  let peak = 0.001;
  for (let i = 0; i < out.length; i++) { let s = 0; const e = Math.min(d.length, (i + 1) * n); for (let j = i * n; j < e; j++) s += d[j] * d[j]; out[i] = Math.sqrt(s / n); if (out[i] > peak) peak = out[i]; }
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, (out[i] / peak) * 1.35);
  return out;
}
// Soft generated background music, so there is nothing to license.
export const MUSIC = { none: "No music", lamp: "Lamplight (calm)", street: "Street parade (bright)", river: "River (slow)" };
const songs = new Map();
export function music(kind) {
  if (!songs.has(kind)) songs.set(kind, (async () => {
    const S = { lamp: { bpm: 84, root: 220, seq: [0, 4, 7, 11, 7, 4, 2, 7], ch: [0, -3, -7, -5] }, street: { bpm: 126, root: 262, seq: [0, 7, 4, 7, 9, 7, 4, 2], ch: [0, 5, -3, 7] }, river: { bpm: 60, root: 196, seq: [0, 7, 12, 7], ch: [0, -4, 3, -2] } }[kind];
    const beat = 60 / S.bpm, len = beat * 16, c = new OfflineAudioContext(2, Math.round(len * 44100), 44100);
    const note = (f, at, dur, type, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(0.04, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0008, Math.min(len, at + dur)); o.connect(g).connect(c.destination); o.start(at); o.stop(Math.min(len, at + dur)); };
    const hz = (s) => S.root * 2 ** (s / 12);
    for (let b = 0; b < 4; b++) {
      const r = S.ch[b];
      for (const s of [0, 7, 16]) note(hz(r + s) / 2, b * beat * 4, beat * 4, "sine", 0.1);
      const step = (beat * 4) / S.seq.length;
      S.seq.forEach((s, i) => note(hz(r + s), b * beat * 4 + i * step, step * 1.8, "triangle", 0.09));
      if (kind === "street") for (let i = 0; i < 8; i++) note(i % 2 ? 190 : 92, b * beat * 4 + (i * beat) / 2, 0.12, "sine", 0.22);
    }
    return c.startRendering();
  })());
  return songs.get(kind);
}

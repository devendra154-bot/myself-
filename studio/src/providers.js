// Speech providers. Sarvam (Bulbul / Saaras / Mayura) is best for Indian languages;
// ElevenLabs adds voice cloning and its own voice library.
import { config } from "./config.js";

export const LANGUAGES = [
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "en", name: "English", native: "English" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "od", name: "Odia", native: "ଓଡ଼ିଆ" },
];
const LANG_CODES = new Set(LANGUAGES.map((l) => l.code));
export const isLanguage = (c) => LANG_CODES.has(c);

// bulbul:v3 voices; each speaks every language above.
const SARVAM_VOICES = {
  female: ["priya", "kavya", "ritu", "neha", "pooja", "simran", "ishita", "shreya", "roopa", "tanya", "shruti", "suhani", "kavitha", "rupali"],
  male: ["shubh", "rahul", "aditya", "rohan", "amit", "dev", "ratan", "varun", "manan", "sumit", "kabir", "aayan", "ashutosh", "advait", "anand", "tarun", "sunny", "mani", "gokul", "vijay", "mohit", "rehan", "soham"],
};
const SARVAM_IDS = new Set([...SARVAM_VOICES.female, ...SARVAM_VOICES.male]);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export class ProviderError extends Error {
  constructor(message, status = 502) { super(message); this.status = status; }
}

/** Turn a provider's error reply into a short message a visitor can act on. */
async function fail(res, who) {
  let detail = "";
  try {
    const body = await res.json();
    detail = body?.error?.message || body?.detail?.message || (typeof body?.detail === "string" ? body.detail : "") || body?.message || "";
  } catch { /* not JSON */ }
  if (res.status === 401 || res.status === 403) detail ||= "API key was refused";
  if (res.status === 402 || /quota|credit/i.test(detail)) return new ProviderError(`${who}: no credits left on this account. ${detail}`.trim(), 402);
  if (res.status === 429) return new ProviderError(`${who} is busy (rate limit). Try again in a minute.`, 429);
  return new ProviderError(`${who} error ${res.status}${detail ? `: ${detail}` : ""}`, res.status >= 500 ? 502 : 400);
}

const sarvamHeaders = (json = true) => ({ "api-subscription-key": config.sarvam.apiKey, ...(json ? { "content-type": "application/json" } : {}) });
const elHeaders = (json = true) => ({ "xi-api-key": config.elevenlabs.apiKey, ...(json ? { "content-type": "application/json" } : {}) });

// ---------- Voices ----------
export async function listVoices(provider) {
  if (provider === "sarvam") {
    return [
      ...SARVAM_VOICES.female.map((id) => ({ id, name: cap(id), gender: "female", provider })),
      ...SARVAM_VOICES.male.map((id) => ({ id, name: cap(id), gender: "male", provider })),
    ];
  }
  const res = await fetch(`${config.elevenlabs.baseUrl}/v1/voices`, { headers: elHeaders(false) });
  if (!res.ok) throw await fail(res, "ElevenLabs");
  const data = await res.json();
  return (data.voices || []).map((v) => ({
    id: v.voice_id,
    name: v.name,
    gender: v.labels?.gender || "",
    cloned: v.category === "cloned",
    preview: v.preview_url || "",
    provider,
  }));
}

// ---------- Text to speech: returns { audio: Buffer, mime } ----------
export async function speak({ provider, text, language, voice, speed = 1 }) {
  const pace = Math.min(2, Math.max(0.5, Number(speed) || 1));
  if (provider === "sarvam") {
    const body = {
      text,
      target_language_code: `${language}-IN`,
      model: config.sarvam.ttsModel,
      speaker: SARVAM_IDS.has(voice) ? voice : "priya",
      pace,
      speech_sample_rate: 24000,
    };
    const res = await fetch(`${config.sarvam.baseUrl}/text-to-speech`, { method: "POST", headers: sarvamHeaders(), body: JSON.stringify(body) });
    if (!res.ok) throw await fail(res, "Sarvam");
    const data = await res.json();
    const parts = (data.audios || []).map((b64) => Buffer.from(b64, "base64"));
    if (!parts.length) throw new ProviderError("Sarvam returned no audio");
    return { audio: joinWavs(parts), mime: "audio/wav" };
  }
  if (!voice) throw new ProviderError("Pick a voice first", 400);
  const body = {
    text,
    model_id: config.elevenlabs.ttsModel,
    voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: Math.min(1.2, Math.max(0.7, pace)) },
  };
  if (language && config.elevenlabs.ttsModel !== "eleven_multilingual_v2") body.language_code = language;
  const res = await fetch(`${config.elevenlabs.baseUrl}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: "POST", headers: elHeaders(), body: JSON.stringify(body),
  });
  if (!res.ok) throw await fail(res, "ElevenLabs");
  return { audio: Buffer.from(await res.arrayBuffer()), mime: "audio/mpeg" };
}

/** Sarvam splits long text into several WAV files; join them into one. */
export function joinWavs(parts) {
  if (parts.length === 1) return parts[0];
  const pcm = parts.map((p) => p.subarray(dataOffset(p)));
  const header = Buffer.from(parts[0].subarray(0, dataOffset(parts[0])));
  const total = pcm.reduce((n, p) => n + p.length, 0);
  header.writeUInt32LE(header.length - 8 + total, 4);
  header.writeUInt32LE(total, header.length - 4);
  return Buffer.concat([header, ...pcm]);
}
function dataOffset(wav) {
  let i = 12;
  while (i + 8 <= wav.length) {
    const id = wav.toString("ascii", i, i + 4), size = wav.readUInt32LE(i + 4);
    if (id === "data") return i + 8;
    i += 8 + size + (size % 2);
  }
  return 44;
}

// ---------- Speech to text ----------
export async function transcribe({ provider, file, language }) {
  const form = new FormData();
  form.append("file", new Blob([file.buffer], { type: file.mimetype || "audio/webm" }), file.originalname || "audio.webm");
  if (provider === "sarvam") {
    form.append("model", config.sarvam.sttModel);
    if (config.sarvam.sttModel.startsWith("saaras:v4") && config.sarvam.sttMode) form.append("mode", config.sarvam.sttMode);
    form.append("language_code", language ? `${language}-IN` : "unknown");
    const res = await fetch(`${config.sarvam.baseUrl}/speech-to-text`, { method: "POST", headers: sarvamHeaders(false), body: form });
    if (!res.ok) throw await fail(res, "Sarvam");
    const data = await res.json();
    return { text: (data.transcript || "").trim(), language: (data.language_code || "").split("-")[0] };
  }
  form.append("model_id", config.elevenlabs.sttModel);
  if (language) form.append("language_code", language);
  const res = await fetch(`${config.elevenlabs.baseUrl}/v1/speech-to-text`, { method: "POST", headers: elHeaders(false), body: form });
  if (!res.ok) throw await fail(res, "ElevenLabs");
  const data = await res.json();
  return { text: (data.text || "").trim(), language: data.language_code || "" };
}

// ---------- Voice cloning (ElevenLabs instant voice clone) ----------
export async function cloneVoice({ name, description, files }) {
  const form = new FormData();
  form.append("name", name);
  if (description) form.append("description", description);
  form.append("remove_background_noise", "true");
  for (const f of files) form.append("files", new Blob([f.buffer], { type: f.mimetype || "audio/mpeg" }), f.originalname || "sample.mp3");
  const res = await fetch(`${config.elevenlabs.baseUrl}/v1/voices/add`, { method: "POST", headers: elHeaders(false), body: form });
  if (!res.ok) throw await fail(res, "ElevenLabs");
  const data = await res.json();
  return { id: data.voice_id, name };
}

// ---------- Translate (Sarvam Mayura) ----------
export async function translate({ text, target }) {
  const body = {
    input: text,
    source_language_code: "auto",
    target_language_code: `${target}-IN`,
    model: config.sarvam.translateModel,
  };
  const res = await fetch(`${config.sarvam.baseUrl}/translate`, { method: "POST", headers: sarvamHeaders(), body: JSON.stringify(body) });
  if (!res.ok) throw await fail(res, "Sarvam");
  const data = await res.json();
  return { text: data.translated_text || "", source: (data.source_language_code || "").split("-")[0] };
}

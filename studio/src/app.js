import express from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { timingSafeEqual } from "node:crypto";
import { config, providersOn } from "./config.js";
import { LANGUAGES, isLanguage, listVoices, speak, transcribe, cloneVoice, translate, ProviderError } from "./providers.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const MAX_TTS_CHARS = 2500;
export const MAX_TRANSLATE_CHARS = 1000;

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));
  app.use(express.static(path.join(here, "..", "public"), { extensions: ["html"] }));

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 10 } });

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/info", (_req, res) => {
    res.json({ providers: providersOn(), languages: LANGUAGES, needsCode: Boolean(config.accessCode), maxChars: MAX_TTS_CHARS });
  });

  // Everything below spends API credits: check the access code and the hourly limit.
  app.use("/api", guard());

  app.get("/api/voices", wrap(async (req, res) => {
    const provider = pickProvider(req.query.provider);
    res.json({ voices: await listVoices(provider) });
  }));

  app.post("/api/tts", wrap(async (req, res) => {
    const { text = "", language = "te", voice = "", speed = 1 } = req.body || {};
    const provider = pickProvider(req.body?.provider);
    const clean = String(text).trim();
    if (!clean) throw new ProviderError("Type some text first", 400);
    if (clean.length > MAX_TTS_CHARS) throw new ProviderError(`Text is too long (max ${MAX_TTS_CHARS} characters)`, 400);
    if (!isLanguage(language)) throw new ProviderError("Unknown language", 400);
    const { audio, mime } = await speak({ provider, text: clean, language, voice: String(voice), speed });
    res.set({ "content-type": mime, "cache-control": "no-store" }).send(audio);
  }));

  app.post("/api/stt", upload.single("audio"), wrap(async (req, res) => {
    if (!req.file) throw new ProviderError("Upload or record some audio first", 400);
    const provider = pickProvider(req.body?.provider);
    const language = isLanguage(req.body?.language) ? req.body.language : "";
    res.json(await transcribe({ provider, file: req.file, language }));
  }));

  app.post("/api/clone", upload.array("samples", 10), wrap(async (req, res) => {
    pickProvider("elevenlabs");
    const name = String(req.body?.name || "").trim().slice(0, 60);
    if (!name) throw new ProviderError("Give the voice a name", 400);
    if (req.body?.consent !== "yes") throw new ProviderError("Confirm that this is your own voice or you have the speaker's permission", 400);
    const files = (req.files || []).filter((f) => /^audio\/|^video\//.test(f.mimetype));
    if (!files.length) throw new ProviderError("Add at least one audio sample (1–2 minutes of clear speech works best)", 400);
    res.json(await cloneVoice({ name, description: String(req.body?.description || "").slice(0, 200), files }));
  }));

  app.post("/api/translate", wrap(async (req, res) => {
    pickProvider("sarvam");
    const text = String(req.body?.text || "").trim();
    const target = req.body?.target;
    if (!text) throw new ProviderError("Type some text first", 400);
    if (text.length > MAX_TRANSLATE_CHARS) throw new ProviderError(`Text is too long (max ${MAX_TRANSLATE_CHARS} characters)`, 400);
    if (!isLanguage(target)) throw new ProviderError("Pick a language to translate to", 400);
    res.json(await translate({ text, target }));
  }));

  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

  // Errors: upload too large, bad provider replies, everything else.
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? `File is too large (max ${config.maxUploadMb} MB)` : err.message });
    if (err instanceof ProviderError) return res.status(err.status).json({ error: err.message });
    if (err?.type === "entity.too.large") return res.status(413).json({ error: "Request is too large" });
    if (err instanceof TypeError && err.message === "fetch failed") {
      console.error(err.cause || err);
      return res.status(502).json({ error: "Could not reach the voice provider. Please try again." });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });

  return app;
}

function pickProvider(name) {
  const on = providersOn();
  const p = name === "elevenlabs" || name === "sarvam" ? name : on.sarvam ? "sarvam" : "elevenlabs";
  if (!on[p]) throw new ProviderError(`${p === "sarvam" ? "Sarvam" : "ElevenLabs"} is not set up on this server (missing API key)`, 503);
  return p;
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function sameText(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function guard() {
  const hits = new Map(); // ip -> { count, reset }
  return (req, res, next) => {
    if (config.accessCode && !sameText(req.get("x-access-code") || "", config.accessCode)) {
      return res.status(401).json({ error: "Enter the access code to use the studio", needsCode: true });
    }
    if (config.hourlyLimit > 0) {
      const now = Date.now(), ip = req.ip || "?";
      let h = hits.get(ip);
      if (!h || h.reset < now) { h = { count: 0, reset: now + 3600_000 }; hits.set(ip, h); }
      if (++h.count > config.hourlyLimit) return res.status(429).json({ error: "Hourly limit reached. Please try again later." });
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    }
    next();
  };
}

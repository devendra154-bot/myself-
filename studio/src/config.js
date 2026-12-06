// All settings come from environment variables, so API keys never reach the browser.
const env = (k, d = "") => (process.env[k] ?? d).toString().trim();
const num = (k, d) => (Number.isFinite(Number(process.env[k])) && process.env[k] !== "" ? Number(process.env[k]) : d);

export const config = {
  port: num("PORT", 8080),
  // Optional: if set, visitors must enter this code before they can generate audio (protects your credits).
  accessCode: env("STUDIO_ACCESS_CODE"),
  // Requests allowed per visitor IP per hour (0 = no limit).
  hourlyLimit: num("HOURLY_LIMIT", 60),
  maxUploadMb: num("MAX_UPLOAD_MB", 20),

  sarvam: {
    apiKey: env("SARVAM_API_KEY"),
    baseUrl: env("SARVAM_BASE_URL", "https://api.sarvam.ai").replace(/\/$/, ""),
    ttsModel: env("SARVAM_TTS_MODEL", "bulbul:v3"),
    sttModel: env("SARVAM_STT_MODEL", "saaras:v4"),
    sttMode: env("SARVAM_STT_MODE", "transcribe"),
    translateModel: env("SARVAM_TRANSLATE_MODEL", "mayura:v1"),
  },

  elevenlabs: {
    apiKey: env("ELEVENLABS_API_KEY"),
    baseUrl: env("ELEVENLABS_BASE_URL", "https://api.elevenlabs.io").replace(/\/$/, ""),
    // eleven_v3 speaks Telugu and 70+ other languages
    ttsModel: env("ELEVENLABS_TTS_MODEL", "eleven_v3"),
    sttModel: env("ELEVENLABS_STT_MODEL", "scribe_v1"),
  },
};

export const providersOn = () => ({
  sarvam: Boolean(config.sarvam.apiKey),
  elevenlabs: Boolean(config.elevenlabs.apiKey),
});

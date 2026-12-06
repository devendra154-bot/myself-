import { createApp } from "./app.js";
import { config, providersOn } from "./config.js";

const on = providersOn();
if (!on.sarvam && !on.elevenlabs) console.warn("No provider configured: set SARVAM_API_KEY and/or ELEVENLABS_API_KEY.");

createApp().listen(config.port, () => {
  console.log(`Voice Studio on http://localhost:${config.port}  (Sarvam: ${on.sarvam ? "on" : "off"}, ElevenLabs: ${on.elevenlabs ? "on" : "off"})`);
});

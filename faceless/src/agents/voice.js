// Swathi (Voice): one voice clip per scene, so every cut lands exactly on the narration.
// edge   : Microsoft Edge neural voices, free and unlimited (needs `pip install edge-tts`)
// eleven : ElevenLabs (ELEVENLABS_API_KEY), uses your character credits
// sarvam : Sarvam AI Bulbul (SARVAM_API_KEY), Indian voices, uses credits
const fs = require("fs");
const path = require("path");
const { run, duration } = require("../util");

const SARVAM_LANG = { te: "te-IN", hi: "hi-IN", ta: "ta-IN", kn: "kn-IN", ml: "ml-IN", mr: "mr-IN", en: "en-IN" };

async function synth(text, raw, v, lang) {
  if (v.provider === "edge") {
    await run("edge-tts", ["--voice", v.edgeVoice, `--rate=${v.edgeRate}`, "--text", text, "--write-media", raw]);
    return;
  }
  if (v.provider === "eleven") {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.elevenVoiceId}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "content-type": "application/json", "xi-api-key": process.env.ELEVENLABS_API_KEY || "" },
      body: JSON.stringify({ text, model_id: v.elevenModel, language_code: lang }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
    fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    return;
  }
  if (v.provider === "sarvam") {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "content-type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY || "" },
      body: JSON.stringify({ text, target_language_code: SARVAM_LANG[lang], speaker: v.sarvamSpeaker, model: v.sarvamModel }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Sarvam ${res.status}: ${data.error?.message || ""}`);
    fs.writeFileSync(raw, Buffer.from(data.audios[0], "base64"));
    return;
  }
  throw new Error(`Unknown voice.provider "${v.provider}" (use edge, eleven or sarvam)`);
}

async function voice({ config, script, dir, progress }) {
  const out = [];
  for (const [i, scene] of script.scenes.entries()) {
    const raw = path.join(dir, `voice_${i}.raw.mp3`);
    const wav = path.join(dir, `voice_${i}.wav`);
    await synth(scene.say, raw, config.voice, config.channel.language);
    // Same format for every clip; trim leading/trailing silence so the pacing stays tight.
    await run("ffmpeg", ["-y", "-v", "error", "-i", raw, "-af",
      "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
      "-ar", "44100", "-ac", "2", wav]);
    out.push({ file: wav, seconds: await duration(wav) });
    progress((i + 1) / script.scenes.length);
  }
  return out;
}

module.exports = { voice };

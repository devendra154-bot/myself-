"""Generate the voiceover, one audio file + one timing file per scene.

  python3 make_voice.py <out_dir> sarvam [speaker]        # Sarvam AI Bulbul v3 (default, native Telugu)
  python3 make_voice.py <out_dir> elevenlabs [voice_id]   # ElevenLabs multilingual v2 (exact char timestamps)

Timing file format (same for both): {"characters": [...], "character_start_times_seconds": [...]}
For Sarvam each sentence is synthesised separately, so sentence starts are exact and
characters inside a sentence are spread proportionally."""
import json, sys, os, re, base64, subprocess, time, wave, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import SCENES

out = sys.argv[1]
provider = sys.argv[2] if len(sys.argv) > 2 else "sarvam"
voice = sys.argv[3] if len(sys.argv) > 3 else ("shubh" if provider == "sarvam" else "TX3LPaxmHKxFdv7VOQHJ")
os.makedirs(out, exist_ok=True)
GAP = 0.22  # seconds of silence between sentences


def curl_json(url, body):
    for attempt in range(5):
        r = subprocess.run(["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
                            "-H", "api-subscription-key: injected-by-proxy", "--data-binary", "@-"],
                           input=json.dumps(body, ensure_ascii=False).encode(), capture_output=True)
        try:
            return json.loads(r.stdout)
        except Exception:
            time.sleep(2 + attempt * 3)
    sys.exit(f"bad response from {url}: {r.stdout[:300]}")


def sarvam_scene(text, wav_path):
    sents = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    pcm, chars, starts, rate, t = [], [], [], None, 0.0
    for k, sent in enumerate(sents):
        d = curl_json("https://api.sarvam.ai/text-to-speech",
                      {"text": sent, "target_language_code": "te-IN", "model": "bulbul:v3", "speaker": voice, "pace": 0.95})
        if "audios" not in d:
            sys.exit(f"Sarvam error: {json.dumps(d)[:300]}")
        w = wave.open(io.BytesIO(base64.b64decode(d["audios"][0])))
        rate = w.getframerate(); frames = w.readframes(w.getnframes())
        dur = w.getnframes() / rate
        body = sent + (" " if k < len(sents) - 1 else "")
        for j, ch in enumerate(body):  # proportional spread, leaving ~0.15s lead-in/out
            chars.append(ch); starts.append(t + 0.08 + (dur - 0.2) * j / max(1, len(body)))
        pcm.append(frames); t += dur
        if k < len(sents) - 1:
            pcm.append(b"\x00\x00" * int(GAP * rate)); t += GAP
    with wave.open(wav_path, "wb") as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(rate); o.writeframes(b"".join(pcm))
    return {"characters": chars, "character_start_times_seconds": starts}


def eleven_scene(text, prev, mp3_path):
    body = {"text": text, "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True}}
    if prev: body["previous_text"] = prev
    d = curl_json(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128", body)
    if "audio_base64" not in d:
        sys.exit(f"ElevenLabs error: {json.dumps(d)[:300]}")
    open(mp3_path, "wb").write(base64.b64decode(d["audio_base64"]))
    a = d["alignment"]
    return {"characters": a["characters"], "character_start_times_seconds": a["character_start_times_seconds"]}


prev, total = None, 0.0
for i, s in enumerate(SCENES):
    base = f"{out}/{i:02d}_{s['id']}"
    audio = base + (".wav" if provider == "sarvam" else ".mp3")
    if not os.path.exists(base + ".json"):
        align = sarvam_scene(s["vo"], audio) if provider == "sarvam" else eleven_scene(s["vo"], prev, audio)
        json.dump({"audio": os.path.basename(audio), **align}, open(base + ".json", "w"), ensure_ascii=False)
    prev = s["vo"]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]))
    total += dur
    print(f"{i:02d} {s['id']:16s} {dur:6.1f}s", flush=True)
print(f"TOTAL {total:.1f}s = {total/60:.1f} min")

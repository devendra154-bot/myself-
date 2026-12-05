"""Generate the voiceover, one audio file + one timing file per scene.

  python3 make_voice.py <out_dir> sarvam [speaker]        # Sarvam AI Bulbul v3 (default, native Telugu)
  python3 make_voice.py <out_dir> elevenlabs [voice_id]   # ElevenLabs multilingual v2 (exact char timestamps)
  python3 make_voice.py <out_dir> own <recordings_dir>     # YOUR OWN VOICE: one clip per scene, named like 01_hook.m4a
                                                           # (any audio format; see RECORDING_SCRIPT.md for names)

Timing file format (same for both): {"characters": [...], "character_start_times_seconds": [...]}
For Sarvam each sentence is synthesised separately, so sentence starts are exact and
characters inside a sentence are spread proportionally."""
import json, sys, os, re, base64, subprocess, time, wave, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import SCENES

out = sys.argv[1]
provider = sys.argv[2] if len(sys.argv) > 2 else "sarvam"
voice = sys.argv[3] if len(sys.argv) > 3 else ("shubh" if provider == "sarvam" else "TX3LPaxmHKxFdv7VOQHJ")
import glob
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


def own_scene(i, s, wav_path):
    """Clean the user's recording and time each sentence from the pauses between them."""
    found = sorted(glob.glob(f"{voice}/{i+1:02d}_*")) or sorted(glob.glob(f"{voice}/{i+1:02d}.*"))
    if not found: sys.exit(f"missing recording for scene {i+1:02d} ({s['id']}) in {voice}")
    # clean-up chain: rumble cut, light denoise, trim silence at both ends, gentle compression
    af = ("highpass=f=80,afftdn=nf=-25,"
          "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,"
          "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
          "acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-1.5")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", found[0], "-ac", "1", "-ar", "44100", "-af", af, wav_path], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav_path]))
    log = subprocess.run(["ffmpeg", "-i", wav_path, "-af", "silencedetect=n=-38dB:d=0.28", "-f", "null", "-"], capture_output=True, text=True).stderr
    gaps = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", log)), map(float, re.findall(r"silence_end: ([\d.]+)", log))))
    sents = [v for v, _ in s["lines"]]; n = len(sents)
    # pick the n-1 longest pauses as sentence boundaries (in time order); fall back to proportional
    cuts = sorted(sorted(gaps, key=lambda g: g[1] - g[0], reverse=True)[:n - 1])
    if len(cuts) == n - 1:
        bounds = [(0.0 if k == 0 else cuts[k - 1][1], dur if k == n - 1 else cuts[k][0]) for k in range(n)]
    else:
        tot = sum(len(x) for x in sents); acc = 0; bounds = []
        for x in sents: bounds.append((dur * acc / tot, dur * (acc + len(x)) / tot)); acc += len(x)
    chars, starts = [], []
    for k, (sent, (a, b)) in enumerate(zip(sents, bounds)):
        body = sent + (" " if k < n - 1 else "")
        for j, ch in enumerate(body):
            chars.append(ch); starts.append(a + (b - a) * j / max(1, len(body)))
    return {"characters": chars, "character_start_times_seconds": starts}


prev, total = None, 0.0
for i, s in enumerate(SCENES):
    base = f"{out}/{i:02d}_{s['id']}"
    audio = base + (".mp3" if provider == "elevenlabs" else ".wav")
    if not os.path.exists(base + ".json") or provider == "own":
        align = (sarvam_scene(s["vo"], audio) if provider == "sarvam" else
                 own_scene(i, s, audio) if provider == "own" else eleven_scene(s["vo"], prev, audio))
        json.dump({"audio": os.path.basename(audio), **align}, open(base + ".json", "w"), ensure_ascii=False)
    prev = s["vo"]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]))
    total += dur
    print(f"{i:02d} {s['id']:16s} {dur:6.1f}s", flush=True)
print(f"TOTAL {total:.1f}s = {total/60:.1f} min")

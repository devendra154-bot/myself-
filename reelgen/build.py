#!/usr/bin/env python3
"""Build one day's reel.

    python3 build.py content/days.json 3            # renders out/day-03.mp4
    python3 build.py content/days.json 3 --preview  # stills only

Voice: ElevenLabs "Bunty - Punchy, Crisp and Reel King" (eleven_v3, Telugu).
The ElevenLabs key is added by the environment's proxy; no key lives here.
"""
from roman import roman
import json as _j, os as _o
_HERE = _o.path.dirname(_o.path.abspath(__file__))
STYLES = {s["id"]: s for s in _j.load(open(_o.path.join(_HERE, "styles.json")))}
WEEK_DEFAULT = {"board": "teacher", "neon": "neon", "pop": "pop", "cinema": "cinema"}
def pick_theme(day):
    """Day's own template > templates you chose in the dashboard (content/chosen.json, cycled) > week default."""
    tid = day.get("template")
    if not tid:
        f = _o.path.join(_HERE, "content", "chosen.json")
        chosen = [c for c in (_j.load(open(f)) if _o.path.exists(f) else []) if c in STYLES]
        tid = chosen[(day["day"] - 1) % len(chosen)] if chosen else WEEK_DEFAULT.get(day.get("style"), "pop")
    return STYLES.get(tid, STYLES["pop"])
import json, subprocess, sys, os, hashlib, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = "FZkK3TvQ0pjyDmT8fzIW"
OUT = os.path.join(HERE, "out")
os.makedirs(os.path.join(OUT, "vo"), exist_ok=True)


def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                capture_output=True, text=True, check=True).stdout)


LANG = "te"

def tts(text, voice=None):
    voice = voice or VOICE
    key = hashlib.sha1(((text if voice == VOICE else voice + text) + ("" if LANG == "te" else LANG)).encode()).hexdigest()[:16]
    if os.environ.get("TTS") == "omnivoice":  # free local voice (no ElevenLabs credits)
        key = "ov" + hashlib.sha1((key + os.environ.get("OV_VOICE", "") + os.environ.get("OV_REF", "")).encode()).hexdigest()[:14]
    raw, wav = f"{OUT}/vo/{key}.mp3", f"{OUT}/vo/{key}.wav"
    if not os.path.exists(wav) and os.environ.get("TTS") == "omnivoice":
        os.makedirs(f"{OUT}/vo", exist_ok=True)
        subprocess.run([os.environ.get("OV_PY", "/home/user/ov/bin/python"), "-W", "ignore", f"{HERE}/auto/ov_tts.py", raw + ".wav", text], check=True, capture_output=True)
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw + ".wav", "-af", trim, "-ar", "44100", wav], check=True)
    if not os.path.exists(wav):
        body = json.dumps({"text": text, "model_id": "eleven_v3", "language_code": LANG,
                           "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}}).encode()
        r = subprocess.run(["curl", "-sS", "-f", "-X", "POST", "--max-time", "180",
                            f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
                            "-H", "Content-Type: application/json", "-H", "xi-api-key: proxy-injected",
                            "--data-binary", "@-", "-o", raw], input=body, capture_output=True)
        if r.returncode:
            raise SystemExit(f"voice failed: {r.stderr.decode()[:300]}")
        trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", trim, wav], check=True)
    return wav


def main():
    days_path, n = sys.argv[1], int(sys.argv[2])
    preview = "--preview" in sys.argv
    day = next(d for d in json.load(open(days_path)) if d["day"] == n)
    global LANG
    LANG = day.get("lang") or "te"
    spec = {"theme": pick_theme(day), "badge": day.get("badge", f"DAY {n}/30"), "palette": day.get("palette"), "scenes": []}
    if day.get("wide"):
        spec["wide"] = True  # 16:9 long YouTube video (long.html)
    if day.get("presenter"):
        import base64
        spec["presenter"] = "data:image/png;base64," + base64.b64encode(open(day["presenter"] if _o.path.isabs(day["presenter"]) else _o.path.join(_HERE, day["presenter"]), "rb").read()).decode()
    wavs = []
    scenes = [dict(s) for s in day["scenes"]]
    # every reel ends with the follow ask for DevInventor
    if scenes and "follow" not in scenes[-1].get("v", "").lower():
        scenes[-1]["v"] = scenes[-1].get("v", "") + (" Aise AI content ke liye DevInventor ko follow karo!" if LANG == "hi" else " ఇలాంటి AI content కోసం DevInventor ని follow చేయండి!")
    for sc in scenes:
        sc = dict(sc)
        if sc.get("img") and not str(sc["img"]).startswith("data:"):  # screenshot scene: embed the picture
            import base64, mimetypes
            ip = sc["img"] if _o.path.isabs(sc["img"]) else _o.path.join(_HERE, sc["img"])
            sc["img"] = f"data:{mimetypes.guess_type(ip)[0] or 'image/png'};base64," + base64.b64encode(open(ip, "rb").read()).decode()
        wav = tts(sc["v"], sc.get("voice"))
        d = dur(wav)
        sc["voiceDur"] = d
        sc["dur"] = round(max(sc.get("min", 2.2), d + 0.55), 2)
        sc.setdefault("cap", sc.get("c") or roman(sc["v"]))
        spec["scenes"].append(sc)
        wavs.append((wav, d))
    total = sum(s["dur"] for s in spec["scenes"])
    spec_path = f"{OUT}/day-{n:02d}.spec.json"
    json.dump(spec, open(spec_path, "w"), ensure_ascii=False)
    if preview:
        cuts, t = [], 0
        for s in spec["scenes"]:
            cuts.append(round(t + s["dur"] * 0.7, 2)); t += s["dur"]
        subprocess.run(["node", f"{HERE}/render.js", spec_path, f"{OUT}/day-{n:02d}", ",".join(map(str, cuts))], check=True)
        print("preview", total); return
    silent = f"{OUT}/day-{n:02d}.silent.mp4"
    subprocess.run(["node", f"{HERE}/render.js", spec_path, silent], check=True)
    # audio: voice per scene + music bed + whoosh at each cut
    inp = ["-stream_loop", "-1", "-i", f"{HERE}/assets/music1.mp3"]  # loop the bed for long videos
    f = [f"[0:a]atrim=0:{total},volume=0.18,afade=t=in:d=0.3,afade=t=out:st={max(0, total - 1.5)}:d=1.5[m]"]
    lab, k, t = ["[m]"], 1, 0.0
    for (wav, d), s in zip(wavs, spec["scenes"]):
        ms = int((t + 0.12) * 1000)
        inp += ["-i", wav]; f.append(f"[{k}:a]volume=1.6,adelay={ms}|{ms}[a{k}]"); lab.append(f"[a{k}]"); k += 1
        if t > 0:
            wm = int(max(0, t - 0.25) * 1000)
            inp += ["-i", f"{HERE}/assets/whoosh.mp3"]; f.append(f"[{k}:a]volume=0.45,adelay={wm}|{wm}[a{k}]"); lab.append(f"[a{k}]"); k += 1
        t += s["dur"]
    f.append("".join(lab) + f"amix=inputs={len(lab)}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[out]")
    mix = f"{OUT}/day-{n:02d}.m4a"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-filter_complex", ";".join(f), "-map", "[out]",
                    "-t", str(total), "-ar", "44100", "-c:a", "aac", "-b:a", "192k", mix], check=True)
    final = f"{OUT}/day-{n:02d}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", mix, "-map", "0:v", "-map", "1:a",
                    "-c", "copy", "-shortest", "-movflags", "+faststart", final], check=True)
    print(final, round(total, 1))


if __name__ == "__main__":
    main()

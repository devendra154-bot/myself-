#!/usr/bin/env python3
"""Dev Inventor reel factory: script JSON -> 9:16 Instagram reel (MP4 < 24 MB).

Usage: python3 make_reel.py scripts/<file>.json [--out out/]

Voice: ElevenLabs "Bunty - Punchy, Crisp and Reel King" (Tenglish), model eleven_v3.
The api.elevenlabs.io key is injected by the environment proxy; a dummy key is sent.
"""
import base64, datetime, glob, hashlib, json, os, random, re, subprocess, sys, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_ID = "FZkK3TvQ0pjyDmT8fzIW"  # Bunty - Punchy, Crisp and Reel King
MODELS = ["eleven_v3", "eleven_multilingual_v2"]
# One design theme per week, rotating (weeks start Monday, IST). Week of 14 Dec 2026 = elegance.
THEMES = ["elegance", "neon", "paper", "grid"]
ROTATION_START = datetime.date(2026, 12, 14)


def theme_for(day=None):
    ist = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
    d = day or ist.date()
    return THEMES[((d - ROTATION_START).days // 7) % len(THEMES)]
DEFAULT_CTA = {
    "preset": "cta", "label": "FOLLOW", "title": "Daily *AI* & *Tech* tips",
    "voice": "[excited] ఇలాంటి AI tips and tech updates కోసం, Dev Inventor ని follow అవ్వండి!",
    "caption": "For daily *AI* & *tech* tips, follow *Dev* *Inventor!*",
}


def sh(*a, **k):
    return subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout


def duration(f):
    return float(sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f))


def tts(text, cache_dir):
    key = hashlib.sha1(f"{VOICE_ID}|{text}".encode()).hexdigest()[:16]
    mp3, js = f"{cache_dir}/{key}.mp3", f"{cache_dir}/{key}.json"
    if os.path.exists(mp3) and os.path.exists(js):
        return mp3, json.load(open(js))
    last = None
    for model in MODELS:
        t = text if model == "eleven_v3" else re.sub(r"\[[a-z ]+\]\s*", "", text)
        body = json.dumps({"text": t, "model_id": model,
                           "voice_settings": {"stability": 0.35 if model == "eleven_v3" else 0.4,
                                              "similarity_boost": 0.85, "style": 0.65,
                                              "use_speaker_boost": True}}).encode()
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}/with-timestamps?output_format=mp3_44100_128",
            data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=180))
            open(mp3, "wb").write(base64.b64decode(d["audio_base64"]))
            al = d.get("alignment") or d.get("normalized_alignment")
            json.dump(al, open(js, "w"))
            return mp3, al
        except urllib.error.HTTPError as e:
            last = f"{model}: {e.code} {e.read()[:300]!r}"
            print("TTS failed", last, file=sys.stderr)
    raise RuntimeError(f"ElevenLabs TTS failed: {last}")


def speech_span(al, dur):
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    idx = [i for i, c in enumerate(ch) if c.strip() and c not in "[]"]
    # skip audio tags like [excited]
    text = "".join(ch)
    tag_ranges = [(m.start(), m.end()) for m in re.finditer(r"\[[^\]]*\]", text)]
    idx = [i for i in idx if not any(a <= i < b for a, b in tag_ranges)]
    if not idx:
        return 0.0, dur
    return max(0.0, st[idx[0]]), min(dur, en[idx[-1]])


def chunk_caption(cap):
    words, out, cur = cap.split(), [], []
    for w in words:
        cur.append(w)
        n = len(" ".join(cur).replace("*", ""))
        if len(cur) >= 3 or n >= 18 or re.search(r"[.?!,:]\*?$", w):
            out.append(cur); cur = []
    if cur:
        if out and len(" ".join(cur)) < 6:
            out[-1] += cur
        else:
            out.append(cur)
    return [" ".join(c) for c in out]


def main():
    args = sys.argv[1:]
    src = args[0]
    outroot = args[args.index("--out") + 1] if "--out" in args else os.path.join(HERE, "out")
    S = json.load(open(src))
    if "--theme" in args:
        S["theme"] = args[args.index("--theme") + 1]
    S.setdefault("theme", theme_for())
    print("theme:", S["theme"])
    slug = S.get("slug") or os.path.splitext(os.path.basename(src))[0]
    work = os.path.join(outroot, slug); os.makedirs(work, exist_ok=True)
    cache = os.path.join(HERE, ".tts_cache"); os.makedirs(cache, exist_ok=True)
    scenes = S["scenes"]
    if scenes[-1].get("preset") != "cta":
        scenes.append(dict(DEFAULT_CTA))
    t, caps, auds = 0.0, [], []
    for i, s in enumerate(scenes):
        mp3, al = tts(s["voice"], cache)
        ad = duration(mp3)
        a, b = speech_span(al, ad)
        tail = 1.2 if i == len(scenes) - 1 else 0.12
        s["_start"], s["_dur"], s["_speech"] = t, max(s.get("min", 2.0), ad + tail), [a, b]
        auds.append((mp3, t))
        ch = chunk_caption(s.get("caption", ""))
        L = sum(len(c.replace("*", "")) for c in ch) or 1
        ct = t + a
        for k, c in enumerate(ch):
            d = (b - a) * len(c.replace("*", "")) / L
            end = ct + d if k < len(ch) - 1 else t + min(s["_dur"] - 0.15, b + 0.35)
            caps.append({"a": round(ct, 3), "b": round(end, 3), "t": c})
            ct += d
        t += s["_dur"]
    S["_total"], S["_caps"] = t, caps
    json.dump(S, open(f"{work}/data.json", "w"), ensure_ascii=False, indent=1)
    if "--preview" in args:  # only render still frames near the end of each scene's speech
        ts = ",".join(f"{s['_start'] + min(s['_dur'] - 0.4, s['_speech'][1] - 0.2):.2f}" for s in scenes)
        sh("node", os.path.join(HERE, "render.js"), f"{work}/data.json", f"{work}/preview.png", "30", ts)
        print(f"{work}/preview.png"); return
    print(f"{len(scenes)} scenes, {t:.1f}s")

    # ---- video
    sh("node", os.path.join(HERE, "render.js"), f"{work}/data.json", f"{work}/video.mp4", "30")
    # ---- audio: voice + optional music bed (ducked) + optional whoosh per scene
    inputs, filt, mix = [], [], []
    for k, (mp3, st) in enumerate(auds):
        inputs += ["-i", mp3]
        filt.append(f"[{k}:a]aresample=48000,adelay={int(st*1000)}:all=1[v{k}]"); mix.append(f"[v{k}]")
    n = len(auds)
    filt.append(f"{''.join(mix)}amix=inputs={n}:normalize=0,apad=whole_dur={t:.3f}[voice]")
    music = sorted(glob.glob(os.path.join(HERE, "assets/music/*.mp3")))
    whoosh = os.path.join(HERE, "assets/sfx/whoosh.mp3")
    last = "[voice]"
    if os.path.exists(whoosh):
        w = []
        for k, s in enumerate(scenes[1:], 1):
            inputs += ["-i", whoosh]
            w.append(f"[{n}:a]aresample=48000,volume=0.35,adelay={int(max(0, s['_start']-0.12)*1000)}:all=1[w{k}]")
            n += 1
        filt += w
        filt.append(f"{last}{''.join(f'[w{k}]' for k in range(1, len(scenes)))}amix=inputs={len(scenes)}:normalize=0[vw]")
        last = "[vw]"
    if music:
        inputs += ["-stream_loop", "-1", "-i", random.choice(music)]
        filt.append(f"[{n}:a]aresample=48000,volume=0.16,atrim=0:{t:.3f},afade=t=out:st={t-1.5:.3f}:d=1.5[m]")
        filt.append("[voice]asplit[vk][vsc]" if last == "[voice]" else f"{last}asplit[vk][vsc]")
        filt.append("[m][vsc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[md]")
        filt.append("[vk][md]amix=inputs=2:normalize=0[pre]")
        last = "[pre]"
    filt.append(f"{last}loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[aout]")
    sh("ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[aout]",
       "-t", f"{t:.3f}", "-c:a", "aac", "-b:a", "160k", f"{work}/audio.m4a")
    out = f"{work}/{slug}.mp4"
    for crf in (23, 26, 29):
        sh("ffmpeg", "-y", "-v", "error", "-i", f"{work}/video.mp4", "-i", f"{work}/audio.m4a", "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-maxrate", "4M", "-bufsize", "8M",
           "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "copy", "-shortest", "-movflags", "+faststart", out)
        if os.path.getsize(out) < 23 * 1024 * 1024:
            break
    sh("ffmpeg", "-y", "-v", "error", "-ss", f"{min(1.4, scenes[0]['_dur']-0.3):.2f}", "-i", out, "-frames:v", "1", "-q:v", "2", f"{work}/cover.jpg")
    with open(f"{work}/post.txt", "w") as f:
        f.write((S.get("post_caption", "") + "\n\n" + " ".join(S.get("hashtags", []))).strip() + "\n")
    print(json.dumps({"video": out, "cover": f"{work}/cover.jpg", "post": f"{work}/post.txt",
                      "seconds": round(t, 1), "mb": round(os.path.getsize(out) / 1048576, 1)}))


if __name__ == "__main__":
    main()

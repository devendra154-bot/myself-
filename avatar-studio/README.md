# Avatar Studio (DevInventor)

Make talking-avatar videos of yourself from a script, using AI models that run
on **your own PC**. No paid AI services, no per-video fees, and your face and
voice never leave your computer.

1. **Avatar:** upload a face photo, or a 10–60 s video of you talking, plus 5–15 s of your voice.
2. **Script:** type what the avatar should say. Telugu + English mixed works: write Telugu words in Telugu script and English words in English.
3. **Video:** the studio speaks the script in your cloned voice and lip-syncs your face to it. Then you watch or download the MP4.

| Step | Model | Licence |
|---|---|---|
| Voice cloning (Telugu, Tamil, Hindi + 8 more Indian languages) | [IndicF5](https://github.com/AI4Bharat/IndicF5) by AI4Bharat | MIT |
| Lip sync for video and photo avatars | [MuseTalk 1.5](https://github.com/TMElyralab/MuseTalk) | MIT |
| Head motion for photo avatars (optional) | [SadTalker](https://github.com/OpenTalker/SadTalker) | MIT (weights: check before commercial use) |

## What you need

- An NVIDIA GPU with 8 GB+ VRAM (an RTX 3060 or better is a sensible minimum)
- Ubuntu 22.04/24.04, or Windows 10/11 with **WSL2** (Ubuntu)
- About 30 GB free disk, `git`, `ffmpeg`, and [Miniforge](https://github.com/conda-forge/miniforge#install)
- A free Hugging Face account. IndicF5 asks you to accept its terms once.

## Install (once)

```bash
bash scripts/install.sh                   # voice + MuseTalk
bash scripts/install.sh --with-sadtalker  # also head motion for photo avatars
```

The installer creates separate conda environments (`avatar-studio`, `musetalk`,
`sadtalker`), downloads the models from their official sources, and writes
`.env`.

## Run

```bash
bash scripts/run.sh
```

Open http://127.0.0.1:8700. One video is made at a time. Others wait in a
queue, and the page shows the progress of each.

**Try it without a GPU:** `pip install -r requirements.txt` then
`bash scripts/run.sh --demo`. Demo mode makes placeholder audio and video
with ffmpeg only, so you can check the app's flow.

## Tips for good results

- **Video avatar:** look at the camera, one face, even light, mouth clearly visible, little head turning. 25–30 fps, 720p or 1080p.
- **Voice sample:** a quiet room, natural speaking pace, 6–12 s. Type its transcript **exactly**: the transcript is how IndicF5 learns your voice.
- **Script:** short sentences. Long scripts are split into sentences automatically.
- **Speed:** on an RTX 4070, expect roughly 1–3× the video length for MuseTalk, plus a few seconds of voice per sentence. These are estimates, not measured here.

## Use it responsibly

Only make avatars of yourself or of people who have given permission. Label AI
videos as AI-generated where the platform or the law asks for it.

## For developers

```
studio/app.py         FastAPI: /api/avatars, /api/videos, serves web/
studio/pipeline.py    queue + steps: speech → lip sync → final MP4
studio/engines/       IndicF5 (in-process), MuseTalk/SadTalker (subprocess, own env), mock
web/                  the studio page (plain HTML/CSS/JS)
tests/                pytest, runs in demo mode: pip install -r requirements-dev.txt
```

The server listens on `127.0.0.1` only. It has no login, so don't expose it on
a network without adding one.

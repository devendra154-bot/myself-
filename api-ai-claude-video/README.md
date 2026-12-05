# API · AI · Claude: 10-min Tanglish YouTube video (DevInventor)

**Voice = your own recording.** Read `RECORDING_SCRIPT.md`, record 30 clips (`01_hook.m4a` … `30_outro.m4a`).

- `thumbnail/thumbnail_api_ai_claude.png`: YouTube thumbnail, 1280×720 (re-render: `node tools/render-thumbnail.js thumbnail/thumbnail_api_ai_claude.png`)
- `sample/`: 2-minute sample render + subtitles (.srt, the mp4 is not committed)
- `RECORDING_SCRIPT.md`: what to read for each clip (Tanglish)
- `tools/scenes.py`: full Tanglish script (30 scenes, ~10 min): voice text, English-letter captions, visuals, cues
- `tools/make_voice.py`: voice track: `own` (your recordings: cleaned, trimmed, sentence-timed), or `sarvam` / `elevenlabs` AI voice
- `tools/build_page.py` + `tools/template.html`: builds the animated page, voice track and subtitles
- `tools/render.js`: renders frames with Playwright and encodes the MP4 with FFmpeg

```bash
cd tools
python3 make_voice.py ../work/vo own ../recordings      # your voice (or: elevenlabs <voice_id> / sarvam shubh)
python3 build_page.py ../work/vo ../work                 # all scenes
node render.js ../work ../final_api_ai_claude.mp4 4
```

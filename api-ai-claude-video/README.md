# API · AI · Claude: 10-min Telugu YouTube video (DevInventor)

- `thumbnail/thumbnail_api_ai_claude.png`: YouTube thumbnail, 1280×720 (re-render: `node tools/render-thumbnail.js thumbnail/thumbnail_api_ai_claude.png`)
- `sample/`: 2-minute sample render + Telugu subtitles (.srt, the mp4 is not committed)
- `tools/scenes.py`: full script (30 scenes, ~10 min) + on-screen visuals and cues
- `tools/make_voice.py`: voiceover (`sarvam` or `elevenlabs`)
- `tools/build_page.py` + `tools/template.html`: builds the animated page, voice track and subtitles
- `tools/render.js`: renders frames with Playwright and encodes the MP4 with FFmpeg

```bash
cd tools
python3 make_voice.py ../work/vo elevenlabs <voice_id>   # or: sarvam shubh
python3 build_page.py ../work/vo ../work                 # all scenes
node render.js ../work ../final_api_ai_claude.mp4 4
```

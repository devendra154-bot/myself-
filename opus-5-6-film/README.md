# Claude Opus 5.6: a 45-second film

`opus-5-6-film.mp4`: 1920×1080, 2.39:1 picture, 24 fps, stereo, English narration with subtitles in the lower bar.
Independent fan film, not made by Anthropic.

| Time | Shot | Transition out |
|---|---|---|
| 0–5 | A spark falls toward black water | It touches the water and bursts |
| 5–9 | 52,000 embers form the title | Fly through the "5" into white |
| 9–15 | A city built from code; a scan checks it | Two code towers become two bridge towers |
| 15–22.9 | Bridge: ink drawing, solid, dawn to night | Dive into the tower beacon |
| 22.9–27 | Flight through a crystal lattice | Into an atom's core, flash |
| 27–37.5 | Three rolling counters | Cuts on the score's downbeats, then silence |
| 37.5–41 | The price | The spark hits the water again |
| 41–45 | Title | Fade |

## Claims and source
All from Anthropic's announcement of December 21, 2026: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
- AA Intelligence Index v5.1: Opus 5.5 55, Opus 5.6 65
- AutomationBench 1.5: 27.0% to 63.0%
- BenchCAD 2.1 (with tools): 65.3% to 91.4%
- "Doing more to check its work"; improvements in vision and spatial awareness; same price as Opus 5.5
- API price: $4 per million input tokens, $20 per million output tokens

## Rebuild
Needs Node, Playwright with Chromium, ffmpeg.

    npm install && npm run build
    bash mix.sh
    node render.cjs film 0 1080 silent.mp4
    ffmpeg -i silent.mp4 -i audio/mix.wav -c:v copy -c:a aac -b:a 256k -movflags +faststart opus-5-6-film.mp4

Picture: three.js and hand-written shaders, no stock footage. Voice, music and effects: ElevenLabs. Fonts: Source Serif 4, JetBrains Mono (SIL OFL).

## Other languages
Same picture; narration, subtitles and closing line change.
- `opus-5-6-film-telugu-english.mp4` (language code `te`)
- `opus-5-6-film-telugu-english-bunty.mp4` (picture `te`, sound `bash mix.sh te_bunty`; same subtitles file as the Telugu-English cut)
- `opus-5-6-film-tamil-english.mp4` (language code `ta`)

Rebuild with `bash mix.sh te` and `FILM_LANG=te node render.cjs film 0 1080 silent_te.mp4`, then join with `audio/mix_te.wav` as above.

## Making-of Short (9:16)
`opus-5-6-making-of-short.mp4`: 1080x1920, 49.5 s, Telugu-English, Bunty voice. How the film was made without a video editor.
- `src/shots.js`: the film's scenes re-shot in portrait (`node render.cjs shots burst,sunset,... short/clips`)
- `short/comp.js`: the edit, captions and on-screen graphics; `short/mix.sh`: the sound; `short/render.cjs`: frames to video
- `short/img` (not in git): wall of all 1,080 film frames, the first-draft and final city stills, and waveforms of the film's audio layers
- The demo's `time` value is the film's own time-of-day value (`tod` in `src/bridge.js`), renamed for viewers

`opus-5-6-making-of-with-film-short.mp4` (86.4 s) is the longer cut: the same making-of, then the whole film re-rendered in portrait with its narration. `short/comp.js` and `short/mix.sh` now build this cut; the 49.5 s cut is built by the version in commit 9f9dafb.
To rebuild: `node render.cjs shots film short/clips`, `bash mix.sh short`, `bash short/mix.sh`, then `node short/render.cjs film 0 2074 out.mp4`.

# Bommalata

A presenter video studio: write a script, pick a presenter, download an MP4. It is an original product with its own name, design, characters and code. It was built clean-room style from the general feature set of AI avatar video tools, with no code, media or text from any of them.

## Run it

Free mode needs no account or keys. Serve the repository and open `/studio/`:

    python3 -m http.server 8000     # http://localhost:8000/studio/

It also works on GitHub Pages. Use a current Chrome or Edge; MP4 export needs WebCodecs.

For human-sounding voices, voice cloning and video dubbing, use the included server (Node 20+, nothing to install):

    ELEVENLABS_API_KEY=... node studio/server/server.js     # http://localhost:4600/

The server only listens on this computer and refuses requests from other sites, because every request spends your credits. Do not put it on the internet without adding a login.

## What it does

| Feature | Free mode | With ElevenLabs key |
| --- | --- | --- |
| Script to video, editor, templates, captions, music, MP4 and SRT export | yes | yes |
| Drawn presenters with lip movement, presenter designer | yes | yes |
| Record yourself, or use a photo or video as the presenter | yes | yes |
| Voices | 14 languages, robotic | human-sounding |
| One personalised video per spreadsheet row, using `{{name}}` blanks | yes | yes |
| Translate a project | on desktop Chrome, or type it in | same |
| Clone a voice; dub a finished video | no | yes |

Photos are never animated: the frame glows with the voice instead. Videos are saved in the browser, so use Export, then "Save project file" to back one up or move it.

## Tests

    node --test studio/test/server.test.js

## Bundled components

- eSpeak NG (voices), **GPL-3.0**: `vendor/espeak-ng`, source at https://github.com/espeak-ng/espeak-ng. If you distribute or sell a closed-source version of this app, get licensing advice or remove this folder.
- mp4-muxer, MIT. Anek fonts, SIL Open Font License.

# Bommalata

A presenter video studio: write a script, pick a presenter, download an MP4. It is an original product with its own name, design, characters and code. It was built clean-room style from the general feature set of AI avatar video tools, with no code, media or text from any of them.

## Run it

Free mode needs no account or keys. Serve the repository and open `/studio/`:

    python3 -m http.server 8000     # http://localhost:8000/studio/

It also works on GitHub Pages. Use a current Chrome or Edge; MP4 export needs WebCodecs.

For human-sounding voices, voice cloning and video dubbing, use the included server (Node 20+, nothing to install):

    ELEVENLABS_API_KEY=... node studio/server/server.js     # http://localhost:4600/

The server only listens on this computer and refuses requests from other sites, because every request spends your credits. Do not put it on the internet without adding a login.

## The video agent

On Home, describe a video in a sentence or two. The agent reads the brief, writes the script, plans the scenes, records the voice and shows a storyboard. Edit any line, or send notes such as "use Rohan", "remove scene 3" or "make it vertical". Then press Make MP4.

Two writers, both free and both in English only (other languages use your words as the script):

- **Quick writer:** no download. It arranges the facts you give it and adds none.
- **Smart writer:** an open language model (Qwen2.5-1.5B) that runs in the browser after a one-time 1.2 GB download. It needs a graphics card with WebGPU and `shader-f16`. To skip the model download, put the files in `studio/models/onnx-community/Qwen2.5-1.5B-Instruct/`.

## The realistic cast

Anika, Rohan, Sudha and Daniel do not exist. Their portraits came from an open image model. `js/face.js` bends one still portrait to move the lips, jaw, eyelids and head in time with the voice. It is simpler than the trained video models that commercial services use, so close-ups look less natural. It only works with the bundled cast, not with photos of real people.

## What it does

| Feature | Free mode | With ElevenLabs key |
| --- | --- | --- |
| Script to video, editor, templates, captions, music, MP4 and SRT export | yes | yes |
| Video agent with chat revisions | yes | yes |
| Realistic and drawn presenters with lip movement, presenter designer | yes | yes |
| Record yourself, or use a photo or video as the presenter | yes | yes |
| Voices | 14 languages, robotic | human-sounding |
| One personalised video per spreadsheet row, using `{{name}}` blanks | yes | yes |
| Translate a project | on desktop Chrome, or type it in | same |
| Clone a voice; dub a finished video | no | yes |

Your own photos are never animated: the frame glows with the voice instead. Videos are saved in the browser, so use Export, then "Save project file" to back one up or move it.

## Tests

    node --test studio/test/server.test.js

## Bundled components

- eSpeak NG (voices), **GPL-3.0**: `vendor/espeak-ng`, source at https://github.com/espeak-ng/espeak-ng. If you distribute or sell a closed-source version of this app, get licensing advice or remove this folder.
- mp4-muxer, MIT. Anek fonts, SIL Open Font License.
- Not bundled, fetched only for the smart writer: Transformers.js 4.4.0 (Apache-2.0) with ONNX Runtime Web (MIT) from jsDelivr, and Qwen2.5-1.5B-Instruct (Apache-2.0) from Hugging Face.
- Cast portraits in `cast/`: made with LCM Dreamshaper v7 (MIT), backgrounds removed with BiRefNet lite (MIT).

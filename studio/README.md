# DevInventor Voice Studio

Our own voice AI website: **Text to Speech, Speech to Text, Voice Cloning and Translate & Speak**
in Telugu, Hindi, English, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia.

API keys stay on the server. The browser only talks to this app, never to the providers directly.

| Feature | Provider |
|---|---|
| Text to Speech | Sarvam (Bulbul v3, 37 Indian voices) or ElevenLabs (incl. your cloned voices) |
| Speech to Text | Sarvam (Saaras) or ElevenLabs (Scribe) |
| Voice Cloning | ElevenLabs instant voice clone (needs a paid ElevenLabs plan) |
| Translate & Speak | Sarvam (Mayura translate + Bulbul voice) |
| History | Saved in the visitor's own browser (IndexedDB), last 30 |

## Run locally
```bash
cd studio
npm install
SARVAM_API_KEY=... ELEVENLABS_API_KEY=... npm start   # open http://localhost:8080
npm test
```
You can set only one of the two keys; the other engine is then shown as "not set up".

## Settings (environment variables)
| Name | Default | What it does |
|---|---|---|
| `SARVAM_API_KEY` | – | Sarvam key (dashboard.sarvam.ai) |
| `ELEVENLABS_API_KEY` | – | ElevenLabs key. Give it the permissions: Text to Speech, Speech to Text, Voices read + write |
| `STUDIO_ACCESS_CODE` | – | If set, visitors must type this code first (protects your credits) |
| `HOURLY_LIMIT` | 60 | Requests per visitor IP per hour (0 = no limit) |
| `MAX_UPLOAD_MB` | 20 | Largest audio upload |
| `ELEVENLABS_TTS_MODEL` | `eleven_v3` | v3 speaks Telugu; `eleven_flash_v2_5` is faster/cheaper |
| `SARVAM_TTS_MODEL` | `bulbul:v3` | |
| `SARVAM_STT_MODEL` | `saaras:v4` | |

## Deploy
On Render: **New → Blueprint →** this repo. The `devinventor-studio` service in `render.yaml`
runs this folder; type your API keys in the Render dashboard when asked.

## Limits to know
- Sarvam speech-to-text (this REST endpoint) takes clips up to about 30 seconds.
- Text to speech: up to 2,500 characters per request. Translate: up to 1,000.
- Only clone voices you own or have clear permission for (the form asks for this).

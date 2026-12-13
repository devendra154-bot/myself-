# Dev Inventor daily reel playbook

Each scheduled run follows this file. Owner: Dev Inventor (Instagram **@devinventor**).

## Schedule
- Every day: **1 reel**. Sunday: **2 reels** (two different topics).
- Delivery: email to **2465devendra@gmail.com** by **7:00 PM IST**.

## Design theme (one per week, automatic)
`make_reel.py` picks the week's theme from the IST date, so every reel in a Mon to Sun week shares one look. Do not override it unless asked.
| Week starting | Theme | Look |
|---|---|---|
| 14 Dec 2026 (+4n weeks) | `elegance` | deep midnight, champagne-gold accents, Playfair serif titles, gold rules (classic) |
| 21 Dec 2026 (+4n) | `neon` | teal/blue glow, glass cards, gradient keywords (Calling Agent edit style) |
| 28 Dec 2026 (+4n) | `paper` | cream editorial paper, ink serif headlines, red accent, offset shadows |
| 04 Jan 2027 (+4n) | `grid` | dark grid, yellow mono chips (reference reels style) |
Within the week, vary the layouts (presets and custom html) from reel to reel so no two reels look identical.

## Topic rotation (IST weekday)
| Day | Reel |
|---|---|
| Mon | New / trending **AI tool** spotlight (what it is, 3 uses, how to start) |
| Tue | **AI concept** explained simply: LLM, MCP, RAG, AI agents, tokens, prompts, fine-tuning, context window, embeddings, multimodal... |
| Wed | **ECE** content: IoT, embedded, ESP32/Arduino, sensors, VLSI, signals, PCB, 5G, project ideas |
| Thu | Viral **AI hack / prompt technique** students can copy today |
| Fri | **New tech** news of the week, made simple |
| Sat | **ECE career / project** ideas, or AI for engineering students |
| Sun | Reel 1: AI concept explainer. Reel 2: trending AI tool or AI hack |

Research what is trending in the **last 7 days** (WebSearch) and verify facts from at least one primary source (official blog or docs). Check `history.json` and **never repeat a topic** already made.

## Script rules (scripts/<date>-<slug>.json, see scripts/sample_what_is_mcp.json)
- 35 to 55 s, 6 to 9 scenes, one idea per scene, about 4 to 6 s each.
- **Scene 1 = hook**: a question, shock stat or "3 mistakes" style hook in the first 2 s.
- `voice`: **Tenglish**. Write Telugu in Telugu script, with English tech words in English (e.g. `MCP అంటే Model Context Protocol`). Casual, punchy, friend-to-friend ("భాయ్"). Use the `[excited]` tag only on the hook and the CTA. Keep the **total voice text at 900 characters or less** (ElevenLabs Starter: 40k chars a month).
- `caption`: **English only** (never Tanglish). Short, mark 1 to 3 key words with `*word*`.
- `label`: short mono chip (e.g. `AI 101`, `HACK #2`, `ROUND 1`, `RECAP`). `title`: English, 2 to 6 words, one `*keyword*` in yellow.
- Visuals: use presets (`emoji`, `hook`, `vs`, `list` (+`strike`), `steps`, `big` (+`count`), `chat`, `terminal`, `hub`, `cta`) or a custom `html` string using the template classes (`panel`, `chip y|g|r|b|p|c|fy|fg`, `em e1|e2|e3`, `row`, `col`, `txt`, `small`, `big`, `bubble me|ai`, `vsb`, `term`, `li`, `node`, `arr`, `sq`) with `data-a="pop|up|left|right|fade|slam|shake|float|pulse"` on each element that should animate in. Vary visuals: no two neighbouring scenes use the same preset.
- **Last scene is always `"preset":"cta"`** ending with "... Dev Inventor ని follow అవ్వండి!" (the engine adds one if missing).
- Brand **only Dev Inventor**. Never mention or show other creators/brands (e.g. mentiby).
- Also fill `post_caption` (English, 2 to 4 lines, ends with "Follow @devinventor ...") and 10 to 14 `hashtags`.

## Build and check
```
python3 reel-factory/make_reel.py reel-factory/scripts/<file>.json --out reel-factory/out
```
Then extract 6 to 8 frames (ffmpeg) into a contact sheet and look at it: text must not overlap or overflow, and captions must be readable. Fix and re-render if needed. Output must be under 23 MB (the script re-encodes automatically).

## Deliver
Gmail `send_message` to 2465devendra@gmail.com:
- Subject: `🎬 Dev Inventor Reel: <title> (<DD Mon>)` (Sunday: `Reel 1/2`, `Reel 2/2`; both reels may go in one email if under 25 MB).
- Body: topic, why it is trending, the post caption and hashtags (ready to paste), and the sources used.
- Attachments: the `.mp4` and `cover.jpg` (file reference `sha256:<hex>:<absolute path>`).

Finally append `{date, slug, title, topic_type}` to `history.json`, commit the script and history (not `out/`) and push.

# Daily 7 PM reel run for @devinventor2010 (Instagram account id 17841438668007868)

The owner makes one reel every evening (plus bonus reels on big viral AI/tech news) WITHOUT asking, but NEVER posts it. The owner approves each video by email review and posts it from the dashboard's "Approve & post" button.

## Setup (fresh container)
1. `git fetch origin claude/eloquent-gauss-27ecjw && git checkout claude/eloquent-gauss-27ecjw`
2. `cd reelgen && npm install --silent`

## Pick today's reel (date = today in Asia/Kolkata)
- Dashboard artifact slug `1a1179a0-fa42-4edd-8dc3-0816e65a391a` (claude-artifacts db tools):
  - `days/<date>` = owner overrides (title, cap, template, tone, lang, url, posted). If `posted` is set, skip. If `url` is set, the video is already made: skip making it, just send the approval email if not sent.
  - `plan/<date>` = refilled plan; `plan/<date>-ece` = ECE reel (13:00 slot, every 2 days).
  - `auto/templates` = {chosen:[ids]} templates to prefer; `auto/settings` = aPost/aReply/rules/prompt.
- Days 2026-12-19 .. 2027-01-17 have full scripts in `reelgen/content/days.json` (field `date`).
- If the db tools are missing, use days.json only.
- Refill (owner's rule): the dashboard has 72 styles and 72 video ideas. When fewer than 7 planned days are left, write 30 new AI-tools days to `plan/<date>` like the existing ones. If the owner wrote topics in `auto/settings.prompt` or sent new ideas, use those first.

## Trending first (owner's rule, every run)
The timetable is only a fallback. FIRST search the web for AI/tech news from the last 24 h: new AI tools, big launches and updates (e.g. ChatGPT Skydive), viral AI hacks, popular trending tools. If something is trending, make today's reel on it (move the planned topic to the next free day via `days/<key>.date`). Skip topics already in reel-factory/history.json or in the dashboard's recent posts (`ig/live.media` captions). Only when nothing is trending, make the planned topic.

## Make the reel
- Write a day entry like days.json: scenes with `v` = voice in Telugu script mixed with English tech words (Tanglish), 25–45 s, teacher/explainer tone. If lang is "hi", write Hinglish in English letters and set `"lang":"hi"`.
- Captions are generated automatically in English letters; the follow line is added automatically.
- Template: day override, else a chosen template, else the weekly default.
- Render: `python3 build.py <days json> <day n>` -> `out/day-NN.mp4`. Check one frame visually before uploading.

## Send for approval (do NOT post to Instagram)
1. `URL=$(auto/upload.sh out/day-NN.mp4 <date>.mp4)`
2. Save `days/<key>` in the dashboard db: url = URL, cap = final caption with hashtags (English letters). The dashboard then shows it as Ready.
3. Gmail `send_message` to 2465devendra@gmail.com, subject "Approve today's reel: <title>". htmlBody (simple inline-styled HTML):
   - title, date, "Goes live only after you approve"
   - a "▶ Watch video" link to URL
   - the full caption + hashtags in a box
   - a big orange button (a link styled as a button: background #ff7a1a, white bold text, padding 16px 28px, border-radius 12px) "✅ Approve & post on Instagram" -> https://claude.ai/artifact/4DhnTcML7wbuRS58DvGHc5#approve=<key>
   - one line: "The button opens your dashboard; tap 'Approve & post' to confirm; it goes live at the next Meta sync (every 12 hours: about 8:45 AM and 8:45 PM IST). Don't want it? Just ignore this email."
4. If the db tools are missing, still send the email with the video link and caption.

## Instagram = official Meta API (Windsor is no longer used)
- Stats, comment replies and posting go through the Meta API (graph.facebook.com; the proxy adds the token).
- This daily run never posts. Posting happens only after the owner taps "Approve & post" (dashboard or email button), which queues `queue/post_<key>`; the Meta sync (every 12 hours, about 8:45 AM and 8:45 PM IST) task (auto/META_SYNC.md) publishes it.
- If Meta calls fail (token removed/expired), still email the reel to 2465devendra@gmail.com with the video link, caption and hashtags so the owner can post from the Instagram app.

## Comments
The owner replies to comments manually (to save credits). Do not reply to comments.

Keep token and ElevenLabs use small: one voice render per scene, no re-renders unless broken.

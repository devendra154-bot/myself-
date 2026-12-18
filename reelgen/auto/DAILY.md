# Daily 7 PM reel run for @devinventor2010 (Instagram account id 17841438668007868)

The owner approved: make and post one reel every evening at 7 PM IST, plus bonus reels on big viral AI/tech news, without asking.

## Setup (fresh container)
1. `git fetch origin claude/eloquent-gauss-27ecjw && git checkout claude/eloquent-gauss-27ecjw`
2. `cd reelgen && npm install --silent`

## Pick today's reel (date = today in Asia/Kolkata)
- Dashboard artifact slug `1a1179a0-fa42-4edd-8dc3-0816e65a391a` (claude-artifacts db tools):
  - `days/<date>` = owner overrides (title, cap, template, tone, lang, url, posted). If `posted` is set, skip. If `url` is set, post that video as-is.
  - `plan/<date>` = refilled plan; `plan/<date>-ece` = ECE reel (13:00 slot, every 2 days).
  - `auto/templates` = {chosen:[ids]} templates to prefer; `auto/settings` = aPost/aReply/rules/prompt.
- Days 2026-12-19 .. 2027-01-17 have full scripts in `reelgen/content/days.json` (field `date`).
- If the db tools are missing, use days.json only.
- If the month after the plan has no content, write 30 new AI-tools days to `plan/<date>` like the existing ones.

## Viral check (every run)
Search the web for AI/tech launches or viral AI hacks from the last 24 h. If something is clearly big, make that the reel today (move the planned topic to the next free day via `days/<key>.date`).

## Make the reel
- Write a day entry like days.json: scenes with `v` = voice in Telugu script mixed with English tech words (Tanglish), 25–45 s, teacher/explainer tone. If lang is "hi", write Hinglish in English letters and set `"lang":"hi"`.
- Captions are generated automatically in English letters; the follow line is added automatically.
- Template: day override, else a chosen template, else the weekly default.
- Render: `python3 build.py <days json> <day n>` -> `out/day-NN.mp4`. Check one frame visually before posting.

## Post
1. `URL=$(auto/upload.sh out/day-NN.mp4 <date>.mp4)`
2. Windsor `instagram_create_video_post`: account 17841438668007868, video_url URL, caption = postCaption (English letters + hashtags), share_to_feed true, is_ai_generated true.
3. Save `days/<key>`: url, posted {at, id}. Never post the same date twice.

## Comments (if aReply)
Read the last 24 h comments (Windsor get_data instagram comment fields) and reply with `instagram_reply_to_comment` using the keyword rules, else a short friendly Tanglish reply in English letters. Skip spam and anything already replied to.

Keep token and ElevenLabs use small: one voice render per scene, no re-renders unless broken.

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
- If the month after the plan has no content, write 30 new AI-tools days to `plan/<date>` like the existing ones.

## Viral check (every run)
Search the web for AI/tech launches or viral AI hacks from the last 24 h. If something is clearly big, make that the reel today (move the planned topic to the next free day via `days/<key>.date`).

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
   - one line: "The button opens your dashboard; tap 'Approve & post now' to confirm. Don't want it? Just ignore this email."
4. If the db tools are missing, still send the email with the video link and caption.

## When the Windsor trial ends (owner's rule)
Windsor is on a free 30-day Trial. When it is over (Windsor `get_current_user` shows the plan is not paid and the trial has expired, or Windsor calls fail with a plan/limit error):
- Do NOT use Windsor at all (no posting, no comment replies).
- Only email the reel to 2465devendra@gmail.com: the video link (downloadable), the caption and hashtags ready to copy, and the thumbnail if one exists, so the owner can post it from the Instagram app.

## Comments (if aReply)
Read the last 24 h comments (Windsor get_data instagram comment fields) and reply with `instagram_reply_to_comment` using the keyword rules, else a short friendly Tanglish reply in English letters. Skip spam and anything already replied to.

Keep token and ElevenLabs use small: one voice render per scene, no re-renders unless broken.

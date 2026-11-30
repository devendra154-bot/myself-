# Day 01 / 30: AI vs ML vs Deep Learning vs GenAI

DevInventor · 30 Days of AI Concepts · Reel 1

- **Video:** `day01-ai-vs-ml-vs-dl-vs-genai-tenglish.mp4` (1080×1920, 30 fps, about 35 s, Tenglish AI voice from Sarvam Bulbul v3 "Shubh", word-synced Tenglish captions)
- **Style:** dark neon, matching the DevInventor "You're using AI wrong" carousel

## Script: Tenglish voiceover + captions

The voice speaks Telugu with English tech words (Sarvam Bulbul v3 "Shubh", te-IN). Captions are the same lines in English letters.

| Time | Voiceover (caption text) | On screen |
|---|---|---|
| 0:00 | "AI, Machine Learning, Deep Learning, GenAI. Ivanni okkatena?" | **Hook.** 4 glowing chips pop in as each term is spoken, then "Okkatena?" |
| 0:03 | "Kaadu. Veetini circles lopala circles la oohinchukondi." | "Kaadu." stamp. The chips fly into the center and 4 nested rings draw in |
| 0:06 | "AI ante biggest circle. Manishi laaga aalochinche ye machine aina, chess bot laaga." | The AI ring glows. **Card 01:** a chessboard where the AI piece captures |
| 0:10 | "Daani lopala, Machine Learning. Idi data nunchi patterns nerchukuntundi, Netflix mee next show suggest chesinattu." | The ML ring grows. **Card 02:** "For you" tiles plus a "98% match" badge |
| 0:17 | "Daani lopala, Deep Learning. Chala layers unna neural networks, mee phone lo face unlock laaga." | The DL ring grows. **Card 03:** a neural network lights up, then "FACE ✓" |
| 0:22 | "Center lo, Generative AI. Idi kotha text, images, code create chestundi, ChatGPT laaga." | The GenAI core pops. **Card 04:** Text, Image and Code outputs |
| 0:27 | "Ante prathi GenAI, AI ne. Kaani prathi AI, GenAI kaadu." | A ripple runs outward. ✓ "Every GenAI is AI", ✗ "Not every AI is GenAI" |
| 0:30 | "Day two: LLM ante enti? Miss avvakunda DevInventor ni follow avvandi." | **End card:** "Up next · Day 02", "What is an LLM?", "Follow DevInventor" |

The English version of the voice and timeline is kept in `en/`.

## UI/UX decisions
- **Instagram safe zones:** the header sits below the top overlay, captions sit at y≈1440–1590, and the bottom ~330 px stays clear of the caption, username and buttons Instagram draws on top.
- **One idea per screen:** each layer has one color, one ring, one card and one example.
- **A consistent color system:** AI is cyan, ML is blue, DL is violet and GenAI is pink. Captions color keywords the same way, so viewers learn the mapping without being told.
- **Progressive disclosure:** a quick overview of all rings, then each layer rebuilt one by one. This builds the mental model.
- **Cards as mini product UIs** (chessboard, recommendations row, neural net, chat output). Viewers see what each idea does instead of reading a definition.
- **Karaoke captions:** 1–3 words at a time, with the spoken word highlighted in a pill. This helps people watching on mute.
- **Clear end-card hierarchy:** "Up next" (curiosity), headline (what's next), then one main action (Follow) and secondary actions (Save, Share).

## Instagram caption

```
AI, ML, Deep Learning, GenAI… ivanni okkatena? 🤔 Kaadu!

Circles lopala circles la oohinchukondi:
🔵 AI: machines that mimic human thinking (chess bot)
🔷 Machine Learning: learns patterns from data (Netflix recommendations)
🟣 Deep Learning: neural networks with many layers (face unlock)
🩷 Generative AI: creates new text, images & code (ChatGPT)

✅ Every GenAI is AI
❌ Not every AI is GenAI

📌 Day 01/30 of #30DaysOfAI with DevInventor
🔖 Save this so you never mix them up again
➕ Follow for Day 02: What is an LLM?
```

## Hashtags (paste in caption or first comment)

```
#30DaysOfAI #ArtificialIntelligence #MachineLearning #DeepLearning #GenerativeAI #GenAI #AIExplained #LearnAI #AIForBeginners #TechExplained #ChatGPT #NeuralNetworks #DataScience #TechReels #TeluguTech #TeluguReels #DevInventor
```

## Posting tips
- **Cover frame:** choose the frame at about 0:06 (all four rings plus labels) as the reel cover.
- **Music:** the reel has voice plus subtle whoosh and pop effects. If you add trending audio in Instagram, keep it at 10–15% so the voice stays clear.
- **Pinned comment:** "Which one confused you the most before this? 👇"

## Rebuild
```
python3 build_timeline.py   # voice clips → timeline.json + audio/voice.wav
python3 build_audio.py      # + whoosh/pop SFX → audio/mix.wav
node render.js full         # frames (FRAMES=dir to choose output)
ffmpeg -framerate 30 -i <frames>/%05d.jpg -i audio/mix.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart day01-ai-vs-ml-vs-dl-vs-genai-tenglish.mp4
```

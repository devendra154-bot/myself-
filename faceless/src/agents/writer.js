// Kavya (Writer): turns a topic into a hook-first, scene-by-scene script.
const { ask, parseJSON } = require("../llm");

const LANGS = { te: "Telugu", hi: "Hindi", ta: "Tamil", kn: "Kannada", ml: "Malayalam", mr: "Marathi", en: "English" };

function prompt({ config, topic, bank }) {
  const lang = LANGS[config.channel.language] || config.channel.language;
  const n = config.writer.scenes;
  return `Write a ${config.writer.seconds}-second vertical short video (YouTube Shorts / Instagram Reels) for a faceless "${bank.label}" channel.
Topic: ${topic}
Language of narration and captions: ${lang}, the way people really speak it (English words like "brain", "SIP" are fine where natural).

Rules:
- Exactly ${n} scenes. Scene 1 is the HOOK: a question or shocking line that stops the scroll in under 3 seconds. No greetings.
- Scenes 2..${n - 1}: one idea each, simple words, a surprising detail or number in each.
- Scene ${n}: a short payoff plus this call to action: "${config.channel.cta}".
- "say": the narration for the voiceover, 1-2 short sentences (about ${Math.round(config.writer.seconds / n * 2.3)} words).
- "caption": 2-6 words shown big on screen, in ${lang}. Wrap the single most important word in *asterisks*.
- "emoji": 1-3 emojis that illustrate the scene (they are drawn large as the scene picture).
- Facts must be true. Don't invent statistics.

Reply as JSON:
{
  "title": "YouTube title in ${lang} + English mix, under 70 characters, with 1 emoji",
  "scenes": [{"say": "...", "caption": "...", "emoji": "..."}],
  "description": "2-3 line description in ${lang}",
  "hashtags": ["#shorts", "..."]
}`;
}

async function write({ config, topic, bank }) {
  const script = parseJSON(await ask(config.writer, prompt({ config, topic, bank })));
  if (!Array.isArray(script.scenes) || script.scenes.length < 2) throw new Error("the script came back without scenes");
  script.topic = topic;
  return script;
}

module.exports = { write, prompt };

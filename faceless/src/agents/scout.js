// Kiran (Scout): picks the next topic for the niche.
// Order: a topic you typed > an LLM pick using today's Google Trends (if an LLM is set up) > the next unused topic in topics.json.
const path = require("path");
const fs = require("fs");
const { ROOT, readJSON } = require("../util");
const { ask, parseJSON } = require("../llm");

const HISTORY = path.join(ROOT, "output", "history.json");

async function trendingTitles(geo = "IN") {
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${geo}`);
    const xml = await res.text();
    return [...xml.matchAll(/<item>\s*<title>([^<]+)<\/title>/g)].map((m) => m[1]).slice(0, 20);
  } catch {
    return [];
  }
}

async function scout({ config, niche, topic, useTrends }) {
  if (topic) return { topic, source: "you" };

  const bank = readJSON(path.join(ROOT, "topics", "topics.json"), {})[niche];
  if (!bank) throw new Error(`No niche "${niche}" in topics/topics.json`);
  const used = new Set(readJSON(HISTORY, []).map((h) => h.topic));

  if (useTrends && config.writer.provider !== "manual") {
    const trends = await trendingTitles();
    const prompt = `You run a faceless ${bank.label} short-video channel for ${config.channel.language} speakers.
Today's Google Trends (India): ${trends.join("; ") || "unavailable"}.
Already covered: ${[...used].join("; ") || "nothing yet"}.
Suggest ONE new topic that fits the niche "${bank.label}", is evergreen or trending, and would make people stop scrolling.
Reply as JSON: {"topic": "...", "why": "..."}`;
    try {
      const pick = parseJSON(await ask(config.writer, prompt));
      return { topic: pick.topic, source: "trends", why: pick.why };
    } catch (e) {
      // fall through to the topic bank
    }
  }

  const next = bank.topics.find((t) => !used.has(t)) || bank.topics[Math.floor(Math.random() * bank.topics.length)];
  return { topic: next, source: "topic bank" };
}

function remember(entry) {
  fs.mkdirSync(path.dirname(HISTORY), { recursive: true });
  const all = readJSON(HISTORY, []);
  all.push(entry);
  fs.writeFileSync(HISTORY, JSON.stringify(all, null, 2));
}

module.exports = { scout, remember, HISTORY };

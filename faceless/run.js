#!/usr/bin/env node
// Faceless video factory: command line.
//   node run.js                          one video in the niche from config.json
//   node run.js --niche money-tips       another niche from topics/topics.json
//   node run.js --topic "Why cats purr"  your own topic
//   node run.js --count 5                five videos in a row
//   node run.js --trends                 let the scout pick from today's Google Trends
//   node run.js --script my.json         use a script you wrote (or got from a free chatbot)
//   node run.js --prompt "topic"         print the writer prompt to paste into ChatGPT / Gemini (free)
//   node run.js --youtube --instagram    also publish
//   node run.js --voice eleven           pick the voice provider for this run (edge | eleven | sarvam)
//   node run.js --stats                  views and likes of everything published
const path = require("path");
const { loadEnv, readJSON, ROOT } = require("./src/util");
loadEnv();
const { Team } = require("./src/team");
const { makeVideo, loadConfig } = require("./src/pipeline");

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const value = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };

async function main() {
  const config = loadConfig({ voice: value("voice") && { provider: value("voice") } });

  if (flag("stats")) {
    const { stats } = require("./src/agents/analyst");
    const s = await stats();
    console.log(`${s.made} videos made.`);
    console.table(s.rows);
    return;
  }

  if (flag("prompt")) {
    const { prompt } = require("./src/agents/writer");
    const niche = value("niche") || config.channel.niche;
    const bank = readJSON(path.join(ROOT, "topics", "topics.json"), {})[niche];
    console.log(prompt({ config, topic: value("prompt") || bank.topics[0], bank }));
    console.log("\n# Paste the reply into a file, e.g. my.json, then: node run.js --script my.json");
    return;
  }

  const count = parseInt(value("count") || "1", 10);
  for (let i = 0; i < count; i++) {
    const team = new Team();
    team.on("event", (e) => {
      if (e.type === "chat") console.log(`${e.time}  ${e.from} → ${e.to}: ${e.text}`);
    });
    const res = await makeVideo(team, {
      config,
      niche: value("niche"),
      topic: count === 1 ? value("topic") : undefined,
      scriptFile: value("script") && path.resolve(value("script")),
      trends: flag("trends"),
      youtube: flag("youtube") || undefined,
      instagram: flag("instagram") || undefined,
    });
    console.log(`\n✅ ${res.video}\n   thumbnail: ${res.thumbnail}\n   title: ${res.meta.title}\n`);
  }
}

main().catch((e) => { console.error(`\n❌ ${e.message}`); process.exit(1); });

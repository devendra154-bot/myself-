// Aadhya (Manager): runs the team from topic to finished (and optionally published) video.
const fs = require("fs");
const path = require("path");
const { ROOT, readJSON, slug } = require("./util");
const { scout, remember } = require("./agents/scout");
const { write } = require("./agents/writer");
const { voice } = require("./agents/voice");
const { visuals } = require("./agents/visuals");
const { edit } = require("./agents/editor");
const { packageMeta, uploadYouTube, uploadInstagram } = require("./agents/publisher");

function loadConfig(overrides = {}) {
  const config = readJSON(path.join(ROOT, "config.json"), null);
  if (!config) throw new Error("config.json is missing or not valid JSON");
  for (const [k, v] of Object.entries(overrides)) if (v !== undefined) Object.assign(config[k] ||= {}, v);
  return config;
}

// opts: { niche, topic, scriptFile, script, trends, youtube, instagram, config }
async function makeVideo(team, opts = {}) {
  const config = opts.config || loadConfig();
  const niche = opts.niche || config.channel.niche;
  const bank = readJSON(path.join(ROOT, "topics", "topics.json"), {})[niche];
  if (!bank) throw new Error(`Unknown niche "${niche}"`);

  team.set("aadhya", { status: "working", task: `new ${bank.label} video`, progress: 0 });
  team.say("aadhya", null, `New task: one ${bank.label} short. Let's go, team.`);

  let script = opts.script || (opts.scriptFile && readJSON(opts.scriptFile, null));
  if (opts.scriptFile && !script) throw new Error(`Could not read script file ${opts.scriptFile}`);

  const picked = script
    ? { topic: script.topic || script.title, source: "script file" }
    : await team.job("kiran", "find today's topic", () => scout({ config, niche, topic: opts.topic, useTrends: opts.trends }));
  team.say("kiran", "kavya", `Topic (${picked.source}): ${picked.topic}`);

  const dir = path.join(ROOT, "output", `${new Date().toISOString().slice(0, 10)}_${slug(picked.topic)}_${Date.now().toString(36).slice(-4)}`);
  fs.mkdirSync(dir, { recursive: true });

  if (!script) script = await team.job("kavya", "write the script with a strong hook", () => write({ config, topic: picked.topic, bank }));
  fs.writeFileSync(path.join(dir, "script.json"), JSON.stringify(script, null, 2));
  team.say("kavya", null, `Hook: "${script.scenes[0].say}"`);
  team.set("aadhya", { progress: 25 });

  // Voice and visuals don't depend on each other, so they work at the same time.
  const [voices, art] = await Promise.all([
    team.job("swathi", `record ${script.scenes.length} voice lines`, (p) => voice({ config, script, dir, progress: p })),
    team.job("ravi", `draw ${script.scenes.length} scenes + thumbnail`, (p) => visuals({ config, script, bank, dir, progress: p })),
  ]);
  team.set("aadhya", { progress: 60 });

  const video = await team.job("srinu", "edit with transitions, SFX and music", (p) => edit({ config, images: art.scenes, voices, dir, progress: p }));
  team.say("srinu", null, `Final video: ${video.seconds.toFixed(1)}s`);
  team.set("aadhya", { progress: 85 });

  const meta = await team.job("lakshmi", "write title, caption and hashtags", async () => packageMeta({ config, script, dir }));
  const record = { date: new Date().toISOString(), niche, topic: picked.topic, title: meta.title, folder: path.relative(ROOT, dir), seconds: video.seconds };

  const doYT = opts.youtube ?? config.publish.youtube;
  const doIG = opts.instagram ?? config.publish.instagram;
  if (doYT) record.youtube = await team.job("lakshmi", "upload to YouTube Shorts", () => uploadYouTube({ file: video.file, thumbnail: art.thumbnail, meta, privacy: config.publish.youtubePrivacy }));
  if (doIG) record.instagram = await team.job("lakshmi", "publish Instagram Reel", () => uploadInstagram({ file: video.file, meta }));

  await team.job("teja", "log this video for tracking", async () => remember(record));
  team.set("aadhya", { status: "done", progress: 100 });
  team.say("aadhya", null, `Video ready: ${path.relative(ROOT, video.file)}${record.youtube ? `  YouTube: ${record.youtube.url}` : ""}${record.instagram ? `  Instagram: ${record.instagram.url}` : ""}`);
  return { dir, video: video.file, thumbnail: art.thumbnail, meta, record };
}

module.exports = { makeVideo, loadConfig };

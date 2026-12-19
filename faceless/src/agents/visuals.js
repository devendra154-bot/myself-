// Ravi (Visuals): draws one 1080x1920 card per scene (big emoji art + caption), plus the thumbnail.
// Rendered with Chromium, so it costs nothing and works offline.
const fs = require("fs");
const path = require("path");
const { ROOT } = require("../util");

const FONT_DIR = path.join(ROOT, "assets", "fonts");
const font = (file) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(FONT_DIR, file)).toString("base64")}) format("woff2")`;

const CSS = () => `
@font-face { font-family: "Telugu Black"; src: ${font("noto-sans-telugu-telugu-900-normal.woff2")}; unicode-range: U+0C00-0C7F, U+200C-200D, U+25CC; }
@font-face { font-family: "Telugu Black"; src: ${font("noto-sans-telugu-latin-900-normal.woff2")}; }
@font-face { font-family: "Ramabhadra"; src: ${font("ramabhadra-telugu-400-normal.woff2")}; }
@font-face { font-family: "Anton"; src: ${font("anton-latin-400-normal.woff2")}; }
* { margin: 0; box-sizing: border-box; }
body { width: 1080px; height: 1920px; overflow: hidden; color: #fff;
  font-family: "Telugu Black", "Noto Color Emoji", sans-serif;
  background: radial-gradient(120% 80% at 50% 0%, #1f2550 0%, #0b0d1f 55%, #05060f 100%); }
.top { position: absolute; top: 150px; width: 100%; text-align: center; }
.label { font-size: 54px; letter-spacing: 3px; font-weight: 900; }
.count { margin-top: 18px; font-size: 44px; color: #fcd34d; font-weight: 900; }
.dots { display: flex; gap: 14px; justify-content: center; margin-top: 24px; }
.dots i { width: 44px; height: 10px; border-radius: 6px; background: #ffffff33; }
.dots i.on { background: #fcd34d; }
.art { position: absolute; top: 420px; left: 90px; width: 900px; height: 820px; border-radius: 56px;
  background: linear-gradient(160deg, var(--c1), var(--c2)); box-shadow: 0 40px 90px #0009, inset 0 0 0 4px #ffffff22;
  display: flex; align-items: center; justify-content: center; overflow: hidden; }
.art::before { content: ""; position: absolute; inset: -40%; background: radial-gradient(circle, #ffffff40 0%, transparent 55%); }
.emoji { position: relative; font-family: "Noto Color Emoji"; font-size: 330px; line-height: 1.1; text-align: center;
  filter: drop-shadow(0 26px 30px #0007); }
.emoji.many { font-size: 230px; }
.tag { position: absolute; left: 40px; bottom: 40px; background: #000c; padding: 14px 34px; border-radius: 40px; font-size: 40px; }
.caption { position: absolute; top: 1330px; left: 60px; right: 60px; text-align: center;
  font-size: 104px; line-height: 1.35; text-shadow: 0 8px 0 #000, 0 0 40px #000; }
.caption.long { font-size: 84px; }
.caption b { color: #fcd34d; }
.handle { position: absolute; bottom: 120px; width: 100%; text-align: center; font-size: 40px; color: #ffffffaa; }
/* thumbnail */
.thumb .art { top: 560px; }
.thumb .title { position: absolute; top: 150px; left: 60px; right: 60px; text-align: center; font-size: 112px; line-height: 1.3;
  color: #fcd34d; text-shadow: 0 10px 0 #000; }
.thumb .caption { top: 1440px; }
`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const highlight = (s) => esc(s).replace(/\*([^*]+)\*/g, "<b>$1</b>");
const plainLen = (s) => s.replace(/\*/g, "").length;

function sceneHTML({ scene, i, total, bank, handle }) {
  const emojiCount = [...new Intl.Segmenter().segment(scene.emoji || "")].length;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS()}</style></head>
<body style="--c1:${bank.colors[0]};--c2:${bank.colors[1]}">
  <div class="top">
    <div class="label">${esc(bank.label)}</div>
    <div class="dots">${Array.from({ length: total }, (_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div>
  </div>
  <div class="art"><div class="emoji ${emojiCount > 1 ? "many" : ""}">${esc(scene.emoji || "✨")}</div>
    ${i === 0 ? `<div class="tag">${esc(bank.labelLocal)}</div>` : ""}</div>
  <div class="caption ${plainLen(scene.caption) > 22 ? "long" : ""}">${highlight(scene.caption)}</div>
  <div class="handle">${esc(handle)}</div>
</body></html>`;
}

function thumbHTML({ script, bank }) {
  const hook = script.scenes[0];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS()}</style></head>
<body class="thumb" style="--c1:${bank.colors[0]};--c2:${bank.colors[1]}">
  <div class="title">${highlight(hook.caption)}</div>
  <div class="art"><div class="emoji">${esc(hook.emoji || "✨")}</div><div class="tag">${esc(bank.labelLocal)}</div></div>
  <div class="caption">${esc(bank.label)}</div>
</body></html>`;
}

async function visuals({ config, script, bank, dir, progress }) {
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const shots = [];
  try {
    const total = script.scenes.length;
    for (const [i, scene] of script.scenes.entries()) {
      await page.setContent(sceneHTML({ scene, i, total, bank, handle: config.channel.handle }));
      await page.evaluate(() => document.fonts.ready);
      const file = path.join(dir, `scene_${i}.png`);
      await page.screenshot({ path: file });
      shots.push(file);
      progress((i + 1) / (total + 1));
    }
    await page.setContent(thumbHTML({ script, bank }));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(dir, "thumbnail.png") });
  } finally {
    await browser.close();
  }
  return { scenes: shots, thumbnail: path.join(dir, "thumbnail.png") };
}

module.exports = { visuals };

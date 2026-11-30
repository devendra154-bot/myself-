// Render the reel: node render.js preview 1.0 5.5 ...   |   node render.js full
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const dir = __dirname, FPS = 30;
const SCRATCH = process.env.FRAMES || path.join(dir, '.frames');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace('__TIMELINE__', fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
fs.writeFileSync(path.join(dir, '_build.html'), html);
(async () => {
  const [mode, ...ts] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await page.goto('file://' + path.join(dir, '_build.html'));
  await page.evaluate(() => document.fonts.ready);
  if (errs.length) console.log('ERRORS:', errs);
  const END = await page.evaluate(() => window.END);
  if (mode === 'preview') {
    const out = process.env.PREVIEW || path.join(dir, '.preview'); fs.mkdirSync(out, { recursive: true });
    for (const t of ts) { await page.evaluate(t => renderAt(t), +t); await page.screenshot({ path: path.join(out, `t${t}.png`) }); }
  } else {
    fs.rmSync(SCRATCH, { recursive: true, force: true }); fs.mkdirSync(SCRATCH, { recursive: true });
    const n = Math.round(END * FPS);
    for (let f = 0; f < n; f++) {
      await page.evaluate(t => renderAt(t), f / FPS);
      await page.screenshot({ path: path.join(SCRATCH, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 94 });
      if (f % 150 === 0) console.log(`frame ${f}/${n}`);
    }
    console.log('frames done', n);
  }
  await browser.close();
})();

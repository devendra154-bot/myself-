// Usage: node render.js spec.json out.mp4 [preview times comma-separated]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
(async () => {
  const [specPath, out, preview] = process.argv.slice(2);
  const spec = fs.readFileSync(specPath, 'utf8'), WIDE = !!JSON.parse(spec).wide;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: WIDE ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error('PAGEERROR', e.message); process.exitCode = 2; });
  await page.addInitScript((s) => { window.SPEC = JSON.parse(s); }, spec);
  await page.goto('file://' + path.resolve(__dirname, WIDE ? 'long.html' : 'template.html'));
  await page.evaluate(() => window.__ready);
  await page.waitForTimeout(300);
  if (preview) {
    for (const t of preview.split(',').map(Number)) {
      await page.evaluate((t) => render(t), t);
      await page.screenshot({ path: `${out}_${t}.jpg`, type: 'jpeg', quality: 80 });
    }
  } else {
    const FPS = WIDE ? 24 : 30, total = await page.evaluate(() => window.TOTAL), N = Math.ceil(total * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', out]);
    for (let f = 0; f < N; f++) {
      await page.evaluate((t) => render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  }
  await browser.close();
})();

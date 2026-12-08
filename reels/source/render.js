// usage: node render.js reel1 preview t1,t2,...   |   node render.js reel1 full
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const [reel, mode = 'preview', times = ''] = process.argv.slice(2);
const FPS = 30;
(async () => {
  const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.text()); });
  await page.goto('file://' + path.join(__dirname, 'web/index.html') + '?reel=' + reel);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
  const info = await page.evaluate(() => ({ total: window.TOTAL, warn: window.WARN, cues: window.CUES }));
  if (info.warn.length) console.log('WARN', info.warn.join('\n'));
  fs.writeFileSync(`out/${reel}_cues.json`, JSON.stringify(info));
  if (mode === 'preview') {
    const ts = times === 'auto' ? await page.evaluate(() => TL.scenes.map(s => +(s.start + s.dur - .35).toFixed(2))) : times.split(',').map(Number);
    const shots=[]; for (const t of ts) { shots.push(`out/prev_${reel}_${t}.jpg`); await page.evaluate(t => window.seek(t), t); await page.screenshot({ path: `out/prev_${reel}_${t}.jpg`, type: 'jpeg', quality: 80 }); }
    require('child_process').execFileSync('ffmpeg', ['-v','error','-y', ...shots.flatMap(f=>['-i',f]), '-filter_complex', shots.map((_,i)=>`[${i}]`).join('')+`hstack=${shots.length},crop=iw:1300:0:180,scale=2400:-1`, `out/sheet_${reel}.jpg`]);
  } else {
    const n = Math.round(info.total * FPS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', `out/${reel}_video.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0; f < n; f++) {
      await page.evaluate(t => window.seek(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 300 === 0) console.log(reel, f, '/', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();

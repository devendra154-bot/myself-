// Renders work/video.html frame-by-frame with Playwright, then muxes with voice.wav.
// node render.js <work_dir> <out.mp4> [workers]      |   node render.js <work_dir> --stills t1,t2,...
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const [work, out, w = '4'] = process.argv.slice(2);
(async () => {
  const D = JSON.parse(fs.readFileSync(path.join(work, 'timeline.json')));
  const browser = await chromium.launch();
  const open = async () => { const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await p.goto('file://' + path.resolve(work, 'video.html')); await p.evaluate(() => document.fonts.ready); return p; };
  if (out === '--stills') {
    const p = await open();
    for (const t of w.split(',')) { await p.evaluate(t => seek(t), +t); await p.screenshot({ path: path.join(work, `still_${t}.png`) }); }
    return browser.close();
  }
  const N = Math.ceil(D.total * D.fps), W = +w, fdir = path.join(work, 'frames'); fs.mkdirSync(fdir, { recursive: true });
  let done = 0; const t0 = Date.now();
  await Promise.all([...Array(W)].map(async (_, k) => {
    const p = await open();
    for (let f = k; f < N; f += W) {
      await p.evaluate(t => seek(t), f / D.fps);
      await p.screenshot({ path: path.join(fdir, `f${String(f).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 90 });
      if (++done % 300 === 0) console.log(`${done}/${N} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }));
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(D.fps), '-i', path.join(fdir, 'f%06d.jpg'), '-i', path.join(work, 'voice.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-af', 'loudnorm=I=-14:TP=-1.5', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log('wrote', out);
})();

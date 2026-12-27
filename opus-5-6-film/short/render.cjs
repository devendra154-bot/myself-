// node short/render.cjs still 1,2.5 out_dir   |   node short/render.cjs film from to out.mp4
const { chromium } = require('playwright'), { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r)); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('console', m => m.type() === 'error' && console.log('[page]', m.text().slice(0, 600))); p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/short/`); await p.waitForFunction('window.READY||window.ERR', null, { timeout: 60000 });
  const shot = async f => Buffer.from((await p.evaluate(async f => { await renderFrame(f); return grab(); }, f)).split(',')[1], 'base64'), [, , mode, a, o, c] = process.argv;
  if (mode === 'still') { fs.mkdirSync(o, { recursive: true }); for (const t of a.split(',')) fs.writeFileSync(path.join(o, `t${(+t).toFixed(2).padStart(5, '0')}.jpg`), await shot(Math.round(t * 24))); }
  else { const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', c], { stdio: ['pipe', 'inherit', 'inherit'] }); for (let f = +a; f < +o; f++) { const d = await shot(f); if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)); } ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await b.close(); srv.close();
})();

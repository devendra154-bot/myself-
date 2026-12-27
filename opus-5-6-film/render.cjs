// node render.cjs still 3,8.5 out_dir [quality]   |   node render.cjs film [from] [to] [out.mp4]
const { chromium } = require('playwright'), { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => { if (m.type() === 'error' || /error/i.test(m.text())) console.log('[page]', m.text().slice(0, 1500)); }); p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/?lang=${process.env.FILM_LANG || 'en'}${process.argv[2] === 'shots' ? '&v=1' : ''}`); await p.waitForFunction('window.READY||window.ERR', null, { timeout: 120000 });
  const shot = async (f, q) => Buffer.from((await p.evaluate(([f, q]) => { renderFrame(f, q); return grab(); }, [f, q])).split(',')[1], 'base64');
  const [, , mode, a, o, c] = process.argv;
  if (mode === 'still') { fs.mkdirSync(o, { recursive: true }); for (const t of a.split(',')) { const s = Date.now(); fs.writeFileSync(path.join(o, `t${(+t).toFixed(2).padStart(5, '0')}.jpg`), await shot(Math.round(t * 24), +(c || 1))); console.log(t, Date.now() - s, 'ms'); } }
  else if (mode === 'shots') { // node render.cjs shots burst,city out_dir [quality] [every]: portrait shots as numbered JPEGs
    for (const n of a.split(',')) { const d = path.join(o, n); fs.mkdirSync(d, { recursive: true }); const len = await p.evaluate(n => SHOTS[n].len, n), st = +(process.argv[6] || 1);
      const [f0, f1] = (process.env.RANGE || `0:${len}`).split(':').map(Number); for (let f = f0; f < f1; f += st) fs.writeFileSync(path.join(d, String(f).padStart(4, '0') + '.jpg'), Buffer.from((await p.evaluate(([n, f, q]) => { renderShot(n, f, q); return grab(.93); }, [n, f, +(c || 1)])).split(',')[1], 'base64')); console.log(n, len, new Date().toISOString().slice(11, 19)); } }
  else { const from = +(a || 0), to = +(o || 1080), out = c || 'silent.mp4'; const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = from; f < to; f++) { const d = await shot(f, +(process.env.QUALITY ?? 1)); if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)); if (f % 24 === 0) console.log(f, new Date().toISOString().slice(11, 19)); } ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await b.close(); srv.close();
})();

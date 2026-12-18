// Renders one still per template from an existing spec (no voice / no credits): node gallery.js out/day-01.spec.json 7
const {chromium} = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const base = JSON.parse(fs.readFileSync(process.argv[2])); const t = +(process.argv[3] || 7);
  const styles = JSON.parse(fs.readFileSync(path.join(__dirname, 'styles.json'))); fs.mkdirSync(path.join(__dirname, 'out/gallery'), {recursive: true});
  const b = await chromium.launch();
  for (const s of styles.filter((x) => !process.argv[4] || process.argv[4].split(',').includes(x.id))) {
    const pg = await b.newPage({viewport: {width: 1080, height: 1920}});
    await pg.addInitScript((spec) => { window.SPEC = spec; }, {...base, theme: s});
    await pg.goto('file://' + path.join(__dirname, 'template.html')); await pg.evaluate(() => window.__ready); await pg.evaluate((t) => { window.render(t - 0.3); window.render(t); }, t);
    await pg.screenshot({path: path.join(__dirname, `out/gallery/${s.id}.jpg`), type: 'jpeg', quality: 80}); await pg.close();
  }
  await b.close();
})();

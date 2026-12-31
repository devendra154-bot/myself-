// End-to-end check of the less common screens: sizes, dark mode, camera problems, timeouts and broken links.
// Run it with: node test/browser/screens.mjs   (needs Chrome and an internet connection)

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CATCH_COPY, OUTPUT, copiedLink, openBrowser, sleep } from './harness.mjs';

const browser = await openBrowser(['--deny-permission-prompts', '--use-fake-device-for-media-stream']);

// Nothing sticks out sideways, every visible button is at least 44 px, and nothing is styled inline.
const LAYOUT = `(() => {
  const problems = [];
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 0) problems.push('scrolls sideways by ' + wide);
  for (const button of document.querySelectorAll('button')) {
    const box = button.getBoundingClientRect();
    if (box.width && (box.height < 44 || box.width < 44)) problems.push(button.textContent + ' is too small');
  }
  if (document.querySelector('[style]')) problems.push('inline style');
  return problems;
})()`;
const checkLayout = async (page) => assert.deepEqual(await page.run(LAYOUT), [], page.name);

// Contrast of every visible text against the nearest solid background behind it.
const CONTRAST = `(() => {
  const light = (color) => {
    const [r, g, b] = color.match(/[\\d.]+/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const low = [];
  for (const element of document.querySelectorAll('body *')) {
    if (element.closest('svg') || !element.checkVisibility()) continue;
    if (![...element.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    let back = element;
    while (back && /rgba\\(.*, 0\\)|transparent/.test(getComputedStyle(back).backgroundColor)) back = back.parentElement;
    const [a, b] = [light(getComputedStyle(element).color), light(getComputedStyle(back ?? document.body).backgroundColor)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) low.push(element.textContent.trim().slice(0, 30) + ' ' + ratio.toFixed(2));
  }
  return low;
})()`;
const checkContrast = async (page) => assert.deepEqual(await page.run(CONTRAST), [], page.name);

async function part(what, steps) {
  try {
    await steps();
    console.log(`ok  ${what}`);
  } catch (error) {
    console.error(`FAILED  ${what}\n`, error);
    process.exitCode = 1;
  }
}

await Promise.all([
  part('a phone without a link is told to start on the laptop', async () => {
    const page = await browser.open('start', { width: 360, height: 740, touch: true });
    await page.view('start');
    await checkLayout(page);
    await checkContrast(page);
    await page.picture('phone-start');
    await page.click('host-here');
    await page.view('pair');
    await checkLayout(page);
    await page.picture('phone-code');
  }),

  part('a damaged link says so', async () => {
    const page = await browser.open('damaged', { width: 360, height: 740, touch: true, url: `${browser.base}#1.abc.def` });
    await page.view('notice');
    assert.match(await page.text('notice-title'), /not complete/);
    assert.equal(await page.run('location.hash'), '');
    await checkLayout(page);
  }),

  part('no answer for 15 seconds is explained', async () => {
    const link = `${browser.base}#1.${'A'.repeat(22)}.${'A'.repeat(43)}`;
    const page = await browser.open('alone', { width: 360, height: 740, touch: true, dark: true, url: link });
    await page.view('join');
    await page.until("document.getElementById('join-trouble').checkVisibility()", 20_000);
    assert.match(await page.text('join-trouble'), /not answering/);
    await checkLayout(page);
    await checkContrast(page);
    await page.picture('phone-trouble-dark');
  }),

  part('no direct path is explained on both sides', async () => {
    // Pages that can talk to the pairing service but never find each other.
    const noPath = 'const R = RTCPeerConnection; RTCPeerConnection = class extends R { addIceCandidate() { return Promise.resolve(); } constructor(c) { super({ ...c, iceTransportPolicy: "relay" }); } };';
    const laptop = await browser.open('nopath-laptop', { before: CATCH_COPY + noPath });
    await laptop.view('pair');
    const phone = await browser.open('nopath-phone', { width: 360, height: 740, touch: true, before: noPath, url: await copiedLink(laptop) });
    await Promise.all([[laptop, 'pair-trouble'], [phone, 'join-trouble']].map(async ([page, id]) => {
      await page.until(`document.getElementById('${id}').checkVisibility()`, 25_000);
      assert.match(await page.text(id), /same Wi-Fi.*hotspot/);
      await checkLayout(page);
    }));
    await laptop.picture('laptop-trouble');
  }),

  part('a link that breaks half way comes back and the file goes on where it stopped', async () => {
    // Cuts the connection once, after 15 MB, and counts what was sent.
    const cutOnce = `window.sent = 0;
      const links = [];
      const Real = RTCPeerConnection;
      RTCPeerConnection = class extends Real { constructor(c) { super(c); links.push(this); } };
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (data) {
        send.call(this, data);
        if (!data.byteLength) return;
        sent += data.byteLength;
        if (sent > 15e6 && !window.wasCut) { window.wasCut = true; links.at(-1).close(); }
      };`;
    const size = 60_000_000;
    const file = path.join(OUTPUT, 'long film.mov');
    fs.writeFileSync(file, crypto.randomBytes(size));
    const laptop = await browser.open('broken-laptop', { before: CATCH_COPY });
    await laptop.view('pair');
    const phone = await browser.open('broken-phone', { width: 360, height: 740, touch: true, before: cutOnce, url: await copiedLink(laptop) });
    await phone.room('Hand something');
    await phone.choose([file]);
    await phone.room('1 file ready');
    await phone.click('send');
    await laptop.until("document.getElementById('stage-title').textContent === '1 file landed'", 30_000);
    await phone.room('1 file landed');
    const { cut, sent } = await phone.run('({ cut: wasCut, sent })');
    assert.ok(cut && sent < size + 10_000_000, `sent ${sent}, so it started over`);
    await laptop.run("document.querySelector('#received-list .save').click()");
    const saved = path.join(laptop.downloads, 'long film.mov');
    for (let i = 0; i < 100 && !(fs.existsSync(saved) && fs.statSync(saved).size === size); i += 1) await sleep(100);
    assert.ok(fs.readFileSync(saved).equals(fs.readFileSync(file)), 'the file is different');
  }),

  part('dark mode, keyboard, blocked camera, harmless names', async () => {
    const laptop = await browser.open('dark-laptop', { dark: true, before: CATCH_COPY });
    await laptop.view('pair');
    const phone = await browser.open('dark-phone', { width: 360, height: 740, touch: true, dark: true, reduced: true, url: await copiedLink(laptop) });
    await phone.room('Hand something');
    await laptop.room('Hand something');
    await checkContrast(laptop);

    await phone.click('camera-on');
    await phone.until("document.getElementById('camera-problem').checkVisibility()");
    const words = await phone.text('camera-problem');
    assert.match(words, /blocked.*Use hand gestures again.*press Choose files\./);
    assert.ok(await phone.run("document.getElementById('camera-on').checkVisibility() && document.getElementById('choose').checkVisibility()"));

    // An SVG with a script in it, and a name that tries to be markup: both have to stay harmless text.
    const file = path.join(OUTPUT, 'a very long name that has to wrap somewhere on a small phone <img src=x onerror=alert(1)>.svg');
    fs.writeFileSync(file, '<svg xmlns="http://www.w3.org/2000/svg"><script>window.top.hacked=1</script></svg>');
    await laptop.choose([file]);
    await phone.room('has 1 file');
    assert.match(await phone.text('camera-problem'), /press Use hand gestures again\. Everything also works with buttons\.$/);
    await phone.picture('phone-problem-dark');
    await checkLayout(phone);
    await checkContrast(phone);

    await laptop.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.ok(await laptop.run("document.activeElement.matches('button, a')"));
    await laptop.click('send');
    await phone.room('1 file landed');
    assert.equal(await phone.run("document.querySelectorAll('#received-list img').length"), 0);
    assert.equal(await phone.run('window.hacked'), undefined);
    assert.equal(await laptop.run("document.activeElement.checkVisibility()"), true);
    await checkLayout(phone);
    await checkContrast(phone);
    await phone.picture('phone-landed-dark');
    await laptop.picture('laptop-dark');
  }),
]);
browser.close();

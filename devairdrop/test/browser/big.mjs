// End-to-end check of a file above 4 GB: it lands on the disk, not in memory, and carries on after a change of
// network, played here by cutting the direct link and letting the pairing line go silent, as a Wi-Fi switch does.
// Run it with: node test/browser/big.mjs [size in GB]   (needs Chrome, openssl, and free disk for four copies)

import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CATCH_COPY, OUTPUT, copiedLink, openBrowser, sleep } from './harness.mjs';

const size = Math.round(Number(process.argv[2] ?? 4.6) * 1e9);
const SWITCH = `
  const links = [], lines = [];
  const Peer = RTCPeerConnection;
  RTCPeerConnection = class extends Peer { constructor(c) { super(c); links.push(this); } };
  const Line = WebSocket;
  WebSocket = class extends Line {
    constructor(...a) { super(...a); lines.push(this); }
    send(data) { if (!this.silent) super.send(data); }
    set onmessage(f) { super.onmessage = (e) => { if (!this.silent) f(e); }; }
  };
  window.changeNetwork = () => { lines.forEach((l) => { l.silent = true; }); links.at(-1).close(); };`;
const hash = (file) => execSync(`openssl dgst -sha256 -r "${file}"`).toString().split(' ')[0];

const browser = await openBrowser();
const done = (what) => console.log(`ok  ${what}`);
try {
  const file = path.join(OUTPUT, 'long film.mp4');
  execSync(`head -c ${size} /dev/zero | openssl enc -aes-128-ctr -nosalt -K 00112233445566778899aabbccddeeff -iv ${Date.now().toString(16).padStart(32, '0')} > "${file}"`, { shell: '/bin/bash' });

  const laptop = await browser.open('laptop', { before: CATCH_COPY + SWITCH, own: false });
  await laptop.view('pair');
  const phone = await browser.open('phone', { width: 360, height: 740, touch: true, before: SWITCH, url: await copiedLink(laptop) });
  await phone.room('Hand something');
  await phone.choose([file]);
  await phone.room('1 file ready');
  await phone.until("document.getElementById('hotspot-hint').checkVisibility()");
  await phone.click('hotspot-toggle');
  assert.equal(await phone.run("document.querySelectorAll('#hotspot-steps li').length"), 3);
  assert.equal(await phone.run('document.documentElement.scrollWidth - innerWidth'), 0);
  await phone.picture('phone-hotspot');
  done('a big file brings up the hotspot, with the steps');

  await phone.click('send');
  const began = Date.now();
  await laptop.until("document.getElementById('progress').value >= 25", 120_000);
  await laptop.picture('laptop-big');
  await Promise.all([phone, laptop].map((page) => page.run('changeNetwork()')));
  const cut = Date.now();
  await phone.linked(false);
  await phone.linked(true).catch(() => phone.linked(true));
  console.log(`    linked again after ${((Date.now() - cut) / 1000).toFixed(1)} s`);
  await phone.until("document.getElementById('hotspot-status').textContent.startsWith('Linked again')");
  await laptop.until("document.getElementById('stage-title').textContent === '1 file landed'", 400_000);
  await phone.room('1 file landed');
  const seconds = (Date.now() - began) / 1000;
  console.log(`    ${(size / 1e9).toFixed(1)} GB in ${seconds.toFixed(0)} s, ${(size / 1e6 / seconds).toFixed(0)} MB a second`);
  done('it carries on after a change of network and lands');

  await laptop.click('hotspot-toggle');
  await laptop.picture('laptop-hotspot');
  const saved = path.join(laptop.downloads, 'long film.mp4');
  await laptop.run("document.querySelector('#received-list .save').click()");
  for (let i = 0; i < 900 && !(fs.existsSync(saved) && fs.statSync(saved).size === size); i += 1) await sleep(200);
  assert.equal(hash(saved), hash(file));
  done('saved, byte for byte equal');
  assert.deepEqual([...laptop.log, ...phone.log], []);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  browser.close();
}

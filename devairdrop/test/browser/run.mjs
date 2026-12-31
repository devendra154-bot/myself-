// End-to-end check with buttons only: two real browser pages pair through the real pairing service and send files.
// Run it with: node test/browser/run.mjs   (needs Chrome and an internet connection)

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CATCH_COPY, OUTPUT, copiedLink, openBrowser, sleep } from './harness.mjs';

const make = (name, size) => {
  const file = path.join(OUTPUT, name);
  fs.writeFileSync(file, crypto.randomBytes(size));
  return file;
};

async function saveAndCompare(page, originals) {
  const count = await page.run("document.querySelectorAll('#received-list .save').length");
  assert.equal(count, originals.length);
  for (let i = 0; i < count; i += 1) {
    const saved = path.join(page.downloads, path.basename(originals[i]));
    await page.run(`document.querySelectorAll('#received-list .save')[${i}].click()`);
    for (let tries = 0; tries < 100 && !fs.existsSync(saved); tries += 1) await sleep(100);
    await sleep(300);
    assert.ok(fs.readFileSync(saved).equals(fs.readFileSync(originals[i])), `${path.basename(saved)} is different`);
  }
}

const browser = await openBrowser();
const done = (what) => console.log(`ok  ${what}`);
try {
  const several = [make('beach day.jpg', 3_200_000), make('clip.mp4', 40_000_000), make('notes.txt', 37), make('empty.dat', 0)];
  const single = [make('plan.pdf', 500_123)];

  const laptop = await browser.open('laptop', { before: CATCH_COPY });
  await laptop.view('pair');
  await laptop.picture('laptop-code');
  const link = await copiedLink(laptop);
  const phone = await browser.open('phone', { width: 360, height: 740, touch: true, url: link });
  await phone.room('Hand something');
  await laptop.room('Hand something');
  assert.equal(await phone.run('location.hash'), '');
  await phone.picture('phone-idle');
  await laptop.picture('laptop-idle');
  done('pair, and the secret leaves the address bar');

  await phone.choose(several);
  await phone.room('4 files ready');
  await laptop.room('has 4 files');
  await phone.picture('phone-offered');
  await laptop.picture('laptop-offered');
  assert.equal(await laptop.run("document.querySelectorAll('#received-list li').length"), 0);
  await phone.click('send');
  await laptop.room('4 files landed');
  await phone.room('4 files landed');
  await laptop.picture('laptop-landed');
  await phone.picture('phone-sent');
  await saveAndCompare(laptop, several);
  done('phone to laptop: 4 files, byte for byte equal');

  await laptop.choose(single);
  await laptop.room('1 file ready');
  await laptop.click('send');
  await phone.room('1 file landed');
  await phone.picture('phone-landed');
  await saveAndCompare(phone, single);
  done('laptop to phone: 1 file, byte for byte equal');

  await phone.choose(single);
  await laptop.room('has 1 file');
  await phone.click('cancel');
  await laptop.until("document.getElementById('stage-note').textContent.includes('stayed on your phone')");
  assert.equal(await laptop.run("document.querySelectorAll('#received-list li').length"), 4);
  done('cancel');

  const second = await browser.open('second-phone', { width: 390, height: 800, touch: true, url: link });
  await second.view('notice');
  assert.match(await second.text('notice-title'), /already has a phone/);
  await second.picture('phone-refused');
  await laptop.linked(true);
  await second.close();
  done('a second phone is told to wait');

  await phone.call('Page.reload');
  await laptop.linked(false);
  await laptop.linked(true);
  await phone.room('Hand something');
  await laptop.call('Page.reload');
  await phone.linked(false);
  await phone.linked(true);
  await laptop.room('Hand something');
  done('either page can reload and links again');

  await phone.click('disconnect');
  await phone.view('notice');
  await laptop.view('pair');
  assert.notEqual(await copiedLink(laptop), link);
  done('disconnect makes a new code');

  assert.deepEqual([...laptop.log, ...phone.log], []);
  assert.ok(!browser.requests.some((file) => file.includes('vision') || file.includes('.task')));
  done('no errors, and nothing for the camera was loaded');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  browser.close();
}

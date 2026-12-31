// End-to-end check of the camera: a drawn hand opens and closes in front of Chrome's stand-in camera.
// Run it with: node test/browser/camera.mjs   (needs Chrome, ffmpeg and an internet connection)

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CATCH_COPY, OUTPUT, copiedLink, openBrowser } from './harness.mjs';

// Draws a hand on a 640 x 480 canvas, open or as a fist. Flat drawings are not recognised, so it has soft shading.
const DRAW = `(fist) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 480 });
  const c = canvas.getContext('2d');
  c.fillStyle = '#d8dcd6';
  c.fillRect(0, 0, 640, 480);
  c.translate(320, 300);
  c.scale(0.8, 0.8);
  c.translate(-320, -300);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.filter = 'blur(1.5px)';
  const rgb = (...parts) => 'rgb(' + parts.join(',') + ')';
  const line = (style, width, points) => {
    c.strokeStyle = style;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const limb = (points, width, shade = 0) => {
    for (let i = 0; i <= 10; i += 1) {
      const k = i / 10;
      const color = rgb(150 + 78 * k - shade, 98 + 78 * k - shade, 74 + 70 * k - shade);
      line(color, width * (1 - k * 0.75), points.map(([x, y]) => [x + i * 0.2 - 1, y]));
    }
  };
  const palm = () => {
    for (let i = 0; i <= 14; i += 1) {
      const k = i / 14;
      const e = 26 * k;
      c.fillStyle = rgb(165 + 63 * k, 112 + 64 * k, 88 + 56 * k);
      c.beginPath();
      c.moveTo(256 + e, 262 + e);
      c.quadraticCurveTo(320, 214 + e, 388 - e, 262 + e);
      c.quadraticCurveTo(398 - e, 340, 362 - e, 412 - e);
      c.quadraticCurveTo(320, 430 - e, 284 + e, 412 - e);
      c.quadraticCurveTo(246 + e, 350, 256 + e, 262 + e);
      c.fill();
    }
    c.strokeStyle = 'rgba(130, 78, 58, 0.6)';
    c.lineWidth = 3;
    for (const [x1, y1, x2, y2, x3, y3] of [
      [266, 316, 330, 300, 376, 286], [266, 322, 320, 334, 366, 344], [300, 280, 318, 340, 296, 404],
    ]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(x2, y2, x3, y3);
      c.stroke();
    }
  };
  const fingers = [[274, 268, -0.22, 122], [306, 252, -0.06, 146], [338, 254, 0.08, 134], [370, 270, 0.27, 104]];

  limb([[323, 520], [322, 400]], 92);
  if (fist) {
    palm();
    for (const [x, y] of fingers) {
      limb([[x, y - 8], [x, y + 58]], 36);
      limb([[x, y + 4], [x, y + 44]], 30, 14);
      line('rgba(110, 62, 46, 0.8)', 3, [[x - 13, y + 68], [x + 13, y + 68]]);
    }
    limb([[262, 372], [280, 344], [312, 330], [346, 334]], 38);
  } else {
    limb([[288, 384], [240, 326], [206, 276], [194, 248]], 40);
    const along = ([x, y, turn, length], k) => [x + Math.sin(turn) * length * k, y - Math.cos(turn) * length * k];
    for (const finger of fingers) limb([[finger[0], finger[1] + 14], along(finger, 0.5), along(finger, 1)], 36);
    palm();
    for (const finger of fingers) {
      for (const k of [0.12, 0.45, 0.72]) {
        const [x, y] = along(finger, k);
        line('rgba(130, 78, 58, 0.55)', 2.5, [[x - 12, y], [x + 12, y + 2]]);
      }
    }
  }
  return canvas.toDataURL('image/png');
}`;

function picture(name, data) {
  const file = path.join(OUTPUT, name);
  fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  return file;
}

function makeVideo(open, fist) {
  const video = path.join(OUTPUT, 'hand.mjpeg');
  const result = spawnSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-loop', '1', '-t', '3', '-i', open,
    '-loop', '1', '-t', '3', '-i', fist,
    '-filter_complex', '[0][1]concat=n=2,fps=20', '-pix_fmt', 'yuvj420p', '-q:v', '3', video,
  ]);
  assert.equal(result.status, 0, String(result.stderr));
  return video;
}

const artist = await openBrowser();
const easel = await artist.open('easel');
await easel.view('pair');
const video = makeVideo(
  picture('hand-open.png', await easel.run(`(${DRAW})(false)`)),
  picture('hand-fist.png', await easel.run(`(${DRAW})(true)`)),
);
artist.close();

const browser = await openBrowser([
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${video}`,
]);
const hand = (page, words) => page.until(`document.getElementById('hand-state').textContent === '${words}'`);
try {
  const laptop = await browser.open('camera-laptop', { before: CATCH_COPY });
  await laptop.view('pair');
  const clock = 'window.skipped = 0; const now = Date.now; Date.now = () => now() + window.skipped;';
  const phone = await browser.open('camera-phone', {
    width: 390, height: 800, touch: true, before: clock, url: await copiedLink(laptop),
  });
  await phone.room('Hand something');
  await laptop.room('Hand something');
  const file = path.join(OUTPUT, 'note.txt');
  fs.writeFileSync(file, 'hello');

  await phone.click('camera-on');
  await hand(phone, 'Open hand');
  await phone.picture('phone-camera');
  await hand(phone, 'Closed hand');
  console.log('ok  the camera sees an open and a closed hand');

  await phone.choose([file]);
  await phone.room('You are holding 1 file');
  await laptop.room('1 file in your hand');
  await phone.picture('phone-held');
  await laptop.picture('laptop-held');
  console.log('ok  closing the hand picks the file up');

  await phone.run('window.skipped = 30_000');
  await laptop.room('has 1 file');
  await phone.until("document.getElementById('stage-note').textContent.includes('30 seconds')");
  assert.equal(await laptop.run("document.querySelectorAll('#received-list li').length"), 0);
  await phone.room('You are holding 1 file');
  await laptop.room('1 file in your hand');
  console.log('ok  after 30 seconds the file goes back, and can be picked up again');

  await phone.click('camera-off');
  assert.equal(await phone.run("document.getElementById('video').srcObject"), null);
  await laptop.click('camera-on');
  await laptop.room('1 file landed');
  await phone.room('1 file landed');
  await laptop.picture('laptop-camera');
  console.log('ok  opening the hand puts it down');

  const failures = [...laptop.log, ...phone.log].filter((line) => !/odml\.pa|^INFO|GL Driver/.test(line));
  assert.deepEqual(failures, []); // The library's usage reports to Google are blocked on purpose.
  console.log('ok  no errors');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  browser.close();
}

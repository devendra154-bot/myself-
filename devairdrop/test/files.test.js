import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_NAME, countFiles, formatSize, freeName, sanitizeName, sanitizeType, shortType } from '../js/names.js';
import { LIMITS, MAX_CHUNK, MAX_FRAME, createJoiner, decodeChunk, encodeChunk, parseMessage, splitText } from '../js/protocol.js';
import { Inbox, offsetsFit, pump } from '../js/pipes.js';
import { start } from '../js/transfer.js';
import { cameraWords, panelWords, troubleWords } from '../js/words.js';

test('file names are made safe', () => {
  const cases = {
    'photo.jpg': 'photo.jpg',
    'Été à Paris.png': 'Été à Paris.png',
    '../../etc/passwd': 'passwd',
    'C:\\Windows\\a.exe': 'a.exe',
    '.bashrc': 'bashrc',
    '...': 'file',
    '': 'file',
    'a<b>:"|?*.txt': 'a_b______.txt',
    'CON.txt': '_CON.txt',
    'lpt1': '_lpt1',
    'evil\u202Egpj.exe': 'evilgpj.exe',
    'line\nbreak\u0000.txt': 'linebreak.txt',
    'dot. ': 'dot',
  };
  for (const [raw, safe] of Object.entries(cases)) assert.equal(sanitizeName(raw), safe, JSON.stringify(raw));
  for (const junk of [null, undefined, 5, {}]) assert.equal(sanitizeName(junk), 'file');
  const long = sanitizeName(`${'x'.repeat(500)}.jpeg`);
  assert.equal(long.length, MAX_NAME);
  assert.ok(long.endsWith('.jpeg'));
  assert.equal(sanitizeName(sanitizeName('a<b>.txt')), sanitizeName('a<b>.txt'));
});

test('types are made safe', () => {
  assert.equal(sanitizeType('image/JPEG'), 'image/jpeg');
  for (const junk of ['', 'image', 'a/b;x=1', '<b>/x', null, `a/${'b'.repeat(200)}`]) {
    assert.equal(sanitizeType(junk), 'application/octet-stream');
  }
});

test('a taken name gets a number', async () => {
  const taken = new Set(['a.jpg', 'a (1).jpg', 'noending']);
  assert.equal(await freeName('b.jpg', (n) => taken.has(n)), 'b.jpg');
  assert.equal(await freeName('a.jpg', async (n) => taken.has(n)), 'a (2).jpg');
  assert.equal(await freeName('noending', (n) => taken.has(n)), 'noending (1)');
});

test('sizes and labels read well', () => {
  assert.deepEqual([0, 999, 1000, 999_600, 1_500_000, 25_000_000, 2_100_000_000].map(formatSize),
    ['0 B', '999 B', '1 KB', '1.0 MB', '1.5 MB', '25 MB', '2.1 GB']);
  assert.deepEqual([countFiles(1), countFiles(2)], ['1 file', '2 files']);
  assert.deepEqual([shortType('a.jpg'), shortType('README'), shortType('a.verylong')], ['JPG', 'FILE', 'FILE']);
});

test('messages are checked', () => {
  const parse = (m) => parseMessage(JSON.stringify(m));
  const file = { name: '../x.txt', type: 'text/plain', size: 3 };
  assert.deepEqual(parse({ t: 'offer', id: 1, phase: 'held', files: [file], extra: 1 }),
    { t: 'offer', id: 1, phase: 'held', files: [{ name: 'x.txt', type: 'text/plain', size: 3 }] });
  const offers = [
    { files: [] },
    { files: Array(LIMITS.files + 1).fill(file) },
    { files: [{ ...file, size: -1 }] },
    { files: [{ ...file, size: 1.5 }] },
    { files: [{ ...file, size: '3' }] },
    { files: [{ ...file, size: LIMITS.total }, file] },
    { files: 'x' },
    { files: [null] },
    { id: 0 },
    { id: 2 ** 32 },
    { phase: 'received' },
  ];
  for (const bad of offers) assert.equal(parse({ t: 'offer', id: 1, phase: 'offered', files: [file], ...bad }), null);
  assert.deepEqual(parse({ t: 'have', id: 1, got: [0, 5] }), { t: 'have', id: 1, got: [0, 5] });
  assert.equal(parse({ t: 'have', id: 1, got: [-1] }), null);
  assert.equal(parse({ t: 'open', id: 1 }), null);
  assert.deepEqual(parse({ t: 'bye', left: 'yes' }), { t: 'bye', left: false });
  for (const junk of ['', '{', 'null', '5', null]) assert.equal(parseMessage(junk), null);
});

test('chunks survive the trip and stay within 64 KB', () => {
  const bytes = crypto.getRandomValues(new Uint8Array(1000));
  const frame = encodeChunk(0xfffffff0, 299, 2 ** 31 - 5, bytes);
  assert.deepEqual(decodeChunk(frame.buffer), { id: 0xfffffff0, index: 299, offset: 2 ** 31 - 5, bytes });
  assert.equal(encodeChunk(1, 0, 0, new Uint8Array(MAX_CHUNK)).length, MAX_FRAME);
  assert.throws(() => encodeChunk(1, 0, 0, new Uint8Array(MAX_CHUNK + 1)));
  for (const junk of ['x', new ArrayBuffer(16), new ArrayBuffer(100), new ArrayBuffer(MAX_FRAME + 1)]) {
    assert.equal(decodeChunk(junk), null);
  }
});

test('long messages are cut up and put together again', () => {
  for (const text of ['', 'short', 'é'.repeat(12_000), 'x'.repeat(30_001)]) {
    const join = createJoiner();
    const results = splitText(text).map(join);
    assert.equal(results.pop(), text);
    assert.ok(results.every((r) => r === null));
  }
  const join = createJoiner();
  for (let i = 0; i < 100; i += 1) assert.equal(join(`+${'x'.repeat(12_000)}`), null);
});

test('the inbox takes chunks in order and refuses what does not belong', async () => {
  const inbox = new Inbox(5, [{ name: 'a', type: 'text/plain', size: 6 }, { name: 'b', type: 'text/plain', size: 0 }]);
  const chunk = (offset, text, extra) => ({ id: 5, index: 0, offset, bytes: new TextEncoder().encode(text), ...extra });
  assert.equal(inbox.accept(chunk(0, 'abc', { id: 6 })), 'bad');
  assert.equal(inbox.accept(chunk(0, 'abc', { index: 2 })), 'bad');
  assert.equal(inbox.accept(chunk(0, 'abc', { index: 1 })), 'bad');
  assert.equal(inbox.accept(chunk(4, 'abc')), 'bad');
  assert.equal(inbox.accept(chunk(3, 'def')), 'gap');
  assert.equal(inbox.accept(chunk(0, 'abc')), 'ok');
  assert.equal(inbox.accept(chunk(0, 'abc')), 'ok', 'repeats are harmless');
  assert.deepEqual([inbox.received, inbox.complete], [3, false]);
  assert.equal(inbox.accept(chunk(2, 'cdef')), 'ok', 'an overlap adds only what is new');
  assert.equal(inbox.complete, true);
  const [a, b] = await inbox.finish();
  assert.equal(await a.text(), 'abcdef');
  assert.equal(b.size, 0);
});

class FakeChannel extends EventTarget {
  readyState = 'open';
  bufferedAmount = 0;
  most = 0;
  frames = [];
  send(frame) {
    this.frames.push(frame.buffer);
    this.bufferedAmount += frame.length;
    this.most = Math.max(this.most, this.bufferedAmount);
    if (this.flushing) return;
    this.flushing = true;
    setTimeout(() => {
      this.flushing = false;
      this.bufferedAmount = 0;
      this.dispatchEvent(new Event('bufferedamountlow'));
    }, 1);
  }
}

test('pump and inbox: stop half way, resume from the received offsets, end up byte for byte equal', async () => {
  const blobs = [5_000_000, 0, 70_000].map((size) => new Blob([
    Uint8Array.from({ length: size }, (_, i) => (i * 31 + size) % 251),
  ]));
  const inbox = new Inbox(9, blobs.map((b, i) => ({ name: `f${i}`, type: 'a/b', size: b.size })));
  const first = new FakeChannel();
  assert.equal(await pump({ id: 9, files: blobs, got: inbox.got, channel: first, alive: () => first.frames.length < 40 }), false);
  first.frames.slice(0, 30).forEach((f) => assert.equal(inbox.accept(decodeChunk(f)), 'ok'));
  assert.ok(first.most <= 1024 * 1024 + MAX_FRAME, 'does not pile up data');

  const second = new FakeChannel();
  let shown = 0;
  const done = await pump({
    id: 9, files: blobs, got: [...inbox.got], channel: second, alive: () => true, onProgress: (n) => { shown = n; },
  });
  assert.equal(done, true);
  assert.ok(second.frames.length < 60, 'does not start from zero');
  second.frames.forEach((f) => assert.equal(inbox.accept(decodeChunk(f)), 'ok'));
  assert.ok(inbox.complete && shown === 5_070_000);
  const files = await inbox.finish();
  for (let i = 0; i < blobs.length; i += 1) {
    assert.deepEqual(Buffer.from(await files[i].arrayBuffer()), Buffer.from(await blobs[i].arrayBuffer()));
  }
});

test('offsets from the other side have to fit', () => {
  assert.equal(offsetsFit([{ size: 5 }], [5]), true);
  assert.equal(offsetsFit([{ size: 5 }], [6]), false);
  assert.equal(offsetsFit([{ size: 5 }], []), false);
});

test('every phase has a title, and at most one main button', () => {
  const files = [{ name: 'a.jpg', type: 'image/jpeg', size: 5 }];
  const context = { other: 'phone', self: 'laptop', camera: false, secondsLeft: 12 };
  for (const phase of ['idle', 'offered', 'held', 'dropped', 'received', 'cancelled']) {
    const out = panelWords({ ...start('send'), phase, files }, start('receive'), 'out', context);
    const incoming = panelWords(start('send'), { ...start('receive'), phase, files }, 'in', context);
    for (const words of [out, incoming]) {
      assert.ok(words.title && words.text);
      assert.ok(words.buttons.filter((id) => id !== 'cancel').length <= 1);
      assert.doesNotMatch(JSON.stringify(words), /undefined|1 files|\u2014/);
    }
  }
  const both = panelWords({ ...start('send'), phase: 'offered', files }, { ...start('receive'), phase: 'held', files }, 'out', context);
  assert.deepEqual(both.buttons, ['drop'], 'files in the hand go first');
});

test('help texts name what is wrong', () => {
  for (const problem of ['denied', 'none', 'busy', 'unsupported', 'failed']) {
    assert.match(cameraWords(problem, 'Send now'), /press Send now\.$/);
    assert.doesNotMatch(cameraWords(problem, ''), /undefined/);
  }
  const base = { role: 'joiner', status: 'connecting', trying: 14_000, online: true, heard: true, other: 'laptop' };
  assert.equal(troubleWords(base), '');
  assert.match(troubleWords({ ...base, trying: 15_000 }), /same Wi-Fi.*hotspot/);
  assert.match(troubleWords({ ...base, trying: 15_000, heard: false }), /not answering/);
  assert.match(troubleWords({ ...base, online: false }), /internet/);
  assert.equal(troubleWords({ ...base, status: 'up', trying: 0 }), '');
});

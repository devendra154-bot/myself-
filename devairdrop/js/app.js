// Ties everything to the page: which screen is showing, what the buttons do, and what is said out loud.

import { config } from '../config.js';
import { randomId } from './bytes.js';
import { createSecret, createTabId, forget, linkFor, readFragment, recall, remember } from './pairing.js';
import { Link } from './link.js';
import { LIMITS } from './protocol.js';
import { HOLD_MS, active, start, step } from './transfer.js';
import { Inbox, offsetsFit, pump } from './pipes.js';
import { countFiles, formatSize, sanitizeName, sanitizeType, shortType } from './names.js';
import { actionFor, createHandReader } from './gesture.js';
import { cameraProblem, startCamera } from './camera.js';
import { canShare, download, saveAll, share } from './save.js';
import { cameraWords, hotspotStatus, hotspotSteps, panelWords, subject, troubleWords } from './words.js';
import { DiskStore, MEMORY_LIMIT, MEMORY_MAX, capacity, hasDisk } from './disk.js';
import { BIG, createPace, isSlow, paceWords } from './pace.js';

const $ = (id) => document.getElementById(id);
const VIEWS = ['start', 'pair', 'join', 'notice', 'room'];

// State

let me = null; // { role, secret, id }
let link = null;
let notice = null; // { title, text, button, action }
let starting = false; // A phone without a link: explain first, connect to nothing.
let wasLinked = false;
let showCode = false;

let out = start('send');
let incoming = start('receive');
let last = 'out';
let outFiles = [];
let sentBytes = 0;
let pumpRun = 0;
let inbox = null;
let lastHave = 0;
let ackedBytes = 0;
let room = Math.min(LIMITS.total, MEMORY_LIMIT); // What this device can take in one go.
let otherRoom = LIMITS.total; // The same for the other device.
const pace = createPace();
let hotspot = { open: false, stage: 'before', hint: '' };
let otherId = '';
let pickNote = '';
let received = []; // { file, row, saved }
let landedStores = []; // Disk folders behind the files in the list.

let camera = null;
let cameraIssue = '';
let handSeen = 'none';
const handReader = createHandReader();

const names = () => (me?.role === 'joiner' ? { self: 'phone', other: 'laptop' } : { self: 'laptop', other: 'phone' });

// Pairing

function begin() {
  const missing = !globalThis.RTCPeerConnection || !globalThis.crypto?.subtle || !globalThis.WebSocket;
  const fragment = readFragment(location.hash);
  // Take the secret out of the address bar, the history and any screenshot right away.
  if (fragment) history.replaceState(null, '', location.pathname + location.search);
  if (missing) {
    notice = window.isSecureContext
      ? { title: 'This browser is too old', text: 'DevAirDrop needs a current version of Chrome, Edge, Firefox or Safari.' }
      : { title: 'This address is not secure', text: 'Open the page with https at the start of the address.' };
  } else if (fragment && !fragment.ok) {
    notice = { title: 'This link is not complete', text: 'Scan the code on your laptop again, or copy the whole link.' };
  } else if (fragment) {
    const before = recall();
    const same = before?.role === 'joiner' && before.secret.room === fragment.secret.room;
    connect({ role: 'joiner', secret: fragment.secret, id: same ? before.id : createTabId() });
  } else if (recall()) {
    connect(recall());
  } else if (matchMedia('(pointer: coarse) and (max-width: 640px)').matches) {
    starting = true;
  } else {
    connect({ role: 'host', secret: createSecret(), id: createTabId() });
  }
}

function connect(entry) {
  link?.close(true);
  me = entry;
  remember(me);
  notice = null;
  starting = false;
  wasLinked = false;
  showCode = false;
  otherId = '';
  const mine = new Link({
    ...me,
    config,
    onChange: () => { if (link === mine || !link) render(); },
    onUp: () => {
      wasLinked = true;
      showCode = false;
      if (hotspot.stage === 'switching') hotspot.stage = 'after';
      mine.say({ t: 'hi', who: me.id, out: active(out) ? out.id : 0, max: room });
      render();
    },
    onMessage: hear,
    onChunk: takeChunk,
    onBye: (left) => { if (left) otherSideLeft(); },
  });
  link = mine;
  if (me.role === 'host') drawCode();
  render();
}

function newCode() {
  resetTransfers();
  connect({ role: 'host', secret: createSecret(), id: createTabId() });
}

function leaveAsJoiner(title, text) {
  resetTransfers();
  link?.close(true);
  link = null;
  me = null;
  forget();
  notice = { title, text };
  render();
}

function disconnect() {
  if (me.role === 'host') newCode();
  else leaveAsJoiner('Disconnected', 'To connect again, scan the new code on your laptop.');
}

function otherSideLeft() {
  if (me.role === 'host') newCode();
  else leaveAsJoiner('Your laptop ended the link', 'To connect again, scan the new code it shows.');
}

function resetTransfers() {
  pumpRun += 1;
  out = start('send');
  incoming = start('receive');
  inbox?.discard();
  inbox = null;
  hotspot = { open: false, stage: 'before', hint: '' };
  outFiles = [];
  stopCamera();
  cameraIssue = '';
  releaseThumbs();
}

function drawCode() {
  const code = globalThis.qrcode(0, 'M');
  code.addData(linkFor(me.secret, location.href));
  code.make();
  const count = code.getModuleCount();
  let path = '';
  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) {
      if (code.isDark(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
    }
  }
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shape.setAttribute('d', path);
  shape.setAttribute('fill', '#14130f');
  $('qr').setAttribute('viewBox', `0 0 ${count + 8} ${count + 8}`);
  $('qr').setAttribute('shape-rendering', 'crispEdges');
  $('qr').replaceChildren(shape);
}

// Transfers

function changeOut(event) {
  const before = out;
  const result = step(out, event);
  out = result.state;
  for (const message of result.send) link?.say(message);
  if (out.phase !== before.phase || out.id !== before.id) {
    last = 'out';
    if (!active(out)) {
      pumpRun += 1;
      outFiles = [];
    }
    render();
  }
}

function changeIn(event) {
  const before = incoming;
  const result = step(incoming, event);
  incoming = result.state;
  for (const message of result.send) link?.say(message);
  if (incoming === before) return;
  if (incoming.files !== before.files) openInbox();
  if (incoming.phase !== before.phase || incoming.id !== before.id) {
    last = 'in';
    if (incoming.phase === 'held') handReader.reset(); // Only a hand opened from now on puts files down.
    if (incoming.phase === 'received') land();
    if (incoming.phase === 'cancelled') {
      inbox?.discard();
      inbox = null;
    }
    render();
  }
}

function openInbox() {
  inbox?.discard();
  const { id } = incoming;
  const total = incoming.files.reduce((sum, file) => sum + file.size, 0);
  const mine = new Inbox(id, incoming.files, {
    store: total > MEMORY_MAX && hasDisk() ? new DiskStore(id) : null,
    onAck: (n) => link?.say({ t: 'ack', id, n }),
    onFail: () => { if (inbox === mine) changeIn({ type: 'cancel', reason: 'space' }); },
  });
  inbox = mine;
}

async function measureRoom() {
  room = await capacity(LIMITS.total);
}

function hear(message) {
  const now = Date.now();
  if (message.t === 'hi') {
    if (otherId && otherId !== message.who) changeOut({ type: 'cancel', reason: 'changed' });
    otherId = message.who;
    otherRoom = message.max ?? LIMITS.total;
    changeIn({ type: 'peer-has', out: message.out });
    changeOut({ type: 'link' });
  } else if (message.t === 'offer') {
    changeIn({ type: 'peer', msg: message, now });
    if (active(incoming) && inbox.total > room && !inbox.received) {
      changeIn({ type: 'cancel', reason: 'space' });
    } else if (active(incoming)) {
      sayHave();
      checkComplete(); // Empty files are complete right away.
    }
  } else if (message.t === 'have') {
    if (message.id === out.id && active(out) && offsetsFit(outFiles, message.got)) sendFrom(message.got);
  } else if (message.t === 'ack') {
    if (message.id === out.id) ackedBytes = Math.max(ackedBytes, message.n);
  } else if (message.id === out.id) {
    changeOut({ type: 'peer', msg: message, now });
  } else if (message.id === incoming.id) {
    changeIn({ type: 'peer', msg: message, now });
  }
}

function pick(list) {
  const files = [...list];
  if (!files.length || !link) return;
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (files.length > LIMITS.files) {
    pickNote = `That is ${files.length} files. Choose up to ${LIMITS.files} at a time.`;
  } else if (total > LIMITS.total) {
    pickNote = `That is ${formatSize(total)}. Choose up to ${formatSize(LIMITS.total)} at a time.`;
  } else if (total > otherRoom) {
    pickNote = `That is ${formatSize(total)}. Your ${names().other} has room for ${formatSize(otherRoom)} at a time.`;
  } else if (active(out)) {
    pickNote = 'Send or cancel these files first.';
  } else {
    pickNote = '';
    outFiles = files;
    sentBytes = 0;
    ackedBytes = 0;
    if (total >= BIG && hotspot.stage !== 'after') {
      hotspot.hint = `${formatSize(total)} is a lot. If this Wi-Fi is slow, the hotspot helps.`;
    }
    const list = files.map((f) => ({ name: sanitizeName(f.name), type: sanitizeType(f.type), size: f.size }));
    makeThumbs(files);
    changeOut({ type: 'pick', id: randomId(), files: list });
    return;
  }
  render();
}

async function sendFrom(got) {
  pumpRun += 1;
  const run = pumpRun;
  const channel = link.dataChannel;
  if (!channel) return;
  ackedBytes = got.reduce((sum, n) => sum + n, 0);
  const alive = () => run === pumpRun && active(out) && link?.dataChannel === channel;
  try {
    await pump({
      id: out.id,
      files: outFiles,
      got,
      channel,
      alive,
      acked: () => ackedBytes,
      onProgress: (bytes) => { sentBytes = bytes; renderSoon(); },
    });
  } catch {
    // If the link broke, the next "have" starts this again. If not, the file itself was the problem.
    if (alive() && channel.readyState === 'open') changeOut({ type: 'cancel', reason: 'unreadable' });
  }
}

function sayHave() {
  lastHave = Date.now();
  link.say({ t: 'have', id: incoming.id, got: inbox.got });
}

function takeChunk(chunk) {
  if (!inbox || !active(incoming)) return;
  const verdict = inbox.accept(chunk);
  if (verdict === 'gap' && Date.now() - lastHave > 1000) sayHave();
  if (verdict !== 'ok') return;
  checkComplete();
  renderSoon();
}

function checkComplete() {
  const mine = inbox;
  if (!mine?.complete || mine.files === mine.landing) return;
  mine.landing = mine.files; // Only once.
  mine.finish().then((files) => {
    mine.ready = files;
    if (inbox === mine) changeIn({ type: 'complete' });
  }).catch(() => {
    if (inbox === mine) changeIn({ type: 'cancel', reason: 'broken' });
  });
}

function land() {
  const files = inbox.ready;
  if (inbox.store) landedStores.push(inbox.store);
  inbox = null;
  measureRoom();
  for (const file of files) addReceived(file);
  $('save-note').hidden = true;
}

// Received files

function addReceived(file) {
  const row = $('row').content.firstElementChild.cloneNode(true);
  const entry = { file, row, saved: false };
  row.querySelector('.kind').textContent = shortType(file.name);
  row.querySelector('.file-name').textContent = file.name;
  row.querySelector('.file-size').textContent = formatSize(file.size);
  const save = row.querySelector('.save');
  save.setAttribute('aria-label', `Save ${file.name}`);
  save.addEventListener('click', () => {
    download(file);
    markSaved([file]);
  });
  const send = row.querySelector('.share');
  send.hidden = !canShare([file]);
  send.setAttribute('aria-label', `Share ${file.name}`);
  send.addEventListener('click', async () => {
    const result = await share([file]);
    if (result === 'shared') markSaved([file]);
    if (result === 'failed') saveNote('Sharing did not work for this file. Use Save.');
  });
  received.push(entry);
  $('received-list').append(row);
}

function markSaved(files) {
  for (const entry of received) {
    if (!files.includes(entry.file)) continue;
    entry.saved = true;
    entry.row.querySelector('.file-size').textContent = `${formatSize(entry.file.size)}, saved`;
  }
}

function saveNote(text) {
  $('save-note').textContent = text;
  $('save-note').hidden = !text;
  announce(text);
}

async function saveEverything() {
  const button = $('save-all');
  button.disabled = true;
  try {
    const files = received.map((entry) => entry.file);
    const result = await saveAll(files);
    markSaved(result.saved);
    if (result.how === 'cancelled') return;
    if (result.how === 'folder' && result.saved.length < files.length) {
      saveNote(`${countFiles(files.length - result.saved.length)} could not be written to ${result.folder}. Use Save next to them.`);
    } else if (result.how === 'folder') {
      saveNote(`${countFiles(files.length)} saved in ${result.folder}.`);
    } else if (result.how === 'downloads') {
      saveNote('The files are in your downloads. If some are missing, allow several downloads and try again.');
    } else {
      saveNote(`${countFiles(files.length)} shared.`);
    }
  } finally {
    button.disabled = false;
  }
}

// Camera

async function useCamera() {
  if (camera) return;
  cameraIssue = '';
  handSeen = 'starting';
  handReader.reset();
  const mine = startCamera({
    video: $('video'),
    onPoints: readHand,
    onEnd: (error) => { if (camera === mine) cameraFailed(error); },
  });
  camera = mine;
  render();
  $('camera-off').focus();
  try {
    await mine.ready;
  } catch (error) {
    if (camera === mine) cameraFailed(error);
  }
}

function cameraFailed(error) {
  const hadFocus = $('preview').contains(document.activeElement);
  camera = null;
  cameraIssue = cameraProblem(error);
  render();
  announce($('camera-problem').textContent);
  if (hadFocus) $('camera-on').focus();
}

function stopCamera() {
  camera?.stop();
  camera = null;
}

function readHand(points, now) {
  const { pose, event } = handReader.push(points, now);
  const seen = points ? pose ?? 'none' : 'none';
  if (seen !== handSeen) {
    handSeen = seen;
    renderHand();
  }
  const about = subject(out, incoming, last);
  const action = actionFor(event, {
    canGrab: about === 'out' && out.phase === 'offered',
    canDrop: about === 'in' && incoming.phase === 'held',
  });
  if (action === 'grab') changeOut({ type: 'grab', now: Date.now() });
  if (action === 'drop') changeIn({ type: 'drop' });
}

// Drawing the page

let shownView = '';
let shownKey = '';
let soon = 0;

function renderSoon() {
  soon ||= setTimeout(render, 100);
}

function viewNow() {
  if (notice) return 'notice';
  if (starting) return 'start';
  if (link.status === 'busy') return 'notice';
  if (wasLinked && !showCode) return 'room';
  return me.role === 'host' ? 'pair' : 'join';
}

function render() {
  clearTimeout(soon);
  soon = 0;
  const view = viewNow();
  const { other } = names();
  const status = link?.status ?? 'none';
  const trouble = link
    ? troubleWords({ role: me.role, status, trying: link.trying, online: link.online, heard: link.heard, other })
    : '';

  if (view === 'notice') renderNotice();
  if (view === 'start') {
    // A long address may only wrap after a slash, so it stays easy to type over.
    const parts = (location.host + location.pathname).split(/(?<=\/)/);
    $('address').replaceChildren(...parts.flatMap((part) => [part, document.createElement('wbr')]));
  }
  if (view === 'pair') $('back-to-room').hidden = !wasLinked;
  if (view === 'room') {
    renderRoom(trouble);
    renderHotspot(status);
  }
  showText('pair-trouble', view === 'pair' ? trouble : '');
  showText('join-trouble', view === 'join' ? trouble : '');
  renderPill(status, other);
  $('disconnect').hidden = view !== 'room';
  $('received').hidden = !received.length;
  $('save-all').hidden = received.length < 2;
  for (const { row } of received) row.querySelector('.save').className = `save ${received.length < 2 ? 'main' : 'second'}`;
  keepAwake(status === 'up' && (active(out) || active(incoming)));

  for (const name of VIEWS) $(`view-${name}`).hidden = name !== view;
  const key = `${view} ${trouble} ${view === 'room' ? $('stage-title').textContent + $('stage-note').textContent : ''}`;
  if (key !== shownKey) {
    const heading = $(view === 'room' ? 'stage-title' : `${view}-title`);
    announce(`${heading.textContent}. ${view === 'room' ? $('stage-note').textContent : ''} ${trouble}`);
    // The button that was pressed may be gone. Keep the keyboard near the new content.
    const lost = document.activeElement === document.body || !document.activeElement?.checkVisibility?.();
    if (shownView && lost) heading.focus({ preventScroll: view === shownView });
  }
  shownKey = key;
  shownView = view;
}

function renderHotspot(status) {
  if (status !== 'up' && hotspot.open && hotspot.stage === 'before') hotspot.stage = 'switching';
  const steps = hotspotSteps(me.role);
  const list = $('hotspot-steps');
  if (list.dataset.role !== me.role) {
    list.dataset.role = me.role;
    list.replaceChildren(...steps.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  }
  $('hotspot-more').hidden = !hotspot.open;
  $('hotspot-toggle').setAttribute('aria-expanded', String(hotspot.open));
  $('hotspot-toggle').textContent = hotspot.open ? 'Hide the steps' : 'Use the phone\'s hotspot';
  showText('hotspot-hint', hotspot.hint);
  if (hotspot.open) showText('hotspot-status', hotspotStatus(hotspot.stage, link.trying));
}

function showText(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
  $(id).hidden = !text;
}

function announce(text) {
  $('announcer').textContent = text.trim();
}

function renderPill(status, other) {
  const words = {
    up: 'Linked',
    lost: 'Reconnecting',
    connecting: 'Connecting',
    busy: 'Not connected',
    waiting: me?.role === 'host' ? 'Waiting for your phone' : 'Connecting',
    offline: 'Going online',
    none: 'Not connected',
  };
  $('pill').dataset.state = status;
  if ($('pill-text').textContent !== words[status]) $('pill-text').textContent = words[status];
  $('pill-tail').textContent = status === 'up' ? ` to your ${other}` : '';
}

function renderNotice() {
  const words = notice ?? {
    title: 'This laptop already has a phone',
    text: 'Only one phone can connect at a time. Press Disconnect on the other phone. This page then connects by itself.',
  };
  $('notice-title').textContent = words.title;
  $('notice-text').textContent = words.text;
}

function renderRoom(trouble) {
  const about = subject(out, incoming, last);
  const state = about === 'in' ? incoming : out;
  const words = panelWords(out, incoming, last, {
    ...names(),
    camera: Boolean(camera),
    secondsLeft: Math.max(0, Math.ceil((HOLD_MS - (Date.now() - state.heldAt)) / 1000)),
  });
  showText('room-trouble', trouble);
  showText('stage-title', words.title);
  showText('stage-text', words.text);
  showText('stage-detail', words.detail ?? '');
  showText('stage-note', pickNote || words.note || '');

  const total = state.files.reduce((sum, file) => sum + file.size, 0);
  const done = about === 'in' ? inbox?.received ?? total : sentBytes;
  $('progress').hidden = !words.progress;
  $('progress').value = total ? Math.floor((done / total) * 100) : 100;
  if (words.progress && total && link.status === 'up') {
    const rate = pace.push(done, performance.now());
    showText('pace', paceWords(done, total, rate));
    if (isSlow(done, total, rate)) {
      hotspot.hint = hotspot.stage === 'after'
        ? 'This is slow for a hotspot. Keep the two devices close together.'
        : 'This will take a while here. The hotspot is often much faster, and files carry on after the change.';
    }
  } else {
    pace.reset(); // A pause or a broken link says nothing about the speed.
    if (!active(out) && !active(incoming)) hotspot.hint = '';
    showText('pace', '');
  }

  for (const id of ['drop', 'send', 'choose', 'cancel']) $(id).hidden = !words.buttons.includes(id);
  $('choose').textContent = words.chooseLabel ?? 'Choose files';
  $('choose').className = words.quietChoose ? 'second' : 'main';
  $('show-code').hidden = !(trouble && me.role === 'host');
  $('drag-hint').hidden = !(words.canDrag && matchMedia('(pointer: fine)').matches);

  const looks = {
    out: { offered: 'is-spread', held: 'is-closed', dropped: 'is-gone', received: 'is-gone' },
    in: { held: 'is-closed', dropped: 'is-spread', received: 'is-spread' },
  };
  $('stage').classList.remove('is-spread', 'is-closed', 'is-gone');
  const look = looks[about]?.[state.phase];
  if (look) $('stage').classList.add(look);
  if (state.files.length) dressCards(state.files, about === 'out' ? thumbs : []);

  $('camera-on').hidden = Boolean(camera);
  $('gesture-intro').hidden = Boolean(camera);
  $('preview').hidden = !camera;
  const button = ['drop', 'send', 'choose'].find((id) => !$(id).hidden);
  showText('camera-problem', cameraIssue ? cameraWords(cameraIssue, button ? $(button).textContent : '') : '');
  renderHand();
}

function renderHand() {
  const words = {
    starting: 'Starting the camera',
    none: 'Hold your hand up to the camera',
    open: 'Open hand',
    closed: 'Closed hand',
  };
  showText('hand-state', words[handSeen]);
}

// File cards

let thumbs = [];

function releaseThumbs() {
  for (const url of thumbs) if (url) URL.revokeObjectURL(url);
  thumbs = [];
}

/** Small pictures of the person's own photos. Received files are never opened, so those only show their type. */
function makeThumbs(files) {
  releaseThumbs();
  thumbs = files.slice(0, 3).map((file) => (
    file.type.startsWith('image/') && file.size < 30_000_000 ? URL.createObjectURL(file) : ''
  ));
}

function dressCards(files, pictures) {
  document.querySelectorAll('.card').forEach((card, i) => {
    const image = card.querySelector('img');
    const url = pictures[i] || '';
    card.classList.toggle('unused', !files[i]);
    if (files[i]) card.querySelector('span').textContent = shortType(files[i].name);
    if ((image.getAttribute('src') ?? '') === url) return;
    image.hidden = true;
    card.querySelector('span').hidden = false;
    if (url) image.src = url;
    else image.removeAttribute('src');
  });
}

for (const image of document.querySelectorAll('.card img')) {
  image.addEventListener('load', () => {
    image.hidden = false;
    image.nextElementSibling.hidden = true;
  });
}

// Keep the phone from going to sleep in the middle of a transfer.

let wakeLock = null;
let wakeWanted = false;

async function keepAwake(wanted) {
  if (wanted === wakeWanted && (!wanted || wakeLock)) return;
  wakeWanted = wanted;
  if (!wanted) {
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  } else if (!wakeLock && navigator.wakeLock && !document.hidden) {
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!wakeWanted || wakeLock) { lock.release().catch(() => {}); return; }
      wakeLock = lock;
      lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
    } catch { /* Not allowed, for example on low battery. */ }
  }
}

// Buttons and other input

$('host-here').addEventListener('click', () => connect({ role: 'host', secret: createSecret(), id: createTabId() }));
$('disconnect').addEventListener('click', disconnect);
$('back-to-room').addEventListener('click', () => { showCode = false; render(); });
$('show-code').addEventListener('click', () => { showCode = true; render(); });

$('copy-link').addEventListener('click', async () => {
  const address = linkFor(me.secret, location.href);
  try {
    await navigator.clipboard.writeText(address);
    $('copy-link').textContent = 'Link copied';
    announce('Link copied. Open it on your phone.');
    setTimeout(() => { $('copy-link').textContent = 'Copy the link instead'; }, 3000);
  } catch {
    $('copy-out').hidden = false;
    $('link-field').value = address;
    $('link-field').focus();
    $('link-field').select();
  }
});

$('choose').addEventListener('click', () => $('files').click());
$('files').addEventListener('change', () => {
  pick($('files').files);
  $('files').value = '';
});
$('send').addEventListener('click', () => { pickNote = ''; changeOut({ type: 'send-now' }); });
$('cancel').addEventListener('click', () => { pickNote = ''; changeOut({ type: 'cancel' }); });
$('drop').addEventListener('click', () => changeIn({ type: 'drop' }));

$('camera-on').addEventListener('click', useCamera);
$('camera-off').addEventListener('click', () => {
  stopCamera();
  render();
  $('camera-on').focus();
});

$('hotspot-toggle').addEventListener('click', () => {
  hotspot = { open: !hotspot.open, stage: 'before', hint: hotspot.hint };
  render();
});

$('save-all').addEventListener('click', saveEverything);
$('clear-list').addEventListener('click', () => {
  const unsaved = received.filter((entry) => !entry.saved).length;
  if (unsaved && !window.confirm(`${countFiles(unsaved)} not saved yet. Clear the list anyway?`)) return;
  received = [];
  // A download may still be copying from the disk, so the space is given back a little later.
  for (const store of landedStores.splice(0)) setTimeout(() => store.remove(), 600_000);
  $('received-list').replaceChildren();
  $('save-note').hidden = true;
  render();
  announce('List cleared.');
});

const carriesFiles = (event) => event.dataTransfer?.types.includes('Files');

window.addEventListener('dragover', (event) => {
  if (!carriesFiles(event)) return;
  event.preventDefault(); // Also keeps a missed drop from opening the file in this tab.
  $('stage').classList.add('dragging');
});
window.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) $('stage').classList.remove('dragging');
});
window.addEventListener('drop', (event) => {
  if (!carriesFiles(event)) return;
  event.preventDefault();
  $('stage').classList.remove('dragging');
  if (viewNow() !== 'room') return;
  const folder = [...event.dataTransfer.items].some((item) => item.webkitGetAsEntry?.()?.isDirectory);
  if (folder) {
    pickNote = 'Folders can\'t be sent. Drag the files inside it.';
    render();
  } else {
    pick(event.dataTransfer.files);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  link?.wake();
  render();
});
window.addEventListener('online', () => link?.wake());
navigator.connection?.addEventListener?.('change', () => link?.wake());
window.addEventListener('hashchange', () => { if (readFragment(location.hash)) location.reload(); });
window.addEventListener('pagehide', () => link?.close(false));
window.addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
window.addEventListener('beforeunload', (event) => {
  const busy = active(out) || incoming.phase === 'held' || incoming.phase === 'dropped';
  if (busy || received.some((entry) => !entry.saved)) event.preventDefault();
});

setInterval(() => {
  if (!link) return;
  changeOut({ type: 'tick', now: Date.now() });
  if (link.status !== 'up' || out.phase === 'held') render();
}, 1000);

measureRoom();
begin();
render();

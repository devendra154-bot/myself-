// Opens real browser pages for the end-to-end check: a tiny file server on a sub-path, and headless Chrome
// driven over its debugging connection. No packages needed. Everything it writes goes into test/browser/output/.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const APP = path.join(import.meta.dirname, '../..');
export const OUTPUT = path.join(import.meta.dirname, 'output');
const PREFIX = '/myself-/devairdrop/';
const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.wasm': 'application/wasm',
};

export const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function serve(requests) {
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    requests.push(pathname);
    const rest = pathname.startsWith(PREFIX) ? path.normalize(pathname.slice(PREFIX.length) || 'index.html') : '..';
    const file = path.join(APP, rest);
    if (rest.startsWith('..') || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => { server.listen(0, '127.0.0.1', () => resolve(server)); });
}

export async function openBrowser(flags = []) {
  const requests = [];
  const server = await serve(requests);
  const base = `http://localhost:${server.address().port}${PREFIX}`;
  fs.mkdirSync(OUTPUT, { recursive: true });
  const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
    '--headless=new', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0',
    `--user-data-dir=${fs.mkdtempSync(path.join(OUTPUT, 'profile-'))}`, ...flags, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((resolve) => {
    let text = '';
    chrome.stderr.on('data', (data) => {
      text += data;
      const found = text.match(/ws:\/\/\S+/);
      if (found) resolve(found[0]);
    });
  });
  const socket = new WebSocket(address);
  await new Promise((resolve) => { socket.onopen = resolve; });

  let lastId = 0;
  const waiting = new Map();
  const listeners = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) {
      listeners.forEach((listen) => listen(message));
      return;
    }
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  };
  const send = (method, params = {}, sessionId = undefined) => new Promise((resolve, reject) => {
    lastId += 1;
    waiting.set(lastId, { resolve, reject });
    socket.send(JSON.stringify({ id: lastId, method, params, sessionId }));
  });

  async function open(name, { width = 1280, height = 900, touch = false, dark = false, reduced = false, own = true, url = base, before = '' } = {}) {
    // `own`: a private window of its own. Those have little disk storage, so big files need a normal one.
    const { browserContextId } = own ? await send('Target.createBrowserContext') : {};
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const log = [];
    listeners.push(({ sessionId: from, method, params }) => {
      if (from !== sessionId) return;
      if (method === 'Runtime.exceptionThrown') log.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') log.push(params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
      if (method === 'Log.entryAdded') log.push(params.entry.text.slice(0, 300));
      if (method === 'Page.javascriptDialogOpening') call('Page.handleJavaScriptDialog', { accept: true });
    });
    for (const domain of ['Runtime', 'Log', 'Page', 'DOM']) await call(`${domain}.enable`);
    // A new folder every time, so a file saved by an earlier run is never mistaken for this one.
    const downloads = fs.mkdtempSync(path.join(OUTPUT, `downloads-${name}-`));
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads, browserContextId });
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
    if (touch) await call('Emulation.setTouchEmulationEnabled', { enabled: true });
    await call('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
        { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
      ],
    });
    if (before) await call('Page.addScriptToEvaluateOnNewDocument', { source: before });
    await call('Page.navigate', { url });

    const run = async (expression) => {
      const { result, exceptionDetails } = await call('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true, userGesture: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const until = async (expression, ms = 15_000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        // While a page is loading there is nothing to ask yet.
        if (await run(expression).catch(() => false)) return;
        await sleep(50);
      }
      const seen = await run("document.querySelector('main').innerText").catch(() => '');
      throw new Error(`${name}: waited too long for ${expression}\nThe page says: ${seen}`);
    };
    return {
      name, downloads, log, call, run, until,
      text: (id) => run(`document.getElementById('${id}').textContent`),
      click: (id) => run(`(() => {
        const button = document.getElementById('${id}');
        if (!button.checkVisibility() || button.disabled) throw new Error('${id} is not on the screen');
        button.click();
      })()`),
      room: (title) => until(`document.getElementById('stage-title').checkVisibility()
        && document.getElementById('stage-title').textContent.includes(${JSON.stringify(title)})`),
      view: (id) => until(`!document.getElementById('view-${id}').hidden`),
      linked: (yes) => until(`(document.getElementById('pill').dataset.state === 'up') === ${yes}`),
      choose: async (files) => {
        const { root } = await call('DOM.getDocument');
        const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#files' });
        await call('DOM.setFileInputFiles', { nodeId, files });
      },
      picture: async (file) => {
        await sleep(700);
        const { data } = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        fs.writeFileSync(path.join(OUTPUT, `${file}.png`), Buffer.from(data, 'base64'));
      },
      close: () => send('Target.closeTarget', { targetId }),
    };
  }

  function close() {
    socket.close();
    chrome.kill();
    server.close();
    server.closeAllConnections();
  }
  return { base, open, close, requests };
}

/** Catches what "Copy the link instead" puts on the clipboard, which headless pages can't read back. */
export const CATCH_COPY = `Object.defineProperty(navigator, 'clipboard', {
  value: { writeText: async (text) => { window.copied = text; } },
});`;

export async function copiedLink(page) {
  await page.click('copy-link');
  await page.until('Boolean(window.copied)');
  return page.run('window.copied');
}

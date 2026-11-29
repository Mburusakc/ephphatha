// Minimal Chrome DevTools Protocol helper (Node >= 22, no package): a static server, a headless Chrome launcher and
// a page driver. Shared by scripts/og.mjs (share images) and tests/ (QA and contrast audit).
// Set CHROME_PATH to use another Chrome/Chromium binary.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';
import http from 'node:http';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
export const findChrome = () => CANDIDATES.find(p => existsSync(p));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

// Serves `routes` = { '/prefix/': 'C:\\dir' } on 127.0.0.1; directories serve index.html.
export function serve(routes, port = 8790) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    for (const [prefix, dir] of Object.entries(routes)) {
      if (!url.startsWith(prefix)) continue;
      let p = normalize(join(dir, url.slice(prefix.length)));
      if (!p.startsWith(normalize(dir))) break;
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (existsSync(p) && statSync(p).isFile()) {
        res.writeHead(200, { 'content-type': TYPES[extname(p).toLowerCase()] || 'application/octet-stream', 'access-control-allow-origin': '*' });
        res.end(readFileSync(p));
        return;
      }
    }
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('404 ' + url);
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve(server)));
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launchChrome(port = 9333) {
  const bin = findChrome();
  if (!bin) throw new Error('Chrome not found: set CHROME_PATH to a Chrome/Chromium binary');
  const dir = mkdtempSync(join(tmpdir(), 'eph-chrome-'));
  const proc = spawn(bin, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run',
    '--no-default-browser-check', '--lang=fr-FR', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-extensions',
    '--mute-audio', 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) break; } catch { /* retry */ }
    await sleep(250);
    if (i === 59) throw new Error('Chrome did not start');
  }
  return {
    port, proc,
    close() {
      try {
        if (process.platform === 'win32') execFileSync('taskkill', ['/F', '/T', '/PID', String(proc.pid)], { stdio: 'ignore' });
        else proc.kill('SIGKILL');
      } catch { /* already gone */ }
    },
  };
}

export async function newPage(port = 9333) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', bad, { once: true }); });
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { ok, bad } = pending.get(m.id); pending.delete(m.id);
      m.error ? bad(new Error(m.error.message)) : ok(m.result);
    } else for (const l of listeners) l(m);
  });
  const send = (method, params = {}) => new Promise((ok, bad) => { const i = ++id; pending.set(i, { ok, bad }); ws.send(JSON.stringify({ id: i, method, params })); });
  const logs = [];   // console errors/warnings, uncaught exceptions, HTTP >= 400, failed requests
  listeners.add(m => {
    if (m.method === 'Runtime.exceptionThrown') logs.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push({ type: 'console.' + m.params.type, text: m.params.args.map(a => a.value ?? a.description).join(' ') });
    else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) logs.push({ type: 'log.' + m.params.entry.level, text: m.params.entry.text + ' ' + (m.params.entry.url || '') });
    else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) logs.push({ type: 'http' + m.params.response.status, text: m.params.response.url });
    else if (m.method === 'Network.loadingFailed' && !m.params.canceled) logs.push({ type: 'netfail', text: m.params.errorText + ' ' + (m.params.requestId) });
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Log.enable');
  const api = {
    send, logs,
    on: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    async viewport(width, height = 900, dpr = 1, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    },
    async media(features) { await send('Emulation.setEmulatedMedia', { features }); },   // e.g. [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    async goto(url, { wait = 600 } = {}) {
      const loaded = new Promise(ok => { const off = api.on(m => { if (m.method === 'Page.loadEventFired') { off(); ok(); } }); });
      await send('Page.navigate', { url });
      await Promise.race([loaded, sleep(20000)]);
      await api.eval('document.fonts ? document.fonts.ready.then(()=>1) : 1');
      await sleep(wait);
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    // format 'png' (default) or 'jpeg' (with quality); `full` captures the whole page, `clip` a rectangle
    async shot(path, { full = false, clip, format = 'png', quality = 85 } = {}) {
      const params = { format };
      if (format === 'jpeg') params.quality = quality;
      if (full) {
        const m = await send('Page.getLayoutMetrics');
        const w = Math.ceil(m.cssContentSize.width), h = Math.ceil(m.cssContentSize.height);
        params.captureBeyondViewport = true; params.clip = { x: 0, y: 0, width: w, height: Math.min(h, 16000), scale: 1 };
      } else if (clip) { params.clip = { ...clip, scale: 1 }; params.captureBeyondViewport = true; }
      const r = await send('Page.captureScreenshot', params);
      writeFileSync(path, Buffer.from(r.data, 'base64'));
    },
    async click(selector) {
      return api.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return 'NOT FOUND: ${selector.replace(/'/g, '')}'; e.click(); return 'ok'})()`);
    },
    async close() { try { await send('Page.close'); } catch { /* ignore */ } ws.close(); },
  };
  return api;
}

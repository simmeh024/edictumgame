// chrome-headless-shell driven over a bare DevTools WebSocket, for the start-up baseline (test/perf/baseline.mjs).
// No Playwright and never the Network domain (nor tracing): with it Chrome keeps a JavaScript stack for every request a
// script starts and parses the 10 MB game script again, which looks like seconds of compiling that players never
// see. Only Target, Page, Runtime and Emulation are used, plus Browser.close to shut the browser so its caches are
// written to disk.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

// the newest chrome-headless-shell that Playwright installed (CHROME_HEADLESS_SHELL overrides)
export function findShell() {
  if (process.env.CHROME_HEADLESS_SHELL) return process.env.CHROME_HEADLESS_SHELL;
  const win = process.platform === 'win32', mac = process.platform === 'darwin';
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || (win ? path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
    : mac ? path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright') : path.join(os.homedir(), '.cache', 'ms-playwright'));
  const dirs = (fs.existsSync(base) ? fs.readdirSync(base) : []).filter(d => /^chromium_headless_shell-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of dirs) {
    const sub = win ? ['chrome-headless-shell-win64', 'chrome-headless-shell.exe'] : mac ? ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell']
      : ['chrome-headless-shell-linux64', 'chrome-headless-shell'];
    for (const s of [sub, mac ? ['chrome-headless-shell-mac-x64', 'chrome-headless-shell'] : null].filter(Boolean)) {
      const f = path.join(base, d, ...s);
      if (fs.existsSync(f)) return f;
    }
  }
  throw new Error(`chrome-headless-shell not found under ${base}; install it with: npx playwright install chromium-headless-shell (or set CHROME_HEADLESS_SHELL)`);
}

const live = new Set();
function killTree(proc) {
  if (!proc || proc.exitCode !== null || proc.signalCode) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    else proc.kill('SIGKILL');
  } catch (e) { /* gone already */ }
}
/* every browser this process started dies with it, whatever way it ends */
export function killAll() { for (const p of live) killTree(p); }
process.on('exit', killAll);

// remove a folder a browser just let go of (Windows may hold its files a moment longer)
export function rmDir(dir) {
  if (!dir) return;
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch (e) { console.warn('could not remove ' + dir + ': ' + e.message); }
}

// launch(exe, userDataDir) → a Browser: {cdp, page(), close()}
export async function launch(exe, userDataDir, { timeout = 30000, args = [] } = {}) {
  const argv = ['--headless', '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-extensions',
    '--disable-field-trial-config', '--disable-features=Translate,MediaRouter,OptimizationHints,InterestFeedContentSuggestions',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--metrics-recording-only', '--mute-audio', '--hide-scrollbars', '--password-store=basic', '--use-mock-keychain', ...args];
  /* as root, or on a CI runner (GitHub's Ubuntu keeps the user namespaces Chrome's sandbox needs from ordinary users, as
     Playwright knows: it starts Chromium without the sandbox too); both builds measured alike */
  if (process.platform === 'linux' && ((process.getuid && process.getuid() === 0) || process.env.CI)) argv.push('--no-sandbox');
  argv.push('about:blank');
  const proc = spawn(exe, argv, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  live.add(proc);
  proc.on('exit', () => live.delete(proc));
  let err = '';
  const ws = await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('chrome-headless-shell did not start in time: ' + err.slice(-500))), timeout);
    proc.on('error', e => { clearTimeout(t); rej(e); });
    proc.on('exit', c => { clearTimeout(t); rej(new Error('chrome-headless-shell exited (' + c + '): ' + err.slice(-500))); });
    proc.stderr.on('data', d => {
      err += d;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(err);
      if (m) { clearTimeout(t); res(m[1]); }
    });
  }).catch(e => { killTree(proc); throw e; });
  proc.stderr.on('data', () => {}); /* keep draining */
  let cdp;
  try { cdp = await CDP.connect(ws); } catch (e) { killTree(proc); throw e; }
  const exited = new Promise(r => { if (proc.exitCode !== null) r(); else proc.on('exit', r); });
  return {
    proc, cdp, ws,
    version: () => fetch(ws.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '/json/version')).then(r => r.json()).catch(() => ({})),
    // the page target to drive: the one the browser opened, attached as a flat session
    async page() {
      const { targetInfos } = await cdp.send('Target.getTargets');
      let t = targetInfos.find(x => x.type === 'page');
      if (!t) t = { targetId: (await cdp.send('Target.createTarget', { url: 'about:blank' })).targetId };
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
      return new Session(cdp, sessionId);
    },
    // shut the browser so it writes its caches, or kill it after a few seconds
    async close() {
      try { await Promise.race([cdp.send('Browser.close'), new Promise(r => setTimeout(r, 3000))]); } catch (e) { /* closing anyway */ }
      await Promise.race([exited, new Promise(r => setTimeout(r, 8000))]);
      killTree(proc);
      await Promise.race([exited, new Promise(r => setTimeout(r, 5000))]);
      cdp.close();
    }
  };
}

export class CDP {
  static connect(url) {
    return new Promise((res, rej) => {
      const ws = new WebSocket(url);
      ws.onopen = () => res(new CDP(ws));
      ws.onerror = e => rej(new Error('DevTools WebSocket failed: ' + (e.message || e.type)));
    });
  }
  constructor(ws) {
    this.ws = ws; this.id = 0; this.wait = new Map(); this.handlers = [];
    ws.onmessage = ev => {
      const m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (m.id && this.wait.has(m.id)) {
        const w = this.wait.get(m.id); this.wait.delete(m.id);
        if (m.error) w.rej(new Error(w.method + ': ' + m.error.message)); else w.res(m.result);
      } else if (m.method) for (const h of this.handlers) h(m);
    };
    ws.onclose = () => { for (const w of this.wait.values()) w.rej(new Error('DevTools connection closed during ' + w.method)); this.wait.clear(); };
  }
  send(method, params = {}, sessionId, timeout = 60000) {
    const id = ++this.id, msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.wait.delete(id); rej(new Error(method + ' timed out')); }, timeout);
      this.wait.set(id, { method, res: v => { clearTimeout(t); res(v); }, rej: e => { clearTimeout(t); rej(e); } });
      try { this.ws.send(JSON.stringify(msg)); } catch (e) { clearTimeout(t); this.wait.delete(id); rej(e); }
    });
  }
  on(fn) { this.handlers.push(fn); }
  close() { try { this.ws.close(); } catch (e) { /* closed */ } }
}

class Session {
  constructor(cdp, id) { this.cdp = cdp; this.id = id; }
  send(method, params, timeout) {
    if (/^(Network|Tracing|Fetch|Debugger|Profiler|HeapProfiler)\./.test(method)) throw new Error(method + ' is off limits for timings (docs/initium-maxima/baseline.md)');
    return this.cdp.send(method, params, this.id, timeout);
  }
  // an expression's value in the page (JSON-safe), or throw the page's exception
  async eval(expression, timeout = 30000) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, timeout);
    if (r.exceptionDetails) throw new Error('page: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    return r.result.value;
  }
}

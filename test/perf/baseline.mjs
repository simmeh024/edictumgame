// Operation Initium Maxima, idea 1: one lab yardstick for start-up speed, before and after each optimisation.
// docs/initium-maxima/baseline.md says how to read it and the rules it keeps.
//
//   node test/perf/baseline.mjs --pub <build> [--pub-b <other build>] [--runs 10] [--profiles phone,desktop]
//        [--scenarios cold,warm,deploy] [--out file.json] [--window 15000] [--settle 5000] [--timeout 120000]
//        [--max-busy 60] [--busy-wait 60000] [--tmp <dir>] [--keep] [--chrome <chrome-headless-shell>] [--sw]
//   npm run perf:baseline -- --pub public
//
// It serves the build itself without Firebase configuration, so the game runs in its local mode (no backend; the
// nation lives in localStorage), and measures each load in chrome-headless-shell over a bare DevTools WebSocket with
// the page's own clocks (PerformanceObserver, performance entries and hooks on window.__edictum). Scenarios per
// profile: cold (a first visit, empty browser: the front page), warm (a returning player, everything cached) and
// deploy (a returning player right after a deploy: everything cached but game.js, which has a new name). With
// --pub-b the two builds take turns run by run and the difference is printed.
// --sw (idea 17): a build with the service worker's cache (meta edictum-sw 1) registers it at once, the warm browser
// waits for its cache, and deploy starts from a browser where the new build's worker was installed while the old page
// was open (as the page does before its reload, src/shim.js swPrep), so it measures that reload. Build the same commit
// with SW_CACHE=off for --pub and without it for --pub-b to see what the cache changes.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
import { findShell, launch, rmDir, killAll } from './cdp.mjs';
import { summary } from './stats.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ───────── options ─────────
const PROFILES = {
  phone: { label: 'phone: CPU 4x slower, 390x844 at 3x, slow 4G (150 ms a request, 1.6 Mbit/s)', vp: { width: 390, height: 844, dpr: 3, mobile: true }, cpu: 4, net: { latency: 150, bps: 1.6e6 } },
  'phone-fast': { label: 'phone-fast: CPU 4x slower, 390x844 at 3x, 4G (50 ms a request, 9 Mbit/s)', vp: { width: 390, height: 844, dpr: 3, mobile: true }, cpu: 4, net: { latency: 50, bps: 9e6 } },
  desktop: { label: 'desktop: no throttling, 1440x900', vp: { width: 1440, height: 900, dpr: 1, mobile: false }, cpu: 1, net: { latency: 0, bps: 0 } }
};
const SCENARIOS = {
  cold: 'first visit: a new browser profile, nothing cached, no nation (the front page)',
  warm: 'returning player: a saved nation, HTTP and V8 code caches warm from three earlier visits',
  deploy: 'returning player right after a deploy: as warm, but game.js has a new name, so it is downloaded and compiled again'
};
// the figures in the table, in its order: key, heading, unit
const COLS = [['ttfb', 'TTFB', 'ms'], ['fcp', 'FCP', 's'], ['lcp', 'LCP', 's'], ['render', 'render', 's'], ['shown', 'shown', 's'], ['gameExec', 'game.js', 's'],
  ['lt15', 'LT15', 's'], ['lt15n', 'LT15 n', ''], ['ltBoot', 'LT boot', 's'], ['heapMB', 'heap MB', ''], ['dom', 'DOM', ''], ['kb', 'KB in', '']];

function parseArgs(argv) {
  const o = { runs: 10, profiles: 'phone,desktop', scenarios: 'cold,warm,deploy', window: 15000, settle: 5000, timeout: 120000, maxBusy: 60, busyWait: 60000, keep: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => { if (i + 1 >= argv.length) throw new Error(a + ' needs a value'); return argv[++i]; };
    if (a === '--pub') o.pub = v(); else if (a === '--pub-b') o.pubB = v(); else if (a === '--runs') o.runs = Number(v());
    else if (a === '--profiles') o.profiles = v(); else if (a === '--scenarios') o.scenarios = v(); else if (a === '--out') o.out = v();
    else if (a === '--window') o.window = Number(v()); else if (a === '--settle') o.settle = Number(v()); else if (a === '--timeout') o.timeout = Number(v());
    else if (a === '--max-busy') o.maxBusy = Number(v()); else if (a === '--busy-wait') o.busyWait = Number(v()); else if (a === '--tmp') o.tmp = v(); else if (a === '--keep') o.keep = true; else if (a === '--chrome') o.chrome = v();
    else if (a === '--sw') o.sw = true;
    else if (a === '-h' || a === '--help') { o.help = true; } else throw new Error('unknown option ' + a);
  }
  return o;
}

const opt = (() => { try { return parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); } })();
if (opt.help || !opt.pub) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 14).map(l => l.slice(3)).join('\n'));
  process.exit(opt.help ? 0 : 2);
}
const profiles = opt.profiles.split(',').map(s => s.trim()).filter(Boolean);
const scenarios = opt.scenarios.split(',').map(s => s.trim()).filter(Boolean);
for (const p of profiles) if (!PROFILES[p]) { console.error(`unknown profile ${p} (${Object.keys(PROFILES).join(', ')})`); process.exit(2); }
for (const s of scenarios) if (!SCENARIOS[s]) { console.error(`unknown scenario ${s} (${Object.keys(SCENARIOS).join(', ')})`); process.exit(2); }
if (!(opt.runs >= 1 && Number.isInteger(opt.runs))) { console.error('--runs must be a whole number of at least 1'); process.exit(2); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);
const sha = (b, enc = 'hex') => crypto.createHash('sha256').update(b).digest(enc);
const round = (x, d = 0) => x == null || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d;

// ───────── the page's side ─────────
// Before any of the page's scripts: long tasks, LCP and layout shifts (buffered observers), every script's load event
// (it fires once the script has run), and four moments from window.__edictum (src/stub.js): loading (the loader adds
// the game's scripts), painted (the game's first render, at the end of game.js), started (the adapter, the last
// script, begins) and state 'done' (start-up settled; in local mode once /__/firebase/init.json is found missing).
// "shown" is two frames after the first render: the game's page is on screen.
const INIT = `(() => {
  ${opt.sw ? 'window.EDICTUM_SW_CACHE = 1; window.EDICTUM_SW_AFTER = 0;' : ''}
  if (window.top !== window || window.__im) return;
  const M = window.__im = { t: {}, s: {}, lt: [], lcp: null, lcpWhat: '', cls: 0, errs: [] };
  const now = () => Math.round(performance.now() * 10) / 10;
  try { performance.setResourceTimingBufferSize(3000); } catch (e) {}
  const obs = (type, f) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true }); } catch (e) {} };
  obs('longtask', e => M.lt.push([e.startTime, e.duration]));
  obs('largest-contentful-paint', e => { M.lcp = e.startTime; const el = e.element; M.lcpWhat = el ? el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/)[0] : '') : (e.url || ''); });
  obs('layout-shift', e => { if (!e.hadRecentInput) M.cls += e.value; });
  addEventListener('error', e => { const x = e.target; if (x && x !== window && x.tagName) M.errs.push('failed to load ' + (x.src || x.href || x.tagName)); else M.errs.push(String(e.message).slice(0, 300)); }, true);
  addEventListener('unhandledrejection', e => M.errs.push('unhandled rejection: ' + String(e.reason && e.reason.message || e.reason).slice(0, 300)));
  document.addEventListener('load', e => { const x = e.target; if (x && x.tagName === 'SCRIPT' && x.src) { const k = x.src.replace(/^.*\\//, '').replace(/(\\.[0-9a-f]{10})?\\.js$/, ''); if (M.s[k] == null) M.s[k] = now(); } }, true);
  /* when the loader put game.js in the page: it may hold it back for the early reads and one painted frame (build.py) */
  const mo = new MutationObserver(l => { for (const r of l) for (const x of r.addedNodes) if (x.tagName === 'SCRIPT' && /\\/assets\\/game\\./.test(x.src)) { M.t.gameAdded = now(); mo.disconnect(); return; } });
  mo.observe(document, { childList: true, subtree: true });
  let E;
  const watch = (o, k, f) => { let v = o[k]; Object.defineProperty(o, k, { configurable: true, enumerable: true, get() { return v; }, set(x) { v = x; try { f(x); } catch (e) {} } }); };
  const hook = o => {
    if (!o || typeof o !== 'object') return;
    const p = o.painted;
    if (typeof p === 'function') o.painted = function () {
      if (M.t.render == null) { M.t.render = now(); requestAnimationFrame(() => requestAnimationFrame(() => { M.t.shown = now(); })); }
      return p.apply(this, arguments);
    };
    watch(o, 'loading', x => { if (x && M.t.scripts == null) M.t.scripts = now(); });
    watch(o, 'started', x => { if (x && M.t.adapter == null) M.t.adapter = now(); });
    watch(o, 'state', x => { if (x === 'done' && M.t.settled == null) M.t.settled = now(); });
  };
  Object.defineProperty(window, '__edictum', { configurable: true, enumerable: true, get() { return E; }, set(v) { E = v; hook(v); } });
})();`;
const POLL = `(() => { const M = window.__im; return { now: performance.now(), shown: M && M.t.shown != null ? M.t.shown : null, failed: !!document.querySelector('.boot-load[role="alert"]') }; })()`;
const COLLECT = `(() => {
  const M = window.__im || { t: {}, s: {}, lt: [], errs: ['the page never ran the harness script'] }, nav = performance.getEntriesByType('navigation')[0] || {};
  const fcp = performance.getEntriesByType('paint').find(p => p.name === 'first-contentful-paint'), E = window.__edictum;
  return {
    now: performance.now(), t: M.t, s: M.s, lt: M.lt, lcp: M.lcp, lcpWhat: M.lcpWhat, cls: M.cls, errs: M.errs.slice(0, 20),
    nav: { ttfb: nav.responseStart, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventStart, x: nav.transferSize, b: nav.encodedBodySize, st: nav.responseStatus },
    fcp: fcp ? fcp.startTime : null,
    res: performance.getEntriesByType('resource').map(r => { let u = r.name; try { u = new URL(r.name).pathname; } catch (e) {} return { u, x: r.transferSize, b: r.encodedBodySize, e: r.responseEnd, dt: r.deliveryType || '' }; }),
    dom: document.getElementsByTagName('*').length,
    env: { vis: document.visibilityState, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, coarse: matchMedia('(pointer: coarse)').matches,
      et: navigator.connection ? navigator.connection.effectiveType : '', webdriver: !!navigator.webdriver },
    ed: E ? { state: E.state, off: !!E.off, why: E.why || '' } : null,
    page: { layout: !!document.querySelector('.layout'), front: !!document.querySelector('#found-btn'), hash: location.hash }
  };
})()`;

// ───────── the builds ─────────
const assetsOf = html => Object.fromEntries([...html.matchAll(/\/assets\/([a-z]+)\.([0-9a-f]{10})\.(js|css)/g)].map(m => [m[1], { file: `/assets/${m[1]}.${m[2]}.${m[3]}`, hash: m[2] }]));
function buildInfo(key, dir) {
  dir = path.resolve(dir);
  const idx = path.join(dir, 'index.html');
  if (!fs.existsSync(idx)) throw new Error(`${dir} has no index.html: build one with python build.py --out <dir>`);
  const html = fs.readFileSync(idx, 'utf8'), assets = assetsOf(html);
  if (!assets.game) throw new Error(`${idx} names no /assets/game.<hash>.js`);
  for (const a of Object.values(assets)) a.bytes = fs.statSync(path.join(dir, a.file)).size;
  let build = '';
  try { build = JSON.parse(fs.readFileSync(path.join(dir, 'version.json'), 'utf8')).b; } catch (e) { /* an older build */ }
  return { key, dir, build, assets, sw: html.includes('<meta name="edictum-sw" content="1">') };
}
// "Right after a deploy": the build with game.<hash>.js under a new name, index.html pointing at it (and its
// Content-Security-Policy hash of the loader script made again, or the browser would refuse the changed script).
// Only the two changed files go in the overlay folder; the server takes the rest from the build.
function makeDeploy(b, dir) {
  const html = fs.readFileSync(path.join(b.dir, 'index.html'), 'utf8'), old = b.assets.game.file;
  const fresh = `/assets/game.${sha(b.assets.game.hash + ':deploy').slice(0, 10)}.js`;
  let out = html.split(old).join(fresh);
  /* hashed as the browser sees the text: its HTML parser turns CRLF into LF (a build made on Windows has CRLF) */
  const inline = s => [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1].replace(/\r\n?/g, '\n'));
  const before = inline(html), after = inline(out);
  before.forEach((src, i) => {
    if (src === after[i]) return;
    const h0 = `'sha256-${sha(src, 'base64')}'`, h1 = `'sha256-${sha(after[i], 'base64')}'`;
    if (!out.includes(h0)) throw new Error('the deploy variant: the Content-Security-Policy does not list the loader script\'s hash');
    out = out.split(h0).join(h1);
  });
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  /* with the service worker's cache (--sw): a new build, as a deploy makes it, in the page, version.json and the worker */
  if (opt.sw && b.sw && b.build) {
    const nb = sha(b.build + ':deploy').slice(0, 12), sw = fs.readFileSync(path.join(b.dir, 'push-sw.js'), 'utf8');
    const m = sw.match(/\/\*CFG\*\/(.*?)\/\*CFG\*\//), cfg = JSON.parse(m[1]), swap = u => u === old ? fresh : u;
    out = out.split(`<meta name="edictum-build" content="${b.build}">`).join(`<meta name="edictum-build" content="${nb}">`);
    const next = { ...cfg, b: nb, core: cfg.core.map(swap), all: cfg.all.map(swap) };
    fs.writeFileSync(path.join(dir, 'push-sw.js'), sw.replace(m[0], '/*CFG*/' + JSON.stringify(next) + '/*CFG*/'));
    fs.writeFileSync(path.join(dir, 'version.json'), JSON.stringify({ b: nb }) + '\n');
    b.deployBuild = nb;
  }
  fs.writeFileSync(path.join(dir, 'index.html'), out);
  const to = path.join(dir, fresh);
  fs.copyFileSync(path.join(b.dir, old), to); /* a copy, never a link: the build folder stays as it is */
  return fresh;
}

// ───────── machine ─────────
const cpuTimes = () => os.cpus().map(c => c.times);
function busy(a, b) {
  let idle = 0, total = 0;
  b.forEach((y, i) => { const x = a[i]; if (!x) return; const t = (y.user - x.user) + (y.nice - x.nice) + (y.sys - x.sys) + (y.irq - x.irq) + (y.idle - x.idle); total += t; idle += y.idle - x.idle; });
  return total > 0 ? Math.round(100 * (1 - idle / total)) : null;
}
const freeMB = () => Math.round(os.freemem() / 1048576);

// ───────── one browser, one page ─────────
let exe, uaDesktop = '', uaPhone = '', chromeVersion = '';
async function open(dir, prof, { cpu = true } = {}) {
  const br = await launch(exe, dir);
  try {
    const s = await br.page();
    await s.send('Page.enable');
    const vp = prof.vp;
    await s.send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile, screenWidth: vp.width, screenHeight: vp.height });
    if (vp.mobile) await s.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const ua = vp.mobile ? uaPhone : uaDesktop;
    if (ua) await s.send('Emulation.setUserAgentOverride', { userAgent: ua, platform: vp.mobile ? 'Android' : '' });
    if (cpu && prof.cpu > 1) await s.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu });
    return { br, s };
  } catch (e) { await br.close(); throw e; }
}
async function until(s, expr, ms, what) {
  const end = Date.now() + ms;
  for (;;) {
    let v = null;
    try { v = await s.eval(expr, 10000); } catch (e) { /* between pages */ }
    if (v) return v;
    if (Date.now() > end) throw new Error('timed out waiting for ' + what);
    await sleep(250);
  }
}
// navigate and wait until the game's page is shown (and then `after` ms more, or until `atLeast` ms after the start)
async function loadAndWait(s, url, { atLeast = 0, after = 0, timeout = opt.timeout } = {}) {
  const t0 = Date.now();
  await s.send('Page.navigate', { url });
  let st = null, timedOut = false;
  for (;;) {
    await sleep(1000);
    try { st = await s.eval(POLL, 15000); } catch (e) { st = null; }
    if (st && st.failed) break;
    if (st && st.shown != null && st.now >= Math.max(atLeast, st.shown + after)) break;
    if (Date.now() - t0 > timeout) { timedOut = true; break; }
  }
  return { st, timedOut };
}

// ───────── the saved nation and the warm browsers ─────────
// A nation founded once in local mode (as test/load-speed.mjs does: found, settle the capital, past the first steps),
// taken out of localStorage and written into every warm browser, so both builds play the same nation.
async function seedNation(srv, dir) {
  log('founding the test nation once (local mode, desktop, no throttling)');
  srv.setThrottle({}); srv.useOverlay(false);
  const { br, s } = await open(dir, PROFILES.desktop);
  try {
    await s.send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.EDICTUM_PROBE = g => { window.__game = g; };' });
    await s.send('Page.navigate', { url: srv.url });
    await until(s, `!!(window.__game && document.querySelector('#d-name') && document.querySelector('#found-btn'))`, 90000, 'the founding form');
    await s.eval(`(() => { const i = document.querySelector('#d-name'); i.focus(); i.value = 'Swiftmark'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#found-btn').click(); return 1; })()`);
    await until(s, `!!(window.__game.S.nation && document.querySelector('.layout'))`, 30000, 'the new nation');
    await s.eval(`(() => { location.hash = '#map'; return 1; })()`);
    await until(s, `window.__game.S.view === 'map'`, 15000, 'the map');
    await sleep(500);
    const act = a => s.eval(`(() => { const b = document.createElement('button'); b.dataset.act = ${JSON.stringify(a)}; document.body.appendChild(b); b.click(); b.remove(); return 1; })()`);
    const unsettled = () => s.eval(`window.__game.S.nation.inbox.some(x => x.id === 'fd-settle')`);
    for (let i = 0; i < 4 && await unsettled(); i++) { await act('map-suggest'); await sleep(400); await act('settle'); await sleep(1000); }
    if (await unsettled()) log('  warning: the capital was not settled; the nation is kept as it is');
    await s.eval(`(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(x => /^Later$/.test(x.textContent.trim())); if (b) b.click();
      const g = window.__game; if (g.S.nation.onb) { const n = g.clone(g.S.nation); delete n.onb; g.commit(n); } location.hash = '#nation'; return 1; })()`);
    await sleep(2500);
    const ls = await s.eval(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))`);
    const L = JSON.parse(ls);
    if (!L['statehood.nation.v1']) throw new Error('the founded nation was not saved in localStorage');
    /* the rivers' key points into IndexedDB, which is not carried over: each warm browser makes and keeps its own */
    delete L['edictum.rv'];
    const n = JSON.parse(L['statehood.nation.v1']);
    log(`  ${n.name || 'nation'}: ${(L['statehood.nation.v1'].length / 1024).toFixed(0)} KB saved, ${Object.keys(L).length} localStorage keys`);
    return L;
  } finally { await br.close(); rmDir(dir); }
}
// A browser profile that has visited three times: the nation written in, the first visit kept open long enough for
// the game to keep its rivers and note its fonts, then two more visits (each a new browser, as every measured run
// is) so that V8 makes its code cache and then uses it. Measured warm and deploy runs start from a copy of it.
async function prime(srv, b, prof, ls, dir) {
  srv.setThrottle({}); srv.useOverlay(false);
  for (let visit = 1; visit <= 3; visit++) {
    const { br, s } = await open(dir, prof, { cpu: false });
    try {
      if (visit === 1) {
        await s.send('Page.navigate', { url: srv.url + '__perf/blank' });
        await until(s, `document.readyState === 'complete' && location.pathname === '/__perf/blank'`, 15000, 'the blank page');
        await s.eval(`(() => { const L = ${JSON.stringify(ls)}; localStorage.clear(); for (const k in L) localStorage.setItem(k, L[k]); return 1; })()`);
      }
      await s.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
      const { st } = await loadAndWait(s, srv.url, { after: visit === 1 ? 1000 : 3000, timeout: 90000 });
      if (!st || st.shown == null) throw new Error(`priming ${b.key}/${prof.key}: the game was not shown on visit ${visit}`);
      if (visit === 1 && opt.sw && b.sw) await until(s, SW_IN, 60000, 'the service worker\'s cache');
      if (visit === 1) {
        try { await until(s, `!!(localStorage.getItem('edictum.rv') && localStorage.getItem('edictum.fonts'))`, 20000, 'rivers and fonts'); }
        catch (e) { log(`  note: ${b.key}/${prof.key}: the game did not keep its rivers and fonts within 20 s`); }
        const ok = await s.eval(`!!document.querySelector('.layout')`);
        if (!ok) throw new Error(`priming ${b.key}/${prof.key}: the saved nation did not open (no .layout)`);
      }
    } finally { await br.close(); }
  }
}
/* the service worker controls the page and holds game.js (--sw) */
const SW_IN = `(async () => !!navigator.serviceWorker.controller && (await (await caches.open('ed-assets')).keys()).some(r => /\\/assets\\/game\\./.test(r.url)))()`;
/* The deploy browser for --sw: the warm one, after one more visit on which the old page stays open while the new build
   goes live and its worker installs (it downloads the new game.js, and compiles it as it caches it), as an open tab
   does before it reloads for a deploy. Nothing of the new build runs here: the measured run is its first. */
async function primeDeploy(srv, b, prof, from, dir) {
  fs.cpSync(from, dir, { recursive: true });
  srv.setThrottle({}); srv.useOverlay(false);
  const { br, s } = await open(dir, prof, { cpu: false });
  try {
    await s.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
    const { st } = await loadAndWait(s, srv.url, { after: 1000, timeout: 90000 });
    if (!st || st.shown == null) throw new Error(`priming the deploy for ${b.key}/${prof.key}: the game was not shown`);
    srv.useOverlay(true);
    await s.eval(`navigator.serviceWorker.getRegistration('/').then(r => r.update()).then(() => 1)`, 60000);
    await until(s, `(async () => { const r = await (await caches.open('ed-meta')).match('/__ed/state'); return !!r && (await r.json()).b === ${JSON.stringify(b.deployBuild)}; })()`, 120000, 'the new build\'s worker');
  } finally { await br.close(); srv.useOverlay(false); }
}
function dirMB(d) { let n = 0; const w = x => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const f = path.join(x, e.name); if (e.isDirectory()) w(f); else try { n += fs.statSync(f).size; } catch (er) {} } }; try { w(d); } catch (e) {} return Math.round(n / 1048576); }

// ───────── one measured run ─────────
const GROUPS = [['html', p => p === '/' || /\.html$/.test(p)], ['game', p => /^\/assets\/game\./.test(p)], ['content', p => /^\/assets\/content\./.test(p)],
  ['maps', p => /^\/assets\/maps[.-]/.test(p)], ['shim', p => /^\/assets\/shim\./.test(p)], ['firebase', p => /^\/vendor\/|^\/assets\/firebase\./.test(p)], ['css', p => /\.css$/.test(p)],
  ['fonts', p => /\.woff2$/.test(p)], ['images', p => /\.(png|svg|webp|jpe?g|ico|gif)$/.test(p)], ['other', () => true]];
function metricsOf(d, heap) {
  const res = d.res || [], game = res.find(r => /^\/assets\/game\./.test(r.u));
  const gameDl = game ? game.e : null, s = d.s || {}, t = d.t || {};
  const W = opt.window, bootEnd = (t.shown != null ? t.shown : d.now) + opt.settle;
  const lt = d.lt || [];
  const inWin = lt.filter(([st]) => st < W), inBoot = lt.filter(([st]) => st < bootEnd);
  const m = {
    ttfb: d.nav.ttfb, fcp: d.fcp, lcp: d.lcp, dcl: d.nav.dcl || null, load: d.nav.load || null,
    scripts: t.scripts, gameDl, render: t.render, shown: t.shown, gameDone: s.game, adapter: t.adapter, settled: t.settled,
    /* compiling and running game.js, its first render included: from when it could start (downloaded, put in the page,
       and the last script before it run) to its load event. content.js ran before it until December 2026 and runs after
       it now, so the script before it is looked up, not named */
    gameExec: s.game != null && gameDl != null ? s.game - Math.max(gameDl, t.gameAdded || 0, ...Object.values(s).filter(x => x < s.game)) : null,
    lt15: inWin.reduce((a, [st, du]) => a + Math.min(du, W - st), 0), lt15n: inWin.length,
    ltBoot: inBoot.reduce((a, [, du]) => a + du, 0), ltBootN: inBoot.length, ltMax: inBoot.reduce((a, [, du]) => Math.max(a, du), 0),
    cls: d.cls, heapMB: heap ? heap.usedSize / 1048576 : null, dom: d.dom
  };
  const groups = {};
  const add = (u, x, b) => {
    const g = GROUPS.find(([, f]) => f(u))[0], G = groups[g] || (groups[g] = { n: 0, cached: 0, kb: 0, bodyKb: 0 });
    G.n++; G.kb += (x || 0) / 1024; G.bodyKb += (b || 0) / 1024; if (!x && b) G.cached++;
  };
  add('/', d.nav.x, d.nav.b);
  for (const r of res) add(r.u, r.x, r.b);
  for (const G of Object.values(groups)) { G.kb = round(G.kb, 1); G.bodyKb = round(G.bodyKb, 1); }
  m.kb = Object.values(groups).reduce((a, G) => a + G.kb, 0);
  for (const k in m) m[k] = m[k] == null ? null : round(m[k], k === 'heapMB' || k === 'kb' ? 1 : k === 'cls' ? 4 : 0);
  return { m, groups };
}
const templates = new Map();
async function measure(b, srv, profKey, scen, round_, sessionDir) {
  const prof = PROFILES[profKey];
  const dir = path.join(sessionDir, `run-${b.key}-${profKey}-${scen}-${round_}`);
  if (scen === 'cold') fs.mkdirSync(dir, { recursive: true });
  else fs.cpSync(templates.get(b.key + '/' + profKey + (scen === 'deploy' && templates.has(b.key + '/' + profKey + '/deploy') ? '/deploy' : '')), dir, { recursive: true });
  /* the machine's load just before: up to --busy-wait ms for other work to fall below --max-busy % (0: never wait) */
  let bg = null, waited = 0;
  for (;;) { const c0 = cpuTimes(); await sleep(500); bg = busy(c0, cpuTimes()); if (!opt.maxBusy || bg <= opt.maxBusy || waited >= opt.busyWait) break; waited += 500; }
  srv.useOverlay(scen === 'deploy'); srv.setThrottle(prof.net); srv.take();
  const out = { build: b.key, profile: profKey, scenario: scen, run: round_ + 1, ok: false, bgBusy: bg, waitedMs: waited, freeMB: freeMB() };
  /* started on a machine still busier than --max-busy: counted, but marked, so a reader can see how much of a cell it is */
  if (opt.maxBusy && bg > opt.maxBusy) out.noisy = true;
  let br;
  try {
    const o = await open(dir, prof); br = o.br;
    await o.s.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
    await sleep(300); /* let the new browser finish starting before the clock does */
    const c1 = cpuTimes();
    const { st, timedOut } = await loadAndWait(o.s, srv.url, { atLeast: opt.window, after: opt.settle });
    const d = await o.s.eval(COLLECT, 30000);
    const heap = await o.s.send('Runtime.getHeapUsage').catch(() => null);
    out.busy = busy(c1, cpuTimes());
    const { m, groups } = metricsOf(d, heap);
    Object.assign(out, { m, groups, server: srv.take(), env: d.env, lcpWhat: d.lcpWhat, page: d.page, ed: d.ed, errs: d.errs });
    delete out.server.paths;
    out.ok = !timedOut && !(st && st.failed) && m.shown != null && !!d.ed && d.ed.state === 'done';
    if (!out.ok) out.why = timedOut ? 'timed out' : st && st.failed ? 'the game files failed to load' : m.shown == null ? 'never shown' : 'start-up did not settle';
    if (d.env.vis !== 'visible') { out.ok = false; out.why = 'the page was hidden'; }
  } catch (e) {
    out.why = e.message;
  } finally {
    if (br) await br.close();
    srv.setThrottle({}); srv.useOverlay(false);
    rmDir(dir);
  }
  return out;
}

// ───────── report ─────────
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
const fmt = v => v == null ? '–' : Math.abs(v) >= 100 ? String(Math.round(v)) : String(round(v, 1));
/* a figure as the table shows it: times in seconds (2 decimals), TTFB in ms, the rest as they are */
const cell = (unit, v) => v == null ? '–' : unit === 's' ? (v / 1000).toFixed(2) : fmt(v);
function table(sum, title, profs = profiles, scens = scenarios) {
  const w = 14, lines = [title, pad('profile', 11) + pad('scenario', 9) + COLS.map(([, h, u]) => lpad(h + (u ? ' ' + u : ''), w)).join('')];
  for (const p of profs) for (const s of scens) {
    const c = sum[p] && sum[p][s];
    if (!c) continue;
    lines.push(pad(p, 11) + pad(s, 9) + COLS.map(([k, , u]) => { const x = c.metrics[k]; return lpad(x && x.n ? `${cell(u, x.median)} (${cell(u, x.p75)})` : '–', w); }).join(''));
  }
  return lines.join('\n');
}
function diffTable(diff) {
  const keys = COLS.filter(([k]) => k !== 'ttfb' && k !== 'lt15n');
  const w = 20, lines = ['B − A, medians (negative: B is faster or smaller)', pad('profile', 11) + pad('scenario', 9) + keys.map(([, h, u]) => lpad(h + (u ? ' ' + u : ''), w)).join('')];
  for (const p of profiles) for (const s of scenarios) {
    const c = diff[p] && diff[p][s];
    if (!c) continue;
    lines.push(pad(p, 11) + pad(s, 9) + keys.map(([k, , u]) => { const x = c[k]; return lpad(x && x.delta != null ? `${x.delta > 0 ? '+' : ''}${cell(u, x.delta)} (${x.pct > 0 ? '+' : ''}${fmt(x.pct)}%)` : '–', w); }).join(''));
  }
  return lines.join('\n');
}

// ───────── main ─────────
const sessionRoot = path.resolve(opt.tmp || path.join(os.tmpdir(), 'edictum-perf'));
const sessionDir = path.join(sessionRoot, `s-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`);
const servers = [];
let cleaned = false;
async function cleanup() {
  if (cleaned) return; cleaned = true;
  killAll(); /* an interrupted run's browser, before its folder goes */
  for (const s of servers) await s.close().catch(() => {});
  if (!opt.keep) rmDir(sessionDir); else log('kept ' + sessionDir);
}
process.on('SIGINT', async () => { console.error('\ninterrupted: closing browsers and removing temporary folders'); await cleanup(); process.exit(130); });

async function main() {
  const t0 = Date.now();
  exe = opt.chrome || findShell();
  fs.mkdirSync(sessionDir, { recursive: true });
  const builds = [buildInfo('A', opt.pub)];
  if (opt.pubB) builds.push(buildInfo('B', opt.pubB));
  const srv = {};
  for (const b of builds) {
    b.deployGame = makeDeploy(b, path.join(sessionDir, 'deploy-' + b.key));
    srv[b.key] = await serve(b.dir, { cacheDir: path.join(sessionRoot, 'compressed'), overlay: path.join(sessionDir, 'deploy-' + b.key), log: m => log('  ' + m) });
    servers.push(srv[b.key]);
    for (const a of Object.values(b.assets)) {
      const f = path.join(sessionRoot, 'compressed', sha(fs.readFileSync(path.join(b.dir, a.file))) + '.br');
      if (fs.existsSync(f)) a.br = fs.statSync(f).size;
    }
  }
  /* the browser's own user agent, without "Headless": a desktop Chrome, and an Android phone's for the phone profiles */
  {
    const dir = path.join(sessionDir, 'ua');
    const br = await launch(exe, dir);
    const v = await br.version();
    await br.close(); rmDir(dir);
    const ua = String(v['User-Agent'] || ''), ver = (/Chrome\/([\d.]+)/.exec(ua) || [])[1] || '';
    uaDesktop = ua.replace('HeadlessChrome', 'Chrome');
    uaPhone = ver ? `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ver.split('.')[0]}.0.0.0 Mobile Safari/537.36` : '';
    chromeVersion = v.Browser || ver;
  }
  const machine = { cpus: os.cpus().length, cpuModel: (os.cpus()[0] || {}).model, totalMemMB: Math.round(os.totalmem() / 1048576), freeMemMBStart: freeMB(),
    platform: `${os.type()} ${os.release()} ${os.arch()}`, node: process.version, chrome: chromeVersion, shell: path.basename(path.dirname(path.dirname(exe))) };
  log(`\nStart-up baseline · ${new Date().toISOString().slice(0, 10)} · lab results on this machine, local mode (no backend), not field data`);
  log(`machine: ${machine.cpus} logical CPUs (${machine.cpuModel}), ${machine.totalMemMB} MB memory, ${machine.freeMemMBStart} MB free; ${machine.platform}; Node ${machine.node}; ${machine.chrome}`);
  for (const b of builds) log(`build ${b.key}: ${b.dir} (build ${b.build || '?'}; game ${b.assets.game.file}, ${(b.assets.game.bytes / 1e6).toFixed(1)} MB, ${b.assets.game.br ? (b.assets.game.br / 1e6).toFixed(2) + ' MB brotli' : ''}) on ${srv[b.key].url}`);
  for (const p of profiles) log(`profile ${PROFILES[p].label}`);
  for (const s of scenarios) log(`scenario ${s}: ${SCENARIOS[s]}`);

  if (scenarios.some(s => s !== 'cold')) {
    const ls = await seedNation(srv.A, path.join(sessionDir, 'seed'));
    for (const b of builds) for (const p of profiles) {
      const dir = path.join(sessionDir, `tpl-${b.key}-${p}`), t = Date.now();
      await prime(srv[b.key], b, { ...PROFILES[p], key: p }, ls, dir);
      templates.set(b.key + '/' + p, dir);
      if (opt.sw && b.sw && b.deployBuild && scenarios.includes('deploy')) {
        const dd = path.join(sessionDir, `tpl-${b.key}-${p}-deploy`);
        await primeDeploy(srv[b.key], b, { ...PROFILES[p], key: p }, dir, dd);
        templates.set(b.key + '/' + p + '/deploy', dd);
      }
      log(`warm browser for ${b.key}/${p} ready (${dirMB(dir)} MB, ${((Date.now() - t) / 1000).toFixed(0)} s)`);
    }
  }
  log(`browser accepts: ${[...new Set(builds.flatMap(b => srv[b.key].encodings()))].join(' | ')}`);

  const runs = [];
  const total = opt.runs * profiles.length * scenarios.length * builds.length;
  for (let r = 0; r < opt.runs; r++) for (const p of profiles) for (const sc of scenarios) {
    const order = r % 2 ? [...builds].reverse() : builds; /* A then B, then B then A: neither always goes first */
    for (const b of order) {
      let x = await measure(b, srv[b.key], p, sc, r, sessionDir);
      if (!x.ok) { log(`  run failed (${x.why}); once more`); x = await measure(b, srv[b.key], p, sc, r, sessionDir); x.retried = true; }
      runs.push(x);
      const m = x.m || {};
      log(`[${runs.length}/${total}] ${p} ${sc} ${b.key} run ${r + 1}: ${x.ok ? '' : 'FAILED (' + x.why + ') '}FCP ${fmt(m.fcp)} · render ${fmt(m.render)} · shown ${fmt(m.shown)} · game exec ${fmt(m.gameExec)} · LT15 ${fmt(m.lt15)} ms/${fmt(m.lt15n)} · ${fmt(m.kb)} KB · CPU busy before ${x.bgBusy}% during ${x.busy}% · ${x.freeMB} MB free`);
      if (x.errs && x.errs.length) log('    page errors: ' + x.errs.join(' | '));
    }
  }

  const summaryOut = {}, diff = {};
  for (const b of builds) {
    summaryOut[b.key] = {};
    for (const p of profiles) {
      summaryOut[b.key][p] = {};
      for (const sc of scenarios) {
        const R = runs.filter(x => x.ok && x.build === b.key && x.profile === p && x.scenario === sc);
        const metrics = {};
        for (const k of Object.keys((R[0] || {}).m || {})) metrics[k] = summary(R.map(x => x.m[k]));
        const groups = {};
        for (const g of GROUPS.map(([g]) => g)) {
          const G = R.map(x => x.groups[g]).filter(Boolean);
          if (G.length) groups[g] = { kb: summary(G.map(x => x.kb)), n: summary(G.map(x => x.n)).median, cachedShare: round(G.reduce((a, x) => a + x.cached, 0) / Math.max(1, G.reduce((a, x) => a + x.n, 0)), 2) };
        }
        summaryOut[b.key][p][sc] = { ok: R.length, failed: runs.filter(x => !x.ok && x.build === b.key && x.profile === p && x.scenario === sc).length, noisy: R.filter(x => x.noisy).length, metrics, groups };
      }
    }
  }
  if (builds.length > 1) for (const p of profiles) {
    diff[p] = {};
    for (const sc of scenarios) {
      const A = summaryOut.A[p][sc].metrics, B = summaryOut.B[p][sc].metrics;
      diff[p][sc] = {};
      for (const k of Object.keys(A)) {
        const a = A[k].median, bb = B[k] && B[k].median;
        diff[p][sc][k] = { a, b: bb, delta: a != null && bb != null ? round(bb - a, 1) : null, pct: a ? round(100 * (bb - a) / a, 1) : null };
      }
    }
  }
  machine.freeMemMBEnd = freeMB();
  const minutes = round((Date.now() - t0) / 60000, 1);
  const result = {
    tool: 'test/perf/baseline.mjs', date: new Date().toISOString(),
    note: 'Lab results on one PC, the game in local mode (no backend), chrome-headless-shell; not field data.',
    options: { runs: opt.runs, profiles, scenarios, windowMs: opt.window, settleMs: opt.settle, timeoutMs: opt.timeout, maxBusy: opt.maxBusy, busyWaitMs: opt.busyWait }, minutes, machine,
    profiles: Object.fromEntries(profiles.map(p => [p, PROFILES[p]])), scenarios: Object.fromEntries(scenarios.map(s => [s, SCENARIOS[s]])),
    builds: Object.fromEntries(builds.map(b => [b.key, { dir: b.dir, build: b.build, assets: b.assets, deployGame: b.deployGame }])),
    summary: summaryOut, ...(builds.length > 1 ? { diff } : {}), runs
  };
  log('');
  for (const b of builds) log(table(summaryOut[b.key], `build ${b.key} (${b.build}): median (p75) of ${opt.runs} runs`) + '\n');
  if (builds.length > 1) log(diffTable(diff) + '\n');
  const failed = runs.filter(x => !x.ok).length;
  log(`${runs.length} runs (${failed} failed) in ${minutes} min; CPU busy before runs: median ${fmt(summary(runs.map(x => x.bgBusy)).median)}%, ${runs.filter(x => x.noisy).length} started above ${opt.maxBusy}%; free memory ${machine.freeMemMBStart} → ${machine.freeMemMBEnd} MB`);
  if (opt.out) { fs.mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true }); fs.writeFileSync(opt.out, JSON.stringify(result, null, 1) + '\n'); log('wrote ' + opt.out); }
  return failed;
}

main().then(async failed => { await cleanup(); process.exit(failed ? 1 : 0); }, async e => { console.error(e && e.stack || e); await cleanup(); process.exit(1); });

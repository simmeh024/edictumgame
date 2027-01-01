// The less-visited pages are in a file of their own (docs/game-source.md, "Pages marked one by one"): assets/lazy-pages,
// fetched quietly once the files the first page uses are in. In a browser, on the built site: the file comes by itself, after
// lazy-after, and does not draw the page again; each page opened before it is in says it is loading and is drawn as it
// arrives; a page opened by its address too; after a failed download the page says so and Try again brings it, and a quiet
// failure is made good by opening a page. Then the Forbidden Reach: no page downloads its details but one in the Reach.
//   python3 build.py
//   node test/pages-after-start.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
/* the pages' file: 'go' served at once, 'hold' kept until let go, 'fail' not served */
let mode = 'go', waiting = [];
const letGo = () => { mode = 'go'; waiting.splice(0).forEach(f => f()); };
const server = http.createServer(async (q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  if (/[\\/]lazy-pages\./.test(f)) { if (mode === 'fail') { r.writeHead(503).end(); return; } if (mode === 'hold') await new Promise(res => waiting.push(res)); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 20000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(100); } }
/* the pages reached by an address of their own; the five wonders share one, and a nation in its first days sees the first of them */
const PAGES = ['museum', 'intel', 'dispatch', 'space', 'exchange', 'devnews', 'community', 'bugs', 'wonder', 'chronicle', 'certamen', 'christmas', 'research', 'council', 'fadeback', 'colloquium', 'almanac', 'alliance'];
const errors = [], asked = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), page = await ctx.newPage();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('request', q => { const m = /\/assets\/(lazy-(?:pages|after)|regx-forbidden|game-test)\./.exec(q.url()); if (m) asked.push(m[1]); });
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
const lz = () => page.evaluate(() => { const L = window.EDICTUM_PROBE.lazy().LZ; return { pages: !!L.mods.pages, n: L.n, soon: L.soon.pages || 0, bad: L.bad.pages || '', busy: Object.keys(L.ld) }; });
const go = v => page.evaluate(v => { location.hash = '#' + v; }, v);
const shows = () => page.evaluate(() => { const m = document.querySelector('main, .main'); if (!m) return null; const w = m.querySelector('.lz-wait'); return { wait: !!w && !w.classList.contains('lz-bad'), bad: !!m.querySelector('.lz-bad'), h: (m.querySelector('h1') || {}).textContent || '', len: m.textContent.trim().length, broken: /could not be drawn/.test(m.textContent) }; });
const ready = () => until(() => page.evaluate(() => !!(window.__game && window.__game.S.nation && document.querySelector('.layout'))), 60000);
/* not until the page's load event: the browser keeps that back while the file held here is still to come */
const again = () => page.reload({ waitUntil: 'domcontentloaded' });
const shut = () => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));

try {
  /* ── by itself, after what the first page uses ── */
  await page.goto(BASE);
  await page.waitForSelector('#d-name', { timeout: 60000 });
  check('the file is there without a page of it being opened', !!await until(async () => (await lz()).pages), asked);
  check('it was asked for after lazy-after, once', asked.filter(x => x !== 'game-test').join() === 'lazy-after,lazy-pages', asked);
  check('and nothing waited for it', (await lz()).soon === 1, await lz());
  await page.fill('#d-name', 'Afterland');
  await page.click('#found-btn');
  check('a nation is founded', !!await ready());
  await until(async () => { await shut(); return page.evaluate(() => !document.querySelector('dialog[open]')); }, 5000);

  /* ── its arrival does not draw the page again ── */
  mode = 'hold'; await again(); await ready();
  check('the next page asks for it too', !!await until(() => waiting.length === 1));
  /* the other files the first page asks for (the map's drawing, the edict's picture) draw it as they come: wait for the last of them */
  let calm = 0, seen = ''; await until(async () => { const s = JSON.stringify(await lz()); calm = s === seen && /"busy":\["pages"\]/.test(s) ? calm + 1 : 0; seen = s; return calm >= 15; }, 30000);
  const before = (await lz()).n; letGo();
  await until(async () => (await lz()).pages); await sleep(500);
  check('a page that needs nothing of it is not drawn again as it arrives', (await lz()).n === before, [before, await lz()]);

  /* ── opened before it is in ── */
  mode = 'hold'; await again(); await ready(); await until(() => waiting.length === 1);
  const silent = [], stand = [];
  for (const v of PAGES) {
    await shut(); await go(v);
    const ok = await until(async () => { const s = await shows(); return s && (s.wait || v === 'alliance' && s.len > 60) && !s.broken; }, 8000);
    if (!ok) silent.push([v, await shows()]); else if ((await shows()).wait) stand.push(v);
    await sleep(60);
  }
  check(`each of its pages says it is loading (${PAGES.length} opened)`, !silent.length, silent);
  check('and not one of them broke', !errors.length, errors);
  await go('museum'); await until(async () => (await shows()).wait);
  await page.screenshot({ path: path.join(OUT, 'pages-after-start-wait.png') });
  letGo();
  check('the open page is drawn as the file arrives', !!await until(async () => { const s = await shows(); return s && !s.wait && s.len > 200 && /museum/i.test(s.h); }), await shows());
  const poor = [];
  for (const v of PAGES) {
    await shut(); await go(v);
    const ok = await until(async () => { const s = await shows(); return s && !s.wait && !s.bad && !s.broken && s.len > 60; }, 8000);
    if (!ok) poor.push([v, await shows()]); await sleep(60);
  }
  check('and each page draws', !poor.length, poor);
  await page.screenshot({ path: path.join(OUT, 'pages-after-start.png') });
  check('without an error', !errors.length, errors);

  /* ── by its address ── */
  mode = 'hold'; await go('museum'); await again(); await ready();
  check('a page opened by its address says it is loading', !!await until(async () => (await shows()).wait), await shows());
  check('and asks for the file at once, once', !!await until(() => waiting.length === 1), waiting.length);
  letGo();
  check('and is drawn as it arrives', !!await until(async () => { const s = await shows(); return !s.wait && /museum/i.test(s.h); }), await shows());

  /* ── when the download fails ── */
  mode = 'fail'; await again(); await ready();
  check('a failed download says so', !!await until(async () => (await shows()).bad), await shows());
  mode = 'go'; await page.click('[data-act="lz-retry"]');
  check('and Try again brings the page', !!await until(async () => { const s = await shows(); return !s.bad && !s.wait && /museum/i.test(s.h); }), await shows());
  mode = 'fail'; await go('nation'); await again(); await ready();
  const tries = asked.length; await until(async () => { const s = await lz(); return asked[asked.length - 1] === 'lazy-pages' && !s.busy.includes('pages'); });
  check('a quiet failure shows nothing', !(await shows()).bad && (await lz()).bad === '', await lz());
  mode = 'go'; await go('almanac');
  check('and opening a page tries again by itself', !!await until(async () => { const s = await shows(); return !s.bad && !s.wait && s.len > 200; }), [await shows(), asked.slice(tries)]);
  check('still without an error', !errors.length, errors);

  /* ── the Forbidden Reach ── */
  check('no page so far asked for the Forbidden Reach\'s details', !asked.includes('regx-forbidden'));
  const here = await page.evaluate(() => { const R = window.__game.WAKE().REG; return { id: R.id, npcs: (R.npcs || []).length }; });
  check('this one is in another region, whole', here.id !== 'forbidden', here);
  const fctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), f = await fctx.newPage(), fa = [], fe = [];
  f.on('pageerror', e => fe.push(e.message)); f.on('request', q => { const m = /\/assets\/(regx-[a-z]+|maps-[a-z]+|game-test)\./.exec(q.url()); if (m) fa.push(m[1]); });
  await f.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; sessionStorage.setItem('edictum.fr', '1'); });
  await f.goto(BASE); await until(() => f.evaluate(() => !!(window.__game && window.__game.WAKE)), 60000);
  const R = await f.evaluate(() => { const R = window.__game.WAKE().REG; return { id: R.id, npcs: (R.npcs || []).length, lands: (R.lands || []).length, desc: !!R.desc, lz: R.lz || 0 }; });
  check('a page in the Reach has its region whole', R.id === 'forbidden' && R.npcs >= 30 && R.lands > 10 && R.desc && !R.lz, R);
  check('from a file of its own, before the game', fa.includes('regx-forbidden') && fa.indexOf('regx-forbidden') < fa.indexOf('game-test') && fa.filter(x => /^regx/.test(x)).length === 1, fa);
  check('without an error', !fe.length, fe);
  await fctx.close();
} catch (e) { console.error(e); failed++; }
await browser.close(); server.close();
console.log(failed ? `${failed} checks failed` : 'all checks passed');
process.exit(failed ? 1 : 0);

// The admin portal's Statistics › Air tab (game/parts/js/2026-12-30-stats-air.js, functions/stats-air.js, 30 December 2026):
// sixty hand-made nations with Airports of every tier, routes of every kind, orders by air, fees and closed airspace are
// counted by the server's own code (functions/stats.js summarize) and handed to the page, which draws them. Light, dark and a
// phone; the empty states. Screenshots go to test/out/.
//   python3 build.py
//   node test/stats-air-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nationRow, summarize } from '../functions/stats.js';
import { airNight } from '../functions/stats-air.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* ── a world: sixty nations, forty with an Airport, the same every run ── */
const DAY = 864e5, NOW = Date.now(), port = (t, ln) => ({ k: 'airport', s: NOW - 9 * DAY, d: NOW - 8 * DAY, ...(t > 1 ? { tr: t, ln } : {}) }), LN = { 2: ['freight', 'passenger', 'eng'], 3: ['hub', 'grand'] };
const rows = [...Array(60)].map((_, j) => {
  const reg = j % 5 === 4 ? 'frostmarch' : 'meridian', t = j % 7 === 0 ? 3 : j % 3 === 0 ? 2 : 1, a = 1000 + j * 300;
  const r = { name: 'Nation ' + j, reg, pop: 5, founded: NOW - 40 * DAY, updatedAt: NOW - DAY / 2, cities: [{ c: a, b: j < 40 ? [port(t, (LN[t] || [])[j % (t === 2 ? 3 : 2)])] : [] }, { c: a + 40, b: j < 10 ? [port(1)] : [] }], air: [] };
  if (j < 40 && j % 2 === 0) r.air.push({ id: 'air-p' + j, k: 'pax', a, b: a + 20, t: NOW - DAY, reg, to: 'u' });
  if (j < 10) r.air.push({ id: 'air-o' + j, k: 'own', a, b: a + 40, t: NOW - DAY, reg });
  if (j < 40 && j % 6 === 0) { r.air.push({ id: 'air-d' + j, k: 'deal', a, b: a + 25, t: NOW - DAY, reg, d: 'd' + j }); r.deals = [{ id: 'd' + j, w: 'u', g: ['food', 600], r: ['iron', 300] }]; }
  if (j % 14 === 0) r.air.push({ id: 'air-f' + j, k: 'far', a, t: NOW - DAY, reg, rg: 'zephyria', to: 'npc-x' });
  if (j < 40 && j % 8 === 0) r.airtl = { p: j % 16 ? 20 : 10, t: NOW - DAY }; if (j === 3) r.airsh = { u9: { t: NOW - DAY } }; if (j === 5) r.airlo = NOW - DAY; if (r.air.length) r.airt = 2 * r.air.length; if (j % 9 === 0) r.aln = { n: 'Air ' + j };
  return nationRow('n' + j, { j: JSON.stringify(r), reg, name: r.name, pop: 5, updatedAt: r.updatedAt }, null, NOW);
});
const G0 = { at: NOW, rows, accts: [], limited: false, devices: [], posts: {}, finery: [], days: [], visits: [], use: null }, D = summarize(G0), DF = summarize(G0, 'frostmarch');
/* six nights, each with a little more in the air */
D.history = [...Array(6)].map((_, i) => ({ ...(D.history || [])[0], d: new Date(NOW - (6 - i) * DAY).toISOString().slice(0, 10), air: { ...airNight(rows, NOW), r: { ...D.air.r, pax: 5 + 3 * i } } }));
async function start(theme, viewport, d = D) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Adminland');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  /* the owner's portal, with the figures the server would send for the world and one region */
  await page.evaluate(([d, df]) => { const G = window.__game, A = window.EDICTUM_PROBE.rs.admst(); G.S.isOwner = true; A.d[''] = d; A.d.frostmarch = df; A.tab = 'air'; location.hash = '#admin-stats'; G.render(); },
    [d, DF]);
  await until(() => page.evaluate(() => window.__game.S.view === 'admin-stats' && !!document.getElementById('adst-p-air')));
  return { ctx, page, errors };
}
const txt = (page, sel) => page.evaluate(sel => (document.querySelector(sel) || {}).innerText || '', sel);
const wide = async page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

{ const { ctx, page, errors } = await start('light', { width: 1360, height: 900 }); const t = await txt(page, '#adst-p-air'), A = D.air;
  check('the world is what the test means it to be', A.of === 60 && A.n === 40 && A.t.reduce((a, b) => a + b, 0) === 50 && A.r.pax === 20 && A.r.own === 10, A);
  check('who has an Airport and flies', /Nations with an Airport\s*40\s*67% of those that played/.test(t) && new RegExp('Nations that fly\\s*' + A.fly + '\\b').test(t), t.slice(0, 700));
  check('orders by air: how many, how large', A.ord[0] > 0 && new RegExp('Orders by air\\s*' + A.ord[0] + '\\s*over 100 a day of a side').test(t), [A.ord, t.slice(300, 900)]);
  check('oil and Tourism', /Oil burned a day\s*[\d,]+\s*[\d.,]+ for the distance, [\d.,]+ for the cargo/.test(t) && /Tourism from passengers\s*\+[\d.]+/.test(t), t.slice(300, 1200));
  for (const s of ['Routes by kind', 'Passenger routes', 'Trade by air', 'Long haul', 'Airports by tier and line', 'Tier II, Freight Terminal', 'Tier III, Grand Terminal', 'Landing fees and closed airspace', 'A fee of 20%', '1 nation shuts others out.', 'Night by night']) check('it shows: ' + s, t.toLowerCase().includes(s.toLowerCase()), t.slice(0, 200));
  check('four charts of the nights', (await page.$$('#adst-p-air .adst-cols')).length === 4, (await page.$$('#adst-p-air .adst-cols')).length); check('nothing broken in the text', !/undefined|NaN|Infinity/.test(t), t.match(/.{40}(undefined|NaN|Infinity).{20}/)?.[0]);
  await page.screenshot({ path: OUT + '/stats-air-light.png', fullPage: true });
  await page.evaluate(() => { const A = window.EDICTUM_PROBE.rs.admst(); A.reg = 'frostmarch'; window.__game.render(); }); await sleep(300); const f = await txt(page, '#adst-p-air'); check('one region: its own figures', new RegExp('Nations with an Airport\\s*' + DF.air.n + '\\b').test(f) && DF.air.n < 40, f.slice(0, 300));
  check('no page errors', !errors.length, errors); await ctx.close(); }
{ const { ctx, page, errors } = await start('dark', { width: 390, height: 844 }); await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await sleep(400);
  check('nothing wider than a phone', (await wide(page)) <= 1, await wide(page)); await page.screenshot({ path: OUT + '/stats-air-phone-dark.png', fullPage: true });
  /* nobody flies yet */
  const none = summarize({ ...G0, rows: rows.slice(43, 45) }); await page.evaluate(d => { const A = window.EDICTUM_PROBE.rs.admst(); A.d[''] = d; window.__game.render(); }, none); await sleep(300);
  check('a world without Airports says so', /None of the 2 nations that played this week has a finished Airport/.test(await txt(page, '#adst-p-air')), (await txt(page, '#adst-p-air')).slice(0, 200)); check('no page errors on a phone', !errors.length, errors); await ctx.close(); }
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

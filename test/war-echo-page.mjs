// The echo of war, in the browser (7 December 2026): the age pyramid year by year with its numbered year groups, births
// each year with the wars shaded and the echo due, on the player's own Statistics page and on a computer nation's, whose
// old wars (ecLore) already show an echo and an echo of an echo; spotting them earns the Demographer honours. Light,
// dark and a phone.
//   python3 build.py
//   node test/war-echo-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rowBirths, birthsSummary } from '../functions/stats-births.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded, settled nation */
async function start(theme, viewport) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await go('map');
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => { for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click(); });
  return { ctx, page, errors, go, act };
}
const tab = async (p, k) => { await p.waitForSelector(`[data-act="st-tab"][data-k="${k}"]`, { state: 'attached' }); await p.evaluate(k => document.querySelector(`[data-act="st-tab"][data-k="${k}"]`).click(), k); await sleep(500); };
const shot = async (p, sel, name) => { const el = await p.$(sel); if (el) await el.screenshot({ path: path.join(OUT, name) }); };
/* an old nation: founded 160 days (80 game years) ago, a long war 60 game years ago and a short one last week */
const oldWars = page => page.evaluate(() => {
  const G = window.__game, n = G.clone(G.S.nation), now = Date.now(), DAY = 864e5;
  const rep = (t0, t1, id, nm, p) => ({ id, nm, t0, t1, p, how: 'peace', a: 3, w: 1, r: 0, tk: 0, ls: 0, m: {}, res: 'draw' });
  n.founded = now - 160 * DAY; delete n.bl;
  n.wrp = [rep(now - 120 * DAY, now - 112 * DAY, 'p-cal', 'Calenland', 0.4), rep(now - 6 * DAY, now - 4 * DAY, 'p-ost', 'Osterhold', 0.1)];
  G.commit(n); G.render();
});
const notes = page => page.evaluate(() => [...document.querySelectorAll('.ec-note')].map(b => ({ k: b.dataset.k, t: b.textContent.trim() })));

/* ── light, a desk: the player's own pyramid ── */
{
  const { ctx, page, errors, go, act } = await start('light', { width: 1280, height: 900 });
  await oldWars(page);
  const bl = await page.evaluate(() => window.__game.S.nation.bl);
  check('the commit hook wrote the births ledger', !!bl && Array.isArray(bl.f) && bl.f.length > 60 && bl.f.some(v => v < 800), bl && { s: bl.s, n: bl.f.length, min: Math.min(...bl.f) });
  check('it remembers both wars', !!bl && bl.w.length === 2, bl && bl.w);
  await go('stats'); await tab(page, 'population');
  const rows = await page.evaluate(() => document.querySelectorAll('.ec-pyr .pp-m').length);
  check('the pyramid has one row a game year, 80 of them', rows === 80, rows);
  check('over a dashed outline of an even history', await page.evaluate(() => !!document.querySelector('.ec-pyr .ec-base')));
  const N = await notes(page);
  check('the war years are named and numbered', N.some(x => x.k === 'war' && /Calenland/.test(x.t)), N);
  check('so is their echo, a generation on', N.some(x => x.k === 'echo'), N);
  check('births each year: a chart with the war years shaded', await page.evaluate(() => !!document.querySelector('.ec-chart') && document.querySelectorAll('.ec-chart .ec-war').length >= 1));
  check('and the echo still due marked ahead', await page.evaluate(() => document.querySelectorAll('.ec-chart .ec-echo').length >= 1));
  const vital = await page.evaluate(() => document.querySelector('#main').textContent);
  check('the census rows still give births and deaths a day', /Births a day \(est\.\)/.test(vital) && /Deaths a day \(est\.\)/.test(vital));
  /* pick the war's notch: the band lights, the caption says it, no honour for a war */
  const iw = N.findIndex(x => x.k === 'war' && /Calenland/.test(x.t));
  await page.evaluate(i => document.querySelectorAll('.ec-note')[i].click(), iw); await sleep(200);
  const lit = await page.evaluate(() => ({ band: !!document.querySelector('.ec-band.on'), note: !!document.querySelector('.ec-note.on[aria-pressed="true"]'), cap: document.querySelector('.ec-cap').textContent }));
  check('picking a year group lights its band and fills the caption', lit.band && lit.note && /Calenland/.test(lit.cap), lit);
  check('a war is not an echo: no honour yet', await page.evaluate(() => !(window.__game.S.nation.dmg || {}).o));
  const ie = N.findIndex(x => x.k === 'echo');
  await page.evaluate(i => document.querySelectorAll('.ec-note')[i].click(), ie);
  check('spotting the echo on your own pyramid: Demographer', await until(() => page.evaluate(() => +(window.__game.S.nation.dmg || {}).o > 0)));
  await sleep(400);
  check('the save redraws the page, and the echo stays lit', await page.evaluate(i => !!document.querySelectorAll('.ec-note')[i]?.classList.contains('on') && !!document.querySelector('.ec-band.on'), ie));
  await shot(page, '#main', 'war-echo-own.png');
  /* a computer nation's old wars */
  const npc = await page.evaluate(() => { const L = window.EDICTUM_PROBE.echo.ecLore(); return L.length ? L[0].x : ''; });
  check('the region has old wars between its computer nations', !!npc, npc);
  if (npc) {
    await act('st-open', { id: npc, k: 'population' }); await until(() => page.evaluate(id => window.__game.S.view === 'stats' && window.__game.S.statsFor === id, npc)); await sleep(500);
    const M = await notes(page);
    check('a computer nation’s pyramid shows its old wars', M.some(x => x.k === 'war' && /the War of /.test(x.t)), M);
    check('their echo', M.some(x => x.k === 'echo'), M);
    check('and an echo of the echo', M.some(x => x.k === 'echo2'), M);
    const i2 = M.findIndex(x => x.k === 'echo2');
    if (i2 >= 0) await page.evaluate(i => document.querySelectorAll('.ec-note')[i].click(), i2);
    check('spotting it there: Reading the Generations and Grandchildren of the War', await until(() => page.evaluate(() => { const d = window.__game.S.nation.dmg || {}; return +d.x > 0 && +d.e > 0; })));
    await shot(page, '#main', 'war-echo-npc.png');
  }
  /* the admin portal's Births tab, drawn from forty ledgers like this one, some a few years apart */
  const L0 = await page.evaluate(() => window.__game.S.nation.bl);
  const R = Array.from({ length: 40 }, (_, i) => rowBirths({ bl: { ...L0, s: L0.s - (i % 5), b: L0.b.map(v => v * (0.5 + i / 40)) } })), now = Date.now();
  const B = birthsSummary(R, now);
  check('the summary counts forty nations, some at war', B.nations === 40 && B.war.some(w => w > 0), { n: B.nations, war: Math.max(...B.war) });
  await page.evaluate(B => { const box = document.createElement('div'); box.id = 'ec-admin'; box.className = 'adm-main'; box.style.cssText = 'position:fixed;inset:0;overflow:auto;background:var(--paper,#fff);padding:24px;z-index:99999'; box.innerHTML = window.EDICTUM_PROBE.echo.stBirths({ bt: B }); document.body.appendChild(box); }, B);
  const adm = await page.evaluate(() => ({ chart: !!document.querySelector('#ec-admin .ec-chart'), war: document.querySelectorAll('#ec-admin .ec-war').length, csv: !!document.querySelector('#ec-admin [data-act="st-births-csv"]'), rows: document.querySelectorAll('#ec-admin table tr').length }));
  check('admin › Statistics › Births: the chart with the years at war, a table and a CSV button', adm.chart && adm.war > 0 && adm.csv && adm.rows > 10, adm);
  await shot(page, '#ec-admin', 'war-echo-admin.png');
  await page.evaluate(() => document.getElementById('ec-admin').remove());
  check('no page errors', errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

/* ── dark, a phone ── */
{
  const { ctx, page, errors, go } = await start('dark', { width: 375, height: 812 });
  await oldWars(page);
  await go('stats'); await tab(page, 'population');
  const fit = await page.evaluate(() => { const b = document.querySelector('.ec-pyr'), c = document.querySelector('.ec-chart'); return !!b && !!c && b.getBoundingClientRect().right <= innerWidth + 1 && c.getBoundingClientRect().right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
  check('on a phone the pyramid and the chart fit the screen', fit);
  const tall = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.ec-note')].map(b => b.getBoundingClientRect().height)));
  check('each year group’s line is a tap target of 40 px or more', tall >= 40, tall);
  await shot(page, '#main', 'war-echo-phone-dark.png');
  check('no page errors (phone)', errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

// Provinces: suggested borders, in the running game (11 December 2026). The Provinces page's Suggest borders panel:
// the count, Add to my map and Redraw everything, Balance by, the plan drawn on the map, Use these, Try another and
// Cancel; the bell's "room for one more" that opens the panel. test/province-borders.test.mjs covers the planner itself.
//   python3 build.py
//   node test/province-borders.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const provs = () => page.evaluate(() => window.__game.S.nation.prov.l.map(q => ({ id: q.id, nm: q.nm, s: q.s, g: q.g && q.g.nm })));
const plan = () => page.evaluate(() => { const v = window.EDICTUM_PROBE.PSG.prvSgCur(); return v ? { err: v.err || '', same: !!v.same, got: v.got, k: v.k, mode: v.mode, by: v.by, drawn: !!v.N, added: v.info ? v.info.added.length : 0, kept: v.info ? v.info.kept.length : 0 } : null; });
const pressed = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.getAttribute('aria-pressed') : null; }, sel);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Westmark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* land around the capital, about 70 hexes, and two more cities on it */
  await edit((n, now, G) => {
    const M = G.MAP, cap = n.cities[0].c, T = G.XP().territory(), mi = T.list.findIndex(x => x.me), d = 864e5, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length) { const c = q.shift(), k = dist.get(c); if (k >= 6) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; if (T.owner[nb] >= 0 && T.owner[nb] !== mi) continue; dist.set(nb, k + 1); q.push(nb); } }
    const have = new Set((n.claims || []).map(e => e.c));
    n.claims = (n.claims || []).concat([...dist.keys()].filter(c => !have.has(c) && c !== cap).map((c, i) => ({ c, t: now - d + i })));
    const far = [...dist.entries()].filter(([, k]) => k >= 4).sort((x, y) => y[1] - x[1]).map(([c]) => c);
    n.cities.push({ id: 'c1', c: far[0], nm: 'Fenwick', t: now - 6 * d, b: [] });
    n.cities.push({ id: 'c2', c: far[Math.floor(far.length / 2)], nm: 'Ashmere', t: now - 3 * d, b: [] });
  });
  await sleep(500);
  await page.evaluate(() => window.__game.SL.prvSwitch(true)); await sleep(400);
  const room = await page.evaluate(() => window.EDICTUM_PROBE.PSG.prvSgRoom(window.__game.S.nation));
  check('the test nation has provinces on, and room for three or more', room && room.max >= 3 && room.act >= 1, JSON.stringify(room));

  /* the panel */
  await go('provinces');
  check('the page offers Suggest borders beside Edit borders', await page.locator('.prv-bar #prv-sg').count() === 1 && await pressed('#prv-sg') === 'false');
  await page.click('#prv-sg'); await sleep(400);
  check('it opens the panel: one more than now, Add to my map, by land', await page.locator('#prv-plan').count() === 1 && (await txt('#prv-sg-k')) === String(room.act + 1)
    && await pressed('#prv-sg-mode-add') === 'true' && await pressed('#prv-sg-by-land') === 'true' && await pressed('#prv-sg') === 'true', await txt('#prv-plan'));
  let p = await plan();
  check('a plan is ready and drawn on the page’s map', p && !p.err && p.drawn && p.added === 1, JSON.stringify(p));
  check('the panel names the new one and says no other border moves', /New: .+\(.*Governor .+\)\./.test(await txt('#prv-sg-v') || '') && /No other border moves\./.test(await txt('#prv-sg-v') || ''), await txt('#prv-sg-v'));
  /* with dukes and duchesses (province-titles.mjs), the panel names the new one's title */
  await edit(n => { n.prov.lt = 'duke'; }); await sleep(400);
  check('the panel uses the nation’s title for the new leader', /New: .+\(.*(Duke|Duchess) .+\)\./.test(await txt('#prv-sg-v') || ''), await txt('#prv-sg-v'));
  await edit(n => { delete n.prov.lt; }); await sleep(400);
  check('the map hint says the map shows the plan', /suggested borders/.test(await txt('#prv-kbd') || ''), await txt('#prv-kbd'));
  await page.screenshot({ path: path.join(OUT, 'province-borders-add.png'), fullPage: false });

  /* the count, the balance, Try another */
  await page.click('#prv-sg-more'); await sleep(300);
  check('+ asks for one more', (await txt('#prv-sg-k')) === String(room.act + 2) && (await plan()).k === room.act + 2);
  await page.click('#prv-sg-by-people'); await sleep(300);
  check('Balance by people is chosen', await pressed('#prv-sg-by-people') === 'true' && (await plan()).by === 'people');
  await page.click('#prv-sg-by-cities'); await sleep(300);
  check('and by cities', await pressed('#prv-sg-by-cities') === 'true' && (await plan()).by === 'cities');
  await page.click('#prv-sg-by-land'); await sleep(300);
  await page.click('#prv-sg-again'); await sleep(300);
  p = await plan();
  check('Try another still gives a plan', p && !p.err && p.got === room.act + 2, JSON.stringify(p));

  /* Cancel changes nothing */
  const before = await provs();
  await page.click('#prv-sg-cancel'); await sleep(300);
  check('Cancel closes the panel and changes nothing', await page.locator('#prv-plan').count() === 0 && JSON.stringify(await provs()) === JSON.stringify(before));

  /* Use these */
  await page.click('#prv-sg'); await sleep(300);
  await page.click('#prv-sg-more'); await sleep(300);
  const want = room.act + 2;
  await page.click('#prv-sg-use'); await sleep(500);
  const after = await provs();
  check('Use these saves the plan: two more, the ones before kept as they were', after.length === want && before.every(b => after.some(a => a.id === b.id && a.nm === b.nm && a.s === b.s && a.g === b.g)), JSON.stringify(after));
  check('the panel closes and a line says what changed', await page.locator('#prv-plan').count() === 0 && /^Westmark now has \d+ provinces\. New: /.test(await txt('#prv-msg') || ''), await txt('#prv-msg'));
  check('the history keeps it', await page.evaluate(() => window.__game.S.nation.log.some(l => l.k === 'provdraw')));

  /* Redraw everything, with fewer */
  await page.click('#prv-sg'); await sleep(300);
  await page.click('#prv-sg-mode-redraw'); await sleep(300);
  while (+(await txt('#prv-sg-k')) > 2) { await page.click('#prv-sg-less'); await sleep(250); }
  p = await plan();
  const v = await txt('#prv-sg-v') || '';
  check('Redraw everything with fewer keeps some, ends the rest, and says whose governors step down', p && !p.err && p.mode === 'redraw' && p.got === 2 && /Kept, with their names, leaders and flags: /.test(v) && /(ends|end); .+ steps? down\./.test(v), v);
  await page.screenshot({ path: path.join(OUT, 'province-borders-redraw.png'), fullPage: false });
  const mid = await provs();
  await page.click('#prv-sg-use'); await sleep(500);
  const two = await provs();
  check('and Use these leaves two, each one of those before', two.length === 2 && two.every(t => mid.some(m => m.id === t.id && m.nm === t.nm && m.g === t.g)), JSON.stringify(two));

  /* Edit borders closes the panel */
  await page.click('#prv-sg'); await sleep(300);
  await page.click('#prv-edit'); await sleep(300);
  check('Edit borders closes the panel', await page.locator('#prv-plan').count() === 0);
  await page.click('#prv-edit'); await sleep(200);

  /* the bell: a new step of room */
  await edit(n => { n.prm = { s: 1, t: 0 }; }); await sleep(300);
  const prm = await page.evaluate(() => window.__game.S.nation.prm);
  check('a save with more room than before marks the new step', prm && prm.s === room.max && prm.t > 0, JSON.stringify(prm));
  await go('nation');
  await page.click('.bell'); await sleep(400);
  const note = page.locator('.notif-pop .nt', { hasText: 'has room for' });
  check('the bell says there is room for a third province', await note.count() === 1 && /Westmark has room for a third province\. Suggest borders\?/.test(await note.textContent()), await txt('.notif-pop'));
  await note.click(); await until(() => page.evaluate(() => window.__game.S.view === 'provinces')); await sleep(500);
  check('and opens the panel on the Provinces page', await page.locator('#prv-plan').count() === 1 && (await txt('#prv-sg-k')) === '3', await txt('#prv-sg-k'));
  await page.screenshot({ path: path.join(OUT, 'province-borders-bell.png'), fullPage: false });

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

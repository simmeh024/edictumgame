// Land cut off from your capital, in the browser (1 December 2026): raise a real artificial island off the nation's
// coast and check the whole chain on the running page. What the places come to, that economy() charges it as demand,
// the line in the stockpile's breakdown, the map's hex panel and tooltip, the map key's toggle and legend, and the
// achievement. Light and dark.
//   python3 build.py
//   node test/cut-off-land-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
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
/* raise a real artificial island off the nation's coast, as the island edict does (n.isl). The edict's own site
   finder depends on where the nation happened to settle, so fall back to the nearest clear patch of open sea that
   touches none of the nation's land: either way the land is held through the game's own machinery. The home is a place
   the game suggests at random: 6 of 300 were 19 to 23 hexes from such a patch, and a search of 18 found none (CI, 23 Dec). */
const raise = (page, name) => page.evaluate(name => {
  const G = window.__game, C = window.EDICTUM_PROBE.CUT(), I = window.EDICTUM_PROBE.isl, MAP = G.MAP;
  const T = C.territory(), idx = T.byId[C.myId()], cap = T.list[idx].cap;
  const nbrs = c => { const o = []; for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0) o.push(v); } return o; };
  const open = c => MAP.T[c] < 2 && T.owner[c] < 0 && !G.LK.isLake(c) && nbrs(c).every(v => T.owner[v] !== idx);
  let cells = null;
  for (const size of [5, 4]) for (let k = 0; k < 6 && !cells; k++) cells = I.site(T, idx, size, name + ':' + k) || null;
  if (!cells) {
    const seen = new Set([cap]), q = [[cap, 0]];
    for (let i = 0; i < q.length && !cells; i++) {
      const [c, dist] = q[i];
      if (dist >= 3 && open(c)) { const g = [c]; for (const v of nbrs(c)) { if (g.length >= 4) break; if (open(v)) g.push(v); } if (g.length >= 4) cells = g; }
      if (dist < 60) for (const v of nbrs(c)) if (!seen.has(v)) { seen.add(v); q.push([v, dist + 1]); }
    }
  }
  if (!cells) return null;
  const n = G.clone(G.S.nation), now = Date.now();
  n.isl = cells.map((c, j) => ({ c, t: now + j, i: 1 }));
  n.isn = { 1: name };
  G.commit(n); G.render();
  return cells;
}, name);
/* what the nation uses a day, and what the charge says it is */
const figures = page => page.evaluate(() => {
  const G = window.__game, C = window.EDICTUM_PROBE.CUT(), T = C.territory();
  const E = C.economy(), di = E.byDoc.get(G.S.nation), a = C.cityState(T).agg[di];
  const places = C.mpCutMine(T).map(p => ({ cells: p.cells.slice(), gap: p.gap, free: p.free, tot: p.tot, bill: { ...p.bill }, harbour: p.harbour, ship: p.ship }));
  return { places, upX: a.upX ? { ...a.upX } : null, cutHx: a.cutHx || 0, cutPaying: a.cutPaying || 0, up: { ...a.up },
    dem: { food: E.dem.food[di], goods: E.dem.goods[di], oil: E.dem.oil[di] }, held: E.held[di], di };
});

{
  const { ctx, page, errors, go, act } = await start('light', { width: 1280, height: 900 });
  check('the probe has the charge', await page.evaluate(() => typeof window.EDICTUM_PROBE.CUT === 'function' && window.EDICTUM_PROBE.CUT().MP_CUT.rate.food === 0.06));
  const before = await figures(page);
  check('a fresh nation holds nothing cut off', before.places.length === 0 && before.upX === null, before.places);

  const isle = await raise(page, 'Testholm');
  check('an island of 4 or 5 hexes rose from the sea off the coast', Array.isArray(isle) && isle.length >= 4, isle);
  await sleep(400);
  const after = await figures(page);
  check('it is one place of its own, and every hex of it is counted', after.places.length === 1 && after.cutHx === isle.length && after.places[0].cells.length === isle.length, after.places);
  check('the nation really holds the new land', after.held === before.held + isle.length, { before: before.held, after: after.held });
  const p = after.places[0];
  check('with a gap of at least one hex of water, and a bill in food, goods and oil', p.gap >= 1 && !p.free && p.bill.food > 0 && p.bill.goods > 0 && p.bill.oil > 0, p);
  const C = await page.evaluate(() => window.EDICTUM_PROBE.CUT().MP_CUT);
  const want = r => C.rate[r] * isle.length * Math.sqrt(p.gap);
  check('the bill is the rate a hex times the root of the gap', ['food', 'goods', 'oil'].every(r => near(p.bill[r], want(r))), { bill: p.bill, want: { food: want('food'), goods: want('goods'), oil: want('oil') } });
  check('the aggregate carries it as upX, nothing in timber or iron', near(after.upX.oil, p.bill.oil) && after.upX.timber === 0 && after.upX.iron === 0, after.upX);
  check('economy() charges it as demand: goods and oil up by exactly the bill', near(after.dem.goods - before.dem.goods, p.bill.goods) && near(after.dem.oil - before.dem.oil, p.bill.oil),
    { goods: after.dem.goods - before.dem.goods, oil: after.dem.oil - before.dem.oil, bill: p.bill });
  check('…and food by the bill as well as what the new land’s people eat', after.dem.food - before.dem.food > p.bill.food - 1e-9, { food: after.dem.food - before.dem.food, bill: p.bill.food });

  /* the stockpile's breakdown */
  await go('cities');
  await act('res-bd', { r: 'food' });
  const bd = await page.evaluate(() => { const r = document.getElementById('rbd-root'); return r ? r.textContent : ''; });
  check('the food breakdown gives it a line of its own', /Land cut off from your capital \(\d+ hexes in one place\)/.test(bd), (bd.match(/Land cut off[^·]*/) || [''])[0]);
  check('…and building upkeep is left exactly as it was', ['food', 'timber', 'iron', 'oil', 'goods'].every(r => near(after.up[r], before.up[r])), { before: before.up, after: after.up });
  await page.screenshot({ path: path.join(OUT, 'cut-off-land-breakdown.png') });
  await page.evaluate(() => { const b = document.querySelector('#rbd-root [data-act="rbd-x"],#rbd-root .modal-x,#rbd-root button'); if (b) b.click(); });

  /* the map: the hex panel, the tooltip, the key and the legend */
  await go('map');
  const panel = await page.evaluate(cell => {
    const G = window.__game; G.S.mapCell = cell; G.S.mapSel = cell; G.render();
    const sec = document.querySelector('.mp-cut-pn');
    return { html: sec ? sec.textContent : null };
  }, isle[0]);
  check('the hex panel says the place is cut off, with its name and what it takes', panel.html && /Cut off from/.test(panel.html) && /Testholm/.test(panel.html) && /Holding it takes/.test(panel.html), panel.html);
  check('…and what would bring it down', panel.html && /Harbour/.test(panel.html) && /sea tunnel/.test(panel.html), panel.html);
  const key = await page.evaluate(() => ({
    tog: [...document.querySelectorAll('[data-mp-opt="cut"]')].length,
    legend: /Dashed red shading: land cut off from your capital/.test(document.body.textContent),
  }));
  check('the map key offers Land cut off, and the legend explains the shading', key.tog === 1 && key.legend, key);
  /* for the picture: put the land-credit prompt aside, sail out to the island and select a hex of it */
  await page.evaluate(() => { for (const b of document.querySelectorAll('button,a')) if (/^Not now$/i.test(b.textContent.trim())) b.click(); });
  await page.evaluate(cell => window.__game.FS().mapAt(cell, 0.9), isle[0]);
  await sleep(1200);
  const shot = await page.evaluate(cell => {
    const G = window.__game; G.S.mapClaim = null; G.S.mapTarget = null; G.S.mapCell = cell; G.S.mapSel = cell; G.render();
    const sec = document.querySelector('.mp-cut-pn');
    return { panel: !!sec, text: sec ? sec.textContent : '' };
  }, isle[0]);
  check('the island is on screen with its panel beside it', shot.panel && /Cut off from/.test(shot.text), shot.text);
  await page.screenshot({ path: path.join(OUT, 'cut-off-land-map.png') });
  await page.evaluate(() => { const s = document.querySelector('.mp-cut-pn'); if (s) s.scrollIntoView({ block: 'center' }); });
  await sleep(250);
  const sec = await page.$('.mp-cut-pn');
  if (sec) await sec.screenshot({ path: path.join(OUT, 'cut-off-land-panel.png') });

  const ach = await page.evaluate(() => {
    const G = window.__game, C = window.EDICTUM_PROBE.CUT(), BY = G.M200P().ACH_BY_ID;
    const run = id => { const a = BY[id]; return a ? a.f({ n: G.S.nation, id: C.myId(), now: Date.now(), me: true, npc: false, m: {} }) : null; };
    return { one: run('land-cut1'), two: run('land-cut2'), defined: !!BY['land-cut1'] && !!BY['land-cut2'] };
  });
  check('Across the Water scores from the live land, and Well Provisioned waits for a Harbour out there', ach.defined && ach.one === 1 && ach.two === 0, ach);
  check('no page errors', errors.length === 0, errors);
  await ctx.close();
}

/* dark, and a phone */
{
  const { ctx, page, errors, go } = await start('dark', { width: 390, height: 844 });
  const darkIsle = await raise(page, 'Nightholm');
  check('an island off the dark coast too', Array.isArray(darkIsle) && darkIsle.length >= 4, darkIsle);
  await sleep(400);
  await go('map');
  const dark = await page.evaluate(() => {
    const G = window.__game, C = window.EDICTUM_PROBE.CUT(), P = C.mpCutMine(C.territory());
    if (P.length) { G.S.mapClaim = null; G.S.mapTarget = null; G.S.mapCell = P[0].cells[0]; G.S.mapSel = P[0].cells[0]; G.render(); }
    return { places: P.length, panel: !!document.querySelector('.mp-cut-pn') };
  });
  check('dark, on a phone: the place and its panel', dark.places === 1 && dark.panel, dark);
  await page.screenshot({ path: path.join(OUT, 'cut-off-land-dark.png') });
  check('no page errors in dark', errors.length === 0, errors);
  await ctx.close();
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} failed` : '\nall ok');
process.exit(failed ? 1 : 0);

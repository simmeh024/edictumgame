// Tiers III and IV of the Production and Society buildings (31 December 2026, docs/city-tiers.md), driven in a browser: a
// gold II Steelworks offers the Industrial Complex with its price, its gold and "Your line now"; the retool is paid, stopped
// (half the materials, all the gold back) and finished; a tier III upgrade takes gold; the Industrial Heartland follows and
// is the last; what a tier IV Factory, Market Hall, Harbour and Map Room do; the city's page and the Help page.
//   python3 build.py
//   node test/city-tiers-page.mjs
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const S = (f, a) => page.evaluate(f, a);
const fac = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation.cities[0].b.find(b => b.k === 'factory') || null)));
const gold = () => S(() => Math.round(window.__game.HB3().rareNow(window.__game.S.nation, 'gold', Date.now()) * 100) / 100);
const stock = () => S(() => { const st = window.__game.HB3().stockNow(window.__game.S.nation, Date.now()); return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.floor(v)])); });
const drw = () => S(() => ((document.querySelector('#cx-drw') || {}).textContent || '').replace(/\s+/g, ' ').trim());
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const openCity = async () => { await go('cities'); const id = await S(() => window.__game.S.nation.cities[0].id); await act('cx-sel', { id }); await act('cx-tab', { k: 'b' }); await sleep(400); };
/* the city's buildings, all standing for days; and the stores and gold filled */
const setB = L => edit(new Function('n', 'now', 'G', `const c=n.cities[0];c.b=${JSON.stringify(L)}.map(x=>Object.assign({s:now-9*864e5,d:now-8*864e5,a:1},x));n.stock={food:2790,timber:2790,iron:2790,oil:2790,goods:2790};n.stockAt=now;n._stockSet=true;`));
const WH = { k: 'warehouse', wl: 2 };
const quote = t => S(t => { const G = window.__game, P = G.HB3(), n = G.S.nation, ct = P.cityState(P.territory()).all.find(c => c.id === n.cities[0].id); return JSON.parse(JSON.stringify(P.tierQuote(n, ct, 'factory', t))); }, t);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Ironmere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, g = G.DS().grid(), out = [];
    for (let c = 0; c < M.N; c++) { if (M.T[c] < 2) continue; let sea = 0; for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j >= 0 && g.band[j] === 0) sea++; } if (sea >= 2) out.push(c); }
    const mid = (M.ROWS / 2 | 0) * M.COLS + (M.COLS / 3 | 0); out.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); return out.slice(0, 16); });
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  await sleep(300);

  /* a gold II Steelworks and no gold */
  await setB([{ k: 'factory', tr: 2, ln: 'steel', ug: 5 }, WH]);
  await openCity();
  await page.click('.cx-ta.tier-choose[data-k="factory"]'); await sleep(400);
  const Q = await quote(3); let r = await drw();
  check('a gold II Steelworks offers the Industrial Complex, with 5 gold on its price', r.includes('Industrial Complex · ') && r.includes(`5 gold · ${Q.hours} h`) && Q.gold === 5, r.slice(0, 400));
  check('no gold: said, with a way to trade for it', /You need [^.]*5 gold more\./.test(r) && /Trade for gold/.test(r), r.slice(0, 500));
  const pick = await page.$$eval('#cx-drw .tier-pick li', L => L.map(l => l.textContent.replace(/\s+/g, ' ').trim()));
  check('three lines, the Blast Furnace Works marked as the line it has', pick.length === 3 && pick.filter(t => /Your line now/.test(t)).length === 1 && /^Blast Furnace Works Your line now/.test(pick[1]), pick);
  check('the choices say the line may change, and name the upgrades’ gold', /keep its line or change to another/.test(r) && /gold bars on the price too \(4, 8, 15, 25, 38\)/.test(r), r.slice(300, 900));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'city-tiers-offer.png') });

  /* paid, stopped, started again and finished */
  await edit((n, now, G) => { G.HB3().rareAdd(n, 'gold', 500); }); await sleep(300);
  if (!(await page.$('#cx-drw .tier-pick'))) { await page.click('#cx-drw [data-act="tier-pick"][data-k="factory"]'); await sleep(300); }
  const s0 = await stock(), g0 = await gold();
  await page.click('#cx-drw [data-act="tier-go"][data-ln="steel"]'); await sleep(400);
  let b = await fac(); const s1 = await stock(), g1 = await gold();
  check('the retool is under way: tier III, 5 gold and the materials paid', b.tu && b.tu.l === 3 && b.tu.ln === 'steel' && b.tu.g === 5 && Math.round(g0 - g1) === 5 && Object.keys(Q.cost).every(k => Math.abs(s0[k] - s1[k] - Q.cost[k]) <= 1), { b, s0, s1, Q });
  await S(() => window.__game.HB3().tierStop(window.__game.S.nation.cities[0].id, 'factory')); await sleep(300);
  b = await fac(); check('stopped: every gold bar back', !b.tu && Math.round(await gold() - g1) === 5, b);
  await setB([{ k: 'factory', tr: 2, ln: 'steel', ug: 5 }, WH]);
  await edit((n, now) => { const f = n.cities[0].b.find(x => x.k === 'factory'); f.tu = { l: 3, ln: 'steel', s: now - 2e6, d: now - 1e6, g: 5 }; }); await sleep(200);
  b = await fac(); check('finished: tier III, the line kept, its upgrades back to none', b.tr === 3 && b.ln === 'steel' && !b.tu && !b.ug, b);

  /* a city tile names the gold of the next upgrade (31 December 2026, the Materials Laboratory's change): once, at the tier it stands at */
  const tile = async (t, u) => { await setB([{ k: 'factory', tr: t, ln: 'steel', ug: u }, WH]); await openCity(); return S(() => { const e = document.querySelector('.cx-tile[id$="-factory"]'), a = e.querySelector('.cx-ta'); return { g: [...e.querySelectorAll('.xu-gold')].map(x => x.textContent.trim()), s: e.querySelector('.cx-ts').textContent.replace(/\s+/g, ' '), say: a ? a.getAttribute('aria-label') : '' }; }); };
  for (const [t, u, g] of [[3, 0, 4], [3, 4, 38], [4, 0, 6], [4, 4, 48]]) { const x = await tile(t, u), say = x.say.match(/\d+ gold\b/g) || [];
    check(`the tile of a tier ${t} Factory with ${u} upgrades asks for ${g} gold, once`, x.g.join() === g + ' gold' && say.join() === g + ' gold', x); }
  await page.locator('.cx-tile[id$="-factory"]').screenshot({ path: path.join(OUT, 'city-tiers-tile.png') });
  await setB([{ k: 'factory', tr: 3, ln: 'steel' }, WH]);

  /* a tier III upgrade, in gold */
  await openCity(); await page.click('.cx-tile .cx-tl[data-k="factory"]'); await sleep(400);
  r = await drw(); check('the first tier III upgrade names its 4 gold', /1 of 5, [^·]*· [^·]*· 4 gold · /.test(r) && !/Plan all/.test(r), r.slice(0, 500));
  const g2 = await gold(); await page.click('#cx-drw [data-act="cx-up"][data-k="factory"]'); await sleep(400);
  b = await fac(); check('started: 4 gold paid', b.uu && b.uu.u === 1 && b.uu.g === 4 && Math.round(g2 - await gold()) === 4, b);

  /* tier IV, and no further */
  await setB([{ k: 'factory', tr: 3, ln: 'steel', ug: 5 }, WH]); await openCity();
  await page.click('.cx-ta.tier-choose[data-k="factory"]'); await sleep(400);
  r = await drw(); check('a gold III Factory offers the Industrial Heartland, with 20 gold', /Industrial Heartland · /.test(r) && / · 20 gold · /.test(r) && /National Steelworks Your line now/.test(r), r.slice(0, 500));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'city-tiers-four.png') });
  await setB([{ k: 'factory', tr: 4, ln: 'steel', ug: 5 }, { k: 'market', tr: 4, ln: 'trading' }, { k: 'harbour', tr: 4, ln: 'abyssal', ug: 5 }, { k: 'maproom', tr: 4, ln: 'terra', l2: 'carto', ug: 5 }, WH]);
  const F = await S(() => { const G = window.__game, P = window.EDICTUM_PROBE.T34(), n = G.S.nation, CS = P.cityState(P.territory()), ct = CS.all.find(c => c.id === n.cities[0].id), a = CS.agg[ct.hi], h = G.DS().harbours(n)[0];
    return { goods: ct.buildOutput.goods, mk: ct.mk, army: a.army, pr: a.pr0, hm: h.hm, band: h.band, roll: P.t34Roll(n), next: P.bTier('factory', 5) }; });
  check('at tier IV: goods and army from the Factory, the economy from the Market Hall, ×4 hauls, the trench, +2 on every expedition', Math.abs(F.goods - (72 + 64)) < 1e-6 && Math.abs(F.army - 0.16) < 1e-9 && F.pr >= 0.16 && F.hm === 400 && F.band === 3 && F.roll === 2 && F.next === null, F);
  await openCity(); await page.click('.cx-tile .cx-tl[data-k="factory"]'); await sleep(400);
  r = await drw(); check('nothing past tier IV is offered', !/retool ·|Choose tier/.test(r) && /National Steelworks/.test(r), r.slice(0, 400));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'city-tiers-top.png') });

  const help = await S(async () => { await window.EDICTUM_PROBE.lazy().lzLoad('help'); return window.__game.HB3().tierHelp(); });
  check('Help: what each climb takes, and that a line may change', /95 bars for the Factory/.test(help) && /138 bars for the Factory/.test(help) && /keep the building’s line or change to another/.test(help), help.slice(-900));
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

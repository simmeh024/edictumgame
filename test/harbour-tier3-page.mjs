// The Harbour's tier III (13 December 2026), driven in a browser: a gold II Salvage Port offers the Sovereign Port with
// its price, gold and the storage it needs; the two lines; the retool paid in materials and gold, stopped (half the
// materials and all the gold back) and finished; an Abyssal Yard's haul, reach, three ships and the trench; a tier III
// block with its gold, started and stopped; an Admiralty's landing reach and navy; and the Help page.
//   python3 build.py
//   node test/harbour-tier3-page.mjs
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
const hb = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation.cities[0].b.find(b => b.k === 'harbour') || null)));
const gold = () => S(() => Math.round(window.__game.HB3().rareNow(window.__game.S.nation, 'gold', Date.now()) * 100) / 100);
const stock = () => S(() => { const st = window.__game.HB3().stockNow(window.__game.S.nation, Date.now()); return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.floor(v)])); });
/* the city's side drawer, where a building's blueprint opens (the Cities page of 30 November 2026) */
const drw = () => S(() => ((document.querySelector('#cx-drw') || {}).textContent || '').replace(/\s+/g, ' ').trim());
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
/* the capital's own page, on its Buildings tab */
const openCity = async () => { await go('cities'); const id = await S(() => window.__game.S.nation.cities[0].id); await act('cx-sel', { id }); await act('cx-tab', { k: 'b' }); await sleep(400); };
const setHarbour = b => edit(new Function('n', 'now', `const B=${JSON.stringify(b)},c=n.cities[0];c.b=c.b.filter(x=>x.k!=='harbour').concat(Object.assign({k:'harbour',s:now-9*864e5,d:now-8*864e5,a:1},B));`));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Saltmarsh');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  /* on a shore of the open sea (a land hex beside the shelf, near the middle of the map), as test/deep-sea-page.mjs settles */
  await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, g = G.DS().grid(), out = [];
    for (let c = 0; c < M.N; c++) { if (M.T[c] < 2) continue; let sea = 0; for (let d = 0; d < 6; d++) { const j = M.nbr[c * 6 + d]; if (j >= 0 && g.band[j] === 0) sea++; } if (sea >= 2) out.push(c); }
    const mid = (M.ROWS / 2 | 0) * M.COLS + (M.COLS / 3 | 0); out.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); return out.slice(0, 16); });
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  await sleep(400);

  /* a gold II Salvage Port, a Warehouse at level 1 (1,600 of each), and no gold */
  await edit((n, now) => { const c = n.cities[0], d = 864e5;
    c.b = [{ k: 'harbour', s: now - 9 * d, d: now - 8 * d, a: 1, tr: 2, ln: 'salvage', ug: 5 }, { k: 'warehouse', s: now - 9 * d, d: now - 8 * d, a: 1, wl: 1 }];
    n.stock = { food: 1500, timber: 1500, iron: 1500, oil: 1500, goods: 1500 }; n.stockAt = now; n._stockSet = true; });
  await openCity();
  await page.click('.cx-ta.tier-choose[data-k="harbour"]'); await sleep(400);
  /* what this nation pays and waits, with its cabinet's and government's bonuses on the materials and time, never the gold */
  const Q = await S(() => { const G = window.__game, P = G.HB3(), n = G.S.nation; let ct = null; try { ct = P.cityState(P.territory()).all.find(c => c.id === n.cities[0].id) || null; } catch (e) { ct = null; } return JSON.parse(JSON.stringify(P.tierQuote(n, ct, 'harbour', 3))); });
  const QT = ['food', 'timber', 'oil', 'goods'].map(k => Q.cost[k] + ' ' + k).join(', ');
  let r = await drw();
  check('the gold II Salvage Port offers tier III: the Sovereign Port, its price with 5 gold, and its time', /Close choices/.test(r) && r.includes(`Sovereign Port · ${QT} · 5 gold · ${Q.hours} h`) && Q.gold === 5, { r: r.slice(0, 400), QT, Q });
  check('short of food, the stores too small for it, and no gold: all said, with a way to trade for gold', /You need \d+ food and 5 gold more\./.test(r) && /Your stores hold 1600 of each, so build or upgrade Warehouses first\./.test(r) && /Trade for gold/.test(r), r.slice(0, 600));
  const lines = await page.$$eval('#cx-drw .tier-pick [data-act="tier-go"]', bs => bs.map(b => b.textContent.trim()));
  check('two lines: the Admiralty and the Abyssal Yard', lines.join(' | ') === 'Retool as an Admiralty | Retool as an Abyssal Yard', lines);
  const pick = await S(() => document.querySelector('#cx-drw .tier-pick').textContent.replace(/\s+/g, ' '));
  check('each says what it does; the blocks\' gold is named', /2 hexes past the 70-hex limit/.test(pick) && /only its ships reach the trench/.test(pick) && /gold bars on the price too \(4, 8, 15, 25, 38\)/.test(pick), pick);
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'harbour-tier3-offer.png') });

  /* room for it: a Warehouse at level 2 (2,800), the materials and 200 gold */
  await edit((n, now, G) => { const c = n.cities[0]; c.b.find(b => b.k === 'warehouse').wl = 2; n.stock = { food: 2790, timber: 2790, iron: 2790, oil: 2790, goods: 2790 }; n.stockAt = now; n._stockSet = true; G.HB3().rareAdd(n, 'gold', 200); });
  await sleep(300);
  const g0 = await gold();
  check('200 gold bars in hand', g0 >= 200, g0);
  if (!(await page.$('#cx-drw .tier-pick'))) { await page.click('#cx-drw [data-act="tier-pick"][data-k="harbour"]'); await sleep(300); }
  r = await drw();
  check('with the stores, materials and gold, nothing stands in the way', !/You need/.test(r) && !(await page.$('#cx-drw [data-act="tier-go"][aria-disabled="true"]')), r.slice(0, 500));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'harbour-tier3-pick.png') });

  /* the retool: paid, stopped (half the materials, all the gold back) */
  const st0 = await stock();
  await page.click('#cx-drw [data-act="tier-go"][data-ln="abyssal"]'); await sleep(400);
  let b = await hb();
  check('the retool is under way: tier III, the Abyssal Yard, 5 gold on it', b && b.tu && b.tu.l === 3 && b.tu.ln === 'abyssal' && b.tu.g === 5 && Math.abs((b.tu.d - b.tu.s) / 36e5 - Q.hours) < 0.05, b);
  let st1 = await stock(), g1 = await gold();
  check('paid: the materials quoted and 5 gold', ['food', 'timber', 'oil', 'goods'].every(k => st0[k] - st1[k] === Q.cost[k]) && Math.round(g0 - g1) === 5, { st0, st1, g0, g1, Q });
  await S(() => window.__game.HB3().tierStop(window.__game.S.nation.cities[0].id, 'harbour')); await sleep(400);
  b = await hb(); const st2 = await stock(), g2 = await gold();
  check('stopped: half the materials and every gold bar back', b && !b.tu && Math.abs(st2.food - st1.food - Q.cost.food / 2) <= 1 && Math.round(g2 - g1) === 5, { st1, st2, g1, g2 });

  /* an Abyssal Yard */
  await setHarbour({ tr: 3, ln: 'abyssal', ug: 0 });
  const yard = await S(() => { const P = window.__game.DS(), n = window.__game.S.nation, h = P.harbours(n)[0]; return { hm: h.hm, reach: h.reach, band: h.band, hl: h.hl, ab: h.ab, ships: P.ships(n), free: P.freeShips(n, P.flNow()) }; });
  check('an Abyssal Yard: ×3, 95 hexes, the trench, three ships free', yard.hm === 300 && yard.reach === 95 && yard.band === 3 && yard.hl === 9 && yard.ab && yard.ships === 3 && yard.free.join() === '0,1,2', yard);
  const trench = await S(() => { const P = window.__game.DS(), g = P.grid(), t = P.flNow(), L = P.spawns(t, t + 5 * 864e5);
    return { TL: g.TL, tc: g.tc, deepLanes: g.L, trench: L.filter(s => s.bd === 3).map(s => [s.kind, s.k]).slice(0, 6), n: L.filter(s => s.bd === 3).length, others: L.filter(s => s.bd < 3).every(s => s.k < 56) }; });
  check('the trench has lanes of its own (from 56) where the map has trench, and its finds are the trench\'s kinds', trench.others && (trench.TL === 0 || trench.trench.every(([k, l]) => ['armada', 'smokers', 'leviathan'].includes(k) && l >= 56)), trench);
  console.log('     the trench on this map:', JSON.stringify(trench));
  await go('explore'); await page.click('.xp-seg[data-v="ds"]').catch(() => {}); await sleep(400);
  const card = await S(() => (document.querySelector('.xp-ship') || {}).textContent || '');
  check('the ship card: three ships provisioned, three home ports', /Three ships are provisioned/.test(card) && /Ship three’s home port/.test(card), card.replace(/\s+/g, ' ').slice(0, 300));
  await page.locator('.xp-ship').screenshot({ path: path.join(OUT, 'harbour-tier3-ships.png') });

  /* a tier III block: 4 gold, started and stopped */
  await openCity();
  await page.click('.cx-tile .cx-tl[data-k="harbour"]'); await sleep(400);
  r = await drw();
  check('the grey III block names its gold, and offers no planning the rest up to gold', /Upgrade to grey/.test(r) && /1 of 5, [^·]*· [^·]*· 4 gold · /.test(r) && !/Plan all/.test(r), r.slice(0, 500));
  await page.locator('#cx-drw').screenshot({ path: path.join(OUT, 'harbour-tier3-block.png') });
  const g3 = await gold();
  await page.click('#cx-drw [data-act="cx-up"][data-k="harbour"]'); await sleep(400);
  b = await hb(); const g4 = await gold();
  check('started: 4 gold on the block', b.uu && b.uu.u === 1 && b.uu.g === 4 && Math.round(g3 - g4) === 4, { b, g3, g4 });
  await S(() => window.__game.HB3().cxUpCancel(window.__game.S.nation.cities[0].id, 'harbour')); await sleep(400);
  b = await hb(); const g5 = await gold();
  check('stopped: the 4 gold back', !b.uu && Math.round(g5 - g4) === 4, { b, g4, g5 });

  /* an Admiralty at gold III: a navy for every Harbour, and its boats past the limit */
  await setHarbour({ tr: 3, ln: 'admiralty', ug: 5 });
  const adm = await S(() => { const n = window.__game.S.nation, P = window.__game.HB3(), h = window.__game.DS().harbours(n)[0], L = P.lndHarbours(n)[0]; return { ds: [h.hm, h.reach, h.adm], lnd: [L.reach, L.hr, L.adm, L.b3], navy: P.lndNavy(n) }; });
  check('an Admiralty at gold III: hauls ×2, a navy (95 hexes by salvage ship), landings 70 and hostile ones 40', JSON.stringify(adm.ds) === '[200,95,true]' && adm.navy && adm.lnd[0] === 70 && adm.lnd[1] === 40 && adm.lnd[2] === true && adm.lnd[3] === 5, adm);

  /* the Help page */
  const help = await S(async () => { await window.EDICTUM_PROBE.lazy().lzLoad('help'); const P = window.__game.HB3(), h = P.HELP_EXT.find(x => x.k === 'deepsea'), l = P.HELP_EXT.find(x => x.k === 'landing'); return { ds: h ? h.body(window.__game.S.nation) : '', lnd: l ? l.body(window.__game.S.nation) : '', tier: P.tierHelp(), ks: P.HELP_EXT.map(x => x.k) }; });
  check('Help: the trench, the Admiralty and tier III', /Tier III and the trench/.test(help.ds) && /An <b>Admiralty<\/b>, a Harbour’s tier III line/.test(help.lnd) && /the Sovereign Port, for .*5 gold bars/.test(help.tier), help.tier.slice(-500));
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

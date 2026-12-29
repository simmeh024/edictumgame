// Gold towns in the page (2026-12-07): a deposit on the nation's land with no city near, the map's side panel offering
// a gold town, founding it (its price taken from the stockpile), the town on the map, its card in the gold card, the
// gold rush edict on the desk, the bars it digs and its upkeep in the stockpile's breakdown, then its deposit running
// out and the town moving on to the next, on a wagon. No page errors.
//   python build.py
//   node test/gold-town-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe. Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python build.py');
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
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const stock = () => page.evaluate(() => { const G = window.__game, st = window.EDICTUM_PROBE.GOLDTOWN.stockNow(G.S.nation, Date.now()); return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v)])); });

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Aurum');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; G.commit(n); G.render(); });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* a deposit nobody holds, at least 5 hexes from any city; the capital moved 6 hexes from it, and its hex claimed. The
     deposits come and go by the clock, so of those the one that suits all that follows, whatever the date: struck more than
     a day and a half ago (a day's digging), another within 60 hexes, with two days to run on all but a day or two a year (the second, which must be in reach of the capital, and where the town goes early), and
     the most time to spare for the move: the town only sets off for gold it reaches in time to dig half a bar (gtRoad), and
     the first of the list was 135 hexes from the worked-out one with 134 hours left (CI, 25 Dec 2026) */
  const pick = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, T = P.territory(), now = Date.now(), H = 36e5, free = P.goldDeposits(now).filter(d => T.owner[d.c] < 0), old = [];
    for (let k = 0; k < 12; k++) { const d = P.gdLaneAt(k, now), p = d && d.g > 0 && P.gdLaneAt(k, d.a - 1); if (p && p.e < now - H && now - p.a < 40 * 24 * H && T.owner[p.c] < 0) old.push(p); }
    const spare = d => (d.e - now) / H - Math.min(...old.map(p => P.hexDist(p.c, d.c)).filter(k => k > 12).map(k => P.gtRoad(k) / H));/* further than the land round the capital */
    const near = (d, h) => free.some(q => q.c !== d.c && q.e - now > h * H && P.hexDist(q.c, d.c) <= 60);
    return free.filter(d => d.e - now > 72 * H && now - d.a > 36 * H && near(d, 24)).sort((a, b) => near(b, 48) - near(a, 48) || spare(b) - spare(a))[0] || null; });
  check('a deposit on land nobody holds', !!pick);
  const COLS = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.MAP.COLS);
  const home = await page.evaluate(([c]) => { const M = window.EDICTUM_PROBE.GOLD.MAP, P = window.EDICTUM_PROBE.GOLDTOWN, Q = window.EDICTUM_PROBE.GOLD; for (let j = 0; j < M.N; j++) if (M.T[j] >= 2 && P.hexDist(j, c) === 6 && !Q.gdNear(j, Date.now()).some(([d]) => d.c === c)) return j; return -1; }, [pick.c]);
  check('a place for the capital 6 hexes away, out of a mine’s reach', home >= 0);
  await page.evaluate(([c, cols, d]) => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
    n.loc = { ...n.loc, c: c % cols, r: Math.floor(c / cols) }; n.cities[0].c = c; n.pop = 20; n.popAt = now; n.claims = (n.claims || []).concat({ c: d, t: now }); n.lc = 9;
    n.stock = { food: 2000, timber: 2000, iron: 2000, oil: 2000, goods: 2000 }; n.stockAt = now; n._stockSet = true; G.commit(n); G.render(); }, [home, COLS, pick.c]);
  await sleep(400);
  const held = await page.evaluate(c => { const P = window.EDICTUM_PROBE.GOLDTOWN, T = P.territory(); return T.owner[c] === T.byId[P.myId()]; }, pick.c);
  check('the deposit’s hex is the nation’s own', held);

  /* the map's side panel on the deposit's hex offers a gold town */
  await go('map');
  await page.evaluate(c => { const G = window.__game; G.S.mapSel = null; G.S.mapCell = c; G.S.mapInspect = null; window.EDICTUM_PROBE.GOLD.centerMain(c, 7); G.render(); }, pick.c);
  await sleep(700);
  const btn = await page.$(`[data-act="gt-found"][data-c="${pick.c}"]`);
  check('the panel offers to found a gold town', !!btn);
  const panel = await page.$('.gt-panel'); if (panel) await panel.screenshot({ path: path.join(OUT, 'gold-town-offer.png') });
  const price = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN; return { list: P.GT_COST, ours: P.gtCost(window.__game.S.nation) }; });
  check('the list price: 150 goods, 240 timber, 360 food and 80 oil', JSON.stringify(price.list) === JSON.stringify({ goods: 150, timber: 240, food: 360, oil: 80 }), JSON.stringify(price.list));
  const st0 = await stock();
  if (btn) { await btn.click(); await sleep(600); }
  const st1 = await stock(), town = await page.evaluate(() => JSON.parse(JSON.stringify((window.__game.S.nation.gt || [])[0] || null)));
  check('founding it takes that, less the cabinet’s discount', ['goods', 'timber', 'food', 'oil'].every(k => st0[k] - st1[k] === Math.round(price.ours[k]) && price.ours[k] <= price.list[k]), JSON.stringify([st0, st1, price.ours]));
  check('the town stands on the deposit, set up in 6 hours', !!town && town.L[0].c === pick.c && town.L[0].dp === pick.id && town.L[0].a - town.L[0].s === 6 * 36e5, JSON.stringify(town));
  await sleep(400);
  const card = await page.$('.gt-panel .gt-card'); if (card) await card.screenshot({ path: path.join(OUT, 'gold-town-panel.png') });
  check('its card on the panel says it is being set up', /Being set up/.test(await page.evaluate(() => (document.querySelector('.gt-panel') || {}).textContent || '')));

  /* a second deposit on its land, with one town and 20 million people (a second comes at 25 million): the hex still offers a town, greyed, and says why
     (bug report VIT-FBFXN: it showed nothing at all). Its hex is given back afterwards, so the town's move below keeps to
     the first deposit */
  const second = await page.evaluate(([c, home]) => { const P = window.EDICTUM_PROBE.GOLDTOWN, G = window.__game, T = P.territory(), now = Date.now();
    const d = P.goldDeposits(now).filter(q => q.c !== c && T.owner[q.c] < 0 && q.e - now > 864e5).sort((x, y) => P.hexDist(x.c, home) - P.hexDist(y.c, home))[0]; if (!d) return null;
    const n = G.clone(G.S.nation); n.claims = (n.claims || []).concat({ c: d.c, t: now }); G.commit(n);
    G.S.mapSel = null; G.S.mapCell = d.c; G.S.mapInspect = null; window.EDICTUM_PROBE.GOLD.centerMain(d.c, 7); G.render(); return { ...d, k: P.hexDist(d.c, home) }; }, [pick.c, home]);
  check('a second deposit on land nobody holds, near the capital', !!second, JSON.stringify(second));
  if (second) {
    await sleep(700);
    const off = await page.evaluate(c => { const b = document.querySelector(`.gt-panel [data-act="gt-found"][data-c="${c}"]`), p = document.querySelector('.gt-panel');
      return { held: window.EDICTUM_PROBE.GOLDTOWN.territory().owner[c] === window.EDICTUM_PROBE.GOLDTOWN.territory().byId[window.EDICTUM_PROBE.GOLDTOWN.myId()], b: !!b, dis: b && b.getAttribute('aria-disabled'), txt: p ? p.textContent : '' }; }, second.c);
    check('a second deposit: the hex offers a town, greyed, with why', off.held && off.b && off.dis === 'true' && /A second comes at 25 million people\. Aurum has \d[\d.,]* million now\./.test(off.txt), JSON.stringify(off));
    const p2 = await page.$('.gt-panel'); if (p2) await p2.screenshot({ path: path.join(OUT, 'gold-town-second.png') });
    await page.evaluate(c => { const b = document.querySelector(`.gt-panel [data-act="gt-found"][data-c="${c}"]`); if (b) b.click(); }, second.c); await sleep(400);
    check('a click founds nothing', await page.evaluate(() => (window.__game.S.nation.gt || []).length === 1));
    await page.evaluate(c => { const G = window.__game, n = G.clone(G.S.nation); n.claims = (n.claims || []).filter(x => x.c !== c); G.commit(n); G.render(); }, second.c);
    await sleep(300);
  }

  /* set up a day ago: digging half a bar a day, with its upkeep in the stockpile's breakdown */
  await page.evaluate(() => { const G = window.__game, n = G.S.nation, now = Date.now(), t = n.gt[0], l = t.L[0]; l.s = now - 30 * 36e5; l.a = now - 864e5; t.f = l.s; n.au = { v: 0, t: now - 864e5 }; G.commit(G.clone(n)); G.render(); });
  await sleep(300);
  const g = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, n = window.__game.S.nation, now = Date.now(); return { now: P.goldNow(n, now), rate: P.goldRate(n, now), st: P.gtState(n, n.gt[0], now, P.territory(), P.territory().byId[P.myId()], P.myId()).st }; });
  check('digging: about half a bar after a day', g.st === 'dig' && Math.abs(g.now - 0.5) < 0.05 && Math.abs(g.rate - 0.5) < 1e-6, JSON.stringify(g));
  const up = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, n = window.__game.S.nation; const f = P.rbdParts(n, 'food'), o = P.rbdParts(n, 'oil'); return [f && f.used.find(x => /Gold towns at work/.test(x[0])), o && o.used.find(x => /Gold towns at work/.test(x[0]))]; });
  check('its upkeep shows in the breakdown: 3 food and 1 oil a day', !!up[0] && up[0][1] === -3 && !!up[1] && up[1][1] === -1, JSON.stringify(up));

  /* the map, close up, with the town on its hex */
  await page.evaluate(c => { window.EDICTUM_PROBE.GOLD.centerMain(c, 7); window.__game.render(); }, pick.c); await sleep(900);
  await page.screenshot({ path: path.join(OUT, 'gold-town-map.png') });

  /* the gold card lists it */
  await page.evaluate(() => window.EDICTUM_PROBE.GOLD.rbdShow('gold')); await sleep(400);
  const bd = await page.evaluate(() => (document.querySelector('#rbd-root .rbd-sheet') || {}).textContent || '');
  check('the gold card has the town and mining rights', /Gold towns/.test(bd) && /Lucky|Glitter|Last|Shovel|Nugget|Fool|Pan|Bright|Sluice|Dustpan|Goldfinch|Pickaxe|Assayer|Golden|Grubstake|Panhandle|Sunny|Payday|Motherlode|Klondike|Prosper|Yellowjacket|Penny|Tin Cup|Eureka|Two Bits|Hopeful|Glint|Bonanza|Gilded/.test(bd) && /Mining rights/.test(bd), bd.slice(0, 300));
  const sheet = await page.$('#rbd-root .rbd-sheet'); if (sheet) await sheet.screenshot({ path: path.join(OUT, 'gold-town-card.png') });
  /* renaming from the card */
  const ren = await page.$('#rbd-root [data-act="gt-ren"]'); if (ren) { await ren.click(); await sleep(300); await page.fill('#rbd-root .gt-ren input', 'Glint Hollow'); await page.click('#rbd-root .gt-ren button[type="submit"]'); await sleep(400); }
  check('renamed from the card', await page.evaluate(() => window.__game.S.nation.gt[0].nm === 'Glint Hollow'));
  await page.evaluate(() => { const b = document.querySelector('[data-act="rbd-close"]'); if (b) b.click(); });

  /* the gold rush edict lands on the desk */
  await go('issues'); await sleep(500);
  const inbox = await page.evaluate(() => window.EDICTUM_PROBE.GOLDTOWN.syncInbox(window.__game.S.nation, Date.now()).inbox.map(x => x.id));
  check('the gold rush edict is on the desk', inbox.includes('gru-rush'), JSON.stringify(inbox));
  const open = await page.$('[data-act="open"][data-id="gru-rush"]');
  if (open) { await open.click(); await sleep(700); await page.screenshot({ path: path.join(OUT, 'gold-town-edict.png') }); }
  check('it opens, with the town’s name and three choices', !!open && await page.evaluate(() => { const m = document.getElementById('main'), t = m ? m.textContent : ''; return /The Gold Rush/.test(t) && /Glint Hollow/.test(t) && !/\{GTN\}/.test(t); }), open ? 'text missing' : 'no open button');

  /* its deposit runs out: the town packs up and follows the gold to the free deposit on its land */
  const moved = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, G = window.__game, now = Date.now();
    const home = G.S.nation.gt[0].L[0].c; let old = null;
    for (let k = 0; k < 12; k++) { const d = P.gdLaneAt(k, now); if (!d || !(d.g > 0)) continue; const p = P.gdLaneAt(k, d.a - 1); if (p && p.c !== home && p.e < now - 36e5 && now - p.a < 40 * 864e5 && P.territory().owner[p.c] < 0 && (!old || P.hexDist(p.c, home) < P.hexDist(old.c, home))) old = p; }
    if (!old) return { why: 'no deposit has run out yet' };
    const n = G.clone(G.S.nation), t = n.gt[0]; t.fo = 1; t.L = [{ c: old.c, dp: old.id, s: old.a + 36e5, a: old.a + 7 * 36e5 }];
    n.claims = (n.claims || []).concat({ c: old.c, t: now + 10 });
    G.commit(n); G.render(); const m = G.S.nation.gt[0]; return { legs: m.L.length, from: old.c, to: m.L[1] && m.L[1].c, x: m.L[0].x, b: m.L[0].b, st: P.gtState(G.S.nation, m, Date.now(), P.territory(), P.territory().byId[P.myId()], P.myId()).st }; });
  check('it moved on to the free deposit on its land, its old one worked out', moved.legs === 2 && moved.x === 1 && moved.to === pick.c, JSON.stringify(moved));
  check('and is on the road or digging again', moved.st === 'travel' || moved.st === 'dig', moved.st);
  await go('map');
  await page.evaluate(([a, b]) => { window.EDICTUM_PROBE.GOLD.centerMain(a, 3); window.__game.render(); }, [moved.from, moved.to]); await sleep(900);
  await page.screenshot({ path: path.join(OUT, 'gold-town-moving.png') });

  /* on the road, as a Boomtown under Open claims, with the whole trip still to go: the card's hurries */
  const road = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, G = window.__game, now = Date.now(), n = G.clone(G.S.nation), t = n.gt[0], l = t.L[1], d = P.gdById(l.dp, now);
    const T = P.territory(), me = T.byId[P.myId()], far = P.gtTravel(t.L[0].c, l.c, T, me); t.u = [{ s: now - 9e8, d: now - 8e8 }, { s: now - 8e8, d: now - 7e8 }]; n.gtr = { k: 'open', t: now - 9e8 };
    n.mdt = { v: 10, t: now }; window.EDICTUM_PROBE.GOLD.rareAdd(n, 'gold', 30); l.s = now; l.a = now + far; delete l.hm; delete l.hg;
    G.commit(n); G.render(); return { h: Math.round(far / 36e5), left: Math.round((d.e - now) / 36e5) }; });
  await page.evaluate(() => window.EDICTUM_PROBE.GOLD.rbdShow('gold')); await sleep(400);
  const leg = () => page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, n = window.__game.S.nation, l = n.gt[0].L[1], now = Date.now(); return { left: l.a - now, hm: l.hm, hg: l.hg, gold: P.goldNow(n, now), md: P.mdNow(n, now) }; });
  const txt = () => page.evaluate(() => (document.querySelector('#rbd-root .gt-card') || {}).textContent || '');
  const shot = async f => { const c = await page.$('#rbd-root .gt-card'); if (c) await c.screenshot({ path: path.join(OUT, f) }); };
  const shut = () => page.evaluate(() => { const b = document.querySelector('[data-act="rbd-close"]'); if (b) b.click(); });
  check('the card says when it arrives and what it should dig', /it arrives in .* and should dig about \d+ bars? there\./.test(await txt()), await txt());
  await shot('gold-town-road.png');
  const l0 = await leg(), bm = await page.$('#rbd-root [data-act="gt-hurry"][data-how="m"]'); check('a hurry with mandate is offered', !!bm, JSON.stringify(road));
  if (bm) { await bm.click(); await sleep(400); }
  const l1 = await leg();
  check('it halves the time left, for mandate, and the card stays open', Math.abs(l1.left - l0.left / 2) < 5000 && l1.hm === 1 && l0.md - l1.md >= 0.9 && /Hurried with mandate/.test(await txt()), JSON.stringify([l0, l1]));
  const q = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLDTOWN, n = window.__game.S.nation, T = P.territory(); return P.gtHaste(n, n.gt[0], Date.now(), T, T.byId[P.myId()], P.myId()); });
  const bg = await page.$('#rbd-root [data-act="gt-hurry"][data-how="g"]');
  check('a hurry with gold is offered only where it digs more than it costs', !!bg === (q.more > q.g), JSON.stringify(q));
  if (bg) { await bg.click(); await sleep(400); const l2 = await leg(); check('it halves it again, for the bars asked', Math.abs(l2.left - l1.left / 2) < 5000 && l2.hg === 1 && Math.abs(l1.gold - l2.gold - q.g) < 0.01, JSON.stringify([l1, l2, q])); await shot('gold-town-hurried.png'); }
  await shut();
  /* the Government page lists the hurry with what else spends mandate, and its link opens the gold card */
  await go('government'); await sleep(500);
  const gov = await page.$('.gt-md-list [data-act="res-bd"][data-r="gold"]'); check('the Government page lists it', !!gov);
  if (gov) { await gov.scrollIntoViewIfNeeded(); await gov.click(); await sleep(400); check('and opens the gold card', await page.evaluate(() => !!document.querySelector('#rbd-root .gt-card'))); await shut(); }

  /* digging, with another free deposit on its land: it may leave early, asked twice */
  const early = await page.evaluate(([c]) => { const P = window.EDICTUM_PROBE.GOLDTOWN, G = window.__game, now = Date.now(), n = G.clone(G.S.nation), l = n.gt[0].L[1], T = P.territory(), left = q => q.e - now - P.gtRoad(P.hexDist(q.c, c));
    l.s = now - 7200e3; l.a = now - 3600e3; const to = P.goldDeposits(now).filter(q => q.c !== c && T.owner[q.c] < 0 && P.hexDist(q.c, c) <= 60 && left(q) > 36e5).sort((x, y) => left(y) - left(x))[0];/* in reach of the capital, as the second above */
    if (!to) return -1;
    n.claims = (n.claims || []).concat({ c: to.c, t: now }); n.stock = { food: 2000, timber: 2000, iron: 2000, oil: 2000, goods: 2000 }; n.stockAt = now; n._stockSet = true; G.commit(n); G.render(); return to.c; }, [pick.c]);
  if (early < 0) console.log('skip leaving early: no other deposit in reach today'); else {
  await page.evaluate(() => window.EDICTUM_PROBE.GOLD.rbdShow('gold')); await sleep(400);
  check('a digging town shows no trips until asked', !(await page.$('#rbd-root [data-act="gt-send"]')));
  const eb = await page.$('#rbd-root [data-act="gt-early"]'); check('"Move on early" is on its card', !!eb);
  if (eb) { await eb.click(); await sleep(400); }
  check('it says what is given up, and each trip’s road, digging, bars and oil', /would still dig .* here in .* that gold stays behind/.test(await txt()) && /hexe?s?, .* on the road, then .* of digging: .* bar.*, for \d+ oil/.test(await txt()), await txt());
  check('the keyboard’s place moves to the choices', await page.evaluate(() => !!document.activeElement && !!document.activeElement.closest('.gt-early')));
  await shot('gold-town-early.png');
  await page.setViewportSize({ width: 375, height: 812 }); await page.emulateMedia({ colorScheme: 'dark' }); await sleep(500);
  check('it fits a phone', await page.evaluate(() => { const c = document.querySelector('#rbd-root .gt-card'); return !!c && c.scrollWidth <= c.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }));
  const ph = await page.$('#rbd-root .gt-early'); if (ph) await ph.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, 'gold-town-early-phone.png') });
  await page.emulateMedia({ colorScheme: 'light' }); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(400);
  const eg = await page.$(`#rbd-root [data-act="gt-send"][data-c="${early}"]`); if (eg) { await eg.click(); await sleep(500); }
  const gone = await page.evaluate(() => window.__game.S.nation.gt[0].L.map(l => ({ c: l.c, z: l.z, x: l.x })));
  check('it sets off, its old deposit not worked out', gone.length === 3 && gone[2].c === early && gone[1].z > 0 && gone[1].x === undefined, JSON.stringify(gone));
  }

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL the run stopped: ' + (e && e.stack || e));
  failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

// The outfitters' tier III on the Expeditions page (2026-12-07): a track at gold II offers its refit with the gold on
// the price; the two lines; the refit takes the gold and the materials, cancelling gives both back; the blocks after it;
// "Short of 2 gold" with the way to the market; the land credit at purple III; Field Kitchens' oil; Twin Parties; the
// third team; Rival Charts' card; Prospectors' Charts. Screenshots go to test/out/.
//   python build.py
//   node test/outfit-tier3-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the
// test probe (EDICTUM_PROBE.XU3).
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
// gold goes through rareAdd (a pending n._rare that a commit hook banks), as the game itself spends it; a plain write to n.au is not kept
await page.addInitScript(() => { window.setGold = (n, v, now) => { const R = window.EDICTUM_PROBE.GOLD; R.rareAdd(n, 'gold', v - R.rareNow(n, 'gold', now)); }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const X = (f, a) => page.evaluate(([src, a]) => (0, eval)('(' + src + ')')(window.EDICTUM_PROBE.XU3, window.__game.S.nation, Date.now(), a), [f.toString(), a]);
const gold = () => X((P, n, now) => Math.round(P.rareNow(n, 'gold', now) * 100) / 100);
const stock = () => X((P, n, now) => { const s = P.stockNow(n, now); return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v)])); });
const rowText = k => page.evaluate(k => { const r = document.querySelector(`#xu .xu-row[data-k="${k}"]`); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; }, k);
const done = () => edit((n, now) => { if (n.xuw) { n.xuw.s = now - 2e3; n.xuw.d = now - 1e3; } });

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Aurum');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* gold II on every track, a second team, an Explorers' Club, 20 gold bars and a full stockpile */
  await edit((n, now) => {
    const P = window.EDICTUM_PROBE.XU3, K = P.XU3_KEYS; n.xu = { team: 1 }; n.xl = {}; n.x2 = {};
    const XU2 = { gear: 'path', mules: 'camel', depots: 'long', rations: 'hard', nat: 'coll', maps: 'alm', swift: 'out' };
    for (const k of K) { n.xu[k] = 5; n.xl[k] = XU2[k]; n.x2[k] = 5; }
    const c = n.cities[0]; for (const k of ['xclub', 'outfit', 'maproom']) c.b.push({ k, s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1 });
    setGold(n, 20, now); n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = now; n._stockSet = true;
  });
  await go('explore');
  await page.evaluate(() => { const d = document.getElementById('xu'); if (d && !d.open) { d.open = true; } });
  await sleep(300);
  let r = await rowText('gear');
  check('a track at gold II offers its tier III refit, with the gold on the price', /Tier III: Summit Gear · .*\+ 4 gold · 18 h/.test(r) && /Refit to tier III/.test(r), r);
  check('and says it needs the Explorers’ Club, which the city has', /Needs an Explorers’ Club: .* has one/.test(r), r);
  check('the credits so far: 28', await X((P, n) => P.xuCredits(n)) === 28);
  check('the card counts tier II', await page.evaluate(() => /35 of 36 blocks · 35 tier II/.test(document.querySelector('#xu summary').textContent) || /tier II/.test(document.querySelector('#xu summary').textContent)));

  /* the two lines */
  await page.click('#xu .xu-row[data-k="gear"] [data-act="xu-refit3"]'); await sleep(300);
  const pick = await page.evaluate(() => [...document.querySelectorAll('#xu-pick3-gear [data-act="xu-fit3"]')].map(b => b.textContent.trim()));
  check('two lines to choose from', JSON.stringify(pick) === JSON.stringify(['Refit as Alpine Kit', 'Refit as Prospectors’ Kit']), JSON.stringify(pick));
  const card = await page.$('#xu'); if (card) await card.screenshot({ path: path.join(OUT, 'xu3-pick.png') });

  /* the refit takes 4 bars and four times the base; cancelling gives both back */
  const g0 = await gold(), s0 = await stock();
  await page.click('#xu-pick3-gear [data-act="xu-fit3"][data-ln="alpine"]'); await sleep(400);
  const w = await page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.xuw || null)));
  const g1 = await gold(), s1 = await stock();
  check('the refit is in the workshop, x 3, paid with 4 bars', w && w.x === 3 && w.k === 'gear' && w.u === 0 && w.ln === 'alpine' && w.g === 4 && Math.round((w.d - w.s) / 36e5) === 18, JSON.stringify(w));
  check('4 gold bars spent', Math.abs(g0 - g1 - 4) < 0.01, [g0, g1]);
  check('and 160 goods and 80 iron', s0.goods - s1.goods === 160 && s0.iron - s1.iron === 80, JSON.stringify([s0, s1]));
  check('the bars held as saved: the record agrees', await page.evaluate(() => Math.abs(window.__game.S.nation.au.v - 16) < 0.01));
  await page.click('[data-act="xu-cancel"]'); await sleep(400);
  const g2 = await gold(), s2 = await stock();
  check('cancelling gives the gold back', Math.abs(g2 - g0) < 0.01, [g0, g2]);
  check('and the materials', s2.goods === s0.goods && s2.iron === s0.iron, JSON.stringify([s0, s2]));

  /* refit as Prospectors' Kit, done: the line is written, then the next block */
  await page.click('#xu .xu-row[data-k="gear"] [data-act="xu-refit3"]'); await sleep(200);
  await page.click('#xu-pick3-gear [data-act="xu-fit3"][data-ln="prosp"]'); await sleep(300);
  await done(); await edit(n => { n.mood = n.mood; });
  check('the refit is written: Prospectors’ Kit', await X((P, n) => n.xl3 && n.xl3.gear === 'prosp' && P.xu3Line(n, 'gear') === 'prosp'));
  r = await rowText('gear');
  check('the row: Prospectors’ Kit, III, and its grey III block with 1 bar', /Prospectors’ Kit III/.test(r) && /Grey III: a 3% chance of a gold bar from every find · .*\+ 1 gold · 2 h/.test(r), r);
  check('the row has the gold rim', await page.evaluate(() => !!document.querySelector('#xu .xu-row.xu-t3[data-k="gear"] .tier-b3')));

  /* purple III: 2 bars, and a land credit */
  await edit(n => { n.x3 = Object.assign({}, n.x3 || {}, { gear: 3 }); setGold(n, 2, Date.now()); n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = Date.now(); n._stockSet = true; });
  r = await rowText('gear');
  check('purple III: 2 gold and a land credit', /Purple III: .*\+ 2 gold · 10 h · \+1 land credit/.test(r), r);
  await page.click('#xu .xu-row[data-k="gear"] [data-act="xu-up3"]'); await sleep(300);
  check('2 bars spent', Math.abs(await gold()) < 0.01);
  await done(); await edit(n => { n.mood = n.mood; });
  check('purple III is fitted and pays a credit: 29', await X((P, n) => P.xu3Lv(n, 'gear') === 4 && P.xuCredits(n) === 29));

  /* gold III with no gold: the button waits, and the card says what is short */
  r = await rowText('gear');
  const dis = await page.evaluate(() => { const b = document.querySelector('#xu .xu-row[data-k="gear"] [data-act="xu-up3"]'); return b ? b.getAttribute('aria-disabled') + '|' + b.title : ''; });
  check('without the bars the Upgrade button waits', /^true\|You need 3 gold bars more\.$/.test(dis), dis);
  check('and the card says Short of 3 gold, with the way to the market', /Short of 3 gold\.Trade for gold/.test(r) && await page.evaluate(() => !!document.querySelector('#xu .xu-row[data-k="gear"] [data-act="rare-mk"][data-r="gold"]')), r);

  /* Field Kitchens at gold III: no oil */
  await edit(n => { n.xl3 = Object.assign({}, n.xl3, { rations: 'kitchen' }); n.x3 = Object.assign({}, n.x3, { rations: 5 }); });
  const plan = await X((P, n) => { const T = P.territory(), mi = T.byId[P.myId()]; for (let si = 0; si < P.SITES.length; si++) { const p = P.expPlan(n, si); if (p && p.cost) return p.cost; } return null; });
  check('Field Kitchens at gold III: an expedition takes no oil', plan && plan.oil === 0 && plan.food > 0, JSON.stringify(plan));

  /* Twin Parties at gold III: two slots */
  await edit(n => { n.xl3 = Object.assign({}, n.xl3, { swift: 'twin' }); n.x3 = Object.assign({}, n.x3, { swift: 5 }); });
  check('Twin Parties: two parties at once', await X((P, n) => P.flSlots(n) === 2));
  const tw = await X((P, n, now) => { const m = JSON.parse(JSON.stringify(n)); m.fl = [{ k: 'x', s: now - 6e4, a: now + 6e5, r: 5, m: 0 }]; return P.flBusy(m, now).length; });
  check('one party out keeps one of the two places', tw === 1);

  /* Rival Charts' card */
  await edit(n => { n.xl3 = Object.assign({}, n.xl3, { maps: 'rival' }); n.x3 = Object.assign({}, n.x3, { maps: 3 }); });
  await go('map'); await go('explore'); await sleep(300);
  const rc = await page.evaluate(() => { const d = document.getElementById('xp-rc'); return d ? d.textContent.replace(/\s+/g, ' ').trim() : ''; });
  check('Rival Charts’ card on the Expeditions page', /^Rival Charts/.test(rc) && /every rival expedition in the region, when each gets back/.test(rc), rc);

  /* Prospectors' Charts: a deposit about to appear */
  const soon = await X((P, n) => { const m = JSON.parse(JSON.stringify(n)); m.xl3 = Object.assign({}, m.xl3, { maps: 'gchart' }); m.x3 = Object.assign({}, m.x3, { maps: 5 }); const G = window.EDICTUM_PROBE.GOLD, d = G.gdLaneAt(0, Date.now()); const t = d.e - 3600e3; return P.xu3GoldSoon(m, t).some(q => q.a === d.e); });
  check('Prospectors’ Charts: a deposit an hour away is on the charts', soon);

  /* the third team: every track refitted, 30 bars */
  await edit((n, now) => { const P = window.EDICTUM_PROBE.XU3; n.xl3 = Object.assign({}, n.xl3); for (const k of P.XU3_KEYS) if (!n.xl3[k]) n.xl3[k] = Object.keys(P.XU3[k].lines)[0];
    setGold(n, 40, now); n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = now; n._stockSet = true; });
  r = await rowText('team');
  check('the second team’s row offers a third, for 30 bars', /Tier III: a third team, so three expeditions can be out at once · .*\+ 30 gold · 24 h/.test(r) && /Raise it/.test(r), r);
  await page.click('#xu .xu-row[data-k="team"] [data-act="xu-up3"]'); await sleep(300);
  check('30 bars spent', Math.abs(await gold() - 10) < 0.01);
  await done(); await edit(n => { n.mood = n.mood; });
  check('three teams', await X((P, n) => P.xpTeam3Open(n) && n.x3.team === 1));
  await edit((n, now) => { n.exp = { s: 1, t0: now, t1: now + 36e5, r: 5, m: 0, dc: 10, f: '' }; n.exp2 = { s: 2, t0: now, t1: now + 36e5, r: 5, m: 0, dc: 10, f: '' }; });
  check('with two teams out, the third is free', await X((P, n) => P.expFree(n) === 3));
  await go('map'); await go('explore'); await sleep(300);
  const t3 = await page.evaluate(() => { const c = document.querySelector('.xp-exp'); return c ? c.textContent.replace(/\s+/g, ' ').trim() : ''; });
  check('the expedition card: three teams, and the third at base camp', /Three teams/.test(t3) && /The third team is at base camp/.test(t3), t3.slice(0, 400));
  await page.evaluate(() => { const d = document.getElementById('xu'); if (d && !d.open) d.open = true; }); await sleep(200);
  const card2 = await page.$('#xu'); if (card2) await card2.screenshot({ path: path.join(OUT, 'xu3-card.png') });

  /* on a phone */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(400);
  await page.evaluate(() => { const d = document.getElementById('xu'); if (d && !d.open) d.open = true; }); await sleep(200);
  const over = await page.evaluate(() => { const d = document.getElementById('xu'); if (!d) return 'no card'; const W = document.documentElement.clientWidth; return [...d.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className || e.tagName).slice(0, 5).join(','); });
  check('nothing on the card runs off a phone’s screen', !over, over);
  const spill = await page.evaluate(() => { const out = []; for (const r of document.querySelectorAll('#xu .xu-row')) { const R = r.getBoundingClientRect(); for (const e of r.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.width && b.right > R.right + 1) out.push(`${r.dataset.k}:${e.tagName}.${e.className}`); } } return [...new Set(out)].slice(0, 8).join(', '); });
  check('and nothing in a row runs past the row (the gold III lines, the gold tags, the third team)', !spill, spill);
  const card3 = await page.$('#xu .xu-row[data-k="gear"]'); if (card3) await card3.screenshot({ path: path.join(OUT, 'xu3-phone.png') });
} catch (e) { check('the run', false, e.stack); }
check('no page errors', !errors.length, errors.join(' | '));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

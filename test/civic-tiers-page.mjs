// Tier II for Farm Estates, the Hospital, Housing Estates and the Theatre on the Cities page (2026-12-05): the Theatre's
// five upgrades (mood, and Tourism +1 for each new one), each building's lines to choose from, a retool finished and
// paying what its line pays when it opens, Tower Estate's extra building block, a Grain Belt's food, Help, and the
// platinum achievement Master of Works with its three rewards.
//   python build.py
//   node test/civic-tiers-page.mjs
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

/* public/ as Hosting would serve it, without the Firebase config, so the game starts in its local mode */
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
/* the Cities page as list rows (test/cities-redesign-page.mjs covers the tiles) */
await page.addInitScript(() => { try { if (!sessionStorage.getItem('t.cx')) { sessionStorage.setItem('t.cx', '1'); localStorage.setItem('edictum.cx', JSON.stringify({ v: 'city', bv: 'list' })); } } catch (e) {} });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const row = k => page.evaluate(k => { const b = document.querySelector(`.bld [data-k="${k}"]`); const li = b && b.closest('li.bld'); return li ? li.textContent.replace(/\s+/g, ' ').trim() : ''; }, k);
const figs = () => page.evaluate(() => { const n = window.__game.S.nation; return { s: { ...n.s }, bt2: { ...(n.bt2 || {}) } }; });
const rec = k => page.evaluate(k => JSON.parse(JSON.stringify(window.__game.S.nation.cities[0].b.find(b => b.k === k) || null)), k);
const refill = () => edit((n, now) => { n.stock = { food: 400, timber: 400, iron: 400, oil: 400, goods: 400 }; n.stockAt = now; n._stockSet = true; });
const blocks = () => page.evaluate(() => { const C = window.EDICTUM_PROBE.CT2, T = C.territory(), ct = C.cityState(T).all.find(c => c.fid === C.myId() && c.cap); return C.blkOf(ct, T).n; });
/* pick a line for building k and finish the retool at once */
async function retool(k, ln) {
  await refill(); await sleep(200);
  if (!(await page.$(`.tier-pick [data-act="tier-go"][data-k="${k}"]`))) { await page.click(`[data-act="tier-pick"][data-k="${k}"]`); await sleep(300); }
  await page.click(`[data-act="tier-go"][data-k="${k}"][data-ln="${ln}"]`); await sleep(300);
  await edit((n, now, G) => { for (const b of n.cities[0].b) if (b.tu) { b.tu.s = now - 25 * 3600e3; b.tu.d = now - 60e3; } });
  await sleep(400);
}
const lines = k => page.$$eval(`.tier-pick [data-act="tier-go"][data-k="${k}"]`, bs => bs.map(b => b.textContent.trim()));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Worksmark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* the capital: a Theatre with four upgrades, and a gold Hospital, Housing Estates and Farm Estates */
  await edit((n, now) => { const c = n.cities[0], d = 864e5, b = (k, ug) => ({ k, s: now - 9 * d, d: now - 8 * d, a: 1, ug });
    c.b = [b('theatre', 4), b('hospital', 5), b('housing', 5), b('farm', 5)]; });
  await refill();
  check('the probe has the new section', await page.evaluate(() => !!(window.EDICTUM_PROBE.CT2 && window.__game.TIER().BTIER.theatre)));
  await go('cities');

  /* the Theatre's fifth upgrade */
  let r = await row('theatre');
  check('the Theatre takes upgrades: the fifth is offered, with what it gives', /Upgrade to gold/.test(r) && /the city’s mood \+5, and Tourism \+1 for each new one/.test(r), r);
  const f0 = await figs();
  await page.click('[data-act="cx-up"][data-k="theatre"]'); await sleep(300);
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'theatre'); b.uu.s = now - 10 * 3600e3; b.uu.d = now - 60e3; });
  await sleep(300);
  let f1 = await figs();
  check('its upgrades are Tourism, counted once (the four before and the new one)', f1.bt2.th === 5 && f1.s.tour > f0.s.tour, JSON.stringify({ t0: f0.s.tour, t1: f1.s.tour, bt2: f1.bt2 }));
  await edit(n => { n.name = n.name; }); await sleep(200);
  check('nothing more at the next save', (await figs()).s.tour === f1.s.tour);
  r = await row('theatre');
  check('at gold the Theatre offers its tier II, the Theatre District', /All five upgrades done: the city’s mood \+5, and Tourism \+1 for each new one\./.test(r) && /Choose tier II retool/.test(r) && r.includes('Theatre District'), r);

  /* the Theatre's lines; an Opera House */
  await page.click('[data-act="tier-pick"][data-k="theatre"]'); await sleep(300);
  let L = await lines('theatre');
  check('the Theatre has four lines', L.join(' | ') === 'Retool as an Opera House | Retool as a People’s Theatre | Retool as a Newsreel Cinema | Retool as a Festival Park', L.join(' | '));
  await page.locator('.tier-pick').screenshot({ path: path.join(OUT, 'theatre-tier-pick.png') });
  await retool('theatre', 'opera');
  let b = await rec('theatre'), f2 = await figs();
  check('a finished retool: an Opera House at tier II', b.tr === 2 && b.ln === 'opera' && !b.ug && !b.tu, JSON.stringify(b));
  check('it opens its doors: Culture and Tourism, once', f2.s.culture > f1.s.culture && f2.s.tour > f1.s.tour && f2.bt2['o:theatre:opera'] === 1, JSON.stringify({ c: [f1.s.culture, f2.s.culture], t: [f1.s.tour, f2.s.tour], bt2: f2.bt2 }));
  r = await row('theatre');
  check('its row shows the Opera House with its badge', /^Opera House ?II/.test(r), r);

  /* the Hospital: a University Hospital starts where a gold Hospital stood */
  const g0 = await page.evaluate(() => { const G = window.__game; return G.TIER().bldAggOf(G.S.nation).growth; });
  await page.click('[data-act="tier-pick"][data-k="hospital"]'); await sleep(300);
  L = await lines('hospital');
  check('the Hospital has four lines', L.join(' | ') === 'Retool as a University Hospital | Retool as a Veterans’ Hospital | Retool as a Spa Sanatorium | Retool as a Public Health Institute', L.join(' | '));
  await page.locator('.tier-pick').screenshot({ path: path.join(OUT, 'hospital-tier-pick.png') });
  const f3 = await figs();
  await retool('hospital', 'teaching');
  const f4 = await figs(), g1 = await page.evaluate(() => { const G = window.__game; return G.TIER().bldAggOf(G.S.nation).growth; });
  check('a University Hospital: Public Health and Education when it opens', f4.s.health > f3.s.health && f4.s.edu > f3.s.edu && f4.bt2['o:hospital:teaching'] === 1, JSON.stringify({ h: [f3.s.health, f4.s.health], e: [f3.s.edu, f4.s.edu] }));
  check('and the growth a gold Hospital gave', Math.abs(g1 - g0) < 1e-9, `${g0} → ${g1}`);

  /* Housing Estates: a Tower Estate gives the city one more block */
  const k0 = await blocks();
  await page.click('[data-act="tier-pick"][data-k="housing"]'); await sleep(300);
  L = await lines('housing');
  check('Housing Estates have five lines', L.join(' | ') === 'Retool as a Tower Estate | Retool as a Garden Suburb | Retool as a Company Town | Retool as a Housing Co-operative | Retool as a Newcomers’ Quarter', L.join(' | '));
  await retool('housing', 'tower');
  const k1 = await blocks();
  check('a Tower Estate: one more building block on top of the high-rise flats', k1 === k0 + 1, `${k0} → ${k1}`);

  /* Farm Estates: a Grain Belt makes more food than the gold farm */
  const food0 = await page.evaluate(() => { const G = window.__game; return G.GB().stockRates(G.S.nation).food; });
  await page.click('[data-act="tier-pick"][data-k="farm"]'); await sleep(300);
  L = await lines('farm');
  check('Farm Estates have five lines', L.join(' | ') === 'Retool as a Grain Belt | Retool as an Orchard Estate | Retool as a Cattle Ranch | Retool as a Fertiliser Works | Retool as a Grain Reserve', L.join(' | '));
  await page.locator('.tier-pick').screenshot({ path: path.join(OUT, 'farm-tier-pick.png') });
  await retool('farm', 'grain');
  const food1 = await page.evaluate(() => { const G = window.__game; return G.GB().stockRates(G.S.nation).food; });
  check('a Grain Belt’s food', food1 >= food0, `${food0} → ${food1}`);
  await page.screenshot({ path: path.join(OUT, 'civic-tiers-city.png'), fullPage: false });

  /* Help */
  await page.evaluate(() => { location.hash = '#help/all'; }); await page.waitForSelector('.help .help-sec');
  const help = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
  check('How to play lists the new tiers', /Farm Estates’ tier II is Model Farms/.test(help) && /A Hospital’s tier II is General Hospital/.test(help) && /Housing Estates’ tier II is New Town/.test(help) && /A Theatre’s tier II is Theatre District/.test(help),
    (help.match(/[^.]*tier II is Model Farms[^.]*/) || [''])[0]);

  /* Master of Works: one of each, at tier II */
  await go('achievements');
  await page.evaluate(() => { const G = window.__game; G.S.achFor = null; G.S.achCat = 'bld'; G.S.achF = 'all'; G.render(); }); await sleep(400);
  const card = () => page.evaluate(() => { const e = document.getElementById('ach-bld-works'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
  let c = await card();
  check('the achievement card lists its three rewards', /Master of Works/.test(c) && /Unlocks: the title ‘Master of Works’/.test(c) && /Unlocks: the Keystone Arch charge for the arms/.test(c) && /Unlocks: the Scaffolding banner pattern/.test(c), c);
  await edit((n, now) => { const d = 864e5, P = window.__game.TIER(), c = n.cities[0];
    for (const k of Object.keys(P.BTIER)) if (P.bTier(k, 2) && !c.b.some(b => b.k === k)) c.b.push({ k, s: now - 9 * d, d: now - 8 * d, a: 1, tr: 2, ln: Object.keys(P.BTIER[k][2].lines)[0] });
    for (const b of c.b) if (b.k === 'theatre' || b.k === 'hospital' || b.k === 'housing' || b.k === 'farm') b.tr = 2; });
  const got = await until(() => page.evaluate(() => !!(window.__game.S.nation.ach || {})['bld-works']), 8000);
  check('Master of Works is earned', got);
  const own = await page.evaluate(() => { const U = window.EDICTUM_PROBE.CT2.unlocksOf(window.__game.S.nation); return ['t-works', 'c-keyarch', 'p-scaffold'].filter(u => U.has(u)); });
  check('its title, charge and pattern are unlocked', own.length === 3, own.join());
  const how = await page.evaluate(() => window.EDICTUM_PROBE.CT2.unlockHow('p-scaffold'));
  check('the Customise page says how the pattern is earned', /platinum achievement .Master of Works./.test(how), how);
  await page.evaluate(() => window.__game.render()); await sleep(300);
  c = await card();
  check('the card now says Reward, three times', (c.match(/Reward: /g) || []).length === 3, c);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); /* every group's cards, far ones too */
  const el = await page.$('#ach-bld-works'); if (el) { await el.scrollIntoViewIfNeeded(); await sleep(600); await el.screenshot({ path: path.join(OUT, 'master-of-works.png') }); }

  check('no page errors', !errors.length, errors.join(' | '));
} catch (e) {
  check('the run finished', false, e.stack || e.message);
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The Par Pari Season Pass in the browser, on the page as built, with no Firestore (a local game, the server's answers stood in
// for): not to be found the day before its sale; on sale five days before Season I, on its card, its page and in the Club's
// room; every reward to look at; bought, and kept under Mine; the ranks won before it was bought opened in the room and the
// next one in the rank-up's pop-up; a member who needs none; and two of them side by side in a season's last five days.
// Light on a desktop, dark on a phone, side by side.
//   python3 build.py && node test/season-pass.mjs
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pwMod = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const pw = pwMod.chromium ? pwMod : pwMod.default;
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 9000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }
const DAY = 864e5, S1 = Date.UTC(2027, 0, 28), S2 = Date.UTC(2027, 1, 28);

async function run(theme, viewport, tag) {
  const phone = tag === 'phone', ctx = await browser.newContext({ viewport, colorScheme: theme, hasTouch: phone }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message + ' ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|ERR_/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  const G = (f, x) => page.evaluate(f, x), shot = async n => { await G(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(OUT, `season-pass-${tag}-${n}.png`) }); };
  const text = q => G(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, q), press = async (q, ms = 250) => { await G(q => { const b = document.querySelector(q); if (!b) throw new Error('nothing to press: ' + q); b.click(); }, q); await sleep(ms); };
  /* the text of a part of a long page: it is empty while the browser skips drawing what is off the screen, and a page still
     settling can move it off again, so every look scrolls to it first. What stays empty comes back empty, for the check to say */
  const seen = async q => { let v = ''; await until(async () => { await G(q => document.querySelector(q)?.scrollIntoView({ block: 'center' }), q); return v = await text(q); }); return v; };
  const where = q => G(q => { const e = document.querySelector(q); return e ? { there: e.textContent.slice(0, 200), top: Math.round(e.getBoundingClientRect().top), y: Math.round(scrollY) } : 'not on the page'; }, q);
  await page.clock.setFixedTime(S1 - 6 * DAY);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', phone ? 'Port Candle' : 'Norvheim'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await until(() => G(() => !!window.EDICTUM_PROBE.ssp));
  /* the server's stand-in, and Par Pari's state at a moment t: the ranks reached a season (rr), those opened (rc) */
  const at = (t, x = {}) => page.clock.setFixedTime(t).then(() => page.evaluate(async ({ t, x, S1, S2 }) => {
    const G = window.__game, H = window.H = window.EDICTUM_PROBE.ssp.shop(), n = G.clone(G.S.nation); delete n.onb; n.pprk = x.rr || [0, 0, 0]; G.commit(n); G.S.ownIn = true; G.S.mode = 'world'; G.S.google = 1;
    if (!G.S.db) { const D = new Proxy(function () {}, { get: (o, k) => k === 'then' ? undefined : k === 'get' ? () => new Promise(() => {}) : D, apply: () => D }); G.S.db = D; }
    H.cfg = { on: true, env: 'live', now: t, prices: { vip: 'pri_vip', vipyear: 'pri_vy', sagapack: 'pri_s', pppass: 'pri_pass' } }; H.doc = x.doc || {}; H.cached = false; H.statusAt = t + 1e12; H.dr = ''; H.wait = null; Object.assign(window.EDICTUM_PROBE.ssp.S, { k: 0, b: 0 });
    const pp = window.EDICTUM_PROBE.parpari, k = t < S1 ? 0 : t < S2 ? 1 : 2, r = (x.rr || [0, 0, 0])[k];
    if (x.pp) { location.hash = '#parpari'; for (let i = 0; i < 80 && !(pp().mods().core && pp().mods().ui); i++) await new Promise(q => setTimeout(q, 100));
      const P = pp().mods().core, R = pp().PRP; R.st = { now: t, w: P.ppWeek(t), open: true, start: P.PP.START, s1: P.PP.S1, season: k, ends: k ? S2 : S1, next: t + 864e5, day: 'legion', cup: 'court', offer: [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }],
        me: { s: 941, g: 3, gn: 'Vellum I', w: 40, l: 20, d: 0, st: 2, sh: 2, hi: 941, tickets: 15, toNext: 59, pl: 1, top: 3, c1: 0, cd: {}, rr: x.rr || [0, 0, 0], rc: x.rc || [0, 0, 0] }, def: { f: {} }, matches: [], unseen: 0, reg: true }; R.at = t; R.err = ''; }
    window.EDICTUM_PROBE.pcl.enumShop(); G.render();
  }, { t, x, S1, S2 }));
  const shop = async tab => { await G(tab => { location.hash = '#shop'; window.H.tab = tab; window.__game.render(); }, tab); await sleep(300); };

  /* ── six days before: nowhere ── */
  await at(S1 - 6 * DAY); await shop('packs');
  check(`${tag}: the day before its sale the pass is not in the Shop`, !(await page.$('.ssp-cd')) && !!(await page.$('.shop-grid')) && !(await G(() => window.EDICTUM_PROBE.ssp.on(1))));

  /* ── five days before Season I ── */
  await at(S1 - 5 * DAY + 60e3); await shop('packs'); await page.waitForSelector('.ssp-cd'); await until(() => G(() => document.querySelectorAll('.ssp-cd .ssp-pics svg').length >= 3));
  const c1 = await text('.ssp-cd'); check(`${tag}: five days before the season it is: its name, its price, when the season starts`, /Par Pari Season Pass/.test(c1) && /Season I:/.test(c1) && /€2\.49/.test(c1) && /28/.test(c1), c1);
  await G(() => document.querySelector('.ssp-cd').scrollIntoView({ block: 'center' })); await sleep(200); await shot('shop');
  await press('.ssp-cd [data-act="ssp-open"]', 500); await page.waitForSelector('.ssp-dr .crm-pass'); await sleep(400); await shot('page');
  const p1 = await G(() => { const d = document.querySelector('.ssp-dr'), n = d.querySelectorAll('.crm-pg li').length, arch = [...d.querySelectorAll('.crm-pg .crm-arch')].filter(a => { const r = a.firstElementChild && a.firstElementChild.getBoundingClientRect(); return !r || r.width < 12 || r.height < 12; }).length; return { n, arch, text: d.innerText.replace(/\s+/g, ' '), bad: /undefined|NaN|\[object/.test(d.outerHTML), buy: d.querySelectorAll('[data-act="shop-buy"][data-p="pppass"]').length, tabs: d.querySelectorAll('.crm-tabs button').length, wide: d.querySelector('.ssp-sc').scrollWidth - d.querySelector('.ssp-sc').clientWidth, focus: document.activeElement === d }; });
  check(`${tag}: its page: twenty-four rewards, one button, what it is and is not`, p1.n === 24 && !p1.arch && !p1.bad && p1.buy === 1 && !p1.tabs && p1.wide <= 0 && /€2\.49 once, for Season I/.test(p1.text) && /Nothing renews/.test(p1.text) && /No match tickets, no Seals, no better cards/.test(p1.text) && /Season I runs from 28 January/.test(p1.text), p1);
  await press('.crm-pg li:nth-child(3) button', 350); const two = await G(() => ({ h: document.querySelector('.crm-ab h3').textContent, on: document.querySelector('.crm-pb.on b').textContent, focus: document.activeElement?.dataset.v }));
  check(`${tag}: a reward pressed stands in the light, and keeps the focus`, two.h === two.on && two.focus === '3', two);
  await G(() => document.querySelector('.crm-pw').scrollIntoView()); await sleep(200); await shot('rewards');

  /* ── on its way, and there: who bought it early ── */
  await G(() => { window.EDICTUM_PROBE.ssp.S.b = 1; window.H.wait = { p: 'pppass', ps: ['pppass'], t: Date.now() }; window.__game.render(); }); check(`${tag}: while the payment is on its way there is no second button`, /Awaiting confirmation/.test(await text('.ssp-dr')) && !(await page.$('.ssp-dr [data-act="shop-buy"]')));
  await at(S1 - 4 * DAY, { doc: { owns: {}, pass: { 1: S1 - 4 * DAY } } }); await shop('packs');
  check(`${tag}: bought: no card for it among the packs`, !(await page.$('.ssp-cd')));
  await shop('mine'); await page.waitForSelector('.shp-row[data-p="pppass"]'); const mine = await text('.shp-row[data-p="pppass"]');
  check(`${tag}: and it stands under Mine, with its season`, /Par Pari Season Pass, Season I/.test(mine) && /0 of 21 rewards unlocked/.test(mine), mine); await shot('mine');

  /* ── in the season: nine ranks won without it ── */
  const T = S1 + 9 * DAY; await at(T, { rr: [6, 9, 0], pp: 1 }); await page.waitForSelector('.crm-sw'); await press('[data-prp="club"][data-k="side"][data-v="1"]', 400);
  const R1 = await seen('.crm-road'); check(`${tag}: the Club’s room offers both ways, the Club first`, /Unlock all nine/.test(R1) && /Only here for Par Pari\? Unlock all nine with the Season Pass €2\.49 once, for Season I alone/.test(R1), R1.slice(0, 900) || await where('.crm-road'));
  check(`${tag}: nothing wider than the screen`, (await G(() => document.documentElement.scrollWidth - innerWidth)) <= 0); await G(() => document.querySelector('.crm-or').scrollIntoView({ block: 'center' })); await sleep(200); await shot('room');
  /* the page live, the price not set yet: nobody is offered it anywhere */
  await G(() => { delete window.H.cfg.prices.pppass; window.__game.render(); }); await sleep(250); const none = { room: !!(await page.$('.crm-or')), on: await G(() => window.EDICTUM_PROBE.ssp.on(1)) };
  await shop('packs'); none.card = !!(await page.$('.ssp-cd')); none.shop = !!(await page.$('.shop-grid')); await G(() => { window.H.dr = 'pppass'; window.__game.render(); }); await sleep(300); none.page = !!(await page.$('.ssp-dr')); none.buy = !!(await page.$('[data-act="shop-buy"][data-p="pppass"]'));
  check(`${tag}: without its price it is not in the Shop, not in the Club’s room, and its page does not open`, none.shop && !none.room && !none.on && !none.card && !none.page && !none.buy, none);
  await at(T, { rr: [6, 9, 0], pp: 1 }); await page.waitForSelector('.crm-or', { state: 'attached' });
  await press('.crm-or [data-act="ssp-open"]', 700); await page.waitForSelector('.ssp-dr .crm-pass'); const p2 = await text('.ssp-dr');
  check(`${tag}: from there to its page: nine are waiting`, /You have won nine already/i.test(p2) && /Unlock all nine now/.test(p2), p2.slice(0, 700)); await G(() => document.querySelector('.ssp-dr .crm-buy').scrollIntoView({ block: 'center' })); await sleep(200); await shot('nine');

  /* ── bought in the season: the server opened the nine (functions/shop.js, settle) ── */
  await at(T + 36e5, { rr: [6, 9, 0], rc: [0, 9, 0], doc: { owns: {}, pass: { 1: T + 1e6 } }, pp: 1 }); await sleep(500); const R2 = await seen('.crm-road');
  check(`${tag}: the room of who holds it: nine unlocked, said once, and no more buying`, /Your Season Pass is in/i.test(R2) && !/Only here for Par Pari/.test(R2) && !(await page.$('.crm-road [data-act="ssp-open"]')) && (await G(() => document.querySelectorAll('.crm-road .crm-n.wait').length)) === 0, R2.slice(0, 900) || await where('.crm-road')); await shot('open');
  /* the next rank-up: both halves are theirs */
  await G(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 1000, hi: 1000, gn: 'Bronze III', rr: [6, 10, 0], rc: [0, 10, 0] }); R.rk = X.pru.pruSync([6, 10, 0]); X.pcl.enumShop(); G.render(); });
  const popped = await page.waitForSelector('#prc-dlg', { timeout: 6000 }).catch(() => null); await sleep(1500); const pop = await text('#prc-dlg');
  check(`${tag}: a rank-up with the pass opens both rewards`, !!popped && (await page.$$('#prc-dlg .crm-case')).length === 0 && !/not unlocked/i.test(pop), pop); await shot('rankup');
  const pics = await G(() => [...document.querySelectorAll('#prc-dlg .prc-got>li:not(.crm-half)>.prc-pic>*')].map(e => Math.round(e.getBoundingClientRect().width)));
  check(`${tag}: the free reward beside it has its picture`, pics.length === 1 && pics[0] > 40, pics); await page.keyboard.press('Escape');

  /* ── a member needs none ── */
  await at(T, { rr: [6, 9, 0], rc: [0, 9, 0], doc: { owns: {}, vip: { until: T + 40 * DAY, renews: 1 }, cr: [{ s: T - 20 * DAY, e: T + 40 * DAY }] } }); await shop('packs');
  check(`${tag}: a member is not offered what they have`, !(await page.$('.ssp-cd')) && await G(() => window.EDICTUM_PROBE.ssp.covered(1) && !window.EDICTUM_PROBE.ssp.wants(1)));

  /* ── the same days in Par Pari: who holds this season's is told of the next one's ── */
  await at(S2 - 3 * DAY, { rr: [6, 9, 0], rc: [0, 9, 0], doc: { owns: {}, pass: { 1: T } }, pp: 1 }); await page.waitForSelector('.crm-next', { state: 'attached', timeout: 15000 }).catch(() => {});
  const nx = await seen('.crm-next');
  check(`${tag}: in the season’s last days its room names the next one’s pass`, /^Season II starts on 28 February\. See its Season Pass$/.test(nx), nx || await where('.crm-next'));

  /* ── a season's last five days: two of them ── */
  await at(S2 - 3 * DAY, { rr: [6, 9, 0] }); await shop('packs'); await page.waitForSelector('.ssp-cd'); const c2 = await text('.ssp-cd'); check(`${tag}: the season’s own, with the days it has left`, /Season I:/.test(c2) && /days? left/i.test(c2), c2);
  await press('.ssp-cd [data-act="ssp-open"]', 500); const tabs = await G(() => [...document.querySelectorAll('.ssp-dr .crm-tabs button')].map(b => b.textContent + b.getAttribute('aria-pressed'))); await press('.ssp-dr .crm-tabs [data-k="2"]', 400); const p3 = await text('.ssp-dr');
  check(`${tag}: and Season II’s beside it on the page, its price its own`, tabs.length === 2 && /true/.test(tabs[0]) && /Season II: /i.test(p3) && /€2\.49 once, for Season II/.test(p3) && /28 February/.test(p3), { tabs, p3: p3.slice(0, 500) }); await shot('two');
  /* ── and the new season starts with nothing held ── */
  await at(S2 + DAY, { rr: [6, 9, 0], rc: [0, 9, 0], doc: { owns: {}, pass: { 1: T } } }); await shop('packs'); await page.waitForSelector('.ssp-cd');
  check(`${tag}: the season over, the pass starts again with the next one`, /Season II:/.test(await text('.ssp-cd')) && !(await G(() => window.EDICTUM_PROBE.ssp.on(1))));
  check(`${tag}: no errors on the page`, !errors.length, errors.slice(0, 4));
  await ctx.close();
}
try { const r = await Promise.allSettled([run('light', { width: 1360, height: 860 }, 'desktop'), run('dark', { width: 390, height: 844 }, 'phone')]); for (const x of r) if (x.status === 'rejected') { failed++; console.log('FAIL', x.reason); } }
finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} FAILED` : 'season-pass: all good');
process.exit(failed ? 1 : 0);

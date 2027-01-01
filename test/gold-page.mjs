// Gold deposits and the Gold Mine (2026-12-06): twelve deposits on the map, a Gold Mine in a city that reaches one (500
// goods, 1,000 timber, 2,000 food), its upgrades at twice the price each, its bars a day (1, then one more a block),
// the gold beside the stockpile, the hex card and the legend, and the end of a deposit: the bell's notice, a new
// deposit elsewhere in the same lane, and Dismantle, which gives nothing back. Gold as the first rare good: its small
// square beside the five materials on the goods bar (desktop and phone), its card, the way to the nation market, and a
// market reservation and refund of gold through the game's own save.
//   python build.py
//   node test/gold-page.mjs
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
await page.addInitScript(() => { try { if (!sessionStorage.getItem('t.cx')) { sessionStorage.setItem('t.cx', '1'); localStorage.setItem('edictum.cx', JSON.stringify({ v: 'city', bv: 'list' })); } } catch (e) {} });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const row = k => page.evaluate(k => { const b = document.querySelector(`#bld-${CSS.escape(window.__game.S.nation.cities[0].id)}-${k}`); return b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; }, k);
const stock = () => page.evaluate(() => { const G = window.__game, st = window.EDICTUM_PROBE.GOLD.stockNow(G.S.nation, Date.now()); return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v)])); });
const mine = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.cities[0].b.find(b => b.k === 'goldmine') || null)));
/* a Warehouse at level wl (storage 400 + its bonus) and every material at the limit */
const fill = wl => page.evaluate(wl => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(), c = n.cities[0];
  let w = c.b.find(b => b.k === 'warehouse'); if (!w) { w = { k: 'warehouse', s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1 }; c.b.push(w); } w.wl = wl;
  const cap = 400 + [400, 1200, 2400, 4400, 7400][wl]; n.stock = { food: cap, timber: cap, iron: cap, oil: cap, goods: cap }; n.stockAt = now; n._stockSet = true; G.commit(n); G.render(); }, wl);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Aurum');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* twelve deposits, the same for every look */
  const D = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLD, now = Date.now(); return { a: P.goldDeposits(now), b: P.goldDeposits(now) }; });
  check('twelve gold deposits on the map', D.a.length === 12, D.a.length);
  check('worked out the same each time', JSON.stringify(D.a) === JSON.stringify(D.b));
  check('each one lasts 12 to 30 days', D.a.every(d => d.e - d.a >= 12 * 864e5 && d.e - d.a <= 30 * 864e5 && d.a <= Date.now() && Date.now() < d.e));

  /* move the capital onto a deposit nobody holds, so the city reaches it on land the nation holds */
  const pick = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLD, T = P.territory(), now = Date.now();
    const ok = d => T.owner[d.c] < 0 && P.gdNear(d.c, now).length === 1, L = P.goldDeposits(now), d = L.find(d => ok(d) && now - d.a > 3 * 864e5) || L.find(ok); if (!d) console.log('owners', JSON.stringify(P.goldDeposits(now).map(d => [d.c, T.owner[d.c], P.gdNear(d.c, now).length]))); return d || null; });
  check('a deposit on land nobody holds', !!pick);
  await page.evaluate(a => { window.__da = a; }, pick.a);
  const COLS = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.MAP.COLS);
  await page.evaluate(([c, cols]) => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
    n.loc = { ...n.loc, c: c % cols, r: Math.floor(c / cols) }; n.cities[0].c = c; n.pop = 20; n.popAt = now; G.commit(n); G.render(); }, [pick.c, COLS]);
  await sleep(500);
  const held = await page.evaluate(c => { const P = window.EDICTUM_PROBE.GOLD, T = P.territory(); return T.owner[c] === T.byId[P.myId()]; }, pick.c);
  check('the capital stands on the deposit, on its own land', held);

  /* the plan: blocked by the stockpile's limit, then on offer at the owner's price */
  await fill(2);
  await go('cities');
  await page.evaluate(() => { const G = window.__game; G.S.cxTab = 'b'; G.S.cityOpen = G.S.nation.cities[0].id; G.render(); });
  await sleep(400);
  const price = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.bCost(null, 'goldmine')), mine0 = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.bCost(window.__game.S.nation, 'goldmine'));
  check('a Gold Mine’s list price: 500 goods, 1,000 timber and 2,000 food', price.goods === 500 && price.timber === 1000 && price.food === 2000, JSON.stringify(price));
  check('less the cabinet’s discount, as for any building', mine0.goods <= 500 && Math.abs(mine0.food - mine0.goods * 4) <= 4 && Math.abs(mine0.timber - mine0.goods * 2) <= 2, JSON.stringify(mine0));
  const prob = await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLD, T = P.territory(), ct = P.cityState(T).all.find(c => c.fid === P.myId()); return P.buildProblem(window.__game.S.nation, ct, 'goldmine', P.stockNow(window.__game.S.nation, Date.now())); });
  check('nothing stands in the way with the deposit in reach', !prob, JSON.stringify(prob));
  const btn = await page.$('[data-act="ct-build"][data-k="goldmine"]:not([disabled])');
  check('the Build tab offers it', !!btn);
  const st0 = await stock();
  if (btn) { await btn.click(); await sleep(500); }
  const st1 = await stock(), m1 = await mine();
  check('building it spends exactly that', st0.goods - st1.goods === mine0.goods && st0.timber - st1.timber === mine0.timber && st0.food - st1.food === mine0.food, JSON.stringify([st0, st1, mine0]));
  check('the mine is under way', !!m1 && m1.d > m1.s && m1.d > Date.now(), JSON.stringify(m1));
  await page.evaluate(() => { const G = window.__game; G.S.cityOpen = null; G.render(); });
  check('gold starts at nought', await page.evaluate(() => { const a = window.__game.S.nation.au; return !!a && a.v === 0; }));

  /* finished two days ago: two bars dug, shown beside the stockpile, and counted once by the next save */
  await page.evaluate(() => { const G = window.__game, n = G.S.nation, b = n.cities[0].b.find(b => b.k === 'goldmine'), now = Date.now(); const t = Math.max(now - 2 * 864e5, window.__da + 2 * 60e3); b.s = Math.max(window.__da + 60e3, t - 12 * 36e5); b.d = t; b.a = 1; n.au = { v: 0, t }; window.__dig = (now - t) / 864e5; G.render(); });
  await sleep(300);
  const g1 = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.goldNow(window.__game.S.nation, Date.now()));
  const dig = await page.evaluate(() => window.__dig);
  check('a bar a day since it was finished', dig > 0 && Math.abs(g1 - dig) < 0.01, [g1, dig]);
  await go('cities');
  let r = await row('goldmine');
  check('its row: 1 gold bar a day, and when the deposit runs out', /\+1 gold bar a day from the deposit under the city, which runs out in/.test(r), r);
  const chip = await page.evaluate(() => { const el = document.querySelector('.cx-ss .cx-ss-sq[data-r="gold"]'); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; });
  check('gold beside the stockpile: the bars, +1/day', chip.includes('Gold ' + Math.floor(dig)) && chip.includes('+1/day'), chip);
  await edit(n => { n.mood = n.mood; });
  const g2 = await page.evaluate(() => { const n = window.__game.S.nation; return { v: n.au.v, now: window.EDICTUM_PROBE.GOLD.goldNow(n, Date.now()) }; });
  check('a save banks the bars, and counts them once', Math.abs(g2.v - dig) < 0.01 && Math.abs(g2.now - dig) < 0.01, JSON.stringify([g2, dig]));
  check('the build tab’s mini bar has the square too', await page.evaluate(() => !!document.querySelector('.cx-mini .cx-mn-sq[data-r="gold"]') || !document.querySelector('.cx-mini')));

  /* the goods bar: a small square for gold beside the five, its card, and the way to the nation market */
  await go('trade');
  const sq = await page.evaluate(() => { const q = document.querySelector('.stk-strip .stk-row .stk-sq[data-r="gold"]'), f = document.querySelector('.stk-strip .stk-row .stk-food'); if (!q || !f) return null;
    const a = q.getBoundingClientRect(), b = f.getBoundingClientRect(); return { t: q.textContent.replace(/\s+/g, ' ').trim(), w: a.width, h: a.height, top: a.top, ftop: b.top, fh: b.height, right: a.right, fright: b.right }; });
  check('the goods bar: a square for gold in the row of the five', !!sq && Math.abs(sq.top - sq.ftop) < 2 && sq.right > sq.fright, JSON.stringify(sq));
  check('small and square', !!sq && sq.w <= 72 && Math.abs(sq.w - sq.h) <= 12, JSON.stringify(sq));
  check('it shows the bars held', !!sq && sq.t.includes(String(Math.floor(dig))) && sq.t.includes('Gold'), sq && sq.t);
  const strip = await page.$('.stk-strip'); if (strip) await strip.screenshot({ path: path.join(OUT, 'gold-square.png') });
  await page.click('.stk-strip .stk-sq[data-r="gold"]'); await sleep(250);
  const gcard = await page.evaluate(() => { const m = document.querySelector('#rbd-root .rbd-modal'); return m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
  check('the square opens gold’s card: held, a day, the mine', /Rare goods\s*Gold\s*\d+ bars? held, with no storage limit, gaining 1 a day\./.test(gcard) && /Gold Mines.*\+1 a day, .* left\s*Dug a day\s*\+1/.test(gcard), gcard);
  check('with the way to the nation market', /Trade gold at the nation market/.test(gcard) && /How gold works/.test(gcard), gcard);
  const sheet = await page.$('#rbd-root .rbd-sheet'); if (sheet) await sheet.screenshot({ path: path.join(OUT, 'gold-card.png') });
  await page.click('#rbd-root [data-act="rare-mk"]'); await sleep(500);
  const mk = await page.evaluate(() => ({ tab: !!document.querySelector('#trv-tab-market.on'), sec: !!document.querySelector('#nation-market'), gv: window.EDICTUM_PROBE.GOLD.MK.gv, card: !!document.querySelector('#rbd-root .rbd-modal') }));
  check('it opens Trade › Market with gold chosen to offer', mk.tab && mk.sec && mk.gv === 'gold' && !mk.card, JSON.stringify(mk));
  const form = await page.evaluate(() => { const G = window.__game, P = window.EDICTUM_PROBE.GOLD, m = G.S.mode; G.S.mode = 'world'; let h = ''; try { h = P.mkView(); } finally { G.S.mode = m; } return h; });
  check('the market form offers gold, chosen, and asks for it too', /id="mk-giver">[^]*?<option value="gold" selected>Gold<\/option>/.test(form) && /id="mk-wantr">[^]*?<option value="gold">Gold<\/option>/.test(form) && /id="mk-resource"[^>]*>[^]*?<option value="gold">Gold<\/option>/.test(form));
  check('and says gold needs no room', /Gold needs none\./.test(form) && /from your stockpile or your gold/.test(form));
  /* a gold offer: reserved from the gold, not the stockpile, in the same save; and returned */
  const res = await page.evaluate(() => { const G = window.__game, P = window.EDICTUM_PROBE.GOLD, now = Date.now(), g0 = P.goldNow(G.S.nation, now), f0 = P.stockNow(G.S.nation, now).food;
    const e = { id: 'goldtest01', role: 'maker', resource: 'gold', amount: 1, terms: { giveResource: 'gold', giveAmount: 1, wantResource: 'food', wantAmount: 50 }, kind: 'sell', t: now };
    const ok = P.mkTerms(e.terms) && P.mkEntry(e) && P.mkReserve(e), n = G.S.nation, g1 = P.goldNow(n, Date.now());
    const big = P.mkReserve({ ...e, id: 'goldtest02', amount: 300, terms: { ...e.terms, giveAmount: 300 } });
    return { ok, big, g0, g1, au: n.au.v, f0, f1: P.stockNow(n, Date.now()).food, mkr: (n.mkr || []).map(x => x.id), left: '_rare' in n }; });
  check('a gold offer takes its bar from the gold, in the same save', res.ok && Math.abs(res.g0 - 1 - res.g1) < 0.01 && Math.abs(res.au - res.g1) < 0.01 && JSON.stringify(res.mkr) === '["goldtest01"]' && !res.left, JSON.stringify(res));
  check('not from the stockpile', Math.abs(res.f1 - res.f0) <= 1, JSON.stringify(res));
  check('and none is reserved without the gold', res.big === false, JSON.stringify(res));
  const back = await page.evaluate(() => { const G = window.__game, P = window.EDICTUM_PROBE.GOLD, g1 = P.goldNow(G.S.nation, Date.now()), n = G.clone(G.S.nation); n._mkDone = { id: 'goldtest01', resource: 'gold', amount: 1 }; G.commit(n);
    return { g1, g2: P.goldNow(G.S.nation, Date.now()), mkr: (G.S.nation.mkr || []).length }; });
  check('returned or paid, the gold comes back once', Math.abs(back.g2 - back.g1 - 1) < 0.01 && back.mkr === 0, JSON.stringify(back));
  /* on a phone the square sits on a line of its own under the five */
  await page.setViewportSize({ width: 390, height: 844 }); await go('trade'); await sleep(300);
  const ph = await page.evaluate(() => { const q = document.querySelector('.stk-strip .stk-sq[data-r="gold"]'), f = document.querySelector('.stk-strip .stk-food'); if (!q || !f) return null; const a = q.getBoundingClientRect(), b = f.getBoundingClientRect(), r = document.querySelector('.stk-strip').getBoundingClientRect(); return { qt: a.top, fb: b.bottom, qr: a.right, sr: r.right, h: a.height }; });
  check('on a phone: a slim line under the five, inside the bar', !!ph && ph.qt >= ph.fb && ph.qr <= ph.sr + 1 && ph.h < 40, JSON.stringify(ph));
  const strip2 = await page.$('.stk-strip'); if (strip2) await strip2.screenshot({ path: path.join(OUT, 'gold-square-phone.png') });
  await page.setViewportSize({ width: 1280, height: 900 });

  /* the first upgrade: twice the price, and 2 bars a day */
  await fill(3);
  await go('cities');
  r = await row('goldmine');
  check('the first upgrade asks twice the mine’s price', r.includes(`Upgrade to grey 1 of 5, common · ${mine0.food * 2} food, ${mine0.timber * 2} timber, ${mine0.goods * 2} goods`), r);
  check('and says 2 gold bars a day', /2 gold bars a day/.test(r), r);
  const st2 = await stock();
  await page.click(`#bld-${await page.evaluate(() => CSS.escape(window.__game.S.nation.cities[0].id))}-goldmine [data-act="cx-up"]`); await sleep(500);
  const st3 = await stock(), m3 = await mine();
  check('it spends twice the mine’s price', st2.goods - st3.goods === mine0.goods * 2 && st2.timber - st3.timber === mine0.timber * 2 && st2.food - st3.food === mine0.food * 2, JSON.stringify([st2, st3]));
  check('kept with what it cost', !!(m3 && m3.uu && m3.uu.p && m3.uu.p.food === mine0.food * 2 && m3.uu.p.goods === mine0.goods * 2), JSON.stringify(m3 && m3.uu));
  const q5 = await page.evaluate(() => [1, 2, 3, 4, 5].map(u => window.EDICTUM_PROBE.GOLD.cxUpList('goldmine', u, 0, 1)));
  check('each upgrade twice the one before: 64,000 food, 32,000 timber, 16,000 goods at gold', JSON.stringify(q5.map(c => c.food)) === '[4000,8000,16000,32000,64000]' && q5[4].timber === 32000 && q5[4].goods === 16000 && !q5[4].iron, JSON.stringify(q5));
  /* the block fitted: 2 a day */
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'goldmine'); b.uu.s = now - 7 * 36e5; b.uu.d = now - 60e3; });
  await sleep(300);
  r = await row('goldmine');
  check('upgraded: +2 gold bars a day', /\+2 gold bars a day/.test(r), r);

  /* the map: the legend, the hex card, a picture */
  await page.evaluate(c => { const G = window.__game; G.S.mapCell = c; }, pick.c);
  await go('map');
  const legend = await page.evaluate(() => document.body.textContent.includes('Gold deposit'));
  check('the map’s legend names the gold deposit', legend);
  const card = await page.evaluate(c => { const P = window.EDICTUM_PROBE.GOLD; return P.inspectFacts(P.territory(), c, false).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }, pick.c);
  check('the hex card: how long it lasts and who works it', /Gold deposit Runs out in .* Worked by the Gold Mine in /.test(card), card);
  await page.evaluate(c => { window.EDICTUM_PROBE.GOLD.centerMain(c); window.__game.render(); }, pick.c); await sleep(900);
  await page.screenshot({ path: path.join(OUT, 'gold-map.png') });
  /* another deposit, close up, and the map far out */
  const other = await page.evaluate(c => { const P = window.EDICTUM_PROBE.GOLD, T = P.territory(); const d = P.goldDeposits(Date.now()).find(d => d.c !== c && T.owner[d.c] < 0) || P.goldDeposits(Date.now()).find(d => d.c !== c); return d.c; }, pick.c);
  await page.evaluate(c => { window.EDICTUM_PROBE.GOLD.centerMain(c, 3); window.__game.render(); }, other); await sleep(900);
  await page.screenshot({ path: path.join(OUT, 'gold-map-near.png') });
  await page.evaluate(c => { window.EDICTUM_PROBE.GOLD.centerMain(c, 0.3); window.__game.render(); }, other); await sleep(900);
  await page.screenshot({ path: path.join(OUT, 'gold-map-far.png') });

  /* Help */
  await page.evaluate(() => { location.hash = '#help/gold'; }); await page.waitForSelector('.help .help-sec');
  const help = await page.evaluate(() => document.body.textContent.includes('Gold deposits and the Gold Mine'));
  check('How to play explains it', help);

  /* the deposit runs out: an hour past its end */
  const lane = pick.k;
  await page.evaluate(e => { const rn = Date.now.bind(Date), off = e - rn() + 36e5; Date.now = () => rn() + off; }, pick.e);
  await go('cities');
  await sleep(300);
  const after = await page.evaluate(k => { const P = window.EDICTUM_PROBE.GOLD, now = Date.now(); return { all: P.goldDeposits(now).length, mine: P.goldDeposits(now).find(d => d.k === k) }; }, lane);
  check('still twelve deposits', after.all === 12, after.all);
  check('a new deposit in the same lane, elsewhere, from the moment the old ran out', after.mine && after.mine.g === pick.g + 1 && after.mine.a === pick.e && after.mine.c !== pick.c, JSON.stringify(after.mine));
  r = await row('goldmine');
  check('its row: idle, the deposit has run out, Dismantle', /Idle: the deposit under the city has run out\. Dismantle… Nothing comes back\./.test(r), r);
  check('and no more upgrades on offer', !/Upgrade to/.test(r), r);
  check('the upgrade check refuses one too', /has run out: dismantle it instead/.test(await page.evaluate(() => { const P = window.EDICTUM_PROBE.GOLD, T = P.territory(), ct = P.cityState(T).all.find(c => c.fid === P.myId()); return String(P.cxUpProblem(window.__game.S.nation, ct, 'goldmine', P.stockNow(window.__game.S.nation, Date.now()), Date.now())); })));
  const bell = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.gdBell(window.__game.S.nation, Date.now()).map(x => x.txt));
  check('the bell tells of it', bell.length === 1 && /has run out, and its Gold Mine stands idle\. Dismantle it/.test(bell[0]), JSON.stringify(bell));
  const gEnd = await page.evaluate(() => window.EDICTUM_PROBE.GOLD.goldNow(window.__game.S.nation, Date.now()));
  await page.screenshot({ path: path.join(OUT, 'gold-exhausted.png') });
  const cid = await page.evaluate(() => CSS.escape(window.__game.S.nation.cities[0].id));
  await page.click(`#bld-${cid}-goldmine [data-act="ct-demo-ask"]`); await sleep(300);
  const conf = await page.$(`#bld-${cid}-goldmine [data-act="ct-demolish"]`);
  check('it asks first: Dismantle, nothing comes back', !!conf && /Dismantle: nothing comes back/.test(await conf.textContent()));
  /* a save first, so what the days skipped bring in lands before the count */
  await page.evaluate(() => { const G = window.__game; G.commit(G.clone(G.S.nation)); }); await sleep(200);
  const st4 = await stock();
  if (conf) { await conf.click(); await sleep(400); }
  const st5 = await stock();
  check('dismantled', !(await mine()));
  check('nothing comes back', ['food', 'timber', 'iron', 'oil', 'goods'].every(k => st5[k] <= st4[k] + 1), JSON.stringify([st4, st5]));
  const gAfter = await page.evaluate(() => { const n = window.__game.S.nation; return { v: n.au.v, now: window.EDICTUM_PROBE.GOLD.goldNow(n, Date.now()) }; });
  check('the gold dug stays, and no more comes', Math.abs(gAfter.v - gEnd) < 0.01 && Math.abs(gAfter.now - gEnd) < 0.01, JSON.stringify([gEnd, gAfter]));
  check('the bell is quiet again', (await page.evaluate(() => window.EDICTUM_PROBE.GOLD.gdBell(window.__game.S.nation, Date.now()).length)) === 0);
  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL the run stopped: ' + (e && e.stack || e));
  failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

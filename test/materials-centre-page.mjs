// The Materials Laboratory (31 December 2026; docs/materials-centre.md), driven in a browser: its card on the Build tab
// with gold on the price, refused while there is no laboratory, no gold or other work in the city; built and stopped with
// every bar back; its section on the Research page: the order, the least kept, the whole limit, an order too large; what
// it makes and uses shown and saved; the switch and its three days; the running costs, told three days ahead, half speed when they
// cannot be paid, and off by itself after two days; the long run; the retool to the Materials Institute; the National
// Materials Centre's Grand Experiment; in light and dark, on a desktop and a phone.
//   python3 build.py
//   node test/materials-centre-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.PUB_DIR ? path.resolve(process.env.PUB_DIR) : path.join(ROOT, 'public');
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'warning' && /^materials/.test(m.text())) errors.push(m.text()); });
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const S = (f, a) => page.evaluate(f, a);
/* the record edited and saved; fn(n, now, P): P the part's probe */
const edit = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), window.EDICTUM_PROBE.MTC(), arg); G.commit(n); G.render(); }, [fn.toString(), arg]);
/* the record put in place as it is, with no save: a time in the past stays */
const put = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), arg); G.S.nation = n; G.render(); }, [fn.toString(), arg]);
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const text = sel => S(sel => ((document.querySelector(sel) || {}).textContent || '').replace(/\s+/g, ' ').trim(), sel);
const nation = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation)));
const now = () => S(() => { const P = window.EDICTUM_PROBE.MTC(), n = window.__game.S.nation, t = Date.now(); return { st: P.stockNow(n, t), g: P.goldNow(n, t), rc: P.rsBal(n, t), day: P.mtcDay(n, t) }; });
const near = (a, b, e) => Math.abs(a - b) <= e;
const shot = async (name, sel) => { const l = sel ? page.locator(sel).first() : page; await l.screenshot({ path: path.join(OUT, name + '.png') }).catch(e => console.log('no picture ' + name + ': ' + e.message.split('\n')[0])); };
const openBuild = async () => { await go('cities'); const id = await S(() => window.__game.S.nation.cities[0].id); await act('cx-sel', { id }); await act('cx-tab', { k: 'b' }); await sleep(500); };
const DAY = 864e5;

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('map');
  await act('map-suggest'); await act('settle');
  await until(() => S(() => (window.__game.S.nation.cities || []).length > 0));
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* 120 million people, a University, three Warehouses' worth of room, materials, no laboratory and no gold */
  await edit((n, now, P) => { const d = 864e5, c = n.cities[0]; n.pop = 120; n.popAt = now;
    c.b = [{ k: 'university', s: now - 9 * d, d: now - 8 * d, a: 1 }, { k: 'warehouse', s: now - 9 * d, d: now - 8 * d, a: 1, wl: 5 }];
    n.stock = { food: 6000, timber: 6000, iron: 6000, oil: 6000, goods: 6000 }; n.stockAt = now; n._stockSet = true; });
  /* the building plans, a drawer of the city's own */
  const plans = async () => { await openBuild(); await page.click('[data-act="ct-open"]'); await until(() => page.$('#bk-matlab')); await sleep(300); await S(() => { const b = document.querySelector('#bk-matlab'); if (b) b.scrollIntoView({ block: 'center' }); }); };
  const card = () => text('#bk-matlab');
  await plans();
  let c = await until(card, 6000);
  check('the Build tab offers the Materials Laboratory', !!c, (await text('main')).slice(0, 300));
  check('without a laboratory it says what it needs', /Needs your National Research Laboratory first/.test(c || ''), c);
  await shot('materials-build-nolab');

  /* a laboratory at work, on the capital's own land */
  await edit((n, now) => { const d = 864e5; n.nrp = { v: 1, a: now - 90 * d, o: 0, c: n.cities[0].c, st: 5, i: now - 60 * d, l: 2, k: '', re: 400, rs: 100, ra: now, q: [], gr: 'f' }; });
  await sleep(400); c = await card();
  /* a new nation's cabinet and government may take something off the materials, all alike, and never off the gold */
  const ask = Object.fromEntries([...c.matchAll(/(Timber|Iron|Oil|Goods|Gold) [\d.,]+\/(\d+)/g)].map(m => [m[1], +m[2]])), off = ask.Timber / 1000;
  check('its price: 1,000 timber, 600 iron, 400 oil and 600 goods, less any discount, and 10 gold', off > 0.6 && off <= 1.3 && near(ask.Iron, 600 * off, 1) && near(ask.Oil, 400 * off, 1) && near(ask.Goods, 600 * off, 1) && ask.Gold === 10, { ask, c });
  check('and it asks for the gold that is missing', /10 gold more|Trade for gold/.test(c), c);
  await shot('materials-build-nogold', '#bk-matlab');

  await edit((n, now, P) => { n._rare = n._rare || {}; n._rare.gold = (n._rare.gold || 0) + 60; });
  let b0 = await now(); check('60 bars in hand', near(b0.g, 60, 0.6), b0);
  await sleep(400); check('with the gold, nothing stands in the way', !/more\.|Needs your/.test(await card()), await card()); await shot('materials-build-ready', '#bk-matlab');
  const start = await S(() => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.MTC(); P.startBuild(n.cities[0].id, 'matlab'); const b = window.__game.S.nation.cities[0].b.find(b => b.k === 'matlab'); return b ? JSON.parse(JSON.stringify(b)) : null; });
  let a1 = await now();
  check('it starts: 10 bars on the building and gone from the vault', start && start.g === 10 && near(b0.g - a1.g, 10, 0.01) && b0.st.iron - a1.st.iron > 400, { start, b0, a1 });
  await openBuild(); await shot('materials-building');
  await S(() => { const P = window.EDICTUM_PROBE.MTC(); P.cancelBuild(window.__game.S.nation.cities[0].id, 'matlab'); }); await sleep(300);
  a1 = await now(); check('stopped: every bar back', near(a1.g, b0.g, 0.05) && !(await nation()).cities[0].b.some(b => b.k === 'matlab'), a1);

  /* finished: the Research page's section */
  await edit((n, now) => { const d = 864e5; n.cities[0].b.push({ k: 'matlab', s: now - 41 * d, d: now - 40 * d, a: 1 }); });
  await go('cities'); await S(() => window.__game.S.nation.cities[0].id).then(id => act('cx-sel', { id })); await sleep(500);
  const tile = await S(() => ([...document.querySelectorAll('.cx-tile')].map(e => e.textContent.replace(/\s+/g, ' ')).find(t => /Materials Laboratory/.test(t)) || ''));
  /* the usual rule asks 336, 408, 192 and 288; a new nation may have a few percent off, never half */
  const up = (tile.match(/(\d+) timber, (\d+) iron, (\d+) oil, (\d+) goods/) || []).slice(1).map(Number), part = up.map((v, i) => v / [672, 816, 384, 576][i]);
  check('its first upgrade costs twice the usual rule, less any discount, and 2 gold', up.length === 4 && part.every(k => k > 0.75 && k <= 1 && near(k, part[0], 0.01)) && /goods.*2 gold/.test(tile), tile);
  await go('research'); await until(() => page.$('#rs-mtc'));
  let s = await text('#rs-mtc');
  check('the Research page has its section, with no order yet', /Materials Laboratory/.test(s) && /No order yet/.test(s) && /400 for a credit/.test(s), s);
  check('it says what it costs to run, from the first order on, and has nothing to turn off yet', /60 goods and 40 oil a day, and 10% more with each upgrade/.test(s) && /They start with your first order/.test(s) && !(await page.$('#rs-mtc [data-act="mtc-sw"]')), s);
  const fill = (k, r, v) => page.fill(`#rs-mtc [data-mtc="${k}"][data-r="${r}"]`, String(v));
  await fill('o', 'timber', 2); await fill('o', 'oil', 5);
  check('the sum follows as one types', /7 credits a day is over the limit of 3/.test(await text('#rs-mtc [data-mtc-sum]')), await text('#rs-mtc [data-mtc-sum]'));
  await page.click('#rs-mtc [data-act="mtc-save"]'); await sleep(200);
  check('an order over the limit is refused, and what was typed stays', /That is 7 Research Credits a day\. The Materials Laboratory makes 3 at most\./.test(await text('#rs-mtc')) && await page.inputValue('#rs-mtc [data-mtc="o"][data-r="oil"]') === '5');
  await fill('o', 'oil', 1); await fill('k', 'timber', 500); await page.click('#rs-mtc [data-act="mtc-save"]'); await sleep(300);
  let n = await nation(); check('the order is on the record, for the whole limit, and starts the long run', JSON.stringify([n.mtc.o, n.mtc.k, n.mtc.a]) === JSON.stringify([{ timber: 2, oil: 1 }, { timber: 500 }, 1]) && near(n.mtc.s, Date.now(), 6e4), n.mtc);
  s = await text('#rs-mtc'); check('it makes 3 a day', /Making now ?3 a day/.test(s) && !/No order yet/.test(s), s);
  await shot('materials-order-light', '#rs-mtc'); await shot('materials-research-light');

  /* two days away: shown at once, and counted once by the next save */
  const rate = await S(() => { const G = window.__game; return window.EDICTUM_PROBE.MTC().mtcDay(G.S.nation, Date.now()); }); check('3 credits a day', rate === 3, rate);
  await put((n, now) => { const d = 864e5; n.stock = { food: 5000, timber: 5000, iron: 5000, oil: 5000, goods: 5000 }; n.stockAt = now - 2 * d; n.nrp.ra = now; });
  const away = await S(() => { const G = window.__game, P = window.EDICTUM_PROBE.MTC(), n = G.S.nation, R = P.mtcSince(n, Date.now()); return { c: R.c, g: R.g, use: R.use, re: n.nrp.re, bal: P.rsBal(n, Date.now()), st: P.stockNow(n, Date.now()), t: n.mtc.t || 0 }; });
  check('two days away: 6 credits, 0.3 gold, 1,600 timber, and 280 oil and 120 goods with the running costs', near(away.c, 6, 0.01) && near(away.g, 0.3, 0.001) && near(away.use.timber, 1600, 2) && near(away.use.oil, 280, 1) && near(away.use.goods, 120, 1), away);
  await edit(() => {}); n = await nation(); const after = await now();
  check('the save counts them once', near(n.nrp.re - away.re, 6, 0.1) && near(after.rc, away.bal, 0.1) && near(n.mtc.t - away.t, 6, 0.02) && near(after.st.timber, away.st.timber, 3), { re: n.nrp.re, was: away.re, after, away });
  await edit(() => {}); check('and the next adds nothing', near((await nation()).nrp.re, n.nrp.re, 0.02));

  /* the whole limit, and the switch */
  await page.click('#rs-mtc [data-act="mtc-fill"]'); await sleep(200);
  check('Use the whole limit keeps the mix', await page.inputValue('#rs-mtc [data-mtc="o"][data-r="timber"]') === '2' && await page.inputValue('#rs-mtc [data-mtc="o"][data-r="oil"]') === '1');
  await page.click('#rs-mtc [data-act="mtc-undo"]').catch(() => {});
  await page.click('#rs-mtc [data-act="mtc-sw"][data-v="ask"]'); await sleep(200);
  s = await text('#rs-mtc .mtc-sw'); check('turning it off asks first, with the three days', /Turn it off\?/.test(s) && /takes 3 days\./.test(s), s); await shot('materials-turn-off', '#rs-mtc');
  await page.click('#rs-mtc [data-act="mtc-sw"][data-v="off"]'); await sleep(300);
  n = await nation(); check('off at once', n.mtc.off > 0 && !n.mtc.on && /It is off/.test(await text('#rs-mtc')) && (await now()).day === 0, n.mtc);
  await page.click('#rs-mtc [data-act="mtc-sw"][data-v="on"]'); await sleep(300);
  n = await nation(); check('on again in three days', near(n.mtc.on - Date.now(), 3 * DAY, 6e4) && /starting up again/.test(await text('#rs-mtc')) && (await now()).day === 0, n.mtc); await shot('materials-starting', '#rs-mtc');
  await put((n, now) => { n.mtc.off = now - 4 * 864e5; n.mtc.on = now - 864e5; }); check('three days on, it runs', (await now()).day === 3);
  await edit(() => {}); n = await nation(); check('and the save clears the switch', !n.mtc.off && !n.mtc.on, n.mtc);

  /* the running costs: a warning three days ahead, half speed when they cannot be paid, and off by itself two days later */
  const flat = await S(() => { const n = window.__game.S.nation, a = window.EDICTUM_PROBE.MTC(), st = a.stockFlow(n, Date.now()), R = a.mtcSince(n, Date.now()); return { goods: st.goods + R.day.goods, oil: st.oil + R.day.oil }; });
  /* five upgrades and tier III ask more than this nation's income brings, whatever its industry */
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'matlab'); Object.assign(b, { tr: 3, ln: 'perpetual', l2: 'bulk', ug: 5 }); n.mtc = { o: { timber: 1 }, s: now - 15 * 864e5 }; });
  const need = await S(() => { const P = window.EDICTUM_PROBE.MTC(); return P.mtcNeed(3, 5); }); check('a National Materials Centre with every upgrade: 600 goods, 450 oil and 450 food a day', need.goods === 600 && need.oil === 450 && need.food === 450 && flat.goods < 500, { need, flat });
  const store = goods => put((n, now, goods) => { n.stock = { food: 9000, timber: 9000, iron: 9000, oil: 9000, goods }; n.stockAt = now; }, goods);
  await store(1200); await sleep(300); s = await text('#rs-mtc');
  check('two weeks without a stop: 4% more', /Daily limit ?41\.6 ?\+4%/.test(s) && /It has run for 2 full weeks without a stop, which raises its daily limit by 4%\. Another 2% comes in/.test(s), s);
  check('with less than three days in store it warns, on the page and in the bell', /600 goods, 450 oil,? and 450 food a day, which includes 50% more for its 5 upgrades/.test(s) && /covers them until .*: put goods in store before then/.test(s) && await S(() => window.EDICTUM_PROBE.MTC().notifItems(Date.now()).pin.some(x => x.k === 'mtc' && /can pay its running costs until/.test(x.txt))), s); await shot('materials-warning', '#rs-mtc');
  const alm = await S(() => window.EDICTUM_PROBE.MTC().almEvents(window.__game.S.nation, Date.now()).map(x => x.k)); check('the Almanac has the times', alm.includes('mtc:low') && alm.includes('mtc:off'), alm);
  await put((n, now) => { n.stock.goods = 0; n.stockAt = now - 864e5; n.nrp.ra = now; }); await sleep(300); s = await text('#rs-mtc');
  check('nothing left: half speed, and when it turns itself off', /short of goods\. It works at half speed and turns itself off on/.test(s) && /Making now ?0\.5 a day/.test(s), s); await shot('materials-short', '#rs-mtc');
  await put((n, now) => { n.stock.goods = 0; n.stockAt = now - 3 * 864e5; n.nrp.ra = now; delete n.mtc.w; }); await go('research'); await until(() => page.$('#rs-mtc')); await sleep(300); s = await text('#rs-mtc');
  check('two days later it is off by itself, before any save', /It turned itself off on .* could not pay its running costs/.test(s) && !!(await page.$('#rs-mtc [data-act="mtc-sw"][data-v="on"]')) && (await now()).day === 0, s);
  check('its long run is over, and there is nothing to pay', /Daily limit ?40Gold/.test(s) && /Nothing to pay while it is off/.test(s) && await S(() => document.querySelectorAll('#rs-mtc .mtc-bad').length) === 1, s); await shot('materials-off-itself', '#rs-mtc');
  await edit(() => {}); n = await nation(); check('and the save writes it down', n.mtc.au === 1 && near(n.mtc.off, Date.now() - DAY, 6e4) && !n.mtc.w, n.mtc);
  await page.click('#rs-mtc [data-act="mtc-sw"][data-v="on"]'); await sleep(300); n = await nation(); check('starting it again takes the same three days', near(n.mtc.on - Date.now(), 3 * DAY, 6e4) && /starting up again/.test(await text('#rs-mtc')), n.mtc);
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'matlab'); delete b.tr; delete b.ln; delete b.l2; n.mtc = { o: { timber: 2, oil: 1 }, k: { timber: 500 }, s: now }; });

  /* its city: the building's note, and tier II */
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'matlab'); b.ug = 5; n.stock = { food: 6000, timber: 6000, iron: 6000, oil: 6000, goods: 6000 }; n.stockAt = now; n._stockSet = true; });
  await openBuild();
  await shot('materials-city-gold1');
  const choose = await page.$('.cx-ta.tier-choose[data-k="matlab"]'); check('gold I: tier II can be chosen', !!choose);
  if (choose) { await choose.click(); await sleep(500); s = await text('#cx-drw'); check('the building says what it makes, and where its order is', /Making 3 Research Credits a day\./.test(s) && !!(await page.$('#cx-drw [data-act="mtc-open"]')), s.slice(0, 400)); check('the Materials Institute, Bulk Works or Fine Works, 20 gold', /Materials Institute/.test(s) && /Bulk Works/.test(s) && /Fine Works/.test(s) && /20 gold/.test(s), s.slice(0, 900)); await shot('materials-tier2', '#cx-drw'); }

  /* the National Materials Centre: the Grand Experiment */
  await edit((n, now) => { const b = n.cities[0].b.find(b => b.k === 'matlab'); Object.assign(b, { tr: 3, ln: 'grand', l2: 'fine', ug: 2 }); n.mtc = { o: { timber: 6, iron: 6, goods: 10 }, k: { food: 200 }, s: now };
    n.cities[0].b.find(b => b.k === 'warehouse').wl = 5; n.stock = { food: 9000, timber: 9000, iron: 9000, oil: 9000, goods: 9000 }; n.stockAt = now; n._stockSet = true; n._rare = { gold: 40 }; });
  await go('research'); await until(() => page.$('#rs-mtc')); await sleep(300); s = await text('#rs-mtc');
  check('the National Materials Centre, 22.8 a day, and its Grand Experiment', /National Materials Centre/.test(s) && /Daily limit ?22\.8/.test(s) && /Grand Experiment/.test(s) && !/undefined|NaN/.test(s), s);
  b0 = await now(); await shot('materials-grand-ready', '#rs-mtc');
  const can = await page.$('#rs-mtc [data-act="mtc-grand"]:not([disabled])'); check('it can begin', !!can, s);
  if (can) { await can.click(); await sleep(400); a1 = await now(); n = await nation();
    check('100 credits at once, 10 bars and the materials', near(a1.rc - b0.rc, 100, 0.2) && near(b0.g - a1.g, 10, 0.02) && near(b0.st.timber - a1.st.timber, Math.ceil(100 * 6 / 22 * 240), 3) && n.mtc.x > 0, { b0, a1 });
    check('the next one in a week', /The next one can begin in (6|7) days/.test(await text('#rs-mtc')) && !!(await page.$('#rs-mtc [data-act="mtc-grand"][disabled]')));
    check('it is in the scientific record', await S(() => ((window.__game.S.nation.nrx || {}).h || []).some(e => e[1] === 'mx'))); }

  /* every page it touches, dark and on a phone, without an error or a sideways scroll */
  await page.emulateMedia({ colorScheme: 'dark' }); await sleep(300); await shot('materials-research-dark', '#rs-mtc'); await openBuild(); await shot('materials-city-dark');
  await page.setViewportSize({ width: 380, height: 820 }); await go('research'); await until(() => page.$('#rs-mtc')); await sleep(300);
  await S(() => document.getElementById('rs-mtc').scrollIntoView()); await shot('materials-phone-dark', '#rs-mtc');
  const wide = await S(() => { const b = document.getElementById('rs-mtc'); return { page: document.documentElement.scrollWidth - innerWidth, box: b.scrollWidth - b.clientWidth }; });
  check('a phone: nothing runs off the side', wide.page <= 1 && wide.box <= 1, wide);
  await go('help'); await sleep(500); check('the Help page draws', (await text('main')).length > 500);
} catch (e) { check('the run went through: ' + e.message.split('\n')[0], false, e.stack.split('\n').slice(0, 4)); await shot('materials-stopped'); }
check('no errors on the page', !errors.length, errors.slice(0, 6));
await browser.close(); server.close();
console.log(failed ? `\n${failed} failed` : '\nall well'); process.exit(failed ? 1 : 0);

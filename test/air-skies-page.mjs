// Air routes, part 4 (30 December 2026, docs/air-routes.md), driven in a browser: the card of a first flight, the best routes
// and the destination of the week; then a region with other players in it: a landing fee paid and asked, a neighbour that shut
// its airspace and the way round its land, open skies, the airlines' ranking, the notices, the oil warning, the achievements
// and How to play; and the page on a phone and in the dark. The rules themselves are in test/air-routes.test.mjs.
//   python3 build.py
//   node test/air-skies-page.mjs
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
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const txt = async sel => { await at(sel); return S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel); };
/* the page is in four tabs since 1 January 2027: what is looked at or clicked is on one of them, and that one is opened first */
const TABS = [[/arp-(board|figs|first|need|q|kind|by|picked|det|g-|f-)/, 'fly'], [/arp-(list|bar|pick|best|wk|far|tabs|seg|cv|fleet|zoom|from|swap|map|lh|dock)/, 'new'], [/arp-(ports|up-|max-)/, 'ports'], [/arp-(brand|sky|toll|shut|open|rank)/, 'line']];
const at = async sel => { const k = (TABS.find(([re]) => re.test(sel)) || [])[1]; if (k && await S(k => { const b = document.getElementById('arp-t-' + k); if (!b || b.getAttribute('aria-selected') === 'true') return false; b.click(); return true; }, k)) await sleep(250); };
for (const m of ['click', '$', '$$', '$$eval', 'isDisabled', 'isEnabled', 'selectOption', 'inputValue', 'getAttribute', 'fill']) { const f = page[m].bind(page); page[m] = async (sel, ...a) => { await at(sel); return f(sel, ...a); }; }
const shot = async (n, full) => page.screenshot({ path: path.join(OUT, 'air-skies-' + n + '.png'), fullPage: !!full });
const air = () => S(() => JSON.parse(JSON.stringify(window.__game.S.nation.air || [])));
const fill = v => edit(new Function('n', 'now', `n.stock={food:${v},timber:${v},iron:${v},oil:${v},goods:${v}};n.stockAt=now;n._stockSet=true;`));
const port = o => edit(new Function('n', 'now', `const c=n.cities[0];c.b=c.b.filter(b=>b.k!=='airport').concat(Object.assign({k:'airport',s:now-9*864e5,d:now-8*864e5,a:1},${JSON.stringify(o)}));`));

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Karveth');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  /* on open land within reach of a computer nation's capital */
  await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, A = window.EDICTUM_PROBE.air(), T = A.territory(), P = [...A.airPorts(T).at.values()], out = [];
    const xy = c => [M.cx[c], M.cy[c]], w = M.cx[1] - M.cx[0];
    for (let c = 0; c < M.N; c += 7) { if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] >= 0) continue; const [x, y] = xy(c); let near = 1e9; for (const B of P) { const [p, q] = xy(B.c); near = Math.min(near, Math.hypot(p - x, q - y) / w); } if (near > 14 && near < 30) out.push([near, c]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 20).map(o => o[1]); });
  check('computer nations have Airports', spots.length > 0, spots);
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* ── a first flight ── */
  await fill(900);
  await edit((n, now) => { const c = n.cities[0]; c.b = c.b.filter(b => b.k !== 'airport').concat({ k: 'airport', s: now - 20 * 864e5, d: now - 15 * 864e5, a: 1 }); });
  await go('airroutes'); await until(() => page.$('.arp-pg')); await sleep(500);
  let r = await txt('#arp-first'); check('a nation that never flew has a card with three steps', /is ready for its first flight/.test(r) && /Choose where to fly/.test(r) && /Open the route/.test(r) && /Design your airline/.test(r) && /would bring you the most: \+[\d.]+ goods a day/.test(r), r);
  check('the best routes stand under the map of a new route', /The best routes? for you/.test(await txt('#arp-best')) && !!(await page.$('#arp-best .arp-best [data-air="best"]')), await txt('#arp-best'));
  r = await txt('#arp-wk'); check('the destination of the week and the next one', /Destination of the week/.test(r) && /Next week/.test(r) && /It lasts until Monday, .+ from now\./.test(r), r); await shot('first', true);
  const goods0 = await S(() => window.__game.S.nation.stock.goods); await page.click('#arp-first [data-air="best"]'); await sleep(600); let L = await air();
  check('one click opens the route and pays for it', L.length === 1 && L[0].k === 'pax' && goods0 - (await S(() => window.__game.S.nation.stock.goods)) >= 39, L);
  r = await txt('#arp-first'); check('the card goes on to the airline', /Your first flight is in the air/.test(r) && !(await page.$('#arp-first [data-air="best"]')) && !!(await page.$('#arp-first [data-als="open"]')), r);
  const rec = await S(() => { const n = window.__game.S.nation; return { s: n.airs0, open: n.tly['air:open'] }; }); check('the count without a cancelled flight has begun', Date.now() - rec.s < 60000 && rec.open === 1, rec);
  await page.click('#arp-first [data-air="first-no"]'); await sleep(200); check('and can be hidden', !(await page.$('#arp-first')));
  await page.click('.arp-board [data-air="ask"]'); await sleep(200); await page.click('.arp-board [data-air="close"]'); await sleep(500); check('closed again: no card a second time, and the count is gone', !(await page.$('#arp-first')) && (await S(() => window.__game.S.nation.airs0)) === undefined);
  r = await txt('#arp-best'); check('the best routes say what they bring, burn and cost', /The best routes? for you/.test(r) && /Brings a day\+[\d.]+ goods/.test(r) && /Tourism\+2/.test(r) && /Burns a day[\d.]+ oil/.test(r) && /Open for 40 goods/.test(r), r);

  /* ── other players in the region: Aldermoor flies here, Brask shut its airspace, Corvane is a neutral neighbour ── */
  await S(() => { window.__other = (name, near, o = {}) => { const G = window.__game, M = G.MAP, A = window.EDICTUM_PROBE.air(), T = A.territory(), me = G.S.nation, home = me.cities[0].c, far = c => Math.hypot(M.cx[c] - M.cx[home], M.cy[c] - M.cy[home]) / (M.cx[1] - M.cx[0]); let best = null;
      for (let c = 0; c < M.N; c++) { if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] >= 0) continue; const d = Math.abs(far(c) - near); if (!best || d < best[0]) best = [d, c]; }
      const n = G.clone(me), now = Date.now(); Object.assign(n, { name, loc: { c: best[1] % M.COLS, r: Math.floor(best[1] / M.COLS), m: me.loc.m }, capital: name + ' City', claims: [], conq: [], rec: [], air: undefined, airt: 0, airsh: undefined, airtl: undefined, airs0: undefined, aln: undefined, deals: [], updatedAt: now, founded: now - 40 * 864e5, pop: 9e6, popAt: now }, o.n || {});
      n.cities = [{ ...G.clone(me.cities[0]), id: 'c1', c: best[1], nm: name + ' City', name: name + ' City', b: [{ k: 'airport', s: now - 20 * 864e5, d: now - 15 * 864e5, a: 1, ...(o.b || {}) }] }]; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; return n; };
    const G = window.__game; G.S.mode = 'world'; G.S.ownIn = true; });
  const put = (id, name, near, o) => S(([id, name, near, o]) => { const G = window.__game; G.S.world = { ...G.S.world, [id]: window.__other(name, near, o) }; G.S.worldAll = G.S.world; }, [id, name, near, o]);
  await S(() => { window.__game.S.world = {}; }); await put('u-al', 'Aldermoor', 22, { b: { tr: 2, ln: 'passenger' } }); await put('u-br', 'Brask', 12); await put('u-co', 'Corvane', 30);
  await S(() => { const G = window.__game, W = G.S.world, me = G.S.nation, t = Date.now() - 864e5, al = G.clone(W['u-al']); al.air = [{ id: 'air-alde1', k: 'pax', a: al.cities[0].c, b: me.cities[0].c, t, reg: me.reg, to: 'me' }]; al.airtl = { p: 20, t: Date.now() - 6e4 }; al.updatedAt++; G.S.world = { ...W, 'u-al': al }; G.S.worldAll = G.S.world; G.render(); });
  const seen = await until(() => S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(); return T.byId['u-al'] !== undefined && A.airPorts(T).of.has(T.byId['u-al']) && A.airIncoming(T, T.byId.me).length === 1; }), 5000); check('the others have Airports, and Aldermoor flies here', seen, await S(() => { const T = window.EDICTUM_PROBE.air().territory(); return T.list.map(x => x.id).slice(0, 14); }));
  await S(() => window.__game.render()); await sleep(400);

  /* the landing fee: what each would bring, one change a day */
  r = await txt('#arp-toll'); check('every fee says what it would bring with today’s arrivals', /with the route that flies here now/.test(r) && (r.match(/\+[\d.]+ goods/g) || []).length === 5, r);
  const fees = await page.$$eval('#arp-toll small', L => L.map(e => parseFloat(e.textContent.slice(1)))); check('a small fee brings more than none, the highest less than the one below', fees[1] > fees[0] && fees[4] <= fees[3], fees);
  await page.click('#arp-toll [data-air="toll"][data-p="20"]'); await sleep(400); r = await txt('#arp-toll'); check('set: 20%, and not again for a day', (await S(() => window.__game.S.nation.airtl.p)) === 20 && /You can change it again in/.test(r) && await page.isDisabled('#arp-toll [data-air="toll"][data-p="10"]'), r);
  await page.click('.arp-board [data-air="side"][data-k="in"]'); await sleep(300); r = await txt('.arp-board'); check('the arrivals say what part of it is the fee', /Arrivals 1/.test(r) && /Aldermoor/.test(r) && /of it your landing fee/.test(r), r);
  /* the fee of another, before the route is opened */
  const alde = await S(() => window.__game.S.world['u-al'].cities[0].c); await page.click(`.arp-list [data-c="${alde}"]`); await sleep(400); r = await txt('#arp-bar'); check('a passenger route to Aldermoor tells its fee', /by their landing fee of 20%, already off your part/.test(r), r);

  /* closed airspace, both ways */
  const brask = await S(() => window.__game.S.world['u-br'].cities[0].c); await S(() => { const G = window.__game, W = G.S.world, br = G.clone(W['u-br']); br.airsh = { me: { t: Date.now() - 36e5 } }; br.updatedAt++; G.S.world = { ...W, 'u-br': br }; G.S.worldAll = G.S.world; G.render(); }); await sleep(400);
  check('the list marks a nation that shut its airspace', /Closed/.test(await txt(`.arp-list [data-c="${brask}"]`)), await txt(`.arp-list [data-c="${brask}"]`));
  await page.click(`.arp-list [data-c="${brask}"]`); await sleep(400); r = await txt('#arp-bar'); check('and nothing can be opened to it', /Brask has closed its airspace to you\./.test(r) && await page.isDisabled('#arp-bar [data-air="open"][data-k="pax"]'), r);
  await page.selectOption('#arp-shut-to', 'u-co'); await sleep(300); const gw0 = await S(() => (window.__game.S.nation.gw || {})['u-co'] || 0); await page.click('#arp-shut [data-air="shut"]'); await sleep(500);
  const sh = await S(() => ({ sh: window.__game.S.nation.airsh, gw: (window.__game.S.nation.gw || {})['u-co'] || 0 })); check('closed to Corvane, for goodwill', sh.sh && sh.sh['u-co'] && gw0 - sh.gw === 5, { sh, gw0 });
  r = await txt('#arp-shut'); check('it stands in the list and opens again after a day', /Corvane/.test(r) && /Open again in/.test(r) && await page.isDisabled('#arp-shut [data-air="reopen"]') && !(await page.$('#arp-shut-to option[value="u-co"]')), r);
  await edit((n, now) => { n.airsh['u-co'].t = now - 2 * 864e5; }); await sleep(300); await page.click('#arp-shut [data-air="reopen"]'); await sleep(400); check('opened again', (await S(() => window.__game.S.nation.airsh)) === undefined);

  /* the way round: Brask's land between here and another */
  const round = await S(() => { const G = window.__game, A = window.EDICTUM_PROBE.air(), Q = window.EDICTUM_PROBE.airmore(), T = A.territory(), me = T.byId.me, br = T.byId['u-br'], a = G.S.nation.cities[0].c, b = G.S.world['u-br'].cities[0].c, M = G.MAP; /* a hex as far again beyond Brask */
    const x = M.cx[b] * 2 - M.cx[a], y = M.cy[b] * 2 - M.cy[a]; let c = 0, d = 1e9; for (let i = 0; i < M.N; i++) { const e = Math.hypot(M.cx[i] - x, M.cy[i] - y); if (e < d) { d = e; c = i; } } const o = Q.airRound(T, me, a, c); return { n: o.n, by: o.by.map(i => T.list[i].id), shut: Q.airShutters(T, 'me').includes(br), open: Q.airCross(T, a, c, []).n }; });
  check('a way over closed land goes round it', round.shut && round.n > 0 && round.by[0] === 'u-br' && round.open === 0, round);

  /* open skies with Aldermoor */
  await S(() => { const TY = window.EDICTUM_PROBE.airmore().TY, id = 'skies_me_u-al'; TY.docs.set(id, { id, k: 'skies', reg: window.__game.S.nation.reg, p: ['me', 'u-al'], f: {}, a: 'me', b: 'u-al', st: 'active', t: Date.now() - 1e6, at: Date.now() - 1e6 }); TY.rev++; window.__game.render(); }); await sleep(400);
  await S(c => { const A = window.EDICTUM_PROBE.air(); A.AIRP.to = c; window.__game.render(); }, alde); await sleep(300); r = await txt('#arp-bar'); check('open skies: half the price and no fee', /Open the passenger route for 20 goods/.test(r) && !/landing fee/.test(r) && /halves the price/.test(r), r);
  r = await txt('#arp-open'); check('the treaty stands on the page', /Aldermoor/.test(r) && /You have 1 of 4/.test(r), r); check('and its nation cannot be shut out', !(await page.$('#arp-shut-to option[value="u-al"]')));
  const g1 = await S(() => window.__game.S.nation.stock.goods); await page.click('#arp-bar [data-air="open"][data-k="pax"]'); await sleep(600); const g2 = await S(() => window.__game.S.nation.stock.goods); check('and that half is what is paid', g1 - g2 > 19 && g1 - g2 < 25, [g1, g2]);
  await shot('players', true);

  /* the ranking */
  r = await txt('#arp-rank'); check('the airlines are ranked by destinations and visitors, this one marked', /Airlines of/.test(r) && /Aldermoor/.test(r) && /Your airline/.test(r) && /No order flies in this region yet/.test(r) && !!(await page.$('#arp-rank li.me')), r);

  /* the notices */
  await S(() => { const G = window.__game, W = G.S.world, al = G.clone(W['u-al']); al.airtl = { p: 0, t: Date.now() }; al.updatedAt++; G.S.world = { ...W, 'u-al': al }; });
  const notes = await S(() => window.__game.RGNX().notifItems(Date.now()).ev.filter(o => o.k === 'air').map(o => o.txt));
  check('the notices tell of the closed airspace and the week’s destination', notes.some(t => /Brask has closed its airspace to you/.test(t)) && notes.some(t => /destination of the week/.test(t)), notes);

  /* oil running short */
  await edit((n, now) => { n.stock = { ...n.stock, oil: 1 }; n.stockAt = now; n._stockSet = true; n.airlo = now; }); await sleep(400); const low = await S(() => window.EDICTUM_PROBE.airmore().airOilDays()); r = await txt('#arp-low');
  check('short of oil: the page warns when more is used than made', low ? low.days < 3 && /at this rate/.test(r) && /Buy oil on the Trade page/.test(r) : r === '', { low, r });

  /* achievements */
  const ach = await S(() => window.__game.UXP2().ACH.filter(a => a.c === 'air' && a.id.startsWith('air-')).map(a => [a.id, a.t])); check('eleven achievements in a category of their own, the last a year without a cancelled flight', ach.length === 11 && ach.some(([id, t]) => id === 'air-days365' && t === 'x'), ach);

  /* a phone, and the dark */
  await fill(900); await page.setViewportSize({ width: 390, height: 844 }); await sleep(700);
  check('nothing wider than a phone', await S(() => document.documentElement.scrollWidth <= innerWidth + 1), await S(() => document.documentElement.scrollWidth)); await shot('phone', true);
  await page.emulateMedia({ colorScheme: 'dark' }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(700); await shot('dark', true);

  /* How to play */
  await S(() => { window.__game.S.mode = 'local'; window.__game.S.world = {}; }); const help = await S(async () => { const P = window.EDICTUM_PROBE; await P.lazy().lzLoad('help'); location.hash = '#help/airskies'; await new Promise(f => setTimeout(f, 900)); return document.querySelector('main, #app, body').textContent; });
  check('How to play explains all four', ['Airspace, landing fees and the destination of the week', 'The destination of the week.', 'Open skies.', 'Closed airspace.', 'Landing fees.'].every(t => help.includes(t)) && !/undefined|NaN/.test(help.slice(help.indexOf('Airspace, landing fees'), help.indexOf('Airspace, landing fees') + 3000)));
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

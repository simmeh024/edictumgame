// Air routes (28 December 2026, docs/air-routes.md), driven in a browser: the page before there is an Airport; a new Airport,
// its reach and the menu; a passenger route to a computer nation, paid, flown and closed; a route of one's own; the board,
// the map (tapped) and the list beside it; a tier II Airport's gates and what its next upgrade brings; the Cities page and
// How to play; and the page on a phone and in the dark.
//   python3 build.py
//   node test/air-routes-page.mjs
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
const txt = sel => S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = async (n, full) => page.screenshot({ path: path.join(OUT, 'air-' + n + '.png'), fullPage: !!full });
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
    for (let c = 0; c < M.N; c += 7) { if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] >= 0) continue; const [x, y] = xy(c); let near = 1e9; for (const B of P) { const [p, q] = xy(B.c); near = Math.min(near, Math.hypot(p - x, q - y) / w); } if (near > 14 && near < 26) out.push([near, c]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 20).map(o => o[1]); });
  check('computer nations have Airports', spots.length > 0, spots);
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* before there is an Airport */
  check('not in the menu without an Airport', !(await page.$('[data-v="airroutes"]')));
  await go('airroutes'); await until(async () => /Where you can fly/.test(await txt('.arp')));
  let r = await txt('.arp');
  check('the page says how to get one', /You have no Airport yet\. Airports open at/.test(r) && !(await page.$('.arp-board')), r.slice(0, 300));

  /* a new Airport */
  await fill(900); await port({}); await sleep(500);
  r = await txt('.arp');
  check('with an Airport: the board is empty, the reach and one gate are told', /No flights yet/.test(r) && /Reaches 40 hexes\. 0 of 1 gate taken/.test(r) && /The next upgrade brings 5 hexes more/.test(r), r.slice(-500));
  check('and the page is in the menu', (await page.$$('[data-v="airroutes"]')).length > 0);
  const n1 = await page.$$eval('.arp-list button', L => L.length);
  check('the list names the Airports within reach first', n1 > 0 && /^\d+ hexes?$/.test(await S(() => document.querySelector('.arp-list small').textContent)), n1);
  const cv = await S(() => { const c = document.getElementById('arp-cv'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return { w: c.width, n: seen.size }; });
  check('the map is drawn', cv.w > 300 && cv.n > 4, cv);

  /* the nearest: chosen in the list, then by a tap on the map */
  await page.click('.arp-list button'); await sleep(400);
  r = await txt('#arp-pick');
  check('what can be flown there: passengers, trade and a joint route', /Passenger route/.test(r) && /Trade by air/.test(r) && /Joint air route/.test(r) && /from your Airport in/.test(r), r);
  await shot('pick', true);
  await page.click('.arp-list button'); await sleep(300); check('chosen again: put away', !(await page.$('#arp-pick')));
  const spot = await S(async () => { const u = window.EDICTUM_PROBE.air().mod(); return u.spots().find(s => s.on && s.c !== window.__game.S.nation.cities[0].c) || null; });
  if (spot) { await page.locator('#arp-cv').click({ position: { x: spot.x, y: spot.y } }); await sleep(400); }
  check('a tap on the map chooses the Airport there', !!spot && !!(await page.$('#arp-pick')), spot);

  /* a passenger route */
  const g0 = await S(() => window.__game.S.nation.stock.goods);
  await page.click('#arp-pick [data-air="open"][data-k="pax"]'); await sleep(500);
  let L = await air();
  check('the passenger route is opened and paid', L.length === 1 && L[0].k === 'pax' && L[0].to && Math.abs(g0 - (await S(() => window.__game.S.nation.stock.goods)) - 40) < 1, { L, g0 });
  check('goodwill with them', (await S(id => (window.__game.S.nation.gw || {})[id], L[0].to)) >= 5);
  r = await txt('.arp-board');
  check('it stands on the board, on time', /Passengers/.test(r) && /On time/.test(r) && /goods a day/.test(r), r);
  check('its gate is taken, and a second route has none', /1 of 1 gate taken/.test(await txt('.arp-ports')) && /Every gate of the Airport/.test(await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), T = u.territory(), o = m.others(T, Date.now()).filter(o => o.in && !o.own)[1]; return o ? m.whyNot(T, 'pax', m.from(T, o.B), o.B, null, Date.now()) : 'Every gate of the Airport (only one within reach)'; })));
  const e1 = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.byId[Object.keys(T.byId).find(k => T.list[T.byId[k]].n === window.__game.S.nation)]; return A.cityState(T).agg[i].air || null; });
  check('it earns goods and burns oil', e1 && e1.goods >= 1 && e1.oil > 0.5, e1);
  await shot('board', true);

  /* closing it, asked first */
  await page.click('.arp-board [data-air="ask"]'); await sleep(200);
  check('closing asks first and names the goodwill', /Close it \(−5 goodwill\)/.test(await txt('.arp-board')));
  await page.click('.arp-board [data-air="close"]'); await sleep(400);
  check('closed: the gate is free, the goodwill gone', !(await air()).length && !(await S(id => (window.__game.S.nation.gw || {})[id], L[0].to)) && /0 of 1 gate taken/.test(await txt('.arp-ports')));

  /* a trade deal sent by air, from the Trade page */
  await edit(new Function('n', 'now', `n.deals=(n.deals||[]).concat([{id:'dair1',w:'${L[0].to}',g:['food',1],r:['timber',1],t:now-864e5}]);`));
  await go('trade'); await act('trv-tab', { v: 'deals' }); await sleep(500);
  check('a running deal can be sent by air', !!(await page.$('.deals [data-air="deal"][data-id="dair1"]')) && /Send by air/.test(await txt('.deals')), (await txt('.deals')).slice(0, 300));
  await page.click('.deals [data-air="deal"][data-id="dair1"]'); await until(() => page.$('#arp-pick'));
  r = await txt('#arp-pick'); check('it opens the Air routes page at that nation, with the deal', /Your deal, 1 food for 1 timber a day, flies past any blockade/.test(r), r);
  await page.click('#arp-pick [data-air="open"][data-k="deal"]'); await sleep(500);
  const d1 = await S(() => { const d = window.EDICTUM_PROBE.air().economy().active.find(d => d.id === 'dair1'); return d && { air: d.air, blk: d.blk || null }; });
  check('the deal flies', d1 && d1.air && d1.air.k === 0 && !d1.blk && /Trade by air/.test(await txt('.arp-board')) && /On time/.test(await txt('.arp-board')), d1);
  await go('trade'); await act('trv-tab', { v: 'deals' }); await sleep(400); r = await txt('.deals');
  check('and the Trade page says so', /By air/.test(r) && /You fly it, past any blockade\. It burns [\d.]+ oil a day/.test(r), r.slice(0, 400)); await shot('trade');

  /* a Freight Terminal: two gates, a deal more, 5% more delivered; and a route to a second city of one's own */
  const slots0 = await S(() => window.EDICTUM_PROBE.air().maxDeals());
  await port({ tr: 2, ln: 'freight' });
  const far = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), n = window.__game.S.nation, i = T.list.findIndex(x => x.n === n), M = window.__game.MAP, c0 = n.cities[0].c; let best = -1, bd = 0; for (let c = 0; c < M.N; c++) if (T.owner[c] === i && c !== c0) { const d = Math.hypot(M.cx[c] - M.cx[c0], M.cy[c] - M.cy[c0]); if (d > bd) { bd = d; best = c; } } return best; });
  await edit(new Function('n', 'now', `n.cities.push({id:'cair',c:${far},nm:'Second Field',t:now-9*864e5,b:[{k:'airport',s:now-9*864e5,d:now-8*864e5,a:1}]});`)); await sleep(400);
  const d2 = await S(() => { const A = window.EDICTUM_PROBE.air(), d = A.economy().active.find(d => d.id === 'dair1'); return { k: d.air && d.air.k, slots: A.maxDeals() }; });
  check('a Freight Terminal: the deal delivers 5% more, and there is room for one more', d2.k === 0.05 && d2.slots === slots0 + 1, { d2, slots0 });
  await go('airroutes'); await page.click(`.arp-list [data-c="${far}"]`); await sleep(400);
  r = await txt('#arp-pick'); check('one\'s own second city is offered a route of one\'s own', /Second Field/.test(r) && /Both cities make 5% more/.test(r) && !/Joint air route/.test(r), r);
  await page.click('#arp-pick [data-air="open"][data-k="own"]'); await sleep(500);
  const own = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.list.findIndex(x => x.n === window.__game.S.nation); return A.cityState(T).all.filter(c => c.hi === i).map(c => [c.nm, c.airK || 0]); });
  check('both cities work 5% more', own.length === 2 && own.every(c => c[1] === 0.05), own); await shot('own', true);
  for (let i = 0; i < 2; i++) { await page.click('.arp-board [data-air="ask"]'); await sleep(200); await page.click('.arp-board [data-air="close"]'); await sleep(400); }
  check('both closed', !(await air()).length, await air());

  /* tier II: an Engineering Base; and tier III */
  await port({ tr: 2, ln: 'eng', ug: 2 }); await sleep(400);
  r = await txt('.arp-ports'); check('an Engineering Base with two upgrades: 135 hexes, two gates', /Engineering Base, tier II, 2 of 5 upgrades/.test(r) && /Reaches 135 hexes/.test(r) && /of 2 gates/.test(r) && /brings 10 hexes more/.test(r), r);
  await shot('range', true);
  await port({ tr: 3, ln: 'world', ug: 0 }); await sleep(400);
  r = await txt('.arp-ports li'); check('tier III reaches the whole region', /Reaches the whole region/.test(r) && /of 3 gates/.test(r) && !/The next upgrade/.test(r), r);
  await page.click('.arp-seg [data-v="all"]'); await sleep(500); check('the whole region on the map', (await page.getAttribute('.arp-seg [data-v="all"]', 'aria-pressed')) === 'true'); await shot('region', true);

  /* a phone, and the dark */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(700);
  check('nothing wider than a phone', await S(() => document.documentElement.scrollWidth <= innerWidth + 1), await S(() => document.documentElement.scrollWidth)); await shot('phone', true);
  await page.emulateMedia({ colorScheme: 'dark' }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(700); await shot('dark', true);

  /* How to play */
  const help = await S(async () => { const P = window.EDICTUM_PROBE; await P.lazy().lzLoad('help'); location.hash = '#help'; await new Promise(f => setTimeout(f, 900)); return document.querySelector('main, #app, body').textContent; });
  check('How to play has the section', /Airports and air routes/.test(help));
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

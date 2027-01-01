// Air routes (28 December 2026, docs/air-routes.md), driven in a browser: the page before there is an Airport; a new Airport,
// its reach and the menu; a passenger route to a computer nation, paid, flown and closed; a route of one's own; the board,
// the map (tapped) and the list beside it; a tier II Airport's gates and what its next upgrade brings; the Cities page and
// How to play; and the page on a phone and in the dark. Since 29 December (part 3) also the nation's own airline, a shared
// airline put together, a long-haul flight, the layer on the World map, and a storm that delays a flight. Since 30 December
// an Airport's upgrades, ordered from its card: the next one, and all that are left up to gold.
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
const txt = async sel => { await at(sel); return S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel); };
/* the page is in four tabs since 1 January 2027: what is looked at or clicked is on one of them, and that one is opened first */
const TABS = [[/arp-(board|figs|first|need|q|kind|by|picked|det|g-|f-)/, 'fly'], [/arp-(list|bar|pick|best|wk|far|tabs|seg|cv|fleet|zoom|from|swap|map|lh|dock)/, 'new'], [/arp-(ports|up-|max-)/, 'ports'], [/arp-(brand|sky|toll|shut|open|rank)/, 'line']];
const at = async sel => { const k = (TABS.find(([re]) => re.test(sel)) || [])[1]; if (k && await S(k => { const b = document.getElementById('arp-t-' + k); if (!b || b.getAttribute('aria-selected') === 'true') return false; b.click(); return true; }, k)) await sleep(250); };
for (const m of ['click', '$', '$$', '$$eval', 'isDisabled', 'isEnabled', 'selectOption', 'inputValue', 'getAttribute', 'fill']) { const f = page[m].bind(page); page[m] = async (sel, ...a) => { await at(sel); return f(sel, ...a); }; }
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
  r = await txt('.arp-ports');
  check('with an Airport: the board is empty, the reach and one gate are told', /No flights yet/.test(await txt('.arp-board')) && /Reaches 40 hexes\. 1 of 1 gate free/.test(r) && /The next upgrade brings 5 hexes more/.test(r), r.slice(-500));
  check('and the page is in the menu', (await page.$$('[data-v="airroutes"]')).length > 0);
  const n1 = await page.$$eval('.arp-list button', L => L.length);
  check('the list names the Airports within reach first, and what a flight there would earn', n1 > 0 && /^\d+ hexes?, [\d.]+ goods a day$/.test(await txt('.arp-list small')), n1);
  const cv = await S(() => { const c = document.getElementById('arp-cv'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return { w: c.width, n: seen.size }; });
  check('the map is drawn', cv.w > 300 && cv.n > 4, cv);

  /* the nearest: chosen in the list, then by a tap on the map */
  await page.click('.arp-list button'); await sleep(400);
  r = await txt('#arp-bar') + await txt('#arp-pick');
  check('what can be flown there: passengers in the bar above the map, trade and a joint route under it', /Open the passenger route for 40 goods/.test(r) && /Distance\d+ hex/.test(r) && /An order by air/.test(r) && /Joint air route/.test(r) && /from your Airport in/.test(r), r);
  await shot('pick', true);
  await page.click('.arp-list button'); await sleep(300); check('chosen again: put away', !(await page.$('#arp-pick')));
  const spot = await S(async () => { const u = window.EDICTUM_PROBE.air().mod(); return u.spots().find(s => s.on && s.c !== window.__game.S.nation.cities[0].c) || null; });
  if (spot) { await page.locator('#arp-cv').click({ position: { x: spot.x, y: spot.y } }); await sleep(400); }
  check('a tap on the map chooses the Airport there', !!spot && !!(await page.$('#arp-pick')), spot);
  { const p = await S(() => { const c = window.__game.S.nation.cities[0].c; return window.EDICTUM_PROBE.air().mod().spots().find(s => s.c === c); }), was = await txt('#arp-bar'); await page.locator('#arp-cv').click({ position: { x: p.x, y: p.y } }); await sleep(300); check('a tap on one\'s only Airport changes nothing: it is the start as it is', !!was && (await txt('#arp-bar')) === was, [was, await txt('#arp-bar')]); }

  /* a passenger route */
  const g0 = await S(() => window.__game.S.nation.stock.goods), t0 = await S(() => window.__game.S.nation.s.tour), tourOf = () => S(() => [window.__game.S.nation.s.tour, window.__game.S.nation.airt || 0]);
  check('it says what its visitors bring', /Tourism \+2 for you and \+1 for them while it flies/.test(await txt('#arp-bar')), await txt('#arp-bar'));
  await page.click('#arp-bar [data-air="open"][data-k="pax"]'); await sleep(500);
  let L = await air();
  check('the passenger route is opened and paid', L.length === 1 && L[0].k === 'pax' && L[0].to && Math.abs(g0 - (await S(() => window.__game.S.nation.stock.goods)) - 40) < 1, { L, g0 });
  check('goodwill with them', (await S(id => (window.__game.S.nation.gw || {})[id], L[0].to)) >= 5);
  { const [t1, k1] = await tourOf(); check('its passengers bring Tourism +2 at once', Math.abs(t1 - t0 - 2) < 0.01 && k1 === 2 && /\+2\s*Tourism from passengers/.test(await txt('.arp-figs')), { t0, t1, k1, f: await txt('.arp-figs') }); }
  r = await txt('.arp-board');
  /* the weather is the game's own, so a flight may be delayed as this runs: the board must say what the rules say */
  const wx = () => S(() => { const A = window.EDICTUM_PROBE.air(); return (window.__game.S.nation.air || []).some(r => A.airStorm(r, Date.now())); }), told = (t, w) => (w ? /Delayed by/ : /On time/).test(t);
  check('it stands on the board, on time or delayed by the weather', /Passengers/.test(r) && told(r, await wx()) && /goods a day/.test(r), r);
  check('its gate is taken, and a second route has none', /No gate free/.test(await txt('.arp-ports')) && await page.isDisabled('.arp-ports [data-air="start"]') && /Every gate of the Airport/.test(await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), T = u.territory(), o = m.others(T, Date.now()).filter(o => o.in && !o.own)[1]; return o ? m.whyNot(T, 'pax', m.from(T, o.B), o.B, null, Date.now()) : 'Every gate of the Airport (only one within reach)'; })));
  const e1 = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.byId[Object.keys(T.byId).find(k => T.list[T.byId[k]].n === window.__game.S.nation)]; return A.cityState(T).agg[i].air || null; });
  check('it earns goods and burns oil', e1 && e1.goods >= 1 && e1.oil > 0.75, e1);
  await shot('board', true);

  /* closing it, asked first */
  await page.click('.arp-board [data-air="ask"]'); await sleep(200);
  check('closing asks first and names the goodwill', /Close it \(−5 goodwill\)/.test(await txt('.arp-board')));
  await page.click('.arp-board [data-air="close"]'); await sleep(400);
  check('closed: the gate is free, the goodwill gone', !(await air()).length && !(await S(id => (window.__game.S.nation.gw || {})[id], L[0].to)) && /1 of 1 gate free/.test(await txt('.arp-ports')));
  { const [t1, k1] = await tourOf(); check('and their Tourism with it', Math.abs(t1 - t0) < 0.01 && !k1, { t0, t1, k1 }); }
  /* the most routes a nation keeps: 224 since 31 December 2026, twelve before. They stand on hexes without an Airport, so that they take no gate here */
  { const why = [];
    for (const k of [12, 223, 224]) { await edit(new Function('n', 'now', `n.air=Array.from({length:${k}},(_,i)=>({id:'air-limit'+i,k:'own',a:i+1,b:i+2,t:now,reg:n.reg}));`));
      why.push(await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), T = u.territory(), o = m.others(T, Date.now()).find(o => o.in && !o.own); return [(window.__game.S.nation.air || []).length, m.whyNot(T, 'pax', m.from(T, o.B), o.B, null, Date.now())]; })); }
    check('a nation keeps 224 routes, and is told so at the last', JSON.stringify(why) === JSON.stringify([[12, ''], [223, ''], [224, 'You keep 224 routes, the most a nation may. Close one first.']]), why);
    await edit(n => { delete n.air; }); check('and none is left of them', !(await air()).length); }

  /* a trade deal sent by air, from the Trade page */
  await edit(new Function('n', 'now', `n.deals=(n.deals||[]).concat([{id:'dair1',w:'${L[0].to}',g:['food',1],r:['timber',1],t:now-864e5}]);`));
  await go('trade'); await act('trv-tab', { v: 'deals' }); await sleep(500);
  check('a running deal can be sent by air', !!(await page.$('.deals [data-air="deal"][data-id="dair1"]')) && /Send by air/.test(await txt('.deals')), (await txt('.deals')).slice(0, 300));
  await page.click('.deals [data-air="deal"][data-id="dair1"]'); check('the Trade page leads to the tab of a new route', await S(() => window.EDICTUM_PROBE.air().AIRP.pg) === 'new'); await until(() => page.$('#arp-pick'));
  r = await txt('#arp-bar'); check('it opens the Air routes page at that nation, with the deal', /Your deal, 1 food for 1 timber a day, flies past any blockade/.test(r), r);
  await page.click('#arp-bar [data-air="open"][data-k="deal"]'); await sleep(500);
  const d1 = await S(() => { const d = window.EDICTUM_PROBE.air().economy().active.find(d => d.id === 'dair1'); return d && { air: d.air, blk: d.blk || null }; });
  check('the deal flies', d1 && d1.air && d1.air.k === 0 && !d1.blk && /Trade by air/.test(await txt('.arp-board')) && told(await txt('.arp-board'), await wx()), d1);
  await go('trade'); await act('trv-tab', { v: 'deals' }); await sleep(400); r = await txt('.deals');
  check('and the Trade page says so', /By air/.test(r) && /You fly it, past any blockade\. It burns [\d.]+ oil a day, [\d.]+ of it for the cargo/.test(r), r.slice(0, 400)); await shot('trade');

  /* a Freight Terminal: two gates, a deal more, 5% more delivered; and a route to a second city of one's own */
  const slots0 = await S(() => window.EDICTUM_PROBE.air().maxDeals());
  await port({ tr: 2, ln: 'freight' });
  const far = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), n = window.__game.S.nation, i = T.list.findIndex(x => x.n === n), M = window.__game.MAP, c0 = n.cities[0].c; let best = -1, bd = 0; for (let c = 0; c < M.N; c++) if (T.owner[c] === i && c !== c0) { const d = Math.hypot(M.cx[c] - M.cx[c0], M.cy[c] - M.cy[c0]); if (d > bd) { bd = d; best = c; } } return best; });
  await edit(new Function('n', 'now', `n.cities.push({id:'cair',c:${far},nm:'Second Field',t:now-9*864e5,b:[{k:'airport',s:now-9*864e5,d:now-8*864e5,a:1}]});`)); await sleep(400);
  const d2 = await S(() => { const A = window.EDICTUM_PROBE.air(), d = A.economy().active.find(d => d.id === 'dair1'); return { k: d.air && d.air.k, slots: A.maxDeals() }; });
  check('a Freight Terminal: the deal delivers 5% more, and there is room for one more', d2.k === 0.05 && d2.slots === slots0 + 1, { d2, slots0 });
  /* the city tapped is where the route starts, and stays so; the next one is where it flies (31 December 2026) */
  const cap1 = await S(() => window.__game.S.nation.cities[0].c), ends = () => S(() => { const A = window.EDICTUM_PROBE.air().AIRP; return [A.fr, A.to]; }), gone = async () => { await S(() => { Object.assign(window.EDICTUM_PROBE.air().AIRP, { fr: null, to: null, tab: '', cam: null, m: '' }); window.__game.render(); }); await sleep(300); };
  await go('airroutes'); await sleep(300); check('with two cities the list opens on them, each with its gates', /Your cities 2/.test(await txt('.arp-tabs')) && /Second Field\s*1 of 1 gate free/.test(await txt('.arp-list')) && /1 of 2 gates free/.test(await txt('.arp-list')), await txt('.arp-list'));
  await page.click(`.arp-list [data-c="${far}"]`); await sleep(400); check('the city chosen in the list is the start, not another one', (await ends()).join() === `${far},`, await ends()); r = await txt('#arp-bar'); check('and the bar says so, with what it takes', /The route starts in Second Field and takes one of its gates\. Landing takes none\./.test(r) && await page.inputValue('#arp-from') === String(far), r);
  await page.click('.arp-list button'); await sleep(300); check('it stays the start as a nation is chosen', (await ends())[0] === far && (await ends())[1] !== null && (await ends())[1] !== cap1, await ends());
  await gone(); for (const c of [cap1, far]) { await gone(); const p = await S(c => window.EDICTUM_PROBE.air().mod().spots().find(s => s.c === c), c); await page.locator('#arp-cv').click({ position: { x: p.x, y: p.y } }); await sleep(300); check('and so on the map', (await ends()).join() === `${c},`, [c, await ends()]); }
  await page.click('.arp-tabs [data-k="own"]'); await sleep(200); await page.click(`.arp-list [data-c="${cap1}"]`); await sleep(400);
  r = await txt('#arp-bar'); check('one\'s own second city is offered a route of one\'s own', (await ends()).join() === `${far},${cap1}` && /Both cities make 5% more/.test(r) && /Open this route for 40 goods/.test(r) && !(await page.$('#arp-pick')), r); await shot('from-to', true);
  await page.click('button.arp-swap'); await sleep(300); check('turned round: it starts at the other end', (await ends()).join() === `${cap1},${far}`, await ends()); await page.click('button.arp-swap'); await sleep(300);
  await page.click('#arp-bar [data-air="open"][data-k="own"]'); await sleep(500); check('opened: it took the gate where it starts, and the start stays for the next one', (await air()).some(r => r.k === 'own' && r.a === far && r.b === cap1) && (await ends()).join() === `${far},`, [await air(), await ends()]);
  /* a full city: said, not changed; the other way round is offered */
  r = await txt('#arp-bar'); check('a start without a gate free says so', /Every gate in Second Field is taken\./.test(r), r); await page.click('.arp-tabs [data-k="own"]'); await sleep(200); check('full cities stand last in the list', /1 of 2 gates free.*No gate free/s.test(await txt('.arp-list')), await txt('.arp-list'));
  await page.click('.arp-tabs [data-k="out"]'); await sleep(200); await page.click('.arp-list button'); await sleep(300); r = await txt('#arp-bar'); check('another city is offered for the flight, and nothing changes by itself', (await ends())[0] === far && /can fly there: \d+ hex/.test(r) && await page.isDisabled('#arp-bar [data-air="open"]'), r);
  await page.click('#arp-bar .arp-go [data-air="swap"]'); await sleep(300); check('taken up: it starts there', (await ends())[0] === cap1, await ends());
  /* a card's New route, and the map by hand */
  await gone(); await page.click(`.arp-ports [data-air="start"][data-c="${cap1}"]`); await sleep(500); check('New route on a city\'s card starts there, with the bar in sight', (await ends()).join() === `${cap1},` && await S(() => { const r = document.getElementById('arp-bar').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; }), await ends());
  { await at('#arp-cv'); const xy = c => S(c => { const p = window.EDICTUM_PROBE.air().mod().spots().find(s => s.c === c); return p && [p.x, p.y]; }, c), cam = () => S(() => window.EDICTUM_PROBE.air().AIRP.cam); await S(() => document.querySelector('.arp-map').scrollIntoView({ block: 'center' })); await sleep(300);
    await page.click('.arp-zoom [data-k="in"]'); await sleep(400); const p0 = await xy(cap1), c0 = await cam(), bx = await page.locator('#arp-cv').boundingBox(); check('zoomed in on the start', !!c0 && Math.abs(p0[0] - bx.width / 2) < 3, [p0, bx.width]);
    await page.mouse.move(bx.x + 120, bx.y + 160); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(bx.x + 120 + i * 10, bx.y + 160 + i * 2); await page.mouse.up(); await sleep(400); const p1 = await xy(cap1);
    check('dragged: the map goes with the hand, and nothing is chosen by it', Math.abs(p1[0] - p0[0] - 60) < 2 && (await ends()).join() === `${cap1},`, [p0, p1, await ends()]);
    await page.click('.arp-zoom [data-k="fit"]'); await sleep(300); check('and back to the range', (await cam()) === null); }
  await gone();
  const own = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.list.findIndex(x => x.n === window.__game.S.nation); return A.cityState(T).all.filter(c => c.hi === i).map(c => [c.nm, c.airK || 0]); });
  check('both cities work 5% more', own.length === 2 && own.every(c => c[1] === 0.05), own); await shot('own', true);
  for (let i = 0; i < 2; i++) { await page.click('.arp-board [data-air="ask"]'); await sleep(200); await page.click('.arp-board [data-air="close"]'); await sleep(400); }
  check('both closed', !(await air()).length, await air());

  /* an order by air, written from the Air routes page: up to 1,000 a side, oil by its cargo, the flight opened with it */
  const cap0 = await S(id => { const A = window.EDICTUM_PROBE.air(), T = A.territory(); return A.airPorts(T).of.get(T.byId[id])[0].c; }, L[0].to);
  await fill(300); await go('airroutes'); await at('.arp-list'); await S(c => { const A = window.EDICTUM_PROBE.air().AIRP; A.fr = window.__game.S.nation.cities[0].c; A.tab = 'out'; window.__game.render(); if (A.to !== c) document.querySelector(`.arp-list [data-c="${c}"]`).click(); }, cap0); await sleep(400);
  r = await txt('#arp-pick'); check('an order by air is offered: up to 1,000, and its oil from a Freight Terminal', /Up to 1,000 a day of each side, where land and sea carry 100/.test(r) && /1 oil a day for every 50 units on board/.test(r), r);
  await page.click('#arp-pick [data-air="order"]'); await until(() => page.$('#deal-form'));
  const form = () => S(() => ({ w: document.getElementById('tr-w').value, by: document.querySelector('[name="tr-by"]:checked').value, max: document.getElementById('tr-ga').max, ga: document.getElementById('tr-ga').value }));
  let f1 = await form(); check('it opens the Trade form, by air, to them', f1.by === '1' && f1.max === '1000' && f1.w === L[0].to && !(await page.$('.tr-by .ux-fold-toggle')), f1);
  await page.fill('#tr-ga', '900'); await page.fill('#tr-ra', '600'); r = await txt('#deal-preview');
  check('it tells the way, the oil of the cargo and of the distance', /^[\d.]+ oil a day with full aircraft: 30 for the cargo and [\d.]+ for the distance\. It flies from .+ to .+, \d+ hexes?, past any blockade\./.test(r) && /Opening the flight takes a gate and 40 goods\./.test(r), r); await shot('order');
  await page.check('[name="tr-by"][value=""]'); await sleep(300); f1 = await form(); check('by land and sea again: held to 100, and the choice keeps the focus', f1.max === '100' && f1.ga === '100' && (await S(() => document.activeElement.name)) === 'tr-by', f1);
  await page.fill('#tr-ga', '250'); check('more than 100 by land and sea is told', /By land and sea a deal carries at most 100 a day of each; by air it can be more/.test(await txt('#deal-preview')), await txt('#deal-preview'));
  await page.check('[name="tr-by"][value="1"]'); await sleep(300);
  /* terms a computer nation takes, whatever this region is short of today */
  const ok = await S(async () => { const R = ['food', 'timber', 'iron', 'oil', 'goods'], set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
    for (const g of R) for (const r of R) { if (g === r) continue; set('tr-gr', g); set('tr-rr', r); set('tr-ra', '1'); set('tr-ga', '1'); const b = document.querySelector('[data-act="tr-fair"]'); if (b) b.click(); if (document.querySelector('#deal-preview .ok-line')) return [g, r]; } return null; });
  check('there are terms they accept', !!ok, await txt('#deal-preview'));
  if (ok) {
    const [st, iron] = await S(() => { const s = window.__game.S.nation.stock; return [s.goods, s.iron]; }); await page.click('#deal-form [type="submit"]'); await sleep(500);
    const n1 = await S(() => { const n = window.__game.S.nation, r = (n.air || [])[0], d = n.deals.find(d => r && d.id === r.d); return { air: n.air, d, goods: n.stock.goods, iron: n.stock.iron }; });
    /* the first order by air is an achievement, and a new rank pays 15 iron and 15 goods in the same save */
    const gift = 15 * Math.round((n1.iron - iron) / 15);
    check('signed: its flight is opened with it and paid', n1.air && n1.air.length === 1 && n1.air[0].k === 'deal' && !n1.air[0].w && n1.d && Math.abs(st + gift - n1.goods - 40) < 1, { n1, st, gift });
    /* the same deal as an order of 1,000: with its flight, and with none */
    const E = () => S(() => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.air(), d = P.economy().active.find(d => d.id === window.__oid); return { land: d.land, cargo: d.air ? d.air.cargo : null, on: !!d.air }; });
    await S(() => { window.__oid = window.__game.S.nation.air[0].d; }); await edit(n => { const d = n.deals.find(d => d.id === window.__oid); d.g[1] = 1000; d.r[1] = 1000; }); await sleep(300);
    const e3 = await E(); check('an order of 1,000 flies, and burns oil by what is on board', e3.on && e3.cargo > 0 && e3.cargo <= 42, e3);
    await go('trade'); await act('trv-tab', { v: 'deals' }); await sleep(400); await shot('orders'); 
    await edit(n => { delete n.air; }); await sleep(300); const e4 = await E(); check('with no flight: a tenth of it, by land and sea', !e4.on && Math.abs(e4.land - 0.1) < 1e-9, e4);
    await sleep(300); check('and the Trade page says so', /An order this large needs an aircraft\. While none flies it, 10% of it goes by land and sea/.test(await txt('.deals')), await txt('.deals'));
    /* the flight of a deal that has ended is closed */
    await edit(new Function('n', 'now', `n.air=[{id:'air-zzzzz',k:'deal',a:n.cities[0].c,b:${cap0},t:now-864e5,reg:n.reg,to:'${L[0].to}',d:window.__oid}];`)); await act('tr-cancel', { id: await S(() => window.__oid) }); await sleep(200);
    await S(() => window.EDICTUM_PROBE.air().airTick(false)); await sleep(300); check('a deal that has ended gives its gate back', !(await air()).length, await air());
  }

  /* upgrades ordered from the Airport's card (30 December 2026): the next one, and all that are left up to gold */
  {
    await go('airroutes'); await port({}); await fill(5000); await sleep(400);
    const c0 = await S(() => window.__game.S.nation.cities[0].c), c1 = await S(() => window.__game.S.nation.cities.find(c => c.id === 'cair').c);
    const UP = '#arp-up-' + c0, MAX = '#arp-max-' + c0, card = async c => { await at('.arp-ports'); return S(c => { const L = [...document.querySelectorAll('.arp-ports li')], e = document.getElementById('arp-up-' + c); return (e ? e.closest('li') : L[0]).textContent.replace(/\s+/g, ' ').trim(); }, c); };
    const kept = id => S(id => { const n = window.__game.S.nation, b = n.cities.find(c => c.id === id).b.find(b => b.k === 'airport'); return { ug: b.ug || 0, uu: b.uu ? b.uu.u : 0, uq: (b.uq || []).map(q => q.u).join(), goods: n.stock.goods }; }, id);
    const id0 = await S(() => window.__game.S.nation.cities[0].id), pic = n => page.locator('.arp-ports').screenshot({ path: path.join(OUT, 'air-upgrades-' + n + '.png') });
    r = await card(c0); check('the card offers the next upgrade and all five, each with its price and hours', /Upgrade to grey.* h.*Upgrade to max \(5\).* h/.test(r) && await page.isEnabled(UP) && await page.isEnabled(MAX) && !/yet:/.test(r), r);
    check('and shows the five blocks, none fitted', (await page.$$('.arp-ports li:first-child .ugb i')).length === 5 && !(await page.$('.arp-ports li:first-child .ugb i.on'))); await pic('all');

    /* materials for three of the five only, and then for none */
    const three = await S(c => { const n = window.__game.S.nation, U = window.EDICTUM_PROBE.air().mod().portUps(n.cities.find(x => x.c === c), Date.now(), { st: { food: 1e6, timber: 1e6, iron: 1e6, oil: 1e6, goods: 1e6 }, w: 0 }), sum = {}; for (const b of U.all.blocks.slice(0, 3)) for (const r in b.p) sum[r] = (sum[r] || 0) + b.p[r]; return Math.max(...Object.values(sum)); }, c0);
    await fill(three + 1); await sleep(300); r = await card(c0);
    check('short of materials, max says how far it goes', /Upgrade 3 of 5/.test(r) && /Not all the way to max yet: you need .+ more\./.test(r) && await page.isEnabled(MAX), { three, r }); await pic('part');
    await fill(1); await sleep(300); r = await card(c0);
    check('with nothing, both are grey and it says what is missing', /You need .+ more\./.test(r) && await page.isDisabled(UP) && await page.isDisabled(MAX), r); await pic('none');

    /* the next one: paid, under way, and the rest offered for the queue */
    await fill(5000); await sleep(300); await page.click(UP); await sleep(500); let q = await kept(id0); r = await card(c0);
    check('Upgrade to grey starts it and takes its price', q.uu === 1 && q.uq === '' && q.goods < 5000, q);
    check('then the card says when it is ready, and offers the rest', /Its grey upgrade is ready in .+\. It brings 5 hexes more/.test(r) && /Queue green/.test(r) && /Upgrade to max \(4\)/.test(r) && !!(await page.$('.arp-ports li:first-child .ugb i.wip')), r); await pic('one');
    check('the button keeps the focus', await S(id => document.activeElement.id === id, UP.slice(1)), await S(() => document.activeElement.outerHTML.slice(0, 200)));

    /* all that are left; and a second Airport, for which the queue has one place left */
    await page.click(MAX); await sleep(500); q = await kept(id0); r = await txt('.arp-ports li');
    check('Upgrade to max orders the four that are left', q.uu === 1 && q.uq === '2,3,4,5', q);
    check('and the card says so, with nothing more to order', /Its grey upgrade is ready in .+, and 4 more wait in the construction queue\. The grey one brings/.test(r) && !(await page.$(UP)) && !(await page.$(MAX)), r);
    await fill(5000); await sleep(300); r = await card(c1);
    check('the next Airport gets the queue’s last place: two of its five', /Upgrade 2 of 5/.test(r) && /Not all the way to max yet: the construction ledger has room for 1 more work, not 4\./.test(r), r); await pic('queue');
    await page.click('#arp-max-' + c1); await sleep(500); q = await kept('cair'); r = await card(c1);
    check('ordered: one under way, one waiting, and the queue is full', q.uu === 1 && q.uq === '2' && await page.isDisabled('#arp-up-' + c1) && /ledger is full: 5 of 5 works are waiting/.test(r), { q, r }); await pic('full');
    check('they stand in the construction queue of the Cities page', (await S(() => window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).length)) === 5);

    /* tier III: gold bars, one at a time */
    await edit(n => { for (const c of n.cities) c.b = c.b.map(b => b.k === 'airport' ? { k: 'airport', s: b.s, d: b.d, a: 1 } : b); }); await port({ tr: 3, ln: 'hub' }); await fill(5000); await sleep(400); r = await card(c0);
    check('at tier III the price has gold bars, and there is no max', /Upgrade to grey/.test(r) && /4 gold/.test(r) && /You need 4 gold more\./.test(r) && !(await page.$(MAX)) && await page.isDisabled(UP), r); await pic('gold');
    await fill(900); await sleep(200);
  }

  /* tier II: an Engineering Base; and tier III */
  await go('airroutes'); await port({ tr: 2, ln: 'eng', ug: 2 }); await sleep(400);
  r = await txt('.arp-ports'); check('an Engineering Base with two upgrades: 135 hexes, two gates', /Engineering Base, tier II, 2 of 5 upgrades/.test(r) && /Reaches 135 hexes/.test(r) && /of 2 gates/.test(r) && /brings 10 hexes more/.test(r), r);
  await shot('range', true);
  check('no long-haul flights below tier III', /You have no Airport of tier III yet/.test(await txt('#arp-far')), await txt('#arp-far'));
  await port({ tr: 3, ln: 'grand', ug: 0 }); await sleep(400);
  r = await txt('.arp-ports li'); check('tier III reaches the whole region', /Reaches the whole region/.test(r) && /of 3 gates/.test(r) && !/The next upgrade/.test(r), r);
  await page.click('.arp-seg [data-v="all"]'); await sleep(500); check('the whole region on the map', (await page.getAttribute('.arp-seg [data-v="all"]', 'aria-pressed')) === 'true'); await shot('region', true);

  /* a long-haul flight to a computer nation of another region */
  await fill(900); await sleep(300);
  const rgs = await page.$$eval('#arp-far-rg option', L => L.map(o => o.value).filter(Boolean));
  check('the open regions but one’s own are offered', rgs.length >= 1 && !rgs.includes(await S(() => window.__game.S.nation.reg)), rgs);
  await page.selectOption('#arp-far-rg', rgs[0]); await until(async () => (await page.$$('#arp-far-to option')).length > 1, 15000);
  const tos = await page.$$eval('#arp-far-to option', L => L.map(o => o.value).filter(Boolean)); check('and its computer nations', tos.length > 1, tos.length);
  await page.selectOption('#arp-far-to', tos[0]); await sleep(300); r = await txt('#arp-far'); check('what it would earn and burn is told', /would earn [\d.]+ goods a day by your Tourism, for [\d.]+ oil a day/.test(r), r);
  const before = await S(() => ({ ...window.__game.S.nation.stock })); await page.click('[data-air="far-go"]'); await sleep(500); L = await air();
  const after = await S(() => ({ ...window.__game.S.nation.stock })); check('opened and paid', L.length === 1 && L[0].k === 'far' && L[0].rg === rgs[0] && L[0].to === tos[0] && L[0].b === undefined && before.goods - after.goods > 118 && before.oil - after.oil > 58, { L, before, after });
  r = await txt('.arp-board'); check('it stands on the board', /Long haul/.test(r) && told(r, await wx()), r); await shot('far', true);
  const e2 = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.list.findIndex(x => x.n === window.__game.S.nation); return A.cityState(T).agg[i].air || null; }); check('it earns goods and burns oil', e2 && e2.goods >= 1 && e2.oil > 5.3 && e2.oil < 7.9, e2); // half of 0.75 and 1 for every 40 of its 400 to 600 hexes
  await page.selectOption('#arp-far-rg', rgs[0]); await sleep(300); check('one route to each region', /You already fly to/.test(await txt('#arp-far')), await txt('#arp-far'));

  /* the nation's own airline */
  r = await txt('#arp-brand'); check('an airline has a name of its own accord', /Karveth Airways/.test(r), r);
  /* its logo, name and paint are made in the Airline Studio (airline-studio.mjs); here, that it opens from this page and comes back to it */
  await page.click('#arp-brand [data-als="open"]'); check('the Airline Studio opens from the page', await until(() => page.isVisible('#al-st .als-main'), 10000)); await page.click('#al-st [data-als="tab"][data-v="name"]'); await page.fill('#als-nm', 'Blue Heron');
  await page.click('#al-st [data-als="tab"][data-v="aircraft"]'); for (const [f, v] of [['c', 1], ['b', 5], ['p', 2]]) await page.click(`#al-st [data-als="set"][data-f="${f}"][data-v="${v}"]`);
  await page.click('#al-st [data-als="save"]'); await until(() => S(() => document.getElementById('al-st').hidden)); await shot('brand', true);
  const aln = await S(() => window.__game.S.nation.aln); check('saved: on the record and on the board, with its logo', aln && aln.n === 'Blue Heron' && aln.c === 1 && aln.b === 5 && aln.p === 2 && /Blue Heron/.test(await txt('.arp-board h2')) && !!(await page.$('.arp-board svg.alg')), aln);

  /* a shared airline put together from the list: what is missing is told until nothing is */
  for (const i of [0, 1]) { const c = await S(i => { const A = window.EDICTUM_PROBE.air(), o = A.mod().others(A.territory(), Date.now()).filter(o => o.in && !o.own)[i]; return o.B.c; }, i); if ((await S(() => window.EDICTUM_PROBE.air().AIRP.to)) !== c) await page.click(`.arp-list [data-c="${c}"]`); await sleep(300); await page.click('#arp-pick [data-air="st-add"]'); await sleep(300); }
  r = await txt('#arp-fleet'); check('two stations and the hub, what it gives and costs; offline it says it needs the online game', /The hub/.test(r) && /Gives every member/.test(r) && /Every member pays/.test(r) && /Joint ventures need the online game/.test(r) && await page.isDisabled('[data-air="fleet-go"]'), r);
  await page.fill('#arp-fleet-nm', 'Three Seas Airways'); await shot('fleet', true);
  await page.click('#arp-fleet [data-air="st-del"]'); await sleep(300); check('a station is taken off, the name kept', (await page.$$('#arp-fleet [data-air="st-del"]')).length === 1 && (await page.inputValue('#arp-fleet-nm')) === 'Three Seas Airways');
  await page.click('[data-air="fleet-no"]'); await sleep(300); check('and cleared', !(await page.$('#arp-fleet')));

  /* the layer on the World map: off until chosen, then the nation's own route first, and named under the pointer */
  await go('map'); await sleep(600); const lay = () => S(() => { const c = document.querySelector('canvas[data-map="main"]'), R = c && c._airR; return R ? { n: R.R.length, own: R.R.filter(r => r.mine).length, first: R.R[0] && R.R[0].L.n } : null; });
  check('off until it is chosen', (await lay()) === null && !(await page.isChecked('[data-mp-opt="air"]').catch(() => true)), await lay());
  await S(() => { const b = document.querySelector('[data-mp-opt="air"]'); b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); }); const m1 = await until(async () => { const l = await lay(); return l && l.n ? l : null; });
  check('chosen: the long-haul flight is drawn, in the airline’s name', m1 && m1.own === 1 && m1.first === 'Blue Heron', m1); await sleep(900); await shot('map');
  const tip = await S(() => { const A = window.EDICTUM_PROBE.air(), c = document.querySelector('canvas[data-map="main"]'), R = c._airR, r = R.R[0], P = r.P, x = (P[0] + 2 * P[2] + P[4]) / 4, y = (P[1] + 2 * P[3] + P[5]) / 4, h = A.airMapHit(c, x * R.s + R.ox, y * R.s + R.oy); return h && h.id === r.id; }); check('and found under the pointer', tip === true, tip);
  await S(() => { const b = document.querySelector('[data-mp-opt="air"]'); b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true })); }); await go('airroutes');

  /* the list in the other order: what pays best first */
  await at('.arp-list'); const ord = () => S(() => [...document.querySelectorAll('.arp-list small')].map(e => e.textContent.match(/([\d.]+) goods a day/)).filter(Boolean).map(m => +m[1])); const o1 = await ord();
  await page.selectOption('[data-airf="sort"]', 'pays'); await sleep(300); const o2 = await ord(); check('Most goods first puts the best paid flight on top', o2.length > 5 && o2.length === o1.length && o2.every((g, i) => !i || g <= o2[i - 1]) && o1.some((g, i) => i && g > o1[i - 1]), [o1.slice(0, 8), o2.slice(0, 8)]);

  /* a phone, and the dark */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(700);
  check('nothing wider than a phone', await S(() => document.documentElement.scrollWidth <= innerWidth + 1), await S(() => document.documentElement.scrollWidth)); await shot('phone', true);
  await page.emulateMedia({ colorScheme: 'dark' }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await page.setViewportSize({ width: 1280, height: 900 }); await sleep(700); await shot('dark', true);

  /* How to play */
  const help = await S(async () => { const P = window.EDICTUM_PROBE; await P.lazy().lzLoad('help'); location.hash = '#help/airroutes'; await new Promise(f => setTimeout(f, 900)); return document.querySelector('main, #app, body').textContent; });
  check('How to play has the section', /Airports and air routes/.test(help));
  check('and it tells the two of tier III, shared airlines, long-haul flights and the weather', ['Air Freight Hub', 'Grand Terminal', 'A shared airline', 'A long-haul flight', 'Weather.'].every(t => help.includes(t)));

  /* a storm: the clock is set to the first half hour of the coming days when one stands over the nation's Airport */
  const when = await S(() => { const A = window.EDICTUM_PROBE.air(), r = window.__game.S.nation.air[0]; for (let i = 1; i < 48 * 40; i++) { const t = Date.now() + i * 18e5; if (A.airStorm(r, t)) return t; } return 0; });
  if (when) { await page.clock.setFixedTime(when); await go('airroutes'); await S(() => window.__game.render()); await sleep(500); r = await txt('.arp');
    check('a storm delays the flight, and the Airport says so', /Delayed by .+/.test(await txt('.arp-board')) && /Nothing can fly here now/.test(await txt('.arp-ports')), r.slice(0, 900)); await shot('storm', true); }
  else console.log('ok   no storm over the Airport within forty days: the delay is checked in test/air-routes.test.mjs');
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

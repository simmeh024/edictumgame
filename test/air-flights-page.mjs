// The Air routes page in its tabs (1 January 2027, docs/air-routes.md, "The page"), driven in a browser as a nation with many
// Airports and flights: the four tabs; what needs the player; the figures; the board by starting city, found, sorted and
// closed several at a time; what a route of one's own really brings; a flight lit on the map; and the short bar on a phone.
//   python3 build.py
//   node test/air-flights-page.mjs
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
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const S = (f, a) => page.evaluate(f, a);
const edit = (fn, a) => page.evaluate(([src, a]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), a, G); G.commit(n); G.render(); }, [fn.toString(), a]);
const go = async v => { await S(v => { location.hash = '#' + v; }, v); await until(() => S(v => window.__game.S.view === v, v)); await sleep(400); };
const act = (a, d = {}) => page.evaluate(([a, d]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
const txt = sel => S(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
const shot = (n, full) => page.screenshot({ path: path.join(OUT, 'air-flights-' + n + '.png'), fullPage: !!full });
const tab = async k => { await page.click('#arp-t-' + k); await sleep(300); };
const rowsNow = () => S(() => { const A = window.EDICTUM_PROBE.air(); return A.mod().rows(A.territory(), Date.now()).map(r => ({ id: r.id, k: r.k, c: r.c, fr: r.fr, to: r.to, gain: r.gain, net: r.net, loss: !!r.loss, oil: r.oil, off: r.off, earn: r.earn, note: r.note })); });
const num = t => parseFloat(String(t).replace('−', '-').replace('+', '').replace(/,/g, ''));
const shown = () => S(() => [...document.querySelectorAll('.arp-out .arp-fl')].map(e => e.dataset.id));

try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.fill('#d-name', 'Karveth'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; }); await go('map');
  const spots = await S(() => { const G = window.__game, M = G.MAP, A = window.EDICTUM_PROBE.air(), T = A.territory(), P = [...A.airPorts(T).at.values()], out = [], w = M.cx[1] - M.cx[0];
    for (let c = 0; c < M.N; c += 7) { if (M.T[c] < 2 || M.T[c] > 3 || T.owner[c] >= 0) continue; let near = 1e9; for (const B of P) near = Math.min(near, Math.hypot(M.cx[B.c] - M.cx[c], M.cy[B.c] - M.cy[c]) / w); if (near > 14 && near < 26) out.push([near, c]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 20).map(o => o[1]); });
  for (const c of spots) { await S(c => { window.__game.S.mapPick = c; }, c); await act('settle'); if (await until(() => S(() => (window.__game.S.nation.cities || []).length > 0), 3000)) break; }
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* fourteen cities, each with an Airport: a Grand Terminal in the capital, nine of tier II and four of tier I */
  const hexes = await S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), n = window.__game.S.nation, i = T.list.findIndex(x => x.n === n), M = window.__game.MAP, own = [], got = [n.cities[0].c], d = (a, b) => Math.hypot(M.cx[a] - M.cx[b], M.cy[a] - M.cy[b]); for (let c = 0; c < M.N; c++) if (T.owner[c] === i && c !== got[0] && M.T[c] >= 2) own.push(c);
    while (got.length < 14 && own.length) { let b = -1, bd = -1; for (const c of own) { const m = Math.min(...got.map(g => d(g, c))); if (m > bd) { bd = m; b = c; } } got.push(b); } return got.slice(1); });
  await edit((n, now, hexes) => { const NM = ['Ostrava Field', 'Velden', 'Marrow Bay', 'Tarsk', 'Linden Hill', 'Port Asel', 'Kestrel', 'Dunmere', 'Saint Orlo', 'Varga', 'Hollin', 'Brae', 'Sorrel'], P = (tr, ln) => Object.assign({ k: 'airport', s: now - 9 * 864e5, d: now - 8 * 864e5, a: 1 }, tr > 1 ? { tr, ln } : {});
    n.stock = { food: 4000, timber: 4000, iron: 4000, oil: 4000, goods: 4000 }; n.stockAt = now; n._stockSet = true; n.cities[0].b = n.cities[0].b.filter(b => b.k !== 'airport').concat(P(3, 'grand'));
    hexes.forEach((c, i) => n.cities.push({ id: 'cv' + i, c, nm: NM[i], t: now - 9 * 864e5, b: [i < 9 ? P(2, i % 2 ? 'passenger' : 'freight') : P(1)] })); }, hexes);

  /* an Airport and no flight: the tabs, and the way to a first one */
  await go('airroutes'); await until(() => page.$('.arp-pg')); await sleep(400);
  const tabs = () => S(() => [...document.querySelectorAll('.arp-pg [role="tab"]')].map(b => b.textContent.trim() + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join('|'));
  check('four tabs, the flights first', await tabs() === 'Flights0*|New route|Airports14|Airline', await tabs());
  check('the Great Map keeps its place above them', /^Air routes\s*The Great Map$/.test(await txt('.map-tabs')), await txt('.map-tabs'));
  await page.click('.arp-board [data-air="pg"]'); await sleep(300); check('an empty board leads to a new route', await tabs() === 'Flights0|New route*|Airports14|Airline' && !!(await page.$('#arp-bar')) && !(await page.$('.arp-board')), await tabs());
  await page.focus('#arp-t-new'); await page.keyboard.press('ArrowRight'); await sleep(200); check('the arrow keys go from tab to tab, and keep the focus', await tabs() === 'Flights0|New route|Airports14*|Airline' && await S(() => document.activeElement.id) === 'arp-t-ports', await tabs());
  await tab('line'); check('the airline has its airspace and rank beside it', !!(await page.$('#arp-brand')) && !!(await page.$('#arp-sky')) && !(await page.$('.arp-ports'))); await tab('fly');

  /* a passenger route to each nation within reach, then routes of its own until seventeen or more fly; the last three join cities that fly already */
  const made = await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), G = window.__game, now = Date.now(); let k = 0; const put = r => { const n = G.clone(G.S.nation); n.air = (n.air || []).concat([Object.assign({ id: 'look' + k, t: now - 2 * 864e5 + k, reg: n.reg }, r)]); G.commit(n); k++; };
    let T = u.territory(); for (const o of m.others(T, now).filter(o => o.in && !o.own)) { T = u.territory(); const W = m.from(T, o.B); if (!W || !W.in || m.whyNot(T, 'pax', W, o.B, null, now)) continue; put({ k: 'pax', a: W.A.c, b: o.B.c, to: o.x.id }); }
    const C = G.S.nation.cities.map(c => c.c), used = c => (G.S.nation.air || []).filter(r => r.a === c).length; for (let i = 1; i < C.length; i++) { T = u.territory(); const P = u.airPorts(T, now).at, A = P.get(C[i]), B = P.get(C[(i + 5) % C.length]); if (A && B && A !== B && used(C[i]) < A.gates) put({ k: 'own', a: A.c, b: B.c }); }
    let more = 0; for (let i = 1; i < 10 && more < 3; i++) { T = u.territory(); const P = u.airPorts(T, now).at, A = P.get(C[i]), B = P.get(C[i % 9 + 1]), L = G.S.nation.air; if (A && B && A !== B && used(C[i]) < A.gates && !L.some(r => r.k === 'own' && (r.a === A.c && r.b === B.c || r.a === B.c && r.b === A.c))) { put({ k: 'own', a: A.c, b: B.c }); more++; } } G.render(); return k; });
  await sleep(500); let R = await rowsNow();
  check('the nation has many flights', made > 14 && R.length === made && R.every(r => !r.off), { made, R: R.length });

  /* ── the figures, and what a route of one's own really brings ── */
  const figs = await page.$$eval('.arp-figs li', L => L.map(e => [e.querySelector('b').textContent, e.querySelector('span').textContent])), f = re => num((figs.find(x => re.test(x[1])) || [NaN])[0]);
  check('what the flights bring, less the oil they burn, is what is left', Math.abs(f(/^units a day from/) - f(/^oil a day burned/) - f(/left after oil/)) < 0.16, figs);
  const sums = () => S(() => { const A = window.EDICTUM_PROBE.air(), T = A.territory(), i = T.list.findIndex(x => x.n === window.__game.S.nation), a = A.cityState(T).agg[i]; return { add: Object.values(a.add).reduce((x, y) => x + y, 0), oil: a.air ? a.air.oil : 0 }; });
  const all0 = await S(() => JSON.parse(JSON.stringify(window.__game.S.nation.air))), with0 = await sums(); await edit(n => { n.air = n.air.filter(r => r.k !== 'own'); }); await sleep(200); const truth = with0.add - (await sums()).add; await edit((n, now, L) => { n.air = L; }, all0); await sleep(300);
  const ownSum = R.filter(r => r.k === 'own').reduce((a, r) => a + r.gain, 0);
  check('the gains of the own routes are together what the cities make more because of them', ownSum > 0 && Math.abs(ownSum - truth) < 1e-6, { ownSum, truth });
  const flat = R.filter(r => r.k === 'own' && r.earn === 'Adds nothing'); check('a route whose cities have their 5% already says that it adds nothing', flat.length > 0 && flat.every(r => r.gain === 0 && /Both cities have their 5% already\./.test(r.note) && r.loss), flat);
  check('and none claims both cities that another has', R.filter(r => r.k === 'own').reduce((a, r) => a + (/in both cities/.test(r.note) ? 2 : /more output in/.test(r.note) ? 1 : 0), 0) <= 14, R.map(r => r.note));

  /* ── by starting city ── */
  const starts = new Set(R.map(r => r.c)).size, grp = () => S(() => [...document.querySelectorAll('.arp-grp button')].map(b => b.textContent.replace(/\s+/g, ' ').trim()));
  let g = await grp(); check('more than a few flights stand by the city they start from, folded', g.length === (starts > 13 ? 12 : starts) && (await shown()).length === 0, { g, starts }); await shot('board', true);
  const cap = await S(() => window.__game.S.nation.cities[0].c), mine = R.filter(r => r.c === cap), head = await txt('#arp-g-' + cap);
  check('a city says how many, and what they leave after oil', new RegExp(`${mine.length} flights?`).test(head) && Math.abs(num((head.match(/([+−][\d.,]+) a day after oil/) || [])[1]) - mine.reduce((a, r) => a + r.net, 0)) < 0.06, { head, mine });
  await page.click('#arp-g-' + cap); await sleep(250); check('opened: its flights and no others', (await shown()).sort().join() === mine.map(r => r.id).sort().join(), await shown());
  await page.click('[data-air="unfold"]'); await sleep(250); const all = await shown(); await page.click('[data-air="fold"]'); await sleep(250); check('all opened, and all folded', all.length >= Math.min(R.length, 13) && (await shown()).length === 0, all.length);

  /* ── sorted and found ── */
  const order = async v => { await page.selectOption('#arp-by', v); await sleep(250); const L = await shown(); return L.map(id => R.find(r => r.id === id)); };
  let o = await order('loss'); check('least left after oil first', o.length >= 12 && o.every((r, i) => !i || r.net >= o[i - 1].net - 1e-9), o.map(r => r.net)); o = await order('gain'); check('and most first', o.every((r, i) => !i || r.net <= o[i - 1].net + 1e-9), o.map(r => r.net)); await shot('sorted', true);
  if (R.length > 13) { const n0 = (await shown()).length; await page.click('[data-air="more"]'); await sleep(250); check('the rest on asking, and fewer again', (await shown()).length === R.length && n0 < R.length && !!(await page.$('[data-air="fewer"]')), [n0, R.length]); await page.click('[data-air="fewer"]'); await sleep(200); }
  await order('city'); const pax = R.find(r => r.k === 'pax'); await page.click('#arp-q'); await page.keyboard.type(pax.to.slice(0, 6), { delay: 30 }); await until(async () => (await shown()).length > 0 && (await shown()).length < 4, 3000);
  check('a city is found as it is typed, its group open, and the field keeps the caret', (await shown()).includes(pax.id) && await S(() => document.activeElement.id) === 'arp-q' && await page.inputValue('#arp-q') === pax.to.slice(0, 6), [await shown(), pax.to]);
  await page.fill('#arp-q', 'zzzz'); await until(async () => /No flight is like that/.test(await txt('.arp-board')), 3000); check('nothing found says so, with the way back', /No flight is like that\. Show all flights/.test(await txt('.arp-board'))); await page.click('[data-air="unfind"]'); await sleep(250);
  await page.selectOption('#arp-kind', 'pax'); await sleep(250); check('passengers alone', (await shown()).sort().join() === R.filter(r => r.k === 'pax').map(r => r.id).sort().join(), await shown()); await page.selectOption('#arp-kind', ''); await sleep(250);

  /* ── what needs the player ── */
  const bad = R.filter(r => r.loss); let need = await txt('#arp-need');
  check('flights that burn more than they bring are told, and only then', bad.length ? new RegExp(`${bad.length} flights? burns? more than`).test(need) : !/more than/.test(need), { bad: bad.length, need });
  if (bad.length) { await page.click('#arp-need [data-k="loss"]'); await sleep(500); check('and its button shows just those', (await shown()).sort().join() === bad.map(r => r.id).sort().join(), await shown()); await page.selectOption('#arp-kind', ''); await sleep(200); }
  if (/gates? (is|are) free/.test(need)) { await page.click('#arp-need [data-air="tip"]'); await sleep(500); check('a free gate leads to the route that pays best, ready to open', await page.isEnabled('#arp-bar [data-air="open"]'), await txt('#arp-bar')); await tab('fly'); }

  /* ── a flight on the map ── */
  await order('gain'); await page.click('#arp-f-' + pax.id); await sleep(700); const lit = () => S(() => { const c = document.getElementById('arp-cv'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4 * 53) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return { w: c.width, n: s.size, in: !!c.closest('.arp-det') }; });
  let m = await lit(); check('a flight that is tapped opens its map under it', m && m.in && m.w > 300 && m.n > 4 && await page.getAttribute('#arp-f-' + pax.id, 'aria-expanded') === 'true' && /The Tourism of .+ brings you [\d.]+ goods a day/.test(await txt('.arp-det')), { m, t: await txt('.arp-det') });
  const ends = await S(() => window.EDICTUM_PROBE.air().mod().spots().filter(s => s.on)), box = await page.locator('#arp-cv').boundingBox(); check('with both its ends on it, well inside', ends.length === 2 && ends.every(s => s.x > 20 && s.x < box.width - 20 && s.y > 10 && s.y < box.height - 10), { ends, box });
  await page.locator('.arp-det').scrollIntoViewIfNeeded(); await shot('lit');
  const near = () => S(() => !!window.EDICTUM_PROBE.air().AIRP.cam); await page.click('.arp-det .arp-zoom [data-k="in"]'); await sleep(250); const z1 = await near(), b2 = await page.locator('#arp-cv').boundingBox(); await page.mouse.move(b2.x + 80, b2.y + 120); await page.mouse.down(); await page.mouse.move(b2.x + 160, b2.y + 150, { steps: 4 }); await page.mouse.up(); await sleep(200);
  const open1 = !!(await page.$('.arp-det')); await page.click('.arp-det .arp-zoom [data-k="fit"]'); await sleep(250); check('its map can be zoomed and dragged, without closing it, and fitted again', z1 && open1 && !(await near()) && !!(await page.$('.arp-det')), { z1, open1 });
  const last = (await shown()).at(-1); await page.locator(`.arp-fl[data-id="${last}"] td:nth-child(5)`).click(); await sleep(400); check('another takes its place, also by a tap beside its number', (await page.$$('.arp-det')).length === 1 && await page.getAttribute('#arp-f-' + last, 'aria-expanded') === 'true');
  await page.click('#arp-f-' + last); await sleep(300); check('tapped again: put away', !(await page.$('.arp-det')));

  /* ── several closed at once ── */
  await page.click('[data-air="several"]'); await sleep(250); check('nothing chosen yet, nothing to close', await page.isDisabled('#arp-sure') && /Choose the flights to close/.test(await txt('#arp-picked')));
  const two = (await shown()).slice(0, 2); await page.check('#arp-ck-' + two[0]); await sleep(200); await page.locator(`.arp-fl[data-id="${two[1]}"] td:nth-child(5)`).click(); await sleep(250); let pk = await txt('#arp-picked');
  const sel = two.map(id => R.find(r => r.id === id)), gw = sel.filter(r => r.k === 'pax').length * 5; check('two chosen: what closing them does', /2 flights chosen\. Closing them frees 2 gates and saves [\d.]+ oil a day\. You lose [\d.]+ units a day/.test(pk) && (!gw || pk.includes(`${gw} goodwill`)) && !(await page.$('.arp-det')), pk); await shot('several');
  await page.uncheck('#arp-ck-' + two[0]); await page.uncheck('#arp-ck-' + two[1]); await sleep(200);
  {
    for (const r of flat) { if (!(await page.$('#arp-ck-' + r.id))) { const b = await page.$('[data-air="more"]'); if (b) { await b.click(); await sleep(250); } } await page.check('#arp-ck-' + r.id); } const s0 = await sums(); await page.click('#arp-sure'); await sleep(200); check('asked once more', new RegExp(`Yes, close ${flat.length} flight`).test(await txt('#arp-picked')) && await S(() => window.__game.S.nation.air.length) === R.length);
    await page.click('#arp-sure'); await sleep(600); const s1 = await sums(), left = await S(() => window.__game.S.nation.air.map(r => r.id));
    check('closed in one go', left.length === R.length - flat.length && flat.every(r => !left.includes(r.id)) && !(await page.$('#arp-picked')), left.length); check('and the cities make just as much, for less oil', Math.abs(s0.add - s1.add) < 1e-6 && s0.oil - s1.oil > 0.5 * flat.length, { s0, s1 });
  }
  R = await rowsNow();

  /* a flight grounded: first among the needs, its city first on the board */
  await edit((n, now) => { const r = n.air.find(r => r.k === 'own'); n.air = n.air.concat([{ ...r, id: 'lookgone', b: 1, t: now }]); const c = n.cities.find(c => c.c === r.a); c.b = c.b.map(b => b.k === 'airport' ? { ...b, tr: 3, ln: 'hub' } : b); }); await order('city'); need = await txt('#arp-need'); check('a grounded flight is told', /1 flight is grounded/.test(need), need); g = await grp(); check('and its city stands first', /1 grounded/.test(g[0]), g.slice(0, 2));
  await edit(n => { n.air = n.air.filter(r => r.id !== 'lookgone'); });
  await page.click('.arp-side [data-k="in"]'); await sleep(250); check('arrivals have a board of their own', /Nobody flies here yet/.test(await txt('.arp-board')) && !(await page.$('.arp-out'))); await page.click('.arp-side [data-k="out"]'); await sleep(250);

  for (const k of ['new', 'ports', 'line', 'fly']) { await tab(k); await shot('tab-' + k, true); }
  /* ── narrower windows, every row open, and then a phone ── */
  const wide = () => S(() => { const b = document.querySelector('.arp-board'); return document.documentElement.scrollWidth <= innerWidth + 1 && (!b || [...b.querySelectorAll('table,.arp-tools')].every(t => t.getBoundingClientRect().right <= b.getBoundingClientRect().right + 1)); });
  await page.click('[data-air="unfold"]'); for (const w of [1280, 1100, 900, 700]) { await page.setViewportSize({ width: w, height: 768 }); await sleep(350); check(`the board fits a window of ${w}`, await wide(), await S(() => [...document.querySelectorAll('.arp-board table')].map(t => [t.getBoundingClientRect().width, t.parentElement.getBoundingClientRect().width]))); if (w === 700) await shot('tablet'); } await page.click('[data-air="fold"]');
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(600); await page.click('#arp-g-' + cap); await sleep(200); const one = (await shown())[0]; if (one) { await page.click('#arp-f-' + one); await sleep(500); }
  check('the board is not wider than a phone, also with a flight open', await wide(), await S(() => document.documentElement.scrollWidth)); await shot('phone', true); await S(c => document.getElementById('arp-g-' + c).scrollIntoView({ block: 'center' }), cap); await sleep(200); await S(() => window.scrollBy(0, 250)); await sleep(200); await shot('phone-board');
  await page.click('[data-air="several"]'); await sleep(200); check('nor while choosing', await wide()); await page.click('[data-air="several-no"]'); await tab('new'); check('nor a new route', await wide());
  const up = () => S(() => { const d = document.getElementById('arp-dock'); if (!d) return null; const r = d.getBoundingClientRect(), t = document.querySelector('.tabbar'); return { up: getComputedStyle(d).visibility === 'visible', top: r.top, bottom: r.bottom, menu: t ? t.getBoundingClientRect().top : innerHeight }; });
  await S(() => { const A = window.EDICTUM_PROBE.air().AIRP; A.fr = A.to = null; A.tab = ''; window.__game.render(); }); await sleep(200); check('no short bar before anything is chosen', (await up()) === null, await up());
  const free = await S(() => { const u = window.EDICTUM_PROBE.air(), m = u.mod(), T = u.territory(), now = Date.now(); for (const o of m.others(T, now)) { const W = m.auto(T, o.B); if (W && !m.whyNot(T, o.own ? 'own' : 'pax', W, o.B, null, now)) return [W.A.c, o.B.c]; } return null; }); check('there is a route left to open', !!free);
  if (free) { await S(([a, b]) => { Object.assign(window.EDICTUM_PROBE.air().AIRP, { fr: a, to: b }); window.__game.render(); document.getElementById('arp-bar').scrollIntoView({ block: 'start' }); }, free); await sleep(400); const d0 = await up();
    await S(() => window.scrollBy(0, document.getElementById('arp-bar').getBoundingClientRect().bottom + 40)); await sleep(500); const d1 = await up(); check('the bar off the screen: a short one stands above the menu', d0 && !d0.up && d1.up && d1.bottom <= d1.menu && d1.top > 300, { d0, d1 }); await shot('dock');
    const n0 = await S(() => window.__game.S.nation.air.length); await page.click('#arp-dock [data-air="open"]'); await sleep(600); check('and opens the route', await S(() => window.__game.S.nation.air.length) === n0 + 1, n0); }
  await page.setViewportSize({ width: 1366, height: 768 }); await S(() => { document.documentElement.dataset.theme = 'dark'; window.__game.render(); }); await tab('fly'); await sleep(300); await shot('dark', true);
  check('no page errors', errors.length === 0, errors);
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++; await shot('fail').catch(() => {});
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

// Transport networks and crossings in the browser (6 December 2026): raise a real artificial island off the nation's
// coast, found a city on it, and follow the player's question through the running page. The cut-off hex panel finds
// the cheapest crossing (12); the city page offers it (4); the Transport preview says what it does and that a plain
// far end needs no city (1, 2), and offers the approach road with it (6); both are built in one go; a route being
// built says what it will do (3); once open, the island is joined, the city is linked to the capital with a mood line
// of its own (5, 7), the notice says so (3), the networks are listed and drawn (9), and a road may start at the
// crossing's mouth (11). Light on a desktop, dark on a phone.
//   python3 build.py
//   node test/transport-networks-page.mjs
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

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded, settled nation */
async function start(theme, viewport) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Tunnelmere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await go('map');
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => { for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click(); });
  return { ctx, page, errors, go, act };
}
/* give the nation a coast of its own (it may have settled inland: claim the shortest way over free land to the sea,
   as test/sea-tunnel-e2e.mjs claims its far shore), then raise a real artificial island two or three hexes of open
   water off that coast, as the island edict does (n.isl), and found a city on its hex nearest the coast */
const raise = (page, name, city) => page.evaluate(([name, city]) => {
  const G = window.__game, C = window.EDICTUM_PROBE.CUT(), MAP = G.MAP;
  const nbrs = c => { const o = []; for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0) o.push(v); } return o; };
  const sea = c => MAP.T[c] < 2 && !G.LK.isLake(c);
  let T = C.territory();
  const idx = T.byId[C.myId()], mine = c => T.owner[c] === idx && MAP.T[c] >= 2, coastal = c => nbrs(c).some(sea);
  /* The game refuses some claims (a hex within two of another nation's capital, one out of the capital's reach, land
     that cannot be claimed), and a way to the sea with one refused hex left the coast beyond it cut off from the
     capital: the island then went up off that stranded coast, too far from any land the capital reaches for a crossing
     ("every way across is longer than 6 hexes"), or it was joined and the stranded coast stayed cut off
     (CI, PR #1102, 13 December 2026: "once open the island is no longer cut off" found one place still cut off).
     So the way claimed is checked hex by hex; a way with a refused hex is taken back and looked for again around it */
  let coast = null;
  const refused = new Set();
  for (let tries = 0; tries < 8; tries++) {
    coast = null;
    const prev = new Map(), q = [];
    for (let c = 0; c < MAP.N; c++) if (mine(c)) { prev.set(c, -1); q.push(c); if (coast === null && coastal(c)) coast = c; }
    for (let i = 0; i < q.length && coast === null; i++) for (const v of nbrs(q[i])) {
      if (prev.has(v) || refused.has(v) || MAP.T[v] < 2 || T.owner[v] >= 0 || T.isCap?.[v]) continue; prev.set(v, q[i]);
      if (coastal(v)) { coast = v; break; } q.push(v);
    }
    if (coast === null) return null;
    const path = []; for (let c = coast; c !== -1 && !mine(c); c = prev.get(c)) path.push(c);
    if (!path.length) break;
    const n = G.clone(G.S.nation), now = Date.now();
    n.claims = (n.claims || []).concat(path.map(c => ({ c, t: now - 1000 }))); n.lcb = (n.lcb || 0) + path.length;
    G.commit(n); G.render(); T = C.territory();
    const lost = path.filter(c => !mine(c));
    if (!lost.length) break;
    for (const c of lost) refused.add(c);
    const m = G.clone(G.S.nation), on = new Set(path);
    m.claims = (m.claims || []).filter(e => !on.has(e.c)); m.lcb = Math.max(0, (m.lcb || 0) - path.length);
    G.commit(m); G.render(); T = C.territory(); coast = null;
  }
  if (coast === null || !mine(coast)) return null;
  /* nothing of the nation's own is cut off before the island rises: the checks after count every place cut off */
  const cutBefore = C.mpCutMine(T).map(p => p.cells.length + '@' + p.cells[0]);
  /* the water's distance from ALL the nation's coast, and the city's hex the one nearest it, every other hex of the
     island farther out: so the best crossing starts at the city. (Counted from the one coast hex, with the rest of the
     island as near, another hex's crossing could come out shorter or as short, and the game rightly chose that one:
     CI, 7 Dec 2026, "a bridge from a reclaimed land hex") */
  const depth = new Map(), q2 = [];
  for (let c = 0; c < MAP.N; c++) if (mine(c) && coastal(c)) { depth.set(c, 0); q2.push(c); }
  for (let i = 0; i < q2.length; i++) { const c = q2[i], d = depth.get(c); if (d >= 6) continue; for (const v of nbrs(c)) { if (depth.has(v) || !sea(v)) continue; depth.set(v, d + 1); q2.push(v); } }
  const open = c => sea(c) && T.owner[c] < 0 && nbrs(c).every(v => T.owner[v] !== idx);
  /* …and away from the capital: a crossing that lands on the capital's hex links the city to it by itself, and the game
     rightly offers no approach road (CI, 8 Dec 2026: "the approach road is offered with it" found the crossing's far end
     on the capital). The water is kept at least two hexes nearer some other stretch of the nation's coast than the
     capital and the land beside it; where no water is, the island goes where it went before */
  const cap = T.list[idx].cap, capD = new Map(), q3 = [];
  for (const c of [cap, ...nbrs(cap)]) if (mine(c) && coastal(c) && !capD.has(c)) { capD.set(c, 0); q3.push(c); }
  for (let i = 0; i < q3.length; i++) { const c = q3[i], d = capD.get(c); if (d >= 8) continue; for (const v of nbrs(c)) { if (capD.has(v) || !sea(v)) continue; capD.set(v, d + 1); q3.push(v); } }
  const far = c => (capD.get(c) ?? 99) >= depth.get(c) + 2;
  const cands = [], seen = new Set();
  for (const away of [true, false]) for (const want of [3, 4, 2]) for (const [c, d] of depth) {
    if (d !== want || seen.has(c) || !open(c) || (away && !far(c))) continue;
    const g = [c]; for (let k = 0; k < g.length && g.length < 4; k++) for (const v of nbrs(g[k])) { if (g.length >= 4) break; if (!g.includes(v) && open(v) && (depth.get(v) ?? 9) > want) g.push(v); }
    if (g.length >= 4) { seen.add(c); cands.push(g); }
  }
  if (!cands.length) return null;
  /* the island raised and its city founded on its hex nearest the coast */
  const put = cells => {
    const n = G.clone(G.S.nation), now = Date.now();
    n.isl = cells.map((c, j) => ({ c, t: now + j, i: 1 }));
    n.isn = { 1: name };
    G.commit(n); G.render();
    const c0 = cells[0], m = G.clone(G.S.nation), t = Date.now();
    m.cities = (m.cities || []).concat({ id: 'c' + t.toString(36), c: c0, nm: city, t: t - 60000, b: [] });
    m.stock = { food: 390, timber: 390, iron: 390, oil: 390, goods: 390 }; m.stockAt = t; m._stockSet = true;
    delete m.onb; /* every page open, as test/build-queue-page.mjs does */
    G.commit(m); G.render();
  };
  /* …and the crossing the game itself plans for it (mpBestCrossing, as the hex panel does) lands on plain land, not on
     the capital or its network. One that does links the city by itself, and rightly no approach road is offered. Water
     kept away from the capital was not enough (CI, 12 Dec 2026: the far end on the capital again): at the same length
     of water the game prefers a landing on the capital's network, and where no water is far enough the island went
     where it went before. So each island is raised, its crossing asked for, and taken away again until one lands
     elsewhere; if none does, the first stays, as before */
  const N = window.EDICTUM_PROBE.NET(), base = G.clone(G.S.nation);
  let cells = null, tried = 0;
  for (const g of cands.slice(0, 30)) {
    put(g); tried++;
    try {
      const T2 = C.territory(), hi = T2.byId[C.myId()], CS = C.cityState(T2), p = C.mpCutAt(g[0], T2), X = p && N.mpBestCrossing(T2, hi, CS, p);
      if (X && !X.why && X.b !== T2.list[hi].cap && !N.mpNets(T2, hi, Date.now()).linked(X.b)) { cells = g; break; }
    } catch (e) { /* the next island */ }
    G.commit(G.clone(base)); G.render();
  }
  if (!cells) { cells = cands[0]; put(cells); }
  return { cells, city: cells[0], coast, water: depth.get(cells[0]) - 1, tried, refused: refused.size, cutBefore };
}, [name, city]);
const NET = (page, f, arg) => page.evaluate(([src, arg]) => { const N = window.EDICTUM_PROBE.NET(); return (0, eval)(src)(N, window.__game, arg); }, [f.toString(), arg]);

{
  const { ctx, page, errors, go } = await start('light', { width: 1280, height: 900 });
  check('the probe has the networks', await page.evaluate(() => typeof window.EDICTUM_PROBE.NET === 'function' && window.EDICTUM_PROBE.NET().MP_NET.mood === 3));
  const isle = await raise(page, 'Wrenholm', 'Wrenhaven');
  check('an island rose within a tunnel\'s reach, with a city on it', !!isle && isle.cells.includes(isle.city) && !isle.cutBefore.length, isle);
  console.log('islands tried before one whose crossing lands off the capital:', isle && isle.tried, '· claims refused on the way to the sea:', isle && isle.refused);
  await sleep(400);
  const city = await NET(page, (N, G) => { const T = N.territory(), CS = N.cityState(T), ct = CS.all.find(c => c.nm === 'Wrenhaven'); return ct ? { id: ct.id, c: ct.c, active: ct.active } : null; });
  check('Wrenhaven is an active city of the nation', city && city.active, city);

  /* the city page offers the crossing (4) */
  const openCity = async id => { await go('cities'); if (!(await page.$(`.cx-card[data-id="${id}"]`))) { await page.click('[data-act="cx-view"][data-v="all"]'); await sleep(300); } await page.click(`.cx-card[data-id="${id}"]`); await sleep(400); await page.click('.cx-tabs [data-act="cx-tab"][data-k="def"]'); await sleep(300); };
  await openCity(city.id);
  const cx = await page.evaluate(() => { const s = document.querySelector('.cx-cross'); return s ? s.textContent : null; });
  check('the city page offers a way across to the capital\'s land', cx && /Across to/.test(cx) && /no city is needed at the far end/.test(cx) && /(Bore sea tunnel|Build bridge)/.test(cx), cx);
  check('…with what it saves and when it pays for itself', cx && /Saves /.test(cx) && /(pays for itself|ten years|never pays)/.test(cx), cx);
  check('…and the city is not linked to the capital yet', await page.evaluate(() => /Not linked to/.test(document.querySelector('.mp-link')?.textContent || '')));
  await page.evaluate(() => document.querySelector('.cx-cross')?.scrollIntoView({ block: 'center' })); await sleep(250);
  { const s = await page.$('.cx-cross'); if (s) await s.screenshot({ path: path.join(OUT, 'transport-networks-city.png') }); }

  /* the cut-off hex panel finds the cheapest crossing and opens it under Transport (12) */
  await go('map');
  await page.evaluate(() => { for (const b of document.querySelectorAll('button,a')) if (/^Not now$/i.test(b.textContent.trim())) b.click(); });
  const panel = await page.evaluate(cell => { const G = window.__game; G.S.mapClaim = null; G.S.mapTarget = null; G.S.mapCell = cell; G.S.mapSel = cell; G.render(); const s = document.querySelector('.mp-cross'); return s ? s.textContent : null; }, isle.cells.at(-1));
  check('the hex panel plans a crossing for the island', panel && /Join it to/.test(panel) && /Best crossing: a (bridge|sea tunnel) from Wrenhaven/.test(panel) && /It would save/.test(panel), panel);
  check('the map key offers Network colours only once a route is finished', await page.evaluate(() => document.querySelectorAll('[data-mp-opt="netview"]').length === 0));
  await page.evaluate(cell => window.__game.FS().mapAt(cell, 0.9), isle.city); await sleep(1000);
  await page.evaluate(cell => { const G = window.__game; G.S.mapCell = cell; G.S.mapSel = cell; G.render(); document.querySelector('.mp-cross')?.scrollIntoView({ block: 'center' }); }, isle.cells.at(-1)); await sleep(250);
  { const s = await page.$('.mp-cross'); if (s) await s.screenshot({ path: path.join(OUT, 'transport-networks-panel.png') }); }
  await page.click('.mp-cross [data-act="mp-cross"]'); await sleep(400);
  const plan = await page.evaluate(() => { const G = window.__game; return { mode: G.S.mpMode, k: G.S.mpKind, a: G.S.mpFrom, b: G.S.mpTo, gains: document.querySelector('.mp-gains')?.textContent || null, ap: document.querySelector('.mp-approach')?.textContent || null }; });
  check('Plan opens it under Transport, origin and destination filled in', plan.mode === 'transport' && /^(tunnel|bridge)$/.test(plan.k) && plan.a === isle.city && Number.isInteger(plan.b), plan);
  check('the preview says what it does: the city gains and the island is joined (1)', plan.gains && /What it does/.test(plan.gains) && /Wrenhaven gains \+\d+% on its land/.test(plan.gains) && /Joins Wrenholm to the land of/.test(plan.gains), plan.gains);
  const plain = await NET(page, (N, G, b) => { const CS = N.cityState(N.territory()); return !CS.byCell.has(b); }, plan.b);
  if (plain) check('…and a plain far end needs no city', /no city here, and none is needed/.test(plan.gains), plan.gains);
  /* why no approach road, if none is offered: each end of the crossing as mpApproach sees it */
  const apWhy = () => NET(page, (N, G, r0) => { const T = N.territory(), hi = T.byId[N.myId()], CS = N.cityState(T), x = T.list[hi], now = Date.now();
    const r = { id: 'plan', k: r0.k, a: r0.a, b: r0.b, path: [], t: now, d: now, reg: N.REG.id }, A = N.mpNets(T, hi, now, { skip: r.id, add: [r] }), tg = new Set();
    for (const c of A.of.keys()) if (A.linked(c)) tg.add(c); if (T.owner[x.cap] === hi) tg.add(x.cap);
    return { cap: x.cap, infra: (x.n.infra || []).length, targets: tg.size, ends: [r.a, r.b].map(e => ({ e, own: T.owner[e] === hi, target: tg.has(e) })) }; }, { k: plan.k, a: plan.a, b: plan.b });
  check('the approach road is offered with it, linking Wrenhaven (6)', plan.ap && /Approach road/.test(plan.ap) && /would link Wrenhaven to/.test(plan.ap) && /Build both/.test(plan.ap), plan.ap || JSON.stringify(await apWhy()));
  await page.evaluate(() => document.querySelector('.mp-gains')?.scrollIntoView({ block: 'start' })); await sleep(250);
  await page.screenshot({ path: path.join(OUT, 'transport-networks-preview.png') });

  /* build both */
  const before = await page.evaluate(() => (window.__game.S.nation.infra || []).length);
  await page.click('.mp-approach [data-act="mp-net-build2"]'); await sleep(500);
  const built = await page.evaluate(() => (window.__game.S.nation.infra || []).map(r => ({ k: r.k, a: r.a, b: r.b, d: r.d, n: r.path.length })));
  check('both are paid for and started at once', built.length === before + 2 && /^(tunnel|bridge)$/.test(built.at(-2).k) && built.at(-1).k === 'road', built);
  check('the road starts at the crossing\'s mouth, where no city stands (11)', built.at(-1).a === plan.b || built.at(-1).a === plan.a, { road: built.at(-1), plan });
  const status = await NET(page, (N, G) => { const T = N.territory(), CS = N.cityState(T), hi = T.byId[N.myId()]; return G.S.nation.infra.map(r => N.mpRouteStatus(r, T, hi, CS.byCell)); });
  check('…and the road from the mouth is a working route (being built)', status.at(-1) === 'Under construction' || status.at(-1) === 'Active', status);
  const soon = await page.evaluate(() => [...document.querySelectorAll('.mp-soon')].map(e => e.textContent));
  check('a route being built says what it will do when it opens (3)', soon.some(t => /^When open: joins Wrenholm to the land of/.test(t)), soon);

  /* open them: move their times into the past, as a day or two later */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); n.infra = n.infra.map(r => { const len = r.d - r.t; return { ...r, t: now - len - 60000, d: now - 60000 }; }); G.commit(n); G.render(); });
  await sleep(400);
  const open = await NET(page, (N, G, cell) => {
    const T = N.territory(), CS = N.cityState(T), hi = T.byId[N.myId()], ct = CS.all.find(c => c.c === cell), m = N.cxMood(ct, Date.now());
    const C = window.EDICTUM_PROBE.CUT(), tun = G.S.nation.infra.find(r => r.k !== 'road');
    const mine = C.mpCutMine(T), fresh = C.mpCutPlaces(T, hi, CS, C.mpCutLand(T)[hi], null);
    return { cut: mine.length, linked: N.mpNets(T, hi).linked(cell), parts: m.parts.map(p => [p[0], String(p[1])]), note: N.mpOpenNote(T, CS, tun),
      diag: { places: mine.map(p => p.cells.length + '@' + p.cells[0]), fresh: fresh.map(p => p.cells.length + '@' + p.cells[0]), tunnel: N.mpRouteStatus(tun, T, hi, CS.byCell), infra: G.S.nation.infra.map(r => r.k + (r.d <= Date.now() ? '+' : '-')) } };
  }, isle.city);
  check('once open the island is no longer cut off', open.cut === 0, open);
  check('Wrenhaven is linked to the capital (7)', open.linked, open);
  check('its mood has "On a road or other route" (+5) and its own line for the link (+3) (5)', open.parts.some(p => p[0] === 5 && p[1] === 'On a road or other route') && open.parts.some(p => p[0] === 3 && /^Linked to .+ by its routes$/.test(p[1])), open.parts);
  check('the notice says what the crossing did (3)', /Wrenholm is joined to the land of .+, so its cut-off cost has ended\./.test(open.note) && /Wrenhaven gains \+\d+% on its land\./.test(open.note) && /Wrenhaven is now linked to /.test(open.note), open.note);

  /* the networks: listed under Transport and drawn on the map (9) */
  await page.evaluate(() => { const G = window.__game; G.S.mpFrom = null; G.S.mpTo = null; G.render(); });
  const nets = await page.evaluate(() => ({ list: document.querySelector('.mp-nets')?.textContent || null, key: !!document.querySelector('.mp-net-key'), tog: document.querySelectorAll('[data-mp-opt="netview"]').length }));
  check('Transport lists the capital\'s network with Wrenhaven on it', nets.list && /Your networks/.test(nets.list) && /'s network · [^·]*Wrenhaven/.test(nets.list), nets.list);
  check('the legend explains the colours, and the map key has Network colours', nets.key && nets.tog === 1, nets);
  const origins = await page.evaluate(() => { const G = window.__game; G.S.mpKind = 'road'; G.S.mpFrom = null; G.render(); return [...document.querySelectorAll('#mp-net-from option')].map(o => o.textContent); });
  if (plain) check('a road may be started at a crossing\'s end (11)', origins.some(t => /\(end of a bridge or sea tunnel\)$/.test(t)), origins);
  await page.evaluate(cell => { const G = window.__game; G.S.mpKind = 'tunnel'; G.render(); window.__game.FS().mapAt(cell, 0.9); }, isle.city); await sleep(1200);
  await page.screenshot({ path: path.join(OUT, 'transport-networks-map.png') });
  await openCity(city.id);
  const link = await page.evaluate(() => ({ link: document.querySelector('.mp-link')?.textContent || '', cross: !!document.querySelector('.cx-cross') }));
  check('the city page says Wrenhaven is linked, and offers no crossing now', /^Linked to .+ through your routes: \+3 mood\.$/.test(link.link) && !link.cross, link);
  check('no page errors', errors.length === 0, errors);
  await ctx.close();
}

/* dark, and a phone: the hex panel's crossing */
{
  const { ctx, page, errors, go } = await start('dark', { width: 390, height: 844 });
  const isle = await raise(page, 'Nightholm', 'Lanternport');
  check('an island off the dark coast too', !!isle, isle);
  await sleep(400);
  await go('map');
  await page.evaluate(() => { for (const b of document.querySelectorAll('button,a')) if (/^Not now$/i.test(b.textContent.trim())) b.click(); });
  const dark = await page.evaluate(cell => { const G = window.__game; G.S.mapClaim = null; G.S.mapTarget = null; G.S.mapCell = cell; G.S.mapSel = cell; G.render(); const s = document.querySelector('.mp-cross'); if (s) s.scrollIntoView({ block: 'center' }); return s ? s.textContent : null; }, isle && isle.city);
  check('dark, on a phone: the crossing in the hex panel', dark && /Join it to/.test(dark), dark);
  await sleep(250);
  await page.screenshot({ path: path.join(OUT, 'transport-networks-dark.png') });
  check('no page errors in dark', errors.length === 0, errors);
  await ctx.close();
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} failed` : '\nall ok');
process.exit(failed ? 1 : 0);

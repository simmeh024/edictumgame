// Canals in the browser (7 December 2026): a nation of 60 million people with a coast of its own digs a canal inland
// from the sea under Transport, sees it drawn as water between two banks once it is finished, and then finds a
// neighbour's canal at its border on its desk: the edict says what digging on needs, and Dig on keeps the right.
// The neighbour's side (a real second player) is in test/canals.test.mjs; here the page itself is checked. Light on a
// desktop, dark on a phone.
//   python3 build.py
//   node test/canals-page.mjs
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
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_NO_SNAIL = true; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Locksmere');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const go = async v => { await page.evaluate(v => { const S = window.__game.S; S.result = null; S.openIssue = null; location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await go('map');
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => { for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click(); });
  return { ctx, page, errors, go, act };
}
/* a coast of its own (claim the shortest way over free land to the sea, as test/transport-networks-page.mjs does), 60
   million people and a full stockpile */
const prepare = page => page.evaluate(() => {
  const G = window.__game, C = window.EDICTUM_PROBE.CUT(), MAP = G.MAP;
  const nbrs = c => { const o = []; for (let d = 0; d < 6; d++) { const v = MAP.nbr[c * 6 + d]; if (v >= 0) o.push(v); } return o; };
  const sea = c => MAP.T[c] < 2 && !G.LK.isLake(c);
  let T = C.territory();
  const idx = T.byId[C.myId()], mine = c => T.owner[c] === idx && MAP.T[c] >= 2, coastal = c => nbrs(c).some(sea);
  let coast = null;
  const prev = new Map(), q = [];
  for (let c = 0; c < MAP.N; c++) if (mine(c)) { prev.set(c, -1); q.push(c); if (coast === null && coastal(c)) coast = c; }
  for (let i = 0; i < q.length && coast === null; i++) for (const v of nbrs(q[i])) {
    if (prev.has(v) || MAP.T[v] < 2 || T.owner[v] >= 0 || T.isCap?.[v]) continue; prev.set(v, q[i]);
    if (coastal(v)) { coast = v; break; } q.push(v);
  }
  if (coast === null) return null;
  const path = []; for (let c = coast; c !== -1 && !mine(c); c = prev.get(c)) path.push(c);
  const n = G.clone(G.S.nation), now = Date.now();
  if (path.length) { n.claims = (n.claims || []).concat(path.map(c => ({ c, t: now - 1000 }))); n.lcb = (n.lcb || 0) + path.length; }
  n.pop = 60; n.popAt = now;
  n.stock = { food: 2000, timber: 2000, iron: 2000, oil: 2000, goods: 2000 }; n.stockAt = now; n._stockSet = true;
  delete n.onb;
  G.commit(n); G.render();
  return { coast, pop: G.NPX().popNow(G.S.nation) };
});
const CNL = (page, f, arg) => page.evaluate(([src, arg]) => { const N = window.EDICTUM_PROBE.CNL(), C = window.EDICTUM_PROBE.CUT(); return (0, eval)(src)(N, window.__game, C, arg); }, [f.toString(), arg]);

{
  const { ctx, page, errors, go, act } = await start('light', { width: 1280, height: 900 });
  check('the probe has the canals', await page.evaluate(() => typeof window.EDICTUM_PROBE.CNL === 'function' && window.EDICTUM_PROBE.CNL().MP_CNL.len === 15));
  const prep = await prepare(page);
  check('the nation reaches the coast, with 60 million people', !!prep && Math.round(prep.pop) >= 59, prep);

  /* Transport, with Canal chosen */
  await go('map');
  await page.evaluate(() => { for (const b of document.querySelectorAll('button,a')) if (/^Not now$/i.test(b.textContent.trim())) b.click(); });
  await act('mp-mode', { v: 'transport' }); await sleep(300);
  await page.selectOption('#mp-net-kind', 'canal'); await sleep(300);
  const panel = await page.evaluate(() => document.querySelector('.cnl-panel')?.textContent || null);
  check('Transport says what a nation may dig', panel && /A canal is dug through your own land, 15 hexes at most/.test(panel) && /Locksmere has 60(\.\d)? million: 2 canals allowed, 0 dug\. A third opens at 100 million\./.test(panel), panel);
  const from = await page.evaluate(() => [...document.querySelectorAll('#mp-net-from option')].map(o => [o.value, o.textContent]).filter(([v]) => v));
  const towns = await page.evaluate(() => (window.__game.S.nation.cities || []).map(c => c.nm).concat(window.__game.S.nation.capital));
  check('the origins are hexes by the water (a city by name)', from.length > 0 && from.every(([, t]) => /\((beside the water|on a river)\)$/.test(t) || towns.includes(t)), from.filter(([, t]) => !/\((beside the water|on a river)\)$/.test(t)).slice(0, 4));
  /* the origin by the sea nearest the coast hex claimed, and the farthest destination the list offers */
  const a = from.some(([v]) => +v === prep.coast) ? prep.coast : +from[0][0];
  await page.selectOption('#mp-net-from', String(a)); await sleep(300);
  const to = await page.evaluate(() => [...document.querySelectorAll('#mp-net-to option')].map(o => o.value).filter(Boolean));
  check('destinations within 15 hexes are offered', to.length > 0, to.length);
  let picked = null;
  for (const b of to.slice().reverse()) {
    await page.selectOption('#mp-net-to', b); await sleep(250);
    const ok = await page.evaluate(() => !!document.querySelector('[data-act="mp-net-build"]'));
    if (ok) { picked = +b; break; }
  }
  check('a canal inland can be planned', picked !== null);
  const pre = await page.evaluate(() => ({ dl: document.querySelector('.mp-tool .mp-dl')?.textContent || '', pre: document.querySelector('.cnl-pre')?.textContent || '' }));
  check('the preview gives its gain and the watered land', /\+8% once complete/.test(pre.dl) && /Watered land: \d+ hex(es)? along it, \d+ worked by your cities, about \+[\d.]+ food a day\./.test(pre.pre), pre);
  await page.evaluate(() => document.querySelector('.cnl-panel')?.scrollIntoView({ block: 'start' })); await sleep(200);
  { const s = await page.$('.mp-tool'); if (s) await s.screenshot({ path: path.join(OUT, 'canals-transport.png') }); }
  await page.click('[data-act="mp-net-build"]'); await sleep(500);
  const dug = await page.evaluate(() => (window.__game.S.nation.infra || []).filter(r => r.k === 'canal').map(r => ({ a: r.a, b: r.b, n: r.path.length, left: r.d - Date.now() })));
  check('digging starts: a canal, two hours a step', dug.length === 1 && dug[0].a === a && dug[0].b === picked && dug[0].n <= 15 && Math.abs(dug[0].left - (dug[0].n - 1) * 7200000) < 60000, dug);
  check('the panel counts it', await page.evaluate(() => /2 canals allowed, 1 dug/.test(document.querySelector('.cnl-panel')?.textContent || '')));

  /* finished: drawn as water between banks, its cities' bonus and the Aqueduct's water */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation), now = Date.now(); for (const r of n.infra) if (r.k === 'canal') { const span = r.d - r.t; r.t = now - span - 3600e3; r.d = now - 3600e3; } G.commit(n); G.render(); });
  await sleep(400);
  const done = await CNL(page, (N, G, C) => { const T = C.territory(), hi = T.byId[C.myId()], r = G.S.nation.infra.find(x => x.k === 'canal'), CS = C.cityState(T); return { live: T.owner[r.a] === hi && T.owner[r.b] === hi, room: N.cnlRoomWhy(G.S.nation), at: N.cnlAtBorder(T, hi, r) }; });
  check('the finished canal is held end to end, and a second may be dug', done.live && done.room === '', done);
  await page.evaluate(cell => window.__game.FS().mapAt(cell, 1.4), dug[0].b); await sleep(1200);
  { const cv = await page.$('#map-wrap canvas, canvas.map-main, canvas'); if (cv) await cv.screenshot({ path: path.join(OUT, 'canals-map.png') }); }
  check('the map key names canals', await page.evaluate(() => /Blue lines between banks: canals/.test(document.body.textContent)));
  check('the Aqueduct takes its water from a canal too', await page.evaluate(() => /a river, a lake or a canal/.test(String(window.__game.CP2().BUILDINGS.aqueduct.d || ''))));

  /* a neighbour's canal at the border: the edict, what digging on needs, and Dig on */
  await go('issues');
  const E = await page.evaluate(() => {
    const G = window.__game, n = G.clone(G.S.nation), now = Date.now();
    n.inbox = (n.inbox || []).filter(x => x.id !== 'cnl-border').concat({ id: 'cnl-border', at: now, nb: 'bramble-uid', nbn: 'Bramble', cnl: { id: 'net-x', e: 5, reg: G.S.nation.reg } });
    G.commit(n); G.S.result = null; G.S.openIssue = 'cnl-border'; G.render();
    return !!document.querySelector('.paper.edict .opts');
  });
  check('the edict opens', E);
  const paper = await page.evaluate(() => ({ h: document.querySelector('.paper.edict .h1, .paper.edict h1, .paper.edict h2')?.textContent || '', text: document.querySelector('.paper.edict')?.textContent || '', box: document.querySelector('.paper.edict .cnl-box')?.textContent || '' }));
  check('A Canal at the Border, naming the neighbour', /A Canal at the Border/.test(paper.text) && /Bramble/.test(paper.text), paper.h);
  check('…with what digging on needs, met', /To dig on from your side you need:/.test(paper.box) && /✓ 30 million people/.test(paper.box) && /✓ a canal free/.test(paper.box) && /the right to dig on stays while their canal does/.test(paper.box), paper.box);
  check('…three answers, and a veto that says what it does', /Dig on from our side/.test(paper.text) && /quay at the border/.test(paper.text) && /moat with good manners/.test(paper.text) && /not be asked about it again/.test(paper.text), null);
  await page.evaluate(() => document.querySelector('.paper.edict .cnl-box')?.scrollIntoView({ block: 'center' })); await sleep(200);
  { const s = await page.$('.paper.edict'); if (s) await s.screenshot({ path: path.join(OUT, 'canals-edict.png') }); }
  await page.evaluate(() => window.__game.answer('cnl-border', 0)); await sleep(500);
  const res = await page.evaluate(() => { const G = window.__game; return { cnl: G.S.nation.cnl || null, geo: (G.S.result && G.S.result.geo) || [], inbox: G.S.nation.inbox.some(x => x.id === 'cnl-border'), text: document.body.textContent }; });
  check('Dig on keeps the right and says how', res.cnl && res.cnl.ok.length === 1 && res.cnl.ok[0].nb === 'bramble-uid' && res.cnl.s.length === 1 && !res.inbox && res.geo.some(([k, t]) => k === 'Canal' && /You may dig on from your border/.test(t)), { cnl: res.cnl, geo: res.geo });
  check('the result page shows it', /You may dig on from your border beside the end of their canal/.test(res.text));
  check('no page errors', errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

{
  const { ctx, page, errors, go, act } = await start('dark', { width: 390, height: 844 });
  await prepare(page);
  const n0 = await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); n.pop = 20; n.popAt = Date.now(); G.commit(n); G.render(); return Math.round(G.NPX().popNow(G.S.nation)); });
  await go('map');
  await page.evaluate(() => { for (const b of document.querySelectorAll('button,a')) if (/^Not now$/i.test(b.textContent.trim())) b.click(); });
  await act('mp-mode', { v: 'transport' }); await sleep(300);
  await page.selectOption('#mp-net-kind', 'canal'); await sleep(300);
  const t = await page.evaluate(() => document.querySelector('.cnl-panel')?.textContent || '');
  check('a nation under 30 million is told when canals open (phone, dark)', n0 <= 21 && /no canal yet\. The first opens at 30 million\./.test(t), t);
  const from = await page.evaluate(() => document.querySelector('#mp-net-from option:nth-child(2)')?.value || null);
  if (from) { await page.selectOption('#mp-net-from', from); await sleep(250); const to = await page.evaluate(() => document.querySelector('#mp-net-to option:nth-child(2)')?.value || null); if (to) { await page.selectOption('#mp-net-to', to); await sleep(250); } }
  const why = await page.evaluate(() => document.querySelector('.mp-tool .err')?.textContent || '');
  check('…and the preview refuses it with the same words', /Canals open at 30 million people/.test(why), why);
  await page.evaluate(() => document.querySelector('.cnl-panel')?.scrollIntoView({ block: 'start' })); await sleep(200);
  { const s = await page.$('.mp-tool'); if (s) await s.screenshot({ path: path.join(OUT, 'canals-phone-dark.png') }); }
  check('no page errors (phone)', errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}

await browser.close(); server.close();
console.log(failed ? `${failed} check(s) failed` : 'all canal page checks passed');
process.exit(failed ? 1 : 0);

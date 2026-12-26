// Colonies joined to the homeland (18 December 2026, docs/colony-union.md), in the running game: two colonies with a
// city each on the capital's own continent, apart from the homeland; the first made a Dominion from its card's button,
// then (its four days passed) incorporated by a referendum the colonists win; the second incorporated by decree. Read:
// the buttons, the form's three steps and two ways, the record, the map's colonies (joined, no hexes of their own), the
// slots, the land credits, the history, the edict coming due, and no page errors.
//   python3 build.py
//   node test/colony-union.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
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
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info))}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = (fn, arg) => page.evaluate(([src, arg]) => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G, arg); G.commit(n); G.render(); }, [fn.toString(), arg]);
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const D = 864e5;
const col = id => page.evaluate(id => (window.__game.S.nation.cln || []).find(c => c.id === id) || null, id);
/* the colony as the map sees it: joined, how, its hexes, its city; and the slots */
const geo = id => page.evaluate(id => { const G = window.__game, L = window.EDICTUM_PROBE.lnu, T = G.territory(), mi = T.byId[G.myId()], g = L.geo(T, mi), K = g && g.cols.find(k => k.col.id === id);
  return K ? { joined: K.joined, how: K.how || '', cells: K.cells.length, city: K.city ? K.city.id : null, lost: K.lost, slots: L.slots(g), byCell: g.byCell.has(K.col.c) } : null; }, id);
const landTool = async () => { await go('map'); await page.evaluate(() => { const G = window.__game; G.S.mpMode = 'land'; G.S.mprView = ''; G.S.mprTab = 'hex'; G.render(); }); };
const formText = () => page.evaluate(() => { const e = document.getElementById('lnu-form'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
const shot = async name => { const el = (await page.$('#lnu-form')) || (await page.$('.lnd-panel')); if (el) await el.screenshot({ path: path.join(OUT, name) }).catch(() => {}); };

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Valoria');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  check('the probe is there', await until(() => page.evaluate(() => !!(window.EDICTUM_PROBE && window.EDICTUM_PROBE.lnu))));

  /* two spots on the capital's own continent, 14 to 24 hexes over land from it, free and ringed by free land, and
     apart from each other */
  const spots = await page.evaluate(() => {
    const G = window.__game, M = G.MAP, T = G.territory(), mi = T.byId[G.myId()], cap = T.list[mi].cap, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length) { const c = q.shift(), k = dist.get(c); if (k >= 24) continue; for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; dist.set(nb, k + 1); q.push(nb); } }
    const free = c => c >= 0 && T.owner[c] < 0 && M.T[c] >= 2, ring = c => [0, 1, 2, 3, 4, 5].map(i => M.nbr[c * 6 + i]);
    const ok = c => free(c) && ring(c).every(free);
    const far = (a, b) => { const s = new Set([a]); let f = [a]; for (let k = 0; k < 5; k++) { const nx = []; for (const x of f) for (const y of ring(x)) if (y >= 0 && !s.has(y)) { s.add(y); nx.push(y); } f = nx; } return !s.has(b); };
    const cand = [...dist].filter(([c, k]) => k >= 14 && ok(c)).map(([c]) => c);
    const a = cand[0], b = cand.find(c => far(a, c));
    return { cap, a, b, n: cand.length, ringA: a >= 0 ? ring(a) : [], ringB: b >= 0 ? ring(b) : [] };
  });
  check('two free spots on the capital’s continent', spots.a >= 0 && spots.b >= 0, spots);

  /* the colonies: landed ten days ago, each with a city founded since, their hexes claimed */
  await edit((n, now, G, s) => {
    const d = 864e5, have = new Set((n.claims || []).map(e => e.c)), add = [s.a, ...s.ringA, s.b, ...s.ringB].filter(c => c >= 0 && !have.has(c));
    n.claims = (n.claims || []).concat(add.map((c, i) => ({ c, t: now - 9 * d + i })));
    n.cln = [{ id: 'lnu1', c: s.a, t: now - 10 * d, ty: 's', h: s.cap, d: 20, nm: 'Mistral Landing' }, { id: 'lnu2', c: s.b, t: now - 10 * d, ty: 't', h: s.cap, d: 22, nm: 'Port Sirocco' }];
    n.cities.push({ id: 'cu1', c: s.a, nm: 'Mistral', t: now - 8 * d, b: [] }, { id: 'cu2', c: s.b, nm: 'Sirocco', t: now - 8 * d, b: [] });
    n.stock = Object.assign({}, n.stock, { food: 5000, timber: 5000, iron: 5000, oil: 5000, goods: 5000 }); n.stockAt = now; n._stockSet = true;
  }, spots);
  const g0 = await until(async () => { const g = await geo('lnu1'); return g && g.cells >= 7 ? g : null; }, 8000);
  check('a colony apart from the homeland, with its hexes and its city', !!g0 && !g0.joined && g0.city === 'cu1' && g0.byCell, g0 || await geo('lnu1'));
  check('two colonies with a city: three slots', g0 && g0.slots === 3, g0);

  /* its card: Make it a Dominion… beside Change its type */
  await landTool();
  const dmBtn = '.lnd-list [data-act="lnu-open"][data-id="lnu1"]';
  check('the card offers to make it a Dominion', await until(() => page.evaluate(s => { const b = document.querySelector(s); return !!b && /Make it a Dominion/.test(b.textContent); }, dmBtn), 8000),
    await page.evaluate(() => ((document.querySelector('.lnd-panel') || {}).outerHTML || 'no panel').slice(0, 1500)));
  await page.click(dmBtn);
  check('the form opens', await until(() => page.evaluate(() => !!document.getElementById('lnu-form'))));
  let f = await formText();
  check('it shows the three steps, Colony first', /Colony.*Dominion.*Part of the homeland/.test(f) && await page.evaluate(() => /Colony/.test((document.querySelector('#lnu-form .lnu-steps li.on') || {}).textContent || '')), f);
  check('it says what a Dominion costs and keeps', /Costs .+, once: 5 days of its upkeep\./.test(f) && /half of/.test(f) && /It stays a Settlement/.test(f) && /After 4 days as a Dominion it may join your homeland\./.test(f), f);
  await shot('colony-union-dominion.png');
  const st0 = await page.evaluate(() => ({ ...window.__game.S.nation.stock }));
  await page.click('#lnu-form [data-act="lnu-dm"]');
  check('a Dominion now', await until(async () => (await col('lnu1'))?.dm > 0), await col('lnu1'));
  const st1 = await page.evaluate(() => ({ ...window.__game.S.nation.stock }));
  check('paid from the stores', st1.food < st0.food && st1.goods < st0.goods, { st0, st1 });
  check('its card says Dominion', await until(() => page.evaluate(() => [...document.querySelectorAll('.lnd-list .lnd-dm')].some(e => e.textContent === 'Dominion'))));
  check('the history says so', await page.evaluate(() => (window.__game.S.nation.log || [])[0]?.k === 'lnddm'));

  /* not yet four days: the form says when */
  await page.click(dmBtn).catch(() => {});
  f = await until(async () => { const t = await formText(); return /Dominion since/.test(t) ? t : ''; });
  check('too soon: it says from when it may join', /After 4 days as a Dominion it may join the homeland: from /.test(f), f);

  /* four days on */
  await edit(n => { const c = n.cln.find(x => x.id === 'lnu1'); c.dm = Date.now() - 5 * 864e5; });
  await landTool();
  check('the card offers to incorporate it', await until(() => page.evaluate(s => /Incorporate it/.test((document.querySelector(s) || {}).textContent || ''), dmBtn)));
  await page.click(dmBtn);
  f = (await until(async () => { const t = await formText(); return /Hold a referendum/.test(t) ? t : ''; }, 12000)) || await formText();
  check('two ways: a referendum, with its odds, and a decree', /about \d+% likely Yes/.test(f) && /Pass it by decree\. At once, for 4 mandate; civil rights −1\./.test(f), f);
  check('it says what joining does', /Its upkeep ends, and so does its Settlement’s bonus\./.test(f) && /Its colony slot is free for a new landing party/.test(f) && /5 land credits come with it\./.test(f), f);
  check('the step is Dominion', await page.evaluate(() => /Dominion/.test((document.querySelector('#lnu-form .lnu-steps li.on') || {}).textContent || '')));
  await shot('colony-union-ways.png');
  const due = await page.evaluate(() => JSON.stringify(window.EDICTUM_PROBE.lnu.due(window.__game.S.nation, Date.now())));
  check('the edict comes due: The Question of Mistral Landing', /lnd-union/.test(due), due);

  /* the referendum: a day's vote; its day over, a Yes */
  await page.click('#lnu-form [data-act="lnu-vote"]');
  const v = await until(async () => { const c = await col('lnu1'); return c?.rf > 0 ? c : null; });
  check('the colonists are voting', !!v && v.rp >= 20 && v.rp <= 90, v);
  check('the form says they are voting', /are voting on joining the homeland, about \d+% likely Yes\./.test(await formText()), await formText());
  const lcb0 = await page.evaluate(() => window.__game.S.nation.lcb || 0);
  await edit(n => { const c = n.cln.find(x => x.id === 'lnu1'); c.rf = Date.now() - 25 * 3600e3; c.rp = 100; });
  await page.evaluate(() => window.EDICTUM_PROBE.lnu.tick(Date.now()));
  const c1 = await until(async () => { const c = await col('lnu1'); return c?.inc > 0 ? c : null; });
  check('they voted Yes: part of the homeland', !!c1 && c1.ih === 'ref' && c1.un > 0 && c1.uh === 'inc' && !c1.rf, c1 || await col('lnu1'));
  const g1 = await geo('lnu1');
  check('the map: joined, no hexes of its own, an attack from it is from home', !!g1 && g1.joined && g1.how === 'inc' && g1.cells === 0 && !g1.byCell && !g1.lost, g1);
  check('its city still counts for the slots', g1 && g1.slots === 3 && g1.city === 'cu1', g1);
  const lcb1 = await page.evaluate(() => window.__game.S.nation.lcb || 0);
  check('land credits come with it', lcb1 > lcb0, { lcb0, lcb1 });
  check('the history: they voted to join', await page.evaluate(() => { const l = (window.__game.S.nation.log || []).find(x => x.k === 'lndun'); return !!l && l.b === 'ref'; }));
  check('the union is tallied', await page.evaluate(() => ((window.__game.S.nation.tly || {})['lnd:un'] || 0) === 1));
  await landTool();
  check('its card: part of the homeland, no button left', await until(() => page.evaluate(() => { const b = document.querySelector('.lnd-list [data-act="lnu-open"][data-id="lnu1"]'); const li = [...document.querySelectorAll('.lnd-list li')].find(e => /Mistral Landing/.test(e.textContent)); return !b && !!li && /part of the homeland/.test(li.textContent); })),
    await page.evaluate(() => ((document.querySelector('.lnd-list') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 600)));

  /* the second: a Dominion five days, incorporated by decree from the form */
  await edit(n => { const c = n.cln.find(x => x.id === 'lnu2'); c.dm = Date.now() - 5 * 864e5; });
  await landTool();
  await until(() => page.evaluate(() => !!document.querySelector('.lnd-list [data-act="lnu-open"][data-id="lnu2"]')));
  await page.click('.lnd-list [data-act="lnu-open"][data-id="lnu2"]');
  await until(async () => /Pass it by decree/.test(await formText()));
  const decBtn = await page.$('#lnu-form [data-act="lnu-dec"]');
  check('the decree button is there (a new nation has its mandate)', !!decBtn, await formText());
  if (decBtn) {
    await decBtn.click();
    const c2 = await until(async () => { const c = await col('lnu2'); return c?.inc > 0 ? c : null; });
    check('by decree: part of the homeland at once', !!c2 && c2.ih === 'dec' && c2.uh === 'inc', c2 || await col('lnu2'));
    check('the history: made part of it by decree', await page.evaluate(() => { const l = (window.__game.S.nation.log || [])[0]; return !!l && l.k === 'lndun' && l.b === 'dec'; }));
    const g2 = await geo('lnu2');
    check('the map: the second joined too', !!g2 && g2.joined && g2.how === 'inc', g2);
    check('the form shows the last step', /is part of the homeland, since /.test(await formText()) && await page.evaluate(() => /Part of the homeland/.test((document.querySelector('#lnu-form .lnu-steps li.on') || {}).textContent || '')), await formText());
    await shot('colony-union-joined.png');
  }
  /* How to play */
  check('How to play explains it', await page.evaluate(async () => { await window.EDICTUM_PROBE.lazy().lzLoad('help'); const H = window.__game.HELPX().HELP_EXT; return H.some(h => h.k === 'landing' && /Dominions and the homeland/.test(h.body(window.__game.S.nation))); }));
} catch (e) {
  check('the run finished', false, e.stack || String(e));
} finally {
  check('no page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exit(failed ? 1 : 0);
}

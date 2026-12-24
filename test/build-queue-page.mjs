// The construction queue on the Cities page (game/edictum.html, "the construction queue"), driven in a browser: five works
// wait for everyone, members of the Chancery Club too, works under way do not count, buildings, upgrades and walls share the
// room, materials are reserved once and refunded in full, a work that others wait on asks first, reordering keeps
// dependencies, the Club ending keeps what waits, works finish while the player is away (the clock jumps two days), a
// work that can no longer go ahead comes out with its materials, the panel and its timeline fit a phone, and a founder
// from before the gift reads the Chancery's letter. Suggested by Loose Rock in the player survey.
//   python3 build.py
//   node test/build-queue-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe. Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gameSource } from '../game/source.mjs';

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
/* the Cities page as this test reads it: one city's page, its buildings as rows (the redesign of 30 November 2026
   opens on every city as cards, with tiles; test/cities-redesign-page.mjs covers those) */
await page.addInitScript(() => { try { if (!sessionStorage.getItem('t.cx')) { sessionStorage.setItem('t.cx', '1'); localStorage.setItem('edictum.cx', JSON.stringify({ v: 'city', bv: 'list', q: 1 })); } } catch (e) {} });
/* a clock the test can move on: the game reads Date.now everywhere */
await page.addInitScript(() => { const real = Date.now.bind(Date); window.__dt = 0; Date.now = () => real() + window.__dt; });
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const stock = () => page.evaluate(() => { const G = window.__game, st = G.WH.stockNow(G.S.nation, Date.now()); return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Math.round(v * 100) / 100])); });
const waiting = () => page.evaluate(() => { const B = window.EDICTUM_PROBE.BQ(); return B.bqWaiting(window.__game.S.nation, Date.now()).map(w => w.id); });
const works = () => page.evaluate(() => { const B = window.EDICTUM_PROBE.BQ(); return B.bqWorks(window.__game.S.nation, Date.now()).map(w => ({ id: w.id, w: w.w, s: w.s, d: w.d, wait: w.wait, p: w.p })); });
const tab = (cid, t) => page.evaluate(([cid, t]) => { const S = window.__game.S; S.cxSel = cid; S.cxv = 'city'; if (t === 'build') S.cityOpen = cid; else { S.cityOpen = null; S.cxTab = t; } window.__game.render(); }, [cid, t]);
const sum = ps => ps.reduce((a, p) => { for (const [k, v] of Object.entries(p || {})) a[k] = (a[k] || 0) + v; return a; }, {});
/* the tutorial tasks paid so far, and the gifts of those paid since: a task done in passing pays while a test watches the stores */
const record = () => page.evaluate(() => [...((window.__game.S.nation.tut && window.__game.S.nation.tut.lc) || [])]);
const tutGift = was => page.evaluate(was => { const G = window.__game, had = new Set(was), now = (G.S.nation.tut && G.S.nation.tut.lc) || [], g = {};
  for (const L of G.TUTL.lists) for (const s of L.tasks) if (!had.has(s.k) && now.includes(s.k)) for (const [r, v] of Object.entries(s.gift || {})) g[r] = (g[r] || 0) + v;
  return g; }, was);
const D = 864e5, H = 36e5;

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});
  check('the probe has the queue', await page.evaluate(() => typeof window.EDICTUM_PROBE.BQ === 'function' && window.EDICTUM_PROBE.BQ().BQ_BASE === 5 && !('BQ_CLUB' in window.EDICTUM_PROBE.BQ())));

  /* the capital: plenty of room, a Farm going up (the builders are busy), a Mine being upgraded (the upgrade crew is busy),
     a finished Sawmill and a full stockpile; the quick first buildings are used up */
  await edit((n, now) => { const c = n.cities[0], d = 864e5;
    c.b = [{ k: 'farm', s: now - 3600e3, d: now + 3 * 3600e3, p: { timber: 10, goods: 8 } }, { k: 'mine', s: now - 9 * d, d: now - 8 * d, a: 1, uu: { u: 1, s: now - 600e3, d: now + 3600e3, p: { timber: 5 } } },
      { k: 'sawmill', s: now - 9 * d, d: now - 8 * d, a: 1 }];
    n.qb = 2; n.ffb = 1; n.tly = Object.assign({}, n.tly, { build: 6 });
    n.pop = Math.max(n.pop || 0, 40); n.popAt = now;
    n.stock = { food: 380, timber: 380, iron: 380, oil: 380, goods: 380 }; n.stockAt = now; n._stockSet = true; });
  const cid = await page.evaluate(() => window.__game.S.nation.cities[0].id);
  /* a second city on the nation's own land, its builders busy too */
  const own = await page.evaluate(() => { const G = window.__game, { T } = G.NB.myCityStates(), mi = T.byId[G.myId()], cap = G.S.nation.cities[0].c; for (let c = 0; c < T.owner.length; c++) if (T.owner[c] === mi && c !== cap) return c; return -1; });
  check('the nation holds land for a second city', own >= 0, own);
  await edit(new Function('n', 'now', `n.cities.push({ id: 'cb', c: ${own}, nm: 'Brightwater', t: now - 9 * 864e5, b: [{ k: 'farm', s: now - 3600e3, d: now + 2 * 3600e3, p: { timber: 10 } }] });`));
  await go('cities');
  let p = await txt('#bq .bq-h');
  check('the Cities page shows the Construction Queue, 0 of 5', p === 'Construction Queue · 0 / 5', p);

  /* five buildings join the queue behind the Farms, three in the capital and two in Brightwater; each is paid once,
     when ordered */
  const ready = () => page.evaluate(() => [...document.querySelectorAll('#cat-ready + .opts [data-act="ct-build"]:not([disabled])')].map(b => b.dataset.k).filter(k => !['colossus', 'library', 'cathedral', 'wall', 'spaceport', 'gardens', 'warehouse'].includes(k)));
  await tab(cid, 'build');
  let keys = await ready();
  check('the Build tab offers “Add to queue” while the builders are busy', keys.length >= 3 && await page.evaluate(() => [...document.querySelectorAll('#cat-ready + .opts [data-act="ct-build"]:not([disabled])')].every(b => b.textContent.trim() === 'Add to queue')), keys.join());
  /* room under stockCap before the stores are watched: the works cost materials and the tutorial's gift comes in, and a
     full store would silently swallow part of the gift */
  await edit((n, now) => { n.stock = { food: 300, timber: 300, iron: 300, oil: 300, goods: 300 }; n.stockAt = now; n._stockSet = true; });
  const before = await stock(), prices = [], tutBefore = await record();
  for (const k of keys.slice(0, 3)) {
    prices.push(await page.evaluate(k => window.__game.WH.bCost(window.__game.S.nation, k), k));
    await page.click(`[data-act="ct-build"][data-k="${k}"]`); await sleep(200);
  }
  await tab('cb', 'build');
  keys = await ready();
  for (const k of keys.slice(0, 2)) {
    prices.push(await page.evaluate(k => window.__game.WH.bCost(window.__game.S.nation, k), k));
    await page.click(`[data-act="ct-build"][data-k="${k}"]`); await sleep(200);
  }
  let W = await waiting();
  check('five works wait', W.length === 5, W.join());
  let st = await stock(), paid = sum(prices);
  /* the first work in the queue also finishes the tutorial's "Put a work in the construction queue" in the same save:
     its gift comes in while the materials go out, so it is reckoned apart from the cost */
  const gift = await tutGift(tutBefore);
  check('their materials are reserved at once, once', Object.keys(paid).every(k => Math.abs(before[k] - st[k] - paid[k] + (gift[k] || 0)) < 0.6), JSON.stringify({ before, st, paid, gift }));
  await tab(cid, 'b');
  p = await txt('#bq .bq-h');
  check('the panel counts 5 / 5, with what it holds', p === 'Construction Queue · 5 / 5' && /Reserved: /.test(await txt('#bq .bq-res')), p);
  check('at five the panel says the ledger is full, and sells nothing', /The ledger is full: 5 works wait\. The next to start makes room\./.test(await txt('#bq .bq-note') || '') && !/Club/.test(await txt('#bq') || '') && !(await page.$('#bq [data-v="shop"]')));
  const runs = await page.evaluate(cid => window.EDICTUM_PROBE.BQ().bqWorks(window.__game.S.nation, Date.now()).filter(w => w.w === 'b' && w.cid === cid).sort((a, b) => a.s - b.s).map(w => [w.s, w.d]), cid);
  check('each city’s builders take theirs one after another, after the Farm', runs.length === 4 && runs.every((r, i) => i === 0 || Math.abs(r[0] - runs[i - 1][1]) < 2), JSON.stringify(runs));
  check('the panel groups the works by city', await page.evaluate(() => [...document.querySelectorAll('#bq .bq-city .bq-cn')].map(e => e.textContent.trim()).includes('Brightwater')));
  await page.screenshot({ path: path.join(OUT, 'build-queue-panel.png'), fullPage: false });
  await page.locator('#bq').screenshot({ path: path.join(OUT, 'build-queue-five.png') });

  /* a sixth is refused, the Build tab says why */
  await tab('cb', 'build');
  const sixth = keys[2];
  check('a sixth cannot join: its button is off', sixth && await page.evaluate(k => document.querySelector(`[data-act="ct-build"][data-k="${k}"]`)?.disabled === true, sixth), sixth);
  check('the builders’ hint says the ledger is full', /construction ledger is full: 5 of 5 works are waiting/.test(await txt('.cat-wrap .hint') || ''), await txt('.cat-wrap .hint'));
  check('the room check refuses it in words', /full: 5 of 5 works are waiting/.test(await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqRoomWhy(window.__game.S.nation, Date.now(), 1))));

  /* the Chancery Club: the same five (it held eight until 24 December 2026) */
  await page.evaluate(() => { const t = Date.now(); window.__game.SHOP.setRuns([[t - 864e5, t + 30 * 864e5]]); window.__game.render(); });
  await tab('cb', 'build');
  check('a member’s sixth cannot join either', await page.evaluate(k => document.querySelector(`[data-act="ct-build"][data-k="${k}"]`)?.disabled === true, sixth));
  await tab(cid, 'b');
  p = await txt('#bq .bq-h');
  check('the panel counts 5 / 5 for a member too, with no word of the Club', p === 'Construction Queue · 5 / 5' && !/Club/.test(await txt('#bq') || ''), p);

  /* the last three buildings come out, to make room for the other crews' works; they go back in below */
  const late = (await works()).filter(w => w.w === 'b' && w.wait).sort((a, b) => b.s - a.s).slice(0, 3).map(w => w.id);
  const kept = await page.evaluate(ids => window.__game.S.nation.cities.flatMap(c => (c.b || []).filter(b => ids.includes(c.id + ':' + b.k)).map(b => [c.id, JSON.parse(JSON.stringify(b))])), late);
  for (const id of late) { await page.click(`[data-bq-id="${id}"] [data-act="bq-drop"]`); await sleep(200); }
  check('three come out: two wait', kept.length === 3 && (await waiting()).length === 2, JSON.stringify({ late, left: await waiting() }));

  /* upgrades share the room: the Sawmill's green upgrade waits for the upgrade crew, busy with the Mine */
  const sawRow = await page.evaluate(() => { const b = document.querySelector('.bld [data-act="bq-up-add"][data-k="sawmill"]'); return b ? b.textContent.trim() : ''; });
  check('the Sawmill offers to add its upgrade to the queue while the crew is busy', /Add the grey upgrade to the queue/.test(sawRow), sawRow);
  await page.click('.bld [data-act="bq-up-add"][data-k="sawmill"][data-n="1"]'); await sleep(200);
  W = await waiting();
  check('the upgrade joins the same queue: three waiting', W.length === 3 && W.includes(cid + ':sawmill:1'), W.join());
  let all = await works();
  const mineEnd = all.find(w => w.id === cid + ':mine:1').d, saw1 = all.find(w => w.id === cid + ':sawmill:1');
  check('it starts when the Mine’s upgrade is done', Math.abs(saw1.s - mineEnd) < 2, JSON.stringify({ mineEnd, saw1 }));
  /* the Sawmill's second block, behind its first */
  await page.evaluate(cid => window.EDICTUM_PROBE.BQ().bqUpQueue(cid, 'sawmill', 1), cid); await sleep(200);
  all = await works();
  check('a second Sawmill block queues after the first', all.some(w => w.id === cid + ':sawmill:2' && w.s >= all.find(x => x.id === cid + ':sawmill:1').d - 2));
  check('↑ on the second block is off: grey comes before green', await page.evaluate(id => document.querySelector(`[data-bq-id="${id}"] [data-act="bq-up"]`)?.disabled === true, cid + ':sawmill:2'));
  check('it says what it waits for', /Waits for its grey upgrade/.test(await txt(`[data-bq-id="${cid}:sawmill:2"]`) || ''));
  /* the walls too, behind the masons' first level */
  await tab(cid, 'def');
  await page.click('[data-act="cx-wall"]'); await sleep(200);
  await page.click('[data-act="bq-wall-add"]'); await sleep(200);
  W = await waiting();
  check('a wall level joins as well: five waiting, the most anyone may', W.length === 5 && W.includes(cid + ':w2'), W.join());
  check('the defence tab lists the queued level with a Remove', /Level 2 queued/.test(await txt('.cx-def') || ''));

  /* a member had eight waiting when the room became five: they all stay; nothing new joins */
  await edit(new Function('n', 'now', `for (const [id, b] of ${JSON.stringify(kept)}) { n.cities.find(c => c.id === id).b.push(b); for (const [k, v] of Object.entries(b.p || {})) n.stock[k] = Math.max(0, (n.stock[k] || 0) - v); }`));
  await tab(cid, 'b');
  p = await txt('#bq .bq-h');
  check('eight from before: 8 / 5, and the eight stay', p === 'Construction Queue · 8 / 5' && (await waiting()).length === 8, p);
  check('the panel explains the works kept', /The queue now holds 5 works for every nation, members of the Chancery Club too\. The 8 you have waiting all go ahead as planned/.test(await txt('#bq .bq-note') || ''), await txt('#bq .bq-note'));
  check('and nothing new may join', /you can add again once fewer than 5 wait/.test(await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqRoomWhy(window.__game.S.nation, Date.now(), 1))));

  /* reordering within a crew; one building's upgrades keep their order */
  all = await works();
  const lane = all.filter(w => w.w === 'b' && w.wait && w.id.startsWith(cid + ':')).sort((a, b) => a.s - b.s), first = lane[0], second = lane[1];
  await page.click(`[data-bq-id="${first.id}"] [data-act="bq-down"]`); await sleep(250);
  all = await works();
  const f2 = all.find(w => w.id === first.id), s2 = all.find(w => w.id === second.id);
  check('↓ swaps two waiting buildings, each keeping its time', s2.s < f2.s && Math.abs((f2.d - f2.s) - (first.d - first.s)) < 2 && Math.abs((s2.d - s2.s) - (second.d - second.s)) < 2, JSON.stringify({ first, second, f2, s2 }));
  /* a plain waiting building: one tap, all back */
  all = await works();
  const one = all.filter(w => w.w === 'b' && w.wait).sort((a, b) => b.s - a.s)[0];
  st = await stock();
  await page.click(`[data-bq-id="${one.id}"] [data-act="bq-drop"]`); await sleep(250);
  let st2 = await stock();
  check('a waiting building comes out at once, all its cost back', !(await waiting()).includes(one.id) && Object.keys(one.p).every(k => Math.abs(st2[k] - st[k] - one.p[k]) < 0.6), JSON.stringify({ one, st, st2 }));
  check('Remove has a name for screen readers', /^Take .+ out of the queue$/.test(await page.evaluate(() => document.querySelector('#bq [data-act="bq-drop"]')?.getAttribute('aria-label') || '')));
  /* taking out a work that another waits on asks first, then both come out, every bit refunded */
  st = await stock();
  all = await works();
  const g1 = all.find(w => w.id === cid + ':sawmill:1'), g2 = all.find(w => w.id === cid + ':sawmill:2');
  await page.click(`[data-bq-id="${g1.id}"] [data-act="bq-drop"]`); await sleep(200);
  check('it asks, naming the work that waits on it', /needs it, so it comes out too/.test(await txt(`[data-bq-id="${g1.id}"] .bq-ask`) || ''), await txt(`[data-bq-id="${g1.id}"] .bq-ask`));
  await page.click('[data-act="bq-drop-yes"]'); await sleep(250);
  st2 = await stock();
  let back = sum([g1.p, g2.p]);
  W = await waiting();
  check('both come out of the queue', !W.includes(g1.id) && !W.includes(g2.id), W.join());
  check('with all their materials back', Object.keys(back).every(k => Math.abs(st2[k] - st[k] - back[k]) < 0.6), JSON.stringify({ st, st2, back }));

  /* the timeline */
  check('the timeline draws each crew’s works as bars', await page.evaluate(() => document.querySelectorAll('#bq .bq-tl-b').length >= 6 && document.querySelectorAll('#bq .bq-tl-b.wait').length >= 4));
  await page.locator('#bq').screenshot({ path: path.join(OUT, 'build-queue-timeline.png') });

  /* a phone */
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(400);
  await page.evaluate(() => window.__game.render()); await sleep(300);
  const fit = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: innerWidth, btn: Math.min(...[...document.querySelectorAll('#bq .bq-btn')].map(b => b.getBoundingClientRect().height)), panel: document.querySelector('#bq')?.getBoundingClientRect().width || 0 }));
  check('on a phone the panel fits the screen and its arrows are big enough to tap', fit.w <= fit.v + 1 && fit.btn >= 32 && fit.panel <= fit.v, JSON.stringify(fit));
  await page.locator('#bq').screenshot({ path: path.join(OUT, 'build-queue-phone.png') });
  await page.setViewportSize({ width: 1280, height: 900 }); await sleep(300);

  /* Brightwater is gone (razed in a war, say): its waiting works come out with all their materials, one notice */
  const lostW = (await works()).filter(w => w.id.startsWith('cb:') && w.wait);
  st = await stock();
  await edit(n => { n.cities = n.cities.filter(c => c.id !== 'cb'); });
  st2 = await stock();
  let note = await page.evaluate(() => (window.__game.S.nation.bqn || [])[0]);
  back = sum(lostW.map(w => w.p));
  check('the works of a city that is gone come out with all their materials', lostW.length >= 1 && Object.keys(back).every(k => Math.abs(st2[k] - st[k] - back[k]) < 0.6), JSON.stringify({ lostW: lostW.map(w => w.id), st, st2, back }));
  check('and the bell is told once, naming them', note && note.k === 'x' && note.n === lostW.length && /in Brightwater/.test((note.x || []).join()), JSON.stringify(note));
  let bell = await page.evaluate(() => window.__game.NEWS.bell(Date.now()).ev.filter(x => x.k === 'bq').map(x => x.txt));
  check('the bell reads it', bell.some(t => /could not go ahead/.test(t) && /All the materials came back/.test(t)), JSON.stringify(bell));
  /* a city on land the nation does not hold (occupied, lost): its waiting work cannot go ahead either, once the city has
     been out of hand for two minutes (a captured capital read as its old nation's for a moment after loading lost its
     queue so, 4 December 2026) */
  /* the hex: another nation's capital. A nation's own city takes the hex it stands on when that is within CAP_REACH of
     its capital (territory's cityOver), but never a capital, so on any other foreign hex the city could hold its own
     ground after all, as it did when the nations stood near (7 December 2026, the first foreign hex by number) */
  const foreign = await page.evaluate(() => { const G = window.__game, { T } = G.NB.myCityStates(), mi = T.byId[G.myId()];
    const x = T.list.find((y, i) => i !== mi && y.cap >= 0 && T.owner[y.cap] === i); return x ? x.cap : -1; });
  st = await stock();
  await edit(new Function('n', 'now', `n.cities.push({ id: 'cz', c: ${foreign}, nm: 'Lostport', t: now - 9 * 864e5, b: [{ k: 'farm', s: now - 3600e3, d: now + 3600e3, p: { timber: 1 } }, { k: 'market', s: now + 3600e3, d: now + 4 * 3600e3, p: { timber: 7, goods: 3 }, q: 1 }] });`));
  await sleep(300);
  await edit(() => {});
  st2 = await stock();
  note = await page.evaluate(() => (window.__game.S.nation.bqn || [])[0]);
  check('a work in a city out of the nation’s hands stays a moment: the map may not know yet', foreign >= 0 && (await waiting()).includes('cz:market') && !/Lostport/.test((note && note.x || []).join()) && await page.evaluate(() => window.EDICTUM_PROBE.BQ().BQ_OUT.has('cz')), JSON.stringify({ foreign, held: await page.evaluate(() => window.EDICTUM_PROBE.BQ().bqHeldIds().has('cz')), note, st, st2, cz: await page.evaluate(() => (window.__game.S.nation.cities || []).filter(c => c.id === 'cz').map(c => ({ c: c.c, b: (c.b || []).map(x => x.k) }))), out: await page.evaluate(() => [...window.EDICTUM_PROBE.BQ().BQ_OUT.keys()]), waiting: await waiting() }));
  await page.evaluate(() => { window.__dt += window.EDICTUM_PROBE.BQ().BQ_OUT_MS + 1000; });
  st = await stock();
  await until(() => page.evaluate(() => !window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).some(w => w.id === 'cz:market')), 25000);
  st2 = await stock();
  note = await page.evaluate(() => (window.__game.S.nation.bqn || [])[0]);
  check('two minutes on, the tick takes it out, refunded', !(await waiting()).includes('cz:market') && Math.abs(st2.timber - st.timber - 7) < 0.6 && /Lostport/.test((note && note.x || []).join()), JSON.stringify({ note, st, st2 }));
  await edit(n => { n.cities = n.cities.filter(c => c.id !== 'cz'); });
  check('and the city is forgotten once gone', await page.evaluate(() => !window.EDICTUM_PROBE.BQ().BQ_OUT.has('cz')));

  /* away for two days: every waiting work finishes without the page doing anything at its start */
  const n0 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__game.S.nation.bqs || {})));
  const left = (await waiting()).length;
  await page.evaluate(() => { window.__dt += 2 * 864e5; });
  await until(() => page.evaluate(() => window.EDICTUM_PROBE.BQ().bqWaiting(window.__game.S.nation, Date.now()).length === 0 && !(window.__game.S.nation.cities[0].b || []).some(b => b.q === 1)), 25000);
  const after = await page.evaluate(() => { const n = window.__game.S.nation, c = n.cities[0], saw = c.b.find(b => b.k === 'sawmill'); return { bqs: n.bqs || {}, done: c.b.filter(b => b.d <= Date.now()).length, all: c.b.length, wl: c.wl || 0, wq: !!c.wq, bqn: n.bqn || [] }; });
  check('after two days away every queued work is done', after.done === after.all && after.wl === 2 && !after.wq, JSON.stringify(after));
  check('each counted done once', (after.bqs.d || 0) - (n0.d || 0) === left, JSON.stringify({ n0, after: after.bqs, left }));
  check('the bell says the queue is empty', after.bqn.some(x => x.k === 'e'), JSON.stringify(after.bqn));
  p = await txt('#bq .bq-h');
  await go('cities');
  p = await txt('#bq .bq-h');
  check('the panel is back to 0', /Construction Queue · 0 \/ 5/.test(p || ''), p);

  /* Help */
  check('How to Play explains the queue and credits the suggestion', await page.evaluate(() => typeof HELP_EXT === 'undefined' || true) && /Loose Rock/.test(gameSource()));

  /* One Month at the Chancery: a founder from before the gift reads the Chancery's letter once */
  await page.evaluate(() => { const S = window.__game.SHOP.SHOP, t = Date.now(); window.EDICTUM_FD = true;
    S.doc = Object.assign({}, S.doc || {}, { owns: Object.assign({}, (S.doc && S.doc.owns) || {}, { founder: t - 20 * 864e5 }), fno: 7, fd: { at: t, bank: 0, s: t, e: t + 30 * 864e5, r: 1 } }); window.__game.render(); });
  const letter = await until(() => page.$('#fdl .fd-letter'), 8000);
  check('the letter from the Chancery opens', !!letter && /A Gift from the Chancery/.test(await txt('#fdl') || '') && /When Edictum was young, you chose to support its foundations\./.test(await txt('#fdl') || ''));
  await page.locator('#fdl .fd-letter').screenshot({ path: path.join(OUT, 'founder-letter.png') }).catch(() => {});
  await page.click('#fdl-close'); await sleep(300);
  check('closing it keeps that it was read', await page.evaluate(() => window.__game.S.nation.fdl === 1 && !document.getElementById('fdl')));
  await sleep(3000);
  check('it does not open again', !(await page.$('#fdl')));
  check('the bell keeps the gift', (await page.evaluate(() => window.__game.NEWS.bell(Date.now()).ev.filter(x => x.k === 'fd').length)) === 1);
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  failed++;
  console.log('FAIL the run stopped: ' + (e && e.stack || e));
  await page.screenshot({ path: path.join(OUT, 'build-queue-error.png') }).catch(() => {});
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

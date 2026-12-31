// The Games, round five, in the page (game/parts/js/2027-01-05-games-together.js and 2027-01-05-games-settled.js): two
// allies agree to bid together and host together, each from its own side; the Underdog medal is shown in the week, at the
// ceremony, with last week's results and in the cabinet; personal bests are noted, told and kept; a week the server still
// has to settle shows a line in place of its results, and shows them once they come in. Then all of it on a phone, dark.
//   python3 build.py
//   node test/games-round5.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), with the clock set from the week before
// GAMES_V5 on. The other players are put in the region by hand, as test/air-skies-page.mjs does. G5_SHOTS: a folder for
// pictures.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gameSource } from '../game/source.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const V5 = +gameSource().match(/const GAMES_V5=(\d+)/)[1], WEEK = 7 * 864e5, EPOCH = Date.UTC(2026, 0, 5);
const start = e => EPOCH + e * WEEK, at = e => start(e) + 2 * 864e5 + 3 * 3600e3;
const SHOTS = process.env.G5_SHOTS || '';

let failed = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const { chromium } = await import('playwright');
const browser = await chromium.launch(), errs = [];
/* a small nation with good figures and full stores, two player allies (Annwick larger, Bexley smaller) and one other player */
const setup = async (label, vp, t) => {
  const page = await (await browser.newContext(vp)).newPage();
  page.on('pageerror', e => errs.push(label + ': ' + e.message));
  await page.clock.setFixedTime(t);
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { if (g && g.S) window.__game = g; }; });
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });
  await page.goto(BASE);
  await page.fill('#d-name', 'Smallholm'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.EDICTUM_PROBE.G5 && window.EDICTUM_PROBE.GS);
  await page.evaluate(() => {
    const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation), now = Date.now(), me = M.myId();
    for (const k of ['health', 'happy', 'edu', 'sci', 'culture', 'tour', 'wealth', 'econ', 'env', 'safety']) n.s[k] = 85; n.s.corrupt = 5; n.s.crime = 5;
    delete n.onb; n.pop = 60; n.popAt = now;
    const cap = M.stockCap(n); n.stock = { food: cap, timber: cap, iron: cap, oil: cap, goods: cap }; n.stockAt = now; n._stockSet = true;
    n.alli = { name: 'The Round Table', t: now - 864e5, inv: [{ id: 'u-ann', t: now - 8e7 }, { id: 'u-bex', t: now - 8e7 }] };
    M.commit(n);
    window.__other = (id, name, v, pop, more) => { const o = M.clone(n); delete o.alli; o.name = name; o.capital = name + ' City'; o.pop = pop; for (const k of Object.keys(o.s)) o.s[k] = v; o.claims = []; o.cities = []; o.games = { en: [], bids: [], ref: [], cl: [], hc: [], med: { g: 0, s: 0, b: 0 } }; Object.assign(o, more); G.S.world = { ...G.S.world, [id]: o }; G.S.worldAll = G.S.world; return o; };
    G.S.mode = 'world'; G.S.ownIn = true; G.S.world = {};
    window.__other('u-ann', 'Annwick', 60, 900, { allyOf: me }); window.__other('u-bex', 'Bexley', 40, 80, { allyOf: me }); window.__other('u-cor', 'Corvane', 50, 700);
    G.S.view = 'games'; G.render();
  });
  return page;
};
const run = (page, f, a) => page.evaluate(f, a);
const txt = (page, sel) => run(page, s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
/* a picture; the page may draw itself again meanwhile, so it is tried a few times */
const shot = async (page, sel, name) => { if (!SHOTS) return; for (let i = 0; i < 4; i++) try { const el = page.locator(sel).first(); if (!(await el.count())) return; await el.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 4000 }); return; } catch { await page.waitForTimeout(200); } };
/* the clock to week e; every player's team is entered in it, as each page enters its own. What is over is claimed as a
   save claims it: a save here would first wait for the region from the server (gamesSure, test/save-losses.test.mjs) */
const toWeek = (page, e, t) => page.clock.setFixedTime(t || at(e)).then(() => run(page, e => {
  const G = window.__game, M = G.GM2(), W = { ...G.S.world };
  for (const id of Object.keys(W)) { const o = M.clone(W[id]), v = o.s.health; o.updatedAt = Date.now(); if (!o.games.en.some(q => q.e === e)) o.games.en.push({ e, t: Date.now(), f: '', sc: Object.fromEntries(Object.keys(M.GAME_EVENTS).map(k => [k, v])), es: 0 }); W[id] = o; }
  G.S.world = W; G.S.worldAll = W; const n = M.clone(G.S.nation); window.EDICTUM_PROBE.G5.claimGames(n, Date.now()); M.commit(n); G.S.view = 'games'; G.render();
}, e));
/* an ally's own bid for week e, naming co or nobody */
const allyBid = (page, id, e, s, co) => run(page, ([id, e, s, co]) => { const G = window.__game, M = G.GM2(), o = M.clone(G.S.world[id]); o.games.bids = [{ e, t: Date.now(), s, ...(co ? { co: M.myId(), ct: Date.now() } : {}) }]; o.updatedAt = Date.now(); G.S.world = { ...G.S.world, [id]: o }; G.S.worldAll = G.S.world; G.render(); }, [id, e, s, co]);
const mine = page => run(page, () => window.__game.S.nation.games.bids.at(-1) || null);

/* ── desktop ── */
{
  const page = await setup('desktop', { viewport: { width: 1280, height: 900 } }, at(V5 - 1));
  await toWeek(page, V5 - 1);
  ok(!(await page.$('#g5-ud')) && !(await page.$('#g5-bests')), 'the week before: no Underdog medal and no personal bests yet');
  ok(/Two allies can also bid together/.test(await txt(page, '#main')), 'but the bids are for the first week of the new rules, and the page says two allies can bid together');
  ok(!(await page.$('#g5-co')), 'without a bid there is nobody to ask');
  /* this nation asks, Annwick agrees */
  await page.click('#main [data-act="g-bid"]');
  let s = await txt(page, '#g5-co');
  ok(/Host together with an ally/.test(s) && /Annwick/.test(s) && /Bexley/.test(s) && !/Corvane/.test(s), 'with a bid it can ask its allies, and only them: ' + s.slice(0, 150));
  await page.selectOption('#g5-co-t', 'u-ann'); await page.click('[data-act="g5-co-ask"]');
  s = await txt(page, '#g5-co'); let b = await mine(page);
  ok(b.co === 'u-ann' && b.ct > 0 && /You asked Annwick to host with you/.test(s), 'the question is on the bid, and the page says so: ' + s.slice(0, 120));
  await allyBid(page, 'u-ann', V5, 100, true);
  s = await txt(page, '#g5-co'); const L = await txt(page, '#main .bids');
  ok(/You and Annwick bid together with strength/.test(s) && s.includes(String(100 + b.s)) && /4 home points/.test(s), 'Annwick agrees: one bid with both strengths, and 4 home points each: ' + s.slice(0, 210));
  ok(L.includes('Smallholm and Annwick') && L.includes('Bid strength ' + (100 + b.s)) && (await page.$$('#main .bids li')).length === 1, 'the list of bids shows them as one: ' + L);
  await shot(page, '#g5-co', 'joint-bid');
  await page.click('[data-act="g5-co-end"]');
  ok(!(await mine(page)).co && /Annwick asks you to host/.test(await txt(page, '#g5-co')), 'it can end the joint bid, and Annwick’s question then stands');
  /* and from the other side: joining an ally's bid places this nation's own */
  await page.click('[data-act="g5-co-yes"]');
  ok((await mine(page)).co === 'u-ann', 'agreeing names Annwick back');
  /* the bell: Annwick's answer came after this nation's question, then Bexley asks too */
  await allyBid(page, 'u-bex', V5, 90, true);
  const bell = await run(page, () => { const G = window.__game; G.S.notifOpen = true; G.render(); const s = document.querySelector('#app').textContent; G.S.notifOpen = false; G.render(); return s; });
  ok(/Bexley asks you to host/.test(bell), 'the bell tells of an ally that asks');

  /* the first week: both host, half the stake is back, the Underdog medal has a leader */
  const low = await run(page, () => { const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation); for (const r of Object.keys(n.stock)) n.stock[r] = 0; n.stockAt = Date.now() + 3 * 864e5; M.commit(n); return n.stock.goods; });
  await toWeek(page, V5);
  s = await txt(page, '#main');
  const H = await run(page, () => { const M = window.__game.GM2(), h = M.gamesHost(M.edOf(Date.now())); return [h.id, h.co && h.co.id]; });
  ok(H.includes('u-ann') && H.length === 2 && /Hosted by Smallholm \(you\) and Annwick in /.test(s), 'the two host the week together: ' + (s.match(/Hosted by .{0,60}/) || [''])[0]);
  const g = await run(page, () => window.__game.S.nation.games);
  const back = await run(page, () => window.__game.S.nation.stock);
  ok(g.ref.includes(V5) && low === 0 && Object.values(back).some(v => v > 0) && await run(page, () => window.__game.S.nation.log.some(l => l.k === 'hostwin')), 'the bid is settled, and half the stake is back: ' + JSON.stringify(back));
  s = await txt(page, '#g5-ud');
  ok(/The Underdog medal/.test(s) && /Your nation is \d+(st|nd|rd|th) of \d+ by population/.test(s) && (await page.$$('#g5-ud .pod li')).length >= 1, 'the Underdog medal: who leads and where this team stands: ' + s.slice(0, 330));
  ok(/first bests are noted when this week’s Games end/.test(await txt(page, '#g5-bests')), 'no personal bests before the first week is over');
  await shot(page, '#g5-ud', 'underdog');

  /* the week after: nothing is told before the ceremony, then all of it */
  await toWeek(page, V5 + 1);
  const n1 = await run(page, () => window.__game.S.nation.games);
  const pb = Object.values(n1.pb || {}), fresh = pb.filter(b => b[1] === V5), nums = async () => run(page, () => [...document.querySelectorAll('#g5-bests .g5-bl .num')].map(x => x.textContent));
  ok(fresh.length && pb.some(b => b[1] === V5 - 1) && fresh.some(b => b[2] != null), 'the week’s bests are kept, with the week before it still in the record counted in: ' + JSON.stringify(n1.pb));
  let N = await nums();
  ok(N.length && fresh.every(b => !N.includes(b[0].toFixed(1))) && fresh.filter(b => b[2] != null).every(b => N.includes(b[2].toFixed(1))), 'the page shows the ones before until the ceremony is seen: ' + N.join(', '));
  await page.click('#main [data-act="g-cer"]');
  s = await txt(page, '#g-cer');
  const ud = await run(page, e => window.EDICTUM_PROBE.G5.gamesResults(e).ud.top.p.n.name, V5);
  ok(s.includes('The Underdog medal') && s.includes(ud + ':'), `the ceremony hands out the Underdog medal (${ud})`);
  ok(/New personal bests?|A new personal best/.test(s) && (await run(page, () => [...document.querySelectorAll('#g-cer .gc-day .hint')].filter(h => /^was \d/.test(h.textContent)).length)) === fresh.filter(b => b[2] != null).length, 'and tells the bests that were beaten, not the first scores');
  if (SHOTS) { await page.waitForTimeout(9000); await page.evaluate(() => { const d = document.getElementById('g-cer'); d.scrollTop = d.scrollHeight; }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, 'ceremony.png') }); }
  await page.click('[data-act="g-cer-close"]'); await run(page, () => window.__game.render());
  N = await nums();
  ok(N.length === pb.length && pb.every(b => N.includes(b[0].toFixed(1))) && (await page.$$('#main .pods .g5-udc')).length === 1, 'then the bests and last week’s medal are on the page');
  if (ud === 'Smallholm') ok(/One Underdog medal/.test(await txt(page, '#main .g5-cab')) && n1.ud === 1, 'and the medal is in the cabinet');
  else ok(!n1.ud, 'the medal is Smallholm’s only when it won it');
  await shot(page, '#g5-bests', 'bests');
  /* a better score: told, and shown at the ceremony with the one it beat */
  await run(page, () => { const G = window.__game, M = G.GM2(), n = M.clone(G.S.nation); for (const k of Object.keys(n.games.pb)) n.games.pb[k][0] = 1; for (const ev of Object.keys(M.GAME_EVENTS)) n.games.pb[ev] = n.games.pb[ev] || [1, n.games.en[0].e]; M.commit(n); });
  await toWeek(page, V5 + 2);
  await page.click('#main [data-act="g-cer"]');
  s = await txt(page, '#g-cer');
  ok(/New personal bests/.test(s) && /was 1\.0/.test(s), 'a beaten best is told at the ceremony with the score it beat');
  await page.click('[data-act="g-cer-close"]');

  /* a week the server settles: a line until it comes, then the results it settled */
  const E = V5 + 2, doc = await run(page, e => { const P = window.EDICTUM_PROBE.GS; return { o: P.open(e), r: P.results(e) }; }, E);
  await page.clock.setFixedTime(start(E + 1) + 60e3);
  await run(page, () => {
    const none = { exists: false, empty: true, size: 0, docs: [], data: () => undefined, get: () => undefined, forEach() {} };
    window.__docs = {}; const chain = p => new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : k === 'get' ? async () => { const d = window.__docs[p]; return d ? { ...none, exists: true, data: () => d } : none; } : k === 'onSnapshot' ? () => () => {} : k === 'doc' ? q => chain(q) : k === 'set' || k === 'update' || k === 'commit' ? async () => {} : () => chain(p), apply: () => chain(p) });
    const G = window.__game; G.S.db = chain(''); G.S.view = 'games'; G.render();
  });
  s = await txt(page, '#g-wait');
  ok(/The judges are adding up the scores/.test(s) && !(await page.$('#g-cer-call')) && !(await page.$('#main .pods')), 'until the server has settled last week the page says so and shows no result: ' + s);
  await shot(page, '#g-wait', 'wait');
  const kept = { ...doc, r: doc.r.replaceAll('"Corvane"', '"Corvane as it was"') };
  await run(page, ([e, d]) => { window.__docs['gamesWk/' + window.EDICTUM_PROBE.GS.state().reg + '_' + e] = d; }, [E, kept]);
  await page.clock.setFixedTime(start(E + 1) + 150e3);
  await run(page, () => { window.__game.render(); });
  const shown = await page.waitForSelector('#g-cer-call', { timeout: 8000 }).then(() => true, () => false);
  ok(shown && !(await page.$('#g-wait')), 'once it has, the page draws itself again and calls the player to the ceremony');
  ok(await run(page, e => window.EDICTUM_PROBE.G5.gamesResults(e).settled === true, E), 'and they are the ones the server settled');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'page.png'), fullPage: true });
}

/* ── phone, dark: everything fits ── */
{
  const page = await setup('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' }, at(V5 - 1));
  await run(page, () => { document.documentElement.dataset.theme = 'dark'; });
  await toWeek(page, V5 - 1); await page.click('#main [data-act="g-bid"]');
  const fits = sels => run(page, sels => ({ w: document.documentElement.scrollWidth, v: innerWidth, wide: [...document.querySelectorAll(sels)].filter(el => el.getBoundingClientRect().right > innerWidth + 1).map(el => el.className || el.id) }), sels);
  let f = await fits('#g5-co, #g5-co *');
  ok(f.w <= f.v && !f.wide.length, `on a phone the ally’s question fits (${f.w}px of ${f.v}) ${f.wide.join(' ')}`);
  await shot(page, '#g5-co', 'phone-ask');
  await page.selectOption('#g5-co-t', 'u-ann'); await page.click('[data-act="g5-co-ask"]'); await allyBid(page, 'u-ann', V5, 900, true);
  ok(/Annwick has the stronger bid, so the Games would be in Annwick City/.test(await txt(page, '#g5-co')), 'with the weaker bid it is told whose capital holds the Games');
  await shot(page, '#g5-co', 'phone-joint');
  await toWeek(page, V5); await shot(page, '#g5-ud', 'phone-underdog');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'phone-top.png') });
  await toWeek(page, V5 + 1); await page.click('#main [data-act="g-cer"]'); await page.click('[data-act="g-cer-close"]'); await run(page, () => window.__game.render());
  f = await fits('#main section, #g5-ud *, #g5-bests *, #main .pods *');
  ok(f.w <= f.v && !f.wide.length, `and so do the Underdog medal and the bests (${f.w}px of ${f.v}) ${f.wide.slice(0, 5).join(' ')}`);
  await shot(page, '#g5-bests', 'phone-bests'); await shot(page, '#main .g5-udc', 'phone-last');
}
ok(!errs.length, 'no errors in the page' + (errs.length ? ': ' + [...new Set(errs)].join(' | ') : ''));
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

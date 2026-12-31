import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Par Pari's reward at every rank-up in the browser, on the page as built, with no Firestore (a local game): every piece
// of the preseason and of Season I's and Season II's rank-ups drawn by the game's own code as the pop-up shows it, with nothing
// undefined; none of them the nation's until the ranks are handed over (pruSync), then all of them, kept, and never fewer
// after a lower rank; each piece's link landing in Customise; the nation wearing them; and the Par Pari page, with a
// stand-in for the server's answer: the road of rewards, a rank pressed, the pop-up of a rank-up and of several at once.
// Pictures in test/out (rankups-<tag>-….png). Light on a desktop, dark on a phone. The ranks from a
// match, with the server: test/par-pari-ops.test.mjs and test/par-pari-e2e.mjs.
//   python3 build.py && node test/par-pari-rankups-e2e.mjs [desk|phone] [pieces|page]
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
const pwMod = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const pw = pwMod.chromium ? pwMod : pwMod.default;
const browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));


const ONLY = process.argv.slice(2), part = k => !ONLY.some(a => a === 'pieces' || a === 'page') || ONLY.includes(k);
async function look([theme, viewport, tag]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', tag === 'desk' ? 'Flavia' : 'Vespasia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  for (let k = 0; k < 40 && !(await page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); k++) await sleep(150);
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.motto = 'Fortune favours the brave'; G.commit(n); G.S.ownIn = true; /* no server here: as once the nation's own save is read */ G.render(); location.hash = '#nation'; }); await sleep(300);
  const shot = (name, el) => (el ? page.locator(el).first() : page).screenshot({ path: path.join(OUT, `rankups-${tag}-${name}.png`) });

  /* before any rank: none is the nation's, each says how it is won */
  const shut = await page.evaluate(() => { const X = window.EDICTUM_PROBE.pru, mine = X.unlocksOf(window.__game.S.nation); return { held: X.PRU_IDS.filter(id => mine.has(id)), how: X.unlockHow('sh-wicker'), s1: X.unlockHow('te-flood'), s2: X.unlockHow('pn-zeus') }; });
  check(`${tag}: before any rank-up, none of the pieces is the nation’s`, shut.held.length === 0, shut.held);
  check(`${tag}: and each says which rank gives it, and until when`, shut.how === 'Reach Parchment III in Par Pari’s preseason (until 27 January 2027).' && shut.s1 === 'Reach Lapis II in Season I of Par Pari (28 January to 27 February 2027).' && shut.s2 === 'Reach Porphyry in Season II of Par Pari (28 February to 27 March 2027).', shut);

  /* the ranks handed over, as the page does: kept, told once, never taken back */
  const got = await page.evaluate(() => {
    const X = window.EDICTUM_PROBE.pru, G = window.__game, S = G.S, first = X.pruSync([3, 0, 0]), again = X.pruSync([3, 0, 0]), all = X.pruSync([21, 21, 21, 0]), lower = X.pruSync([1, 0, 0]), mine = X.unlocksOf(S.nation);
    return { first, again, all, lower, pprk: S.nation.pprk, held: X.PRU_IDS.filter(id => mine.has(id)).length, n: X.PRU_IDS.length };
  });
  check(`${tag}: a rank is told once, and a lower one takes nothing back`, JSON.stringify(got.first) === '[{"k":0,"a":0,"b":3}]' && !got.again.length && got.all.length === 3 && !got.lower.length && got.pprk.join() === '21,21,21,0', got);
  check(`${tag}: every piece is the nation’s`, got.held === got.n && got.n === 70, got);

  if (part('pieces')) {
  /* every piece drawn */
  const art = await page.evaluate(() => { const X = window.EDICTUM_PROBE.pru, n = window.__game.S.nation, o = {}; for (const id of X.PRU_IDS) try { o[id] = X.pruFig(id, n); } catch (e) { o[id] = 'ERR ' + e.message; } return o; });
  const bad = Object.entries(art).filter(([, v]) => typeof v !== 'string' || !v || /^ERR |undefined|NaN/.test(v)).map(([k, v]) => k + ': ' + String(v).slice(0, 120));
  check(`${tag}: all seventy pieces draw, with nothing undefined`, !bad.length, bad);

  /* each kind's link lands on the thing in Customise */
  const lost = await page.evaluate(async () => { const X = window.EDICTUM_PROBE.pru, UX = window.__game.UX, out = [];
    for (const id of X.PRU_IDS) { const T = UX.unlockTarget(id); if (!T) { out.push(id + ': no place'); continue; } UX.unlockShow(id); let ok = false; for (let i = 0; i < 12 && !ok; i++) { await new Promise(r => setTimeout(r, 60)); ok = !!document.querySelector(T.target); } if (!ok) out.push(id + ': ' + T.target); }
    return out; });
  check(`${tag}: every piece’s link lands on it in Customise`, !lost.length, lost);
  await page.evaluate(() => { for (const b of document.querySelectorAll('.cst:not([hidden]) [data-cst="close"],.cst:not([hidden]) [data-fst="close"],.cst:not([hidden]) [data-ars="close"],.cst:not([hidden]) [data-scs="close"],.cst:not([hidden]) [data-pps="close"]')) b.click(); }); await sleep(200);

  /* worn: every slot keeps its piece through a save */
  const worn = await page.evaluate(() => {
    const G = window.__game, X = window.EDICTUM_PROBE.pru, n = G.clone(G.S.nation), c = n.cz = Object.assign({}, n.cz);
    Object.assign(c, { te: 'te-flood', tb: 'tb-palisade', pn: 'pn-palus', cd: 'cd-scaffold', t: 't-recruit', p: 'p-stakes', f: 'f-torchlit', st: 's-missus', m: 'm-graffiti', a: { s: 'wicker', d: 'plain', t: ['gules', 'argent'], c: 'c-sica', ct: 'argent', m: 0, on: 1 } });
    n.flag = Object.assign({}, n.flag, { e: 'e-cornu' }); G.commit(n); G.render(); const k = X.cz(G.S.nation);
    return [k.te, k.tb, k.pn, k.cd, k.t, k.p, k.f, k.st, k.a && k.a.s, k.a && k.a.c, G.S.nation.flag.e, X.PRU_IDS.filter(id => !(G.S.nation.cz.u || []).includes(id)).length].join();
  });
  check(`${tag}: every slot keeps its piece, and the record lists all it holds`, worn === 'te-flood,tb-palisade,pn-palus,cd-scaffold,t-recruit,p-stakes,f-torchlit,s-missus,wicker,c-sica,e-cornu,0', worn);
  const lapis = await page.evaluate(() => {
    const G = window.__game, X = window.EDICTUM_PROBE.pru, was = G.S.nation, n = G.clone(was); Object.assign(n.cz, { te: 'te-bathfloor', p: 'p-dolphins', st: 's-verdict', t: 't-unbeaten' }); n.cz.a = { ...n.cz.a, c: 'c-wrestlers' }; n.flag = { ...n.flag, e: 'e-wrestlers' };
    n.pp = { ...(n.pp || {}), c: { ...(n.pp && n.pp.c || {}), tex: 'px-bathtiles', orn: 'po-moons' }, g: { ...(n.pp && n.pp.g || {}), wm: 'pw-gamesdial' }, s: { ...(n.pp && n.pp.s || {}), ink: 'pi-lapis' } };
    G.commit(n); G.render(); const k = X.cz(G.S.nation), d = X.design(G.S.nation), cover = X.cover(G.S.nation, d), wm = X.wm('pw-gamesdial', G.S.nation, '#123'), out = [k.te, k.p, k.st, k.t, k.a.c, G.S.nation.flag.e, d.c.tex, d.c.orn, d.g.wm, d.s.ink].join();
    G.commit(G.clone(was)); G.render(); return { out, bad: /undefined|NaN/.test(cover + wm), wm: wm.length, cover: cover.length };
  });
  check(`${tag}: Lapis’ pieces are worn like the others, the passport’s too`, lapis.out === 'te-bathfloor,p-dolphins,s-verdict,t-unbeaten,c-wrestlers,e-wrestlers,px-bathtiles,po-moons,pw-gamesdial,pi-lapis' && !lapis.bad && lapis.wm > 300, lapis);
  await page.evaluate(() => { const G = window.__game; G.S.view = 'nation'; G.render(); scrollTo(0, 0); }); await sleep(700);
  check(`${tag}: the nation’s card at dawn, the unfinished Colosseum along its foot`, /data:image\/svg\+xml/.test(await page.evaluate(() => { const h = document.querySelector('.hero.cd-scaffold'); return h ? getComputedStyle(h).backgroundImage : ''; })));
  await shot('nation');
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(1500); await shot('map');
  /* and in Season II's: the chariots along the card, the statue by the capital, a flame running along the border */
  const oly = await page.evaluate(() => {
    const G = window.__game, X = window.EDICTUM_PROBE.pru, n = G.clone(G.S.nation), c = n.cz = Object.assign({}, n.cz);
    Object.assign(c, { te: 'te-groves', tb: 'tb-torch', pn: 'pn-zeus', cd: 'cd-quadriga', t: 't-olivecrown', p: 'p-runners', f: 'f-doric', st: 's-marks', m: 'm-stele', a: { s: 'boeotian', d: 'plain', t: ['gules', 'argent'], c: 'c-discus', ct: 'argent', m: 0, on: 1 } });
    n.flag = Object.assign({}, n.flag, { p: 'runwave', e: 'e-discus' }); G.commit(n); G.render(); const k = X.cz(G.S.nation);
    return [k.te, k.tb, k.pn, k.cd, k.t, k.p, k.f, k.st, k.m, k.a && k.a.s, k.a && k.a.c, G.S.nation.flag.p, G.S.nation.flag.e].join();
  });
  check(`${tag}: Season II’s pieces stay on too`, oly === 'te-groves,tb-torch,pn-zeus,cd-quadriga,t-olivecrown,p-runners,f-doric,s-marks,m-stele,boeotian,c-discus,runwave,e-discus', oly);
  await sleep(1200); const flame = () => page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x._torch), l = c && c._torch; return l ? { n: l.length, L: Math.round(l[0].L), closed: Math.hypot(l[0].pts[0][0] - l[0].pts[l[0].pts.length - 1][0], l[0].pts[0][1] - l[0].pts[l[0].pts.length - 1][1]) < .1 } : null; });
  const fl = await flame(); check(`${tag}: the torch race: the border is one line all the way round, for the flame to run along`, fl && fl.n >= 1 && fl.L > 0 && fl.closed, fl);
  await shot('map-olympia');
  await page.evaluate(() => { const G = window.__game; G.S.view = 'nation'; G.render(); scrollTo(0, 0); }); await sleep(700);
  check(`${tag}: the nation’s card in black glaze, the chariots along its foot`, /data:image\/svg\+xml/.test(await page.evaluate(() => { const h = document.querySelector('.hero.cd-quadriga'); return h ? getComputedStyle(h).backgroundImage : ''; })));
  await shot('nation-olympia');
  }
  if (part('page')) {

  /* the Par Pari page, with a stand-in for the server's answer: Vellum III, on the way to Vellum II */
  await page.evaluate(async () => {
    const G = window.__game, n = G.clone(G.S.nation); n.pprk = [5, 0, 0]; G.commit(n);
    /* a database that answers nothing: every read waits, every listener is quiet */
    const D = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : k === 'get' ? () => new Promise(() => {}) : D, apply: () => D }); G.S.db = D;
    location.hash = '#parpari'; const pp = window.EDICTUM_PROBE.parpari; for (let i = 0; i < 80 && !(pp().mods().core && pp().mods().ui); i++) await new Promise(r => setTimeout(r, 100));
    const P = pp().mods().core, now = Date.now(), PRP = pp().PRP;
    PRP.st = { now, w: P.ppWeek(now), open: true, start: P.PP.START, s1: P.PP.S1, season: 0, ends: P.PP.S1, next: now + 864e5, day: 'legion', cup: 'court', offer: [{ k: 'legion', why: 'day' }, { k: 'forum', why: 'home' }, { k: 'treasury', why: 'lot' }],
      me: { s: 588, g: 1, gn: 'Parchment I', w: 23, l: 13, d: 0, st: 2, sh: 2, hi: 588, tickets: 15, toNext: 12, pl: 1, top: 1, c1: 0, cd: {}, rr: [5, 0, 0] }, def: { f: {} }, matches: [], unseen: 0, reg: true };
    PRP.at = now; PRP.err = ''; G.render();
  });
  /* on screen first: off screen it is not drawn (content-visibility), and innerText reads what is drawn */
  await page.evaluate(() => document.querySelector('.pru-road').scrollIntoView());
  await sleep(500);
  const road = await page.evaluate(() => { const l = [...document.querySelectorAll('.pru-road .pru-r')]; return { n: l.length, got: l.filter(e => e.classList.contains('pru-got')).length, next: (l.find(e => e.classList.contains('pru-next')) || {}).innerText || '', wide: document.documentElement.scrollWidth - innerWidth,
    tiny: l.filter(e => { const c = e.querySelector('.prc-pic').firstElementChild, r = c && c.getBoundingClientRect(); return !r || r.width < 12 || r.height < 12; }).map(e => e.innerText) }; });
  check(`${tag}: the road: twenty-one ranks, five won, the next one with its Seals, every picture drawn`, road.n === 21 && road.got === 5 && /Vellum III[^]*12 Seals to go/.test(road.next) && !road.tiny.length, road);
  check(`${tag}: nothing wider than the screen`, road.wide <= 0, road.wide);
  await shot('road', '.pru-road');
  /* the seven crates stand on one line beside a menu or without one, three to a line on a phone; the groups level, none over its neighbour or cut off */
  for (const w of tag === 'desk' ? [viewport.width, 1024, 660] : [viewport.width]) {
    await page.setViewportSize({ width: w, height: viewport.height }); await page.evaluate(() => document.querySelector('.prc-crates').scrollIntoView()); await sleep(400);
    const row = await page.evaluate(() => {
      const box = e => e.getBoundingClientRect(), sec = box(document.querySelector('.prc-crates')), lines = {};
      for (const li of document.querySelectorAll('.prc-row .prc-cr')) (lines[Math.round(box(li.querySelector('.prc-box')).top)] ||= []).push(['.prc-svg', '.prc-cn', '.prp-badge', '.hint'].map(q => { const r = document.createRange(); r.selectNode(li.querySelector(q)); if (q === '.prc-cn') r.selectNodeContents(li.querySelector(q)); return box(r); }));
      const L = Object.values(lines); return { n: L.map(l => l.length).join('+'), level: L.every(l => new Set(l.map(c => Math.round(c[2].top))).size === 1),
        clash: L.flatMap(l => l.flatMap((c, i) => c.filter((b, k) => b.left < sec.left || b.right > sec.right || (i && b.left < l[i - 1][k].right)))).length };
    });
    check(`${tag}: the seven crates ${tag === 'desk' ? 'on one line' : 'three to a line'} at ${w}`, row.n === (tag === 'desk' ? '7' : '3+3+1') && row.level && !row.clash, row);
    await shot(`crates-${w}`, '.prc-crates');
  }
  await page.setViewportSize(viewport);
  /* the rank reached: the pop-up */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 612, hi: 612, g: 2, gn: 'Vellum III', top: 2, w: 24, st: 3, tickets: 14, toNext: 88, rr: [6, 0, 0] }); R.rk = X.pru.pruSync([6, 0, 0]); G.render(); }); await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(1400);
  const pop = await page.evaluate(() => { const d = document.querySelector('#prc-dlg .prc-dlg'), r = d.getBoundingClientRect(); return { t: d.innerText, focus: d.contains(document.activeElement), fits: r.left >= 0 && r.right <= innerWidth, li: d.querySelectorAll('.prc-got li').length }; });
  check(`${tag}: the pop-up of a rank-up, with both its pieces and the next reward`, /Rank up: Vellum III/i.test(pop.t) && /yours for good/.test(pop.t) && /Next: Vellum II/.test(pop.t) && pop.li === 2 && pop.focus && pop.fits, pop);
  await shot('popup');
  await page.keyboard.press('Escape'); check(`${tag}: Escape puts it away`, !(await page.$('#prc-dlg')));
  /* Porphyry at once, from far below: every rank between, in one pop-up */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE; X.parpari().PRP.rk = X.pru.pruSync([21, 0, 0, 0]); G.render(); }); await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(2600);
  check(`${tag}: fifteen ranks at once share one`, (await page.$$('#prc-dlg .prc-got li')).length === 17, (await page.$$('#prc-dlg .prc-got li')).length);
  await page.evaluate(() => { const d = document.querySelector('#prc-dlg'); d.scrollTop = 0; }); await shot('popup-many', '#prc-dlg .prc-dlg'); await page.keyboard.press('Escape');
  /* Lapis (24 December 2026): told and shown like the other groups */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP, n = G.clone(G.S.nation); n.pprk = [14, 0, 0, 0]; G.commit(n); Object.assign(R.st.me, { s: 1512, hi: 1512, g: 5, gn: 'Lapis III', top: 5, toNext: 88, rr: [15, 0, 0, 0] }); R.rk = X.pru.pruSync([15, 0, 0, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(1400);
  const lap = await page.innerText('#prc-dlg');
  check(`${tag}: Lapis III reached: its medal and the dolphins`, /Rank up: Lapis III/i.test(lap) && /Dolphins/.test(lap) && /yours for good/.test(lap) && /Next: Lapis II, 88 Seals to go, for Bath-House Tiles\./.test(lap) && !!(await page.$('#prc-dlg .crm-half')) && (await page.$$('#prc-dlg .prc-got li')).length === 2, lap); // the Club's half beside it
  await shot('popup-lapis'); await page.keyboard.press('Escape'); await sleep(200);
  const lr = await page.evaluate(() => { const p = document.querySelector('.pru-road .pru-g-lapis'); return { n: p.querySelectorAll('.pru-r').length, t: p.innerText, badge: getComputedStyle(document.querySelector('.prp-me .prp-g-lapis')).color, wide: document.documentElement.scrollWidth - innerWidth,
    tiny: [...p.querySelectorAll('.pru-r .prc-pic')].filter(e => { const c = e.firstElementChild, r = c && c.getBoundingClientRect(); return !r || r.width < 12 || r.height < 12; }).length }; });
  check(`${tag}: on the road: its three ranks with their pictures, the first won`, lr.n === 3 && /✓ yours/.test(lr.t) && /Bath-House Floor/.test(lr.t) && lr.badge === 'rgb(255, 255, 255)' && lr.wide <= 0 && !lr.tiny, lr);
  await shot('road-lapis', '.pru-road');
  /* Season I's road, and one of its ranks pressed */
  await page.click('.pru-tabs [data-k="1"]'); await sleep(300); await shot('road-s1', '.pru-road');
  await page.click('[data-prp="rung"][data-k="1"][data-r="20"]'); await page.waitForSelector('#prc-dlg');
  check(`${tag}: a rank of Season I pressed says how to win it`, /Reach Gold I in Season I to win this/.test(await page.innerText('#prc-dlg')), await page.innerText('#prc-dlg'));
  await sleep(300); await shot('locked'); await page.click('#prc-dlg [data-prp="crate-x"]');
  check(`${tag}: closed, and back on the rank pressed`, await page.evaluate(() => !document.getElementById('prc-dlg') && document.activeElement && document.activeElement.dataset.r === '20'));
  /* Season II, two months on: its road, a crate that opens in the rank-up's own pop-up, and the Olive Crown */
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; R.st.season = 2; R.rs = null; Object.assign(R.st.me, { s: 305, hi: 305, g: 1, gn: 'Parchment III', top: 7, rr: [21, 0, 3, 0] }); const n = G.clone(G.S.nation); n.pprk = [21, 0, 2, 0]; G.commit(n); R.rk = X.pru.pruSync([21, 0, 3, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(2600);
  const box = await page.evaluate(() => { const d = document.querySelector('#prc-dlg .prc-dlg'); return { t: d.innerText, li: d.querySelectorAll('.prc-got li').length, svg: !!d.querySelector('.pro-box .prc-svg'), wide: d.scrollWidth - d.clientWidth }; });
  check(`${tag}: Season II: the crate opens in the rank-up’s pop-up`, /The Road to Olympia/i.test(box.t) && /the crate opens: 3 rewards/.test(box.t) && box.li === 3 && box.svg && box.wide <= 0, box);
  await shot('crate-olympia'); await page.keyboard.press('Escape'); await sleep(200);
  const r2 = await page.evaluate(() => { const l = [...document.querySelectorAll('.pru-road .pru-r')]; return { n: l.length, got: l.filter(e => e.classList.contains('pru-got')).length, wide: document.documentElement.scrollWidth - innerWidth, tiny: l.filter(e => { const c = e.querySelector('.prc-pic').firstElementChild, r = c && c.getBoundingClientRect(); return !r || r.width < 12 || r.height < 12; }).map(e => e.innerText) }; });
  check(`${tag}: its road: twenty-one ranks, three won, every picture drawn, nothing too wide`, r2.n === 21 && r2.got === 3 && !r2.tiny.length && r2.wide <= 0, r2);
  await shot('road-s2', '.pru-road');
  await page.evaluate(() => { const G = window.__game, X = window.EDICTUM_PROBE, R = X.parpari().PRP; Object.assign(R.st.me, { s: 2110, hi: 2110, g: 7, gn: 'Porphyry', rr: [21, 0, 21, 0] }); const n = G.clone(G.S.nation); n.pprk = [21, 0, 20, 0]; G.commit(n); R.rk = X.pru.pruSync([21, 0, 21, 0]); G.render(); });
  await page.waitForSelector('#prc-dlg', { timeout: 5000 }); await sleep(2900);
  const top = await page.innerText('#prc-dlg'); check(`${tag}: Porphyry in Season II: the statue, the epithet, the cards, the wreath and the secret`, ['the Golden Statue', 'of the Olive Crown', 'The Olive Crown’s cards', 'An olive wreath', 'Crowned at Olympia'].every(w => top.includes(w)), top);
  await page.evaluate(() => { document.querySelector('#prc-dlg').scrollTop = 0; }); await shot('crown-olympia', '#prc-dlg .prc-dlg'); await page.keyboard.press('Escape');
  /* the Card Studio, where the five new pieces are open now */
  await page.click('[data-prp="studio"]'); await sleep(500);
  const cs = await page.evaluate(() => ['b.vase', 'b.temple', 'e.olive', 'f.olive', 's.olive'].filter(x => { const [k, v] = x.split('.'), e = document.querySelector(`.prp-opt[data-k="${k}"][data-v="${v}"]`); return !e || e.classList.contains('lock') || !e.querySelector('svg,.prp-orn'); }));
  check(`${tag}: the five new pieces are open in the Card Studio`, !cs.length, cs);
  for (const x of ['b.temple', 't.porphyry', 'e.olive', 'f.olive', 's.olive']) { const [k, v] = x.split('.'); await page.click(`.prp-opt[data-k="${k}"][data-v="${v}"]`); await sleep(80); }
  await shot('studio-olympia', '.prp-st-grid');
  }
  check(`${tag}: no page errors`, !errors.length, errors);
  await ctx.close();
}
/* one after the other: two pages of the game at once are too much for a small machine. `desk` or `phone`
   as an argument runs that one alone, `pieces` or `page` that half of it */
for (const v of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  if (ONLY.some(a => a === 'desk' || a === 'phone') && !ONLY.includes(v[2])) continue;
  try { await look(v); } catch (e) { check(`${v[2]}: the check ran to its end`, false, String(e && e.message).slice(0, 600)); }
}
await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

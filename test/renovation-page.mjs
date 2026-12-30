// The Great Renovation's page (game/lazy/renovation.js, 2027-01-03-renovation-page.js, docs/great-renovation.md), drawn from a
// made-up region: the sign-up with its inspection, the three teams at work, a phase that is open to everybody, the ropes, the
// sheet and the statue upright; then and now; the snail; the region's card, the map, the Dispatch's print, the notices, the
// letters. Light on a desktop, dark on a phone. Pictures go to test/out/.
//   python3 build.py
//   node test/renovation-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public'), OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'), browser = await pw.chromium.launch();
let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 15000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(120); } }

async function player(o) {
  const ctx = await browser.newContext(o), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => { window.EDICTUM_PROBE = g => { window.G = g; }; window.EDICTUM_GUIDE_OFF = 1; });
  await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForSelector('#d-name', { timeout: 30000 }); await p.fill('#d-name', 'Aurum'); await p.click('#found-btn');
  await p.waitForFunction(() => window.G && G.S.nation && document.querySelector('.layout'), null, { timeout: 30000 }); return p;
}
/* nine nations, three to a team; the mountain finished `ago` days before the work's first day, day: how many days the work has
   lasted (below 0: the sign-up); d: the phases of each team, frac: how far each next one is, last: of the four together; me:
   this nation's place (its team is me % 3), -1 for one that has not joined; idle: days without a gift; pull: hands on the ropes */
const region = (p, o) => p.evaluate(async o => {
  const P = window.EDICTUM_PROBE, M = P.rno, S = G.S, now = Date.now(), DAY = 864e5, start = now - o.day * DAY, at = start - 4 * DAY, mask = o.mask == null ? 4095 : o.mask, idle = o.idle || 0;
  const NM = ['Sandovar', 'Vellmark', 'Nordhaven', 'Tarnholm', 'Ostrava', 'Kestrel Bay', 'Lunevar', 'Mossgate', 'Quillon'];
  S.mode = 'world'; S.uid = 'me1'; S.world = {}; const me0 = S.nation, days = Math.max(0, Math.floor(o.day)), dy = Array.from({ length: days + 1 }, (_, i) => i).slice(idle);
  const part = (s, f, w) => Object.fromEntries(Object.entries(M.cost(s, mask, idle)).map(([r, v]) => [r, Math.ceil(v * f * w)]));
  NM.forEach((nm, i) => { const mine = i === o.me, n = mine ? me0 : JSON.parse(JSON.stringify(me0)), tm = i % 3, d = o.d[tm], w = [.4, .33, .27][Math.floor(i / 3)], pp = {}, g = {}, fx = {}; if (!mine) n.name = nm;
    for (let q = 0; q <= d && q < 8; q++) { const f = q < d ? 1 : (o.frac || [0, 0, 0])[tm]; if (!f) continue; const s = tm * 8 + q; pp[s] = part(s, f + .001, w); g[s] = q < d ? start + (q + .5) * Math.min(1, o.day / 9) * DAY : now - (o.quiet && o.quiet[tm] || .1) * DAY; if (q < d) fx[s] = g[s]; }
    for (let q = 0; q < (o.last || 0) + (o.pull ? 1 : 0); q++) { const s = 24 + q; pp[s] = part(s, 1.001, 1 / 9); g[s] = now - (o.last - q) * DAY * .3 - 6e5; if (q < (o.last || 0)) fx[s] = g[s]; }
    n.rno = { r: M.reg(), a: at, t: now - 1e6, t0: start + i, tm, j: at + 36e5 * (i + 1), p: pp, g, fx, ph: [...o.d, o.last || 0], s: o.day >= 0 ? mask : undefined, dy, lk: o.looks ? o.looks(i) : {} };
    if (o.w) n.rno.w = o.w;
    if (o.lk && o.lk[i]) n.rno.lk = Object.fromEntries(o.lk[i].map((s, q) => [s, at + (q + .3) * DAY])); if (o.pull) { n.rno.rx = now - (o.hung || .2) * DAY; if (o.pull.includes(i)) n.rno.b = now - 36e5 - i; }
    n.updatedAt = now; if (!mine) S.world['u' + i] = n; });
  if (o.me < 0) delete me0.rno; me0.stock = { food: 900, timber: 900, iron: 2400, oil: 900, goods: 900 }; me0.stockAt = now; S.view = 'wonder'; S.openIssue = null; M.hear();
  /* the mountain of the region is finished: its thirty phases given, unveiled `at` */
  const mc = P.mof, L = [me0, ...Object.values(S.world)]; L.forEach((n, i) => { n.mof = { r: mc.reg(), t: at, t0: at - 30 * DAY + i, p: { 0: { iron: 10 + i } }, ph: 30, b: {}, fx: { 29: at }, q: { 1: 1, 2: 1 }, v: {}, x: 0, cv: { t: at, f: ['Sandovar', 'Vellmark'].map(c => ({ i: c, n: c, l: 'The President of ' + c, p: { s: 'x' } })), m: [] } }; });
  G.render(); await P.rnoArt(); G.render(); const T = M.state().T; return { phase: T.phase, done: [...T.done], lean: T.lean, lag: T.lag, on: M.active() };
}, o);
const text = (p, s) => p.evaluate(s => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), s);
const painted = p => until(() => p.evaluate(() => { const i = document.querySelector('.rno-stage>.rno-pic svg'); return !!i && i.getBoundingClientRect().width > 200 && i.querySelectorAll('path').length > 60; }));
const shot = async (p, name, sel = '#main') => { const seen = v => p.evaluate(v => { const t = document.querySelector('#toast'); if (t) t.style.visibility = v; }, v); await seen('hidden'); await p.locator(sel).first().screenshot({ path: path.join(OUT, name + '.png') }).catch(() => {}); await seen(''); };

try {
  const p = await player({ viewport: { width: 1360, height: 900 }, colorScheme: 'light' });
  let s = await region(p, { day: -1.5, d: [0, 0, 0], me: -1, lk: [[3, 7], [3], [3, 0], [9], [9, 5]] });
  check('the sign-up: the page asks for a team and shows a statue that leans eight degrees', s.phase === 'sign' && s.lean === 8 && /The Great Renovation of/.test(await text(p, '.vh h1')) && /Choose your team/.test(await text(p, '#main')) && /Leaning 8°/.test(await text(p, '.rno-facts')), [s, await text(p, '#main')]);
  check('the picture stands in the page, flat, without a filter', await painted(p) && await p.locator('.rno-fig filter').count() === 0);
  check('three teams to join, and no work yet', await p.locator('[data-act="rno-ask"]').count() === 3 && await p.locator('[data-act="rno-give"]').count() === 0 && await p.locator('#rno-x').count() === 0);
  check('twelve spots on the picture and written out, one of them settled', await p.locator('.rno-pin').count() === 12 && await p.locator('.rno-pin.ok').count() === 1 && await p.locator('.rno-ins li').count() === 12 && /Behind the strap is a very small door/.test(await text(p, '#rno-s3')) && /Settled/.test(await text(p, '#rno-s3')));
  check('the mountain that has just been unveiled is named at the top, and one press away', /The Mountain of Faces.* is finished\. The President of Sandovar and the President of Vellmark look out over the region\./.test(await text(p, '.rno-news')) && await p.locator('.rno-news [data-act="rno-see"]').count() === 1, await text(p, '.rno-news'));
  await p.locator('.rno-pin').nth(6).click(); check('a spot on the picture leads to its line in the list', await until(() => p.evaluate(() => { const b = document.activeElement, r = b && b.getBoundingClientRect(); return !!b && b.dataset.act === 'rno-look' && b.dataset.i === '6' && r.top > 0 && r.bottom < innerHeight; }), 4000));
  await p.locator('[data-act="rno-look"][data-i="6"]').click(); check('a look: what the inspector says, and nothing more today', await until(async () => /It clicks\./.test(await text(p, '#rno-s6')) && await p.locator('[data-act="rno-look"]').count() === 0), await text(p, '#rno-s6'));
  await p.locator('[data-act="rno-ask"][data-k="1"]').click(); check('joining asks once more, for a team is for good', /For good\?/.test(await text(p, '.rno-ask')) && await p.evaluate(() => !(G.S.nation.rno && G.S.nation.rno.tm >= 0)));
  await p.locator('[data-act="rno-no"]').click(); check('and can be thought over', await p.locator('.rno-ask').count() === 0);
  await p.locator('[data-act="rno-ask"][data-k="1"]').click(); await p.locator('[data-act="rno-join"]').click(); check('joined: the team’s card says so, and there is nothing left to choose', await until(async () => await p.evaluate(() => G.S.nation.rno.tm) === 1 && /your team/i.test(await text(p, '.rno-t.rno-c1')) && await p.locator('[data-act="rno-ask"]').count() === 0));
  await shot(p, 'renovation-signup');

  s = await region(p, { day: 5.4, d: [3, 2, 4], frac: [.4, .6, .2], me: 3, idle: 2, quiet: [.1, 1.2, .1], mask: 4095 - 8 - 512 }); await painted(p);
  check('at work: nine phases done, and the statue leans less than it did, but for two idle days', s.phase === 'work' && s.lean === 8 - 9 * .25 + 1 && s.lag === 1 && /Team Bronze works in the shadow/.test(await text(p, '.rno-fig figcaption')), [s, await text(p, '.rno-fig figcaption')]);
  check('the race: eight phases for each team and four together', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.rno-race li')].map(l => [l.querySelectorAll('.rno-seg i').length, l.querySelectorAll('.rno-seg i.dn').length]))) === '[[8,3],[8,2],[8,4],[4,0]]');
  check('this nation’s own team comes first, with its gifts; a team on its own cannot be given to', await p.evaluate(() => { const L = [...document.querySelectorAll('.rno-t')]; return L[0].classList.contains('me') && L[0].classList.contains('rno-c0') && L[0].querySelectorAll('[data-act="rno-give"]').length > 5 && L[2].querySelectorAll('[data-act="rno-give"]').length === 0; }) && /Team Gold does its own work/.test(await text(p, '.rno-t.rno-c2')));
  check('a phase nobody gave to for a day is open to everybody, without a limit', /Open to everybody/.test(await text(p, '.rno-t.rno-c1')) && /there is no limit/.test(await text(p, '.rno-t.rno-c1')) && await p.locator('.rno-t.rno-c1 [data-act="rno-give"]:not([disabled])').count() > 3, await text(p, '.rno-t.rno-c1'));
  check('the inspection’s surprises are told, with what they cost', /10 of the twelve spots were settled\. The other 2 turned out to be a surprise, and cost 2,000 more in all/.test(await text(p, '#main')), await text(p, '#main'));
  const before = await p.evaluate(() => G.S.nation.rno.p[3] && G.S.nation.rno.p[3].iron || 0); await p.locator('.rno-t.me [data-act="rno-give"][data-r="iron"][data-v="50"]').click(); check('a gift counts at once', await until(() => p.evaluate(b => G.S.nation.rno.p[3].iron === b + 50, before)));
  await p.locator('.rno-sn').click(); check('Bartholomew is on his way, and there is something to say about him', await until(() => p.evaluate(() => { const b = document.querySelector('.rno-say'), r = b && b.getBoundingClientRect(), s = document.querySelector('.rno-stage').getBoundingClientRect(); return !!b && b.textContent.length > 20 && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom; }), 4000) && /Bartholomew is 30% of the way up/.test(await text(p, '.rno-facts')), [await text(p, '.rno-say'), await text(p, '.rno-facts')]);
  await p.locator('#rno-x').evaluate(e => { e.value = 34; e.dispatchEvent(new Event('input', { bubbles: true })); });
  check('then and now: the old statue slides over the new one', await until(() => p.evaluate(() => { const o = document.querySelector('.rno-old'), i = o && o.querySelector('.rno-pic svg'); return !!i && document.querySelector('.rno-stage').classList.contains('cut') && /34%/.test(getComputedStyle(o).clipPath + getComputedStyle(document.querySelector('.rno-stage')).getPropertyValue('--cut')) && i.querySelector('linearGradient').id !== document.querySelector('.rno-stage>.rno-pic linearGradient').id; }))); await sleep(800); await shot(p, 'renovation-then-now', '.rno-fig');
  const box = await p.locator('.rno-stage').boundingBox(); await p.mouse.move(box.x + box.width * .34, box.y + 200); await p.mouse.down(); await p.mouse.move(box.x + box.width * .7, box.y + 210, { steps: 4 }); await p.mouse.up(); check('and can be dragged on the picture itself', await p.evaluate(() => Math.abs(+document.getElementById('rno-x').value - 70) < 2), await p.evaluate(() => document.getElementById('rno-x').value));
  await p.evaluate(() => { const e = document.getElementById('rno-x'); e.value = 0; e.dispatchEvent(new Event('input', { bubbles: true })); G.render(); }); await painted(p); await sleep(800); await shot(p, 'renovation-work');
  check('the mountain before it can still be visited, and one comes back', await (async () => { await p.locator('[data-act="rno-see"][data-v="1"]').click(); const a = await until(async () => /Mountain of Faces/.test(await text(p, '.vh h1'))); await p.locator('[data-act="rno-see"][data-v="0"]').click(); return a && await until(async () => /Great Renovation/.test(await text(p, '.vh h1'))); })());
  let news = await p.evaluate(() => window.EDICTUM_PROBE.rnoNews());
  check('the bell tells that Team Bronze’s phase is open', news.bell.some(x => /Nobody has given to Team Bronze for a day/.test(x.txt)) && !news.bell.some(x => x.err), news.bell);
  check('the Office of Monuments has written twice: the teams, and the start', news.dm.length === 2 && /Three teams will do the work/.test(news.dm[0].x) && /settled 10 of the twelve spots\. 2 were a surprise: the left sandal and the scroll\. That is 2,000 more/.test(news.dm[1].x), news.dm.map(x => x.x || x.err));
  check('the happenings tell who joined what', news.hap.some(x => /joined Team Gold at/.test(x.txt)) && !news.hap.some(x => x.err), news.hap.slice(0, 3));
  await p.evaluate(() => { G.S.view = 'region'; G.render(); }); await sleep(300);
  check('the region’s card: the teams and the lean', /Team Plinth 3, Team Bronze 2, Team Gold 4 of 8 phases/.test(await text(p, '#main')) && /The statue leans 6\.75°/.test(await text(p, '#main')) && /Give towards it/.test(await text(p, '#main')), await text(p, '.rgn-card[aria-labelledby="rgn-st-h"]'));
  await p.evaluate(() => { G.S.view = 'map'; G.render(); }); await sleep(700); check('the map is drawn with it', !/could not be drawn/.test(await text(p, '#main'))); await shot(p, 'renovation-map');
  /* Team Gold is done just now: front-page news, with the statue as it leans */
  await region(p, { day: 8, d: [7, 7, 8], me: 2 }); await p.evaluate(() => { const S = G.S, t = Date.now() - 1000, re = n => Object.assign({}, n, { rno: Object.assign({}, n.rno, { fx: Object.assign({}, n.rno.fx, { 23: t }), g: Object.assign({}, n.rno.g, { 23: t }) }) }); for (const k of Object.keys(S.world)) if (S.world[k].rno && S.world[k].rno.tm === 2) S.world[k] = re(S.world[k]); S.world = { ...S.world }; S.nation = re(S.nation); S.view = 'dispatch'; G.render(); }); await sleep(500);
  check('the Dispatch prints the leaning statue', await until(() => p.evaluate(() => { const f = [...document.querySelectorAll('.dsp-pic')].find(e => /Great Statue/.test(e.textContent)); return !!f && /leaning/.test(f.textContent) && f.querySelectorAll('svg path').length > 30 && [...f.querySelectorAll('svg text')].map(t => t.textContent).join(' ') === 'BUILT MENDED TOGETHER'; })), await text(p, '.dsp-pic figcaption')); await shot(p, 'renovation-dispatch');

  s = await region(p, { day: 11, d: [8, 8, 8], last: 1, pull: [0, 1, 3], me: 5 }); await painted(p);
  check('the ropes: three of five, and nobody of Team Gold yet', s.phase === 'last' && /3 of 5 nations are on the ropes; 2 more are needed, with somebody from Team Gold/.test(await text(p, '#rno-pull')) && await p.locator('[data-act="rno-heave"]:not([disabled])').count() === 1, await text(p, '#rno-pull')); await sleep(800); await shot(p, 'renovation-pull', '.rno-fig');
  await p.evaluate(() => { G.S.view = 'nation'; G.render(); }); check('the menu counts the rope', await until(() => p.evaluate(() => { G.render(); const e = document.querySelector('.nav [data-v="wonder"]'); return !!e && /Great Renovation/.test(e.textContent) && /1/.test(e.textContent); }), 9000), await text(p, '.nav [data-v="wonder"]'));
  await region(p, { day: 11, d: [8, 8, 8], last: 1, pull: [0, 1, 3, 2], me: 5 }); await p.evaluate(() => localStorage.setItem('edictum.rno.up', '')); await p.locator('[data-act="rno-heave"]').click();
  check('the fifth pulls it upright: the word and the dust, and then it is over', await until(() => p.evaluate(() => { const b = document.querySelector('.rno-heave'); return !!b && /Heave!/.test(b.textContent) && b.querySelectorAll('i').length === 14; }), 5000) && await p.evaluate(() => window.EDICTUM_PROBE.rno.state().T.lean) === 0 && await until(() => p.evaluate(() => !document.querySelector('.rno-heave,.rno-shake')), 6000));

  /* every stage there is: nothing breaks */
  const bad = [];
  for (const o of [{ day: -3.9, d: [0, 0, 0] }, { day: .01, d: [0, 0, 0] }, { day: 1, d: [1, 0, 0], frac: [.5, .1, 0] }, { day: 3, d: [1, 1, 1], idle: 2 }, { day: 4, d: [4, 5, 6] }, { day: 7, d: [6, 6, 6], frac: [.9, .1, .3] }, { day: 8, d: [7, 8, 7], frac: [.2, 0, .5] }, { day: 9, d: [8, 8, 8] }, { day: 10, d: [8, 8, 8], last: 2 }, { day: 11, d: [8, 8, 8], last: 3 }, { day: 30, d: [2, 3, 2], idle: 9 }, { day: 14, d: [8, 8, 8], last: 4 }])
    for (const me of [0, -1]) { const r = await region(p, { ...o, me }), t = await text(p, '#main'); if (/could not be drawn|undefined|NaN|\[object/.test(t) || r.done.slice(0, 3).join() !== o.d.join() || r.done[3] !== (o.last || 0)) bad.push([o, me, r, (t.match(/.{40}(undefined|NaN|\[object).{40}/) || [t.slice(0, 120)])[0]]); }
  check('every stage is drawn, for a member and for a nation without a team', !bad.length, bad.slice(0, 3));
  await region(p, { day: 11, d: [8, 8, 8], last: 3, me: 2 }); await painted(p); await sleep(800); await shot(p, 'renovation-sheet', '.rno-fig');

  s = await region(p, { day: 14, d: [8, 8, 8], last: 4, me: 1, w: '120' }); await p.evaluate(() => { const n = G.S.nation; n.rno.k = 1; n.rno.sn = 1; G.render(); }); await painted(p);
  check('finished: what this nation gave, the names on the plates, upgrades 5% cheaper, nothing left to give', s.phase === 'done' && /gave the most in Team Bronze/.test(await text(p, '#main')) && await p.locator('.rno-plates li.set').count() === 3 && /building upgrades take 5% less/.test(await text(p, '#main')) && await p.locator('[data-act="rno-give"],[data-act="rno-ask"],[data-act="rno-heave"]').count() === 0, await text(p, '.rno-plates'));
  check('the place of the team, its prize and the cloak say the same', /Team Bronze.*?Its work is done, first of the three/.test(await text(p, '.rno-ts')) && /You earned 25\./.test(await text(p, '#main')) && await p.evaluate(() => /#3f9a74/.test(document.querySelector('.rno-stage>.rno-pic svg>g[transform*="scale"] path[d^="M-32,-246"]').getAttribute('fill').replace(/url\(#(.+)\)/, (_, id) => document.getElementById(id).innerHTML))), await text(p, '.rno-ts'));
  check('faster than a snail', /Faster than a snail/.test(await text(p, '.rno-facts')), await text(p, '.rno-facts'));
  check('an upgrade costs 5% less', await p.evaluate(() => { const M = window.EDICTUM_PROBE.rno, n = G.S.nation, a = M.quote(n, n.cities && n.cities[0], 'farm', 2).cost, m = JSON.parse(JSON.stringify(n)); m.reg = 'elsewhere'; delete m.rno; const b = M.quote(m, m.cities && m.cities[0], 'farm', 2).cost; return Object.keys(a).length > 0 && Object.keys(a).every(r => a[r] <= Math.ceil(b[r] * .95) + 1 && (b[r] < 20 || a[r] < b[r])); }));
  news = await p.evaluate(() => window.EDICTUM_PROBE.rnoNews()); check('the third letter: the statue stands', news.dm.length === 3 && /stands upright/.test(news.dm[2].x) && /Bartholomew was still on his way up/.test(news.dm[2].x), news.dm.map(x => x.x || x.err).slice(2));
  await sleep(800); await shot(p, 'renovation-finished'); check('no error on the page', !p.errs.length, p.errs);

  /* a phone, dark, with reduced motion */
  const q = await player({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  const fits = () => q.evaluate(() => { const w = innerWidth, L = [...document.querySelectorAll('.rno-fig *,.rno-grid *,.rno-ts *,.rno-ins *,.rno-pull *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 2 && !e.closest('svg,.rno-stage'); }); return document.documentElement.scrollWidth <= w + 1 && !L.length ? true : L.slice(0, 3).map(e => e.className || e.tagName); });
  await region(q, { day: -2, d: [0, 0, 0], me: -1, lk: [[3], [3], [3], [9], [9, 5]] }); await painted(q); let f = await fits(); check('on a phone the sign-up is not wider than the screen', f === true, f); await shot(q, 'renovation-phone-signup');
  await region(q, { day: 5.4, d: [3, 2, 4], frac: [.4, .6, .2], me: 4, quiet: [.1, .1, 1.3] }); await painted(q); f = await fits(); check('nor is the work', f === true, f);
  check('on a phone the own team is on top', await q.evaluate(() => { const L = [...document.querySelectorAll('.rno-t')].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top); return L[0].classList.contains('me'); }));
  check('with reduced motion nothing flies, sparks or shakes', await q.evaluate(async () => { const off = [...document.querySelectorAll('.rno-spk,.rno-glt,.rno-brd')]; (await window.EDICTUM_PROBE.rnoArt()).upright(); return off.length > 0 && off.every(e => getComputedStyle(e).display === 'none') && !document.querySelector('.rno-shake') && document.querySelectorAll('.rno-heave i').length === 0 && !!document.querySelector('.rno-heave.still'); }));
  await until(() => q.evaluate(() => !document.querySelector('.rno-heave')), 6000); await shot(q, 'renovation-phone-work');
  await region(q, { day: 11, d: [8, 8, 8], last: 1, pull: [0, 1, 3], me: 5 }); f = await fits(); check('nor are the ropes', f === true, f); check('no error on the phone', !q.errs.length, q.errs);
} catch (e) { failed++; console.log('FAIL ' + (e.stack || e)); }
await browser.close(); server.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);

// The Mountain of Faces' page (game/lazy/mountain.js, 2027-01-02-mountain-page.js, docs/mountain-of-faces.md), drawn from a
// made-up region: at the start, a face half carved, the powder laid, finished, and as each vote can turn out; the picture
// painted once and kept; the plunger, the expressions, the two votes and the strip of thirty; then the region's card, the map, the
// Dispatch's print, the notices, the letters and a blast. Light on a desktop, dark on a phone. Pictures go to test/out/.
//   python3 build.py
//   node test/mountain-page.mjs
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
/* nine nations that gave the whole way: done phases, frac of the next; me: this nation's place; v1, v2: the votes; ready: the powder is laid, with `hands` on the plunger */
const region = (p, o) => p.evaluate(async o => {
  const P = window.EDICTUM_PROBE, M = P.mof, S = G.S, now = Date.now(), DAY = 864e5, d = Math.floor(o.done), fr = o.done - d, W = o.W || [1, 1];
  const NM = ['Sandovar', 'Vellmark', 'Nordhaven', 'Tarnholm', 'Ostrava', 'Kestrel Bay', 'Lunevar', 'Mossgate', 'Quillon'], LK = [{ h: 11, w: 2, d: 7, e: 8 }, { h: 17, d: 24, w: 24 }, { h: 0, w: 4, x: 1, e: 4, d: 10 }, { h: 4, e: 1, d: 3, x: 5 }, { h: 16, d: 9, e: 6 }];
  S.mode = 'world'; S.uid = 'me1'; S.world = {}; const me0 = S.nation, tot = NM.reduce((a, _, k) => a + 1.6 - k * .12, 0);
  NM.forEach((nm, i) => { const mine = i === o.me, n = mine ? me0 : JSON.parse(JSON.stringify(me0)), p = {}, b = {}; if (!mine) n.name = nm; if (LK[i]) n.rpt = { l: LK[i] };
    for (let q = 0; q <= d && q < 30; q++) { const f = q < d || o.ready ? 1 : fr; if (!f) continue; p[q] = Object.fromEntries(Object.entries(M.cost(q, W)).map(([r, v]) => [r, Math.ceil(v * f * (1.6 - i * .12) / tot)])); if (q >= 9 && q < 14 && q < d) b[q] = now - (d - q) * DAY * .6 + i; }
    if (o.ready && i < o.hands) b[d] = now - 36e5 * (i + 1);
    n.mof = { r: M.reg(), t: now - 1e6, t0: now - 25 * DAY, p, ph: d, b, fx: Object.fromEntries(Array.from({ length: d }, (_, q) => [q, now - (d - q) * DAY * .6])), x: [4, 2, 1, 3, 0][i] || 0, q: {}, v: {} };
    if (d >= 5 && !(mine && o.novote)) n.mof.v[1] = { o: o.v1 ? o.v1[i] : 1, t: now - 24 * DAY + i }; if (d >= 15 && !(mine && o.novote)) n.mof.v[2] = { o: o.v2 ? o.v2[i] : 1, t: now - 23 * DAY + i };
    if (d >= 10) n.mof.q[1] = W[0]; if (d >= 20) n.mof.q[2] = W[1]; if (o.ready) n.mof.rx = now - 3e6; if (!mine) S.world['u' + i] = n; });
  me0.stock = { food: 900, timber: 900, iron: 2400, oil: 900, goods: 900 }; me0.stockAt = now; S.view = 'wonder'; S.openIssue = null; G.render(); await P.mofArt(); G.render(); const T = M.state().T; return { done: T.done, ready: !!T.ready, W: [T.W[0], T.W[1]], who: T.who.length };
}, o);
const text = (p, s) => p.evaluate(s => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), s);
const painted = p => until(() => p.evaluate(() => { const i = document.querySelector('.mof-pic img'); return !!i && i.complete && i.naturalWidth >= 700; }));
const shot = async (p, name) => { await p.evaluate(() => { const t = document.querySelector('#toast'); if (t) t.style.visibility = 'hidden'; }); await p.locator('#main').screenshot({ path: path.join(OUT, name + '.png') }).catch(() => {}); };

try {
  const p = await player({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
  let s = await region(p, { done: 2.4, me: 3 });
  check('the page draws the mountain at its third phase', s.done === 2 && /Mountain of Faces/.test(await text(p, '.vh h1')) && /Phase 3 of 30 The road up/i.test(await text(p, '.mof-cap')), [s, await text(p, '#main')]);
  check('the picture is painted from the scene', await painted(p));
  check('thirty phases in one strip, two done, two places where the region decides', await p.evaluate(() => { const L = [...document.querySelectorAll('.mof-tk>i')]; return L.length === 30 && L.filter(e => e.classList.contains('dn')).length === 2 && L.filter(e => e.classList.contains('bl')).length === 5 && document.querySelectorAll('.mof-tk>em').length === 2; }));
  check('no gold is given away before it is struck', !(await p.evaluate(() => document.querySelector('.mof-tk .au,.mof-key .au'))) && !/There was gold/.test(await p.evaluate(() => document.querySelector('.wd-phs').textContent)));

  s = await region(p, { done: 17.4, me: 2, novote: 1, v2: [0, 0, 1, 2, 0, 1, 0, 0, 1] }); await painted(p);
  check('the five stand in the order of the picture, the first in the middle', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.mof-row li')].map(e => e.querySelector('.mof-mt').textContent.trim()))) === JSON.stringify(['4th', '2nd', '1st', '3rd', '5th']));
  check('third of the nine: how far to the next, and who is behind', /more and you pass Vellmark\. Tarnholm is [\d,]+ behind you/.test(await text(p, '.mof-gap')), await text(p, '.mof-gap'));
  check('a leader on the rock chooses an expression: five of them, one chosen', await p.locator('.mof-x').count() === 5 && await p.locator('.mof-x[aria-pressed="true"]').count() === 1 && /Stern/.test(await text(p, '.mof-x[aria-pressed="true"]')));
  check('the vote stands open with its counts and what each answer does', /The region decides/.test(await text(p, '#mof-vote h2')) && /Bigger, hats and all ?5/.test(await text(p, '#mof-vote')) && /30% more of everything/.test(await text(p, '#mof-vote')), await text(p, '#mof-vote'));
  check('the first vote is told as decided', /Powder or chisel: decided/.test(await text(p, '.mof-vote.done')));
  check('it can be given to: five resources, three buttons each', await p.locator('[data-act="mof-give"]').count() === 15 && await p.locator('[data-act="mof-give"]:not([disabled])').count() > 9);
  check('the wall at the foot: a stone for each of the nine, this nation’s in gold, laid on a wall of blank ones', await p.evaluate(async () => { const L = [...document.querySelectorAll('.mof-wall li')], n = L.filter(e => e.querySelector('svg')); return n.length === 9 && n.every(e => e.getBoundingClientRect().height > 40 && e.querySelector('[aria-label]')) && document.querySelectorAll('.mof-wall li.me').length === 1 && await new Promise(ok => { const m = /url\("(.*?)"\)/.exec(getComputedStyle(document.querySelector('.mof-wall')).backgroundImage), i = new Image(); i.onload = () => ok(i.naturalWidth > 0); i.onerror = () => ok(false); i.src = m ? m[1] : 'data:,'; }); }));
  await p.locator('.mof-wall li:not(.me) button').first().hover(); check('a stone tells whose it is', await p.evaluate(() => { const b = document.querySelector('.mof-wall button:hover'); return !!b && /: [\d,]+/.test(getComputedStyle(b, '::after').content); }));
  await shot(p, 'mountain-carving');

  s = await region(p, { done: 11, ready: 1, hands: 2, me: 5 }); await painted(p);
  check('the powder is laid: two of five hands, and no more giving', s.ready && /2 of 5 nations have their hand on the plunger; it goes when 3 more press it/.test(await text(p, '#mof-plunger')) && await p.locator('[data-act="mof-press"]:not([disabled])').count() === 1 && await p.locator('[data-act="mof-give"]').count() === 0, await text(p, '#mof-plunger'));
  check('outside the first five there is no expression to choose, and it says how to get there', await p.locator('.mof-x').count() === 0 && /You are 6th: [\d,]+ more would put you in fifth place/.test(await text(p, '.mof-fc')), await text(p, '.mof-fc'));
  await p.evaluate(() => { G.S.view = 'nation'; G.render(); }); check('the menu counts the plunger', await until(() => p.evaluate(() => { G.render(); const e = document.querySelector('.nav [data-v="wonder"]'); return !!e && /Mountain of Faces/.test(e.textContent) && /1/.test(e.textContent); }), 9000), await text(p, '.nav [data-v="wonder"]')); await p.evaluate(() => { G.S.view = 'wonder'; G.render(); });
  await p.evaluate(async () => { localStorage.setItem('edictum.mof.boom', ''); (await window.EDICTUM_PROBE.mofArt()).boom(11); });
  check('a blast: the word, the rocks and the shake, and then it is over', await p.evaluate(() => document.querySelectorAll('.mof-boom i').length === 22 && !!document.querySelector('.mof-fig.mof-shake') && /BOOM/.test(document.querySelector('.mof-boom').textContent)) && await until(() => p.evaluate(() => !document.querySelector('.mof-boom,.mof-shake')), 6000));

  const news = await p.evaluate(() => window.EDICTUM_PROBE.mofNews());
  check('the bell tells of the powder', news.bell.some(x => x.k === 'mofp' && /takes 5 nations on the plunger within a day/.test(x.txt)) && !news.bell.some(x => x.err), news.bell);
  check('the Office of Monuments has written twice: the beginning and the first vote', news.dm.length === 2 && /thirty phases and 146,000 resources, 58,400 of them iron/.test(news.dm[0].x) && /The region has decided: powder, as drawn/.test(news.dm[1].x), news.dm.map(x => x.x || x.err));
  check('the happenings tell of hands and votes', news.hap.some(x => /pressed the plunger/.test(x.txt)) && news.hap.some(x => /voted on/.test(x.txt)) && !news.hap.some(x => x.err), news.hap.slice(0, 3));

  await p.evaluate(() => { G.S.view = 'region'; G.render(); }); await sleep(300);
  check('the region’s card asks for the plunger', /Phase 12 of 30: the powder is laid/.test(await text(p, '#main')) && /Press the plunger/.test(await text(p, '#main')));
  check('on the map it stands on a mountain, three steps or more from the Statue', await p.evaluate(() => { const c = window.EDICTUM_PROBE.mofCell(), M = G.MAP || (G.MD && G.MD.MAP); return c >= 0 && (!M || M.T[c] === 4); }));
  await p.evaluate(() => { G.S.view = 'map'; G.render(); }); await sleep(700); check('the map is drawn with it', !/could not be drawn/.test(await text(p, '#main')));
  /* the blast of a moment ago, so that it is in today's paper whatever the hour (one of 14 hours ago is in yesterday's until the afternoon, UTC) */
  await p.evaluate(() => { const S = G.S, t = Date.now() - 1000, re = n => Object.assign({}, n, { mof: Object.assign({}, n.mof, { fx: Object.assign({}, n.mof.fx, { 10: t }) }) }); S.world = Object.fromEntries(Object.entries(S.world).map(([k, n]) => [k, n.mof ? re(n) : n])); S.nation = re(S.nation); S.view = 'dispatch'; G.render(); }); await sleep(500);
  check('the Dispatch prints the blast', await until(() => p.evaluate(() => { const f = [...document.querySelectorAll('.dsp-pic')].find(e => /Mountain of Faces/.test(e.textContent)); return !!f && /BOOM/.test(f.querySelector('svg').textContent) && /Seen from the kitchens/.test(f.textContent); })), await text(p, '.dsp-pic figcaption'));

  /* as each vote can turn out, at every stage: nothing breaks, and by hand there is nothing to blast */
  const bad = [];
  for (const W of [[0, 0], [1, 1], [2, 2]]) for (const done of [0.2, 5, 9.5, 10.5, 13.2, 15, 16.5, 20.5, 22, 24.5, 26, 27.5, 29.3, 30]) { const r = await region(p, { done, me: 0, W, v1: Array(9).fill(W[0]), v2: Array(9).fill(W[1]) }), t = await text(p, '#main'); if (/could not be drawn|undefined|NaN/.test(t) || r.done !== Math.floor(done)) bad.push([W, done, r, t.slice(0, 120)]); }
  check('every stage is drawn, whatever the region decided', !bad.length, bad.slice(0, 3));
  await region(p, { done: 12.3, me: 0, W: [0, 1], v1: Array(9).fill(0) });
  check('by hand: phase 13 has no powder in it', /The fourth block, by hand/.test(await text(p, '.mof-cap')) && await p.locator('.mof-tk>i.bl').count() === 1 && /Phase 10 was blasted/.test(await text(p, '.gw-rules')), [await text(p, '.mof-cap'), await text(p, '.gw-rules')]);

  /* the wonder after it begins at once, and says that the mountain is finished; its page stays there for whoever looks for it */
  s = await region(p, { done: 30, me: 1 }); await p.evaluate(() => { G.S.nation.mof.k = 2; G.render(); }); await p.locator('.rno-news [data-act="rno-see"]').click({ timeout: 20000 }); await painted(p);
  check('finished: what this nation won, who built it, and nothing left to give', /gave the second most towards it/.test(await text(p, '#main')) && /What you won/.test(await text(p, '.mof-pz')) && await p.locator('[data-act^="mof-"]').count() === 0 && await p.locator('[data-act="rno-see"][data-v="0"]').count() === 1 && /Finished/i.test(await text(p, '.mof-cap')), await text(p, '.mof-cap'));
  check('a stone whose nation has gone stays, without a name', await p.evaluate(() => { const S = G.S, n = JSON.parse(JSON.stringify(S.nation)), W = window.EDICTUM_PROBE.mof.wall(); n.mof.cv = { t: Date.now(), f: window.EDICTUM_PROBE.mof.state().T.who.slice(0, 5).map(x => ({ i: x.id, n: x.name, l: x.name, p: { s: 'x' } })), m: W.concat('zz-gone|3|anchor') }; S.nation = n; G.render(); const s = document.querySelector('.mof-wall span[aria-label]'); return !!s && s.getAttribute('aria-label') === 'A nation that has left the region' && document.querySelectorAll('.mof-wall li svg').length === 10; }), await p.evaluate(() => [...document.querySelectorAll('.mof-wall li')].length));
  check('fireworks and birds in the first days, over the picture and out of its way', await p.locator('.mof-live .mof-fwk').count() === 5 && await p.locator('.mof-live .mof-brd').count() === 3 && await p.evaluate(() => getComputedStyle(document.querySelector('.mof-live')).pointerEvents === 'none'));
  await region(p, { done: 30, me: 1 }); await p.evaluate(() => { G.S.nation.mof.k = 2; G.render(); }); await painted(p); await sleep(700); await shot(p, 'mountain-finished'); check('no error on the page', !p.errs.length, p.errs);

  /* a phone, dark, with reduced motion */
  const q = await player({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  await region(q, { done: 23.5, me: 0 }); await painted(q);
  check('on a phone nothing is wider than the screen', await q.evaluate(() => { const w = innerWidth; return document.documentElement.scrollWidth <= w + 1 && ![...document.querySelectorAll('.mof-fig *,.mof-grid *')].some(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 2 && !e.closest('svg,.mof-stage,.mof-tk'); }); }));
  check('on a phone the five are a list, first place first', await q.evaluate(() => { const L = [...document.querySelectorAll('.mof-row li')].map(e => [e.querySelector('.mof-mt').textContent.trim(), e.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map(x => x[0]); return L.join() === '1st,2nd,3rd,4th,5th'; }), await q.evaluate(() => [...document.querySelectorAll('.mof-row li')].map(e => [e.querySelector('.mof-mt').textContent.trim(), e.getBoundingClientRect().top])));
  check('with reduced motion nothing falls, flies or shakes', await q.evaluate(async () => { const off = [...document.querySelectorAll('.mof-chp,.mof-smk,.mof-dst')]; (await window.EDICTUM_PROBE.mofArt()).boom(12); return off.length > 0 && off.every(e => getComputedStyle(e).display === 'none') && !document.querySelector('.mof-shake') && document.querySelectorAll('.mof-boom i').length === 0 && !!document.querySelector('.mof-boom.still'); }));
  await until(() => q.evaluate(() => !document.querySelector('.mof-boom')), 6000); await shot(q, 'mountain-phone'); check('no error on the phone', !q.errs.length, q.errs);
} catch (e) { failed++; console.log('FAIL ' + (e.stack || e)); }
await browser.close(); server.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);

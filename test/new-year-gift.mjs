import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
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
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

// The New Year 2027 gift: at 00:01 on 1 January 2027 by the player's clock, or at the first visit after it in January,
// a pop-up over fireworks with five boxes, each opened with a click: 1 the New Year's Eve Gala office, 2 the Stroke of
// Midnight card pattern and the New Year Gala letter paper, 3 the Firework Pink map colour and the Sparkler border, 4 the
// Toasting flutes (charge and emblem) and the Fireworks flag pattern, 5 the Midnight stamp, Champagne pages, the
// Streamers print and the Fireworks UV mark for the passport. The clock is set by hand here (window.EDICTUM_NY27).
//   python3 build.py && node test/new-year-gift.mjs
const GALA = ['c_midnight', 's_gala', 'd_gala', 'l_star', 'm_champtower'];
const BY = { 2: ['p-midnight', 'lp-ny-gala'], 4: ['tb-sparkler'], 8: ['c-toast', 'e-toast', 'fp-fireworks'], 16: ['ps-midnight', 'pt-champagne', 'pg-streamers', 'pu-fireworks'] };
const ALL = Object.values(BY).flat();
const T = (y, m, d, h = 0, mi = 0, s = 0) => new Date(y, m, d, h, mi, s).getTime();
/* the desk in light, the phone in dark asking for less motion (the fireworks then still) */
for (const [theme, viewport, tag, motion] of [['light', { width: 1280, height: 900 }, 'desk', 'no-preference'], ['dark', { width: 390, height: 844 }, 'phone', 'reduce']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme, reducedMotion: motion }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(t => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_NY27 = t; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} }, T(2026, 11, 31, 23, 59, 30));
  await page.goto(BASE);
  await page.fill('#d-name', 'Novanna'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.NY27P);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded after the 50-player cut, so no milestone gift is due (none is counted here); with an office */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.UTC(2026, 11, 1, 9, 30); n.ofc = { r: 'oval', t: Date.now() - 864e5 }; G.commit(n); G.render(); });
  const at = t => page.evaluate(t => { window.EDICTUM_NY27 = t; window.EDICTUM_PROBE.NY27P().NY27.later = false; }, t);
  const shown = () => page.evaluate(() => !!document.getElementById('ny27'));
  const held = () => page.evaluate(([A]) => { const P = window.EDICTUM_PROBE.NY27P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: A.filter(id => u.has(id)), ofc: P.ofcHasSet(n, 'newyear'), mc: P.ctgMcOk(n, P.NY27_MC), b: n.ny27 }; }, [ALL]);

  await sleep(2600);
  check(`${tag}: no pop-up at 23:59 on New Year's Eve`, !(await shown()));
  const none = await held();
  check(`${tag}: nothing held before`, none.u.length === 0 && !none.ofc && !none.mc && none.b === undefined, none);
  await at(T(2027, 0, 1, 0, 1));
  check(`${tag}: the pop-up shows at 00:01 on 1 January`, await until(shown, 6000));
  /* the fireworks: lit pixels on the canvas (the rockets take a moment to rise and burst) */
  const lit = await until(() => page.evaluate(() => { const cv = document.querySelector('#ny27 .ny27-fw'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let k = 0; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] > 40) k++; return k >= 20 && k; }), 8000);
  const ui = await page.evaluate(() => {
    const cv = document.querySelector('#ny27 .ny27-fw');
    const dl = document.querySelector('#ny27 .m50').getBoundingClientRect();
    return { boxes: [...document.querySelectorAll('#ny27 .ny27-gift .m50-box')].map(b => b.id), h: document.getElementById('ny27-h').textContent, p: document.getElementById('ny27-d').textContent,
      names: [...document.querySelectorAll('#ny27 .ny27-n')].map(p => p.textContent), focus: document.activeElement && document.activeElement.id,
      ok: document.getElementById('ny27-ok').hidden, say: document.getElementById('ny27-say').textContent, cards: [...document.querySelectorAll('#ny27 .ny27-c')].filter(c => !c.hidden).length,
      cv: cv ? [cv.width, cv.height] : null, bg: getComputedStyle(document.getElementById('ny27')).backgroundImage.slice(0, 15),
      fits: dl.left >= 0 && dl.right <= innerWidth + 0.5 };
  });
  check(`${tag}: five boxes, the owner's words, the first box focused`, ui.boxes.join() === 'ny27-box1,ny27-box2,ny27-box4,ny27-box8,ny27-box16' && ui.h === 'Happy New Year from the Edictum team!'
    && ui.p === 'May 2027 bring your nation growth and prosperity. Here is a special gift.' && ui.focus === 'ny27-box1', ui);
  check(`${tag}: the boxes say what they hold`, ui.names.join('|') === 'Office|Card & letters|Map|Flag & arms|Passport', ui);
  check(`${tag}: nothing shown inside yet, Collect waits until all are open`, ui.cards === 0 && ui.ok === true && /Click a box/.test(ui.say), ui);
  check(`${tag}: fireworks on the night sky behind it`, !!ui.cv && ui.cv[0] > 100 && ui.cv[1] > 100 && lit >= 20 && /gradient/.test(ui.bg), { ...ui, lit });
  check(`${tag}: the dialog fits the screen`, ui.fits, ui);
  await page.screenshot({ path: path.join(OUT, `ny27-${tag}-closed.png`) });

  /* the first box: the New Year's Eve Gala */
  await page.click('#ny27-box1'); await sleep(1200);
  const a = await page.evaluate(() => { const c = document.getElementById('ny27-c1'), imgs = [...c.querySelectorAll('img')];
    return { b: window.__game.S.nation.ny27, li: c.querySelectorAll('.m500-ofc li').length, img: imgs.length, loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length, hidden: c.hidden,
      say: document.getElementById('ny27-say').textContent, focus: document.activeElement && document.activeElement.id, of: document.getElementById('ny27-of').hidden }; });
  const h1 = await held();
  check(`${tag}: box 1 sets bit 1 and opens the Gala, nothing else`, a.b === 1 && h1.ofc && h1.u.length === 0 && !h1.mc, { a, h1 });
  check(`${tag}: the Gala's eight parts shown, their pictures loaded`, !a.hidden && a.li === 8 && a.img === 6 && a.loaded === 6, a);
  check(`${tag}: four boxes to go, focus on the next`, /4 more boxes/.test(a.say) && a.focus === 'ny27-box2' && a.of === false, a);
  /* closing with boxes still shut brings it back */
  await page.click('#ny27-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { window.EDICTUM_PROBE.NY27P().NY27.later = false; });
  check(`${tag}: it comes back with four boxes still to open`, await until(shown, 6000));
  const back = await page.evaluate(() => [1, 2, 4, 8, 16].map(k => document.getElementById('ny27-g' + k).classList.contains('open')));
  check(`${tag}: box 1 shown open, the rest shut`, back.join() === 'true,false,false,false,false', back);
  /* the rest, one by one: each its own things */
  let bits = 1;
  for (const k of [2, 4, 8, 16]) {
    await page.click(`#ny27-box${k}`); await sleep(900); bits |= k;
    const h = await held(), c = await page.evaluate(k => { const e = document.getElementById('ny27-c' + k); return { hidden: e.hidden, li: e.querySelectorAll('li').length, svg: e.querySelectorAll('svg').length, html: e.innerHTML }; }, k);
    const want = Object.entries(BY).filter(([b]) => bits & +b).flatMap(([, v]) => v);
    check(`${tag}: box ${k} sets its bit and holds its things`, h.b === bits && h.u.length === want.length && want.every(id => h.u.includes(id)) && h.mc === !!(bits & 4), { h, want });
    check(`${tag}: box ${k} shows them, drawn clean`, !c.hidden && c.li === BY[k].length - (k === 8 ? 1 : 0) + (k === 4 ? 1 : 0) && c.svg >= 1 && !/NaN|undefined/.test(c.html), { ...c, html: c.html.length });
  }
  await sleep(600);
  await page.screenshot({ path: path.join(OUT, `ny27-${tag}-open.png`) });
  if (tag === 'desk') await page.locator('#ny27 .m50').screenshot({ path: path.join(OUT, 'ny27-dialog.png') }).catch(() => {});
  const d = await page.evaluate(() => ({ ok: document.getElementById('ny27-ok').hidden, later: document.getElementById('ny27-later').hidden, go: document.getElementById('ny27-go').hidden,
    of: document.getElementById('ny27-of').hidden, ofT: document.getElementById('ny27-of').textContent, say: document.getElementById('ny27-say').textContent, focus: document.activeElement && document.activeElement.id }));
  check(`${tag}: Collect and both links show, Later goes`, !d.ok && d.later && !d.go && !d.of && /All five gifts/.test(d.say) && d.focus === 'ny27-ok' && /New Year’s Eve Gala/.test(d.ofT), d);
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.NY27P(); for (const k of [1, 2, 4, 8, 16]) P.ny27OpenBox(k); });
  check(`${tag}: opening again changes nothing`, await page.evaluate(() => window.__game.S.nation.ny27 === 31));

  /* the office link: Redecorate, furnished with the Gala, on the Sets tab */
  await page.click('#ny27-of');
  const ed = await until(() => page.evaluate(() => { const O = window.EDICTUM_PROBE.OFE().OFE; if (!O.on || !document.getElementById('ofe-pic')) return null;
    return { tab: O.tab, f: O.d.f, wp: O.d.wp, wc: O.d.wc, p: O.d.p.map(q => q.k), tr: !!document.querySelector('.ofe-try'), card: (document.querySelector('.ofe-setc') || {}).textContent || '' }; }), 12000);
  check(`${tag}: the link opens Redecorate furnished with the Gala`, !!ed && ed.f === 'ballroom' && ed.wp === 'confetti' && ed.wc === 'champagne' && GALA.every(k => ed.p.includes(k)), ed);
  check(`${tag}: on the Sets tab, the Gala first and the nation's`, !!ed && ed.tab === 'sets' && !ed.tr && /^New Year’s Eve Gala\s*Gift/.test(ed.card.trim()) && /Yours/.test(ed.card), ed);
  check(`${tag}: the pop-up gone under the office`, !(await shown()));
  await sleep(1500);
  if (tag === 'desk') {
    await page.evaluate(() => { const b = document.querySelector('[data-ofc="t"][data-v="day"]'); if (b) b.click(); }); await sleep(1500);
    await page.screenshot({ path: path.join(OUT, 'ny27-office.png') });
    await page.evaluate(() => { const b = document.querySelector('[data-ofc="t"][data-v="night"]'); if (b) b.click(); }); await sleep(1500);
    await page.screenshot({ path: path.join(OUT, 'ny27-office-night.png') });
  }
  await page.click('#ofe-save'); await sleep(600);
  const kept = await page.evaluate(([L]) => { const d = window.__game.S.nation.ofc && window.__game.S.nation.ofc.d; return !!d && d.f === 'ballroom' && d.wp === 'confetti' && d.wc === 'champagne' && L.every(k => (d.p || []).some(q => q[0] === k)); }, [GALA]);
  check(`${tag}: saved, the whole Gala stays in the room`, kept, await page.evaluate(() => window.__game.S.nation.ofc));
  await page.evaluate(() => { const b = document.getElementById('ofc-close'); if (b) b.click(); }); await sleep(300);
  await page.keyboard.press('Escape'); await sleep(400);
  await sleep(2600);
  check(`${tag}: not again`, !(await shown()));

  /* everything worn: the map colour and border, the card pattern, the flag's pattern and emblem, the charge, the passport */
  await page.evaluate(() => { const G = window.__game, P = window.EDICTUM_PROBE.NY27P(), n = G.clone(G.S.nation);
    n.mapc = P.NY27_MC; n.cz = Object.assign({}, n.cz, { p: 'p-midnight', tb: 'tb-sparkler', a: { t: ['azure', 'or'], s: 'heater', d: 'plain', c: 'c-toast', on: 1 } });
    n.flag = Object.assign({}, n.flag, { p: 'fireworks', e: 'e-toast' }); n.pp = { g: { tint: 'pt-champagne', pat: 'pg-streamers', uv: 'pu-fireworks' }, s: { sh: 'ps-midnight' } };
    G.commit(n); G.render(); });
  await sleep(800);
  const w = await page.evaluate(() => { const P = window.EDICTUM_PROBE.NY27P(), n = window.__game.S.nation, c = P.cz(n), D = P.ppDesign(n);
    const fl = P.flagSVG(n.flag, ''), land = P.ctgLandSVG(n, { mini: 1, tb: 'tb-sparkler' }), uv = P.ppUVSVG(n, 2), st = P.ppStampBody({ sh: 'ps-midnight', bd: 'pb-double', ink: 'pi-gold', t1: n.name, nm: n.name }, Date.now(), 'tny', false);
    return { col: P.nationColor(n), p: c.p, tb: c.tb, ac: c.a && c.a.c, fp: n.flag.p, fe: n.flag.e, g: D.g, sh: D.s.sh,
      clean: ![fl, land, uv, st, P.czPatSVG('p-midnight', 3), P.czCharge('toast', '#fff', '#000'), P.czEmblemSVG('e-toast', 150, 100, 40, '#fff')].some(s => !s || /NaN|undefined/.test(s)),
      land: /#ff3fa4/.test(land) && /#fffbe6/.test(land), uv: /#59e0ff|#ff6ad5|#c6ff5c/.test(uv), clock: (P.czPatSVG('p-midnight', 3).match(/<text /g) || []).length }; });
  check(`${tag}: Firework Pink on the map, the Sparkler border, the Stroke of Midnight`, w.col === '#FF3FA4' && w.tb === 'tb-sparkler' && w.p === 'p-midnight', w);
  check(`${tag}: the flutes on the arms and the flag, the Fireworks pattern kept`, w.ac === 'c-toast' && w.fe === 'e-toast' && w.fp === 'fireworks', w);
  check(`${tag}: the passport's Midnight stamp, Champagne pages, Streamers and the Fireworks UV mark`, w.sh === 'ps-midnight' && w.g.tint === 'pt-champagne' && w.g.pat === 'pg-streamers' && w.g.uv === 'pu-fireworks', w);
  check(`${tag}: every drawing clean`, w.clean && w.land && w.uv && w.clock === 12, w);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(1800);
  if (tag === 'desk') await page.screenshot({ path: path.join(OUT, 'ny27-map.png') });
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(1500);
  if (tag === 'desk') await page.screenshot({ path: path.join(OUT, 'ny27-customise.png') });

  /* February, a nation that never opened a box: no pop-up, and none of it held or worn */
  /* the clock first: the game looks every two seconds, and a nation without the gift in what is still January is rightly
     shown it; the pop-up then stayed open into the checks below (CI, 23 Dec 2026, twice) */
  await at(T(2027, 1, 1, 0, 0, 30));
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.ny27; G.commit(n); G.render(); });
  await sleep(2600);
  check(`${tag}: no pop-up after January for a nation that opened nothing`, !(await shown()));
  const gone = await page.evaluate(([A]) => { const P = window.EDICTUM_PROBE.NY27P(), n = window.__game.S.nation, u = P.unlocksOf(n), c = P.cz(n), D = P.ppDesign(n);
    return { u: A.filter(id => u.has(id)), vouched: A.filter(id => ((n.cz && n.cz.u) || []).includes(id)), col: P.nationColor(n), tb: c.tb, p: c.p, ac: c.a && c.a.c, sh: D.s.sh, uv: D.g.uv, ofc: P.ofcHasSet(n, 'newyear') }; }, [ALL]);
  /* (the flag's emblem goes when the record is next read, as every emblem not vouched for in cz.u does) */
  check(`${tag}: without the boxes, nothing of it is held or worn`, gone.u.length === 0 && gone.vouched.length === 0 && gone.col !== '#FF3FA4' && gone.tb !== 'tb-sparkler' && gone.p !== 'p-midnight'
    && gone.ac !== 'c-toast' && gone.sh !== 'ps-midnight' && gone.uv === 'pu-rosette' && !gone.ofc, gone);
  /* a nation without an office, in the middle of January: the box says the set waits for one, and the link stays away */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.ofc; G.commit(n); G.render(); });
  await at(T(2027, 0, 15, 12));
  check(`${tag}: in mid-January it shows at the next visit`, await until(shown, 6000));
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.NY27P(); for (const k of [1, 2, 4, 8, 16]) P.ny27OpenBox(k); });
  const no = await page.evaluate(() => ({ hint: (document.querySelector('#ny27 .m500-noofc') || {}).textContent || '', of: document.getElementById('ny27-of').hidden }));
  check(`${tag}: it says the Gala waits for an office, and offers no office link`, /no office yet/.test(no.hint) && no.of === true, no);
  await page.keyboard.press('Escape'); await sleep(300);
  check(`${tag}: Escape closes it`, !(await shown()));
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);

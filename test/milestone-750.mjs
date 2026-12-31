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

// The 750-nation gift: once Edictum has 750 nations, each of the first seven hundred and fifty sees a pop-up with three
// boxes: 300 of every material; 7 gold bars; and the Diamond regalia (the Brilliant shield, the Cut diamond charge and
// flag emblem, the Facets flag pattern, the Diamond frame, the Canary and Ice Blue map colours, and the epithet "of the
// Seven Hundred and Fifty"). The counts are set by hand here (no Firestore in this test): M750.tot all nations,
// M750.after those founded after this one.
//   python3 build.py && node test/milestone-750.mjs
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const CANARY = '#FFE23B', ICE = '#7FDBE6';
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_M750 = 1; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Septingenta'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.M750P);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded after the 50-player cut, so only this gift is due (the earlier gifts are never counted here) */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.UTC(2026, 11, 1, 9, 30); n.stock = { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }; n.stockAt = Date.now(); G.commit(n); G.render(); });
  const set = (tot, after) => page.evaluate(([tot, after]) => { const P = window.EDICTUM_PROBE.M750P(), n = window.__game.S.nation; Object.assign(P.M750, { tot, after, f: Math.floor(n.founded), later: false }); }, [tot, after]);
  const shown = () => page.evaluate(() => !!document.getElementById('m750'));
  const held = () => page.evaluate(([C, I]) => { const P = window.EDICTUM_PROBE.M750P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M750_U.filter(id => u.has(id)), sh: P.czShOk(n, 'brilliant'), mc: [P.ctgMcOk(n, C), P.ctgMcOk(n, I)], gold: P.rareNow(n, 'gold'), fp: P.flagNorm({ p: 'facets', c: ['#C8102E', '#FFFFFF', '#152450'], e: 'none' }, n).p }; }, [CANARY, ICE]);

  await sleep(2600);
  check(`${tag}: no pop-up before any count`, !(await shown()));
  await set(749, null); await sleep(2600);
  check(`${tag}: no pop-up at 749 nations`, !(await shown()));
  await set(800, 40); await sleep(2600);
  check(`${tag}: no pop-up for the 760th nation of 800`, !(await shown()));
  const locked = await held();
  check(`${tag}: nothing held before: no unlocks, no shield, no map colours, no gold, the pattern falls back`, locked.u.length === 0 && !locked.sh && !locked.mc[0] && !locked.mc[1] && locked.gold === 0 && locked.fp === 'per-saltire', locked);

  await set(750, 0);
  check(`${tag}: pop-up shows for the 750th nation`, await until(shown, 6000));
  const ui = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#m750 .m100-gift .m50-box')].map(b => b.id), h: document.getElementById('m750-h').textContent,
    focus: document.activeElement && document.activeElement.id, ok: document.getElementById('m750-ok').hidden, say: document.getElementById('m750-say').textContent,
    names: [...document.querySelectorAll('#m750 .m100-n')].map(p => p.textContent), reg: document.querySelectorAll('#m750-g4 .m750-reg li').length,
    regN: [...document.querySelectorAll('#m750-g4 .m750-reg li b')].map(b => b.textContent),
    bars: document.querySelectorAll('#m750-g2 .m750-au path[fill="url(#m750au)"]').length, sup: document.querySelectorAll('#m750-g1 .m100-list li').length,
    over: (() => { const d = document.querySelector('#m750 .m50').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 0.5; })() }));
  check(`${tag}: three boxes, a heading and the first box focused`, ui.boxes.join() === 'm750-box1,m750-box2,m750-box4' && /750 nations milestone reached/.test(ui.h) && ui.focus === 'm750-box1', ui);
  check(`${tag}: supplies, gold bars and the Diamond regalia`, ui.names.join('|') === 'Supplies|Gold bars|Diamond regalia', ui);
  check(`${tag}: five materials, seven bars drawn, seven rows of regalia`, ui.sup === 5 && ui.bars === 7 && ui.reg === 7
    && ui.regN.join('|') === 'Brilliant|Cut diamond|Facets|Diamond|Canary|Ice Blue|of the Seven Hundred and Fifty', ui);
  check(`${tag}: Collect waits until all are open`, ui.ok === true && /Click a box/.test(ui.say), ui);
  check(`${tag}: the dialog fits the screen`, ui.over, ui);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `m750-${tag}-closed.png`) });

  /* the first box: supplies, nothing else */
  await page.click('#m750-box1'); await sleep(900);
  const a = await page.evaluate(() => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.M750P(); return { m: n.m750, st: n.stock, xs: P.xsMax(n), gold: P.rareNow(n, 'gold'),
    say: document.getElementById('m750-say').textContent, ok: document.getElementById('m750-ok').hidden, focus: document.activeElement && document.activeElement.id }; });
  check(`${tag}: box 1 sets bit 1`, a.m === 1, a);
  check(`${tag}: box 1 gives +300 of each material`, RES.every(r => Math.floor(a.st[r]) >= 310 && a.st[r] < 450), a.st);
  check(`${tag}: and no gold with it`, a.gold === 0, a);
  check(`${tag}: the stock may stay over the limit by 300`, a.xs >= 300, a.xs);
  check(`${tag}: two boxes to go`, /2 more boxes/.test(a.say) && a.ok === true, a);
  check(`${tag}: focus moves to the next box`, a.focus === 'm750-box2', a);
  /* closing with boxes still shut brings it back */
  await page.click('#m750-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { window.EDICTUM_PROBE.M750P().M750.later = false; });
  check(`${tag}: it comes back with two boxes still to open`, await until(shown, 6000));
  const back = await page.evaluate(() => [1, 2, 4].map(k => document.getElementById('m750-g' + k).classList.contains('open')));
  check(`${tag}: box 1 shown open, 2 and 3 shut`, back.join() === 'true,false,false', back);
  /* the second: seven gold bars (income keeps adding meanwhile, so the stock is compared just before and after) */
  const before = await page.evaluate(() => window.__game.S.nation.stock);
  await page.click('#m750-box2'); await sleep(900);
  const c2 = await page.evaluate(() => { const n = window.__game.S.nation; return { m: n.m750, st: n.stock, au: n.au, go: document.getElementById('m750-go').hidden }; });
  const h2 = await held();
  check(`${tag}: box 2 sets bit 2 and gives seven gold bars`, c2.m === 3 && Math.round(h2.gold) === 7 && !!c2.au && Math.round(c2.au.v) === 7, { c2, h2 });
  check(`${tag}: box 2 adds no materials and no regalia`, RES.every(r => c2.st[r] - before[r] < 50) && h2.u.length === 0 && !h2.sh && c2.go, { before, c2, h2 });
  /* the third: the Diamond regalia */
  await page.click('#m750-box4'); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `m750-${tag}-open.png`) });
  if (tag === 'desk') await page.locator('#m750 .m50').screenshot({ path: path.join(OUT, 'm750-dialog.png') }).catch(() => {});
  if (tag === 'phone') await page.locator('#m750 .m50').screenshot({ path: path.join(OUT, 'm750-dialog-phone.png') }).catch(() => {});
  const d = await page.evaluate(() => ({ m: window.__game.S.nation.m750, ok: document.getElementById('m750-ok').hidden, later: document.getElementById('m750-later').hidden, go: document.getElementById('m750-go').hidden,
    say: document.getElementById('m750-say').textContent, focus: document.activeElement && document.activeElement.id }));
  const h4 = await held();
  check(`${tag}: box 3 sets bit 4 and holds the regalia: five unlocks, the shield and both map colours`, d.m === 7 && h4.u.length === 5 && h4.sh && h4.mc.every(Boolean) && h4.fp === 'facets', { d, h4 });
  check(`${tag}: Collect and the Customise link show, Later goes`, !d.ok && !d.go && d.later && /All three gifts/.test(d.say) && d.focus === 'm750-ok', d);
  const c0 = await page.evaluate(() => window.__game.S.nation.stock);
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.M750P(); for (const k of [1, 2, 4]) P.m750Open(k); }); await sleep(300);
  const c = await page.evaluate(() => ({ st: window.__game.S.nation.stock, gold: window.EDICTUM_PROBE.M750P().rareNow(window.__game.S.nation, 'gold') }));
  check(`${tag}: opening again gives nothing more`, RES.every(r => c.st[r] - c0[r] < 50) && Math.round(c.gold) === 7, { c0, c });
  await page.click('#m750-ok'); await sleep(400);
  check(`${tag}: Collect closes it`, !(await shown()));
  await sleep(2600);
  check(`${tag}: not again`, !(await shown()));
  check(`${tag}: m750 kept when the record is normalised`, await page.evaluate(() => window.__game.S.nation.m750 === 7));

  /* Customise: the frame and the epithet; the map colours in the Map section, one of them worn */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
  /* a piece is chosen in the picker of its kind (docs/customise.md) */
  const pick = (sec, id) => page.evaluate(async ([sec, id]) => { const z = ms => new Promise(r => setTimeout(r, ms)), on = s => { const b = document.querySelector(s); if (b) b.click(); }; on(`[data-act="cz-sec"][data-v="${sec}"]`); await z(600); on('#cz-kr-' + id.split('-')[1]); await z(300);
    const e = document.getElementById(id), ok = !!e && !e.classList.contains('locked'); if (ok) e.click(); await z(200); on('[data-act="cz-pk-x"]'); return ok; }, [sec, id]);
  const pk = { f: await pick('b', 'cz-f-f-diamond') }; await sleep(400);
  pk.t = await pick('t', 'cz-t-t-dccl'); await sleep(400);
  const cz = await page.evaluate(() => { const c = window.__game.S.nation.cz || {}; return { f: c.f, t: c.t }; });
  check(`${tag}: the Diamond frame and the epithet can be chosen`, pk.f && pk.t && cz.f === 'f-diamond' && cz.t === 't-dccl', { pk, cz });
  await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="g"]'); if (b) b.click(); }); await sleep(600);
  const sw = await page.evaluate(([C, I]) => [C, I].map(c => { const b = document.querySelector(`#cz-sec-g [data-act="mlk-mc"][data-val="${c}"]`); return b ? b.getAttribute('aria-label') : ''; }), [CANARY, ICE]);
  check(`${tag}: both map colours are offered in Customise › Map, named as the gift's`, /Canary, a gift for 750 nations/.test(sw[0]) && /Ice Blue, a gift for 750 nations/.test(sw[1]), sw);
  await page.evaluate(([C]) => { const b = document.querySelector(`#cz-sec-g [data-act="mlk-mc"][data-val="${C}"]`); if (b) b.click(); }, [CANARY]);
  check(`${tag}: Canary can be worn, and the land takes it`, await until(() => page.evaluate(([C]) => { const n = window.__game.S.nation; return n.mapc === C && window.EDICTUM_PROBE.M750P().nationColor(n) === C; }, [CANARY]), 4000),
    await page.evaluate(() => window.__game.S.nation.mapc));
  /* Settings offers them too (its colour row draws them with m750McSw), and not before the box was open */
  const sg = await page.evaluate(([C, I]) => { const P = window.EDICTUM_PROBE.M750P(), n = window.__game.S.nation, h = P.m750McSw(n, { mapc: C }), none = P.m750McSw({ ...n, m750: 3 }, { mapc: '' });
    return { c: h.includes(`data-val="${C}" aria-pressed="true"`), i: h.includes(`data-val="${I}"`), named: /Canary, a gift for 750 nations/.test(h) && /Ice Blue, a gift for 750 nations/.test(h), none }; }, [CANARY, ICE]);
  check(`${tag}: Settings lists both map colours, the worn one pressed, none before the box`, sg.c && sg.i && sg.named && sg.none === '', sg);

  /* the Arms Studio: the Brilliant shield and the Cut diamond charge */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(700);
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  const tile = await until(() => page.evaluate(() => { const b = document.querySelector('#as-s-brilliant'); return b ? (b.classList.contains('lk') ? 'locked' : 'open') : null; }), 6000);
  check(`${tag}: the Arms Studio offers the Brilliant shield, open`, tile === 'open', tile);
  if (tile === 'open') await page.click('#as-s-brilliant');
  await page.evaluate(() => { const b = document.querySelector('[data-ars="tab"][data-v="charges"]'); if (b) b.click(); }); await sleep(400);
  const ch = await page.evaluate(() => { const b = document.getElementById('as-c-c-gem'); if (!b) return { tile: false }; const lk = b.classList.contains('lk'); if (!lk) b.click(); return { tile: true, lk, label: b.getAttribute('aria-label') }; });
  check(`${tag}: the Cut diamond is among the charges, open`, ch.tile && !ch.lk, ch);
  await sleep(300);
  if (tag === 'desk') await page.locator('#as-cv').screenshot({ path: path.join(OUT, 'm750-arms.png') }).catch(() => {});
  await page.click('#as-save').catch(() => {});
  const arms = await until(() => page.evaluate(() => { const a = (window.__game.S.nation.cz || {}).a; return a && a.s === 'brilliant' && a.c === 'c-gem' ? a : null; }), 4000);
  check(`${tag}: saved, the arms carry the Brilliant shield and the Cut diamond`, !!arms, await page.evaluate(() => (window.__game.S.nation.cz || {}).a));
  await page.keyboard.press('Escape'); await sleep(400);

  /* the Flag Studio: the Facets pattern and the Cut diamond emblem */
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.fst = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return e && !e.hidden && !!e.querySelector('.fs-flag svg'); }), 8000);
  const findTile = async id => { for (const t of ['style', 'charges', 'var', 'colour', 'stripes', 'words']) { await page.evaluate(t => { const b = document.querySelector(`#fg-st [data-fst="tab"][data-v="${t}"]`); if (b) b.click(); }, t); await sleep(250);
    if (await page.evaluate(id => !!document.querySelector('#fg-st #' + id), id)) return true; } return false; };
  const fp = await findTile('c-p-facets');
  if (fp) await page.click('#fg-st #c-p-facets');
  const fe = await findTile('c-e-e-gem');
  if (fe) await page.click('#fg-st #c-e-e-gem');
  const dr = await page.evaluate(() => { const f = window.__game.S.czFlag || {}; return { p: f.p, e: f.e }; });
  check(`${tag}: the Flag Studio offers the Facets pattern and the Cut diamond emblem`, fp && fe && dr.p === 'facets' && dr.e === 'e-gem', { fp, fe, dr });
  if (tag === 'desk') await page.locator('#fg-st .fs-flag').first().screenshot({ path: path.join(OUT, 'm750-flag.png') }).catch(() => {});
  await page.click('#fg-st [data-fst="save"]').catch(() => {});
  const fl = await until(() => page.evaluate(() => { const n = window.__game.S.nation, f = n.flag, u = (n.cz || {}).u || []; return f.p === 'facets' && f.e === 'e-gem' && u.includes('fp-facets') ? { p: f.p, e: f.e, u } : null; }), 4000);
  check(`${tag}: saved, the flag flies Facets and the Cut diamond, vouched for in cz.u`, !!fl, await page.evaluate(() => ({ f: window.__game.S.nation.flag, u: (window.__game.S.nation.cz || {}).u })));
  await page.keyboard.press('Escape'); await sleep(400);
  const art = await page.evaluate(() => { const P = window.EDICTUM_PROBE.M750P(), n = window.__game.S.nation, s = P.flagSVG(n.flag, '');
    return { star: s.includes(P.M750_FG.star.slice(0, 30)), gem: /M32,20H68L90,40L50,88L10,40Z/.test(s), fr: />DCCL</.test(P.czFrameArt('f-diamond', 228, 'x')[0]), sh: P.czShieldPath('brilliant').startsWith('M30,5H70') }; });
  check(`${tag}: the flag draws the star of facets and the diamond, the frame its plaque, the shield its outline`, art.star && art.gem && art.fr && art.sh, art);
  if (tag === 'desk') {
    await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
    await page.screenshot({ path: path.join(OUT, 'm750-customise.png') });
  }

  /* another nation, founded later: the 751st of 751 never sees it, and holds nothing (a shield already worn is kept) */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.m750; n.founded = Date.UTC(2026, 11, 30); G.commit(n); G.render(); });
  await set(751, 0); await sleep(2600);
  check(`${tag}: the 751st nation gets no pop-up`, !(await shown()));
  const gone = await page.evaluate(([C]) => { const P = window.EDICTUM_PROBE.M750P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M750_U.filter(id => u.has(id)), mc: P.ctgMcOk(n, C), col: P.nationColor(n), fp: P.flagNorm(n.flag, n).p }; }, [CANARY]);
  check(`${tag}: and loses the unlocks, the map colours and the pattern with the record`, gone.u.length === 0 && !gone.mc && gone.col !== CANARY && gone.fp === 'per-saltire', gone);
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);

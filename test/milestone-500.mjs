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

// The 500-nation gift: once Edictum has 500 nations, each of the first five hundred sees a pop-up with three boxes:
// 250 of every material; the Quingenary regalia (the Quingenti pattern, the Malachite frame, the Malachite seal, the
// epithet "of the Five Hundred"); and the Winter Lodge, a complete winter office for Redecorate. The counts are set by
// hand here (no Firestore in this test): M500.tot all nations, M500.after those founded after this one.
//   python3 build.py && node test/milestone-500.mjs
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const LODGE = ['c_snowflake', 's_sleigh', 'd_icedesk', 'l_icelamp', 'm_winterfir'];
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_M500 = 1; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Quingenta'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.M500P);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded after the 50-player cut, so only this gift is due (the earlier gifts are never counted here); with an office */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.UTC(2026, 11, 1, 9, 30); n.stock = { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }; n.stockAt = Date.now(); n.ofc = { r: 'oval', t: Date.now() - 864e5 }; G.commit(n); G.render(); });
  const set = (tot, after) => page.evaluate(([tot, after]) => { const P = window.EDICTUM_PROBE.M500P(), n = window.__game.S.nation; Object.assign(P.M500, { tot, after, f: Math.floor(n.founded), later: false }); }, [tot, after]);
  const shown = () => page.evaluate(() => !!document.getElementById('m500'));
  const held = () => page.evaluate(() => { const P = window.EDICTUM_PROBE.M500P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M500_U.filter(id => u.has(id)), ofc: P.ofcHasSet(n, 'winter'), gold: P.rareNow(n, 'gold') }; });

  await sleep(2600);
  check(`${tag}: no pop-up before any count`, !(await shown()));
  await set(499, null); await sleep(2600);
  check(`${tag}: no pop-up at 499 nations`, !(await shown()));
  await set(530, 20); await sleep(2600);
  check(`${tag}: no pop-up for the 510th nation of 530`, !(await shown()));
  const locked = await held();
  check(`${tag}: nothing held before`, locked.u.length === 0 && !locked.ofc && locked.gold === 0, locked);

  await set(500, 0);
  check(`${tag}: pop-up shows for the 500th nation`, await until(shown, 6000));
  const ui = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#m500 .m100-gift .m50-box')].map(b => b.id), h: document.getElementById('m500-h').textContent,
    focus: document.activeElement && document.activeElement.id, ok: document.getElementById('m500-ok').hidden, say: document.getElementById('m500-say').textContent,
    names: [...document.querySelectorAll('#m500 .m100-n')].map(p => p.textContent), reg: document.querySelectorAll('#m500-g2 .m200-reg li').length,
    ofc: document.querySelectorAll('#m500-g4 .m500-ofc li').length, ofcImg: document.querySelectorAll('#m500-g4 .m500-ofc li img').length,
    sup: document.querySelectorAll('#m500-g1 .m100-list li').length, noofc: !!document.querySelector('#m500 .m500-noofc'),
    over: (() => { const d = document.querySelector('#m500 .m50').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 0.5; })() }));
  check(`${tag}: three boxes, a heading and the first box focused`, ui.boxes.join() === 'm500-box1,m500-box2,m500-box4' && /500 nations milestone reached/.test(ui.h) && ui.focus === 'm500-box1', ui);
  check(`${tag}: supplies, the regalia and the Winter Lodge`, ui.names.join('|') === 'Supplies|Quingenary regalia|The Winter Lodge', ui);
  check(`${tag}: five materials, no gold, four pieces of regalia, the eight parts of the Winter Lodge`, ui.sup === 5 && ui.reg === 4 && ui.ofc === 8 && ui.ofcImg === 6 && !ui.noofc, ui);
  check(`${tag}: Collect waits until all are open`, ui.ok === true && /Click a box/.test(ui.say), ui);
  check(`${tag}: the dialog fits the screen`, ui.over, ui);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `m500-${tag}-closed.png`) });

  /* the first box: supplies, nothing else */
  await page.click('#m500-box1'); await sleep(900);
  const a = await page.evaluate(() => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.M500P(); return { m: n.m500, st: n.stock, xs: P.xsMax(n), gold: P.rareNow(n, 'gold'),
    say: document.getElementById('m500-say').textContent, ok: document.getElementById('m500-ok').hidden, focus: document.activeElement && document.activeElement.id }; });
  check(`${tag}: box 1 sets bit 1`, a.m === 1, a);
  check(`${tag}: box 1 gives +250 of each material`, RES.every(r => Math.floor(a.st[r]) >= 260 && a.st[r] < 400), a.st);
  check(`${tag}: and no gold this time`, a.gold === 0, a);
  check(`${tag}: the stock may stay over the limit by 250`, a.xs >= 250, a.xs);
  check(`${tag}: two boxes to go`, /2 more boxes/.test(a.say) && a.ok === true, a);
  check(`${tag}: focus moves to the next box`, a.focus === 'm500-box2', a);
  /* closing with boxes still shut brings it back */
  await page.click('#m500-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { window.EDICTUM_PROBE.M500P().M500.later = false; });
  check(`${tag}: it comes back with two boxes still to open`, await until(shown, 6000));
  const back = await page.evaluate(() => [1, 2, 4].map(k => document.getElementById('m500-g' + k).classList.contains('open')));
  check(`${tag}: box 1 shown open, 2 and 3 shut`, back.join() === 'true,false,false', back);
  /* the Winter Lodge is locked until the third box */
  const lk = await until(() => page.evaluate(([L]) => { const P = window.EDICTUM_PROBE.M500P(), J = P.ofcDecGet(), n = window.__game.S.nation; return J && J.set.winter && L.map(k => J.cat[k] && J.cat[k].lock === 'winter' && P.ofcLk(n, J.cat[k])).concat([P.ofcLk(n, J.floor.frozenpond), P.ofcLk(n, J.paper.snowflakes), P.ofcLk(n, J.paint.glacier)]); }, [LODGE]), 8000);
  check(`${tag}: the Winter Lodge's eight parts are in the catalogue and locked before`, Array.isArray(lk) && lk.length === 8 && lk.every(Boolean), lk);
  /* the second: the regalia (income keeps adding meanwhile, so the stock is compared just before and after) */
  const before = await page.evaluate(() => window.__game.S.nation.stock);
  await page.click('#m500-box2'); await sleep(900);
  const c2 = await page.evaluate(() => { const n = window.__game.S.nation; return { m: n.m500, st: n.stock, go: document.getElementById('m500-go').hidden }; });
  const h2 = await held();
  check(`${tag}: box 2 sets bit 2 and holds the four pieces of regalia`, c2.m === 3 && h2.u.length === 4 && !c2.go && !h2.ofc, { c2, h2 });
  check(`${tag}: box 2 adds no materials`, RES.every(r => c2.st[r] - before[r] < 50), { before, after: c2.st });
  /* the third: the Winter Lodge */
  await page.click('#m500-box4'); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `m500-${tag}-open.png`) });
  if (tag === 'desk') await page.locator('#m500 .m50').screenshot({ path: path.join(OUT, 'm500-dialog.png') }).catch(() => {});
  const d = await page.evaluate(([L]) => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.M500P(), J = P.ofcDecGet(); return { m: n.m500, lk: L.map(k => P.ofcLk(n, J.cat[k])), has: P.ofcHasSet(n, 'winter'),
    ok: document.getElementById('m500-ok').hidden, later: document.getElementById('m500-later').hidden, of: document.getElementById('m500-of').hidden, ofT: document.getElementById('m500-of').textContent,
    say: document.getElementById('m500-say').textContent, focus: document.activeElement && document.activeElement.id }; }, [LODGE]);
  check(`${tag}: box 3 sets bit 4 and opens the Winter Lodge`, d.m === 7 && d.has && d.lk.every(x => !x), d);
  check(`${tag}: Collect and both links show, Later goes`, !d.ok && !d.of && d.later && /All three gifts/.test(d.say) && d.focus === 'm500-ok' && /Winter Lodge/.test(d.ofT), d);
  const c0 = await page.evaluate(() => window.__game.S.nation.stock);
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.M500P(); for (const k of [1, 2, 4]) P.m500Open(k); });
  const c = await page.evaluate(() => window.__game.S.nation.stock);
  check(`${tag}: opening again gives nothing more`, RES.every(r => c[r] - c0[r] < 50), { c0, c });
  /* the office link: Redecorate, furnished with the Winter Lodge, nothing left to try on */
  await page.click('#m500-of');
  const ed = await until(() => page.evaluate(() => { const O = window.EDICTUM_PROBE.OFE().OFE; if (!O.on || !document.getElementById('ofe-pic')) return null;
    return { tab: O.tab, f: O.d.f, wp: O.d.wp, wc: O.d.wc, p: O.d.p.map(q => q.k), tr: !!document.querySelector('.ofe-try'), card: (document.querySelector('.ofe-setc') || {}).textContent || '' }; }), 12000);
  check(`${tag}: the link opens Redecorate furnished with the Winter Lodge`, !!ed && ed.f === 'frozenpond' && ed.wp === 'snowflakes' && ed.wc === 'glacier' && LODGE.every(k => ed.p.includes(k)), ed);
  check(`${tag}: on the Sets tab, the Winter Lodge first and the nation's, nothing tried on`, !!ed && ed.tab === 'sets' && !ed.tr && /^Winter Lodge\s*Gift/.test(ed.card.trim()) && /Yours/.test(ed.card), ed);
  check(`${tag}: m500 not shown under the office`, !(await shown()));
  await sleep(1500);
  if (tag === 'desk') {
    await page.evaluate(() => { const b = document.querySelector('[data-ofc="t"][data-v="day"]'); if (b) b.click(); }); await sleep(1500);
    await page.screenshot({ path: path.join(OUT, 'm500-office.png') });
    await page.evaluate(() => { const b = document.querySelector('[data-ofc="t"][data-v="night"]'); if (b) b.click(); }); await sleep(1500);
    await page.screenshot({ path: path.join(OUT, 'm500-office-night.png') });
  }
  await page.click('#ofe-save'); await sleep(600);
  const kept = await page.evaluate(([L]) => { const d = window.__game.S.nation.ofc && window.__game.S.nation.ofc.d; return !!d && d.f === 'frozenpond' && d.wp === 'snowflakes' && d.wc === 'glacier' && L.every(k => (d.p || []).some(q => q[0] === k)); }, [LODGE]);
  check(`${tag}: saved, the whole Winter Lodge stays in the room`, kept, await page.evaluate(() => window.__game.S.nation.ofc));
  await page.evaluate(() => { const b = document.getElementById('ofc-close'); if (b) b.click(); }); await sleep(300);
  await page.keyboard.press('Escape'); await sleep(400);
  check(`${tag}: the office closes`, await until(() => page.evaluate(() => { const el = document.getElementById('ofc-st'); return !el || el.hidden; }), 4000));
  await sleep(2600);
  check(`${tag}: not again`, !(await shown()));
  check(`${tag}: m500 kept when the record is normalised`, await page.evaluate(() => window.__game.S.nation.m500 === 7));

  /* the regalia in Customise: pattern, frame, epithet and seal */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
  await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="b"]'); if (b) b.click(); }); await sleep(700);
  const ban = await page.evaluate(() => { const p = document.getElementById('cz-p-p-quingenti'), f = document.getElementById('cz-f-f-malachite');
    return { p: p ? !p.classList.contains('locked') && !!p.querySelector('svg.czp circle') : null, f: f ? !f.classList.contains('locked') : null }; });
  check(`${tag}: Quingenti pattern usable in Customise › Banner`, !!ban.p, ban);
  if (ban.p) { await page.click('#cz-p-p-quingenti'); await sleep(400); }
  if (ban.f) { await page.click('#cz-f-f-malachite'); await sleep(400); }
  const pick = (sec, id) => page.evaluate(([sec, id]) => { const b = document.querySelector(`[data-act="cz-sec"][data-v="${sec}"]`); if (b) b.click(); return new Promise(r => setTimeout(() => { const e = document.getElementById(id); if (e && !e.classList.contains('locked')) { e.click(); r(true); } else r(false); }, 600)); }, [sec, id]);
  ban.t = await pick('t', 'cz-t-t-quingenti');
  ban.st = await pick('s', 'cz-st-s-malachite'); await sleep(400);
  const cz = await page.evaluate(() => { const c = window.__game.S.nation.cz || {}; return { p: c.p, f: c.f, t: c.t, st: c.st, u: c.u || [] }; });
  check(`${tag}: the pattern can be chosen and is vouched for in cz.u`, cz.p === 'p-quingenti' && cz.u.includes('p-quingenti'), cz);
  check(`${tag}: the frame, the epithet and the seal can be chosen`, ban.f && ban.t && ban.st && cz.f === 'f-malachite' && cz.t === 't-quingenti' && cz.st === 's-malachite', { ban, cz });
  if (tag === 'desk') {
    await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="b"]'); if (b) b.click(); }); await sleep(600);
    await page.locator('#cz-p-p-quingenti').screenshot({ path: path.join(OUT, 'm500-pattern.png') }).catch(() => {});
  }
  const art = await page.evaluate(() => { const P = window.EDICTUM_PROBE.M500P(), n = window.__game.S.nation;
    return { st: /ONE OF THE FIVE HUNDRED/.test(P.czStampArt('s-malachite', n)), fr: P.czFrameArt('f-malachite', 228, 'x')[0].length > 200 && />D</.test(P.czFrameArt('f-malachite', 228, 'x')[0]), pat: (P.czPatSVG('p-quingenti', 1).match(/<circle/g) || []).length >= 503 }; });
  check(`${tag}: the seal, the frame and the pattern's five hundred dots are drawn`, art.st && art.fr && art.pat, art);

  /* another nation, founded later: the 501st of 501 never sees it, and holds nothing */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.m500; n.founded = Date.UTC(2026, 11, 30); G.commit(n); G.render(); });
  await set(501, 0); await sleep(2600);
  check(`${tag}: the 501st nation gets no pop-up`, !(await shown()));
  check(`${tag}: and loses the unlocks and the Winter Lodge with the record`, await page.evaluate(() => { const P = window.EDICTUM_PROBE.M500P(), n = window.__game.S.nation, u = P.unlocksOf(n); return P.M500_U.every(id => !u.has(id)) && !P.ofcHasSet(n, 'winter'); }));
  /* a nation of the five hundred without an office: the box says the set waits for one, and the link stays away */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.ofc; n.founded = Date.UTC(2026, 11, 1, 9, 30); G.commit(n); G.render(); });
  await set(500, 0);
  check(`${tag}: a nation without an office sees the pop-up too`, await until(shown, 6000));
  const no = await page.evaluate(() => ({ hint: (document.querySelector('#m500 .m500-noofc') || {}).textContent || '' }));
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.M500P(); for (const k of [1, 2, 4]) P.m500Open(k); });
  no.of = await page.evaluate(() => document.getElementById('m500-of').hidden);
  check(`${tag}: it says the Winter Lodge waits for an office, and offers no office link`, /no office yet/.test(no.hint) && no.of === true, no);
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);

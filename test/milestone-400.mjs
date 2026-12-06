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

// The 400-nation gift: once Edictum has 400 nations, each of the first four hundred sees a pop-up with four boxes:
// 400 of every material and 2 gold bars; the silver achievement I Was Here at 400; the Quadringenary regalia (the
// Quadringenti pattern, the Lapis frame, the Lapis seal, the epithet "of the Four Hundred"); and an office pack of five
// pieces for Redecorate. The counts are set by hand here (no Firestore in this test): M400.tot all nations, M400.after
// those founded after this one.
//   python3 build.py && node test/milestone-400.mjs
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_M400 = 1; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Quadringa'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded after the 50-player cut, so only this gift is due (the earlier gifts are never counted here); with an office */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.UTC(2026, 11, 1, 9, 30); n.stock = { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }; n.stockAt = Date.now(); n.ofc = { r: 'oval', t: Date.now() - 864e5 }; G.commit(n); G.render(); });
  const set = (tot, after) => page.evaluate(([tot, after]) => { const P = window.__game.M400P(), n = window.__game.S.nation; Object.assign(P.M400, { tot, after, f: Math.floor(n.founded), later: false }); }, [tot, after]);
  const shown = () => page.evaluate(() => !!document.getElementById('m400'));
  const held = () => page.evaluate(() => { const P = window.__game.M400P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M400_U.filter(id => u.has(id)), ofc: P.ofcM4Has(n), gold: P.rareNow(n, 'gold'), ach: !!(n.ach && n.ach['odd-here400']) }; });

  await sleep(2600);
  check(`${tag}: no pop-up before any count`, !(await shown()));
  await set(399, null); await sleep(2600);
  check(`${tag}: no pop-up at 399 nations`, !(await shown()));
  await set(430, 20); await sleep(2600);
  check(`${tag}: no pop-up for the 410th nation of 430`, !(await shown()));
  const locked = await held();
  check(`${tag}: nothing held before`, locked.u.length === 0 && !locked.ofc && !locked.ach && locked.gold === 0, locked);

  await set(400, 0);
  check(`${tag}: pop-up shows for the 400th nation`, await until(shown, 6000));
  const ui = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#m400 .m100-gift .m50-box')].map(b => b.id), h: document.getElementById('m400-h').textContent,
    focus: document.activeElement && document.activeElement.id, ok: document.getElementById('m400-ok').hidden, say: document.getElementById('m400-say').textContent,
    names: [...document.querySelectorAll('#m400 .m100-n')].map(p => p.textContent), reg: document.querySelectorAll('#m400-g4 .m200-reg li').length, ofc: document.querySelectorAll('#m400-g8 .m400-ofc li img').length,
    sup: document.querySelectorAll('#m400-g1 .m100-list li').length,
    over: (() => { const d = document.querySelector('#m400 .m50').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 0.5; })() }));
  check(`${tag}: four boxes, a heading and the first box focused`, ui.boxes.join() === 'm400-box1,m400-box2,m400-box4,m400-box8' && /400 nations milestone reached/.test(ui.h) && ui.focus === 'm400-box1', ui);
  check(`${tag}: supplies, the achievement, the regalia and the office pack`, ui.names.join('|') === 'Supplies|I Was Here at 400|Quadringenary regalia|Office pack', ui);
  check(`${tag}: five materials and gold, four pieces of regalia, five office pieces waiting`, ui.sup === 6 && ui.reg === 4 && ui.ofc === 5, ui);
  check(`${tag}: Collect waits until all are open`, ui.ok === true && /Click a box/.test(ui.say), ui);
  check(`${tag}: the dialog fits the screen`, ui.over, ui);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `m400-${tag}-closed.png`) });

  /* the first box: supplies and gold, nothing else */
  await page.click('#m400-box1'); await sleep(900);
  const a = await page.evaluate(() => { const n = window.__game.S.nation, P = window.__game.M400P(); return { m: n.m400, st: n.stock, xs: P.xsMax(n), au: n.au, gold: P.rareNow(n, 'gold'), ach: !!(n.ach && n.ach['odd-here400']),
    say: document.getElementById('m400-say').textContent, ok: document.getElementById('m400-ok').hidden, focus: document.activeElement && document.activeElement.id }; });
  check(`${tag}: box 1 sets bit 1`, a.m === 1, a);
  check(`${tag}: box 1 gives +400 of each material`, RES.every(r => Math.floor(a.st[r]) >= 410), a.st);
  check(`${tag}: and 2 gold bars`, a.gold === 2 && a.au && a.au.v === 2, a);
  check(`${tag}: the stock may stay over the limit by 400`, a.xs >= 400, a.xs);
  check(`${tag}: box 1 alone earns no achievement`, !a.ach && /3 more boxes/.test(a.say) && a.ok === true, a);
  check(`${tag}: focus moves to the next box`, a.focus === 'm400-box2', a);
  /* the second: the silver achievement */
  await page.click('#m400-box2'); await sleep(900);
  const b2 = await page.evaluate(() => { const n = window.__game.S.nation, P = window.__game.M400P(); return { m: n.m400, ach: !!(n.ach && n.ach['odd-here400']), tier: P.ACH_BY_ID['odd-here400'].t, name: P.ACH_BY_ID['odd-here400'].n,
    row: (document.querySelector('#m400-g2 .m400-ach') || {}).textContent || '', say: document.getElementById('m400-say').textContent }; });
  check(`${tag}: box 2 sets bit 2 and earns the silver I Was Here at 400`, b2.m === 3 && b2.ach && b2.tier === 's' && b2.name === 'I Was Here at 400' && /Silver achievement/.test(b2.row), b2);
  check(`${tag}: two boxes to go`, /2 more boxes/.test(b2.say), b2);
  /* closing with boxes still shut brings it back */
  await page.click('#m400-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { window.__game.M400P().M400.later = false; });
  check(`${tag}: it comes back with two boxes still to open`, await until(shown, 6000));
  const back = await page.evaluate(() => [1, 2, 4, 8].map(k => document.getElementById('m400-g' + k).classList.contains('open')));
  check(`${tag}: boxes 1 and 2 shown open, 3 and 4 shut`, back.join() === 'true,true,false,false', back);
  /* the office pieces are locked until the fourth box */
  const lk = await until(() => page.evaluate(() => { const P = window.__game.M400P(), J = P.ofcDecGet(), n = window.__game.S.nation; return J && Object.keys(P.OFC_M4).map(k => J.cat[k] && J.cat[k].m4 === 1 && P.ofcLk(n, J.cat[k])); }), 8000);
  check(`${tag}: the five office pieces are in the catalogue and locked before`, Array.isArray(lk) && lk.length === 5 && lk.every(Boolean), lk);
  /* the third: the regalia (income keeps adding meanwhile, so the stock is compared just before and after) */
  const before = await page.evaluate(() => window.__game.S.nation.stock);
  await page.click('#m400-box4'); await sleep(900);
  const c3 = await page.evaluate(() => { const n = window.__game.S.nation; return { m: n.m400, st: n.stock, go: document.getElementById('m400-go').hidden }; });
  const h3 = await held();
  check(`${tag}: box 3 sets bit 4 and holds the four pieces of regalia`, c3.m === 7 && h3.u.length === 4 && !c3.go && !h3.ofc, { c3, h3 });
  check(`${tag}: box 3 adds no materials`, RES.every(r => c3.st[r] - before[r] < 50), { before, after: c3.st });
  /* the fourth: the office pack */
  await page.click('#m400-box8'); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `m400-${tag}-open.png`) });
  if (tag === 'desk') await page.locator('#m400 .m50').screenshot({ path: path.join(OUT, 'm400-dialog.png') }).catch(() => {});
  const d = await page.evaluate(() => { const n = window.__game.S.nation, P = window.__game.M400P(), J = P.ofcDecGet(); return { m: n.m400, lk: Object.keys(P.OFC_M4).map(k => P.ofcLk(n, J.cat[k])),
    ok: document.getElementById('m400-ok').hidden, later: document.getElementById('m400-later').hidden, of: document.getElementById('m400-of').hidden, say: document.getElementById('m400-say').textContent, focus: document.activeElement && document.activeElement.id }; });
  check(`${tag}: box 4 sets bit 8 and opens the five office pieces`, d.m === 15 && d.lk.every(x => !x), d);
  check(`${tag}: Collect and both links show, Later goes`, !d.ok && !d.of && d.later && /All four gifts/.test(d.say) && d.focus === 'm400-ok', d);
  const c0 = await page.evaluate(() => ({ st: window.__game.S.nation.stock, au: window.__game.M400P().rareNow(window.__game.S.nation, 'gold') }));
  await page.evaluate(() => { const P = window.__game.M400P(); for (const k of [1, 2, 4, 8]) P.m400Open(k); });
  const c = await page.evaluate(() => ({ st: window.__game.S.nation.stock, au: window.__game.M400P().rareNow(window.__game.S.nation, 'gold') }));
  check(`${tag}: opening again gives nothing more`, RES.every(r => c.st[r] - c0.st[r] < 50) && c.au === c0.au, { c0, c });
  /* the office link: Redecorate on its More tab, the pack listed and usable */
  await page.click('#m400-of');
  const more = await until(() => page.evaluate(() => { const O = window.EDICTUM_PROBE.OFE().OFE, h = [...document.querySelectorAll('.ofe-h')].find(x => /400-nation gift/.test(x.textContent));
    if (!O.on || O.tab !== 'more' || !h) return null; const g = h.nextElementSibling && h.nextElementSibling.nextElementSibling;
    return { h: h.textContent, n: g ? g.querySelectorAll('.ofe-it').length : 0, locked: g ? g.querySelectorAll('.ofe-it.lk').length : -1 }; }), 12000);
  check(`${tag}: the office link opens Redecorate at More, with the pack: 5 of 5`, !!more && /5 of 5/.test(more.h) && more.n === 5 && more.locked === 0, more);
  check(`${tag}: m400 still not shown`, !(await shown()));
  /* put the cake in the room and keep it */
  const added = await page.evaluate(() => { const b = document.querySelector('[data-ofe="add"][data-v="m_cake4"]'); if (!b) return false; b.click(); return true; });
  await sleep(400);
  const inRoom = await page.evaluate(() => (window.EDICTUM_PROBE.OFE().OFE.d.p || []).some(q => (q.k || q[0]) === 'm_cake4'));
  check(`${tag}: the cake can be put in the room`, added && inRoom, { added, inRoom });
  if (tag === 'desk') await page.screenshot({ path: path.join(OUT, 'm400-office.png') });
  await page.click('#ofe-save'); await sleep(600);
  const kept = await page.evaluate(() => { const d = window.__game.S.nation.ofc && window.__game.S.nation.ofc.d; return !!d && (d.p || []).some(q => q[0] === 'm_cake4'); });
  check(`${tag}: saved, the cake stays in the room`, kept, await page.evaluate(() => window.__game.S.nation.ofc));
  await page.evaluate(() => { const b = document.getElementById('ofc-close'); if (b) b.click(); }); await sleep(300);
  await page.keyboard.press('Escape'); await sleep(400);
  check(`${tag}: the office closes`, await until(() => page.evaluate(() => { const el = document.getElementById('ofc-st'); return !el || el.hidden; }), 4000));
  await sleep(2600);
  check(`${tag}: not again`, !(await shown()));
  check(`${tag}: m400 kept when the record is normalised`, await page.evaluate(() => window.__game.S.nation.m400 === 15));

  /* the regalia in Customise: pattern, frame, epithet and seal */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
  await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="b"]'); if (b) b.click(); }); await sleep(700);
  const ban = await page.evaluate(() => { const p = document.getElementById('cz-p-p-quadringenti'), f = document.getElementById('cz-f-f-lapis');
    return { p: p ? !p.classList.contains('locked') && !!p.querySelector('svg.czp circle') : null, f: f ? !f.classList.contains('locked') : null }; });
  check(`${tag}: Quadringenti pattern usable in Customise › Banner`, !!ban.p, ban);
  if (ban.p) { await page.click('#cz-p-p-quadringenti'); await sleep(400); }
  if (ban.f) { await page.click('#cz-f-f-lapis'); await sleep(400); }
  const pick = (sec, id) => page.evaluate(([sec, id]) => { const b = document.querySelector(`[data-act="cz-sec"][data-v="${sec}"]`); if (b) b.click(); return new Promise(r => setTimeout(() => { const e = document.getElementById(id); if (e && !e.classList.contains('locked')) { e.click(); r(true); } else r(false); }, 600)); }, [sec, id]);
  ban.t = await pick('t', 'cz-t-t-quadringenti');
  ban.st = await pick('s', 'cz-st-s-lapis'); await sleep(400);
  const cz = await page.evaluate(() => { const c = window.__game.S.nation.cz || {}; return { p: c.p, f: c.f, t: c.t, st: c.st, u: c.u || [] }; });
  check(`${tag}: the pattern can be chosen and is vouched for in cz.u`, cz.p === 'p-quadringenti' && cz.u.includes('p-quadringenti'), cz);
  check(`${tag}: the frame, the epithet and the seal can be chosen`, ban.f && ban.t && ban.st && cz.f === 'f-lapis' && cz.t === 't-quadringenti' && cz.st === 's-lapis', { ban, cz });
  if (tag === 'desk') {
    await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="b"]'); if (b) b.click(); }); await sleep(600);
    await page.locator('#cz-p-p-quadringenti').screenshot({ path: path.join(OUT, 'm400-pattern.png') }).catch(() => {});
  }
  const art = await page.evaluate(() => { const P = window.__game.M400P(), n = window.__game.S.nation;
    return { st: /CD/.test(P.czStampArt('s-lapis', n)) && /ONE OF THE FOUR HUNDRED/.test(P.czStampArt('s-lapis', n)), fr: P.czFrameArt('f-lapis', 228, 'x')[0].length > 200, pat: (P.czPatSVG('p-quadringenti', 1).match(/<circle/g) || []).length >= 404 }; });
  check(`${tag}: the seal, the frame and the pattern's four hundred dots are drawn`, art.st && art.fr && art.pat, art);

  /* another nation, founded later: the 401st of 401 never sees it, and holds nothing */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.m400; n.founded = Date.UTC(2026, 11, 30); G.commit(n); G.render(); });
  await set(401, 0); await sleep(2600);
  check(`${tag}: the 401st nation gets no pop-up`, !(await shown()));
  check(`${tag}: and loses the unlocks and the office pack with the record`, await page.evaluate(() => { const P = window.__game.M400P(), n = window.__game.S.nation, u = P.unlocksOf(n); return P.M400_U.every(id => !u.has(id)) && !P.ofcM4Has(n); }));
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);

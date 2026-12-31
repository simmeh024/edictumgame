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

// The 1,000-nation gift: once Edictum has 1,000 nations, each of the first thousand sees a pop-up with six boxes: 400
// of every material; 10 gold bars; a week of the Chancery Club; the obsidian achievement One of the Thousand; the Pearl
// regalia (the Baroque shield, the Nacre tincture, the Pearl as a charge and a flag emblem, the Pearl Orchid map colour,
// the epithet "of the Thousand", the animated Thousand Pearls card pattern and String of pearls passport ornament); and
// the time capsule, one line sealed until 10,000 nations. The counts are set by hand here (no Firestore in this test):
// M1000.tot all nations, M1000.after those founded after this one. The server's two steps (the Club week and the line)
// first fail as they do offline, then answer from a stand-in for the shop's server.
//   python3 build.py && node test/milestone-1000.mjs
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const ORCHID = '#F2A1EF';
for (const [theme, viewport, tag] of [['light', { width: 1280, height: 900 }, 'desk'], ['dark', { width: 390, height: 844 }, 'phone']]) {
  const ctx = await browser.newContext({ viewport, colorScheme: theme }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_M1000 = 1; try { localStorage.setItem('statehood.mlkopen.v1', '1'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Millennia'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view && window.EDICTUM_PROBE.M1000P);
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0));
  /* founded after the 50-player cut, so only this gift is due (the earlier gifts are never counted here) */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.founded = Date.UTC(2026, 11, 14, 9, 30); n.stock = { food: 10, timber: 10, iron: 10, oil: 10, goods: 10 }; n.stockAt = Date.now(); G.commit(n); G.render(); });
  const set = (tot, after) => page.evaluate(([tot, after]) => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation; Object.assign(P.M1000, { tot, after, f: Math.floor(n.founded), later: false }); }, [tot, after]);
  const shown = () => page.evaluate(() => !!document.getElementById('m1000'));
  const held = () => page.evaluate(([O]) => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M1000_U.filter(id => u.has(id)), sh: P.czShOk(n, 'baroque'), mc: P.ctgMcOk(n, O), gold: P.rareNow(n, 'gold'), tn: P.czTnOk('nacre') }; }, [ORCHID]);

  await sleep(2600);
  check(`${tag}: no pop-up before any count`, !(await shown()));
  await set(999, null); await sleep(2600);
  check(`${tag}: no pop-up at 999 nations`, !(await shown()));
  await set(1100, 99); await sleep(2600);
  check(`${tag}: no pop-up for the 1,001st nation of 1,100`, !(await shown()));
  const locked = await held();
  check(`${tag}: nothing held before: no unlocks, no shield, no Nacre, no map colour, no gold`, locked.u.length === 0 && !locked.sh && !locked.tn && !locked.mc && locked.gold === 0, locked);
  const how = await page.evaluate(() => window.EDICTUM_PROBE.M1000P().czShHow('baroque'));
  check(`${tag}: the locked Baroque says where it came from, with the thousand written out`, /reached 1,000 nations\.$/.test(how), how);

  await set(1000, 0);
  check(`${tag}: pop-up shows for the thousandth nation`, await until(shown, 6000));
  const ui = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#m1000 .m100-gift .m50-box')].map(b => b.id), h: document.getElementById('m1000-h').textContent,
    focus: document.activeElement && document.activeElement.id, ok: document.getElementById('m1000-ok').hidden, say: document.getElementById('m1000-say').textContent,
    names: [...document.querySelectorAll('#m1000 .m100-n')].map(p => p.textContent), regN: [...document.querySelectorAll('#m1000-g4 .m1000-reg li b')].map(b => b.textContent),
    bars: document.querySelectorAll('#m1000-g2 .m1000-au path[fill="url(#m1000au)"]').length, sup: document.querySelectorAll('#m1000-g1 .m100-list li').length,
    over: (() => { const d = document.querySelector('#m1000 .m50').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth + 0.5; })() }));
  check(`${tag}: six boxes, a heading and the first box focused`, ui.boxes.join() === 'm1000-box1,m1000-box2,m1000-box8,m1000-box16,m1000-box4,m1000-box32' && /1,000 nations milestone reached/.test(ui.h) && ui.focus === 'm1000-box1', ui);
  check(`${tag}: supplies, gold bars, the Club, the achievement, the Pearl regalia and the time capsule`, ui.names.join('|') === 'Supplies|Gold bars|A week of the Club|One of the Thousand|Pearl regalia|The time capsule', ui);
  check(`${tag}: five materials, ten bars drawn, seven rows of regalia`, ui.sup === 5 && ui.bars === 10 && ui.regN.join('|') === 'Baroque|Nacre|Pearl|Pearl Orchid|of the Thousand|Thousand Pearls|String of pearls', ui);
  check(`${tag}: Collect waits until all are open`, ui.ok === true && /Click a box/.test(ui.say), ui);
  check(`${tag}: the dialog fits the screen`, ui.over, ui);
  await sleep(300); await page.screenshot({ path: path.join(OUT, `m1000-${tag}-closed.png`) });

  /* the first box: supplies, nothing else */
  await page.click('#m1000-box1'); await sleep(900);
  const a = await page.evaluate(() => { const n = window.__game.S.nation, P = window.EDICTUM_PROBE.M1000P(); return { m: n.m1000, st: n.stock, xs: P.xsMax(n), gold: P.rareNow(n, 'gold'),
    say: document.getElementById('m1000-say').textContent, focus: document.activeElement && document.activeElement.id }; });
  check(`${tag}: box 1 sets bit 1 and gives +400 of each material, no gold`, a.m === 1 && RES.every(r => Math.floor(a.st[r]) >= 410 && a.st[r] < 560) && a.gold === 0, a);
  check(`${tag}: the stock may stay over the limit by 400`, a.xs >= 400, a.xs);
  check(`${tag}: five boxes to go, focus on the next`, /5 more boxes/.test(a.say) && a.focus === 'm1000-box2', a);
  await page.click('#m1000-later'); await sleep(300);
  check(`${tag}: Later closes it`, !(await shown()));
  await page.evaluate(() => { window.EDICTUM_PROBE.M1000P().M1000.later = false; });
  check(`${tag}: it comes back with five boxes still to open`, await until(shown, 6000));
  const before = await page.evaluate(() => window.__game.S.nation.stock);
  await page.click('#m1000-box2'); await sleep(900);
  const c2 = await page.evaluate(() => { const n = window.__game.S.nation; return { m: n.m1000, st: n.stock, go: document.getElementById('m1000-go').hidden }; });
  const h2 = await held();
  check(`${tag}: box 2 sets bit 2 and gives ten gold bars, no materials, no regalia`, c2.m === 3 && Math.round(h2.gold) === 10 && RES.every(r => c2.st[r] - before[r] < 50) && h2.u.length === 0 && !h2.sh && c2.go, { c2, h2 });
  await page.click('#m1000-box4'); await sleep(900);
  const d = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, ok: document.getElementById('m1000-ok').hidden, go: document.getElementById('m1000-go').hidden, say: document.getElementById('m1000-say').textContent }));
  const h4 = await held();
  check(`${tag}: the regalia box sets bit 4 and holds the regalia: six unlocks, the shield, Nacre and the map colour`, d.m === 7 && h4.u.length === 6 && h4.sh && h4.tn && h4.mc, { d, h4 });
  check(`${tag}: the Customise link shows, Collect waits for the rest`, d.ok && !d.go && /3 more boxes/.test(d.say), d);
  const anim = await page.evaluate(() => ({ pat: !!document.querySelector('#m1000-g4 .m1000-pt svg linearGradient animateTransform'), pp: !!document.querySelector('#m1000-g4 .m1000-po .pp-plg'),
    ppRun: (() => { const e = document.querySelector('#m1000-g4 .m1000-po .pp-plg'); return e ? getComputedStyle(e).animationName : ''; })() }));
  check(`${tag}: the two animated pieces move in the box`, anim.pat && anim.pp && anim.ppRun === 'ppPlg', anim);
  const still = await page.evaluate(() => { document.documentElement.dataset.motion = 'reduce'; const P = window.EDICTUM_PROBE.M1000P(), e = document.querySelector('#m1000-g4 .m1000-po .pp-plg'), r = { pat: P.czPatSVG('p-mille', 1, 0).includes('<animate'), pp: e ? getComputedStyle(e).animationName : '' }; delete document.documentElement.dataset.motion; return r; });
  check(`${tag}: and stand still under Reduce motion`, !still.pat && still.pp === 'none', still);

  /* the achievement: bit 16 */
  await page.click('#m1000-box16'); await sleep(900);
  const ach = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, open: document.getElementById('m1000-g16').classList.contains('open'), txt: document.querySelector('#m1000-g16 .m100-got').textContent }));
  check(`${tag}: the achievement box sets bit 16`, ach.m === 23 && ach.open && /One of the Thousand/.test(ach.txt) && /Obsidian|500/.test(ach.txt), ach);

  /* the Club week and the capsule's line are the server's: offline, the box says so and stays shut */
  await page.click('#m1000-box8'); await sleep(900);
  const off = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, open: document.getElementById('m1000-g8').classList.contains('open'), err: document.getElementById('m1000-err8').textContent }));
  check(`${tag}: offline, the Club box stays shut and says why`, off.m === 23 && !off.open && /could not be reached/.test(off.err), off);
  /* a stand-in for the shop's server from here on */
  await page.evaluate(() => { window.__shop = []; window.EDICTUM_PROBE.M1000P().stubReq(async d => { window.__shop.push(d);
      if (d.step === 'm1000club') return { ok: true, at: Date.now(), vip: { until: Date.now() + 7 * 864e5 } };
      if (d.step === 'm1000line') { if (/fuck/i.test(d.t)) throw Object.assign(new Error('Please choose other words: this line will be read by every nation.'), { code: 'invalid-argument' }); return { ok: true, t: d.t }; }
      throw new Error('no such step'); }); });
  await page.click('#m1000-box8'); await sleep(900);
  const club = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, open: document.getElementById('m1000-g8').classList.contains('open'), err: document.getElementById('m1000-err8').textContent, txt: document.getElementById('m1000-club').textContent, asked: window.__shop.map(d => d.step) }));
  check(`${tag}: the Club box asks the server once and opens on its answer, with the membership's new end`, club.m === 31 && club.open && club.err === '' && /runs until/.test(club.txt) && club.asked.join() === 'm1000club', club);

  /* the capsule: the box opens on a line to write; a rude line is sent back; a good one is sealed */
  await page.click('#m1000-box32'); await sleep(900);
  const cap = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, field: !!document.getElementById('m1000-cap-t'), focus: document.activeElement && document.activeElement.id, ok: document.getElementById('m1000-ok').hidden, say: document.getElementById('m1000-say').textContent }));
  check(`${tag}: the capsule box opens on a line to write, focused; its bit waits for the line`, cap.m === 31 && cap.field && cap.focus === 'm1000-cap-t' && cap.ok && /Seal a line/.test(cap.say), cap);
  await page.fill('#m1000-cap-t', 'What the fuck'); await page.click('#m1000-cap-seal'); await sleep(700);
  const rude = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, err: document.getElementById('m1000-cap-say').textContent, field: !!document.getElementById('m1000-cap-t') }));
  check(`${tag}: a line the server refuses is sent back with its reason`, rude.m === 31 && rude.field && /other words/.test(rude.err), rude);
  await page.fill('#m1000-cap-t', 'Greetings to the ten thousand from Millennia, one of the first.');
  const cnt = await page.evaluate(() => document.getElementById('m1000-cap-n').textContent);
  check(`${tag}: the count of characters follows the line`, cnt === '63 of 140', cnt);
  await page.click('#m1000-cap-seal'); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `m1000-${tag}-open.png`) });
  await page.locator('#m1000 .m50').screenshot({ path: path.join(OUT, `m1000-dialog-${tag}.png`) }).catch(() => {});
  const sealed = await page.evaluate(() => ({ m: window.__game.S.nation.m1000, line: (document.querySelector('#m1000-cap .m1000-cap-line') || {}).textContent, ok: document.getElementById('m1000-ok').hidden, say: document.getElementById('m1000-say').textContent, sent: window.__shop.filter(d => d.step === 'm1000line').map(d => d.t) }));
  check(`${tag}: sealed: bit 32, the line shown in quotes, Collect shows`, sealed.m === 63 && /Greetings to the ten thousand/.test(sealed.line) && !sealed.ok && /All six gifts/.test(sealed.say) && sealed.sent.length === 2, sealed);
  const c0 = await page.evaluate(() => window.__game.S.nation.stock);
  await page.evaluate(() => { const P = window.EDICTUM_PROBE.M1000P(); for (const k of [1, 2, 4, 8, 16, 32]) P.m1000Open(k); }); await sleep(300);
  const c = await page.evaluate(() => ({ st: window.__game.S.nation.stock, gold: window.EDICTUM_PROBE.M1000P().rareNow(window.__game.S.nation, 'gold') }));
  check(`${tag}: opening again gives nothing more, and asks the server nothing more`, RES.every(r => c.st[r] - c0[r] < 50) && Math.round(c.gold) === 10 && await page.evaluate(() => window.__shop.length === 3), { c0, c });
  await page.click('#m1000-ok'); await sleep(400);
  check(`${tag}: Collect closes it, and not again`, !(await shown()) && (await sleep(2600), !(await shown())));
  check(`${tag}: m1000 kept when the record is normalised`, await page.evaluate(() => window.__game.S.nation.m1000 === 63));
  const won = await until(() => page.evaluate(() => { const n = window.__game.S.nation, A = window.EDICTUM_PROBE.M1000P().ACH_BY_ID['odd-here1000']; return n.ach && n.ach['odd-here1000'] ? { t: A.t, n: A.n } : null; }), 8000);
  check(`${tag}: One of the Thousand is held, an obsidian achievement`, !!won && won.t === 'o' && won.n === 'One of the Thousand', won);

  /* Customise: the epithet, and the map colour in the Map section, worn */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(900);
  /* a piece is chosen in the picker of its kind (docs/customise.md) */
  const pick = (sec, id) => page.evaluate(async ([sec, id]) => { const z = ms => new Promise(r => setTimeout(r, ms)), on = s => { const b = document.querySelector(s); if (b) b.click(); }; on(`[data-act="cz-sec"][data-v="${sec}"]`); await z(600); on('#cz-kr-' + id.split('-')[1]); await z(300);
    const e = document.getElementById(id), ok = !!e && !e.classList.contains('locked'); if (ok) e.click(); await z(200); on('[data-act="cz-pk-x"]'); return ok; }, [sec, id]);
  const pt = await pick('t', 'cz-t-t-mille'); await sleep(400);
  check(`${tag}: the epithet can be chosen`, pt && await page.evaluate(() => (window.__game.S.nation.cz || {}).t === 't-mille'), pt);
  await page.evaluate(() => { const b = document.querySelector('[data-act="cz-sec"][data-v="g"]'); if (b) b.click(); }); await sleep(600);
  const sw = await page.evaluate(([O]) => { const b = document.querySelector(`#cz-sec-g [data-act="mlk-mc"][data-val="${O}"]`); return b ? b.getAttribute('aria-label') : ''; }, [ORCHID]);
  check(`${tag}: Pearl Orchid is offered in Customise › Map, named as the gift's`, /Pearl Orchid, a gift for 1,000 nations/.test(sw), sw);
  await page.evaluate(([O]) => { const b = document.querySelector(`#cz-sec-g [data-act="mlk-mc"][data-val="${O}"]`); if (b) b.click(); }, [ORCHID]);
  check(`${tag}: Pearl Orchid can be worn, and the land takes it`, await until(() => page.evaluate(([O]) => { const n = window.__game.S.nation; return n.mapc === O && window.EDICTUM_PROBE.M1000P().nationColor(n) === O; }, [ORCHID]), 4000),
    await page.evaluate(() => window.__game.S.nation.mapc));
  const sg = await page.evaluate(([O]) => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation; return { h: P.m1000McSw(n, { mapc: O }), none: P.m1000McSw({ ...n, m1000: 3 }, { mapc: '' }) }; }, [ORCHID]);
  check(`${tag}: Settings lists the map colour, pressed when worn, and not before the box`, sg.h.includes(`data-val="${ORCHID}" aria-pressed="true"`) && /Pearl Orchid, a gift for 1,000 nations/.test(sg.h) && sg.none === '', sg);

  /* the Arms Studio: the Baroque shield and the Pearl charge, saved, in Nacre */
  await page.evaluate(() => { location.hash = '#customise'; }); await sleep(700);
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.ars = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  const tile = await until(() => page.evaluate(() => { const b = document.querySelector('#as-s-baroque'); return b ? (b.classList.contains('lk') ? 'locked' : 'open') : null; }), 6000);
  check(`${tag}: the Arms Studio offers the Baroque shield, open`, tile === 'open', tile);
  if (tile === 'open') await page.click('#as-s-baroque');
  await page.evaluate(() => { const b = document.querySelector('[data-ars="tab"][data-v="charges"]'); if (b) b.click(); }); await sleep(400);
  const ch = await page.evaluate(() => { const b = document.getElementById('as-c-c-pearl'); if (!b) return { tile: false }; const lk = b.classList.contains('lk'); if (!lk) b.click(); return { tile: true, lk }; });
  check(`${tag}: the Pearl is among the charges, open`, ch.tile && !ch.lk, ch);
  await sleep(300);
  await page.click('#as-save').catch(() => {});
  const arms = await until(() => page.evaluate(() => { const a = (window.__game.S.nation.cz || {}).a; return a && a.s === 'baroque' && a.c === 'c-pearl' ? a : null; }), 4000);
  check(`${tag}: saved, the arms carry the Baroque shield and the Pearl`, !!arms, await page.evaluate(() => (window.__game.S.nation.cz || {}).a));
  await page.keyboard.press('Escape'); await sleep(400);
  const nac = await page.evaluate(() => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation, a = { ...(n.cz.a), t: ['nacre', 'azure'] }, s = P.czArmsSVG(a, { label: 1 }), still = P.czArmsSVG(a);
    return { url: /fill="url\(#[^)]*nc\)"/.test(s), anim: s.includes('<animateTransform'), still: !still.includes('<animateTransform'), gilt: s.includes('#b5873f') }; });
  check(`${tag}: Nacre paints the field with its moving sheen where the arms are shown as themselves, still elsewhere; the cartouche keeps its gilt`, nac.url && nac.anim && nac.still && nac.gilt, nac);
  if (tag === 'desk') await page.evaluate(() => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation, d = document.createElement('div'); d.id = 'm1000-arms'; d.style.cssText = 'width:240px;padding:12px;background:#fff;position:relative;z-index:9999';
    d.innerHTML = P.czArmsSVG({ ...(n.cz.a), t: ['nacre', 'azure'], ct: 'azure', m: 0 }); document.body.prepend(d); scrollTo(0, 0); });
  if (tag === 'desk') { await page.locator('#m1000-arms').screenshot({ path: path.join(OUT, 'm1000-arms.png') }).catch(() => {}); await page.evaluate(() => document.getElementById('m1000-arms').remove()); }

  /* the Flag Studio: the Pearl emblem */
  await page.evaluate(() => { const x = document.createElement('button'); x.dataset.fst = 'open'; document.body.appendChild(x); x.click(); x.remove(); });
  await until(() => page.evaluate(() => { const e = document.getElementById('fg-st'); return e && !e.hidden && !!e.querySelector('.fs-flag svg'); }), 8000);
  const findTile = async id => { for (const t of ['style', 'charges', 'var', 'colour', 'stripes', 'words']) { await page.evaluate(t => { const b = document.querySelector(`#fg-st [data-fst="tab"][data-v="${t}"]`); if (b) b.click(); }, t); await sleep(250);
    if (await page.evaluate(id => !!document.querySelector('#fg-st #' + id), id)) return true; } return false; };
  const fe = await findTile('c-e-e-pearl');
  if (fe) await page.click('#fg-st #c-e-e-pearl');
  await page.click('#fg-st [data-fst="save"]').catch(() => {});
  const fl = await until(() => page.evaluate(() => window.__game.S.nation.flag.e === 'e-pearl'), 4000);
  check(`${tag}: the Flag Studio offers the Pearl emblem, and the flag flies it`, fe && fl, { fe, fl });
  await page.keyboard.press('Escape'); await sleep(400);

  /* another nation, founded later: the 1,001st of 1,001 never sees it, and holds nothing */
  await page.evaluate(() => { const G = window.__game, n = G.clone(G.S.nation); delete n.m1000; n.founded = Date.UTC(2026, 11, 30); G.commit(n); G.render(); });
  await set(1001, 0); await sleep(2600);
  check(`${tag}: the 1,001st nation gets no pop-up`, !(await shown()));
  const gone = await page.evaluate(([O]) => { const P = window.EDICTUM_PROBE.M1000P(), n = window.__game.S.nation, u = P.unlocksOf(n);
    return { u: P.M1000_U.filter(id => u.has(id)), mc: P.ctgMcOk(n, O), col: P.nationColor(n) }; }, [ORCHID]);
  check(`${tag}: and loses the unlocks and the map colour with the record`, gone.u.length === 0 && !gone.mc && gone.col !== ORCHID, gone);
  check(`${tag}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all ok'); process.exit(failed ? 1 : 0);

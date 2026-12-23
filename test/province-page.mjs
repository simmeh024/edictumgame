// The Provinces page, redrawn (23 December 2026; docs/province-page.md), in the running game: what needs you, one list,
// the panel in tabs, costs before a change, Undo, aims, several at once, Fill the empty seats, the rules for new
// provinces, the map's colours, the bar of shares, and the sheet on a phone. The sums: test/province-page.test.mjs.
//   python3 build.py
//   node test/province-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.toast{display:none!important}'; document.head.appendChild(st); }); });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + info}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 6000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }
const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(300); };
const txt = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
/* the record in short, and one province of it */
const rec = () => page.evaluate(() => window.__game.S.nation.prov.l.map(q => ({ id: q.id, nm: q.nm, a: q.a || 0, am: q.am, ac: !!(q.g && q.g.ac), c: (q.c || []).filter(Boolean).length, g: q.g && q.g.nm })));
const one = async id => (await rec()).find(q => q.id === id);

try {
  await page.goto(BASE);
  await page.fill('#d-name', 'Westmark');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  await edit(n => { delete n.onb; });
  await go('nation');
  await page.click('text=Settle by the sea'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0), 8000);
  const recov = await page.$('[data-ed="recovery-saved"]'); if (recov) await recov.click().catch(() => {});

  /* about 130 hexes around the capital, six more cities, and as many provinces as Suggest borders gives for twelve */
  await edit((n, now, G) => {
    const M = G.MAP, cap = n.cities[0].c, T = G.XP().territory(), mi = T.list.findIndex(x => x.me), d = 864e5, dist = new Map([[cap, 0]]), q = [cap];
    while (q.length && dist.size < 130) { const c = q.shift(), k = dist.get(c); for (let i = 0; i < 6; i++) { const nb = M.nbr[c * 6 + i]; if (nb < 0 || dist.has(nb) || M.T[nb] < 2) continue; if (T.owner[nb] >= 0 && T.owner[nb] !== mi) continue; dist.set(nb, k + 1); q.push(nb); } }
    const have = new Set((n.claims || []).map(e => e.c)), far = [...dist.keys()];
    n.claims = (n.claims || []).concat(far.filter(c => !have.has(c) && c !== cap).map((c, i) => ({ c, t: now - d + i })));
    ['Fenwick', 'Ashmere', 'Brayholt'].forEach((nm, i) => n.cities.push({ id: 'c' + (i + 1), c: far[Math.floor((i + 1) * far.length / 4)], nm, t: now - (i + 2) * d, b: [] }));
  });
  await sleep(400); await page.evaluate(() => window.__game.SL.prvSwitch(true)); await sleep(300);
  await go('provinces'); await until(() => page.locator('#prv-sg').count());
  await page.click('#prv-sg'); await sleep(300);
  for (let i = 0; i < 14 && +(await txt('#prv-sg-k')) < 12; i++) { const m = page.locator('#prv-sg-more'); if (await m.isDisabled()) break; await m.click(); await sleep(120); }
  await page.click('#prv-sg-use'); await sleep(400);
  const L0 = await rec(), K = L0.length;
  check('the test nation has ten provinces or more', K >= 10, K);
  check('the result is said in short: at most three names, and how many more', /^Westmark now has \d+ provinces\. New: [^,]+, [^,]+, [^,]+ and \d+ more\./.test(await txt('#prv-msg') || ''), await txt('#prv-msg'));

  /* 1, 13: a slim header, and what needs you */
  await edit((n, now) => { const l = n.prov.l; l[2].g.lo = 10; l[2].g.t = now; l[2].g.tr = ['builder']; l[3].g = { nm: 'Stand In', tr: [], sk: 2, lo: 50, t: now, ac: 1 }; l[4].a = 2; }); await sleep(300);
  const bad = L0[2], act = L0[3];
  check('Needs you names the disloyal and the acting governor', (await txt('.prv-nds.need')).includes(bad.nm) && (await txt('.prv-nds.need')).includes(act.nm), await txt('.prv-nds.need'));
  check('You could: fill the empty seats', new RegExp(`${3 * K} council seats are empty in ${K} provinces`).test(await txt('.prv-nds:not(.need)') || ''), await txt('.prv-nds:not(.need)'));
  check('the page is under four screens, with the help folded', await page.evaluate(() => document.documentElement.scrollHeight < innerHeight * 4 && !document.getElementById('prv-how').open), await page.evaluate(() => document.documentElement.scrollHeight));
  await page.click(`#prv-fa-${bad.id}`); await sleep(300);
  check('one click gives more autonomy, and says what it did', (await one(bad.id)).a === 1 && /Centralised → Devolved\. .+ loyalty 10 → 15\./.test(await txt('#prv-msg') || ''), await txt('#prv-msg'));

  /* 7: the bell's notice opens the province with the candidates ready */
  await go('nation'); await page.click('.bell'); await sleep(400);
  const note = page.locator('.notif-pop .nt', { hasText: 'has turned disloyal' });
  if (await note.count()) { await note.first().click(); await until(() => page.evaluate(() => window.__game.S.view === 'provinces')); await sleep(500); }
  check('a disloyal governor’s notice opens their province, with the candidates', (await txt('#prv-side-h')) === bad.nm && await page.locator('#prv-cands-g .cand').count() === 3, await txt('#prv-side-h'));

  /* 9, 14, 17: the list */
  const names = () => page.evaluate(() => [...document.querySelectorAll('.prv-tbl tbody .c-nm .linkish')].map(e => e.textContent));
  check('one table lists every province', (await names()).length === K);
  await page.click('#prv-th-nm'); await sleep(200); const az = await names();
  check('a heading sorts the list, and says so', JSON.stringify(az) === JSON.stringify([...az].sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1)) && await page.getAttribute('.prv-tbl th.c-nm', 'aria-sort') === 'ascending');
  await page.click('#prv-th-nm'); await sleep(200); check('and the other way round', (await names())[0] === az[az.length - 1]);
  await page.click('#prv-flt-need'); await sleep(200); check('Needs attention shows only those', (await names()).length === 2, JSON.stringify(await names()));
  await page.click('#prv-flt-all'); await page.fill('#prv-q', 'fenwick'); await sleep(400);
  check('Find looks at cities too', (await names()).length === 1, JSON.stringify(await names())); await page.fill('#prv-q', ''); await sleep(400);
  await page.hover(`.prv-tbl tr[data-hp="${act.id}"]`); await sleep(150);
  check('a row under the pointer lights up in the bar and on the map', await page.evaluate(id => window.EDICTUM_PROBE.PRVP.PRV.ui.hov === id && !!document.querySelector(`tr[data-hp="${id}"].hov`), act.id));
  await page.click('#prv-lv-cards'); await sleep(250); check('the cards show the same provinces', await page.locator('.prv-card').count() === K && await page.locator('.prv-tbl').count() === 0);
  await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await go('provinces'); await until(() => page.locator('.prv-pg').count());
  check('cards, once chosen, stay after a reload', await page.locator('.prv-card').count() === K); await page.click('#prv-lv-table'); await sleep(200);

  /* 10, 11: the panel */
  await page.click(`#prv-r-${bad.id}`); await sleep(200);
  for (const [t, sel] of [['o', '#prv-am'], ['p', '#prv-aut-l'], ['l', '#prv-mrg'], ['k', '#prv-ren']]) { await page.click('#prv-t-' + t); await sleep(150); check(`the tab ${await txt('#prv-t-' + t)} opens`, await page.locator('#prv-tp ' + sel).count() === 1); }
  const h0 = await txt('#prv-side-h'); await page.click('#prv-next'); await sleep(200); const h1 = await txt('#prv-side-h'); await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('['); await sleep(200);
  check('the arrows and the keys [ ] step through them', h1 !== h0 && (await txt('#prv-side-h')) === h0, [h0, h1, await txt('#prv-side-h')].join());

  /* 6: what it costs, before it is done */
  const was = JSON.stringify((await rec()).map(q => [q.nm, q.g]));
  const up = L0[4]; await page.click(`#prv-r-${up.id}`); await page.click('#prv-t-p'); await sleep(200);
  await page.click('#prv-a-0'); await sleep(200);
  check('less autonomy asks first, with the loyalty before and after', /falls from \d+ to \d+ at once \(8 a step\)/.test(await txt('#prv-ask') || '') && (await one(up.id)).a === 2, await txt('#prv-ask'));
  await page.click('#prv-ask-no'); await sleep(200); check('and leaves it when told to', await page.locator('#prv-ask').count() === 0 && (await one(up.id)).a === 2);
  await page.click('#prv-dg'); await sleep(200); check('a dismissal names what the others lose', /lose 4 loyalty each/.test(await txt('#prv-ask') || ''), await txt('#prv-ask')); await page.keyboard.press('Escape'); await sleep(200);
  await page.click('#prv-t-l'); await sleep(200);
  check('there is a neighbour to merge with', await page.locator('#prv-mrg-b').count() === 1);
  await page.evaluate(id => { const s = document.getElementById('prv-mrg'), o = [...s.options].find(o => +o.value !== id); if (o) s.value = o.value; }, act.id); /* not the one with only an acting governor: nobody would go */
  await page.click('#prv-mrg-b'); await sleep(200); check('a merger lists what goes', /Gone: Governor .+ and its name\./.test(await txt('#prv-ask') || '') && (await rec()).length === K, await txt('#prv-ask'));
  await page.click('#prv-ask-go'); await sleep(300); check('and then merges', (await rec()).length === K - 1);

  /* 5: Undo */
  await page.click('#prv-undo'); await sleep(300);
  check('Undo brings the province back, with its governor', JSON.stringify((await rec()).map(q => [q.nm, q.g])) === was && /^Undone: the merger of /.test(await txt('#prv-msg') || ''), await txt('#prv-msg'));
  check('and its line leaves the history', await page.evaluate(() => !window.__game.S.nation.log.some(l => l.k === 'provmrg')));

  /* 8: aims */
  await page.click('#prv-t-o'); await page.selectOption('#prv-am', 'farm'); await sleep(200); await page.click('#prv-t-p'); await page.click('#prv-pk-g'); await sleep(250);
  check('an aim is kept, and its best fit comes first', (await one(up.id)).am === 'farm' && await page.locator('#prv-cands-g .cand').first().locator('.prv-best').count() === 1);

  /* 3: several at once */
  await page.check(`#prv-ck-${L0[0].id}`); await page.check(`#prv-ck-${L0[1].id}`); await sleep(150); await page.selectOption('#prv-bk-a', '1'); await sleep(250);
  check('two ticked provinces get their autonomy together', (await one(L0[0].id)).a === 1 && (await one(L0[1].id)).a === 1 && /2 provinces now have this autonomy: Devolved/.test(await txt('#prv-msg') || ''), await txt('#prv-msg'));
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Control+z'); await sleep(250); check('and one Ctrl+Z takes both back', (await one(L0[0].id)).a === 0 && (await one(L0[1].id)).a === 0, await txt('#prv-msg'));
  await page.click('#prv-tclr'); await sleep(150);

  /* 2: fill the empty seats */
  await page.click('#prv-fillo'); await sleep(400);
  check('Fill them shows who and what first', /\d+ councillors and one governor for \d+ provinces/.test(await txt('#prv-fl-v') || '') && /Together now.+After/.test(await txt('#prv-fl-v') || '') && (await rec()).every(q => !q.c), await txt('#prv-fl-v'));
  await page.selectOption('#prv-fl-am', 'ord'); await sleep(250); await page.screenshot({ path: path.join(OUT, 'province-page-fill.png') });
  await page.click('#prv-fill-go'); await sleep(400); const filled = (await rec()).reduce((a, q) => a + q.c, 0);
  check('one press fills them, the acting governor’s seat too', filled > 2 * K && !(await one(act.id)).ac && new RegExp(`^${filled + 1} seats filled in `).test(await txt('#prv-msg') || ''), await txt('#prv-msg'));

  /* 16, 18, 19: the map and the bar */
  for (const m of ['loy', 'ppl', 'aut', 'food', 'res', 'seat']) { await page.selectOption('#prv-mode', m); await sleep(150); }
  check('the map takes six other colourings, each with a key and figures', await page.locator('#prv-key').count() === 1 && await page.evaluate(() => { const T = window.__game.XP().territory(); return ['loy', 'ppl', 'aut', 'food', 'res', 'seat'].every(m => window.EDICTUM_PROBE.PRVP.prvpMapVals(T, m).size > 0); }));
  await page.selectOption('#prv-mode', 'prv'); await sleep(200);
  const bar = await page.evaluate(() => [...document.querySelectorAll('.prv-share .prv-sb')].map(e => e.getBoundingClientRect().width)); check('the bar of shares runs from the largest', bar.length >= 6 && bar[0] >= bar[1], bar.map(Math.round).join());
  await page.screenshot({ path: path.join(OUT, 'province-page.png'), fullPage: true });

  /* 4: rules for new provinces */
  await page.click('#prv-rules>summary'); await sleep(250); await page.selectOption('#prv-nr-a', '1'); await sleep(150); await page.selectOption('#prv-nr-nm', 'num'); await sleep(150); await page.selectOption('#prv-nr-c', '1'); await sleep(200);
  await page.click('#prv-sg'); await sleep(300); check('the plan says the rules it will follow', /By your rules for new provinces: devolved, their councils filled, named numbered\./.test(await txt('#prv-sg-v') || ''), await txt('#prv-sg-v'));
  await page.click('#prv-sg-use'); await sleep(400); const fresh = (await rec()).filter(q => !L0.some(x => x.id === q.id));
  check('and a new province starts by them', fresh.length > 0 && fresh.every(q => q.a === 1 && q.c > 0 && /^Province \d+$/.test(q.nm)), JSON.stringify(fresh));

  /* 12: a phone */
  await page.setViewportSize({ width: 390, height: 844 }); await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await go('provinces'); await until(() => page.locator('#prv-cv').count()); await sleep(600);
  const sheet = () => page.evaluate(() => { const e = document.getElementById('prv-side'), r = e.getBoundingClientRect(); return { vis: getComputedStyle(e).visibility, top: Math.round(r.top), h: Math.round(r.height), cls: e.className }; });
  check('on a phone the panel is away at first, and nothing runs off the side', (await sheet()).vis === 'hidden' && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), JSON.stringify(await sheet()));
  await page.evaluate(() => { const e = document.getElementById('prv-cv'); scrollTo(0, e.getBoundingClientRect().top + scrollY - 90); }); await sleep(500);
  /* the hex of ours nearest the middle with only ours around it: the middle itself may be sea, on a curved coast (3% of coasts) */
  const at = await page.evaluate(() => {
    const G = window.__game, M = G.MAP, T = G.territory(), me = T.byId[G.myId()], N = window.EDICTUM_PROBE.PRVP.prvNatWith(T, me, G.S.nation.prov), cv = document.getElementById('prv-cv'), r = cv.getBoundingClientRect(), v = G.MD.viewOf('prov', cv), s = G.MD.mapScale(cv, v);
    let b = null; for (let c = 0; c < M.N; c++) { if (T.owner[c] !== me || [0, 1, 2, 3, 4, 5].some(i => T.owner[M.nbr[c * 6 + i]] !== me)) continue; const dx = (M.cx[c] - v.cx) * s, dy = (M.cy[c] - v.cy) * s, d = Math.hypot(dx, dy); if (!b || d < b.d) b = { c, d, x: r.left + r.width / 2 + dx, y: r.top + r.height / 2 + dy, nm: N.prov[N.pv[c] - N.base].nm }; }
    return b;
  });
  await page.mouse.click(at.x, at.y); await sleep(500);
  const pk = await sheet(), pt = await txt('#prv-side') || ''; check('a tap on the map brings up a small sheet, of the province tapped', pk.vis === 'visible' && /sh1/.test(pk.cls) && pk.h < 200 && pt.includes(at.nm), JSON.stringify({ ...pk, at, says: pt.slice(0, 90), msg: await txt('#prv-msg') })); await page.screenshot({ path: path.join(OUT, 'province-page-peek.png') });
  await page.click('.prv-peek .btn'); await sleep(500); const op = await sheet(); check('Open makes it the whole panel', /sh2/.test(op.cls) && op.h > 350, JSON.stringify(op)); await page.screenshot({ path: path.join(OUT, 'province-page-sheet.png') });
  await page.keyboard.press('Escape'); await sleep(500); check('and Escape puts it away', (await sheet()).vis === 'hidden');

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  console.log('FAIL', e && e.stack || e); failed++;
  await page.screenshot({ path: path.join(OUT, 'province-page-fail.png') }).catch(() => {});
} finally {
  await browser.close(); server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

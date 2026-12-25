// Picking many hexes at once, on the page (24 December 2026; docs/picking-hexes.md): with the mouse, the brush in Claim, the
// claim and its undo, a hole filled, the brush in Plan and in a land deal; on a phone, in the dark, two quick taps.
//   python3 build.py
//   node test/pick-many-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). Screenshots go to test/out/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = process.env.EDICTUM_PUBLIC || path.join(ROOT, 'public');
const OUT = process.env.TEST_OUT || path.join(ROOT, 'test', 'out');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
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
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(100); } }

/* a founded, settled nation with land credits to spend, past its first hours: the World map's tools open, no coach */
async function start(theme, opts) {
  const ctx = await browser.newContext({ colorScheme: theme, ...opts }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; try { localStorage.setItem('statehood.mapopt.news', 'false'); } catch (e) {} });
  await page.goto(BASE);
  await page.fill('#d-name', 'Ledgermere'); await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const act = (a, data = {}) => page.evaluate(([a, data]) => { const b = document.createElement('button'); b.dataset.act = a; Object.assign(b.dataset, data); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await page.evaluate(() => { location.hash = '#map'; }); await until(() => page.evaluate(() => window.__game.S.view === 'map')); await sleep(300);
  await act('map-suggest'); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
  await page.evaluate(() => {
    for (const b of document.querySelectorAll('[role="dialog"] button')) if (/^(Later|I have saved it)$/i.test(b.textContent.trim())) b.click();
    const G = window.__game, n = G.clone(G.S.nation); delete n.onb; n.lcb = (n.lcb || 0) + 60; G.commit(n); G.S.mapClaim = null; G.render();
  });
  /* what the page holds: the claims, what is chosen, the plan, the deal */
  const now = () => page.evaluate(() => { const G = window.__game, P = window.EDICTUM_PROBE.pickMany, T = G.territory(), m = P.mod();
    return { claims: (G.S.nation.claims || []).length, held: T.count[T.byId[G.myId()]], sel: P.P.sel.slice(), msg: P.P.msg, tool: P.tool(), on: P.on(), draft: (G.S.mpDraft || []).slice(), z: G.MD.viewOf('main', document.querySelector('canvas[data-map="main"]')).z,
      holes: m && T ? m.holes(T).map(h => h.cells) : [], panel: (document.getElementById('map-panel') || {}).textContent || '', toast: (document.getElementById('toast') || {}).textContent || '' }; });
  const at = c => page.evaluate(c => { const G = window.__game, cv = document.querySelector('canvas[data-map="main"]'), v = G.MD.viewOf('main', cv), s = G.MD.mapScale(cv, v), r = cv.getBoundingClientRect(); return { x: r.left + cv.clientWidth / 2 + (G.MAP.cx[c] - v.cx) * s, y: r.top + cv.clientHeight / 2 + (G.MAP.cy[c] - v.cy) * s }; }, c);
  const centre = async (c, z = 5) => { await page.evaluate(([c, z]) => { window.__game.MD.centerMain(c, z); window.__game.render(); document.querySelector('canvas[data-map="main"]').scrollIntoView({ block: 'center' }); }, [c, z]); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await sleep(150); };
  const click = async c => { const p = await at(c); await page.mouse.click(p.x, p.y); await sleep(120); };
  /* a free hex two steps out whose whole ring can be claimed: the most open place at the border */
  const spot = () => page.evaluate(() => { const G = window.__game, T = G.territory(), m = window.EDICTUM_PROBE.pickMany.mod(), mi = T.byId[G.myId()], free = c => T.owner[c] === -1 && G.MAP.T[c] >= 2, ring = c => [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[c * 6 + d]);
    let best = null; for (let c = 0; c < G.MAP.N; c++) { if (!free(c)) continue; const R = ring(c); if (R.some(v => v < 0) || !R.every(free)) continue; if (!R.some(v => ring(v).some(w => w >= 0 && T.owner[w] === mi))) continue; const J = m.joined(T, [c, ...R], []); if (J.got.length === 7) { best = c; break; } } return best; });
  return { ctx, page, errors, act, now, at, centre, click, spot };
}
const same = (a, b) => JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify([...b].sort((x, y) => x - y));

const pc = async () => {
  const { ctx, page, errors, act, now, at, centre, click, spot } = await start('light', { viewport: { width: 1360, height: 900 } });
  await page.click('.mpr-modes [data-v="claim"]');
  check('Claim offers the brush, on Block, with the land office below as before', await until(async () => await page.locator('#pkm-z-0:checked').count() === 1) && await page.locator('[name="pkm-z"]').count() === 4 && !(await now()).on);
  const c = await spot(), n0 = await now(); check('there is open land at the border', c >= 0, c);
  const edge = await page.evaluate(c => { const G = window.__game, T = G.territory(), mi = T.byId[G.myId()], N = v => [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[v * 6 + d]); return N(c).find(v => N(v).some(w => w >= 0 && T.owner[w] === mi)); }, c);
  await centre(edge); await click(edge);
  check('on Block a click at the border still answers with the land office’s own claim', await until(() => page.locator('#map-panel [data-act="lc-one"],#map-panel [data-act="lc-block"]').count()) && (await now()).sel.length === 0); await centre(c);

  await page.click('label:has(#pkm-z-7)'); await until(async () => (await now()).on); await click(c);
  const s1 = await now(); check('with the brush at 7, one click chooses seven hexes', s1.sel.length === 7 && s1.sel.includes(c), s1.sel);
  check('nothing is claimed yet, and the panel offers to claim them all', s1.claims === n0.claims && await page.locator('[data-act="pkm-claim"]').textContent() === 'Claim 7 hexes');
  const p = await at(c); await page.mouse.move(p.x + 4, p.y + 3); await sleep(300); await page.screenshot({ path: path.join(OUT, 'pick-many-claim.png') });

  /* the middle taken out with the brush at 1: once claimed, it is a hole */
  await page.click('label:has(#pkm-z-1)'); await click(c); const s2 = await now(); check('at 1, a click on a chosen hex takes out that one', s2.sel.length === 6 && !s2.sel.includes(c), s2.sel);
  await page.click('[data-act="pkm-claim"]'); await until(async () => (await now()).claims === n0.claims + 6);
  const s3 = await now(); check('one button claims the six, and the choice is empty again', s3.claims === n0.claims + 6 && s3.held === n0.held + 6 && !s3.sel.length, s3);
  check('the notice of the claim offers Undo', await until(() => page.locator('#toast [data-act="pkm-undo"]').isVisible()), s3.toast); await page.screenshot({ path: path.join(OUT, 'pick-many-undo.png') });
  await page.click('#toast [data-act="pkm-undo"]'); await until(async () => (await now()).claims === n0.claims);
  const s4 = await now(); check('Undo gives the land back, and the hexes are chosen again', s4.claims === n0.claims && s4.held === n0.held && same(s4.sel, s2.sel), s4);
  await page.click('[data-act="pkm-claim"]'); await until(async () => (await now()).claims === n0.claims + 6);

  const s5 = await now(), hole = s5.holes.find(h => h.includes(c)); check('the hex left out is a hole in the land now', !!hole && hole.length === 1, s5.holes);
  await page.click('[data-act="pkm-fill"]:not([data-v])'); const s6 = await now(); check('Fill the holes chooses it', s6.sel.includes(c), s6); await page.screenshot({ path: path.join(OUT, 'pick-many-holes.png') });
  await page.click('[data-act="pkm-claim"]'); await until(async () => (await now()).held > s5.held); check('and once claimed it is no hole', !(await now()).holes.some(h => h.includes(c)));

  /* two claims in the same words, right after each other: the button is the last one's */
  const two = await page.evaluate(() => { const G = window.__game, T = G.territory(), mi = T.byId[G.myId()], out = []; for (let v = 0; v < G.MAP.N && out.length < 2; v++) if (T.owner[v] === -1 && G.MAP.T[v] >= 2 && [0, 1, 2, 3, 4, 5].some(d => { const w = G.MAP.nbr[v * 6 + d]; return w >= 0 && T.owner[w] === mi; })) out.push(v); return out; });
  for (const v of two) { const k = (await now()).claims; await centre(v); await click(v); await page.click('[data-act="pkm-claim"]'); await until(async () => (await now()).claims === k + 1); }
  const k2 = (await now()).claims; await page.click('#toast [data-act="pkm-undo"]'); await until(async () => (await now()).claims === k2 - 1); const s9 = await now();
  check('after two claims, Undo takes back the last', s9.claims === k2 - 1 && same(s9.sel, [two[1]]), { two, sel: s9.sel, claims: s9.claims, k2 }); await page.click('[data-act="pkm-clear"]');

  await page.click('.mpr-modes [data-v="plan"]'); await until(() => page.locator('#pkm-z-1:checked').count()); await page.evaluate(() => { window.__game.S.mpDraft = []; });
  await page.click('label:has(#pkm-z-7)'); const c2 = await spot(), n1 = await now(); await centre(c2); await click(c2);
  const s7 = await now(); check('Plan takes the brush: seven steps with one click, nothing claimed', s7.draft.length === 7 && s7.claims === n1.claims, s7.draft); await page.screenshot({ path: path.join(OUT, 'pick-many-plan.png') });
  await page.click('[data-act="mp-apply"]'); await until(async () => (await now()).claims === n1.claims + 7); await page.click('#toast [data-act="pkm-undo"]'); await until(async () => (await now()).claims === n1.claims);
  const s8 = await now(); check('a claimed plan undone is a draft again', s8.claims === n1.claims && same(s8.draft, s7.draft), s8.draft);

  await page.evaluate(() => { window.__game.S.mpDraft = []; }); await act('ld-new'); await page.selectOption('#ld-with', '@list');
  check('a land deal has the brush too', await until(() => page.locator('.ld-ed #pkm-z-19').count()));
  await page.click('label:has(#pkm-z-7)'); const own = await page.evaluate(() => { const G = window.__game, T = G.territory(), mi = T.byId[G.myId()], cap = T.list[mi].cap; for (let k = 0; k < 6; k++) { let v = cap; for (let i = 0; i < 2 && v >= 0; i++) v = G.MAP.nbr[v * 6 + k]; if (v >= 0 && T.owner[v] === mi) return v; } return -1; });
  await centre(own); await click(own); const give = await page.evaluate(() => +document.querySelector('.ld-ed .bd-leg small').textContent);
  check('one click puts a patch of the nation’s land in the deal', give > 1 && give <= 7, give); await page.screenshot({ path: path.join(OUT, 'pick-many-deal.png') });
  check('no page errors', !errors.length, errors); await ctx.close();
};

const phone = async () => {
  const { ctx, page, errors, now, at, centre, spot } = await start('dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.evaluate(() => { const x = document.querySelector('#toast button'); if (x) x.click(); document.querySelector('canvas[data-map="main"]').scrollIntoView({ block: 'center' }); });
  await page.locator('.mpr-modes [data-v="claim"]').tap(); await page.locator('.mp-grab').tap(); await page.locator('label:has(#pkm-z-1)').tap(); await until(async () => (await now()).on);
  check('phone: the land card leaves the map to the brush', await page.locator('#lc-coach').count() === 0);
  await page.locator('.mp-grab').tap(); await sleep(400);
  const open = () => page.evaluate(() => document.getElementById('map-panel').classList.contains('sheet-open'));
  const c = await spot(); await centre(c, 7); const z0 = (await now()).z;
  const line = await page.evaluate(c => { const G = window.__game, T = G.territory(), mi = T.byId[G.myId()], N = v => [0, 1, 2, 3, 4, 5].map(d => G.MAP.nbr[v * 6 + d]); return [N(c).find(v => N(v).some(w => w >= 0 && T.owner[w] === mi)), c]; }, c);
  for (const x of line) { const p = await at(x); await page.touchscreen.tap(p.x, p.y); await sleep(60); }
  await sleep(700); const s = await now(); check('phone: two quick taps side by side choose two hexes, and do not zoom', same(s.sel, line) && Math.abs(s.z - z0) < 1e-6, { sel: s.sel, line, z0, z: s.z });
  check('phone: the folded sheet stays folded, and its handle counts them', !await open() && /^2 chosen/.test(await page.locator('.mp-grab-t').textContent()), await page.locator('.mp-grab-t').textContent()); await page.screenshot({ path: path.join(OUT, 'pick-many-phone.png') });
  await page.locator('.mp-grab').tap(); await sleep(500); await page.screenshot({ path: path.join(OUT, 'pick-many-phone-open.png') });
  const b = await page.evaluate(() => { const R = e => { const r = document.querySelector(e).getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; }; return { brush: R('.pkm-z'), claim: R('[data-act="pkm-claim"]'), sheet: R('#map-panel'), w: innerWidth }; });
  check('phone: open, it shows the brush and the claim button without scrolling', await open() && b.brush.l >= 0 && b.brush.r <= b.w + 1 && b.claim.r <= b.w + 1 && b.claim.b <= b.sheet.b, b);
  const n = (await now()).claims; await page.locator('[data-act="pkm-claim"]').tap(); await until(async () => (await now()).claims === n + 2); check('phone: the button claims them', (await now()).claims === n + 2);
  check('phone: no page errors', !errors.length, errors); await ctx.close();
};
/* side by side: neither waits for the other */
for (const r of await Promise.allSettled([pc(), phone()])) if (r.status === 'rejected') check('the run went through', false, String(r.reason && r.reason.stack || r.reason).slice(0, 600));

await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);

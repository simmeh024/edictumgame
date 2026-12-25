// The map, faster (2026-11-20), in the page: opening the World map draws it once (it was drawn three times) and a page
// drawn while it is open draws it once (twice before); a new size still draws it; the sea moves at about 15 frames a
// second while the page is used, holds still once nobody touches it or the window loses focus, still moves the night on,
// and starts again at a touch; zoomed out, the land's colours and borders come from two pictures made once, kept for the
// same view, made again when the land changes and let go when the map is zoomed in or left. Other nations' saves wait while
// the map is dragged, and zooming draws fewer pictures on the way (22 December 2026).
//   python3 build.py
//   node test/map-speed.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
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

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 10000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => {
  window.EDICTUM_PROBE = g => { window.__game = g; };
  window.EDICTUM_MFX_PARK = 1500; window.EDICTUM_MFX_NIGHT = 1200;
  /* a full picture of the World map begins by filling the whole canvas with the deep sea; the overlay's frames begin
     by clearing the whole overlay. Counted here, from outside the game. */
  window.__draws = 0; window.__fx = 0;
  const fr = CanvasRenderingContext2D.prototype.fillRect, cr = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { const c = this.canvas; if (c && c.classList && c.classList.contains('map-cv') && c.dataset.map === 'main' && x === 0 && y === 0 && w === c.clientWidth && h === c.clientHeight) window.__draws++; return fr.apply(this, arguments); };
  CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) { const c = this.canvas; if (c && c.classList && c.classList.contains('map-fx') && x === 0 && y === 0 && w === c.width) window.__fx++; return cr.apply(this, arguments); };
});
await page.goto(BASE);
await page.fill('#d-name', 'Lampwick');
await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); };
const act = a => page.evaluate(a => { const b = document.createElement('button'); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, a);
await go('map'); await sleep(400);
const draws = () => page.evaluate(() => window.__draws);
await act('map-suggest'); const d0 = await draws(); await act('settle'); await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(x => /^Later$/.test(x.textContent.trim())); if (b) b.click(); });
/* The first map open on a page works out its sea, a slice at a time, and draws the map once more when the sea is in: a
   picture without a page of its own. It came a second or two after settling, 20 seconds on a page slowed six times, and in
   the first count below it left no picture to spare (CI, 24 December 2026: {n:3, ch:2}). So the counting starts after it:
   the settled page's picture, the sea's, and then nothing more for a second and a half. */
await until(async () => await draws() >= d0 + 2, 30000);
for (let k = 0, d = -1; k < 8; k++) { const x = await draws(); if (x === d) break; d = x; await sleep(1500); }
/* The pictures drawn (n) while f runs and ms pass, and the times the page changed meanwhile (ch: each batch of changes
   to #app, the map's own canvases and tooltip aside). The game's clock may draw the page again in the window (a
   countdown in the panel), and each such page is a picture of its own; what must not happen is more pictures than
   pages, as when one page drew the map two or three times. The clock also draws the map when the minute turns, so a
   count over a turn of the minute is taken again: before (when given) runs ahead of each count, outside it, and f must
   change the page again each time it runs (opening the map when it is open already changes nothing, and a count of
   nothing failed the first check whenever a minute turned in its window: {n:0, ch:0}). */
async function drawn(f, ms, before) {
  for (let k = 0; ; k++) {
    if (before) await before();
    const [d0, m0] = await page.evaluate(() => {
      window.__ch = 0; if (window.__mo) window.__mo.disconnect();
      const skip = t => { const e = t && (t.nodeType === 1 ? t : t.parentElement); return !!(e && (e.localName === 'canvas' || e.closest('.map-tip'))); };
      window.__mo = new MutationObserver(rs => { if (rs.some(r => !skip(r.target))) window.__ch++; });
      window.__mo.observe(document.getElementById('app'), { subtree: true, childList: true, characterData: true, attributes: true });
      return [window.__draws, Math.floor(Date.now() / 60000)];
    });
    await f(); await sleep(ms);
    const [d1, m1, ch] = await page.evaluate(() => { window.__mo.disconnect(); return [window.__draws, Math.floor(Date.now() / 60000), window.__ch]; });
    if (m0 === m1 || k === 2) return { n: d1 - d0, ch };
  }
}

/* 1. one picture per page drawn */
for (let k = 0; k < 2; k++) {
  const r = await drawn(() => go('map'), 1200, async () => { await go('nation'); await sleep(800); });
  check(`opening the World map draws it once (${k + 1})`, r.n >= 1 && r.n <= r.ch, r);
}
{
  let k = 0;
  /* a note at the top of the map's panel (S.warMsg) changes the page, so the page is drawn again, not left as it was */
  const r = await drawn(() => page.evaluate(m => { const G = window.__game; G.S.warMsg = 'Steady as the tide ' + m; G.render(); }, ++k), 800);
  check('a page drawn while the map is open draws it once', r.n >= 1 && r.n <= r.ch, r);
  const r1 = await drawn(() => page.evaluate(m => { const G = window.__game; for (let i = 0; i < 3; i++) { G.S.warMsg = 'Thrice ' + m + i; G.render(); } }, ++k), 800);
  check('three pages drawn in one go: one picture', r1.n >= 1 && r1.n <= r1.ch, r1);
  let w = 1180; // a new width each time it is counted
  const r2 = await drawn(() => page.setViewportSize({ width: w--, height: 820 }), 1000);
  check('a new size draws it again', r2.n >= 1, r2);
  /* A new size is followed by a second layout: the map has its new width at once and its new height a moment later (the
     window's resize waits 120 ms), and each is drawn on the next frame (the ResizeObserver's own picture, with no change to
     the page). On a slow machine that takes seconds. Read a second after the new size, the picture had the old height still
     (CI, 24 December 2026: 768x668 drawn, 768x588 on the page), and it was counted below as {n:1, ch:0} (23 November 2026).
     So the picture is given the time to have the map's size, and the map is then let come to rest: no picture for 600 ms. */
  const size = () => page.evaluate(() => { const c = document.querySelector('canvas.map-cv[data-map="main"]'); return [c._sz, c.clientWidth + 'x' + c.clientHeight]; });
  await until(async () => { const z = await size(); return z[0] === z[1]; }, 15000);
  await until(async () => { const a = await draws(); await sleep(600); return a === await draws(); }, 8000);
  const sz = await size();
  check('drawn at the size it has', sz[0] === sz[1], sz);
  const r3 = await drawn(async () => {}, 1000);
  check('and then left alone', r3.n <= r3.ch, r3);
}

/* 2. the sea at rest */
await page.evaluate(() => document.querySelector('canvas.map-cv[data-map="main"]').scrollIntoView({ block: 'center' }));
const box = await page.evaluate(() => { const r = document.querySelector('canvas.map-cv[data-map="main"]').getBoundingClientRect(); return { x: r.left + 20, y: r.top + 20 }; });
/* away from the map: a pointer over the map's hexes fades its hover ring in and out at the full 30 frames */
const off = await page.evaluate(() => { const r = document.querySelector('canvas.map-cv[data-map="main"]').getBoundingClientRect(); return { x: r.right + 30, y: r.top + 10 }; });
const fx = () => page.evaluate(() => window.__fx);
{
  const t0 = Date.now(), f0 = await fx();
  while (Date.now() - t0 < 1000) { await page.mouse.move(off.x + (Date.now() - t0) / 40, off.y); await sleep(50); }
  const n = await fx() - f0;
  check('the sea moves while the page is used, at about 15 frames a second', n >= 5 && n <= 24, n);
  await sleep(1800); const f1 = await fx(); await sleep(900);
  check('it holds still once nobody touches the page', await fx() - f1 <= 1, await fx() - f1);
  const f2 = await fx(); await sleep(2600);
  check('the night still moves on while it holds, a frame every so often', await fx() - f2 >= 1 && await fx() - f2 <= 3, await fx() - f2);
  await page.mouse.move(box.x + 40, box.y + 10); await sleep(500);
  const f3 = await fx(); await page.mouse.move(box.x + 50, box.y + 12); await sleep(500);
  check('a touch sets it going again', await fx() - f3 >= 3, await fx() - f3);
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await sleep(300); const f4 = await fx(); await sleep(700);
  check('out of focus it holds still', await fx() - f4 <= 1, await fx() - f4);
  await page.evaluate(() => window.dispatchEvent(new Event('focus'))); const f5 = await fx(); await sleep(600);
  check('back in focus it moves', await fx() - f5 >= 3, await fx() - f5);
}

/* 3. the land, ready drawn */
const pic = () => page.evaluate(() => { const P = window.__game.MTP(), M = P.MTP, cv = document.querySelector('canvas.map-cv[data-map="main"]');
  if (!window.__picIds) window.__picIds = new WeakMap(), window.__picN = 0; const id = c => { if (!c) return 0; if (!window.__picIds.has(c)) window.__picIds.set(c, ++window.__picN); return window.__picIds.get(c); };
  if (!cv) return { fill: id(M.fill), edge: id(M.edge), map: false };
  const v = P.viewOf('main', cv), q = P.mapScale(cv, v) * Math.min(2, devicePixelRatio || 1), MAP = window.__game.MAP;
  return { fill: id(M.fill), edge: id(M.edge), w: M.fill ? M.fill.width : 0, h: M.fill ? M.fill.height : 0, want: [Math.ceil(MAP.W * q) + 2 * P.MTP_PAD, Math.ceil(MAP.H * q) + 2 * P.MTP_PAD], z: v.z }; });
const view = z => page.evaluate(z => { const G = window.__game, n = G.S.nation; G.MD.centerMain(n.cities[0].c, z); G.MTP().redrawMaps(); }, z);
{
  await view(1); await sleep(700);
  const a = await pic();
  check('zoomed right out, the land comes from two pictures of the whole region at the view’s scale', a.fill > 0 && a.edge > 0 && a.w === a.want[0] && a.h === a.want[1], a);
  await page.evaluate(() => window.__game.MTP().redrawMaps()); await sleep(500);
  const b = await pic();
  check('drawn again at the same view, the same pictures', b.fill === a.fill && b.edge === a.edge, [a, b]);
  await page.evaluate(() => { const G = window.__game, S = G.S, v = S.mapViews.main; v.cx += 23.7; G.MTP().redrawMaps(); }); await sleep(500);
  const c = await pic();
  check('moved at the same zoom: still the same pictures', c.fill === a.fill, [a, c]);
  const before = await page.evaluate(() => { const G = window.__game, T = G.territory(); return T.count[T.byId[G.myId()]]; });
  await page.evaluate(() => { const G = window.__game, T = G.territory(), b = [...G.MD.claimableBlocks(T)][0]; if (b == null) return; const c = G.MD.blockPlan(T, b)[0], n = G.clone(G.S.nation); n.claims = (n.claims || []).concat([{ c, t: Date.now() }]); G.commit(n); G.render(); G.MTP().redrawMaps(); });
  await sleep(600);
  const d = await pic(), after = await page.evaluate(() => { const G = window.__game, T = G.territory(); return T.count[T.byId[G.myId()]]; });
  check('the land changed (a claim): the pictures are made again', after > before && d.fill !== a.fill && d.fill > 0, { before, after, a, d });
  await view(12); await sleep(700);
  const e = await pic();
  check('zoomed in, they are let go', e.fill === 0, e);
  await view(1); await sleep(600);
  check('zoomed out again, made again', (await pic()).fill > 0);
  /* 4. the map moved as a layer (4 Dec 2026): mid-drag the plate under the canvas moves by a transform and the canvas is
     cleared to what holds still on it; once the map settles, the full picture covers the plate and it is hidden */
  await view(4); await sleep(700);
  const bx = await page.evaluate(() => { const c = document.querySelector('canvas.map-cv[data-map="main"]'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await sleep(300); await page.mouse.move(bx.x, bx.y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(bx.x - 25 * i, bx.y - 12 * i); await sleep(16); }
  const layer = () => page.evaluate(() => { const c = document.querySelector('canvas.map-cv[data-map="main"]'), p = c.parentElement.querySelector(':scope>canvas.map-pl'), cs = p && getComputedStyle(p);
    return { shown: !!p && p.style.display !== 'none', under: !!p && p.nextElementSibling === c, tf: p ? p.style.transform : '', pe: cs ? cs.pointerEvents : '', wc: cs ? cs.willChange : '', z: cs ? cs.zIndex : '',
      alpha: c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] }; });
  const mid = await layer();
  check('mid-drag the plate under the canvas moves by a transform, and the canvas is clear over it', mid.shown && mid.under && /^translate\(/.test(mid.tf) && mid.pe === 'none' && mid.wc === 'transform' && mid.z === '-1' && mid.alpha === 0, mid);
  await page.mouse.up(); await sleep(700);
  const end = await layer();
  check('settled, the full picture covers it and it is hidden', !end.shown && end.alpha === 255, end);
  await go('nation'); await sleep(600);
  check('the World map left: let go', (await pic()).fill === 0);
}

/* 5. other nations' saves (22 Dec 2026; test/map-saves.test.mjs has the rules): one that moves the land is drawn at once
   when the map is still, held while it is dragged and drawn once after; one with only running figures draws nothing */
{
  await go('map'); await view(4); await sleep(900);
  await page.evaluate(() => { const G = window.__game, S = G.S, K = window.EDICTUM_PROBE.msv;
    window.__nb = { ...S.world, tst: { ...G.clone(S.nation), name: 'Cobble', updatedAt: 1 } }; S.world = window.__nb; K.MSV.at = 0;
    window.__save = more => { const w0 = S.world; S.world = { ...w0, tst: { ...w0.tst, ...more } }; K.mapSaves(w0, {}); };
    window.__pn = 0; new MutationObserver(() => { window.__pn++; }).observe(document.getElementById('map-panel'), { childList: true }); });
  const st = () => page.evaluate(() => { const M = window.EDICTUM_PROBE.msv.MSV; return { drawn: M.drawn, owed: M.due > 0, panel: window.__pn, draws: window.__draws }; });
  const s0 = await st(); await page.evaluate(() => window.__save({ claims: [{ c: 1, t: 1 }] })); const s1 = await st();
  check('another nation’s land moves: the panel is drawn at once', s1.drawn === s0.drawn + 1 && s1.panel > s0.panel && !s1.owed, [s0, s1]);
  await until(async () => (await st()).draws > s0.draws, 3000); check('and the map', (await st()).draws > s0.draws);
  await page.evaluate(() => { window.EDICTUM_PROBE.msv.MSV.at = 0; });
  const bx = await page.evaluate(() => { const c = document.querySelector('canvas.map-cv[data-map="main"]'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await sleep(500); const s2 = await st(); await page.mouse.move(bx.x, bx.y); await page.mouse.down();
  for (let i = 1; i <= 24; i++) { await page.mouse.move(bx.x - 8 * i, bx.y - 4 * i); if (i % 8 === 4) await page.evaluate(i => window.__save({ claims: [{ c: i, t: i }] }), i); await sleep(16); }
  const s3 = await st();
  check('three saves while the map is dragged: held', s3.drawn === s2.drawn && s3.panel === s2.panel && s3.owed, [s2, s3]);
  await page.mouse.up(); await until(async () => !(await st()).owed, 4000); const s4 = await st();
  check('let go: drawn once', s4.drawn === s2.drawn + 1 && !s4.owed, [s3, s4]);
  await sleep(900); const s5 = await st();
  await page.evaluate(() => window.__save({ updatedAt: 9, pop: 9, stock: { food: 1 }, answered: [1] })); await sleep(900); const s6 = await st();
  check('a save with only running figures draws nothing now, and is owed', s6.drawn === s5.drawn && s6.owed, [s5, s6]);
  await page.evaluate(() => window.__save({ name: 'Cobbleton' })); await until(async () => !(await st()).owed, 6000); const s7 = await st();
  check('and goes with the next one that shows', s7.drawn === s5.drawn + 1 && !s7.owed, [s6, s7]);
  /* 6. zooming draws fewer plates on the way: eight times in, one (three before); eight times out, two (three before) */
  const zoom = (a, b) => page.evaluate(async ([a, b]) => { const G = window.__game, cv = document.querySelector('canvas.map-cv[data-map="main"]'), r = cv.getBoundingClientRect();
    G.MD.centerMain(G.S.nation.cities[0].c, a); G.MTP().redrawMaps(); await new Promise(f => setTimeout(f, 1500));
    const seen = new Set(), V = () => cv._mm && cv._mm.plate && cv._mm.plate.v, n = 40, dy = -Math.log(b / a) / n / 0.005; const v0 = V(); if (v0) seen.add(v0);
    for (let i = 0; i < n; i++) { cv.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, ctrlKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true })); await new Promise(f => requestAnimationFrame(f)); const v = V(); if (v) seen.add(v); }
    return { plates: seen.size - (v0 ? 1 : 0), z: G.S.mapViews.main.z, s: V() && V().s }; }, [a, b]);
  const zi = await zoom(1.5, 12); check('zooming in eight times draws one plate on the way', zi.plates <= 1 && zi.z > 11.5, zi);
  const zo = await zoom(12, 1.5); check('zooming out eight times draws two at most', zo.plates <= 2 && zo.z < 1.6, zo);
  await sleep(900); const e2 = await page.evaluate(() => { const c = document.querySelector('canvas.map-cv[data-map="main"]'), p = c.parentElement.querySelector(':scope>canvas.map-pl'); return { shown: !!p && p.style.display !== 'none', full: !!c._mmf }; });
  check('settled, the full picture is back', !e2.shown && e2.full, e2);
}

check('no page errors', errors.length === 0, errors);
await browser.close(); server.close();
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all map speed checks passed');

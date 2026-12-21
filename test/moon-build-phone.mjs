// A colony tile selected on the Moon on a phone or a tablet: the panel with the buildings opens and can be used.
// Bug VIT-QQKKU (19 Dec 2026): on a smartphone, "Build here" did nothing. Below 1100 px every map's side panel becomes a
// sheet fixed to the foot of the screen that only peeks 50 px (the region map opens it with its grab handle), and the
// Space page's panel picked that up too, with no way to open it: the phone bar's "Build here" scrolled to a panel that
// stayed tucked away under the bar. The Space page keeps its panel in the page below the map instead.
//   python3 build.py
//   node test/moon-build-phone.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators), and drives the nation through the test
// probe. Screenshots go to test/out/.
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

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded nation with its capital settled, the Lunar Colony complete and a colony landed on the Moon */
async function start(viewport) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 960 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
  await page.goto(BASE);
  await page.fill('#d-name', 'Selenopolis');
  await page.click('#found-btn');
  await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
  const edit = fn => page.evaluate(src => { const G = window.__game, n = G.clone(G.S.nation); (0, eval)('(' + src + ')')(n, Date.now(), G); G.commit(n); G.render(); }, fn.toString());
  await page.evaluate(() => { location.hash = '#map'; }); await sleep(600);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'map-suggest'; document.body.appendChild(b); b.click(); b.dataset.act = 'settle'; b.click(); b.remove(); });
  await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0 || !!window.__game.S.nation.loc));
  /* the Space page already open (its prelude answered) and its tour already seen: test/space-gate.mjs covers both */
  await edit((n, now) => { delete n.onb; n.stock = { food: 5000, timber: 5000, iron: 5000, oil: 5000, goods: 5000 }; n.stockAt = now; n._stockSet = true; n.mc.p = { o: 0, t: now - 1000 }; n.tut = Object.assign({}, n.tut, { g: ((n.tut && n.tut.g) || '') + 's' }); const c = n.cities[0]; c.b = (c.b || []).concat({ k: 'lunar', s: now - 5 * 864e5, d: now - 864e5 }); });
  const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); await sleep(400); };
  await go('space');
  await page.evaluate(() => { const x = document.querySelector('#tut-g .tut-x'); if (x) x.click(); });
  if (!(await page.$('#sp-sub-map.on'))) { await page.evaluate(() => { const b = document.querySelector('[data-act="sp-sub"][data-s="map"]'); if (b) b.click(); }); await sleep(300); }
  /* land on the first tile the landing rules accept along the middle row of the Moon (640 × 400 tiles), away from the
     edges, so the map can centre on it */
  const landed = await page.evaluate(() => {
    const G = window.__game;
    for (let c = 200 * 640 + 160; c < 200 * 640 + 480; c++) { G.S.spSel = { b: 'moon', c }; G.S.spMsg = ''; G.render(); const b = document.querySelector('#sp-panel [data-act="sp-land"]'); if (b) { b.click(); break; } }
    G.S.spSel = null; G.render();
    return !!(G.S.nation.sp && G.S.nation.sp.moon);
  });
  return { ctx, page, errors, edit, go, landed };
}
/* the first Build button in the panel: on screen, and the element a tap at its middle reaches (not the bar at the foot,
   the tab bar or the map) */
const buildHit = p => p.evaluate(() => {
  const b = document.querySelector('#sp-panel [data-act="sp-build"]'); if (!b) return { why: 'no Build button' };
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, el = document.elementFromPoint(x, y);
  return { on: r.top >= 0 && r.bottom <= innerHeight, reach: !!el && (el === b || b.contains(el)), at: el ? String(el.className || el.tagName) : null, x: Math.round(x), y: Math.round(y), vh: innerHeight };
});

for (const [vp, tag] of [[{ width: 375, height: 812 }, 'phone'], [{ width: 1024, height: 700 }, 'tablet'], [{ width: 1280, height: 551 }, 'laptop']]) {
  const t = await start(vp), p = t.page;
  check(`${tag}: a colony has landed on the Moon`, t.landed);
  if (!t.landed) { await t.ctx.close(); continue; }
  /* the player taps the colony's own tile on the map, which has nothing built on it yet: “my colony” centres the map
     on it, then a tap in the middle of the map selects it */
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.click('[data-act="sp-me"]'); await sleep(300);
  const cv = await p.$('canvas.sp-cv:not([data-mode])');
  await cv.scrollIntoViewIfNeeded();
  const box = await cv.boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const picked = await until(() => p.evaluate(() => { const G = window.__game; return !!G.S.spSel && G.S.spSel.c === G.S.nation.sp.moon.c; }), 3000);
  check(`${tag}: tapping the colony on the map selects its tile`, !!picked);
  await sleep(900);
  const info = await p.evaluate(() => {
    const pn = document.getElementById('sp-panel'), s = getComputedStyle(pn);
    const bar = document.querySelector('.sp-selbar'), go = bar && bar.querySelector('[data-act="sp-sb-go"]');
    return { pos: s.position, tf: s.transform, bar: !!bar && getComputedStyle(bar).display !== 'none', go: go ? go.textContent : '', list: !!pn.querySelector('#sp-build [data-act="sp-build"]') };
  });
  check(`${tag}: the panel sits in the page, not in a sheet tucked away at the foot of the screen`, info.pos !== 'fixed' && (info.tf === 'none' || info.tf === 'matrix(1, 0, 0, 1, 0, 0)'), info);
  check(`${tag}: the panel lists the buildings for the selected tile`, info.list, info);
  if (tag === 'phone') {
    check(`${tag}: the bar at the foot of the screen offers “Build here”`, info.bar && /Build here/.test(info.go), info);
    await p.click('.sp-selbar [data-act="sp-sb-go"]');
    await sleep(900);
  }
  /* on a phone “Build here” scrolls to the list, on a tablet the tap on the map does; a laptop has it beside the map */
  if (tag === 'laptop') { await p.evaluate(() => document.querySelector('#sp-panel [data-act="sp-build"]').scrollIntoView({ block: 'center' })); await sleep(300); }
  const hit = await buildHit(p);
  check(`${tag}: the first building’s Build button is on screen and takes the tap, with no more scrolling`, hit.on && hit.reach, hit);
  if (tag === 'phone') await p.screenshot({ path: path.join(OUT, 'moon-build-phone-list.png') });
  if (hit.on && hit.reach) {
    const b0 = await p.evaluate(() => window.__game.S.nation.sp.moon.b || '');
    await p.mouse.click(hit.x, hit.y);
    check(`${tag}: tapping it starts the building`, !!(await until(() => p.evaluate(b0 => (window.__game.S.nation.sp.moon.b || '') !== b0, b0), 3000)));
  }
  await p.screenshot({ path: path.join(OUT, `moon-build-${tag}.png`) });
  check(`${tag}: no sideways scrolling`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  check(`${tag}: no page errors`, !t.errors.length, t.errors);
  await t.ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

// The map of the Moon in full screen, and the ground of the Moon and Mars by WebGL (docs/map-webgl.md, The Moon and Mars):
// the button, the bar, the wheel, the panel beside it or the bar at the foot of a phone, and every way out; the same colours
// by WebGL as on the canvas at every zoom, also where a body is first seen from close by; a colony that grows; and the
// canvas where the device has no graphics chip.
//   python3 build.py
//   node test/moon-map.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators). The browser of the tests has no graphics
// chip, so the switch is set to 2, which lets the processor do it.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const asked = [];
const server = http.createServer((q, r) => {
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (/lazy-moongl/.test(name)) asked.push(name);
  let f = path.join(PUB, name);
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader'] });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 8000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

/* a founded nation with its capital settled, the Lunar Colony complete and a colony landed on the Moon */
async function start(viewport, gl) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 960 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(gl => { window.EDICTUM_PROBE = g => { window.__game = g; }; if (gl != null) localStorage.setItem('statehood.mapopt.gl', String(gl)); }, gl);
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
/* what is on the screen: whether an element is there to be seen and pressed at its middle */
const state = p => p.evaluate(() => {
  const S = window.__game.S, w = document.querySelector('.sp-wrap'), r = w && w.getBoundingClientRect(), seen = q => { const e = document.querySelector(q); if (!e) return false; const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return false; const t = document.elementFromPoint(Math.min(innerWidth - 2, b.left + b.width / 2), Math.min(innerHeight - 2, b.top + Math.min(20, b.height / 2))); return !!t && e.contains(t); };
  return { full: !!document.querySelector('.sp-wrap.is-full'), fs: !!S.mapFs, open: document.documentElement.classList.contains('map-full-open'), whole: !!r && r.left === 0 && r.top === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, bar: seen('.map-fs-bar'), panel: seen('#sp-panel'), foot: seen('.sp-selbar'), gl: !!(w && w.querySelector(':scope>.map-gl')), z: S.spV && S.spV.moon ? S.spV.moon.z : 0, view: S.view };
});
const press = async (p, q) => { const at = await p.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getBoundingClientRect().width > 1); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (!at) return false; await p.mouse.click(...at); await sleep(450); return true; };
const FS = '.sp-wrap [data-act="map-fs"]';

for (const [vp, tag] of [[{ width: 1280, height: 800 }, 'desktop'], [{ width: 390, height: 844 }, 'phone']]) {
  const t = await start(vp, 2), p = t.page; let s;
  check(`${tag}: a colony has landed`, t.landed); await until(async () => (await state(p)).gl, 30000); s = await state(p); check(`${tag}: the ground lies under the map, by WebGL`, s.gl && !s.full, s);
  check(`${tag}: full screen`, await press(p, FS)); s = await state(p); check(`${tag}: it covers the window, with its bar`, s.full && s.open && s.whole && s.bar && s.gl, s);
  check(`${tag}: the Moon, seen whole on the page, fills it`, s.z > 1, s.z); await p.keyboard.press('Escape'); await sleep(400); s = await state(p); check(`${tag}: Escape ends it, and the Moon is whole again`, !s.full && !s.fs && !s.open && s.z === 1 && s.gl, s);
  await press(p, FS); const z0 = (await state(p)).z; await p.mouse.move(vp.width * 0.4, vp.height * 0.5); for (let k = 0; k < 5; k++) { await p.mouse.wheel(0, -120); await sleep(40); } await sleep(300); s = await state(p); check(`${tag}: the wheel zooms without Ctrl`, s.full && s.z > z0 * 1.3, [z0, s.z]);
  /* one of the colony's tiles, in the middle of the screen */
  await p.evaluate(() => { const { S, render } = window.__game, B = window.EDICTUM_PROBE.mgl().SPB.moon, c = S.nation.sp.moon.c; Object.assign(S.spV.moon, { z: 24, cx: Math.sqrt(3) * 10 * (c % B.COLS + 0.5 * (Math.floor(c / B.COLS) & 1) + 0.5), cy: 15 * Math.floor(c / B.COLS) + 10 }); render(); }); await sleep(500);
  await p.mouse.click(vp.width / 2, vp.height / 2); await sleep(600); s = await state(p); const sel = await p.evaluate(() => { const S = window.__game.S; return !!S.spSel && S.spSel.c === S.nation.sp.moon.c; });
  check(`${tag}: a tile selected: ${tag === 'phone' ? 'the bar at the foot' : 'the panel beside the map'} says what it is`, sel && s.full && (tag === 'phone' ? s.foot && !s.panel : s.panel && !s.foot), s);
  if (tag === 'phone') { await press(p, '.sp-selbar [data-act="sp-sb-go"]'); await sleep(600); s = await state(p); check('phone: “Build here” leaves full screen for the panel', !s.full && !s.open && await p.evaluate(() => { const b = document.querySelector('#sp-panel [data-act="sp-build"]'); return !!b && b.getBoundingClientRect().width > 0; }), s); await press(p, FS); }
  await press(p, '.map-fs-bar [data-act="map-fs-close"]'); s = await state(p); check(`${tag}: Close closes it, where the player had zoomed to`, !s.full && !s.open && s.z === 24, s);
  await press(p, FS); await p.evaluate(() => { location.hash = '#nation'; }); await until(async () => (await state(p)).view === 'nation'); await sleep(400); s = await state(p); check(`${tag}: another page ends it, and its canvas goes`, !s.fs && !s.open && !s.gl, s);
  check(`${tag}: no page errors`, !t.errors.length, t.errors);

  if (tag === 'desktop') {
    /* 2. the ground: the average colour of each square of 30 pixels, all the canvases over each other, without WebGL and with it.
       Mars comes first, from close by: nothing of it has been drawn before */
    const see = (id, z, gl, at) => p.evaluate(async ([id, z, gl, at]) => {
      const m = window.EDICTUM_PROBE.mgl(), B = m.SPB[id], S = m.S; m.setMapOpt('gl', gl); let h = document.getElementById('mm'); if (!h) { h = document.createElement('div'); h.id = 'mm'; h.style.cssText = 'position:fixed;left:0;top:0;width:600px;z-index:99999;background:#888'; document.body.appendChild(h); }
      (S.spV = S.spV || {})[id] = { z, cx: at ? at[0] : B.W / 2, cy: at ? at[1] : B.H / 2 }; h.innerHTML = m.spBox(B, ''); const w = h.firstElementChild; w.style.cssText = 'width:600px;height:360px;max-height:none;aspect-ratio:auto'; m.initMaps(); const cv = w.querySelector('.sp-cv'); m.spDraw(cv); const t = performance.now(); do await new Promise(r => setTimeout(r, 200)); while (performance.now() - t < 12000 && B.ov && B.ov.done && B.ov.done.some(v => !v)); m.spDraw(cv); await new Promise(r => setTimeout(r, 100)); m.spDraw(cv);
      const o = document.createElement('canvas'), W = cv.clientWidth, H = cv.clientHeight; o.width = W; o.height = H; const g = o.getContext('2d', { willReadFrequently: true }), u = w.querySelector(':scope>.map-gl'); if (u) g.drawImage(u, 0, 0, W, H); g.drawImage(cv, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, q = []; for (let y = 0; y + 30 <= H; y += 30) for (let x = 0; x + 30 <= W; x += 30) { const s = [0, 0, 0, 0]; for (let b = 0; b < 30; b += 2) for (let a = 0; a < 30; a += 2) for (let e = 0; e < 4; e++) s[e] += d[((y + b) * W + x + a) * 4 + e] / 225; q.push(s); }
      return { q, live: !!u, why: m.SPGL.last }; }, [id, z, gl, at]);
    const far = (a, b) => { const d = a.q.map((q, k) => Math.max(...q.map((v, e) => Math.abs(v - b.q[k][e])))); return { mean: +(d.reduce((x, y) => x + y, 0) / d.length).toFixed(2), worst: +Math.max(...d).toFixed(1), live: [a.live, b.live], why: b.why }; };
    for (const [id, z] of [['mars', 14], ['mars', 1], ['moon', 1], ['moon', 5], ['moon', 30]]) { const b = await see(id, z, 2), a = await see(id, z, 0), r = far(a, b); check(`${id} at ${z} times: the canvas's colours`, !a.live && b.live && a.q.every(q => q[3] > 254) && b.q.every(q => q[3] > 254) && r.mean < 4 && r.worst < 30, r); }
    /* 3. a colony that grows shows it */
    await t.go('space'); const own = await p.evaluate(() => { const n = window.__game.S.nation, c = n.sp.moon.c, B = window.EDICTUM_PROBE.mgl().SPB.moon; return [Math.sqrt(3) * 10 * (c % B.COLS + 0.5 * (Math.floor(c / B.COLS) & 1) + 0.5), 15 * Math.floor(c / B.COLS) + 10]; }), a = await see('moon', 40, 2, own);
    const grew = await p.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(), W = m.spWorld(m.SPB.moon), C = W.cols.find(x => x.me); return C ? C.held.length : 0; });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#sp-panel button')].find(x => /^Claim the best/.test(x.textContent.trim())); if (b) b.click(); }); const b = await see('moon', 40, 2, own), c = await see('moon', 40, 0, own), more = await p.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(), C = m.spWorld(m.SPB.moon).cols.find(x => x.me); return C ? C.held.length : 0; });
    check('a colony that grows has its new tiles at once', more > grew && far(a, b).worst > 12 && far(c, b).worst < 30, { grew, more, before: far(a, b), canvas: far(c, b) }); check('its file is fetched once, and no page errors', new Set(asked).size === 1 && !t.errors.length, [asked, t.errors]);
  }
  await t.ctx.close();
}

/* 4. as a player has it, on a device without a graphics chip: the canvas, in full screen too */
{
  const t = await start({ width: 1000, height: 700 }), p = t.page; await sleep(1500); await press(p, FS); const s = await state(p), r = await p.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(), c = document.querySelector('.sp-cv'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return { pick: m.mglPick(), alpha: d[3], moon: m.moon ? m.moon.why() : 'not in' }; });
  check('no graphics chip: the ground is on the canvas', r.pick === 1 && !s.gl && s.full && s.whole && r.alpha === 255 && r.moon !== '', [s, r]); check('no page errors there', !t.errors.length, t.errors); await t.ctx.close();
}

await browser.close(); server.close();
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all checks of the Moon map passed');

// The World map's land by WebGL, a trial behind a switch, in the page (docs/map-webgl.md): off by default, with nothing
// fetched; put on, the land has the 2D map's colours, new land and a map lens show at once; a swipe moves the land in every
// frame; and the 2D map is back when the map is tilted, when the browser takes the drawing away and when it is put off.
//   python3 build.py
//   node test/map-webgl.mjs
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
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (/lazy-mapgl/.test(name)) asked.push(name);
  let f = path.join(PUB, name);
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader'] });

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 15000) { const t = Date.now(); for (;;) { let v; try { v = await f(); } catch (e) { v = false; } if (v || Date.now() - t > ms) return v; await sleep(150); } }

const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 } }), page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.EDICTUM_PROBE = g => { window.__game = g; }; });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.fill('#d-name', 'Lampwick'); await page.click('#found-btn');
await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view);
const go = async v => { await page.evaluate(v => { location.hash = '#' + v; }, v); await until(() => page.evaluate(v => window.__game.S.view === v, v)); };
const act = a => page.evaluate(a => { const b = document.createElement('button'); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, a);
await go('map'); await sleep(400); await act('map-suggest'); await act('settle');
await until(() => page.evaluate(() => (window.__game.S.nation.cities || []).length > 0)); await sleep(300);
await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(x => /^Later$/.test(x.textContent.trim())); if (b) b.click(); });

await page.evaluate(() => {
  const M = () => window.EDICTUM_PROBE.mgl(), cv = () => document.querySelector('canvas.map-cv[data-map="main"]');
  window.__see = z => { const m = M(), c = m.S.nation.cities[0].c, v = m.viewOf('main', cv()); Object.assign(v, { z, cx: m.MAP.cx[c], cy: m.MAP.cy[c] }); m.redrawMaps(); };
  window.__is = () => { const m = M(), w = cv().parentElement, g = w.querySelector(':scope>canvas.map-gl'); return { pick: m.mglPick(), state: m.mglState(), gl: !!g, drawn: !!cv()._mgl, err: m.MGL_ERR.n, sw: !!document.querySelector('[data-mgl]') }; };
  /* what the player sees of the land: the average colour of each square of 40 pixels, all the map's canvases over each other
     (the moving overlay aside). Without the top left corner: the season's label there is painted over by the 2D map when
     the globe goes round the screen more than once, and stays with WebGL */
  window.__look = () => { const m = M(), c = cv(); m.drawMap(c); const w = c.clientWidth, h = c.clientHeight, o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true });
    for (const k of c.parentElement.querySelectorAll(':scope>canvas.map-gl')) g.drawImage(k, 0, 0, w, h); g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, out = [], N = 40;
    for (let y = 0; y + N <= h; y += N) for (let x = 0; x + N <= w; x += N) { if (y < 40 && x < 200) continue; const s = [0, 0, 0]; for (let b = 0; b < N; b += 2) for (let a = 0; a < N; a += 2) { const j = ((y + b) * w + x + a) * 4; s[0] += d[j]; s[1] += d[j + 1]; s[2] += d[j + 2]; } out.push(s.map(v => v / 400)); } return out; };
  window.__set = v => M().setMapOpt('gl', v);
});
const is = () => page.evaluate(() => window.__is()), set = v => page.evaluate(v => window.__set(v), v), look = () => page.evaluate(() => window.__look()), see = z => page.evaluate(z => window.__see(z), z);
const diff = (a, b) => { const d = a.map((p, k) => Math.max(...p.map((v, i) => Math.abs(v - b[k][i])))); return { mean: d.reduce((x, y) => x + y, 0) / d.length, worst: Math.max(...d) }; };
const on = async () => { await set(2); return until(async () => { const s = await is(); return s.state === 'on' && s.gl && s.drawn; }, 40000); };

/* 1. off */
{ const s = await is(); check('off by default: no switch for a player, no canvas, nothing fetched', !s.pick && !s.sw && !s.gl && !asked.length, [s, asked]); }

/* 2. on: the same colours, far, middle and near */
await sleep(4000); // the sea and the relief are worked out in slices after the map is first opened
const Z = [1, 5, 14], flat = []; for (const z of Z) { await see(z); await sleep(300); flat.push(await look()); }
check('put on, it draws', await on(), await is()); check('its file is fetched once', asked.length === 1, asked);
for (let k = 0; k < Z.length; k++) { await see(Z[k]); await sleep(300); const d = diff(flat[k], await look()), s = await is(); check(`the land has the 2D map's colours at ${Z[k]} times`, s.gl && s.drawn && d.mean < 3 && d.worst < 24, [d, s]); }
check('the switch shows for whoever has it on', (await is()).sw);

/* 3. a swipe: the land follows in every frame, without the map being drawn in full */
{
  await see(6); await sleep(500);
  /* somewhere on the map that nothing lies over */
  const at = await page.evaluate(() => { const cv = document.querySelector('canvas.map-cv[data-map="main"]'); cv.scrollIntoView({ block: 'center' }); const b = cv.getBoundingClientRect(); for (let y = b.top + b.height * 0.75; y > b.top + 40; y -= 20) if ([0.75, 0.6, 0.45, 0.35].every(f => document.elementFromPoint(b.left + b.width * f, y) === cv)) return { x: b.left + b.width * 0.75, y }; return null; });
  await sleep(700);
  const r = await page.evaluate(async at => { const cv = document.querySelector('canvas.map-cv[data-map="main"]'), m = window.EDICTUM_PROBE.mgl(), frame = () => new Promise(f => requestAnimationFrame(f)), x0 = m.viewOf('main', cv).cx;
    const ev = (t, x) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 77, pointerType: 'mouse', button: 0, buttons: t === 'pointerup' ? 0 : 1, isPrimary: true, clientX: x, clientY: at.y, bubbles: true, cancelable: true }));
    ev('pointerdown', at.x); for (let k = 1; k <= 3; k++) { ev('pointermove', at.x - 6 * k); await frame(); }
    const n0 = m.mod.info().draws, a0 = cv._at; let gap = 0, t = performance.now();
    for (let k = 1; k <= 16; k++) { ev('pointermove', at.x - 18 - 15 * k); await frame(); const u = performance.now(); gap = Math.max(gap, u - t); t = u; }
    const pl = cv.parentElement.querySelector(':scope>canvas.map-pl'), out = { frames: m.mod.info().draws - n0, full: cv._at !== a0, gap: Math.round(gap), shown: !!pl && pl.style.display !== 'none', moved: m.viewOf('main', cv).cx !== x0 }; ev('pointerup', at.x - 258); return out; }, at);
  /* a map still for 150 ms is drawn in full: on a machine that stops that long between two moves, rightly so */
  check('a swipe draws the land in its frames, under a plate of the names', r.moved && r.frames >= 5 && (r.shown || r.gap > 120), r);
  check('and no full picture on the way', !r.full || r.gap > 120, r);
  await sleep(1200); const s = await is(); check('let go: the full picture, over the land', s.gl && s.drawn, s);
}

/* 4. a map lens and the 2D map beside each other */
{
  const lens = v => page.evaluate(v => window.EDICTUM_PROBE.mgl().setMapOpt('lens', v), v);
  await see(5); await lens('wealth'); await sleep(500); const a = await look(); await set(0); await sleep(500); const b = await look(), d = diff(a, b); check('a lens has the same colours', d.mean < 3 && d.worst < 24, d);
  await lens('pol'); await on();
}

/* 5. the 2D map when it cannot draw */
{
  const tilt = () => page.evaluate(() => document.querySelector('.map-wrap.map-main [data-act="map-tilt"]').click());
  await tilt(); await sleep(500); let s = await is(); check('tilted: the 2D map', !s.gl && !s.drawn && /tilted/.test(s.state), s);
  await tilt(); await until(async () => (await is()).gl); s = await is(); check('and back', s.gl && s.drawn, s);
  await page.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(); window.__lost = m.mod.info().gl.getExtension('WEBGL_lose_context'); window.__lost.loseContext(); });
  await until(async () => !(await is()).gl); s = await is(); check('taken away by the browser: the 2D map', !s.gl && !s.drawn, s);
  const d = diff(flat[1], (await see(5), await sleep(400), await look())); check('whole', d.mean < 3 && d.worst < 24, d);
  await page.evaluate(() => window.__lost.restoreContext()); await until(async () => { const x = await is(); return x.gl && x.drawn; }, 40000); s = await is(); check('given back: WebGL again', s.gl && s.drawn && s.state === 'on', s);
  const e = diff(flat[1], await look()); check('with the same colours', e.mean < 3 && e.worst < 24, e);
}

/* 6. leaving the map and coming back; putting it off */
{
  await go('nation'); await sleep(700); check('its canvas goes with the page', await page.evaluate(() => !document.querySelector('canvas.map-gl')));
  await go('map'); await until(async () => (await is()).drawn); let s = await is(); check('and comes back with it', s.gl && s.drawn, s);
  await page.evaluate(() => { const b = document.querySelector('[data-mgl]'); b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(500);
  s = await is(); check('put off: the 2D map, and the switch is gone for a player', !s.pick && !s.gl && !s.drawn && !s.sw, s); check('no drawing errors', s.err === 0, s);
}

check('no page errors', errors.length === 0, errors);
await browser.close(); server.close();
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all map WebGL checks passed');

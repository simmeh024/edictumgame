// The maps' land by WebGL in the page (docs/map-webgl.md): on by default, and the 2D map where the device has no graphics
// chip; put off, nothing is fetched; drawn, the land has the 2D map's colours on every kind of map, its rivers and hex signs lie where that map has them, summer and
// winter, new land and a map lens show at once; a swipe moves the land and the names in every frame, and ends with the names
// where a fresh picture has them; and the 2D map is back when the browser takes the drawing away and when it is put off.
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
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (/lazy-map(gl|names)/.test(name)) asked.push(name);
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

/* 1. on by default: the file is fetched and finds no chip, so the maps stay on the canvas and the names' file is not asked for.
   Put off, nothing is fetched on the next visit */
{
  const now = () => page.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(), b = document.querySelector('[data-mgl]'); return { pick: m.mglPick(), state: m.mglState(), sw: b ? b.checked : null, gl: !!document.querySelector('.map-gl') }; });
  await until(async () => /^not possible/.test((await now()).state), 20000); let s = await now();
  check('on by default, with the switch for every player', s.pick === 1 && s.sw === true, s); check('no graphics chip: the 2D map', !s.gl && s.state === 'not possible in this browser' && asked.length === 1 && /mapgl/.test(asked[0]), [s, asked]);
  await page.evaluate(() => document.querySelector('[data-mgl]').click()); await until(async () => !(await now()).pick);
  asked.length = 0; await page.reload(); await page.waitForFunction(() => window.__game && window.__game.S.nation && window.__game.S.view); await go('map'); await sleep(4000); s = await now();
  check('put off, it stays off, and nothing is fetched', s.pick === 0 && s.sw === false && !s.gl && !asked.length, [s, asked]);
}

await page.evaluate(() => {
  const M = () => window.EDICTUM_PROBE.mgl(), cv = () => document.querySelector('canvas.map-cv[data-map="main"]');
  window.__see = z => { const m = M(), c = m.S.nation.cities[0].c, v = m.viewOf('main', cv()); Object.assign(v, { z, cx: m.MAP.cx[c], cy: m.MAP.cy[c] }); m.redrawMaps(); };
  window.__is = () => { const m = M(), w = cv().parentElement, g = w.querySelector(':scope>canvas.map-gl'); return { pick: m.mglPick(), state: m.mglState(), gl: !!g, drawn: !!cv()._mgl, err: m.MGL_ERR.n + m.MGL_NM.n, names: m.mglNmOn(), sw: !!document.querySelector('[data-mgl]') }; };
  /* what the player sees of the land: the average colour of each square of 40 pixels, all the map's canvases over each other
     (the moving overlay aside) */
  window.__look = () => { const m = M(), c = cv(); m.drawMap(c); const w = c.clientWidth, h = c.clientHeight, o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true });
    for (const k of c.parentElement.querySelectorAll(':scope>canvas.map-gl')) g.drawImage(k, 0, 0, w, h); g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, out = [], N = 40;
    for (let y = 0; y + N <= h; y += N) for (let x = 0; x + N <= w; x += N) { const s = [0, 0, 0]; for (let b = 0; b < N; b += 2) for (let a = 0; a < N; a += 2) { const j = ((y + b) * w + x + a) * 4; s[0] += d[j]; s[1] += d[j + 1]; s[2] += d[j + 2]; } out.push(s.map(v => v / 400)); } return out; };
  window.__set = v => M().setMapOpt('gl', v);
  /* an island of the player's nation right across the seam of the globe, eight hexes wide and high, or none; how much of it is land */
  window.__isle = on => { const S = window.__game.S, A = M().MAP, C = A.COLS, isl = []; if (on) for (let r = 60; r < 68; r++) for (const c of [0, 1, 2, 3, C - 1, C - 2, C - 3, C - 4]) isl.push({ c: r * C + c, t: Date.now() - 1000, i: 1 }); S.nation = { ...S.nation, isl }; M().redrawMaps(); return new Promise(ok => setTimeout(() => ok([64 * C, isl.filter(e => A.T[e.c] === 2).length]), 3000)); };
  /* the room the names of the last full picture have taken, as the marks after them find it. A picture that shows the globe
     more than once is drawn turn by turn, with one list for all: what the layers of a turn add to it (the name of a mountain
     range, say, which lies in the plate and not with these names) is left out, from the last layer's turn to the first's */
  let room = [], list = null, done = 0; const top = draw => ({ stage: 'top', kinds: ['main'], draw: P => { if (P.g.canvas === P.cv) draw(P.boxes); } });
  M().MAP_LAYERS.unshift(top(b => { if (b !== list) { list = b; done = 0; room = []; } room.push(...b.slice(done)); done = b.length; })); M().MAP_LAYERS.push(top(b => { done = b.length; }));
  /* the names as they are put over a plate, ready from the sheet, against the same names painted stroke by stroke: in the room each name has
     (room), how much of it is ink or halo, and how far apart their colours are on average, over the same grey */
  window.__names = () => { const m = M(), c = cv(), N = m.names, v = m.viewOf('main', c), w = c.clientWidth, h = c.clientHeight, s = m.mapScale(c, v); m.drawMap(c); for (let k = 0; k < 4 && m.mglNmAhead(c); k++); const own = room.filter(b => b.x > 4 && b.y > 44 && b.x + b.w < w - 4 && b.y + b.h < h - 4);
    const of = k => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(k, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, T = N.info().tape, flat = document.createElement('canvas'); flat.width = w; flat.height = h; N.play(flat.getContext('2d'), T.paints, Math.round(w / 2 - v.cx * s - T.ox), Math.round(h / 2 - v.cy * s - T.oy)); const a = of(flat), over = document.createElement('canvas'); over.width = c.width; over.height = c.height; const went = N.move(c, over.getContext('2d'), v, s), q = of(over);
    let ink = 0, low = 1, far = 0; for (const b of own) { const x0 = Math.round(b.x), y0 = Math.round(b.y), n = [0, 0], C = [[0, 0, 0], [0, 0, 0]]; let k = 0; for (let y = y0; y < y0 + b.h; y++) for (let x = x0; x < x0 + b.w; x++) { const j = (y * w + x) * 4; k++; [a, q].forEach((d, i) => { const t = d[j + 3] / 255; n[i] += t; for (let e = 0; e < 3; e++) C[i][e] += d[j + e] * t + 128 * (1 - t); }); }
      ink++; low = Math.min(low, n[1] / k); far = Math.max(far, ...C[0].map((t, e) => Math.abs(t - C[1][e]) / k)); } return { names: ink, low: +low.toFixed(2), far: +far.toFixed(1), drawn: N.info().stat.drawn, went }; };
  /* where the names are on the picture now, and on one worked out afresh */
  window.__room = () => { const c = cv(), w = c.clientWidth, h = c.clientHeight, of = () => room.filter(b => b.x > 0 && b.y > 0 && b.x + b.w < w && b.y + b.h < h).map(b => ({ x: b.x, y: b.y, w: b.w })), a = of(); M().drawMap(c); const b = of(); return { n: a.length, m: b.length, off: a.filter(p => !b.some(q => Math.abs(p.x - q.x) < 1.1 && Math.abs(p.y - q.y) < 1.1 && Math.abs(p.w - q.w) < 0.1)).length }; };
  /* the map pixel by pixel, kept under a name; and how alike the fine detail of the land is to the one kept (1: the same, 0:
     nothing in common), where no name or mark lies over it: how much each pixel stands out from those 4 away */
  const shot = () => { const c = cv(), w = c.clientWidth, h = c.clientHeight, of = l => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', { willReadFrequently: true }); for (const k of l) g.drawImage(k, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }; M().drawMap(c); return { w, h, d: of([...c.parentElement.querySelectorAll(':scope>canvas.map-gl'), c]), over: of([c]) }; }, kept = {};
  window.__keep = n => { kept[n] = shot(); };
  window.__alike = n => { const a = kept[n], b = shot(), W = a.w, L = (d, x, y) => { const j = (y * W + x) * 4; return d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11; }, det = (d, x, y) => L(d, x, y) - (L(d, x - 4, y) + L(d, x + 4, y) + L(d, x, y - 4) + L(d, x, y + 4)) / 4;
    let aa = 0, bb = 0, ab = 0, k = 0; for (let y = 44; y < a.h - 4; y++) for (let x = 4; x < W - 4; x++) { if (b.over[(y * W + x) * 4 + 3]) continue; const p = det(a.d, x, y), q = det(b.d, x, y); aa += p * p; bb += q * q; ab += p * q; k++; }
    /* and the water: how many points in the middle of the rivers have the colour they had */
    const m = M(), v = m.viewOf('main', cv()), s = m.mapScale(cv(), v); let pts = 0, same = 0; for (const r of m.rvReady().list) if (r.cls > 1) for (let i = 1; i + 1 < r.pts.length; i++) { const x = Math.round(((r.pts[i][0] + r.pts[i + 1][0]) / 2 - v.cx) * s + W / 2), y = Math.round(((r.pts[i][1] + r.pts[i + 1][1]) / 2 - v.cy) * s + a.h / 2); if (x < 4 || y < 44 || x > W - 4 || y > a.h - 4) continue; const j = (y * W + x) * 4; if (b.over[j + 3]) continue; pts++; if (Math.max(...[0, 1, 2].map(e => Math.abs(a.d[j + e] - b.d[j + e]))) <= 24) same++; }
    return { alike: +(ab / Math.sqrt(aa * bb || 1)).toFixed(3), land: +(k / (W * (a.h - 48))).toFixed(2), water: pts, same }; };
  window.__at = (c, z) => { const m = M(), v = m.viewOf('main', cv()); Object.assign(v, { z, cx: m.MAP.cx[c], cy: m.MAP.cy[c] }); m.redrawMaps(); };
  /* places with something to see: a wide river, a lake, woods, hills, peaks */
  window.__spots = () => { const m = M(), R = m.rvReady(), A = m.MAP, near = p => { let b = 0, d = 1e9; for (let i = 0; i < A.N; i++) { const q = Math.hypot(A.cx[i] - p[0], A.cy[i] - p[1]); if (q < d) { d = q; b = i; } } return b; }, mid = k => { let b = -1, n = 0; for (let i = A.COLS * 20; i < A.N - A.COLS * 20; i++) { if (m.paintOf(i) !== k) continue; let s = 0; for (let e = 0; e < 6; e++) { const j = A.nbr[i * 6 + e]; if (j < 0 || m.paintOf(j) !== k) continue; s++; for (let f = 0; f < 6; f++) { const q = A.nbr[j * 6 + f]; if (q >= 0 && m.paintOf(q) === k) s++; } } if (s > n) { n = s; b = i; } } return b; };
    const r = R && R.list.slice().sort((a, b) => b.cls - a.cls || b.pts.length - a.pts.length)[0], L = R && R.lakes.slice().sort((a, b) => b.cells.length - a.cells.length)[0]; return Object.entries({ river: r ? near(r.pts[r.pts.length * 2 / 3 | 0]) : -1, lake: L ? L.cells[0] : -1, woods: mid(5), hills: mid(3), peaks: mid(4) }).filter(e => e[1] >= 0); };
  /* the colour in the middle of the largest lake, from so far away that a hex is 10 pixels wide */
  window.__lake = () => { const m = M(), L = m.rvReady().lakes.slice().sort((a, b) => b.cells.length - a.cells.length)[0]; if (!L) return null; const v = m.viewOf('main', cv()); v.z = 5; v.z = 50 / (m.mapScale(cv(), v) * m.HEX_W); v.cx = L.x; v.cy = L.y; m.redrawMaps(); const p = shot(), j = ((p.h >> 1) * p.w + (p.w >> 1)) * 4; return p.over[j + 3] && cv()._mgl ? 'hidden' : [...p.d.slice(j, j + 3)]; };
  /* the commands that draw a hex's sign, measured from the hex's middle: hexes with one number must have the same ones */
  window.__same = () => { const m = M(), A = m.MAP, T = m.mapTerr('main'), col = cv()._mmcol, XY = { moveTo: 2, lineTo: 2, quadraticCurveTo: 4, arc: 2 }, P2 = window.Path2D; let ox = 0, oy = 0;
    const rec = log => new Proxy({}, { get: (o, k) => (k === 'log' ? log : (...a) => { log.push(k + '(' + a.map((v, n) => (typeof v === 'number' ? (n < (XY[k] || 0) ? v - (n & 1 ? oy : ox) : k === 'translate' ? 0 : v).toFixed(3).replace(/^-(0\.000)$/, '$1') : v && v.log ? v.log.join() : String(v))).join() + ')'); }), set: (o, k, v) => { log.push(k + '=' + v); return true; } });
    const ops = (i, s) => { ox = A.cx[i]; oy = A.cy[i]; const log = []; window.Path2D = function () { return rec([]); }; try { m.mglSign(rec(log), i, s, col, T, false); } finally { window.Path2D = P2; } return log.join(';'); };
    const K = m.mglSignKeys(T, m.seaState()), by = new Map(), out = { kinds: 0, tried: 0, bad: [] }; for (let i = 0; i < K.length; i++) { const a = by.get(K[i]); if (!a) by.set(K[i], [i]); else a.push(i); }
    out.kinds = by.size - 1; for (const [k, a] of by) for (const s of k ? [0.8, 1.2, 2] : [2]) { const p = ops(a[0], s); for (let n = 1; n <= 8; n++) { const j = a[Math.floor((a.length - 1) * n / 8)]; out.tried++; if (ops(j, s) !== p && out.bad.length < 5) out.bad.push([k, a[0], j]); } } return out; };
  /* the colour of a peak's hex c beside its summit, where the snow cap lies, and of the same hex low down, where none does */
  window.__cap = c => { const m = M(), v = m.viewOf('main', cv()), p = shot(), s = m.mapScale(cv(), v), at = (x, y) => { const j = (Math.round((m.MAP.cy[c] + y - v.cy) * s + p.h / 2) * p.w + Math.round((m.MAP.cx[c] + x - v.cx) * s + p.w / 2)) * 4; return [...p.d.slice(j, j + 3)]; }; return { gl: !!cv()._mgl, top: at(3, -3.5), low: at(3, 6.5), snow: m.seaState().snow[c] }; };
  window.__flat = v => M().axSet('mf', v, true);
  /* the depth of winter wherever the region lies: the year's middle temperatures lowered, and the clock put on past the next step */
  window.__winter = d => { const m = M(), B = m.seaState().B; for (let i = 0; i < B.tb.length; i++) B.tb[i] -= d; m.seaClock(d > 0 ? Date.now() + 30 * 864e5 : null); const st = m.seaState(); return { ice: st.nCold, snow: st.nSnow }; };
});
const is = () => page.evaluate(() => window.__is()), set = v => page.evaluate(v => window.__set(v), v), look = () => page.evaluate(() => window.__look()), see = z => page.evaluate(z => window.__see(z), z);
const diff = (a, b) => { const d = a.map((p, k) => Math.max(...p.map((v, i) => Math.abs(v - b[k][i])))); return { mean: d.reduce((x, y) => x + y, 0) / d.length, worst: Math.max(...d) }; };
const on = async () => { await set(2); return until(async () => { const s = await is(); return s.state === 'on' && s.gl && s.drawn; }, 40000); };

/* 2. on: the same colours, far, middle and near */
await sleep(4000); // the sea and the relief are worked out in slices after the map is first opened
const Z = [1, 5, 14], flat = []; for (const z of Z) { await see(z); await sleep(300); flat.push(await look()); }
check('put on, it draws', await on(), await is()); check('its two files are fetched, once', asked.length === 2 && new Set(asked).size === 2, asked);
for (let k = 0; k < Z.length; k++) { await see(Z[k]); await sleep(300); const d = diff(flat[k], await look()), s = await is(); check(`the land has the 2D map's colours at ${Z[k]} times`, s.gl && s.drawn && d.mean < 3 && d.worst < 24, [d, s]); }
/* and where the globe comes round, with an island across the seam: the 2D map laid the end of one turn, sea, over the start of the
   next. By its zoomed-out picture, its tiles and its hexes one by one */
{
  const [c, n] = await page.evaluate(() => window.__isle(true)), at = z => page.evaluate(([c, z]) => window.__at(c, z), [c, z]), Q = [3, 9, 14, 30], was = []; check('an island across the seam', n === 64, n);
  await set(0); await until(async () => !(await is()).gl); for (const z of Q) { await at(z); await sleep(300); was.push(await look()); }
  await on(); for (let k = 0; k < Q.length; k++) { await at(Q[k]); await sleep(300); const d = diff(was[k], await look()); check(`the same land on both sides of the seam at ${Q[k]} times`, d.mean < 3 && d.worst < 24, d); }
  await page.evaluate(() => window.__isle(false));
}

/* 2b. the rivers and the hex signs, pixel by pixel, now and in a hard winter */
{
  const at = (c, z) => page.evaluate(([c, z]) => window.__at(c, z), [c, z]), spots = await page.evaluate(() => window.__spots()); check('a river and signs to look at', spots.length >= 3, spots);
  for (const cold of [0, 24]) {
    if (cold) { const w = await page.evaluate(d => window.__winter(d), cold); check('winter: ice on the rivers and snow', w.ice > 0 && w.snow > 0, w); }
    const S = await page.evaluate(() => window.__same()); check(`hexes with the same sign number look the same${cold ? ' in winter' : ''} (${S.kinds} kinds)`, S.kinds > 5 && S.kinds < 256 && !S.bad.length, S);
    await set(0); const L0 = await page.evaluate(() => window.__lake()); for (const [n, c] of spots) { await at(c, 14); await sleep(250); await at(c, 14); await page.evaluate(n => window.__keep(n), n); }
    await on(); const far = {}; for (const [n, c] of spots) { await at(c, 14); await sleep(250); far[n] = await page.evaluate(n => window.__alike(n), n); }
    const L1 = await page.evaluate(() => window.__lake()); check('a lake has its colour from afar', !L0 || L1 === 'hidden' || Math.max(...L0.map((v, i) => Math.abs(v - L1[i]))) <= 24, [L0, L1]);
    console.log('     ' + JSON.stringify(far)); check(`rivers and signs lie where the 2D map has them${cold ? ' in winter' : ''}`, Object.values(far).every(v => v.alike > 0.8 && v.land > 0.4 && v.same >= v.water * 0.9) && Object.values(far).reduce((n, v) => n + v.water, 0) > 10, far);
  }
  const i = await page.evaluate(() => { const i = window.EDICTUM_PROBE.mgl().mod.info(); return { riv: i.up.riv && i.up.riv.n, ice: i.up.ice && i.up.ice.n, signs: i.up.reps.length, sheet: i.sheet && i.sheet.width, gl: i.gl.getError() }; }); check('drawn by the graphics chip', i.riv > 100 && i.ice > 0 && i.signs > 5 && i.sheet > 100 && !i.gl, i);
  /* the flat map of Settings › Accessibility: no peaks, so no snow caps either */
  const peak = (spots.find(e => e[0] === 'peaks') || [])[1], cap = async () => { await at(peak, 14); await sleep(300); await at(peak, 14); return page.evaluate(c => window.__cap(c), peak); }, far = p => Math.max(...p.top.map((v, i) => Math.abs(v - p.low[i])));
  if (peak !== undefined) { const g = await cap(); await page.evaluate(() => window.__flat(1)); const gf = await cap(); await set(0); const df = await cap(); await page.evaluate(() => window.__flat(0)); const d = await cap(); await on();
    check('a snowy peak has its cap, and none on the flat map, in both', g.gl && gf.gl && !df.gl && !d.gl && g.snow >= 2 && far(g) > 24 && far(d) > 24 && far(gf) <= 6 && far(df) <= 6, { g, gf, df, d }); }
  await page.evaluate(() => window.__winter(-24)); await sleep(300);
}

/* 3. the names a movement shows are those of the picture at rest */
{
  check('the names can be drawn', await until(async () => (await is()).names, 20000), await is());
  for (const z of [5, 14, 24]) { await see(z); await sleep(400); const r = await page.evaluate(() => window.__names()); check(`the names of a movement look as at rest at ${z} times`, r.went && r.names > 0 && r.low > 0.05 && r.far < 6 && r.drawn >= r.names, r); }
}

/* 3b. a swipe: the land and the names follow in every frame, without the map being drawn in full */
{
  await see(6); await sleep(500);
  /* somewhere on the map that nothing lies over */
  const at = await page.evaluate(() => { const cv = document.querySelector('canvas.map-cv[data-map="main"]'); cv.scrollIntoView({ block: 'center' }); const b = cv.getBoundingClientRect(); for (let y = b.top + b.height * 0.75; y > b.top + 40; y -= 20) if ([0.75, 0.6, 0.45, 0.35].every(f => document.elementFromPoint(b.left + b.width * f, y) === cv)) return { x: b.left + b.width * 0.75, y }; return null; });
  await sleep(700);
  const r = await page.evaluate(async at => { const cv = document.querySelector('canvas.map-cv[data-map="main"]'), m = window.EDICTUM_PROBE.mgl(), frame = () => new Promise(f => requestAnimationFrame(f)), x0 = m.viewOf('main', cv).cx;
    const ev = (t, x) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 77, pointerType: 'mouse', button: 0, buttons: t === 'pointerup' ? 0 : 1, isPrimary: true, clientX: x, clientY: at.y, bubbles: true, cancelable: true }));
    ev('pointerdown', at.x); for (let k = 1; k <= 3; k++) { ev('pointermove', at.x - 6 * k); await frame(); }
    const n0 = m.mod.info().draws, a0 = cv._at, f0 = m.names.info().stat.frames, k0 = m.names.info().stat.kept; let gap = 0, t = performance.now();
    for (let k = 1; k <= 16; k++) { ev('pointermove', at.x - 18 - 15 * k); await frame(); const u = performance.now(); gap = Math.max(gap, u - t); t = u; }
    const pl = cv.parentElement.querySelector(':scope>canvas.map-pl'), out = { frames: m.mod.info().draws - n0, names: m.names.info().stat.frames - f0, k0, full: cv._at !== a0, gap: Math.round(gap), shown: !!pl && pl.style.display !== 'none', moved: m.viewOf('main', cv).cx !== x0 }; ev('pointerup', at.x - 258); return out; }, at);
  /* a map still for 150 ms is drawn in full: on a machine that stops that long between two moves, rightly so */
  check('a swipe draws the land in its frames, under a plate of the names', r.moved && r.frames >= 5 && (r.shown || r.gap > 120), r);
  check('and no full picture on the way', !r.full || r.gap > 120, r);
  check('the names move with it', r.names >= 5 || r.gap > 120, r);
  await sleep(1200); const s = await is(); check('let go: the full picture, over the land', s.gl && s.drawn, s);
  const k = await page.evaluate(() => window.EDICTUM_PROBE.mgl().names.info().stat); check('names worked out before were used again', k.kept > r.k0, [k, r.k0]);
  const o = await page.evaluate(() => window.__room()); check('and they are where a fresh picture has them', o.n > 0 && o.n === o.m && !o.off, o);
}

/* 3c. the other maps: a copy while the World map has the canvas, else the land lies under them, or is copied onto the one that
   never moves */
{
  const others = kinds => page.evaluate(async kinds => {
    const m = window.EDICTUM_PROBE.mgl(), c = m.S.nation.cities[0].c, wait = ms => new Promise(r => setTimeout(r, ms)), h = document.createElement('div'), out = {}; h.style.cssText = 'position:fixed;left:0;top:0;width:640px;z-index:99999;background:#fff'; document.body.appendChild(h);
    const see = async (kind, gl) => { m.setMapOpt('gl', gl); h.innerHTML = m.mapBox(kind, ''); const w = h.firstElementChild; w.style.cssText = 'width:640px;height:400px;max-height:none;aspect-ratio:auto'; m.initMaps(); const cv = w.querySelector('.map-cv'); if (kind !== 'mini') Object.assign(m.viewOf(kind, cv), { z: 5, cx: m.MAP.cx[c], cy: m.MAP.cy[c] }); await wait(500); m.drawMap(cv);
      const o = document.createElement('canvas'); o.width = 640; o.height = 400; const g = o.getContext('2d', { willReadFrequently: true }), u = w.querySelector(':scope>.map-gl'); if (u) g.drawImage(u, 0, 0, 640, 400); g.drawImage(cv, 0, 0, 640, 400); const d = g.getImageData(0, 0, 640, 400).data, p = []; for (let y = 40; y < 400; y += 40) for (let x = 0; x < 640; x += 40) { const s = [0, 0, 0, 0]; for (let b = 0; b < 40; b += 2) for (let a = 0; a < 40; a += 2) for (let e = 0; e < 4; e++) s[e] += d[((y + b) * 640 + x + a) * 4 + e] / 400; p.push(s); } return { p, live: !!u, mark: !!cv._mgl }; };
    for (const kind of kinds) { const a = await see(kind, 0), b = await see(kind, 2), d = a.p.map((q, k) => Math.max(...q.map((v, e) => Math.abs(v - b.p[k][e])))); out[kind] = { off: a.live, live: b.live && b.mark, mean: +(d.reduce((x, y) => x + y, 0) / d.length).toFixed(2), worst: +Math.max(...d).toFixed(1), clear: a.p.every(q => q[3] > 254) && b.p.every(q => q[3] > 254) }; }
    h.remove(); m.redrawMaps(); return out; }, kinds);
  { const { visit: r } = await others(['visit']), s = await is(); check('beside the World map another map has a copy, in the same colours', !r.live && r.clear && r.mean < 3.5 && r.worst < 28 && s.gl && s.drawn, [r, s]); }
  await go('nation'); await sleep(500); const R = await others(['visit', 'found', 'prov', 'atlas', 'mini']);
  for (const [k, r] of Object.entries(R)) check(`the ${k} map: ${k === 'mini' ? 'a copy' : 'the land under it'}, in the same colours`, !r.off && r.live === (k !== 'mini') && r.clear && r.mean < 3.5 && r.worst < 28, r);
  await go('map'); await until(async () => (await is()).drawn); check('and the World map has the land again', (await is()).drawn, await is());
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
  await see(5); await tilt(); await sleep(700); let s = await is(); const T = await look(), lean = await page.evaluate(() => { const w = document.querySelector('.map-wrap.map-main'), t = e => { const c = getComputedStyle(e); return [c.transform, c.left, c.top, c.width, c.height].join(); }; return [w.classList.contains('tilted'), t(w.querySelector('.map-cv')) === t(w.querySelector('.map-gl'))]; }); check('tilted: the land tilts with the map', s.gl && s.drawn && lean[0] && lean[1], [s, lean]);
  await set(0); await sleep(500); const t2 = diff(T, await look()); check('in the same colours', t2.mean < 3 && t2.worst < 24, t2); await on(); await tilt(); await sleep(500); s = await is(); check('and back', s.gl && s.drawn, s);
  await page.evaluate(() => { const m = window.EDICTUM_PROBE.mgl(); window.__lost = m.mod.info().gl.getExtension('WEBGL_lose_context'); window.__lost.loseContext(); });
  await until(async () => !(await is()).gl); s = await is(); check('taken away by the browser: the 2D map', !s.gl && !s.drawn, s);
  const d = diff(flat[1], (await see(5), await sleep(400), await look())); check('whole', d.mean < 3 && d.worst < 24, d);
  await page.evaluate(() => window.__lost.restoreContext()); await until(async () => { const x = await is(); return x.gl && x.drawn; }, 40000); s = await is(); check('given back: WebGL again', s.gl && s.drawn && s.state === 'on', s);
  const e = diff(flat[1], await look()); check('with the same colours', e.mean < 3 && e.worst < 24, e);
}

/* 6. leaving the map and coming back; putting it off */
{
  await go('nation'); await sleep(700); check('its canvas goes with the page, and the names’ sheet', await page.evaluate(() => !document.querySelector('canvas.map-gl') && !window.EDICTUM_PROBE.mgl().names.info().sheet));
  await go('map'); await until(async () => (await is()).drawn); let s = await is(); check('and comes back with it', s.gl && s.drawn, s);
  await page.evaluate(() => { const b = document.querySelector('[data-mgl]'); b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(500);
  s = await is(); check('put off: the 2D map', !s.pick && !s.gl && !s.drawn && s.sw, s); check('no drawing errors', s.err === 0, s);
}

check('no page errors', errors.length === 0, errors);
await browser.close(); server.close();
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all map WebGL checks passed');

// Marches and divisions on the map (#836; game/lazy/camarchmap.js, game/parts/js/2026-12-23-ca-march-map.js;
// docs/ca-marches.md › On the map): the way a march is drawn there and back, side by side where marches share a road, what
// each picture draws at every zoom and at the map's edge, that no marker covers another or the base it stands at, the words
// of the panel and the hover; and that it draws only on the World map, only the nation's own, only where ca1 is on, and
// neither reads nor sends anything. In the browser: test/ca-march-map-e2e.mjs. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { heldMarch, pauseClock, pauseNew } from '../functions/ca-pause-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const lazyOf = name => { const w = {}; vm.runInNewContext(read(`game/lazy/${name}.js`), { window: w }); return w.EdictumLazy[name]; };
const J = x => JSON.parse(JSON.stringify(x));
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const core = lazyOf('camarchcore')({}), divs = lazyOf('cadivcore')({});
const HEX_R = 10, HEX_W = Math.sqrt(3) * HEX_R, COLS = 30, ROWS = 20, N = COLS * ROWS, MIN = 60000;
const MAP = { N, COLS, ROWS, cx: Array.from({ length: N }, (_, i) => HEX_W * (i % COLS + ((Math.floor(i / COLS) & 1) ? 1 : 0.5))), cy: Array.from({ length: N }, (_, i) => HEX_R + 1.5 * HEX_R * Math.floor(i / COLS)) };
const cell = (r, c) => r * COLS + c, row = (r, c0, c1) => Array.from({ length: Math.abs(c1 - c0) + 1 }, (_, i) => cell(r, c0 + Math.sign(c1 - c0) * i));
const T0 = 1_800_000_000_000;
/* a march over the hexes h, ten minutes a hex */
const march = (id, div, h, more = {}) => { const at = h.map((_, i) => T0 + i * 10 * MIN); return { id, reg: 'forbidden', div, b: 'B1', h, g: 'o'.repeat(h.length), at, dep: at[0], end: at[at.length - 1], st: 'go', k: 'mv', ...more }; };
const BASE = cell(10, 5), BASE2 = cell(4, 20);

/* the module on stand-ins: the map's hexes, the nation's marches, army and bases, and a clock */
function page({ marches = [], army = { D1: { b: 'B1', n: 1 }, D2: { b: 'B1', n: 2 }, D3: { b: 'B1', n: 3 }, D4: { b: 'B2', n: 4 } }, bases = [{ id: 'B1', c: BASE, nm: 'Fort Ardent' }, { id: 'B2', c: BASE2, nm: 'Camp Marrow' }], now = T0, taken = () => false, text = x => x } = {}) {
  const P = { now }, away = Object.fromEntries(marches.map(m => [m.div, m.id])), div = Object.fromEntries(Object.entries(army).map(([id, d]) => [id, { ...d, ...(away[id] ? { mr: away[id] } : {}) }]));
  P.CMR = { all: new Map(marches.map(m => [m.id, m])) }; P.CDV = { army: { div } }; P.CAB = { mine: bases };
  const clock = t => { const d = new Date(t).toISOString(); return d.slice(11, 16); };
  const G = { S: { nation: {} }, caPzClock: (pu, t) => pauseClock(pu, t), CMR: P.CMR, CDV: P.CDV, CAB: P.CAB, MAP, HEX_W, MAP_FONT: 'serif', clamp: (v, a, b) => Math.max(a, Math.min(b, v)), esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    list: a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]), lzMod: n => (n === 'camarchcore' ? core : n === 'cadivcore' ? divs : null), mapTW: (g, t) => t.length * (Number(/(\d+)px/.exec(g.font)[1]) * 0.55),
    fmtDur: ms => Math.ceil(ms / MIN) + ' min', peaceWhen: t => clock(t), placePhrase: c => text('in the hills, hex ' + c), nameOf: u => 'Nation ' + u, taken: (T, c) => taken(c), flag: () => '#123456', bold: () => 1, big: () => 1 };
  const box = { window: {}, Date: { now: () => P.now }, Map, Set, Math, Number, Array, Object, Infinity, String };
  vm.runInNewContext(read('game/lazy/camarchmap.js'), box);
  P.m = box.window.EdictumLazy.camarchmap(G);
  return P;
}
/* one picture at s pixels a map unit, as drawMap makes it: every turn of the globe on screen. → what it drew, and the strokes */
function picture(P, { s = 1.6, w = 1000, h = 600, cx = MAP.cx[cell(10, 9)], cy = MAP.cy[cell(10, 9)], turns = [0], draft = false, boxes = [] } = {}) {
  const ops = [], g = { ops }, col = { ink: '#000', sheet: '#fff', accent: '#1d6a5c' };
  let dash = [], path = [];
  Object.assign(g, { globalAlpha: 1, setLineDash: d => { dash = d; }, beginPath: () => { path = []; }, moveTo: (x, y) => path.push([x, y]), lineTo: (x, y) => path.push([x, y]), closePath: () => {}, rect: () => {}, save: () => {}, restore: () => {}, clip: () => {}, fillRect: () => {},
    stroke: () => ops.push({ op: 'stroke', path: [...path], dash: [...dash], style: g.strokeStyle, a: g.globalAlpha, lw: g.lineWidth }), fill: () => ops.push({ op: 'fill', path: [...path], style: g.fillStyle }), fillText: (t, x, y) => ops.push({ op: 'text', t, x, y }) });
  turns.forEach((k, i) => {
    const ox = w / 2 - cx * s + k * HEX_W * COLS * s, oy = h / 2 - cy * s, M = { g, col, s, ox, oy, w, h, T: {}, first: i === 0, draft, boxes, x0: -ox / s - HEX_W, x1: (w - ox) / s + HEX_W, y0: -oy / s - 2 * HEX_R, y1: (h - oy) / s + 2 * HEX_R };
    M.scr = c => [MAP.cx[c] * s + ox, MAP.cy[c] * s + oy]; M.off = (x, y) => x < -30 || y < -30 || x > w + 30 || y > h + 30;
    P.m.lines(M); P.m.marks(M); P.M = M;
  });
  return { ops, ...J(P.m.drawn()), scr: P.M.scr };
}
const over = (a, b) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.h - 1e-9 && b.y < a.y + a.h - 1e-9;

test('the way out: every hex of the route, and where the division is by the clock', () => {
  const h = row(10, 5, 9), P = page({ marches: [march('m1', 'D1', h)] }), w = P.m.state().ways[0];
  assert.deepEqual([w.k, w.from, w.to, w.end], ['mv', h[0], h[4], T0 + 40 * MIN]);
  assert.deepEqual(J(w.pts), h.map(c => [MAP.cx[c], MAP.cy[c]]));
  for (const [t, u] of [[-5, 0], [0, 0], [5, 0.5], [10, 1], [25, 2.5], [40, 4], [99, 4]]) assert.ok(near(w.u(T0 + t * MIN), u), `${t} min: ${w.u(T0 + t * MIN)}`);
  assert.equal(page({ marches: [march('m1', 'D1', h, { k: 'at' })] }).m.state().ways[0].k, 'at');
});

test('in a pause of the region’s wars (#846) it stands where it was, on its way out and on its way home, and then goes on', () => {
  const h = row(10, 5, 9), p = pauseNew('pz01', 3, T0 + 25 * MIN, 'admin'), late = 180;
  const out = page({ marches: [heldMarch(march('m1', 'D1', h), p)] }).m.state().ways[0]; assert.equal(out.end, T0 + (40 + late) * MIN);
  for (const [t, u] of [[25, 2.5], [90, 2.5], [25 + late, 2.5], [30 + late, 3], [40 + late, 4]]) assert.ok(near(out.u(T0 + t * MIN), u), `${t} min: ${out.u(T0 + t * MIN)}`);
  /* turned after 20 minutes, two hexes out; five minutes of its way home are behind it */
  const back = page({ marches: [heldMarch(march('m1', 'D1', h, { st: 'back', bk: T0 + 20 * MIN, hm: T0 + 40 * MIN }), p)] }).m.state().ways[0]; assert.equal(back.end, T0 + (40 + late) * MIN);
  for (const [t, u] of [[25, 0.5], [100, 0.5], [25 + late, 0.5], [30 + late, 1], [40 + late, 2]]) assert.ok(near(back.u(T0 + t * MIN), u), `home, ${t} min: ${back.u(T0 + t * MIN)}`);
});
test('the way home: back over the hexes it came by, from where it turned', () => {
  const h = row(10, 5, 9);
  /* turned after 25 minutes, two and a half hexes out: home 25 minutes later */
  const back = march('m1', 'D1', h, { st: 'back', bk: T0 + 25 * MIN, hm: T0 + 50 * MIN }), w = page({ marches: [back] }).m.state().ways[0];
  assert.deepEqual([w.k, w.from, w.to, w.end], ['hm', h[3], h[0], T0 + 50 * MIN]);
  const half = (MAP.cx[h[2]] + MAP.cx[h[3]]) / 2;
  assert.deepEqual(J(w.pts).map(p => Math.round(p[0] * 100)), [half, MAP.cx[h[2]], MAP.cx[h[1]], MAP.cx[h[0]]].map(x => Math.round(x * 100)));
  for (const [t, u] of [[25, 0], [27.5, 0.5], [30, 1], [40, 2], [45, 2.5], [50, 3]]) assert.ok(near(w.u(T0 + t * MIN), u), `${t} min: ${w.u(T0 + t * MIN)}`);
  /* a battle lost at the target: the whole way */
  const lost = page({ marches: [march('m1', 'D1', h, { k: 'at', st: 'back', w: false, bk: T0 + 41 * MIN, hm: T0 + 81 * MIN })] }).m.state().ways[0];
  assert.equal(lost.pts.length, 5); assert.equal(lost.from, h[4]); assert.ok(near(lost.u(T0 + 61 * MIN), 2));
  /* one that had marched on from the field: this march's hexes, then a straight line to its base for the marches before */
  const on = row(10, 8, 11), far = page({ marches: [march('m2', 'D1', on, { st: 'back', hb: 30 * MIN, bk: T0 + 30 * MIN, hm: T0 + 90 * MIN })] }).m.state().ways[0];
  assert.equal(far.to, BASE); assert.equal(far.pts.length, 5); assert.deepEqual(J(far.pts[4]), [MAP.cx[BASE], MAP.cy[BASE]]);
  for (const [t, u] of [[30, 0], [60, 3], [75, 3.5], [90, 4]]) assert.ok(near(far.u(T0 + t * MIN), u), `${t} min: ${far.u(T0 + t * MIN)}`);
  /* turned the moment it set out, or without a way to draw: nothing, and no error */
  for (const m of [march('m1', 'D1', h, { st: 'back', bk: T0, hm: T0 }), march('m1', 'D1', h, { st: 'back' }), march('m1', 'D1', [h[0]]), march('m1', 'D1', [h[0], N + 5]), march('m1', 'D1', h, { at: null }), { id: 'x', st: 'go' }])
    assert.deepEqual(J(page({ marches: [m] }).m.state().ways), [], JSON.stringify(m).slice(0, 90));
  /* called back on the page, before the server's record of it is here */
  assert.equal(page({ marches: [march('m1', 'D1', h, { st: 'back', hm: T0 + 25 * MIN })] }).m.state().ways[0].k, 'hm');
});

test('off land it was let over, once that is over (#927): back to the last hex it may stand on, and no further', () => {
  /* turned after 25 minutes, two and a half hexes out, for hex 1 of its way: 15 minutes back */
  const h = row(10, 5, 9), clear = more => march('m1', 'D1', h, { g: 'oofff', st: 'back', cb: 'pass', bk: T0 + 25 * MIN, hm: T0 + 40 * MIN, sb: 1, ...more }), P = page({ marches: [clear()] }), w = P.m.state().ways[0];
  assert.deepEqual([w.k, w.clr, w.from, w.to, w.end, w.pts.length], ['hm', true, h[3], h[1], T0 + 40 * MIN, 3]); for (const [t, u] of [[25, 0], [27.5, 0.5], [30, 1], [40, 2], [99, 2]]) assert.ok(near(w.u(T0 + t * MIN), u), `${t} min: ${w.u(T0 + t * MIN)}`);
  assert.match(P.m.panel({}), /is leaving the land it was let over, for a hex in the hills, hex \d+: there at 08:40/); assert.doesNotMatch(P.m.panel({}), /on its way home/); assert.match(P.m.tip(h[1]), /arrives here at/);
  /* one that had marched on from the field goes no straight line to its base */
  const on = page({ marches: [clear({ hb: 30 * MIN })] }).m.state().ways[0]; assert.deepEqual([on.to, on.pts.length], [h[1], 3]);
  /* on its way, the map says who let it through, and who is a friend */
  const via = page({ marches: [march('m1', 'D1', h, { g: 'offfo', fr: [{ u: 'nC', i: 1, j: 1, gr: 'r1' }, { u: 'nD', i: 2, j: 3 }] })] }); assert.match(via.m.panel({}), /through the land of [^.]*, as a friend\. It passes through the land of [^.]*, as you were let\./);
});

test('marches on one road run side by side, whichever way they go', () => {
  const P = page({ marches: [march('m1', 'D1', row(10, 5, 9)), march('m2', 'D2', row(10, 5, 12), { dep: T0 + 1 }), march('m3', 'D3', row(10, 12, 5), { dep: T0 + 2 }), march('m4', 'D4', row(4, 20, 24), { dep: T0 + 3 })] });
  const lane = Object.fromEntries(P.m.state().ways.map(w => [w.m.id, w.lane]));
  assert.equal(lane.m1, 0); assert.equal(lane.m4, 0, 'alone on its road'); assert.notEqual(lane.m2, 0);
  /* m3 comes the other way: its place, seen from the road, is neither of theirs */
  assert.equal(new Set([lane.m1, lane.m2, -lane.m3 || 0]).size, 3, JSON.stringify(lane));
  /* and over many marches at random no two have the same place on the same stretch */
  let seed = 11; const r = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
  for (let k = 0; k < 60; k++) {
    const list = Array.from({ length: 2 + r(5) }, (_, i) => { let c = cell(5 + r(8), 5 + r(15)); const h = [c]; for (let j = 0; j < 2 + r(9); j++) { const nb = core.marchNbrs(c, COLS, ROWS).filter(x => x >= 0 && !h.includes(x)); if (!nb.length) break; c = nb[r(nb.length)]; h.push(c); } return h.length > 1 ? march('m' + i, 'D1', h, { dep: T0 + i }) : null; }).filter(Boolean);
    const used = new Set();
    for (const w of page({ marches: list }).m.state().ways) for (const [a, b] of w.legs) { const q = Math.min(a, b) + '|' + Math.max(a, b) + '|' + ((a < b ? w.lane : -w.lane) || 0); assert.ok(!used.has(q), q); used.add(q); }
  }
});

test('a picture: the arrow from the base to its target with the time, the marker on it, and the divisions at the base', () => {
  const h = row(10, 5, 11), P = page({ marches: [march('m1', 'D1', h, { k: 'at' })], now: T0 + 30 * MIN }), pic = picture(P);
  assert.equal(pic.arrows.length, 1); const A = pic.arrows[0], [x0, y0] = pic.scr(h[0]), [x1, y1] = pic.scr(h[6]);
  assert.ok(near(A.a[0], x0) && near(A.a[1], y0), 'it starts at the base'); assert.ok(x1 - A.b[0] >= 0 && x1 - A.b[0] < HEX_W * 1.6 * 0.5 && near(A.b[1], y1), 'and points at its target');
  assert.deepEqual(pic.times.map(t => t.t), [`Attacks ${new Date(T0 + 60 * MIN).toISOString().slice(11, 16)} · 30 min`]);
  const byKind = k => pic.marks.filter(m => m.kind === k);
  assert.deepEqual(byKind('home').map(m => [m.c, m.n, m.t]), [[BASE, 2, '×2'], [BASE2, 1, '4th']], 'the first is on the way');
  assert.deepEqual(byKind('way').map(m => m.t), ['1st']); const mid = byKind('way')[0].r; assert.ok(near(mid.x + mid.w / 2, (x0 + x1) / 2, 1), 'half the way there');
  /* an attack's head is solid, and its line whole */
  assert.ok(pic.ops.some(o => o.op === 'fill' && o.style === '#1d6a5c' && o.path.length === 3)); assert.ok(pic.ops.filter(o => o.op === 'stroke').every(o => !o.dash.length));
  /* a move's is open; the way home is dashed, and is said to be home */
  assert.ok(!picture(page({ marches: [march('m1', 'D1', h)] })).ops.some(o => o.op === 'fill' && o.style === '#1d6a5c' && o.path.length === 3));
  const home = picture(page({ marches: [march('m1', 'D1', h, { st: 'back', bk: T0 + 60 * MIN, hm: T0 + 120 * MIN })], now: T0 + 61 * MIN }));
  assert.ok(home.ops.some(o => o.op === 'stroke' && o.dash.length === 2)); assert.match(home.times[0].t, /^Home \d\d:\d\d · 59 min$/); assert.ok(near(home.arrows[0].a[0], x1, HEX_W * 1.6), 'from where it turned');
  /* its time has come: the server has not answered yet */
  assert.match(picture(page({ marches: [march('m1', 'D1', h, { k: 'at' })], now: T0 + 99 * MIN })).times[0].t, /^Attacks any moment$/);
});

test('a division in the field: a marker on the hex it holds or stands on, beside a city or a base there', () => {
  const h = row(10, 5, 9), held = march('m1', 'D1', h, { k: 'at', st: 'in', hd: true }), P = page({ marches: [held, march('m2', 'D2', h, { st: 'in', hd: true })] }), pic = picture(P);
  assert.deepEqual(pic.marks.filter(m => m.kind === 'field').map(m => [m.c, m.n, m.t]), [[h[4], 2, '×2']], 'two that hold one hex share a marker');
  assert.equal(pic.arrows.length, 0);
  /* a name written there: beside it */
  const f = pic.marks.find(m => m.kind === 'field').r, beside = picture(P, { boxes: [{ ...f }] }).marks.find(m => m.kind === 'field').r;
  assert.ok(!over(beside, f) && Math.abs(beside.y - f.y) < 25, JSON.stringify([f, beside]));
  const [x] = pic.scr(h[4]), at = p => { const r = p.marks.find(m => m.kind === 'field').r; return r.x + r.w / 2; };
  assert.ok(near(at(pic), x)); assert.ok(at(picture(page({ marches: [held], taken: c => c === h[4] }))) - x > 13, 'aside from a city');
  const stop = picture(page({ marches: [march('m1', 'D1', h, { k: 'at', st: 'stop', sc: 2 })] }));
  assert.equal(stop.marks.find(m => m.kind === 'field').c, h[2], 'where it stopped');
});

test('no marker covers another, a time or the base it stands at, near and far', () => {
  const busy = [march('m1', 'D1', row(10, 5, 11), { k: 'at' }), march('m2', 'D2', row(10, 5, 11), { k: 'at', dep: T0 + 1 }), march('m3', 'D3', row(10, 5, 11), { st: 'back', bk: T0 + 60 * MIN, hm: T0 + 120 * MIN }), march('m4', 'D4', row(10, 5, 11), { st: 'in', hd: true })];
  for (const s of [0.45, 0.8, 1.2, 1.6, 3, 6]) for (const now of [T0, T0 + 20 * MIN, T0 + 30 * MIN, T0 + 59 * MIN]) {
    const P = page({ marches: busy, now, army: { D1: { b: 'B1', n: 1 }, D2: { b: 'B1', n: 2 }, D3: { b: 'B1', n: 3 }, D4: { b: 'B1', n: 4 }, D5: { b: 'B1', n: 5 } } }), pic = picture(P, { s, w: 1600, h: 900, cx: MAP.cx[cell(10, 8)] }), R = [...pic.marks.map(m => m.r), ...pic.times.map(t => t.r)];
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) assert.ok(!over(R[i], R[j]), `at ${s}, ${(now - T0) / MIN} min: ${JSON.stringify([R[i], R[j]])}`);
    /* the base's own drawing (cabGlyph): W wide, from 11 sixteenths above to 7 below */
    const [bx, by] = pic.scr(BASE), W = Math.max(13, Math.min(30, HEX_W * s * 0.8)), glyph = { x: bx - W * 7 / 16, y: by - W * 11 / 16, w: W * 14 / 16, h: W * 18 / 16 };
    for (const m of pic.marks.filter(m => m.kind === 'home')) assert.ok(!over(m.r, glyph), `on the base at ${s}: ${JSON.stringify([m.r, glyph])}`);
    if (s >= 1.2) for (const m of pic.marks.filter(m => m.kind === 'way')) assert.ok(!over(m.r, glyph), `a march on the base at ${s}`);
  }
});

test('zoomed out: no writing on a marker, the time alone, and none on an arrow too short for it', () => {
  const P = page({ marches: [march('m1', 'D1', row(10, 5, 11))] }), far = picture(P, { s: 0.6 });
  assert.equal(far.arrows.length, 1); assert.deepEqual(far.times.map(t => /^\d\d:\d\d$/.test(t.t)), [true]); assert.ok(!far.ops.some(o => o.op === 'text' && /1st|×/.test(o.t)));
  const tiny = picture(P, { s: 0.15 }); assert.equal(tiny.arrows.length, 1); assert.equal(tiny.times.length, 0);
  /* a name in the way: the time goes to the other side; no room at all, zoomed out: it is left out, and near it still shows */
  const [x, y] = far.scr(cell(10, 11)), name = { x: x - 30, y: y + 3, w: 60, h: 20 }, moved = picture(P, { s: 0.6, boxes: [name] });
  assert.equal(moved.times.length, 1); assert.ok(!over(moved.times[0].r, name));
  const all = { x: -5000, y: -5000, w: 10000, h: 10000 };
  assert.equal(picture(P, { s: 0.6, boxes: [all] }).times.length, 0); assert.equal(picture(P, { boxes: [all] }).times.length, 1);
});

test('at the edge of the map the globe’s second turn shows it too; off the screen nothing is drawn, and a draft plate is not counted', () => {
  const h = row(10, 24, 29), P = page({ marches: [march('m1', 'D1', h)], bases: [{ id: 'B1', c: h[0], nm: 'Fort Ardent' }] });
  const pic = picture(P, { cx: HEX_W * COLS, turns: [0, 1, -1], w: 1000 });
  assert.equal(pic.arrows.length, 1, 'the turn that has it on screen'); assert.ok(pic.arrows[0].b[0] > pic.arrows[0].a[0]);
  const wide = picture(P, { cx: HEX_W * COLS / 2, turns: [0, -1], w: 2400 }); assert.equal(wide.arrows.length, 2, 'both turns, when both are on screen');
  assert.ok(near(wide.arrows[0].b[0] - wide.arrows[1].b[0], HEX_W * COLS * 1.6, 1e-3));
  const away = picture(P, { cx: MAP.cx[cell(10, 2)], cy: MAP.cy[cell(10, 2)], w: 300 }); assert.deepEqual([away.arrows.length, away.marks.length, away.times.length], [0, 0, 0]);
  picture(P, { cx: HEX_W * COLS, turns: [0], w: 1200 }); const before = J(P.m.drawn()); picture(P, { cx: 0, draft: true }); assert.deepEqual(J(P.m.drawn()), before);
});

test('drawn again only as it changes: the same picture data for the same records, new for a new march or a call home', () => {
  const P = page({ marches: [march('m1', 'D1', row(10, 5, 9))] }), a = P.m.state(); assert.equal(P.m.state(), a);
  P.CMR.all.set('m1', { ...P.CMR.all.get('m1'), st: 'back', bk: T0 + MIN, hm: T0 + 2 * MIN }); const b = P.m.state(); assert.notEqual(b, a); assert.equal(b.ways[0].k, 'hm');
  P.CMR.all = new Map(); assert.equal(P.m.state().ways.length, 0); P.CDV.army = { div: {} }; assert.equal(P.m.state().home.size, 0);
  P.CMR.all = null; P.CDV.army = null; P.CAB.mine = null; assert.equal(P.m.state().ways.length, 0); assert.equal(picture(P).marks.length, 0);
});

test('in words: the panel and the hover', () => {
  const h = row(10, 5, 9), sea = march('m1', 'D1', h, { k: 'at', g: 'ooses' }), held = march('m2', 'D2', row(12, 5, 8), { k: 'at', st: 'in', hd: true });
  const P = page({ marches: [sea, held] }), txt = x => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const all = P.m.panel({ cell: null, sel: null });
  assert.match(all, /^<section class="cmm-panel" data-ca="ca1" aria-label="Your divisions">/);
  assert.match(txt(all), new RegExp(`1st Division is on its way to attack a hex in the hills, hex ${h[4]}: there at \\d\\d:\\d\\d\\. Part of its way is over the sea\\.`)); assert.match(txt(all), new RegExp(`2nd Division holds a hex in the hills, hex ${cell(12, 8)}\\.`));
  assert.equal((all.match(/data-act="cmm-show"/g) || []).length, 2); assert.match(all, /data-v="cities"/); assert.doesNotMatch(txt(all), /3rd/, 'the ones at their base are not in the field');
  assert.equal(P.m.panel({ cell: null, sel: 'foe' }), '', 'another nation is chosen'); assert.equal(P.m.panel({ cell: cell(2, 2), sel: null }), '');
  /* the base: who is there, and who set out from it; the target: who is coming */
  assert.match(txt(P.m.panel({ cell: BASE, sel: null })), /Your divisions here 3rd Division is at Fort Ardent\. 1st Division is on its way to attack/);
  for (const sel of ['foe', null]) assert.match(txt(P.m.panel({ cell: h[4], sel })), /1st Division is on its way to attack/);
  assert.match(txt(P.m.panel({ cell: cell(12, 8), sel: null })), /2nd Division holds this hex\./);
  assert.equal(P.m.tip(BASE), 'Your 3rd Division is here'); assert.match(P.m.tip(h[4]), /^Your 1st Division attacks here at \d\d:\d\d$/); assert.equal(P.m.tip(cell(12, 8)), 'Your 2nd Division holds this hex'); assert.equal(P.m.tip(cell(2, 2)), '');
  const home = page({ marches: [march('m1', 'D1', h, { st: 'back', bk: T0 + 25 * MIN, hm: T0 + 50 * MIN })], now: T0 + 30 * MIN });
  assert.match(txt(home.m.panel({ cell: null, sel: null })), /1st Division is on its way home to Fort Ardent: there at \d\d:\d\d\./); assert.match(home.m.tip(BASE), /Your 2nd Division and 3rd Division are here · Your 1st Division is home at \d\d:\d\d/);
  /* names and places are written as text */
  const bad = page({ marches: [sea], text: x => x + '<img src=x>' }); assert.doesNotMatch(bad.m.panel({ cell: null, sel: null }), /<img/);
  /* a long list is cut, and says so */
  const many = Array.from({ length: 11 }, (_, i) => march('m' + i, 'D' + i, h, { dep: T0 + i })), L = page({ marches: many, army: Object.fromEntries(many.map((m, i) => [m.div, { b: 'B1', n: i + 1 }])) }).m.panel({ cell: null, sel: null });
  assert.equal((L.match(/<li>/g) || []).length, 8); assert.match(L, /And 3 more\./);
});

/* the page part, on stand-ins of the map's hooks */
function part({ on = true, war = true, obs = '', pv = null, army = { D1: { b: 'B1', n: 1 } }, marches = [], ready = true, mode = null } = {}) {
  const P = { asked: [], drawn: [], H: { MAP_LAYERS: [], MAP_LEGEND: [], MAP_TIP: [], MAP_PANEL: [] }, clicks: [], went: [] };
  const mod = { lines: () => P.drawn.push('lines'), marks: () => P.drawn.push('marks'), tip: () => 'a tip', panel: ctx => { P.ctx = J(ctx); return 'a panel'; }, drawn: () => 1 };
  const box = { ...P.H, S: { nation: {}, mpMode: mode }, LZ_API: {}, CMR: { all: marches.length ? new Map(marches.map(m => [m.id, m])) : null }, CDV: { army: army && { div: army } }, CAB: { mine: [] }, MAP, NEAR_Z: 6, OBS: obs, PV: pv, HEX_W, MAP_FONT: 'x', caHere: k => on && k === 'ca1', wr3On: () => war,
    lzMod: n => { P.asked.push(n); return ready ? mod : null; }, clamp: 0, esc: 0, list: 0, mapTW: 0, fmtDur: 0, peaceWhen: 0, placePhrase: 0, cityState: 0, cabAt: 0, cabFlag: 0, myId: 0, centerMain: (c, z) => P.went.push([c, z]), redrawMaps: () => {}, window: {}, document: { addEventListener: (t, f) => P.clicks.push(f) } };
  vm.runInNewContext(read('game/parts/js/2026-12-23-ca-march-map.js'), box);
  P.box = box; P.draw = (kind = 'main') => { for (const L of P.H.MAP_LAYERS) if (!L.kinds || L.kinds.includes(kind)) L.draw({ T: {}, kind }); return P.drawn; };
  P.words = kind => [P.H.MAP_TIP[0]({ kind: kind || 'main', cell: 5 }), P.H.MAP_PANEL[0]({ cell: 5, sel: null }), P.H.MAP_LEGEND[0]()];
  return P;
}

test('the gate: nothing drawn, said or fetched where ca1 is off, for a looker-on, or with no division and no march', () => {
  const none = (o, why) => { const P = part(o); assert.deepEqual([P.draw(), P.words(), P.asked], [[], ['', '', ''], []], why); };
  none({ on: false }, 'a real region while the switch is off'); none({ on: false, marches: [march('m1', 'D1', row(1, 1, 3))] }, 'whatever is in memory');
  none({ obs: 'meridian' }, 'an admin observing'); none({ pv: { uid: 'x' } }, 'a player view'); none({ army: null }, 'not read yet'); none({ army: {} }, 'no division');
  const P = part(); assert.deepEqual(P.draw(), ['lines', 'marks']); assert.equal(P.words()[0], 'a tip'); assert.equal(P.words()[1], 'a panel'); assert.match(P.words()[2], /data-ca="ca1"[\s\S]*data-ca="ca1"/);
  assert.deepEqual([...new Set(P.asked)].sort(), ['cadivcore', 'camarchcore', 'camarchmap']);
  assert.deepEqual(part({ ready: false }).draw(), [], 'its files not here yet');
  const W = part({ war: false }); assert.deepEqual(W.draw(), [], 'the map’s War switch'); assert.equal(W.words()[2], ''); assert.equal(W.words()[1], 'a panel', 'the words stay');
  assert.equal(part({ mode: 'plan' }).words()[1], '', 'a planning tool has the panel');
  /* the hex the player chose, not one of a claim the page proposes by itself */
  P.words(); assert.deepEqual(P.ctx, { cell: null, sel: null }); P.box.S.mapInspect = 5; P.words(); assert.deepEqual(P.ctx, { cell: 5, sel: null });
  /* Show: to a hex of the map, and nowhere else */
  const click = c => P.clicks[0]({ target: { closest: () => ({ dataset: { c } }) }, preventDefault() {} }); click('7'); click('-1'); click('x'); click(String(N)); assert.deepEqual(P.went, [[7, 6]]);
});

test('private: the World map alone, never a nation’s page, a poster or a small map; nothing read, nothing sent', () => {
  for (const kind of ['visit', 'mini', 'found', 'atlas', 'prov']) { const P = part(); assert.deepEqual(P.draw(kind), [], kind); assert.equal(P.words(kind)[0], '', kind); }
  assert.ok(part().H.MAP_LAYERS.every(L => J(L.kinds).join() === 'main'));
  const code = [read('game/parts/js/2026-12-23-ca-march-map.js'), read('game/lazy/camarchmap.js')].map(s => s.replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  assert.doesNotMatch(code, /S\.db|onSnapshot|\.get\(\)|claude\.use|fetch\(|commit\(|localStorage|sendBeacon|toBlob|toDataURL/, 'it reads no document, asks no server and saves nothing');
  assert.doesNotMatch(code, /requestAnimationFrame|setInterval|setTimeout|@keyframes/, 'and nothing of it moves by itself');
  assert.doesNotMatch(read('game/eager-parts.txt'), /2026-12-23-ca-march-map/, 'a lazy part, as new parts are');
  /* the page draws them again as its own marches and army arrive, once the map is still (mapNews) */
  assert.match(read('game/parts/js/2026-12-21-ca-marches.js'), /cmrDue\(\);if\(S\.view==='cities'\)render\(\);else if\(S\.view==='map'\)mapNews\(\);/);
  assert.match(read('game/parts/js/2026-12-19-ca-divisions.js'), /drawn\(\);if\(S\.view==='map'\)mapNews\(\);\},bad\)\);/);
});

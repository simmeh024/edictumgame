// Provinces: suggested borders (game/edictum.html, 11 December 2026). Suggest borders draws a plan for as many
// divisions as the player asks: Add to my map keeps every seat and places new ones, Redraw everything places every seat
// again and keeps each division's name and governor on the new one it overlaps most, by land, people or cities, with
// borders that bend along hills, mountains, rivers and coasts, and islands of six hexes or more of their own. The bell
// tells once of each new step of room. The province code (borders, checks, pieces, sea links) and the planner run here
// as written, on a small made-up map: a mainland of 120 hexes with a mountain ridge and a river, and an island of 8.
//   node --test test/province-borders.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const cut = (a, b, from = 0) => { const i = html.indexOf(a, from); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i + a.length); assert.ok(j > i, 'missing ' + b); return html.slice(i, j); };
const line = a => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); return html.slice(i, html.indexOf('\n', i)); };
const SRC = [
  line('function hexDist(a,b)'), cut('function landPatches(T,j)', '/* the hexes held for a trip'), line('const ordinal='),
  html.match(/const PRV_CREDITS=3;\n[^\n]*\n[^\n]*\n[^\n]*/)[0],
  line('const PRV_TERMS='), line('const PRV_MAXL='),
  cut('/* ── the words ── */', '/* ── reading and validating ── */'),
  cut('/* ── sea links: a short crossing counts as touching ──', '/* ── people: each city'),
  cut('function prvOfCell(N,c)', '/* ── names in the flavour'),
  cut('/* ── checks ── */', '/* ── switching on, and the starting division ── */'),
  line('function prvNew(n,P,seat,nm,now)'),
  cut('/* ───────── provinces: suggested borders (11 December 2026)', '/* ── suggested borders: end */')
].join('\n');

/* the map: COLS × ROWS hexes in odd rows shifted right, as the game's MAP.nbr (0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE) */
const COLS = 40, ROWS = 18, N = COLS * ROWS, at = (r, c) => r * COLS + c;
function makeMap() {
  const nbr = new Int32Array(N * 6).fill(-1), T = new Uint8Array(N), cx = new Float32Array(N), cy = new Float32Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = at(r, c), odd = r & 1, d = [[0, 1], [1, odd ? 1 : 0], [1, odd ? 0 : -1], [0, -1], [-1, odd ? 0 : -1], [-1, odd ? 1 : 0]];
    d.forEach(([dr, dc], j) => { const rr = r + dr, cc = (c + dc + COLS) % COLS; if (rr >= 0 && rr < ROWS) nbr[k * 6 + j] = at(rr, cc); });
    cx[k] = c * 10 + (odd ? 5 : 0); cy[k] = r * 8.66;
  }
  return { N, COLS, ROWS, W: COLS * 10, H: ROWS * 8.66, nbr, T, cx, cy };
}
const MAIN = [], ISLE = [];
for (let r = 3; r < 13; r++) for (let c = 2; c < 14; c++) MAIN.push(at(r, c));
for (let r = 6; r < 8; r++) for (let c = 30; c < 34; c++) ISLE.push(at(r, c));
const CAP = at(8, 3), CITIES = [[CAP, 'Capitol', 50], [at(3, 12), 'Northgate', 20], [at(12, 12), 'Southmere', 15], [at(7, 8), 'Midford', 8], [at(11, 5), 'Westby', 4]];
const RIDGE = new Set([4, 5, 6, 7, 8, 9, 10, 11].map(r => at(r, 10)));

function world() {
  const MAP = makeMap();
  for (const c of MAIN) MAP.T[c] = RIDGE.has(c) ? 4 : 2;
  for (const c of ISLE) MAP.T[c] = 2;
  MAP.T[at(5, 6)] = 3; MAP.T[at(6, 6)] = 3;
  /* a river between columns 6 and 7 from row 3 to row 7 */
  const river = new Set(); for (let r = 3; r <= 7; r++) { river.add(at(r, 6) + ':' + at(r, 7)); river.add(at(r, 7) + ':' + at(r, 6)); }
  const nation = { name: 'Westmark', seed: 'wm-seed', log: [], prov: null };
  const owner = new Int32Array(N).fill(-1); for (const c of MAIN.concat(ISLE)) owner[c] = 0;
  const T = { owner, list: [{ id: 'me', n: nation, cap: CAP, col: '#3366aa', me: true, npc: false, pop: 1000 }], byId: { me: 0 } };
  const W = { T, nation, cities: new Map(CITIES.map(([c, nm, pop]) => [c, { nm, pop }])) };
  const ctx = vm.createContext({
    Math, Object, Array, Number, String, Set, Map, JSON, Int16Array, Int32Array, Uint8Array, Float32Array, Float64Array, isFinite, Infinity, Date,
    MAP, DAY: 864e5, REG: { id: 'r1' }, RECL: { sig: 's' }, HCX: [1, 0, -1, -1, 0, 1], HCY: [0, 1, 1, 0, -1, -1], HEX_R: 5,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), clone: o => JSON.parse(JSON.stringify(o)),
    hash: s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    rng: seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    list: a => { a = a.filter(Boolean); return a.length < 2 ? a[0] || '' : a.length === 2 ? a[0] + ' and ' + a[1] : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; },
    esc: s => String(s), cityList: () => [], territory: () => W.T, myId: () => 'me',
    S: { nation, view: 'provinces' }, PRV: { ui: { sel: null, edit: false, msg: '', sg: null }, memo: { T: null, k: '', v: null }, side: new Map(), sgMemo: null },
    RIVERS: () => ({ crossing: (a, b) => river.has(a + ':' + b) ? 1 : null, stream: () => null }),
    prvGen: (n, pid) => ({ nm: 'Governor ' + pid, tr: [], sk: 3, lo: 60, t: 0 }),
    prvNameIdea: (n, cell, P, from) => from ? from + 'shire' : 'Land ' + cell,
    prvCellW: () => 1,
    prvPops: (T, Nn) => { for (const p of Nn.prov) { p.cities = []; for (const c of p.cells) { const x = W.cities.get(c); if (x) p.cities.push({ ct: { c, nm: x.nm }, pop: x.pop }); } p.pop = p.cells.length; p.share = p.cells.length / Math.max(1, Nn.cells.length); } Nn.pop = 200; return Nn; },
    COMMIT_HOOKS: [], NORM_HOOKS: [], NOTIF_SOURCES: [], dlPlan: () => null, document: { addEventListener() {} }, window: {}
  });
  vm.runInContext(SRC + '\nglobalThis.G={prvSgMake,prvSgCost,prvSgGraph,prvSgWeights,prvSgStep,prvSgRoom,prvSgNth,prvNatWith,prvCheck,prvOfCell,prvPieces,seaIsles,prvMax,prvNew,prvPeak,prvCredits,PRV_MAXX,COMMIT_HOOKS,NORM_HOOKS,NOTIF_SOURCES};', ctx);
  W.G = ctx.G; W.ctx = ctx; W.MAP = MAP;
  return W;
}
/* a record of divisions with seats at these cells */
function rec(W, seats, extra = {}) {
  const P = { on: 1, term: 'p', l: [], x: {}, q: 0, r: 'r1', ...extra };
  for (const s of seats) P.l.push(W.G.prvNew(W.nation, P, s, 'Div ' + s, 1));
  W.nation.prov = P; return P;
}
const make = (W, o) => W.G.prvSgMake(W.nation, W.nation.prov, W.T, 0, Object.assign({ mode: 'redraw', by: 'land', seed: 0 }, o));
/* every hex's division id in a record, through the game's own split */
const split = (W, P) => { const D = W.G.prvNatWith(W.T, 0, P), m = new Map(); for (const c of D.cells) m.set(c, W.G.prvOfCell(D, c).id); return { D, m }; };
const plain = o => JSON.parse(JSON.stringify(o));
const groups = m => { const g = new Map(); for (const [c, id] of m) { if (!g.has(id)) g.set(id, []); g.get(id).push(c); } return g; };

test('the land is costlier to cross in the hills, the mountains and over a river', () => {
  const W = world(), G = W.G, R = { crossing: (a, b) => (a === 1 && b === 2) ? 7 : null, stream: () => null };
  W.MAP.T[2] = 2; W.MAP.T[3] = 3; W.MAP.T[4] = 4; W.MAP.T[5] = 2;
  const low = G.prvSgCost(0, 5, null), hill = G.prvSgCost(0, 3, null), mtn = G.prvSgCost(0, 4, null), rv = G.prvSgCost(1, 2, R);
  assert.ok(low === 1 && hill > low && mtn > hill, JSON.stringify([low, hill, mtn]));
  assert.ok(rv >= low + 3, 'a river adds 3');
});

test('Redraw everything: every count from one to the most passes the same checks as by hand', () => {
  const W = world(), G = W.G; rec(W, [CAP]);
  const max = G.prvMax(MAIN.length + ISLE.length);
  assert.equal(max, 21);
  for (const by of ['land', 'people', 'cities']) for (let k = 1; k <= max; k += (k < 6 ? 1 : 5)) {
    const v = make(W, { k, by });
    assert.ok(!v.err, `${by} ${k}: ${v.err}`);
    assert.equal(G.prvCheck(W.T, 0, v.P, W.nation.prov), '', `${by} ${k}`);
    assert.ok(v.got <= k && v.got >= Math.min(k, 2), `${by} ${k}: got ${v.got}`);
    assert.ok(Object.keys(v.P.x).length <= G.PRV_MAXX);
    const { m } = split(W, v.P);
    for (const [, cs] of groups(m)) assert.ok(cs.length >= 2 && G.prvPieces(cs, W.T, 0) === 1, `${by} ${k}: a division of ${cs.length} in ${G.prvPieces(cs, W.T, 0)} pieces`);
  }
});

test('the capital keeps a division, and an island of six hexes or more gets its own', () => {
  const W = world(), G = W.G; rec(W, [CAP]);
  for (const k of [2, 4]) {
    const v = make(W, { k }), { m } = split(W, v.P), isle = new Set(m.get(ISLE[0]) !== undefined ? [m.get(ISLE[0])] : []);
    assert.equal(isle.size, 1);
    const id = m.get(ISLE[0]), its = [...m].filter(([, x]) => x === id).map(([c]) => c).sort((a, b) => a - b);
    assert.deepEqual(its, ISLE.slice().sort((a, b) => a - b), `k ${k}: the island is a division of its own`);
    assert.ok(v.P.l.some(q => q.s === CAP), 'a seat stays on the capital');
  }
});

test('a plan’s borders are saved as they were drawn: the record makes the same split', () => {
  const W = world(), G = W.G; rec(W, [CAP]);
  const v = make(W, { k: 5, by: 'land' });
  assert.ok(!v.err && v.plain === 0, 'evened out and following the land, within the hand-moved budget');
  assert.ok(Object.keys(v.P.x).length > 0, 'the land-shaped borders need some hand-moved hexes');
  const a = split(W, v.P).m, again = make(W, { k: 5, by: 'land' }), b = split(W, again.P).m;
  assert.deepEqual([...a], [...b], 'the same choice draws the same plan');
});

test('by land the plan evens out the land; by cities every seat stands on a city', () => {
  const W = world(), G = W.G; rec(W, [CAP]);
  W.T.owner.fill(-1); for (const c of MAIN) W.T.owner[c] = 0; W.ctx.PRV.memo = { T: null, k: '', v: null }; W.ctx.PRV.side.clear();
  const sizes = v => [...groups(split(W, v.P).m).values()].map(x => x.length);
  const land = sizes(make(W, { k: 4, by: 'land' })), avg = MAIN.length / 4;
  assert.ok(Math.max(...land) / avg < 1.25 && Math.min(...land) / avg > 0.75, JSON.stringify(land));
  const v = make(W, { k: 4, by: 'cities' }), cities = new Set(CITIES.map(x => x[0]));
  assert.ok(v.P.l.every(q => cities.has(q.s)), JSON.stringify(v.P.l.map(q => q.s)));
  assert.deepEqual(v.P.l.map(q => q.s).sort((a, b) => a - b), CITIES.slice(0, 4).map(x => x[0]).sort((a, b) => a - b), 'the four largest');
});

test('by people a city weighs its people, so the plan evens out people rather than land', () => {
  const W = world(), G = W.G; rec(W, [CAP]);
  W.T.owner.fill(-1); for (const c of MAIN) W.T.owner[c] = 0; W.ctx.PRV.side.clear();
  const D = G.prvNatWith(W.T, 0, W.nation.prov), w = G.prvSgWeights(W.T, D, D.cells, 'people'), ix = new Map(D.cells.map((c, k) => [c, k]));
  assert.ok(w[ix.get(CAP)] > 5 * w[ix.get(at(5, 5))], 'the capital weighs more than a field');
  const spread = v => { const s = [...groups(split(W, v.P).m).values()].map(cs => cs.reduce((t, c) => t + w[ix.get(c)], 0)); return Math.max(...s) / Math.min(...s); };
  assert.ok(spread(make(W, { k: 3, by: 'people' })) < spread(make(W, { k: 3, by: 'land' })), 'people more even by people than by land');
});

test('Add to my map keeps every seat, old seat, name, governor and hand-moved hex, and no other border moves', () => {
  const W = world(), G = W.G, P = rec(W, [CAP, at(3, 12)]);
  const moved = at(4, 7); P.x[moved] = P.l[1].id; P.l[0].m = [[at(9, 3), 99]];
  const before = split(W, P).m, old = JSON.parse(JSON.stringify(P.l));
  const v = make(W, { k: 4, mode: 'add' });
  assert.ok(!v.err, v.err); assert.equal(v.got, 4);
  for (const q of old) { const n = v.P.l.find(x => x.id === q.id); assert.ok(n, 'kept'); assert.equal(n.s, q.s); assert.equal(n.nm, q.nm); assert.deepEqual(n.g, q.g); assert.deepEqual(n.m, q.m); }
  assert.equal(v.P.x[moved], P.l[1].id, 'the hex moved by hand stays where it was put');
  assert.equal(v.info.added.length, 2); assert.ok(v.info.added.every(x => x.g && x.nm));
  const after = split(W, v.P).m, oldIds = new Set(old.map(q => q.id));
  for (const [c, id] of before) { const now = after.get(c); assert.ok(now === id || !oldIds.has(now), `hex ${c} went from ${id} to ${now}, another old division`); }
  assert.equal(G.prvCheck(W.T, 0, v.P, P), '');
  assert.ok(v.P.l.every(q => q.id <= v.P.q) && new Set(v.P.l.map(q => q.id)).size === v.P.l.length, 'new ids, never reused');
});

test('Add to my map with fewer merges the smallest into a neighbour, as Merge does', () => {
  const W = world(), G = W.G, P = rec(W, [CAP, at(3, 12), at(12, 12), at(7, 8)]);
  const before = split(W, P).m, v = make(W, { k: 3, mode: 'add' });
  assert.ok(!v.err, v.err); assert.equal(v.got, 3); assert.equal(v.info.merged.length, 1);
  const x = v.info.merged[0], into = v.P.l.find(q => q.id === x.intoId);
  assert.ok(x.g, 'its governor is named, to step down'); assert.ok(into.m && into.m.length, 'the one that remains keeps the old seat');
  const after = split(W, v.P).m;
  for (const [c, id] of before) assert.equal(after.get(c), id === x.id ? x.intoId : id, 'no border moves but the merged one’s');
});

test('Redraw everything keeps names and governors on the division each overlaps most', () => {
  const W = world(), G = W.G, P = rec(W, [CAP, at(3, 12), at(12, 12)]);
  P.x[at(4, 7)] = P.l[1].id; P.l[0].m = [[at(9, 3), 99]];
  /* the mainland alone (with the island, a plan of three would give it one of the three) */
  W.T.owner.fill(-1); for (const c of MAIN) W.T.owner[c] = 0; W.ctx.PRV.side.clear(); W.ctx.PRV.memo = { T: null, k: '', v: null };
  const old = JSON.parse(JSON.stringify(P.l)), v = make(W, { k: 3 });
  assert.ok(!v.err, v.err);
  assert.equal(v.info.kept.length, 3); assert.equal(v.info.added.length, 0); assert.equal(v.info.ended.length, 0);
  assert.equal(v.info.hand, 1); assert.equal(v.info.old, 1);
  for (const q of old) { const n = v.P.l.find(x => x.id === q.id); assert.equal(n.nm, q.nm); assert.deepEqual(n.g, q.g); assert.equal(n.m, undefined, 'old seats cleared'); }
  const m = split(W, v.P).m; assert.equal(m.get(CAP), old[0].id, 'the capital’s division keeps the capital');
  const few = make(W, { k: 2 });
  assert.ok(!few.err, few.err); assert.equal(few.info.ended.length, 1); assert.ok(few.info.ended[0].g);
  const more = make(W, { k: 6 });
  assert.equal(more.info.kept.length, 3); assert.equal(more.info.added.length, 3);
});

test('Try another draws a different plan for each seed, the same one for the same seed', () => {
  const W = world(); rec(W, [CAP]);
  const sig = v => v.P.l.map(q => q.s).sort((a, b) => a - b).join(',');
  const seeds = [0, 1, 2, 3, 4, 5].map(seed => make(W, { k: 5, seed }));
  assert.ok(seeds.every(v => !v.err));
  assert.ok(new Set(seeds.map(sig)).size > 1, 'some other seats');
  assert.equal(sig(make(W, { k: 5, seed: 3 })), sig(seeds[3]));
});

test('asking for as many as there are already changes nothing', () => {
  const W = world(); rec(W, [CAP, at(3, 12)]);
  const v = make(W, { k: 2, mode: 'add' }); assert.equal(v.same, 1);
});

test('land credits follow the most ever held, so a plan cannot farm them', () => {
  const W = world(), G = W.G, P = rec(W, [CAP, at(3, 12)]);
  W.nation.prpk = 4; const c0 = G.prvCredits(W.nation);
  const v3 = make(W, { k: 3, mode: 'add' }); W.nation.prov = v3.P;
  assert.equal(G.prvCredits(W.nation), c0, 'back to three of a peak of four: nothing');
  const v5 = make(W, { k: 5, mode: 'add' }); W.nation.prov = v5.P;
  assert.equal(G.prvCredits(W.nation), c0 + 3, 'a fifth, past the peak: one division’s worth');
  W.nation.prov = make(W, { k: 2, mode: 'redraw' }).P; W.nation.prov = make(W, { k: 5, mode: 'redraw' }).P;
  assert.equal(G.prvCredits(W.nation), c0 + 3, 'down and up again earns nothing more');
});

test('the bell: room for one more is told once for each new step', () => {
  const W = world(), G = W.G; rec(W, [CAP, at(3, 12)]);
  const n = W.nation, t0 = 1.8e12, room = (max, act) => ({ max, act });
  G.prvSgStep(n, t0, room(5, 2)); assert.deepEqual(plain(n.prm), { s: 5, t: 0 }, 'the first step met is kept without a word');
  G.prvSgStep(n, t0 + 1, room(5, 2)); assert.deepEqual(plain(n.prm), { s: 5, t: 0 });
  G.prvSgStep(n, t0 + 2, room(6, 2)); assert.deepEqual(plain(n.prm), { s: 6, t: t0 + 2 }, 'a new step is told');
  G.prvSgStep(n, t0 + 3, room(4, 2)); G.prvSgStep(n, t0 + 4, room(6, 2)); assert.deepEqual(plain(n.prm), { s: 6, t: t0 + 2 }, 'land lost and won back: not again');
  G.prvSgStep(n, t0 + 5, room(7, 2)); assert.deepEqual(plain(n.prm), { s: 7, t: t0 + 5 });
  const src = G.NOTIF_SOURCES[0], max = G.prvMax(MAIN.length + ISLE.length);
  const items = src(n, t0 + 6); assert.equal(items.length, 1); assert.match(items[0].txt, /^Westmark has room for a third province\. Suggest borders\?$/);
  assert.equal(items[0].dl, 'prvplan'); assert.equal(items[0].go, 'provinces');
  assert.equal(src(n, t0 + 5 + 14 * 864e5).length, 0, 'gone after two weeks');
  n.prov.l = n.prov.l.concat(Array.from({ length: max - 2 }, (_, j) => G.prvNew(n, n.prov, MAIN[20 + j * 4], 'x' + j, 1)));
  W.ctx.PRV.side.clear(); assert.equal(src(n, t0 + 6).length, 0, 'no room left: nothing');
  n.npc = true; G.prvSgStep(n, t0 + 7, room(9, 2)); assert.equal(n.prm.s, 7, 'computer nations: nothing');
});

test('the step is kept in the record as {s, t}, and nothing else', () => {
  const W = world(), G = W.G, hook = G.NORM_HOOKS[0], n = {};
  hook(n, { prm: { s: 4, t: 1.8e12 } }); assert.deepEqual(plain(n.prm), { s: 4, t: 1.8e12 });
  const m = {}; hook(m, { prm: { s: 0 } }); hook(m, { prm: 'x' }); hook(m, { prm: { s: 200 } }); assert.equal(m.prm, undefined);
});

test('ordinals for the notice', () => {
  const { G } = world();
  assert.equal(G.prvSgNth(3), 'a third'); assert.equal(G.prvSgNth(8), 'an eighth'); assert.equal(G.prvSgNth(11), 'an eleventh');
  assert.equal(G.prvSgNth(13), 'a 13th'); assert.equal(G.prvSgNth(18), 'an 18th'); assert.equal(G.prvSgNth(21), 'a 21st');
});

test('the step is saved in the private half of the record (src/shim.js)', () => {
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  const a = shim.indexOf('  function isObj('), b = shim.indexOf('\n', a), i = shim.indexOf('  var NX_KEYS'), j = shim.indexOf('  function nationText(');
  const ctx = vm.createContext({});
  vm.runInContext(shim.slice(a, b) + '\n' + shim.slice(i, j) + '\nthis.splitNation=splitNation;', ctx);
  const [pub, ext] = ctx.splitNation({ name: 'Westmark', prm: { s: 4, t: 1.8e12 } });
  assert.equal('prm' in pub, false); assert.deepEqual(JSON.parse(JSON.stringify(ext.prm)), { s: 4, t: 1.8e12 });
});

test('Redraw everything keeps the capital’s division on the capital, even when another overlaps it more', () => {
  const W = world(), P = rec(W, [CAP, at(7, 5)]);
  W.T.owner.fill(-1); for (const c of MAIN) W.T.owner[c] = 0; W.ctx.PRV.side.clear(); W.ctx.PRV.memo = { T: null, k: '', v: null };
  /* the capital's division is a sliver of two hexes; the other holds the rest, so it overlaps the capital's new region most */
  for (const c of MAIN) if (c !== CAP && c !== at(8, 4)) P.x[c] = P.l[1].id;
  assert.equal([...split(W, P).m].filter(([, id]) => id === P.l[0].id).length, 2);
  const v = make(W, { k: 2, by: 'cities' }); assert.ok(!v.err, v.err);
  assert.equal(split(W, v.P).m.get(CAP), P.l[0].id, 'the capital’s division keeps the capital');
});

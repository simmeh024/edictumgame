// A nation moves its capital to another of its cities (2 Jan 2027, the owner: "allow nations to move the capital, so make
// another city the capital and note this in the dispatch"; docs/move-capital.md). The land as the game lays it out
// (territory() and all it uses, cut from its source): a move changes the holder of no hex, for anyone, whatever happened
// before or happens after it. Then the move itself, what stands in its way, and the server's side: whose capital it is when
// it falls after all. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import { successor, capitalId, capitalName, capitalsLost } from '../functions/war-rules.js';

const src = gameSource(), J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const fn = name => { const i = src.indexOf('\nfunction ' + name + '(') + 1; assert.ok(i > 0, name); let d = 0, k = src.indexOf('{', src.indexOf(')', i)); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) break; } return src.slice(i, k + 1); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
const CODE = [line('const STEP='), line('const hlt='), line('function hpush('), line('function hpop('), line('function hexDist('), line('const CORE_HEXES='),
  cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'), cut('function grow(list,over,shut){', '\n/* armies and military policies */')].join('\n');

/* an odd-r map of land, wide enough that a capital's reach (68) does not go round it */
const COLS = 240, ROWS = 30, N = COLS * ROWS, at = (r, c) => r * COLS + c;
const MAP = (() => {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c); cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
})();
const ring = c => [0, 1, 2, 3, 4, 5].map(d => MAP.nbr[c * 6 + d]);

/* territory() over these nations, land events and falls, now or at a moment of the past (when) */
function run(nations, events, falls = [], when = null) {
  events = events.slice().sort((a, b) => a.t - b.t);
  const list = nations.map(x => ({ id: x.id, me: x.id === 'me', npc: false, n: { pop: 0, founded: 1, claims: [], cities: [], ...x } }));
  const upTo = (L, k) => (when == null ? L : L.filter(e => e[k] <= when));
  const ctx = vm.createContext({
    MAP, MAP_COLS: COLS, TERR_AT: when, atlasCache: new Map(), S: { db: null, mode: 'world', uid: 'me', world: {} }, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY: 864e5, NPC_SET: new Set(), syncReclaims() {}, allNations: () => list, cellOf: v => (Number.isInteger(v) ? v : -1), popNow: n => n.pop,
    budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888', collectConquests: () => ({ list: upTo(events, 't'), sig: JSON.stringify(upTo(events, 't')) }), claimLand: () => true, warCovers: () => true,
    raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, wrFallsAt: w => (w == null ? falls : falls.filter(F => F.ft <= w)), wrEndsAt: () => upTo(falls, 'ft').filter(F => !F.ni),
    wrFellOf: (id, n, FL) => FL.find(F => F.d === id) || null, wrSpoilOf: (e, FL) => FL.find(F => F.d === e.d && e.t <= F.ft) || null,
  });
  vm.runInContext(vars(CODE), ctx);
  return ctx.territory();
}
const owns = (T, id) => { const i = T.byId[id], out = []; for (let c = 0; c < N; c++) if (T.owner[c] === i) out.push(c); return out; };
const who = (T, c) => (T.owner[c] < 0 ? null : T.list[T.owner[c]].id);
/* every hex whose holder differs: [hex, before, after] */
const moved = (A, B) => { const out = []; for (let c = 0; c < N; c++) if (who(A, c) !== who(B, c)) out.push([c, who(A, c), who(B, c)]); return out; };
const used = (T, id) => T.claimUsed[T.byId[id]];

const DAY = 864e5, T0 = Date.UTC(2027, 0, 3), CAP = at(12, 30), NEXT = at(12, 44), THIRD = at(20, 36);
const city = (id, c, t = 10, x = {}) => ({ id, c, t, nm: id, b: [], ...x });
const claim = (o, c, t) => ({ c, t, o, src: o, claim: true }), took = (c, t, d, o) => ({ c, t, o, src: o, d });
const CITIES = [city('cap', CAP, 1), city('c1', NEXT), city('c2', THIRD)];
/* the nation with its capital on hex c, after the moves [hex it left, when] */
const nat = (c, moves = [], x = {}) => { let s = 1; const cpm = moves.map(([h, t]) => { const m = { c: h, s, t }; s = t; return m; });
  const cs = x.cities || CITIES; return { id: 'bol', name: 'Bolvia', loc: c, capAt: moves.length ? s : 0, ...(cpm.length ? { cpm } : {}), ...x, cities: [...cs.filter(q => q.c === c), ...cs.filter(q => q.c !== c)] }; };
const around = [...ring(NEXT), ...ring(MAP.nbr[NEXT * 6]).filter(c => !ring(NEXT).includes(c) && c !== NEXT)].map((c, k) => claim('bol', c, 500 + k));
const others = [{ id: 'nb', name: 'Nabo', loc: at(12, 35) }, { id: 'cl', name: 'Clem', loc: at(25, 60) }];

test('a move changes the holder of no hex, nor what the claims cost, wherever the city stands', () => {
  const far = at(13, 90), cs = [...CITIES, city('in', at(11, 31)), city('far', far)], ev = [...around, claim('bol', NEXT, 400), claim('bol', at(12, 2), 450), claim('cl', at(14, 46), 460)];
  const A = run([nat(CAP, [], { cities: cs }), ...others], ev);
  assert.equal(who(A, at(12, 2)), 'bol'); assert.equal(who(A, far), 'bol');
  for (const c of [NEXT, THIRD, at(11, 31), far]) {
    const B = run([nat(c, [[CAP, T0]], { cities: cs }), ...others], ev), b = B.byId.bol;
    assert.deepEqual(moved(A, B), [], 'to hex ' + c); assert.equal(B.list[b].cap, c); assert.equal(B.isCap[c], 1); assert.equal(B.isCap[CAP], 0);
    assert.equal(used(B, 'bol'), used(A, 'bol'), 'the same land credits'); assert.equal(B.count[b], A.count[A.byId.bol]); assert.equal(B.occ[c], 0);
  }
});

test('moving on, and back again, changes nothing either', () => {
  const ev = [...around, claim('bol', NEXT, 400)], A = run([nat(CAP), ...others], ev), two = [[CAP, T0], [NEXT, T0 + 31 * DAY]];
  for (const [c, m] of [[THIRD, two], [CAP, two], [NEXT, [...two, [THIRD, T0 + 62 * DAY]]], [NEXT, [...two, [CAP, T0 + 62 * DAY]]]]) {
    const B = run([nat(c, m), ...others], ev); assert.deepEqual(moved(A, B), [], JSON.stringify(m.map(q => q[0]).concat(c))); assert.equal(used(B, 'bol'), used(A, 'bol'));
  }
});

test('a city it left and then gave up leaves its hex where the land laws have it, and the core round it stays', () => {
  const A = run([nat(CAP), ...others], around), B = run([nat(NEXT, [[CAP, T0]], { cities: [city('c1', NEXT), city('c2', THIRD)] }), ...others], around);
  assert.deepEqual(moved(A, B), [], 'the first capital’s hex is its core’s');
});

test('what others claimed beside the old capital while it stood there still does not count; since then it does', () => {
  const edge = ring(CAP).map(c => ring(c)).flat().find(c => !ring(CAP).includes(c) && c !== CAP), ev0 = [claim('cl', edge, 5000)];
  const Z = { id: 'cl', name: 'Clem', loc: at(25, 60) }, A = run([nat(CAP), Z], ev0), B = run([nat(NEXT, [[CAP, T0]]), Z], ev0);
  assert.equal(who(A, edge), 'bol'); assert.deepEqual(moved(A, B), []);
  /* beside the new one: what stood there before the move stays, what is claimed after it does not count */
  const side = MAP.nbr[MAP.nbr[NEXT * 6] * 6], was = [claim('cl', side, 5000)], late = [claim('cl', side, T0 + 9)];
  assert.equal(who(run([nat(NEXT, [[CAP, T0]]), Z], was), side), 'cl'); assert.equal(who(run([nat(NEXT, [[CAP, T0]]), Z], late), side), null);
  assert.equal(who(run([nat(CAP), Z], late), side), 'cl', 'an ordinary city has no such ring');
});

test('claims and cities near the old capital stay when the new one is out of reach of them; new ones there do not count', () => {
  const far = at(12, 95), cs = [city('cap', CAP, 1), city('far', far), city('w', at(3, 2))], west = at(12, 3);
  const A = run([nat(CAP, [], { cities: cs })], [claim('bol', west, 500)]), m = [[CAP, T0]];
  const B = run([nat(far, m, { cities: cs })], [claim('bol', west, 500)]);
  assert.equal(who(A, west), 'bol'); assert.deepEqual(moved(A, B), []);
  const late = at(19, 14);
  assert.equal(who(run([nat(CAP, [], { cities: cs })], [claim('bol', late, T0 + 9)]), late), 'bol');
  assert.equal(who(run([nat(far, m, { cities: cs })], [claim('bol', late, T0 + 9)]), late), null);
});

test('a city taken in war and kept can be the capital: the older claim under it takes nobody off the map', () => {
  const cor = { id: 'cor', name: 'Corvia', loc: at(20, 60), claims: [{ c: NEXT, t: 3 }] }, cs = [city('cap', CAP, 1), city('q1', NEXT, 1600, { cq: 'Corvia', cf: 'cor' })];
  const ev = [claim('cor', NEXT, 3), took(NEXT, 1500, 'cor', 'bol'), ...ring(NEXT).map((c, k) => claim('bol', c, 1700 + k))];
  const A = run([nat(CAP, [], { cities: cs }), cor], ev), B = run([nat(NEXT, [[CAP, T0]], { cities: cs }), cor], ev);
  assert.equal(B.wrong.size, 0); assert.equal(who(B, NEXT), 'bol'); assert.deepEqual(moved(A, B), []);
  /* a first capital on another's earlier claim does not stand, moved or not */
  const old = [claim('cor', CAP, 0.5), ...ev], corv = { ...cor, loc: at(20, 50), claims: [{ c: CAP, t: 0.5 }] };
  assert.equal(run([nat(CAP, [], { cities: cs }), corv], old).wrong.size, 1); assert.equal(run([nat(NEXT, [[CAP, T0]], { cities: cs }), corv], old).wrong.size, 1);
});

test('the old capital is a city like any other: it can be taken, with what was taken round it', () => {
  const me = { id: 'me', name: 'Axe', loc: at(27, 3) }, war = [...ring(CAP), CAP].map((c, k) => took(c, T0 + DAY + k, 'bol', 'me'));
  const A = run([nat(NEXT, [[CAP, T0]]), me], around), B = run([nat(NEXT, [[CAP, T0]]), me], [...around, ...war]);
  assert.deepEqual(moved(A, B), war.map(e => [e.c, 'bol', 'me']).sort((a, b) => a[0] - b[0])); assert.equal(B.occ[CAP], 1); assert.equal(B.lost[B.byId.bol], 7);
  /* the capital it moved to falls after that: the land stays with its holders, and the city the government flees to grows a core */
  const ft = T0 + 2 * DAY, F = { id: 's', a: 'me', d: 'bol', c: NEXT, ft, df: 1, ni: 'c2', st: 'fell' }, war2 = ring(NEXT).map((c, k) => took(c, ft - 9000 + k, 'bol', 'me'));
  const C = run([nat(NEXT, [[CAP, T0]]), me], [...around, ...war2]), D = run([{ ...nat(NEXT, [[CAP, T0]]), loc: THIRD, cities: [CITIES[2], CITIES[0]] }, me], [...around, ...war2, took(NEXT, ft, 'bol', 'me')], [F]);
  assert.deepEqual(moved(C, D).filter(x => x[1]), [[NEXT, 'bol', 'me']]); assert.ok(ring(THIRD).every(c => who(D, c) === 'bol'));
  /* and a move after that fall gains and loses nothing */
  const E = run([{ ...nat(CAP, []), capAt: ft + 40 * DAY, cpm: [{ c: CAP, s: 1, t: T0 }, { c: THIRD, s: ft + 9, t: ft + 40 * DAY }], cities: [CITIES[0], CITIES[2]] }, me], [...around, ...war2, took(NEXT, ft, 'bol', 'me')], [F]);
  assert.deepEqual(moved(D, E), []);
});

test('the map of a moment before the move shows the capital where it stood then', () => {
  const two = [[CAP, T0], [NEXT, T0 + 31 * DAY]], n = nat(THIRD, two), A = run([nat(CAP), ...others], around);
  for (const [when, c] of [[T0 - DAY, CAP], [T0 + DAY, NEXT], [T0 + 32 * DAY, THIRD]]) {
    const B = run([n, ...others], around, [], when); assert.equal(B.list[B.byId.bol].cap, c, new Date(when).toISOString()); assert.deepEqual(moved(A, B), []);
  }
});

test('moves from before its land began again count for nothing', () => {
  const own = x => owns(run([nat(NEXT, [[CAP, T0]], { cities: [CITIES[1]], ...x })], []), 'bol');
  assert.ok(own({}).includes(ring(CAP)[0])); for (const x of [{ founded: T0 + 9 }, { mvAt: T0 + 9 }, { dorm: [{ a: 5, b: T0 + 9 }] }]) { const L = own(x); assert.equal(L.length, 16); assert.ok(ring(NEXT).every(c => L.includes(c))); }
});

/* ── the move itself ── */
const PART = src.slice(src.indexOf('const CMV={days:30'), src.indexOf('c3Tools=(f=>function(ct,ok){\n  const h=f.apply(this,arguments);if(!ok||ct.cap)return h;'));
function desk(n, over = {}) {
  const S = { mode: 'world', uid: 'me', nation: n, moving: '' }, owner = new Int16Array(N).fill(-1); for (const c of [CAP, NEXT, ...ring(CAP), ...ring(NEXT)]) owner[c] = 0;
  const T = { byId: { me: 0, v: 1 }, list: [{ id: 'me', n, cap: n.loc }, { id: 'v', n: { name: 'Vesad', capital: 'Adler' }, cap: at(25, 80) }], owner };
  const ctx = vm.createContext({ S, OBS: '', PV: null, MAP, DAY, MIN_CAP_DIST: 5, Math, Number, Date, Object, Array, JSON, console, tabPassive: false, myId: () => 'me', territory: () => T, wrHeard: () => true, wrRewrite: x => x, iAmHidden: () => false,
    enemies: () => [], cquHeld: () => [], c3Held: id => ({ id }), lndGeo: () => null, fmtDate: t => new Date(t).toISOString().slice(0, 10), esc: s => String(s), cap1: s => s[0].toUpperCase() + s.slice(1), numWord: k => ['no', 'one', 'two', 'three'][k] || String(k),
    cellOf: v => (Number.isInteger(v) ? v : -1), locOf: c => c, landName: () => 'the plain', clone: o => JSON.parse(JSON.stringify(o)), ensureCities: x => x, wrMovesOf: () => [], ...over });
  vm.runInContext(vars([line('function hexDist('), fn('cityList'), line('const capSince='), line('const landFrom='), line('const CAP_MV0='), fn('capMoves'), line('const CPM_MAX='), PART].join('\n')), ctx);
  ctx.T = T; return ctx;
}
const CT = { id: 'c1', c: NEXT, nm: 'Brill', cap: false }, rec = x => ({ name: 'Axe', capital: 'Axeburg', founded: 100, loc: CAP, cities: [city('cap', CAP, 100, { nm: '' }), city('c1', NEXT, 200, { nm: 'Brill', b: [{ k: 'farm', d: 1 }] })], log: [], ...x });
test('the city becomes the capital, the old one keeps its name and buildings, and the record says so', () => {
  const n0 = rec(), before = J(n0), G = desk(n0), n = J(G.cmvInto(n0, 'c1', T0));
  assert.equal(n.capital, 'Brill'); assert.equal(n.loc, NEXT); assert.deepEqual(n.cities.map(c => [c.id, c.nm, c.t]), [['c1', '', 200], ['cap', 'Axeburg', 100]]); assert.equal(n.cities[0].b.length, 1);
  assert.deepEqual(n.cpm, [{ c: CAP, s: 100, t: T0 }]); assert.equal(n.capAt, T0); assert.deepEqual(n.log[0], { t: T0, k: 'capmove', a: 'Axeburg', b: 'Brill', fx: 'the plain' });
  assert.deepEqual(J(n0), before, 'the nation as it was is not touched');
  const back = J(G.cmvInto(n, 'cap', T0 + 40 * DAY)); assert.equal(back.capital, 'Axeburg'); assert.deepEqual(back.cities.map(c => c.nm), ['', 'Brill']); assert.deepEqual(back.cpm[1], { c: NEXT, s: T0, t: T0 + 40 * DAY });
  assert.equal(G.cmvInto(n0, 'cap', T0), null, 'the capital itself'); assert.equal(G.cmvInto(n0, 'nope', T0), null);
  const fled = J(desk(n0, { wrMovesOf: () => [{ ft: 5000 }] }).cmvInto(n0, 'c1', T0)); assert.equal(fled.cpm[0].s, 5000, 'since its government fled there');
});
test('what stands in the way, each said in words, and nothing when nothing does', () => {
  const why = (n, over, ct = CT, edit) => { const G = desk(n, over); if (edit) edit(G); return G.cmvWhy(ct, T0); };
  assert.equal(why(rec()), '');
  assert.match(why(rec(), { enemies: () => [{}] }), /wartime/); assert.match(why(rec(), { cquHeld: h => (h ? ['A casus belli is open.'] : []) }), /casus belli/);
  assert.match(why(rec(), { c3Held: () => null }), /occupied/); assert.match(why(rec(), { iAmHidden: () => true }), /hidden/); assert.match(why(rec(), { wrHeard: () => false }), /brought up to date/); assert.match(why(rec(), { wrRewrite: x => ({ ...x }) }), /brought up to date/);
  assert.match(why(rec({ cpm: [{ c: THIRD, s: 200, t: T0 - 29 * DAY }] })), /less than 30 days ago.*2027-01-04/); assert.equal(why(rec({ cpm: [{ c: THIRD, s: 200, t: T0 - 30 * DAY }] })), '');
  assert.match(why(rec({ cities: [city('cap', CAP), city('c1', NEXT, 9, { nm: '' })] })), /name first/); assert.match(why(rec(), {}, { ...CT, cap: true }), /already/);
  assert.match(why(rec(), {}, CT, G => { G.T.owner[ring(NEXT)[2]] = -1; }), /yours first\. One is not\./); assert.match(why(rec(), {}, CT, G => { G.T.owner[ring(NEXT)[2]] = 1; G.T.owner[ring(NEXT)[3]] = -1; }), /Two are not\./);
  assert.match(why(rec(), {}, CT, G => { G.T.list[1].cap = NEXT + 4; }), /too close to Adler, the capital of Vesad/); assert.equal(why(rec(), {}, CT, G => { G.T.list[1].cap = NEXT + 5; }), '');
  const col = joined => ({ lndGeo: () => ({ byCell: new Map([[NEXT, 0]]), cols: [{ joined, col: { nm: 'Halden' } }] }) }); assert.match(why(rec(), col(false)), /your colony of Halden/); assert.equal(why(rec(), col(true)), '');
});

/* ── how it is reported ── */
test('the Dispatch, the happenings, the history and the figures know the move', () => {
  const D = eval('({' + src.slice(src.indexOf("\n  capmove:{sec:'politics'") + 1).split('\n')[0].replace(/,$/, '') + '})').capmove;
  assert.equal(D.go, 'map'); assert.ok(D.w >= 7); assert.ok(D.h.length >= 3 && D.h.every(h => /\{N\}/.test(h) && /\{B\}/.test(h))); assert.match(D.b, /\{N\} has made \{B\}, on \{FX\}, its capital in place of \{A1\}/);
  const G = vm.createContext({ findNation: () => null }); vm.runInContext(fn('logLine'), G);
  assert.equal(G.logLine({ k: 'capmove', a: 'Axeburg', b: 'Brill' }, { name: 'Axe' }), 'The government moved from Axeburg to Brill, the new capital.');
  assert.ok(src.includes("if(l.k==='capmove')return `${nm} moved its capital from ${esc(l.a)} to ${esc(l.b)}.`;")); assert.ok(src.includes("capmove:['land','Moved its capital from {a} to {b}']")); assert.ok(src.includes("capmove:['r|"));
});

/* ── the record as read, and the server ── */
test('a record keeps its moves in order and drops what is not one; they go when the land begins anew', () => {
  const NORM = [], HOOK = [], i = src.indexOf('const CPM_MAX='), j = src.indexOf('\n', src.indexOf('COMMIT_HOOKS.push((n,old)=>{if(n.cpm', i));
  vm.runInNewContext(src.slice(i, j), { NORM_HOOKS: NORM, COMMIT_HOOKS: HOOK, MAP: { N }, MAP_VER: 6, DAY, cellOf: v => (Number.isInteger(v) ? v : -1), Date, Number, Math, Array });
  const read = (cpm, cv = 6) => { const n = {}; NORM[0](n, { cpm, cv }); return n.cpm && J(n.cpm); }, m = (c, s, t) => ({ c, s, t });
  assert.deepEqual(read([m(5, 1, 9), null, m(-1, 9, 10), m(6, 9, 8), m(7, 9, 9), { c: 8, s: '9', t: 12 }, { ...m(9, 9, 20), x: 1 }, m(3, 20, Date.now() + 9 * DAY)]), [m(5, 1, 9), m(9, 9, 20)]);
  assert.equal(read([m(5, 1, 9)], 5), undefined); assert.equal(read('x'), undefined); assert.equal(read([]), undefined);
  const many = read(Array.from({ length: 90 }, (_, k) => m(k, k + 1, k + 2))); assert.equal(many.length, 60); assert.equal(many[0].c, 0, 'the first, where the core is'); assert.equal(many[59].c, 89);
  const left = (n, old) => { n = { founded: 1, loc: 4, cpm: [m(5, 1, 9)], ...n }; HOOK[0](n, old); return !!n.cpm; };
  assert.ok(left({}, { founded: 1, loc: 5 })); assert.ok(!left({}, { founded: 2, loc: 5 })); assert.ok(!left({}, { founded: 1, loc: null })); assert.ok(!left({ loc: null }, { founded: 1, loc: 5 })); assert.ok(!left({}, null));
});
test('the server: the capital is where its government moved it, and the city it once fled to is one like any other', () => {
  const b = k => Array.from({ length: k }, (_, i) => ({ k: 'b' + i, d: 1 })), fall = (ci, ni, ft, x = {}) => ({ st: 'fell', df: 100, ci, ni, nn: ni.toUpperCase(), ft, ...x });
  const n = { founded: 100, capital: 'Dorn', capAt: 9000, cities: [{ id: 'c3', t: 1, b: b(2) }, { id: 'c1', t: 2, b: b(9) }, { id: 'c2', t: 3, b: b(5) }] }, F = [fall('cap', 'c1', 5000)];
  assert.equal(capitalId(n, F), 'c3'); assert.equal(capitalName(n, F), 'Dorn'); assert.equal(successor(n, { prior: F, now: 1e4 }).id, 'c1', 'the biggest, where it had fled before');
  /* a record not saved since the fall: where it fled, as before */
  const old = { founded: 100, capital: 'Adler', capAt: 100, cities: [{ id: 'cap', t: 1, b: b(9) }, { id: 'c1', t: 2, b: b(9) }, { id: 'c2', t: 3, b: b(5) }] };
  assert.equal(capitalId(old, F), 'c1'); assert.equal(capitalName(old, F), 'C1'); assert.equal(successor(old, { prior: F, now: 1e4 }).id, 'c2'); assert.equal(successor({ ...old, cities: old.cities.slice(0, 2) }, { prior: F, now: 1e4 }), null);
  assert.equal(capitalId(old), 'cap'); assert.equal(capitalName(old), 'Adler'); assert.equal(capitalId(null), 'cap');
  /* the sieges that count: this founding's, since its land last began */
  const L = [fall('a', 'b', 7000), fall('cap', 'a', 5000), fall('x', 'y', 6000, { df: 3 }), { st: 'fell', df: 100, ft: 8000 }, { st: 'on', df: 100 }, null];
  assert.deepEqual(capitalsLost(L, n).map(x => x.ft), [5000, 7000]); assert.deepEqual(capitalsLost(L, { ...n, mvAt: 6500 }).map(x => x.ft), [7000]); assert.deepEqual(capitalsLost(L, { ...n, dorm: [{ a: 1, b: 7500 }] }), []);
});

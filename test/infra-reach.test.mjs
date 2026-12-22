// Infrastructure: reach and route buildings (21 December 2026, game/parts/js/2026-12-21-infra-reach.js, docs/infra-reach.md).
// The owner asked for buildings that stretch bridges, sea tunnels and shipping lanes, and buffs to the routes, and picked
// ideas 1 to 14, "only one building per nation". Checked with the game's own code, cut from its source and run on the
// small map of test/transport-networks.test.mjs: a mainland strip with the capital at its west end, an island three hexes
// of water off its east coast (four hexes from the port), and an islet off its north coast.
// Run with: node --test test/infra-reach.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameSource } from '../game/source.mjs';
import { gameBuildings } from './lib-buildings.mjs';
import * as J from '../functions/venture-rules.js';
import { BQ_B } from '../functions/build-rules.js';

const src = gameSource();
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return src.slice(a, b); };
const line = start => { const a = src.indexOf(start); assert.ok(a > 0, `the game still has ${start}`); return src.slice(a, src.indexOf('\n', a)); };
const NOW = 1800000000000, DAY = 864e5, J0 = x => JSON.parse(JSON.stringify(x));
const PART = cut('const IFX={', "if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ifx=");

function makeMap(COLS, ROWS, land) {
  const N = COLS * ROWS, T = new Uint8Array(N), nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c; T[i] = land(r, c) ? 3 : 0; cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const odd = r & 1, ds = odd ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = rr * COLS + cc; });
  }
  return { N, T, nbr, cx, cy, COLS, ROWS, W: COLS, comp: new Int32Array(N) };
}
const COLS = 24, ROWS = 9, at = (r, c) => r * COLS + c;
const MAINLAND = []; for (let r = 3; r <= 5; r++) for (let c = 2; c <= 7; c++) MAINLAND.push(at(r, c));
const ISLE = [at(4, 11), at(4, 12), at(4, 13)], ISLET = [at(1, 4)];
const LAND = new Set([...MAINLAND, ...ISLE, ...ISLET]);
const CAP = at(4, 3), PORT = at(4, 7), SHORE = at(5, 7), ISLE_CITY = at(4, 11);

/* the reach part (0540), the cut-off land and transport network sections (1170), and the infrastructure part on top */
function world() {
  const MAP = makeMap(COLS, ROWS, (r, c) => LAND.has(at(r, c)));
  const n = { reg: 'meridian', capital: 'Ardent', policies: {}, cities: [], infra: [] };
  const T = { byId: { me: 0 }, list: [{ id: 'me', n, cap: CAP, npc: false }], owner: new Int16Array(MAP.N).fill(-1), isCap: new Uint8Array(MAP.N), occ: new Uint8Array(MAP.N) };
  for (const c of LAND) T.owner[c] = 0;
  const city = (c, nm, more = {}) => ({ c, id: 'c' + c, nm, active: true, hi: 0, npc: false, cap: c === CAP, done: [], prog: [], dist: [c], buildOutput: {}, tr: {}, ug: {}, ...more });
  const all = [city(CAP, 'Ardent'), city(PORT, 'Portmore'), city(ISLE_CITY, 'Wrenhaven')];
  const CS = { all, byCell: new Map(all.map(ct => [ct.c, ct])), agg: [{}] };
  class FixedDate extends Date { static now() { return NOW; } }
  const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
  const ctx = vm.createContext({
    MAP, RECL: { sig: 'one' }, S: { nation: n }, REG: { id: 'meridian' }, regMs: ms => ms, rsFxN: () => new Proxy({}, { get: () => 0 }), REG_BY_ID: { meridian: {} }, CITY_DISTRICT: 2, YEAR_MS: 2 * DAY, DAY, Date: FixedDate,
    CELL_RES: Object.fromEntries(RES.slice(0, 4).map(r => [r, new Float64Array(MAP.N).fill(1)])), NORM_HOOKS: [], RES, BUILDINGS: { farm: {}, harbour: {}, rail: {} },
    BIOME: new Uint8Array(MAP.N).fill(1), PAINT_COL: [], paintOf: () => 0, hash: () => 1, myId: () => 'me', pol: n => n.policies || {},
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)), cityList: n => n.cities || [], freeCell: () => false, cityState: () => CS, territory: () => T,
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), esc: s => String(s), cap1: s => s[0].toUpperCase() + s.slice(1),
    terrName: c => 'hex ' + c, fmtAmt: v => v.toFixed(2), resName: r => r, mpCutPlaceName: p => 'Isle ' + p.cells[0], WeakMap, Map, Set,
    /* what the infrastructure part leans on, as small stand-ins */
    JV_RULES: { tunnel: 10, bore: 2 }, CX_UG: ['grey', 'green', 'blue', 'purple', 'gold'].map(c => ({ c })), CX_UG_MAX: 5,
    MILESTONES: [20, 25, 35, 50, 75].map(p => ({ p })), DC_GLYPH: {}, DC_GEO: {}, BLD_ICO: {}, MAP_LAYERS: [], NOTIF_SOURCES: [],
    NTF_GROUPS: [['build', 'Finished buildings', ['build']]], WD_AGE: 14 * DAY, wdLive: () => [], cityLabel: (n, c) => c.nm,
    POLICIES: {}, ISSUES: [{ id: 'older' }], ISSUE_BY_ID: {}, ISSUES_RANDOM: [], HELP_EXT: [{ k: 'map-development', body: () => '<p>Help.</p>' }],
    nbCity: () => {}, bldAggOf: n => (n && n._agg) || null, nbUgLine: () => '', bldGain: () => ({ x: [] }), popNow: n => n.pop || 0,
    mpTransportHTML: () => '<section><h2 class="mp-h">Transport networks</h2><p>Choose a kind.</p></section>',
    bldUnlockAt: k => ({ highways: 20, bridgewk: 25, hydro: 35, lockwk: 50, tunnelwk: 75 })[k], fmtPopShort: p => p + ' million', xuArt: nm => 'a ' + nm,
  });
  vm.runInContext([line('function hexDist('), line('const GB_VAL='), line('const mpCutBillText=')].join('\n'), ctx);
  vm.runInContext(src.slice(src.indexOf('const ringMemo='), src.indexOf('function cityList(')) + '\n' + src.match(/function isCoastal\(c\)\{[^\n]+/)[0] + '\n' + src.slice(src.indexOf('const CP_BLD='), src.indexOf('let cpM={')), ctx);
  vm.runInContext(src.match(/^const RES_POL = .*;/m)[0], ctx);
  vm.runInContext(src.slice(src.indexOf('const MP_CITY_GROW='), src.indexOf('function mpDraft(')), ctx);
  vm.runInContext(cut('const MP_CUT={', '/* the charge, hung on the city aggregate'), ctx);
  vm.runInContext(cut('const MP_NET={', '/* the cut-off hex panel: plan the crossing (12) */'), ctx);
  vm.runInContext(line('function cnlIrrK('), ctx);
  vm.runInContext(PART, ctx);
  const run = code => vm.runInContext(code, ctx);
  return { MAP, n, T, CS, all, ctx, run, get: run, city: c => all.find(ct => ct.c === c) };
}
function route(k, path, id, done = true, more = {}) {
  const mins = { road: 15, rail: 30, sea: 20, bridge: 180, tunnel: 360, canal: 60 }[k], t = done ? NOW - 3 * DAY : NOW - 1000;
  return { id, k, a: path[0], b: path.at(-1), path, t, d: t + (path.length - 1) * mins * 60000 * (more.pw ? 0.75 : 1), reg: 'meridian', ...more };
}
const ROW4 = (c0, c1 = 7) => { const p = []; for (let c = c0; c <= c1; c++) p.push(at(4, c)); return p; };
const agg = () => [{ add: {}, up: {} }];

test('five buildings, one per nation each, unlocked at 20, 25, 35, 50 and 75 million, and the server knows their hours', () => {
  const w = world(), B = w.get('BUILDINGS'), keys = ['highways', 'bridgewk', 'hydro', 'lockwk', 'tunnelwk'];
  assert.deepEqual(J0(w.get('IFX').keys), keys);
  for (const k of keys) {
    assert.equal(B[k].one, 1, k + ' is one per nation');
    assert.equal(B[k].c, 'prod');
    assert.match(B[k].d, /One per nation\.$/, k);
    assert.ok(B[k].q && B[k].cost && B[k].h > 0, k);
    assert.ok(w.get('DC_GLYPH')[B[k].icon], k + ' has its skyline glyph');
    assert.ok(w.get('BLD_ICO')[k], k + ' has its icon');
  }
  assert.deepEqual(keys.filter(k => B[k].ugx), ['bridgewk', 'hydro', 'tunnelwk'], 'the three reach buildings take upgrades of their own');
  assert.equal(B.hydro.need, 'coast', 'the Hydrographic Office stands only on the coast');
  assert.equal(w.get('DC_GEO').chart, 'coast');
  assert.deepEqual(J0(w.get('MILESTONES').map(m => [m.p, m.b])), [[20, ['highways']], [25, ['bridgewk']], [35, ['hydro']], [50, ['lockwk']], [75, ['tunnelwk']]]);
  /* the game's own table, as the server copies it */
  const G = gameBuildings(src);
  for (const k of keys) { assert.equal(G[k].h, B[k].h, k); assert.equal(BQ_B[k], B[k].h, k + ': the server has its hours'); }
});

test('the reach: bridges 4, 5 from blue, 6 at gold; sea tunnels 7 to 10; shipping 12 to 17; canals 20', () => {
  const w = world(), R = w.get('ifxReachAt'), reach = w.get('mpReach'), n = w.n;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(u => 3 + R('bridge', u)), [4, 4, 4, 5, 5, 6]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(u => 6 + R('tunnel', u)), [7, 7, 8, 8, 9, 10]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(u => 10 + R('sea', u)), [12, 13, 14, 15, 16, 17]);
  assert.equal(R('canal', 0), 5);
  /* none built: the old reach */
  assert.deepEqual(['bridge', 'tunnel', 'sea', 'canal'].map(k => reach(n, k)), [3, 6, 10, 15]);
  /* a.ifx[k] is the best one's upgrade blocks + 1 */
  n._agg = { ifx: { bridgewk: 4, tunnelwk: 1, hydro: 6, lockwk: 1 } };
  assert.deepEqual(['bridge', 'tunnel', 'sea', 'canal'].map(k => reach(n, k)), [5, 7, 17, 20]);
  /* never past MP_RX_MAX, and a computer nation keeps the old reach */
  assert.deepEqual(J0(w.get('MP_RX_MAX')), { bridge: 6, tunnel: 10, sea: 17, canal: 20 });
  assert.deepEqual(['bridge', 'tunnel', 'sea', 'canal'].map(k => reach({ npc: true, _agg: n._agg }, k)), [3, 6, 10, 15]);
});

test('the best one held counts: nbCity keeps its upgrade blocks + 1, whichever city comes first', () => {
  const w = world(), a = {};
  const ct = (ug, done = ['bridgewk']) => ({ done, ug: { bridgewk: ug } });
  w.get('nbCity')(a, ct(3));w.get('nbCity')(a, ct(1));w.get('nbCity')(a, ct(0, []));
  assert.deepEqual(J0(a.ifx), { bridgewk: 4 });
  w.get('nbCity')(a, ct(5));assert.equal(a.ifx.bridgewk, 6);
});

test('a bridge four hexes long needs the Hall, carries the reach it was planned with, and every viewer keeps it', () => {
  const w = world(), P = () => w.get('mpRoutePreview')(w.T, 'bridge', PORT, ISLE_CITY), shape = w.get('mpRouteShape');
  assert.equal(P().why, 'A bridge can reach at most 3 hexes away.');
  w.n._agg = { ifx: { bridgewk: 1 } };
  const p = P();
  assert.equal(p.why, undefined);
  assert.equal(p.path.length, 5);assert.equal(p.rx, 4, 'past the base reach: rx');
  assert.deepEqual(J0(w.get('mpRecX')(p)), { rx: 4 });
  const r = route('bridge', p.path, 'b1');
  assert.equal(shape(r), null, 'without rx the cleaner drops it');
  assert.equal(shape({ ...r, rx: 4 }).rx, 4, 'with rx it is kept');
  assert.equal(shape({ ...r, rx: 3 }), null, 'rx must be past the base');
  assert.equal(shape({ ...r, rx: 7 }), null, 'and no more than MP_RX_MAX');
  /* the Hall lost: the bridge still stands, and works */
  w.n._agg = null;
  const kept = shape({ ...r, rx: 4 });
  assert.equal(w.get('mpRouteStatus')(kept, w.T, 0, w.CS.byCell, NOW), 'Active');
  /* a short bridge carries no rx */
  w.n._agg = { ifx: { bridgewk: 1 } };
  assert.equal(w.get('mpRoutePreview')(w.T, 'bridge', at(4, 5), at(4, 7)).rx, undefined);
});

test('the Public Works Act: routes go up a quarter faster, bridges and sea tunnels cost a tenth less, and pw keeps them whole', () => {
  const w = world(), shape = w.get('mpRouteShape');
  w.n._agg = { ifx: { bridgewk: 1 } };
  const before = w.get('mpRoutePreview')(w.T, 'bridge', PORT, ISLE_CITY);
  w.n.policies.publicWorks = true;
  const p = w.get('mpRoutePreview')(w.T, 'bridge', PORT, ISLE_CITY);
  assert.equal(p.ms, before.ms * 0.75);
  assert.deepEqual(J0(p.cost), { iron: Math.ceil(18 * 4 * 0.9), timber: Math.ceil(14 * 4 * 0.9), goods: Math.ceil(10 * 4 * 0.9) });
  assert.equal(p.pw, 1);assert.deepEqual(J0(w.get('mpRecX')(p)), { rx: 4, pw: 1 });
  /* a road: faster, not cheaper */
  w.city(PORT).done = [];
  const road0 = (w.n.policies.publicWorks = false, w.get('mpRoutePreview')(w.T, 'road', CAP, PORT));
  w.n.policies.publicWorks = true;
  const road = w.get('mpRoutePreview')(w.T, 'road', CAP, PORT);
  assert.deepEqual(J0(road.cost), J0(road0.cost));assert.equal(road.ms, road0.ms * 0.75);
  /* the cleaner keeps a quicker route only with pw */
  const r = route('road', ROW4(3), 'r1', true, { pw: 1 });
  assert.equal(shape(r).pw, 1);
  const { pw, ...plain } = r;
  assert.equal(shape(plain), null, 'built in three quarters of the time without pw: dropped');
  assert.equal(w.get('MP_PW_FAST'), 0.25);assert.equal(w.get('MP_PW_CHEAP'), 0.1);
  assert.deepEqual(J0(w.get('POLICIES').publicWorks.slice(0, 1)), ['Public Works Act']);
});

test('city bonuses: a quarter of the second-best kind, Railway Stations, harbours, the gold buildings; computer nations as before', () => {
  const w = world(), bonus = () => { const A = agg(); w.get('mpNetworkBonuses')(w.T, w.all, A, NOW); return A[0]; };
  w.n._agg = { ifx: { bridgewk: 1 } };
  const bridge = route('bridge', w.get('mpRoutePreview')(w.T, 'bridge', PORT, ISLE_CITY).path, 'b1', true, { rx: 4 });
  w.n.infra = [route('road', ROW4(3), 'r1'), bridge];
  bonus();
  assert.equal(w.city(PORT).transportBonus, 0.09, 'Portmore: bridge 8% + a quarter of the road’s 4%');
  assert.deepEqual(J0(w.city(PORT).tbK), { road: 0.04, bridge: 0.08 });
  assert.equal(w.city(CAP).transportBonus, 0.04);assert.equal(w.city(ISLE_CITY).transportBonus, 0.08);
  /* the Hall at gold: every bridge adds 10% */
  const A = agg();A[0].ifx = { bridgewk: 6 };w.get('mpNetworkBonuses')(w.T, w.all, A, NOW);
  assert.equal(w.city(ISLE_CITY).transportBonus, 0.1);assert.equal(w.city(PORT).transportBonus, 0.11);
  /* railways: a city with its own Railway Station gains 13%; track between two stations takes half the iron */
  w.city(CAP).done = ['rail'];
  w.n.infra = [route('rail', ROW4(3), 'l1')];
  let a = bonus();
  assert.equal(w.city(CAP).transportBonus, 0.13);assert.equal(w.city(PORT).transportBonus, 0.1);
  assert.equal(a.railHx, 5);assert.equal(a.railHalf, 0);assert.equal(Math.round(a.railUp * 1e6) / 1e6, 0.5);
  w.city(PORT).done = ['rail'];a = bonus();
  assert.equal(w.city(PORT).transportBonus, 0.13);
  assert.equal(a.railHalf, 5);assert.equal(Math.round(a.railUp * 1e6) / 1e6, 0.25, 'station to station: half the iron');
  /* shipping: +2 points with a Harbour, +4 with a Grand Port */
  w.city(PORT).done = ['harbour'];w.city(PORT).tr = { harbour: { t: 1 } };
  w.n.infra = [route('sea', w.get('mpSeaReach')(PORT, 10).get(ISLE_CITY), 's1')];
  bonus();
  assert.equal(w.city(PORT).transportBonus, 0.08);assert.equal(w.city(ISLE_CITY).transportBonus, 0.06);
  w.city(PORT).tr = { harbour: { t: 2 } };bonus();
  assert.equal(w.city(PORT).transportBonus, 0.1);
  /* the wrappers leave computer nations alone */
  const npc = { npc: true };
  assert.equal(w.get('mpComboOf')({ road: 0.04, bridge: 0.08 }, npc), 0.08);
  assert.equal(w.get('mpCityBonus')('rail', { done: ['rail'] }, { ifx: {} }, npc), 0.1);
  assert.equal(w.get('mpTrackK')({ k: 'rail', a: CAP, b: PORT }, w.T, 0, w.CS.byCell, npc), 1);
});

test('the Highways Office: route hexes yield 15% instead of 10%; the Lock-keepers’ Lodge waters 30% instead of 25%', () => {
  const w = world();
  w.n.infra = [route('road', ROW4(3), 'r1')];
  const A = agg(), B = agg();B[0].ifx = { highways: 1 };
  w.get('mpNetworkBonuses')(w.T, w.all, A, NOW);w.get('mpNetworkBonuses')(w.T, w.all, B, NOW);
  /* three plain hexes between Ardent and Portmore, 1 food each */
  assert.equal(Math.round((B[0].add.food - A[0].add.food) * 1e6) / 1e6, 0.15);
  assert.equal(w.get('mpHexK')(B[0], w.T.list[0]), 0.15);assert.equal(w.get('mpHexK')(B[0], { npc: true }), 0.1);
  assert.equal(w.get('cnlIrrK')({ ifx: { lockwk: 1 } }, w.T.list[0]), 0.3);assert.equal(w.get('cnlIrrK')({}, w.T.list[0]), 0.25);
});

test('the route previews give each city its own gain', () => {
  const w = world();
  w.n.infra = [route('road', ROW4(3), 'r1')];
  w.n._agg = { ifx: { bridgewk: 1 } };
  const r = route('bridge', w.get('mpRoutePreview')(w.T, 'bridge', PORT, ISLE_CITY).path, 'plan', true, { rx: 4 });
  const g = w.get('mpRouteGains')(w.T, 0, w.CS, r, NOW);
  assert.deepEqual(J0(g.cities.map(q => [q.ct.nm, q.was, q.b])), [['Portmore', 0.04, 0.09], ['Wrenhaven', 0, 0.08]]);
  assert.equal(w.get('mpUpText')(g.cities, true), 'Portmore gains +9% and Wrenhaven +8% on their land');
  assert.equal(w.get('mpUpText')(g.cities.slice(1), true, true), 'Wrenhaven would gain +8% on its land');
});

test('the Transport panel says how far each kind reaches and why', () => {
  const w = world();
  w.run('S.mpKind="bridge"');
  let h = w.get('mpTransportHTML')(w.T);
  assert.match(h, /<h2 class="mp-h">Transport networks<\/h2><p class="hint ifx-reach">Bridges reach 3 hexes\. A Bridgewrights’ Hall \(from 25 million people\) stretches them to 6 with all its upgrades\.<\/p>/);
  w.n._agg = { ifx: { bridgewk: 4 } };w.city(PORT).done = ['bridgewk'];w.city(PORT).ug = { bridgewk: 3 };
  h = w.get('mpTransportHTML')(w.T);
  assert.match(h, /Bridges reach 5 hexes: 3, and 2 more from the Bridgewrights’ Hall in Portmore\./);
  w.run('S.mpKind="road"');
  assert.doesNotMatch(w.get('mpTransportHTML')(w.T), /ifx-reach/, 'roads have no reach to tell');
  /* the dashed ring around the chosen origin is a map layer over the main map */
  const L = w.get('MAP_LAYERS').at(-1);assert.equal(L.stage, 'over');assert.deepEqual(J0(L.kinds), ['main']);
});

test('a Ministry of Works notice when a reach building is finished or upgraded, and what it brings within reach', () => {
  const w = world(), src0 = w.get('NOTIF_SOURCES').at(-1);
  w.n.cities = [{ id: 'cP', nm: 'Portmore', c: PORT, b: [{ k: 'bridgewk', d: NOW - DAY }] }];
  w.n.wd = [{ w: 'up', c: 'cP', k: 'bridgewk', l: 3, t: NOW - 1000 }, { w: 'up', c: 'cP', k: 'bridgewk', l: 2, t: NOW - 2000 }];
  const N = src0(w.n, NOW);
  assert.deepEqual(J0(N.map(x => [x.k, x.kl, x.go, x.txt])), [
    ['ifx', 'Ministry of Works', 'map', 'Bridges reach 4 hexes now, not 3: the Bridgewrights’ Hall in Portmore is finished.'],
    ['ifx', 'Ministry of Works', 'map', 'Bridges reach 5 hexes now, not 4: the Bridgewrights’ Hall in Portmore has its blue upgrade.']], 'the green upgrade adds nothing to a bridge, so no notice');
  assert.equal(src0(w.n, NOW + 15 * DAY).length, 0, 'gone after two weeks');
  assert.equal(src0({ ...w.n }, NOW).length, 0, 'only for the nation on the page');
  assert.ok(w.get('NTF_GROUPS')[0][2].includes('ifx'), 'switched with the finished buildings');
  /* what a longer reach brings within reach: the island lies under three hexes of water, so a sea tunnel that reached two
     could not join it, one that reaches seven can */
  w.n._agg = { ifx: { tunnelwk: 1 } };
  assert.deepEqual(J0(w.get('ifxNewlyNear')('tunnel', 2)), ['Isle ' + ISLE[0]]);
  assert.deepEqual(J0(w.get('ifxNewlyNear')('tunnel', 6)), [], 'within reach before');
});

test('the Public Works Act edict comes last, so no older edict moves, and asks for three finished routes', () => {
  const w = world(), I = w.get('ISSUES'), is = w.get('ISSUE_BY_ID')['ifx-public-works'];
  assert.equal(is.no, I.indexOf(is) + 1);assert.equal(w.get('ISSUE_BY_ID')['ifx-public-works'], is);
  assert.ok(w.get('ISSUES_RANDOM').includes(is));assert.equal(is.nr, true);
  assert.deepEqual(J0(is.o[0].e.p), { publicWorks: true });
  for (const o of is.o) assert.match(o.t, /\{(WRK|FIN|INT)\}/, 'a minister’s placeholder, not a surname');
  const rs = k => Array.from({ length: k }, (_, i) => ({ id: 'r' + i, d: NOW - DAY }));
  assert.equal(is.req({ pop: 20, policies: {}, infra: rs(3) }), true);
  assert.equal(is.req({ pop: 20, policies: {}, infra: rs(2) }), false);
  assert.equal(is.req({ pop: 10, policies: {}, infra: rs(3) }), false);
  assert.equal(is.req({ pop: 20, policies: { publicWorks: true }, infra: rs(3) }), false);
  const at = src.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is);');assert.ok(at > src.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is);'), 'after the system edicts');
  assert.equal(src.indexOf('ISSUES.push(', at + 40), src.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
});

test('a joint sea tunnel runs two hexes further when either nation holds a Tunnelling Works, and the server agrees', () => {
  const R = src.match(/const JV_RULES=\{[\s\S]{0,800}?[{,]bore:(\d+),/);assert.ok(R);assert.equal(+R[1], J.JV_BORE);assert.equal(J.JV_BORE, 2);
  const path = n => Array.from({ length: n }, (_, i) => i);
  assert.equal(J.jvRoute('tunnel', 0, 12, path(13)), null, 'eleven hexes of water: too long');
  assert.equal(J.jvRoute('tunnel', 0, 12, path(13), 2).length, 13);
  assert.equal(J.jvRoute('tunnel', 0, 13, path(14), 2).length, 14);
  assert.equal(J.jvRoute('tunnel', 0, 14, path(15), 9), null, 'never more than JV_BORE');
  assert.equal(J.jvRoute('road', 0, 16, path(17), 2).length, 17, 'roads as before');
  const rec = d => ({ cities: [{ b: [{ k: 'tunnelwk', d }] }] });
  assert.equal(J.jvBores(rec(NOW - 1), NOW), true);assert.equal(J.jvBores(rec(NOW + 1), NOW), false, 'still being built');
  assert.equal(J.jvBores({ cities: [{ b: [{ k: 'harbour', d: 1 }] }] }, NOW), false);assert.equal(J.jvBores(null, NOW), false);
  /* the server: the proposer's Works now, the partner's once its record is read */
  const V = readFileSync(new URL('../functions/ventures.js', import.meta.url), 'utf8');
  assert.match(V, /jvRoute\(k, c\.ca, c\.cb, c\.path, k === 'tunnel' && jvBores\(e\.n, now\) \? JV_BORE : 0\)/);
  assert.match(V, /if \(recs\[m\[1\]\] && jvBores\(recs\[m\[1\]\], now\)\) path = later;/);
  /* the game: both places a joint tunnel's reach is read */
  assert.equal((src.match(/R=jvTunnelReach\(T,i(,j)?\)/g) || []).length, 2);
});

test('every place that makes a route keeps its reach and Public Works mark', () => {
  assert.match(src, /reg:REG\.id,\.\.\.mpRecX\(p\)\}\)/, 'the Map (mpBuildRoute) and the city page (cxBuildRoad)');
  assert.equal((src.match(/\.\.\.mpRecX\(p\)/g) || []).length >= 3, true);
  assert.match(src, /\.\.\.mpRecX\(ap\.p\)\};/, 'the road on from a crossing');
  assert.match(src, /delete y\.pw;delete y\.rx;return Object\.assign\(y,mpRecX\(p\)\);/, 'a road relaid as a railway');
});

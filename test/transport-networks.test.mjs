// Transport networks, and joining land across the water (6 December 2026). A player asked whether a sea tunnel from
// an island colony's city to a plain hex of the mainland needs a road on to a city; the owner picked ideas 1-7, 9, 11
// and 12. Checked with the game's own code, cut from its source and run on a small map: a mainland strip with the
// capital at its west end and a road along it, an island three hexes of water off its east coast, and an islet one
// hex off its north coast.
// Run with: node --test test/transport-networks.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return src.slice(a, b); };
const line = start => { const a = src.indexOf(start); assert.ok(a > 0, `the game still has ${start}`); return src.slice(a, src.indexOf('\n', a)); };
const NOW = 1800000000000, DAY = 864e5, J = x => JSON.parse(JSON.stringify(x));

/* an odd-r map of deep water with land where land(r,c) says, as test/cut-off-land.test.mjs lays it out */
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

function world() {
  const MAP = makeMap(COLS, ROWS, (r, c) => LAND.has(at(r, c)));
  const n = { reg: 'meridian', capital: 'Ardent', policies: {}, cities: [], infra: [] };
  const T = { byId: { me: 0 }, list: [{ id: 'me', n, cap: CAP, npc: false }], owner: new Int16Array(MAP.N).fill(-1), isCap: new Uint8Array(MAP.N), occ: new Uint8Array(MAP.N) };
  for (const c of LAND) T.owner[c] = 0;
  const city = (c, nm, more = {}) => ({ c, id: 'c' + c, nm, active: true, hi: 0, npc: false, cap: c === CAP, done: [], prog: [], dist: [c], buildOutput: {}, ...more });
  const all = [city(CAP, 'Ardent'), city(PORT, 'Portmore'), city(ISLE_CITY, 'Wrenhaven')];
  const CS = { all, byCell: new Map(all.map(ct => [ct.c, ct])) };
  class FixedDate extends Date { static now() { return NOW; } }
  const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
  const ctx = vm.createContext({
    /* regMs: how long a span of the region's own time takes in real time, the span itself here (part 0, PR 9b) */
    MAP, RECL: { sig: 'one' }, S: { nation: n }, REG: { id: 'meridian' }, regMs: ms => ms, rsFxN: () => new Proxy({}, { get: () => 0 }), REG_BY_ID: { meridian: {} }, CITY_DISTRICT: 2, YEAR_MS: 2 * DAY, DAY, Date: FixedDate,
    CELL_RES: Object.fromEntries(RES.slice(0, 4).map(r => [r, new Float64Array(MAP.N).fill(1)])), NORM_HOOKS: [], RES, BUILDINGS: { farm: {}, harbour: {}, rail: {} },
    BIOME: new Uint8Array(MAP.N).fill(1), PAINT_COL: [], paintOf: () => 0, hash: () => 1, myId: () => 'me', pol: n => n.policies || {},
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)), cityList: n => n.cities || [], freeCell: () => false, cityState: () => CS,
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), esc: s => String(s), cap1: s => s[0].toUpperCase() + s.slice(1),
    terrName: c => 'hex ' + c, fmtAmt: v => v.toFixed(2), resName: r => r, mpCutPlaceName: p => 'Isle ' + p.cells[0], WeakMap, Map, Set,
  });
  vm.runInContext([line('function hexDist('), line('const GB_VAL='), line('const mpCutBillText=')].join('\n'), ctx);
  vm.runInContext(src.slice(src.indexOf('const ringMemo='), src.indexOf('function cityList(')) + '\n' + src.match(/function isCoastal\(c\)\{[^\n]+/)[0] + '\n' + src.slice(src.indexOf('const CP_BLD='), src.indexOf('let cpM={')), ctx);
  vm.runInContext(src.match(/^const RES_POL = .*;/m)[0], ctx);
  vm.runInContext(src.slice(src.indexOf('const MP_CITY_GROW='), src.indexOf('function mpDraft(')), ctx);
  vm.runInContext(cut('const MP_CUT={', '/* the charge, hung on the city aggregate'), ctx);
  vm.runInContext(cut('const MP_NET={', '/* the cut-off hex panel: plan the crossing (12) */'), ctx);
  const run = code => vm.runInContext(code, ctx);
  const get = name => run(name);
  return { MAP, n, T, CS, all, ctx, run, get };
}
/* a route the game's own mpRouteShape accepts: finished a day ago, or still being built */
function route(k, path, id, done = true) {
  const mins = { road: 15, rail: 30, sea: 20, bridge: 180, tunnel: 360 }[k], t = done ? NOW - 2 * DAY : NOW - 1000;
  return { id, k, a: path[0], b: path.at(-1), path, t, d: t + (path.length - 1) * mins * 60000, reg: 'meridian' };
}
const ROW4 = c0 => { const p = []; for (let c = c0; c <= 7; c++) p.push(at(4, c)); return p; };
const tunnelPath = (w, a, b) => w.get('mpTunnelPath')(w.T, 0, a, b);

test('routes that share a hex are one network, and a city on the capital\'s is linked to it', () => {
  const w = world(), road = route('road', ROW4(3), 'r1');
  w.n.infra = [road];
  let N = w.get('mpNets')(w.T, 0, NOW);
  assert.ok(N.linked(PORT), 'Portmore is on the road from the capital');
  assert.ok(!N.linked(ISLE_CITY), 'Wrenhaven is on no route');
  /* a sea tunnel from the island's city to a plain hex of the coast: a network of its own */
  const tun = route('tunnel', tunnelPath(w, ISLE_CITY, SHORE), 't1');
  assert.equal(tun.path.length - 2, 3, 'under three hexes of water');
  w.n.infra = [road, tun];
  N = w.get('mpNets')(w.T, 0, NOW);
  assert.ok(N.on(ISLE_CITY) && !N.linked(ISLE_CITY), 'the tunnel alone does not reach the capital\'s network');
  assert.notEqual(N.netOf(ISLE_CITY), N.capRoot);
  /* a road from the tunnel's mouth to the coast road joins the two */
  const ap = route('road', [SHORE, PORT], 'r2');
  w.n.infra = [road, tun, ap];
  N = w.get('mpNets')(w.T, 0, NOW);
  assert.ok(N.linked(ISLE_CITY), 'the approach road links Wrenhaven to Ardent');
  /* a road cut in the middle: the stretches joined to its ends are two networks */
  w.T.owner[at(4, 5)] = -1;
  N = w.get('mpNets')(w.T, 0, NOW);
  assert.ok(N.on(at(4, 4)) && N.on(PORT) && !N.linked(PORT), 'Portmore falls off the capital\'s network');
  assert.ok(N.linked(at(4, 4)), 'the stretch from the capital stays with it');
});

test('opt.add counts a planned route as built, opt.skip leaves one out, and a route still being built joins nothing', () => {
  const w = world(), road = route('road', ROW4(3), 'r1'), tun = route('tunnel', tunnelPath(w, ISLE_CITY, PORT), 't1');
  w.n.infra = [road];
  const nets = (o) => w.get('mpNets')(w.T, 0, NOW, o);
  assert.ok(nets({ add: [tun] }).linked(ISLE_CITY));
  w.n.infra = [road, tun];
  assert.ok(nets().linked(ISLE_CITY) && !nets({ skip: 't1' }).linked(ISLE_CITY));
  w.n.infra = [road, route('tunnel', tun.path, 't2', false)];
  assert.ok(!nets().on(ISLE_CITY), 'not finished yet');
});

test('a city linked to its capital gets a mood line of its own, the capital and the unlinked do not', () => {
  const w = world(), road = route('road', ROW4(3), 'r1');
  w.n.infra = [road];
  const L = c => w.get('mpLinkedLine')({ c, npc: false, tT: w.T }, NOW);
  assert.deepEqual(J(L(PORT)), [3, 'Linked to Ardent by its routes']);
  assert.equal(L(CAP), null, 'not the capital itself');
  assert.equal(L(ISLE_CITY), null, 'not a city on no route');
  assert.equal(w.get('MP_NET').mood, 3);
  assert.match(src, /add\(5,'On a road or other route'\)/, 'the old line keeps its +5 under a name that says what it measures');
  assert.ok(!src.includes("'A road to the rest of the nation'"));
});

test('a road may start at an end of a bridge or sea tunnel, and works from there', () => {
  const w = world(), tun = route('tunnel', tunnelPath(w, ISLE_CITY, SHORE), 't1'), ap = route('road', [SHORE, PORT], 'r2');
  const status = r => w.get('mpRouteStatus')(r, w.T, 0, w.CS.byCell, NOW), preview = (k, a, b, m) => w.get('mpRoutePreview')(w.T, k, a, b, m);
  w.n.infra = [tun, ap];
  assert.equal(status(ap), 'Active');
  assert.equal(preview('road', SHORE, at(3, 5)).why, undefined, 'a new road from the mouth is fine');
  assert.match(preview('rail', SHORE, at(3, 5)).why, /Choose one of your cities as the origin/, 'a railway still needs its station\'s city');
  w.n.infra = [ap];
  assert.equal(status(ap), 'Origin city lost', 'without the tunnel the plain hex is no origin');
  assert.match(preview('road', SHORE, at(3, 5)).why, /or an end of one of your bridges or sea tunnels/);
  assert.equal(preview('road', SHORE, at(3, 5), new Set([SHORE])).why, undefined, 'a mouth being planned with it counts');
});

test('the cut-off fill counts a planned crossing as open, or leaves a built one out', () => {
  const w = world(), tun = route('tunnel', tunnelPath(w, ISLE_CITY, SHORE), 't1'), land = w.get('mpCutLand')(w.T)[0];
  const places = o => w.get('mpCutPlaces')(w.T, 0, w.CS, land, null, o);
  assert.equal(places().filter(p => p.cells.includes(ISLE_CITY)).length, 1, 'the island is cut off');
  assert.equal(places({ add: [tun] }).filter(p => p.cells.includes(ISLE_CITY)).length, 0, 'a tunnel to a plain hex joins it');
  w.n.infra = [tun];
  assert.equal(places().filter(p => p.cells.includes(ISLE_CITY)).length, 0);
  assert.equal(places({ skip: 't1' }).filter(p => p.cells.includes(ISLE_CITY)).length, 1);
});

test('what a tunnel to a plain hex does: the island city gains, the cut-off cost ends, nothing is linked without a road', () => {
  const w = world(), road = route('road', ROW4(3), 'r1'), tun = route('tunnel', tunnelPath(w, ISLE_CITY, SHORE), 'plan');
  w.n.infra = [road];
  const g = w.get('mpRouteGains')(w.T, 0, w.CS, tun, NOW);
  assert.deepEqual(J(g.cities.map(q => [q.ct.nm, q.was])), [['Wrenhaven', 0]]);
  assert.deepEqual(J([...g.plain]), [SHORE], 'the mainland end is a plain hex');
  assert.equal(g.joined.length, 1, 'it joins the island');
  const isle = w.get('mpCutPlaces')(w.T, 0, w.CS, w.get('mpCutLand')(w.T)[0], null).find(p => p.cells.includes(ISLE_CITY));
  for (const r of ['food', 'goods', 'oil']) assert.ok(Math.abs(g.save[r] - isle.bill[r]) < 1e-9, `saves the island's whole ${r} bill`);
  assert.equal(g.links.length, 0, 'the shore is off the capital\'s network');
  assert.match(w.get('mpGainsHTML')(g, tun), /no city here, and none is needed/);
  assert.match(w.get('mpGainsHTML')(g, tun), /Joins Isle \d+ to the land of Ardent/);
  /* straight to Portmore, on the road from the capital: both cities gain, and Wrenhaven is linked */
  const tp = route('tunnel', tunnelPath(w, ISLE_CITY, PORT), 'plan2'), g2 = w.get('mpRouteGains')(w.T, 0, w.CS, tp, NOW);
  assert.deepEqual(J(g2.cities.map(q => [q.ct.nm, q.was])), [['Wrenhaven', 0], ['Portmore', 0.04]]);
  assert.deepEqual(J(g2.links.map(c => c.nm)), ['Wrenhaven']);
  assert.match(w.get('mpGainsHTML')(g2, tp), /Portmore<\/b> gains \+12% on its land \(it has \+4% now\)/);
});

test('a crossing with no city at either end says so (2)', () => {
  const w = world(), path = tunnelPath(w, at(4, 12), SHORE), tun = route('tunnel', path, 'plan');
  const html = w.get('mpGainsHTML')(w.get('mpRouteGains')(w.T, 0, w.CS, tun, NOW), tun);
  assert.match(html, /No city sits on either end, so no city gains the \+12%\. It still joins Isle \d+ to the land of Ardent\./);
});

test('the approach road runs from the mouth to the nearest hex of the capital\'s network, and only when it links a city', () => {
  const w = world(), road = route('road', ROW4(3), 'r1'), tun = route('tunnel', tunnelPath(w, ISLE_CITY, SHORE), 'plan');
  w.n.infra = [road];
  const ap = w.get('mpApproach')(w.T, 0, w.CS, tun, NOW);
  assert.ok(ap, 'offered');
  assert.equal(ap.e, SHORE); assert.equal(ap.to, PORT, 'one hex on to Portmore, on the coast road');
  assert.deepEqual(J(ap.links.map(c => c.nm)), ['Wrenhaven']);
  assert.equal(w.get('mpApproach')(w.T, 0, w.CS, route('tunnel', tunnelPath(w, ISLE_CITY, PORT), 'p2'), NOW), null, 'not needed when the tunnel ends on the network');
  /* with no road at the capital, the approach goes to the capital itself */
  w.n.infra = [];
  const ap2 = w.get('mpApproach')(w.T, 0, w.CS, tun, NOW);
  assert.equal(ap2.to, CAP);
});

test('the crossing finder: the fewest hexes of water, from the city, to the network; a bridge where one is cheaper', () => {
  const w = world(), road = route('road', ROW4(3), 'r1');
  w.n.infra = [road];
  const X = w.get('mpCrossing')(w.T, 0, w.CS, [ISLE_CITY], NOW);
  assert.equal(X.k, 'tunnel'); assert.equal(X.water, 3); assert.equal(X.a, ISLE_CITY);
  assert.equal(X.b, PORT, 'it ends on Portmore, a city on the capital\'s network, rather than a plain hex as near');
  const Y = w.get('mpCrossing')(w.T, 0, w.CS, ISLET, NOW);
  assert.equal(Y.k, 'bridge', 'one hex of water: a bridge is far cheaper than a tunnel');
  const F = w.get('mpCrossFigures')(w.T, 0, w.CS, X, NOW);
  assert.ok(F.g.save && F.g.save.food > 0 && F.gain > 0 && Number.isFinite(F.days) && F.days > 0, JSON.stringify({ save: F.g.save, gain: F.gain, days: F.days }));
  const V = w.get('mpVal');
  assert.equal(F.days, Math.ceil(V(X.p.cost) / (V(F.g.save) + F.gain)), 'cost over what it brings a day, at the Bureau\'s rates');
});

test('a route being built says what it will do, and its notice says what it did (3)', () => {
  const w = world(), road = route('road', ROW4(3), 'r1'), path = tunnelPath(w, ISLE_CITY, PORT);
  w.n.infra = [road, route('tunnel', path, 't1', false)];
  const soon = w.get('mpSoonText')(w.T, 0, w.CS, w.n.infra[1], NOW);
  assert.match(soon, /^When open: joins Isle \d+ to the land of Ardent \(saves [^)]+ a day\) · Wrenhaven \+12% · Portmore \+12% · links Wrenhaven to Ardent$/, soon);
  w.n.infra = [road, route('tunnel', path, 't1')];
  const note = w.get('mpOpenNote')(w.T, w.CS, w.n.infra[1], NOW);
  assert.match(note, /Isle \d+ is joined to the land of Ardent, so its cut-off cost has ended\./, note);
  assert.match(note, /Wrenhaven and Portmore gain \+12% on their land\./);
  assert.match(note, /Wrenhaven is now linked to Ardent\./);
});

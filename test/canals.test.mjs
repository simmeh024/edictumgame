// Canals (7 December 2026). The owner asked: "allow nations from 30m people to dig canals, max 15 hexes, add 55m a 2nd
// canal, and at 100m a 3rd canal, if a canal stops at a border the other nation gets an edict and can also continue the
// canal if he meets all the requirements". Checked with the game's own code, cut from its source and run on a small map:
// a strip of land with sea to the north, south and east; this nation ('me') holds its western half and a neighbour
// ('nb') its eastern half. The neighbour's canal runs from its east coast west along the middle row and stops at the
// border.
// Run with: node --test test/canals.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return src.slice(a, b); };
const line = start => { const a = src.indexOf(start); assert.ok(a > 0, `the game still has ${start}`); return src.slice(a, src.indexOf('\n', a)); };
const NOW = 1800000000000, DAY = 864e5, J = x => JSON.parse(JSON.stringify(x));

/* an odd-r map of deep water with land where land(r,c) says, as test/transport-networks.test.mjs lays it out */
function makeMap(COLS, ROWS, land) {
  const N = COLS * ROWS, T = new Uint8Array(N), nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c; T[i] = land(r, c) ? 3 : 0; cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const odd = r & 1, ds = odd ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = rr * COLS + cc; });
  }
  return { N, T, nbr, cx, cy, COLS, ROWS, W: COLS, comp: new Int32Array(N) };
}
const COLS = 26, ROWS = 7, at = (r, c) => r * COLS + c;
/* land: rows 1-5, columns 0-23; this nation holds columns 0-10, the neighbour 11-23 */
const isLand = (r, c) => r >= 1 && r <= 5 && c <= 23;
const MINE = c => c <= 10;
const CAP = at(3, 1), TOWN = at(3, 7), NB_CAP = at(3, 20);
/* the neighbour's canal: from its east coast, (3,23), west along row 3 to (3,11), beside this nation's (3,10) */
const ROW3 = (c0, c1) => { const p = [], s = c0 <= c1 ? 1 : -1; for (let c = c0; c !== c1 + s; c += s) p.push(at(3, c)); return p; };

function world({ pop = 40, nbPop = 40 } = {}) {
  const MAP = makeMap(COLS, ROWS, isLand);
  const n = { name: 'Ardent', seed: 's-me', reg: 'meridian', capital: 'Ardent', pop, policies: {}, cities: [], infra: [], inbox: [], answered: [] };
  const nb = { name: 'Bramble', seed: 's-nb', reg: 'meridian', capital: 'Bramble', pop: nbPop, policies: {}, cities: [], infra: [], inbox: [] };
  const T = { byId: { me: 0, nb: 1 }, list: [{ id: 'me', n, cap: CAP, npc: false }, { id: 'nb', n: nb, cap: NB_CAP, npc: false }], owner: new Int16Array(MAP.N).fill(-1), isCap: new Uint8Array(MAP.N), occ: new Uint8Array(MAP.N) };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isLand(r, c)) T.owner[at(r, c)] = MINE(c) ? 0 : 1;
  const city = (c, nm, hi, more = {}) => ({ c, id: 'c' + c, nm, active: true, hi, npc: false, cap: c === CAP || c === NB_CAP, done: [], prog: [], dist: [c], buildOutput: {}, ...more });
  const all = [city(CAP, 'Ardent', 0), city(TOWN, 'Millbrook', 0), city(NB_CAP, 'Bramble', 1)];
  const CS = { all, byCell: new Map(all.map(ct => [ct.c, ct])) };
  class FixedDate extends Date { static now() { return NOW; } }
  const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
  const S = { nation: n, mpKind: 'canal' };
  const ctx = vm.createContext({
    MAP, RECL: { sig: 'one' }, S, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} }, CITY_DISTRICT: 2, YEAR_MS: 2 * DAY, DAY, Date: FixedDate,
    CELL_RES: Object.fromEntries(RES.slice(0, 4).map(r => [r, new Float64Array(MAP.N).fill(1)])), NORM_HOOKS: [], RES, BUILDINGS: { farm: {}, harbour: {}, rail: {} },
    BIOME: new Uint8Array(MAP.N).fill(1), PAINT_COL: [], paintOf: () => 0, hash: () => 1, myId: () => 'me', pol: n => n.policies || {},
    clamp: (x, a, b) => Math.max(a, Math.min(b, x)), cityList: n => n.cities || [], freeCell: () => false, cityState: () => CS, territory: () => T,
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), esc: s => String(s), cap1: s => s[0].toUpperCase() + s.slice(1),
    terrName: c => 'hex ' + c, fmtAmt: v => v.toFixed(2), fmtPop: p => p + ' million', resName: r => r, costText: c => JSON.stringify(c), WeakMap, Map, Set,
    popNow: n => n.pop, stockNow: n => n.stock || {}, lacking: () => [], mpNetFull: () => false,
    /* what the canal section wraps or calls, as the page has it */
    OBS: '', deskN: l => (l || []).length, edictCapAt: () => 5, clone: x => JSON.parse(JSON.stringify(x)), awayOn: () => false, ISSUE_BY_ID: {}, WD_AGE: 14 * DAY,
    syncInbox: n => n, geoAfter: () => [], dismiss: () => 'vetoed', cvDismissHint: () => 'plain', edictRecap: () => '', resultView: () => '', bldEffectsX: () => [],
    cb3Water: () => false, CB3_WATER: 3, NEED_TXT: {}, mpTransportHTML: () => '<label class="lbl" for="mp-net-from">', mpPlanGainsHTML: () => '', NOTIF_SOURCES: [], HELP_EXT: [],
    document: { addEventListener() {} }, window: {}, commit: x => { S.nation = x; }, render() {}, go() {}, redrawMaps() {}, bldAggOf: () => null, console,
  });
  vm.runInContext([line('function hexDist('), line('const GB_VAL=')].join('\n'), ctx);
  vm.runInContext(src.slice(src.indexOf('const ringMemo='), src.indexOf('function cityList(')) + '\n' + src.match(/function isCoastal\(c\)\{[^\n]+/)[0] + '\n' + src.slice(src.indexOf('const CP_BLD='), src.indexOf('let cpM={')), ctx);
  vm.runInContext(src.match(/^const RES_POL = .*;/m)[0], ctx);
  vm.runInContext(src.slice(src.indexOf('const MP_CITY_GROW='), src.indexOf('function mpDraft(')), ctx);
  vm.runInContext(cut('const CNL_ID=', '/* ───────── Gerald, the cloud'), ctx);
  vm.runInContext('ISSUE_BY_ID[CNL_ID]=CNL_ISSUES[0];', ctx);
  const run = code => vm.runInContext(code, ctx);
  return { MAP, n, nb, T, CS, all, ctx, S, run, get: run };
}
/* a route the game's own mpRouteShape accepts: finished a day ago, or still being dug */
function route(k, path, id, done = true) {
  const mins = { road: 15, rail: 30, canal: 120 }[k], t = done ? NOW - 2 * DAY : NOW - 1000;
  return { id, k, a: path[0], b: path.at(-1), path, t, d: t + (path.length - 1) * mins * 60000, reg: 'meridian' };
}
const NB_CANAL = () => route('canal', ROW3(23, 11), 'nb-c1');

test('how many canals a nation may keep goes by its people: one from 30 million, two from 55, three from 100', () => {
  const w = world(), cap = w.get('cnlCap');
  assert.deepEqual([0, 29.9, 30, 54.9, 55, 99.9, 100, 900].map(cap), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(w.get('MP_CNL').len, 15, 'a canal is 15 hexes at most');
  assert.equal(w.get('MP_TYPES').canal.n, 'Canal');
  w.n.pop = 20;
  assert.match(w.get('cnlRoomWhy')(w.n), /Canals open at 30 million people\. Ardent has 20 million\./);
  w.n.pop = 40; w.n.infra = [route('canal', ROW3(10, 4), 'me-c1')];
  assert.match(w.get('cnlRoomWhy')(w.n), /may keep one canal, and has it\. A second opens at 55 million people\./);
  w.n.pop = 60;
  assert.equal(w.get('cnlRoomWhy')(w.n), '', 'at 55 million a second may be dug');
  w.n.infra.push(route('canal', ROW3(4, 1), 'me-c2'));
  assert.match(w.get('cnlRoomWhy')(w.n), /may keep 2 canals, and has them\. A third opens at 100 million people\./);
  w.n.pop = 100;
  assert.equal(w.get('cnlRoomWhy')(w.n), '');
  w.n.infra.push(route('canal', [at(1, 1), at(1, 2)], 'me-c3'));
  assert.match(w.get('cnlRoomWhy')(w.n), /may keep 3 canals, and has them\. Remove one/);
  /* one dug when the nation was bigger stays: a shrunken nation keeps its canals, and may dig none */
  w.n.pop = 40;
  assert.match(w.get('cnlRoomWhy')(w.n), /may keep one canal/);
  assert.ok(w.get('mpRouteShape')(w.n.infra[2]), 'its canals are still good routes');
});

test('a canal starts from water, from an end of one of the nation\'s canals, or from the border by an agreed canal', () => {
  const w = world(), why = c => w.get('cnlOriginWhy')(w.T, 0, w.n, c);
  assert.equal(why(at(1, 5)), '', 'a hex on the north coast');
  assert.match(why(at(3, 5)), /A canal starts from water/, 'a hex in the middle of the land');
  assert.match(why(at(3, 15)), /on land you hold/, 'a hex of the neighbour\'s');
  /* on a river */
  w.ctx.riverOf = c => c === at(3, 5) ? { name: 'Aldwen' } : null;
  assert.equal(why(at(3, 5)), '', 'a hex on a river');
  delete w.ctx.riverOf;
  /* the end of one of its own canals (being dug, too) */
  w.n.infra = [route('canal', [at(1, 4), at(2, 4), at(3, 4)], 'me-c1', false)];
  assert.equal(why(at(3, 4)), '', 'the inland end of its own canal');
  /* the border beside the neighbour's canal: only once it has agreed to dig on */
  w.nb.infra = [NB_CANAL()];
  assert.match(why(at(3, 10)), /A canal starts from water/, 'not before it has agreed');
  w.n.cnl = { s: [], ok: [{ nb: 'nb', id: 'nb-c1', e: at(3, 11), reg: 'meridian' }] };
  assert.equal(why(at(3, 10)), '', 'after it has agreed');
  const Jn = w.get('cnlJoins')(w.T, 0, w.n, NOW);
  assert.deepEqual(J([...Jn.keys()]), [at(3, 10)]);
  assert.equal(Jn.get(at(3, 10)).nbn, 'Bramble');
  assert.match(w.get('cnlOriginLabel')(w.T, 0, w.n, at(3, 10)), /the border, by Bramble’s canal/);
  /* the origins list: the join and the canal's end first, then the hexes by the water */
  const O = w.get('cnlOrigins')(w.T, 0, w.n);
  assert.equal(O[0], at(3, 10), 'the join first');
  assert.deepEqual(J(O.slice(1, 3)).sort((x, y) => x - y), [at(1, 4), at(3, 4)], 'then both ends of its canal');
  assert.ok(O.includes(at(1, 5)) && !O.includes(at(3, 5)) && !O.some(c => w.T.owner[c] !== 0));
  /* a canal still being dug lets no one dig on, and nor does one the neighbour has lost a hex of */
  w.nb.infra = [route('canal', ROW3(23, 11), 'nb-c1', false)];
  assert.equal(w.get('cnlJoins')(w.T, 0, w.n, NOW).size, 0, 'still being dug');
  w.nb.infra = [NB_CANAL()];
  w.T.owner[at(3, 11)] = 0;
  assert.equal(w.get('cnlJoins')(w.T, 0, w.n, NOW).size, 0, 'its end is no longer the neighbour\'s');
});

test('a canal runs through the nation\'s own land, 15 hexes at most, and the preview says why not', () => {
  const w = world({ pop: 40 }), P = (a, b) => w.get('mpRoutePreview')(w.T, 'canal', a, b);
  /* from the north coast at (1,0) to (1,10): 11 hexes */
  let p = P(at(1, 0), at(1, 10));
  assert.ok(!p.why, p.why);
  assert.equal(p.path.length, 11);
  assert.deepEqual(J(p.cost), { goods: 150, timber: 120, iron: 60, food: 400 }, 'per step: 15 goods, 12 timber, 6 iron and 40 food');
  assert.equal(p.ms, 10 * 120 * 60000, 'two hours a step');
  /* 15 hexes is the most: widen this nation's land to column 14 and try 15 and 16 */
  for (let c = 11; c <= 15; c++) w.T.owner[at(1, c)] = 0;
  assert.equal(P(at(1, 0), at(1, 14)).path.length, 15, 'fifteen hexes');
  assert.match(P(at(1, 0), at(1, 15)).why, /No canal joins these hexes: it runs through your own land, 15 hexes at most/);
  assert.match(P(at(3, 5), at(3, 8)).why, /A canal starts from water/);
  assert.match(P(at(1, 0), at(3, 15)).why, /destination on land you hold/);
  w.n.pop = 25;
  assert.match(P(at(1, 0), at(1, 10)).why, /Canals open at 30 million/);
  /* the record: mpRouteShape keeps 15 hexes and refuses 16 */
  const shape = w.get('mpRouteShape'), long = [];
  for (let c = 0; c <= 15; c++) long.push(at(1, c));
  assert.ok(shape(route('canal', long.slice(0, 15), 'ok')));
  assert.equal(shape(route('canal', long, 'long')), null);
  /* no city at either end, and still Active; cut in the middle, Partly cut */
  const r = route('canal', ROW3(10, 4), 'me-c1'), byCell = w.CS.byCell, st = () => w.get('mpRouteStatus')(r, w.T, 0, byCell, NOW);
  assert.equal(st(), 'Active');
  w.T.owner[at(3, 8)] = -1;
  assert.equal(st(), 'Partly cut');
});

test('a city on a canal gains its bonus, and the land along it is watered', () => {
  const w = world();
  w.n.infra = [route('canal', ROW3(10, 4), 'me-c1')];
  /* Millbrook at (3,7) works its own hex and the ring round it */
  const town = w.all.find(c => c.c === TOWN);
  town.dist = [TOWN, at(3, 6), at(3, 8), at(2, 7), at(2, 8), at(4, 7), at(4, 8), at(1, 1)];
  const agg = [{ add: { food: 0 }, up: {} }, { add: { food: 0 }, up: {} }];
  w.get('mpNetworkBonuses')(w.T, w.all, agg, NOW);
  assert.equal(town.transportBonus, 0.08, 'the city on it gains 8%');
  /* watered: the 7 canal hexes and the land beside them; Millbrook works 7 of those (not (1,1)), food 1 each, +25% */
  assert.equal(agg[0].cnlIrr, 7 * 0.25);
  assert.ok(agg[0].cnlHx >= 7 + 6, 'the canal and the land beside it');
  assert.equal(agg[1].cnlIrr, undefined, 'the neighbour has no canal');
  /* a canal still being dug waters nothing */
  w.n.infra = [route('canal', ROW3(10, 4), 'me-c1', false)];
  const agg2 = [{ add: { food: 0 }, up: {} }, { add: { food: 0 }, up: {} }];
  w.get('mpNetworkBonuses')(w.T, w.all, agg2, NOW);
  assert.equal(agg2[0].cnlIrr, undefined);
});

test('a neighbour\'s canal that stops at the border brings this nation the edict, once, when the desk has room', () => {
  const w = world();
  w.nb.infra = [NB_CANAL()];
  const B = w.get('cnlBorder')(w.T, 0, w.n, NOW);
  assert.equal(B.length, 1);
  assert.deepEqual(J([B[0].nb, B[0].e, B[0].by]), ['nb', at(3, 11), [at(3, 10)]]);
  const due = w.get('cnlDue')(w.n, NOW);
  assert.deepEqual(J(due), { id: 'cnl-border', at: NOW - 2 * DAY + 12 * 120 * 60000, nb: 'nb', nbn: 'Bramble', cnl: { id: 'nb-c1', e: at(3, 11), reg: 'meridian' } });
  /* the desk wrapper puts it on the desk */
  const v = w.get('syncInbox')(w.n, NOW);
  assert.equal(v.inbox.length, 1);
  assert.notEqual(v, w.n, 'a copy');
  /* one at a time, and not on a full desk */
  w.n.inbox = [due];
  assert.equal(w.get('cnlDue')(w.n, NOW), null, 'already on the desk');
  w.n.inbox = [1, 2, 3, 4, 5].map(i => ({ id: 'x' + i, at: NOW }));
  assert.equal(w.get('cnlDue')(w.n, NOW), null, 'the desk is full');
  w.n.inbox = [];
  /* not for a canal still being dug, nor one whose far end is not at the border */
  w.nb.infra = [route('canal', ROW3(23, 11), 'nb-c1', false)];
  assert.equal(w.get('cnlBorder')(w.T, 0, w.n, NOW).length, 0, 'still being dug');
  w.nb.infra = [route('canal', ROW3(11, 23), 'nb-c2')];
  assert.equal(w.get('cnlBorder')(w.T, 0, w.n, NOW).length, 0, 'it starts at the border and stops at the sea');
  w.nb.infra = [route('canal', ROW3(23, 14), 'nb-c3')];
  assert.equal(w.get('cnlBorder')(w.T, 0, w.n, NOW).length, 0, 'it stops short of the border');
  /* a computer nation's land never digs, and another player in another nation's visit is not asked */
  w.nb.infra = [NB_CANAL()];
  w.T.list[1].npc = true;
  assert.equal(w.get('cnlBorder')(w.T, 0, w.n, NOW).length, 0);
  w.T.list[1].npc = false;
  w.S.nation = { ...w.n, seed: 'someone-else' };
  assert.equal(w.get('cnlDue')(w.n, NOW), null, 'only for the player\'s own nation');
  w.S.nation = w.n;
  /* once this nation has a canal ending beside it, it has been dug on: no edict */
  w.n.infra = [route('canal', ROW3(10, 6), 'me-c1')];
  assert.equal(w.get('cnlBorder')(w.T, 0, w.n, NOW).length, 0, 'already joined');
});

test('the answers: Dig on gives the right to dig from the border, the others and a veto close the matter', () => {
  const w = world();
  w.nb.infra = [NB_CANAL()];
  const is = w.get('CNL_ISSUES')[0], ent = J(w.get('cnlDue')(w.n, NOW));
  assert.equal(is.o.length, 3);
  assert.ok(is.o.every(o => /\{NBD?\}/.test(o.t + o.fx + is.q)), 'it names the neighbour');
  assert.deepEqual([is.o[0].e.nb, is.o[1].e.nb, is.o[2].e.nb], [6, 3, -5], 'goodwill with the neighbour');
  /* Dig on, with room for a canal: the right, and a note saying how */
  const n = J(w.n);
  let notes = w.get('geoAfter')(n, is.o[0], ent, NOW);
  assert.deepEqual(J(n.cnl.ok), [{ nb: 'nb', id: 'nb-c1', e: at(3, 11), reg: 'meridian' }]);
  assert.deepEqual(J(n.cnl.s), ['meridian|nb|nb-c1|' + at(3, 11)]);
  assert.equal(notes[0][0], 'Canal');
  assert.match(notes[0][1], /You may dig on from your border beside the end of their canal, up to 15 hexes/);
  w.S.nation = n;
  assert.equal(w.get('cnlBorder')(w.T, 0, n, NOW).length, 0, 'not asked again');
  assert.equal(w.get('cnlOriginWhy')(w.T, 0, n, at(3, 10)), '');
  /* now it may dig on: from (3,10) west along row 3 to (3,0), 11 hexes */
  const p = w.get('mpRoutePreview')(w.T, 'canal', at(3, 10), at(3, 0));
  assert.ok(!p.why, p.why);
  assert.equal(p.path.length, 11);
  /* too small to dig yet: the right is kept, and the note says what is missing */
  const small = J(w.n); small.pop = 12;
  notes = w.get('geoAfter')(small, is.o[0], ent, NOW);
  assert.equal(small.cnl.ok.length, 1);
  assert.match(notes[0][1], /once you meet the rules every canal meets\. Canals open at 30 million people\. Ardent has 12 million\. The right stays while their canal does\./);
  /* the quay and the fence: answered, but no right */
  for (const o of [1, 2]) {
    const m = J(w.n);
    notes = w.get('geoAfter')(m, is.o[o], ent, NOW);
    assert.equal(m.cnl.ok.length, 0);
    assert.equal(m.cnl.s.length, 1);
    assert.equal(notes.length, 0);
    assert.equal(w.get('cnlBorder')(w.T, 0, m, NOW).length, 0, 'not asked again');
  }
  /* a veto marks it answered too, and then strikes it as any veto does */
  w.S.nation = J(w.n); w.S.nation.inbox = [ent];
  assert.equal(w.get('dismiss')('cnl-border'), 'vetoed');
  assert.equal(w.S.nation.cnl.s.length, 1);
  assert.equal(w.get('cnlBorder')(w.T, 0, w.S.nation, NOW).length, 0);
  assert.match(w.get('cvDismissHint')('cnl-border'), /not be asked about it again/);
  assert.equal(w.get('cvDismissHint')('other'), 'plain');
});

test('the nation whose canal stops at a border is told who is asked, and who dug on', () => {
  const w = world();
  const mine = route('canal', ROW3(4, 10), 'me-c1');
  w.n.infra = [mine];
  assert.equal(w.get('cnlAtBorder')(w.T, 0, mine, NOW), 'stops at the border with Bramble, who is asked whether to dig on');
  assert.equal(w.get('cnlAtBorder')(w.T, 0, { ...mine, d: Infinity }, NOW), 'will stop at the border with Bramble, who will be asked whether to dig on');
  /* the neighbour digs on from its (3,11), beside this canal's end */
  w.nb.infra = [route('canal', ROW3(11, 18), 'nb-c1')];
  assert.equal(w.get('cnlAtBorder')(w.T, 0, mine, NOW), 'dug on by Bramble');
  const N = w.ctx.NOTIF_SOURCES[0](w.n, NOW);
  assert.equal(N.length, 1);
  assert.equal(N[0].k, 'route');
  assert.match(N[0].txt, /Bramble is digging on from your canal at hex \d+: 8 hexes through its own land\./);
  /* a canal ending inland says nothing */
  assert.equal(w.get('cnlAtBorder')(w.T, 0, route('canal', ROW3(1, 5), 'me-c2'), NOW), '');
});

test('the record keeps the canal answers and the edict\'s canal, checked', () => {
  const w = world(), hook = w.ctx.NORM_HOOKS.at(-1);
  const n = { inbox: [{ id: 'cnl-border', at: 5 }, { id: 'other', at: 6 }] };
  hook(n, {
    cnl: { s: ['meridian|nb|nb-c1|85', 7, 'x'.repeat(200)], ok: [{ nb: 'nb', id: 'nb-c1', e: 85, reg: 'meridian' }, { nb: '', id: 'z', e: 1 }, { nb: 'nb', id: 'q', e: -4 }] },
    inbox: [{ id: 'cnl-border', at: 5, cnl: { id: 'nb-c1', e: 85, reg: 'meridian' } }, { id: 'other', at: 6, cnl: { id: 'no', e: 1 } }],
  });
  assert.deepEqual(J(n.cnl), { s: ['meridian|nb|nb-c1|85'], ok: [{ nb: 'nb', id: 'nb-c1', e: 85, reg: 'meridian' }] });
  assert.deepEqual(J(n.inbox[0].cnl), { id: 'nb-c1', e: 85, reg: 'meridian' });
  assert.equal(n.inbox[1].cnl, undefined, 'only the canal edict carries a canal');
  const m = { inbox: [] };
  hook(m, { cnl: { s: [], ok: [] } });
  assert.equal(m.cnl, undefined, 'nothing kept when there is nothing');
});

test('Transport, with Canal chosen, says what the nation may dig and where it may dig on', () => {
  const w = world({ pop: 60 });
  w.n.infra = [route('canal', ROW3(4, 10), 'me-c1')];
  w.nb.infra = [route('canal', [at(1, 23), at(1, 22), at(1, 21), at(1, 20), at(1, 19), at(1, 18), at(1, 17), at(1, 16), at(1, 15), at(1, 14), at(1, 13), at(1, 12), at(1, 11)], 'nb-c2')];
  w.n.cnl = { s: [], ok: [{ nb: 'nb', id: 'nb-c2', e: at(1, 11), reg: 'meridian' }] };
  const h = w.get('mpTransportHTML')(w.T);
  assert.match(h, /class="cnl-panel"/);
  assert.match(h, /A nation may keep one from 30 million, a second from 55 million, a third from 100 million people\. Ardent has 60 million: 2 canals allowed, 1 dug\. A third opens at 100 million\./);
  assert.match(h, /stops at the border with Bramble, who is asked whether to dig on/);
  assert.match(h, /Dig on from a neighbour’s canal/);
  assert.match(h, /data-cnl="from" data-c="\d+">Start here/);
  assert.ok(h.indexOf('cnl-panel') < h.indexOf('for="mp-net-from"'), 'above the origin');
  w.S.mpKind = 'road';
  assert.doesNotMatch(w.get('mpTransportHTML')(w.T), /cnl-panel/, 'only with Canal chosen');
});

test('the edict and the canal are wired into the page', () => {
  /* the edict is pushed after every other, so no number moves */
  const pushes = [...src.matchAll(/ISSUES\.push\(/g)].map(m => m.index);
  assert.equal(pushes.at(-19), src.indexOf('for(const is of CNL_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CNL_ISSUES){is.fo=1;'.length);
  assert.equal(pushes.at(-18), src.indexOf('for(const is of EC_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of EC_ISSUES){is.fo=1;'.length, 'then the echo of war’s (war-echo.test.mjs)');
  assert.equal(pushes.at(-17), src.indexOf('for(const is of CSG_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of CSG_ISSUES){is.fo=1;'.length, 'then the siege edicts (city-sieges.test.mjs)');
  assert.equal(pushes.at(-16), src.indexOf('for(const is of GRU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of GRU_ISSUES){is.fo=1;'.length, 'then the gold rush’s (gold-town.test.mjs)');
  assert.equal(pushes.at(-15), src.indexOf('for(const is of PLT_ISSUES){ISSUES.push(is)') + 'for(const is of PLT_ISSUES){'.length, 'then the provincial titles’ (province-titles.test.mjs)');
  assert.equal(pushes.at(-14), src.indexOf('for(const is of MNY_ISSUES){ISSUES.push(is)') + 'for(const is of MNY_ISSUES){'.length, 'then the money stories (money-stories.test.mjs)');
  assert.equal(pushes.at(-13), src.indexOf('for(const is of ALY_ISSUES){ISSUES.push(is)') + 'for(const is of ALY_ISSUES){'.length, 'then the Almanac’s holidays and calendar (almanac-year.test.mjs)');
  assert.equal(pushes.at(-12), src.indexOf('for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of LNU_ISSUES){is.fo=1;'.length, 'then the colony union’s edict (colony-union.test.mjs)');
  assert.equal(pushes.at(-11), src.indexOf('for(const is of JVE_ISSUES){ISSUES.push(is)') + 'for(const is of JVE_ISSUES){'.length, 'then the joint enterprises’ of 18 December (joint-enterprises.test.mjs)');
  assert.equal(pushes.at(-10), src.indexOf('for(const is of SYS_ISSUES){ISSUES.push(is)') + 'for(const is of SYS_ISSUES){'.length, 'and the system edicts');
  assert.equal(pushes.at(-9), src.indexOf('for(const is of IFX_ISSUES){ISSUES.push(is)') + 'for(const is of IFX_ISSUES){'.length, 'then the Public Works Act of 21 December (infra-reach.test.mjs)');
  assert.equal(pushes.at(-8), src.indexOf('for(const is of ECN_ISSUES){ISSUES.push(is)') + 'for(const is of ECN_ISSUES){'.length, 'then the economy edicts of 22 December (economy-edicts.test.mjs)');
  assert.equal(pushes.at(-7), src.indexOf('for(const is of XD_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of XD_ISSUES){is.fo=1;'.length, 'then the Christmas parcel of 23 December (christmas-day.test.mjs)');
  assert.equal(pushes.at(-6), src.indexOf('for(const is of NU_ISSUES){is.fo=1;ISSUES.push(is)') + 'for(const is of NU_ISSUES){is.fo=1;'.length, 'then the letters from Nobody United of 29 December (nobody-united.test.mjs)');
  assert.equal(pushes.at(-5), src.indexOf('for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');') + 'for(const is of ALN_ISSUES){is.req=n=>nbWorks(n,\'airport\');'.length, 'then the airline edicts of 30 December (airline-edicts.test.mjs)');
  assert.equal(pushes.at(-4), src.indexOf('for(const is of MOF_ISSUES){is.fo=1;') + 'for(const is of MOF_ISSUES){is.fo=1;'.length, 'then the Mountain of Faces’ edicts of 2 January (mountain-of-faces.test.mjs)');
  assert.equal(pushes.at(-3), src.indexOf('for(const is of RNO_ISSUES){is.fo=1;') + 'for(const is of RNO_ISSUES){is.fo=1;'.length, 'then the Great Renovation’s of 3 January (great-renovation.test.mjs)');
  assert.equal(pushes.at(-2), src.indexOf('for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);') + 'for(const is of GWY_ISSUES){is.req=n=>!!(n.psp&&Object.keys(n.psp).length);'.length, 'then the edicts about visitors from other regions (gateway-edicts.test.mjs)');
  assert.equal(pushes.at(-1), src.indexOf('for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);') + 'for(const is of GAT_ISSUES){is.req=n=>gatOpen(n);'.length, 'then the edicts about an Airport’s gates (gate-edicts.test.mjs)');
  /* the desk wrapper sits before the desk's memo, which must wrap every other (nation-speed.test.mjs) */
  assert.ok(src.indexOf('due=cnlDue(m,now)') < src.indexOf('const SI_KEEP=new WeakMap(),SI_GONE={};'));
  /* drawn as water between banks, in the key, and on the Aqueduct */
  assert.ok(src.includes("if(r.k==='canal'&&(status==='Active'||status==='Partly cut')&&typeof cnlDraw==='function'){cnlDraw(M,r,status,T,hi,stroke);continue;}"));
  assert.ok(src.includes('Blue lines between banks: canals'));
  assert.ok(src.includes('Carries fresh water from a river, a lake or a canal within'));
  /* a canal's origin is no city, and the Map's click on one checks the canal's own rules */
  assert.ok(src.includes("if(!MP_HEXEND(r.k)&&r.k!=='canal'&&(!a||!a.active||a.hi!==hi)"));
  assert.ok(src.includes("if(k0==='canal'){const w=cnlOriginWhy(T,hi,S.nation,ctx.cell);"));
});

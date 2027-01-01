// The World Gateway (30 December 2026; docs/world-gateway.md): the server's rules (functions/gateway-rules.js) and the
// game's (2027-01-02-world-gateway.js) are the same numbers and say the same of a record, a link and the state of the world.
// Then what the links bring in the game's economy: flights, trades, layovers, twins and airlines, and what stops them.
//   node --test test/gateway-rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GW, GW_RES, GW_KINDS, WORLD, WORLD_AT, farHexes, gwAccess, gwCount, gwFair, gwPorts, gwRoll, gwShut, gwState, gwTable, gwWeek, gwCargo, gwSide, gwMax, gwCrisis, gwHolds, pairOf } from '../functions/gateway-rules.js';

const read = f => readFileSync(new URL('../game/parts/js/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), DAY = 864e5, NOW = Date.UTC(2026, 11, 30, 12), plain = v => JSON.parse(JSON.stringify(v)), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ''} ${a} is not ${b}`);
const PART = read('2027-01-02-world-gateway.js'), RT = read('2026-12-28-air-routes.js'), RULES = vm.runInNewContext('(' + read('0050-war-alliances-and-spies.js').match(/\nconst AIR_RULES=(\{[\s\S]*?\});\n/)[1] + ')');
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
const port = (t = 1, ln = '', o = {}) => ({ k: 'airport', s: NOW - 9 * DAY, d: NOW - 8 * DAY, ...(t > 1 ? { tr: t, ln } : {}), ...o }), city = (c, b, nm) => ({ c, nm, b: b || [] }), nation = (name, cities, o = {}) => ({ name, capital: name + 'stad', cities, s: { tour: 40 }, stock: Object.fromEntries(RES.map(r => [r, 1000])), stockAt: NOW, ...o });
/* the part, with the few helpers of the game it stands on */
function load(list, docs = {}, o = {}) {
  const T = { list: list.map(([id, n, npc]) => ({ id, n, npc: !!npc })), byId: Object.fromEntries(list.map(([id], i) => [id, i])) }, hooks = { norm: [], commit: [] };
  const c = vm.createContext({ console, DAY, RES, AIR_RULES: RULES, REG: { id: 'meridian', name: 'Meridian Reach' }, REG_BY_ID: Object.fromEntries(Object.keys(WORLD_AT).map(r => [r, { id: r, name: r }])), S: { nation: list[0][1], mode: 'world', world: {} }, OBS: false, npcRev: 0, NORM_HOOKS: hooks.norm, COMMIT_HOOKS: hooks.commit,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), num0: v => typeof v === 'number' && Number.isFinite(v) ? v : 0, clone: plain, myId: () => list[0][0], allNations: () => T.list, findNation: id => T.list.find(x => x.id === id), cityLabel: (n, x) => x.nm || n.capital, cxTier: (b, now) => b.tu && b.tu.d <= now ? { t: b.tu.l, ln: b.tu.ln } : { t: b.tr || 1, ln: b.ln || '' }, bTierLineKey: (k, l, ln) => ln,
    cityState: () => c.CS, stockNow: n => ({ ...n.stock }), stockLimit: (n, r, v) => Math.min(5000, v), roundStock: s => s, polMemo: {}, cityMemo: {}, quietRender() {}, alTyping: () => false, hmQuiet: () => true, connect: async () => {}, rsEcon: () => {}, cxMood: () => ({ v: 50, parts: [], fx: [] }), airTerm: A => A.t >= 3 ? (A.ln === 'grand' ? RULES.grand : RULES.term) : 1 });
  c.CS = { agg: T.list.map(() => ({})) };
  const line = f => { const m = RT.match(new RegExp('\\n(?:const ' + f + '=|function ' + f + '\\()[^\\n]*\\n')); assert.ok(m, f); return m[0]; };
  vm.runInContext(['WORLD', 'airFarD', 'airOil', 'airIs', 'airCargo'].map(line).join('') + PART + ';this.G={WG,WG_RULES,WG_K,wgNorm,wgPorts,wgAccess,wgTable,wgFair,wgBridge,wgShut,wgLane,wgState,wgFx,wgEcon,wgFlyPays,wgOil,wgCargo,wgTourSync,wgWeek,wgPair,wgCost,wgRound,rsEcon,cxMood,airFarD,WORLD,WORLD_AT}', c, { filename: '2027-01-02-world-gateway.js' });
  const G = c.G; for (const [id, V] of Object.entries(docs)) { const v = G.wgNorm(id, V); assert.ok(v, id); G.WG.docs.set(id, v); } G.WG.st = o.st || {}; G.WG.rev++;
  const econ = (made = {}, now = NOW) => { const prod = Object.fromEntries(RES.map(r => [r, T.list.map((x, i) => (made[x.id] || {})[r] || 0)])), dem = Object.fromEntries(RES.map(r => [r, T.list.map(() => 0)])); G.wgEcon(T, prod, dem, now); return { prod: plain(prod), dem: plain(dem), agg: c.CS.agg }; };
  return { G, T, c, hooks, econ };
}
const link = (k, o = {}) => ({ k, a: 'me', an: 'Me', ra: 'meridian', b: 'far', bn: 'Far', rb: 'frostmarch', p: ['me', 'far'], r: ['meridian', 'frostmarch'], t: NOW - DAY, x: NOW + 4 * DAY, st: 'active', at: NOW - DAY, tr: { me: 40, far: 60 }, g: { me: 1, far: 1 }, sy: { me: NOW, far: NOW }, ...o });
const mine = (t = 4, ln = 'grand') => nation('Me', [city(1, [port(t, ln)], 'Harbour')]);

test('the numbers the server checks are the game’s', () => {
  const { G } = load([['me', mine()]]), R = G.WG_RULES;
  for (const k of Object.keys(GW)) { if (k === 'fund') { assert.deepEqual(plain(R.fund), plain(GW.fund)); continue; } assert.deepEqual(plain(R[k]), plain(GW[k]), k); }
  assert.deepEqual(plain(G.WG_K), GW_KINDS); assert.deepEqual(RES, GW_RES); assert.deepEqual(plain(G.WORLD), WORLD); assert.deepEqual(plain(G.WORLD_AT), plain(WORLD_AT));
  for (const [a, b] of [['meridian', 'frostmarch'], ['silentmoors', 'verdantbasin'], ['rumcays', 'windward']]) { assert.equal(G.airFarD(a, b), farHexes(a, b)); assert.equal(farHexes(a, b), farHexes(b, a)); assert.equal(G.wgPair(b, a), pairOf(a, b)); }
  for (const t of [NOW, Date.UTC(2027, 0, 3, 23, 59), Date.UTC(2027, 0, 4)]) assert.equal(G.wgWeek(t), gwWeek(t)); assert.equal(gwWeek(Date.UTC(2027, 0, 4)) - gwWeek(Date.UTC(2027, 0, 3, 23, 59)), 1, 'a week begins on Monday 00:00 UTC');
  assert.equal(Object.keys(WORLD_AT).length, 45); assert.ok(!WORLD_AT.reach);
});

test('a way out: a Gateway of one’s own, the region’s, or a neighbour’s that takes guests', () => {
  const { G } = load([['me', mine()]]), recs = [mine(4, 'hub'), mine(3, 'hub'), mine(2, 'eng'), mine(1), nation('None', [city(1)]), nation('Later', [city(1, [port(4, 'hub', { d: NOW + 1 })])]), nation('Up', [city(1, [port(3, 'hub', { tu: { l: 4, ln: 'grand', d: NOW - 1 } })])])];
  for (const n of recs) { const a = gwPorts(n, NOW), b = G.wgPorts(n, NOW); assert.deepEqual(a.map(p => [p.c, p.t]), plain(b.map(p => [p.c, p.t])), n.name);
    for (const [open, host] of [[false, null], [true, null], [false, mine()], [false, { ...mine(), gwno: 1 }], [false, mine(3, 'hub')]]) { G.WG.st = open ? { op: { meridian: NOW - 1 } } : {}; assert.equal((gwAccess(n, NOW, open, host) || {}).w, (G.wgAccess(n, NOW, host) || {}).w, n.name); } }
  assert.equal(gwAccess(recs[0], NOW, false, null).w, 'own'); assert.equal(gwAccess(recs[6], NOW, false, null).w, 'own', 'a finished retool counts'); assert.equal(gwAccess(recs[2], NOW, true, null).w, 'region'); assert.equal(gwAccess(recs[2], NOW, false, mine()).w, 'lay'); assert.equal(gwAccess(recs[2], NOW, false, { ...mine(), gwno: 1 }), null); assert.equal(gwAccess(recs[3], NOW, true, mine()), null, 'tier I reaches no Gateway');
  assert.equal(gwMax('deal', gwAccess(recs[0], NOW)), 3); assert.equal(gwMax('deal', gwAccess(mine(), NOW)), 2); assert.equal(gwMax('fly', gwAccess(recs[2], NOW, true)), 1);
});

test('what may be traded and sent', () => {
  assert.deepEqual(gwSide(['iron', 100]), ['iron', 100]); for (const v of [['iron', 24], ['iron', 501], ['iron', 50.5], ['gold', 100], null, 'iron']) assert.equal(gwSide(v), null);
  assert.ok(gwFair(['iron', 100], ['oil', 75])); assert.ok(!gwFair(['iron', 100], ['oil', 25]), 'nothing is given away to a second account'); assert.ok(!gwFair(['food', 25], ['goods', 500]));
  assert.deepEqual(gwCargo({ food: 200, oil: 300 }), { food: 200, oil: 300 }); for (const v of [{ food: 501 }, { food: 300, oil: 300 }, { food: -1 }, { food: 1.5 }, {}, null]) assert.equal(gwCargo(v), null);
  assert.equal(gwCrisis({ inbox: [{ id: 'x', cr: 1 }] }, NOW), true); assert.equal(gwCrisis({ crt: NOW - 2 * DAY }, NOW), true); assert.equal(gwCrisis({ crt: NOW - 4 * DAY }, NOW), false); assert.equal(gwCrisis({}, NOW), false);
  assert.ok(gwHolds(link('twin'), 'far', 'twin', NOW)); assert.ok(!gwHolds(link('fly'), 'far', 'fly', NOW), 'a flight counts for the one who flies it');
});

test('the state of the world: links between regions, the week’s table, the World Fair, lanes', () => {
  const s = gwState({}); gwRoll(s, NOW); for (let i = 0; i < 10; i++) gwCount(s, ['meridian', 'frostmarch'], 1); gwCount(s, ['meridian', 'ashen', 'terra'], 1);
  assert.deepEqual(s.n, { 'frostmarch|meridian': 10, 'ashen|meridian': 1, 'meridian|terra': 1, 'ashen|terra': 1 }); assert.deepEqual(gwTable(s.n)[0], ['meridian', 12]);
  const { G } = load([['me', mine()]]); G.WG.st = plain(s); assert.deepEqual(plain(G.wgTable(s.n)), gwTable(s.n)); assert.equal(G.wgFair(NOW), '', 'no fair in the first week'); assert.equal(G.wgBridge('frostmarch', 'meridian'), true); assert.equal(G.wgBridge('ashen', 'meridian'), false);
  const next = Date.UTC(2027, 0, 5); assert.equal(G.wgFair(next), 'meridian', 'the page knows it before the server has turned the week'); gwRoll(s, next); assert.equal(s.fair.rg, 'meridian'); assert.equal(s.last.L[0].n, 12); G.WG.st = plain(s); assert.equal(G.wgFair(next), 'meridian');
  s.cl['frostmarch|meridian'] = next + GW.lane; assert.equal(gwShut(s, 'meridian', 'frostmarch', next), true); G.WG.st = plain(s); assert.deepEqual(plain(G.wgLane('frostmarch', next)), { shut: 1, oil: 0.5, x: 1 }); gwRoll(s, next + GW.lane); assert.deepEqual(s.cl, {}); assert.equal(gwShut(undefined, 'a', 'b', NOW), false);
  gwCount(s, ['meridian', 'frostmarch'], -10); assert.ok(!('frostmarch|meridian' in s.n));
});

test('a flight: goods by the Tourism of the other, half for the one flown to, oil for the way', () => {
  const { G, econ } = load([['me', mine()]], { me_abcdef: link('fly') }), base = (RULES.pax[0] + 60 / RULES.pax[1]) * 2, e = econ(); near(e.prod.goods[0], base * RULES.grand); near(e.dem.oil[0], G.airFarD('frostmarch', 'meridian') ? (RULES.oil[0] + farHexes('meridian', 'frostmarch') / RULES.oil[1]) * RULES.half : 0); assert.equal(e.agg[0].gwy.tour, 3);
  const inn = load([['me', mine(1)]], { far_abcdef: link('fly', { a: 'far', an: 'Far', ra: 'frostmarch', b: 'me', bn: 'Me', rb: 'meridian' }) }), f = inn.econ(); near(f.prod.goods[0], base / 2, 'the host'); near(f.dem.oil[0], 0, 'burns nothing'); assert.equal(f.agg[0].gwy.tour, 1);
  /* the World Fair doubles, an air bridge halves the oil */
  const st = { w: gwWeek(NOW), fair: { rg: 'frostmarch', w: gwWeek(NOW) }, n: { 'frostmarch|meridian': 10 } }, h = load([['me', mine()]], { me_abcdef: link('fly') }, { st }).econ(); near(h.prod.goods[0], base * RULES.grand * 2); near(h.dem.oil[0], e.dem.oil[0] / 2);
});

test('what stops one: no way out, no Airport over there, nobody there, a closed lane', () => {
  const why = (n, V, st) => { const l = load([['me', n]], { me_abcdef: V }, { st }); assert.equal(l.econ().prod.goods[0] > 0, !l.G.wgState([...l.G.WG.docs.values()][0], 'me', n, NOW)); return l.G.wgState([...l.G.WG.docs.values()][0], 'me', n, NOW); };
  assert.equal(why(mine(), link('fly')), ''); assert.equal(why(nation('Me', [city(1)]), link('fly')), 'port'); assert.equal(why(mine(3, 'hub'), link('fly')), 'way'); assert.equal(why(mine(), link('fly', { g: { me: 1, far: 0 } })), 'other');
  assert.equal(why(mine(), link('fly', { at: NOW - 30 * DAY, sy: { me: NOW, far: NOW - 15 * DAY } })), 'quiet'); assert.equal(why(mine(), link('fly'), { cl: { 'frostmarch|meridian': NOW + 1 } }), 'lane');
  assert.equal(why(mine(), link('fly', { st: 'offered' })), 'offered'); assert.equal(why(mine(), link('fly', { st: 'over' })), 'over');
});

test('a trade: what one makes and the other can send, and nothing comes from nowhere', () => {
  const V = link('deal', { ag: ['iron', 100], bg: ['oil', 80] }), l = load([['me', mine(4, 'hub')]], { me_abcdef: V }), e = l.econ({ me: { iron: 300 } }); near(e.prod.iron[0], 200); near(e.prod.oil[0], 80); near(e.dem.oil[0], l.G.wgOil([...l.G.WG.docs.values()][0], { t: 4, ln: 'hub' }) + 180 / RULES.unit * RULES.half, 'the way and the cargo'); near(l.G.WG.share.me_abcdef, 1);
  /* half of it made: half goes, both ways, and the other side is told so */
  const h = load([['me', mine()]], { me_abcdef: V }), f = h.econ({ me: { iron: 50 } }); near(f.prod.iron[0], 0); near(f.prod.oil[0], 40); near(h.G.WG.share.me_abcdef, 0.5);
  /* the other can send a quarter */
  const q = load([['me', mine()]], { me_abcdef: { ...V, sh: { far: 0.25 } } }).econ({ me: { iron: 300 } }); near(q.prod.iron[0], 275); near(q.prod.oil[0], 20);
  /* two trades of the same iron share what there is */
  const two = load([['me', mine(4, 'hub')]], { me_abcdef: V, me_abcdeg: { ...V, b: 'fur', rb: 'ashen', p: ['me', 'fur'] } }), g = two.econ({ me: { iron: 100 } }); near(g.prod.iron[0], 0); near(g.prod.oil[0], 80);
  /* a Grand Gateway burns twice as much for the cargo */
  const a = load([['me', mine(4, 'grand')]], { me_abcdef: V }).econ({ me: { iron: 300 } }); near(a.dem.oil[0] - e.dem.oil[0], 180 / RULES.unit * RULES.half);
});

test('a layover: the host has a tenth of what the flight and the trade bring home', () => {
  const me = mine(2, 'eng'), host = mine(4, 'hub'), l = load([['me', me], ['host', host]], { me_abcdef: link('fly', { v: 'host', vn: 'Host' }), me_abcdeg: link('deal', { v: 'host', ag: ['iron', 100], bg: ['oil', 80] }) }), e = l.econ({ me: { iron: 100 } }), base = (RULES.pax[0] + 60 / RULES.pax[1]) * 2;
  near(e.prod.goods[0], base * 0.9); near(e.prod.goods[1], base * 0.1); near(e.prod.oil[0], 72); near(e.prod.oil[1], 8);
  const no = load([['me', me], ['host', { ...host, gwno: 1 }]], { me_abcdef: link('fly', { v: 'host' }) }); assert.equal(no.econ().prod.goods[0], 0, 'a host that takes no more guests ends it for now');
});

test('twins, consulates and world airlines, and the most Tourism there is', () => {
  const V = link('twin', { ca: 1, cb: 7, cn: 'Harbour', dn: 'Port Snow' }), l = load([['me', mine(1)]], { me_abcdef: V }); assert.equal(l.econ().agg[0].gwy.tour, 2, 'without a Gateway');
  const m = l.G.cxMood({ fid: 'me', c: 1 }, NOW); assert.equal(m.v, 53); assert.match(m.parts[0][1], /Twinned with Port Snow, frostmarch/); assert.equal(l.G.cxMood({ fid: 'me', c: 2 }, NOW).v, 50, 'only the city itself'); assert.equal(l.G.cxMood({ fid: 'other', c: 1 }, NOW).v, 50);
  const back = load([['me', mine(1)]], { far_abcdef: { ...V, a: 'far', ra: 'frostmarch', b: 'me', rb: 'meridian', ca: 7, cb: 1, cn: 'Port Snow', dn: 'Harbour' } }); assert.equal(back.G.cxMood({ fid: 'me', c: 1 }, NOW).v, 53, 'from the other side too');
  const F = { k: 'fleet', a: 'me', an: 'Me', ra: 'meridian', p: ['me', 'x', 'y', 'z'], r: ['meridian', 'ashen', 'terra', 'saffron'], nm: 'Blue Star', t: NOW - DAY, x: NOW + DAY, at: NOW - DAY, st: 'active', m: { me: { nm: 'Me', rg: 'meridian', ok: 1, c: 1 }, x: { nm: 'X', rg: 'ashen', ok: 1, c: 2 }, y: { nm: 'Y', rg: 'terra', ok: 1, c: 3 }, z: { nm: 'Z', rg: 'saffron', ok: 0, c: 4 } } }, f = load([['me', mine(1)]], { me_abcdef: F }).econ(); near(f.prod.goods[0], 4); assert.equal(f.agg[0].gwy.tour, 2);
  const many = {}; for (let i = 0; i < 9; i++) many['me_abcde' + i] = link('fly', { b: 'far' + i, p: ['me', 'far' + i], tr: { ['far' + i]: 50 }, g: {}, sy: {} }); assert.equal(load([['me', mine()]], many).econ().agg[0].gwy.tour, 15);
});

test('Tourism comes and goes with the links; the price is paid and given back once', () => {
  const l = load([['me', mine()]]), n = mine(); assert.equal(l.G.wgTourSync(n, 5), true); assert.equal(n.s.tour, 45); assert.equal(n.gwtr, 5); assert.equal(l.G.wgTourSync(n, 5), false); l.G.wgTourSync(n, 0); assert.equal(n.s.tour, 40); assert.ok(!('gwtr' in n));
  const run = (n, o) => { n._gw = o; l.hooks.commit[0](n, null, NOW); assert.ok(!('_gw' in n)); return n; }, E = { id: 'abcdef', k: 'fly', to: 'far', rg: 'frostmarch', p: { goods: 120, oil: 60 } };
  const a = run(mine(), { add: E }); assert.equal(a.stock.goods, 880); assert.equal(a.gwq.length, 1); run(a, { add: E }); assert.equal(a.stock.goods, 880, 'not twice'); run(a, { drop: 'abcdef', back: 1 }); assert.equal(a.stock.goods, 1000); assert.ok(!a.gwq); run(a, { drop: 'abcdef', back: 1 }); assert.equal(a.stock.goods, 1000);
  const poor = mine(); poor.stock.oil = 10; run(poor, { add: E }); assert.ok(!poor.gwq); assert.equal(poor.stock.goods, 1000); const w = run(mine(), { add: E }); run(w, { drop: 'abcdef', back: 0 }); assert.equal(w.stock.goods, 880, 'an accepted one stays paid');
  const t = run(mine(), { take: { id: 'far_abcdef', g: { food: 300 } } }); assert.equal(t.stock.food, 1300); run(t, { take: { id: 'far_abcdef', g: { food: 300 } } }); assert.equal(t.stock.food, 1300, 'an aid flight is unloaded once');
});

test('a record is read back whole, and what does not belong is left out', () => {
  const l = load([['me', mine()]]), norm = d => { const n = {}; l.hooks.norm[0](n, d); return plain(n); }, full = { gwq: [{ id: 'abcdef', k: 'deal', t: 5, p: { goods: 120 }, to: 'far', rg: 'ashen', ag: ['iron', 100], bg: ['oil', 80], f: 1 }, { id: 'abcdeg', k: 'fleet', t: 6, p: { goods: 300 }, nm: 'Blue Star', m: ['x', 'y'], rgs: { x: 'ashen', y: 'terra' } }, { id: 'abcdeh', k: 'fund', t: 7, p: { food: 500 }, g: { food: 500 } }, { id: 'abcdei', k: 'twin', t: 8, p: { food: 200, goods: 200 }, to: 'far', rg: 'ashen', ca: 1, cb: 2, v: 'host' }], gwt: ['far_abcdef'], gwno: 1, gwtr: 5, psp: { ashen: 5 }, gwx: { ashen: 6 }, gwr: 'meridian' };
  assert.deepEqual(norm(full), full); assert.deepEqual(norm(norm(full)), full); assert.deepEqual(norm({}), {});
  assert.deepEqual(norm({ gwq: [{ id: 'x', k: 'fly', t: 1 }, { id: 'abcdef', k: 'odd', t: 1 }, { id: 'abcdef', k: 'fly' }, null, 5], gwt: ['a b', 5], gwno: 2, gwtr: 99, psp: { reach: 5, nowhere: 5, ashen: 'x' }, gwx: [], gwr: 'reach' }), {});
});

test('a link the server did not write that way is no link', () => {
  const { G } = load([['me', mine()]]); assert.ok(G.wgNorm('me_abcdef', link('fly')));
  for (const bad of [null, {}, link('odd'), link('fly', { rb: 'reach' }), link('fly', { ra: 'x' }), link('fly', { b: 5 }), link('fly', { st: 'x' }), link('deal'), link('deal', { ag: ['iron', 9000], bg: ['oil', 80] }), link('fleet')]) assert.equal(G.wgNorm('me_abcdef', bad), null);
});

test('round the world: stamps that leave no gap of more than a third of the way', () => {
  const { G } = load([['me', mine()]]), W = r => G.wgRound({ psp: Object.fromEntries(r.map(x => [x, 1])) }); assert.equal(W([]), false); assert.equal(W(['frostmarch', 'inlandseas']), false); assert.equal(W(Object.keys(WORLD_AT)), true);
  const by = Object.keys(WORLD_AT).sort((a, b) => WORLD_AT[a][0] - WORLD_AT[b][0]), four = [by[0], by[10], by[20], by[30]]; assert.equal(W(four), true, four.join());
});

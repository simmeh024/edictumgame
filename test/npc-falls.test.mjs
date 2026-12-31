// Computer nations fall too (31 December 2026, the owner: "remove the brakes so that players can also take over npc
// nations. They will then fall and they are gone from the assembly. However other npc nations might condemn them (roll a
// dice, 30% chance)"; docs/npc-falls.md). The map without the fallen one, the Assembly without its seat, the roll of the
// dice and the motion it brings, with the game's own code and the server's engine. The referee's part (the siege and the
// final assault) is in test/referee.test.mjs, on the emulators. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import { assemblyEngine } from '../functions/assembly-engine.js';
import { COND_P, condemners, fallList, npcCapital, npcDefence, npcFell, npcFallPut, npcFallsOf, npcMemorial } from '../functions/npc-falls.js';

const src = gameSource(), J = v => JSON.parse(JSON.stringify(v));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const line = k => { const i = src.indexOf('\n' + k) + 1; assert.ok(i > 0, `source has ${k}`); return src.slice(i, src.indexOf('\n', i)); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');

/* ── the map ── */
const CODE = [line('const STEP='), line('const hlt='), line('function hpush('), line('function hpop('), line('function hexDist('), line('const CORE_HEXES='),
  cut('function awayOf(n){', '/* the moment d of edict time after t'), cut('/* Dormant decay (29 November 2026): a nation now fades', '/* a record can doze off between snapshots'),
  cut('const fadeOrderMemo=', "\n/* the whole map's"), cut('const CAP_REACH=68', '\nfunction claimOk('), cut('const capClaimsMemo=', '/* The stamp of claim e.'),
  cut('function warCovers(a,b,t){', '\nfunction protectedNow('), line('function dormFind('), line('function dormRec('), cut('function grow(list,over,shut){', '\n/* armies and military policies */'),
  line('let wrFallMemo='), cut('function wrFallsAt(at){', '\n/* the fall of this nation as its record'), line('function wrFellOf('), cut('function wrSpoilOf(e,FL){', '\n/* a nation nobody may attack at time t'),
  cut('const NPC_NONE=new Set()', '\nfunction allNations(')].join('\n');
const COLS = 60, ROWS = 36, N = COLS * ROWS, DAY = 864e5, at = (r, c) => r * COLS + c;
const MAP = (() => {
  const nbr = new Int32Array(N * 6).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c); cx[i] = c + (r & 1) / 2; cy[i] = r * 0.866;
    const ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T: new Uint8Array(N).fill(3), nbr, nbrFlat: nbr, cx, cy, COLS, ROWS };
})();
const T0 = Date.UTC(2026, 11, 1), NOW = T0 + 60 * DAY, OST = at(18, 30), WEST = at(18, 18), EAST = at(18, 42);
const NPCS = [{ id: 'npc-ost', name: 'Ostmark', npc: true, loc: OST, pop: 37, founded: 0, policies: {} }, { id: 'npc-zee', name: 'Zeeland', npc: true, loc: at(6, 30), pop: 19, founded: 0, policies: {} }];
function map(nations, falls = [], when = null) {
  const w = Object.fromEntries(nations.map(x => [x.id, { pop: 19, founded: T0, claims: [], conq: [], bx: [], cities: [], wars: {}, updatedAt: NOW, ...x }]));
  const S = { db: {}, mode: 'world', uid: 'me', world: Object.fromEntries(Object.entries(w).filter(([k]) => k !== 'me')), nation: w.me || null };
  const recs = () => [...(S.nation ? [['me', S.nation]] : []), ...Object.entries(S.world)];
  const given = (id, n) => n.bx.map(e => ({ c: e.c, t: e.t, o: e.to, src: id, bx: true, fr: e.fr, wr: e.wr === 1 }));
  const ctx = vm.createContext({
    MAP, MAP_COLS: COLS, TERR_AT: when, atlasCache: new Map(), S, HIDN: { w: {} }, RECL: { owner: new Map(), time: new Map() }, window: {}, console, performance, myId: () => 'me',
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } },
    FIX_EPOCH: 1000, SEAL2_AT: 1000, DAY, NPC_NATIONS: NPCS, NPC_SET: new Set(NPCS.map(x => x.id)), NPC_BY_ID: Object.fromEntries(NPCS.map(x => [x.id, x])), syncReclaims() {},
    cellOf: v => (Number.isInteger(v) ? v : -1), popNow: n => n.pop, npcLandOf: (n, p) => p, npcWeight: () => 1, sealed: () => true, WR: { docs: new Map(falls.map(F => [F.id, F])), rev: 1 },
    docOf: id => (id === 'me' ? S.nation : S.world[id]) || ctx.NPC_BY_ID[id] || null, hidDoc: () => null,
    allNations: () => [...ctx.npcsUp().map(n => ({ id: n.id, n, npc: true })), ...recs().map(([id, n]) => ({ id, me: id === 'me', npc: false, n }))],
    budgetOf: p => p, weightOf: () => 1, nationColor: () => '#888', claimLand: () => true,
    collectConquests: () => { const v = recs().flatMap(([id, n]) => [...n.claims.map(e => ({ c: e.c, t: e.t, o: id, src: id, claim: true })), ...n.conq.map(e => ({ c: e.c, t: e.t, o: e.n || id, src: id, npc: !!e.n, w: e.w, d: e.d })), ...given(id, n)])
      .filter(e => when == null || e.t <= when).sort((a, b) => a.t - b.t || a.c - b.c); return { list: v, sig: JSON.stringify(v) }; },
    raceKnown: (a, b, t) => t, raceOpen: () => false, raceCK: e => 'c' + e.c, wrShielded: () => false, gsCapAt: () => 1e9,
  });
  vm.runInContext(vars(CODE), ctx);
  return { ctx, T: ctx.territory() };
}
const who = (T, c) => (T.owner[c] < 0 ? null : T.list[T.owner[c]].id), held = (T, id) => T.count[T.byId[id]] || 0;
const FT = T0 + 30 * DAY, WAR = { 'npc-ost': { t: T0 + DAY, g: 'c' } };
const FALL = { id: 's1', st: 'fell', a: 'me', d: 'npc-ost', c: OST, t: FT - DAY, ft: FT, df: 0, foes: ['me'], an: 'West', dn: 'Ostmark', cd: ['npc-zee'] };
/* two hexes in Ostmark's land, and one of each neighbour's */
const A = at(18, 28), B = at(18, 32), W1 = at(18, 19), E1 = at(18, 41);
const west = x => ({ id: 'me', name: 'West', loc: WEST, wars: WAR, ...x }), east = x => ({ id: 'east', name: 'East', loc: EAST, wars: WAR, ...x });
const took = (c, t, d = 'npc-ost') => ({ c, t, d });
const BEFORE = [took(A, T0 + 2 * DAY), took(at(18, 29), T0 + 3 * DAY)];

test('the capital of a computer nation is taken: the nation leaves the map, the conqueror keeps what it took, and the rest opens', () => {
  const ns = [west({ conq: [...BEFORE, took(OST, FT)] }), east()], b = map([west({ conq: BEFORE }), east()]).T, { T, ctx } = map(ns, [FALL]);
  assert.equal(who(b, OST), 'npc-ost'); assert.equal(who(b, B), 'npc-ost'); assert.equal(b.occ[A], 1, 'land taken in war while it stood');
  assert.equal(T.byId['npc-ost'], undefined); assert.ok(!T.list.some(x => x.id === 'npc-ost')); assert.equal(who(T, B), null, 'its own land is nobody’s');
  for (const c of [A, at(18, 29), OST]) { assert.equal(who(T, c), 'me'); assert.equal(T.occ[c], 0, 'the taker’s own now'); }
  assert.equal(T.spoil.get(A), 'npc-ost'); assert.equal(T.isCap[OST], 0);
  for (const k of ['count', 'lost', 'label', 'claimUsed']) assert.equal(T[k].length, T.list.length, k);
  assert.equal(held(T, 'east'), held(b, 'east'), 'nobody else grows or shrinks'); assert.equal(held(T, 'npc-zee'), held(b, 'npc-zee')); assert.equal(held(T, 'me'), held(b, 'me') + 1);
  assert.deepEqual([...ctx.npcDown(null)], ['npc-ost']); assert.equal(ctx.npcFell('npc-ost', null), true); assert.deepEqual(J(ctx.npcsUp(null).map(x => x.id)), ['npc-zee']);
  assert.equal(ctx.npcFell('npc-ost', FT - 1), false, 'it stood until then');
});

test('its capital goes in the final assault alone: a conquest of that hex at any other moment, or by anyone else, counts for nothing', () => {
  const T = (n, F = FALL) => map([west({ conq: n }), east()], F ? [F] : []).T;
  assert.equal(who(T([...BEFORE, took(OST, FT)], null), OST), 'npc-ost', 'no fall on record');
  assert.equal(who(T([...BEFORE, took(OST, FT - 5000)]), OST), null);
  assert.equal(who(map([west({ conq: BEFORE }), east({ conq: [took(OST, FT)] })], [FALL]).T, OST), null, 'not the one that made the assault');
});

test('after the fall its land is claimed like any other; a conquest from it is worth nothing any more', () => {
  const NEAR = at(17, 30), ns = [west({ conq: [...BEFORE, took(OST, FT), took(at(18, 31), FT + DAY)] }), east({ claims: [{ c: B, t: FT + 2 * DAY }, { c: NEAR, t: FT + 3 * DAY }] })], { T } = map(ns, [FALL]);
  assert.equal(who(T, B), 'east'); assert.equal(who(T, NEAR), 'east', 'beside its capital too'); assert.equal(who(T, at(18, 31)), null);
  assert.equal(who(map([ns[0], east({ claims: [{ c: NEAR, t: FT - DAY }] })], [FALL]).T, NEAR), null, 'one laid there while it stood is refused still');
});

test('land it had taken from others goes back to them, and what others took from it stays theirs', () => {
  const ns = [west({ conq: [...BEFORE, took(OST, FT)] }), east({ conq: [{ c: E1, t: T0 + 4 * DAY, n: 'npc-ost' }, took(B, T0 + 5 * DAY)] })];
  assert.equal(who(map(ns.map(n => ({ ...n, conq: n.conq.filter(e => e.t < FT) }))).T, E1), 'npc-ost');
  const { T } = map(ns, [FALL]); assert.equal(who(T, E1), 'east'); assert.equal(T.occ[E1], 0); assert.equal(who(T, B), 'east');
});

test('the map of a day before the fall still has it, and a nation founded since may settle on its land', () => {
  const ns = [west({ conq: [...BEFORE, took(OST, FT)] }), east(), { id: 'new', name: 'New', loc: at(18, 33), founded: FT + 3 * DAY }];
  const then = map(ns, [FALL], FT - DAY / 2).T; assert.equal(who(then, OST), 'npc-ost'); assert.equal(then.byId.new, undefined);
  const { T } = map(ns, [FALL]); assert.equal(who(T, at(18, 33)), 'new'); assert.equal(held(T, 'new'), held(T, 'east'), 'its first land is as large as anyone’s, over what Ostmark left'); assert.equal(who(T, A), 'me', 'and not over the conqueror’s');
});

/* ── the siege, as the page judges it ── */
test('a computer nation’s capital is besieged like any other once its other cities are gone', () => {
  const why = cut('function wrSiegeWhy(T,id,now){', '\nfunction wrRefresh('), T = { byId: { 'npc-ost': 0, me: 1 }, list: [{ id: 'npc-ost', cap: 5 }, { id: 'me' }], owner: { 5: 0, 7: 0, 9: 1 } };
  const run = (o = {}) => vm.runInNewContext(why + ';wrSiegeWhy(T,"npc-ost",1)', { T, S: { mode: 'world' }, findNation: () => ({ npc: true, n: { name: 'Ostmark', capital: 'Ostburg' } }), iAmHidden: () => false, warWith: () => ({ war: true, direct: true, g: 'c' }), WAR_GOALS: { b: { n: 'Border war' } },
    wrSafeUntil: () => 0, wrSiege: () => null, myId: () => 'me', npcCities: () => [{ c: 5, cap: true, nm: 'Ostburg' }, { c: 7, nm: 'Elm' }, { c: 9, nm: 'Oak' }], npcGone: () => false, list: L => L.join(' and '), wrCapExposed: () => true, wrCapReach: () => true, ...o });
  assert.equal(run(), 'Ostburg can be besieged once Ostmark has lost its other city: it still holds Elm.');
  T.owner[7] = 1; assert.equal(run(), ''); T.owner[7] = 0; assert.equal(run({ npcGone: (id, c) => c.c === 7 }), '', 'a city razed or taken over is none of its');
  T.owner[7] = 1; assert.match(run({ wrCapExposed: () => false }), /every hex around it/); assert.match(run({ warWith: () => ({ war: true, direct: true, g: 'b' }) }), /Only a war of conquest/);
});

/* ── the roll of the dice ── */
const R = DATA.regions.find(r => r.id === 'meridian'), IDS = R.npcs.map(x => x.id);
test('each computer nation still standing rolls once, at 30%', () => {
  assert.equal(COND_P, 0.3); let k = 0;
  assert.deepEqual(condemners('meridian', IDS[0], { [IDS[1]]: { t: 1 } }, () => { k++; return 0.1; }), IDS.slice(2), 'neither the one that fell nor one that fell before'); assert.equal(k, IDS.length - 2);
  assert.deepEqual(condemners('meridian', IDS[0], {}, () => 0.3), []); assert.deepEqual(condemners('meridian', IDS[0], {}, () => 0.2999), IDS.slice(1));
  let n = 0; for (let i = 0; i < 4000; i++) n += condemners('meridian', IDS[0], {}).length;
  const share = n / 4000 / (IDS.length - 1); assert.ok(Math.abs(share - 0.3) < 0.02, 'about three in ten: ' + share);
  assert.ok(src.includes('NPC_COND_P=0.3;'), 'the guide says the same');
});
test('what the server keeps of a fall', async () => {
  const kept = {}, tx = { set: (r, v) => { kept[r.path] = v; }, get: async r => ({ exists: r.path in kept, get: k => kept[r.path][k] }) }, db = { doc: path => ({ path }) };
  assert.equal(await npcFell(tx, db, 'meridian', IDS[0]), false);
  npcFallPut(tx, db, 'meridian', {}, IDS[0], { t: 5, by: 'a', an: 'West', dn: 'Ost', id: 's', cd: [IDS[1]] });
  npcFallPut(tx, db, 'meridian', npcFallsOf(await tx.get(db.doc('npcFalls/meridian'))), IDS[2], { t: 3, by: 'b', an: 'East', dn: 'Zee', id: 'z', cd: [] });
  assert.deepEqual(kept['assemblyRegions/meridian'], { npcf: 3 }, 'the Assembly’s view is read again at once');
  assert.equal(await npcFell(tx, db, 'meridian', IDS[0]), true); assert.equal(await npcFell(tx, db, 'meridian', IDS[1]), false);
  assert.deepEqual(fallList(await tx.get(db.doc('npcFalls/meridian'))), [{ d: IDS[2], t: 3, a: 'b', an: 'East', dn: 'Zee', id: 'z', cd: [] }, { d: IDS[0], t: 5, a: 'a', an: 'West', dn: 'Ost', id: 's', cd: [IDS[1]] }]);
  for (const x of R.npcs) { assert.ok(Number.isInteger(npcCapital(x.id)), x.id); assert.ok(npcDefence(x.id, Date.now()) > 0); const m = npcMemorial(x.id, Date.now()); assert.equal(m.npc, 1); assert.ok(m.pop > 0 && m.ct >= 1); }
});

/* ── the Assembly ── */
const now = Date.now(), rec = (id, more = {}) => ({ id, n: { name: id, reg: 'meridian', founded: now - 90 * DAY, lastSave: now - 1000, civicAt: now - 80 * DAY, s: { civil: 50, econ: 50, pol: 50 }, asm: { r: 'meridian', e: [], s: [], v: [] }, ...more } });
const engine = (recs, falls, locks = []) => assemblyEngine('meridian', recs, locks, null, { falls });
test('a computer nation that fell has no seat: it does not vote, back a Delegate or table anything, nor can it be named', () => {
  const recs = [rec('a'), rec('b')], c = engine(recs, []).cycle(now), t0 = engine(recs, []).t0(c), gone = IDS[0], F = { d: gone, t: t0 - 1000, a: 'a', an: 'a', dn: 'X', cd: [] };
  const L = { c, k: 'kept-lock', ti: 'A resolution', cat: 'trade', g: 0, by: 'b', bn: 'b', w: 's', lt: t0 }, end = t0 + 3 * DAY - 1;
  const seats = falls => { const e = engine(recs, falls, [L]); return e.tally(L, c, recs, end, null).rows.filter(r => r.npc).map(r => r.id).sort(); };
  assert.deepEqual(seats([]), IDS.slice().sort()); assert.deepEqual(seats([F]), IDS.slice(1).sort());
  assert.deepEqual(seats([{ ...F, t: t0 + DAY }]), IDS.slice(1).sort(), 'nor in a vote that was open when it fell');
  assert.ok(!engine(recs, [F]).delegate(recs, now).npc.some(b => b.x.id === gone));
  for (let k = c; k < c + 60; k++) assert.notEqual(engine(recs, [F]).pick(k, new Set()).by, gone, 'cycle ' + k);
  assert.match(engine(recs, [F]).named(gone, 'c', now, 'b'), /not in the region/); assert.equal(engine(recs, []).named(gone, 'c', now, 'b'), '');
  assert.ok(!engine(recs, [F]).swayPick(L, c, t0, 1, 3).includes(gone));
  assert.equal(engine(recs, IDS.map(d => ({ ...F, d }))).pick(c, new Set()), null, 'with none left, nothing is tabled for the members');
});
test('those that condemn the fall put it to the Assembly together, and vote for it', () => {
  const recs = [rec('a'), rec('b')], c = engine(recs, []).cycle(now), t0 = engine(recs, []).t0(c), cd = IDS.slice(1, 4), F = { d: IDS[0], t: t0 - DAY, a: 'a', an: 'a', dn: 'Ostmark', cd };
  const p = engine(recs, [F]).pick(c, new Set());
  assert.equal(p.cat, 'condemn'); assert.equal(p.tg, 'a'); assert.equal(p.by, cd[0]); assert.equal(p.w, 's'); assert.match(p.ti + p.tx, /Ostmark/); assert.match(p.tx, /\ba\b/); assert.ok(p.ti.length <= 80);
  const rows = engine(recs, [F], [{ ...p, lt: t0 }]).tally(p, c, recs, t0 + 3 * DAY - 1, null).rows; for (const id of cd) assert.equal(rows.find(r => r.id === id).v, 1, id);
  const key = p.k; assert.notEqual(engine(recs, [F]).pick(c, new Set([key])).k, key, 'put to the vote once');
  assert.notEqual(engine(recs, [{ ...F, cd: [] }]).pick(c, new Set()).k, key, 'nobody condemned it, so nobody asks');
  assert.notEqual(engine(recs, [{ ...F, t: t0 + 1000 }]).pick(c, new Set()).k, key, 'not before the next cycle'); assert.equal(engine(recs, [{ ...F, t: t0 + 1000 }]).pick(c + 1, new Set()).cat, 'condemn');
  assert.notEqual(engine(recs, [{ ...F, t: t0 - 13 * DAY }]).pick(c, new Set()).k, key, 'it lapses like any proposal');
  /* one that condemned it and has fallen since is not among them */
  const G = { d: cd[0], t: t0 - DAY / 2, a: 'b', an: 'b', dn: 'Y', cd: [] }; assert.equal(engine(recs, [F, G]).pick(c, new Set()).by, cd[1]);
  /* a conqueror in its first fortnight cannot be condemned, as by any motion */
  assert.notEqual(engine([rec('a', { founded: now - 5 * DAY, civicAt: now - 4 * DAY }), rec('b')], [F]).pick(c, new Set()).cat, 'condemn');
  /* a member's proposal with more support goes first */
  const lots = [...Array(5)].map((_, i) => rec('m' + i)); recs[1].n.asm.p = { t: t0 - DAY, ti: 'Free bread', tx: 'x', c: 'trade', g: 0 }; const k = 'b~' + (t0 - DAY).toString(36);
  for (const r of lots) r.n.asm.s = [{ k, t: t0 - 1000 }]; assert.equal(engine([...recs, ...lots], [F]).pick(c, new Set()).k, k);
});

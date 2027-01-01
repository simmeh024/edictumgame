// The military buildings move to the first base (#808; functions/ca-move-core.js, functions/ca-bld-move.js and
// game/parts/js/2027-01-01-ca-bld-move.js; docs/ca-bld-move.md).
// This checks that:
//   - upgrades are kept: each city building arrives at the level its upgrades come to, the best of several counts, and what is
//     paid for (under way, queued, a retool) counts as finished; the Naval Dockyard and the Fortress stay;
//   - at the base nothing is lowered, no slot is taken, the base rises to what its highest building needs, a build it
//     overtakes keeps its payment, and the Staff HQ stays one per nation; every level is sealed as the ledger expects;
//   - a nation with no base is moved when it founds its first, and no nation twice;
//   - the nation's saved record is never written, by any path;
//   - the page: a moved building leaves its block, its queue and its upkeep, keeps what it did for the nation, and comes back
//     by itself when the switch is off; the blocks are held for the turn-back's 48 hours in a real region and free at once in
//     the Forbidden Reach; the five can be built in no city any more; the base's own count where one is asked for;
//   - a Staff HQ counts as the General Staff (bases, conquests), and strengthens its nation's divisions, not a Home Guard.
// On the emulators: test/ca-bld-move-store.test.mjs (test:admin). In the browser: test/ca-bld-move-e2e.mjs.
//   node --test test/ca-bld-move.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as C from '../functions/ca-move-core.js';
import * as B from '../functions/ca-bld-core.js';
import { MOVE_STEP, moveLines, moveRun } from '../functions/ca-bld-move.js';
import { musterDigest, totalsOf } from '../functions/ca-muster-day.js';
import { basesAllowed } from '../functions/ca-base-levels.js';
import { conqCapOf } from '../functions/war-rules.js';
import { fightCfg, fightOut } from '../functions/ca-fight.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { CA_GOLIVE } from '../functions/ca-golive.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const VALS = Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, 'def' in e ? e.def : null]));
const NOW = 1_800_000_000_000, H = 36e5, DAY = 864e5, J = v => JSON.parse(JSON.stringify(v));
const old = (k, x = {}) => ({ k, s: NOW - 9 * DAY, d: NOW - 8 * DAY, ...x });
const rec = (...cities) => ({ cities: cities.map((b, i) => ({ id: 'c' + i, c: i, b })) });
const base = (id, lv, o = {}) => ({ id, reg: 'forbidden', c: 5, k: 'fort', w: 'Aquila', nm: 'Fort Aquila', lv, at: NOW - DAY, p: {}, n: 1, cv: 3, ...o });
const into = (bases, got, home = bases[0].id) => C.moveInto({ bases, home, got, now: NOW, cv: 7 });

/* ── the levels ── */

test('upgrades are kept: one level for the building and one for each upgrade, V at most', () => {
  const lv = [0, 1, 2, 3, 4, 5].map(ug => C.movedLevel(old('barracks', ug ? { ug } : {})));
  assert.deepEqual(lv, [1, 2, 3, 4, 5, 5]);
  for (const k of ['barracks', 'milhosp', 'armoury', 'drillyard']) assert.equal(C.movedLevel(old(k, { ug: 3 })), 4, k);
  /* a record from before the coloured upgrades says its level in lv */
  assert.deepEqual([C.movedLevel(old('barracks', { lv: 2 })), C.movedLevel(old('barracks', { lv: 3 }))], [5, 5]);
  /* a level never falls as upgrades rise, and every level is one a base building may have */
  for (const T of [C.MOVE_LV, C.MOVE_GS, C.MOVE_HC]) { assert.equal(T.length, 6); T.forEach((v, i) => assert.ok(v >= 1 && v <= B.BLD_TOP && (!i || v >= T[i - 1]))); }
});
test('the General Staff arrives at I to III, High Command at IV or V: a Staff HQ of level IV is High Command', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(ug => C.movedLevel(old('staffhq', { ug }))), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(ug => C.movedLevel(old('staffhq', { tr: 2, ln: 'blitz', ug }))), [4, 4, 4, 5, 5, 5]);
  for (const ug of [0, 5]) for (const tr of [undefined, 2]) assert.equal(B.bldHQ([base('a', 5, { bb: { staff: { lv: C.movedLevel(old('staffhq', { tr, ug })) } } })]), tr ? 2 : 1, 'the tier is the same after the move');
});
test('what is paid for counts as finished: a building under way, upgrades under way and queued, a retool', () => {
  assert.equal(C.movedLevel({ k: 'barracks', s: NOW, d: NOW + 4 * H }), 1, 'being built');
  assert.equal(C.movedLevel({ k: 'barracks', s: NOW + H, d: NOW + 4 * H, q: 1 }), 1, 'waiting in the queue');
  assert.equal(C.movedLevel(old('barracks', { ug: 1, uu: { u: 2, s: NOW, d: NOW + H } })), 3, 'an upgrade under way');
  assert.equal(C.movedLevel(old('barracks', { uu: { u: 1, s: NOW, d: NOW + H }, uq: [{ u: 2, s: NOW + H, d: NOW + 2 * H }, { u: 3, s: NOW + 2 * H, d: NOW + 3 * H }] })), 4, 'and those queued');
  assert.equal(C.movedLevel(old('barracks', { ug: 1, uq: [{ u: 4 }] })), 2, 'not one that skips a step');
  assert.equal(C.movedLevel(old('staffhq', { ug: 2, tu: { l: 2, ln: 'occupy', d: NOW + H } })), 4, 'a retool to High Command');
});
test('the best of several counts; the Dockyard, the Fortress and everything else stay; no broken record breaks it', () => {
  const n = rec([old('barracks'), old('armoury', { ug: 2 }), old('dockyard', { ug: 5 }), old('fortress', { ug: 5 }), old('farm')], [old('barracks', { ug: 3 }), old('milhosp'), old('wall')], [old('barracks', { ug: 1 })]);
  assert.deepEqual(C.movedOf(n), { barracks: 4, depot: 3, hospital: 1 });
  for (const x of [null, {}, { cities: 'x' }, { cities: [null, 3, { b: 5 }, { b: [null, 4, {}, { k: '__proto__', d: 1 }, { k: 'barracks' }, { k: 'barracks', d: 'soon' }] }] }]) assert.deepEqual(C.movedOf(x), {});
  assert.deepEqual(Object.values(C.MOVE_BLD).sort(), Object.keys(B.BLD).filter(k => B.BLD[k].from && k !== 'armoury').sort().filter(k => Object.values(C.MOVE_BLD).includes(k)));
  for (const k of Object.values(C.MOVE_BLD)) assert.ok(B.BLD[k], k);
});

/* ── at the base ── */

test('into an empty base: each at its level, no slot taken, the base raised to what the highest needs, each level sealed', () => {
  const b = base('a', 1, { mu: true, mvu: NOW + DAY }), got = { barracks: 4, depot: 1, staff: 2 }, M = into([b], got);
  assert.equal(M.bases.length, 1);
  const a = M.bases[0];
  assert.equal(a.lv, 4); assert.deepEqual(Object.fromEntries(Object.keys(a.bb).map(k => [k, a.bb[k].lv])), got);
  for (const k in a.bb) { assert.equal(a.bb[k].mu, true); assert.equal(a.bb[k].done, NOW); assert.deepEqual(a.bb[k].pays, []); }
  assert.equal(B.bldUsed(a), 0, 'none takes a slot'); assert.equal(a.mvu, b.mvu, 'the rest of the base as it was');
  assert.deepEqual(M.entries, [{ k: 'bld', x: 'a_barracks', v: 4 }, { k: 'bld', x: 'a_depot', v: 1 }, { k: 'bld', x: 'a_staff', v: 2 }, { k: 'base', x: 'a', v: 4 }]);
  assert.equal(ledgerNext(ledgerEmpty(), M.entries, { now: NOW, o: C.MOVE_O }).sealed.length, 4, 'the ledger takes them');
  assert.deepEqual(M.levels, got); assert.deepEqual(b, base('a', 1, { mu: true, mvu: NOW + DAY }), 'the document given is not changed');
  /* the free slots are the base's own still: the next building may start */
  assert.equal(B.bldWhy(VALS, a, 'motor', []), '');
});
test('a base that is higher already is not lowered, nor one of its buildings; one built there stands where it stood', () => {
  const b = base('a', 5, { bb: { barracks: { lv: 5, at: 1, done: 2, p: { iron: 3 }, cv: 2, pays: ['p1'] }, motor: { lv: 2, pays: ['p2'] } } }), M = into([b], { barracks: 2, hospital: 3 }), a = M.bases[0];
  assert.equal(a.lv, 5); assert.equal(a.bb.barracks.lv, 5); assert.deepEqual([a.bb.barracks.pays, a.bb.barracks.done, a.bb.barracks.mu], [['p1'], 2, true], 'its own, and its slot is free');
  assert.deepEqual(a.bb.motor, b.bb.motor); assert.equal(B.bldUsed(a), 1, 'only the Motor Pool takes one');
  assert.deepEqual(M.entries, [{ k: 'bld', x: 'a_hospital', v: 3 }], 'nothing sealed for a level that did not change');
});
test('a build of the same building under way: overtaken, it is done with and its payment stays spent; else it goes on', () => {
  const bu = { k: 'barracks', lv: 1, at: NOW - H, end: NOW + H, pay: 'pay1' }, a = into([base('a', 1, { bu })], { barracks: 3 }).bases[0];
  assert.equal(a.bu, undefined); assert.deepEqual(a.bb.barracks.pays, ['pay1']); assert.ok(B.bldPays(a).includes('pay1'), 'never paid with again');
  const other = into([base('a', 1, { bu: { ...bu, k: 'motor' } })], { barracks: 3 }).bases[0];
  assert.equal(other.bu.k, 'motor');
});
test('a base being raised is left to finish; what moved in stands above its level until then', () => {
  const up = { lv: 2, at: NOW - H, end: NOW + H, pay: 'u1' }, M = into([base('a', 1, { up })], { barracks: 4 });
  assert.equal(M.bases[0].lv, 1); assert.deepEqual(M.bases[0].up, up); assert.equal(M.bases[0].bb.barracks.lv, 4);
  assert.ok(!M.entries.some(e => e.k === 'base'));
});
test('one Staff HQ per nation: it goes to the base that has one, or is building one; the others to the first', () => {
  const two = [base('a', 2), base('b', 3, { at: NOW, bb: { staff: { lv: 2, pays: [] } } })], M = into(two, { barracks: 1, staff: 4 });
  const a = M.bases.find(x => x.id === 'a'), b = M.bases.find(x => x.id === 'b');
  assert.equal(a.bb.staff, undefined); assert.equal(b.bb.staff.lv, 4); assert.equal(a.bb.barracks.lv, 1); assert.equal(a.lv, 2, 'the first base rises for what stands there alone');
  const w = into([base('a', 2), base('b', 3, { bu: { k: 'staff', lv: 1, pay: 'q' } })], { staff: 2 });
  assert.deepEqual(w.bases.map(x => x.id), ['b']); assert.equal(w.bases[0].bu, undefined);
  assert.equal(into([base('a', 1)], { staff: 5 }).bases[0].lv, 5);
});
test('twice comes to the same, and nothing to move changes no base', () => {
  const one = into([base('a', 1)], { barracks: 3, drill: 2 }), again = into(one.bases, { barracks: 3, drill: 2 });
  assert.deepEqual(again.bases, []); assert.deepEqual(again.entries, []);
  const more = into(one.bases, { barracks: 4, drill: 1 });
  assert.equal(more.bases[0].bb.barracks.lv, 4); assert.equal(more.bases[0].bb.drill.lv, 2, 'never lowered');
  assert.deepEqual(into([base('a', 1)], {}).bases, []);
});
test('a first base founded after the muster takes the buildings in; not a nation that was not mustered, had its move, or holds a base', () => {
  const n = rec([old('barracks', { ug: 2 })]), bare = { ...base('x', 1) }; delete bare.id;
  const go = (army, own = []) => C.moveFirst({ army, rec: n, own, id: 'n1', base: bare, reg: 'forbidden', now: NOW, cv: 7 }), M = go({ mu: { t: 1 } });
  assert.equal(M.base.lv, 3); assert.equal(M.base.bb.barracks.lv, 3); assert.equal(M.base.id, undefined, 'the document without its id');
  assert.deepEqual(M.mb, { t: NOW, g: 'forbidden', b: 'n1', l: { barracks: 3 }, cv: 7 });
  assert.equal(go({}), null); assert.equal(go({ mu: { t: 1 }, mb: { t: 2, g: 'forbidden' } }), null);
  assert.equal(go({ mu: { t: 1 }, mb: { t: 2, g: 'meridian' } }).base.lv, 3, 'moved in another region: they go into its first base here too');
  assert.equal(go({ mu: { t: 1 } }, [base('a', 1)]), null);
  const none = C.moveFirst({ army: { mu: { t: 1 } }, rec: {}, own: [], id: 'n1', base: bare, reg: 'forbidden', now: NOW, cv: 7 });
  assert.deepEqual([none.base, none.entries, none.mb.l], [bare, [], {}], 'without buildings it is marked all the same, and may not build them in a city');
});

/* ── the server's half ── */

test('the saved nation is read and never written; the go-live step comes after the muster; the real regions by it alone', async () => {
  const src = read('functions/ca-bld-move.js') + read('functions/ca-move-core.js');
  assert.ok(!/(set|update|delete|create)\((db\.doc\()?'nations/.test(src)); assert.equal(src.match(/nations\//g).filter(Boolean).length >= 1, true);
  assert.deepEqual(CA_GOLIVE.ca1.steps.map(s => s.id), ['muster', 'buildings', 'npcs', 'pause']); assert.equal(CA_GOLIVE.ca1.steps[1], MOVE_STEP); assert.ok(Object.isFrozen(MOVE_STEP));
  assert.equal(CA_GOLIVE.ca1.ready, false); assert.deepEqual([...CA_GOLIVE.ca1.back], [], 'turning back needs no step for it');
  await assert.rejects(moveRun(null, {}), e => e.details.code === 'ca_off'); await assert.rejects(moveRun(null, { where: 'world' }), e => e.details.code === 'ca_off');
});
test('the report: what would move, how high the bases would stand, who waits, and who was mustered before', () => {
  const row = o => ({ reg: 'forbidden', uid: 'u', units: 5, mix: {}, divs: [3, 2], base: { c: 4, how: 'own' }, ...o });
  const rows = [row({ uid: 'a', bld: { barracks: 3, staff: 4 } }), row({ uid: 'b', bld: { barracks: 1 } }), row({ uid: 'c' }), row({ uid: 'd', base: { c: -1, how: 'none' }, bld: { depot: 2 }, wait: true }), row({ uid: 'e', already: true, base: { have: 'x' }, bld: { hospital: 1 } })];
  const t = totalsOf(rows);
  assert.deepEqual(J(t.bld), { n: 3, k: { barracks: 2, staff: 1, hospital: 1 }, lv: { 4: 1, 1: 1 }, wait: 1, late: 1 });
  const L = moveLines({ totals: t }).join(' ');
  assert.match(L, /^3 nations would move military buildings to a first base: 2 Barracks blocks, 1 Field Hospital, 1 Staff HQ\./); assert.match(L, /1 at level 1, 1 at level 4/); assert.match(L, /1 nation would keep them in the cities/); assert.match(L, /turning ca1 back puts each building back/);
  assert.deepEqual(moveLines({ totals: totalsOf([row({})]) }), ['No nation has a building to move.']);
  /* a confirmation no longer fits once a nation mustered before has been moved */
  assert.notEqual(musterDigest({ rows }), musterDigest({ rows: rows.map(r => (r.uid === 'e' ? row({ uid: 'e', already: true, base: { have: 'x' } }) : r)) }));
});
test('a Staff HQ counts as the General Staff: for the bases a nation may hold, and the land it may take', () => {
  const at = lv => [base('a', 5, lv ? { bb: { staff: { lv } } } : {})], n = { pop: 1, peak: 1, popAt: NOW, stocks: {} };
  assert.deepEqual([0, 1, 3, 4, 5].map(lv => B.bldHQ(at(lv))), [0, 1, 1, 2, 2]); assert.equal(B.bldHQ(undefined), 0);
  assert.deepEqual([0, 1, 4].map(lv => basesAllowed(VALS, n, NOW, at(lv)).gs), [0, 1, 2]);
  assert.deepEqual([0, 1, 2].map(q => conqCapOf({}, NOW, q)), [28, 33, 38]); assert.equal(conqCapOf(rec([old('staffhq', { tr: 2 })]), NOW, 1), 38, 'the better of the two');
  assert.match(read('functions/ca-march.js'), /conqCapOf\(rec, now, bldHQ\(mine\.docs/);
});
test('it strengthens its nation’s divisions in battle, attack and defence, and not a Home Guard', () => {
  /* CI's stand-in numbers (tools/ca-balance.mjs), never the game's; and the Staff HQ's made up, so the counts are plain */
  const V = { ...VALS, ...STAND_IN, 'battle.dig': 0.3, 'bb.army': [0.025, 0.03, 0.035, 0.04, 0.05], 'battle.cap.support': 0.25 }, at = lv => [base('a', 5, { bb: { staff: { lv } } })];
  assert.equal(B.bldArmy(V, at(1)), 0.025); assert.equal(B.bldArmy(V, [base('b', 1), ...at(5)]), 0.05); assert.equal(B.bldArmy(V, []), 0); assert.equal(B.bldArmy({ ...V, 'bb.army': null }, at(5)), 0, 'nothing while its numbers are unset');
  const C1 = fightCfg(V); assert.deepEqual(C1.missing, []);
  const u = c => [{ i: 0, m: 'boltRifle', mk: 1, branch: 'infantry', tier: 1, count: c, sections: 0, exp: 1, morale: 1 }], side = (id, c) => ({ divs: { [id]: { units: u(c) } } });
  const go = (staff, o = {}) => fightOut({ A: side('e', 100), D: side('d', 100), div: 'e', cands: [{ div: 'd', dug: false }], guard: [], where: { terrain: 'lowland', forest: false }, sea: false, mountainTroops: false, C: C1, roll: 0.99, staff, ...o });
  const r0 = go({}), ra = go({ att: 0.05 }), rd = go({ def: 0.05 });
  assert.ok(Math.abs(ra.att / r0.att - 1.05) < 1e-9 && ra.def === r0.def); assert.ok(Math.abs(rd.def / r0.def - 1.05) < 1e-9 && rd.att === r0.att);
  const g0 = go({}, { cands: [], guard: u(50) }), g1 = go({ def: 0.05 }, { cands: [], guard: u(50) });
  assert.equal(g1.def, g0.def, 'a Home Guard has none of it');
});

/* ── the page ── */

const src = gameSource(), PART = read('game/parts/js/2027-01-01-ca-bld-move.js');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
/* the part with the game around it stubbed: what each function did before it is wrapped is plain to see */
function load(o = {}) {
  const ctx = { Math, Object, Array, Set, Map, Number, Date: class extends Date { static now() { return ctx.now; } }, now: NOW, regNow: () => ctx.now, DAY, window: {}, on: true, since: 0, hold: 0, S: { nation: null },
    BUILDINGS: { barracks: { n: 'Barracks', army: 0.06, up: { food: 1 } }, armoury: { n: 'Arsenal', army: 0.02, up: { iron: 1 } }, milhosp: { n: 'Military Hospital' }, staffhq: { n: 'General Staff', army: 0.025 }, drillyard: { n: 'Drill Ground' }, farm: { n: 'Farm' } },
    CX_LV: [1, 1.2, 1.4, 1.6, 1.8, 2], GS_K: 'staffhq', CT_MOVED: { of: () => null, add: null }, CAB: { mine: [], sum: new Map() }, NOTIF_SOURCES: [],
    REG: { id: 'bluewater' }, CA_REG: 'forbidden', caHere: () => ctx.on, caSinceLive: () => ({ ca1: ctx.since }), cabMine: () => ctx.CAB.mine, myId: () => 'me', cityList: n => n.cities || [], cityEpochKey: () => 'k', esc: s => String(s), c3Until: t => 'T' + t,
    list: a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)), bEff: (k, t) => ({ ...ctx.BUILDINGS[k], army: 0.05, tier: t }), bldAgg: () => false, rsFxN: () => ({ bx: null }), cxUps: b => b.ug || 0,
    blkOf: () => ({ n: 6 }), blkMs: ct => ({ v: ct.done.length }), blkFullText: () => 'Full.', blkProblem: () => ({ k: 'room', t: 'All blocks are in use.' }), buildProblem: () => null, nationBuilt: () => false, aStanding: () => ({ farm: 2 }), xuHave: () => null,
    gsBest: () => ({ l: 1, ln: '', b: {}, c: { nm: 'Oldport' } }), gsOwn: () => ({ l: 0, ln: '', b: null, c: null }), milOwn: () => -1, drHosts: () => new Set(), cxLately: () => '', ...o };
  vm.createContext(ctx); vm.runInContext(PART.replace(/^const /gm, 'var '), ctx);
  return ctx;
}
const ME = { founded: 1, seed: 's' }, moved = (ctx, n = ME) => { ctx.S.nation = n; ctx.CAB.sum.set('me', { mb: NOW - DAY, bases: [{}] }); ctx.CAB.mine = [base('a', 4, { bb: { barracks: { lv: 4, mu: true }, depot: { lv: 1, mu: true }, staff: { lv: 2, mu: true } } })]; return ctx; };

test('the page: the same five buildings as the server’s, and the mark read only while the switch is on', () => {
  const c = load(); assert.deepEqual(J(c.MV_B), J(C.MOVE_BLD)); assert.equal(c.MV_HIGH, B.HQ_HIGH);
  c.CAB.sum.set('x', { mb: 5 }); c.CAB.sum.set('y', { mb: 0 });
  assert.deepEqual([c.CT_MOVED.of('x') === c.MV_B, c.CT_MOVED.of('y'), c.CT_MOVED.of('z')], [true, null, null]); assert.equal(c.cityEpochKey(), 'k|x5');
  c.on = false; assert.equal(c.CT_MOVED.of('x'), null, 'turned back, every building is where it was'); assert.equal(c.cityEpochKey(), 'k');
});
test('the page: a moved building is out of the blocks, the upkeep and the queue, and back by itself', () => {
  const ST = cut('function cityState(T){', '\n}\nfunction cityDefMult(');
  assert.match(ST, /const gone=CT_MOVED\.of\(x\.id\);/); assert.match(ST, /if\(gone&&gone\[b\.k\]\)\{mv\.push\(b\);continue;\}if\(b\.d<=now\)done\.push\(b\.k\);else prog\.push\(b\);/); assert.match(ST, /if\(CT_MOVED\.add\)CT_MOVED\.add\(all,agg,now\);/);
  const W = cut('function bqWorks(n,now,all){', '\nfunction bqUpList('), c = { BUILDINGS: { barracks: {}, farm: {} }, CT_MOVED: { of: () => ({ barracks: 1 }) }, myId: () => 'me', cityList: n => n.cities, bPaid: () => ({}), bqUpRaw: b => b.uq || [], bqUpList: () => ({}), bqWallRaw: () => [] };
  vm.createContext(c); vm.runInContext(W, c);
  const n = { cities: [{ id: 'c', b: [{ k: 'barracks', s: 0, d: 50, uq: [{ u: 1, s: 50, d: 90 }] }, { k: 'farm', s: 0, d: 60 }] }] };
  assert.deepEqual(J(c.bqWorks(n, 10).map(w => w.id)), ['c:farm'], 'nobody can cancel a moved work for a refund'); assert.equal(c.bqWorks(n, 10, true).length, 3, 'the server’s own list still has them all');
  c.CT_MOVED.of = () => null; assert.equal(c.bqWorks(n, 10).length, 3);
  assert.match(src, /bs\.push\(o\);if\(bs\.length>=30\)break;/, 'a full city of 25 blocks keeps its five moved buildings in the record too');
});
test('the page: what a moved building did for its nation it still does, whoever holds its city; nothing for the city', () => {
  const c = load(), agg = [{ dev: 3, army: 0, up: { food: 0 } }, { dev: 0, army: 0, up: {} }];
  const ct = { fi: 0, hi: 1, fn: {}, ug: { barracks: 2, milhosp: 3 }, tr: { staffhq: { t: 2, ln: 'blitz' } }, mv: [old('barracks', { ug: 2 }), old('milhosp', { ug: 3 }), old('staffhq', { tr: 2 }), { k: 'armoury', d: NOW + H }] };
  c.CT_MOVED.add([ct, { fi: 1, hi: 1 }], agg, NOW);
  assert.ok(Math.abs(agg[0].army - (0.06 * 1.4 + 0.05)) < 1e-12); assert.equal(agg[0].dev, 6, 'not one still being built'); assert.equal(agg[0].mil.milhosp, 4); assert.deepEqual(agg[0].up, { food: 0 }, 'no upkeep'); assert.equal(agg[1].army, 0);
  c.CT_MOVED.add([{ ...ct, fi: undefined }], agg, NOW); assert.equal(agg[0].dev, 6, 'a nation that is not on the map');
  c.rsFxN = () => ({ bx: { barracks: 0.1 } }); const a2 = [{ dev: 0, army: 0 }]; c.CT_MOVED.add([{ ...ct, mv: ct.mv.slice(0, 1) }], a2, NOW); assert.ok(Math.abs(a2[0].army - 0.06 * 1.4 * 1.1) < 1e-12, 'with what research adds to it');
});
test('the page: freed blocks are free at once in the Forbidden Reach, and after the turn-back’s 48 hours in a real region', () => {
  const c = load(), ct = { mv: [1, 2] };
  assert.equal(c.blkOf(ct).n, 6, 'the Reach has no go-live time'); assert.equal(c.blkProblem(ct).t, 'All blocks are in use.');
  c.since = NOW - 47 * H; assert.deepEqual(J(c.blkOf(ct)), { n: 4, held: 2 }); assert.equal(c.blkOf({}).n, 6, 'a city nothing moved from');
  assert.equal(c.blkProblem(ct).t, `All blocks are in use. 2 blocks are kept free until T${NOW + H}.`); assert.match(c.blkFullText(ct), /^Full\. 2 blocks are kept free/);
  c.REG = { id: 'forbidden' }; assert.equal(c.blkOf(ct).n, 6, 'free at once in the Reach, after a go-live of the real regions too'); c.REG = { id: 'bluewater' };
  c.since = NOW - 48 * H; assert.equal(c.blkOf(ct).n, 6); assert.equal(c.MV_HOLD, 48 * H);
  assert.match(read('functions/ca-golive.js'), /48 \* (3600e3|3600000|36e5)|48 hours/);
  /* a moved building in gold keeps its share of the city's milestone block */
  const g = { done: ['farm'], mv: [old('barracks'), { k: 'armoury', d: NOW + H }] }; assert.equal(c.blkMs(g, null, NOW).v, 2); assert.deepEqual(g.done, ['farm']); assert.equal(c.blkMs({ done: ['farm'] }).v, 1);
});
test('the page: none of the five is built in a city any more, and it says where; nobody else’s city changes', () => {
  const c = moved(load()), n = c.S.nation;
  assert.deepEqual(J(c.buildProblem(n, {}, 'barracks')), { k: 'have', t: 'It stands at Fort Aquila now. Upgrade it there.' }); assert.equal(c.buildProblem(n, {}, 'drillyard').t, 'Built at your military base now.');
  for (const k of ['farm', 'dockyard', 'fortress']) assert.equal(c.buildProblem(n, {}, k), null, k);
  assert.equal(c.mvWhy({ founded: 2, seed: 't' }, 'barracks'), '');
  const d = load(); d.S.nation = ME; assert.equal(d.buildProblem(ME, {}, 'barracks'), null, 'a tester not mustered yet may still build one'); d.since = NOW; assert.equal(d.buildProblem(ME, {}, 'barracks').t, 'Built at a military base now.'); d.on = false; assert.equal(d.buildProblem(ME, {}, 'barracks'), null);
});
test('the page: the base’s own count wherever one of them is asked for', () => {
  const c = moved(load()), n = c.S.nation;
  assert.equal(c.nationBuilt(n, 'barracks'), true); assert.equal(c.nationBuilt(n, 'drillyard'), false); assert.equal(c.nationBuilt({ founded: 9 }, 'barracks'), false); assert.equal(c.nationBuilt(n, 'farm'), false);
  assert.deepEqual(J(c.aStanding({ n })), { farm: 2, barracks: 1, armoury: 1, staffhq: 1 });
  assert.equal(c.xuHave(n, { k: ['barracks'], ug: 3 }).c.nm, 'Fort Aquila'); assert.equal(c.xuHave(n, { k: ['barracks'], ug: 4 }), null, 'level IV is three upgrades'); assert.equal(c.xuHave(n, { k: ['university'] }), null);
  /* the General Staff: a moved one counts whoever holds its city; a Staff HQ of level IV is High Command */
  assert.equal(c.gsOwn(n).l, 1); c.CAB.mine[0].bb.staff.lv = 4; const g = c.gsOwn(n); assert.deepEqual([g.l, g.nm, g.c], [2, 'Fort Aquila', null]); assert.equal(c.gsOwn({ founded: 5 }).l, 0);
  const m = load(); moved(m, { ...ME, cities: [{ b: [old('drillyard', { ug: 2 })] }] }); assert.equal(m.milOwn(m.S.nation, 'drillyard'), 2); assert.equal(m.milOwn(m.S.nation, 'dockyard'), -1);
  assert.deepEqual([...c.drHosts({ all: [{ fid: 'me', fi: 3 }, { fid: 'x', fi: 4 }] })], [3]);
  c.on = false; assert.equal(c.nationBuilt(n, 'barracks'), false); assert.equal(c.gsOwn(n).l, 0);
});
test('the page: the city and the bell say where they went', () => {
  const c = moved(load()), ct = { fid: 'me', mv: [old('barracks'), old('armoury')] };
  assert.match(c.cxLately(ct), /data-ca="ca1">The Barracks and Arsenal have moved to Fort Aquila\. Their 2 blocks are free\./); assert.equal(c.cxLately({ ...ct, fid: 'x' }), '', 'not in another nation’s city'); assert.equal(c.cxLately({ fid: 'me' }), '');
  c.since = NOW; assert.match(c.mvNote(ct), new RegExp(`The 2 blocks are free from T${NOW + 48 * H}\\.`));
  const [s] = c.NOTIF_SOURCES, L = s(c.S.nation, NOW); assert.equal(L.length, 1); assert.match(L[0].txt, /moved to Fort Aquila, with their upgrades/); assert.equal(L[0].t, NOW - DAY);
  assert.deepEqual(J(s(c.S.nation, NOW + 20 * DAY)), []); c.on = false; assert.deepEqual(J(s(c.S.nation, NOW)), []);
});

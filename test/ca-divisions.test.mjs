// Divisions, slots and battalions (#800; functions/ca-div-core.js, functions/ca-divisions.js, game/lazy/cadivs.js;
// docs/ca-divisions.md):
//   - the slot record (idea 473): model, experience, peak count, units per mark and wounded crew, made whole; joining
//     units average experience by count; the five bands wear OR-1 to OR-9;
//   - the layout: every count held to the ledger, divisions first in the referee's own order (functions/ca-strength.js
//     heldOf), then each base's reserve; units no battalion names wait at the first base, in its Green battalion;
//   - the three changes and every refusal: forming from the base's reserve (its room by level, the division's slots, a
//     battalion's limit), moving units (same base, same model, room, a free slot) and disbanding (back to the reserve);
//   - a division's type follows what is inside, and its strengths and weaknesses come from the battle formula's tables,
//     the experience, the roles, marks behind and battalions below half;
//   - the requests are checked before anything is read; the ops are ca1's in the gate, behind it in the callable, and
//     paced; the config's numbers and the limits from them;
//   - the game runs the same rules (game/lazy/cadivcore.js is current), the same catalogue and the ledger's counters,
//     and draws a base's divisions and reserve, refusing with the server's words before it asks; the stub follows
//     nothing and draws nothing where ca1 is off;
//   - the tester tools build only the blueprints' units.
// The ops' transactions are tried on the emulators in test/ca-divisions-store.test.mjs, and a division formed in the
// browser in the suite ca-base (test/ca-base-e2e.mjs).   npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as C from '../functions/ca-div-core.js';
import * as D from '../functions/ca-divisions.js';
import { heldOf, armyOf } from '../functions/ca-strength.js';
import { ledgerNext, ledgerCounts, LEDGER_COUNTERS } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf } from '../functions/ca-gate.js';
import { MODELS } from '../functions/ca-models.js';
import { FR_UNIT_MODELS } from '../functions/forbidden-tools.js';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-div-lazy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const no = code => e => e && e.code === code;
const CAT = D.DIV_CAT;
const DEF = k => SCHEMA.entries[k].def;
const VALS = { 'div.slots': DEF('div.slots'), 'battalion.max': DEF('battalion.max'), 'bases.level.divisions': DEF('bases.level.divisions'), 'bases.level.slots': DEF('bases.level.slots') };
const BASES = [{ id: 'B1', at: 10, lv: 1 }, { id: 'B2', at: 20, lv: 2 }];
const LIM = D.divLimits(VALS, BASES);
/* a ledger head of so many units built, Mk 1 unless given as {mark: count} */
function head(units) {
  const e = [];
  for (const [m, v] of Object.entries(units)) for (const [mk, c] of Object.entries(typeof v === 'number' ? { 1: v } : v)) e.push({ k: 'build', m, mk: Number(mk), c });
  return ledgerNext(null, e, { o: 'test', now: 1 }).head;
}
const slot = (m, n, o = {}) => ({ m, x: 0, pk: n, u: { 1: n }, wc: 0, ...o });
const start = (units = { boltRifle: 130, landship: 45 }, army = {}) => C.layoutOf(ledgerCounts(head(units)), army, BASES);

test('the slot record: model, experience, peak, units per mark and wounded crew, made whole', () => {
  assert.deepEqual(C.slotOf({ m: 'landship', x: 1.23456, pk: 3, u: { 2: 5, 1: 4, x: 9, 0: 1, 3: -2, 4: 1.5 }, wc: 2, junk: 1 }), { m: 'landship', x: 1.235, pk: 9, u: { 1: 4, 2: 5 }, wc: 2 }, 'peak at least what it holds; only whole units of real marks');
  assert.deepEqual(C.slotOf({ m: 'boltRifle', u: { 1: 3 } }), { m: 'boltRifle', x: 0, pk: 3, u: { 1: 3 }, wc: 0 }, 'Green, no wounded');
  assert.deepEqual(C.slotOf({ m: 'boltRifle', x: 9, u: {} }).x, 4, 'Legendary at most');
  for (const bad of [null, [], {}, { m: '' }, { m: '__proto__' }, { m: 'a/b' }]) assert.equal(C.slotOf(bad), null, JSON.stringify(bad));
  assert.equal(C.slotCount({ u: { 1: 4, 7: 6 } }), 10);
  /* experience averaged by count (idea 473) */
  assert.equal(C.joinExp(30, 2, 10, 0), 1.5);
  assert.equal(C.joinExp(0, 0, 10, 3), 3);
  assert.deepEqual([...C.EXP_BANDS], ['Green', 'Trained', 'Veteran', 'Elite', 'Legendary']);
  assert.deepEqual([...C.EXP_RANKS], ['OR-1', 'OR-3', 'OR-5', 'OR-7', 'OR-9']);
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(C.ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st', '111th']);
  assert.equal(C.divName({ n: 3 }), '3rd Division');
  assert.equal(C.divName({ n: 1, g: true }), '1st Division (Guard)');
});

test('the layout: held to the ledger in the referee’s order, the rest at the first base in its Green battalion', () => {
  /* nothing named yet: every unit waits at the first base founded, a Green battalion a model */
  const L0 = start();
  assert.equal(L0.home, 'B1');
  assert.deepEqual(L0.rs, { B1: [slot('boltRifle', 130), slot('landship', 45)] });
  assert.deepEqual(L0.loose, {});
  /* with no base the units stay loose */
  assert.deepEqual(C.layoutOf(ledgerCounts(head({ landship: 7 })), {}, []).loose, { landship: { 1: 7 } });
  /* a record that claims more than the ledger holds: divisions first, in id order, as heldOf takes them; then the
     reserves; whatever is over is dropped, and a battalion left with none goes */
  const army = {
    div: {
      Zeta: { b: 'B1', n: 2, s: [slot('boltRifle', 100)] },
      Alpha: { b: 'B1', n: 1, s: [slot('boltRifle', 100), slot('landship', 10)] },
    },
    rs: { B1: [slot('landship', 50), slot('boltRifle', 5)] },
  };
  const H = head({ boltRifle: 130, landship: 45 }), L = C.layoutOf(ledgerCounts(H), army, BASES);
  assert.deepEqual(L.divs.Alpha.s.map(C.slotCount), [100, 10]);
  assert.deepEqual(L.divs.Zeta.s.map(C.slotCount), [30]);
  assert.deepEqual(L.rs.B1.map(s => [s.m, C.slotCount(s)]), [['landship', 35]], 'the reserve gets what the divisions left; the rifles were all taken');
  const R = heldOf(H, army);
  assert.deepEqual(R.divs.map(d => [d.id, d.s.map(s => s.u.reduce((t, [, c]) => t + c, 0))]), [['Alpha', [100, 10]], ['Zeta', [30]]], 'the referee holds the divisions alike');
  /* what the record writes back is the layout again: nothing over, and strength reads it whole */
  const rec = C.layoutRecord(L);
  assert.deepEqual(C.layoutRecord(C.layoutOf(ledgerCounts(H), rec, BASES)), rec, 'stable');
  assert.deepEqual(heldOf(H, rec).over, [], 'no claim beyond the ledger');
  /* fresh units join the first base's Green battalion of their model, not an experienced one */
  const vet = { rs: { B1: [slot('boltRifle', 20, { x: 2 }), slot('boltRifle', 10)] } };
  const L2 = C.layoutOf(ledgerCounts(head({ boltRifle: 50 })), vet, BASES);
  assert.deepEqual(L2.rs.B1.map(s => [s.x, C.slotCount(s), s.pk]), [[2, 20, 20], [0, 30, 30]]);
  /* a later base's reserve keeps its own battalions */
  const L3 = C.layoutOf(ledgerCounts(head({ landship: 12 })), { rs: { B2: [slot('landship', 4)] } }, BASES);
  assert.deepEqual([C.slotCount(L3.rs.B2[0]), C.slotCount(L3.rs.B1[0])], [4, 8]);
  /* the record Firestore keeps has no nested array: u is a map */
  assert.ok(Object.values(rec.div).every(d => d.s.every(s => s.u && !Array.isArray(s.u))));
});

test('forming a division from the base’s reserve, and every refusal', () => {
  const L0 = start();
  const L = C.divForm(L0, { b: 'B1', take: [{ i: 0, u: { 1: 60 } }, { i: 1, u: { 1: 40 } }], id: 'D1', at: 99 }, LIM);
  assert.deepEqual(J(L.divs.D1), { b: 'B1', n: 1, at: 99, s: [slot('boltRifle', 60), slot('landship', 40)] });
  assert.deepEqual(L.rs.B1.map(s => [s.m, C.slotCount(s), s.pk]), [['boltRifle', 70, 70], ['landship', 5, 5]], 'the reserve keeps the rest, its peak down by what went');
  assert.deepEqual(L0.rs.B1.map(C.slotCount), [130, 45], 'the layout handed in is not changed');
  /* refusals */
  assert.throws(() => C.divForm(L, { b: 'B1', take: [{ i: 0, u: { 1: 1 } }], id: 'D2' }, LIM), no('ca_div_room'), 'an Outpost holds one division');
  assert.throws(() => C.divForm(L0, { b: 'B9', take: [{ i: 0, u: { 1: 1 } }], id: 'D2' }, LIM), no('ca_div_base'));
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [], id: 'D2' }, LIM), no('ca_div_empty'));
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 0, u: { 1: 61 } }], id: 'D2' }, LIM), no('ca_div_full'), 'sixty squads a battalion');
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 1, u: { 1: 41 } }], id: 'D2' }, LIM), no('ca_div_full'), 'forty tanks');
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 0, u: { 2: 1 } }], id: 'D2' }, LIM), no('ca_div_short'), 'no Mk 2 there');
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 5, u: { 1: 1 } }], id: 'D2' }, LIM), no('ca_div_slot'));
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 0, u: { 1: 1 } }, { i: 0, u: { 1: 1 } }], id: 'D2' }, LIM), no('ca_div_bad'), 'each reserve battalion once');
  assert.throws(() => C.divForm(L0, { b: 'B1', take: [{ i: 0, u: { 1: 1 } }], id: 'bad/id' }, LIM), no('ca_div_bad'));
  const five = C.layoutOf(ledgerCounts(head({ boltRifle: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 } })), { rs: { B1: [1, 2, 3, 4, 5].map(k => ({ m: 'boltRifle', x: k - 1, u: { [k]: 5 } })) } }, BASES);
  assert.throws(() => C.divForm(five, { b: 'B1', take: [0, 1, 2, 3, 4].map(i => ({ i, u: { [i + 1]: 1 } })), id: 'D2' }, LIM), no('ca_div_slots'), 'four slots a new division');
  /* the wounded come along only with the whole battalion */
  const W = C.layoutOf(ledgerCounts(head({ landship: 10 })), { rs: { B1: [slot('landship', 10, { wc: 6 })] } }, BASES);
  assert.equal(C.divForm(W, { b: 'B1', take: [{ i: 0, u: { 1: 4 } }], id: 'D' }, LIM).divs.D.s[0].wc, 0);
  assert.equal(C.divForm(W, { b: 'B1', take: [{ i: 0, u: { 1: 10 } }], id: 'D' }, LIM).divs.D.s[0].wc, 6);
  /* a Camp holds two; numbers go up from the nation's highest */
  const L2 = C.divForm(C.layoutOf(ledgerCounts(head({ landship: 30 })), { div: { Old: { b: 'B1', n: 4, s: [] } }, rs: { B2: [slot('landship', 30)] } }, BASES), { b: 'B2', take: [{ i: 0, u: { 1: 10 } }], id: 'New' }, LIM);
  assert.equal(L2.divs.New.n, 5);
});

test('moving units: experience averaged by count, peaks, the same base, the same model, room and a free slot', () => {
  let L = C.divForm(start(), { b: 'B1', take: [{ i: 0, u: { 1: 40 } }], id: 'D1' }, LIM);
  /* reserve → the division's battalion of the same model */
  L = C.divMove(L, { from: { b: 'B1', i: 0 }, to: { d: 'D1', i: 0 }, u: { 1: 20 } }, LIM);
  assert.deepEqual([C.slotCount(L.divs.D1.s[0]), L.divs.D1.s[0].pk], [60, 60]);
  assert.throws(() => C.divMove(L, { from: { b: 'B1', i: 0 }, to: { d: 'D1', i: 0 }, u: { 1: 1 } }, LIM), no('ca_div_full'));
  /* reserve → a new slot */
  L = C.divMove(L, { from: { b: 'B1', i: 1 }, to: { d: 'D1' }, u: { 1: 40 } }, LIM);
  assert.deepEqual(L.divs.D1.s.map(s => [s.m, C.slotCount(s)]), [['boltRifle', 60], ['landship', 40]]);
  assert.throws(() => C.divMove(L, { from: { b: 'B1', i: 0 }, to: { d: 'D1', i: 1 }, u: { 1: 1 } }, LIM), no('ca_div_model'), 'rifles never join tanks');
  /* division → reserve: the battalion left keeps its band, its peak drops by what went */
  L = C.divMove(L, { from: { d: 'D1', i: 0 }, to: { b: 'B1' }, u: { 1: 15 } }, LIM);
  assert.deepEqual([C.slotCount(L.divs.D1.s[0]), L.divs.D1.s[0].pk], [45, 45]);
  /* experience: 30 Veterans joined by 10 Green make 40 at 1.5 */
  const V = C.layoutOf(ledgerCounts(head({ boltRifle: 50 })), { div: { D: { b: 'B1', n: 1, s: [slot('boltRifle', 30, { x: 2, pk: 40 })] } }, rs: { B1: [slot('boltRifle', 20)] } }, BASES);
  const V2 = C.divMove(V, { from: { b: 'B1', i: 0 }, to: { d: 'D', i: 0 }, u: { 1: 10 } }, LIM);
  assert.deepEqual([V2.divs.D.s[0].x, C.slotCount(V2.divs.D.s[0]), V2.divs.D.s[0].pk], [1.5, 40, 40]);
  /* Veterans going back to the reserve keep their band: a battalion of their own there */
  const V3 = C.divMove(V, { from: { d: 'D', i: 0 }, to: { b: 'B1' }, u: { 1: 30 } }, LIM);
  assert.deepEqual(V3.rs.B1.map(s => [s.x, C.slotCount(s)]), [[0, 20], [2, 30]]);
  assert.deepEqual(V3.divs.D.s, [], 'the emptied battalion goes; the division stays');
  /* the same base only, and never where it already is */
  const two = C.layoutOf(ledgerCounts(head({ boltRifle: 20 })), { div: { D: { b: 'B2', n: 1, s: [] } }, rs: { B1: [slot('boltRifle', 20)] } }, BASES);
  assert.throws(() => C.divMove(two, { from: { b: 'B1', i: 0 }, to: { d: 'D' }, u: { 1: 1 } }, LIM), no('ca_div_far'));
  assert.throws(() => C.divMove(two, { from: { b: 'B1', i: 0 }, to: { b: 'B2' }, u: { 1: 1 } }, LIM), no('ca_div_far'));
  assert.throws(() => C.divMove(two, { from: { b: 'B1', i: 0 }, to: { b: 'B1' }, u: { 1: 1 } }, LIM), no('ca_div_same'));
  assert.throws(() => C.divMove(V, { from: { d: 'D', i: 0 }, to: { d: 'D', i: 0 }, u: { 1: 1 } }, LIM), no('ca_div_same'));
  assert.throws(() => C.divMove(V, { from: { d: 'Nope', i: 0 }, to: { b: 'B1' }, u: { 1: 1 } }, LIM), no('ca_div_none'));
  assert.throws(() => C.divMove(V, { from: { d: 'D', i: 3 }, to: { b: 'B1' }, u: { 1: 1 } }, LIM), no('ca_div_slot'));
  assert.throws(() => C.divMove(V, { from: { d: 'D', i: 0 }, to: { b: 'B1' }, u: { 1: 31 } }, LIM), no('ca_div_short'));
  /* a full division has no free slot, unless the battalion moving empties one of its own */
  const full = C.layoutOf(ledgerCounts(head({ boltRifle: 50 })), { div: { D: { b: 'B1', n: 1, s: [slot('boltRifle', 10), slot('boltRifle', 10), slot('boltRifle', 10), slot('boltRifle', 10)] } }, rs: { B1: [slot('boltRifle', 10)] } }, BASES);
  assert.throws(() => C.divMove(full, { from: { b: 'B1', i: 0 }, to: { d: 'D' }, u: { 1: 1 } }, LIM), no('ca_div_slots'));
  assert.equal(C.divMove(full, { from: { d: 'D', i: 3 }, to: { d: 'D' }, u: { 1: 10 } }, LIM).divs.D.s.length, 4);
  assert.throws(() => C.divMove(full, { from: { d: 'D', i: 3 }, to: { d: 'D' }, u: { 1: 5 } }, LIM), no('ca_div_slots'));
  /* a mustered battalion over the limit may give units away, never take more (idea 438) */
  const mus = C.layoutOf(ledgerCounts(head({ boltRifle: 100 })), { div: { D: { b: 'B1', n: 1, g: true, s: [slot('boltRifle', 90)] } }, rs: { B1: [slot('boltRifle', 10)] } }, BASES);
  assert.equal(C.slotCount(C.divMove(mus, { from: { d: 'D', i: 0 }, to: { b: 'B1' }, u: { 1: 5 } }, LIM).divs.D.s[0]), 85);
  assert.throws(() => C.divMove(mus, { from: { b: 'B1', i: 0 }, to: { d: 'D', i: 0 }, u: { 1: 1 } }, LIM), no('ca_div_full'));
  /* the newest marks go first when the page picks the units */
  assert.deepEqual(C.unitsTake({ u: { 1: 5, 3: 2, 2: 4 } }, 7), { 3: 2, 2: 4, 1: 1 });
  assert.deepEqual(C.unitsTake({ u: { 1: 5 } }, 50), { 1: 5 });
});

test('disbanding: every battalion back to the base’s reserve, with its experience, merged with its like', () => {
  const army = { div: { D: { b: 'B1', n: 1, s: [slot('boltRifle', 30, { x: 2 }), slot('landship', 20)] } }, rs: { B1: [slot('landship', 5)] } };
  const L = C.divDisband(C.layoutOf(ledgerCounts(head({ boltRifle: 30, landship: 25 })), army, BASES), { d: 'D' });
  assert.deepEqual(L.divs, {});
  assert.deepEqual(L.rs.B1.map(s => [s.m, s.x, C.slotCount(s)]), [['landship', 0, 25], ['boltRifle', 2, 30]]);
  assert.throws(() => C.divDisband(L, { d: 'D' }), no('ca_div_none'));
  /* a reserve that cannot take them all refuses */
  const many = { div: { D: { b: 'B1', n: 1, s: [slot('boltRifle', 1, { x: 3 })] } }, rs: { B1: Array.from({ length: C.RESERVE_MAX }, (_, i) => slot('landship', 1, { x: i / 10 })) } };
  assert.throws(() => C.divDisband(C.layoutOf(ledgerCounts(head({ boltRifle: 1, landship: C.RESERVE_MAX })), many, BASES), { d: 'D' }), no('ca_div_reserve'));
});

test('a division’s type follows what is inside', () => {
  const t = s => C.divType(s, CAT);
  assert.equal(t([]), 'forming');
  assert.equal(t([slot('boltRifle', 60)]), 'infantry');
  assert.equal(t([slot('landship', 40)]), 'armoured');
  assert.equal(t([slot('fieldGun', 18)]), 'artillery');
  assert.equal(t([slot('boltRifle', 60), slot('landship', 40)]), 'mechanised', '60% infantry, 40% tanks');
  assert.equal(t([slot('boltRifle', 60), slot('landship', 15)]), 'infantry', 'tanks under a quarter');
  assert.equal(t([slot('boltRifle', 30), slot('fieldGun', 30)]), 'mixed', 'artillery with infantry, half each');
  assert.equal(t([slot('boltRifle', 40), slot('landship', 40), slot('fieldGun', 30)]), 'mixed', 'all three, artillery above a quarter');
  assert.equal(t([slot('boltRifle', 40), slot('landship', 40), slot('fieldGun', 18)]), 'mechanised', 'artillery under a quarter');
  /* weighed by tier: a tier III battalion counts for its base rating */
  const T = { tierBase: [1, 3, 6, 8, 10.7, 14.2, 19, 25, 33, 44] };
  assert.equal(C.divType([slot('boltRifle', 60), slot('assaultGun', 20)], CAT, T), 'mechanised', '60 against 120 on the base rating');
  assert.equal(C.divType([slot('boltRifle', 10), slot('assaultGun', 20)], CAT, T), 'armoured');
  assert.equal(t([slot('unknownModel', 50)]), 'forming', 'a model the catalogue lacks counts for nothing');
  assert.deepEqual(Object.keys(C.DIV_TYPES), ['forming', 'infantry', 'armoured', 'artillery', 'mechanised', 'mixed']);
});

test('strengths and weaknesses, from the battle formula’s tables, experience, roles, marks and losses', () => {
  const cfg = {
    counter: { infantry: [0, -0.1, 0.05, 0, -0.15], tanks: [0.2, 0, -0.1, 0, -0.2], artillery: [0.1, 0.1, 0, 0, -0.1], ships: [0, 0, 0, 0, 0], planes: [0, 0, 0, 0, 0] },
    terrain: { infantry: [1, 1.05, 1.1, 1.15], tanks: [1.15, 0.95, 0.7, 0.8], artillery: [1, 1, 0.9, 0.9], planes: [1, 1, 1, 1] },
  };
  const tr = (s, o) => C.divTraits(s, CAT, cfg, o);
  const ks = l => l.map(x => x.k);
  /* tanks alone: strong against infantry and on open ground; weak against aircraft, artillery, in the mountains, in forest */
  const T = tr([slot('landship', 40)]);
  assert.deepEqual(ks(T.strong), ['vs-infantry', 'on-0']);
  assert.deepEqual(ks(T.weak), ['on-2', 'vs-planes', 'on-3', 'vs-artillery'], 'most first, four at most');
  assert.deepEqual(T.strong.map(x => x.t), ['against infantry', 'on open ground']);
  /* infantry: strong in forest and mountains, weak against armour and aircraft, untried */
  const I = tr([slot('boltRifle', 60)]);
  assert.deepEqual(ks(I.strong), ['on-3', 'on-2']);
  assert.deepEqual(ks(I.weak), ['vs-planes', 'vs-tanks', 'exp']);
  assert.equal(I.weak.at(-1).t, 'untried: no battle experience yet');
  /* weighed by share: 60 rifles and 40 tanks balance out on the hills */
  const M = tr([slot('boltRifle', 60), slot('landship', 40)]);
  assert.ok(!ks(M.strong).includes('on-1') && !ks(M.weak).includes('on-1'));
  /* seasoned troops are a strength; no tables, only what needs none */
  assert.deepEqual(C.divTraits([slot('boltRifle', 60, { x: 3.2 })], CAT).strong.map(x => x.t), ['Elite troops']);
  assert.deepEqual(C.divTraits([slot('boltRifle', 60, { x: 1 })], CAT), { strong: [], weak: [] });
  /* roles: tier II and III models built to attack or to hold */
  assert.deepEqual(C.divTraits([slot('subMachineGun', 60, { x: 1 }), slot('cavalryTank', 40, { x: 1 })], CAT).strong.map(x => x.t), ['built to attack']);
  assert.deepEqual(C.divTraits([slot('lightMachineGun', 60, { x: 1 })], CAT).strong.map(x => x.t), ['built to hold ground']);
  /* marks behind (idea 483) and battalions below half */
  const old = C.divTraits([{ m: 'landship', x: 1, pk: 40, u: { 1: 12, 6: 28 } }], CAT, {}, { marks: { landship: 6 } });
  assert.deepEqual(old.weak.map(x => x.t), ['12 of 40 Landship are 5 marks or more behind']);
  assert.deepEqual(C.divTraits([slot('landship', 15, { x: 1, pk: 40 })], CAT).weak.map(x => x.t), ['a battalion below half strength']);
  /* a table half typed in is not read */
  assert.deepEqual(ks(C.divTraits([slot('landship', 40, { x: 1 })], CAT, { counter: { tanks: [0.2, 0] } }).strong), []);
  assert.deepEqual(C.divTraits([], CAT, cfg), { strong: [], weak: [] });
});

test('the requests are checked before anything is read', () => {
  assert.deepEqual(C.divInput('caDivNew', { rv: 3, b: 'B1', take: [{ i: 0, u: { 1: 5, 2: 1 } }], junk: 1 }), { rv: 3, b: 'B1', take: [{ i: 0, u: { 1: 5, 2: 1 } }] });
  assert.deepEqual(C.divInput('caDivMove', { rv: 0, from: { d: 'D', i: 1 }, to: { d: 'E', i: 0 }, u: { 1: 2 } }), { rv: 0, from: { d: 'D', i: 1 }, to: { d: 'E', i: 0 }, u: { 1: 2 } });
  assert.deepEqual(C.divInput('caDivMove', { rv: 0, from: { b: 'B', i: 0 }, to: { d: 'E' }, u: { 1: 2 } }).to, { d: 'E' });
  assert.deepEqual(C.divInput('caDivDisband', { rv: 1, d: 'D' }), { rv: 1, d: 'D' });
  const bad = [
    ['caDivNew', { b: 'B1', take: [] }], ['caDivNew', { rv: -1, b: 'B1', take: [] }], ['caDivNew', { rv: 0, b: 'B/1', take: [] }],
    ['caDivNew', { rv: 0, b: 'B1', take: [{ i: 0, u: {} }] }], ['caDivNew', { rv: 0, b: 'B1', take: [{ i: -1, u: { 1: 1 } }] }],
    ['caDivNew', { rv: 0, b: 'B1', take: Array.from({ length: 9 }, (_, i) => ({ i, u: { 1: 1 } })) }], ['caDivNew', { rv: 0, b: 'B1', take: [{ i: 0, u: { 1: 0 } }] }],
    ['caDivMove', { rv: 0, from: { d: 'D', b: 'B', i: 0 }, to: { b: 'B' }, u: { 1: 1 } }], ['caDivMove', { rv: 0, from: { d: 'D' }, to: { b: 'B' }, u: { 1: 1 } }],
    ['caDivMove', { rv: 0, from: { d: 'D', i: 0 }, to: { b: 'B', i: 0 }, u: { 1: 1 } }], ['caDivMove', { rv: 0, from: { d: 'D', i: 0 }, to: { b: 'B' }, u: { 1: 1.5 } }],
    ['caDivMove', { rv: 0, from: { d: 'D', i: 0 }, to: { b: 'B' }, u: { 0: 1 } }], ['caDivDisband', { rv: 0 }], ['caDivSomething', { rv: 0 }],
  ];
  for (const [op, d] of bad) assert.throws(() => C.divInput(op, d), no('ca_div_bad'), op + ' ' + JSON.stringify(d));
});

test('the ops: ca1’s in the gate, behind it in the callable, paced, and sealed with a kind of their own', () => {
  assert.deepEqual([...D.DIV_OPS], ['caDivNew', 'caDivMove', 'caDivDisband']);
  for (const op of D.DIV_OPS) { assert.ok(CA_OPS.ca1.includes(op), op); assert.equal(caPartOf(op), 'ca1'); }
  /* the page's list holds the three, beside the other ca1 ops (the bases' and their buildings', #797-#799) */
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve'(,'[A-Za-z]+')*,'caDivNew','caDivMove','caDivDisband'(,'[A-Za-z]+')*\]:\[\]\)/);
  const civic = read('functions/civic.js'), gate = civic.indexOf('await caGateOp(getFirestore(), req.auth, op);'), op = civic.indexOf('if (isDivOp(d.op)) return caDivOp(db, req.auth, d.op, d);');
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.match(civic, /^  if \(!CIVIC_OPS\.has\(op\).* && !isDivOp\(op\) .*\) throw new HttpsError\('invalid-argument', 'Unknown request\.'\);$/m);
  assert.match(civic, /\[\['cdv:' \+ uid, 20, 1\]\]/, 'paced');
  assert.equal(read('functions/ca-ledger.js').includes("div: Object.freeze({ type: 'record', n: 'division change' })"), true);
  assert.deepEqual(Object.keys(C.DIV_WHY).filter(k => !/^ca_div_/.test(k)), [], 'every code is a ca_div_ one');
});

test('the config’s numbers, and the limits from them', () => {
  for (const [k, def] of [['div.slots', 4], ['battalion.max', [60, 40, 18]]]) {
    const e = SCHEMA.entries[k];
    assert.ok(e && e.part === 'ca1' && e.issue === 800 && !e.secret, k);
    assert.deepEqual(e.def, def, k);
  }
  assert.deepEqual(D.DIV_CFG, { slots: 'div.slots', cap: 'battalion.max' });
  assert.deepEqual(J(LIM), { cat: J(CAT), slots: 4, cap: { infantry: 60, tanks: 40, artillery: 18 }, divs: { B1: 1, B2: 2 } });
  assert.ok(C.DIV_SLOTS_MAX >= SCHEMA.entries['div.slots'].max, 'the core keeps as many slots as the config may set');
  /* the catalogue as the rules read it: every model, its branch, tier, role and name */
  assert.deepEqual(Object.keys(CAT), Object.keys(MODELS));
  for (const [id, M] of Object.entries(MODELS)) assert.deepEqual(J(CAT[id]), { branch: M.branch, tier: M.tier, role: M.role, name: M.name });
  /* strength reads the slots a division writes */
  const H = head({ boltRifle: 60, landship: 40 }), L = C.divForm(C.layoutOf(ledgerCounts(H), {}, BASES), { b: 'B1', take: [{ i: 0, u: { 1: 60 } }, { i: 1, u: { 1: 40 } }], id: 'D1' }, LIM);
  const A = armyOf(H, { boltRifle: { br: 'infantry', tier: 1, mk: { 1: { sb: 0 } } }, landship: { br: 'tanks', tier: 1, mk: { 1: { sb: 0 } } } }, C.layoutRecord(L),
    { tierBase: [1, 3, 6, 8, 10.7, 14.2, 19, 25, 33, 44], sectionsCap: 0.3, forcesCap: 1.5, exp: [1, 1.05, 1.1, 1.2, 1.3], morale: [0.85, 1.1] });
  assert.equal(A.divs.D1.s, 100, '100 tier I units at Green, morale ×1');
  assert.deepEqual(A.over, []);
});

/* ── the game's half ── */
const LZ = read(LAZY);
function lazy(src, name, G = {}) {
  const box = { window: {} };
  vm.createContext(box);
  vm.runInContext(src, box);
  return box.window.EdictumLazy[name](G);
}
test('the game runs the same rules: the lazy page is current, and answers as the module does', () => {
  assert.equal(LZ, lazyNow(), `${LAZY} is not current: run node tools/ca-div-lazy.mjs`);
  const K = lazy(LZ, 'cadivcore');
  assert.deepEqual(J(K.CAT), J(CAT), 'the same catalogue');
  const L = start(), take = [{ i: 0, u: { 1: 60 } }, { i: 1, u: { 1: 40 } }];
  assert.deepEqual(J(K.layoutOf(ledgerCounts(head({ boltRifle: 130, landship: 45 })), {}, BASES)), J(L));
  assert.deepEqual(J(K.divForm(L, { b: 'B1', take, id: 'D1', at: 1 }, { ...LIM, cat: K.CAT })), J(C.divForm(L, { b: 'B1', take, id: 'D1', at: 1 }, LIM)));
  assert.equal(K.divType([slot('boltRifle', 60), slot('landship', 40)], K.CAT), 'mechanised');
  assert.throws(() => K.divForm(L, { b: 'B1', take: [], id: 'D' }, LIM), e => e.code === 'ca_div_empty' && e.message === C.DIV_WHY.ca_div_empty);
});

/* the page: the lazy cadivs with what the game lends it, in a sandbox */
function page({ army = {}, units = { boltRifle: 130, landship: 45 }, mine = [{ id: 'B1', at: 10, lv: 1, nm: 'Fort Ardent' }], acts = true, cfg = {} } = {}) {
  const K = lazy(LZ, 'cadivcore'), sent = [], toasts = [], cfgv = { ...VALS, ...cfg };
  const CDV = { army, head: head(units), key: 'k', off: [], reads: 2, err: '', busy: false, msg: '', ui: {} };
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const box = { window: { claude: { use: async () => ({ request: async d => { sent.push(J(d)); return W.answer ? W.answer(d) : { ok: true, rv: 1, id: 'D9', army: { div: { D9: { b: 'B1', n: 1, s: [] } }, rs: {} } }; } }) } }, document: { getElementById: id => W.el[id] || null } };
  const G = { caPzOn: () => null, S: { view: 'cities' }, CDV, CAB_LV: ['', 'Outpost', 'Camp', 'Fort', 'Garrison', 'Command Base'], esc, render: () => { W.renders++; }, toast: t => toasts.push(t),
    caCfg: k => cfgv[k], cabMine: () => mine, cabActs: () => acts, lzMod: n => (n === 'cadivcore' ? K : null) };
  vm.createContext(box);
  vm.runInContext(read('game/lazy/cadivs.js'), box);
  const W = { K, CDV, sent, toasts, renders: 0, el: {}, answer: null, ui: box.window.EdictumLazy.cadivs(G) };
  W.click = (dataset, tag = 'BUTTON') => W.ui.on({ type: 'click', preventDefault() {} }, { dataset, tagName: tag, closest: () => null });
  return W;
}
const settle = () => new Promise(r => setTimeout(r, 0));
test('the page: a base’s divisions and reserve, the strengths and weaknesses, and the changes it sends', async () => {
  const army = { rv: 4, div: { D1: { b: 'B1', n: 1, s: [slot('boltRifle', 60), slot('landship', 40)] } } };
  const W = page({ army, cfg: { 'battle.counter.infantry': [0, -0.1, 0.05, 0, -0.15], 'battle.counter.tanks': [0.2, 0, -0.1, 0, -0.2], 'battle.counter.artillery': [0, 0, 0, 0, 0], 'battle.counter.ships': [0, 0, 0, 0, 0], 'battle.counter.planes': [0, 0, 0, 0, 0] } });
  const h = W.ui.section();
  assert.match(h, /^<section class="section cdv-sec" id="cdv-sec" data-ca="ca1"/, 'gated');
  assert.match(h, /<h3 class="h3">Fort Ardent <span class="chip">Outpost<\/span> <span class="hint">1 of 1 division<\/span><\/h3>/);
  assert.match(h, /<b>1st Division<\/b> <span class="chip">Mechanised<\/span> <span class="hint">2 of 4 battalion slots<\/span>/);
  assert.match(h, /<b>Bolt-action rifle<\/b> <span class="hint">tier 1<\/span><\/span> <span>60 of 60 squads<\/span> <span class="hint">Green \(OR-1\) · Mk 1<\/span>/);
  assert.match(h, /<span>40 of 40 tanks<\/span>/);
  assert.match(h, /<p class="cdv-tr"><b>Strong:<\/b> against infantry<\/p><p class="cdv-tr"><b>Weak:<\/b> against aircraft, untried: no battle experience yet<\/p>/);
  assert.match(h, /<h4 class="lbl-h">Reserve<\/h4><ul class="cdv-bats cdv-rs">/);
  assert.match(h, /<span>70 squads<\/span>/, 'the rest waits in the reserve');
  assert.match(h, /holds as many divisions as an Outpost may\. Raise the base a level for more\./);
  /* move 20 squads back to the reserve: the form, then the request with the record's revision and the newest marks */
  W.click({ cdv: 'mv', pos: JSON.stringify({ d: 'D1', i: 0 }) });
  const f = W.ui.section();
  assert.match(f, /<option value="0" selected>Back to the reserve<\/option>/);
  assert.match(f, /<option value="1">Into the 1st Division, as a new battalion<\/option>/);
  W.el['cdv-n'] = { value: '20' };
  W.answer = () => ({ ok: true, rv: 5, id: 'D1', army: { div: { D1: { b: 'B1', n: 1, s: [slot('boltRifle', 40), slot('landship', 40)] } }, rs: { B1: [slot('boltRifle', 90), slot('landship', 5)] } } });
  W.click({ cdv: 'mv-go' }); await settle(); await settle();
  assert.deepEqual(W.sent, [{ op: 'caDivMove', rv: 4, from: { d: 'D1', i: 0 }, to: { b: 'B1' }, u: { 1: 20 } }]);
  assert.equal(W.CDV.army.rv, 5, 'the answer stands until the record is read again');
  assert.deepEqual(W.toasts, ['Bolt-action rifle: 20 squads moved.']);
  /* a move the rules refuse is refused here, with the server's words, and nothing is sent */
  W.CDV.ui = { mv: { b: 'B1', i: 0 } }; W.el['cdv-n'] = { value: '500' };
  W.CDV.ui.to = 1;
  W.click({ cdv: 'mv-go' }); await settle(); await settle();
  assert.equal(W.sent.length, 2, 'clamped to what fits, so it went: ' + W.CDV.msg);
  assert.deepEqual(W.sent[1], { op: 'caDivMove', rv: 5, from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 60 } }, 'a new battalion takes sixty squads at most');
});

test('the page: forming a division from the reserve, and disbanding one', async () => {
  const W = page({ mine: [{ id: 'B1', at: 10, lv: 2, nm: 'Camp Marrow' }] });
  assert.match(W.ui.section(), /No division at this base yet\./);
  W.click({ cdv: 'form', b: 'B1' });
  let h = W.ui.section();
  assert.match(h, /Choose up to 4 battalions from the reserve/);
  assert.match(h, /value="60" data-cdv="take-n" data-i="0"/, 'a battalion’s limit at most');
  assert.match(h, /data-cdv="form-go" data-b="B1" disabled/, 'nothing chosen yet');
  W.ui.on({ type: 'change' }, { dataset: { cdv: 'take', i: '0' }, checked: true, closest: () => ({ querySelector: () => ({ value: '50' }) }) });
  W.ui.on({ type: 'change' }, { dataset: { cdv: 'take', i: '1' }, checked: true, closest: () => ({ querySelector: () => ({ value: '40' }) }) });
  W.answer = d => ({ ok: true, rv: 1, id: 'Dn', army: { div: { Dn: { b: 'B1', n: 1, s: [] } }, rs: {} } });
  W.click({ cdv: 'form-go', b: 'B1' }); await settle(); await settle();
  assert.deepEqual(W.sent, [{ op: 'caDivNew', rv: 0, b: 'B1', take: [{ i: 0, u: { 1: 50 } }, { i: 1, u: { 1: 40 } }] }]);
  assert.deepEqual(W.toasts, ['The 1st Division is formed.']);
  /* too many for a battalion: refused here first */
  W.CDV.ui = { form: 'B1', take: { 0: 61 } };
  W.click({ cdv: 'form-go', b: 'B1' }); await settle();
  assert.equal(W.sent.length, 1);
  assert.equal(W.CDV.msg, C.DIV_WHY.ca_div_full);
  /* disbanding asks first */
  const X = page({ army: { rv: 2, div: { D1: { b: 'B1', n: 1, s: [slot('landship', 40)] } } } });
  X.click({ cdv: 'dis', id: 'D1' });
  assert.match(X.ui.section(), /Its battalions go back to the reserve, with no readiness\. <button type="button" class="btn small danger" data-cdv="dis-go" data-id="D1">Disband the 1st Division<\/button>/);
  X.click({ cdv: 'dis-go', id: 'D1' }); await settle(); await settle();
  assert.deepEqual(X.sent, [{ op: 'caDivDisband', rv: 2, d: 'D1' }]);
  /* a page that only looks offers nothing */
  const O = page({ acts: false, army: { div: { D1: { b: 'B1', n: 1, s: [slot('landship', 40)] } } } }), o = O.ui.section();
  assert.ok(!/data-cdv="(mv|form|dis)"/.test(o), o);
  /* no base yet: the units wait for one */
  assert.match(page({ mine: [] }).ui.section(), /Divisions live at military bases: found one first\. 175 units wait for it\./);
  /* the record or the ledger not read yet */
  const N = page(); N.CDV.army = null;
  assert.match(N.ui.section(), /Looking for your divisions…/);
});

test('the page counts the ledger as the server does', () => {
  const W = page(), H = ledgerNext(null, [{ k: 'build', m: 'landship', mk: 1, c: 9 }, { k: 'lose', m: 'landship', mk: 1, c: 2 }, { k: 'refit', m: 'landship', mk: 1, to: 2, c: 3 }, { k: 'build', m: 'boltRifle', mk: 1, c: 4 }, { k: 'disband', m: 'boltRifle', mk: 1, c: 4 }], { o: 't', now: 1 }).head;
  assert.deepEqual(J(W.ui.counts(H)), J(ledgerCounts(H)));
  const src = read('game/lazy/cadivs.js'), m = src.match(/const COUNTERS = (\{[^}]+\});/);
  assert.deepEqual(J(vm.runInNewContext('(' + m[1] + ')')), J(LEDGER_COUNTERS));
});

test('the stub: follows the army record and the ledger head where ca1 is on, and nothing anywhere else', () => {
  const part = read('game/parts/js/2026-12-19-ca-divisions.js');
  assert.match(part, /const on=!!\(S\.db&&S\.nation&&S\.uid&&REG&&caHere\('ca1'\)\)/);
  assert.match(part, /S\.db\.doc\('caForces\/'\+uid\)\.as\('ca\.army'\)/);
  assert.match(part, /S\.db\.doc\('caLedger\/'\+uid\)\.as\('ca\.ledger'\)/);
  assert.match(part, /citiesView=\(f=>function\(\)\{const h=f\.apply\(this,arguments\);if\(!caHere\('ca1'\)\|\|!S\.nation\|\|cellOf\(S\.nation\.loc\)<0\)return h;/);
  assert.match(part, /data-ca="ca1" aria-label="Divisions">\$\{lzWait\(/, 'even its loading line is gated');
  assert.match(part, /if\(!el\|\|!S\.nation\|\|!caHere\('ca1'\)\)return;/, 'no click acts where ca1 is off');
  /* the stub stays small: the start-up ceiling (scripts/load-budget.json) has little room */
  assert.ok(Buffer.byteLength(part) < 3500, Buffer.byteLength(part) + ' bytes');
  assert.match(part, /Object\.assign\(FRG_APPLY,\{units\(n,x\)\{/, 'a units grant is marked taken');
  /* and the readiness rules (#802), with what a raise and the points need */
  assert.match(part, /LZ_API\.careadycore=\(\)=>\(\{\}\)/);
  assert.match(part, /LZ_API\.cadivs=\(\)=>\(\{S,CDV,caPzOn,CAB,CAB_LV,esc,render,toast,caCfg,cabMine,cabActs,cabPaid,cabLack,cabCost,fmtWait,pol,maxReady,READY_BASE,RESERVE_READY,rsFxN,regMs,lzMod,CMR,CRP,MAP,placePhrase,nameOf,cmrDue\}\)/);
  const ui = read('game/lazy/cadivs.js'), used = ui.match(/const \{ ([^}]+) \} = G;/)[1].split(',').map(s => s.trim());
  assert.deepEqual(used.sort(), ['CAB', 'CAB_LV', 'CDV', 'CMR', 'CRP', 'MAP', 'caPzOn', 'cmrDue', 'placePhrase', 'nameOf', 'S', 'cabActs', 'cabMine', 'caCfg', 'cabPaid', 'cabLack', 'cabCost', 'esc', 'fmtWait', 'lzMod', 'maxReady', 'pol', 'READY_BASE', 'RESERVE_READY', 'regMs', 'render', 'rsFxN', 'toast'].sort(), 'the page uses only what the game lends it');
  assert.match(read('game/parts/js/2027-01-11-ca-pause.js'), /for\(const k of \['cadivs','casend','camarchmap'\]\)LZ_API\[k\]=/, 'caPzOn is lent by the pause’s own part (#846)');
});

test('the tester tools build only the blueprints’ units', () => {
  const ui = read('game/lazy/frtools.js'), m = ui.match(/const UNITS = (\[[^\n]+\]);/);
  assert.deepEqual(J(vm.runInNewContext(m[1]).map(x => x[0])), [...FR_UNIT_MODELS]);
  assert.match(ui, /data-act="frt-units"/);
});

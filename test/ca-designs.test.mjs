// Design records and the tier I blueprints (functions/ca-designs.js, docs/ca-designs.md; #796; ideas 108, 129, 438, 495).
// This checks that:
//   - a design record holds the design office, tier, model, six section levels and a mark, and nothing else; every way
//     of getting it wrong is named;
//   - the mark is 1 as drawn and rises by one with every upgrade, to 31 at gold everywhere; units built at an older mark
//     keep it as it was; strength and the ledger take every mark there can be;
//   - every nation holds the Bolt-action rifle and the Landship as blueprints from the start, so a fresh nation in the
//     Forbidden Reach has both, and units of them count in strength before the Design Bureau opens, at no write;
//   - only the server writes a record, and never outside the Forbidden Reach while ca1 is off; nothing is written at a
//     founding, and nothing is an op or a field of a nation's record (real regions unchanged).
// The rules on the emulator: test/ca-designs-rules.test.mjs (test:rules); the store: test/ca-designs-store.test.mjs
// (test:admin).   node --test test/ca-designs.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as D from '../functions/ca-designs.js';
import * as S from '../functions/ca-strength.js';
import { MODELS, WORKSHOPS } from '../functions/ca-models.js';
import { MUSTER_SHOPS } from '../functions/ca-muster.js';
import { ledgerNext, ledgerEmpty, ledgerCount } from '../functions/ca-ledger.js';
import { caPartsOf, CA_OPS, CA_FIELDS } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = v => JSON.parse(JSON.stringify(v));
const code = e => e && e.details && e.details.code;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), OTHER = caPartsOf({ parts: { ca2: true } });
const REAL = DATA.regions.map(R => R.id);

/* a Landship upgraded three times: two combat sections and self-defence, with made-up bonuses (none of them the design's) */
const UP = (() => {
  let r = D.blueprintOf('landship');
  r = D.designNext(r, 0, { sb: 0.01 });
  r = D.designNext(r, 0, { sb: 0.02 });
  return D.designNext(r, D.SELF_DEFENCE, { sb: 0.02 });
})();

/* a stand-in for Firestore that counts its reads: documents by path, getAll, a collection's query, a transaction */
function store(docs = {}) {
  const S0 = { reads: 0, queries: 0 };
  const snap = path => ({ exists: has(docs, path), id: path.split('/').pop(), data: () => J(docs[path]) });
  const query = (path, n) => {
    S0.queries++;
    const depth = path.split('/').length + 1, list = Object.keys(docs).filter(p => p.startsWith(path + '/') && p.split('/').length === depth).slice(0, n).map(snap);
    return { size: list.length, forEach: f => list.forEach(f) };
  };
  const getAll = async (...refs) => { S0.reads += refs.length; return refs.map(r => snap(r.path)); };
  S0.db = { doc: path => ({ path }), collection: path => ({ path, limit: n => ({ path, n, get: async () => query(path, n) }) }), getAll };
  S0.tx = { getAll, get: async q => query(q.path, q.n), w: [], set: (ref, d) => S0.tx.w.push([ref.path, d]) };
  return S0;
}

test('a design record: the design office, tier, model, six section levels and a mark, and nothing else', () => {
  assert.deepEqual(D.DESIGN_FIELDS, ['ws', 'br', 'tier', 'm', 'sec', 'mark', 'mk', 'nm'], 'nm: the name the finale gave it (#814)');
  assert.deepEqual([D.SECTIONS, D.COMBAT, D.SELF_DEFENCE, D.LEVELS], [6, 5, 5, 5], 'five combat sections, then self-defence; levels 0 to 5');
  assert.deepEqual(J(D.LEVEL_ENDS), { 0: 'as drawn', 1: 'grey', 5: 'gold' });
  assert.deepEqual(J(UP), {
    ws: 'tanks', br: 'tanks', tier: 1, m: 'landship', sec: [2, 0, 0, 0, 0, 1], mark: 4,
    mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, 2: { sb: 0.01, sec: [1, 0, 0, 0, 0, 0] }, 3: { sb: 0.02, sec: [2, 0, 0, 0, 0, 0] }, 4: { sb: 0.02, sec: [2, 0, 0, 0, 0, 1] } },
  });
  assert.deepEqual(D.designCheck(UP), []);
  assert.deepEqual(D.designCheck({ ...J(UP), v: 1, t: 5, reg: 'forbidden' }, { stored: true }), [], 'read back, with the writer’s own fields');
  /* a record of any model of the catalogue, at any tier */
  const mt = J(UP); Object.assign(mt, { m: 'mediumTank', tier: 3 });
  assert.deepEqual(D.designCheck(mt), []);
  const wrong = (f, re) => { const r = J(UP); f(r); const out = D.designCheck(r); assert.ok(out.some(x => re.test(x)), `${re}: ${out.join(' | ')}`); };
  wrong(r => { r.v = 1; }, /v is not a field of a design record/);
  wrong(r => { r.army = 9; }, /army is not a field/);
  wrong(r => { r.ws = 'navy'; }, /ws is a design office/);
  wrong(r => { r.ws = 'arms'; }, /landship is a model of the tanks office/);
  wrong(r => { r.m = 'tiger'; }, /m is a model of the catalogue/);
  wrong(r => { r.m = '__proto__'; }, /m is a model of the catalogue/);
  wrong(r => { r.tier = 3; }, /landship is of tier 1/);
  wrong(r => { r.br = 'infantry'; }, /br is its office’s branch/);
  wrong(r => { r.sec = [2, 0, 0, 0, 1]; }, /sec is 6 levels/);
  wrong(r => { r.sec = [6, 0, 0, 0, 0, 1]; }, /sec is 6 levels/);
  wrong(r => { r.sec = [1.5, 0.5, 0, 0, 0, 1]; }, /sec is 6 levels/);
  wrong(r => { r.sec = [2, 0, 0, 0, 0, -1]; }, /sec is 6 levels/);
  wrong(r => { r.mark = 31; }, /mark is 1 \+ its levels \(4\)/);
  wrong(r => { r.mk = [1]; }, /mk is a record of its marks/);
  wrong(r => { delete r.mk[4]; }, /mk has its mark, 4/);
  wrong(r => { r.mk[0] = { sb: 0, sec: [0, 0, 0, 0, 0, 0] }; }, /mk 0: a mark is a number from 1 to 31/);
  wrong(r => { r.mk['01'] = r.mk[1]; }, /mk 01: a mark is a number/);
  wrong(r => { r.mk[32] = r.mk[1]; }, /mk 32: a mark is a number/);
  wrong(r => { r.mk[5] = { sb: 0.03, sec: [2, 1, 0, 0, 0, 1] }; }, /mk 5: no mark after its own/);
  wrong(r => { r.mk[2].t = 5; }, /mk 2: t is not a field of a mark/);
  wrong(r => { r.mk[2] = 0.01; }, /mk 2: a mark is \{sb, sec\}/);
  for (const sb of [-0.01, NaN, Infinity, '0.01', null, 1.01]) wrong(r => { r.mk[2].sb = sb; }, /mk 2: sb is a bonus from 0 to 1/);
  wrong(r => { r.mk[2].sec = [0, 2, 0, 0, 0, 0]; }, /mk 2: its levels make that mark/);
  wrong(r => { r.mk[3].sec = [0, 2, 0, 0, 0, 0]; }, /mk 3: a section never goes down/);
  for (const x of [null, 7, 'landship', [UP]]) assert.deepEqual(D.designCheck(x), ['a design record is a record']);
});

test('the mark: 1 as drawn, one more with every upgrade, 31 with every section at gold', () => {
  assert.equal(D.MARK_MAX, 31);
  assert.equal(D.markOf([0, 0, 0, 0, 0, 0]), 1, 'as drawn: Mk 1');
  assert.equal(D.markOf([1, 0, 0, 0, 0, 0]), 2);
  assert.equal(D.markOf([0, 0, 0, 0, 0, 1]), 2, 'self-defence counts as any section');
  assert.equal(D.markOf([5, 5, 5, 5, 5, 5]), 31, 'gold everywhere');
  assert.equal(D.markOf([5, 4, 3, 2, 1, 0]), 16);
  for (const x of [undefined, null, [], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], [6, 0, 0, 0, 0, 0], [-1, 0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0, 0], ['1', 0, 0, 0, 0, 0], { 0: 1 }])
    assert.equal(D.markOf(x), 0, 'no mark: ' + JSON.stringify(x));
  /* every upgrade, in whatever order, raises the mark by exactly one; the same levels are the same mark */
  const orders = [[0, 1, 2, 3, 4, 5], [5, 4, 3, 2, 1, 0], [2, 5, 0, 3, 1, 4]];
  const ends = orders.map(o => {
    let r = D.blueprintOf('boltRifle');
    for (let n = 0; n < 30; n++) {
      const i = o[n % 6], before = J(r), next = D.designNext(r, i, { sb: 0.002 * (n + 1) });
      assert.equal(next.mark, r.mark + 1, `upgrade ${n + 1}: the mark one up`);
      assert.equal(next.sec[i], r.sec[i] + 1);
      assert.deepEqual(D.designCheck(next), []);
      assert.deepEqual(J(r), before, 'the record handed in is not changed');
      for (const [k, v] of Object.entries(r.mk)) assert.deepEqual(next.mk[k], v, 'an older mark is kept as it was (idea 129)');
      assert.deepEqual(next.mk[next.mark], { sb: 0.002 * (n + 1), sec: next.sec }, 'the new mark with its levels and bonus');
      r = next;
    }
    return r;
  });
  for (const r of ends) { assert.equal(r.mark, 31); assert.deepEqual(r.sec, [5, 5, 5, 5, 5, 5]); assert.equal(Object.keys(r.mk).length, 31); }
  /* past gold, a section that does not exist, a bonus that is nonsense, a record that is not one: refused */
  assert.throws(() => D.designNext(ends[0], 3, { sb: 0.1 }), e => code(e) === 'ca_section_top' && e.code === 'failed-precondition');
  for (const i of [-1, 6, 1.5, '0', undefined]) assert.throws(() => D.designNext(UP, i, { sb: 0.03 }), e => code(e) === 'ca_design_bad', String(i));
  for (const sb of [-0.1, NaN, undefined, '0.03', 2]) assert.throws(() => D.designNext(UP, 1, { sb }), e => code(e) === 'ca_design_bad', String(sb));
  assert.throws(() => D.designNext({ ...J(UP), mark: 9 }, 1, { sb: 0.03 }), e => code(e) === 'ca_design_bad');
  assert.throws(() => D.designNext(null, 1, { sb: 0.03 }), e => code(e) === 'ca_design_bad');
  /* a record read back, with the writer's fields: upgraded, and the writer's fields left behind */
  const next = D.designNext({ ...J(UP), v: 1, t: 9, reg: 'forbidden' }, 1, { sb: 0.03 });
  assert.deepEqual(Object.keys(next), D.DESIGN_FIELDS.filter(f => f !== 'nm'), 'a blueprint has no name of its own');
  /* a model named at its finale (#814) keeps its name through every upgrade; a name the finale would refuse is no record */
  const named = D.designNext({ ...J(UP), nm: 'Badger' }, 1, { sb: 0.03 });
  assert.deepEqual(Object.keys(named), D.DESIGN_FIELDS);
  assert.equal(named.nm, 'Badger');
  for (const nm of ['', 'B', ' Badger', 'Badger!', 'x'.repeat(41), 7]) assert.throws(() => D.designNext({ ...J(UP), nm }, 1, { sb: 0.03 }), e => code(e) === 'ca_design_bad', String(nm));
  /* every mark there can be is taken by strength (marks a slot) and by the ledger (units of a model and mark) */
  assert.equal(S.MAX_MARKS, D.MARK_MAX, 'strength reads all 31 marks of a slot');
  const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'landship', mk: 31, c: 3 }], { now: 1, o: 'test' }).head;
  assert.equal(ledgerCount(head, 'landship', 31), 3);
});

test('the tier I blueprints: the Bolt-action rifle and the Landship, for every nation, as drawn', () => {
  assert.deepEqual(D.BLUEPRINT_SHOPS, ['arms', 'tanks']);
  assert.deepEqual(Object.keys(D.BLUEPRINTS), ['boltRifle', 'landship']);
  assert.deepEqual(MUSTER_SHOPS.map(w => WORKSHOPS[w].tiers[0][0].id), Object.keys(D.BLUEPRINTS), 'every model Muster Day musters is a blueprint');
  assert.deepEqual([MODELS.boltRifle.name, MODELS.landship.name], ['Bolt-action rifle', 'Landship']);
  for (const [id, r] of Object.entries(D.BLUEPRINTS)) {
    assert.deepEqual(D.designCheck(r), [], id);
    assert.equal(r.m, id); assert.equal(r.tier, 1); assert.equal(r.ws, MODELS[id].workshop); assert.equal(r.br, MODELS[id].branch);
    assert.deepEqual(J(r.sec), [0, 0, 0, 0, 0, 0]); assert.equal(r.mark, 1);
    assert.deepEqual(J(r.mk), { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } }, 'Mk 1, its sections adding nothing');
    assert.ok(Object.isFrozen(r) && Object.isFrozen(r.sec) && Object.isFrozen(r.mk[1]), 'the same for every nation, never changed');
    const c = D.blueprintOf(id);
    assert.deepEqual(c, J(r)); c.sec[0] = 5; assert.equal(D.BLUEPRINTS[id].sec[0], 0, 'a copy to change');
  }
  assert.equal(D.BLUEPRINTS.boltRifle.br, 'infantry'); assert.equal(D.BLUEPRINTS.landship.br, 'tanks');
  for (const id of ['fieldGun', 'mediumTank', 'subMachineGun', 'nope', '__proto__', 'toString', '', null]) assert.equal(D.blueprintOf(id), null, String(id));
  /* a nation's designs: the records read, and a blueprint for each blueprint model with no record */
  assert.deepEqual(J(D.designsOf({})), J(D.BLUEPRINTS), 'a nation with no records has both');
  assert.deepEqual(J(D.designsOf(null)), J(D.BLUEPRINTS));
  const mine = D.designsOf({ landship: J(UP), mediumTank: { ...J(UP), m: 'mediumTank', tier: 3 } });
  assert.deepEqual(Object.keys(mine).sort(), ['boltRifle', 'landship', 'mediumTank']);
  assert.equal(mine.landship.mark, 4, 'a record written wins over the blueprint');
  assert.deepEqual(J(mine.boltRifle), J(D.BLUEPRINTS.boltRifle));
  assert.deepEqual(Object.keys(D.designsOf({}, ['mediumTank', 'landship'])), ['landship'], 'only the models asked for');
  assert.deepEqual(Object.keys(D.designsOf(JSON.parse('{"__proto__": {}, "a b": {}, "x": 7}'))), ['boltRifle', 'landship'], 'nothing that is not a record');
});

test('a fresh nation in the Forbidden Reach has both blueprints, and units of them count before the Design Bureau opens', async () => {
  /* a fresh nation: no record of anything */
  const s = store();
  assert.deepEqual(J(await D.designsLoad(s.tx, s.db, 'fresh')), J(D.BLUEPRINTS), 'every design it has: both blueprints');
  assert.deepEqual([s.queries, s.reads], [1, 0], 'one query of its designs, and no write');
  assert.deepEqual(J(await D.designsLoad(null, s.db, 'fresh', ['landship', 'mediumTank', 'landship', 'a b'])), { landship: J(D.BLUEPRINTS.landship) });
  assert.equal(s.reads, 2, 'one read for each model asked for, once');
  assert.deepEqual(await D.designsLoad(s.tx, s.db, 'fresh', []), {});
  for (const uid of ['', 'a/b', null]) await assert.rejects(D.designsLoad(s.tx, s.db, uid), e => code(e) === 'ca_design_bad');
  assert.equal(s.tx.w.length, 0, 'reading writes nothing');
  /* once upgraded, the record the server wrote is what the nation has */
  const s2 = store({ 'caForces/u2/des/landship': { ...J(UP), v: 1, t: 5, reg: 'forbidden' } });
  const got = await D.designsLoad(s2.tx, s2.db, 'u2');
  assert.equal(got.landship.mark, 4); assert.equal(got.boltRifle.mark, 1);

  /* Muster Day's units (#807): rifles and Landships at Mk 1, slotted in a division with no record of either design */
  const CFG = S.strCfg(k => ({ 'battle.tier.base': [2, 3, 5, 7, 9, 11, 14, 17, 21, 26], 'battle.sections.cap': 0.2, 'battle.cap.forces': 1.4,
    'strength.exp': [1, 1.05, 1.1, 1.2, 1.3], 'strength.morale': [0.85, 1.1] })[k]).cfg;
  const head = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 'boltRifle', mk: 1, c: 20 }, { k: 'build', m: 'landship', mk: 1, c: 10 }], { now: 1, o: 'test' }).head;
  const army = { div: { d1: { b: 'b1', s: [{ m: 'boltRifle', x: 0, u: { 1: 20 } }, { m: 'landship', x: 0, u: { 1: 10 } }] } } };
  const s3 = store({ 'caLedger/fresh': head, 'caForces/fresh': army });
  const F = (await S.forcesLoad(s3.tx, s3.db, ['fresh'])).get('fresh');
  assert.deepEqual(Object.keys(F.designs).sort(), ['boltRifle', 'landship']);
  const A = S.armyNow(F, CFG);
  assert.deepEqual(A.skip, [], 'nothing skipped for want of a design');
  assert.deepEqual(A.divs.d1.units.map(u => [u.m, u.mk, u.branch, u.tier, u.count, u.sections]), [['boltRifle', 1, 'infantry', 1, 20, 0], ['landship', 1, 'tanks', 1, 10, 0]]);
  assert.equal(A.total, 30 * 2, '30 tier I units at tier I’s base rating, Green, at a new base’s morale');
  /* without the blueprints, the same division would be worth nothing */
  const none = S.armyOf(head, {}, army, CFG);
  assert.equal(none.total, 0); assert.deepEqual(none.skip.map(x => x.why), ['no design', 'no design']);
  /* a Landship upgraded since: its new mark's units carry its bonus, the old mark's keep theirs */
  const head2 = ledgerNext(head, [{ k: 'build', m: 'landship', mk: 4, c: 10 }], { now: 2, o: 'test' }).head;
  const army2 = { div: { d1: { b: 'b1', s: [{ m: 'landship', x: 0, u: { 1: 10, 4: 10 } }] } } };
  const s4 = store({ 'caLedger/u2': head2, 'caForces/u2': army2, 'caForces/u2/des/landship': J(UP) });
  const A2 = S.armyNow((await S.forcesLoad(s4.tx, s4.db, ['u2'])).get('u2'), CFG);
  assert.deepEqual(A2.divs.d1.units.map(u => [u.mk, u.count, u.sections]), [[1, 10, 0], [4, 10, 0.02]]);
});

test('only the server writes a record: refused outside the Forbidden Reach while ca1 is off; nothing written at a founding', () => {
  const db = { doc: p => ({ path: p }) };
  for (const reg of REAL) {
    for (const p of [OFF, OTHER]) {
      const w = { n: 0, set() { this.n++; } };
      assert.throws(() => D.designWrite(w, db, 'u1', { reg, parts: p, rec: UP }), e => code(e) === 'ca_off' && e.code === 'failed-precondition', reg);
      assert.throws(() => D.designWrite(w, db, 'u1', { reg, parts: p, rec: { junk: 1 } }), e => code(e) === 'ca_off', 'the gate first: ' + reg);
      assert.equal(w.n, 0, 'nothing written in ' + reg);
    }
    const w = [];
    D.designWrite({ set: (ref, d) => w.push([ref.path, d]) }, db, 'u1', { reg, parts: ON, rec: UP, now: 3 });
    assert.deepEqual(w.map(x => x[0]), ['caForces/u1/des/landship'], reg + ' once ca1 is on');
  }
  const w = [], into = { set: (ref, d) => w.push([ref.path, d]) };
  const ref = D.designWrite(into, db, 'u1', { reg: 'forbidden', parts: OFF, rec: { ...J(UP), v: 7, t: 1, reg: 'meridian' }, now: 9 });
  assert.equal(ref.path, 'caForces/u1/des/landship', 'kept by its model');
  assert.deepEqual(w[0][1], { ...J(UP), v: 1, t: 9, reg: 'forbidden' }, 'its fields alone, with the server’s version, time and region');
  for (const rec of [null, { junk: 1 }, { ...J(UP), mark: 2 }, { ...J(UP), army: 1e9 }, { ...J(UP), m: 'mediumTank' }])
    assert.throws(() => D.designWrite(into, db, 'u1', { reg: 'forbidden', parts: OFF, rec }), e => code(e) === 'ca_design_bad');
  assert.throws(() => D.designWrite(into, db, 'a/b', { reg: 'forbidden', parts: OFF, rec: UP }), e => code(e) === 'ca_forces_bad');
  assert.equal(w.length, 1, 'nothing more written');
  /* nothing here is an op or a field of a nation's record: the gate's registries are unchanged */
  assert.ok(!Object.values(CA_OPS).flat().some(op => /design|blueprint/i.test(op)) && !Object.values(CA_FIELDS).flat().some(f => /design|blueprint/i.test(f)));
  /* a founding writes no design anywhere: the blueprints are read, not written, so the save and the referee are unchanged */
  for (const f of ['functions/civic.js', 'functions/index.js', 'functions/accounts.js', 'functions/forbidden.js', 'functions/fr-reset.js'])
    assert.doesNotMatch(read(f), /ca-designs|designWrite|blueprint/i, f);
  /* and a design goes with its nation: the referee's forget and the Reach's reset take every kind of its forces */
  assert.match(read('functions/ca-forces.js'), /await db\.recursiveDelete\(forcesRef\(db, uid\)\);/);
});

test('the docs and the specification: every field, the mark and the blueprints', () => {
  const doc = read('docs/ca-designs.md');
  for (const f of [...D.DESIGN_FIELDS, 'v', 't', 'reg', 'sb']) assert.match(doc, new RegExp('`' + f + '`'), f);
  for (const x of ['designsLoad', 'designNext', 'designWrite', 'markOf', 'ca_off', 'ca_design_bad', 'ca_section_top', 'Mk 31', 'test/ca-designs-rules.test.mjs', 'test/ca-designs-store.test.mjs'])
    assert.ok(doc.includes(x), x);
  assert.match(read('docs/ca-strength.md'), /docs\/ca-designs\.md/);
  assert.match(read('docs/ca-forces.md'), /docs\/ca-designs\.md/);
  const spec = read('docs/citadel-ares-spec.md');
  assert.match(spec, /### Designs and the tier I blueprints/);
  assert.match(spec, /to Mk 31 with every section at gold/);
  assert.match(spec, /blueprints at Mk 1: the Bolt-action rifle and the Landship\./);
});

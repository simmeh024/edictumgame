// Design records and the tier I blueprints, on the emulators (functions/ca-designs.js, docs/ca-designs.md; #796):
//   - a fresh nation in the Forbidden Reach's own database has both blueprints, nothing is written for them, and its
//     rifles and Landships count in strength, read in one transaction as the referee reads them;
//   - its first upgrade is written there and read back as written; every other nation keeps the blueprint; gone with
//     the nation, and founded again it holds the blueprint again;
//   - refused in a real region while ca1 is off, written there once it is on.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const D = await import('../functions/ca-designs.js');
const S = await import('../functions/ca-strength.js');
const F = await import('../functions/ca-forces.js');
const LG = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const real = DB.defaultDb(), reach = DB.frDb();

const code = e => e && e.details && e.details.code;
const J = v => JSON.parse(JSON.stringify(v));
const UIDS = ['desFresh', 'desOther'];
/* made-up numbers, none of them the design's */
const CFG = S.strCfg(k => ({ 'battle.tier.base': [2, 3, 5, 7, 9, 11, 14, 17, 21, 26], 'battle.sections.cap': 0.2, 'battle.cap.forces': 1.4,
  'strength.exp': [1, 1.05, 1.1, 1.2, 1.3], 'strength.morale': [0.85, 1.1] })[k]).cfg;
const OFF = G.caPartsOf(null);

async function clean() {
  for (const db of [real, reach]) for (const u of UIDS) { await LG.ledgerForget(db, u); await F.forcesForget(db, u); await db.doc('nations/' + u).delete(); }
  await real.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

test('a fresh nation in the Forbidden Reach has both blueprints, nothing written for them, and its units count', async () => {
  /* founded in the Reach: its record, and nothing of its forces */
  await reach.doc('nations/desFresh').set({ reg: 'forbidden', name: 'Fresh Reach', founded: Date.now() });
  const got = await reach.runTransaction(tx => D.designsLoad(tx, reach, 'desFresh'));
  assert.deepEqual(Object.keys(got).sort(), ['boltRifle', 'landship']);
  for (const id of ['boltRifle', 'landship']) assert.deepEqual(J(got[id]), J(D.BLUEPRINTS[id]), id + ': Mk 1, as drawn');
  assert.equal((await reach.collection('caForces/desFresh/des').get()).size, 0, 'nothing written for them');
  assert.equal((await real.collection('caForces/desFresh/des').get()).size, 0, 'nor in (default)');
  /* Muster Day's units (#807), slotted at Mk 1 before the Design Bureau opens */
  await LG.ledgerAppend(reach, { uid: 'desFresh', reg: 'forbidden', parts: OFF, o: 'test', entries: [{ k: 'build', m: 'boltRifle', mk: 1, c: 20 }, { k: 'build', m: 'landship', mk: 1, c: 10 }] });
  const b = reach.batch();
  F.forcesSet(b, reach, 'desFresh', { reg: 'forbidden', parts: OFF, data: { div: { d1: { b: 'b1', s: [{ m: 'boltRifle', x: 0, u: { 1: 20 } }, { m: 'landship', x: 0, u: { 1: 10 } }] } } } });
  await b.commit();
  const A = await reach.runTransaction(async tx => S.armyNow((await S.forcesLoad(tx, reach, ['desFresh'])).get('desFresh'), CFG));
  assert.deepEqual(A.skip, [], 'nothing skipped for want of a design');
  assert.equal(A.total, 60, '30 tier I units at tier I’s base rating');
  assert.equal((await reach.collection('caForces/desFresh/des').get()).size, 0, 'and still nothing written for them');
});

test('the first upgrade is written in the Reach and read back; every other nation keeps the blueprint', async () => {
  await reach.runTransaction(async tx => {
    const cur = (await D.designsLoad(tx, reach, 'desFresh', ['landship'])).landship;
    D.designWrite(tx, reach, 'desFresh', { reg: 'forbidden', parts: OFF, rec: D.designNext(cur, 0, { sb: 0.01 }) });
  });
  const s = (await reach.doc('caForces/desFresh/des/landship').get()).data();
  assert.deepEqual(D.designCheck(s, { stored: true }), [], 'a good record, as stored');
  assert.deepEqual([s.ws, s.br, s.tier, s.m, s.mark, s.sec, s.reg, s.v], ['tanks', 'tanks', 1, 'landship', 2, [1, 0, 0, 0, 0, 0], 'forbidden', 1]);
  assert.deepEqual(s.mk, { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] }, 2: { sb: 0.01, sec: [1, 0, 0, 0, 0, 0] } }, 'Mk 1 kept as it was');
  assert.equal((await real.doc('caForces/desFresh/des/landship').get()).exists, false, 'in the Reach’s database alone');
  const mine = await D.designsLoad(null, reach, 'desFresh');
  assert.deepEqual([mine.landship.mark, mine.boltRifle.mark], [2, 1]);
  assert.equal((await D.designsLoad(null, reach, 'desOther')).landship.mark, 1, 'another nation keeps the blueprint');
  /* a second upgrade follows the first */
  await reach.runTransaction(async tx => {
    const cur = (await D.designsLoad(tx, reach, 'desFresh', ['landship'])).landship;
    D.designWrite(tx, reach, 'desFresh', { reg: 'forbidden', parts: OFF, rec: D.designNext(cur, D.SELF_DEFENCE, { sb: 0.01 }) });
  });
  assert.deepEqual((await reach.doc('caForces/desFresh/des/landship').get()).get('sec'), [1, 0, 0, 0, 0, 1]);
  /* gone with the nation (the referee's forget, the Reach's reset), and founded again it holds the blueprint again */
  await F.forcesForget(reach, 'desFresh');
  assert.equal((await reach.collection('caForces/desFresh/des').get()).size, 0);
  assert.equal((await D.designsLoad(null, reach, 'desFresh')).landship.mark, 1);
});

test('refused in a real region while ca1 is off, written there once it is on', async () => {
  const go = async () => {
    const parts = await G.caParts(real);
    return real.runTransaction(async tx => {
      const cur = (await D.designsLoad(tx, real, 'desOther', ['boltRifle'])).boltRifle;
      D.designWrite(tx, real, 'desOther', { reg: 'meridian', parts, rec: D.designNext(cur, D.SELF_DEFENCE, { sb: 0 }) });
    });
  };
  await assert.rejects(go(), e => code(e) === 'ca_off');
  assert.equal((await real.doc('caForces/desOther/des/boltRifle').get()).exists, false, 'nothing written');
  await real.doc(G.CA_DOC).set({ parts: { ca1: true } }); G.caForget();
  await go();
  const s = (await real.doc('caForces/desOther/des/boltRifle').get()).data();
  assert.deepEqual([s.ws, s.br, s.mark, s.sec, s.reg], ['arms', 'infantry', 2, [0, 0, 0, 0, 0, 1], 'meridian']);
});

// Strength from the ledger, on the emulators (functions/ca-strength.js, docs/ca-strength.md; #791):
//   - in one transaction, as the referee will run it: both nations' ledgers, armies and designs read, both strengths
//     worked out, and both sides' losses sealed; the defender never signs in, and its ledger, division and strength
//     show the losses at once; every seal holds;
//   - a nation's record changed by hand (its army field, more units in a division) changes no strength;
//   - refused in a real region while ca1 is off, sealed there once it is on.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const S = await import('../functions/ca-strength.js');
const F = await import('../functions/ca-forces.js');
const LG = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const db = DB.defaultDb();

const code = e => e && e.details && e.details.code;
const UIDS = ['strAtt', 'strDef'];
/* made-up numbers, none of them the design's */
const CFG = S.strCfg(k => ({ 'battle.tier.base': [1, 2, 4, 6, 8, 10, 13, 16, 20, 25], 'battle.sections.cap': 0.2, 'battle.cap.forces': 1.4,
  'strength.exp': [1, 1.05, 1.1, 1.2, 1.3], 'strength.morale': [0.85, 1.1] })[k]).cfg;
const OFF = G.caPartsOf(null);

async function seed(uid, reg = 'forbidden', parts = OFF) {
  await LG.ledgerAppend(db, { uid, reg, parts, o: 'test', entries: [{ k: 'build', m: 't3', mk: 1, c: 80 }, { k: 'build', m: 'inf', mk: 1, c: 400 }] });
  const b = db.batch();
  F.forcesSet(b, db, uid, { reg, parts, data: { div: { d1: { b: 'b1', s: [{ m: 't3', x: 2, u: { 1: 80 } }, { m: 'inf', x: 1, u: { 1: 300 } }] } }, bm: { b1: 60 } } });
  F.forcesSet(b, db, uid, { reg, parts, kind: 'des', id: 't3', data: { br: 'tanks', tier: 3, mk: { 1: { sb: 0.06 } } } });
  F.forcesSet(b, db, uid, { reg, parts, kind: 'des', id: 'inf', data: { br: 'infantry', tier: 1, mk: { 1: { sb: 0 } } } });
  await b.commit();
}
async function clean() {
  for (const u of UIDS) { await LG.ledgerForget(db, u); await F.forcesForget(db, u); await db.doc('nations/' + u).delete(); }
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

test('one transaction, as the referee runs it: both strengths, both sides’ losses sealed; the offline defender’s show at once', async () => {
  await seed('strAtt'); await seed('strDef');
  const r = await db.runTransaction(async tx => {
    const M = await S.forcesLoad(tx, db, UIDS);
    const a = S.armyNow(M.get('strAtt'), CFG), d = S.armyNow(M.get('strDef'), CFG);
    const la = S.lossesSeal(tx, M.get('strAtt'), { reg: 'forbidden', parts: OFF, o: 'resolver', r: 'bt1', lost: [{ div: 'd1', m: 't3', mk: 1, c: 2 }] });
    const ld = S.lossesSeal(tx, M.get('strDef'), { reg: 'forbidden', parts: OFF, o: 'resolver', r: 'bt1', lost: [{ div: 'd1', m: 't3', mk: 1, c: 12 }, { div: 'd1', m: 'inf', mk: 1, c: 45 }] });
    return { a: a.total, d: d.total, la, ld, dAfter: S.armyNow(M.get('strDef'), CFG).total };
  });
  assert.equal(r.a, r.d, 'the same army on both sides');
  assert.ok(r.dAfter < r.d, 'the defender weaker in the same transaction');
  /* the defender never called: its ledger and its division already show the losses */
  const head = (await db.doc('caLedger/strDef').get()).data();
  assert.deepEqual([LG.ledgerCount(head, 't3', 1), LG.ledgerCount(head, 'inf', 1)], [68, 355]);
  const ents = (await LG.ledgerEntries(db, 'strDef')).entries;
  assert.deepEqual(ents.slice(-2).map(e => [e.k, e.m, e.c, e.r, e.o]), [['lose', 't3', 12, 'bt1', 'resolver'], ['lose', 'inf', 45, 'bt1', 'resolver']]);
  assert.deepEqual(LG.ledgerVerify(head, ents), { ok: true }, 'every seal holds');
  const army = (await db.doc('caForces/strDef').get()).data();
  assert.deepEqual(army.div.d1.s, [{ m: 't3', x: 2, u: { 1: 68 } }, { m: 'inf', x: 1, u: { 1: 255 } }]);
  assert.equal(army.bm.b1, 60, 'the rest of the army record kept');
  assert.equal(LG.ledgerCount((await db.doc('caLedger/strAtt').get()).data(), 't3', 1), 78);
  /* read again, fresh: the same strength the transaction saw after the losses */
  const again = await db.runTransaction(async tx => S.armyNow((await S.forcesLoad(tx, db, ['strDef'])).get('strDef'), CFG).total);
  assert.ok(Math.abs(again - r.dAfter) < 1e-9);
});

test('a record changed by hand changes no strength', async () => {
  await seed('strDef');
  const read = () => db.runTransaction(async tx => S.armyNow((await S.forcesLoad(tx, db, ['strDef'])).get('strDef'), CFG).total);
  const before = await read();
  /* the nation's record says it has a huge army; its army record claims more tanks than were ever built */
  await db.doc('nations/strDef').set({ reg: 'forbidden', army: 1e9, data: JSON.stringify({ army: 1e9, military: 1e9 }) });
  await db.doc('caForces/strDef').update({ 'div.d1.s': [{ m: 't3', x: 2, u: { 1: 5000 } }, { m: 'inf', x: 1, u: { 1: 300 } }], 'div.d1.strength': 1e9 });
  assert.ok(Math.abs((await read()) - before) < 1e-9, 'held to the ledger: no stronger');
});

test('refused in a real region while ca1 is off, sealed there once it is on', async () => {
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } }); G.caForget();
  await seed('strDef', 'meridian', await G.caParts(db));
  await db.doc(G.CA_DOC).delete(); G.caForget();
  const go = async () => db.runTransaction(async tx => {
    const M = await S.forcesLoad(tx, db, ['strDef']);
    return S.lossesSeal(tx, M.get('strDef'), { reg: 'meridian', parts: await G.caParts(db), o: 'resolver', r: 'bt2', lost: [{ div: 'd1', m: 't3', mk: 1, c: 1 }] });
  });
  await assert.rejects(go(), e => code(e) === 'ca_off');
  assert.equal(LG.ledgerCount((await db.doc('caLedger/strDef').get()).data(), 't3', 1), 80, 'nothing sealed');
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } }); G.caForget();
  assert.equal((await go()).lost.length, 1);
  assert.equal(LG.ledgerCount((await db.doc('caLedger/strDef').get()).data(), 't3', 1), 79);
});

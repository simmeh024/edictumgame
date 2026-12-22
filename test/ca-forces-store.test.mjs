// Forces are private, on the emulators (functions/ca-forces.js, docs/ca-forces.md; #790):
//   - the public summary the server writes holds the bases as everyone sees them and the title, and no division data,
//     whatever the server hands the writer; written whole each time;
//   - the config’s thresholds when the writer hands none in: the defaults, until an admin sets others;
//   - refused in a real region while ca1 is off, and written there once it is on; always in the Forbidden Reach;
//   - private documents written in a transaction, with the server's time;
//   - the forces and the summary go with a nation that is gone (the referee's forget).
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const F = await import('../functions/ca-forces.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const db = DB.defaultDb();

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function user() {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  return { uid: u.localId, token: u.idToken };
}
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const code = e => e && e.details && e.details.code;
const UIDS = ['frcA', 'frcB'];
const SRC = {
  power: 5000, bases: [{ id: 'b1', hex: 412, lv: 3, air: true, divisions: ['d1'], garrison: 40 }, { id: 'b2', hex: 98, lv: 1, sea: true }],
  divisions: [{ id: 'd1', slots: [{ m: 't1', c: 40, x: 3 }], strength: 812 }], designs: [{ id: 't1', tier: 2 }], marches: [{ id: 'm1', to: 77 }], strength: 812,
};
const AT = [100, 1000, 10000, 100000, 1000000];
async function clean() {
  for (const u of UIDS) await F.forcesForget(db, u);
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

test('the summary the server writes: bases and the title, no division data; written whole each time', async () => {
  await F.publicWrite(db, { uid: 'frcA', reg: 'forbidden', src: SRC, titles: AT });
  const d = (await db.doc('caPublic/frcA').get()).data();
  assert.deepEqual({ ...d, t: 0 }, { v: 1, t: 0, reg: 'forbidden', bases: [{ id: 'b1', hex: 412, lv: 3, air: true }, { id: 'b2', hex: 98, lv: 1, sea: true }], title: 'regional' });
  assert.ok(Math.abs(d.t - Date.now()) < 60000, 'the server’s time');
  for (const w of ['divisions', 'd1', 'slots', 'strength', 'garrison', 'designs', 'marches', '812', '5000'])
    assert.ok(!JSON.stringify({ ...d, t: 0 }).includes(w), 'no ' + w); /* not the server's time: 1797620812345 holds 812 */
  /* a base lost and a title dropped: the old ones do not linger */
  await F.publicWrite(db, { uid: 'frcA', reg: 'forbidden', src: { bases: [SRC.bases[1]], power: 50 }, titles: AT });
  assert.deepEqual((await db.doc('caPublic/frcA').get()).get('bases'), [{ id: 'b2', hex: 98, lv: 1, sea: true }]);
  assert.equal((await db.doc('caPublic/frcA').get()).get('title'), 'militia');
});

test('the config’s thresholds are used when a writer hands none in: its defaults until an admin sets others (#839)', async () => {
  C.caCfgForget();
  assert.deepEqual((await C.caCfgLoad()).vals[F.TITLE_CFG], [100, 250, 1000, 4000, 15000], 'the defaults');
  await F.publicWrite(db, { uid: 'frcB', reg: 'forbidden', src: SRC });
  const d = (await db.doc('caPublic/frcB').get()).data();
  assert.equal(d.title, F.titleOf(SRC.power, [100, 250, 1000, 4000, 15000]));
  assert.ok(d.title);
  assert.equal(d.bases.length, 2);
});

test('refused in a real region while ca1 is off, written there once it is on; always in the Forbidden Reach', async () => {
  await assert.rejects(F.publicWrite(db, { uid: 'frcA', reg: 'meridian', src: SRC, titles: AT }), e => code(e) === 'ca_off');
  await db.doc(G.CA_DOC).set({ parts: { ca2: true } });
  G.caForget();
  await assert.rejects(F.publicWrite(db, { uid: 'frcA', reg: 'meridian', src: SRC, titles: AT }), e => code(e) === 'ca_off', 'another part on is not enough');
  await assert.rejects(db.runTransaction(async tx => { F.forcesSet(tx, db, 'frcA', { reg: 'meridian', parts: await G.caParts(db), data: { div: {} } }); }), e => code(e) === 'ca_off');
  assert.equal((await db.doc('caPublic/frcA').get()).exists, false);
  assert.equal((await db.doc('caForces/frcA').get()).exists, false);
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } });
  G.caForget();
  await F.publicWrite(db, { uid: 'frcA', reg: 'meridian', src: SRC, titles: AT });
  assert.equal((await db.doc('caPublic/frcA').get()).get('title'), 'regional');
});

test('private documents, written in a transaction with the server’s time; gone with the nation', async () => {
  const u = await user(), parts = G.caPartsOf(null);
  await db.runTransaction(async tx => {
    F.forcesSet(tx, db, u.uid, { reg: 'forbidden', parts, data: { div: { d1: { slots: [{ m: 't1', c: 40, x: 3 }] } } } });
    F.forcesSet(tx, db, u.uid, { reg: 'forbidden', parts, kind: 'des', id: 't1', data: { tier: 2, sec: [3, 2, 1, 4, 0, 1] } });
    F.forcesSet(tx, db, u.uid, { reg: 'forbidden', parts, kind: 'mar', id: 'm1', data: { to: 77 } });
  });
  await F.publicWrite(db, { uid: u.uid, reg: 'forbidden', src: SRC, titles: AT });
  const army = (await db.doc('caForces/' + u.uid).get()).data();
  assert.deepEqual(army.div, { d1: { slots: [{ m: 't1', c: 40, x: 3 }] } });
  assert.equal(army.v, 1); assert.equal(army.reg, 'forbidden'); assert.ok(army.t > 0);
  assert.equal((await db.doc(`caForces/${u.uid}/des/t1`).get()).get('tier'), 2);
  const r = await call(u, 'referee', { op: 'forget' });
  assert.equal(r.ok, true);
  for (const p of [`caForces/${u.uid}`, `caForces/${u.uid}/des/t1`, `caForces/${u.uid}/mar/m1`, `caPublic/${u.uid}`])
    assert.equal((await db.doc(p).get()).exists, false, p + ' gone');
});

// The army ledger on the emulators (functions/ca-ledger.js, docs/ca-ledger.md; #789):
//   - a seal is one transaction: the head and its page, read back exactly, every seal sound;
//   - two nations in one transaction, and two seals of one nation in it, follow each other;
//   - six seals at once for one nation (each its own transaction, retried by Firestore): every one in order, no number
//     twice, the chain sound. More at once only times out on the emulator's locks: the resolver seals a region's events
//     one after another;
//   - pages roll over at 500, and the whole history reads back in order;
//   - an entry that takes away more than there is writes nothing;
//   - refused in a real region while ca1 is off, and sealed there once it is on; always in the Forbidden Reach;
//   - the ledger goes with a nation that is gone (the referee's forget).
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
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
const built = (c, m = 't1', mk = 1) => ({ k: 'build', m, mk, c });
const UIDS = ['ledA', 'ledB', 'ledC', 'ledD', 'ledE'];
const REACH = 'forbidden';
async function clean() {
  for (const u of UIDS) await db.recursiveDelete(db.doc(L.CA_LEDGER + '/' + u));
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

test('a seal is one transaction: the head and its page, read back exactly, every seal sound', async () => {
  const r = await L.ledgerAppend(db, { uid: 'ledA', reg: REACH, o: 'test', entries: [built(40), { k: 'lose', m: 't1', mk: 1, c: 5, r: 'battle-1' }, { k: 'base', x: 'b1', v: 2 }] });
  assert.equal(r.n, 3);
  const head = (await db.doc('caLedger/ledA').get()).data();
  assert.equal(head.n, 3); assert.equal(head.p, 0); assert.equal(head.pn, 3);
  assert.ok(Math.abs(head.t - Date.now()) < 60000, 'the server’s time');
  assert.equal(L.ledgerCount(head, 't1', 1), 35, 'the count from the head as stored');
  assert.deepEqual(head.lv, { base: { b1: 2 } });
  const page = (await db.doc('caLedger/ledA/p/0').get()).data();
  assert.deepEqual(page.e.map(e => [e.n, e.k]), [[1, 'build'], [2, 'lose'], [3, 'base']]);
  assert.deepEqual(page.e, r.sealed, 'the entries as sealed');
  const { head: h2, entries } = await L.ledgerEntries(db, 'ledA');
  assert.deepEqual(L.ledgerVerify(h2, entries), { ok: true });
  /* and a second seal follows the first */
  await L.ledgerAppend(db, { uid: 'ledA', reg: REACH, o: 'test', entries: [{ k: 'refit', m: 't1', mk: 1, to: 2, c: 10 }] });
  const x = await L.ledgerEntries(db, 'ledA');
  assert.equal(x.entries.length, 4);
  assert.deepEqual(L.ledgerCounts(x.head), { t1: { 1: 25, 2: 10 } });
  assert.deepEqual(L.ledgerVerify(x.head, x.entries), { ok: true });
});

test('two nations in one transaction, and two seals of one nation in it', async () => {
  await L.ledgerAppend(db, { uid: 'ledB', reg: REACH, o: 'test', entries: [built(20)] });
  await L.ledgerAppend(db, { uid: 'ledC', reg: REACH, o: 'test', entries: [built(30, 'inf', 2)] });
  const parts = await G.caParts(db);
  await db.runTransaction(async tx => {
    const H = await L.ledgerLoad(tx, db, ['ledB', 'ledC', 'ledB']);
    assert.equal(H.size, 2);
    L.ledgerSeal(tx, H.get('ledB'), { reg: REACH, parts, o: 'resolver', entries: [{ k: 'lose', m: 't1', mk: 1, c: 4, r: 'battle-9' }] });
    L.ledgerSeal(tx, H.get('ledC'), { reg: REACH, parts, o: 'resolver', entries: [{ k: 'lose', m: 'inf', mk: 2, c: 6, r: 'battle-9' }] });
    L.ledgerSeal(tx, H.get('ledB'), { reg: REACH, parts, o: 'resolver', entries: [{ k: 'lose', m: 't1', mk: 1, c: 1, r: 'battle-9' }] });
  });
  const b = await L.ledgerEntries(db, 'ledB'), c = await L.ledgerEntries(db, 'ledC');
  assert.equal(L.ledgerCount(b.head, 't1', 1), 15);
  assert.equal(L.ledgerCount(c.head, 'inf', 2), 24);
  assert.deepEqual(b.entries.map(e => e.n), [1, 2, 3]);
  assert.deepEqual(L.ledgerVerify(b.head, b.entries), { ok: true });
  assert.deepEqual(L.ledgerVerify(c.head, c.entries), { ok: true });
});

test('six seals at once for one nation: every one in order, no number twice, the chain sound', async () => {
  const rs = await Promise.all(Array.from({ length: 6 }, (_, i) => L.ledgerAppend(db, { uid: 'ledD', reg: REACH, o: 'test', entries: [built(i + 1)] })));
  assert.deepEqual(rs.map(r => r.n).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
  const x = await L.ledgerEntries(db, 'ledD');
  assert.equal(x.entries.length, 6);
  assert.equal(L.ledgerCount(x.head, 't1', 1), 21);
  assert.deepEqual(L.ledgerVerify(x.head, x.entries), { ok: true });
});

test('pages roll over at 500, and the whole history reads back in order', async () => {
  for (let i = 0; i < 6; i++) await L.ledgerAppend(db, { uid: 'ledE', reg: REACH, o: 'test', entries: Array(100).fill(built(1)) });
  const p = await Promise.all([0, 1, 2].map(n => db.doc('caLedger/ledE/p/' + n).get()));
  assert.deepEqual(p.map(s => s.exists ? s.get('e').length : 0), [500, 100, 0]);
  const x = await L.ledgerEntries(db, 'ledE');
  assert.deepEqual([x.head.p, x.head.pn, x.head.n], [1, 100, 600]);
  assert.deepEqual(x.entries.map(e => e.n), Array.from({ length: 600 }, (_, i) => i + 1));
  assert.deepEqual(L.ledgerVerify(x.head, x.entries), { ok: true });
});

test('an entry that takes away more than there is writes nothing', async () => {
  await L.ledgerAppend(db, { uid: 'ledA', reg: REACH, o: 'test', entries: [built(10)] });
  const before = (await db.doc('caLedger/ledA').get()).updateTime;
  await assert.rejects(L.ledgerAppend(db, { uid: 'ledA', reg: REACH, o: 'test', entries: [{ k: 'disband', m: 't1', mk: 1, c: 4 }, { k: 'lose', m: 't1', mk: 1, c: 7 }] }), e => code(e) === 'ca_ledger_short');
  assert.ok((await db.doc('caLedger/ledA').get()).updateTime.isEqual(before), 'the head untouched');
  assert.deepEqual((await db.doc('caLedger/ledA/p/0').get()).get('e').length, 1, 'no entry added');
});

test('refused in a real region while ca1 is off, sealed there once it is on; always in the Forbidden Reach', async () => {
  await assert.rejects(L.ledgerAppend(db, { uid: 'ledB', reg: 'meridian', o: 'test', entries: [built(5)] }), e => code(e) === 'ca_off');
  await db.doc(G.CA_DOC).set({ parts: { ca2: true } });
  G.caForget();
  await assert.rejects(L.ledgerAppend(db, { uid: 'ledB', reg: 'meridian', o: 'test', entries: [built(5)] }), e => code(e) === 'ca_off', 'another part on is not enough');
  assert.equal((await db.doc('caLedger/ledB').get()).exists, false, 'nothing written');
  await db.doc(G.CA_DOC).set({ parts: { ca1: true } });
  G.caForget();
  const r = await L.ledgerAppend(db, { uid: 'ledB', reg: 'meridian', o: 'test', entries: [built(5)] });
  assert.equal(r.n, 1);
  await L.ledgerAppend(db, { uid: 'ledC', reg: REACH, o: 'test', entries: [built(5)], parts: G.caPartsOf(null) });
});

test('the ledger goes with a nation that is gone: the referee’s forget', async () => {
  const u = await user();
  await L.ledgerAppend(db, { uid: u.uid, reg: REACH, o: 'test', entries: Array(100).fill(built(1)) });
  assert.ok((await db.doc('caLedger/' + u.uid).get()).exists);
  const r = await call(u, 'referee', { op: 'forget' });
  assert.equal(r.ok, true);
  assert.equal((await db.doc('caLedger/' + u.uid).get()).exists, false, 'the head');
  assert.equal((await db.collection('caLedger/' + u.uid + '/p').get()).size, 0, 'and its pages');
});

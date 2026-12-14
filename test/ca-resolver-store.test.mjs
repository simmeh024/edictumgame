// One resolver per region, on the emulators (functions/ca-resolver.js, docs/ca-resolver.md; #792):
//   - two triggers at once (the tick and a player's request, each running the resolver in its own runs): every event is
//     handled exactly once, and the runs, taken in turn, handle them in order of arrival;
//   - events not due yet, and another region's, stay;
//   - the referee callable's op caResolve: refused for a real-region nation while ca1 is off (the gate), and run once
//     it is on.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const R = await import('../functions/ca-resolver.js');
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
const OFF = G.caPartsOf(null);
/* a test kind: it marks each event handled with create, which fails if the event was ever handled before */
const KINDS = { test: { run: (tx, e, _, ctx) => { tx.create(db.doc('resTest/' + e.id), { by: ctx.by, at: e.at }); } } };
async function clean() {
  for (const s of (await db.collection('caDue').get()).docs) await s.ref.delete();
  for (const reg of ['forbidden', 'meridian']) await db.recursiveDelete(R.resRef(db, reg));
  await db.recursiveDelete(db.collection('resTest'));
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

test('two triggers at once: every event handled exactly once, and in order of arrival', async () => {
  const now = Date.now(), b = db.batch(), want = [];
  for (let i = 0; i < 30; i++) {
    const id = 'ev' + String(i).padStart(2, '0'), at = now - 60000 + (i % 6) * 1000, dep = now - 600000 + ((i * 7) % 4) * 1000;
    R.dueAdd(b, db, { reg: 'forbidden', parts: OFF, k: 'test', at, dep, now: at, kinds: KINDS, id });
    want.push({ id, at, dep });
  }
  R.dueAdd(b, db, { reg: 'forbidden', parts: OFF, k: 'test', at: now + 3600e3, now, kinds: KINDS, id: 'notyet' });
  R.dueAdd(b, db, { reg: 'meridian', parts: G.caPartsOf({ parts: { ca1: true } }), k: 'test', at: now - 1000, now: now - 1000, kinds: KINDS, id: 'elsewhere' });
  await b.commit();
  /* the tick and a player's request, at the same moment, each in runs of seven */
  const [t, p] = await Promise.all([
    R.resolveRegion(db, 'forbidden', { now, by: 'tick', parts: OFF, kinds: KINDS, batch: 7 }),
    R.resolveRegion(db, 'forbidden', { now, by: 'u:player', parts: OFF, kinds: KINDS, batch: 7 }),
  ]);
  assert.equal(t.n + p.n, 30, `all thirty handled between them (tick ${t.n}, player ${p.n})`);
  assert.ok([...t.ev, ...p.ev].every(x => x.ok), 'none refused: no event was handled twice (create would fail)');
  const marks = await db.collection('resTest').get();
  assert.equal(marks.size, 30, 'exactly once each');
  /* the runs, taken in turn, handled them in order of arrival */
  const logs = (await R.resRef(db, 'forbidden').collection('log').get()).docs.map(s => s.data()).sort((a, b) => a.n - b.n);
  assert.deepEqual(logs.flatMap(l => l.ev.map(x => x.id)), want.sort(R.dueCmp).map(x => x.id));
  assert.ok(logs.every(l => l.ev.length <= 7));
  const rec = (await R.resRef(db, 'forbidden').get()).data();
  assert.deepEqual([rec.n, rec.c], [logs.length, 30]);
  /* what is not due yet, and another region's, stays */
  assert.deepEqual((await db.collection('caDue').get()).docs.map(s => s.id).sort(), ['elsewhere', 'notyet']);
  /* run again: nothing to do */
  assert.equal((await R.resolveRegion(db, 'forbidden', { by: 'tick', parts: OFF, kinds: KINDS })).n, 0);
});

test('the referee’s op caResolve: refused for a real-region nation while ca1 is off, run once it is on', async () => {
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Resolverland' });
  try {
    await assert.rejects(call(u, 'referee', { op: 'caResolve' }), e => e.code === 'ca_off');
    await db.doc(G.CA_DOC).set({ parts: { ca1: true } });
    /* the functions emulator keeps its own switch cache for 30 seconds: wait it out */
    let r = null;
    for (let i = 0; i < 40 && !r; i++) { try { r = await call(u, 'referee', { op: 'caResolve' }); } catch (e) { if (e.code !== 'ca_off') throw e; await new Promise(f => setTimeout(f, 1000)); } }
    assert.deepEqual(r, { ok: true, n: 0, runs: 1, more: false });
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

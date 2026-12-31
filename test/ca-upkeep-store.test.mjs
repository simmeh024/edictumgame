// Upkeep, the reserve and base morale on the emulators (functions/ca-upkeep.js, docs/ca-upkeep.md; #804):
//   - units moved by a test account through the civic callable, in the Reach's own database: a division that takes units from the
//     reserve shares its readiness out, and the change begins the nation's days of morale;
//   - a day run by the resolver: how well the army is fed read from the private half (nationp), the last save from the record's own
//     time; the next day put down; desertion sealed in the ledger, whose chain holds;
//   - nobody deserts a nation saved more than 48 hours ago; a day that is not the record's own is refused;
//   - a real region: no day can be put down while ca1 is off.
// Every rule is test/ca-upkeep.test.mjs's.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const U = await import('../functions/ca-upkeep.js');
const R = await import('../functions/ca-resolver.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const { Timestamp } = createRequire(new URL('../functions/package.json', import.meta.url))('firebase-admin/firestore');
const db = DB.defaultDb(), reach = DB.frDb();

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, { 'content-type': 'application/json', authorization: 'Bearer owner' })).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const refused = c => e => (e && e.details && e.details.code) === c || e.code === c || assert.fail(`${c} expected: ${e && e.message}`);
const UID = 'cupA', H = 36e5, slot = (m, n, x = 0) => ({ m, x, pk: n, u: { 1: n }, wc: 0 });
async function nation(d, uid, { budget = { defence: 8, edu: 92 }, cup = null, last = Date.now(), reg = 'forbidden' } = {}) {
  await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, budget }), ts: Timestamp.fromMillis(last) });
  if (cup) await d.doc('nationp/' + uid).set({ j: JSON.stringify({ cup }) });
}
/* a base with no Barracks blocks, division D1 of 60 rifles with 3 points of readiness, and 30 more in the reserve */
async function army(d, uid, more = {}) {
  await d.doc(`caForces/${uid}/bas/B1`).set({ c: 0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 1, at: 10, reg: 'forbidden', v: 1, t: 10, bb: {} });
  await F.forcesRef(d, uid).set({ div: { D1: { b: 'B1', n: 1, at: 1, rd: { gr: 1, p: 3, t: Date.now() }, s: [slot('boltRifle', 60)] } }, rs: { B1: [slot('boltRifle', 30)] }, rv: 5, bm: { B1: 60 }, v: 1, t: 1, reg: 'forbidden', ...more });
  await L.ledgerAppend(d, { uid, reg: 'forbidden', parts: {}, o: 'test', entries: [{ k: 'build', m: 'boltRifle', mk: 1, c: 90 }] });
}
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data(), dues = async d => (await d.collection('caDue').get()).docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === 'morale');
const wipe = async (d, uid) => { await F.forcesForget(d, uid); await L.ledgerForget(d, uid); await d.doc('nations/' + uid).delete(); await d.doc('nationp/' + uid).delete(); for (const e of await dues(d)) await d.doc('caDue/' + e.id).delete(); };
async function clean() { for (const d of [db, reach]) await wipe(d, UID); await db.doc(G.CA_DOC).delete(); G.caForget(); C.caCfgForget(); }
before(clean); beforeEach(clean); after(clean);
const run = async (d, now) => (await R.resolveRun(d, 'forbidden', { now, by: 'test', parts: G.caPartsOf(null), conf: await C.caCfgLoad() })).ev.filter(e => e.k === 'morale');
/* its next day due now */
const due = (d, uid, now, more = {}) => d.runTransaction(async tx => { const ref = F.forcesRef(d, uid), a = (await tx.get(ref)).data(); const mo = U.moraleBegin(tx, d, { uid, reg: 'forbidden', parts: {}, army: {}, now, dueAdd: R.dueAdd }).mo; tx.set(ref, { ...a, mo, ...more }); return mo; });

test('units called up through the callable share the readiness out and begin the days; the resolver runs one', async () => {
  const holder = await user(), t = await user({ frt: holder.uid });
  await nation(reach, t.uid, { cup: { food: 99, oil: 0, iron: 9, q: 0.5 } }); await army(reach, t.uid);
  try {
    /* a battalion of rifles is full at 60, so the 20 make a second one */
    const t0 = Date.now(), s = await call(t, 'civic', { op: 'caDivMove', rv: 5, from: { b: 'B1', i: 0 }, to: { d: 'D1' }, u: { 1: 20 } });
    assert.equal(s.ok, true); const a = await armyOf(reach, t.uid), [d] = await dues(reach);
    assert.equal(a.div.D1.rd.p, 2, '3 points over 60 units, and 20 more with none'); assert.equal(s.army.div.D1.rd.p, 2, 'the page is told');
    assert.ok(a.mo && a.mo.due === d.id && d.u === t.uid && d.at === a.mo.nx && a.mo.nx > t0 + 2.9 * H && a.mo.nx < Date.now() + 6.1 * H, JSON.stringify(a.mo)); assert.deepEqual(a.bm, { B1: 60 });
    assert.deepEqual((await run(reach, a.mo.nx)).map(e => [e.ok, e.r]), [[true, { n: 1 }]]); const b = await armyOf(reach, t.uid);
    assert.deepEqual(b.mo.b.B1, { g: 43, p: { food: -12.5, pay: 0, room: -10, furlough: 5, weary: 0 } }); assert.equal(b.bm.B1, 55);
    assert.equal(b.mo.nx, a.mo.nx + 6 * H, 'a day of the Reach'); assert.deepEqual((await dues(reach)).map(e => e.id), [b.mo.due]); assert.deepEqual(b.div, a.div);
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally { await wipe(reach, t.uid); }
});

test('desertion: sealed in the ledger, whose chain holds; not from a nation nobody saved for 48 hours', async () => {
  const now = Date.now(); await nation(db, UID, { budget: { edu: 5 }, cup: { food: 9, q: 0 }, last: now - 49 * H }); await army(db, UID);
  const m1 = await due(db, UID, now, { bm: { B1: 15 } }); assert.deepEqual((await run(db, m1.nx)).map(e => e.r), [{ n: 1 }]); assert.equal((await armyOf(db, UID)).bm.B1, 10, 'its morale falls all the same'); assert.equal(L.ledgerCount(L.ledgerHead((await db.doc('caLedger/' + UID).get()).data()), 'boltRifle', 1), 90);
  await nation(db, UID, { budget: { edu: 5 }, last: m1.nx }); const a = await armyOf(db, UID), [e] = await run(db, a.mo.nx); assert.deepEqual([e.ok, e.r], [true, { n: 1, left: { B1: 2 } }]);
  const b = await armyOf(db, UID), E = await L.ledgerEntries(db, UID); assert.deepEqual([E.entries.at(-1).k, E.entries.at(-1).m, E.entries.at(-1).c], ['desert', 'boltRifle', 2]); assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds'); assert.equal(L.ledgerCount(E.head, 'boltRifle', 1), 88);
  assert.deepEqual([b.rs.B1[0].u, b.div.D1.s[0].u], [{ 1: 28 }, { 1: 60 }], 'the reserve goes first'); assert.deepEqual(b.mo.d, { t: a.mo.nx, c: { B1: 2 } });
});

test('a day that is not the record’s own changes nothing; and a real region has none while ca1 is off', async () => {
  const now = Date.now(); await nation(db, UID); await army(db, UID); const m = await due(db, UID, now); await F.forcesRef(db, UID).set({ mo: { ...m, due: 'another' } }, { merge: true });
  const was = await armyOf(db, UID); assert.deepEqual((await run(db, m.nx)).map(e => [e.ok, e.why]), [[false, 'ca_mo_due']]); assert.deepEqual(await armyOf(db, UID), was);
  await assert.rejects(db.runTransaction(async tx => U.moraleBegin(tx, db, { uid: UID, reg: 'meridian', parts: G.caPartsOf(null), army: {}, now, dueAdd: R.dueAdd })), refused('ca_off')); assert.equal((await dues(db)).length, 0);
});

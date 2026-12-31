// The 10-minute drill on the emulators (functions/ca-drill.js, docs/ca-drills.md; #805):
//   - a drill begun in the Reach's own database through the civic callable: the food set aside in the saved record, the
//     drill on its division, the payment on its base, the due event; ended by the resolver, with the experience in the army
//     record and the seal in the ledger, whose chain holds;
//   - a real region's nation is refused (ca_off) while ca1 is off, directly and through the callable, and nothing is written;
//   - a payment that paid for a drill founds, raises and builds nothing; a division disbanded leaves its wait to the next.
// Every rule and refusal is test/ca-drills.test.mjs's.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const O = await import('../functions/ca-drill.js');
const K = await import('../functions/ca-drill-core.js');
const R = await import('../functions/ca-resolver.js');
const Dv = await import('../functions/ca-divisions.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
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
let paid = 0;
const payId = () => 'cbDrl' + String(++paid).padStart(7, '0'), UID = 'cdrA', slot = (m, n, x = 0) => ({ m, x, pk: n, u: { 1: n }, wc: 0 });
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...rec }) }); }
async function setAside(d, uid) { const id = payId(); await nation(d, uid, { cbe: { id, r: { food: 9999 }, t: Date.now() } }); return id; }
/* a base with a Training Range, and division D1 on it: rifles Green and rifles nearly Veteran */
async function army(d, uid) {
  await d.doc(`caForces/${uid}/bas/B1`).set({ c: 0, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 1, at: 10, reg: 'forbidden', v: 1, t: 10, bb: { range: { lv: 1, pays: [] } } });
  await F.forcesRef(d, uid).set({ div: { D1: { b: 'B1', n: 1, at: 1, s: [slot('boltRifle', 60), slot('boltRifle', 20, 1.99)] } }, rv: 5, bm: { B1: 60 }, v: 1, t: 1, reg: 'forbidden' });
  await L.ledgerAppend(d, { uid, reg: 'forbidden', parts: {}, o: 'test', entries: [{ k: 'build', m: 'boltRifle', mk: 1, c: 80 }] });
}
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data(), baseOf = async (d, uid) => (await d.doc(`caForces/${uid}/bas/B1`).get()).data(), dues = async d => (await d.collection('caDue').get()).docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === 'drillUp');
async function clean() {
  for (const d of [db, reach]) { for (const e of await dues(d)) await d.doc('caDue/' + e.id).delete(); await F.forcesForget(d, UID); await L.ledgerForget(d, UID); await d.doc('nations/' + UID).delete(); }
  await db.doc(G.CA_DOC).delete(); G.caForget(); C.caCfgForget();
}
before(clean); beforeEach(clean); after(clean);

test('a test account drills a division through the callable, in the Reach’s own database; the resolver ends it and seals it', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), cfg = await C.caCfgLoad(), pay = await setAside(reach, t.uid);
  await army(reach, t.uid);
  try {
    const t0 = Date.now(), r = await call(t, 'civic', { op: 'caDrill', rv: 5, d: 'D1', pay });
    assert.equal(r.ok, true); assert.equal(r.rv, 6); assert.deepEqual(r.price, K.drPrice(cfg.vals, 80 * cfg.vals['crew.infantry'][0])); assert.equal(r.dl.end - r.dl.t, K.drMs(cfg.vals) / 4, 'the Reach’s clock'); assert.ok(r.dl.t >= t0 - 5000);
    const a = await armyOf(reach, t.uid), [due] = await dues(reach); assert.deepEqual(a.div.D1.dl, r.dl); assert.deepEqual(a.bm, { B1: 60 }); assert.deepEqual([due.id, due.at, due.x, due.u], [r.dl.due, r.dl.end, 'D1', t.uid]); assert.deepEqual((await baseOf(reach, t.uid)).rdp, [pay]);
    await assert.rejects(call(t, 'civic', { op: 'caDivDisband', rv: 6, d: 'D1' }), refused('ca_div_drill'));
    const v = await R.resolveRun(reach, 'forbidden', { now: r.dl.end, by: 'test', parts: G.caPartsOf(null), conf: cfg }); assert.deepEqual(v.ev.filter(e => e.k === 'drillUp').map(e => [e.ok, e.r]), [[true, { x: r.dl.xp, n: 2 }]]);
    const b = await armyOf(reach, t.uid), E = await L.ledgerEntries(reach, t.uid); assert.deepEqual(b.div.D1.s.map(s => s.x), [r.dl.xp, 2], 'and no further than Veteran'); assert.deepEqual(b.div.D1.dl, { t: r.dl.t });
    assert.deepEqual([E.entries.at(-1).k, E.entries.at(-1).x, E.entries.at(-1).v], ['drill', 'D1', Math.round(r.dl.xp * 1000)]); assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds'); assert.equal((await dues(reach)).length, 0);
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally { await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete(); }
});

test('a payment pays once; a division disbanded leaves its wait to the next one formed', async () => {
  const pay = await setAside(db, UID); await army(db, UID); const now = Date.now(), cfg = await C.caCfgLoad();
  const r = await O.caDrillOp(db, { uid: UID }, { rv: 5, d: 'D1', pay }, now); assert.equal(r.ok, true); await assert.rejects(B.caBaseUpOp(db, { uid: UID }, { id: 'B1', pay }), refused('ca_base_spent'));
  await R.resolveRun(db, 'forbidden', { now: r.dl.end, by: 'test', parts: G.caPartsOf(null), conf: cfg });
  const d = await Dv.caDivOp(db, { uid: UID }, 'caDivDisband', { rv: 7, d: 'D1' }, r.dl.end + 1); assert.equal(d.ok, true); assert.equal((await armyOf(db, UID)).dlx, now);
  const n = await Dv.caDivOp(db, { uid: UID }, 'caDivNew', { rv: d.rv, b: 'B1', take: [{ i: 0, u: { 1: 20 } }] }, r.dl.end + 2); assert.deepEqual((await armyOf(db, UID)).div[n.id].dl, { t: now });
  await assert.rejects(O.caDrillOp(db, { uid: UID }, { rv: n.rv, d: n.id, pay: await setAside(db, UID) }, r.dl.end + 3), refused('ca_dr_rest'));
});

test('a real region’s nation: refused while ca1 is off, through the callable too, and nothing written', async () => {
  await nation(db, UID, {}, 'meridian'); await assert.rejects(O.caDrillOp(db, { uid: UID }, { rv: 0, d: 'D1', pay: payId() }), refused('ca_off')); assert.equal((await F.forcesRef(db, UID).get()).exists, false);
  const u = await user(); await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable drill' });
  try { await assert.rejects(call(u, 'civic', { op: 'caDrill', rv: 0, d: 'D1', pay: payId() }), refused('ca_off')); assert.equal((await F.forcesRef(db, u.uid).get()).exists, false); assert.equal((await dues(db)).length, 0); }
  finally { await db.doc('nations/' + u.uid).delete(); }
});

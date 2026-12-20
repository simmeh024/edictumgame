// Readiness grades on the emulators (functions/ca-ready.js, docs/ca-readiness.md; #802):
//   - a division raised from grade I to II: the price set aside in the saved record (n.cbe) under the payment's id,
//     covering it, once; the points it held counted up at grade I and the Reach's speed, kept; the record's revision one
//     up and its other fields kept; the payment kept on its base (rdp); the raise sealed in the ledger (kind ready);
//   - the payment founds, raises and builds nothing else, and a base's payment raises no division;
//   - refused: an older revision, unpaid, short, spent, no such division, a bad request, no sign-in; nothing written;
//   - grade III needs a Drill Ground at its base, IV a Training Range at a Fort, V a Staff HQ; V is the top;
//   - a division keeps its readiness when it is moved;
//   - a real region's nation is refused (ca_off) while ca1 is off, directly and through the callable, and nothing is
//     written; a test account raises one through the civic callable, in the Forbidden Reach's own database alone.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const V = await import('../functions/ca-base-levels.js');
const O = await import('../functions/ca-ready.js');
const K = await import('../functions/ca-ready-core.js');
const Dv = await import('../functions/ca-divisions.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const Q = await import('../functions/ca-cmd-core.js');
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
const code = e => e && e.details && e.details.code;
const refused = c => e => code(e) === c || e.code === c;
const UIDS = ['crdA', 'crdB'];
let paid = 0;
const payId = () => 'cbRdy' + String(++paid).padStart(7, '0');
const RICH = { timber: 99999, iron: 99999, goods: 99999, gold: 999 };
const MIN = 60000;
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...rec }) }); }
async function setAside(d, uid, r = RICH, rec = {}) { const id = payId(); await nation(d, uid, { ...rec, cbe: { id, r, t: Date.now() } }); return id; }
/* a base as functions/ca-bases.js writes it, with what stands there (key → level) */
async function base(d, uid, id, lv, bb = {}, more = {}) {
  await d.doc(`caForces/${uid}/bas/${id}`).set({ c: 0, k: 'fort', w: 'Ardent', nm: 'Fort ' + id, lv, at: 10, reg: 'forbidden', v: 1, t: 10,
    bb: Object.fromEntries(Object.entries(bb).map(([k, l]) => [k, { lv: l, pays: [] }])), ...more });
}
const slot = (m, n) => ({ m, x: 0, pk: n, u: { 1: n }, wc: 0 });
/* an army record: division D1 at base B1, formed at `at`, with its readiness if any; the other fields kept */
async function army(d, uid, rd = null, at = 0, more = {}) {
  await F.forcesRef(d, uid).set({ div: { D1: { b: 'B1', n: 1, at, ...(rd ? { rd } : {}), s: [slot('boltRifle', 60)] } }, rv: 5, bm: { B1: 60 }, v: 1, t: 1, reg: 'forbidden', ...more });
  await L.ledgerAppend(d, { uid, reg: 'forbidden', parts: {}, o: 'test', entries: [{ k: 'build', m: 'boltRifle', mk: 1, c: 60 }] });
}
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data();
const baseOf = async (d, uid, id) => (await d.doc(`caForces/${uid}/bas/${id}`).get()).data();
const entries = async (d, uid) => (await L.ledgerEntries(d, uid)).entries;
const raise = async (uid, d, now, r = RICH, rec = {}) => O.caReadyOp(db, { uid }, { rv: d.rv, d: d.d || 'D1', pay: await setAside(db, uid, r, rec) }, now);
async function clean() {
  for (const d of [db, reach]) for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => { await clean(); for (const u of UIDS) await nation(db, u); });
after(clean);

test('grade I to II: paid once, the points counted up and kept, the record one revision up, the payment on its base, sealed', async () => {
  const cfg = await C.caCfgLoad(), P = K.rdPrice(cfg.vals, 2);
  await base(db, 'crdA', 'B1', 1); await army(db, 'crdA', null, 1000);
  /* grade I in the Reach: a point every 30 / 4 minutes of real time; 2.5 steps after forming it holds 2 */
  const step = 30 * MIN / 4, now = 1000 + 2.5 * step;
  const pay = await setAside(db, 'crdA', P), n0 = (await entries(db, 'crdA')).length;
  const r = await O.caReadyOp(db, { uid: 'crdA' }, { rv: 5, d: 'D1', pay }, now);
  /* a raise is training: the division's commander (#801; none kept, so a Colonel named from its id, in the rank from its
     forming) banks cmd.train days of merit */
  const c = { nm: Q.cmdName('D1', []), r: 5, t: 1000, m: cfg.vals['cmd.train'] };
  assert.ok(c.m > 0);
  assert.deepEqual({ ...r, sealed: undefined }, { ok: true, rv: 6, id: 'D1', rd: { gr: 2, p: 2, t: 1000 + 2 * step }, c, grade: 'II', price: P, sealed: undefined });
  const a = await armyOf(db, 'crdA');
  assert.deepEqual(a.div.D1, { b: 'B1', n: 1, at: 1000, rd: { gr: 2, p: 2, t: 1000 + 2 * step }, c, s: [slot('boltRifle', 60)] });
  assert.equal(a.rv, 6); assert.deepEqual(a.bm, { B1: 60 }, 'its other fields kept'); assert.equal(a.reg, 'forbidden');
  const b = await baseOf(db, 'crdA', 'B1');
  assert.deepEqual(b.rdp, [pay], 'the payment kept on its base'); assert.equal(b.lv, 1); assert.equal(b.nm, 'Fort B1');
  const E = await L.ledgerEntries(db, 'crdA');
  assert.equal(E.entries.length, n0 + 1);
  assert.deepEqual([E.entries.at(-1)].map(e => [e.k, e.x, e.v, e.o]), [['ready', 'D1', 2, 'caReadyUp']]);
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
  /* once: the same payment again is spent (with a Drill Ground, so grade III's need is met) */
  await db.doc('caForces/crdA/bas/B1').update({ 'bb.drill': { lv: 1, pays: [] } });
  await assert.rejects(O.caReadyOp(db, { uid: 'crdA' }, { rv: 6, d: 'D1', pay }, now), refused('ca_rd_spent'));
  /* and it founds no base, raises none, builds nothing */
  await assert.rejects(B.caBaseUpOp(db, { uid: 'crdA' }, { id: 'B1', pay }), refused('ca_base_spent'));
  assert.ok(V.basePays(b).includes(pay));
});

test('refused: an older revision, unpaid, short, spent, no such division, a bad request, no sign-in; nothing written', async () => {
  const cfg = await C.caCfgLoad(), P = K.rdPrice(cfg.vals, 2);
  await base(db, 'crdA', 'B1', 1, {}, { pay: 'cbFOUND00001' }); await army(db, 'crdA');
  const a0 = await armyOf(db, 'crdA'), b0 = await baseOf(db, 'crdA', 'B1'), n0 = (await entries(db, 'crdA')).length;
  await assert.rejects(raise('crdA', { rv: 4 }), e => refused('ca_rd_stale')(e) && e.details.rv === 5, 'drawn from an older record');
  await assert.rejects(O.caReadyOp(db, { uid: 'crdA' }, { rv: 5, d: 'D1', pay: payId() }), refused('ca_rd_unpaid'), 'none set aside under that id');
  for (const k of Object.keys(P)) await assert.rejects(raise('crdA', { rv: 5 }, Date.now(), { ...P, [k]: P[k] - 1 }), refused('ca_rd_unpaid'), 'short of ' + k);
  await setAside(db, 'crdA', RICH);
  await assert.rejects(O.caReadyOp(db, { uid: 'crdA' }, { rv: 5, d: 'D1', pay: 'cbFOUND00001' }), refused('ca_rd_spent'), 'the founding’s payment');
  await assert.rejects(raise('crdA', { rv: 5, d: 'D9' }), refused('ca_rd_none'));
  for (const d of [{ rv: 5, d: 'D1' }, { rv: -1, d: 'D1', pay: payId() }, { rv: 5, d: 'a/b', pay: payId() }, null])
    await assert.rejects(O.caReadyOp(db, { uid: 'crdA' }, d), refused('ca_rd_bad'), JSON.stringify(d));
  await assert.rejects(O.caReadyOp(db, { uid: 'crdB' }, { rv: 0, d: 'D1', pay: payId() }), refused('ca_rd_none'), 'another nation has no D1');
  await db.doc('nations/crdB').delete();
  await assert.rejects(O.caReadyOp(db, { uid: 'crdB' }, { rv: 0, d: 'D1', pay: payId() }), refused('ca_rd_nation'), 'no nation');
  await assert.rejects(O.caReadyOp(db, null, { rv: 5, d: 'D1', pay: payId() }), e => e.code === 'unauthenticated');
  assert.deepEqual(await armyOf(db, 'crdA'), a0);
  assert.deepEqual(await baseOf(db, 'crdA', 'B1'), b0);
  assert.equal((await entries(db, 'crdA')).length, n0);
});

test('III needs a Drill Ground at its base, IV a Training Range at a Fort, V a Staff HQ; V is the top', async () => {
  const cfg = await C.caCfgLoad(), now = Date.now();
  await base(db, 'crdA', 'B1', 2); await army(db, 'crdA', { gr: 2, p: 0, t: now });
  await assert.rejects(raise('crdA', { rv: 5 }, now), refused('ca_rd_drill'));
  await base(db, 'crdA', 'B1', 2, { drill: 1, range: 1 });
  const r3 = await raise('crdA', { rv: 5 }, now, K.rdPrice(cfg.vals, 3));
  assert.equal(r3.rd.gr, 3); assert.equal(r3.grade, 'III');
  /* the base's record was written anew by the test: its rdp went with it */
  await assert.rejects(raise('crdA', { rv: 6 }, now), refused('ca_rd_range'), 'a Camp is no Fort');
  await base(db, 'crdA', 'B1', 3, { range: 1 });
  const r4 = await raise('crdA', { rv: 6 }, now, K.rdPrice(cfg.vals, 4));
  assert.equal(r4.rd.gr, 4);
  await assert.rejects(raise('crdA', { rv: 7 }, now), refused('ca_rd_staff'));
  /* a Staff HQ at another of its bases will do; grade V costs gold bars */
  await base(db, 'crdA', 'B2', 1, { staff: 1 });
  const P5 = K.rdPrice(cfg.vals, 5);
  assert.ok(P5.gold > 0);
  await assert.rejects(raise('crdA', { rv: 7 }, now, { ...P5, gold: P5.gold - 1 }), refused('ca_rd_unpaid'), 'short of gold bars');
  const r5 = await raise('crdA', { rv: 7 }, now, P5);
  assert.equal(r5.rd.gr, 5); assert.equal(r5.grade, 'V');
  await assert.rejects(raise('crdA', { rv: 8 }, now), refused('ca_rd_top'));
  assert.deepEqual((await entries(db, 'crdA')).filter(e => e.k === 'ready').map(e => e.v), [3, 4, 5]);
});

test('points at the base’s speed: a Drill Ground, Rapid Mobilisation and the Army Reserve, read from the saved record', async () => {
  const cfg = await C.caCfgLoad();
  await base(db, 'crdA', 'B1', 1, { drill: 1 }); await army(db, 'crdA', null, 0);
  /* grade I: 30 minutes, less 20% for Rapid Mobilisation and 20% for a Drill Ground I, a quarter in the Reach */
  const step = Math.round(30 * MIN * 0.8 * 0.8 / 4), rec = { policies: { rapidMobilisation: true, reservists: true } };
  const r = await raise('crdA', { rv: 5 }, 2 * step + 5, K.rdPrice(cfg.vals, 2), rec);
  assert.deepEqual(r.rd, { gr: 2, p: 2, t: 2 * step }, 'two points back, the third under way');
  /* full at grade II: its 4 points and the Army Reserve's one, counted from the raise */
  const later = 2 * step + 100 * step;
  const r3 = await raise('crdA', { rv: 6 }, later, K.rdPrice(cfg.vals, 3), rec);
  assert.deepEqual(r3.rd, { gr: 3, p: 5, t: later });
});

test('a division keeps its readiness when it is moved', async () => {
  await base(db, 'crdA', 'B1', 1); await army(db, 'crdA', { gr: 3, p: 2, t: 99 });
  const r = await Dv.caDivOp(db, { uid: 'crdA' }, 'caDivMove', { rv: 5, from: { d: 'D1', i: 0 }, to: { b: 'B1' }, u: { 1: 10 } });
  assert.equal(r.ok, true);
  assert.deepEqual((await armyOf(db, 'crdA')).div.D1.rd, { gr: 3, p: 2, t: 99 });
});

test('a real region’s nation: refused while ca1 is off, through the callable too, and nothing written', async () => {
  await nation(db, 'crdA', {}, 'meridian');
  await assert.rejects(O.caReadyOp(db, { uid: 'crdA' }, { rv: 0, d: 'D1', pay: payId() }), refused('ca_off'));
  assert.equal((await F.forcesRef(db, 'crdA').get()).exists, false);
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable readiness' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caReadyUp', rv: 0, d: 'D1', pay: payId() }), e => e.code === 'ca_off');
    assert.equal((await F.forcesRef(db, u.uid).get()).exists, false);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account raises a division through the civic callable, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), cfg = await C.caCfgLoad(), pay = payId();
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach drill', j: JSON.stringify({ name: 'Reach drill', cbe: { id: pay, r: K.rdPrice(cfg.vals, 2), t: 1 } }) });
  await base(reach, t.uid, 'B1', 1); await army(reach, t.uid);
  try {
    const r = await call(t, 'civic', { op: 'caReadyUp', rv: 5, d: 'D1', pay });
    assert.equal(r.ok, true); assert.equal(r.rd.gr, 2); assert.equal(r.rv, 6);
    assert.equal((await armyOf(reach, t.uid)).div.D1.rd.gr, 2);
    assert.deepEqual((await baseOf(reach, t.uid, 'B1')).rdp, [pay]);
    assert.equal((await entries(reach, t.uid)).at(-1).k, 'ready');
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});

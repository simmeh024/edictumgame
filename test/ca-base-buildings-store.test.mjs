// The base's own buildings, on the emulators (functions/ca-base-bld.js, docs/ca-base-buildings.md; #799):
//   - a base's first factory is free: the build written on the base, its due event, and at its end the resolver puts its
//     level in the base and seals it in the ledger (kind bld), not a moment before;
//   - every other level is paid: the price set aside in the saved record (n.cbe) under the payment's id, covering it, once;
//     a payment a building took founds or raises no base, and the other way round;
//   - one build at a time at a base; no higher than the base (a Camp's go to II); one building in each of the level's
//     slots; one Staff HQ a nation;
//   - a base raised and a building finished in the same run: both kept (the handlers share one load);
//   - refused: a bad request, another's base, no sign-in;
//   - a real region's nation is refused (ca_off) while ca1 is off, directly and through the callable, and nothing is
//     written; a test account builds through the civic callable and the resolver finishes it through the referee's, in the
//     Forbidden Reach's own database and nowhere else.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const B = await import('../functions/ca-bases.js');
const O = await import('../functions/ca-base-bld.js');
const K = await import('../functions/ca-bld-core.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const V = await import('../functions/ca-base-levels.js');
const R = await import('../functions/ca-resolver.js');
const db = DB.defaultDb(), reach = DB.frDb();
/* a base's days of morale (#804, test/ca-upkeep-store.test.mjs) fall due between what these tests wait for: left out */
const own = l => (l || []).filter(e => e.k !== 'morale');

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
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
/* places on the Forbidden Reach's real map where bases may stand, gap hexes apart */
const GRID = B.regionGrid('forbidden'), LAND = B.regionLand('forbidden');
const spotsApart = (gap, n) => { const out = []; for (let c = 0; c < LAND.length && out.length < n; c++) if (LAND[c] && out.every(x => B.hexDistIn(x, c, GRID.cols) >= gap)) out.push(c); return out; };
const UIDS = ['cbbA', 'cbbB'];
let paid = 0;
const payId = () => 'cbBld' + String(++paid).padStart(7, '0');
const RICH = { timber: 99999, iron: 99999, goods: 99999, gold: 999 };
/* a nation of 500 million people with High Command: it may hold six bases */
const BIG = () => ({ pop: 500, popAt: Date.now(), pk: 500, cities: [{ id: 'hq', c: 0, b: [{ k: 'staffhq', d: 1, tr: 2 }] }] });
async function nation(d, uid, rec = {}, reg = 'forbidden') { await d.doc('nations/' + uid).set({ reg, name: 'Nation ' + uid, j: JSON.stringify({ name: 'Nation ' + uid, reg, ...BIG(), ...rec }) }); }
async function setAside(d, uid, r = RICH) { const id = payId(); await nation(d, uid, { cbe: { id, r, t: Date.now() } }); return id; }
const found = async (uid, c, w, now) => (await B.caBaseOp(db, { uid }, { c, k: 'fort', w, pay: await setAside(db, uid) }, now)).base;
/* a build as the page asks for it: the price set aside first, none for a free factory */
const build = async (uid, id, k, now, r = RICH) => O.caBldOp(db, { uid }, { id, k, ...(r ? { pay: await setAside(db, uid, r) } : {}) }, now);
const doc = async (uid, id) => (await db.doc(`caForces/${uid}/bas/${id}`).get()).data();
const headOf = async (d, uid) => L.ledgerHead((await L.ledgerRef(d, uid).get()).data());
/* runs the resolver at the build's end */
async function finish(uid, id, now) { const b = await doc(uid, id); const res = await R.resolveRegion(db, 'forbidden', { now: b.bu.end }); return { res, end: b.bu.end }; }
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); }
    for (const s of (await d.collection('caBaseMap').get()).docs) await s.ref.delete();
    for (const s of (await d.collection(R.CA_DUE).get()).docs) await s.ref.delete();
    await d.recursiveDelete(R.resRef(d, 'forbidden'));
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
before(clean);
beforeEach(async () => { await clean(); for (const u of UIDS) await nation(db, u); });
after(clean);

test('the first factory is free: written on the base, due at its end, and finished by the resolver with its level sealed', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1] = spotsApart(gap, 1), T0 = Date.now();
  const b = await found('cbbA', c1, 'Ardent', T0), now = T0 + 1000;
  const r = await O.caBldOp(db, { uid: 'cbbA' }, { id: b.id, k: 'motor' }, now);
  /* hours of the region's own time: the Forbidden Reach runs four times as fast */
  const end = now + Math.round(K.bldHours(cfg.vals, 1) * 3600000) / 4;
  assert.deepEqual(r.base.bu, { k: 'motor', lv: 1, at: now, end, p: {}, cv: cfg.v, free: true });
  assert.equal(r.name, 'Motor Pool'); assert.equal(r.level, 'I');
  const due = own((await db.collection(R.CA_DUE).get()).docs.map(s => s.data()));
  assert.deepEqual(due.map(d => [d.k, d.at, d.u, d.x, d.d.k, d.d.lv, d.reg]), [['bldUp', end, 'cbbA', b.id, 'motor', 1, 'forbidden']]);
  /* one build at a time at a base */
  await assert.rejects(build('cbbA', b.id, 'depot', now + 1), refused('ca_bld_busy'));
  assert.equal(own((await R.resolveRegion(db, 'forbidden', { now: end - 1 })).ev).length, 0, 'not due a moment before');
  assert.equal((await doc('cbbA', b.id)).bb, undefined);
  const res = await R.resolveRegion(db, 'forbidden', { now: end });
  assert.deepEqual(own(res.ev).map(e => [e.k, e.ok]), [['bldUp', true]]);
  const d = await doc('cbbA', b.id);
  assert.deepEqual(d.bb, { motor: { lv: 1, at: now, done: end, p: {}, cv: cfg.v, pays: [], free: true } });
  assert.equal(d.bu, undefined, 'the build is over');
  assert.equal(d.lv, 1, 'the base’s own level unchanged');
  assert.equal((await headOf(db, 'cbbA')).lv.bld[K.bldSubject(b.id, 'motor')], 1, 'the level sealed');
  const E = await L.ledgerEntries(db, 'cbbA');
  assert.deepEqual(E.entries.filter(e => e.k === 'base' || e.k === 'bld').map(e => [e.k, e.x, e.v, e.o]), [['base', b.id, 1, 'caBase'], ['bld', K.bldSubject(b.id, 'motor'), 1, 'bldUp']]);
  assert.deepEqual(L.ledgerVerify(E.head, E.entries), { ok: true }, 'the chain holds');
  assert.equal(own((await db.collection(R.CA_DUE).get()).docs.map(s => s.data())).length, 0, 'handled once');
  /* the second factory is paid */
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: b.id, k: 'armoury' }, end + 1), refused('ca_bld_unpaid'));
});

test('a paid level: the price set aside under its id, covering it, once; a building’s payment founds no base', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1, c2] = spotsApart(gap, 2), P = K.bldPrice(cfg.vals, 1);
  const b = await found('cbbA', c1, 'Ardent');
  await assert.rejects(build('cbbA', b.id, 'depot', Date.now(), null), refused('ca_bld_unpaid'), 'none set aside');
  const other = await setAside(db, 'cbbA');
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: b.id, k: 'depot', pay: payId() }), refused('ca_bld_unpaid'), 'not the payment set aside: ' + other);
  for (const k of Object.keys(P)) await assert.rejects(build('cbbA', b.id, 'depot', Date.now(), { ...P, [k]: P[k] - 1 }), refused('ca_bld_unpaid'), 'short of ' + k);
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: b.id, k: 'depot', pay: b.pay }), refused('ca_bld_spent'), 'the founding’s payment');
  const pay = await setAside(db, 'cbbA', P), now = Date.now();
  const r = await O.caBldOp(db, { uid: 'cbbA' }, { id: b.id, k: 'depot', pay }, now);
  assert.deepEqual(r.base.bu, { k: 'depot', lv: 1, at: now, end: now + Math.round(K.bldHours(cfg.vals, 1) * 3600000) / 4, p: P, cv: cfg.v, pay });
  /* the building's payment founds no base, and raises none */
  await assert.rejects(B.caBaseOp(db, { uid: 'cbbA' }, { c: c2, k: 'camp', w: 'Vigil', pay }), refused('ca_base_spent'));
  await assert.rejects(B.caBaseUpOp(db, { uid: 'cbbA' }, { id: b.id, pay }), refused('ca_base_spent'));
  await finish('cbbA', b.id);
  assert.deepEqual((await doc('cbbA', b.id)).bb.depot.pays, [pay], 'kept with the level it paid for');
  await assert.rejects(B.caBaseOp(db, { uid: 'cbbA' }, { c: c2, k: 'camp', w: 'Vigil', pay }), refused('ca_base_spent'), 'and still spent once done');
});

test('no higher than the base, one building a slot, one Staff HQ a nation; a base raised and a building finished in one run', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1, c2] = spotsApart(gap, 2);
  const b = await found('cbbA', c1, 'Ardent'), b2 = await found('cbbA', c2, 'Vigil');
  let now = Date.now();
  /* an Outpost's five slots: the free Motor Pool and four paid */
  const five = ['motor', 'barracks', 'depot', 'range', 'hospital'];
  for (const k of five) {
    await build('cbbA', b.id, k, now, k === 'motor' ? null : K.bldPrice(cfg.vals, 1));
    const { res, end } = await finish('cbbA', b.id);
    assert.deepEqual(own(res.ev).map(e => [e.k, e.ok]), [['bldUp', true]], k);
    now = end + 1000;
  }
  assert.deepEqual(Object.keys((await doc('cbbA', b.id)).bb).sort(), [...five].sort());
  await assert.rejects(build('cbbA', b.id, 'drill', now), refused('ca_bld_slots'), 'a sixth needs a Camp');
  await assert.rejects(build('cbbA', b.id, 'barracks', now), refused('ca_bld_level'), 'an Outpost’s stay at I');
  /* a Staff HQ at the other base (the full one has no slot for it either way) */
  await build('cbbA', b2.id, 'staff', now);
  await assert.rejects(build('cbbA', b.id, 'staff', now), refused('ca_bld_slots'));
  const { end: sEnd } = await finish('cbbA', b2.id);
  now = sEnd + 1000;
  /* raising the base to a Camp, and a building at the other base, due in one run: both kept */
  const up = await B.caBaseUpOp(db, { uid: 'cbbA' }, { id: b.id, pay: await setAside(db, 'cbbA', V.baseUpPrice(cfg.vals, 2)) }, now);
  const bStart = up.base.up.end - Math.round(K.bldHours(cfg.vals, 1) * 3600000) / 4;
  await build('cbbA', b2.id, 'motor', bStart, null);
  assert.equal((await doc('cbbA', b2.id)).bu.end, up.base.up.end, 'due together');
  /* a second base of the nation finishing with the first's upgrade: one load for both */
  const res = await R.resolveRegion(db, 'forbidden', { now: up.base.up.end });
  assert.deepEqual(own(res.ev).map(e => [e.k, e.ok]).sort(), [['baseUp', true], ['bldUp', true]]);
  assert.equal((await doc('cbbA', b.id)).lv, 2, 'a Camp');
  assert.equal((await doc('cbbA', b2.id)).bb.motor.lv, 1);
  assert.equal((await doc('cbbA', b2.id)).bb.staff.lv, 1, 'what stood before is kept');
  now = up.base.up.end + 1000;
  /* a Camp's sixth slot and level II; the Staff HQ stays one */
  await assert.rejects(build('cbbA', b.id, 'staff', now), refused('ca_bld_one'));
  await build('cbbA', b.id, 'barracks', now, K.bldPrice(cfg.vals, 2));
  const { end } = await finish('cbbA', b.id);
  assert.equal((await doc('cbbA', b.id)).bb.barracks.lv, 2);
  await build('cbbA', b.id, 'drill', end + 1000, K.bldPrice(cfg.vals, 1));
  const head = await headOf(db, 'cbbA');
  assert.equal(head.lv.bld[K.bldSubject(b.id, 'barracks')], 2);
  assert.equal(head.lv.base[b.id], 2);
});

test('the same base’s upgrade and building due together: both kept', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1] = spotsApart(gap, 1);
  const b = await found('cbbA', c1, 'Ardent'), now = Date.now();
  const up = await B.caBaseUpOp(db, { uid: 'cbbA' }, { id: b.id, pay: await setAside(db, 'cbbA', V.baseUpPrice(cfg.vals, 2)) }, now);
  await build('cbbA', b.id, 'motor', up.base.up.end - Math.round(K.bldHours(cfg.vals, 1) * 3600000) / 4, null);
  const d0 = await doc('cbbA', b.id);
  assert.ok(d0.up && d0.bu, 'both under way at once');
  const res = await R.resolveRegion(db, 'forbidden', { now: up.base.up.end });
  assert.deepEqual(own(res.ev).map(e => [e.k, e.ok]).sort(), [['baseUp', true], ['bldUp', true]]);
  const d = await doc('cbbA', b.id);
  assert.equal(d.lv, 2); assert.equal(d.up, undefined);
  assert.equal(d.bb.motor.lv, 1); assert.equal(d.bu, undefined);
  assert.equal(d.ups.length, 1, 'the upgrade kept in its history');
});

test('refused: a bad request, another’s base or none, no sign-in', async () => {
  const cfg = await C.caCfgLoad(), gap = C.caCfgGet(cfg, B.BASE_CFG.gap), [c1, c2] = spotsApart(gap, 2);
  const a = await found('cbbA', c1, 'Ardent'), bb = await found('cbbB', c2, 'Vigil');
  for (const d of [{ id: a.id }, { id: a.id, k: 'tower' }, { id: 'a/b', k: 'motor' }, { id: a.id, k: 'motor', pay: 'nope' }])
    await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, d), refused('ca_bld_bad'), JSON.stringify(d));
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: bb.id, k: 'motor' }), refused('ca_bld_none'), 'another nation’s base');
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: 'nosuchbase', k: 'motor' }), refused('ca_bld_none'));
  await assert.rejects(O.caBldOp(db, null, { id: a.id, k: 'motor' }), e => e.code === 'unauthenticated');
  assert.equal((await doc('cbbB', bb.id)).bu, undefined, 'nothing written');
});

test('a real region’s nation: refused while ca1 is off, through the callable too, and nothing written', async () => {
  await nation(db, 'cbbA', {}, 'meridian');
  await assert.rejects(O.caBldOp(db, { uid: 'cbbA' }, { id: 'somebase', k: 'motor' }), refused('ca_off'));
  assert.equal((await db.collection('caForces/cbbA/bas').get()).size, 0);
  assert.equal((await db.collection(R.CA_DUE).get()).size, 0);
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Callable building' });
  try {
    await assert.rejects(call(u, 'civic', { op: 'caBld', id: 'somebase', k: 'motor' }), e => e.code === 'ca_off');
    assert.equal((await db.collection(`caForces/${u.uid}/bas`).get()).size, 0);
  } finally { await db.doc('nations/' + u.uid).delete(); }
});

test('a test account builds through the civic callable and the resolver finishes it, in the Forbidden Reach’s own database and nowhere else', async () => {
  const holder = await user(), t = await user({ frt: holder.uid }), [c1] = spotsApart(3, 1);
  const pay = payId();
  await reach.doc('nations/' + t.uid).set({ reg: 'forbidden', name: 'Reach builder', j: JSON.stringify({ name: 'Reach builder', ...BIG(), cbe: { id: pay, r: RICH, t: 1 } }) });
  try {
    const r = await call(t, 'civic', { op: 'caBase', c: c1, k: 'fort', w: 'Ardent', pay });
    const m = await call(t, 'civic', { op: 'caBld', id: r.base.id, k: 'motor' });
    assert.equal(m.ok, true); assert.equal(m.base.bu.k, 'motor'); assert.equal(m.base.bu.free, true);
    const dues = await reach.collection('caDue').where('x', '==', r.base.id).get();
    assert.equal(dues.size, 1, 'its due event, in the Reach’s database');
    assert.equal(dues.docs[0].get('k'), 'bldUp');
    assert.equal((await db.collection('caDue').where('x', '==', r.base.id).get()).size, 0, 'and not in the real world’s');
    const end = Date.now() - 1000, bref = reach.doc(`caForces/${t.uid}/bas/${r.base.id}`);
    await bref.update({ 'bu.end': end }); await dues.docs[0].ref.update({ at: end });
    const res = await call(t, 'referee', { op: 'caResolve' });
    assert.equal(res.ok, true); assert.equal(res.n, 1, JSON.stringify(res));
    assert.equal((await bref.get()).get('bb').motor.lv, 1, 'a Motor Pool I');
    assert.equal((await headOf(reach, t.uid)).lv.bld[K.bldSubject(r.base.id, 'motor')], 1);
    for (const p of [`caForces/${t.uid}/bas/${r.base.id}`, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete();
  }
});

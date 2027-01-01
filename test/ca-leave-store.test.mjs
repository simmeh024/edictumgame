// Leave on the real store (#852; docs/ca-leave.md): functions/ca-leave.js through the civic callable and a save, on the emulators.
//   - asked for and called off by a test account in the Reach; a real region is refused (ca_off) while ca1 is off, and nothing is written;
//   - the resolver begins it, in real transactions: the summary and the region's base map say so, and another nation's casus belli is
//     refused; it ends, and both are clean;
//   - a war in the record on the day it should begin: it does not, and says why;
//   - it begins while the region's wars are paused (#846): a division on its way waits for the end of the pause, then turns round.
//   firebase emulators:exec --project demo-edictum --only auth,firestore,functions "node --test test/ca-leave-store.test.mjs"   (in npm run test:admin)
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099'), FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const V = await import('../functions/ca-leave.js');
const K = await import('../functions/ca-leave-core.js');
const P = await import('../functions/ca-power.js');
const B = await import('../functions/ca-bases.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const R = await import('../functions/ca-resolver.js');
const Mp = await import('../functions/ca-base-map.js');
const Pz = await import('../functions/ca-pause.js');
const Pc = await import('../functions/ca-pause-core.js');
const db = DB.defaultDb(), reach = DB.frDb(), REG = 'forbidden', HOUR = 36e5, DAY = 24 * HOUR, Q = DAY / 4;

const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json(), me = { uid: u.localId, token: u.idToken };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, { 'content-type': 'application/json', authorization: 'Bearer owner' })).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
async function call(u, data) {
  const b = await (await fetch(FN + 'civic', { method: 'POST', headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) }, body: JSON.stringify({ data }) })).json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const code = e => (e && e.details && e.details.code) || (e && e.code);
const COLS = B.regionGrid(REG).cols, land = B.regionLand(REG), LAND = [...land.keys()].filter(c => land[c]), UIDS = ['lveA', 'lveB'], CAPS = [LAND[100], LAND[Math.floor(LAND.length / 2)]];
const army = async (u, d = reach) => (await F.forcesRef(d, u).get()).data(), pub = async (u, d = reach) => (await F.publicRef(d, u).get()).data(), face = async u => ((await Mp.mapRef(reach, REG).get()).get('n') || {})[u];
async function wipe(d, u) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); await F.publicRef(d, u).delete(); for (const s of (await d.collection(R.CA_DUE).where('u', '==', u).get()).docs) await s.ref.delete(); }
/* every due event of the Reach goes, not only these nations': the tests here move the clock on, and would run what an earlier suite left */
async function clean() { for (const u of UIDS) { await wipe(reach, u); await wipe(db, u); } for (const s of (await reach.collection(R.CA_DUE).get()).docs) await s.ref.delete(); await Mp.mapRef(reach, REG).delete(); await db.doc(G.CA_DOC).delete(); G.caForget(); C.caCfgForget(); }
async function nation(uid, i, more = {}) {
  const c = CAPS[i], j = { name: 'Nation ' + uid, reg: REG, pop: 40, loc: { r: Math.floor(c / COLS), c: c % COLS }, cities: [], founded: 100, wars: {}, ...more }, now = Date.now();
  await reach.doc('nations/' + uid).set({ reg: REG, name: j.name, army: 1, ts: DB.defaultDb ? new Date(now) : now, j: JSON.stringify(j) });
  await reach.runTransaction(async tx => { F.forcesSet(tx, reach, uid, { reg: REG, parts: {}, data: { rv: 1, div: {}, rs: {} }, now }); F.publicSet(tx, reach, uid, { reg: REG, parts: {}, src: { bases: [{ id: 'b1', hex: c, lv: 2, nm: 'Fort Vigil' }] }, now }); });
}
const op = (uid, d, now) => V.caLeaveOp(reach, { uid, token: {} }, { op: 'caLeave', ...d }, now);
const due = async u => (await reach.collection(R.CA_DUE).where('u', '==', u).get()).docs.map(s => s.data()).filter(d => d.k === 'leave');
before(clean); beforeEach(clean); after(clean);

test('asked for, begun, ended, in the server’s own transactions; another nation cannot begin a war with it meanwhile', async () => {
  await nation('lveA', 0); await nation('lveB', 1); const now = Date.now(), r = await op('lveA', { a: 'ask', n: 4 }, now); assert.deepEqual(r.away, { a: now + Q, b: now + Q + DAY }); assert.deepEqual((await due('lveA')).map(d => d.at), [now + Q]); assert.equal((await pub('lveA')).lv, undefined);
  const why = async t => { const { vals } = await C.caCfgLoad(); return reach.runTransaction(tx => P.judged(tx, reach, { uid: 'lveB', d: 'lveA', reg: REG, vals, now: t })); }; assert.notEqual((await why(now)).why, 'leave');
  const go = async t => { const x = await R.resolveRegion(reach, REG, { now: t, by: 'test' }); for (const e of x.ev) assert.equal(e.ok, true, JSON.stringify(e)); return x; }; assert.equal((await go(now + Q)).n, 1);
  assert.equal((await army('lveA')).lv.on, true); assert.equal((await pub('lveA')).lv, now + Q + DAY); assert.deepEqual(await face('lveA'), Mp.mapFace(await pub('lveA'))); assert.deepEqual((await pub('lveA')).bases.map(b => b.id), ['b1']);
  const w = await why(now + Q + 1); assert.deepEqual([w.why, w.until], ['leave', now + Q + DAY]); await go(now + Q + DAY); const A = await army('lveA'); assert.deepEqual(A.lv, { l: [{ a: now + Q, b: now + Q + DAY }] }); assert.equal((await pub('lveA')).lv, undefined); assert.deepEqual(await face('lveA'), Mp.mapFace(await pub('lveA'))); assert.deepEqual(await due('lveA'), []);
  assert.equal(K.lvOf(A).l.length, 1); await op('lveA', { a: 'ask', n: 1 }, now + Q + DAY); await op('lveA', { a: 'end' }, now + Q + DAY + 1); assert.deepEqual((await army('lveA')).lv.l, A.lv.l, 'one called off counts for nothing');
});
test('at war on the day it should begin: it does not, and says why', async () => {
  await nation('lveA', 0); const now = Date.now(); await op('lveA', { a: 'ask', n: 4 }, now); const s = (await reach.doc('nations/lveA').get()).data(); await reach.doc('nations/lveA').update({ j: JSON.stringify({ ...JSON.parse(s.j), wars: { 'npc-x': { t: now, g: 'c' } } }) });
  await R.resolveRegion(reach, REG, { now: now + Q, by: 'test' }); assert.deepEqual((await army('lveA')).lv, { no: { w: 'war', t: now + Q } }); assert.equal((await pub('lveA')).lv, undefined); await assert.rejects(op('lveA', { a: 'ask', n: 1 }, now + Q), e => code(e) === 'ca_lv_war');
});
test('it begins in a pause of the wars: the division on its way is called home, sets out once the pause is over, and is home after as long as it was away', async () => {
  await nation('lveA', 0); await nation('lveB', 1); const now = Date.now(), at = [now, now + 4 * HOUR, now + 9 * HOUR], mar = async () => (await reach.doc('caForces/lveA/mar/mA').get()).data(), c = CAPS[0];
  await F.forcesRef(reach, 'lveA').update({ div: { D1: { b: 'b1', n: 1, at: 0, s: [], mr: 'mA' } } });
  await reach.doc('caForces/lveA/mar/mA').set({ v: 1, t: now, reg: REG, st: 'go', k: 'mv', h: [c, c + 1, c + 2], g: 'ooo', to: c + 2, fo: '', at, dep: at[0], end: at[2], div: 'D1', b: 'b1', due: 'duelvemA' });
  await reach.doc(R.CA_DUE + '/duelvemA').set({ reg: REG, k: 'arrive', at: at[2], dep: at[0], t: now, u: 'lveA', x: 'mA' });
  const go = async t => { for (;;) { const x = await R.resolveRegion(reach, REG, { now: t, by: 'test' }); for (const e of x.ev) assert.equal(e.ok, true, JSON.stringify(e)); if (!x.more) return; } };
  try {
    await op('lveA', { a: 'ask', n: 4 }, now); const t0 = now + 5 * HOUR, P = Pc.pauseNew(Pz.pauseId(), 12, t0, 'admin'); await reach.runTransaction(async tx => { Pz.pausePut(tx, reach, { reg: REG, parts: {}, p: P, now: t0 }); });
    await go(t0 + 1000); assert.deepEqual([(await mar()).st, (await mar()).end], ['go', at[2] + 12 * HOUR], 'it stands still');
    await go(now + Q); assert.equal((await army('lveA')).lv.on, true, 'a pause does not hold a leave up'); assert.equal((await pub('lveA')).lv, now + Q + DAY);
    const m = await mar(); assert.deepEqual([m.st, m.bk, m.hm, m.cb], ['back', P.x, P.x + 5 * HOUR, 'leave']); assert.deepEqual((await reach.collection(R.CA_DUE).where('x', '==', 'mA').get()).docs.map(s => [s.get('k'), s.get('at')]), [['arrive', m.hm]], 'one arrival, its old one gone');
    await go(P.x + HOUR); assert.equal((await mar()).st, 'back', 'on its way home'); assert.equal((await army('lveA')).lv.on, true);
    await go(m.hm + 1000); assert.notEqual((await mar() || {}).st, 'back'); const A = await army('lveA'); assert.equal(A.div.D1.mr || '', ''); assert.equal(A.lv.on, true, 'home, and on leave until its own end');
    await go(now + Q + DAY); assert.equal((await army('lveA')).lv.on, undefined); assert.equal((await pub('lveA')).lv, undefined);
  } finally { await reach.recursiveDelete(reach.doc('caRes/' + REG)); await reach.doc('caForces/lveA/mar/mA').delete(); }
});
test('through the civic callable: a real region is refused while ca1 is off; a test account asks in the Reach alone', async () => {
  await assert.rejects(call(null, { op: 'caLeave', a: 'ask', n: 1 }), e => e.status === 'UNAUTHENTICATED'); const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Real', j: JSON.stringify({ name: 'Real', reg: 'meridian' }) });
  try { for (const d of [{ a: 'ask', n: 3 }, { a: 'end' }]) await assert.rejects(call(u, { op: 'caLeave', ...d }), e => e.code === 'ca_off'); assert.equal(await army(u.uid, db), undefined); } finally { await wipe(db, u.uid); }
  const holder = await user(), t = await user({ frt: holder.uid });
  try {
    await nation(t.uid, 1); await assert.rejects(call(t, { op: 'caLeave', a: 'nonsense' }), e => e.code === 'ca_lv_bad'); await assert.rejects(call(t, { op: 'caLeave', a: 'ask', n: 40 }), e => e.code === 'ca_lv_days'); const r = await call(t, { op: 'caLeave', a: 'ask', n: 14 }); assert.equal(r.away.b - r.away.a, 14 * Q);
    await assert.rejects(call(t, { op: 'caLeave', a: 'ask', n: 1 }), e => e.code === 'ca_lv_asked'); assert.equal((await call(t, { op: 'caLeave', a: 'end' })).ok, true); assert.equal((await army(t.uid)).lv.no.w, 'off'); assert.equal(await army(t.uid, db), undefined, 'nothing in the real world');
  } finally { await wipe(reach, t.uid); }
});

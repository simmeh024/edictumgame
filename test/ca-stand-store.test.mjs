// "Keep your army, or stand it down?" on the emulators (functions/ca-stand.js, docs/ca-stand.md; #809):
//   - a mustered nation looks, keeps its army, and everything but the mark and the ledger is as it was;
//   - another stands it down: units, divisions, refund and ledger in one transaction; its base, its public summary's base and its
//     morale stay, its title is worked out again, on the region's base map too (#1200), which is what the summaries say after every answer;
//   - answers at the same moment: twice "stand down" pays once; "keep" and "stand down" together, one of them alone counts;
//   - the city's military buildings that moved into the base (#808) stay there, marked in the army record and the public summary,
//     whichever answer comes, and move all the same when the army was stood down first;
//   - the ledger's chain is whole after each of them;
//   - through the civic callable: a real region's nation is refused while ca1 is off (ca_off), and nothing is written there; a test
//     account answers in the Forbidden Reach's own database alone; signed out, refused.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const M = await import('../functions/ca-muster-day.js');
const S = await import('../functions/ca-stand.js');
const V = await import('../functions/ca-bld-move.js');
const B = await import('../functions/ca-bases.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const R = await import('../functions/ca-base-map.js');
const { STAND_IN } = await import('../tools/ca-balance.mjs');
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
async function call(u, data) {
  const r = await fetch(FN + 'civic', { method: 'POST', headers: { 'content-type': 'application/json', ...(u ? { authorization: 'Bearer ' + u.token } : {}) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const code = e => (e && e.details && e.details.code) || (e && e.code);
const REG = 'forbidden', land = B.regionLand(REG), COLS = B.regionGrid(REG).cols, CAP = [...land.keys()].filter(c => land[c]);
const P45 = { iron: 165, oil: 30, goods: 53 }, UIDS = ['cstA', 'cstB', 'cstC'];
const armyOf = async (d, uid) => (await F.forcesRef(d, uid).get()).data();
const basesOf = async (d, uid) => (await d.collection(`caForces/${uid}/${B.BASE_KIND_COL}`).get()).docs.map(s => ({ id: s.id, ...s.data() }));
const sealed = async uid => { const r = await L.ledgerEntries(reach, uid), e = r.entries; assert.equal(L.ledgerVerify(r.head, e).ok, true, uid + '’s ledger is whole'); return e.filter(x => x.o === S.STAND_O); };
async function wipe(d, u) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); await d.doc(F.CA_PUBLIC + '/' + u).delete(); }
async function clean() { for (const u of UIDS) { await wipe(reach, u); await wipe(db, u); } await R.mapRef(reach, REG).delete(); await db.doc(G.CA_DOC).delete(); G.caForget(); C.caCfgForget(); }
/* a nation of 4.5 brigades on the map of the Reach, mustered: 45 units */
async function mustered(uid, cap = CAP[Math.floor(CAP.length / 2)], b = []) {
  const j = { name: 'Nation ' + uid, reg: REG, loc: { r: Math.floor(cap / COLS), c: cap % COLS }, cities: [{ c: cap, nm: 'Cap', b }], founded: 100 };
  await reach.doc('nations/' + uid).set({ reg: REG, name: j.name, army: 4.5, j: JSON.stringify(j) });
  const cfg = await C.caCfgLoad(), row = (await M.musterRegionPlan(reach, REG, cfg.vals)).find(r => r.uid === uid);
  await M.musterNation(reach, uid, { reg: REG, row, vals: cfg.vals, cv: cfg.v }); return armyOf(reach, uid);
}
/* the region's base map holds what the summaries say, and this nation in it (functions/ca-base-map.js) */
const mapped = async (uid, say) => {
  const q = await reach.collection(F.CA_PUBLIC).where('reg', '==', REG).get(), m = (await R.mapRef(reach, REG).get()).get('n');
  assert.deepEqual(m, Object.fromEntries(q.docs.map(s => [s.id, R.mapFace(s.data())])), say); assert.equal(m[uid].bases.length, 1, say); return m[uid];
};
/* as if it were a power, in both: what standing down must bring down in both */
const titled = async uid => { await reach.doc(F.CA_PUBLIC + '/' + uid).update({ title: 'regional' }); await R.mapRef(reach, REG).update({ ['n.' + uid + '.title']: 'regional' }); };
const op = (uid, d, now) => S.caStandOp(reach, { uid, token: {} }, { op: 'caStand', ...d }, now);
before(clean); beforeEach(clean); after(clean);

test('kept: everything but the mark and the ledger is as it was', async () => {
  const A = await mustered('cstA'), bas = await basesOf(reach, 'cstA'), now = Date.now(), q = await op('cstA', { a: 'see' }, now);
  assert.deepEqual([q.ok, q.n, q.mix, q.p, q.s, q.d, q.rv, q.why], [true, 45, { boltRifle: 30, landship: 15 }, P45, 1, 2, A.rv, undefined]); assert.equal(q.x, now + 7 * 864e5 / 4, 'a week on the Reach’s clock');
  assert.deepEqual(await op('cstA', { a: 'see' }), q, 'the same week when looked at again'); assert.equal((await op('cstA', { a: 'keep' })).n, 45);
  const Z = await armyOf(reach, 'cstA'), rest = ({ mu: _m, t: _t, ...x }) => x; assert.deepEqual(rest(Z), rest(A)); assert.equal(Z.mu.a.k, 'keep'); assert.deepEqual(await basesOf(reach, 'cstA'), bas); await mapped('cstA', 'kept');
  assert.deepEqual((await sealed('cstA')).map(e => [e.k, e.x, e.v]), [['stand', 'keep', 45]]); await assert.rejects(op('cstA', { a: 'down', rv: Z.rv }), e => code(e) === 'ca_sd_done');
});

test('stood down: the units, the divisions and the price in one go; the base and its public summary stay', async () => {
  /* the strength numbers have no defaults, and without them a title is left as it is: stand-ins, as an admin would set them */
  await C.caCfgLoad(); const conf = db.doc(C.CFG_SRV); await conf.update({ over: STAND_IN }); C.caCfgForget();
  try { await standsDown(); } finally { await conf.update({ over: {} }); C.caCfgForget(); }
});
async function standsDown() {
  const A = await mustered('cstB'), bas = await basesOf(reach, 'cstB'), pub = (await reach.doc(F.CA_PUBLIC + '/cstB').get()).data(); await titled('cstB'); assert.equal((await mapped('cstB', 'before')).title, 'regional'); await op('cstB', { a: 'see' });
  await assert.rejects(op('cstB', { a: 'down', rv: A.rv + 1 }), e => code(e) === 'ca_sd_stale'); const r = await op('cstB', { a: 'down', rv: A.rv }), Z = await armyOf(reach, 'cstB');
  assert.deepEqual([r.n, r.p, r.rv, Z.rv, Z.div, Z.rs], [45, P45, A.rv + 1, A.rv + 1, {}, {}]); assert.deepEqual(Z.rfo.map(x => x.r), [P45]); assert.deepEqual(await basesOf(reach, 'cstB'), bas); assert.deepEqual((await reach.doc(F.CA_PUBLIC + '/cstB').get()).data().bases, pub.bases);
  const e = await sealed('cstB'); assert.deepEqual(e.map(x => x.k), ['stand', 'disband', 'disband', 'refund', 'refund', 'refund', 'div', 'div']); assert.deepEqual(L.ledgerCounts((await reach.doc('caLedger/cstB').get()).data()), {}); assert.equal((await reach.doc(F.CA_PUBLIC + '/cstB').get()).get('title'), 'militia', 'and it is no power any more');
  const face = await mapped('cstB', 'stood down'); assert.deepEqual([face.title, face.bases], ['militia', pub.bases], 'nor on the region’s base map, where its base stays');
}

test('the city’s military buildings stay in the base they moved into (#808), whichever answer comes; an army stood down first does not stop them', async () => {
  await C.caCfgLoad(); const conf = db.doc(C.CFG_SRV); await conf.update({ over: STAND_IN }); C.caCfgForget();
  try { await withBuildings(); } finally { await conf.update({ over: {} }); C.caCfgForget(); }
});
async function withBuildings() {
  const old = (k, x = {}) => ({ k, s: 1e12, d: 1e12 + 1, ...x }), BLD = [old('barracks', { ug: 2 }), old('armoury'), old('staffhq'), old('farm')], WANT = { barracks: 3, depot: 1, staff: 1 };
  const move = async uid => { const c = await C.caCfgLoad(); return V.moveNation(reach, uid, { reg: REG, vals: c.vals, cv: c.v }); }, pub = async uid => (await reach.doc(F.CA_PUBLIC + '/' + uid).get()).data(), lv = b => Object.fromEntries(Object.entries(b.bb || {}).map(([k, x]) => [k, x.lv]));
  const whole = async uid => { const r = await L.ledgerEntries(reach, uid); assert.equal(L.ledgerVerify(r.head, r.entries).ok, true, uid); return r.entries.filter(e => e.o === 'bldMove').length; };
  for (const [uid, a, title] of [['cstA', 'keep', 'regional'], ['cstB', 'down', 'militia']]) {
    await mustered(uid, undefined, BLD); assert.equal((await move(uid)).n, 3); await titled(uid);
    const A = await armyOf(reach, uid), bas = await basesOf(reach, uid), P = await pub(uid); assert.deepEqual(lv(bas[0]), WANT); assert.ok(A.mb && P.mb === A.mb.t); const q = await op(uid, { a: 'see' }); assert.equal(q.n, 45, 'only units are asked about'); await op(uid, { a, rv: q.rv });
    const Z = await armyOf(reach, uid), Q = await pub(uid); assert.deepEqual([Z.mu.a.k, Z.mb], [a, A.mb]); assert.deepEqual(await basesOf(reach, uid), bas, 'the base and its buildings as they were'); assert.deepEqual([Q.title, Q.mb, Q.bases], [title, P.mb, P.bases], 'the summary keeps the mark, written again or not'); assert.deepEqual(await mapped(uid, a), R.mapFace(Q), 'and so does the region’s base map');
    assert.deepEqual(await move(uid), { uid, already: true }); await whole(uid); await wipe(reach, uid);
  }
  const A = await mustered('cstC', undefined, BLD), r = await op('cstC', { a: 'down', rv: A.rv }), B1 = await armyOf(reach, 'cstC'); assert.equal((await move('cstC')).n, 3); const Z = await armyOf(reach, 'cstC');
  assert.deepEqual([Z.mu, Z.rfo, Z.rv, Z.div, Z.rs], [B1.mu, r.rfo, B1.rv, {}, {}], 'the answer and the refund wait on as they were'); assert.deepEqual(lv((await basesOf(reach, 'cstC'))[0]), WANT); assert.equal((await pub('cstC')).mb, Z.mb.t); assert.equal((await mapped('cstC', 'stood down, then moved')).mb, Z.mb.t);
  const again = await op('cstC', { a: 'down', rv: A.rv }); assert.deepEqual([again.dup, again.p], [true, P45]); assert.ok(await whole('cstC') > 0);
}

test('at the same moment: two that stand it down pay once; of two different answers one counts', async () => {
  const A = await mustered('cstC'); await op('cstC', { a: 'see' }); const two = await Promise.all([1, 2, 3].map(() => op('cstC', { a: 'down', rv: A.rv })));
  assert.deepEqual(two.map(r => !!r.dup).sort(), [false, true, true]); assert.ok(two.every(r => r.n === 45 && r.rfo.length === 1)); const Z = await armyOf(reach, 'cstC'); assert.equal(Z.rfo.length, 1); assert.equal((await sealed('cstC')).filter(e => e.k === 'stand').length, 1);
  await clean(); const B2 = await mustered('cstA'), r = await Promise.allSettled([op('cstA', { a: 'keep' }), op('cstA', { a: 'down', rv: B2.rv })]), won = r.filter(x => x.status === 'fulfilled'), lost = r.find(x => x.status === 'rejected');
  assert.equal(won.length, 1); assert.equal(code(lost.reason), 'ca_sd_done'); const Y = await armyOf(reach, 'cstA'), kept = Y.mu.a.k === 'keep'; assert.equal(Object.keys(Y.div).length, kept ? 2 : 0); assert.equal((Y.rfo || []).length, kept ? 0 : 1); assert.equal((await sealed('cstA')).filter(e => e.k === 'stand').length, 1);
});

test('through the civic callable: a real region is refused while ca1 is off; a test account answers in the Reach alone', async () => {
  await assert.rejects(call(null, { op: 'caStand', a: 'see' }), e => e.status === 'UNAUTHENTICATED'); const u = await user(), mark = { v: 1, t: 5, reg: 'meridian', rv: 1, div: {}, rs: {}, mu: { t: 5, b: 45, u: 45, cv: 1 } };
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Real', j: JSON.stringify({ name: 'Real', reg: 'meridian' }) }); await F.forcesRef(db, u.uid).set(mark);
  try { for (const d of [{ a: 'see' }, { a: 'keep' }, { a: 'down', rv: 1 }]) await assert.rejects(call(u, { op: 'caStand', ...d }), e => e.code === 'ca_off'); assert.deepEqual(await armyOf(db, u.uid), mark); assert.equal((await db.doc('caLedger/' + u.uid).get()).exists, false); }
  finally { await wipe(db, u.uid); }
  const holder = await user(), t = await user({ frt: holder.uid });
  try {
    const A = await mustered(t.uid), q = await call(t, { op: 'caStand', a: 'see' }); assert.deepEqual([q.n, q.p], [45, P45]); await assert.rejects(call(t, { op: 'caStand', a: 'nonsense' }), e => e.code === 'ca_sd_bad');
    const r = await call(t, { op: 'caStand', a: 'down', rv: A.rv }); assert.deepEqual([r.ok, r.n, r.p, r.army], [true, 45, P45, { div: {}, rs: {} }]); assert.equal((await armyOf(reach, t.uid)).mu.a.k, 'down');
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally { await wipe(reach, t.uid); }
});

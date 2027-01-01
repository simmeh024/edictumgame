// Muster Day on the emulators (functions/ca-muster-day.js, docs/ca-muster.md; #807):
//   - a nation mustered: its units sealed in the ledger as built (origin muster), its free base (a Fort, level 1, mu,
//     movable for a week of the region's time) in its record and its public summary, two divisions there, the Guard
//     first, at grade V and full; the region's base lock moved on;
//   - mustered twice: the second time changes nothing at all;
//   - a nation that holds a base already gets no free one: its divisions stand at its base;
//   - the dry run writes nothing; the portal musters the Reach alone, only with the dry run's digest, and says so in
//     the audit log; the real regions are refused without the go-live step (ca_off);
//   - the free move: once, inside its week, to a hex that keeps the gap; not another base, not twice, not late; through
//     the civic callable, a test account moves its base in the Forbidden Reach's own database alone.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const M = await import('../functions/ca-muster-day.js');
const B = await import('../functions/ca-bases.js');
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
const code = e => (e && e.details && e.details.code) || (e && e.code);
const UIDS = ['cmsA', 'cmsB', 'cmsC'];
const REG = 'forbidden', grid = B.regionGrid(REG), land = B.regionLand(REG), COLS = grid.cols, N = grid.cols * grid.rows;
/* land hexes far apart, for capitals and moves: each at least 12 hexes from those before it */
const HEX = (() => { const out = []; for (let c = 0; c < N && out.length < 8; c += 7) if (land[c] && out.every(o => B.hexDistIn(o, c, COLS) >= 12)) out.push(c); return out; })();
const loc = c => ({ r: Math.floor(c / COLS), c: c % COLS });
async function nation(d, uid, cap, rec = {}, army = 4.5) {
  const j = { name: 'Nation ' + uid, reg: REG, loc: loc(cap), cities: [{ c: cap, nm: 'Cap ' + uid }], founded: 100 + UIDS.indexOf(uid), ...rec };
  await d.doc('nations/' + uid).set({ reg: REG, name: j.name, army, j: JSON.stringify(j) });
}
const armyOf = async (d, uid) => { const s = await F.forcesRef(d, uid).get(); return s.exists ? s.data() : null; };
const basesOf = async (d, uid) => (await d.collection(`caForces/${uid}/${B.BASE_KIND_COL}`).get()).docs.map(s => ({ id: s.id, ...s.data() }));
const entries = async (d, uid) => (await L.ledgerEntries(d, uid)).entries;
/* every document a muster may write for these nations, with its update time */
async function state(d, uids = UIDS) {
  const out = new Map(), put = s => { if (s.exists) out.set(s.ref.path, s.updateTime.valueOf()); };
  for (const u of uids) {
    for (const p of ['caForces/' + u, 'caLedger/' + u, F.CA_PUBLIC + '/' + u, 'nations/' + u]) put(await d.doc(p).get());
    for (const s of (await d.collection(`caForces/${u}/${B.BASE_KIND_COL}`).get()).docs) put(s);
    for (const s of (await d.collection(`caLedger/${u}/p`).get()).docs) put(s);
  }
  put(await d.doc('caBaseMap/' + REG).get());
  return out;
}
const changed = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)).sort();
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); await d.doc(F.CA_PUBLIC + '/' + u).delete(); }
    await d.doc('caBaseMap/' + REG).delete();
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget(); C.caCfgForget();
}
const mine = r => (r.rows || []).filter(x => UIDS.includes(x.uid));
before(async () => { assert.ok(HEX.length >= 6, 'the Reach has land far apart'); await clean(); });
beforeEach(clean);
after(clean);

test('a nation mustered: units, a free base, two divisions at it; twice changes nothing', async () => {
  await nation(reach, 'cmsA', HEX[0]);
  const cfg = await C.caCfgLoad(), now = Date.now();
  const [row] = (await M.musterRegionPlan(reach, REG, cfg.vals, now)).filter(r => r.uid === 'cmsA');
  assert.equal(row.b, 45); assert.equal(row.base.how, 'own'); assert.equal(B.hexDistIn(row.base.c, HEX[0], COLS), 1);
  const r = await M.musterNation(reach, 'cmsA', { reg: REG, row, vals: cfg.vals, cv: cfg.v, now });
  assert.deepEqual([r.b, r.units, r.divs, r.c, r.how], [45, 45, 2, row.base.c, 'own']);
  const [b] = await basesOf(reach, 'cmsA');
  assert.deepEqual([b.id, b.c, b.k, b.lv, b.mu, b.reg, b.mvd], [r.base, row.base.c, 'fort', 1, true, REG, undefined]);
  assert.equal(b.mvu, now + Math.round(7 * 864e5 / 4), 'a week of the Reach’s own time (four times as fast)');
  assert.equal(b.nm, B.baseName('fort', M.musterWord('cmsA')));
  const A = await armyOf(reach, 'cmsA'), ids = Object.keys(A.div);
  assert.equal(ids.length, 2);
  const [g, s] = ids.map(id => A.div[id]).sort((x, y) => x.n - y.n);
  assert.deepEqual([g.g, s.g, g.b, s.b, g.rd.gr, s.rd.gr, g.rd.t], [true, undefined, b.id, b.id, 5, 5, now]);
  assert.deepEqual(A.mu, { t: now, b: 45, u: 45, cv: cfg.v, base: b.id });
  const E = await entries(reach, 'cmsA');
  assert.ok(E.every(e => e.o === M.MUSTER_O));
  assert.deepEqual(E.filter(e => e.k === 'build').map(e => [e.m, e.c]), [['boltRifle', 30], ['landship', 15]]);
  assert.deepEqual(E.filter(e => e.k !== 'build').map(e => e.k), ['base', 'div', 'ready', 'div', 'ready']);
  const pub = (await reach.doc(F.CA_PUBLIC + '/cmsA').get()).data();
  assert.deepEqual(pub.bases.map(x => [x.id, x.hex]), [[b.id, b.c]]);
  assert.deepEqual((await reach.doc('caBaseMap/' + REG).get()).get('n').cmsA.bases, pub.bases, 'and on the region’s base map (#1200)');
  assert.equal((await db.doc('caForces/cmsA').get()).exists, false, 'nothing in the real world');
  /* twice: nothing changes */
  const before = await state(reach);
  assert.deepEqual(await M.musterNation(reach, 'cmsA', { reg: REG, row, vals: cfg.vals, cv: cfg.v, now: now + 5 }), { uid: 'cmsA', already: true });
  const run = await M.musterRun(reach, { where: 'reach', now: now + 9 });
  assert.ok(run.already >= 1 && !run.failed.some(f => f.uid === 'cmsA'));
  assert.deepEqual(changed(before, await state(reach)), []);
});

test('a nation with a base already gets no free one; its divisions stand at its base', async () => {
  await nation(reach, 'cmsB', HEX[1]);
  await reach.doc(`caForces/cmsB/${B.BASE_KIND_COL}/B0`).set({ c: HEX[1] + 1, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 2, at: 10, reg: REG, v: 1, t: 10 });
  const r = await M.musterRun(reach, { where: 'reach' });
  assert.deepEqual(r.failed.filter(f => UIDS.includes(f.uid)), []);
  const A = await armyOf(reach, 'cmsB');
  assert.deepEqual(Object.values(A.div).map(d => d.b), ['B0', 'B0']);
  assert.deepEqual((await basesOf(reach, 'cmsB')).map(b => b.id), ['B0']);
  assert.ok(!(await entries(reach, 'cmsB')).some(e => e.k === 'base'));
});

test('the portal: the dry run writes nothing; the Reach mustered only with its digest, and audited; the real regions refused', async () => {
  await nation(reach, 'cmsA', HEX[2]); await nation(reach, 'cmsB', HEX[3], {}, 0.3);
  await C.caCfgLoad();
  const s0 = await state(reach), w0 = await state(db);
  const D = await M.musterAdmin('admin1', { op: 'caMusterDry', where: 'reach' });
  assert.deepEqual([D.where, Object.keys(D.regions), D.missing], ['reach', [REG], []]);
  assert.deepEqual(mine(D).map(r => [r.uid, r.b, r.units, r.base.how]), [['cmsA', 45, 45, 'own'], ['cmsB', 3, 3, 'own']]);
  assert.match(D.digest, /^[0-9a-f]{16}$/);
  assert.deepEqual(changed(s0, await state(reach)), [], 'the dry run writes nothing');
  const W = await M.musterAdmin('admin1', { op: 'caMusterDry', where: 'world' });
  assert.equal(W.where, 'world'); assert.ok(!(REG in W.regions) && Object.keys(W.regions).length >= 27);
  await assert.rejects(M.musterAdmin('admin1', { op: 'caMuster', digest: 'nope' }), e => code(e) === 'ca_changed');
  await assert.rejects(M.musterRun(db, { where: 'world' }), e => code(e) === 'ca_off');
  assert.deepEqual(changed(s0, await state(reach)), []); assert.deepEqual(changed(w0, await state(db)), [], 'nor does a refusal');
  const r = await M.musterAdmin('admin1', { op: 'caMuster', digest: D.digest });
  assert.ok(r.n >= 2);
  for (const u of ['cmsA', 'cmsB']) assert.ok((await armyOf(reach, u)).mu, u + ' mustered');
  const audit = await db.collection('adminAudit').where('action', '==', 'ca_muster_reach').get();
  assert.ok(audit.docs.some(s => s.get('actor') === 'admin1' && s.get('target') === REG));
  assert.deepEqual(changed(w0, await state(db)), [], 'the real world’s forces are as they were');
  /* the step in the go-live plan dry-runs the world, and writes nothing */
  const plan = await M.MUSTER_STEP.dry({ db, now: Date.now() });
  assert.equal(typeof plan.ok, 'boolean'); assert.ok(plan.lines.length <= 20);
});

test('the free move: once, inside its week, keeping the gap; refused otherwise, and nothing written', async () => {
  await nation(reach, 'cmsA', HEX[4]); await nation(reach, 'cmsC', HEX[5]);
  await M.musterRun(reach, { where: 'reach' });
  const [b] = await basesOf(reach, 'cmsA'), [o] = await basesOf(reach, 'cmsC');
  const to = [...Array(N).keys()].find(c => land[c] && B.hexDistIn(c, HEX[4], COLS) === 3 && B.hexDistIn(c, b.c, COLS) >= 3 && B.hexDistIn(c, o.c, COLS) >= 3);
  assert.ok(Number.isInteger(to));
  const s0 = await state(reach), why = c => e => code(e) === c;
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: b.c }), why('ca_mv_same'));
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: o.id, c: to }), why('ca_mv_none'), 'another nation’s base');
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: o.c }), why('ca_base_taken'));
  const sea = [...Array(N).keys()].find(c => !land[c] && B.hexDistIn(c, b.c, COLS) > 3 && B.hexDistIn(c, o.c, COLS) > 3);
  if (sea >= 0) await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: sea }), why('ca_base_sea'));
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: to }, b.mvu + 1), why('ca_mv_late'));
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: N + 5 }), why('ca_base_map'));
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: 'b 1', c: to }), why('ca_mv_bad'));
  assert.deepEqual(changed(s0, await state(reach)), [], 'refusals write nothing');
  const now = Date.now(), r = await M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: to }, now);
  assert.deepEqual([r.ok, r.base.c, r.base.mvd, r.base.mvf], [true, to, now, b.c]);
  const [b2] = await basesOf(reach, 'cmsA');
  assert.deepEqual([b2.c, b2.mvd, b2.mvf, b2.mu, b2.lv, b2.nm], [to, now, b.c, true, 1, b.nm]);
  assert.deepEqual((await reach.doc(F.CA_PUBLIC + '/cmsA').get()).data().bases.map(x => x.hex), [to]);
  const A = await armyOf(reach, 'cmsA');
  assert.ok(Object.values(A.div).every(d => d.b === b.id), 'the divisions go with it');
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsA' }, { id: b.id, c: b.c }), why('ca_mv_done'), 'once');
  /* a base founded by hand moves not at all */
  await reach.doc(`caForces/cmsC/${B.BASE_KIND_COL}/B9`).set({ c: HEX[5] + 2, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv: 1, at: 10, reg: REG, v: 1, t: 10 });
  await assert.rejects(M.caBaseMoveOp(reach, { uid: 'cmsC' }, { id: 'B9', c: to + 1 }), why('ca_mv_not'));
});

test('through the civic callable: a real region’s nation is refused while ca1 is off; a test account moves its base in the Reach alone', async () => {
  const u = await user();
  await db.doc('nations/' + u.uid).set({ reg: 'meridian', name: 'Real', j: JSON.stringify({ name: 'Real', reg: 'meridian' }) });
  try { await assert.rejects(call(u, 'civic', { op: 'caBaseMove', id: 'B1', c: 4 }), e => e.code === 'ca_off'); }
  finally { await db.doc('nations/' + u.uid).delete(); }
  const holder = await user(), t = await user({ frt: holder.uid });
  try {
    await nation(reach, t.uid, HEX[0]);
    await reach.doc('nations/' + t.uid).update({ reg: REG });
    const cfg = await C.caCfgLoad(), [row] = (await M.musterRegionPlan(reach, REG, cfg.vals)).filter(r => r.uid === t.uid);
    await M.musterNation(reach, t.uid, { reg: REG, row, vals: cfg.vals, cv: cfg.v });
    const [b] = await basesOf(reach, t.uid);
    const to = [...Array(N).keys()].find(c => land[c] && B.hexDistIn(c, b.c, COLS) === 4);
    const r = await call(t, 'civic', { op: 'caBaseMove', id: b.id, c: to });
    assert.equal(r.ok, true); assert.equal(r.base.c, to);
    assert.equal((await basesOf(reach, t.uid))[0].c, to);
    for (const p of ['caForces/' + t.uid, 'caLedger/' + t.uid]) assert.equal((await db.doc(p).get()).exists, false, p + ' is not in the real world');
  } finally {
    await F.forcesForget(reach, t.uid); await L.ledgerForget(reach, t.uid); await reach.doc('nations/' + t.uid).delete(); await reach.doc(F.CA_PUBLIC + '/' + t.uid).delete();
  }
});

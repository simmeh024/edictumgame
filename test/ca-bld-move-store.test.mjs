// The military buildings move to the first base, on the emulators (functions/ca-bld-move.js, docs/ca-bld-move.md; #808):
//   - a mustered nation's buildings in its first base at their levels, upgrades kept, the base raised to what they need, each
//     level sealed in the ledger, the army record marked and the nation's public summary told; the saved nation not touched;
//   - twice changes nothing; a nation not mustered, or with no base, is left alone; the first base founded moves them then;
//   - the turn-back (#778): the world is moved with ca1's go-live, the switch is turned off and on again, and the saved nation is
//     byte for byte what it was; going live again raises what was upgraded meanwhile, and lowers nothing;
//   - the Forbidden Reach: the portal's muster moves them, those of a nation mustered before too; a building lost there since is
//     not given back;
//   - the real regions are refused without the go-live step, and its dry run writes nothing.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const V = await import('../functions/ca-bld-move.js');
const M = await import('../functions/ca-muster-day.js');
const B = await import('../functions/ca-bases.js');
const F = await import('../functions/ca-forces.js');
const L = await import('../functions/ca-ledger.js');
const G = await import('../functions/ca-gate.js');
const C = await import('../functions/ca-config.js');
const R = await import('../functions/ca-base-map.js');
const db = DB.defaultDb(), reach = DB.frDb();

const code = e => (e && e.details && e.details.code) || (e && e.code);
const UIDS = ['cbmA', 'cbmB', 'cbmC'], FR = 'forbidden', REAL = 'meridian', DAY = 864e5;
const geo = reg => {
  const g = B.regionGrid(reg), land = B.regionLand(reg), N = g.cols * g.rows, out = [];
  for (let c = 0; c < N && out.length < 4; c += 7) if (land[c] && out.every(o => B.hexDistIn(o, c, g.cols) >= 12)) out.push(c);
  return { cols: g.cols, land, N, hex: out };
};
const GEO = { [FR]: geo(FR), [REAL]: geo(REAL) };
const old = (k, x = {}) => ({ k, s: 1e12, d: 1e12 + 1, ...x });
/* a capital with a Barracks (two upgrades), an Arsenal, High Command, a Dockyard and a farm; a second city with better Barracks */
const BLD = [[old('barracks', { ug: 2 }), old('armoury'), old('staffhq', { tr: 2, ln: 'blitz' }), old('dockyard', { ug: 5 }), old('farm')], [old('barracks', { ug: 3 }), old('milhosp', { ug: 1 })]];
const WANT = { barracks: 4, depot: 1, hospital: 2, staff: 4 };
async function nation(d, uid, reg, i, blds = BLD) {
  const g = GEO[reg], cap = g.hex[i], j = { name: 'Nation ' + uid, reg, loc: { r: Math.floor(cap / g.cols), c: cap % g.cols }, founded: 100 + i, cities: blds.map((b, k) => ({ id: uid + k, c: cap + k * 2, nm: 'City ' + k, b })) };
  await d.doc('nations/' + uid).set({ reg, name: j.name, army: 4.5, j: JSON.stringify(j) });
}
const get = async (d, p) => { const s = await d.doc(p).get(); return s.exists ? s.data() : null; };
const basesOf = async (d, uid) => (await d.collection(`caForces/${uid}/${B.BASE_KIND_COL}`).orderBy('at').get()).docs.map(s => ({ id: s.id, ...s.data() }));
const lvOf = b => Object.fromEntries(Object.entries(b.bb || {}).map(([k, x]) => [k, x.lv]));
const sealed = async (d, uid) => (await L.ledgerEntries(d, uid)).entries.filter(e => e.o === 'bldMove').map(e => [e.k, e.x, e.v]);
async function state(d) {
  const out = new Map(), put = s => { if (s.exists) out.set(s.ref.path, s.updateTime.valueOf()); };
  for (const u of UIDS) {
    for (const p of ['caForces/' + u, 'caLedger/' + u, F.CA_PUBLIC + '/' + u, 'nations/' + u]) put(await d.doc(p).get());
    for (const col of [`caForces/${u}/${B.BASE_KIND_COL}`, `caLedger/${u}/p`]) for (const s of (await d.collection(col).get()).docs) put(s);
  }
  return out;
}
const changed = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)).sort();
async function clean() {
  for (const d of [db, reach]) {
    for (const u of UIDS) { await F.forcesForget(d, u); await L.ledgerForget(d, u); await d.doc('nations/' + u).delete(); await d.doc(F.CA_PUBLIC + '/' + u).delete(); }
    for (const r of [FR, REAL]) await R.mapRef(d, r).delete();
  }
  await db.doc(G.CA_DOC).delete(); G.caForget(); C.caCfgForget();
}
/* one nation mustered, as the muster does it */
async function muster(d, uid, reg) {
  const cfg = await C.caCfgLoad(), row = (await M.musterRegionPlan(d, reg, cfg.vals)).find(r => r.uid === uid);
  return M.musterNation(d, uid, { reg, row, vals: cfg.vals, cv: cfg.v });
}
const move = async (d, uid, reg, o = {}) => { const cfg = await C.caCfgLoad(); return V.moveNation(d, uid, { reg, vals: cfg.vals, cv: cfg.v, ...o }); };
before(clean); beforeEach(clean); after(clean);

test('mustered, then moved: the buildings in the base at their levels, sealed and told; the saved nation untouched; twice changes nothing', async () => {
  await nation(reach, 'cbmA', FR, 0);
  assert.deepEqual(await move(reach, 'cbmA', FR), { uid: 'cbmA', not: true }, 'not before its muster');
  const mu = await muster(reach, 'cbmA', FR), n0 = (await reach.doc('nations/cbmA').get()).updateTime.valueOf(), a0 = await get(reach, 'caForces/cbmA'), now = Date.now();
  assert.deepEqual(await move(reach, 'cbmA', FR, { now }), { uid: 'cbmA', n: 4, lv: 4 });
  const [b] = await basesOf(reach, 'cbmA');
  assert.deepEqual([b.id, b.lv, lvOf(b)], [mu.base, 4, WANT]); assert.ok(Object.values(b.bb).every(x => x.mu === true)); assert.ok(b.mu === true && b.mvu > now, 'still Muster Day’s base, movable for its week');
  const A = await get(reach, 'caForces/cbmA');
  assert.deepEqual([A.mb.t, A.mb.g, A.mb.b, A.mb.l], [now, FR, b.id, WANT]); assert.deepEqual([A.mu, Object.keys(A.div)], [a0.mu, Object.keys(a0.div)], 'the rest of the army record as it was');
  const P = await get(reach, F.CA_PUBLIC + '/cbmA'); assert.equal(P.mb, now); assert.deepEqual(P.bases.map(x => [x.id, x.lv]), [[b.id, 4]]);
  assert.deepEqual((await sealed(reach, 'cbmA')).sort(), [['base', b.id, 4], ['bld', b.id + '_barracks', 4], ['bld', b.id + '_depot', 1], ['bld', b.id + '_hospital', 2], ['bld', b.id + '_staff', 4]].sort());
  assert.equal((await reach.doc('nations/cbmA').get()).updateTime.valueOf(), n0, 'the saved nation is never written');
  const s0 = await state(reach);
  assert.deepEqual(await move(reach, 'cbmA', FR), { uid: 'cbmA', already: true }); assert.deepEqual(await move(reach, 'cbmA', FR, { again: true }), { uid: 'cbmA', already: true });
  assert.deepEqual(changed(s0, await state(reach)), []);
  assert.deepEqual(await move(reach, 'cbmA', REAL), { uid: 'cbmA', gone: true }, 'a nation of another region');
});

test('no base yet: the buildings stay, working, until the first base is founded, which takes them in', async () => {
  await nation(reach, 'cbmB', FR, 1); await muster(reach, 'cbmB', FR);
  const [b0] = await basesOf(reach, 'cbmB'); await reach.doc(`caForces/cbmB/${B.BASE_KIND_COL}/${b0.id}`).delete();
  const s0 = await state(reach);
  assert.deepEqual(await move(reach, 'cbmB', FR), { uid: 'cbmB', loose: true }); assert.deepEqual(changed(s0, await state(reach)), []); assert.equal((await get(reach, F.CA_PUBLIC + '/cbmB')).mb, undefined);
  /* founded: the server's own rule, as functions/ca-bases.js baseFound asks it */
  const { moveFirst } = await import('../functions/ca-move-core.js'), rec = M.savedOf(await reach.doc('nations/cbmB').get());
  const m = moveFirst({ army: await get(reach, 'caForces/cbmB'), rec, own: [], id: 'N1', base: { ...b0, id: undefined, lv: 1 }, reg: FR, now: Date.now(), cv: 1 });
  assert.deepEqual([m.base.lv, lvOf(m.base)], [4, WANT]);
});

test('the turn-back: on, off and on again leaves every saved nation byte for byte; going live again raises, never lowers', async () => {
  await nation(db, 'cbmA', REAL, 0); await nation(db, 'cbmC', REAL, 1, [[old('farm')]]);
  const raw = async () => JSON.stringify([await get(db, 'nations/cbmA'), await get(db, 'nations/cbmC')]), j0 = await raw(), s0 = await state(db);
  await assert.rejects(V.moveRun(db, { where: 'world' }), e => code(e) === 'ca_off');
  const dry = await V.MOVE_STEP.dry({ db, now: Date.now() }); assert.equal(dry.ok, true); assert.ok(dry.lines.some(l => /turning ca1 back puts each building back/.test(l)), dry.lines.join(' ')); assert.deepEqual(changed(s0, await state(db)), [], 'the dry run writes nothing');
  await muster(db, 'cbmA', REAL); await muster(db, 'cbmC', REAL);
  const run = await V.MOVE_STEP.run({ db }); assert.match(run.lines[0], /moved \d+ buildings? to a base/);
  const [b] = await basesOf(db, 'cbmA'); assert.deepEqual(lvOf(b), WANT); assert.deepEqual((await basesOf(db, 'cbmC')).map(x => [x.lv, lvOf(x)]), [[1, {}]]); assert.ok((await get(db, F.CA_PUBLIC + '/cbmC')).mb > 0, 'a nation without one is marked too');
  assert.equal(await raw(), j0, 'on: no saved nation was written');
  /* off: nothing of the move is undone on the server, and nothing needs to be: the pages stop reading the mark */
  await db.doc(G.CA_DOC).set({ parts: { ca1: true }, since: { ca1: Date.now() } }); G.caForget();
  await db.doc(G.CA_DOC).set({ parts: { ca1: false }, since: { ca1: Date.now() } }); G.caForget(); assert.equal(G.caPartsOf((await db.doc(G.CA_DOC).get()).data()).ca1 === true, false);
  assert.equal(await raw(), j0, 'off: each building stands in its city again, with its upgrades'); assert.deepEqual(lvOf((await basesOf(db, 'cbmA'))[0]), WANT, 'what the base got is kept for the next time');
  /* upgraded in the city while it was off: one more on the capital's Arsenal, one less Barracks */
  const up = [[old('armoury', { ug: 2 }), old('staffhq', { tr: 2, ln: 'blitz' })], [old('milhosp', { ug: 1 })]];
  await nation(db, 'cbmA', REAL, 0, up); const t0 = (await get(db, 'caForces/cbmA')).mb.t;
  const r = await V.moveRun(db, { where: 'world', live: true }); assert.ok(r.n >= 1 && !r.failed.length, JSON.stringify(r));
  assert.deepEqual(lvOf((await basesOf(db, 'cbmA'))[0]), { ...WANT, depot: 3 }); assert.deepEqual((await sealed(db, 'cbmA')).filter(e => e[1] === b.id + '_depot').map(e => e[2]).sort(), [1, 3]); assert.equal((await get(db, 'caForces/cbmA')).mb.t, t0);
});

test('the Reach: the portal’s muster moves them, of a nation mustered before too; what it has lost since does not come back', async () => {
  await nation(reach, 'cbmA', FR, 0); await nation(reach, 'cbmB', FR, 1); await muster(reach, 'cbmA', FR);
  const D = await M.musterAdmin('admin1', { op: 'caMusterDry', where: 'reach' }), row = u => D.rows.find(x => x.uid === u);
  assert.deepEqual([row('cbmA').already, row('cbmA').bld, row('cbmB').bld], [true, WANT, WANT]); assert.ok(D.totals.bld.late >= 1 && D.totals.bld.n >= 2);
  const r = await M.musterAdmin('admin1', { op: 'caMuster', digest: D.digest }); assert.ok(r.moved >= 2, JSON.stringify(r));
  for (const u of ['cbmA', 'cbmB']) assert.deepEqual(lvOf((await basesOf(reach, u))[0]), WANT, u);
  const [b] = await basesOf(reach, 'cbmA'); await reach.doc(`caForces/cbmA/${B.BASE_KIND_COL}/${b.id}`).update({ bb: {} });
  const again = await V.moveRun(reach, { where: 'reach' }); assert.ok(again.already >= 2); assert.deepEqual(lvOf((await basesOf(reach, 'cbmA'))[0]), {});
  const D2 = await M.musterAdmin('admin1', { op: 'caMusterDry', where: 'reach' }); assert.equal(D2.rows.find(x => x.uid === 'cbmA').bld, undefined, 'nothing left to move');
  assert.equal(await get(db, 'caForces/cbmA'), null, 'nothing in the real world');
});

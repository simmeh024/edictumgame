// Marches on the emulators (functions/ca-march.js and ca-march-due.js, docs/ca-marches.md; #825):
//   - a march set out in the Forbidden Reach's own database, on the Reach's map: its private record with the time of each
//     hex on the Reach's clock, and its arrival in the resolver with its route;
//   - the ground changes ahead of it: the resolver works out the time left again and moves its arrival, through the
//     index's question (the region's arrivals by the hexes of their routes), and leaves alone a march elsewhere;
//   - it arrives at the new time and not before; an arrival left over is refused and logged;
//   - a real region refuses a march and a change of the ground while ca1 is off, and takes them once it is on, in
//     (default) alone.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const MS = await import('../functions/ca-march.js');
const K = await import('../functions/ca-march-core.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const F = await import('../functions/ca-forces.js');
const { hexDistIn } = await import('../functions/ca-bases.js');
const db = DB.defaultDb(), reach = DB.frDb();

const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = G.caPartsOf(null), ON = G.caPartsOf({ parts: { ca1: true } });
const UIDS = ['cmrA', 'cmrB', 'cmrM'];
const CFG = K.marchCfg(() => undefined), P = K.marchPace([{ m: 'landship', u: { 1: 3 } }], MS.MARCH_CAT, CFG);
const army = { div: { d1: { b: 'b1', n: 1, at: 0, s: [{ m: 'landship', u: { 1: 3 } }] } }, rs: {}, rv: 1 };

/* a route over a region's land: from a land hex to one `legs` hexes away, as the page would find it (enemy land all the
   way); a start at least `far` hexes from every hex in `away` */
function landRoute(reg, legs, away = [], far = 0) {
  const M = MS.regionMap(reg), N = M.cols * M.rows, gOf = c => (M.land[c] ? 'e' : '');
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from] || away.some(c => hexDistIn(c, from, M.cols) < far)) continue;
    const seen = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift(), d = seen.get(c);
      if (d === legs) {
        const r = K.marchRoute({ from, to: c, cols: M.cols, rows: M.rows, groundOf: gOf, p: P, cfg: CFG });
        if (r && r.h.length - 1 === legs) return r;
        continue;
      }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !seen.has(nb)) { seen.set(nb, d + 1); q.push(nb); }
    }
  }
  throw new Error('no route of ' + legs + ' legs on ' + reg + '’s land');
}
const start = (d, { reg = 'forbidden', uid, route, now, parts = OFF }) => d.runTransaction(async tx => MS.marchStart(tx, d, {
  uid, reg, parts, div: 'd1', army, base: { id: 'b1', c: route.h[0] }, h: route.h, g: route.g, cfg: CFG, map: MS.regionMap(reg), now, cv: 1,
}));
const ground = (d, { reg = 'forbidden', g, now, parts = OFF }) => d.runTransaction(async tx => MS.groundAdd(tx, d, { reg, parts, g, now }));
const marchOf = async (d, uid, id) => (await F.forceRef(d, uid, 'mar', id).get()).data();
const dueOf = async (d, id) => { const s = await d.doc('caDue/' + id).get(); return s.exists ? s.data() : null; };

async function clean() {
  for (const d of [db, reach]) {
    for (const s of (await d.collection('caDue').get()).docs) await s.ref.delete();
    for (const reg of ['forbidden', 'meridian']) await d.recursiveDelete(R.resRef(d, reg));
    for (const uid of UIDS) await d.recursiveDelete(F.forcesRef(d, uid));
  }
  await db.doc(G.CA_DOC).delete();
  G.caForget();
}
before(clean);
after(clean);

test('in the Forbidden Reach: a march sets out, the ground changes ahead of it, and it arrives at the new time', async () => {
  const now = Date.now(), A = landRoute('forbidden', 10), B = landRoute('forbidden', 6, A.h, 25);
  assert.ok(B.h.every(c => !A.h.includes(c)), 'two routes apart');
  const a = await start(reach, { uid: 'cmrA', route: A, now }), b = await start(reach, { uid: 'cmrB', route: B, now });
  /* the record, on the Reach's clock, and the arrival with its route */
  const A0 = await marchOf(reach, 'cmrA', a.id), B0 = await marchOf(reach, 'cmrB', b.id);
  assert.deepEqual(A0.at, K.marchTimes(A.g, P, now, ms => Math.round(ms / 4)));
  assert.equal(A0.st, 'go'); assert.equal(A0.reg, 'forbidden'); assert.equal(A0.due, a.due);
  assert.deepEqual(await dueOf(reach, a.due), { reg: 'forbidden', k: 'arrive', at: A0.end, dep: now, t: now, u: 'cmrA', x: a.id, d: { h: A.h } });
  assert.equal(await dueOf(db, a.due), null, 'the Reach’s own database alone');
  /* the last four hexes of A's route become its own land, when it is three legs out */
  const T = A0.at[3] + 1, change = Object.fromEntries(A.h.slice(-4).map(c => [c, 'o']));
  const gid = await ground(reach, { g: change, now: T });
  const run = await R.resolveRegion(reach, 'forbidden', { now: T, by: 'test', parts: OFF });
  assert.deepEqual(run.ev.map(e => [e.id, e.k, e.ok]), [[gid, 'ground', true]]);
  assert.deepEqual(run.ev[0].r, { n: 1 }, 'A alone');
  const A1 = await marchOf(reach, 'cmrA', a.id), want = K.marchAgain(A0, T, change, ms => Math.round(ms / 4));
  assert.deepEqual({ g: A1.g, at: A1.at, end: A1.end, rt: A1.rt }, { g: want.g, at: want.at, end: want.end, rt: 1 });
  assert.ok(A1.end < A0.end, 'faster on its own roads');
  assert.equal((await dueOf(reach, a.due)).at, A1.end, 'its arrival moved');
  assert.deepEqual(await marchOf(reach, 'cmrB', b.id), B0, 'B untouched');
  /* not before the new time; then it arrives */
  assert.equal((await R.resolveRegion(reach, 'forbidden', { now: Math.min(A1.end, B0.end) - 1, parts: OFF })).n, 0);
  const late = await R.resolveRegion(reach, 'forbidden', { now: Math.max(A1.end, B0.end), parts: OFF });
  assert.deepEqual(late.ev.map(e => [e.u, e.k, e.ok]).sort(), [['cmrA', 'arrive', true], ['cmrB', 'arrive', true]]);
  const A2 = await marchOf(reach, 'cmrA', a.id);
  assert.deepEqual([A2.st, A2.ar], ['in', A1.end]);
  assert.equal(await dueOf(reach, a.due), null);
  /* an arrival left over finds the march arrived: refused, and named in the run's log */
  await reach.doc('caDue/left').set({ reg: 'forbidden', k: 'arrive', at: now, dep: now, t: now, u: 'cmrA', x: a.id, d: { h: [A.h[0]] } });
  const again = await R.resolveRegion(reach, 'forbidden', { now: Date.now(), parts: OFF });
  assert.deepEqual(again.ev.map(e => [e.ok, e.why]), [[false, 'ca_mar_gone']]);
});

test('a real region: refused while ca1 is off, taken once it is on, and the Reach untouched', async () => {
  const now = Date.now(), M = landRoute('meridian', 5);
  await assert.rejects(start(db, { reg: 'meridian', uid: 'cmrM', route: M, now }), e => code(e) === 'ca_off');
  await assert.rejects(ground(db, { reg: 'meridian', g: { [M.h[3]]: 'o' }, now }), e => code(e) === 'ca_off');
  assert.equal((await db.collection('caDue').where('reg', '==', 'meridian').get()).size, 0);
  const m = await start(db, { reg: 'meridian', uid: 'cmrM', route: M, now, parts: ON });
  const doc = await marchOf(db, 'cmrM', m.id);
  assert.equal(doc.end, now + K.marchTimes(M.g, P, 0).at(-1), 'a real region’s clock');
  await ground(db, { reg: 'meridian', g: { [M.h[4]]: 'o' }, now: now + 1, parts: ON });
  const r = await R.resolveRegion(db, 'meridian', { now: now + 1, parts: ON });
  assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['ground', true, { n: 1 }]]);
  assert.ok((await marchOf(db, 'cmrM', m.id)).end < doc.end);
  assert.equal((await reach.collection('caDue').where('reg', '==', 'meridian').get()).size, 0, 'nothing in the Reach’s database');
});

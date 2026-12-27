// The resolver tick on the emulators (functions/ca-tick.js, docs/ca-resolver.md › The tick; #793). The emulator runs
// no schedules, so these call the tick directly, as Cloud Scheduler would:
//   - real regions: every event stays while ca1 is off; once it is on, each region's due events are resolved by the tick,
//     what is not due stays, and an event of the Reach's region in (default) is left and named;
//   - a backlog: a full first answer asks each region on its own (the resolver's index shape, on the real client);
//   - the Forbidden Reach: its own tick (frTick) resolves what is due in the Reach's database, as the Reach, and
//     (default) is not touched;
//   - the reads of a quiet tick, counted on the real client: real regions with ca1 off, with ca1 on, and the Reach.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

await import('../functions/index.js');
const DB = await import('../functions/db.js');
const R = await import('../functions/ca-resolver.js');
const G = await import('../functions/ca-gate.js');
const T = await import('../functions/ca-tick.js');
const { frTick, frTickDue, FR_TICK_JOBS } = await import('../functions/forbidden-tick.js');
const real = DB.defaultDb(), reach = DB.frDb();
const MIN = 60000;

/* a test kind: marks each event handled with create, which fails if it was ever handled before */
const KINDS = { test: { run: (tx, e, _, ctx) => { tx.create(ctx.db.doc('resTest/' + e.id), { by: ctx.by, reg: e.reg }); } } };
/* events written straight in, as a feature's dueAdd would once its part is on (dueAdd itself refuses while ca1 is off) */
async function seed(db, rows) {
  const b = db.batch();
  for (const [id, reg, at, k = 'test'] of rows) b.set(db.doc('caDue/' + id), { reg, k, at, dep: at - MIN, t: at - MIN });
  await b.commit();
}
const left = async db => (await db.collection('caDue').get()).docs.map(s => s.id).sort();
async function clean() {
  for (const db of [real, reach]) {
    for (const s of (await db.collection('caDue').get()).docs) await s.ref.delete();
    for (const s of (await db.collection('caRes').get()).docs) await db.recursiveDelete(s.ref);
    for (const s of await db.collection('caRes').listDocuments()) await db.recursiveDelete(s);
    await db.recursiveDelete(db.collection('resTest'));
  }
  await real.doc(G.CA_DOC).delete();
  await reach.doc('nations/tickTester').delete();
  G.caForget();
}
before(clean);
beforeEach(clean);
after(clean);

/* the documents each get returns, on the real client (an empty answer is billed as one read) */
function counting() {
  const QP = Object.getPrototypeOf(Object.getPrototypeOf(real.collection('x'))), DP = Object.getPrototypeOf(real.doc('x/y'));
  const qGet = QP.get, dGet = DP.get, seen = [];
  QP.get = async function () { const r = await qGet.call(this); seen.push(['query', Math.max(1, r.size)]); return r; };
  DP.get = async function () { const r = await dGet.call(this); seen.push(['doc ' + this.path, 1]); return r; };
  return { seen, total: () => seen.reduce((s, x) => s + x[1], 0), stop: () => { QP.get = qGet; DP.get = dGet; } };
}

test('real regions: untouched while ca1 is off; once it is on, what is due is resolved and the rest stays', async () => {
  const now = Date.now();
  await seed(real, [['m1', 'meridian', now - 3000], ['m2', 'meridian', now - 1000], ['g1', 'greywater', now - 2000],
    ['later', 'meridian', now + 3600e3], ['wrong', 'forbidden', now - 5000]]);
  assert.deepEqual(await T.resTick(real, { kinds: KINDS }), { status: 'off' });
  assert.deepEqual(await left(real), ['g1', 'later', 'm1', 'm2', 'wrong'], 'nothing moved while ca1 is off');
  assert.equal((await real.collection('resTest').get()).size, 0);
  /* the go-live switch turns ca1 on */
  await real.doc(G.CA_DOC).set({ parts: { ca1: true } });
  G.caForget();
  const r = await T.resTick(real, { kinds: KINDS });
  assert.equal(r.status, 'ran');
  assert.deepEqual(r.regions, { meridian: { n: 2, runs: 1 }, greywater: { n: 1, runs: 1 } });
  assert.deepEqual(r.stray, ['forbidden']);
  assert.deepEqual(await left(real), ['later', 'wrong']);
  const marks = (await real.collection('resTest').get()).docs.map(s => [s.id, s.get('by')]).sort();
  assert.deepEqual(marks, [['g1', 'tick'], ['m1', 'tick'], ['m2', 'tick']]);
  assert.deepEqual((await R.resRef(real, 'meridian').collection('log').doc('1').get()).get('ev').map(x => x.id), ['m1', 'm2']);
  /* again: nothing due, nothing written */
  assert.equal((await T.resTick(real, { kinds: KINDS })).status, 'idle');
  assert.equal((await R.resRef(real, 'meridian').get()).get('n'), 1);
});

test('a backlog: a full first answer asks each region on its own, with the resolver’s index', async () => {
  const now = Date.now();
  await seed(real, [['m1', 'meridian', now - 9000], ['m2', 'meridian', now - 8000], ['m3', 'meridian', now - 7000], ['g1', 'greywater', now - 1000]]);
  const r = await T.resTick(real, { parts: G.caPartsOf({ parts: { ca1: true } }), kinds: KINDS, scan: 2 });
  assert.deepEqual(Object.keys(r.regions), ['meridian', 'greywater']);
  assert.equal(r.n, 4);
  assert.equal(r.reads, 2 + T.tickRegions(real).length - 1, 'the full answer, then each region it did not name');
  assert.deepEqual(await left(real), []);
});

test('the Forbidden Reach: its own tick resolves what is due in its database, as the Reach, and (default) is untouched', async () => {
  const now = Date.now();
  await seed(reach, [['f1', 'forbidden', now - 2000, 'later'], ['f2', 'forbidden', now - 1000], ['fLater', 'forbidden', now + 3600e3]]);
  await seed(real, [['m1', 'meridian', now - 1000]]);
  await reach.doc('nations/tickTester').set({ reg: 'forbidden', name: 'Tickland' });
  let at = Math.ceil(now / MIN) * MIN;
  while (!frTickDue(at)) at += MIN;
  /* the Reach's tick with its resolver job, the test kind beside the real ones; the Certamen is checked by its own suite */
  const job = FR_TICK_JOBS.find(j => j.id === 'resolver');
  const jobs = [{ id: 'resolver', run: async db => { assert.equal(DB.dbName(db), DB.FR_DB); return T.resTick(db, { kinds: { ...KINDS, later: { n: 'not built yet' } } }); } }];
  const out = await frTick({ at, db: reach, jobs });
  assert.equal(out.status, 'ran');
  assert.deepEqual(out.resolver.regions, { forbidden: { n: 2, runs: 1, refused: 1 } }, 'a kind with no handler yet: dropped and named');
  assert.deepEqual(await left(reach), ['fLater']);
  assert.equal((await reach.doc('resTest/f2').get()).get('by'), 'tick');
  const log = (await R.resRef(reach, 'forbidden').collection('log').doc('1').get()).get('ev');
  assert.deepEqual(log.map(x => [x.id, x.ok, x.why || '']), [['f1', false, 'no handler for later'], ['f2', true, '']]);
  /* (default): its event, its run record and the test marks are as they were, and ca1 is still off there */
  assert.deepEqual(await left(real), ['m1']);
  assert.equal((await R.resRef(real, 'forbidden').get()).exists, false);
  assert.equal((await real.collection('resTest').get()).size, 0);
  /* the job as it is deployed: the same tick, nothing left to do */
  assert.deepEqual(await job.run(reach), { status: 'idle', reads: 1 });
});

test('the reads of a quiet tick, on the real client', async () => {
  const now = Date.now();
  await seed(real, [['later', 'meridian', now + 3600e3]]);
  await reach.doc('nations/tickTester').set({ reg: 'forbidden', name: 'Tickland' });
  const c = counting();
  try {
    /* real regions, ca1 off: the switches */
    G.caForget();
    assert.deepEqual(await T.resTick(real), { status: 'off' });
    const off = c.total();
    /* real regions, ca1 on, nothing due: the switches, then one empty query */
    await real.doc(G.CA_DOC).set({ parts: { ca1: true } });
    G.caForget();
    c.seen.length = 0;
    assert.deepEqual(await T.resTick(real), { status: 'idle', reads: 1 });
    const on = c.total();
    /* the Reach, nothing due: its tick's own read for a test nation, then the resolver's one query */
    let at = Math.ceil(now / MIN) * MIN;
    while (!frTickDue(at)) at += MIN;
    c.seen.length = 0;
    const out = await frTick({ at, db: reach, jobs: FR_TICK_JOBS.filter(j => j.id === 'resolver') });
    assert.deepEqual(out, { status: 'ran', resolver: { status: 'idle', reads: 1 } });
    const fr = c.total();
    assert.deepEqual([off, on, fr], [1, 2, 2], 'off: the switches; on: switches + one query; the Reach: one nation + one query');
    console.log(`# quiet tick reads: real regions, ca1 off ${off}; ca1 on ${on}; the Reach ${fr} (1 of them the Reach tick's own)`);
  } finally { c.stop(); }
});

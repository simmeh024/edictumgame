// The resolver tick (functions/ca-tick.js, docs/ca-resolver.md › The tick; #793). This checks that:
//   - real regions: a scheduled function every five minutes, one at a time, never retried, deployed by index.js and left
//     out where the project has no schedules (test/schedule-ready.test.mjs); while ca1 is off it reads the switches and
//     nothing else, and every real region's events stay where they are;
//   - a quiet tick costs one read and no transaction;
//   - what is due is resolved region by region, earliest first, and what is not due stays; a refused event is counted;
//   - the Forbidden Reach: its own region alone, with no switches read; an event in the wrong database is left and named;
//   - a backlog: a full first answer asks every region on its own, so none waits behind another's;
//   - one region's failure keeps no other waiting, and is logged as an error;
//   - the queries need no new index: the first only the automatic one on `at`, the backlog's the resolver's own;
//   - the Reach's own tick runs it every 75 seconds.
// On the emulators: test/ca-tick-store.test.mjs (test:admin).
//   node --test test/ca-tick.test.mjs   (in npm run test:fx)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../functions/ca-tick.js';
import { DUE_INDEX, RES_KINDS } from '../functions/ca-resolver.js';
import { CA_DOC, caForget } from '../functions/ca-gate.js';
import { FR_TICK_JOBS } from '../functions/forbidden-tick.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import IDX from '../firestore.indexes.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const REAL = DATA.regions.map(R => R.id);
const NOW = Date.UTC(2026, 11, 15, 12);
const ON = { parts: { ca1: true } };

/* a small in-memory Firestore that counts what it reads: documents by path, queries (where ==/<=, orderBy, select,
   limit), and transactions that read first and commit their writes at the end. `name` is its database's id */
function fakeDb(docs = {}, name) {
  const store = new Map(Object.entries(docs)), reads = [], queries = [];
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path),
    data: () => store.has(path) ? structuredClone(store.get(path)) : undefined, get: k => store.has(path) ? store.get(path)[k] : undefined });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c),
    get: async () => { reads.push(['doc', path, 1]); return snap(path); } });
  const coll = (cp, q = { f: [], o: [], n: Infinity, sel: null }) => {
    const api = {
      doc: id => ref(cp + '/' + id),
      where: (k, op, v) => coll(cp, { ...q, f: [...q.f, [k, op, v]] }),
      orderBy: k => coll(cp, { ...q, o: [...q.o, k] }),
      select: (...fs) => coll(cp, { ...q, sel: fs }),
      limit: n => coll(cp, { ...q, n }),
      _q: q,
      _run: () => {
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap)
          .filter(s => q.f.every(([k, op, v]) => op === '==' ? s.get(k) === v : s.get(k) <= v));
        rows.sort((a, b) => { for (const k of q.o) { if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; } return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, size: docs.length, docs };
      },
      get: async () => { const r = api._run(); reads.push(['query', cp, Math.max(1, r.size)]); queries.push(q); return r; },
    };
    return api;
  };
  const db = {
    store, reads, queries, txs: 0, doc: ref, collection: c => coll(c), ...(name ? { databaseId: name } : {}),
    async runTransaction(fn) {
      db.txs++;
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        set: (r, d) => { wrote = true; w.push(['set', r.path, d]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p] of w) if (op === 'create' && store.has(p)) throw new Error('exists: ' + p);
      for (const [op, p, d] of w) { if (op === 'delete') store.delete(p); else store.set(p, structuredClone(d)); }
      return out;
    },
  };
  return db;
}
const ev = (id, reg, at, k = 'test') => [`caDue/${id}`, { reg, k, at, dep: at - 60000, t: at - 60000 }];
/* a test kind: marks each event handled with create, which fails if it was ever handled before */
const KINDS = { test: { run: (tx, e, _, ctx) => { tx.create(ctx.db.doc('resTest/' + e.id), { by: ctx.by, reg: e.reg }); } } };
const left = db => [...db.store.keys()].filter(p => p.startsWith('caDue/')).map(p => p.slice(6)).sort();
const billed = db => db.reads.reduce((s, r) => s + r[2], 0);

beforeEach(() => caForget());

test('the schedule: every five minutes in europe-west1, one at a time, never retried, and deployed by index.js', () => {
  assert.equal(T.TICK_SCHEDULE, '*/5 * * * *');
  const ep = T.caResolveTick.__endpoint;
  assert.equal(ep.scheduleTrigger.schedule, T.TICK_SCHEDULE);
  assert.equal(ep.scheduleTrigger.timeZone, 'Etc/UTC');
  assert.deepEqual(ep.region, ['europe-west1']);
  assert.equal(ep.maxInstances, 1);
  assert.equal(ep.concurrency, 1);
  assert.equal(ep.scheduleTrigger.retryConfig.retryCount, 0, 'the next tick finds the same events still due');
  assert.ok(ep.timeoutSeconds < 300, 'a tick ends before the next one starts');
  assert.match(read('functions/index.js'), /^export \{ caResolveTick \} from '\.\/ca-tick\.js';$/m);
  assert.match(read('functions/ca-tick.js'), /caResolveTick = !SCHEDULES_ON \? undefined : onSchedule\(/, 'left out where the project has no schedules');
});

test('real regions while ca1 is off: the switches are read and nothing else, and every region’s events stay', async () => {
  const docs = Object.fromEntries(REAL.map((reg, i) => ev('e' + i, reg, NOW - 1000 * i)));
  const db = fakeDb(docs);
  assert.deepEqual(await T.resTick(db, { now: NOW, kinds: KINDS }), { status: 'off' });
  assert.deepEqual(db.reads, [['doc', CA_DOC, 1]], 'one read: the switches');
  assert.equal(db.txs, 0);
  assert.equal(left(db).length, REAL.length, 'all 27 real regions untouched');
  /* switched off by the document, as the go-live switch writes it */
  caForget();
  const db2 = fakeDb({ ...docs, [CA_DOC]: { parts: { ca1: false, ca2: true } } });
  assert.equal((await T.resTick(db2, { now: NOW, kinds: KINDS })).status, 'off');
  assert.equal(db2.txs, 0);
});

test('a quiet tick: one read for the work, and no transaction', async () => {
  const db = fakeDb({ [CA_DOC]: ON, ...Object.fromEntries([ev('later', 'meridian', NOW + 60000)]) });
  assert.deepEqual(await T.resTick(db, { now: NOW, kinds: KINDS }), { status: 'idle', reads: 1 });
  assert.deepEqual(db.reads, [['doc', CA_DOC, 1], ['query', 'caDue', 1]], 'the switches, then one empty query');
  assert.equal(db.txs, 0);
  /* the switches are kept 30 seconds: a second tick in that time reads only the query */
  const before = db.reads.length;
  await T.resTick(db, { now: NOW, kinds: KINDS });
  assert.deepEqual(db.reads.slice(before), [['query', 'caDue', 1]]);
  /* the first query names only regions: when it falls due, and nothing more of the event */
  assert.deepEqual(db.queries[0], { f: [['at', '<=', NOW]], o: ['at'], n: T.TICK_SCAN, sel: ['reg'] });
});

test('what is due is resolved region by region, earliest first; what is not due stays; a refused event is counted', async () => {
  const db = fakeDb(Object.fromEntries([
    ev('m1', 'meridian', NOW - 3000), ev('g1', 'greywater', NOW - 5000), ev('m2', 'meridian', NOW - 1000),
    ev('mLater', 'meridian', NOW + 1), ev('gWarn', 'greywater', NOW - 4000, 'warn'),
  ]));
  const r = await T.resTick(db, { now: NOW, parts: { ca1: true }, kinds: { ...KINDS, warn: { n: 'a warning' } } });
  assert.equal(r.status, 'ran');
  assert.equal(r.n, 4);
  assert.deepEqual(Object.keys(r.regions), ['greywater', 'meridian'], 'the region with the earliest event first');
  assert.deepEqual(r.regions.greywater, { n: 2, runs: 1, refused: 1 }, 'the warning has no handler: dropped, counted');
  assert.deepEqual(r.regions.meridian, { n: 2, runs: 1 });
  assert.equal(r.reads, 4, 'the first query returned four events');
  assert.deepEqual(left(db), ['mLater']);
  assert.deepEqual(db.store.get('resTest/m1'), { by: 'tick', reg: 'meridian' }, 'run by the tick');
  assert.equal(db.store.get('caRes/meridian/log/1').by, 'tick');
  assert.deepEqual(db.store.get('caRes/greywater/log/1').ev.map(x => [x.id, x.ok]), [['g1', true], ['gWarn', false]], 'in order of arrival');
  /* the default kinds have no handler yet (they come with 1d): every event is dropped and named, and none stays */
  caForget();
  const db2 = fakeDb({ [CA_DOC]: ON, ...Object.fromEntries([ev('a', 'meridian', NOW - 1, 'arrive')]) });
  const r2 = await T.resTick(db2, { now: NOW });
  assert.deepEqual(r2.regions, { meridian: { n: 1, runs: 1, refused: 1 } });
  assert.equal(db2.store.get('caRes/meridian/log/1').ev[0].why, 'no handler for arrive');
  assert.equal(RES_KINDS.arrive.run, undefined, 'if a handler is added, this check moves with it');
});

test('the Forbidden Reach: its own region alone, no switches read; an event in the wrong database is left and named', async () => {
  const reach = fakeDb(Object.fromEntries([ev('f1', 'forbidden', NOW - 2000), ev('f2', 'forbidden', NOW - 1000), ev('lost', 'meridian', NOW - 3000)]), 'forbidden');
  const r = await T.resTick(reach, { now: NOW, kinds: KINDS });
  assert.equal(r.status, 'ran');
  assert.deepEqual(r.regions, { forbidden: { n: 2, runs: 1 } });
  assert.deepEqual(r.stray, ['meridian']);
  assert.deepEqual(left(reach), ['lost'], 'never resolved in the wrong database');
  assert.ok(!reach.reads.some(x => x[0] === 'doc'), 'every part is always on in the Reach: no switches read');
  assert.deepEqual(T.tickRegions(reach), ['forbidden']);
  /* and the other way round: the Reach's region in (default) is never resolved there */
  const real = fakeDb(Object.fromEntries([ev('wrong', 'forbidden', NOW - 1000)]));
  const r2 = await T.resTick(real, { now: NOW, parts: { ca1: true }, kinds: KINDS });
  assert.deepEqual(r2, { status: 'idle', reads: 1, stray: ['forbidden'] });
  assert.deepEqual(left(real), ['wrong']);
  assert.deepEqual(T.tickRegions(real), REAL);
  assert.ok(!REAL.includes('forbidden'));
});

test('a backlog: a full first answer asks every other region on its own, so none waits behind another’s', async () => {
  const docs = Object.fromEntries([1, 2, 3, 4, 5].map(i => ev('m' + i, 'meridian', NOW - 10000 + i)));
  Object.assign(docs, Object.fromEntries([ev('g', 'greywater', NOW - 100), ev('later', 'saffron', NOW + 1000)]));
  const db = fakeDb(docs);
  const r = await T.resTick(db, { now: NOW, parts: { ca1: true }, kinds: KINDS, scan: 3 });
  assert.equal(r.status, 'ran');
  assert.deepEqual(Object.keys(r.regions), ['meridian', 'greywater'], 'greywater found though the first answer held only meridian');
  assert.equal(r.n, 6);
  assert.equal(r.reads, 3 + REAL.length - 1, 'the full answer, then one read for each real region it did not name');
  assert.deepEqual(left(db), ['later']);
  /* each region's own question has a run's shape, so the resolver's index (DUE_INDEX) serves it */
  const asks = db.queries.filter(q => q.f.length === 2 && q.f[0][0] === 'reg');
  assert.equal(asks.length, REAL.length - 1, 'meridian, already named, is not asked again');
  assert.ok(!asks.some(q => q.f[0][2] === 'meridian'));
  assert.ok(asks.every(q => q.f[1][0] === 'at' && q.f[1][1] === '<=' && q.o.join() === 'at,dep' && q.n === 1 && q.sel.length === 0));
  assert.deepEqual(DUE_INDEX.fields.map(f => f.fieldPath), ['reg', 'at', 'dep']);
});

test('one region’s failure keeps no other waiting, and is logged as an error', async () => {
  /* meridian's event was handled before: the test kind's create fails, and so does that region's transaction */
  const db = fakeDb({ ...Object.fromEntries([ev('m', 'meridian', NOW - 2000), ev('g', 'greywater', NOW - 1000)]), 'resTest/m': {} });
  const r = await T.resTick(db, { now: NOW, parts: { ca1: true }, kinds: KINDS });
  assert.match(r.regions.meridian.error, /exists: resTest\/m/);
  assert.deepEqual(r.regions.greywater, { n: 1, runs: 1 });
  assert.deepEqual(left(db), ['m'], 'its event stays for the next tick');
  const said = [];
  const log = { info: (...a) => said.push(['info', ...a]), warn: (...a) => said.push(['warn', ...a]), error: (...a) => said.push(['error', ...a]) };
  T.tickLog(r, { log });
  assert.deepEqual(said.map(x => x[0]), ['info', 'error']);
  assert.deepEqual(Object.keys(said[1][2]), ['meridian']);
});

test('the logs: nothing for a quiet tick, a line for one that ran, a warning for strays; the Reach asks for no line', () => {
  const said = [];
  const log = { info: m => said.push('info ' + m), warn: m => said.push('warn ' + m), error: m => said.push('error ' + m) };
  T.tickLog({ status: 'off' }, { log });
  T.tickLog({ status: 'idle', reads: 1 }, { log });
  assert.deepEqual(said, []);
  T.tickLog({ status: 'idle', reads: 1, stray: ['forbidden'] }, { log });
  T.tickLog({ status: 'ran', n: 1, regions: { meridian: { n: 1, runs: 1 } } }, { log });
  T.tickLog({ status: 'ran', n: 1, regions: { forbidden: { n: 1, runs: 1 } } }, { log, info: false });
  assert.deepEqual(said, ['warn Citadel Ares resolver tick: due events in the wrong database', 'info Citadel Ares resolver tick']);
});

test('no new index: the first query uses the automatic one on `at`, the backlog’s the resolver’s own', () => {
  const over = (IDX.fieldOverrides || []).filter(f => f.collectionGroup === 'caDue');
  assert.deepEqual(over, [], 'nothing turns caDue’s single-field indexes off');
  assert.ok(IDX.indexes.some(i => i.collectionGroup === 'caDue' && i.fields.map(f => f.fieldPath + ':' + f.order).join() === 'reg:ASCENDING,at:ASCENDING,dep:ASCENDING'));
});

test('the Forbidden Reach’s own tick runs it every 75 seconds', async () => {
  const job = FR_TICK_JOBS.find(j => j.id === 'resolver');
  assert.ok(job && Object.isFrozen(job));
  assert.match(read('functions/forbidden-tick.js'), /import \{ resTick, tickLog \} from '\.\/ca-tick\.js';/);
  const reach = fakeDb(Object.fromEntries([ev('w', 'forbidden', Date.now() - 1000, 'warn')]), 'forbidden');
  const r = await job.run(reach);
  assert.deepEqual(r.regions, { forbidden: { n: 1, runs: 1, refused: 1 } });
  assert.deepEqual(left(reach), []);
  /* a quiet Reach: one read on top of the Reach tick's own */
  const quiet = fakeDb({}, 'forbidden');
  assert.deepEqual(await job.run(quiet), { status: 'idle', reads: 1 });
  assert.equal(billed(quiet), 1);
});

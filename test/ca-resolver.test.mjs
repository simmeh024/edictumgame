// One resolver per region (functions/ca-resolver.js, docs/ca-resolver.md; #792; idea 435). This checks that:
//   - due events are handled in order of arrival, ties by departure time, then by id, whatever order they are read in;
//   - a run is one transaction: every load before every run, handlers in that order, sharing what they changed; a
//     handler that refuses drops its event and the run goes on; a backlog is handled over several runs, still in order;
//   - due events are indexed by region and time (firestore.indexes.json), and only the server adds them, never before now;
//   - it runs inside the referee callable (op caResolve), behind the gate: refused outside the Forbidden Reach while ca1
//     is off; the rules let no client read or write it.
// Two runs at once on the emulators: test/ca-resolver-store.test.mjs (test:admin).
//   node --test test/ca-resolver.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../functions/ca-resolver.js';
import { caPartsOf, CA_OPS, caPartOf } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };
import IDX from '../firestore.indexes.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => e && e.details && e.details.code;
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } });

/* a small in-memory Firestore: documents by path, transactions that read first and commit their writes at the end, and
   the one query the resolver makes (reg ==, at <=, order by at then dep then id, limit) */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const snap = (path) => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => store.has(path) ? structuredClone(store.get(path)) : undefined, get: k => store.has(path) ? store.get(path)[k] : undefined });
  const ref = (path) => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = (cp) => {
    const q = { f: [], o: [], n: Infinity };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (q.o.push(k), api), limit: n => (q.n = n, api),
      _run: () => {
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap)
          .filter(s => q.f.every(([k, op, v]) => op === '==' ? s.get(k) === v : s.get(k) <= v));
        rows.sort((a, b) => { for (const k of q.o) { if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; } return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, docs };
      },
    };
    return api;
  };
  const db = {
    store, doc: ref, collection: coll, txs: 0,
    async runTransaction(fn) {
      db.txs++;
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.map(r => snap(r.path)); },
        set: (r, d) => { wrote = true; w.push(['set', r.path, d]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d] of w) { if (op === 'delete') store.delete(p); else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, structuredClone(d)); } }
      return out;
    },
  };
  return db;
}
const ev = (id, at, dep, k = 'test', more = {}) => [`caDue/${id}`, { reg: 'forbidden', k, at, dep, t: 0, ...more }];

test('the order: when it falls due, then when it set off, then its id, whatever order they come in', () => {
  const list = [
    { id: 'c', at: 200, dep: 50 }, { id: 'a', at: 100, dep: 90 }, { id: 'b', at: 100, dep: 10 }, { id: 'Z', at: 100, dep: 10 },
    { id: 'b-', at: 100, dep: 10 }, { id: 'd', at: 300, dep: 0 }, { id: 'e', at: 200, dep: 50 },
  ];
  const want = ['Z', 'b', 'b-', 'a', 'c', 'e', 'd'];
  for (let i = 0; i < 25; i++) {
    const shuffled = list.map(x => [Math.sin(i * 97 + x.id.charCodeAt(0)), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    assert.deepEqual(shuffled.sort(R.dueCmp).map(x => x.id), want);
  }
  assert.equal(R.dueCmp({ id: 'x', at: 1, dep: 1 }, { id: 'x', at: 1, dep: 1 }), 0);
  assert.deepEqual(R.dueKey({ id: 'q', at: 5, dep: 2, k: 'arrive', u: 'n1' }), { at: 5, dep: 2, id: 'q' });
});

test('a run: every load first, then every handler in order, sharing state; a refusal drops its event, the run goes on', async () => {
  const db = fakeDb(Object.fromEntries([
    ev('e3', 300, 1), ev('e1', 100, 5), ev('e2', 100, 7), ev('e0', 100, 5, 'test', { u: 'n1' }), ev('no', 150, 1, 'nope'), ev('rf', 160, 1, 'refuse'),
    ev('le', 170, 1, 'loadfail'), ev('later', 9999, 1), ['caDue/other', { reg: 'meridian', k: 'test', at: 1, dep: 1, t: 0 }],
  ]));
  const log = [];
  const kinds = {
    test: { load: async (tx, e, ctx) => { log.push('load ' + e.id); return (await tx.get(db.doc('things/' + e.id))).exists; },
            run: (tx, e, had, ctx) => { ctx.state.set('n', (ctx.state.get('n') || 0) + 1); log.push(`run ${e.id} #${ctx.state.get('n')} ${ctx.by}`); tx.set(db.doc('done/' + e.id), { at: e.at }); return ctx.state.get('n'); } },
    refuse: { run: () => { throw Object.assign(new Error('the march is gone'), { details: { code: 'gone' } }); } },
    loadfail: { load: async () => { throw new Error('cannot read'); }, run: () => 'never' },
  };
  const r = await R.resolveRun(db, 'forbidden', { now: 1000, parts: OFF, kinds, by: 'tick' });
  assert.deepEqual(log, ['load e0', 'load e1', 'load e2', 'load e3', 'run e0 #1 tick', 'run e1 #2 tick', 'run e2 #3 tick', 'run e3 #4 tick'], 'loads, then runs, in order');
  assert.deepEqual(r.ev.map(x => [x.id, x.ok, x.why || '']), [['e0', true, ''], ['e1', true, ''], ['e2', true, ''], ['no', false, 'no handler for nope'], ['rf', false, 'gone'], ['le', false, 'cannot read'], ['e3', true, '']]);
  assert.deepEqual([r.n, r.more, r.run], [7, false, 1]);
  assert.equal(db.txs, 1, 'one transaction');
  /* handled events are gone; one not due yet, and another region's, stay */
  assert.deepEqual([...db.store.keys()].filter(p => p.startsWith('caDue/')).sort(), ['caDue/later', 'caDue/other']);
  assert.deepEqual([...db.store.keys()].filter(p => p.startsWith('done/')).sort(), ['done/e0', 'done/e1', 'done/e2', 'done/e3']);
  /* the run record and its log */
  assert.deepEqual(db.store.get('caRes/forbidden'), { n: 1, t: 1000, c: 7, by: 'tick', last: { at: 300, dep: 1, id: 'e3' } });
  const L = db.store.get('caRes/forbidden/log/1');
  assert.deepEqual([L.n, L.by, L.ev.map(x => x.id).join()], [1, 'tick', 'e0,e1,e2,no,rf,le,e3']);
  assert.equal(L.ev[0].u, 'n1'); assert.equal(L.ev[0].r, undefined, 'a handler’s answer is not logged');
  /* nothing due: nothing written */
  const before = JSON.stringify([...db.store]);
  assert.deepEqual(await R.resolveRun(db, 'forbidden', { now: 1000, parts: OFF, kinds }), { n: 0, more: false, ev: [], run: 1 });
  assert.equal(JSON.stringify([...db.store]), before);
});

test('a backlog is handled over several runs, still in order; one call makes at most so many runs', async () => {
  const docs = {};
  for (let i = 0; i < 23; i++) { const [p, d] = ev('x' + String(i).padStart(2, '0'), 100 + (i % 5), 1000 - i); docs[p] = d; }
  const db = fakeDb(docs), seen = [];
  const kinds = { test: { run: (tx, e) => { seen.push(e.id); } } };
  const want = Object.keys(docs).map(p => ({ id: p.slice(6), ...docs[p] })).sort(R.dueCmp).map(x => x.id);
  const r1 = await R.resolveRegion(db, 'forbidden', { now: 5000, parts: OFF, kinds, batch: 5, runs: 3 });
  assert.deepEqual([r1.n, r1.runs, r1.more], [15, 3, true], 'three runs of five, more to come');
  const r2 = await R.resolveRegion(db, 'forbidden', { now: 5000, parts: OFF, kinds, batch: 5 });
  assert.deepEqual([r2.n, r2.runs, r2.more], [8, 2, false]);
  assert.deepEqual(seen, want, 'in order across the runs');
  assert.deepEqual(db.store.get('caRes/forbidden').n, 5);
  assert.deepEqual(db.store.get('caRes/forbidden').c, 23);
  assert.equal([...db.store.keys()].filter(p => p.startsWith('caDue/')).length, 0);
});

test('due events: only the server adds them, never before now, only of a kind with a handler; indexed by region and time', () => {
  const writes = [], w = { create: (r, d) => writes.push([r.path, d]), delete: r => writes.push(['-' + r.path]) };
  const db = fakeDb();
  const kinds = { test: { run: () => {} } };
  const id = R.dueAdd(w, db, { reg: 'forbidden', parts: OFF, k: 'test', at: 500, dep: 100, u: 'n1', x: 'm1', d: { to: 77 }, now: 200, kinds });
  assert.deepEqual(writes[0], ['caDue/' + id, { reg: 'forbidden', k: 'test', at: 500, dep: 100, t: 200, u: 'n1', x: 'm1', d: { to: 77 } }]);
  R.dueAdd(w, db, { reg: 'forbidden', parts: OFF, k: 'test', at: 50, now: 200, kinds, id: 'late1' });
  assert.deepEqual(writes[1], ['caDue/late1', { reg: 'forbidden', k: 'test', at: 200, dep: 200, t: 200 }], 'never due before it is added; set off then');
  R.dueAdd(w, db, { reg: 'forbidden', parts: OFF, k: 'test', at: 300, dep: 900, now: 200, kinds, id: 'dep1' });
  assert.equal(writes[2][1].dep, 300, 'it never sets off after it falls due');
  R.dueDrop(w, db, 'late1');
  assert.deepEqual(writes[3], ['-caDue/late1']);
  /* the kinds named today: a base's upgrade has its handler (#798, functions/ca-base-levels.js), and so has a base
     building's (#799, functions/ca-base-bld.js, which reads what the upgrade's load reads); a march arriving and the ground changing have
     theirs (#825, functions/ca-march-due.js, test/ca-march.test.mjs), and a siege's end (#832, functions/ca-siege-due.js, test/ca-siege.test.mjs), a look at a march (#856, functions/ca-warn-due.js,
     test/ca-warnings.test.mjs), a warning told later (#859, functions/ca-warn-tell.js, test/ca-warn-tell.test.mjs), a ceasefire or a peace in the field (#845, functions/ca-halt-due.js, test/ca-cease.test.mjs), a
     pause of the region's wars (#846, functions/ca-pause-due.js, test/ca-pause-due.test.mjs), and a leave that begins or ends (#852, functions/ca-leave.js, test/ca-leave.test.mjs). A kind named with no handler yet cannot be added until its feature comes */
  assert.deepEqual(Object.keys(R.RES_KINDS), ['arrive', 'siege', 'warn', 'tell', 'pass', 'ask', 'baseUp', 'bldUp', 'ground', 'phaseUp', 'orderUp', 'refitUp', 'drillUp', 'morale', 'casus', 'war', 'halt', 'pause', 'leave', 'pact']);
  for (const [k, K] of Object.entries(R.RES_KINDS)) assert.equal(typeof K.run, 'function', k);
  assert.throws(() => R.dueAdd(w, db, { reg: 'forbidden', parts: OFF, k: 'later', at: 500, now: 200, kinds: { ...kinds, later: { n: 'not built yet' } } }), e => code(e) === 'ca_due_kind');
  assert.equal(typeof R.RES_KINDS.baseUp.load, 'function'); assert.equal(typeof R.RES_KINDS.baseUp.run, 'function');
  assert.equal(typeof R.RES_KINDS.bldUp.load, 'function'); assert.equal(typeof R.RES_KINDS.bldUp.run, 'function');
  for (const bad of [{ k: 'zz' }, { at: NaN }, { at: '5' }, { dep: 'x' }, { u: 'a/b' }, { x: 'a b' }, { d: [1] }, { d: { s: 'x'.repeat(3000) } }, { id: '__proto__' }, { reg: 'Bad Reg' }])
    assert.throws(() => R.dueAdd(w, db, { reg: 'forbidden', parts: OFF, k: 'test', at: 500, now: 200, kinds, ...bad }), e => /^ca_due/.test(code(e)) || code(e) === 'ca_off', JSON.stringify(bad));
  /* the index the run's query needs */
  const want = JSON.stringify(R.DUE_INDEX);
  assert.ok(IDX.indexes.some(x => JSON.stringify(x) === want), 'firestore.indexes.json has ' + want);
  assert.match(read('functions/ca-resolver.js'), /\.where\('reg', '==', reg\)\.where\('at', '<=', now\)\.orderBy\('at'\)\.orderBy\('dep'\)\.limit\(batch\)/);
});

test('behind the gate: refused outside the Forbidden Reach while ca1 is off; inside the referee, op caResolve', async () => {
  const kinds = { test: { run: () => {} } };
  for (const reg of DATA.regions.map(x => x.id)) {
    const db = fakeDb(Object.fromEntries([[`caDue/a`, { reg, k: 'test', at: 1, dep: 1, t: 0 }]]));
    await assert.rejects(R.resolveRegion(db, reg, { parts: OFF, kinds }), e => code(e) === 'ca_off', reg);
    assert.throws(() => R.dueAdd({ create() {} }, db, { reg, parts: OFF, k: 'test', at: 5, kinds }), e => code(e) === 'ca_off');
    assert.ok(db.store.has('caDue/a') && db.txs === 0, 'nothing read or written');
    assert.equal((await R.resolveRegion(db, reg, { parts: ON, kinds })).n, 1, reg + ' once ca1 is on');
  }
  /* the op is ca1's, so the gate refuses it before the referee dispatches */
  assert.equal(CA_OPS.ca1[0], 'caResolve', 'the resolver’s op, with the ops later issues add after it (caBase, #797)');
  assert.equal(caPartOf('caResolve'), 'ca1');
  assert.ok(Object.entries(CA_OPS).every(([k, l]) => k === 'ca1' || !l.length), 'no other part has ops yet');
  const idx = read('functions/index.js'), gate = idx.indexOf('await caGateOp(db, req.auth, data.op);'), op = idx.indexOf("if (data.op === 'caResolve')");
  assert.ok(gate > 0 && op > gate, 'the gate comes first');
  assert.match(idx.slice(op, op + 500), /const reg = await caRegionOf\(db, req\.auth\);[\s\S]*resolveRegion\(db, reg, \{ by: 'u:' \+ uid \}\)/);
  /* the page's registry mirrors the server's (test/ca-dark.test.mjs checks them equal) */
  assert.match(read('game/parts/js/0190-regions-after-load.js'), /const CA_OPS=caEach\(k=>k==='ca1'\?\['caResolve'(,'[A-Za-z]+')*\]:\[\]\)/);
  /* the rules: admins read, no client writes */
  const rules = read('firestore.rules');
  const due = rules.match(/match \/caDue\/\{id\} \{([\s\S]*?)\n    \}\n/), res = rules.match(/match \/caRes\/\{reg\} \{([\s\S]*?)\n    \}\n/);
  assert.ok(due && res);
  assert.match(due[1], /allow read: if isAdmin\(\);\s*allow write: if false;/);
  assert.equal((res[1].match(/allow read: if isAdmin\(\);/g) || []).length, 2);
  assert.equal((res[1].match(/allow write: if false;/g) || []).length, 2);
  assert.match(read('firestore.forbidden.rules'), /match \/caDue\/\{id\} \{/);
});

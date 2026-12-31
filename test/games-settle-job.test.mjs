// The job that settles each region's week of the Games (functions/games-settle.js): what is due, and what it writes. The
// weeks it writes and how a page reads them: test/games-settled.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, SRC, V } from './games-world.mjs';
import { GAMES_WEEK, SETTLE_AFTER, dueIn, settleTick, weekDoc, weekStart } from '../functions/games-settle.js';

const SETTLE = weekStart(V + 1) + 2 * 6e4;

test('what is due: the opening once the week began, the results once it is over, each once and none before the first week', () => {
  const at = weekStart(V) + SETTLE_AFTER;
  assert.deepEqual(dueIn(at - 1, {}), []);
  assert.deepEqual(dueIn(at, {}), [{ e: V, w: 'o' }]);
  assert.deepEqual(dueIn(at, { now: { o: '{}' } }), []);
  assert.deepEqual(dueIn(at + GAMES_WEEK, { last: { o: '{}' } }), [{ e: V, w: 'r' }, { e: V + 1, w: 'o' }]);
  assert.deepEqual(dueIn(at + GAMES_WEEK, { last: { o: '{}', r: '{}' }, now: { o: '{}' } }), []);
});

/* as much of Firestore as the job uses */
function fakeDb(cols) {
  const store = new Map(), snap = (p, d) => ({ id: p.split('/').pop(), exists: !!d, data: () => d, get: k => d && d[k] });
  const doc = p => ({ path: p, id: p.split('/').pop() });
  const q = (c, reg) => { const L = (cols[c] || []).filter(d => d.data.reg === reg).map(d => snap(c + '/' + d.id, d.data)); return { get: async () => ({ docs: L }), count: () => ({ get: async () => ({ data: () => ({ count: L.length }) }) }) }; };
  return { store, writes: 0, doc, collection: c => ({ where: (f, op, reg) => q(c, reg) }), getAll: async (...r) => r.map(x => snap(x.path, store.get(x.path))),
    async runTransaction(f) { return f({ get: async r => snap(r.path, store.get(r.path)), set: (r, d) => { this.writes++; store.set(r.path, { ...store.get(r.path), ...d }); } }); } };
}

test('the job: writes each part once, the largest region first, skips empty regions and goes on after a failure', async () => {
  const docs = ROWS().map(r => ({ id: r.id, data: { reg: 'cloudspine', j: JSON.stringify(r.n), rev: 1 } })), quiet = { error() {}, info() {} };
  const db = fakeDb({ nations: docs.concat({ id: 'zed', data: { reg: 'nowhere', j: '{}' } }) }), regions = ['meridian', 'nowhere', 'cloudspine'];
  assert.deepEqual((await settleTick(db, { regions, now: weekStart(V) + 1000, source: SRC, log: quiet })).done, {}, 'not before the last saves are in');
  let r = await settleTick(db, { regions, now: weekStart(V) + 2 * 6e4, source: SRC, log: quiet });
  assert.match(r.done.cloudspine, /^o53 /);
  const kept = db.store.get(weekDoc('cloudspine', V));
  assert.equal(JSON.parse(kept.o).h[0], 'bob');
  assert.equal(kept.r, undefined);
  /* the week goes on: the host leaves the region, and it still hosts */
  db.collection = (c => k => c(k))(fakeDb({ nations: docs.filter(d => d.id !== 'bob') }).collection);
  r = await settleTick(db, { regions, now: SETTLE, source: SRC, log: quiet });
  assert.match(r.done.cloudspine, /^r53 o54 /);
  const w = db.store.get(weekDoc('cloudspine', V));
  assert.equal(w.o, kept.o);
  assert.ok(JSON.parse(w.r).p.some(p => p[0] === 'cat'));
  assert.ok(!db.store.has(weekDoc('meridian', V)), 'no nations, nothing to settle');
  const n = db.writes;
  assert.deepEqual((await settleTick(db, { regions, now: SETTLE + 3e5, source: SRC, log: quiet })).done, {});
  assert.equal(db.writes, n, 'nothing is written twice');
});

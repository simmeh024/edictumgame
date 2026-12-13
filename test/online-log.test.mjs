// Who was online over the last day (functions/online-log.js, 13 Dec 2026): the front page's five-minute tick
// (functions/home-live.js) counts the players online as the admin portal's Online players page counts them, and keeps
// the last day's counts in onlineLog/day; the page reads them with its list (functions/admin.js onlinePlayers) and draws
// the last 24 hours whether or not anyone had it open. These checks run the count and the tick on a small stand-in for
// Firestore and keep the pieces wired; the chart is test/admin-online.test.mjs, the page in a portal
// test/admin-online-e2e.mjs.
//   node --test test/online-log.test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_ONLINE_MS, OL_DOC, OL_DAY, OL_KEEP, OL_MAX, onlineCount, olPairs, olAdd, olDay, onlineLogTick, onlineHistory } from '../functions/online-log.js';

const MIN = 60000, HR = 60 * MIN, T0 = Date.UTC(2026, 11, 13, 12);
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

/* a stand-in for Firestore: documents by path, and saveHealth as a list of {uid, t} the query filters */
function fakeDb(health = [], docs = new Map()) {
  const log = [];
  return {
    docs, log,
    doc: path => ({ get: async () => { log.push(['get', path]); return { exists: docs.has(path), data: () => docs.get(path) }; },
      set: async v => { log.push(['set', path]); docs.set(path, JSON.parse(JSON.stringify(v))); } }),
    collection: name => ({ where: (f, op, v) => ({ select: (...fs) => ({ get: async () => {
      log.push(['query', name, f, op, v.toMillis(), fs]);
      return { docs: health.filter(h => h.t > v.toMillis()).map(h => ({ get: k => h[k] })) };
    } }) }) }),
  };
}

test('the count: distinct players with a report in the last three minutes, the uid field alone', async () => {
  assert.equal(ADMIN_ONLINE_MS, 3 * MIN);
  const db = fakeDb([{ uid: 'a', t: T0 - MIN }, { uid: 'a', t: T0 - 2 * MIN }, { uid: 'b', t: T0 - 10000 }, { uid: '', t: T0 }, { uid: 'c', t: T0 - 4 * MIN }]);
  assert.equal(await onlineCount(db, T0), 2, 'two tabs of one player are one; a report without a player and an old one do not count');
  assert.deepEqual(db.log[0], ['query', 'saveHealth', 't', '>', T0 - 3 * MIN, ['uid']]);
});

test('the record: times and counts side by side, a day and an hour kept, junk dropped', () => {
  const plain = v => JSON.parse(JSON.stringify(v));
  let d = olAdd(null, T0, 5);
  assert.deepEqual(plain(d), { t: [T0], n: [5], at: T0 });
  d = olAdd(d, T0 + 5 * MIN, 7); d = olAdd(d, T0 + 5 * MIN, 8);
  assert.deepEqual(plain(d), { t: [T0, T0 + 5 * MIN], n: [5, 8], at: T0 + 5 * MIN }, 'the same moment twice is one count, the newer');
  d = olAdd(d, T0 + OL_KEEP + 6 * MIN, 9);
  assert.deepEqual(plain(d.t), [T0 + OL_KEEP + 6 * MIN], 'older than 25 hours is dropped');
  assert.equal(OL_KEEP, 25 * HR);
  let many = null;
  for (let i = 0; i < 500; i++) many = olAdd(many, T0 + i * MIN, i);
  assert.equal(many.t.length, OL_MAX, 'at most 400 kept'); assert.equal(many.t[0], T0 + 100 * MIN, 'the newest');
  assert.deepEqual(plain(olPairs({ t: [T0, 'x', T0 + 1, T0 + 2, T0 + 3, -5], n: [3, 1, -2, 1.5, 4] })), [[T0, 3], [T0 + 3, 4]], 'bad times and counts, and a time without a count');
  assert.deepEqual(plain(olPairs({ t: 'x' })), []); assert.deepEqual(plain(olPairs(null)), []);
  assert.deepEqual(plain(olAdd({ t: [T0], n: [2] }, T0 + MIN, -1)), { t: [T0], n: [2], at: T0 + MIN }, 'a bad count adds nothing');
});

test('the page\'s day: the last 24 hours, and when the counting began', () => {
  const d = { t: [T0 - 25 * HR + MIN, T0 - 23 * HR, T0 - MIN, T0 + MIN], n: [1, 2, 3, 4] };
  assert.deepEqual(JSON.parse(JSON.stringify(olDay(d, T0))), { t: [T0 - 23 * HR, T0 - MIN], n: [2, 3], from: T0 - 25 * HR + MIN });
  assert.equal(OL_DAY, 24 * HR);
  assert.deepEqual(JSON.parse(JSON.stringify(olDay(null, T0))), { t: [], n: [], from: 0 });
});

test('the tick counts and adds to the record; a failed count writes nothing', async () => {
  const db = fakeDb([{ uid: 'a', t: T0 - MIN }, { uid: 'b', t: T0 - MIN }]);
  assert.deepEqual(await onlineLogTick(db, { now: T0 }), { n: 2, kept: 1 });
  assert.deepEqual(await onlineLogTick(db, { now: T0 + 5 * MIN, count: async () => 6 }), { n: 6, kept: 2 });
  assert.deepEqual(db.docs.get(OL_DOC), { t: [T0, T0 + 5 * MIN], n: [2, 6], at: T0 + 5 * MIN });
  assert.equal(OL_DOC, 'onlineLog/day');
  const sets = db.log.filter(x => x[0] === 'set').length;
  await assert.rejects(onlineLogTick(db, { now: T0 + 10 * MIN, count: async () => { throw new Error('quota'); } }));
  assert.equal(db.log.filter(x => x[0] === 'set').length, sets, 'nothing written');
  assert.deepEqual(JSON.parse(JSON.stringify(await onlineHistory(db, T0 + 6 * MIN))), { t: [T0, T0 + 5 * MIN], n: [2, 6], from: T0 });
});

test('wired: the front page\'s tick counts, the Online players answer carries the day, the rules keep the record closed', () => {
  const hl = src('functions/home-live.js');
  assert.match(hl, /import \{ onlineLogTick \} from '\.\/online-log\.js';/);
  assert.match(hl, /try \{ await onlineLogTick\(getFirestore\(\)\); \}\s*catch \(err\) \{ logger\.error\('online count', err\); \}/, 'its own failure stops nothing else');
  assert.ok(hl.indexOf('onlineLogTick(getFirestore())') < hl.indexOf('await runHome('), 'before the front page\'s figures');
  const admin = src('functions/admin.js');
  assert.match(admin, /const ONLINE_MS = ADMIN_ONLINE_MS;/, 'the page and the count agree on who is online');
  const fn = admin.slice(admin.indexOf('async function onlinePlayers('), admin.indexOf('async function audit('));
  assert.match(fn, /onlineHist\(db, K, now\)\]\);/);
  assert.match(fn, /return \{ at: now, limited: qs\.size === 1000, hist, players:/);
  assert.match(admin, /if \(K\.hist && now - K\.histAt < HIST_MS\) return K\.hist;/, 'read once a minute per instance');
  assert.match(src('firestore.rules'), /match \/onlineLog\/\{doc\} \{ allow read, write: if false; \}/);
  assert.match(src('firestore.forbidden.rules'), /match \/onlineLog\/\{doc\}/);
});

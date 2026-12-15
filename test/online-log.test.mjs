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
import { ADMIN_ONLINE_MS, OL_DOC, OL_DAY, OL_KEEP, OL_MAX, OL_HOUR, OL_SPAN_MAX, OL_RAW_MAX, onlineCount, olPairs, olAdd, olDay, olSince, olDayStart, olDayPath, olDayMerge,
  olSpan, olSum, olHours, onlineLogTick, onlineHistory, onlineRange } from '../functions/online-log.js';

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
  assert.deepEqual(plain(d), { t: [T0], n: [5], at: T0, since: T0 });
  d = olAdd(d, T0 + 5 * MIN, 7); d = olAdd(d, T0 + 5 * MIN, 8);
  assert.deepEqual(plain(d), { t: [T0, T0 + 5 * MIN], n: [5, 8], at: T0 + 5 * MIN, since: T0 }, 'the same moment twice is one count, the newer');
  d = olAdd(d, T0 + OL_KEEP + 6 * MIN, 9);
  assert.deepEqual(plain(d.t), [T0 + OL_KEEP + 6 * MIN], 'older than 25 hours is dropped');
  assert.equal(d.since, T0, 'but when the counting began is kept');
  assert.equal(olAdd({ t: [T0 + HR], n: [2] }, T0 + 2 * HR, 3).since, T0 + HR, 'a record from before since was kept: its oldest count');
  assert.equal(OL_KEEP, 25 * HR);
  let many = null;
  for (let i = 0; i < 500; i++) many = olAdd(many, T0 + i * MIN, i);
  assert.equal(many.t.length, OL_MAX, 'at most 400 kept'); assert.equal(many.t[0], T0 + 100 * MIN, 'the newest');
  assert.deepEqual(plain(olPairs({ t: [T0, 'x', T0 + 1, T0 + 2, T0 + 3, -5], n: [3, 1, -2, 1.5, 4] })), [[T0, 3], [T0 + 3, 4]], 'bad times and counts, and a time without a count');
  assert.deepEqual(plain(olPairs({ t: 'x' })), []); assert.deepEqual(plain(olPairs(null)), []);
  assert.deepEqual(plain(olAdd({ t: [T0], n: [2] }, T0 + MIN, -1)), { t: [T0], n: [2], at: T0 + MIN, since: T0 }, 'a bad count adds nothing');
  assert.deepEqual(plain(olAdd(null, T0, -1)), { t: [], n: [], at: T0 }, 'nothing counted: no since');
  assert.equal(olSince({ since: T0 - HR, t: [T0], n: [1] }), T0 - HR); assert.equal(olSince({ since: 'x', t: [T0], n: [1] }), T0); assert.equal(olSince(null), 0);
});

test('the page\'s day: the last 24 hours, and when the counting began', () => {
  const d = { t: [T0 - 25 * HR + MIN, T0 - 23 * HR, T0 - MIN, T0 + MIN], n: [1, 2, 3, 4] };
  assert.deepEqual(JSON.parse(JSON.stringify(olDay(d, T0))), { t: [T0 - 23 * HR, T0 - MIN], n: [2, 3], from: T0 - 25 * HR + MIN });
  assert.equal(OL_DAY, 24 * HR);
  assert.deepEqual(JSON.parse(JSON.stringify(olDay(null, T0))), { t: [], n: [], from: 0 });
  assert.equal(olDay({ ...d, since: T0 - 30 * HR }, T0).from, T0 - 30 * HR, 'since, once the record keeps it');
});

test('the tick counts and adds to the record; a failed count writes nothing', async () => {
  const db = fakeDb([{ uid: 'a', t: T0 - MIN }, { uid: 'b', t: T0 - MIN }]);
  assert.deepEqual(await onlineLogTick(db, { now: T0 }), { n: 2, kept: 1 });
  assert.deepEqual(await onlineLogTick(db, { now: T0 + 5 * MIN, count: async () => 6 }), { n: 6, kept: 2 });
  assert.deepEqual(db.docs.get(OL_DOC), { t: [T0, T0 + 5 * MIN], n: [2, 6], at: T0 + 5 * MIN, since: T0 });
  assert.deepEqual(db.docs.get('onlineLog/d2026-12-13'), { day: '2026-12-13', t: [T0, T0 + 5 * MIN], n: [2, 6] }, 'the day\'s own record');
  assert.equal(OL_DOC, 'onlineLog/day');
  const sets = db.log.filter(x => x[0] === 'set').length;
  await assert.rejects(onlineLogTick(db, { now: T0 + 10 * MIN, count: async () => { throw new Error('quota'); } }));
  assert.equal(db.log.filter(x => x[0] === 'set').length, sets, 'nothing written');
  assert.deepEqual(JSON.parse(JSON.stringify(await onlineHistory(db, T0 + 6 * MIN))), { t: [T0, T0 + 5 * MIN], n: [2, 6], from: T0 });
});

test('each day is kept for good: the tick writes its day, and a day\'s first count completes the day before', async () => {
  const D = Date.UTC(2026, 11, 14), plain = v => JSON.parse(JSON.stringify(v));
  assert.equal(olDayStart(D + 5 * HR), D); assert.equal(olDayStart(D), D); assert.equal(olDayStart(D - 1), D - OL_DAY);
  assert.equal(olDayPath(D + 23 * HR), 'onlineLog/d2026-12-14'); assert.equal(olDayPath(D - 1), 'onlineLog/d2026-12-13');
  /* deployed at 01:00 with the rolling record holding a day already, none of it in the day records */
  const roll = { t: [], n: [] };
  for (let a = D - 20 * HR; a < D + HR; a += 5 * MIN) { roll.t.push(a); roll.n.push(3); }
  const db = fakeDb([], new Map([[OL_DOC, roll]]));
  await onlineLogTick(db, { now: D + HR, count: async () => 4 });
  const y = db.docs.get('onlineLog/d2026-12-13'), t = db.docs.get('onlineLog/d2026-12-14');
  assert.equal(y.day, '2026-12-13'); assert.equal(y.t.length, 20 * 12, 'the day before, from the rolling record');
  assert.ok(y.t.every(a => a >= D - OL_DAY && a < D));
  assert.equal(t.t.length, 12 + 1, 'today so far, with the new count'); assert.equal(t.n.at(-1), 4);
  /* the next tick: today's record only */
  db.log.length = 0;
  await onlineLogTick(db, { now: D + HR + 5 * MIN, count: async () => 5 });
  assert.deepEqual(db.log.filter(x => x[0] === 'set').map(x => x[1]), [OL_DOC, 'onlineLog/d2026-12-14']);
  assert.equal(db.docs.get('onlineLog/d2026-12-14').t.length, 14);
  /* a merge keeps what the day record had that the rolling one no longer has, and only that day */
  const m = olDayMerge({ t: [D + MIN, D - MIN], n: [1, 9] }, { t: [D + 2 * MIN, D + OL_DAY], n: [2, 7] }, D + HR);
  assert.deepEqual(plain(m), { day: '2026-12-14', t: [D + MIN, D + 2 * MIN], n: [1, 2] });
});

test('the history: a span\'s counts, every one up to four days, by the hour beyond, and a span to compare with', async () => {
  const D = Date.UTC(2026, 11, 10), now = D + 5 * OL_DAY + 12 * HR, docs = new Map();
  /* five whole days and a half, one count every five minutes: the hour of the day, so the figures are easy to know */
  for (let d = D; d < now; d += OL_DAY) {
    const r = { t: [], n: [] };
    for (let a = d; a < Math.min(d + OL_DAY, now); a += 5 * MIN) { r.t.push(a); r.n.push(new Date(a).getUTCHours()); }
    docs.set(olDayPath(d), r);
  }
  docs.set(OL_DOC, { t: [now - 5 * MIN], n: [11], at: now - 5 * MIN, since: D });
  const db = fakeDb([], docs);
  const day = await onlineRange(db, { from: now - OL_DAY, to: now }, now);
  assert.equal(day.step, 0, 'a day: every count'); assert.equal(day.since, D); assert.equal(day.t.length, 288);
  assert.equal(day.t[0], now - OL_DAY); assert.equal(day.t.at(-1), now - 5 * MIN);
  assert.deepEqual(day.sum, { c: 288, avg: 11.5, hi: 23, hiT: now - 12 * HR - 5 * MIN, lo: 0 }, 'the mean of the hours 0 to 23; the highest, its latest time');
  const wk = await onlineRange(db, { from: D, to: now, pf: D - 5 * OL_DAY, pt: D }, now);
  assert.equal(wk.step, OL_HOUR, 'five days and more: by the hour');
  assert.equal(wk.t.length, 5 * 24 + 12); assert.equal(wk.t[0], D); assert.equal(wk.t[1] - wk.t[0], OL_HOUR);
  assert.deepEqual([wk.n[3], wk.hi[3], wk.lo[3], wk.c[3]], [3, 3, 3, 12]);
  assert.equal(wk.sum.c, 5 * 288 + 144);
  assert.deepEqual(wk.prev, { c: 0, from: D - 5 * OL_DAY, to: D }, 'nothing counted before: nothing to compare');
  /* the days before the counting began are not read */
  db.log.length = 0;
  await onlineRange(db, { from: D - 3 * OL_DAY, to: D + HR }, now);
  assert.deepEqual(db.log.filter(x => x[0] === 'get').map(x => x[1]).sort(), [OL_DOC, olDayPath(D)].sort());
  const cmp = await onlineRange(db, { from: D + OL_DAY, to: D + 2 * OL_DAY, pf: D, pt: D + OL_DAY }, now);
  assert.equal(cmp.prev.c, 288); assert.equal(cmp.prev.avg, 11.5);
  /* the span is checked: ends no later than now, at most 62 days, a span at all */
  assert.equal(OL_SPAN_MAX, 62 * OL_DAY); assert.equal(OL_RAW_MAX, 4 * OL_DAY);
  assert.deepEqual(olSpan(1000, 5000, 3000), { from: 1000, to: 3000 });
  assert.deepEqual(olSpan(1, 100 * OL_DAY, 200 * OL_DAY), { from: 100 * OL_DAY - OL_SPAN_MAX, to: 100 * OL_DAY });
  for (const [f, t] of [[5, 5], [5, 4], ['x', 5], [0, 5], [-5, 5], [null, null]]) assert.equal(olSpan(f, t, 1e13), null, `${f}..${t}`);
  assert.equal(await onlineRange(db, { from: 'x', to: now }, now), null);
  const fut = await onlineRange(db, { from: now + HR, to: now + 2 * HR }, now);
  assert.equal(fut.sum.c, 0, 'a span still to come: nothing');
  /* the rolling record fills in the last counts (the day record of a deploy's first minutes) */
  const fresh = fakeDb([], new Map([[OL_DOC, { t: [now - 10 * MIN, now - 5 * MIN], n: [4, 6], since: now - 10 * MIN }]]));
  const f2 = await onlineRange(fresh, { from: now - OL_DAY, to: now }, now);
  assert.deepEqual([...f2.n], [4, 6]); assert.equal(f2.since, now - 10 * MIN);
  assert.deepEqual(olSum([]), { c: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(olHours([[HR + 1, 2], [HR + 2, 4], [3 * HR, 1]]))), { t: [HR, 3 * HR], n: [3, 1], hi: [4, 1], lo: [2, 1], c: [2, 1] });
});

test('the history\'s reads: a settled day once per instance, the rest once a minute', async () => {
  const D = Date.UTC(2026, 11, 10), now = D + 3 * OL_DAY + HR, cache = new Map();
  const db = fakeDb([], new Map([[OL_DOC, { t: [now - MIN], n: [1], since: D }], [olDayPath(D), { t: [D + HR], n: [2] }]]));
  const gets = () => db.log.filter(x => x[0] === 'get').map(x => x[1]);
  await onlineRange(db, { from: D, to: now }, now, cache, 60000);
  assert.equal(gets().length, 5, 'the rolling record and four days');
  db.log.length = 0;
  await onlineRange(db, { from: D, to: now }, now + 30000, cache, 60000);
  assert.deepEqual(gets(), [], 'half a minute later: nothing read');
  await onlineRange(db, { from: D, to: now }, now + 2 * MIN, cache, 60000);
  assert.deepEqual(gets().sort(), [OL_DOC, olDayPath(now)].sort(), 'later: today and the rolling record; the settled days stay');
  db.log.length = 0;
  await onlineRange(db, { from: D, to: now }, now + 3 * MIN, cache, 0);
  assert.deepEqual(gets().sort(), [OL_DOC, olDayPath(now)].sort(), 'on the emulator (no wait): the same');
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
  assert.match(admin, /if \(d\.op === 'onlineRange'\) return onlineSpan\(db, d\);/, 'the history is an admin\'s read');
  assert.ok(admin.indexOf("d.op === 'onlineRange'") > admin.indexOf("throw new HttpsError('permission-denied', 'Only Edictum admins can use the console.')"), 'after the check that the caller is an admin');
  assert.match(admin, /onlineRange\(db, \{ from: d\.from, to: d\.to, pf: d\.pf, pt: d\.pt \}, Date\.now\(\), kept\(db\)\.olDays, HIST_MS\)/);
  assert.match(src('functions/home-live.js'), /onlineLogTick/);
  assert.match(admin, /if \(K\.hist && now - K\.histAt < HIST_MS\) return K\.hist;/, 'read once a minute per instance');
  assert.match(src('firestore.rules'), /match \/onlineLog\/\{doc\} \{ allow read, write: if false; \}/);
  assert.match(src('firestore.forbidden.rules'), /match \/onlineLog\/\{doc\}/);
});

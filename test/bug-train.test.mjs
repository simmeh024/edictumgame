// The bug desk's train (scripts/bug-train.mjs, docs/bug-desk.md part 4): after a deploy, tickets On train whose pull
// request went live are Resolved and their players told; a failed deploy marks them Error, not deployed for the staff
// and tells the player a new time only when it moved; Resolved tickets close after five days, unanswered Waiting for
// player after seven. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trainPlan, housePlan, runBugTrain, inCommit, prOfHead, waitDays, utc, DAY, HOUR, CLOSED_WAIT } from '../scripts/bug-train.mjs';

const T0 = Date.UTC(2026, 11, 11, 17, 30);           /* 17:30 UTC: the next train is 18:00 */

/* a database in memory, enough for runBugTrain: where-in queries, docs, getAll and batches */
function fakeDb(docs) {
  const store = new Map(Object.entries(docs)), writes = [];
  let auto = 0;
  const ref = path => ({ path, id: path.split('/').pop(), get: async () => ({ id: path.split('/').pop(), exists: store.has(path), data: () => store.get(path) }) });
  return {
    store, writes,
    collection: name => ({
      where: (f, op, vals) => ({ limit: () => ({ get: async () => ({ docs: [...store].filter(([p, d]) => p.startsWith(name + '/') && p.split('/').length === 2 && vals.includes(d[f])).map(([p, d]) => ({ id: p.split('/')[1], data: () => d })) }) }) }),
      doc: () => ref(name + '/a' + (++auto)),
    }),
    doc: ref,
    getAll: async (...refs) => Promise.all(refs.map(r => r.get())),
    batch: () => { const ops = []; return { set: (r, d, o) => ops.push(['set', r.path, d, o]), update: (r, d) => ops.push(['update', r.path, d]),
      commit: async () => { for (const [k, p, d, o] of ops) { writes.push([k, p, d]); store.set(p, k === 'update' || (o && o.merge) ? { ...(store.get(p) || {}), ...d } : d); } } }; },
  };
}
const under = (db, prefix) => [...db.store].filter(([p]) => p.startsWith(prefix)).map(([, d]) => d);

test('after a deploy that went live: the tickets whose pull request is in it are Resolved, the others wait', () => {
  const head = T0 - HOUR;
  const plan = trainPlan([{ id: 'A', st: 'train', pm: head - 1, eta: T0 }, { id: 'B', st: 'train', pm: head + 60e3, eta: T0 + 6 * HOUR },
    { id: 'C', st: 'progress', pm: head - 1 }, { id: 'D', st: 'train' }], { ok: true, headT: head, now: T0 });
  assert.deepEqual(plan, [{ id: 'A', do: 'resolve' }], 'B was merged after the commit that went live; D has no merge time');
});

/* the real case: pull request #1276, a hotfix, merged by commit 179e206c at 15:11:48 UTC on 22 December 2026. GitHub gave
   15:11:49 as the time of the merge, so its own deploy left VIT-LPG31 On train */
const HOTFIX = { pr: 1276, pm: 1797952309000 }, ITS_COMMIT = { headT: 1797952308000, pr: 1276 };

test('a deploy started by a merge resolves that pull request’s ticket, though GitHub times the merge a second after its commit', () => {
  const t = { id: 'VIT-LPG31', st: 'train', eta: 1797953233515, ...HOTFIX }, at = { now: 1797952508000 };
  assert.deepEqual(trainPlan([t], { ok: true, ...ITS_COMMIT, ...at }), [{ id: 'VIT-LPG31', do: 'resolve' }]);
  assert.deepEqual(housePlan([t], { ...at, last: { ok: true, ...ITS_COMMIT } }), [{ id: 'VIT-LPG31', do: 'resolve' }], 'the tidying too, when the ticket came after the deploy');
  assert.equal(trainPlan([t], { ok: false, ...ITS_COMMIT, ...at })[0].do, 'error', 'and its failed deploy shows as an error');
});

test('a pull request merged after the live commit waits, however close behind it came', () => {
  const next = { id: 'N', st: 'train', eta: T0, pr: 1277 };
  for (const s of [1, 2, 30, 3600]) assert.deepEqual(trainPlan([{ ...next, pm: ITS_COMMIT.headT + s * 1000 }], { ok: true, ...ITS_COMMIT, now: T0 }), [], s + ' s after');
  assert.equal(inCommit(ITS_COMMIT, 1277, ITS_COMMIT.headT), true, 'merged by then: in it');
  assert.equal(inCommit(ITS_COMMIT, 1276, 0), false, 'never merged');
  assert.equal(inCommit({ headT: ITS_COMMIT.headT }, 1276, HOTFIX.pm), false, 'a commit that names no pull request goes by its time');
  assert.equal(inCommit({ headT: ITS_COMMIT.headT, pr: 0 }, 0, HOTFIX.pm), false, 'nor does a ticket with none linked match it');
  assert.equal(inCommit(null, 1276, HOTFIX.pm), false);
});

test('the pull request a commit merged, from GitHub’s own line only', () => {
  assert.equal(prOfHead('Merge pull request #1276 from simmeh024/moon-colony-kept'), 1276);
  for (const s of ['Merge main (#1275) into moon-colony-kept', 'The dark suite counts calls from when the switch is off again (#839)', 'Revert "Merge pull request #1276 from simmeh024/moon-colony-kept"', '', undefined]) assert.equal(prOfHead(s), 0, String(s));
});

test('after a failed deploy: Error, not deployed, and a new time only when it moved', () => {
  const head = T0 - HOUR, next = Date.UTC(2026, 11, 11, 18);
  const plan = trainPlan([{ id: 'A', st: 'train', pm: head - 1, eta: Date.UTC(2026, 11, 11, 12) }, { id: 'B', st: 'train', pm: head - 1, eta: next }],
    { ok: false, headT: head, now: T0 });
  assert.deepEqual(plan, [{ id: 'A', do: 'error', eta: next, tell: true }, { id: 'B', do: 'error', eta: next, tell: false }]);
  assert.deepEqual(trainPlan([{ id: 'A', st: 'train', pm: 1, eta: 5 }], { ok: false, headT: head, now: T0, slots: [] }), [{ id: 'A', do: 'error', eta: 5, tell: false }],
    'with the train off there is no next time to give');
});

test('the tidying: Resolved closes after five days, Waiting for player after seven unanswered, a train already live resolves', () => {
  const t = { t: T0 - 30 * DAY };
  const plan = housePlan([
    { ...t, id: 'R5', st: 'fixed', ut: T0 - 5 * DAY }, { ...t, id: 'R4', st: 'fixed', ut: T0 - 4 * DAY },
    { ...t, id: 'W7', st: 'waiting', ut: T0 - 7 * DAY }, { ...t, id: 'W7r', st: 'waiting', ut: T0 - 8 * DAY, responseAt: T0 - DAY },
    { ...t, id: 'W6', st: 'waiting', ut: T0 - 6 * DAY }, { ...t, id: 'TR', st: 'train', pm: T0 - 2 * HOUR }, { ...t, id: 'TR2', st: 'train', pm: T0 }],
    { now: T0, last: { ok: true, headT: T0 - HOUR } });
  assert.deepEqual(plan, [{ id: 'R5', do: 'close', why: 'resolved' }, { id: 'W7', do: 'close', why: 'waiting' }, { id: 'TR', do: 'resolve' }]);
  assert.deepEqual(housePlan([{ id: 'W3', st: 'waiting', ut: T0 - 3 * DAY }], { now: T0, cfg: { w: 3 } }), [{ id: 'W3', do: 'close', why: 'waiting' }], 'the admins’ days');
  assert.equal(waitDays({ w: 0 }), 7); assert.equal(waitDays({ w: 61 }), 7); assert.equal(waitDays({ w: 2.5 }), 7); assert.equal(waitDays(null), 7);
  assert.equal(utc(Date.UTC(2026, 11, 11, 18)), '18:00 UTC on 11 Dec');
});

test('a deploy that went live: Resolved, a letter, a line on the conversation and the staff log, the known bug, deskTrain/last', async () => {
  const head = T0 - HOUR;
  const db = fakeDb({
    'bugs/VIT-AAAAA': { by: 'dave', ti: 'Map blank', st: 'train', pm: head - 5, eta: T0, kid: 'VIT-AAAAA', t: T0 - DAY },
    'bugs/VIT-BBBBB': { by: 'erin', ti: 'Later', st: 'train', pm: head + 5, eta: T0 + 6 * HOUR, t: T0 - DAY },
    'bugStaff/VIT-AAAAA': { dep: 'err', log: [{ k: 'e', by: 'adm', x: 'put it on the train', t: 1 }] },
    'known/VIT-AAAAA': { ti: 'Blank map', st: 'inv' },
  });
  const r = await runBugTrain(db, { now: T0, deploy: { ok: true, headT: head, sha: 'abc', run: 'https://x/run/1' } });
  assert.deepEqual(r.resolved, ['VIT-AAAAA']);
  const a = db.store.get('bugs/VIT-AAAAA');
  assert.equal(a.st, 'fixed'); assert.equal(a.uby, 'train'); assert.equal(a.ut, T0);
  assert.equal(db.store.get('bugs/VIT-BBBBB').st, 'train', 'merged after the deployed commit: waits for the next train');
  const letters = under(db, 'bugLetters/dave/items/');
  assert.equal(letters.length, 1); assert.equal(letters[0].kind, 'live'); assert.equal(letters[0].st, 'fixed'); assert.equal(letters[0].report, 'VIT-AAAAA');
  assert.deepEqual(under(db, 'bugLetters/erin/'), []);
  assert.match(under(db, 'bugThreads/VIT-AAAAA/items/')[0].x, /Resolved\. The fix is in the game/);
  const st = db.store.get('bugStaff/VIT-AAAAA');
  assert.equal(st.dep, '', 'an earlier Error, not deployed is cleared');
  assert.equal(st.log.length, 2); assert.match(st.log[1].x, /went live/); assert.equal(st.log[1].by, 'train');
  assert.equal(db.store.get('known/VIT-AAAAA').st, 'fixed');
  assert.deepEqual(db.store.get('deskTrain/last'), { ok: true, headT: head, pr: 0, sha: 'abc', run: 'https://x/run/1', t: T0 });
});

test('a hotfix’s own deploy: its ticket is Resolved by Fixed by, the ticket of the next merge waits, and the live pull request is kept', async () => {
  const db = fakeDb({
    'bugs/VIT-LPG31': { by: 'dave', ti: 'My Lunar Colony disappeared', st: 'train', pm: HOTFIX.pm, eta: 1797953233515, t: T0 },
    'bugs/VIT-NEXT1': { by: 'erin', ti: 'Later', st: 'train', pm: HOTFIX.pm, eta: 1797953233515, t: T0 },
    'bugStaff/VIT-LPG31': { pr: 1276, own: 'staff1', log: [{ k: 'e', by: 'github', x: 'on the train', t: 1 }] },
    'bugStaff/VIT-NEXT1': { pr: 1277 },
  });
  const r = await runBugTrain(db, { now: 1797952508000, deploy: { ok: true, ...ITS_COMMIT, sha: '179e206c' } });
  assert.deepEqual(r.resolved, ['VIT-LPG31']);
  assert.equal(db.store.get('bugs/VIT-LPG31').st, 'fixed'); assert.equal(db.store.get('bugs/VIT-NEXT1').st, 'train');
  assert.deepEqual(under(db, 'bugLetters/dave/items/').map(l => l.kind), ['live'], 'and the player gets the letter');
  assert.equal(db.store.get('bugStaff/VIT-LPG31').own, 'staff1'); assert.equal(db.store.get('bugStaff/VIT-LPG31').log.length, 2);
  assert.equal(db.store.get('deskTrain/last').pr, 1276);
  /* the ticket put On train only after that deploy: the tidying finds it by the pull request kept */
  db.store.set('bugs/VIT-LATE1', { by: 'finn', ti: 'Same fix', st: 'train', pm: HOTFIX.pm, t: T0 }); db.store.set('bugStaff/VIT-LATE1', { pr: 1276 });
  assert.deepEqual((await runBugTrain(db, { now: 1797952600000 })).resolved, ['VIT-LATE1']);
  assert.equal(db.store.get('bugs/VIT-NEXT1').st, 'train');
});

test('a failed deploy: the staff see the error, the player hears of the new time once', async () => {
  const head = T0 - HOUR, next = Date.UTC(2026, 11, 11, 18);
  const db = fakeDb({ 'bugs/VIT-AAAAA': { by: 'dave', ti: 'Map blank', st: 'train', pm: head - 5, eta: Date.UTC(2026, 11, 11, 12), t: T0 - DAY } });
  const r = await runBugTrain(db, { now: T0, deploy: { ok: false, headT: head, run: 'https://x/run/2' } });
  assert.deepEqual([r.errors, r.told, r.resolved], [['VIT-AAAAA'], ['VIT-AAAAA'], []]);
  assert.equal(db.store.get('bugs/VIT-AAAAA').st, 'train', 'the player keeps On train');
  assert.equal(db.store.get('bugs/VIT-AAAAA').eta, next);
  const st = db.store.get('bugStaff/VIT-AAAAA');
  assert.equal(st.dep, 'err'); assert.equal(st.depRun, 'https://x/run/2'); assert.match(st.log[0].x, /failed.*18:00 UTC/);
  const l = under(db, 'bugLetters/dave/items/');
  assert.equal(l.length, 1); assert.equal(l[0].kind, 'eta'); assert.equal(l[0].eta, next); assert.equal(l[0].st, 'train');
  assert.equal(db.store.has('deskTrain/last'), false, 'a failed deploy is not the newest that went live');
  await runBugTrain(db, { now: T0 + 60e3, deploy: { ok: false, headT: head } });
  assert.equal(under(db, 'bugLetters/dave/items/').length, 1, 'failing again for the same train sends no second letter');
});

test('the tidying writes: closes, with a letter only to the player who never answered', async () => {
  const db = fakeDb({
    'bugs/VIT-FIXED': { by: 'dave', ti: 'Old fix', st: 'fixed', ut: T0 - 6 * DAY, t: T0 - 9 * DAY },
    'bugs/VIT-WAITS': { by: 'erin', ti: 'Which browser?', st: 'waiting', ut: T0 - 8 * DAY, t: T0 - 9 * DAY, note: 'Which browser?' },
    'deskConfig/sla': { w: 7 },
  });
  const r = await runBugTrain(db, { now: T0, house: true });
  assert.deepEqual(r.closed.sort(), ['VIT-FIXED', 'VIT-WAITS']);
  assert.equal(db.store.get('bugs/VIT-FIXED').st, 'closed');
  assert.deepEqual(under(db, 'bugLetters/dave/'), [], 'a Resolved ticket closes quietly');
  assert.equal(db.store.get('bugs/VIT-WAITS').note, CLOSED_WAIT);
  assert.equal(under(db, 'bugLetters/erin/items/')[0].x, CLOSED_WAIT);
  assert.match(db.store.get('bugStaff/VIT-WAITS').log[0].x, /no answer from the player in 7 days/);
});

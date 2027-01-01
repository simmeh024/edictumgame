// Observing a nation with its player's permission (1 January 2027, docs/observe.md): the server's part, functions/looks.js,
// run against a small database kept in memory. Who may ask, what the player's answer does, when it ends, and that every
// look is checked again. The rules are in test/observe-rules.test.mjs, the pages in test/observe-look-e2e.mjs.
// Run with: node --test test/observe-permission.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { looks, lookState, lookForget, isLookOp, LOOK_OPS, LOOK_DAYS, LOOK_ASKS, LOOK_ROW } from '../functions/looks.js';

const DAY = 86400000, read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/* documents by path; what the ops use of Firestore, and nothing more */
function fakeDb(start = {}) {
  const D = new Map(Object.entries(start));let seq = 0;
  const snap = p => { const v = D.get(p);return { exists: v !== undefined, id: p.split('/').pop(), ref: ref(p), data: () => v && { ...v }, get: k => v && v[k] }; };
  const plain = (cur, w) => { const o = { ...cur };for (const [k, v] of Object.entries(w)) o[k] = v && typeof v === 'object' && v.constructor && /Increment/.test(v.constructor.name) ? (o[k] || 0) + (v.operand ?? 1) : v;return o; };
  const ref = p => ({ path: p, id: p.split('/').pop(), get: async () => snap(p), update: async w => { assert.ok(D.has(p), 'updates what is there');D.set(p, plain(D.get(p), w)); } });
  const tx = { get: async r => snap(r.path), getAll: async (...r) => r.map(x => snap(x.path)), set: (r, v) => D.set(r.path, { ...v }), create: (r, v) => { assert.ok(!D.has(r.path));D.set(r.path, { ...v }); } };
  return { D, doc: ref, getAll: async (...r) => r.map(x => snap(x.path)), runTransaction: f => f(tx),
    collection: c => ({ doc: id => ref(c + '/' + (id || 'auto' + ++seq)), where: (k, op, v) => ({ get: async () => ({ docs: [...D].filter(([p, d]) => p.startsWith(c + '/') && d[k] === v).map(([p]) => snap(p)) }) }) }),
    batch: () => { const ds = [];return { delete: r => ds.push(r.path), commit: async () => ds.forEach(p => D.delete(p)) }; } };
}
const base = () => fakeDb({ 'mentors/men': { nm: 'Guidia', t: 1 }, 'summaries/men': { name: 'Guidia', reg: 'aurelia' }, 'summaries/amb': { name: 'Envoya', reg: 'aurelia' },
  'summaries/mod': { name: 'Orderia', reg: 'aurelia' }, 'summaries/p1': { name: 'Playeria', reg: 'borealis' }, 'summaries/p2': { name: 'Otheria', reg: 'aurelia' } });
const MEN = { uid: 'men' }, AMB = { uid: 'amb', amb: true }, MOD = { uid: 'mod', mod: true }, P1 = { uid: 'p1' }, P2 = { uid: 'p2' };
const no = (p, code) => assert.rejects(p, e => { assert.equal((e.details && e.details.code) || e.code, code, e.message);return true; });
const bells = (db, uid) => [...db.D].filter(([p]) => p.startsWith('mentions/' + uid + '/m/')).map(([, v]) => v);

test('a mentor, an ambassador and a moderator may ask; a player may not', async () => {
  const db = base();
  for (const w of [MEN, AMB, MOD]) { const r = await looks(db, w, { op: 'lookAsk', to: 'p1' });assert.equal(r.st, 'ask');assert.equal(r.id, w.uid + '~p1'); }
  assert.deepEqual(['men', 'amb', 'mod'].map(u => db.D.get(`looks/${u}~p1`).r), ['mentor', 'amb', 'mod']);
  assert.equal(db.D.get('looks/men~p1').nm, 'Guidia');assert.equal(db.D.get('looks/men~p1').tnm, 'Playeria');
  await no(looks(db, P2, { op: 'lookAsk', to: 'p1' }), 'mt_mentor_only');
  db.D.set('bans/men', { t: 1 });await no(looks(db, MEN, { op: 'lookAsk', to: 'p2' }), 'banned');
});

test('a request waits once, and nobody asks oneself, a computer nation or a nation that is gone', async () => {
  const db = base(), a = await looks(db, MEN, { op: 'lookAsk', to: 'p1' }), b = await looks(db, MEN, { op: 'lookAsk', to: 'p1' });
  assert.equal(b.already, true);assert.equal(b.t, a.t);
  await no(looks(db, MEN, { op: 'lookAsk', to: 'men' }), 'invalid-argument');await no(looks(db, MEN, { op: 'lookAsk', to: 'a/b' }), 'invalid-argument');
  for (const to of ['npc-vellmark', 'nobody']) await no(looks(db, MEN, { op: 'lookAsk', to }), 'look_gone');
});

test('a no stops only that request: they can ask again at once (the owner, 1 January 2027)', async () => {
  const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });
  const r = await looks(db, P1, { op: 'lookAnswer', by: 'men', ok: false });assert.equal(r.st, 'no');
  await no(looks(db, MEN, { op: 'lookOpen', to: 'p1' }), 'look_none');
  assert.match(bells(db, 'men')[0].x, /Playeria said no/);
  const again = await looks(db, MEN, { op: 'lookAsk', to: 'p1' });assert.equal(again.st, 'ask');assert.ok(!again.already);
});

test('a yes opens it for a day or a week, without the secret parts unless they were allowed', async () => {
  for (const [days, sec] of [[1, undefined], [7, true], [1, 'yes']]) {
    const db = base();await looks(db, AMB, { op: 'lookAsk', to: 'p1' });const t = Date.now();
    await looks(db, P1, { op: 'lookAnswer', by: 'amb', ok: true, days, sec });
    const r = await looks(db, AMB, { op: 'lookOpen', to: 'p1' });
    assert.equal(r.st, 'yes');assert.equal(r.sec, sec === true, 'only a plain true opens them');assert.equal(r.reg, 'borealis');
    assert.ok(Math.abs(r.until - t - days * DAY) < 5000);
    const v = db.D.get('looks/amb~p1');assert.ok(v.last >= t);
    assert.match(bells(db, 'amb')[0].x, days === 1 ? /for a day/ : /for a week/);assert.equal(bells(db, 'amb')[0].hr, 'p1');
  }
  const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });
  for (const days of [0, 2, 30, '7', undefined]) await no(looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days }), 'invalid-argument');
  assert.deepEqual(LOOK_DAYS, [1, 7]);
});

test('only the player asked can answer, and only while it waits', async () => {
  const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });
  await no(looks(db, P2, { op: 'lookAnswer', by: 'men', ok: true, days: 7 }), 'look_closed');
  await no(looks(db, MEN, { op: 'lookAnswer', by: 'men', ok: true, days: 7 }), 'invalid-argument');
  await looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days: 1 });
  await no(looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days: 7, sec: true }), 'look_closed');
});

test('either of the two ends it, and nobody else', async () => {
  const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });await looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days: 7 });
  await no(looks(db, P2, { op: 'lookEnd', id: 'men~p1' }), 'invalid-argument');
  const r = await looks(db, P1, { op: 'lookEnd', id: 'men~p1' });assert.equal(r.st, 'end');assert.equal(db.D.get('looks/men~p1').eb, 'p1');
  await no(looks(db, MEN, { op: 'lookOpen', to: 'p1' }), 'look_none');assert.match(bells(db, 'men').pop().x, /ended your permission/);
  await looks(db, MEN, { op: 'lookAsk', to: 'p1' });const back = await looks(db, MEN, { op: 'lookEnd', id: 'men~p1' });
  assert.equal(back.st, 'end');await no(looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days: 1 }), 'look_closed');
});

test('every look is checked again: the time, the role, a ban and a block', async () => {
  const ready = async () => { const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });await looks(db, P1, { op: 'lookAnswer', by: 'men', ok: true, days: 1 });await looks(db, MEN, { op: 'lookOpen', to: 'p1', still: true });return db; };
  let db = await ready();Object.assign(db.D.get('looks/men~p1'), { until: Date.now() - 1 });await no(looks(db, MEN, { op: 'lookOpen', to: 'p1' }), 'look_none');
  db = await ready();db.D.delete('mentors/men');await no(looks(db, MEN, { op: 'lookOpen', to: 'p1', still: true }), 'mt_mentor_only');
  db = await ready();db.D.set('bans/men', { t: 1 });await no(looks(db, MEN, { op: 'lookOpen', to: 'p1', still: true }), 'banned');
  db = await ready();db.D.set('lblock/p1~men', { b: 'p1', x: 'men' });await no(looks(db, MEN, { op: 'lookOpen', to: 'p1', still: true }), 'look_blocked');
  await no(looks(db, MEN, { op: 'lookAsk', to: 'p1' }).then(r => { if (r.already) throw Object.assign(new Error('still allowed'), { code: 'already' }); }), 'already');
});

test('what stops a letter stops a request, and there are ten a day', async () => {
  const db = base();db.D.set('lblock/p1~men', { b: 'p1', x: 'men' });await no(looks(db, MEN, { op: 'lookAsk', to: 'p1' }), 'look_blocked');
  db.D.set('lpair/men~p2', { by: 'men', to: 'p2', u: LOOK_ROW });await no(looks(db, MEN, { op: 'lookAsk', to: 'p2' }), 'look_row');
  const d2 = base();for (let i = 0; i <= LOOK_ASKS; i++) d2.D.set('summaries/n' + i, { name: 'N' + i, reg: 'aurelia' });
  for (let i = 0; i < LOOK_ASKS; i++) await looks(d2, MEN, { op: 'lookAsk', to: 'n' + i });
  await no(looks(d2, MEN, { op: 'lookAsk', to: 'n' + LOOK_ASKS }), 'look_day');
  d2.D.set('lookDay/men', { d: Math.floor(Date.now() / DAY) - 1, n: LOOK_ASKS });
  assert.equal((await looks(d2, MEN, { op: 'lookAsk', to: 'n' + LOOK_ASKS })).st, 'ask', 'a new day counts again');
});

test('an account that closes takes its requests and permissions with it', async () => {
  const db = base();await looks(db, MEN, { op: 'lookAsk', to: 'p1' });await looks(db, AMB, { op: 'lookAsk', to: 'p1' });await looks(db, MEN, { op: 'lookAsk', to: 'p2' });
  await lookForget(db, 'p1');assert.deepEqual([...db.D.keys()].filter(k => k.startsWith('looks/')), ['looks/men~p2']);
  await lookForget(db, 'men');assert.deepEqual([...db.D.keys()].filter(k => /^look/.test(k)), ['lookDay/amb']);
});

test('the states, and how the ops are wired in', () => {
  const now = Date.now();
  assert.deepEqual([null, { st: 'ask' }, { st: 'yes', until: now + 1 }, { st: 'yes', until: now }, { st: 'yes' }, { st: 'no' }, { st: 'end' }, { st: 'x' }].map(v => lookState(v, now)), ['', 'ask', 'yes', 'end', 'end', 'no', 'end', '']);
  for (const op of LOOK_OPS) assert.ok(isLookOp(op));for (const op of ['mtAsk', '', undefined, 'constructor']) assert.ok(!isLookOp(op));
  const civic = read('functions/civic.js'), shim = read('src/shim.js');
  assert.match(civic, /if \(isLookOp\(d\.op\)\) return looks\(db, who, d\);/);assert.match(civic, /isLookOp\(op\) \? \[\['lk:' \+ uid, 10, 1 \/ 5\]\]/);assert.match(civic, /!isLookOp\(op\) &&/);
  assert.match(read('functions/accounts.js'), /await lookForget\(db, uid\);/);
  assert.match(shim, /pviewing\(\) && !looking\(\) && SS\.get\(SS_PVIEW\)/, 'the player’s own half is never asked for');
  assert.match(shim, /var look = looking\(\) && name === 'civic' && op === 'lookOpen';/, 'and one call more is let through');
});

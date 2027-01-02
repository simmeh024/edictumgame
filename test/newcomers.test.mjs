// Newcomers (2 January 2027, docs/newcomers.md): the server's part, functions/newcomers.js, run against a small database
// kept in memory. Who may take a new nation and when, what a welcome writes, when a gift box goes along, and the figures.
// The new nation's own side (the box opened, another mentor, a report) and the pages are in test/newcomers-e2e.mjs.
// Run with: node --test test/newcomers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newcomers, isNwOp, nwState, nwOfNation, nwFrom, nwLeft, nwDayOf, nwHalf, nwOpens, nwCount, nwAbout, nwFairly, nwFair, nwFounded, nwReset, NW_OPS, NW_BOX, NW_DAY, NW_FAIR, NW_FIRST, NW_HOLD, NW_KEEP, NW_NEXT, NW_PAY, NW_SPAN } from '../functions/newcomers.js';
import { mtFreeNewcomers, mtLeftDesk } from '../functions/mentors.js';

const MIN = 60000, DAY = 86400000, read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/* documents by path; what the ops use of Firestore, and nothing more */
function fakeDb(start = {}) {
  const D = new Map(Object.entries(start)); let seq = 0;
  const val = (old, v) => { const k = v && typeof v === 'object' && v.constructor && v.constructor.name || ''; return /Increment/.test(k) ? (old || 0) + (v.operand ?? 1) : /ServerTimestamp/.test(k) ? Date.now() : v; };
  const put = (cur, w) => { const o = { ...cur }; for (const [k, v] of Object.entries(w)) { if (v && typeof v === 'object' && /Delete/.test(v.constructor?.name || '')) delete o[k]; else o[k] = val(o[k], v); } return o; };
  const snap = p => { const v = D.get(p); return { exists: v !== undefined, id: p.split('/').pop(), ref: ref(p), createTime: { toMillis: () => v && v._made || 0 }, data: () => v && { ...v }, get: k => v && v[k] }; };
  const ref = p => ({ path: p, id: p.split('/').pop(), get: async () => snap(p), set: async (v, o) => { D.set(p, put(o && o.merge ? D.get(p) : {}, v)); } });
  const w = { set: (r, v, o) => D.set(r.path, put(o && o.merge ? D.get(r.path) : {}, v)), create: (r, v) => { assert.ok(!D.has(r.path), 'creates what is not there: ' + r.path); D.set(r.path, put({}, v)); },
    update: (r, v) => { assert.ok(D.has(r.path), 'updates what is there'); D.set(r.path, put(D.get(r.path), v)); }, delete: r => D.delete(r.path) };
  const tx = { ...w, get: async r => snap(r.path), getAll: async (...r) => r.map(x => snap(x.path)) };
  const query = (c, fs2 = [], ord = null, lim = 1e9) => ({ where: (k, op, v) => query(c, [...fs2, d => op === '==' ? d[k] === v : op === '>' ? d[k] > v : assert.fail('where ' + op)], ord, lim), orderBy: (k, dir) => query(c, fs2, [k, dir === 'desc' ? -1 : 1], lim),
    limit: n => query(c, fs2, ord, n), select: () => query(c, fs2, ord, lim),
    get: async () => { let ids = [...D].filter(([p, d]) => p.startsWith(c + '/') && p.slice(c.length + 1).indexOf('/') < 0 && fs2.every(f => f(d))); if (ord) ids.sort((a, b) => ord[1] * (a[1][ord[0]] - b[1][ord[0]])); ids = ids.slice(0, lim); return { size: ids.length, docs: ids.map(([p]) => snap(p)) }; } });
  return { D, doc: ref, getAll: async (...r) => r.map(x => snap(x.path)), runTransaction: f => f(tx), collection: c => ({ doc: id => ref(c + '/' + (id || 'auto' + ++seq)), ...query(c) }), batch: () => ({ ...w, commit: async () => {} }) };
}
const nation = (D, id, { reg = 'meridian', age = 2 * MIN, name = id, ...n } = {}) => { const f = Date.now() - age; D.set('summaries/' + id, { name, reg, pop: 1000, t: f + MIN, f }); D.set('nations/' + id, { j: JSON.stringify({ name, founded: f, reg, capital: 'Cap ' + id, answered: [], cities: [{}], ...n }), _made: f }); };
function base() {
  nwReset(); const db = fakeDb();
  db.D.set('mentors/men', { nm: 'Guidia', reg: 'meridian', t: 1 }); db.D.set('mentors/far', { nm: 'Afaria', reg: 'saffron', t: 1 });
  for (const [id, reg] of [['men', 'meridian'], ['far', 'saffron']]) nation(db.D, id, { reg, age: 90 * DAY, name: id === 'men' ? 'Guidia' : 'Afaria' });
  nation(db.D, 'new1', { name: 'Newland' });
  return db;
}
const on = (db, id) => db.D.set('mentorDuty/' + id, { on: true, t: Date.now() });
const MEN = { uid: 'men' }, FAR = { uid: 'far' }, MOD = { uid: 'mod', mod: true }, WORDS = 'Welcome to the world! Write back whenever you like.';
const no = (p, code) => assert.rejects(p, e => { assert.equal((e.details && e.details.code) || e.code, code, e.message); return true; });
const letters = db => [...db.D].filter(([p]) => p.startsWith('letters/')).map(([, v]) => v);
const bells = (db, uid) => [...db.D].filter(([p]) => p.startsWith('mentions/' + uid + '/m/')).map(([, v]) => v);

test('the desk is for mentors, ambassadors and staff', async () => {
  const db = base();
  for (const op of ['nwDesk', 'nwHold', 'nwSend', 'nwWords', 'nwFigures']) await no(newcomers(db, { uid: 'new1' }, { op, uid: 'men', x: WORDS }), 'mt_mentor_only');
  assert.equal((await newcomers(db, MOD, { op: 'nwDesk' })).rows.length, 1);
  db.D.set('bans/men', { t: 1 }); await no(newcomers(db, MEN, { op: 'nwDesk' }), 'banned');
});

test('the list: three days of foundings with who has welcomed them, and never how anyone signs in', async () => {
  const db = base(); nation(db.D, 'old', { age: NW_SPAN + MIN }); nation(db.D, 'new2', { reg: 'saffron' }); db.D.set('presence/new1', { t: 123456 }); db.D.set('accountSeen/new1', { ip: '1.2.3.4' });
  db.D.set('ambGreet/new2', { by: 'far', nm: 'Afaria', t: Date.now(), reg: 'saffron', wrote: true });
  const r = await newcomers(db, MEN, { op: 'nwDesk' });
  assert.deepEqual(r.rows.map(x => x.uid).sort(), ['new1', 'new2']); assert.equal(r.reg, 'meridian'); assert.equal(r.left, NW_DAY);
  const a = r.rows.find(x => x.uid === 'new1'), b = r.rows.find(x => x.uid === 'new2');
  assert.equal(a.st, ''); assert.equal(a.on, 123456); assert.equal(b.st, 'done'); assert.equal(b.nm, 'Afaria');
  assert.ok(!/1\.2\.3\.4|mail|provider/.test(JSON.stringify(r)));
});

test('a region’s own mentor goes first for five minutes, while one is on duty', async () => {
  const db = base(); await newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }); await newcomers(db, FAR, { op: 'nwDrop', uid: 'new1' });
  assert.ok(!db.D.has('ambGreet/new1'), 'given back, nothing is left of it');
  on(db, 'men'); await no(newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }), 'nw_wait');
  await no(newcomers(db, FAR, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }), 'nw_wait');
  assert.ok((await newcomers(db, FAR, { op: 'nwDesk' })).rows[0].from > Date.now(), 'the list says from when');
  nation(db.D, 'new1', { name: 'Newland', age: NW_FIRST + MIN }); await newcomers(db, FAR, { op: 'nwHold', uid: 'new1' });
  assert.equal(nwFrom({ reg: 'a', f: 100, mine: 'a', duty: 3, now: 101 }), 0); assert.equal(nwFrom({ reg: 'a', f: 100, mine: 'b', duty: 1, now: 101 }), 100 + NW_FIRST);
});

test('taking a nation keeps it for a quarter of an hour, then it is free again', async () => {
  const db = base(), h = await newcomers(db, MEN, { op: 'nwHold', uid: 'new1' });
  assert.ok(Math.abs(h.until - Date.now() - NW_HOLD) < 5000); assert.equal(h.about.cap, 'Cap new1'); assert.equal(h.box, '');
  await no(newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }), 'nw_held'); await no(newcomers(db, FAR, { op: 'nwSend', uid: 'new1', x: WORDS }), 'nw_held');
  await newcomers(db, FAR, { op: 'nwDrop', uid: 'new1' }); assert.ok(db.D.has('ambGreet/new1'), 'another’s is not given back');
  assert.ok((await newcomers(db, MEN, { op: 'nwHold', uid: 'new1' })).ok, 'taken again by the same mentor, for longer');
  db.D.get('ambGreet/new1').h.until = Date.now() - 1; assert.ok((await newcomers(db, FAR, { op: 'nwHold', uid: 'new1' })).ok);
});

test('a welcome writes the letter, the record and the counts together', async () => {
  const db = base(); await newcomers(db, MEN, { op: 'nwHold', uid: 'new1' });
  const r = await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: '  ' + WORDS + '\n\n\n\nGuidia ', box: 'b' }), L = letters(db), g = db.D.get('ambGreet/new1');
  assert.equal(L.length, 1); assert.equal(L[0].by, 'men'); assert.equal(L[0].to, 'new1'); assert.equal(L[0].x, WORDS + '\n\nGuidia'); assert.ok(db.D.has('letters/' + r.id));
  assert.equal(g.by, 'men'); assert.equal(g.nm, 'Guidia'); assert.equal(g.bx, 'b'); assert.equal(g.wrote, true); assert.equal(g.until, g.t + NW_KEEP); assert.ok(!g.h, 'the reservation is over');
  const s = db.D.get('mentorStats/men'); assert.equal(s.nw, 1); assert.equal(s.nwq, 1, 'within ten minutes'); assert.deepEqual(s.nwd, { d: nwDayOf(Date.now()), n: 1 }); assert.equal(r.left, NW_DAY - 1);
  assert.equal(db.D.get('lpair/men~new1').u, 1, 'it counts as a letter not yet answered');
  await no(newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }), 'nw_taken'); await no(newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS }), 'nw_taken');
  const d = await newcomers(db, MEN, { op: 'nwDesk' }); assert.equal(d.rows[0].st, 'done'); assert.equal(d.mine.length, 1); assert.equal(d.mine[0].rp, 0);
  db.D.set('lpair/new1~men', { l: Date.now() + 5, u: 1 }); nwReset(); assert.ok((await newcomers(db, MEN, { op: 'nwDesk' })).mine[0].rp > 0, 'they wrote back');
});

test('who cannot be written to', async () => {
  const db = base(), send = (uid, x = WORDS, box = '') => newcomers(db, MEN, { op: 'nwSend', uid, x, box });
  await no(send('men'), 'invalid-argument'); await no(send('npc-vellmark'), 'invalid-argument'); await no(send('a/b'), 'invalid-argument'); await no(send('new1', 'hi'), 'invalid-argument'); await no(send('nobody'), 'nw_gone');
  nation(db.D, 'old', { age: NW_SPAN + 3 * 60 * MIN }); await no(send('old'), 'nw_old');
  nation(db.D, 'hid'); db.D.set('mod/hid', { hidden: true }); await no(send('hid'), 'nw_gone'); nation(db.D, 'bad'); db.D.set('bans/bad', { t: 1 }); await no(send('bad'), 'nw_gone');
  nation(db.D, 'blk'); db.D.set('lblock/blk~men', { b: 'blk' }); await no(send('blk'), 'nw_block'); assert.equal(letters(db).length, 0);
});

test('a gift box: one for an account ever, twenty a day, none to one’s own connection, and the letter goes without it', async () => {
  const db = base(), send = (uid, box) => newcomers(db, MEN, { op: 'nwSend', uid, x: WORDS, box });
  db.D.set('accountSeen/new1', { ip: '10.0.0.1' }); db.D.set('accountSeen/men', { ip: '10.0.0.1' });
  assert.equal((await newcomers(db, MEN, { op: 'nwHold', uid: 'new1' })).box, 'addr'); await no(send('new1', 'm'), 'nw_box_addr'); assert.equal(letters(db).length, 0);
  assert.equal((await send('new1', '')).box, ''); assert.ok(!db.D.get('ambGreet/new1').bx);
  nation(db.D, 'new2'); db.D.set('mentorStats/men', { nwd: { d: nwDayOf(Date.now()), n: NW_DAY } }); await no(send('new2', 's'), 'nw_box_day');
  db.D.set('mentorStats/men', { nwd: { d: nwDayOf(Date.now()) - 1, n: NW_DAY } }); assert.equal((await send('new2', 's')).box, 's', 'a new day');
  /* dissolved and founded again: a welcome, and no second box */
  await new Promise(r => setTimeout(r, 5)); /* a letter's id is its millisecond */
  nation(db.D, 'new2', { age: MIN }); db.D.get('ambGreet/new2').g = 5; db.D.get('ambGreet/new2').f = 5; nwReset();
  assert.equal((await newcomers(db, MEN, { op: 'nwHold', uid: 'new2' })).box, 'had'); await no(send('new2', 'b'), 'nw_box_had'); await send('new2', ''); assert.equal(db.D.get('ambGreet/new2').had, true);
});

test('a nation that asks for another mentor goes back on the list, for another', async () => {
  const db = base(); await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: 'b' }); nation(db.D, 'new1', { name: 'Newland', age: 6 * DAY });
  Object.assign(db.D.get('ambGreet/new1'), { sw: Date.now(), f: db.D.get('summaries/new1').f, g: db.D.get('nations/new1')._made }); nwReset();
  const r = (await newcomers(db, FAR, { op: 'nwDesk' })).rows; assert.equal(r.length, 1, 'though it is older than three days'); assert.equal(r[0].st, 'other');
  await no(newcomers(db, MEN, { op: 'nwHold', uid: 'new1' }), 'nw_swap');
  await newcomers(db, FAR, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); const g = db.D.get('ambGreet/new1'); assert.equal(g.by, 'far'); assert.ok(!g.sw); assert.equal(g.had, true);
  assert.equal(g.bx, 'b', 'the box nobody has opened yet stays the nation’s'); assert.ok(g.bt > 0 && g.bt <= g.t); assert.deepEqual(nwOpens(g, 2, g.bt + NW_NEXT), { pay: true, first: true });
  Object.assign(g, { sw: Date.now(), o1: 1, o2: 1 }); nwReset(); await new Promise(r => setTimeout(r, 5));
  await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); assert.ok(!db.D.get('ambGreet/new1').bx, 'one that is empty does not go along'); assert.equal(db.D.get('ambGreet/new1').had, true);
});

test('a mentor who stops, and an account that closes', async () => {
  const db = base(); await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: 'b' }); await mtFreeNewcomers(db, 'men', Date.now(), false);
  let g = db.D.get('ambGreet/new1'); assert.ok(g.sw > 0); assert.equal(g.left, true); assert.equal(g.by, 'men');
  await mtFreeNewcomers(db, 'men', Date.now(), true); g = db.D.get('ambGreet/new1'); assert.equal(g.by, 'gone'); assert.equal(g.x, ''); assert.ok(!/Guidia/.test(JSON.stringify(g)));
});

test('an ambassador or a moderator who loses the role gives their newcomers back, unless another role is left', async () => {
  const AMB = { uid: 'amb', amb: true }, db = base(); nation(db.D, 'amb', { age: 90 * DAY, name: 'Envoyland' }); db.D.set('ambassadors/amb', { t: 1 });
  nation(db.D, 'new2'); nation(db.D, 'new3'); for (const u of ['new1', 'new2', 'new3']) { await newcomers(db, AMB, { op: 'nwSend', uid: u, x: WORDS, box: u === 'new1' ? 's' : '' }); await new Promise(r => setTimeout(r, 2)); }
  db.D.get('ambGreet/new2').until = Date.now() - 1; db.D.get('ambGreet/new3').sw = 5;
  /* made a moderator, or still a mentor: nothing changes */
  assert.equal(await mtLeftDesk(db, 'amb'), false); db.D.delete('ambassadors/amb'); db.D.set('staff/amb', { t: 1, m: true }); assert.equal(await mtLeftDesk(db, 'amb'), false);
  db.D.delete('staff/amb'); db.D.set('mentors/amb', { nm: 'Envoyland', reg: 'meridian', t: 1 }); assert.equal(await mtLeftDesk(db, 'amb'), false); assert.ok(!db.D.get('ambGreet/new1').sw);
  db.D.delete('mentors/amb'); assert.equal(await mtLeftDesk(db, 'amb'), true); nwReset();
  const g = db.D.get('ambGreet/new1'); assert.ok(g.sw > 0); assert.equal(g.left, true); assert.ok(!db.D.get('ambGreet/new2').sw, 'two weeks over: nobody’s newcomer any more'); assert.equal(db.D.get('ambGreet/new3').sw, 5); assert.ok(!db.D.get('ambGreet/new3').left, 'this one asked for it itself');
  /* on the list for anyone, the box goes along, and the same player may take it again with a new role */
  const row = (await newcomers(db, MEN, { op: 'nwDesk' })).rows.find(r => r.uid === 'new1'); assert.equal(row.st, 'other'); assert.equal(row.left, true);
  await newcomers(db, AMB, { op: 'nwHold', uid: 'new1' }); await newcomers(db, AMB, { op: 'nwDrop', uid: 'new1' }); await no(newcomers(db, AMB, { op: 'nwHold', uid: 'new3' }), 'nw_swap');
  await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); const h = db.D.get('ambGreet/new1'); assert.equal(h.by, 'men'); assert.ok(!h.sw && !h.left); assert.equal(h.bx, 's');
  const admin = read('functions/admin.js'); assert.equal((admin.match(/await leftDesk\(db, uid\)/g) || []).length, 2, 'setMod and setAmb');
});

test('a founding rings for the mentors on duty of that region, or for all of them when it has none', async () => {
  const db = base(); await nwFounded(db, 'new1', 'meridian', 'Newland'); assert.equal(db.D.get('rcHello/new1').du, 0);
  on(db, 'far'); await nwFounded(db, 'new1', 'meridian', 'Newland'); assert.equal(bells(db, 'far').length, 1); assert.match(bells(db, 'far')[0].x, /^Newland has just been founded in /); assert.equal(bells(db, 'far')[0].ev, 'newcomer'); assert.equal(bells(db, 'far')[0].hr, 'new1');
  on(db, 'men'); await nwFounded(db, 'new1', 'meridian', 'Newland'); assert.equal(bells(db, 'men').length, 1); assert.equal(bells(db, 'far').length, 1, 'the other is left alone'); assert.equal(db.D.get('rcHello/new1').du, 2);
});

test('fair play: no offers from the mentor for a week, and from anyone else as always', async () => {
  const now = Date.now(), v = { by: 'men', wrote: true, t: now - DAY }; assert.equal(nwFairly(v, 'men', now), false); assert.equal(nwFairly(v, 'far', now), true); assert.equal(nwFairly(v, 'men', v.t + NW_FAIR), true); assert.equal(nwFairly(null, 'men', now), true);
  const db = base(); db.D.set('ambGreet/new1', v); await db.runTransaction(tx => nwFair(tx, db, 'far', 'new1', now)); await no(db.runTransaction(tx => nwFair(tx, db, 'men', 'new1', now)), 'nw_fair');
  assert.match(read('functions/alliances.js').match(/async function alInvite[\s\S]*?\n}/)[0], /await nwFair\(tx, db, who\.uid, id, now\)/); assert.match(read('functions/land.js').match(/async function ldOffer[\s\S]*?\n}/)[0], /await nwFair\(tx, db, who\.uid, to, now\)/);
});

test('the record: whose it is, and which nation it is about', () => {
  const now = Date.now(), v = { by: 'a', nm: 'A', t: now - DAY, wrote: true, g: 50, f: 60 };
  assert.equal(nwState(null, {}, now).st, ''); assert.equal(nwState(v, { born: 50 }, now).st, 'done'); assert.equal(nwState(v, { born: 51 }, now).st, ''); assert.equal(nwState({ ...v, h: { by: 'b', until: now + 5 } }, { born: 50 }, now).by, 'b'); assert.equal(nwState({ ...v, h: { by: 'b', until: now - 5 } }, { born: 50 }, now).st, 'done');
  assert.equal(nwState({ ...v, sw: 1 }, { born: 50 }, now).st, 'other'); assert.equal(nwState({ ...v, sw: 1, t: now - NW_KEEP - 1 }, { born: 50 }, now).st, 'done');
  /* a record of before 2 January 2027 */
  assert.ok(nwOfNation({ by: 'a', t: 1000 * MIN }, { f: 999 * MIN })); assert.ok(!nwOfNation({ by: 'a', t: 1000 * MIN }, { f: 1100 * MIN }));
  assert.equal(nwLeft({ d: nwDayOf(now), n: 99 }, now), 0);
});

test('the box opens in two halves, each paid once, and again only while the answer may be lost', () => {
  const now = 1e9 * 1000, v = { bx: 'b', t: now - MIN };
  assert.ok(nwOpens(v, 1, now).pay); assert.equal(nwOpens(v, 2, now).at, v.t + NW_NEXT); assert.ok(nwOpens(v, 2, v.t + NW_NEXT).pay); assert.ok(nwOpens({ t: 1 }, 1, now).gone); assert.ok(nwOpens(v, 3, now).gone);
  const o = { ...v, o1: now - MIN }; assert.ok(nwOpens(o, 1, now).pay, 'the saved nation does not have it'); assert.ok(!nwOpens(o, 1, now, { paid: 1 }).pay); assert.ok(!nwOpens(o, 1, now, { born: now }).pay, 'not to a nation founded since'); assert.ok(!nwOpens(o, 1, now + NW_PAY + MIN).pay);
  assert.deepEqual(nwHalf('s'), { lc: 1 }); for (const b of Object.values(NW_BOX)) for (const n of Object.values(b)) assert.equal(n % 2, 0, 'halves are whole');
});

test('the figures count what stayed, and only nations old enough to have stayed', () => {
  const now = 100 * DAY, at = d => now - d * DAY;
  const c = nwCount([{ f: at(10), t: at(1), at: at(10) + MIN, rp: true, du: 1 }, { f: at(10), t: at(9), at: 0, du: 0 }, { f: at(9), t: at(9), at: at(8) }, { f: at(2), t: at(0), at: 0, du: 2 }], now);
  assert.deepEqual(c, { n: 4, got: 2, fast: 1, rep: 1, keptGot: { n: 2, k: 1 }, keptNot: { n: 1, k: 0 }, keptOn: { n: 1, k: 1 }, keptOff: { n: 1, k: 0 } });
});

test('what a nation has done: what its page shows, and no laws it keeps classified', () => {
  const n = { capital: 'Aa', motto: 'M', cities: [1, 2], answered: [{ o: 0, fx: 'taxes fall' }, { o: -1, fx: 'never' }, { o: 1, fx: 'tea is free' }], dm: [{ x: 'secret' }] };
  const a = nwAbout(n); assert.deepEqual(a.fx, ['tea is free', 'taxes fall']); assert.ok(!/secret/.test(JSON.stringify(a))); const b = nwAbout({ ...n, vl: { c: ['leg'] } }); assert.deepEqual(b.fx, []); assert.ok(b.shut);
});

test('how it is wired in, and the game says what the server pays', () => {
  const civic = read('functions/civic.js'), js = read('game/parts/js/2027-01-13-newcomers.js'), core = read('game/parts/js/2027-01-13-newcomers-core.js');
  assert.match(civic, /!isNwOp\(op\)/); assert.match(civic, /if \(isNwOp\(d\.op\)\) return newcomers\(db, who, d\);/); assert.ok(NW_OPS.every(isNwOp)); assert.ok(!isNwOp('mtDesk'));
  for (const [k, r] of Object.entries(NW_BOX)) assert.ok(js.includes(`${k}:{n:'`) && js.includes(`r:{${Object.entries(r).map(([a, b]) => a + ':' + b).join(',')}}`), 'box ' + k);
  assert.match(js, /NWM_NEXT=20\*36e5/); assert.match(js, /NWM_FAIR=7\*DAY/); assert.equal(NW_NEXT, 20 * 3600000); assert.match(core, /^\/\*@eager: /);
  assert.match(read('functions/regionchat.js'), /if \(out\.id\) await nwFounded\(db, who\.uid, out\.reg, out\.nm\)/); assert.match(read('functions/accounts.js'), /'ambGreet\/'/);
});

/* docs/roleplay-region.md: a move into or out of The Crownlands founds the nation anew */
test('a nation that moved into or out of the roleplay region is no newcomer', async () => {
  const db = base(); on(db, 'men');
  nation(db.D, 'moved', { reg: 'storiedrealms' }); db.D.set('rpMember/moved', { in: true, at: Date.now() - MIN });
  nation(db.D, 'back'); db.D.set('rpMember/back', { in: false, at: Date.now() - MIN, left: Date.now() - MIN });
  nation(db.D, 'long'); db.D.set('rpMember/long', { in: false, at: Date.now() - 20 * DAY, left: 1 });
  const r = await newcomers(db, MEN, { op: 'nwDesk' });
  assert.deepEqual(r.rows.map(x => x.uid).sort(), ['long', 'new1'], 'only those whose last move was long before this founding');
  for (const uid of ['moved', 'back']) { await no(newcomers(db, MEN, { op: 'nwHold', uid }), 'nw_old'); await no(newcomers(db, MEN, { op: 'nwSend', uid, x: WORDS, box: 'b' }), 'nw_old'); }
  await nwFounded(db, 'moved', 'storiedrealms', 'Moved'); assert.equal(bells(db, 'men').length, 0, 'nobody is told of a move'); assert.ok(!db.D.has('rcHello/moved'));
  await nwFounded(db, 'new1', 'meridian', 'Newland'); assert.equal(bells(db, 'men').length, 1, 'and of a founding, as before');
  nwReset(); const f = await newcomers(db, MEN, { op: 'nwFigures' }); assert.equal(f.all.n, 2, 'nor is it in the figures');
});

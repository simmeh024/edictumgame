// Newcomers (2 January 2027, docs/newcomers.md): the server's part, functions/newcomers.js, run against a small database
// kept in memory. Who may take a new nation and when, what a welcome writes, when a gift box goes along, and the figures.
// The new nation's own side (the box opened, another mentor, a report) and the pages are in test/newcomers-e2e.mjs.
// Run with: node --test test/newcomers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { newcomers, isNwOp, nwState, nwOfNation, nwFrom, nwLeft, nwDayOf, nwHalf, nwOpens, nwCount, nwAbout, nwFairly, nwFair, nwFounded, nwReset, nwAhead, nwAsked, nwCovers, NW_ASK, NW_HELP, NW_OPS, NW_BOX, NW_DAY, NW_FAIR, NW_FIRST, NW_HOLD, NW_KEEP, NW_NEXT, NW_PAY, NW_SPAN } from '../functions/newcomers.js';
import { mtFreeNewcomers, mtLeftDesk, sweepKept, MT_KEPT_LOOK } from '../functions/mentors.js';

const MIN = 60000, DAY = 86400000, HOUR2 = n => n * 3600000, read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
/* the player's own ops read through functions/eligibility.js, which asks the app for its references; nothing is fetched */
createRequire(new URL('../functions/package.json', import.meta.url))('firebase-admin/app').initializeApp({ projectId: 'demo-newcomers' });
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
  const at = (d, k) => String(k).split('.').reduce((o, p) => o && o[p], d);
  const query = (c, fs2 = [], ord = null, lim = 1e9) => ({ where: (k, op, v) => query(c, [...fs2, d => op === '==' ? at(d, k) === v : op === '>' ? at(d, k) > v : op === '<=' ? at(d, k) <= v : assert.fail('where ' + op)], ord, lim), orderBy: (k, dir) => query(c, fs2, [k, dir === 'desc' ? -1 : 1], lim),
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
  Object.assign(g, { o: { to: 'men', nm: 'Guidia', t: 1 }, pb: { u: 'men', t: 1 } }); await mtFreeNewcomers(db, 'men', Date.now(), true); g = db.D.get('ambGreet/new1'); assert.ok(!g.o && !g.pb, 'nor as the one asked to take over, or the one before');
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

const wait = ms => new Promise(r => setTimeout(r, ms)), aged = (db, uid, d) => { const g = db.D.get('ambGreet/' + uid); g.t -= d; g.until -= d; if (g.bt) g.bt -= d; return g; };
test('“did your mentor help?”: after three days, once, a yes thanks them and a no is told to nobody', async () => {
  const NEW = { uid: 'new1' }, mon = new Date().toISOString().slice(0, 7), th = db => { const s = db.D.get('mentorStats/men') || {}; return s.thanks || 0; };
  const db = base(); await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); await no(newcomers(db, NEW, { op: 'nwThank', y: true }), 'nw_early');
  aged(db, 'new1', NW_HELP); await newcomers(db, NEW, { op: 'nwThank', y: true }); let g = db.D.get('ambGreet/new1'); assert.ok(g.th > 0); assert.equal(th(db), 1); assert.ok(db.D.get('mentorStats/men').mon[mon].th, 'in the month too');
  assert.equal(bells(db, 'men').at(-1).ev, 'thanks'); assert.match(bells(db, 'men').at(-1).x, /^Newland says you helped/); assert.equal((await newcomers(db, NEW, { op: 'nwThank', y: true })).again, true); assert.equal(th(db), 1, 'counted once');
  /* a no: nothing on the record the mentor's game reads, no bell, and no second answer */
  const d2 = base(); await newcomers(d2, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); aged(d2, 'new1', NW_HELP); const was = JSON.stringify(d2.D.get('ambGreet/new1')), n = bells(d2, 'men').length;
  await newcomers(d2, NEW, { op: 'nwThank', y: false }); assert.equal(JSON.stringify(d2.D.get('ambGreet/new1')), was); assert.equal(bells(d2, 'men').length, n); assert.equal(d2.D.get('rcHello/new1').hp.y, false); await newcomers(d2, NEW, { op: 'nwThank', y: true }); assert.ok(!d2.D.get('ambGreet/new1').th);
  nwReset(); const f = await newcomers(d2, MEN, { op: 'nwFigures' }); assert.equal(f.all.said, 1); assert.equal(f.all.yes, 0); assert.ok(!('said' in f.mine), 'a mentor is not told that somebody said no');
  /* both on one connection: thanked, not counted */
  const d3 = base(); await newcomers(d3, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); aged(d3, 'new1', NW_HELP); d3.D.set('accountSeen/new1', { ip: '1' }); d3.D.set('accountSeen/men', { ip: '1' }); await newcomers(d3, NEW, { op: 'nwThank', y: true }); assert.equal(th(d3), 0); assert.ok(d3.D.get('ambGreet/new1').th);
  await no(newcomers(d3, { uid: 'far' }, { op: 'nwThank', y: true }), 'nw_none');
});

test('a newcomer who stayed counts once for its mentor: it answered, and it played a week on', async () => {
  const now = Date.now(), t = now - MT_KEPT_LOOK - DAY, db = base(), put = (id, o = {}, save = now, l = t + DAY) => { nation(db.D, id, { age: 12 * DAY }); db.D.get('summaries/' + id).t = save; db.D.set('ambGreet/' + id, { by: 'men', nm: 'Guidia', t, wrote: true, until: t + 14 * DAY, f: db.D.get('summaries/' + id).f, ...o }); if (l) db.D.set('lpair/' + id + '~men', { l: { toMillis: () => l } }); };
  put('kept'); put('early', {}, t + 6 * DAY); put('silent', {}, now, 0); put('before', {}, now, t - 1); put('thanked', { th: t + 4 * DAY }, now, 0); put('other', { sw: t + DAY }); put('again', { f: 1 }); put('home'); db.D.set('accountSeen/home', { ip: '9' }); db.D.set('accountSeen/men', { ip: '9' });
  put('fresh', { t: now - DAY }); db.D.set('mentorSweep/kept', { t: t - 1 });
  assert.equal(await sweepKept(db, now), 2); assert.equal(db.D.get('mentorStats/men').kept, 2); const kc = id => db.D.get('ambGreet/' + id).kc; assert.ok(kc('kept') && kc('thanked')); for (const id of ['early', 'silent', 'before', 'again', 'home']) assert.equal(kc(id), 0, id); assert.equal(kc('other'), undefined); assert.equal(kc('fresh'), undefined, 'ten days first');
  db.D.set('mentorSweep/kept', { t: t - 1 }); assert.equal(await sweepKept(db, now), 0, 'each is looked at once'); assert.equal(await sweepKept(db, now), 0);
  /* handed over in between: for the one who is its mentor now, with what it wrote to the one before */
  put('moved', { by: 'far', nm: 'Afaria', pb: { u: 'men', t: t - DAY } }, now, t - DAY / 2); db.D.set('mentorSweep/kept', { t: t - 1 }); assert.equal(await sweepKept(db, now), 1); assert.equal(db.D.get('mentorStats/far').kept, 1);
});

test('handing one over: the other is asked, and the nation keeps its mentor until they have written', async () => {
  const db = base(); await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: 'b' }); await no(newcomers(db, FAR, { op: 'nwGive', uid: 'new1', to: 'men' }), 'nw_notyours'); nation(db.D, 'plain', { age: 90 * DAY }); await no(newcomers(db, MEN, { op: 'nwGive', uid: 'new1', to: 'plain' }), 'nw_nodesk');
  await wait(3); assert.equal((await newcomers(db, MEN, { op: 'nwGive', uid: 'new1', to: 'far', x: 'Likes trade.' })).nm, 'Afaria'); assert.match(bells(db, 'far').at(-1).x, /^Guidia asks you to take over Newland\.$/);
  assert.ok(!/Likes trade/.test(JSON.stringify(db.D.get('ambGreet/new1'))), 'the note is not on the record the nation’s own game reads');
  let d = await newcomers(db, FAR, { op: 'nwDesk' }); assert.equal(d.give.length, 1); assert.equal(d.give[0].x, 'Likes trade.'); assert.equal(d.give[0].nm, 'Guidia'); assert.equal((await newcomers(db, MEN, { op: 'nwDesk' })).mine[0].o.nm, 'Afaria');
  /* no: the mentor hears it, and can ask another */
  await newcomers(db, FAR, { op: 'nwNo', uid: 'new1' }); assert.match(bells(db, 'men').at(-1).x, /^Afaria cannot take over Newland\.$/); assert.ok(!db.D.get('ambGreet/new1').o); await no(newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }), 'nw_taken');
  await newcomers(db, MEN, { op: 'nwGive', uid: 'new1', to: 'far', x: 'Likes trade.' }); const h = await newcomers(db, FAR, { op: 'nwHold', uid: 'new1' }); assert.equal(h.from.note, 'Likes trade.'); assert.equal(h.from.x, WORDS); assert.equal(db.D.get('ambGreet/new1').by, 'men', 'until the letter has gone');
  await newcomers(db, FAR, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); const g = db.D.get('ambGreet/new1'); assert.equal(g.by, 'far'); assert.ok(!g.o && !g.sw); assert.equal(g.bx, 'b', 'its box stays'); assert.equal(g.pb.u, 'men'); assert.match(bells(db, 'men').at(-1).x, /^Afaria has written to Newland/);
  const now = Date.now(); assert.equal(nwFairly(g, 'men', now), false, 'fair play holds for the one before, too'); assert.equal(nwFairly(g, 'far', now), false); assert.equal(nwFairly(g, 'men', now + NW_FAIR), true);
  /* taken back while the other was writing, and one asked too long ago */
  const d2 = base(); await newcomers(d2, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); await newcomers(d2, MEN, { op: 'nwGive', uid: 'new1', to: 'far' }); await newcomers(d2, FAR, { op: 'nwHold', uid: 'new1' }); await newcomers(d2, MEN, { op: 'nwNo', uid: 'new1' }); await no(newcomers(d2, FAR, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }), 'nw_taken');
  const v = { o: { to: 'far', t: now }, until: now + 30 * DAY }; assert.ok(nwAsked(v, 'far', now)); assert.ok(!nwAsked(v, 'men', now)); assert.ok(!nwAsked(v, 'far', now + NW_ASK)); assert.ok(!nwAsked({ ...v, sw: 1 }, 'far', now)); assert.ok(!nwAsked(null, 'far', now));
  /* to anyone: back on the list, and the same mentor may think better of it */
  await newcomers(d2, MEN, { op: 'nwGive', uid: 'new1', to: '' }); nwReset(); const r = (await newcomers(d2, FAR, { op: 'nwDesk' })).rows.find(x => x.uid === 'new1'); assert.equal(r.st, 'other'); assert.equal(r.gave, true); await newcomers(d2, MEN, { op: 'nwHold', uid: 'new1' });
});

test('the language its player reads best: on the list, kept with the record, and a welcome saved for each', async () => {
  const db = base(), NEW = { uid: 'new1' }; await newcomers(db, NEW, { op: 'nwLang', l: 'fr' }); assert.deepEqual(db.D.get('ambGreet/new1'), { lg: 'fr' }); await assert.rejects(newcomers(db, NEW, { op: 'nwLang', l: 'de' }));
  const row = (await newcomers(db, MEN, { op: 'nwDesk' })).rows.find(r => r.uid === 'new1'); assert.equal(row.st, ''); assert.equal(row.lg, 'fr'); assert.equal((await newcomers(db, MEN, { op: 'nwHold', uid: 'new1' })).lg, 'fr'); await newcomers(db, MEN, { op: 'nwDrop', uid: 'new1' }); assert.equal(db.D.get('ambGreet/new1').lg, 'fr', 'letting it go does not forget it');
  await newcomers(db, MEN, { op: 'nwSend', uid: 'new1', x: WORDS, box: '' }); assert.equal(db.D.get('ambGreet/new1').lg, 'fr'); await newcomers(db, MEN, { op: 'nwWords', x: 'Bonjour', l: 'fr' }); await newcomers(db, MEN, { op: 'nwWords', x: 'Hello' }); assert.equal(db.D.get('mentorStats/men').wlfr, 'Bonjour'); assert.equal(db.D.get('mentorStats/men').wl, 'Hello');
  await no(newcomers(db, { uid: 'far' }, { op: 'nwLang', l: 'es' }), 'nw_old');
});

test('the hours: each on their own clock, and how many are around when nations are founded', async () => {
  const now = Date.UTC(2027, 0, 6, 12, 30); assert.equal(nwAhead('Europe/Amsterdam', now), 60); assert.equal(nwAhead('America/Mexico_City', now), -360); assert.equal(nwAhead('Asia/Kolkata', now), 330); assert.equal(nwAhead('UTC', now), 0); assert.equal(nwAhead('Nowhere/Land', now), null); assert.equal(nwAhead('', now), null); assert.equal(nwAhead(5, now), null);
  const bit = (...h) => h.reduce((m, x) => m | 1 << x, 0), c = nwCovers([{ d: bit(20), e: 0, ahead: 60 }, { d: bit(19, 20), e: bit(9), ahead: 0 }], [now - HOUR2(1), now - HOUR2(1), now - 40 * DAY], 0, now);
  assert.deepEqual([c.m.d[18], c.m.d[19], c.m.d[20], c.m.e[9], c.m.e[20]], [0, 2, 1, 1, 0], 'eight in the evening in Amsterdam is seven in London'); assert.ok(c.f.d[11] > 0 && c.f.d.filter(Boolean).length === 1, 'older than thirty days does not count');
  /* a shift of the day: Monday 2:00 in Amsterdam is Sunday evening in Mexico, and an hour counts when it is so most days */
  const far = nwCovers([{ d: bit(2), e: 0, ahead: 60 }], [], -360, now); assert.equal(far.m.d[19], 1); assert.equal(far.m.e[19], 1);
  const db = base(); await assert.rejects(newcomers(db, MEN, { op: 'nwHours', d: 1 << 24, e: 0, z: 'UTC' })); await assert.rejects(newcomers(db, MEN, { op: 'nwHours', d: 1, e: 0, z: 'x y' })); let v = await newcomers(db, MEN, { op: 'nwCover', z: 'UTC' }); assert.equal(v.n, 0); assert.equal(v.of, 2);
  await newcomers(db, MEN, { op: 'nwHours', d: bit(0, 23), e: bit(5), z: 'UTC' }); v = await newcomers(db, FAR, { op: 'nwCover', z: 'UTC' }); assert.equal(v.n, 1); assert.deepEqual([v.m.d[0], v.m.d[23], v.m.d[5], v.m.e[5]], [1, 1, 0, 1]); assert.ok([...v.f.d, ...v.f.e].some(x => x > 0)); assert.ok(!/men|Guidia/.test(JSON.stringify(v)), 'how many, never who');
  /* changed on another instance: in one's own chart at once */
  db.D.get('mentorStats/men').hrs = { d: bit(7), e: 0, z: 'UTC', t: Date.now() + 1 }; v = await newcomers(db, FAR, { op: 'nwCover', z: 'UTC' }); assert.equal(v.m.d[7], 0, 'for the others within ten minutes'); v = await newcomers(db, MEN, { op: 'nwCover', z: 'UTC' }); assert.deepEqual([v.m.d[7], v.m.d[0]], [1, 0]);
  delete db.D.get('mentorStats/men').hrs; assert.equal((await newcomers(db, MEN, { op: 'nwCover', z: 'UTC' })).n, 0); await newcomers(db, MEN, { op: 'nwHours', d: 1, e: 0, z: 'UTC' });
  db.D.delete('mentors/men'); nwReset(); assert.equal((await newcomers(db, FAR, { op: 'nwCover', z: 'UTC' })).n, 0, 'not those who have stopped'); await newcomers(db, FAR, { op: 'nwHours', d: 0, e: 0, z: 'UTC' }); assert.ok(!db.D.get('mentorStats/far').hrs);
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
  assert.deepEqual(c, { n: 4, got: 2, fast: 1, rep: 1, yes: 0, said: 0, keptGot: { n: 2, k: 1 }, keptNot: { n: 1, k: 0 }, keptOn: { n: 1, k: 1 }, keptOff: { n: 1, k: 0 } });
  const h = nwCount([{ f: at(9), t: 1, at: at(9), hp: true }, { f: at(9), t: 1, at: at(9), hp: false }, { f: at(9), t: 1, at: at(9) }], now); assert.equal(h.yes, 1); assert.equal(h.said, 2);
});

test('what a nation has done: what its page shows, and no laws it keeps classified', () => {
  const n = { capital: 'Aa', motto: 'M', cities: [1, 2], answered: [{ o: 0, fx: 'taxes fall' }, { o: -1, fx: 'never' }, { o: 1, fx: 'tea is free' }], dm: [{ x: 'secret' }] };
  const a = nwAbout(n); assert.deepEqual(a.fx, ['tea is free', 'taxes fall']); assert.ok(!/secret/.test(JSON.stringify(a))); const b = nwAbout({ ...n, vl: { c: ['leg'] } }); assert.deepEqual(b.fx, []); assert.ok(b.shut);
});

test('how it is wired in, and the game says what the server pays', () => {
  const civic = read('functions/civic.js'), js = read('game/parts/js/2027-01-13-newcomers.js'), core = read('game/parts/js/2027-01-13-newcomers-core.js');
  assert.match(civic, /!isNwOp\(op\)/); assert.match(civic, /if \(isNwOp\(d\.op\)\) return newcomers\(db, who, d\);/); assert.ok(NW_OPS.every(isNwOp)); assert.ok(!isNwOp('mtDesk'));
  for (const [k, r] of Object.entries(NW_BOX)) assert.ok(js.includes(`${k}:{n:'`) && js.includes(`r:{${Object.entries(r).map(([a, b]) => a + ':' + b).join(',')}}`), 'box ' + k);
  assert.match(js, /NWM_NEXT=20\*36e5/); assert.match(js, /NWM_FAIR=7\*DAY/); assert.match(js, /NWM_HELP=3\*DAY/); assert.equal(NW_HELP, 3 * DAY); assert.equal(NW_NEXT, 20 * 3600000); assert.match(core, /^\/\*@eager: /);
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

// How a warning of an attack reaches its player (#859; docs/ca-warnings.md › How it reaches the player; ideas 153, 314, 447 and
// 458 in the private design document). This checks that:
//   - quiet hours: on the player's own clock, over midnight and over the days the clocks change; in them a push message comes only
//     for an attack less than an hour away, and at most one an hour for each attacker; one held back comes when it may, or when
//     the quiet hours are over, and never after the attack;
//   - letters: the first at once, the rest together an hour after it, without what the player has seen in the game since and
//     without an attack that turned back;
//   - only the server's own detection of a real attack, in a war, tells anyone: nothing for a march nobody has seen, a move, a
//     computer nation, or a warning that is gone;
//   - a message says who, where and when, and nothing else of a march; the caller of caResolve learns nothing of it;
//   - the letter's words, the choice of letters, and what an account that chose before gets;
//   - the page: the bell, the menu's number, the red arrow and its time, and the card in Settings;
//   - dark: a real region refuses while ca1 is off, and nothing of it shows there.
// node --test test/ca-warn-tell.test.mjs (in test:fx); in the browser: test/ca-warnings-e2e.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:1';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-tell-core.js';
import * as T from '../functions/ca-warn-tell.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { cleanPrefs, defaultPrefs, warnLetter } from '../functions/mail-core.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const MIN = 60000, HOUR = 60 * MIN, AMS = 'Europe/Amsterdam', NIGHT = { on: true, q: [22, 8], z: AMS };
/* a winter day in Amsterdam (UTC+1) */
const at = (h, m = 0, d = 12) => Date.UTC(2027, 0, d, h - 1, m);

/* ── quiet hours ── */
test('what a player chose: warnings pushed, quiet from 22 to 8, until they say otherwise', () => {
  for (const d of [undefined, null, {}, [], { on: 'x', q: 'x', z: 5 }, { q: [22, 22] }, { q: [22, 24] }, { q: [22.5, 8] }, { z: 'Not/AZone' }]) assert.deepEqual(C.tellChoice(d), { on: true, q: [22, 8], z: '' }, JSON.stringify(d));
  assert.deepEqual(C.tellChoice({ on: 0, q: 0, z: AMS }), { on: false, q: null, z: AMS }); assert.deepEqual(C.tellChoice({ q: [1, 6] }).q, [1, 6]);
});
test('quiet hours go by the player’s own clock, over midnight, and end when they are over', () => {
  const q = (t, me = NIGHT) => C.quietUntil(t, me);
  assert.equal(q(at(21, 59)), 0); assert.equal(q(at(22)), at(32)); assert.equal(q(at(23, 30)), at(32)); assert.equal(q(at(3)), at(8)); assert.equal(q(at(7, 59) + 30000), at(8)); assert.equal(q(at(8)), 0);
  const day = { ...NIGHT, q: [13, 15] }; assert.deepEqual([q(at(12, 59), day), q(at(13), day), q(at(14, 59), day), q(at(15), day)], [0, at(15), at(15), 0]);
  assert.equal(q(at(3), { ...NIGHT, z: 'America/Mexico_City' }), 0, 'eight in the evening there'); assert.ok(q(at(3), { ...NIGHT, z: 'Asia/Kolkata' }) === at(3, 30), 'half past seven there');
  assert.equal(q(at(3), { ...NIGHT, z: '' }), 0, 'no zone known: none'); assert.equal(q(at(3), { ...NIGHT, q: null }), 0);
  /* the clocks go forward on 28 March 2027 at 2:00, and back on 31 October */
  const spring = Date.UTC(2027, 2, 27, 22), autumn = Date.UTC(2027, 9, 30, 21);
  assert.equal(q(spring), Date.UTC(2027, 2, 28, 6)); assert.equal(q(autumn), Date.UTC(2027, 9, 31, 7));
});
test('the end of the quiet hours is always their end on that clock, all year, at every quarter of an hour of the day', () => {
  for (const z of [AMS, 'America/Mexico_City', 'Asia/Kathmandu', 'Australia/Lord_Howe']) for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 31 * HOUR + 15 * MIN) {
    const u = C.quietUntil(t, { q: [22, 8], z }); if (!u) continue;
    const c = new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(u); assert.equal(c, '08:00', z + ' ' + new Date(t).toISOString()); assert.ok(u > t && u - t <= 11 * HOUR);
  }
});

/* ── push messages ── */
const w = (x, f, end, more = {}) => ({ x, f, end, c: 5, sn: 1, ...more });
const ids = r => ({ push: r.push.map(m => [m.f, m.list.map(l => l.x).join()]), hold: r.hold.map(h => [h.x, h.at]) });
test('outside quiet hours every warning is pushed at once, one message for each attacker', () => {
  const now = at(14), r = C.tellPush([w('a', 'A', now + 3 * HOUR), w('b', 'B', now + HOUR), w('c', 'A', now + 2 * HOUR)], { me: NIGHT, now, p: { A: now - MIN } });
  assert.deepEqual(ids(r), { push: [['B', 'b'], ['A', 'c,a']], hold: [] }); assert.deepEqual(r.p, { A: now, B: now });
  assert.deepEqual(ids(C.tellPush([w('a', 'A', now + HOUR)], { me: { ...NIGHT, on: false }, now })), { push: [], hold: [] }, 'turned off');
});
test('in quiet hours: less than an hour away, and one an hour for each attacker; the rest wait', () => {
  const now = at(23), p = (l, last = {}) => ids(C.tellPush(l, { me: NIGHT, now, p: last }));
  assert.deepEqual(p([w('a', 'A', now + 59 * MIN)]), { push: [['A', 'a']], hold: [] }); assert.deepEqual(p([w('a', 'A', now + HOUR)]), { push: [['A', 'a']], hold: [] });
  assert.deepEqual(p([w('a', 'A', now + 3 * HOUR)]), { push: [], hold: [['a', now + 2 * HOUR]] }, 'an hour before it is there');
  assert.deepEqual(p([w('a', 'A', now + 20 * HOUR)]), { push: [], hold: [['a', at(32)]] }, 'when the quiet hours are over');
  /* the second of one attacker within the hour; another attacker's is not held back by it */
  assert.deepEqual(p([w('b', 'A', now + 50 * MIN), w('c', 'B', now + 50 * MIN)], { A: now - 20 * MIN }), { push: [['B', 'c']], hold: [['b', now + 40 * MIN]] });
  assert.deepEqual(p([w('b', 'A', now + 30 * MIN)], { A: now - 20 * MIN }), { push: [], hold: [] }, 'it is there before it may be told: the bell has it');
  assert.deepEqual(p([w('b', 'A', now + 30 * MIN)], { A: now - 60 * MIN }), { push: [['A', 'b']], hold: [] });
  /* two of one attacker in one run: one message, and what is still far off waits its turn */
  assert.deepEqual(p([w('a', 'A', now + 30 * MIN), w('b', 'A', now + 50 * MIN), w('c', 'A', now + 80 * MIN)]), { push: [['A', 'a,b']], hold: [['c', now + 60 * MIN]] });
  assert.deepEqual(p([w('a', 'A', now)]), { push: [], hold: [] }, 'there already');
});
test('a night of attacks made at random: never two messages about one attacker within the hour, none for one far off, and each in time or not at all', () => {
  let seed = 859; const rnd = n => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  let sent = 0, late = 0;
  for (let k = 0; k < 200; k++) {
    const list = Array.from({ length: 1 + rnd(12) }, (_, i) => ({ t: at(22) + rnd(600) * MIN, ...w('m' + i, 'ABC'[rnd(3)], 0) })).map(x => ({ ...x, end: x.t + (5 + rnd(300)) * MIN })), out = [];
    let p = {}, q = list.map(x => ({ at: x.t, x }));
    while (q.length) {
      q.sort((a, b) => a.at - b.at); const now = q[0].at, due = q.filter(e => e.at === now); q = q.filter(e => e.at !== now);
      const r = C.tellPush(due.map(e => e.x), { me: NIGHT, now, p }); p = r.p;
      for (const m of r.push) out.push({ now, f: m.f, list: m.list }); for (const h of r.hold) { assert.ok(h.at > now); q.push({ at: h.at, x: list.find(x => x.x === h.x) }); }
    }
    const told = out.flatMap(m => m.list.map(l => l.x)); assert.equal(new Set(told).size, told.length, 'each once');
    for (const m of out) { const quiet = C.quietUntil(m.now, NIGHT); for (const l of m.list) { assert.ok(l.end > m.now); if (quiet) assert.ok(l.end - m.now <= HOUR); } if (quiet) assert.ok(!out.some(o => o !== m && o.f === m.f && o.now <= m.now && m.now - o.now < HOUR), 'one an hour'); }
    sent += told.length; late += list.length - told.length;
    /* one nobody was told of came within the hour after a message about the same attacker */
    for (const x of list) if (!told.includes(x.x)) assert.ok(out.some(o => o.f === x.f && o.now > x.end - 2 * HOUR && o.now < x.end), 'told of that attacker all the same');
  }
  assert.ok(sent > 600 && late > 20, [sent, late].join());
});

/* ── letters ── */
test('the first letter goes at once, the rest together an hour after it', () => {
  const now = at(14), a = w('a', 'A', now + HOUR), b = w('b', 'B', now + 2 * HOUR);
  assert.deepEqual(C.tellMail([a, b], { now }), { send: [a, b], g: [], at: null }); assert.deepEqual(C.tellMail([a], { now, l: now - HOUR }).send, [a]);
  assert.deepEqual(C.tellMail([b], { now, l: now - 10 * MIN }), { send: null, g: [b], at: now + 50 * MIN });
  assert.deepEqual(C.tellMail([b], { now, l: now - 70 * MIN, g: [a] }), { send: null, g: [a, b], at: now }, 'one is being gathered: it goes with that');
  assert.deepEqual(C.tellMail([], { now, l: now, g: [a] }), { send: null, g: [a], at: null });
  assert.equal(C.tellMail([b], { now, l: now, g: Array.from({ length: 80 }, () => a) }).g.length, C.TELL_KEEP);
});
test('a gathered letter leaves out what its player has seen since and what turned back, and says what was due already', () => {
  const now = at(15), g = [w('seen', 'A', now + HOUR, { sn: 5 }), w('back', 'A', now + HOUR, { sn: 50 }), w('on', 'A', now + HOUR, { sn: 50 }), w('due', 'B', now - MIN, { sn: 50 })];
  const live = new Map([['seen', g[0]], ['on', { ...g[2], end: now + 90 * MIN }]]);
  assert.deepEqual(C.tellGathered(g, { live, seen: 20, now }).map(x => [x.x, x.past, x.end]), [['due', true, now - MIN], ['on', false, now + 90 * MIN]], 'with the time it has now');
  assert.deepEqual(C.tellGathered(undefined, { live, seen: 0, now }), []);
});
test('the words of a push message: who, near what, and when on their own clock; within what a device shows', () => {
  const now = at(14), a = { ...w('a', 'A', now + 32 * MIN), where: 'near Braskholm' };
  assert.deepEqual(C.pushWords('Ardent', [a], now, AMS), { title: 'Troops of Ardent are coming', body: 'They reach one of your hexes near Braskholm at 14:32. Open the map to see which.' });
  assert.match(C.pushWords('Ardent', [{ ...a, where: '' }, a], now, '').body, /^2 attacks are on their way\. The first reaches one of your hexes in 32 minutes\. Open the map to see them\.$/);
  assert.equal(C.tellTime(now + MIN, now, ''), 'in 1 minute'); assert.equal(C.tellTime(now + 5 * HOUR, now, ''), 'in 5 hours');
  const long = C.pushWords('W'.repeat(60), [{ ...a, where: 'near ' + 'x'.repeat(40) }, a], now, AMS); assert.ok(long.title.length <= 120 && long.body.length <= 200);
});
test('a hex is named after the nation’s own nearest city, and after nothing when none is near', () => {
  const rec = { capital: 'Braskholm', loc: { r: 10, c: 10 }, cities: [{ c: 15 * 40 + 12, nm: 'Odde' }, { c: 'x', nm: 'Bad' }, null, { c: 3 }] };
  assert.deepEqual([410, 611, 9 * 40 + 11, 30 * 40 + 39].map(c => T.hexWhere(rec, c, 40)), ['near Braskholm', 'near Odde', 'near Braskholm', '']);
  for (const [r, c, n] of [[{}, 5, 40], [rec, 410, 0], [{ loc: { r: 1, c: 1 } }, 41, 40]]) assert.equal(T.hexWhere(r, c, n), '');
});

/* ── on the server: on a line of land of the Reach's own map (as test/ca-warnings.test.mjs) ── */
const REG = 'forbidden', OFF = caPartsOf(null), T0 = 1_700_000_000_000, NOW = at(14);
const CONF = { v: 9, vals: { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN } };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const TANK = 'landship', M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift(); if (dist.get(c) === 10) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], OUT = L.slice(0, 7), OUTG = 'o'.repeat(6) + 'e';
const div = (n, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: [{ m: TANK, x: 0, pk: 60, u: { 1: 60 }, wc: 0 }], ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const wars = (...u) => Object.fromEntries(u.map(x => [x, { t: T0, g: 'c' }]));
const cap = c => ({ r: Math.floor(c / M.cols), c: c % M.cols });
const SUB = { s: [{ e: 'https://push.test/1', k: { p256dh: 'x', auth: 'y' }, at: 1 }] }, ACC = { e: 'brask@x.test', ok: true, p: defaultPrefs(), tok: 'tok_1234567890' };
function world({ sub = true, mail = true, tel, b = {}, foe = 'nB', more = {} } = {}) {
  const side = (u, rec, base, units, divs) => ({ ['nations/' + u]: { reg: REG, name: rec.name, army: 1, j: JSON.stringify({ pop: 20, ...rec }) }, ['caLedger/' + u]: ledger(units), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] }, [`caForces/${u}/bas/b1`]: { reg: REG, c: base, lv: 1, at: 0 } });
  return fakeDb({ ...side('nA', { name: 'Ardent', wars: wars(foe) }, L[0], { [TANK]: 180 }, { d1: div(1), d2: div(2), d3: div(3) }), ...side('nB', { name: 'Brask', capital: 'Braskholm', loc: cap(L[8]), ...b }, L[10], { boltRifle: 400 }, {}),
    ...(sub ? { 'pushSubs/nB': SUB } : {}), ...(mail ? { 'mailAccounts/nB': ACC } : {}), ...(tel ? { 'caForces/nB/tel/me': { v: 1, t: 1, reg: REG, ...tel } } : {}), ...more });
}
const get = (db, p) => db.store.get(p), col = (db, c) => [...db.store].filter(([p]) => p.startsWith(c + '/') && p.split('/').length === 2).map(([p, d]) => ({ id: p.split('/')[1], ...J(d) }));
const dues = (db, k) => col(db, 'caDue').filter(d => d.k === k), pushes = db => col(db, 'pushOutbox'), mails = db => col(db, 'mailOutbox'), tel = db => J(get(db, 'caForces/nB/tel/me') || {});
const depart = (db, { d = 'd1', now = NOW, h = OUT, g = OUTG, foe = 'nB' } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now,
  q: MS.marchInput({ rv: get(db, 'caForces/nA').rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const run = async (db, now) => { const r = await R.resolveRegion(db, REG, { now, by: 'test', parts: OFF, conf: CONF, dice: () => 0, key: KEY }); for (const e of r.ev) if (e.why) throw new Error(e.k + ': ' + e.why); return r; };
const look = (db, id) => K.marchWhen(get(db, `caForces/nA/mar/${id}`), 0.9), endOf = (db, id) => get(db, `caForces/nA/mar/${id}`).end;

test('an attack that is seen: one push message to each device and one letter, that say who, near what and when, and no more', async () => {
  const db = world({ tel: { z: AMS } }), a = await depart(db), t = look(db, a.id), end = endOf(db, a.id);
  await run(db, t - 1); assert.deepEqual([pushes(db), mails(db)], [[], []], 'nothing before it is seen'); await run(db, t);
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: AMS, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(end), [p] = pushes(db), [l] = mails(db);
  assert.equal(pushes(db).length, 1); assert.equal(p.to, 'nB'); assert.deepEqual(p.payload, { title: 'Troops of Ardent are coming', body: `They reach one of your hexes near Braskholm at ${clock}. Open the map to see which.`, tag: 'warn-nA', url: '/#map' });
  assert.equal(p.urgency, 'high'); assert.equal(p.ttl, Math.round((end - t) / 1000), 'kept no longer than until it is there');
  assert.equal(mails(db).length, 1); assert.equal(l.to, 'brask@x.test'); assert.equal(l.subject, 'Troops of Ardent are coming'); assert.match(l.text, new RegExp(`Troops of Ardent reach one of your hexes near Braskholm on Tue ${clock}\\.`));
  for (const x of [JSON.stringify(p), l.html + l.text]) for (const no of [a.id, 'd1', TANK, 'Division', '60', String(HEX)]) assert.ok(!x.replace(/#[0-9a-f]{3,8}|\d+px|\d+%/gi, '').includes(no) || no === '60', no);
  assert.deepEqual(tel(db), { v: 1, t, reg: REG, z: AMS, p: { nA: t }, l: t }, 'what is kept'); assert.deepEqual(dues(db, 'tell'), []);
  await run(db, t + 1); assert.equal(pushes(db).length + mails(db).length, 2, 'once');
});
test('nobody else is told: not a nation with no device and no address, one that turned both off, a computer nation, nor of a move', async () => {
  for (const o of [{ sub: false, mail: false }, { tel: { on: 0 }, more: { 'mailAccounts/nB': { ...ACC, p: { ...ACC.p, warn: false } } } }, { more: { 'mailAccounts/nB': { ...ACC, ok: false }, 'pushSubs/nB': { s: [] } } }]) {
    const db = world(o), a = await depart(db); await run(db, look(db, a.id)); assert.ok(get(db, `caForces/nB/wrn/${a.id}`), 'the bell and the map have it'); assert.deepEqual([pushes(db), mails(db)], [[], []]); if (!o.tel) assert.equal(get(db, 'caForces/nB/tel/me'), undefined);
  }
  const quiet = world(); await T.warnTell(quiet, [{ u: 'npc-iron', x: 'm1' }, { u: 'nB', x: 'nothere' }, { u: 'nB', x: 'm2', held: true }, { u: 'nB' }], { reg: REG, parts: OFF, now: NOW, add: () => { throw new Error('no'); } }); assert.deepEqual([pushes(quiet), mails(quiet), tel(quiet)], [[], [], {}], 'a warning that is not there is told to nobody');
  const mv = world(); const m = await depart(mv, { h: L.slice(0, 5), g: 'ooooo' }); await run(mv, endOf(mv, m.id)); assert.deepEqual([pushes(mv), mails(mv)], [[], []]);
  /* the one place that tells of a warning is where the server writes one it has seen (idea 447) */
  const files = ['ca-warn-due', 'ca-resolver', 'ca-warnings', 'ca-march', 'ca-march-due', 'ca-war-due', 'civic', 'index', 'regionchat', 'letters'].filter(f => /TELL_KIND, u:|warnTell\(/.test(read(`functions/${f}.js`))); assert.deepEqual(files, ['ca-warn-due', 'ca-resolver']);
  assert.equal(read('functions/ca-warn-due.js').match(/ctx\.tell\.push/g).length, 1); assert.match(read('functions/ca-warn-due.js'), /warnSet\(tx, db[^\n]*\n[^]{0,700}?\n\s+keep\(W2\);\n[^\n]*\n\s+if \(ctx\.tell\) ctx\.tell\.push\(\{ k: TELL_KIND, u: A\.foe, x \}\);/);
});
test('no letter for what came while its player was in the game; the push message comes all the same', async () => {
  const db = world(), a = await depart(db), t = look(db, a.id); db.store.set('presence/nB', { t: t - 2 * MIN }); await run(db, t); assert.deepEqual([pushes(db).length, mails(db).length], [1, 0]); assert.equal(tel(db).l, undefined);
  const away = world(), b = await depart(away); away.store.set('presence/nB', { t: { toMillis: () => 5 } }); await run(away, look(away, b.id)); assert.equal(mails(away).length, 1);
});
/* warnings as the server keeps them, told as a run tells them */
const warning = (sn, end, f = 'nA') => ({ reg: REG, v: 1, t: sn, l: 1, sn, c: HEX, f, end }), wrn = x => 'caForces/nB/wrn/' + x;
const go = (db, now, ...x) => T.warnTell(db, x.map(x => ({ u: 'nB', x })), { reg: REG, parts: OFF, now, add: (tx, o) => R.dueAdd(tx, db, { reg: REG, parts: OFF, now, ...o }) });
test('letters after the first are gathered into one, an hour later (a quarter in the Reach), without what turned back or was seen in the game', async () => {
  const t = NOW, db = world({ sub: false, tel: { z: AMS } }), late = t + 15 * MIN, see = (x, sn, end) => db.store.set(wrn(x), warning(sn, end));
  see('m1', t, t + 30 * MIN); await go(db, t, 'm1'); assert.equal(mails(db).length, 1);
  see('m2', t + MIN, t + 40 * MIN); await go(db, t + MIN, 'm2'); see('m3', t + 5 * MIN, t + 50 * MIN); see('m4', t + 5 * MIN, t + 10 * MIN); await go(db, t + 5 * MIN, 'm3', 'm4'); see('m5', t + 6 * MIN, t + 55 * MIN); await go(db, t + 6 * MIN, 'm5');
  assert.equal(mails(db).length, 1); assert.deepEqual(dues(db, 'tell').map(d => [d.u, d.x, d.at]), [['nB', undefined, late]], 'one event for them all'); assert.deepEqual(tel(db).g.map(w => w.x), ['m2', 'm3', 'm4', 'm5']);
  db.store.delete(wrn('m5')); db.store.delete(wrn('m4')); db.store.set('presence/nB', { t: t + 2 * MIN }); await run(db, late);
  const l = mails(db).find(m => /border patrols/i.test(m.html) && m.subject.startsWith('An attack')); assert.equal(mails(db).length, 2);
  assert.deepEqual(l.text.match(/^- .*/gm), ['- Troops of Ardent were due at one of your hexes near Braskholm on Tue 14:10.', '- Troops of Ardent reach one of your hexes near Braskholm on Tue 14:50.'], 'not m2, seen in the game, nor m5, turned back');
  assert.deepEqual([tel(db).g, tel(db).gd, tel(db).l], [undefined, undefined, late]); assert.deepEqual(dues(db, 'tell'), []);
  /* one that comes while another is gathered goes with it; one that comes long after goes at once; and one letter fewer when all were seen */
  see('m6', late + MIN, late + 50 * MIN); await go(db, late + MIN, 'm6'); db.store.set('presence/nB', { t: late + 2 * MIN }); await run(db, late + 15 * MIN); assert.equal(mails(db).length, 2, 'no letter with nothing in it'); assert.equal(tel(db).g, undefined);
  see('m7', late + 20 * MIN, late + 50 * MIN); await go(db, late + 20 * MIN, 'm7'); assert.equal(mails(db).length, 3);
});
test('in quiet hours: a warning held back is told when it may be, on the region’s clock, and never once its march has turned back', async () => {
  /* set out in the Amsterdam night, with a quarter of an hour (the Reach's hour) as near */
  const night = at(23), w0 = { reg: REG, v: 1, t: night, l: 1, sn: night, c: HEX, f: 'nA' }, end = night + 40 * MIN;
  const base = () => world({ mail: false, tel: { z: AMS }, more: { 'caForces/nB/wrn/m1': { ...w0, end } } }), db = base();
  await go(db, night, 'm1'); assert.deepEqual(pushes(db), []); assert.deepEqual(dues(db, 'tell').map(d => [d.u, d.x, d.at]), [['nB', 'm1', end - 15 * MIN]]); assert.deepEqual(tel(db).h, { m1: end - 15 * MIN });
  await run(db, end - 15 * MIN - 1); assert.deepEqual(pushes(db), []); await run(db, end - 15 * MIN); assert.equal(pushes(db).length, 1); assert.equal(pushes(db)[0].ttl, 15 * 60); assert.equal(tel(db).h, undefined);
  await run(db, end - 1); assert.equal(pushes(db).length, 1);
  /* the same attacker again within the quarter: held until it is over, and then once */
  db.store.set('caForces/nB/wrn/m2', { ...w0, end: end + 5 * MIN }); await go(db, end - 10 * MIN, 'm2'); assert.equal(pushes(db).length, 1); await run(db, end); assert.equal(pushes(db).length, 2); assert.deepEqual(dues(db, 'tell'), []);
  /* turned back while it was held; and chosen off since */
  const back = base(); await go(back, night, 'm1'); back.store.delete('caForces/nB/wrn/m1'); await run(back, end); assert.deepEqual([pushes(back), dues(back, 'tell')], [[], []]);
  const off = base(); await go(off, night, 'm1'); off.store.set('caForces/nB/tel/me', { ...tel(off), on: 0 }); await run(off, end - 15 * MIN); assert.deepEqual(pushes(off), []);
  /* with no quiet hours it goes at once */
  const none = world({ mail: false, tel: { z: AMS, q: 0 }, more: { 'caForces/nB/wrn/m1': { ...w0, end } } }); await go(none, night, 'm1'); assert.equal(pushes(none).length, 1);
});
test('a message that cannot be sent keeps nobody else waiting, and the run is done all the same', async () => {
  const db = world(), a = await depart(db), g = db.getAll; db.collection = (c => function (n) { if (n === 'pushOutbox') return { add: async () => { throw new Error('down'); } }; return c.call(db, n); })(db.collection);
  const was = console.warn, said = []; console.warn = (...x) => said.push(x.join(' ')); try { const r = await run(db, look(db, a.id)); assert.ok(r.ev.length); } finally { console.warn = was; } assert.equal(mails(db).length, 1); assert.ok(said.some(s => /ca-warn push nB down/.test(s))); assert.equal(db.getAll, g);
});
test('who asks the server to look learns nothing of it, and one run is counted without it', () => {
  assert.match(read('functions/index.js'), /n: r\.ev\.filter\(e => e\.k !== 'warn' && e\.k !== 'tell' && e\.k !== 'pass' && e\.k !== 'ask'\)\.length/);
  assert.equal(R.RES_KINDS.tell, T.TELL_DUE);
});

/* ── the choices ── */
test('caWarnMe keeps only what is named, for the player themself, and asked with nothing it writes nothing', async () => {
  const db = world({ tel: { p: { nA: 5 }, l: 7 } }), me = { uid: 'nB', token: {} }, ask = (d, auth = me) => T.caWarnMeOp(db, auth, { op: 'caWarnMe', ...d }, NOW);
  assert.deepEqual(await ask({}), { ok: true, me: { on: true, q: [22, 8], z: '' } }); assert.equal(tel(db).t, 1, 'not written');
  assert.deepEqual(await ask({ z: AMS }), { ok: true, me: { on: true, q: [22, 8], z: AMS } }); assert.deepEqual(await ask({ on: false }), { ok: true, me: { on: false, q: [22, 8], z: AMS } });
  assert.deepEqual((await ask({ q: 0, on: true })).me, { on: true, q: null, z: AMS }); assert.deepEqual((await ask({ q: [23, 6] })).me.q, [23, 6]);
  assert.deepEqual(tel(db), { v: 1, t: NOW, reg: REG, p: { nA: 5 }, l: 7, z: AMS, q: [23, 6] }, 'and what was sent stays');
  for (const bad of [{ on: 1 }, { q: [5] }, { q: [5, 5] }, { q: [5, 24] }, { q: true }, { z: 'x y' }, { z: 5 }]) await assert.rejects(ask(bad), e => e.details.code === 'ca_warn_bad', JSON.stringify(bad));
  await assert.rejects(ask({}, null)); await assert.rejects(ask({}, { uid: 'nobody', token: {} }), e => e.details.code === 'ca_warn_nation');
  assert.ok(CA_OPS.ca1.includes('caWarnMe')); assert.equal(caPartOf('caWarnMe'), 'ca1'); assert.match(read('functions/civic.js'), /if \(isWarnMeOp\(d\.op\)\) return caWarnMeOp\(db, req\.auth, d\);/);
});
test('dark: a real region refuses, and nothing is written there, while ca1 is off', async () => {
  const db = fakeDb({ 'nations/nB': { reg: 'meridian', name: 'Brask' } }), n = db.store.size;
  await assert.rejects(T.caWarnMeOp(db, { uid: 'nB', token: {} }, { on: false }, NOW), e => e.details.code === 'ca_off'); assert.equal(db.store.size, n);
  await assert.rejects(R.resolveRegion(db, 'meridian', { now: NOW, parts: OFF }), e => e.details.code === 'ca_off');
});

/* ── the letter ── */
test('the letter: one attack, several, and those that were due before it went; every word of a player made safe', () => {
  const cfg = { site: 'https://x.test' }, o = { to: 'b@x.test', nation: 'Brask', z: AMS, tok: 'T' }, row = (by, end, more = {}) => ({ by, where: 'near Braskholm', end, past: false, ...more });
  const a = warnLetter(cfg, { ...o, rows: [row('Ardent <b>', at(14, 32))] }); assert.equal(a.subject, 'Troops of Ardent <b> are coming'); assert.match(a.text, /- Troops of Ardent <b> reach one of your hexes near Braskholm on Tue 14:32\./); assert.match(a.html, /Ardent &lt;b&gt;/); assert.match(a.html, />They arrive on Tue 14:32</); assert.doesNotMatch(a.html, /Ardent <b>|undefined|NaN/);
  assert.equal(a.unsub, 'https://x.test/mail?t=T'); assert.match(a.html, /https:\/\/x\.test\/#map/); assert.match(a.html, /Stop these letters/);
  const b = warnLetter(cfg, { ...o, z: '', more: 3, rows: [row('Corvin', at(13), { past: true, where: '' }), row('Ardent', at(14, 32)), row('Ardent', at(15))] }); assert.equal(b.subject, '5 attacks on Brask are on the way'); assert.match(b.text, /Troops of Corvin were due at one of your hexes on Tue 12:00 UTC\./); assert.match(b.text, /And 3 more\./); assert.match(b.html, />The first arrives on Tue 13:32 UTC</);
  const c = warnLetter(cfg, { ...o, nation: '', rows: [row('Corvin', at(13), { past: true })] }); assert.equal(c.subject, 'Troops of Corvin came to your land'); assert.match(c.html, /They were due before this letter could go/); assert.equal(warnLetter(cfg, { ...o, rows: [row('A', 1, { past: true }), row('B', 2, { past: true })] }).subject, 'Attacks on Brask');
  assert.equal(warnLetter(cfg, { ...o, rows: [row('A', at(9)), row('B', at(9), { past: true })] }).subject, 'An attack on Brask is on the way');
});
test('the choice of letters: on by itself, and for an account that chose before, as it chose for war', () => {
  assert.equal(defaultPrefs().warn, true); assert.equal(cleanPrefs({ war: false }).warn, false); assert.equal(cleanPrefs({ war: true }).warn, true); assert.equal(cleanPrefs({ war: false, warn: true }).warn, true); assert.equal(cleanPrefs({ war: true, warn: false }).warn, false); assert.equal(cleanPrefs({}).warn, true);
  const none = Object.fromEntries(['msg', 'now', 'war', 'dip', 'news', 'away'].map(k => [k, false])); assert.ok(Object.values(cleanPrefs(none)).every(v => v === false), 'someone who stopped every letter gets none');
  assert.match(read('functions/mail.js'), /cleanPrefs\(\{ \.\.\.cleanPrefs\(s\.get\('p'\)\), /, 'a page that does not know a kind leaves it as it was');
});

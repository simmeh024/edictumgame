// Spies in the fog of war (functions/ca-spy.js, functions/ca-spy-core.js; docs/ca-spies.md; #853; ideas 96, 433 and 458 in the
// private design document). This checks that:
//   - no spy result holds a private forces document: the file has its listed fields and no others, the exact figures of what the
//     nation holds are nowhere in it, nor in the asker's documents, and the page copies no exact army either;
//   - a range holds the truth, is no wider than its number says, does not have it in the middle, and is the same for every
//     mission and every spy until the truth leaves it;
//   - one mission writes one file, only for a mission in the asker's saved record that succeeded;
//   - the weekly limit, by the server's clock and count, whatever the record forgets; and the power gap, with what opens it;
//   - how long a file counts for the odds of an attack (test/ca-odds.test.mjs has the odds themselves);
//   - the page: the limit said before the mission, a refused one taken back whole, the file asked for once and shown;
//   - dark: nothing is read, refused or drawn in a real region while ca1 is off.
//   node --test test/ca-spies.test.mjs (in test:fx); in a real page on the emulators, test/ca-spies-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as C from '../functions/ca-spy-core.js';
import * as P from '../functions/ca-spy.js';
import * as F from '../functions/ca-forces.js';
import * as W from '../functions/ca-power.js';
import { armyOf, strCfg } from '../functions/ca-strength.js';
import { designsOf } from '../functions/ca-designs.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', DAY = 86400000, NOW = 1_800_000_000_000, WEEK = regionMs(REG, C.SPY_WEEK);
/* made-up widths, not the game's: those are set in the portal and are in no file */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'spy.divs': 2, 'spy.strength': 0.4, 'spy.fresh': 10 };
const cfg = (more = {}) => ({ v: 3, vals: { ...VALS, ...more } }), SALT = 'a-salt-of-the-tests';
const RIFLE = 'boltRifle', TANK = 'landship';
const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => (Object.keys(units).length === 0 ? ledgerEmpty() : ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: NOW - 30 * DAY, o: 'test' }).head);
const sumOf = div => Object.values(div).flatMap(d => d.s).reduce((o, s) => ({ ...o, [s.m]: (o[s.m] || 0) + s.u[1] }), {});

/* covert operations whose roll succeeds or fails, as the game makes them */
let nr = 0;
const op = (k, more = {}) => { for (;;) { const o = { id: 'op' + (nr++).toString(36), k, tg: 'nB', tn: 'Brask', t: NOW - 60000, rg: REG, p: 0.5, x: 0.3, ai: 0, ...more }; if (C.spyRoll(o) === !more.fails) { delete o.fails; return o; } } };
const nation = (o, reg) => ({ reg, name: o.nm, pop: o.pop, army: 1, ts: { toMillis: () => o.ts ?? NOW - 60000 }, j: JSON.stringify({ name: o.nm, pop: o.pop, popAt: NOW, pk: o.pop, founded: NOW - 90 * DAY, ...(o.rec || {}) }) });
const DIV = { d1: division(1, [slot(TANK, 40, 700)]), d2: division(2, [slot(RIFLE, 37), slot(TANK, 13)]), d3: division(3, [slot(RIFLE, 60)], { mr: 'm1' }) };
function world({ a = {}, b = {}, reg = REG, more = {} } = {}) {
  const side = (u, o) => ({ ['nations/' + u]: nation(o, reg), ['nationx/' + u]: { j: JSON.stringify(o.half || {}) }, ['caLedger/' + u]: ledger(o.units || sumOf(o.div || DIV)),
    ['caForces/' + u]: { div: o.div || DIV, rs: {}, rv: 1, reg, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [{ id: 'b1', hex: 5, lv: 1 }] } });
  return fakeDb({ ...side('nA', { nm: 'Ardent', pop: 20, ...a }), ...side('nB', { nm: 'Brask', pop: 20, ...b }), ...side('nC', { nm: 'Corvo', pop: 20 }), ...more });
}
const get = (db, p) => db.store.get(p);
const ask = (db, { uid = 'nA', d = 'nB', reg = REG, parts = OFF, c = cfg(), now = NOW } = {}) => db.runTransaction(tx => P.spyAnswer(tx, db, { uid, reg, parts, cfg: c, d, salt: SALT, now }));
const strength = div => armyOf(ledger(sumOf(div)), designsOf({}, [RIFLE, TANK]), { div }, strCfg(k => VALS[k]).cfg).total;

/* ── ranges ── */

test('a range holds the truth, is no wider than its number says, and the truth is anywhere in it', () => {
  let low = 0, high = 0;
  for (let i = 0; i < 4000; i++) {
    const ph = (i * 0.618034) % 1, by = 1 + i % 3, n = i % 41, [a, b] = C.countRange(n, by, ph);
    assert.ok(Number.isInteger(a) && a >= 0 && a <= n && n <= b && b - a <= 2 * by, `${n} in ${a} to ${b}`);
    const s = 0.1 + (i % 5) * 0.15, x = Math.exp(i % 97 / 9) * 1.37, [l, h] = C.strengthRange(x, s, ph), q = (1 + s) / (1 - s);
    assert.ok(l <= x && x <= h, `${x} in ${l} to ${h}`);
    assert.ok(h - 1 <= q * (l + 1) + 1e-6, `${l} to ${h} is wider than ${s}`);
    if (x > 60) { const at = Math.log(x / l) / Math.log(h / l); if (at < 0.25) low++; if (at > 0.75) high++; }
  }
  assert.ok(low > 200 && high > 200, 'near either end as often as not: the middle says nothing');
  assert.deepEqual(C.countRange(7, 0, 0.9), [7, 7]);
  assert.equal(C.strengthRange(0, 0.45, 0.4)[0], 0); assert.deepEqual(C.strengthRange(0, 0.45, 0.4), C.strengthRange(0.9, 0.45, 0.4), 'nothing and next to nothing read the same');
});

test('the same rung for every mission and every spy, until the truth leaves it; another nation has another ladder', () => {
  const at = P.phaseOf(SALT, 'nB', 'strength'), rungs = new Set(), x0 = 100, r0 = C.strengthRange(x0, 0.4, at);
  for (let x = r0[0] + 1; x < r0[1] - 1; x++) assert.deepEqual(C.strengthRange(x, 0.4, at), r0, 'ten missions narrow nothing');
  assert.notDeepEqual(C.strengthRange(r0[1] + 2, 0.4, at), r0);
  for (let i = 0; i < 40; i++) rungs.add(P.phaseOf(SALT, 'n' + i, 'strength').toFixed(3));
  assert.ok(rungs.size > 35); assert.ok([...rungs].every(p => p >= 0 && p < 1));
  assert.notEqual(P.phaseOf('another secret', 'nB', 'strength'), at, 'it hangs on the server’s secret');
  assert.notEqual(P.phaseOf(SALT, 'nB', 'divs'), at);
});

/* ── the file ── */

test('no spy result holds a private forces document', async () => {
  const g = op('g'), db = world({ a: { rec: { cov: [g] } }, more: { 'caForces/nB/des/landship': { ws: 'tanks', br: 'tanks', tier: 1, m: TANK, sec: [2, 1, 0, 0, 0, 3], mark: 1, mk: { 1: { sb: 0, sec: [0, 0, 0, 0, 0, 0] } }, nm: 'Secret Name', v: 1, t: 0, reg: REG } } });
  const r = await ask(db), f = r.f, s = strength(DIV);
  assert.deepEqual(Object.keys(f).sort(), ['dv', 'i', 'md', 'st', 't']); assert.deepEqual([f.i, f.t], ['g' + g.id, NOW]);
  assert.ok(f.dv[0] <= 3 && f.dv[1] >= 3 && f.dv[1] > f.dv[0]); assert.ok(f.st[0] < s && s < f.st[1] && f.st[1] / f.st[0] > 1.5, `${s} in ${f.st}`);
  assert.deepEqual(f.md, [RIFLE, TANK], 'the models’ names, once each, without how many');
  /* written for the asker alone, and only that: no unit count, mark, experience, readiness, base, march, design or given name */
  const doc = get(db, 'caForces/nA/spy/nB');
  assert.deepEqual(Object.keys(doc).sort(), ['f', 'reg', 't', 'v']); assert.deepEqual(doc.f, f);
  const said = JSON.stringify([r, doc]);
  for (const no of ['"u"', '"pk"', '"rd"', '"mr"', '"sec"', '"mk"', '"div"', 'Secret', 'm1', '"b1"', '700', String(s), String(Math.round(s))]) assert.ok(!said.includes(no), no);
  const other = [...db.store.keys()].filter(k => k.startsWith('caForces/nA')); assert.deepEqual(other.sort(), ['caForces/nA', 'caForces/nA/spy/nB']);
  /* the writer makes the view's fields and no others, whatever it is handed */
  const blur = { divs: 3, strength: 0.5, at: () => 0.5 }, v = F.viewOf('spy', { divisions: 4, strength: 90, models: [TANK, 'a/b', 7], div: DIV, bases: [{ id: 'b1', hex: 3, lv: 1 }], power: 9, reserve: 5 }, { blur });
  assert.deepEqual(Object.keys(v).sort(), ['dv', 'md', 'st']); assert.deepEqual(v.md, [TANK]);
  assert.throws(() => F.viewOf('spy', { divisions: 4, strength: 90 }), e => code(e) === 'ca_view', 'never without its ranges');
  assert.deepEqual(F.viewOf('public', { divisions: 4, strength: 90, models: [TANK], bases: [] }), { bases: [] }, 'and the public summary none of it');
});

test('one mission, one file: only for a mission that succeeded, within a day, of this nation, here', async () => {
  const g = op('g'), db = world({ a: { rec: { cov: [g] } } }), first = await ask(db);
  db.store.set('caForces/nB', { ...get(db, 'caForces/nB'), div: { d1: division(1, [slot(TANK, 1)]) } });
  assert.deepEqual(await ask(db, { now: NOW + 5000 }), first, 'asked again: the file it has, though the army has changed');
  const g2 = op('g', { t: NOW + 1000 }); db.store.set('nations/nA', nation({ nm: 'Ardent', pop: 20, rec: { cov: [g2, g] } }, REG));
  const next = await ask(db, { now: NOW + 6000 }); assert.equal(next.f.i, 'g' + g2.id); assert.ok(next.f.st[1] < first.f.st[0]); assert.deepEqual(next.f.md, [TANK]);
  const none = async (rec, half = {}, o = {}) => assert.rejects(ask(world({ a: { rec, half } }), o), e => code(e) === 'ca_spy_none');
  await none({}); await none({ cov: [op('g', { fails: true })] }); await none({ cov: [op('m')] }); await none({ cov: [op('s')] });
  await none({ cov: [op('g', { tg: 'nC' })] }); await none({ cov: [op('g', { rg: 'meridian' })] }); await none({ cov: [op('g', { t: NOW - DAY - 1 })] }); await none({ cov: [op('g', { t: NOW + DAY })] });
  /* a device's clock ahead of the server's: its mission is read all the same */
  const early = op('g', { t: NOW + 3600000 }); assert.equal((await ask(world({ a: { rec: { cov: [early] } } }))).f.i, 'g' + early.id);
  /* a military mission that brought a dossier home does as well; one that read nothing does not */
  for (const k of C.SPY_READS) assert.equal((await ask(world({ a: { half: { intel: [{ t: NOW - 5, tg: 'nB', k }] } } }))).f.i, 'w' + (NOW - 5));
  for (const k of ['caught', 'nothing', 'survey', 'theft', 'sabotage']) await none({}, { intel: [{ t: NOW - 5, tg: 'nB', k }] });
  /* a nation without a division, and one without a ledger at all */
  const bare = await ask(world({ a: { rec: { cov: [g] } }, b: { div: {}, units: {} } })); assert.equal(bare.f.dv[0], 0); assert.equal(bare.f.st[0], 0); assert.deepEqual(bare.f.md, []);
});

test('what it refuses, in words, and dark while ca1 is off', async () => {
  const g = op('g'), A = { a: { rec: { cov: [g] } } }, no = async (o, w, want, say) => assert.rejects(ask(world(w), o), e => { assert.equal(code(e), want); assert.match(e.message, say); return true; });
  await no({ d: 'nA' }, A, 'ca_spy_bad', /another player/); await no({ d: 'npc-x' }, A, 'ca_spy_bad', /another player/); await no({ d: 'a/b' }, A, 'ca_spy_bad', /another player/);
  await no({ d: 'nZ' }, A, 'ca_spy_gone', /not in your region/);
  for (const k of ['spy.divs', 'spy.strength']) await no({ c: cfg({ [k]: null }) }, A, 'ca_spy_cfg', /not ready yet/);
  await no({ c: cfg({ 'strength.exp': null }) }, A, 'ca_spy_cfg', /not ready yet/);
  const M = { a: { rec: { cov: [{ ...g, rg: 'meridian' }] } }, reg: 'meridian' };
  await no({ reg: 'meridian', parts: OFF }, M, 'ca_off', /not open yet/);
  assert.ok(CA_OPS.ca1.includes('caSpy')); assert.equal(caPartOf('caSpy'), 'ca1'); assert.ok(P.isSpyOp('caSpy') && !P.isSpyOp('caPower'));
  for (const k of ['spy.divs', 'spy.strength', 'spy.fresh']) { assert.equal(SCHEMA.entries[k].secret, true); assert.ok(!('def' in SCHEMA.entries[k]), 'a secret number has no value in a public file'); }
  assert.match(read('firestore.rules'), /match \/referee\/\{doc\} \{\s*allow read: if doc == 'pub';/, 'the ladder’s secret, referee/spy, is read by nobody');
});

/* ── how often ── */

/* the save that brings new missions, as functions/civic.js settles it */
const times = L => (L || []).map(x => x.t);
const save = async (db, { cov = [], intel = null, before = {}, was = '{}', now = NOW, last = NOW - 3600000, vals = VALS, parts = OFF, reg = REG, n = {} } = {}) => db.runTransaction(async tx => {
  const S = await P.spySaves(tx, db, { uid: 'nA', reg, before, n: { ...before, ...n, cov: cov.concat(before.cov || []) }, half: intel ? { was, now: JSON.stringify({ intel }) } : null, npc: id => id === 'haalesh', last, now, vals, parts });
  if (S) P.spyNote(tx, db, S); return S;
});
const refused = (p, want, i, say) => assert.rejects(p, e => { assert.equal(code(e), want); assert.equal(e.details.d, 'nB'); if (i) assert.equal(e.details.i, i); if (say) assert.match(e.message, say); return true; });

test('the weekly limit: so many a week against one nation, counted by the server', async () => {
  const db = world(), a = op('s'), b = op('d'), c = op('c');
  await save(db, { cov: [a] }); assert.deepEqual(get(db, 'caForces/nA/spy/nB').w, [{ t: a.t, m: `s|${a.id}|${a.t}` }]);
  /* allowed, then lost on its way: the same mission comes again and counts once (the older way of saving counts with its permit) */
  for (let i = 0; i < 3; i++) await save(db, { cov: [a] }); assert.equal(get(db, 'caForces/nA/spy/nB').w.length, 1);
  await save(db, { cov: [b], before: { cov: [a] } }); assert.equal(get(db, 'caForces/nA/spy/nB').w.length, 2);
  await refused(save(db, { cov: [c], before: { cov: [b, a] } }), 'ca_spy_week', c.id, /^You have run 2 hostile missions against Brask within a week\. More have to wait\.$/);
  assert.equal(get(db, 'caForces/nA/spy/nB').w.length, 2, 'a refused save writes nothing');
  await refused(save(db, { cov: [c], before: {} }), 'ca_spy_week', c.id, /Brask/);
  /* another nation has its own count; a computer nation none */
  await save(db, { cov: [op('c', { tg: 'nC' })] });
  await save(db, { cov: Array.from({ length: 9 }, () => op('s', { tg: 'haalesh' })).concat(op('s', { tg: 'npc-1' })) }); assert.equal(get(db, 'caForces/nA/spy/haalesh'), undefined);
  /* the week is over, in the region's own time: one more, and the old ones are forgotten */
  const later = a.t + WEEK + 5; await save(db, { cov: [op('c', { t: later - 1 })], now: later, last: later - 100 });
  assert.deepEqual(times(get(db, 'caForces/nA/spy/nB').w), [later - 1]);
  assert.equal(WEEK * 4, 7 * DAY); assert.equal(regionMs('meridian', C.SPY_WEEK), 7 * DAY);
});

test('what counts: every mission that does harm, the military one too, and nothing that only learns', async () => {
  for (const k of ['s', 'b', 'd', 'c', 'r', 'y']) assert.equal((await save(world(), { cov: [op(k, { fails: true })] })).list[0].w.length, 1, k + ', whether it succeeds or not');
  for (const k of ['g', 'm']) assert.equal(await save(world(), { cov: [op(k)] }), null, k);
  assert.equal(await save(world(), { cov: [{ ...op('s'), k: 'v', tg: '@asm' }] }), null, 'a vote is the Assembly’s');
  const db = world(), r = (t, k = 'nothing') => ({ t, tg: 'nB', k, r: 4 });
  await save(db, { intel: [r(NOW - 9), r(NOW - 20)] }); assert.deepEqual(times(get(db, 'caForces/nA/spy/nB').w), [NOW - 20, NOW - 9]);
  await refused(save(db, { cov: [op('s')] }), 'ca_spy_week'); await refused(save(db, { intel: [r(NOW - 1), r(NOW - 9)], was: JSON.stringify({ intel: [r(NOW - 9)] }) }), 'ca_spy_week', 'w' + (NOW - 1));
  assert.equal(await save(db, { intel: [r(NOW - 9)], was: JSON.stringify({ intel: [r(NOW - 9)] }) }), null, 'the same report again is no new mission');
  const mine = op('s'); assert.equal(await save(world(), { cov: [], before: { cov: [mine] }, n: { cov: [{ ...mine, u: 1 }] } }), null, 'nor is one whose notes change');
});

test('three at once, from a device that was offline: each at its own time, no earlier than the last save', async () => {
  const at = h => op('s', { t: NOW - h * 3600000 }), L = [at(1), at(20), at(41)];
  await refused(save(world(), { cov: L, last: NOW - 3 * DAY }), 'ca_spy_week', L[0].id);
  const wide = [op('s', { t: NOW - WEEK - 60 }), op('d', { t: NOW - 50 }), op('c', { t: NOW - 40 })];
  const S = await save(world(), { cov: wide, last: NOW - 3 * DAY }); assert.deepEqual(times(S.list[0].w), [NOW - 50, NOW - 40], 'one a week earlier is over');
  await refused(save(world(), { cov: wide, last: NOW - 1000 }), 'ca_spy_week', null, /Brask/);
  assert.deepEqual(times((await save(world(), { cov: [op('s', { t: NOW + 9 * DAY })] })).list[0].w), [NOW], 'a clock ahead counts now');
  const at1 = (...l) => l.map(t => ({ t, m: 'x' + t }));
  assert.deepEqual(C.spyCount(at1(1, 2), at1(3), null, 100, 5), { w: at1(1, 2, 3) }, 'no number set: no limit');
  assert.deepEqual(C.spyCount([], at1(3), 0, 100, 5), { over: 0, until: 0 });
  assert.equal(C.spyCount(at1(10, 40), at1(50), 2, 100, 50).until, 110, 'the next when the first of them is a week old');
});

test('the power gap: none against a nation too small to attack, but for war and for what it did first', async () => {
  const s = op('s'), big = { a: { pop: 60 } };
  await refused(save(world(big), { cov: [s] }), 'ca_spy_small', s.id, /^Brask is too small for hostile missions: you have 3 times its people, or more\. Gathering intelligence is still possible\.$/);
  const strong = { b: { div: { d1: division(1, [slot(TANK, 2)]) } } }; await refused(save(world(strong), { cov: [s] }), 'ca_spy_small', s.id, /armed forces are 3 times as strong/);
  await refused(save(world(big), { intel: [{ t: NOW - 5, tg: 'nB', k: 'survey' }] }), 'ca_spy_small', 'w' + (NOW - 5));
  assert.equal(await save(world(big), { cov: [op('g')] }), null, 'gathering is open to all');
  assert.ok(await save(world({ b: { pop: 900 } }), { cov: [s] }), 'the small one may spy on the big one');
  assert.ok(await save(world({ ...big, b: { ts: NOW - 15 * DAY } }), { cov: [s] }), 'one that has quit is not too small');
  assert.ok(await save(world({ a: { pop: 4 }, b: { pop: 5 } }), { cov: [s] }), 'two small nations, as today');
  /* a war between them, whoever began it */
  assert.ok(await save(world(big), { cov: [s], before: { wars: { nB: { t: NOW - DAY } } } })); assert.ok(await save(world({ ...big, b: { rec: { wars: { nA: { t: NOW - DAY } } } } }), { cov: [s] }));
  await refused(save(world({ ...big, b: { rec: { wars: { nA: { t: NOW - 9 * DAY } }, peace: { nA: NOW - 5 * DAY } } } }), { cov: [s], before: { peace: { nB: NOW - 5 * DAY } } }), 'ca_spy_small', s.id);
  /* retaliation, which the server holds to there being something to answer; it counts in the week */
  const rv = op('s', { rv: 1 }), hit = { ...big, b: { rec: { cov: [op('d', { tg: 'nA' })] } } };
  const db = world(hit); assert.equal((await save(db, { cov: [rv] })).list[0].w.length, 1);
  await refused(save(world(big), { cov: [rv] }), 'ca_spy_small', rv.id); await refused(save(world(hit), { cov: [s] }), 'ca_spy_small', s.id);
  /* what the page asks before: beside the war's own answers */
  const vs = async w => (await world(w).runTransaction(tx => { const d = world(w); return W.powerAnswer(tx, d, { uid: 'nA', foe: 'nB', reg: REG, parts: OFF, vals: VALS, now: NOW }); })).vs.spy;
  assert.equal((await vs(big)).why, 'people'); assert.match((await vs(big)).say, /too small for hostile missions/); assert.deepEqual(await vs({}), { why: '' });
});

test('a save without a new mission reads nothing, nor does one in a real region while ca1 is off; once it is on, the same rules', async () => {
  const reads = [], tx = { get: async x => reads.push(x), getAll: async (...x) => reads.push(x) }, g = op('s'), M = { ...g, rg: 'meridian' };
  assert.equal(await P.spySaves(tx, {}, { uid: 'nA', reg: REG, before: { cov: [g] }, n: { cov: [g] }, parts: OFF, vals: VALS }), null);
  assert.equal(await P.spySaves(tx, {}, { uid: 'nA', reg: 'meridian', before: {}, n: { cov: [M, { ...M, id: 'q' }, { ...M, id: 'r' }] }, parts: OFF, vals: VALS }), null);
  assert.equal(reads.length, 0);
  /* a new private half in a real region: the switch is looked at first, and one that cannot be read refuses no save */
  const broken = { doc: () => ({ get: async () => { throw new Error('down'); } }) };
  assert.equal(await P.spySaves(tx, broken, { uid: 'nA', reg: 'meridian', before: {}, n: { cov: [M] }, half: { was: '{', get now() { return '{}'; } }, parts: null, vals: VALS }), null); assert.equal(reads.length, 0);
  const cov = [1, 2, 3].map(() => op('s', { rg: 'meridian' })); await refused(save(world({ reg: 'meridian' }), { cov, reg: 'meridian', parts: ON }), 'ca_spy_week');
  assert.equal(await save(world({ reg: 'meridian' }), { cov, reg: 'meridian', parts: OFF }), null);
  const civic = read('functions/civic.js'); assert.match(civic, /const caSpies = e\.saved\.exists \? await spySaves\(tx, db, /); assert.ok(civic.indexOf('await spySaves(') < civic.indexOf('grownNote(tx, db') && civic.indexOf('grownNote(tx, db') < civic.indexOf('spyNote(tx, db, caSpies)'), 'judged before the save’s first write, noted with its writes');
});

/* ── the odds ── */

test('what a file says of the strongest division, for the odds, while it counts (in the odds: test/ca-odds.test.mjs)', () => {
  const file = { i: 'x', t: NOW - 3600000, dv: [1, 5], st: [80, 180], md: [] }, ten = regionMs(REG, 10 * 3600000);
  assert.deepEqual(C.spySeen(file, ten, NOW), { t: file.t, hi: 180 });
  assert.equal(C.spySeen(file, ten, file.t + ten), null, 'an old one no longer'); assert.equal(C.spySeen(file, 0, NOW), null, 'nor any while the number is not set');
  for (const bad of [null, {}, { ...file, st: null }, { ...file, t: NOW + DAY }]) assert.equal(C.spySeen(bad, ten, NOW), null);
});

/* ── the page: game/parts/js/2026-12-26-ca-spies.js, on stand-ins and with the game's own roll and undoing ── */

const J = x => JSON.parse(JSON.stringify(x)), tick = (ms = 5) => new Promise(r => setTimeout(r, ms));
const cutPart = (file, a, b) => { const s = read('game/parts/js/' + file), i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
function page({ on = true, cov = [], intel = [], max = 2, small = '', war = false, retal = false, docs = {}, answer = () => ({ ok: true, f: null }), saved = async () => true, view = 'intel' } = {}) {
  const T = Date.now(), H = { asked: [], toasts: [], commits: 0, drawn: 0, sent: 0, offs: 0, later: [] };
  const S = { db: null, uid: 'me', mode: 'world', view, cvTg: 'foe', cvK: 's', nation: { name: 'Ardent', cov, intel, log: [], s: { happy: 50 }, stock: { goods: 40, timber: 9 }, stockAt: T, ifl: {} } };
  const foe = { id: 'foe', n: { name: 'Brask & Co' } }, npc = { id: 'npc-1', npc: true, n: { name: 'Computer' } };
  S.db = { collection: p => ({ limit: () => ({ as: n => ({ onSnapshot: f => { H.path = p; H.listener = n; H.feed = d => f({ docs: Object.entries(d).map(([id, x]) => ({ id, data: () => x })) }); setTimeout(() => H.feed(docs), 0); return () => { H.offs++; }; } }) }) }) };
  const box = { S, REG: { id: REG }, OBS: null, PV: null, DAY, CPW: { vs: new Map() }, caHere: () => on, caCfg: k => (k === 'spy.week' ? max : undefined), regMs: ms => ms / 4, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), rel: () => '5 min ago',
    fmtDur: ms => Math.round(ms / 3600000) + ' h', findNation: id => ({ foe, 'npc-1': npc, me: { id: 'me', me: true, n: S.nation } })[id] || null, warWith: () => (war ? { war: true, direct: war === 'own' } : { war: false }), cvRetal: () => (retal ? { by: 'foe' } : null),
    cpwVs: () => (small === null ? null : { out: { why: '' }, in: { why: '' }, spy: small ? { why: small, say: 'Brask & Co is too small for hostile missions: because.' } : { why: '' } }), clone: J, RES: ['goods', 'timber'], num0: v => (Number.isFinite(v) ? v : 0), stockNow: n => ({ ...n.stock }), roundStock: s => ({ ...s }), cvOpCost: () => ({ goods: 16 }), actRecord: () => true, toast: t => H.toasts.push(t), render: () => { H.drawn++; }, cabSaved: async () => { H.saves = (H.saves || 0) + 1; return saved(); },
    lzMod: () => ({ CAT: { landship: { name: 'Landship' } } }), shell: () => 'page', cpwRefused: () => false, cvBlock: (n, x, k) => (k === 'x' ? 'No agent is ready.' : ''), dossierOf: x => ({ b: 321, rd: 4, mx: 6, dp: 12, al: 'None', w: 0, wp: [] }),
    ibGather: (n, x) => { const d = box.dossierOf(x); n.ifl = { ...n.ifl, [x.id]: { t: 1, a: { b: d.b, rd: d.rd, mx: d.mx, dp: d.dp, al: d.al, w: d.w, t: 1 } } }; },
    ibFileDetail: () => '<div class="ib-fs"><h3 class="lbl-h">Army</h3><p>12%</p></div><div class="ib-fs"><h3 class="lbl-h">Stockpile</h3></div>', reportHTML: r => '<div class="report">' + r.k + '</div>',
    /* a launch as the game makes one: the operation, its cost and the agent's rest */
    cvLaunch: () => { const why = box.cvBlock(S.nation, box.findNation(S.cvTg), S.cvK, Date.now()); if (why) { S.cvMsg = why; return; } H.sent++; const n = J(S.nation), o = H.next || op(S.cvK, { tg: S.cvTg, t: Date.now() }); H.next = null; n.cov.unshift(J(o)); n.stock.goods -= 12; n._stockSet = true; if (S.cvK === 'g') box.ibGather(n, foe, 1); box.commit(n); S.cvShow = o.id; },
    sendSpy: id => { H.sent++; const n = J(S.nation), r = { t: Date.now(), tg: id, k: H.kind || 'dossier', r: 7, d: box.dossierOf(box.findNation(id)) }; n.intel.unshift(r); n.s.happy--; box.commit(n); S.spyShow = r; }, /* as the game's: it reads the action, settles the stock unless the action set it, and does work of its own */
    commit: n => { box.actRecord(n); H.commits++; if (n._stockSet) delete n._stockSet; else n.stock = { ...S.nation.stock }; n.hour = H.commits; S.nation = n; },
    document: { activeElement: null }, Date, Map, Set, Math, Number, Object, Array, JSON, String, Promise, console, clearTimeout, setTimeout: (f, ms) => { if (ms >= 1000) H.later.push({ f, ms }); else return setTimeout(f, ms); },
    window: { claude: { use: async () => ({ request: async q => { H.asked.push(J(q)); return answer(q, H); } }) } } };
  vm.createContext(box);
  vm.runInContext("const actClone=v=>v===undefined?undefined:clone(v);const ACT_SKIP=new Set(['pop','stock','stockAt','updatedAt','_stockSet']);" + cutPart('0040-helpers.js', 'function hash(', '\n') + '\n' + cutPart('0040-helpers.js', 'function rng(', '\n') + '\n' + cutPart('0220-round-9.js', 'function cvRoll(', '\n') + '\n'
    + cutPart('0410-state-storage.js', 'const actKey=', '/* read at the start of commit(n)') + read('game/parts/js/2026-12-26-ca-spies.js') + '\nthis.CSP=CSP;this.cvRoll=cvRoll;Object.assign(this,{cspBlock,cspLine,cspTimes,cspDue,cspFile,cspRefused,CSP_HOSTILE,CSP_READS,CSP_WEEK});', box);
  return Object.assign(H, { S, box, foe, npc, T, open: async () => { box.shell(); await tick(); } });
}

test('the page and the server have the same rules: the roll, what is hostile, what reads', () => {
  const { box } = page();
  for (let i = 0; i < 300; i++) { const o = { id: 'r' + i, k: 'gsbdc'[i % 5], tg: 'n' + i % 7, t: NOW + i * 977, p: (i % 10) / 10, x: 0.5 }; assert.equal(box.cvRoll(o).ok, C.spyRoll(o)); }
  assert.deepEqual(J(box.CSP_HOSTILE), [...C.SPY_HOSTILE]); assert.deepEqual(J(box.CSP_READS), [...C.SPY_READS]); assert.equal(box.CSP_WEEK, C.SPY_WEEK);
  const all = [...read('game/parts/js/0220-round-9.js').matchAll(/^\s+([a-z]):\{n:'/gm)].map(m => m[1]).filter(k => !['g', 'm', 'v'].includes(k));
  for (const k of all) assert.ok(C.SPY_HOSTILE.includes(k), `${k} is an operation the rules know`);
});

test('the page: the limit said before the mission, from the server’s count and its own', async () => {
  const T = Date.now(), P0 = page({ docs: { foe: { reg: REG, w: [{ t: T - 3600000, m: 'a' }, { t: T - 7200000, m: 'b' }] }, old: { reg: 'meridian', w: [{ t: 1, m: 'c' }] } } }), say = k => P0.box.cspBlock(P0.S.nation, P0.foe, k, Date.now());
  assert.equal(say('s'), '', 'before the count is read the server judges'); await P0.open();
  assert.equal(P0.path, 'caForces/me/spy'); assert.equal(P0.listener, 'ca.spies');
  assert.match(say('s'), /^You have run 2 hostile missions against Brask & Co within a week\. The next is possible in 40 h\.$/); assert.match(say('w'), /2 hostile missions/); assert.equal(say('g'), ''); assert.equal(say('m'), '');
  P0.box.cvLaunch(); P0.box.sendSpy('foe'); assert.equal(P0.sent, 0, 'neither goes'); assert.match(P0.S.cvMsg, /within a week/);
  assert.match(P0.box.cspLine(P0.S.nation, P0.foe, 's', Date.now()), /data-ca="ca1">Hostile missions against Brask &amp; Co within a week: 2 of 2\./); assert.equal(P0.box.cspLine(P0.S.nation, P0.foe, 'g', Date.now()), '');
  /* one just sent, which the server has not counted yet */
  const N = page({ docs: { foe: { reg: REG, w: [{ t: T - 7200000, m: 'a' }] } }, cov: [op('s', { tg: 'foe', t: T - 7200000 })] }); await N.open();
  N.box.cvLaunch(); assert.equal(N.sent, 1); N.box.cvLaunch(); assert.equal(N.sent, 1); assert.match(N.S.cvMsg, /You have run 2/);
  /* computer nations have none, and other reasons come first */
  for (let i = 0; i < 4; i++) N.box.sendSpy('npc-1'); assert.equal(N.sent, 5); assert.equal(N.box.cvBlock(N.S.nation, N.foe, 'x', T), 'No agent is ready.');
  assert.match(page({ max: 0 }).box.cspBlock({}, P0.foe, 's', T), /closed for now/);
});

test('the page: too small, by the server’s word; war and retaliation open it', () => {
  const T = Date.now(), why = (o, k = 's') => { const p = page(o); return p.box.cspBlock(p.S.nation, p.foe, k, T); };
  assert.match(why({ small: 'people' }), /too small for hostile missions/); assert.match(why({ small: 'power' }, 'w'), /too small/); assert.equal(why({ small: 'people' }, 'g'), '');
  assert.match(why({ small: null }), /sizing up Brask & Co\. Try again/); assert.equal(why({}), '');
  assert.equal(why({ small: 'people', war: 'own' }), ''); assert.match(why({ small: 'people', war: 'ally' }), /too small/, 'an ally’s war is not this one’s');
  assert.equal(why({ small: 'people', retal: true }), ''); assert.match(why({ small: 'people', retal: true }, 'w'), /too small/, 'retaliation is a covert operation');
});

test('the page: a mission the save is refused for is taken back whole, and any other refusal left alone', async () => {
  const P0 = page(); await P0.open(); const before = J(P0.S.nation);
  P0.box.cvLaunch(); const o = P0.S.nation.cov[0]; assert.equal(P0.S.nation.stock.goods, 28); P0.S.nation = { ...P0.S.nation, stock: { goods: 31, timber: 9 }, log: [{ t: 5, k: 'x' }] };
  const e = (code, i) => ({ code, message: 'You have run 2 hostile missions.', details: { d: 'foe', i } });
  assert.equal(P0.box.cpwRefused(e('save_conflict', o.id)), false); assert.equal(P0.box.cpwRefused(e('ca_spy_week', 'other')), false); assert.equal(P0.S.nation.cov.length, 1);
  assert.equal(P0.box.cpwRefused(e('ca_spy_week', o.id)), true);
  { const { stockAt: _a, hour, ...n } = J(P0.S.nation), { stockAt: _b, ...b } = before; assert.deepEqual(n, { ...b, stock: { goods: 43, timber: 9 }, log: [{ t: 5, k: 'x' }] }, 'its cost back, on top of what came in since, and what happened since kept'); assert.equal(hour, 2, 'the work a commit does of its own is not undone'); } assert.equal(P0.S.cvShow, null); assert.deepEqual(P0.toasts, ['You have run 2 hostile missions.']);
  P0.box.sendSpy('foe'); const r = P0.S.nation.intel[0]; assert.equal(P0.box.cpwRefused(e('ca_spy_small', 'w' + r.t)), true); assert.deepEqual(J(P0.S.nation.intel), []); assert.equal(P0.S.nation.s.happy, 50); assert.equal(P0.S.spyShow, null);
  /* one sent before this page was loaded: it goes all the same */
  const L = page({ cov: [op('s', { tg: 'foe', id: 'old1' })] }); assert.equal(L.box.cpwRefused(e('ca_spy_week', 'old1')), true); assert.equal(L.S.nation.cov.length, 0); assert.equal(L.S.nation.stock.goods, 56, 'with its price');
});

test('the page: the file is asked for once the mission is saved, once, and shown as ranges; no exact army is copied', async () => {
  const f = i => ({ i, t: NOW, dv: [3, 7], st: [80, 1180], md: [TANK] }), P0 = page({ answer: (q, H) => ({ ok: true, f: f('g' + H.S.nation.cov[0].id) }) }); await P0.open();
  assert.match(P0.box.ibFileDetail(P0.S.nation, 'foe', Date.now()), /<h3 class="lbl-h">Army<\/h3><p>12%<\/p><\/div><div class="ib-fs csp-file" data-ca="ca1"><h3 class="lbl-h">Armed forces<\/h3><p class="muted">Nothing on file\./);
  P0.S.cvK = 'g'; P0.box.cvLaunch(); assert.deepEqual(J(P0.S.nation.ifl.foe.a), { b: null, rd: null, mx: 6, dp: 12, al: 'None', w: 0, t: 1 });
  await tick(20); assert.deepEqual(P0.asked, [{ op: 'caSpy', d: 'foe' }]); assert.equal(P0.saves, 1);
  const h = P0.box.ibFileDetail(P0.S.nation, 'foe', Date.now()); assert.match(h, /<dt>Divisions<\/dt><dd>3 to 7<\/dd>/); assert.match(h, /<dt>Strength together<\/dt><dd>80 to 1,180<\/dd>/); assert.match(h, /<dt>Models seen<\/dt><dd>Landship<\/dd>/); assert.match(h, /5 min ago/);
  await tick(20); assert.equal(P0.asked.length, 1, 'asked once');
  /* a military mission that read their army */
  const M = page({ answer: (q, H) => ({ ok: true, f: f('w' + H.S.nation.intel[0].t) }) }); await M.open(); M.box.sendSpy('foe'); await tick(20);
  assert.equal(M.S.nation.intel[0].d.b, null); assert.match(M.box.reportHTML(M.S.nation.intel[0]), /dossier<\/div><div class="csp-file" data-ca="ca1">[\s\S]*3 to 7/);
  const Z = page(); await Z.open(); Z.kind = 'nothing'; Z.box.sendSpy('foe'); await tick(20); assert.equal(Z.asked.length, 0); assert.equal(Z.box.reportHTML(Z.S.nation.intel[0]), '<div class="report">nothing</div>');
  /* the report keeps no army when the record is read again, and says none when it is shared */
  assert.match(read('game/parts/js/0410-state-storage.js'), /o\.d=\{b:typeof r\.d\.b==='number'&&isFinite\(r\.d\.b\)\?r\.d\.b:null,/); assert.match(read('game/parts/js/0840-alliance-types-on-the-map-in.js'), /\$\{d\.b!=null\?`\$\{d\.b\} brigades/);
  /* a computer nation's army is in the file as it was */
  const n = { ifl: {} }; Z.box.ibGather(n, Z.npc, 1); assert.equal(n.ifl['npc-1'].a.b, 321); assert.equal(Z.box.dossierOf(Z.foe).b, 321, 'an ally’s drill still tells');
});

test('the page: a report that cannot be written yet says so; one that fails is asked for again, three times at most', async () => {
  const g = () => op('g', { tg: 'foe', t: Date.now() - 1000 }), no = c => () => { throw Object.assign(new Error('Reports on a nation’s forces are not ready yet.'), { code: c }); };
  const A = page({ cov: [g()], answer: no('ca_spy_cfg') }); await A.open(); A.box.ibFileDetail(A.S.nation, 'foe', Date.now()); assert.match(A.box.ibFileDetail(A.S.nation, 'foe', Date.now()), /role="status">Your agents are writing their report…/);
  await tick(20); assert.match(A.box.ibFileDetail(A.S.nation, 'foe', Date.now()), /are not ready yet\./); await tick(20); assert.equal(A.asked.length, 1); assert.equal(A.later.length, 0);
  const B = page({ cov: [g()], answer: no('unavailable') }); await B.open(); B.box.cspDue(); await tick(20);
  for (let i = 0; i < 4; i++) { const w = B.later.shift(); if (!w) break; assert.equal(w.ms, 30500); B.box.CSP.ask.get('foe').at -= 31000; w.f(); await tick(20); }
  assert.equal(B.asked.length, 3); assert.match(B.box.ibFileDetail(B.S.nation, 'foe', Date.now()), /could not be fetched just now/);
  const U = page({ cov: [g()], saved: async () => false }); await U.open(); U.box.cspDue(); await tick(20); assert.equal(U.asked.length, 0, 'not before the mission is saved'); assert.equal(U.later.length, 1);
});

test('the page: dark while ca1 is off, and nothing followed away from the Intelligence page', async () => {
  const D = page({ on: false, small: 'people', cov: [op('s', { tg: 'foe' }), op('s', { tg: 'foe' }), op('g', { tg: 'foe' })] }); await D.open();
  assert.equal(D.path, undefined); assert.equal(D.box.cvBlock(D.S.nation, D.foe, 's', Date.now()), ''); assert.equal(D.box.cspLine(D.S.nation, D.foe, 's', Date.now()), '');
  D.S.cvK = 'g'; D.box.cvLaunch(); D.box.sendSpy('foe'); await tick(20); assert.equal(D.sent, 2); assert.equal(D.S.nation.ifl.foe.a.b, 321, 'the file as it is today'); assert.equal(D.S.nation.intel[0].d.b, 321); assert.equal(D.asked.length, 0);
  assert.doesNotMatch(D.box.ibFileDetail(D.S.nation, 'foe', Date.now()), /csp-file/); assert.doesNotMatch(D.box.reportHTML(D.S.nation.intel[0]), /csp-file/);
  const V = page(); await V.open(); V.S.view = 'map'; V.box.shell(); assert.equal(V.offs, 1); assert.equal(V.box.CSP.all, null);
});

test('the docs say what is where', () => {
  const d = read('docs/ca-spies.md'); for (const w of ['caSpy', 'spy.week', 'spy.divs', 'spy.strength', 'spy.fresh', 'referee/spy', 'ca_spy_week', 'ca_spy_small', 'ca-spies-e2e.mjs']) assert.ok(d.includes(w), w);
  assert.match(read('docs/ca-forces.md'), /a spy's file \| `dv`/); assert.match(read('docs/ca-odds.md'), /ca-spies\.md/);
});

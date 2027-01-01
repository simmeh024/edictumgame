// Leave, made safe (#852; docs/ca-leave.md; functions/ca-leave-core.js, functions/ca-leave.js). These tests check:
//   - every limit: how long, how much in any leave.over days, when it begins, and the words of every refusal;
//   - asked for, called off, begun, over, ended sooner, each from its op and its due event, on a fake Firestore;
//   - not begun with a war or a casus belli open, with a computer nation too, and its player told;
//   - as it begins: every division comes home, every base is on Hold, and the public summary says until when;
//   - while it is on: nobody begins a war with it and it begins none, a computer nation neither; no division sets out; its morale and
//     its units stay as they are; its army costs the reserve's share;
//   - the saved record: no holiday but the leave, where leave is the rule, and holiday mode as it was anywhere else;
//   - the gate: nothing of it in a real region while ca1 is off; the page's copy of the rules is current.
// On the emulators: test/ca-leave-store.test.mjs; on the page: test/ca-leave-page.test.mjs, in a browser test/ca-leave-e2e.mjs.
//   node --test test/ca-leave.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as V from '../functions/ca-leave-core.js';
import * as L from '../functions/ca-leave.js';
import * as R from '../functions/ca-resolver.js';
import * as PW from '../functions/ca-power.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as CS from '../functions/ca-casus.js';
import * as U from '../functions/ca-upkeep-core.js';
import * as LG from '../functions/ca-ledger.js';
import * as F from '../functions/ca-forces.js';
import { regionMs } from '../functions/forbidden.js';
import { CA_OPS, caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { current, read as readLazy, OUT } from '../tools/ca-leave-lazy.mjs';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian', HOUR = 36e5, DAY = 24 * HOUR, NOW = 1_800_000_000_000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'cease.max': 5, 'cease.offer': 5 };
const conf = (more = {}) => ({ v: 9, vals: { ...VALS, ...more } }), LVS = caLvOf(null), { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const real = x => x, reach = x => regionMs(REG, x), TANK = 'landship';

/* ── the rules ── */
const blank = V.lvOf(null), past = l => V.lvOf({ lv: { l: l.map(([a, b]) => ({ a, b })) } });
test('asked for: a whole number of days, 14 at the most, and it begins 24 hours later', () => {
  const ask = (n, o = {}) => V.lvAsk(VALS, blank, { n, now: NOW, ms: real, ...o });
  assert.deepEqual(ask(14), { a: NOW + DAY, b: NOW + 15 * DAY }); assert.deepEqual(ask(1), { a: NOW + DAY, b: NOW + 2 * DAY });
  for (const n of [0, 15, 1.5, -1, '3', undefined, NaN]) assert.deepEqual(ask(n), { why: 'ca_lv_days', n: 14 }, String(n));
  assert.deepEqual(ask(4, { ms: reach }), { a: NOW + DAY / 4, b: NOW + DAY / 4 + DAY }, 'by the region’s own time');
  assert.deepEqual(ask(3, { war: 'Brask', casus: 'Corvin' }), { why: 'ca_lv_war', w: 'Brask' }); assert.deepEqual(ask(3, { casus: 'Corvin' }), { why: 'ca_lv_casus', w: 'Corvin' });
  assert.equal(V.lvAsk(VALS, V.lvOf({ lv: { a: NOW + 1, b: NOW + 9 } }), { n: 1, now: NOW, ms: real }).why, 'ca_lv_asked'); assert.equal(V.lvAsk(VALS, V.lvOf({ lv: { a: NOW - 1, b: NOW + 9, on: true } }), { n: 1, now: NOW, ms: real }).why, 'ca_lv_on');
  for (const k of V.LV_KEYS) assert.equal(V.lvAsk({ ...VALS, [k]: null }, blank, { n: 1, now: NOW, ms: real }).why, 'ca_lv_unset', k);
});
test('no more than 21 days in any 60, wherever those days lie', () => {
  const room = (l, now = NOW) => V.lvRoom(VALS, past(l), V.lvStart(VALS, now, real), real), T = NOW + DAY;
  assert.equal(room([]), 14); assert.equal(room([[T - 20 * DAY, T - 10 * DAY]]), 11, 'ten of them are gone'); assert.equal(room([[T - 30 * DAY, T - 16 * DAY], [T - 10 * DAY, T - 3 * DAY]]), 0, 'all of them');
  /* an old one slides out of the sixty as the new one goes on */
  assert.equal(room([[T - 58 * DAY, T - 44 * DAY]]), 14, 'day by day the old one counts for less'); assert.equal(room([[T - 48 * DAY, T - 34 * DAY]]), 14 - 7 + 0, 'seven days are left until the old one begins to slide out');
  assert.equal(room([[T - 90 * DAY, T - 61 * DAY]]), 14, 'long ago counts for nothing');
  /* the rule itself, in every window of 60 days, over a year of asking for as much as there is */
  const l = []; let now = NOW, r = 7;
  for (let i = 0; i < 60; i++) { const a = V.lvStart(VALS, now, real), n = V.lvRoom(VALS, past(l), a, real); if (n) { const b = a + n * DAY - (i % 3 === 1 ? (r = (r * 31) % 97) * HOUR / 10 : 0); if (b > a) { l.push([a, b]); now = b; } } now += ((r = (r * 17) % 101) % 9) * DAY; }
  assert.ok(l.length > 12, 'many were had');
  for (const [, e] of l) for (const end of [e, e - 3 * DAY, e - 7 * DAY]) { const t = l.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, end) - Math.max(a, end - 60 * DAY)), 0); assert.ok(t <= 21 * DAY + 1, `${t / DAY} days in the 60 before`); }
  const full = V.lvAsk(VALS, past([[T - 30 * DAY, T - 16 * DAY], [T - 10 * DAY, T - 3 * DAY]]), { n: 1, now: NOW, ms: real }); assert.deepEqual(full, { why: 'ca_lv_full', t: 21, o: 60 }); assert.match(V.lvSay(full), /no more than 21 days in any 60/);
  const some = V.lvAsk(VALS, past([[T - 20 * DAY, T - 10 * DAY]]), { n: 14, now: NOW, ms: real }); assert.deepEqual(some, { why: 'ca_lv_room', n: 11 }); assert.match(V.lvSay(some), /11 days is the most/);
});
test('the record: made whole from anything, and what it had is kept while it can count', () => {
  for (const x of [null, {}, { lv: 5 }, { lv: { a: 3, b: 1, on: true } }, { lv: { l: 'x', no: { w: 1 } } }]) assert.deepEqual(V.lvOf(x), { q: 0, a: 0, b: 0, due: '', on: false, l: [], no: null });
  const on = V.lvOf({ lv: { q: 1, a: NOW, b: NOW + 10 * DAY, on: true, due: 'x', l: [{ a: NOW - 200 * DAY, b: NOW - 190 * DAY }, { a: NOW - 40 * DAY, b: NOW - 38 * DAY }] } });
  assert.deepEqual([NOW - 1, NOW, NOW + 10 * DAY - 1, NOW + 10 * DAY].map(t => V.lvOn(on, t)), [false, true, true, false]);
  assert.deepEqual(V.lvOver(VALS, on, { now: NOW + 3 * DAY, ms: real }), { l: [{ a: NOW - 40 * DAY, b: NOW - 38 * DAY }, { a: NOW, b: NOW + 3 * DAY }] }, 'ended sooner, and the one long ago is gone');
  assert.equal(V.lvOver({ ...VALS, 'leave.over': null }, on, { now: NOW + DAY, ms: real }).l.length, 3, 'with no limits set nothing is forgotten');
  /* its end long past, or a beginning that never came: over, whatever the events did */
  assert.deepEqual([V.lvAt(on, NOW + 11 * DAY).a, V.lvAt(on, NOW + 11 * DAY).l.length, V.lvAt(on, NOW + DAY)], [0, 3, on]); const asked = V.lvOf({ lv: { a: NOW, b: NOW + DAY } }); assert.deepEqual([V.lvAt(asked, NOW + 1000).a, V.lvAt(asked, NOW + 2 * HOUR).a, V.lvAt(asked, NOW + 2 * HOUR).l], [NOW, 0, []]);
});
test('the saved record holds no holiday but the leave', () => {
  const own = { a: NOW + DAY, b: NOW + 5 * DAY }, X = V.lvOf({ lv: own }), keep = (next, before, W = X, t = NOW) => V.lvAway(next, before, W, t);
  assert.deepEqual(keep(own, undefined), own); assert.deepEqual(keep({ a: own.a, b: own.b - HOUR }, own), { a: own.a, b: own.b - HOUR }, 'ended sooner'); assert.equal(keep({ a: own.a, b: own.b + 1 }, undefined), undefined, 'never longer'); assert.equal(keep({ a: NOW, b: NOW + 9 * DAY }, undefined), undefined, 'none of its own');
  const old = { a: NOW - DAY, b: NOW + 9 * DAY }; assert.deepEqual(keep(old, old, blank), old, 'one from before goes on'); assert.deepEqual(keep({ a: old.a, b: NOW }, old, blank), { a: old.a, b: NOW }); assert.deepEqual(keep({ a: old.a, b: old.b + DAY }, old, blank), old, 'and is made no longer');
  assert.equal(keep(undefined, old, blank), undefined); assert.equal(keep({ a: 1, b: 2 }, { a: 1, b: 1.5 }, blank), undefined); const over = V.lvOf({ lv: { l: [{ a: NOW - 3 * DAY, b: NOW - DAY }] } }); assert.deepEqual(keep({ a: NOW - 3 * DAY, b: NOW - DAY }, { a: NOW - 3 * DAY, b: NOW + 4 * DAY }, over), { a: NOW - 3 * DAY, b: NOW - DAY });
});
test('the page’s copy of the rules is current, the op is a part’s own, and the numbers are in the portal', () => {
  assert.equal(readLazy(OUT), current(), 'run node tools/ca-leave-lazy.mjs'); assert.ok(CA_OPS.ca1.includes('caLeave')); assert.match(read('game/parts/js/0190-regions-after-load.js'), /'caLeave'/);
  assert.deepEqual(V.LV_KEYS.map(k => [k, SCHEMA.entries[k].def, SCHEMA.entries[k].part]), [['leave.most', 14, 'ca1'], ['leave.total', 21, 'ca1'], ['leave.over', 60, 'ca1'], ['leave.wait', 24, 'ca1']]);
  const doc = read('docs/ca-leave.md'); for (const s of [...V.LV_KEYS, ...Object.keys(V.LV_WHY), 'leaveSave', 'n.away', 'n.cup.lv', 'openWith']) assert.ok(doc.includes(s), s);
});

/* ── a small world in the Reach: A and B, with bases and divisions ── */
const M = MS.regionMap(REG), LINE = (() => {
  for (let from = 0; from < M.cols * M.rows; from += 7) {
    if (!M.land[from]) continue; const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) { const c = q.shift(); if (dist.get(c) === 9) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); } for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); } }
  } throw new Error('no line of land'); })();
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), div = (n, c, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: [slot(TANK, c)], ...more }), names = { nA: 'Ardent', nB: 'Brask' };
function world({ reg = REG, recA = {}, armyA = {}, more = {} } = {}) {
  const side = (u, c, rec, army) => ({ ['nations/' + u]: { reg, name: names[u], ts: NOW - HOUR, army: 1, j: JSON.stringify({ name: names[u], pop: 40, founded: NOW - 200 * DAY, budget: { defence: 8, edu: 92 }, loc: { r: Math.floor(c / M.cols), c: c % M.cols }, wars: {}, ...rec }) },
    ['caLedger/' + u]: LG.ledgerNext(LG.ledgerEmpty(), [{ k: 'build', m: TANK, mk: 1, c: 90 }], { now: 1, o: 'test' }).head, ['caForces/' + u]: { v: 1, t: 0, reg, rv: 1, rs: {}, bm: { b1: 60 }, div: { d1: div(1, 60), d2: div(2, 30) }, ...army },
    [`caForces/${u}/bas/b1`]: { reg, c, k: 'fort', w: 'Vigil', nm: 'Fort Vigil', lv: 5, at: 1, n: 1, pay: 'cbAAAAAAAAAA', bb: {} }, ['caPublic/' + u]: { v: 1, t: 1, reg, title: 'militia', bases: [{ id: 'b1', hex: c, lv: 5, nm: 'Fort Vigil' }] } });
  return fakeDb({ ...side('nA', LINE[0], recA, armyA), ...side('nB', LINE[9], {}, {}), ...more });
}
const get = (db, p) => db.store.get(p), army = (db, u = 'nA') => get(db, 'caForces/' + u), pub = (db, u = 'nA') => get(db, 'caPublic/' + u), map = (db, u = 'nA', reg = REG) => get(db, 'caBaseMap/' + reg).n[u];
const dues = (db, k = 'leave') => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && d.k === k).map(([p, d]) => ({ id: p.slice(6), ...d }));
const op = (db, q, { u = 'nA', now = NOW, reg = REG, parts = OFF, cfg = conf() } = {}) => db.runTransaction(tx => L.leaveRunOp(tx, db, { uid: u, reg, parts, cfg, q: L.leaveInput(q), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
const run = async (db, now, { reg = REG, parts = OFF, cfg = conf() } = {}) => { const r = await R.resolveRun(db, reg, { now, by: 'test', parts, conf: cfg, lv: LVS, dice: () => 0, key: KEY }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); return r; };
const row = (r, k = 'leave') => { const e = r.ev.find(x => x.k === k); assert.ok(e, k + ' ran'); assert.equal(e.ok, true, e.why); return e.r; };
const A0 = NOW + reach(DAY), B0 = A0 + reach(8 * DAY);
/* asked for and begun */
const gone = async (o = {}) => { const db = world(o); await op(db, { a: 'ask', n: 8 }); const r = await run(db, A0); return { db, r }; };

test('asked for: kept in the army record with its due event, and the saved record’s own times; nothing of it is public yet', async () => {
  const db = world(), r = await op(db, { a: 'ask', n: 8 }); assert.deepEqual(r.away, { a: A0, b: B0 }); const [d] = dues(db); assert.deepEqual([d.at, d.u, d.reg], [A0, 'nA', REG]);
  const { lv, ...rest } = army(db), { lv: _l, t: _t, ...was } = { ...army(world()), lv: 0 }; assert.deepEqual(lv, { q: NOW, a: A0, b: B0, due: d.id }); delete rest.t; assert.deepEqual(rest, was, 'nothing else of its army changes'); assert.equal(pub(db).lv, undefined);
  await assert.rejects(op(db, { a: 'ask', n: 2 }), e => code(e) === 'ca_lv_asked'); assert.equal(dues(db).length, 1);
  /* called off: as if it had not been */
  const o = await op(db, { a: 'end' }, { now: NOW + 1000 }); assert.equal(o.away, undefined); assert.deepEqual(army(db).lv, { no: { w: 'off', t: NOW + 1000 } }); assert.equal(dues(db).length, 0); await assert.rejects(op(db, { a: 'end' }), e => code(e) === 'ca_lv_none'); await op(db, { a: 'ask', n: 14 }, { now: NOW + 2000 }); assert.equal(army(db).lv.l, undefined, 'and it counts for nothing');
  for (const q of [null, {}, { a: 'x' }, { a: 'ask' }, { a: 'ask', n: 1.5 }]) assert.equal(L.leaveInput(q), null); await assert.rejects(op(world(), { a: 'ask', n: 15 }), e => code(e) === 'ca_lv_days' && /14 at the most/.test(e.message));
  const none = fakeDb({ 'nations/nA': { reg: REG, name: 'Ardent', j: '{}' } }); await op(none, { a: 'ask', n: 1 }); assert.equal(army(none).lv.a, A0, 'a nation with no army can have it too');
});
const W = { ['caWars/nA~nB']: { reg: REG, p: 'nA~nB', a: 'nB', an: 'Brask', d: 'nA', dn: 'Ardent', st: 'war', at: NOW - DAY, T: {} } }, casus = (more = {}) => ({ ['caCasus/cbTESTTEST01']: { reg: REG, p: 'nA~nB', u: 'nB', un: 'Brask', d: 'nA', dn: 'Ardent', r: 'border', m: [], at: NOW - HOUR, st: 'on', open: true, live: true, w: NOW + DAY, x: NOW + 9 * DAY, ...more } });
test('a war or a casus belli open, with a computer nation too: none is asked for, and one asked for does not begin', async () => {
  await assert.rejects(op(world({ more: W }), { a: 'ask', n: 3 }), e => code(e) === 'ca_lv_war' && /with Brask/.test(e.message)); await assert.rejects(op(world({ more: casus() }), { a: 'ask', n: 3 }), e => code(e) === 'ca_lv_casus' && /between you and Brask/.test(e.message));
  await assert.rejects(op(world({ recA: { wars: { 'npc-x': { t: NOW - HOUR, g: 'c' } } } }), { a: 'ask', n: 3 }), e => code(e) === 'ca_lv_war');
  for (const [w, more] of [['war', W], ['casus', casus()]]) {
    const db = world(); await op(db, { a: 'ask', n: 8 }); for (const [p, d] of Object.entries(more)) db.store.set(p, d); const r = await run(db, A0);
    assert.deepEqual(row(r), { off: w }); assert.deepEqual(army(db).lv, { no: { w, t: A0 } }); assert.equal(pub(db).lv, undefined); assert.equal(dues(db).length, 0); assert.deepEqual(r.tell, [{ k: 'leave', u: 'nA', w, n: 'Brask' }], 'its player is told');
  }
  const npc = world(); await op(npc, { a: 'ask', n: 8 }); const n = get(npc, 'nations/nA'); npc.store.set('nations/nA', { ...n, j: JSON.stringify({ ...JSON.parse(n.j), wars: { 'npc-x': { t: NOW + HOUR, g: 'c' } } }) }); assert.deepEqual(row(await run(npc, A0)), { off: 'war' });
  const left = world(); await op(left, { a: 'ask', n: 8 }); left.store.set('nations/nA', { ...get(left, 'nations/nA'), reg: REAL }); assert.deepEqual(row(await run(left, A0)), { off: 'gone' }, 'gone to another region');
});
test('it begins: public until when, its divisions come home, its bases on Hold; and it ends by itself', async () => {
  const h = LINE.slice(0, 4), m = { v: 1, t: 1, reg: REG, div: 'd1', b: 'b1', k: 'mv', h, g: 'oooo', at: h.map((_, i) => NOW - HOUR + i * HOUR * 4), dep: NOW - HOUR, end: NOW + 11 * HOUR, sp: 1, m: 1, rp: false, rd: 1, rl: 1, sea: false, to: h[3], fo: '', pt: 0, cs: false, gv: 0 };
  const db = world({ armyA: { div: { d1: div(1, 60, { mr: 'M1' }), d2: div(2, 30, { mr: 'M2' }) } }, more: { 'caForces/nA/mar/M1': { ...m, st: 'go', due: 'dM1' }, 'caDue/dM1': { reg: REG, k: 'arrive', at: m.end, dep: m.dep, t: 1, u: 'nA', x: 'M1' }, 'caForces/nA/mar/M2': { ...m, div: 'd2', st: 'in', ar: NOW - HOUR, hd: true, end: NOW - HOUR, at: h.map((_, i) => NOW - 9 * HOUR + i * HOUR) } } });
  db.store.set('caForces/nA/bas/b1', { ...get(db, 'caForces/nA/bas/b1'), so: 'f' }); await op(db, { a: 'ask', n: 8 }); const r = await run(db, A0);
  assert.deepEqual(row(r), { on: true, home: 2 }); assert.deepEqual([get(db, 'caForces/nA/mar/M1').st, get(db, 'caForces/nA/mar/M2').st], ['back', 'back']); assert.equal(get(db, 'caForces/nA/bas/b1').so, 'h');
  const [d] = dues(db); assert.deepEqual(army(db).lv, { q: NOW, a: A0, b: B0, on: true, due: d.id }); assert.equal(d.at, B0); assert.equal(pub(db).lv, B0); assert.equal(map(db).lv, B0, 'and the region’s one list of bases says so'); assert.deepEqual(pub(db).bases, [{ id: 'b1', hex: LINE[0], lv: 5, nm: 'Fort Vigil' }]); assert.equal(pub(db).title, 'militia');
  for (let t = A0; dues(db, 'arrive').length; t += DAY) { assert.ok(t < B0 + 9 * DAY); await run(db, t); } assert.ok(Object.values(army(db).div).every(x => !x.mr), 'both are at their base');
  await run(db, B0); assert.deepEqual(army(db).lv, { l: [{ a: A0, b: B0 }] }); assert.equal(pub(db).lv, undefined); assert.equal(map(db).lv, undefined); assert.equal(dues(db).length, 0);
});
test('ended sooner: open to war at once, and what it had of it counts', async () => {
  const { db } = await gone(), t = A0 + reach(3 * DAY), r = await op(db, { a: 'end' }, { now: t }); assert.deepEqual(r.away, { a: A0, b: t }); assert.deepEqual(army(db).lv, { l: [{ a: A0, b: t }] }); assert.equal(pub(db).lv, undefined); assert.equal(dues(db).length, 0);
  assert.equal(army(db).div.d1.n, 1); assert.equal((await op(db, { a: 'ask', n: 14 }, { now: t })).ok, true); await op(db, { a: 'end' }, { now: t }); db.store.set('caForces/nA', { ...army(db), lv: { l: [{ a: t - reach(20 * DAY), b: t - reach(2 * DAY) }] } }); await assert.rejects(op(db, { a: 'ask', n: 9 }, { now: t }), e => code(e) === 'ca_lv_room' && e.details.n === 3);
});
const vs = (db, a, b, now) => db.runTransaction(async tx => { const S = await PW.sidesRead(tx, db, [a, b], { reg: REG, now }); return PW.judged(tx, db, { uid: a, d: b, reg: REG, vals: VALS, now, S }); });
test('while it is on nobody begins a war with it, and it begins none; before and after as ever', async () => {
  const { db } = await gone(), t = A0 + HOUR; const x = await vs(db, 'nB', 'nA', t), y = await vs(db, 'nA', 'nB', t); assert.deepEqual([x.why, x.until], ['leave', B0]); assert.match(x.say, /Ardent is on leave/); assert.deepEqual([y.why, y.until], ['leaveMe', B0]); assert.match(y.say, /Your nation is on leave/);
  for (const k of ['leave', 'leaveMe']) assert.equal(PW.DECLARE_CODE[k], 'ca_cas_away'); assert.notEqual((await vs(db, 'nB', 'nA', B0)).why, 'leave'); const before = world(); await op(before, { a: 'ask', n: 8 }); assert.notEqual((await vs(before, 'nB', 'nA', A0 - 1)).why, 'leave', 'asked for is not on leave');
  const ans = await db.runTransaction(tx => PW.powerAnswer(tx, db, { uid: 'nB', foe: 'nA', reg: REG, parts: OFF, vals: VALS, now: t })); assert.deepEqual([ans.vs.out.why, ans.vs.in.why], ['leave', 'leaveMe']); assert.match(ans.vs.in.say, /Ardent is on leave, so it begins no war/);
  /* a casus belli: to it, from it, to a computer nation, and from one */
  const send = (u, d, more = {}) => db.runTransaction(tx => CS.casusSend(tx, db, { uid: u, reg: REG, parts: OFF, cfg: conf(), q: { id: 'cbTESTTEST0' + u, d, r: 'border', m: [{ k: 'sorry' }] }, now: t, dueAdd: R.dueAdd, ...more }));
  await assert.rejects(send('nB', 'nA'), e => code(e) === 'ca_cas_away'); await assert.rejects(send('nA', 'nB'), e => code(e) === 'ca_cas_away');
  const npc = { id: 'npc-x', name: 'Abacus' }; await assert.rejects(send('nA', 'npc-x', { npc }), e => code(e) === 'ca_cas_away'); await assert.rejects(db.runTransaction(tx => CS.casusFromNpc(tx, db, { x: npc, uid: 'nA', name: 'Ardent', reg: REG, parts: OFF, cfg: conf(), now: t, dueAdd: R.dueAdd })), e => code(e) === 'ca_cas_away');
});
test('no division of it sets out', async () => {
  const { db } = await gone(), go = now => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: conf(), now, q: MS.marchInput({ rv: 1, d: 'd1', h: LINE.slice(0, 2), g: 'oo' }) }));
  await assert.rejects(go(A0 + HOUR), e => code(e) === 'ca_mar_leave' && /on leave/.test(e.message)); const after = await go(B0).then(() => '', code); assert.notEqual(after, 'ca_mar_leave');
});
test('its days of morale pass with nothing changed, and its army costs what a reserve costs', async () => {
  const { db } = await gone(); const t = A0 + HOUR; db.store.set('caForces/nA', { ...army(db), bm: { b1: 5 }, mo: { t: NOW, nx: t, due: 'mA' } }); db.store.set('caDue/mA', { reg: REG, k: 'morale', at: t, dep: 1, t: 1, u: 'nA' });
  const r = await run(db, t); row(r, 'morale'); assert.deepEqual(army(db).bm, { b1: 5 }); assert.equal(LG.ledgerCount(LG.ledgerHead(get(db, 'caLedger/nA')), TANK, 1), 90, 'nobody deserts'); assert.equal(dues(db, 'morale').length, 1, 'the next day is set'); assert.equal(army(db).lv.on, true);
  const cat = { [TANK]: { branch: 'tanks', tier: 1 } }, lay = { divs: { d1: div(1, 60) }, rs: { b1: [slot(TANK, 30)] }, loose: {} }, crew = () => 100, all = U.upBill(VALS, cat, crew, lay, true), rest = U.upBill(VALS, cat, crew, { divs: {}, rs: { b1: [slot(TANK, 90)] }, loose: {} }), busy = U.upBill(VALS, cat, crew, lay); assert.deepEqual(all, rest); assert.ok(all.food < busy.food && all.rest === 90);
});
test('a save: no holiday but the leave, no war while it is on; where the part is off all is as it was', async () => {
  const save = (db, before, n, { reg = REG, parts = OFF, now = NOW, ids = [] } = {}) => db.runTransaction(tx => L.leaveSave(tx, db, { uid: 'nA', reg, before, n, ids, parts, now })).then(() => n.away);
  const db = world(), w = { a: NOW, b: NOW + 3 * DAY }; assert.equal(await save(db, {}, { away: w }), undefined, 'a holiday of its own is not kept'); await op(db, { a: 'ask', n: 8 }); assert.deepEqual(await save(db, {}, { away: { a: A0, b: B0 } }), { a: A0, b: B0 });
  assert.deepEqual(await save(db, {}, { away: w }, { reg: REAL }), w, 'holiday mode, in a real region while ca1 is off'); assert.equal(await save(db, {}, { away: w }, { reg: REAL, parts: ON }), undefined);
  await run(db, A0); const wars = { nB: { t: A0 + HOUR, g: 'c' } }, t = A0 + HOUR; await assert.rejects(save(db, { wars: {} }, { wars }, { now: t, ids: ['nB'] }), e => code(e) === 'ca_cas_away' && e.details.d === 'nB'); await save(db, { wars }, { wars: {} }, { now: t, ids: ['nB'] }); await save(db, { wars: {} }, { wars }, { now: B0, ids: ['nB'] });
  const sealed = world(); sealed.runTransaction = f => f(new Proxy({}, { get() { throw new Error('read'); } })); await save(sealed, { away: w }, { away: { ...w } });
});
test('the gate: in a real region nothing of it while ca1 is off, and everything once it is on', async () => {
  const db = world({ reg: REAL }), was = J([...db.store]); await assert.rejects(op(db, { a: 'ask', n: 3 }, { reg: REAL }), e => code(e) === 'ca_off'); await assert.rejects(op(db, { a: 'end' }, { reg: REAL }), e => code(e) === 'ca_off'); assert.deepEqual(J([...db.store]), was);
  const r = await op(db, { a: 'ask', n: 3 }, { reg: REAL, parts: ON }); assert.deepEqual(r.away, { a: NOW + DAY, b: NOW + 4 * DAY }); await run(db, NOW + DAY, { reg: REAL, parts: ON }); assert.equal(pub(db).lv, NOW + 4 * DAY);
  await assert.rejects(op(world(), { a: 'ask', n: 3 }, { reg: REAL, parts: ON }), e => code(e) === 'ca_lv_nation'); assert.deepEqual(F.viewOf('public', { lv: 'x', bases: [] }), { bases: [] });
});
test('no refusal is named twice in a file of rules: the last one of a name is the only one a player would read', async () => {
  const { readdirSync } = await import('node:fs'), dir = new URL('../functions/', import.meta.url), twice = [];
  for (const f of readdirSync(dir).filter(f => /^ca-.*\.js$/.test(f))) { const seen = new Set(); for (const [, k] of readFileSync(new URL(f, dir), 'utf8').matchAll(/^\s+(ca_\w+): ['"`]/gm)) { if (seen.has(k)) twice.push(`${f} ${k}`); seen.add(k); } }
  assert.deepEqual(twice, []); const { CAS_WHY } = await import('../functions/ca-casus-core.js'); assert.match(CAS_WHY.ca_cas_away, /^Your nation is on leave/); assert.match(CAS_WHY.ca_cas_leave, /alliance/);
});

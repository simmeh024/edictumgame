// Asking for passage, in secret (#927; docs/ca-passage.md). The rules (functions/ca-ask-core.js), what the two nations do
// (functions/ca-ask.js), how it ends (functions/ca-ask-due.js) and the march on that land (functions/ca-pass.js, ca-march.js):
//   - what an act is, and what it may ask for and offer;
//   - limits: three requests a day, one between two nations at a time, seven days after a refusal;
//   - each side's copy: what it knows and no more; what an ally is told, and that the guest never hears of it;
//   - granted: a march goes over those hexes, and only those, if it is off them in time; refused, taken back, not answered: none;
//   - called off: six hours' notice; its time up; a war between the two; one of the two gone;
//   - then every division still there clears the land by the shortest way, on or back, and fights nothing; one not yet there turns
//     round, one on its way home goes on;
//   - what was offered: paid once the passage ran its time, back otherwise, never twice;
//   - a pause of the wars holds every clock of it; a computer nation of the Reach lets every army through;
//   - nothing public, and nothing outside the Forbidden Reach while Citadel Ares 1 is off.
// The page: test/ca-ask-page.test.mjs; who reads what: test/ca-forces-rules.test.mjs; in a real page: test/ca-ask-e2e.mjs.
// Run with: node --test test/ca-ask.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as K from '../functions/ca-march-core.js';
import * as Q from '../functions/ca-ask-core.js';
import * as MS from '../functions/ca-march.js';
import * as A from '../functions/ca-ask.js';
import * as D from '../functions/ca-ask-due.js';
import * as W from '../functions/ca-war.js';
import * as PA from '../functions/ca-pause.js';
import { pauseNew } from '../functions/ca-pause-core.js';
import * as R from '../functions/ca-resolver.js';
import { caPartsOf, caLvOf, caGroupOf, caPartOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import { asCaller, asReach } from '../functions/db.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current, read as readLazy, OUT } from '../tools/ca-ask-lazy.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', MIN = 60000, HOUR = 3600000, DAY = 86400000, T0 = 1_700_000_000_000, NOW = T0 + 10 * DAY;
const CONF = { v: 7, vals: { ...Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def])), ...STAND_IN } };
const reach = ms => regionMs(REG, ms), same = ms => ms, tank = { m: 'landship', u: { 1: 3 } };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const refused = (p, c, more) => assert.rejects(p, e => { assert.equal(code(e), c, e.stack); for (const [k, v] of Object.entries(more || {})) assert.equal(e.details[k], v, k); return true; });

/* ── the rules ── */
test('what an act is: the hexes, the hours, an offer that is set aside, a promise; anything else is none', () => {
  const q = { a: 'ask', d: 'nC', hx: [5, 6], n: 24 };
  assert.deepEqual(Q.askInput(q), { ...q, r: {} }); assert.deepEqual(Q.askInput({ ...q, r: { iron: 500, gold: 2, goods: 0 }, pay: 'cbAAAAAAAAAA', vow: 'pass', tg: 'nB' }), { ...q, r: { iron: 500, gold: 2 }, pay: 'cbAAAAAAAAAA', vow: 'pass', tg: 'nB' });
  for (const x of [{ hx: [] }, { hx: [5, 5] }, { hx: [-1] }, { hx: [1.5] }, { hx: 'x' }, { hx: Array.from({ length: 201 }, (_, i) => i) }, { n: 0 }, { n: 73 }, { n: 1.5 }, { r: { iron: 500 } }, { r: { iron: -1 } }, { r: { iron: 5001 }, pay: 'cbAAAAAAAAAA' }, { r: { gold: 51 }, pay: 'cbAAAAAAAAAA' }, { r: { people: 1 }, pay: 'cbAAAAAAAAAA' }, { pay: 'cbAAAAAAAAAA' }, { vow: 'moon' }, { vow: '__proto__' }, { tg: 'nC' }, { tg: 7 }, { d: '' }, { d: '__proto__' }, { a: 'x' }]) assert.equal(Q.askInput({ ...q, ...x }), null, JSON.stringify(x));
  const i = 'ABCDEFGHIJ0123456789';
  for (const a of ['back', 'yes', 'no', 'end']) { assert.deepEqual(Q.askInput({ a, d: 'nC', i, x: 1 }), { a, d: 'nC', i }); assert.equal(Q.askInput({ a, d: 'nC' }), null); }
  assert.deepEqual(Q.askInput({ a: 'tell', d: 'nC', i, to: ['nD', 'nD', 'nE'] }), { a: 'tell', d: 'nC', i, to: ['nD', 'nE'] }); for (const to of [[], 'nD', [7], Array(61).fill('x')]) assert.equal(Q.askInput({ a: 'tell', d: 'nC', i, to }), null);
  assert.deepEqual(Q.askNet({ iron: 500, food: 1, gold: 3 }), { iron: 450, gold: 3 }, 'stamp duty on the materials, as in a land deal; none on gold');
  assert.equal(Q.askPair('b', 'a'), 'a~b'); for (const k of Object.keys(Q.ASK_VOWS)) assert.ok(Q.ASK_VOWS[k]);
});

test('the limits: three a day, one between two at a time, seven days after a refusal; on the region’s clock', () => {
  const q = Q.askInput({ a: 'ask', d: 'nC', hx: [5], n: 24 }), o = { reg: REG, i: 'ABCDEFGHIJ0123456789', u: 'nA', un: 'Ardent', h: 'nC', hn: 'Corvin' }, a = Q.askNew(null, q, o, NOW, same), why = (X, L, t, u = 'nA') => Q.askWhy(X, L, u, u === 'nA' ? q : { ...q, d: 'nA' }, t, same);
  assert.deepEqual([a.st, a.x, a.p, a.us], ['ask', NOW + DAY, 'nA~nC', ['nA', 'nC']]);
  assert.equal(why(null, null, NOW), ''); assert.equal(why(a, null, NOW + 1), 'ca_ask_open'); assert.equal(why(a, null, NOW + 1, 'nC'), 'ca_ask_open', 'nor the other way round'); assert.equal(why(a, null, NOW + DAY), '', 'not answered in time');
  const no = Q.askNo(a, NOW + 5); assert.equal(why(no, null, NOW + 6), 'ca_ask_again'); assert.equal(Q.askAgain(no, 'nA', NOW + 6, same), NOW + 5 + 7 * DAY); assert.equal(why(no, null, NOW + 5 + 7 * DAY), ''); assert.equal(why(no, null, NOW + 6, 'nC'), '', 'the one that refused may ask itself');
  assert.equal(why(Q.askNew(no, { ...q, d: 'nA' }, { ...o, u: 'nC', h: 'nA' }, NOW + 9, same), null, NOW + 2 * DAY), 'ca_ask_again', 'and a request the other way does not wipe the wait');
  for (const st of ['off', 'late', 'end']) assert.equal(why({ ...a, st }, null, NOW + 6), '', st);
  const L = { sn: [NOW - DAY + 10, NOW - 50, NOW - 5] }; assert.equal(why(null, L, NOW), 'ca_ask_day'); assert.equal(Q.askDay(L, NOW, same), NOW + 10); assert.equal(why(null, L, NOW + 10), ''); assert.equal(why(null, { sn: [NOW - 50, NOW - 5] }, NOW), '');
  /* who may do what, and when */
  const yes = Q.askYes(a, NOW + HOUR, same), act = (X, u, x, t) => Q.askWhy(X, null, u, { d: u === 'nA' ? 'nC' : 'nA', i: o.i, ...x }, t, same); assert.deepEqual([yes.x, yes.oa], [NOW + 25 * HOUR, NOW + HOUR]);
  assert.deepEqual([act(a, 'nC', { a: 'yes' }, NOW), act(a, 'nA', { a: 'yes' }, NOW), act(a, 'nC', { a: 'back' }, NOW), act(a, 'nA', { a: 'back' }, NOW), act(a, 'nC', { a: 'end' }, NOW), act(a, 'nC', { a: 'yes', i: 'x'.repeat(20) }, NOW), act(a, 'nC', { a: 'yes' }, NOW + DAY)], ['', 'ca_ask_mine', 'ca_ask_mine', '', 'ca_ask_gone', 'ca_ask_gone', 'ca_ask_gone']);
  assert.equal(act(yes, 'nC', { a: 'end' }, NOW + 2 * HOUR), ''); assert.equal(act(yes, 'nC', { a: 'end' }, NOW + 19 * HOUR), 'ca_ask_soon'); assert.equal(Q.askNotice(yes, NOW + 2 * HOUR, same).x, NOW + 8 * HOUR);
  assert.equal(act(yes, 'nA', { a: 'tell', to: ['nD'] }, NOW), 'ca_ask_mine'); assert.equal(act({ ...yes, tl: { nD: { t: 1 } } }, 'nC', { a: 'tell', to: ['nD'] }, NOW), 'ca_ask_told'); assert.equal(act({ ...no }, 'nC', { a: 'tell', to: ['nD'] }, NOW + 6 * DAY), '', 'a refused one too'); assert.equal(act(no, 'nC', { a: 'tell', to: ['nD'] }, NOW + 8 * DAY), 'ca_ask_gone');
});

test('each side reads what it knows: whom the host told is the host’s alone, and an ally is not told what was answered', () => {
  const a = { ...Q.askNew(null, Q.askInput({ a: 'ask', d: 'nC', hx: [5, 6], n: 24, r: { iron: 500 }, pay: 'cbAAAAAAAAAA', tg: 'nB' }), { reg: REG, i: 'ABCDEFGHIJ0123456789', u: 'nA', un: 'Ardent', h: 'nC', hn: 'Corvin', tn: 'Brask' }, NOW, same), due: 'du1' }, t = Q.askTell(Q.askYes(a, NOW + 1, same), ['nD'], NOW + 2);
  const u = Q.askView(t, 'nA', same), h = Q.askView(t, 'nC', same);
  assert.deepEqual(Object.keys(u).sort(), ['at', 'hx', 'i', 'n', 'o', 'oa', 'on', 'pay', 'r', 'reg', 's', 'st', 'tg', 'x']); assert.deepEqual([u.s, u.o, u.on, h.s, h.o, h.on], ['u', 'nC', 'Corvin', 'h', 'nA', 'Ardent']);
  assert.ok(!JSON.stringify(u).includes('nD') && !('tt' in u), 'the guest is not told that the host told anyone'); assert.deepEqual(h.tl, { nD: { t: NOW + 2 } }); assert.ok(!('pay' in h));
  const tip = Q.askTip(t, NOW + 2); assert.deepEqual(Object.keys(tip).sort(), ['at', 'h', 'hn', 'hx', 'i', 'n', 'o', 'on', 'reg', 's', 'tg']); assert.deepEqual([tip.h, tip.o, tip.hx, tip.tg], ['nC', 'nA', [5, 6], { u: 'nB', n: 'Brask' }]);
  const no = Q.askNo(a, NOW + 3); assert.equal(Q.askView(no, 'nA', same).ag, NOW + 3 + 7 * DAY); assert.ok(!('ag' in Q.askView(no, 'nC', same)));
  assert.deepEqual(Q.askView(no, 'nA', same).py, [{ id: 'cfABCDEFGHIJ_0', r: { iron: 500 }, t: NOW + 3, w: 'back' }]); assert.ok(!('py' in Q.askView(no, 'nC', same)));
});

test('what was offered: to the host when the passage ran its time, or its guest began a war; back in every other case', () => {
  const a = Q.askNew(null, Q.askInput({ a: 'ask', d: 'nC', hx: [5], n: 24, r: { iron: 500, gold: 2 }, pay: 'cbAAAAAAAAAA' }), { reg: REG, i: 'ABCDEFGHIJ0123456789', u: 'nA', un: 'A', h: 'nC', hn: 'C' }, NOW, same), yes = Q.askYes(a, NOW, same), py = X => Object.fromEntries(Object.entries(X.py || {}).map(([u, l]) => [u, l.map(p => [p.w, p.r])]));
  const all = { iron: 500, gold: 2 }, net = { iron: 450, gold: 2 };
  assert.deepEqual(py(yes), {}); assert.deepEqual(py(Q.askOver(yes, yes.x)), { nC: [['in', net]] }); assert.deepEqual(py(Q.askOver(yes, NOW, { w: 'war', by: 'nA' })), { nC: [['in', net]] });
  assert.deepEqual(py(Q.askOver(yes, NOW, { w: 'war', by: 'nC' })), { nA: [['back', all]] }); assert.deepEqual(py(Q.askOver(yes, NOW, { w: 'gone' })), { nA: [['back', all]] }); assert.deepEqual(py(Q.askOver(Q.askNotice(yes, NOW, same), NOW + 6 * HOUR)), { nA: [['back', all]] });
  for (const X of [Q.askNo(a, NOW), Q.askBack(a, NOW), Q.askOver(a, a.x)]) assert.deepEqual(py(X), { nA: [['back', all]] }); assert.deepEqual([Q.askOver(a, a.x).st, Q.askOver(yes, yes.x).w, Q.askOver(Q.askNotice(yes, NOW, same), NOW).w], ['late', 'time', 'rv']);
  /* the next request keeps what the last one still has to hand over */
  assert.deepEqual(py(Q.askNew(Q.askNo(a, NOW), Q.askInput({ a: 'ask', d: 'nC', hx: [5], n: 1 }), { reg: REG, i: 'Z'.repeat(20), u: 'nA', h: 'nC' }, NOW + 1, same)), { nA: [['back', all]] });
});

test('a march when the passage is over: on or back to the nearest hex it may stand on, home, or on its way', () => {
  /*           0    1    2    3    4    5    6    7   */
  const at = [0, 10, 20, 30, 40, 50, 60, 70], m = (g, fr) => ({ h: at.map((_, i) => i), g, at, fr }), R1 = [{ u: 'nC', i: 2, j: 5, gr: 'r' }], go = (T, g = 'ooffffoo', fr = R1, gr = 'r') => K.marchClear(m(g, fr), T, gr);
  assert.deepEqual(go(15), { do: 'home' }, 'not there yet'); assert.deepEqual(go(25), { do: 'back', b: 1 }); assert.deepEqual(go(34), { do: 'back', b: 1 }, '24 behind it, 26 before it'); assert.deepEqual(go(35), { do: 'on', s: 6 }, 'as far either way: on'); assert.deepEqual(go(55), { do: 'on', s: 6 }); assert.deepEqual(go(65), { do: 'go' }, 'past it');
  assert.deepEqual(go(55, 'ooffffo', [{ u: 'nC', i: 2, j: 5, gr: 'r' }]), { do: 'go' }, 'the way off it is where it goes');
  /* land it may not stand on, before and behind */
  assert.deepEqual(go(25, 'offfffoo'), { do: 'back', b: 0 }, 'to where it set out'); assert.deepEqual(go(25, 'osffffoo'), { do: 'back', b: 0 }); assert.deepEqual(go(25, 'oofffsoo'), { do: 'back', b: 1 }); assert.deepEqual(go(41, 'oofffsoo'), { do: 'on', s: 6 }, 'through the shallows'); assert.deepEqual(go(55, 'ooffffse'), { do: 'back', b: 1 }, 'no fight to get off it');
  /* a friend’s land, or a passage of another nation’s, is no matter of this one */
  assert.deepEqual(go(25, 'ooffffoo', [{ u: 'nC', i: 2, j: 5 }]), { do: 'go' }); assert.deepEqual(go(25, 'ooffffoo', R1, 'other'), { do: 'go' });
  assert.deepEqual(go(25, 'oofofooo', [{ u: 'nC', i: 2, j: 2, gr: 'r' }, { u: 'nC', i: 4, j: 4, gr: 'r' }]), { do: 'on', s: 3 }, 'not over its other stretch'); assert.deepEqual(go(35, 'oofofooo', [{ u: 'nC', i: 2, j: 2, gr: 'r' }, { u: 'nC', i: 4, j: 4, gr: 'r' }]), { do: 'home' });
});

/* ── the server: A the guest, C the host, D an ally of C's, B the nation A is at war with, and a computer nation ── */
const H = (() => {
  const M = MS.regionMap(REG), N = M.cols * M.rows;
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) { const c = q.shift(); if (dist.get(c) === 9) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); } for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); } }
  }
  throw new Error('no line of land');
})();
const NPC_ID = 'npc-forbidden-nullmark', PAY = 'cbAAAAAAAAAA', PAIR = 'nA~nC';
const nation = (name, more = {}) => ({ reg: REG, j: JSON.stringify({ name, pop: 20, ...more }) });
const division = n => ({ b: 'b1', n, at: 0, s: [tank], rd: { gr: 1, p: 3, t: 0 } }), seat = s => ({ v: 2, reg: REG, t: 1, s, w: {}, a: s.def || '' });
function world(more = {}, { a = {}, c = {} } = {}) {
  return fakeDb({
    'nations/nA': nation('Ardent', { wars: { nB: { t: T0, g: 'c' } }, cbe: { id: PAY, r: { iron: 500, gold: 2 }, t: NOW }, ...a }), 'nations/nB': nation('Brask'), 'nations/nC': nation('Corvin', c), 'nations/nD': nation('Dorn'), 'nations/nE': nation('Eld'),
    'caForces/nA': { div: { d1: division(1), d2: division(2) }, rs: {}, rv: 4, alp: ['cbOLDOLDOLDO'], reg: REG, v: 1, t: 0 }, 'caForces/nA/bas/b1': { reg: REG, c: H[0], lv: 1, at: 1, nm: 'Fort Ardent' },
    'allyOf/nC': seat({ trade: 'al1' }), 'allyOf/nD': seat({ trade: 'al1' }), 'allyOf/nE': seat({ def: 'al5' }), ...more,
  });
}
const act = (db, uid, q, now = NOW, more = {}) => db.runTransaction(tx => { const x = Q.askInput(q); assert.ok(x, JSON.stringify(q)); return A.askAct(tx, db, { uid, reg: REG, parts: OFF, q: x, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop, ...more }); });
const ask = (db, more = {}, now = NOW) => act(db, 'nA', { a: 'ask', d: 'nC', hx: H.slice(2, 6), n: 24, ...more }, now), doc = (db, p = PAIR) => db.store.get('caAsks/' + p), copy = (db, u, o) => db.store.get(`caForces/${u}/ask/${o}`), iof = db => doc(db).i;
const grant = (db, now = NOW) => act(db, 'nC', { a: 'yes', d: 'nA', i: iof(db) }, now), call = (db, u, a, now, more = {}) => act(db, u, { a, d: u === 'nA' ? 'nC' : 'nA', i: iof(db), ...more }, now);
const dues = db => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && d.k === 'ask').map(([p, d]) => ({ id: p.slice(6), ...d }));
const run = async (db, now) => { const out = []; for (let i = 0; i < 20; i++) { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, lv: LV, dice: () => 0, key: KEY }); for (const e of r.ev) assert.ok(!e.why || e.why.length <= 24, e.k + ': ' + e.why); out.push(...r.ev); if (!r.more && !r.ev.length) break; } return out; };
/* over C's land (hexes 2 to 5) to A's own hex at the end */
const WAY = { h: H, g: 'ooffffoooo', f: Object.fromEntries(H.slice(2, 6).map(c => [c, 'nC'])) };
const depart = (db, { now = NOW + 1, d = 'd1', ...q } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: db.store.get('caForces/nA').rv, d, ...WAY, ...q }) }));
const recall = (db, m, now) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m, now }));
const mar = (db, id) => db.store.get('caForces/nA/mar/' + id), line = (db, u = 'nC') => db.store.get(`caForces/${u}/pas/nA`), ready = (db, d = 'd1') => db.store.get('caForces/nA').div[d].rd.p;

test('asked: both have a copy, its time to answer runs, and the payment pays for nothing else', async () => {
  const db = world(), r = await ask(db, { r: { iron: 500, gold: 2 }, pay: PAY, tg: 'nB', vow: 'peace' }), X = doc(db);
  assert.equal(r.ok, true); assert.deepEqual([X.st, X.u, X.un, X.h, X.hn, X.n, X.hx, X.tg, X.vow], ['ask', 'nA', 'Ardent', 'nC', 'Corvin', 24, H.slice(2, 6), { u: 'nB', n: 'Brask' }, 'peace']); assert.match(X.i, /^[A-Za-z0-9]{20}$/); assert.equal(X.x, NOW + reach(DAY));
  assert.deepEqual([copy(db, 'nA', 'nC').s, copy(db, 'nC', 'nA').s], ['u', 'h']); assert.ok(copy(db, 'nC', 'nA').exp); assert.deepEqual(copy(db, 'nA', '_').sn, [NOW]); assert.deepEqual(dues(db).map(d => [d.at, d.u, d.d, d.id]), [[X.x, 'nA', { p: PAIR }, X.due]]);
  const army = db.store.get('caForces/nA'); assert.deepEqual([army.alp, army.rv, Object.keys(army.div)], [['cbOLDOLDOLDO', PAY], 4, ['d1', 'd2']], 'no division changed');
  /* sent twice: one request */
  const again = await ask(db, { r: { iron: 500, gold: 2 }, pay: PAY, tg: 'nB', vow: 'peace' }, NOW + 5); assert.equal(again.dup, true); assert.equal(dues(db).length, 1); await refused(ask(db, { n: 12 }), 'ca_ask_open'); await refused(act(db, 'nC', { a: 'ask', d: 'nA', hx: [H[0]], n: 2 }), 'ca_ask_open');
  await refused(act(db, 'nA', { a: 'ask', d: 'nD', hx: [H[7]], n: 2, r: { iron: 1 }, pay: PAY }), 'ca_ask_spent'); await refused(ask(world(), { r: { iron: 501 }, pay: PAY }), 'ca_ask_unpaid'); await refused(ask(world(), { r: { iron: 1 }, pay: 'cbBBBBBBBBBB' }), 'ca_ask_unpaid');
  await refused(ask(world({ 'caForces/nA/bas/b1': { reg: REG, c: H[0], lv: 1, at: 1, nm: 'Fort Ardent', pay: PAY, pays: [PAY] } }), { r: { iron: 1 }, pay: PAY }), 'ca_ask_spent');
});

test('who can be asked: a nation of the region that is no friend and no enemy, by one with an army', async () => {
  await refused(act(world(), 'nA', { a: 'ask', d: 'nX', hx: [1], n: 2 }), 'ca_ask_who'); await refused(ask(world({ 'nations/nC': { ...nation('C'), reg: 'meridian' } })), 'ca_ask_who'); await refused(ask(world({ 'nations/nA': { ...nation('A'), reg: 'meridian' } })), 'ca_ask_nation');
  await refused(ask(world({ 'allyOf/nA': seat({ trade: 'al1' }) })), 'ca_ask_friend'); await refused(act(world(), 'nA', { a: 'ask', d: 'nB', hx: [1], n: 2 }), 'ca_ask_war'); await refused(ask(world({}, { c: { wars: { nA: { t: T0, g: 'c' } } } })), 'ca_ask_war');
  await refused(ask(world({ 'caForces/nA': { div: {}, rs: {}, rv: 0, reg: REG, v: 1, t: 0 } })), 'ca_ask_army'); await refused(ask(world({ 'caForces/nA': undefined })), 'ca_ask_army'); await refused(ask(world(), { tg: 'nD' }), 'ca_ask_target'); await refused(ask(world(), { hx: [9_999_999] }), 'ca_ask_bad');
  /* three a day, whoever is asked and whatever was answered */
  const db = world(); for (const [i, d] of ['nC', 'nD', 'nE'].entries()) await act(db, 'nA', { a: 'ask', d, hx: [1], n: 2 }, NOW + i); await call(db, 'nA', 'back', NOW + 3); await refused(ask(db, {}, NOW + 9), 'ca_ask_day', { until: NOW + reach(DAY) }); assert.equal((await ask(db, {}, NOW + reach(DAY))).ok, true);
});

test('refused, taken back, or not answered: no passage, and what was offered goes back, once', async () => {
  const offer = { r: { iron: 500, gold: 2 }, pay: PAY }, back = X => X.py.nA.map(p => [p.w, p.r]);
  const no = world(); await ask(no, offer); await refused(call(no, 'nA', 'no', NOW + 1), 'ca_ask_mine'); await call(no, 'nC', 'no', NOW + 1); assert.equal((await call(no, 'nC', 'no', NOW + 2)).dup, true); assert.deepEqual([doc(no).st, back(doc(no)), dues(no)], ['no', [['back', { iron: 500, gold: 2 }]], []]); assert.ok(!('due' in doc(no)));
  await refused(ask(no, {}, NOW + 9), 'ca_ask_again', { until: NOW + 1 + reach(7 * DAY) }); assert.equal(copy(no, 'nA', 'nC').ag, NOW + 1 + reach(7 * DAY)); assert.equal((await ask(no, {}, NOW + 1 + reach(7 * DAY))).ok, true); assert.deepEqual(copy(no, 'nA', 'nC').py.length, 1, 'and its game still finds what came back');
  const off = world(); await ask(off, offer); await refused(call(off, 'nC', 'back', NOW + 1), 'ca_ask_mine'); await call(off, 'nA', 'back', NOW + 1); assert.deepEqual([doc(off).st, back(doc(off)), dues(off)], ['off', [['back', { iron: 500, gold: 2 }]], []]); assert.equal((await ask(off, {}, NOW + 2)).ok, true, 'no wait after its own');
  const late = world(); await ask(late, offer); await run(late, doc(late).x - 1); assert.equal(doc(late).st, 'ask'); await run(late, doc(late).x + 1); assert.deepEqual([doc(late).st, copy(late, 'nA', 'nC').st, copy(late, 'nC', 'nA').st, back(doc(late)), dues(late)], ['late', 'late', 'late', [['back', { iron: 500, gold: 2 }]], []]); await refused(call(late, 'nC', 'yes', doc(late).ed + 1), 'ca_ask_gone');
  await refused(depart(no), 'ca_mar_friend', { d: 'nC' });
});

test('let through: over those hexes alone, for that time alone, and by nobody else', async () => {
  const db = world(); await ask(db); await refused(depart(db), 'ca_mar_friend', { d: 'nC' }); await refused(call(db, 'nA', 'yes', NOW), 'ca_ask_mine'); await grant(db); const X = doc(db); assert.deepEqual([X.st, X.oa, X.x], ['yes', NOW, NOW + reach(DAY)]); assert.deepEqual(dues(db).map(d => [d.at, d.id]), [[X.x, X.due]], 'the time to answer is no matter any more');
  const r = await depart(db), m = mar(db, r.id); assert.deepEqual(m.fr, [{ u: 'nC', i: 2, j: 5, gr: X.i }]); await run(db, m.at[2] + 1); assert.deepEqual([line(db).f, line(db).a, line(db).x, line(db).gr], ['nA', m.at[2], m.at[6], true]); await run(db, m.end + 1); assert.equal(mar(db, r.id).st, 'in'); assert.ok(m.end < X.x);
  /* a hex beside those; a request the other way; too late to be off it in time */
  await refused(depart(world({ [`caAsks/${PAIR}`]: { ...X, hx: H.slice(2, 5) } })), 'ca_mar_friend', { d: 'nC' }); await refused(depart(world({ [`caAsks/${PAIR}`]: { ...X, u: 'nC', h: 'nA' } })), 'ca_mar_friend'); await refused(depart(world({ [`caAsks/${PAIR}`]: { ...X, reg: 'meridian' } })), 'ca_mar_friend');
  const off = m.at[6] - m.at[0], at = X.x - off; await refused(depart(db, { d: 'd2', now: at + 1 }), 'ca_mar_over', { d: 'nC', until: X.x }); assert.ok(await depart(world({ [`caAsks/${PAIR}`]: X }), { now: at })); await refused(depart(world({ [`caAsks/${PAIR}`]: X }), { now: X.x }), 'ca_mar_friend');
  await refused(depart(world({ [`caAsks/${PAIR}`]: X }, { c: { wars: { nA: { t: T0, g: 'c' } } } })), 'ca_mar_friend');
  /* friends by now: no passage is needed, and its end is nothing to the march */
  const kin = world(); await ask(kin); await grant(kin); kin.store.set('allyOf/nA', seat({ trade: 'al1' })); const k = await depart(kin); assert.ok(!('gr' in mar(kin, k.id).fr[0]));
});

test('told to allies: who asked, for what and against whom; never to the guest, nor to anyone who is no ally', async () => {
  const db = world(); await ask(db, { tg: 'nB' }); await refused(call(db, 'nA', 'tell', NOW + 1, { to: ['nD'] }), 'ca_ask_mine'); const r = await call(db, 'nC', 'tell', NOW + 1, { to: ['nD', 'nE', 'nA', 'nB', 'nX'] }); assert.deepEqual(r.told, ['nD']);
  const tip = copy(db, 'nD', 't-' + iof(db)); assert.deepEqual([tip.h, tip.hn, tip.o, tip.on, tip.hx, tip.n, tip.tg.n], ['nC', 'Corvin', 'nA', 'Ardent', H.slice(2, 6), 24, 'Brask']); assert.ok(!('st' in tip) && !('r' in tip)); for (const u of ['nE', 'nB', 'nA']) assert.equal(copy(db, u, 't-' + iof(db)), undefined);
  assert.ok(!JSON.stringify(copy(db, 'nA', 'nC')).includes('nD')); assert.deepEqual(copy(db, 'nC', 'nA').tl, { nD: { t: NOW + 1 } }); assert.equal(dues(db).length, 1, 'its time to answer runs on'); assert.equal(doc(db).due, dues(db)[0].id);
  await refused(call(db, 'nC', 'tell', NOW + 2, { to: ['nD'] }), 'ca_ask_told'); await refused(call(db, 'nC', 'tell', NOW + 2, { to: ['nE'] }), 'ca_ask_ally'); await grant(db, NOW + 3); assert.deepEqual(copy(db, 'nC', 'nA').tl, { nD: { t: NOW + 1 } }, 'and then lets it through: grant and tell');
});

test('its time is up: a division still there clears the land, one not yet there turns round, one going home goes on; nobody fights', async () => {
  /* two hours are let: a march that was held up is still there. T: when the passage ends */
  const setup = async T => { const db = world(); await ask(db); await grant(db); const r = await depart(db), m = mar(db, r.id), X = doc(db); db.store.set('caAsks/' + PAIR, { ...X, x: T(m) }); db.store.set('caDue/' + X.due, { ...db.store.get('caDue/' + X.due), at: T(m) }); return { db, id: r.id, m, x: T(m) }; };
  /* just on it: back to the hex before it */
  const a = await setup(m => m.at[2] + 1000); await run(a.db, a.x); let n = mar(a.db, a.id); assert.deepEqual([n.st, n.sb, n.cb, n.bk, n.hm, n.hd], ['back', 1, 'pass', a.x, 2 * a.x - a.m.at[1], false]); assert.equal(line(a.db).x, 2 * a.x - a.m.at[1], 'and the host sees until when'); assert.equal(doc(a.db).st, 'end'); assert.equal(doc(a.db).w, 'time');
  await refused(recall(a.db, a.id, a.x + 1), 'ca_mar_home'); await run(a.db, n.hm); n = mar(a.db, a.id); assert.deepEqual([n.st, n.sc, K.marchAt(n)], ['stop', 1, H[1]]); assert.equal(a.db.store.get('caForces/nA').div.d1.mr, a.id, 'it stands there until it is ordered on'); assert.equal((await recall(a.db, a.id, n.hm + 9)).ok, true); assert.equal(mar(a.db, a.id).hm, n.hm + 9 + a.m.at[1] - a.m.at[0]);
  /* nearly over it: on to the first hex behind it, and no further */
  const b = await setup(m => m.at[6] - 1000); await run(b.db, b.x); n = mar(b.db, b.id); assert.deepEqual([n.st, n.k, n.to, n.h.length, n.g, n.end, n.cb, n.fr], ['go', 'mv', H[6], 7, 'ooffffo', b.m.at[6], 'pass', []].map((v, i) => (i === 7 ? n.fr : v))); await run(b.db, n.end); assert.deepEqual([mar(b.db, b.id).st, K.marchAt(mar(b.db, b.id))], ['in', H[6]]);
  /* not there yet: home. Past it, or on its way home over it: on */
  const c = await setup(m => m.at[1] + 1000); await run(c.db, c.x); assert.deepEqual([mar(c.db, c.id).st, mar(c.db, c.id).cb, mar(c.db, c.id).hm], ['back', 'pass', 2 * c.x - c.m.at[0]]); assert.ok(!('sb' in mar(c.db, c.id))); await run(c.db, 2 * c.x - c.m.at[0]); assert.equal(mar(c.db, c.id).st, 'home');
  const d = await setup(m => m.at[6] + 1000); await run(d.db, d.x); assert.deepEqual([mar(d.db, d.id).st, mar(d.db, d.id).end], ['go', d.m.end]); await run(d.db, d.m.end); assert.equal(mar(d.db, d.id).st, 'in');
  const e = await setup(m => m.at[4]); await recall(e.db, e.id, e.m.at[3]); const was = mar(e.db, e.id); await run(e.db, e.x); assert.deepEqual([mar(e.db, e.id).st, mar(e.db, e.id).hm, 'sb' in mar(e.db, e.id)], ['back', was.hm, false]);
  /* allies by then: it is a friend's land now */
  const f = await setup(m => m.at[3]); f.db.store.set('allyOf/nA', seat({ trade: 'al1' })); await run(f.db, f.x); assert.equal(doc(f.db).st, 'end'); assert.equal(mar(f.db, f.id).st, 'go');
});

test('an attack over that land: its readiness point, its place in the cap and its warning go with it', async () => {
  const db = world(); await ask(db); await grant(db); const g = 'ooffffoooe', r = await depart(db, { g, e: { [H[9]]: 'nB' } }), m = mar(db, r.id); assert.deepEqual([m.k, m.cs, m.pt], ['at', true, 1]); const p = ready(db); await call(db, 'nC', 'end', m.at[2] + 1); const X = doc(db); assert.equal(X.x, m.at[2] + 1 + reach(6 * HOUR));
  db.store.set('caAsks/' + PAIR, { ...X, x: m.at[3] }); db.store.set('caDue/' + X.due, { ...db.store.get('caDue/' + X.due), at: m.at[3] }); await run(db, m.at[3]); const n = mar(db, r.id); assert.deepEqual([n.st, n.cs, n.gv, ready(db)], ['back', false, 1, p + 1]); assert.equal([...db.store].filter(([k, d]) => k.startsWith('caDue/') && d.k === 'arrive').length, 1); assert.equal([...db.store.keys()].filter(k => k.startsWith('caBattles/')).length, 0);
});

test('called off: six hours’ notice, never later than it was to end; what was offered goes back', async () => {
  const db = world(); await ask(db, { r: { iron: 500 }, pay: PAY }); await grant(db); await refused(call(db, 'nA', 'end', NOW + 1), 'ca_ask_mine'); await call(db, 'nC', 'end', NOW + MIN); const X = doc(db); assert.deepEqual([X.st, X.rv, X.x], ['yes', NOW + MIN, NOW + MIN + reach(6 * HOUR)]); assert.deepEqual(dues(db).map(d => [d.at, d.id]), [[X.x, X.due]]);
  assert.equal((await call(db, 'nC', 'end', NOW + 2 * MIN)).dup, true); assert.ok(await depart(db, { now: NOW + 2 * MIN }), 'until then it holds'); await run(db, X.x); assert.deepEqual([doc(db).st, doc(db).w, doc(db).py.nA.map(p => p.w)], ['end', 'rv', ['back']]); await refused(call(db, 'nC', 'end', X.x + 1), 'ca_ask_gone');
  const paid = world(); await ask(paid, { r: { iron: 500, gold: 2 }, pay: PAY }); await grant(paid); await run(paid, doc(paid).x); assert.deepEqual(copy(paid, 'nC', 'nA').py.map(p => [p.w, p.r]), [['in', { iron: 450, gold: 2 }]]); assert.ok(!('py' in copy(paid, 'nA', 'nC')));
});

test('a war between the two ends it at once, whoever began it; one with anyone else does not', async () => {
  const cas = (u, d) => ({ id: 'cbWWWWWWWWWW', reg: REG, p: [u, d].sort().join('~'), u, un: u, d, dn: d, m: [{ k: 'sorry' }], r: 'border', a: NOW + 30 * DAY, at: NOW - DAY, x: NOW + DAY, w: NOW - 1, st: 'on' });
  const begin = (db, u, d, now) => db.runTransaction(async tx => { const s = await W.warSaves(tx, db, { uid: u, reg: REG, before: {}, n: { wars: { [d]: { t: now } } }, cas: [{ c: cas(u, d), t: now, W: null }], now, vals: CONF.vals, parts: OFF, lv: LV }); W.warSavesNote(tx, db, s); });
  const db = world(); await ask(db, { r: { iron: 500 }, pay: PAY }); await grant(db); const r = await depart(db), m = mar(db, r.id); await begin(db, 'nC', 'nA', m.at[2] + 5); await run(db, m.at[2] + 5); assert.deepEqual([doc(db).st, doc(db).w, doc(db).py.nA.map(p => p.w), mar(db, r.id).st, mar(db, r.id).sb], ['end', 'war', ['back'], 'back', 1]); assert.deepEqual(dues(db), []);
  const own = world(); await ask(own, { r: { iron: 500 }, pay: PAY }); await grant(own); await begin(own, 'nA', 'nC', NOW + 5); await run(own, NOW + 5); assert.deepEqual([doc(own).w, doc(own).py.nC.map(p => p.w)], ['war', ['in']], 'the guest began it: the host keeps what was offered');
  const wait = world(); await ask(wait); await begin(wait, 'nC', 'nA', NOW + 5); await run(wait, NOW + 5); assert.deepEqual([doc(wait).st, doc(wait).w], ['late', 'war']);
  const other = world(); await ask(other); await begin(other, 'nA', 'nE', NOW + 5); assert.equal(dues(other).length, 1); await run(other, NOW + 5); assert.equal(doc(other).st, 'ask');
});

test('one of the two is gone: it is over, the other keeps its copy, and its offer comes back', async () => {
  const db = world({ 'caControl/switches': {} }); await ask(db, { r: { iron: 500 }, pay: PAY }); await grant(db); assert.equal(await D.askForget(db, 'nC', NOW + 5), 1); assert.equal(doc(db), undefined); assert.deepEqual(dues(db), []); assert.deepEqual([copy(db, 'nA', 'nC').st, copy(db, 'nA', 'nC').w, copy(db, 'nA', 'nC').py.map(p => p.w)], ['end', 'gone', ['back']]); assert.equal(await D.askForget(db, 'nC', NOW + 5), 0);
  assert.match(read('functions/index.js'), /await askForget\(db, uid\)[^\n]*\n  await ledgerForget\(db, uid\);\n  await forcesForget\(db, uid\);/);
});

test('the two moved to another region: what stands there is over first, and what it still has to pay out goes on', async () => {
  const db = world(), py = { nA: [{ id: 'cfOLDOLDOLDO_0', r: { iron: 5 }, t: NOW - 1, w: 'back' }] }, old = st => db.store.set('caAsks/' + PAIR, { reg: 'meridian', p: PAIR, us: ['nA', 'nC'], i: 'o'.repeat(20), u: 'nA', h: 'nC', hx: [1], n: 3, at: NOW - 5, st, x: NOW + HOUR, no: { nA: NOW - 1 }, py });
  old('ask'); await refused(ask(db), 'ca_ask_open'); old('yes'); await refused(ask(db), 'ca_ask_open'); await refused(act(db, 'nC', { a: 'yes', d: 'nA', i: 'o'.repeat(20) }), 'ca_ask_gone');
  old('no'); await ask(db); assert.deepEqual([doc(db).reg, doc(db).st, doc(db).py, doc(db).no, copy(db, 'nA', 'nC').py], [REG, 'ask', py, undefined, py.nA], 'a refusal there holds nobody back here');
  assert.match(read('functions/roleplay-move.js'), /\['wars', \(\) => quitForget\(db, uid\)\], \['asks', \(\) => askForget\(db, uid\)\], [^\n]*\['forces', \(\) => forcesForget\(db, uid\)\]/, 'and a move that clears a nation clears this too');
});

test('a pause of the region’s wars holds the time to answer and the time of a passage, and every march on it', async () => {
  const pause = (db, t, h = 12) => db.runTransaction(async tx => { await tx.get(R.resRef(db, REG)); PA.pausePut(tx, db, { reg: REG, parts: OFF, p: pauseNew('pz01', h, t, 'admin'), now: t }); });
  const db = world(); await ask(db); const x0 = doc(db).x; await pause(db, NOW + 5); await run(db, NOW + 6); const by = doc(db).x - x0; assert.equal(by, 12 * HOUR); assert.equal(copy(db, 'nC', 'nA').x, x0 + by); assert.deepEqual(dues(db).map(d => d.at), [x0 + by]); await run(db, x0 + 1); assert.equal(doc(db).st, 'ask'); await run(db, x0 + by); assert.equal(doc(db).st, 'late');
  const on = world(); await ask(on); await grant(on); const r = await depart(on), m = mar(on, r.id), x = doc(on).x; await pause(on, m.at[3]); await run(on, m.at[3] + 1); assert.equal(doc(on).x, x + 12 * HOUR); assert.equal(mar(on, r.id).end, m.end + 12 * HOUR); await run(on, m.end + 12 * HOUR); assert.equal(mar(on, r.id).st, 'in');
});

test('a computer nation of the Reach lets every army through at once; one can ask the tester', () => asReach(async () => {
  const at = Date.now(), db = world(), auth = { uid: 'nA', token: { frt: 'forbidden' } }, q = { op: 'caAsk', a: 'ask', d: NPC_ID, hx: H.slice(2, 6), n: 24 }, op = (d, now = at, w = auth) => asCaller(w, () => A.caAskOp(db, w, d, async () => {}, now)), P = [NPC_ID, 'nA'].sort().join('~');
  const a = await op(q); assert.deepEqual([a.ok, a.ask.st, a.ask.on, a.ask.x], [true, 'yes', 'Nullmark', at + reach(DAY)]); assert.equal(copy(db, 'nA', NPC_ID).st, 'yes'); assert.equal(copy(db, NPC_ID, 'nA'), undefined, 'one the game plays has no copy'); assert.equal(doc(db, P).st, 'yes');
  assert.ok(await depart(db, { now: at + 1, f: Object.fromEntries(H.slice(2, 6).map(c => [c, NPC_ID])) }));
  await refused(op({ ...q, d: 'nA' }), 'ca_ask_bad'); await refused(op({ ...q, n: 99 }), 'ca_ask_bad'); await assert.rejects(A.caAskOp(db, null, q, async () => {}), e => e.code === 'unauthenticated'); await refused(op(q, at + 5), 'ca_ask_open');
  /* between two players, through the op: the answer names what was told */
  const b = await op({ op: 'caAsk', a: 'ask', d: 'nC', hx: [H[2]], n: 2 }), host = { uid: 'nC', token: { frt: 'forbidden' } }; assert.equal(b.ask.st, 'ask'); const c = await op({ op: 'caAsk', a: 'tell', d: 'nA', i: b.ask.i, to: ['nD'] }, at + 1, host); assert.deepEqual([c.n, c.ask.s], [1, 'h']); assert.equal((await op({ op: 'caAsk', a: 'yes', d: 'nA', i: b.ask.i }, at + 2, host)).ask.st, 'yes');
  const x = { id: NPC_ID, name: 'Nullmark' }, from = (b, hx = H.slice(0, 2), now = NOW) => b.runTransaction(tx => A.askFromNpc(tx, b, { x, uid: 'nC', reg: REG, parts: OFF, hx, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), t = world(), r = await from(t); assert.ok(r.i && r.x > NOW); assert.deepEqual([copy(t, 'nC', NPC_ID).s, copy(t, 'nC', NPC_ID).st, copy(t, 'nC', NPC_ID).vow], ['h', 'ask', 'pass']); assert.equal((await from(t)).again, true);
  await act(t, 'nC', { a: 'no', d: NPC_ID, i: r.i }, NOW + 1); assert.match((await from(t, undefined, NOW + 2)).say, /^You refused Nullmark lately/); assert.equal((await from(world(), [])).why, 'fr_scen_ask');
}));

test('the words of it: what each message says, and that an ally’s says who told it', () => {
  const X = { ...Q.askNew(null, Q.askInput({ a: 'ask', d: 'nC', hx: [5], n: 24, tg: 'nB' }), { reg: REG, i: 'Z'.repeat(20), u: 'nA', un: 'Ardent', h: 'nC', hn: 'Corvin', tn: 'Brask' }, NOW, same) }, say = (a, Y = X) => Object.values(A.askWords(Y, a, NOW)).join('. ');
  assert.equal(say('ask'), 'Ardent asks to cross your land. Its armies want to go over one hex of yours, for 24 hours. Only the two of you know. Answer within 24 hours.'); assert.match(say('yes', Q.askYes(X, NOW, same)), /^Corvin lets your armies through\. You may go over one hex of its land for 24 hours\./); assert.match(say('no'), /ask it again in 7 days/); assert.match(say('end', Q.askNotice(Q.askYes(X, NOW, same), NOW, same)), /in 6 hours/); assert.match(say('back'), /takes its request back/);
  assert.deepEqual(A.askTipWords(X), { title: 'Corvin tells you something in confidence', body: 'Ardent asked to march over one hex of its land, against Brask. Nothing public says so.' });
});

test('dark, private and in its place: a ca1 op of the lever group cb, no public writer, and the page’s copy is current', async () => {
  assert.equal(caPartOf('caAsk'), 'ca1'); assert.equal(caGroupOf('caAsk'), 'cb'); assert.equal(R.RES_KINDS.ask, D.ASK_DUE); assert.equal(readLazy(OUT), current(), 'run node tools/ca-ask-lazy.mjs');
  const w = { window: {} }; (await import('node:vm')).runInNewContext(readLazy(OUT), w); assert.deepEqual(Object.keys(w.window.EdictumLazy.caaskcore({})).sort(), Object.keys(Q).sort(), 'every rule of it');
  const db = world(); await assert.rejects(db.runTransaction(tx => A.askAct(tx, db, { uid: 'nA', reg: 'meridian', parts: OFF, q: Q.askInput({ a: 'ask', d: 'nC', hx: [1], n: 1 }), now: NOW, dueAdd: R.dueAdd, dueDrop: R.dueDrop })), e => ['ca_off', 'ca_ask_nation'].includes(code(e)));
  /* nothing of it where anyone else reads: no channel, no news, no public summary */
  for (const f of ['ca-ask.js', 'ca-ask-due.js', 'ca-ask-core.js']) assert.doesNotMatch(read('functions/' + f), /chanSay|chanRun|publicSet|publicAggress|caPublic|regionNews|dispatch/, f); assert.doesNotMatch(read('functions/ca-ask-due.js'), /from '\.\/ca-(resolver|march|ask)\.js'/);
  assert.match(read('functions/index.js'), /e\.k !== 'ask'/); const done = world(); await ask(done, { tg: 'nB' }); await grant(done); const r = await depart(done); await run(done, mar(done, r.id).end + reach(3 * DAY)); assert.deepEqual([...done.store.keys()].filter(k => !/^(nations|allyOf|caForces|caAsks|caDue|caRes)\//.test(k)), [], 'and nothing of it is written anywhere else');
  const x = JSON.parse(read('firestore.indexes.json')); for (const g of ['ask', 'caAsks']) assert.deepEqual(x.fieldOverrides.filter(f => f.collectionGroup === g), [{ collectionGroup: g, fieldPath: 'exp', ttl: true, indexes: [] }]);
});

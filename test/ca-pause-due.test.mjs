// One pause rule, on the resolver (#846; docs/ca-pause.md). On the stand-in Firestore these tests check:
//   - a march on its way stands where it was and arrives as much later, with its looks; called back in a pause, or from the
//     field, it turns round once the pause is over; ended sooner, or later, everything moves by the difference, once;
//   - a base siege, and today's sieges of a capital and a city, end as much later; a ceasefire inside a pause counts once;
//   - a war's clocks, its truce, a casus belli and an offer of a ceasefire wait, and a declaration already made;
//   - what falls due before the pause is over, and is not moved yet, is moved and never run; what was added in the pause as well;
//   - a region with more than one page of marches is gone through to the end;
//   - an admin asks for one in the Forbidden Reach, ends it and is refused nonsense; it is logged and in the audit log;
//   - a save that begins a war in one is refused, one with a computer nation that began before is not;
//   - the go-live's step pauses the regions and counts the wars that are on as declared, with no wait and no mark.
// The rules alone: test/ca-pause.test.mjs; on the emulators: test/ca-pause-admin.test.mjs; in a browser: test/ca-pause-e2e.mjs.
//   node --test test/ca-pause-due.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as P from '../functions/ca-pause-core.js';
import * as PA from '../functions/ca-pause.js';
import * as PD from '../functions/ca-pause-due.js';
import * as PL from '../functions/ca-pause-live.js';
import * as E from '../functions/ca-cease-core.js';
import * as A from '../functions/ca-cease.js';
import * as W from '../functions/ca-war-core.js';
import * as B from '../functions/ca-war.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { csgReady, siegeReady } from '../functions/war-rules.js';
import { caForget, caPause, caPartsOf, caLvOf } from '../functions/ca-gate.js';
import { ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const code = e => (e && e.details && e.details.code) || (e && e.code);
const refused = (p, c, f) => assert.rejects(p, e => (assert.equal(code(e), c, e.message), f && f(e.details), true));
const OFF = caPartsOf(null), LV = caLvOf(null), REG = 'forbidden', MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR, T0 = 1_700_000_000_000, NOW = T0 + 10 * DAY;
/* made-up numbers: how long a ceasefire lasts at the most and an offer stands have no public value */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'cease.max': 5, 'cease.offer': 20 };
const CONF = { v: 9, vals: VALS }, fr = ms => regionMs(REG, ms), SP = W.warSpans(VALS, fr);
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });

/* a line of land on the Reach's own map: A's base on L[0], B's on L[6] */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const L = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from];
    while (q.length) {
      const c = q.shift();
      if (dist.get(c) === 14) { const h = []; for (let x = c; x >= 0; x = prev.get(x)) h.push(x); return h.reverse(); }
      for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); }
    }
  }
  throw new Error('no line of land');
})();
const HEX = L[6], RIFLE = 'boltRifle', TANK = 'landship', PAIR = 'caWars/nA~nB';
const slot = (m, c) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const base = (c, lv, nm) => ({ reg: REG, c, k: 'fort', w: nm, nm: 'Fort ' + nm, lv, at: 0, n: 1, pay: 'cbAAAAAAAAAA' });
const nation = (nm, wars = {}) => ({ reg: REG, name: nm, j: JSON.stringify({ pop: 20, name: nm, founded: T0 - DAY, wars }), army: 1 });
async function world({ bDivs = {}, more = {} } = {}) {
  const side = (u, nm, wars, divs, b, us) => ({ ['nations/' + u]: nation(nm, wars), ['caLedger/' + u]: ledger(us), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, [`caForces/${u}/bas/b1`]: b, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] } });
  const db = fakeDb({ ...side('nA', 'Ardent', { nB: { t: T0, g: 'c' } }, { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }, base(L[0], 5, 'Vigil'), { [TANK]: 120 }), ...side('nB', 'Brask', {}, bDivs, base(HEX, 5, 'Ardent'), { [RIFLE]: 900 }), ...more });
  await db.runTransaction(async tx => B.warBegin(tx, db, { c: { id: 'cbAAAAAAAAAA', reg: REG, p: 'nA~nB', u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', m: [{ k: 'hex', c: [L[8]] }], r: 'border', a: NOW + 30 * DAY, at: NOW - HOUR }, t: NOW - HOUR, reg: REG, vals: VALS, now: NOW - HOUR, add: e => R.dueAdd(tx, db, { reg: REG, parts: OFF, now: NOW - HOUR, ...e }), drop: () => {} }));
  return db;
}
const get = (db, p) => db.store.get(p), war = db => get(db, PAIR), mar = (db, id) => get(db, `caForces/nA/mar/${id}`), army = (db, u = 'nA') => get(db, 'caForces/' + u), hold = db => get(db, `caHex/${REG}_${HEX}`);
const dues = (db, k) => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && (!k || d.k === k)).map(([p, d]) => ({ id: p.slice(6), ...d }));
const run = async (db, now) => { const r = await R.resolveRegion(db, REG, { now, by: 'test', parts: OFF, conf: CONF, lv: LV, dice: () => 0, key: KEY, runs: 60 }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); return r; };
const depart = (db, h, g, { d = 'd1', now = NOW } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: army(db).rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, 'nB'])) }) }));
const back = (db, m, now, pz) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m, now, pz }));
const act = (db, uid, a, now, more = {}) => db.runTransaction(tx => A.ceaseAct(tx, db, { uid, reg: REG, parts: OFF, vals: VALS, q: E.ceaseInput({ d: uid === 'nA' ? 'nB' : 'nA', a, ...more }), now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
/* pause p put on the region and carried out, as the admin's op does */
const put = (db, p, now, go = true) => db.runTransaction(async tx => { await tx.get(R.resRef(db, REG)); PA.pausePut(tx, db, { reg: REG, parts: OFF, p, now }); }).then(() => (go ? run(db, now) : null));
const OUT = L.slice(0, 7), OUTG = 'ooooooe', WAY = L.slice(0, 5), WAYG = 'ooooo';

test('a march on its way stands where it was, and arrives as much later; the pause ended sooner, by the difference, once', async () => {
  const db = await world(), r = await depart(db, OUT, OUTG), m0 = mar(db, r.id), t = m0.at[0] + Math.round((m0.end - m0.at[0]) * 0.4), p = P.pauseNew('pz01', 12, t, 'admin'), due0 = dues(db, 'arrive')[0], share = K.marchShare(m0, t);
  const v = await put(db, p, t); assert.deepEqual(v.ev.map(e => [e.k, e.ok]), [['pause', true]]);
  const m = mar(db, r.id); assert.deepEqual([m.end, m.at, m.st], [m0.end + 12 * HOUR, m0.at.map(x => x + 12 * HOUR), 'go']); assert.deepEqual(m.pu, { i: 'pz01', f: t, n: 12 * HOUR });
  const [e, ...no] = dues(db, 'arrive'); assert.deepEqual([no.length, e.id, e.at, e.pz], [0, due0.id, m.end, PD.pauseTag(p)], 'its arrival moved, and is the same one');
  for (const x of [t, t + 5 * HOUR, p.x]) assert.ok(Math.abs(K.marchShare(m, P.pauseClock(m.pu, x)) - share) < 1e-9, 'it stands where it was');
  assert.equal((await run(db, m0.end)).n, 0, 'nothing when it would have arrived'); assert.equal(mar(db, r.id).st, 'go');
  /* again: nothing moves twice */
  await put(db, p, t + HOUR); assert.equal(mar(db, r.id).end, m.end);
  const cut = P.pauseSet(p, 0, t + 3 * HOUR); await put(db, cut, cut.x); assert.equal(mar(db, r.id).end, m0.end + 3 * HOUR); assert.equal(dues(db, 'arrive')[0].at, m0.end + 3 * HOUR);
  const a = await run(db, m0.end + 3 * HOUR); assert.ok(a.ev.some(x => x.k === 'arrive' && x.ok && !x.pz)); assert.notEqual(mar(db, r.id).st, 'go');
});
test('the looks at an attack on its way move with it, and a warning already given says the new time', async () => {
  const db = await world(), r = await depart(db, OUT, OUTG), looks = dues(db, 'warn'); assert.ok(looks.length);
  const first = Math.min(...looks.map(x => x.at)), t = first + MIN; await run(db, first);
  const warned = [...db.store].filter(([p]) => p.startsWith('caForces/nB/wrn/')), end0 = mar(db, r.id).end, was = dues(db, 'warn'), p = P.pauseNew('pz01', 6, t, 'admin');
  await put(db, p, t);
  const now = dues(db, 'warn'); assert.equal(now.length, was.length); for (const w of was) assert.ok(Math.abs(now.find(x => x.id === w.id).at - w.at - 6 * HOUR) <= 1, 'the next look');
  for (const [path, w] of warned) assert.deepEqual([w.end, get(db, path).end], [end0, end0 + 6 * HOUR]);
});
test('called back in a pause it turns round when that is over, from where it stood; from the field as well', async () => {
  const db = await world(), r = await depart(db, WAY, WAYG), m0 = mar(db, r.id), t = m0.at[0] + Math.round((m0.end - m0.at[0]) / 4), p = P.pauseNew('pz01', 12, t, 'admin'), gone = t - m0.at[0];
  await put(db, p, t); const b = await back(db, r.id, t + 2 * HOUR, p), m = mar(db, r.id);
  assert.deepEqual([m.st, m.bk, m.hm, b.hm], ['back', p.x, p.x + gone, p.x + gone]); assert.equal(dues(db, 'arrive')[0].at, m.hm);
  await run(db, p.x - 1); assert.equal(mar(db, r.id).st, 'back');
  const cut = P.pauseSet(p, 0, t + 4 * HOUR); await put(db, cut, cut.x); assert.deepEqual([mar(db, r.id).bk, mar(db, r.id).hm], [cut.x, cut.x + gone], 'ended sooner, home sooner');
  await run(db, cut.x + gone); assert.equal(mar(db, r.id).st, 'home');
  /* before the resolver has moved it */
  const D = await world(), q = await depart(D, WAY, WAYG), x0 = mar(D, q.id); await put(D, p, t, false); await back(D, q.id, t + MIN, p); assert.equal(mar(D, q.id).hm, p.x + t - x0.at[0], 'the minute it stood still is no part of its way'); await run(D, t + 2 * MIN); assert.equal(mar(D, q.id).hm, p.x + t - x0.at[0]);
  /* one that stands in the field */
  const F = await world(), f = await depart(F, WAY, WAYG), way = mar(F, f.id).end - mar(F, f.id).at[0]; await run(F, f.end); assert.equal(mar(F, f.id).st, 'in'); const pf = P.pauseNew('pz02', 5, f.end + HOUR, 'admin'); await put(F, pf, pf.a);
  await back(F, f.id, pf.a + HOUR, pf); assert.deepEqual([mar(F, f.id).bk, mar(F, f.id).hm], [pf.x, pf.x + way]);
  await put(F, pf, pf.a + 2 * HOUR); assert.equal(mar(F, f.id).hm, pf.x + way, 'not moved again');
});
test('what falls due in a pause before it is moved is moved, and not run', async () => {
  const db = await world(), r = await depart(db, OUT, OUTG), end = r.end, p = P.pauseNew('pz01', 4, end - MIN, 'admin');
  /* the resolver knows the pause, but its event is gone: the arrival comes first */
  await put(db, p, p.a, false); for (const e of dues(db, 'pause')) db.store.delete('caDue/' + e.id);
  const v = await run(db, end); assert.ok(v.ev.some(e => e.k === 'arrive' && e.pz === true) && v.ev.every(e => (e.pz === true) === (e.at >= p.a)), JSON.stringify(v.ev)); assert.deepEqual([mar(db, r.id).st, mar(db, r.id).end], ['go', end + 4 * HOUR]);
  /* a run that comes late, after the pause: fought at its new time all the same */
  const late = await world(), q = await depart(late, OUT, OUTG); await put(late, p, p.a, false); const w = await run(late, end + 5 * HOUR); assert.ok(w.ev.some(e => e.k === 'arrive' && !e.pz)); assert.notEqual(mar(late, q.id).st, 'go');
  /* due before the pause began: it is fought */
  const due = await world(), d = await depart(due, OUT, OUTG), after = P.pauseNew('pz03', 4, d.end + 1, 'admin'); await put(due, after, after.a); assert.notEqual(mar(due, d.id).st, 'go');
});
test('a base siege ends as much later, and a ceasefire inside the pause is counted once', async () => {
  const db = await world(), r = await depart(db, OUT, OUTG); await run(db, r.end); const g = hold(db).sg; assert.ok(g, 'besieged');
  const p = P.pauseNew('pz01', 10, r.end + HOUR, 'admin'); await put(db, p, p.a); const s = hold(db).sg;
  assert.equal(s.end, g.end + 10 * HOUR); assert.equal(get(db, 'caForces/nB/bas/b1').sg.end, s.end); assert.equal(mar(db, r.id).sg.end, s.end); assert.equal(dues(db, 'siege')[0].at, s.end);
  assert.equal((await run(db, g.end)).ev.filter(e => e.k === 'siege').length, 0); await run(db, s.end); assert.ok(!hold(db).sg || hold(db).sg.end > s.end, 'then the storm comes');
  /* a ceasefire that runs on into a pause: it holds as many hours of its own, and the war leaves out the two together */
  const C = await world(), t = NOW + HOUR; await act(C, 'nA', 'offer', t, { n: 1 }); await act(C, 'nB', 'take', t + MIN, { t }); await run(C, t + MIN);
  const w0 = war(C), pc = P.pauseNew('pz02', 3, w0.cf.at + HOUR, 'admin'); await put(C, pc, pc.a); const w = war(C);
  assert.equal(w.cf.x, w0.cf.x + 3 * HOUR); assert.equal(w.x, w0.x + 3 * HOUR, 'by the pause, and not by both'); assert.equal(dues(C, 'war')[0].at, w.x);
});
test('today’s sieges of a capital and a city stand as much longer', async () => {
  const t = NOW - HOUR, db = await world({ more: { 'sieges/s1': { reg: REG, st: 'on', t, a: 'nA', d: 'nB' }, 'csieges/c1': { reg: REG, st: 'on', t, a: 'nA', d: 'nB' }, 'csieges/c2': { reg: REG, st: 'done', t, a: 'nA', d: 'nB' }, 'sieges/s2': { reg: 'meridian', st: 'on', t } } });
  const p = P.pauseNew('pz01', 7, NOW, 'admin'); await put(db, p, NOW);
  for (const k of ['sieges/s1', 'csieges/c1']) assert.equal(get(db, k).pz, 7 * HOUR, k); for (const k of ['csieges/c2', 'sieges/s2']) assert.equal(get(db, k).pz, undefined, k);
  const cut = P.pauseSet(p, 0, NOW + 2 * HOUR); await put(db, cut, cut.x); assert.equal(get(db, 'sieges/s1').pz, 2 * HOUR);
  assert.equal(typeof siegeReady, 'function'); assert.equal(typeof csgReady, 'function');
});
test('a war’s clocks wait, its offer of a ceasefire, its truce, and the clocks of a casus belli', async () => {
  const db = await world(), w0 = war(db); await act(db, 'nA', 'offer', NOW, { n: 2 }); const co = war(db).co, p = P.pauseNew('pz01', 9, NOW + MIN, 'admin'); await put(db, p, p.a); const w = war(db);
  assert.deepEqual([w.x, w.xl, w.co.x], [w0.x + 9 * HOUR, w0.xl + 9 * HOUR, co.x + 9 * HOUR]); assert.deepEqual(w.pa, [{ i: 'pz01', a: p.a, x: p.x }]);
  const longer = P.pauseSet(p, 12, p.a + 2 * HOUR); await put(db, longer, p.a + 2 * HOUR); assert.equal(war(db).x, w0.x + 14 * HOUR); assert.equal(war(db).pa.length, 1);
  /* at peace: the truce */
  const T = await world(), now = NOW + HOUR; T.store.set(PAIR, { ...war(T), st: 'peace', pc: { t: NOW, by: 'nA' }, tu: NOW + SP.r, dt: NOW + SP.r }); await put(T, P.pauseNew('pz02', 5, now, 'admin'), now); assert.equal(war(T).tu, NOW + SP.r + 5 * HOUR); assert.equal(dues(T, 'war')[0].at, war(T).tu);
  /* a casus belli */
  const c = { id: 'cbBBBBBBBBBB', reg: REG, p: 'nA~nC', u: 'nA', d: 'nC', st: 'on', live: true, at: NOW, w: NOW + 6 * HOUR, x: NOW + 30 * HOUR, a: NOW + 48 * HOUR, due: 'dueC' };
  const X = await world({ more: { ['caCasus/' + c.id]: c, 'caDue/dueC': { reg: REG, k: 'casus', at: c.w, dep: NOW, t: NOW, x: c.id } } }); await put(X, P.pauseNew('pz03', 4, NOW + HOUR, 'admin'), NOW + HOUR);
  const n = get(X, 'caCasus/' + c.id); assert.deepEqual([n.w, n.x, n.a].map((v, i) => v - [c.w, c.x, c.a][i]), [4 * HOUR, 4 * HOUR, 4 * HOUR]); assert.equal(get(X, 'caDue/dueC').at, c.w + 4 * HOUR);
});
test('more marches than one page holds are all moved, each once', async () => {
  const more = {}, n = 2 * PD.PAUSE_PAGE + 7;
  for (let i = 0; i < n; i++) { const id = 'm' + String(i).padStart(3, '0'); more[`caForces/nA/mar/${id}`] = { reg: REG, st: 'go', k: 'mv', h: [L[0], L[1]], g: 'oo', to: L[1], at: [NOW - HOUR, NOW + HOUR], dep: NOW - HOUR, end: NOW + HOUR, div: 'x', b: 'b1', due: 'due' + id }; more['caDue/due' + id] = { reg: REG, k: 'arrive', at: NOW + HOUR, dep: NOW - HOUR, t: NOW - HOUR, u: 'nA', x: id }; }
  const db = await world({ more }), p = P.pauseNew('pz01', 2, NOW, 'admin'), v = await put(db, p, NOW);
  assert.ok(v.ev.filter(e => e.k === 'pause').length >= 3); assert.equal(dues(db, 'pause').length, 0);
  for (let i = 0; i < n; i++) assert.equal(mar(db, 'm' + String(i).padStart(3, '0')).end, NOW + 3 * HOUR); assert.ok(dues(db, 'arrive').every(e => e.at === NOW + 3 * HOUR));
});
test('a save that begins a war in a pause is refused and names the nation; one with a computer nation from before goes through', async () => {
  const p = P.pauseNew('pz01', 6, NOW, 'admin'), db = fakeDb({ 'regionStatus/_ca': { pz: { [REG]: p, meridian: p } } }), isNpc = id => id.startsWith('npc-');
  const ask = (reg, wars, was, ids, now = NOW + HOUR) => { caForget(); return PA.pauseSave(db, { reg, before: { wars: was }, n: { wars }, ids, npc: isNpc, now }); }, w = t => ({ t, g: 'c' });
  await refused(ask(REG, { nB: w(NOW + 1) }, {}, ['nB']), 'ca_cas_pause', d => assert.deepEqual([d.d, d.until], ['nB', p.x]));
  await refused(ask(REG, { nB: w(NOW - 1) }, {}, ['nB']), 'ca_cas_pause', d => assert.equal(d.d, 'nB'));
  await refused(ask(REG, { 'npc-x': w(NOW + 1) }, {}, ['npc-x']), 'ca_cas_pause'); await ask(REG, { 'npc-x': w(NOW - 1) }, {}, ['npc-x']);
  await ask(REG, { nB: { ...w(NOW - DAY), nd: 1 } }, { nB: w(NOW - DAY) }, ['nB']); await ask(REG, { nB: w(NOW + 1) }, {}, ['nB'], p.x); await ask(REG, {}, {}, []);
  await ask('meridian', { nB: w(NOW + 1) }, {}, ['nB']); caForget(); assert.equal(await caPause(db, 'meridian', NOW + 1), null, 'dark in a real region, whatever is written'); caForget();
});
test('the go-live: the wars of two players that are on, who declared first, and no other', () => {
  const rec = (wars, peace = {}) => ({ name: 'x', founded: T0, wars, peace }), list = [
    { uid: 'n1', name: 'One', rec: rec({ n2: { t: NOW - 5 * DAY, g: 'c' }, 'npc-x': { t: NOW - DAY, g: 'c' }, gone: { t: NOW - DAY, g: 'c' } }) },
    { uid: 'n2', name: 'Two', rec: rec({ n1: { t: NOW - DAY, g: 'c' }, n3: { t: NOW - 9 * DAY, g: 'c' } }, { n3: NOW - 2 * DAY }) },
    { uid: 'n3', name: 'Three', rec: rec({}, { n2: NOW - 2 * DAY }) }];
  assert.deepEqual(PL.warsOn(list, NOW), [{ a: 'n1', an: 'One', d: 'n2', dn: 'Two' }]);
});
test('the go-live’s step: every real region paused for twelve hours, its wars declared, with no wait and no mark; safe to run again', async () => {
  const real = 'meridian', now = Date.now(), war0 = { t: now - 3 * DAY, g: 'c' }, n = (nm, wars) => ({ ...nation(nm, wars), reg: real }), db = fakeDb({ 'nations/n1': n('One', { n2: war0 }), 'nations/n2': n('Two', {}) });
  const step = PL.PAUSE_STEP; assert.equal(step.id, 'pause');
  /* a dry run writes nothing, the numbers' own version included (test/ca-golive-admin.test.mjs looks at the whole store) */
  assert.match(String(step.dry), /caCfgPeek\(/); assert.doesNotMatch(String(step.dry), /caCfgLoad\(/);
  for (let i = 0; i < 2; i++) {
    const r = await PL.pauseLiveRun(db, VALS); assert.match(r.lines[0], /^1 war between players counts as declared/);
    const p = r.ca.pz[real]; assert.ok(Object.keys(r.ca.pz).length > 1 && !('forbidden' in r.ca.pz)); assert.deepEqual([p.w, p.x - p.a], ['live', 12 * HOUR]); assert.deepEqual(get(db, 'caRes/' + real).pz, p);
    const w = get(db, 'caWars/n1~n2'), S = W.warSpans(VALS, ms => ms); assert.deepEqual([w.a, w.d, w.st, w.reg, w.lg, w.nd], ['n1', 'n2', 'war', real, true, undefined]); assert.deepEqual([w.x, w.pu.i], [w.at + S.i + 12 * HOUR, p.i]);
    assert.equal(dues(db, 'war').length, 1, 'one look at it, however often it runs'); assert.equal([...db.store.keys()].filter(k => k.startsWith('caForces/')).length, 0, 'its attacker is not held back');
  }
  assert.equal(get(db, 'regionStatus/_ca'), undefined, 'the go-live writes the switches itself');
});

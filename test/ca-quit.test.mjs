// The army of a nation nobody plays, and leaving the region (#851; docs/ca-quit.md; functions/ca-quit-core.js, functions/ca-quit.js,
// functions/ca-quit-leave.js). These tests check, on a fake Firestore:
//   - the rules at each stage of the fade ladder, whose clock is functions/fade-rules.js's: a holiday, an admin's hold, a computer nation;
//   - Quiet: morale falls to nothing, step by step, nobody deserts, and units ordered wait at the factory until somebody is back;
//   - Neglected: quit.loss of each base's units deserts it a day, out of the ledger, into no cap; its divisions still defend;
//   - Unrest: only the Home Guard defends, in the field and in a base's last stand;
//   - Dormant, or woken since: its army leaves with it, all of it, and what was paid for what did not come is given back; its wars are
//     over, and its enemies' divisions go home and their sieges are lifted;
//   - a nation that is dissolved: the same for its enemies;
//   - moving to another region: refused at war, under a casus belli, with divisions away; not for a nation woken from its sleep;
//   - the gate: nothing in a real region while ca1 is off, and nothing fades in the Reach but by its scenario.
// On the emulators: test/ca-quit-store.test.mjs; on the page: test/ca-quit-page.test.mjs, in a browser test/ca-quit-e2e.mjs.
//   node --test test/ca-quit.test.mjs   (in npm run test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as Q from '../functions/ca-quit-core.js';
import * as QL from '../functions/ca-quit.js';
import * as LV from '../functions/ca-quit-leave.js';
import * as C from '../functions/ca-upkeep-core.js';
import * as O from '../functions/ca-order.js';
import * as OC from '../functions/ca-order-core.js';
import * as WD from '../functions/ca-war-due.js';
import * as B from '../functions/ca-war.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as LG from '../functions/ca-ledger.js';
import { FADE, fadeClock, fadeStage } from '../functions/fade-rules.js';
import { regionMs } from '../functions/forbidden.js';
import { caLvOf, caPartsOf } from '../functions/ca-gate.js';
import { valueError } from '../functions/ca-config-core.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', REAL = 'meridian', HOUR = 36e5, DAY = 24 * HOUR;
/* long after the fade clock began for everyone, so that a nation's own days count */
const NOW = FADE.epoch + 200 * DAY, BORN = FADE.epoch - 100 * DAY, AGO = { active: 1, quiet: 15, neglect: 26, unrest: 36, dormant: 51 };
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def ?? null])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'cease.max': 5, 'cease.offer': 20 };
const conf = (more = {}) => ({ v: 9, vals: { ...VALS, ...more } }), LVS = caLvOf(null), { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const RIF = 'boltRifle', TANK = 'landship', PAIR = 'nA~nB', DAYR = regionMs(REG, DAY);

/* ── the rules ── */
test('what holds at each stage of the fade ladder', () => {
  assert.deepEqual(Q.QUIT_STAGES.map(s => Object.entries(Q.quitAt(s)).filter(([, v]) => v).map(([k]) => k)), [[], ['wait', 'floor'], ['wait', 'floor', 'leave'], ['wait', 'floor', 'leave', 'guard'], ['wait', 'floor', 'guard', 'gone']]);
  for (const x of [undefined, '', 'constructor', 'gone']) assert.ok(Object.values(Q.quitAt(x)).every(v => v === false), String(x));
  /* the ladder's own answers, one by one, at its own days */
  const at = d => fadeStage(fadeClock({ founded: BORN }, NOW - d * DAY, 0, NOW), NOW); assert.deepEqual(Object.keys(AGO).map(k => at(AGO[k])), Q.QUIT_STAGES); assert.deepEqual([13, 14, 24, 25, 34, 35, 49, 50].map(at), ['active', 'quiet', 'quiet', 'neglect', 'neglect', 'unrest', 'unrest', 'dormant']);
  assert.deepEqual(Q.QUIT_STAGES.map(s => Q.quitShare(VALS, s)), [0, 0, 0.05, 0.05, 0]); assert.equal(Q.quitShare({}, 'neglect'), 0); assert.equal(Q.quitShare({ 'quit.loss': 7 }, 'unrest'), 1);
});
test('a nation woken from its long sleep: whatever is older than the day it woke was left behind', () => {
  const rec = { dorm: [{ a: 5, b: 10 }, { a: 50, b: 90 }] }; assert.deepEqual([80, 89, 90, 91].map(t => Q.quitSlept(rec, t)), [true, true, false, false]); assert.equal(Q.quitSlept(rec, undefined), true);
  for (const x of [null, {}, { dorm: [] }, { dorm: 'x' }, { dorm: [{ a: 1 }] }]) assert.equal(Q.quitSlept(x, 0), false);
});
test('the note its army keeps: since when, how many deserted in all, and when somebody was back', () => {
  const d = 100; let n = Q.quitNote(undefined, { stage: 'quiet', now: 1000, day: d }); assert.deepEqual(n, { s: 'quiet', t: 1000, c: 0 }); n = Q.quitNote(n, { stage: 'neglect', gone: 4, now: 1100, day: d }); n = Q.quitNote(n, { stage: 'neglect', gone: 3, now: 1200, day: d }); assert.deepEqual(n, { s: 'neglect', t: 1000, c: 7 });
  n = Q.quitNote(n, { stage: 'active', now: 1300, day: d }); assert.deepEqual(n, { s: 'neglect', t: 1000, c: 7, b: 1300 }); assert.deepEqual(Q.quitNote(n, { stage: 'active', now: 1599, day: d }), n); assert.equal(Q.quitNote(n, { stage: 'active', now: 1600, day: d }), null, 'not for ever');
  assert.deepEqual(Q.quitNote(n, { stage: 'quiet', now: 1400, day: d }), { s: 'quiet', t: 1400, c: 0 }, 'gone again: from then on'); assert.equal(Q.quitNote(undefined, { stage: 'active', now: 1, day: d }), null);
});
test('who may leave the region, and the words for who may not', () => {
  assert.equal(Q.quitMove({}), null); assert.equal(Q.quitMove(), null); assert.equal(Q.quitMove({ away: 0 }), null);
  assert.deepEqual([{ war: 'Brask', casus: 'Corvin', away: 2 }, { casus: 'Corvin', away: 2 }, { away: 2 }].map(x => Q.quitMove(x).code), ['ca_move_war', 'ca_move_casus', 'ca_move_away']);
  assert.match(Q.quitMove({ war: 'A$&B' }).say, /End the war with A\$&B first/); assert.match(Q.quitMove({ casus: 'Corvin' }).say, /between you and Corvin/); assert.match(Q.quitMove({ away: 1 }).say, /Call them home first/);
});

/* ── reading it for a nation ── */
const snapOf = d => ({ exists: !!d, get: k => d[k], data: () => d });
const nation = (days, rec = {}, reg = REAL) => snapOf({ reg, j: JSON.stringify({ founded: BORN, ...rec }), ts: { toMillis: () => NOW - days * DAY } });
test('the stage of a nation: its last save, not counting a holiday, and an admin’s hold; the Reach’s scenario there alone', () => {
  const of = (snap, more = {}) => QL.quitOf({ reg: REAL, snap, hold: snapOf(null), army: null, now: NOW, ...more });
  assert.deepEqual(Object.values(AGO).map(d => of(nation(d))), Q.QUIT_STAGES); assert.equal(of(nation(51), { reg: REG }), 'active', 'it is in another region'); assert.equal(of(snapOf(null)), 'active');
  assert.equal(of(nation(30, { away: { a: NOW - 28 * DAY, b: NOW - 8 * DAY } })), 'active', 'twenty of its days were a holiday'); assert.equal(of(nation(60), { hold: { exists: true, get: k => (k === 'u' ? NOW + DAY : undefined), data: () => ({ u: NOW + DAY }) } }), 'active', 'held');
  assert.equal(of(nation(31, { founded: NOW - 32 * DAY })), 'dormant', 'one played on fewer than three days sleeps sooner');
  const qt = { qt: { s: 'unrest', x: NOW + 1 } }; assert.equal(of(nation(1), { army: qt }), 'active', 'never in a real region'); assert.equal(of(nation(1, {}, REG), { reg: REG, army: qt }), 'unrest'); assert.equal(of(nation(1, {}, REG), { reg: REG, army: { qt: { s: 'unrest', x: NOW } } }), 'active', 'over'); assert.equal(of(nation(1, {}, REG), { reg: REG, army: { qt: { s: 'x', x: NOW + 1 } } }), 'active');
});

/* ── the worlds ── */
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
const HEX = L[6], OUT = L.slice(0, 7), OUTG = 'ooooooe';
const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 }), division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => LG.ledgerNext(LG.ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: 1, o: 'test' }).head;
const base = (c, nm, more = {}) => ({ reg: REG, c, k: 'fort', w: nm, nm: 'Fort ' + nm, lv: 5, at: 1, n: 1, pay: 'cbAAAAAAAAAA', bb: { barracks: { lv: 1 } }, ...more });
/* nations' documents carry their last save as a time: a stand-in for Firestore's */
function store(docs) {
  const db = fakeDb(docs), run0 = db.runTransaction.bind(db), wrap = s => (s && s.ref && s.ref.path.startsWith('nations/') && s.exists ? { ...s, get: k => (k === 'ts' && typeof s.get('ts') === 'number' ? { toMillis: () => s.get('ts') } : s.get(k)) } : s);
  db.runTransaction = f => run0(tx => f({ ...tx, get: async x => wrap(await tx.get(x)), getAll: async (...a) => (await tx.getAll(...a)).map(wrap) }));
  return db;
}
const names = { nA: 'Ardent', nB: 'Brask', nC: 'Corvin' };
/* A and B, a border apart and, unless told not to, at war; days: how long ago B was last played; every other nation yesterday */
async function world({ aDivs, aUnits = { [TANK]: 90 }, bDivs = { e1: division(1, [slot(TANK, 200)]) }, bUnits = { [RIF]: 100, [TANK]: 200 }, bRes = { b1: [slot(RIF, 100)] }, bArmy = {}, bRec = {}, bBase = {}, days = 1, war = true, more = {}, reg = REG } = {}) {
  const side = (u, divs, rs, b, us, last, rec, army) => ({ ['nations/' + u]: { reg, j: JSON.stringify({ pop: 20, name: names[u], founded: BORN, budget: { defence: 8, edu: 92 }, wars: war ? { [u === 'nA' ? 'nB' : 'nA']: { t: NOW - HOUR, g: 'c' } } : {}, ...rec }), army: 1, ts: last }, ['caLedger/' + u]: ledger(us),
    ['caForces/' + u]: { div: divs, rs, rv: 1, bm: { b1: 60 }, reg, v: 1, t: 0, ...army }, [`caForces/${u}/bas/b1`]: { ...b, reg }, ['caPublic/' + u]: { v: 1, t: 1, reg, bases: [{ id: 'b1', hex: b.c, lv: 5, nm: b.nm }] } });
  const db = store({ ...side('nA', aDivs || { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 30)]) }, {}, base(L[0], 'Vigil'), aUnits, NOW - DAY, {}, {}),
    ...side('nB', bDivs, bRes, base(HEX, 'Ardent', bBase), bUnits, NOW - days * DAY, bRec, bArmy), ...more });
  if (war) await db.runTransaction(async tx => B.warBegin(tx, db, { c: { id: 'cbAAAAAAAAAA', reg, p: PAIR, u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', m: [{ k: 'hex', c: [L[8]] }], r: 'border', a: NOW + 30 * DAY, at: NOW - 2 * HOUR }, t: NOW - HOUR, reg, vals: VALS, now: NOW - HOUR, add: e => R.dueAdd(tx, db, { reg, parts: reg === REG ? OFF : ON, now: NOW - HOUR, ...e }), drop: () => {} }));
  return db;
}
/* B's day of morale, due now */
const dueDay = (db, now = NOW, u = 'nB', reg = REG) => { db.store.set('caDue/m' + u, { reg, k: 'morale', at: now, dep: 1, t: 1, u }); const A = db.store.get('caForces/' + u); db.store.set('caForces/' + u, { ...A, mo: { t: NOW - 60 * DAY, ...(A.mo || {}), nx: now, due: 'm' + u } }); };
const get = (db, p) => db.store.get(p), army = (db, u = 'nB') => get(db, 'caForces/' + u), war = db => get(db, 'caWars/' + PAIR), hold = (db, c = HEX) => get(db, `caHex/${REG}_${c}`), mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`);
const dues = (db, k) => [...db.store].filter(([p, d]) => p.startsWith('caDue/') && (!k || d.k === k)).map(([p, d]) => ({ id: p.slice(6), ...d }));
const entries = (db, u = 'nB') => [...db.store].filter(([p]) => p.startsWith(`caLedger/${u}/p/`)).flatMap(([, d]) => J(d.e)), count = (db, m, u = 'nB') => LG.ledgerCount(LG.ledgerHead(get(db, 'caLedger/' + u)), m, 1);
const run = async (db, now = NOW, { reg = REG, parts = OFF, cfg = conf(), dice = () => 0 } = {}) => { const r = await R.resolveRun(db, reg, { now, by: 'test', parts, conf: cfg, lv: LVS, dice, key: KEY }); for (const e of r.ev) if (e.why && e.why.length > 24) throw new Error(e.k + ': ' + e.why); return r; };
const played = (db, t, u = 'nB', more = {}) => { const n = get(db, 'nations/' + u); db.store.set('nations/' + u, { ...n, ts: t, j: JSON.stringify({ ...JSON.parse(n.j), ...more }) }); };
const depart = (db, h, g, { u = 'nA', d = 'd1', foe = 'nB', now = NOW, cfg = conf() } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg: REG, parts: OFF, cfg, now, q: MS.marchInput({ rv: army(db, u).rv, d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const day = (r, k = 'morale') => { const e = r.ev.find(x => x.k === k); assert.ok(e, k + ' ran'); assert.equal(e.ok, true, e.why); return e.r; };

/* ── Quiet, Neglected, Unrest: a day of its bases ── */
test('a day at each stage: morale falls to nothing from Quiet on, and a share of the units leaves from Neglected on', async () => {
  const want = { active: { bm: 55, out: { n: 1 }, left: 300 }, quiet: { bm: 45, out: { n: 1, quit: 'quiet' }, left: 300 }, neglect: { bm: 45, out: { n: 1, quit: 'neglect', left: { b1: 15 } }, left: 285 }, unrest: { bm: 45, out: { n: 1, quit: 'unrest', left: { b1: 15 } }, left: 285 } };
  for (const [s, w] of Object.entries(want)) {
    const db = await world({ war: false, days: AGO[s], more: { 'nationp/nB': { j: JSON.stringify({ cup: { food: 99, q: 1 } }) } }, bArmy: { bm: { b1: 50 } } }); dueDay(db); const r = await run(db);
    assert.deepEqual(day(r), w.out, s); assert.equal(army(db).bm.b1, w.bm, s); assert.equal(count(db, RIF) + count(db, TANK), w.left, s);
    assert.deepEqual(army(db).mo.q, s === 'active' ? undefined : { s, t: NOW, c: 300 - w.left }, s); assert.equal(army(db).mo.b.b1.g, s === 'active' ? 63 : 0);
    if (w.left < 300) { assert.deepEqual(entries(db).map(e => [e.k, e.m, e.c]), [['desert', RIF, 15]], 'the reserve first'); assert.deepEqual(army(db).mo.d, { t: NOW, c: { b1: 15 } }); assert.deepEqual(r.pw, ['nB']); }
    assert.ok(![...db.store.keys()].some(k => k.includes('/cap/')), 'it counts towards no cap'); assert.ok(get(db, 'caForces/nB/bas/b1')); assert.equal(dues(db, 'morale').length, 1);
  }
});
test('all the way down and back up: to nothing, never below, and by the life at its bases once somebody plays', async () => {
  const db = await world({ war: false, days: 15, more: { 'nationp/nB': { j: JSON.stringify({ cup: { food: 99, q: 1 } }) } } }); dueDay(db); await run(db);
  let t = NOW; for (let i = 0; i < 13; i++) { t = army(db).mo.nx; await run(db, t); } assert.equal(army(db).bm.b1, 0); assert.equal(count(db, RIF) + count(db, TANK), 300, 'nobody deserts a Quiet nation, whatever the morale');
  played(db, t); t = army(db).mo.nx; await run(db, t); assert.equal(army(db).bm.b1, 5); assert.equal(army(db).mo.b.b1.g, 63); assert.equal(army(db).mo.q.b, t); for (let i = 0; i < 3; i++) await run(db, army(db).mo.nx); assert.equal(army(db).mo.q, undefined);
});
test('week after week without a player: a small army shrinks to a unit a base, a division away and a base under siege lose nobody', async () => {
  const db = await world({ war: false, days: 26, bDivs: { e1: division(1, [slot(TANK, 3)]), e2: division(2, [slot(TANK, 5)], { mr: 'mX' }) }, bUnits: { [TANK]: 8 }, bRes: {} }); dueDay(db); await run(db); for (let i = 0; i < 3; i++) await run(db, army(db).mo.nx);
  assert.deepEqual([army(db).div.e1.s[0].u, army(db).div.e2.s[0].u], [{ 1: 1 }, { 1: 5 }]);
  const sg = await world({ war: false, days: 26, bBase: { sg: { by: 'nZ', m: 'm', t: 1, end: 2, due: 'x' } } }); dueDay(sg); assert.deepEqual(day(await run(sg)), { n: 1, quit: 'neglect' }); assert.equal(count(sg, RIF), 100);
  const off = await world({ war: false, days: 26 }); dueDay(off); await run(off, NOW, { cfg: conf({ 'quit.loss': 0 }) }); assert.equal(count(off, RIF), 100, 'the number is the portal’s');
});

/* ── units on order ── */
const order = (more = {}) => ({ b: 'b1', f: 'motor', ws: 'tanks', tier: 1, m: TANK, c: 10, to: '', u: { iron: 2 }, p: { iron: 20 }, at: NOW - 3 * HOUR, q: 1, l: [NOW - 3 * HOUR], s: NOW - 3 * HOUR, bm: 2 * HOUR, bt: 5, n: 0, st: 'on', open: true, due: 'o1', reg: REG, v: 1, t: 1, ...more });
test('units on order wait at the factory while nobody plays, and come in soon after somebody does', async () => {
  const o0 = order(), done = OC.ordDue(o0, NOW); assert.ok(done > 0, 'a batch is built'); const db = await world({ war: false, days: 15, more: { 'caForces/nB/ord/coAAAAAAAAAA': o0, 'caDue/o1': { reg: REG, k: O.ORDER_UP_KIND, at: NOW, dep: 1, t: 1, u: 'nB', x: 'coAAAAAAAAAA' } } });
  const r = await run(db), o = get(db, 'caForces/nB/ord/coAAAAAAAAAA'); assert.deepEqual(day(r, O.ORDER_UP_KIND), { m: TANK, wait: done }); assert.equal(count(db, TANK), 200); assert.equal(o.n, 0); assert.equal(o.wt, NOW + regionMs(REG, O.QUIT_LOOK)); assert.deepEqual([o.due, o.s, o.l, o.st], [dues(db, O.ORDER_UP_KIND)[0].id, o0.s, o0.l, 'on'], 'its own times stand');
  /* and again; then the nation is played */
  await run(db, o.wt); const w2 = get(db, 'caForces/nB/ord/coAAAAAAAAAA'); assert.equal(w2.n, 0); assert.ok(w2.wt > o.wt); played(db, w2.wt - 1); const back = day(await run(db, w2.wt), O.ORDER_UP_KIND), due = OC.ordDue(o0, w2.wt); assert.equal(back.c, due); assert.equal(count(db, TANK), 200 + due); assert.equal('wt' in get(db, 'caForces/nB/ord/coAAAAAAAAAA'), false);
});
test('called off with its base, nothing more comes: all that did not is given back', () => {
  const o = order(), b = OC.ordDue(o, NOW), a = OC.ordOff(o, NOW), all = OC.ordOff(o, NOW, 0); assert.ok(b > 0 && b < 10); assert.deepEqual([a.cut, a.left], [b, 10 - b]); assert.deepEqual([all.cut, all.left, all.rf], [0, 10, { iron: 20 }]); assert.equal(OC.ordOff({ ...o, n: 10 }, NOW, 10), null);
});

/* ── who defends ── */
test('Neglected, its divisions still defend; from Unrest on only its Home Guard does', async () => {
  for (const [s, guard] of [['active', false], ['neglect', false], ['unrest', true]]) {
    /* a division dug in on open country: A comes for the hex beside B's base */
    const db = await world({ days: AGO[s], bBase: { c: L[8] }, bArmy: { mo: undefined } }); const path = L.slice(0, 7), r = await depart(db, path, OUTG);
    const e = day(await run(db, r.end), 'arrive'), bt = get(db, 'caBattles/' + (e.bt || '')) || [...db.store].filter(([p]) => p.startsWith('caBattles/')).map(([, d]) => d)[0];
    assert.ok(bt, s + ': a battle'); assert.equal(bt.nd > 0, !guard, `${s}: ${bt.nd} divisions defended`);
    if (guard) assert.equal(count(db, TANK) + count(db, RIF), 300, 'and they lose nobody');
  }
});
test('a base in Unrest: the last stand is the Home Guard’s, and it falls sooner', async () => {
  const at = async s => { const db = await world({ days: AGO[s] }), r = await depart(db, OUT, OUTG); await run(db, r.end); const g = hold(db).sg; assert.ok(g, s + ': besieged'); played(db, g.end - AGO[s] * DAY); const e = day(await run(db, g.end, { dice: () => 0.5 }), 'siege'); return { e, db }; };
  const a = await at('active'), u = await at('unrest'); assert.ok(u.e.p > a.e.p, `${u.e.p} is more than ${a.e.p}`); assert.equal(u.e.over, 'fell');
});

/* ── Dormant ── */
/* everything an army can have: a march on its way, a division that holds a hex, one besieging, orders, a drill, a refit */
async function full(days, more = {}) {
  const db = await world({ days, aDivs: { d1: division(1, [slot(TANK, 200)]) }, aUnits: { [TANK]: 200 }, bDivs: { e1: division(1, [slot(TANK, 100)]), e2: division(2, [slot(TANK, 60)]), e3: division(3, [slot(TANK, 40)]) }, more: { 'caForces/nB/ord/coAAAAAAAAAA': order(), 'caForces/nB/ord/coBBBBBBBBBB': order({ b: 'b2', due: 'o2' }), 'caDue/o1': { reg: REG, k: O.ORDER_UP_KIND, at: NOW + 9 * DAY, dep: 1, t: 1, u: 'nB', x: 'coAAAAAAAAAA' }, 'nations/nC': { reg: REG, j: JSON.stringify({ name: 'Corvin', founded: BORN }), ts: NOW } }, ...more });
  return db;
}
test('Dormant: its army leaves with it, all of it, and what it paid for what did not come waits for it', async () => {
  const db = await full(51); dueDay(db); const o1 = order(), r = await run(db), out = day(r);
  assert.deepEqual(out, { left: { units: 300, bases: 1, od: 1 } }); assert.equal(get(db, 'caForces/nB/bas/b1'), undefined); assert.deepEqual([count(db, RIF), count(db, TANK)], [0, 0]);
  const A = army(db); assert.deepEqual([A.div, A.rs, A.bm, A.mo, A.lf, A.rv], [{}, {}, undefined, undefined, { t: NOW, u: 300, b: 1 }, 2]); assert.deepEqual(get(db, 'caPublic/nB').bases, []);
  const e = entries(db); assert.deepEqual(e.filter(x => x.k === 'desert').map(x => [x.m, x.c]), [[RIF, 100], [TANK, 200]]); assert.deepEqual(e.filter(x => x.k === 'base' || x.k === 'bld').map(x => [x.k, x.x, x.v]), [['bld', 'b1_barracks', 0], ['base', 'b1', 0]]); assert.ok(e.every(x => x.o === LV.LEAVE_O));
  const o = get(db, 'caForces/nB/ord/coAAAAAAAAAA'); assert.deepEqual([o.st, o.rf, o.due], ['off', o1.p, ''], 'all of it, the batch that waited too'); assert.equal(dues(db, O.ORDER_UP_KIND).length, 0); assert.equal(dues(db, 'morale').length, 0, 'no more days'); assert.deepEqual(r.pw.includes('nB'), true);
});
test('its marches are cancelled, the hexes it held are free, and the sieges it laid are over', async () => {
  const db = await full(1); const d2 = await depart(db, [...OUT].reverse(), 'ooooooe', { u: 'nB', d: 'e1', foe: 'nA' }), d3 = await depart(db, [HEX, L[5]], 'oo', { u: 'nB', d: 'e2' });
  await run(db, d3.end); const g = await depart(db, [HEX, L[5]], 'oo', { u: 'nB', d: 'e3', now: d3.end }); await run(db, d2.end); assert.ok(get(db, 'caForces/nA/bas/b1').sg, 'A’s base is besieged'); assert.ok(hold(db, L[0]).sg); assert.ok(mar(db, d3.id, 'nB') && mar(db, g.id, 'nB'));
  const had = count(db, TANK) + count(db, RIF); played(db, d2.end - 51 * DAY); dueDay(db, d2.end); const out = day(await run(db, d2.end)); assert.equal(out.left.bases, 1); assert.equal(out.left.units, had);
  assert.equal([...db.store.keys()].filter(k => k.startsWith('caForces/nB/mar/')).length, 0); assert.equal([...db.store].filter(([k, h]) => k.startsWith('caHex/') && h.u === 'nB').length, 0); const b = get(db, 'caForces/nA/bas/b1'); assert.deepEqual([b.sg, b.sl.how], [null, 'left']); assert.equal(dues(db, 'siege').length, 0); assert.equal(dues(db, 'arrive').length, 0);
});
test('its wars are over, without a truce: its enemy’s divisions turn round on the way, and leave its land and its bases', async () => {
  const db = await world({ days: 1 }), a = await depart(db, OUT, OUTG); await run(db, a.end); assert.ok(hold(db).sg, 'A besieges it'); const b = await depart(db, OUT, OUTG, { d: 'd2', now: a.end }), t = a.end + HOUR / 4;
  played(db, t - 51 * DAY); dueDay(db, t); assert.equal(day(await run(db, t)).left.bases, 1); assert.equal(war(db).st, 'war', 'judged in the next run'); const r = await run(db, t);
  assert.deepEqual([day(r, 'war').st, day(r, 'war').left], ['void', true]); assert.equal(war(db).st, 'void'); assert.equal(war(db).tu, undefined, 'no truce'); const h = r.ev.find(e => e.k === 'halt') ? day(r, 'halt') : day(await run(db, t), 'halt');
  assert.equal(h.w, 'gone'); assert.deepEqual([mar(db, a.id).st, mar(db, b.id).st, mar(db, b.id).cb], ['back', 'back', 'gone']); assert.equal(hold(db), undefined); assert.equal(dues(db, 'siege').length, 0);
  const home = Math.max(mar(db, a.id).hm, mar(db, b.id).hm); await run(db, home); assert.deepEqual(Object.values(army(db, 'nA').div).map(d => d.mr), [undefined, undefined], 'home'); assert.equal(count(db, TANK, 'nA') > 0, true);
});
test('woken since the last day: what is older than its waking has left, what it founded since stays, and so does no war from before', async () => {
  const db = await world({ days: 0, bRec: { dorm: [{ a: NOW - 60 * DAY, b: NOW - HOUR / 2 }] }, more: {} }); db.store.set('caForces/nB/bas/b2', { ...base(L[9], 'Onyx'), at: NOW - HOUR / 4 }); dueDay(db);
  const r = await run(db); assert.equal(day(r).left.bases, 1); assert.equal(get(db, 'caForces/nB/bas/b1'), undefined); assert.ok(get(db, 'caForces/nB/bas/b2')); assert.ok(army(db).mo && army(db).mo.nx > NOW, 'the new base has its days'); assert.deepEqual(get(db, 'caPublic/nB').bases.map(b => b.id), ['b2']);
  await run(db, NOW); assert.equal(war(db).st, 'void'); assert.equal(day(await run(db, army(db).mo.nx)).n, 1, 'the next day is an ordinary one');
});
test('a war already ended by a peace keeps its truce, and a war of two who both play goes on', async () => {
  const db = await world({ days: 51 }); db.store.set('caWars/' + PAIR, { ...war(db), st: 'peace', pc: { t: NOW - 1, w: 'idle' }, tu: NOW + DAY, x: NOW }); await run(db); assert.notEqual(war(db) && war(db).st, 'void');
  const on = await world({ days: 26 }); const W = war(on); on.store.set('caDue/' + W.due, { ...get(on, 'caDue/' + W.due), at: NOW }); await run(on); assert.equal(war(on).st, 'war', 'Neglected: the war is not over yet');
});

/* ── dissolved ── */
test('dissolved: its wars are gone, and the divisions of the nation it fought go home', async () => {
  const db = await world(), a = await depart(db, OUT, OUTG), t = NOW + 60000, due = war(db).due; assert.equal(await LV.quitForget(db, 'nB', t), 1); assert.equal(war(db), undefined); assert.equal(get(db, 'caDue/' + due), undefined); assert.equal(dues(db, 'halt').length, 1);
  for (const k of [...db.store.keys()]) if (k.startsWith('caForces/nB') || k === 'nations/nB' || k === 'caPublic/nB') db.store.delete(k);
  assert.deepEqual(day(await run(db, t), 'halt'), { w: 'gone', back: 1, home: 0, still: 0 }); assert.deepEqual([mar(db, a.id).st, mar(db, a.id).cb], ['back', 'gone']); assert.equal(await LV.quitForget(db, 'nB', t), 0, 'twice does nothing');
  const real = await world({ reg: REAL }); assert.equal(await LV.quitForget(real, 'nB', t), 0, 'a real region while ca1 is off'); assert.equal(war(real).st, 'war');
  assert.match(read('functions/index.js'), /await quitForget\(db, uid\)[^\n]*\n[^\n]*#927[^\n]*\n\s*await askForget\(db, uid\)[^\n]*\n\s*await ledgerForget\(db, uid\);\n\s*await forcesForget\(db, uid\);/);
});

/* ── moving to another region ── */
const held = (db, uid, more = {}) => db.runTransaction(tx => LV.moveHeld(tx, db, { uid, reg: REG, parts: OFF, before: JSON.parse((get(db, 'nations/' + uid) || { j: '{}' }).j), ...more }));
test('a nation at war does not leave the region; nor one with a casus belli open or a division away', async () => {
  const w = await world(); assert.deepEqual([(await held(w, 'nA')).code, (await held(w, 'nA')).d, (await held(w, 'nB')).say.includes('Ardent')], ['ca_move_war', 'nB', true]); assert.equal(await held(w, 'nC', { before: {} }), null);
  const db = await world({ war: false }); assert.equal(await held(db, 'nA'), null); const cas = (st, more = {}) => db.store.set('caCasus/cb1', { reg: REG, p: PAIR, u: 'nA', un: 'Ardent', d: 'nB', dn: 'Brask', st, open: true, at: NOW, ...more });
  cas('on'); assert.deepEqual([(await held(db, 'nA')).code, (await held(db, 'nB')).code, (await held(db, 'nB')).d], ['ca_move_casus', 'ca_move_casus', 'nA']); assert.match((await held(db, 'nA')).say, /Brask/); cas('gave', { g: {} }); assert.equal((await held(db, 'nB')).code, 'ca_move_casus', 'what it gave in to is not handed over yet'); cas('gave', { g: { ok: true } }); assert.equal(await held(db, 'nB'), null); cas('war'); assert.equal(await held(db, 'nB'), null); cas('on', { open: false }); assert.equal(await held(db, 'nB'), null); cas('on', { reg: REAL }); assert.equal(await held(db, 'nB'), null); db.store.delete('caCasus/cb1');
  await depart(db, [L[0], L[1]], 'oo'); assert.deepEqual([(await held(db, 'nA')).code, (await held(db, 'nA')).away], ['ca_move_away', 1]); assert.equal(await held(db, 'nB'), null);
  /* a computer nation's war is in the record alone */
  const npc = 'npc-forbidden-zed'; assert.deepEqual([(await held(db, 'nB', { before: { wars: { [npc]: { t: 5 } } } })).code, (await held(db, 'nB', { before: { wars: { [npc]: { t: 5 } } } })).d], ['ca_move_war', npc]); assert.equal(await held(db, 'nB', { before: { wars: { [npc]: { t: 5 } }, peace: { [npc]: 6 } } }), null);
});
test('a nation whose army left as it slept chooses its region freely; its own word for a sleep is not enough', async () => {
  const slept = { dorm: [{ a: NOW - 60 * DAY, b: NOW + 1 }] }, w = await world(); assert.equal((await held(w, 'nB', { before: slept })).code, 'ca_move_war', 'a record anybody can write'); w.store.set('caCasus/cb1', { reg: REG, u: 'nC', d: 'nB', un: 'Corvin', st: 'on', open: true, at: NOW });
  w.store.set('caForces/nB', { ...army(w), lf: { t: NOW + 1, u: 3, b: 1 } }); assert.equal(await held(w, 'nB'), null); w.store.set('caForces/nB', { ...army(w), lf: { t: NOW - 1, u: 3, b: 1 } }); assert.equal((await held(w, 'nB')).code, 'ca_move_casus', 'one sent since then');
  /* and the war is over for the server by the same mark alone */
  const f = await world({ bRec: slept }), due = db => db.store.set('caDue/' + war(db).due, { ...get(db, 'caDue/' + war(db).due), at: NOW }); due(f); await run(f); assert.equal(war(f).st, 'war');
});
test('real regions: nothing is asked or read while ca1 is off; the same rule once it is on', async () => {
  const none = new Proxy({}, { get() { throw new Error('nothing is read'); } }); assert.equal(await LV.moveHeld(none, none, { uid: 'nA', reg: REAL, before: {}, parts: OFF }), null); assert.equal(await LV.moveHeld(none, none, { uid: 'nA', reg: '', before: {}, parts: ON }), null);
  const db = await world({ reg: REAL }); assert.equal(await held(db, 'nA', { reg: REAL }), null); assert.equal((await held(db, 'nA', { reg: REAL, parts: ON })).code, 'ca_move_war');
  const src = read('functions/civic.js'); assert.match(src, /if \(e\.saved\.exists && before && typeof before\.reg === 'string' && before\.reg !== p\.reg\) \{\n\s+const held = await moveHeld\(tx, db, \{ uid: who\.uid, reg: before\.reg, before \}\);/);
  /* a due day of a real region is refused with the rest while the switch is off (functions/ca-resolver.js), so nothing of it fades */
  const w = await world({ reg: REAL, war: false, days: 51 }); dueDay(w, NOW, 'nB', REAL); const was = J([...w.store]); await assert.rejects(run(w, NOW, { reg: REAL }), e => code(e) === 'ca_off'); assert.deepEqual(J([...w.store]), was);
  const live = await run(w, NOW, { reg: REAL, parts: ON }); assert.equal(day(live).left.bases, 1, 'once it is on, it does');
});

/* ── the Reach's scenario ── */
test('the scenario: a tester’s army fades as far as they choose, a day at each press, and is theirs again when they say so', async () => {
  const db = await world({ war: false }), go = (st, now, uid = 'nB') => db.runTransaction(tx => LV.quitTry(tx, db, { uid, reg: REG, parts: OFF, st, now, dueAdd: R.dueAdd, dueDrop: R.dueDrop }));
  assert.equal((await go('x', NOW)).why, 'fr_scen_stage'); assert.equal((await go('quiet', NOW, 'nZ')).why, 'fr_scen_base'); assert.equal((await go('neglect', NOW)).st, 'neglect'); assert.deepEqual(army(db).qt, { s: 'neglect', x: NOW + DAYR });
  assert.deepEqual(day(await run(db)), { n: 1, quit: 'neglect', left: { b1: 15 } }); assert.deepEqual(army(db).qt, { s: 'neglect', x: NOW + DAYR }, 'it stands'); assert.equal((await go('unrest', NOW + 60000)).st, 'unrest'); assert.equal(dues(db, 'morale').length, 1, 'the day it had is not run twice'); await run(db, NOW + 60000); assert.equal(army(db).mo.q.c, 15 + 14);
  await go('active', NOW + 120000); assert.equal('qt' in army(db), false); assert.deepEqual(day(await run(db, NOW + 120000)), { n: 1 }); assert.equal(army(db).mo.q.b, NOW + 120000);
  await go('dormant', NOW + 180000); assert.equal(day(await run(db, NOW + 180000)).left.bases, 1); assert.equal(army(db).lf.b, 1);
});

/* ── the config, the docs ── */
test('its number, and what the docs say', () => {
  const E = SCHEMA.entries[Q.QUIT_CFG.loss]; assert.deepEqual([E.part, E.type, E.issue, valueError(E, E.def)], ['ca1', 'num', 851, '']); assert.deepEqual(Object.keys(SCHEMA.entries).filter(k => k.startsWith('quit.')), Object.values(Q.QUIT_CFG));
  const doc = read('docs/ca-quit.md'); for (const s of ['quit.loss', 'mo.q', '`lf`', '`qt`', '`wt`', 'quitForget', 'moveHeld', 'quitTry', ...Object.keys(Q.QUIT_MOVE)]) assert.ok(doc.includes(s), 'docs/ca-quit.md names ' + s);
  for (const f of ['fading', 'ca-losses', 'ca-wars', 'ca-upkeep', 'ca-ceasefires', 'ca-orders', 'ca-forces', 'ca-battle', 'ca-sieges', 'forbidden-reach']) assert.ok(read(`docs/${f}.md`).includes('ca-quit.md'), `docs/${f}.md points at it`);
  for (const f of ['functions/ca-quit-core.js']) assert.doesNotMatch(read(f), /^import /m, 'the rules import nothing');
});

// The Defence Plan: standing orders and the alert (#860; docs/ca-plan.md; ideas 469, 272, 233 and 155 in the private design
// document). This checks that:
//   - every base starts on Hold: one founded, one raised from its ruin, one with no order at all; and its divisions defend as ever;
//   - on Fall back, the divisions that would defend the hex the troops are coming to leave for the nearest other base a march can
//     reach, as soon as the attack is seen and not before; the Home Guard defends, with the bases that hold; they come home when
//     they are told to; who stays (besieged, in refit, out of range, away, nowhere to go) stays;
//   - an order given while a warning stands works at once;
//   - the alert: only against an attack the nation is warned of, only near its hex, for its hours, once a hex, paid once; it adds
//     to whoever defends, the final storm of a siege too, under the ground bucket's cap; nobody else is told, and the odds shown
//     to an attacker allow for one;
//   - the recommended plan, and the page: the section, the card, the map (game/lazy/caplan.js);
//   - the lazy copy of the rules is current, and dark: a real region refuses all of it while ca1 is off.
// node --test test/ca-plan.test.mjs (in test:fx); in the browser: test/ca-plan-e2e.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { generateKeyPairSync } from 'node:crypto';
import { fakeDb } from './ca-fake-db.mjs';
import * as P from '../functions/ca-plan-core.js';
import * as PS from '../functions/ca-plan.js';
import * as FT from '../functions/ca-fight.js';
import * as O from '../functions/ca-odds.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as SC from '../functions/ca-siege-core.js';
import * as RC from '../functions/ca-report-core.js';
import { ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { CA_OPS, caPartOf, caPartsOf } from '../functions/ca-gate.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current as lazyNow, OUT as LAZY } from '../tools/ca-plan-lazy.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const refused = c => e => { assert.equal(code(e), c); return true; };
const J = x => JSON.parse(JSON.stringify(x));
const OFF = caPartsOf(null), REG = 'forbidden', T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000, MIN = 60000, HOUR = 3600000;
const PRICE = { timber: 60, iron: 40 };
/* a stand-in for the one number that has no default: no design value is written here */
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3, 'alert.bonus': 0.25 };
const CONF = { v: 9, vals: VALS };
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const RIFLE = 'boltRifle', TANK = 'landship';

/* ── the rules ── */
test('a base holds unless it says Fall back; a request names the bases it means, and nothing else', () => {
  for (const b of [{}, null, { so: 'h' }, { so: 'x' }, { so: 1 }]) assert.equal(P.planOf(b), 'h'); assert.equal(P.planOf({ so: 'f' }), 'f');
  assert.deepEqual(P.planInput({ o: { b1: 'h', b2: 'f' } }), { o: { b1: 'h', b2: 'f' } });
  for (const bad of [null, {}, { o: {} }, { o: [] }, { o: { b1: 'x' } }, { o: { b1: 'toString' } }, { o: { 'b 1': 'h' } }, { o: Object.fromEntries(Array.from({ length: 13 }, (_, i) => ['b' + i, 'h'])) }]) assert.equal(P.planInput(bad), null, JSON.stringify(bad));
  assert.deepEqual(P.alertInput({ m: 'm1' }), { m: 'm1', pay: '' }); assert.deepEqual(P.alertInput({ m: 'm1', pay: 'cbABCDEFGHIJ' }), { m: 'm1', pay: 'cbABCDEFGHIJ' });
  for (const bad of [null, {}, { m: 5 }, { m: 'm1', pay: 7 }, { m: 'a b' }]) assert.equal(P.alertInput(bad), null);
});

test('where divisions fall back to: the nearest other base, never a besieged one nor the one under attack, by a way a march can go', () => {
  /* a strip of land, a gulf too wide to cross, and an island: base x on the island is the nearest, y beyond it can be reached */
  const cols = 12, rows = 7, N = cols * rows, land = new Uint8Array(N).fill(1), shallow = new Uint8Array(N), b = { id: 'a', c: 36 };
  const x = { id: 'x', c: 38 }, y = { id: 'y', c: 41 }, z = { id: 'z', c: 44 }, bases = [b, z, y, x], cfg = K.marchCfg(() => undefined), p = K.marchPace([{ m: RIFLE, u: { 1: 5 } }], MS.MARCH_CAT, cfg);
  const way = (over = {}, g = {}) => { const w = P.planWay({ b, bases, cols, rows, ground: P.planGround({ land, shallow, ...g }), p, cfg, K, ...over }); return w && [w.b.id, w.h[0], w.h.at(-1)]; };
  assert.deepEqual(P.planShelters(bases, b, -1, cols, K).map(q => q.id), ['x', 'y', 'z']); assert.deepEqual(way(), ['x', 36, 38]);
  assert.deepEqual(way({ bases: [b, z, y, { ...x, sg: { by: 'n' } }] }), ['y', 36, 41], 'x is besieged'); assert.deepEqual(way({ to: 38 }), ['y', 36, 41], 'x is where the troops are going');
  /* the gulf: hex 38 cut off all round */
  const far = new Uint8Array(land); for (const n of K.marchNbrs(38, cols, rows)) far[n] = 0; assert.deepEqual(way({ ground: P.planGround({ land: far, shallow }) }), ['y', 36, 41]);
  assert.equal(way({ bases: [b] }), null, 'one base alone'); assert.equal(way({ ground: () => '' }), null);
  /* land the nation made, a tunnel, shallow sea, and the hex to keep off */
  const G = P.planGround({ land: [0, 0, 1, 0, 1], shallow: [1, 0, 0, 0, 0], made: new Set([1]), tunnels: new Set([3]), not: 4 }); assert.deepEqual([0, 1, 2, 3, 4].map(G), ['s', 'o', 'o', 't', '']);
});

test('the recommended plan: every base holds, but at war with a stronger nation a base falls back on a larger one', () => {
  const bases = [{ id: 'a', lv: 1 }, { id: 'b', lv: 3 }, { id: 'c', lv: 3 }], to = { a: bases[1], b: bases[0], c: bases[1] }, shelter = b => to[b.id];
  const plan = (mine, foes, s = shelter) => Object.values(P.planAdvice({ bases, shelter: s, mine, foes })).join('');
  assert.equal(plan(1, []), 'hhh', 'at peace'); assert.equal(plan(2, [0, 2]), 'hhh', 'none is stronger'); assert.equal(plan(1, [0, 2]), 'fhh'); assert.equal(plan(1, [2], () => null), 'hhh', 'nowhere to go');
  assert.deepEqual(P.planAdvice({ bases: null, shelter, mine: 0, foes: [1] }), {});
});

test('the alert’s numbers: hours, reach and price have defaults, what it adds has none; with none there is no alert', () => {
  const E = SCHEMA.entries; assert.deepEqual([E['alert.hours'].def, E['alert.reach'].def, E['alert.price.timber'].def, E['alert.price.iron'].def, E['alert.bonus'].def], [2, 3, 60, 40, undefined]);
  for (const k of ['hours', 'reach', 'bonus', 'price.timber', 'price.iron']) assert.deepEqual([E['alert.' + k].part, E['alert.' + k].issue, E['alert.' + k].secret], ['ca1', 860, undefined], k);
  const get = o => k => ({ ...VALS, ...o })[k];
  assert.deepEqual(P.alertCfg(get({})), { ms: 2 * HOUR, reach: 3, bonus: 0.25, price: PRICE }); assert.deepEqual(P.alertCfg(get({ 'alert.price.iron': 0 })).price, { timber: 60 });
  for (const o of [{ 'alert.bonus': undefined }, { 'alert.bonus': 0 }, { 'alert.hours': 0 }, { 'alert.reach': null }, { 'alert.price.iron': undefined }]) assert.equal(P.alertCfg(get(o)), null, JSON.stringify(o));
});

test('an alert covers its hexes for its hours; two never add up; the record keeps what stands, and every payment', () => {
  const al = (c, b, t = 0, end = 100, r = 1) => ({ c, r, b, t, end, cv: 1 }), A = { al: [al(5, 0.2), al(6, 0.3), al(5, 0.9, 200, 300), { c: 'x' }], alp: ['cbA'] };
  assert.equal(P.alertBonus(A, 5, 50, 10, K), 0.3); assert.equal(P.alertBonus(A, 4, 50, 10, K), 0.2); assert.equal(P.alertBonus(A, 9, 50, 10, K), 0); assert.equal(P.alertBonus(A, 5, 100, 10, K), 0, 'it is over at its end'); assert.equal(P.alertBonus(A, 5, 250, 10, K), 0.9);
  for (const n of [null, {}, { al: 5 }]) assert.equal(P.alertBonus(n, 5, 50, 10, K), 0);
  const B = P.alertAdd({ ...A, rv: 4, div: {} }, al(9, 0.2, 100, 200), 'cbB'); assert.deepEqual([B.al, B.alp, B.rv], [[al(9, 0.2, 100, 200)], ['cbA', 'cbB'], 4]);
  assert.equal(P.alertAdd({ alp: Array.from({ length: 60 }, (_, i) => 'p' + i) }, al(1, 0.2), 'new').alp.length, 60); assert.deepEqual(P.alertAdd(null, al(1, 0.2), '').alp, []);
  assert.deepEqual(SC.armyPays({ ru: { r1: { py: ['cbR'] } }, alp: ['cbA', 7] }), ['cbR', 'cbA'], 'each has paid'); assert.deepEqual(SC.armyPays(null), []);
});

test('the lazy copy of the rules is the server’s own module', () => { assert.equal(read(LAZY), lazyNow(), `${LAZY} is not current: run node tools/ca-plan-lazy.mjs`); });

/* ── on a line of land of the Reach's own map: A's base on L[0], its land up to L[5]; B's from L[6] on, its base b1 on L[10], and
   a second one, b2, a few hexes from it and further from A ── */
const M = MS.regionMap(REG), N = M.cols * M.rows;
const reach = (from, most) => { const prev = new Map([[from, -1]]), dist = new Map([[from, 0]]), q = [from]; while (q.length) { const c = q.shift(); if (dist.get(c) === most) continue; for (const nb of K.marchNbrs(c, M.cols, M.rows)) if (M.land[nb] && !prev.has(nb)) { prev.set(nb, c); dist.set(nb, dist.get(c) + 1); q.push(nb); } } return { prev, dist }; };
const [L, B2, B3] = (() => {
  for (let from = 0; from < N; from += 7) {
    if (!M.land[from]) continue;
    const { prev, dist } = reach(from, 10), end = [...dist].find(([c, d]) => d === 10 && K.marchDist(from, c, M.cols) === 10); if (!end) continue;
    const h = []; for (let x = end[0]; x >= 0; x = prev.get(x)) h.push(x); h.reverse();
    const off = [...reach(h[10], 9).dist].filter(([c]) => K.marchDist(c, h[0], M.cols) > 10), two = off.find(([c, d]) => d === 4 && K.marchDist(c, h[10], M.cols) === 4), three = off.find(([c, d]) => d === 7 && K.marchDist(c, h[10], M.cols) === 7 && two && K.marchDist(c, two[0], M.cols) > 2);
    if (two && three) return [h, two[0], three[0]];
  }
  throw new Error('no such land');
})();
const HEX = L[6], OUT = L.slice(0, 7), OUTG = 'o'.repeat(6) + 'e';
const slot = (m, c, more = {}) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0, ...more }), division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
const nationDoc = (rec, army = 1) => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army });
const base = (c, nm, more = {}) => ({ reg: REG, c, nm, lv: 1, at: 0, v: 1, t: 0, ...more });
/* B has two divisions at b1 (rifles, tanks), one at b2; so: b1's order */
function world({ so = 'f', bDivs, bBases, b = {}, units = { [RIFLE]: 400, [TANK]: 400 }, more = {} } = {}) {
  const divs = bDivs || { e1: division(1, [slot(RIFLE, 40)]), e2: division(2, [slot(TANK, 30)]), e3: division(3, [slot(RIFLE, 20)], { b: 'b2' }) };
  const bases = bBases || { b1: base(L[10], 'Camp Vigil', so ? { so } : {}), b2: base(B2, 'Fort Aquila', { lv: 3 }) };
  return fakeDb({ 'nations/nA': nationDoc({ name: 'Ardent', wars: at('nB') }), 'caLedger/nA': ledger({ [TANK]: 120 }), 'caForces/nA': { div: { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 60)]) }, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, 'caPublic/nA': { v: 1, t: 1, reg: REG, bases: [] }, 'caForces/nA/bas/b1': base(L[0], 'Fort Ardent'),
    'nations/nB': nationDoc({ name: 'Brask', wars: at('nA'), ...b }), 'caLedger/nB': ledger(units), 'caForces/nB': { div: divs, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, 'caPublic/nB': { v: 1, t: 1, reg: REG, bases: [] },
    ...Object.fromEntries(Object.entries(bases).map(([id, x]) => [`caForces/nB/bas/${id}`, x])), ...more });
}
const get = (db, p) => db.store.get(p), army = (db, u = 'nB') => get(db, 'caForces/' + u), mar = (db, id, u = 'nB') => get(db, `caForces/${u}/mar/${id}`);
const mars = (db, u = 'nB') => [...db.store].filter(([p]) => p.startsWith(`caForces/${u}/mar/`)).map(([p, d]) => ({ id: p.split('/').pop(), ...d })).sort((a, b) => (a.div < b.div ? -1 : 1));
const depart = (db, { d = 'd1', now = NOW, h = OUT, g = OUTG } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: 'nA', reg: REG, parts: OFF, cfg: CONF, now, q: MS.marchInput({ rv: army(db, 'nA').rv, d, h, g, e: { [h.at(-1)]: 'nB' } }) }));
const run = async (db, now, { conf = CONF, roll = 0.999 } = {}) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll, key: KEY }); for (const e of r.ev) if (e.why) throw new Error(e.k + ': ' + e.why); return r; };
const battles = db => [...db.store].filter(([p]) => p.startsWith('caBattles/')).map(([, d]) => d);
const plan = (db, o, now = NOW, { uid = 'nB', reg = REG } = {}) => db.runTransaction(tx => PS.planSet(tx, db, { uid, reg, parts: OFF, conf: CONF, q: P.planInput({ o }), now }));
const PAY = 'cbAAAAAAAAAA', setAside = (db, r = PRICE, id = PAY) => db.store.set('nations/nB', nationDoc({ name: 'Brask', wars: at('nA'), cbe: { id, r, t: NOW } }));
const alert = (db, m, now, { pay = PAY, conf = CONF, reg = REG } = {}) => db.runTransaction(tx => PS.alertSet(tx, db, { uid: 'nB', reg, parts: OFF, conf, q: { m, pay }, now }));
/* an attack on its way, and seen */
async function seen(db, o) { const r = await depart(db, o), m = mar(db, r.id, 'nA'), look = K.marchWhen(m, 0.9), v = await run(db, look); return { id: r.id, m, look, v }; }

/* ── Hold ── */
test('every base starts on Hold: one founded has no order, and with none its divisions stay and defend, as before', async () => {
  assert.doesNotMatch(read('functions/ca-bases.js'), /\bso:/, 'a founding, and a ruin raised again, write no order');
  for (const so of ['', 'h']) {
    const db = world({ so }), before = J([army(db), get(db, 'caForces/nB/bas/b1')]), { m, v } = await seen(db); assert.deepEqual(v.ev[0].r, { seen: 1 }); assert.deepEqual(J([army(db), get(db, 'caForces/nB/bas/b1')]), before); assert.deepEqual(mars(db), []);
    await run(db, m.end); assert.ok(['e1', 'e2', 'e3'].includes(battles(db)[0].dd), 'a division defends');
  }
});

/* ── Fall back ── */
test('Fall back: the divisions leave the moment the attack is seen, for the nearest other base; the Home Guard is there alone', async () => {
  const db = world({ units: { [RIFLE]: 400, [TANK]: 400 }, bDivs: { e1: division(1, [slot(RIFLE, 40)]), e2: division(2, [slot(TANK, 30)]) } }), r = await depart(db), a = mar(db, r.id, 'nA'), look = K.marchWhen(a, 0.9);
  await run(db, look - 1); assert.deepEqual(mars(db), [], 'not before it is seen');
  const v = await run(db, look); assert.deepEqual(v.ev[0].r, { seen: 1, fell: 2 });
  const [m1, m2] = mars(db); assert.deepEqual([m1.div, m2.div], ['e1', 'e2']);
  for (const m of [m1, m2]) {
    assert.deepEqual([m.k, m.st, m.b, m.to, m.h[0], m.h.at(-1), m.dep, m.pt, m.cs, m.reg], ['mv', 'go', 'b1', B2, L[10], B2, look, 0, false, REG]); assert.deepEqual(m.fl, { nm: 'Camp Vigil', to: 'Fort Aquila', f: 'nA', c: HEX });
    assert.equal(army(db).div[m.div].mr, m.id); assert.equal(m.end, m.at.at(-1)); const e = get(db, 'caDue/' + m.due); assert.deepEqual([e.k, e.u, e.x, e.at, e.d.h], ['arrive', 'nB', m.id, m.end, m.h]);
    /* a way the march's own check would let set out */
    assert.equal(K.marchCheck({ h: m.h, g: m.g, from: L[10], cols: M.cols, rows: M.rows, land: M.land, shallow: M.shallow, cfg: K.marchCfg(k => VALS[k]) }), '');
  }
  assert.ok(m2.end !== m1.end || m1.sp === m2.sp, 'each at its own pace'); assert.equal(army(db).rv, 2, 'one revision'); assert.deepEqual(army(db).div.e1.rd, { gr: 1, p: 3, t: 0 }, 'no readiness spent'); assert.equal(army(db).div.e1.b, 'b1');
  await run(db, a.end); const [b] = battles(db); assert.deepEqual([b.dd, b.hg, b.nd], ['', true, 0]); assert.deepEqual(b.lost.d, [], 'and nothing of its army is lost');
  /* there: in the field on the other base's hex, until told to go home; then the whole way back */
  const end = Math.max(m1.end, m2.end); await run(db, end); assert.deepEqual(mars(db).map(m => m.st), ['in', 'in']); assert.equal(army(db).div.e1.mr, m1.id);
  const back = await db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nB', reg: REG, parts: OFF, m: m1.id, now: end + MIN })); assert.equal(back.hm, end + MIN + (m1.end - m1.dep)); await run(db, back.hm); assert.equal(army(db).div.e1.mr, undefined); assert.equal(mar(db, m1.id).st, 'home');
});

test('the bases that hold still defend; seen once, nobody leaves twice', async () => {
  const db = world(), { m, look } = await seen(db); assert.deepEqual(mars(db).map(x => x.div), ['e1', 'e2']); assert.equal(army(db).div.e3.mr, undefined);
  /* the hex changes hands and back: the march is looked at again, and it stays seen */
  await db.runTransaction(tx => MS.groundAdd(tx, db, { reg: REG, parts: OFF, own: { [L[5]]: 'nA' }, now: look + 1 })); await run(db, look + 1); assert.equal(mars(db).length, 2);
  await run(db, m.end); assert.ok(battles(db)[0].dd === 'e3' || battles(db)[0].hg, 'the base on Hold, or the Home Guard'); assert.equal(battles(db)[0].nd, 1);
});

test('a look and an arrival in one late run: they have left by then, and are not in the battle', async () => {
  const db = world({ bDivs: { e1: division(1, [slot(RIFLE, 40)]) } }), r = await depart(db), a = mar(db, r.id, 'nA'), late = a.end + 20 * MIN, v = await run(db, late);
  assert.deepEqual(v.ev.map(e => e.k), ['warn', 'arrive']); assert.equal(battles(db)[0].dd, ''); const [m] = mars(db); assert.equal(m.dep, K.marchWhen(a, 0.9)); assert.equal(get(db, 'caDue/' + m.due).at, Math.max(m.end, late));
});

test('who stays: a besieged base’s, one in refit, one away, one with no units, one out of range; and all of them with nowhere to go', async () => {
  const stay = async (o, why) => { const db = world(o), { v } = await seen(db); assert.deepEqual([v.ev[0].r, mars(db).filter(m => m.fl).length], [{ seen: 1 }, 0], why); return db; };
  await stay({ bBases: { b1: base(L[10], 'Camp Vigil', { so: 'f' }) } }, 'one base'); await stay({ bBases: { b1: base(L[10], 'V', { so: 'f', sg: { by: 'nA', t: 1, end: 2 } }), b2: base(B2, 'A') } }, 'besieged');
  await stay({ bBases: { b1: base(L[10], 'V', { so: 'f' }), b2: base(B2, 'A', { sg: { by: 'nA', t: 1, end: 2 } }) } }, 'the other one is besieged'); await stay({ bBases: { b1: base(L[10], 'V', { so: 'f' }), b2: base(B2, 'A', { reg: 'meridian' }) } }, 'a base elsewhere');
  await stay({ bDivs: { e1: division(1, [slot(RIFLE, 40, { rf: { id: 'r1', to: 2, n: 0, u: { 1: 40 }, s: 1, ms: 5, at: 1 } })]) } }, 'in refit'); await stay({ bDivs: { e1: division(1, []) } }, 'no units');
  await stay({ bDivs: { e1: division(1, [slot(RIFLE, 40)], { dl: { t: 1, end: NOW * 2, xp: 0.05, cv: 1, due: 'x' } }) } }, 'in a drill');
  const one = world({ bDivs: { e1: division(1, [slot(RIFLE, 40)], { mr: 'm9' }), e2: division(2, [slot(RIFLE, 40)]) } }); await seen(one); assert.deepEqual(mars(one).map(m => m.div), ['e2'], 'one away stays where it is');
  /* a hex beyond its range is not its to defend */
  const near = { ...VALS, 'march.range.infantry': [3, 24, 48] }, db = world({ bDivs: { e1: division(1, [slot(RIFLE, 40)]), e2: division(2, [slot(TANK, 30)]) } }), r = await depart(db); await run(db, K.marchWhen(mar(db, r.id, 'nA'), 0.9), { conf: { v: 9, vals: near } }); assert.deepEqual(mars(db).map(m => m.div), ['e2']);
});

test('troops coming to the base itself: they go, unless to the very base they would go to; then to the next', async () => {
  const route = L.slice(0, 11), g = 'o'.repeat(9) + 'oe', db = world(); await seen(db, { h: route, g }); assert.deepEqual(mars(db).map(m => [m.div, m.to]), [['e1', B2], ['e2', B2]]);
  const q = world({ bBases: { b1: base(L[10], 'Camp Vigil'), b2: base(B2, 'Fort Aquila', { so: 'f' }), b3: base(B3, 'Fort Corvus') } }); await seen(q, { h: route, g }); const [m] = mars(q); assert.deepEqual([m.div, m.b, m.to], ['e3', 'b2', B3], 'b1 is where the troops are coming to');
});

test('unseen, or with no war any more, no order acts; nor for a nation the game plays', async () => {
  const off = { v: 9, vals: { ...VALS, 'warn.left': [0] } }, db = world(); await depart(db); await db.runTransaction(async tx => { void tx; }); const r = mars(db, 'nA')[0]; for (const [p, d] of db.store) if (p.startsWith('caDue/') && d.k === 'warn') db.store.delete(p);
  await run(db, r.end, { conf: off }); assert.deepEqual(mars(db).filter(m => m.fl), []); assert.ok(battles(db)[0].dd, 'a division fought');
  const q = world(), a = await depart(q), m = mar(q, a.id, 'nA'); q.store.set('nations/nB', nationDoc({ name: 'Brask', peace: { nA: NOW + 20 } })); q.store.set('nations/nA', nationDoc({ name: 'Ardent', peace: { nB: NOW + 10 } })); assert.deepEqual((await run(q, K.marchWhen(m, 0.9))).ev[0].r, { seen: 0 }); assert.deepEqual(mars(q), []);
});

/* ── the orders themselves ── */
test('an order is given to a base of one’s own; Fall back asks for a second base; nothing else of it changes', async () => {
  const db = world({ so: '' }), was = J(get(db, 'caForces/nB/bas/b1')), v = await plan(db, { b1: 'f', b2: 'h' }); assert.deepEqual(v, { ok: true, so: { b1: 'f', b2: 'h' }, away: 0 });
  assert.deepEqual(get(db, 'caForces/nB/bas/b1'), { ...was, so: 'f', t: NOW }); assert.equal('so' in get(db, 'caForces/nB/bas/b2'), false, 'one that holds already is not written');
  assert.deepEqual((await plan(db, { b1: 'h' }, NOW + 5)).so, { b1: 'h', b2: 'h' }); assert.equal(P.planOf(get(db, 'caForces/nB/bas/b1')), 'h'); assert.equal(army(db).rv, 1);
  await assert.rejects(plan(db, { b9: 'h' }), refused('ca_pl_none')); await assert.rejects(plan(db, { b1: 'f' }, NOW, { uid: 'nA' }), refused('ca_pl_one')); assert.deepEqual((await plan(db, { b1: 'h' }, NOW, { uid: 'nA' })).so, { b1: 'h' });
});

test('put on Fall back while an attack is on its way, a base’s divisions go at once; a base on it already does not go again', async () => {
  const db = world({ so: '' }), { look, m } = await seen(db); assert.deepEqual(mars(db), []);
  const v = await plan(db, { b1: 'f' }, look + 1000); assert.equal(v.away, 2); assert.deepEqual(mars(db).map(x => [x.div, x.dep, x.to]), [['e1', look + 1000, B2], ['e2', look + 1000, B2]]);
  assert.equal((await plan(db, { b1: 'f' }, look + 2000)).away, 0); await run(db, m.end); assert.equal(battles(db)[0].nd, 1, 'b2’s alone');
  /* a warning whose time is over counts for nothing */
  const q = world({ so: '' }), s = await seen(q); assert.equal((await plan(q, { b1: 'f' }, s.m.end)).away, 0);
});

/* ── the alert ── */
test('the alert: against an attack one is warned of; paid once; for its hours on the region’s clock; a hex once', async () => {
  const db = world({ so: '' }), { id, look, m } = await seen(db); await assert.rejects(alert(db, id, look), refused('ca_al_unpaid')); setAside(db, { timber: 60, iron: 39 }); await assert.rejects(alert(db, id, look), refused('ca_al_unpaid')); await assert.rejects(alert(db, id, look, { pay: '' }), refused('ca_al_unpaid'));
  setAside(db); await assert.rejects(alert(db, 'nope', look), refused('ca_al_none')); await assert.rejects(alert(db, id, m.end), refused('ca_al_none'), 'it is there'); await assert.rejects(alert(db, id, look, { conf: { v: 9, vals: { ...VALS, 'alert.bonus': undefined } } }), refused('ca_al_off'));
  const v = await alert(db, id, look), al = { c: HEX, r: 3, b: 0.25, t: look, end: look + 2 * HOUR / 4, cv: 9 }; assert.deepEqual(v, { ok: true, al }, 'two hours, four times as fast in the Reach'); assert.deepEqual([army(db).al, army(db).alp, army(db).rv, Object.keys(army(db).div)], [[al], [PAY], 1, ['e1', 'e2', 'e3']]);
  await assert.rejects(alert(db, id, look + 5), refused('ca_al_on'));
  /* the payment pays for nothing else, and one that paid for something raises no alert */
  const spent = world({ so: '' }), s = await seen(spent); setAside(spent); spent.store.set('caForces/nB/bas/b2', base(B2, 'A', { pay: PAY })); await assert.rejects(alert(spent, s.id, s.look), refused('ca_al_spent')); spent.store.set('caForces/nB/bas/b2', base(B2, 'A')); spent.store.set('caForces/nB', { ...army(spent), alp: [PAY] }); await assert.rejects(alert(spent, s.id, s.look), refused('ca_al_spent'));
  for (const f of ['ca-bases', 'ca-base-bld', 'ca-ready']) { assert.match(read(`functions/${f}.js`), /armyPays\(/, f); assert.doesNotMatch(read(`functions/${f}.js`), /ruinPays\(/, f); }
  /* a nation with no army record yet can raise it too */
  const bare = world({ so: '' }), t = await seen(bare); setAside(bare); bare.store.delete('caForces/nB'); await alert(bare, t.id, t.look); assert.deepEqual([army(bare).al.length, army(bare).rv], [1, 0]);
});

test('on alert whoever defends is stronger, the Home Guard and a division alike, under the bucket’s cap; over, it is not', async () => {
  const fight = async (o, raise, end) => { const db = world(o), { id, m, look } = await seen(db); if (raise) { setAside(db); await alert(db, id, look); if (end) army(db).al[0].end = end; } await run(db, m.end); return battles(db)[0]; };
  for (const [o, who] of [[{ so: '' }, 'a division'], [{ so: 'f', bDivs: { e1: division(1, [slot(RIFLE, 40)]) } }, 'the Home Guard']]) {
    const a = await fight(o, false), b = await fight(o, true), over = await fight(o, true, 5); assert.equal(b.hg, who === 'the Home Guard'); assert.equal(b.al, 0.25); assert.equal(a.al, undefined);
    assert.ok(Math.abs(b.sd / a.sd - 1.25) < 1e-9, `${who}: ${b.sd / a.sd}`); assert.equal(b.sa, a.sa); assert.ok(b.p <= a.p); assert.deepEqual([over.al, over.sd], [undefined, a.sd]);
  }
  const C = FT.fightCfg({ ...VALS, 'battle.cap.ground': 0.4 }), u = [{ branch: 'infantry', tier: 1, count: 10, sections: 0, exp: 1, morale: 1 }], w = { terrain: 'lowland', forest: false }, f = o => FT.attackOn({ units: u, where: w, C, ...o })(u, true).def;
  assert.equal(C.alert, 0.25); assert.ok(Math.abs(f({ alert: 0.25 }) / f({}) - 1.4 / 1.3) < 1e-9, 'dug in and on alert: no more than the cap'); assert.equal(FT.fightCfg({ ...VALS, 'alert.bonus': undefined }).alert, 0);
});

test('nobody else is told: not the attacker, in its report or its documents; its odds allow for an alert, raised or not', async () => {
  const db = world({ so: '' }), { id, m, look } = await seen(db), docs = () => J([...db.store].filter(([p]) => p.split('/')[1] === 'nA' || p === 'caPublic/nB' || p.startsWith('caWars/'))), was = docs(); setAside(db); await alert(db, id, look); await plan(db, { b2: 'f' }, look + 1); assert.deepEqual(docs(), was);
  await run(db, m.end); const rep = u => [...db.store].find(([p]) => p.startsWith(`caForces/${u}/rep/`))[1]; assert.equal(rep('nB').me.al, true); assert.doesNotMatch(JSON.stringify(rep('nA')), /"al"/); assert.match(read('functions/ca-spy-core.js'), /./); assert.doesNotMatch(read('functions/ca-spy.js') + read('functions/ca-spy-core.js'), /\.so\b|\.al\b/);
  /* the odds: the worst of them has it, the best does not */
  const o = vals => { const C = FT.fightCfg(vals), un = [{ i: 0, m: TANK, mk: 1, branch: 'tanks', tier: 1, count: 60, sections: 0, exp: 1, morale: 1 }]; return O.oddsOf({ units: un, foe: { t: 'standing', top: 250, seen: null, guard: FT.guardUnits(1, C.guard, C.str), gs: 5, taken: false, near: true, fort: 0 }, where: { terrain: 'lowland', forest: false }, su: 0, C }); }, x = o(VALS), y = o({ ...VALS, 'alert.bonus': undefined });
  assert.match(read('functions/ca-odds.js'), /const al = isNpc\(q\.f\) \? 0 : C\.alert;/, 'none for a computer nation'); assert.match(read('game/lazy/casend.js'), /At worst it is on alert there/);
  assert.ok(x.lo.p < y.lo.p); assert.equal(x.hi.p, y.hi.p);
});

test('a report says on alert to its own side only, and only a defence can be', () => {
  const side = more => ({ div: 'd', n: 1, hg: false, dug: false, out: false, units: [{ i: 0, m: RIFLE, mk: 1, branch: 'infantry', tier: 1, count: 5 }], lost: [], k: 0, w: 0, xg: 0, rd: null, S: { units: [], ground: { used: 0.25 } }, designs: {}, ...more });
  const B = { c: 1, at: 1, win: false, p: 0.5, roll: 0.9, where: { terrain: 'lowland', forest: false }, sea: false, terrain: 1, tierBase: [1, 4, 12], slows: { sea: 1, out: 1 }, a: side(), d: side({ al: true }) };
  assert.equal(RC.reportOf('d', 'x', B).me.al, true); assert.equal('al' in RC.reportOf('a', 'x', B).me, false); assert.equal('al' in RC.reportOf('a', 'x', B).him, false); B.d = side({ hg: true, al: true }); assert.deepEqual([RC.reportOf('d', 'x', B).me.hg, RC.reportOf('d', 'x', B).me.al], [true, true]);
});

test('dark: both ops are ca1’s, and a real region refuses them, and every write of them, while it is off', async () => {
  for (const op of PS.PLAN_OPS) { assert.ok(CA_OPS.ca1.includes(op), op); assert.equal(caPartOf(op), 'ca1'); assert.match(read('game/parts/js/0190-regions-after-load.js'), new RegExp(`'${op}'`)); }
  assert.match(read('functions/civic.js'), /if \(isPlanOp\(d\.op\)\) return caPlanAny\(db, req\.auth, d\);/); assert.ok(PS.isPlanOp('caAlert') && !PS.isPlanOp('caBase'));
  const db = world(), was = J([...db.store]); await assert.rejects(plan(db, { b1: 'h' }, NOW, { reg: 'meridian' }), refused('ca_off')); await assert.rejects(alert(db, 'm1', NOW, { reg: 'meridian' }), refused('ca_off')); assert.deepEqual(J([...db.store]), was);
  await assert.rejects(PS.caPlanAny(db, null, { op: 'caPlan', o: { b1: 'h' } }), refused('unauthenticated')); await assert.rejects(PS.caPlanAny(db, { uid: 'nB' }, { op: 'caPlan', o: {} }), refused('ca_pl_bad')); await assert.rejects(PS.caPlanAny(db, { uid: 'nB' }, { op: 'caAlert' }), refused('ca_al_bad'));
});

/* ── the page: the part and its lazy page on stand-ins for the game, with the server's own rules ── */
const lazyOf = (name, claude) => { const w = { claude }; vm.runInNewContext(read(`game/lazy/${name}.js`), { window: w, console, Uint8Array, Set, Map }); return w.EdictumLazy[name]; };
const CORE = lazyOf('caplancore')({}), MARCH = lazyOf('camarchcore')({}), DIVS = lazyOf('cadivcore')({}), PC = 40, PR = 30, PN = PC * PR, cell = (r, c) => r * PC + c;
const PMAP = () => { const nbr = []; for (let c = 0; c < PN; c++) { const l = K.marchNbrs(c, PC, PR); for (let d = 0; d < 6; d++) nbr.push(l[d] ?? -1); } return { N: PN, COLS: PC, T: Array(PN).fill(2), nbr, cx: Array.from({ length: PN }, (_, i) => i % PC), cy: Array.from({ length: PN }, (_, i) => Math.floor(i / PC)) }; };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), TITLES = { militia: 'Militia', standing: 'Standing Army', regional: 'Regional Power', great: 'Great Power' };
function page({ here = true, acts = true, bases = [{ id: 'b1', c: cell(5, 5), nm: 'Camp Vigil', lv: 1 }, { id: 'b2', c: cell(5, 9), nm: 'Fort Aquila', lv: 3 }], divs = { e1: { b: 'b1', n: 1, s: [slot(RIFLE, 40)] }, e2: { b: 'b1', n: 2, s: [slot(TANK, 30)] } }, foes = [], titles = {}, army = {}, marches = [], warns = {}, bonus = 0.25, stock = { timber: 100, iron: 100 }, esc = null, own = PMAP().T.map((_, c) => c), answer } = {}) {
  const T = { owner: Array(PN).fill(-1), byId: { me: 0 }, list: [{ id: 'me' }] }; for (const c of own) T.owner[c] = 0;
  const H = { lay: [], leg: [], tip: [], click: [], set: [], key: { hidden: true } }, asked = [], drawn = [], paid = [], mods = {}, S = { nation: { loc: 1, cbe: esc }, view: 'cities', uid: 'me' };
  const box = { S, OBS: false, PV: false, CDV: { army: { div: divs, rv: 1, ...army }, head: {} }, CMR: { all: new Map(marches.map(m => [m.id, m])) }, CAB: { mine: bases, ver: 0, busy: false }, CWN: { all: new Map(Object.entries(warns)) }, CAB_LV: ['', 'Outpost', 'Garrison', 'Fort', 'Citadel', 'Command Base'], CPW_TITLES: TITLES, MAP: PMAP(), MAP_T0: Array(PN).fill(2), HEX_W: 1, HEX_R: 1, LZ_API: {}, NVX_PIN: {}, UX_SETTINGS: [], CAS_READY: [{ k: 'divs' }],
    hexFill: (g, c) => g.cells.push(c), edgeList: (g, cells, f) => g.edge.push(cells.filter(c => K.marchNbrs(c, PC, PR).some(n => f(c, n))).length), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), list: l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || ''), render: () => drawn.push('page'), toast: t => drawn.push('toast: ' + t),
    caCfg: k => (k === 'alert.bonus' ? bonus : SCHEMA.entries[k] && SCHEMA.entries[k].def), lzMod: k => mods[k] || null, lzWait: () => 'Loading', pol: () => ({}), regMs: ms => ms, fmtWait: ms => Math.ceil(ms / MIN) + ' min', peaceWhen: t => 'T' + Math.round((t - Date.now()) / MIN), placePhrase: c => 'near ' + c, nameOf: id => ({ nA: 'Ardent', nC: 'Corv' })[id] || id, enemies: () => foes.map(id => ({ id })), territory: () => T, myId: () => 'me', cpwTitle: id => titles[id] || 'militia',
    caHere: () => here, cellOf: () => 5, cabMine: () => box.CAB.mine || [], cabActs: () => acts, cabLack: P => Object.entries(P).filter(([k, v]) => stock[k] < v).map(([k, v]) => v - stock[k] + ' ' + k), cabCost: P => Object.entries(P).map(([k, v]) => v + ' ' + k).join(', '), cabEsc: n => (n && n.cbe) || null, cabLeft: () => (S.nation.cbe && S.nation.cbe.id !== 'x' ? S.nation.cbe : null), cabSettle: () => 'was', cabSettleSoon: () => drawn.push('settle'), cabPayDo: (k, id) => drawn.push([k, id]), csnTunnels: () => new Set(), centerMain: c => drawn.push(['look', c]), NEAR_Z: 5, redrawMaps: () => drawn.push('map'), updateMapPanel: () => drawn.push('panel'), tutGo: (...a) => drawn.push(a),
    cabPaid: async (P, ask, say, fail) => { paid.push(J(P)); let r = null; await ask(async d => { asked.push(J(d)); if (answer instanceof Error) say(answer.message); else r = answer; }); void fail; return r; },
    MAP_LAYERS: { push: l => H.lay.push(l) }, MAP_LEGEND: { push: f => H.leg.push(f) }, MAP_TIP: { push: f => H.tip.push(f) }, mprDock: () => '<div class="mpr-dock"><p>was</p></div>', notifItems: () => ({ pin: [], ev: [] }), citiesView: () => 'CITIES', shell: () => 'x', setTimeout: (f, ms) => { box.timer = [f, ms]; return 1; }, clearTimeout: () => {}, document: { addEventListener: (k, f) => H.click.push(f), getElementById: id => (id === 'cdp-key' ? H.key : null) },
    window: { claude: { use: async () => ({ request: async d => { asked.push(J(d)); if (answer instanceof Error) throw answer; return answer || { ok: true, so: d.o, away: 0 }; } }) } }, Date, console, Map, Set };
  vm.runInNewContext(read('game/parts/js/2027-01-04-ca-plan.js') + '\nObject.assign(this,{CDP,cdpFalls,cdpRow,cdpAlerts,get now(){return{citiesView,mprDock,notifItems,shell,cabLeft,cabSettle}}});this.F=()=>({citiesView,mprDock,notifItems,shell,cabLeft,cabSettle});', box);
  Object.assign(mods, { caplancore: CORE, camarchcore: MARCH, cadivcore: DIVS, cadivs: { layout: () => ({ divs }) } }); mods.caplan = lazyOf('caplan', box.window.claude)(box.LZ_API.caplan());
  const press = async d => { const el = { dataset: d, disabled: false }; for (const f of H.click) f({ target: { closest: () => el }, preventDefault() {} }); await new Promise(r => setTimeout(r, 5)); };
  return { box, S, H, T, asked, drawn, paid, mods, press, m: mods.caplan, cities: () => box.F().citiesView(), say: () => text(box.F().citiesView()) };
}
const wn = (c, end = 9, f = 'nA') => ({ reg: REG, l: 1, sn: 1, c, end: Date.now() + end * MIN, f });

test('the section: every base, where its divisions go and how long that takes; one base alone cannot fall back; dark elsewhere', () => {
  const P1 = page(), h = P1.cities(), t = text(h); assert.match(h, /^CITIES<section class="section cdp-sec" id="cdp-sec" data-ca="ca1"/); assert.match(t, /Camp Vigil Outpost Hold Fall back Its 2 divisions defend every hex in supply range, and the base to the last\./); assert.match(t, /Fort Aquila Fort Hold Fall back No division is based here yet/);
  assert.equal((h.match(/aria-pressed="true"/g) || []).length, 2); assert.equal((h.match(/disabled/g) || []).length, 0); assert.match(t, /Recommended plan Every base holds\. You are at peace\. Your plan is the recommended one\./);
  const P2 = page({ bases: [{ id: 'b1', c: cell(5, 5), nm: 'Camp Vigil', lv: 1, so: 'f' }, { id: 'b2', c: cell(5, 9), nm: 'Fort Aquila', lv: 3 }] }), t2 = P2.say();
  /* the time is the slowest division's on the way the server would take */
  const w = P2.m.rows()[0], cfg = K.marchCfg(k => SCHEMA.entries[k] && SCHEMA.entries[k].def), slow = Math.max(...[RIFLE, TANK].map(m => K.marchTimes(w.w.g, K.marchPace([slot(m, 1)], MS.MARCH_CAT, cfg), 0, x => x).at(-1))); assert.equal(w.ms, slow); assert.equal(w.w.h.at(-1), cell(5, 9));
  assert.ok(t2.includes(`Its 2 divisions leave for Fort Aquila, there in ${Math.ceil(slow / MIN)} min. Your Home Guard defends, with the bases that hold.`), t2);
  const one = page({ bases: [{ id: 'b1', c: cell(5, 5), nm: 'Camp Vigil', lv: 1 }] }); assert.match(one.cities(), /data-o="f" aria-pressed="false" disabled/); assert.match(one.say(), /With one military base there is nowhere to fall back to/); assert.match(one.say(), /Your base holds\./);
  assert.match(page({ warns: { m1: wn(5) } }).say(), /Troops are coming now\./); assert.doesNotMatch(page({ acts: false }).cities(), /<button/); assert.equal(page({ here: false }).cities(), 'CITIES'); assert.equal(page({ bases: [] }).cities(), 'CITIES');
  assert.match(page({ bases: [{ id: 'b1', c: cell(5, 5), nm: 'V', lv: 1, so: 'f', sg: { by: 'nA', end: 1 } }, { id: 'b2', c: cell(5, 9), nm: 'A', lv: 3 }] }).say(), /It is besieged\. Its divisions stay for the last stand, whatever the order\./);
});

test('the recommended plan is confirmed with one press; an order is one press on its base; a refusal is said there', async () => {
  const war = { foes: ['nA'], titles: { nA: 'great', me: 'standing' } }, P1 = page(war), t = P1.say(); assert.match(t, /Recommended plan Camp Vigil falls back to Fort Aquila\. The other one holds\. You are at war with Ardent \(Great Power\), stronger than you \(Standing Army\)\./); assert.match(t, /Use the recommended plan/);
  await P1.press({ cdp: 'use' }); assert.deepEqual(P1.asked, [{ op: 'caPlan', o: { b1: 'f', b2: 'h' } }]); assert.equal(P1.box.CAB.mine[0].so, 'f'); assert.match(P1.say(), /Your plan is the recommended one\./); assert.ok(P1.drawn.includes('toast: Your defence plan is the recommended one.'));
  await P1.press({ cdp: 'set', id: 'b1', o: 'f' }); assert.equal(P1.asked.length, 1, 'it is that already'); await P1.press({ cdp: 'set', id: 'b1', o: 'h' }); assert.deepEqual(P1.asked[1], { op: 'caPlan', o: { b1: 'h' } }); await P1.press({ cdp: 'set', id: 'zz', o: 'h' }); await P1.press({ cdp: 'set', id: 'b1', o: 'toString' }); assert.equal(P1.asked.length, 2);
  const left = page({ ...war, answer: { ok: true, so: { b1: 'f', b2: 'h' }, away: 2 } }); await left.press({ cdp: 'set', id: 'b1', o: 'f' }); assert.ok(left.drawn.includes('toast: Camp Vigil falls back when troops come. 2 divisions are leaving now.'));
  const no = page({ answer: new Error('You have one military base, so its divisions have nowhere to fall back to.') }); await no.press({ cdp: 'set', id: 'b1', o: 'f' }); assert.match(no.cities(), /role="alert">You have one military base/); assert.equal(no.box.CAB.mine[0].so, undefined); assert.equal(no.box.CDP.busy, '');
  assert.match(page({ foes: ['nA'], titles: { nA: 'militia', me: 'great' } }).say(), /Every base holds\. None of the nations you are at war with has a higher military title than yours\./);
});

test('the alert beside a warning: its price and what it does, one press, and until when it stands; nothing while its number is unset', async () => {
  const al = { c: 205, r: 3, b: 0.25, t: Date.now(), end: Date.now() + 30 * MIN, cv: 1 }, W = wn(205), P1 = page({ warns: { m1: W, m2: wn(205, 20) }, answer: { ok: true, al } }); P1.S.view = 'map'; const row = P1.box.cdpRow({ ...W, id: 'm1' });
  assert.match(row, /data-cdp="alert" data-m="m1">Raise the alert</); assert.match(text(row), /60 timber, 40 iron\. For 120 min, whoever defends for you within 3 hexes of it is 25% stronger\./); assert.equal(P1.box.cdpRow({ ...wn(205, 20), id: 'm2' }), '', 'a hex asks once');
  await P1.press({ cdp: 'alert', m: 'm1' }); assert.deepEqual([P1.paid, P1.asked], [[PRICE], [{ op: 'caAlert', m: 'm1' }]]); assert.equal(P1.box.CDV.army.al.length, 1); assert.match(text(P1.box.cdpRow({ ...W, id: 'm1' })), /^On alert until T30: your defence here is 25% stronger\.$/); assert.deepEqual([P1.box.CDP.busy, P1.box.CAB.busy], ['', false]);
  await P1.press({ cdp: 'alert', m: 'm1' }); assert.equal(P1.asked.length, 1, 'on alert already'); assert.match(P1.box.CDP.msg, /on alert already/);
  const poor = page({ warns: { m1: W }, stock: { timber: 100, iron: 5 } }).box.cdpRow({ ...W, id: 'm1' }); assert.match(poor, / disabled>Raise/); assert.match(text(poor), /You need 35 iron more\./);
  assert.equal(page({ warns: { m1: W }, bonus: null }).box.cdpRow({ ...W, id: 'm1' }), ''); const dull = page({ warns: { m1: W }, here: false }); assert.equal(dull.box.cdpRow({ ...W, id: 'm1' }), ''); assert.equal(page({ warns: { m1: W }, acts: false }).box.cdpRow({ ...W, id: 'm1' }), '');
  const no = page({ warns: { m1: W }, answer: new Error('No attack your border patrols have seen is on its way there any more.') }); await no.press({ cdp: 'alert', m: 'm1' }); assert.match(no.box.cdpRow({ ...W, id: 'm1' }), /role="alert">No attack/); assert.equal(no.box.CAB.busy, false);
});

test('on the map: the own hexes an alert covers, their hover, the key and the card; drawn again as it ends', () => {
  const at0 = cell(10, 10), al = { c: at0, r: 2, b: 0.25, t: Date.now() - 1, end: Date.now() + 30 * MIN }, near = Array.from({ length: PN }, (_, c) => c).filter(c => K.marchDist(at0, c, PC) <= 2), own = near.slice(0, 9), hold = near.at(-1);
  const P1 = page({ army: { al: [al] }, own, marches: [{ id: 'h', k: 'at', st: 'in', hd: true, to: hold, h: [1, hold], at: [1, 2] }] }), g = { cells: [], edge: [], save() {}, restore() {}, beginPath() {}, fill() {}, stroke() {}, setLineDash() {} };
  P1.H.lay[0].draw({ g, s: 1, x0: -9, y0: -9, x1: 99, y1: 99, T: P1.T, first: true, draft: false, col: {} }); const want = MARCH.marchHolds({ id: 'h', k: 'at', st: 'in', hd: true, to: hold, h: [1, hold], at: [1, 2] }, hold) ? [...own, hold] : own; assert.deepEqual([...g.cells].sort((a, b) => a - b), want.sort((a, b) => a - b));
  const tip = c => P1.H.tip[0]({ kind: 'main', cell: c }); assert.match(tip(own[0]), /^Yours, on alert until T30: 25% stronger in defence$/); assert.equal(tip(cell(20, 20)), ''); assert.match(P1.H.leg[0](), /id="cdp-key" data-ca="ca1"><svg/); assert.equal(P1.H.key.hidden, false, 'the open map’s key has it from the first drawing on'); assert.match(text(P1.box.F().mprDock()), /^was On alert Your hex near 410, until T30: whoever defends for you within 2 hexes of it is 25% stronger\. Show$/);
  P1.box.F().shell(); assert.ok(P1.box.timer[1] > 29 * MIN && P1.box.timer[1] <= 30 * MIN + 1000);
  const none = page({ army: { al: [{ ...al, end: Date.now() - 1 }] } }); assert.match(none.H.leg[0](), /id="cdp-key" data-ca="ca1" hidden>/); none.H.key.hidden = false; none.H.lay[0].draw({ T: none.T }); assert.equal(none.H.key.hidden, true, 'and loses it as the alert ends'); assert.equal(none.H.tip[0]({ kind: 'main', cell: at0 }), ''); assert.doesNotMatch(none.box.F().mprDock(), /On alert/); assert.equal(page({ army: { al: [al] }, here: false }).H.leg[0](), '');
});

test('the bell while divisions stand away; the payment of an alert is spent; the pop-up’s button; the Home Guard layer', async () => {
  const fl = { nm: 'Camp Vigil', to: 'Fort Aquila', f: 'nA', c: 5 }, mv = (id, st, more = {}) => ({ id, k: 'mv', st, b: 'b1', to: 9, h: [1, 9], fl, ...more }), P1 = page({ marches: [mv('a', 'go'), mv('b', 'in'), mv('c', 'back'), { ...mv('d', 'go'), fl: undefined }] }), pin = J(P1.box.F().notifItems().pin);
  assert.deepEqual(pin.map(x => [x.k, x.go, x.dl, x.txt, x.cn]), [['cdp', 'cities', 'sel:cities:#cdp-sec', '2 divisions fell back from Camp Vigil to Fort Aquila. Order them home when the danger is over.', 2]]); assert.deepEqual(J(P1.box.NVX_PIN.cdp(pin[0])), [2, '2 divisions that fell back']); assert.match(P1.say(), /2 divisions of it fell back to Fort Aquila\. They stay there until you order them home, under Divisions\./);
  const paid = page({ army: { alp: ['cbA'] }, esc: { id: 'cbA', r: {} } }), F = paid.box.F(); assert.equal(F.cabLeft(), null); F.cabSettle(); assert.deepEqual(J(paid.drawn.at(-1)), ['drop', 'cbA']); F.shell(); assert.ok(paid.drawn.includes('settle')); const open = page({ esc: { id: 'cbB', r: {} } }).box.F(); assert.equal(open.cabLeft().id, 'cbB'); assert.equal(open.cabSettle(), 'was');
  assert.match(read('game/parts/js/2026-12-18-ca-bases.js'), /\(r\.base\|\|r\.rd\|\|r\.al\|\|r\.dl\|\|r\.ask\)/);
  const R0 = P1.box.CAS_READY.at(-1); assert.equal(R0.k, 'plan'); assert.equal(R0.on(), true); R0.go(); assert.deepEqual(J(P1.drawn.at(-1)), ['cities', '', 'cdp-sec']);
  const f = page({ bases: [{ id: 'b1', c: cell(5, 5), nm: 'V', lv: 1, so: 'f' }, { id: 'b2', c: cell(5, 9), nm: 'A', lv: 3 }] }), b = f.box.CAB.mine; assert.equal(f.box.cdpFalls(b[0], { s: [slot(RIFLE, 1)] }), true); assert.equal(f.box.cdpFalls(b[0], { s: [slot(RIFLE, 1, { rf: {} })] }), false, 'in refit it stays'); assert.equal(f.box.cdpFalls(b[0], { s: [slot(RIFLE, 1)], dl: { t: 1, end: 2, due: 'x' } }), false, 'and in a drill'); assert.equal(f.box.cdpFalls(b[0], { s: [slot(RIFLE, 1)], dl: { t: 1 } }), true); assert.equal(f.box.cdpFalls(b[1], { s: [] }), false); assert.equal(f.box.cdpFalls(null, {}), false);
});

// What a nation can lose at most (functions/ca-cap-core.js, ca-cap.js; docs/ca-caps.md; #849; ideas 269, 451, 465 and 467 in the
// private design document). This checks that:
//   - land: at most 28 hexes in 21 hours, to all attackers together; one won back counts for nobody; until when it is full;
//   - units: at most a quarter in 24 hours of the region's time, in defence; the rest are battered, and only so many;
//   - battered units: kept through every change of divisions, with their share of the units that are moved; 20% weaker in a battle, in the
//     odds and in the report; the first to fall; whole again after a refit, at a mark's price each;
//   - in the resolver, on a stand-in database: a battle past the limit destroys what is left of it and batters the rest; the attacker's own
//     losses are its own; an attack on land that cannot pass stops with its point back, and is not let set out; a hex lost can be won
//     back; a base falls while its hex stays, and its reserve is saved as far as the limit goes;
//   - today's attack by the referee: the same limit on land;
//   - the power gap: everyone who attacks a nation already is added up; whom it attacked itself is not;
//   - weariness, the War Room's figures and the texts on the page;
//   - dark: nothing is read, written or shown in a real region while ca1 is off; the page's copy of the rules is the server's.
// In a browser: test/ca-caps-e2e.mjs.   node --test test/ca-caps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import { gameSource } from '../game/source.mjs';
import * as C from '../functions/ca-cap-core.js';
import * as CP from '../functions/ca-cap.js';
import * as DC from '../functions/ca-div-core.js';
import * as RF from '../functions/ca-refit-core.js';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import * as P from '../functions/ca-power.js';
import { armyOf } from '../functions/ca-strength.js';
import { designsOf } from '../functions/ca-designs.js';
import { twoOnOne, balanceCfg, BALANCE, PROMISES } from '../functions/ca-balance.js';
import { CONQ_WIN } from '../functions/war-rules.js';
import { baseGone } from '../functions/ca-siege-core.js';
import { ledgerCount, ledgerNext, ledgerEmpty } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { FORCE_KINDS } from '../functions/ca-forces.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';
import { current, read as readCopy, OUT } from '../tools/ca-cap-lazy.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const code = e => (e && e.details && e.details.code) || (e && e.code);
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } }), REG = 'forbidden', H = 3600000, T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;
const VALS = { ...Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def])), ...STAND_IN, 'battle.dig': 0.3, 'siege.fort': [0.1, 0.2, 0.3, 0.4, 0.5], 'siege.rest': 8, 'refit.perMark': 5, 'loss.lose': [0.1, 0.1] };
const CONF = { v: 9, vals: VALS }, WIN = regionMs(REG, C.UNITS_MS);
const RIFLE = 'boltRifle', TANK = 'landship';

/* ── the rules ── */
test('the numbers: 28 hexes, a quarter of the units, 20% weaker, 25% wearier; each in the public config, with its issue', () => {
  assert.deepEqual([VALS['caps.land'], VALS['caps.units'], VALS['caps.weak'], VALS['caps.gang']], [28, 0.25, 0.2, 0.25]);
  for (const k of Object.values(C.CAP_CFG)) assert.deepEqual([SCHEMA.entries[k].issue, SCHEMA.entries[k].part, !!SCHEMA.entries[k].secret], [849, 'ca1', false], k);
  assert.equal(C.LAND_MS, CONQ_WIN, 'as long as the cap on what a nation takes'); assert.equal(C.UNITS_MS, 24 * H); assert.equal(CP.capWin('forbidden'), WIN); assert.ok(FORCE_KINDS.cap);
});

test('land: at most 28 hexes in 21 hours, whoever takes them; full until enough have aged; a hex won back counts for nobody', () => {
  let day = null;
  for (let i = 0; i < 28; i++) { assert.equal(C.landFull(day, VALS, NOW + i), 0, 'the ' + (i + 1) + 'th may still pass'); day = C.landPass(day, null, { c: 100 + i, t: NOW + i, u: i % 2 ? 'nA' : 'nC' }, NOW + i).from; }
  assert.equal(C.landLost(day, NOW + 28), 28); assert.equal(C.landFull(day, VALS, NOW + 28), NOW + C.LAND_MS, 'until the first has aged');
  assert.equal(C.landFull(day, VALS, NOW + C.LAND_MS), 0); assert.equal(C.landLost(day, NOW + C.LAND_MS), 27);
  assert.equal(C.landFull(day, { 'caps.land': 27 }, NOW + 28), NOW + 1 + C.LAND_MS, 'a lower limit: until two have aged'); assert.equal(C.landFull(day, {}, NOW + 28), 0, 'no number: no limit');
  /* B takes one back: off its count, and not on that of the nation that loses it again */
  const p = C.landPass(null, day, { c: 105, t: NOW + 30, u: 'nB' }, NOW + 30);
  assert.deepEqual([p.back, C.landLost(p.to, NOW + 30), C.landLost(p.from, NOW + 30), C.landFull(p.to, VALS, NOW + 30)], [true, 27, 0, 0]);
  /* and taken a second time by the same nation it counts once more, one hex */
  assert.equal(C.landLost(C.landPass(p.to, p.from, { c: 105, t: NOW + 40, u: 'nA' }, NOW + 40).from, NOW + 40), 28);
  assert.equal(C.landLost(C.landPass(day, null, { c: 105, t: NOW + 40, u: 'nA' }, NOW + 40).from, NOW + 40), 28, 'a hex is one hex');
  assert.deepEqual([C.landLost({ h: { 5: { t: 'x' }, 6: null, 7: 3 } }, NOW), C.landLost({ h: [] }, NOW), C.landLost(null, NOW)], [0, 0, 0], 'a record that is not one');
});

test('units: a quarter of the army in 24 hours of the region’s time, by what it has and lost together; the rest are battered', () => {
  const left = (u, have, t = NOW) => C.unitsLeft({ u }, VALS, { have, t, win: WIN });
  assert.deepEqual([left([], 200), left([], 201), left([], 3), left([], 1), left([], 0)], [50, 51, 1, 1, 0], 'rounded up: the last units of a small army can fall too');
  assert.equal(left([{ t: NOW - 5, c: 30 }], 170), 20, 'of 200, 30 gone'); assert.equal(left([{ t: NOW - 5, c: 50 }], 150), 0); assert.equal(left([{ t: NOW - 5, c: 90 }], 110), 0, 'never below none');
  assert.equal(left([{ t: NOW - WIN, c: 50 }], 150), 38, 'a day later they count no more'); assert.equal(C.unitsLeft({ u: [] }, {}, { have: 200, t: NOW, win: WIN }), Infinity, 'no number: no limit');
  /* counted by the hour, so a long day is a short list */
  let day = null; for (let i = 0; i < 500; i++) day = C.unitsTold(day, { c: 1, t: NOW + i * WIN / 500, win: WIN });
  assert.ok(day.u.length <= 25, String(day.u.length)); assert.equal(C.unitsLost(day, NOW + WIN * 0.999, WIN), 500);
  const L = [{ i: 0, m: RIFLE, mk: 1, c: 6 }, { i: 1, m: TANK, mk: 2, c: 5 }];
  assert.deepEqual(C.lossSplit(L, 8), { gone: [{ ...L[0] }, { ...L[1], c: 2 }], bat: [{ ...L[1], c: 3 }], n: 3 }); assert.deepEqual(C.lossSplit(L, 0), { gone: [], bat: L, n: 11 }); assert.deepEqual(C.lossSplit(L, Infinity), { gone: L, bat: [], n: 0 });
});

test('battered units: 20% weaker each, never more than there are, the first to fall', () => {
  assert.deepEqual([C.batteredSlow(VALS, 0, 10), C.batteredSlow(VALS, 10, 10), C.batteredSlow(VALS, 5, 10), C.batteredSlow(VALS, 99, 10), C.batteredSlow({}, 5, 10)], [1, 0.8, 0.9, 0.8, 1]);
  assert.deepEqual([C.batteredAfter(0, { n: 20, c: 0, b: 4 }), C.batteredAfter(6, { n: 20, c: 4, b: 0 }), C.batteredAfter(3, { n: 20, c: 4, b: 2 }), C.batteredAfter(18, { n: 20, c: 0, b: 9 })], [4, 2, 2, 20]);
  /* whoever is beaten all day keeps at least 75% of its units, all of them at 80% */
  let n = 200, bt = 0, day = null;
  for (let i = 0; i < 60; i++) { const S = C.lossSplit([{ i: 0, c: 20 }], C.unitsLeft(day, VALS, { have: n, t: NOW + i, win: WIN })), g = S.gone.reduce((t, x) => t + x.c, 0); bt = C.batteredAfter(bt, { n, c: g, b: S.n }); n -= g; day = C.unitsTold(day, { c: g, t: NOW + i, win: WIN }); }
  assert.deepEqual([n, bt, n / 200 * C.batteredSlow(VALS, bt, n)], [150, 150, 0.6000000000000001]);
});

/* ── divisions ── */
const slot = (m, c, more = {}) => ({ m, x: 0, pk: c, u: { 1: c }, wc: 0, ...more });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
test('battered units stay with their battalion through every change of divisions, and go along with the units that are moved', () => {
  const held = { [RIFLE]: { 1: 60 } }, bases = [{ id: 'b1', at: 0 }, { id: 'b2', at: 1 }];
  const L = DC.layoutOf(held, { div: { d1: division(1, [slot(RIFLE, 40, { bt: 10 })]), d2: division(2, [slot(RIFLE, 10, { bt: 99 })]) }, rs: { b1: [slot(RIFLE, 10, { bt: 3 })] } }, bases);
  assert.deepEqual([L.divs.d1.s[0].bt, L.divs.d2.s[0].bt, L.rs.b1[0].bt], [10, 10, 3], 'never more than there are');
  const rec = DC.layoutRecord(L); assert.deepEqual([rec.div.d1.s[0].bt, rec.div.d2.s[0].bt, rec.rs.b1[0].bt], [10, 10, 3]);
  assert.equal('bt' in DC.layoutRecord(DC.layoutOf(held, { div: { d1: division(1, [slot(RIFLE, 60)]) }, rs: {} }, bases)).div.d1.s[0], false, 'none: no field');
  /* fewer in the ledger than the record says: never more battered than are left */
  assert.equal(DC.layoutOf({ [RIFLE]: { 1: 4 } }, { div: { d1: division(1, [slot(RIFLE, 40, { bt: 10 })]) }, rs: {} }, bases).divs.d1.s[0].bt, 4);
});

test('a refit makes them whole, those of the current mark too, at a mark’s price each', () => {
  const unit = { iron: 100 }, X = L => ({ vals: VALS, L, bases: { b1: { bb: { armoury: { lv: 1 }, motor: { lv: 1 } } } }, lines: () => 1, ms: x => x, of: () => ({ ws: 'arms', to: 2, u: unit }) });
  const at = { d: 'd1' }, L = sl => ({ divs: { d1: { b: 'b1', n: 1, s: [sl] } }, rs: {}, bases: ['b1'] });
  assert.equal(RF.rfPlan(X(L({ m: RIFLE, u: { 2: 20 } })), at, NOW).why, 'ca_rf_new');
  const p = RF.rfPlan(X(L({ m: RIFLE, u: { 2: 20 }, bt: 5 })), at, NOW), x = p.list[0]; assert.deepEqual([p.why, x.c, x.bt, x.u], ['', 0, 5, {}]);
  const step = VALS['refit.step'], share = VALS['refit.share']; assert.deepEqual(p.p, { iron: Math.max(1, Math.ceil(5 * 100 * step + 20 * 100 * step - 1e-6) - Math.ceil(20 * 100 * step - 1e-6)) }, '5 units, one mark’s price each');
  const old = RF.rfPrice(VALS, { 1: 20 }, 2, unit), both = RF.rfPrice(VALS, { 1: 20 }, 2, unit, 5); assert.equal(both.iron - old.iron, Math.round(5 * 100 * step)); assert.ok(share >= 0);
  /* done: whole; what a battle battered since is still so; called off: all of it back */
  const r = RF.rfMade(x, 0, { pay: 'cfAAAAAAAAAA', now: NOW, cv: 9, due: 'e1' }), sl = { m: RIFLE, x: 0, u: { 2: 20 }, bt: 5, rf: r }; assert.equal(r.bt, 5);
  const D = RF.rfDone(sl); assert.deepEqual([D.sl.bt, D.sl.rf, D.entries, D.c], [undefined, undefined, [], 0]); assert.equal(RF.rfDone({ ...sl, bt: 8 }).sl.bt, 3);
  assert.deepEqual(RF.rfBack(VALS, sl), { p: p.p, lost: 0 });
  /* kept in the record, though it raises no mark */
  const back = DC.layoutOf({ [RIFLE]: { 2: 20 } }, { div: { d1: { b: 'b1', n: 1, at: 0, s: [{ m: RIFLE, x: 0, pk: 20, wc: 0, u: { 2: 20 }, bt: 5, rf: r }] } }, rs: {} }, [{ id: 'b1', at: 0 }]); assert.deepEqual([back.divs.d1.s[0].bt, back.divs.d1.s[0].rf.bt], [5, 5]);
});

/* ── on the map ── the line of land of test/ca-siege.test.mjs */
const { privateKey: KEY } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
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
/* A's base on L[0], B's on L[9]: L[6] is B's open land, near enough for its divisions to defend; C's on L[13] */
const LAND = L[6], HEX = L[9];
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const nationDoc = rec => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army: 1 });
const at = (...uids) => Object.fromEntries(uids.map(u => [u, { t: T0, g: 'c' }]));
const base = (c, lv, more = {}) => ({ reg: REG, c, k: 'fort', w: 'Ardent', nm: 'Fort Ardent', lv, at: 0, n: 1, pay: 'cbAAAAAAAAAA', ...more });
function world({ a = {}, b = {}, bDivs, bArmy = {}, day, dayA, units = { [RIFLE]: 200 }, more = {}, reg = REG } = {}) {
  const side = (u, rec, divs, bs, us, army = {}) => ({ ['nations/' + u]: { ...nationDoc(rec), reg }, ['caLedger/' + u]: ledger(us), ['caForces/' + u]: { div: divs, rs: {}, rv: 1, reg, v: 1, t: 0, ...army }, [`caForces/${u}/bas/b1`]: { ...bs, reg } });
  return fakeDb({
    ...side('nA', { name: 'Ardent', wars: at('nB'), ...a }, { d1: division(1, [slot(TANK, 60)]), d2: division(2, [slot(TANK, 60)]) }, base(L[0], 5, { nm: 'Fort Vigil' }), { [TANK]: 120 }),
    ...side('nB', { name: 'Brask', ...b }, bDivs || { d1: division(1, [slot(RIFLE, 200)]) }, base(HEX, 1), units, bArmy),
    ...side('nC', { name: 'Corvin', wars: at('nB') }, { d1: division(1, [slot(TANK, 60)]) }, base(L[13], 5, { nm: 'Camp Onyx' }), { [TANK]: 60 }),
    ...(day ? { 'caForces/nB/cap/day': { v: 1, t: 0, reg, ...day } } : {}), ...(dayA ? { 'caForces/nA/cap/day': { v: 1, t: 0, reg, ...dayA } } : {}), ...more,
  });
}
const get = (db, p) => db.store.get(p), rvOf = (db, u) => get(db, 'caForces/' + u).rv, mar = (db, id, u = 'nA') => get(db, `caForces/${u}/mar/${id}`), cap = (db, u = 'nB') => get(db, `caForces/${u}/cap/day`);
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d })).sort((x, y) => x.t - y.t);
const depart = (db, h, g, { u = 'nA', d = 'd1', foe = 'nB', now = NOW, parts = OFF, reg = REG } = {}) => db.runTransaction(tx => MS.marchDepart(tx, db, { uid: u, reg, parts, cfg: CONF, now,
  q: MS.marchInput({ rv: rvOf(db, u), d, h, g, e: Object.fromEntries(h.filter((_, i) => g[i] === 'e').map(c => [c, foe])) }) }));
const run = async (db, now, roll = 0) => { const r = await R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, dice: () => roll, key: KEY }); return Object.assign(r, { ev: r.ev.filter(e => e.k !== 'warn') }); };
const OUT_H = L.slice(0, 7), OUT_G = 'o'.repeat(6) + 'e';
/* n hexes B lost at t to nA and nC */
const lostHexes = (n, t) => ({ h: Object.fromEntries(Array.from({ length: n }, (_, i) => [900 + i, { t: t + i, u: i % 2 ? 'nC' : 'nA' }])) });

test('a battle past the limit: what is left of it is destroyed, the rest battered; the attacker’s own losses have no limit', async () => {
  /* 45 destroyed since: of 245, 62 may be; 17 are left of it */
  const db = world({ day: { u: [{ t: NOW - 60000, c: 45 }] } }), m = await depart(db, OUT_H, OUT_G), r = await run(db, m.end), [B] = battles(db);
  assert.equal(r.ev[0].r.win, true); assert.deepEqual([B.lost.d.map(x => x.c), B.bat], [[17], 3], '20 would have been lost');
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 183); const s = get(db, 'caForces/nB').div.d1.s[0]; assert.deepEqual([s.u, s.bt], [{ 1: 183 }, 3]);
  assert.deepEqual(cap(db).u, [{ t: NOW - 60000, c: 45 }, { t: m.end, c: 17 }].reduce((l, x) => (l.length && x.t - l[0].t < WIN / 24 ? [{ ...l[0], c: l[0].c + x.c }] : [...l, x]), []));
  assert.equal(C.unitsLeft(cap(db), VALS, { have: 183, t: m.end, win: WIN }), 0);
  /* the crews of battered units are not hurt: the soldiers are those of the 17 */
  const full = world(), f = await depart(full, OUT_H, OUT_G); await run(full, f.end); const men = d => d.k + d.w; assert.ok(men(B.men.d) < men(battles(full)[0].men.d)); assert.equal(battles(full)[0].bat, undefined); assert.equal(get(full, 'caForces/nB').div.d1.s[0].bt, undefined);
  /* each side's report: the defender is told how many, the attacker only that a limit held */
  const rep = u => get(db, `caForces/${u}/rep/${B.id}`); assert.deepEqual([rep('nB').me.u[0].l, rep('nB').me.u[0].b, rep('nA').him.hc], [17, 3, true]); assert.ok(!JSON.stringify(rep('nA')).includes('"b":3')); assert.equal(get(full, `caForces/nA/rep/${battles(full)[0].id}`).him.hc, undefined);
  /* the attacker loses what it loses, whatever it lost before */
  const at2 = world({ dayA: { u: [{ t: NOW, c: 500 }] } }), m2 = await depart(at2, OUT_H, OUT_G); await run(at2, m2.end, 0.999999); const [B2] = battles(at2); assert.deepEqual([B2.win, B2.lost.a[0].c, B2.bat], [false, 6, undefined]); assert.deepEqual(cap(at2, 'nA').u, [{ t: NOW, c: 500 }], 'and it is not counted');
});

test('two attackers on one nation, in one run: the second battle meets the count the first one left, and battered units fight at 20% less', async () => {
  const db = world({ day: { u: [{ t: NOW - 60000, c: 60 }] }, bDivs: { d1: division(1, [slot(RIFLE, 100)]), d2: division(2, [slot(RIFLE, 100)]) } }), a = await depart(db, OUT_H, OUT_G);
  const c = await depart(db, [L[13], L[12], L[11], L[10], L[9], L[8], L[7]].slice(0, 4), 'oooe', { u: 'nC' });
  await run(db, Math.max(a.end, c.end)); const B = battles(db); assert.equal(B.length, 2); assert.deepEqual([B[0].lost.d.reduce((t, x) => t + x.c, 0) + B[1].lost.d.reduce((t, x) => t + x.c, 0), B[0].bat + B[1].bat], [5, 15], 'of 260, 65 may be: 5 more, whoever takes them');
  assert.equal(C.landLost(cap(db), NOW + H), 2); assert.deepEqual(Object.values(cap(db).h).map(x => x.u).sort(), ['nA', 'nC']);
  /* the strength in a battle: a slowdown beside a refit's; the division's own strength stays whole */
  const cfg = FT.fightCfg(VALS).str, head = ledger({ [RIFLE]: 100 }), des = designsOf({}, [RIFLE]), army = bt => ({ div: { d1: division(1, [slot(RIFLE, 100, bt ? { bt } : {})]) }, rs: {} });
  const w = (bt, weak = CP.weakOf(VALS, NOW)) => armyOf(head, des, army(bt), cfg, weak).divs.d1, x = w(50);
  assert.deepEqual([x.units[0].slow, x.units[0].bt, w(0).units[0].slow, w(50, null).units[0].slow], [[0.9], 50, undefined, undefined]); assert.equal(x.s, w(0).s);
});

test('land: an attack on land that cannot pass now stops before its battle, with its point back; it is not let set out; but what was lost can be won back', async () => {
  const until = NOW + C.LAND_MS - H, full = lostHexes(28, NOW - H);
  /* refused as it sets out, whoever asks */
  await assert.rejects(depart(world({ day: full }), OUT_H, OUT_G), e => code(e) === 'ca_mar_full' && e.details.until === until && e.details.d === 'nB' && /lost as much land/.test(e.message));
  await depart(world({ day: lostHexes(27, NOW - H) }), OUT_H, OUT_G); await depart(world({ day: lostHexes(28, NOW - C.LAND_MS - 28) }), OUT_H, OUT_G);
  /* full by the time it is there */
  const db = world(), p0 = get(db, 'caForces/nA').div.d1.rd.p, m = await depart(db, OUT_H, OUT_G); assert.equal(get(db, 'caForces/nA').div.d1.rd.p, p0 - 1);
  db.store.set('caForces/nB/cap/day', { v: 1, t: 0, reg: REG, ...full }); const r = await run(db, m.end), x = mar(db, m.id);
  assert.equal(battles(db).length, 0); assert.equal(r.ev[0].r.full, true); assert.deepEqual([x.st, x.sc, x.cs, x.fu, x.hd], ['stop', 5, false, until, undefined]); assert.equal(get(db, 'caForces/nA').div.d1.rd.p, p0, 'its point back'); assert.deepEqual(Object.keys(cap(db).h).length, 28);
  /* 27: this one passes, and is the last */
  const last = world({ day: lostHexes(27, NOW - H) }), m2 = await depart(last, OUT_H, OUT_G); assert.equal((await run(last, m2.end)).ev[0].r.land, 'passed'); assert.equal(C.landFull(cap(last), VALS, m2.end), until);
  /* what A lost itself of late it may always win back: off its own count, and not on B's */
  const back = world({ day: full, dayA: { h: { [LAND]: { t: NOW - 5, u: 'nB' } } } }), m3 = await depart(back, OUT_H, OUT_G); assert.equal((await run(back, m3.end)).ev[0].r.land, 'passed'); assert.deepEqual([cap(back, 'nA').h, Object.keys(cap(back).h).length], [{}, 28]);
  /* a raid takes no land, so it is fought */
  const raid = world({ day: full, a: { wars: { nB: { t: T0, g: 'r' } } } }), m4 = await depart(raid, OUT_H, OUT_G); assert.equal((await run(raid, m4.end)).ev[0].r.land, 'raid'); assert.equal(Object.keys(cap(raid).h).length, 28, 'and counts for nothing');
});

test('a siege: it may begin and end while the land is full; the base falls, its hex stays; its reserve is lost only as far as the limit goes', async () => {
  const day = { ...lostHexes(28, NOW - H), u: [{ t: NOW, c: 17 }] }, to = L.slice(0, 10), g = 'o'.repeat(9) + 'e';
  const db = world({ day, units: { [RIFLE]: 70 }, bDivs: { d1: division(1, [slot(RIFLE, 20)]) }, bArmy: { rs: { b1: [slot(RIFLE, 50)], b2: [] } }, more: { 'caForces/nB/bas/b2': base(L[12], 1, { nm: 'Camp Briar', at: 5 }), 'nations/nC': nationDoc({ name: 'Corvin' }) } });
  const m = await depart(db, to, g), r = await run(db, m.end), sg = get(db, `caHex/${REG}_${HEX}`).sg; assert.equal(r.ev[0].r.siege, sg.end, 'besieged, though no land can pass');
  const v = await run(db, sg.end), o = v.ev.find(e => e.k === 'siege').r; assert.equal(o.over, 'fell', JSON.stringify(v.ev)); assert.equal(o.land, 'full');
  const S = battles(db), gone = S.reduce((t, b) => t + b.lost.d.reduce((n, x) => n + x.c, 0), 0) + o.fell; assert.equal(gone, 5, 'of 87, 22 may be: 5 more in all'); assert.equal(o.sv, 50 - o.fell);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 65); const A = get(db, 'caForces/nB'); assert.deepEqual(Object.keys(A.rs), ['b2']); assert.deepEqual([A.rs.b2[0].u, A.rs.b2[0].bt], [{ 1: o.sv }, o.sv], 'saved, and battered');
  assert.deepEqual([mar(db, m.id).ls, get(db, `caHex/${REG}_${HEX}`).ps, get(db, 'caForces/nB/bas/b1')], ['full', false, undefined]); assert.equal(Object.keys(cap(db).h).length, 28);
  /* the rule on its own: nowhere to go, or no room */
  const L0 = { divs: {}, bases: ['b1', 'b2'], rs: { b1: [slot(RIFLE, 10)], b2: [] } }, go = (near, left) => baseGone(L0, { b: 'b1', near, lim: {}, at: NOW, left });
  assert.deepEqual([go(['b2'], 4).fell, go(['b2'], 4).saved, go(['b2'], 4).L.rs.b2[0].bt], [[{ m: RIFLE, mk: 1, c: 4 }], 6, 6]); assert.deepEqual([go([], 4).saved, go([], 4).L.rs], [6, { b2: [] }]); assert.deepEqual([go(['b2']).fell[0].c, go(['b2']).saved], [10, 0], 'no limit: all of it');
});

test('today’s attack: refused on land that cannot pass, counted when it is won; nothing read of it where the part is off', async () => {
  const db = world({ day: lostHexes(28, NOW - H) }), ask = (d, o = {}) => d.runTransaction(tx => CP.capAttack(tx, d, { u: 'nA', o: 'nB', c: LAND, reg: REG, parts: OFF, vals: VALS, now: NOW, ...o }));
  assert.equal((await ask(db)).until, NOW - H + C.LAND_MS); const free = world({ day: lostHexes(3, NOW - H) }), a = await ask(free); assert.equal(a.until, 0);
  await free.runTransaction(async tx => CP.capTook(tx, free, a, { u: 'nA', o: 'nB', c: LAND, now: NOW })); assert.deepEqual(cap(free).h[LAND], { t: NOW, u: 'nA' }); assert.equal(C.landLost(cap(free), NOW), 4);
  const mine = world({ day: lostHexes(28, NOW - H), dayA: { h: { [LAND]: { t: NOW - 5, u: 'nB' } } } }), b = await ask(mine); assert.equal(b.until, 0); await mine.runTransaction(async tx => CP.capTook(tx, mine, b, { u: 'nA', o: 'nB', c: LAND, now: NOW })); assert.deepEqual([cap(mine, 'nA').h, Object.keys(cap(mine).h).length], [{}, 28]);
  /* a real region: nothing at all while ca1 is off, the same once it is on */
  const real = world({ day: lostHexes(28, NOW - H), reg: 'meridian' }); assert.equal(await ask({ ...real, runTransaction: f => f({ getAll: () => { throw new Error('read'); }, get: () => { throw new Error('read'); } }) }, { reg: 'meridian' }), null);
  assert.ok((await ask(real, { reg: 'meridian', parts: ON })).until > NOW); await assert.rejects(real.runTransaction(async tx => CP.capTook(tx, real, { reg: 'meridian', parts: OFF, a: null, b: null }, { u: 'nA', o: 'nB', c: 1, now: NOW })), e => code(e) === 'ca_off');
  const src = read('functions/index.js'); assert.match(src, /if \(land && land\.until\) return \{ ok: false, why: 'full', next: land\.until - now \};/); assert.match(src, /if \(took && land\) capTook\(tx, db, land, \{ u: uid, o: d, c, now \}\);/);
});

/* ── the power gap ── */
const DAY = 86400000, PN = 1_800_000_000_000;
test('the power gap: whoever attacks a nation already is added to the next one; whom it attacked itself, and computer nations, are not', async () => {
  const G = P.protectCfg(VALS), side = (pop, power, more = {}) => ({ pop, power, sf: 0, stage: 'active', ...more }), b = side(20e6, 100);
  assert.equal(P.protectAll(side(30e6, 100), b, [], G, PN), ''); assert.equal(P.protectAll(side(30e6, 100), b, [side(31e6, 10)], G, PN), 'peopleAll'); assert.equal(P.protectAll(side(20e6, 150), b, [side(20e6, 151)], G, PN), 'powerAll');
  assert.equal(P.protectAll(side(60e6, 100), b, [side(1, 1)], G, PN), 'people', 'its own reason first'); assert.equal(P.protectAll(side(30e6, null), b, [side(20e6, 500)], G, PN), '', 'an index not known yet decides nothing');
  assert.equal(P.protectAll(side(30e6, 900), side(20e6, 100, { stage: 'quiet' }), [side(90e6, 900)], G, PN), '', 'a nation that has quit');
  const nation = (nm, pop, wars = {}) => ({ reg: REG, name: nm, pop, army: 1, ts: { toMillis: () => PN - 60000 }, j: JSON.stringify({ name: nm, pop, popAt: PN, pk: pop, wars }) }), force = u => ({ ['caLedger/' + u]: ledger({ [TANK]: 10 }), ['caForces/' + u]: { div: {}, rs: {}, rv: 1, reg: REG, v: 1, t: 0 }, ['caPublic/' + u]: { v: 1, t: 1, reg: REG, bases: [] } });
  const war = (a, d, more = {}) => ({ [`caWars/${a}~${d}`]: { reg: REG, a, d, st: 'war', x: PN + DAY, ...more } });
  const w = more => fakeDb({ 'nations/nA': nation('Ardent', 30), 'nations/nB': nation('Brask', 20), 'nations/nC': nation('Corvin', 31), ...force('nA'), ...force('nB'), ...force('nC'), ...more });
  const judge = db => db.runTransaction(tx => P.judged(tx, db, { uid: 'nA', d: 'nB', reg: REG, vals: VALS, now: PN }));
  assert.equal((await judge(w())).why, ''); const v = await judge(w(war('nC', 'nB'))); assert.deepEqual([v.why, /already: with you, its attackers would have 3 times its people/.test(v.say)], ['peopleAll', true]); assert.equal(P.DECLARE_CODE[v.why], 'ca_war_small');
  for (const [n, m] of [['it began that one itself', war('nB', 'nC')], ['over', war('nC', 'nB', { st: 'peace' })], ['its time is up', war('nC', 'nB', { x: PN - 1 })], ['a computer nation', war('npc-3', 'nB', { npc: true })], ['its own', war('nA', 'nB')], ['elsewhere', war('nC', 'nB', { reg: 'meridian' })]]) assert.equal((await judge(w(m))).why, '', n);
  /* the page is told the same, both ways */
  const ask = db => db.runTransaction(tx => P.powerAnswer(tx, db, { uid: 'nA', foe: 'nB', reg: REG, parts: OFF, vals: VALS, now: PN })); const x = (await ask(w(war('nC', 'nB')))).vs; assert.deepEqual([x.out.why, x.in.why], ['peopleAll', '']);
  assert.equal((await ask(w(war('nC', 'nA')))).vs.in.why, '', '51 of 30: under three times'); assert.match(read('functions/ca-march.js'), /\/\^\(people\|power\)\/\.test\(B\.why\) \? 'ca_mar_small' : 'ca_mar_new'/);
});

/* ── the balance simulation ── */
test('two attackers on one victim: a promise of the simulation, broken as soon as a cap is not held', () => {
  const B = balanceCfg(k => CONF.vals[k]), T = BALANCE.two, A = { name: 'x', brigades: 120 }, D = { name: 'y', brigades: 60 }, k = PROMISES.find(p => p.k === 'two'); assert.deepEqual(B.missing, []); assert.ok(k); assert.match(k.text, /two nations that attack a third together, 60 times each/);
  /* attackers that always win, and take a third of whoever defends */
  const cfg = { ...B.cfg, loss: { ...B.cfg.loss, lose: [0.3, 0.3] } }, fight = (a, d, w, c) => ({ p: 1 - 1e-12, att: 1, def: 1 }), r = twoOnOne(A, A, D, cfg, { attacks: T.attacks, fight });
  assert.equal(r.hexes, 28); assert.equal(r.held, 28); assert.ok(r.lost <= Math.ceil(r.units * 0.25), JSON.stringify(r)); assert.ok(r.fought === 28, 'the others are not fought'); assert.ok(r.left >= 0.6 - 1e-9);
  const open = twoOnOne(A, A, D, { ...cfg, caps: { 'caps.weak': 0.2 } }, { attacks: T.attacks, fight }); assert.ok(open.hexes === 120 && open.lost > r.lost, 'without the limits it would lose more: ' + JSON.stringify(open));
});

/* ── the page ── */
test('the page’s copy of the rules is the server’s: node tools/ca-cap-lazy.mjs', () => {
  assert.equal(readCopy(OUT), current()); const w = {}; vm.runInNewContext(current(), { window: w }); const X = w.EdictumLazy.cacapcore({}), day = lostHexes(28, NOW - H);
  assert.equal(X.landFull(day, VALS, NOW), C.landFull(day, VALS, NOW)); assert.deepEqual(Object.keys(X).sort(), Object.keys(C).sort());
});

const PART = read('game/parts/js/2027-01-06-ca-caps.js');
function page({ on = true, wars = {}, vals = VALS } = {}) {
  const X = { drawn: 0, open: [], shut: 0, take: null }, box = { window: { EDICTUM_PROBE: () => {} }, console, Map, Set, Object, Date, Number, JSON, S: { nation: { name: 'Valoria' }, uid: 'me', view: 'nation', mode: 'world', db: { doc: p => ({ as: n => ({ onSnapshot: f => { X.open.push([p, n]); X.take = f; return () => { X.shut++; }; } }) }) } },
    REG: { id: 'forbidden' }, OBS: false, PV: null, LZ_API: {}, caHere: () => on, caCfg: k => vals[k], shell: () => 'page', quietRender: () => { X.drawn++; }, lzLoad: async n => { X.asked = n; }, lzMod: n => (n === 'cacapcore' ? C : null), regMs: x => x / 4, fmtWait: ms => Math.round(ms / 60000) + ' min',
    myId: () => 'me', NPC_SET: new Set(['npc-1']), wrWarsOf: id => (wars[id] || []).map(([o]) => ({ id: o })), pairWar: (a, b) => { const x = (wars[a] || []).find(([o]) => o === b) || (wars[b] || []).find(([o]) => o === a); return x ? { war: true, agg: x[1] } : { war: false }; } };
  vm.createContext(box); vm.runInContext(PART + '\nObject.assign(this,{CPS,cpsNow,cpsGang,cpsFullSay,cpsFollow});this.sh=()=>shell();', box); return Object.assign(X, { box });
}
test('the page follows the nation’s own count only while its War Room is open, and nothing where the part is off', async () => {
  const X = page(); assert.equal(X.box.sh(), 'page'); assert.deepEqual(X.open, []); X.box.S.view = 'war'; X.box.sh(); X.box.sh(); assert.deepEqual(X.open, [['caForces/me/cap/day', 'ca.cap-day']]); assert.equal(X.box.cpsNow(), null, 'not until it is here');
  X.take({ exists: false }); assert.deepEqual(J(X.box.cpsNow().day), {}); X.take({ exists: true, data: () => ({ reg: 'forbidden', u: [{ t: 1, c: 2 }] }) }); assert.deepEqual([J(X.box.cpsNow().day.u), X.box.cpsNow().win, X.box.cpsNow().V['caps.land']], [[{ t: 1, c: 2 }], C.UNITS_MS / 4, 28]); await 0; assert.ok(X.drawn >= 2);
  X.take({ exists: true, data: () => ({ reg: 'meridian', u: [{ t: 1, c: 2 }] }) }); assert.deepEqual(J(X.box.cpsNow().day), {}, 'another region’s'); X.box.S.view = 'map'; X.box.sh(); assert.deepEqual([X.shut, X.box.CPS.day], [1, null]);
  const off = page({ on: false }); off.box.S.view = 'war'; off.box.sh(); assert.deepEqual([off.open, off.box.cpsGang('foe')], [[], 1]); assert.match(read('docs/initium-maxima/listeners.md'), /\| ca\.cap-day \| ca \|/);
});

test('weariness: an attacker tires 25% faster for each other nation that attacks the same one; the one attacked does not', () => {
  const g = wars => page({ wars }).box.cpsGang('foe'); assert.equal(g({ foe: [['me', 'me']] }), 1); assert.equal(g({ foe: [['me', 'me'], ['x', 'x'], ['y', 'y']] }), 1.5); assert.equal(g({ foe: [['me', 'me'], ['x', 'foe'], ['npc-1', 'npc-1']] }), 1, 'one it attacked itself, or a computer nation');
  assert.equal(g({ foe: [['me', 'foe'], ['x', 'x']] }), 1, 'the nation attacked'); assert.equal(page({ wars: { foe: [['me', 'me'], ['x', 'x']] }, vals: {} }).box.cpsGang('foe'), 1, 'no number');
  assert.match(page().box.cpsFullSay('Brask', 120 * 60000), /^Brask has lost as much land as it can in 21 hours, to all its enemies together\. You can attack its land again in 120 min\. Your army lost no readiness\.$/);
  const src = gameSource(); assert.match(src, /x\+=v\*\(mine\?cundTimes\(w\.id\)\*\(typeof cpsGang==='function'\?cpsGang\(w\.id\):1\):1\);/); assert.match(src, /Others attack it too<\/span>/); assert.match(src, /why==='full'\?cpsFullSay\(en\.n\.name,Number\(res\.next\)\|\|0\):/);
});

test('dark: the count is in the owner’s own documents, which only the server writes; the docs say what is where', () => {
  const rules = read('firestore.rules'), i = rules.indexOf('match /caForces/{uid} {'); assert.ok(i > 0); assert.doesNotMatch(rules.slice(i, i + 900), /allow (write|create|update|delete): if (?!false)/);
  const doc = read('docs/ca-caps.md'); for (const k of ['functions/ca-cap-core.js', 'functions/ca-cap.js', 'caForces/{uid}/cap/day', 'game/lazy/cacapcore.js', '2027-01-06-ca-caps.js', ...Object.values(C.CAP_CFG)]) assert.ok(doc.includes(k), k);
  for (const f of ['ca-losses', 'ca-power', 'ca-marches', 'ca-sieges', 'ca-refits', 'ca-battle-report', 'ca-divisions', 'ca-war-room', 'game-source']) assert.ok(read(`docs/${f}.md`).includes('ca-caps.md'), f);
});

// Losses, wounded and experience (functions/ca-loss-core.js and the arrive handler in functions/ca-march-due.js;
// docs/ca-losses.md; #830; ideas 465, 473, 88, 8 and 392 in the private design document). This checks that:
//   - the loss curve follows the odds: a winner loses 3% at even odds down to 1% at 90%, a loser more the surer the winner
//     was; against the Home Guard very little, whoever wins, and nothing of the Home Guard's own;
//   - losses are whole units, what is left over carried to the next battle: over a campaign a small battalion pays the same
//     share as a large one; the winner keeps a unit; self-defence spares its share;
//   - crews: wounded or killed, every soldier counted once, fewer dead with a Field Hospital; the wounded healed after a
//     while and never against the pool; the dead off the pool, their places filling again;
//   - experience: gained by both sides by the odds, half for the loser, a quarter against the Home Guard; losing half of the
//     peak costs a band, and each half of that another; battles go past Veteran, to Legendary at most;
//   - in the resolver, on a stand-in database with real ledgers: both sides' battalions, wounded, killed and experience, the
//     defender offline, its own base's hospital; a second battle on top of the first; two battalions of one model each
//     their own losses;
//   - the page: a battalion's wounded and its way to the next band, a division's last battle, the pool less the dead.
// In the browser: test/ca-hold-e2e.mjs. The campaign's cost: test/ca-balance.test.mjs.   node --test test/ca-losses.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';
import { fakeDb } from './ca-fake-db.mjs';
import * as X from '../functions/ca-loss-core.js';
import * as K from '../functions/ca-crew-core.js';
import * as D from '../functions/ca-div-core.js';
import * as FT from '../functions/ca-fight.js';
import * as MS from '../functions/ca-march.js';
import * as MC from '../functions/ca-march-core.js';
import { resolveRun } from '../functions/ca-resolver.js';
import { ledgerCount, ledgerEmpty, ledgerNext } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);
const VALS = Object.fromEntries(Object.entries(SCHEMA.entries).map(([k, e]) => [k, e.def]));
const { cfg: L, missing } = X.lossCfg(k => VALS[k]);
const HOUR = 3600000, DAY = 24 * HOUR, RIFLE = 'boltRifle', TANK = 'landship';
const unit = (i, branch, m, count, o = {}) => ({ i, branch, tier: 1, m, mk: 1, count, ...o });

/* ── the rules ── */
test('the numbers: every one in the config with a default, in range; one that cannot be read is named', () => {
  assert.deepEqual(missing, []);
  for (const k of X.LOSS_KEYS) assert.deepEqual([SCHEMA.entries[k].part, SCHEMA.entries[k].issue], ['ca1', 830], k);
  assert.deepEqual(L.win, [0.03, 0.01], 'the winner: 3% at even odds, 1% when sure');
  assert.ok(L.lose[0] > L.win[0] && L.lose[1] > L.lose[0], 'the loser more, and more the surer the winner was');
  assert.ok(L.guard[0] <= L.win[1], 'the Home Guard costs less than the surest win');
  for (const [k, v] of [['loss.win', [0.03]], ['loss.lose', 0.1], ['loss.guard', [0, 2]], ['loss.wounded', -1], ['loss.heal', 0], ['exp.battle', undefined]])
    assert.deepEqual(X.lossCfg(x => (x === k ? v : VALS[x])).missing, [k]);
  assert.ok(FT.fightCfg({ ...VALS, ...STAND_IN, 'loss.win': undefined }).missing.includes('loss.win'), 'a battle waits for them');
});

test('the loss curve: by the odds, for both sides, on a straight line from even odds to 90%', () => {
  const r = (p, win, hg) => X.lossRates(L, p, win, hg);
  close(r(0.5, true).att, 0.03); close(r(0.7, true).att, 0.02, 'half way'); close(r(0.9, true).att, 0.01); close(r(0.95, true).att, 0.01, 'no less beyond');
  close(r(0.2, true).att, 0.03, 'won against the odds: no more than at even odds');
  close(r(0.5, true).def, L.lose[0]); close(r(0.9, true).def, L.lose[1]); close(r(0.7, true).def, (L.lose[0] + L.lose[1]) / 2);
  /* the same from the defender's side */
  for (const p of [0.05, 0.3, 0.5, 0.62, 0.95]) {
    const a = r(p, false), b = r(1 - p, true);
    close(a.def, b.att, 'the defender won at 1 − p'); close(a.att, b.def);
  }
  /* the surer the win, the cheaper for the winner and the dearer for the loser; the winner always 1 to 3% */
  for (let p = 0.05; p < 0.95; p += 0.01) {
    const a = r(p, true), b = r(p + 0.01, true);
    assert.ok(b.att <= a.att + 1e-12 && b.def >= a.def - 1e-12 && a.att >= 0.01 - 1e-12 && a.att <= 0.03 + 1e-12 && a.def > a.att, String(p));
  }
  /* the Home Guard: its own low rates by the attacker's odds, whoever wins, and nothing of its own */
  for (const win of [true, false]) { close(r(0.5, win, true).att, L.guard[0]); close(r(0.9, win, true).att, L.guard[1]); assert.equal(r(0.6, win, true).def, 0); }
});

test('whole units, the rest carried: a first battle rounds to the nearest, a campaign pays the exact share, small or large', () => {
  const at = (n, rate, o) => X.lossesOf([unit(0, 'infantry', RIFLE, n)], rate, { div: 'd1', ...o });
  assert.deepEqual(at(200, 0.1), { lost: [{ div: 'd1', i: 0, m: RIFLE, mk: 1, c: 20 }], lc: 0.5 });
  assert.deepEqual([at(3, 0.1).lost, at(15, 0.1).lost[0].c, at(15, 0.1).lc], [[], 2, 0], '0.3 rounds to none, 1.5 to 2');
  close(at(3, 0.1).lc, 0.8, 'the 0.3 is owed');
  assert.deepEqual([X.carryOf(undefined), X.carryOf(0), X.carryOf(0.25), X.carryOf(1), X.carryOf('x')], [0.5, 0, 0.25, 0.5, 0.5]);
  /* 100 battles at 1%, the units made good each time: 4 units lose 4, 400 lose 400 */
  for (const n of [4, 9, 60, 400]) {
    let lc, all = 0;
    for (let k = 0; k < 100; k++) { const r = at(n, 0.01, { lc }); all += r.lost.reduce((t, x) => t + x.c, 0); lc = r.lc; }
    assert.equal(all, n, `${n} units`);
  }
  /* several battalions: each its share rounded up or down, the division its whole */
  const us = [unit(0, 'infantry', RIFLE, 33), unit(0, 'infantry', RIFLE, 10, { mk: 2 }), unit(1, 'infantry', RIFLE, 47), unit(2, 'tanks', TANK, 12)];
  for (const rate of [0.01, 0.04, 0.13]) for (const lc of [0, 0.2, 0.5, 0.99]) {
    const r = X.lossesOf(us, rate, { div: 'd', lc }), sum = r.lost.reduce((t, x) => t + x.c, 0);
    us.forEach(u => { const x = r.lost.find(y => y.i === u.i && y.mk === u.mk), c = x ? x.c : 0; assert.ok(Math.abs(c - u.count * rate) < 1, `${u.i}/${u.mk} at ${rate}: ${c}`); });
    close(sum + r.lc, lc + 102 * rate, 'nothing gained or lost by rounding');
  }
  /* the winner keeps a unit: it holds the hex; a loser may lose its last */
  assert.deepEqual(at(1, 0.03, { lc: 0.99, keep: true }).lost, []);
  assert.equal(at(1, 0.03, { lc: 0.99 }).lost[0].c, 1);
  assert.deepEqual(X.lossesOf([unit(0, 'infantry', RIFLE, 2), unit(1, 'tanks', TANK, 1)], 1, { div: 'd', lc: 0, keep: true }).lost.map(x => x.c), [2]);
  assert.deepEqual([X.lossesOf([], 0.1, {}), X.lossesOf(null, 0.1, {})], [{ lost: [], lc: 0.5 }, { lost: [], lc: 0.5 }]);
});

test('self-defence spares a battalion its share, before rounding (#815)', () => {
  const V = { ...VALS, 'section.losses': [0.1, 0.2, 0.3, 0.4, 0.5] }, us = sd => [unit(0, 'tanks', TANK, 200, sd ? { sd } : {})];
  const n = (sd, vals = V) => X.lossesOf(us(sd), 0.1, { vals, div: 'd' }).lost[0].c;
  assert.deepEqual([n(0), n(1), n(3), n(5)], [20, 18, 14, 10]);
  assert.equal(n(5, { ...VALS, 'section.losses': undefined }), 20, 'nothing while its numbers are unset');
});

test('crews: every soldier of a lost unit wounded or killed; a Field Hospital makes the dead fewer', () => {
  const us = [unit(0, 'infantry', RIFLE, 60), unit(1, 'tanks', TANK, 40)], lost = [{ div: 'd', i: 0, m: RIFLE, mk: 1, c: 5 }, { div: 'd', i: 1, m: TANK, mk: 1, c: 2 }];
  const T = X.tollOf(us, lost, { vals: VALS, L });
  assert.deepEqual(T, { by: { 0: { n: 60, c: 5, k: 1600, w: 2400 }, 1: { n: 40, c: 2, k: 160, w: 240 } }, c: 7, k: 1760, w: 2640 }, '5 squads of 800 and 2 tanks of 200: 6 in 10 wounded');
  VALS['bb.save'].forEach((save, i) => {
    const H = X.tollOf(us, lost, { vals: VALS, L, save });
    assert.equal(H.k + H.w, 4400, 'every soldier once'); close(H.k, Math.round(4000 * 0.4 * (1 - save)) + Math.round(400 * 0.4 * (1 - save)), `level ${i + 1}`);
    assert.ok(H.k < T.k);
  });
  assert.deepEqual(X.tollOf(us, [], { vals: VALS, L }).by[0], { n: 60, c: 0, k: 0, w: 0 }, 'a battalion that fought and lost none is listed: it learns too');
});

test('experience: by the odds, for both sides; the loser half, the Home Guard a quarter', () => {
  close(X.xpGain(L, 0.5, true), 0.1, 'a tenth of a band at even odds'); close(X.xpGain(L, 0.5, false), 0.05);
  close(X.xpGain(L, 0.95, true), 0.01, 'next to nothing in a sure win'); close(X.xpGain(L, 0.1, true), 0.18, 'nearly twice against the odds');
  close(X.xpGain(L, 0.5, true, true), 0.025, 'against the Home Guard');
  let was = Infinity; for (let p = 0.05; p <= 0.95; p += 0.05) { const g = X.xpGain(L, p, true); assert.ok(g < was && g >= 0); was = g; }
  /* an even war: ten battles won a band, forty to Legendary, and never past it */
  let sl = { m: RIFLE, x: 0, pk: 60, u: { 1: 60 }, wc: 0 }; const T = { n: 60, c: 0, k: 0, w: 0 }, seen = [];
  for (let k = 1; k <= 50; k++) { sl = X.slotAfter(sl, T, { gain: X.xpGain(L, 0.5, true), at: 1, heal: 1 }); if (k % 10 === 0) seen.push(sl.x); }
  assert.deepEqual(seen, [1, 2, 3, 4, 4], 'past Veteran in battle, Legendary at most');
});

test('losing half of its peak costs a battalion a band, and each half of that another (idea 8)', () => {
  const after = (n, c, x, pk = 100) => X.slotAfter({ m: RIFLE, x, pk, u: { 1: n - c }, wc: 0 }, { n, c, k: 0, w: 0 }, { gain: 0, at: 0, heal: 1 }).x;
  assert.deepEqual([after(100, 49, 3), after(100, 50, 3), after(60, 9, 3), after(60, 10, 3)], [3, 2, 3, 2], 'at half of the 100 it held at most');
  assert.equal(after(50, 10, 3), 3, 'already at half: not again'); assert.equal(after(30, 5, 3), 2, 'a quarter: again');
  assert.equal(after(100, 80, 3), 1, 'to a fifth in one battle: two bands'); assert.equal(after(100, 60, 0.4), 0, 'Green at least');
  assert.equal(after(55, 10, 3, 0), 3, 'a peak never kept: what it held before the battle');
  /* made good, it can fall again; the gain comes on top */
  assert.equal(X.slotAfter({ m: RIFLE, x: 2, pk: 100, u: { 1: 45 }, wc: 0 }, { n: 60, c: 15, k: 0, w: 0 }, { gain: 0.1, at: 0, heal: 1 }).x, 1.1);
});

test('the wounded: they lie a while in their battalion, move with it, and are healed; the dead come off the pool and fade', () => {
  const at = 1000, sl = X.slotAfter({ m: RIFLE, x: 0, pk: 60, u: { 1: 55 }, wc: 0 }, { n: 60, c: 5, k: 1600, w: 2400 }, { gain: 0, at, heal: 500 });
  assert.deepEqual([sl.wc, sl.wh, K.woundedAt(sl, 1499), K.woundedAt(sl, 1500), K.woundedAt(sl)], [2400, 1500, 2400, 0, 2400]);
  /* a second battle before they are healed adds to them, after it they are gone; one that wounds nobody leaves them lying */
  const t = { n: 55, c: 1, k: 320, w: 480 };
  assert.deepEqual([X.slotAfter(sl, t, { at: 1400, heal: 500 }).wc, X.slotAfter(sl, t, { at: 1600, heal: 500 }).wc], [2880, 480]);
  const calm = X.slotAfter(sl, { n: 55, c: 0, k: 0, w: 0 }, { at: 1400, heal: 500 }); assert.deepEqual([calm.wc, calm.wh], [2400, 1500]);
  assert.ok(!('wh' in X.slotAfter(sl, { n: 55, c: 0, k: 0, w: 0 }, { at: 1600, heal: 500 })), 'healed: nothing kept');
  /* the army record keeps them, and what the division owes, through a change of divisions */
  const BASES = [{ id: 'B1', at: 0 }], LIM = { cat: { [RIFLE]: { branch: 'infantry', tier: 1 } }, slots: 4, cap: { infantry: 60 }, divs: { B1: 2 } };
  const A = { div: { D1: { b: 'B1', n: 1, at: 0, lc: 0.25, s: [sl] } }, rs: {} }, lay = a => D.layoutOf({ [RIFLE]: { 1: 55 } }, a, BASES);
  const rec = D.layoutRecord(lay(A)); assert.deepEqual(J(rec.div.D1), J({ b: 'B1', n: 1, at: 0, lc: 0.25, s: [sl] }));
  for (const lc of [-1, 1, 'x']) assert.ok(!('lc' in D.layoutRecord(lay({ div: { D1: { ...A.div.D1, lc } } })).div.D1), String(lc));
  assert.ok(!('wh' in D.slotOf({ ...sl, wc: 0 })), 'no time without wounded');
  const some = D.divMove(lay(A), { from: { d: 'D1', i: 0 }, to: { b: 'B1' }, u: { 1: 5 } }, LIM);
  assert.deepEqual([some.divs.D1.s[0].wc, some.rs.B1[0].wc], [2400, 0], 'they stay with what is left');
  const all = D.divDisband(lay(A), { d: 'D1' }); assert.deepEqual([all.rs.B1[0].wc, all.rs.B1[0].wh], [2400, 1500], 'or go with the whole battalion');
  /* joined by others: all of them, until the last is healed */
  const two = D.divDisband(D.layoutOf({ [RIFLE]: { 1: 65 } }, { ...A, rs: { B1: [{ m: RIFLE, x: 0, pk: 10, u: { 1: 10 }, wc: 100, wh: 1900 }] } }, BASES), { d: 'D1' });
  assert.deepEqual([two.rs.B1[0].wc, two.rs.B1[0].wh], [2500, 1900]);
  /* soldiers counted with the wounded apart, until they are healed */
  const men = now => K.armySoldiers(VALS, LIM.cat, lay(A), now); assert.deepEqual([men(1400).soldiers, men(1400).wounded, men(1500).wounded, men().wounded], [44000, 2400, 0, 2400]);
  /* the dead: half as many every h ms, more added on top, whole soldiers */
  const kd = K.deadAdd(null, 1600, 0, 100);
  assert.deepEqual([kd, K.deadAt(kd, 0), K.deadAt(kd, 100), K.deadAt(kd, 300), K.deadAt(kd, -50)], [{ n: 1600, t: 0, h: 100 }, 1600, 800, 200, 1600]);
  assert.deepEqual(K.deadAdd(kd, 50, 100, 100), { n: 850, t: 100, h: 100 }); assert.equal(K.deadAdd(null, 0, 0, 100), null);
  for (const bad of [null, {}, { n: -1, t: 0, h: 1 }, { n: 5, t: 0, h: 0 }, 7]) assert.equal(K.deadAt(bad, 10), 0);
  assert.equal(K.poolOf(VALS, { people: 20e6, fight: 0.325, dead: 1600.4 }), 65000 - 1600); assert.equal(K.poolOf(VALS, { people: 1e5, fight: 0.3, dead: 9999 }), 0, 'never below none');
});

/* ── in the resolver ── */
const REG = 'forbidden', NOW = 1_700_864_000_000, MIN = 60000, OFF = caPartsOf(null);
const CONF = { v: 9, vals: { ...VALS, ...STAND_IN } };
const M = MS.regionMap(REG), KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey;
const LOWS = (() => { for (let r = 1; r < M.rows - 1; r++) for (let c = 1; c < M.cols - 4; c++) { const h = [0, 1, 2, 3].map(i => r * M.cols + c + i); if (h.every(x => M.land[x] && FT.groundAt(REG, x).terrain === 'lowland' && !FT.groundAt(REG, x).forest)) return h; } throw new Error('no lowland'); })();
const [ABASE, TO, BBASE, TO2] = LOWS;
const ledger = units => (Object.keys(units).length ? ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: 1, o: 'test' }).head : ledgerEmpty());
const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
const division = (n, s, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s, ...more });
const nation = (rec, army) => ({ reg: REG, j: JSON.stringify({ pop: 20, ...rec }), army });
function world({ aS = [slot(TANK, 60)], bS = [slot(RIFLE, 100, 2), slot(RIFLE, 100)], bBase = {}, aBase = {}, bArmy = 1, bDiv = {} } = {}) {
  const count = S => S.reduce((t, x) => ({ ...t, [x.m]: (t[x.m] || 0) + x.u[1] }), {});
  return fakeDb({
    'nations/nA': nation({ name: 'Ardent', wars: { nB: { t: NOW - DAY, g: 'c' } } }, 1), 'nations/nB': nation({ name: 'Brask' }, bArmy),
    'caLedger/nA': ledger(count(aS)), 'caLedger/nB': ledger(count(bS)),
    'caForces/nA': { div: { d1: division(1, aS, { mr: 'm1' }) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0 },
    'caForces/nB': { div: bS.length ? { d1: division(1, bS, bDiv) } : {}, rs: {}, rv: 7, reg: REG, v: 1, t: 0 },
    'caForces/nA/bas/b1': { reg: REG, c: ABASE, lv: 1, at: 0, ...aBase }, 'caForces/nB/bas/b1': { reg: REG, c: BBASE, lv: 1, at: 0, ...bBase },
  });
}
function attack(db, { id = 'm1', to = TO, end = NOW } = {}) {
  const h = [ABASE, to], at = [end - 20 * MIN, end];
  db.store.set(`caForces/nA/mar/${id}`, { reg: REG, div: 'd1', b: 'b1', h, g: 'oe', at, end, st: 'go', k: 'at', to, fo: 'nB', pt: 1, cs: true, due: 'e' + id, sea: false, cv: 9, v: 1, t: at[0] });
  db.store.set('caDue/e' + id, { reg: REG, k: 'arrive', at: end, dep: at[0], t: at[0], u: 'nA', x: id, d: { h } });
}
const run = (db, now, roll) => resolveRun(db, REG, { now, by: 'test', parts: OFF, conf: CONF, dice: () => roll, key: KEY });
const get = (db, p) => db.store.get(p), battle = (db, x) => [...db.store].filter(([p, d]) => p.startsWith('caBattles/') && d.x === x).map(([, d]) => d)[0];

test('a battle at arrival: units, crews and experience on both sides, the defender offline; each battalion its own losses', async () => {
  const db = world(); attack(db);
  const r = await run(db, NOW, 0), B = battle(db, 'm1'), A = get(db, 'caForces/nA'), F = get(db, 'caForces/nB');
  assert.equal(r.ev[0].r.win, true); assert.ok(B.p > 0.05 && B.p < 0.95, String(B.p));
  const rate = X.lossRates(L, B.p, true);
  /* the loser: two battalions of one model, each its own share, sealed under one entry of the ledger */
  const want = X.lossesOf([unit(0, 'infantry', RIFLE, 100), unit(1, 'infantry', RIFLE, 100)], rate.def, { vals: VALS, div: 'd1' }), n = want.lost.map(x => x.c);
  assert.deepEqual(B.lost.d, want.lost); assert.equal(n.length, 2); assert.ok(Math.abs(n[0] - n[1]) <= 1);
  assert.deepEqual(F.div.d1.s.map(s => s.u[1]), [100 - n[0], 100 - n[1]]); assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 200 - n[0] - n[1]);
  assert.equal(F.div.d1.lc, want.lc, 'what it still owes');
  /* its crews: 800 a squad, 4 in 10 killed; the wounded lie a day on the region's clock */
  const k = n.map(c => Math.round(c * 800 * 0.4)), w = n.map((c, i) => c * 800 - k[i]);
  assert.deepEqual(F.div.d1.s.map(s => [s.wc, s.wh]), w.map(x => [x, NOW + regionMs(REG, DAY)]));
  assert.deepEqual([B.men.d, F.kd], [{ k: k[0] + k[1], w: w[0] + w[1] }, { n: k[0] + k[1], t: NOW, h: regionMs(REG, 12 * DAY) }]);
  /* experience, each on top of its own: the loser half of what the odds give */
  const gain = X.xpGain(L, 1 - B.p, false); assert.ok(gain > 0); assert.equal(B.xp.d, gain);
  assert.deepEqual(F.div.d1.s.map(s => s.x), [Math.round((2 + gain) * 1000) / 1000, gain]);
  assert.deepEqual([F.rv, F.div.d1.df, F.div.d1.n], [8, NOW, 1], 'one revision for all of it');
  /* the winner: its own, and its page told on the march */
  const la = X.lossesOf([unit(0, 'tanks', TANK, 60)], rate.att, { vals: VALS, div: 'd1', keep: true }), c = la.lost[0].c, a = A.div.d1, m = get(db, 'caForces/nA/mar/m1');
  assert.deepEqual([a.s[0].u[1], a.lc, a.s[0].x, a.c.m], [60 - c, la.lc, X.xpGain(L, B.p, true), 2]);
  assert.deepEqual({ lu: m.lu, lk: m.lk, lw: m.lw, xg: m.xg }, { lu: c, lk: B.men.a.k, lw: B.men.a.w, xg: B.xp.a }); assert.equal(m.lk + m.lw, c * 200);
  /* a seal a side; nothing of the crews in the ledger */
  assert.equal(get(db, 'caLedger/nB/p/0').e.filter(e => e.k === 'lose').length, 1);
});

test('a second battle meets the first one’s: what is owed, the wounded, the dead and the experience add up', async () => {
  const db = world(); attack(db); await run(db, NOW, 0.999999);
  const F1 = J(get(db, 'caForces/nB')), A1 = J(get(db, 'caForces/nA')), later = NOW + regionMs(REG, 2 * HOUR);
  assert.equal(battle(db, 'm1').win, false); assert.equal(F1.div.d1.c.m, 2, 'the defence won: its commander’s merit too');
  db.store.set('caForces/nA', { ...A1, div: { d1: { ...A1.div.d1, mr: 'm2' } } }); db.store.delete('caDue/' + get(db, 'caForces/nA/mar/m1').due);
  attack(db, { id: 'm2', to: TO2, end: later }); await run(db, later, 0.999999);
  const B = battle(db, 'm2'), F = get(db, 'caForces/nB'), A = get(db, 'caForces/nA'), rate = X.lossRates(L, B.p, false);
  const wd = X.lossesOf(F1.div.d1.s.map((s, i) => unit(i, 'infantry', RIFLE, s.u[1])), rate.def, { vals: VALS, div: 'd1', lc: F1.div.d1.lc, keep: true });
  assert.deepEqual([B.lost.d, F.div.d1.lc], [wd.lost, wd.lc]);
  const wa = X.lossesOf([unit(0, 'tanks', TANK, A1.div.d1.s[0].u[1])], rate.att, { vals: VALS, div: 'd1', lc: A1.div.d1.lc }); assert.deepEqual([B.lost.a, A.div.d1.lc], [wa.lost, wa.lc]);
  assert.equal(A.div.d1.s[0].wc, A1.div.d1.s[0].wc + B.men.a.w, 'the wounded of both battles');
  assert.equal(A.kd.n, Math.round(K.deadAt(A1.kd, later) + B.men.a.k)); assert.ok(A.kd.n < A1.kd.n + B.men.a.k, 'some places filled in between');
  assert.equal(A.div.d1.s[0].x, Math.round((A1.div.d1.s[0].x + B.xp.a) * 1000) / 1000);
});

test('a Field Hospital at the division’s own base saves lives, on either side', async () => {
  const bb = { hospital: { lv: 5, at: 0, pays: [] } }, dead = async o => { const db = world(o); attack(db); await run(db, NOW, 0.999999); return battle(db, 'm1').men; };
  const none = await dead(), d = await dead({ bBase: { bb } }), a = await dead({ aBase: { bb } });
  assert.ok(none.a.k > 0 && none.d.k > 0);
  assert.ok(d.d.k < none.d.k && a.a.k < none.a.k); assert.deepEqual([d.a, a.d], [none.a, none.d], 'its own soldiers only');
  assert.ok(Math.abs(a.a.k / none.a.k - (1 - VALS['bb.save'][4])) < 0.01, 'level V: 30% fewer dead'); assert.equal(a.a.k + a.a.w, none.a.k + none.a.w);
});

test('against the Home Guard: hardly a unit, little to learn, and nothing of its own', async () => {
  const db = world({ bS: [] }); attack(db); const before = J(get(db, 'caForces/nB')); await run(db, NOW, 0);
  const B = battle(db, 'm1'), a = get(db, 'caForces/nA').div.d1;
  assert.equal(B.hg, true); assert.deepEqual([B.lost, B.men], [{ a: [], d: [] }, { a: { k: 0, w: 0 }, d: { k: 0, w: 0 } }]);
  close(a.lc, Math.round((0.5 + 60 * X.lossRates(L, B.p, true, true).att) * 1e9) / 1e9, 'owed');
  assert.deepEqual([a.s[0].x, B.xp], [X.xpGain(L, B.p, true, true), { a: X.xpGain(L, B.p, true, true), d: 0 }]);
  assert.deepEqual(get(db, 'caForces/nB'), before); assert.equal(get(db, 'caForces/nA').kd, undefined);
});

/* ── the page ── */
const lazyOf = (name, G = {}) => { const w = {}, box = { window: w, document: { getElementById: () => null } }; vm.runInNewContext(read(`game/lazy/${name}.js`), box); return w.EdictumLazy[name](G); };
function card({ s, m, crews = true } = {}) {
  const mods = { cadivcore: lazyOf('cadivcore'), camarchcore: lazyOf('camarchcore'), cacrewcore: crews ? lazyOf('cacrewcore') : null };
  const CDV = { army: { rv: 3, div: { D1: { b: 'B1', n: 1, at: 0, s, ...(m ? { mr: m.id } : {}) } } }, head: { u: Object.fromEntries(s.map(x => [x.m, { 1: { b: x.u[1] } }])) }, off: [], err: '', busy: false, msg: '', ui: {} };
  return lazyOf('cadivs', { S: { nation: {} }, CDV, caPzOn: () => null, CAB: {}, CAB_LV: ['', 'Outpost'], CMR: { all: new Map(m ? [[m.id, m]] : []), err: '' }, MAP: { COLS: 100 }, esc: String, render: () => {}, toast: () => {}, placePhrase: () => 'in the hills', cmrDue: () => {},
    caCfg: k => (VALS[k] === undefined ? null : VALS[k]), cabMine: () => [{ id: 'B1', at: 1, lv: 1, nm: 'Fort Ardent', c: 5000 }], cabActs: () => true, fmtWait: ms => Math.round(ms / 60000) + ' min', lzMod: n => mods[n] || null }).section();
}
test('the division’s card: a battalion’s wounded, its way to the next band, and what the last battle cost', () => {
  const T = Date.now(), one = o => [{ m: RIFLE, x: 0, pk: 60, u: { 1: 55 }, wc: 0, ...o }];
  assert.match(card({ s: one({ x: 1.236, wc: 2400, wh: T + HOUR }) }), /<span class="hint">Trained \(OR-3\), 23% of the way to Veteran · Mk 1 · 2,400 soldiers wounded<\/span>/);
  assert.match(card({ s: one({ x: 4, wc: 2400, wh: T - 1 }) }), /<span class="hint">Legendary \(OR-9\) · Mk 1<\/span>/, 'healed; nothing above Legendary');
  assert.match(card({ s: one() }), /<span class="hint">Green \(OR-1\) · Mk 1<\/span>/);
  assert.doesNotMatch(card({ s: one({ wc: 9 }), crews: false }), /wounded/, 'not until the crew rules are in');
  const m = o => ({ id: 'm1', reg: REG, div: 'D1', h: [5000, 5001], g: 'oe', at: [0, 1], end: 1, st: 'in', k: 'at', hd: true, w: true, bt: 'b', p: 0.62, lu: 2, lk: 640, lw: 960, xg: 0.076, ...o });
  assert.match(card({ s: one(), m: m() }), /<p class="cdv-cost"><b>Last battle<\/b> <span>Won, at a 62% chance\. It lost 2 units: 960 soldiers wounded and 640 soldiers killed\. Its battalions gained 8% of a band of experience\.<\/span><\/p>/);
  assert.match(card({ s: one(), m: m({ w: false, st: 'back', hm: T + HOUR, hd: false, lu: 1, lk: 0, lw: 1 }) }), /<span>Lost, at a 62% chance\. It lost 1 unit: 1 soldier wounded\. Its/);
  assert.match(card({ s: one(), m: m({ lu: 0, lk: 0, lw: 0, xg: 0.002, su: 0.2 }) }), /<span>Won, at a 62% chance\. Nobody saw it coming: 20% more strength\. It lost no units\.<\/span>/, 'a surprise (#843), a made-up size');
  assert.match(card({ s: one(), m: m({ lu: 0, lk: 0, lw: 0, xg: 0.002 }) }), /<span>Won, at a 62% chance\. It lost no units\.<\/span>/);
  for (const [p, w] of [[0.89, 'an 89%'], [0.8, 'an 80%'], [0.11, 'an 11%'], [0.18, 'an 18%'], [0.08, 'an 8%'], [0.17, 'a 17%'], [0.95, 'a 95%']]) assert.ok(card({ s: one(), m: m({ p }) }).includes(`Won, at ${w} chance.`), w);
  assert.doesNotMatch(card({ s: one(), m: m({ bt: undefined, lu: undefined }) }), /cdv-cost/, 'no battle yet');
  /* the game's copies are the server's own (tools/ca-div-lazy.mjs, tools/ca-crew-lazy.mjs): the wounded and the dead alike */
  const C = lazyOf('cacrewcore'), kd = { n: 100, t: T, h: HOUR }; assert.equal(C.deadAt(kd, T + HOUR), K.deadAt(kd, T + HOUR));
});

test('the gate: the losses are written by the resolver alone, which refuses a real region while ca1 is off', async () => {
  await assert.rejects(resolveRun(fakeDb(), 'meridian', { now: NOW, parts: OFF, conf: CONF, key: KEY }), e => (e.details || {}).code === 'ca_off');
  const users = ['ca-fight.js', 'ca-march-due.js', 'ca-balance.js'];
  for (const f of ['index.js', 'war-rules.js', 'civic.js', 'ca-march.js', 'ca-divisions.js']) assert.doesNotMatch(read('functions/' + f), /ca-loss-core/, f + ' knows nothing of them');
  for (const f of users) assert.match(read('functions/' + f), /from '\.\/ca-loss-core\.js'/);
  assert.ok(MC.marchHolds && X.healMs(L) === DAY && X.refillMs(L) === 12 * DAY);
});

// Strength from the ledger, in the referee (functions/ca-strength.js, docs/ca-strength.md; #791; ideas 431, 107, 87).
// This checks that:
//   - a division's strength comes from the ledger, the designs and the server's army record alone: a record changed
//     without a ledger entry (more units claimed, a nation's army field, a strength typed in) changes no strength;
//   - every slot is held to the ledger, divisions in id order, and what is over is named and ignored;
//   - morale is worked out on the server and stays within the config's bounds; experience by band;
//   - a division's units go straight into the battle formula;
//   - losses are sealed at once into the ledger and the division, for a defender who is offline as for anyone, held to
//     what the division really has; refused outside the Forbidden Reach while ca1 is off;
//   - the referee's battles keep today's army formula (real regions unchanged).
// On the emulators: test/ca-strength-store.test.mjs (test:admin).   node --test test/ca-strength.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../functions/ca-strength.js';
import * as B from '../functions/ca-battle.js';
import { ledgerNext, ledgerEmpty, ledgerCount, ledgerVerify } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import CFGJ from '../functions/ca-config.json' with { type: 'json' };
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);
const code = e => e && e.details && e.details.code;
const J = v => JSON.parse(JSON.stringify(v));

/* made-up numbers, none of them the design's (the battle formula's from test/ca-battle.test.mjs) */
const TEST = {
  'battle.odds.min': 0.05, 'battle.odds.max': 0.95,
  'battle.cap.forces': 1.4, 'battle.cap.situation': 0.5, 'battle.cap.ground': 0.6, 'battle.cap.support': 0.2,
  'battle.slow.floor': 0.65, 'battle.supply': 0.2, 'battle.sections.cap': 0.2,
  'battle.tier.base': [1, 2, 4, 6, 8, 10, 13, 16, 20, 25],
  'battle.air.at': 0.6, 'battle.air.bonus': 0.12, 'battle.bomb.max': 0.15,
  'battle.counter.infantry': [0, -0.1, 0.05, 0, -0.05], 'battle.counter.tanks': [0.2, 0, 0.1, 0, -0.15],
  'battle.counter.artillery': [0.05, 0.05, 0, 0, -0.1], 'battle.counter.ships': [0, 0, 0, 0.1, -0.1],
  'battle.counter.planes': [0.05, 0.15, 0.1, 0.1, 0],
  'battle.terrain.infantry': [1, 1, 1, 1], 'battle.terrain.tanks': [1, 0.9, 0.75, 0.8],
  'battle.terrain.artillery': [1, 1.1, 0.9, 0.9], 'battle.terrain.planes': [1, 1, 1, 1],
  'strength.exp': [1, 1.05, 1.1, 1.2, 1.3], 'strength.morale': [0.85, 1.1],
};
const cfgOf = (over = {}) => S.strCfg(k => (k in over ? over[k] : TEST[k])).cfg;
const CFG = cfgOf();

/* a ledger with 100 tanks (t3, marks 1 and 2) and 500 infantry (inf), and the designs and army the server wrote */
const headOf = entries => ledgerNext(ledgerEmpty(), entries, { now: 1000, o: 'test' }).head;
const FIRST = ledgerNext(ledgerEmpty(), [{ k: 'build', m: 't3', mk: 1, c: 60 }, { k: 'build', m: 't3', mk: 2, c: 40 }, { k: 'build', m: 'inf', mk: 1, c: 500 }], { now: 1000, o: 'test' });
const HEAD = FIRST.head;
const DESIGNS = { t3: { br: 'tanks', tier: 3, mk: { 1: { sb: 0.06 }, 2: { sb: 0.12 } } }, inf: { br: 'infantry', tier: 1, mk: { 1: { sb: 0 } } } };
const ARMY = {
  div: {
    d1: { b: 'b1', s: [{ m: 't3', x: 2, u: { 1: 40, 2: 40 } }, { m: 'inf', x: 0, u: { 1: 200 } }] },
    d2: { b: 'b2', s: [{ m: 't3', x: 4, u: { 1: 20 } }] },
  },
  bm: { b1: 100, b2: 0 },
};

test('strength: count × base rating × experience × morale per battalion, from the ledger, designs and army record alone', () => {
  const A = S.armyOf(HEAD, DESIGNS, ARMY, CFG);
  assert.deepEqual(Object.keys(A.divs), ['d1', 'd2']);
  const d1 = A.divs.d1, d2 = A.divs.d2;
  assert.equal(d1.morale, 1.1); assert.equal(d2.morale, 0.85);
  assert.deepEqual(J(d1.units), [
    { branch: 'tanks', tier: 3, count: 40, sections: 0.06, exp: 1.1, morale: 1.1, i: 0, m: 't3', mk: 1 },
    { branch: 'tanks', tier: 3, count: 40, sections: 0.12, exp: 1.1, morale: 1.1, i: 0, m: 't3', mk: 2 },
    { branch: 'infantry', tier: 1, count: 200, sections: 0, exp: 1, morale: 1.1, i: 1, m: 'inf', mk: 1 },
  ]);
  /* by hand: 40×4×1.06×1.21 + 40×4×1.12×1.21 + 200×1×1×1.1; d2 at Legendary: 20×4×1.06×min(1.4, 1.3×0.85) */
  close(d1.s, 40 * 4 * 1.06 * 1.21 + 40 * 4 * 1.12 * 1.21 + 200 * 1.1, 'd1');
  close(d2.s, 20 * 4 * 1.06 * 1.3 * 0.85, 'd2');
  close(A.total, d1.s + d2.s, 'total');
  assert.deepEqual(A.over, []); assert.deepEqual(A.skip, []);
  assert.deepEqual(A.reserve, { inf: { 1: 300 } }, 'units no division holds');
  /* the forces cap holds: Legendary at full morale is 1.43, capped at 1.4 */
  const hi = S.armyOf(HEAD, DESIGNS, { div: { d: { b: 'b', s: [{ m: 'inf', x: 4, u: { 1: 10 } }] } }, bm: { b: 100 } }, CFG);
  close(hi.divs.d.s, 10 * 1 * 1.4, 'capped');
});

test('a record changed without a ledger entry changes no strength', () => {
  const base = S.armyOf(HEAD, DESIGNS, ARMY, CFG).total;
  /* more units claimed than the ledger holds: held to it, named in over, no stronger */
  const greedy = J(ARMY); greedy.div.d1.s[0].u = { 1: 4000, 2: 40 }; greedy.div.d2.s[0].u = { 1: 9000 };
  const G = S.armyOf(HEAD, DESIGNS, greedy, CFG);
  close(G.divs.d1.s, S.armyOf(HEAD, DESIGNS, { ...ARMY, div: { ...ARMY.div, d1: { ...ARMY.div.d1, s: [{ m: 't3', x: 2, u: { 1: 60, 2: 40 } }, ARMY.div.d1.s[1]] } } }, CFG).divs.d1.s, 'd1 held to the 60 the ledger has');
  assert.equal(G.divs.d2.s, 0, 'd2 asks for mark-1 tanks the ledger has already given d1');
  assert.deepEqual(G.over, [{ div: 'd1', i: 0, m: 't3', mk: 1, want: 4000, held: 60 }, { div: 'd2', i: 0, m: 't3', mk: 1, want: 9000, held: 0 }]);
  assert.ok(G.total <= base + S.unitStrength({ branch: 'tanks', tier: 3, count: 20, sections: 0.06, exp: 1.1, morale: 1.1 }, CFG) + 1e-9, 'never more than the ledger allows');
  /* units of a model or mark the ledger never sealed: nothing */
  const ghost = J(ARMY); ghost.div.d2.s.push({ m: 'jet9', x: 4, u: { 1: 50 } }, { m: 't3', x: 4, u: { 7: 50 } });
  const Gh = S.armyOf(HEAD, { ...DESIGNS, jet9: { br: 'planes', tier: 9, mk: { 1: { sb: 0.2 } } } }, ghost, CFG);
  close(Gh.total, base, 'ghost units add nothing');
  /* whatever else a record says: a strength, a count, a nation's army field, a readiness typed in */
  const noisy = J(ARMY); Object.assign(noisy, { army: 1e9, strength: 1e9, s: 1e9, total: 1e9 }); noisy.div.d1.s1 = 1e9; noisy.div.d1.strength = 1e9; noisy.div.d1.s[0].count = 1e9; noisy.div.d1.s[0].power = 1e9;
  close(S.armyOf(HEAD, DESIGNS, noisy, CFG).total, base, 'fields strength does not read');
  /* a slot without a design, or a mark the design does not have: ignored and named */
  const odd = J(ARMY); odd.div.d2.s.push({ m: 'inf', x: 0, u: { 2: 5 } });
  const O = S.armyOf(headOf([{ k: 'build', m: 't3', mk: 1, c: 60 }, { k: 'build', m: 't3', mk: 2, c: 40 }, { k: 'build', m: 'inf', mk: 1, c: 500 }, { k: 'build', m: 'inf', mk: 2, c: 5 }]), DESIGNS, odd, CFG);
  close(O.total, base); assert.deepEqual(O.skip, [{ div: 'd2', i: 1, m: 'inf', mk: 2, why: 'no such mark' }]);
  const nodes = S.armyOf(HEAD, { t3: DESIGNS.t3 }, ARMY, CFG);
  assert.ok(nodes.skip.some(x => x.m === 'inf' && x.why === 'no design'));
  for (const bad of [{ br: 'lasers', tier: 1, mk: { 1: {} } }, { br: 'infantry', tier: 11, mk: { 1: {} } }, { br: 'infantry', tier: 1.5, mk: { 1: {} } }])
    assert.equal(S.armyOf(HEAD, { ...DESIGNS, inf: bad }, ARMY, CFG).divs.d1.units.length, 2, JSON.stringify(bad));
  /* a nation's record is never an input: the module reads no nations/ document and has no record parameter */
  const src = read('functions/ca-strength.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /nations|nationx|nationp|record\(/, 'never the record (its code, comments aside)');
  assert.deepEqual([S.armyOf.length, S.heldOf.length], [4, 2]);
  /* units leave the ledger (lost, sold, given): strength falls even before the army record is told */
  const fewer = headOf([{ k: 'build', m: 't3', mk: 1, c: 60 }, { k: 'build', m: 't3', mk: 2, c: 40 }, { k: 'build', m: 'inf', mk: 1, c: 500 }, { k: 'lose', m: 't3', mk: 2, c: 40 }]);
  assert.equal(S.armyOf(fewer, DESIGNS, ARMY, CFG).divs.d1.units.filter(u => u.mk === 2).length, 0);
});

test('slots held to the ledger in a set order: divisions by id, slots in order; the rest is the reserve', () => {
  const head = headOf([{ k: 'build', m: 'inf', mk: 1, c: 100 }]);
  const H = S.heldOf(head, { div: { zz: { s: [{ m: 'inf', u: { 1: 80 } }] }, aa: { s: [{ m: 'inf', u: { 1: 30 } }, { m: 'inf', u: { 1: 50 } }] } } });
  assert.deepEqual(H.divs.map(d => [d.id, d.s.map(s => s.u)]), [['aa', [[[1, 30]], [[1, 50]]]], ['zz', [[[1, 20]]]]]);
  assert.deepEqual(H.over, [{ div: 'zz', i: 0, m: 'inf', mk: 1, want: 80, held: 20 }]);
  assert.deepEqual(H.reserve, {});
  /* malformed divisions, slots and marks are passed over */
  const M = S.heldOf(head, { div: { 'a b': { s: [{ m: 'inf', u: { 1: 5 } }] }, ok: { s: [null, { m: 'inf', u: { 0: 5, x: 5, 1: -3, 2: 1.5, 1000: 5 } }, { m: '__proto__', u: { 1: 5 } }] } } });
  assert.deepEqual(M.divs.map(d => d.id), ['ok']);
  assert.deepEqual(M.divs[0].s, [null, { m: 'inf', x: undefined, u: [] }, null]);
  assert.deepEqual(M.reserve, { inf: { 1: 100 } });
  for (const army of [null, undefined, 7, { div: [1, 2] }, { div: null }]) assert.deepEqual(S.heldOf(head, army), { divs: [], over: [], reserve: { inf: { 1: 100 } } });
});

test('morale is worked out on the server, always within the config’s bounds; experience by band', () => {
  [0, 50, 100, -20, 400, NaN, undefined, '90'].forEach((p, i) => close(S.moraleOf(p, CFG), [0.85, 0.975, 1.1, 0.85, 1.1, 1, 1, 1][i], String(p)));
  const tight = cfgOf({ 'strength.morale': [1.05, 1.1] });
  assert.equal(S.moraleOf(undefined, tight), 1.05, 'no morale kept yet: ×1, held within the bounds');
  for (let p = -50; p <= 150; p += 7) { const m = S.moraleOf(p, CFG); assert.ok(m >= 0.85 && m <= 1.1, p + ': ' + m); }
  /* a division at a base the army record gives no morale, or a morale typed huge: still within the bounds */
  const A = S.armyOf(HEAD, DESIGNS, { ...ARMY, bm: { b1: 1e9, b2: -1e9 } }, CFG);
  assert.deepEqual([A.divs.d1.morale, A.divs.d2.morale], [1.1, 0.85]);
  assert.equal(S.armyOf(HEAD, DESIGNS, { div: ARMY.div }, CFG).divs.d1.morale, 1);
  /* experience: Green 0 to Legendary 4, between two bands after replacements are averaged in */
  assert.deepEqual(S.EXP_BANDS, ['Green', 'Trained', 'Veteran', 'Elite', 'Legendary']);
  assert.deepEqual([0, 1, 2, 3, 4, -1, 9, undefined].map(x => S.expOf(x, CFG)), [1, 1.05, 1.1, 1.2, 1.3, 1, 1.3, 1]);
  close(S.expOf(2.5, CFG), 1.15); close(S.expOf(3.25, CFG), 1.225);
  /* the config's two numbers: morale's bounds the design's; experience's set by the owner's go-ahead (14 Dec 2026) */
  const e = CFGJ.entries['strength.exp'], m = CFGJ.entries['strength.morale'];
  assert.deepEqual([e.part, e.type, e.len, e.rising, e.def, e.issue], ['ca1', 'nums', [5, 5], true, [1, 1.05, 1.1, 1.2, 1.3], 791]);
  /* Legendary at full morale only just reaches a forces cap of 1.5 (ca-battle-values.md) */
  assert.ok(e.def[4] * m.def[1] > 1.4 && e.def[4] * m.def[1] < 1.5);
  assert.deepEqual([m.part, m.type, m.len, m.rising, m.def, m.issue], ['ca1', 'nums', [2, 2], true, [0.85, 1.1], 791]);
  /* with a number missing, strength is not guessed */
  assert.deepEqual(S.strCfg(k => k === 'strength.exp' ? null : TEST[k]).missing, ['strength.exp']);
  assert.throws(() => S.armyOf(HEAD, DESIGNS, ARMY, cfgOf({ 'strength.exp': undefined })), e => code(e) === 'ca_cfg_unset');
  assert.throws(() => S.armyOf(HEAD, DESIGNS, ARMY, cfgOf({ 'battle.tier.base': [1, 2] })), e => code(e) === 'ca_cfg_unset');
});

test('a division’s units go straight into the battle formula', () => {
  const A = S.armyOf(HEAD, DESIGNS, ARMY, CFG);
  const bcfg = B.cfgFrom(k => TEST[k]).cfg;
  const r = B.battle({ units: A.divs.d1.units }, { units: A.divs.d2.units }, { terrain: 'lowland' }, bcfg);
  assert.ok(r.p > 0.5 && r.p <= 0.95, 'the stronger division is favoured: ' + r.p);
  assert.deepEqual(r.sides.att.skipped, []); assert.equal(r.sides.att.units.length, 3);
  /* the formula's forces term is strength's: experience × morale within the cap */
  close(r.sides.att.units[0].f, Math.min(1.4, 1.1 * 1.1));
});

/* a transaction that keeps what is written, and a ledger load as ledgerLoad makes one */
function fakeTx() { const w = []; return { w, set: (ref, d, o) => w.push([ref.path, d, o]) }; }
const fdb = { doc: p => ({ path: p }) };
const loaded = (uid, head, army, designs = DESIGNS) => ({ uid, L: { db: fdb, uid, ref: { path: 'caLedger/' + uid }, head }, army: J(army), armyRef: { path: 'caForces/' + uid }, designs });
const OFF = caPartsOf(null), ON = caPartsOf({ parts: { ca1: true } });

test('an offline defender’s losses are applied: sealed at once into its ledger and its division', () => {
  /* the defender never calls: the referee seals its losses in the attacker's transaction */
  const D = loaded('defender', HEAD, ARMY), tx = fakeTx();
  const before = S.armyNow(D, CFG);
  const r = S.lossesSeal(tx, D, { reg: 'forbidden', parts: OFF, o: 'resolver', r: 'battle1', lost: [{ div: 'd1', m: 't3', mk: 1, c: 10 }, { div: 'd1', m: 'inf', mk: 1, c: 30 }, { div: 'd1', m: 't3', mk: 1, c: 5 }], now: 2000 });
  assert.deepEqual(r.lost, [{ div: 'd1', m: 't3', mk: 1, c: 10 }, { div: 'd1', m: 'inf', mk: 1, c: 30 }, { div: 'd1', m: 't3', mk: 1, c: 5 }]);
  assert.deepEqual(r.sealed.map(e => [e.k, e.m, e.mk, e.c, e.r, e.o, e.t]), [['lose', 't3', 1, 15, 'battle1', 'resolver', 2000], ['lose', 'inf', 1, 30, 'battle1', 'resolver', 2000]]);
  assert.deepEqual([ledgerCount(D.L.head, 't3', 1), ledgerCount(D.L.head, 'inf', 1), ledgerCount(D.L.head, 't3', 2)], [45, 470, 40]);
  assert.deepEqual(tx.w.map(x => x[0]), ['caLedger/defender', 'caLedger/defender/p/0', 'caForces/defender']);
  const army = tx.w[2][1];
  assert.deepEqual(army.div.d1.s, [{ m: 't3', x: 2, u: { 1: 25, 2: 40 } }, { m: 'inf', x: 0, u: { 1: 170 } }]);
  assert.deepEqual(army.div.d2, ARMY.div.d2, 'a division that did not fight is untouched');
  assert.equal(army.t, 2000);
  /* the next read counts them, in the same transaction and after */
  const after = S.armyNow(D, CFG);
  close(before.divs.d1.s - after.divs.d1.s, 15 * 4 * 1.06 * 1.21 + 30 * 1.1, 'd1 weaker by what it lost');
  close(after.divs.d2.s, before.divs.d2.s, 'd2 unchanged');
  /* the seals hold: the losses follow the builds in one unbroken chain */
  assert.deepEqual(ledgerVerify(D.L.head, [...FIRST.sealed, ...r.sealed]), { ok: true });
});

test('losses: held to what the division really has; a whole mark lost goes; nothing to lose writes nothing', () => {
  /* the record claims 4000 mark-1 tanks in d1; the ledger has 60, so at most 60 can be lost there */
  const greedy = J(ARMY); greedy.div.d1.s[0].u = { 1: 4000, 2: 40 };
  const D = loaded('def2', HEAD, greedy), tx = fakeTx();
  const r = S.lossesSeal(tx, D, { reg: 'forbidden', parts: OFF, o: 'resolver', r: 'b2', lost: [{ div: 'd1', m: 't3', mk: 1, c: 500 }] });
  assert.deepEqual(r.lost, [{ div: 'd1', m: 't3', mk: 1, c: 60 }]);
  assert.equal(ledgerCount(D.L.head, 't3', 1), 0);
  assert.deepEqual(tx.w[2][1].div.d1.s[0].u, { 2: 40 }, 'the mark with none left goes');
  /* two battalions of one model and mark: a loss that names its battalion (i, #830) is that one's alone; one that does not
     starts at the first */
  const twins = { div: { d1: { b: 'b1', s: [{ m: 'inf', x: 0, u: { 1: 100 } }, { m: 'inf', x: 2, u: { 1: 100 } }] } } }, left = lost => { const F = loaded('twins', HEAD, twins); const w = S.lossesSeal(fakeTx(), F, { reg: 'forbidden', parts: OFF, o: 'resolver', lost }); return [F.army.div.d1.s.map(x => x.u[1]), w.lost]; };
  assert.deepEqual(left([{ div: 'd1', i: 1, m: 'inf', mk: 1, c: 7 }]), [[100, 93], [{ div: 'd1', i: 1, m: 'inf', mk: 1, c: 7 }]]);
  assert.deepEqual(left([{ div: 'd1', m: 'inf', mk: 1, c: 7 }]), [[93, 100], [{ div: 'd1', m: 'inf', mk: 1, c: 7 }]]);
  assert.deepEqual(left([{ div: 'd1', i: 2, m: 'inf', mk: 1, c: 7 }])[1], [], 'no such battalion');
  /* a division, model or mark it does not have: nothing written */
  for (const lost of [[], [{ div: 'nope', m: 't3', mk: 1, c: 5 }], [{ div: 'd2', m: 'inf', mk: 1, c: 5 }], [{ div: 'd2', m: 't3', mk: 2, c: 5 }]]) {
    const t2 = fakeTx(), r2 = S.lossesSeal(t2, loaded('def3', HEAD, ARMY), { reg: 'forbidden', parts: OFF, o: 'resolver', lost });
    assert.deepEqual([r2.lost, t2.w.length], [[], 0], JSON.stringify(lost));
  }
  const t3 = fakeTx();
  assert.deepEqual(S.lossesSeal(t3, loaded('def4', ledgerEmpty(), null), { reg: 'forbidden', parts: OFF, o: 'resolver', lost: [{ div: 'd1', m: 't3', mk: 1, c: 5 }] }), { lost: [], sealed: [] });
  for (const bad of [[{ div: 'd1', m: 't3', mk: 1, c: 0 }], [{ div: 'd1', m: 't3', mk: '1', c: 5 }], [{ div: 'a b', m: 't3', mk: 1, c: 5 }], [{ m: 't3', mk: 1, c: 5 }], [{ div: 'd1', i: 'x', m: 't3', mk: 1, c: 5 }], [null]])
    assert.throws(() => S.lossesSeal(fakeTx(), loaded('def5', HEAD, ARMY), { reg: 'forbidden', parts: OFF, o: 'resolver', lost: bad }), e => code(e) === 'ca_loss_bad', JSON.stringify(bad));
});

test('refused outside the Forbidden Reach while ca1 is off; the referee’s battles keep today’s army formula', () => {
  for (const reg of DATA.regions.map(R => R.id)) {
    const tx = fakeTx();
    assert.throws(() => S.lossesSeal(tx, loaded('u', HEAD, ARMY), { reg, parts: OFF, o: 'resolver', lost: [{ div: 'd1', m: 't3', mk: 1, c: 5 }] }), e => code(e) === 'ca_off', reg);
    assert.equal(tx.w.length, 0);
    assert.equal(S.lossesSeal(fakeTx(), loaded('u', HEAD, ARMY), { reg, parts: ON, o: 'resolver', lost: [{ div: 'd1', m: 't3', mk: 1, c: 5 }] }).lost.length, 1, reg + ' once ca1 is on');
  }
  /* the referee: today's army formula, its odds held to the record's army, untouched by this part */
  const idx = read('functions/index.js');
  assert.match(idx, /let att = army\(me\);/);
  assert.match(idx, /let def = !npc \? army\(foe\) : sg \? npcDefence\(d, now\) : 0;/);
  assert.doesNotMatch(idx, /ca-strength/, 'battles do not use it yet: the resolver will (1d-04)');
});

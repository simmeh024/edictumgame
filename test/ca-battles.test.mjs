// Battles at arrival (functions/ca-fight.js and the arrive handler in functions/ca-march-due.js; docs/ca-marches.md › The
// battle at arrival; #828 and #829; ideas 150, 107, 431, 476, 463, 89, 440, 469 and 275 in the private design document).
// This checks that:
//   - the ground of a battle is the game's own map: hills, mountains and forest only on land, every region;
//   - the numbers: the formula's, strength's, the Home Guard's and digging in; missing ones named;
//   - range (#829): a division's, by its shortest-ranged unit; hexes counted as a march goes, never over the east edge;
//   - who may defend (#829): divisions at home in range of their base, or dug in on the hex first, rested since their
//     last battle (one a tick); the Home Guard, from today's army, in the oldest models;
//   - the stand-in losses until #830, whole units, from the odds; none for the Home Guard, little against it;
//   - the battle itself: the strongest defence against this attack, the Home Guard only where it is stronger, never
//     both; the sea crossing, digging in, Mountain Troops, the ground, nobody defending;
//   - in the resolver, on a stand-in database with real ledgers: a won and a lost battle, both sides' losses sealed at once
//     in their ledgers (the battle named) and divisions, the defender offline; the winner's commander banks merit; the
//     march told (won: holds the hex, its conquest counted by cw; lost: home the whole way, then free); the battle kept
//     with the config's version; fought once; a battle whose numbers are not set put off an hour; two battles in one run
//     against one defender, the second meeting the first one's losses and its next-best division (one battle a tick);
//     the Home Guard defending where no division is in range, where every division is gone, and where it is stronger;
//     interception dug in, weighed with its bonus;
//   - dark: a real region's resolver refuses while ca1 is off; no client reads the battles.
// On the emulators: test/ca-march-store.test.mjs (test:admin).   node --test test/ca-battles.test.mjs (in test:fx)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as FT from '../functions/ca-fight.js';
import * as R from '../functions/ca-resolver.js';
import * as MS from '../functions/ca-march.js';
import * as K from '../functions/ca-march-core.js';
import { ledgerNext, ledgerEmpty, ledgerCount } from '../functions/ca-ledger.js';
import { caPartsOf } from '../functions/ca-gate.js';
import { regionGrid, hexDistIn } from '../functions/ca-bases.js';
import { layoutOf, layoutRecord } from '../functions/ca-div-core.js';
import { BLUEPRINTS } from '../functions/ca-designs.js';
import { regionMs } from '../functions/forbidden.js';
import SCHEMA from '../functions/ca-config.json' with { type: 'json' };
import { STAND_IN } from '../tools/ca-balance.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const code = e => (e && e.details && e.details.code) || (e && e.code);
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);
const OFF = caPartsOf(null);
const VALS = Object.fromEntries(Object.keys(SCHEMA.entries).map(k => [k, SCHEMA.entries[k].def]));
/* CI's stand-in numbers (tools/ca-balance.mjs), never the game's; digging in at a made-up 0.3 */
const CONF = { v: 9, vals: { ...VALS, ...STAND_IN, 'battle.dig': 0.3 } };
const REG = 'forbidden', MIN = 60000, T0 = 1_700_000_000_000, NOW = T0 + 10 * 86400000;
const RIFLE = 'boltRifle', TANK = 'landship';

/* a stand-in Firestore: dotted fields, ==, <=, >, orderBy, getAll with read options, merge with arrayUnion, reads before
   writes */
function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const field = (d, k) => k.split('.').reduce((o, x) => (o == null ? undefined : o[x]), d);
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? field(store.get(path), k) : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c) });
  const coll = cp => {
    const q = { f: [], o: [], n: Infinity };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (q.o.push(k), api), limit: n => (q.n = n, api),
      _run: () => {
        const ok = (s, [k, op, v]) => {
          const x = s.get(k);
          if (op === '==') return x === v;
          if (op === '<=') return x <= v;
          if (op === '>') return x > v;
          if (op === 'array-contains-any') return Array.isArray(x) && v.some(y => x.includes(y));
          throw new Error('op ' + op);
        };
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap).filter(s => q.f.every(f => ok(s, f)));
        rows.sort((a, b) => { for (const k of q.o) if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.slice(0, q.n);
        return { empty: !docs.length, size: docs.length, docs };
      },
    };
    return api;
  };
  const plainOf = (d, was) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v && v.constructor && v.constructor.name === 'ArrayUnionTransform' ? [...((was && was[k]) || []), ...structuredClone(v.elements)] : structuredClone(v)]));
  const db = {
    store, doc: ref, collection: coll,
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.filter(r => r && typeof r.path === 'string').map(r => snap(r.path)); },
        set: (r, d, o) => { wrote = true; w.push(['set', r.path, d, o]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        update: (r, d) => { wrote = true; w.push(['update', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d, o] of w) {
        if (op === 'delete') store.delete(p);
        else if (op === 'update') { if (!store.has(p)) throw new Error('no document to update: ' + p); store.set(p, { ...store.get(p), ...plainOf(d) }); }
        else if (op === 'set' && o && o.merge) store.set(p, { ...(store.get(p) || {}), ...plainOf(d, store.get(p)) });
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); store.set(p, plainOf(d)); }
      }
      return out;
    },
  };
  return db;
}

/* the Reach's map: a hill with B's base on it, lowland in range of it, and lowland far out of range */
const M = MS.regionMap(REG), N = M.cols * M.rows, dist = (a, b) => K.marchDist(a, b, M.cols);
const is = (c, terrain) => M.land[c] && FT.groundAt(REG, c).terrain === terrain && !FT.groundAt(REG, c).forest;
const around = (c, lo, hi) => {
  const out = [];
  for (let dr = -hi; dr <= hi; dr++) for (let dc = -hi; dc <= hi; dc++) { const x = c + dr * M.cols + dc; if (x >= 0 && x < N && x !== c && dist(c, x) >= lo && dist(c, x) <= hi) out.push(x); }
  return out;
};
let HILL = -1, LOW = -1, LOW2 = -1;
for (let c = 0; c < N && HILL < 0; c++) {
  if (!is(c, 'hills')) continue;
  const lows = around(c, 2, 6).filter(x => is(x, 'lowland'));
  if (lows.length >= 2) [HILL, LOW, LOW2] = [c, lows[0], lows[1]];
}
const BASE = HILL, FAR = (() => { for (let c = 0; c < N; c++) if (is(c, 'lowland') && dist(BASE, c) > 40) return c; throw new Error('no far lowland'); })();
const REST = regionMs(REG, FT.DEF_REST);

/* a nation: its saved record, army number, ledger head (built units), army record and bases */
const ledger = units => ledgerNext(ledgerEmpty(), Object.entries(units).map(([m, c]) => ({ k: 'build', m, mk: 1, c })), { now: T0, o: 'test' }).head;
const slot = (m, c, x = 0) => ({ m, x, pk: c, u: { 1: c }, wc: 0 });
const division = (n, slots, more = {}) => ({ b: 'b1', n, at: 0, rd: { gr: 1, p: 3, t: 0 }, s: slots, ...more });
const nationDoc = (rec, army) => ({ reg: REG, j: JSON.stringify(rec), ...(army === undefined ? {} : { army }) });
function world({ a = {}, b = {}, bArmy = 1, aUnits = { [TANK]: 60 }, bUnits = { [RIFLE]: 400 }, aDivs, bDivs, bForces = true, bBases = { b1: BASE }, more = {} } = {}) {
  return fakeDb({
    'nations/nA': nationDoc({ name: 'Ardent', wars: { nB: { t: T0, g: 'c' } }, ...a }, 1),
    'nations/nB': nationDoc({ name: 'Brask', ...b }, bArmy),
    'caLedger/nA': ledger(aUnits), 'caLedger/nB': ledger(bUnits),
    'caForces/nA': { div: aDivs || { d1: division(1, [slot(TANK, 60)], { mr: 'm1' }) }, rs: {}, rv: 4, reg: REG, v: 1, t: 0 },
    ...(bForces ? { 'caForces/nB': { div: bDivs || { d1: division(1, [slot(RIFLE, 200)]), d2: division(2, [slot(RIFLE, 50)]) }, rs: {}, rv: 7, reg: REG, v: 1, t: 0 } } : {}),
    ...Object.fromEntries(Object.entries(bBases).map(([id, c]) => [`caForces/nB/bas/${id}`, { reg: REG, c, k: 'fort', w: 'Secret', lv: 1, at: 0 }])),
    ...more,
  });
}
/* an attack on its way, as functions/ca-march.js writes it, and its arrival */
function marchIn(db, { id = 'm1', u = 'nA', div = 'd1', to = LOW, sea = false, fo = 'nB', due = 'e' + id, legs = 4, t0 = NOW } = {}) {
  const h = [...Array(legs).fill(0).map((_, i) => to + 1000 + i), to], at = h.map((_, i) => t0 + i * 10 * MIN), end = at[at.length - 1];
  db.store.set(`caForces/${u}/mar/${id}`, { reg: REG, div, b: 'b1', h, g: 'o'.repeat(legs) + 'e', at, end, st: 'go', k: 'at', to, fo, pt: 1, cs: true, due, sea, cv: 9, v: 1, t: t0 });
  db.store.set('caDue/' + due, { reg: REG, k: 'arrive', at: end, dep: t0, t: t0, u, x: id, d: { h } });
  return { h, at, end };
}
const run = (db, now, { conf = CONF, roll = 0 } = {}) => R.resolveRun(db, REG, { now, by: 'test', parts: OFF, conf, dice: () => roll });
const get = (db, p) => db.store.get(p);
const battles = db => [...db.store.entries()].filter(([p]) => p.startsWith('caBattles/')).map(([p, d]) => ({ id: p.slice(10), ...d })).sort((x, y) => (x.t - y.t) || (x.x < y.x ? -1 : 1));
const pageOf = (db, u) => (get(db, `caLedger/${u}/p/0`) || { e: [] }).e;
const recall = (db, now) => db.runTransaction(tx => MS.marchRecall(tx, db, { uid: 'nA', reg: REG, parts: OFF, m: 'm1', now }));
/* the Home Guard of a nation whose last save declared an army of 1 (10 brigades): 5 units, 3 rifles and 2 landships */
const GUARD5 = [{ m: RIFLE, mk: 1, c: 3 }, { m: TANK, mk: 1, c: 2 }];
const unit = (branch, m, c, tier = 1) => ({ branch, tier, count: c, sections: 0, exp: 1, morale: 1, m, mk: 1 });
const inf = c => unit('infantry', RIFLE, c), tk = c => unit('tanks', TANK, c);
const LOWLAND = { terrain: 'lowland', forest: false };

test('the ground of a battle is the game’s own map: hills, mountains and forest only on land, in every region', () => {
  const G = JSON.parse(read('functions/ca-battle-ground.json')), LAND = JSON.parse(read('functions/ca-base-land.json'));
  assert.equal(G.v, LAND.v, 'the same map version as the land the bases stand on');
  assert.deepEqual(Object.keys(G.regions).sort(), Object.keys(LAND.regions).sort());
  const seen = { hills: 0, mountains: 0, forest: 0, lowland: 0 };
  for (let c = 0; c < N; c++) {
    const g = FT.groundAt(REG, c);
    if (g.terrain !== 'lowland' || g.forest) assert.ok(M.land[c], 'hex ' + c + ' is land');
    if (M.land[c]) { seen[g.terrain]++; if (g.forest) seen.forest++; }
  }
  for (const k of Object.keys(seen)) assert.ok(seen[k] > 100, k + ' ' + seen[k]);
  /* every region's runs cover its grid, and the battle's grid is the bases' */
  const CIVIC = JSON.parse(read('functions/civic-data.json')), regs = [...CIVIC.regions, CIVIC.hidden].filter(Boolean);
  const grid = Object.fromEntries(regs.map(r => [r.id, r.cols * r.rows]));
  for (const [id, runs] of Object.entries(G.regions)) {
    if (!grid[id]) continue;
    assert.equal(runs.split(',').reduce((t, r) => t + parseInt(r.slice(1), 36), 0), grid[id], id);
  }
  for (const r of regs) assert.deepEqual(FT.gridOf(r.id), regionGrid(r.id), r.id);
  assert.equal(FT.gridOf('nowhere'), null);
  assert.deepEqual(FT.groundAt('nowhere', 5), LOWLAND, 'no map: lowland');
  assert.deepEqual(FT.groundAt(REG, -1), LOWLAND);
});

test('the numbers: the formula’s, strength’s, the Home Guard’s and digging in; missing ones named, digging in optional', () => {
  const C = FT.fightCfg(CONF.vals);
  assert.deepEqual(C.missing, []); assert.equal(C.dig, 0.3);
  assert.deepEqual(C.guard, { share: 0.5, per: 1, mix: [2, 1] }, 'the Home Guard: half of today’s army, as Muster Day counts and mixes it');
  assert.deepEqual(C.march.range, { infantry: [12, 24, 48], artillery: [12, 30, 60], tanks: [18, 36, 72] });
  const bare = FT.fightCfg(VALS);
  assert.ok(bare.missing.includes('battle.tier.base') && bare.missing.includes('battle.cap.forces'));
  assert.ok(!bare.missing.includes('battle.dig') && !bare.missing.includes('battle.spread'), 'neither stops a battle');
  assert.ok(FT.fightCfg({ ...CONF.vals, 'guard.share': undefined }).missing.includes('guard.share'), 'no Home Guard without its share');
  assert.equal(FT.fightCfg({ ...CONF.vals, 'battle.dig': undefined }).dig, 0, 'digging in adds nothing until it is set');
  assert.equal(SCHEMA.entries['battle.dig'].issue, 828); assert.ok(!('def' in SCHEMA.entries['battle.dig']), 'its value is set in the portal');
  for (const b of K.MARCH_BRANCHES) assert.deepEqual([SCHEMA.entries['march.range.' + b].issue, SCHEMA.entries['march.range.' + b].def], [829, K.MARCH_DEF.range[b].slice()], b);
});

test('range: a division’s shortest-ranged unit’s, by branch and tier; hexes counted as a march goes, never over the east edge', () => {
  const mc = K.marchCfg(() => undefined);
  assert.equal(K.marchRange([unit('infantry', RIFLE, 5), unit('tanks', TANK, 3)], mc), 12, 'the infantry’s 12, not the tanks’ 18');
  assert.equal(K.marchRange([unit('tanks', TANK, 3, 3)], mc), 27, 'tier III: between I and V on a line');
  assert.equal(K.marchRange([unit('infantry', RIFLE, 5, 10)], mc), 48);
  assert.equal(K.marchRange([unit('infantry', RIFLE, 0), unit('tanks', TANK, 3)], mc), 18, 'a battalion with no unit left has no say');
  assert.equal(K.marchRange([], mc), 0); assert.equal(K.marchRange([unit('ships', 'x', 3)], mc), 0, 'no range on land for ships');
  assert.equal(K.marchRange([unit('tanks', TANK, 3)], K.marchCfg(k => (k === 'march.range.tanks' ? [5, 6, 7] : undefined))), 5, 'the portal’s numbers');
  /* the distance: the steps a march takes on the grid (marchNbrs), every pair of a small grid */
  const C = 12, Rw = 9;
  for (const a of [0, 13, 50, 107]) {
    const steps = new Map([[a, 0]]), q = [a];
    while (q.length) { const c = q.shift(); for (const n of K.marchNbrs(c, C, Rw)) if (!steps.has(n)) { steps.set(n, steps.get(c) + 1); q.push(n); } }
    for (let b = 0; b < C * Rw; b++) {
      assert.equal(K.marchDist(a, b, C), steps.get(b), `${a}→${b}`);
      assert.ok(K.marchDist(a, b, C) >= hexDistIn(a, b, C), 'never shorter than the map’s own, which wraps');
    }
  }
  assert.deepEqual([K.marchDist(0, C - 1, C), hexDistIn(0, C - 1, C)], [C - 1, 1], 'over the edge: a march goes the long way');
  assert.equal(K.marchDist(0, 5, 0), Infinity);
});

test('who may defend: divisions at home in range of their base, or dug in on the hex first; rested since their last battle', () => {
  const cols = 20, to = 5 * cols + 5, b1 = 5 * cols + 15, b2 = 19 * cols + 5, at = 1e6, rest = FT.DEF_REST, mcfg = K.marchCfg(() => undefined);
  assert.deepEqual([K.marchDist(b1, to, cols), K.marchDist(b2, to, cols)], [10, 14]);
  const D = { divs: { d1: { units: [inf(10)] }, d2: { units: [inf(5)] }, d3: { units: [inf(7)] }, d4: { units: [] }, d5: { units: [inf(3)] }, d6: { units: [tk(3)] } } };
  const army = { div: { d1: { b: 'b1' }, d2: { b: 'b2' }, d3: { b: 'b1', mr: 'i1' }, d4: { b: 'b1' }, d5: { b: 'b1', df: at - 1000 }, d6: { b: 'b2' }, d7: { b: 'b1' } } };
  const bases = [{ id: 'b1', c: b1 }, { id: 'b2', c: b2 }], atk = { h: [to - 1, to], end: at };
  const who = (o = {}) => FT.defendersOf({ D, army, bases, to, cols, atk, moves: [], at, rest, mcfg, ...o });
  assert.deepEqual(who(), [{ div: 'd1', dug: false }, { div: 'd6', dug: false }],
    'd1 10 hexes off (infantry reach 12); not d2 14 off; d3 away; d4 empty; d5 fought this tick; d6’s tanks reach 18; d7 has no unit in the ledger');
  const mv = { id: 'i1', k: 'mv', to, st: 'in', end: at - 5000, div: 'd3' };
  assert.deepEqual(who({ moves: [mv] }), [{ div: 'd1', dug: false }, { div: 'd3', dug: true }, { div: 'd6', dug: false }], 'd3 got there first: dug in, wherever its base');
  assert.deepEqual(who({ moves: [{ ...mv, id: 'old' }] }), who(), 'a move it is no longer on');
  assert.deepEqual(who({ moves: [{ ...mv, end: at + 5 }] }), who(), 'there after the attack');
  assert.deepEqual(who({ at: at - 1000 + rest }).map(x => x.div), ['d1', 'd5', 'd6'], 'd5 again, a tick after its battle');
  assert.deepEqual(who({ bases: [] }), [], 'no base, no defence but the Home Guard');
  assert.deepEqual(who({ cols: 0 }), [], 'no map: nobody in range');
  assert.deepEqual(FT.defendersOf({ D: { divs: {} }, army: null, bases, to, cols, atk, moves: [], at, rest, mcfg }), []);
});

test('the Home Guard: half of today’s army, worked out live, in whole fresh units of the oldest models', () => {
  const C = FT.fightCfg(CONF.vals), G = FT.guardUnits(1, C.guard, C.str);
  assert.deepEqual(G.map(u => ({ m: u.m, mk: u.mk, c: u.count })), GUARD5, 'an army of 1 is 10 brigades: half of 10 units, mixed 2 to 1');
  assert.deepEqual(G.map(u => [u.branch, u.tier, u.sections, u.exp, u.morale]), [['infantry', 1, 0, 1, 1], ['tanks', 1, 0, 1, 1]], 'tier I, Mk 1, Green, at a new base’s morale');
  const n = a => FT.guardUnits(a, C.guard, C.str).reduce((t, u) => t + u.count, 0);
  assert.deepEqual([n(undefined), n(0), n(0.2), n(10), n(37.5)], [1, 1, 1, 50, 188], 'at least one; 0.5 × brigades × units a brigade, rounded');
  assert.deepEqual(FT.guardUnits(10, { ...C.guard, share: 0 }, C.str), [], 'a share of 0: no Home Guard');
  assert.deepEqual(FT.guardUnits(1, { ...C.guard, mix: [1, 0] }, C.str).map(u => u.m), [RIFLE]);
  assert.deepEqual(new Set(FT.guardUnits(5, C.guard, C.str).map(u => u.m)), new Set(Object.keys(BLUEPRINTS)), 'the tier I blueprints, every nation’s oldest models');
});

test('the losses until #830: whole units, the winner 3% at even odds to 1% when sure, the loser 10%', () => {
  const L = FT.LOSS_STANDIN;
  assert.deepEqual(FT.lossRates(0.5, true), { att: L.winEven, def: L.lose });
  close(FT.lossRates(0.9, true).att, L.winSure); close(FT.lossRates(0.95, true).att, L.winSure);
  close(FT.lossRates(0.7, true).att, 0.02, 'half way');
  close(FT.lossRates(0.2, false).def, 0.03 - 0.02 * 0.75, 'the defender won at 80%');
  assert.equal(FT.lossRates(0.2, false).att, L.lose);
  const us = [{ m: RIFLE, mk: 1, count: 200 }, { m: TANK, mk: 2, count: 3 }, { m: TANK, mk: 1, count: 15 }];
  assert.deepEqual(FT.lossesOf(us, 0.1, 'd1'), [{ div: 'd1', m: RIFLE, mk: 1, c: 20 }, { div: 'd1', m: TANK, mk: 1, c: 2 }], 'rounded, battalion by battalion; none of 0.3');
});

test('the battle: sea crossing, digging in, Mountain Troops, the ground, and nobody defending', () => {
  const C = FT.fightCfg(CONF.vals), A = { divs: { d1: { units: [tk(60)] } } }, D = { divs: { d1: { units: [inf(150)] } } };
  const go = (o = {}) => FT.fightOut({ A, D, div: 'd1', cands: [{ div: 'd1', dug: false }], guard: [], where: LOWLAND, sea: false, C, roll: 0.5, ...o });
  const base = go();
  assert.ok(base.p > 0.05 && base.p < 0.95, String(base.p)); assert.deepEqual(base.who, { div: 'd1', dug: false, hg: false }); assert.equal(base.gp, null);
  close(go({ sea: true }).att, base.att * FT.SEA_SLOW, 'across water: 25% less');
  close(go({ cands: [{ div: 'd1', dug: true }] }).def, base.def * 1.3, 'dug in: +30% (made up)');
  close(go({ where: { terrain: 'mountains', forest: false } }).def / base.def, 1.92 * STAND_IN['battle.terrain.infantry'][2], 'mountains: ×1.92, and the infantry’s own liking for them');
  const mt = go({ where: { terrain: 'mountains', forest: false }, mountainTroops: true }), mo = go({ where: { terrain: 'mountains', forest: false } });
  close(mt.def / mo.def, (1 + 0.92 / 2) / 1.92, 'Mountain Troops halve the advantage');
  const none = go({ cands: [] });
  assert.equal(none.p, 0.95, 'nobody defends: the highest chance'); assert.deepEqual([none.who, none.lost.def], [null, []]);
  assert.equal(go({ roll: base.p - 1e-9 }).win, true); assert.equal(go({ roll: base.p }).win, false);
  assert.deepEqual(go({ roll: 0 }).lost, { att: FT.lossesOf([tk(60)], FT.lossRates(base.p, true).att, 'd1'), def: FT.lossesOf([inf(150)], 0.1, 'd1') });
});

test('who defends: the strongest defence against this attack, the Home Guard only where it is stronger still, never both', () => {
  const C = FT.fightCfg(CONF.vals), A = { divs: { a: { units: [tk(60)] } } };
  const D = { divs: { d1: { units: [inf(150)] }, d2: { units: [tk(40)] }, d3: { units: [inf(20)] } } };
  const go = (o = {}) => FT.fightOut({ A, D, div: 'a', cands: ['d1', 'd2', 'd3'].map(div => ({ div, dug: false })), guard: [], where: LOWLAND, sea: false, C, roll: 0.5, ...o });
  const ratio = r => r.def / r.att;
  /* the choice is always the defence that leaves the attack its lowest chance, on every ground */
  for (const where of [LOWLAND, { terrain: 'hills', forest: false }, { terrain: 'mountains', forest: true }]) {
    const r = go({ where }), each = ['d1', 'd2', 'd3'].map(id => go({ where, cands: [{ div: id, dug: false }] }));
    const best = each.reduce((x, y) => (ratio(y) > ratio(x) ? y : x));
    assert.equal(r.who.div, best.who.div, where.terrain); assert.equal(r.p, best.p);
    assert.ok(each.every(o => ratio(o) <= ratio(r) + 1e-12), where.terrain);
  }
  /* the Home Guard: only where stronger; it loses nothing, and the attack loses a winner's share whoever wins */
  const weak = [inf(3), tk(2)], strong = [inf(400), tk(200)];
  assert.deepEqual(go({ guard: weak }).who, go().who, 'a weaker Home Guard stays home'); assert.ok(go({ guard: weak }).gp > go().p);
  const hg = go({ guard: strong, roll: 0.999999 });
  assert.deepEqual([hg.who, hg.lost.def, hg.units.def], [{ div: '', dug: false, hg: true }, [], strong]);
  assert.deepEqual(hg.lost.att, FT.lossesOf([tk(60)], FT.lossRates(hg.p, false).def, 'a'), 'beaten by the Home Guard: a winner’s share');
  const hw = go({ guard: weak, cands: [], roll: 0 });
  assert.deepEqual([hw.who.hg, hw.lost.def], [true, []]); assert.deepEqual(hw.lost.att, FT.lossesOf([tk(60)], FT.lossRates(hw.p, true).att, 'a'));
  /* a tie: the division, not the Home Guard; one dug in before one that is not */
  assert.equal(go({ cands: [{ div: 'd3', dug: false }], guard: [inf(20)] }).who.div, 'd3');
  const twin = { divs: { d1: { units: [inf(20)] }, d2: { units: [inf(20)] } } };
  assert.deepEqual(FT.fightOut({ A, D: twin, div: 'a', cands: [{ div: 'd1', dug: false }, { div: 'd2', dug: true }], guard: [], where: LOWLAND, sea: false, C: { ...C, dig: 0 }, roll: 0 }).who, { div: 'd2', dug: true, hg: false });
});

test('a battle won at arrival: both sides’ losses sealed at once, the defender offline; merit, the march holding the hex, kept with its numbers', async () => {
  const db = world(), m = marchIn(db, { to: LOW });
  const r = await run(db, m.end, { roll: 0 }), [B] = battles(db);
  assert.deepEqual(r.ev.map(e => [e.k, e.ok, e.r]), [['arrive', true, { to: LOW, k: 'at', bt: B.id, win: true, p: B.p }]]);
  /* the battle kept: who, where, the odds, the roll, the numbers' version, what each side lost */
  assert.deepEqual({ reg: B.reg, t: B.t, c: B.c, a: B.a, d: B.d, x: B.x, ad: B.ad, dd: B.dd, dug: B.dug, hg: B.hg, nd: B.nd, win: B.win, roll: B.roll, cv: B.cv, g: B.g, sea: B.sea, by: B.by },
    { reg: REG, t: m.end, c: LOW, a: 'nA', d: 'nB', x: 'm1', ad: 'd1', dd: 'd1', dug: false, hg: false, nd: 2, win: true, roll: 0, cv: 9, g: LOWLAND, sea: false, by: 'test' });
  assert.deepEqual(B.ua, [{ m: TANK, mk: 1, c: 60 }]); assert.deepEqual(B.ud, [{ m: RIFLE, mk: 1, c: 200 }], 'B’s strongest division in range');
  assert.ok(B.gp > B.p, 'its Home Guard would have been weaker');
  const la = Math.round(60 * FT.lossRates(B.p, true).att), ld = 20;
  assert.deepEqual(B.lost, { a: la ? [{ div: 'd1', m: TANK, mk: 1, c: la }] : [], d: [{ div: 'd1', m: RIFLE, mk: 1, c: ld }] });
  /* the defender's losses: in its ledger, naming the battle, and its division; its record one revision up; d1 has fought
     its battle of this tick */
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - ld);
  assert.deepEqual(pageOf(db, 'nB').filter(e => e.k === 'lose').map(e => [e.m, e.c, e.r, e.o]), [[RIFLE, ld, B.id, 'resolver']]);
  const fb = get(db, 'caForces/nB');
  assert.deepEqual([fb.div.d1.s[0].u, fb.div.d2.s[0].u, fb.rv, fb.div.d1.df, fb.div.d2.df], [{ 1: 200 - ld }, { 1: 50 }, 8, m.end, undefined]);
  assert.equal(fb.div.d1.c, undefined, 'the loser’s commander banks nothing');
  /* the attacker's: its losses, its commander's merit (cmd.win, 2 days), still away, one revision up */
  const fa = get(db, 'caForces/nA');
  assert.equal(ledgerCount(get(db, 'caLedger/nA'), TANK, 1), 60 - la);
  assert.deepEqual([fa.div.d1.s[0].u[1], fa.div.d1.c.m, fa.div.d1.mr, fa.rv], [60 - la, 2, 'm1', 5]);
  /* the march holds the hex; its conquest counts in the cap by cw */
  const mm = get(db, 'caForces/nA/mar/m1');
  assert.deepEqual({ st: mm.st, w: mm.w, bt: mm.bt, cs: mm.cs, cw: mm.cw, ar: mm.ar, p: mm.p }, { st: 'in', w: true, bt: B.id, cs: false, cw: m.end, ar: m.end, p: B.p });
  /* fought once: the event is gone */
  assert.equal((await run(db, m.end + 1)).n, 0);
  assert.equal(battles(db).length, 1);
  /* a division's last battle stays through a change of divisions (functions/ca-div-core.js) */
  assert.equal(layoutRecord(layoutOf({ [RIFLE]: { 1: 400 } }, fb, [{ id: 'b1', at: 0 }])).div.d1.df, m.end);
});

test('a battle lost at arrival: the attacker home the whole way, its place released; the defender’s commander banks the victory', async () => {
  const db = world(), m = marchIn(db, { to: HILL });
  const r = await run(db, m.end, { roll: 0.999999 }), [B] = battles(db);
  assert.deepEqual(r.ev[0].r, { to: HILL, k: 'at', bt: B.id, win: false, p: B.p });
  assert.deepEqual([B.g, B.dd], [{ terrain: 'hills', forest: false }, 'd1'], 'fought on the hex’s own ground, by the division whose base stands on it');
  const la = Math.round(60 * 0.1), ld = Math.round(200 * FT.lossRates(B.p, false).def);
  assert.deepEqual(B.lost.a, [{ div: 'd1', m: TANK, mk: 1, c: la }]);
  assert.equal(ledgerCount(get(db, 'caLedger/nA'), TANK, 1), 60 - la);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - ld);
  assert.deepEqual([get(db, 'caForces/nB').div.d1.c.m, get(db, 'caForces/nB').div.d1.df], [2, m.end], 'the defence won: its commander banks the merit');
  assert.equal(get(db, 'caForces/nA').div.d1.c, undefined);
  const mm = get(db, 'caForces/nA/mar/m1'), hm = m.end + (m.end - m.at[0]);
  assert.deepEqual({ st: mm.st, w: mm.w, cs: mm.cs, bk: mm.bk, hm: mm.hm, gv: mm.gv }, { st: 'back', w: false, cs: false, bk: m.end, hm, gv: 0 });
  const due = get(db, 'caDue/' + mm.due);
  assert.deepEqual({ k: due.k, at: due.at, u: due.u, x: due.x, d: due.d }, { k: 'arrive', at: hm, u: 'nA', x: 'm1', d: undefined }, 'its way home, out of the ground’s reach');
  await assert.rejects(recall(db, m.end + 1), e => code(e) === 'ca_mar_home', 'on its way home already');
  /* home: the division free again, its losses kept */
  const h = await run(db, hm);
  assert.deepEqual(h.ev.map(e => e.r), [{ home: 'b1' }]);
  assert.equal(get(db, 'caForces/nA').div.d1.mr, undefined);
  assert.equal(get(db, 'caForces/nA').div.d1.s[0].u[1], 60 - la);
});

test('the Home Guard defends where no division is in range, and where every division is gone: no losses of its own, few to the attack', async () => {
  for (const [why, o] of [['far from every base', {}], ['no division left at all', { bForces: false, bBases: {} }]]) {
    for (const roll of [0, 0.999999]) {
      const db = world(o), before = structuredClone(get(db, 'caForces/nB')), m = marchIn(db, { to: FAR }), r = await run(db, m.end, { roll }), [B] = battles(db);
      assert.deepEqual({ dd: B.dd, hg: B.hg, dug: B.dug, ud: B.ud, nd: B.nd, gp: B.gp, lostD: B.lost.d }, { dd: '', hg: true, dug: false, ud: GUARD5, nd: 0, gp: B.p, lostD: [] }, why);
      assert.equal(r.ev[0].r.win, roll === 0);
      const rate = FT.lossRates(B.p, roll === 0), la = Math.round(60 * Math.min(rate.att, rate.def));
      assert.deepEqual(B.lost.a, la ? [{ div: 'd1', m: TANK, mk: 1, c: la }] : [], `${why}: a winner’s share, whoever wins`);
      assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400, `${why}: nothing out of the ledger`);
      assert.equal(pageOf(db, 'nB').filter(e => e.k === 'lose').length, 0);
      assert.deepEqual(get(db, 'caForces/nB'), before, `${why}: its army untouched, no merit, no revision`);
    }
  }
});

test('the Home Guard defends where it is stronger than the best division in range: never both together', async () => {
  const db = world({ bArmy: 100 }), m = marchIn(db, { to: LOW });
  await run(db, m.end, { roll: 0.999999 });
  const [B] = battles(db);
  assert.deepEqual([B.dd, B.hg, B.nd, B.ud], ['', true, 2, [{ m: RIFLE, mk: 1, c: 333 }, { m: TANK, mk: 1, c: 167 }]], '1,000 brigades: 500 units, against 200 rifles');
  assert.equal(B.gp, B.p);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400); assert.equal(get(db, 'caForces/nB').rv, 7, 'the divisions stay out of it');
  assert.equal(get(db, 'caForces/nB').div.d1.df, undefined, 'and are free for the next hex');
});

test('one battle a tick: a second hex gets the next-best division, then the Home Guard; a tick later the best again; one chain of seals', async () => {
  const atk = id => division(Number(id.slice(1)), [slot(TANK, 60)], { mr: 'm' + id.slice(1) });
  const db = world({ aUnits: { [TANK]: 240 }, aDivs: Object.fromEntries(['d1', 'd2', 'd3', 'd4'].map(id => [id, atk(id)])) });
  const m1 = marchIn(db, { id: 'm1', div: 'd1', to: LOW }), m2 = marchIn(db, { id: 'm2', div: 'd2', to: LOW2 });
  const m3 = marchIn(db, { id: 'm3', div: 'd3', to: LOW, t0: NOW + REST - MIN / 4 }), m4 = marchIn(db, { id: 'm4', div: 'd4', to: LOW2, t0: NOW + REST });
  assert.equal(m1.end, m2.end);
  const r = await run(db, m1.end, { roll: 0 });
  assert.deepEqual(r.ev.map(e => [e.ok, e.r.win]), [[true, true], [true, true]]);
  await run(db, m3.end, { roll: 0 }); await run(db, m4.end, { roll: 0 });
  const [b1, b2, b3, b4] = battles(db);
  assert.deepEqual([b1, b2, b3, b4].map(b => [b.x, b.dd, b.hg]), [['m1', 'd1', false], ['m2', 'd2', false], ['m3', '', true], ['m4', 'd1', false]],
    'd1 defends LOW; d2 LOW2 in the same tick; then neither is rested and the Home Guard holds; a tick after its battle d1 again');
  assert.deepEqual([b1.ud, b4.ud], [[{ m: RIFLE, mk: 1, c: 200 }], [{ m: RIFLE, mk: 1, c: 180 }]], 'the fourth meets the first one’s losses');
  assert.deepEqual([b1.lost.d[0].c, b2.lost.d[0].c, b3.lost.d, b4.lost.d[0].c], [20, 5, [], 18]);
  assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400 - 43);
  assert.deepEqual(pageOf(db, 'nB').filter(e => e.k === 'lose').map(e => [e.c, e.r]), [[20, b1.id], [5, b2.id], [18, b4.id]]);
  const head = get(db, 'caLedger/nB'), seq = pageOf(db, 'nB').map(e => e.n);
  assert.deepEqual(seq, [2, 3, 4], 'after the build, one after another'); assert.equal(head.n, 4);
  const fb = get(db, 'caForces/nB');
  assert.deepEqual([fb.div.d1.s[0].u[1], fb.div.d2.s[0].u[1], fb.div.d1.df, fb.div.d2.df, fb.rv], [162, 45, m4.end, m2.end, 10], 'one revision a battle a division fought');
});

test('interception: B’s division that reached the target first defends it dug in, wherever its base, and weighed with its bonus', async () => {
  const fight = async ({ conf = CONF, d1 = 200, bBases = { b1: FAR } } = {}) => {
    const db = world({ bUnits: { [RIFLE]: d1 + 50 }, bDivs: { d1: division(1, [slot(RIFLE, d1)]), d2: division(2, [slot(RIFLE, 50)], { mr: 'i1' }) }, bBases }), m = marchIn(db, { to: LOW });
    db.store.set('caForces/nB/mar/i1', { reg: REG, div: 'd2', k: 'mv', to: LOW, st: 'in', end: m.end - 5 * MIN, h: [LOW + 1, LOW], v: 1, t: NOW });
    await run(db, m.end, { conf, roll: 0.999999 });
    return battles(db)[0];
  };
  const flatConf = { v: 9, vals: { ...CONF.vals, 'battle.dig': undefined } };
  const dug = await fight(), flat = await fight({ conf: flatConf });
  assert.deepEqual([dug.dd, dug.dug, dug.nd, dug.ud], ['d2', true, 1, [{ m: RIFLE, mk: 1, c: 50 }]], 'the 50 who got there first; the 200 at home are out of range');
  close(dug.sd, flat.sd * 1.3, 'dug in: +30% with the made-up battle.dig');
  /* in range too: 55 at home against 50 dug in (+30%: 65) */
  const near = { d1: 55, bBases: { b1: BASE } };
  assert.deepEqual([(await fight(near)).dd, (await fight({ ...near, conf: flatConf })).dd], ['d2', 'd1'], 'its bonus decides it; without one, the 55');
});

test('a battle whose numbers are not all set is put off an hour, then fought', async () => {
  const db = world(), m = marchIn(db), bare = { v: 3, vals: VALS };
  const r = await run(db, m.end, { conf: bare });
  assert.equal(r.ev[0].ok, true); assert.ok(r.ev[0].r.later.includes('battle.tier.base'));
  const mm = get(db, 'caForces/nA/mar/m1'), due = get(db, 'caDue/' + mm.due);
  assert.deepEqual({ st: mm.st, cs: mm.cs, at: due.at, d: due.d }, { st: 'go', cs: true, at: m.end + FT.FIGHT_LATER, d: undefined });
  assert.equal(battles(db).length, 0); assert.equal(ledgerCount(get(db, 'caLedger/nB'), RIFLE, 1), 400);
  await assert.rejects(recall(db, m.end + 5), e => code(e) === 'ca_mar_late', 'no turning back before its battle');
  const f = await run(db, m.end + FT.FIGHT_LATER);
  assert.equal(f.ev[0].r.win, true); assert.equal(battles(db).length, 1);
  assert.equal(battles(db)[0].cv, 9, 'fought with the numbers of its own time');
});

test('dark: a real region’s resolver refuses while ca1 is off; no client reads the battles; the conquest cap counts a win', async () => {
  await assert.rejects(R.resolveRun(fakeDb(), 'meridian', { now: NOW, parts: OFF, conf: CONF }), e => code(e) === 'ca_off');
  assert.doesNotMatch(read('firestore.rules'), /caBattles/, 'no rule opens them: nobody but the admins reads a battle');
  assert.equal(FT.BATTLE_COL, 'caBattles');
  /* the cap: the departure reads the battles won in the last 21 hours */
  assert.match(read('functions/ca-march.js'), /where\('cw', '>', now - CONQ_WIN\)/);
  assert.match(read('functions/ca-march-due.js'), /fightAt\(tx, ev, m, L, ctx\)/);
  assert.ok(K.marchHome);
});

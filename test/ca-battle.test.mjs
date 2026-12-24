// The battle formula of Operation Citadel Ares (#788; functions/ca-battle.js, docs/ca-battle.md): each bucket's cap, the
// odds' limits, the counter table, terrain by branch, the tier promise, and the one module the game and the referee
// share. The numbers here are made up for the tests: the design's live only in the portal, never in this public
// repository (docs/ca-config.md).
//   node --test test/ca-battle.test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as B from '../functions/ca-battle.js';
import * as C from '../functions/ca-config-core.js';
import { current, lazyOf, OUT } from '../tools/ca-battle-lazy.mjs';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≈ ${b}`);

/* made-up numbers, none of them the design's */
const TEST = {
  'battle.odds.min': 0.05, 'battle.odds.max': 0.95,
  'battle.cap.forces': 1.4, 'battle.cap.situation': 0.5, 'battle.cap.ground': 0.6, 'battle.cap.support': 0.2,
  'battle.slow.floor': 0.65, 'battle.supply': 0.2, 'battle.sections.cap': 0.2,
  'battle.tier.base': [1, 2, 4, 6, 8, 10, 13, 16, 20, 25],
  'battle.air.at': 0.6, 'battle.air.bonus': 0.12, 'battle.bomb.max': 0.15,
  /* against infantry, tanks, artillery, ships, planes */
  'battle.counter.infantry': [0, -0.1, 0.05, 0, -0.05],
  'battle.counter.tanks': [0.2, 0, 0.1, 0, -0.15],
  'battle.counter.artillery': [0.05, 0.05, 0, 0, -0.1],
  'battle.counter.ships': [0, 0, 0, 0.1, -0.1],
  'battle.counter.planes': [0.05, 0.15, 0.1, 0.1, 0],
  /* lowland, hills, mountains, forest */
  'battle.terrain.infantry': [1, 1, 1, 1],
  'battle.terrain.tanks': [1, 0.9, 0.75, 0.8],
  'battle.terrain.artillery': [1, 1.1, 0.9, 0.9],
  'battle.terrain.planes': [1, 1, 1, 1]
};
const cfgOf = (over = {}) => B.cfgFrom(k => (k in over ? over[k] : TEST[k])).cfg;
const CFG = cfgOf();
const LAND = { terrain: 'lowland' };
const u = (branch, tier, count, more = {}) => ({ branch, tier, count, ...more });

test('the config holds every number the formula reads, with no value of the design in this repository', () => {
  for (const k of B.CFG_KEYS) {
    const e = C.ENTRIES[k];
    assert.ok(e, k + ' is an entry of functions/ca-config.json');
    assert.equal(e.part, 'ca1', k); assert.equal(e.issue, 788, k);
    assert.notEqual(e.secret, true, k + ': players see the odds panel’s buckets');
    if (k === 'battle.odds.min' || k === 'battle.odds.max') assert.ok('def' in e, k + ' has the public default #788 names');
    else assert.ok(!('def' in e), k + ': its value is set in the portal');
    assert.equal(C.valueError(e, TEST[k]), '', k + ': the test’s made-up number fits its range');
  }
  assert.deepEqual(Object.keys(C.ENTRIES).filter(k => k.startsWith('battle.') && !B.CFG_KEYS.includes(k)), ['battle.spread', 'battle.dig', 'battle.surprise'], 'no other battle number but the spread, digging in and the surprise, the resolver’s');
  assert.equal(C.ENTRIES['battle.odds.min'].def, 0.05); assert.equal(C.ENTRIES['battle.odds.max'].def, 0.95);
  assert.equal(C.ENTRIES['battle.tier.base'].rising, true);
  assert.deepEqual(C.ENTRIES['battle.tier.base'].len, [10, 10]);
  for (const b of B.BRANCHES) assert.deepEqual(C.ENTRIES['battle.counter.' + b].len, [5, 5], b);
  for (const b of B.FIGHTS.land) assert.deepEqual(C.ENTRIES['battle.terrain.' + b].len, [4, 4], b);
  assert.equal(C.ENTRIES['battle.terrain.ships'], undefined, 'a fleet never fights on land');
});

test('the formula refuses to run until every number it reads has a value, and says which have none', () => {
  const none = B.cfgFrom(() => undefined);
  assert.deepEqual(none.missing, [...B.CFG_KEYS]);
  assert.throws(() => B.battle({ units: [u('infantry', 1, 1)] }, {}, LAND, none.cfg), /ca_battle_cfg: no value yet for battle\.odds/);
  const some = B.cfgFrom(k => k === 'battle.supply' ? undefined : TEST[k]);
  assert.deepEqual(some.missing, ['battle.supply']);
  assert.throws(() => B.battle({}, {}, LAND, some.cfg), /battle\.supply/);
  assert.deepEqual(B.cfgFrom(k => TEST[k]).missing, []);
  assert.deepEqual(B.cfgGaps(CFG), []);
  assert.deepEqual(B.cfgGaps(cfgOf({ 'battle.odds.min': 0.9, 'battle.odds.max': 0.6 })), ['battle.odds'], 'limits the wrong way round');
  assert.deepEqual(B.cfgGaps(cfgOf({ 'battle.counter.tanks': [0.2, 0] })), ['battle.counter.tanks'], 'a row too short');
});

test('each battalion is scored on its own, and the side’s score is theirs added', () => {
  const def = { units: [u('infantry', 2, 30), u('artillery', 1, 10)] };
  const a = u('tanks', 3, 12, { exp: 1.1 }), b = u('infantry', 2, 40, { morale: 0.9 }), c = u('artillery', 2, 6);
  const all = B.battle({ units: [a, b, c] }, def, LAND, CFG).sides.att;
  const one = x => B.battle({ units: [x] }, def, LAND, CFG).sides.att.raw;
  close(all.raw, one(a) + one(b) + one(c), 'the whole is the sum of its battalions');
  close(all.raw, all.units.reduce((s, x) => s + x.s, 0));
  /* a battalion's score: count × base rating × forces × (1 + counter) × terrain × slowdowns */
  const t = all.units[0], mix = all.mix;
  close(mix.infantry + mix.artillery, 1, 'the defence’s strength by branch adds up to all of it');
  close(t.s, 12 * 4 * 1.1 * (1 + mix.infantry * 0.2 + mix.artillery * 0.1));
});

test('the forces bucket: experience × morale × role, at most its cap', () => {
  const f = x => B.battle({ units: [u('infantry', 1, 1, x)] }, {}, LAND, CFG).sides.att.units[0].f;
  close(f({}), 1, 'a battalion as it comes');
  close(f({ exp: 1.2, morale: 1.1, role: 1 }), 1.32);
  close(f({ exp: 1.3, morale: 1.2, role: 1.1 }), 1.4, 'never above the cap');
  close(f({ exp: 3, morale: 3, role: 3 }), 1.4);
  close(f({ exp: 0.8, morale: 0.5 }), 0.4, 'below 1 is not capped');
  close(f({ exp: -2 }), 1, 'a value that is not a factor counts as none');
});

test('situation and support are each added, not multiplied, and capped; air superiority is a support bonus', () => {
  const att = (situation, support) => B.battle({ units: [u('infantry', 1, 10)], situation, support }, {}, LAND, CFG).sides.att;
  let s = att([0.1, 0.2], []).situation;
  close(s.sum, 0.3); close(s.used, 0.3);
  s = att([0.3, 0.4, 0.2], []).situation;
  close(s.sum, 0.9); close(s.used, 0.5, 'situation at most its cap'); assert.equal(s.cap, 0.5);
  s = att([0.2, -0.5, NaN], []).situation;
  close(s.used, 0.2, 'what slows a side is a slowdown, never a bonus below 0');
  const sup = att([], [0.15, 0.15]).support;
  close(sup.used, 0.2, 'support at most its cap');
  /* both multiply the side: raw × (1 + situation) × (1 + support) */
  const r = B.battle({ units: [u('infantry', 1, 10)], situation: [0.1], support: [0.1] }, { units: [u('infantry', 1, 10)] }, LAND, CFG);
  close(r.att, r.sides.att.raw * 1.1 * 1.1);
  assert.equal(B.airBonus(0.59, CFG), 0); close(B.airBonus(0.6, CFG), 0.12); close(B.airBonus(1, CFG), 0.12);
  assert.equal(B.airBonus(NaN, CFG), 0);
});

test('the ground bucket is the defender’s, capped, and counts before terrain', () => {
  const r = B.battle({ units: [u('infantry', 1, 10)], ground: [0.5] }, { units: [u('infantry', 1, 10)], ground: [0.4, 0.4] }, { terrain: 'hills' }, CFG);
  close(r.sides.def.ground.sum, 0.8); close(r.sides.def.ground.used, 0.6, 'at most its cap');
  close(r.sides.att.ground.used, 0, 'an attacker has no ground bonus');
  close(r.def, r.sides.def.raw * 1.6 * 1.25, 'ground, then terrain');
  close(r.att, r.sides.att.raw);
});

test('today’s terrain stays: the defender gets hills ×1.25 and mountains ×1.92, halved by Mountain Troops, none at sea', () => {
  const game = gameSource(), m = /TERR_DEF=\[([^\]]*)\]/.exec(game);
  assert.ok(m, 'the game’s terrain table');
  const T = m[1].split(',').map(Number);
  assert.deepEqual([T[2], T[3], T[4]], [B.TERRAIN_DEF.lowland, B.TERRAIN_DEF.hills, B.TERRAIN_DEF.mountains], 'the game’s lowland, hills and mountains');
  const terr = (where, att = {}) => B.battle({ units: [u('infantry', 1, 1)], ...att }, { units: [u('infantry', 1, 1)] }, where, CFG).terrain;
  assert.equal(terr({ terrain: 'lowland' }), 1); assert.equal(terr({ terrain: 'hills' }), 1.25); assert.equal(terr({ terrain: 'mountains' }), 1.92);
  close(terr({ terrain: 'mountains' }, { mountainTroops: true }), 1.46, 'the advantage halved, as today');
  assert.equal(terr({ terrain: 'swamp' }), 1, 'land the formula does not know is lowland');
  assert.equal(B.battle({ units: [u('ships', 1, 1)] }, { units: [u('ships', 1, 1)] }, { sea: true, terrain: 'mountains' }, CFG).terrain, 1, 'none at sea');
});

test('the odds stay between the config’s lowest and highest', () => {
  const p = (a, d, over) => B.battle({ units: a }, { units: d }, LAND, over ? cfgOf(over) : CFG).p;
  close(p([u('tanks', 5, 500)], [u('infantry', 1, 1)]), 0.95, 'an overwhelming attack');
  close(p([u('infantry', 1, 1)], [u('tanks', 5, 500)]), 0.05, 'a hopeless one');
  close(p([u('infantry', 1, 10)], []), 0.95, 'nobody to defend');
  close(p([], [u('infantry', 1, 10)]), 0.05, 'nobody to attack');
  close(p([], []), 0.5, 'nobody at all');
  close(p([u('infantry', 1, 10)], [u('infantry', 1, 10)]), 0.5, 'even');
  close(p([u('tanks', 5, 500)], [u('infantry', 1, 1)], { 'battle.odds.max': 0.8 }), 0.8, 'the limits are the config’s');
  close(p([u('infantry', 1, 1)], [u('tanks', 5, 500)], { 'battle.odds.min': 0.2 }), 0.2);
  for (let i = 0; i < 200; i++) {
    const q = B.battle(randSide(i), randSide(i + 7), randWhere(i), CFG).p;
    assert.ok(q >= 0.05 && q <= 0.95, 'always within: ' + q);
  }
});

test('the counter table: each battalion’s counter is weighed by the other side’s strength by branch, both ways', () => {
  const c = (att, def) => B.battle({ units: att }, { units: def }, LAND, CFG).sides;
  close(c([u('tanks', 1, 1)], [u('infantry', 1, 10)]).att.units[0].c, 1.2, 'tanks against infantry alone');
  close(c([u('tanks', 1, 1)], [u('artillery', 1, 10)]).att.units[0].c, 1.1, 'against artillery');
  close(c([u('tanks', 1, 1)], [u('planes', 1, 10)]).att.units[0].c, 0.85, 'planes counter tanks');
  /* half the defence's strength infantry, half artillery: tier II infantry is worth twice tier I artillery */
  close(c([u('tanks', 1, 1)], [u('infantry', 2, 10), u('artillery', 1, 20)]).att.units[0].c, 1 + 0.5 * 0.2 + 0.5 * 0.1, 'weighed by strength, not by count');
  const s = c([u('tanks', 1, 10)], [u('infantry', 1, 10)]);
  close(s.def.units[0].c, 0.9, 'the defender’s infantry, against tanks');
  close(c([u('infantry', 1, 1)], []).att.units[0].c, 1, 'nothing to counter');
  /* the table is the config’s */
  const cfg = cfgOf({ 'battle.counter.tanks': [0.4, 0, 0, 0, 0] });
  close(B.battle({ units: [u('tanks', 1, 1)] }, { units: [u('infantry', 1, 1)] }, LAND, cfg).sides.att.units[0].c, 1.4);
});

test('terrain by branch: tanks slowed in mountains and forest, a liking above 1 counted apart, slowdowns never below the floor', () => {
  const one = (x, where, side = {}) => B.battle({ units: [x], ...side }, { units: [u('infantry', 1, 1)] }, where, CFG).sides.att.units[0];
  let t = one(u('tanks', 1, 1), { terrain: 'lowland' }); close(t.up, 1); close(t.slow, 1);
  t = one(u('tanks', 1, 1), { terrain: 'hills' }); close(t.slow, 0.9);
  t = one(u('tanks', 1, 1), { terrain: 'mountains' }); close(t.slow, 0.75);
  t = one(u('tanks', 1, 1), { terrain: 'lowland', forest: true }); close(t.slow, 0.8, 'in forest');
  t = one(u('tanks', 1, 1), { terrain: 'mountains', forest: true }); close(t.slow, 0.65, '0.75 × 0.8 = 0.6, held at the floor');
  t = one(u('infantry', 1, 1), { terrain: 'mountains', forest: true }); close(t.slow, 1, 'infantry does not mind');
  t = one(u('artillery', 1, 1), { terrain: 'hills' }); close(t.up, 1.1, 'artillery likes the hills'); close(t.slow, 1);
  /* out of supply costs once, whatever the cause; a battalion's own slowdowns (battered) and the side's (bombed) too */
  t = one(u('infantry', 1, 1), LAND, { outOfSupply: true }); close(t.slow, 0.8);
  t = one(u('infantry', 1, 1, { slow: [0.9] }), LAND, { outOfSupply: true }); close(t.slow, 0.72);
  t = one(u('tanks', 1, 1, { slow: [0.9] }), { terrain: 'mountains' }, { outOfSupply: true }); close(t.slow, 0.65, 'all together, at the floor');
  t = one(u('infantry', 1, 1, { slow: [1.5, -1, NaN] }), LAND); close(t.slow, 1, 'only factors below 1 slow');
  close(B.bombCut(1, CFG), 0.85); close(B.bombCut(0.5, CFG), 0.925); close(B.bombCut(3, CFG), 0.85); close(B.bombCut(-1, CFG), 1);
  const d = B.battle({ units: [u('infantry', 1, 1)] }, { units: [u('infantry', 1, 1)], slow: [B.bombCut(1, CFG)] }, LAND, CFG);
  close(d.sides.def.units[0].slow, 0.85, 'bombing slows the defence');
});

test('a fleet helps on land only by shore bombardment; at sea only ships and planes fight; what cannot fight is named', () => {
  let r = B.battle({ units: [u('ships', 3, 5), u('infantry', 1, 5), u('cavalry', 1, 5), u('tanks', 11, 5), u('tanks', 1, 0), null] }, {}, LAND, CFG);
  assert.deepEqual(r.sides.att.units.map(x => x.i), [1]);
  assert.deepEqual(r.sides.att.skipped, [
    { i: 0, why: 'a fleet helps on land only by shore bombardment' }, { i: 2, why: 'no such branch' },
    { i: 3, why: 'no such tier' }, { i: 4, why: 'no units' }, { i: 5, why: 'not a battalion' }]);
  r = B.battle({ units: [u('ships', 1, 5), u('planes', 1, 5), u('infantry', 1, 5)] }, { units: [u('ships', 1, 5)] }, { sea: true }, CFG);
  assert.deepEqual(r.sides.att.units.map(x => x.branch), ['ships', 'planes']);
  assert.deepEqual(r.sides.att.skipped, [{ i: 2, why: 'cannot fight at sea' }]);
  assert.ok(r.sides.att.units.every(x => x.up === 1 && x.slow === 1), 'no terrain at sea');
  close(r.sides.att.units[0].c, 1.1, 'ships against ships, by the table');
});

test('the tier promise: a fully upgraded model stays below a fresh model of the next tier, on the base rating', () => {
  for (let t = 1; t < B.TIERS; t++) {
    const full = B.baseRating({ tier: t, sections: 5 }, CFG), next = B.baseRating({ tier: t + 1, sections: 0 }, CFG);
    assert.ok(full < next, `tier ${t} fully upgraded ${full} < tier ${t + 1} fresh ${next}`);
    close(full, TEST['battle.tier.base'][t - 1] * 1.2, 'sections add at most their cap, Gold-Plated Specifications among them');
  }
  close(B.baseRating({ tier: 3, sections: 0.1 }, CFG), 4.4, 'below the cap, what the sections give');
  assert.equal(B.baseRating({ tier: 0 }, CFG), 0); assert.equal(B.baseRating({ tier: 11 }, CFG), 0);
  assert.deepEqual(B.cfgProblems(CFG), []);
  /* a table that breaks it is named, tier by tier */
  const bad = B.cfgProblems(cfgOf({ 'battle.tier.base': [1, 2, 4, 4.5, 8, 10, 13, 16, 20, 25] }));
  assert.equal(bad.length, 1);
  assert.match(bad[0], /tier promise: a fully upgraded tier III model \(4\.8\) would match or beat a fresh tier IV model \(4\.5\)/);
  assert.equal(B.cfgProblems(cfgOf({ 'battle.sections.cap': 1 })).length, 9, 'sections worth double: every tier');
  assert.match(B.cfgProblems(cfgOf({ 'battle.odds.min': 0.5, 'battle.odds.max': 0.5 }))[0], /lowest chance .* must be below the highest/);
  /* whatever the numbers, a set with no problem keeps the promise, and one that breaks it has one */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) {
    const T = []; let x = 0.5 + rnd(); for (let t = 0; t < 10; t++) { T.push(Math.round(x * 100) / 100); x *= 1 + rnd() * 0.8; }
    const cfg = cfgOf({ 'battle.tier.base': T, 'battle.sections.cap': Math.round(rnd() * 60) / 100 });
    const holds = [...Array(9)].every((_, t) => B.baseRating({ tier: t + 1, sections: 9 }, cfg) < B.baseRating({ tier: t + 2 }, cfg));
    assert.equal(B.cfgProblems(cfg).length === 0, holds, JSON.stringify(T));
  }
  /* only what is there is judged: half a table is no problem yet */
  assert.deepEqual(B.cfgProblems(B.cfgFrom(k => k === 'battle.tier.base' ? undefined : TEST[k]).cfg), []);
});

test('one module for the game and the referee: the game’s lazy page is written from it, and gives the same odds', () => {
  assert.equal(read(OUT), current(), 'game/lazy/cabattle.js is current: run node tools/ca-battle-lazy.mjs');
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(read(OUT), ctx);
  const L = ctx.window.EdictumLazy.cabattle({});
  assert.deepEqual(Object.keys(L).sort(), Object.keys(B).sort(), 'every export of the module');
  const Lcfg = L.cfgFrom(k => TEST[k]).cfg;
  for (let i = 0; i < 300; i++) {
    const a = randSide(i), d = randSide(i + 13), w = randWhere(i);
    const x = B.battle(a, d, w, CFG), y = L.battle(a, d, w, Lcfg);
    assert.equal(y.p, x.p); assert.equal(y.att, x.att); assert.equal(y.def, x.def);
  }
  assert.throws(() => lazyOf("import x from './y.js';\nexport const A = 1;"), /imports something/);
  assert.throws(() => lazyOf('export default 1;'), /only export const/);
});

test('the formula is pure: no clock, no dice, no imports, nothing of the game or the browser', () => {
  const src = read('functions/ca-battle.js');
  for (const bad of [/\bMath\.random\b/, /\bDate\b/, /\bperformance\b/, /^\s*import\s/m, /\brequire\(/, /\bwindow\b/, /\bdocument\b/, /\bglobalThis\b/, /\bprocess\b/, /\bS\.nation\b/])
    assert.doesNotMatch(src, bad, String(bad));
  const a = randSide(3), d = randSide(4), w = randWhere(5);
  assert.deepEqual(B.battle(a, d, w, CFG), B.battle(a, d, w, CFG), 'the same battle, the same answer');
});

test('the game reaches it only where Citadel Ares 1 is on, and nothing fights a real battle with it yet', () => {
  const part = read('game/parts/js/2026-12-13-ca-battle.js');
  const run = on => {
    const asked = [], ctx = { window: {}, LZ_API: {}, caHere: p => on && p === 'ca1', lzMod: n => { asked.push(n); return { cfgFrom: B.cfgFrom }; }, caCfg: k => TEST[k] };
    vm.runInNewContext(part + ';this.caBattle=caBattle;this.caBattleCfg=caBattleCfg;', ctx);
    return { ctx, asked };
  };
  const off = run(false);
  assert.equal(off.ctx.caBattle(), null); assert.equal(off.ctx.caBattleCfg(), null);
  assert.deepEqual(off.asked, [], 'a real region fetches nothing');
  assert.equal(typeof off.ctx.LZ_API.cabattle, 'function', 'the page is lent nothing: it needs nothing of the game');
  assert.equal(JSON.stringify(off.ctx.LZ_API.cabattle()), '{}');
  const on = run(true);
  assert.ok(on.ctx.caBattle()); assert.deepEqual(on.asked, ['cabattle']);
  assert.deepEqual(on.ctx.caBattleCfg().missing, [], 'its numbers from the config this page follows');
  /* nothing but the config's save check imports it on the server, and nothing in the game calls it but its own part */
  const fns = ['index.js', 'admin.js', 'war-rules.js', 'forbidden.js', 'forbidden-tick.js'].map(f => read('functions/' + f)).join('\n');
  assert.doesNotMatch(fns, /ca-battle/);
  assert.match(read('functions/ca-config.js'), /from '\.\/ca-battle\.js'/);
  const game = gameSource().replace(part, '');
  assert.doesNotMatch(game, /caBattle\(|lzMod\('cabattle'\)/);
});

/* random battles for the comparisons: a fixed seed, so a failure can be run again */
function rng(seed) { let s = (seed * 7919 + 17) % 2147483647 || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
function randSide(seed) {
  const r = rng(seed), n = Math.floor(r() * 5);
  return {
    units: [...Array(n)].map(() => ({ branch: B.BRANCHES[Math.floor(r() * 5)], tier: 1 + Math.floor(r() * 10), count: Math.floor(r() * 60), sections: r() * 0.4, exp: 0.7 + r() * 0.8, morale: 0.6 + r() * 0.8, role: 0.9 + r() * 0.3, slow: r() < 0.3 ? [0.8] : [] })),
    situation: [r() * 0.3, r() * 0.3], support: [r() * 0.2], ground: [r() * 0.5, r() * 0.5], outOfSupply: r() < 0.2, mountainTroops: r() < 0.2, slow: r() < 0.2 ? [0.9] : []
  };
}
function randWhere(seed) { const r = rng(seed + 99); return r() < 0.2 ? { sea: true } : { terrain: B.TERRAINS[Math.floor(r() * 3)], forest: r() < 0.3 }; }

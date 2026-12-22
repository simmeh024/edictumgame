// GENERATED from functions/ca-battle.js by tools/ca-battle-lazy.mjs: do not edit. After changing functions/ca-battle.js, run
//   node tools/ca-battle-lazy.mjs
// The battle formula of Operation Citadel Ares as a lazy page (docs/ca-battle.md): the very module the referee imports.
(window.EdictumLazy||(window.EdictumLazy={})).cabattle=function(G){
'use strict';
const {} = G;
// The battle formula of Operation Citadel Ares (#788; docs/ca-battle.md): one pure module, which the referee imports and
// the game runs as its lazy page cabattle (game/lazy/cabattle.js, written from this file by node tools/ca-battle-lazy.mjs,
// so the two can never differ). It imports nothing and reads no clock and no dice: the same battle with the same numbers
// gives the same odds wherever it runs. Its numbers are the server config's (functions/ca-config.json, docs/ca-config.md),
// handed in as cfg (cfgFrom). Nothing fights a real battle with it yet: the resolver will (part 1d).
//
// How a side is scored (ideas 463, 464, 476, 10 and 11):
//   - every battalion on its own: count × base rating × forces × (1 + counter) × terrain by branch, with its slowdowns;
//     then the battalions' scores are added;
//   - the base rating is the tier's, raised by the model's sections, at most by the sections' cap (the tier promise);
//   - four capped buckets: forces (experience × morale × role, per battalion), situation and support (each side's,
//     added together), ground (the defender's, before terrain);
//   - today's terrain stays (hills ×1.25, mountains ×1.92, halved by the attacker's Mountain Troops);
//   - slowdowns together never go below a floor; out of supply counts once;
//   - the odds stay between the config's lowest and highest.

/* the five branches, one per workshop of the Design Bureau */
const BRANCHES = Object.freeze(['infantry', 'tanks', 'artillery', 'ships', 'planes']);
/* who fights where: a fleet helps a land battle only through shore bombardment, which is a situation bonus */
const FIGHTS = Object.freeze({ land: Object.freeze(['infantry', 'tanks', 'artillery', 'planes']), sea: Object.freeze(['ships', 'planes']) });
/* the land a battle is fought on, and today's terrain for the defender: game/parts/js/0050-war-alliances-and-spies.js
   TERR_DEF[2..4], which test/ca-battle.test.mjs keeps equal. Forest is a biome on top of it. */
const TERRAINS = Object.freeze(['lowland', 'hills', 'mountains']);
const TERRAIN_DEF = Object.freeze({ lowland: 1, hills: 1.25, mountains: 1.92 });
const TIERS = 10;
const BUCKETS = Object.freeze(['forces', 'situation', 'ground', 'support']);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/* the config's keys the formula reads (functions/ca-config.json, part ca1) */
const CFG_KEYS = Object.freeze([
  'battle.odds.min', 'battle.odds.max',
  'battle.cap.forces', 'battle.cap.situation', 'battle.cap.ground', 'battle.cap.support',
  'battle.slow.floor', 'battle.supply', 'battle.sections.cap', 'battle.tier.base',
  'battle.air.at', 'battle.air.bonus', 'battle.bomb.max',
  ...BRANCHES.map(b => 'battle.counter.' + b),
  ...FIGHTS.land.map(b => 'battle.terrain.' + b)
]);
/* the share of a unit's weaknesses its self-defence takes away, level I to V (#815, docs/ca-sections.md). The formula
   runs without it: self-defence then shrinks no weakness, so it is never among the missing */
const WEAK_KEY = 'section.weak';

const fin = x => typeof x === 'number' && Number.isFinite(x);
const pos = (x, d = 0) => fin(x) && x >= 0 ? x : d;
const r2 = x => Math.round(x * 100) / 100;
const pc = x => Math.round(x * 1000) / 10 + '%';
const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(fin);

/* the formula's numbers from the config, as get(key) gives each (the server: cfg.vals[key]; the game: caCfg(key)).
   missing lists the keys with no value yet: the formula refuses to run until it is empty. */
function cfgFrom(get) {
  const v = Object.create(null), missing = [];
  for (const k of CFG_KEYS) {
    const x = get(k);
    if (x === undefined || x === null) missing.push(k);
    else v[k] = Array.isArray(x) ? x.slice() : x;
  }
  const cfg = {
    odds: [v['battle.odds.min'], v['battle.odds.max']],
    cap: { forces: v['battle.cap.forces'], situation: v['battle.cap.situation'], ground: v['battle.cap.ground'], support: v['battle.cap.support'] },
    slowFloor: v['battle.slow.floor'],
    supply: v['battle.supply'],
    sectionsCap: v['battle.sections.cap'],
    tierBase: v['battle.tier.base'],
    air: { at: v['battle.air.at'], bonus: v['battle.air.bonus'] },
    bombMax: v['battle.bomb.max'],
    counter: Object.fromEntries(BRANCHES.map(b => [b, v['battle.counter.' + b]])),
    terrain: Object.fromEntries(FIGHTS.land.map(b => [b, v['battle.terrain.' + b]]))
  };
  const weak = get(WEAK_KEY);
  if (Array.isArray(weak)) cfg.weakCut = weak.slice();
  return { cfg, missing };
}

/* what is wrong with a whole set of numbers, in words, beyond each number's own range (the config checks those): the
   portal refuses to save a set with any (functions/ca-config.js). Only what is there is checked, so a table half typed
   in is judged as far as it goes. */
function cfgProblems(cfg) {
  const out = [];
  const [lo, hi] = (cfg && cfg.odds) || [];
  if (fin(lo) && fin(hi) && !(lo < hi)) out.push(`The lowest chance of an attack (${pc(lo)}) must be below the highest (${pc(hi)}).`);
  /* the tier promise (464): a fully upgraded model never matches a fresh model of the next tier, on the base rating */
  const T = cfg && cfg.tierBase, sc = cfg && cfg.sectionsCap;
  if (nums(T, TIERS) && fin(sc)) {
    for (let t = 1; t < TIERS; t++) {
      const full = T[t - 1] * (1 + sc);
      if (!(full < T[t])) out.push(`The tier promise: a fully upgraded tier ${ROMAN[t - 1]} model (${r2(full)}) would match or beat a fresh tier ${ROMAN[t]} model (${r2(T[t])}).`);
    }
  }
  return out;
}

/* the pieces of cfg the formula cannot run without, by key (empty: it runs) */
function cfgGaps(cfg) {
  const gaps = [];
  const need = (ok, k) => { if (!ok) gaps.push(k); };
  need(cfg && nums(cfg.odds, 2) && cfg.odds[0] >= 0 && cfg.odds[1] <= 1 && cfg.odds[0] < cfg.odds[1], 'battle.odds');
  for (const b of ['forces', 'situation', 'ground', 'support']) need(cfg && cfg.cap && fin(cfg.cap[b]) && cfg.cap[b] >= 0, 'battle.cap.' + b);
  need(cfg && fin(cfg.slowFloor) && cfg.slowFloor > 0 && cfg.slowFloor <= 1, 'battle.slow.floor');
  need(cfg && fin(cfg.supply) && cfg.supply >= 0 && cfg.supply < 1, 'battle.supply');
  need(cfg && fin(cfg.sectionsCap) && cfg.sectionsCap >= 0, 'battle.sections.cap');
  need(cfg && nums(cfg.tierBase, TIERS) && cfg.tierBase.every(x => x > 0), 'battle.tier.base');
  need(cfg && cfg.air && fin(cfg.air.at) && fin(cfg.air.bonus), 'battle.air');
  need(cfg && fin(cfg.bombMax) && cfg.bombMax >= 0 && cfg.bombMax < 1, 'battle.bomb.max');
  for (const b of BRANCHES) need(cfg && cfg.counter && nums(cfg.counter[b], BRANCHES.length) && cfg.counter[b].every(x => x > -1), 'battle.counter.' + b);
  for (const b of FIGHTS.land) need(cfg && cfg.terrain && nums(cfg.terrain[b], 4) && cfg.terrain[b].every(x => x > 0), 'battle.terrain.' + b);
  return gaps;
}

/* a model's base rating: its tier's, raised by its sections (every section's bonus added, Gold-Plated Specifications
   among them), never by more than the sections' cap */
function baseRating(u, cfg) {
  const t = Number.isInteger(u && u.tier) && u.tier >= 1 && u.tier <= TIERS ? u.tier : 0;
  if (!t) return 0;
  return cfg.tierBase[t - 1] * (1 + Math.min(cfg.sectionsCap, pos(u.sections)));
}

/* a battalion's counter against one branch: its row's value, and a weakness (below 0) shrunk by its model's self-defence
   level (sd, 1 to 5: #815). A strength is never touched */
function counterOf(u, x, cfg) {
  if (!(x < 0) || !Array.isArray(cfg.weakCut) || !Number.isInteger(u && u.sd) || u.sd < 1) return x;
  return x * (1 - Math.max(0, Math.min(1, pos(cfg.weakCut[u.sd - 1]))));
}

/* a bucket's bonuses added together, at most its cap. Bonuses are 0 or more: what slows a side is a slowdown (slow),
   which has its floor. */
function bucket(items, cap) {
  const list = Array.isArray(items) ? items : [];
  const sum = list.reduce((s, x) => s + pos(x), 0);
  return { sum, used: Math.min(cap, sum), cap };
}

/* the support bonus air superiority gives a land attack: the config's bonus once the side holds at least its share of
   the air (476) */
function airBonus(share, cfg) { return fin(share) && share >= cfg.air.at ? cfg.air.bonus : 0; }
/* the slowdown bombing puts on a defence, at full effect (1) the config's most (476) */
function bombCut(effect, cfg) { return 1 - cfg.bombMax * Math.max(0, Math.min(1, fin(effect) ? effect : 0)); }

/* terrain by branch (11): the branch's own factor on the battle's land, times its factor in forest */
function terrainOf(branch, where, cfg) {
  const row = cfg.terrain[branch];
  if (!row) return 1;
  const i = TERRAINS.indexOf(where.terrain);
  return row[i < 0 ? 0 : i] * (where.forest ? row[3] : 1);
}

/* each branch's share of a side's strength on the base rating, which the other side's counters are weighed by */
function mixOf(units, cfg) {
  const m = Object.fromEntries(BRANCHES.map(b => [b, 0]));
  let all = 0;
  for (const u of units) { const v = pos(u.count) * baseRating(u, cfg); m[u.branch] += v; all += v; }
  if (all > 0) for (const b of BRANCHES) m[b] /= all;
  return { m, all };
}

/* the battalions of a side that fight here; the rest are named, with why */
function fighting(side, where) {
  const ok = [], skipped = [];
  const can = where.sea ? FIGHTS.sea : FIGHTS.land;
  (Array.isArray(side && side.units) ? side.units : []).forEach((u, i) => {
    const why = !u || typeof u !== 'object' ? 'not a battalion'
      : !BRANCHES.includes(u.branch) ? 'no such branch'
      : !can.includes(u.branch) ? (u.branch === 'ships' ? 'a fleet helps on land only by shore bombardment' : 'cannot fight at sea')
      : !(Number.isInteger(u.tier) && u.tier >= 1 && u.tier <= TIERS) ? 'no such tier'
      : !(pos(u.count) > 0) ? 'no units' : '';
    if (why) skipped.push({ i, why }); else ok.push({ i, u });
  });
  return { ok, skipped };
}

function score(side, foe, where, cfg, defending) {
  const { ok, skipped } = fighting(side, where);
  const mix = mixOf(foe.map(x => x.u), cfg);
  const supply = side && side.outOfSupply ? 1 - cfg.supply : 1;
  const sideSlow = (Array.isArray(side && side.slow) ? side.slow : []).reduce((p, x) => p * (fin(x) && x > 0 && x < 1 ? x : 1), 1);
  const units = ok.map(({ i, u }) => {
    const r = baseRating(u, cfg);
    const f = Math.min(cfg.cap.forces, pos(u.exp, 1) * pos(u.morale, 1) * pos(u.role, 1));
    const row = cfg.counter[u.branch];
    const c = 1 + (mix.all > 0 ? BRANCHES.reduce((s, b, j) => s + mix.m[b] * counterOf(u, row[j], cfg), 0) : 0);
    const tb = where.sea ? 1 : terrainOf(u.branch, where, cfg);
    const own = (Array.isArray(u.slow) ? u.slow : []).reduce((p, x) => p * (fin(x) && x > 0 && x < 1 ? x : 1), 1);
    const up = tb > 1 ? tb : 1;
    const slow = Math.max(cfg.slowFloor, (tb < 1 ? tb : 1) * supply * sideSlow * own);
    const s = pos(u.count) * r * f * c * up * slow;
    return { i, branch: u.branch, s, r, f, c, up, slow };
  });
  const raw = units.reduce((t, x) => t + x.s, 0);
  const situation = bucket(side && side.situation, cfg.cap.situation);
  const support = bucket(side && side.support, cfg.cap.support);
  const ground = defending ? bucket(side && side.ground, cfg.cap.ground) : bucket([], cfg.cap.ground);
  return { raw, units, skipped, mix: mix.m, situation, support, ground };
}

/* One battle on one hex: the attacker's chance to win, and how it was reached.
   att, def: { units: [{ branch, tier, count, sections, sd, exp, morale, role, slow }], situation: [bonus…], support: [bonus…],
               ground: [bonus…] (the defender's), outOfSupply, slow: [factor…], mountainTroops (the attacker's) }
     sections is the sum of the model's section bonuses (0.06 a section at gold), sd its self-defence level (0 to 5;
     none: 0), which shrinks its weaknesses (counterOf); exp, morale and role are factors around
     1; slow lists the battalion's (or the side's) slowdowns, each a factor below 1 (battered, bombed…).
   where: { sea: false, terrain: 'lowland' | 'hills' | 'mountains', forest: false }
   cfg: cfgFrom(get).cfg, complete (cfgGaps empty). */
function battle(att, def, where, cfg) {
  const gaps = cfgGaps(cfg);
  if (gaps.length) throw new Error('ca_battle_cfg: no value yet for ' + gaps.join(', '));
  const at = where && typeof where === 'object' ? { sea: where.sea === true, terrain: TERRAINS.includes(where.terrain) ? where.terrain : 'lowland', forest: where.forest === true } : { sea: false, terrain: 'lowland', forest: false };
  const fa = fighting(att, at).ok, fd = fighting(def, at).ok;
  const A = score(att, fd, at, cfg, false), D = score(def, fa, at, cfg, true);
  let terrain = at.sea ? 1 : TERRAIN_DEF[at.terrain];
  if (!at.sea && att && att.mountainTroops === true) terrain = 1 + (terrain - 1) / 2;
  const a = A.raw * (1 + A.situation.used) * (1 + A.support.used);
  const d = D.raw * (1 + D.ground.used) * terrain * (1 + D.situation.used) * (1 + D.support.used);
  const [lo, hi] = cfg.odds;
  const p = Math.max(lo, Math.min(hi, a + d > 0 ? a / (a + d) : 0.5));
  return { p, att: a, def: d, terrain, sides: { att: A, def: D } };
}
return Object.freeze({BRANCHES, FIGHTS, TERRAINS, TERRAIN_DEF, TIERS, BUCKETS, CFG_KEYS, WEAK_KEY, cfgFrom, cfgProblems, cfgGaps, baseRating, counterOf, bucket, airBonus, bombCut, battle});
};

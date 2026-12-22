// GENERATED from functions/ca-crew-core.js by tools/ca-crew-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-crew-lazy.mjs
// The soldiers, manpower and crews rules of Operation Citadel Ares as a lazy page (docs/ca-manpower.md).
(window.EdictumLazy||(window.EdictumLazy={})).cacrewcore=function(G){
'use strict';
const {} = G;
/* Soldiers, manpower and crews: the rules (#803; docs/ca-manpower.md; ideas 4, 46, 478 and 479 in the private design
   document). One pure module, with no import, no clock and no Firebase: the game runs it (game/lazy/cacrewcore.js,
   written from this file by node tools/ca-crew-lazy.mjs), and the server's later parts run it too (#804's upkeep and base
   morale count soldiers by it), so a page never counts soldiers differently from the server.

   - **Crews.** Every unit has a crew. For counting soldiers one unit stands for a company or a battalion of 150 to 800
     people (idea 479): its branch's crew at its tier (crew.infantry, crew.tanks, crew.artillery; the last value for any
     tier after the list). Tanks and guns need fewer soldiers than small arms, and higher tiers fewer than lower ones.
   - **Soldiers at a base.** A base houses the soldiers of its divisions and of its reserve (idea 46), and shows them as
     a city shows its people: "Fort Ardent · 46,000 soldiers". They keep counting in their home cities (idea 479): no
     person moves, so a nation's population is the same with an army or without one. Units no base holds yet (a nation
     with no base) are counted apart, as waiting.
   - **Wounded crew** (a battalion's wc, functions/ca-div-core.js) are counted apart: they go back to the manpower pool and
     do not count against it (idea 465). Battles make them (#830, functions/ca-loss-core.js), and they are healed after a
     while (wh). The soldiers killed come off the pool, until the young fill their places (the army record's kd).
   - **The manpower pool** (ideas 4 and 479): the people of fighting age (manpower.ages, from the age pyramid of the echo
     of war, so a war's thin years make a hollow class) times a mobilisation rate (manpower.rate), the higher one with
     Conscription. The screen shows it only as a warning (idea 478): an army or an order past the pool is never refused.

   Planes and ships are not land units: their branches have no crew here yet (part 2), so they count as units with no
   soldiers. */

/* the branches with a crew, and the config's keys (functions/ca-config.json, part ca1) */
const CREW_BRANCHES = Object.freeze(['infantry', 'tanks', 'artillery']);
const CREW_CFG = Object.freeze({ infantry: 'crew.infantry', tanks: 'crew.tanks', artillery: 'crew.artillery', ages: 'manpower.ages', rate: 'manpower.rate' });
const CREW_KEYS = Object.freeze(Object.values(CREW_CFG));
/* a unit's crew is at least this and at most this many soldiers (idea 479); the config's range is the same */
const CREW_MIN = 150;
const CREW_MAX = 800;
/* the age pyramid's years (the echo of war's rows: ages 0 to 79) */
const AGES = 80;

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const countOk = c => Number.isInteger(c) && c > 0 && c <= 1e6;
const markOk = k => /^[1-9][0-9]{0,2}$/.test(String(k));
const crewList = v => (Array.isArray(v) && v.length > 0 && v.every(x => Number.isInteger(x) && x >= CREW_MIN && x <= CREW_MAX) ? v : null);
const agesOk = v => Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x >= 0 && x < AGES) && v[0] <= v[1];
const rateOk = v => Array.isArray(v) && v.length === 2 && v.every(x => fin(x) && x >= 0 && x <= 1) && v[0] <= v[1];

/* every number this module reads is set and well formed (the game shows "not ready yet" otherwise) */
const crewReady = vals => !!vals && CREW_BRANCHES.every(b => crewList(vals[CREW_CFG[b]])) && agesOk(vals[CREW_CFG.ages]) && rateOk(vals[CREW_CFG.rate]);

/* the soldiers one unit of model M ({branch, tier}) stands for: its branch's crew at its tier, the last value for any
   tier after the list; 0 for a branch with no crew (planes, ships) or while the numbers are not set */
function crewOf(vals, M) {
  const b = M && CREW_BRANCHES.includes(M.branch) ? M.branch : '', list = b ? crewList(vals && vals[CREW_CFG[b]]) : null;
  if (!list) return 0;
  const t = Number.isInteger(M.tier) && M.tier >= 1 ? M.tier : 1;
  return list[Math.min(t, list.length) - 1];
}
/* the units of a {mark: count} map, well formed only */
const unitsIn = u => (plain(u) ? Object.keys(u).filter(markOk).reduce((t, k) => t + (countOk(u[k]) ? u[k] : 0), 0) : 0);
/* a battalion's soldiers: its units times its model's crew (cat: the catalogue, {model: {branch, tier}}) */
function slotSoldiers(vals, cat, sl) {
  const M = sl && plain(cat) && has(cat, sl.m) ? cat[sl.m] : null;
  return M ? unitsIn(sl.u) * crewOf(vals, M) : 0;
}
/* a battalion's wounded soldiers at a time (#830): its wc until they are healed (wh); with no time given, or none kept, as
   they lie */
const woundedAt = (sl, now) => (sl && Number.isInteger(sl.wc) && sl.wc > 0 && !(fin(now) && fin(sl.wh) && now >= sl.wh) ? sl.wc : 0);
/* the soldiers killed in battle whose places the young have not filled yet (#830): kd on the army record, {n, t, h}: n at
   the time t, half as many every h ms after it */
const deadAt = (kd, now) => (plain(kd) && fin(kd.n) && kd.n > 0 && fin(kd.t) && fin(kd.h) && kd.h > 0 ? kd.n * 2 ** (-Math.max(0, (fin(now) ? now : kd.t) - kd.t) / kd.h) : 0);
/* k more killed at a time, half of the places filling every h ms → the record's kd, or null when there are none */
function deadAdd(kd, k, at, h) {
  const n = Math.round(deadAt(kd, at) + (Number.isInteger(k) && k > 0 ? k : 0));
  return n > 0 && fin(at) && fin(h) && h > 0 ? { n, t: at, h } : null;
}

/* a nation's soldiers, from its layout (functions/ca-div-core.js layoutOf: {divs, rs, loose, bases}): in all, at each
   base (its divisions and its reserve) and waiting for a base (loose units). Each figure: {soldiers, units, wounded}.
   → {soldiers, units, wounded, bases: {id: figure}, loose: figure}; every base of the layout is listed, empty ones
   with zeros. now: the time, for the wounded healed since (#830) */
function armySoldiers(vals, cat, L, now) {
  const zero = () => ({ soldiers: 0, units: 0, wounded: 0 });
  const A = plain(L) ? L : {}, bases = {}, loose = zero(), all = zero();
  for (const b of Array.isArray(A.bases) ? A.bases : []) if (typeof b === 'string' && b && b !== '__proto__') bases[b] = zero();
  const add = (f, sl) => { const n = unitsIn(sl && sl.u), s = slotSoldiers(vals, cat, sl), w = woundedAt(sl, now); f.units += n; f.soldiers += s; f.wounded += w; all.units += n; all.soldiers += s; all.wounded += w; };
  const at = b => (typeof b === 'string' && has(bases, b) ? bases[b] : loose);
  for (const d of Object.values(plain(A.divs) ? A.divs : {})) for (const sl of Array.isArray(d && d.s) ? d.s : []) add(at(d.b), sl);
  for (const [b, list] of Object.entries(plain(A.rs) ? A.rs : {})) for (const sl of Array.isArray(list) ? list : []) add(at(b), sl);
  for (const [m, u] of Object.entries(plain(A.loose) ? A.loose : {})) add(loose, { m, u });
  return { ...all, bases, loose };
}

/* ── the manpower pool ── */
/* the share of a nation's people of fighting age: ages, each year's share of the people from 0 to AGES − 1 (the game's
   age pyramid, its hollow classes included: ecShape), summed over the config's ages (manpower.ages, both counted).
   null while the numbers are not set or there are no people */
function fightShare(vals, ages) {
  const span = vals && vals[CREW_CFG.ages];
  if (!agesOk(span) || !Array.isArray(ages) || !ages.length) return null;
  let all = 0, fit = 0;
  ages.slice(0, AGES).forEach((x, a) => { const v = fin(x) && x > 0 ? x : 0; all += v; if (a >= span[0] && a <= span[1]) fit += v; });
  return all > 0 ? fit / all : null;
}
/* the mobilisation rate: the share of the people of fighting age the pool holds, the higher one with Conscription */
function mpRate(vals, conscription) {
  const r = vals && vals[CREW_CFG.rate];
  return rateOk(r) ? r[conscription ? 1 : 0] : null;
}
/* the pool: people (a whole number of them) × the fighting-age share × the rate, rounded down, less the soldiers killed in
   battle whose places are not filled yet (dead: deadAt). null while a number is not set */
function poolOf(vals, { people, fight, conscription, dead } = {}) {
  const r = mpRate(vals, !!conscription);
  if (r === null || !fin(people) || !fin(fight)) return null;
  return Math.max(0, Math.floor(Math.max(0, people) * Math.min(1, Math.max(0, fight)) * r + 1e-9) - (fin(dead) && dead > 0 ? Math.round(dead) : 0));
}
/* an army of used soldiers, and an order that adds add more, against the pool: {pool, used, add, after, left (what the
   pool still holds: below 0 once the army has passed it), over (the order would take the army past the pool), was (the
   army has passed it already)}. Only ever a warning (idea 478): nothing is refused for it. null without a pool */
function mpCheck(pool, used, add = 0) {
  if (!fin(pool) || pool < 0) return null;
  const u = fin(used) && used > 0 ? Math.round(used) : 0, a = fin(add) && add > 0 ? Math.round(add) : 0, after = u + a;
  return { pool, used: u, add: a, after, left: pool - u, over: after > pool, was: u > pool };
}
/* the soldiers an order of units needs: {model: count} × each model's crew */
function orderSoldiers(vals, cat, units) {
  let t = 0;
  for (const [m, c] of Object.entries(plain(units) ? units : {})) if (countOk(c) && plain(cat) && has(cat, m)) t += c * crewOf(vals, cat[m]);
  return t;
}
return Object.freeze({CREW_BRANCHES, CREW_CFG, CREW_KEYS, CREW_MIN, CREW_MAX, AGES, crewReady, crewOf, slotSoldiers, woundedAt, deadAt, deadAdd, armySoldiers, fightShare, mpRate, poolOf, mpCheck, orderSoldiers});
};

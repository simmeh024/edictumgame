// GENERATED from functions/ca-bld-core.js by tools/ca-bld-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-bld-lazy.mjs
// The base building rules of Operation Citadel Ares as a lazy page (docs/ca-base-buildings.md): the very module the
// server runs.
(window.EdictumLazy||(window.EdictumLazy={})).cabldcore=function(G){
'use strict';
const {} = G;
/* The base's own buildings, the rules (#799; docs/ca-base-buildings.md; ideas 43, 438, 477 and 494 in the private design
   document). No import: the server's op (functions/ca-base-bld.js) runs this module, and the game runs the very same
   code as a lazy page, game/lazy/cabldcore.js, written from it by node tools/ca-bld-lazy.mjs (a test fails while the
   copy is not current). So a page and the server keep one set of rules.

   The first release's eight, for the land army: Barracks blocks, Motor Pool, Armoury, Depot, Training Range, Field
   Hospital, Drill Ground and Staff HQ. The Gun Foundry, the Radar Station and Air Defence come in later parts.

   - One of each at a base, each in a slot of its own: a base has its level's slots (bases.level.slots, #798). Muster
     Day's buildings (#808 marks them mu: true) take none (idea 438).
   - Levels I to V. A building goes no higher than its base's level: an Outpost's are level I, a Command Base's up to V.
   - One build or upgrade at a time at a base, beside the base's own upgrade.
   - A level costs materials (bb.cost.timber, .iron, .goods), gold bars from level III (bb.gold, the game's tier III
     gold rule) and hours of the region's own time (bb.hours): the same for every building, by level.
   - A base's first factory is free (idea 477): level I of its first Motor Pool or Armoury, while no factory stands or is
     being built there. The hours still run.
   - The Staff HQ is one per nation: the General Staff moves there (#808). It counts as one for the bases a nation may hold
     and the land it may take in a day, and from level IV as High Command (bldHQ).
   - What each does, by level, is read from the config (BLD_FX): its effect starts with the part that uses it.

   A base document keeps them (functions/ca-bases.js): bb {key: {lv, at, done, p, cv, pays, free?, mu?}} for what
   stands, and bu {k, lv, at, end, p, pay?, cv, free?} for the one build under way. */

/* the buildings, in the order a base shows them. A key is stored in every base and ledger entry: added, never renamed.
   fx: its effect's config key (BLD_FX); fac: a factory (the base's first is free); one: one per nation;
   from: the round-one building that merges into it on Muster Day (#808) */
const BLD = Object.freeze({
  barracks: Object.freeze({ n: 'Barracks blocks', fx: 'room', from: 'Barracks' }),
  motor: Object.freeze({ n: 'Motor Pool', fx: 'lines', fac: 'tanks' }),
  armoury: Object.freeze({ n: 'Armoury', fx: 'lines', fac: 'small arms' }),
  depot: Object.freeze({ n: 'Depot', fx: 'hold', from: 'Arsenal' }),
  range: Object.freeze({ n: 'Training Range', fx: 'xp' }),
  hospital: Object.freeze({ n: 'Field Hospital', fx: 'save', from: 'Military Hospital' }),
  drill: Object.freeze({ n: 'Drill Ground', fx: 'fast', from: 'Drill Ground' }),
  staff: Object.freeze({ n: 'Staff HQ', fx: 'army', one: true, from: 'General Staff and High Command' }),
});
const BLD_KEYS = Object.freeze(Object.keys(BLD));
/* the base buildings of later parts: named for the page, never built yet */
const BLD_LATER = Object.freeze(['Gun Foundry', 'Radar Station', 'Air Defence']);
const BLD_TOP = 5;
const BLD_ROMAN = Object.freeze(['', 'I', 'II', 'III', 'IV', 'V']);
const BLD_RES = Object.freeze(['timber', 'iron', 'goods']);
/* the config's keys: the price by level, and each effect by level (I to V) */
const BLD_CFG = Object.freeze({
  cost: Object.freeze({ timber: 'bb.cost.timber', iron: 'bb.cost.iron', goods: 'bb.cost.goods' }),
  gold: 'bb.gold', hours: 'bb.hours', slots: 'bases.level.slots',
});
const BLD_FX = Object.freeze({
  room: 'bb.room', lines: 'bb.lines', hold: 'bb.hold', xp: 'bb.xp', save: 'bb.save', fast: 'bb.fast', army: 'bb.army',
});
/* why a build is refused, by its code */
const BLD_WHY = Object.freeze({
  ca_bld_bad: 'That is not a building of a base.',
  ca_bld_none: 'No such base of yours.',
  ca_bld_busy: 'Something is being built at that base already.',
  ca_bld_top: 'That building is at level V, the highest.',
  ca_bld_level: 'A building goes no higher than its base: raise the base first.',
  ca_bld_slots: 'Every building slot of that base is taken: raise the base for another.',
  ca_bld_one: 'Your nation has a Staff HQ already: one per nation.',
  ca_bld_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_bld_spent: 'That payment has paid for something already.',
  ca_bld_stale: 'That build is not due.',
});

const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const lvOk = lv => Number.isInteger(lv) && lv >= 1 && lv <= BLD_TOP;
const nth = (v, i) => Array.isArray(v) && i >= 0 && i < v.length && fin(v[i]) ? v[i] : null;

/* a building's level at a base (0: not built) */
function bldLevel(b, k) {
  const x = b && own(b.bb, k) ? b.bb[k] : null;
  return x && lvOk(x.lv) ? x.lv : 0;
}
/* the price of level lv (1 to 5): each material over 0, and gold bars from the config; null while it has none */
function bldPrice(vals, lv) {
  if (!lvOk(lv)) return null;
  const out = {};
  for (const r of BLD_RES) {
    const x = nth(vals[BLD_CFG.cost[r]], lv - 1);
    if (x === null) return null;
    if (x > 0) out[r] = x;
  }
  const g = nth(vals[BLD_CFG.gold], lv - 1);
  if (g === null) return null;
  if (g > 0) out.gold = g;
  return out;
}
/* the hours of the region's own time level lv takes, or null */
const bldHours = (vals, lv) => lvOk(lv) ? nth(vals[BLD_CFG.hours], lv - 1) : null;
/* what a building does at level lv: its effect's value from the config, or null */
function bldFx(vals, k, lv) {
  return own(BLD, k) && lvOk(lv) ? nth(vals[BLD_FX[BLD[k].fx]], lv - 1) : null;
}
/* the slots a base has at its level, and those its buildings take: each that stands but Muster Day's (mu), and a new one
   being built */
const bldSlots = (vals, b) => nth(vals[BLD_CFG.slots], (b && lvOk(b.lv) ? b.lv : 1) - 1) || 0;
function bldUsed(b) {
  let n = 0;
  for (const k of BLD_KEYS) if (bldLevel(b, k) && !(b.bb[k].mu === true)) n++;
  const u = b && b.bu;
  if (u && own(BLD, u.k) && !bldLevel(b, u.k)) n++;
  return n;
}
/* the base's first factory is free: level I of a factory while none stands or is being built at the base */
function bldFree(b, k) {
  if (!own(BLD, k) || !BLD[k].fac || bldLevel(b, k)) return false;
  for (const f of BLD_KEYS) if (BLD[f].fac && bldLevel(b, f)) return false;
  return !(b && b.bu && own(BLD, b.bu.k) && BLD[b.bu.k].fac);
}
/* does the nation hold building k at another base, or have it under way there (others: its other bases) */
const bldElsewhere = (others, k) => (Array.isArray(others) ? others : []).some(o => o && (bldLevel(o, k) || (o.bu && o.bu.k === k)));
/* why building k cannot go up a level at base b now: '' or a code of BLD_WHY. others: the nation's other bases */
function bldWhy(vals, b, k, others) {
  if (!own(BLD, k)) return 'ca_bld_bad';
  if (!b) return 'ca_bld_none';
  if (b.bu) return 'ca_bld_busy';
  const lv = bldLevel(b, k);
  if (lv >= BLD_TOP) return 'ca_bld_top';
  if (lv + 1 > (lvOk(b.lv) ? b.lv : 1)) return 'ca_bld_level';
  if (!lv && bldUsed(b) >= bldSlots(vals, b)) return 'ca_bld_slots';
  if (BLD[k].one && !lv && bldElsewhere(others, k)) return 'ca_bld_one';
  return '';
}
/* the next level of building k at base b: {lv, p (the price, {} when free), h (hours), free}, or null while the config
   has none */
function bldNext(vals, b, k) {
  const lv = bldLevel(b, k) + 1, free = lv === 1 && bldFree(b, k), p = bldPrice(vals, lv), h = bldHours(vals, lv);
  if (!p || !(h > 0)) return null;
  return { lv, p: free ? {} : p, h, free };
}
/* every payment the base's buildings took: each level's, and the build under way's (a payment pays once) */
function bldPays(b) {
  const out = [];
  for (const k of BLD_KEYS) {
    const x = bldLevel(b, k) ? b.bb[k] : null;
    for (const p of x && Array.isArray(x.pays) ? x.pays : []) if (typeof p === 'string') out.push(p);
  }
  if (b && b.bu && typeof b.bu.pay === 'string') out.push(b.bu.pay);
  return out;
}
/* the ledger's subject for building k at base id (functions/ca-ledger.js kind bld, a level): the base and the key */
const bldSubject = (id, k) => id + '_' + k;
/* the base once its build is done: the level in bb (with every payment it took), the build gone. → the base, or null when
   the build under way is not that one */
function bldDone(b, k, lv, now) {
  const u = b && b.bu;
  if (!u || u.k !== k || u.lv !== lv || lv !== bldLevel(b, k) + 1) return null;
  const was = own(b.bb, k) ? b.bb[k] : null, pays = (was && Array.isArray(was.pays) ? was.pays : []).concat(typeof u.pay === 'string' ? [u.pay] : []);
  const x = { lv, at: u.at, done: now, p: u.p, cv: u.cv, pays, ...(u.free || (was && was.free) ? { free: true } : {}), ...(was && was.mu === true ? { mu: true } : {}) };
  const { bu: _, ...rest } = b;
  return { ...rest, bb: { ...(b.bb && typeof b.bb === 'object' ? b.bb : {}), [k]: x } };
}
/* what a base's buildings do, from the config, at their levels: {room, tanks, arms, hold, xp, save, fast, army}, each 0
   without the building. army is the Staff HQ's, for the whole nation */
function bldEffects(vals, b) {
  const v = k => { const lv = bldLevel(b, k); return lv ? bldFx(vals, k, lv) || 0 : 0; };
  return { room: v('barracks'), tanks: v('motor'), arms: v('armoury'), hold: v('depot'), xp: v('range'), save: v('hospital'), fast: v('drill'), army: v('staff') };
}
/* what a nation's Staff HQ counts for, as its city's General Staff did (functions/war-rules.js gsTier): 0 without one, 1 a
   General Staff, 2 High Command, from level IV. bases: the nation's (#808) */
const HQ_HIGH = 4;
function bldHQ(bases) {
  const lv = (Array.isArray(bases) ? bases : []).reduce((m, b) => Math.max(m, bldLevel(b, 'staff')), 0);
  return lv >= HQ_HIGH ? 2 : lv ? 1 : 0;
}
/* what it adds to the strength of every division of the nation in a battle (its support; functions/ca-fight.js) */
const bldArmy = (vals, bases) => (Array.isArray(bases) ? bases : []).reduce((m, b) => Math.max(m, bldEffects(vals, b).army), 0);
/* the request, checked before anything is read → {id, k, pay} (pay '' for a free factory) or null */
function bldInput(d) {
  const id = d && d.id, k = d && d.k, pay = d && d.pay;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(id) || typeof k !== 'string' || !own(BLD, k)) return null;
  if (pay !== undefined && pay !== null && (typeof pay !== 'string' || !/^cb[A-Za-z0-9]{10}$/.test(pay))) return null;
  return { id, k, pay: pay || '' };
}
return Object.freeze({BLD, BLD_KEYS, BLD_LATER, BLD_TOP, BLD_ROMAN, BLD_RES, BLD_CFG, BLD_FX, BLD_WHY, bldLevel, bldPrice, bldHours, bldFx, bldSlots, bldUsed, bldFree, bldElsewhere, bldWhy, bldNext, bldPays, bldSubject, bldDone, bldEffects, HQ_HIGH, bldHQ, bldArmy, bldInput});
};

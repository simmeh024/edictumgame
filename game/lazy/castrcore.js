// GENERATED from functions/ca-strength-core.js by tools/ca-strength-lazy.mjs: do not edit. After changing functions/ca-strength-core.js, run
//   node tools/ca-strength-lazy.mjs
// The strength rules of Operation Citadel Ares as a lazy page (docs/ca-strength.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).castrcore=function(G){
'use strict';
const {} = G;
/* What a unit is worth in strength (#791, #806; docs/ca-strength.md; ideas 431, 107 and 87): the rules with no Firebase, no import and no clock.

   The referee works a nation's strength out with them (functions/ca-strength.js, which says what they read and why), and the
   Armed Forces page shows a division's with the very same ones (#806, docs/ca-army.md): game/lazy/castrcore.js is written from
   this file by node tools/ca-strength-lazy.mjs, and test/ca-army.test.mjs fails while it is not current.

   The base rating is the battle formula's (functions/ca-battle.js baseRating), which has a lazy page of its own: whoever works a
   strength out hands it in (rating). */

/* the config's numbers strength reads (functions/ca-config.json, part ca1): three of the battle formula's and two of
   its own */
const STR_KEYS = Object.freeze(['battle.tier.base', 'battle.sections.cap', 'battle.cap.forces', 'strength.exp', 'strength.morale']);
/* the battle formula's branches and tiers, how many experience bands there are, and a design's sixth section and the levels of each
   (functions/ca-battle.js, ca-designs.js: a test keeps them the same) */
const STR_BRANCHES = Object.freeze(['infantry', 'tanks', 'artillery', 'ships', 'planes']);
const STR_TIERS = 10, STR_BANDS = 5, STR_DEFENCE = 5, STR_LEVELS = 5;

const has = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/* the numbers, as get(key) gives each (the server: cfg.vals[key]; the page: caCfg). missing lists those with no value yet:
   strength refuses to be worked out until it is empty, rather than guess */
function strCfg(get) {
  const v = {}, missing = [];
  for (const k of STR_KEYS) { const x = get(k); if (x === undefined || x === null) missing.push(k); else v[k] = x; }
  return {
    cfg: { tierBase: v['battle.tier.base'], sectionsCap: v['battle.sections.cap'], forcesCap: v['battle.cap.forces'], exp: v['strength.exp'], morale: v['strength.morale'] },
    missing,
  };
}
/* whether every number of it is set, and is what it should be */
function strOk(cfg) {
  return !!cfg && Array.isArray(cfg.tierBase) && cfg.tierBase.length === STR_TIERS && fin(cfg.sectionsCap) && fin(cfg.forcesCap)
    && Array.isArray(cfg.exp) && cfg.exp.length === STR_BANDS && cfg.exp.every(fin) && Array.isArray(cfg.morale) && cfg.morale.length === 2 && cfg.morale.every(fin);
}

/* a base's morale (0 to 100) as a factor: 0 is the config's lowest, 100 its highest, never outside them. A base with no
   morale kept yet stands at ×1 (held within the bounds) */
function moraleOf(points, cfg) {
  const [lo, hi] = cfg.morale;
  if (!fin(points)) return clamp(1, lo, hi);
  return clamp(lo + (hi - lo) * clamp(points, 0, 100) / 100, lo, hi);
}
/* a slot's experience band (0 Green to 4 Legendary; between two bands after replacements are averaged in) as a factor */
function expOf(x, cfg) {
  const b = clamp(fin(x) ? x : 0, 0, STR_BANDS - 1), i = Math.floor(b), j = Math.min(i + 1, STR_BANDS - 1);
  return cfg.exp[i] + (cfg.exp[j] - cfg.exp[i]) * (b - i);
}

/* a design's mark as the battle formula reads it, or why not */
function specOf(designs, m, mk) {
  const d = designs && has(designs, m) ? designs[m] : null;
  if (!d || typeof d !== 'object') return { why: 'no design' };
  if (!STR_BRANCHES.includes(d.br)) return { why: 'no such branch' };
  if (!(Number.isInteger(d.tier) && d.tier >= 1 && d.tier <= STR_TIERS)) return { why: 'no such tier' };
  const k = d.mk && typeof d.mk === 'object' && has(d.mk, String(mk)) ? d.mk[String(mk)] : null;
  if (!k || typeof k !== 'object') return { why: 'no such mark' };
  /* self-defence, the sixth section (#815): its level at this mark, 1 to 5; it adds nothing to the rating */
  const sd = Array.isArray(k.sec) && Number.isInteger(k.sec[STR_DEFENCE]) ? clamp(k.sec[STR_DEFENCE], 0, STR_LEVELS) : 0;
  return { branch: d.br, tier: d.tier, sections: fin(k.sb) && k.sb > 0 ? k.sb : 0, ...(sd ? { sd } : {}) };
}

/* units of one mark on their own: count × base rating × forces (experience × morale, at most the forces cap) */
function unitStrengthBy(u, cfg, rating) {
  return u.count * rating(u, cfg) * Math.min(cfg.forcesCap, u.exp * u.morale);
}
/* a battalion's, mark by mark: sl its slot ({m, x, u: {mark: count}}), morale its base's factor (moraleOf).
   → {s: the strength of all, by: [{mk, c, s}] each mark's, the oldest first}. A mark the design does not have adds nothing */
function slotStrength(sl, designs, morale, cfg, rating) {
  const exp = expOf(sl.x, cfg), by = [];
  for (const [k, c] of Object.entries(sl.u || {})) {
    if (!(c > 0)) continue;
    const sp = specOf(designs, sl.m, Number(k));
    by.push({ mk: Number(k), c, s: sp.why ? 0 : unitStrengthBy({ tier: sp.tier, sections: sp.sections, count: c, exp, morale }, cfg, rating) });
  }
  by.sort((a, b) => a.mk - b.mk);
  return { s: by.reduce((t, x) => t + x.s, 0), by };
}
return Object.freeze({STR_KEYS, STR_BRANCHES, STR_TIERS, strCfg, strOk, moraleOf, expOf, specOf, unitStrengthBy, slotStrength});
};

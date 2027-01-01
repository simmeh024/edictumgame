// GENERATED from functions/ca-ready-core.js by tools/ca-ready-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-ready-lazy.mjs
// The readiness rules of Operation Citadel Ares as a lazy page (docs/ca-readiness.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).careadycore=function(G){
'use strict';
const {} = G;
/* Readiness grades for every division: the rules (#802; docs/ca-readiness.md; ideas 55, 56 and 466 in the private design
   document). No import, no clock: the server's op (functions/ca-ready.js) runs this module, and the game runs the very
   same code as a lazy page, game/lazy/careadycore.js, written from it by node tools/ca-ready-lazy.mjs (a test fails
   while the copy is not current). So a page and the server keep one set of rules.

   Each division has its own readiness: a grade, I to V, with the points it holds and how soon one comes back
   (ready.points, ready.minutes). A battle will cost a point (part 1d); here the server holds the grade and the points.
     - Points come back one at a time, every step of the region's own time: the grade's minutes, shorter by Rapid
       Mobilisation (ready.rapid), by research that brings readiness back sooner (the record's research, as today) and by
       a Drill Ground at the division's current base (bb.fast, #799). The caller turns the step into real time
       (regionMs: the Forbidden Reach's runs four times as fast).
     - A division holds its grade's points, one more with the Army Reserve policy (ready.reserve) and one more with the
       "+3 bonus" (ready.extra: an Arsenal, veterans in the reserve or research that holds more readiness, as today's
       rmax): each at most once a division, whatever today's pool would add (idea 466).
     - Raising a grade costs materials (ready.cost.timber, .iron, .goods), gold bars at grade V (ready.gold), and needs:
       III a Drill Ground at the division's base, IV a Training Range at it and the base a Fort or higher, V a Staff HQ
       at one of the nation's bases (idea 55). A raise is at once; the points held stay, and the new grade holds more.
     - A division keeps its grade when it moves; its points come back at the speed of its current base (idea 466).

   A division keeps its readiness in the army record (caForces/{uid} div[id].rd, functions/ca-div-core.js rdKept):
     rd {gr, p, t}: the grade; the points it held at t; and t, from when the next point is counted. A division with no
     rd is at grade I, its points counted from 0 at its forming, so one formed anew starts empty and fills in time.
   The payments a raise took are kept on the division's base (rdp, the last RD_PAYS_MAX), so a payment that paid for a
   raise pays for no base, upgrade or building, and the other way round (basePays, functions/ca-base-levels.js). */

const RD_TOP = 5;
const RD_ROMAN = Object.freeze(['', 'I', 'II', 'III', 'IV', 'V']);
const RD_RES = Object.freeze(['timber', 'iron', 'goods']);
/* the config's keys (functions/ca-config.json, part ca1) */
const RD_CFG = Object.freeze({
  points: 'ready.points', minutes: 'ready.minutes', reserve: 'ready.reserve', rapid: 'ready.rapid', extra: 'ready.extra',
  cost: Object.freeze({ timber: 'ready.cost.timber', iron: 'ready.cost.iron', goods: 'ready.cost.goods' }), gold: 'ready.gold',
  fast: 'bb.fast',
});
const RD_KEYS = Object.freeze([RD_CFG.points, RD_CFG.minutes, RD_CFG.reserve, RD_CFG.rapid, RD_CFG.extra, ...RD_RES.map(r => RD_CFG.cost[r]), RD_CFG.gold, RD_CFG.fast]);
/* what each grade needs beyond its price: the building, and where */
const RD_NEED = Object.freeze({ 2: '', 3: 'drill', 4: 'range', 5: 'staff' });
/* the base level a Training Range must stand at for grade IV: a Fort (docs/ca-bases.md › Levels) */
const RD_FORT = 3;
/* the payments kept on a base for raises */
const RD_PAYS_MAX = 20;
/* a research share of a step is cut at this, and so is the whole step */
const RD_CUT_MAX = 0.9;
/* why a raise cannot be made: the same words on the page and from the server */
const RD_WHY = Object.freeze({
  ca_rd_bad: 'That is not a readiness change.',
  ca_rd_nation: 'Found your nation first.',
  ca_rd_stale: 'Your divisions changed meanwhile: look again.',
  ca_rd_none: 'No such division of yours.',
  ca_rd_base: 'The division has no base just now.',
  ca_rd_top: 'The division is at grade V, the highest.',
  ca_rd_drill: 'Grade III needs a Drill Ground at the division’s base.',
  ca_rd_range: 'Grade IV needs a Training Range at the division’s base, and the base a Fort or higher.',
  ca_rd_staff: 'Grade V needs a Staff HQ at one of your bases.',
  ca_rd_cfg: 'Readiness grades are not ready yet.',
  ca_rd_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_rd_spent: 'That payment has paid for something already.',
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[A-Za-z0-9_-]{1,40}$/, PAY = /^cb[A-Za-z0-9]{10}$/;
const gradeOk = g => Number.isInteger(g) && g >= 1 && g <= RD_TOP;
const nth = (v, i) => (Array.isArray(v) && fin(v[i]) ? v[i] : null);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/* a division's readiness as kept, made whole: {gr, p, t} (grade I, none held, counted from its forming, when it has none) */
function rdOf(d) {
  const r = plain(d) && plain(d.rd) ? d.rd : null;
  const at = plain(d) && fin(d.at) ? d.at : 0;
  if (!r || !gradeOk(r.gr)) return { gr: 1, p: 0, t: at };
  return { gr: r.gr, p: Number.isInteger(r.p) && r.p >= 0 ? Math.min(r.p, 40) : 0, t: fin(r.t) ? r.t : at };
}
/* what a nation's record gives every division, made whole: {reserve, rapid, extra, cut} (the server reads it from the
   saved record, functions/ca-ready.js rdModsOf; the page from the nation it shows) */
function rdMods(m) {
  const o = plain(m) ? m : {};
  return { reserve: o.reserve === true, rapid: o.rapid === true, extra: o.extra === true, cut: fin(o.cut) ? clamp(o.cut, 0, RD_CUT_MAX) : 0 };
}
/* the points a division at grade gr holds at most, or null without the numbers */
function rdMax(vals, gr, mods) {
  if (!gradeOk(gr)) return null;
  const p = nth(vals[RD_CFG.points], gr - 1);
  if (p === null) return null;
  const m = rdMods(mods), r = fin(vals[RD_CFG.reserve]) ? vals[RD_CFG.reserve] : 0, x = fin(vals[RD_CFG.extra]) ? vals[RD_CFG.extra] : 0;
  return p + (m.reserve ? r : 0) + (m.extra ? x : 0);
}
/* the share sooner a base's Drill Ground brings points back (0 without one): the base's buildings, bb.drill (#799) */
function rdFast(vals, base) {
  const d = plain(base) && plain(base.bb) && plain(base.bb.drill) ? base.bb.drill : null;
  const lv = d && Number.isInteger(d.lv) && d.lv >= 1 && d.lv <= 5 ? d.lv : 0;
  const f = lv ? nth(vals[RD_CFG.fast], lv - 1) : 0;
  return f ? clamp(f, 0, RD_CUT_MAX) : 0;
}
/* how long one point takes to come back, in milliseconds of the region's own time (the caller turns it into real time),
   or null without the numbers */
function rdStep(vals, gr, mods, fast) {
  if (!gradeOk(gr)) return null;
  const min = nth(vals[RD_CFG.minutes], gr - 1);
  if (!(min > 0)) return null;
  const m = rdMods(mods), rapid = m.rapid && fin(vals[RD_CFG.rapid]) ? clamp(vals[RD_CFG.rapid], 0, RD_CUT_MAX) : 0;
  const f = fin(fast) ? clamp(fast, 0, RD_CUT_MAX) : 0;
  const k = Math.max(1 - RD_CUT_MAX, (1 - rapid) * (1 - m.cut) * (1 - f));
  return Math.max(1000, Math.round(min * 60000 * k));
}
/* the points now, from what was kept: {p, t, next}. step is real milliseconds; points come back one a step from t, up
   to max; a division that is full counts from now (t), and has no next */
function rdNow(rd, max, step, now) {
  const r = rdOf({ rd, at: rd && fin(rd.t) ? rd.t : 0 });
  if (!Number.isInteger(max) || max < 0) return { p: r.p, t: r.t, next: null };
  if (r.p >= max) return { p: max, t: now, next: null };
  if (!(step > 0)) return { p: r.p, t: r.t, next: null };
  const k = now > r.t ? Math.floor((now - r.t) / step) : 0, p = Math.min(max, r.p + k);
  if (p >= max) return { p: max, t: now, next: null };
  const t = r.t + k * step;
  return { p, t, next: t + step };
}
/* a division of `had` units with p points takes in c more, which bring q of their own: the points of the division they leave,
   none from a base's reserve (#804). What it holds then: the points shared out over all its units, rounded down, never more
   than it had. So units parked in the reserve, at its lower upkeep, are no ready division's to call on */
const rdShare = (p, had, q, c) => (c > 0 ? Math.min(p, Math.floor((p * Math.max(0, had) + Math.min(Math.max(0, q), p) * c) / (Math.max(0, had) + c) + 1e-9)) : p);
/* the price of raising a division to grade to (2 to 5): {timber, iron, goods, gold?}, each above 0, or null */
function rdPrice(vals, to) {
  if (!Number.isInteger(to) || to < 2 || to > RD_TOP) return null;
  const out = {};
  for (const r of RD_RES) {
    const x = nth(vals[RD_CFG.cost[r]], to - 2);
    if (x === null) return null;
    if (x > 0) out[r] = x;
  }
  const g = nth(vals[RD_CFG.gold], to - 2);
  if (g === null) return null;
  if (g > 0) out.gold = g;
  return out;
}
const bldLv = (b, k) => { const x = plain(b) && plain(b.bb) && plain(b.bb[k]) ? b.bb[k] : null; return x && Number.isInteger(x.lv) && x.lv >= 1 ? x.lv : 0; };
/* why division d cannot be raised a grade, or '': d the division (with rd), base its base ({lv, bb}), bases all the
   nation's (for the Staff HQ) */
function rdWhy(vals, d, base, bases) {
  if (!plain(d)) return 'ca_rd_none';
  if (!plain(base)) return 'ca_rd_base';
  const { gr } = rdOf(d);
  if (gr >= RD_TOP) return 'ca_rd_top';
  const to = gr + 1;
  if (!rdPrice(vals, to) || rdMax(vals, to, {}) === null || rdStep(vals, to, {}, 0) === null) return 'ca_rd_cfg';
  const need = RD_NEED[to];
  if (need === 'drill' && !bldLv(base, 'drill')) return 'ca_rd_drill';
  if (need === 'range' && (!bldLv(base, 'range') || !(Number.isInteger(base.lv) && base.lv >= RD_FORT))) return 'ca_rd_range';
  if (need === 'staff' && !(Array.isArray(bases) ? bases : []).some(b => bldLv(b, 'staff'))) return 'ca_rd_staff';
  return '';
}
/* a raise of division d to its next grade at now: its points counted up first at the grade it had (max and step as
   rdNow takes them), then kept; the new readiness {gr, p, t} */
function rdRaise(d, max, step, now) {
  const cur = rdOf(d), s = rdNow(cur, max, step, now);
  return { gr: Math.min(RD_TOP, cur.gr + 1), p: s.p, t: s.t };
}
/* what a page shows for a division: its grade, points held of most, the next point's time, the step */
function rdView(vals, d, mods, fast, real, now) {
  const cur = rdOf(d), max = rdMax(vals, cur.gr, mods), st = rdStep(vals, cur.gr, mods, fast), step = st && typeof real === 'function' ? real(st) : st;
  const s = rdNow(cur, max, step, now);
  return { gr: cur.gr, p: s.p, max, next: s.next, step };
}
/* the payments raises took at a base, as kept on it */
function rdPays(b) {
  return plain(b) && Array.isArray(b.rdp) ? b.rdp.filter(x => typeof x === 'string' && PAY.test(x)).slice(-RD_PAYS_MAX) : [];
}
/* a raise as asked for: {rv, d, pay}, or null */
function rdInput(q) {
  if (!plain(q)) return null;
  const { rv, d, pay } = q;
  if (!Number.isInteger(rv) || rv < 0 || rv > 1e9) return null;
  if (typeof d !== 'string' || !ID.test(d) || d === '__proto__' || has({}, d)) return null;
  if (typeof pay !== 'string' || !PAY.test(pay)) return null;
  return { rv, d, pay };
}
return Object.freeze({RD_TOP, RD_ROMAN, RD_RES, RD_CFG, RD_KEYS, RD_NEED, RD_FORT, RD_PAYS_MAX, RD_CUT_MAX, RD_WHY, rdOf, rdMods, rdMax, rdFast, rdStep, rdNow, rdShare, rdPrice, rdWhy, rdRaise, rdView, rdPays, rdInput});
};

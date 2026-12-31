// GENERATED from functions/ca-drill-core.js by tools/ca-drill-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-drill-lazy.mjs
// The drill’s rules of Operation Citadel Ares as a lazy page (docs/ca-drills.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).cadrillcore=function(G){
'use strict';
const {} = G;
/* The 10-minute drill: the rules (#805; docs/ca-drills.md; ideas 491, 485 and 9 in the private design document). No import,
   no clock: the server's op and the resolver (functions/ca-drill.js) run this module, and the game runs the very same code
   as a lazy page, game/lazy/cadrillcore.js, written from it by node tools/ca-drill-lazy.mjs (a test fails while the copy is
   not current). So a page and the server keep one set of rules.

   A division at its base trains for drill.minutes of the region's own time and is a little more experienced at the end.
     - Where: its base has a Training Range or a Drill Ground, built (DR_BLD). A Training Range makes the drill teach more
       (bb.xp, by its level).
     - Who: its battalions below Veteran (drTakes). Peacetime experience stops there (DR_TOP): Elite and Legendary come from
       real battles alone (functions/ca-loss-core.js). A battalion that is Veteran already stands aside: it pays nothing and
       learns nothing, and with no other there is no drill.
     - The price is food, drill.food for every 1,000 soldiers who take part, rounded up.
     - How often: drill.rest hours from the start of one drill to the start of the next. A division disbanded leaves that
       wait to the ones formed after it (drLeft), or a division formed anew would be a way round it.
     - Meanwhile the division stays at its base as it is: it cannot march, and no unit is moved into or out of it (functions/
       ca-div-core.js, ca-march.js). It defends as it always does, and its readiness comes back. A drill is not called off.

   A division keeps its drill in the army record (caForces/{uid} div[id].dl, functions/ca-div-core.js dlKept):
     dl {t, end, xp, cv, due}   under way: when it began and ends, the bands each battalion gains, the config's version it was
                                worked out with, and the due event that ends it
     dl {t}                     done: when the last one began
   What a drill gives is fixed when it begins: a number changed meanwhile, or another level of the Training Range, counts from
   the next one. */

/* the most experience a drill gives: Veteran (functions/ca-div-core.js EXP_BANDS). Not a number of the config: it is what
   peacetime training is */
const DR_TOP = 2;
/* the base buildings a division can drill at: either one */
const DR_BLD = Object.freeze(['range', 'drill']);
/* the config's keys (functions/ca-config.json, part ca1) */
const DR_CFG = Object.freeze({ minutes: 'drill.minutes', food: 'drill.food', xp: 'drill.xp', rest: 'drill.rest', more: 'bb.xp' });
const DR_KEYS = Object.freeze(Object.values(DR_CFG));
/* why a division cannot drill: the same words on the page and from the server */
const DR_WHY = Object.freeze({
  ca_dr_bad: 'That is not a drill.',
  ca_dr_nation: 'Found your nation first.',
  ca_dr_stale: 'Your divisions changed meanwhile: look again.',
  ca_dr_none: 'No such division of yours.',
  ca_dr_away: 'The division is away on a march: it drills at its base.',
  ca_dr_base: 'The division has no base just now.',
  ca_dr_on: 'The division is in a drill already.',
  ca_dr_bld: 'A drill needs a Training Range or a Drill Ground at the division’s base.',
  ca_dr_empty: 'The division has no units to drill.',
  ca_dr_top: 'Every battalion is Veteran or better: only real battles teach it more.',
  ca_dr_rest: 'The division has drilled already: it rests before the next one.',
  ca_dr_cfg: 'Drills are not ready yet.',
  ca_dr_unpaid: 'The food is not set aside in your saved nation yet. Try again in a moment.',
  ca_dr_spent: 'That payment has paid for something already.',
  ca_dr_due: 'That drill is not due.',
});

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const r3 = x => Math.round(x * 1000) / 1000;
const ID = /^[A-Za-z0-9_-]{1,40}$/, PAY = /^cb[A-Za-z0-9]{10}$/;
const bldLv = (b, k) => { const x = plain(b) && plain(b.bb) && plain(b.bb[k]) ? b.bb[k] : null; return x && Number.isInteger(x.lv) && x.lv >= 1 ? x.lv : 0; };
const units = sl => (plain(sl) && plain(sl.u) ? Object.values(sl.u).reduce((t, c) => t + (Number.isInteger(c) && c > 0 ? c : 0), 0) : 0);
const band = sl => (fin(sl.x) ? sl.x : 0);

/* the numbers are set and make sense (the page shows nothing otherwise, and the server refuses) */
const drReady = vals => plain(vals) && vals[DR_CFG.minutes] > 0 && vals[DR_CFG.food] > 0 && vals[DR_CFG.xp] > 0 && fin(vals[DR_CFG.rest]) && vals[DR_CFG.rest] >= 0;
/* a drill's length and the wait between two, in milliseconds of the region's own time (the caller turns them into real time) */
const drMs = vals => Math.round(vals[DR_CFG.minutes] * 60000);
const drRestMs = vals => Math.round(vals[DR_CFG.rest] * 3600000);
/* the drill a division is in: its dl while it is under way (a due event will end it), or null */
const drOn = d => (plain(d) && plain(d.dl) && d.dl.due && fin(d.dl.end) ? d.dl : null);
/* when a division may begin its next drill, or 0 when it never drilled. rest: the wait in real milliseconds */
const drNext = (d, rest) => (plain(d) && plain(d.dl) && fin(d.dl.t) ? d.dl.t + rest : 0);
/* the battalions that take part: with units, and below Veteran */
const drTakes = d => (plain(d) && Array.isArray(d.s) ? d.s : []).filter(sl => units(sl) > 0 && band(sl) < DR_TOP);
/* the share more a drill teaches at a base with a Training Range (0 without one) */
function drMore(vals, base) {
  const lv = bldLv(base, 'range'), v = lv && Array.isArray(vals[DR_CFG.more]) ? vals[DR_CFG.more][Math.min(lv, vals[DR_CFG.more].length) - 1] : 0;
  return fin(v) && v > 0 ? v : 0;
}
/* the bands of experience a drill gives each battalion that takes part (each stops at Veteran) */
const drGain = (vals, base) => r3(vals[DR_CFG.xp] * (1 + drMore(vals, base)));
/* the price for so many soldiers: {food}, a whole amount, at least 1 */
const drPrice = (vals, soldiers) => ({ food: Math.max(1, Math.ceil(vals[DR_CFG.food] * soldiers / 1000 - 1e-9)) });
/* why division d cannot begin a drill now, or ''. base: its base ({bb}), or null; now; rest: the wait in real milliseconds */
function drWhy(vals, d, base, now, rest) {
  if (!plain(d)) return 'ca_dr_none';
  if (!drReady(vals)) return 'ca_dr_cfg';
  if (drOn(d)) return 'ca_dr_on';
  if (d.mr) return 'ca_dr_away';
  if (!plain(base)) return 'ca_dr_base';
  if (!DR_BLD.some(k => bldLv(base, k))) return 'ca_dr_bld';
  if (!(Array.isArray(d.s) ? d.s : []).some(sl => units(sl) > 0)) return 'ca_dr_empty';
  if (!drTakes(d).length) return 'ca_dr_top';
  return drNext(d, rest) > now ? 'ca_dr_rest' : '';
}
/* the drill a division begins at now: ms how long it takes in real milliseconds, cv the config's version, due its event */
const drBegin = (vals, base, { now, ms, cv, due }) => ({ t: now, end: now + ms, xp: drGain(vals, base), cv, due });
/* division d with its drill done: each battalion below Veteran gains the drill's experience, up to Veteran. A battalion that
   lost a band in a battle meanwhile takes part from where it is now. → {d: the division, n: the battalions that gained} */
function drDone(d) {
  const { t, xp } = d.dl, takes = new Set(drTakes(d));
  return { d: { ...d, dl: { t }, s: d.s.map(sl => (takes.has(sl) ? { ...sl, x: Math.min(DR_TOP, r3(band(sl) + xp)) } : sl)) }, n: takes.size };
}
/* a drill that ends early because its base fell: nothing learned, and the wait counts from its beginning as after any other */
function drBroken(d) {
  return drOn(d) ? { ...d, dl: { t: d.dl.t } } : d;
}
/* the wait a division that is disbanded leaves behind, kept on the army record (dlx): when it last began a drill, or what was
   left before if that is later. null when there is nothing to wait for */
function drLeft(army, d) {
  const was = plain(army) && fin(army.dlx) ? army.dlx : 0, t = plain(d) && plain(d.dl) && fin(d.dl.t) ? d.dl.t : 0;
  return Math.max(was, t) || null;
}
/* a drill as asked for: {rv, d, pay}, or null */
function drInput(q) {
  if (!plain(q)) return null;
  const { rv, d, pay } = q;
  if (!Number.isInteger(rv) || rv < 0 || rv > 1e9) return null;
  if (typeof d !== 'string' || !ID.test(d) || d === '__proto__') return null;
  if (typeof pay !== 'string' || !PAY.test(pay)) return null;
  return { rv, d, pay };
}
return Object.freeze({DR_TOP, DR_BLD, DR_CFG, DR_KEYS, DR_WHY, drReady, drMs, drRestMs, drOn, drNext, drTakes, drMore, drGain, drPrice, drWhy, drBegin, drDone, drBroken, drLeft, drInput});
};

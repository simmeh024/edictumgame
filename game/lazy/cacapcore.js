// GENERATED from functions/ca-cap-core.js by tools/ca-cap-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-cap-lazy.mjs
// What a nation can lose at most in Operation Citadel Ares as a lazy page (docs/ca-caps.md): the very module the server
// runs.
(window.EdictumLazy||(window.EdictumLazy={})).cacapcore=function(G){
'use strict';
const {} = G;
/* What a nation can lose at most (#849; docs/ca-caps.md; ideas 269, 451, 465 and 467 in the private design document). No import,
   no clock and no Firebase: the resolver, the march rules and the balance simulation run this module, and the game runs the very
   same code as a lazy page, game/lazy/cacapcore.js, written from it by node tools/ca-cap-lazy.mjs.

   - Land. A nation loses at most caps.land hexes (28) in LAND_MS (21 hours, as long as the conquest cap counts), to all its
     attackers together. A hex it won back meanwhile does not count, nor does one it had only just taken from the nation that
     wins it back.
   - Units. In any UNITS_MS (24 hours of the region's own time) at most caps.units (25%) of its units are destroyed in its
     defence: of those it has now and those it lost so in that time together, rounded up, so the last few units of a
     small army can fall too. Beyond that a loss is a battered unit.
     Battles on its own land, last stands and the reserve of a base that falls count. What it loses as the attacker neither
     counts nor is capped: whoever attacks chooses to.
   - A battered unit (a battalion's bt, how many of its units) is not lost: no crew is hurt, and it fights at caps.weak (20%)
     less until its battalion has been refitted (functions/ca-refit-core.js). Of a battalion that loses units later, the
     battered ones fall first.
   - More than one attacker on the same nation: each other nation that attacks it wears each of them down caps.gang (25%) faster,
     which the game counts, as it does all weariness (game/parts/js/2027-01-06-ca-caps.js).

   Kept in caForces/{uid}/cap/day, which its own nation may read and the server alone writes:
     h  {[hex]: {t, u}}   the hexes it lost, when, and to whom
     u  [{t, c}]          the units destroyed in its defence, added up by the hour of the region's time */
const CAP_KIND = 'cap', CAP_ID = 'day';
const CAP_CFG = Object.freeze({ land: 'caps.land', units: 'caps.units', weak: 'caps.weak', gang: 'caps.gang' });
const HOUR = 3600000;
/* how long a lost hex counts: as the conquest cap's window (functions/war-rules.js CONQ_WIN, which a test compares), real time */
const LAND_MS = 21 * HOUR;
/* how long a destroyed unit counts, before the region's clock */
const UNITS_MS = 24 * HOUR;

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const pos = x => Number.isInteger(x) && x > 0;
const num = (vals, k) => (plain(vals) && fin(vals[k]) ? vals[k] : null);

/* ── land ── */
/* the lost hexes that count now, by hex: {[hex]: {t, u}} */
function landOf(day, now) {
  const h = plain(day) && plain(day.h) ? day.h : {};
  return Object.fromEntries(Object.entries(h).filter(([, x]) => plain(x) && fin(x.t) && x.t > now - LAND_MS));
}
const landLost = (day, now) => Object.keys(landOf(day, now)).length;
/* the most hexes a nation loses in that time; Infinity while the config has no number */
const landMost = vals => num(vals, CAP_CFG.land) ?? Infinity;
/* until when a nation loses no more land: when enough of its lost hexes have aged. 0 when it can lose one now */
function landFull(day, vals, now) {
  const most = landMost(vals), list = Object.values(landOf(day, now)).map(x => x.t).sort((a, b) => a - b);
  return list.length < most ? 0 : list.length && most > 0 ? list[list.length - most] + LAND_MS : now + LAND_MS;
}
/* hex c passes from one nation to another at t: from, to the two nations' days, u who takes it.
   → {from, to}: the two as they are now; a hex the taker had lost itself in that time is won back, and counts for neither */
function landPass(from, to, { c, t, u }, now) {
  const a = landOf(from, now), b = landOf(to, now), back = Object.prototype.hasOwnProperty.call(b, c);
  if (back) delete b[c]; else a[c] = { t, u };
  return { from: { ...(plain(from) ? from : {}), h: a }, to: { ...(plain(to) ? to : {}), h: b }, back };
}

/* ── units ── */
/* the units destroyed in a nation's defence that count at t; win: UNITS_MS on the region's clock */
const toldOf = (day, t, win) => (plain(day) && Array.isArray(day.u) ? day.u : []).filter(x => plain(x) && fin(x.t) && pos(x.c) && x.t > t - win);
const unitsLost = (day, t, win) => toldOf(day, t, win).reduce((n, x) => n + x.c, 0);
/* how many more of its units may be destroyed: have is how many it has now. Infinity while the config has no number */
function unitsLeft(day, vals, { have, t, win }) {
  const share = num(vals, CAP_CFG.units), lost = unitsLost(day, t, win);
  return share === null ? Infinity : Math.max(0, Math.ceil(share * (have + lost) - 1e-9) - lost);
}
/* c more destroyed at t → the nation's day. One entry an hour of that time, so the record stays small */
function unitsTold(day, { c, t, win }) {
  const u = toldOf(day, t, win).map(x => ({ t: x.t, c: x.c })), last = u[u.length - 1];
  if (pos(c)) { if (last && t >= last.t && t - last.t < win / 24) last.c += c; else u.push({ t, c }); }
  return { ...(plain(day) ? day : {}), u };
}
/* a list of losses ([{…, c}], functions/ca-loss-core.js lossesOf) under the cap: the first `left` units are destroyed, the others
   battered → {gone, bat: two such lists, n: how many are battered} */
function lossSplit(lost, left) {
  const gone = [], bat = [];
  let k = left, n = 0;
  for (const x of Array.isArray(lost) ? lost : []) {
    const c = Math.min(x.c, k);
    if (c > 0) gone.push({ ...x, c });
    if (x.c > c) { bat.push({ ...x, c: x.c - c }); n += x.c - c; }
    k -= c;
  }
  return { gone, bat, n };
}

/* ── battered units ── */
/* how many of a battalion's n units are battered, kept while well formed */
const battered = (sl, n) => (plain(sl) && pos(sl.bt) ? Math.min(sl.bt, n) : 0);
/* after a battle that took c of its n units and battered b more: the battered ones fall first */
const batteredAfter = (bt, { n, c, b }) => Math.min(Math.max(0, n - c), Math.max(0, bt - c) + b);
/* the factor a battalion with bt of its n units battered fights at */
const batteredSlow = (vals, bt, n) => (bt > 0 && n > 0 ? Math.max(0.01, 1 - (num(vals, CAP_CFG.weak) || 0) * Math.min(1, bt / n)) : 1);

/* ── several attackers ── */
/* how much faster a war wears its attacker down when `others` more nations attack the same one */
const gangTimes = (vals, others) => 1 + Math.max(0, num(vals, CAP_CFG.gang) || 0) * Math.max(0, others);
return Object.freeze({CAP_KIND, CAP_CFG, LAND_MS, UNITS_MS, landOf, landLost, landMost, landFull, landPass, unitsLost, unitsLeft, unitsTold, lossSplit, battered, batteredAfter, batteredSlow, gangTimes, CAP_ID});
};

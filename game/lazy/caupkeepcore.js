// GENERATED from functions/ca-upkeep-core.js by tools/ca-upkeep-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-upkeep-lazy.mjs
// The rules of upkeep and base morale of Operation Citadel Ares as a lazy page (docs/ca-upkeep.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).caupkeepcore=function(G){
'use strict';
const {} = G;
/* Upkeep, the reserve and base morale: the rules (#804; docs/ca-upkeep.md; ideas 6, 47, 456 and 475 in the private design
   document). One pure module, with no import, no clock and no Firebase: the server runs it (functions/ca-upkeep.js) and the
   game the very same code as a lazy page, game/lazy/caupkeepcore.js, written from it by node tools/ca-upkeep-lazy.mjs (a test
   fails while the copy is not current). So a page never charges or shows anything the server works out differently.

   - **Upkeep.** What an army uses a day of its region's own time: food for its soldiers (upkeep.food for every 1,000), oil for
     its tanks (upkeep.oil, by tier) and a little iron for every unit (upkeep.iron, by tier).
   - **A large army costs more a unit.** Up to upkeep.large units each costs its price; past that every unit's price grows with
     the square root of the army's size, so an army four times as large costs eight times as much.
   - **The reserve.** Units in no division (a base's reserve, or waiting for a base) cost upkeep.reserve of their price and count
     as that much of a unit towards the army's size. They have no readiness: a division that takes units from the reserve shares
     its points out over them (functions/ca-ready-core.js rdShare).
   - **Morale.** Each base has morale, 0 to 100, in the army record (caForces/{uid} bm), and strength reads it
     (functions/ca-strength.js moraleOf). Once a day it moves towards what the base's life adds up to, by morale.step at most:
     morale.start, and more or less for food, pay (the defence budget), room in the Barracks blocks, furlough in peacetime and war
     weariness (moParts). A battle moves it at once (moBattle).
   - **Desertion.** At a base whose morale is under morale.desert, morale.loss of its units leave each day, at least one, the least
     experienced first, never its last unit (moDesert). Only a nation played in the last morale.played hours loses any (#804,
     idea 456), and nobody leaves a base under siege: the server's to know. One nobody has played for 25 days loses units of another
     kind, whatever its morale (functions/ca-quit-core.js, #851). */

const UP_RES = Object.freeze(['food', 'oil', 'iron']);
/* the config's keys (functions/ca-config.json, part ca1) */
const UP_CFG = Object.freeze({ food: 'upkeep.food', oil: 'upkeep.oil', iron: 'upkeep.iron', large: 'upkeep.large', reserve: 'upkeep.reserve' });
const MO_CFG = Object.freeze({
  start: 'morale.start', step: 'morale.step', food: 'morale.food', pay: 'morale.pay', paid: 'morale.paid', room: 'morale.room',
  furlough: 'morale.furlough', weary: 'morale.weary', battle: 'morale.battle', desert: 'morale.desert', loss: 'morale.loss', played: 'morale.played',
});
const UP_KEYS = Object.freeze(Object.values(UP_CFG));
const MO_KEYS = Object.freeze(Object.values(MO_CFG));
/* what a base's morale is made of, in the order the page lists it */
const MO_PARTS = Object.freeze(['food', 'pay', 'room', 'furlough', 'weary']);
/* war weariness counts up to this (the saved record's wwy, which a decree may push past 100) */
const WEARY_TOP = 100;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => plain(o) && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const countOk = c => Number.isInteger(c) && c > 0 && c <= 1e6;
const markOk = k => /^[1-9][0-9]{0,2}$/.test(String(k));
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r1 = x => Math.round(x * 10) / 10;
const r2 = x => Math.round(x * 100) / 100;
const listOk = v => Array.isArray(v) && v.length > 0 && v.every(x => fin(x) && x >= 0);
const pairOk = v => Array.isArray(v) && v.length === 2 && v.every(fin);
/* a list's value at a tier, the last one for any tier after it */
const byTier = (v, t) => v[Math.min(Number.isInteger(t) && t >= 1 ? t : 1, v.length) - 1];

/* every number is set and well formed (nothing is charged, and no morale worked out, otherwise) */
const upReady = vals => plain(vals) && fin(vals[UP_CFG.food]) && listOk(vals[UP_CFG.oil]) && listOk(vals[UP_CFG.iron]) && vals[UP_CFG.large] > 0 && fin(vals[UP_CFG.reserve]);
const moReady = vals => plain(vals) && ['food', 'pay', 'room', 'battle'].every(k => pairOk(vals[MO_CFG[k]])) && ['start', 'step', 'furlough', 'weary', 'desert', 'loss', 'played'].every(k => fin(vals[MO_CFG[k]])) && vals[MO_CFG.paid] > 0;

/* ── upkeep ── */
const unitsIn = u => (plain(u) ? Object.keys(u).reduce((t, k) => t + (markOk(k) && countOk(u[k]) ? u[k] : 0), 0) : 0);
/* every battalion of a layout (functions/ca-div-core.js layoutOf) → [{m, n, rest}], rest: in the reserve */
function slotsOf(L) {
  const out = [], add = (m, u, rest) => { const n = unitsIn(u); if (n) out.push({ m, n, rest }); };
  if (!plain(L)) return out;
  for (const d of Object.values(plain(L.divs) ? L.divs : {})) for (const s of Array.isArray(d && d.s) ? d.s : []) if (plain(s)) add(s.m, s.u, false);
  for (const list of Object.values(plain(L.rs) ? L.rs : {})) for (const s of Array.isArray(list) ? list : []) if (plain(s)) add(s.m, s.u, true);
  for (const [m, u] of Object.entries(plain(L.loose) ? L.loose : {})) add(m, u, true);
  return out;
}
/* how much more every unit of an army of this many costs: 1 up to upkeep.large, then its square root's growth */
const upLarge = (vals, units) => Math.max(1, Math.sqrt((fin(units) && units > 0 ? units : 0) / vals[UP_CFG.large]));
/* an army's upkeep a day of the region's own time. cat: the catalogue {model: {branch, tier}}; crew(M): the soldiers a unit of
   it stands for (functions/ca-crew-core.js crewOf); all: the whole army counts as in reserve, as while its nation is on leave (#852).
   → {food, oil, iron, units, rest: how many of them are in the reserve, size: what they count for, k: upLarge's}, or null
   while a number is not set */
function upBill(vals, cat, crew, L, all = false) {
  if (!upReady(vals)) return null;
  const t = { food: 0, oil: 0, iron: 0 }, share = clamp(vals[UP_CFG.reserve], 0, 1);
  let units = 0, rest = 0, size = 0;
  for (const s of slotsOf(L)) {
    const M = has(cat, s.m) ? cat[s.m] : null, idle = all || s.rest, w = s.n * (idle ? share : 1);
    units += s.n; size += w; if (idle) rest += s.n;
    if (!M) continue;
    t.food += w * crew(M) / 1000 * vals[UP_CFG.food];
    if (M.branch === 'tanks') t.oil += w * byTier(vals[UP_CFG.oil], M.tier);
    t.iron += w * byTier(vals[UP_CFG.iron], M.tier);
  }
  const k = upLarge(vals, size);
  return { food: r2(t.food * k), oil: r2(t.oil * k), iron: r2(t.iron * k), units, rest, size: r1(size), k: Math.round(k * 1000) / 1000 };
}

/* ── the bill as the nation's own half of the save keeps it: n.cup {food, oil, iron, q} ── */
/* a day's bill and q, the share of the food the nation needs that it has (1: enough), made whole; null without one */
function cupOf(c) {
  if (!plain(c)) return null;
  const out = {};
  for (const r of UP_RES) out[r] = fin(c[r]) && c[r] > 0 ? Math.min(r2(c[r]), 1e6) : 0;
  out.q = fin(c.q) ? clamp(r2(c.q), 0, 1) : 1;
  return out;
}
/* how well an army is fed, 0 to 1: the share of its nation's food there is, when its upkeep is in the nation's books at all.
   A bill for half the army or more counts in full: units built while the player was away are on no bill yet. need: the food
   the army uses a day, by the ledger */
function upFed(c, need) {
  if (!(need > 0)) return 1;
  const b = cupOf(c);
  return b ? clamp(2 * b.food / need, 0, 1) * b.q : 0;
}

/* ── morale ── */
/* the defence budget's share of a saved record's whole budget, in per cent */
function payShare(budget) {
  const v = plain(budget) ? Object.values(budget).filter(x => fin(x) && x > 0) : [], all = v.reduce((a, x) => a + x, 0);
  return all > 0 && fin(budget.defence) && budget.defence > 0 ? budget.defence / all * 100 : 0;
}
/* what a base's life adds to its morale or takes from it: {food, pay, room, furlough, weary}, each to one decimal.
   fed 0 to 1; pay: the defence share, in per cent; soldiers at the base and room for how many; war: the nation is at war;
   weary: its war weariness */
function moParts(vals, { fed = 1, pay = 0, soldiers = 0, room = 0, war = false, weary = 0 } = {}) {
  const v = k => vals[MO_CFG[k]], along = ([lo, hi], x) => lo + (hi - lo) * clamp(x, 0, 1);
  const paid = pay / v('paid'), [none, twice] = v('pay');
  return {
    food: r1(along(v('food'), fed)),
    pay: r1(paid < 1 ? none * (1 - Math.max(0, paid)) : twice * Math.min(1, paid - 1)) || 0,
    room: r1(along(v('room'), soldiers > 0 ? room / soldiers : 1)),
    furlough: war ? 0 : v('furlough'),
    weary: r1(v('weary') * clamp(weary / WEARY_TOP, 0, 1)) || 0,
  };
}
/* the morale a base's life adds up to, 0 to 100 */
const moTarget = (vals, parts) => Math.round(clamp(MO_PARTS.reduce((t, k) => t + (plain(parts) && fin(parts[k]) ? parts[k] : 0), vals[MO_CFG.start]), 0, 100));
/* a base's morale as kept (bm), or a new base's */
const moNow = (vals, bm, b) => (has(bm, b) && fin(bm[b]) ? clamp(bm[b], 0, 100) : vals[MO_CFG.start]);
/* one day towards the target, morale.step at most */
const moStep = (vals, was, target) => r1(clamp(was + clamp(target - was, -vals[MO_CFG.step], vals[MO_CFG.step]), 0, 100));
/* a battle its division fought: won or lost, felt at once */
const moBattle = (vals, was, won) => r1(clamp(was + vals[MO_CFG.battle][won ? 1 : 0], 0, 100));
/* the same on an army record (caForces/{uid}): the base of its division `div` feels it → {bm}, what changes, or {} for a division
   with no base or while a number is not set */
function moFelt(vals, army, div, won) {
  const d = plain(army) && plain(army.div) && has(army.div, div) ? army.div[div] : null, b = plain(d) && typeof d.b === 'string' ? d.b : '';
  if (!b || !moReady(vals)) return {};
  const bm = plain(army.bm) ? army.bm : {};
  return { bm: { ...bm, [b]: moBattle(vals, moNow(vals, bm, b), won) } };
}

/* ── desertion ── */
/* how many of n units leave a base in a day at this morale: none from morale.desert up, else morale.loss of them, at least one
   and never the last */
const moLeave = (vals, morale, n) => (morale < vals[MO_CFG.desert] ? moShare(vals[MO_CFG.loss], n) : 0);
/* this share of n units: at least one, never the last */
const moShare = (share, n) => (!(share > 0) || !(n > 1) ? 0 : Math.min(n - 1, Math.max(1, Math.round(n * share))));
/* the units that desert base b, taken off a layout: the least experienced battalions first, the reserve's before a division's
   of the same experience, the oldest mark first. A division away on a march and a battalion in refit are out of reach. share:
   how much of them leaves whatever their morale, when nobody plays the nation any more (functions/ca-quit-core.js, #851).
   → {L: a new layout, gone: [{m, mk, c}]} */
function moDesert(vals, L0, b, morale, share = null) {
  const L = { ...L0, divs: { ...L0.divs }, rs: { ...L0.rs } }, at = [];
  const list = (s, put, rest) => { const c = s.map(x => ({ ...x, u: { ...x.u } })); put(c); c.forEach((x, i) => { if (!x.rf && unitsIn(x.u)) at.push({ x, i, rest }); }); };
  if (Array.isArray(L.rs[b])) list(L.rs[b], c => { L.rs[b] = c; }, 0);
  for (const id of Object.keys(L.divs).sort()) if (L.divs[id].b === b && !L.divs[id].mr) list(L.divs[id].s, s => { L.divs[id] = { ...L.divs[id], s }; }, 1);
  const all = at.reduce((t, e) => t + unitsIn(e.x.u), 0);
  let left = share === null ? moLeave(vals, morale, all) : moShare(share, all);
  const sum = new Map();
  for (const { x } of at.sort((p, q) => (p.x.x || 0) - (q.x.x || 0) || p.rest - q.rest || p.i - q.i)) for (const mk of Object.keys(x.u).sort((p, q) => p - q)) {
    const c = Math.min(left, x.u[mk]), k = x.m + '\n' + mk;
    if (!(c > 0)) continue;
    left -= c; sum.set(k, (sum.get(k) || 0) + c);
    if (x.u[mk] > c) x.u[mk] -= c; else delete x.u[mk];
    if (x.bt > unitsIn(x.u)) { if (unitsIn(x.u)) x.bt = unitsIn(x.u); else delete x.bt; }
  }
  const keep = s => s.filter(x => unitsIn(x.u) > 0);
  if (sum.size) {
    if (Array.isArray(L.rs[b])) { L.rs[b] = keep(L.rs[b]); if (!L.rs[b].length) delete L.rs[b]; }
    for (const id of Object.keys(L.divs)) if (L.divs[id].b === b) L.divs[id] = { ...L.divs[id], s: keep(L.divs[id].s) };
  }
  return { L, gone: [...sum].map(([k, c]) => { const [m, mk] = k.split('\n'); return { m, mk: Number(mk), c }; }) };
}
return Object.freeze({UP_RES, UP_CFG, MO_CFG, UP_KEYS, MO_KEYS, MO_PARTS, WEARY_TOP, upReady, moReady, upLarge, upBill, cupOf, upFed, payShare, moParts, moTarget, moNow, moStep, moBattle, moFelt, moLeave, moDesert});
};

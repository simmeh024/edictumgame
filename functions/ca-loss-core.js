/* What a battle costs and teaches (#830; ideas 465, 473, 88, 8 and 392 in the private design document; docs/ca-losses.md).
   Pure: no clock, no Firebase, no dice. The resolver runs it for every battle at arrival (functions/ca-fight.js fightOut
   and functions/ca-march-due.js), the balance simulation for whole campaigns (functions/ca-balance.js), and every number
   is the config's (part ca1, issue 830).

   In words, for a battle whose winner had a chance of w:
     - the losses follow the odds. The winner loses loss.win of its units: the first number at even odds or worse, the
       second at SURE_AT or above, in a straight line between. The loser loses loss.lose in the same way, more the surer
       the winner was;
     - a battle against the Home Guard costs the attacker loss.guard instead, by its own odds, whoever wins. The Home Guard
       itself loses nothing: it is worked out live (#829);
     - self-defence (#815) spares a battalion its share of that (functions/ca-section-core.js sdRate), before rounding;
     - losses are whole units. What is left over is carried to the division's next battle (lc on its record), so a small
       battalion pays the same share as a large one over a campaign, and none is safe by rounding. The winner always keeps
       a unit: it holds the hex;
     - a lost unit's crew (functions/ca-crew-core.js crewOf) is wounded or killed: loss.wounded of it is wounded, and a
       Field Hospital at the division's base (bb.save) makes the dead fewer still. The wounded lie loss.heal hours in the
       battalion's wc and count towards the manpower pool at once; the dead come off the pool, and their places fill again
       as the young come of age, half of them every loss.refill days (functions/ca-crew-core.js deadAt);
     - every battalion that fought gains experience, both sides: exp.battle bands at even odds, up to twice that against the
       odds and next to nothing in a sure win; the loser exp.lost of it, and against the Home Guard exp.guard of it. Losing
       half of its peak count costs a battalion a band (idea 8), and each half of that again another. Only battles take
       experience beyond Veteran (idea 485; drills, functions/ca-drill-core.js, stop there).
   The most a nation loses in a day, and the units battered instead, are functions/ca-cap-core.js (#849): the resolver splits a
   defender's losses by it, and what is left of them comes here.
   Not here: a division destroyed (#833), and the people
   lost with the crews (the server does not write into a saved nation). */
import { sdRate } from './ca-section-core.js';
import { crewOf, woundedAt } from './ca-crew-core.js';
import { battered, batteredAfter } from './ca-cap-core.js';

/* the config's numbers this module reads, all with a default */
export const LOSS_CFG = Object.freeze({
  win: 'loss.win', lose: 'loss.lose', guard: 'loss.guard', wounded: 'loss.wounded', heal: 'loss.heal', refill: 'loss.refill',
  xp: 'exp.battle', xpLost: 'exp.lost', xpGuard: 'exp.guard',
});
export const LOSS_KEYS = Object.freeze(Object.values(LOSS_CFG));
/* the winner's chance from which a win is sure: the losses are the config's second number */
export const SURE_AT = 0.9;
/* what a division that never fought carries: half a unit, so its first losses are rounded to the nearest whole unit */
export const CARRY = 0.5;
/* the highest experience band, Legendary (functions/ca-div-core.js EXP_BANDS) */
export const XP_TOP = 4;
const HOUR = 3600000, DAY = 24 * HOUR;

const fin = x => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const r3 = x => Math.round(x * 1000) / 1000;
const r9 = x => Math.round(x * 1e9) / 1e9;
const share = x => fin(x) && x >= 0 && x <= 1;
const pair = v => Array.isArray(v) && v.length === 2 && v.every(share);

/* the numbers as get(key) gives each: {cfg, missing}, missing the keys with no value, or not one these rules can read */
export function lossCfg(get) {
  const cfg = {}, missing = [];
  for (const [k, key] of Object.entries(LOSS_CFG)) {
    const v = get(key), ok = k === 'win' || k === 'lose' || k === 'guard' ? pair(v) : k === 'heal' || k === 'refill' ? fin(v) && v > 0 : k === 'xp' ? fin(v) && v >= 0 : share(v);
    if (ok) cfg[k] = v; else missing.push(key);
  }
  return { cfg, missing };
}

/* how sure a chance is: 0 at even odds or worse, 1 at SURE_AT or above */
export const sureness = p => clamp((p - 0.5) / (SURE_AT - 0.5), 0, 1);
const along = (v, t) => v[0] + (v[1] - v[0]) * t;

/* the share of its units each side loses: p the attacker's chance, win whether the attacker won, hg whether the Home Guard
   defended; L: lossCfg's → {att, def} */
export function lossRates(L, p, win, hg = false) {
  if (hg) return { att: along(L.guard, sureness(p)), def: 0 };
  const t = sureness(win ? p : 1 - p), won = along(L.win, t), lost = along(L.lose, t);
  return win ? { att: won, def: lost } : { att: lost, def: won };
}

/* what a division carries into a battle (lc on its record) */
export const carryOf = lc => (fin(lc) && lc >= 0 && lc < 1 ? lc : CARRY);

/* a side's losses at a rate, whole units: units the division's (functions/ca-strength.js armyOf: {i, m, mk, count, sd}),
   vals the config's for self-defence, div its id, lc what it carries, keep: it won, and keeps a unit.
   The losses the units owe are laid end to end behind what is carried, and each unit's line loses the whole numbers it
   passes: so each loses its share rounded up or down, the division the whole number its losses together come to, and the
   rest is carried → {lost: [{div, i, m, mk, c}] for lossesSeal, lc} */
export function lossesOf(units, rate, { vals = {}, div = '', lc, keep = false } = {}) {
  const lost = [], list = (Array.isArray(units) ? units : []).filter(u => u && Number.isInteger(u.count) && u.count > 0);
  let at = carryOf(lc), n = 0;
  for (const u of list) {
    const to = r9(at + u.count * Math.min(1, sdRate(vals, rate, u.sd))), c = Math.floor(to) - Math.floor(at);
    at = to;
    if (c > 0) { lost.push({ div, ...(Number.isInteger(u.i) ? { i: u.i } : {}), m: u.m, mk: u.mk, c }); n += c; }
  }
  if (keep && n && n >= list.reduce((t, u) => t + u.count, 0)) {
    const last = lost[lost.length - 1];
    if (--last.c === 0) lost.pop();
  }
  return { lost, lc: r9(at - Math.floor(at)) % 1 };
}

/* what the losses cost, battalion by battalion: units the division's before the battle, lost what lossesOf took, save the
   share fewer dead of its base's Field Hospital (functions/ca-bld-core.js bldEffects) → {by: {i: {n: its units before,
   c: lost, k: killed, w: wounded}}, c, k, w} in all. Every battalion that fought is listed */
export function tollOf(units, lost, { vals, L, save = 0 }) {
  const by = {}, all = { c: 0, k: 0, w: 0 }, dead = (1 - L.wounded) * (1 - (share(save) ? save : 0));
  for (const u of Array.isArray(units) ? units : []) {
    if (!Number.isInteger(u.i)) continue;
    const b = by[u.i] || (by[u.i] = { n: 0, c: 0, k: 0, w: 0 }), x = (Array.isArray(lost) ? lost : []).find(y => y.i === u.i && y.m === u.m && y.mk === u.mk);
    b.n += u.count;
    if (!x) continue;
    const crew = x.c * crewOf(vals, u), k = Math.round(crew * dead);
    b.c += x.c; b.k += k; b.w += crew - k;
    all.c += x.c; all.k += k; all.w += crew - k;
  }
  return { by, ...all };
}

/* the experience a side's battalions gain, in bands: p its own chance, won whether it won, hg against the Home Guard */
export const xpGain = (L, p, won, hg = false) => r3(L.xp * 2 * (1 - clamp(p, 0, 1)) * (won ? 1 : L.xpLost) * (hg ? L.xpGuard : 1));

/* the times a battalion of n units has been halved from its peak */
const halved = (pk, n) => (n > 0 && pk > n ? Math.floor(Math.log2(pk / n) + 1e-9) : 0);
/* a battalion's slot after the battle: its experience a band down for each half of its peak it lost in it, and gain up;
   its wounded, those still lying with the new ones, until heal ms from the battle at at; its battered units (#849). t: tollOf's
   for it, b how many more are battered; the slot's units are already cut (lossesSeal) */
export function slotAfter(sl, t, { gain = 0, at, heal }) {
  const pk = Math.max(t.n, Number.isInteger(sl.pk) && sl.pk > 0 ? sl.pk : 0), drop = t.c ? halved(pk, t.n - t.c) - halved(pk, t.n) : 0;
  const { wh, bt: _b, ...rest } = sl, wc = woundedAt(sl, at) + t.w, bt = batteredAfter(battered(sl, t.n), { n: t.n, c: t.c, b: t.b || 0 });
  return { ...rest, pk, x: r3(clamp((fin(sl.x) ? sl.x : 0) - drop + gain, 0, XP_TOP)), wc, ...(wc ? { wh: t.w ? at + heal : wh } : {}), ...(bt ? { bt } : {}) };
}
/* a division's record after a battle: every battalion that fought, and what it carries to its next */
export const divAfter = (D, T, { lc, gain, at, heal }) => ({ ...D, lc, s: (Array.isArray(D.s) ? D.s : []).map((sl, i) => (sl && T.by[i] ? slotAfter(sl, T.by[i], { gain, at, heal }) : sl)) });

/* the two times, in ms before the region's clock */
export const healMs = L => L.heal * HOUR;
export const refillMs = L => L.refill * DAY;

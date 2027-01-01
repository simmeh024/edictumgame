// GENERATED from functions/ca-leave-core.js by tools/ca-leave-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-leave-lazy.mjs
// The rules of leave of Operation Citadel Ares as a lazy page (docs/ca-leave.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).caleavecore=function(G){
'use strict';
const {} = G;
/* Leave, made safe: the rules (#852; docs/ca-leave.md; ideas 450 and 270 in the private design document). One pure module, with no
   import, no clock and no Firebase: the server runs it (functions/ca-leave.js) and the game the very same code as a lazy page,
   game/lazy/caleavecore.js, written from it by node tools/ca-leave-lazy.mjs (a test fails while the copy is not current).

   A player who goes away asks for leave of a whole number of days:
     - leave.most days at the most, and no more than leave.total in any leave.over;
     - it begins leave.wait hours after it is asked for, so nobody slips away from a war that is coming;
     - it does not begin while the nation has a war or a casus belli open, with a computer nation too: then it is off.
   While it lasts nobody may begin a war with the nation, and it begins none itself. Its divisions come home and stay, every base is
   on Hold, its army costs what units in reserve cost, and its days of morale wait. It can be ended at any moment.

   Kept in the army record (caForces/{uid}), which the nation alone may read:
     lv {q, a, b, due, on?, l?, no?}
       q, a, b   when it was asked for, when it begins and when it ends; due its next due event (kind leave)
       on        it has begun
       l         [[a, b]…]: those it had, while they still count towards the limit
       no        {w: 'war' | 'casus' | 'off', t}: the last one did not begin, why and when; q, a, b and due are gone then, as they are
                 after one that is over
   Every time is in the region's own time (ms: real milliseconds of a span of it): the Forbidden Reach's days are shorter. */
const LV_CFG = Object.freeze({ most: 'leave.most', total: 'leave.total', over: 'leave.over', wait: 'leave.wait' });
const LV_KEYS = Object.freeze(Object.values(LV_CFG));
const LV_WHY = Object.freeze({
  ca_lv_bad: 'That is not a leave.',
  ca_lv_nation: 'Found your nation first.',
  ca_lv_unset: 'Leave has no limits yet. Try again later.',
  ca_lv_days: 'Choose a whole number of days, {n} at the most.',
  ca_lv_on: 'Your nation is on leave already.',
  ca_lv_asked: 'You have asked for leave already. Call it off first if you want other days.',
  ca_lv_full: 'You have had too much leave lately: no more than {t} days in any {o}.',
  ca_lv_room: 'You have had leave lately, so {n} days is the most you can have now.',
  ca_lv_war: 'A nation at war cannot go on leave. End the war with {w} first.',
  ca_lv_casus: 'You cannot go on leave with a casus belli open. The one between you and {w} has to be settled, or to run out, first.',
  ca_lv_none: 'You have not asked for leave.',
});
const DAY = 864e5, HOUR = 36e5;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);

/* every limit is set and makes sense */
const lvReady = vals => plain(vals) && Number.isInteger(vals[LV_CFG.most]) && vals[LV_CFG.most] > 0 && fin(vals[LV_CFG.total]) && vals[LV_CFG.total] > 0 && fin(vals[LV_CFG.over]) && vals[LV_CFG.over] >= vals[LV_CFG.total] && fin(vals[LV_CFG.wait]) && vals[LV_CFG.wait] >= 0;
/* the record, made whole: {q, a, b, due, on, l, no}; a 0 when no leave is asked for and none is on */
function lvOf(army) {
  const x = plain(army) && plain(army.lv) ? army.lv : {}, has = fin(x.a) && fin(x.b) && x.b > x.a;
  const l = (Array.isArray(x.l) ? x.l : []).map(e => (Array.isArray(e) ? e : plain(e) ? [e.a, e.b] : [])).filter(([a, b]) => fin(a) && fin(b) && b > a);
  return { q: has && fin(x.q) ? x.q : 0, a: has ? x.a : 0, b: has ? x.b : 0, due: has && typeof x.due === 'string' ? x.due : '', on: has && x.on === true, l,
    no: plain(x.no) && fin(x.no.t) && typeof x.no.w === 'string' ? { w: x.no.w, t: x.no.t } : null };
}
/* the record as it counts at t: one whose end has passed is over, and one that should have begun an hour ago did not (its due event
   went with the region the nation left) */
function lvAt(V, t) {
  if (!V.a || (V.on ? t < V.b : t < V.a + HOUR)) return V;
  return { ...V, q: 0, a: 0, b: 0, due: '', on: false, l: V.on ? [...V.l, [V.a, V.b]] : V.l };
}
/* it is on leave at t */
const lvOn = (V, t) => V.on && t >= V.a && t < V.b;
/* how much of [from, to] those it had cover, in ms */
const had = (l, from, to) => l.reduce((t, [a, b]) => t + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);
/* the most days a leave that begins at a can have: 0 to leave.most. Over any leave.over days that end during it, those it had and this
   one may come to leave.total: as it goes on that only grows, so the day it ends decides */
function lvRoom(vals, V, a, ms) {
  const fits = n => { const b = a + ms(n * DAY); return b - a + had(V.l, b - ms(vals[LV_CFG.over] * DAY), a) <= ms(vals[LV_CFG.total] * DAY) + 1; };
  let n = vals[LV_CFG.most];
  while (n > 0 && !fits(n)) n--;
  return n;
}
/* when it would begin */
const lvStart = (vals, now, ms) => now + ms(vals[LV_CFG.wait] * HOUR);
/* leave of n days asked for now → {a, b} or {why, n?}: what LV_WHY says, and its number */
function lvAsk(vals, V, { n, now, ms, war = '', casus = '' }) {
  if (!lvReady(vals)) return { why: 'ca_lv_unset' };
  if (V.on) return { why: 'ca_lv_on' };
  if (V.a) return { why: 'ca_lv_asked' };
  if (!Number.isInteger(n) || n < 1 || n > vals[LV_CFG.most]) return { why: 'ca_lv_days', n: vals[LV_CFG.most] };
  if (war) return { why: 'ca_lv_war', w: war };
  if (casus) return { why: 'ca_lv_casus', w: casus };
  const a = lvStart(vals, now, ms), room = lvRoom(vals, V, a, ms);
  if (n > room) return room ? { why: 'ca_lv_room', n: room } : { why: 'ca_lv_full', t: vals[LV_CFG.total], o: vals[LV_CFG.over] };
  return { a, b: a + ms(n * DAY) };
}
/* a refusal in words */
const lvSay = r => LV_WHY[r.why].replace(/\{(\w)\}/g, (_, k) => String(r[k] ?? ''));
/* those it had that can still count, the last LV_KEEP of them: [{a, b}], as the record keeps them (Firestore keeps no list in a list) */
const LV_KEEP = 60;
const kept = (vals, l, now, ms) => l.filter(([, b]) => !lvReady(vals) || b > now - ms((vals[LV_CFG.over] + vals[LV_CFG.most]) * DAY)).slice(-LV_KEEP).map(([a, b]) => ({ a, b }));
const rest = (vals, l, now, ms) => { const k = kept(vals, l, now, ms); return k.length ? { l: k } : {}; };
/* the record after each step. vals may have no limits any more: then all it had is kept */
const lvAskDone = (vals, V, { a, b, now, due, ms }) => ({ q: now, a, b, due, ...rest(vals, V.l, now, ms) });
const lvBegun = (vals, V, { now, due, ms }) => ({ q: V.q, a: V.a, b: V.b, on: true, due, ...rest(vals, V.l, now, ms) });
/* it did not begin: w 'war' or 'casus', or 'off' when the player called it off */
const lvNot = (vals, V, { w, now, ms }) => ({ no: { w, t: now }, ...rest(vals, V.l, now, ms) });
/* over, at its end or before it: what it had of it counts */
const lvOver = (vals, V, { now, ms }) => rest(vals, [...V.l, [V.a, Math.max(V.a + 1, Math.min(now, V.b))]], now, ms);

/* ── its two sides of a war ── */
/* until when a nation is on leave, by its public summary's lv; 0 when it is not */
const lvUntil = (pub, now) => (fin(pub) && pub > now ? pub : 0);
/* why a nation may not begin a war with nm. mine, theirs: until when each is on leave; it: whether nm may begin one with this nation
   instead → {why, until, say} or null */
function lvWar({ mine = 0, theirs = 0, nm = 'That nation', it = false }) {
  if (it && mine) return { why: 'leave', until: mine, say: `${nm} cannot attack you now: your nation is on leave.` };
  if (it && theirs) return { why: 'leaveMe', until: theirs, say: `${nm} is on leave, so it begins no war.` };
  if (mine) return { why: 'leaveMe', until: mine, say: 'Your nation is on leave, so it begins no war. End your leave first.' };
  if (theirs) return { why: 'leave', until: theirs, say: `${nm} is on leave. Nobody can begin a war with it until it is back.` };
  return null;
}

/* ── the saved record ── */
/* a save may not set a holiday of its own where leave is the rule (n.away {a, b}): what it has is its leave (V), the holiday the saved
   record had already, the same one ended sooner, or none. now: the server's time → what the record keeps, or undefined for none */
function lvAway(next, before, V, now) {
  const ok = w => plain(w) && fin(w.a) && fin(w.b) && w.b > w.a, was = ok(before) ? { a: before.a, b: before.b } : undefined;
  if (!ok(next)) return next === undefined || next === null ? undefined : was;
  const w = { a: next.a, b: next.b };
  if (was && w.a === was.a && w.b <= was.b) return w;
  if (V.a && w.a === V.a && w.b <= V.b) return w;
  const last = V.l[V.l.length - 1];
  if (last && w.a === last[0] && w.b <= last[1] + 60000) return w;
  return was && was.b > now ? was : undefined;
}
return Object.freeze({LV_CFG, LV_KEYS, LV_WHY, lvReady, lvOf, lvAt, lvOn, lvRoom, lvStart, lvAsk, lvSay, LV_KEEP, lvAskDone, lvBegun, lvNot, lvOver, lvUntil, lvWar, lvAway});
};

/* Warnings of a march, as they are kept (#856; docs/ca-warnings.md; the rules: functions/ca-warn-core.js; when the server
   looks: functions/ca-warn-due.js).

   Two places:
     caForces/{foe}/wrn/{march}  the warning itself, in the documents of the nation attacked, which only that nation reads:
                                 {l, sn, c, end, f}, what its level tells and nothing else (warnOf). It is there from the
                                 moment the march is seen until it arrives, turns back or is no longer aimed at that nation
     caDue/{arrival}             on the march's own arrival, which no player reads, what the server knows of it (d.wn):
                                   i   the due event of the next look, while there is one
                                   p   the share of its way the last look planned was for
                                   sn  when it was seen; u whom it was seen by, l at which level
   So a march nobody has seen leaves nothing in the defender's documents; and nothing on the attacker's own march tells it
   that it was seen, or how well its target is watched.

   This module is imported by the marches' handlers (functions/ca-march-due.js), so it imports neither them nor the resolver:
   what adds and drops a due event is handed in. */
import { forceRef, forcesSet } from './ca-forces.js';
import { marchWhen } from './ca-march-core.js';
import { warnNext, warnOf } from './ca-warn-core.js';

/* the collection under caForces/{uid} (functions/ca-forces.js FORCE_KINDS), and the due event's kind (functions/ca-resolver.js) */
export const WARN_COL = 'wrn';
export const WARN_KIND = 'warn';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
/* a nation the game plays has nobody to warn */
const plays = u => typeof u === 'string' && !!u && !u.startsWith('npc-');

/* the next look at a march, planned: at the next moment a level may see it. add: adds a due event (dueAdd); m: the march ({at});
   gone: the share of its way behind it; left: warnLeft's. The look falls due before the arrival, also where both come at the
   same moment (dep: the resolver's order). → d.wn's {i, p}, or null where no level sees any more of it */
export function warnPlan(add, { m, left, gone = 0, u, x, now }) {
  const p = warnNext(gone, left), at = p === null ? null : marchWhen(m, p);
  return at === null ? null : { i: add({ k: WARN_KIND, at: Math.max(at, now), dep: m.at[0] - 1, u, x }), p };
}

/* ── in a run of the resolver ── */
const key = (u, x) => 'wrn:' + u + '/' + x;
/* what the server knows of a march, as this run left it, else as its arrival's due event says (d) */
export const warnNow = (ctx, u, x, d) => (ctx.state.has(key(u, x)) ? ctx.state.get(key(u, x)) : d && plain(d.wn) ? d.wn : {});
export const warnKeep = (ctx, u, x, W) => ctx.state.set(key(u, x), W);
/* the warning written, whole each time: a nation gone meanwhile leaves no half of one, and no write that fails. c, end: the
   target and the arrival; f: whose march it is */
export function warnSet(w, db, { reg, parts, W, x, c, end, f, now }) {
  if (W.u && plays(W.u)) forcesSet(w, db, W.u, { reg, parts, kind: WARN_COL, id: x, data: warnOf(W.l, { sn: W.sn, c, end, f }), now });
}
export function warnClear(w, db, W, x) { if (W && W.u && plays(W.u)) w.delete(forceRef(db, W.u, WARN_COL, x)); }

/* a march is over for whoever watches it: it arrived, turned back, or is gone. The next look is off and the warning goes. drop:
   the resolver's dueDrop; run: the ids of the events of this run, which it deletes itself */
export function warnOver(w, db, W, x, drop, run) {
  if (!W) return;
  if (W.i && !(run && run.has(W.i))) drop(w, db, W.i);
  warnClear(w, db, W, x);
}

/* the ground changed under a march on its way (functions/ca-march-due.js MARCH_GROUND_DUE): a look still to come moves with its
   times, a warning given says the new time, and a march whose target or last step changed hands is looked at again. m: the march
   as it is now; look: it has to be looked at again. → what its arrival's due event says from now on, or null for no change */
export function warnShift(tx, ctx, { u, x, d, m, look }) {
  const W = warnNow(ctx, u, x, d), db = ctx.db;
  if (typeof W.p !== 'number') return null;
  /* its look is in this very run: it sees the march as it is by then */
  if (W.i && ctx.run && ctx.run.has(W.i)) return null;
  const { i, ...rest } = W;
  if (!i && !look && !rest.u) return null;
  if (i) ctx.drop(tx, db, i);
  const at = marchWhen(m, W.p), n = i || look ? ctx.add(tx, { k: WARN_KIND, at: Math.max(at, ctx.now), dep: m.at[0] - 1, u, x }) : '';
  const next = { ...rest, ...(n ? { i: n } : {}) };
  warnSet(tx, db, { reg: ctx.reg, parts: ctx.parts, W: next, x, c: m.h[m.h.length - 1], end: m.end, f: u, now: ctx.now });
  warnKeep(ctx, u, x, next);
  return next;
}

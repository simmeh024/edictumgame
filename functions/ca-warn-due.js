/* The server looks at a march (#856; docs/ca-warnings.md; the rules: functions/ca-warn-core.js; what is kept: functions/
   ca-warnings.js). The handler of the resolver's due events of kind warn (functions/ca-resolver.js RES_KINDS): u whose march it
   is, x the march. An attack is looked at when so much of its way is left that a level of the ladder may see it, and again when
   its target, or the hex it steps from, changed hands on the way (functions/ca-march-due.js MARCH_GROUND_DUE).

     - whom it would be fought with now, as at its arrival: the nation whose division holds the target, or whose land it is;
     - a war between the two: with none, nobody is warned (a march with no war ends without a battle);
     - the best level covering the target. Seen, the nation attacked gets a warning, holding what that level tells; not seen,
       nothing is written there, and the march is looked at again when the next level may see it;
     - the first time a nation sees it, the divisions of its bases on Fall back leave (functions/ca-fall.js, #860).

   Once seen by a nation it stays seen by it. A march nobody has seen when it arrives is a surprise (functions/ca-fight.js
   marchSeen): what was seen, and by whom, is on the arrival's due event, where no player reads it. */
import { caCfgLoad } from './ca-config.js';
import { marchShare } from './ca-march-core.js';
import { aimNow, aimOf, marchRefOf, warAt } from './ca-march-due.js';
import { warNow, warOverNow } from './ca-war-due.js';
import { chanRun } from './ca-chan.js';
import { warnCover, warnLeft, warnOf, warnSees } from './ca-warn-core.js';
import { isNpc } from './ca-npc-core.js';
import { TELL_KIND } from './ca-tell-core.js';
import { fallLoad, fallRun } from './ca-fall.js';
import { warnClear, warnKeep, warnNow, warnPlan, warnSet } from './ca-warnings.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const WARN_DUE = Object.freeze({
  n: 'a march is looked at',
  async load(tx, ev, ctx) {
    if (!ev.u || !ev.x) return {};
    const s = await tx.get(marchRefOf(ctx.db, ev.u, ev.x)), m = s.exists ? s.data() : null;
    if (!m || m.st !== 'go' || m.k !== 'at' || !Array.isArray(m.h) || m.h.length < 2 || typeof m.due !== 'string') return {};
    const a = await tx.get(ctx.db.doc('caDue/' + m.due)), L = { m, arr: a.exists ? { id: a.id, d: a.get('d') } : null, ...(await aimOf(tx, ctx, ev, m)), war: false };
    if (L.foe && L.foe !== ev.u) L.war = (await warAt(tx, ctx, ev, m, L.foe)).war;
    const conf = ctx.conf || await caCfgLoad(ctx.now);
    /* what its enemy's standing orders ask, should it be seen (#860) */
    const fall = L.war && !isNpc(L.foe) ? await fallLoad(tx, ctx, L.foe, { conf }) : null;
    return Object.assign(L, { left: warnLeft(k => conf.vals[k]), fall });
  },
  run(tx, ev, L, ctx) {
    const { db, reg, parts, now } = ctx, { u, x } = ev;
    if (!L.m || !L.arr) return { over: true };
    const A = aimNow(ctx, L, ev), m = A.m, W = warnNow(ctx, u, x, L.arr.d);
    /* it arrived or turned back in this very run, or another look took this one's place */
    if (m.st !== 'go' || m.due !== L.arr.id || (W.i && W.i !== ev.id)) return { over: true };
    const { i: _, ...was } = W, keep = W2 => { tx.update(db.doc('caDue/' + L.arr.id), { d: { ...(plain(L.arr.d) ? L.arr.d : {}), wn: W2 } }); warnKeep(ctx, u, x, W2); };
    /* another nation took the target, or left it, in this very run: the next run reads who it is */
    if (!A.own && A.foe !== L.foe) { keep({ ...was, i: ctx.add(tx, { k: 'warn', at: now, dep: m.at[0] - 1, u, x }) }); return { later: true }; }
    const gone = marchShare(m, ev.at), war = !A.own && L.war === true && !warOverNow(ctx, u, A.foe), l = war ? warnCover({ g: m.g, held: A.foeThere }) : 0;
    /* seen by it already: it stays seen */
    if (war && was.u === A.foe) { keep(was); return { seen: was.l }; }
    if (was.u) warnClear(tx, db, was, x);
    if (!warnSees(l, gone, L.left)) {
      const next = warnPlan(o => ctx.add(tx, o), { m, left: L.left, gone, u, x, now });
      keep(next || { p: was.p });
      return { seen: 0 };
    }
    const W2 = { p: was.p, sn: ev.at, u: A.foe, l };
    warnSet(tx, db, { reg, parts, W: W2, x, c: m.h[m.h.length - 1], end: m.end, f: u, now });
    /* and a line in its own copy of their war channel, with what the warning tells (#847). The attacker's says nothing: nobody
       tells it that it was seen */
    const tells = warnOf(l, { c: m.h[m.h.length - 1], end: m.end, f: u });
    chanRun(tx, ctx, warNow(ctx, u, A.foe), 'seen', { [A.foe]: { m: x, h: tells.c, by: tells.f } }, ev.at);
    keep(W2);
    /* and it is told to that nation's player once this run is done (functions/ca-warn-tell.js, #859) */
    if (ctx.tell) ctx.tell.push({ k: TELL_KIND, u: A.foe, x });
    /* the divisions of its bases on Fall back leave now, before the attack is there (functions/ca-fall.js, #860) */
    const fell = fallRun(tx, ctx, A.foe, L.fall, { c: tells.c, f: u, at: ev.at });
    return { seen: l, ...(fell.length ? { fell: fell.reduce((n, y) => n + y.d.length, 0) } : {}) };
  },
});

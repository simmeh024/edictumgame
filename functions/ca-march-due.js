/* Marches in the resolver (#825; docs/ca-marches.md; idea 435 in the private design document): the handlers of two kinds
   of due event (functions/ca-resolver.js RES_KINDS).
     arrive  a march arrives at its target. Its march is marked arrived (st 'in', ar: when). The battle at arrival comes
             with #828, in this same handler.
     ground  the ground changed on some hexes of the region (a post, a crater, a flood, a hex changing hands: their features
             add it, functions/ca-march.js groundAdd). Every march on its way through them has the time left worked out
             again (functions/ca-march-core.js marchAgain), and its arrival moved to the new time.
   Kept apart from functions/ca-march.js, which adds the events through the resolver (dueAdd), because the resolver imports
   these handlers: neither module may import the other while it is being read.

   The ground's event finds the marches it touches by their routes: an arrival's event carries its march's route (d.h),
   and one query asks for the region's events whose route holds any of the changed hexes (MARCH_INDEX,
   firestore.indexes.json). It reads at most MARCH_READ_MAX of them, then each one's march.

   In one run (functions/ca-resolver.js resolveRun), loads come before writes:
     - an arrival due in the same run is not timed again: it arrives as it was timed, in its turn;
     - an arrival worked out again lands no earlier than the run's own time, so the run never meets an event earlier than
       one it has handled;
     - what one handler changed, a later one sees (ctx.state, by march), so two changes in one run both count. */
import { HttpsError } from 'firebase-functions/v2/https';
import { forceRef } from './ca-forces.js';
import { groundChange, marchAgain, MARCH_WHY } from './ca-march-core.js';
import { regionMs } from './forbidden.js';

/* the collection of a nation's marches under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const MARCH_COL = 'mar';
/* the due events' collection: functions/ca-resolver.js CA_DUE (that module imports this one, test/ca-march.test.mjs) */
const DUE = 'caDue';
/* the arrivals one change of the ground reads at most */
export const MARCH_READ_MAX = 200;
/* the index the ground's question needs: the region's due events by the hexes of their routes */
export const MARCH_INDEX = Object.freeze({ collectionGroup: DUE, queryScope: 'COLLECTION', fields: Object.freeze([
  Object.freeze({ fieldPath: 'd.h', arrayConfig: 'CONTAINS' }), Object.freeze({ fieldPath: 'reg', order: 'ASCENDING' })]) });
export const MARCH_DUE_WHY = Object.freeze({ ...MARCH_WHY, ca_mar_gone: 'That march is not on its way any more.' });

const refuse = code => new HttpsError('failed-precondition', MARCH_DUE_WHY[code], { code });
const keyOf = (u, x) => 'mar:' + u + '/' + x;
const marchRefOf = (db, u, x) => forceRef(db, u, MARCH_COL, x);

/* a march arrives: it is marked arrived. The battle at arrival is #828's */
export const MARCH_ARRIVE_DUE = Object.freeze({
  n: 'a march arrives',
  async load(tx, ev, ctx) {
    if (!ev.u || !ev.x) throw refuse('ca_mar_gone');
    const s = await tx.get(marchRefOf(ctx.db, ev.u, ev.x));
    return { m: s.exists ? s.data() : null };
  },
  run(tx, ev, L, ctx) {
    const k = keyOf(ev.u, ev.x), m = ctx.state.get(k) || L.m;
    if (!m || m.st !== 'go' || m.due !== ev.id) throw refuse('ca_mar_gone');
    tx.update(marchRefOf(ctx.db, ev.u, ev.x), { st: 'in', ar: ev.at, t: ctx.now });
    ctx.state.set(k, { ...m, st: 'in', ar: ev.at });
    return { to: m.h[m.h.length - 1] };
  },
});

/* the ground changed: every march on its way through the hexes has the time left worked out again */
export const MARCH_GROUND_DUE = Object.freeze({
  n: 'the ground changes',
  async load(tx, ev, ctx) {
    const G = groundChange(ev.d && ev.d.g);
    if (!G) throw refuse('ca_mar_ground');
    const q = await tx.get(ctx.db.collection(DUE).where('reg', '==', ctx.reg).where('d.h', 'array-contains-any', Object.keys(G).map(Number)).limit(MARCH_READ_MAX));
    const evs = q.docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === 'arrive' && e.u && e.x);
    const snaps = evs.length ? await tx.getAll(...evs.map(e => marchRefOf(ctx.db, e.u, e.x))) : [];
    return { G, list: evs.map((e, i) => ({ e, m: snaps[i] && snaps[i].exists ? snaps[i].data() : null })) };
  },
  run(tx, ev, L, ctx) {
    let n = 0;
    for (const { e, m: m0 } of L.list) {
      /* it arrives in this very run, as it was timed */
      if (ctx.run && ctx.run.has(e.id)) continue;
      const k = keyOf(e.u, e.x), m = ctx.state.get(k) || m0;
      if (!m || m.st !== 'go' || m.due !== e.id) continue;
      const R = marchAgain(m, ev.at, L.G, ms => regionMs(ctx.reg, ms));
      if (!R) continue;
      const rt = (Number(m.rt) || 0) + 1;
      tx.update(marchRefOf(ctx.db, e.u, e.x), { g: R.g, at: R.at, end: R.end, rt, t: ctx.now });
      tx.update(ctx.db.doc(DUE + '/' + e.id), { at: Math.max(R.end, ctx.now) });
      ctx.state.set(k, { ...m, g: R.g, at: R.at, end: R.end, rt });
      n++;
    }
    return { n };
  },
});

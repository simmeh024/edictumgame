/* Marches in the resolver (#825, #827; docs/ca-marches.md; ideas 435 and 470 in the private design document): the handlers
   of two kinds of due event (functions/ca-resolver.js RES_KINDS).
     arrive  a march arrives where it was going:
               - a move arrives (st 'in', ar: when);
               - an attack whose target is now the nation's becomes a move: arrived, its place in the conquest cap
                 released and its readiness point back;
               - an attack whose target passed to a nation it is not at war with (the war over, or the hex another's)
                 stops on the last hex it holds (st 'stop', sc), its place released and its point back;
               - any other attack arrives (st 'in'). The battle at arrival comes with #828, in this same handler;
               - a march on its way home is home (st 'home'), and its division with it: the army record's mr cleared.
     ground  the ground changed on some hexes of the region (a post, a crater, a flood, a hex changing hands: their features
             add it, functions/ca-march.js groundAdd). Every march on its way through them has the time left worked out
             again (functions/ca-march-core.js marchAgain), and its arrival moved to the new time. A hex that changed
             hands (d.w) is seen from each march's own side: its own land or another's, and an attack's target's nation
             (fo) follows it.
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
import { forceRef, forcesRef, forcesSet } from './ca-forces.js';
import { GROUND_MAX, groundChange, groundOwners, marchAgain, marchOwned, marchStopAt, MARCH_WHY } from './ca-march-core.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { warOf } from './war-rules.js';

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
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
/* the fields of nations/{uid} read for a nation's saved record: its region, and the record itself */
export const NATION_FIELDS = Object.freeze(['reg', 'j', 'z']);
/* a nation's saved record from its document ({} for none) */
export function savedOf(snap) {
  try { const t = snap && snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; }
}
/* a nation's army record, read once in a run and kept for every event of it (ctx.state) */
const armyKey = u => 'army:' + u;
async function armyLoad(tx, ctx, u) {
  if (!ctx.state.has(armyKey(u))) { const s = await tx.get(forcesRef(ctx.db, u)); ctx.state.set(armyKey(u), s.exists ? s.data() : null); }
}
/* a change to one division of a nation's army record, written whole, its revision one up; nothing when it has no such
   division */
function armyChange(tx, ctx, u, div, f) {
  const A = ctx.state.get(armyKey(u)), D = A && plain(A.div) && plain(A.div[div]) ? A.div[div] : null;
  if (!D) return;
  const { v: _v, t: _t, reg: _r, rv: _rv, ...keep } = A, next = { ...keep, div: { ...A.div, [div]: f(D) }, rv: (Number.isInteger(A.rv) ? A.rv : 0) + 1 };
  forcesSet(tx, ctx.db, u, { reg: ctx.reg, parts: ctx.parts, data: next, now: ctx.now });
  ctx.state.set(armyKey(u), { ...next, reg: ctx.reg });
}
/* readiness points back to a division: kept from the time it counts from, so a full division stays full */
const giveBack = n => D => {
  const r = plain(D.rd) && Number.isInteger(D.rd.gr) ? D.rd : { gr: 1, p: 0, t: Number(D.at) || 0 };
  return { ...D, rd: { gr: r.gr, p: Math.min(40, (Number.isInteger(r.p) ? r.p : 0) + n), t: r.t } };
};
const homeFrom = x => D => { if (D.mr !== x) return D; const { mr: _, ...rest } = D; return rest; };

/* a march arrives (above). The battle at arrival is #828's */
export const MARCH_ARRIVE_DUE = Object.freeze({
  n: 'a march arrives',
  async load(tx, ev, ctx) {
    if (!ev.u || !ev.x) throw refuse('ca_mar_gone');
    const s = await tx.get(marchRefOf(ctx.db, ev.u, ev.x)), m = s.exists ? s.data() : null;
    await armyLoad(tx, ctx, ev.u);
    /* an attack's two nations, for the war between them */
    let war = null;
    if (m && m.st === 'go' && m.k === 'at' && typeof m.fo === 'string' && m.fo && m.fo !== ev.u) {
      const [a, b] = await tx.getAll(ctx.db.doc('nations/' + ev.u), ctx.db.doc('nations/' + m.fo), { fieldMask: NATION_FIELDS });
      const mine = savedOf(a), them = b.exists && b.get('reg') === ctx.reg ? savedOf(b) : null, w = them ? warOf(mine, ev.u, them, m.fo, ctx.now) : null;
      war = !!w && !w.surr;
    }
    return { m, war };
  },
  run(tx, ev, L, ctx) {
    const k = keyOf(ev.u, ev.x), m = ctx.state.get(k) || L.m;
    if (!m || m.due !== ev.id || (m.st !== 'go' && m.st !== 'back')) throw refuse('ca_mar_gone');
    const to = m.h[m.h.length - 1], pt = Number.isInteger(m.pt) && m.pt > 0 ? m.pt : 0;
    let next, out;
    if (m.st === 'back') {
      next = { st: 'home', hm: ev.at };
      armyChange(tx, ctx, ev.u, m.div, homeFrom(ev.x));
      out = { home: m.b };
    } else if (m.k !== 'at') {
      next = { st: 'in', ar: ev.at };
      out = { to, k: 'mv' };
    } else if (m.fo === ev.u) {
      /* its target is the nation's own now: a move */
      next = { st: 'in', ar: ev.at, k: 'mv', cs: false, ...(pt ? { gv: pt } : {}) };
      if (pt) armyChange(tx, ctx, ev.u, m.div, giveBack(pt));
      out = { to, k: 'mv', was: 'at' };
    } else if (L.war !== true) {
      /* its target passed to a nation it is not at war with: it stops on the last hex it holds */
      const sc = marchStopAt(m);
      next = { st: 'stop', ar: ev.at, sc, cs: false, ...(pt ? { gv: pt } : {}) };
      if (pt) armyChange(tx, ctx, ev.u, m.div, giveBack(pt));
      out = { to: m.h[sc], stop: true };
    } else {
      next = { st: 'in', ar: ev.at };
      out = { to, k: 'at' };
    }
    tx.update(marchRefOf(ctx.db, ev.u, ev.x), { ...next, t: ctx.now });
    ctx.state.set(k, { ...m, ...next });
    return out;
  },
});

/* the ground changed: every march on its way through the hexes has the time left worked out again */
export const MARCH_GROUND_DUE = Object.freeze({
  n: 'the ground changes',
  async load(tx, ev, ctx) {
    const d = ev.d || {}, G = d.g === undefined ? {} : groundChange(d.g), W = d.w === undefined ? {} : groundOwners(d.w);
    const hexes = G && W ? [...new Set([...Object.keys(G), ...Object.keys(W)])].map(Number) : [];
    if (!G || !W || !hexes.length || hexes.length > GROUND_MAX) throw refuse('ca_mar_ground');
    const q = await tx.get(ctx.db.collection(DUE).where('reg', '==', ctx.reg).where('d.h', 'array-contains-any', hexes).limit(MARCH_READ_MAX));
    const evs = q.docs.map(s => ({ id: s.id, ...s.data() })).filter(e => e.k === 'arrive' && e.u && e.x);
    const snaps = evs.length ? await tx.getAll(...evs.map(e => marchRefOf(ctx.db, e.u, e.x))) : [];
    return { G, W, list: evs.map((e, i) => ({ e, m: snaps[i] && snaps[i].exists ? snaps[i].data() : null })) };
  },
  run(tx, ev, L, ctx) {
    let n = 0;
    for (const { e, m: m0 } of L.list) {
      /* it arrives in this very run, as it was timed */
      if (ctx.run && ctx.run.has(e.id)) continue;
      const k = keyOf(e.u, e.x), m = ctx.state.get(k) || m0;
      if (!m || m.st !== 'go' || m.due !== e.id) continue;
      /* the hexes that changed hands, seen from this march's side */
      const own = marchOwned(m, e.u, L.W), fo = m.k === 'at' && own.fo !== undefined && own.fo !== m.fo ? own.fo : undefined;
      const R = marchAgain(m, ev.at, { ...L.G, ...own.change }, ms => regionMs(ctx.reg, ms));
      if (!R && fo === undefined) continue;
      const rt = R ? (Number(m.rt) || 0) + 1 : m.rt, up = { ...(R ? { g: R.g, at: R.at, end: R.end, rt } : {}), ...(fo !== undefined ? { fo } : {}) };
      tx.update(marchRefOf(ctx.db, e.u, e.x), { ...up, t: ctx.now });
      if (R) tx.update(ctx.db.doc(DUE + '/' + e.id), { at: Math.max(R.end, ctx.now) });
      ctx.state.set(k, { ...m, ...up });
      n++;
    }
    return { n };
  },
});

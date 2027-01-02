/* A pause in a region's resolver (#846; docs/ca-pause.md). The rules, and what a pause does to each kind of thing, are
   functions/ca-pause-core.js; who asks for one is functions/ca-pause.js.

   The region's latest pause is on its run record (caRes/{reg}.pz), which every run reads: written in one transaction with a due
   event of kind pause, so from that moment on no run misses it. Two things follow (functions/ca-resolver.js resolveRun):

     PAUSE_DUE, the handler of that event (RES_KINDS.pause), {d: {i: the pause's id, c?: how far it came {f, id}}}
       It goes through everything in the region that a pause holds up, a page at a time, and moves it: the marches (with the
       looks at them and the warnings given), the base sieges, the casus belli, the wars and the passages asked for, by their due events; then today's
       sieges of capitals and cities, which have none. A due event moves where it is, so nothing else has to know of it, and it
       says which pause it was moved for (pz, pauseTag). Asked again, for a pause that now ends sooner or later, it moves
       everything by the difference.
     pauseHolds: an event of those kinds that falls due after the pause began and was not moved for it yet
       (added meanwhile, or the page with it is still to come) is never run as it is: it is moved first (pauseLook).

   Either runs alone in its transaction, so it meets no change of another handler's. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldPath } from 'firebase-admin/firestore';
import { forceRef, forcesRef } from './ca-forces.js';
import { holdRef } from './ca-fight.js';
import { marchAt, marchHolds, marchWhen } from './ca-march-core.js';
import { heldAsk, heldCasus, heldMarch, heldOld, heldSiege, heldWar } from './ca-pause-core.js';
import { siegeTag } from './ca-siege-hold.js';
import { casusRef, casusSet } from './ca-casus-due.js';
import { warSet } from './ca-war-due.js';
import { WAR_COL, warSum } from './ca-war-core.js';
import { WARN_KIND, warnSet } from './ca-warnings.js';
import { ASK_KIND } from './ca-ask-core.js';
import { askPut, askRef } from './ca-ask-due.js';

export const PAUSE_KIND = 'pause';
/* the kinds of due event a pause holds up */
export const HELD_KINDS = Object.freeze(['arrive', WARN_KIND, 'siege', 'casus', 'war', ASK_KIND]);
/* what is gone through, in this order: due events by their kind (a march's look goes with its arrival), then the collections of
   today's sieges; and how many documents a run takes */
const DUE = 'caDue', BY_DUE = Object.freeze(['arrive', 'siege', 'casus', 'war', ASK_KIND]), OLD = Object.freeze(['sieges', 'csieges']);
export const PAUSE_PAGE = 40;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(x);
const stale = () => new HttpsError('failed-precondition', 'That pause is not the latest.', { code: 'ca_pz_stale' });
const snapOf = s => (s.exists ? { id: s.id, ref: s.ref, ...s.data() } : null);

/* which pause an event was moved for last, as it is kept on it */
export const pauseTag = p => p.i + '.' + p.x;
/* must event e be looked at for pause p (the region's latest, or null) before it runs */
export const pauseHolds = (e, p) => !!p && HELD_KINDS.includes(e.k) && e.at >= p.a && num(e.t) < p.x && e.pz !== pauseTag(p);

/* a due event moved, where it is */
const moveDue = (tx, ctx, e, p, at, more) => tx.update(ctx.db.doc(DUE + '/' + e.id), { at: Math.max(at, ctx.now), pz: pauseTag(p), ...(more || {}) });

/* each kind: what it reads (null: nothing of it is there any more, which its own handler sees to), and what it writes (false: nothing
   changes) */
const MOVE = {
  arrive: {
    async read(tx, ctx, e) {
      if (!idOk(e.u) || !idOk(e.x)) return null;
      const m = snapOf(await tx.get(forceRef(ctx.db, e.u, 'mar', e.x)));
      if (!m || m.due !== e.id) return null;
      const wn = plain(e.d) && plain(e.d.wn) ? e.d.wn : null, look = wn && idOk(wn.i) ? await tx.get(ctx.db.doc(DUE + '/' + wn.i)) : null;
      return { e, m, wn, look: look && look.exists ? { id: look.id } : null };
    },
    write(tx, ctx, p, { e, m, wn, look }) {
      const n = heldMarch(m, p), { now } = ctx;
      if (!n) return false;
      tx.update(m.ref, { at: n.at, end: n.end, pu: n.pu, ...(n.st === 'back' ? { bk: n.bk, hm: n.hm } : {}), t: now });
      /* on its way it counts as having set out as much later too, and its next look still comes before its arrival (warnPlan) */
      const go = n.st === 'go';
      moveDue(tx, ctx, e, p, go ? n.end : n.hm, go ? { dep: n.at[0] } : {});
      if (!go || !wn) return true;
      if (look && typeof wn.p === 'number') moveDue(tx, ctx, look, p, marchWhen(n, wn.p), { dep: n.at[0] - 1 });
      /* the warning given already says the new time */
      warnSet(tx, ctx.db, { reg: ctx.reg, parts: ctx.parts, W: wn, x: e.x, c: n.h[n.h.length - 1], end: n.end, f: e.u, now });
      return true;
    },
  },
  /* a look at a march: the march it is a look at, by its arrival */
  [WARN_KIND]: {
    async read(tx, ctx, e) {
      if (!idOk(e.u) || !idOk(e.x)) return null;
      const m = snapOf(await tx.get(forceRef(ctx.db, e.u, 'mar', e.x))), a = m && idOk(m.due) ? snapOf(await tx.get(ctx.db.doc(DUE + '/' + m.due))) : null;
      return a && plain(a.d) && plain(a.d.wn) && a.d.wn.i === e.id ? { e: a, m, wn: a.d.wn, look: { id: e.id } } : null;
    },
    write: (tx, ctx, p, L) => MOVE.arrive.write(tx, ctx, p, L),
  },
  siege: {
    async read(tx, ctx, e) {
      const c = plain(e.d) ? e.d.c : null, o = plain(e.d) ? e.d.o : null;
      if (!Number.isInteger(c) || !idOk(o) || !idOk(e.u) || !idOk(e.x)) return null;
      const H = snapOf(await tx.get(holdRef(ctx.db, ctx.reg, c)));
      if (!H || !plain(H.sg) || H.sg.due !== e.id) return null;
      const [b, qs] = await Promise.all([tx.get(forceRef(ctx.db, o, 'bas', e.x)), tx.get(forcesRef(ctx.db, e.u).collection('mar').where('to', '==', c).limit(PAUSE_PAGE))]);
      return { e, H, b: snapOf(b), there: qs.docs.map(snapOf).filter(m => m.reg === ctx.reg && plain(m.sg) && marchHolds(m, c) && marchAt(m) === c) };
    },
    write(tx, ctx, p, { e, H, b, there }) {
      const n = heldSiege(H.sg, p, e.at);
      if (!n) return false;
      tx.update(H.ref, { sg: n.sg });
      if (b && plain(b.sg) && b.sg.due === e.id) tx.update(b.ref, { sg: { ...b.sg, end: n.sg.end, pu: n.sg.pu, ...(n.sg.cp ? { cp: n.sg.cp } : {}) }, t: ctx.now });
      for (const m of there) tx.update(m.ref, { sg: siegeTag(n.sg), t: ctx.now });
      moveDue(tx, ctx, e, p, e.at + n.by);
      return true;
    },
  },
  casus: {
    async read(tx, ctx, e) {
      const c = idOk(e.x) ? snapOf(await tx.get(casusRef(ctx.db, e.x))) : null;
      return c && c.reg === ctx.reg && c.due === e.id ? { e, c } : null;
    },
    write(tx, ctx, p, { e, c: { ref: _r, ...c } }) {
      const n = heldCasus(c, p, e.at);
      if (!n) return false;
      casusSet(tx, ctx.db, c.id, n.c, ctx.now);
      moveDue(tx, ctx, e, p, e.at + n.by);
      return true;
    },
  },
  /* a passage, or a request for one (#927), in the pair's own document and both copies */
  [ASK_KIND]: {
    async read(tx, ctx, e) {
      const k = plain(e.d) && typeof e.d.p === 'string' && /^[A-Za-z0-9_~-]{3,260}$/.test(e.d.p) ? e.d.p : '', s = k ? await tx.get(askRef(ctx.db, k)) : null;
      return s && s.exists && s.get('reg') === ctx.reg && s.get('due') === e.id ? { e, A: s.data() } : null;
    },
    write(tx, ctx, p, { e, A }) {
      const n = heldAsk(A, p, e.at);
      if (!n) return false;
      askPut(tx, ctx.db, n.A, { reg: ctx.reg, parts: ctx.parts, now: ctx.now });
      moveDue(tx, ctx, e, p, e.at + n.by);
      return true;
    },
  },
  war: {
    async read(tx, ctx, e) {
      const k = plain(e.d) && typeof e.d.p === 'string' && /^[A-Za-z0-9_~-]{3,260}$/.test(e.d.p) ? e.d.p : '', W = k ? snapOf(await tx.get(ctx.db.doc(WAR_COL + '/' + k))) : null;
      if (!W || W.reg !== ctx.reg || W.due !== e.id) return null;
      /* a war begun without a casus belli holds its attacker back for some hours (functions/ca-undeclared-hold.js) */
      return { e, W, dec: W.nd === true && W.st === 'war' ? snapOf(await tx.get(forceRef(ctx.db, W.a, 'dec', W.d))) : null };
    },
    write(tx, ctx, p, { e, W: { ref: _r, id: _i, ...W }, dec }) {
      const n = heldWar(W, p, e.at);
      if (!n) return false;
      /* at war: looked at when it is over as things stand now, or sooner as it was to be for an offer of peace. At peace: when its truce
         is over, where that was what it waited for */
      const X = W.st === 'war' ? warSum(n.W) : n.W, at = W.st === 'war' ? Math.min(X.x, W.dt < W.x ? W.dt : X.x) : W.dt === W.tu ? X.tu : W.dt;
      warSet(tx, ctx.db, { ...X, dt: Math.max(at, ctx.now) }, ctx.now);
      moveDue(tx, ctx, e, p, at);
      if (dec && num(dec.ho) > n.W.pu.f) tx.update(dec.ref, { ho: dec.ho + n.by });
      return true;
    },
  },
};

/* event e, which pauseHolds says must be looked at first: read, before the run's writes → () => was it moved: false when its time is
   right as it is, and its own handler may run */
export async function pauseLook(tx, e, ctx) {
  const L = await MOVE[e.k].read(tx, ctx, e);
  return () => (L ? MOVE[e.k].write(tx, ctx, ctx.pz, L) : false);
}

export const PAUSE_DUE = Object.freeze({
  n: 'the wars are paused',
  async load(tx, ev, ctx) {
    const { db, reg, pz: p } = ctx, c = plain(ev.d) && plain(ev.d.c) ? ev.d.c : {};
    if (!p || !plain(ev.d) || ev.d.i !== p.i) throw stale();
    const list = [], all = [...BY_DUE, ...OLD];
    let f = Number.isInteger(c.f) && c.f >= 0 ? c.f : 0, id = idOk(c.id) ? c.id : '', next = null;
    for (; f < all.length && !next; f++, id = '') {
      const k = all[f], left = PAUSE_PAGE - list.length, old = f >= BY_DUE.length;
      if (left < 1) { next = { f }; break; }
      let q = old ? db.collection(k).where('reg', '==', reg).where('st', '==', 'on') : db.collection(DUE).where('reg', '==', reg).where('k', '==', k);
      q = q.orderBy(FieldPath.documentId());
      const s = await tx.get((id ? q.startAfter(id) : q).limit(left));
      list.push(...s.docs.map(x => ({ k, old, e: snapOf(x) })));
      if (s.docs.length === left) next = { f, id: s.docs[left - 1].id };
    }
    return { p, next, list: await Promise.all(list.map(async x => (x.old ? x : { ...x, L: await MOVE[x.k].read(tx, ctx, x.e) }))) };
  },
  run(tx, ev, { p, next, list }, ctx) {
    let n = 0;
    for (const { k, old, e, L } of list) {
      if (!old) { if (L && MOVE[k].write(tx, ctx, p, L)) n++; continue; }
      const up = heldOld(e, p);
      if (up) { tx.update(e.ref, up); n++; }
    }
    if (next) ctx.add(tx, { k: PAUSE_KIND, at: ctx.now, dep: ctx.now, d: { i: p.i, c: next } });
    return { n, ...(next ? { more: true } : {}) };
  },
});

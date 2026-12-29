/* A base siege as it is kept (#832; docs/ca-sieges.md; the rules and the three places: functions/ca-siege-core.js): begun when
   an attack wins the hex a base stands on (functions/ca-march-due.js), lifted when the besieger is driven off, leaves, or the
   war is over. The final storm and the base's fall are functions/ca-siege-due.js's, which imports this and the marches'
   handlers; the marches import this alone. */
import { BASE_UP_DUE } from './ca-base-levels.js';
import { DUG_READ_MAX, holdRef } from './ca-fight.js';
import { forceRef, forcesRef } from './ca-forces.js';
import { marchAt, marchHolds } from './ca-march-core.js';
import { siegeHours } from './ca-siege-core.js';
import { ceaseStill } from './ca-cease-core.js';
import { regionMs } from './forbidden.js';
import { warNow, warRead } from './ca-war-due.js';
import { chanRun, chanSay } from './ca-chan.js';

/* the due event's kind (functions/ca-resolver.js RES_KINDS): u the besieger, x the base, d {c: its hex, o: its nation} */
export const SIEGE_KIND = 'siege';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const baseRefOf = (db, o, b) => forceRef(db, o, 'bas', b);

/* a nation's bases in a run of the resolver, with its ledger head and its summary: the run's own (functions/ca-base-levels.js),
   so a base raised, besieged and lost in one run follow each other. → {L, bases: Map, kept} */
export const siegeBases = (tx, ctx, o, b) => BASE_UP_DUE.load(tx, { u: o, x: b }, ctx);
export const basesNow = (ctx, o) => ctx.state.get('bases:' + o) || null;
/* a change to a base's document alone, in the store and for the rest of the run */
function baseMark(tx, ctx, o, b, up) {
  const S = basesNow(ctx, o), x = S && S.bases.get(b);
  if (!x) return;
  tx.update(baseRefOf(ctx.db, o, b), { ...up, t: ctx.now });
  S.bases.set(b, { ...x, ...up });
}

/* what a march of the besieger says of the siege; cp: its latest pause (siegeStill) */
export const siegeTag = g => ({ nm: g.nm, lv: g.lv, t: g.t, end: g.end, ...(g.cp ? { cp: g.cp } : {}) });
/* a siege begins at `at`: march m of nation u has won the hex c of base b of nation o. mult: what shortens it (heavy artillery on
   the hex, #874: the caller works it out; nothing does yet); ms: how long it is when that is given (a scenario of the Forbidden
   Reach). → the hold's sg */
export function siegeBegin(tx, ctx, { u, o, b, c, m, at, vals, mult = 1, ms = 0 }) {
  const x = basesNow(ctx, o).bases.get(b), end = at + (ms > 0 ? ms : regionMs(ctx.reg, Math.round(siegeHours(vals, x.lv, mult) * 3600000)));
  const due = ctx.add(tx, { k: SIEGE_KIND, at: end, dep: at, u, x: b, d: { c, o } });
  baseMark(tx, ctx, o, b, { sg: { by: u, m, t: at, end, due }, sl: null });
  chanRun(tx, ctx, warNow(ctx, u, o), 'siege', { h: c, by: u, nm: x.nm }, at);
  return { o, b, nm: x.nm, lv: x.lv, t: at, end, due };
}
/* the storm waits: the siege's due event is another one now. → the hold's sg */
export function siegeWait(tx, ctx, H, at) {
  const g = H.sg, due = ctx.add(tx, { k: SIEGE_KIND, at, dep: g.t, u: H.u, x: g.b, d: { c: H.c, o: g.o } }), x = basesNow(ctx, g.o).bases.get(g.b);
  if (x && plain(x.sg)) baseMark(tx, ctx, g.o, g.b, { sg: { ...x.sg, due } });
  return { ...g, due };
}
/* a ceasefire of the two nations (#845): the siege stands still while it holds, and ends as much later (sg.end; pz: how long all its
   pauses are together, cp {a, x}: the latest). The storm never comes before the ceasefire is over, and seen again with an
   earlier end the siege moves back with it. → the hold's sg, or null when nothing changes */
export function siegeStill(tx, ctx, H, cf) {
  const { by, pz, cp } = ceaseStill(H.sg, cf);
  if (!by) return null;
  const g = { ...H.sg, end: H.sg.end + by, pz, cp }, x = basesNow(ctx, g.o).bases.get(g.b);
  if (g.due) ctx.drop(tx, ctx.db, g.due);
  g.due = ctx.add(tx, { k: SIEGE_KIND, at: Math.max(g.end, cf.x), dep: g.t, u: H.u, x: g.b, d: { c: H.c, o: g.o } });
  if (x && plain(x.sg)) baseMark(tx, ctx, g.o, g.b, { sg: { ...x.sg, end: g.end, due: g.due, cp } });
  return g;
}
/* how a siege ended, for the war channel of its two nations (#847), whose war the run has read (functions/ca-war-due.js warLoad) */
export const siegeSay = (tx, ctx, H, how, at) => chanRun(tx, ctx, warNow(ctx, H.u, H.sg.o), 'lift', { h: H.c, by: H.u, nm: H.sg.nm, how }, at);
/* a siege is over and the base stands. H: the hex's hold, with its sg; how: SIEGE_ENDS. The caller writes the hold, and the
   marches of the besieger (turnHome). → what those marches say of it */
export function siegeLift(tx, ctx, H, { how, at }) {
  const g = H.sg;
  if (g.due) ctx.drop(tx, ctx.db, g.due);
  baseMark(tx, ctx, g.o, g.b, { sg: null, sl: { by: H.u, t: at, how } });
  siegeSay(tx, ctx, H, how, at);
  return { sg: null, se: { nm: g.nm, t: at, how }, cs: false };
}
/* the base alone, when the hold is gone with the besieger's nation */
export const siegeClear = (tx, ctx, o, b, at) => { const S = basesNow(ctx, o), x = S && S.bases.get(b); if (x && plain(x.sg)) baseMark(tx, ctx, o, b, { sg: null, sl: { by: x.sg.by, t: at, how: 'left' } }); };

/* ── a division leaves the siege by order (functions/ca-march.js): called home, or marched on ── */
/* before the op's writes: the siege its march m stands in, and who else of its nation does; null when it is in none */
export async function siegeOf(tx, db, { uid, reg, parts, id, m }) {
  if (!m || !plain(m.sg) || m.hd !== true) return null;
  const c = marchAt(m), hs = await tx.get(holdRef(db, reg, c)), H = hs.exists ? hs.data() : null;
  if (!H || H.u !== uid || !plain(H.sg)) return null;
  const [qs, bs, W] = await Promise.all([tx.get(forcesRef(db, uid).collection('mar').where('to', '==', c).limit(DUG_READ_MAX)), tx.get(baseRefOf(db, H.sg.o, H.sg.b)), warRead(tx, db, reg, uid, H.sg.o, parts)]);
  return { H, c, W, slot: m.cs === true, base: bs.exists && plain(bs.get('sg')), rest: qs.docs.filter(s => s.id !== id && s.get('reg') === reg && marchHolds(s.data(), c)).map(s => ({ id: s.id, cs: s.get('cs') === true })) };
}
/* with its writes: another division there keeps the siege, and its place in the conquest cap; with none the siege is over. X:
   siegeOf's; m: the march; drop: the resolver's dueDrop. → what the leaving march says of it ({} when it was in none) */
export function siegeLeave(tx, db, X, { uid, reg, parts, m, now, drop }) {
  if (!X) return m && plain(m.sg) ? { sg: null, cs: false } : {};
  const { H, c, rest } = X, g = H.sg;
  if (rest.length) {
    if (X.slot && !rest.some(x => x.cs)) tx.update(forceRef(db, uid, 'mar', rest[0].id), { cs: true, t: now });
    return { sg: null, cs: false };
  }
  if (g.due) drop(tx, db, g.due);
  if (X.base) tx.update(baseRefOf(db, g.o, g.b), { sg: null, sl: { by: uid, t: now, how: 'left' }, t: now });
  tx.set(holdRef(db, reg, c), { ...H, sg: null });
  if (X.W && X.W.st === 'war') chanSay(tx, db, X.W, 'lift', { h: c, by: uid, nm: g.nm, how: 'left' }, { reg, parts, now });
  return { sg: null, se: { nm: g.nm, t: now, how: 'left' }, cs: false };
}

/* The divisions of a base on Fall back leave (#860; docs/ca-plan.md; the rules: functions/ca-plan-core.js). In a run of the
   resolver, when an attack on the nation is first seen (functions/ca-warn-due.js), and when its player gives a base that order
   while a warning stands (functions/ca-plan.js).

   Each division of the base that would defend the hex the troops are coming to marches to the nearest other base: a move like any
   other, a document caForces/{uid}/mar/{id} (functions/ca-march.js) with its due event, so the map, the division's card and Order
   home work on it as they are. It spends no readiness, and its base stays its base: at the other one it stands in the field,
   where it defends that base's own hex, until its player orders it home. fl {nm, to, f, c} says why it left: the base, the one
   it went to, whose troops were coming and to which hex.

   This module is imported by the resolver's handlers, so it imports neither the marches' ops nor the bases' (which import the
   resolver): what it needs of them is fetched when first needed. */
import { forceRef, forcesRef, forcesSet } from './ca-forces.js';
import { BASE_COL } from './ca-fight.js';
import { MARCH_COL, NATION_FIELDS, armyKey, armyLoad, keyOf, savedOf } from './ca-march-due.js';
import { basesNow } from './ca-siege-hold.js';
import { rfKept } from './ca-div-core.js';
import { drOn } from './ca-drill-core.js';
import { regionMs } from './forbidden.js';
import * as K from './ca-march-core.js';
import { planGround, planLeave, planOf, planWay } from './ca-plan-core.js';

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* what falling back needs, read before a run's writes: null for a nation with no base on Fall back, or with no second base. conf:
   the config; bases: the nation's own, when the caller has read them ([{id, …}]) */
export async function fallLoad(tx, ctx, u, { conf, bases } = {}) {
  const { db, reg } = ctx, key = 'fall:' + u;
  if (ctx.state.has(key)) return ctx.state.get(key);
  const list = bases || (await tx.get(forcesRef(db, u).collection(BASE_COL))).docs.map(s => ({ ...s.data(), id: s.id })).filter(b => b.reg === reg);
  let F = null;
  if (list.length > 1 && list.some(b => planOf(b) === 'f')) {
    const [{ MARCH_CAT, marchTunnels, regionMap }, { madeLand }] = await Promise.all([import('./ca-march.js'), import('./ca-bases.js')]);
    await armyLoad(tx, ctx, u);
    const [[nat], tunnels] = await Promise.all([tx.getAll(db.doc('nations/' + u), { fieldMask: [...NATION_FIELDS] }), marchTunnels(tx, db, u, ctx.now)]), rec = savedOf(nat);
    F = { bases: list, conf, cat: MARCH_CAT, map: regionMap(reg), tunnels, made: madeLand(rec), rapid: !!(plain(rec.policies) && rec.policies.rapidMobilisation) };
  }
  ctx.state.set(key, F);
  return F;
}

/* the divisions leave at `at`, in the run's writes. F: fallLoad's; c, f: the hex the troops are coming to, and whose they are;
   only: the bases asked about (a Set of ids), or every one. A base that is besieged keeps its divisions: they are its last stand.
   With no other base a march can reach, they hold. → [{b: the base, to: the one they go to, d: the divisions}] */
export function fallRun(tx, ctx, u, F, { c, f, at, only = null }) {
  if (!F || !F.map) return [];
  const { db, reg, parts, now } = ctx, { cols, rows, land, shallow } = F.map, scale = ms => regionMs(reg, ms);
  /* its bases as this run left them */
  const BS = basesNow(ctx, u), bases = F.bases.filter(b => !BS || BS.bases.has(b.id)).map(b => (BS ? { ...BS.bases.get(b.id), id: b.id } : b));
  const cfg = K.marchCfg(k => F.conf.vals[k]), army = ctx.state.get(armyKey(u)), divs = army && plain(army.div) ? army.div : {}, gone = {}, out = [];
  const kept = d => !!drOn(d) || (Array.isArray(d.s) ? d.s : []).some(sl => sl && rfKept(sl.rf)), ground = planGround({ land, shallow, made: F.made, tunnels: F.tunnels, not: c });
  for (const b of bases) {
    if (planOf(b) !== 'f' || plain(b.sg) || !Number.isInteger(b.c) || (only && !only.has(b.id))) continue;
    const ids = planLeave({ b, divs, to: c, cols, cfg, cat: F.cat, kept, K }), pace = id => K.marchPace(divs[id].s, F.cat, cfg, F.rapid);
    if (!ids.length) continue;
    /* every division takes the same way, each at its own pace. The base's own hex is where it starts, also when that is the
       hex the troops are coming to */
    const W = planWay({ b, bases, to: c, cols, rows, ground, p: pace(ids[0]), cfg, scale, K });
    if (!W) continue;
    for (const id of ids) {
      const p = pace(id), t = K.marchTimes(W.g, p, at, scale), end = t[t.length - 1], ref = forcesRef(db, u).collection(MARCH_COL).doc();
      const due = ctx.add(tx, { k: 'arrive', at: end, dep: at, u, x: ref.id, d: { h: W.h.slice() } });
      const m = { div: id, b: b.id, h: W.h.slice(), g: W.g, at: t, dep: at, end, sp: p.sp, m: p.m, rp: F.rapid, rd: p.road, rl: p.rail, sea: K.marchSea(W.g), due, st: 'go', cv: Number.isInteger(F.conf.v) ? F.conf.v : 0,
        k: 'mv', to: W.b.c, fo: '', pt: 0, cs: false, fl: { nm: String(b.nm || ''), to: String(W.b.nm || ''), f, c } };
      forcesSet(tx, db, u, { reg, parts, kind: MARCH_COL, id: ref.id, data: m, now });
      ctx.state.set(keyOf(u, ref.id), { ...m, v: 1, t: now, reg });
      gone[id] = { ...divs[id], mr: ref.id };
    }
    out.push({ b: b.id, to: W.b.id, d: ids });
  }
  if (!out.length) return out;
  /* the army record once, a revision up: those divisions are away */
  const { v: _v, t: _t, reg: _r, rv, ...keep } = army, data = { ...keep, div: { ...divs, ...gone }, rv: (Number.isInteger(rv) ? rv : 0) + 1 };
  forcesSet(tx, db, u, { reg, parts, data, now });
  ctx.state.set(armyKey(u), { ...data, v: 1, t: now, reg });
  return out;
}
/* a document of the nation the callers write beside it */
export const baseDoc = (db, u, id) => forceRef(db, u, BASE_COL, id);

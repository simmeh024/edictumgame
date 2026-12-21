/* Marches on the server (#825; docs/ca-marches.md; ideas 139, 140, 141, 435, 470 and 493 in the private design document).
   The rules are functions/ca-march-core.js, which the game runs too; the resolver's handlers are functions/ca-march-due.js.

   A march is one of a nation's private forces documents, caForces/{uid}/mar/{id} (functions/ca-forces.js, kind mar), read
   by that nation alone and written by the server alone:
     {div, b, h, g, at, dep, end, sp, m, rp, rd, rl, sea, due, st, cv, rt?, ar?} and the forces' {v, t, reg}
       div   the division marching, b its base
       h, g  the route, from the base's hex to the target, and the ground of each hex (MARCH_GROUND)
       at    when it reaches each hex, on the region's clock; dep when it set out (at[0]), end when it arrives
       sp    its pace in hexes an hour, m the model of its slowest unit; rp: it had Rapid Mobilisation; rd, rl: the road and
             rail values it set out with, so a change of the config never retimes a march on its way
       sea   it crosses water: today's sea-crossing penalty in battle (#828)
       due   its arrival's due event (caDue/{due}, kind arrive, d.h its route)
       st    'go' on its way, 'in' arrived (ar: when)
       cv    the config's version it set out with; rt how many times the ground has retimed it

   Nothing on a page sets a march out yet: departure, with its readiness point and its place in the conquest cap, is #827's
   op, which calls marchStart in its transaction after its reads. Picking a division for a hex is #826, and the march on the
   map #836.

   Everything is refused (ca_off) outside the Forbidden Reach while Citadel Ares 1 is off: marchStart writes through the
   forces (forcesSet) and the resolver (dueAdd), and groundAdd through the resolver, which both refuse it. */
import { readFileSync } from 'node:fs';
import { HttpsError } from 'firebase-functions/v2/https';
import { forcesGate, forcesSet, forceRef, CA_FORCES } from './ca-forces.js';
import { dueAdd } from './ca-resolver.js';
import { regionGrid, regionLand, landRuns } from './ca-bases.js';
import { regionMs } from './forbidden.js';
import { MODELS } from './ca-models.js';
import { jvLive } from './venture-rules.js';
import { MARCH_WHY, groundChange, marchCheck, marchPace, marchTimes, marchSea } from './ca-march-core.js';
import { MARCH_COL, MARCH_DUE_WHY } from './ca-march-due.js';

export const MARCH_PART = 'ca1';
/* the models as the march rules read them: {id: {branch, tier}} */
export const MARCH_CAT = Object.freeze(Object.fromEntries(Object.entries(MODELS).map(([id, m]) => [id, Object.freeze({ branch: m.branch, tier: m.tier })])));
export const MARCH_START_WHY = Object.freeze({ ...MARCH_DUE_WHY, ca_mar_div: 'No such division of yours.' });

const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const refuse = code => new HttpsError('failed-precondition', MARCH_START_WHY[code] || MARCH_WHY.ca_mar_route, { code });

/* a region's shallow sea, hex by hex (1 shallow, 0 not), from ca-march-sea.json: the runs along the grid as for the land
   (tools/build-civic.mjs). Read on the first march only, and each region's once; null for a region it does not hold */
let seaFile = null;
const seaOf = new Map();
export function regionShallow(reg) {
  if (seaOf.has(reg)) return seaOf.get(reg);
  if (!seaFile) seaFile = JSON.parse(readFileSync(new URL('./ca-march-sea.json', import.meta.url), 'utf8'));
  const g = regionGrid(reg), runs = seaFile.regions && seaFile.regions[reg];
  const S = g && typeof runs === 'string' ? landRuns(runs, g.cols * g.rows) : null;
  seaOf.set(reg, S);
  return S;
}
/* the map a march is checked on: {cols, rows, land, shallow}, or null for a region the build does not know */
export function regionMap(reg) {
  const g = regionGrid(reg), land = g ? regionLand(reg) : null, shallow = g ? regionShallow(reg) : null;
  return g && land && shallow ? { cols: g.cols, rows: g.rows, land, shallow } : null;
}

/* the water hexes under the sea tunnels a nation takes part in while they stand (functions/venture-rules.js: ventures, kind
   tunnel, path), read in the caller's transaction. A tunnel is shared, and closes only to enemies (idea 459): a nation
   always uses its own */
export async function marchTunnels(tx, db, uid, now = Date.now()) {
  const qs = await tx.get(db.collection('ventures').where('p', 'array-contains', uid));
  const out = new Set();
  for (const s of qs.docs) {
    const V = s.data();
    if (!V || V.k !== 'tunnel' || !jvLive(V, now) || !Array.isArray(V.path)) continue;
    for (const c of V.path) if (Number.isInteger(c) && c >= 0) out.add(c);
  }
  return out;
}

/* a march sets out, in the caller's transaction or batch (w), after its reads. #827's op calls it.
     uid, reg, parts   the nation, its region and the switches
     div               the division's id; army: the army record (caForces/{uid}); base: the division's base ({id, c})
     h, g              the route and its ground, as the page worked them out (functions/ca-march-core.js marchRoute)
     rapid             the nation has Rapid Mobilisation (its saved record's policies)
     cfg               marchCfg's values; map: regionMap's; made: the nation's made land (madeLand); tunnels: marchTunnels's
     now, cv, id       the server's time, the config's version, and the march's id if the caller chose one
   → {id, due, at, end, sp, m, sea}, or refused with a code (MARCH_START_WHY) */
export function marchStart(w, db, { uid, reg, parts, div, army, base, h, g, rapid = false, cfg, map, made, tunnels, now = Date.now(), cv = 0, id }) {
  forcesGate(reg, parts);
  const D = army && army.div && typeof div === 'string' && has(army.div, div) ? army.div[div] : null;
  if (!D) throw refuse('ca_mar_div');
  if (!base || base.id !== D.b || !Number.isInteger(base.c)) throw refuse('ca_mar_from');
  if (!map) throw refuse('ca_mar_map');
  const why = marchCheck({ h, g, from: base.c, cols: map.cols, rows: map.rows, land: map.land, shallow: map.shallow, made, tunnels, cfg });
  if (why) throw refuse(why);
  const p = marchPace(D.s, MARCH_CAT, cfg, rapid);
  if (!(p.sp > 0)) throw refuse('ca_mar_slow');
  const at = marchTimes(g, p, now, ms => regionMs(reg, ms)), end = at[at.length - 1];
  const ref = id ? forceRef(db, uid, MARCH_COL, id) : db.collection(`${CA_FORCES}/${uid}/${MARCH_COL}`).doc();
  const due = dueAdd(w, db, { reg, parts, k: 'arrive', at: end, dep: now, u: uid, x: ref.id, d: { h: h.slice() }, now });
  const data = { div, b: D.b, h: h.slice(), g, at, dep: now, end, sp: p.sp, m: p.m, rp: !!rapid, rd: p.road, rl: p.rail, sea: marchSea(g), due, st: 'go', cv: Number.isInteger(cv) ? cv : 0 };
  forcesSet(w, db, uid, { reg, parts, kind: MARCH_COL, id: ref.id, data, now });
  return { id: ref.id, due, at, end, sp: p.sp, m: p.m, sea: data.sea };
}

/* the ground changed on some hexes of a region (a post, a crater, a flood, a hex changing hands: their features call it),
   in the caller's transaction or batch: a due event now, which the resolver handles in its turn, working out again the
   time left of every march on its way through them. g: {[hex]: ground letter}, 1 to GROUND_MAX hexes. → the event's id */
export function groundAdd(w, db, { reg, parts, g, now = Date.now() }) {
  const G = groundChange(g);
  if (!G) throw new HttpsError('invalid-argument', MARCH_WHY.ca_mar_ground, { code: 'ca_mar_ground' });
  return dueAdd(w, db, { reg, parts, k: 'ground', at: now, dep: now, d: { g: G }, now });
}

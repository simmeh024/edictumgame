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
       st    'go' on its way, 'in' arrived (ar: when), 'stop' stopped on hex h[sc] (its target passed to a nation it is not at
             war with), 'back' on its way home (bk: when it turned, hm: when it is home), 'home' home again
       cv    the config's version it set out with; rt how many times the ground has retimed it
       k     'at' an attack, 'mv' a move (MARCH_KIND); to its target, fo the target's nation (an attack's)
       pt    the readiness points it spent; cs: it holds a place in the conquest cap; gv: the points a recall gave back
       bt    its battle at arrival (#828, caBattles/{bt}); w: it won; p: its chance; cw: when its land passed (a conquest in
             the cap for 21 hours); lu, lk, lw, xg: the units it lost, the soldiers killed and wounded with them, and the
             bands of experience its battalions gained (#830)
     and of a division in the field (#831):
       hd    it holds the hex it stands on (marchHolds): it won it there, or joined a division of its nation that holds it
       cq    the conquest, sealed by the referee's key ({c, t, d, s, s2}, functions/referee-key.js): the nation's game puts
             it in its record (n.conq), and every map counts it as one of today's; ls: why the land stays its owner's
             instead (functions/ca-fight.js landStays)
       fr    the friendly land it passes through (#925), stretch by stretch: [{u: the host, i, j: its first and last hex in h}]
       hb    it set out from a hex in the field: the way from there home to its base, in ms, before its own way back
       ow    an attack on its own land, on which an enemy division stands
       sg    it besieges the base on the hex it holds (#832, functions/ca-siege-core.js): {nm, lv, t, end}; ls is 'base' until the
             siege ends, and cs stays true. se: how it ended, {nm, t, how}
     st also 'on': its division marched on from the hex it stood on (another march of it is the one that counts now)

   The march rules (#827; docs/ca-marches.md › The march rules; ideas 144, 145, 458, 466, 467 and 470), two ops:

     civic({op: 'caMarch', rv, d, h, g, e, f}) → {ok, rv, id, k, at, end, rd?, sea}
       Division d sets out along route h, over ground g; e names the nation of each enemy hex, f of each friendly one (#925:
       its land is open to this nation's armies, or ca_mar_friend: functions/ca-pass.js). In one transaction the
       server reads the nation's saved record (its region, its wars, its policies, its made land, its conquests), the
       army record, its bases, its marches holding a place in the conquest cap, its sea tunnels and the records of every
       nation whose land the route crosses. It refuses a request drawn from an older revision of the army (ca_mar_stale),
       a division on its way already (ca_mar_away), a route the rules refuse (marchRules: where it may pass, an attack's last
       step from a hex it holds), one the map refuses (marchCheck), a nation it is not at war with (ca_mar_war), and a
       target still in its days of grace (ca_mar_grace). An attack also spends a readiness point (ca_mar_ready without
       one) and reserves a place in the conquest cap (ca_mar_cap when it is full: the hexes taken in the last 21 hours, the
       battles won in them and the attacks on their way together). Then it writes the march and its arrival (marchStart), and the division,
       away (mr) and with its point spent, in the army record, its revision one up.
       A division that stands on a hex in the field (#831: arrived, or stopped) marches on from there: its route starts at
       that hex, its old march ends (st 'on'), and its way home stays the whole way back to its base (hb). Every hex the
       route calls held (h) must be held by a division of the nation (ca_mar_hold). A march onto its own land where an
       enemy division stands is an attack on that division (ow): a point is spent, and no place in the cap taken.

     civic({op: 'caMarchBack', m}) → {ok, id, hm, gv, rv?}
       A march on its way turns back; one arrived or stopped comes home. It goes back the way it came, in the time it
       took (marchHome). Before half the way, half the readiness spent comes back, rounded up (marchRefund); the place
       in the conquest cap is released. Its arrival is called off, and its coming home is due instead. A nation warned of it
       (#856, functions/ca-warnings.js) is not warned of it any more.
       When the last division of a siege leaves the hex, by either op, the siege is over (#832).

   The resolver handles the rest (functions/ca-march-due.js): at arrival, an attack whose target is now the nation's
   becomes a move, one whose target passed to a nation it is not at war with stops, any other fights its battle
   (functions/ca-fight.js, #828); a march home frees its division.

   Both ops are ca1's (functions/ca-gate.js CA_OPS): the callable refuses them (ca_off) outside the Forbidden Reach while
   Citadel Ares 1 is off, and every write is gated again (forcesSet, dueAdd). Picking a division for a hex, with its odds, is
   functions/ca-odds.js (#826), and the march on the map #836. */
import { readFileSync } from 'node:fs';
import { HttpsError } from 'firebase-functions/v2/https';
import { forcesGate, forcesSet, forceRef, forcesRef, CA_FORCES } from './ca-forces.js';
import { dueAdd, dueDrop, dueRef } from './ca-resolver.js';
import { regionGrid, regionLand, landRuns, madeLand } from './ca-bases.js';
import { regionMs } from './forbidden.js';
import { MODELS } from './ca-models.js';
import { rfKept } from './ca-div-core.js';
import { drOn } from './ca-drill-core.js';
import { jvLive } from './venture-rules.js';
import { caParts, caPause, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { num, warOf, shielded, conqCapOf, CONQ_WIN } from './war-rules.js';
import { bldHQ } from './ca-bld-core.js';
import { rdModsOf } from './ca-ready-mods.js';
import { RD_KEYS, rdFast, rdMax, rdNow, rdOf, rdStep } from './ca-ready-core.js';
import { GROUND_MAX, MARCH_WHY, groundChange, groundOwners, MARCH_HOLD, marchAt, marchCfg, marchCheck, marchHolds, marchHome, marchPace, marchRefund, marchRules, marchShare, marchTimes, marchSea, passRuns } from './ca-march-core.js';
import { MARCH_COL, MARCH_DUE_WHY, NATION_FIELDS, foeSaved, savedOf } from './ca-march-due.js';
import { isNpc, npcOf } from './ca-npc-core.js';
import { BASE_COL, DUG_READ_MAX, gridOf, holdRef, landStays } from './ca-fight.js';
import { landFull, landOf } from './ca-cap-core.js';
import { capRead } from './ca-cap.js';
import { warRead } from './ca-war-due.js';
import { peaceLay } from './ca-war-core.js';
import { ceaseOn } from './ca-cease-core.js';
import { marchBarred } from './ca-power.js';
import { heldMarch, pauseAt, pauseClock } from './ca-pause-core.js';
import { undeclHold } from './ca-undeclared-hold.js';
import { lvOf, lvOn } from './ca-leave-core.js';
import { siegeLeave, siegeOf } from './ca-siege-hold.js';
import { warnLeft } from './ca-warn-core.js';
import { warnOver, warnPlan } from './ca-warnings.js';
import { passNext, passOpen } from './ca-pass.js';

export const MARCH_PART = 'ca1';
/* the models as the march rules read them: {id: {branch, tier}} */
export const MARCH_CAT = Object.freeze(Object.fromEntries(Object.entries(MODELS).map(([id, m]) => [id, Object.freeze({ branch: m.branch, tier: m.tier })])));
export const MARCH_START_WHY = Object.freeze({
  ...MARCH_DUE_WHY,
  ca_mar_div: 'No such division of yours.',
  ca_mar_bad: 'That is not a march.',
  ca_mar_nation: 'Found your nation first.',
  ca_mar_stale: 'Your divisions changed meanwhile: look again.',
  ca_mar_away: 'That division is on its way already.',
  ca_mar_refit: 'That division has a battalion in refit: call the refit off, or wait until it is done.',
  ca_mar_drill: 'That division is in a drill: it can set out once that is over.',
  ca_mar_leave: 'Your nation is on leave: its divisions stay home until it is over, or until you end it.',
  ca_mar_ready: 'That division has no readiness point to spend: the next one comes soon.',
  ca_mar_cap: 'Your army has as many hexes taken and attacks on their way as the conquest cap allows in 21 hours.',
  ca_mar_full: 'That nation has lost as much land as it can lose in 21 hours, to all its enemies together. No attack for its land sets out until some of that time is over.',
  ca_mar_war: 'You are not at war with the nation that land belongs to.',
  ca_mar_friend: 'That land is closed to your army: its nation shares no alliance with you, or the two of you are at war.',
  ca_mar_over: 'That nation let you over its land for a time, and it is up before the division would be off it again.',
  ca_mar_grace: 'That nation cannot be attacked yet: it is in its days of grace.',
  ca_mar_bare: 'You declared this war without a casus belli, so your first attack cannot set out yet.',
  ca_mar_cease: 'There is a ceasefire between the two of you: no march sets out against it.',
  ca_mar_pause: 'The wars of your region are paused: no march sets out until that is over.',
  ca_mar_small: 'That nation is too small to attack.',
  ca_mar_new: 'New nations stay out of wars with players: that war cannot be fought yet.',
  ca_mar_npc: 'That computer nation keeps no army, so no march sets out against it.',
  ca_mar_none: 'No such march of yours.',
  ca_mar_home: 'That march is on its way home already.',
  ca_mar_late: 'That march has arrived: it can be called home once its battle is over.',
});
/* the ops (functions/ca-gate.js CA_OPS ca1, and the page's list in game/parts/js/0190-regions-after-load.js) */
export const MARCH_OP = 'caMarch', MARCH_BACK_OP = 'caMarchBack';
export const MARCH_OPS = Object.freeze([MARCH_OP, MARCH_BACK_OP]);
export const isMarchOp = op => MARCH_OPS.includes(op);

const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_mar_bad' ? 'invalid-argument' : 'failed-precondition', MARCH_START_WHY[code] || MARCH_WHY.ca_mar_route, { code, ...extra });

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
     field             it stands on a hex in the field (#831): {c, hb}, where it sets out from and its way home from there
     cfg               marchCfg's values; map: regionMap's; made: the nation's made land (madeLand); tunnels: marchTunnels's
     left              an attack: the shares of its way at which the warning levels see it (functions/ca-warn-core.js warnLeft,
                       #856). The first look at it is due then, and its arrival's due event knows of it
     fr                the friendly land on its way (passRuns, #925), whose hosts hear of it once it is there; gr: the passage a
                       stretch rests on (#927)
     by                the hosts that let it over their land for a time (functions/ca-pass.js passOpen): it has to be off it by then
     now, cv, id       the server's time, the config's version, and the march's id if the caller chose one
   → {id, due, at, end, sp, m, sea}, or refused with a code (MARCH_START_WHY) */
export function marchStart(w, db, { uid, reg, parts, div, army, base, h, g, rapid = false, cfg, map, made, tunnels, now = Date.now(), cv = 0, id, extra, field = null, left = null, fr = [], by = {} }) {
  forcesGate(reg, parts);
  const D = army && army.div && typeof div === 'string' && has(army.div, div) ? army.div[div] : null;
  if (!D) throw refuse('ca_mar_div');
  if (!base || base.id !== D.b || !Number.isInteger(base.c)) throw refuse('ca_mar_from');
  if (!map) throw refuse('ca_mar_map');
  const why = marchCheck({ h, g, from: field ? field.c : base.c, field: !!field, cols: map.cols, rows: map.rows, land: map.land, shallow: map.shallow, made, tunnels, cfg });
  if (why) throw refuse(why);
  const p = marchPace(D.s, MARCH_CAT, cfg, rapid);
  if (!(p.sp > 0)) throw refuse('ca_mar_slow');
  const at = marchTimes(g, p, now, ms => regionMs(reg, ms)), end = at[at.length - 1];
  const over = fr.find(r => r.gr && by[r.u] && at[r.j + 1] > by[r.u].x);
  if (over) throw refuse('ca_mar_over', { d: over.u, until: by[over.u].x });
  const ref = id ? forceRef(db, uid, MARCH_COL, id) : db.collection(`${CA_FORCES}/${uid}/${MARCH_COL}`).doc();
  const wn = left ? warnPlan(o => dueAdd(w, db, { reg, parts, now, ...o }), { m: { at }, left, u: uid, x: ref.id, now }) : null;
  const due = dueAdd(w, db, { reg, parts, k: 'arrive', at: end, dep: now, u: uid, x: ref.id, d: { h: h.slice(), ...(wn ? { wn } : {}) }, now });
  passNext(o => dueAdd(w, db, { reg, parts, now, ...o }), { m: { at, fr }, u: uid, x: ref.id });
  const data = { div, b: D.b, h: h.slice(), g, at, dep: now, end, sp: p.sp, m: p.m, rp: !!rapid, rd: p.road, rl: p.rail, sea: marchSea(g), due, st: 'go', cv: Number.isInteger(cv) ? cv : 0, ...(fr.length ? { fr } : {}), ...(field && field.hb > 0 ? { hb: field.hb } : {}), ...(plain(extra) ? extra : {}) };
  forcesSet(w, db, uid, { reg, parts, kind: MARCH_COL, id: ref.id, data, now });
  return { id: ref.id, due, at, end, sp: p.sp, m: p.m, sea: data.sea };
}

/* the ground changed on some hexes of a region (a post, a crater, a flood, a hex changing hands: their features call it),
   in the caller's transaction or batch: a due event now, which the resolver handles in its turn, working out again the
   time left of every march on its way through them. g: {[hex]: ground letter}, the same for every march; own: {[hex]:
   nation}, hexes that changed hands, which each march sees from its own side (its own land or another's: #827). From 1 to
   GROUND_MAX hexes in all. → the event's id */
export function groundAdd(w, db, { reg, parts, g, own, now = Date.now() }) {
  const G = g === undefined ? {} : groundChange(g), W = own === undefined ? {} : groundOwners(own);
  const n = G && W ? new Set([...Object.keys(G), ...Object.keys(W)]).size : 0;
  if (!G || !W || n < 1 || n > GROUND_MAX) throw new HttpsError('invalid-argument', MARCH_WHY.ca_mar_ground, { code: 'ca_mar_ground' });
  return dueAdd(w, db, { reg, parts, k: 'ground', at: now, dep: now, d: { ...(Object.keys(G).length ? { g: G } : {}), ...(Object.keys(W).length ? { w: W } : {}) }, now });
}

/* ── the march rules: departure and recall (#827) ── */

/* a march as asked for: {rv, d, h, g, e, f}, or null */
export function marchInput(q) {
  if (!plain(q)) return null;
  const { rv, d, h, g, e, f } = q;
  if (!Number.isInteger(rv) || rv < 0 || rv > 1e9 || !idOk(d)) return null;
  if (!Array.isArray(h) || h.length < 2 || h.length > 401 || !h.every(c => Number.isInteger(c) && c >= 0 && c < 1e7)) return null;
  if (typeof g !== 'string' || g.length !== h.length) return null;
  if ([e, f].some(x => x !== undefined && (!plain(x) || Object.keys(x).length > h.length))) return null;
  return { rv, d, h: h.slice(), g, e: { ...e }, f: { ...f } };
}
/* a recall as asked for: {m}, or null */
export const backInput = q => (plain(q) && idOk(q.m) ? { m: q.m } : null);
/* the hexes a nation's record says it took in the last CONQ_WIN (the game's conqCap: a conquest of a hex, not a landing's
   note) */
export function conqIn(rec, now) {
  return (plain(rec) && Array.isArray(rec.conq) ? rec.conq : []).filter(e => plain(e) && !e.n && fin(e.t) && e.t >= now - CONQ_WIN && e.t <= now).length;
}

/* has a division fought since it left its base, by the march that brought it where it stands: its next battle is not its first,
   and holds no surprise (functions/ca-fight.js surprised, #843) */
export const fought = m => m.fb === true || typeof m.bt === 'string';
/* a division's readiness points now: its grade's most, brought back at its base's speed on the region's clock. vals the config's
   numbers, D its record, base its base, rec the nation's saved record → {gr, max, p, t, next} */
export function marchReady(vals, D, base, rec, reg, now) {
  const cur = rdOf(D), mods = rdModsOf(rec, now), max = rdMax(vals, cur.gr, mods), step = regionMs(reg, rdStep(vals, cur.gr, mods, rdFast(vals, base)));
  return { gr: cur.gr, max, ...rdNow(cur, max, step, now) };
}

/* a march sets out (caMarch, above), in the caller's transaction: every read, then the checks, then the writes. cfg: the
   config as caCfgLoad gives it; q: marchInput's. → the op's answer */
export async function marchDepart(tx, db, { uid, reg, parts, cfg, q, now = Date.now() }) {
  forcesGate(reg, parts);
  const R = marchRules({ h: q.h, g: q.g, e: q.e, f: q.f, uid });
  if (R.why) throw refuse(R.why);
  /* a computer nation with no army here (the exiles of Haalesh, functions/ca-npc-core.js) is met by no march */
  if (R.foes.some(f => isNpc(f) && !npcOf(f, reg))) throw refuse('ca_mar_npc');
  /* an enemy division holding the target in the field (#831), whatever the map says yet: the march is an attack, and at
     war with that nation too. On its own land, the attack is on that division alone (ow) */
  const hs = await tx.get(holdRef(db, reg, R.to)), H = hs.exists ? hs.data() : null;
  let ow = false;
  if (H && uidOk(H.u) && H.u !== uid) {
    const there = await tx.get(forcesRef(db, H.u).collection(MARCH_COL).where('to', '==', R.to).limit(DUG_READ_MAX));
    if (there.docs.some(s => s.get('reg') === reg && marchHolds(s.data(), R.to))) {
      if (R.k === 'mv') {
        if (!MARCH_HOLD.includes(q.g[q.g.length - 2])) throw refuse('ca_mar_border');
        ow = H.ps !== true;
        R.k = 'at'; R.fo = H.u;
      }
      if (!R.foes.includes(H.u)) R.foes.push(H.u);
    }
  }
  const attack = R.k === 'at', hs2 = q.g.includes('h');
  const [[nat, ...foeSnaps], armySnap, mine, held, won, tunnels, field] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), ...R.foes.map(f => db.doc('nations/' + f)), { fieldMask: NATION_FIELDS }),
    tx.get(forcesRef(db, uid)),
    tx.get(db.collection(`${CA_FORCES}/${uid}/bas`)),
    tx.get(db.collection(`${CA_FORCES}/${uid}/${MARCH_COL}`).where('cs', '==', true)),
    /* the battles it won in the last 21 hours (#828): each one a conquest in the cap */
    tx.get(db.collection(`${CA_FORCES}/${uid}/${MARCH_COL}`).where('cw', '>', now - CONQ_WIN)),
    marchTunnels(tx, db, uid, now),
    /* the hexes its divisions hold in the field, when the route names one (#831) */
    hs2 ? tx.get(db.collection(`${CA_FORCES}/${uid}/${MARCH_COL}`).where('hd', '==', true)) : null,
  ]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_mar_nation');
  const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0;
  if (q.rv !== rv) throw refuse('ca_mar_stale', { rv });
  /* nothing sets out while the nation is on leave (#852) */
  if (lvOn(lvOf(army), now)) throw refuse('ca_mar_leave');
  const D = plain(army.div) && has(army.div, q.d) && plain(army.div[q.d]) ? army.div[q.d] : null;
  if (!D) throw refuse('ca_mar_div');
  /* a battalion in refit, or waiting for a bay, holds its division at the base (#821) */
  if ((Array.isArray(D.s) ? D.s : []).some(sl => sl && rfKept(sl.rf))) throw refuse('ca_mar_refit');
  /* and so does a drill, for its few minutes (#805) */
  if (drOn(D)) throw refuse('ca_mar_drill');
  /* where it stands: at its base, or on a hex in the field (#831), from which it marches on */
  let old = null, stand = null;
  if (D.mr) {
    const s = idOk(D.mr) ? await tx.get(forceRef(db, uid, MARCH_COL, D.mr)) : null;
    old = s && s.exists ? s.data() : null;
    const c = old && old.reg === reg && old.div === q.d ? marchAt(old) : -1;
    if (c < 0) throw refuse('ca_mar_away');
    stand = { c, hb: marchHome(old, now) || 0 };
  }
  /* the siege it leaves (#832) */
  const SG = await siegeOf(tx, db, { uid, reg, parts, id: D.mr, m: stand && old });
  if (hs2) {
    const holds = new Set(field.docs.map(s => s.data()).filter(m => m.reg === reg).map(m => marchAt(m)).filter(c => c >= 0));
    if (q.h.some((c, i) => q.g[i] === 'h' && !holds.has(c))) throw refuse('ca_mar_hold');
  }
  const base = mine.docs.map(s => ({ id: s.id, ...s.data() })).find(b => b.id === D.b && b.reg === reg) || null;
  /* its war with each of them, which the server may have ended before their games have written it down (#844) */
  const rec = savedOf(nat), wars = await Promise.all(R.foes.map(f => warRead(tx, db, reg, uid, f, parts))), seen = R.foes.map((f, i) => peaceLay(wars[i], uid, rec, f, foeSaved(foeSnaps[i], f, reg, rec, uid) || {}, now));
  /* at war with every nation whose land it crosses, and its target out of its days of grace */
  R.foes.forEach((f, i) => {
    const them = foeSaved(foeSnaps[i], f, reg, rec, uid) ? seen[i].them : null, w = them ? warOf(seen[i].mine, uid, them, f, now) : null;
    if (!w || w.surr) throw refuse('ca_mar_war', { d: f });
    if (f === R.fo && shielded(them, now)) throw refuse('ca_mar_grace', { d: f });
  });
  /* and a friend of every nation whose land it only passes through (#925, functions/ca-pass.js), or let over it (#927) */
  const { shut, by } = await passOpen(tx, db, { uid, reg, parts, rec, hosts: R.hosts, f: q.f, now });
  if (shut) throw refuse('ca_mar_friend', { d: shut });
  /* in a ceasefire (#845) no march sets out against the other side, an enemy on its own land included, nor to a hex held on the
     other's land */
  R.foes.forEach((f, i) => { const cf = ceaseOn(wars[i], now); if (cf) throw refuse('ca_mar_cease', { d: f, until: cf.x }); });
  if (H && H.u === uid && H.ps !== true && uidOk(H.lo || H.d)) {
    const f = H.lo || H.d, cf = ceaseOn(await warRead(tx, db, reg, uid, f, parts), now);
    if (cf) throw refuse('ca_mar_cease', { d: f, until: cf.x });
  }
  /* in a war it began without a casus belli its first march sets out hours later (#843, functions/ca-undeclared-hold.js). An enemy
     on its own land is always fought */
  for (const [i, f] of R.foes.entries()) {
    const ho = ow && f === R.fo ? 0 : await undeclHold(tx, db, uid, f, now, num(seen[i].them.wars?.[uid]?.t));
    if (ho) throw refuse('ca_mar_bare', { d: f, until: ho });
  }
  /* nor on a nation too small to attack, or new (#839, functions/ca-power.js), unless the war started legally: the server
     let its declaration through, or the other side declared it. An enemy on its own land is always fought */
  const B = await marchBarred(tx, db, { uid, reg, vals: cfg.vals, mine: rec, now, foes: R.foes.map((f, i) => [f, seen[i].them]).filter(([f]) => !(ow && f === R.fo)) });
  if (B) throw new HttpsError('failed-precondition', B.say, { code: /^(people|power)/.test(B.why) ? 'ca_mar_small' : 'ca_mar_new', d: B.d, by: B.why, ...(B.until ? { until: B.until } : {}) });
  /* an attack spends a readiness point, at its base's speed on the region's clock, and takes a place in the conquest cap */
  let rd = null;
  if (attack) {
    for (const k of RD_KEYS) caCfgGet(cfg, k);
    const r = marchReady(cfg.vals, D, base, rec, reg, now);
    if (!(r.p >= 1)) throw refuse('ca_mar_ready', { next: r.next });
    rd = { gr: r.gr, p: r.p - 1, t: r.t };
    const cap = conqCapOf(rec, now, bldHQ(mine.docs.map(s => s.data()).filter(b => b.reg === reg))), mine2 = s => s.get('reg') === reg;
    /* a battle won whose conquest its game has saved already is in the record's count (#831) */
    const saved = new Set((Array.isArray(rec.conq) ? rec.conq : []).filter(e => plain(e) && !e.n).map(e => e.c + ':' + e.t));
    const on = held.docs.filter(mine2).length + won.docs.filter(s => mine2(s) && s.get('cs') !== true && !saved.has(s.get('to') + ':' + s.get('cw'))).length;
    if (!ow && conqIn(rec, now) + on >= cap) throw refuse('ca_mar_cap', { cap });
    /* nor for land its owner cannot lose any more now (#849): only where a win would take it, and never for what this nation lost
       itself in that time */
    const [lost, own] = ow ? [] : await capRead(tx, db, [R.fo, uid], reg), until = ow || has(landOf(own, now), R.to) ? 0 : landFull(lost, cfg.vals, now), i = R.foes.indexOf(R.fo), grid = gridOf(reg);
    /* a base on the hex is besieged first, and that takes no land */
    if (until && !(await tx.get(forcesRef(db, R.fo).collection(BASE_COL).where('c', '==', R.to).limit(1))).size && !landStays({ mine: seen[i].mine, them: seen[i].them, uid, foe: R.fo, to: R.to, cols: grid ? grid.cols : 0, now })) throw refuse('ca_mar_full', { d: R.fo, until });
  }
  const pol = plain(rec.policies) ? rec.policies : {};
  const M = marchStart(tx, db, {
    uid, reg, parts, div: q.d, army, base, h: q.h, g: q.g, rapid: !!pol.rapidMobilisation, cfg: marchCfg(k => cfg.vals[k]), map: regionMap(reg),
    made: madeLand(rec), tunnels, now, cv: cfg.v, field: stand, fr: passRuns(q.h, q.g, q.f).map(r => (by[r.u] ? { ...r, gr: by[r.u].i } : r)), by, left: attack ? warnLeft(k => cfg.vals[k]) : null, extra: { k: R.k, to: R.to, fo: R.fo, pt: attack ? 1 : 0, cs: attack && !ow, ...(ow ? { ow: true } : {}), ...(stand && fought(old) ? { fb: true } : {}) },
  });
  /* it marched on: the march that brought it there is over */
  if (stand) {
    const { v: _ov, t: _ot, reg: _or, ...was } = old;
    forcesSet(tx, db, uid, { reg, parts, kind: MARCH_COL, id: D.mr, data: { ...was, st: 'on', hd: false, ...siegeLeave(tx, db, SG, { uid, reg, parts, m: old, now, drop: dueDrop }) }, now });
  }
  const { v: _v, t: _t, reg: _r, rv: _rv, ...keep } = army;
  forcesSet(tx, db, uid, { reg, parts, data: { ...keep, div: { ...army.div, [q.d]: { ...D, ...(rd ? { rd } : {}), mr: M.id } }, rv: rv + 1 }, now });
  return { ok: true, rv: rv + 1, id: M.id, k: R.k, at: M.at, end: M.end, ...(rd ? { rd } : {}), sea: M.sea };
}

/* a march turns back, or comes home from where it stands (caMarchBack, above), in the caller's transaction. pz: the pause of the
   region's wars that holds now, or null (#846): it waits where it is, and turns round once that is over */
export async function marchRecall(tx, db, { uid, reg, parts, m: id, now = Date.now(), pz = null }) {
  forcesGate(reg, parts);
  const [armySnap, ms] = await Promise.all([tx.get(forcesRef(db, uid)), tx.get(forceRef(db, uid, MARCH_COL, id))]);
  const M0 = ms.exists ? ms.data() : null, M = (M0 && pz && heldMarch(M0, pz)) || M0;
  if (!M || M.reg !== reg) throw refuse('ca_mar_none');
  if (M.st === 'back' || M.st === 'home') throw refuse('ca_mar_home');
  if (M.st === 'go' && !(now < M.end)) throw refuse('ca_mar_late');
  const P = pauseAt(pz, now), T = P.pu ? P.t : pauseClock(M.pu, now), back = marchHome(M, T), SG = await siegeOf(tx, db, { uid, reg, parts, id, m: M });
  /* what the server knows of an attack on its way: who saw it, and when it is looked at next (#856) */
  const arr = M.st === 'go' && M.k === 'at' && idOk(M.due) ? await tx.get(dueRef(db, M.due)) : null;
  if (back === null) throw refuse('ca_mar_none');
  const gv = M.st === 'go' ? marchRefund(M.pt, marchShare(M, T)) : 0, hm = T + back;
  if (M.st === 'go' && idOk(M.due)) dueDrop(tx, db, M.due);
  if (arr && arr.exists) warnOver(tx, db, arr.get('d.wn'), id, dueDrop);
  const due = dueAdd(tx, db, { reg, parts, k: 'arrive', at: hm, dep: now, u: uid, x: id, now });
  const { v: _v, t: _t, reg: _r, ...rest } = M;
  forcesSet(tx, db, uid, { reg, parts, kind: MARCH_COL, id, data: { ...rest, st: 'back', bk: T, hm, due, cs: false, gv, hd: false, ...(P.pu ? { pu: P.pu } : {}), ...siegeLeave(tx, db, SG, { uid, reg, parts, m: M, now, drop: dueDrop }) }, now });
  const out = { ok: true, id, hm, gv };
  /* the readiness given back, to the division (it stays away until it is home) */
  const army = armySnap.exists ? armySnap.data() : null, D = army && plain(army.div) && plain(army.div[M.div]) ? army.div[M.div] : null;
  if (gv > 0 && D) {
    const cur = rdOf(D), rv = (Number.isInteger(army.rv) ? army.rv : 0) + 1, { v: _av, t: _at, reg: _ar, rv: _rv, ...keep } = army;
    forcesSet(tx, db, uid, { reg, parts, data: { ...keep, div: { ...army.div, [M.div]: { ...D, rd: { gr: cur.gr, p: Math.min(40, cur.p + gv), t: cur.t } } }, rv }, now });
    out.rv = rv;
  }
  return out;
}

/* civic({op: 'caMarch' | 'caMarchBack', …}): auth is the caller's (a test account's region is the Reach) */
export async function caMarchOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const back = d && d.op === MARCH_BACK_OP, q = back ? backInput(d) : marchInput(d);
  if (!q) throw refuse('ca_mar_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_mar_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  /* in a pause of the region's wars none sets out (#846); one may be called back */
  const pz = await caPause(db, reg, now);
  if (back) return db.runTransaction(tx => marchRecall(tx, db, { uid, reg, parts, m: q.m, now, pz }));
  if (pz) throw refuse('ca_mar_pause', { until: pz.x });
  const cfg = await caCfgLoad();
  return db.runTransaction(tx => marchDepart(tx, db, { uid, reg, parts, cfg, q, now }));
}

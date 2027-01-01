/* How many military bases a nation may hold, and their levels (#798; docs/ca-bases.md › How many, › Levels; ideas 39,
   42, 438 and 477 in the private design document).

   How many: one base from bases.popFor[0] people (10 million), two from the second value (25 million), three from the
   third (50 million) and four from the fourth (100 million), and one more each for a General Staff and for its retool,
   High Command: six at most. The base Muster Day gives (#807 marks it mu: true) counts neither here nor in the
   founding price's number. The server reads the people and the General Staff from the nation's saved record, with
   BASE_POP_SLACK to spare, so it is never stricter than the game (the game reads them live: popNow, gsOwn).

   Levels: Outpost, Camp, Fort, Garrison and Command Base (lv 1 to 5), each with its divisions and building slots
   (bases.level.divisions, bases.level.slots; an Outpost's first factory is free, #799 builds the factories). A level is
   raised one at a time, for materials (bases.up.timber, .iron, .goods), gold bars from Fort on (bases.up.gold) and hours
   of the region's own time (bases.up.hours, four times as fast in the Forbidden Reach: functions/forbidden.js
   regionMs).

   An upgrade under way is kept on the base, up: {lv, at, end, p, pay, cv}, and a due event of kind baseUp
   (functions/ca-resolver.js) falls due at its end. Its handler, below, raises the level, keeps the upgrade in the base's
   history (ups), seals the level in the army ledger and writes the public summary again: the tick finds it, or a page
   that sees the time has passed asks (op caResolve). Until then the base keeps its level. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caCfgLoad } from './ca-config.js';
import { ledgerCounts, ledgerOfRun, ledgerSeal } from './ca-ledger.js';
import { forcesRef, forcesSet, publicKeep, publicSet, publicRef, TITLE_CFG } from './ca-forces.js';
import { popOf } from './people-rules.js';
import { gsTier } from './war-rules.js';
import { bldHQ, bldPays } from './ca-bld-core.js';
import { rdPays } from './ca-ready-core.js';
import { divLimits } from './ca-divisions.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { homesIn } from './ca-siege-core.js';

/* the levels' names, by lv (1 to 5); the game's CAB_LV is the same (test/ca-base-levels.test.mjs) */
export const BASE_LEVELS = Object.freeze(['', 'Outpost', 'Camp', 'Fort', 'Garrison', 'Command Base']);
export const BASE_TOP = 5;
/* what an upgrade costs: materials, and gold bars from Fort on */
export const UP_RES = Object.freeze(['timber', 'iron', 'goods', 'gold']);
export const LEVEL_CFG = Object.freeze({
  popFor: 'bases.popFor', divisions: 'bases.level.divisions', slots: 'bases.level.slots', hours: 'bases.up.hours',
  up: Object.freeze(Object.fromEntries(UP_RES.map(r => [r, 'bases.up.' + r]))),
});
/* the share of people the server allows beyond the saved record's: the record leaves out the people still being
   counted in (functions/people-rules.js popOf), so the game may see a little more */
export const BASE_POP_SLACK = 0.02;
/* the due event's kind, and the most past upgrades a base keeps */
export const BASE_UP_KIND = 'baseUp';
export const BASE_UPS_KEPT = 8;

const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const at = (v, i) => Array.isArray(v) && i >= 0 && i < v.length && fin(v[i]) ? v[i] : null;

/* a level's divisions and building slots (lv 1 to 5), or null while the config has none */
export function baseLevelOf(vals, lv) {
  const d = at(vals[LEVEL_CFG.divisions], lv - 1), s = at(vals[LEVEL_CFG.slots], lv - 1);
  return Number.isInteger(lv) && lv >= 1 && lv <= BASE_TOP && d !== null && s !== null ? { lv, n: BASE_LEVELS[lv], divisions: d, slots: s } : null;
}
/* the price of raising a base to level `to` (2 to 5): each material over 0, gold from Fort on; null while the config
   has none */
export function baseUpPrice(vals, to) {
  if (!Number.isInteger(to) || to < 2 || to > BASE_TOP) return null;
  const out = {};
  for (const r of UP_RES) {
    const x = at(vals[LEVEL_CFG.up[r]], to - 2);
    if (x === null) return null;
    if (x > 0) out[r] = x;
  }
  return out;
}
/* the hours of the region's own time an upgrade to `to` takes, or null */
export const baseUpHours = (vals, to) => Number.isInteger(to) && to >= 2 && to <= BASE_TOP ? at(vals[LEVEL_CFG.hours], to - 2) : null;

/* the bases that count against the limit and the price's number: all but the one Muster Day gave */
export const basesCounted = list => (Array.isArray(list) ? list : []).filter(b => b && b.mu !== true).length;
/* how many bases a nation may hold, from its saved record (n): {may, pop, gs, next} with pop in people, gs the General
   Staff's tier (0, 1 General Staff, 2 High Command), or what the Staff HQ of its bases counts for when that is more (#808), and next the people the next base by size needs (0 when none) */
export function basesAllowed(vals, n, now, bases = []) {
  const need = Array.isArray(vals[LEVEL_CFG.popFor]) ? vals[LEVEL_CFG.popFor].filter(fin) : [];
  const pop = Math.round(popOf(n, now) * 1e6), seen = pop * (1 + BASE_POP_SLACK), gs = Math.min(2, Math.max(gsTier(n, now).t, bldHQ(bases)));
  const by = need.filter(p => seen >= p).length;
  return { may: by + gs, pop, gs, next: need.find(p => seen < p) || 0 };
}
/* every payment a base took: its founding's, each upgrade's, its buildings' (#799) and the readiness raises of its
   divisions (rdp, #802; a payment pays once), and those of the base that stood there before it fell (py, #832) */
export function basePays(b) {
  const out = [];
  if (b && typeof b.pay === 'string') out.push(b.pay);
  if (b && b.up && typeof b.up.pay === 'string') out.push(b.up.pay);
  for (const u of b && Array.isArray(b.ups) ? b.ups : []) if (u && typeof u.pay === 'string') out.push(u.pay);
  return out.concat(bldPays(b), rdPays(b), b && Array.isArray(b.py) ? b.py.filter(x => typeof x === 'string') : []);
}
/* a base's public face from its private document: where it is, its level and its name (functions/ca-forces.js baseOf
   keeps to these) */
export const publicBase = (id, b) => ({ id, hex: b.c, lv: b.lv, nm: b.nm });

const refuse = (code, why) => new HttpsError('failed-precondition', why, { code });
/* the divisions with no base (theirs fell: #832, docs/ca-sieges.md) go to the nation's bases with room, once it has more of it:
   a base founded or raised a level, a ruin raised again. army: its record; counts: its ledger's; bases: [{id, lv, at}].
   → the record to write, or null when none went anywhere */
export function homesOf({ army, counts, bases, vals }) {
  const A = army && typeof army === 'object' ? army : {}, D = A.div && typeof A.div === 'object' ? A.div : {};
  if (!Object.values(D).some(d => d && !bases.some(b => b.id === d.b))) return null;
  const lim = divLimits(vals, bases), H = homesIn(divFit(layoutOf(counts, A, bases), lim), { lim });
  if (!H.took.length) return null;
  const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, ...keep } = A;
  return { ...keep, ...layoutRecord(H.L), rv: (Number.isInteger(rv) ? rv : 0) + 1 };
}
/* the due event's handler (functions/ca-resolver.js RES_KINDS.baseUp): {u: the nation, x: the base, d: {lv}}. Its load
   reads, once a run for each nation, the nation's ledger head, its bases and its public summary, and the config once:
   a second upgrade of the nation in the same run sees what the first changed (ctx.state) */
export const BASE_UP_DUE = Object.freeze({
  n: 'a base upgrade is done',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u) || !idOk(ev.x)) throw refuse('ca_base_bad', 'That is not a base of a nation.');
    if (!ctx.state.has('cfg')) ctx.state.set('cfg', await caCfgLoad());
    const key = 'bases:' + ev.u;
    if (!ctx.state.has(key)) {
      const { db } = ctx;
      const [L, mine, pub] = await Promise.all([ledgerOfRun(tx, ctx, ev.u), tx.get(db.collection(`caForces/${ev.u}/bas`)), tx.get(publicRef(db, ev.u))]);
      ctx.state.set(key, { L, bases: new Map(mine.docs.map(s => [s.id, s.data()])), kept: publicKeep(pub) });
    }
    /* the army record too, under the key the marches' handlers keep it by (functions/ca-march-due.js armyKey): a level more
       has room for a division with no base */
    if (ev.k === BASE_UP_KIND && !ctx.state.has('army:' + ev.u)) { const s = await tx.get(forcesRef(ctx.db, ev.u)); ctx.state.set('army:' + ev.u, s.exists ? s.data() : null); }
    return ctx.state.get(key);
  },
  run(tx, ev, S, ctx) {
    const b = S.bases.get(ev.x), lv = ev.d && ev.d.lv, up = b && b.up;
    if (!b || b.reg !== ctx.reg) throw refuse('ca_base_none', 'No such base.');
    /* an upgrade called off or finished already, or not due yet: nothing to raise */
    if (!up || up.lv !== lv || up.lv !== b.lv + 1 || !(up.end <= ctx.now)) throw refuse('ca_base_stale', 'That upgrade is not due.');
    const { up: _, v: _v, t: _t, ...rest } = b;
    const next = { ...rest, lv, ups: (Array.isArray(b.ups) ? b.ups : []).concat({ lv, at: up.at, end: up.end, p: up.p, pay: up.pay, cv: up.cv, done: ctx.now }).slice(-BASE_UPS_KEPT) };
    forcesSet(tx, ctx.db, ev.u, { reg: ctx.reg, parts: ctx.parts, kind: 'bas', id: ev.x, data: next, now: ctx.now });
    S.bases.set(ev.x, next);
    ledgerSeal(tx, S.L, { reg: ctx.reg, parts: ctx.parts, o: 'baseUp', entries: [{ k: 'base', x: ev.x, v: lv }], now: ctx.now });
    const cfg = ctx.state.get('cfg');
    publicSet(tx, ctx.db, ev.u, { reg: ctx.reg, parts: ctx.parts, src: { ...S.kept, bases: [...S.bases].map(([id, x]) => publicBase(id, x)) }, titles: cfg.vals[TITLE_CFG], now: ctx.now });
    const homes = homesOf({ army: ctx.state.get('army:' + ev.u), counts: ledgerCounts(S.L.head), bases: [...S.bases].map(([id, x]) => ({ ...x, id })).filter(x => x.reg === ctx.reg), vals: cfg.vals });
    if (homes) {
      forcesSet(tx, ctx.db, ev.u, { reg: ctx.reg, parts: ctx.parts, data: homes, now: ctx.now });
      ctx.state.set('army:' + ev.u, { ...homes, v: 1, t: ctx.now, reg: ctx.reg });
    }
    return { lv };
  },
});

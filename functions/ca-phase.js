/* The five design phases of a new model, the server's half (#814; docs/ca-phases.md; ideas 65, 117 and 221 in the private
   design document). The rules are functions/ca-phase-core.js, which the game runs too.

     civic({op: 'caPhase', m, pay}) → {ok, m, n, phase, end, sealed, build}
       A phase of model m starts, paid with the payment set aside in the saved record (n.cde, id pay; none for a free
       phase). In one transaction the server reads the nation (its region and the payment), its builds and the design of
       m, and refuses (phWhy) a model the nation holds, a phase under way and a build whose five phases are done; then it
       checks the payment covers the phase's price and paid nothing before (phPays). The build is written
       (caForces/{uid}/dph/{m}) with the phase, its price, its payment and its end: its minutes of the region's own time
       from now (four times as fast in the Forbidden Reach). A phase of 0 minutes is sealed at once in the army ledger;
       any other gets a due event of kind phaseUp at its end, and the region's resolver seals it then (PHASE_UP_DUE).

     civic({op: 'caPhaseFin', m, nm}) → {ok, m, nm, design}
       The finale (the Rollout, the Test firing): once all five phases are sealed, the nation names the model. The name
       is tidied (phName) and passes the chat filter (functions/chat-filter.js), and no other model of the nation or of
       the catalogue has it. The design record is written, Mk 1 as drawn, with the name (functions/ca-designs.js nm),
       the build keeps the finale (fin {t, nm}), and the finale is sealed in the ledger. From then on the nation holds
       the model.

   Each phase is sealed with the server's time: its ledger entry (kind phase, {x: the model, v: the phase, 1 to 5}) and
   the build's done. Every model builds side by side, each with a build of its own. Both are ca1 ops (functions/ca-gate.js
   CA_OPS), so the callable refuses them (ca_off) outside the Forbidden Reach while Citadel Ares 1 is off; the writes
   are gated again (forcesSet, ledgerSeal, dueAdd, designWrite). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerOfRun, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, forcesGate, forcesSet } from './ca-forces.js';
import { DRAWN_OFFICES, WORKSHOPS, MODELS, modelOf } from './ca-models.js';
import { SECTIONS, designsLoad, designWrite, markOf } from './ca-designs.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { chatFilterWhy } from './chat-filter.js';
import { PH_CFG, PH_FINALE, PH_N, PH_RES, PH_WHY, phEntry, phFinInput, phFold, phInput, phName, phNext, phPaid, phPays,
  phSealed, phStarted, phState, phTierWhy, phUnitKey, phWhy } from './ca-phase-core.js';

export const PH_OP = 'caPhase', PH_FIN_OP = 'caPhaseFin';
export const PH_OPS = Object.freeze([PH_OP, PH_FIN_OP]);
export const isPhaseOp = op => PH_OPS.includes(op);
/* the due event's kind, the builds' collection (functions/ca-forces.js FORCE_KINDS) and the payment's field in the
   saved record */
export const PH_UP_KIND = 'phaseUp';
export const PH_KIND = 'dph';
export const PH_ESC = 'cde';
/* the builds of one nation read at most: more than every model of every tier and office there will be */
export const PH_BUILDS_MAX = 300;
const NATION_FIELDS = ['reg', 'j', 'z'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) && v !== '__proto__';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
export const phRefuse = (code, extra = {}) => new HttpsError(['ca_ph_bad', 'ca_ph_name'].includes(code) ? 'invalid-argument' : 'failed-precondition', PH_WHY[code] || 'That cannot be done.', { code, ...extra });
/* the nation's saved record, from its document as read; {} when it cannot be read (functions/ca-section.js reads it too) */
export function savedOf(snap) {
  try { const t = snap && snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; }
}
/* a model the Design Bureau builds: one of an office it draws (functions/ca-models.js DRAWN_OFFICES). → {ws, tier, m,
   M} or null */
export function phModel(m) {
  const M = modelOf(m);
  return M && DRAWN_OFFICES.includes(M.workshop) ? { ws: M.workshop, tier: M.tier, m: M.id, M } : null;
}
/* the config keys a phase of a model reads: the tier's minutes, the units' worth and the unit's price; the op refuses
   (ca_cfg_unset) while one has no value */
export const phKeys = (ws, tier) => [PH_CFG.minutes[tier - 1], PH_CFG.units, ...PH_RES.map(r => phUnitKey(ws, r))].filter(Boolean);
const buildsOf = mine => new Map(mine.docs.map(s => [s.id, s.data()]));
const keep = b => { const { v: _v, t: _t, reg: _r, ...x } = b || {}; return x; };

/* the phase started, in the caller's transaction: reads, then writes. cfg {v, vals}. → the answer */
export async function phaseStart(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }) {
  const X = phModel(q.m);
  if (!X) throw phRefuse('ca_ph_bad');
  const [[nat], mine, des] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }),
    tx.get(db.collection(`${CA_FORCES}/${uid}/${PH_KIND}`).limit(PH_BUILDS_MAX)),
    designsLoad(tx, db, uid, [X.m]),
  ]);
  if (!nat || !nat.exists || nat.get('reg') !== reg) throw phRefuse('ca_ph_nation');
  const builds = buildsOf(mine), b = builds.get(X.m) || null;
  const why = phWhy(b, !!des[X.m]) || phTierWhy(des, X.ws, X.tier);
  if (why) throw phRefuse(why, why === 'ca_ph_busy' ? { end: phState(b).end } : {});
  const next = phNext(cfg.vals, b, X.ws, X.tier);
  if (!next) throw phRefuse('ca_ph_unset');
  /* the price, set aside in the saved record by the page, once; a free phase asks none */
  const paid = Object.keys(next.p).length > 0;
  if (paid) {
    if (!q.pay) throw phRefuse('ca_ph_unpaid', { price: next.p });
    if (phPays([...builds.values()]).includes(q.pay)) throw phRefuse('ca_ph_spent');
    if (!phPaid(savedOf(nat)[PH_ESC], q.pay, next.p)) throw phRefuse('ca_ph_unpaid', { price: next.p });
  }
  /* minutes of the region's own time: four times as fast in the Forbidden Reach. The stamps stay real time */
  const end = now + regionMs(reg, Math.round(next.min * 60000)), sealed = end <= now;
  const L = sealed ? (await ledgerLoad(tx, db, [uid])).get(uid) : null;
  const build = phStarted(b, X, { n: next.n, at: now, end: sealed ? now : end, p: next.p, pay: paid ? q.pay : '', cv: cfg.v });
  forcesSet(tx, db, uid, { reg, parts, kind: PH_KIND, id: X.m, data: build, now });
  if (sealed) ledgerSeal(tx, L, { reg, parts, o: PH_OP, entries: [phEntry(X.m, next.n)], now });
  else dueAdd(tx, db, { reg, parts, k: PH_UP_KIND, at: end, dep: now, u: uid, x: X.m, d: { n: next.n }, now });
  return { ok: true, m: X.m, n: next.n, phase: WORKSHOPS[X.ws].phases[next.n - 1], end: sealed ? now : end, sealed, price: next.p, build };
}

/* civic({op: 'caPhase', m, pay}): a phase of a model starts (above). auth is the caller's (a test account's region is
   the Reach) */
export async function caPhaseOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = phInput(d), X = q && phModel(q.m);
  if (!X) throw phRefuse('ca_ph_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw phRefuse('ca_ph_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of phKeys(X.ws, X.tier)) caCfgGet(cfg, k);
  /* the resolver imports this module for its handler (RES_KINDS.phaseUp), so its dueAdd is fetched when first needed */
  const { dueAdd } = await import('./ca-resolver.js');
  return db.runTransaction(tx => phaseStart(tx, db, { uid, reg, parts, cfg, q, now, dueAdd }));
}

/* the finale, in the caller's transaction: reads, then writes. nm is the name as tidied (phName). → the answer */
export async function phaseFinale(tx, db, { uid, reg, parts, q, nm, now }) {
  const X = phModel(q.m);
  if (!X) throw phRefuse('ca_ph_bad');
  const [[nat], bSnap, des] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), { fieldMask: ['reg'] }),
    tx.get(db.doc(`${CA_FORCES}/${uid}/${PH_KIND}/${X.m}`)),
    designsLoad(tx, db, uid),
  ]);
  if (!nat || !nat.exists || nat.get('reg') !== reg) throw phRefuse('ca_ph_nation');
  const b = bSnap.exists ? bSnap.data() : null, s = phState(b);
  if (des[X.m] || s.named) throw phRefuse(s.named ? 'ca_ph_named' : 'ca_ph_held');
  if (!s.all) throw phRefuse('ca_ph_open');
  /* a name no other model of the nation has, nor any model of the catalogue but this one */
  const f = phFold(nm), taken = new Set();
  for (const M of Object.values(MODELS)) if (M.id !== X.m) taken.add(phFold(M.name));
  for (const [id, r] of Object.entries(des)) if (id !== X.m && r && typeof r.nm === 'string') taken.add(phFold(r.nm));
  if (taken.has(f)) throw phRefuse('ca_ph_taken');
  const L = (await ledgerLoad(tx, db, [uid])).get(uid);
  /* the design: Mk 1 as drawn, with the nation's name */
  const sec = Array(SECTIONS).fill(0), mark = markOf(sec);
  const rec = { ws: X.ws, br: WORKSHOPS[X.ws].branch, tier: X.tier, m: X.m, sec, mark, mk: { [mark]: { sb: 0, sec: sec.slice() } }, nm };
  designWrite(tx, db, uid, { reg, parts, rec, now });
  forcesSet(tx, db, uid, { reg, parts, kind: PH_KIND, id: X.m, data: { ...keep(b), fin: { t: now, nm } }, now });
  ledgerSeal(tx, L, { reg, parts, o: PH_FIN_OP, entries: [phEntry(X.m, PH_FINALE)], now });
  return { ok: true, m: X.m, nm, finale: WORKSHOPS[X.ws].finale, design: rec };
}

/* civic({op: 'caPhaseFin', m, nm}): the finale names the model (above) */
export async function caPhaseFinOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = phFinInput(d), X = q && phModel(q.m);
  if (!X) throw phRefuse('ca_ph_bad');
  const nm = phName(q.nm);
  if (!nm) throw phRefuse('ca_ph_name');
  if (chatFilterWhy(nm)) throw phRefuse('ca_ph_rude');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw phRefuse('ca_ph_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  return db.runTransaction(tx => phaseFinale(tx, db, { uid, reg, parts, q, nm, now }));
}

/* civic: either op */
export const caPhaseAny = (db, auth, d) => (d && d.op === PH_FIN_OP ? caPhaseFinOp(db, auth, d) : caPhaseOp(db, auth, d));

/* the due event's handler (functions/ca-resolver.js RES_KINDS.phaseUp): {u: the nation, x: the model, d: {n}}. Its load
   reads, once a run for each nation, its builds, and the ledger head the run shares (ledgerOfRun): two phases of one
   nation in a run, or a phase and a base's upgrade, follow each other */
export const PHASE_UP_DUE = Object.freeze({
  n: 'a design phase is done',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u) || !idOk(ev.x)) throw phRefuse('ca_ph_bad');
    const key = 'phases:' + ev.u;
    if (!ctx.state.has(key)) {
      const [L, mine] = await Promise.all([ledgerOfRun(tx, ctx, ev.u), tx.get(ctx.db.collection(`${CA_FORCES}/${ev.u}/${PH_KIND}`).limit(PH_BUILDS_MAX))]);
      ctx.state.set(key, { L, builds: buildsOf(mine) });
    }
    return ctx.state.get(key);
  },
  run(tx, ev, S, ctx) {
    const b = S.builds.get(ev.x), n = ev.d && ev.d.n;
    if (!b || b.reg !== ctx.reg) throw phRefuse('ca_ph_stale');
    if (!Number.isInteger(n) || n < 1 || n > PH_N) throw phRefuse('ca_ph_bad');
    /* a phase sealed already, or not due yet: nothing to seal */
    const next = phSealed(b, n, ctx.now);
    if (!next) throw phRefuse('ca_ph_stale');
    forcesSet(tx, ctx.db, ev.u, { reg: ctx.reg, parts: ctx.parts, kind: PH_KIND, id: ev.x, data: keep(next), now: ctx.now });
    S.builds.set(ev.x, { ...next, t: ctx.now });
    ledgerSeal(tx, S.L, { reg: ctx.reg, parts: ctx.parts, o: PH_UP_KIND, entries: [phEntry(ev.x, n)], now: ctx.now });
    return { m: ev.x, n };
  },
});

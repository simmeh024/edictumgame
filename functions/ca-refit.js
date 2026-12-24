/* Refits at the base, the server's half (#821; docs/ca-refits.md; ideas 130, 131, 133 and 483 in the private design
   document). The rules are functions/ca-refit-core.js, which the game runs too.

     civic({op: 'caRefit', id, rv, at}) → {ok, rv, id, army: {div, rs}, n, p, end, dup?}
       The battalions `at` names refitted to the marks their models have now: {d} every battalion of division d that is
       behind ("Refit all"), {d, i} one of them, {b, i} one of base b's reserve. Paid with the payment set aside in the saved
       record under id (n.cfe {id, r, t}). In one transaction the server reads the nation (its region and the payment), its
       bases, its army record and its ledger's head, then the designs of the models named; works out what the page showed
       (rfPlan); and writes each battalion's refit (rf) with its price, its bay and its times, and a due event of kind
       refitUp for when it ends. The payment's id is kept on the army record (rfp), so a request sent again is answered
       (dup) and never paid twice.

     civic({op: 'caRefitOff', rv, at}) → {ok, rv, army, n, p}
       The refits of what `at` names called off: each gives back what was paid for the units still there, kept on the army record (rfo: [{id, r, t}])
       until the game has put it in the stock, once, and listed it in the saved record (n.cfb). The battalions waiting for a
       bay move up. A division whose refit is called off no longer keeps current.

     civic({op: 'caRefitKeep', rv, d, on}) → {ok, rv, army}
       Division d's Keep current (kc) on or off. The game acts on it (rfKeep), because the price is paid from its stock.

     REFIT_UP_DUE, the due event's handler: {u: the nation, x: the refit}
       The units still there get their new mark, sealed in the army ledger (kind refit, r the refit), and the battalion is
       free again.

     refitsLines: a factory is raised a level (functions/ca-base-bld.js BLD_UP_DUE) and may have another bay: the battalions
       waiting there move up.

   The three ops are ca1 ops (functions/ca-gate.js CA_OPS), so the callable refuses them (ca_off) outside the Forbidden
   Reach while Citadel Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal, dueAdd). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerCounts, ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { designsLoad, markNow } from './ca-designs.js';
import { BASE_UP_DUE, LEVEL_CFG } from './ca-base-levels.js';
import { armyKey, armyLoad } from './ca-march-due.js';
import { DIV_CFG, divLimits } from './ca-divisions.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { ORD_CFG, ORD_RES, ordLines, ordUnit, ordUnitKey } from './ca-order-core.js';
import { phModel, savedOf } from './ca-phase.js';
import { phPaid } from './ca-phase-core.js';
import { regionMs } from './forbidden.js';
import { RF_BACK, RF_FAC, RF_ID, RF_KEYS, RF_PAID, RF_WHY, rfAt, rfDeal, rfDone, rfEnd, rfInput, rfKeepInput, rfMade, rfNamed, rfOff, rfOffInput, rfPlan } from './ca-refit-core.js';

export const REFIT_OP = 'caRefit', REFIT_OFF_OP = 'caRefitOff', REFIT_KEEP_OP = 'caRefitKeep';
export const REFIT_OPS = Object.freeze([REFIT_OP, REFIT_OFF_OP, REFIT_KEEP_OP]);
export const isRefitOp = op => REFIT_OPS.includes(op);
/* the due event's kind, and the saved record's fields: the payment set aside, and the refits called off whose price is back */
export const REFIT_UP_KIND = 'refitUp';
export const REFIT_ESC = 'cfe', REFIT_BACK = 'cfb';
const NATION_FIELDS = ['reg', 'j', 'z'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_rf_bad' ? 'invalid-argument' : 'failed-precondition', RF_WHY[code] || 'That cannot be done.', { code, ...extra });
const officeOf = m => { const X = phModel(m); return X ? X.ws : ''; };
/* the config keys a refit reads and cannot do without */
export const REFIT_KEYS = Object.freeze([...RF_KEYS, ORD_CFG.lines, DIV_CFG.slots, DIV_CFG.cap, LEVEL_CFG.divisions, ...Object.keys(RF_FAC).flatMap(ws => ORD_RES.map(r => ordUnitKey(ws, r)))]);

/* a nation as an op reads it, in its transaction: {army, rv, L: the layout the page drew (the slot rule kept), saved, head,
   bases: {id: base}} */
async function readFor(tx, db, { uid, reg, cfg }) {
  const [[nat, armySnap], mine, heads] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), forcesRef(db, uid)), tx.get(db.collection(`${CA_FORCES}/${uid}/bas`)), ledgerLoad(tx, db, [uid]),
  ]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_rf_nation');
  const army = armySnap.exists ? armySnap.data() : {}, all = mine.docs.map(s => ({ ...s.data(), id: s.id })).filter(b => b.reg === reg);
  return { army, rv: Number.isInteger(army.rv) ? army.rv : 0, saved: savedOf(nat), bases: Object.fromEntries(all.map(b => [b.id, b])),
    L: divFit(layoutOf(ledgerCounts(heads.get(uid).head), army, all), divLimits(cfg.vals, all)) };
}
/* the army record written whole: its other fields kept, what the saved record says is back in the stock no longer waiting */
function writeArmy(tx, db, uid, { reg, parts, army, rv, L, more = {}, back = [], now }) {
  const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv: _rv, rfo, ...keep } = army, rec = layoutRecord(L);
  const wait = [...(Array.isArray(rfo) ? rfo : []), ...(more.rfo || [])].filter(x => x && !back.includes(x.id));
  const data = { ...keep, ...more, ...rec, rv: rv + 1 };
  if (wait.length) data.rfo = wait; else delete data.rfo;
  forcesSet(tx, db, uid, { reg, parts, data, now });
  return { data, rec };
}
const listOf = (saved, f) => (Array.isArray(saved[f]) ? saved[f] : []);
/* the refits waiting for a bay dealt again (rfDeal): each at its new time, its due event moved with it. add, drop: the
   caller's */
function redeal(tx, db, { uid, L, b, f, bays, now, add, drop }) {
  const at = rfAt(L, b, f, officeOf), { moved } = rfDeal(at.map(x => x.r), bays, now), to = new Map(moved.map(([r, n, s]) => [r.id, { n, s }]));
  for (const { sl, r } of at) {
    const x = to.get(r.id);
    if (!x) continue;
    const next = { ...r, ...x };
    if (r.due) drop(tx, db, r.due);
    next.due = add(tx, { k: REFIT_UP_KIND, at: rfEnd(next), dep: r.at, u: uid, x: r.id });
    sl.rf = next;
  }
  return moved.length;
}

/* a refit placed, in the caller's transaction: reads, then writes. cfg {v, vals} → the answer */
export async function refitPlace(tx, db, { uid, reg, parts, cfg, q, now, dueAdd, dueDrop }) {
  const N = await readFor(tx, db, { uid, reg, cfg });
  /* placed already: the answer went missing, or another tab asked too */
  if (listOf(N.army, 'rfp').includes(q.id)) return { ok: true, dup: true, rv: N.rv, id: q.id, army: layoutRecord(N.L), n: 0, p: {}, end: 0 };
  if (q.rv !== N.rv) throw refuse('ca_rf_stale', { rv: N.rv });
  const named = rfNamed(N.L, q.at), models = [...new Set((named.list || []).map(x => x.sl.m))];
  const designs = models.length ? await designsLoad(tx, db, uid, models) : {};
  const P = rfPlan({
    vals: cfg.vals, L: N.L, bases: N.bases, lines: (b, f) => ordLines(cfg.vals, b, f), ms: ms => regionMs(reg, ms),
    of: m => { const X = phModel(m); return X ? { ws: X.ws, to: markNow(designs, m), u: Object.prototype.hasOwnProperty.call(RF_FAC, X.ws) ? ordUnit(cfg.vals, X.ws, X.tier) : null } : null; },
  }, q.at, now);
  if (P.why) throw refuse(P.why);
  if (Object.keys(P.p).length && !phPaid(N.saved[REFIT_ESC], q.id, P.p)) throw refuse('ca_rf_unpaid', { price: P.p });
  /* those waiting ahead first, as the plan counted them: a battalion lost in battle, or more lines, may have freed a bay */
  for (const f of new Set(P.list.map(x => x.f))) redeal(tx, db, { uid, L: N.L, b: P.b, f, bays: ordLines(cfg.vals, N.bases[P.b], f), now, add: (w, e) => dueAdd(w, db, { reg, parts, now, ...e }), drop: dueDrop });
  P.list.forEach((x, i) => {
    const { list: [{ sl }] } = rfNamed(N.L, x.at), r = rfMade(x, i, { pay: q.id, now, cv: cfg.v, due: '' });
    sl.rf = { ...r, due: dueAdd(tx, db, { reg, parts, k: REFIT_UP_KIND, at: rfEnd(r), dep: now, u: uid, x: r.id, now }) };
  });
  const { rec } = writeArmy(tx, db, uid, { reg, parts, army: N.army, rv: N.rv, L: N.L, more: { rfp: listOf(N.army, 'rfp').concat(q.id).slice(-RF_PAID) }, back: listOf(N.saved, REFIT_BACK), now });
  return { ok: true, rv: N.rv + 1, id: q.id, army: rec, n: P.list.length, p: P.p, end: P.end };
}

/* refits called off, in the caller's transaction: reads, then writes. → the answer */
export async function refitCall(tx, db, { uid, reg, parts, cfg, q, now, dueAdd, dueDrop }) {
  const N = await readFor(tx, db, { uid, reg, cfg }), back = listOf(N.saved, REFIT_BACK);
  if (q.rv !== N.rv) throw refuse('ca_rf_stale', { rv: N.rv });
  const R = rfOff(cfg.vals, N.L, q.at, now);
  if (R.why) throw refuse(R.why);
  if (listOf(N.army, 'rfo').filter(x => x && !back.includes(x.id)).length + R.list.length > RF_BACK) throw refuse('ca_rf_back');
  const fs = new Set();
  for (const { sl, r } of R.list) { fs.add(RF_FAC[officeOf(sl.m)]); if (r.due) dueDrop(tx, db, r.due); delete sl.rf; }
  if (q.at.d) delete N.L.divs[q.at.d].kc;
  for (const f of fs) if (f && N.bases[R.b]) redeal(tx, db, { uid, L: N.L, b: R.b, f, bays: ordLines(cfg.vals, N.bases[R.b], f) || 1, now, add: (w, e) => dueAdd(w, db, { reg, parts, now, ...e }), drop: dueDrop });
  const { rec, data } = writeArmy(tx, db, uid, { reg, parts, army: N.army, rv: N.rv, L: N.L, more: { rfo: R.list.filter(x => Object.keys(x.p).length).map(x => ({ id: x.r.id, r: x.p, t: now })) }, back, now });
  return { ok: true, rv: N.rv + 1, army: rec, rfo: data.rfo || [], n: R.list.length, p: R.p };
}

/* a division's Keep current, in the caller's transaction. → the answer */
export async function refitKeep(tx, db, { uid, reg, parts, cfg, q, now }) {
  const N = await readFor(tx, db, { uid, reg, cfg }), D = Object.prototype.hasOwnProperty.call(N.L.divs, q.d) ? N.L.divs[q.d] : null;
  if (q.rv !== N.rv) throw refuse('ca_rf_stale', { rv: N.rv });
  if (!D) throw refuse('ca_rf_div');
  if (q.on) D.kc = true; else delete D.kc;
  const { rec } = writeArmy(tx, db, uid, { reg, parts, army: N.army, rv: N.rv, L: N.L, back: listOf(N.saved, REFIT_BACK), now });
  return { ok: true, rv: N.rv + 1, army: rec };
}

/* civic: any of the three ops (above). auth is the caller's (a test account's region is the Reach) */
export async function caRefitAny(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const op = d && d.op, q = op === REFIT_OP ? rfInput(d) : op === REFIT_OFF_OP ? rfOffInput(d) : op === REFIT_KEEP_OP ? rfKeepInput(d) : null;
  if (!q) throw refuse('ca_rf_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_rf_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of REFIT_KEYS) caCfgGet(cfg, k);
  /* the resolver imports this module for its handler (RES_KINDS.refitUp), so its dueAdd is fetched when first needed */
  const { dueAdd, dueDrop } = await import('./ca-resolver.js'), run = op === REFIT_OP ? refitPlace : op === REFIT_OFF_OP ? refitCall : refitKeep;
  return db.runTransaction(tx => run(tx, db, { uid, reg, parts, cfg, q, now, dueAdd, dueDrop }));
}

/* a nation's layout in a run of the resolver, from the run's own ledger head, bases and army record (ctx.state) */
function layoutNow(ctx, u, S) {
  const all = [...S.bases].map(([id, b]) => ({ ...b, id })).filter(b => b.reg === ctx.reg), A = ctx.state.get(armyKey(u)) || {};
  return { A, L: divFit(layoutOf(ledgerCounts(S.L.head), A, all), divLimits(ctx.state.get('cfg').vals, all)) };
}
/* the army record written with a run's other writes, and kept for the run's next events */
function keepNow(tx, ctx, u, A, L) {
  const { data } = writeArmy(tx, ctx.db, u, { reg: ctx.reg, parts: ctx.parts, army: A, rv: Number.isInteger(A.rv) ? A.rv : 0, L, now: ctx.now });
  ctx.state.set(armyKey(u), { ...data, v: 1, t: ctx.now, reg: ctx.reg });
}
/* a factory f of base id has its new level (b: its document now): the battalions waiting for a bay there move up. The army
   record is loaded before (armyLoad). → how many have new times */
export function refitsLines(tx, ctx, u, S, { id, b, f }) {
  const bays = ordLines(ctx.state.get('cfg').vals, b, f), { A, L } = layoutNow(ctx, u, S);
  const n = bays ? redeal(tx, ctx.db, { uid: u, L, b: id, f, bays, now: ctx.now, add: ctx.add, drop: ctx.drop }) : 0;
  if (n) keepNow(tx, ctx, u, A, L);
  return n;
}

/* the due event's handler (functions/ca-resolver.js RES_KINDS.refitUp). It shares the nation's ledger head, bases and army
   record with the run's other handlers (ctx.state): a battle, a batch of units and a refit in one run follow each other */
export const REFIT_UP_DUE = Object.freeze({
  n: 'a refit is done',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u) || typeof ev.x !== 'string' || !RF_ID.test(ev.x)) throw refuse('ca_rf_bad');
    const S = await BASE_UP_DUE.load(tx, ev, ctx);
    await armyLoad(tx, ctx, ev.u);
    return S;
  },
  run(tx, ev, S, ctx) {
    if (!plain(ctx.state.get(armyKey(ev.u)))) throw refuse('ca_rf_due');
    const { A, L } = layoutNow(ctx, ev.u, S), lists = [...Object.values(L.divs).map(d => d.s), ...Object.values(L.rs)];
    const list = lists.find(l => l.some(sl => sl.rf && sl.rf.id === ev.x)), i = list ? list.findIndex(sl => sl.rf && sl.rf.id === ev.x) : -1, sl = list && list[i];
    /* called off, moved up, or its battalion lost in battle */
    if (!sl || sl.rf.due !== ev.id || rfEnd(sl.rf) > ctx.now) throw refuse('ca_rf_due');
    const D = rfDone(sl);
    list[i] = D.sl;
    if (D.entries.length) ledgerSeal(tx, S.L, { reg: ctx.reg, parts: ctx.parts, o: REFIT_UP_KIND, entries: D.entries, now: ctx.now });
    keepNow(tx, ctx, ev.u, A, L);
    return { m: sl.m, mk: sl.rf.to, c: D.c };
  },
});

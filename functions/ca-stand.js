/* Keep your army, or stand it down: the server's half (#809; docs/ca-stand.md; idea 439 in the private design document). The rules
   are functions/ca-stand-core.js.

     civic({op: 'caStand', a: 'see'})       → {ok, rv, x, n, mix, p, s, d, why?, say?} or {ok, n: 0}
       The nation is here: the question is being shown. The first time, its week begins (mu.q, STAND_DAYS of the region's own time).
       x: until when it stands; n: the units Muster Day gave that are still there, mix by model; p what they give back, the share s of
       their price; d how many divisions go with them; why they cannot be stood down just now, when they cannot, and say in words. With
       none left there is nothing to ask, and it is closed.
     civic({op: 'caStand', a: 'keep'})      → {ok, rv, n}
       The army stays as it is. Sealed in the army ledger (kind stand).
     civic({op: 'caStand', a: 'down', rv})  → {ok, rv, army: {div, rs}, rfo, n, p}
       Those units are disbanded and the divisions left empty with them. What comes back waits on the army record (rfo), as the price
       of a refit called off does, until the game has put it in the stock, once (n.cfb). The answer, every unit and every material of
       the refund are sealed in the army ledger in the same transaction (kinds stand, disband, refund and div). The base stays, and so
       does the Home Guard, which is worked out live and was never mustered.
     An answer sent again gives the same answer (dup) and pays nothing twice.

   A nation that never answers keeps its army: nothing is written for it. Computer nations are mustered apart (functions/ca-npc.js),
   have no such mark and are never asked.

   caStand is a ca1 op (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while Citadel
   Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal). */
import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { CA_LEDGER, LEDGER_BATCH, ledgerCounts, ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { LEVEL_CFG } from './ca-base-levels.js';
import { DIV_CFG, divLimits } from './ca-divisions.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { drLeft } from './ca-drill-core.js';
import { homesIn } from './ca-siege-core.js';
import { modelsAt } from './ca-models.js';
import { MUSTER_SHOPS, PRICE_RES } from './ca-muster.js';
import { MUSTER_O } from './ca-muster-day.js';
import { powerTitles } from './ca-power.js';
import { regionMs } from './forbidden.js';
import { STAND_DAYS, STAND_WHY, standBack, standInput, standLeft, standTake, standWhy } from './ca-stand-core.js';

export const STAND_OP = 'caStand';
export const isStandOp = op => op === STAND_OP;
/* the ledger's origin for everything an answer seals */
export const STAND_O = 'stand';
export const STAND_CFG = 'muster.refund';
/* the config keys it cannot do without */
export const STAND_KEYS = Object.freeze([STAND_CFG, DIV_CFG.slots, DIV_CFG.cap, LEVEL_CFG.divisions, ...MUSTER_SHOPS.flatMap(w => PRICE_RES.map(r => `price.${w}.${r}`))]);

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_sd_bad' ? 'invalid-argument' : 'failed-precondition', STAND_WHY[code] || 'That cannot be done.', { code, ...extra });
/* the price of each model Muster Day gives: its tier I price, as the config has it now */
const pricesOf = vals => Object.fromEntries(MUSTER_SHOPS.map(w => [modelsAt(w, 1)[0].id, Object.fromEntries(PRICE_RES.map(r => [r, (vals[`price.${w}.${r}`] || [])[0] || 0]))]));
/* the refund's id, in the shape of a refit's called off, which is how the game takes it in: one for each muster of a nation */
export const standId = (uid, t) => 'cf' + createHash('sha256').update('stand:' + uid + ':' + t).digest('hex').slice(0, 10) + '_0';

/* an answer, or the question looked at, in the caller's transaction: reads, then writes. cfg {v, vals} → the answer */
export async function standRun(tx, db, { uid, reg, parts, cfg, q, now }) {
  forcesGate(reg, parts);
  const [[nat, armySnap], mine, heads] = await Promise.all([tx.getAll(db.doc('nations/' + uid), forcesRef(db, uid)), tx.get(db.collection(`${CA_FORCES}/${uid}/bas`)), ledgerLoad(tx, db, [uid])]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_sd_nation');
  const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0, H = heads.get(uid), why = standWhy(army, now), a = plain(army.mu) ? army.mu.a : null;
  /* answered so already: the answer went missing, or another tab gave it too */
  if (why === 'ca_sd_done' && a.k === q.a) return { ok: true, dup: true, rv, n: a.u, ...(a.k === 'down' ? { p: a.p || {}, army: { div: army.div || {}, rs: army.rs || {} }, rfo: army.rfo || [] } : {}) };
  if (why) throw refuse(why);
  const pages = H.head.n ? await tx.getAll(...Array.from({ length: H.head.p + 1 }, (_, p) => db.doc(`${CA_LEDGER}/${uid}/p/${p}`))) : [];
  const left = standLeft(pages.flatMap(s => (s.exists && Array.isArray(s.get('e')) ? s.get('e') : [])).sort((x, y) => x.n - y.n), MUSTER_O), n = Object.values(left).reduce((t, c) => t + c, 0);
  const { v: _v, t: _t, reg: _r, ...keep } = army, put = (mu, more = {}) => forcesSet(tx, db, uid, { reg, parts, data: { ...keep, ...more, mu: { ...army.mu, ...mu } }, now });
  const p = standBack(left, pricesOf(cfg.vals), cfg.vals[STAND_CFG]);
  if (q.a === 'keep') {
    put({ a: { k: 'keep', t: now, u: n } });
    ledgerSeal(tx, H, { reg, parts, o: STAND_O, entries: [{ k: 'stand', x: 'keep', v: n }], now });
    return { ok: true, rv, n };
  }
  /* lost, or gone with a nation that slept: nothing to ask about */
  if (!n) { if (q.a === 'down') throw refuse('ca_sd_none'); put({ a: { k: 'none', t: now, u: 0 } }); return { ok: true, n: 0 }; }
  const bases = mine.docs.map(s => ({ ...s.data(), id: s.id })).filter(b => b.reg === reg), lim = divLimits(cfg.vals, bases);
  const L0 = divFit(layoutOf(ledgerCounts(H.head), army, bases), lim), T = standTake(L0, left, { mt: army.mu.t, siege: bases.filter(b => plain(b.sg)).map(b => b.id) });
  if (q.a === 'see') {
    const was = plain(army.mu.q) ? army.mu.q : null, ask = was || { t: now, x: now + regionMs(reg, STAND_DAYS * 864e5) };
    if (!was) put({ q: ask });
    return { ok: true, rv, x: ask.x, n, mix: left, p, s: cfg.vals[STAND_CFG], d: T.why ? 0 : T.divs.length, ...(T.why ? { why: T.why, say: STAND_WHY[T.why] } : {}) };
  }
  if (q.rv !== rv) throw refuse('ca_sd_stale', { rv });
  if (T.why) throw refuse(T.why);
  /* the room the divisions leave is for one that has no base any more; the wait between two drills outlives them (#805) */
  const rec = layoutRecord(T.divs.length ? homesIn(T.L, { lim }).L : T.L), dlx = T.divs.reduce((x, d) => drLeft({ dlx: x }, L0.divs[d]), drLeft(army, null)) || 0;
  const r = standId(uid, army.mu.t), paid = Object.keys(p).length > 0, rfo = [...(Array.isArray(army.rfo) ? army.rfo : []), ...(paid ? [{ id: r, r: p, t: now }] : [])];
  put({ a: { k: 'down', t: now, u: T.n, p, r, cv: cfg.v } }, { ...rec, rv: rv + 1, ...(dlx ? { dlx } : {}), ...(rfo.length ? { rfo } : {}) });
  const entries = [{ k: 'stand', x: 'down', v: T.n, r }, ...T.gone.map(x => ({ k: 'disband', ...x, r })), ...Object.entries(p).map(([x, v]) => ({ k: 'refund', x, v, r })), ...T.divs.map(x => ({ k: 'div', x, v: 'disband' }))];
  for (let i = 0; i < entries.length; i += LEDGER_BATCH) ledgerSeal(tx, H, { reg, parts, o: STAND_O, entries: entries.slice(i, i + LEDGER_BATCH), now });
  return { ok: true, rv: rv + 1, army: rec, rfo, n: T.n, p };
}

/* civic({op: 'caStand', …}): auth is the caller's (a test account's region is the Reach) */
export async function caStandOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = standInput(d);
  if (!q) throw refuse('ca_sd_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_sd_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of STAND_KEYS) caCfgGet(cfg, k);
  const r = await db.runTransaction(tx => standRun(tx, db, { uid, reg, parts, cfg, q, now }));
  /* its Military Power is less for it (#839) */
  if (q.a === 'down' && !r.dup) await powerTitles(db, [uid], { reg, parts, vals: cfg.vals, now });
  return r;
}

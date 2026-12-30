/* The Defence Plan: standing orders and the alert, the server's half (#860; docs/ca-plan.md; ideas 469, 272, 233 and 155 in the
   private design document). The rules are functions/ca-plan-core.js, which the game runs too.

     civic({op: 'caPlan', o: {[base]: 'h' | 'f'}}) → {ok, so: {[base]: its order now}, away: how many divisions left}
       A standing order for each base named, one or all of the nation's: Hold or Fall back. It is kept on the base's own document
       (so), which only that nation reads; a base with none holds, so every base starts on Hold, and a ruin raised again too.
       Refused: a base that is not the nation's (ca_pl_none), and Fall back with one base alone (ca_pl_one). A base put on Fall
       back while the nation is warned of an attack lets its divisions go at once, as it would have when the attack was seen
       (functions/ca-fall.js).

     civic({op: 'caAlert', m, pay}) → {ok, al: {c, r, b, t, end, cv}}
       The alert raised against march m, of which the nation has a warning (caForces/{uid}/wrn/{m}): no warning, no alert, so it
       answers only an attack the server has seen in a war. It covers every hex within alert.reach of the one the troops are
       coming to, for alert.hours of the region's own time, and adds alert.bonus to each defence of the nation there, whoever
       defends (functions/ca-fight.js attackOn: the ground bucket, under its cap). A hex on alert already is refused (ca_al_on):
       two alerts never add up. It is paid with a price the page set aside in the saved record (n.cbe), as a base's upgrade is
       (functions/ca-bases.js); the payment is kept in the army record (alp) and pays for nothing else. It stays its hours when
       the attack turns back, and nothing comes back then.

   Nobody else is told of either: not the attacker, not a spy's file, and no war channel.

   Both are ca1's (functions/ca-gate.js CA_OPS): the callable refuses them (ca_off) outside the Forbidden Reach while Citadel Ares
   1 is off, and every write is gated again (forcesGate, forcesSet, dueAdd). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { forceRef, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { basePays } from './ca-base-levels.js';
import { armyPays } from './ca-siege-core.js';
import { BASE_COL, gridOf } from './ca-fight.js';
import { BASE_ESC, BASE_PAY, basePaid } from './ca-bases.js';
import { NATION_FIELDS, savedOf } from './ca-march-due.js';
import { WARN_COL } from './ca-warnings.js';
import { dueAdd } from './ca-resolver.js';
import { regionMs } from './forbidden.js';
import * as K from './ca-march-core.js';
import { baseDoc, fallLoad, fallRun } from './ca-fall.js';
import { PLAN_WHY, alertAdd, alertCfg, alertInput, alertsOver, planInput, planOf } from './ca-plan-core.js';

export const PLAN_OP = 'caPlan', ALERT_OP = 'caAlert';
export const PLAN_OPS = Object.freeze([PLAN_OP, ALERT_OP]);
export const isPlanOp = op => PLAN_OPS.includes(op);

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_pl_bad' || code === 'ca_al_bad' ? 'invalid-argument' : 'failed-precondition', PLAN_WHY[code], { code, ...extra });
/* the warnings a nation has of attacks still on their way */
const standing = (s, reg, now) => s.exists && s.get('reg') === reg && Number.isInteger(s.get('c')) && s.get('end') > now;

/* the standing orders given (above), in the caller's transaction: every read, then the checks, then the writes */
export async function planSet(tx, db, { uid, reg, parts, conf, q, now = Date.now() }) {
  forcesGate(reg, parts);
  const F = forcesRef(db, uid), [bq, wq] = await Promise.all([tx.get(F.collection(BASE_COL)), tx.get(F.collection(WARN_COL))]);
  const was = bq.docs.map(s => ({ ...s.data(), id: s.id })).filter(b => b.reg === reg), ids = Object.keys(q.o);
  if (ids.some(id => !was.some(b => b.id === id))) throw refuse('ca_pl_none');
  if (was.length < 2 && ids.some(id => q.o[id] === 'f')) throw refuse('ca_pl_one');
  const changed = was.filter(b => has(q.o, b.id) && q.o[b.id] !== planOf(b)).map(b => b.id), bases = was.map(b => (has(q.o, b.id) ? { ...b, so: q.o[b.id] } : b));
  const fresh = new Set(changed.filter(id => q.o[id] === 'f')), warns = fresh.size ? wq.docs.filter(s => standing(s, reg, now)).sort((a, b) => a.get('end') - b.get('end') || (a.id < b.id ? -1 : 1)) : [];
  const ctx = { db, reg, parts, now, state: new Map(), add: (w, o) => dueAdd(w, db, { reg, parts, now, ...o }) }, L = warns.length ? await fallLoad(tx, ctx, uid, { conf, bases }) : null;
  for (const id of changed) tx.update(baseDoc(db, uid, id), { so: q.o[id], t: now });
  const away = warns.flatMap(w => fallRun(tx, ctx, uid, L, { c: w.get('c'), f: String(w.get('f') || ''), at: now, only: fresh })).reduce((n, x) => n + x.d.length, 0);
  return { ok: true, so: Object.fromEntries(bases.map(b => [b.id, planOf(b)])), away };
}

/* the alert raised (above), in the caller's transaction */
export async function alertSet(tx, db, { uid, reg, parts, conf, q, now = Date.now() }) {
  forcesGate(reg, parts);
  const C = alertCfg(k => conf.vals[k]), grid = gridOf(reg);
  if (!C || !grid) throw refuse('ca_al_off');
  const F = forcesRef(db, uid), [[nat], ws, as, bq] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: [...NATION_FIELDS] }), tx.get(forceRef(db, uid, WARN_COL, q.m)), tx.get(F), tx.get(F.collection(BASE_COL))]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_pl_nation');
  if (!standing(ws, reg, now)) throw refuse('ca_al_none');
  const army = as.exists ? as.data() : {}, c = ws.get('c'), on = alertsOver(army, c, now, grid.cols, K);
  if (on.length) throw refuse('ca_al_on', { end: Math.max(...on.map(a => a.end)) });
  const paid = Object.keys(C.price).length > 0;
  if (paid) {
    if (!BASE_PAY.test(q.pay)) throw refuse('ca_al_unpaid', { price: C.price });
    if (armyPays(army).includes(q.pay) || bq.docs.some(s => basePays(s.data()).includes(q.pay))) throw refuse('ca_al_spent');
    if (!basePaid(savedOf(nat)[BASE_ESC], q.pay, C.price)) throw refuse('ca_al_unpaid', { price: C.price });
  }
  const al = { c, r: C.reach, b: C.bonus, t: now, end: now + regionMs(reg, C.ms), cv: Number.isInteger(conf.v) ? conf.v : 0 };
  /* the revision stays: no division changed, so a request drawn before it is still good */
  const { v: _v, t: _t, reg: _r, rv, ...keep } = army;
  forcesSet(tx, db, uid, { reg, parts, data: { ...alertAdd(keep, al, paid ? q.pay : ''), rv: Number.isInteger(rv) ? rv : 0 }, now });
  return { ok: true, al };
}

/* civic({op: 'caPlan' | 'caAlert', …}): auth is the caller's (a test account's region is the Reach) */
export async function caPlanAny(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const al = d && d.op === ALERT_OP, q = al ? alertInput(d) : planInput(d);
  if (!q) throw refuse(al ? 'ca_al_bad' : 'ca_pl_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_pl_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const conf = await caCfgLoad();
  return db.runTransaction(tx => (al ? alertSet : planSet)(tx, db, { uid, reg, parts, conf, q, now }));
}

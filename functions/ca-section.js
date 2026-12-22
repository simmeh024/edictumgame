/* The section upgrades of a design, the server's half (#815; docs/ca-sections.md; ideas 67, 116, 124 to 126, 129 and 464
   in the private design document). The rules are functions/ca-section-core.js, which the game runs too.

     civic({op: 'caSection', m, i, mk, pay}) → {ok, m, i, lv, mark, sb, price, design}
       Section i of model m goes one level up, at once, and the model's mark rises to mk. The price is set aside first in
       the saved record, as a design phase's is (n.cde, functions/ca-phase.js), under an id of its own kind (cu…). In one
       transaction the server reads the nation (its region and the payment), its designs and its ledger's head. It
       refuses a payment that paid before, a model the nation does not hold, a section that is gold, a mark other than the
       one the page saw it make (another tab was first: so a request sent twice never buys two levels), and a price that
       is not set aside in full. Then it writes the design record with its new mark (designNext, designWrite): the mark
       keeps its levels, their bonus, what it cost and which payment paid it. The upgrade is sealed in the army ledger
       (kind upgrade).

   Units already built are not touched: they keep the mark they were built at. What builds units builds them at
   markNow (functions/ca-designs.js).

   A ca1 op (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while Citadel
   Ares 1 is off; the writes are gated again (designWrite, ledgerSeal). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { forcesGate } from './ca-forces.js';
import { designNext, designsLoad, designWrite } from './ca-designs.js';
import { PH_ESC, phModel, savedOf } from './ca-phase.js';
import { phPaid } from './ca-phase-core.js';
import { SEC_CFG, SEC_RES, SEC_WHY, secEntry, secInput, secNext, secPays, secUnitKey, secWhy } from './ca-section-core.js';

export const SEC_OP = 'caSection';
export const isSectionOp = op => op === SEC_OP;
const NATION_FIELDS = ['reg', 'j', 'z'];
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_sec_bad' ? 'invalid-argument' : 'failed-precondition', SEC_WHY[code] || 'That cannot be done.', { code, ...extra });
/* the config keys an upgrade reads: the op refuses (ca_cfg_unset) while one has no value */
export const secKeys = ws => [SEC_CFG.units, SEC_CFG.step, SEC_CFG.cap, ...SEC_RES.map(r => secUnitKey(ws, r))];

/* the upgrade, in the caller's transaction: reads, then writes. cfg {v, vals}. → the answer */
export async function sectionUp(tx, db, { uid, reg, parts, cfg, q, now }) {
  const X = phModel(q.m);
  if (!X) throw refuse('ca_sec_bad');
  const [[nat], designs, heads] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }),
    designsLoad(tx, db, uid),
    ledgerLoad(tx, db, [uid]),
  ]);
  if (!nat || !nat.exists || nat.get('reg') !== reg) throw refuse('ca_sec_nation');
  /* first of all: a payment that paid before is never given back, whatever else is wrong with the request */
  if (q.pay && secPays(designs).includes(q.pay)) throw refuse('ca_sec_spent');
  const D = designs[X.m] || null, why = secWhy(D, q.i);
  if (why) throw refuse(why);
  const next = secNext(cfg.vals, D, X.ws, X.tier, q.i);
  if (!next) throw refuse('ca_sec_unset');
  if (next.mark !== q.mk) throw refuse('ca_sec_stale', { mark: D.mark });
  const paid = Object.keys(next.p).length > 0;
  if (paid && !(q.pay && phPaid(savedOf(nat)[PH_ESC], q.pay, next.p))) throw refuse('ca_sec_unpaid', { price: next.p });
  const rec = designNext(D, q.i, { sb: next.sb, at: now, p: next.p, pay: paid ? q.pay : '', cv: cfg.v });
  designWrite(tx, db, uid, { reg, parts, rec, now });
  ledgerSeal(tx, heads.get(uid), { reg, parts, o: SEC_OP, entries: [secEntry(X.m, q.i, next.lv)], now });
  return { ok: true, m: X.m, i: q.i, lv: next.lv, mark: next.mark, sb: next.sb, price: next.p, design: rec };
}

/* civic({op: 'caSection', m, i, mk, pay}): a section goes a level up (above). auth is the caller's (a test account's
   region is the Reach) */
export async function caSectionOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = secInput(d), X = q && phModel(q.m);
  if (!X) throw refuse('ca_sec_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_sec_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of secKeys(X.ws)) caCfgGet(cfg, k);
  return db.runTransaction(tx => sectionUp(tx, db, { uid, reg, parts, cfg, q, now }));
}

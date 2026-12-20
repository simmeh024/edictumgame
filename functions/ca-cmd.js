/* Commanders with preset ranks: the server's op (#801; docs/ca-commanders.md; ideas 163, 164, 166 and 478 in the private
   design document). The rules are functions/ca-cmd-core.js, which the game runs too.

     civic({op: 'caCmdUp', rv, d}) → {ok: true, rv, id, c: {nm, r, t, m}, rank}

   A nation promotes the commander of one of its divisions. In one transaction the server reads the nation's ledger head,
   its region and its army record (caForces/{uid}); refuses a request drawn from an older revision of the record
   (ca_cmd_stale) and one the rules refuse (cmdWhy: no such division, the top rank, the config's numbers missing, or not
   enough merit yet: days of service in the rank in the region's own time, with training and victories banked). Then it:
     - writes the commander's new rank, from now, with the merit beyond what the rank needed, into the army record, its
       revision one up;
     - seals the promotion in the army ledger: an entry of kind cmd {x: the division, v: the new rank's officer code,
       6 to 9}.
   A promotion is free: merit is its only price. The new rank allows the division one more battalion slot, up to its own
   (functions/ca-div-core.js divSlots).
   It is a ca1 op (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while
   Citadel Ares 1 is off; the writes are gated again (forcesSet, ledgerSeal). */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { regionMs } from './forbidden.js';
import { CMD_CFG, CMD_DAY, CMD_WHY, cmdInput, cmdOf, cmdPromote, cmdRank, cmdWhy } from './ca-cmd-core.js';

export const CMD_OP = 'caCmdUp';
export const CMD_OPS = Object.freeze([CMD_OP]);
export const isCmdOp = op => CMD_OPS.includes(op);
/* the fields of nations/{uid} read: the region alone */
const NATION_FIELDS = ['reg'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_cmd_bad' ? 'invalid-argument' : 'failed-precondition', CMD_WHY[code] || 'That cannot be done.', { code, ...extra });

/* civic({op: 'caCmdUp', rv, d}): the commander of division d promoted (above). auth is the caller's (a test account's
   region is the Reach) */
export async function caCmdOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = cmdInput(d);
  if (!q) throw refuse('ca_cmd_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_cmd_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  caCfgGet(cfg, CMD_CFG.need);
  /* a day of service in the region's own time: a quarter of a day in the Forbidden Reach */
  const day = regionMs(reg, CMD_DAY);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const [[nat], armySnap] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }), tx.get(forcesRef(db, uid))]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_cmd_nation');
    const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0;
    if (q.rv !== rv) throw refuse('ca_cmd_stale', { rv });
    const D = plain(army.div) && plain(army.div[q.d]) ? army.div[q.d] : null;
    if (!D) throw refuse('ca_cmd_none');
    const cur = cmdOf(D, q.d), why = cmdWhy(cfg.vals, cur, now, day);
    if (why) throw refuse(why);
    const c = cmdPromote(cfg.vals, cur, now, day);
    /* the army record written whole, its other fields kept */
    const { v: _v, t: _t, reg: _r, rv: _rv, ...keep } = army;
    forcesSet(tx, db, uid, { reg, parts, data: { ...keep, div: { ...army.div, [q.d]: { ...D, c } }, rv: rv + 1 }, now });
    ledgerSeal(tx, L, { reg, parts, o: CMD_OP, entries: [{ k: 'cmd', x: q.d, v: c.r }], now });
    return { ok: true, rv: rv + 1, id: q.d, c, rank: cmdRank(c.r), sealed: L.head.n };
  });
}

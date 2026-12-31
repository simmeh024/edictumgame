/* Divisions, slots and battalions: the server's ops (#800; docs/ca-divisions.md; ideas 53, 54, 58, 473 and 478 in the
   private design document). The rules are functions/ca-div-core.js, which the game runs too.

   A division is a set of battalion slots at a base. A nation forms one from battalions of the base's reserve, moves
   units between its battalions and the reserve, and disbands it. Every change goes through the server, which:
     - reads, in one transaction, the nation's ledger head, its army record (caForces/{uid}), its bases and its saved
       record's region;
     - holds every count to the ledger (layoutOf: no division can claim a unit the ledger does not hold), and refuses a
       request drawn from an older revision of the record (ca_div_stale);
     - keeps the limits: the divisions each base's level holds (bases.level.divisions), a division's slots (div.slots,
       and no more than its commander's rank allows: the slot rule, #801) and the units a battalion holds (battalion.max,
       by branch); battalions beyond a division's slots wait in its base's reserve (divFit);
     - gives a new division its commander (#801, functions/ca-cmd-core.js cmdNew): a Colonel, named from the division's
       id and never as another of the nation's commanders;
     - writes the record again, its revision one up (caForces/{uid} {div, rs, rv, …}, read by the nation alone);
     - seals the change in the nation's army ledger: an entry of kind div {x: the division, v: form, move or disband,
       m: the model moved}.
   Units are not made or lost here, so the ledger's counts never change: the entry is the change's record.

   The ops, through the civic callable:
     civic({op: 'caDivNew', rv, b, take: [{i, u}]})       a division at base b from reserve battalions i (units u of each)
     civic({op: 'caDivMove', rv, from, to, u})            units u {mark: count} from {d, i} or {b, i} to {d, i}, {d} or {b}
     civic({op: 'caDivDisband', rv, d})                   division d's battalions back to its base's reserve
   → {ok: true, rv, id, army: {div, rs}} or refused with a code (DIV_WHY). Each is registered under ca1 in the gate
   (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the Forbidden Reach while Citadel Ares 1 is
   off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerSeal, ledgerCounts } from './ca-ledger.js';
import { forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { baseLevelOf, LEVEL_CFG } from './ca-base-levels.js';
import { MODELS } from './ca-models.js';
import { DIV_WHY, DIV_BRANCHES, divInput, layoutOf, layoutRecord, divForm, divMove, divDisband, divFit } from './ca-div-core.js';
import { cmdNew, cmdNames } from './ca-cmd-core.js';
import { homesIn } from './ca-siege-core.js';
import { drLeft, drRestMs } from './ca-drill-core.js';
import { rdFast, rdMax, rdNow, rdOf, rdShare, rdStep } from './ca-ready-core.js';
import { rdModsOf } from './ca-ready-mods.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';

export const DIV_PART = 'ca1';
export const DIV_OPS = Object.freeze(['caDivNew', 'caDivMove', 'caDivDisband']);
export const isDivOp = op => DIV_OPS.includes(op);
/* the config's numbers (functions/ca-config.json, part ca1) */
export const DIV_CFG = Object.freeze({ slots: 'div.slots', cap: 'battalion.max' });
/* what each op seals in the ledger (kind div, v) */
const SEAL = Object.freeze({ caDivNew: 'form', caDivMove: 'move', caDivDisband: 'disband' });
/* the fields of nations/{uid} read: the region, and for units moved into a division the saved record, whose laws and research its
   readiness follows (rdModsOf) */
const NATION_FIELDS = ['reg'], NATION_REC = ['reg', 'j', 'z'];

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_div_bad' ? 'invalid-argument' : 'failed-precondition', DIV_WHY[code] || 'That cannot be done.', { code, ...extra });
/* a rule of the core refused it: the same code and words, as the callable's error */
const asHttps = e => (e && typeof e.code === 'string' && Object.prototype.hasOwnProperty.call(DIV_WHY, e.code) ? refuse(e.code, e.extra || {}) : e);

/* the catalogue as the rules read it: each model's branch, tier, role and name */
export const DIV_CAT = Object.freeze(Object.fromEntries(Object.values(MODELS).map(M => [M.id, Object.freeze({ branch: M.branch, tier: M.tier, role: M.role, name: M.name })])));
/* the limits from the config's values (vals) and the nation's bases ([{id, lv}]) */
export function divLimits(vals, bases) {
  const cap = Array.isArray(vals[DIV_CFG.cap]) ? vals[DIV_CFG.cap] : [];
  const divs = {};
  for (const b of bases) { const L = baseLevelOf(vals, Number.isInteger(b.lv) ? b.lv : 1); divs[b.id] = L ? L.divisions : 0; }
  return { cat: DIV_CAT, slots: vals[DIV_CFG.slots], cap: Object.fromEntries(DIV_BRANCHES.map((br, i) => [br, cap[i]])), divs };
}

/* units moved into a division bring the readiness they had: none from a base's reserve (#804), else the points of the division they
   leave. The division's own are shared out over all its units (rdShare), at its grade. was, next: the layouts before and after */
function readyShared(was, next, req, { vals, bases, reg, nat, now }) {
  let rec = {};
  try { const n = JSON.parse(nationText(nat) || '{}'); if (n && typeof n === 'object' && !Array.isArray(n)) rec = n; } catch { rec = {}; }
  const mods = rdModsOf(rec, now), units = d => d.s.reduce((t, s) => t + Object.values(s.u).reduce((a, c) => a + c, 0), 0);
  const at = d => {
    const cur = rdOf(d), m = rdMax(vals, cur.gr, mods), step = rdStep(vals, cur.gr, mods, rdFast(vals, bases.find(b => b.id === d.b)));
    return m === null || step === null ? null : { gr: cur.gr, ...rdNow(cur, m, regionMs(reg, step), now) };
  };
  const to = was.divs[req.to.d], from = req.from.d !== undefined ? was.divs[req.from.d] : null, R = at(to), Q = from ? at(from) : { p: 0 };
  if (!R || !Q || req.from.d === req.to.d) return;
  const p = rdShare(R.p, units(to), Q.p, units(next.divs[req.to.d]) - units(to));
  if (p < R.p) next.divs[req.to.d].rd = { gr: R.gr, p, t: R.t };
}

/* civic({op: caDivNew | caDivMove | caDivDisband, …}): one change to the caller's divisions (above). auth is the
   caller's (a test account's region is the Reach) */
export async function caDivOp(db, auth, op, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  if (!isDivOp(op)) throw refuse('ca_div_bad');
  let req;
  try { req = divInput(op, d); } catch (e) { throw asHttps(e); }
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_div_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of [DIV_CFG.slots, DIV_CFG.cap, LEVEL_CFG.divisions]) caCfgGet(cfg, k);
  /* the resolver imports this module, so its dueAdd is fetched when first needed, and the morale's day with it */
  const [{ dueAdd }, { moraleBegin }] = await Promise.all([import('./ca-resolver.js'), import('./ca-upkeep.js')]);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const [[nat], armySnap, mine] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: op === 'caDivMove' && req.to.d !== undefined ? NATION_REC : NATION_FIELDS }), tx.get(forcesRef(db, uid)), tx.get(db.collection(`caForces/${uid}/bas`))]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_div_nation');
    const army = armySnap.exists ? armySnap.data() : {}, rv = Number.isInteger(army.rv) ? army.rv : 0;
    if (req.rv !== rv) throw refuse('ca_div_stale', { rv });
    const bases = mine.docs.map(s => ({ id: s.id, ...s.data() })).filter(b => b.reg === reg);
    const lim = divLimits(cfg.vals, bases), was = divFit(layoutOf(ledgerCounts(L.head), army, bases), lim);
    let next, id, m = '';
    /* the wait between two drills outlives a division that is disbanded: the next one formed takes it over (#805) */
    let dlx = drLeft(army, op === 'caDivDisband' ? was.divs[req.d] : null);
    if (dlx && dlx + regionMs(reg, drRestMs(cfg.vals)) <= now) dlx = null;
    try {
      if (op === 'caDivNew') {
        id = db.collection('caForces').doc().id;
        next = divForm(was, { b: req.b, take: req.take, id, at: now, c: cmdNew(id, now, cmdNames(was.divs)), ...(dlx ? { dl: { t: dlx } } : {}) }, lim);
      } else if (op === 'caDivMove') {
        const src = req.from.d !== undefined ? (was.divs[req.from.d] || { s: [] }).s[req.from.i] : (was.rs[req.from.b] || [])[req.from.i];
        m = src ? src.m : '';
        next = divMove(was, req, lim);
        if (req.to.d !== undefined) readyShared(was, next, req, { vals: cfg.vals, bases, reg, nat, now });
        id = req.to.d !== undefined ? req.to.d : req.from.d !== undefined ? req.from.d : req.to.b;
      } else {
        /* the room it leaves is for a division that has no base any more (#832) */
        next = homesIn(divDisband(was, req), { lim }).L;
        id = req.d;
      }
    } catch (e) { throw asHttps(e); }
    /* the record written whole: its other fields kept (each base's morale…), the divisions and reserves as held now */
    const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv: _rv, dlx: _x, ...keep } = army;
    const rec = layoutRecord(next);
    /* its bases' morale is worked out day by day from here on (#804) */
    const mo = bases.length ? moraleBegin(tx, db, { uid, reg, parts, army, now, dueAdd }) : {};
    forcesSet(tx, db, uid, { reg, parts, data: { ...keep, ...mo, ...(dlx ? { dlx } : {}), ...rec, rv: rv + 1 }, now });
    ledgerSeal(tx, L, { reg, parts, o: op, entries: [{ k: 'div', x: id, v: SEAL[op], ...(m ? { m } : {}) }], now });
    return { ok: true, rv: rv + 1, id, army: rec, sealed: L.head.n };
  });
}

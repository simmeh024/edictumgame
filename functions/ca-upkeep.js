/* Base morale and desertion: the server's day (#804; docs/ca-upkeep.md; ideas 47, 456 and 465 in the private design document).
   The rules are functions/ca-upkeep-core.js, which the game runs too.

   Upkeep itself is the game's to charge, as everything the stockpile makes and uses is (game/parts/js/2027-01-07-ca-upkeep.js):
   the day's bill comes off what the nation's stock gains, and stands in the half of the save that only its player reads
   (nationp/{uid}, field cup), because an army's size is nobody else's to know. The server reads it there to see how well the army
   is fed, against the bill its own ledger makes (upFed): the army of a nation somebody plays, with no bill in its books, is not fed
   at all.

   Morale is the server's. It is kept in the army record (caForces/{uid}), which the nation alone may read:
     bm  {[base]: 0 to 100}     each base's morale, which strength reads (functions/ca-strength.js)
     mo  {t, nx, due, b?, d?, q?}   its days: the last one (or when they began), when the next one falls due, its due event; b, per
                                base {g: what its life adds up to, p: {food, pay, room, furlough, weary}}; d, the last units to
                                desert: {t, c: {[base]: units}}; q, what the days nobody played it did
                                (functions/ca-quit-core.js quitNote)
   A day is one due event of the nation's (kind morale), 24 hours of the region's own time after the last. It begins with the
   nation's first base (functions/ca-bases.js, functions/ca-muster-day.js), and at the next change to its divisions for a nation
   that had bases before, or whose days stopped (moraleBegin). A nation with no base left has none.

   Desertion takes units out of the ledger for good (kind desert, origin morale), and out of the battalions that held them. It is no
   loss in battle: it counts towards no cap (functions/ca-cap-core.js). It touches only a nation somebody played in the last
   morale.played hours of real time, by its last save, and no base under siege. Computer nations have no days, so no desertion, and
   their bases stay at the morale they were given.

   A nation nobody plays any more (#851; functions/ca-quit-core.js, docs/ca-quit.md): from Quiet on every base's morale goes to
   nothing, whatever its life adds up to; from Neglected on quit.loss of its units desert it a day; and at Dormant, on this very
   day, its army leaves (functions/ca-quit-leave.js), as it does for a nation that slept and was woken since the last day.

   Dark: every write is gated (dueAdd, forcesSet, ledgerSeal), so nothing runs in a real region while Citadel Ares 1 is off. */
import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { forcesSet } from './ca-forces.js';
import { ledgerCounts, ledgerSeal } from './ca-ledger.js';
import { DIV_CAT, divLimits } from './ca-divisions.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { armySoldiers, crewOf } from './ca-crew-core.js';
import { bldEffects } from './ca-bld-core.js';
import { BASE_UP_DUE } from './ca-base-levels.js';
import { armyKey, armyLoad } from './ca-march-due.js';
import { WAR_COL } from './ca-war-core.js';
import { quitAt, quitNote, quitShare, quitSlept } from './ca-quit-core.js';
import { quitLoad } from './ca-quit.js';
import { leaveLoad, leaveRun } from './ca-quit-leave.js';
import { lvOf, lvOn } from './ca-leave-core.js';
import { MO_CFG, cupOf, moDesert, moNow, moParts, moReady, moStep, moTarget, payShare, upBill, upFed, upReady } from './ca-upkeep-core.js';

/* the due event's kind, and the ledger's origin for what it seals */
export const MORALE_KIND = 'morale';
/* the field of a nation's own half with its bill */
export const CUP_FIELD = 'cup';
const DAY = 864e5, HOUR = 36e5, SEAL_MAX = 100;

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const refuse = () => new HttpsError('failed-precondition', 'That day has passed already.', { code: 'ca_mo_due' });
const parse = t => { try { const x = JSON.parse(t); return plain(x) ? x : {}; } catch { return {}; } };
/* at war with a computer nation, by the saved record: its war's start is later than any peace or surrender */
const npcWar = (rec, x) => { const at = (k, f) => { const v = plain(rec[k]) ? rec[k][x] : 0, t = f && plain(v) ? v[f] : v; return fin(t) ? t : 0; }; return x.startsWith('npc-') && at('wars', 't') > Math.max(at('peace'), at('surr')); };
const recOf = s => (s && s.exists ? parse(nationText(s) || '') : {});
/* a day of the region's own time, in real milliseconds */
export const moraleDay = reg => regionMs(reg, DAY);
/* where in its first day a nation's falls, 0 to 1: the same for a nation always, spread over all of them, so that a region mustered
   in one minute does not have all its days at once */
export const moraleSpread = uid => createHash('sha256').update('morale:' + uid).digest().readUInt16BE(0) / 65536;
/* its days are running: the next one is not more than a day late (one that was lost begins again) */
export const moraleRuns = (army, reg, now) => plain(army) && plain(army.mo) && typeof army.mo.due === 'string' && fin(army.mo.nx) && army.mo.nx > now - moraleDay(reg);

/* a nation's days begun, in the caller's transaction and with its writes, unless they run already or it is a computer nation.
   → what the caller writes into the army record with its own change: {mo}, or {} */
export function moraleBegin(w, db, { uid, reg, parts, army, now, dueAdd }) {
  if (uid.startsWith('npc-') || moraleRuns(army, reg, now)) return {};
  const nx = now + Math.round(moraleDay(reg) * (0.5 + moraleSpread(uid) / 2)), was = plain(army) && plain(army.mo) ? army.mo : {};
  return { mo: { ...(plain(was.b) ? { b: was.b } : {}), ...(plain(was.d) ? { d: was.d } : {}), t: now, nx, due: dueAdd(w, db, { reg, parts, k: MORALE_KIND, at: nx, dep: now, u: uid, now }) } };
}

/* one day of a nation's bases, worked out: {bm, b, L, gone}. A: its army record; L: its layout, held to the ledger; bases: [{id, …}];
   rec: its saved record; cup: its bill as saved; war: it is at war; played: somebody played it lately; quit: the stage it has
   faded to */
export function moraleDayOf({ vals, A, L, bases, rec, cup, war, played, quit = 'active', now }) {
  const M = armySoldiers(vals, DIV_CAT, L, now), bill = upReady(vals) ? upBill(vals, DIV_CAT, x => crewOf(vals, x), L) : null;
  /* while nobody plays, by the books they left: an army mustered or built since then has no bill, and that is nobody's doing */
  const own = cupOf(cup), fed = !bill ? 1 : played ? upFed(cup, bill.food) : own ? own.q : 1, pay = payShare(rec.budget), weary = fin(rec.wwy) ? rec.wwy : 0, bm = {}, b = {}, gone = {};
  /* nobody plays it: another share leaves, or none, whatever the morale */
  const Q = quitAt(quit), share = Q.floor ? quitShare(vals, quit) : null;
  let N = L;
  for (const x of bases) {
    const p = moParts(vals, { fed, pay, soldiers: M.bases[x.id] ? M.bases[x.id].soldiers : 0, room: bldEffects(vals, x).room, war, weary }), g = Q.floor ? 0 : moTarget(vals, p);
    bm[x.id] = moStep(vals, moNow(vals, A.bm, x.id), g);
    b[x.id] = { g, p };
    if ((share === null ? !played : !(share > 0)) || plain(x.sg)) continue;
    const D = moDesert(vals, N, x.id, bm[x.id], share);
    if (D.gone.length) { N = D.L; gone[x.id] = D.gone; }
  }
  return { bm, b, L: N, gone };
}

/* the due event's handler (functions/ca-resolver.js RES_KINDS.morale). It shares the nation's ledger head, bases and army record with
   the run's other handlers (ctx.state), so a battle and a day in one run follow each other */
export const MORALE_DUE = Object.freeze({
  n: 'a day of base morale',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u)) throw refuse();
    /* the loader of the bases asks for a base's id, and a day is all of them */
    const { db, reg } = ctx, S = await BASE_UP_DUE.load(tx, { ...ev, x: MORALE_KIND }, ctx);
    await armyLoad(tx, ctx, ev.u);
    const A = ctx.state.get(armyKey(ev.u));
    if (!plain(A) || !plain(A.mo) || A.mo.due !== ev.id) return { S };
    const wars = f => tx.get(db.collection(WAR_COL).where(f, '==', ev.u).where('st', '==', 'war').limit(20));
    const [[nat, own], a, d] = await Promise.all([tx.getAll(db.doc('nations/' + ev.u), db.doc('nationp/' + ev.u)), wars('a'), wars('d')]);
    const rec = nat.exists && nat.get('reg') === reg ? recOf(nat) : null, ts = nat.exists ? nat.get('ts') : null, quit = await quitLoad(tx, ctx, ev.u, nat);
    /* asleep, or woken since the last day: its army leaves */
    const before = !rec ? 0 : quitAt(quit).gone ? Infinity : quitSlept(rec, A.mo.t) ? rec.dorm[rec.dorm.length - 1].b : 0;
    return { S, rec, quit, before, L: before ? await leaveLoad(tx, ctx, ev.u, [...a.docs, ...d.docs].map(s => s.data())) : null, cup: recOf(own)[CUP_FIELD], last: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : nat.exists && nat.updateTime ? nat.updateTime.toMillis() : 0,
      war: [...a.docs, ...d.docs].some(s => s.get('reg') === reg) || !!rec && Object.keys(plain(rec.wars) ? rec.wars : {}).some(x => npcWar(rec, x)) };
  },
  run(tx, ev, { S, rec, quit, before, L, cup, last, war }, ctx) {
    const { db, reg, parts, now } = ctx, A = ctx.state.get(armyKey(ev.u)), vals = ctx.state.get('cfg').vals;
    if (!plain(A) || !plain(A.mo) || A.mo.due !== ev.id) throw refuse();
    const bases = [...S.bases].map(([id, b]) => ({ ...b, id })).filter(b => b.reg === reg), { v: _v, t: _t, reg: _r, rv, mo, ...keep } = A;
    const write = rec1 => {
      const data = { ...rec1, rv: (Number.isInteger(rv) ? rv : 0) + 1 };
      forcesSet(tx, db, ev.u, { reg, parts, data, now });
      ctx.state.set(armyKey(ev.u), { ...data, v: 1, t: now, reg });
    };
    /* no base, or no nation here any more: its days are over, until it founds one */
    if (!bases.length || !rec) { write(keep); return { off: true }; }
    if (L) {
      /* days: a base founded since it woke has its own */
      return { left: leaveRun(tx, ctx, ev.u, { S, L, before, days: () => moraleBegin(tx, db, { uid: ev.u, reg, parts, army: null, now, dueAdd: (w, _db, e) => ctx.add(w, e) }) }) };
    }
    const day = moraleDay(reg), nx = Math.max(ev.at + day, now + Math.round(day / 2)), next = { t: now, nx, due: ctx.add(tx, { k: MORALE_KIND, at: nx, dep: now, u: ev.u }) };
    /* a number not set yet, or the nation is on leave (#852): the day passes, and nothing changes */
    if (!moReady(vals) || lvOn(lvOf(A), now)) { write({ ...keep, mo: { ...mo, ...next } }); return { off: true }; }
    const L0 = divFit(layoutOf(ledgerCounts(S.L.head), A, bases), divLimits(vals, bases));
    const D = moraleDayOf({ vals, A, L: L0, bases, rec, cup, war, played: now - last <= vals[MO_CFG.played] * HOUR, quit, now });
    const entries = Object.values(D.gone).flat().map(x => ({ k: 'desert', ...x }));
    for (let i = 0; i < entries.length; i += SEAL_MAX) ledgerSeal(tx, S.L, { reg, parts, o: MORALE_KIND, entries: entries.slice(i, i + SEAL_MAX), now });
    const left = Object.fromEntries(Object.entries(D.gone).map(([b, l]) => [b, l.reduce((t, x) => t + x.c, 0)]));
    const { div: _d, rs: _s, ...rest } = keep, was = plain(keep.bm) ? keep.bm : {};
    const d = entries.length ? { d: { t: now, c: left } } : plain(mo.d) ? { d: mo.d } : {};
    const q = quitNote(mo.q, { stage: quit, gone: Object.values(left).reduce((t, c) => t + c, 0), now, day });
    write({ ...(entries.length ? { ...rest, ...layoutRecord(D.L) } : keep), bm: D.bm, mo: { ...next, b: D.b, ...d, ...(q ? { q } : {}) } });
    /* its Military Power title is worked out again after the run, when it may have changed */
    if (ctx.pw && (entries.length || bases.some(b => was[b.id] !== D.bm[b.id]))) ctx.pw.add(ev.u);
    return { n: bases.length, ...(quit === 'active' ? {} : { quit }), ...(entries.length ? { left } : {}) };
  },
});

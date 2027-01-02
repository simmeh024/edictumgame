/* Asking for passage: what the two nations do about it (#927; docs/ca-passage.md). The rules are functions/ca-ask-core.js; how it is
   kept, and how it ends, functions/ca-ask-due.js; the march on that land functions/ca-pass.js and ca-march.js.

     civic({op: 'caAsk', a, d, …}) → {ok, ask: the caller's own copy of it, dup?, n?: the allies told}
       One act of the caller's about passage with nation d (ASK_ACTS, askInput):
         ask   its armies want to go over these hexes of d's land (hx), for n hours, and it offers something (r, set aside in its
               saved record under the id pay, as a base's price is) or promises something (vow); tg: the nation it goes against
         back  it takes the request back
         yes, no   d, the host, lets them, or does not
         tell  the host tells its allies (to), whatever it answered
         end   the host calls the passage off: it ends after six hours' notice
       In one transaction the pair's document, the limits of the one that asks and, for a request, both nations' records, their
       alliances and their war are read, the act judged, and both copies written. Then the other side is told: a push, and a letter
       to a player who takes war letters. An act sent twice is answered with the request as it stands (dup).
       Nothing of it is public: what nobody was told, nobody reads.
       A computer nation of the Forbidden Reach lets every army through at once: asking can be tried there alone.

   It is a ca1 op of the lever group cb (functions/ca-gate.js): refused (ca_off, ca_lever) where either is off. */
import { randomBytes } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { CA_REG, caParts, caPause, caRegionOf } from './ca-gate.js';
import { CA_FORCES, forceRef, forcesGate, forcesRef, forcesSet } from './ca-forces.js';
import { NATION_FIELDS, foeSaved, savedOf } from './ca-march-due.js';
import { BASE_ESC, basePaid } from './ca-bases.js';
import { basePays } from './ca-base-levels.js';
import { armyPays } from './ca-siege-core.js';
import { ALERT_PAYS } from './ca-plan-core.js';
import { peaceLay } from './ca-war-core.js';
import { spanWord, warRead } from './ca-war-due.js';
import { seatsIn } from './ca-pass.js';
import { gridOf } from './ca-fight.js';
import { regionMs } from './forbidden.js';
import { NPC } from './alliances.js';
import { warOf } from './war-rules.js';
import { ASK_KIND, ASK_LIMITS, ASK_RULES, ASK_WHY, askAgain, askBack, askDay, askInput, askNew, askNo, askNotice, askPair, askSent, askTell, askTip, askTipId, askTwice, askView, askWhy, askYes } from './ca-ask-core.js';
import { askPut, askReads, askRef } from './ca-ask-due.js';

export const ASK_OP = 'caAsk';
export const isAskOp = op => op === ASK_OP;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const isNpc = id => id.startsWith('npc-');
const text = v => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_ask_bad' ? 'invalid-argument' : 'failed-precondition', ASK_WHY[code], { code, ...extra });
/* letters and digits alone: a payment's id is made of it (functions/ca-ask-core.js pays) */
const newId = () => { let s = ''; while (s.length < 20) s += randomBytes(24).toString('base64').replace(/[^A-Za-z0-9]/g, ''); return s.slice(0, 20); };

/* are nations a and b at war with each other. recA: a's saved record; snap: b's document */
async function atWar(tx, db, { reg, parts, a, recA, b, snap, now }) {
  const P = peaceLay(await warRead(tx, db, reg, a, b, parts), a, recA, b, foeSaved(snap, b, reg, recA, a), now), w = P.them ? warOf(P.mine, a, P.them, b, now) : null;
  return !!w && !w.surr;
}
/* one act of nation uid's in the caller's transaction: reads, then writes. q: askInput's. → {ok, ask, dup?, A: the pair's own document,
   told?: the allies this told} */
export async function askAct(tx, db, { uid, reg, parts, q, now = Date.now(), dueAdd, dueDrop, id = newId() }) {
  const ms = x => regionMs(reg, x), ref = askRef(db, askPair(uid, q.d)), lim = forceRef(db, uid, ASK_KIND, ASK_LIMITS);
  const [s, ls] = await Promise.all([tx.get(ref), q.a === 'ask' && askReads(uid) ? tx.get(lim) : null]);
  /* old: what the two had in another region, before they moved: what it still has to pay out goes on, and it is over first */
  const old = s.exists && s.get('reg') !== reg ? s.data() : null, A = s.exists && !old ? s.data() : null, L = ls && ls.exists && ls.get('reg') === reg ? ls.data() : null;
  const done = (B, more = {}) => ({ ok: true, ask: askView(B, uid, ms), A: B, ...more });
  if (askTwice(A, uid, q)) return done(A, { dup: true });
  const why = q.a === 'ask' && old && (old.st === 'ask' || old.st === 'yes') ? 'ca_ask_open' : askWhy(A, L, uid, q, now, ms);
  if (why) throw refuse(why, why === 'ca_ask_again' ? { until: askAgain(A, uid, now, ms) } : why === 'ca_ask_day' ? { until: askDay(L, now, ms) } : {});
  /* only what the act is about is read: who the two are, and for a request what it is paid with */
  const ask = q.a === 'ask', seats = ask || q.a === 'yes' ? [uid, q.d] : q.a === 'tell' ? [uid, ...q.to] : [];
  const ids = ask || q.a === 'yes' ? [uid, q.d, ...(q.tg ? [q.tg] : [])] : q.a === 'tell' ? q.to : [];
  const [ss, ns, as, bq] = await Promise.all([
    seats.length ? tx.getAll(...seats.map(u => db.doc('allyOf/' + u))) : [],
    ids.length ? tx.getAll(...ids.map(u => db.doc('nations/' + u)), { fieldMask: [...NATION_FIELDS] }) : [],
    ask ? tx.get(forcesRef(db, uid)) : null,
    ask && q.pay ? tx.get(db.collection(`${CA_FORCES}/${uid}/bas`)) : null,
  ]);
  const [mine, ...theirs] = ss.map(x => seatsIn(x.exists ? x.data() : null)), kin = l => (l || []).some(a => mine.includes(a));
  const here = x => x.exists && x.get('reg') === reg;
  let B = null, told = null, keep = null;
  if (ask || q.a === 'yes') {
    if (isNpc(uid) ? false : !here(ns[0])) throw refuse('ca_ask_nation');
    if (isNpc(q.d) ? !(NPC.has(q.d) && NPC.get(q.d).reg === reg) : !here(ns[1])) throw refuse('ca_ask_who');
    if (ask && kin(theirs[0])) throw refuse('ca_ask_friend');
    /* a computer nation's war stands in the other's record */
    const [a, b, an, bn] = isNpc(uid) ? [q.d, uid, ns[1], ns[0]] : [uid, q.d, ns[0], ns[1]], rec = savedOf(an) || {};
    if (await atWar(tx, db, { reg, parts, a, recA: rec, b, snap: bn, now })) throw refuse('ca_ask_war');
    if (ask) {
      const grid = gridOf(reg), army = as.exists && as.get('reg') === reg ? as.data() : {}, name = (u, x) => (isNpc(u) ? text(NPC.get(u) && NPC.get(u).name) || 'A computer nation' : text((savedOf(x) || {}).name) || 'A nation');
      if (!grid || q.hx.some(c => c >= grid.cols * grid.rows)) throw refuse('ca_ask_bad');
      if (!isNpc(uid) && !Object.keys(plain(army.div) ? army.div : {}).length) throw refuse('ca_ask_army');
      if (q.tg && !(await atWar(tx, db, { reg, parts, a, recA: rec, b: q.tg, snap: ns[2], now }))) throw refuse('ca_ask_target');
      if (q.pay) {
        if (armyPays(army).includes(q.pay) || bq.docs.some(x => basePays(x.data()).includes(q.pay))) throw refuse('ca_ask_spent');
        if (!basePaid(rec[BASE_ESC], q.pay, q.r)) throw refuse('ca_ask_unpaid');
        /* the payment is kept with the army's own, so that it pays for nothing else; no division changed, so its revision stays */
        const { v: _v, t: _t, reg: _r, rv, ...rest } = army;
        keep = { ...rest, alp: [...(Array.isArray(rest.alp) ? rest.alp : []), q.pay].slice(-ALERT_PAYS), rv: Number.isInteger(rv) ? rv : 0 };
      }
      B = askNew(A || (old && { py: old.py }), q, { reg, i: id, u: uid, un: name(uid, ns[0]), h: q.d, hn: name(q.d, ns[1]), ...(q.tg ? { tn: name(q.tg, ns[2]) } : {}) }, now, ms);
    } else B = askYes(A, now, ms);
  } else if (q.a === 'tell') {
    told = q.to.filter((u, i) => u !== uid && u !== A.u && !(plain(A.tl) && u in A.tl) && !isNpc(u) && kin(theirs[i]) && here(ns[i]));
    if (!told.length) throw refuse('ca_ask_ally');
    B = askTell(A, told, now);
  } else B = (q.a === 'back' ? askBack : q.a === 'no' ? askNo : (X, t) => askNotice(X, t, ms))(A, now);
  /* what ends it by itself: its time to answer, or the time of the passage */
  if (q.a !== 'tell') {
    const { due, pu, ...rest } = B, live = B.st === 'ask' || B.st === 'yes';
    if (A && A.due) dueDrop(tx, db, A.due);
    B = { ...rest, ...(live ? { due: dueAdd(tx, db, { reg, parts, k: ASK_KIND, at: B.x, dep: now, u: B.u, d: { p: B.p }, now }) } : {}) };
  }
  askPut(tx, db, B, { reg, parts, now });
  if (keep) forcesSet(tx, db, uid, { reg, parts, data: keep, now });
  if (ask && askReads(uid)) forcesSet(tx, db, uid, { reg, parts, kind: ASK_KIND, id: ASK_LIMITS, data: { sn: [...askSent(L, now, ms), now], exp: Timestamp.fromMillis(now + ASK_RULES.keep * 86400000) }, now });
  for (const u of told || []) if (askReads(u)) forcesSet(tx, db, u, { reg, parts, kind: ASK_KIND, id: askTipId(B), data: { ...askTip(B, now), exp: Timestamp.fromMillis(now + ASK_RULES.keep * 86400000) }, now });
  return done(B, told ? { told } : {});
}

/* the Forbidden Reach's scenario "Ask me for passage" (functions/fr-scenario.js): computer nation x asks nation uid to let its armies
   over some hexes of its land (hx, which the page names), for a day, against promise. → {i, x: until when, again?}, or {why, say} */
export async function askFromNpc(tx, db, { x, uid, reg, parts, hx, now, dueAdd, dueDrop }) {
  const q = askInput({ a: 'ask', d: uid, hx, n: 24, r: {}, vow: 'pass' });
  if (!q) return { why: 'fr_scen_ask', say: 'Your nation has no land that an army could go over.' };
  try {
    const r = await askAct(tx, db, { uid: x.id, reg, parts, q, now, dueAdd, dueDrop });
    return { i: r.A.i, x: r.A.x, ...(r.dup ? { again: true } : {}) };
  } catch (e) {
    const c = e && e.details && e.details.code;
    if (!c || !(c in ASK_WHY)) throw e;
    return { why: 'fr_scen_ask', say: { ca_ask_open: `There is a request or a passage between ${x.name} and you already.`, ca_ask_again: `You refused ${x.name} lately, so it does not ask again yet. Choose another computer nation.`, ca_ask_war: `You are at war with ${x.name}. Choose another computer nation.` }[c] || ASK_WHY[c] };
  }
}

/* the push message and the letter to the other side. left: how long it stands */
const hexes = n => (n === 1 ? 'one hex' : `${n} hexes`);
export function askWords(A, a, now) {
  const left = spanWord(A.x - now);
  if (a === 'ask') return { title: `${A.un} asks to cross your land`, body: `Its armies want to go over ${hexes(A.hx.length)} of yours, for ${A.n === 1 ? 'an hour' : `${A.n} hours`}. Only the two of you know. Answer within ${left}.` };
  if (a === 'back') return { title: `${A.un} takes its request back`, body: 'It does not ask to cross your land any more.' };
  if (a === 'yes') return { title: `${A.hn} lets your armies through`, body: `You may go over ${hexes(A.hx.length)} of its land for ${left}. Be off it by then.` };
  if (a === 'no') return { title: `${A.hn} does not let your armies through`, body: `You can ask it again in ${ASK_RULES.again} days.` };
  return { title: `${A.hn} calls your passage off`, body: `Its land closes to your armies in ${left}. A division still on it then goes to the nearest hex it may stand on.` };
}
export const askTipWords = A => ({ title: `${A.hn} tells you something in confidence`, body: `${A.un} asked to march over ${hexes(A.hx.length)} of its land${A.tg ? `, against ${A.tg.n}` : ''}. Nothing public says so.` });
/* best effort: the game shows it anyway */
async function askSay(db, to, by, W) {
  if (isNpc(to)) return;
  try { const { warWord } = await import('./letters.js'); await warWord(db, to, 'casans', { by, ...W, lead: 'Passage' }); } catch (e) { console.warn('ca-ask word', String(e && e.message).slice(0, 200)); }
}

/* civic({op: 'caAsk', …}) (above). auth, able: as caCasusOp's (functions/ca-casus.js) */
export async function caAskOp(db, auth, d, able, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = askInput(d);
  if (!q || q.d === uid) throw refuse('ca_ask_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_ask_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  /* in a pause of the region's wars every clock of it stands still (#846) */
  const halt = await caPause(db, reg, now);
  if (halt) throw refuse('ca_ask_pause', { until: halt.x });
  const npc = isNpc(q.d);
  if (npc && reg !== CA_REG) throw refuse('ca_ask_npc');
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  const act = (who, x) => db.runTransaction(async tx => { if (who === uid) await able(tx, { linked: false }); return askAct(tx, db, { uid: who, reg, parts, q: x, now, dueAdd, dueDrop }); });
  let r = await act(uid, q);
  const A = r.A;
  if (!r.dup) {
    if (q.a === 'tell') await Promise.all(r.told.map(u => askSay(db, u, A.hn, askTipWords(A))));
    else await askSay(db, q.d, uid === A.u ? A.un : A.hn, askWords(A, q.a, now));
  }
  /* a computer nation answers at once: it lets every army through */
  if (npc && q.a === 'ask' && !r.dup) { await act(q.d, { a: 'yes', d: uid, i: A.i }); const s = await askRef(db, A.p).get(); r = { ...r, ask: askView(s.data(), uid, x => regionMs(reg, x)) }; }
  return { ok: true, ask: r.ask, ...(r.dup ? { dup: true } : {}), ...(r.told ? { n: r.told.length } : {}) };
}

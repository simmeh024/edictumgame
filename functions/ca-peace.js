/* Peace by a card, the server's half (#848; docs/ca-cards.md; ideas 403 and 446 in the private design document). The rules are
   functions/ca-peace-core.js; how a war ends by it functions/ca-war-due.js peaceMade.

     civic({op: 'caPeace', d, a, g?, k?, cv?, t?}) → {ok, war, dup?}
       One act of the caller's about the war with nation d: a 'offer' (g the hexes it hands over itself, k those it asks for, cv the
       map's version they are numbered by), 'take' or 'off' (the offer made at t; off refuses the other side's, or takes back its
       own). In one transaction the war is read, the act judged (peaceWhy) and written on it. A side sends as many cards as
       functions/ca-card-core.js lets it, and every offer of its own takes the place of the one that stood, whoever made that.
       One taken ends the war there and then: a peace by agreement, sealed in both armies' ledgers, with its truce, its channel
       closed, and one land deal for what it hands over, so it is carried out once however often the answer is sent (dup). Then the
       other side is told: a push, and a letter to a player who takes war letters.
       A computer nation of the Forbidden Reach takes every offer that asks it for no land: one can be tried there alone.

     peaceKept, peaceBroken: the land deal's own steps (functions/land.js ldCede, ldFail), in their transactions. Not handed over,
       the truce falls, as it does when demands were accepted and not carried out (functions/ca-casus-settle.js).

   It is a ca1 op of the lever group cb (functions/ca-gate.js): refused (ca_off, ca_lever) where either is off. A war the server
   does not keep, or one where Citadel Ares is off, is ended through the two records as it always was. */
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_REG, caOn, caParts, caRegionOf } from './ca-gate.js';
import { forcesGate } from './ca-forces.js';
import { ledgerLoad } from './ca-ledger.js';
import { regionMs } from './forbidden.js';
import { NPC } from './alliances.js';
import { partyTo, promised } from './land.js';
import { savedOf } from './ca-march-due.js';
import { num, peaceWaitMs } from './war-rules.js';
import { chanEnd, chanLeave, chanSay, chanWith } from './ca-chan.js';
import { CARD_SPAN, cardSent, cardWait } from './ca-card-core.js';
import { WAR_COL, warBroken } from './ca-war-core.js';
import { peaceMade, spanWord, warDue, warRead, warSet } from './ca-war-due.js';
import { PEACE_ASK, PEACE_WHY, peaceAgain, peaceAsks, peaceInput, peaceOff, peaceOffered, peaceWhy } from './ca-peace-core.js';

export const PEACE_OP = 'caPeace';
export const isPeaceOp = op => op === PEACE_OP;
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const isNpc = id => id.startsWith('npc-');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_pc_bad' ? 'invalid-argument' : 'failed-precondition', PEACE_WHY[code], { code, ...extra });
/* how long the nation that owes the answer has: whoever asks is at its desk. A computer nation has no such wait */
const waitOf = W => (W && (isNpc(W.a) || isNpc(W.d)) ? Infinity : peaceWaitMs('active'));

/* one act of nation uid's, in the caller's transaction: reads, then writes. q: peaceInput's. → {ok, war, dup?, own?: its own offer
   taken back} */
export async function peaceAct(tx, db, { uid, reg, parts, q, now = Date.now(), dueAdd, dueDrop }) {
  const W = await warRead(tx, db, reg, uid, q.d, parts), span = regionMs(reg, CARD_SPAN), offer = q.a === 'offer', take = q.a === 'take';
  if (W && peaceAgain(W, uid, q, now)) return { ok: true, dup: true, war: W };
  const why = peaceWhy(W, uid, q, now, waitOf(W));
  if (why) throw refuse(why);
  if (offer && q.k.length && isNpc(q.d)) throw refuse('ca_pc_npc');
  const until = offer ? cardWait(W, uid, now, span) : 0;
  if (until) throw refuse('ca_pc_many', { until });
  /* no hex of either goes twice: neither in an offer nor, since then, before it is taken */
  const po = W.po || {}, gives = offer ? [[uid, q.g]] : take ? [[po.u, po.g || []], [uid, po.k || []]] : [];
  for (const [u, cells] of gives) if (cells.length && !isNpc(u)) { const p = promised(await partyTo(tx, db, u), u, now); if (cells.some(c => p.has(c))) throw refuse('ca_pc_twice'); }
  const add = e => dueAdd(tx, db, { reg, parts, now, ...e }), drop = id => dueDrop(tx, db, id), o = { reg, parts, now };

  if (take) {
    const ids = [W.a, W.d].filter(x => !isNpc(x)), recs = await tx.getAll(...ids.map(x => db.doc('nations/' + x)));
    const f = Object.fromEntries(recs.map((s, i) => [ids[i], s.exists ? num(savedOf(s).founded) : 0]).filter(([, t]) => t > 0));
    /* the wars of allies one of the two had joined with this one (#847) */
    const joined = await Promise.all(chanWith(W).map(x => warRead(tx, db, reg, ...x.p, parts))), heads = await ledgerLoad(tx, db, ids);
    const n = peaceMade(tx, db, W, { ...o, ok: uid, f, t: now, heads, o: PEACE_OP, add, drop });
    warSet(tx, db, n, now);
    chanEnd(tx, db, W, { how: 'terms', at: now, ...o });
    chanLeave(tx, db, W, joined, { at: now, ...o });
    return { ok: true, war: { ...n, v: 1, t: now } };
  }
  let n = offer ? cardSent(peaceOffered(W, uid, q, now, regionMs(reg, PEACE_ASK * 3600000)), uid, now, span) : peaceOff(W, uid, now);
  /* one that takes effect by itself: the war is looked at at once, and then when that is (functions/ca-war-due.js WAR_DUE) */
  if (offer && !q.k.length && !isNpc(q.d) && !isNpc(uid)) n = warDue(n, now, now, add, drop);
  warSet(tx, db, n, now);
  /* the two nations' war channel says it (#847), but for an offer taken back */
  const own = !offer && W.po.u === uid;
  if (!own) chanSay(tx, db, W, offer ? 'pco' : 'pcr', { by: uid, ...(offer ? { g: q.g.length, q: q.k.length } : {}) }, o);
  return { ok: true, war: { ...n, v: 1, t: now }, ...(own ? { own } : {}) };
}

/* the Forbidden Reach's scenario "Offer me peace" (functions/fr-scenario.js): computer nation x offers nation uid peace, each side
   keeping the land it holds. → {again?}, or {why, say} */
export async function peaceFromNpc(tx, db, { x, uid, reg, parts, now }) {
  const W = await warRead(tx, db, reg, uid, x.id, parts), q = { d: uid, a: 'offer', g: [], k: [], cv: 0 }, why = peaceWhy(W, x.id, q, now, Infinity);
  if (why) return { why: 'fr_scen_peace', say: `There is no war between ${x.name} and you that a card can end. Press “Go to war with me while I was away” first, with a computer nation you are not at war with.` };
  if (peaceAgain(W, x.id, q, now)) return { again: true };
  warSet(tx, db, peaceOffered(W, x.id, q, now, 0), now);
  chanSay(tx, db, W, 'pco', { by: x.id, g: 0, q: 0 }, { reg, parts, now });
  return {};
}

const hexes = n => `${n} ${n === 1 ? 'hex' : 'hexes'}`;
/* what an offer hands over, to the side that reads it: g the offerer's hexes, k the reader's */
export const peaceTerms = (g, k) => (!g && !k ? 'Each side keeps the land it holds.' : `${[g ? `It hands you ${hexes(g)}` : '', k ? `${g ? 'you' : 'You'} hand it ${hexes(k)}` : ''].filter(Boolean).join(', and ')}. Each side keeps the rest of the land it holds.`);
/* the push message and the letter to the other side */
export function peaceSay(W, uid, a, now) {
  const by = (uid === W.a ? W.an : W.dn) || 'The other side', x = a === 'take' ? W.pc : W.po || {}, g = (x.g || []).length, k = (x.k || []).length;
  if (a === 'offer') return { title: `${by} offers you peace`, body: `${peaceTerms(g, k)} ${peaceAsks(x) ? `You can take it within ${spanWord(x.x - now)}, on its page.` : `Answer on its page. Left unanswered, the peace takes effect by itself within ${spanWord(peaceWaitMs('active'))}.`}` };
  if (a === 'take') return { title: `${by} takes your offer of peace`, body: `The war is over.${g || k ? ` ${g ? `You hand over ${hexes(g)}${k ? `, and it hands you ${hexes(k)}` : ''}` : `It hands you ${hexes(k)}`}: your games do that by themselves. Open yours within three days.` : ''} A truce holds for ${spanWord(W.T.r)}.` };
  return { title: `${by} refuses your offer of peace`, body: 'The war goes on as it was.' };
}
/* best effort: the game shows it anyway */
async function peaceTell(db, W, uid, a, now) {
  const to = uid === W.a ? W.d : W.a;
  if (isNpc(to)) return;
  try { const { warWord } = await import('./letters.js'); await warWord(db, to, 'casans', { by: uid === W.a ? W.an : W.dn, ...peaceSay(W, uid, a, now), lead: a === 'take' ? 'A sealed peace' : 'An offer of peace' }); } catch (e) { console.warn('ca-peace word', to, String(e && e.message).slice(0, 200)); }
}

/* civic({op: 'caPeace', …}) (above). auth, able: as caCasusOp's (functions/ca-casus.js); now: when the request came in. A nation that
   is only a guest, or hidden while under moderation, may offer and take one: nobody is kept from a peace */
export async function caPeaceOp(db, auth, d, able, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = peaceInput(d);
  if (!q || q.d === uid) throw refuse('ca_pc_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_pc_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const npc = isNpc(q.d);
  if (npc && !(NPC.has(q.d) && NPC.get(q.d).reg === reg && reg === CA_REG)) throw refuse('ca_pc_war');
  const { dueAdd, dueDrop, resolveRegion } = await import('./ca-resolver.js');
  const act = (who, x) => db.runTransaction(async tx => { if (who === uid) await able(tx, { linked: false, hidden: true }); return peaceAct(tx, db, { uid: who, reg, parts, q: x, now, dueAdd, dueDrop }); });
  let r = await act(uid, q);
  /* its own offer taken back is no news to the other side */
  if (!r.dup && !r.own) await peaceTell(db, r.war, uid, q.a, now);
  if (npc && q.a === 'offer' && r.war.po) r = await act(q.d, { d: uid, a: 'take', t: r.war.po.at });
  /* carried out in the field at once: the tick does it within a minute otherwise */
  if (r.war.st === 'peace' && !r.dup) try { await resolveRegion(db, reg, { by: 'u:' + uid }); } catch (e) { console.warn('ca-peace resolve', reg, String(e && e.message).slice(0, 200)); }
  return { ok: true, war: r.war, ...(r.dup ? { dup: true } : {}) };
}

/* ── its land deal's own steps, in the transactions of functions/land.js: the reads, then a function that writes ── */
const nothing = () => {};
async function ofDeal(tx, db, id, D) {
  if (typeof D.pw !== 'string' || !/^[A-Za-z0-9_~-]{3,257}$/.test(D.pw)) return null;
  const s = await tx.get(db.doc(WAR_COL + '/' + D.pw)), W = s.exists ? s.data() : null;
  return W && W.st === 'peace' && W.pc && W.pc.l === id && !W.pc.lk && caOn(W.reg, 'ca1', await caParts(db)) ? W : null;
}
/* handed over by whoever had to: noted on the peace */
export async function peaceKept(tx, db, id, D, now) {
  const W = await ofDeal(tx, db, id, D);
  return W ? () => warSet(tx, db, { ...W, pc: { ...W.pc, lk: now } }, now) : nothing;
}
/* called off: the truce falls */
export async function peaceBroken(tx, db, id, D, now) {
  const W = await ofDeal(tx, db, id, D);
  return W && !(W.tu <= now) ? () => warSet(tx, db, { ...W, ...warBroken(now) }, now) : nothing;
}

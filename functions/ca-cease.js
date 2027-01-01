/* Ceasefires, the server's half (#845; docs/ca-ceasefires.md; ideas 448 and 457 in the private design document). The rules are
   functions/ca-cease-core.js; what one does in the field functions/ca-halt-due.js; the war it stands on functions/ca-war-due.js.

     civic({op: 'caCease', d, a, n?, t?}) → {ok, war, dup?}
       One act of the caller's about the war with nation d: a 'offer' (for n days), 'take' or 'off' (the offer made at t; off
       refuses the other side's, or takes back its own), 'end' (it ends early, after cease.notice hours). In one transaction the
       war is read, the act judged (ceaseWhy) and written on it. One taken, or ended early, is sealed in both armies' ledgers
       (kind cease), the war's own end moves with it, and a due event of kind halt carries it out in the field, which the
       resolver is asked for at once. Then the other side is told: a push, and a letter to a player who takes war letters.
       An act sent twice is answered with the war as it stands (dup). An offer is a card of the war channel (#848): a side sends
       as many as functions/ca-card-core.js lets it, of all kinds together.
       A computer nation of the Forbidden Reach takes every offer: one can be tried there alone.

   It is a ca1 op of the lever group cb (functions/ca-gate.js): refused (ca_off, ca_lever) where either is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_REG, caParts, caPause, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { forcesGate } from './ca-forces.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { regionMs } from './forbidden.js';
import { NPC } from './alliances.js';
import { warSum } from './ca-war-core.js';
import { CARD_SPAN, cardSent, cardWait } from './ca-card-core.js';
import { chanSay } from './ca-chan.js';
import { HALT_KIND, spanWord, warMoved, warRead, warSet } from './ca-war-due.js';
import { CEASE_SEALS, CEASE_WHY, ceaseInput, ceaseNotice, ceaseOff, ceaseOffer, ceaseOffered, ceaseOn, ceaseSoon, ceaseSpans, ceaseTaken, ceaseWhy } from './ca-cease-core.js';

export const CEASE_OP = 'caCease';
export const isCeaseOp = op => op === CEASE_OP;
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const isNpc = id => id.startsWith('npc-');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_cf_bad' ? 'invalid-argument' : 'failed-precondition', CEASE_WHY[code], { code, ...extra });

/* the same act sent again, after the first one was written */
const again = (W, uid, q, now) => { const cf = ceaseOn(W, now), co = ceaseOffer(W, now);
  return q.a === 'take' ? !!cf && cf.ok === uid && cf.ot === q.t : q.a === 'end' ? !!cf && cf.nb === uid : q.a === 'offer' ? !cf && !!co && co.u === uid && co.n === q.n : false; };

/* one act of nation uid's, in the caller's transaction: reads, then writes. vals: the config's; q: ceaseInput's. → {ok, war, dup?, own?: its own
   offer taken back} */
export async function ceaseAct(tx, db, { uid, reg, parts, vals, q, now = Date.now(), dueAdd, dueDrop }) {
  const W = await warRead(tx, db, reg, uid, q.d, parts), ms = x => regionMs(reg, x), S = ceaseSpans(vals, ms);
  if (W && again(W, uid, q, now)) return { ok: true, dup: true, war: W };
  const why = ceaseWhy(W, uid, q, now, S);
  if (why) {
    const cf = W && ceaseOn(W, now);
    throw refuse(why, { ...(why === 'ca_cf_days' ? { max: S.max } : {}), ...(why === 'ca_cf_soon' ? { until: ceaseSoon(W, uid, now, S) } : {}), ...(cf ? { until: cf.x } : {}) });
  }
  const span = ms(CARD_SPAN), wait = q.a === 'offer' ? cardWait(W, uid, now, span) : 0;
  if (wait) throw refuse('ca_cf_many', { until: wait });
  const begun = q.a === 'take', field = begun || q.a === 'end';
  const heads = field ? await ledgerLoad(tx, db, [W.a, W.d].filter(x => !isNpc(x))) : new Map();
  let n = q.a === 'offer' ? cardSent(ceaseOffered(W, uid, q.n, now, S), uid, now, span) : q.a === 'off' ? ceaseOff(W, uid, now) : begun ? ceaseTaken(W, uid, now, ms) : ceaseNotice(W, uid, now, S);
  if (field) {
    const add = e => dueAdd(tx, db, { reg, parts, now, ...e }), drop = id => dueDrop(tx, db, id);
    n = warMoved(W, warSum(n), now, add, drop);
    add({ k: HALT_KIND, at: now, dep: now, u: W.a, d: { p: W.p, w: 'cease', at: n.cf.at } });
    for (const [id, x] of [[W.a, W.d], [W.d, W.a]]) {
      const v = begun ? CEASE_SEALS.began : id === uid ? CEASE_SEALS.ended : CEASE_SEALS.broken;
      if (heads.get(id)) ledgerSeal(tx, heads.get(id), { reg, parts, o: CEASE_OP, entries: [{ k: 'cease', x: x.slice(0, 40), v }], now });
    }
  }
  warSet(tx, db, n, now);
  /* the two nations' war channel says it (#847), but for an offer taken back */
  if (q.a !== 'off' || W.co.u !== uid) { const [k, src] = { offer: ['cfo', { by: uid, n: q.n }], off: ['cfr', { by: uid }], take: ['cf', { x: n.cf && n.cf.x }], end: ['cfe', { by: uid, x: n.cf && n.cf.x }] }[q.a]; chanSay(tx, db, W, k, src, { reg, parts, now }); }
  return { ok: true, war: { ...n, v: 1, t: now }, ...(q.a === 'off' && W.co.u === uid ? { own: true } : {}) };
}

/* the Forbidden Reach's scenario "Offer me a ceasefire" (functions/fr-scenario.js): computer nation x offers nation uid one of two
   days, or as long as one may last. → {n, x: until when it stands, again?}, or {why, say} */
export async function ceaseFromNpc(tx, db, { x, uid, reg, parts, vals, now }) {
  const W = await warRead(tx, db, reg, uid, x.id, parts), S = ceaseSpans(vals, ms => regionMs(reg, ms)), why = ceaseWhy(W, x.id, { a: 'offer', n: 1 }, now, S), co = W && ceaseOffer(W, now);
  if (why && why !== 'ca_cf_soon') return { why: 'fr_scen_cease', say: why === 'ca_cf_war' ? `There is no war between ${x.name} and you that can have a ceasefire. Press “Go to war with me while I was away” first, with a computer nation you are not at war with.` : CEASE_WHY[why] };
  if (co && co.u === x.id) return { n: co.n, x: co.x, again: true };
  const n = ceaseOffered(W, x.id, Math.min(2, S.max), now, S);
  warSet(tx, db, n, now);
  chanSay(tx, db, W, 'cfo', { by: x.id, n: n.co.n }, { reg, parts, now });
  return { n: n.co.n, x: n.co.x };
}

/* the push message and the letter to the other side */
export function ceaseWords(W, uid, a, ms, now) {
  const by = (uid === W.a ? W.an : W.dn) || 'The other side', co = W.co, cf = W.cf;
  if (a === 'offer') return { title: `${by} offers you a ceasefire`, body: `Neither of you attacks the other for ${spanWord(ms(co.n * 86400000))}, and sieges stand still. Answer within ${spanWord(co.x - now)}, on its page.` };
  if (a === 'take') return { title: `${by} takes your ceasefire`, body: `It holds for ${spanWord(cf.x - now)}. Marches against each other turn back, and sieges stand still.` };
  if (a === 'end') return { title: `${by} ends the ceasefire early`, body: `It holds for ${spanWord(cf.x - now)} more. After that you may attack each other again.` };
  return { title: `${by} refuses your ceasefire`, body: 'The war goes on as it was.' };
}
/* best effort: the game shows it anyway */
async function ceaseTell(db, W, uid, a, reg, now) {
  const to = uid === W.a ? W.d : W.a;
  if (isNpc(to)) return;
  try { const { warWord } = await import('./letters.js'); await warWord(db, to, 'casans', { by: uid === W.a ? W.an : W.dn, ...ceaseWords(W, uid, a, x => regionMs(reg, x), now), lead: 'A ceasefire' }); } catch (e) { console.warn('ca-cease word', to, String(e && e.message).slice(0, 200)); }
}

/* civic({op: 'caCease', …}) (above). auth, able: as caCasusOp's (functions/ca-casus.js). A nation that is only a guest, or hidden
   while under moderation, may offer and take one: nobody is kept from a pause */
export async function caCeaseOp(db, auth, d, able, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = ceaseInput(d);
  if (!q || q.d === uid) throw refuse('ca_cf_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_cf_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  /* in a pause of the region's wars there is nothing to stop, and the clock of an offer stands still (#846) */
  const halt = await caPause(db, reg, now);
  if (halt) throw refuse('ca_cf_pause', { until: halt.x });
  const npc = isNpc(q.d);
  if (npc && !(NPC.has(q.d) && NPC.get(q.d).reg === reg && reg === CA_REG)) throw refuse('ca_cf_war');
  const [{ dueAdd, dueDrop, resolveRegion }, { vals }] = await Promise.all([import('./ca-resolver.js'), caCfgLoad()]);
  const act = (who, x) => db.runTransaction(async tx => { if (who === uid) await able(tx, { linked: false, hidden: true }); return ceaseAct(tx, db, { uid: who, reg, parts, vals, q: x, now, dueAdd, dueDrop }); });
  let r = await act(uid, q);
  /* its own offer taken back is no news to the other side */
  if (!r.dup && !r.own) await ceaseTell(db, r.war, uid, q.a, reg, now);
  if (npc && q.a === 'offer' && r.war.co) r = await act(q.d, { d: uid, a: 'take', t: r.war.co.at });
  /* carried out at once: the tick does it within a minute otherwise */
  if (ceaseOn(r.war, now)) try { await resolveRegion(db, reg, { by: 'u:' + uid }); } catch (e) { console.warn('ca-cease resolve', reg, String(e && e.message).slice(0, 200)); }
  return { ok: true, war: r.war, ...(r.dup ? { dup: true } : {}) };
}

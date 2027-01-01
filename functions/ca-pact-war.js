/* A call to arms answered, the server's half (#850; docs/ca-pacts.md). A member of a defence pact that is attacked calls the others;
   one that joins has a war of its own with the attacker. Its page marks that war in its own record, n.wars[d] = {t, g, al: the
   ally}, and the save that carries it begins the war:

     allyBegin (functions/ca-casus.js casusWars, in the save's transaction and before its writes)
       Everything that keeps a nation from beginning a war at all keeps it from this one too (functions/ca-undeclared.js
       beginMay: a truce, a treaty, a protected nation, a declaration of its own lately). And there must be something to join
       (functions/ca-pact-core.js callWhy): the ally is in the same defence pact and was attacked by d, that war is on, d did not
       begin it to help an ally of its own, and the nation was in the pact when it began.
     allyNote (casusWarNote, with its writes)
       caCasus/{id} with al, the ally, and aln, its name (functions/ca-casus-core.js): reason ally, nothing demanded, its war begun.
       It costs the nation nothing: no wait for its first attack, no harm to its reputation, whether or not it fights. It is the
       one declaration of the two in casus.again days all the same. Sealed in its army ledger (kind casus, 5).
       The war is noted as one the server let start, so its marches set out.
     allyTell (functions/ca-casus.js begunTell, once the save has landed): a push and a letter to the nation it is at war with, and
       to the ally.

   The war has a score and an end as any other, and its own peace: when the ally's war is over, this one goes on until the two of it
   end it, or the clock does. functions/ca-chan.js chanJoin notes in the ally's war who joined it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { regionMs } from './forbidden.js';
import { ledgerSeal } from './ca-ledger.js';
import { CASUS_KIND, casusSet } from './ca-casus-due.js';
import { CAS_CFG, CAS_WHY, casPair } from './ca-casus-core.js';
import { chanOpen } from './ca-chan.js';
import { warRead } from './ca-war-due.js';
import { beginMay, casusId, ownRead } from './ca-undeclared.js';
import { PACT_WHY, callWhy } from './ca-pact-core.js';

/* the mark of such a war in its attacker's own record: n.wars[d].al, the ally's uid */
export const ALLY_MARK = 'al', ALLY_LEDGER = 5, ALLY_REASON = 'ally';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const uidOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) && !v.startsWith('npc-');
const fin = x => typeof x === 'number' && Number.isFinite(x);

/* the ally a record says its war with d began for, or '' */
export const allyMark = (n, d) => { const w = n && plain(n.wars) ? n.wars[d] : null; return plain(w) && uidOk(w[ALLY_MARK]) && w[ALLY_MARK] !== d ? w[ALLY_MARK] : ''; };
/* the mark is the server's word: a war that is on keeps the one it began with, whatever a page sends */
export function allyKeep(n, before, d) {
  const w = n && plain(n.wars) ? n.wars[d] : null, was = allyMark(before, d);
  if (!plain(w)) return;
  if (was) w[ALLY_MARK] = was; else delete w[ALLY_MARK];
}

/* a war nation uid begins with d to stand by ally (above). o: as undeclBegin's, with reg's switches (parts). → {c: with its id, own},
   for allyNote, or refused with {d} */
export async function allyBegin(tx, db, { uid, reg, d, ally, before, pair, truce, own, cfg, now, parts }) {
  const no = code => { throw new HttpsError('failed-precondition', PACT_WHY[code] || CAS_WHY[code], { code, d }); };
  const [W, seat] = await Promise.all([warRead(tx, db, reg, ally, d, parts), tx.get(db.doc('allyOf/' + ally))]);
  const { a, b, def } = await beginMay(tx, db, { uid, reg, d, before, pair, truce, vals: cfg.vals, now });
  const its = seat.exists && plain(seat.get('s')) ? seat.get('s').def || '' : '', A = def.a && def.a === its ? await tx.get(db.doc('alliances/' + def.a)) : null;
  const me = A && A.exists && plain(A.get('mem')) ? A.get('mem')[uid] : null;
  const why = callWhy({ W, ally, foe: d, pact: { me: me ? def.a : '', ally: its }, since: me ? me.t : 0, now });
  if (why) no(why);
  const again = cfg.vals ? cfg.vals[CAS_CFG.again] : null;
  if (!fin(again)) no('ca_cas_unset');
  const end = now + regionMs(reg, again * 86400000);
  const c = { id: casusId(), reg, p: casPair(uid, d), u: uid, un: text(a.nm), d, dn: text(b.nm), al: ally, aln: text(W.d === ally ? W.dn : W.an), r: ALLY_REASON, m: [], at: now, w: now, x: end, a: end, st: 'war', wt: now, wb: uid, live: false, open: true, cv: cfg.v ?? null };
  await ownRead(tx, db, uid, own);
  return { c, own };
}
/* and written, with the save's other writes → the document, with its id */
export function allyNote(tx, db, uid, U, { reg, parts, now, dueAdd }) {
  const id = U.c.id, c = { ...U.c, due: dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: U.c.a, dep: now, u: uid, x: id, now }) };
  casusSet(tx, db, id, c, now);
  chanOpen(tx, db, c, { reg, parts, now });
  ledgerSeal(tx, U.own.head, { reg, parts, o: 'save', entries: [{ k: 'casus', x: c.d.slice(0, 40), v: ALLY_LEDGER, r: id }], now });
  return c;
}
/* told at once, best effort: the game shows it anyway */
export async function allyTell(db, list) {
  for (const c of list) try {
    const { warWord } = await import('./letters.js');
    await warWord(db, c.d, 'undecl', { by: c.un, nation: c.dn, at: c.w, title: `${c.un} has joined the war against you`, body: `${c.un} stands by its ally ${c.aln}. It can attack you now, and you can attack it.` });
    await warWord(db, c.al, 'casans', { by: c.un, nation: c.aln, at: c.w, title: `${c.un} has joined your war`, body: `${c.un} answered your call to arms and is at war with ${c.dn} too.`, lead: 'An ally at your side' });
  } catch (e) { console.warn('ca-pact word', c.id, String(e && e.message).slice(0, 200)); }
}

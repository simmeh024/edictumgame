/* An attack without a declaration, the server's half (#843; docs/ca-undeclared.md; ideas 328, 329 and 487 in the private
   design document). A nation may begin a war with a player without a casus belli (functions/ca-casus.js). Its page warns it
   first, and marks the war in its own record: n.wars[d] = {t, g, nd: 1}. The save that carries it declares the war:

     undeclBegin (functions/ca-casus.js casusWars, in the save's transaction and before its writes)
       Everything that keeps a nation from sending a casus belli keeps it from this too (CAS_WHY; the protection of a small or
       new nation in its own words, functions/ca-power.js), and one of the two that stands, was settled or was sent lately: a
       pair has one declaration in casus.again days, of either kind.
     undeclNote (casusWarNote, with its writes)
       caCasus/{id} with nd true (functions/ca-casus-core.js): what the region and the other side see of it. Its due event is
       the one of every casus belli: at x, when the attacker's wait is over, and at a. A war with no battle by then counts
       against its attacker as any other does.
       It is sealed in the attacker's army ledger (kind casus, 4), and it costs its reputation at once, for undecl.blame days
       (caPublic/{uid}.ag; the label Aggressor, functions/reputation-rules.js). Nothing while that number is unset.
       The declaration is noted for the attacker as in any war the server lets start (caForces/{uid}/dec/{d}), with ho: until
       when it may attack nothing of that nation.
     undeclTell (functions/ca-casus.js begunTell, once the save has landed): a push and a letter to the nation attacked.

     undeclHold (functions/ca-undeclared-hold.js): until when a nation has to wait before it attacks another. Asked as a march sets out onto or through that
       nation's land (functions/ca-march.js), as one arrives there (functions/ca-march-due.js), and by the referee for the
       attacks of today's game (functions/index.js: a battle, a siege, a landing). It binds the attacker alone: the nation
       attacked may strike back at once. undecl.wait hours of the region's own time.
       A war the other side begins later is that one's, and holds nothing.

   The war has a score and an end as any other (#844; functions/ca-war.js, docs/ca-wars.md): with nothing demanded, its battles
   are its score, and it ends by the clock, by agreement or by a surrender. The truce after a war keeps this one out too.

   The war wears its attacker down undecl.weary times as fast, which its own game counts, as it does all weariness
   (game/parts/js/2026-12-24-ca-undeclared.js). An attack nobody saw coming has the surprise, whatever its war began with:
   functions/ca-fight.js surprised.

   Where the Casus belli lever is off, or the part, a war is declared as it is without one, and nothing here runs. */
import { randomBytes } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { DECLARE_CODE, judged, sidesRead } from './ca-power.js';
import { publicAggress, publicRef } from './ca-forces.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { TR_PEACE, trId, trLive, trVoid } from './treaty-rules.js';
import { shielded } from './war-rules.js';
import { regionMs } from './forbidden.js';
import { CASUS_KIND, casusSet } from './ca-casus-due.js';
import { chanOpen } from './ca-chan.js';
import { CAS_LOST, CAS_WHY, casHeld, casNdBlame, casNdTimes, casPair } from './ca-casus-core.js';

export { UNDECL_MARK, undeclHold, undeclKeep, undeclMark } from './ca-undeclared-hold.js';
/* its entry's value in the army ledger (kind casus) */
export const UNDECL_LEDGER = 4;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const refuse = (code, extra = {}) => new HttpsError('failed-precondition', CAS_WHY[code] || 'That cannot be done.', { code, ...extra });
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
export const casusId = () => 'cb' + Array.from(randomBytes(10), b => ABC[b % ABC.length]).join('');

/* everything that keeps nation uid from beginning a war with d with no time to answer, without a casus belli or beside an ally
   (functions/ca-pact-war.js); refused with {d}. → {a, b: the two, as sidesRead has them, def: the defence pact of each {a, b}} */
export async function beginMay(tx, db, { uid, reg, d, before, pair, truce, vals, now }) {
  const no = (code, extra) => { throw refuse(code, { d, ...extra }); };
  if (plain(before.policies) && before.policies.pacifistConstitution === true) no('ca_cas_peaceful');
  if (truce) no('ca_cas_truce', { until: truce });
  const [S, [seatA, seatB, ...trs]] = await Promise.all([sidesRead(tx, db, [uid, d], { reg, now }),
    tx.getAll(db.doc('allyOf/' + uid), db.doc('allyOf/' + d), ...TR_PEACE.map(k => db.doc('treaties/' + trId(k, uid, d))))]);
  const a = S.get(uid), b = S.get(d);
  if (!a) no('ca_cas_nation');
  if (!b) no('ca_cas_gone');
  const def = s => (s && s.exists && plain(s.get('s')) ? s.get('s').def : '') || '';
  if (def(seatA) && def(seatA) === def(seatB)) no('ca_cas_ally');
  if (trs.some(s => s.exists && trLive(s.data(), now) && !trVoid(s.data(), { [uid]: a.rec, [d]: b.rec }))) no('ca_cas_pact');
  if (shielded(b.rec, now)) no('ca_cas_shield');
  if (CAS_LOST.includes(b.stage)) no('ca_cas_fade');
  const held = casHeld(pair, uid, now);
  if (held) no(held.c.st === 'gave' ? 'ca_cas_settled' : 'ca_cas_again', { until: held.until });
  const J = await judged(tx, db, { uid, d, reg, vals, now, S });
  if (J.why) throw new HttpsError('failed-precondition', J.say, { code: DECLARE_CODE[J.why], d, by: J.why, ...(J.until ? { until: J.until } : {}) });
  return { a, b, def: { a: def(seatA), b: def(seatB) } };
}
/* the attacker's ledger and public summary, read once for every war of one save */
export async function ownRead(tx, db, uid, own) { if (!own.head) { own.head = (await ledgerLoad(tx, db, [uid])).get(uid); own.pub = await tx.get(publicRef(db, uid)); } return own; }
/* a war nation uid begins with d without a casus belli (above): judged, and what it needs read. before: its saved record; pair:
   the two nations' casus belli that are not closed; truce: until when one holds between them; own: ownRead's. → {c: with its id,
   own, bl}, for undeclNote, or refused with {d} */
export async function undeclBegin(tx, db, { uid, reg, d, before, pair, truce, own, cfg, now }) {
  const vals = cfg.vals, { a, b } = await beginMay(tx, db, { uid, reg, d, before, pair, truce, vals, now });
  const ms = x => regionMs(reg, x), T = casNdTimes(vals, now, ms);
  if (!T) throw refuse('ca_und_unset', { d });
  const c = { id: casusId(), reg, p: casPair(uid, d), u: uid, un: text(a.nm), d, dn: text(b.nm), nd: true, r: '', m: [], at: now, ...T, st: 'war', wt: now, wb: uid, live: true, open: true, cv: cfg.v ?? null };
  await ownRead(tx, db, uid, own);
  return { c, own, bl: casNdBlame(vals, now, ms) };
}
/* and written, with the save's other writes. U: undeclBegin's; sf: when a new nation's protection ends, where the same save
   notes that too. → the document, with its id */
export function undeclNote(tx, db, uid, U, { reg, parts, sf, now, dueAdd }) {
  const id = U.c.id, c = { ...U.c, due: dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: U.c.x, dep: now, u: uid, x: id, now }) };
  casusSet(tx, db, id, c, now);
  /* the declaration opens the two nations' war channel (#847) */
  chanOpen(tx, db, { ...c, id }, { reg, parts, now });
  ledgerSeal(tx, U.own.head, { reg, parts, o: 'save', entries: [{ k: 'casus', x: c.d.slice(0, 40), v: UNDECL_LEDGER, r: id }], now });
  if (U.bl > now) publicAggress(tx, db, uid, { reg, parts, snap: U.own.pub, ag: U.bl, now, sf });
  return c;
}

/* told at once, best effort: the game shows it anyway */
export async function undeclTell(db, list, now = Date.now()) {
  for (const c of list) try {
    const { warWord } = await import('./letters.js'), left = Math.max(1, Math.round((c.w - now) / 60000)), span = left < 90 ? `${left} minutes` : `${Math.round(left / 30) / 2} hours`;
    await warWord(db, c.d, 'undecl', { by: c.un, nation: c.dn, at: c.w, title: `${c.un} is at war with you`,
      body: `${c.un} has declared war on you without a casus belli. Its first attack can set out in ${span}. You can attack it now.` });
  } catch (e) { console.warn('ca-undeclared word', c.id, String(e && e.message).slice(0, 200)); }
}

// The roleplay region, The Crownlands [RP] (id storiedrealms, docs/roleplay-region.md): signing up before it opens on
// 1 February 2027. A player promises to join in with fair roleplay and is kept on the list; signing up moves nobody and
// changes nothing in their nation.
//
// The ops, all on the civic callable (functions/civic.js sends RP_OPS here):
//   rpMine   {}              whether this player has signed up, and when
//   rpJoin   {promise: true} signs up. Without the promise it is refused; signing up twice keeps the first time
//   rpLeave  {}              takes the sign-up back, and with it everything kept about it
// The admin portal's page Roleplay sign-ups reads them with the adminConsole op 'rpSignups' (roleplayAdmin).
//
// rpSignup/{uid} {t, v, nm, reg}: when, which wording of the promise (RP_PROMISE), and the nation's name and region at
// that moment. Written and read here only (firestore.rules lets no player near it). Closing an account deletes it
// (functions/accounts.js). Times are ms.
import { HttpsError } from 'firebase-functions/v2/https';
import { refuse } from './eligibility.js';

export const RP_OPS = ['rpMine', 'rpJoin', 'rpLeave'];
export const isRoleplayOp = op => RP_OPS.includes(op);
/* the region, the moment it opens (the sign-up ends then), and the wording of the promise a player ticked: raise it when
   the words change (game/parts/js/2027-01-12-roleplay.js, rpsForm) */
export const RP_REG = 'storiedrealms', RP_OPEN = Date.UTC(2027, 1, 1), RP_PROMISE = 1;
/* how many sign-ups the portal's page lists, the newest first; its count is of all of them */
export const RP_LIST = 3000;

const num = v => Number.isFinite(v) ? v : 0;
const line = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const mine = s => ({ ok: true, t: s && s.exists ? num(s.get('t')) : 0 });

export async function roleplay(db, who, d, now = Date.now()) {
  const ref = db.doc('rpSignup/' + who.uid);
  if (d.op === 'rpMine') return mine(await ref.get());
  if (d.op === 'rpLeave') { await ref.delete(); return { ok: true, t: 0 }; }
  if (d.op !== 'rpJoin') throw new HttpsError('invalid-argument', 'Unknown roleplay step.');
  if (d.promise !== true) refuse('rp_promise', 'Tick the promise first.');
  if (now >= RP_OPEN) refuse('rp_closed', 'The sign-up for the roleplay region has ended.');
  return db.runTransaction(async tx => {
    const [s, nation, ban] = await tx.getAll(ref, db.doc('summaries/' + who.uid), db.doc('bans/' + who.uid));
    if (ban.exists) refuse('banned', 'This account is banned. You can contact support.');
    if (s.exists) return mine(s);
    if (!nation.exists) refuse('nation_required', 'Found and save a nation first.');
    tx.set(ref, { t: now, v: RP_PROMISE, nm: line(nation.get('name'), 80), reg: line(nation.get('reg'), 40) });
    return { ok: true, t: now };
  });
}

/* the admin portal: how many signed up, and the newest RP_LIST of them */
export async function roleplayAdmin(db, now = Date.now()) {
  const all = db.collection('rpSignup'), [n, list] = await Promise.all([all.count().get(), all.orderBy('t', 'desc').limit(RP_LIST).get()]);
  return { ok: true, at: now, open: RP_OPEN, n: n.data().count, rows: list.docs.map(s => ({ uid: s.id, t: num(s.get('t')), nm: line(s.get('nm'), 80), reg: line(s.get('reg'), 40) })) };
}

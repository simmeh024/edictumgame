// Observing a player's nation with their permission (1 January 2027, docs/observe.md). A mentor, an ambassador or a member
// of staff asks a player, in a letter, to look at their nation; the player allows it for a day or a week, or says no, and
// either side ends it whenever they like. The game then opens the player's nation read-only (the player view, PV, in
// game/parts/js/0710-observer-mode.js and 2027-01-11-observe.js).
//
// The ops, all on the civic callable (functions/civic.js sends LOOK_OPS here):
//   lookAsk    {to}             the one who would look: a request. Asked again while one waits, it stays that one; after a
//                               no, or once it is over, a new one at once. At most LOOK_ASKS a day
//   lookAnswer {by, ok, days, sec}  the player: allows `by` for LOOK_DAYS (1 or 7), with the secret parts (sec) or
//                               without, or says no
//   lookEnd    {id}             either of the two: a request taken back, a permission ended
//   lookOpen   {to, still?}     the one who looks, as the view opens and every few minutes while it is open (still): the
//                               role and the permission are checked again each time. Answers until when, and sec
//
// looks/{by~to} {by, to, nm, r, reg, tnm, st, t, at?, until?, sec?, n?, last?, eb?}: one document for the two of them,
// written here only and read by those two (firestore.rules). st: 'ask' waiting, 'yes' allowed until `until`, 'no', 'end'.
// n and last: how often and when the nation was last looked at, for its player to see. Times are ms.
// lookDay/{uid} {d, n}: how many requests that account made on day d (days since 1970, UTC); read by nobody.
// A player who blocks the one who looks closes their nation to them as well (lblock, as for letters).
//
// What this protects: what the game shows. A nation's shared record is public data (the privacy page says so); its own
// half (nationp/: the letters, the drafts) is read by its player and the admins alone, whatever is allowed here.
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { refuse } from './eligibility.js';
import { mtBell, mtGate } from './mentors.js';

export const LOOK_OPS = ['lookAsk', 'lookAnswer', 'lookEnd', 'lookOpen'];
export const isLookOp = op => LOOK_OPS.includes(op);
const DAY = 86400000;
/* how long a player may allow, in days; the letters in a row a nation that does not answer may be sent (firestore.rules) */
export const LOOK_DAYS = [1, 7], LOOK_ROW = 10, LOOK_ASKS = 10;

const uidOf = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) ? v : '';
const num = v => Number.isFinite(v) ? v : 0;
const line = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const invalid = x => { throw new HttpsError('invalid-argument', x); };
export const lookId = (by, to) => by + '~' + to;
/* what a permission is now: 'ask', 'yes', 'no', 'end' (ended, or its time is over), or '' for none */
export function lookState(v, now) {
  if (!v) return '';
  if (v.st === 'yes') return num(v.until) > now ? 'yes' : 'end';
  return ['ask', 'no', 'end'].includes(v.st) ? v.st : '';
}
const out = (id, v, now) => ({ ok: true, id, st: lookState(v, now), t: num(v.t), until: num(v.until), sec: v.sec === true });

/* the one who would look: their desk role (a mentor's record, a claim), no ban, and a nation to sign with */
async function lookerOf(db, who) {
  const [m, s, ban] = await db.getAll(db.doc('mentors/' + who.uid), db.doc('summaries/' + who.uid), db.doc('bans/' + who.uid));
  let r = '';try { r = mtGate(who, m.exists); } catch { refuse('mt_mentor_only', 'Only Edictum’s mentors, ambassadors and moderators can observe a nation.'); }
  if (ban.exists) refuse('banned', 'This account is banned. You can contact support.');
  return { r, nm: line(s.exists ? s.get('name') : '', 80) || line(m.exists ? m.get('nm') : '', 80), reg: line(s.exists ? s.get('reg') : '', 40) };
}

async function lookAsk(db, who, d) {
  const to = uidOf(d.to), by = who.uid, now = Date.now();
  if (!to || to === by) invalid('Choose a player’s nation.');
  const me = await lookerOf(db, who);
  if (!me.nm) refuse('look_no_nation', 'Found a nation first: the request is signed with its name.');
  const ref = db.doc('looks/' + lookId(by, to)), dayRef = db.doc('lookDay/' + by), day = Math.floor(now / DAY);
  return db.runTransaction(async tx => {
    const [s, sum, block, pair, cnt] = await tx.getAll(ref, db.doc('summaries/' + to), db.doc('lblock/' + to + '~' + by), db.doc('lpair/' + by + '~' + to), dayRef);
    if (!sum.exists) refuse('look_gone', 'That nation is no longer there, or is run by the computer.');
    const v = s.exists ? s.data() : null, st = lookState(v, now);
    if (st === 'ask' || st === 'yes') return { ...out(ref.id, v, now), already: true };
    /* the request goes out as a letter, so what stops a letter stops it here, before anything is written */
    if (block.exists) refuse('look_blocked', 'That nation accepts no letters from you.');
    if (pair.exists && num(pair.get('u')) >= LOOK_ROW && who.admin !== true) refuse('look_row', `You have written ${LOOK_ROW} letters in a row. The next waits until they answer.`);
    const n = cnt.exists && cnt.get('d') === day ? num(cnt.get('n')) : 0;
    if (n >= LOOK_ASKS) refuse('look_day', `You have asked ${LOOK_ASKS} times today. You can ask again tomorrow (UTC).`);
    const w = { by, to, nm: me.nm, r: me.r, reg: me.reg, tnm: line(sum.get('name'), 80), st: 'ask', t: now };
    tx.set(ref, w);
    tx.set(dayRef, { d: day, n: n + 1 });
    return out(ref.id, w, now);
  });
}

async function lookAnswer(db, who, d) {
  const by = uidOf(d.by), to = who.uid, ok = d.ok === true, days = LOOK_DAYS.includes(d.days) ? d.days : 0, now = Date.now();
  if (!by || by === to) invalid('Choose a request.');
  if (ok && !days) invalid('Choose a day or a week.');
  const ref = db.doc('looks/' + lookId(by, to));
  return db.runTransaction(async tx => {
    const s = await tx.get(ref), v = s.exists ? s.data() : null;
    if (lookState(v, now) !== 'ask') refuse('look_closed', 'That request is no longer open.');
    const w = { ...v, st: ok ? 'yes' : 'no', at: now };
    if (ok) { w.until = now + days * DAY; w.sec = d.sec === true; }
    tx.set(ref, w);
    mtBell(tx, db, by, 'look', ok ? `${v.tnm || 'A nation'} lets you observe their nation for ${days === 1 ? 'a day' : 'a week'}.` : `${v.tnm || 'A nation'} said no to your request to observe their nation.`, to, now);
    return out(ref.id, w, now);
  });
}

async function lookEnd(db, who, d) {
  const id = typeof d.id === 'string' && /^[\w-]{1,128}~[\w-]{1,128}$/.test(d.id) ? d.id : '', now = Date.now();
  if (!id || !id.split('~').includes(who.uid)) invalid('Choose a request.');
  const ref = db.doc('looks/' + id);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref), v = s.exists ? s.data() : null, st = lookState(v, now);
    if (st !== 'ask' && st !== 'yes') return v ? out(id, v, now) : { ok: true, id, st: '', t: 0, until: 0, sec: false };
    const w = { ...v, st: 'end', at: now, eb: who.uid };
    tx.set(ref, w);
    if (st === 'yes' && who.uid === v.to) mtBell(tx, db, v.by, 'look', `${v.tnm || 'A nation'} has ended your permission to observe their nation.`, v.to, now);
    return out(id, w, now);
  });
}

async function lookOpen(db, who, d) {
  const to = uidOf(d.to), now = Date.now();
  if (!to || to === who.uid) invalid('Choose a player’s nation.');
  await lookerOf(db, who);
  const ref = db.doc('looks/' + lookId(who.uid, to));
  const [s, sum, block] = await db.getAll(ref, db.doc('summaries/' + to), db.doc('lblock/' + to + '~' + who.uid)), v = s.exists ? s.data() : null;
  if (block.exists) refuse('look_blocked', 'That nation has blocked you, so it can no longer be observed.');
  if (lookState(v, now) !== 'yes') refuse('look_none', v && v.st === 'ask' ? 'They have not answered your request yet.' : 'You have no permission to observe this nation now. You can ask for it in a letter.');
  await ref.update(d.still === true ? { last: now } : { last: now, n: FieldValue.increment(1) });
  return { ...out(ref.id, v, now), nm: v.tnm || '', reg: line(sum.exists ? sum.get('reg') : '', 40) };
}

const DO = { lookAsk, lookAnswer, lookEnd, lookOpen };
export async function looks(db, who, d) {
  if (!Object.hasOwn(DO, d.op)) invalid('Unknown request.');
  return DO[d.op](db, who, d);
}

/* an account that closes takes its requests and permissions with it, asked and given (functions/accounts.js) */
export async function lookForget(db, uid) {
  const q = await Promise.all(['by', 'to'].map(k => db.collection('looks').where(k, '==', uid).get()));
  const refs = q.flatMap(r => r.docs.map(s => s.ref)).concat([db.doc('lookDay/' + uid)]);
  for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
}

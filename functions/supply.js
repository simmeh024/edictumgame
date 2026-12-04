import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { eligibility, refuse, nationJSON } from './eligibility.js';
/* Settings › Privacy › Who can reach me: a nation that takes none of a kind (rch[k] 'n') is kept to here too */
const closed = (N, k) => !!(N && N.rch && typeof N.rch === 'object' && N.rch[k] === 'n');
import { SC_DAY, SC_MAX, SC_MSG, SC_AGE, SC_OLD, SC_KEEP, SC_ID, SC_DOC, SC_SPONSOR, SC_SPONSOR_MS, SC_PAY, SC_AL_MAX, scDay, scContents, scTotal } from './supply-rules.js';

/* Supply Caches between players, written only here (civic ops sc*; functions/supply-rules.js holds the rules).
     supply/{uid}_{id}  {f, fn, to, tn, reg, r, q, m, t, d, x, exp, o, al?}: from f (its nation's name fn) to (tn), in region
                        reg; r the contents {resource: amount} and q their total; m the sender's message ('' if none);
                        t when it was filed and d that UTC day; x when it goes (t + SC_KEEP) for the game's queries, and
                        exp the same for Firestore's TTL; o when it was opened (0 until then). An alliance's grant
                        (functions/alliances.js, alGrant) is supply/{aid}_{id} from the alliance (f its id, fn its name)
                        with al {aid, by, k}: the member who gave it and its kind; it holds up to SC_AL_MAX
   The sender's save takes the materials from its stock and lists the cache in its record (scx: [{id, to, r, t, k?}],
   the shared half, as alliance pledges are: functions/alliances.js, alDonate). scSend files the cache the saved record
   holds, so nothing is filed that was not taken, and only once (the document's id is the cache's). The message comes
   with the request and is kept only here, never in the nation's record, which every nation of the region reads.
   Only a Registered Nation sends caches (a linked sign-in, as eligibility() checks; never a guest), and any nation
   receives them. The two nations read the cache (firestore.rules); the recipient opens it with scOpen, which marks it opened once,
   and its game pays the contents when this says to (pay): at the first opening, and at a later one while the nation's saved
   record does not list the cache as paid (its private half's sco), for SC_PAY after the opening. Until 23 Nov 2026 only the
   first opening paid: Zatra's answer to it was lost on a dropping connection, the game asked again, heard "not the first"
   and paid nothing, so 100 timber and 200 goods from Elarion went nowhere. Another device of the same player that pays it
   too cannot pay twice: the two saves race (rev), and the loser's opening is replayed onto the winner's record, which lists
   it (game/edictum.html, rebaseActs and the Supply Caches commit hook). */
const isUid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-');
const body = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const nameOf = n => (n && typeof n.name === 'string' && n.name.trim().slice(0, 80)) || 'A nation';
const regOf = e => e.n.reg || e.saved.get('reg') || '';
/* the caches the nation's saved record lists as paid (sco, in the private half: src/shim.js NX_KEYS) */
function paidOf(x) {
  if (!x || !x.exists) return [];
  try { const n = JSON.parse(x.get('j') || '{}'); return Array.isArray(n && n.sco) ? n.sco : []; } catch { return []; }
}

async function scSend(db, who, d) {
  const id = typeof d.id === 'string' && SC_ID.test(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a cache to send.');
  const m = body(d.m, SC_MSG);
  return db.runTransaction(async tx => {
    /* a Registered Nation only (a linked sign-in): eligibility refuses a guest (registration_required) */
    const e = await eligibility(tx, who), now = Date.now(), reg = regOf(e);
    const ref = db.doc('supply/' + who.uid + '_' + id), cur = await tx.get(ref);
    if (cur.exists) return { ok: true, dup: true, t: Number(cur.get('t')) || now };
    if (now - e.born < SC_AGE) refuse('sc_young', 'Supply Caches can be sent from a day after your nation was founded.');
    const c = (Array.isArray(e.n.scx) ? e.n.scx : []).find(x => x && x.id === id);
    if (!c) refuse('sc_none', 'That cache is not in your saved nation yet. It goes as soon as your nation is saved.');
    if (!Number.isFinite(c.t) || now - c.t > SC_OLD || c.t > now + 60000) refuse('sc_old', 'That cache waited too long to be sent, so its materials go back to your stockpile.');
    const r = scContents(c.r);
    if (!r) refuse('sc_bad', `A Supply Cache holds 1 to ${SC_MAX} materials.`);
    const to = isUid(c.to) && c.to !== who.uid ? c.to : '';
    if (!to) refuse('sc_target', 'Choose another player’s nation in your region.');
    const [other, ban, rec] = await tx.getAll(db.doc('nations/' + to), db.doc('bans/' + to), db.doc('recruits/' + to));
    if (!other.exists || (other.get('reg') || '') !== reg || ban.exists) refuse('sc_target', 'That nation is no longer in your region.');
    if (closed(nationJSON(other), 's')) refuse('sc_closed', 'That nation takes no Supply Caches.');
    /* a sponsor sends SC_SPONSOR more a day to the new nation that came through their recruiting link */
    const filed = rec.exists && rec.get('r') === who.uid ? rec.get('t') : null, filedAt = filed && filed.toMillis ? filed.toMillis() : Number(filed) || 0;
    const limit = SC_DAY + (filedAt && now - filedAt <= SC_SPONSOR_MS ? SC_SPONSOR : 0);
    const today = scDay(now), sent = await tx.get(db.collection('supply').where('f', '==', who.uid).where('d', '==', today));
    if (sent.size >= limit) refuse('sc_day', `You have sent ${limit} Supply Caches today. More after midnight UTC.`);
    const x = now + SC_KEEP;
    tx.create(ref, { f: who.uid, fn: nameOf(e.n), to, tn: nameOf(nationJSON(other)), reg, r, q: scTotal(r), m, t: now, d: today, x, exp: Timestamp.fromMillis(x), o: 0 });
    return { ok: true, t: now };
  });
}

async function scOpen(db, who, d) {
  const id = typeof d.id === 'string' && SC_DOC.test(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a cache to open.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: true });
    const ref = db.doc('supply/' + id), s = await tx.get(ref), now = Date.now();
    if (!s.exists || s.get('to') !== who.uid || (Number(s.get('x')) || 0) < now) refuse('sc_gone', 'That Supply Cache is no longer there.');
    const o = Number(s.get('o')) || 0;
    /* opened before: paid again only while it is fresh, opened by this nation (not by one dissolved before its founding),
       and not among the caches its saved record was paid for (the record's age is its document's, never its own founded) */
    const pay = !o || (now - o <= SC_PAY && o >= e.generation && !paidOf(await tx.get(db.doc('nationx/' + who.uid))).includes(id));
    if (!o) tx.update(ref, { o: now });
    /* an alliance's grant (al: {aid, by, k}) holds up to SC_AL_MAX */
    const al = s.get('al') && typeof s.get('al') === 'object' ? s.get('al') : null;
    return { ok: true, first: !o, pay, o: o || now, r: scContents(s.get('r'), al ? SC_AL_MAX : undefined) || {}, f: s.get('f') || '', fn: s.get('fn') || '', m: s.get('m') || '', t: Number(s.get('t')) || 0, ...(al ? { al: { aid: String(al.aid || ''), k: String(al.k || 'g') } } : {}) };
  });
}

/* an account that is deleted takes its caches with it, sent and received (and the messages in them); called outside any
   other transaction */
export async function scForget(db, uid) {
  try {
    const qs = await Promise.all(['f', 'to'].map(k => db.collection('supply').where(k, '==', uid).get()));
    const docs = qs.flatMap(q => q.docs);
    if (!docs.length) return;
    const w = db.bulkWriter();
    await Promise.all([Promise.all(docs.map(s => w.delete(s.ref))), w.close()]);
  } catch (e) { console.warn('scForget', uid, e && e.message); }
}

const OPS = { scSend, scOpen };
export const isSupplyOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function supply(db, who, d) { return OPS[d.op](db, who, d); }

/* The Forbidden Reach (docs/forbidden-reach.md): a private test region where Operation Citadel Ares, with Pax Aeterna
   and Doctrina Imperii, is built and tried before anyone else sees it. Part 0, PR 1: the role, and the Ministry's letter.

   An admin gives a player the Forbidden Reach role on the player's page in the admin portal (Staff tools › Roles, beside
   moderator and ambassador), and takes it away there or from Admin portal › Forbidden Reach, which lists every holder.
   The role is the access: there is no invitation to accept. It is two things, written together and taken away together:
     - the custom claim fr: true on the account, merged with its other claims (as setMod and setAmb do), which the
       server and the database rules check;
     - frRole/{uid} {t, name}: the holder's own record. Their game listens to it, so taking the role away closes the
       Reach in a tab that is already open (a token keeps its claims until it is renewed), and builds the Ministry of
       Secret Development's letter from it. Only the server writes it, except that the holder stamps ok, once, at the
       server's time, when they press "I understand" under the letter (firestore.rules).
   Only a registered account (a linked sign-in) can hold it, and not a banned player, a player with no nation, or a test
   account of the later PRs. Every grant and removal is in the admin audit log (fr_granted, fr_removed). Closing the
   account deletes the record (functions/accounts.js). */
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { registered } from './eligibility.js';

/* the region's id, kept out of every list of real regions (firestore.rules region(), civic-data.json) */
export const FR_REGION = 'forbidden';
export const FR_ADMIN_OPS = ['frRoles', 'setFr'];
/* the holders the portal lists at most (about 30 testers are planned); the count is of them all */
const FR_LIST = 500;
const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const ms = v => v && typeof v.toMillis === 'function' ? v.toMillis() : Number(v) || 0;
const uidOf = v => { const s = text(v); if (!s || s.includes('/')) throw new HttpsError('invalid-argument', 'Choose a player.'); return s; };

async function audit(db, actor, action, target, name, reason) {
  await db.collection('adminAudit').doc().set({ actor, action, target, ...(name ? { name } : {}), reason, outcome: 'completed', at: FieldValue.serverTimestamp() });
}
async function userOf(uid) {
  try { return await getAuth().getUser(uid); } catch (e) { if (e.code === 'auth/user-not-found') return null; throw e; }
}
/* the claim set or taken away, every other claim kept */
async function setClaim(u, on) {
  const claims = { ...(u.customClaims || {}) };
  if (on) claims.fr = true; else delete claims.fr;
  await getAuth().setCustomUserClaims(u.uid, claims);
}

/* every holder, newest first, with their nation's name and region as they are now, and when they pressed "I understand" */
async function frRoles(db) {
  const [qs, all] = await Promise.all([db.collection('frRole').orderBy('t', 'desc').limit(FR_LIST).get(), db.collection('frRole').count().get()]);
  const ids = qs.docs.map(d => d.id), now = {};
  for (let i = 0; i < ids.length; i += 100)
    for (const n of await db.getAll(...ids.slice(i, i + 100).map(u => db.doc('nations/' + u)), { fieldMask: ['name', 'reg'] }))
      now[n.id] = n.exists ? { name: text(n.get('name'), 80), reg: text(n.get('reg'), 40) } : null;
  const rows = qs.docs.map(d => {
    const x = now[d.id];
    return { uid: d.id, name: x ? x.name : text(d.get('name'), 80), reg: x ? x.reg : '', t: +d.get('t') || 0, ok: ms(d.get('ok')), gone: !x };
  });
  return { at: Date.now(), count: all.data().count, rows };
}

async function setFr(db, actor, data) {
  const uid = uidOf(data.uid), on = data.on === true, ref = db.doc('frRole/' + uid);
  const u = await userOf(uid);
  if (!u) throw new HttpsError('not-found', 'No such player.');
  const [nat, ban, was] = await db.getAll(db.doc('nations/' + uid), db.doc('bans/' + uid), ref);
  const name = text(nat.get('name'), 80) || text(was.get('name'), 80), had = u.customClaims?.fr === true;
  if (!on) {
    /* the record first: the holder's open game listens to it, and closes the Reach the moment it goes */
    if (was.exists) await ref.delete();
    if (had) await setClaim(u, false);
    if (!was.exists && !had) return { uid, name, fr: false, already: true };
    await audit(db, actor, 'fr_removed', uid, name, 'No longer holds the Forbidden Reach role');
    return { uid, name, fr: false };
  }
  /* a test account of the later PRs is the Forbidden Reach's own: the role goes on the player's real account */
  if (u.customClaims?.frt) throw new HttpsError('failed-precondition', 'That is a Forbidden Reach test account. Give the role to the player’s own account.', { code: 'fr_test' });
  if (!registered(u)) throw new HttpsError('failed-precondition', 'Only a registered nation can hold the Forbidden Reach role: this player has no linked sign-in.', { code: 'fr_guest' });
  if (!nat.exists) throw new HttpsError('failed-precondition', 'That player has no nation just now, so there is nobody to write to.', { code: 'fr_no_nation' });
  if (ban.exists) throw new HttpsError('failed-precondition', 'That player is banned.', { code: 'fr_banned' });
  if (was.exists && had) return { uid, name, fr: true, already: true };
  /* a record left without its claim keeps its date (and the "I understand"): only a new grant writes a new letter */
  if (!was.exists) await ref.set({ t: Date.now(), name });
  try { await setClaim(u, true); }
  catch (e) { if (!was.exists) await ref.delete().catch(() => {}); throw e; }
  await audit(db, actor, 'fr_granted', uid, name, 'Given the Forbidden Reach role');
  return { uid, name, fr: true };
}

/* the admin portal's operations (functions/admin.js, admins only) */
export function frAdmin(db, actor, data) {
  if (data.op === 'frRoles') return frRoles(db);
  if (data.op === 'setFr') return setFr(db, actor, data);
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}

/* The Forbidden Reach (docs/forbidden-reach.md): a private test region where the Armed Forces update is built and tried
   before anyone else sees it. Part 0, PR 1: the guest list.

   The owner invites existing nations from the admin portal (Admin portal › Forbidden Reach). An invitation is two
   things, written together and taken away together:
     - frInvites/{uid} {name, reg, t, by}: the list the portal shows. Only the server reads or writes it
       (firestore.rules); the player never needs it, because...
     - ...the account carries the custom claim fri: true (merged with its other claims, as setMod and setAmb do), so the
       invited player's own game knows from the sign-in token it already fetches on every load: no read for anybody.
   Nothing else changes for the player yet. Entering needs the test accounts of a later PR: until then the game shows
   the invitation and says the Forbidden Reach opens soon. No region data exists anywhere yet; when it does, it lives
   apart from the real world (docs/forbidden-reach.md, "Where the region's data lives").
   Every change is in the admin audit log (fr_invited, fr_uninvited). Closing the account deletes the invitation
   (functions/accounts.js). */
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

/* the region's id, kept out of every list of real regions (firestore.rules region(), civic-data.json) */
export const FR_REGION = 'forbidden';
/* about 30 testers are planned (the design, 345); room for twice that */
export const FR_CAP = 60;
export const FR_ADMIN_OPS = ['frList', 'frInvite', 'frUninvite'];
const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
/* names compared as players see them: case, accents and spacing aside */
export const frKey = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const uidOf = v => { const s = text(v); if (!s || s.includes('/')) throw new HttpsError('invalid-argument', 'Choose a nation.'); return s; };

async function audit(db, actor, action, target, name, reason) {
  await db.collection('adminAudit').doc().set({ actor, action, target, ...(name ? { name } : {}), reason, outcome: 'completed', at: FieldValue.serverTimestamp() });
}
async function userOf(uid) {
  try { return await getAuth().getUser(uid); } catch (e) { if (e.code === 'auth/user-not-found') return null; throw e; }
}
/* the claim set or taken away, every other claim kept */
async function setClaim(u, on) {
  const claims = { ...(u.customClaims || {}) };
  if (on) claims.fri = true; else delete claims.fri;
  await getAuth().setCustomUserClaims(u.uid, claims);
}
/* a nation typed by name: exactly one nation of that name, as typed (a few reads), or else as the console's own player
   search finds it (find, functions/admin.js: its directory of every summary, kept a minute), case and accents aside */
async function byName(db, name, find) {
  const exact = await db.collection('summaries').where('name', '==', name).limit(5).get();
  const hits = exact.size ? exact.docs.map(d => ({ uid: d.id, name: d.get('name') }))
    : ((await find(name)).players || []).filter(p => frKey(p.name) === frKey(name));
  if (!hits.length) throw new HttpsError('not-found', `No nation is called ${name}. Search for it and choose it from the list.`, { code: 'fr_none' });
  if (hits.length > 1) throw new HttpsError('failed-precondition', `${hits.length} nations are called ${name}. Search for it and choose the right one.`, { code: 'fr_many' });
  return hits[0].uid;
}

async function frList(db) {
  const qs = await db.collection('frInvites').orderBy('t', 'desc').limit(FR_CAP * 2).get();
  const ids = qs.docs.map(d => d.id), now = {};
  for (let i = 0; i < ids.length; i += 100)
    for (const n of await db.getAll(...ids.slice(i, i + 100).map(u => db.doc('nations/' + u)), { fieldMask: ['name', 'reg'] }))
      now[n.id] = n.exists ? { name: text(n.get('name'), 80), reg: text(n.get('reg'), 40) } : null;
  const rows = qs.docs.map(d => {
    const x = now[d.id];
    return { uid: d.id, name: x ? x.name : text(d.get('name'), 80), reg: x ? x.reg : text(d.get('reg'), 40), t: +d.get('t') || 0, by: text(d.get('by')), gone: !x };
  });
  return { at: Date.now(), cap: FR_CAP, rows };
}

async function frInvite(db, actor, data, find) {
  let uid;
  if (data.uid) uid = uidOf(data.uid);
  else {
    const typed = text(data.name, 80);
    if (!typed) throw new HttpsError('invalid-argument', 'Type the name of a nation, or choose one.');
    uid = await byName(db, typed, find);
  }
  const [nat, ban, was] = await db.getAll(db.doc('nations/' + uid), db.doc('bans/' + uid), db.doc('frInvites/' + uid));
  if (!nat.exists) throw new HttpsError('failed-precondition', 'That player has no nation just now, so there is nothing to invite.', { code: 'fr_no_nation' });
  if (ban.exists) throw new HttpsError('failed-precondition', 'That player is banned.', { code: 'fr_banned' });
  const name = text(nat.get('name'), 80), reg = text(nat.get('reg'), 40);
  const u = await userOf(uid);
  if (!u) throw new HttpsError('not-found', 'No such player.');
  /* a test account of the later PRs (claim frt) is the Forbidden Reach's own: it is never invited itself */
  if (u.customClaims?.frt) throw new HttpsError('failed-precondition', 'That is a Forbidden Reach test account. Invite the player’s own nation.', { code: 'fr_test' });
  if (was.exists && u.customClaims?.fri === true) return { uid, name, invited: true, already: true };
  if (!was.exists) {
    const n = (await db.collection('frInvites').count().get()).data().count;
    if (n >= FR_CAP) throw new HttpsError('resource-exhausted', `The Forbidden Reach already has ${FR_CAP} invited nations. Uninvite one first.`, { code: 'fr_full' });
    await db.doc('frInvites/' + uid).set({ name, reg, t: Date.now(), by: actor });
  }
  try { await setClaim(u, true); }
  catch (e) { if (!was.exists) await db.doc('frInvites/' + uid).delete().catch(() => {}); throw e; }
  await audit(db, actor, 'fr_invited', uid, name, 'Invited to the Forbidden Reach');
  return { uid, name, invited: true };
}

async function frUninvite(db, actor, data) {
  const uid = uidOf(data.uid), ref = db.doc('frInvites/' + uid), [was, nat] = await db.getAll(ref, db.doc('nations/' + uid));
  const name = text(nat.get('name'), 80) || text(was.get('name'), 80), u = await userOf(uid);
  if (u && u.customClaims?.fri) await setClaim(u, false);
  await ref.delete();
  if (was.exists || u?.customClaims?.fri) await audit(db, actor, 'fr_uninvited', uid, name, 'No longer invited to the Forbidden Reach');
  return { uid, name, invited: false };
}

/* the admin portal's operations (functions/admin.js, admins only) */
export function frAdmin(db, actor, data, find) {
  if (data.op === 'frList') return frList(db);
  if (data.op === 'frInvite') return frInvite(db, actor, data, find);
  if (data.op === 'frUninvite') return frUninvite(db, actor, data);
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}

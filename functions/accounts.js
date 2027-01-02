import crypto from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { onCall } from './callable.js';
import { WARM } from './warm.js';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';
import { getFirestore, defaultDb, isTestCaller, inCaller } from './db.js';
import { getAuth } from 'firebase-admin/auth';
import { identity, eligibility, refuse, registered, nationJSON, banMarks, DAY } from './eligibility.js';
import { visitStep } from './visits.js';
import { frForget, frDropAcct, frEnter, frLeave, FR_SHUT_OPS } from './forbidden.js';
import { frToolReach } from './forbidden-tools.js';
import { liftBan } from './bans.js';
import { forgetDiscord, discordStep } from './discord.js';
import { shopStep, forgetShop } from './shop.js';
import { marksForget } from './region-marks.js';
import { mailStep, mailUnsub, forgetMail, recoveryMail, signinMail } from './mail.js';
import { noteGone, forgetGone } from './gone.js';
import { onceUse, forgetOnce } from './once.js';
import { lettersStep, forgetLetters } from './letters.js';
import { forgetAlmanac } from './almanac.js';
import { alDrop, alForgetReactions } from './alliances.js';
import { faForget } from './diplomacy.js';
import { trDrop } from './treaties.js';
import { bdDrop } from './borders.js';
import { ldDrop } from './land.js';
import { scForget } from './supply.js';
import { jvDrop } from './ventures.js';
import { gwDrop } from './gateway.js';
import { rdForget } from './riddles.js';
import { rmbForget, cbForget } from './board.js';
import { rcForget, rcHeldForget } from './regionchat.js';
import { mtForget } from './mentors.js';
import { lookForget } from './looks.js';
import { fcForget } from './flagcomp-forget.js';
import { ctForget } from './certamen.js';
import { ppForget } from './parpari.js';
import { fuForget } from './flagup.js';
import DATA from './civic-data.json' with { type: 'json' };
import { pace, ipRule } from './pace.js';
import { supportStep } from './support.js';
import { recruit, recruitOpen, recruitStep, recruitMine, recruitNote, joinLink, joinCard, recruitForget } from './recruit.js';
import { surveyStep } from './survey.js';
import { caGateOp } from './ca-gate.js';
import { serverBuild } from './build-id.js';

const clean = value => typeof value === 'string' ? value.toUpperCase().replace(/[\s-]/g, '') : '';
/* Recruiting: functions/recruit.js (the ops below pass through) */
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
/* How a Registered Nation signs in, in the words of the game's sign-in buttons (src/shim.js, LINK_OPTIONS), for the
   recovery code of a nation that has linked a sign-in since: the ways, never the address */
const SIGN_INS = [['Google', u => u.providerData.some(p => p.providerId === 'google.com')], ['Discord', u => !!u.customClaims?.dc],
  ['Microsoft', u => u.providerData.some(p => p.providerId === 'microsoft.com')],
  ['email', u => u.emailVerified && u.providerData.some(p => p.providerId === 'password')]];
const orList = list => list.length > 1 ? list.slice(0, -1).join(', ') + ' or ' + list.at(-1) : list[0] || '';
export const signInWays = u => orList(SIGN_INS.filter(([, has]) => has(u)).map(([w]) => w === 'email' ? 'your email address' : w)) || 'its linked sign-in';
export const signInButtons = u => orList(SIGN_INS.filter(([, has]) => has(u)).map(([w]) => `“Continue with ${w}”`)) || 'its sign-in button';
/* The address a player last played from, for the admins' Inspect (functions/admin.js). Only the latest is kept,
   in accountSeen/{uid} {ip, at, exp}, and Firestore deletes it SEEN_DAYS after it was last seen (TTL on exp,
   firestore.indexes.json; the privacy notices say so). Google's front end adds the address a request came from
   to the end of X-Forwarded-For, after anything the browser sent itself, so the last entry is the one to trust. */
const SEEN_DAYS = 90;
function address(raw) {
  const hops = String(raw.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  const ip = String(hops.at(-1) || raw.ip || '').replace(/^::ffff:/, '');
  return /^[\da-f.:]{2,45}$/i.test(ip) ? ip : '';
}
/* run in its caller's context (functions/db.js): a Forbidden Reach test account's call reads and writes the Reach's
   own database, anyone else's (default) */
export const accounts = onCall({ region: 'europe-west1', minInstances: WARM, maxInstances: 10, memory: '256MiB' }, inCaller(async req => {
  // the stop-these-letters link in every letter (src/mail.html) works without signing in
  if (req.data && req.data.op === 'mail' && req.data.step === 'unsub') return mailUnsub(req.data);
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const db = getFirestore(), uid = req.auth.uid, d = req.data || {};
  // functions/pace.js: a game opens with a step or two here; settings, sign-ins and the shop add a few more
  pace([['a:' + uid, 20, 0.5], ...ipRule(req, 'ai', 200, 10)]);
  // the ship-dark gate (functions/ca-gate.js): an op of Operation Citadel Ares is refused outside the Forbidden Reach while
  // its part is off; any other op reads nothing here
  await caGateOp(db, req.auth, d.op);
  /* The Forbidden Reach (docs/forbidden-reach.md; part 0, PR 6): a holder's way in, and the way home. frEnter hands
     back a custom token for their test account, which the page signs in on a second Firebase app, so the real session
     is never signed out; frLeave ends that test session behind it. */
  if (d.op === 'frEnter') return frEnter(req.auth, uid);
  if (d.op === 'frLeave') return frLeave(req.auth, uid);
  /* tester tools (functions/forbidden-tools.js; part 0, PR 12), from inside the Reach: an admin's own test account */
  if (d.op === 'frTool') return frToolReach(req.auth, d);
  /* the server's own build, for a Forbidden Reach bug report's technical details (part 0, PR 14b): a test account's
     question, or an admin's, and nobody else's. It reads nothing. */
  if (d.op === 'frBuild') {
    if (!isTestCaller(req.auth) && req.auth.token.admin !== true) throw new HttpsError('permission-denied', 'That is asked from the Forbidden Reach.', { code: 'fr_only' });
    return { build: serverBuild() };
  }
  /* and what a test account may not ask for here: every op that acts outside the Reach, on the real world's accounts,
     addresses, payments or invitations. Its own game asks for none of them */
  if (isTestCaller(req.auth) && FR_SHUT_OPS.includes(d.op)) throw new HttpsError('failed-precondition', 'That is not done from the Forbidden Reach.', { code: 'fr_outside' });
  if (d.op === 'recover') {
    // Both a caller and IP budget: creating fresh anonymous accounts does not bypass guessing limits.
    const ip = digest(String(req.rawRequest.ip || 'unknown'));
    const now = Date.now(), limits = [db.doc('recoveryLimits/u_' + uid), db.doc('recoveryLimits/i_' + ip)];
    await db.runTransaction(async tx => {
      const docs = await tx.getAll(...limits);
      const counts = docs.map(s => s.exists && now - s.get('at') < 3600000 ? s.get('count') : 0);
      if (counts[0] >= 10 || counts[1] >= 100) throw new HttpsError('resource-exhausted', 'Too many recovery attempts. Try again in an hour.');
      docs.forEach((s, i) => tx.set(s.ref, { at: s.exists && now - s.get('at') < 3600000 ? s.get('at') : now, count: counts[i] + 1, exp: Timestamp.fromMillis(now + 7200000) }));
    });
    const code = clean(d.code), hash = digest(code), s = await db.doc('guestRecovery/' + hash).get();
    const fail = () => refuse('invalid_recovery', 'That recovery code is invalid or no longer available. Check the code and try again.');
    if (!/^EDC[A-F0-9]{40}$/.test(code) || !s.exists) fail();
    let u;
    try { u = await getAuth().getUser(s.get('uid')); } catch { fail(); }
    if (u.disabled || u.metadata.creationTime !== s.get('generation')) fail();
    const a = await db.doc('accountIdentity/' + u.uid).get(), n = await db.doc('nations/' + u.uid).get();
    if (!a.exists || a.get('recoveryHash') !== hash || !n.exists || a.get('nationGeneration') !== n.createTime.toMillis()) fail();
    // The nation's own, current code, but the nation has linked a sign-in since: a code never opens a Registered Nation.
    // Saying so (and how it signs in, never the address) spares its player trying the code until the limit above; only
    // the code's holder learns it, and a guessed code still reads as invalid.
    if (registered(u)) refuse('recovery_linked', `${n.get('name') ? `“${String(n.get('name')).slice(0, 60)}”` : 'This nation'} now signs in with ${signInWays(u)}, so its guest recovery code no longer works. Sign in that way instead, with ${signInButtons(u)}.`);
    // A code proves access to the existing guest identity, never registration or political eligibility.
    return { token: await getAuth().createCustomToken(u.uid, { guestRecovery: true }) };
  }
  // a one-time sign-in link an admin made (functions/once.js): its caller is whatever this browser has, as with 'recover'
  if (d.op === 'once') return onceUse(db, uid, d, digest(String(req.rawRequest.ip || 'unknown')));
  if (d.op === 'discord') return discordStep(uid, d);
  if (d.op === 'shop') return shopStep(uid, d);
  if (d.op === 'mail') return mailStep(uid, d, String(req.rawRequest?.ip || ''));
  // "Sign in with email": the link, sent by the Herald from our own address (functions/mail.js)
  if (d.op === 'signinMail') return signinMail(db, uid, d, String(req.rawRequest?.ip || ''));
  if (d.op === 'letters') return lettersStep(uid, d);
  // a nation about to be dissolved by its own browser: a copy for the admins' Recently dissolved (functions/gone.js),
  // or, deleted with its account, a line naming it
  if (d.op === 'gone') return noteGone(db, uid, d);
  // a new visitor's first visit, step by step: a day's totals, nothing about the visitor (functions/visits.js)
  if (d.op === 'visit') return visitStep(db, req.auth, d);
  // the player's side of a support ticket (functions/support.js); before identity(), so a banned player can still
  // write back about their appeal
  if (d.op === 'support') return supportStep(db, uid, d);
  // A timed ban that has run out (functions/admin.js, BAN_DAYS): the player's own game asks for it to be lifted when it
  // reads `until` on its ban and the time has passed. The server checks the time itself and lifts nothing early, so the
  // call is safe to make from anywhere; the marks on the account's sign-ins go with it, as an admin's Unban does. The
  // alerts job sweeps up the bans of players who never come back (functions/alerts.js).
  if (d.op === 'banExpired') {
    const ref = db.doc('bans/' + uid), ban = await ref.get(), until = +ban.get('until') || 0, now = Date.now();
    if (!ban.exists) return { lifted: false, banned: false };
    if (!until || until > now) return { lifted: false, banned: true, until };
    await liftBan(db, uid, { reason: 'The ban ran out', at: FieldValue.serverTimestamp() });
    return { lifted: true, banned: false };
  }
  if (d.op === 'seen') {
    // Once a page load (src/shim.js, seenCheck); the same address writes at most once an hour, moving the expiry with it.
    const ip = address(req.rawRequest), ref = db.doc('accountSeen/' + uid), now = Date.now(), last = await ref.get();
    if (ip && !(last.get('ip') === ip && now - last.get('at') < 3600000)) await ref.set({ ip, at: now, exp: Timestamp.fromMillis(now + SEEN_DAYS * 86400000) });
    return { ok: true };
  }
  if (d.op === 'close') {
    // The player's browser has deleted the nation, posts and tickets (src/shim.js, doDelete); this ends the
    // account itself, which a browser may only do just after signing in, and frees a linked Discord account.
    // The address it last played from, the staff's notes on it (functions/admin.js) and what it owns from the
    // shop (functions/shop.js, which first ends any subscription) go with it.
    if ((await db.doc('nations/' + uid).get()).exists) refuse('nation_exists', 'Delete the nation first.');
    // A banned account may close, but its sign-ins stay marked (functions/eligibility.js, identityHashes): signing in
    // with them again makes a new account that is banned as well. Bans from before the marks get them here.
    if ((await db.doc('bans/' + uid).get()).exists) {
      const b = db.batch(), t = Date.now();
      for (const h of await banMarks(uid)) b.set(db.doc('banIds/' + h), { u: uid, t });
      await b.commit();
    }
    await forgetShop(uid);
    await marksForget(db, uid);
    // and the pacing of its posts, reports, tickets and bug reports, which players may not delete (firestore.rules), and
    // what it said of the guide's topics (helpUse)
    await Promise.all(['srvPgTk/', 'srvPgOf/', 'accountSeen/', 'recruitTrail/', 'staffNotes/', 'watch/', 'limits/', 'rlimits/', 'slimits/', 'blimits/', 'llimits/', 'cbPace/', 'rcPace/', 'gifPace/', 'rcMute/', 'rcNote/', 'rcHello/', 'ambassadors/', 'wikiAdmins/', 'ambGreet/', 'ambCred/', 'helpUse/', 'rpSignup/', 'rpMember/', 'rpTicket/', 'commended/', 'svy/'].map(c => db.doc(c + uid).delete()));
    // its Forbidden Reach role's record, the private test region's, and its copy in that region's own database
    // (functions/forbidden.js). The record is the real world's, in (default) whoever calls (functions/db.js), and a
    // Forbidden Reach test account holds no role
    if (!isTestCaller(req.auth)) {
      await defaultDb().doc('frRole/' + uid).delete();
      await frForget(uid);
      /* and the test account the Reach made for it, with its nation there (PR 6) */
      await frDropAcct(uid);
    }
    // a mentor's role, duty, application, stats and letters from the team (functions/mentors.js); the help requests it
    // asked go, and those it held as a mentor go back to the queue
    await Promise.all(['mentors/', 'mentorDuty/', 'mentorApps/', 'mentorStats/'].map(c => db.doc(c + uid).delete()));
    await db.recursiveDelete(db.collection('mentorMail/' + uid + '/items'));
    await mtForget(db, uid);
    // the requests to observe a nation, asked and answered, and any permission still running (functions/looks.js)
    await lookForget(db, uid);
    await forgetDiscord(uid);
    await forgetMail(uid);
    // its words on its invitation and its /join/ link with the picture (functions/recruit.js)
    await recruitForget(db, uid);
    // its one-time sign-in links and their record (functions/once.js)
    await forgetOnce(db, uid);
    // copies of nations it dissolved (functions/gone.js); their lines, naming them, stay until they expire
    await forgetGone(db, uid);
    // the counts, blocks and read receipts of its letters, and its devices' push subscriptions (functions/letters.js)
    await forgetLetters(uid);
    // its Almanac reminders and calendar link (functions/almanac.js)
    await forgetAlmanac(db, uid);
    // its place in an alliance (functions/alliances.js), and the pacing of its alliance channel posts
    await alDrop(db, uid);
    // the treaties it was party to (functions/treaties.js)
    await trDrop(db, uid);
    // the border agreements it was party to (functions/borders.js)
    await bdDrop(db, uid);
    // the land deals it was party to (functions/land.js): open ones called off, finished ones gone
    await ldDrop(db, uid);
    // the Supply Caches it sent and received, with their messages (functions/supply.js)
    await scForget(db, uid);
    // the joint ventures it took part in (functions/ventures.js)
    await jvDrop(db, uid);
    // and its links with other regions (functions/gateway.js)
    await gwDrop(db, uid);
    // its guesses at the riddles of the week, and its name among their first solvers (functions/riddles.js)
    await rdForget(db, uid);
    // the @mentions waiting in its bell (functions/board.js)
    await db.recursiveDelete(db.collection('mentions/' + uid + '/m'));
    await db.recursiveDelete(db.collection('bugLetters/' + uid + '/items'));
    // its lines in the alliance channels and the region chats (functions/regionchat.js)
    const chat = await db.collectionGroup('chat').where('a', '==', uid).get();
    if (!chat.empty) { const w = db.bulkWriter(); await Promise.all([Promise.all(chat.docs.map(c => w.delete(c.ref))), w.close()]); }
    // and its lines held for a moderator, with their pictures (functions/regionchat.js, rcHold)
    await rcHeldForget(db, uid);
    await db.doc('alPace/' + uid).delete();
    // its reactions on the region boards (functions/board.js)
    await rmbForget(db, uid, DATA.regions.map(r => r.id));
    // and on the Community Board: its reactions, the topics it followed and its board profile
    await cbForget(db, uid);
    // and in the region chats (functions/regionchat.js)
    await alForgetReactions(db, uid);
    // its diplomatic forum posts, its record for the diplomatic achievements and its pacing (functions/diplomacy.js);
    // its lines in a diplomatic channel went with the chat lines above
    await faForget(db, uid);
    await rcForget(db, uid, DATA.regions.map(r => r.id));
    // the retired flag competition's records: its scores, reports and draft, and its name in the halls (functions/flagcomp-forget.js)
    await fcForget(db, uid);
    await ctForget(db, uid).catch(() => {});
    await ppForget(db, uid).catch(() => {});
    // the pictures it uploaded for its flag, and their pacing (functions/flagup.js)
    await fuForget(db, uid);
    // the region newspapers: a Delegate's signature on a paper's name (functions/civic.js, paper) and the account
    // that printed an edition into the archive (papers/, firestore.rules); the name and the editions stay
    const [named, printed] = await Promise.all([db.collection('press').where('by', '==', uid).get(), db.collection('papers').where('by', '==', uid).get()]);
    if (!named.empty || !printed.empty) {
      const w = db.bulkWriter();
      await Promise.all([...named.docs.map(s => w.update(s.ref, { by: FieldValue.delete(), bn: FieldValue.delete() })), ...printed.docs.map(s => w.update(s.ref, { by: '' })), w.close()]);
    }
    await getAuth().deleteUser(uid);
    return { ok: true };
  }
  const who = await identity(uid);
  if (d.op === 'recruit') return recruit(db, who, d, address(req.rawRequest));
  if (d.op === 'recruitOpen') return recruitOpen(db, who, d.by, d.via);
  if (d.op === 'recruitStep') return recruitStep(db, who);
  if (d.op === 'recruitMine') return recruitMine(db, who);
  if (d.op === 'recruitNote') return recruitNote(db, who, d);
  if (d.op === 'joinLink') return joinLink(db, who);
  if (d.op === 'joinCard') return joinCard(db, who, d);
  // the player survey (functions/survey.js): whether one is waiting, put off, declined, or answered
  if (d.op === 'survey') return surveyStep(db, who, d);
  // a guest's recovery code by email (functions/mail.js)
  if (d.op === 'recoveryMail') return recoveryMail(db, who, d, String(req.rawRequest?.ip || ''));
  if (d.op === 'status') {
    const [a, n] = await Promise.all([db.doc('accountIdentity/' + uid).get(), db.doc('nations/' + uid).get()]);
    return { kind: who.registered ? 'registered' : 'guest', hasNation: n.exists, recoveryIssued: a.get('generation') === who.generation && !!(a.get('recoveryIssued') || a.get('recoveryHash')), recoveryVersion: a.get('generation') === who.generation ? a.get('recoveryVersion') || 0 : 0 };
  }
  if (d.op === 'issue' || d.op === 'regenerate') {
    const replace = d.op === 'regenerate';
    if (replace && (!Number.isSafeInteger(d.version) || d.version < 0)) throw new HttpsError('invalid-argument', 'Read the current recovery status first.');
    const code = clean(d.code);
    if (!/^EDC[A-F0-9]{40}$/.test(code)) throw new HttpsError('invalid-argument', 'A recovery code needs 160 random bits.');
    const hash = digest(code);
    return db.runTransaction(async tx => {
      const e = await eligibility(tx, who, { linked: false, hidden: true });
      if (who.registered) refuse('already_registered', 'Registered Nations recover through their linked sign-in.');
      const sameIdentity = e.account.get('generation') === who.generation, previous = sameIdentity ? e.account.get('recoveryHash') : '', version = sameIdentity ? e.account.get('recoveryVersion') || 0 : 0, now = Date.now();
      if (replace) {
        // A lost response retries the same replacement, without revoking a newer key from another tab.
        if (previous === hash && version === d.version + 1) return { ok: true };
        if (version !== d.version) refuse('recovery_changed', 'Your recovery key changed on another device. Start again to generate a new key.');
        if (previous === hash) refuse('same_recovery', 'Generate a different recovery key.');
        if (now - (e.account.get('recoveryRotatedAt') || 0) < 60000) throw new HttpsError('resource-exhausted', 'Wait a minute before regenerating your recovery key again.');
      } else if (sameIdentity && (e.account.get('recoveryIssued') || previous) && previous !== hash) refuse('already_issued', 'Your recovery code was already created. Use Regenerate recovery key from an active Guest session to replace it.');
      const ref = db.doc('guestRecovery/' + hash), existing = await tx.get(ref);
      if (existing.exists && (existing.get('uid') !== uid || existing.get('generation') !== who.generation || replace)) refuse('code_used', 'Generate another recovery code.');
      tx.set(db.doc('accountIdentity/' + uid), { recoveryHash: hash, recoveryIssued: true, generation: who.generation, nationGeneration: e.generation, nationAt: e.born, recoveryVersion: replace ? version + 1 : version, ...(replace ? { recoveryRotatedAt: now } : {}) }, { merge: true });
      // A non-identifying tombstone prevents an old key from ever being reused.
      if (replace && previous) tx.set(db.doc('guestRecovery/' + previous), { revoked: true });
      tx.set(ref, { uid, generation: who.generation, issuedAt: now });
      return { ok: true };
    });
  }
  throw new HttpsError('invalid-argument', 'Unknown account operation.');
}));

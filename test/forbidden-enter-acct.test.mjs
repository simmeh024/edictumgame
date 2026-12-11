// The Forbidden Reach's test accounts, through the Functions emulator as the page calls them (docs/forbidden-reach.md ›
// The pull requests of part 0, 6. Test nations linked to the account):
//   - entering needs the role, its record and "I understand", every time, and a test account cannot enter again;
//   - the account the server makes carries frt and frr and nothing else (fra as well for an admin's own), and the pair
//     that holds the two accounts together is in (default), where no client reads it;
//   - its custom token signs in and founds a nation in forbidden, and a save of its naming a real region is refused;
//   - the ops that act outside the Reach are shut to it, and frLeave ends its session;
//   - its save keeps the player's own nation awake (part 0, PR 8b): fadeHold/{holder} in (default), at the time of the
//     save, at most once an hour and never over a hold an admin set;
//   - the role taken away disables it and revokes its sessions; given again, it is enabled;
//   - closing the real account deletes it, its nation in the Reach and the pair.
// The page's side is test/forbidden-enter.test.mjs and the browser suite test/forbidden-enter-e2e.mjs; the rules of the
// Reach's own database are tested in test/forbidden-db-rules.test.mjs.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { DAY, fadeClock, fadeStage, warnDue } from '../functions/fade-rules.js';
import { fileURLToPath } from 'node:url';
import { serverBuildOf } from '../functions/build-id.js';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REAL_REG = 'mistral', FR_REG = 'forbidden';
const tag = () => Math.random().toString(36).slice(2, 8);

const DB = await import('../functions/db.js');
await import('../functions/index.js');
const real = DB.defaultDb(), reach = DB.frDb();

/* ── accounts on the Auth emulator ── */
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
const claimsOf = u => JSON.parse(Buffer.from(u.token.split('.')[1], 'base64url').toString('utf8'));
async function fresh(u) {
  const t = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  u.token = (await t.json()).id_token;
  return u;
}
async function setClaims(uid, claims) {
  assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
}
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken };
  if (claims) { await setClaims(me.uid, claims); await fresh(me); }
  return me;
}
/* signed in by a custom token, as the page does on its second Firebase app (src/shim.js frEnterGo) */
async function signInWith(token) {
  const r = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake', { token, returnSecureToken: true })).json();
  assert.ok(r.idToken, 'the custom token signs in: ' + JSON.stringify(r).slice(0, 200));
  const u = { token: r.idToken, refreshToken: r.refreshToken };
  u.uid = claimsOf(u).user_id || claimsOf(u).sub; /* the answer to a custom token names no uid: its token does */
  return u;
}
const lookup = async uid => (await (await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, { localId: [uid] }, OWNER)).json()).users?.[0] || null;
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
const fails = async (p, code) => { try { await p; assert.fail('it should have been refused (' + code + ')'); } catch (e) { assert.equal(e.code, code, e.message); return e; } };

/* a holder of the role: a registered account (a linked Discord account stands in), a nation, the role as the admin
   console gives it, and "I understand" pressed unless asked otherwise */
let ADMIN = null;
async function holder({ admin = false, ack = true, name = '' } = {}) {
  ADMIN = ADMIN || await user({ admin: true });
  const u = await user({ dc: tag(), ...(admin ? { admin: true } : {}) });
  u.nation = name || 'Valoria ' + tag();
  await real.doc('nations/' + u.uid).set({ name: u.nation, reg: REAL_REG, pop: 5, updatedAt: Date.now() });
  const r = await call(ADMIN, 'adminConsole', { op: 'setFr', uid: u.uid, on: true });
  assert.equal(r.fr, true);
  await fresh(u);
  if (ack) await real.doc('frRole/' + u.uid).set({ ok: new Date() }, { merge: true });
  return u;
}
const role = (u, on) => call(ADMIN, 'adminConsole', { op: 'setFr', uid: u.uid, on });

/* a first save as src/shim.js sends it: a founding in the region named */
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
function saveOf(reg, name) {
  const nation = { reg, name, pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev: 0, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}
const has = async (db, path) => (await db.doc(path).get()).exists;

test('entering needs the role, its record and “I understand”, and a test account never enters again', async () => {
  const nobody = await user({ dc: tag() });
  await real.doc('nations/' + nobody.uid).set({ name: 'Outsider ' + tag(), reg: REAL_REG });
  await fails(call(nobody, 'accounts', { op: 'frEnter' }), 'fr_none');
  /* the role, but "I understand" not pressed */
  const early = await holder({ ack: false });
  await fails(call(early, 'accounts', { op: 'frEnter' }), 'fr_ack');
  /* pressed, and then banned */
  await real.doc('frRole/' + early.uid).set({ ok: new Date() }, { merge: true });
  await real.doc('bans/' + early.uid).set({ note: 'for the test', t: Date.now() });
  await fails(call(early, 'accounts', { op: 'frEnter' }), 'fr_banned');
  await real.doc('bans/' + early.uid).delete();
  /* the role taken away, with a token that still carries the claim: the record is gone, so the way in is shut */
  const gone = await holder();
  await role(gone, false);
  await fails(call(gone, 'accounts', { op: 'frEnter' }), 'fr_none');
  /* and a test account cannot enter from inside */
  const u = await holder(), r = await call(u, 'accounts', { op: 'frEnter' });
  const t = await signInWith(r.token);
  await fails(call(t, 'accounts', { op: 'frEnter' }), 'fr_inside');
});

test('the account the server makes: its claims, the pair that holds it, and the name it proposes', async () => {
  const u = await holder({ name: 'Nominal ' + tag() });
  const r = await call(u, 'accounts', { op: 'frEnter' });
  assert.equal(r.name, u.nation, 'the test nation’s name is proposed from the player’s own');
  assert.equal(r.admin, false); assert.equal(r.made, true);
  assert.ok(r.uid && r.uid !== u.uid, 'an account of its own');
  /* the pair, in (default) and nowhere else */
  assert.equal((await real.doc('frAcct/' + u.uid).get()).get('uid'), r.uid);
  assert.equal((await real.doc('frOf/' + r.uid).get()).get('uid'), u.uid);
  assert.equal(await has(reach, 'frAcct/' + u.uid), false, 'the pair is the real world’s');
  assert.equal(await has(reach, 'frOf/' + r.uid), false);
  /* its claims, as its own token carries them */
  const t = await signInWith(r.token), c = claimsOf(t);
  assert.equal(c.frt, u.uid, 'whose test account it is');
  assert.equal(c.frr, 1, 'registered, as its holder is');
  assert.equal(c.fra, undefined, 'no admin tools: its holder is no admin');
  assert.equal(c.admin, undefined); assert.equal(c.mod, undefined); assert.equal(c.fr, undefined);
  assert.equal((await lookup(r.uid)).displayName, 'Forbidden Reach test account', 'and the console says what it is');
  /* entering again is the same account, and the pair is left as it was */
  const again = await call(u, 'accounts', { op: 'frEnter' });
  assert.equal(again.uid, r.uid); assert.equal(again.made, false);
  assert.equal((await real.doc('frAcct/' + u.uid).get()).get('t'), (await real.doc('frAcct/' + u.uid).get()).get('t'));
});

test('an admin’s own test account has the Reach’s tools, and the real world’s none', async () => {
  const u = await holder({ admin: true });
  const r = await call(u, 'accounts', { op: 'frEnter' });
  assert.equal(r.admin, true);
  const t = await signInWith(r.token), c = claimsOf(t);
  assert.equal(c.fra, 1, 'the Reach’s own tools, which only that database’s rules honour');
  assert.equal(c.admin, undefined, 'and never the real world’s'); assert.equal(c.mod, undefined);
  /* so the admin portal is shut to it, claim and all */
  let refused = false;
  try { await call(t, 'adminConsole', { op: 'frRoles' }); } catch (e) { refused = true; }
  assert.ok(refused, 'the admin console refuses a test account');
});

test('the token founds a nation in the Reach, and that account saves nowhere else', async () => {
  const u = await holder(), r = await call(u, 'accounts', { op: 'frEnter' });
  const t = await signInWith(r.token), name = 'Reach ' + tag();
  const saved = await call(t, 'civic', saveOf(FR_REG, name));
  assert.ok(saved && saved.ok !== false, 'the founding goes through: ' + JSON.stringify(saved).slice(0, 200));
  assert.equal(await has(reach, 'nations/' + r.uid), true, 'in the Reach’s database');
  assert.equal(await has(real, 'nations/' + r.uid), false, 'and nowhere in the real world');
  assert.equal((await reach.doc('nations/' + r.uid).get()).get('reg'), FR_REG);
  assert.equal(await has(real, 'nations/' + u.uid), true, 'the player’s own nation is where it was');
  assert.equal((await real.doc('nations/' + u.uid).get()).get('name'), u.nation, 'and as it was');
  /* a save of its naming a real region is refused (functions/civic.js saveRegion) */
  let bad = '';
  try { await call(t, 'civic', saveOf(REAL_REG, 'Trespass ' + tag())); } catch (e) { bad = e.status; }
  assert.equal(bad, 'INVALID_ARGUMENT', 'a test account’s save naming a real region is refused');
  /* the ops that act outside the Reach are shut to it, and the way home is not */
  await fails(call(t, 'accounts', { op: 'shop', step: 'state' }), 'fr_outside');
  await fails(call(t, 'accounts', { op: 'close' }), 'fr_outside');
  assert.deepEqual(await call(t, 'accounts', { op: 'frLeave' }), { ok: true, had: true });
  assert.ok((await real.doc('frAcct/' + u.uid).get()).get('left') > 0, 'and it is noted');
});

/* Fading (part 0, PR 8b): a test nation's save credits its player's own nation with a hold on its fade clock, in
   (default), so a fortnight in the Reach never costs them the nation they left behind (functions/forbidden.js
   frCredit). The hold stands in for a save: the clock counts one as the nation having been seen. */
test('a test nation’s save keeps the player’s own nation awake', async () => {
  const u = await holder(), r = await call(u, 'accounts', { op: 'frEnter' });
  const t = await signInWith(r.token), before = Date.now();
  const saved = await call(t, 'civic', saveOf(FR_REG, 'Awake ' + tag()));
  const hold = await real.doc('fadeHold/' + u.uid).get(), now = Date.now();
  assert.equal(hold.exists, true, 'the hold is written for the player’s own nation');
  assert.equal(hold.get('fr'), 1, 'marked as the Reach’s own credit');
  assert.equal(hold.get('reg'), REAL_REG, 'in the region their nation is in, whose holds their own game listens to');
  assert.ok(hold.get('u') >= before && hold.get('u') <= now, 'at the time of the save: ' + hold.get('u'));
  assert.equal(await has(reach, 'fadeHold/' + u.uid), false, 'and nothing of it in the Reach’s own database');
  /* so a nation nobody has saved for 40 days is Active all the while, and owed no warning letter */
  const c = fadeClock({}, now - 40 * DAY, hold.get('u'), now);
  assert.equal(fadeStage(c, now), 'active');
  assert.equal(warnDue(c, now), 0);
  /* the next save of the same hour writes nothing: one write an hour is all a clock in days needs (a second apart,
     which is as often as the rules let a nation be saved at all) */
  await real.doc('fadeHold/' + u.uid).set({ u: hold.get('u'), reg: REAL_REG, fr: 1, mark: 'untouched' });
  await new Promise(r => setTimeout(r, 1200));
  await call(t, 'civic', { ...saveOf(FR_REG, 'Awake again ' + tag()), rev: saved.rev });
  assert.equal((await real.doc('fadeHold/' + u.uid).get()).get('mark'), 'untouched', 'the hold is left as it was');
});

test('and never over a hold an admin set, nor for a player with no nation of their own', async () => {
  /* an admin's hold is longer and says why: nothing here shortens it or takes its note away */
  const u = await holder(), until = Date.now() + 5 * DAY;
  const set = { u: until, reg: REAL_REG, name: u.nation, note: 'Looking into a report', by: 'an-admin', t: Date.now() };
  await real.doc('fadeHold/' + u.uid).set(set);
  const r = await call(u, 'accounts', { op: 'frEnter' }), t = await signInWith(r.token);
  await call(t, 'civic', saveOf(FR_REG, 'Held ' + tag()));
  const after = (await real.doc('fadeHold/' + u.uid).get()).data();
  assert.equal(after.u, until, 'the admin’s hold stands');
  assert.equal(after.note, set.note, 'with its note');
  assert.equal(after.fr, undefined, 'and is not turned into a credit');
  /* and a player whose own nation is gone has nothing to keep awake */
  const v = await holder(), vr = await call(v, 'accounts', { op: 'frEnter' });
  await real.doc('nations/' + v.uid).delete();
  await call(await signInWith(vr.token), 'civic', saveOf(FR_REG, 'Nobody ' + tag()));
  assert.equal(await has(real, 'fadeHold/' + v.uid), false, 'no hold is written, and no nation is made');
  assert.equal(await has(real, 'nations/' + v.uid), false);
});

test('the role taken away disables the test account; given again, it is enabled with its nation still there', async () => {
  const u = await holder(), r = await call(u, 'accounts', { op: 'frEnter' });
  const t = await signInWith(r.token), name = 'Shut ' + tag();
  await call(t, 'civic', saveOf(FR_REG, name));
  await role(u, false);
  assert.equal((await lookup(r.uid)).disabled, true, 'disabled');
  assert.equal(await has(reach, 'frRole/' + u.uid), false, 'and its holder’s copy of the role is gone from the Reach');
  /* its calls are refused with the token it already has (functions/eligibility.js identity) */
  let why = '';
  try { await call(t, 'accounts', { op: 'status' }); } catch (e) { why = e.code || e.status; }
  assert.equal(why, 'account_disabled');
  /* and the role again opens it, with the test nation as it was */
  await role(u, true);
  assert.equal((await lookup(r.uid)).disabled, false, 'enabled again');
  await fresh(u);
  await real.doc('frRole/' + u.uid).set({ ok: new Date() }, { merge: true });
  const back = await call(u, 'accounts', { op: 'frEnter' });
  assert.equal(back.uid, r.uid, 'the same test account');
  assert.equal((await reach.doc('nations/' + r.uid).get()).get('name'), name, 'and the same test nation');
});

test('closing the real account takes the test account, its nation in the Reach and the pair with it', async () => {
  const u = await holder(), r = await call(u, 'accounts', { op: 'frEnter' });
  const t = await signInWith(r.token);
  await call(t, 'civic', saveOf(FR_REG, 'Leaving ' + tag()));
  assert.equal(await has(reach, 'nations/' + r.uid), true);
  /* the player's browser deletes their nation first, as it always must */
  await real.doc('nations/' + u.uid).delete();
  assert.deepEqual(await call(u, 'accounts', { op: 'close' }), { ok: true });
  assert.equal(await lookup(r.uid), null, 'the test account is gone');
  assert.equal(await has(real, 'frAcct/' + u.uid), false);
  assert.equal(await has(real, 'frOf/' + r.uid), false);
  assert.equal(await has(reach, 'nations/' + r.uid), false, 'with its nation in the Reach');
  assert.equal(await has(reach, 'summaries/' + r.uid), false);
  assert.equal(await has(real, 'frRole/' + u.uid), false, 'and the role’s record, as PR 1 had it');
  assert.equal(await has(reach, 'frRole/' + u.uid), false);
});

/* the server's own build, for a Reach bug report's technical details (part 0, PR 14b): a hash of its own source, told to
   a test account and to an admin, and to nobody else */
test('the server tells a test account its own build, and an admin, and nobody else', async () => {
  const want = serverBuildOf(fileURLToPath(new URL('../functions/', import.meta.url)));
  const u = await holder(), t = await signInWith((await call(u, 'accounts', { op: 'frEnter' })).token);
  assert.deepEqual(await call(t, 'accounts', { op: 'frBuild' }), { build: want });
  assert.deepEqual(await call(ADMIN, 'accounts', { op: 'frBuild' }), { build: want });
  await fails(call(u, 'accounts', { op: 'frBuild' }), 'fr_only');
});

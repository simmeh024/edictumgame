// The server picks the database by caller (functions/db.js, docs/forbidden-reach.md › Where the region's data lives; part
// 0, PR 4). A call made by a Forbidden Reach test account (the claim frt on its token) reads and writes the database
// forbidden; every other call, and everything with no caller, reads and writes (default). Here, on the emulators:
//   - db.js itself: no context is (default), only a non-empty string frt is the Reach, and one cache is kept per database;
//   - through the Functions emulator, ops of civic, accounts and the referee called by a real account change nothing in
//     forbidden, and the same ops called by a test account change nothing in (default) (both databases are snapshot
//     before and after) and land in forbidden; a test account cannot use the admin console;
//   - forgetting a test account's army takes its records from forbidden, never the same uid's in (default), and the ops
//     that would act outside the Reach are refused to it (part 0, PR 6);
//   - the one exception, named document by document: a test nation's save credits its holder's own nation with a hold
//     on its fade clock, fadeHold/{holder} in (default) (part 0, PR 8b);
//   - in one process, the real handlers called by real and test accounts at once, interleaved, keep to their own
//     databases, and a cache filled by one kind of caller never answers the other;
//   - a call names a region of its caller's own world, so who is online is asked of the Reach by a test account and
//     of a real region by everyone else, and never the other way about (part 0, PR 8c);
//   - the gate's switches and the exiles' computer nation are read from (default) whoever calls;
//   - nothing in the game calls the page's prototype of the second database (src/shim.js, window.__edictum.frDb).
// The Functions emulator runs one request at a time in a worker and keeps the worker for the next, so calls made one
// after another share a process (and its caches); calls made at once may not, which is why the interleaving is also
// tested in this process, on the same handlers.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { gameSource } from '../game/source.mjs';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REG = 'mistral', NPC = 'npc-mistral-calvessa';
/* The referee and the rest of the server answer from the caller's own world (part 0, PR 6): the real regions' computer
   nations for a real account, the Forbidden Reach's own for a test account, and never the other's. So each kind of
   caller fights its own neighbour here, and its nation is of its own region. */
const FR_NPC = 'npc-forbidden-nullmark';
const isTest = u => !!(u.claims && u.claims.frt);
const npcOf = u => isTest(u) ? FR_NPC : NPC;
/* the region a call may name: a real one for a real account, the Forbidden Reach for a test account, whose game is in
   that region and no other (ownRegion in functions/civic.js; part 0, PR 8c) */
const regOf = u => isTest(u) ? FR_REG : REG;
/* the region a save may name: a real one for a real account, the Forbidden Reach for a test account (functions/civic.js,
   saveRegion; part 0, PR 5). Which region a battle's nation is of is the referee's business, not the save's. */
const FR_REG = 'forbidden';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tag = () => Math.random().toString(36).slice(2, 8);

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
const F = await import('../functions/index.js');
const DB = await import('../functions/db.js');
const { caParts, caForget, CA_DOC } = await import('../functions/ca-gate.js');
const { refreshExileNPC, EXILE_ID, EXILE_EVENT } = await import('../functions/exile-npc.js');
const { resetPace } = await import('../functions/pace.js');
const { resetOnline, regionOnline } = await import('../functions/presence.js');
const real = DB.defaultDb(), reach = DB.frDb();

/* ── accounts on the Auth emulator ── */
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function fresh(u) {
  const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: u.refreshToken }) });
  u.token = (await r.json()).id_token;
  return JSON.parse(Buffer.from(u.token.split('.')[1], 'base64url'));
}
/* a guest; with claims, as its next token carries them. A test account's frt names its holder's real account */
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken, claims: claims || {} };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    await fresh(me);
  }
  return me;
}
const testOf = holder => user({ frt: holder.uid });
/* a callable, through the Functions emulator, as the game calls it (from an address, as Google's front end tells it) */
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
/* the same callable's handler in this process, with the request the platform would hand it (the verified token's claims) */
const run = (u, name, data, ip = '10.0.0.' + (1 + Math.floor(Math.random() * 200))) =>
  F[name].run({ data, auth: { uid: u.uid, token: { ...u.claims } }, rawRequest: { ip, headers: {} } });

/* ── what each op writes ── */
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
/* a first save as src/shim.js sends it: a founding */
function saveOf(u, name, reg = u.claims && u.claims.frt ? FR_REG : REG) {
  const nation = { reg, name, pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev: 0, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}
const recoveryCode = () => 'EDC' + Array.from(webcrypto.getRandomValues(new Uint8Array(20)), v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
/* a nation as the referee's own test writes it, ready to fight */
async function fighter(db, uid, reg = REG) {
  const j = JSON.stringify({ name: 'Fighter ' + uid.slice(0, 5), reg, pop: 12, policies: {} });
  await db.doc('nations/' + uid).set({ v: 1, j, reg, name: 'Fighter ' + uid.slice(0, 5), updatedAt: Date.now(), ts: new Date(), pop: 12, army: 5, cl: 0 });
}
/* a won battle (95% odds, readiness for 14): its seals */
async function victory(fight) {
  for (let i = 0; i < 14; i++) { const r = await fight(200 + i); if (r.ok && r.win) return r; }
  throw new Error('no battle won in 14');
}
/* the game's check of a seal (refVerify in game/edictum.html), against a database's public key */
async function sealedBy(db, uid, r) {
  const k = (await db.doc('referee/pub').get()).get('k');
  const key = await webcrypto.subtle.importKey('spki', Buffer.from(k, 'base64'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(r.s, 'base64url'), new TextEncoder().encode(['edictum-battle-1', uid, r.c, r.t, ''].join('|')));
}

/* ── a database, whole: every document's path and when it last changed ── */
async function snapshot(db) {
  const out = new Map();
  const walk = async cols => {
    for (const col of cols) {
      const refs = await col.listDocuments();
      for (let i = 0; i < refs.length; i += 300) for (const s of await db.getAll(...refs.slice(i, i + 300))) if (s.exists) out.set(s.ref.path, s.updateTime.valueOf());
      for (const ref of refs) await walk(await ref.listCollections());
    }
  };
  await walk(await db.listCollections());
  return out;
}
function unchanged(before, after, what, except = []) {
  const diff = [...new Set([...before.keys(), ...after.keys()])].filter(p => before.get(p) !== after.get(p) && !except.includes(p));
  assert.deepEqual(diff, [], what + ': nothing written, changed or deleted');
}
const has = async (db, path) => (await db.doc(path).get()).exists;
/* every document in db whose path names uid */
async function named(db, uid) {
  return [...(await snapshot(db)).keys()].filter(p => p.split('/').some(s => s === uid || s.startsWith(uid + '_') || s.includes('~' + uid) || s.startsWith(uid + '~')));
}

before(async () => {
  for (const db of [real, reach]) await db.doc('regionStatus/' + REG).delete();
  resetPace();
});

test('db.js: (default) with no caller and for a real one, forbidden only for a test account’s non-empty string frt', async () => {
  assert.equal(DB.dbName(DB.getFirestore()), '(default)', 'no context at all: a scheduled job, a trigger, the webhook');
  assert.equal(DB.getFirestore(), real);
  const as = (token, auth = { uid: 'u', token }) => DB.asCaller(auth, () => DB.dbName(DB.getFirestore()));
  assert.equal(await as({}), '(default)');
  assert.equal(await as({ admin: true, fr: true, fra: 1 }), '(default)', 'an admin, a holder of the role: the real world');
  assert.equal(await as({ frt: 'holder' }), 'forbidden');
  assert.equal(await as({ frt: 'holder', admin: true }), 'forbidden');
  for (const frt of ['', 7, true, null, ['x'], { a: 1 }]) assert.equal(await as({ frt }), '(default)', 'frt ' + JSON.stringify(frt));
  assert.equal(await DB.asCaller(null, () => DB.dbName(DB.getFirestore())), '(default)', 'no auth');
  assert.equal(await DB.asCaller({ uid: 'u' }, () => DB.dbName(DB.getFirestore())), '(default)', 'no token');
  assert.equal(DB.frDb(), reach);
  assert.equal(DB.dbName(reach), 'forbidden');
  assert.throws(() => DB.getFirestore('forbidden'), /takes no argument/, 'a database is named with defaultDb() or frDb()');
  /* only the token decides, never what the request sends */
  const h = DB.inCaller(async req => DB.dbName(DB.getFirestore()));
  assert.equal(await h({ auth: { uid: 'u', token: {} }, data: { frt: 'holder', db: 'forbidden' } }), '(default)');
  assert.equal(await h({ auth: { uid: 'u', token: { frt: 'holder' } }, data: {} }), 'forbidden');
  assert.equal(await h({ auth: null, data: { frt: 'x' } }), '(default)');
  assert.equal(DB.dbName(DB.getFirestore()), '(default)', 'and none is left behind');
  /* one cache per database */
  const c = DB.perDb(() => ({ n: 0 }));
  c(real).n = 1; c(reach).n = 2;
  assert.equal(c(real).n, 1); assert.equal(c(reach).n, 2);
  assert.equal(c({ doc() {} }).n, 1, 'a stand-in without a database id is (default)');
  assert.equal(await DB.asCaller({ uid: 't', token: { frt: 'h' } }, () => c().n), 2, 'with none given, the call’s');
  c.clear(); assert.equal(c(real).n, 0);
  /* interleaved: each context keeps its database across every await */
  const seen = await Promise.all(Array.from({ length: 200 }, (_, i) => DB.asCaller({ uid: 'u' + i, token: i % 2 ? { frt: 'h' } : {} }, async () => {
    const want = i % 2 ? 'forbidden' : '(default)', got = [];
    for (let k = 0; k < 5; k++) { await sleep(Math.random() * 5); await Promise.resolve(); got.push(DB.dbName(DB.getFirestore())); }
    return got.every(g => g === want);
  })));
  assert.ok(seen.every(Boolean), 'no context leaked into another');
});

test('through the Functions emulator: a real account’s ops stay in (default), a test account’s land in forbidden alone', async () => {
  const R = await user(), T = await testOf(R), RB = await user(), TB = await testOf(RB);
  /* the battles' nations, written first, so the snapshots below see only what the ops do */
  await fighter(real, RB.uid); await fighter(reach, TB.uid, FR_REG);
  const code = { R: recoveryCode(), T: recoveryCode() };
  const ops = async (u, b, name, c) => {
    const out = {};
    out.seen = await call(u, 'accounts', { op: 'seen' });
    out.save = await call(u, 'civic', saveOf(u, name));
    out.status = await call(u, 'accounts', { op: 'status' });
    /* a recovery code is a sign-in of its own, and a test account is to have none (part 0, PR 6): it is refused one,
       while a real account's lands in its own database. Its holder's real account has theirs. */
    if (isTest(u)) await assert.rejects(call(u, 'accounts', { op: 'issue', code: c }), e => e.code === 'fr_outside', 'a test account is issued no recovery code');
    else out.issue = await call(u, 'accounts', { op: 'issue', code: c });
    out.online = await call(u, 'civic', { op: 'online', reg: regOf(u) });
    out.state = await call(u, 'civic', { op: 'state' });
    out.won = await victory(c2 => call(b, 'referee', { op: 'battle', d: npcOf(b), c: c2, p: 0.95 }).then(r => ({ ...r, c: c2 })));
    await assert.rejects(call(u, 'adminConsole', { op: 'frRoles' }), e => e.status === 'PERMISSION_DENIED', 'the admin console is for admins');
    return out;
  };

  /* a real account: nothing in forbidden */
  let fr0 = await snapshot(reach);
  const r = await ops(R, RB, 'Realland ' + tag(), code.R);
  unchanged(fr0, await snapshot(reach), 'forbidden, under a real account’s ops');
  assert.equal(r.save.rev, 1); assert.equal(r.status.hasNation, true); assert.deepEqual(r.issue, { ok: true }); assert.equal(r.online.reg, REG);
  assert.ok(r.state.recs.some(x => x.id === R.uid), 'the Assembly sees the real nation');
  for (const p of ['nations/', 'nationx/', 'summaries/', 'accountSeen/', 'accountIdentity/']) assert.ok(await has(real, p + R.uid), p + ' in (default)');
  assert.ok(await has(real, 'armies/' + RB.uid));

  /* A test account: nothing in (default) but the one hold its save credits its holder's own nation with, which is
     that nation's own clock standing still while they test (part 0, PR 8b: functions/forbidden.js frCredit). It is
     the only write of a test account's that lands outside the Reach, which is why it is named here one by one. */
  const def0 = await snapshot(real);
  fr0 = await snapshot(reach);
  const credit = 'fadeHold/' + R.uid;
  const t = await ops(T, TB, 'Reachland ' + tag(), code.T);
  unchanged(def0, await snapshot(real), '(default), under a test account’s ops', [credit]);
  const hold = await real.doc(credit).get();
  assert.ok(hold.exists, 'the save credited the holder’s own nation: ' + credit);
  assert.deepEqual(Object.keys(hold.data()).sort(), ['fr', 'reg', 'u'], 'a time, a region and the mark, and nothing else');
  assert.equal(hold.get('reg'), REG, 'the region their own nation is in');
  assert.ok(!(await has(reach, credit)), 'and nothing of it in the Reach');
  assert.equal(t.save.rev, 1, 'a founding: the Reach knows nothing of the real one'); assert.equal(t.status.hasNation, true);
  assert.equal(t.online.reg, FR_REG, 'who is online, asked of the Reach and answered by it');
  await assert.rejects(call(T, 'civic', { op: 'online', reg: REG }), e => /Choose a region/.test(e.message), 'a test account cannot ask after a real region');
  await assert.rejects(call(R, 'civic', { op: 'online', reg: FR_REG }), e => /Choose a region/.test(e.message), 'nor a real account after the Reach');
  assert.ok(t.state.recs.some(x => x.id === T.uid) && !t.state.recs.some(x => x.id === R.uid), 'the Reach’s Assembly sees the test nation, and not the real one');
  for (const p of ['nations/', 'nationx/', 'summaries/', 'accountSeen/', 'accountIdentity/']) {
    assert.ok(await has(reach, p + T.uid), p + ' in forbidden');
    assert.ok(!(await has(real, p + T.uid)), p + ' not in (default)');
  }
  assert.ok(await has(reach, 'armies/' + TB.uid) && !(await has(real, 'armies/' + TB.uid)));
  assert.ok(await has(reach, 'efo/salt'), 'the Reach’s foundings are grouped with a salt of its own');
  const added = [...(await snapshot(reach)).keys()].filter(p => !fr0.has(p));
  assert.ok(added.length >= 8, 'what the test account wrote is in forbidden: ' + added.join(', '));

  /* the referee's key: the one that sealed each victory is its own database's */
  assert.equal(await sealedBy(real, RB.uid, r.won), true, 'a real victory, by (default)’s key');
  assert.equal(await sealedBy(reach, TB.uid, t.won), true, 'a victory in the Reach, by its own key');
  assert.equal(await sealedBy(real, TB.uid, t.won), false, 'which no real game trusts');
  assert.equal(await sealedBy(reach, RB.uid, r.won), false);
  assert.notEqual((await real.doc('referee/pub').get()).get('k'), (await reach.doc('referee/pub').get()).get('k'));

  /* and a real account after the test account: still (default)'s view */
  const again = await call(R, 'civic', { op: 'state' });
  assert.ok(again.recs.some(x => x.id === R.uid) && !again.recs.some(x => x.id === T.uid));
  assert.equal(await sealedBy(real, RB.uid, await victory(c2 => call(RB, 'referee', { op: 'battle', d: NPC, c: c2, p: 0.95 }).then(x => ({ ...x, c: c2 })))), true);
});

test('forgetting a test account’s army takes its records from forbidden, never the same uid’s in (default), and closing the account is not its to ask', async () => {
  const H = await user(), T = await testOf(H), uid = T.uid;
  const mine = ['accountSeen/', 'recruitTrail/', 'limits/', 'svy/', 'fadeHold/', 'armies/'];
  for (const db of [real, reach]) {
    for (const p of mine) await db.doc(p + uid).set({ seeded: db === real ? 'real' : 'reach', t: 1, u: 1 });
    await db.doc('armies/' + uid + '/log/x').set({ t: 1 });
    await db.collection('mentions/' + uid + '/m').doc('x').set({ t: 1 });
  }
  const def0 = await snapshot(real);
  assert.deepEqual(await call(T, 'referee', { op: 'forget' }), { ok: true });
  /* The account itself is the server's to make and unmake (part 0, PR 6). A test account closing itself would delete
     the account the pair in (default) names and leave that pair pointing at nothing, and the page offers it nowhere
     (its account panel is shut in there), so the op is refused to it. */
  await assert.rejects(call(T, 'accounts', { op: 'close' }), e => e.code === 'fr_outside', 'a test account does not close itself');
  unchanged(def0, await snapshot(real), '(default), under a test account’s forget and the close it is refused');
  assert.ok(!(await has(reach, 'armies/' + uid)), 'armies/ gone from forbidden');
  assert.ok(!(await has(reach, 'armies/' + uid + '/log/x')), 'and the army’s log with it');
  assert.equal((await real.doc('armies/' + uid + '/log/x').get()).exists, true, 'while the same uid’s log in (default) is untouched');
  /* what a close would have taken is still in the Reach: its holder closing their real account takes the account, its
     nation and the pair (functions/forbidden.js frDropAcct, test/forbidden-enter-acct.test.mjs), and the Reach's reset
     clears whatever a test nation left behind, because nothing there counts anywhere */
  assert.ok(!(await has(reach, 'fadeHold/' + uid)), 'the hold on its fading clock goes with the army (forget)');
  for (const p of ['accountSeen/', 'recruitTrail/', 'limits/', 'svy/']) assert.equal((await reach.doc(p + uid).get()).get('seeded'), 'reach', p + ' left in forbidden');
  assert.ok(await has(reach, 'mentions/' + uid + '/m/x'), 'the mentions a close would have taken as well');
  for (const p of mine) assert.equal((await real.doc(p + uid).get()).get('seeded'), 'real', p + ' kept in (default)');
});

test('in one process: real and test accounts’ calls at once, interleaved, each keep to their own database', async () => {
  resetPace();
  const N = 6, R = [], T = [];
  for (let i = 0; i < N; i++) { const h = await user(); R.push(h); T.push(await testOf(h)); }
  for (let i = 0; i < N; i++) { await fighter(real, R[i].uid); await fighter(reach, T[i].uid, FR_REG); }
  const all = [...R.map(u => [u, 'real']), ...T.map(u => [u, 'test'])].sort(() => Math.random() - 0.5);
  /* every caller's calls started together, so the handlers' awaits interleave across callers and callables */
  const results = await Promise.all(all.flatMap(([u, kind]) => [
    run(u, 'accounts', { op: 'seen' }),
    run(u, 'accounts', { op: 'status' }),
    run(u, 'referee', { op: 'battle', d: npcOf(u), c: 300, p: 0.95 }),
    run(u, 'civic', { op: 'online', reg: regOf(u) }),
    run(u, 'referee', { op: 'battle', d: npcOf(u), c: 301, p: 0.95 })
  ]));
  assert.equal(results.length, all.length * 5);
  for (const [u, kind] of all) {
    const own = kind === 'real' ? real : reach, other = kind === 'real' ? reach : real;
    for (const p of ['accountSeen/', 'armies/']) {
      assert.ok(await has(own, p + u.uid), `${kind}: ${p} in its own database`);
      assert.ok(!(await has(other, p + u.uid)), `${kind}: ${p} not in the other`);
    }
    assert.ok((await own.collection('armies/' + u.uid + '/log').get()).size >= 2, kind + ': both battles logged in its own database');
  }
  /* and then a founding each, at once */
  await Promise.all(all.map(([u]) => run(u, 'civic', saveOf(u, 'Busyland ' + tag()))));
  for (const [u, kind] of all) {
    const own = kind === 'real' ? real : reach, other = kind === 'real' ? reach : real;
    assert.ok(await has(own, 'nations/' + u.uid) && !(await has(other, 'nations/' + u.uid)), kind + ' founding in its own database');
  }
});

test('in one process: a cache filled by one kind of caller never answers the other', async () => {
  resetPace(); resetOnline();
  const R = await user(), T = await testOf(R), now = Date.now();
  /* who is online (functions/presence.js): kept a minute for a region (outside the Functions emulator), here for each database */
  await real.doc('saveHealth/fr4-' + R.uid).set({ uid: R.uid, reg: REG, t: new Date(now) });
  await reach.doc('saveHealth/fr4-' + T.uid).set({ uid: T.uid, reg: REG, t: new Date(now) });
  /* the op names the caller's own region now (part 0, PR 8c), so the two databases are asked for one and the same
     region here through the module itself, which is where the answer is kept: that is the answer that must not be
     shared. The op's own path follows below. */
  const on = async u => Object.keys((await DB.asCaller({ uid: u.uid, token: { ...u.claims } }, () => regionOnline(DB.getFirestore(), REG))).u);
  const a = await on(R), b = await on(T), c = await on(R);
  assert.ok(a.includes(R.uid) && !a.includes(T.uid), 'a real caller sees (default)');
  assert.ok(b.includes(T.uid) && !b.includes(R.uid), 'a test caller, straight after, sees forbidden: not the real answer kept');
  assert.deepEqual(c.sort(), a.sort(), 'and the real answer is still the real one');
  /* and through the op, each caller in its own region */
  resetOnline();
  await reach.doc('saveHealth/fr4b-' + T.uid).set({ uid: T.uid, reg: FR_REG, t: new Date(now) });
  assert.ok(Object.keys((await run(R, 'civic', { op: 'online', reg: REG })).u).includes(R.uid), 'a real caller, of a real region');
  assert.ok(Object.keys((await run(T, 'civic', { op: 'online', reg: FR_REG })).u).includes(T.uid), 'a test caller, of the Reach');
  /* the referee's key, kept by the instance: one for each database */
  await fighter(real, R.uid); await fighter(reach, T.uid, FR_REG);
  const rw = await victory(c2 => run(R, 'referee', { op: 'battle', d: npcOf(R), c: c2, p: 0.95 }).then(x => ({ ...x, c: c2 })));
  const tw = await victory(c2 => run(T, 'referee', { op: 'battle', d: npcOf(T), c: c2, p: 0.95 }).then(x => ({ ...x, c: c2 })));
  assert.equal(await sealedBy(real, R.uid, rw), true);
  assert.equal(await sealedBy(reach, T.uid, tw), true, 'not the real key, kept from the call before');
  assert.equal(await sealedBy(real, T.uid, tw), false);
});

test('the gate’s switches and the exiles’ computer nation are the real world’s, whoever calls', async () => {
  const T = { uid: 't', token: { frt: 'h' } };
  /* the switches: given the Reach's database, or called by a test account, caParts reads (default)'s */
  await real.doc(CA_DOC).set({ parts: { ca2: true }, t: 1 });
  await reach.doc(CA_DOC).set({ parts: { ca3: true }, t: 1 });
  try {
    caForget();
    let p = await DB.asCaller(T, () => caParts(DB.getFirestore()));
    assert.equal(p.ca2, true); assert.equal(p.ca3, false, 'never the Reach’s own');
    caForget();
    p = await caParts(reach);
    assert.equal(p.ca2, true); assert.equal(p.ca3, false);
    caForget();
    assert.equal((await caParts(real)).ca2, true);
  } finally {
    await real.doc(CA_DOC).delete(); await reach.doc(CA_DOC).delete(); caForget();
  }
  /* the exiles of Haalesh: a computer nation of Cloudspine for every caller once their event has passed in (default); an
     event in the Reach's database installs nothing */
  const ev = await real.doc('worldEvents/' + EXILE_EVENT).get();
  await reach.doc('worldEvents/' + EXILE_EVENT).set({ phase: 'passed', nation: { id: EXILE_ID, t: 1234, cap: 5, land: [1, 2, 3, 4, 5, 6, 7] } });
  try {
    const got = await DB.asCaller(T, () => refreshExileNPC());
    assert.ok(!got || got.founded !== 1234, 'the Reach’s event is never read');
    assert.deepEqual(got, await refreshExileNPC(), 'a test account reads what everyone reads');
    if (!ev.exists) assert.equal(got, null);
  } finally { await reach.doc('worldEvents/' + EXILE_EVENT).delete(); }
});

test('the page’s handle on the second database: the shim alone calls it, for a tab observing the Reach', () => {
  const shim = read('src/shim.js'), game = gameSource();
  assert.match(shim, /E\.frDb = function \(app\)/, 'src/shim.js has it');
  assert.match(shim, /app\.container\.getProvider\('firestore'\)\.getImmediate\(\{ identifier: id \}\)/, 'through the compat SDK’s provider');
  /* PR 5: boot points an admin's tab observing the Forbidden Reach at that database. PR 6: a tab in the Reach itself
     reads it too, as the holder's test account on the Reach's own Firebase app. PR 14b: the portal's Bug reports page
     reads and answers the Reach's reports there, from an admin's own tab (bugFs, list(more, 'fr')). Nothing else in
     the page uses it */
  assert.equal((shim.match(/\bfrDb\(/g) || []).length, 4, 'the shim calls it four times: twice in boot, twice for the bug desk');
  assert.equal((shim.match(/A\.dbPath === '\(default\)' && E\.frDb\(A\.app\)/g) || []).length, 2, 'the bug desk’s two, from a tab on (default) alone');
  assert.match(shim, /if \(observingFr\(\)\) \{/, 'for a tab observing the Reach');
  assert.match(shim, /if \(inFr\(\)\) \{\n      var frOwn = frApp\(\)/, 'and for a tab in the Reach, on its own app');
  assert.equal((shim.match(/namedDb\(/g) || []).length, 2, 'its helper is called by frDb alone');
  assert.equal(/frDb\s*\(/.test(game), false, 'the game never calls it');
  assert.doesNotMatch(game, /namedDb/, 'nor reaches past it');
});


test('a test nation can use its own region and world chats without reaching the real world', async () => {
  const holder = await user(), tester = await testOf(holder), realPlayer = await user();
  await call(tester, 'civic', saveOf(tester, 'Chat Reach'));
  await call(realPlayer, 'civic', saveOf(realPlayer, 'Chat Real'));
  const sent = await call(tester, 'civic', { op: 'rcPost', reg: FR_REG, x: 'Hello from the Reach' });
  assert.equal(sent.reg, FR_REG);
  assert.equal((await reach.doc(`rchat/${FR_REG}/chat/${sent.id}`).get()).get('x'), 'Hello from the Reach');
  assert.equal(await has(real, `rchat/${FR_REG}/chat/${sent.id}`), false, 'the private region never writes to the real database');
  await call(tester, 'civic', { op: 'rcReact', reg: FR_REG, id: sent.id, k: 'hear' });
  assert.equal((await reach.doc(`rchat/${FR_REG}/chat/${sent.id}`).get()).get('rv')[tester.uid], 'hear');
  await assert.rejects(call(realPlayer, 'civic', { op: 'rcPost', reg: FR_REG, x: 'Not my region' }), e => e.code === 'rc_region');
  await assert.rejects(call(tester, 'civic', { op: 'rcPost', reg: REG, x: 'Not the Reach' }), e => e.code === 'rc_region');
  await sleep(1700);
  const world = await call(tester, 'civic', { op: 'rcPost', reg: 'world', x: 'Hello, test world' });
  assert.equal(world.reg, 'world');
  assert.equal((await reach.doc(`rchat/world/chat/${world.id}`).get()).get('x'), 'Hello, test world');
  assert.equal(await has(real, `rchat/world/chat/${world.id}`), false, 'the shared chat is private to the Reach database');
  await call(tester, 'civic', { op: 'rcDelete', reg: FR_REG, id: sent.id });
  assert.equal(await has(reach, `rchat/${FR_REG}/chat/${sent.id}`), false);
});

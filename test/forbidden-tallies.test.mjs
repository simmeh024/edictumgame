// Nothing of the Forbidden Reach counts in anything real (docs/forbidden-reach.md › The pull requests of part 0, 8c).
// The region keeps its own database, so the real world's records cannot hold a test nation at all; what this test asks
// is the question the plan asks, of the figures themselves. On the emulators:
//   - every figure the real world keeps is taken twice, with the Reach empty and again with a test session as busy as a
//     tester can make it (a founding, saves, lines in its own chat and in the world's and the French one, the Certamen,
//     the survey, going online), and comes out identical: the front page's figures (runHome's own live document), the
//     citizens tally and so the 8.3 billion gift, the day's statistics record, the nations the World Ranking ranks, the
//     Shop's money and funnel records, the Dispatch queue and every shared chat;
//   - the one thing that does move in (default) is the hold a test nation's save credits its player's own nation with
//     (part 0, PR 8b), and it changes no figure: the nation it holds awake was active in its own right;
//   - Auth is one for both databases, so a test account would be counted with the world's players wherever accounts
//     are listed. functions/stats.js gather leaves them out, which is the statistics record and the admin console's
//     Statistics page both;
//   - the busy session really was busy: the Reach's own database holds all of it;
//   - and the ops that would spend money or invite a player are refused to a test account, so no referral, checkout or
//     payment can start in there (part 0, PR 6).
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';
/* the Admin SDK the server's own modules use, from functions/node_modules, as the other jobs' tests take it */
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum';
const AUTH = 'http://' + (process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099');
const FN = `http://${process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001'}/${PROJECT}/europe-west1/`;
const OWNER = { 'content-type': 'application/json', authorization: 'Bearer owner' };
const REG = 'mistral', FR_REG = 'forbidden';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const { gather, snapshot: statsDay } = await import('../functions/stats.js');
const { runHome } = await import('../functions/home.js');
const { homeRegions } = await import('../functions/home-live.js');
const { czSum } = await import('../functions/citizens.js');
const { resetPace } = await import('../functions/pace.js');
const { RC_GAP } = await import('../functions/regionchat.js');
const real = DB.defaultDb(), reach = DB.frDb();

/* ── accounts on the Auth emulator ── */
const post = (url, body, h = { 'content-type': 'application/json' }) => fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
async function user(claims = null) {
  const u = await (await post(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { returnSecureToken: true })).json();
  const me = { uid: u.localId, token: u.idToken, refreshToken: u.refreshToken, claims: claims || {} };
  if (claims) {
    assert.equal((await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: me.uid, customAttributes: JSON.stringify(claims) }, OWNER)).status, 200);
    const r = await fetch(AUTH + '/securetoken.googleapis.com/v1/token?key=fake', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: me.refreshToken }) });
    me.token = (await r.json()).id_token;
  }
  return me;
}
/* a test account of a holder, as frEnter makes one: the claims and nothing else */
const testOf = holder => user({ frt: holder.uid, frr: 1 });
/* a callable, through the Functions emulator, as the game calls it */
async function call(u, name, data) {
  const r = await fetch(FN + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + u.token, 'x-forwarded-for': '203.0.113.' + (1 + (u.uid.charCodeAt(0) % 200)) }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { status: b.error.status, code: b.error.details?.code });
  return b.result;
}
/* a line in a chat: the chat lets one writer post every RC_GAP, so each waits for its turn */
const chat = async (u, reg, x) => { await sleep(RC_GAP + 300); return call(u, 'civic', { op: 'rcPost', reg, x }); };
const sid = () => Array.from(webcrypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
/* a first save as src/shim.js sends it: a founding */
function saveOf(u, name, reg = u.claims && u.claims.frt ? FR_REG : REG) {
  const nation = { reg, name, pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev: 0, zip: 1, cap: 1, x: JSON.stringify({ inbox: [] }), o: JSON.stringify({}), s: '', sum: { f: Date.now() - 1000 }, rk: [],
    record: { j: JSON.stringify(nation), reg, name, pop: 5, army: 1, cl: 0, updatedAt: Date.now() } };
}

/* ── every figure the real world keeps, at one moment ── */
const ids = async col => (await real.collection(col).listDocuments()).map(r => r.id).sort();
const many = async path => (await real.collection(path).listDocuments()).length;
async function figures(now) {
  const g = await gather(real, (max, token) => getAuth().listUsers(max, token), { regions: [REG], now });
  /* the front page's figures: dry, so the reading itself writes nothing, and the whole live document comes back */
  const home = await runHome(real, { now, regions: homeRegions(), dry: true, Timestamp });
  return {
    /* the day's statistics record, as the nightly job writes it (statsDays/<date>): the world's and each region's */
    day: statsDay(g, now),
    accounts: g.accts.map(a => a.id).sort(),
    frontPage: home.live,
    read: home.read,
    /* the citizens tally, which the 8.3 billion gift is measured against */
    citizens: await czSum(real),
    /* the nations the World Ranking ranks and the statistics read */
    ranked: await ids('summaries'),
    nations: await ids('nations'),
    /* the Shop: its money, its subscriptions and its funnel */
    money: { tx: await ids('shopTx'), ck: await ids('shopCheckouts'), subs: await ids('shopSubs'), seen: await ids('shopSeen'), finery: await ids('finery') },
    /* referrals, the Dispatch queue and the Certamen */
    recruits: { filed: await ids('recruits'), trail: await ids('recruitTrail') },
    dispatch: await ids('devnews'),
    certamen: await ids('certamen'),
    /* the chats that are no one region's, and the region's own */
    chat: { world: await many('rchat/world/chat'), fr: await many('rchat/fr/chat'), es: await many('rchat/es/chat'), region: await many('rchat/' + REG + '/chat') },
  };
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

before(async () => {
  for (const db of [real, reach]) await db.doc('regionStatus/' + REG).delete();
  resetPace();
});

test('every figure the real world keeps is the same whether or not the Forbidden Reach is busy', async () => {
  /* two real players, so the figures have something in them to disturb */
  const R = await user(), P = await user();
  await call(R, 'civic', saveOf(R, 'Realland ' + sid().slice(0, 4)));
  await call(P, 'civic', saveOf(P, 'Otherland ' + sid().slice(0, 4)));
  await chat(R, REG, 'A real line in the region’s chat.');
  await chat(R, 'world', 'A real line in the world chat.');

  /* the figures with the Reach empty. One moment for both readings, so nothing differs for the passing of time */
  const now = Date.now();
  const quiet = await figures(now), def0 = await snapshot(real);

  /* and now a test session, as busy as a tester can make one */
  const T = await testOf(R);
  await call(T, 'accounts', { op: 'seen' });
  const founded = await call(T, 'civic', saveOf(T, 'Reach Tester'));
  await call(T, 'civic', { op: 'online', reg: FR_REG });
  await chat(T, FR_REG, 'Testing in here.');
  await chat(T, 'world', 'A test line in the world chat.');
  await chat(T, 'fr', 'Une ligne d’essai dans le salon français.');
  await call(T, 'civic', { op: 'ctState' });
  /* the Certamen takes an entry from a nation with something to enter; refused or accepted, nothing of it is real */
  const entered = await call(T, 'civic', { op: 'ctEnter' }).then(() => true, () => false);
  await call(T, 'accounts', { op: 'survey', step: 'check' });
  await call(T, 'accounts', { op: 'status' });
  /* a second save, which credits the holder's own nation with a hold (part 0, PR 8b). The rules let a nation be saved
     once a second at most, so this waits for the first to be a second old. */
  await sleep(1200);
  await call(T, 'civic', { ...saveOf(T, 'Reach Tester'), rev: founded.rev });

  const busy = await figures(now);
  assert.deepEqual(busy, quiet, 'not one figure of the real world moved' + (entered ? ', the Certamen entry included' : ''));

  /* the session really was busy: all of it is in the Reach's own database */
  const frHas = async p => (await reach.doc(p).get()).exists;
  assert.ok(await frHas('nations/' + T.uid), 'the test nation is in the Reach');
  assert.ok(await frHas('summaries/' + T.uid), 'and its summary');
  for (const [path, what] of [['rchat/' + FR_REG + '/chat', 'the Reach’s own chat'], ['rchat/world/chat', 'the world chat in there'], ['rchat/fr/chat', 'the French chat in there']]) {
    assert.ok((await reach.collection(path).listDocuments()).length > 0, what + ' holds the test session’s line');
  }
  assert.equal((await real.collection('nations').listDocuments()).map(r => r.id).includes(T.uid), false, 'and no test nation stands in (default)');

  /* and in (default) one document was written and no other: the hold on the real nation's fade clock (PR 8b) */
  const after = await snapshot(real), credit = 'fadeHold/' + R.uid;
  const moved = [...new Set([...def0.keys(), ...after.keys()])].filter(p => def0.get(p) !== after.get(p));
  assert.deepEqual(moved, [credit], 'the only thing a test session writes outside the Reach');
  assert.equal((await real.doc(credit).get()).get('fr'), 1, 'and it is the Reach’s own mark on it');
});

test('the accounts counted for the world’s figures leave the Reach’s test accounts out', async () => {
  /* Auth is one for both databases, so this is the one place a test account could be counted with real players. The
     holder's own account is a real player's and stays counted. */
  const H = await user(), T = await testOf(H);
  const g = await gather(real, (max, token) => getAuth().listUsers(max, token), { regions: [REG] });
  const counted = new Set(g.accts.map(a => a.id));
  assert.equal(counted.has(T.uid), false, 'the test account is not among the accounts counted');
  assert.ok(counted.has(H.uid), 'its holder’s own account is');
  /* and the account figures of the day's record say the same */
  const day = statsDay(g, Date.now());
  const all = await getAuth().listUsers(1000);
  const tests = all.users.filter(u => DB.isTestAccount(u));
  assert.ok(tests.length > 0, 'there are test accounts on this emulator to leave out');
  assert.equal(day.all.accounts, all.users.length - tests.length, 'the accounts counted are every account but theirs');
  /* the predicate itself: the claim frt, a non-empty string, and nothing else is a test account */
  assert.equal(DB.isTestAccount({ customClaims: { frt: 'holder' } }), true);
  assert.equal(DB.isTestAccount({ customClaims: { frt: 'holder', frr: 1, fra: 1 } }), true);
  for (const claims of [null, undefined, {}, { frt: '' }, { frt: 7 }, { frt: true }, { frt: ['h'] }, { fr: true }, { admin: true }, { frr: 1 }]) {
    assert.equal(DB.isTestAccount({ customClaims: claims }), false, 'claims ' + JSON.stringify(claims));
  }
  assert.equal(DB.isTestAccount(null), false);
  assert.equal(DB.isTestAccount({}), false);
});

test('no money and no invitation can start in the Reach', async () => {
  const H = await user(), T = await testOf(H);
  for (const [data, what] of [
    [{ op: 'shop', step: 'open', p: 'founder' }, 'a checkout'],
    [{ op: 'recruit' }, 'a referral of their own'],
    [{ op: 'recruitOpen', r: H.uid }, 'opening someone’s recruiting link'],
    [{ op: 'joinCard', r: H.uid }, 'a join card'],
    [{ op: 'mail', step: 'send' }, 'mail to an address'],
    [{ op: 'discord', step: 'link' }, 'a Discord account'],
  ]) {
    await assert.rejects(call(T, 'accounts', data), e => e.code === 'fr_outside', what + ' is refused to a test account');
  }
});

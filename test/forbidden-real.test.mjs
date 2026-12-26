// Nothing of the Forbidden Reach counts in anything real (docs/forbidden-reach.md › The pull requests of part 0, 8c),
// here in the code itself, with no emulator:
//   - Auth is one database's for both, so an account listing is the one place a test account could be counted with the
//     world's players: isTestAccount knows one by its claims, and functions/stats.js gather leaves them out, which is
//     the nightly statistics record and the admin console's Statistics page both;
//   - every job reads (default) and can name no other database, so nothing of the Reach reaches the figures they write
//     (the front page, the World Ranking, the currencies, the statistics, the warning letters);
//   - the Discord trigger watches (default) alone, so no Dispatch of the Reach is ever posted;
//   - a call names a region of its caller's own world, which for a test account is the Reach and nothing else.
// The whole of it, exercised against both databases on the emulators, is test/forbidden-tallies.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isTestAccount, isTestCaller } from '../functions/db.js';
import { gather, snapshot } from '../functions/stats.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('a test account is known by its claims, and nothing else is', () => {
  assert.equal(isTestAccount({ customClaims: { frt: 'holder' } }), true);
  assert.equal(isTestAccount({ customClaims: { frt: 'holder', frr: 1 } }), true);
  assert.equal(isTestAccount({ customClaims: { frt: 'holder', frr: 1, fra: 1 } }), true, 'an admin’s own test account');
  for (const customClaims of [null, undefined, {}, { frt: '' }, { frt: 7 }, { frt: true }, { frt: ['h'] }, { frt: { a: 1 } },
    { fr: true }, { frr: 1 }, { admin: true }, { mod: true }, { dc: 'x' }]) {
    assert.equal(isTestAccount({ customClaims }), false, 'claims ' + JSON.stringify(customClaims));
  }
  for (const u of [null, undefined, {}, { uid: 'u' }, 'frt']) assert.equal(isTestAccount(u), false, 'account ' + JSON.stringify(u));
  /* the same rule as the caller's, which reads a verified token rather than Auth's record of the account */
  assert.equal(isTestCaller({ token: { frt: 'holder' } }), true);
  assert.equal(isTestCaller({ customClaims: { frt: 'holder' } }), false, 'a token is what a caller is judged by');
});

test('the accounts counted for the world’s figures leave the Reach’s out', async () => {
  /* a stand-in for the nations and the rest, which this is not about: gather is handed its database and its way of
     listing accounts (functions/stats.js), so the counting can be read here on its own */
  const empty = { size: 0, docs: [], data: () => ({ count: 0 }) };
  const q = {}; for (const k of ['collection', 'where', 'select', 'limit', 'orderBy', 'startAt', 'startAfter', 'endBefore', 'count', 'aggregate']) q[k] = () => q;
  q.get = async () => empty;
  const db = { collection: () => q, doc: () => q, getAll: async () => [] };
  const made = new Date(Date.now() - 3600000).toUTCString();
  const acct = (uid, customClaims, providerData = [{ providerId: 'password' }]) => ({ uid, customClaims, providerData, emailVerified: true, metadata: { creationTime: made } });
  const users = [
    acct('player', null),
    acct('holder', { fr: true }),                                   /* a holder of the role: a real player */
    acct('tester', { frt: 'holder', frr: 1 }, []),                   /* their test account */
    acct('admin-tester', { frt: 'boss', frr: 1, fra: 1 }, []),       /* an admin's own */
  ];
  const g = await gather(db, async (max, token) => (token ? { users: [] } : { users, pageToken: null }), { regions: [] });
  assert.deepEqual(g.accts.map(a => a.id), ['player', 'holder'], 'the real accounts, and only those');
  const day = snapshot(g, Date.now());
  assert.equal(day.all.accounts, 2, 'the day’s record counts the real accounts');
  assert.equal(day.all.visitors1, 2, 'and so does the day’s visitors figure');
});

test('every job reads (default), and the Discord trigger watches (default) alone', () => {
  /* the jobs run with no caller at all, so the Admin SDK answers them with (default) (functions/db.js). None of them
     may ever name the Reach's database: these figures are the real world's. */
  for (const p of ['jobs/stats/run.mjs', 'jobs/stats/home.mjs', 'jobs/stats/home-maps.mjs', 'jobs/stats/world-rank.mjs',
    'jobs/stats/alerts.mjs', 'jobs/mail/run.mjs', 'jobs/fx/run.mjs', 'jobs/fx/riddle.mjs']) {
    const src = read(p);
    assert.ok(/getFirestore\(\)/.test(src), p + ' reads a database');
    assert.equal(/getFirestore\(\s*['"]/.test(src), false, p + ' names no database');
    assert.equal(/\bfrDb\b|FR_DB|'forbidden'|"forbidden"/.test(src), false, p + ' says nothing of the Reach’s database');
  }
  /* the trigger: devnews in (default), with no database named, so a Dispatch written in the Reach fires nothing */
  const dd = read('functions/discord-dispatch.js');
  const reg = dd.slice(dd.indexOf('export const discordDispatch'), dd.indexOf('export const discordDispatch') + 500);
  assert.ok(/document: 'devnews\/\{postId\}'/.test(reg), 'it watches devnews');
  assert.equal(/database:/.test(reg), false, 'and names no database, which is (default)');
});

test('the server counts accounts and names regions through the Reach’s own rules', () => {
  const stats = read('functions/stats.js');
  assert.ok(/import \{ isTestAccount \} from '\.\/test-account\.js';/.test(stats), 'gather knows a test account');
  assert.ok(/for \(const u of res\.users\) if \(!isTestAccount\(u\)\) accts\.push/.test(stats), 'and leaves it out of the count');
  const civic = read('functions/civic.js');
  assert.ok(/const ownRegion = reg => inFr\(\)/.test(civic), 'a call’s region is of the caller’s own world');
  assert.ok(/!ownRegion\(d\.reg\)\) throw new HttpsError\('invalid-argument', 'Choose a region\.'\)/.test(civic), 'as who is online asks');
  /* the real world's own list is asked of a request's region in one other place, a staff line written in a region's
     chat from the admin portal, and a test account is never staff (testClaims, functions/forbidden.js) */
  assert.equal((civic.match(/regions\.has\(d\.reg\)/g) || []).length, 1, 'and nowhere else is a caller’s region looked for in the real world’s list');
  assert.ok(/team \? \(typeof d\.reg === 'string' && regions\.has\(d\.reg\)/.test(civic), 'that one being the staff’s own line');
});

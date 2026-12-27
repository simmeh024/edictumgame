// The Forbidden Reach, part 0 PR 6 (docs/forbidden-reach.md): a test nation on an account of its own. A holder enters
// from their own page; the server makes or finds their test account and hands back a custom token for it (accounts
// frEnter), which the page signs in on a second Firebase app, so the real session is never signed out. The test account
// is an ordinary account with the claims frt (its holder, and so its database: the Reach's), frr (registered) and, for
// an admin's own, fra (the Reach's admin tools, in the Reach alone). Its world is the Reach's: the computer nations it
// can fight are the Reach's, and a real caller never learns them. The role taken away shuts it; closing the real
// account deletes it.
//   node --test test/forbidden-enter.test.mjs   (in npm run test:fx)
// The same thing on the emulators: test/forbidden-enter-emu.test.mjs. In a browser: test/forbidden-enter-e2e.mjs.
// The page's two faces (the way in, the way home) are in test/forbidden-reach.test.mjs, with the rest of the section.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { asCaller, isTestCaller, inFr, FR_DB } from '../functions/db.js';
import { NPC } from '../functions/alliances.js';
import { FR_DATA, FR_REGION, FR_OPS, FR_SHUT_OPS, worldRegions } from '../functions/forbidden.js';
import { registered } from '../functions/eligibility.js';
import { CA_OPS } from '../functions/ca-gate.js';
import { gameSource } from '../game/source.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = gameSource(), shim = read('src/shim.js');
const forbidden = read('functions/forbidden.js'), accounts = read('functions/accounts.js'), referee = read('functions/index.js');
const asTest = fn => asCaller({ token: { frt: 'holder-uid' } }, fn);
const asReal = fn => asCaller({ token: {} }, fn);
/* the game's section on in which world this tab plays, with the game around it stood in for */
const upto = (start, end) => { const a = game.indexOf(start); assert.ok(a > 0, 'the game still has ' + start); const b = game.indexOf(end, a); assert.ok(b > a, end + ' still follows ' + start); return game.slice(a, b); };

test('the computer nations are the caller’s own world: a real caller never learns the Reach’s', () => {
  const theirs = FR_DATA.npcs.map(n => n.id), ours = DATA.regions.flatMap(r => r.npcs.map(n => n.id));
  assert.equal(theirs.length, 31); assert.ok(ours.length > 100);
  asTest(() => {
    assert.equal(inFr(), true);
    for (const id of theirs) assert.ok(NPC.has(id) && NPC.get(id).reg === FR_REGION, id + ' is the test account’s neighbour');
    for (const id of ours) assert.equal(NPC.has(id), false, id + ' is no nation of the Reach');
    assert.deepEqual(worldRegions().map(r => r.id), [FR_REGION], 'and the Reach is the only region it has');
  });
  asReal(() => {
    assert.equal(inFr(), false);
    for (const id of theirs) assert.equal(NPC.has(id), false, id + ' is hidden from a real caller');
    assert.ok(NPC.has(ours[0]) && NPC.get(ours[0]).reg !== FR_REGION);
    assert.equal(worldRegions().length, DATA.regions.length, 'whose regions are the real world’s, as they were');
  });
  /* and with no call at all (module load, the scheduled jobs, the triggers) it is the real world's */
  assert.equal(inFr(), false);
  assert.equal(NPC.has(theirs[0]), false);
  assert.equal(NPC.has(ours[0]), true);
  /* the referee asks that table, so its answer is the caller's too (it used to walk DATA.regions itself) */
  assert.equal((referee.match(/NPC\.has\(d\)/g) || []).length, 2, 'the battle and the siege');
  assert.equal((referee.match(/NPC\.get\(d\)\.reg !== myReg/g) || []).length, 2, 'each only in the caller’s own region');
  assert.doesNotMatch(referee, /r\.npcs\.some/, 'and no list of its own is left');
});

test('a test account is registered by its claim, and nothing else is registered for free', () => {
  const bare = { customClaims: {}, providerData: [] };
  assert.equal(registered({ ...bare, customClaims: { frt: 'holder-uid', frr: 1 } }), true, 'the Reach’s own account');
  assert.equal(registered(bare), false, 'an account with no sign-in at all');
  assert.equal(registered({ ...bare, customClaims: { frr: true } }), false, 'and the claim means 1, nothing else');
  assert.equal(registered({ ...bare, customClaims: { frt: 'holder-uid' } }), false, 'frt alone is not registration');
  assert.equal(registered({ customClaims: {}, providerData: [{ providerId: 'google.com' }] }), true, 'a real sign-in, as before');
  /* only the server ever sets it (functions/forbidden.js), and only on a test account */
  assert.match(forbidden, /const testClaims = \(holder, admin\) => admin \? \{ frt: holder, frr: 1, fra: 1 \} : \{ frt: holder, frr: 1 \};/);
  assert.doesNotMatch(forbidden, /claims\.admin = |claims\.mod = |admin: true/, 'a test account is never made an admin or a moderator');
  assert.equal(isTestCaller({ token: { frt: 'holder-uid' } }), true);
  assert.equal(isTestCaller({ token: { frr: 1 } }), false, 'the database is picked by frt alone');
});

test('the way in is the role, not a switch: the Reach’s own ops are in no part of the gate', () => {
  /* The ship-dark gate hides what a player would see in a real region while its part is off, and refuses its ops
     outside the Reach. frEnter is asked for by a holder's real account, in a real region, before there is any test
     account at all: were it registered under a part it could never be called while that part is off, and the Reach
     could not be built. What stands in front of it is the role, which an admin gives one player at a time, and the
     record and "I understand" the server asks for again on every call. */
  const parts = Object.keys(CA_OPS);
  for (const p of parts) for (const op of FR_OPS) assert.equal(CA_OPS[p].includes(op), false, op + ' is not gated under ' + p);
  assert.deepEqual(FR_OPS, ['frEnter', 'frLeave']);
  /* the ops a test account may not ask for: each of them acts outside the Reach */
  for (const op of ['close', 'shop', 'discord', 'mail', 'signinMail', 'recoveryMail', 'issue', 'regenerate', 'recover', 'once', 'joinLink', 'frEnter'])
    assert.ok(FR_SHUT_OPS.includes(op), op + ' is shut to a test account');
  for (const op of ['status', 'seen', 'letters', 'support', 'gone', 'banExpired', 'survey', 'frLeave'])
    assert.equal(FR_SHUT_OPS.includes(op), false, op + ' is left to it: its own game asks for it');
  /* and the callable dispatches the two ops before that list, so frLeave is never shut out of its own way home */
  const guard = accounts.indexOf('FR_SHUT_OPS.includes(d.op)');
  assert.ok(guard > 0 && accounts.indexOf("d.op === 'frLeave'") < guard, 'the way home comes first');
  assert.match(accounts, /if \(d\.op === 'frEnter'\) return frEnter\(req\.auth, uid\);/);
  assert.match(accounts, /if \(d\.op === 'frLeave'\) return frLeave\(req\.auth, uid\);/);
});

test('entering asks for the role, its record and “I understand” again, and in that order', () => {
  const at = s => { const i = forbidden.indexOf(s); assert.ok(i > 0, forbidden.slice(0, 0) + s + ' is in functions/forbidden.js'); return i; };
  const inside = at("if (isTestCaller(auth)) throw noFr('fr_inside'"), claim = at("if (u.customClaims?.fr !== true || !role.exists) throw noFr('fr_none'");
  const ack = at("if (!ms(role.get('ok'))) throw noFr('fr_ack'"), ban = at("if (ban.exists) throw noFr('fr_banned'");
  const guest = at("if (!registered(u)) throw noFr('fr_guest'"), token = at('createCustomToken(test)');
  assert.ok(inside < claim && claim < ack && ack < ban && ban < guest && guest < token, 'every one of them before the token');
  /* the role's record is the real world's, read from (default) whoever calls (functions/db.js) */
  assert.match(forbidden, /export async function frEnter\(auth, holder\) \{\n  if \(isTestCaller\(auth\)\) throw/);
  assert.match(forbidden, /const db = defaultDb\(\), u = await userOf\(holder\);/);
  /* the pair, which no client may read: both in (default), and the rules name no match for them */
  const rules = read('firestore.rules');
  assert.doesNotMatch(rules, /match \/frAcct\/|match \/frOf\//, 'no client reads or writes the pair');
  assert.match(rules, /frAcct\/\{uid\}/, 'and the rules say so where they list the collections');
  assert.match(forbidden, /const acctRef = \(db, holder\) => db\.doc\('frAcct\/' \+ holder\);/);
  assert.match(forbidden, /const ofRef = \(db, test\) => db\.doc\('frOf\/' \+ test\);/);
});

test('the role taken away shuts the test account; given again it opens; closing the account deletes it', () => {
  /* the copy of the role goes from the Reach's database first (PR 3), which shuts that database to the test account
     at once; disabling it and revoking its sessions stops its calls everywhere else */
  const off = forbidden.indexOf('if (!on) {'), grant = forbidden.indexOf("await audit(db, actor, 'fr_granted'");
  const shut = forbidden.indexOf('await frShut(db, uid);'), open = forbidden.indexOf('await frOpen(db, uid, u.customClaims?.admin === true);');
  assert.ok(off > 0 && shut > off && shut < grant, 'the role going shuts it');
  assert.ok(open > off, 'and the role coming back opens it');
  assert.match(forbidden, /await getAuth\(\)\.updateUser\(test, \{ disabled: true \}\); await getAuth\(\)\.revokeRefreshTokens\(test\);/);
  /* leaving ends the test session behind the tab, so none outlives a visit */
  assert.match(forbidden, /export async function frLeave\(auth, uid\) \{/);
  assert.match(forbidden, /try \{ await getAuth\(\)\.revokeRefreshTokens\(test\); \}/);
  /* closing the real account: the test nation's own documents, the account, and the pair */
  assert.match(forbidden, /const FR_OWN = \['nations\/', 'nationx\/', 'nationp\/', 'summaries\/', 'space\/'\];/);
  assert.match(forbidden, /await Promise\.all\(FR_OWN\.map\(c => frDb\(\)\.doc\(c \+ test\)\.delete\(\)/);
  assert.match(forbidden, /await getAuth\(\)\.deleteUser\(test\);/);
  assert.match(accounts, /await frDropAcct\(uid\);/);
  const close = accounts.indexOf("if (d.op === 'close') {");
  assert.ok(close > 0 && accounts.indexOf('await frDropAcct(uid);') > close, 'with the rest of the account’s records');
});

test('the page plays the Reach’s nation under keys of its own, so the player’s is untouched', () => {
  /* the game and the adapter read the same keys, and the game's home region in the Reach is the Reach */
  const SEC = upto('/* In the Forbidden Reach (docs/forbidden-reach.md; part 0, PR 6)', '/* Observer mode:');
  const FR_R = { id: 'forbidden', name: 'the Forbidden Reach' }, MER = { id: 'meridian' }, GREY = { id: 'greywater' };
  const run = store => {
    const ctx = {
      sessionStorage: { getItem: k => (k in store ? store[k] : null) },
      localStorage: { getItem: k => (k in store ? store[k] : null) },
      REGION_FR: FR_R, REG_BY_ID: { forbidden: FR_R, meridian: MER, greywater: GREY }, FIRST_REG: 'greywater',
      location: { href: 'https://edictumgame.com/', hostname: 'edictumgame.com' }, URL, JSON
    };
    vm.runInNewContext(SEC, ctx);
    return { in: vm.runInContext('FR_IN', ctx), suffix: vm.runInContext('LS_SUF', ctx), home: vm.runInContext('HOME_REG', ctx), name: vm.runInContext('frDraftName()', ctx) };
  };
  const real = { 'statehood.nation.v1': JSON.stringify({ name: 'Valoria', reg: 'meridian' }) };
  assert.deepEqual(run(real), { in: false, suffix: '', home: MER, name: '' }, 'an ordinary tab: the player’s own nation and region');
  const inside = { ...real, 'edictum.fr': '1', 'edictum.fr.name': ' Valoria ', 'statehood.nation.v1.fr': JSON.stringify({ name: 'Valoria', reg: 'forbidden' }) };
  assert.deepEqual(run(inside), { in: true, suffix: '.fr', home: FR_R, name: 'Valoria' }, 'in the Reach: its own copy, and the Reach as home');
  /* never while observing a region or viewing a player: those are an admin's read-only tabs of the real world */
  assert.equal(run({ ...inside, 'edictum.observe': 'greywater' }).in, false);
  assert.equal(run({ ...inside, 'edictum.pview': 'someone|greywater' }).in, false);
  /* the adapter puts the same suffix on the copy of the nation and on the account it belongs to */
  assert.match(shim, /var SS_FR = 'edictum\.fr', SS_FR_NAME = 'edictum\.fr\.name', FR_APP = 'forbidden';/);
  assert.match(shim, /function inFr\(\) \{ return SS\.get\(SS_FR\) === '1' && !SS\.get\(SS_OBSERVE\) && !SS\.get\(SS_PVIEW\); \}/);
  assert.match(shim, /if \(inFr\(\)\) \{ LS_NATION \+= '\.fr'; LS_ACTS \+= '\.fr'; LS_UID \+= '\.fr'; LS_PARK \+= '\.fr'; LS_OUT \+= '\.fr'; LS_CARRY \+= '\.fr'; LS_CK \+= '\.fr'; LS_SPILL \+= '\.fr'; \}/);
  /* and the game founds in the Reach and nowhere else, with the name the Ministry proposed */
  assert.match(game, /function hmSel\(\)\{\n  \/\* in the Forbidden Reach there is one region to found in, and it is in no list \(part 0, PR 6\) \*\/\n  if\(FR_IN\)return REGION_FR\.id;/);
  assert.match(game, /const nm=FR_IN&&frDraftName\(\)\|\|nameIdea\(''\);/);
  assert.match(game, /const LS_KEY='statehood\.nation\.v1'\+LS_SUF;/);
});

test('the Reach has its own Firebase app, and a tab there never makes an account', () => {
  assert.match(shim, /app = fb\.initializeApp\(cfg, FR_APP\);/, 'the second app, named forbidden');
  assert.equal((shim.match(/initializeApp\(/g) || []).length, 2, 'the player’s own app, and the Reach’s');
  assert.match(shim, /if \(!user && inFr\(\)\) return frHome\(/, 'with no session there, the tab goes home');
  const guard = shim.indexOf('if (!user && inFr()) return frHome(');
  const anon = shim.indexOf('(await within(auth.signInAnonymously(), 15000)).user');
  assert.ok(guard > 0 && anon > guard, 'before any account could be made');
  /* the other anonymous sign-in, the one that tries again after a failed start (signInLater), makes none there either */
  assert.equal((shim.match(/signInAnonymously\(/g) || []).length, 2, 'the two in the page, both shut to the Reach');
  assert.match(shim, /if \(!u && inFr\(\)\) \{ signInLater\(n \+ 1\); return; \}/);
  /* and the account panel opens there for a report or a ticket, which is what a tester is for, and nothing else */
  assert.match(shim, /var FR_PANEL = \['report', 'support'\];/);
  assert.match(shim, /if \(inFr\(\) && FR_PANEL\.indexOf\(view \|\| 'main'\) < 0\)/);
  /* the offline cache stays the real database's alone (PR 4, PR 5): the Reach's handle keeps none */
  assert.match(shim, /window\.EDICTUM_PERSISTENCE !== false && A\.dbPath === '\(default\)'/);
  assert.equal((shim.match(/enablePersistence\(/g) || []).length, 1);
  /* and the player's own app keeps the performance tracing, whatever this tab goes on to use */
  assert.match(shim, /var mainApp = app;/);
  assert.match(shim, /PF\.app = mainApp;/);
});

test('entering and leaving, each in its order, and leaving is never blocked', () => {
  const at = s => { const i = shim.indexOf(s); assert.ok(i > 0, s + ' is in src/shim.js'); return i; };
  const ask = at("var r = await call('accounts', { op: 'frEnter' });"), sign = at('fr.auth.signInWithCustomToken(r.token)');
  const key = at("SS.set(SS_FR, '1'); SS.set(SS_FR_NAME, str(r.name, 80) || null);"), load = shim.indexOf('location.reload();', key);
  assert.ok(ask < sign && sign < key && key < load, 'the token first, signed in, then the key, then the reload');
  const home = at("await within(call('accounts', { op: 'frLeave' }), 8000);"), out = at('await within(fr.auth.signOut(), 5000);');
  assert.ok(home < out && out < at("return frHome('');"), 'the server, then the sign-out, then home');
  assert.match(shim, /\} catch \(e\) \{ \/\* home anyway \*\/ \}/, 'and neither of those can keep the tab in the Reach');
  assert.equal((shim.match(/\/\* home anyway \*\/ \}/g) || []).length, 2);
  /* the claims the page answers from, which cost it no read */
  assert.match(shim, /frIn: function \(\) \{ return Promise\.resolve\(frHere\(\)\); \},/);
  assert.match(shim, /A\.claims\.fra === 1/, 'an admin’s own test account, from its claim');
  assert.match(shim, /function frHere\(\) \{ return inFr\(\) && A\.dbPath === FR_REGION; \}/);
  assert.equal(FR_DB, 'forbidden');
});

// The army ledger in the rules (functions/ca-ledger.js, docs/ca-ledger.md; #789): caLedger/{uid} and its pages are read
// by their own nation and by admins, and written by no client, admins included: the server alone seals entries.
//   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';

setLogLevel('error');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
let env;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));
const HEAD = { v: 1, n: 1, t: 1, h: 'abcd', p: 0, pn: 1, u: { t1: { 1: { b: 40 } } }, lv: {} };
const ENTRY = { n: 1, t: 1, k: 'build', m: 't1', mk: 1, c: 40, o: 'test', h: 'abcd' };

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-ca-ledger-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => { await db.doc('caLedger/me').set(HEAD); await db.doc('caLedger/me/p/0').set({ e: [ENTRY] }); });
});

test('its own nation and admins read the head and the pages; nobody else does', async () => {
  for (const path of ['caLedger/me', 'caLedger/me/p/0']) {
    await assertSucceeds(as('me').doc(path).get());
    await assertSucceeds(as('owner', { admin: true }).doc(path).get());
    await assertFails(as('them').doc(path).get(), 'another nation');
    await assertFails(as('mod', { mod: true }).doc(path).get(), 'a moderator');
    await assertFails(anon().doc(path).get(), 'a guest');
  }
  await assertSucceeds(as('me').collection('caLedger/me/p').get());
  await assertFails(as('them').collection('caLedger/me/p').get());
  await assertFails(as('me').collection('caLedger').get(), 'nobody lists every nation’s ledger');
});

test('no client writes it: not its nation, not an admin, not a guest', async () => {
  const who = [as('me'), as('owner', { admin: true }), as('them'), anon()];
  for (const db of who) {
    await assertFails(db.doc('caLedger/me').set({ ...HEAD, u: { t1: { 1: { b: 4000 } } } }), 'the head');
    await assertFails(db.doc('caLedger/me').update({ n: 2 }));
    await assertFails(db.doc('caLedger/me').delete());
    await assertFails(db.doc('caLedger/me/p/0').set({ e: [] }), 'a page');
    await assertFails(db.doc('caLedger/me/p/0').delete());
    await assertFails(db.doc('caLedger/me/p/1').set({ e: [ENTRY] }), 'a new page');
    await assertFails(db.doc('caLedger/fresh').set(HEAD), 'a new ledger');
  }
});

test('the Forbidden Reach’s database has the same rule behind its wall', () => {
  const fr = readFileSync(new URL('../firestore.forbidden.rules', import.meta.url), 'utf8');
  assert.match(fr, /match \/caLedger\/\{uid\} \{[\s\S]*?match \/p\/\{page\} \{/);
});

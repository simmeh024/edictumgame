// Par Pari's records in the rules (firestore.rules; docs/par-pari.md › Firestore): every signed-in player reads the world
// ladder and the matches, nobody reads a nation's defence hand, and no browser writes any of them, admins included.
//   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';

setLogLevel('error');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
let env;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-pp-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await db.doc('ppLadder/alice').set({ s: 120, g: 0, nm: 'Alice', rg: 'meridian', k: 0.5 });
    await db.doc('ppMatch/m1').set({ w: 0, t: 1, pl: ['alice', 'bob'], A: { u: 'alice' }, B: { u: 'bob' }, c: [], sa: 3, sb: 2, win: 'a' });
    await db.doc('ppHand/alice').set({ w: 0, p: [1, 3], t: 1 });
  });
});

test('signed-in players read the ladder and the matches; nobody signed out does', async () => {
  for (const db of [as('bob'), as('alice'), as('owner', { admin: true })]) {
    await assertSucceeds(db.doc('ppLadder/alice').get());
    await assertSucceeds(db.collection('ppLadder').where('g', '==', 0).get());
    await assertSucceeds(db.doc('ppMatch/m1').get());
  }
  await assertFails(anon().doc('ppLadder/alice').get());
  await assertFails(anon().doc('ppMatch/m1').get());
});

test('a defence hand is the server’s alone, even for its own nation', async () => {
  for (const db of [as('alice'), as('bob'), as('owner', { admin: true }), anon()]) await assertFails(db.doc('ppHand/alice').get());
  await assertFails(as('alice').doc('ppTest/clock').get());
});

test('no browser writes Par Pari, admins included', async () => {
  for (const db of [as('alice'), as('owner', { admin: true }), as('mod', { mod: true })]) {
    await assertFails(db.doc('ppLadder/alice').set({ s: 9999 }, { merge: true }));
    await assertFails(db.doc('ppLadder/new').set({ s: 0 }));
    await assertFails(db.doc('ppMatch/m2').set({ pl: ['alice'] }));
    await assertFails(db.doc('ppHand/alice').set({ w: 0, p: [0, 1] }));
    await assertFails(db.doc('ppTest/clock').set({ skew: 1 }));
  }
});

test('a pinned line in the Par Pari chat (and the Spanish one) is read by every saved nation, as the chat’s lines are', async () => {
  await seed(async db => {
    await db.doc('nations/bob').set({ reg: 'meridian', name: 'Bobland' });
    for (const reg of ['pp', 'es']) await db.doc(`rcpin/${reg}/chat/now`).set({ id: 'l1', a: 'staff', nm: 'Edictum', x: 'Welcome', t: 1 });
  });
  for (const reg of ['pp', 'es']) {
    await assertSucceeds(as('bob').doc(`rcpin/${reg}/chat/now`).get());
    await assertFails(as('nobody').doc(`rcpin/${reg}/chat/now`).get());
    await assertFails(anon().doc(`rcpin/${reg}/chat/now`).get());
    await assertFails(as('bob').doc(`rcpin/${reg}/chat/now`).set({ id: 'l2', x: 'Mine', t: 2 }));
  }
});

// Observing a nation with its player's permission, in the rules (docs/observe.md, functions/looks.js): looks/{by~to} is
// read by the two of them and written by the server alone; the count of requests a day is nobody's; a permission opens
// nothing of the player's own half; and a letter may carry the request's card.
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
const YES = { by: 'men', to: 'p1', nm: 'Guidia', r: 'mentor', reg: 'aurelia', tnm: 'Playeria', st: 'yes', t: 1, until: 9e12, sec: true };

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-observe-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => { const db = ctx.firestore();
    await db.doc('looks/men~p1').set(YES); await db.doc('lookDay/men').set({ d: 1, n: 1 });
    await db.doc('nationp/p1').set({ v: 1, t: 1, j: '{"dm":[]}' }); await db.doc('mentors/men').set({ t: 1 });
    await db.doc('letters/p1~x~1').set({ by: 'p1', to: 'x', x: 'private', t: 1 }); });
});

test('a permission is read by the two of them, and by nobody else', async () => {
  for (const u of ['men', 'p1']) await assertSucceeds(as(u).doc('looks/men~p1').get());
  await assertFails(as('other').doc('looks/men~p1').get()); await assertFails(as('amb', { amb: true }).doc('looks/men~p1').get()); await assertFails(anon().doc('looks/men~p1').get());
  await assertSucceeds(as('p1').collection('looks').where('to', '==', 'p1').get());
  await assertFails(as('other').collection('looks').get());
});

test('one that is not there yet can be asked for by its own two alone', async () => {
  for (const u of ['amb', 'p1']) await assertSucceeds(as(u).doc('looks/amb~p1').get());
  await assertFails(as('other').doc('looks/amb~p1').get());
});

test('no page writes one: not the one who asks, not the player, not an admin; nor the day’s count', async () => {
  for (const db of [as('men'), as('p1'), as('owner', { admin: true }), anon()]) {
    await assertFails(db.doc('looks/men~p1').set({ ...YES, until: 9.5e12 })); await assertFails(db.doc('looks/men~p1').update({ sec: true })); await assertFails(db.doc('looks/men~p1').delete());
    await assertFails(db.doc('looks/men~p2').set({ ...YES, to: 'p2' })); await assertFails(db.doc('lookDay/men').set({ d: 1, n: 0 }));
  }
  await assertFails(as('men').doc('lookDay/men').get());
});

test('a permission, secret parts and all, opens neither the player’s own half nor their letters', async () => {
  await assertFails(as('men').doc('nationp/p1').get()); await assertFails(as('men').doc('letters/p1~x~1').get());
  await assertSucceeds(as('p1').doc('nationp/p1').get());
  assert.match(rules, /d\.a\.k in \['deal', 'peace', 'ally', 'city', 'ach', 'look'\]/, 'a letter may carry the card');
});

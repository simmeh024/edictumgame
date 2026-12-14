// Forces are private, in the rules (functions/ca-forces.js, docs/ca-forces.md; #790): caForces/{uid} and every collection
// under it are read by that nation alone (not another nation, a moderator, an admin or a guest); caPublic/{uid}, the
// public summary, by anyone; no client writes either, the nation and admins included.   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';

setLogLevel('error');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
let env;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));
const PRIVATE = ['caForces/me', 'caForces/me/des/t1', 'caForces/me/mar/m1', 'caForces/me/plan/p1'];

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-ca-forces-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await db.doc('caForces/me').set({ v: 1, t: 1, reg: 'forbidden', div: { d1: { slots: [{ m: 't1', c: 40, x: 3 }] } } });
    await db.doc('caForces/me/des/t1').set({ v: 1, tier: 2 });
    await db.doc('caForces/me/mar/m1').set({ v: 1, to: 77 });
    await db.doc('caForces/me/plan/p1').set({ v: 1 });
    await db.doc('caPublic/me').set({ v: 1, t: 1, reg: 'forbidden', bases: [{ id: 'b1', hex: 412, lv: 3 }], title: 'regional' });
  });
});

test('the owner reads its army, designs, marches and every kind to come; nobody else does', async () => {
  for (const path of PRIVATE) {
    await assertSucceeds(as('me').doc(path).get());
    await assertFails(as('them').doc(path).get(), 'another nation: ' + path);
    await assertFails(as('mod', { mod: true }).doc(path).get(), 'a moderator: ' + path);
    await assertFails(as('owner', { admin: true }).doc(path).get(), 'an admin’s page: ' + path);
    await assertFails(anon().doc(path).get(), 'a guest: ' + path);
  }
  await assertSucceeds(as('me').collection('caForces/me/des').get());
  await assertFails(as('them').collection('caForces/me/des').get());
  await assertFails(as('me').collection('caForces').get(), 'nobody lists every nation’s forces');
  await assertFails(as('me').collectionGroup('des').get(), 'nor every nation’s designs');
});

test('no client writes the forces: not the nation, not an admin, not a guest', async () => {
  for (const db of [as('me'), as('owner', { admin: true }), as('them'), anon()]) {
    for (const path of PRIVATE) {
      await assertFails(db.doc(path).set({ v: 1, div: { d1: { slots: [{ m: 't1', c: 4000, x: 5 }] } } }), path);
      await assertFails(db.doc(path).delete(), path);
    }
    await assertFails(db.doc('caForces/me').update({ t: 2 }));
    await assertFails(db.doc('caForces/me/des/new').set({ tier: 10 }), 'a new design');
    await assertFails(db.doc('caForces/fresh').set({ v: 1 }), 'a new army');
  }
});

test('the public summary: anyone reads it, no client writes it', async () => {
  for (const db of [as('me'), as('them'), as('owner', { admin: true }), anon()]) await assertSucceeds(db.doc('caPublic/me').get());
  await assertSucceeds(anon().collection('caPublic').get());
  for (const db of [as('me'), as('owner', { admin: true }), as('them'), anon()]) {
    await assertFails(db.doc('caPublic/me').set({ v: 1, bases: [], title: 'hyper' }));
    await assertFails(db.doc('caPublic/me').update({ title: 'hyper' }));
    await assertFails(db.doc('caPublic/me').delete());
    await assertFails(db.doc('caPublic/fresh').set({ v: 1, bases: [] }));
  }
});

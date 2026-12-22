// Design records in the rules (functions/ca-designs.js, docs/ca-designs.md; #796): a nation's design records,
// caForces/{uid}/des/{model}, are read and listed by that nation alone (not another nation, a moderator, an admin's page
// or a guest), and no client writes one, the nation and admins included: not a blueprint forged at gold, not a higher
// mark, not a new mark, not a design of a later tier, not a deletion, in a real region or the Forbidden Reach. The
// server writes them (designWrite), and the record it wrote is what the nation reads.   npm run test:rules
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';
import { blueprintOf, designNext, DESIGN_FIELDS } from '../functions/ca-designs.js';

setLogLevel('error');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
let env;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));
/* a Landship upgraded twice (made-up bonuses), as the server writes it: its fields, version, time and region */
const UP = designNext(designNext(blueprintOf('landship'), 0, { sb: 0.01 }), 5, { sb: 0.01 });
const stored = (rec, reg = 'forbidden') => ({ ...rec, v: 1, t: 1000, reg });
/* a Bolt-action rifle with every section at gold, Mk 31: what a nation might wish its blueprint were */
const GOLD = (() => { let r = blueprintOf('boltRifle'); for (let n = 0; n < 30; n++) r = designNext(r, n % 6, { sb: 0.3 }); return r; })();
const MINE = ['caForces/me/des/landship', 'caForces/me/des/boltRifle', 'caForces/me/des/mediumTank'];

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-ca-designs-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await db.doc('caForces/me/des/landship').set(stored(UP));
    await db.doc('caForces/them/des/landship').set(stored(UP, 'meridian'));
  });
});

test('a nation reads its design records and lists them; nobody else does', async () => {
  const got = (await assertSucceeds(as('me').doc('caForces/me/des/landship').get())).data();
  assert.deepEqual(got, JSON.parse(JSON.stringify(stored(UP))), 'the record as the server wrote it');
  assert.deepEqual(Object.keys(got).filter(k => !['v', 't', 'reg'].includes(k)).sort(), DESIGN_FIELDS.filter(f => f !== 'nm').sort(), 'an upgraded blueprint has no name of its own (nm, #814)');
  /* a blueprint has no record: the nation may still ask for it, and finds none (the server reads it as the blueprint) */
  assert.equal((await assertSucceeds(as('me').doc('caForces/me/des/boltRifle').get())).exists, false);
  assert.equal((await assertSucceeds(as('me').collection('caForces/me/des').get())).size, 1, 'the Design Bureau lists its own');
  for (const path of MINE) {
    await assertFails(as('them').doc(path).get(), 'another nation: ' + path);
    await assertFails(as('mod', { mod: true }).doc(path).get(), 'a moderator: ' + path);
    await assertFails(as('owner', { admin: true }).doc(path).get(), 'an admin’s page: ' + path);
    await assertFails(anon().doc(path).get(), 'a guest: ' + path);
  }
  await assertFails(as('them').collection('caForces/me/des').get(), 'nor lists them');
  await assertFails(as('me').collectionGroup('des').get(), 'nobody lists every nation’s designs');
});

test('no client writes a design record: not a forged blueprint, a higher mark, a new mark or a deletion', async () => {
  for (const db of [as('me'), as('owner', { admin: true }), as('mod', { mod: true }), as('them'), anon()]) {
    await assertFails(db.doc('caForces/me/des/boltRifle').set(stored(GOLD)), 'a blueprint forged at gold');
    await assertFails(db.doc('caForces/me/des/boltRifle').set(stored(blueprintOf('boltRifle'))), 'even the blueprint as it is');
    await assertFails(db.doc('caForces/me/des/landship').update({ mark: 31, sec: [5, 5, 5, 5, 5, 5] }), 'a higher mark');
    await assertFails(db.doc('caForces/me/des/landship').update({ 'mk.4': { sb: 1, sec: [2, 1, 0, 0, 0, 1] } }), 'a new mark');
    await assertFails(db.doc('caForces/me/des/landship').update({ 'mk.2.sb': 1 }), 'an older mark changed');
    await assertFails(db.doc('caForces/me/des/landship').set(stored(UP, 'meridian')), 'in a real region');
    await assertFails(db.doc('caForces/me/des/mediumTank').set(stored({ ...UP, m: 'mediumTank', tier: 3 })), 'a design of a later tier');
    await assertFails(db.doc('caForces/me/des/landship').delete(), 'a deletion');
    await assertFails(db.doc('caForces/them/des/landship').update({ mark: 1 }), 'another nation’s');
  }
  const after = (await as('me').doc('caForces/me/des/landship').get()).data();
  assert.deepEqual(after, JSON.parse(JSON.stringify(stored(UP))), 'the record is still the server’s');
});

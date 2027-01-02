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
const PRIVATE = ['caForces/me', 'caForces/me/des/t1', 'caForces/me/mar/m1', 'caForces/me/plan/p1', 'caForces/me/bas/b1'];

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-ca-forces-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await db.doc('caForces/me').set({ v: 1, t: 1, reg: 'forbidden', div: { d1: { slots: [{ m: 't1', c: 40, x: 3 }] } } });
    await db.doc('caForces/me/des/t1').set({ v: 1, tier: 2 });
    await db.doc('caForces/me/mar/m1').set({ v: 1, to: 77 });
    await db.doc('caForces/me/plan/p1').set({ v: 1 });
    await db.doc('caForces/me/bas/b1').set({ v: 1, c: 412 });
    await db.doc('caHex/forbidden_77').set({ v: 1, u: 'me', m: 'm1', div: 'd1' });
    await db.doc('caDue/k1').set({ v: 1, u: 'me', m: 'm1', at: 5 });
    await db.doc('caPublic/me').set({ v: 1, t: 1, reg: 'forbidden', bases: [{ id: 'b1', hex: 412, lv: 3 }], title: 'regional' });
    await db.doc('caBaseMap/forbidden').set({ v: 1, t: 1, reg: 'forbidden', ck: 1, n: { me: { bases: [{ id: 'b1', hex: 412, lv: 3 }], title: 'regional' } } });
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

test('the region’s base map, every summary in one document: anyone reads it, no client writes it (#1200)', async () => {
  for (const db of [as('me'), as('them'), as('mod', { mod: true }), as('owner', { admin: true }), anon()]) { await assertSucceeds(db.doc('caBaseMap/forbidden').get()); await assertSucceeds(db.doc('caBaseMap/meridian').get(), 'one that is not there yet'); }
  for (const db of [as('me'), as('them'), as('mod', { mod: true }), as('owner', { admin: true }), anon()]) {
    await assertFails(db.doc('caBaseMap/forbidden').set({ v: 1, n: {} }));
    await assertFails(db.doc('caBaseMap/forbidden').update({ 'n.me.bases': [] }), 'not its own nation’s either');
    await assertFails(db.doc('caBaseMap/forbidden').delete());
    await assertFails(db.doc('caBaseMap/meridian').set({ v: 1, n: { me: { bases: [] } } }));
  }
});

/* the warnings of an attack (#856; docs/ca-warnings.md): the nation's own, to read and never to write */
test('a warning of an attack: read by the nation warned alone, and written by the server alone', async () => {
  for (const db of [as('them'), as('mod', { mod: true }), anon()]) for (const q of [db.doc('caForces/me/wrn/m1'), db.collection('caForces/me/wrn'), db.collectionGroup('wrn')]) await assertFails(q.get());
  const me = as('me'); await assertSucceeds(me.collection('caForces/me/wrn').get()); await assertFails(me.collectionGroup('wrn').get());
  await assertFails(me.doc('caForces/me/wrn/m1').set({ c: 1 })); await assertFails(me.doc('caForces/me/wrn/m1').delete());
  /* how they reach the player (#859): their choices go through the server */
  for (const db of [as('them'), as('mod', { mod: true }), anon()]) await assertFails(db.doc('caForces/me/tel/me').get());
  await assertSucceeds(me.doc('caForces/me/tel/me').get()); await assertFails(me.doc('caForces/me/tel/me').set({ q: 0 }));
});

/* the friendly armies that passed through its land (#925; docs/ca-marches.md › Passage): the host's own */
test('whose army passed through a nation’s land: read by that nation alone, and written by the server alone', async () => {
  for (const db of [as('them'), as('mod', { mod: true }), anon()]) for (const q of [db.doc('caForces/me/pas/them'), db.collection('caForces/me/pas'), db.collectionGroup('pas')]) await assertFails(q.get());
  const me = as('me'); await assertSucceeds(me.collection('caForces/me/pas').get()); await assertFails(me.doc('caForces/me/pas/them').set({ f: 'them' })); await assertFails(me.doc('caForces/me/pas/them').delete());
});

/* the war channel (#847; docs/ca-channel.md): each nation its own copy, and nobody writes in it, the nation itself included */
test('a war channel and its lines: read by the nation whose copy it is, and written by the server alone', async () => {
  for (const db of [as('them'), as('mod', { mod: true }), as('owner', { admin: true }), anon()]) for (const q of [db.doc('caForces/me/chn/c1'), db.collection('caForces/me/chn'), db.collection('caForces/me/chl').where('c', '==', 'c1'), db.collectionGroup('chn'), db.collectionGroup('chl')]) await assertFails(q.get());
  const me = as('me'); await assertSucceeds(me.collection('caForces/me/chn').orderBy('at', 'desc').limit(20).get()); await assertSucceeds(me.collection('caForces/me/chl').orderBy('t', 'desc').limit(60).get()); await assertFails(me.collectionGroup('chl').get());
  for (const db of [me, as('them'), as('owner', { admin: true })]) { await assertFails(db.collection('caForces/me/chl').add({ c: 'c1', k: 'war', at: 1, x: 'Hello' })); await assertFails(db.doc('caForces/me/chl/l1').set({ x: 'Hello' }, { merge: true })); await assertFails(db.doc('caForces/me/chn/c1').set({ dn: 'Hello' })); await assertFails(db.doc('caForces/me/chn/c1').delete()); }
});

/* marches and divisions on the map (#836; docs/ca-marches.md › On the map) are drawn from these alone */
test('where a march goes and which hex a division holds: closed to every other player, one by one and as a list', async () => {
  for (const db of [as('them'), as('mod', { mod: true }), anon()]) {
    for (const path of ['caForces/me/mar/m1', 'caHex/forbidden_77', 'caDue/k1']) await assertFails(db.doc(path).get(), path);
    for (const q of [db.collection('caForces/me/mar').where('st', 'in', ['go', 'in', 'stop', 'back']), db.collectionGroup('mar'), db.collectionGroup('mar').where('to', '==', 77), db.collection('caHex'), db.collection('caDue')]) await assertFails(q.get());
  }
  await assertSucceeds(as('me').collection('caForces/me/mar').where('st', 'in', ['go', 'in', 'stop', 'back']).get());
  await assertFails(as('me').collectionGroup('mar').get(), 'the nation itself asks for its own alone');
  await assertFails(as('me').doc('caHex/forbidden_77').get());
});

/* passage asked for in secret (#927; docs/ca-passage.md): the pair's document is the server's alone, each of the two reads its own copy,
   and an ally reads the line it was told, and nothing before it is told */
test('a request for passage: each of the two reads its own copy; an ally only what it was told; nobody else anything', async () => {
  const A = { v: 1, reg: 'forbidden', p: 'me~them', us: ['me', 'them'], i: 'r1', u: 'them', h: 'me', hx: [5], n: 24, st: 'ask', x: 9 };
  await seed(async db => { await db.doc('caAsks/me~them').set(A); await db.doc('caForces/me/ask/them').set({ ...A, s: 'h', o: 'them', tl: { ally: { t: 1 } } }); await db.doc('caForces/them/ask/me').set({ ...A, s: 'u', o: 'me' }); });
  /* the pair's own document holds what each of the two may not know of the other: nobody reads it, the two and the staff included */
  const all = { me: as('me'), them: as('them'), ally: as('ally'), other: as('other'), mod: as('mod', { mod: true }), owner: as('owner', { admin: true }), guest: anon() };
  for (const [who, db] of Object.entries(all)) { await assertFails(db.doc('caAsks/me~them').get(), who); await assertFails(db.collection('caAsks').get(), who); await assertFails(db.doc('caAsks/me~them').set(A), who); await assertFails(db.doc('caAsks/me~them').delete(), who); await assertFails(db.collectionGroup('ask').get(), who); }
  await assertSucceeds(all.me.doc('caForces/me/ask/them').get()); await assertSucceeds(all.me.collection('caForces/me/ask').get()); await assertSucceeds(all.them.doc('caForces/them/ask/me').get());
  /* the guest does not read the host's copy, which says whom the host told; nor does anyone else read either */
  await assertFails(all.them.doc('caForces/me/ask/them').get()); await assertFails(all.me.doc('caForces/them/ask/me').get());
  for (const who of ['ally', 'other', 'mod', 'owner', 'guest']) for (const p of ['caForces/me/ask/them', 'caForces/them/ask/me']) await assertFails(all[who].doc(p).get(), who + ' ' + p);
  for (const [who, db] of Object.entries(all)) { await assertFails(db.doc('caForces/me/ask/them').set({ ...A, st: 'yes' }), who); await assertFails(db.doc('caForces/them/ask/me').update({ st: 'yes' }), who); await assertFails(db.doc('caForces/me/ask/them').delete(), who); }
  /* told: a line of its own, which it alone reads */
  await seed(db => db.doc('caForces/ally/ask/t-r1').set({ v: 1, reg: 'forbidden', i: 'r1', s: 't', h: 'me', o: 'them', hx: [5], n: 24, at: 1 }));
  await assertSucceeds(all.ally.collection('caForces/ally/ask').get()); for (const who of ['me', 'them', 'other', 'mod', 'owner', 'guest']) await assertFails(all[who].doc('caForces/ally/ask/t-r1').get(), who); await assertFails(all.ally.doc('caForces/me/ask/them').get());
});

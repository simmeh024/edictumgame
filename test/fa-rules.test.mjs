// Diplomatic Relations in the rules (firestore.rules, docs/diplomatic-relations.md): the public record of a relationship,
// its published communiques and the history are read by anyone; what two alliances share (their channel, forum, pins and
// drafts) only by the members of either, and admins, also once it has ended; a player who leaves loses it; requests, the
// pair index, the audit, hidden communiques and pacing are the server's alone; nothing is written by any client.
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
const RID = 'R'.repeat(20), TID = 'T'.repeat(20);

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-fa-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async db => {
    await db.doc('alliances/A').set({ reg: 'meridian', ty: 'def', ld: 'a', mem: { a: { t: 1 }, m: { t: 1 } } });
    await db.doc('alliances/B').set({ reg: 'frostmarch', ty: 'def', ld: 'b', mem: { b: { t: 1 } } });
    await db.doc('faRel/' + RID).set({ al: ['A', 'B'], st: 'active', t: 1 });
    await db.doc(`faRel/${RID}/priv/s`).set({ pin: [] });
    await db.doc(`faRel/${RID}/chat/L1`).set({ a: 'a', x: 'Hello', t: 1 });
    await db.doc(`faRel/${RID}/topics/${TID}`).set({ a: 'b', ti: 'On peace', x: 'Words', t: 1 });
    await db.doc(`faRel/${RID}/topics/${TID}/replies/P1`).set({ a: 'a', x: 'Agreed', t: 2 });
    await db.doc(`faRel/${RID}/cq/C1`).set({ st: 'draft', ti: 'Draft', x: 'Words' });
    for (const p of ['faCfg/main', 'faCq/C2', 'faHist/H1', 'faReq/Q1', 'faPair/A~B', 'faAudit/U1', 'faCqHid/C3', 'faPace/a', 'faCred/a']) await db.doc(p).set({ x: 1, al: ['A', 'B'] });
  });
});

const SHARED = [`faRel/${RID}/priv/s`, `faRel/${RID}/chat/L1`, `faRel/${RID}/topics/${TID}`, `faRel/${RID}/topics/${TID}/replies/P1`, `faRel/${RID}/cq/C1`];

test('the public record, published communiques and the history are read by anyone', async () => {
  for (const db of [anon(), as('x')]) for (const p of ['faCfg/main', 'faRel/' + RID, 'faCq/C2', 'faHist/H1']) await assertSucceeds(db.doc(p).get());
  await assertSucceeds(anon().collection('faHist').where('al', 'array-contains', 'A').get());
});

test('what the two alliances share: members of either and admins, nobody else', async () => {
  for (const uid of ['a', 'm', 'b']) for (const p of SHARED) await assertSucceeds(as(uid).doc(p).get());
  await assertSucceeds(as('b').collection(`faRel/${RID}/chat`).orderBy('t', 'desc').limit(50).get());
  await assertSucceeds(as('m').collection(`faRel/${RID}/topics/${TID}/replies`).get());
  for (const p of SHARED) {
    await assertFails(as('x').doc(p).get());
    await assertFails(anon().doc(p).get());
    await assertSucceeds(as('admin', { admin: true }).doc(p).get());
  }
  await assertFails(as('x').collection(`faRel/${RID}/chat`).get());
});

test('the archives of an ended relationship stay with the members; a player who leaves loses them', async () => {
  await seed(db => db.doc('faRel/' + RID).update({ st: 'ended' }));
  await assertSucceeds(as('m').doc(`faRel/${RID}/chat/L1`).get());
  await seed(db => db.doc('alliances/A').update({ mem: { a: { t: 1 } } }));
  await assertFails(as('m').doc(`faRel/${RID}/chat/L1`).get());
  /* an alliance gone: the other's members still read it */
  await seed(db => db.doc('alliances/A').delete());
  await assertSucceeds(as('b').doc(`faRel/${RID}/chat/L1`).get());
  await assertFails(as('a').doc(`faRel/${RID}/chat/L1`).get());
});

test('requests, the pair index, the audit, hidden communiques and pacing are the server’s; a player reads only their own record', async () => {
  for (const db of [as('a'), as('b'), anon()]) for (const p of ['faReq/Q1', 'faPair/A~B', 'faAudit/U1', 'faCqHid/C3', 'faPace/a']) await assertFails(db.doc(p).get());
  await assertFails(as('a').collection('faReq').where('to', '==', 'A').get());
  await assertSucceeds(as('a').doc('faCred/a').get());
  await assertFails(as('b').doc('faCred/a').get());
});

test('no client writes anything of it, admins included', async () => {
  for (const db of [as('a'), as('admin', { admin: true }), anon()]) {
    for (const p of ['faCfg/main', 'faRel/' + RID, 'faCq/C9', 'faHist/H9', 'faReq/Q9', 'faCred/a', ...SHARED, `faRel/${RID}/chat/L9`]) await assertFails(db.doc(p).set({ x: 1 }));
    await assertFails(db.doc(`faRel/${RID}/chat/L1`).delete());
  }
});

// The ship-dark gate in the rules (firestore.rules caOn(r, part) and caParts(); docs/forbidden-reach.md › The ship-dark
// gate): the switches' document regionStatus/_ca is read by anyone and written by no client, admins included; with no
// switches every part is dark in all 39 real regions and on in the Forbidden Reach; and the rules answer as the server
// does (functions/ca-gate.js caOn) for every part and switch document. caOn guards no collection yet, so the rules are
// tried through a probe collection added to a copy of them here.   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';
import { CA_PARTS, caOn, caPartsOf } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

setLogLevel('error');
const real = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
/* the probe: a record may be created only where caOn(r, p) holds */
const PROBE = `    match /caProbe/{id} {
      allow create: if caOn(request.resource.data.r, request.resource.data.p);
    }
`;
const end = real.lastIndexOf('  }\n}');
assert.ok(end > 0, 'firestore.rules ends with its match block');
const rules = real.slice(0, end) + PROBE + real.slice(end);
const KEYS = Object.keys(CA_PARTS), REAL = DATA.regions.map(R => R.id);
let env, n = 0;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));
const sw = d => seed(db => d === undefined ? db.doc('regionStatus/_ca').delete() : db.doc('regionStatus/_ca').set(d));
const probe = (r, p) => as('player').doc('caProbe/p' + (n++)).set({ r, p });

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-ca-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

test('the switches are read by anyone and written by no client, admins included', async () => {
  await sw({ parts: { ca1: true }, t: 1 });
  await assertSucceeds(anon().doc('regionStatus/_ca').get());
  await assertSucceeds(as('player').doc('regionStatus/_ca').get());
  await assertSucceeds(as('player').collection('regionStatus').get());
  for (const db of [anon(), as('player'), as('owner', { admin: true }), as('mod', { mod: true }), as('tester', { fr: true }), as('test', { frt: 'player' })]) {
    await assertFails(db.doc('regionStatus/_ca').set({ parts: { ca2: true }, t: 2 }));
    await assertFails(db.doc('regionStatus/_ca').update({ 'parts.ca2': true }));
    await assertFails(db.doc('regionStatus/_ca').delete());
  }
  await sw(undefined);
  await assertFails(as('owner', { admin: true }).doc('regionStatus/_ca').set({ parts: { ca1: true } }), 'nor created');
});

test('with no switches, every part is dark in all 39 real regions and on in the Forbidden Reach', async () => {
  assert.equal(REAL.length, 39);
  for (const r of REAL) await assertFails(probe(r, 'ca1'));
  for (const k of KEYS) { await assertFails(probe('meridian', k)); await assertSucceeds(probe('forbidden', k)); }
  await assertFails(probe('forbidden', 'zz'), 'an unknown part is off even in the Forbidden Reach');
  await assertFails(probe('', 'ca1'));
});

test('the rules answer as the server does, for every part and switch document', async () => {
  const docs = [{}, { t: 1 }, { parts: {} }, { parts: { ca2: true }, t: 2 }, { parts: { ca2: 'true' } }, { parts: { ca2: 1 } }, { parts: { ca2: false } },
    { parts: 'ca2' }, { parts: Object.fromEntries(KEYS.map(k => [k, true])) }];
  for (const d of docs) {
    await sw(d);
    const parts = caPartsOf(d);
    for (const r of ['meridian', 'terra', 'forbidden']) for (const k of [...KEYS, 'zz']) {
      const want = caOn(r, k, parts), w = probe(r, k);
      await (want ? assertSucceeds(w) : assertFails(w));
    }
  }
  /* one part's switch opens that part in every real region, and no other */
  await sw({ parts: { di2: true }, t: 3 });
  for (const r of REAL) { await assertSucceeds(probe(r, 'di2')); await assertFails(probe(r, 'di1')); }
});

/* the Citadel Ares numbers (#785; functions/ca-config.js): a part's document is read where the part is on, and by
   admins; no client writes it; the server-only part has no rule, so nobody reads it, admins included */
test('a part’s numbers are read where the part is on and by admins, written by no client; the server-only part by nobody', async () => {
  await seed(async db => {
    await db.doc('caCfg/ca1').set({ v: 2, t: 1, over: { 'drill.minutes': 15 } });
    await db.doc('caCfg/pa1').set({ v: 2, t: 1, over: {} });
    await db.doc('caCfgSrv/all').set({ v: 2, h: 'x', over: { 'battle.spread': 0.2 } });
    await db.doc('caCfgVer/2').set({ v: 2, vals: {} });
    await db.doc('caCfgLog/a').set({ v: 2 });
  });
  const admin = () => as('owner', { admin: true });
  await sw(undefined);
  for (const db of [anon(), as('player'), as('mod', { mod: true }), as('tester', { fr: true }), as('test', { frt: 'player' })]) {
    await assertFails(db.doc('caCfg/ca1').get(), 'the switch off: dark in the real world');
  }
  await assertSucceeds(admin().doc('caCfg/ca1').get());
  await assertSucceeds(admin().doc('caCfg/pa1').get());
  await sw({ parts: { ca1: true }, t: 1 });
  await assertSucceeds(as('player').doc('caCfg/ca1').get(), 'ca1 is on: every player reads its numbers');
  await assertSucceeds(anon().doc('caCfg/ca1').get());
  await assertFails(as('player').doc('caCfg/pa1').get(), 'another part, still off');
  await assertFails(as('player').doc('caCfg/zz').get(), 'no such part');
  await assertFails(as('player').collection('caCfg').get(), 'not the whole collection: the parts that are off are in it');
  for (const db of [anon(), as('player'), admin(), as('mod', { mod: true })]) {
    await assertFails(db.doc('caCfg/ca1').set({ v: 9, over: { 'drill.minutes': 1 } }));
    await assertFails(db.doc('caCfg/ca1').update({ v: 9 }));
    await assertFails(db.doc('caCfg/ca1').delete());
    for (const p of ['caCfgSrv/all', 'caCfgVer/2', 'caCfgLog/a']) {
      await assertFails(db.doc(p).get(), p + ' is the server’s alone');
      await assertFails(db.doc(p).set({ v: 9 }));
    }
  }
});

/* the go-live records and the rollback export (#777, #779; functions/ca-golive.js, functions/ca-export.js): every
   nation's records as they were just before a switch, read by admins only through the console, never by a client */
test('the presses and the rollback export are closed to every client, admins included', async () => {
  await seed(async db => {
    await db.doc('caGoLive/g0000000000000000001').set({ parts: ['ca1'], state: 'done' });
    await db.doc('caExport/g0000000000000000001').set({ parts: ['ca1'], state: 'ready', n: 1 });
    await db.doc('caExport/_live').set({ x: { g0000000000000000001: 1 } });
    await db.doc('caExport/g0000000000000000001/caxRows/alice~nations').set({ c: 'nations', u: 'alice', d: { name: 'Aliceland' } });
  });
  for (const db of [anon(), as('alice'), as('mod', { admin: true }), as('mod2', { moderator: true })]) {
    for (const p of ['caGoLive/g0000000000000000001', 'caExport/g0000000000000000001', 'caExport/_live', 'caExport/g0000000000000000001/caxRows/alice~nations']) {
      await assertFails(db.doc(p).get(), p + ' is the server’s alone');
      await assertFails(db.doc(p).set({ v: 9 }));
      await assertFails(db.doc(p).delete());
    }
    await assertFails(db.collection('caExport').get());
    await assertFails(db.collection('caExport/g0000000000000000001/caxRows').where('u', '==', 'alice').get());
    await assertFails(db.collectionGroup('caxRows').where('u', '==', 'alice').get());
  }
});

/* a Forbidden Reach Veteran's record (#780; functions/fr-reset.js): the server's alone. The game knows a Veteran from the
   claim frv on the sign-in token, so not even the Veteran reads it */
test('a Veteran’s record is closed to every client, the Veteran and admins included', async () => {
  await seed(async db => { await db.doc('frVet/alice').set({ t: 1, parts: ['ca1'], press: 'g1', name: 'Aliceland', test: 'Test Aliceland' }); });
  for (const db of [anon(), as('alice'), as('alice', { frv: 1 }), as('mod', { admin: true }), as('mod2', { moderator: true })]) {
    await assertFails(db.doc('frVet/alice').get(), 'the server’s alone');
    await assertFails(db.doc('frVet/alice').set({ t: 2 }));
    await assertFails(db.doc('frVet/bob').set({ t: 2 }), 'nobody makes themselves one');
    await assertFails(db.doc('frVet/alice').delete());
    await assertFails(db.collection('frVet').get());
  }
});

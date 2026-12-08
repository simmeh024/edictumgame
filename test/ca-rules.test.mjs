// The ship-dark gate in the rules (firestore.rules caOn(r, part) and caParts(); docs/forbidden-reach.md › The ship-dark
// gate): the switches' document regionStatus/_ca is read by anyone and written by no client, admins included; with no
// switches every part is dark in all 27 real regions and on in the Forbidden Reach; and the rules answer as the server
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

test('with no switches, every part is dark in all 27 real regions and on in the Forbidden Reach', async () => {
  assert.equal(REAL.length, 27);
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

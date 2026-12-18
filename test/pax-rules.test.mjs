// The Pax switches in the rules (#931; firestore.rules paxOn(r, sw, part), paxParts() and paxSees(d); docs/forbidden-reach.md
// › The Pax switches): a Pax feature is open where its part is on and its own switch, regionStatus/_ca pax.<sw>, is on,
// and in the Forbidden Reach always; the rules answer as the server does (functions/ca-gate.js paxOn) for every switch,
// part and switch document; no client writes a Pax switch; and a Pax document is read only in its own realm, 'reach' in
// the Forbidden Reach's database and 'real' in (default) (functions/pax-realm.js paxSeesDb). No Pax collection exists yet,
// so the rules are tried through probe collections added to a copy of them here, in both databases' rules.
//   npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';
import { PAX_SW, CA_PARTS, paxOn, paxOf, caPartsOf } from '../functions/ca-gate.js';
import { wall } from '../tools/forbidden-rules.mjs';
import DATA from '../functions/civic-data.json' with { type: 'json' };

setLogLevel('error');
/* the probes: a record may be created only where paxOn(r, s, p) holds; a record is read only where paxSees(it) */
const PROBE = `    match /paxProbe/{id} {
      allow create: if paxOn(request.resource.data.r, request.resource.data.s, request.resource.data.p);
    }
    match /paxSeen/{id} {
      allow read: if paxSees(resource.data);
    }
`;
const REAL_RULES = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const withProbe = src => { const end = src.lastIndexOf('  }\n}'); assert.ok(end > 0, 'the rules end with their match block'); return src.slice(0, end) + PROBE + src.slice(end); };
const SW = Object.keys(PAX_SW), PARTS = Object.keys(CA_PARTS), REAL = DATA.regions.map(R => R.id);
const PAIRS = SW.flatMap(s => PAX_SW[s].parts.map(p => [s, p]));
let env, n = 0;
const as = (uid, claims) => env.authenticatedContext(uid, claims).firestore(), anon = () => env.unauthenticatedContext().firestore();
const seed = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));
const sw = d => seed(db => d === undefined ? db.doc('regionStatus/_ca').delete() : db.doc('regionStatus/_ca').set(d));
const probe = (r, s, p) => as('player').doc('paxProbe/p' + (n++)).set({ r, s, p });
const on = (parts, pax) => ({ parts: Object.fromEntries(parts.map(p => [p, true])), pax: Object.fromEntries(pax.map(s => [s, true])), t: 1 });

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-pax-rules', firestore: { rules: withProbe(REAL_RULES) } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

test('no client writes a Pax switch, admins included', async () => {
  await sw(on(['pa1'], []));
  for (const db of [anon(), as('player'), as('owner', { admin: true }), as('mod', { mod: true }), as('tester', { fr: true }), as('test', { frt: 'player' })]) {
    await assertFails(db.doc('regionStatus/_ca').update({ 'pax.appeals': true }));
    await assertFails(db.doc('regionStatus/_ca').set({ pax: { appeals: true } }, { merge: true }));
  }
  await assertSucceeds(as('player').doc('regionStatus/_ca').get(), 'read by anyone, with the part switches');
});

test('with no switches, every Pax feature is dark in all 27 real regions and on in the Forbidden Reach', async () => {
  for (const r of REAL) await assertFails(probe(r, 'appeals', 'pa1'));
  for (const [s, p] of PAIRS) { await assertFails(probe('meridian', s, p)); await assertSucceeds(probe('forbidden', s, p)); }
  await assertFails(probe('forbidden', 'zz', 'pa1'), 'an unknown switch is off even in the Forbidden Reach');
  await assertFails(probe('forbidden', 'prize', 'pa1'), 'and a part its switch does not ship in');
  await assertFails(probe('forbidden', 'neutral', 'zz'));
});

test('the rules answer as the server does, for every switch, part and switch document', async () => {
  const docs = [{}, { pax: { appeals: true } }, on(['pa1'], []), on(['pa1'], ['appeals']), on(['pa1'], ['neutral']), { parts: { pa1: true }, pax: { appeals: 'true' } },
    { parts: { pa1: true }, pax: { appeals: 1 } }, { parts: { pa1: true }, pax: 'appeals' }, on(['pas', 'pa2'], ['centres', 'prize']), on(PARTS, SW)];
  for (const d of docs) {
    await sw(d);
    const parts = caPartsOf(d), pax = paxOf(d);
    for (const r of ['meridian', 'forbidden']) for (const [s, p] of [...PAIRS, ['prize', 'pa1'], ['zz', 'pa1']]) {
      const want = paxOn(r, s, p, parts, pax), w = probe(r, s, p);
      await (want ? assertSucceeds(w) : assertFails(w));
    }
  }
  /* one switch with its part opens that feature in every real region, and no other */
  await sw(on(['pa2'], ['prize']));
  for (const r of REAL) { await assertSucceeds(probe(r, 'prize', 'pa2')); await assertFails(probe(r, 'eras', 'pa2')); await assertFails(probe(r, 'centres', 'pa2')); }
});

test('a Pax document is read only in its own realm: the real world’s in (default), never the Reach’s', async () => {
  await seed(async db => {
    await db.doc('paxSeen/reach').set({ realm: 'reach', host: 'npc-forbidden-nullmark' });
    await db.doc('paxSeen/real').set({ realm: 'real', host: 'npc-vellmark' });
    await db.doc('paxSeen/none').set({ host: 'npc-vellmark' });
    await db.doc('paxSeen/odd').set({ realm: 'Reach' });
  });
  for (const db of [anon(), as('player'), as('owner', { admin: true })]) {
    await assertSucceeds(db.doc('paxSeen/real').get());
    await assertFails(db.doc('paxSeen/reach').get(), 'a Forbidden Reach mission never shows outside it');
    await assertFails(db.doc('paxSeen/none').get(), 'nor one with no realm');
    await assertFails(db.doc('paxSeen/odd').get());
  }
});

/* the Forbidden Reach's own database: its rules are the real ones behind a wall (tools/forbidden-rules.mjs), here with the
   probes walled as everything else is. (The emulator's database is named (default) here, so the realm is tried above.) */
test('in the Forbidden Reach’s rules, every Pax feature is open to its testers, behind the wall', async () => {
  const fr = await initializeTestEnvironment({ projectId: 'demo-edictum-pax-rules-fr', firestore: { rules: wall(withProbe(REAL_RULES)) } });
  try {
    const gen = readFileSync(new URL('../firestore.forbidden.rules', import.meta.url), 'utf8');
    assert.ok(gen.includes(REAL_RULES.match(/    function paxOn\(r, sw, part\) \{[\s\S]*?\n    \}\n/)[0]), 'firestore.forbidden.rules has the same paxOn');
    assert.ok(gen.includes(REAL_RULES.match(/    function paxSees\(d\) \{[\s\S]*?\n    \}\n/)[0]), 'and the same paxSees');
    await fr.withSecurityRulesDisabled(async ctx => { await ctx.firestore().doc('frRole/holder').set({ t: 1 }); });
    const tester = fr.authenticatedContext('test1', { frt: 'holder' }).firestore(), stranger = fr.authenticatedContext('player').firestore();
    for (const [s, p] of PAIRS) await assertSucceeds(tester.doc('paxProbe/f' + (n++)).set({ r: 'forbidden', s, p }));
    await assertFails(tester.doc('paxProbe/f' + (n++)).set({ r: 'meridian', s: 'appeals', p: 'pa1' }), 'a real region’s, dark as anywhere');
    await assertFails(stranger.doc('paxProbe/f' + (n++)).set({ r: 'forbidden', s: 'appeals', p: 'pa1' }), 'nobody outside the wall');
  } finally { await fr.cleanup(); }
});

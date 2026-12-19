// Doctrina's fields and the rules (#960; docs/doctrina-gate.md). The rules cannot read a nation's record (its JSON text j,
// or the deflated bytes z): they save only the record the server permitted (permitted in firestore.rules), and the server
// permits Doctrina's fields (gv, ih, inm; dc, dct) only where their part is on (caHold in functions/ca-gate.js, through
// every save: test/doctrina-save.test.mjs). So, in every real region with the switches off:
//   - the fields as fields of the stored document are refused (validNation lists the only ones it may have);
//   - a record carrying them inside is refused: the permit the server makes for it carries none, and the rules take only
//     the record the permit names, in either form (j or z);
//   - the record as the server permitted it, without them, is saved.
// With a part's switch on, the server's permit carries that part's fields and the record is saved with them.
//   npm run test:rules
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { setLogLevel } from 'firebase/firestore';
import { CA_FIELDS, caHold, caPartsOf } from '../functions/ca-gate.js';
import DATA from '../functions/civic-data.json' with { type: 'json' };

setLogLevel('error');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const REAL = DATA.regions.map(R => R.id), ALL = [...CA_FIELDS.di1, ...CA_FIELDS.di2];
const VAL = { gv: { c: 4, o: 13, t: 1.8e12, p: -1, pt: 1.79e12 }, ih: [[1.8e12, 'found', 13, 0]], inm: { 'mil.guard': ['royal', 'guard'] },
  dc: { k: 'armedNeutrality', f: '', t: 1.8e12, pt: 0 }, dct: { armedNeutrality: 3 } };
const NOW = () => firebase.firestore.FieldValue.serverTimestamp();
const J = v => JSON.parse(JSON.stringify(v));
let env, k = 0;
const as = uid => env.authenticatedContext(uid).firestore();
const admin = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));

/* a page's first save of a nation (src/shim.js): the record's text, the stored document and its summary */
const recordOf = (reg, extra = {}) => ({ name: 'Doctrinia ' + (k++), reg, updatedAt: Date.now(), pop: 1200, ...extra });
const docOf = (rec, extra = {}) => ({ v: 1, j: JSON.stringify(rec), reg: rec.reg, name: rec.name, updatedAt: rec.updatedAt, ts: NOW(), pop: 1200, army: 40, cl: 3, rev: 1, ...extra });
/* the permit the server makes for a save (functions/civic.js, permit): for the record it settled, which is what caHold left */
async function permit(uid, rec, parts, zip = false) {
  const held = J(rec);
  caHold(held, {}, rec.reg, parts);
  const j = JSON.stringify(held), id = 'p' + (k++);
  await admin(db => db.doc(`nationPermits/${uid}/requests/${id}`).set({ j, ...(zip ? { z: firebase.firestore.Blob.fromUint8Array(new Uint8Array(deflateRawSync(Buffer.from(j)))) } : {}),
    reg: rec.reg, name: rec.name, pop: 1200, army: 40, cl: 3, updatedAt: rec.updatedAt, rev: 1, exp: firebase.firestore.Timestamp.fromMillis(Date.now() + 120000) }));
  return { id, held, j };
}
function write(uid, nation) {
  const db = as(uid), b = db.batch();
  b.set(db.doc('nations/' + uid), nation);
  b.set(db.doc('summaries/' + uid), { reg: nation.reg, name: nation.name, pop: nation.pop, t: nation.updatedAt });
  return b.commit();
}
const stored = async uid => { let j = null; await admin(async db => { j = (await db.doc('nations/' + uid).get()).get('j'); }); return JSON.parse(j); };
/* the fields as fields of the document itself, in values Firestore can hold (no list inside a list) */
const TOP = { ...VAL, ih: ['found'] };

before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-edictum-doctrina-rules', firestore: { rules } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  /* the regions marked soon (Terra, and the twelve of 19 Dec 2026), closed until an admin opens them, open here so that
     every real region is tried */
  for (const R of DATA.regions.filter(R => R.soon)) await admin(db => db.doc('regionStatus/' + R.id).set({ enabled: true }));
});

test('Doctrina’s fields are no fields of the stored document: refused in every region, permit or none', async () => {
  const only = rules.match(/function validNation\(d\) \{\s*return d\.keys\(\)\.hasAll\(\[[^\]]*\]\)\s*&& d\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/);
  assert.ok(only, 'firestore.rules lists the only fields a nation’s document may have');
  for (const f of ALL) assert.ok(!only[1].includes(`'${f}'`), f + ' is not one of them');
  for (const f of ALL) {
    const uid = 'top-' + f, rec = recordOf('meridian'), p = await permit(uid, rec, caPartsOf(null));
    await assertFails(write(uid, docOf(rec, { permit: p.id, [f]: TOP[f] })), f + ' beside the record');
    await assertSucceeds(write(uid, docOf(rec, { permit: p.id })), 'and the same save without it is saved: the field was the reason');
  }
  for (const reg of REAL) {
    const uid = 'top-all-' + reg, rec = recordOf(reg), p = await permit(uid, rec, caPartsOf({ parts: { di1: true, di2: true } }));
    await assertFails(write(uid, docOf(rec, { permit: p.id, ...TOP })), 'all five beside the record in ' + reg + ', even with the switches on');
    await assertSucceeds(write(uid, docOf(rec, { permit: p.id })), 'and the record alone is saved');
  }
});

test('with the switches off, a record carrying them is refused in every real region, and saved only as the server held it', async () => {
  assert.equal(REAL.length, 39);
  for (const reg of REAL) {
    const uid = 'in-' + reg, rec = recordOf(reg, J(VAL)), p = await permit(uid, rec, caPartsOf(null));
    assert.deepEqual(ALL.filter(f => f in p.held), [], 'the server’s permit carries none of them');
    await assertFails(write(uid, docOf(rec, { permit: p.id })), 'the page’s own record, with them, in ' + reg);
    await assertSucceeds(write(uid, docOf(p.held, { permit: p.id })), 'the record the server permitted');
    const s = await stored(uid);
    assert.deepEqual(ALL.filter(f => f in s), [], 'stored without them');
    assert.equal(s.name, rec.name);
  }
  /* one field at a time, and the deflated form (v 2) */
  for (const f of ALL) {
    const uid = 'one-' + f, rec = recordOf('greywater', { [f]: VAL[f] }), p = await permit(uid, rec, caPartsOf(null));
    await assertFails(write(uid, docOf(rec, { permit: p.id })), f + ' alone');
  }
  const uid = 'zip', rec = recordOf('saffron', J(VAL)), p = await permit(uid, rec, caPartsOf(null), true);
  const z = j => firebase.firestore.Blob.fromUint8Array(new Uint8Array(deflateRawSync(Buffer.from(j))));
  const { j, ...v2 } = docOf(rec, { v: 2, permit: p.id });
  await assertFails(write(uid, { ...v2, z: z(JSON.stringify(rec)) }), 'their deflated bytes');
  await assertSucceeds(write(uid, { ...v2, z: z(p.j) }), 'the deflated bytes the server permitted');
});

test('with a part’s switch on, the server’s permit carries that part’s fields, and the record is saved with them', async () => {
  const one = recordOf('mistral', J(VAL)), p1 = await permit('on-di1', one, caPartsOf({ parts: { di1: true } }));
  assert.deepEqual(ALL.filter(f => f in p1.held), ['gv', 'ih', 'inm'], 'the identity layer’s fields; the doctrine’s wait for di2');
  await assertSucceeds(write('on-di1', docOf(p1.held, { permit: p1.id })));
  assert.deepEqual(J((await stored('on-di1')).gv), VAL.gv);
  const two = recordOf('mistral', J(VAL)), p2 = await permit('on-both', two, caPartsOf({ parts: { di1: true, di2: true } }));
  assert.deepEqual(ALL.filter(f => f in p2.held), ALL);
  await assertSucceeds(write('on-both', docOf(two, { permit: p2.id })), 'the page’s own record, now the one permitted');
  assert.deepEqual(J(await stored('on-both')), J(two));
  /* the Forbidden Reach's nations are in its own database, under its own rules: every part is on there, so the server
     permits them all (test/doctrina-save.test.mjs) */
  const r = recordOf('meridian', J(VAL)); r.reg = 'forbidden';
  const held = J(r); assert.deepEqual(caHold(held, {}, 'forbidden', caPartsOf(null)), []);
});

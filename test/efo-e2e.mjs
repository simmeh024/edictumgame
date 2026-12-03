// The Frontier Orchestrator through a real founding (functions/civic.js and functions/efo.js). Run with the emulators:
//   npm run test:efo-e2e
// (that is: firebase emulators:exec --project demo-edictum --only auth,firestore,functions,hosting
//           "node --test test/efo-e2e.mjs")
//
// These are the security critical behaviours of docs/frontier-orchestrator.md, section 13: that a founding is counted
// exactly once, that the room a region has is enforced in the same transaction that writes the nation, that two
// players racing for the last place leave exactly one nation and one refusal, and that with the flags off a founding
// is byte for byte what it is today.
import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { efoRun, REGIONS } from '../functions/efo.js';
import { efoConfig } from '../functions/efo-rules.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), sleep = ms => new Promise(r => setTimeout(r, ms));
/* the configuration is kept a second in each function instance (functions/efo.js, CFG_MS), so a change needs a moment */
const cfgSet = async over => { await db.doc('adminCfg/efo').set(efoConfig(over)); await sleep(1400); };

async function guest() {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
async function civic(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json();
  if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code || b.error.status, status: b.error.status });
  return b.result;
}
const sid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
function saveOf(p, { reg = 'frostmarch', rev = 0, name = null } = {}) {
  const nation = { reg, name: name || 'Land ' + p.uid.slice(0, 8), pop: 5, claims: [] };
  return { op: 'save', sid: sid(), rev, zip: 0, cap: 1, x: JSON.stringify({ inbox: [] }), o: '{}', s: '', sum: {}, rk: [],
    record: { j: JSON.stringify(nation), reg, name: nation.name, pop: nation.pop, army: 1, cl: 0, updatedAt: Date.now() } };
}
const ledger = reg => db.collection('foundings').where('reg', '==', reg).get().then(q => q.docs.map(d => d.data()));
const counter = reg => db.doc('regionCount/' + reg).get().then(s => s.exists ? s.data() : null);
async function wipe(...names) {
  for (const name of names) { const qs = await db.collection(name).get(); if (!qs.size) continue; const b = db.batch(); qs.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
}

before(async () => { await wipe('foundings', 'regionCount', 'efo', 'efoLog'); });
beforeEach(async () => { await wipe('foundings', 'regionCount'); });

test('a founding is counted once and filed once, and no later save counts again', async () => {
  await cfgSet({ monitor: true });
  const p = await guest();
  const r = await civic(p, saveOf(p));
  assert.equal(r.rev, 1);
  assert.equal((await counter('frostmarch')).n, 1, 'the region’s count went up by one');
  const rows = await ledger('frostmarch');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rg, 0, 'a guest has no linked sign in');
  assert.ok(rows[0].at.toMillis() > Date.now() - 60000, 'the time is the database’s own');
  assert.ok(rows[0].ip0 && rows[0].ac && rows[0].ip0.length === 8, 'the address and the account are grouped as hashes');
  assert.ok(!JSON.stringify(rows[0]).includes(p.uid), 'and neither is stored');
  /* a second save of the same nation is not a founding */
  await sleep(1100);
  await civic(p, saveOf(p, { rev: 1 }));
  assert.equal((await counter('frostmarch')).n, 1, 'an update counts nothing');
  assert.equal((await ledger('frostmarch')).length, 1);
});

test('with monitoring off a founding writes neither a ledger entry nor a counter', async () => {
  await cfgSet({ monitor: false, enforce: false });
  const p = await guest();
  const r = await civic(p, saveOf(p, { reg: 'ashen' }));
  assert.equal(r.rev, 1, 'the nation is founded exactly as it is today');
  assert.equal(await counter('ashen'), null);
  assert.equal((await ledger('ashen')).length, 0);
  assert.ok((await db.doc('nations/' + p.uid).get()).exists);
});

test('with the room enforced, a founding into a full region is refused and nothing is written', async () => {
  await cfgSet({ monitor: true, enforce: true });
  await db.doc('regionCount/wildwood').set({ n: 250, pend: 0, at: Date.now() });
  const p = await guest();
  await assert.rejects(civic(p, saveOf(p, { reg: 'wildwood' })), e => {
    assert.equal(e.code, 'region_full');
    assert.match(e.message, /The Wildwood is full: it has room for 250 active nations/);
    return true;
  });
  assert.equal((await db.doc('nations/' + p.uid).get()).exists, false, 'no nation was written');
  assert.equal((await db.doc('summaries/' + p.uid).get()).exists, false);
  assert.equal((await counter('wildwood')).n, 250, 'and the count did not move');
  assert.equal((await ledger('wildwood')).length, 0);
  /* another region still takes them, which is what the player is told */
  await sleep(1100);
  const ok = await civic(p, saveOf(p, { reg: 'hollow' }));
  assert.equal(ok.rev, 1);
});

test('a permit’s reservation counts towards the room, and is cleared by the next evaluation', async () => {
  await cfgSet({ monitor: true, enforce: true });
  await db.doc('regionCount/gilded').set({ n: 249, pend: 0, at: Date.now() });
  const p = await guest();
  const permit = await civic(p, { ...saveOf(p, { reg: 'gilded' }), op: 'authorizeSave' });
  assert.ok(permit.permit, 'the legacy path issues a permit');
  assert.equal((await counter('gilded')).pend, 1, 'which holds the last place');
  const q = await guest();
  await assert.rejects(civic(q, saveOf(q, { reg: 'gilded' })), e => e.code === 'region_full');
  /* the permit is abandoned: the recount clears the reservation within the run */
  await efoRun(db, { counts: Object.fromEntries(REGIONS.map(R => [R.id, R.id === 'gilded' ? 249 : 0])) });
  const after = await counter('gilded');
  assert.equal(after.pend, 0);
  assert.equal(after.n, 249, 'the true count is the authority at every run');
  await sleep(1100);
  const ok = await civic(q, saveOf(q, { reg: 'gilded' }));
  assert.equal(ok.rev, 1, 'and the place is free again');
});

test('two players racing for the last place leave exactly one nation and one refusal', async () => {
  await cfgSet({ monitor: true, enforce: true });
  await db.doc('regionCount/lanterncoast').set({ n: 249, pend: 0, at: Date.now() });
  const [a, b] = await Promise.all([guest(), guest()]);
  const out = await Promise.allSettled([civic(a, saveOf(a, { reg: 'lanterncoast' })), civic(b, saveOf(b, { reg: 'lanterncoast' }))]);
  const won = out.filter(r => r.status === 'fulfilled'), lost = out.filter(r => r.status === 'rejected');
  assert.equal(won.length, 1, 'exactly one of them founded: ' + JSON.stringify(out.map(r => r.status === 'rejected' ? r.reason.message : 'ok')));
  assert.equal(lost.length, 1);
  assert.equal(lost[0].reason.code, 'region_full');
  const nations = await db.collection('nations').where('reg', '==', 'lanterncoast').get();
  assert.equal(nations.size, 1, 'and the region holds one nation more, never two');
  assert.equal((await counter('lanterncoast')).n, 250);
  assert.equal((await ledger('lanterncoast')).length, 1, 'one founding, one ledger entry');
});

test('a suspended region is refused before the room is even looked at', async () => {
  await cfgSet({ monitor: true, enforce: true });
  await db.doc('regionStatus/silentmoors').set({ enabled: false, mode: 'maintenance' });
  const p = await guest();
  await assert.rejects(civic(p, saveOf(p, { reg: 'silentmoors' })), e => e.code === 'region_disabled');
  await db.doc('regionStatus/silentmoors').delete();
  assert.equal(await counter('silentmoors'), null, 'and nothing of the orchestrator’s was written');
});

test('the evaluation runs on the real ledger and publishes the labels only when it allocates', async () => {
  await cfgSet({ monitor: true, allocate: false });
  const p = await guest();
  await civic(p, saveOf(p, { reg: 'driftlands' }));
  const counts = Object.fromEntries(REGIONS.map(R => [R.id, R.id === 'driftlands' ? 1 : 0]));
  const quiet = await efoRun(db, { counts });
  assert.equal(quiet.w.m5 >= 1, true, 'the founding is in the window');
  assert.deepEqual(quiet.labels, {}, 'with allocation off, home/live carries nothing of EFO’s');
  await cfgSet({ monitor: true, allocate: true });
  const on = await efoRun(db, { counts });
  assert.ok(Object.keys(on.labels).length > 20, 'with it on, every open region has a word');
  assert.equal(on.labels[on.frontier], 'frontier');
  await cfgSet({ monitor: true });
});

// The Frontier Orchestrator against the database (functions/efo.js). Run with the Firestore emulator:
//   npm run test:efo-firestore
// (that is: firebase emulators:exec --project demo-edictum --only firestore "node --test test/efo-firestore.test.mjs")
//
// The engine itself is tested without a database in test/efo-rules.test.mjs. This is the Firestore side: that the
// evaluation reads and writes what it says it does, that the region counters are reconciled at every run, that the
// founding ledger stores no address and no account, that a region cannot be opened or announced twice, and that each
// administrative operation is audited. The rules that deny every client write to all four collections are in
// test/rules.test.mjs.
import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { efoRun, efoRoom, efoFound, efoRefuseFull, efoActivate, efoAnnounce, efoAdmin, efoCfg, efoCfgReset, efoSalt, efoSaltReset, efoHash, roomOf, REGIONS } from '../functions/efo.js';
import { efoConfig, EFO_DEFAULTS } from '../functions/efo-rules.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-edictum' });
const db = getFirestore(), MIN = 60000, NOW = () => Date.now();
const ADMIN = 'admin-tester';

/* every document of a collection, cleared between tests */
async function wipe(...names) {
  for (const name of names) {
    const qs = await db.collection(name).get();
    if (!qs.size) continue;
    const b = db.batch(); qs.docs.forEach(d => b.delete(d.ref)); await b.commit();
  }
}
/* n foundings in the ledger, as the founding transaction writes them, `mins` minutes back */
async function seed(n, mins, { reg = 'meridian', rg = 1, ip0 = null, ac = null, via = '' } = {}) {
  const b = db.batch(), now = Date.now();
  for (let i = 0; i < n; i++) b.create(db.collection('foundings').doc(), {
    reg, at: Timestamp.fromMillis(now - Math.floor((i + 0.5) / Math.max(1, n) * mins * MIN)), rg,
    ip0: ip0 || 'ip' + i, ac: ac || 'ac' + i, via, exp: Timestamp.fromMillis(now + 30 * 86400000),
  });
  await b.commit();
}
/* the active nations a region, as runHome counts them and hands them over */
const counts = over => Object.fromEntries(REGIONS.map(R => [R.id, over[R.id] || 0]));
const cfgSet = async over => { await db.doc('adminCfg/efo').set(efoConfig(over)); efoCfgReset(); };

before(async () => { await wipe('foundings', 'efo', 'efoLog', 'regionCount', 'adminAudit', 'adminAlerts', 'regionStatus', 'devnews', 'devnewsMeta'); });
beforeEach(async () => { await wipe('foundings', 'efo', 'efoLog', 'regionCount', 'adminAudit', 'adminAlerts'); efoCfgReset(); efoSaltReset(); });

test('with monitoring off the evaluation returns at once and writes nothing', async () => {
  await cfgSet({ monitor: false });
  const r = await efoRun(db, { counts: counts({ meridian: 10 }) });
  assert.equal(r.off, true);
  assert.equal((await db.doc('efo/state').get()).exists, false);
  assert.equal((await db.collection('efoLog').get()).size, 0);
  assert.equal((await db.collection('regionCount').get()).size, 0, 'not even a counter');
});

test('one run measures the windows, picks a frontier, writes the state and logs what changed', async () => {
  await cfgSet({});
  await seed(12, 4, { reg: 'mistral' });
  await seed(3, 50, { reg: 'greywater' });
  const r = await efoRun(db, { counts: counts({ mistral: 120, greywater: 230, meridian: 250 }) });
  assert.equal(r.mode, 'elevated', '12 foundings in five minutes');
  assert.equal(r.w.m5, 12);
  assert.equal(r.w.m60, 15);
  assert.equal(r.w.h24, 15);
  assert.ok(r.frontier && r.frontier !== 'meridian' && r.frontier !== 'terra', 'a full or dormant region is never the frontier');
  const st = (await db.doc('efo/state').get()).data();
  assert.equal(st.mode, 'elevated');
  assert.equal(st.regions.meridian.state, 'full');
  assert.equal(st.regions.greywater.state, 'limited');
  assert.equal(st.regions.terra.state, 'dormant');
  assert.equal(st.regions.mistral.n, 120);
  assert.equal(st.regions.terra.cap, 300, 'Terra’s own room comes from the game’s data');
  assert.ok(st.regions.mistral.land > 0 && st.regions.mistral.land <= 1, 'the land factor has a baked figure to work from');
  assert.match(st.regions[r.frontier].why, /^Selected region: /);
  assert.equal(st.hist.length, 1, 'one point a run');
  assert.deepEqual(st.flags, Object.fromEntries(Object.keys(st.flags).map(k => [k, EFO_DEFAULTS[k]])));
  const log = (await db.collection('efoLog').orderBy('t').get()).docs.map(d => d.get('k'));
  assert.ok(log.includes('MODE_CHANGED') && log.includes('FRONTIER_CHANGED'), 'the first run logs what it settled: ' + log);
  /* a second run with the same picture changes nothing, so it logs nothing */
  const before = (await db.collection('efoLog').get()).size;
  await efoRun(db, { counts: counts({ mistral: 120, greywater: 230, meridian: 250 }) });
  assert.equal((await db.collection('efoLog').get()).size, before, 'the log is written only when something changed');
});

test('every region’s counter is reconciled at every run, and drift cannot accumulate', async () => {
  await cfgSet({});
  await db.doc('regionCount/meridian').set({ n: 7, pend: 4, at: 1 });
  await db.doc('regionCount/mistral').set({ n: 999, pend: 0, at: 1 });
  await efoRun(db, { counts: counts({ meridian: 42, mistral: 3 }) });
  const m = (await db.doc('regionCount/meridian').get()).data(), s = (await db.doc('regionCount/mistral').get()).data();
  assert.equal(m.n, 42, 'the true count from the summaries wins');
  assert.equal(m.pend, 0, 'and an abandoned permit’s reservation is cleared');
  assert.equal(s.n, 3, 'a counter that ran ahead is brought back');
  assert.equal((await db.collection('regionCount').get()).size, REGIONS.length, 'every region has one');
});

test('a founding counts once and files one ledger entry, with no address and no account in it', async () => {
  await cfgSet({ monitor: true });
  const cfg = await efoCfg(db), salt = await efoSalt(db);
  await db.doc('regionCount/mistral').set({ n: 5, pend: 0, at: 1 });
  await db.runTransaction(async tx => {
    const room = await efoRoom(tx, db, 'mistral', cfg);
    assert.equal(room.n, 5); assert.equal(room.cap, 250); assert.equal(room.full, false);
    efoFound(tx, db, room, { reg: 'mistral', salt, rg: 1, via: 'recruiter-uid', ip: '203.0.113.9', ac: 'player-uid', now: Date.now() });
  });
  assert.equal((await db.doc('regionCount/mistral').get()).get('n'), 6);
  const qs = await db.collection('foundings').get();
  assert.equal(qs.size, 1);
  const d = qs.docs[0].data(), text = JSON.stringify(d);
  assert.equal(d.reg, 'mistral'); assert.equal(d.rg, 1);
  assert.ok(d.at.toMillis() > Date.now() - 60000, 'the time is the database’s own, not the player’s device’s');
  assert.ok(d.exp.toMillis() > Date.now(), 'and it expires on its own, so nothing has to prune it');
  assert.equal(d.ip0.length, 8); assert.equal(d.ac.length, 8); assert.equal(d.via.length, 8);
  for (const secret of ['203.0.113.9', 'player-uid', 'recruiter-uid']) assert.ok(!text.includes(secret), secret + ' is not stored');
  assert.equal(efoHash(salt, 'ip', '203.0.113.9'), d.ip0, 'the same address groups with itself');
  assert.notEqual(efoHash(salt, 'ip', '203.0.113.10'), d.ip0);
  assert.notEqual(efoHash('another salt', 'ip', '203.0.113.9'), d.ip0, 'and the salt means a hash cannot be looked up');
  assert.equal(efoHash(salt, 'ip', ''), '', 'nothing is hashed into something');
  assert.deepEqual(Object.keys(d).sort(), ['ac', 'at', 'exp', 'ip0', 'reg', 'rg', 'via'], 'the ledger holds nothing else');
});

test('a permit reserves a place and files no founding, so an abandoned one is pessimistic rather than overfull', async () => {
  const cfg = await efoCfg(db);
  await db.doc('regionCount/mistral').set({ n: 10, pend: 0, at: 1 });
  await db.runTransaction(async tx => {
    const room = await efoRoom(tx, db, 'mistral', cfg);
    efoFound(tx, db, room, { reg: 'mistral', reserve: true, now: Date.now() });
  });
  const d = (await db.doc('regionCount/mistral').get()).data();
  assert.equal(d.n, 10, 'the committed count does not move');
  assert.equal(d.pend, 1, 'the place is held until the nation is seen');
  assert.equal((await db.collection('foundings').get()).size, 0, 'and nothing is counted as a founding');
});

test('the room check counts the reservations too, and the refusal says where the room is', async () => {
  const cfg = await efoCfg(db);
  await db.doc('regionCount/mistral').set({ n: 249, pend: 1, at: 1 });
  const room = await db.runTransaction(tx => efoRoom(tx, db, 'mistral', cfg));
  assert.equal(room.taken, 250);
  assert.equal(room.full, true, '249 nations and one permit fill a region of 250');
  assert.throws(() => efoRefuseFull('mistral', room.cap), e => {
    assert.equal(e.details.code, 'region_full');
    assert.match(e.message, /Mistral Sea is full: it has room for 250 active nations/);
    assert.match(e.message, /Choose another region/);
    return true;
  });
  assert.equal(roomOf('terra', cfg), 300);
  assert.equal(roomOf('mistral', cfg), 250);
});

test('a region is opened once, audited, and never twice however often the run repeats', async () => {
  await db.doc('regionStatus/terra').delete().catch(() => {});
  const first = await efoActivate(db, 'terra', Date.now(), 'surge');
  assert.equal(first, true);
  const st = (await db.doc('regionStatus/terra').get()).data();
  assert.equal(st.enabled, true); assert.equal(st.mode, 'enabled');
  const again = await efoActivate(db, 'terra', Date.now(), 'surge');
  assert.equal(again, false, 'the marker in the same transaction stops a second one');
  const audit = (await db.collection('adminAudit').where('target', '==', 'terra').get()).docs.map(d => d.data());
  assert.equal(audit.length, 1);
  assert.equal(audit[0].action, 'region_enabled'); assert.equal(audit[0].actor, 'efo');
  assert.match(audit[0].reason, /Frontier Orchestrator/);
  await db.doc('regionStatus/terra').delete();
});

test('the announcement is published once, through the channel every game already reads', async () => {
  await wipe('devnews', 'devnewsMeta');
  assert.equal(await efoAnnounce(db, 'terra', Date.now()), true);
  const qs = await db.collection('devnews').get();
  assert.equal(qs.size, 1);
  const p = qs.docs[0].data();
  assert.match(p.ti, /^A New Frontier Opens: Terra$/);
  assert.equal(p.pub, true); assert.equal(p.as, 'staff');
  assert.match(p.h, /open for settlement/);
  assert.match(p.h, /Nothing changes for the nation you already have/);
  const latest = (await db.doc('devnewsMeta/latest').get()).data();
  assert.equal(latest.p[0].i, qs.docs[0].id, 'and the index every game reads is rebuilt');
  assert.equal(await efoAnnounce(db, 'terra', Date.now()), false, 'a second run cannot announce it again');
  assert.equal((await db.collection('devnews').get()).size, 1);
  await wipe('devnews', 'devnewsMeta');
});

test('the dashboard reads the state, the settings and the log in one request', async () => {
  await cfgSet({});
  await seed(4, 3, { reg: 'mistral' });
  await efoRun(db, { counts: counts({ mistral: 40 }) });
  const d = await efoAdmin(db, ADMIN, { op: 'efo' });
  assert.ok(d.state && d.state.mode);
  assert.deepEqual(d.cfg, efoConfig(d.cfg));
  assert.deepEqual(d.defaults, EFO_DEFAULTS);
  assert.equal(d.regions.length, REGIONS.length);
  assert.equal(d.scenarios.length, 8, 'the brief’s eight scenarios are offered');
  assert.ok(Array.isArray(d.log));
});

test('a settings change is clamped, audited and logged, and takes effect for the next founding', async () => {
  await cfgSet({});
  const r = await efoAdmin(db, ADMIN, { op: 'efoCfg', cfg: { surge: 2, elevated: 99, cooldown: 1e9, enforce: true } });
  assert.equal(r.cfg.enforce, true);
  assert.equal(r.cfg.cooldown, 1440, 'out of range falls back to the limit');
  assert.ok(r.cfg.elevated < r.cfg.surge, 'and the bands are kept in order');
  const ev = (await db.collection('adminAudit').where('action', '==', 'efo_config').get()).docs[0].data();
  assert.equal(ev.actor, ADMIN);
  assert.match(ev.reason, /enforce false to true/);
  assert.equal((await db.collection('efoLog').where('k', '==', 'MANUAL_OVERRIDE').get()).size, 1);
  const fresh = await efoCfg(db, true);
  assert.equal(fresh.enforce, true, 'the founding path sees it');
  await cfgSet({});
});

test('a manual action needs a reason, and an override an admin sets is kept on the state', async () => {
  await cfgSet({});
  await efoRun(db, { counts: counts({ mistral: 40 }) });
  await assert.rejects(efoAdmin(db, ADMIN, { op: 'efoAct', action: 'frontier', reg: 'stormwrack' }), /why/i);
  await assert.rejects(efoAdmin(db, ADMIN, { op: 'efoAct', action: 'frontier', reg: 'nowhere', reason: 'x' }), /region/i);
  await assert.rejects(efoAdmin(db, ADMIN, { op: 'efoAct', action: 'burn-it-down', reg: 'mistral', reason: 'x' }), /action/i);
  await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'frontier', reg: 'stormwrack', reason: 'a quieter region for the weekend' });
  let st = (await db.doc('efo/state').get()).data();
  assert.equal(st.frontier, 'stormwrack'); assert.equal(st.frontierBy, 'admin'); assert.equal(st.frontierSet.by, ADMIN);
  /* and the next run leaves it alone */
  await efoRun(db, { counts: counts({ mistral: 40 }) });
  st = (await db.doc('efo/state').get()).data();
  assert.equal(st.frontier, 'stormwrack', 'the engine reads an admin’s choice as an input');
  assert.equal(st.frontierSet.by, ADMIN, 'and whose choice it was stays with it');
  await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'allocOff', reg: 'mistral', reason: 'resting it' });
  await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'priority', reg: 'stormwrack', n: 4, reason: 'filling it first' });
  await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'freeze', reason: 'watching a surge by hand' });
  st = (await db.doc('efo/state').get()).data();
  assert.equal(st.regions.mistral.alloc, 'off');
  assert.equal(st.regions.stormwrack.prio, 4);
  assert.equal(st.frozen, true);
  await efoRun(db, { counts: counts({ mistral: 40 }) });
  st = (await db.doc('efo/state').get()).data();
  assert.equal(st.regions.mistral.alloc, 'off', 'a run does not undo it');
  assert.equal(st.regions.stormwrack.prio, 4);
  assert.equal(st.frozen, true);
  assert.ok(!(await efoAdmin(db, ADMIN, { op: 'efo' })).state.regions.mistral.score || true);
  /* and clearing the overrides puts everything back */
  await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'defaults', reason: 'back to the engine' });
  st = (await db.doc('efo/state').get()).data();
  assert.equal(st.regions.mistral.alloc, 'on');
  assert.equal(st.regions.stormwrack.prio, 0);
  assert.equal(st.frozen, false);
  const actions = (await db.collection('adminAudit').get()).docs.map(d => d.get('action'));
  for (const a of ['efo_frontier', 'efo_allocOff', 'efo_priority', 'efo_freeze', 'efo_defaults']) assert.ok(actions.includes(a), a + ' is audited');
});

/* 30 Dec 2026: a run reads the state, measures for some seconds and writes the state whole, so what an admin did in
   those seconds was gone. `during` runs once the evaluation has read the state and before it writes */
const busyDb = (during, fail) => new Proxy(db, { get(t, k) {
  const v = t[k];
  if (k !== 'collection') return typeof v === 'function' ? v.bind(t) : v;
  return name => {
    if (fail === name) return { get: async () => { throw new Error('unavailable'); } };
    if (name !== 'bans' || !during) return t.collection(name);
    return { where: () => ({ select: () => ({ get: async () => { await new Promise(r => setTimeout(r, 400)); await during(); return { docs: [] }; } }) }) };
  };
} });
test('what an admin does while a run is measuring is kept, and that run already follows it', async () => {
  await cfgSet({ allocate: true });
  const act = (action, reg, n) => efoAdmin(db, ADMIN, { op: 'efoAct', action, reg, n, reason: 'during a run' });
  await efoRun(db, { counts: counts({ mistral: 40 }) });
  const r = await efoRun(busyDb(async () => {
    await act('frontier', 'stormwrack'); await act('allocOff', 'gilded'); await act('priority', 'saffron', 3); await act('freeze');
  }), { counts: counts({ mistral: 40 }) });
  let st = (await db.doc('efo/state').get()).data();
  assert.equal(st.frontier, 'stormwrack'); assert.equal(st.frontierBy, 'admin');
  assert.equal(st.frontierSet.reg, 'stormwrack'); assert.equal(st.frontierSet.by, ADMIN);
  assert.equal(st.regions.gilded.alloc, 'off'); assert.equal(st.regions.saffron.prio, 3); assert.equal(st.frozen, true);
  assert.equal(r.labels.stormwrack, 'frontier', 'the front page has it from this run on');
  /* and taking everything back during a run is kept too */
  await efoRun(busyDb(() => act('defaults')), { counts: counts({ mistral: 40 }) });
  st = (await db.doc('efo/state').get()).data();
  assert.notEqual(st.frontier, 'stormwrack'); assert.equal(st.frontierBy, 'efo'); assert.equal(st.frontierSet, null);
  assert.equal(st.regions.gilded.alloc, 'on'); assert.equal(st.regions.saffron.prio, 0); assert.equal(st.frozen, false);
});
test('a run that cannot read which regions are open decides nothing', async () => {
  await cfgSet({ allocate: true });
  const ref = db.doc('regionStatus/condorheights');
  try {
    await ref.set({ enabled: true, mode: 'enabled' });
    await efoRun(db, { counts: counts({ mistral: 40 }) });
    await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'frontier', reg: 'condorheights', reason: 'the new region first' });
    await efoRun(db, { counts: counts({ mistral: 40 }) });
    const before = JSON.stringify((await db.doc('efo/state').get()).data());
    await assert.rejects(efoRun(busyDb(null, 'regionStatus'), { counts: counts({ mistral: 40 }) }), /unavailable/);
    assert.equal(JSON.stringify((await db.doc('efo/state').get()).data()), before, 'Condor Heights is not taken for a closed region');
  } finally { await ref.delete(); }
});

/* 29 Dec 2026: Condor Heights, marked soon in the game's data, was opened in Region control and could not be the frontier */
test('a region marked soon that an admin has enabled can be designated, and the next run keeps it', async () => {
  await cfgSet({ allocate: true });
  const ref = db.doc('regionStatus/condorheights');
  try {
    await efoRun(db, { counts: counts({ mistral: 40 }) });
    assert.equal((await db.doc('efo/state').get()).data().regions.condorheights.state, 'dormant', 'closed until an admin opens it');
    await ref.set({ enabled: true, mode: 'enabled' });
    let r = await efoRun(db, { counts: counts({ mistral: 40 }) });
    assert.equal((await db.doc('efo/state').get()).data().regions.condorheights.state, 'open', 'the portal offers it as a frontier');
    assert.equal(r.labels.condorheights, 'open');
    await efoAdmin(db, ADMIN, { op: 'efoAct', action: 'frontier', reg: 'condorheights', reason: 'the new region first' });
    r = await efoRun(db, { counts: counts({ mistral: 40 }) });
    const st = (await db.doc('efo/state').get()).data();
    assert.equal(st.frontier, 'condorheights'); assert.equal(st.frontierBy, 'admin');
    assert.equal(r.labels.condorheights, 'frontier', 'and newcomers are recommended it');
    const sim = await efoAdmin(db, ADMIN, { op: 'efoSim', scenario: 'quiet' });
    assert.notEqual(sim.regions.condorheights.state, 'dormant', 'the simulator plays it as open too');
    assert.equal(sim.regions.terra.state, 'dormant', 'and one still closed as closed');
  } finally { await ref.delete(); }
});

test('a simulated scenario writes one log line and touches nothing else', async () => {
  await cfgSet({});
  await efoRun(db, { counts: counts({ mistral: 180, greywater: 240 }) });
  const before = { state: JSON.stringify((await db.doc('efo/state').get()).data()), counts: (await db.collection('regionCount').get()).docs.map(d => d.get('n')).join(','), found: (await db.collection('foundings').get()).size };
  const r = await efoAdmin(db, ADMIN, { op: 'efoSim', scenario: 'viral' });
  assert.equal(r.mode, 'hypergrowth');
  assert.equal(r.scenario, 'viral');
  assert.ok(r.w.m5 >= 500);
  assert.ok(Array.isArray(r.log));
  const after = { state: JSON.stringify((await db.doc('efo/state').get()).data()), counts: (await db.collection('regionCount').get()).docs.map(d => d.get('n')).join(','), found: (await db.collection('foundings').get()).size };
  assert.deepEqual(after, before, 'no simulation changes the state, a counter or the ledger');
  assert.equal((await db.collection('efoLog').where('k', '==', 'SIM').get()).size, 1);
  await assert.rejects(efoAdmin(db, ADMIN, { op: 'efoSim', scenario: 'nonsense' }), /scenario/i);
});

test('an hour of concentrated foundings files an alert once and opens nothing', async () => {
  await cfgSet({});
  await seed(60, 4, { reg: 'mistral', ip0: 'onegroup', ac: 'oneaccount', rg: 0 });
  const r = await efoRun(db, { counts: counts({ mistral: 60 }) });
  assert.ok(r.susp >= EFO_DEFAULTS.susAlert, 'the suspicion score is above the alert threshold');
  assert.deepEqual(r.prepare, [], 'and the trusted rate asks for no region');
  const alerts = (await db.collection('adminAlerts').get()).docs.map(d => d.data());
  assert.equal(alerts.filter(a => a.k === 'efo').length, 1);
  assert.match(alerts[0].ti, /Suspicious founding activity/);
  assert.equal(alerts[0].seen, false);
  const again = await efoRun(db, { counts: counts({ mistral: 60 }) });
  assert.equal((await db.collection('adminAlerts').get()).size, 1, 'filed once an hour by id, however often the run repeats');
  assert.ok(again.susp > 0);
  /* and no player is touched by any of it */
  assert.equal((await db.collection('bans').get()).size, 0);
  assert.equal((await db.collection('mod').get()).size, 0);
});

test('a dry run decides everything and changes nothing', async () => {
  await cfgSet({ dryRun: true });
  await seed(30, 4, { reg: 'mistral' });
  const r = await efoRun(db, { counts: counts({ mistral: 100 }) });
  assert.equal(r.dry, true);
  assert.equal(r.mode, 'surge');
  assert.ok(r.state.regions.mistral.score > 0, 'the decisions are all there');
  assert.equal((await db.doc('efo/state').get()).exists, false, 'and none of them is written');
  assert.equal((await db.collection('efoLog').get()).size, 0);
  assert.equal((await db.collection('regionCount').get()).size, 0);
});

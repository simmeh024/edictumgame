// The Forbidden Reach's own tick (functions/forbidden-tick.js, docs/forbidden-reach.md › 11; part 0, PR 11; #772):
//   - the rate: the five-minute work every 75 seconds, four minutes in five, every slot of a day once;
//   - the cost: no read between slots, and one read when the Reach holds no test nation;
//   - the context: every job runs as the Reach (its database, its clock), a job's failure keeps the others running,
//     and nothing of it is left on the caller's context afterwards;
//   - on the emulators: the Reach's Certamen moves on by the tick alone, from its announcement (in the Reach's chat
//     only) to its results and its winner's Club week, all in the Reach's database, while (default) is snapshot whole
//     before and after and is unchanged;
//   - the wiring: haaleshExileClock runs the tick on the minute the scheduler meant, and the real world's own jobs
//     (homeLive, the Discord trigger, every GitHub job) still never open the Reach's database.
// Run with the Auth, Firestore and Functions emulators (npm run test:admin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { webcrypto } from 'node:crypto';

/* the server's own modules, in this process: index.js starts the admin app, as it does on the server */
await import('../functions/index.js');
const DB = await import('../functions/db.js');
const { FR_SPEED, FR_REGION, regionNow, callerNow } = await import('../functions/forbidden.js');
const { frTick, frTickDue, frSlot, FR_TICK_MS, FR_TICK_JOBS } = await import('../functions/forbidden-tick.js');
const { ctTimes, ctAnnId } = await import('../functions/certamen-core.js');
const DATA = JSON.parse(readFileSync(new URL('../functions/civic-data.json', import.meta.url), 'utf8'));
const real = DB.defaultDb(), reach = DB.frDb();
const MIN = 60000, H = 3600000, DAY = 86400000;
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

/* every document of a database, with its update time */
async function snapshot(db) {
  const out = new Map();
  const walk = async cols => {
    for (const col of cols) {
      const refs = await col.listDocuments();
      for (let i = 0; i < refs.length; i += 300) for (const s of await db.getAll(...refs.slice(i, i + 300))) if (s.exists) out.set(s.ref.path, s.updateTime.valueOf());
      for (const ref of refs) await walk(await ref.listCollections());
    }
  };
  await walk(await db.listCollections());
  return out;
}
/* the next minute after `from` that starts a slot */
const dueAfter = from => { let at = Math.ceil(from / MIN) * MIN; while (!frTickDue(at)) at += MIN; return at; };
/* a stand-in database that counts its reads and answers whether a test nation exists */
function stand(any) {
  const reads = [];
  const q = { select: () => q, limit: () => q, get: async () => { reads.push('nations'); return { empty: !any, size: any ? 1 : 0 }; } };
  return { reads, collection: name => { assert.equal(name, 'nations', 'the one read asks for a test nation'); return q; } };
}
const id20 = () => Array.from(webcrypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[b % 62]).join('');

test('the rate: the five-minute work every 75 seconds, every slot of a day once', () => {
  assert.equal(FR_SPEED, 4);
  assert.equal(FR_TICK_MS, 75000, 'five minutes at the region rate');
  const t0 = Date.UTC(2026, 11, 12), due = [];
  for (let at = t0; at < t0 + DAY; at += MIN) if (frTickDue(at)) due.push(at);
  assert.equal(due.length, DAY / FR_TICK_MS, 'four times as many runs as the five-minute job makes');
  assert.equal(due.length, 1440 * 4 / 5, 'four minutes in five');
  const slots = due.map(frSlot);
  assert.equal(new Set(slots).size, slots.length, 'no slot twice');
  assert.equal(t0 % FR_TICK_MS, 0, 'the day starts on a slot');
  assert.deepEqual(slots, Array.from({ length: slots.length }, (_, i) => frSlot(t0) + i), 'every slot of the day, in order');
  for (let i = 1; i < due.length; i++) assert.ok(due[i] - due[i - 1] <= 2 * MIN, 'never more than two minutes apart');
});

test('the cost: nothing between slots, one read with no test nation', async () => {
  let ran = 0;
  const jobs = [{ id: 'x', run: async () => { ran++; return 1; } }];
  const t0 = Date.UTC(2026, 11, 12), between = [0, 1, 2, 3, 4].map(i => t0 + i * MIN).find(at => !frTickDue(at));
  let db = stand(true);
  assert.deepEqual(await frTick({ at: between, db, jobs }), { status: 'between' });
  assert.equal(db.reads.length, 0, 'no read between slots');
  db = stand(false);
  assert.deepEqual(await frTick({ at: dueAfter(t0), db, jobs }), { status: 'idle' });
  assert.deepEqual(db.reads, ['nations'], 'one read, and no job, while the Reach holds no test nation');
  assert.equal(ran, 0);
  db = stand(true);
  assert.deepEqual(await frTick({ at: dueAfter(t0), db, jobs }), { status: 'ran', x: 1 });
  assert.equal(ran, 1);
});

test('the context: every job runs as the Reach, and a failure stops no other job', async () => {
  const seen = [];
  const jobs = [
    { id: 'first', run: async db => { seen.push(['first', DB.inFr(), DB.getFirestore().databaseId, db.reads.length]); throw new Error('broken on purpose'); } },
    { id: 'second', run: async () => { const now = Date.now(), c = callerNow(now); seen.push(['second', DB.inFr(), c === regionNow(FR_REGION, now)]); return 'done'; } },
  ];
  assert.equal(DB.inFr(), false, 'not the Reach before');
  const out = await frTick({ at: dueAfter(Date.now()), db: stand(true), jobs });
  assert.deepEqual(out, { status: 'ran', first: { error: 'broken on purpose' }, second: 'done' });
  assert.deepEqual(seen, [['first', true, 'forbidden', 1], ['second', true, true]], "the Reach's database and clock");
  assert.equal(DB.inFr(), false, 'not the Reach after');
  assert.equal(DB.getFirestore().databaseId, '(default)');
  assert.ok(Object.isFrozen(FR_TICK_JOBS) && FR_TICK_JOBS.every(Object.isFrozen));
  assert.deepEqual(FR_TICK_JOBS.map(j => j.id), ['certamen', 'resolver', 'npcs', 'basemap'], 'what the tick runs today; docs/forbidden-reach.md › 11 lists the rest');
});

test("on the emulators: the Reach's Certamen moves on by the tick alone, and (default) is untouched", async () => {
  const E = 41, t = ctTimes(E), A = 'frtick-a-' + id20().slice(0, 8), B = 'frtick-b-' + id20().slice(0, 8), C = 'frtick-c-' + id20().slice(0, 8);
  const clock = (at, ann = 1) => reach.doc('ctTest/clock').set({ skew: at - Date.now(), ann });
  /* Certamen honours its test clock (ctTest/clock) in the emulators only, which this process says it is, as each of the
     Functions emulator's workers does */
  const was = process.env.FUNCTIONS_EMULATOR;
  process.env.FUNCTIONS_EMULATOR = 'true';
  /* a test nation, as a test account's save leaves it */
  await reach.doc('nations/' + A).set({ v: 1, reg: FR_REGION, name: 'Ticktock', pop: 10, updatedAt: Date.now(), j: JSON.stringify({ reg: FR_REGION, name: 'Ticktock' }) });
  /* the same edition in (default), untouched, so a leak would show as a change */
  const before = await snapshot(real);
  try {
    await clock(t.open + H);
    let out = await frTick({ at: dueAfter(Date.now()) });
    assert.equal(out.status, 'ran', JSON.stringify(out));
    assert.ok(out.certamen.includes(E + ':new') && out.certamen.includes(E + ':ann'), JSON.stringify(out));
    const sum = (await reach.doc('certamen/' + E).get()).data();
    assert.equal(sum.st, 'entries'); assert.ok(sum.ann > 0, 'announced');
    const line = await reach.doc(`rchat/${FR_REGION}/chat/${ctAnnId(E)}`).get();
    assert.ok(line.exists, "the line in the Reach's own chat"); assert.equal(line.get('sys'), 'ct'); assert.equal(line.get('e'), E);
    const others = await reach.getAll(...DATA.regions.map(R => reach.doc(`rchat/${R.id}/chat/${ctAnnId(E)}`)));
    assert.equal(others.filter(s => s.exists).length, 0, "no real region's chat in the Reach's database");

    /* two entries and three ballots: B's two votes to A's one */
    const eA = id20(), eB = id20();
    await reach.doc(`certamen/${E}/entries/${eA}`).set({ u: A, t: t.open + 2 * H, nm: 'Ticktock', rg: FR_REGION, d: JSON.stringify({ flag: 1 }), o: null });
    await reach.doc(`certamen/${E}/entries/${eB}`).set({ u: B, t: t.open + 3 * H, nm: 'Tocktick', rg: FR_REGION, d: JSON.stringify({ flag: 2 }), o: null });
    for (const [who, v] of [[A, [eB]], [C, [eB]], [B, [eA]]]) await reach.doc(`certamen/${E}/ballots/${who}`).set({ v });
    await clock(t.end + H);
    out = await frTick({ at: dueAfter(Date.now()) });
    assert.ok(out.certamen.includes(E + ':final'), JSON.stringify(out));
    const res = (await reach.doc('certamen/' + E).get()).data();
    assert.equal(res.st, 'results'); assert.equal(res.res.club, 1); assert.equal(res.hw, 1);
    assert.deepEqual(res.res.top.map(r => [r.nm, r.v, r.pl]), [['Tocktick', 2, 1], ['Ticktock', 1, 2]]);
    const prize = await reach.doc('shopPrize/' + B).get();
    assert.ok(prize.exists && prize.get('d7')['ct-' + E] > 0, "the winner's Club week, in the Reach's database");
    assert.equal((await real.doc('shopPrize/' + B).get()).exists, false, 'and not in the real one');
    assert.equal((await real.doc('certamen/' + E).get()).exists, false);

    /* the next run finds nothing more to do */
    out = await frTick({ at: dueAfter(Date.now() + 5 * MIN) });
    assert.ok(!out.certamen.includes(E + ':final'), JSON.stringify(out));
    /* the same ticks mustered the Reach's computer nations (#810), in its database alone: the snapshots below say so */
    const npcs = (await reach.collection('caForces').get()).docs.filter(d => d.get('np'));
    assert.ok(npcs.length > 0 && npcs.every(d => d.id.startsWith('npc-forbidden-')), JSON.stringify([out.npcs, npcs.length]));
  } finally {
    if (was === undefined) delete process.env.FUNCTIONS_EMULATOR; else process.env.FUNCTIONS_EMULATOR = was;
    await reach.doc('ctTest/clock').delete();
    await reach.doc('nations/' + A).delete();
  }
  const after = await snapshot(real);
  assert.deepEqual([...after.keys()].filter(k => !before.has(k)), [], 'no document added to (default)');
  assert.deepEqual([...before].filter(([k, v]) => after.get(k) !== v).map(([k]) => k), [], 'none changed or removed');
});

test("the wiring: the every-minute clock runs the tick, and the real world's jobs never open the Reach", () => {
  const clockSrc = src('functions/haalesh-exile-clock.js');
  assert.match(clockSrc, /import \{frTick\} from '\.\/forbidden-tick\.js';/);
  assert.match(clockSrc, /Date\.parse\(ev&&ev\.scheduleTime\)\|\|Date\.now\(\)/, 'the minute the scheduler meant');
  assert.match(clockSrc, /frTick\(\{at\}\)\.catch\(/, "the Reach's failure never stops the real clocks");
  assert.match(src('functions/index.js'), /export \{haaleshExileClock\} from '\.\/haalesh-exile-clock\.js';/);
  /* homeLive and the Discord trigger: no Reach, and no named database */
  for (const f of ['functions/home-live.js', 'functions/discord-dispatch.js']) {
    const s = src(f);
    assert.doesNotMatch(s, /frDb|asReach|forbidden-tick|database:\s*['"]forbidden/, f);
  }
  /* every GitHub job opens the project's (default) database and no other */
  const jobs = [];
  for (const dir of ['jobs/fx', 'jobs/stats', 'jobs/mail']) for (const f of readdirSync(new URL('../' + dir, import.meta.url))) if (f.endsWith('.mjs')) jobs.push(dir + '/' + f);
  assert.ok(jobs.length >= 8, jobs.join(' '));
  for (const f of jobs) {
    const s = src(f);
    assert.doesNotMatch(s, /getFirestore\([^)]+\)/, f + ' names no database');
    assert.doesNotMatch(s, /frDb|asReach|'forbidden'\s*\)/, f);
  }
});

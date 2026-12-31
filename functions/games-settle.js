/* The Meridian Games, settled once a week for each region (docs/games.md › Settled once; owner's pick 18 of 31 Dec 2026).

   Every page used to work out each week's host and podiums again from the nations' records. From the week GAMES_V5 the
   server does it once, with the game itself (functions/exile-world.js, the packed page script), and keeps it in
   gamesWk/<region>_<week> {v, reg, e, at, o, ra, r}, which every page reads and nobody can write (firestore.rules):
     - o, once week e begins: its hosts, events, swap and novelty event, as text; at is when;
     - r, once week e is over: every team's result; ra is when.
   The game packs and reads both texts (game/parts/js/2027-01-05-games-settled.js): this file only decides what is due,
   loads the region's nations and writes what comes back. What is written is never written again.

   Run on Mondays, UTC, every five minutes: the week turns at 00:00, and SETTLE_AFTER leaves its last saves time to land.
   One region at a time, in a world of its own, the largest first; a run starts no region after BUDGET_MS and the next run
   goes on where it stopped. A region with no player nations has nothing to settle. Once every region is done a run reads
   two small documents a region and stops. A page waits a day for a result (GWK_WAIT) and then works it out itself, so a
   Monday without the server holds no reward back for longer than that.

   Like homeLive it needs the project's Cloud Scheduler set-up (scripts/schedule-ready.mjs). The Forbidden Reach's weeks
   are not settled: its pages work them out as they always did. */
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { getFirestore } from './db.js';
import { createExileWorld } from './exile-world.js';
import { nationJSON } from './eligibility.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the same three as the game's (test/games-settled.test.mjs holds them to it) */
export const GAMES_EPOCH = Date.UTC(2026, 0, 5), GAMES_WEEK = 7 * 864e5, GAMES_V5 = 53;
export const SETTLE_AFTER = 90e3, BUDGET_MS = 390e3, STEP_MS = 120e3;
export const weekOf = t => Math.floor((t - GAMES_EPOCH) / GAMES_WEEK);
export const weekStart = e => GAMES_EPOCH + e * GAMES_WEEK;
export const weekDoc = (reg, e) => 'gamesWk/' + reg + '_' + e;

/* what a region still misses: the opening of the week under way, and the results of the week before it, each from GAMES_V5
   on; have: the two documents' data (or null) */
export function dueIn(now, have) {
  const e = weekOf(now), out = [];
  if (now < weekStart(e) + SETTLE_AFTER) return out;
  if (e - 1 >= GAMES_V5 && !(have.last && have.last.r)) out.push({ e: e - 1, w: 'r' });
  if (e >= GAMES_V5 && !(have.now && have.now.o)) out.push({ e, w: 'o' });
  return out;
}

/* a region's records as the game loads them (EDICTUM_PROBE.exile.loadWorld) */
async function worldOf(db, reg, nations) {
  const cloud = reg === 'cloudspine';
  const [mods, sieges, events] = await Promise.all([
    db.getAll(...nations.map(s => db.doc('mod/' + s.id))),
    db.collection('sieges').where('reg', '==', reg).get(),
    cloud ? db.getAll(db.doc('worldEvents/dhaluun-cloudspine-v1'), db.doc('worldEvents/haalesh-exile-v1')) : [],
  ]);
  const rows = nations.map((s, i) => ({ id: s.id, hidden: mods[i].get('hidden') === true, n: { ...nationJSON(s), _ts: s.get('ts')?.toMillis?.() || 0, _pop: s.get('pop'), _army: s.get('army'), _cl: s.get('cl'), _rev: s.get('rev') || 0, whv: s.get('storageV') === 1 ? 1 : 0 } }));
  return { rows, sieges: sieges.docs.map(s => ({ id: s.id, d: s.data() })), dhaluun: events[0]?.data() || null, exile: events[1]?.data() || null };
}

/* settles what region reg misses; writes each part once, whoever else is at it. Returns the parts written, as "r54" */
export async function settleRegion(db, reg, due, { now = Date.now(), source, nations, have = {} } = {}) {
  const docs = nations || (await db.collection('nations').where('reg', '==', reg).get()).docs;
  if (!docs.length) return [];
  const world = createExileWorld(await worldOf(db, reg, docs), { now, source, reg, timeout: STEP_MS }), done = [];
  for (const { e, w } of due) {
    const ref = db.doc(weekDoc(reg, e));
    /* a week's results stand on its opening as it was kept, host and events; a week that has none gets both now */
    const kept = w === 'r' && have.last && have.last.o ? have.last.o : world.games.open(e);
    if (w === 'r' && !world.games.put(e, { o: kept })) throw new Error('The opening of week ' + e + ' cannot be read.');
    const r = w === 'r' ? world.games.results(e) : null;
    const wrote = await db.runTransaction(async tx => {
      const s = await tx.get(ref), d = s.exists ? s.data() : {}, set = {};
      if (!d.o) Object.assign(set, { o: kept, at: now });
      if (r && !d.r) Object.assign(set, { r, ra: now });
      if (!Object.keys(set).length) return false;
      tx.set(ref, { v: 1, reg, e, ...set }, { merge: true });
      return true;
    });
    if (wrote) done.push(w + e);
  }
  return done;
}

/* one run: every region that misses something, until the time is up */
export async function settleTick(db, { regions, now = Date.now(), source, clock = Date.now, budget = BUDGET_MS, log = logger } = {}) {
  const e = weekOf(now), out = { week: e, done: {}, failed: {}, left: 0 };
  if (e < GAMES_V5 || now < weekStart(e) + SETTLE_AFTER) return out;
  const t0 = clock(), refs = regions.flatMap(reg => [db.doc(weekDoc(reg, e - 1)), db.doc(weekDoc(reg, e))]);
  const got = await db.getAll(...refs), todo = [];
  regions.forEach((reg, i) => {
    const have = { last: got[2 * i].exists ? got[2 * i].data() : null, now: got[2 * i + 1].exists ? got[2 * i + 1].data() : null }, due = dueIn(now, have);
    if (due.length) todo.push({ reg, have, due });
  });
  /* the largest regions first: most players wait there */
  await Promise.all(todo.map(async x => { x.n = (await db.collection('nations').where('reg', '==', x.reg).count().get()).data().count; }));
  for (const x of todo.filter(x => x.n).sort((a, b) => b.n - a.n)) {
    if (clock() - t0 > budget) { out.left++; continue; }
    try { const t = clock(), done = await settleRegion(db, x.reg, x.due, { now, source, have: x.have }); if (done.length) out.done[x.reg] = done.join(' ') + ' ' + (clock() - t) + ' ms'; }
    catch (err) { out.failed[x.reg] = String(err && err.message || err); log.error('Games: ' + x.reg + ' could not be settled', err); }
  }
  return out;
}

export const settleRegions = (data = DATA) => (data.regions || []).map(R => R.id);
export const gamesSettle = process.env.EDICTUM_SCHEDULES === 'off' ? undefined : onSchedule({
  schedule: '2-59/5 * * * 1',
  timeZone: 'Etc/UTC',
  region: 'europe-west1',
  /* the packed game takes about 450 MB for one region; a second world may be loaded before the first is cleared away */
  memory: '2GiB',
  timeoutSeconds: 540,
  maxInstances: 1,
  concurrency: 1,
  /* a run that fails is not retried: the next one, five minutes on, finds the same regions still due */
  retryCount: 0,
}, async () => {
  const r = await settleTick(getFirestore(), { regions: settleRegions() });
  if (Object.keys(r.done).length || Object.keys(r.failed).length || r.left) logger.info('Games settled', r);
});

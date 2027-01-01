/* The resolver tick (#793; docs/ca-resolver.md › The tick; ideas 321, 245, 345 in the private design document).

   The resolver (functions/ca-resolver.js) handles what falls due in a region when a player's page asks (op caResolve)
   or when this tick finds it, whichever comes first. The tick waits for nobody: a march arrives and a siege ends while
   every player of the region is away.

     - Real regions: every five minutes, by its own scheduled function caResolveTick (below), in (default).
     - The Forbidden Reach: every 75 seconds (five minutes at the Reach's rate), as a job of the Reach's own tick
       (FR_TICK_JOBS, functions/forbidden-tick.js), in the Reach's database and as the Reach.

   It reads only what is due. One query asks for the earliest events due, with their region alone (select), and the
   regions it names are resolved one after another. A quiet world costs that one query: one read, which Firestore bills
   even when it finds nothing. A full answer means a backlog, which could hide another region's events behind it, so
   then every other known region is asked on its own (one read each) and each one with something due is resolved.

   Real regions: while ca1 is off the tick reads the switches (one document) and stops. Nothing can fall due there
   before go-live (dueAdd refuses), and events left by a turn-back wait until the part is on again.

   An event in the wrong database (another region's in the Reach's, the Reach's in (default)) is never resolved there:
   the tick names its region in the report (stray), so someone looks.

   The same function gives the real regions' computer nations their turns (functions/ca-npc.js npcTick, #810), after what was due
   and only while ca1 is on: one more read when none is due. The Reach's have a job of their own in its tick. And last it
   looks after the regions' base maps (functions/ca-base-map.js mapTick, #1200): on the tick of each full hour, a read a region.

   Like homeLive it needs the project's Cloud Scheduler set-up: where scripts/schedule-ready.mjs finds it missing
   (EDICTUM_SCHEDULES=off, the staging project today), caResolveTick is not exported, and the deploy goes on without it
   with a warning. */
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { defaultDb, dbName, FR_DB } from './db.js';
import { CA_REG, caParts, caPartsOf } from './ca-gate.js';
import { CA_DUE, RES_PART, RES_KINDS, resolveRegion } from './ca-resolver.js';
import { npcTick, npcTickLog } from './ca-npc.js';
import { mapTick, mapTickLog } from './ca-base-map.js';
import DATA from './civic-data.json' with { type: 'json' };

export const TICK_SCHEDULE = '*/5 * * * *';
/* the most due events the first query names; a full answer means a backlog somewhere */
export const TICK_SCAN = 100;

/* the regions a database holds: the Forbidden Reach's its own region alone, (default) the real ones, as the game lists
   them (functions/civic-data.json, the list the save permit checks too) */
export const tickRegions = (db, data = DATA) => dbName(db) === FR_DB ? [CA_REG] : (data.regions || []).map(R => R.id).filter(r => r !== CA_REG);

const cut = x => String(x).slice(0, 200);

/* one tick on one database. → {status: 'off' | 'idle' | 'ran', reads?, n?, regions?, more?, stray?}
     reads   what finding the work cost: the documents the queries returned, an empty one counted as one (as billed);
             the resolver's own reads come on top, two for each region it runs (docs/ca-resolver.md › Reads and writes)
     regions per region resolved: {n, runs, refused?, more?} or {error} */
export async function resTick(db = defaultDb(), { now = Date.now(), parts, kinds = RES_KINDS, scan = TICK_SCAN, regions } = {}) {
  const reach = dbName(db) === FR_DB;
  /* every part is always on in the Reach, so it needs no switches; (default) reads them (cached 30 s) */
  const P = reach ? caPartsOf(null) : parts || await caParts(db);
  if (!reach && !P[RES_PART]) return { status: 'off' };
  const mine = reg => typeof reg === 'string' && (reach ? reg === CA_REG : reg !== CA_REG);
  const q = await db.collection(CA_DUE).where('at', '<=', now).orderBy('at').select('reg').limit(scan).get();
  const found = [], stray = new Set();
  for (const s of q.docs) {
    const reg = s.get('reg');
    if (!mine(reg)) stray.add(cut(reg).slice(0, 40));
    else if (!found.includes(reg)) found.push(reg);
  }
  let regs = found, reads = Math.max(1, q.size);
  if (q.size >= scan) {
    /* a backlog: every other region asked on its own, so none waits behind another's. The same query shape as a run's
       (the index DUE_INDEX: region, then time) */
    const rest = [...new Set(regions || tickRegions(db))].filter(reg => mine(reg) && !found.includes(reg));
    const asks = await Promise.all(rest.map(reg => db.collection(CA_DUE).where('reg', '==', reg).where('at', '<=', now).orderBy('at').orderBy('dep').select().limit(1).get()));
    regs = [...found, ...rest.filter((_, i) => !asks[i].empty)];
    reads += rest.length;
  }
  const tail = stray.size ? { stray: [...stray] } : {};
  if (!regs.length) return { status: 'idle', reads, ...tail };
  const out = {};
  let n = 0, more = false;
  for (const reg of regs) {
    try {
      const r = await resolveRegion(db, reg, { now, by: 'tick', parts: P, kinds });
      const refused = r.ev.filter(x => !x.ok).length;
      out[reg] = { n: r.n, runs: r.runs, ...(refused ? { refused } : {}), ...(r.more ? { more: true } : {}) };
      n += r.n;
      more = more || r.more;
    } catch (err) {
      /* one region's failure keeps no other waiting; its events stay for the next tick or a player's request */
      out[reg] = { error: cut(err && err.message || err) };
    }
  }
  return { status: 'ran', reads, n, regions: out, ...(more ? { more: true } : {}), ...tail };
}

/* the tick's report in the function's logs: nothing for a quiet tick, a line for one that ran, a warning for strays and
   an error for each region that failed. The Reach's tick logs its whole report already, so it asks for no line (info) */
export function tickLog(r, { log = logger, info = true } = {}) {
  if (r.status === 'ran' && info) log.info('Citadel Ares resolver tick', r);
  if (r.stray) log.warn('Citadel Ares resolver tick: due events in the wrong database', { stray: r.stray });
  const failed = Object.entries(r.regions || {}).filter(([, x]) => x.error);
  if (failed.length) log.error('Citadel Ares resolver tick: regions failed', Object.fromEntries(failed));
}

/* off: the project is not set up for schedules yet (scripts/schedule-ready.mjs); an undefined export is no function */
export const SCHEDULES_ON = process.env.EDICTUM_SCHEDULES !== 'off';

export const caResolveTick = !SCHEDULES_ON ? undefined : onSchedule({
  schedule: TICK_SCHEDULE,
  timeZone: 'Etc/UTC',
  region: 'europe-west1',
  memory: '512MiB',
  /* under the five minutes between ticks, so two never run at once (with one instance, the next would be refused) */
  timeoutSeconds: 240,
  maxInstances: 1,
  concurrency: 1,
  /* a tick that fails is not retried: the next one, five minutes on, finds the same events still due */
  retryCount: 0,
}, async () => {
  const db = defaultDb(), r = await resTick(db);
  tickLog(r);
  if (r.status !== 'off') npcTickLog(await npcTick(db, { parts: await caParts(db) }));
  if (r.status !== 'off') mapTickLog(await mapTick(db, { regions: tickRegions(db), parts: await caParts(db), hourly: true }));
});

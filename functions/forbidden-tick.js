// The Forbidden Reach's own tick (docs/forbidden-reach.md › 11; part 0, PR 11; #772).
//
// The server's five-minute work (homeLive) reads and writes the real world's database alone, and so does every
// GitHub job: none of them ever runs the Reach. What the Reach needs of that work runs here instead, from the
// every-minute haaleshExileClock (functions/haalesh-exile-clock.js), so no new scheduled function is deployed:
//   - at the region's rate: the five-minute work every 75 seconds (300 s / FR_SPEED), which is four minutes in five;
//   - in the Reach's own context (asReach in functions/db.js), so every helper a job calls reads and writes the
//     Reach's database and keeps its clock, as a test account's call does, and nothing reaches (default);
//   - only while a test nation exists: the first read asks for one, and with none the tick stops there (one read).
// Which of the server's jobs run here and which skip the Reach, and why, is written in docs/forbidden-reach.md › 11.
import { frDb, asReach, inFr } from './db.js';
import { FR_SPEED } from './forbidden.js';
import { ctTick } from './certamen.js';
import { resTick, tickLog, tickRegions } from './ca-tick.js';
import { mapTick, mapTickLog } from './ca-base-map.js';
import { npcTick, npcTickLog } from './ca-npc.js';

/* the five-minute work's period, at the region's rate: 75 seconds */
export const FR_TICK_MS = Math.round(300000 / FR_SPEED);
/* the slot a moment falls in */
export const frSlot = at => Math.floor(at / FR_TICK_MS);
/* whether the minute that ends at `at` starts a slot: true four minutes in five, so every slot runs once */
export const frTickDue = (at, every = 60000) => frSlot(at) !== frSlot(at - every);

/* what the Reach runs, in order, each in the Reach's context and on its database. A job's failure is reported and
   keeps no other job from running. Whatever a later trigger would have done joins this list, since a write in the Reach's
   database fires none. */
export const FR_TICK_JOBS = Object.freeze([
  /* Certamen: the Reach's edition opens, its gallery opens, its results are published and its winner's Club week is
     granted on the world's calendar, whether or not a tester has the page open; its line goes to the Reach's chat */
  Object.freeze({ id: 'certamen', run: db => ctTick(db) }),
  /* Citadel Ares: what has fallen due in the Reach (a march arriving, a siege ending) is resolved every 75 seconds, as
     the real regions' is every five minutes (functions/ca-tick.js, #793). One read when nothing is due */
  Object.freeze({ id: 'resolver', run: async db => { const r = await resTick(db); tickLog(r, { info: false }); return r; } }),
  /* the computer nations' armies (functions/ca-npc.js, #810): mustered the first time there are none, and reinforced every
     npc.refill.hours of the Reach's time. One read when no turn is due */
  Object.freeze({ id: 'npcs', run: async db => { const r = await npcTick(db, { reach: true }); npcTickLog(r, { info: false }); return r; } }),
  /* the region's base map (functions/ca-base-map.js, #1200): made whole the first time there is none, and held against the
     nations' summaries once a day. One read when it is not due */
  Object.freeze({ id: 'basemap', run: async db => { const r = await mapTick(db, { regions: tickRegions(db) }); mapTickLog(r); return r; } }),
]);

/* one minute of the tick. `at` is the minute the scheduler meant (its scheduleTime), so a late start keeps its slot */
export async function frTick({ at = Date.now(), db = frDb(), jobs = FR_TICK_JOBS } = {}) {
  if (!frTickDue(at)) return { status: 'between' };
  const one = await db.collection('nations').select().limit(1).get();
  if (one.empty) return { status: 'idle' };
  const out = { status: 'ran' };
  await asReach(async () => {
    if (!inFr()) throw new Error('The Forbidden Reach tick must run as the Reach.');
    for (const job of jobs) {
      try { out[job.id] = await job.run(db); }
      catch (err) { out[job.id] = { error: String(err && err.message || err) }; }
    }
  });
  return out;
}

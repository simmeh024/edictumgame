// The front page's live figures every five minutes (functions/home.js, runHome): Cloud Scheduler calls this function,
// which writes home/live and its memory homeState/main, the same run as `node jobs/stats/home.mjs`.
//
// GitHub Actions ran it at first (.github/workflows/home.yml, cron every five minutes), but GitHub starts this
// repository's scheduled workflows only every five to nine hours whatever the cron says (measured 20 Nov 2026: the
// figures were "late" within the hour). The workflow stays for a run by hand, on live or staging.
//
// Deploying it needs, once per project (README.md, Owner setup, step 5): the Cloud Scheduler API switched on, and the
// roles Cloud Scheduler Admin and Cloud Run Admin on the deploy's service account. Deploy and Preview check that first
// (scripts/schedule-ready.mjs): a project without them gets EDICTUM_SCHEDULES=off (functions/.env.<project>), and then
// this exports nothing, so firebase-tools deploys the other functions instead of failing over the schedule.
// Cloud Scheduler calls it as the project's default compute service account, the one the other functions run as.
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { Timestamp } from 'firebase-admin/firestore';
import { getFirestore } from './db.js';
import { runHome } from './home.js';
import DATA from './civic-data.json' with { type: 'json' };
import {refreshExileNPC} from './exile-npc.js';
import { ccTick } from './colloquium.js';
import { ctTick } from './certamen.js';
import { efoRun } from './efo.js';
import { citizensTick } from './citizens.js';
import { milestoneTick } from './m1000.js';
import { edictPushTick } from './edict-push.js';
import { onlineLogTick } from './online-log.js';
import { almanacTick } from './almanac.js';
import { ppBoardTick } from './parpari.js';

export const HOME_SCHEDULE = '*/5 * * * *';

/* the regions as runHome wants them ({id, npcs: [{id, name}]}): the game's own list, which the save permit checks too */
export const homeRegions = (data = DATA) => (data.regions || []).map(R => ({ id: R.id, npcs: (R.npcs || []).map(x => ({ id: x.id, name: x.name })) }));

/* off: the project is not set up for schedules yet (scripts/schedule-ready.mjs); an undefined export is no function */
export const SCHEDULES_ON = process.env.EDICTUM_SCHEDULES !== 'off';

export const homeLive = !SCHEDULES_ON ? undefined : onSchedule({
  schedule: HOME_SCHEDULE,
  timeZone: 'Etc/UTC',
  region: 'europe-west1',
  memory: '512MiB',
  timeoutSeconds: 240,
  maxInstances: 1,
  retryCount: 0,
}, async () => {
  /* a run that fails is not retried: the next one, five minutes on, starts from the memory the last good one wrote */
  await refreshExileNPC();
  /* Colloquium Conditorum (functions/colloquium.js): a session due to open, remind or close moves on, and a proclamation
     whose delivery failed goes out again; its own failure never keeps the front page's figures from being written */
  try { const cc = await ccTick(getFirestore(), new Set(homeRegions().map(R => R.id))); if (Object.keys(cc).length) logger.info('colloquium', cc); }
  catch (err) { logger.error('colloquium tick', err); }
  /* Certamen (functions/certamen.js): the week's edition opens, its gallery opens when voting starts and its results are
     published when voting ends, whether or not anyone has the game open */
  try { const ct = await ctTick(getFirestore()); if (ct.length) logger.info('certamen', ct); }
  catch (err) { logger.error('certamen tick', err); }
  /* the gamewide citizens (functions/citizens.js): every player nation's people added up, and the 8.3 billion milestone
     with its line in every region's chat, marked once, the first run that finds it passed */
  try { const cz = await citizensTick(getFirestore(), { regions: homeRegions().map(R => R.id) }); if (cz.m83) logger.info('citizens milestone', cz); }
  catch (err) { logger.error('citizens tick', err); }
  /* the nation milestones (functions/m1000.js): at 1,000 nations the 48-hour Double and its line in every region's chat,
     at 10,000 the time capsule opened, each marked once, the first run that finds it passed */
  try { const ms = await milestoneTick(getFirestore(), { regions: homeRegions().map(R => R.id) }); if (ms.n1000 || ms.n10000 || ms.opened != null) logger.info('nation milestone', ms); }
  catch (err) { logger.error('milestone tick', err); }
  /* the admin portal's Online players chart (functions/online-log.js): who is online now, kept for a day, so the chart
     has the whole day whether or not anyone had the page open */
  try { await onlineLogTick(getFirestore()); }
  catch (err) { logger.error('online count', err); }
  /* new edicts told to the new players who asked (functions/edict-push.js) */
  try { const ep = await edictPushTick(getFirestore()); if (ep.sent) logger.info('edict notifications', ep); }
  catch (err) { logger.error('edict notifications', err); }
  /* the Almanac's reminders (functions/almanac.js): a notification for each one due, to players not in the game */
  try { const al = await almanacTick(getFirestore()); if (al.seen) logger.info('almanac reminders', al); }
  catch (err) { logger.error('almanac reminders', err); }
  /* Par Pari's boards, its Regional Cup and its Hall of Champions (functions/parpari.js, ppBoardTick): rebuilt for the
     open regions, a week's Cup winner and a season's champions written once */
  try { const pb = await ppBoardTick(getFirestore(), { regions: homeRegions().map(R => R.id) }); if (pb.cup || pb.hall != null) logger.info('par pari boards', pb); }
  catch (err) { logger.error('par pari boards', err); }
  /* the Frontier Orchestrator (functions/efo.js) runs on this same tick, over the counts runHome has just made: it
     measures the foundings, scores the regions, sets the frontier and, where its flags allow, prepares and opens one.
     With monitor off it returns at once, and whatever it does the front page's figures are still written. */
  const report = await runHome(getFirestore(), { regions: homeRegions(), Timestamp, efo: opts => efoRun(getFirestore(), opts) });
  logger.info('home/live written', report);
});

// Records the day's player statistics with the Admin SDK: statsDays/<date>, the headline figures for the world and
// each region and what their players use (functions/stats.js, snapshot), which the admin portal's Statistics page
// draws as its daily history, and every nation's engagement score for Player search (statsEngage/<n>).
// How many played on a day can only be estimated later (a nation keeps the time of its last save, and what its lists still
// show), so this is taken every day; a day already recorded is left as it is. A night that was missed is filled in with that
// estimate, marked est (functions/stats-gap.js), at most twenty days back. The ledger of who uses the newer parts of the
// game (statsEngage/use, functions/stats-use.js) goes a night further with it, once a day.
//
//   cd jobs/stats && npm ci
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node run.mjs --project <project id>
//   node run.mjs --project demo-edictum             # the emulators, with FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST set
//   node run.mjs --project demo-edictum --now <ms>  # as if at that moment
//
// .github/workflows/stats.yml runs it every day just after midnight UTC, recording the day that ended. It prints a
// JSON report.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { gather, snapshot, saveEngage, saveUse, DAY } from '../../functions/stats.js';
import { missingNights, rebuildNight } from '../../functions/stats-gap.js';
import { nextUse } from '../../functions/stats-use.js';
import { standing } from '../../functions/trend.js';
import { gatherMore } from '../../functions/stats-more.js';
import { statsPage, keepPage, keepFounded } from '../../functions/stats-kept.js';
import DATA from '../../functions/civic-data.json' with { type: 'json' };

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const projectId = opt('--project') || process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
if (!projectId) { console.error('run.mjs: name the project with --project <id>'); process.exit(2); }
const emulated = !!process.env.FIRESTORE_EMULATOR_HOST;
if (emulated) process.env.METADATA_SERVER_DETECTION = 'none';
initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
const db = getFirestore(), auth = getAuth(), now = Number(opt('--now')) || Date.now();
const regions = DATA.regions.map(r => r.id);
const [g, more] = await Promise.all([gather(db, (max, token) => auth.listUsers(max, token), { now, regions }), gatherMore(db, now)]);
const day = snapshot(g, now), ref = db.doc('statsDays/' + day.d);
// how the Overview's other figures stand tonight, for the lines on its cards; the record is kept without them if they fail
try { day.std = await standing(db, Object.keys(day.regs), now); } catch (e) { console.error('standing: ' + (e?.message || e)); }
// how many nations used each newer feature on the day, from the ledger (its first night has nothing to compare with)
const led = nextUse(g.use, g.rows, Math.floor(Date.parse(day.d) / DAY));
if (led.today) day.all.use = led.today;
const keep = (r, doc) => db.runTransaction(async tx => { if ((await tx.get(r)).exists) return false; tx.create(r, doc); return true; });
const fresh = await keep(ref, day);
if (fresh) try { await saveUse(db, now, led); } catch (e) { console.error('statsEngage/use: ' + (e?.message || e)); }
// the nights the record missed, from what the nations keep; each night's failure leaves the others
const filled = [];
for (const d of missingNights(g.days.concat({ d: day.d }), now)) {
  try { if (await keep(db.doc('statsDays/' + d), rebuildNight(g, d, now))) filled.push(d); } catch (e) { console.error(`${d}: ${e?.message || e}`); }
}
// every nation's engagement score for the admin portal's Player search (statsEngage/<n>), fresh every night
await saveEngage(db, g);
// the Statistics page's figures for the world and every region, so it opens on them (functions/stats-kept.js); not for
// another moment than now (--now), which would pass for the latest count
let kept = 0;
if (Math.abs(now - Date.now()) < 3600000) {
  g.more = more;
  try { await keepFounded(db, g); for (const reg of ['', ...regions]) if (await keepPage(db, reg, statsPage(g, reg))) kept++; } catch (e) { console.error('statsKept: ' + (e?.message || e)); }
}
const { feat, ...all } = day.all;
console.log(JSON.stringify({ day: day.d, recorded: fresh, filled, ...all, standing: day.std || null, regions: Object.keys(day.regs).length, scored: g.rows.length, kept }, null, 1));

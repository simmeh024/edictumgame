// Staff alerts (functions/alerts.js): looks for what the team should know about — a player reported again and again,
// a nation growing too fast, save errors, a rush of foundings, purchases, what watched players do — files each finding
// once in adminAlerts/<id> for the admin portal's Watchlist & alerts page, and posts the new ones to a staff Discord
// channel when STAFF_ALERT_WEBHOOK is set. Then it tidies the bug desk (scripts/bug-train.mjs). It shares the statistics
// job's packages.
//
//   cd jobs/stats && npm ci
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json STAFF_ALERT_WEBHOOK=<url> node alerts.mjs --project <project id>
//   node alerts.mjs --project demo-edictum             # the emulators, with FIRESTORE_EMULATOR_HOST set
//   node alerts.mjs --project demo-edictum --now <ms>  # as if at that moment
//
// .github/workflows/alerts.yml runs it every fifteen minutes. It prints a JSON report.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { runAlerts } from '../../functions/alerts.js';
import { runBugTrain } from '../../scripts/bug-train.mjs';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const projectId = opt('--project') || process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
if (!projectId) { console.error('alerts.mjs: name the project with --project <id>'); process.exit(2); }
const emulated = !!process.env.FIRESTORE_EMULATOR_HOST;
if (emulated) process.env.METADATA_SERVER_DETECTION = 'none';
initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
const now = Number(opt('--now')) || Date.now();
const report = await runAlerts(getFirestore(), { now, webhook: process.env.STAFF_ALERT_WEBHOOK || '',
  site: process.env.SITE_URL || 'https://edictumgame.com', Timestamp });
/* and the bug desk's tidying (scripts/bug-train.mjs, docs/bug-desk.md part 4): Resolved tickets close after five days,
   unanswered Waiting for player after seven, tickets On train whose fix is already live are Resolved. The real world's
   tickets only: a job never reads the Reach's database (test/forbidden-real.test.mjs), whose tickets the deploy's own
   step tidies */
try { report.bugDesk = await runBugTrain(getFirestore(), { now, house: true, Timestamp, label: '(default)' }); }
catch (e) { report.bugDesk = { failed: String((e && e.message) || e).slice(0, 300) }; }
console.log(JSON.stringify(report, null, 1));

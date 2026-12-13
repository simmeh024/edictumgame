// The release train's bell (scripts/release-train.mjs): at each slot, 00:00, 06:00, 12:00 and 18:00 UTC, Cloud Scheduler
// calls this function, which starts Deploy on main (Run workflow, input bell = true). The train then deploys main if
// it has merges that are not live yet, and does nothing if it has none.
//
// GitHub starts this repository's own scheduled workflows only about three times a day, whatever the cron says
// (measured 20 Nov 2026, the same reason homeLive exists), so Deploy's crons cannot keep the times by themselves; they
// stay as a back-up.
//
// Opt in per project, as Discord is: with the repository variable TRAIN_BELL set to on, Deploy writes
// EDICTUM_TRAIN_BELL=true to functions/.env.<project>, and only then is the secret GITHUB_TRAIN_TOKEN asked for. Set the
// secret first (README.md, the release train): a fine-grained token for this repository with Actions read and write
// and nothing else, which can start and read workflows but cannot change code.
// Like homeLive it needs the Cloud Scheduler set-up (EDICTUM_SCHEDULES, scripts/schedule-ready.mjs).
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';

export const BELL_SCHEDULE = '0 0,6,12,18 * * *';
export const BELL_REPO = 'simmeh024/edictumgame';
export const BELL_ON = process.env.EDICTUM_TRAIN_BELL === 'true' && process.env.EDICTUM_SCHEDULES !== 'off';
const token = BELL_ON ? defineSecret('GITHUB_TRAIN_TOKEN') : null;
/* the same token serves Deployment Operations' controls (functions/deploy-ops-admin.js, through the admin console):
   only where the bell is on, so TRAIN_BELL=off takes it out of both */
export const TRAIN_TOKEN = token;

/* starts Deploy on main as the bell; resolves when GitHub has taken it (204), throws otherwise so the run is retried */
export async function ringBell({ token: t, repo = BELL_REPO, fetchImpl = fetch } = {}) {
  if (!t) throw new Error('GITHUB_TRAIN_TOKEN is empty');
  const r = await fetchImpl(`https://api.github.com/repos/${repo}/actions/workflows/deploy.yml/dispatches`, {
    method: 'POST',
    headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'edictum-train-bell', authorization: 'Bearer ' + t, 'content-type': 'application/json' },
    body: JSON.stringify({ ref: 'main', inputs: { bell: 'true' } }),
  });
  if (r.status !== 204) throw new Error(`GitHub answered ${r.status} to the bell`);
  return true;
}

export const trainBell = !BELL_ON ? undefined : onSchedule({
  schedule: BELL_SCHEDULE,
  timeZone: 'Etc/UTC',
  region: 'europe-west1',
  memory: '256MiB',
  timeoutSeconds: 60,
  maxInstances: 1,
  retryCount: 3,
  secrets: [token],
}, async () => {
  /* a second ring in the same slot is harmless: the train deploys once per slot */
  await ringBell({ token: token.value() });
  logger.info('release train bell rang');
});

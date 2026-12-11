// The release train (Deploy, .github/workflows/deploy.yml): main goes live at most every DEPLOY_EVERY_HOURS hours.
//
// Every merge to main used to deploy, 14 to 80 times a day, and each deploy gives the 2.7 MB game script a new
// fingerprint, so a returning player downloaded it again almost every visit. Now Deploy still runs on every push, but
// this step decides whether the run deploys at all:
//   - Run workflow (workflow_dispatch): always.
//   - DEPLOY_EVERY_HOURS = 0 or off: every push, as before (the train is off). Unset: every 6 hours.
//   - push: at once for a pull request labelled hotfix or "[deploy now]" in the commit message (a merge commit carries
//     the pull request's title); otherwise when the last deploy is DEPLOY_EVERY_HOURS old, or there was none; else held.
//   - schedule (a catch-up: GitHub starts this repository's schedules only a few times a day, whenever it likes): when
//     main has moved since the last deploy and that deploy is at least 2 hours old; otherwise it holds quietly.
//   - A deploy that stopped half-way (the functions or rules out, the site not) is finished by the next run at once.
// It holds the whole deploy, not only Hosting: the referee refuses saves from a page built on an older map
// (newer_map, functions/civic.js), so functions live hours before their page would stop every open game.
// A held run ends green with a notice. If GitHub cannot be asked, the run deploys (the old behaviour) and says why.
//
//   GH_TOKEN=… GITHUB_REPOSITORY=owner/repo GITHUB_SHA=<sha> GITHUB_EVENT_NAME=push [DEPLOY_EVERY_HOURS=6] \
//     node scripts/release-train.mjs
//
// Writes go=true|false and reason=<word> to $GITHUB_OUTPUT and says what it decided in $GITHUB_STEP_SUMMARY.
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_HOURS = 6;
export const CATCH_UP_HOURS = 2;          /* a scheduled run deploys only when the last deploy is at least this old */
export const LIMIT = 40;                  /* finished Deploy runs looked at for the last deploy */
export const HOSTING_STEP = 'Deploy the site to Firebase Hosting';
export const DEPLOY_STEPS = ['Deploy the referee', 'Deploy the Firestore rules and indexes', HOSTING_STEP];
export const HOTFIX = 'hotfix';
export const DEPLOY_NOW = /\[deploy now\]/i;
const HOUR = 3600e3;
const API = 'https://api.github.com';

/* DEPLOY_EVERY_HOURS → {hours, note}: unset 6, 0 or off 0 (train off), anything else unreadable 6 with a note */
export function hoursOf(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return { hours: DEFAULT_HOURS, note: '' };
  if (s === 'off') return { hours: 0, note: '' };
  const n = Number(s);
  if (Number.isFinite(n) && n >= 0) return { hours: n, note: '' };
  return { hours: DEFAULT_HOURS, note: `DEPLOY_EVERY_HOURS is "${raw}", not a number of hours, so the train uses ${DEFAULT_HOURS}.` };
}

const short = sha => String(sha || '').slice(0, 7) || 'an unknown commit';
const plural = h => `${h} hour${h === 1 ? '' : 's'}`;
/* "14:05 UTC", with the day when it is not today's */
export function clock(ms, now) {
  const d = new Date(ms), t = d.toISOString().slice(11, 16) + ' UTC';
  return d.toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10) ? t
    : `${t} on ${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`;
}
const TO_GO_NOW = 'To deploy now: Actions › Deploy › Run workflow (or gh workflow run deploy.yml). A pull request with the hotfix label, or [deploy now] in the merge commit message, goes live as soon as it is merged.';

/* The decision, from facts only. → {go, reason, msg, quiet?}, or null when it needs a fact it was not given yet
   (hotfix: undefined = not asked; last: undefined = not asked, null = none found).
   facts: event, every (DEPLOY_EVERY_HOURS as set), now (ms), sha (this run's commit, main's newest), message (the head
   commit's), hotfix (bool), last {sha, at (ms), run, url} | null, halfDone {sha, run, url} | null, looked (runs looked
   at), failure (why GitHub could not be asked) */
export function decide({ event, every, now = Date.now(), sha = '', message = '', hotfix, last, halfDone = null, looked = LIMIT, failure = '' }) {
  const { hours, note } = hoursOf(every);
  const go = (reason, msg) => ({ go: true, reason, msg: note ? `${msg} ${note}` : msg });
  const hold = (reason, msg, quiet = false) => ({ go: false, reason, msg: note ? `${msg} ${note}` : msg, quiet });
  if (event === 'workflow_dispatch') return go('dispatch', 'Deployed by hand (Run workflow).');
  if (event !== 'push' && event !== 'schedule') return go('event', `Deploying: the release train does not know the event "${event || 'none'}", so the run deploys as before.`);
  if (hours === 0) return event === 'push'
    ? go('off', 'The release train is off (DEPLOY_EVERY_HOURS = 0): every merge deploys.')
    : hold('off', 'The release train is off (DEPLOY_EVERY_HOURS = 0): every merge deploys itself, so the scheduled check has nothing to do.', true);
  if (event === 'push' && DEPLOY_NOW.test(String(message || ''))) return go('deploy-now', 'Deploying now: the commit message says [deploy now].');
  if (failure) return go('api-error', `Deploying: the release train could not ask GitHub (${failure}), so this run deploys as it did before the train.`);
  if (event === 'push') {
    if (hotfix === undefined) return null;
    if (hotfix) return go('hotfix', `Deploying now: ${short(sha)} is the merge of a pull request labelled ${HOTFIX}.`);
  }
  if (last === undefined) return null;
  if (halfDone) return go('half-done', `Deploying now to finish a deploy that stopped half-way: Deploy run #${halfDone.run} (${short(halfDone.sha)}) began deploying but never put the site live, so the functions and rules may be ahead of the page.`);
  if (last === null) return go('first', `Deploying: none of the newest ${looked} finished Deploy runs put the site live, so there is no last deploy to wait for.`);
  const age = now - last.at, since = `the last deploy, ${short(last.sha)} (run #${last.run}), went live at ${clock(last.at, now)}`;
  const next = clock(last.at + hours * HOUR, now);
  if (event === 'push') {
    if (age >= hours * HOUR) return go('window', `Deploying: ${since}, ${plural(hours)} or more ago (main goes live at most every ${plural(hours)}).`);
    return hold('held', `Held for the release train: main goes live with the first merge after ${next}, or at a scheduled check after that. (Main goes live at most every ${plural(hours)}; ${since}.) ${TO_GO_NOW}`);
  }
  /* schedule: a catch-up for merges held when no merge came after the window */
  if (last.sha === sha) return hold('nothing-new', `Nothing new to deploy: main (${short(sha)}) is already live.`, true);
  if (age < CATCH_UP_HOURS * HOUR) return hold('too-soon', `Not yet: main (${short(sha)}) is not live, but ${since}, less than ${plural(CATCH_UP_HOURS)} ago. A scheduled check after ${clock(last.at + CATCH_UP_HOURS * HOUR, now)}, or the first merge after ${next}, puts it live.`, true);
  return go('catch-up', `Deploying held merges: main (${short(sha)}) is not live yet, and ${since}.`);
}

/* one GET to the GitHub API, asked up to `tries` times */
async function get(url, { token, fetchImpl = fetch, tries = 2, wait = 2000 }) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise(r => setTimeout(r, wait * i));
    try {
      const r = await fetchImpl(url, { headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'edictum-deploy', ...(token ? { authorization: 'Bearer ' + token } : {}) } });
      if (r.ok) return await r.json();
      last = new Error(`GitHub answered ${r.status} for ${url.replace(API, '')}`);
      if (r.status === 404 || r.status === 403 || r.status === 401) break;
    } catch (e) { last = e; }
  }
  throw last || new Error(`no answer for ${url}`);
}

/* is `sha` the merge of a pull request labelled hotfix? (the pull request merged as that commit; else any merged one) */
export async function hasHotfix({ repo, sha, ...ask }) {
  const prs = await get(`${API}/repos/${repo}/commits/${sha}/pulls?per_page=100`, ask);
  if (!Array.isArray(prs)) throw new Error('GitHub named no pull requests for the commit');
  const own = prs.filter(p => p && p.merge_commit_sha === sha);
  return (own.length ? own : prs.filter(p => p && p.merged_at)).some(p => (p.labels || []).some(l => String(l && l.name || l).toLowerCase() === HOTFIX));
}

/* The last deploy: the newest finished Deploy run on main whose Hosting step succeeded → {last, halfDone, looked}.
   halfDone: a newer run that began deploying (the functions, rules or Hosting step ran) without putting the site live. */
export async function lastDeploy({ repo, limit = LIMIT, ...ask }) {
  const list = await get(`${API}/repos/${repo}/actions/workflows/deploy.yml/runs?branch=main&status=completed&exclude_pull_requests=true&per_page=${Math.min(100, limit)}`, ask);
  const runs = list && list.workflow_runs;
  if (!Array.isArray(runs)) throw new Error('GitHub listed no Deploy runs');
  let halfDone = null, looked = 0;
  for (const run of runs) {
    if (looked >= limit) break;
    if (!['success', 'failure', 'cancelled', 'timed_out'].includes(run.conclusion)) continue;   /* skipped, startup_failure…: nothing ran */
    looked++;
    const jobs = (await get(`${API}/repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`, ask))?.jobs;
    if (!Array.isArray(jobs)) throw new Error(`GitHub listed no jobs for Deploy run #${run.run_number}`);
    const steps = jobs.flatMap(j => j.steps || []), hosting = steps.find(s => s.name === HOSTING_STEP);
    if (hosting && hosting.conclusion === 'success') {
      const at = [hosting.completed_at, run.updated_at, run.run_started_at, run.created_at].map(t => Date.parse(t)).find(Number.isFinite);
      if (at === undefined) throw new Error(`Deploy run #${run.run_number} has no time`);
      return { last: { sha: run.head_sha, at, run: run.run_number, url: run.html_url }, halfDone, looked };
    }
    if (!halfDone && steps.some(s => DEPLOY_STEPS.includes(s.name) && s.conclusion && s.conclusion !== 'skipped'))
      halfDone = { sha: run.head_sha, run: run.run_number, url: run.html_url };
  }
  return { last: null, halfDone, looked };
}

/* the facts the decision needs, asked of GitHub only when it needs them */
export async function train({ event, sha, repo, token, every, message, now = Date.now(), limit = LIMIT, fetchImpl = fetch, wait = 2000 }) {
  const facts = { event, every, now, sha, message };
  let d = decide(facts);
  if (d) return d;
  const ask = { repo, token, fetchImpl, wait };
  try {
    if (event === 'push') { facts.hotfix = await hasHotfix({ ...ask, sha }); if ((d = decide(facts))) return d; }
    return decide({ ...facts, ...(await lastDeploy({ ...ask, limit })) });
  } catch (e) {
    return decide({ ...facts, failure: (e && e.message) || String(e) });
  }
}

async function main() {
  const env = process.env, out = env.GITHUB_OUTPUT, summary = env.GITHUB_STEP_SUMMARY;
  const put = (file, text) => { if (file) appendFileSync(file, text); };
  let message = '';
  try { message = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))?.head_commit?.message || ''; } catch { /* not a push, or run by hand */ }
  let v;
  try {
    v = await train({ event: env.GITHUB_EVENT_NAME, sha: env.GITHUB_SHA, repo: env.GITHUB_REPOSITORY, token: env.GH_TOKEN, every: env.DEPLOY_EVERY_HOURS, message });
  } catch (e) {
    v = { go: true, reason: 'api-error', msg: `Deploying: the release train failed (${(e && e.message) || e}), so this run deploys as it did before the train.` };
  }
  put(out, `go=${v.go}\nreason=${v.reason}\n`);
  if (v.go && v.reason === 'api-error') console.log(`::warning title=Release train skipped::${v.msg}`);
  else if (v.go) console.log(v.msg);
  else if (v.quiet) console.log(v.msg);
  else console.log(`::notice title=Release train::${v.msg}`);
  put(summary, `### Release train: ${v.go ? 'deploying' : v.quiet ? 'nothing deployed' : 'held'}\n\n${v.msg}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

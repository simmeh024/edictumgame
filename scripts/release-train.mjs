// The release train (Deploy, .github/workflows/deploy.yml): main goes live at fixed times, 00:00, 06:00, 12:00 and
// 18:00 UTC (DEPLOY_SLOTS), not at every merge.
//
// Every merge to main used to deploy, 14 to 80 times a day, and each deploy gives the 2.7 MB game script a new
// fingerprint, so a returning player downloaded it again almost every visit. Now Deploy still runs on every push, but
// this step decides whether the run deploys at all. Each slot (from its time to the next slot's) has one turn: the
// first run after the slot's time, normally the bell, deploys main if it is not yet live (owner, 11 Dec 2026: "every 6
// hours round the clock"). A slot whose bell found main already live has had its turn too: what is merged later waits
// for the next slot (owner, 18 Dec 2026; until then such a merge went live at once, at any hour).
//   - Run workflow (workflow_dispatch): always, unless it is the bell (input bell = true), which counts as a schedule.
//   - DEPLOY_SLOTS = off: every push deploys, as before (the train is off). Unset: 0,6,12,18 (hours of the day, UTC).
//   - push: at once for a pull request labelled hotfix or "[deploy now]" in the commit message (a merge commit carries
//     the pull request's title); else when nothing has gone live since the latest slot's time and no bell or schedule
//     has checked the slot since that time (the bell was missed); else held to the next.
//   - the bell and schedule: the same rule as a push, quietly when there is nothing to do. The bell is the scheduled
//     function trainBell (functions/train-bell.js), which starts Deploy at each slot's time, because GitHub starts this
//     repository's own schedules only about three times a day; the crons here are a back-up.
//   - A deploy that stopped half-way (the functions or rules out, the site not) is finished by the next run at once.
// It holds the whole deploy, not only Hosting: the referee refuses saves from a page built on an older map
// (newer_map, functions/civic.js), so functions live hours before their page would stop every open game. Open pages
// see the new build within a few minutes and reload once their save is in (src/shim.js, buildWatch).
// A held run ends green with a notice. If GitHub cannot be asked, the run deploys (the old behaviour) and says why.
//
//   GH_TOKEN=… GITHUB_REPOSITORY=owner/repo GITHUB_SHA=<sha> GITHUB_EVENT_NAME=push [DEPLOY_SLOTS=0,6,12,18] \
//     [TRAIN_BELL=true] node scripts/release-train.mjs
//
// Writes go=true|false and reason=<word> to $GITHUB_OUTPUT and says what it decided in $GITHUB_STEP_SUMMARY.
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_SLOTS = [0, 6, 12, 18];
export const LIMIT = 40;                  /* finished Deploy runs looked at for the last deploy */
export const HOSTING_STEP = 'Deploy the site to Firebase Hosting';
export const DEPLOY_STEPS = ['Deploy the referee', 'Deploy the Firestore rules and indexes', HOSTING_STEP];
export const TRAIN_STEP = 'Check the release train';
export const AFTER_TRAIN_STEP = 'Set up Node.js';   /* the first step behind the train's go: skipped when it held */
const LOOKS = ['schedule', 'workflow_dispatch'];    /* the bell (a Run workflow with bell = true) and the back-up crons */
export const HOTFIX = 'hotfix';
export const DEPLOY_NOW = /\[deploy now\]/i;
const HOUR = 3600e3, DAY = 24 * HOUR;
const API = 'https://api.github.com';

/* DEPLOY_SLOTS → {slots, note}: unset 0,6,12,18; off [] (the train is off); hours of the day in UTC such as "6,18";
   anything unreadable gives the default, with a note */
export function slotsOf(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return { slots: DEFAULT_SLOTS, note: '' };
  if (s === 'off') return { slots: [], note: '' };
  const h = s.split(/[\s,]+/).filter(Boolean).map(Number);
  if (h.length && h.every(x => Number.isInteger(x) && x >= 0 && x <= 23)) return { slots: [...new Set(h)].sort((a, b) => a - b), note: '' };
  return { slots: DEFAULT_SLOTS, note: `DEPLOY_SLOTS is "${raw}", not hours of the day (such as 0,6,12,18), so the train uses ${DEFAULT_SLOTS.join(',')}.` };
}
const dayOf = now => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
/* the latest slot time at or before now (ms) */
export function slotStart(now, slots = DEFAULT_SLOTS) {
  const day = dayOf(now), h = slots.filter(x => day + x * HOUR <= now);
  return h.length ? day + h[h.length - 1] * HOUR : day - DAY + slots[slots.length - 1] * HOUR;
}
/* the first slot time after now (ms) */
export function nextSlot(now, slots = DEFAULT_SLOTS) {
  const day = dayOf(now), h = slots.find(x => day + x * HOUR > now);
  return h !== undefined ? day + h * HOUR : day + DAY + slots[0] * HOUR;
}

const short = sha => String(sha || '').slice(0, 7) || 'an unknown commit';
/* "14:05 UTC", with the day when it is not today's */
export function clock(ms, now) {
  const d = new Date(ms), t = d.toISOString().slice(11, 16) + ' UTC';
  return d.toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10) ? t
    : `${t} on ${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`;
}
const hhmm = slots => slots.map(h => String(h).padStart(2, '0') + ':00').join(', ') + ' UTC';
const TO_GO_NOW = 'To deploy now: Actions › Deploy › Run workflow (or gh workflow run deploy.yml). A pull request with the hotfix label, or [deploy now] in the merge commit message, goes live as soon as it is merged.';

/* The decision, from facts only. → {go, reason, msg, quiet?}, or null when it needs a fact it was not given yet
   (hotfix: undefined = not asked; last: undefined = not asked, null = none found).
   facts: event, bell (a Run workflow started by trainBell), slots (DEPLOY_SLOTS as set), now (ms), sha (this run's
   commit, main's newest), message (the head commit's), hotfix (bool), last {sha, at (ms), run, url} | null,
   halfDone {sha, run, url} | null, looked (runs looked at), checked (ms: when a bell or schedule run last checked the
   train and deployed nothing; 0 = none found), failure (why GitHub could not be asked) */
export function decide({ event, bell = false, slots: raw, now = Date.now(), sha = '', message = '', hotfix, last, halfDone = null, looked = LIMIT, checked = 0, failure = '' }) {
  const { slots, note } = slotsOf(raw);
  const go = (reason, msg) => ({ go: true, reason, msg: note ? `${msg} ${note}` : msg });
  const hold = (reason, msg, quiet = false) => ({ go: false, reason, msg: note ? `${msg} ${note}` : msg, quiet });
  if (event === 'workflow_dispatch' && !bell) return go('dispatch', 'Deployed by hand (Run workflow).');
  const kind = event === 'workflow_dispatch' ? 'schedule' : event;
  if (kind !== 'push' && kind !== 'schedule') return go('event', `Deploying: the release train does not know the event "${event || 'none'}", so the run deploys as before.`);
  if (!slots.length) return kind === 'push'
    ? go('off', 'The release train is off (DEPLOY_SLOTS = off): every merge deploys.')
    : hold('off', 'The release train is off (DEPLOY_SLOTS = off): every merge deploys itself, so the slot check has nothing to do.', true);
  if (kind === 'push' && DEPLOY_NOW.test(String(message || ''))) return go('deploy-now', 'Deploying now: the commit message says [deploy now].');
  if (failure) return go('api-error', `Deploying: the release train could not ask GitHub (${failure}), so this run deploys as it did before the train.`);
  if (kind === 'push') {
    if (hotfix === undefined) return null;
    if (hotfix) return go('hotfix', `Deploying now: ${short(sha)} is the merge of a pull request labelled ${HOTFIX}.`);
  }
  if (last === undefined) return null;
  if (halfDone) return go('half-done', `Deploying now to finish a deploy that stopped half-way: Deploy run #${halfDone.run} (${short(halfDone.sha)}) began deploying but never put the site live, so the functions may be ahead of the page.`);
  if (last === null) return go('first', `Deploying: none of the newest ${looked} finished Deploy runs put the site live, so there is no last deploy to wait for.`);
  if (last.sha === sha) return hold('nothing-new', `Nothing new to deploy: main (${short(sha)}) is already live.`, true);
  const start = slotStart(now, slots), next = nextSlot(now, slots);
  const since = `the last deploy, ${short(last.sha)} (run #${last.run}), went live at ${clock(last.at, now)}`;
  /* nothing live since the slot's time: the slot's turn is still to come, unless a bell or schedule run has had it
     already and found nothing new (then what was merged after it waits, as it would for a slot that deployed) */
  const empty = last.at < start && checked >= start;
  if (last.at < start && !empty) return go('slot', `Deploying for the ${clock(start, now)} slot: ${since}, before it, and no bell or schedule has checked the slot yet.`);
  const why = empty ? `a bell or schedule run checked the ${clock(start, now)} slot at ${clock(checked, now)} and found nothing new to deploy, and a slot has one turn; ${since}` : since;
  if (kind === 'schedule') return hold('slot-done', `Not yet: the ${clock(start, now)} slot has had its ${empty ? 'turn' : 'deploy'} (${why}); next slot ${clock(next, now)}.`, true);
  return hold('held', `Held for the release train: main goes live at the next slot, ${clock(next, now)} (slots ${hhmm(slots)}; ${why}). ${TO_GO_NOW}`);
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

/* The last deploy: the newest finished Deploy run on main whose Hosting step succeeded → {last, halfDone, looked, checked}.
   halfDone: a newer run that began deploying (the functions, rules or Hosting step ran) without putting the site live.
   checked: when the newest bell or schedule run newer than the last deploy checked the train and was held (ms; 0 = none),
   so a slot whose bell found nothing new counts as having had its turn. */
export async function lastDeploy({ repo, limit = LIMIT, ...ask }) {
  const list = await get(`${API}/repos/${repo}/actions/workflows/deploy.yml/runs?branch=main&status=completed&exclude_pull_requests=true&per_page=${Math.min(100, limit)}`, ask);
  const runs = list && list.workflow_runs;
  if (!Array.isArray(runs)) throw new Error('GitHub listed no Deploy runs');
  let halfDone = null, looked = 0, checked = 0;
  const time = (...L) => L.map(t => Date.parse(t)).find(Number.isFinite);
  for (const run of runs) {
    if (looked >= limit) break;
    if (!['success', 'failure', 'cancelled', 'timed_out'].includes(run.conclusion)) continue;   /* skipped, startup_failure…: nothing ran */
    looked++;
    const jobs = (await get(`${API}/repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`, ask))?.jobs;
    if (!Array.isArray(jobs)) throw new Error(`GitHub listed no jobs for Deploy run #${run.run_number}`);
    const steps = jobs.flatMap(j => j.steps || []), hosting = steps.find(s => s.name === HOSTING_STEP);
    if (hosting && hosting.conclusion === 'success') {
      const at = time(hosting.completed_at, run.updated_at, run.run_started_at, run.created_at);
      if (at === undefined) throw new Error(`Deploy run #${run.run_number} has no time`);
      return { last: { sha: run.head_sha, at, run: run.run_number, url: run.html_url }, halfDone, looked, checked };
    }
    if (!halfDone && steps.some(s => DEPLOY_STEPS.includes(s.name) && s.conclusion && s.conclusion !== 'skipped'))
      halfDone = { sha: run.head_sha, run: run.run_number, url: run.html_url };
    /* a bell or schedule run that the train held: its check ran and the step behind the train's go did not */
    const check = steps.find(s => s.name === TRAIN_STEP), after = steps.find(s => s.name === AFTER_TRAIN_STEP);
    if (LOOKS.includes(run.event) && run.conclusion === 'success' && check && check.conclusion === 'success' && after && after.conclusion === 'skipped')
      checked = Math.max(checked, time(check.completed_at, run.run_started_at, run.created_at) || 0);
  }
  return { last: null, halfDone, looked, checked };
}

/* the facts the decision needs, asked of GitHub only when it needs them */
export async function train({ event, bell = false, sha, repo, token, slots, message, now = Date.now(), limit = LIMIT, fetchImpl = fetch, wait = 2000 }) {
  const facts = { event, bell, slots, now, sha, message };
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
    v = await train({ event: env.GITHUB_EVENT_NAME, sha: env.GITHUB_SHA, repo: env.GITHUB_REPOSITORY, token: env.GH_TOKEN, slots: env.DEPLOY_SLOTS, bell: env.TRAIN_BELL === 'true', message });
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

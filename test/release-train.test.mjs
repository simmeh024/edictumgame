// The release train (scripts/release-train.mjs, .github/workflows/deploy.yml): main goes live at most every
// DEPLOY_EVERY_HOURS hours (6 when unset, 0 = every merge), at once for the hotfix label, [deploy now] or Run workflow,
// and the train holds the whole deploy (functions, rules and site together), never only Hosting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decide, train, lastDeploy, hasHotfix, hoursOf, clock, HOSTING_STEP, DEPLOY_STEPS } from '../scripts/release-train.mjs';

const A = 'a'.repeat(40), B = 'b'.repeat(40), C = 'c'.repeat(40);
const H = 3600e3, NOW = Date.parse('2026-12-11T12:00:00Z');
const last = (hoursAgo, sha = B) => ({ sha, at: NOW - hoursAgo * H, run: 900, url: 'u' });
const push = more => decide({ event: 'push', now: NOW, sha: A, message: 'Merge pull request #1 from o/x\n\nA change', hotfix: false, last: last(1), halfDone: null, ...more });
const sched = more => decide({ event: 'schedule', now: NOW, sha: A, last: last(3), halfDone: null, ...more });

test('Run workflow always deploys', () => {
  const v = decide({ event: 'workflow_dispatch', now: NOW, sha: A });
  assert.equal(v.go, true); assert.equal(v.reason, 'dispatch');
  assert.equal(decide({ event: 'workflow_dispatch', every: '24', now: NOW, sha: A, last: last(0) }).go, true);
});

test('DEPLOY_EVERY_HOURS 0 or off turns the train off: every push deploys, as before, and schedules do nothing', () => {
  for (const every of ['0', 'off', 'OFF', ' 0 ']) {
    const v = push({ every, last: last(0.1) });
    assert.equal(v.go, true, every); assert.equal(v.reason, 'off');
    const s = sched({ every });
    assert.equal(s.go, false); assert.equal(s.quiet, true);
  }
  assert.deepEqual(hoursOf(''), { hours: 6, note: '' }, 'unset: every 6 hours');
  assert.deepEqual(hoursOf(undefined), { hours: 6, note: '' });
  assert.equal(hoursOf('3').hours, 3); assert.equal(hoursOf('1.5').hours, 1.5);
  const odd = hoursOf('soon');
  assert.equal(odd.hours, 6); assert.match(odd.note, /not a number of hours/);
  assert.match(push({ every: 'soon', last: last(1) }).msg, /DEPLOY_EVERY_HOURS is "soon"/, 'and the run says so');
});

test('a pull request labelled hotfix deploys at once', () => {
  const v = push({ hotfix: true, last: last(0.2) });
  assert.equal(v.go, true); assert.equal(v.reason, 'hotfix'); assert.match(v.msg, /labelled hotfix/);
});

test('[deploy now] in the commit message deploys at once, without asking GitHub', () => {
  for (const message of ['Merge pull request #2 from o/fix\n\nFix the map [deploy now]', 'x [Deploy Now]']) {
    const v = decide({ event: 'push', every: '6', now: NOW, sha: A, message });
    assert.equal(v.go, true); assert.equal(v.reason, 'deploy-now');
  }
  assert.equal(decide({ event: 'schedule', now: NOW, sha: A, message: '[deploy now]' }), null, 'only for a push');
});

test('a push within the window is held, green, with a notice that says when and how to go now', () => {
  const v = push({ last: last(1) });
  assert.equal(v.go, false); assert.equal(v.reason, 'held'); assert.notEqual(v.quiet, true, 'held pushes are announced');
  assert.match(v.msg, /^Held for the release train: main goes live with the first merge after 17:00 UTC/);
  assert.match(v.msg, /bbbbbbb \(run #900\), went live at 11:00 UTC/);
  assert.match(v.msg, /Run workflow/); assert.match(v.msg, /gh workflow run deploy\.yml/); assert.match(v.msg, /hotfix label/); assert.match(v.msg, /\[deploy now\]/);
  assert.equal(push({ every: '3', last: last(2.9) }).go, false);
  assert.match(push({ last: last(1), every: '24' }).msg, /after 11:00 UTC on 12 Dec/, 'tomorrow says the day');
  assert.match(push({ last: last(23), every: '24' }).msg, /went live at 13:00 UTC on 10 Dec/);
});

test('a push once the window has passed deploys', () => {
  for (const [h, every] of [[6, ''], [7.5, '6'], [3, '3'], [0.5, '0.5']]) {
    const v = push({ every, last: last(h) });
    assert.equal(v.go, true, `${h} h, every ${every || 6}`); assert.equal(v.reason, 'window');
  }
});

test('no deploy among the runs looked at: it deploys', () => {
  const v = push({ last: null, looked: 40 });
  assert.equal(v.go, true); assert.equal(v.reason, 'first'); assert.match(v.msg, /none of the newest 40/);
});

test('a deploy that stopped half-way is finished at once, functions and page together', () => {
  const v = push({ last: last(1), halfDone: { sha: C, run: 950, url: 'u' } });
  assert.equal(v.go, true); assert.equal(v.reason, 'half-done'); assert.match(v.msg, /#950 \(ccccccc\)/);
  assert.equal(sched({ last: last(0.5), halfDone: { sha: C, run: 950 } }).go, true);
});

test('a scheduled run with nothing new holds quietly; with held merges it waits for the same window as a push', () => {
  const same = sched({ last: last(10, A) });
  assert.equal(same.go, false); assert.equal(same.quiet, true); assert.equal(same.reason, 'nothing-new');
  const soon = sched({ last: last(5.5) });
  assert.equal(soon.go, false); assert.equal(soon.quiet, true); assert.equal(soon.reason, 'too-soon');
  assert.equal(sched({ last: last(2.5), every: '2' }).go, true, 'the window follows DEPLOY_EVERY_HOURS');
  const v = sched({ last: last(6) });
  assert.equal(v.go, true); assert.equal(v.reason, 'catch-up');
  assert.equal(sched({ last: null }).go, true, 'no deploy found: it deploys');
});

test('when GitHub cannot be asked, it deploys as before and says why', () => {
  const v = push({ hotfix: undefined, last: undefined, failure: 'GitHub answered 502' });
  assert.equal(v.go, true); assert.equal(v.reason, 'api-error'); assert.match(v.msg, /GitHub answered 502/);
  assert.equal(sched({ last: undefined, failure: 'offline' }).go, true);
});

test('it asks for what it needs only: a fact not yet asked gives null', () => {
  assert.equal(decide({ event: 'push', now: NOW, sha: A, message: 'm' }), null, 'the labels first');
  assert.equal(decide({ event: 'push', now: NOW, sha: A, message: 'm', hotfix: false }), null, 'then the last deploy');
  assert.equal(decide({ event: 'schedule', now: NOW, sha: A }), null);
  assert.equal(decide({ event: 'repository_dispatch', now: NOW }).go, true, 'an event it does not know deploys');
  assert.equal(clock(NOW, NOW), '12:00 UTC');
});

/* GitHub, faked: a run list and each run's jobs */
const step = (name, conclusion, completed_at = null) => ({ name, status: conclusion ? 'completed' : 'queued', conclusion, completed_at });
const deployed = t => [step('Check out', 'success'), step('Deploy the referee', 'success'), step('Deploy the Firestore rules and indexes', 'success'), step(HOSTING_STEP, 'success', t)];
const heldSteps = [step('Check out', 'success'), step('Check the release train', 'success'), step('Deploy the referee', 'skipped'), step(HOSTING_STEP, 'skipped')];
function github({ runs, jobs = {}, prs = [], fail = '' }) {
  const urls = [];
  const fetchImpl = async (url, o) => {
    urls.push(url);
    assert.equal(o.headers.authorization, 'Bearer t');
    const ok = body => ({ ok: true, status: 200, json: async () => body });
    if (fail && url.includes(fail)) return { ok: false, status: 502, json: async () => ({}) };
    if (url.includes('/actions/workflows/deploy.yml/runs?')) return ok({ workflow_runs: runs });
    const m = url.match(/\/actions\/runs\/(\d+)\/jobs/);
    if (m) return ok({ jobs: [{ name: 'Build and deploy', steps: jobs[m[1]] || [] }] });
    if (url.includes('/pulls')) return ok(prs);
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { fetchImpl, urls };
}
const run = (id, sha, conclusion = 'success') => ({ id, run_number: id, head_sha: sha, conclusion, html_url: 'h' + id, updated_at: '2026-12-11T09:00:00Z' });

test('the last deploy is the newest finished run whose Hosting step succeeded; held runs do not count', async () => {
  const g = github({ runs: [run(3, A), run(2, C, 'skipped'), run(1, B)], jobs: { 3: heldSteps, 1: deployed('2026-12-11T08:05:00Z') } });
  const r = await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: g.fetchImpl, wait: 1 });
  assert.deepEqual(r.last, { sha: B, at: Date.parse('2026-12-11T08:05:00Z'), run: 1, url: 'h1' });
  assert.equal(r.halfDone, null); assert.equal(r.looked, 2, 'a skipped run is not looked into');
  assert.match(g.urls[0], /^https:\/\/api\.github\.com\/repos\/o\/r\/actions\/workflows\/deploy\.yml\/runs\?branch=main&status=completed/);
  const half = github({ runs: [run(5, A, 'failure'), run(4, B)], jobs: { 5: [step('Deploy the referee', 'success'), step('Deploy the Firestore rules and indexes', 'failure'), step(HOSTING_STEP, 'skipped')], 4: deployed('2026-12-11T07:00:00Z') } });
  const h = await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: half.fetchImpl, wait: 1 });
  assert.equal(h.last.sha, B); assert.deepEqual(h.halfDone, { sha: A, run: 5, url: 'h5' });
  const broke = github({ runs: [run(6, A, 'failure')], jobs: { 6: [step('Build public/', 'failure'), step('Deploy the referee', 'skipped')] } });
  assert.deepEqual(await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: broke.fetchImpl, wait: 1 }), { last: null, halfDone: null, looked: 1 }, 'a build that failed deployed nothing');
  const many = github({ runs: Array.from({ length: 60 }, (_, i) => run(100 - i, A)) });
  assert.equal((await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: many.fetchImpl, wait: 1, limit: 30 })).looked, 30, 'it looks at no more than the limit');
});

test('train asks GitHub only as far as it must, and fails open', async () => {
  const facts = { event: 'push', sha: A, repo: 'o/r', token: 't', every: '6', message: 'm', now: NOW, wait: 1 };
  const hot = github({ runs: [], prs: [{ merge_commit_sha: A, merged_at: 'x', labels: [{ name: 'Hotfix' }] }] });
  assert.equal((await train({ ...facts, fetchImpl: hot.fetchImpl })).reason, 'hotfix');
  assert.equal(hot.urls.length, 1); assert.equal(hot.urls[0], `https://api.github.com/repos/o/r/commits/${A}/pulls?per_page=100`);
  const held = github({ runs: [run(1, B)], jobs: { 1: deployed('2026-12-11T10:00:00Z') }, prs: [{ merge_commit_sha: A, labels: [{ name: 'bug' }] }] });
  assert.equal((await train({ ...facts, fetchImpl: held.fetchImpl })).reason, 'held');
  const down = github({ runs: [], fail: '/actions/' });
  const v = await train({ ...facts, fetchImpl: down.fetchImpl });
  assert.equal(v.go, true); assert.equal(v.reason, 'api-error'); assert.match(v.msg, /502/);
  const now = github({ runs: [] });
  assert.equal((await train({ ...facts, message: 'x [deploy now]', fetchImpl: now.fetchImpl })).go, true);
  assert.equal(now.urls.length, 0, '[deploy now] asks nothing');
  assert.equal(await hasHotfix({ repo: 'o/r', sha: A, token: 't', wait: 1, fetchImpl: github({ prs: [{ merge_commit_sha: C, merged_at: 'x', labels: [{ name: 'hotfix' }] }, { merge_commit_sha: A, merged_at: 'x', labels: [] }] }).fetchImpl }), false, 'the pull request merged as this commit decides');
});

test('the workflow runs the train after the newest-commit check, and every later step waits for its go', () => {
  const wf = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const steps = wf.split(/\n(?=      - name: )/).slice(1).map(b => ({ name: b.match(/- name: (.+)/)[1], b }));
  const t = steps.findIndex(s => /\n {8}id: train\n/.test(s.b));
  assert.ok(t > 0, 'the train step is there');
  assert.match(steps[t - 1].b, /\n {8}id: newest\n/, 'right after the newest-commit check');
  assert.match(steps[t].b, /\n {8}if: steps\.settings\.outputs\.ready == 'true' && steps\.newest\.outputs\.go == 'true'\n/);
  assert.match(steps[t].b, /\n {8}run: node scripts\/release-train\.mjs\n/);
  assert.match(steps[t].b, /\n {10}GH_TOKEN: \$\{\{ github\.token \}\}\n/);
  assert.match(steps[t].b, /\n {10}DEPLOY_EVERY_HOURS: \$\{\{ vars\.DEPLOY_EVERY_HOURS \}\}\n/);
  const after = steps.slice(t + 1);
  for (const s of after) assert.match(s.b, /\n {8}if: steps\.settings\.outputs\.ready == 'true' && steps\.newest\.outputs\.go == 'true' && steps\.train\.outputs\.go == 'true'\n/, `${s.name} waits for the train`);
  const names = after.map(s => s.name);
  for (const n of DEPLOY_STEPS) assert.ok(names.includes(n), `${n}: the step the train looks for is still called that`);
  assert.deepEqual(names.filter(n => DEPLOY_STEPS.includes(n)), DEPLOY_STEPS, 'functions, then rules, then Hosting, all behind the one train');
  assert.match(wf, /\non:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:\n/);
  assert.match(wf, /\n {2}schedule:\n {4}- cron: '[^']+'\n/, 'a scheduled catch-up');
  assert.match(wf, /\npermissions:\n {2}contents: read\n {2}actions: read\b[^\n]*\n {2}pull-requests: read\b/);
  assert.match(wf, /\nconcurrency:\n {2}group: deploy-live\n {2}cancel-in-progress: false\n/);
});

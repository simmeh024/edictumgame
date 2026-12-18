// The release train (scripts/release-train.mjs, .github/workflows/deploy.yml, functions/train-bell.js): main goes live
// at the slots 00:00, 06:00, 12:00 and 18:00 UTC (DEPLOY_SLOTS; off = every merge), one deploy per slot, at once for the
// hotfix label, [deploy now] or Run workflow, and the train holds the whole deploy (functions, rules and site together).
// A slot whose bell found nothing new has had its turn: a later merge waits for the next slot (18 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decide, train, lastDeploy, hasHotfix, slotsOf, slotStart, nextSlot, clock, HOSTING_STEP, DEPLOY_STEPS, TRAIN_STEP, AFTER_TRAIN_STEP } from '../scripts/release-train.mjs';
import { ringBell, BELL_SCHEDULE } from '../functions/train-bell.js';

const A = 'a'.repeat(40), B = 'b'.repeat(40), C = 'c'.repeat(40);
const H = 3600e3, NOW = Date.parse('2026-12-11T14:30:00Z');
const at = iso => Date.parse(iso);
const last = (when, sha = B) => ({ sha, at: typeof when === 'number' ? NOW - when * H : at(when), run: 900, url: 'u' });
const push = more => decide({ event: 'push', now: NOW, sha: A, message: 'Merge pull request #1 from o/x\n\nA change', hotfix: false, last: last(1), halfDone: null, ...more });
const sched = more => decide({ event: 'schedule', now: NOW, sha: A, last: last(3), halfDone: null, ...more });
const bell = more => decide({ event: 'workflow_dispatch', bell: true, now: NOW, sha: A, last: last(3), halfDone: null, ...more });

test('the slots: 00, 06, 12 and 18 UTC unless DEPLOY_SLOTS says otherwise; off turns the train off', () => {
  assert.deepEqual(slotsOf(''), { slots: [0, 6, 12, 18], note: '' });
  assert.deepEqual(slotsOf(undefined).slots, [0, 6, 12, 18]);
  assert.deepEqual(slotsOf('18, 6').slots, [6, 18], 'sorted');
  assert.deepEqual(slotsOf(' OFF ').slots, []);
  for (const odd of ['soon', '24', '6.5', '-1']) { const v = slotsOf(odd); assert.deepEqual(v.slots, [0, 6, 12, 18], odd); assert.match(v.note, /not hours of the day/); }
  assert.match(push({ slots: 'soon', last: last(1) }).msg, /DEPLOY_SLOTS is "soon"/, 'and the run says so');
  const S = [0, 6, 12, 18];
  assert.equal(slotStart(NOW, S), at('2026-12-11T12:00:00Z'));
  assert.equal(nextSlot(NOW, S), at('2026-12-11T18:00:00Z'));
  assert.equal(slotStart(at('2026-12-11T12:00:00Z'), S), at('2026-12-11T12:00:00Z'), 'a slot starts at its time');
  assert.equal(slotStart(at('2026-12-11T05:59:00Z'), [6, 18]), at('2026-12-10T18:00:00Z'), 'before the first slot: yesterday\'s last');
  assert.equal(nextSlot(at('2026-12-11T19:00:00Z'), S), at('2026-12-12T00:00:00Z'), 'after the last: midnight');
  assert.equal(nextSlot(at('2026-12-11T23:59:59Z'), S), at('2026-12-12T00:00:00Z'));
});

test('Run workflow always deploys; the bell (a Run workflow with bell = true) only when the slot has not had its deploy', () => {
  const v = decide({ event: 'workflow_dispatch', now: NOW, sha: A });
  assert.equal(v.go, true); assert.equal(v.reason, 'dispatch');
  assert.equal(decide({ event: 'workflow_dispatch', now: NOW, sha: A, last: last(0) }).go, true);
  assert.equal(decide({ event: 'workflow_dispatch', bell: true, now: NOW, sha: A }), null, 'the bell asks for the last deploy');
  const due = bell({ last: last('2026-12-11T09:00:00Z') });
  assert.equal(due.go, true); assert.equal(due.reason, 'slot'); assert.match(due.msg, /for the 12:00 UTC slot/);
  const done = bell({ last: last('2026-12-11T12:00:40Z') });
  assert.equal(done.go, false); assert.equal(done.quiet, true); assert.equal(done.reason, 'slot-done');
  assert.equal(bell({ last: last(5, A) }).reason, 'nothing-new');
});

test('DEPLOY_SLOTS off turns the train off: every push deploys, as before, and schedules and the bell do nothing', () => {
  const v = push({ slots: 'off', last: last(0.1) });
  assert.equal(v.go, true); assert.equal(v.reason, 'off');
  for (const r of [sched({ slots: 'off' }), bell({ slots: 'off' })]) { assert.equal(r.go, false); assert.equal(r.quiet, true); }
});

test('a pull request labelled hotfix deploys at once', () => {
  const v = push({ hotfix: true, last: last(0.2) });
  assert.equal(v.go, true); assert.equal(v.reason, 'hotfix'); assert.match(v.msg, /labelled hotfix/);
});

test('[deploy now] in the commit message deploys at once, without asking GitHub', () => {
  for (const message of ['Merge pull request #2 from o/fix\n\nFix the map [deploy now]', 'x [Deploy Now]']) {
    const v = decide({ event: 'push', now: NOW, sha: A, message });
    assert.equal(v.go, true); assert.equal(v.reason, 'deploy-now');
  }
  assert.equal(decide({ event: 'schedule', now: NOW, sha: A, message: '[deploy now]' }), null, 'only for a push');
});

test('a push after the slot\'s deploy is held, green, with a notice that says when and how to go now', () => {
  const v = push({ last: last('2026-12-11T12:03:00Z') });
  assert.equal(v.go, false); assert.equal(v.reason, 'held'); assert.notEqual(v.quiet, true, 'held pushes are announced');
  assert.match(v.msg, /^Held for the release train: main goes live at the next slot, 18:00 UTC \(slots 00:00, 06:00, 12:00, 18:00 UTC;/);
  assert.match(v.msg, /bbbbbbb \(run #900\), went live at 12:03 UTC/);
  assert.match(v.msg, /Run workflow/); assert.match(v.msg, /gh workflow run deploy\.yml/); assert.match(v.msg, /hotfix label/); assert.match(v.msg, /\[deploy now\]/);
  const late = decide({ event: 'push', now: at('2026-12-11T19:00:00Z'), sha: A, message: 'm', hotfix: false, last: last('2026-12-11T18:01:00Z'), halfDone: null });
  assert.match(late.msg, /next slot, 00:00 UTC on 12 Dec/, 'tomorrow says the day');
  assert.match(push({ slots: '6', last: last('2026-12-11T06:30:00Z') }).msg, /next slot, 06:00 UTC on 12 Dec/);
});

test('the first push or check after a slot\'s time deploys, when nothing has gone live since that time', () => {
  for (const when of ['2026-12-11T11:59:00Z', '2026-12-11T06:00:00Z', '2026-12-10T20:00:00Z']) {
    const v = push({ last: last(when) });
    assert.equal(v.go, true, when); assert.equal(v.reason, 'slot'); assert.match(v.msg, /for the 12:00 UTC slot/);
  }
  assert.equal(push({ last: last('2026-12-11T12:00:00Z') }).go, false, 'a deploy at the slot\'s very time counts for it');
  assert.equal(push({ slots: '0,18', last: last('2026-12-11T01:00:00Z') }).go, false, 'slots of its own: 00:00 had its deploy');
  assert.equal(push({ last: last('2026-12-11T09:00:00Z'), checked: at('2026-12-11T11:58:00Z') }).go, true, 'a check in the slot before does not count');
});

test('a slot whose bell found nothing new has had its turn: what is merged later waits for the next slot', () => {
  /* 18 Dec 2026: 06:00 deployed fc7dd9d, the 12:00 bell found it still live, #1188 was merged at 14:44 and went live at once */
  const now = at('2026-12-18T14:45:06Z'), base = { event: 'push', now, sha: A, message: 'Merge pull request #1188 from o/chat-look', hotfix: false, halfDone: null, last: last('2026-12-18T06:03:00Z') };
  const v = decide({ ...base, checked: at('2026-12-18T12:00:25Z') });
  assert.equal(v.go, false); assert.equal(v.reason, 'held'); assert.notEqual(v.quiet, true, 'announced like any held push');
  assert.match(v.msg, /^Held for the release train: main goes live at the next slot, 18:00 UTC \(slots 00:00, 06:00, 12:00, 18:00 UTC; a bell or schedule run checked the 12:00 UTC slot at 12:00 UTC and found nothing new to deploy, and a slot has one turn; the last deploy, bbbbbbb \(run #900\), went live at 06:03 UTC\)\./);
  assert.match(v.msg, /gh workflow run deploy\.yml/);
  /* the bell was missed (no check since 12:00): the first merge still takes the slot, as a back-up */
  const missed = decide({ ...base, checked: at('2026-12-18T06:00:20Z') });
  assert.equal(missed.go, true); assert.equal(missed.reason, 'slot'); assert.match(missed.msg, /for the 12:00 UTC slot/);
  assert.equal(decide({ ...base }).go, true, 'no check found at all: the same');
  /* a back-up cron later in the slot does not deploy it either, and says so quietly */
  const cron = decide({ ...base, event: 'schedule', checked: at('2026-12-18T12:00:25Z') });
  assert.equal(cron.go, false); assert.equal(cron.quiet, true); assert.equal(cron.reason, 'slot-done'); assert.match(cron.msg, /has had its turn/);
  assert.equal(decide({ ...base, event: 'workflow_dispatch', bell: true, checked: at('2026-12-18T12:00:25Z') }).reason, 'slot-done');
  /* the ways to go at once still go */
  assert.equal(decide({ ...base, hotfix: true, checked: at('2026-12-18T12:00:25Z') }).reason, 'hotfix');
  assert.equal(decide({ ...base, message: 'x [deploy now]', checked: at('2026-12-18T12:00:25Z') }).reason, 'deploy-now');
  assert.equal(decide({ ...base, event: 'workflow_dispatch', checked: at('2026-12-18T12:00:25Z') }).reason, 'dispatch');
  assert.equal(decide({ ...base, halfDone: { sha: C, run: 950 }, checked: at('2026-12-18T12:00:25Z') }).reason, 'half-done');
  /* at the next slot the bell takes it */
  const six = decide({ ...base, event: 'workflow_dispatch', bell: true, now: at('2026-12-18T18:00:07Z'), checked: at('2026-12-18T12:00:25Z') });
  assert.equal(six.go, true); assert.equal(six.reason, 'slot'); assert.match(six.msg, /for the 18:00 UTC slot/);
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

test('a scheduled run with nothing new holds quietly; with held merges it deploys once per slot', () => {
  const same = sched({ last: last(10, A) });
  assert.equal(same.go, false); assert.equal(same.quiet, true); assert.equal(same.reason, 'nothing-new');
  const done = sched({ last: last('2026-12-11T12:05:00Z') });
  assert.equal(done.go, false); assert.equal(done.quiet, true); assert.equal(done.reason, 'slot-done');
  const v = sched({ last: last('2026-12-11T10:00:00Z') });
  assert.equal(v.go, true); assert.equal(v.reason, 'slot');
  assert.equal(sched({ last: null }).go, true, 'no deploy found: it deploys');
});

test('the bell starts Deploy on main with bell = true, and throws when GitHub does not take it', async () => {
  assert.equal(BELL_SCHEDULE, '0 0,6,12,18 * * *', 'the same slots as the train');
  const seen = [];
  const ok = async (url, o) => { seen.push({ url, o }); return { status: 204 }; };
  assert.equal(await ringBell({ token: 't', fetchImpl: ok }), true);
  assert.equal(seen[0].url, 'https://api.github.com/repos/simmeh024/edictumgame/actions/workflows/deploy.yml/dispatches');
  assert.equal(seen[0].o.method, 'POST'); assert.equal(seen[0].o.headers.authorization, 'Bearer t');
  assert.deepEqual(JSON.parse(seen[0].o.body), { ref: 'main', inputs: { bell: 'true' } });
  await assert.rejects(ringBell({ token: 't', fetchImpl: async () => ({ status: 403 }) }), /403/);
  await assert.rejects(ringBell({ token: '', fetchImpl: ok }), /empty/);
  const fns = readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8');
  assert.match(fns, /export \{ trainBell \} from '\.\/train-bell\.js';/);
  const src = readFileSync(new URL('../functions/train-bell.js', import.meta.url), 'utf8');
  assert.match(src, /BELL_ON \? defineSecret\('GITHUB_TRAIN_TOKEN'\) : null/, 'the secret is asked for only where the bell is on');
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
  assert.equal(clock(NOW, NOW), '14:30 UTC');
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
const run = (id, sha, conclusion = 'success', event = 'push') => ({ id, run_number: id, head_sha: sha, conclusion, event, html_url: 'h' + id, updated_at: '2026-12-11T09:00:00Z' });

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
  assert.deepEqual(await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: broke.fetchImpl, wait: 1 }), { last: null, halfDone: null, looked: 1, checked: 0 }, 'a build that failed deployed nothing');
  const many = github({ runs: Array.from({ length: 60 }, (_, i) => run(100 - i, A)) });
  assert.equal((await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: many.fetchImpl, wait: 1, limit: 30 })).looked, 30, 'it looks at no more than the limit');
});

test('checked: the newest bell or schedule run since the last deploy that the train held', async () => {
  const look = t => [step('Check out', 'success'), step(TRAIN_STEP, 'success', t), step(AFTER_TRAIN_STEP, 'skipped'), step('Deploy the referee', 'skipped'), step(HOSTING_STEP, 'skipped')];
  const ran = [step(TRAIN_STEP, 'success', '2026-12-11T13:00:10Z'), step(AFTER_TRAIN_STEP, 'success'), step('Build public/', 'failure'), step('Deploy the referee', 'skipped'), step(HOSTING_STEP, 'skipped')];
  const g = github({
    runs: [run(9, A, 'success', 'push'), run(8, A, 'failure', 'workflow_dispatch'), run(7, A, 'success', 'schedule'), run(6, A, 'success', 'workflow_dispatch'), run(5, B, 'success', 'workflow_dispatch'), run(4, B)],
    jobs: { 9: look('2026-12-11T14:00:05Z'), 8: ran, 7: look('2026-12-11T12:17:30Z'), 6: look('2026-12-11T12:00:20Z'), 5: look('2026-12-11T06:00:20Z'), 4: deployed('2026-12-11T05:00:00Z') } });
  const r = await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: g.fetchImpl, wait: 1 });
  assert.equal(r.checked, at('2026-12-11T12:17:30Z'), 'the newest held bell or cron; not a held push, not a Run workflow that went');
  assert.equal(r.last.sha, B);
  const none = github({ runs: [run(3, A, 'success', 'push'), run(2, B, 'success', 'schedule')], jobs: { 3: look('2026-12-11T14:00:05Z'), 2: deployed('2026-12-11T12:04:00Z') } });
  assert.equal((await lastDeploy({ repo: 'o/r', token: 't', fetchImpl: none.fetchImpl, wait: 1 })).checked, 0, 'a cron that deployed is the last deploy, not a check');
  /* and train() uses it: the 14:30 push waits for 18:00 */
  const v = await train({ event: 'push', sha: A, repo: 'o/r', token: 't', message: 'm', now: NOW, wait: 1, fetchImpl: github({ runs: [run(6, B, 'success', 'workflow_dispatch'), run(4, B)], jobs: { 6: look('2026-12-11T12:00:20Z'), 4: deployed('2026-12-11T06:03:00Z') }, prs: [] }).fetchImpl });
  assert.equal(v.reason, 'held'); assert.match(v.msg, /checked the 12:00 UTC slot at 12:00 UTC and found nothing new/);
});

test('train asks GitHub only as far as it must, and fails open', async () => {
  const facts = { event: 'push', sha: A, repo: 'o/r', token: 't', message: 'm', now: NOW, wait: 1 };
  const hot = github({ runs: [], prs: [{ merge_commit_sha: A, merged_at: 'x', labels: [{ name: 'Hotfix' }] }] });
  assert.equal((await train({ ...facts, fetchImpl: hot.fetchImpl })).reason, 'hotfix');
  assert.equal(hot.urls.length, 1); assert.equal(hot.urls[0], `https://api.github.com/repos/o/r/commits/${A}/pulls?per_page=100`);
  const held = github({ runs: [run(1, B)], jobs: { 1: deployed('2026-12-11T12:10:00Z') }, prs: [{ merge_commit_sha: A, labels: [{ name: 'bug' }] }] });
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
  assert.match(steps[t].b, /\n {10}DEPLOY_SLOTS: \$\{\{ vars\.DEPLOY_SLOTS \}\}\n/);
  assert.match(steps[t].b, /\n {10}TRAIN_BELL: \$\{\{ inputs\.bell \}\}\n/);
  assert.equal(steps[t].name, TRAIN_STEP, 'the step the train looks for in held runs is still called that');
  const after = steps.slice(t + 1);
  assert.equal(after[0].name, AFTER_TRAIN_STEP, 'the first step behind the train\'s go, skipped in a held run');
  for (const s of after) assert.match(s.b, /\n {8}if: (always\(\) && )?steps\.settings\.outputs\.ready == 'true' && steps\.newest\.outputs\.go == 'true' && steps\.train\.outputs\.go == 'true'\n/, `${s.name} waits for the train`);
  /* only the bug desk's train runs after a failed deploy (always()), last, and never fails the run (bug desk, part 4) */
  assert.deepEqual(after.filter(s => /if: always\(\)/.test(s.b)).map(s => s.name), ["Move the bug desk's tickets on the train"]);
  assert.equal(after[after.length - 1].name, "Move the bug desk's tickets on the train");
  assert.match(after[after.length - 1].b, /\n {8}continue-on-error: true\n/);
  assert.match(after[after.length - 1].b, /\n {10}OUTCOME: \$\{\{ job\.status \}\}\n/);
  const names = after.map(s => s.name);
  for (const n of DEPLOY_STEPS) assert.ok(names.includes(n), `${n}: the step the train looks for is still called that`);
  assert.deepEqual(names.filter(n => DEPLOY_STEPS.includes(n)), DEPLOY_STEPS, 'functions, then rules, then Hosting, all behind the one train');
  assert.match(wf, /\non:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:\n/);
  assert.match(wf, /\n {2}schedule:\n {4}- cron: '4 0,6,12,18 \* \* \*'\n {4}- cron: '34 0,6,12,18 \* \* \*'\n/, 'back-up crons at the slots');
  assert.match(wf, /\n {2}workflow_dispatch:\n {4}inputs:\n {6}bell:\n[^]*?type: boolean\n {8}default: false\n/, 'the bell\'s input');
  assert.match(wf, /printf 'EDICTUM_TRAIN_BELL=true\\n' >> "functions\/\.env\.\$PROJECT_ID"/, 'the bell only where TRAIN_BELL is on');
  assert.match(wf, /\npermissions:\n {2}contents: read\n {2}actions: read\b[^\n]*\n {2}pull-requests: read\b/);
  assert.match(wf, /\nconcurrency:\n {2}group: deploy-live\n {2}cancel-in-progress: false\n/);
});

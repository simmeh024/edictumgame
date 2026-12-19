// Deployment Operations (docs/deploy-ops.md, 12 Dec 2026): the admin portal's view of the release train. Here:
//   - the shared rules (functions/deploy-ops.js): the Deploy job's step names as deploy.yml has them, a run's steps read as
//     stages and an outcome, what a change touches, why a train left, the state of a pull request, the health, the
//     figures (never nought for what is not known);
//   - the watcher (scripts/deploy-ops.mjs) against a GitHub that answers from a script: the numbering, a held run, a
//     train under way, a half-done train and its alert (once), a re-run, a site serving another build, a history read
//     in several looks, a look that finds nothing new writing nothing, two looks at once;
//   - the controls (functions/deploy-ops-admin.js) against a GitHub and a Firestore in memory;
//   - the page (game/parts/js/2026-12-12-deploy-ops.js) drawn from the watcher's own records.
//   node --test test/deploy-ops.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as D from '../functions/deploy-ops.js';
import { syncOnce, ghClient, memoryStore, P, rowOf, discordLine } from '../scripts/deploy-ops.mjs';
import { deployOpsAdmin, DEPART_GAP } from '../functions/deploy-ops-admin.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const at = s => Date.parse(s), iso = t => new Date(t).toISOString();
const REPO_URL = 'https://github.com/simmeh024/edictumgame';

/* ───────── the shared rules ───────── */

test('every step the watcher reads is a step of the Deploy job, by the same name', () => {
  const names = [...read('.github/workflows/deploy.yml').matchAll(/^\s*- name: (.+)$/gm)].map(m => m[1].trim().replace(/^(['"])(.*)\1$/, '$2'));
  for (const [k, name] of Object.entries(D.STEP)) assert.ok(names.includes(name), `deploy.yml has no step "${name}" (${k}): rename it in functions/deploy-ops.js STEP too`);
  /* the deploy steps come in the order the train deploys the parts */
  const at3 = D.PARTS.map(([k]) => names.indexOf(D.STEP[k]));
  assert.deepEqual(at3, [...at3].sort((a, b) => a - b), 'functions, rules, then Hosting');
  assert.ok(names.indexOf(D.STEP.train) < names.indexOf(D.STEP.node), 'the train check before the build');
});

test('what a change touches, by its files', () => {
  const c = D.componentOf;
  assert.equal(c('functions/admin.js'), 'functions');
  assert.equal(c('firestore.rules'), 'rules');
  assert.equal(c('firestore.indexes.json'), 'indexes');
  assert.equal(c('firestore.forbidden.rules'), 'reach');
  assert.equal(c('game/parts/js/2026-12-12-deploy-ops.js'), 'hosting');
  assert.equal(c('src/img/flag.png'), 'assets');
  assert.equal(c('.github/workflows/deploy.yml'), 'pipeline');
  assert.equal(c('jobs/stats/alerts.mjs'), 'pipeline');
  assert.equal(c('test/deploy-ops.test.mjs'), 'none');
  assert.equal(c('docs/deploy-ops.md'), 'none');
  const bits = D.scopeBits([{ filename: 'functions/a.js' }, { filename: 'game/parts/css/x.css' }, 'README.md']);
  assert.deepEqual(D.scopeKeys(bits), ['hosting', 'functions', 'none']);
  assert.equal(D.scopeBits([]), 0);
});

/* a Deploy job's steps as GitHub records them: done up to `upTo`, then failing at `fail`, or running at `running` */
const ORDER = ['settings', 'checkout', 'newest', 'train', 'node', 'install', 'build', 'reach', 'fn', 'rules', 'host', 'desk'];
function jobOf(id, t0, { held = false, fail = '', running = '', cancel = '' } = {}) {
  let t = t0, after = '';
  const steps = ORDER.map(k => {
    const s = { name: D.STEP[k] };
    if (after === 'stop') return { ...s, status: 'completed', conclusion: 'skipped', started_at: iso(t), completed_at: iso(t) };
    if (after === 'wait') return { ...s, status: 'queued', conclusion: null, started_at: null, completed_at: null };
    if (held && ORDER.indexOf(k) > ORDER.indexOf('train')) return { ...s, status: 'completed', conclusion: 'skipped', started_at: iso(t), completed_at: iso(t) };
    const a = t; t += k === 'build' ? 60e3 : k === 'fn' ? 80e3 : 5e3;
    if (running === k) { after = 'wait'; return { ...s, status: 'in_progress', conclusion: null, started_at: iso(a), completed_at: null }; }
    if (fail === k || cancel === k) { after = 'stop'; return { ...s, status: 'completed', conclusion: fail === k ? 'failure' : 'cancelled', started_at: iso(a), completed_at: iso(t) }; }
    return { ...s, status: 'completed', conclusion: 'success', started_at: iso(a), completed_at: iso(t) };
  });
  return { id, name: 'Deploy', status: running ? 'in_progress' : 'completed', conclusion: running ? null : fail ? 'failure' : cancel ? 'cancelled' : 'success', steps };
}

test('a run\'s steps: did it leave, where is it, how did it end', () => {
  const t0 = at('2026-12-11T18:00:00Z'), S = j => D.stepsOf([j]);
  const held = S(jobOf(1, t0, { held: true }));
  assert.equal(D.wentOf(held, true), false, 'held by the train');
  const ok = S(jobOf(2, t0));
  assert.equal(D.wentOf(ok, true), true);
  assert.deepEqual(D.outcomeOf(ok, 'success'), { st: 'arrived', modified: 'yes', fail: null });
  assert.deepEqual(Object.keys(D.stageTimes(ok)), ['depart', 'build', 'check', 'deploy']);
  assert.ok(Object.values(D.partsOf(ok)).every(p => p.st === 'ok'));
  /* still deciding: the train check is running */
  const deciding = S(jobOf(3, t0, { running: 'train' }));
  assert.equal(D.wentOf(deciding, false), null);
  assert.deepEqual(D.whereOf(deciding), { stage: 'depart', step: 'train' });
  /* under way, deploying the functions */
  const going = S(jobOf(4, t0, { running: 'fn' }));
  assert.equal(D.wentOf(going, false), true);
  assert.deepEqual(D.whereOf(going), { stage: 'deploy', step: 'fn' });
  assert.equal(D.partsOf(going).functions.st, 'running');
  assert.equal(D.partsOf(going).hosting.st, 'waiting');
  /* failed in the build: nothing of production touched */
  assert.deepEqual(D.outcomeOf(S(jobOf(5, t0, { fail: 'build' })), 'failure'), { st: 'failed', modified: 'no', fail: { stage: 'build', step: 'build' } });
  assert.deepEqual(D.outcomeOf(S(jobOf(5, t0, { fail: 'reach' })), 'failure').fail, { stage: 'check', step: 'reach' });
  /* the functions went out, Hosting failed: partial, and the page may be behind the functions */
  const half = D.outcomeOf(S(jobOf(6, t0, { fail: 'host' })), 'failure');
  assert.deepEqual(half, { st: 'partial', modified: 'yes', fail: { stage: 'deploy', step: 'host' } });
  /* the functions deploy failed part-way: possibly changed */
  assert.equal(D.outcomeOf(S(jobOf(7, t0, { fail: 'fn' })), 'failure').modified, 'maybe');
  /* cancelled while building */
  assert.deepEqual(D.outcomeOf(S(jobOf(8, t0, { cancel: 'build' })), 'cancelled'), { st: 'cancelled', modified: 'no', fail: { stage: 'build', step: 'build' } });
});

test('why a train left', () => {
  const k = o => D.kindOf({ created: at('2026-12-12T12:00:40Z'), ...o });
  assert.equal(k({ event: 'workflow_dispatch' }), 'bell', 'Run workflow in the slot\'s first minutes: the bell');
  assert.equal(k({ event: 'workflow_dispatch', created: at('2026-12-12T12:07:00Z') }), 'hand');
  assert.equal(k({ event: 'workflow_dispatch', created: at('2026-12-12T09:30:00Z') }), 'hand');
  assert.equal(k({ event: 'schedule' }), 'cron');
  assert.equal(k({ event: 'push', message: 'Merge pull request #9 from a/b\n\nFix it [Deploy Now]' }), 'now');
  assert.equal(k({ event: 'push', hotfix: true }), 'hotfix');
  assert.equal(k({ event: 'push' }), 'slot', 'the first merge after a slot');
  assert.equal(k({ event: 'push', attempt: 2 }), 'retry');
  assert.equal(k({ event: 'push', created: at('2026-12-01T10:00:00Z') }), 'merge', 'before the train every merge deployed');
  for (const x of D.PLANNED) assert.ok(D.KIND[x]);
});

test('the pull requests a train carried, from merge and squash commits', () => {
  const cm = (msg, date = '2026-12-11T10:00:00Z', login = 'simmeh024') => ({ commit: { message: msg, committer: { date } }, author: { login } });
  const L = D.prsOfCommits([
    cm('Merge pull request #12 from simmeh024/b12\n\nThe twelfth'),
    cm('Some work on a branch'),
    cm('A squashed change (#14)'),
    cm('Merge pull request #12 from simmeh024/b12\n\nThe twelfth again'),
    cm('Merge branch main into b13'),
  ]);
  assert.deepEqual(L.map(p => [p.n, p.ti]), [[12, 'The twelfth'], [14, 'A squashed change']]);
  assert.equal(L[0].by, 'simmeh024');
  assert.deepEqual(D.prsOfCommits(null), []);
});

test('an open pull request: awaiting checks, blocked or ready', () => {
  const run = (name, status, conclusion, started = '2026-12-12T10:00:00Z') => ({ name, status, conclusion, started_at: started });
  assert.equal(D.ciOf([]).st, 'none');
  assert.equal(D.ciOf([run('a', 'in_progress', null), run('b', 'completed', 'success')]).st, 'pending');
  const failed = D.ciOf([run('a', 'completed', 'failure'), run('b', 'completed', 'success')]);
  assert.deepEqual([failed.st, failed.bad, failed.fails], ['failure', 1, ['a']]);
  /* a check run again counts by its newest run */
  assert.equal(D.ciOf([run('a', 'completed', 'failure', '2026-12-12T10:00:00Z'), run('a', 'completed', 'success', '2026-12-12T11:00:00Z')]).st, 'success');
  const ok = D.ciOf([run('a', 'completed', 'success'), run('b', 'completed', 'skipped')]);
  assert.equal(ok.st, 'success');
  assert.equal(D.openStateOf({ draft: true, ci: ok, mergeable: 'clean' }).st, 'blocked');
  assert.deepEqual(D.openStateOf({ draft: false, ci: ok, mergeable: 'dirty' }), { st: 'blocked', why: 'conflicts with main' });
  assert.equal(D.openStateOf({ draft: false, ci: failed, mergeable: 'clean' }).st, 'blocked');
  assert.equal(D.openStateOf({ draft: false, ci: D.ciOf([run('a', 'queued', null)]), mergeable: 'clean' }).st, 'checks');
  assert.equal(D.openStateOf({ draft: false, ci: ok, mergeable: 'blocked' }).st, 'checks');
  assert.deepEqual(D.openStateOf({ draft: false, ci: ok, mergeable: 'clean' }), { st: 'ready', why: '' });
});

test('the health, most urgent first', () => {
  const now = at('2026-12-12T12:30:00Z'), H = o => D.healthOf({ wf: 'active', now, ...o }).st;
  assert.equal(H({ wf: 'disabled_manually', active: { e: 'EDR-0009' } }), 'suspended');
  assert.equal(H({ active: { e: 'EDR-0009' }, last: { s: 'failed' } }), 'deploying');
  assert.equal(H({ last: { s: 'failed', e: 'EDR-0008' } }), 'failed');
  assert.equal(H({ last: { s: 'partial' } }), 'partial');
  assert.equal(H({ last: { s: 'cancelled' } }), 'partial');
  assert.equal(H({ last: { s: 'arrived' }, ver: { ok: false, c: 'b'.repeat(40), since: now - 5 * D.MIN } }), 'ok', 'a few minutes for Hosting\'s cache');
  assert.equal(H({ last: { s: 'arrived' }, ver: { ok: false, c: 'b'.repeat(40), since: now - 11 * D.MIN } }), 'mismatch');
  /* the 12:00 train has not left half an hour later, with a pull request waiting */
  assert.equal(H({ last: { s: 'arrived' }, board: [{ n: 1 }], lastDepart: at('2026-12-12T06:00:30Z') }), 'late');
  assert.equal(H({ last: { s: 'arrived' }, board: [{ n: 1 }], lastDepart: at('2026-12-12T12:00:30Z') }), 'ok');
  assert.equal(H({ last: { s: 'arrived' }, board: [], lastDepart: 0 }), 'ok', 'nothing waiting: nothing late');
  /* no bell or schedule checked the 12:00 slot; what is merged later in it has twenty minutes from its own merge */
  const L = (...m) => H({ last: { s: 'arrived' }, board: m.map((t, i) => ({ n: i + 1, m: at(t) })), lastDepart: at('2026-12-12T06:00:30Z') });
  assert.equal(L('2026-12-12T12:29:40Z'), 'ok', 'merged twenty seconds ago: its own Deploy run is only starting');
  assert.equal(L('2026-12-12T12:09:00Z'), 'late', 'merged 21 minutes ago and still no departure');
  assert.equal(L('2026-12-12T11:00:00Z'), 'late', 'it was waiting at 12:00: the bell was missed');
  assert.equal(L('2026-12-12T11:00:00Z', '2026-12-12T12:29:40Z'), 'late', 'the one waiting longest counts');
  /* the bell checked 12:00 and found nothing new: what was merged after it waits for 18:00, which is not late */
  const C = (checked, ...m) => H({ last: { s: 'arrived' }, board: m.map((t, i) => ({ n: i + 1, m: at(t) })), lastDepart: at('2026-12-12T06:00:30Z'), checked: at(checked) });
  assert.equal(C('2026-12-12T12:00:20Z', '2026-12-12T12:05:00Z'), 'ok', 'merged after the bell found nothing: waits for 18:00');
  assert.equal(C('2026-12-12T06:00:20Z', '2026-12-12T12:05:00Z'), 'late', 'a check in the slot before does not count');
});

test('the figures: what is not known is not nought', () => {
  const now = at('2026-12-12T20:00:00Z');
  const row = (n, d, more = {}) => rowOf({ id: 'r' + n, e: D.edrOf(n), n, s: 'arrived', k: 'slot', q: d - 5e3, d, a: d + 150e3, z: d + 152e3, h: String(n).repeat(40).slice(0, 40), ht: d - 60e3,
    prs: [{ n: 100 + n, ti: 'PR ' + n, o: d - 3600e3, m: d - 600e3 }], c: 1, m: 'yes', stages: { build: { a: d, b: d + 60e3 }, check: { a: d + 60e3, b: d + 61e3 } },
    parts: { functions: { st: 'ok', a: d + 61e3, b: d + 140e3 }, rules: { st: 'ok', a: d + 140e3, b: d + 145e3 }, hosting: { st: 'ok', a: d + 145e3, b: d + 150e3 } }, ...more });
  const none = D.periodOf([], now, 7);
  assert.deepEqual([none.trains, none.rate, none.dur, none.wait, none.perTrain, none.covered], [0, null, null, null, null, 0]);
  assert.deepEqual(none.dora, { freq: null, lead: null, cfr: null, recovery: null, rework: null });

  const d0 = at('2026-12-12T06:00:30Z');
  const rows = [
    row(5, at('2026-12-12T18:00:30Z'), { k: 'hotfix', prs: [{ n: 105, ti: 'Fix', o: at('2026-12-12T17:00:00Z'), m: at('2026-12-12T17:50:00Z') }] }),
    row(4, at('2026-12-12T12:10:00Z'), { s: 'failed', a: 0, z: at('2026-12-12T12:12:00Z'), m: 'no', fail: { stage: 'build', step: 'build' } }),
    row(3, at('2026-12-12T12:00:30Z'), { k: 'bell', prs: [{ n: 103, ti: 'A', o: at('2026-12-12T08:00:00Z'), m: at('2026-12-12T09:00:00Z') }, { n: 104, ti: 'B', o: at('2026-12-12T10:00:00Z'), m: at('2026-12-12T11:00:00Z') }] }),
    row(2, d0, { k: 'bell' }),
  ].sort((a, b) => b.n - a.n);
  const p = D.periodOf(rows, now, 1);
  assert.equal(p.trains, 4); assert.equal(p.ok, 3); assert.equal(p.failed, 1); assert.equal(p.rate, 0.75);
  assert.equal(p.dur, 150, 'departure to arrival, seconds');
  assert.equal(p.prs, 4); assert.equal(p.perTrain, 1.3);
  assert.equal(p.avoided, 1, 'the 12:00 train carried two: one deploy saved');
  assert.equal(p.covered, 0.6, 'the records began at 06:00:30: not a whole day');
  /* the 12:00 train was followed within a day by a hotfix train: a change that failed */
  assert.equal(p.dora.cfr, 2 / 3, 'EDR-0002 and EDR-0003 were each followed within 24 h by the hotfix train EDR-0005');
  assert.equal(p.dora.recovery, (at('2026-12-12T18:00:30Z') + 150e3 - at('2026-12-12T12:12:00Z')) / 1e3, 'failure end to the next arrival');
  assert.equal(p.dora.rework, 1 / 3, 'one of three arrived outside the timetable');
  assert.ok(p.dora.lead > 0);
  const days = D.daysOf(rows, now, 3);
  assert.deepEqual(days.map(x => x.d), ['2026-12-10', '2026-12-11', '2026-12-12']);
  assert.deepEqual([days[0].n, days[0].dur, days[0].wait], [0, null, null], 'a day without trains has no averages');
  assert.equal(days[2].n, 4);
  const S = D.statsOf(rows, now);
  assert.deepEqual(Object.keys(S.periods), ['d1', 'd7', 'd30', 'd90']);
  assert.equal(S.days.length, 90);
  /* the expected time: three arrived since the train, at least */
  assert.equal(D.etaOf(rows.slice(0, 2)), null);
  assert.equal(D.etaOf(rows), 150e3);
});

test('what went wrong, from a failed job\'s log, and what to try', () => {
  const log = ['2026-12-11T23:05:01.1234567Z Deploying rules', '2026-12-11T23:05:02.1Z Error: Rules are too complex to compile', '2026-12-11T23:05:02.2Z     at x (y.js:1:1)',
    '2026-12-11T23:05:03.1Z ##[error]Process completed with exit code 1.', '2026-12-11T23:05:03.2Z ##[error]Deploy failed'].join('\n');
  const err = D.errorLines(log);
  assert.deepEqual(err, ['Error: Rules are too complex to compile', 'Deploy failed']);
  assert.match(D.hintsOf(err.join('\n'), { step: 'rules' })[0], /compile limit/);
  assert.match(D.hintsOf("Permission 'secretmanager.secrets.get' denied", {})[0], /TRAIN_BELL/);
  assert.deepEqual(D.hintsOf('', {}), []);
  /* the Firebase CLI's colours stripped */
  assert.deepEqual(D.errorLines('2026-12-11T16:06:00.1Z \x1b[1m\x1b[31mError:\x1b[39m\x1b[22m Request to secretmanager had HTTP Error: 403'), ['Error: Request to secretmanager had HTTP Error: 403']);
});

/* ───────── the watcher ───────── */

const SHA = n => String(n).padStart(2, '0').repeat(20);
/* a GitHub that answers from `world`, and counts what it was asked */
function fakeGitHub(world) {
  world.calls = [];
  return async url => {
    const u = new URL(url), p = u.pathname.replace('/repos/simmeh024/edictumgame', ''), q = u.searchParams;
    world.calls.push(p + u.search);
    let body, text = '', m;
    if (p === '/actions/workflows/deploy.yml') body = { state: world.wf || 'active' };
    else if (p === '/actions/workflows/deploy.yml/runs') { const page = +q.get('page') || 1; body = { workflow_runs: [...world.runs].sort((a, b) => b.run_number - a.run_number).slice((page - 1) * 100, page * 100) }; }
    else if (p === '/pulls' && q.get('state') === 'closed') body = (world.pulls || []).slice().sort((a, b) => Date.parse(b.merged_at || 0) - Date.parse(a.merged_at || 0));
    else if (p === '/pulls' && q.get('state') === 'open') body = world.open || [];
    else if ((m = /^\/compare\/(\w+)\.\.\.(\w+)$/.exec(p))) body = world.compare(m[1], m[2]);
    else if ((m = /^\/actions\/runs\/(\d+)\/attempts\/(\d+)\/jobs$/.exec(p))) body = { jobs: world.jobs[m[1] + ':' + m[2]] || [] };
    else if ((m = /^\/actions\/jobs\/(\d+)\/logs$/.exec(p))) text = (world.logs || {})[m[1]] || '';
    else if ((m = /^\/pulls\/(\d+)\/files$/.exec(p))) body = (world.files || {})[m[1]] || [];
    else if ((m = /^\/pulls\/(\d+)$/.exec(p))) body = { mergeable_state: (world.mg || {})[m[1]] || 'clean' };
    else if ((m = /^\/commits\/(\w+)\/check-runs$/.exec(p))) body = { check_runs: (world.checks || {})[m[1]] || [] };
    else return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}), text: async () => '' };
    return { ok: true, status: 200, headers: { get: k => k === 'x-ratelimit-remaining' ? String(world.left ?? 4000) : null }, json: async () => body, text: async () => text };
  };
}
const runOf = (id, n, created, { status = 'completed', conclusion = 'success', attempt = 1, event = 'push', sha, msg = '', ht = created - 60e3, dur = 170e3 } = {}) => ({
  id, run_number: n, run_attempt: attempt, status, conclusion: status === 'completed' ? conclusion : null, event, head_sha: sha,
  head_commit: { message: msg, timestamp: iso(ht) }, created_at: iso(created), run_started_at: iso(created + 1e3), updated_at: iso(created + dur),
  html_url: `${REPO_URL}/actions/runs/${id}`, triggering_actor: { login: 'simmeh024' }, actor: { login: 'simmeh024' } });
const prOfN = (n, merged, more = {}) => ({ number: n, title: 'Change ' + n, user: { login: 'simmeh024' }, labels: [], created_at: merged ? iso(at(merged) - 3600e3) : '2026-12-11T17:00:00Z', merged_at: merged,
  merge_commit_sha: SHA(n), base: { ref: 'main' }, head: { ref: 'b' + n, sha: 'f'.repeat(40) }, body: '', ...more });
const mergeCommit = (n, t) => ({ sha: SHA(n), commit: { message: `Merge pull request #${n} from simmeh024/b${n}\n\nChange ${n}`, committer: { date: iso(t) } }, author: { login: 'simmeh024' } });

/* the world: run 1001 before the train (PR #1), run 1002 held between slots (PR #2), run 1003 the 18:00 bell (PRs #2, #3),
   PR #4 merged after it and waiting, PR #5 open and green */
function world0() {
  const w = {
    wf: 'active',
    runs: [
      runOf(1001, 1, at('2026-12-10T10:00:00Z'), { sha: SHA(1), msg: 'Merge pull request #1 from simmeh024/b1\n\nChange 1' }),
      runOf(1002, 2, at('2026-12-11T16:10:00Z'), { sha: SHA(2), msg: 'Merge pull request #2 from simmeh024/b2\n\nChange 2', dur: 25e3 }),
      runOf(1003, 3, at('2026-12-11T18:00:30Z'), { event: 'workflow_dispatch', sha: SHA(3), ht: at('2026-12-11T17:30:00Z'), msg: 'Merge pull request #3 from simmeh024/b3\n\nChange 3' }),
    ],
    pulls: [prOfN(1, '2026-12-10T09:59:00Z'), prOfN(2, '2026-12-11T16:09:50Z'), prOfN(3, '2026-12-11T17:30:00Z'), prOfN(4, '2026-12-11T18:05:00Z', { labels: [{ name: 'Hotfix' }] })],
    open: [{ ...prOfN(5, null), merged_at: null, created_at: '2026-12-11T17:00:00Z', updated_at: '2026-12-11T18:06:00Z', draft: false, auto_merge: null, head: { ref: 'b5', sha: 'e'.repeat(40) } }],
    checks: { ['e'.repeat(40)]: [{ name: 'Test the game end to end', status: 'completed', conclusion: 'success', started_at: '2026-12-11T17:10:00Z' }] },
    files: { 4: [{ filename: 'functions/admin.js' }], 5: [{ filename: 'docs/x.md' }] },
    jobs: { '1001:1': [jobOf(1, at('2026-12-10T10:00:05Z'))], '1003:1': [jobOf(3, at('2026-12-11T18:00:35Z'))] },
    compare: (base, head) => ({ total_commits: 2, commits: [mergeCommit(2, at('2026-12-11T16:09:50Z')), mergeCommit(3, at('2026-12-11T17:30:00Z'))].filter(() => base === SHA(1) && head === SHA(3)),
      files: [{ filename: 'functions/train-bell.js' }, { filename: 'game/parts/js/x.js' }] }),
  };
  return w;
}
const look = async (w, store, now, more = {}) => syncOnce({ gh: ghClient({ fetchImpl: fakeGitHub(w) }), store, now, fetchVersion: async () => ({ c: w.live || SHA(3), b: 'build1' }), budget: 200, ...more });

test('the watcher: trains numbered as they left, a held run left out, what waits and what is open', async () => {
  const w = world0(), store = memoryStore(), now = at('2026-12-11T18:10:00Z');
  const r = await look(w, store, now);
  assert.equal(r.bf, true, 'the whole history read in one look');
  const idx = store.m.get(P.index).rows;
  assert.deepEqual(idx.map(x => [x.e, x.i, x.s, x.k]), [['EDR-0002', 'r1003', 'arrived', 'bell'], ['EDR-0001', 'r1001', 'arrived', 'merge']]);
  assert.ok(!w.calls.some(c => c.startsWith('/actions/runs/1002/')), 'a quick green run since the train is held: its jobs are not even asked for');
  const m = store.m.get(P.train('r1003'));
  assert.deepEqual(m.prs.map(p => p.n), [2, 3]);
  assert.equal(m.b, SHA(1)); assert.equal(m.be, 'EDR-0001');
  assert.deepEqual(D.scopeKeys(m.c), ['hosting', 'functions']);
  assert.equal(m.ver.ok, true, 'the live site serves its commit');
  assert.deepEqual(idx[0].pt, ['Change 2', 'Change 3']);
  const L = store.m.get(P.live);
  assert.deepEqual([L.live.e, L.lkg.e, L.ver.ok, L.health.st], ['EDR-0002', 'EDR-0002', true, 'ok']);
  assert.equal(L.board.e, 'EDR-0003', 'the train boarding is the next number');
  assert.deepEqual(L.board.prs.map(p => [p.n, p.st, p.c]), [[4, 'boarded', D.COMP_BIT.functions]]);
  assert.deepEqual(L.open.map(p => [p.n, p.st]), [[5, 'ready']]);
  assert.equal(L.next, at('2026-12-12T00:00:00Z'));
  assert.ok(L.feed.some(f => /EDR-0002 arrived/.test(f.x)));
  assert.equal(store.m.get(P.stats).periods.d1.trains, 1);
  /* every record fits Firestore: no array directly in an array, nothing undefined */
  const nested = (v, path) => { if (Array.isArray(v)) for (const x of v) { assert.ok(!Array.isArray(x), path + ': an array in an array'); nested(x, path); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { assert.notEqual(x, undefined, path + '.' + k); nested(x, path + '.' + k); } };
  for (const [k, v] of store.m) nested(v, k);

  /* the same look again: nothing new, nothing written */
  const r2 = await look(w, store, now + 60e3);
  assert.equal(r2.wrote, 0);
});

test('the watcher: a train under way, stopped half-way (one alert), then re-run to arrival', async () => {
  const w = world0(), store = memoryStore(), t = at('2026-12-11T18:20:00Z'), posted = [];
  await look(w, store, at('2026-12-11T18:10:00Z'));
  /* 18:20, Run workflow by hand: deploying the functions */
  w.runs.push(runOf(1004, 4, t, { event: 'workflow_dispatch', status: 'in_progress', sha: SHA(4), ht: at('2026-12-11T18:05:00Z'), msg: 'Merge pull request #4 from simmeh024/b4\n\nChange 4' }));
  w.jobs['1004:1'] = [jobOf(4, t + 5e3, { running: 'fn' })];
  w.compare = (base, head) => ({ total_commits: 1, commits: base === SHA(3) && head === SHA(4) ? [mergeCommit(4, at('2026-12-11T18:05:00Z'))] : [], files: [{ filename: 'functions/admin.js' }] });
  let r = await look(w, store, t + 120e3);
  assert.equal(r.active, true);
  let L = store.m.get(P.live);
  assert.deepEqual([L.active.e, L.active.stage, L.active.step, L.active.k, L.health.st], ['EDR-0003', 'deploy', 'fn', 'hand', 'deploying']);
  assert.deepEqual(L.board.prs.map(p => [p.n, p.st, p.e]), [[4, 'deploying', 'EDR-0003']]);
  assert.equal(L.active.eta, null, 'two trains since the train began: too few to say');
  assert.equal(store.m.get(P.index).rows[0].s, 'running');

  /* Hosting fails after the functions and the rules went out */
  Object.assign(w.runs[3], { status: 'completed', conclusion: 'failure', updated_at: iso(t + 200e3) });
  w.jobs['1004:1'] = [{ ...jobOf(4, t + 5e3, { fail: 'host' }), id: 44 }];
  w.logs = { 44: '2026-12-11T18:23:00.0Z Error: HTTP Error: 503, The service is currently unavailable.\n2026-12-11T18:23:00.1Z ##[error]Process completed with exit code 2.' };
  r = await look(w, store, t + 240e3, { post: async a => posted.push(...a) });
  L = store.m.get(P.live);
  assert.deepEqual([L.health.st, L.inc.kind, L.inc.e, L.inc.modified, L.inc.stage], ['partial', 'partial', 'EDR-0003', 'yes', 'deploy']);
  assert.deepEqual(L.inc.err, ['Error: HTTP Error: 503, The service is currently unavailable.']);
  assert.match(L.inc.hints.join(' '), /hiccup/);
  assert.equal(L.inc.parts.hosting.st, 'failed'); assert.equal(L.inc.parts.functions.st, 'ok');
  assert.equal(L.inc.prod.e, 'EDR-0002', 'what is live: the last train that arrived');
  assert.equal(r.filed, 1);
  const alert = store.m.get('adminAlerts/deploy~r1004~partial');
  assert.deepEqual([alert.k, alert.lvl, alert.seen], ['deploy', 'alert', false]);
  assert.match(alert.ti, /EDR-0003 stopped half-way at Deploying/);
  assert.equal(posted.length, 1);
  assert.match(discordLine(posted, 'https://edictumgame.com'), /EDR-0003[\s\S]*#admin-deploy/);
  /* a second look files nothing again */
  r = await look(w, store, t + 300e3, { post: async a => posted.push(...a) });
  assert.equal(r.filed, 0); assert.equal(posted.length, 1);

  /* re-run: attempt 2 arrives; the same train, the same number */
  Object.assign(w.runs[3], { run_attempt: 2, status: 'completed', conclusion: 'success', created_at: iso(t + 600e3), updated_at: iso(t + 780e3) });
  w.jobs['1004:2'] = [jobOf(4, t + 605e3)];
  w.live = SHA(4);
  await look(w, store, t + 800e3);
  const idx = store.m.get(P.index).rows;
  assert.deepEqual(idx.map(x => x.e), ['EDR-0003', 'EDR-0002', 'EDR-0001'], 'no new number for a re-run');
  assert.deepEqual([idx[0].s, idx[0].k, idx[0].t], ['arrived', 'retry', 2]);
  const m = store.m.get(P.train('r1004'));
  assert.deepEqual(m.att.map(a => [a.a, a.s]), [[1, 'partial'], [2, 'arrived']]);
  L = store.m.get(P.live);
  assert.deepEqual([L.live.e, L.inc, L.health.st, L.board.prs.length], ['EDR-0003', null, 'ok', 0]);
  /* the 24-hour figures count the two departures of EDR-0003 as one train that arrived */
  assert.equal(store.m.get(P.stats).periods.d1.trains, 2);
});

test('the watcher: a live site that serves another build', async () => {
  const w = world0(), store = memoryStore(), t = at('2026-12-11T18:10:00Z');
  w.live = SHA(9);
  await look(w, store, t);
  let L = store.m.get(P.live);
  assert.deepEqual([L.ver.ok, L.health.st], [false, 'ok'], 'a few minutes for the cache first');
  await look(w, store, t + 11 * D.MIN);
  L = store.m.get(P.live);
  assert.deepEqual([L.health.st, L.inc.kind, L.inc.c], ['mismatch', 'mismatch', SHA(9)]);
  assert.ok(store.m.get('adminAlerts/deploy~r1003~ver'));
  assert.equal(store.m.get(P.index).rows[0].v, false);
  assert.equal(L.lkg.e, 'EDR-0001', 'the last known good is the newest that did not fail its check');
});

/* 18 Dec 2026: the 00:00 bell found everything live, a pull request was merged at 02:13:33, and the watcher looked twenty
   seconds later, before that merge's Deploy run had departed: it said the 00:00 train had not left. Since the same day
   such a merge waits for the next slot (scripts/release-train.mjs), so it is late only if that slot's train does not leave */
test('the watcher: a merge after a slot with nothing to deploy waits for the next slot, and is late only after it', async () => {
  const w = world0(), store = memoryStore(), merged = at('2026-12-12T02:13:33Z');
  w.pulls = [...w.pulls.filter(p => p.number !== 4), prOfN(6, iso(merged))];
  w.files[6] = [{ filename: 'functions/admin.js' }];
  w.runs.push(runOf(1004, 4, at('2026-12-12T00:00:05Z'), { event: 'workflow_dispatch', sha: SHA(3), ht: at('2026-12-11T17:30:00Z'), msg: 'Merge pull request #3 from simmeh024/b3\n\nChange 3', dur: 34e3 }));
  let r = await look(w, store, merged + 20e3), L = store.m.get(P.live);
  assert.deepEqual([L.health.st, L.inc, L.board.prs.map(p => p.n), r.filed], ['ok', null, [6], 0]);
  /* its own Deploy run held it: it waits for 06:00, which is not late */
  r = await look(w, store, merged + 3 * 3600e3); L = store.m.get(P.live);
  assert.deepEqual([L.health.st, L.inc, r.filed], ['ok', null, 0]);
  /* the 06:00 train did not leave: late, and one alert */
  r = await look(w, store, at('2026-12-12T06:21:00Z')); L = store.m.get(P.live);
  assert.deepEqual([L.health.st, L.inc.kind, L.inc.n, r.filed], ['late', 'late', 1, 1]);
  const alert = store.m.get('adminAlerts/deploy~late~2026-12-12T06');
  assert.equal(alert.ti, 'The 06:00 UTC train has not left');
  assert.equal(alert.x, '1 pull request waiting; check the trainBell function and the Deploy runs.');
});

test('the watcher: the history read in several looks numbers the trains as one look would', async () => {
  const whole = memoryStore(), bit = memoryStore(), now = at('2026-12-11T18:10:00Z');
  await look(world0(), whole, now);
  let r = await look(world0(), bit, now, { budget: 1 });
  assert.equal(r.bf, false);
  let L = bit.m.get(P.live);
  assert.equal(L.health.st, 'reading');
  assert.deepEqual([L.ver, L.inc, L.board.prs.length], [null, null, 0], 'no verdict on a history half read');
  for (let i = 0; i < 5 && !r.bf; i++) r = await look(world0(), bit, now + (i + 1) * 60e3, { budget: 1 });
  assert.equal(r.bf, true);
  const ids = s => s.m.get(P.index).rows.map(x => [x.e, x.i]);
  assert.deepEqual(ids(bit), ids(whole));
});

test('the watcher: two looks at once, the later one stands down', async () => {
  const store = memoryStore(), now = at('2026-12-11T18:10:00Z');
  const [a, b] = await Promise.allSettled([look(world0(), store, now), look(world0(), store, now)]);
  const failed = [a, b].filter(x => x.status === 'rejected');
  assert.equal(failed.length, 1);
  assert.equal(failed[0].reason.superseded, true);
  assert.equal(store.m.get(P.state).rev, 1);
});

/* ───────── the controls ───────── */

function memDb(init = {}) {
  const m = new Map(Object.entries(init)), audit = [];
  const snap = p => ({ exists: m.has(p), data: () => JSON.parse(JSON.stringify(m.get(p))), get: k => (m.get(p) || {})[k] });
  const merge = (p, v, o) => { const cur = o && o.merge ? m.get(p) || {} : {}; const out = { ...cur }; for (const [k, x] of Object.entries(v)) out[k] = x && typeof x === 'object' && !Array.isArray(x) && cur[k] && typeof cur[k] === 'object' && o && o.merge ? { ...cur[k], ...x } : x; m.set(p, out); };
  const doc = p => ({ get: async () => snap(p), set: async (v, o) => merge(p, v, o), path: p });
  return {
    m, audit, doc,
    collection: c => ({ doc: () => ({ set: async v => { audit.push(v); } }) }),
    runTransaction: async f => f({ get: async r => snap(r.path), set: (r, v, o) => merge(r.path, v, o) }),
  };
}
function ghFor(state) {
  state.sent = state.sent || [];
  return async (url, o = {}) => {
    const p = new URL(url).pathname.replace('/repos/simmeh024/edictumgame', ''), method = o.method || 'GET';
    state.sent.push(method + ' ' + p);
    if (state.fail) return { ok: false, status: state.fail, json: async () => ({}) };
    if (p === '/actions/workflows/deploy.yml') return { ok: true, status: 200, json: async () => ({ state: state.wf }) };
    if (p === '/actions/workflows/deploy.yml/runs') return { ok: true, status: 200, json: async () => ({ workflow_runs: state.runs || [] }) };
    if (/\/(enable|disable)$/.test(p)) { state.wf = p.endsWith('enable') ? 'active' : 'disabled_manually'; return { ok: true, status: 204, json: async () => null }; }
    if (p.endsWith('/dispatches')) return { ok: true, status: 204, json: async () => null };
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

test('the controls: depart, once; refused while a deploy runs; suspend and resume; each in the audit log', async () => {
  const db = memDb({ 'nations/admin1': { name: 'Ostmark' } }), gh = { wf: 'active' }, now = at('2026-12-12T13:00:00Z');
  const call = (d, t = now) => deployOpsAdmin(db, 'admin1', d, { token: 'tok', fetchImpl: ghFor(gh), now: t });
  assert.deepEqual(Object.keys(await deployOpsAdmin(db, 'admin1', { action: 'status' }, { token: '' })), ['controls', 'server']);
  await assert.rejects(deployOpsAdmin(db, 'admin1', { action: 'depart', confirm: 'depart' }, { token: '' }), /GitHub token/);
  await assert.rejects(call({ action: 'depart' }), /Confirm/);
  await assert.rejects(call({ action: 'nuke', confirm: 'nuke' }), /Unknown/);

  let r = await call({ action: 'depart', confirm: 'depart', why: 'the 12:00 bell did not ring' });
  assert.equal(r.ok, true);
  assert.ok(gh.sent.includes('POST /actions/workflows/deploy.yml/dispatches'));
  /* the second click a moment later is the same request */
  r = await call({ action: 'depart', confirm: 'depart' }, now + 30e3);
  assert.deepEqual([r.ok, r.again], [true, true]);
  assert.equal(gh.sent.filter(x => x.endsWith('deploy.yml/dispatches')).length, 1);
  assert.deepEqual(db.audit.map(a => [a.action, a.outcome, a.actor, a.target]), [['deploy_depart', 'completed', 'admin1', 'deploy.yml@main']]);
  assert.equal(db.audit[0].why, 'the 12:00 bell did not ring');
  assert.match(db.m.get('deployOps/control').log[0].x, /Ostmark/);

  /* a Deploy run under way: no departure, no suspension */
  gh.runs = [{ run_number: 812, status: 'in_progress', html_url: REPO_URL + '/actions/runs/1' }];
  r = await call({ action: 'depart', confirm: 'depart' }, now + DEPART_GAP + 1);
  assert.equal(r.ok, false); assert.match(r.msg, /#812 is under way/);
  r = await call({ action: 'suspend', confirm: 'suspend', why: 'investigating' }, now + DEPART_GAP + 2);
  assert.equal(r.ok, false); assert.match(r.msg, /never stops a deploy half-way/);
  assert.equal(gh.wf, 'active');
  /* the refused departure did not use up the gap */
  gh.runs = [];
  r = await call({ action: 'depart', confirm: 'depart' }, now + DEPART_GAP + 3);
  assert.equal(r.ok, true);

  await assert.rejects(call({ action: 'suspend', confirm: 'suspend' }), /Say why/);
  r = await call({ action: 'suspend', confirm: 'suspend', why: 'a bad build on main' }, now + 9e5);
  assert.equal(r.ok, true); assert.equal(gh.wf, 'disabled_manually');
  assert.deepEqual(db.m.get('deployOps/control').sus, { by: 'admin1', name: 'Ostmark', t: now + 9e5, why: 'a bad build on main' });
  assert.ok(gh.sent.includes('POST /actions/workflows/deploy-ops.yml/dispatches'), 'the watcher is asked to look');
  r = await call({ action: 'depart', confirm: 'depart' }, now + 9e5 + DEPART_GAP);
  assert.equal(r.ok, false); assert.match(r.msg, /suspended/);
  r = await call({ action: 'resume', confirm: 'resume' }, now + 1e6);
  assert.equal(r.ok, true); assert.equal(gh.wf, 'active');
  assert.equal(db.m.get('deployOps/control').sus, null);
  assert.deepEqual(db.audit.map(a => a.outcome), ['completed', 'refused', 'refused', 'completed', 'completed', 'refused', 'completed']);

  /* GitHub refuses the token */
  gh.fail = 403;
  await assert.rejects(call({ action: 'sync' }, now + 2e6), /refused the release train's token/);
  assert.equal(db.audit[db.audit.length - 1].outcome, 'failed');
  /* the page's own look when its records are old leaves no audit line */
  gh.fail = 0; const n = db.audit.length;
  r = await call({ action: 'sync', auto: true }, now + 3e6);
  assert.equal(r.ok, true); assert.equal(db.audit.length, n);
});

test('the controls are the admin console\'s, for admins, and the records are the staff\'s to read only', () => {
  const admin = read('functions/admin.js');
  assert.match(admin, /if \(d\.op === 'deployOps'\) return deployOpsAdmin\(db, actor, d,/);
  assert.match(admin, /secrets: TRAIN_TOKEN \? \[TRAIN_TOKEN\] : \[\]/);
  /* moderators read the page since 18 Dec 2026: their console asks only for the status (functions/admin.js staffConsole) */
  assert.match(read('firestore.rules'), /match \/deployOps\/\{doc=\*\*\} \{ allow read: if isStaff\(\); allow write: if false; \}/);
  assert.match(admin, /case 'deployOps': if \(text\(d\.action, 20\) !== 'status'\) throw new HttpsError\('permission-denied'/);
  const wf = read('.github/workflows/deploy-ops.yml');
  assert.match(wf, /workflows: \[Deploy, Preview\]/);
  assert.match(wf, /group: deploy-ops\n\s+cancel-in-progress: false/);
  assert.doesNotMatch(wf, /deploy-live/, 'never in the Deploy lock');
  assert.doesNotMatch(wf, /: write/, 'reads GitHub only');
});

/* ───────── the page ───────── */

/* the game's part (the records, the menu entry) and the page's own lazy file (the drawing), as the browser has them */
const pageSrc = read('game/parts/js/2026-12-12-deploy-ops.js'), lazySrc = read('game/lazy/deployops.js');
function page(store, { arrived = true, role = 'admin' } = {}) {
  const S = { view: 'admin-deploy', isOwner: role === 'admin', isMod: role === 'mod', db: { doc: p => ({ get: async () => ({ exists: store.m.has(p), data: () => store.m.get(p) }), as: () => ({ onSnapshot: () => () => {} }) }) } };
  const ctx = vm.createContext({
    S, ADM_VIEWS: [], ADM_ICONS: {}, ADM_BACK: {}, NAV_SVG: () => '<svg></svg>', go: () => {}, shell: () => '', render: () => {}, toast: () => {},
    adminRequest: async () => ({ controls: true, server: 'srv' }), esc: s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
    rel: t => `${Math.round((Date.now() - t) / 60e3)} min ago`, fmtDur: v => Math.round(v / 60e3) + ' min', stN: v => String(v), stDay: d => d,
    stCols: (t, h, rows) => `<figure>${t}:${rows.map(r => r[1] == null ? '–' : r[1]).join(',')}</figure>`, admShell: (v, b) => `<main data-v="${v}">${b}</main>`,
    admSkel: () => '<div class="adm-skel"></div>', document: { addEventListener: () => {}, querySelectorAll: () => [], getElementById: () => null, hidden: false },
    setInterval: () => 0, CSS: { escape: s => s }, console, window: {}, LZ_API: {},
    portalRole: () => role, portalOk: v => role === 'admin' || role === 'mod' && v === 'admin-deploy',
    lzMod: () => arrived ? ctx.window.EdictumLazy.deployops(ctx.LZ_API.deployops()) : null, lzWait: (n, l) => `Loading ${l}…`,
  });
  vm.runInContext(pageSrc + '\nthis.T={DOP,ADM_VIEWS,ADM_ICONS,shell};', ctx);
  vm.runInContext(lazySrc, ctx);
  const M = ctx.window.EdictumLazy.deployops(ctx.LZ_API.deployops());
  return { ...ctx.T, M, dopView: M.view, DOP_STAGES: M.tables.stages, DOP_COMP: M.tables.comp, DOP_PARTS: M.tables.parts, DOP_KIND: M.tables.kind };
}
const clean = html => { for (const bad of ['undefined', 'NaN', '[object Object]', 'Infinity', 'null']) assert.ok(!html.includes(bad), `the page shows "${bad}": …${html.slice(Math.max(0, html.indexOf(bad) - 120), html.indexOf(bad) + 40)}…`); };

test('the page holds the same stages, components, parts and reasons as the watcher', () => {
  const T = page(memoryStore());
  assert.deepEqual(JSON.parse(JSON.stringify(T.DOP_STAGES)), D.STAGES);
  assert.deepEqual([...T.DOP_COMP.map(c => c[0])], D.COMPONENTS.map(c => c[0]), 'in the same bit order');
  assert.deepEqual([...T.DOP_PARTS.map(c => c[0])], D.PARTS.map(c => c[1]));
  assert.deepEqual(Object.keys(T.DOP_KIND), Object.keys(D.KIND));
  assert.deepEqual([...T.ADM_VIEWS], ['admin-deploy']);
  assert.ok(T.ADM_ICONS['admin-deploy']);
  /* the page asks GitHub nothing: its links only */
  for (const src of [pageSrc, lazySrc]) assert.doesNotMatch(src, /fetch\(|api\.github\.com/);
  /* the page's drawing is a lazy page: until it arrives, the portal says it is loading */
  const W = page(memoryStore(), { arrived: false });
  assert.match(W.shell(), /Deployment Operations[\s\S]*Loading Deployment Operations…/);
  assert.match(T.shell(), /What is live\?|No deployment records yet|adm-skel/);
  assert.match(pageSrc, /\.as\('deploy\.live'\)\.onSnapshot/);
});

test('the page, drawn from the watcher\'s records: idle, under way, half-done, and while the history is read', async () => {
  const w = world0(), store = memoryStore(), t = at('2026-12-11T18:20:00Z');
  await look(w, store, at('2026-12-11T18:10:00Z'));
  const T = page(store), draw = () => { Object.assign(T.DOP, { live: store.m.get(P.live), idx: store.m.get(P.index), stats: store.m.get(P.stats), ctl: null, st: { controls: true, server: 'srv' } }); return T.dopView(); };
  let html = draw();
  clean(html);
  for (const s of ['What is live?', 'EDR-0002', 'Healthy', 'Boarding: EDR-0003', '#4', 'Change 5', 'Ready to board', 'Deployment history', 'Compare two releases',
    'Deployment frequency', 'Change failure rate', 'Deploys saved by batching', 'Depart now', 'Suspend departures', 'Roll back', 'How this page knows']) assert.ok(html.includes(s), s);
  /* a row opened: its manifest, timeline and pull requests */
  T.DOP.open.r1003 = true; T.DOP.det.r1003 = store.m.get(P.train('r1003'));
  html = draw(); clean(html);
  for (const s of ['Release manifest', 'Timeline', 'Verified: the live site serves this commit', 'Change 2', `${REPO_URL}/compare/${SHA(1)}...${SHA(3)}`]) assert.ok(html.includes(s), s);
  /* comparing two releases */
  Object.assign(T.DOP, { cmpA: 'r1001', cmpB: 'r1003' });
  html = draw(); clean(html); assert.match(html, /2 pull requests/);
  /* search and filters */
  Object.assign(T.DOP, { q: 'change 3', cmpA: '', cmpB: '' });
  html = draw(); assert.match(html, /1 of 2 trains/);
  Object.assign(T.DOP, { q: '', f: 'failed' }); html = draw(); assert.match(html, /No train matches/);
  T.DOP.f = '';

  /* under way */
  w.runs.push(runOf(1004, 4, t, { event: 'workflow_dispatch', status: 'in_progress', sha: SHA(4), ht: at('2026-12-11T18:05:00Z') }));
  w.jobs['1004:1'] = [jobOf(4, t + 5e3, { running: 'rules' })];
  w.compare = () => ({ total_commits: 1, commits: [mergeCommit(4, at('2026-12-11T18:05:00Z'))], files: [{ filename: 'firestore.rules' }] });
  await look(w, store, t + 150e3);
  html = draw(); clean(html);
  for (const s of ['Live train', 'On its way', 'Deploying: Firestore rules and indexes deploy', 'not enough trains yet', 'aria-current="step"', 'Security rules']) assert.ok(html.includes(s), s);

  /* half-done */
  Object.assign(w.runs[3], { status: 'completed', conclusion: 'failure', updated_at: iso(t + 200e3) });
  w.jobs['1004:1'] = [jobOf(4, t + 5e3, { fail: 'host' })];
  await look(w, store, t + 240e3);
  html = draw(); clean(html);
  for (const s of ['Failed production deployment', 'stopped half-way', 'Production changed?', 'Retry EDR-0003', 'Partial deploy']) assert.ok(html.includes(s), s);

  /* nothing yet, and a history half read */
  T.DOP.live = null; T.DOP.off = () => {};
  html = T.dopView(); clean(html); assert.match(html, /No deployment records yet/);
  const half = memoryStore(); await look(world0(), half, at('2026-12-11T18:10:00Z'), { budget: 1 });
  Object.assign(T.DOP, { live: half.m.get(P.live), idx: half.m.get(P.index), stats: half.m.get(P.stats) });
  html = T.dopView(); clean(html); assert.match(html, /Reading the deploy history/);
  assert.doesNotMatch(html, /What is waiting\?/);
});

test('a moderator reads the page, and the controls stay an admin\'s', async () => {
  const w = world0(), store = memoryStore();
  await look(w, store, at('2026-12-11T18:10:00Z'));
  const M = page(store, { role: 'mod' }), A = page(store);
  for (const T of [M, A]) Object.assign(T.DOP, { live: store.m.get(P.live), idx: store.m.get(P.index), stats: store.m.get(P.stats), ctl: null, st: { controls: true, server: 'srv' } });
  const html = M.dopView(); clean(html);
  for (const s of ['What is live?', 'Deployment history', 'Deployment frequency', 'are the admins’']) assert.ok(html.includes(s), s);
  for (const act of ['dop-ask', 'dop-go', 'dop-sync', 'dop-cancel']) assert.ok(!html.includes(`data-act="${act}"`), 'a moderator has no ' + act);
  assert.match(A.dopView(), /data-act="dop-ask"/, 'an admin has the controls');
  assert.match(A.dopView(), /data-act="dop-sync"/);
  /* the page opens for a moderator; the watcher's nudge on a stale page is an admin's alone */
  assert.match(pageSrc, /if\(dopAdmin\(\)&&DOP\.st&&DOP\.st\.controls&&L\.at/);
  assert.match(pageSrc, /if\(DOP\.off\|\|!S\.db\|\|!portalOk\('admin-deploy'\)\)return;/);
  assert.match(lazySrc, /if\(!dopAdmin\(\)\)return;\n  if\(a==='dop-ask'\)/, 'a moderator\'s press on a control does nothing');
});

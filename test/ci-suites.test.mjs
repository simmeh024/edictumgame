// What GitHub runs on a pull request: the quick tests by being there (scripts/ci-quick.mjs), the browser suites shared out
// over the machines (scripts/ci-browser.mjs), the server suites (scripts/ci-server.mjs), all of them side by side in lanes
// (scripts/ci-lanes.mjs). And that nothing is left out: 36 test files were not run by anything until 23 December 2026.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balance, cost, nextTask, startAt } from '../scripts/ci-lanes.mjs';
import { BUILD, NEW_SECS, listText, problemsOf, tasksOf, withTimes } from '../scripts/ci-browser.mjs';
import { heavyFiles, quickFiles } from '../scripts/ci-quick.mjs';
import { serverTasks } from '../scripts/ci-server.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const scripts = JSON.parse(read('package.json')).scripts, listed = read('test/browser-suites.json').replace(/\r\n/g, '\n'), suites = JSON.parse(listed);
const files = readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.mjs'));

/* files in test/ that are no test of their own: something a test uses, or a tool to run by hand */
const NOT_TESTS = {
  'hit-diag.mjs': 'a tool: what lies on top of a place on the page',
  'hook-lookups.mjs': 'used by hook-lookups.test.mjs, and a tool',
  'idle.mjs': 'a tool: what a page costs while nobody touches it',
  'load.mjs': 'a tool: many players at once',
  'war-office-shots.mjs': 'a tool: pictures of the War Office',
};

test('the list of browser suites is sound, one line a suite', () => {
  assert.deepEqual(problemsOf(suites, scripts), []);
  assert.equal(listed, listText(suites), 'as --times writes it, so its changes are only the times');
  assert.deepEqual(problemsOf([{ suite: 'a', script: 'x' }, { suite: 'a', script: 'y', secs: 0 }], { x: 'node test/a.mjs' }),
    ['a: x does not start with "' + BUILD + '"', 'a is listed twice', 'a: package.json has no script y', 'a: secs must be a number of seconds']);
});

test('every test file is run by something', () => {
  const quick = new Set(quickFiles(files, scripts));
  const cmds = [...tasksOf(suites, scripts), ...serverTasks(scripts)].map(t => t.cmd).join('\n');
  const imported = new Set(files.flatMap(g => [...read('test/' + g).matchAll(/'\.\/([\w.-]+\.mjs)'/g)].map(m => m[1]).filter(f => f !== g))), used = f => imported.has(f);
  const left = files.filter(f => !quick.has('test/' + f) && !new RegExp(`test/${f.replace(/[.]/g, '\\.')}(?![\\w.])`).test(cmds) && !NOT_TESTS[f] && !used(f));
  assert.deepEqual(left, [], 'give each a script and a line in test/browser-suites.json (README, "Tests"), or remove it');
  for (const f of Object.keys(NOT_TESTS)) assert.ok(files.includes(f), f + ' is still there');
});

test('a quick test runs by being there; one that a script gives emulators or the built page does not', () => {
  const s = { 'test:a': 'firebase emulators:exec --only auth "node --test test/a.test.mjs && node test/b.mjs"', 'test:c': BUILD + 'node --test test/c.test.mjs', 'test:d': 'node --test test/d.test.mjs' };
  assert.deepEqual([...heavyFiles(s)], ['test/a.test.mjs', 'test/b.mjs', 'test/c.test.mjs']);
  assert.deepEqual(quickFiles(['d.test.mjs', 'a.test.mjs', 'b.mjs', 'c.test.mjs', 'new.test.mjs', 'lib.mjs'], s), ['test/d.test.mjs', 'test/new.test.mjs']);
});

test('the machines get about the same work, every suite once', () => {
  const tasks = tasksOf(suites, scripts), groups = balance(tasks, 12), all = groups.flatMap(g => g.tasks.map(t => t.id));
  assert.deepEqual(all.sort(), suites.map(s => s.suite).sort());
  const secs = groups.map(g => g.secs), longest = Math.max(...tasks.map(t => t.secs));
  assert.ok(Math.max(...secs) - Math.min(...secs) <= longest, secs.join());
  assert.equal(tasksOf([{ suite: 'n', name: 'N', script: 's' }], { s: BUILD + 'node test/n.mjs' })[0].secs, NEW_SECS, 'a new suite counts as a minute');
});

test('a lane takes the longest suite left, and never a second one with emulators where they share ports', () => {
  const emu = id => ({ id, cmd: 'firebase emulators:exec x' }), page = id => ({ id, cmd: 'node test/x.mjs' });
  const q = [emu('a'), emu('b'), page('c')];
  assert.equal(nextTask(q, [], false).id, 'a');
  assert.equal(nextTask(q, [emu('a')], false).id, 'c', 'the next with emulators waits');
  assert.equal(nextTask(q, [emu('a'), page('c')], false), null);
  assert.equal(nextTask(q, [emu('a')], true).id, 'b', 'with a network each, it does not');
  assert.equal(q.length, 0);
});

test('two suites never start their emulators at the same moment', () => {
  assert.equal(startAt(1000, -Infinity, 30000), 1000, 'the first at once');
  assert.equal(startAt(5000, 1000, 30000), 31000, 'the next half a minute after it');
  assert.equal(startAt(90000, 31000, 30000), 90000, 'no wait when the last start is long ago');
});

test('a suite marked alone runs when the others are done, and counts double in the division', () => {
  assert.equal(cost({ secs: 100, alone: true }), 200);
  assert.deepEqual(balance([{ id: 'a', secs: 100, alone: true }, { id: 'b', secs: 150 }, { id: 'c', secs: 40 }], 2).map(g => g.tasks.map(t => t.id).join()), ['a', 'b,c']);
  assert.deepEqual(suites.filter(s => s.alone).map(s => s.suite), ['sw-cache'], 'the rare exception: a suite beside another must be able to pass');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'lanes-test-')), step = (id, secs, alone) => ({ id, name: id, secs, alone, cmd: `echo +${id} >> order.txt; sleep ${secs / 10}; echo -${id} >> order.txt` });
  try {
    /* in a process of its own, without GitHub's variables: there the lanes would each make a network */
    const code = `import(${JSON.stringify(new URL('../scripts/ci-lanes.mjs', import.meta.url).href)}).then(m => m.runLanes(${JSON.stringify([step('solo', 9, true), step('x', 5), step('y', 4)])}, { lanes: 2, root: ${JSON.stringify(dir)} })).then(r => process.exit(r.length === 3 && r.every(x => x.ok && !x.again) ? 0 : 1))`;
    const run = spawnSync(process.execPath, ['-e', code], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', RUNNER_TEMP: '' } });
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const order = readFileSync(path.join(dir, 'order.txt'), 'utf8').trim().split(/\s+/);
    assert.deepEqual(order.slice(-2), ['+solo', '-solo'], order.join(' '));
    assert.deepEqual(order.slice(0, 2).sort(), ['+x', '+y'], 'the others side by side: ' + order.join(' '));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--times takes a run’s times into the list, and leaves the rest', () => {
  const log = 'job\tstep\t2026-12-23T01:00:00Z ✔ poster (38s)\njob\tstep\t2026-12-23T01:00:00Z ✖ intel (9s) failed\n✔ core (0s)\n';
  assert.deepEqual(withTimes([{ suite: 'poster', secs: 1 }, { suite: 'intel', secs: 2 }, { suite: 'core' }, { suite: 'x', secs: 4 }], log),
    [{ suite: 'poster', secs: 38 }, { suite: 'intel', secs: 2 }, { suite: 'core', secs: 1 }, { suite: 'x', secs: 4 }]);
});

test('the workflow runs them, under the names main asks for', () => {
  const wf = read('.github/workflows/preview.yml').replace(/\r\n/g, '\n');
  assert.match(wf, /run: node scripts\/ci-server\.mjs\n/);
  assert.match(wf, /run: node scripts\/ci-browser\.mjs \$\{\{ matrix\.machine \}\}\/\$\{\{ strategy\.job-total \}\}\n/);
  const machines = JSON.parse(/\n {8}machine: (\[[\d, ]+\])\n/.exec(wf)[1]);
  assert.deepEqual(machines, machines.map((_, i) => i + 1), 'the machines count from one, none missing');
  assert.match(wf, /\n {4}name: Test the game end to end\n {4}needs: browser\n/);
  assert.match(wf, /\n {4}name: Test the Firestore rules and the referee\n/);
});

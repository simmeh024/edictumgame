// The load-speed check (scripts/load-speed.mjs, .github/workflows/load-speed.yml; #784): a pull request whose first paint
// on a phone is slower than its base's by more than the margin fails, unless it carries the label speed-ok; builds are
// compared at the 25th percentile (noise only adds time); a slowdown has to show in two rounds; too few runs reaching
// the game is no verdict but a failure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, report, allowance, loadBudget, FIGS } from '../scripts/load-speed.mjs';

const budget = { firstPaint: { profile: 'phone', scenarios: ['cold', 'warm'], runs: 5, minRuns: 3, quantile: 0.25, slowerPct: 15, slowerMs: 200 } };
/* one round: per scenario, the base's and the pull request's first paints (ms); time to play is 10× first paint */
const round = (sc) => ({ runs: Object.entries(sc).flatMap(([scenario, [A, B]]) => [['A', A], ['B', B]].flatMap(([build, xs]) =>
  xs.map(fcp => fcp == null ? { ok: false, build, profile: 'phone', scenario } : { ok: true, build, profile: 'phone', scenario, m: { fcp, shown: fcp * 10, gameExec: 2000, kb: 4900 } }))) });
const fcpRow = (j, sc) => j.rows.find(r => r.scenario === sc && r.key === 'fcp');

test('the margin is a share of the base or a floor in ms, whichever is more', () => {
  assert.equal(allowance(1000, budget.firstPaint), 200, 'a fast paint gets the floor');
  assert.equal(allowance(2400, budget.firstPaint), 360, '15% of a slow one');
});

test('a first paint within the margin passes; time to play is shown but never judged', () => {
  const j = judge([round({ cold: [[2300, 2310, 2290, 2305, 2320], [2400, 2410, 2390, 2420, 2380]], warm: [[760, 800, 740, 780, 770], [900, 950, 920, 940, 960]] })], budget);
  assert.equal(j.pass, true); assert.deepEqual(j.over, []); assert.deepEqual(j.short, []);
  assert.equal(fcpRow(j, 'cold').a.at, 2300, 'the 25th percentile of five runs is the second quickest');
  assert.equal(fcpRow(j, 'cold').delta, 90); assert.equal(fcpRow(j, 'cold').limit, 345);
  assert.equal(fcpRow(j, 'warm').delta, 160, '160 ms slower, under the 200 ms floor');
  const shown = j.rows.find(r => r.scenario === 'cold' && r.key === 'shown');
  assert.equal(shown.judged, false); assert.equal(shown.delta, 900); assert.equal(shown.over, undefined, 'a second later to play: reported, not judged');
  const text = report(j, budget);
  assert.match(text, /^Within the margin: first paint is no more than 15% or 200 ms slower than the base's \(p25 of one round\)\.$/m);
  assert.match(text, /\| phone \| figure \| base p25 · median \(runs\) \| pull request p25 · median \(runs\) \| change at p25 \| first paint \|/);
  assert.match(text, /\| cold \| first paint \| 2\.30 s · 2\.31 s \(5\) \| 2\.39 s · 2\.40 s \(5\) \| \+0\.09 s \| ok \(0\.34 s allowed\) \|/);
  assert.match(text, /\| warm \| time to play \| 7\.60 s · 7\.70 s \(5\) \| 9\.20 s · 9\.40 s \(5\) \| \+1\.60 s \| {2}\|/);
  assert.deepEqual(FIGS.filter(f => f[2]).map(f => f[0]), ['fcp'], 'only first paint is judged');
});

test('slower than the margin fails, named; the label speed-ok passes it, still naming it', () => {
  const r = round({ cold: [[2300, 2300, 2300], [2300, 2300, 2300]], warm: [[760, 760, 760], [1000, 1000, 1000]] });
  const j = judge([r], budget);
  assert.equal(j.pass, false); assert.deepEqual(j.over, ['phone warm first paint']);
  assert.match(report(j, budget), /Slower than the margin \(15% or 200 ms\): phone warm first paint, in one round\. If that is wanted, add the label `speed-ok`/);
  assert.match(report(j, budget), /\| warm \| first paint \| 0\.76 s · 0\.76 s \(3\) \| 1\.00 s · 1\.00 s \(3\) \| \+0\.24 s \| \*\*over \(0\.20 s allowed\)\*\* \|/);
  const ok = judge([r], budget, { allow: true });
  assert.equal(ok.pass, true); assert.deepEqual(ok.over, ['phone warm first paint']);
  assert.match(report(ok, budget), /Allowed: the pull request has the label `speed-ok`\./);
});

test('the two rounds are judged together: one slow round alone is not a slowdown', () => {
  const slow = round({ cold: [[2300, 2300, 2300], [2300, 2300, 2300]], warm: [[760, 760, 760], [1000, 1000, 1000]] });
  const fine = round({ cold: [[2300, 2300, 2300], [2300, 2300, 2300]], warm: [[760, 760, 760], [770, 770, 770, 770]] });
  const j = judge([slow, fine], budget);
  assert.equal(j.rounds, 2);
  assert.equal(fcpRow(j, 'warm').b.n, 7, 'the runs of both rounds pooled');
  assert.equal(j.pass, true, 'the quicker runs of both rounds take 770 ms, 10 ms slower');
  assert.match(report(j, budget), /\(p25 of two rounds\)/);
  assert.equal(judge([slow, slow], budget).pass, false, 'slow twice is slow');
});

test('a returning player\'s first paint, quick or slow from run to run, does not fail a pull request that changed nothing', () => {
  /* the phone's warm first paint on 12 December 2026, ten runs of one build (docs/load-speed.md): about 0.7 s or 1.4 s */
  const runs = [1196, 672, 760, 664, 776, 1400, 1452, 1376, 680, 700];
  const halves = [[runs.slice(0, 5), runs.slice(5)], [runs.slice(5), runs.slice(0, 5)], [runs.filter((_, i) => i % 2), runs.filter((_, i) => !(i % 2))]];
  for (const [A, B] of halves) {
    const j = judge([round({ cold: [[2300, 2300, 2300], [2300, 2300, 2300]], warm: [A, B] })], budget);
    assert.equal(j.pass, true, `${A} against ${B}: ${fcpRow(j, 'warm').delta} ms`);
  }
  const j = judge([round({ cold: [[2300, 2300, 2300], [2300, 2300, 2300]], warm: [runs.slice(0, 5), runs.slice(5)] })], budget);
  assert.ok(Math.abs(fcpRow(j, 'warm').b.median - fcpRow(j, 'warm').a.median) > 200, 'the medians of the two halves are far apart');
  assert.ok(Math.abs(fcpRow(j, 'warm').delta) <= 50, 'their quicker runs are not');
});

test('a build with too few runs that reached the game is no verdict: it fails, saying so', () => {
  const r = () => round({ cold: [[2300, 2300, 2300], [2300, null, null]], warm: [[760, 760, 760], [760, 760, 760]] });
  const j = judge([r()], budget);
  assert.equal(j.pass, false); assert.deepEqual(j.over, []);
  assert.deepEqual(j.short, ['phone cold: 3 runs of the base and 1 of the pull request reached the game (at least 3 each are needed)']);
  assert.match(report(j, budget), /^Could not judge: phone cold: 3 runs/m);
  assert.equal(judge([r()], budget, { allow: true }).pass, false, 'speed-ok does not stand in for a measurement');
});

test('the budget file has the rules, and the workflow measures both builds and judges with the label', () => {
  const b = loadBudget();
  assert.equal(b.firstPaint.profile, 'phone');
  assert.equal(b.firstPaint.quantile, 0.25);
  assert.deepEqual(b.firstPaint.scenarios, ['cold', 'warm']);
  assert.ok(b.firstPaint.minRuns <= b.firstPaint.runs);
  const wf = readFileSync(new URL('../.github/workflows/load-speed.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.match(wf, /\n {4}types: \[opened, synchronize, reopened, labeled, unlabeled\]\n/);
  assert.match(wf, /\npermissions:\n {2}contents: read\n/);
  assert.ok(!/secrets\.[A-Za-z_]/.test(wf), 'it needs no secrets');
  assert.match(wf, /contains\(github\.event\.pull_request\.labels\.\*\.name, 'speed-ok'\)/);
  assert.match(wf, /github\.event\.label\.name == 'speed-ok'/, 'other labels do not measure again');
  assert.match(wf, /node scripts\/load-speed\.mjs --base "\$RUNNER_TEMP\/ls\/base" --head "\$RUNNER_TEMP\/ls\/head" --out "\$RUNNER_TEMP\/ls\/result"/);
  assert.match(wf, /node scripts\/load-speed\.mjs --judge "\$RUNNER_TEMP\/ls\/result" \$allow/);
  assert.match(wf, /uses: \.\/\.github\/actions\/playwright-chromium/);
  const key = [...wf.matchAll(/key: (load-speed-.*)/g)].map(m => m[1]);
  assert.equal(key.length, 2); assert.equal(key[0], key[1], 'it keeps the measurement under the key it looks for');
  assert.match(key[0], /scripts\/load-speed\.mjs', 'scripts\/load-budget\.json', 'test\/perf\/\*\.mjs'/);
  const fx = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts['test:fx'];
  assert.ok(fx.split(' ').includes('test/first-paint.test.mjs'), 'this test runs with test:fx');
});

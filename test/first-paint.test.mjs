// The load-speed check (scripts/load-speed.mjs, .github/workflows/load-speed.yml; #784): a pull request whose first paint
// on a phone is slower than its base's by more than the margin fails, unless it carries the label speed-ok; builds are
// compared by their averages, and a difference that chance explains does not count; a slowdown has to show in two
// rounds; too few runs reaching the game is no verdict but a failure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, report, allowance, chance, loadBudget, FIGS } from '../scripts/load-speed.mjs';

const budget = { firstPaint: { profile: 'phone', scenarios: ['cold', 'warm'], runs: 5, minRuns: 3, maxRounds: 3, chancePct: 1, slowerPct: 15, slowerMs: 200 } };
/* one round: per scenario, the base's and the pull request's first paints (ms); time to play is 10× first paint */
const round = (sc) => ({ runs: Object.entries(sc).flatMap(([scenario, [A, B]]) => [['A', A], ['B', B]].flatMap(([build, xs]) =>
  xs.map(fcp => fcp == null ? { ok: false, build, profile: 'phone', scenario } : { ok: true, build, profile: 'phone', scenario, m: { fcp, shown: fcp * 10, gameExec: 2000, kb: 4900 } }))) });
const COLD = [[2300, 2300, 2300, 2300, 2300], [2300, 2300, 2300, 2300, 2300]];
const fcpRow = (j, sc) => j.rows.find(r => r.scenario === sc && r.key === 'fcp');

test('the margin is a share of the base or a floor in ms, whichever is more', () => {
  assert.equal(allowance(1000, budget.firstPaint), 200, 'a fast paint gets the floor');
  assert.equal(allowance(2400, budget.firstPaint), 360, '15% of a slow one');
});

test('a first paint within the margin passes; time to play is shown but never judged', () => {
  const j = judge([round({ cold: [[2300, 2310, 2290, 2305, 2320], [2400, 2410, 2390, 2420, 2380]], warm: [[760, 800, 740, 780, 770], [900, 950, 920, 940, 960]] })], budget);
  assert.equal(j.pass, true); assert.deepEqual(j.over, []); assert.deepEqual(j.short, []);
  assert.equal(fcpRow(j, 'cold').a.at, 2305, 'the average of the five runs');
  assert.equal(fcpRow(j, 'cold').delta, 95); assert.equal(Math.round(fcpRow(j, 'cold').limit), 346);
  assert.equal(fcpRow(j, 'warm').delta, 164, '164 ms slower, under the 200 ms floor');
  const shown = j.rows.find(r => r.scenario === 'cold' && r.key === 'shown');
  assert.equal(shown.judged, false); assert.equal(shown.delta, 950); assert.equal(shown.over, undefined, 'a second later to play: reported, not judged');
  const text = report(j, budget);
  assert.match(text, /^Within the margin: first paint is on average no more than 15% or 200 ms slower than the base's \(one round\)\.$/m);
  assert.match(text, /\| phone \| figure \| base: average \(quickest to slowest, runs\) \| pull request: average \(quickest to slowest, runs\) \| change \| first paint \|/);
  assert.match(text, /\| cold \| first paint \| 2\.3\d s \(2\.29 s to 2\.32 s, 5\) \| 2\.40 s \(2\.38 s to 2\.42 s, 5\) \| \+0\.\d\d s \| ok \(0\.35 s allowed\) \|/);
  assert.match(text, /\| warm \| time to play \| 7\.70 s \(7\.40 s to 8\.00 s, 5\) \| 9\.34 s \(9\.00 s to 9\.60 s, 5\) \| \+1\.64 s \| {2}\|/);
  assert.deepEqual(FIGS.filter(f => f[2]).map(f => f[0]), ['fcp'], 'only first paint is judged');
});

test('slower than the margin fails, named; the label speed-ok passes it, still naming it', () => {
  const r = round({ cold: COLD, warm: [[760, 760, 760, 760, 760], [1000, 1000, 1000, 1000, 1000]] });
  const j = judge([r], budget);
  assert.equal(j.pass, false); assert.deepEqual(j.over, ['phone warm first paint']);
  assert.match(report(j, budget), /Slower than the margin \(15% or 200 ms\), and not by chance: phone warm first paint, in one round\. If that is wanted, add the label `speed-ok`/);
  assert.match(report(j, budget), /\| warm \| first paint \| 0\.76 s \(0\.76 s to 0\.76 s, 5\) \| 1\.00 s \(1\.00 s to 1\.00 s, 5\) \| \+0\.24 s \| \*\*over \(0\.20 s allowed; by chance: 0\.\d%\)\*\* \|/);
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
  assert.equal(j.pass, true, 'both rounds together are 109 ms slower');
  assert.match(report(j, budget), /\(two rounds together\)/);
  assert.equal(judge([slow, slow], budget).pass, false, 'slow twice is slow');
});

/* a returning player's first paints as CI measured them on 25 December 2026, in ms: quick when the loading screen got its
   turn before game.js, slow when it did not, by chance, with the same code in both builds (docs/load-speed.md) */
const TWO = { 'help-mod-pill': [[2216, 2228, 540, 540, 2220, 3508, 544, 544, 3588, 3584], [2248, 2208, 2216, 2252, 2236, 2260, 540, 2236, 2216, 2208]],
  'toast-volume': [[2396, 552, 2324, 548, 2368, 2464, 552, 2364, 552, 2320], [2424, 2504, 2424, 548, 2344, 560, 544, 2368, 2356, 544]] };
const early = [560, 572, 548, 580, 564], late = [2210, 2340, 2260, 2420, 2305];

test('a first paint that comes early or late by chance does not fail a pull request that changed nothing', () => {
  for (const [name, [A, B]] of Object.entries(TWO)) {
    const j = judge([round({ cold: COLD, warm: [A.slice(0, 5), B.slice(0, 5)] }), round({ cold: COLD, warm: [A.slice(5), B.slice(5)] })], budget);
    assert.equal(j.pass, true, `${name}: ${Math.round(fcpRow(j, 'warm').delta)} ms`); assert.deepEqual(j.over, []);
  }
  /* four early visits of ten against one: over the margin, but one deal in seven or so gives as much. In doubt, said so */
  const [A, B] = TWO['help-mod-pill'], j = judge([round({ cold: COLD, warm: [A.slice(0, 5), B.slice(0, 5)] }), round({ cold: COLD, warm: [[2220, 2508, 544, 544, 2588], B.slice(5)] })], budget);
  assert.ok(fcpRow(j, 'warm').delta > fcpRow(j, 'warm').limit); assert.equal(fcpRow(j, 'warm').doubt, true); assert.ok(fcpRow(j, 'warm').chance > 0.01);
  assert.deepEqual(j.doubt, ['phone warm first paint']); assert.equal(j.pass, true);
  assert.match(report(j, budget), /^In doubt, so it passes: phone warm first paint looked slower than the margin \(15% or 200 ms\) in two rounds together, but chance alone could have done it\.$/m);
  assert.match(report(j, budget), /\| in doubt \([\d.]+ s allowed; by chance: [\d.]+%\) \|/);
});

test('but an early paint that is lost fails, also when it is lost in half of the visits', () => {
  const half = [560, 2340, 548, 2420, 2305];
  const gone = judge([round({ cold: COLD, warm: [early, late] }), round({ cold: COLD, warm: [early, late] })], budget);
  assert.equal(gone.pass, false); assert.deepEqual(gone.over, ['phone warm first paint']); assert.ok(fcpRow(gone, 'warm').chance < 0.001);
  const r = () => round({ cold: COLD, warm: [early, half] }), two = judge([r(), r()], budget), three = judge([r(), r(), r()], budget);
  assert.ok(two.over.length + two.doubt.length, 'two rounds see it');
  assert.equal(three.pass, false, 'three rounds are sure: ' + fcpRow(three, 'warm').chance);
  const slower = judge([round({ cold: COLD, warm: [early, early.map(x => x + 260)] })], budget);
  assert.deepEqual(slower.over, ['phone warm first paint'], 'every visit a quarter of a second later: no doubt about it');
});

test('one stalled run is not a slowdown', () => {
  const j = judge([round({ cold: COLD, warm: [early, [560, 572, 9800, 580, 564]] })], budget);
  assert.equal(j.pass, true); assert.deepEqual(j.doubt, ['phone warm first paint']);
});

test('chance is the share of random deals as slow, the same every time', () => {
  assert.equal(chance([1, 1, 1], [1, 1, 1]), 1, 'no difference: every deal does as much');
  const p = chance([1, 2, 3, 4, 5], [11, 12, 13, 14, 15]);
  assert.ok(Math.abs(p - 1 / 252) < 0.002, 'five clear of five: one deal in 252, ' + p);
  assert.equal(chance([1, 2, 3, 4, 5], [11, 12, 13, 14, 15]), p);
  assert.ok(chance([11, 12, 13], [1, 2, 3]) > 0.99, 'quicker is never a slowdown');
  assert.equal(chance([], [1]), 1);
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
  assert.equal(b.firstPaint.chancePct, 1);
  assert.equal(b.firstPaint.maxRounds, 3);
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
});

// A job in a workflow whose output goes through a pipe must still fail its step (26 December 2026). GitHub runs a step
// without `shell:` in bash without pipefail, so in `node job.mjs | tee report.json` the step ends as tee does: the nightly
// statistics job stopped on 10 December and its runs were green until somebody read a log. `shell: bash` turns pipefail on.
//   node --test test/workflow-pipes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const dir = new URL('../.github/workflows/', import.meta.url), files = readdirSync(dir).filter(f => /\.ya?ml$/.test(f));
const read = f => readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n');

/* the steps with a script: {line, shell, script}; a workflow's or a job's `defaults: run: shell:` counts for its steps */
export function runSteps(yml) {
  const lines = yml.split('\n'), out = [], ind = l => l.length - l.trimStart().length, defaults = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*defaults:\s*$/.test(lines[i])) {
      const at = ind(lines[i]); let sh = '';
      for (let k = i + 1; k < lines.length && (!lines[k].trim() || ind(lines[k]) > at); k++) sh = lines[k].match(/^\s*shell:\s*([^#]+)/)?.[1].trim() || sh;
      defaults.push({ i, at, sh });
    }
    const m = lines[i].match(/^(\s*)(- )?run:\s*(.*)$/); if (!m || !m[3]) continue;   // `run:` alone is the one under defaults
    const at = m[1].length + (m[2] ? 2 : 0), block = /^[|>][+-]?\d*\s*(#.*)?$/.test(m[3]);
    let end = i + 1; if (block) while (end < lines.length && (!lines[end].trim() || ind(lines[end]) > at)) end++;
    const script = block ? lines.slice(i + 1, end).join('\n') : m[3];
    /* the step's other keys stand at the same depth, above and below, up to the dash that starts it */
    let top = i; while (top > 0 && !(ind(lines[top]) === at - 2 && lines[top].trimStart().startsWith('- '))) top--;
    let foot = end; while (foot < lines.length && (!lines[foot].trim() || ind(lines[foot]) >= at)) foot++;
    const keys = lines.slice(top, i).concat(lines.slice(end, foot)).filter(l => ind(l) === at || /^\s*- shell:/.test(l));
    let shell = keys.map(l => l.match(/^\s*(?:- )?shell:\s*([^#]+)/)?.[1].trim()).find(Boolean) || '';
    /* the nearest defaults above it that it falls under: the workflow's (depth 0) or its own job's */
    if (!shell) for (const d of defaults) if (d.i < i && (d.at === 0 || !lines.slice(d.i, i).some(l => l.trim() && ind(l) < d.at))) shell = d.sh || shell;
    out.push({ line: i + 1, shell, script });
    i = end - 1;
  }
  return out;
}
/* the script's commands, joined over line ends, without comments, quoted text, ${{ }} and || */
const piped = script => script.replace(/\\\n\s*/g, ' ').replace(/\$\{\{[^]*?\}\}/g, '').split('\n').filter(l => !/^\s*#/.test(l))
  .map(l => l.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, '""').replace(/\|\|/g, ' ; ')).filter(l => /\b(node|npm|npx|python3?|firebase)\b[^;&|]*\|/.test(l));
const safe = s => /^bash$|pipefail/.test(s.shell) || /^\s*set\s[^\n]*-?o pipefail/m.test(s.script);

test('no workflow hides a job that stopped behind a pipe', () => {
  const bad = [], seen = [];
  for (const f of files) for (const s of runSteps(read(f))) { const p = piped(s.script); if (!p.length) continue; seen.push(f); if (!safe(s)) bad.push(`${f}:${s.line} ${p[0].trim().slice(0, 110)}`); }
  assert.deepEqual(bad, [], 'give the step `shell: bash`, which turns pipefail on');
  assert.deepEqual([...new Set(seen)].sort(), ['alerts.yml', 'currency.yml', 'home-maps.yml', 'home.yml', 'mail.yml', 'riddle.yml', 'stats.yml', 'world-rank.yml'], 'the eight jobs that write their report through tee are found');
});

test('the check sees what it should, however the step is written', () => {
  const step = (extra, run) => `jobs:\n  a:\n    steps:\n      - name: One\n${extra}        run: ${run}\n      - name: Two\n        shell: bash\n        run: echo two\n`;
  const verdict = y => runSteps(y).filter(s => piped(s.script).length).map(safe);
  assert.deepEqual(verdict(step('', 'node a.mjs | tee b')), [false], 'the next step’s shell is not this one’s');
  assert.deepEqual(verdict(step('', '|\n          node a.mjs \\\n            --x | tee b')), [false], 'over two lines');
  assert.deepEqual(verdict(step('        shell: bash   # why\n', '|\n          node a.mjs | tee b')), [true]);
  assert.deepEqual(verdict(step('        shell: sh\n', 'node a.mjs | tee b')), [false]);
  assert.deepEqual(verdict(step('', '|\n          set -euo pipefail\n          node a.mjs | tee b')), [true]);
  assert.deepEqual(verdict(step('', '|\n          # node a.mjs | tee b\n          node a.mjs || echo "node | x"')), [], 'a comment, an or, a text');
  assert.deepEqual(verdict('defaults:\n  run:\n    shell: bash\n' + step('', 'node a.mjs | tee b')), [true]);
  assert.deepEqual(verdict('jobs:\n  z:\n    defaults:\n      run:\n        shell: bash\n    steps:\n      - run: node z.mjs | tee b\n' + step('', 'node a.mjs | tee b').slice(6)), [true, false], 'another job’s defaults are not this one’s');
});

/* the step as GitHub runs it: `bash -e {0}` without shell:, `bash --noprofile --norc -eo pipefail {0}` with shell: bash */
test('a step fails when its job does, and still takes the key away', { skip: spawnSync('bash', ['-c', 'exit 0']).status !== 0 && 'no bash here' }, () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'edictum-pipe-')), at = p => path.join(tmp, p).replace(/\\/g, '/');
  try {
    const s = runSteps(read('mail.yml')).find(x => piped(x.script).length), script = s.script.replace(/node jobs\/mail\/run\.mjs[^|]*\|/, 'bash job.sh |');
    assert.notEqual(script, s.script); writeFileSync(at('step.sh'), script); writeFileSync(at('job.sh'), 'echo \'{"sent":1}\'\nexit "$CODE"\n');
    const run = (flags, code) => { writeFileSync(at('sum.md'), ''); const r = spawnSync('bash', [...flags, 'step.sh'], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CODE: String(code), RUNNER_TEMP: '.', GITHUB_STEP_SUMMARY: 'sum.md', FIREBASE_SERVICE_ACCOUNT: 'a key', PROJECT_ID: 'p' } });
      return [r.status, /"sent":1/.test(r.stdout), readdirSync(tmp).includes('service-account.json'), /"sent":1/.test(readFileSync(at('sum.md'), 'utf8'))]; };
    assert.deepEqual(run(['-e'], 1), [0, true, false, true], 'as it was: green, whatever the job said');
    const now = ['--noprofile', '--norc', '-eo', 'pipefail'];
    assert.deepEqual(run(now, 1), [1, true, false, false], 'red now, its report in the log, and the key gone');
    assert.deepEqual(run(now, 0), [0, true, false, true], 'a job that went well is as before');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

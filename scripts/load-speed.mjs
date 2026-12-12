// Load speed (.github/workflows/load-speed.yml; #784, docs/load-speed.md): does a pull request make the game's first
// paint slower on a phone?
//
// It runs the start-up harness (test/perf/baseline.mjs) on two builds side by side: the commit the pull request merges
// into (A, the base) and the pull request (B, the head). They take turns run by run on the same machine, so a slow or
// busy runner slows both alike, and the harness throttles a phone (CPU 4× slower, slow 4G) the same way for both. The
// verdict compares B with A at the quantile in scripts/load-budget.json (firstPaint.quantile, 0.25: the quicker runs),
// not the median: noise on a shared machine only ever adds time, and a returning player's first paint on the phone
// comes at about 0.7 s or about 1.4 s from run to run (docs/load-speed.md), so medians of a few runs flip between the
// two. By the rules in firstPaint:
//   - first paint (FCP) may be slower by at most `slowerPct` % of A's or `slowerMs` ms, whichever is more;
//   - a slowdown has to show twice: when the first round is over the margin, the same runs are measured once more and
//     the verdict is taken on both rounds together;
//   - time to play (the game's page on screen, "shown"), compiling and running game.js, and the bytes downloaded are
//     reported beside it, not judged: the bundle size check (scripts/bundle-size.mjs) holds the download.
// A pull request that means to be slower: the label speed-ok passes the check, still showing the table.
//
//   node scripts/load-speed.mjs --base <build> --head <build> --out <dir> [--budget <json>] [--runs n]   measure (rounds 1 and 2)
//   node scripts/load-speed.mjs --judge <dir> [--budget <json>] [--allow]                               the verdict, from the rounds in <dir>
//
// A build is a folder from `python build.py --out <dir>`. --judge reads every result-<n>.json the measuring wrote and
// exits 1 when first paint is over the margin (unless --allow) or a build had too few runs that reached the game.
import { readFileSync, readdirSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { summary, quantile } from '../test/perf/stats.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const BUDGET_FILE = join(ROOT, 'scripts', 'load-budget.json');
/* the figures in the table: key, heading, judged */
export const FIGS = [['fcp', 'first paint', true], ['shown', 'time to play', false], ['gameExec', 'game.js runs', false], ['kb', 'KB downloaded', false]];

export function loadBudget(file = BUDGET_FILE) {
  const b = JSON.parse(readFileSync(file, 'utf8')), f = b && b.firstPaint;
  if (!f || typeof f !== 'object') throw new Error(`${file} has no firstPaint section`);
  for (const k of ['slowerPct', 'slowerMs', 'runs', 'minRuns']) if (!(Number.isFinite(f[k]) && f[k] >= 0)) throw new Error(`${file}: firstPaint.${k} must be a number`);
  if (!(f.quantile > 0 && f.quantile < 1)) throw new Error(`${file}: firstPaint.quantile must be between 0 and 1`);
  if (typeof f.profile !== 'string' || !Array.isArray(f.scenarios) || !f.scenarios.length) throw new Error(`${file}: firstPaint needs a profile and scenarios`);
  return b;
}

/* how much slower B's first paint may be than A's (ms) */
export const allowance = (a, f) => Math.max(a * f.slowerPct / 100, f.slowerMs);

/* the rounds' results (what baseline.mjs writes with --out), pooled run by run → the verdict; every figure is compared
   at the budget's quantile (a: the base's, b: the pull request's, each with its run count n and its median) */
export function judge(results, budget, { allow = false } = {}) {
  const f = budget.firstPaint, runs = results.flatMap(r => r.runs || []), q = f.quantile;
  const rows = [], over = [], short = [];
  for (const sc of f.scenarios) {
    const of = b => runs.filter(x => x.ok && x.build === b && x.profile === f.profile && x.scenario === sc);
    const A = of('A'), B = of('B');
    if (A.length < f.minRuns || B.length < f.minRuns) short.push(`${f.profile} ${sc}: ${A.length} runs of the base and ${B.length} of the pull request reached the game (at least ${f.minRuns} each are needed)`);
    for (const [k, label, judged] of FIGS) {
      const xa = A.map(x => x.m && x.m[k]), xb = B.map(x => x.m && x.m[k]);
      const a = { ...summary(xa), at: quantile(xa, q) }, b = { ...summary(xb), at: quantile(xb, q) };
      const row = { scenario: sc, key: k, label, judged, a, b, delta: a.at != null && b.at != null ? b.at - a.at : null };
      if (judged && row.delta != null) { row.limit = allowance(a.at, f); row.over = row.delta > row.limit; if (row.over) over.push(`${f.profile} ${sc} ${label}`); }
      rows.push(row);
    }
  }
  return { rows, over, short, rounds: results.length, profile: f.profile, q, allow, pass: !short.length && (allow || !over.length) };
}

const sec = ms => ms == null ? '–' : (ms / 1000).toFixed(2) + ' s';
const signed = ms => ms == null ? '–' : (ms > 0 ? '+' : ms < 0 ? '−' : '±') + (Math.abs(ms) / 1000).toFixed(2) + ' s';
const kb = x => x == null ? '–' : Math.round(x).toLocaleString('en-GB') + ' KB';

/* the verdict as markdown */
export function report(j, budget) {
  const f = budget.firstPaint;
  const head = j.short.length ? `Could not judge: ${j.short.join('; ')}.`
    : !j.over.length ? `Within the margin: first paint is no more than ${f.slowerPct}% or ${f.slowerMs} ms slower than the base's (p${Math.round(j.q * 100)} of ${j.rounds > 1 ? 'two rounds' : 'one round'}).`
      : `Slower than the margin (${f.slowerPct}% or ${f.slowerMs} ms): ${j.over.join(', ')}, in ${j.rounds > 1 ? 'both rounds together' : 'one round'}. ` +
        (j.allow ? 'Allowed: the pull request has the label `speed-ok`.' : 'If that is wanted, add the label `speed-ok` to the pull request and this check passes.');
  const line = r => {
    const fmt = r.key === 'kb' ? kb : sec, d = r.key === 'kb' ? (r.delta == null ? '–' : (r.delta > 0 ? '+' : r.delta < 0 ? '−' : '±') + kb(Math.abs(r.delta))) : signed(r.delta);
    const verdict = !r.judged ? '' : r.over ? `**over (${signed(r.limit).replace('+', '')} allowed)**` : `ok (${signed(r.limit).replace('+', '')} allowed)`;
    return `| ${r.scenario} | ${r.label} | ${fmt(r.a.at)} · ${fmt(r.a.median)} (${r.a.n}) | ${fmt(r.b.at)} · ${fmt(r.b.median)} (${r.b.n}) | ${d} | ${verdict} |`;
  };
  const p = `p${Math.round(j.q * 100)}`;
  return ['### Load speed', '', head, '',
    `| ${j.profile} | figure | base ${p} · median (runs) | pull request ${p} · median (runs) | change at ${p} | first paint |`, '|:--|:--|--:|--:|--:|:--|', ...j.rows.map(line), '',
    'Lab figures from test/perf/baseline.mjs on this runner: the phone profile (CPU 4× slower, slow 4G), the game in local mode, base and pull request taking turns run by run. ' +
    'cold: a first visit (the front page). warm: a returning player with a saved nation and warm caches. ' +
    `Compared at ${p}, the quicker runs: noise on a shared runner only ever adds time. Only first paint is judged; time to play and game.js are shown so a change can be seen. docs/load-speed.md explains it.`, ''].join('\n');
}

/* every round the measuring wrote into a folder, in order */
export function rounds(dir) {
  return readdirSync(dir).map(f => /^result-(\d+)\.json$/.exec(f)).filter(Boolean).sort((a, b) => a[1] - b[1])
    .map(m => JSON.parse(readFileSync(join(dir, m[0]), 'utf8')));
}

function harness(base, head, out, f, runs, tmp) {
  const args = [join(ROOT, 'test', 'perf', 'baseline.mjs'), '--pub', base, '--pub-b', head, '--profiles', f.profile, '--scenarios', f.scenarios.join(','),
    '--runs', String(runs), '--max-busy', '0', '--out', out, ...(tmp ? ['--tmp', tmp] : [])];
  return new Promise(ok => { const p = spawn(process.execPath, args, { stdio: 'inherit' }); p.on('exit', code => ok(code)); });
}

async function main(argv) {
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--allow') opt.allow = true;
    else if (['--base', '--head', '--out', '--budget', '--runs', '--judge', '--tmp'].includes(a) && argv[i + 1] != null) opt[a.slice(2)] = argv[++i];
    else throw new Error(`unknown or incomplete argument ${a}`);
  }
  const budget = loadBudget(opt.budget ? resolve(opt.budget) : BUDGET_FILE), f = budget.firstPaint;
  const summaryOut = text => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); };
  if (opt.judge) {
    const R = rounds(opt.judge);
    if (!R.length) throw new Error(`${opt.judge} holds no result-<n>.json: measure first`);
    const j = judge(R, budget, { allow: !!opt.allow }), text = report(j, budget);
    console.log(text); summaryOut(text);
    if (j.short.length) console.log(`::error title=Load speed could not be measured::${j.short.join('; ')}`);
    else if (j.over.length) console.log(j.allow ? `::warning title=First paint slower (allowed by speed-ok)::${j.over.join(', ')}`
      : `::error title=First paint slower than the margin::${j.over.join(', ')}. If that is wanted, add the label speed-ok to the pull request.`);
    return j.pass ? 0 : 1;
  }
  if (!opt.base || !opt.head || !opt.out) throw new Error('give --base <build> --head <build> --out <dir>, or --judge <dir>');
  const runs = opt.runs ? Number(opt.runs) : f.runs;
  if (!(Number.isInteger(runs) && runs >= 1)) throw new Error('--runs wants a whole number');
  mkdirSync(opt.out, { recursive: true });
  for (let n = 1; n <= 2; n++) {
    const file = join(opt.out, `result-${n}.json`);
    console.log(`\nLoad speed, round ${n}: ${runs} runs of each build, ${f.profile}, ${f.scenarios.join(' and ')}`);
    let code = await harness(resolve(opt.base), resolve(opt.head), file, f, runs, opt.tmp);
    /* a harness that stopped before measuring (it founds its test nation first, and a stalled page there ends it) is
       given one more go; a second failure fails the check */
    if (!existsSync(file)) { console.log(`\nThe harness stopped without a result (exit ${code}): once more.`); code = await harness(resolve(opt.base), resolve(opt.head), file, f, runs, opt.tmp); }
    if (!existsSync(file)) throw new Error(`the harness wrote no result (exit ${code}), twice`);
    const j = judge(rounds(opt.out), budget);
    if (j.pass || j.short.length) break;
    if (n === 1) console.log(`\nFirst paint looked slower (${j.over.join(', ')}): measuring once more before judging.`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(process.argv.slice(2)); }
  catch (e) { console.error(`load-speed: ${e && e.message || e}`); process.exitCode = 2; }
}

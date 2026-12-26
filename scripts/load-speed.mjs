// Load speed (.github/workflows/load-speed.yml; #784, docs/load-speed.md): does a pull request make the game's first
// paint slower on a phone?
//
// It runs the start-up harness (test/perf/baseline.mjs) on two builds side by side: the commit the pull request merges
// into (A, the base) and the pull request (B, the head). They take turns run by run on the same machine, so a slow or
// busy runner slows both alike, and the harness throttles a phone (CPU 4× slower, slow 4G) the same way for both. The
// verdict compares B's average first paint with A's, by the rules in scripts/load-budget.json (firstPaint):
//   - first paint (FCP) may be slower by at most `slowerPct` % of A's or `slowerMs` ms, whichever is more;
//   - and a difference over that margin counts only if chance does not explain it: were the runs dealt out to the two
//     builds at random, a difference as big would come up in at most `chancePct` % of the deals (chance() below). A
//     first paint can fall in two groups (until 26 December 2026 a returning player's came at about 0.55 s or about
//     2.3 s by chance, docs/load-speed.md), and then two builds of the same code differ by a second in a few runs;
//   - a slowdown has to show twice: when the first round is over the margin, the same runs are measured once more and
//     the verdict is taken on all rounds together; if they still cannot tell it from chance, once more, up to
//     `maxRounds` rounds. In doubt after the last, the check passes with a warning that says so;
//   - time to play (the game's page on screen, "shown"), compiling and running game.js, and the bytes downloaded are
//     reported beside it, not judged: the bundle size check (scripts/bundle-size.mjs) holds the download.
// A pull request that means to be slower: the label speed-ok passes the check, still showing the table.
//
//   node scripts/load-speed.mjs --base <build> --head <build> --out <dir> [--budget <json>] [--runs n]   measure (one to three rounds)
//   node scripts/load-speed.mjs --judge <dir> [--budget <json>] [--allow]                               the verdict, from the rounds in <dir>
//
// A build is a folder from `python build.py --out <dir>`. --judge reads every result-<n>.json the measuring wrote and
// exits 1 when first paint is over the margin (unless --allow) or a build had too few runs that reached the game.
import { readFileSync, readdirSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { summary, finite } from '../test/perf/stats.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const BUDGET_FILE = join(ROOT, 'scripts', 'load-budget.json');
/* the figures in the table: key, heading, judged */
export const FIGS = [['fcp', 'first paint', true], ['shown', 'time to play', false], ['gameExec', 'game.js runs', false], ['kb', 'KB downloaded', false]];

export function loadBudget(file = BUDGET_FILE) {
  const b = JSON.parse(readFileSync(file, 'utf8')), f = b && b.firstPaint;
  if (!f || typeof f !== 'object') throw new Error(`${file} has no firstPaint section`);
  for (const k of ['slowerPct', 'slowerMs', 'runs', 'minRuns', 'chancePct', 'maxRounds']) if (!(Number.isFinite(f[k]) && f[k] >= 0)) throw new Error(`${file}: firstPaint.${k} must be a number`);
  if (!(f.chancePct > 0 && f.chancePct < 50)) throw new Error(`${file}: firstPaint.chancePct must be above 0 and below 50`);
  if (!(Number.isInteger(f.maxRounds) && f.maxRounds >= 2)) throw new Error(`${file}: firstPaint.maxRounds must be a whole number of at least 2`);
  if (typeof f.profile !== 'string' || !Array.isArray(f.scenarios) || !f.scenarios.length) throw new Error(`${file}: firstPaint needs a profile and scenarios`);
  return b;
}

/* how much slower B's first paint may be than A's (ms) */
export const allowance = (a, f) => Math.max(a * f.slowerPct / 100, f.slowerMs);

const mean = xs => { const v = finite(xs); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/* how often chance alone makes B slower than A by as much as was measured (0 to 1): the share of 20,000 random deals of
   the same runs into two builds of these sizes whose averages differ by at least that. It asks nothing of how the runs
   are spread, so it holds for a figure in two groups too. The same runs always give the same answer (a fixed seed). */
export function chance(A, B, deals = 20000) {
  const a = finite(A), x = [...a, ...finite(B)], n = a.length, m = x.length - n;
  if (!n || !m) return 1;
  const total = x.reduce((s, v) => s + v, 0), gap = first => (total - first) / m - first / n, seen = gap(a.reduce((s, v) => s + v, 0));
  let seed = 1, hits = 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let k = 0; k < deals; k++) {
    let first = 0;
    for (let i = 0; i < n; i++) { const j = i + Math.floor(rnd() * (x.length - i)), v = x[j]; x[j] = x[i]; x[i] = v; first += v; }
    if (gap(first) >= seen - 1e-6) hits++;
  }
  return (hits + 1) / (deals + 1);
}

/* the rounds' results (what baseline.mjs writes with --out), pooled run by run → the verdict; every figure is compared
   by its average (a: the base's, b: the pull request's, each with its run count n, its quickest and its slowest).
   over: slower than the margin, and not by chance; doubt: over the margin, but chance could have done it */
export function judge(results, budget, { allow = false } = {}) {
  const f = budget.firstPaint, runs = results.flatMap(r => r.runs || []);
  const rows = [], over = [], doubt = [], short = [];
  for (const sc of f.scenarios) {
    const of = b => runs.filter(x => x.ok && x.build === b && x.profile === f.profile && x.scenario === sc);
    const A = of('A'), B = of('B');
    if (A.length < f.minRuns || B.length < f.minRuns) short.push(`${f.profile} ${sc}: ${A.length} runs of the base and ${B.length} of the pull request reached the game (at least ${f.minRuns} each are needed)`);
    for (const [k, label, judged] of FIGS) {
      const xa = A.map(x => x.m && x.m[k]), xb = B.map(x => x.m && x.m[k]);
      const a = { ...summary(xa), at: mean(xa) }, b = { ...summary(xb), at: mean(xb) };
      const row = { scenario: sc, key: k, label, judged, a, b, delta: a.at != null && b.at != null ? b.at - a.at : null };
      if (judged && row.delta != null) {
        row.limit = allowance(a.at, f); row.over = row.doubt = false;
        if (row.delta > row.limit) { row.chance = chance(xa, xb); row.over = row.chance <= f.chancePct / 100; row.doubt = !row.over; (row.over ? over : doubt).push(`${f.profile} ${sc} ${label}`); }
      }
      rows.push(row);
    }
  }
  return { rows, over, doubt, short, rounds: results.length, profile: f.profile, allow, pass: !short.length && (allow || !over.length) };
}

const sec = ms => ms == null ? '–' : (ms / 1000).toFixed(2) + ' s';
const signed = ms => ms == null ? '–' : (ms > 0 ? '+' : ms < 0 ? '−' : '±') + (Math.abs(ms) / 1000).toFixed(2) + ' s';
const kb = x => x == null ? '–' : Math.round(x).toLocaleString('en-GB') + ' KB';

const ROUNDS = ['no rounds', 'one round', 'two rounds together', 'three rounds together'];
const roundsText = n => ROUNDS[n] || `${n} rounds together`;
/* a chance as a percentage, never smaller than was looked for */
const pct = p => p < 0.001 ? 'under 0.1%' : `${(p * 100).toFixed(1)}%`;

/* the verdict as markdown */
export function report(j, budget) {
  const f = budget.firstPaint;
  const head = j.short.length ? `Could not judge: ${j.short.join('; ')}.`
    : j.doubt.length && !j.over.length ? `In doubt, so it passes: ${j.doubt.join(', ')} looked slower than the margin (${f.slowerPct}% or ${f.slowerMs} ms) in ${roundsText(j.rounds)}, but chance alone could have done it.`
    : !j.over.length ? `Within the margin: first paint is on average no more than ${f.slowerPct}% or ${f.slowerMs} ms slower than the base's (${roundsText(j.rounds)}).`
      : `Slower than the margin (${f.slowerPct}% or ${f.slowerMs} ms), and not by chance: ${j.over.join(', ')}, in ${roundsText(j.rounds)}. ` +
        (j.allow ? 'Allowed: the pull request has the label `speed-ok`.' : 'If that is wanted, add the label `speed-ok` to the pull request and this check passes.');
  const line = r => {
    const fmt = r.key === 'kb' ? kb : sec, d = r.key === 'kb' ? (r.delta == null ? '–' : (r.delta > 0 ? '+' : r.delta < 0 ? '−' : '±') + kb(Math.abs(r.delta))) : signed(r.delta);
    const allowed = r.limit == null ? '' : `${signed(r.limit).replace('+', '')} allowed`;
    const verdict = !r.judged ? '' : r.over ? `**over (${allowed}; by chance: ${pct(r.chance)})**` : r.doubt ? `in doubt (${allowed}; by chance: ${pct(r.chance)})` : `ok (${allowed})`;
    const side = x => `${fmt(x.at)} (${fmt(x.min)} to ${fmt(x.max)}, ${x.n})`;
    return `| ${r.scenario} | ${r.label} | ${side(r.a)} | ${side(r.b)} | ${d} | ${verdict} |`;
  };
  return ['### Load speed', '', head, '',
    `| ${j.profile} | figure | base: average (quickest to slowest, runs) | pull request: average (quickest to slowest, runs) | change | first paint |`, '|:--|:--|--:|--:|--:|:--|', ...j.rows.map(line), '',
    'Lab figures from test/perf/baseline.mjs on this runner: the phone profile (CPU 4× slower, slow 4G), the game in local mode, base and pull request taking turns run by run. ' +
    'cold: a first visit (the front page). warm: a returning player with a saved nation and warm caches. ' +
    `A slowdown over the margin counts when dealing the same runs out at random gives one as big in at most ${f.chancePct}% of the deals ("by chance"). Only first paint is judged; time to play and game.js are shown so a change can be seen. docs/load-speed.md explains it.`, ''].join('\n');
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
    else if (j.doubt.length) console.log(`::warning title=First paint looked slower, but chance could have done it::${j.doubt.join(', ')}`);
    return j.pass ? 0 : 1;
  }
  if (!opt.base || !opt.head || !opt.out) throw new Error('give --base <build> --head <build> --out <dir>, or --judge <dir>');
  const runs = opt.runs ? Number(opt.runs) : f.runs;
  if (!(Number.isInteger(runs) && runs >= 1)) throw new Error('--runs wants a whole number');
  mkdirSync(opt.out, { recursive: true });
  for (let n = 1; n <= f.maxRounds; n++) {
    const file = join(opt.out, `result-${n}.json`);
    console.log(`\nLoad speed, round ${n}: ${runs} runs of each build, ${f.profile}, ${f.scenarios.join(' and ')}`);
    let code = await harness(resolve(opt.base), resolve(opt.head), file, f, runs, opt.tmp);
    /* a harness that stopped before measuring (it founds its test nation first, and a stalled page there ends it) is
       given one more go; a second failure fails the check */
    if (!existsSync(file)) { console.log(`\nThe harness stopped without a result (exit ${code}): once more.`); code = await harness(resolve(opt.base), resolve(opt.head), file, f, runs, opt.tmp); }
    if (!existsSync(file)) throw new Error(`the harness wrote no result (exit ${code}), twice`);
    const j = judge(rounds(opt.out), budget);
    /* done: nothing to judge, nothing slower, or slower beyond doubt twice (what is in doubt beside it changes nothing) */
    if (j.short.length || !(j.over.length || j.doubt.length) || (j.over.length && n >= 2)) break;
    if (n < f.maxRounds) console.log(`\nFirst paint looked slower (${[...j.over, ...j.doubt].join(', ')}): measuring once more before judging.`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(process.argv.slice(2)); }
  catch (e) { console.error(`load-speed: ${e && e.message || e}`); process.exitCode = 2; }
}

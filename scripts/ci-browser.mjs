// Runs the browser suites in CI (preview.yml, job "browser"): builds the game once, then runs this machine's share of the
// suites side by side (scripts/ci-lanes.mjs: each lane has its own network, files and emulators). A failing suite does not
// stop the rest, and runs once more alone; the job fails at the end if any failed twice. Screenshots of each suite are in
// test/out/<suite>/.
//
// The suites are in test/browser-suites.json. No groups to choose there: a suite's "secs", its measured time, decides which
// machine takes it, so every machine is busy about as long. A new suite needs no secs (it counts as NEW_SECS); measure them
// all again now and then with --times. "alone": true for the rare suite that must have the machine to itself.
//
// Usage: node scripts/ci-browser.mjs 3/12      machine 3 of 12
//        node scripts/ci-browser.mjs --check   every suite is listed once, its script exists and builds first
//        node scripts/ci-browser.mjs --plan 12 which machine takes what, and how long each should take
//        node scripts/ci-browser.mjs --only toast-links,poster   these suites, on this computer
//        gh run view <run> --log | node scripts/ci-browser.mjs --times   takes the times of that run into the list
//   BROWSER_LANES=2 (how many suites at once)   NO_BUILD=1 (use the public/ there is)
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { balance, report, runLanes } from './ci-lanes.mjs';

export const BUILD = 'python3 build.py && ';
export const NEW_SECS = 60;
const START_GAP = 30;
const LIST = new URL('../test/browser-suites.json', import.meta.url);

export function problemsOf(suites, scripts) {
  const problems = [], seen = new Set();
  for (const s of suites) {
    if (seen.has(s.suite)) problems.push(`${s.suite} is listed twice`);
    seen.add(s.suite);
    const cmd = scripts[s.script];
    if (!cmd) problems.push(`${s.suite}: package.json has no script ${s.script}`);
    else if (!cmd.startsWith(BUILD)) problems.push(`${s.suite}: ${s.script} does not start with "${BUILD}"`);
    if (s.secs !== undefined && !(s.secs > 0)) problems.push(`${s.suite}: secs must be a number of seconds`);
  }
  return problems;
}
export const tasksOf = (suites, scripts) => suites.map(s => ({ id: s.suite, name: s.name, secs: s.secs || NEW_SECS, alone: !!s.alone, cmd: scripts[s.script].slice(BUILD.length) }));

/* the times a run printed ("✔ poster (38s)", report() in ci-lanes.mjs), over those in the list; a suite not in it keeps its own */
export function withTimes(suites, log) {
  const secs = new Map([...log.matchAll(/✔ ([a-z0-9-]+) \((\d+)s\)\s*$/gm)].map(m => [m[1], Math.max(1, +m[2])]));
  return suites.map(s => (secs.has(s.suite) ? { ...s, secs: secs.get(s.suite) } : s));
}
export const listText = suites => '[\n' + suites.map(s => ' ' + JSON.stringify(s)).join(',\n') + '\n]\n';

async function main() {
  const suites = JSON.parse(readFileSync(LIST, 'utf8')), scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;
  const [arg, val] = process.argv.slice(2), problems = problemsOf(suites, scripts), lanes = +(process.env.BROWSER_LANES || 2);
  if (problems.length) { for (const p of problems) console.error('::error::' + p); return 1; }
  if (arg === '--check') { console.log(`${suites.length} browser suites, ${Math.round(suites.reduce((n, s) => n + (s.secs || NEW_SECS), 0) / 60)} minutes one after another`); return 0; }
  if (arg === '--times') { writeFileSync(LIST, listText(withTimes(suites, readFileSync(0, 'utf8')))); return 0; }
  const tasks = tasksOf(suites, scripts);
  if (arg === '--plan') {
    balance(tasks, +val).forEach((g, i) => console.log(`${i + 1}: ${g.secs}s of suites, about ${Math.round(Math.max(g.secs / lanes, ...g.tasks.map(t => t.secs)))}s in ${lanes} lanes: ${g.tasks.map(t => t.id).join(' ')}`));
    return 0;
  }
  let mine, title;
  const m = /^(\d+)\/(\d+)$/.exec(arg || '');
  if (m && +m[1] >= 1 && +m[1] <= +m[2]) { mine = balance(tasks, +m[2])[m[1] - 1].tasks; title = `Browser suites, machine ${m[1]} of ${m[2]}`; }
  else if (arg === '--only') { const want = (val || '').split(','); mine = tasks.filter(t => want.includes(t.id)); title = 'Browser suites'; for (const w of want) if (!mine.some(t => t.id === w)) console.error(`no suite ${w}`); }
  if (!mine || !mine.length) { console.error('::error::say which machine this is (3/12), or --only <suites>'); return 1; }
  if (!process.env.NO_BUILD) {
    console.log(`::group::Build the game once for ${mine.length} suites`);
    const built = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['build.py'], { stdio: 'inherit' }).status;
    console.log('::endgroup::');
    if (built !== 0) { console.error('::error::the build failed'); return 1; }
  }
  return report(title, await runLanes(mine, { lanes, gap: START_GAP }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(await main());

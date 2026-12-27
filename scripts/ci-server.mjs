// Runs every check without a browser in CI (preview.yml, job "rules"): the quick tests, the generated files' checks, and
// the suites that test the rules, the referee and the server on the emulators. Side by side, as the browser suites
// (scripts/ci-lanes.mjs). "secs" is what each took on GitHub on 22 December 2026: the longest starts first.
// Usage: node scripts/ci-server.mjs [--only rules,referee]   SERVER_LANES=3 (how many at once)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { report, runLanes } from './ci-lanes.mjs';

const TASKS = [
  { id: 'quick', name: 'Quick tests: the currency engine, the game’s rules and the server’s, without emulators', script: 'test:fx', secs: 264 },
  { id: 'admin', name: 'Admin operations, region controls and the statistics job', script: 'test:admin', secs: 227 },
  { id: 'civic', name: 'Guest recovery and authoritative politics', script: 'test:civic', secs: 198 },
  { id: 'rules', name: 'The rules, and the daily currency job on the emulator', script: 'test:rules', secs: 79 },
  { id: 'shop', name: 'The shop’s server against a stand-in for Paddle, and the support inbox against one for Resend', script: 'test:shop-backend', secs: 65 },
  { id: 'parpari', name: 'Par Pari on the emulators', script: 'test:parpari', secs: 39 },
  { id: 'efo-e2e', name: 'The Frontier Orchestrator on the emulators', script: 'test:efo-e2e', secs: 33 },
  { id: 'civic-engine', name: 'Verify the generated Assembly engine', cmd: 'node tools/build-civic.mjs --check', secs: 26 },
  { id: 'market', name: 'Nation market transactions and recovery', script: 'test:market-firestore', secs: 25 },
  { id: 'referee', name: 'The referee on the emulators', script: 'test:referee', secs: 25 },
  { id: 'certamen', name: 'Certamen on the emulators', script: 'test:certamen', secs: 21 },
  { id: 'flagup', name: 'Flag Studio uploads on the emulators', script: 'test:flagup', secs: 18 },
  { id: 'server-pages', name: 'Pages kept on the server, on the emulators', script: 'test:server-pages', secs: 20 },
  { id: 'server-steps', name: 'Steps kept on the server, on the emulators', script: 'test:server-steps', secs: 25 },
  { id: 'efo-firestore', name: 'The Frontier Orchestrator’s records on the emulator', script: 'test:efo-firestore', secs: 8 },
  { id: 'mail', name: 'Letters by post on the emulators', script: 'test:mail', secs: 30 },
  { id: 'symbols', name: 'The votes on regions’ symbols on the emulators', script: 'test:symbols', secs: 30 },
  { id: 'balance', name: 'Citadel Ares balance simulation, 1,000 battles with the stand-in numbers', cmd: 'node tools/ca-balance.mjs --check', secs: 1 },
  { id: 'forbidden-rules', name: 'Verify the Forbidden Reach’s generated rules', cmd: 'node tools/forbidden-rules.mjs --check', secs: 1 },
];

export function serverTasks(scripts) {
  return TASKS.map(({ script, ...t }) => {
    if (script && !scripts[script]) throw new Error('package.json has no script ' + script);
    return { ...t, cmd: script ? scripts[script] : t.cmd };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = serverTasks(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts);
  const only = process.argv[2] === '--only' ? process.argv[3].split(',') : null, tasks = only ? all.filter(t => only.includes(t.id)) : all;
  process.exit(report('Rules, server and quick tests', await runLanes(tasks, { lanes: +(process.env.SERVER_LANES || 3) })));
}

// Runs test suites side by side on one machine, in "lanes" (scripts/ci-browser.mjs, scripts/ci-server.mjs). Most of a
// suite's time is waiting (a clock tick, one post a minute), so a runner's four cores can carry two browser suites
// at once. Not three: on 23 December 2026 that took the load to 15, each suite 1.6 times as long, and seventeen past a limit.
//
// What keeps suites apart:
// - Ports. The Firebase emulators, the tests and the built page all use fixed ports (8080, 9099, 5001, 5000), so on Linux
//   every lane has a network of its own (ip netns): the same ports in each, and a way out to the internet through the
//   machine (Google's sign-in window loads its script from there). Where that cannot be made (Windows, a Mac, no sudo)
//   only one suite with emulators runs at a time, the rest beside it.
// - Files. A suite may write in public/ (a deploy while the game is open) or leave logs, so on Linux every lane but the
//   first works in a copy of the repository, its node_modules links to the original's.
//
// A suite marked alone waits until the others are done and then has the machine to itself: one that times the browser's own
// machinery (sw-cache: when Chrome stops and starts a service worker) rather than the game. It holds up every lane, so it
// counts double where the suites are divided.
//
// A suite that fails runs once more, alone, when the others are done: as before lanes, nothing beside it. If it passes
// then, the job passes and says so in a warning, so a suite that needs this again and again is seen.
import { appendFileSync, cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const MAX_SECS = 15 * 60;   /* a suite that hangs is stopped, so its log is still printed and the rest still run */
const usesPorts = t => /emulators:(exec|start)/.test(t.cmd);

/* what a suite takes of a machine with two lanes: one that runs alone keeps the other lane empty as well */
export const cost = t => t.secs * (t.alone ? 2 : 1);
/* n groups of about the same total: the longest suite first, each to the group with the least so far */
export function balance(tasks, n) {
  const groups = Array.from({ length: n }, () => ({ secs: 0, tasks: [] }));
  for (const t of [...tasks].sort((a, b) => cost(b) - cost(a) || (a.id < b.id ? -1 : 1))) {
    const g = groups.reduce((m, x) => (x.secs < m.secs ? x : m));
    g.tasks.push(t); g.secs += cost(t);
  }
  return groups;
}

/* the next task a lane may take: the longest left, but never a second suite with emulators where they would share ports */
export function nextTask(queue, running, apart) {
  const i = queue.findIndex(t => apart || !usesPorts(t) || !running.some(usesPorts));
  return i < 0 ? null : queue.splice(i, 1)[0];
}

/* when a suite may start its emulators, given when the last one did: starting them and opening the first page is the
   heaviest part of a browser suite, so two never do that at the same moment (milliseconds) */
export const startAt = (now, last, gap) => Math.max(now, last + gap);

function modulesDirs(root) {
  const out = [];
  const walk = (rel, depth) => {
    for (const e of readdirSync(path.join(root, rel), { withFileTypes: true })) {
      if (e.name === '.git' || !(e.isDirectory() || e.isSymbolicLink())) continue;
      const r = path.join(rel, e.name);
      if (e.name === 'node_modules') out.push(r);
      else if (depth < 3 && e.isDirectory()) walk(r, depth + 1);
    }
  };
  walk('', 0);
  return out;
}

/* a network for lane i (run as root): its own loopback, so its own ports, and out through the machine: a cable between the
   two (10.77.i.1 here, 10.77.i.2 in the lane), the machine passing its traffic on, and name servers it can reach (the
   machine's own listens on a loopback the lane does not have). Docker on GitHub's machines drops what it does not know, so
   the lanes' traffic is let through by name */
export const netUp = i => `set -e
ip netns add edictum${i}
ip -n edictum${i} link set lo up
ip link add edlane${i} type veth peer name eth0 netns edictum${i}
ip addr add 10.77.${i}.1/24 dev edlane${i}
ip link set edlane${i} up
ip -n edictum${i} addr add 10.77.${i}.2/24 dev eth0
ip -n edictum${i} link set eth0 up
ip -n edictum${i} route add default via 10.77.${i}.1
sysctl -qw net.ipv4.ip_forward=1
iptables -I FORWARD -s 10.77.${i}.0/24 -j ACCEPT
iptables -I FORWARD -d 10.77.${i}.0/24 -j ACCEPT
iptables -t nat -A POSTROUTING -s 10.77.${i}.0/24 ! -o edlane${i} -j MASQUERADE
mkdir -p /etc/netns/edictum${i}
printf 'nameserver 8.8.8.8\\nnameserver 1.1.1.1\\n' > /etc/netns/edictum${i}/resolv.conf
`;
const netDown = i => `ip netns del edictum${i}; ip link del edlane${i} 2>/dev/null; rm -rf /etc/netns/edictum${i}`;
const asRoot = script => spawnSync('sudo', ['-n', 'bash', '-c', script], { stdio: 'inherit' }).status === 0;

function makeLane(i, root, base, netns) {
  const lane = { i, dir: root, ns: null };
  if (netns) {
    if (!asRoot(netUp(i))) return null;
    lane.ns = 'edictum' + i;
    lane.tmp = path.join(base, 'tmp' + i); mkdirSync(lane.tmp);   /* the emulators leave a file named after the project in it */
    if (i > 0) {
      lane.dir = path.join(base, 'lane' + i);
      const skip = new Set(['.git', 'node_modules']);
      cpSync(root, lane.dir, { recursive: true, verbatimSymlinks: true, filter: f => !skip.has(path.basename(f)) });
      for (const m of modulesDirs(root)) { mkdirSync(path.dirname(path.join(lane.dir, m)), { recursive: true }); symlinkSync(path.join(root, m), path.join(lane.dir, m), 'dir'); }
      if (existsSync(path.join(root, '.git', 'HEAD'))) writeFileSync(path.join(lane.dir, '.git'), `gitdir: ${path.join(root, '.git')}\n`);   /* a test that asks git still can */
    }
  }
  return lane;
}

/* the command as this user, in the lane's network and folder. sudo cleans PATH, so it is passed by name */
function launch(lane, t, log) {
  const linux = process.platform === 'linux', shell = linux ? '/bin/bash' : 'bash';
  const env = { ...process.env, ...t.env, TEST_OUT: path.join(lane.dir, 'test', 'out', t.id), PATH: `${path.join(lane.dir, 'node_modules', '.bin')}${path.delimiter}${process.env.PATH}` };
  if (lane.tmp) env.TMPDIR = lane.tmp;
  mkdirSync(env.TEST_OUT, { recursive: true });
  const inner = linux ? ['timeout', '-k', '20', String(MAX_SECS), shell, '-c', t.cmd] : [shell, '-c', t.cmd];
  const args = lane.ns
    ? ['sudo', '-n', '-E', 'ip', 'netns', 'exec', lane.ns, 'setpriv', '--reuid', String(process.getuid()), '--regid', String(process.getgid()), '--init-groups',
       'env', 'PATH=' + env.PATH, 'HOME=' + os.homedir(), 'TEST_OUT=' + env.TEST_OUT, 'TMPDIR=' + env.TMPDIR, ...inner]
    : inner;
  return new Promise(done => {
    const out = createWriteStream(log), p = spawn(args[0], args.slice(1), { cwd: lane.dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.pipe(out, { end: false }); p.stderr.pipe(out, { end: false });
    p.on('error', e => { out.end(String(e)); done(1); });
    p.on('close', code => { out.end(() => done(code ?? 1)); });
  });
}

/* a suite's screenshots, wherever it put them, to the repository's test/out/<suite>/ */
function keepShots(lane, t, root) {
  const from = path.join(lane.dir, 'test', 'out'), to = path.join(root, 'test', 'out', t.id);
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  const own = path.join(from, t.id);
  if (own !== to && existsSync(own)) { cpSync(own, to, { recursive: true }); rmSync(own, { recursive: true, force: true }); }
  /* the few suites that do not read TEST_OUT write straight into test/out (only sure to be theirs in a lane of its own) */
  if (lane.dir !== root || lane.alone) for (const f of readdirSync(from)) if (f.endsWith('.png')) renameSync(path.join(from, f), path.join(to, f));
}

const inActions = !!process.env.GITHUB_ACTIONS;
const mb = () => Math.round(os.freemem() / 1048576);

/* runs every task ({id, name, cmd, secs, alone?, env?}), gap seconds or more between two that start emulators; returns [{id, name, ok, again, secs}] in the order they ended */
export async function runLanes(tasks, { lanes = 1, gap = 0, root = process.cwd() } = {}) {
  const base = mkdtempSync(path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'lanes-'));
  let apart = inActions && process.platform === 'linux', made = [];
  if (apart) {
    for (let i = 0; i < lanes; i++) { const l = makeLane(i, root, base, true); if (!l) { apart = false; break; } made.push(l); }
    if (!apart) console.log('::warning::no network of its own for each lane: suites with emulators run one at a time');
  }
  if (!apart) made = Array.from({ length: lanes }, (_, i) => makeLane(i, root, base, false));
  for (const l of made) l.alone = lanes === 1;

  /* the emulator's own file once, before several suites could fetch it at the same time (nothing to do when it is there) */
  if (tasks.some(usesPorts)) spawnSync(process.execPath, ['-e', "require('firebase-tools/lib/emulator/downloadableEmulators').downloadIfNecessary('firestore').catch(e => console.log('::warning::' + e.message))"], { cwd: root, stdio: 'inherit' });

  const queue = tasks.filter(t => !t.alone).sort((a, b) => b.secs - a.secs), running = [], results = [];
  const one = async (lane, t, again) => {
    const log = path.join(base, `${t.id}${again ? '-again' : ''}.log`), t0 = Date.now();
    console.log(`▶ ${t.name} (lane ${lane.i + 1}${again ? ', once more, alone' : ''}; ${running.length} running, load ${os.loadavg()[0].toFixed(1)}, ${mb()} MB free)`);
    const code = await launch(lane, t, log), secs = Math.round((Date.now() - t0) / 1000);
    keepShots(lane, t, root);
    console.log(`::group::${code === 0 ? '✔' : '✖'} ${t.name} (${secs}s)`);
    process.stdout.write(readFileSync(log)); console.log('\n::endgroup::');
    return { id: t.id, name: t.name, ok: code === 0, secs, again: !!again };
  };
  const failed = [];
  let wake = [], lastStart = -Infinity;
  const lane = async l => {
    for (;;) {
      const t = nextTask(queue, running, apart);
      if (!t) { if (!queue.length) return; await new Promise(r => wake.push(r)); continue; }
      running.push(t);
      if (usesPorts(t)) { const now = Date.now(); lastStart = startAt(now, lastStart, gap * 1000); if (lastStart > now) await new Promise(r => setTimeout(r, lastStart - now)); }
      const r = await one(l, t);
      running.splice(running.indexOf(t), 1);
      if (r.ok) results.push(r); else failed.push([t, r]);
      wake.splice(0).forEach(f => f());
    }
  };
  await Promise.all(made.map(lane));
  for (const t of tasks) if (t.alone) { const r = await one(made[0], t); if (r.ok) results.push(r); else failed.push([t, r]); }
  for (const [t, r] of failed) {
    const a = await one(made[0], t, true);
    results.push({ ...a, secs: r.secs + a.secs });
    if (a.ok) console.log(`::warning title=Passed the second time::${t.name} failed the first time and passed when it ran once more, alone. If this returns, the suite needs a fix.`);
    else console.error(`::error title=Suite failed::${t.name} failed twice, the second time alone`);
  }
  if (apart) for (const l of made) asRoot(netDown(l.i));
  rmSync(base, { recursive: true, force: true });
  return results;
}

/* the list at the end of the log, and the same as a table in the run's summary; the exit code */
export function report(title, results) {
  const say = r => (!r.ok ? '❌ failed twice' : r.again ? '⚠️ passed the second time' : '✅ passed');
  console.log('\n' + results.map(r => `${r.ok ? '✔' : '✖'} ${r.id} (${r.secs}s)${r.again ? ' ' + say(r) : ''}`).join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${title}\n\n| Suite | Result | Time |\n|---|---|---|\n${results.map(r => `| ${r.name} | ${say(r)} | ${r.secs}s |`).join('\n')}\n`);
  const bad = results.filter(r => !r.ok);
  if (bad.length) console.error(`::error::${bad.length} of ${results.length} suites failed: ${bad.map(r => r.name).join('; ')}`);
  return bad.length ? 1 : 0;
}

// Deployment Operations (docs/deploy-ops.md): the admin portal's view of the release train, worked out from GitHub's own
// records of the Deploy workflow (.github/workflows/deploy.yml). Nothing here runs a deploy or changes one.
//
// This file is the pure part, shared by the watcher (scripts/deploy-ops.mjs, run by .github/workflows/deploy-ops.yml)
// and its tests: how a Deploy run's steps read as a train's stages, what a change touches, which pull requests a train
// carried, why it left, the state of each pull request waiting, the system's health, and the figures over a period.
// It imports nothing, so the watcher's job (jobs/stats packages) and the referee's functions can both load it.
//
// A train is a Deploy run that departed: its "Check the release train" step said go, so it went on to build and deploy.
// A run the train held (a merge between slots), one skipped as not main's newest, or one with nothing new, is not a train.
// Trains are numbered EDR-0001, EDR-0002… (Edictum Deployment Release) in the order they departed, once, by the watcher.

export const REPO = 'simmeh024/edictumgame';
export const DEPLOY_WF = 'deploy.yml';
export const OPS_WF = 'deploy-ops.yml';
/* the release train began with PR #1062 (11 Dec 2026, about 15:05 UTC): before it, every merge to main deployed */
export const TRAIN_SINCE = Date.parse('2026-12-11T15:00:00Z');
export const DEFAULT_SLOTS = [0, 6, 12, 18];
export const MIN = 60e3, HOUR = 36e5, DAY = 864e5;
export const edrOf = n => n > 0 ? 'EDR-' + String(n).padStart(4, '0') : '';

/* The Deploy job's steps, by the names deploy.yml gives them (test/deploy-ops.test.mjs holds the two together). */
export const STEP = {
  settings: 'Check the repository settings', checkout: 'Check out', newest: "Check that this is main's newest commit",
  train: 'Check the release train', node: 'Set up Node.js', install: 'Install the pinned packages', build: 'Build public/',
  reach: 'Check the Forbidden Reach database', fn: 'Deploy the referee', rules: 'Deploy the Firestore rules and indexes',
  host: 'Deploy the site to Firebase Hosting', desk: "Move the bug desk's tickets on the train" };
const KEY_OF = Object.fromEntries(Object.entries(STEP).map(([k, v]) => [v, k]));

/* The stages a train passes, each made of steps the workflow really has. Boarding is the time before the run (pull
   requests merged and waiting); verification is the watcher's own check of the live site after Hosting (verifyOf). */
export const STAGES = [
  ['board', 'Boarding'], ['depart', 'Departure'], ['build', 'Building'], ['check', 'Pre-flight check'],
  ['deploy', 'Deploying'], ['verify', 'Production verification'], ['arrive', 'Arrival']];
const STAGE_STEPS = { depart: ['settings', 'checkout', 'newest', 'train'], build: ['node', 'install', 'build'], check: ['reach'], deploy: ['fn', 'rules', 'host'] };
export const STAGE_OF_STEP = Object.fromEntries(Object.entries(STAGE_STEPS).flatMap(([s, L]) => L.map(k => [k, s])));
/* the three parts that change production, in the order the train deploys them */
export const PARTS = [['fn', 'functions', 'Cloud Functions'], ['rules', 'rules', 'Firestore rules and indexes'], ['host', 'hosting', 'Firebase Hosting']];

/* What a change touches, by the files it changes. The train always deploys every part (AGENTS.md: never only part of
   it), so this says which parts the change will really alter, not which are deployed. Bits, for the index. */
export const COMPONENTS = [
  ['hosting', 'Frontend application (Hosting)'], ['assets', 'Static assets (Hosting)'], ['functions', 'Cloud Functions'],
  ['rules', 'Firestore security rules'], ['indexes', 'Firestore indexes'], ['reach', 'Forbidden Reach database'],
  ['pipeline', 'Deploy pipeline and jobs (live on merge)'], ['none', 'No runtime effect (tests, docs, tools)']];
export const COMP_BIT = Object.fromEntries(COMPONENTS.map(([k], i) => [k, 1 << i]));
const ASSET = /\.(png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp3|ogg|wav|webm|mp4)$/i;
export function componentOf(path) {
  const p = String(path || '');
  if (p.startsWith('functions/')) return 'functions';
  if (p === 'firestore.rules') return 'rules';
  if (p === 'firestore.indexes.json') return 'indexes';
  if (p === 'firestore.forbidden.rules' || p === 'firebase.forbidden.json') return 'reach';
  if (p.startsWith('.github/') || p.startsWith('jobs/') || p.startsWith('scripts/')) return 'pipeline';
  if (/^(src|game)\//.test(p) && ASSET.test(p)) return 'assets';
  if (/^(src|game)\//.test(p) || ['build.py', 'firebase.json', 'package.json', 'package-lock.json'].includes(p)) return 'hosting';
  return 'none';
}
export const scopeBits = files => (files || []).reduce((b, f) => b | COMP_BIT[componentOf(f && f.filename !== undefined ? f.filename : f)], 0);
export const scopeKeys = bits => COMPONENTS.filter(([k]) => bits & COMP_BIT[k]).map(([k]) => k);

/* ── a Deploy run's steps ── */
const ms = t => { const v = Date.parse(t || ''); return Number.isFinite(v) ? v : 0; };
const ENDED = ['success', 'failure', 'cancelled', 'timed_out', 'skipped', 'neutral', 'action_required', 'stale'];
/* the run's own steps, by key: {k, st ('queued'|'running'|'done'), c (conclusion), a (started ms), b (ended ms)} */
export function stepsOf(jobs) {
  const out = {};
  for (const j of Array.isArray(jobs) ? jobs : []) for (const s of (j && j.steps) || []) {
    const k = KEY_OF[s && s.name]; if (!k) continue;
    out[k] = { k, st: s.status === 'completed' ? 'done' : s.status === 'in_progress' ? 'running' : 'queued', c: s.status === 'completed' ? String(s.conclusion || '') : '', a: ms(s.started_at), b: s.status === 'completed' ? ms(s.completed_at) : 0 };
  }
  return out;
}
/* did the train leave? true when the steps after the train check ran, false when they were skipped (held, nothing new,
   not main's newest, settings missing) or the run stopped before them, null while it is still deciding */
export function wentOf(steps, runDone) {
  const t = steps.train, n = steps.node;
  if (n && n.st !== 'queued' && n.c !== 'skipped') return true;
  if (n && n.c === 'skipped') return false;
  if (t && t.st === 'done' && t.c !== 'success') return false;
  if (runDone) return false;
  return null;
}
/* the stage a running train is in, and the step: the first step not yet done (or the one running) */
export function whereOf(steps) {
  const order = ['settings', 'checkout', 'newest', 'train', 'node', 'install', 'build', 'reach', 'fn', 'rules', 'host', 'desk'];
  for (const k of order) { const s = steps[k]; if (s && s.st !== 'done') return { stage: k === 'desk' ? 'verify' : STAGE_OF_STEP[k], step: k }; }
  return { stage: 'verify', step: '' };
}
/* The outcome of a train whose run has ended. arrived: Hosting went live. partial: production changed in part (the
   functions or the rules went out, the site did not): the functions may be ahead of the page. failed: it stopped
   before deploying anything (a build or a check). cancelled: the run was stopped or ran out of time.
   modified: 'yes' a part went live, 'maybe' a part began and failed (a functions deploy can fail after some functions
   were updated), 'no' nothing of production was touched. */
export function outcomeOf(steps, conclusion) {
  const c = k => steps[k] && steps[k].c;
  const modified = c('fn') === 'success' || c('rules') === 'success' || c('host') === 'success' ? 'yes'
    : ['fn', 'rules', 'host'].some(k => c(k) === 'failure' || c(k) === 'cancelled') ? 'maybe' : 'no';
  const order = ['settings', 'checkout', 'newest', 'train', 'node', 'install', 'build', 'reach', 'fn', 'rules', 'host'];
  const bad = order.find(k => ['failure', 'cancelled', 'timed_out'].includes(c(k)));
  const fail = bad ? { stage: STAGE_OF_STEP[bad], step: bad } : null;
  if (c('host') === 'success') return { st: 'arrived', modified, fail: null };
  if (conclusion === 'cancelled' || conclusion === 'timed_out') return { st: 'cancelled', modified, fail };
  return { st: modified === 'no' ? 'failed' : 'partial', modified, fail };
}
/* each stage's times from its steps: {a, b} in ms (0 when not reached) */
export function stageTimes(steps) {
  const out = {};
  for (const [s, L] of Object.entries(STAGE_STEPS)) {
    const got = L.map(k => steps[k]).filter(x => x && x.c !== 'skipped' && (x.a || x.b));
    if (!got.length) continue;
    const a = Math.min(...got.map(x => x.a || x.b)), done = got.length === L.length && got.every(x => x.st === 'done');
    out[s] = { a, b: done ? Math.max(...got.map(x => x.b)) : 0 };
  }
  return out;
}
/* each production part's status and time: {functions: {st, a, b}, …}; st 'waiting'|'running'|'ok'|'failed'|'skipped' */
export function partsOf(steps) {
  const out = {};
  for (const [k, key] of PARTS) {
    const s = steps[k];
    out[key] = !s ? { st: 'waiting', a: 0, b: 0 } : { st: s.st === 'running' ? 'running' : s.st === 'queued' ? 'waiting' : s.c === 'success' ? 'ok' : s.c === 'skipped' ? 'skipped' : 'failed', a: s.a, b: s.b };
  }
  return out;
}

/* ── why a train left ── */
export const KIND = {
  bell: 'Scheduled slot (the bell)', cron: 'Scheduled slot (back-up schedule)', slot: 'First merge after a slot',
  now: '[deploy now] in the merge', hotfix: 'Hotfix label', hand: 'Run workflow (by hand)', retry: 'Re-run of a failed deploy',
  merge: 'Merge (before the release train)' };
/* planned departures; the rest (deploy now, hotfix, by hand, a re-run) were asked for outside the timetable */
export const PLANNED = ['bell', 'cron', 'slot', 'merge'];
/* Worked out from facts GitHub keeps, documented in docs/deploy-ops.md: a Run workflow within five minutes after a slot's
   time is the bell (functions/train-bell.js rings at the slot's minute; GitHub does not say which inputs a run had). */
export function kindOf({ event, attempt = 1, created, message = '', hotfix = false, slots = DEFAULT_SLOTS }) {
  if (attempt > 1) return 'retry';
  if (created && created < TRAIN_SINCE) return 'merge';
  if (event === 'workflow_dispatch') {
    const d = new Date(created || 0), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    return slots.some(h => m >= h * 60 && m < h * 60 + 5) ? 'bell' : 'hand';
  }
  if (event === 'schedule') return 'cron';
  if (/\[deploy now\]/i.test(String(message || ''))) return 'now';
  if (hotfix) return 'hotfix';
  return 'slot';
}

/* ── the pull requests a train carried, from the commits between the live commit and its own ── */
export function prsOfCommits(commits) {
  const out = new Map();
  for (const c of Array.isArray(commits) ? commits : []) {
    const msg = String((c && c.commit && c.commit.message) || ''), first = msg.split('\n')[0];
    let m = /^Merge pull request #(\d+) from \S+/.exec(first), n = 0, ti = '';
    if (m) { n = +m[1]; ti = msg.split('\n').slice(1).map(s => s.trim()).find(Boolean) || ''; }
    else if ((m = /^(.*) \(#(\d+)\)$/.exec(first))) { n = +m[2]; ti = m[1]; }
    if (!n || out.has(n)) continue;
    out.set(n, { n, ti: clip(ti, 200), by: clip(c.author && c.author.login || c.commit && c.commit.author && c.commit.author.name, 40), t: ms(c.commit && c.commit.committer && c.commit.committer.date) });
  }
  return [...out.values()].sort((a, b) => a.n - b.n);
}
export const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
/* a pull request as the page shows it, from GitHub's pull request record */
export function prOf(p) {
  const lb = ((p && p.labels) || []).map(l => clip(l && l.name || l, 30)).filter(Boolean).slice(0, 5);
  const rv = /Reverts [\w.-]+\/[\w.-]+#(\d+)/.exec(String(p && p.body || ''));
  return { n: +p.number || 0, ti: clip(p.title, 200) || '(no title)', by: clip(p.user && p.user.login, 40), lb,
    o: ms(p.created_at), m: ms(p.merged_at), br: clip(p.head && p.head.ref, 80), sha: String(p.merge_commit_sha || ''),
    hot: lb.some(l => l.toLowerCase() === 'hotfix'), ...(rv ? { rv: +rv[1] } : {}) };
}
/* the pull requests merged into main after the live commit (sha, its time t), oldest first: the train now boarding */
export function boardOf(pulls, live) {
  if (!live || !live.sha || !(live.t > 0)) return null;
  return (pulls || []).filter(p => p && p.merged_at && (!p.base || p.base.ref === 'main') && p.merge_commit_sha !== live.sha && ms(p.merged_at) > live.t)
    .map(prOf).sort((a, b) => a.m - b.m || a.n - b.n);
}
/* a revert's target: the pull request it names in its body, else one whose title it quotes */
export function revertOf(pr, known) {
  if (pr.rv) return pr.rv;
  const m = /^Revert "(.+)"$/.exec(pr.ti || ''); if (!m) return 0;
  const hit = (known || []).find(k => k.ti === m[1]); return hit ? hit.n : 0;
}

/* ── an open pull request on its way to the train ── */
/* the checks on its newest commit: st 'pending'|'success'|'failure'|'none' */
export function ciOf(checkRuns) {
  const L = (Array.isArray(checkRuns) ? checkRuns : []).filter(c => c && c.name);
  if (!L.length) return { st: 'none', ok: 0, bad: 0, run: 0, fails: [] };
  const latest = new Map(); for (const c of L) { const o = latest.get(c.name); if (!o || ms(c.started_at) >= ms(o.started_at)) latest.set(c.name, c); }
  const all = [...latest.values()], bad = all.filter(c => c.status === 'completed' && ['failure', 'timed_out', 'cancelled', 'action_required', 'startup_failure'].includes(c.conclusion));
  const run = all.filter(c => c.status !== 'completed').length, ok = all.length - bad.length - run;
  return { st: bad.length ? 'failure' : run ? 'pending' : 'success', ok, bad: bad.length, run, fails: bad.map(c => clip(c.name, 60)).slice(0, 3) };
}
/* Where an open pull request stands: checks (awaiting checks), blocked (draft, conflicts, failed checks), or ready (every
   check passed and it merges cleanly: it boards the next train as soon as it is merged). */
export function openStateOf({ draft, ci, mergeable }) {
  if (draft) return { st: 'blocked', why: 'draft' };
  if (mergeable === 'dirty') return { st: 'blocked', why: 'conflicts with main' };
  if (ci && ci.st === 'failure') return { st: 'blocked', why: 'checks failed' + (ci.fails && ci.fails.length ? ': ' + ci.fails.join(', ') : '') };
  if (!ci || ci.st === 'pending' || ci.st === 'none') return { st: 'checks', why: ci && ci.run ? `${ci.run} running` : 'no checks yet' };
  if (mergeable === 'blocked') return { st: 'checks', why: 'waiting for a required check or a review' };
  return { st: 'ready', why: '' };
}

/* ── the slots ── */
const dayOf = t => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export function slotsOf(raw) {
  const s = String(raw == null ? '' : raw).trim().toLowerCase();
  if (!s) return DEFAULT_SLOTS;
  if (s === 'off') return [];
  const h = s.split(/[\s,]+/).filter(Boolean).map(Number);
  return h.length && h.every(x => Number.isInteger(x) && x >= 0 && x <= 23) ? [...new Set(h)].sort((a, b) => a - b) : DEFAULT_SLOTS;
}
export function slotStart(now, slots = DEFAULT_SLOTS) {
  if (!slots.length) return 0;
  const day = dayOf(now), h = slots.filter(x => day + x * HOUR <= now);
  return h.length ? day + h[h.length - 1] * HOUR : day - DAY + slots[slots.length - 1] * HOUR;
}
export function nextSlot(now, slots = DEFAULT_SLOTS) {
  if (!slots.length) return 0;
  const day = dayOf(now), h = slots.find(x => day + x * HOUR > now);
  return h !== undefined ? day + h * HOUR : day + DAY + slots[0] * HOUR;
}

/* ── how long a train takes: the median of the last ten arrived since the release train, three at least ── */
const median = L => { const s = L.filter(x => Number.isFinite(x)).sort((a, b) => a - b); if (!s.length) return null; const i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
export { median };
export function etaOf(rows) {
  const done = (rows || []).filter(r => r.s === 'arrived' && !r.x && r.u > 0).slice(0, 10);
  return done.length >= 3 ? Math.round(median(done.map(r => r.u))) : null;
}

/* ── health: is everything all right? ── */
/* The system's state, most urgent first. wf: the Deploy workflow's state on GitHub; active: the train under way; last:
   the newest train's index row; ver: the watcher's look at the live site; board: the pull requests waiting.
   Late: twenty minutes without a departure, from the slot's time or, when no bell or schedule has checked the slot and
   something was merged later in it, from the merge of the one waiting longest: that merge's own Deploy run takes it.
   checked: when a bell or schedule run last checked the train and deployed nothing (ms); once it has checked this slot,
   the slot has had its turn and what was merged after it waits for the next slot (scripts/release-train.mjs), so it is
   not late. */
export function healthOf({ wf, active, last, ver, board, now, slots = DEFAULT_SLOTS, lastDepart = 0, checked = 0 }) {
  if (wf && wf !== 'active') return { st: 'suspended', x: 'Departures are suspended: the Deploy workflow is switched off on GitHub, so nothing deploys until it is resumed.' };
  if (active) return { st: 'deploying', x: `${active.e || 'A train'} is on its way.` };
  if (last && (last.s === 'failed' || last.s === 'partial' || last.s === 'cancelled')) {
    const what = last.s === 'partial' ? 'stopped half-way: production was changed in part' : last.s === 'cancelled' ? 'was cancelled' + (last.m === 'yes' ? ' after changing production' : '') : 'failed before deploying';
    return { st: last.s === 'failed' ? 'failed' : 'partial', x: `${last.e || 'The last train'} ${what}. The next departure tries again.` };
  }
  if (ver && ver.ok === false && now - (ver.since || now) > 10 * MIN) return { st: 'mismatch', x: `The live site serves ${String(ver.c || 'an unnamed build').slice(0, 7)}, not the last train's commit.` };
  const s = slotStart(now, slots);
  const due = board && board.length ? Math.max(s, Math.min(...board.map(p => p.m || 0))) : 0;
  if (s && due && now - due > 20 * MIN && lastDepart < s && !(checked >= s)) return { st: 'late', x: `The ${new Date(s).toISOString().slice(11, 16)} UTC train has not left, with ${board.length} waiting.` };
  return { st: 'ok', x: board && board.length ? `${board.length} waiting for the next train.` : 'Everything merged is live.' };
}

/* ── the figures over a period ── */
/* Index rows (scripts/deploy-ops.mjs, rowOf): s status, k kind, d departed, a arrived, z ended, u duration, p pull
   requests, pw waits (merge to live, s), pl lead times (opened to live, s), g stage seconds [build, check, fn, rules, host],
   rv pull requests it reverted, x before the release train. Never nought for what is not known: null. */
export const PERIODS = { d1: 1, d7: 7, d30: 30, d90: 90 };
const mean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
export function periodOf(rows, now, days) {
  const from = now - days * DAY, R = rows.filter(r => (r.d || r.q) >= from && r.s !== 'running');
  const ok = R.filter(r => r.s === 'arrived'), bad = R.filter(r => r.s !== 'arrived');
  const waits = ok.flatMap(r => r.pw || []), leads = ok.flatMap(r => r.pl || []);
  const first = rows.length ? Math.min(...rows.map(r => r.d || r.q || now)) : now, covered = Math.min(days, Math.max(0, (now - first) / DAY));
  /* the DORA figures (docs/deploy-ops.md, "How the figures are counted") */
  const after = r => rows.find(x => x.d > r.a && x.d <= r.a + DAY && ((x.rv && x.rv.length) || x.k === 'hotfix'));
  const fails = R.filter(r => r.s !== 'arrived' && r.z), rec = fails.map(r => { const n = rows.filter(x => x.s === 'arrived' && x.a > r.z).sort((a, b) => a.a - b.a)[0]; return n ? (n.a - r.z) / 1e3 : null; }).filter(v => v != null);
  return {
    days, covered: Math.round(covered * 10) / 10, trains: R.length, ok: ok.length, bad: bad.length,
    failed: R.filter(r => r.s === 'failed').length, partial: R.filter(r => r.s === 'partial').length, cancelled: R.filter(r => r.s === 'cancelled').length,
    rolled: R.filter(r => r.rb).length, rate: R.length ? ok.length / R.length : null,
    dur: ok.length ? Math.round(mean(ok.map(r => r.u)) / 1e3) : null, wait: waits.length ? Math.round(mean(waits)) : null,
    prs: ok.reduce((a, r) => a + (r.p || []).length, 0), perTrain: ok.length ? Math.round(ok.reduce((a, r) => a + (r.p || []).length, 0) / ok.length * 10) / 10 : null,
    avoided: ok.filter(r => !r.x).reduce((a, r) => a + Math.max(0, (r.p || []).length - 1), 0),
    dora: {
      freq: covered > 0 ? Math.round(ok.length / covered * 10) / 10 : null,
      lead: leads.length ? Math.round(median(leads)) : null,
      cfr: ok.length ? ok.filter(after).length / ok.length : null,
      recovery: rec.length ? Math.round(median(rec)) : null,
      rework: ok.length ? ok.filter(r => !PLANNED.includes(r.k)).length / ok.length : null,
    },
  };
}
/* day by day for the charts, the last `days` UTC days, oldest first; a day without trains has null averages */
export function daysOf(rows, now, days = 90) {
  const out = [], start = dayOf(now) - (days - 1) * DAY;
  const by = new Map(); for (const r of rows) { if (r.s === 'running') continue; const d = dayOf(r.d || r.q); if (d >= start) (by.get(d) || by.set(d, []).get(d)).push(r); }
  for (let d = start; d <= dayOf(now); d += DAY) {
    const R = by.get(d) || [], ok = R.filter(r => r.s === 'arrived'), w = ok.flatMap(r => r.pw || []);
    const st = [0, 1, 2, 3, 4].map(i => { const v = ok.map(r => (r.g || [])[i]).filter(x => x > 0); return v.length ? Math.round(mean(v)) : null; });
    out.push({ d: new Date(d).toISOString().slice(0, 10), n: R.length, ok: ok.length, bad: R.length - ok.length,
      dur: ok.length ? Math.round(mean(ok.map(r => r.u)) / 1e3) : null, wait: w.length ? Math.round(mean(w)) : null,
      prs: ok.reduce((a, r) => a + (r.p || []).length, 0), st });
  }
  return out;
}
export function statsOf(rows, now) {
  const L = (rows || []).filter(Boolean);
  return { at: now, since: L.length ? Math.min(...L.map(r => r.d || r.q || now)) : null, trainSince: TRAIN_SINCE,
    periods: Object.fromEntries(Object.entries(PERIODS).map(([k, d]) => [k, periodOf(L, now, d)])), days: daysOf(L, now, 90) };
}

/* ── what went wrong, in a line, from the failed job's log ── */
/* the lines that say why, without the timestamps GitHub puts before each, at most `n` */
export function errorLines(log, n = 4) {
  /* without the timestamps and the terminal's colours (ESC[…m), which the Firebase CLI writes into the log */
  const lines = String(log || '').split('\n').map(l => l.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s?/, '').replace(/\x1b\[[0-9;]*m/g, '').trimEnd());
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^##\[error\]/.test(l) && !/Process completed with exit code/.test(l)) out.push(l.replace(/^##\[error\]/, ''));
    else if (/^(Error|FirebaseError|HTTP Error)\b|\bError: /.test(l) && !/^\s*at /.test(l)) out.push(l);
  }
  return [...new Set(out.map(l => clip(l, 300)).filter(Boolean))].slice(-n);
}
/* what to try, by what the error says (the fixes AGENTS.md and the repository's notes give) */
export function hintsOf(err, fail) {
  const e = String(err || ''), out = [];
  if (/secretmanager|GITHUB_TRAIN_TOKEN/i.test(e)) out.push('The bell\'s secret could not be read: set the repository variable TRAIN_BELL to off and depart again (AGENTS.md, Deploying).');
  if (/too complex to compile/i.test(e)) out.push('The Firestore rules are near Firebase\'s compile limit; the same rules were accepted on a later try before. Depart again, and see test/rules-size.test.mjs.');
  if (/forbidden/i.test(e) && fail && fail.step === 'reach') out.push('The Forbidden Reach database is missing in this project (scripts/forbidden-db.mjs says what to create).');
  if (/Failed to set the IAM Policy|setIamPolicy/i.test(e)) out.push('A new public function needs the deploy account to have Cloud Run Admin; move the new callable into an existing one.');
  if (/DOCTYPE|ECONNRESET|ETIMEDOUT|503|502|unavailable/i.test(e)) out.push('Looks like a passing Google or GitHub hiccup: departing again usually works.');
  return out;
}

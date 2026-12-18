// The Deployment Operations watcher (docs/deploy-ops.md). It reads what GitHub knows of the Deploy workflow and of the
// pull requests on their way, and keeps the admin portal's Deployment Operations page's records in Firestore:
//
//   deployOps/live                   the page's summary: what is live, what is deploying, what waits, the health, the feed
//   deployOps/index                  one short row per train, newest first (the history's list, its search and the figures)
//   deployOps/stats                  the figures over 1, 7, 30 and 90 days and day by day (functions/deploy-ops.js statsOf)
//   deployOps/history/trains/r<run>  each train's release manifest: its pull requests, commits, stages, parts, outcome
//   deployOps/state                  the watcher's own memory (the runs it has read, the numbering, the caches)
//   adminAlerts/deploy~…             a failed or partial train, a live site that serves the wrong build, a late train
//
// It never deploys, never changes a run, and runs apart from Deploy (.github/workflows/deploy-ops.yml, on GitHub's
// workflow_run events), so nothing it does or fails to do can touch a deploy. Each run reads GitHub afresh and writes the
// records as they should be, so a missed, repeated or late event changes nothing: the next run puts it right. A train is
// keyed by its run's id, and its EDR number is given once, in the order the trains departed.
//
// syncOnce takes its GitHub client (ghClient) and its storage (the job's Firestore adapter, or a Map in the tests).
import { createHash } from 'node:crypto';
import {
  REPO, DEPLOY_WF, TRAIN_SINCE, DAY, MIN, edrOf, stepsOf, wentOf, whereOf, outcomeOf, stageTimes, partsOf, kindOf, KIND,
  prsOfCommits, prOf, boardOf, revertOf, ciOf, openStateOf, nextSlot, slotStart, etaOf, healthOf, statsOf, errorLines,
  hintsOf, scopeBits, STAGES, PARTS, clip, DEFAULT_SLOTS, COMPONENTS, COMP_BIT,
} from '../functions/deploy-ops.js';

export const P = { state: 'deployOps/state', live: 'deployOps/live', index: 'deployOps/index', stats: 'deployOps/stats', control: 'deployOps/control', train: id => 'deployOps/history/trains/' + id };
export const KEEP_ROWS = 1000, KEEP_DAYS = 365, FEED = 80, SEEN = 500, OPEN_MAX = 25, QUICK = 60e3, LOGS_DAYS = 7;
const API = 'https://api.github.com';
const ms = t => { const v = Date.parse(t || ''); return Number.isFinite(v) ? v : 0; };
const sec = v => v > 0 ? Math.round(v / 1e3) : 0;
const STAGE_NAME = Object.fromEntries(STAGES);
const STEP_NAME = { settings: 'repository settings', checkout: 'check-out', newest: 'newest-commit check', train: 'train check', node: 'Node.js set-up', install: 'package install', build: 'build of public/', reach: 'Forbidden Reach database check', fn: 'Cloud Functions deploy', rules: 'Firestore rules and indexes deploy', host: 'Firebase Hosting deploy' };
const PART_NAME = Object.fromEntries(PARTS.map(([k, , l]) => [k, l]));

/* ── GitHub, read only ── */
export function ghClient({ token = '', fetchImpl = fetch, floor = 150 } = {}) {
  const c = { calls: 0, left: Infinity, floor };
  const ask = async (path, raw) => {
    c.calls++;
    const r = await fetchImpl(path.startsWith('http') ? path : API + path, { headers: { accept: raw ? 'application/vnd.github.v3.raw' : 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'edictum-deploy-ops', ...(token ? { authorization: 'Bearer ' + token } : {}) }, redirect: 'follow' });
    const left = Number(r.headers && r.headers.get && r.headers.get('x-ratelimit-remaining'));
    if (Number.isFinite(left)) c.left = left;
    if (!r.ok) throw Object.assign(new Error(`GitHub answered ${r.status} for ${path.replace(API, '')}`), { status: r.status });
    return raw ? r.text() : r.json();
  };
  c.get = p => ask(p, false);
  c.text = p => ask(p, true);
  c.low = () => c.left < c.floor;
  return c;
}

/* ── the state ── */
function stateOf(s) {
  const o = s && typeof s === 'object' ? s : {};
  return { rev: +o.rev || 0, cursor: +o.cursor || 0, seq: +o.seq || 0, runs: o.runs || {}, prs: o.prs || {}, ci: o.ci || {}, seen: Array.isArray(o.seen) ? o.seen : [], bf: !!o.bf, tip: o.tip || '', statsDay: o.statsDay || '', alerted: Array.isArray(o.alerted) ? o.alerted : [] };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hash = o => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const bare = m => { const { at, ...x } = m || {}; return JSON.stringify(x); };

/* the short row of the history list, from a manifest */
export function rowOf(m) {
  const arrived = m.s === 'arrived' && m.a > 0;
  const g = ['build', 'check'].map(k => m.stages && m.stages[k] && m.stages[k].b ? sec(m.stages[k].b - m.stages[k].a) : 0)
    .concat(PARTS.map(([, key]) => { const p = m.parts && m.parts[key]; return p && p.b && p.a ? sec(p.b - p.a) : 0; }));
  return { i: m.id, e: m.e, n: m.n, s: m.s, k: m.k, q: m.q, d: m.d, a: m.a || 0, z: m.z || 0, u: arrived ? m.a - m.d : m.z && m.d ? m.z - m.d : 0,
    h: m.h, ht: m.ht || 0, p: (m.prs || []).map(p => p.n), c: m.c || 0, m: m.m || 'no', f: m.fail ? m.fail.stage : '',
    pw: arrived ? (m.prs || []).filter(p => p.m > 0 && p.m <= m.a).map(p => sec(m.a - p.m)) : [],
    pl: arrived ? (m.prs || []).filter(p => p.o > 0 && p.o <= m.a).map(p => sec(m.a - p.o)) : [],
    g, rv: m.rv || [], rb: m.rb || '', x: m.d && m.d < TRAIN_SINCE ? 1 : 0, v: m.ver ? m.ver.ok : null, t: (m.att || []).length || 1,
    pt: (m.prs || []).slice(0, 20).map(p => clip(p.ti, 60)) };
}
const newest = (rows, f) => rows.filter(f).sort((a, b) => b.n - a.n)[0] || null;

/* One look at GitHub, and the records written as they should be. → {active, pending, calls, wrote} */
export async function syncOnce({ gh, store, now = Date.now(), slots = DEFAULT_SLOTS, site = 'https://edictumgame.com', own = {}, fetchVersion = null,
  readRules = null, budget = 200, queue = true, runUrl = '', alertsOn = true, post = null, log = () => {} }) {
  const st = stateOf(await store.get(P.state)), st0 = JSON.stringify(st);
  const [live0, idx0, ctl] = await Promise.all([store.get(P.live), store.get(P.index), store.get(P.control)]);
  let rows = Array.isArray(idx0 && idx0.rows) ? idx0.rows.slice() : [];
  const rowsAt0 = hash(rows), touched = new Map(), dels = [];
  let spend = budget;
  const take = () => { spend--; return spend >= 0 && !gh.low(); };

  /* 1. the Deploy workflow: switched on, or suspended (disabled on GitHub) */
  let wf = live0 && live0.wf || 'active';
  try { wf = String((await gh.get(`/repos/${REPO}/actions/workflows/${DEPLOY_WF}`)).state || wf); } catch (e) { log('workflow state: ' + e.message); }

  /* 2. the Deploy runs on main, newest first, as far back as the cursor (all of them, the first time) */
  const runs = [];
  for (let page = 1; page <= 20; page++) {
    const L = (await gh.get(`/repos/${REPO}/actions/workflows/${DEPLOY_WF}/runs?branch=main&exclude_pull_requests=true&per_page=100&page=${page}`)).workflow_runs || [];
    runs.push(...L);
    if (L.length < 100 || L[L.length - 1].run_number <= st.cursor) break;
  }
  const asc = runs.filter(r => r && r.id).sort((a, b) => a.run_number - b.run_number || a.id - b.id);

  /* 3. the merged pull requests: the newest hundred, or every page while the history is first read */
  const pulls = [];
  for (let page = 1; page <= (st.bf ? 1 : 25); page++) {
    const L = await gh.get(`/repos/${REPO}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=${page}`);
    pulls.push(...(Array.isArray(L) ? L : []));
    if (!Array.isArray(L) || L.length < 100) break;
  }
  const meta = new Map(pulls.filter(p => p && p.merged_at).map(p => [p.number, prOf(p)]));

  /* a train's manifest, as GitHub's records say now (the old one kept for what only the watcher adds) */
  const orig = new Map();
  const load = async id => { if (touched.has(id)) return touched.get(id); const m = await store.get(P.train(id)); if (m && !orig.has(id)) orig.set(id, bare(m)); return m || null; };
  const manifestOf = async (run, jobs, n, done) => {
    const steps = stepsOf(jobs), id = 'r' + run.id, old = await load(id);
    const head = run.head_sha, prev = newest(rows, r => r.s === 'arrived' && r.n > 0 && r.n < (n || Infinity) && r.i !== id);
    const base = prev ? prev.h : '';
    let prs = old && old.b === base && Array.isArray(old.prs) ? old.prs : null, c = old && old.b === base ? old.c : 0, cf = old ? old.cf : 0, ct = old ? !!old.ct : false;
    if (!prs) {
      let commits = [{ sha: head, commit: { message: run.head_commit && run.head_commit.message, committer: { date: run.head_commit && run.head_commit.timestamp } }, author: run.actor }], files = null;
      if (base && base !== head && take()) {
        try { const cmp = await gh.get(`/repos/${REPO}/compare/${base}...${head}`); commits = cmp.commits || commits; files = cmp.files || []; ct = (cmp.total_commits || 0) > (cmp.commits || []).length || files.length >= 300; }
        catch (e) { log(`compare ${base.slice(0, 7)}...${head.slice(0, 7)}: ${e.message}`); }
      }
      prs = prsOfCommits(commits).map(p => { const x = meta.get(p.n); return x ? { n: p.n, ti: x.ti || p.ti, by: x.by || p.by, lb: x.lb, o: x.o, m: x.m, ...(x.hot ? { hot: 1 } : {}), ...(x.rv ? { rv: x.rv } : {}) } : { n: p.n, ti: p.ti, by: p.by, lb: [], o: 0, m: p.t }; });
      if (files) { c = scopeBits(files); cf = files.length; }
      else c = prs.reduce((b, p) => b | (st.prs[p.n] ? st.prs[p.n].c : 0), 0);
    }
    const headPr = prs.find(p => meta.get(p.n) && meta.get(p.n).sha === head) || prs[prs.length - 1];
    const k = kindOf({ event: run.event, attempt: run.run_attempt, created: ms(run.created_at), message: run.head_commit && run.head_commit.message, hotfix: !!(headPr && headPr.hot), slots });
    const out = done ? outcomeOf(steps, run.conclusion) : { st: 'running', modified: outcomeOf(steps, '').modified, fail: null };
    const depT = steps.train && steps.train.b || steps.node && steps.node.a || ms(run.run_started_at);
    let fail = out.fail ? { ...out.fail, err: old && old.fail && old.fail.step === out.fail.step ? old.fail.err || [] : [] } : null;
    if (fail && !fail.err.length && done && now - ms(run.updated_at) < LOGS_DAYS * DAY) {
      const job = (jobs || []).find(j => j.conclusion === 'failure' || j.conclusion === 'cancelled') || (jobs || [])[0];
      if (job && take()) try { fail.err = errorLines(await gh.text(`/repos/${REPO}/actions/jobs/${job.id}/logs`)); } catch (e) { log('logs: ' + e.message); }
    }
    if (fail) fail.hints = hintsOf((fail.err || []).join('\n'), fail);
    const known = [...meta.values()];
    const rv = [...new Set(prs.map(p => revertOf(p, known)).filter(Boolean))];
    const att = (old && Array.isArray(old.att) ? old.att.filter(a => a.a !== run.run_attempt) : [])
      .concat({ a: run.run_attempt, url: run.html_url, q: ms(run.created_at), d: depT, z: done ? ms(run.updated_at) : 0, s: out.st, by: clip(run.triggering_actor && run.triggering_actor.login, 40) })
      .sort((x, y) => x.a - y.a).slice(-10);
    const m = {
      id, e: edrOf(n), n, run: run.id, rn: run.run_number, url: run.html_url, ev: run.event, k, by: clip(run.triggering_actor && run.triggering_actor.login, 40),
      h: head, ht: ms(run.head_commit && run.head_commit.timestamp), b: base, be: prev ? prev.e : '',
      q: ms(run.created_at), d: depT, a: out.st === 'arrived' ? steps.host.b : 0, z: done ? ms(run.updated_at) : 0,
      s: out.st, m: out.modified, fail, stages: stageTimes(steps), parts: partsOf(steps),
      steps: Object.values(steps).map(s => ({ k: s.k, c: s.st === 'done' ? s.c : s.st, a: s.a, b: s.b })),
      prs, c, cf, ct, att, rv, rb: old && old.rb || '', ver: old && old.ver && old.ver.h === head ? old.ver : null,
      vr: old && old.vr || null, fb: old && old.fb || (own.sha === head && own.fb ? own.fb : ''), desk: steps.desk ? steps.desk.c || steps.desk.st : '',
      era: depT && depT < TRAIN_SINCE ? 'pre' : 'train' };
    touched.set(id, m);
    const r = rowOf(m), i = rows.findIndex(x => x.i === id);
    if (i >= 0) rows[i] = r; else rows.push(r);
    rows.sort((a, b) => b.n - a.n);
    return m;
  };

  /* 4. the sweep: every Deploy run from the cursor on, oldest first. A run that departed is a train and gets the next
     number; the cursor stops at a run still going, so the numbers follow the order the trains left. */
  let cursor = st.cursor, wait = false, starved = false;
  for (const run of asc) {
    const done = run.status === 'completed', rec = st.runs[run.id], below = run.run_number < cursor;
    if (below && (rec ? rec.a === run.run_attempt && rec.f : run.run_attempt === 1)) continue;   /* read already */
    if (!done) { if (!below) wait = true; continue; }
    if (wait && !below) continue;
    if (spend <= 0 || gh.low()) { wait = starved = true; continue; }
    /* held by the train: a quick green run since the train began (a deploy takes minutes; before the train, a deploy of
       the early, small game could be as quick, so those are always read) */
    const quick = ms(run.created_at) >= TRAIN_SINCE && run.conclusion === 'success' && ms(run.updated_at) - ms(run.run_started_at || run.created_at) < QUICK && run.run_attempt === 1;
    let jobs = null;
    if (!quick && !['skipped', 'startup_failure', 'stale', 'action_required'].includes(run.conclusion)) {
      if (!take()) { wait = starved = true; continue; }
      try { jobs = (await gh.get(`/repos/${REPO}/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=50`)).jobs || []; }
      catch (e) { log(`jobs of run ${run.run_number}: ${e.message}`); wait = starved = true; continue; }
    }
    const went = jobs ? wentOf(stepsOf(jobs), true) : false;
    if (went) {
      const n = rec && rec.n || ++st.seq;
      st.runs[run.id] = { a: run.run_attempt, n, f: 1 };
      await manifestOf(run, jobs, n, true);
    } else if (rec) st.runs[run.id] = { ...rec, a: run.run_attempt, f: 1 };
    else if (run.run_attempt > 1) st.runs[run.id] = { a: run.run_attempt, n: 0, f: 1 };
    if (!below) cursor = run.run_number + 1;
  }
  st.cursor = cursor;
  /* the history is read once a sweep has gone through every finished run (a run still going may wait) */
  st.bf = st.bf || !starved;

  /* 5. the train under way: the newest run still going (in progress before queued) */
  const going = asc.filter(r => r.status !== 'completed');
  const cur = going.find(r => r.status === 'in_progress') || going[0] || null;
  let active = null, deciding = null;
  if (cur && take()) {
    try {
      const jobs = (await gh.get(`/repos/${REPO}/actions/runs/${cur.id}/attempts/${cur.run_attempt}/jobs?per_page=50`)).jobs || [];
      const steps = stepsOf(jobs), went = wentOf(steps, false);
      if (went) {
        /* numbered now when every run before it has been read (else at the end of the history's first reading) */
        const rec = st.runs[cur.id], earlierDone = !starved && !asc.some(r => r.run_number < cur.run_number && r.run_number >= st.cursor && r.status === 'completed');
        const n = rec && rec.n || (st.bf && earlierDone ? ++st.seq : 0);
        if (n) st.runs[cur.id] = { a: cur.run_attempt, n, f: 0 };
        const m = await manifestOf(cur, jobs, n, false), w = whereOf(steps), eta = etaOf(rows.filter(r => r.i !== m.id));
        active = { i: m.id, e: m.e, run: cur.run_number, url: cur.html_url, h: m.h, k: m.k, q: m.q, d: m.d, stage: w.stage, step: w.step,
          stepName: STEP_NAME[w.step] || '', stages: m.stages, parts: m.parts, p: m.prs.map(p => p.n), c: m.c, eta, by: m.by };
        if (!n) { touched.delete(m.id); rows = rows.filter(r => r.i !== m.id); }
      } else if (went === null) deciding = { run: cur.run_number, url: cur.html_url, q: ms(cur.created_at), ev: cur.event };
    } catch (e) { log('active run: ' + e.message); }
  }

  /* 6. what is live: the newest train that put the site live, and a look at the site itself. Only once the whole history
     has been read: before that the newest train read is not the newest train, and the site would seem to serve another. */
  const whole = st.bf, liveRow = newest(rows, r => r.s === 'arrived');
  let ver = live0 && live0.ver || null;
  if (whole && liveRow && fetchVersion && (!ver || ver.h !== liveRow.h || !ver.ok || now - (ver.at || 0) > 30 * MIN)) {
    try {
      const v = await fetchVersion();
      const ok = String(v && v.c || '') === liveRow.h;
      ver = { h: liveRow.h, e: liveRow.e, c: String(v && v.c || ''), b: String(v && v.b || ''), ok, at: now, since: ver && ver.h === liveRow.h && !ver.ok && !ok ? ver.since || now : now };
    } catch (e) { log('version.json: ' + e.message); }
  }
  if (whole && liveRow && ver && ver.h === liveRow.h) {
    const m = await load(liveRow.i);
    if (m) {
      let changed = false;
      if (!m.ver || m.ver.ok !== ver.ok || (!ver.ok && m.ver.c !== ver.c)) { m.ver = { ok: ver.ok, c: ver.c, b: ver.b, at: ver.at }; changed = true; }
      if (!m.fb && own.sha === m.h && own.fb) { m.fb = own.fb; changed = true; }
      if (!m.vr && readRules && own.sha === m.h && own.rules) {
        try { const r = await readRules(); if (r) { m.vr = { ok: r.source.replace(/\s+/g, '') === own.rules.replace(/\s+/g, ''), name: clip(r.name, 120), at: now, t: ms(r.createTime) || 0 }; changed = true; } }
        catch (e) { log('rules: ' + e.message); }
      }
      if (changed) { touched.set(m.id, m); const i = rows.findIndex(x => x.i === m.id); if (i >= 0) rows[i] = rowOf(m); }
    }
  }
  /* the last known good: the newest train that arrived whole, and whose live check did not find another build */
  const lkg = newest(rows, r => r.s === 'arrived' && r.v !== false);

  /* 7. reverted: a train that carried a revert marks the train that carried the pull request it reverts */
  for (const r of rows.filter(r => r.rv && r.rv.length && r.s === 'arrived')) for (const pn of r.rv) {
    const t = rows.find(x => x.n < r.n && x.s === 'arrived' && (x.p || []).includes(pn));
    if (t && !t.rb) { const m = await load(t.i); if (m) { m.rb = r.e; touched.set(m.id, m); } t.rb = r.e; }
  }

  /* 8. the queue: merged and waiting (the train now boarding), and the open pull requests on their way */
  const lastAny = newest(rows, r => r.s !== 'running');
  let board = live0 && live0.board || { e: '', prs: [] }, open = live0 && live0.open || [];
  if (queue && liveRow && whole) {
    const merged = boardOf(pulls, { sha: liveRow.h, t: liveRow.ht }) || [];
    const failRow = lastAny && lastAny !== liveRow && lastAny.n > liveRow.n && lastAny.s !== 'arrived' ? lastAny : null;
    let fetched = 0;
    for (const p of merged) {
      if (st.prs[p.n] || fetched >= 10 || !take()) continue;
      try { const f = await gh.get(`/repos/${REPO}/pulls/${p.n}/files?per_page=100`); st.prs[p.n] = { c: scopeBits(f), f: f.length }; fetched++; } catch (e) { log(`files of #${p.n}: ${e.message}`); }
    }
    board = { e: st.bf ? edrOf(st.seq + 1) : '', since: liveRow.h, prs: merged.map(p => {
      const onActive = active && active.p.includes(p.n), onFail = failRow && failRow.p.includes(p.n);
      return { n: p.n, ti: p.ti, by: p.by, lb: p.lb, o: p.o, m: p.m, c: st.prs[p.n] ? st.prs[p.n].c : null, st: onActive ? 'deploying' : onFail ? 'failed' : 'boarded', ...(onActive ? { e: active.e } : onFail ? { e: failRow.e } : {}) };
    }) };
    /* open pull requests into main: their checks, whether they merge cleanly, what they touch */
    try {
      const L = (await gh.get(`/repos/${REPO}/pulls?state=open&base=main&sort=updated&direction=desc&per_page=50`)) || [];
      const tip = asc.length ? asc[asc.length - 1].head_sha : st.tip, next = [];
      for (const p of L.slice(0, OPEN_MAX)) {
        const sha = p.head && p.head.sha || '', c0 = st.ci[p.number] || {};
        let ci = c0.h === sha ? c0.ci : null, ct = c0.h === sha ? +c0.t || 0 : 0, mg = c0.h === sha && c0.tip === tip ? c0.mg : null, c = c0.h === sha ? c0.c : null;
        /* the checks again while they run, and ten minutes after a failure (a check can be re-run on the same commit) */
        const again = !ci || ci.st === 'pending' || ci.st === 'none' || (ci.st === 'failure' && now - ct > 10 * MIN);
        if (again && take()) { try { ci = ciOf((await gh.get(`/repos/${REPO}/commits/${sha}/check-runs?per_page=100`)).check_runs); ct = now; } catch (e) { log(`checks of #${p.number}: ${e.message}`); } }
        if ((!mg || mg === 'unknown' || (again && mg === 'blocked')) && take()) { try { mg = String((await gh.get(`/repos/${REPO}/pulls/${p.number}`)).mergeable_state || 'unknown'); } catch (e) { log(`pull #${p.number}: ${e.message}`); } }
        if (c == null && take()) { try { c = scopeBits(await gh.get(`/repos/${REPO}/pulls/${p.number}/files?per_page=100`)); } catch (e) { log(`files of #${p.number}: ${e.message}`); } }
        st.ci[p.number] = { h: sha, ci, mg, c, tip, t: ct };
        const x = prOf(p), s = openStateOf({ draft: !!p.draft, ci, mergeable: mg });
        next.push({ n: x.n, ti: x.ti, by: x.by, lb: x.lb, o: x.o, u: ms(p.updated_at), br: x.br, draft: !!p.draft, auto: !!p.auto_merge, ci: ci || null, mg: mg || 'unknown', c: c == null ? null : c, st: s.st, why: s.why, h: sha.slice(0, 7) });
      }
      for (const k of Object.keys(st.ci)) if (!L.some(p => String(p.number) === k)) delete st.ci[k];
      open = next; st.tip = tip;
    } catch (e) { log('open pull requests: ' + e.message); }
  }
  const prKeys = Object.keys(st.prs); if (prKeys.length > 400) for (const k of prKeys.sort((a, b) => a - b).slice(0, prKeys.length - 400)) delete st.prs[k];

  /* 9. health, and an incident when something went wrong */
  const lastDepart = Math.max(0, ...rows.map(r => r.d || 0), active ? active.d : 0);
  /* the newest bell or cron that the train held (a green run that did not depart): its slot has had its turn */
  const checked = Math.max(0, ...asc.filter(r => (r.event === 'schedule' || r.event === 'workflow_dispatch') && r.status === 'completed' && r.conclusion === 'success'
    && !(st.runs[r.id] && st.runs[r.id].n)).map(r => ms(r.created_at) || 0));
  const backlog = asc.filter(r => r.run_number >= st.cursor && r.status === 'completed').length;
  const health = !whole ? { st: 'reading', x: `Reading the deploy history from GitHub: ${backlog} runs to go.` } : healthOf({ wf, active, last: lastAny, ver, board: board.prs.filter(p => p.st !== 'deploying'), now, slots, lastDepart, checked });
  let inc = null;
  if (!whole) inc = null;
  else if (lastAny && lastAny.s !== 'arrived' && (!liveRow || lastAny.n > liveRow.n)) {
    const m = await load(lastAny.i);
    if (m) inc = { kind: m.s === 'failed' ? (m.fail && m.fail.stage === 'build' ? 'build' : 'check') : m.s, i: m.id, e: m.e, url: m.url, at: m.z || m.d,
      stage: m.fail ? m.fail.stage : '', step: m.fail ? m.fail.step : '', err: m.fail ? m.fail.err || [] : [], hints: m.fail ? m.fail.hints || [] : [],
      modified: m.m, parts: m.parts, p: m.prs.map(p => p.n), c: m.c, prod: liveRow ? { e: liveRow.e, h: liveRow.h } : null, lkg: lkg ? { e: lkg.e, h: lkg.h } : null };
  } else if (health.st === 'mismatch' && liveRow) inc = { kind: 'mismatch', i: liveRow.i, e: liveRow.e, at: ver.since, c: ver.c, h: liveRow.h, prod: { e: liveRow.e, h: liveRow.h }, lkg: lkg ? { e: lkg.e, h: lkg.h } : null };
  else if (health.st === 'late') inc = { kind: 'late', at: slotStart(now, slots), n: board.prs.length };

  /* 10. the feed: what happened, from the records' own times; each event once (state.seen), none older than two days */
  const seen = new Set(st.seen), ev = [];
  const add = (key, t, x, extra = {}) => { if (!t || t < now - 2 * DAY || seen.has(key)) return; seen.add(key); ev.push({ t, x: clip(x, 300), ...extra }); };
  for (const m of touched.values()) {
    if (!m.e) continue;
    const a = (m.att || []).length > 1 ? `:${m.att[m.att.length - 1].a}` : '', n = (m.prs || []).length;
    add(`dep:${m.id}${a}`, m.d, `Train ${m.e} departed with ${n} pull ${n === 1 ? 'request' : 'requests'} (${(KIND[m.k] || m.k).toLowerCase()}).`, { e: m.e, k: 'depart' });
    if (m.stages.build && m.stages.build.b) add(`bld:${m.id}${a}`, m.stages.build.b, `${m.e}: built in ${Math.max(1, sec(m.stages.build.b - m.stages.build.a))} s.`, { e: m.e, k: 'stage' });
    for (const [k, key] of PARTS) {
      const p = m.parts[key]; if (!p || p.st === 'waiting' || p.st === 'skipped') continue;
      add(`pa:${m.id}${a}:${k}`, p.a, `${PART_NAME[k]} deployment started (${m.e}).`, { e: m.e, k: 'stage' });
      if (p.st === 'ok') add(`pb:${m.id}${a}:${k}`, p.b, `${PART_NAME[k]} deployment completed in ${Math.max(1, sec(p.b - p.a))} s (${m.e}).`, { e: m.e, k: 'stage' });
      if (p.st === 'failed') add(`pf:${m.id}${a}:${k}`, p.b, `${PART_NAME[k]} deployment failed (${m.e}).`, { e: m.e, k: 'fail' });
    }
    if (m.s === 'arrived') { add(`arr:${m.id}${a}`, m.a, `Train ${m.e} arrived: ${n} pull ${n === 1 ? 'request' : 'requests'} live after ${Math.max(1, Math.round((m.a - m.d) / MIN))} min.`, { e: m.e, k: 'arrive' });
      add(`brd:${m.n + 1}`, m.a + 1, `Train ${edrOf(m.n + 1)} is now boarding.`, { k: 'board' }); }
    if (['failed', 'partial', 'cancelled'].includes(m.s)) add(`end:${m.id}${a}`, m.z, `Train ${m.e} ${m.s === 'cancelled' ? 'was cancelled' : m.s === 'partial' ? 'stopped half-way' : 'failed'}${m.fail ? ' at ' + STAGE_NAME[m.fail.stage] + ' (' + STEP_NAME[m.fail.step] + ')' : ''}${m.fail && m.fail.err && m.fail.err[0] ? ': ' + m.fail.err[0] : '.'}`, { e: m.e, k: 'fail' });
    if (m.ver && m.ver.at) add(`ver:${m.id}:${m.ver.ok ? 'ok' : m.ver.c}`, m.ver.at, m.ver.ok ? `Production verified: the live site serves ${m.e} (${m.h.slice(0, 7)}).` : `Production check: the live site serves ${String(m.ver.c || 'no named commit').slice(0, 7)}, not ${m.e}.`, { e: m.e, k: m.ver.ok ? 'verify' : 'fail' });
    if (m.vr && m.vr.at) add(`vr:${m.id}`, m.vr.at, m.vr.ok ? `Firestore rules in production match ${m.e}.` : `The Firestore rules in production differ from ${m.e}'s.`, { e: m.e, k: m.vr.ok ? 'verify' : 'fail' });
  }
  for (const p of board.prs) add(`pr:${p.n}:board`, p.m, `PR #${p.n} joined ${board.e || 'the next train'}: ${p.ti}`, { n: p.n, k: 'board' });
  for (const p of open) if (p.st === 'ready') add(`pr:${p.n}:ready:${p.h}`, now, `PR #${p.n} cleared for boarding: every check passed.`, { n: p.n, k: 'pr' });
  if (live0 && live0.wf && live0.wf !== wf) add(`wf:${wf}:${now}`, now, wf === 'active' ? 'Departures resumed: the Deploy workflow is switched on again.' : 'Departures suspended: the Deploy workflow was switched off.', { k: 'control' });
  for (const a of (ctl && Array.isArray(ctl.log) ? ctl.log : [])) add(`ctl:${a.t}:${a.a}`, a.t, a.x, { k: 'control' });
  if (deciding) add(`dec:${deciding.run}`, deciding.q, `Deploy run #${deciding.run} is checking whether the train leaves.`, { k: 'stage' });
  const feed = ev.concat(live0 && Array.isArray(live0.feed) ? live0.feed : []).sort((a, b) => b.t - a.t).slice(0, FEED);
  st.seen = [...seen].slice(-SEEN);

  /* 11. alerts for the staff (functions/alerts.js: adminAlerts, Watchlist & alerts, Needs attention), each once */
  const alerts = [];
  if (alertsOn && inc && inc.at > now - DAY) {
    if (inc.kind === 'mismatch') alerts.push({ id: `deploy~${inc.i}~ver`, lvl: 'warn', ti: `Live site serves another build than ${inc.e}`, x: `version.json names ${String(inc.c || 'no commit').slice(0, 7)}; ${inc.e} deployed ${inc.h.slice(0, 7)}.` });
    else if (inc.kind === 'late') alerts.push({ id: `deploy~late~${new Date(inc.at).toISOString().slice(0, 13)}`, lvl: 'warn', ti: `The ${new Date(inc.at).toISOString().slice(11, 16)} UTC train has not left`, x: `${inc.n} pull ${inc.n === 1 ? 'request' : 'requests'} waiting; check the trainBell function and the Deploy runs.` });
    else alerts.push({ id: `deploy~${inc.i}~${inc.kind}`, lvl: inc.modified === 'no' ? 'warn' : 'alert', ti: `${inc.e || 'A train'} ${inc.kind === 'partial' ? 'stopped half-way' : inc.kind === 'cancelled' ? 'was cancelled' : 'failed'}${inc.stage ? ' at ' + STAGE_NAME[inc.stage] : ''}`,
      x: `${inc.modified === 'yes' ? 'Production was changed in part' : inc.modified === 'maybe' ? 'Production may have been changed' : 'Production was not changed'}${inc.err && inc.err[0] ? '. ' + inc.err[0] : ''}` });
  }

  /* 12. retention: the newest KEEP_ROWS trains, none older than KEEP_DAYS (their manifests go too, fifty a run) */
  rows.sort((a, b) => b.n - a.n);
  const old = rows.filter((r, i) => i >= KEEP_ROWS || (r.d || r.q) < now - KEEP_DAYS * DAY).slice(0, 50);
  for (const r of old) { dels.push(P.train(r.i)); touched.delete(r.i); }
  if (old.length) rows = rows.filter(r => !old.includes(r));
  const kept = new Set(rows.map(r => r.i));
  for (const k of Object.keys(st.runs)) if (+k < (asc[0] ? asc[0].id : 0) && !(st.runs[k].n && kept.has('r' + k))) delete st.runs[k];

  /* 13. the records, each written only when it changed (the summary at least every five minutes, for "last synced") */
  const stats = rowsAt0 !== hash(rows) || st.statsDay !== new Date(now).toISOString().slice(0, 10) ? statsOf(rows, now) : null;
  const live = {
    v: 1, wf, slots, next: nextSlot(now, slots), slot: slotStart(now, slots), sync: { run: runUrl, calls: gh.calls, bf: st.bf, backlog },
    live: liveRow ? { i: liveRow.i, e: liveRow.e, h: liveRow.h, ht: liveRow.ht, a: liveRow.a, p: liveRow.p.length } : null,
    lkg: lkg ? { i: lkg.i, e: lkg.e, h: lkg.h, a: lkg.a } : null, ver, active, deciding, board, open, health, inc, feed,
    eta: etaOf(rows), ctl: ctl && ctl.sus ? ctl.sus : null };
  const { at: _a, sync: _s, ...cmpNew } = live, { at: _b, sync: _t, ...cmpOld } = live0 || {};
  const liveChanged = !live0 || !same(cmpNew, cmpOld) || now - (live0.at || 0) > 5 * MIN;
  /* a manifest only when it differs from what was read (a train under way changes; a finished one rarely does) */
  const writes = [...touched.values()].filter(m => orig.get(m.id) !== bare(m)).map(m => ({ path: P.train(m.id), data: { ...m, at: now } }));
  if (rowsAt0 !== hash(rows)) writes.push({ path: P.index, data: { at: now, rows } });
  if (stats) { writes.push({ path: P.stats, data: stats }); st.statsDay = new Date(now).toISOString().slice(0, 10); }
  if (liveChanged) writes.push({ path: P.live, data: { ...live, at: now } });
  for (const p of dels) writes.push({ path: p, del: true });
  /* nothing new: nothing written, not even the watcher's own memory */
  const rev = st.rev, quiet = !writes.length && JSON.stringify(st) === st0;
  if (!quiet) { st.rev = rev + 1; writes.push({ path: P.state, data: st }); await store.commit(writes, { rev }); }
  /* the alerts after the records: create() files each id once; the new ones go to the staff Discord when set */
  const filed = [];
  for (const a of alerts) if (!st.alerted.includes(a.id)) { try { if (await store.create('adminAlerts/' + a.id.replace(/\//g, '_'), { t: now, k: 'deploy', lvl: a.lvl, ti: clip(a.ti, 200), x: clip(a.x, 400), seen: false })) filed.push(a); } catch (e) { log('alert: ' + e.message); } }
  if (filed.length) {
    const st2 = stateOf(await store.get(P.state)); st2.alerted = st2.alerted.concat(filed.map(a => a.id)).slice(-100);
    try { await store.commit([{ path: P.state, data: st2 }], { rev: st2.rev }); } catch (e) { log('alerted: ' + e.message); }
    if (post) try { await post(filed, site); } catch (e) { log('discord: ' + e.message); }
  }
  return { active: !!active, pending: going.length > 0, calls: gh.calls, wrote: writes.length, bf: st.bf, backlog, filed: filed.length, health: health.st };
}

/* a store in memory, for dry runs (jobs/stats/deploy-ops.mjs --dry) and the tests: the same three calls as Firestore's */
export function memoryStore(init = {}) {
  const m = new Map(Object.entries(init)), copy = v => v == null ? null : JSON.parse(JSON.stringify(v));
  return { m, get: async p => copy(m.get(p)), create: async (p, d) => { if (m.has(p)) return false; m.set(p, copy(d)); return true; },
    commit: async (writes, { rev }) => {
      const cur = m.has(P.state) ? +m.get(P.state).rev || 0 : 0;
      if (cur !== rev) throw Object.assign(new Error('superseded: another sync wrote first'), { superseded: true });
      for (const w of writes) if (w.del) m.delete(w.path); else m.set(w.path, copy(w.data));
    } };
}
/* the text of the staff Discord message for new deploy alerts (as functions/alerts.js discordText, linking this page) */
export function discordLine(alerts, site) {
  const icon = { alert: '🚨', warn: '⚠️' };
  return alerts.map(a => `${icon[a.lvl] || '•'} **${a.ti.replace(/[*_~`|>]/g, '')}** — ${a.x.replace(/[*_~`|>]/g, '')}`).join('\n').slice(0, 1800) + `\n<${site.replace(/\/$/, '')}/#admin-deploy>`;
}
export { COMPONENTS, COMP_BIT };

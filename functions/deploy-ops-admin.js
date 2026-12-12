// Deployment Operations' controls (docs/deploy-ops.md, "Controls"), through the admin console (functions/admin.js, op
// 'deployOps', admins only). Only what the Deploy workflow already supports, done the way AGENTS.md says a person does it:
//   depart   Run workflow on main (AGENTS.md, Deploying, way 3): deploys main's newest commit at once, the whole train.
//            Also the retry of a failed train and the emergency departure: they are the same run.
//   suspend  switches the Deploy workflow off on GitHub, so no merge, bell or schedule starts a deploy until resume.
//   resume   switches it on again; the next slot (or a departure) deploys what waited.
//   sync     asks the watcher (.github/workflows/deploy-ops.yml) to look at once.
//   status   whether the controls are there, and this server's own build (functions/build-id.js), for the page's check of
//            the functions against the live train's.
// Each refuses while a Deploy run is queued or under way: Deploy's own lock (concurrency deploy-live) would hold a new run
// behind it, and a suspension must never stop a deploy half-way. Each is kept in the audit log (adminAudit: who, what,
// when, the target, the outcome) and in deployOps/control, whose log the page's feed shows. A second departure or look
// asked within a few minutes is the same request (idempotent), not a second run.
// Rolling back is not a control: Hosting's own rollback would put the page behind the functions and the rules (the referee
// refuses saves from an older map, newer_map), so a rollback is a revert pull request on main, then depart.
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { REPO, DEPLOY_WF, OPS_WF, clip } from './deploy-ops.js';
import { serverBuild } from './build-id.js';

export const DEPLOY_ACTIONS = ['status', 'depart', 'suspend', 'resume', 'sync'];
export const DEPART_GAP = 3 * 60e3, SYNC_GAP = 60e3, AUTO_SYNC_GAP = 5 * 60e3, LOG_MAX = 30;
const NO_TOKEN = 'The controls need the release train\'s GitHub token (repository variable TRAIN_BELL on, Firebase secret GITHUB_TRAIN_TOKEN). Until then use the GitHub links on the page.';

async function ask(token, path, { method = 'GET', body = null, fetchImpl = fetch } = {}) {
  const r = await fetchImpl('https://api.github.com' + path, { method, headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'edictum-deploy-ops', authorization: 'Bearer ' + token, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!r.ok) throw Object.assign(new Error(`GitHub answered ${r.status}`), { status: r.status });
  return r.status === 204 ? null : r.json();
}
/* the Deploy runs on main not yet finished, newest first */
export async function goingRuns(token, fetchImpl) {
  const L = (await ask(token, `/repos/${REPO}/actions/workflows/${DEPLOY_WF}/runs?branch=main&per_page=10`, { fetchImpl })).workflow_runs || [];
  return L.filter(r => r && r.status !== 'completed').map(r => ({ n: r.run_number, st: r.status, url: r.html_url }));
}

export async function deployOpsAdmin(db, actor, d, { token = '', fetchImpl = fetch, now = Date.now() } = {}) {
  const action = String(d && d.action || 'status');
  if (!DEPLOY_ACTIONS.includes(action)) throw new HttpsError('invalid-argument', 'Unknown Deployment Operations action.');
  if (action === 'status') return { controls: !!token, server: serverBuild() };
  if (!token) throw new HttpsError('failed-precondition', NO_TOKEN);
  const why = clip(d.why, 300), auto = action === 'sync' && d.auto === true, ref = db.doc('deployOps/control');
  if ((action === 'depart' || action === 'suspend' || action === 'resume') && d.confirm !== action) throw new HttpsError('failed-precondition', 'Confirm the action first.');
  if (action === 'suspend' && why.length < 3) throw new HttpsError('invalid-argument', 'Say why departures are suspended (the audit log keeps it).');
  let who = '';
  try { who = clip((await db.doc('nations/' + actor).get()).get('name'), 60); } catch (e) { /* the uid will do */ }
  const by = who || 'an admin';
  /* the request is claimed first, in a transaction: a second click or a second admin within the gap gets the first */
  const gap = action === 'depart' ? DEPART_GAP : action === 'sync' ? (auto ? AUTO_SYNC_GAP : SYNC_GAP) : 0;
  const claim = await db.runTransaction(async tx => {
    const s = await tx.get(ref), c = s.exists ? s.data() : {}, last = c.last || {};
    if (gap && now - (+last[action] || 0) < gap) return { again: true, at: +last[action] };
    tx.set(ref, { last: { ...last, [action]: now } }, { merge: true });
    return { again: false };
  });
  const audit = (outcome, x) => auto ? null : db.collection('adminAudit').doc().set({ actor, action: 'deploy_' + action, target: action === 'sync' ? OPS_WF : DEPLOY_WF + '@main', outcome, x: clip(x, 300), ...(why ? { why } : {}), at: FieldValue.serverTimestamp() });
  const note = async (x, extra = {}) => db.runTransaction(async tx => {
    const s = await tx.get(ref), c = s.exists ? s.data() : {};
    tx.set(ref, { log: (Array.isArray(c.log) ? c.log : []).concat({ t: now, a: action, by: actor, x: clip(x, 300) }).slice(-LOG_MAX), ...extra }, { merge: true });
  });
  if (claim.again) {
    const msg = action === 'depart' ? 'A departure was already asked for a moment ago; GitHub is starting it.' : 'The watcher was asked to look a moment ago.';
    return { ok: true, again: true, msg };
  }
  /* the watcher, asked to look so the page shows a suspension or a resumption at once (a departure starts a Deploy run,
     which wakes the watcher by itself); a failure here changes nothing of what was done */
  const look = () => ask(token, `/repos/${REPO}/actions/workflows/${OPS_WF}/dispatches`, { method: 'POST', body: { ref: 'main' }, fetchImpl }).catch(() => {});
  const release = () => gap ? ref.set({ last: { [action]: 0 } }, { merge: true }).catch(() => {}) : null;
  const refuse = async x => { await release(); await audit('refused', x); return { ok: false, msg: x }; };
  try {
    if (action === 'sync') {
      await ask(token, `/repos/${REPO}/actions/workflows/${OPS_WF}/dispatches`, { method: 'POST', body: { ref: 'main' }, fetchImpl });
      await audit('completed', 'The watcher was asked to look now.');
      return { ok: true, msg: 'The watcher is looking now; the page updates within a minute or two.' };
    }
    const wf = String((await ask(token, `/repos/${REPO}/actions/workflows/${DEPLOY_WF}`, { fetchImpl })).state || '');
    if (action === 'resume') {
      if (wf === 'active') { await audit('completed', 'Already running: nothing to resume.'); return { ok: true, again: true, msg: 'Departures were not suspended.' }; }
      await ask(token, `/repos/${REPO}/actions/workflows/${DEPLOY_WF}/enable`, { method: 'PUT', fetchImpl });
      await note(`Departures resumed by ${by}.`, { sus: null });
      await audit('completed', 'The Deploy workflow is switched on again.');
      await look();
      return { ok: true, msg: 'Departures resumed. The next slot deploys what waited; Depart now sends it at once.' };
    }
    if (wf !== 'active' && action === 'depart') return refuse('Departures are suspended: resume them first.');
    if (wf !== 'active' && action === 'suspend') { await audit('completed', 'Already suspended.'); return { ok: true, again: true, msg: 'Departures were already suspended.' }; }
    const going = await goingRuns(token, fetchImpl);
    if (going.length) return refuse(`Deploy run #${going[0].n} is ${going[0].st === 'in_progress' ? 'under way' : 'waiting to start'}. ${action === 'suspend' ? 'Suspend once it has ended: a suspension never stops a deploy half-way.' : 'Its lock (deploy-live) would hold a new departure behind it: depart again once it has ended.'}`);
    if (action === 'depart') {
      await ask(token, `/repos/${REPO}/actions/workflows/${DEPLOY_WF}/dispatches`, { method: 'POST', body: { ref: 'main' }, fetchImpl });
      await note(`Departure requested by ${by}${why ? ': ' + why : ''}.`);
      await audit('completed', 'Run workflow on main: the whole train deploys main\'s newest commit.');
      return { ok: true, msg: 'Departure requested: GitHub starts the Deploy run in a few seconds, and the train shows here once it leaves.' };
    }
    await ask(token, `/repos/${REPO}/actions/workflows/${DEPLOY_WF}/disable`, { method: 'PUT', fetchImpl });
    await note(`Departures suspended by ${by}: ${why}`, { sus: { by: actor, name: who, t: now, why } });
    await audit('completed', 'The Deploy workflow is switched off on GitHub: no deploy starts until resumed.');
    await look();
    return { ok: true, msg: 'Departures suspended. Nothing deploys, not even a hotfix, until you resume.' };
  } catch (e) {
    const x = e && e.status === 403 || e && e.status === 401 ? 'GitHub refused the release train\'s token (it needs Actions: read and write on this repository).' : `GitHub could not be reached (${(e && e.message) || e}).`;
    await audit('failed', x).catch(() => {});
    await release();
    throw new HttpsError('unavailable', x);
  }
}

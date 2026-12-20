// The bug desk and pull requests (docs/bug-desk.md, "Tickets named in a pull request's title"). A pull request whose
// title names a ticket (VIT-XXXXX, or FR-VIT-XXXX for one of the Forbidden Reach) moves that ticket by itself:
//   - opened, or its title edited to name it: the ticket is In progress, and its Fixed by is that pull request;
//   - merged: the ticket goes On train, and its player gets a letter giving the time the fix reaches the game (the next
//     slot of the release train, or a few minutes for a hotfix or [deploy now]); a fix already in the game: Resolved;
//   - closed without merging: the staff's timeline says so, and the ticket stays as it is.
// After the deploy, scripts/bug-train.mjs makes the On train tickets Resolved and tells their players, as it does for a
// ticket the team put on the train by hand. A ticket On train, Resolved or Closed is left alone, and so is the rest of a
// known bug's group, which moves with the ticket the title names, as the desk moves it.
//
// The workflow .github/workflows/bug-pr.yml runs it on each pull request to main (pull_request, with main's own copy of
// this script checked out, never the pull request's; pull_request_target is blocked on public repositories), and from
// Actions > Bug tickets from pull requests > Run workflow for one pull request by number.
//
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node scripts/bug-pr.mjs --project <id> --event <payload.json>
//   GOOGLE_APPLICATION_CREDENTIALS=... GITHUB_TOKEN=... node scripts/bug-pr.mjs --project <id> --pr 1202
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/bug-pr.mjs --project demo-edictum --event <payload.json>
import { appendFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SLOTS, DEPLOY_NOW, HOTFIX, nextSlot, slotsOf } from './release-train.mjs';
import { utc } from './bug-train.mjs';

export const BY = 'github';                 /* who the timeline names for these changes (the desk shows "GitHub") */
export const REPO = 'simmeh024/edictumgame';
export const SOON = 15 * 60e3;              /* a hotfix or [deploy now]: in the game within minutes, as the desk says */
export const TRUSTED = ['OWNER', 'MEMBER', 'COLLABORATOR'];
/* the statuses a pull request moves on; On train, Resolved and Closed are left as they are */
export const OPEN = ['new', 'investigating', 'seen', 'waiting', 'progress', 'reopened'];
const TICKET = /\b(?:FR-)?VIT-[A-Z0-9]{4,5}\b/gi;

const num = v => (typeof v === 'number' && isFinite(v) ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0);
const plain = s => String(s == null ? '' : s).slice(0, 120);

/* the tickets a title names, once each, in capitals: "Claim a discovery's hex on its own (VIT-VAF17)" → ['VIT-VAF17'] */
export function ticketsIn(title) {
  return [...new Set([...String(title || '').matchAll(TICKET)].map(m => m[0].toUpperCase()))].slice(0, 20);
}

/* a pull request from GitHub's API or a webhook → what this script needs of it */
export function prOf(j) {
  const labels = Array.isArray(j && j.labels) ? j.labels.map(l => String((l && l.name) || '').toLowerCase()) : [];
  const title = String((j && j.title) || '');
  return {
    n: Number(j && j.number) || 0, title, url: String((j && j.html_url) || ''),
    open: !!j && j.state === 'open', pm: j && j.merged_at ? Date.parse(j.merged_at) : 0,
    soon: DEPLOY_NOW.test(title) || labels.includes(HOTFIX),
    /* a branch of this repository (only those who may push make one) or a member's: the In progress step comes only
       from them, so a stranger's pull request names no ticket. A merge is always the team's. */
    trusted: !!j && ((j.head && j.base && j.head.repo && j.base.repo && j.head.repo.full_name === j.base.repo.full_name) || TRUSTED.includes(j.author_association)),
  };
}

/* the step a pull request event is → 'open' | 'merged' | 'closed' | null. action: the webhook's (opened, edited,
   reopened, closed), or none when one pull request is looked at by hand */
export function stepOf(pr, action = '', changes = null) {
  if (pr.pm) return action && action !== 'closed' ? null : 'merged';
  if (!pr.open) return action === 'closed' || !action ? 'closed' : null;
  if (action === 'edited' && !(changes && changes.title)) return null;   /* only a new title can name a new ticket */
  return pr.trusted ? 'open' : null;
}

/* one ticket → {do: 'dev' | 'link' | 'train' | 'resolve' | 'note', eta?} | null.
   t: the ticket ({st, ...}), staff: its bugStaff ({pr, ...}); step from stepOf; pr from prOf; last: the database's
   deskTrain/last (the newest deploy that went live); slots: the train's hours ([] when it is off: every merge deploys) */
export function prPlan(t, staff, { step, pr, now, last = null, slots = DEFAULT_SLOTS }) {
  if (!t || !OPEN.includes(t.st)) return null;
  const mine = Number(staff && staff.pr) === pr.n;
  if (step === 'open') return t.st !== 'progress' ? { do: 'dev' } : mine ? null : { do: 'link' };
  if (step === 'closed') return mine ? { do: 'note' } : null;
  if (step !== 'merged' || !(pr.pm > 0)) return null;
  if (last && last.ok && num(last.headT) > 0 && pr.pm <= num(last.headT)) return { do: 'resolve' };
  const from = Math.max(now, pr.pm);
  return { do: 'train', eta: pr.soon || !slots.length ? from + SOON : nextSlot(from, slots) };
}

const logged = (staff, x, now) => [...(Array.isArray(staff && staff.log) ? staff.log : []), { k: 'e', by: BY, x, t: now }].slice(-300);

/* the pull request's tickets, in whichever database each lives (dbs: [[label, db]], (default) first; an FR-VIT- ticket
   is the Reach's, an older Reach ticket has a plain VIT- number and is found there), with the rest of each one's known
   bug group, all moved by the plan. → a report */
export async function runBugPr(dbs, { step, pr, ids, now = Date.now(), slots = DEFAULT_SLOTS, Timestamp }) {
  const ts = ms => (Timestamp ? Timestamp.fromMillis(ms) : ms);
  const report = { pr: pr.n, step, named: ids, moved: [], left: [], missing: [] };
  const found = new Map();                  /* label → ids found there */
  for (const id of ids) {
    let at = null;
    for (const [label, db] of dbs) {
      if (label === '(default)' && /^FR-VIT-/.test(id)) continue;
      if ((await db.doc('bugs/' + id).get()).exists) { at = label; break; }
    }
    if (at) found.set(at, [...(found.get(at) || []), id]); else report.missing.push(id);
  }
  for (const [label, db] of dbs) {
    const named = found.get(label);
    if (!named) continue;
    /* the tickets and their groups: a known bug's reports share one fix */
    const tickets = new Map();
    for (const id of named) {
      const s = await db.doc('bugs/' + id).get();
      const t = { id, ...s.data() };
      tickets.set(id, t);
      if (t.kid) for (const k of (await db.collection('bugs').where('kid', '==', t.kid).get()).docs) if (!tickets.has(k.id)) tickets.set(k.id, { id: k.id, ...k.data() });
    }
    const lastSnap = await db.doc('deskTrain/last').get(), last = lastSnap.exists ? lastSnap.data() : null;
    const list = [...tickets.values()];
    const staffSnaps = await db.getAll(...list.map(t => db.doc('bugStaff/' + t.id)));
    const staffOf = new Map(staffSnaps.map(s => [s.id, s.exists ? s.data() : {}]));
    const kids = [...new Set(list.map(t => t.kid).filter(Boolean))];
    const knownSnaps = kids.length ? await db.getAll(...kids.map(k => db.doc('known/' + k))) : [];
    const known = new Set(knownSnaps.filter(s => s.exists).map(s => s.id)), told = new Set();
    const batch = db.batch();
    for (const t of list) {
      const staff = staffOf.get(t.id) || {}, p = prPlan(t, staff, { step, pr, now, last, slots });
      if (!p) { report.left.push({ id: t.id, db: label, st: t.st }); continue; }
      const ref = db.doc('bugs/' + t.id), was = Number(staff.pr) > 0 && Number(staff.pr) !== pr.n ? ` (was #${staff.pr})` : '';
      const letter = o => t.by && batch.set(db.collection('bugLetters/' + t.by + '/items').doc(), { report: t.id, ti: plain(t.ti), t: ts(now), ...o });
      const said = x => batch.set(db.collection('bugThreads/' + t.id + '/items').doc(), { by: BY, a: 's', x, t: ts(now) });
      const named1 = ids.includes(t.id) ? `pull request #${pr.n} names this ticket in its title` : `pull request #${pr.n} names a ticket of this known bug (${t.kid}) in its title`;
      if (p.do === 'dev') {
        batch.update(ref, { st: 'progress', ut: ts(now), uby: BY, responseAt: null });
        letter({ x: '', st: 'progress' });
        said('Status: In progress. Work on a fix has started.');
        batch.set(db.doc('bugStaff/' + t.id), { pr: pr.n, log: logged(staff, `${named1}: In progress, Fixed by #${pr.n}${was}`, now) }, { merge: true });
        if (t.kid && known.has(t.kid) && !told.has(t.kid)) { told.add(t.kid); batch.set(db.doc('known/' + t.kid), { st: 'inv', linked: true, ut: ts(now) }, { merge: true }); }
      } else if (p.do === 'link') {
        batch.set(db.doc('bugStaff/' + t.id), { pr: pr.n, log: logged(staff, `${named1}: Fixed by #${pr.n}${was}`, now) }, { merge: true });
      } else if (p.do === 'train') {
        batch.update(ref, { st: 'train', ut: ts(now), uby: BY, responseAt: null, eta: p.eta, pm: pr.pm });
        letter({ x: '', st: 'train', eta: p.eta });
        said('Status: On train. The fix reaches the game at ' + utc(p.eta) + '.');
        batch.set(db.doc('bugStaff/' + t.id), { pr: pr.n, res: 'fixed', dep: '',
          log: logged(staff, `${named1} and is merged: on the train, in the game at ${utc(p.eta)}${pr.soon ? ' (a hotfix or [deploy now])' : ''}; resolution Fixed${was}`, now) }, { merge: true });
      } else if (p.do === 'resolve') {
        batch.update(ref, { st: 'fixed', ut: ts(now), uby: BY, responseAt: null });
        letter({ x: '', st: 'fixed', kind: 'live' });
        said('Status: Resolved. The fix is in the game.');
        batch.set(db.doc('bugStaff/' + t.id), { pr: pr.n, res: 'fixed', dep: '', rs: now, log: logged(staff, `${named1} and is merged, and it is already in the game: resolved${was}`, now) }, { merge: true });
        if (t.kid && !told.has(t.kid)) { told.add(t.kid); batch.set(db.doc('known/' + t.kid), { st: 'fixed', ut: ts(now) }, { merge: true }); }
      } else if (p.do === 'note') {
        batch.set(db.doc('bugStaff/' + t.id), { log: logged(staff, `pull request #${pr.n} was closed without merging: the ticket stays ${t.st === 'progress' ? 'In progress' : 'as it is'}`, now) }, { merge: true });
      }
      report.moved.push({ id: t.id, db: label, do: p.do, ...(p.eta ? { eta: p.eta } : {}) });
    }
    if (report.moved.some(m => m.db === label)) await batch.commit();
  }
  return report;
}

const opt = (args, k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };

async function main() {
  const args = process.argv.slice(2), env = process.env;
  const projectId = opt(args, '--project') || env.GCLOUD_PROJECT || env.FIREBASE_PROJECT_ID;
  if (!projectId) { console.error('bug-pr.mjs: name the project with --project <id>'); process.exit(2); }
  const now = Number(opt(args, '--now')) || Date.now();
  let j = null, action = '', changes = null;
  const byHand = opt(args, '--pr') || '';
  const path = opt(args, '--event') || env.GITHUB_EVENT_PATH;
  const payload = !byHand && path ? JSON.parse(readFileSync(path, 'utf8')) : null;
  const n = Number(byHand || (payload && payload.inputs && payload.inputs.pr) || 0);
  if (payload && payload.pull_request) { j = payload.pull_request; action = String(payload.action || ''); changes = payload.changes || null; }
  else if (Number.isInteger(n) && n > 0) {
    const headers = { accept: 'application/vnd.github+json', ...(env.GITHUB_TOKEN ? { authorization: 'Bearer ' + env.GITHUB_TOKEN } : {}) };
    const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY || REPO}/pulls/${n}`, { headers });
    if (!r.ok) { console.error(`bug-pr.mjs: GitHub did not give pull request #${n} (${r.status})`); process.exit(1); }
    j = await r.json();
  } else { console.error('bug-pr.mjs: give --pr <number>, or --event <a pull_request payload>'); process.exit(2); }
  const pr = prOf(j), ids = ticketsIn(pr.title), step = stepOf(pr, action, changes);
  const say = x => { console.log(x); if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, x + '\n'); };
  if (!ids.length || !step) { say(`Pull request #${pr.n}: ${!ids.length ? 'its title names no ticket' : 'nothing for the bug desk to do (' + (action || 'looked at by hand') + ')'}.`); return; }
  const slots = slotsOf(env.DEPLOY_SLOTS).slots;
  /* firebase-admin is the referee's (functions/), installed by the workflow before this runs */
  const require = createRequire(new URL('../functions/package.json', import.meta.url));
  const { initializeApp, applicationDefault } = require('firebase-admin/app');
  const { getFirestore, Timestamp } = require('firebase-admin/firestore');
  const emulated = !!env.FIRESTORE_EMULATOR_HOST;
  if (emulated) env.METADATA_SERVER_DETECTION = 'none';
  const app = initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
  const report = await runBugPr([['(default)', getFirestore(app)], ['forbidden', getFirestore(app, 'forbidden')]], { step, pr, ids, now, slots, Timestamp });
  console.log(JSON.stringify(report, null, 1));
  const words = { dev: 'In progress', link: 'Fixed by linked', train: 'On train', resolve: 'Resolved (already in the game)', note: 'noted: closed without merging' };
  say(`### The bug desk: pull request #${pr.n}\n\n` + [
    ...report.moved.map(m => `- ${m.id}: ${words[m.do]}${m.eta ? ', in the game at ' + utc(m.eta) : ''}`),
    ...report.left.map(m => `- ${m.id}: left as it is (${m.st})`),
    ...report.missing.map(id => `- ${id}: no such ticket`)].join('\n'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

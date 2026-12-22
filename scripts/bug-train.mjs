// The bug desk's release train (docs/bug-desk.md, part 4). A ticket the team resolved with a merged pull request goes
// On train: its player is told when the fix reaches the game. After each deploy this moves those tickets on:
//   - the deploy went live: each ticket whose pull request is in the commit that went live (inCommit) is Resolved, and its
//     player gets a letter saying the fix is in the game;
//   - the deploy failed: the staff see "Error, not deployed" on the ticket, and the next slot of the train tries again;
//     the player keeps On train, with a letter giving the new time only when the time changed.
// And it keeps the desk tidy (also from the staff alerts job, jobs/stats/alerts.mjs, a few times a day):
//   - a Resolved ticket closes itself five days later; a player who writes after that sends a new report;
//   - a ticket Waiting for player closes itself when the player has not answered in seven days (deskConfig/sla.w);
//   - a ticket still On train whose fix is already live (deskTrain/last) is Resolved.
// Each database: (default) and the Forbidden Reach's own (forbidden), where its tickets live.
//
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node scripts/bug-train.mjs --project <id> --outcome success
//   node scripts/bug-train.mjs --project <id> --house                 # the tidying alone
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/bug-train.mjs --project demo-edictum --outcome success --head-time <ms> [--head-pr <n>]
//
// The deploy workflow runs it after the deploy, whether the deploy went through or not (.github/workflows/deploy.yml,
// "Move the bug desk's tickets on the train"). It prints a JSON report.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SLOTS, nextSlot, slotsOf } from './release-train.mjs';

export const HOUR = 36e5, DAY = 864e5;
export const RESOLVED_DAYS = 5;            /* a Resolved ticket closes itself after these */
export const WAIT_DAYS = 7;                /* Waiting for player, unanswered (deskConfig/sla.w changes it, 1 to 60) */
export const LIMIT = 500;                  /* tickets looked at in one database in one run */
export const BY = 'train';                 /* who the timeline names for these changes */
export const CLOSED_WAIT = 'We closed this report because we did not hear back from you in seven days. If the problem is still there, send a new report from the Report a bug page.';

const num = v => (typeof v === 'number' && isFinite(v) ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0);
/* "18:00 UTC on 11 Dec", for the staff's timeline (the player's letter shows the time in the player's own zone) */
export const utc = ms => { const d = new Date(ms); return `${d.toISOString().slice(11, 16)} UTC on ${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`; };
export const waitDays = cfg => { const w = Number(cfg && cfg.w); return Number.isInteger(w) && w >= 1 && w <= 60 ? w : WAIT_DAYS; };

/* the pull request a commit on main merged, from the first line of its message as GitHub writes it, or 0. Only that
   line counts: a "(#839)" at the end of a title is as often an issue here */
export const prOfHead = subject => { const m = /^Merge pull request #(\d+) from \S/.exec(String(subject || '')); return m ? Number(m[1]) : 0; };
/* whether a pull request (its number, and when it was merged, ms) is in a commit ({headT: when it was made, ms, pr: the
   pull request it merged}): merged at or before it, or merged by it. The second is needed because GitHub notes the time
   of a merge just after it makes the commit, a second later more often than not (61 of 100 merges, December 2026): by
   time alone, the pull request a deploy was started for was not in it, and its ticket stayed On train until the deploy
   after (VIT-LPG31, a hotfix). A few seconds' grace would do too, but could take in the next merge as well. */
export const inCommit = (c, pr, pm) => !!c && num(pm) > 0 && (num(pm) <= num(c.headT) || (num(c.pr) > 0 && Number(pr) === num(c.pr)));

/* After a deploy → [{id, do: 'resolve'} | {id, do: 'error', eta, tell}]. tickets: [{id, st, pr (its Fixed by), pm (when
   that pull request was merged, ms), eta}]. ok: the deploy went live; headT, pr: the commit it deployed (inCommit).
   slots: the train's hours ([] when it is off: no new time to give). */
export function trainPlan(tickets, { ok, headT, pr = 0, now, slots = DEFAULT_SLOTS }) {
  const out = [];
  for (const t of tickets) {
    if (!t || t.st !== 'train' || !inCommit({ headT, pr }, t.pr, t.pm)) continue;
    if (ok) { out.push({ id: t.id, do: 'resolve' }); continue; }
    const eta = slots.length ? nextSlot(now, slots) : num(t.eta);
    out.push({ id: t.id, do: 'error', eta, tell: slots.length > 0 && Math.abs(eta - num(t.eta)) >= 60e3 });
  }
  return out;
}

/* The tidying → [{id, do: 'close', why: 'resolved' | 'waiting'} | {id, do: 'resolve'}]. last: deskTrain/last, the
   newest deploy that went live ({ok, headT, pr}), or null. */
export function housePlan(tickets, { now, cfg = null, last = null }) {
  const out = [], wait = waitDays(cfg) * DAY;
  for (const t of tickets) {
    if (!t) continue;
    const since = Math.max(num(t.ut), num(t.t));
    if (t.st === 'fixed' && since && now - since >= RESOLVED_DAYS * DAY) out.push({ id: t.id, do: 'close', why: 'resolved' });
    else if (t.st === 'waiting' && !num(t.responseAt) && since && now - since >= wait) out.push({ id: t.id, do: 'close', why: 'waiting' });
    else if (t.st === 'train' && last && last.ok && inCommit(last, t.pr, t.pm)) out.push({ id: t.id, do: 'resolve' });
  }
  return out;
}

const plain = s => String(s == null ? '' : s).slice(0, 120);
const logged = (staff, x, now) => [...(Array.isArray(staff && staff.log) ? staff.log : []), { k: 'e', by: BY, x, t: now }].slice(-300);

/* One database: reads the tickets the train and the tidying care about, writes what the plans say. → a report. */
export async function runBugTrain(db, { now = Date.now(), deploy = null, house = true, Timestamp, label = '(default)' } = {}) {
  const ts = ms => (Timestamp ? Timestamp.fromMillis(ms) : ms), report = { db: label, resolved: [], errors: [], told: [], closed: [] };
  const q = await db.collection('bugs').where('st', 'in', ['train', 'fixed', 'waiting']).limit(LIMIT).get();
  const tickets = q.docs.map(d => ({ id: d.id, ...d.data() }));
  report.looked = tickets.length;
  const [cfgSnap, lastSnap] = await Promise.all([db.doc('deskConfig/sla').get(), db.doc('deskTrain/last').get()]);
  const cfg = cfgSnap.exists ? cfgSnap.data() : null;
  let last = lastSnap.exists ? lastSnap.data() : null;
  const staffOf = new Map(), staffFor = async ids => { const miss = ids.filter(id => !staffOf.has(id)); if (miss.length) for (const s of await db.getAll(...miss.map(id => db.doc('bugStaff/' + id)))) staffOf.set(s.id, s.exists ? s.data() : {}); };
  /* Fixed by is the staff's field: the plans need it for the tickets On train */
  await staffFor(tickets.filter(t => t.st === 'train').map(t => t.id));
  for (const t of tickets) if (t.st === 'train') t.pr = Number(staffOf.get(t.id).pr) || 0;
  const live = deploy && deploy.ok ? { ok: true, headT: deploy.headT, pr: num(deploy.pr), sha: String(deploy.sha || ''), run: String(deploy.run || ''), t: ts(now) } : null;
  const plan = [];
  if (deploy) {
    plan.push(...trainPlan(tickets, { ...deploy, now }));
    if (live) last = live;
  }
  if (house) for (const p of housePlan(tickets, { now, cfg, last })) if (!plan.some(x => x.id === p.id)) plan.push(p);
  if (!plan.length) { if (live) await db.doc('deskTrain/last').set(live); return report; }
  const byId = new Map(tickets.map(t => [t.id, t]));
  await staffFor(plan.map(p => p.id));
  const known = new Set();
  let batch = db.batch(), n = 0;
  const flush = async () => { if (n) await batch.commit(); batch = db.batch(); n = 0; };
  for (const p of plan) {
    const t = byId.get(p.id), staff = staffOf.get(p.id) || {}, ref = db.doc('bugs/' + p.id);
    const letter = o => t.by && batch.set(db.collection('bugLetters/' + t.by + '/items').doc(), { report: p.id, ti: plain(t.ti), t: ts(now), ...o });
    const said = x => batch.set(db.collection('bugThreads/' + p.id + '/items').doc(), { by: BY, a: 's', x, t: ts(now) });
    if (p.do === 'resolve') {
      batch.update(ref, { st: 'fixed', ut: ts(now), uby: BY, responseAt: null });
      letter({ x: '', st: 'fixed', kind: 'live' });
      said('Status: Resolved. The fix is in the game.');
      batch.set(db.doc('bugStaff/' + p.id), { dep: '', rs: now, log: logged(staff, 'the fix went live with the update: resolved', now) }, { merge: true });
      if (t.kid && !known.has(t.kid)) { known.add(t.kid); batch.set(db.doc('known/' + t.kid), { st: 'fixed', ut: ts(now) }, { merge: true }); }
      report.resolved.push(p.id); n += 4;
    } else if (p.do === 'error') {
      batch.set(db.doc('bugStaff/' + p.id), { dep: 'err', depT: now, depRun: String((deploy && deploy.run) || ''),
        log: logged(staff, 'the update failed, so the fix is not in the game yet: the next train tries again' + (p.tell ? ', at ' + utc(p.eta) : ''), now) }, { merge: true });
      report.errors.push(p.id); n += 1;
      if (p.tell) {
        batch.update(ref, { eta: p.eta });
        letter({ x: '', st: 'train', kind: 'eta', eta: p.eta });
        said('The update was delayed. The fix now moves to the game at ' + utc(p.eta) + '.');
        report.told.push(p.id); n += 3;
      }
    } else if (p.do === 'close') {
      const waiting = p.why === 'waiting';
      batch.update(ref, waiting ? { st: 'closed', note: CLOSED_WAIT, ut: ts(now), uby: BY, responseAt: null } : { st: 'closed', ut: ts(now), uby: BY });
      if (waiting) letter({ x: CLOSED_WAIT, st: 'closed' });
      said(waiting ? 'Status: Closed. ' + CLOSED_WAIT : 'Status: Closed, five days after the fix went live.');
      batch.set(db.doc('bugStaff/' + p.id), { log: logged(staff, waiting ? `closed itself: no answer from the player in ${waitDays(cfg)} days` : 'closed itself, five days after it was resolved', now) }, { merge: true });
      report.closed.push(p.id); n += 4;
    }
    if (n >= 400) await flush();
  }
  if (live) { batch.set(db.doc('deskTrain/last'), live); n++; }
  await flush();
  return report;
}

const opt = (args, k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };

async function main() {
  const args = process.argv.slice(2), env = process.env;
  const projectId = opt(args, '--project') || env.GCLOUD_PROJECT || env.FIREBASE_PROJECT_ID;
  if (!projectId) { console.error('bug-train.mjs: name the project with --project <id>'); process.exit(2); }
  const house = args.includes('--house'), outcome = opt(args, '--outcome'), now = Number(opt(args, '--now')) || Date.now();
  if (!house && !['success', 'failure', 'cancelled'].includes(outcome)) { console.error('bug-train.mjs: --outcome success|failure, or --house'); process.exit(2); }
  let headT = Number(opt(args, '--head-time')) || 0, pr = Number(opt(args, '--head-pr')) || 0;
  if (!house && !headT) {
    try { const [ct, ...subject] = execFileSync('git', ['log', '-1', '--format=%ct %s'], { encoding: 'utf8' }).trim().split(' '); headT = Number(ct) * 1000 || 0; pr = pr || prOfHead(subject.join(' ')); } catch { headT = 0; }
  }
  const deploy = house ? null : { ok: outcome === 'success', headT: headT || now, pr, sha: env.GITHUB_SHA || '', run: opt(args, '--run') || env.RUN_URL || '', slots: slotsOf(env.DEPLOY_SLOTS).slots };
  /* firebase-admin is the referee's (functions/), installed by the deploy before this runs */
  const require = createRequire(new URL('../functions/package.json', import.meta.url));
  const { initializeApp, applicationDefault } = require('firebase-admin/app');
  const { getFirestore, Timestamp } = require('firebase-admin/firestore');
  const emulated = !!env.FIRESTORE_EMULATOR_HOST;
  if (emulated) env.METADATA_SERVER_DETECTION = 'none';
  const app = initializeApp(emulated ? { projectId } : { projectId, credential: applicationDefault() });
  const out = [];
  for (const [label, db] of [['(default)', getFirestore(app)], ['forbidden', getFirestore(app, 'forbidden')]]) {
    try { out.push(await runBugTrain(db, { now, deploy, house: true, Timestamp, label })); }
    catch (e) { out.push({ db: label, failed: String((e && e.message) || e).slice(0, 300) }); }
  }
  console.log(JSON.stringify(out, null, 1));
  const line = r => r.failed ? `${r.db}: could not be read (${r.failed})` : `${r.db}: ${r.resolved.length} resolved, ${r.errors.length} marked Error, not deployed (${r.told.length} players told the new time), ${r.closed.length} closed`;
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `### The bug desk's train\n\n${out.map(r => '- ' + line(r)).join('\n')}\n`);
  if (out.every(r => r.failed)) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

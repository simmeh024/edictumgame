/* The go-live switch (docs/forbidden-reach.md › 15; part 0, PR 15; #777).

   Every part of Operation Citadel Ares, Pax Aeterna and Doctrina Imperii ships dark: on in the Forbidden Reach, off in
   the real regions until its switch in regionStatus/_ca is turned on (functions/ca-gate.js). This is the one way a
   switch is turned on: Admin portal › Forbidden Reach › Put a part live.
     1. The dry run (op caGoDry). For the parts chosen it reads the switches, the presses still to come, how many nations
        each real region has, and each part's own dry-run report, and it says whether the parts can go live. It writes
        nothing at all, not even the audit log.
     2. One confirmation (op caGoPress), now or at a time. The server runs the dry run again and refuses if it fails, or
        if anything it reported has changed since the admin read it (its digest). A press is recorded, with its parts and
        its time, and logged.
     3. Going live (caGoRun): each part's own go-live steps, in order, then its switch. A press runs once: a second press,
        a double click, the clock and the admin's own call arriving together all find the press already taken and do
        nothing. A part that is already on is left as it is.
   A press set for a time waits in the queue (caGoLive/_next) and the every-minute clock (functions/haalesh-exile-clock.js)
   runs it in the minute it falls due: one read a minute, nothing more while the queue is empty. Until then an admin can
   cancel it. Every press, cancellation, part turned on and failure is in the admin audit log.

   Nothing here turns a part on by itself, and this PR turns none on: a part can go live only once its own go-live pull
   request has marked it ready, below. Until then its dry run says so and a press is refused.

   How a part registers its go-live (for the builder of a part's go-live issue: 1f-18 for ca1, pa-20, pa-29, di-16, …):
     - set `ready: true` in its entry of CA_GOLIVE, in the same pull request that wires it in;
     - add its steps, in the order they must run. A step is
         { id: 'muster', label: 'Muster Day: every nation’s army becomes units',
           dry: async ctx => ({ ok: true, lines: ['331 nations would be mustered'] }),
           run: async ctx => ({ lines: ['331 nations mustered'] }) }
       where ctx is { db, part, now, nations, press }: in the dry run nations is {total, regions: {<region>: n}, npcs}
       and press is null; in run() nations is null (count what you need) and press is the press being run.
       dry() must read only: the dry run writes nothing (test/ca-golive-admin.test.mjs checks every database). Return
       ok: false, with lines saying why, to keep the part from going live.
       run() may write. It must be safe to run again (a press that failed half-way is pressed again after a new dry run),
       and it should finish within a couple of minutes: a longer one works in batches, or in a job of its own that the
       step starts.
     - the part's switch is turned on after its last step, by this file. A step never writes regionStatus/_ca itself: what it
       has for that document beside the switch it returns (ca: {pz}, the regions' pauses, #846), and it is written with it.
     - add what turning it back must do to `back` (below, #778), if anything: steps of the same shape, which run after its
       switch has gone off again. ctx.press is then the turn-back's own record (kind: 'back'). They must be safe to run
       again as well: a turn-back whose step failed is finished by running its steps again. Nothing is deleted by
       turning back, so a step only does what the old system needs to carry on (for ca1: the city slots its wars freed
       stay reserved for 48 hours, idea 441).
   Turning a switch back within 48 hours (part 0, PR 15b, #778) is below the presses. The rollback export (PR 17, #779;
   functions/ca-export.js) is made by each press just before its first switch goes on, and nothing goes live without it:
   the emergency way back, which an admin restores below the parts live, within 48 hours.
   The Forbidden Reach stays open after a part goes live (PR 18, #780; functions/fr-reset.js). Once a press has turned at
   least one switch on, the Reach is reset to the start the press chose (or left as it is), and every tester with a nation
   of their own becomes a Forbidden Reach Veteran, once. Neither can undo the go-live: a failure is in the press's results
   and the audit log, and the admin resets the Reach again from the portal. */
import { createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { defaultDb } from './db.js';
import { CA_PARTS, CA_DOC, caPartsOf, caForget } from './ca-gate.js';
import { serverBuild } from './build-id.js';
import { CA_X_LIVE, caExportMake, caExportsDue, caExportDelete, caExportList, caRestoreDry, caRestore } from './ca-export.js';
import { frResetDry, frAfterGoLive, frStartOf } from './fr-reset.js';
import { MUSTER_STEP } from './ca-muster-day.js';
import { MOVE_STEP } from './ca-bld-move.js';
import { NPC_STEP } from './ca-npc.js';
import { PAUSE_STEP } from './ca-pause-live.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the presses, one document each, and the queue of those still to come; server only (no rule lets a client in) */
export const CA_GO_COL = 'caGoLive';
export const CA_GO_NEXT = CA_GO_COL + '/_next';
/* the admin portal's ops (functions/admin.js, admins only). Not CA_OPS: they act on the real world, switch or no switch */
export const CA_GO_OPS = Object.freeze(['caGoDry', 'caGoPress', 'caGoList', 'caGoCancel', 'caBackDry', 'caBack', 'caRestoreDry', 'caRestore']);
/* a press set for a time: at least a minute ahead (the clock's step), at most thirty days */
export const CA_GO_MIN_AHEAD = 60e3;
export const CA_GO_MAX_AHEAD = 30 * 864e5;
/* a press still running after this long has stopped without finishing: an admin may mark it failed, and the clock does */
export const CA_GO_STALE = 15 * 60e3;
/* the presses the portal lists */
const CA_GO_LIST = 20;

/* each part's go-live: whether its go-live pull request has marked it ready, its steps, and what turning it back does
   (back). None is ready yet. Steps registered so far: ca1's Muster Day (functions/ca-muster-day.js, #807),
   the military buildings' move to the first base (functions/ca-bld-move.js, #808) and the armies of computer nations
   (functions/ca-npc.js, #810), and the pause of the wars that are on (functions/ca-pause-live.js, #846), last; ca1 stays unready
   until its go-live pull request (1f-18) marks it */
const STEPS = Object.freeze({ ca1: Object.freeze([MUSTER_STEP, MOVE_STEP, NPC_STEP, PAUSE_STEP]) });
const plan = k => Object.freeze({ ready: false, steps: STEPS[k] || Object.freeze([]), back: Object.freeze([]) });
export const CA_GOLIVE = Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k => [k, plan(k)])));

const KEYS = Object.keys(CA_PARTS);
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const sha = s => createHash('sha256').update(s).digest('hex');
const bad = (msg, code) => new HttpsError('invalid-argument', msg, { code });
const refuse = (msg, code, extra) => new HttpsError('failed-precondition', msg, { code, ...extra });

/* the parts chosen: known keys, each once, in the order of CA_PARTS (which is the order they go live in) */
export function caGoParts(v) {
  if (!Array.isArray(v) || !v.length || v.length > KEYS.length) throw bad('Choose the parts to put live.', 'ca_parts');
  for (const k of v) if (!has(CA_PARTS, k)) throw bad('That is not a part of the update.', 'ca_part');
  const set = new Set(v);
  if (set.size !== v.length) throw bad('Each part once.', 'ca_parts');
  return KEYS.filter(k => set.has(k));
}
/* when a press goes live: 0 (or nothing) is now; otherwise a time a minute to thirty days ahead */
export function caGoWhen(v, now = Date.now()) {
  if (v === undefined || v === null || v === 0) return 0;
  const at = Number(v);
  if (!Number.isFinite(at) || at < now + CA_GO_MIN_AHEAD) throw bad('Choose a time at least a minute from now, or go live now.', 'ca_when');
  if (at > now + CA_GO_MAX_AHEAD) throw bad('Choose a time within thirty days.', 'ca_when');
  return Math.floor(at);
}
/* the queue's entries, earliest first, whatever the document holds */
export function caGoQueue(data) {
  const q = data && Array.isArray(data.q) ? data.q : [];
  return q.filter(e => e && typeof e.id === 'string' && e.id && Number.isFinite(e.at) && Array.isArray(e.parts))
    .map(e => ({ id: e.id, at: e.at, parts: e.parts.filter(k => has(CA_PARTS, k)) }))
    .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}
/* what a press's confirmation must match: the parts, their switches, whether each is ready, its steps and their verdicts,
   the presses waiting for them, and each part's last turn-back (so a part turned back and pressed again within ten
   seconds of its first press is a new press, not that one). Not the nation counts, which change every few minutes */
export function caGoDigest(d) {
  return sha(JSON.stringify({ p: d.parts, plan: d.plan.map(P => [P.part, P.on, P.ready, P.pending || '', P.steps.map(s => [s.id, s.ok]), P.backBusy || '', P.lastBack || '']) })).slice(0, 16);
}
/* a press's id: the same press pressed twice within ten seconds (a double click, a request sent again) is one document.
   Pressed again later (after a failure, or a cancellation) it is a new press */
export const CA_GO_SAME = 10e3;
const pressId = (parts, at, digest, now) => 'g' + sha(parts.join(',') + '|' + (at || 'now') + '|' + digest + '|' + Math.floor(now / CA_GO_SAME)).slice(0, 19);

/* how many nations each real region holds, counted on the server (an aggregate: about one read per region) */
async function nationsOf(db) {
  const regions = DATA.regions.map(R => R.id);
  const counts = await Promise.all(regions.map(r => db.collection('nations').where('reg', '==', r).count().get().then(s => s.data().count)));
  const out = { total: 0, regions: {} };
  regions.forEach((r, i) => { out.regions[r] = counts[i]; out.total += counts[i]; });
  /* the computer nations of each region, which live in the page and the server's data, not in Firestore */
  out.npcs = DATA.regions.reduce((a, R) => a + (Array.isArray(R.npcs) ? R.npcs.length : 0), 0);
  return out;
}

/* the dry run: what going live would do, and whether it can. It reads, and writes nothing */
export async function caGoDry(db, data, { now = Date.now(), plans = CA_GOLIVE } = {}) {
  const parts = caGoParts(data && data.parts);
  const [sw, nx, nations] = await Promise.all([db.doc(CA_DOC).get(), db.doc(CA_GO_NEXT).get(), nationsOf(db)]);
  const d = sw.exists ? sw.data() : null, on = caPartsOf(d), queue = caGoQueue(nx.exists ? nx.data() : null);
  /* a part turned back whose own turn-back steps are still under way or failed (#778) */
  const lastBack = parts.map(k => caBackFacts(d, k).last);
  const backs = await Promise.all(parts.map((k, i) => { const id = lastBack[i];
    return id ? db.doc(CA_GO_COL + '/' + id).get().then(b => b.exists && backBusy(b.data()) ? id : '') : ''; }));
  const plan = [];
  for (const [i, part] of parts.entries()) {
    const P = plans[part] || { ready: false, steps: [] }, pend = queue.find(e => e.parts.includes(part));
    const steps = [];
    for (const s of P.steps) {
      let r;
      try { r = await s.dry({ db, part, now, nations, press: null }); } catch (e) { r = { ok: false, lines: ['The dry run of this step failed: ' + text(String(e && e.message || e), 300)] }; }
      steps.push({ id: s.id, label: s.label, ok: !!(r && r.ok), lines: (r && Array.isArray(r.lines) ? r.lines : []).map(l => text(String(l), 300)).slice(0, 20) });
    }
    plan.push({ part, label: CA_PARTS[part], on: on[part], ready: P.ready === true, pending: pend ? pend.id : '', pendingAt: pend ? pend.at : 0, backBusy: backs[i], lastBack: lastBack[i], steps });
  }
  const problems = [];
  for (const P of plan) {
    if (P.on) problems.push(`${P.part} is already on in the real regions.`);
    if (!P.ready) problems.push(`${P.part} is not ready: its go-live pull request has not marked it ready yet.`);
    if (P.pending) problems.push(`${P.part} already has a press waiting or under way (${P.pending}). Let it run, or cancel it first.`);
    if (P.backBusy) problems.push(`${P.part} was turned back, and that turn-back’s own steps have not finished (${P.backBusy}). Run them again first (Turn back…).`);
    for (const s of P.steps) if (!s.ok) problems.push(`${P.part}, ${s.label}: its dry run found a problem.`);
  }
  /* the Forbidden Reach afterwards (#780): its test nations and the testers who would become Veterans. Not in the digest
     (testers found and leave nations while the admin reads), and a Reach that cannot be read stops nothing */
  let reach;
  try { const r = await frResetDry(db, { start: 'fresh' }, { now }); reach = { nations: r.nations, linked: r.linked, vetNew: r.vetNew, vetHave: r.vetHave }; }
  catch (e) { reach = { err: 'The Forbidden Reach could not be read: ' + text(String(e && e.message || e), 300) }; }
  const out = { at: now, parts, plan, nations, server: { build: serverBuild() }, switches: on, problems, ok: !problems.length, reach };
  out.digest = caGoDigest(out);
  return out;
}

async function auditOf(tx, db, e) {
  tx.create(db.collection('adminAudit').doc(), { ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
}
const auditNow = (db, e) => db.collection('adminAudit').doc().set({ ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
const partsName = parts => parts.join(', ');

/* the press: the dry run again, then one press recorded, and run at once when it is for now */
export async function caGoPress(db, actor, byName, data, { now = Date.now(), plans = CA_GOLIVE, xport } = {}) {
  const when = caGoWhen(data && data.at, now), fr = frStartOf(data && data.fr, { none: true });
  const dry = await caGoDry(db, data, { now, plans });
  if (!dry.ok) throw refuse('These parts cannot go live: ' + dry.problems.join(' '), 'ca_not_ready', { problems: dry.problems });
  if (text(data && data.digest, 40) !== dry.digest) throw refuse('Something changed since the dry run. Run it again and read it before you press.', 'ca_changed');
  const id = pressId(dry.parts, when, dry.digest, now), ref = db.doc(CA_GO_COL + '/' + id), nextRef = db.doc(CA_GO_NEXT);
  const at = when || now;
  let was = null;
  await db.runTransaction(async tx => {
    const [p, nx] = await tx.getAll(ref, nextRef);
    if (p.exists) { was = p.data(); return; }
    const q = caGoQueue(nx.exists ? nx.data() : null), clash = dry.parts.filter(k => q.some(e => e.parts.includes(k)));
    if (clash.length) throw refuse(`${partsName(clash)} already ${clash.length === 1 ? 'has' : 'have'} a press waiting or under way. Let it run, or cancel it first.`, 'ca_pending');
    tx.create(ref, { parts: dry.parts, at, now: !when, by: actor, byName: text(byName, 80), t: now, state: 'scheduled', digest: dry.digest, nations: dry.nations.total, fr });
    tx.set(nextRef, { q: [...q, { id, at, parts: dry.parts }].sort((a, b) => a.at - b.at), t: now });
    await auditOf(tx, db, { actor, action: when ? 'ca_golive_scheduled' : 'ca_golive_pressed', target: id, name: partsName(dry.parts),
      reason: (when ? `Set to go live at ${new Date(at).toISOString()}` : 'Put live now') + (fr ? `; then the Forbidden Reach reset (${fr})` : '; the Forbidden Reach left as it is') });
  });
  if (was) return { id, ...pressOut(was), already: true };
  if (!when) return { id, ...(await caGoRun(db, id, { now, plans, ...(xport ? { xport } : {}) })) };
  return { id, parts: dry.parts, at, state: 'scheduled' };
}

function pressOut(p) {
  return { kind: p.kind === 'back' ? 'back' : 'press', since: +p.since || 0, tries: +p.tries || 0,
    parts: Array.isArray(p.parts) ? p.parts : [], at: +p.at || 0, now: !!p.now, by: p.by || '', byName: p.byName || '', t: +p.t || 0, state: p.state || '',
    runAt: +p.runAt || 0, doneAt: +p.doneAt || 0, results: Array.isArray(p.results) ? p.results : [], error: p.error || '', cancelledBy: p.cancelledBy || '', cancelledAt: +p.cancelledAt || 0, fr: typeof p.fr === 'string' ? p.fr : '',
    x: p.x && typeof p.x === 'object' ? { n: +p.x.n || 0, at: +p.x.at || 0, until: +p.x.until || 0 } : null };
}
/* takes a press out of the queue */
function dequeue(tx, nx, nextRef, id, now) {
  const q = caGoQueue(nx.exists ? nx.data() : null);
  if (q.some(e => e.id === id)) tx.set(nextRef, { q: q.filter(e => e.id !== id), t: now });
}

/* going live: runs a press once. Whoever comes second (a double press, the clock beside the admin's own call) finds it
   taken and does nothing */
export async function caGoRun(db, id, { now = Date.now(), plans = CA_GOLIVE, xport = caExportMake } = {}) {
  const ref = db.doc(CA_GO_COL + '/' + id), nextRef = db.doc(CA_GO_NEXT);
  let p = null, go = false;
  await db.runTransaction(async tx => {
    const [s, nx] = await tx.getAll(ref, nextRef);
    go = false;
    if (!s.exists) { p = null; dequeue(tx, nx, nextRef, id, now); return; }
    p = s.data();
    if (p.state === 'scheduled' && (+p.at || 0) <= now) {
      go = true;
      tx.update(ref, { state: 'running', runAt: now });
      return;
    }
    /* a press that stopped half-way (its instance died) is marked failed, so its parts can be pressed again */
    if (p.state === 'running' && now - (+p.runAt || 0) > CA_GO_STALE) {
      tx.update(ref, { state: 'failed', doneAt: now, error: 'It stopped without finishing. Run the dry run again, then press again.' });
      dequeue(tx, nx, nextRef, id, now);
      await auditOf(tx, db, { actor: p.by || '', action: 'ca_golive_failed', target: id, name: partsName(p.parts || []), reason: 'It stopped without finishing', outcome: 'failed' });
      p = { ...p, state: 'failed' };
      return;
    }
    if (p.state !== 'scheduled' && p.state !== 'running') dequeue(tx, nx, nextRef, id, now);
  });
  if (!p) return { state: 'missing' };
  if (!go) return { ...pressOut(p), already: true };

  const sw = await db.doc(CA_DOC).get(), on = caPartsOf(sw.exists ? sw.data() : null);
  const results = [];
  let error = '', x = null;
  /* the rollback export (#779, functions/ca-export.js): every nation as it is, just before the first switch goes on, the
     emergency way back. Not made when every part is on already, or one is not ready (nothing goes live then). If it fails,
     nothing goes live */
  const todo = caGoParts(p.parts).filter(k => !on[k]);
  if (todo.length && todo.every(k => plans[k] && plans[k].ready === true)) {
    try { x = await xport(db, id, p, { now }); }
    catch (e) { error = `The rollback export failed (${text(String(e && e.message || e), 300)}), so nothing went live.`; results.push({ export: false, error }); }
  }
  for (const part of error ? [] : caGoParts(p.parts)) {
    if (on[part]) { results.push({ part, already: true }); continue; }
    const P = plans[part];
    /* checked again here: a press set for a time may meet a build in which its part is no longer ready */
    if (!P || P.ready !== true) { error = `${part} is not ready in this server build, so it was not put live.`; results.push({ part, error }); break; }
    const done = [], more = {};
    try {
      for (const s of P.steps) {
        const r = await s.run({ db, part, now, nations: null, press: { id, ...p } });
        if (r && r.ca && r.ca.pz) more.pz = { ...more.pz, ...r.ca.pz };
        done.push({ id: s.id, lines: (r && Array.isArray(r.lines) ? r.lines : []).map(l => text(String(l), 300)).slice(0, 20) });
      }
    } catch (e) {
      error = `${part}: a go-live step failed (${text(String(e && e.message || e), 300)}), so its switch stayed off.`;
      results.push({ part, steps: done, error });
      break;
    }
    const t = Date.now();
    await db.doc(CA_DOC).set({ parts: { [part]: true }, since: { [part]: t }, ...more, t }, { merge: true });
    await auditNow(db, { actor: p.by || '', action: 'ca_part_on', target: part, name: CA_PARTS[part], reason: `Put live in the real regions by press ${id}` });
    results.push({ part, on: true, at: t, steps: done });
  }
  caForget();
  /* the Forbidden Reach afterwards (#780): reset to the press's start when every part went live, and the Veteran badge
     once any did */
  const turned = results.filter(r => r && r.on).map(r => r.part);
  if (turned.length) results.push(...await frAfterGoLive(db, p, { id, parts: turned, reset: !error, now: Date.now() }));
  const end = Date.now(), state = error ? 'failed' : 'done';
  await db.runTransaction(async tx => {
    const nx = await tx.get(nextRef);
    tx.update(ref, { state, doneAt: end, results, ...(error ? { error } : {}), ...(x ? { x: { n: x.n, at: x.at, until: x.until } } : {}) });
    dequeue(tx, nx, nextRef, id, end);
    await auditOf(tx, db, { actor: p.by || '', action: error ? 'ca_golive_failed' : 'ca_golive_done', target: id, name: partsName(p.parts || []),
      reason: error || 'Live in the real regions', ...(error ? { outcome: 'failed' } : {}) });
  });
  return { ...pressOut({ ...p, state, doneAt: end, results, error, ...(x ? { x } : {}) }) };
}

/* the clock (functions/haalesh-exile-clock.js), every minute: the queue and the exports still kept, read in one trip;
   each press that has fallen due, and each rollback export whose 48 hours are over, deleted (#779) */
export async function caGoClock({ db = defaultDb(), now = Date.now(), plans = CA_GOLIVE } = {}) {
  const [nx, xl] = await db.getAll(db.doc(CA_GO_NEXT), db.doc(CA_X_LIVE));
  const due = caGoQueue(nx.exists ? nx.data() : null).filter(e => e.at <= now);
  const gone = [];
  for (const id of caExportsDue(xl.exists ? xl.data() : null, now)) {
    try { gone.push((await caExportDelete(db, id, { now })).id); }
    catch (err) { console.error('ca-golive: the rollback export ' + id + ' was not deleted: ' + text(String(err && err.message || err), 300)); }
  }
  if (!due.length) return gone.length ? { status: 'deleted', deleted: gone } : { status: 'idle' };
  const ran = [];
  for (const e of due) {
    try { const r = await caGoRun(db, e.id, { now, plans }); ran.push({ id: e.id, state: r.state, already: !!r.already }); }
    catch (err) { ran.push({ id: e.id, state: 'error', error: text(String(err && err.message || err), 300) }); }
  }
  return { status: 'ran', ran, ...(gone.length ? { deleted: gone } : {}) };
}

/* a press set for a time, cancelled before it goes live; or one that stopped half-way, marked failed */
export async function caGoCancel(db, actor, data, { now = Date.now() } = {}) {
  const id = text(data && data.id, 40);
  if (!/^g[0-9a-f]{19}$/.test(id)) throw bad('Choose a press.', 'ca_press');
  const ref = db.doc(CA_GO_COL + '/' + id), nextRef = db.doc(CA_GO_NEXT);
  let out = null;
  await db.runTransaction(async tx => {
    const [s, nx] = await tx.getAll(ref, nextRef);
    if (!s.exists) throw bad('That press is not there.', 'ca_press');
    const p = s.data();
    if (p.state === 'scheduled') {
      tx.update(ref, { state: 'cancelled', cancelledBy: actor, cancelledAt: now });
      await auditOf(tx, db, { actor, action: 'ca_golive_cancelled', target: id, name: partsName(p.parts || []), reason: `Cancelled before ${new Date(+p.at || now).toISOString()}` });
      out = { ...pressOut(p), state: 'cancelled', cancelledBy: actor, cancelledAt: now };
    } else if (p.state === 'running' && now - (+p.runAt || 0) > CA_GO_STALE) {
      const error = 'It stopped without finishing. Run the dry run again, then press again.';
      tx.update(ref, { state: 'failed', doneAt: now, error, cancelledBy: actor });
      await auditOf(tx, db, { actor, action: 'ca_golive_failed', target: id, name: partsName(p.parts || []), reason: 'Marked as stopped by an admin', outcome: 'failed' });
      out = { ...pressOut(p), state: 'failed', error };
    } else {
      throw refuse(p.state === 'running' ? 'That press is going live right now.' : 'That press is no longer waiting.', 'ca_not_waiting');
    }
    dequeue(tx, nx, nextRef, id, now);
  });
  return { id, ...out };
}

/* ───────── Turning a switch back (part 0, PR 15b; #778; ideas 342, 358, 441) ─────────
   For 48 hours after a part went live (since.<key>, written as it went live), an admin can turn its switch off again:
     1. the dry run (op caBackDry): when it went live, when its 48 hours end, a press still under way for it, the nations,
        and each of its turn-back steps' own dry-run report. It writes nothing.
     2. one confirmation (op caBack), now only. The server runs the dry run again and refuses if it fails, or if anything
        it reported has changed since the admin read it (its digest). Then, in one transaction, the switch goes off
        (parts.<key>: false, off.<key>, back.<key>: the turn-back's id), the turn-back is recorded beside the presses
        (kind: 'back') and logged; then the part's turn-back steps run.
   The old system is back at once: the game, the server and the rules read only parts.<key> === true as on, and an
   instance that read the switches less than 30 seconds before follows within that. Nothing is deleted: everyone's
   progress is kept, what the part saved is set aside (the gate hides it and refuses its requests), and it is all found
   again if the part goes live once more, by a new press with 48 hours of its own. Conquests and deaths since the switch
   stand.
   A step that fails leaves the switch off: the turn-back is marked failed, and the same dry run and confirmation run its
   steps again, at any time (finishing a turn-back already made needs no 48 hours). Until they have run, the part cannot
   be put live again. Every turn-back is in the admin audit log: ca_part_off, then ca_back_done or ca_back_failed, and
   ca_back_again for each new run of its steps. */
export const CA_BACK_WINDOW = 48 * 36e5;
const BACK_ID = /^b[0-9a-f]{19}$/;
/* the part chosen to turn back */
export function caBackPart(v) {
  if (!has(CA_PARTS, v)) throw bad('Choose a part to turn back.', 'ca_part');
  return v;
}
/* from the switches' document: when a part went live, when its 48 hours end, and its last turn-back */
export function caBackFacts(d, part) {
  const since = d && d.since && typeof d.since === 'object' && Number(d.since[part]) > 0 ? Number(d.since[part]) : 0;
  const b = d && d.back && typeof d.back === 'object' ? d.back[part] : '';
  return { since, until: since ? since + CA_BACK_WINDOW : 0, last: typeof b === 'string' && BACK_ID.test(b) ? b : '' };
}
/* a turn-back whose steps are not finished: under way, or failed */
const backBusy = b => !!b && (b.state === 'running' || b.state === 'failed');
export const caBackBusy = backBusy;
/* one whose steps may be run again: failed, or stopped half-way (its instance died) */
const backAgain = (b, now) => !!b && (b.state === 'failed' || (b.state === 'running' && now - (+b.runAt || 0) > CA_GO_STALE));
/* what a turn-back's confirmation must match: the part, its switch, when it went live, what the confirmation would do,
   its last turn-back, a press under way and the steps' verdicts. Not the nation counts */
export function caBackDigest(d) {
  return sha(JSON.stringify({ p: d.part, on: d.on, s: d.since, m: d.mode, l: d.last ? [d.last.id, d.last.state] : '', q: d.pending || '', st: d.steps.map(s => [s.id, s.ok]) })).slice(0, 16);
}
/* a turn-back's id: confirmed twice within ten seconds (a double click, a request sent again), it is one document */
const backId = (part, since, digest, now) => 'b' + sha(part + '|' + since + '|' + digest + '|' + Math.floor(now / CA_GO_SAME)).slice(0, 19);
const utc = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const span = ms => { const m = Math.max(0, Math.round(ms / 60e3)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const lines = r => (r && Array.isArray(r.lines) ? r.lines : []).map(l => text(String(l), 300)).slice(0, 20);
const backSteps = P => (P && Array.isArray(P.back) ? P.back : []);

/* the turn-back's dry run: what turning the part back would do, and whether it can. It reads, and writes nothing */
export async function caBackDry(db, data, { now = Date.now(), plans = CA_GOLIVE } = {}) {
  const part = caBackPart(data && data.part);
  const [sw, nx, nations] = await Promise.all([db.doc(CA_DOC).get(), db.doc(CA_GO_NEXT).get(), nationsOf(db)]);
  const d = sw.exists ? sw.data() : null, on = caPartsOf(d)[part], f = caBackFacts(d, part);
  const pend = caGoQueue(nx.exists ? nx.data() : null).find(e => e.parts.includes(part));
  const ls = f.last ? await db.doc(CA_GO_COL + '/' + f.last).get() : null;
  const last = ls && ls.exists ? { id: f.last, ...pressOut(ls.data()) } : null;
  /* back: turn the switch off; again: it is off, and its last turn-back's steps run again */
  const mode = on ? 'back' : last && backAgain(last, now) ? 'again' : '';
  const steps = [];
  for (const s of backSteps(plans[part])) {
    let r;
    try { r = await s.dry({ db, part, now, nations, press: null }); } catch (e) { r = { ok: false, lines: ['The dry run of this step failed: ' + text(String(e && e.message || e), 300)] }; }
    steps.push({ id: s.id, label: s.label, ok: !!(r && r.ok), lines: lines(r) });
  }
  const problems = [], warnings = [];
  if (!mode) problems.push(last && last.state === 'running' ? `${part} is being turned back right now (${last.id}).`
    : last && last.t >= f.since ? `${part} is off: it was turned back ${utc(last.t)}.` : `${part} is not on in the real regions, so there is nothing to turn back.`);
  if (mode === 'back' && !f.since) problems.push(`${part} has no recorded time of going live, so its 48 hours cannot be counted and it cannot be turned back here.`);
  if (mode === 'back' && f.since && now > f.until) problems.push(`${part}’s 48 hours ended at ${utc(f.until)}. It can no longer be turned back here.`);
  if (mode === 'back' && pend) problems.push(`A press for ${part} is still under way (${pend.id}). Let it finish first.`);
  /* a step's problem does not hold the turn-back up: the switch goes off first, and a step can be run again */
  for (const s of steps) if (!s.ok) warnings.push(`${s.label}: its dry run found a problem. The switch still goes off first, and the step can then be run again.`);
  const out = { at: now, part, label: CA_PARTS[part], on, since: f.since, until: f.until, left: mode === 'back' && f.since ? Math.max(0, f.until - now) : 0,
    mode, last, pending: pend ? pend.id : '', steps, nations, server: { build: serverBuild() }, problems, warnings, ok: !problems.length };
  out.digest = caBackDigest(out);
  return out;
}

/* the turn-back: the dry run again, then the switch off and the turn-back recorded in one transaction, then its steps.
   Or, for a part already turned back whose steps failed or stopped, its steps again */
export async function caBack(db, actor, byName, data, { now = Date.now(), plans = CA_GOLIVE } = {}) {
  const dry = await caBackDry(db, data, { now, plans });
  if (!dry.ok) {
    const code = !dry.mode ? 'ca_back_off' : dry.pending ? 'ca_pending' : dry.since && now > dry.until ? 'ca_back_late' : 'ca_back_no';
    throw refuse(`${dry.part} cannot be turned back: ` + dry.problems.join(' '), code, { problems: dry.problems });
  }
  if (text(data && data.digest, 40) !== dry.digest) throw refuse('Something changed since the dry run. Run it again and read it before you confirm.', 'ca_changed');
  const part = dry.part;
  if (dry.mode === 'again') {
    const id = dry.last.id, ref = db.doc(CA_GO_COL + '/' + id);
    let b = null, go = false, tries = 0;
    await db.runTransaction(async tx => {
      const s = await tx.get(ref);
      b = s.exists ? s.data() : null;
      go = backAgain(b, now);
      if (!go) return;
      tries = (+b.tries || 1) + 1;
      tx.update(ref, { state: 'running', runAt: now, tries });
      await auditOf(tx, db, { actor, action: 'ca_back_again', target: id, name: part, reason: 'Its turn-back steps run again' });
    });
    if (!go) return { id, ...pressOut(b || {}), already: true };
    return { id, ...(await caBackRun(db, actor, id, { ...b, state: 'running', runAt: now, tries }, { now, plans })) };
  }
  const id = backId(part, dry.since, dry.digest, now), ref = db.doc(CA_GO_COL + '/' + id), swRef = db.doc(CA_DOC), nextRef = db.doc(CA_GO_NEXT);
  const rec = { kind: 'back', parts: [part], since: dry.since, at: now, now: true, by: actor, byName: text(byName, 80), t: now, state: 'running', runAt: now, tries: 1,
    digest: dry.digest, nations: dry.nations.total };
  let was = null;
  await db.runTransaction(async tx => {
    const [sw, nx, b] = await tx.getAll(swRef, nextRef, ref);
    was = null;
    if (b.exists) { was = b.data(); return; }
    const d = sw.exists ? sw.data() : null, f = caBackFacts(d, part);
    if (!caPartsOf(d)[part]) throw refuse(`${part} is already off.`, 'ca_back_off');
    if (f.since !== dry.since) throw refuse('Something changed since the dry run. Run it again and read it before you confirm.', 'ca_changed');
    if (now > f.until) throw refuse(`${part}’s 48 hours ended at ${utc(f.until)}. It can no longer be turned back here.`, 'ca_back_late');
    if (caGoQueue(nx.exists ? nx.data() : null).some(e => e.parts.includes(part))) throw refuse(`A press for ${part} is still under way. Let it finish first.`, 'ca_pending');
    tx.set(swRef, { parts: { [part]: false }, off: { [part]: now }, back: { [part]: id }, t: now }, { merge: true });
    tx.create(ref, rec);
    await auditOf(tx, db, { actor, action: 'ca_part_off', target: part, name: CA_PARTS[part], reason: `Turned back in the real regions ${span(now - f.since)} after it went live (${id})` });
  });
  caForget();
  if (was) return { id, ...pressOut(was), already: true };
  return { id, ...(await caBackRun(db, actor, id, rec, { now, plans })) };
}

/* a turn-back's own steps, once its switch is off; a failure is recorded, and the switch stays off */
async function caBackRun(db, actor, id, b, { now, plans }) {
  const part = caGoParts(b.parts)[0], ref = db.doc(CA_GO_COL + '/' + id), done = [];
  let error = '';
  try {
    for (const s of backSteps(plans[part])) done.push({ id: s.id, lines: lines(await s.run({ db, part, now, nations: null, press: { id, ...b } })) });
  } catch (e) {
    error = `${part}: a turn-back step failed (${text(String(e && e.message || e), 300)}). Its switch is off all the same: run its turn-back steps again (Turn back…).`;
  }
  const end = Date.now(), state = error ? 'failed' : 'done', results = [{ part, off: true, steps: done, ...(error ? { error } : {}) }];
  await db.runTransaction(async tx => {
    tx.update(ref, { state, doneAt: end, results, error: error || FieldValue.delete() });
    await auditOf(tx, db, { actor, action: error ? 'ca_back_failed' : 'ca_back_done', target: id, name: part,
      reason: error || 'Turned back: the old system in every real region', ...(error ? { outcome: 'failed' } : {}) });
  });
  return pressOut({ ...b, state, doneAt: end, results, error });
}

/* the presses, newest first, with the switches and when each part went live */
export async function caGoList(db) {
  const [qs, sw] = await Promise.all([db.collection(CA_GO_COL).orderBy('t', 'desc').limit(CA_GO_LIST + 1).get(), db.doc(CA_DOC).get()]);
  const d = sw.exists ? sw.data() : null, since = d && d.since && typeof d.since === 'object' ? d.since : {};
  const now = Date.now();
  /* stale: a press still running after CA_GO_STALE, which the portal offers to mark as stopped (caGoCancel) */
  const presses = qs.docs.filter(s => s.id !== '_next').slice(0, CA_GO_LIST).map(s => ({ id: s.id, ...pressOut(s.data()) }))
    .map(p => ({ ...p, stale: p.state === 'running' && now - p.runAt > CA_GO_STALE }));
  const on = caPartsOf(d);
  /* the parts live in the real regions, and whether each can still be turned back: the server's clock decides (#778) */
  const live = KEYS.filter(k => on[k]).map(k => { const f = caBackFacts(d, k);
    return { part: k, since: f.since, until: f.until, open: f.since > 0 && now <= f.until, left: f.since ? Math.max(0, f.until - now) : 0 }; });
  /* parts turned back whose own steps are not finished: under way, or to be run again */
  const offs = KEYS.filter(k => !on[k]).map(k => [k, caBackFacts(d, k).last]).filter(([, id]) => id);
  const bs = offs.length ? await db.getAll(...offs.map(([, id]) => db.doc(CA_GO_COL + '/' + id))) : [];
  const again = offs.map(([part, id], i) => ({ part, id, b: bs[i].exists ? bs[i].data() : null })).filter(x => backBusy(x.b))
    .map(x => ({ part: x.part, id: x.id, state: x.b.state, can: backAgain(x.b, now) }));
  /* the rollback exports still kept, newest first, and whether each can be restored (#779) */
  const exports = await caExportList(db, { now, on });
  return { at: now, presses, switches: on, since: Object.fromEntries(KEYS.filter(k => Number(since[k]) > 0).map(k => [k, Number(since[k])])),
    live, again, exports, server: { build: serverBuild() } };
}

/* the admin portal's ops (functions/admin.js, admins only), always on the real world's database */
export async function caGoAdmin(actor, data) {
  const db = defaultDb();
  if (data.op === 'caGoDry') return caGoDry(db, data);
  if (data.op === 'caGoList') return caGoList(db);
  if (data.op === 'caGoCancel') return caGoCancel(db, actor, data);
  if (data.op === 'caBackDry') return caBackDry(db, data);
  if (data.op === 'caRestoreDry') return caRestoreDry(db, data);
  if (data.op === 'caGoPress' || data.op === 'caBack' || data.op === 'caRestore') {
    const [n] = await db.getAll(db.doc('nations/' + actor), { fieldMask: ['name'] });
    const name = n && n.exists ? text(n.get('name'), 80) : '';
    if (data.op === 'caRestore') return caRestore(db, actor, name, data);
    return data.op === 'caBack' ? caBack(db, actor, name, data) : caGoPress(db, actor, name, data);
  }
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}

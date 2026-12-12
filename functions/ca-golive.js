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
     - the part's switch is turned on after its last step, by this file. A step never writes regionStatus/_ca itself.
   Turning a switch back (part 0, PR 16, #778) and the rollback export (PR 17, #779) build on the presses recorded here. */
import { createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { defaultDb } from './db.js';
import { CA_PARTS, CA_DOC, caPartsOf, caForget } from './ca-gate.js';
import { serverBuild } from './build-id.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the presses, one document each, and the queue of those still to come; server only (no rule lets a client in) */
export const CA_GO_COL = 'caGoLive';
export const CA_GO_NEXT = CA_GO_COL + '/_next';
/* the admin portal's ops (functions/admin.js, admins only). Not CA_OPS: they act on the real world, switch or no switch */
export const CA_GO_OPS = Object.freeze(['caGoDry', 'caGoPress', 'caGoList', 'caGoCancel']);
/* a press set for a time: at least a minute ahead (the clock's step), at most thirty days */
export const CA_GO_MIN_AHEAD = 60e3;
export const CA_GO_MAX_AHEAD = 30 * 864e5;
/* a press still running after this long has stopped without finishing: an admin may mark it failed, and the clock does */
export const CA_GO_STALE = 15 * 60e3;
/* the presses the portal lists */
const CA_GO_LIST = 20;

/* each part's go-live: whether its go-live pull request has marked it ready, and its steps. None is ready yet */
const plan = () => Object.freeze({ ready: false, steps: Object.freeze([]) });
export const CA_GOLIVE = Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k => [k, plan()])));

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
   and the presses waiting for them. Not the nation counts, which change every few minutes */
export function caGoDigest(d) {
  return sha(JSON.stringify({ p: d.parts, plan: d.plan.map(P => [P.part, P.on, P.ready, P.pending || '', P.steps.map(s => [s.id, s.ok])]) })).slice(0, 16);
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
  const on = caPartsOf(sw.exists ? sw.data() : null), queue = caGoQueue(nx.exists ? nx.data() : null);
  const plan = [];
  for (const part of parts) {
    const P = plans[part] || { ready: false, steps: [] }, pend = queue.find(e => e.parts.includes(part));
    const steps = [];
    for (const s of P.steps) {
      let r;
      try { r = await s.dry({ db, part, now, nations, press: null }); } catch (e) { r = { ok: false, lines: ['The dry run of this step failed: ' + text(String(e && e.message || e), 300)] }; }
      steps.push({ id: s.id, label: s.label, ok: !!(r && r.ok), lines: (r && Array.isArray(r.lines) ? r.lines : []).map(l => text(String(l), 300)).slice(0, 20) });
    }
    plan.push({ part, label: CA_PARTS[part], on: on[part], ready: P.ready === true, pending: pend ? pend.id : '', pendingAt: pend ? pend.at : 0, steps });
  }
  const problems = [];
  for (const P of plan) {
    if (P.on) problems.push(`${P.part} is already on in the real regions.`);
    if (!P.ready) problems.push(`${P.part} is not ready: its go-live pull request has not marked it ready yet.`);
    if (P.pending) problems.push(`${P.part} already has a press waiting or under way (${P.pending}). Let it run, or cancel it first.`);
    for (const s of P.steps) if (!s.ok) problems.push(`${P.part}, ${s.label}: its dry run found a problem.`);
  }
  const out = { at: now, parts, plan, nations, server: { build: serverBuild() }, switches: on, problems, ok: !problems.length };
  out.digest = caGoDigest(out);
  return out;
}

async function auditOf(tx, db, e) {
  tx.create(db.collection('adminAudit').doc(), { ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
}
const auditNow = (db, e) => db.collection('adminAudit').doc().set({ ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
const partsName = parts => parts.join(', ');

/* the press: the dry run again, then one press recorded, and run at once when it is for now */
export async function caGoPress(db, actor, byName, data, { now = Date.now(), plans = CA_GOLIVE } = {}) {
  const when = caGoWhen(data && data.at, now);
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
    tx.create(ref, { parts: dry.parts, at, now: !when, by: actor, byName: text(byName, 80), t: now, state: 'scheduled', digest: dry.digest, nations: dry.nations.total });
    tx.set(nextRef, { q: [...q, { id, at, parts: dry.parts }].sort((a, b) => a.at - b.at), t: now });
    await auditOf(tx, db, { actor, action: when ? 'ca_golive_scheduled' : 'ca_golive_pressed', target: id, name: partsName(dry.parts),
      reason: when ? `Set to go live at ${new Date(at).toISOString()}` : 'Put live now' });
  });
  if (was) return { id, ...pressOut(was), already: true };
  if (!when) return { id, ...(await caGoRun(db, id, { now, plans })) };
  return { id, parts: dry.parts, at, state: 'scheduled' };
}

function pressOut(p) {
  return { parts: Array.isArray(p.parts) ? p.parts : [], at: +p.at || 0, now: !!p.now, by: p.by || '', byName: p.byName || '', t: +p.t || 0, state: p.state || '',
    runAt: +p.runAt || 0, doneAt: +p.doneAt || 0, results: Array.isArray(p.results) ? p.results : [], error: p.error || '', cancelledBy: p.cancelledBy || '', cancelledAt: +p.cancelledAt || 0 };
}
/* takes a press out of the queue */
function dequeue(tx, nx, nextRef, id, now) {
  const q = caGoQueue(nx.exists ? nx.data() : null);
  if (q.some(e => e.id === id)) tx.set(nextRef, { q: q.filter(e => e.id !== id), t: now });
}

/* going live: runs a press once. Whoever comes second (a double press, the clock beside the admin's own call) finds it
   taken and does nothing */
export async function caGoRun(db, id, { now = Date.now(), plans = CA_GOLIVE } = {}) {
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
  let error = '';
  for (const part of caGoParts(p.parts)) {
    if (on[part]) { results.push({ part, already: true }); continue; }
    const P = plans[part];
    /* checked again here: a press set for a time may meet a build in which its part is no longer ready */
    if (!P || P.ready !== true) { error = `${part} is not ready in this server build, so it was not put live.`; results.push({ part, error }); break; }
    const done = [];
    try {
      for (const s of P.steps) {
        const r = await s.run({ db, part, now, nations: null, press: { id, ...p } });
        done.push({ id: s.id, lines: (r && Array.isArray(r.lines) ? r.lines : []).map(l => text(String(l), 300)).slice(0, 20) });
      }
    } catch (e) {
      error = `${part}: a go-live step failed (${text(String(e && e.message || e), 300)}), so its switch stayed off.`;
      results.push({ part, steps: done, error });
      break;
    }
    const t = Date.now();
    await db.doc(CA_DOC).set({ parts: { [part]: true }, since: { [part]: t }, t }, { merge: true });
    await auditNow(db, { actor: p.by || '', action: 'ca_part_on', target: part, name: CA_PARTS[part], reason: `Put live in the real regions by press ${id}` });
    results.push({ part, on: true, at: t, steps: done });
  }
  caForget();
  const end = Date.now(), state = error ? 'failed' : 'done';
  await db.runTransaction(async tx => {
    const nx = await tx.get(nextRef);
    tx.update(ref, { state, doneAt: end, results, ...(error ? { error } : {}) });
    dequeue(tx, nx, nextRef, id, end);
    await auditOf(tx, db, { actor: p.by || '', action: error ? 'ca_golive_failed' : 'ca_golive_done', target: id, name: partsName(p.parts || []),
      reason: error || 'Live in the real regions', ...(error ? { outcome: 'failed' } : {}) });
  });
  return { ...pressOut({ ...p, state, doneAt: end, results, error }) };
}

/* the clock (functions/haalesh-exile-clock.js), every minute: one read of the queue, and each press that has fallen due */
export async function caGoClock({ db = defaultDb(), now = Date.now(), plans = CA_GOLIVE } = {}) {
  const nx = await db.doc(CA_GO_NEXT).get();
  const due = caGoQueue(nx.exists ? nx.data() : null).filter(e => e.at <= now);
  if (!due.length) return { status: 'idle' };
  const ran = [];
  for (const e of due) {
    try { const r = await caGoRun(db, e.id, { now, plans }); ran.push({ id: e.id, state: r.state, already: !!r.already }); }
    catch (err) { ran.push({ id: e.id, state: 'error', error: text(String(err && err.message || err), 300) }); }
  }
  return { status: 'ran', ran };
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

/* the presses, newest first, with the switches and when each part went live */
export async function caGoList(db) {
  const [qs, sw] = await Promise.all([db.collection(CA_GO_COL).orderBy('t', 'desc').limit(CA_GO_LIST + 1).get(), db.doc(CA_DOC).get()]);
  const d = sw.exists ? sw.data() : null, since = d && d.since && typeof d.since === 'object' ? d.since : {};
  const now = Date.now();
  /* stale: a press still running after CA_GO_STALE, which the portal offers to mark as stopped (caGoCancel) */
  const presses = qs.docs.filter(s => s.id !== '_next').slice(0, CA_GO_LIST).map(s => ({ id: s.id, ...pressOut(s.data()) }))
    .map(p => ({ ...p, stale: p.state === 'running' && now - p.runAt > CA_GO_STALE }));
  return { at: now, presses, switches: caPartsOf(d), since: Object.fromEntries(KEYS.filter(k => Number(since[k]) > 0).map(k => [k, Number(since[k])])),
    server: { build: serverBuild() } };
}

/* the admin portal's ops (functions/admin.js, admins only), always on the real world's database */
export async function caGoAdmin(actor, data) {
  const db = defaultDb();
  if (data.op === 'caGoDry') return caGoDry(db, data);
  if (data.op === 'caGoList') return caGoList(db);
  if (data.op === 'caGoCancel') return caGoCancel(db, actor, data);
  if (data.op === 'caGoPress') {
    const [n] = await db.getAll(db.doc('nations/' + actor), { fieldMask: ['name'] });
    return caGoPress(db, actor, n && n.exists ? text(n.get('name'), 80) : '', data);
  }
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}

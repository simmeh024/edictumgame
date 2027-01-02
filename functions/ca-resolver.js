/* One resolver per region (#792; docs/ca-resolver.md; idea 435).

   Everything that falls due in a region (a march arriving, a siege ending, a warning) is a due event, and one resolver
   handles them all: in order of arrival, ties by departure time, then by id (dueCmp). Each run is one transaction: it
   reads the region's run record and the earliest events due, runs each event's handler, deletes the events it handled
   and moves the run record on. Two runs at once (the tick and a player's request, two players, two server instances)
   meet on the run record and the events: Firestore lets one commit, and the other runs again and finds them gone, so
   every event is handled exactly once. It does not matter which one set it off.

   It runs inside the referee callable (op caResolve, functions/index.js), so no new callable has to be deployed; the
   tick (#793) calls the same resolveRegion.

   Where it lives, in the database of whoever calls (functions/db.js: the Forbidden Reach's events in its own):
     caDue/{id}              a due event: {reg, k, at, dep, t, u?, x?, d?}: its region, kind, when it falls due and when
                             it set off (ms, the server's clock), when it was added; whose it is, what it is about and a
                             small payload for its handler. Indexed by region and time (DUE_INDEX, firestore.indexes.json)
     caRes/{reg}             the region's run record: {n, t, c, by, last: {at, dep, id}}, and pz, its latest pause (#846)
     caRes/{reg}/log/{n}     each run that handled anything: {n, t, by, ev: [{id, k, u?, at, dep, ok, why?}]}
   No client reads or writes any of them (firestore.rules); admins read them.

   A kind's handler (RES_KINDS, or kinds handed in): {n, load?(tx, ev, ctx), run(tx, ev, loaded, ctx)}. Every load of a
   run comes before every run (Firestore wants a transaction's reads before its writes), in the events' order; ctx.state
   is shared by the run's handlers, so a later event sees what an earlier one changed (a ledger head, an army), and
   ctx.run holds the ids of the run's own events (a change of the ground leaves alone a march arriving in it). A handler
   refuses by throwing before it writes: the event is then dropped and its reason logged, and the run goes on. ctx.pw
   gathers the nations whose armies a run may change (a ledger loaded, a battle fought): once the runs are done, their
   Military Power titles are worked out again (functions/ca-power.js powerTitles, #839), each in its own transaction.
   ctx.tell gathers what players are told of once the run is done (a peace: functions/ca-war-due.js warTell, #844;
   a warning: functions/ca-warn-tell.js warnTell, #859).

   A pause of the region's wars (#846, functions/ca-pause-due.js; ctx.pz) moves what falls due for them. Its own event, and
   one that has to be moved first, runs alone: the events before it make a run of their own.

   Every run is refused (ca_off) outside the Forbidden Reach while ca1 is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caOn, caParts } from './ca-gate.js';
import { BASE_UP_DUE } from './ca-base-levels.js';
import { BLD_UP_DUE } from './ca-base-bld.js';
import { MARCH_ARRIVE_DUE, MARCH_GROUND_DUE } from './ca-march-due.js';
import { SIEGE_DUE } from './ca-siege-due.js';
import { PHASE_UP_DUE } from './ca-phase.js';
import { powerTitles } from './ca-power.js';
import { ORDER_UP_DUE } from './ca-order.js';
import { REFIT_UP_DUE } from './ca-refit.js';
import { DRILL_UP_DUE } from './ca-drill.js';
import { MORALE_DUE } from './ca-upkeep.js';
import { CASUS_DUE } from './ca-casus-due.js';
import { WAR_DUE, warTell } from './ca-war-due.js';
import { LEAVE_DUE, LEAVE_KIND, leaveTell } from './ca-leave.js';
import { WARN_DUE } from './ca-warn-due.js';
import { TELL_KIND } from './ca-tell-core.js';
import { TELL_DUE, warnTell } from './ca-warn-tell.js';
import { HALT_DUE } from './ca-halt-due.js';
import { PASS_DUE } from './ca-pass.js';
import { ASK_DUE } from './ca-ask-due.js';
import { PACT_DUE, pactAfter } from './ca-pact-due.js';
import { PACT_KIND } from './ca-pact.js';
import { PAUSE_DUE, PAUSE_KIND, pauseHolds, pauseLook } from './ca-pause-due.js';
import { pauseOk } from './ca-pause-core.js';

export const CA_DUE = 'caDue';
export const CA_RES = 'caRes';
export const RES_PART = 'ca1';
/* events a run takes at most, and runs one call makes at most: a backlog is handled over several runs, still in order */
export const RES_BATCH = 50, RES_RUNS = 10;
/* the composite index the run's query needs (firestore.indexes.json): due events by region, then time */
export const DUE_INDEX = Object.freeze({ collectionGroup: CA_DUE, queryScope: 'COLLECTION', fields: Object.freeze([
  Object.freeze({ fieldPath: 'reg', order: 'ASCENDING' }), Object.freeze({ fieldPath: 'at', order: 'ASCENDING' }), Object.freeze({ fieldPath: 'dep', order: 'ASCENDING' })]) });
/* the kinds of due event. Their handlers come with their features: a kind with none yet cannot be added (dueAdd) */
export const RES_KINDS = Object.freeze({
  arrive: MARCH_ARRIVE_DUE,                            /* 1d-01: a march arrives (functions/ca-march-due.js); 1d-04: its battle */
  siege: SIEGE_DUE,                                    /* 1d-08: a base siege ends (functions/ca-siege-due.js) */
  warn: WARN_DUE,                                      /* 1f-01: a march is looked at, and its target warned (functions/ca-warn-due.js) */
  tell: TELL_DUE,                                      /* 1f-04: a warning held back is told, or the gathered letter goes (functions/ca-warn-tell.js) */
  pass: PASS_DUE,                                      /* 1d-15: a march comes onto friendly land, and its host hears of it (functions/ca-pass.js) */
  ask: ASK_DUE,                                        /* 1d-17: a passage is over, or a request for one (functions/ca-ask-due.js) */
  baseUp: BASE_UP_DUE,                                 /* 1b-03: a base's upgrade is done (functions/ca-base-levels.js) */
  bldUp: BLD_UP_DUE,                                   /* 1b-04: a base building is done (functions/ca-base-bld.js) */
  ground: MARCH_GROUND_DUE,                            /* 1d-01: the ground changed, so marches on the way are timed again */
  phaseUp: PHASE_UP_DUE,                               /* 1c-02: a design phase is done (functions/ca-phase.js) */
  orderUp: ORDER_UP_DUE,                               /* 1c-07: a batch of units is built (functions/ca-order.js) */
  refitUp: REFIT_UP_DUE,                               /* 1c-09: a battalion's refit is done (functions/ca-refit.js) */
  drillUp: DRILL_UP_DUE,                               /* #805: a division's drill is done (functions/ca-drill.js) */
  morale: MORALE_DUE,                                  /* #804: a day of a nation's base morale (functions/ca-upkeep.js) */
  casus: CASUS_DUE,                                    /* 1e-01: a casus belli runs out (functions/ca-casus-due.js) */
  war: WAR_DUE,                                        /* 1e-06: a war is looked at, and ends (functions/ca-war-due.js) */
  halt: HALT_DUE,                                      /* 1e-07: a ceasefire or a peace takes effect in the field (functions/ca-halt-due.js) */
  pause: PAUSE_DUE,                                    /* #846: the region's wars are paused, or that pause ends sooner or later (functions/ca-pause-due.js) */
  leave: LEAVE_DUE,                                    /* #852: a leave begins or ends (functions/ca-leave.js) */
  pact: PACT_DUE,                                      /* #850: at peace, a defence pact is joined or left (functions/ca-pact-due.js) */
});

const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const uidOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const regOk = v => typeof v === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(v);
const bad = (why, code = 'ca_due_bad') => new HttpsError('invalid-argument', why, { code });

/* the order of a region's due events: when each falls due, then when it set off, then its id */
export function dueCmp(a, b) {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1;
  if (a.dep !== b.dep) return a.dep < b.dep ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
export const dueKey = e => ({ at: e.at, dep: e.dep, id: e.id });

/* refused (ca_off) outside the Forbidden Reach while ca1 is off */
export function resGate(reg, parts) {
  if (!caOn(reg, RES_PART, parts)) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
}
export const dueRef = (db, id) => db.doc(CA_DUE + '/' + id);
export const resRef = (db, reg) => db.doc(CA_RES + '/' + reg);
const handler = (kinds, k) => has(kinds, k) && kinds[k] && typeof kinds[k].run === 'function' ? kinds[k] : null;

/* a due event, added in the caller's transaction or batch (w), by the server only. It never falls due before it is added
   (at is held to now), so a run never meets an event earlier than one it already handled. → its id */
export function dueAdd(w, db, { reg, parts, k, at, dep, u, x, d, now = Date.now(), kinds = RES_KINDS, id }) {
  resGate(reg, parts);
  if (!regOk(reg)) throw bad('A due event needs a region.');
  if (!handler(kinds, k)) throw bad('No such kind of due event, or its handler is not built yet.', 'ca_due_kind');
  if (!fin(at)) throw bad('A due event needs a time.');
  if (dep !== undefined && !fin(dep)) throw bad('A departure is a time.');
  if (u !== undefined && !uidOk(u)) throw bad('A due event belongs to a nation.');
  if (x !== undefined && !idOk(x)) throw bad('A subject is a short id.');
  if (d !== undefined && (!d || typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > 2000)) throw bad('A payload is a small record.');
  if (id !== undefined && !idOk(id)) throw bad('An id is a short id.');
  const when = Math.max(at, now), ref = id ? dueRef(db, id) : db.collection(CA_DUE).doc();
  w.create(ref, { reg, k, at: when, dep: Math.min(dep ?? now, when), t: now, ...(u ? { u } : {}), ...(x ? { x } : {}), ...(d ? { d } : {}) });
  return ref.id;
}
/* a due event called off (a march recalled), in the caller's transaction or batch */
export function dueDrop(w, db, id) {
  if (!idOk(id)) throw bad('An id is a short id.');
  w.delete(dueRef(db, id));
}

/* one run: one transaction. → {n, more, ev: [{id, k, at, dep, ok, why?}], run, pw?: the nations whose armies it may have changed,
   tell?: what players are told of now that it is done}
   conf, dice, key and lv (the feature levers) are for tests alone (the callable and the tick never pass them): the config a battle is fought with
   (functions/ca-config.js caCfgLoad otherwise), the dice it rolls (functions/ca-fight.js dice otherwise) and the key a
   conquest is sealed with (functions/referee-key.js otherwise) */
export async function resolveRun(db, reg, { now = Date.now(), by = 'tick', parts, kinds = RES_KINDS, batch = RES_BATCH, conf, dice, key, lv } = {}) {
  resGate(reg, parts);
  return db.runTransaction(async tx => {
    const rs = await tx.get(resRef(db, reg));
    const q = await tx.get(db.collection(CA_DUE).where('reg', '==', reg).where('at', '<=', now).orderBy('at').orderBy('dep').limit(batch));
    if (q.empty) return { n: 0, more: false, ev: [], run: rs.exists ? rs.get('n') || 0 : 0 };
    const pz = pauseOk(rs.exists ? rs.get('pz') : null), all = q.docs.map(s => ({ ...s.data(), id: s.id, ref: s.ref })).sort(dueCmp);
    /* an event of a pause, or one that a pause holds up, runs alone (#846) */
    const alone = all.findIndex(e => e.k === PAUSE_KIND || pauseHolds(e, pz)), evs = alone < 0 ? all : all.slice(0, alone || 1);
    /* ctx.run: the ids of this run's events, so a handler can leave alone an event the run is about to handle; ctx.add:
       a due event added by a handler (a march turning home after a lost battle), in this run's transaction; ctx.drop: one
       called off by a handler (dueDrop) */
    const ctx = { db, reg, now, parts, by, pz, state: new Map(conf ? [['cfg', conf]] : []), pw: new Set(), tell: [], run: new Set(evs.map(e => e.id)), add: (w, o) => dueAdd(w, db, { reg, parts, now, ...o }), drop: dueDrop,
      ...(conf ? { conf } : {}), ...(typeof dice === 'function' ? { dice } : {}), ...(key ? { key } : {}), ...(lv ? { lv } : {}) }, loaded = new Map();
    const held = alone === 0 && evs[0].k !== PAUSE_KIND ? await pauseLook(tx, evs[0], ctx) : null;
    /* every load first, in order */
    for (const e of evs) {
      const h = handler(kinds, e.k);
      if (h && typeof h.load === 'function') {
        try { loaded.set(e.id, await h.load(tx, e, ctx)); } catch (err) { loaded.set(e.id, { _err: err }); }
      }
    }
    /* then every run, in order; a handler that refuses drops its event */
    const out = [], wait = !!held && held();
    if (wait) out.push({ id: evs[0].id, k: evs[0].k, at: evs[0].at, dep: evs[0].dep, ...(evs[0].u ? { u: evs[0].u } : {}), ok: true, pz: true });
    else for (const e of evs) {
      const h = handler(kinds, e.k), L = loaded.get(e.id), row = { id: e.id, k: e.k, at: e.at, dep: e.dep, ...(e.u ? { u: e.u } : {}) };
      if (!h) row.why = 'no handler for ' + String(e.k).slice(0, 40);
      else if (L && L._err) row.why = whyOf(L._err);
      else {
        try { const r = await h.run(tx, e, L, ctx); row.ok = true; if (r !== undefined) row.r = r; } catch (err) { row.why = whyOf(err); }
      }
      if (!row.ok) row.ok = false;
      tx.delete(e.ref);
      out.push(row);
    }
    const prev = rs.exists ? rs.data() : {}, n = (Number(prev.n) || 0) + 1, last = evs[evs.length - 1];
    tx.set(resRef(db, reg), { n, t: now, c: (Number(prev.c) || 0) + evs.length, by, last: dueKey(last), ...(prev.pz ? { pz: prev.pz } : {}) });
    tx.set(resRef(db, reg).collection('log').doc(String(n)), { n, t: now, by, ev: out.map(({ r, ...x }) => x) });
    return { n: evs.length, more: alone >= 0 || all.length >= batch, ev: out, run: n, ...(ctx.pw.size ? { pw: [...ctx.pw] } : {}), ...(ctx.tell.length ? { tell: ctx.tell } : {}) };
  });
}
const whyOf = err => String((err && err.details && err.details.code) || (err && err.message) || err).slice(0, 200);

/* the resolver: runs until nothing is due or runs is reached. The tick and a player's request call the same thing. Reads
   the switches itself when parts is left out (cached 30 seconds). → {n, runs, more, ev} */
export async function resolveRegion(db, reg, { now = Date.now(), by = 'tick', parts, kinds = RES_KINDS, runs = RES_RUNS, batch = RES_BATCH, conf, dice, key, lv } = {}) {
  const P = parts || await caParts(db);
  resGate(reg, P);
  const ev = [], pw = new Set(), tell = [];
  let i = 0, more = true;
  while (more && i < runs) {
    const r = await resolveRun(db, reg, { now, by, parts: P, kinds, batch, conf, dice, key, lv });
    i++;
    ev.push(...r.ev);
    for (const u of r.pw || []) pw.add(u);
    tell.push(...(r.tell || []));
    more = r.more;
    if (!r.n) break;
  }
  /* their titles last, and never in the way: one not written now is written the next time */
  if (pw.size) await powerTitles(db, [...pw], { reg, parts: P, now, ...(conf ? { vals: conf.vals } : {}) }).catch(e => console.warn('ca-power titles', reg, String(e && e.message).slice(0, 200)));
  /* a warning first: its player may have minutes */
  const warns = tell.filter(t => t.k === TELL_KIND), leaves = tell.filter(t => t.k === LEAVE_KIND), pacts = tell.filter(t => t.k === PACT_KIND), wars = tell.filter(t => ![TELL_KIND, LEAVE_KIND, PACT_KIND].includes(t.k));
  if (warns.length) await warnTell(db, warns, { reg, parts: P, now, add: (w, o) => dueAdd(w, db, { reg, parts: P, now, ...o }) }).catch(e => console.warn('ca-warn tell', reg, String(e && e.message).slice(0, 200)));
  if (wars.length) await warTell(db, wars).catch(e => console.warn('ca-war tell', reg, String(e && e.message).slice(0, 200)));
  if (leaves.length) await leaveTell(db, leaves).catch(e => console.warn('ca-leave tell', reg, String(e && e.message).slice(0, 200)));
  if (pacts.length) await pactAfter(db, pacts).catch(e => console.warn('ca-pact after', reg, String(e && e.message).slice(0, 200)));
  return { n: ev.length, runs: i, more, ev };
}

// The daily currency job: once per game day (a UTC day), for every region, value each nation's currency
// and rate its prestige, from the region's nation records and the game's computer-run nations.
//
// Documents (see firestore.rules; only this job writes them, with the Admin SDK):
//   fx/<region>    {v, day, t, j}: what players read, once a session. j is JSON text:
//                  {u: the regional unit's name, n: {<nation id>: entry}, ev: [recent milestones]}, one
//                  entry per currency (value in the region's standard unit, strength, prestige and its tier
//                  and rank, 1/7/30-day changes, factor scores, why the value moved, recent milestones).
//   fxs/<region>   {v, day, t, j, lock?}: the job's own state, never read by the game: each currency's
//                  smoothed strength and prestige, running volatility, and 91 days of values (31 of
//                  prestige) for the changes and milestones. lock is a lease against two runs at once.
//   fxh/<nation>   {reg, t, d: {'YYYY-MM-DD': [value, prestige]}}: a currency's whole history, one entry a
//                  day, merged in (no read needed). Charts read one of these per currency shown.
// Per region and day: 2 + (player nations) reads, the region's sieges (a fallen nation is valued as it stood at its
// fall), plus one for each nation new to the region (its history, if any), and 2 + (currencies) writes. Exchange rates between pairs are
// never stored: V(A)/V(B) on demand.
//
// Safe to run more than once: a region already done today is skipped (a day is never stepped twice, so the
// smoothing never runs twice), and a run holds a lease on the region (in a transaction) while it works, so two
// runs at once never both write it; a run that dies leaves a lease that lapses after ten minutes. History
// entries are keyed by day, so writing one twice changes nothing.
//
// It speaks only the part of the Firestore API that the Admin SDK and the client SDK share (doc, collection,
// where, get, batch, runTransaction), so the tests run it against the emulator with either.
import { DAY, VERSION, indicators, stepRegion, seedState, tradeOf, warsOf, counterfeitsOf, downgradesOf, unionsOf, TIERS } from './engine.mjs';
import { fadeClock, fadeStage } from '../../functions/fade-rules.js';
import { loadWorld } from './world.mjs';
import { inflateRawSync } from 'node:zlib';
/* nations/ keeps the record in j (text, v 1) or deflated in z (bytes, v 2): functions/nationtext.js */
const nationText = raw => { if (typeof raw.j === 'string') return raw.j; if (raw.z && raw.z.length) { try { return inflateRawSync(Buffer.from(raw.z)).toString('utf8'); } catch { return null; } } return raw.j; };

export const DORMANT_DAYS = 260; // a nation unsaved this long (250 days' dormancy and a month's holiday) is left out
export const LEASE_MS = 10 * 60000;
const EVENTS_KEPT = 8, REGION_EVENTS_KEPT = 30, CHUNK = 400;

export const dayNum = t => Math.floor(t / DAY);
export const isoDay = d => new Date(d * DAY).toISOString().slice(0, 10);
const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : null; } catch (e) { return null; } };

/* dormant decay (functions/fade-rules.js): the stage each nation has faded to, for the wait on a peace offer it leaves
   unanswered (the engine's peaceWaitMs). The admins' holds are read once for the whole run; a nation with no readable
   last save counts as active, as the game's fadeClock has it. */
async function fadeStages(db, lasts, recs, now) {
  const holds = new Map();
  try {
    const qs = await db.collection('fadeHold').get();
    for (const d of qs.docs) { const x = d.data() || {}; holds.set(d.id, Number(x.u) || 0); }
  } catch (e) { /* no holds read: every nation by its own last save */ }
  const out = new Map();
  for (const [id, rec] of recs) out.set(id, fadeStage(fadeClock(rec, lasts.get(id) || 0, holds.get(id) || 0, now), now));
  return out;
}
/* the records of one region's nations, parsed; anything unreadable is skipped, not fatal. lasts: the time of each
   nation's last save, for the fade clock */
async function regionRecords(db, reg, now) {
  const qs = await db.collection('nations').where('reg', '==', reg).get();
  const recs = new Map(), lasts = new Map();
  for (const d of qs.docs) {
    const raw = d.data() || {}, rec = parse(nationText(raw));
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    const at = Number(raw.updatedAt) || Number(rec.updatedAt) || 0;
    if (now - at > DORMANT_DAYS * DAY) continue;
    /* held to the population its save declared, which the rules bound, as every player's game holds it */
    if (typeof raw.pop === 'number' && isFinite(raw.pop) && !(Number(rec.pop) <= raw.pop)) rec.pop = raw.pop;
    recs.set(d.id, rec);
    lasts.set(d.id, at);
  }
  return { recs, lasts };
}

/* falls (war, round two: sieges/ the referee keeps): a nation whose last capital fell gains nothing until it rises again
   (the game's "a fallen nation stands still"), so its currency is valued as it stood at the fall. A fall that only moved
   the capital (ni) does not count; a nation founded again since is a new one (df, or founded after the fall) */
async function fallsOf(db, reg) {
  const out = new Map();
  try {
    const qs = await db.collection('sieges').where('reg', '==', reg).get();
    for (const d of qs.docs) {
      const x = d.data() || {}, ft = Number(x.ft);
      if (x.st !== 'fell' || !(ft > 0) || typeof x.d !== 'string' || (typeof x.ni === 'string' && x.ni)) continue;
      if (!out.has(x.d)) out.set(x.d, []);
      out.get(x.d).push({ ft, df: Number(x.df) || 0 });
    }
  } catch (e) { /* no falls read: every nation as it stands */ }
  return out;
}
export function fellAt(falls, id, rec) {
  const f = founded(rec);
  for (const F of (falls && falls.get(id)) || []) if (F.df ? F.df === f : f <= F.ft) return F.ft;
  return 0;
}
/* the record as it stood at its fall: a record saved since counts no more people than its history did then */
export function atFall(rec, ft) {
  if (!(Number(rec.popAt) > ft) || !Array.isArray(rec.hist)) return rec;
  let p = Infinity; for (const h of rec.hist) if (h && Number(h.t) <= ft && Number(h.p) > 0) p = Number(h.p);
  return p < Number(rec.pop) ? Object.assign({}, rec, { pop: p }) : rec;
}

/* moderation: removed nations are left out; hidden ones are valued but marked, so only their owner sees them. removed is
   the time of the removal (functions/admin.js), which, as in the game, takes out only a nation founded before it: the
   same account may found a new nation since, with a currency of its own */
async function moderation(db) {
  const out = new Map();
  try { const qs = await db.collection('mod').get(); for (const d of qs.docs) { const v = d.data() || {}; if (v.hidden || v.removed) out.set(d.id, { hidden: !!v.hidden, removed: v.removed === true ? Infinity : Number(v.removed) || 0 }); } } catch (e) { /* none */ }
  return out;
}
const founded = rec => { const t = Number(rec && rec.founded); return Number.isFinite(t) ? t : 0; };

/* a currency new to this region's state but with a history (its nation moved here): its state, from that history */
async function seeded(db, ids, day, since = {}) {
  const out = {};
  await Promise.all(ids.map(async id => {
    try {
      const s = await db.doc('fxh/' + id).get(), h = s.exists && s.data() && s.data().d;
      if (!h || typeof h !== 'object') return;
      /* since[id]: the founding day of a nation founded again after a removal. The job's entry for a day is made just
         after midnight, so entries up to that day were the removed nation's */
      const from = since[id] == null ? -Infinity : since[id] + 1;
      const days = Object.keys(h).filter(k => /^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(h[k])).map(k => [dayNum(Date.parse(k + 'T00:00:00Z')), +h[k][0], +h[k][1]]).filter(d => d[0] < day && d[0] >= from).sort((a, b) => a[0] - b[0]);
      const st = seedState(id, days); if (st) out[id] = st;
    } catch (e) { /* a new currency */ }
  }));
  return out;
}

/* take the region for this run, or say why not: 'done' (already today), 'busy' (another run holds it) */
async function lease(db, reg, day, now, runId) {
  const ref = db.doc('fxs/' + reg);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref), d = s.exists ? s.data() : null;
    if (d && d.day === isoDay(day)) return { ok: false, why: 'done' };
    if (d && d.lock && d.lock.until > now && d.lock.by !== runId) return { ok: false, why: 'busy' };
    tx.set(ref, Object.assign({}, d || { v: VERSION, day: '', t: 0, j: '{}' }, { lock: { by: runId, until: now + LEASE_MS } }));
    return { ok: true, prev: d ? parse(d.j) || {} : {} };
  });
}

async function commitAll(db, ops) {
  for (let i = 0; i < ops.length; i += CHUNK) {
    const b = db.batch();
    for (const [kind, ref, data, opt] of ops.slice(i, i + CHUNK)) { if (kind === 'del') b.delete(ref); else if (opt) b.set(ref, data, opt); else b.set(ref, data); }
    await b.commit();
  }
}

/* one region: read, value, rank, write. Returns a short report. */
export async function runRegion(db, region, { now, day, world, mod, runId }) {
  const L = await lease(db, region.id, day, now, runId);
  if (!L.ok) return { reg: region.id, skipped: L.why };
  const prev = L.prev || {}, prevState = prev.n || {};
  const { recs, lasts } = await regionRecords(db, region.id, now);
  /* removed: only a nation founded before the removal. One founded since is a new currency (again): its state starts
     afresh once (state fd marks the founding it belongs to), and its history leaves out the removed nation's days */
  const again = new Map();
  for (const [id, rec] of [...recs]) {
    const m = mod.get(id); if (!m || !m.removed) continue;
    if (founded(rec) < m.removed) { recs.delete(id); continue; }
    again.set(id, founded(rec));
  }
  const kept = id => !again.has(id) || (prevState[id] && prevState[id].fd === again.get(id));
  const newer = [...again.keys()].filter(id => !kept(id)), since = Object.fromEntries(newer.map(id => [id, dayNum(again.get(id))]));
  const prevKept = Object.fromEntries(Object.entries(prevState).filter(([id]) => kept(id)));
  const stages = await fadeStages(db, lasts, recs, now);
  /* a computer nation that fell (functions/npc-falls.js) has no currency any more */
  const falls = await fallsOf(db, region.id), npcs = region.npcs.filter(x => !falls.has(x.id));
  const npcIds = new Set(npcs.map(x => x.id)), trade = tradeOf(recs, npcIds), wars = warsOf(recs, npcIds, now, id => stages.get(id));
  const forged = counterfeitsOf(new Map([...npcs.map(x => [x.id, x]), ...recs]), now, region.id);
  const cut = downgradesOf(new Map([...npcs.map(x => [x.id, x]), ...recs]), now, region.id), uni = unionsOf(recs, now);
  const nations = [];
  for (const x of npcs) nations.push({ id: x.id, I: indicators(x.id, x, now, { npc: true, npcPop: world.npcPop, npcEpoch: world.npcEpoch, trade: trade.get(x.id), wars: wars.get(x.id), counterfeit: forged.get(x.id), downgrade: cut.get(x.id) }) });
  for (const [id, rec] of recs) {
    const ft = fellAt(falls, id, rec), at = ft && ft < now ? ft : now;
    nations.push({ id, I: indicators(id, at < now ? atFall(rec, ft) : rec, at, { trade: trade.get(id), wars: wars.get(id), counterfeit: forged.get(id), downgrade: cut.get(id), ...(uni.get(id) || {}) }) });
  }
  const prior = Object.assign(await seeded(db, [...recs.keys()].filter(id => !prevKept[id]), day, since), prevKept);
  const { state, pub, events } = stepRegion(nations, prior, day);
  /* milestones: kept on each currency (its last few) and for the region (the last thirty) */
  const evs = prev.ev && Array.isArray(prev.ev) ? prev.ev.slice() : [];
  for (const [id, code, arg] of events) {
    const e = [day, code, arg];
    state[id].ev = (state[id].ev || prevKept[id] && prevKept[id].ev || []).concat([e]).slice(-EVENTS_KEPT);
    evs.push([day, id, code, arg]);
  }
  for (const id of Object.keys(state)) {
    if (again.has(id)) state[id].fd = again.get(id);
    if (!state[id].ev && prevKept[id] && prevKept[id].ev) state[id].ev = prevKept[id].ev;
    if (state[id].ev) pub[id].ev = state[id].ev;
    if (mod.get(id) && mod.get(id).hidden) pub[id].hd = 1;
    if (npcIds.has(id)) pub[id].npc = 1;
  }
  const t = now, iso = isoDay(day), regionEvents = evs.filter(e => recs.has(e[1]) || npcIds.has(e[1])).slice(-REGION_EVENTS_KEPT);
  const ops = [];
  /* a currency starting afresh replaces the history left by the removed nation; every other adds today's entry */
  for (const id of Object.keys(state)) ops.push(['set', db.doc('fxh/' + id), { reg: region.id, t, d: { [iso]: [pub[id].v, pub[id].p] } }, newer.includes(id) ? undefined : { merge: true }]);
  await commitAll(db, ops);
  /* last, and only while the lease is still ours: the public document and the state, marking the day done */
  const gone = Object.keys(prevState).filter(id => !state[id] && !(falls.has(id) && region.npcs.some(x => x.id === id)));
  await db.runTransaction(async tx => {
    const ref = db.doc('fxs/' + region.id), s = await tx.get(ref), d = s.exists ? s.data() : null;
    if (!d || !d.lock || d.lock.by !== runId) throw new Error('lease lost for ' + region.id);
    tx.set(db.doc('fx/' + region.id), { v: VERSION, day: iso, t, j: JSON.stringify({ u: region.name, n: pub, ev: regionEvents }) });
    tx.set(ref, { v: VERSION, day: iso, t, j: JSON.stringify({ n: state, ev: regionEvents }) });
  });
  return { reg: region.id, currencies: Object.keys(state).length, players: recs.size, events: events.length, gone, ids: Object.keys(state) };
}

/* every region of the game (or those named), one after another. Histories of nations that are in no region
   any more (deleted, removed or long dormant) are deleted, but only after a run that covered every region. */
export async function runCurrencyDay(db, opts = {}) {
  const now = opts.now || Date.now(), day = dayNum(now), world = opts.world || loadWorld();
  const runId = opts.runId || (now.toString(36) + Math.random().toString(36).slice(2, 8));
  const only = opts.regions ? new Set(opts.regions) : null, regions = world.regions.filter(r => !only || only.has(r.id));
  const mod = await moderation(db), reports = [];
  for (const region of regions) {
    try { reports.push(await runRegion(db, region, { now, day, world, mod, runId })); }
    catch (e) { reports.push({ reg: region.id, error: String(e && e.message || e) }); }
  }
  if (!only && reports.every(r => !r.error && !r.skipped)) {
    const alive = new Set(reports.flatMap(r => r.ids || [])), gone = [...new Set(reports.flatMap(r => r.gone || []))].filter(id => !alive.has(id));
    if (gone.length) await commitAll(db, gone.map(id => ['del', db.doc('fxh/' + id)]));
    reports.push({ deletedHistories: gone.length });
  }
  for (const r of reports) delete r.ids;
  return { day: isoDay(day), reports };
}

export { TIERS };

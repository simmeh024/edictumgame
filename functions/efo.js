// The Frontier Orchestrator's Firestore side (docs/frontier-orchestrator.md). Every formula is in efo-rules.js, a
// module with no database handle; this file reads, writes and calls, and decides nothing of its own.
//
// What it does:
//   - the founding chokepoint. Every nations/<uid> create needs a permit the server issued (firestore.rules,
//     permitted), so the room a region has can be checked and taken in the same transaction that writes the nation
//     (efoRoom and efoFound, called from functions/civic.js). That is the only place in Edictum where a region's
//     limit can be enforced atomically, and the only part of this work that changes what a player can do. It waits
//     for the `enforce` flag.
//   - the evaluation, once on the five minute tick that already writes the front page (functions/home-live.js). It
//     measures growth from the ledger, scores every region, sets the frontier, predicts exhaustion, prepares and
//     opens regions where the flags allow it, and publishes the labels every visitor already reads in home/live.
//   - the administrator's four operations (efoAdmin), each audited.
//   - the simulator, which is the same engine called with a made-up snapshot and no database handle at all, so no
//     simulated run can reach production data.
//
// Nothing here listens to anything, polls a player or scans every nation: each read is bounded by the number of
// regions, by a document limit or by a time window, which is why the cost does not grow with the world (docs, 17).
import { FieldValue, Timestamp, AggregateField } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { createHash, randomBytes } from 'node:crypto';
import { refuse } from './eligibility.js';
import { dormSince } from './fade-rules.js';
import { perDb } from './db.js';
import DATA from './civic-data.json' with { type: 'json' };
import {
  MIN, HOUR, DAY, EFO_WINDOW_MAX, EFO_FOUND_KEEP, EFO_LOG_KEEP, MODES, MODE_NAME, EFO_DEFAULTS, EFO_FLAGS,
  efoConfig, capOf, evaluate, simSnapshot, SCENARIOS,
} from './efo-rules.js';
import { RP_REG } from './roleplay.js';

/* The roleplay region is left out (functions/roleplay.js, the owner's word of 2 January 2027): players move into it by a move
   of its own, so the Orchestrator never opens it, never makes it the frontier and never counts its room as room for
   newcomers. An admin opens it in Region control */
export const REGIONS = DATA.regions.filter(R => R.id !== RP_REG).map(R => ({ id: R.id, name: R.name, soon: !!R.soon, cap: Number(R.cap) > 0 ? Number(R.cap) : 0, land: Number(R.land) > 0 ? Number(R.land) : 0 }));
/* The Forbidden Reach is in no list of regions, so it is in neither REGIONS above nor any evaluation, label or report
   (docs/forbidden-reach.md; part 0, PR 5). A founding in its own database does name it, though, so its room and its
   name are known here by id alone. */
const FR = DATA.hidden ? [{ id: DATA.hidden.id, name: DATA.hidden.name, soon: false, cap: Number(DATA.hidden.cap) > 0 ? Number(DATA.hidden.cap) : 0, land: Number(DATA.hidden.land) > 0 ? Number(DATA.hidden.land) : 0 }] : [];
const RP = DATA.regions.filter(R => R.id === RP_REG).map(R => ({ id: R.id, name: R.name, soon: !!R.soon, cap: Number(R.cap) > 0 ? Number(R.cap) : 0, land: Number(R.land) > 0 ? Number(R.land) : 0 }));
const BY_ID = new Map(REGIONS.concat(FR, RP).map(R => [R.id, R]));
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
const ms = v => typeof v === 'number' ? v : v?.toMillis?.() || 0;
const txt = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
const hourKey = t => new Date(t).toISOString().slice(0, 13);
const dayKey = t => new Date(t).toISOString().slice(0, 10);
/* the room a region has, from the game's own data (Terra's 300) or the configured default */
export const roomOf = (reg, cfg) => capOf(BY_ID.get(reg) || {}, cfg);
export const nameOf = reg => (BY_ID.get(reg) || {}).name || reg;

/* ── the configuration ──
   adminCfg/efo, read through efoConfig() so a malformed document can never widen a threshold. The founding path asks
   for it at every create, so it is kept for a minute in the instance's memory: a flag changed in the dashboard takes
   effect within a minute, and a founding costs no read for it. The evaluation always reads it afresh. Kept for each
   database (functions/db.js). */
const CFGS = perDb(() => ({ at: 0, p: null }));
export const CFG_MS = process.env.FUNCTIONS_EMULATOR === 'true' ? 1000 : 60000;
export async function efoCfg(db, fresh = false) {
  const CFG = CFGS(db);
  if (!fresh && CFG.p && Date.now() - CFG.at < CFG_MS) return CFG.p;
  const p = db.doc('adminCfg/efo').get().then(s => efoConfig(s.exists ? s.data() : null), () => efoConfig(null));
  CFG.at = Date.now(); CFG.p = p;
  p.catch(() => { if (CFG.p === p) CFG.p = null; });
  const cfg = await p;
  if (fresh) { CFG.at = Date.now(); CFG.p = Promise.resolve(cfg); }
  return cfg;
}
export const efoCfgReset = () => CFGS.clear();

/* ── the grouping hashes ──
   The ledger groups foundings by address and by account without storing either. efo/salt holds a random salt the
   server keeps and nothing else reads; eight hex characters of a salted SHA-256 of the value is enough to tell one
   group from another and cannot be turned back into an address, an account or a person. It is read once an instance (for
   each database: functions/db.js, so the Forbidden Reach has a salt of its own). */
const SALTS = perDb(() => ({ p: null }));
export async function efoSalt(db) {
  const SALT = SALTS(db);
  if (SALT.p) return SALT.p;
  SALT.p = (async () => {
    const ref = db.doc('efo/salt');
    const got = await ref.get();
    if (got.exists && typeof got.get('s') === 'string') return got.get('s');
    const s = randomBytes(24).toString('hex');
    try { await ref.create({ s, t: Date.now() }); return s; }
    catch { const again = await ref.get(); return typeof again.get('s') === 'string' ? again.get('s') : s; }
  })();
  SALT.p.catch(() => { SALT.p = null; });
  return SALT.p;
}
export const efoSaltReset = () => SALTS.clear();
export const efoHash = (salt, kind, v) => !v ? '' : createHash('sha256').update('efo:' + kind + ':' + salt + ':' + String(v)).digest('hex').slice(0, 8);

/* ── the founding chokepoint ──
   Called from inside the save transaction (functions/civic.js, settleSave) when the record is new. The counter is
   read there, so the check and the increment are one atomic step with the create: two players racing for the last
   place both read the same n, Firestore lets exactly one commit, and the other retries, reads n + 1 and is refused
   with the regions that are open. That is the database's own guarantee, not a check of ours.
   `pend` is the legacy permit path's reservation (a permit is a nation the server has promised but not yet seen
   written): an abandoned one leaves the region briefly pessimistic rather than briefly overfull, and the next
   evaluation's recount clears it. */
export async function efoRoom(tx, db, reg, cfg, read) {
  const path = 'regionCount/' + reg, ref = db.doc(path);
  const got = read ? await read(path) : await tx.get(ref);
  const n = Math.max(0, num(got.get && got.get('n'))), pend = Math.max(0, num(got.get && got.get('pend')));
  const cap = roomOf(reg, cfg), taken = n + pend;
  return { ref, n, pend, cap, taken, full: taken >= cap };
}
/* the refusal a full region gives, which names the room it has and leaves the player their choice of another */
export function efoRefuseFull(reg, cap) {
  refuse('region_full', nameOf(reg) + ' is full: it has room for ' + cap + ' active nations. Choose another region to found your nation.');
}
/* the two writes a founding makes: the counter up, and one ledger document. `reserve` is the permit path, which only
   promises the nation; the create path counts it. Nothing else is written, and nothing a player sends reaches either. */
export function efoFound(tx, db, room, { reg, salt, rg, via, ip, ac, now, reserve = false }) {
  tx.set(room.ref, reserve ? { pend: FieldValue.increment(1), at: now } : { n: FieldValue.increment(1), at: now }, { merge: true });
  if (reserve) return;
  tx.create(db.collection('foundings').doc(), {
    reg, at: FieldValue.serverTimestamp(), rg: rg ? 1 : 0,
    ip0: efoHash(salt, 'ip', ip), ac: efoHash(salt, 'ac', ac), via: efoHash(salt, 'rc', via),
    exp: Timestamp.fromMillis(now + EFO_FOUND_KEEP),
  });
}

/* ── the evaluation ──
   One run on the five minute tick. `counts` is the active nations a region, which runHome has already counted for the
   front page: given, this costs no aggregation of its own (docs, 17). Returns the report, and the labels home/live
   publishes for every visitor. */
export async function efoRun(db, { now = Date.now(), counts = null, dry = false, cfg: given = null } = {}) {
  const cfg = given || await efoCfg(db, true);
  if (!cfg.monitor) return { off: true, at: now };
  const ids = REGIONS.map(R => R.id), since = dormSince(now);
  const cnt = q => q.count().get().then(s => s.data().count, () => 0);
  const [state0, win, h24, status, countDocs, lands, health, bans, active] = await Promise.all([
    db.doc('efo/state').get(),
    db.collection('foundings').orderBy('at', 'desc').limit(EFO_WINDOW_MAX).select('reg', 'at', 'rg', 'ac', 'via', 'ip0').get().catch(() => ({ docs: [], size: 0 })),
    cnt(db.collection('foundings').where('at', '>', Timestamp.fromMillis(now - DAY))),
    /* no run without it: every region marked soon would read as closed, and the frontier an admin designated with it. The
       front page then has no word of the orchestrator's until the next run (functions/home.js) */
    db.collection('regionStatus').get(),
    db.getAll(...ids.map(id => db.doc('regionCount/' + id))),
    /* the land on record a region: sum('cl') over its nations, one aggregation each */
    Promise.all(ids.map(id => db.collection('nations').where('reg', '==', id).aggregate({ cl: AggregateField.sum('cl') }).get()
      .then(s => num(s.data().cl), () => 0))),
    db.collection('saveHealth').where('t', '>', Timestamp.fromMillis(now - 15 * MIN)).select('uid', 'reg', 'status', 'error').get().catch(() => ({ docs: [] })),
    db.collection('bans').where('t', '>', now - HOUR).select('by').get().catch(() => ({ docs: [] })),
    counts ? Promise.resolve(null) : Promise.all(ids.map(async id => {
      const Q = db.collection('summaries').where('reg', '==', id);
      const [a, h] = await Promise.all([cnt(Q.where('t', '>', since).where('t', '<=', now + DAY)), cnt(Q.where('t', '<=', since).where('e', '>', since))]);
      return [id, a + h];
    })),
  ]);
  const room = counts || Object.fromEntries(active);
  const st = new Map(status.docs.map(d => [d.id, d.data()]));
  const cnts = new Map(countDocs.map(d => [d.id, d]));
  /* who is playing, and how many saves failed, a region: one query grouped in memory rather than one a region */
  const seen = new Map(), bad = new Set(), all = new Set();
  for (const d of health.docs) {
    const uid = d.get('uid'), reg = txt(d.get('reg'), 40);
    if (!uid) continue;
    all.add(uid);
    if (d.get('status') === 'offline' || d.get('error')) bad.add(uid);
    if (reg) (seen.get(reg) || seen.set(reg, new Set()).get(reg)).add(uid);
  }
  const banned = bans.docs.filter(d => d.get('by') === 'system').length;
  const prev = state0.exists ? state0.data() : {};
  const regionsOf = prev => REGIONS.map((R, i) => {
    const s = st.get(R.id), was = (prev.regions || {})[R.id] || {};
    return {
      id: R.id, name: R.name, order: i, soon: R.soon, cap: R.cap, land: R.land,
      enabled: s ? s.enabled : undefined, mode: s ? s.mode : undefined,
      active: Math.max(0, num(room[R.id])), online: (seen.get(R.id) || { size: 0 }).size, claimed: Math.max(0, num(lands[i])),
      /* an admin's own choices are inputs the engine never overwrites */
      alloc: was.alloc === 'off' ? 'off' : 'on', prio: num(was.prio), prep: num(was.prep),
    };
  });
  const found = win.docs.map(d => ({ reg: txt(d.get('reg'), 40), at: ms(d.get('at')), rg: d.get('rg') === 1 ? 1 : 0, ac: txt(d.get('ac'), 16), ip0: txt(d.get('ip0'), 16), via: txt(d.get('via'), 16) }));
  /* the decision on a state: prev as it was read, or as an admin has left it since (the writes, below) */
  const decide = prev => evaluate({ now, cfg, prev, regions: regionsOf(prev), found, h24, max: EFO_WINDOW_MAX, banned, errShare: all.size ? bad.size / all.size * 100 : 0 });
  let out = decide(prev);

  /* the preparation marks the engine asked for, and what the flags let this run do */
  const may = prev => cfg.activate && prev.frozen !== true && !cfg.dryRun && !dry;
  const opened = [], missed = [];
  if (may(prev)) for (const id of out.activate) {
    const done = await efoActivate(db, id, now, out.mode).catch(err => { missed.push({ k: 'TRANSACTION_CONFLICT', reg: id, ti: 'Opening ' + nameOf(id) + ' did not go through', x: txt(err && err.message, 200) }); return false; });
    if (done) opened.push(id);
  }
  const settle = (out, prev) => {
    for (const id of out.prepare) out.state.regions[id].prep = may(prev) ? now : 0;
    for (const id of out.activate) out.state.regions[id].prep = opened.includes(id) ? 0 : num(prev.regions?.[id]?.prep) || (may(prev) ? now : 0);
    out.log.push(...missed);
    out.state.last = { ...(prev.last && typeof prev.last === 'object' ? prev.last : {}), run: now, ...(opened.length ? { activation: now } : {}), ...(out.frontier !== txt(prev.frontier, 40) ? { frontierChange: now } : {}) };
    if (cfg.shadow || cfg.dryRun) out.state.shadow = { ...out.shadow, at: now };
    out.state.flags = Object.fromEntries(EFO_FLAGS.map(k => [k, cfg[k]]));
    return out;
  };
  settle(out, prev);

  /* the labels players see go out only while the orchestrator is choosing where newcomers are recommended: with
     `allocate` off, home/live carries nothing of EFO's and the founding page says exactly what it says today */
  const labelsOf = out => cfg.allocate ? out.labels : {};
  if (dry || cfg.dryRun) return { ...report(out, now, win, opened), dry: true, labels: labelsOf(out), state: out.state };

  /* the writes: the state always, the log only where something changed, and a counter only where it drifted. The state is
     written whole and only this run and an admin (efoDo) write it, so in the same transaction it is looked at again: where
     an admin acted while this run was measuring, the decision is made once more on what they left. Until 30 December 2026
     it was written as it had been read, and a frontier designated in those seconds was gone */
  const ref = db.doc('efo/state');
  let resynced = 0;
  await db.runTransaction(async tx => {
    const cur = await tx.get(ref);
    if (cur.exists && !(state0.exists && cur.updateTime.isEqual(state0.updateTime))) out = settle(decide(cur.data()), cur.data());
    tx.set(ref, out.state);
    for (const l of out.log.slice(0, 50)) tx.create(db.collection('efoLog').doc(), {
      t: now, k: l.k, ti: txt(l.ti, 200), x: txt(l.x, 400), ...(l.reg ? { reg: l.reg } : {}), ...(l.from ? { from: l.from } : {}), ...(l.to ? { to: l.to } : {}),
      by: l.by || 'efo', exp: Timestamp.fromMillis(now + EFO_LOG_KEEP),
    });
    resynced = 0;
    for (const { id } of REGIONS) {
      const d = cnts.get(id), n = Math.max(0, num(d && d.get('n'))), pend = Math.max(0, num(d && d.get('pend'))), active = Math.max(0, num(room[id]));
      if (n === active && !pend && d && d.exists) continue;
      tx.set(db.doc('regionCount/' + id), { n: active, pend: 0, at: now }, { merge: true });
      resynced++;
    }
  });
  /* the staff alerts, each filed once an hour by id (the same create-once as the alerts job) */
  const filed = [];
  if (out.warn === 'critical') filed.push(await alert(db, 'efo~cap~' + hourKey(now), 'alert', 'Every region is fully settled', out.state.world.active + ' active nations, room for ' + out.state.world.cap + '. No dormant region is left to open.', now));
  else if (out.warn === 'short') filed.push(await alert(db, 'efo~short~' + hourKey(now), 'warn', 'Growth is outrunning the room left', 'About ' + out.state.world.demand + ' places wanted in the next ' + (cfg.leadTime + cfg.horizon) + ' minutes, ' + out.state.world.available + ' left.', now));
  if (out.susp.score >= cfg.susAlert) filed.push(await alert(db, 'efo~sus~' + hourKey(now), 'warn', 'Suspicious founding activity, score ' + out.susp.score, out.susp.why.join('; '), now));
  /* the post every game already listens to, when a region opens and the flag is on */
  const announced = [];
  if (cfg.announce && opened.length) for (const id of opened) if (await efoAnnounce(db, id, now).catch(() => false)) announced.push(id);
  return { ...report(out, now, win, opened), resynced, filed: filed.filter(Boolean).length, announced, labels: labelsOf(out) };
}
const report = (out, now, win, opened) => ({
  at: new Date(now).toISOString(), mode: out.mode, frontier: out.frontier, read: win.size || win.docs.length,
  w: out.state.w, trunc: out.state.trunc, world: out.state.world, susp: out.susp.score, warn: out.warn || '',
  prepare: out.prepare, opened, log: out.log.map(l => l.k),
});
/* an alert filed once per id, whatever a run retries (functions/alerts.js keeps the same shape) */
async function alert(db, id, lvl, ti, x, now) {
  try { await db.doc('adminAlerts/' + id.replace(/\//g, '_').slice(0, 300)).create({ t: now, k: 'efo', lvl, ti: txt(ti, 200), x: txt(x, 400), seen: false }); return true; }
  catch (e) { if (e.code !== 6 && !/ALREADY_EXISTS/.test(String(e && e.message))) throw e; return false; }
}
/* Opening a region. The marker is created in the same transaction, so a second run (or a retry) cannot open or
   announce the same region twice, and the change is audited like an admin's own. regionStatus is server written
   (firestore.rules), and this function runs as the project's service account, so no player permission is involved. */
export async function efoActivate(db, reg, now, mode, by = 'efo') {
  const mark = db.doc('efo/act~' + reg + '~' + dayKey(now));
  return db.runTransaction(async tx => {
    const [m, s] = await tx.getAll(mark, db.doc('regionStatus/' + reg));
    if (m.exists) return false;
    if (s.exists && s.get('enabled') === true) return false;
    const event = db.collection('adminAudit').doc();
    tx.create(mark, { t: now, reg, by, mode: mode || '' });
    tx.set(db.doc('regionStatus/' + reg), { enabled: true, mode: 'enabled', at: FieldValue.serverTimestamp() }, { merge: true });
    tx.create(event, { actor: by, action: 'region_enabled', target: reg, reason: 'Frontier Orchestrator: predicted capacity exhaustion in ' + (MODE_NAME[mode] || 'Normal') + '.',
      before: false, after: true, beforeMode: 'coming_soon', mode: 'enabled', operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return true;
  });
}
/* "A New Frontier Opens", through the channel every game already listens to. The post's id comes from the region and
   the day, so create() refuses a second one however often this runs. The index is rebuilt the same way the news
   editor rebuilds it; a failure there is not a failure of the run, and the next change an admin makes rebuilds it. */
export async function efoAnnounce(db, reg, now) {
  const name = nameOf(reg), id = 'efo-frontier-' + reg + '-' + dayKey(now);
  const h = '<p>' + name + ' is now open for settlement. The world has grown: new land, new neighbours and a fresh start for every nation founded there.</p>'
    + '<p>Found a nation in ' + name + ' from the front page, or keep playing where you are. Nothing changes for the nation you already have.</p>';
  try {
    await db.doc('devnews/' + id).create({ ti: 'A New Frontier Opens: ' + name, h, ex: name + ' is now open for settlement.', as: 'staff', by: 'efo', nm: 'Edictum', tg: 'event', pub: true, t: now });
  } catch (e) { if (e.code !== 6 && !/ALREADY_EXISTS/.test(String(e && e.message))) throw e; return false; }
  try {
    const qs = await db.collection('devnews').where('pub', '==', true).orderBy('t', 'desc').limit(400).get();
    const all = qs.docs.map(d => ({ i: d.id, t: num(d.get('t')), ti: txt(d.get('ti'), 140), ex: txt(d.get('ex'), 140), tg: d.get('tg'), ip: d.get('ip') === true, pn: d.get('pn') === true })).filter(p => p.ti);
    const pin = all.find(p => p.pn);
    const b = db.batch();
    b.set(db.doc('devnewsMeta/latest'), { p: all.slice(0, 20).map(p => ({ i: p.i, t: p.t, ti: p.ti, ...(p.ip ? { ip: true } : {}) })), ...(pin ? { pin: pin.i } : {}) });
    b.set(db.doc('devnewsMeta/archive'), { p: all.map(p => ({ i: p.i, t: p.t, ti: p.ti, ex: p.ex, ...(p.tg ? { tg: p.tg } : {}) })) });
    await b.commit();
  } catch { /* the post is published; the index is rebuilt by the next change in the news editor */ }
  return true;
}

/* ── the administrator's operations (functions/admin.js, ops efo, efoCfg, efoAct, efoSim) ── */
export async function efoAdmin(db, actor, data) {
  const op = txt(data.op, 20);
  if (op === 'efo') return efoDash(db);
  if (op === 'efoCfg') return efoSetCfg(db, actor, data);
  if (op === 'efoAct') return efoDo(db, actor, data);
  if (op === 'efoSim') return efoSim(db, actor, data);
  throw new HttpsError('invalid-argument', 'Unknown orchestrator request.');
}
async function efoDash(db) {
  const [state, cfgS, log] = await Promise.all([
    db.doc('efo/state').get(), db.doc('adminCfg/efo').get(),
    db.collection('efoLog').orderBy('t', 'desc').limit(200).get().catch(() => ({ docs: [] })),
  ]);
  return {
    at: Date.now(), state: state.exists ? state.data() : null, cfg: efoConfig(cfgS.exists ? cfgS.data() : null), defaults: EFO_DEFAULTS,
    regions: REGIONS, scenarios: SCENARIOS.map(s => ({ id: s.id, name: s.name, x: s.x })), modes: MODES,
    log: log.docs.map(d => ({ id: d.id, t: num(d.get('t')), k: txt(d.get('k'), 40), ti: txt(d.get('ti'), 200), x: txt(d.get('x'), 400), reg: txt(d.get('reg'), 40), by: txt(d.get('by'), 40) })),
  };
}
async function efoSetCfg(db, actor, data) {
  const ref = db.doc('adminCfg/efo'), event = db.collection('adminAudit').doc();
  const want = data.cfg && typeof data.cfg === 'object' ? data.cfg : {};
  const before = await ref.get();
  const was = efoConfig(before.exists ? before.data() : null), cfg = efoConfig({ ...(before.exists ? before.data() : {}), ...want });
  const changed = Object.keys(cfg).filter(k => cfg[k] !== was[k]);
  await db.runTransaction(async tx => {
    tx.set(ref, cfg);
    tx.create(event, { actor, action: 'efo_config', target: 'efo', reason: (changed.map(k => k + ' ' + was[k] + ' to ' + cfg[k]).join(', ') || 'no change').slice(0, 300),
      operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
  });
  efoCfgReset();
  await logLine(db, { k: 'MANUAL_OVERRIDE', ti: 'Settings changed by an admin', x: changed.map(k => k + ' ' + was[k] + ' to ' + cfg[k]).join(', ').slice(0, 400) || 'No value changed.', by: actor });
  return { cfg, changed };
}
export const EFO_ACTS = ['frontier', 'activate', 'prepare', 'allocOff', 'allocOn', 'priority', 'freeze', 'unfreeze', 'defaults', 'recount'];
/* An admin's own choices are inputs to the engine, never overwritten by it: a designated frontier, a priority and a
   region set aside all stay until an admin changes them back. freeze stops automatic activation and leaves monitoring
   and allocation running. */
async function efoDo(db, actor, data) {
  const act = txt(data.action, 20), reg = txt(data.reg, 40), reason = txt(data.reason, 300);
  if (!EFO_ACTS.includes(act)) throw new HttpsError('invalid-argument', 'Choose an orchestrator action.');
  const needsRegion = ['frontier', 'activate', 'prepare', 'allocOff', 'allocOn', 'priority'].includes(act);
  if (needsRegion && !BY_ID.has(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
  if (needsRegion && reg === RP_REG) throw new HttpsError('failed-precondition', 'The roleplay region takes no newcomers. Open it in Region control.');
  if (!reason) throw new HttpsError('invalid-argument', 'Write why, for the audit log.');
  const n = act === 'priority' ? Math.round(Math.max(-9, Math.min(9, num(data.n)))) : 0;
  const now = Date.now(), ref = db.doc('efo/state'), event = db.collection('adminAudit').doc();
  if (act === 'activate') {
    const done = await efoActivate(db, reg, now, '', actor);
    await audit(db, event, actor, 'efo_activate', reg, reason, done ? 'completed' : 'no_change');
    await logLine(db, { k: done ? 'REGION_ACTIVATED' : 'MANUAL_OVERRIDE', reg, ti: done ? nameOf(reg) + ' was opened by an admin' : nameOf(reg) + ' is open already', x: reason, by: actor });
    return { ok: true, done };
  }
  const before = {};
  await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    const d = s.exists ? s.data() : {};
    const regions = { ...(d.regions || {}) }, mine = { ...(regions[reg] || {}) };
    if (act === 'frontier') { before.frontier = txt(d.frontier, 40); tx.set(ref, { frontier: reg, frontierBy: 'admin', frontierSet: { reg, at: now, by: actor }, frontierWait: '' }, { merge: true }); }
    else if (act === 'prepare') { before.prep = num(mine.prep); mine.prep = now; regions[reg] = mine; tx.set(ref, { regions }, { merge: true }); }
    else if (act === 'allocOff' || act === 'allocOn') { before.alloc = mine.alloc || 'on'; mine.alloc = act === 'allocOff' ? 'off' : 'on'; regions[reg] = mine; tx.set(ref, { regions }, { merge: true }); }
    else if (act === 'priority') { before.prio = num(mine.prio); mine.prio = n; regions[reg] = mine; tx.set(ref, { regions }, { merge: true }); }
    else if (act === 'freeze' || act === 'unfreeze') { before.frozen = d.frozen === true; tx.set(ref, { frozen: act === 'freeze', frozenAt: now, frozenBy: actor }, { merge: true }); }
    else if (act === 'defaults') { before.frontierBy = txt(d.frontierBy, 20); tx.set(ref, { frontierBy: 'efo', frontierSet: null, frontierWait: '', frozen: false, regions: Object.fromEntries(Object.entries(regions).map(([k, v]) => [k, { ...v, alloc: 'on', prio: 0 }])) }, { merge: true }); }
    else if (act === 'recount') { before.note = 'the next run recounts'; tx.set(ref, { recountAt: now }, { merge: true }); }
    tx.create(event, { actor, action: 'efo_' + act, target: reg || 'efo', reason, before: JSON.stringify(before).slice(0, 300), ...(act === 'priority' ? { after: n } : {}), operation: event.id, outcome: 'completed', at: FieldValue.serverTimestamp() });
  });
  if (act === 'recount') {
    const b = db.batch();
    for (const R of REGIONS) b.set(db.doc('regionCount/' + R.id), { pend: 0, at: now }, { merge: true });
    await b.commit();
  }
  await logLine(db, { k: 'MANUAL_OVERRIDE', reg, ti: ACT_WORD[act] + (reg ? ': ' + nameOf(reg) : ''), x: reason, by: actor });
  return { ok: true, before };
}
const ACT_WORD = { frontier: 'An admin designated the frontier', prepare: 'An admin started preparing a region', allocOff: 'An admin took a region out of automatic allocation',
  allocOn: 'An admin put a region back into automatic allocation', priority: 'An admin set a region’s priority', freeze: 'An admin froze automatic activation',
  unfreeze: 'An admin unfroze automatic activation', defaults: 'An admin cleared every manual override', recount: 'An admin asked for a recount', activate: 'An admin opened a region' };
const audit = (db, event, actor, action, target, reason, outcome) => event.set({ actor, action, target: target || 'efo', reason, operation: event.id, outcome, at: FieldValue.serverTimestamp() });
async function logLine(db, l) {
  const now = Date.now();
  await db.collection('efoLog').doc().set({ t: now, k: l.k, ti: txt(l.ti, 200), x: txt(l.x, 400), ...(l.reg ? { reg: l.reg } : {}), by: l.by || 'efo', exp: Timestamp.fromMillis(now + EFO_LOG_KEEP) });
}
/* The simulator. It reads the thresholds and the regions as they are, then runs the engine over a made-up snapshot:
   a pure function with no database handle, so it cannot touch production data however it is called. One SIM log line
   records that a scenario was run, and nothing else is written. */
async function efoSim(db, actor, data) {
  const id = txt(data.scenario, 24);
  const sc = SCENARIOS.find(s => s.id === id) || (num(data.f5) > 0 ? { id: 'custom', name: 'Custom', f5: Math.min(100000, num(data.f5)), accounts: num(data.accounts), addresses: num(data.addresses), from: MODES.includes(txt(data.from, 20)) ? txt(data.from, 20) : 'normal' } : null);
  if (!sc) throw new HttpsError('invalid-argument', 'Choose a scenario.');
  const [cfgS, state] = await Promise.all([db.doc('adminCfg/efo').get(), db.doc('efo/state').get()]);
  const cfg = efoConfig(cfgS.exists ? cfgS.data() : null), d = state.exists ? state.data() : {};
  const now = Date.now();
  /* the regions as the last run measured them, so a scenario plays against the world as it is */
  const regions = REGIONS.map((R, i) => {
    const was = (d.regions || {})[R.id] || {};
    return { id: R.id, name: R.name, order: i, soon: R.soon, cap: R.cap, land: R.land,
      /* one marked soon that an admin has opened plays as open, as the last run found it */
      enabled: !R.soon || ['open', 'frontier', 'thriving', 'limited', 'full'].includes(was.state) ? true : undefined, mode: undefined,
      active: num(was.n), online: num(was.online), claimed: num(was.claimed), alloc: was.alloc === 'off' ? 'off' : 'on', prio: num(was.prio), prep: 0 };
  });
  const snap = simSnapshot(sc, { now, cfg, regions });
  const out = evaluate(snap);
  await logLine(db, { k: 'SIM', ti: 'Simulation: ' + (sc.name || sc.id), x: 'Mode ' + out.mode + ', frontier ' + (out.frontier || 'none') + ', suspicion ' + out.susp.score + (out.warn ? ', ' + out.warn : '') + '.', by: actor });
  return { at: now, scenario: sc.id, name: sc.name || sc.id, mode: out.mode, frontier: out.frontier, warn: out.warn || '', alloc: out.alloc.slice(0, 5),
    prepare: out.prepare, activate: out.activate, susp: out.susp.score, why: out.susp.why, world: out.state.world, w: out.state.w, tw: out.state.tw,
    trunc: out.state.trunc, log: out.log.map(l => ({ k: l.k, ti: l.ti, x: l.x })), regions: out.state.regions };
}

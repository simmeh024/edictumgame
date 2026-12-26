/* Spies in the fog of war, the server's half (#853; docs/ca-spies.md; ideas 96, 433 and 458 in the private design document).

   What a spy brings home. A nation's forces are private (functions/ca-forces.js), so its spy's page cannot read them, and is not
   to. After a mission that read them, the page asks:

     civic({op: 'caSpy', d}) → {ok, f}
       the server finds the mission in the asker's own saved record, reads nation d's forces itself, and writes the file:
       caForces/{uid}/spy/{d}.f {i, t, dv: [low, high], st: [low, high], md: [model]}, made by the one writer of what others
       may see (viewOf, the view spy): how many divisions, their strength in all, both as ranges, and the names of their models.
       Not where they are, how each is made up, their marks, experience or readiness, nor anything of a reserve, a design, a
       march or a base. One mission writes one file: asked again, it answers with the file it has.

   How often. A hostile mission (SPY_HOSTILE) against a player's nation is judged with the save that carries it, in its
   transaction and before its writes, as a declaration of war is:

     spySaves  spy.week of them a week against one nation (ca_spy_week), and none against a nation too small to attack
               (ca_spy_small; functions/ca-power.js gapWhy). Not too small: one at war with it, or one it answers for a mission of
               its own (retaliation). Those count in the week all the same.
     spyNote   its times are kept beside the file, caForces/{uid}/spy/{d}.w, by the server's clock, each once, so a record that forgets its
               old missions forgets none here.
   A refused save changes nothing. The page takes the mission back out of its record and saves again
   (game/parts/js/2026-12-26-ca-spies.js).

   Computer nations have no private forces and no limit: spying on them is as it was.
   ca1's (functions/ca-gate.js): outside the Forbidden Reach nothing here runs while Citadel Ares 1 is off. */
import { createHmac, randomBytes } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { caOn, caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { FORCES_PART, forceRef, forcesGate, forcesSet, viewOf } from './ca-forces.js';
import { armyNow, forcesLoad, strCfg } from './ca-strength.js';
import { modelOf } from './ca-models.js';
import { gapWhy, protectCfg, protectWords, sidesPower, sidesRead } from './ca-power.js';
import { NATION_FIELDS, savedOf } from './ca-march-due.js';
import { nationText } from './nationtext.js';
import { regionMs } from './forbidden.js';
import { warOf } from './war-rules.js';
import { dbName } from './db.js';
import { SPY_CFG, SPY_SMALL, SPY_WEEK, SPY_WHY, spyBlur, spyCount, spyFresh, spyMission, spyWeekWhy, spyWronged } from './ca-spy-core.js';

export const SPY_OP = 'caSpy';
export const isSpyOp = op => op === SPY_OP;
/* the kind of private document (functions/ca-forces.js FORCE_KINDS): one for each nation spied on */
export const SPY_COL = 'spy';
/* nations one save may send new hostile missions to */
export const SPY_TARGETS = 30;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__' && !x.startsWith('npc-');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_spy_bad' ? 'invalid-argument' : 'failed-precondition', SPY_WHY[code], { code, ...extra });
/* a private half of a record (nationx/), or {} */
const halfOf = s => { try { const n = s && s.exists ? JSON.parse(nationText(s) || 'null') : null; return plain(n) ? n : {}; } catch { return {}; } };
const halfText = t => { try { const n = typeof t === 'string' ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; } };

/* ── the ladder's secret ── */

/* made once, kept where no rule lets anyone read it (referee/), for each database */
const SALT = new Map();
export async function spySalt(db) {
  const name = dbName(db);
  if (SALT.has(name)) return SALT.get(name);
  const ref = db.doc('referee/spy');
  let s = await ref.get();
  /* create() fails when another instance made it first; then that one stands */
  if (!s.exists) { try { await ref.create({ s: randomBytes(24).toString('hex'), t: Date.now() }); } catch (e) { /* made meanwhile */ } s = await ref.get(); }
  const v = s.get('s');
  if (typeof v !== 'string' || v.length < 32) throw new HttpsError('internal', 'The spies’ ladder has no secret.');
  SALT.set(name, v);
  return v;
}
/* where nation d's ladder starts, 0 up to 1: the same for everyone who spies on it */
export const phaseOf = (salt, d, what) => createHmac('sha256', salt).update('edictum-spy|' + d + '|' + what).digest().readUIntBE(0, 6) / 2 ** 48;

/* ── the file ── */

/* what the writer is given of a nation's forces (forcesLoad's), or null while a number strength needs is not set */
export function spySource(F, vals) {
  const C = strCfg(k => (vals ? vals[k] : undefined));
  if (C.missing.length || !F) return null;
  const A = armyNow(F, C.cfg), D = Object.values(A.divs).filter(d => d.units.length);
  const md = [...new Set(D.flatMap(d => d.units.map(u => u.m)))].filter(m => modelOf(m)).sort();
  return { divisions: D.length, strength: A.total, models: md };
}
/* caSpy, in its transaction. cfg: the config as caCfgLoad gives it; salt: spySalt's */
export async function spyAnswer(tx, db, { uid, reg, parts, cfg, d, salt, now = Date.now() }) {
  forcesGate(reg, parts);
  if (!idOk(d) || d === uid) throw refuse('ca_spy_bad');
  const ref = forceRef(db, uid, SPY_COL, d), [[me, them], [half, was]] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), db.doc('nations/' + d), { fieldMask: NATION_FIELDS }), tx.getAll(db.doc('nationx/' + uid), ref)]);
  if (!me.exists || me.get('reg') !== reg) throw refuse('ca_spy_nation');
  if (!them.exists || them.get('reg') !== reg) throw refuse('ca_spy_gone');
  const had = was.exists && plain(was.get('f')) ? was.get('f') : null, M = spyMission(savedOf(me), halfOf(half), d, reg, now);
  if (had && (!M || had.i === M.i)) return { ok: true, f: had };
  if (!M) throw refuse('ca_spy_none');
  const blur = spyBlur(cfg.vals), src = blur ? spySource((await forcesLoad(tx, db, [d])).get(d), cfg.vals) : null;
  if (!src) throw refuse('ca_spy_cfg');
  const f = { i: M.i, t: now, ...viewOf('spy', src, { blur: { ...blur, at: k => phaseOf(salt, d, k) } }) };
  forcesSet(tx, db, uid, { reg, parts, kind: SPY_COL, id: d, data: { ...(was.exists && Array.isArray(was.get('w')) ? { w: was.get('w') } : {}), f }, now });
  return { ok: true, f };
}
/* civic({op: 'caSpy', d}): auth is the caller's (a test account's region is the Reach) */
export async function caSpyOp(db, auth, q, now = Date.now()) {
  const uid = auth && auth.uid, d = q && q.d;
  if (!idOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  if (!idOk(d) || d === uid) throw refuse('ca_spy_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_spy_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const [cfg, salt] = await Promise.all([caCfgLoad(), spySalt(db)]);
  return db.runTransaction(tx => spyAnswer(tx, db, { uid, reg, parts, cfg, d, salt, now }));
}

/* ── how often ── */

/* the hostile missions a save adds against players' nations (functions/civic.js settleSave), judged in its transaction and
   before its writes. before, n: the saved record and the new one; half: the private half's text, {was, now}, when the save
   brings a new one; npc: is this id a computer nation; last: when the record was last saved (a mission is counted no earlier).
   → what spyNote writes, or null. For a save with no new mission nothing is read but the switches, which an instance keeps for
   30 seconds; a save where they cannot be read is not refused for it */
export async function spySaves(tx, db, { uid, reg, before, n, half, npc = () => false, last = 0, now = Date.now(), vals: V, parts: P }) {
  const aimed = d => idOk(d) && d !== uid && !npc(d), h = !!half && half.now !== half.was, w = { cov: before && before.cov }, x = { cov: n.cov };
  if (!h && !spyFresh(w, x, reg, aimed).length) return null;
  /* the switch first: the private half is long, and is not even read for its missions where the part is off */
  const parts = caOn(reg, FORCES_PART, P || null) ? P || null : P || await caParts(db).catch(() => null);
  if (!caOn(reg, FORCES_PART, parts)) return null;
  if (h) { w.intel = halfText(half.was).intel; x.intel = halfText(half.now).intel; }
  const fresh = spyFresh(w, x, reg, aimed);
  if (!fresh.length) return null;
  const ids = [...new Set(fresh.map(f => f.d))];
  if (ids.length > SPY_TARGETS) throw new HttpsError('invalid-argument', 'Too many missions at once.');
  const vals = V || (await caCfgLoad()).vals, max = fin(vals[SPY_CFG.week]) ? vals[SPY_CFG.week] : null, span = regionMs(reg, SPY_WEEK), C = protectCfg(vals);
  const [S, snaps] = await Promise.all([sidesRead(tx, db, [uid, ...ids], { reg, now }), tx.getAll(...ids.map(d => forceRef(db, uid, SPY_COL, d)))]);
  const a = S.get(uid), list = [];
  for (const [j, d] of ids.entries()) {
    const mine = fresh.filter(f => f.d === d), b = S.get(d), nm = b ? b.nm : 'that nation', s = snaps[j];
    const no = (code, f, say, extra) => new HttpsError('failed-precondition', say, { code, d, i: f.i, ...extra });
    /* a war between the two, whoever began it, or a mission of theirs to answer, opens a nation that is too small */
    const war = b && warOf(n, uid, b.rec, d, now), open = !a || !b || (war && !war.surr), bare = open ? null : mine.find(f => !(f.rv && spyWronged(b.rec, uid, reg)));
    if (bare) {
      let why = gapWhy(a, b, C);
      if (!why && b.stage === 'active' && C.power < Infinity) { await sidesPower(tx, db, new Map([[uid, a], [d, b]]), vals); why = gapWhy(a, b, C); }
      if (why) throw no('ca_spy_small', bare, SPY_SMALL[why](nm, protectWords(vals)), { by: why });
    }
    const K = spyCount(s.exists && s.get('reg') === reg ? s.get('w') : [], mine.map(f => ({ t: Math.min(now, Math.max(fin(f.t) ? f.t : now, last)), m: f.m })), max, span, now);
    if (!K.w) throw no('ca_spy_week', mine[K.over], spyWeekWhy(nm, max), K.until ? { until: K.until } : {});
    list.push({ d, w: K.w, f: s.exists && plain(s.get('f')) ? s.get('f') : null });
  }
  return { uid, reg, parts, list, now };
}
/* and written, with the save's own writes */
export function spyNote(tx, db, S) {
  for (const { d, w, f } of S.list) forcesSet(tx, db, S.uid, { reg: S.reg, parts: S.parts, kind: SPY_COL, id: d, data: { w, ...(f ? { f } : {}) }, now: S.now });
}

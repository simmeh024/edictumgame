/* A nation leaves (#851; docs/ca-quit.md): it falls asleep, it is dissolved, or it wants to move to another region. The rules are
   functions/ca-quit-core.js.

     leaveLoad, leaveRun   for the day of base morale (functions/ca-upkeep.js) of a nation that is Dormant, or was woken from its sleep
                 since the last one: its army leaves with it. Its bases with their buildings, its divisions and every unit go, sealed in
                 its ledger (kind desert, origin quit); its marches are cancelled and nobody is warned of them any more; the hexes its
                 divisions held and the sieges they laid are over; its unit orders and refits are called off, and what was paid for what
                 did not come waits for it, as when a player calls them off. Its designs, what it has researched and its ledger's
                 history stay. What it founded since it woke stays too. Every war it is in is looked at in the next run, where it ends
                 (functions/ca-war-due.js WAR_DUE), and its enemies' divisions go home (functions/ca-halt-due.js, 'gone').
     quitForget  a nation that is dissolved (functions/index.js forget), before its forces are deleted: its wars are over, their
                 channels closed, and the divisions of the nations it fought go home.
     moveHeld    for a save that moves a nation to another region (functions/civic.js settleSave): why it may not go. Nothing but the
                 switches is read where Citadel Ares 1 is off.
     quitTry     the Forbidden Reach's scenario "Let my army fade" (functions/fr-scenario.js), where no nation fades by itself. */
import { regionMs } from './forbidden.js';
import { caOn, caParts } from './ca-gate.js';
import { HOLD_COL, TITLE_CFG, forceRef, forcesRef, forcesSet, publicSet } from './ca-forces.js';
import { ledgerCounts, ledgerSeal } from './ca-ledger.js';
import { publicBase } from './ca-base-levels.js';
import { bldSubject } from './ca-bld-core.js';
import { divFit, layoutOf, layoutRecord } from './ca-div-core.js';
import { divLimits } from './ca-divisions.js';
import { rfOff } from './ca-refit-core.js';
import { drOn } from './ca-drill-core.js';
import { holdRef } from './ca-fight.js';
import { MARCH_COL, armyKey, holdKey, keyOf } from './ca-march-due.js';
import { ordersFall, ordersLoad } from './ca-order.js';
import { siegeBases, siegeLift } from './ca-siege-hold.js';
import { warnNow, warnOver } from './ca-warnings.js';
import { CAS_COL } from './ca-casus-core.js';
import { WAR_COL } from './ca-war-core.js';
import { HALT_KIND, WAR_PART, warDue, warKeep, warLoad, warNow, warRef } from './ca-war-due.js';
import { chanEnd, chanLeave, chanWith } from './ca-chan.js';
import { QUIT_STAGES, quitMove } from './ca-quit-core.js';
import { goneAt } from './ca-quit.js';

/* the ledger's origin for what leaves with a nation */
export const LEAVE_O = 'quit';
/* wars of one nation, and hexes its divisions hold, read at most; entries one seal takes (functions/ca-ledger.js) */
const WARS_READ = 20, HOLDS_READ = 200, SEAL = 100;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const warsOf = async (tx, db, u) => (await Promise.all(['a', 'd'].map(f => tx.get(db.collection(WAR_COL).where(f, '==', u).where('st', '==', 'war').limit(WARS_READ))))).flatMap(q => q.docs.map(s => s.data()));

/* ── its army leaves ── */
/* wars: the nation's wars as the day has read them; S, the nation's bases, ledger and army record are in the run already */
export async function leaveLoad(tx, ctx, u, wars) {
  const { db, reg } = ctx, div = (ctx.state.get(armyKey(u)) || {}).div;
  await ordersLoad(tx, ctx, u);
  for (const W of wars) if (W.reg === reg) await warLoad(tx, ctx, W.a, W.d);
  const ids = [...new Set(Object.values(plain(div) ? div : {}).filter(x => plain(x) && idOk(x.mr)).map(x => x.mr))];
  const mar = ids.length ? (await tx.getAll(...ids.map(id => forceRef(db, u, MARCH_COL, id)))).filter(s => s.exists && s.get('reg') === reg).map(s => ({ ...s.data(), id: s.id })) : [];
  /* what the server knows of its attacks on their way, on their arrivals (#856) */
  const seen = mar.filter(m => m.st === 'go' && m.k === 'at' && idOk(m.due)), arr = new Map();
  if (seen.length) (await tx.getAll(...seen.map(m => db.doc('caDue/' + m.due)))).forEach((s, i) => { if (s.exists) arr.set(seen[i].id, s.get('d')); });
  const holds = (await tx.get(db.collection(HOLD_COL).where('u', '==', u).limit(HOLDS_READ))).docs.map(s => s.data()).filter(H => H.reg === reg);
  for (const H of holds) if (plain(H.sg)) { await siegeBases(tx, ctx, H.sg.o, H.sg.b); await warLoad(tx, ctx, u, H.sg.o); }
  return { mar, arr, holds, wars: wars.filter(W => W.reg === reg).map(W => [W.a, W.d]) };
}

/* before: what it had by then goes, and what it founded since stays (Infinity: all of it). S: its bases, ledger and summary; days:
   what begins the days of the bases that stay ({mo}). → {units, bases: how many of each left, od?: orders called off} */
export function leaveRun(tx, ctx, u, { S, L, before = Infinity, days = () => ({}) }) {
  const { db, reg, parts, now } = ctx, vals = ctx.state.get('cfg').vals, A = ctx.state.get(armyKey(u)) || {};
  /* the wars: judged in one place, by the next run */
  for (const [a, d] of L.wars) {
    const W = warNow(ctx, a, d);
    if (W && W.st === 'war') warKeep(tx, ctx, warDue(W, now, now, e => ctx.add(tx, e), id => ctx.drop(tx, db, id)));
  }
  const all = [...S.bases].map(([id, b]) => ({ ...b, id })).filter(b => b.reg === reg), stay = all.filter(b => fin(b.at) && b.at > before), gone = all.filter(b => !stay.includes(b)), kept = new Set(stay.map(b => b.id));
  const lim = divLimits(vals, all), L0 = divFit(layoutOf(ledgerCounts(S.L.head), A, all), lim), mine = id => kept.has(L0.divs[id].b);
  /* what is on its way or stands in the field. A march handled later in this run finds itself gone */
  for (const m0 of L.mar) {
    const m = ctx.state.get(keyOf(u, m0.id)) || m0;
    if (L0.divs[m.div] && mine(m.div)) continue;
    if (idOk(m.due)) ctx.drop(tx, db, m.due);
    if (m.st === 'go' && m.k === 'at') warnOver(tx, db, warnNow(ctx, u, m0.id, L.arr.get(m0.id)), m0.id, ctx.drop, ctx.run);
    tx.delete(forceRef(db, u, MARCH_COL, m0.id));
    ctx.state.set(keyOf(u, m0.id), { ...m, st: 'gone', due: '', id: m0.id });
  }
  for (const H0 of L.holds) {
    const H = ctx.state.has(holdKey(H0.c)) ? ctx.state.get(holdKey(H0.c)) : H0;
    if (!H || H.u !== u || (fin(H.t) && H.t > before)) continue;
    if (plain(H.sg)) siegeLift(tx, ctx, H, { how: 'left', at: now });
    tx.delete(holdRef(db, reg, H0.c));
    ctx.state.set(holdKey(H0.c), null);
  }
  /* refits and drills under way, and unit orders */
  const back = [], entries = [];
  for (const b of gone) for (const at of [...Object.keys(L0.divs).filter(d => L0.divs[d].b === b.id).map(d => ({ d })), ...(L0.rs[b.id] || []).map((_, i) => ({ b: b.id, i }))])
    for (const x of rfOff(vals, L0, at, now).list) { if (x.r.due) ctx.drop(tx, db, x.r.due); if (Object.keys(x.p).length) back.push({ id: x.r.id, r: x.p, t: now }); }
  for (const id of Object.keys(L0.divs)) if (!mine(id) && drOn(L0.divs[id])) ctx.drop(tx, db, L0.divs[id].dl.due);
  let od = 0;
  for (const b of gone) { const O = ordersFall(tx, ctx, u, b.id, true); od += O.n; entries.push(...O.entries); }
  /* the units: every one that is in no division and no reserve of a base that stays */
  const keep = { ...L0, divs: Object.fromEntries(Object.entries(L0.divs).filter(([id]) => mine(id))), rs: Object.fromEntries(Object.entries(L0.rs).filter(([b]) => kept.has(b))), loose: {} };
  const left = JSON.parse(JSON.stringify(ledgerCounts(S.L.head)));
  for (const s of [...Object.values(keep.divs).flatMap(d => d.s), ...Object.values(keep.rs).flat()]) for (const [mk, c] of Object.entries(s.u)) if (left[s.m]) left[s.m][mk] -= c;
  let units = 0;
  for (const [m, a] of Object.entries(left)) for (const [mk, c] of Object.entries(a)) if (c > 0) { units += c; entries.push({ k: 'desert', m, mk: Number(mk), c }); }
  for (const b of gone) {
    entries.push(...Object.keys(plain(b.bb) ? b.bb : {}).map(k => ({ k: 'bld', x: bldSubject(b.id, k), v: 0 })), { k: 'base', x: b.id, v: 0 });
    tx.delete(forceRef(db, u, 'bas', b.id));
    S.bases.delete(b.id);
  }
  for (let i = 0; i < entries.length; i += SEAL) ledgerSeal(tx, S.L, { reg, parts, o: LEAVE_O, entries: entries.slice(i, i + SEAL), now });
  /* the army record: payments and refunds stay, and lf says what left, for the page of its player should they come back */
  const { v: _v, t: _t, reg: _r, rv, div: _d, rs: _s, bm, mo: _m, ru: _u, al: _a, dlx: _x, ...rest } = A;
  const bm2 = plain(bm) ? Object.fromEntries(Object.entries(bm).filter(([b]) => kept.has(b))) : {};
  const data = { ...rest, ...layoutRecord(keep), ...(stay.length ? { bm: bm2, ...days() } : {}), ...(back.length ? { rfo: [...(Array.isArray(A.rfo) ? A.rfo : []), ...back] } : {}), lf: { t: now, u: units, b: gone.length }, rv: (Number.isInteger(rv) ? rv : 0) + 1 };
  forcesSet(tx, db, u, { reg, parts, data, now });
  ctx.state.set(armyKey(u), { ...data, v: 1, t: now, reg });
  publicSet(tx, db, u, { reg, parts, src: { ...S.kept, bases: [...S.bases].map(([id, x]) => publicBase(id, x)) }, titles: vals[TITLE_CFG], now });
  if (ctx.pw) ctx.pw.add(u);
  return { units, bases: gone.length, ...(od ? { od } : {}) };
}

/* ── it is dissolved ── */
/* best effort, each war on its own: the forces go whatever happens here. → how many wars were ended */
export async function quitForget(db, uid, now = Date.now()) {
  const list = await warsOf({ get: q => q.get() }, db, uid);
  if (!list.length) return 0;
  const parts = await caParts(db), { dueAdd, dueDrop } = await import('./ca-resolver.js');
  let n = 0;
  for (const { a, d, reg } of list) if (caOn(reg, WAR_PART, parts)) try {
    n += await db.runTransaction(async tx => {
      const s = await tx.get(warRef(db, a, d)), W = s.exists ? s.data() : null;
      if (!W || W.st !== 'war') return 0;
      const V = [];
      for (const x of chanWith(W)) { const v = await tx.get(warRef(db, ...x.p)); V.push(v.exists ? v.data() : null); }
      chanEnd(tx, db, W, { how: 'void', reg, parts, at: now, now });
      chanLeave(tx, db, W, V, { reg, parts, at: now, now });
      if (W.due) dueDrop(tx, db, W.due);
      tx.delete(s.ref);
      dueAdd(tx, db, { reg, parts, k: HALT_KIND, at: now, dep: now, u: a === uid ? d : a, d: { p: W.p, w: 'gone', at: now }, now });
      return 1;
    });
  } catch (e) { console.warn('ca-quit forget', reg, String(e && e.message).slice(0, 200)); }
  return n;
}

/* ── it wants to move ── */
/* at war with a computer nation, by its saved record alone (as functions/ca-upkeep.js reads it) */
const npcWarOf = rec => Object.keys(plain(rec.wars) ? rec.wars : {}).find(x => { const at = (k, f) => { const v = plain(rec[k]) ? rec[k][x] : 0, t = f && plain(v) ? v[f] : v; return fin(t) ? t : 0; }; return x.startsWith('npc-') && at('wars', 't') > Math.max(at('peace'), at('surr')); });
/* a nation at war, or with a casus belli open, in region reg: one that is on, or that was given in to and not handed over yet. rec: its
   saved record; since: when its army last left with it, as it slept, before which every war is over (functions/ca-quit.js quitGone).
   → {war: the other nation's name, d} or {casus: the same, d}, or {} */
export async function openWith(tx, db, { uid, reg, rec, since }) {
  const open = f => tx.get(db.collection(CAS_COL).where(f, '==', uid).where('open', '==', true).limit(WARS_READ));
  const [wars, sent, got] = await Promise.all([warsOf(tx, db, uid), open('u'), open('d')]);
  const W = wars.find(x => x.reg === reg && !(since > x.at)), npc = W ? '' : npcWarOf(rec), foe = W ? (W.a === uid ? W.d : W.a) : npc || '';
  if (foe) return { war: String((W && (W.a === uid ? W.dn : W.an)) || (npc && await npcName(npc, reg)) || 'that nation'), d: foe };
  const C = [...sent.docs, ...got.docs].map(s => s.data()).find(c => c.reg === reg && !(since > c.at) && (c.st === 'on' || (c.st === 'gave' && plain(c.g) && c.g.ok !== true)));
  return C ? { casus: String((C.u === uid ? C.dn : C.un) || 'that nation'), d: C.u === uid ? C.d : C.u } : {};
}
/* in the save's transaction, before its writes. reg: the region it leaves; before: its record there. → {code, say, d?: the other
   nation, away?} or null */
export async function moveHeld(tx, db, { uid, reg, before, parts }) {
  if (!reg || !caOn(reg, WAR_PART, parts || await caParts(db))) return null;
  const army = await tx.get(forcesRef(db, uid)), { d, ...open } = await openWith(tx, db, { uid, reg, rec: plain(before) ? before : {}, since: army.exists ? goneAt(army.data()) : 0 });
  if (d) return { ...quitMove(open), d };
  const div = army.exists && army.get('reg') === reg && plain(army.get('div')) ? army.get('div') : {}, away = Object.values(div).filter(x => plain(x) && idOk(x.mr)).length;
  return away ? { ...quitMove({ away }), away } : null;
}
async function npcName(id, reg) { const { npcOf } = await import('./ca-npc-core.js'), x = npcOf(id, reg); return x ? x.name : ''; }

/* ── the scenario ── */
/* a tester's army is taken for one whose nation has faded so far, for a day of the Reach's clock, and its day of morale comes at
   once: each press is one day. st 'active': it is played again. Dormant lasts just long enough for its wars to end, so that what
   the tester founds next stays. → {st, due} or {why, say} */
const TRY_GONE = 600000;
export async function quitTry(tx, db, { uid, reg, parts, st, now, dueAdd, dueDrop }) {
  if (!QUIT_STAGES.includes(st)) return { why: 'fr_scen_stage', say: 'Choose how far your nation has faded.' };
  const [s, bq] = await Promise.all([tx.get(forcesRef(db, uid)), tx.get(forcesRef(db, uid).collection('bas').limit(20))]), A = s.exists ? s.data() : null;
  if (!A || !bq.docs.some(b => b.get('reg') === reg)) return { why: 'fr_scen_base', say: 'You have no military base, so there is no army to fade. Found one first, on the Cities page.' };
  const { v: _v, t: _t, reg: _r, rv, qt: _q, mo, ...keep } = A;
  if (plain(mo) && idOk(mo.due)) dueDrop(tx, db, mo.due);
  const due = dueAdd(tx, db, { reg, parts, k: 'morale', at: now, dep: now, u: uid, now });
  forcesSet(tx, db, uid, { reg, parts, data: { ...keep, mo: { ...(plain(mo) ? mo : { t: now }), nx: now, due }, ...(st === 'active' ? {} : { qt: { s: st, x: now + (st === 'dormant' ? TRY_GONE : regionMs(reg, 864e5)) } }), rv: (Number.isInteger(rv) ? rv : 0) + 1 }, now });
  return { st, due };
}

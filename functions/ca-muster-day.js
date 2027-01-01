/* Muster Day: today's army becomes units (#807; docs/ca-muster.md; ideas 104, 437, 438, 440 and 28 in the private
   design document). The formula is functions/ca-muster.js (#787); this file runs it for every nation.

   When Citadel Ares 1 goes live, the server musters every nation of the real regions, players and quit nations alike
   (computer nations get theirs from functions/ca-npc.js, #810). For each nation, from the army number its last save declared (nations/
   {uid}.army, the one the referee uses today), in one transaction:
     - its units: the formula's tier I units (Bolt-action rifles and Landships, Mk 1), sealed in its army ledger as built
       (kind build, origin muster);
     - its first base, free: a Fort near its capital, on an empty hex (musterSpot, below), at level 1. It is marked mu, so
       it counts neither against the bases the nation may hold nor in the price of its next (ca-base-levels.js), and it
       may be moved once, free, within the first week of the region's own time (caBaseMove, below; mvu). The nation's
       military buildings then move in from its cities, and its level follows them (functions/ca-bld-move.js, #808). A
       nation that holds a base already (a tester in the Forbidden Reach) gets none: its divisions stand at its first base;
     - its divisions: the formula's two, the first its Guard, each with one battalion of each model, Green, at readiness
       grade V and full. Mustered battalions are not held to the slot caps (idea 438): one over battalion.max may give units
       away but takes none (ca-div-core.js), and the two divisions may stand over their base's room the same way;
     - the army record's mark, mu {t, b, u, cv, base?}: a nation that has it is never mustered again, so running the
       muster twice changes nothing.
   The old army fields (nations/{uid}.army and the saved record's) are left untouched: the switch decides which the game
   reads, and turning ca1 back within 48 hours needs them as they were (#778).

   Where it runs:
     - the go-live step of ca1 (functions/ca-golive.js CA_GOLIVE.ca1.steps): a dry run that reads only and says, nation
       by nation, what each would get (caMusterDry in the portal shows the whole report), and the muster itself, which
       writes before ca1's switch turns on (its writes name ca1 on: MUSTER_PARTS). The step stays unready until ca1's
       go-live pull request (1f-18) marks the part ready, so nothing here can muster a real region before then;
     - the Forbidden Reach, at any time, from Admin portal › Forbidden Reach › Muster Day (ops caMusterDry and caMuster):
       every test nation not mustered yet. A tester's nation founded again (the tester tools' reset) loses its forces and
       can be mustered again.

   Where the free base stands (musterSpot). The server knows no map of who owns what (territory() is the game's alone,
   docs/ca-bases.md), so it reads what the saved records hold: each nation's capital (n.loc), its cities, its claims and
   the land it made, the region's free cities and every base already standing. It takes the nearest hex to the capital,
   preferring, in this order:
     own   the nation's own land as the records show it: one of its claims, or within MUSTER_CORE hexes of its capital and
           nearer it than any other capital; empty (no city, free city or base); at least bases.gap from every base;
     near  the same, but closer than the gap to another base (never on one);
     far   any empty land hex within MUSTER_FAR of the capital that is no other nation's claim or core, at least the gap
           from every base;
     any   any empty land hex within MUSTER_FAR, not on a base.
   The nations of a region are taken oldest first, so the oldest nation has the first pick, and each base found is kept
   apart from the next. A nation with no capital on the map gets no base: its units wait, loose, for its first base. The
   gold deposits, rivers, wonder sites and gold towns are the game's alone: a base that lands on one can be moved free. */
import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { defaultDb, frDb } from './db.js';
import { CA_REG, caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet, caCfgPeek } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_PUBLIC, TITLE_CFG, forcesGate, forcesRef, forcesSet, publicKeep, publicRef, publicSet } from './ca-forces.js';
import { powerOf } from './ca-power.js';
import { designsOf } from './ca-designs.js';
import { publicBase } from './ca-base-levels.js';
import { BASE_REG, BASE_KIND_COL, BASE_WORDS, BASE_CFG, baseName, baseSpotProblem, hexDistIn, madeLand, regionGrid, regionLand } from './ca-bases.js';
import { MUSTER_KEYS, brigadesOf, musterCfg, musterOf } from './ca-muster.js';
import { rdModsOf } from './ca-ready-mods.js';
import { rdMax } from './ca-ready-core.js';
import { BLD_TOP } from './ca-bld-core.js';
import { movedIn, movedOf } from './ca-move-core.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import DATA from './civic-data.json' with { type: 'json' };

export const MUSTER_PART = 'ca1';
/* the muster's writes name ca1 on: they run before its switch does (the go-live step), or in the Reach, where it is on */
export const MUSTER_PARTS = Object.freeze({ [MUSTER_PART]: true });
/* the core a capital holds, as the server reckons it: hexes this near, and nearer it than any other capital */
export const MUSTER_CORE = 2;
/* how far from its capital the free base may stand at most */
export const MUSTER_FAR = 20;
/* the free move: once, within this many days of the region's own time from the muster */
export const MUSTER_MOVE_DAYS = 7;
/* the kind of the free base, by the first word of its name: the server has no ground to choose by (ca-bases.js) */
export const MUSTER_KIND = 'fort';
/* the ledger's origin for everything the muster seals */
export const MUSTER_O = 'muster';
/* the player's op (civic, ca1): the free move of Muster Day's base */
export const MUSTER_MOVE_OP = 'caBaseMove';
export const MUSTER_OPS = Object.freeze([MUSTER_MOVE_OP]);
export const isMusterOp = op => MUSTER_OPS.includes(op);
/* the portal's ops (functions/admin.js, admins only): the report anywhere, the muster in the Reach alone */
export const MUSTER_ADMIN_OPS = Object.freeze(['caMusterDry', 'caMuster']);
/* where the portal's report reads: the Reach, or the real regions (what the go-live step would do) */
export const MUSTER_WHERE = Object.freeze({ reach: 'The Forbidden Reach', world: 'The real regions' });
/* the nations each lane of the run takes at a time: one lane a region, so a region's bases are found one after another */
const LANES = 6;
const SPOT_HOW = Object.freeze(['own', 'near', 'far', 'any']);
/* why the free move is refused, by its code */
export const MUSTER_WHY = Object.freeze({
  ca_mv_bad: 'That is not a base and a hex.',
  ca_mv_nation: 'Found your nation first.',
  ca_mv_none: 'No such base of yours.',
  ca_mv_not: 'Only the base Muster Day gave may be moved.',
  ca_mv_done: 'That base has been moved already.',
  ca_mv_late: 'The week for moving that base free is over.',
  ca_mv_same: 'That base stands there already.',
  ca_mv_siege: 'That base is under siege. It cannot be moved now.',
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const sha = s => createHash('sha256').update(s).digest('hex');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_mv_bad' ? 'invalid-argument' : 'failed-precondition', MUSTER_WHY[code] || 'That cannot be done.', { code, ...extra });
const BASE_WHY_MOVE = Object.freeze({ ca_base_map: 'That hex is not on this region’s map.', ca_base_sea: 'A base must stand on land.', ca_base_free: 'A free city stands on that hex.',
  ca_base_taken: 'A base already stands on that hex.', ca_base_near: 'That is too close to another base.' });

/* ── the rules, pure ── */

/* the shared half of a nation's saved record, from its nations/ document (as functions/ca-bases.js savedOf) */
export function savedOf(snap) {
  try { const t = snap && snap.exists !== false ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return plain(n) ? n : {}; } catch { return {}; }
}
/* the capital's hex: n.loc {r, c} as the game reads it (cellOf), else the record's first city; -1 when it has none */
export function capOf(rec, cols, rows) {
  const l = plain(rec) && plain(rec.loc) ? rec.loc : null;
  if (l && Number.isInteger(l.r) && Number.isInteger(l.c) && l.r >= 0 && l.r < rows && l.c >= 0 && l.c < cols) return l.r * cols + l.c;
  const c = plain(rec) && Array.isArray(rec.cities) && rec.cities[0] ? rec.cities[0].c : -1;
  return Number.isInteger(c) && c >= 0 && c < cols * rows ? c : -1;
}
/* the hexes a record names: its cities' and its claims' */
export const citiesOf = rec => (plain(rec) && Array.isArray(rec.cities) ? rec.cities : []).map(x => x && x.c).filter(c => Number.isInteger(c) && c >= 0);
export const claimsOf = rec => (plain(rec) && Array.isArray(rec.claims) ? rec.claims : []).map(x => x && x.c).filter(c => Number.isInteger(c) && c >= 0);

/* where Muster Day's free base stands (above). cap: the capital; land: the region's (1 land); made: the hexes the nation
   made into land; taken: hexes with a city or a free city; mine: the nation's claims; caps: the other capitals; theirs:
   the other nations' claims; bases: every base standing, [{hex}]; gap: bases.gap. → {c, how} or {c: -1, how: 'none'} */
export function musterSpot({ cap, cols, rows, land, made, taken, mine, caps, theirs, bases, gap }) {
  const N = cols * rows;
  if (!Number.isInteger(cap) || cap < 0 || cap >= N || !land || land.length !== N) return { c: -1, how: 'none' };
  const M = made || new Set(), T = taken || new Set(), O = mine || new Set(), X = theirs || new Set(), C = (caps || []).filter(c => Number.isInteger(c) && c !== cap);
  const B = (bases || []).map(b => b && b.hex).filter(Number.isInteger), G = fin(gap) && gap > 0 ? gap : 0;
  const cand = [];
  for (let c = 0; c < N; c++) {
    if (c === cap || T.has(c) || (!land[c] && !M.has(c))) continue;
    const d = hexDistIn(c, cap, cols);
    if (d <= MUSTER_FAR) cand.push([d, c]);
  }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const nearest = (c, list) => list.reduce((m, h) => Math.min(m, hexDistIn(c, h, cols)), Infinity);
  const facts = cand.map(([d, c]) => {
    const o = nearest(c, C), b = nearest(c, B);
    return { c, d, b, own: O.has(c) || (d <= MUSTER_CORE && d < o), theirs: X.has(c) || (o <= MUSTER_CORE && o <= d) };
  });
  const pick = (how, ok) => { const f = facts.find(ok); return f ? { c: f.c, how } : null; };
  return pick('own', f => f.own && f.b >= G) || pick('near', f => f.own && f.b > 0) || pick('far', f => !f.theirs && f.b >= G) || pick('any', f => f.b > 0) || { c: -1, how: 'none' };
}

/* the free base's word: the same for a nation every time, drawn from its id */
export const musterWord = uid => BASE_WORDS[parseInt(sha(String(uid)).slice(0, 8), 16) % BASE_WORDS.length];

/* what a nation is mustered into, from its army number and saved record: the formula's answer (musterOf), and the
   readiness each division starts with (grade muster.grade, full: rdMax with the nation's Army Reserve and "+3 bonus") */
export function musterPlanOf(army, rec, vals, now = Date.now()) {
  const mods = rdModsOf(rec, now), M = musterOf(brigadesOf(army), musterCfg(k => vals[k]).cfg, { reserve: mods.reserve, rapid: mods.rapid });
  const p = rdMax(vals, M.grade, mods);
  return { M, rd: { gr: M.grade, p: Math.max(0, Math.round(fin(p) ? p : 0)) } };
}

/* the army record and the ledger entries for one nation's muster. army: its record as it is (kept: a tester's earlier
   divisions and reserves); M, rd: musterPlanOf's; home: the base its divisions stand at ('' for none); base: the new
   free base's id, or ''; ids: the two divisions' ids; now; cv: the config's version. → {data, entries} */
export function musterRecord({ army, M, rd, home, base, ids, now, cv }) {
  const A = plain(army) ? army : {}, div = plain(A.div) ? { ...A.div } : {};
  const { v: _v, t: _t, reg: _r, ...keep } = A;
  const rv = Number.isInteger(A.rv) ? A.rv : 0, top = Object.values(div).reduce((m, d) => Math.max(m, plain(d) && Number.isInteger(d.n) ? d.n : 0), 0);
  const entries = Object.entries(M.mix).filter(([, c]) => c > 0).map(([m, c]) => ({ k: 'build', m, mk: 1, c }));
  if (base) entries.push({ k: 'base', x: base, v: 1 });
  if (home) M.divisions.forEach((D, i) => {
    const id = ids[i];
    div[id] = { b: home, n: top + i + 1, at: now, ...(D.guard ? { g: true } : {}), rd: { gr: rd.gr, p: rd.p, t: now },
      s: Object.entries(D.units).map(([m, c]) => ({ m, x: M.exp, pk: c, u: { 1: c }, wc: 0 })) };
    entries.push({ k: 'div', x: id, v: 'form' }, { k: 'ready', x: id, v: rd.gr });
  });
  const mu = { t: now, b: M.brigades, u: M.units, cv, ...(base ? { base } : {}), ...(home ? {} : { loose: true }) };
  return { data: { ...keep, div, rs: plain(A.rs) ? A.rs : {}, rv: rv + 1, mu }, entries };
}

/* one line of the report for a nation */
function rowOf(uid, name, M, spot, have, already, note) {
  return { uid, name, b: M ? M.brigades : 0, units: M ? M.units : 0, mix: M ? M.mix : {}, divs: M ? M.divisions.map(D => D.count) : [],
    base: have ? { have } : spot && spot.c >= 0 ? { c: spot.c, how: spot.how } : null, ...(already ? { already: true } : {}), ...(note ? { note } : {}) };
}

/* ── one region ── */

/* everything the region's muster reads, at once: its nations (records and army numbers), free cities, the bases standing
   (every nation's public summary) and each nation's army record (whether it is mustered) */
async function regionRead(db, reg) {
  const [nq, fq, pq] = await Promise.all([
    db.collection('nations').where('reg', '==', reg).select('reg', 'army', 'name', 'j', 'z').get(),
    db.collection('freeCities').where('reg', '==', reg).select('c', 'st').get(),
    db.collection(CA_PUBLIC).where('reg', '==', reg).get(),
  ]);
  const ids = nq.docs.map(d => d.id).filter(uidOk), forces = [];
  for (let i = 0; i < ids.length; i += 100) forces.push(...await db.getAll(...ids.slice(i, i + 100).map(u => forcesRef(db, u)), { fieldMask: ['mu', 'mb'] }));
  const mu = new Map(forces.map(s => [s.id, s.exists && plain(s.get('mu'))])), mb = new Map(forces.map(s => [s.id, s.exists && movedIn({ mb: s.get('mb') }, reg)]));
  const pub = new Map(pq.docs.map(s => [s.id, Array.isArray(s.get('bases')) ? s.get('bases') : []]));
  const free = new Set(fq.docs.filter(s => s.get('st') === 'free').map(s => s.get('c')).filter(Number.isInteger));
  const nations = nq.docs.filter(d => uidOk(d.id)).map(d => {
    const rec = savedOf(d);
    return { uid: d.id, name: text(d.get('name'), 80) || text(rec.name, 80), army: d.get('army'), rec, founded: fin(rec.founded) ? rec.founded : 0, mustered: !!mu.get(d.id), moved: !!mb.get(d.id) };
  }).sort((a, b) => a.founded - b.founded || (a.uid < b.uid ? -1 : 1));
  return { nations, pub, free };
}

/* the region's muster worked out, without writing: one row a nation, oldest first, each with the spot its base would
   take (every spot kept apart from the ones before it). vals: the config's values */
export async function musterRegionPlan(db, reg, vals, now = Date.now()) {
  const grid = regionGrid(reg), land = regionLand(reg), gap = vals[BASE_CFG.gap];
  const { nations, pub, free } = await regionRead(db, reg);
  const bases = [...pub.values()].flat().filter(b => b && Number.isInteger(b.hex)).map(b => ({ hex: b.hex }));
  const caps = grid ? nations.map(n => capOf(n.rec, grid.cols, grid.rows)).filter(c => c >= 0) : [];
  const taken = new Set([...free, ...nations.flatMap(n => citiesOf(n.rec))]);
  const claims = new Map(nations.map(n => [n.uid, new Set(claimsOf(n.rec))]));
  const rows = [];
  for (const n of nations) {
    /* the military buildings that would move to its base (#808): {base key: level}, waiting in its cities while it has none */
    const B = n.moved ? {} : movedOf(n.rec), put = (row, at) => rows.push(Object.keys(B).length ? { ...row, bld: B, ...(at ? {} : { wait: true }) } : row);
    const mine = (pub.get(n.uid) || []).filter(b => b && Number.isInteger(b.hex));
    let M = null;
    try { ({ M } = musterPlanOf(n.army, n.rec, vals, now)); } catch (e) { rows.push(rowOf(n.uid, n.name, null, null, '', n.mustered, text(String(e && e.message || e), 200))); continue; }
    if (n.mustered) { put(rowOf(n.uid, n.name, M, null, mine[0] ? mine[0].id : '', true, 'mustered already'), mine.length); continue; }
    if (mine.length) { put(rowOf(n.uid, n.name, M, null, mine[0].id, false, ''), true); continue; }
    const cap = grid ? capOf(n.rec, grid.cols, grid.rows) : -1;
    const theirs = new Set();
    for (const [u, s] of claims) if (u !== n.uid) for (const c of s) theirs.add(c);
    const spot = cap < 0 || !grid || !land ? { c: -1, how: 'none' } : musterSpot({ cap, cols: grid.cols, rows: grid.rows, land, made: madeLand(n.rec), taken,
      mine: claims.get(n.uid), caps, theirs, bases, gap });
    if (spot.c >= 0) bases.push({ hex: spot.c });
    put(rowOf(n.uid, n.name, M, spot, '', false, spot.c < 0 ? (cap < 0 ? 'not on the map: its units wait for its first base' : 'no hex for a base: its units wait for its first base') : ''), spot.c >= 0);
  }
  return rows;
}

/* one nation mustered, in one transaction (above). row: its line of the plan (the base's spot). → {uid, …} */
export async function musterNation(db, uid, { reg, row, vals, cv, now = Date.now() }) {
  const parts = MUSTER_PARTS;
  forcesGate(reg, parts);
  /* fetched when first needed: the resolver's modules import this one's */
  const [{ dueAdd }, { moraleBegin }] = await Promise.all([import('./ca-resolver.js'), import('./ca-upkeep.js')]);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const lockRef = db.doc(BASE_REG + '/' + reg);
    const [[nat], armySnap, mine, pubSnap, lock] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: ['reg', 'army', 'j', 'z'] }), tx.get(forcesRef(db, uid)),
      tx.get(db.collection(`caForces/${uid}/${BASE_KIND_COL}`)), tx.get(publicRef(db, uid)), tx.get(lockRef)]);
    if (!nat.exists || nat.get('reg') !== reg) return { uid, gone: true };
    const army = armySnap.exists ? armySnap.data() : {};
    if (plain(army.mu)) return { uid, already: true };
    const rec = savedOf(nat), { M, rd } = musterPlanOf(nat.get('army'), rec, vals, now);
    const own = mine.docs.map(s => ({ id: s.id, ...s.data() })).filter(b => b.reg === reg).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
    const spot = !own.length && row && row.base && Number.isInteger(row.base.c) && row.base.c >= 0 ? row.base : null;
    let base = '', home = own.length ? own[0].id : '', made = null;
    if (spot) {
      base = db.collection(BASE_REG).doc().id; home = base;
      const w = musterWord(uid);
      made = { c: spot.c, k: MUSTER_KIND, w, nm: baseName(MUSTER_KIND, w), lv: 1, at: now, p: {}, n: 0, cv, mu: true, mvu: now + regionMs(reg, MUSTER_MOVE_DAYS * 864e5) };
      forcesSet(tx, db, uid, { reg, parts, kind: BASE_KIND_COL, id: base, data: made, now });
    }
    const ids = [0, 1].map(() => db.collection('caForces').doc().id);
    const { data, entries } = musterRecord({ army, M, rd, home, base, ids, now, cv });
    /* with a base, the days of its morale begin (#804) */
    forcesSet(tx, db, uid, { reg, parts, data: home ? { ...data, ...moraleBegin(tx, db, { uid, reg, parts, army, now, dueAdd }) } : data, now });
    ledgerSeal(tx, L, { reg, parts, o: MUSTER_O, entries, now });
    /* its Military Power title from this day on (#839), with its base in the summary: L.head is the ledger just sealed */
    const P = powerOf({ L, army: data, designs: designsOf({}, Object.keys(L.head.u)) }, nat.get('army'), vals), kept = publicKeep(pubSnap);
    if (made || P) publicSet(tx, db, uid, { reg, parts, src: { ...kept, ...(P ? { power: P.power } : {}), bases: own.map(b => publicBase(b.id, b)).concat(made ? publicBase(base, made) : []) }, titles: vals[TITLE_CFG], now });
    if (made) {
      tx.set(lockRef, { n: (lock.exists && Number(lock.get('n')) || 0) + 1, t: now });
    }
    return { uid, b: M.brigades, units: M.units, divs: home ? M.divisions.length : 0, ...(base ? { base, c: made.c, how: spot.how } : {}), ...(home ? {} : { loose: true }) };
  });
}

/* ── many regions: the dry run and the run ── */

/* the config's values the muster needs, all set: the formula's, readiness's and the base gap. → {cfg, missing} */
/* the numbers the muster needs, and those with no value yet. read: read only (the dry runs: caCfgPeek), else loaded as
   every op loads them (caCfgLoad, which writes the new version once after a deploy that changed the file) */
export async function musterCfgLoad({ read = false } = {}) {
  const cfg = await (read ? caCfgPeek() : caCfgLoad()), missing = [];
  for (const k of [...MUSTER_KEYS, BASE_CFG.gap, 'ready.extra']) { try { caCfgGet(cfg, k); } catch { missing.push(k); } }
  return { cfg, missing };
}
/* the real regions, and the Reach */
export const musterRegions = where => where === 'reach' ? [CA_REG] : (DATA.regions || []).map(R => R.id);
async function lanes(items, n, f) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await f(items[k], k); } }));
}
/* what the muster would do in the regions, nation by nation, and its totals. Reads only */
export async function musterDry(db, { where = 'world', now = Date.now() } = {}) {
  const { cfg, missing } = await musterCfgLoad({ read: true });
  const regs = musterRegions(where), out = { at: now, where, regions: {}, rows: [], missing, totals: null };
  if (missing.length) return { ...out, totals: totalsOf([]) };
  await lanes(regs, LANES, async reg => { const rows = await musterRegionPlan(db, reg, cfg.vals, now); out.regions[reg] = rows.length; for (const r of rows) out.rows.push({ reg, ...r }); });
  out.rows.sort((a, b) => (a.reg < b.reg ? -1 : a.reg > b.reg ? 1 : 0));
  out.totals = totalsOf(out.rows);
  out.digest = musterDigest(out);
  return out;
}
/* the military buildings in the totals (#808): n nations that move some, k how many of each, lv the level a new base would
   stand at, wait the nations that keep theirs until they found a base, late those mustered before their buildings could move */
function bldTotal(t, r) {
  if (r.wait) { t.wait++; return; }
  t.n++;
  if (r.already) t.late++;
  for (const k of Object.keys(r.bld)) t.k[k] = (t.k[k] || 0) + 1;
  if (r.base && r.base.c >= 0) { const lv = Math.min(BLD_TOP, Math.max(...Object.values(r.bld))); t.lv[lv] = (t.lv[lv] || 0) + 1; }
}
export function totalsOf(rows) {
  const t = { nations: rows.length, todo: 0, already: 0, units: 0, mix: {}, divisions: 0, bases: 0, how: Object.fromEntries(SPOT_HOW.map(h => [h, 0])), have: 0, loose: 0, problems: 0, bld: { n: 0, k: {}, lv: {}, wait: 0, late: 0 } };
  for (const r of rows) {
    if (r.bld) bldTotal(t.bld, r);
    if (r.already) { t.already++; continue; }
    if (!r.units) { t.problems++; continue; }
    t.todo++; t.units += r.units;
    for (const [m, c] of Object.entries(r.mix || {})) t.mix[m] = (t.mix[m] || 0) + c;
    if (r.base && r.base.have) { t.have++; t.divisions += r.divs.length; }
    else if (r.base && has(t.how, r.base.how)) { t.bases++; t.how[r.base.how]++; t.divisions += r.divs.length; }
    else t.loose++;
  }
  return t;
}
/* what a confirmation must match: the nations, which are mustered already, where each base would stand, and whose buildings
   are still to move */
export const musterDigest = D => sha(JSON.stringify(D.rows.map(r => [r.reg, r.uid, !!r.already, r.base ? r.base.c ?? r.base.have : '', !!(r.already && r.bld && !r.wait)]))).slice(0, 16);
/* the report's totals in words, as the go-live step's dry run lists them (at most 20 lines) */
export function musterLines(D) {
  const t = D.totals, out = [];
  if (D.missing && D.missing.length) return [`These numbers are not set yet: ${D.missing.join(', ')}.`];
  out.push(`${t.todo} nation${t.todo === 1 ? '' : 's'} would be mustered: ${t.units} tier I units (${Object.entries(t.mix).map(([m, c]) => `${c} ${m}`).join(', ') || 'none'}) in ${t.divisions} divisions.`);
  out.push(`${t.bases} free base${t.bases === 1 ? '' : 's'}: ${SPOT_HOW.map(h => `${t.how[h]} ${h}`).join(', ')}.`);
  if (t.have) out.push(`${t.have} nation${t.have === 1 ? ' holds' : 's hold'} a base already: ${t.have === 1 ? 'its' : 'their'} divisions stand there.`);
  if (t.loose) out.push(`${t.loose} nation${t.loose === 1 ? ' has' : 's have'} no hex for a base: ${t.loose === 1 ? 'its' : 'their'} units wait for ${t.loose === 1 ? 'its' : 'their'} first.`);
  if (t.already) out.push(`${t.already} nation${t.already === 1 ? ' is' : 's are'} mustered already and left as ${t.already === 1 ? 'it is' : 'they are'}.`);
  if (t.problems) out.push(`${t.problems} nation${t.problems === 1 ? '' : 's'} could not be worked out: see the per-nation report.`);
  out.push('Computer nations get theirs in a step of their own. The old army fields are left as they are.');
  return out;
}
/* the muster itself, in the regions: every nation not mustered yet, a lane a region. The real regions only when the
   go-live step asks (live: true); everything else musters the Reach alone. → {n, already, loose, failed, at} */
export async function musterRun(db, { where = 'world', live = false, now = Date.now() } = {}) {
  if (where !== 'reach' && live !== true) throw new HttpsError('failed-precondition', 'The real regions are mustered by ca1’s go-live alone.', { code: 'ca_off' });
  const { cfg, missing } = await musterCfgLoad();
  if (missing.length) throw new HttpsError('failed-precondition', `Muster Day needs these numbers first: ${missing.join(', ')}.`, { code: 'ca_cfg_unset' });
  const out = { n: 0, already: 0, loose: 0, failed: [], at: now };
  await lanes(musterRegions(where), LANES, async reg => {
    const rows = await musterRegionPlan(db, reg, cfg.vals, now);
    for (const row of rows) {
      if (row.already) { out.already++; continue; }
      try { const r = await musterNation(db, row.uid, { reg, row, vals: cfg.vals, cv: cfg.v, now }); if (r.already) out.already++; else if (!r.gone) { out.n++; if (r.loose) out.loose++; } }
      catch (e) { out.failed.push({ reg, uid: row.uid, error: text(String(e && e.message || e), 200) }); }
    }
  });
  return out;
}

/* ca1's go-live step (functions/ca-golive.js CA_GOLIVE.ca1.steps): the world's muster. Its dry run reads only; a run that
   failed half-way is safe to run again, for a nation mustered already is left as it is */
export const MUSTER_STEP = Object.freeze({
  id: 'muster',
  label: 'Muster Day: every nation’s army becomes units',
  dry: async ctx => { const D = await musterDry(ctx.db, { where: 'world', now: ctx.now }); return { ok: !D.missing.length && !D.totals.problems, lines: musterLines(D) }; },
  run: async ctx => {
    const r = await musterRun(ctx.db, { where: 'world', live: true, now: Date.now() });
    if (r.failed.length) throw new Error(`${r.failed.length} nation${r.failed.length === 1 ? '' : 's'} could not be mustered (first: ${r.failed[0].uid}, ${r.failed[0].error})`);
    return { lines: [`${r.n} nation${r.n === 1 ? '' : 's'} mustered${r.loose ? `, ${r.loose} without a base` : ''}; ${r.already} mustered already.`] };
  },
});

/* the portal: the report (anywhere, reads only), and the muster of the Forbidden Reach after a dry run whose digest it
   matches. The Reach's own database; the real world's only for the report */
export async function musterAdmin(actor, data) {
  const d = plain(data) ? data : {};
  if (d.op === 'caMusterDry') {
    const where = has(MUSTER_WHERE, d.where) ? d.where : 'reach';
    return musterDry(where === 'reach' ? frDb() : defaultDb(), { where });
  }
  if (d.op === 'caMuster') {
    const db = frDb(), D = await musterDry(db, { where: 'reach' });
    if (D.missing.length) throw new HttpsError('failed-precondition', `Muster Day needs these numbers first: ${D.missing.join(', ')}.`, { code: 'ca_cfg_unset' });
    if (text(d.digest, 40) !== D.digest) throw new HttpsError('failed-precondition', 'Something changed since the dry run. Run it again and read it before you muster.', { code: 'ca_changed' });
    const r = await musterRun(db, { where: 'reach' });
    /* and their military buildings, those of a nation mustered before too (#808) */
    const { moveRun } = await import('./ca-bld-move.js'), B = await moveRun(db, { where: 'reach' });
    r.failed.push(...B.failed); r.moved = B.n;
    await defaultDb().collection('adminAudit').doc().set({ actor, action: 'ca_muster_reach', target: 'forbidden', name: 'Muster Day in the Forbidden Reach',
      reason: `${r.n} test nation${r.n === 1 ? '' : 's'} mustered, ${r.already} already; the military buildings of ${r.moved} moved to a base${r.failed.length ? `, ${r.failed.length} failed` : ''}`, outcome: r.failed.length ? 'failed' : 'completed', at: FieldValue.serverTimestamp() });
    return r;
  }
  throw new HttpsError('invalid-argument', 'Unknown console request.');
}

/* ── the free move ── */

/* the request, checked before anything is read → {id, c} or throws ca_mv_bad */
export function moveInput(d) {
  const id = d && d.id, c = d && d.c;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(id) || !Number.isInteger(c) || c < 0 || c > 1e7) throw refuse('ca_mv_bad');
  return { id, c };
}
/* whether a base may still be moved free: Muster Day's, not moved, inside its week, and not besieged (#832). → '' or a code of MUSTER_WHY */
export function moveWhy(b, now) {
  if (!plain(b) || b.mu !== true) return 'ca_mv_not';
  if (fin(b.mvd)) return 'ca_mv_done';
  if (!fin(b.mvu) || now > b.mvu) return 'ca_mv_late';
  if (plain(b.sg)) return 'ca_mv_siege';
  return '';
}
/* civic({op: 'caBaseMove', id, c}): Muster Day's base moved to hex c, free, once, within its week. The place is checked as
   a founding's is (functions/ca-bases.js baseSpotProblem: the map, land, free cities, the gap from every other base); the
   rest (whose land, gold deposits, rivers, wonder sites) is the game's. Its divisions and buildings move with it */
export async function caBaseMoveOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { id, c } = moveInput(d);
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_mv_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const grid = regionGrid(reg), land = regionLand(reg);
  if (!grid || !land || c >= grid.cols * grid.rows) throw new HttpsError('failed-precondition', BASE_WHY_MOVE.ca_base_map, { code: 'ca_base_map' });
  const cfg = await caCfgLoad(), gap = caCfgGet(cfg, BASE_CFG.gap);
  return db.runTransaction(async tx => {
    const lockRef = db.doc(BASE_REG + '/' + reg), ref = db.doc(`caForces/${uid}/${BASE_KIND_COL}/${id}`);
    const [[nat], bs, mine, lock, fc] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: ['reg', 'j', 'z'] }), tx.get(ref),
      tx.get(db.collection(`caForces/${uid}/${BASE_KIND_COL}`)), tx.get(lockRef), tx.get(db.doc(`freeCities/${reg}_${c}`))]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_mv_nation');
    if (!bs.exists || bs.get('reg') !== reg) throw refuse('ca_mv_none');
    const b = bs.data(), why = moveWhy(b, now);
    if (why) throw refuse(why);
    if (b.c === c) throw refuse('ca_mv_same');
    const pub = await tx.get(db.collection(CA_PUBLIC).where('reg', '==', reg)), pubMine = pub.docs.find(s => s.id === uid);
    const own = mine.docs.map(s => ({ id: s.id, ...s.data() })).filter(x => x.reg === reg);
    const all = own.filter(x => x.id !== id).map(x => ({ hex: x.c }));
    for (const s of pub.docs) if (s.id !== uid) for (const x of Array.isArray(s.get('bases')) ? s.get('bases') : []) all.push(x);
    const spot = baseSpotProblem({ c, cols: grid.cols, rows: grid.rows, land, made: madeLand(savedOf(nat)), free: fc.exists ? fc.get('st') : '', bases: all, gap });
    if (spot) throw new HttpsError('failed-precondition', BASE_WHY_MOVE[spot] || 'That hex cannot take the base.', { code: spot });
    const { v: _v, t: _t, ...keep } = b, moved = { ...keep, c, mvd: now, mvf: b.c };
    forcesSet(tx, db, uid, { reg, parts, kind: BASE_KIND_COL, id, data: moved, now });
    publicSet(tx, db, uid, { reg, parts, src: { ...publicKeep(pubMine), bases: own.map(x => publicBase(x.id, x.id === id ? moved : x)) }, titles: cfg.vals[TITLE_CFG], now });
    tx.set(lockRef, { n: (lock.exists && Number(lock.get('n')) || 0) + 1, t: now });
    return { ok: true, base: { id, ...moved } };
  });
}

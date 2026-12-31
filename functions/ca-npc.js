/* Computer nations' armies, kept (#810; docs/ca-npc-armies.md; the rules: functions/ca-npc-core.js).

   A computer nation's army lives where a player's does, written by the same writers, so every rule that reads an army (a
   battle, a siege, the odds, a base's gap, the titles) reads theirs with nothing of its own:
     caForces/{npc}            its army record: divisions, reserves and np, its mark: {t: when it was mustered, r: its last turn,
                               tr: its tier, u: its roster's units, bl?: since when it is a base short}
     caForces/{npc}/bas, /des  its bases, and its designs from tier II
     caLedger/{npc}            its ledger: every unit built (origin npc), lost in battle, or given up for a newer one (disband)
     caPublic/{npc}            its summary: its bases and its Military Power title, as every nation's
     caNpc/{region}            the region's: {t: when its computer nations were mustered, at: the last turn, due: the next, mt:
                               its median player's tier, ma: when that was counted}. Server only: no rule lets a client in

   A turn (npcTurn) is one transaction a nation. The first one musters it: the whole roster, and its bases on its own land. Each
   one after it, npc.refill.hours of the region's time later, brings in up to npc.refill.share of the roster: units lost come
   back, and then the oldest models make way for its newest. Nothing comes into a base under siege. A base that fell is founded
   again npc.base.days later, one at a time; a nation whose divisions outgrow its bases raises one a level a turn.

   Where a region's turn is taken (npcRegion):
     - the Forbidden Reach's by its own tick (functions/forbidden-tick.js), which musters them the first time it finds no
       caNpc/forbidden, and by its reset, which takes them all away first (npcReseed; functions/fr-reset.js);
     - a real region's by the resolver's tick (functions/ca-tick.js), once ca1 is on, and the first by ca1's go-live step
       (NPC_STEP, functions/ca-golive.js), after Muster Day: a computer nation's tier is held to the players'.
   While ca1 is off every write for a real region is refused (ca_off), as for a player's. */
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_REG } from './ca-gate.js';
import { caCfgLoad, caCfgPeek, caCfgGet } from './ca-config.js';
import { regionMs } from './forbidden.js';
import { ledgerCounts, ledgerForget, ledgerHead, ledgerLoad, ledgerRef, ledgerSeal } from './ca-ledger.js';
import { CA_PUBLIC, HOLD_COL, TITLE_CFG, forcesForget, forcesGate, forcesRef, forcesSet, publicKeep, publicRef, publicSet } from './ca-forces.js';
import { DIV_CAT, divLimits } from './ca-divisions.js';
import { layoutOf, layoutRecord } from './ca-div-core.js';
import { designWrite, designsOf } from './ca-designs.js';
import { powerOf } from './ca-power.js';
import { publicBase } from './ca-base-levels.js';
import { BASE_KIND_COL, BASE_REG, BASE_WORDS, baseName, regionGrid } from './ca-bases.js';
import { MUSTER_KIND, MUSTER_PARTS, capOf, citiesOf, claimsOf, musterRegions, musterWord, savedOf } from './ca-muster-day.js';
import { npcFallsOf, npcFallsRef } from './npc-falls.js';
import { NPC_CFG, NPC_KEYS, medianTier, npcArmy, npcGround, npcGrow, npcRoster, npcSpot, npcsOf } from './ca-npc-core.js';

export const NPC_COL = 'caNpc';
/* the ledger's origin for everything a computer nation's turn seals */
export const NPC_O = 'npc';
/* the regions one tick takes a turn of at most, the most due first */
export const NPC_TICK_MAX = 4;
/* how often a real region's median player is counted again */
const MEDIAN_MS = 864e5, SEAL = 100;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const text = (v, max = 200) => String(v ?? '').slice(0, max);
const stateRef = (db, reg) => db.doc(NPC_COL + '/' + reg);

/* the config, and the numbers a computer nation's army needs that have no value yet */
async function cfgOf({ read = false, conf = null } = {}) {
  const cfg = conf || await (read ? caCfgPeek() : caCfgLoad()), missing = [];
  for (const k of NPC_KEYS) { try { caCfgGet(cfg, k); } catch { missing.push(k); } }
  return { cfg, missing };
}

/* the region's median player's tier: each player's highest, of the units its ledger holds */
export async function playersTier(db, reg) {
  const q = await db.collection('nations').where('reg', '==', reg).select().get(), ids = q.docs.map(s => s.id), tiers = [];
  for (let i = 0; i < ids.length; i += 100) for (const s of await db.getAll(...ids.slice(i, i + 100).map(u => ledgerRef(db, u))))
    tiers.push(Math.max(1, ...Object.keys(ledgerCounts(ledgerHead(s.exists ? s.data() : null))).map(m => (DIV_CAT[m] ? DIV_CAT[m].tier : 1))));
  return medianTier(tiers);
}
/* what shuts a hex to a computer nation's new base: the land players claimed, took or live on, the region's free cities and the
   hexes divisions hold in the field; and the players' capitals */
export async function npcShut(db, reg) {
  const grid = regionGrid(reg), [nq, fq, hq] = await Promise.all([db.collection('nations').where('reg', '==', reg).select('j', 'z').get(),
    db.collection('freeCities').where('reg', '==', reg).select('c', 'st').get(), db.collection(HOLD_COL).where('reg', '==', reg).select('c').get()]);
  const shut = new Set([...fq.docs.filter(s => s.get('st') === 'free'), ...hq.docs].map(s => s.get('c')).filter(Number.isInteger)), caps = [];
  for (const s of nq.docs) {
    const rec = savedOf(s), cap = capOf(rec, grid.cols, grid.rows);
    if (cap >= 0) caps.push(cap);
    for (const c of [...citiesOf(rec), ...claimsOf(rec), ...(Array.isArray(rec.conq) ? rec.conq : []).filter(e => plain(e) && !e.n).map(e => e.c)]) if (Number.isInteger(c)) shut.add(c);
  }
  return { shut, caps };
}

/* one nation's turn, in one transaction (above). S: npcShut's, asked for only when it may found a base; since, median: npcTier's.
   → {id, muster?, u: units in, gone: units given up, divs, bases, tier} or {id, already: true} when its last turn is not over */
export async function npcTurn(db, x, { reg, parts, cfg, since, median, shutOf, now = Date.now() }) {
  forcesGate(reg, parts);
  const { vals } = cfg, id = x.id, R = npcRoster(x, now, { vals, reach: reg === CA_REG, since, median }), every = regionMs(reg, vals[NPC_CFG.hours] * 36e5), grid = regionGrid(reg), ground = npcGround(id);
  const turn = S => db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [id])).get(id), lockRef = db.doc(BASE_REG + '/' + reg);
    const [as, bq, ds, pub] = await Promise.all([tx.get(forcesRef(db, id)), tx.get(db.collection(`caForces/${id}/${BASE_KIND_COL}`)), tx.get(db.collection(`caForces/${id}/des`)), tx.get(publicRef(db, id))]);
    const army = as.exists ? as.data() : {}, np = plain(army.np) ? army.np : null;
    if (np && fin(np.r) && now - np.r < every / 2) return { id, already: true };
    const bases = bq.docs.filter(s => s.get('reg') === reg).map(s => ({ id: s.id, ...s.data() })).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1)), entries = [], writes = [];
    /* its bases: all it should have on the day it is mustered; later one it is short of, some days after it was first missed */
    const gap = vals['bases.gap'], short = Math.max(0, R.n - bases.filter(b => b.scn !== true).length), bl = short ? (np && fin(np.bl) ? np.bl : now) : 0;
    const may = !short || !ground || !grid ? 0 : !np ? short : now - bl >= regionMs(reg, vals[NPC_CFG.base] * 864e5) ? 1 : 0;
    /* only a turn that may found one asks what stands in the region, and what is shut there */
    if (may && !S) return { ask: true };
    const [pq, lock] = may ? await Promise.all([tx.get(db.collection(CA_PUBLIC).where('reg', '==', reg)), tx.get(lockRef)]) : [{ docs: [] }, null];
    const stand = pq.docs.filter(s => s.id !== id).flatMap(s => (Array.isArray(s.get('bases')) ? s.get('bases') : [])).concat(bases.map(b => ({ hex: b.c })));
    let founded = 0;
    for (let i = 0; i < may; i++) {
      const c = npcSpot({ ground, cols: grid.cols, shut: S.shut, caps: S.caps, bases: stand, gap, first: !bases.length });
      if (c < 0) break;
      const used = new Set(bases.map(b => b.w)), at = BASE_WORDS.indexOf(musterWord(id)), w = BASE_WORDS.map((_, k) => BASE_WORDS[(at + k * 7) % BASE_WORDS.length]).find(v => !used.has(v)) || BASE_WORDS[at];
      const b = { id: db.collection(BASE_REG).doc().id, c, k: MUSTER_KIND, w, nm: baseName(MUSTER_KIND, w), lv: np ? 1 : R.lv, at: now + i, p: {}, n: bases.length + 1, cv: cfg.v ?? 0 };
      bases.push(b); stand.push({ hex: c }); writes.push(b); entries.push({ k: 'base', x: b.id, v: b.lv }); founded++;
    }
    /* fewer bases than it should have hold its divisions by standing higher: one raised a level a turn, all of them at once on
       the first day */
    const room = () => bases.reduce((t, b) => t + (vals['bases.level.divisions'][b.lv - 1] || 0), 0), top = vals['bases.level.divisions'].length;
    for (let more = np ? 1 : bases.length * top; more > 0 && room() < R.d; more--) {
      const b = bases.filter(y => y.lv < top && !plain(y.sg)).sort((p, q) => p.lv - q.lv)[0];
      if (!b) break;
      b.lv++; if (!writes.includes(b)) writes.push(b);
      const e = entries.find(y => y.k === 'base' && y.x === b.id);
      if (e) e.v = b.lv; else entries.push({ k: 'base', x: b.id, v: b.lv });
    }
    /* its units: the whole roster on the first day, then a few a turn */
    const lim = divLimits(vals, bases), P = vals['ready.points'][R.gr - 1], counts = ledgerCounts(L.head);
    const G = npcGrow(layoutOf(counts, army, bases), { R, lim, budget: np ? Math.max(1, Math.round(R.u * vals[NPC_CFG.share])) : R.u, shut: new Set(bases.filter(b => plain(b.sg)).map(b => b.id)), newId: () => db.collection('caForces').doc().id,
      now, rd: { gr: R.gr, p: P }, tierOf: m => (DIV_CAT[m] ? DIV_CAT[m].tier : 0) });
    if (!np && R.x > 0) for (const d of Object.values(G.L.divs)) for (const s of d.s) s.x = R.x;
    entries.push(...G.gone.map(g => ({ k: 'disband', ...g })), ...G.built.map(b => ({ k: 'build', ...b })), ...G.formed.flatMap(d => [{ k: 'div', x: d, v: 'form' }, { k: 'ready', x: d, v: R.gr }]));
    /* the designs it has no record of yet (a tier I model as drawn needs none), and those its science has raised since */
    const had = new Map(ds.docs.map(s => [s.id, s.data()])), designs = Object.fromEntries(had);
    for (const W of R.want) if (W.tier > 1) {
      const was = had.get(W.m);
      if (was && was.mark >= W.mk) continue;
      const rec = was ? { ...W.rec, mk: { ...(plain(was.mk) ? was.mk : {}), ...W.rec.mk } } : W.rec;
      designWrite(tx, db, id, { reg, parts, rec, now }); designs[W.m] = rec;
    }
    for (const { id: b, reg: _r, v: _v, t: _t, ...data } of writes) forcesSet(tx, db, id, { reg, parts, kind: BASE_KIND_COL, id: b, data, now });
    const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, np: _n, ...keep } = army, rec = layoutRecord(G.L);
    const data = { ...keep, ...rec, rv: (Number.isInteger(rv) ? rv : 0) + 1, np: { t: np && fin(np.t) ? np.t : now, r: now, tr: R.tier, u: R.u, ...(short > founded ? { bl } : {}) } };
    forcesSet(tx, db, id, { reg, parts, data, now });
    for (let i = 0; i < entries.length; i += SEAL) ledgerSeal(tx, L, { reg, parts, o: NPC_O, entries: entries.slice(i, i + SEAL), now });
    /* its summary: its bases, and its title from the army it has now */
    const pw = powerOf({ L, army: data, designs: designsOf(designs, Object.keys(L.head.u)) }, npcArmy(x, now), vals);
    publicSet(tx, db, id, { reg, parts, src: { ...publicKeep(pub), ...(pw ? { power: pw.power } : {}), bases: bases.map(b => publicBase(b.id, b)) }, titles: vals[TITLE_CFG], now });
    if (founded) tx.set(lockRef, { n: (lock.exists && Number(lock.get('n')) || 0) + founded, t: now });
    return { id, ...(np ? {} : { muster: true }), u: G.built.reduce((t, b) => t + b.c, 0), gone: G.gone.reduce((t, b) => t + b.c, 0), divs: Object.keys(G.L.divs).length, bases: bases.length, tier: R.tier };
  });
  const r = await turn(null);
  return r.ask ? turn(await shutOf()) : r;
}

/* every computer nation of a region takes its turn, one after another, so each base keeps its gap from the one before it. A
   nation that fails is named and takes its turn the next time. → {reg, n, muster, units, already, failed: [..], missing?} */
export async function npcRegion(db, reg, { parts, conf, now = Date.now() } = {}) {
  forcesGate(reg, parts);
  const { cfg, missing } = await cfgOf({ conf }), out = { reg, n: 0, muster: 0, units: 0, already: 0, failed: [] };
  if (missing.length) return { ...out, missing };
  const s = await stateRef(db, reg).get(), st = s.exists ? s.data() : {}, since = fin(st.t) ? st.t : now, fresh = fin(st.ma) && now - st.ma < MEDIAN_MS && Number.isInteger(st.mt);
  const median = reg === CA_REG ? 1 : fresh ? st.mt : await playersTier(db, reg);
  let shut = null;
  const shutOf = () => (shut = shut || npcShut(db, reg));
  /* one that fell has no army any more (functions/npc-falls.js) */
  const falls = npcFallsOf(await npcFallsRef(db, reg).get());
  for (const x of npcsOf(reg)) {
    if (falls[x.id]) continue;
    try {
      const r = await npcTurn(db, x, { reg, parts, cfg, since, median, shutOf, now });
      if (r.already) out.already++; else { out.n++; out.units += r.u; if (r.muster) out.muster++; }
    } catch (e) { out.failed.push({ id: x.id, error: text(e && e.message || e) }); }
  }
  await stateRef(db, reg).set({ reg, t: since, at: now, due: now + regionMs(reg, cfg.vals[NPC_CFG.hours] * 36e5), ...(reg === CA_REG ? {} : { mt: median, ma: fresh ? st.ma : now }) });
  return out;
}

/* one tick's turns on one database: the regions whose turn has come, and those whose computer nations were never mustered (a
   region added to the game after the go-live, looked for once a day; the Forbidden Reach, every time). → {status, regions?} */
export async function npcTick(db, { reach = false, parts, conf, now = Date.now(), regions = musterRegions(reach ? 'reach' : 'world') } = {}) {
  const col = db.collection(NPC_COL), due = [];
  if (reach) { const s = await stateRef(db, CA_REG).get(); if (!s.exists || !(s.get('due') > now)) due.push(CA_REG); }
  else {
    due.push(...(await col.where('due', '<=', now).orderBy('due').limit(NPC_TICK_MAX).get()).docs.map(s => s.id).filter(r => regions.includes(r)));
    if (now % 864e5 < 3e5 && due.length < NPC_TICK_MAX) {
      const have = new Set((await col.select().get()).docs.map(s => s.id));
      due.push(...regions.filter(r => !have.has(r)).slice(0, NPC_TICK_MAX - due.length));
    }
  }
  if (!due.length) return { status: 'idle' };
  const out = {};
  for (const reg of due) { try { const { reg: _, ...r } = await npcRegion(db, reg, { parts, conf, now }); out[reg] = r; } catch (e) { out[reg] = { error: text(e && e.message || e) }; } }
  return { status: 'ran', regions: out };
}
/* the tick's report in the function's logs: what failed or could not be done, and the turns taken unless info is off */
export function npcTickLog(r, { log = console, info = true } = {}) {
  if (r.status !== 'ran') return;
  const bad = Object.entries(r.regions).filter(([, x]) => x.error || x.missing || (x.failed && x.failed.length));
  if (bad.length) log.error('Citadel Ares computer nations: turns failed', Object.fromEntries(bad));
  else if (info) log.info('Citadel Ares computer nations', r.regions);
}

/* the Forbidden Reach's computer nations mustered afresh, by its reset: their armies, ledgers and summaries go first */
export async function npcReseed(db, { reg = CA_REG, parts = MUSTER_PARTS, conf, now = Date.now() } = {}) {
  if (reg !== CA_REG) throw new HttpsError('failed-precondition', 'Only the Forbidden Reach’s computer nations are mustered afresh.', { code: 'ca_off' });
  /* taken away eight at a time; the muster after it goes one by one, so that each base keeps its gap from the one before */
  const list = npcsOf(reg);
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const x = list[i++]; await ledgerForget(db, x.id); await forcesForget(db, x.id); } }));
  await stateRef(db, reg).delete();
  return npcRegion(db, reg, { parts, conf, now });
}

/* ── ca1's go-live ── */

/* what the step would do, in the real regions: every computer nation's roster on the first day (tier I: no day has passed), and
   how many have an army already. Reads only */
export async function npcDry(db, { conf, now = Date.now() } = {}) {
  const { cfg, missing } = await cfgOf({ read: true, conf }), out = { missing, n: 0, already: 0, units: 0, mix: {}, divs: 0, bases: 0, none: [] };
  if (missing.length) return out;
  const regs = musterRegions('world'), fell = new Map((await db.getAll(...regs.map(reg => npcFallsRef(db, reg)))).map(s => [s.id, npcFallsOf(s)]));
  const list = regs.flatMap(reg => npcsOf(reg).filter(x => !(fell.get(reg) || {})[x.id])), have = new Set();
  for (let i = 0; i < list.length; i += 100) for (const s of await db.getAll(...list.slice(i, i + 100).map(x => forcesRef(db, x.id)), { fieldMask: ['np'] })) if (s.exists && plain(s.get('np'))) have.add(s.id);
  for (const x of list) {
    if (have.has(x.id)) { out.already++; continue; }
    if (!npcGround(x.id)) out.none.push(x.id);
    const R = npcRoster(x, now, { vals: cfg.vals, since: now, median: 1 });
    out.n++; out.units += R.u; out.divs += R.d; out.bases += R.n;
    for (const w of R.want) out.mix[w.m] = (out.mix[w.m] || 0) + w.c;
  }
  return out;
}
export function npcLines(D) {
  if (D.missing.length) return [`These numbers are not set yet: ${D.missing.join(', ')}.`];
  const out = [`${D.n} computer nation${D.n === 1 ? '' : 's'} would get an army: ${D.units} tier I units (${Object.entries(D.mix).map(([m, c]) => `${c} ${m}`).join(', ') || 'none'}) in ${D.divs} divisions, at up to ${D.bases} bases on their own land.`];
  if (D.already) out.push(`${D.already} ${D.already === 1 ? 'has' : 'have'} one already and ${D.already === 1 ? 'is' : 'are'} left as ${D.already === 1 ? 'it is' : 'they are'}.`);
  if (D.none.length) out.push(`${D.none.length} stand nowhere on the map and would have no base: ${D.none.slice(0, 5).join(', ')}.`);
  out.push('Each keeps every base the gap from the players’, which Muster Day founds first.');
  return out;
}
export const NPC_STEP = Object.freeze({
  id: 'npcs',
  label: 'Computer nations get their armies',
  dry: async ctx => { const D = await npcDry(ctx.db, { now: ctx.now }); return { ok: !D.missing.length, lines: npcLines(D) }; },
  run: async ctx => {
    const regs = musterRegions('world'), out = [];
    let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < regs.length) out.push(await npcRegion(ctx.db, regs[i++], { parts: MUSTER_PARTS, now: Date.now() })); }));
    const failed = out.flatMap(r => r.failed), missing = out.find(r => r.missing), n = out.reduce((t, r) => t + r.muster, 0), had = out.reduce((t, r) => t + r.already + r.n - r.muster, 0);
    if (missing) throw new Error(`these numbers are not set yet: ${missing.missing.join(', ')}`);
    if (failed.length) throw new Error(`${failed.length} computer nation${failed.length === 1 ? '' : 's'} got no army (first: ${failed[0].id}, ${failed[0].error})`);
    return { lines: [`${n} computer nation${n === 1 ? '' : 's'} got an army: ${out.reduce((t, r) => t + r.units, 0)} units${had ? `; ${had} had one already` : ''}.`] };
  },
});

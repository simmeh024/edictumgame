/* A ruin raised again (#832; docs/ca-sieges.md; how a base falls: functions/ca-siege-due.js). A fallen base leaves a ruin in its
   nation's army record (ru, functions/ca-siege-core.js), which its owner alone sees and may raise again:

     civic({op: 'caRebuild', id: the ruin, pay}): a founding (functions/ca-bases.js baseFound) on the ruin's own hex, under its old
       name, as an Outpost, for a share (siege.rebuild) of what a new base would cost the nation now. It counts against the
       nation's bases as any other (Muster Day's stays uncounted), and must keep its distance from bases founded since. No
       starter division comes with it; the divisions at the capital with no base move in, up to its room, and count their
       readiness from then. Refused while another nation's division holds the hex. Whose land the hex is, is the game's to
       check, as at a founding (game/parts/js/2026-12-26-ca-sieges.js).

   Its price is set aside in the saved record first (n.cbe), as a founding's is; a payment pays once, those a ruin took too. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgGet, caCfgLoad } from './ca-config.js';
import { BASE_CFG, BASE_PRICE_RES, BASE_WHY, baseFound, baseSpotProblem, baseUpInput, regionGrid, regionLand } from './ca-bases.js';
import { LEVEL_CFG, publicBase } from './ca-base-levels.js';
import { DUG_READ_MAX, fightCfg, holdRef } from './ca-fight.js';
import { CA_PUBLIC, TITLE_CFG, forcesGate, forcesRef, forcesSet, publicKeep, publicRef, publicSet } from './ca-forces.js';
import { mapBases, mapRead, mapSeal } from './ca-base-map.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { marchHolds, marchNbrs } from './ca-march-core.js';
import { SIEGE_CFG } from './ca-siege-core.js';
import { drOn } from './ca-drill-core.js';
import { siegeBegin, siegeTag } from './ca-siege-hold.js';

export const SIEGE_OP = 'caRebuild';
export const SIEGE_OPS = Object.freeze([SIEGE_OP]);
export const isSiegeOp = op => SIEGE_OPS.includes(op);
/* why it is refused, by its code; a founding's own refusals come as they are (functions/ca-bases.js BASE_WHY) */
export const SIEGE_WHY = Object.freeze({
  ca_ru_none: 'No such ruin of yours.',
  ca_ru_held: 'Another nation’s division holds that hex. Win it back first.',
});
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = code => new HttpsError('failed-precondition', SIEGE_WHY[code], { code });

/* in the caller's transaction: reads, then writes */
export async function ruinRaise(tx, db, { uid, reg, parts, cfg, id, pay, now }) {
  const army = await tx.get(forcesRef(db, uid)), ru = army.exists && army.get('reg') === reg ? army.get('ru') : null;
  const R = plain(ru) && Object.prototype.hasOwnProperty.call(ru, id) && plain(ru[id]) ? ru[id] : null;
  if (!R || !Number.isInteger(R.c)) throw refuse('ca_ru_none');
  const hs = await tx.get(holdRef(db, reg, R.c)), u = hs.exists ? hs.get('u') : '';
  if (uidOk(u) && u !== uid) {
    const there = await tx.get(forcesRef(db, u).collection('mar').where('to', '==', R.c).limit(DUG_READ_MAX));
    if (there.docs.some(s => s.get('reg') === reg && marchHolds(s.data(), R.c))) throw refuse('ca_ru_held');
  }
  return baseFound(tx, db, { uid, reg, parts, cfg, gap: caCfgGet(cfg, BASE_CFG.gap), grid: regionGrid(reg), land: regionLand(reg), c: R.c, k: R.k, w: R.w, pay, now, ruin: { id, mu: R.mu === true } });
}

/* ── the Forbidden Reach's scenario "Besiege and take a base" (functions/fr-scenario.js) ── */
/* how long its siege is, whatever the base's level, in real time; and how far away the base may be */
export const SCENE_MS = 120000, SCENE_FAR = 60;
/* the way over land from hex a to hex b, or null when there is none of SCENE_FAR hexes or fewer */
export function wayTo(a, b, { cols, rows }, land) {
  const from = new Map([[a, -1]]);
  for (let ring = [a], n = 0; ring.length && n <= SCENE_FAR && !from.has(b); n++) {
    const next = [];
    for (const c of ring) for (const x of marchNbrs(c, cols, rows)) if (land[x] && !from.has(x)) { from.set(x, c); next.push(x); }
    ring = next;
  }
  if (a === b || !from.has(b)) return null;
  const h = [];
  for (let x = b; x >= 0; x = from.get(x)) h.push(x);
  return h.reverse();
}
/* in the caller's transaction, its reads first: computer nation x gets an Outpost on hex c, and the first division of nation uid
   that is at its base stands on that hex and besieges it. → {id: the base, nm, c, end, div} or {why, say} */
export async function siegeOfNpc(tx, db, { x, uid, reg, parts, cfg, c, now, dueAdd }) {
  const no = (why, say) => ({ why, say }), grid = regionGrid(reg), land = regionLand(reg), C = fightCfg(cfg.vals);
  if (C.missing.length) return no('fr_scen_cfg', `Battles are not ready here yet: ${C.missing.length} of their numbers ${C.missing.length === 1 ? 'is' : 'are'} not set in the admin portal.`);
  const [army, mine, theirs, pub, map, hs, heads] = await Promise.all([tx.get(forcesRef(db, uid)), tx.get(forcesRef(db, uid).collection('bas')), tx.get(forcesRef(db, x.id).collection('bas')),
    tx.get(publicRef(db, x.id)), mapRead(tx, db, reg), tx.get(holdRef(db, reg, c)), ledgerLoad(tx, db, [x.id])]);
  const A = army.exists ? army.data() : {}, bases = new Map(mine.docs.filter(s => s.get('reg') === reg).map(s => [s.id, s.data()]));
  const fit = d => plain(d) && !d.mr && !drOn(d) && bases.has(d.b) && Array.isArray(d.s) && !d.s.some(s => s && s.rf) && d.s.some(s => s && plain(s.u) && Object.values(s.u).some(n => n > 0));
  const div = Object.keys(plain(A.div) ? A.div : {}).filter(d => fit(A.div[d])).sort((p, q) => A.div[p].n - A.div[q].n)[0];
  if (!div) return no('fr_scen_div', 'You need a division with units at one of your bases first. Found a base: it comes with one.');
  if (theirs.docs.some(s => plain(s.get('sg')))) return no('fr_scen_many', `You besiege a base of ${x.name} already. Wait for its final storm first.`);
  const why = baseSpotProblem({ c, cols: grid.cols, rows: grid.rows, land, made: null, free: '', gap: 1, bases: mapBases(map) }), b = bases.get(A.div[div].b);
  if (why || (hs.exists && plain(hs.get('sg')))) return no(why || 'fr_scen_many', BASE_WHY[why] || 'That hex is besieged already.');
  const h = wayTo(b.c, c, grid, land);
  if (!h) return no('fr_scen_far', `There is no way over land from your base to ${x.name}. Choose another computer nation.`);
  /* the base */
  const id = db.collection(CA_PUBLIC).doc().id, m = db.collection(CA_PUBLIC).doc().id, base = { c, k: 'camp', w: 'Ember', nm: 'Camp Ember', lv: 1, at: now, n: 1, p: {}, cv: cfg.v, scn: true };
  forcesSet(tx, db, x.id, { reg, parts, kind: 'bas', id, data: base, now });
  ledgerSeal(tx, heads.get(x.id), { reg, parts, o: 'scenario', entries: [{ k: 'base', x: id, v: 1 }], now });
  mapSeal(tx, db, reg, map, now);
  publicSet(tx, db, x.id, { reg, parts, src: { ...publicKeep(pub), bases: theirs.docs.map(s => publicBase(s.id, s.data())).concat(publicBase(id, base)) }, titles: cfg.vals[TITLE_CFG], now });
  /* the siege, with its due event; and the division on the hex, its way there behind it: ten seconds a hex */
  const ctx = { db, reg, parts, now, state: new Map([['bases:' + x.id, { bases: new Map([[id, base]]) }]]), add: (w, o) => dueAdd(w, db, { reg, parts, now, ...o }) };
  const sg = siegeBegin(tx, ctx, { u: uid, o: x.id, b: id, c, m, at: now, vals: cfg.vals, ms: SCENE_MS }), at = h.map((_, i) => now - (h.length - 1 - i) * 10000);
  forcesSet(tx, db, uid, { reg, parts, kind: 'mar', id: m, now, data: { div, b: A.div[div].b, h, g: 'o'.repeat(h.length - 1) + 'e', at, dep: at[0], end: now, sp: 1, sea: false, k: 'at', to: c, fo: x.id, pt: 0, cs: false, st: 'in', ar: now, w: true, hd: true, ls: 'base', sg: siegeTag(sg), cv: cfg.v } });
  const { v: _v, t: _t, reg: _r, rv, ...keep } = A;
  forcesSet(tx, db, uid, { reg, parts, data: { ...keep, div: { ...A.div, [div]: { ...A.div[div], mr: m } }, rv: (Number.isInteger(rv) ? rv : 0) + 1 }, now });
  tx.set(holdRef(db, reg, c), { reg, c, u: uid, d: x.id, m, t: now, ps: false, sg });
  return { id, nm: base.nm, c, end: sg.end, div };
}

/* auth is the caller's (a test account's region is the Reach) */
export async function caSiegeOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { id, pay } = baseUpInput(d);
  const reg = await caRegionOf(db, auth);
  if (!reg) throw new HttpsError('failed-precondition', 'Found your nation first.', { code: 'ca_base_nation' });
  const parts = await caParts(db);
  forcesGate(reg, parts);
  if (!regionGrid(reg) || !regionLand(reg)) throw new HttpsError('failed-precondition', 'That hex is not on this region’s map.', { code: 'ca_base_map' });
  const cfg = await caCfgLoad();
  for (const k of [BASE_CFG.gap, ...BASE_PRICE_RES.map(r => BASE_CFG.price[r]), LEVEL_CFG.popFor, SIEGE_CFG.again]) caCfgGet(cfg, k);
  return db.runTransaction(tx => ruinRaise(tx, db, { uid, reg, parts, cfg, id, pay, now }));
}

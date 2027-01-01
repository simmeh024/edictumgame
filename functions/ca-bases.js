/* Military bases (#797; docs/ca-bases.md; ideas 38, 40, 51, 438 and 477 in the private design document).
   A Military Base is a new kind of city. A nation founds it on its own land, from the Cities page or from the map. It
   does not count against the city cap, has no shops or houses, and does not trade, tax or grow. Its name is made by
   kind: Fort or Camp, then a word (Fort Ardent, Camp Marrow). Air Station and Naval Station come with the airstrip and
   the naval base in part 2.

   Where a base may stand:
     - on the nation's own land, on an empty hex: no city, no base, no gold town, no free city;
     - never on a gold deposit, a river or a wonder site;
     - at least bases.gap hexes (3) from every base of the region, foreign ones too.
   The game checks every rule (game/parts/js/2026-12-18-ca-bases.js, cabProblem). The server checks again what it can
   read for itself, in the transaction that founds the base:
     - the hex is on the region's map, and it is land: the map's own land (ca-base-land.json, which tools/build-civic.mjs
       makes from the game's own map generator) or a hex the nation's saved record has reclaimed from the sea or raised as
       an island (n.rec, n.isl, n.isx, which the game counts as land);
     - no free city stands on it (freeCities/{reg}_{c}, written only by the server);
     - no base stands on it, and none is closer than the gap: the server holds every base of the region, so two nations
       founding side by side at the same moment cannot both have the spot.
   Whose land a hex is, and what of a nation's (its cities, its gold towns) stands on it, the game works out from every
   nation's record, wars and claims together (territory()); the server knows no such map (functions/free-cities.js says
   the same of free cities), so those rules, the gold deposits (which move with time), the rivers and the wonder sites
   are the game's alone, as for every city and claim.

   The price (bases.price.*, by the base's number: the first, the second…) is set aside first, as a land deal's payment
   is (functions/land.js): the page takes it from the stock into the nation's saved record (n.cbe {id, r, t}) and saves,
   then asks for the base with that payment's id. The server reads the saved record, and founds the base only when the
   payment there covers the price of the nation's next base and has founded no base before (each base keeps the id of
   the payment that founded it: pay). Then the page lets its payment go; a founding refused gives it back. The base
   keeps what it cost (p).

   The op, through the civic callable: civic({op: 'caBase', c, k, w, pay})
     c the hex, k the kind ('fort' or 'camp'), w the name's word (BASE_WORDS), pay the payment's id (BASE_PAY)
     → {ok: true, base: {id, c, k, w, nm, lv, at, p, n, pay}, starter: {div, units: [{m, mk, c}]}} or refused with a
       code (BASE_WHY).
   It is registered under ca1 in the gate (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the
   Forbidden Reach while Citadel Ares 1 is off.

   In one transaction, the server:
     - reads the nation's ledger head, its saved record (reg, the payment, the land it made), its army record, its designs
       of the models it has units of, its bases, the region's public summaries, the hex's free city and the region's
       founding lock;
     - gives the base its starter division (#820, functions/ca-starter.js): written in the army record, caForces/{uid};
     - seals the founding in the ledger: a base entry, the base at level 1 (Outpost, #798), the starter's units built and
       its division formed;
     - writes the base, caForces/{uid}/bas/{id} {c, k, w, nm, lv, at, p, n, pay, cv, v, t, reg} (read by the nation
       alone);
     - writes the nation's public summary again, caPublic/{uid} {bases: [{id, hex, lv, nm}], title} (read by anyone, so
       every page of the region can draw the base and keep the gap), with the title of its army as it is now;
     - counts the founding in caBaseReg/{reg} {n, t} (server only), which every founding in the region reads and writes,
       so foundings in one region follow each other.

   How many bases a nation may hold, and their levels, are functions/ca-base-levels.js (#798): the founding counts the
   nation's bases (all but the one Muster Day gave) against what its people and its General Staff allow, and never past
   MAX_BASES, the most its public summary shows. A base is founded an Outpost (level 1).

   Raising a base a level is the op caBaseUp, paid the same way:
     civic({op: 'caBaseUp', id, pay}) → {ok: true, base: {id, …, up: {lv, at, end, p, pay, cv}}} or refused (BASE_WHY)
   In one transaction the server reads the nation's saved record (the payment) and its bases, checks the base is the
   caller's, has no upgrade under way and is below Command Base, and that the payment covers the price of the next level
   (bases.up.*) and paid nothing before; then it writes the upgrade on the base (up) and adds a due event (baseUp) at its
   end, bases.up.hours of the region's own time from now. The resolver raises the level when it falls due. */
import { readFileSync } from 'node:fs';
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerCounts, ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_FORCES, CA_PUBLIC, MAX_BASES, forcesGate, forcesRef, forcesSet, publicKeep, publicSet, TITLE_CFG } from './ca-forces.js';
import { foundedSf, powerOf } from './ca-power.js';
import { designsLoad } from './ca-designs.js';
import { STARTER_CFG, STARTER_MODELS, starterOf } from './ca-starter.js';
import { moveFirst } from './ca-move-core.js';
import { BASE_TOP, BASE_UP_KIND, BASE_LEVELS, LEVEL_CFG, UP_RES, basesAllowed, basesCounted, basePays, baseUpPrice, baseUpHours, homesOf, publicBase } from './ca-base-levels.js';
import { armyPays, ruinDrop, ruinPrice } from './ca-siege-core.js';
import { dueAdd } from './ca-resolver.js';
import { moraleBegin } from './ca-upkeep.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import DATA from './civic-data.json' with { type: 'json' };

export const BASE_PART = 'ca1';
/* caBld: a base's buildings (functions/ca-base-bld.js, #799) */
export const BASE_OPS = Object.freeze(['caBase', 'caBaseUp', 'caBld']);
export const isBaseOp = op => BASE_OPS.includes(op);
/* the private collection of a nation's bases, under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const BASE_KIND_COL = 'bas';
/* the founding lock of each region: server only, no rule */
export const BASE_REG = 'caBaseReg';
/* a base's kind, by the first word of its name (idea 51). Fort and Camp are a land base's, the only ones founded now;
   Air Station and Naval Station come with the airstrip and the naval base (part 2). A kind is added, never renamed */
export const BASE_KINDS = Object.freeze({ fort: 'Fort', camp: 'Camp', air: 'Air Station', sea: 'Naval Station' });
export const BASE_LAND = Object.freeze(['fort', 'camp']);
/* the second word of a base's name. The game has the same list (game/parts/js/2026-12-18-ca-bases.js CAB_WORDS;
   test/ca-bases.test.mjs keeps them equal). A word is added at the end, never removed: a base keeps its word */
export const BASE_WORDS = Object.freeze([
  'Ardent', 'Marrow', 'Vigil', 'Steadfast', 'Thorne', 'Halberd', 'Ironmoor', 'Ashgrove',
  'Valour', 'Redwater', 'Bracken', 'Kestrel', 'Harrow', 'Merrin', 'Caldor', 'Wendle',
  'Stanmore', 'Corvin', 'Dunmere', 'Fallow', 'Granite', 'Holloway', 'Ivory', 'Juniper',
  'Kellen', 'Larkspur', 'Mallory', 'Northgate', 'Oakhurst', 'Pellam', 'Quarry', 'Rookwood',
  'Sentinel', 'Tamsin', 'Umber', 'Vantage', 'Warden', 'Yarrow', 'Zephyr', 'Alder',
  'Briar', 'Cinder', 'Drummond', 'Ember', 'Flint', 'Gallant', 'Hearth', 'Ironside',
  'Jasper', 'Keystone', 'Lantern', 'Nettle', 'Onyx', 'Palisade', 'Talon', 'Upland',
  'Vesper', 'Whitcombe', 'Wyvern', 'Bramble', 'Cairn', 'Dauntless', 'Ensign', 'Foxley',
]);
/* what a base's founding costs, by material: bases.price.<material> in the config, one value for each base by its
   number (the first, the second…; the last value for any after it). Held to the economy sheet's reasoning
   (tools/ca-economy.mjs, docs/ca-economy.md section 7) */
export const BASE_PRICE_RES = Object.freeze(['timber', 'iron', 'goods']);
export const BASE_CFG = Object.freeze({ gap: 'bases.gap', price: Object.freeze(Object.fromEntries(BASE_PRICE_RES.map(r => [r, 'bases.price.' + r]))) });
/* the payment set aside for a founding: its id, and the field of the nation's saved record that holds it, {id, r, t}
   (game/parts/js/2026-12-18-ca-bases.js writes it, one at a time) */
export const BASE_PAY = /^cb[A-Za-z0-9]{10}$/;
export const BASE_ESC = 'cbe';
/* the fields of nations/{uid} the founding reads: the region, and the shared half of the saved record (JSON text in j,
   or deflated in z: functions/nationtext.js), which holds the payment and the land the nation made from the sea */
const NATION_FIELDS = ['reg', 'j', 'z'];
/* why a founding is refused, by its code */
export const BASE_WHY = Object.freeze({
  ca_base_bad: 'That is not a place, kind and name for a base.',
  ca_base_nation: 'Found your nation first.',
  ca_base_map: 'That hex is not on this region’s map.',
  ca_base_sea: 'A base must stand on land.',
  ca_base_free: 'A free city stands on that hex.',
  ca_base_taken: 'A base already stands on that hex.',
  ca_base_near: 'That is too close to another base.',
  ca_base_name: 'One of your bases already has that name.',
  ca_base_max: 'Your nation holds as many bases as its people and its General Staff allow.',
  ca_base_unpaid: 'The price is not set aside in your saved nation yet. Try again in a moment.',
  ca_base_spent: 'That payment has paid for a base already.',
  ca_base_none: 'No such base of yours.',
  ca_base_busy: 'That base is being raised a level already.',
  ca_base_top: 'That base is a Command Base: it has no higher level.',
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const refuse = (code, extra = {}) => new HttpsError('failed-precondition', BASE_WHY[code], { code, ...extra });

/* a base's name from its kind and word: Fort Ardent */
export const baseName = (k, w) => has(BASE_KINDS, k) && BASE_WORDS.includes(w) ? BASE_KINDS[k] + ' ' + w : '';
/* the hexes between two cells of a map COLS wide: odd rows shifted half a hex, and the map wraps east to west. The
   game's hexDistIn answers the same (test/ca-bases.test.mjs) */
export function hexDistIn(a, b, C) {
  const ar = Math.floor(a / C), ac = a % C, br = Math.floor(b / C), bc = b % C;
  const dq = (ac - (ar - (ar & 1)) / 2) - (bc - (br - (br & 1)) / 2), dr = ar - br, f = q => (Math.abs(q) + Math.abs(dr) + Math.abs(q + dr)) / 2;
  return Math.min(f(dq), f(dq - C), f(dq + C));
}
/* a region's grid, as the game builds it (tools/build-civic.mjs writes cols and rows from the page): {cols, rows}, or
   null for a region the build does not know */
export function regionGrid(reg) {
  const R = (DATA.regions || []).find(r => r.id === reg) || (DATA.hidden && DATA.hidden.id === reg ? DATA.hidden : null);
  return R && Number.isInteger(R.cols) && R.cols > 0 && Number.isInteger(R.rows) && R.rows > 0 ? { cols: R.cols, rows: R.rows } : null;
}
/* a region's land, hex by hex (1 land, 0 water), from ca-base-land.json: the lengths of the runs of water and land along
   the grid, water first, in base 36 (tools/build-civic.mjs). The file is read on the first founding only, and each
   region's land once; null for a region it does not hold */
let landFile = null;
const landOf = new Map();
export function landRuns(runs, N) {
  if (typeof runs !== 'string' || !(N > 0)) return null;
  const out = new Uint8Array(N);
  let i = 0, v = 0;
  for (const s of runs.split(',')) {
    const k = parseInt(s, 36);
    if (!(k >= 0) || i + k > N) return null;
    if (v) out.fill(1, i, i + k);
    i += k; v ^= 1;
  }
  return i === N ? out : null;
}
export function regionLand(reg) {
  if (landOf.has(reg)) return landOf.get(reg);
  if (!landFile) landFile = JSON.parse(readFileSync(new URL('./ca-base-land.json', import.meta.url), 'utf8'));
  const g = regionGrid(reg), runs = landFile.regions && landFile.regions[reg];
  const L = g && typeof runs === 'string' ? landRuns(runs, g.cols * g.rows) : null;
  landOf.set(reg, L);
  return L;
}
/* the hexes a nation made into land, from its saved record: reclaimed from the shallow sea (rec), and its artificial
   islands (isl, isx), as the game reads them (readReclaims). Whether its claim on each came first is the game's */
export function madeLand(n) {
  const out = new Set();
  const add = (list, ok) => { if (Array.isArray(list)) for (const e of list) if (e && Number.isInteger(e.c) && e.c >= 0 && ok(e)) out.add(e.c); };
  add(n && n.rec, () => true);
  add(n && n.isl, e => [1, 2, 3].includes(e.i));
  add(n && n.isx, e => [1, 2, 3].includes(e.i) && (e.k === 'b' || e.k === 'g'));
  return out;
}
/* the shared half of a nation's saved record, from its nations/ document (as functions/eligibility.js nationJSON) */
function savedOf(snap) {
  try { const t = snap.exists ? nationText(snap) : null, n = t ? JSON.parse(t) : null; return n && typeof n === 'object' && !Array.isArray(n) ? n : {}; } catch { return {}; }
}
/* the payment set aside in the saved record covers the price: same id, and at least each material's amount */
export function basePaid(esc, pay, price) {
  if (!esc || typeof esc !== 'object' || esc.id !== pay || !esc.r || typeof esc.r !== 'object') return false;
  return Object.entries(price).every(([k, v]) => Number(esc.r[k]) >= v);
}
/* the price of a nation's nth base (1 for its first), from the config's values (vals: key → value) */
export function basePrice(vals, nth) {
  const out = {};
  for (const r of BASE_PRICE_RES) {
    const v = vals[BASE_CFG.price[r]];
    if (!Array.isArray(v) || !v.length) continue;
    const x = v[Math.min(Math.max(1, nth), v.length) - 1];
    if (Number.isFinite(x) && x > 0) out[r] = x;
  }
  return out;
}
/* the part of the placement the server checks: the hex is on the map; it is land (land: the region's, 1 for land; made:
   the hexes the nation made into land); no free city stands on it (free: its freeCities document's st); no base stands on
   it, and none is closer than gap. bases: every base of the region, [{hex}]. → '' or a code of BASE_WHY */
export function baseSpotProblem({ c, cols, rows, land, made, free, bases, gap }) {
  if (!Number.isInteger(c) || !Number.isInteger(cols) || !Number.isInteger(rows) || c < 0 || c >= cols * rows) return 'ca_base_map';
  if (!land || land.length !== cols * rows) return 'ca_base_map';
  if (!land[c] && !(made && made.has(c))) return 'ca_base_sea';
  if (free === 'free') return 'ca_base_free';
  for (const b of bases || []) {
    if (!b || !Number.isInteger(b.hex)) continue;
    const d = hexDistIn(c, b.hex, cols);
    if (d === 0) return 'ca_base_taken';
    if (d < gap) return 'ca_base_near';
  }
  return '';
}
/* the request, checked before anything is read → {c, k, w, pay} or throws ca_base_bad */
export function baseInput(d) {
  const c = d && d.c, k = d && d.k, w = d && d.w, pay = d && d.pay;
  if (!Number.isInteger(c) || c < 0 || c > 1e7 || typeof k !== 'string' || !BASE_LAND.includes(k) || typeof w !== 'string' || !BASE_WORDS.includes(w)
    || typeof pay !== 'string' || !BASE_PAY.test(pay)) throw refuse('ca_base_bad');
  return { c, k, w, pay };
}

/* the founding, in the caller's transaction: reads, then writes. cfg {v, vals}; gap: bases.gap; grid and land: the
   region's (regionGrid, regionLand). ruin: a ruin of its own raised again there (functions/ca-siege.js, #832), {id, mu}: a share
   of the price, no starter division, and Muster Day's stays uncounted. → the answer */
export async function baseFound(tx, db, { uid, reg, parts, cfg, gap, grid, land, c, k, w, pay, now, ruin = null }) {
  const nm = baseName(k, w), L = (await ledgerLoad(tx, db, [uid])).get(uid);
  const lockRef = db.doc(BASE_REG + '/' + reg), freeRef = db.doc(`freeCities/${reg}_${c}`);
  /* the designs: the starter's, and those of every model it has units of, for its Military Power */
  const [[nat], army, lock, fc, designs] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: [...NATION_FIELDS, 'pop', 'army'] }), tx.get(forcesRef(db, uid)), tx.get(lockRef), tx.get(freeRef),
    designsLoad(tx, db, uid, [...STARTER_MODELS, ...Object.keys(L.head.u)])]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_base_nation');
  const [mine, pub] = await Promise.all([tx.get(db.collection(`caForces/${uid}/${BASE_KIND_COL}`)), tx.get(db.collection(CA_PUBLIC).where('reg', '==', reg))]);
  const own = mine.docs.map(s => ({ id: s.id, ...s.data() }));
  /* how many it may hold: its people and its General Staff, from the saved record (Muster Day's base not counted) */
  const N = savedOf(nat), counted = basesCounted(own), lim = basesAllowed(cfg.vals, N, now, own);
  if (own.length >= MAX_BASES || (counted >= lim.may && !(ruin && ruin.mu))) throw refuse('ca_base_max', { may: lim.may, next: lim.next });
  /* a ruin keeps its name for the day it is raised again (#832) */
  const A0 = army.exists ? army.data() : {}, ruins = A0.ru && typeof A0.ru === 'object' ? A0.ru : {};
  if (own.some(b => b.nm === nm) || Object.entries(ruins).some(([x, r]) => r && r.nm === nm && !(ruin && ruin.id === x))) throw refuse('ca_base_name');
  /* every base of the region: the others' from their summaries, this nation's from its own documents */
  const all = own.map(b => ({ hex: b.c }));
  for (const s of pub.docs) if (s.id !== uid) for (const b of Array.isArray(s.get('bases')) ? s.get('bases') : []) all.push(b);
  const made = madeLand(N);
  const why = baseSpotProblem({ c, cols: grid.cols, rows: grid.rows, land, made, free: fc.exists ? fc.get('st') : '', bases: all, gap });
  if (why) throw refuse(why);
  const nth = counted + 1, whole = basePrice(cfg.vals, nth), p = ruin ? ruinPrice(whole, cfg.vals) : whole, id = db.collection(BASE_REG).doc().id;
  /* the price, set aside in the saved record by the page, once */
  if (own.some(b => basePays(b).includes(pay)) || armyPays(A0).includes(pay)) throw refuse('ca_base_spent');
  if (!basePaid(N[BASE_ESC], pay, p)) throw refuse('ca_base_unpaid', { price: p });
  /* a base raised again keeps the payments of the one that fell: none of them pays twice */
  const old = ruin && ruins[ruin.id] && Array.isArray(ruins[ruin.id].py) ? ruins[ruin.id].py : [];
  const bare = { c, k, w, nm, lv: 1, at: now, p, n: nth, pay, cv: cfg.v, ...(ruin && ruin.mu ? { mu: true } : {}), ...(ruin && old.length ? { py: old } : {}) };
  /* the first base of a nation mustered without one: its military buildings move in from its cities (#808) */
  const MV = moveFirst({ army: A0, rec: N, own: own.filter(b => b.reg === reg), id, base: bare, reg, now, cv: cfg.v }), base = MV ? MV.base : bare;
  /* first the divisions that have no base any more move in, up to its room (#832). Then its starter division (#820), free:
     the army record with it, and its units in the ledger with the founding. A ruin brings none */
  const bases = own.filter(b => b.reg === reg).concat({ id, ...base }), A1 = { ...A0, ...(ruin ? { ru: ruinDrop(ruins, ruin.id) } : {}), ...(MV ? { mb: MV.mb } : {}) };
  const H = homesOf({ army: A1, counts: ledgerCounts(L.head), bases, vals: cfg.vals }), A = H || A1;
  const F = ruin ? null : starterOf({ b: id, bases, head: L.head, army: A, designs, id: db.collection(CA_FORCES).doc().id, vals: cfg.vals, now });
  forcesSet(tx, db, uid, { reg, parts, kind: BASE_KIND_COL, id, data: base, now });
  /* and with its first base the days of its bases' morale begin (#804) */
  const mo = moraleBegin(tx, db, { uid, reg, parts, army: A1, now, dueAdd });
  if (F) forcesSet(tx, db, uid, { reg, parts, data: { ...F.data, ...mo }, now });
  else if (H) forcesSet(tx, db, uid, { reg, parts, data: { ...H, ...mo }, now });
  else if (ruin || mo.mo || MV) { const { v: _v, t: _t, reg: _r, rv, ...rest } = A1; forcesSet(tx, db, uid, { reg, parts, data: { ...rest, ...mo, rv: (Number.isInteger(rv) ? rv : 0) + 1 }, now }); }
  ledgerSeal(tx, L, { reg, parts, o: ruin ? 'caRebuild' : 'caBase', entries: [{ k: 'base', x: id, v: 1 }, ...(F ? F.entries : []), ...(MV ? MV.entries : [])], now });
  /* the summary is written whole: the bases with the new one, and the title of its army as it is now (L.head is the
     ledger just sealed), or the one it had while a number of strength is not set. With its first base, a new nation's
     protection ends sooner (#839, functions/ca-power.js) */
  const kept = publicKeep(pub.docs.find(s => s.id === uid)), was = nat.get('pop'), P = F ? powerOf({ L, army: F.data, designs }, nat.get('army'), cfg.vals) : null;
  const sf = nth === 1 ? foundedSf({ sf: kept.sf, was: typeof was === 'number' ? was * 1e6 : undefined, vals: cfg.vals, reg, now }) : kept.sf;
  publicSet(tx, db, uid, { reg, parts, src: { ...kept, ...(P ? { power: P.power } : {}), bases: own.map(b => publicBase(b.id, b)).concat(publicBase(id, base)), sf, ...(MV ? { mb: now } : {}) }, titles: cfg.vals[TITLE_CFG], now });
  tx.set(lockRef, { n: (lock.exists && Number(lock.get('n')) || 0) + 1, t: now });
  return { ok: true, base: { id, ...base }, ...(F ? { starter: { div: F.div, units: F.units } } : {}), sealed: L.head.n };
}

/* civic({op: 'caBase', c, k, w}): founds a base (above). auth is the caller's (a test account's region is the Reach) */
export async function caBaseOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { c, k, w, pay } = baseInput(d);
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_base_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const grid = regionGrid(reg), land = regionLand(reg);
  if (!grid || !land) throw refuse('ca_base_map');
  if (c >= grid.cols * grid.rows) throw refuse('ca_base_map');
  const cfg = await caCfgLoad(), gap = caCfgGet(cfg, BASE_CFG.gap);
  for (const r of BASE_PRICE_RES) caCfgGet(cfg, BASE_CFG.price[r]);
  caCfgGet(cfg, LEVEL_CFG.popFor);
  caCfgGet(cfg, STARTER_CFG);
  return db.runTransaction(tx => baseFound(tx, db, { uid, reg, parts, cfg, gap, grid, land, c, k, w, pay, now }));
}

/* the request to raise a base, checked before anything is read → {id, pay} or throws ca_base_bad */
export function baseUpInput(d) {
  const id = d && d.id, pay = d && d.pay;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(id) || typeof pay !== 'string' || !BASE_PAY.test(pay)) throw refuse('ca_base_bad');
  return { id, pay };
}
/* civic({op: 'caBaseUp', id, pay}): starts raising a base one level (above). It ends when its due event falls due */
export async function caBaseUpOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { id, pay } = baseUpInput(d);
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_base_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  for (const k of [LEVEL_CFG.hours, ...UP_RES.map(r => LEVEL_CFG.up[r])]) caCfgGet(cfg, k);
  return db.runTransaction(async tx => {
    const ref = db.doc(`caForces/${uid}/${BASE_KIND_COL}/${id}`);
    const [[nat], bs, mine, army] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }), tx.get(ref), tx.get(db.collection(`caForces/${uid}/${BASE_KIND_COL}`)), tx.get(forcesRef(db, uid))]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_base_nation');
    if (!bs.exists || bs.get('reg') !== reg) throw refuse('ca_base_none');
    const b = bs.data(), lv = Number.isInteger(b.lv) ? b.lv : 1;
    if (b.up) throw refuse('ca_base_busy', { end: b.up.end });
    if (lv >= BASE_TOP) throw refuse('ca_base_top');
    const to = lv + 1, p = baseUpPrice(cfg.vals, to), hours = baseUpHours(cfg.vals, to);
    if (!p || !(hours > 0)) throw refuse('ca_base_bad');
    if (mine.docs.some(s => basePays(s.data()).includes(pay)) || armyPays(army.exists ? army.data() : null).includes(pay)) throw refuse('ca_base_spent');
    if (!basePaid(savedOf(nat)[BASE_ESC], pay, p)) throw refuse('ca_base_unpaid', { price: p });
    /* hours of the region's own time: four times as fast in the Forbidden Reach. The stamps stay real time */
    const up = { lv: to, at: now, end: now + regionMs(reg, Math.round(hours * 3600000)), p, pay, cv: cfg.v };
    const { v: _v, t: _t, ...keep } = b;
    forcesSet(tx, db, uid, { reg, parts, kind: BASE_KIND_COL, id, data: { ...keep, up }, now });
    dueAdd(tx, db, { reg, parts, k: BASE_UP_KIND, at: up.end, dep: now, u: uid, x: id, d: { lv: to }, now });
    return { ok: true, base: { id, ...keep, up }, level: BASE_LEVELS[to] };
  });
}

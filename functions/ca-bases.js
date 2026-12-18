/* Military bases (#797; docs/ca-bases.md; ideas 38, 40, 51, 438 and 477 in the private design document).
   A Military Base is a new kind of city. A nation founds it on its own land, from the Cities page or from the map. It
   does not count against the city cap, has no shops or houses, and does not trade, tax or grow. Its name is made by
   kind: Fort or Camp, then a word (Fort Ardent, Camp Marrow). Air Station and Naval Station come with the airstrip and
   the naval base in part 2.

   Where a base may stand:
     - on the nation's own land, on an empty hex: no city, no base, no gold town, no free city;
     - never on a gold deposit, a river or a wonder site;
     - at least bases.gap hexes (3) from every base of the region, foreign ones too.
   The server knows no map (functions/free-cities.js says the same of free cities), so the game checks the land, the hex
   and what lies on it (game/parts/js/2026-12-18-ca-bases.js, cabProblem), as it checks every city and claim. The server
   holds every base of the region, so it checks the gap itself, in the transaction that founds the base: two nations
   founding side by side at the same moment cannot both have the spot.

   The op, through the civic callable: civic({op: 'caBase', c, k, w})
     c the hex, k the kind ('fort' or 'camp'), w the name's word (BASE_WORDS)
     → {ok: true, base: {id, c, k, w, nm, lv, at, p, n}} or refused with a code (BASE_WHY).
   It is registered under ca1 in the gate (functions/ca-gate.js CA_OPS), so the callable refuses it (ca_off) outside the
   Forbidden Reach while Citadel Ares 1 is off.

   In one transaction, the server:
     - reads the nation's ledger head, its bases, the region's public summaries and the region's founding lock;
     - seals the founding in the ledger: a base entry, the base at level 1 (Outpost, #798);
     - writes the base, caForces/{uid}/bas/{id} {c, k, w, nm, lv, at, p, n, cv, v, t, reg} (read by the nation alone);
     - writes the nation's public summary again, caPublic/{uid} {bases: [{id, hex, lv, nm}], title} (read by anyone, so
       every page of the region can draw the base and keep the gap; the title it had is kept);
     - counts the founding in caBaseReg/{reg} {n, t} (server only), which every founding in the region reads and writes,
       so foundings in one region follow each other.
   The price (bases.price.*, by the base's number: the first, the second…) is paid in the game, as every price is today:
   the page checks the nation can pay, and pays the price the server answers with. The base keeps what it cost (p).

   How many bases a nation may hold, and the levels, are #798. Until then a nation may hold at most MAX_BASES, the
   most its public summary shows. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad, caCfgGet } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { CA_PUBLIC, MAX_BASES, forcesGate, forcesSet, publicSet, TITLE_CFG } from './ca-forces.js';
import DATA from './civic-data.json' with { type: 'json' };

export const BASE_PART = 'ca1';
export const BASE_OPS = Object.freeze(['caBase']);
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
/* why a founding is refused, by its code */
export const BASE_WHY = Object.freeze({
  ca_base_bad: 'That is not a place, kind and name for a base.',
  ca_base_nation: 'Found your nation first.',
  ca_base_map: 'That hex is not on this region’s map.',
  ca_base_taken: 'A base already stands on that hex.',
  ca_base_near: 'That is too close to another base.',
  ca_base_name: 'One of your bases already has that name.',
  ca_base_max: 'Your nation holds as many bases as it may.',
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
/* the part of the placement the server checks: the hex is on the map, no base stands on it, and none is closer than
   gap. bases: every base of the region, [{hex}]. → '' or a code of BASE_WHY */
export function baseSpotProblem({ c, cols, rows, bases, gap }) {
  if (!Number.isInteger(c) || !Number.isInteger(cols) || !Number.isInteger(rows) || c < 0 || c >= cols * rows) return 'ca_base_map';
  for (const b of bases || []) {
    if (!b || !Number.isInteger(b.hex)) continue;
    const d = hexDistIn(c, b.hex, cols);
    if (d === 0) return 'ca_base_taken';
    if (d < gap) return 'ca_base_near';
  }
  return '';
}
/* the request, checked before anything is read → {c, k, w} or throws ca_base_bad */
export function baseInput(d) {
  const c = d && d.c, k = d && d.k, w = d && d.w;
  if (!Number.isInteger(c) || c < 0 || c > 1e7 || typeof k !== 'string' || !BASE_LAND.includes(k) || typeof w !== 'string' || !BASE_WORDS.includes(w)) throw refuse('ca_base_bad');
  return { c, k, w };
}
/* a base's public face from its private document: where it is, its level and its name (functions/ca-forces.js baseOf
   keeps to these) */
const publicBase = (id, b) => ({ id, hex: b.c, lv: b.lv, nm: b.nm });

/* civic({op: 'caBase', c, k, w}): founds a base (above). auth is the caller's (a test account's region is the Reach) */
export async function caBaseOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { c, k, w } = baseInput(d);
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_base_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const grid = regionGrid(reg);
  if (!grid) throw refuse('ca_base_map');
  const cfg = await caCfgLoad(), gap = caCfgGet(cfg, BASE_CFG.gap);
  for (const r of BASE_PRICE_RES) caCfgGet(cfg, BASE_CFG.price[r]);
  const nm = baseName(k, w);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const lockRef = db.doc(BASE_REG + '/' + reg);
    const [[nat], lock] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: ['reg'] }), tx.get(lockRef)]);
    if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_base_nation');
    const [mine, pub] = await Promise.all([tx.get(db.collection(`caForces/${uid}/${BASE_KIND_COL}`)), tx.get(db.collection(CA_PUBLIC).where('reg', '==', reg))]);
    const own = mine.docs.map(s => ({ id: s.id, ...s.data() }));
    if (own.length >= MAX_BASES) throw refuse('ca_base_max');
    if (own.some(b => b.nm === nm)) throw refuse('ca_base_name');
    /* every base of the region: the others' from their summaries, this nation's from its own documents */
    const all = own.map(b => ({ hex: b.c }));
    for (const s of pub.docs) if (s.id !== uid) for (const b of Array.isArray(s.get('bases')) ? s.get('bases') : []) all.push(b);
    const why = baseSpotProblem({ c, cols: grid.cols, rows: grid.rows, bases: all, gap });
    if (why) throw refuse(why);
    const nth = own.length + 1, p = basePrice(cfg.vals, nth), id = db.collection(BASE_REG).doc().id;
    const base = { c, k, w, nm, lv: 1, at: now, p, n: nth, cv: cfg.v };
    forcesSet(tx, db, uid, { reg, parts, kind: BASE_KIND_COL, id, data: base, now });
    ledgerSeal(tx, L, { reg, parts, o: 'caBase', entries: [{ k: 'base', x: id, v: 1 }], now });
    /* the summary is written whole: the bases with the new one, and the title it had (the index is not worked out here) */
    const was = pub.docs.find(s => s.id === uid);
    publicSet(tx, db, uid, { reg, parts, src: { bases: own.map(b => publicBase(b.id, b)).concat(publicBase(id, base)), title: was ? was.get('title') : undefined }, titles: cfg.vals[TITLE_CFG], now });
    tx.set(lockRef, { n: (lock.exists && Number(lock.get('n')) || 0) + 1, t: now });
    return { ok: true, base: { id, ...base }, sealed: L.head.n };
  });
}

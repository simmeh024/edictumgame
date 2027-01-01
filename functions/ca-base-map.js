/* One document a region with every nation's public summary in it: the base map (#1200; docs/ca-base-map.md).

   caBaseMap/{reg} {v, t, reg, ck?, n: {uid: {bases: [{id, hex, lv, nm?, air?, sea?}], title?, sf?, bl?, wn?, ag?, mb?}}}
     n   each nation's public summary, caPublic/{uid}, as it stands, without its v, t and reg
     ck  when the document was last held against the summaries. Without it the document is not whole yet: it has only the
         nations written since it began, and a writer that needs every base reads the summaries once and makes it whole

   Why: a page needs every base of its region, and each nation's title and reputation, and a founding needs every base to
   keep the gap. From the summaries that is a read for each nation; from here it is one. The page follows this document
   alone (game/parts/js/2026-12-18-ca-bases.js); a founding, a move and a computer nation's new base read it in their
   transaction (mapRead). That read is the region's founding lock too: two foundings side by side both read the document and
   both write it, so Firestore makes one follow the other, and the second sees the first.

   mb is in it as the rest is (#808, functions/ca-bld-move.js): every page reads here that a nation’s military buildings have
   moved to its base.

   Who writes it: whatever writes a summary. functions/ca-forces.js writes the summary and its copy here together, in the
   same transaction or batch (publicSet, publicBlame, publicWon, publicAggress, forcesForget), so a base founded, raised,
   moved, taken or left behind is here with it, and a new writer has nothing to remember. A copy needs no read: it replaces
   its own nation's field and leaves the others alone.

   It repairs itself: once a day the tick holds each region's document against the summaries in one transaction (mapCheck)
   and writes it again when they differ. The summaries are right: they are written from the bases' own documents.

   In the database of whoever calls (functions/db.js). Anyone reads it, the server alone writes it (firestore.rules).
   Nothing of it exists in a real region while ca1 is off: every writer is refused there, and the tick stops before it.

   This module imports nothing of the forces: functions/ca-forces.js imports it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { caOn } from './ca-gate.js';

export const CA_PUBLIC = 'caPublic';
export const CA_BASE_MAP = 'caBaseMap';
export const MAP_PART = 'ca1';
/* how often a region's document is held against its summaries, in real time, and how many regions a tick looks at */
export const MAP_EVERY = 864e5, MAP_TICK_MAX = 8;
/* the size in bytes at which the log asks for the document to be split; Firestore's own limit is 1,048,576 */
export const MAP_WARN = 600000;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const regOk = v => typeof v === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(v);

export const mapRef = (db, reg) => db.doc(CA_BASE_MAP + '/' + reg);
const summaries = (db, reg) => db.collection(CA_PUBLIC).where('reg', '==', reg);
/* a summary as the map holds it: without what every document has */
export function mapFace(doc) {
  const { v: _v, t: _t, reg: _r, ...face } = plain(doc) ? doc : {};
  return face;
}
const facesOf = q => Object.fromEntries(q.docs.map(s => [s.id, mapFace(s.data())]));

/* ── writing, in the caller's transaction or batch (w), beside the summary (functions/ca-forces.js) ── */

/* nation uid's summary written whole (face). was: the region its last summary was in: when that was another one, it leaves
   that region's map */
export function mapSet(w, db, uid, { reg, face, was, now }) {
  w.set(mapRef(db, reg), { v: 1, t: now, reg, n: { [uid]: face } }, { mergeFields: ['v', 't', 'reg', new FieldPath('n', uid)] });
  if (regOk(was) && was !== reg) mapDrop(w, db, uid, { reg: was, now });
}
/* some fields of it alone */
export function mapPart(w, db, uid, { reg, part, now }) {
  w.set(mapRef(db, reg), { v: 1, t: now, reg, n: { [uid]: part } }, { merge: true });
}
/* it goes, with its nation */
export function mapDrop(w, db, uid, { reg, now }) {
  w.set(mapRef(db, reg), { v: 1, t: now, reg, n: { [uid]: FieldValue.delete() } }, { merge: true });
}

/* ── reading, in a transaction that founds or moves a base ── */

/* every nation's summary in region reg: from the map, one read; or, while that is not whole, from the summaries themselves,
   and mapSeal writes it whole with the transaction's other writes → {n: uid → summary, seal} */
export async function mapRead(tx, db, reg) {
  const s = await tx.get(mapRef(db, reg));
  if (s.exists && fin(s.get('ck'))) return { n: plain(s.get('n')) ? s.get('n') : {}, seal: false };
  return { n: facesOf(await tx.get(summaries(db, reg))), seal: true };
}
/* the same for a report, outside a transaction and without writing (functions/ca-muster-day.js) → uid → summary */
export const mapLook = async (db, reg) => (await mapRead({ get: x => x.get() }, db, reg)).n;
/* before the transaction writes its own nation's summary */
export function mapSeal(w, db, reg, M, now) {
  if (M.seal) w.set(mapRef(db, reg), { v: 1, t: now, reg, ck: now, n: M.n });
}
/* the bases of every nation in it but `not` */
export const mapBases = (M, not) => Object.entries(M.n).flatMap(([uid, x]) => (uid !== not && plain(x) && Array.isArray(x.bases) ? x.bases : []));

/* ── the daily check ── */

/* the same value, whatever order its keys are in */
const canon = v => (Array.isArray(v) ? v.map(canon) : plain(v) ? Object.keys(v).sort().map(k => [k, canon(v[k])]) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
/* a value's size as Firestore counts it: a text its bytes and one, a number or a time 8, a field its name too */
export function mapBytes(v) {
  if (typeof v === 'string') return Buffer.byteLength(v) + 1;
  if (typeof v === 'number') return 8;
  if (Array.isArray(v)) return v.reduce((t, x) => t + mapBytes(x), 0);
  if (plain(v)) return Object.entries(v).reduce((t, [k, x]) => t + Buffer.byteLength(k) + 1 + mapBytes(x), 0);
  return 1;
}
/* region reg's map held against its summaries, in one transaction, and written again when they differ → {n: nations, bytes,
   built?: it was not whole yet, fixed?: the nations that were wrong} */
export async function mapCheck(db, reg, { parts, now = Date.now() } = {}) {
  if (!caOn(reg, MAP_PART, parts)) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
  return db.runTransaction(async tx => {
    const [s, q] = await Promise.all([tx.get(mapRef(db, reg)), tx.get(summaries(db, reg))]);
    const want = facesOf(q), have = s.exists && plain(s.get('n')) ? s.get('n') : {}, whole = s.exists && fin(s.get('ck'));
    const off = [...new Set([...Object.keys(want), ...Object.keys(have)])].filter(u => !same(want[u], have[u]));
    if (off.length || !whole) tx.set(mapRef(db, reg), { v: 1, t: now, reg, ck: now, n: want });
    else tx.set(mapRef(db, reg), { ck: now }, { merge: true });
    return { n: Object.keys(want).length, bytes: mapBytes(want), ...(whole ? {} : { built: true }), ...(whole && off.length ? { fixed: off } : {}) };
  });
}
/* the tick's part (functions/ca-tick.js, functions/forbidden-tick.js): the regions whose map is not whole, or was last checked a
   day ago, the longest first and MAP_TICK_MAX at a time. hourly: only on the tick of the full hour, so that the real
   regions' looks cost one read each an hour → {status, regions?} */
export async function mapTick(db, { regions, parts, hourly = false, now = Date.now() } = {}) {
  if (!regions.length || (hourly && now % 36e5 >= 3e5)) return { status: 'idle' };
  const snaps = await db.getAll(...regions.map(reg => mapRef(db, reg)), { fieldMask: ['ck'] });
  const due = regions.map((reg, i) => [reg, snaps[i].exists && fin(snaps[i].get('ck')) ? snaps[i].get('ck') : 0])
    .filter(([, ck]) => now - ck >= MAP_EVERY).sort((a, b) => a[1] - b[1]).slice(0, MAP_TICK_MAX);
  if (!due.length) return { status: 'idle' };
  const out = {};
  for (const [reg] of due) { try { out[reg] = await mapCheck(db, reg, { parts, now }); } catch (e) { out[reg] = { error: String((e && e.message) || e).slice(0, 200) }; } }
  return { status: 'ran', regions: out };
}
/* its report in the function's logs: a map that could not be checked, one that was wrong, and one that grows too large */
export function mapTickLog(r, { log = console } = {}) {
  const some = f => { const l = Object.entries(r.regions || {}).filter(([, x]) => f(x)); return l.length ? Object.fromEntries(l) : null; };
  const failed = some(x => x.error), fixed = some(x => x.fixed), large = some(x => x.bytes > MAP_WARN);
  if (failed) log.error('Citadel Ares base map: regions not checked', failed);
  if (fixed) log.warn('Citadel Ares base map: differed from the summaries, and is written again', fixed);
  if (large) log.error('Citadel Ares base map: split it by part of the map (docs/ca-base-map.md)', large);
}

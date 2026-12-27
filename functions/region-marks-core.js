/* Region marks (docs/region-marks.md): what a nation's steps (functions/server-steps.js) put on its region's map for
   everyone to see. The pure rules; functions/region-marks.js reads and writes.

   regionMarks/{reg}  {m: {id: {k, u, f, nm, c, t, st?, v?, w?}}, w: {key: text}, at}   public, written by the server alone
     k   the hook the mark hangs on (server-steps-core.js), a plain name
     u, f, nm   whose it is: the account, when its nation was founded, its name when the mark was last written
     c   the hex it stands on, t since when
     st  1 when it stays though its nation moves or is gone
     v   what its nation chose or did for it, in figures and short words: {n: parts done, s: a shape, nm: a name}
     w   its words and drawing, from the pack (near[k].m): nothing here says what a mark is before one stands in the region. In
         the document marks that say and draw the same share one text: a mark has its key, and w beside m the texts (mkPack)
     x   {n: how many other nations added one to it}, for a step that lets them (adds)
   and s, the times a step set for the whole region (kind 'span'), the latest first: [{k, u, f, nm, a: from, b: until,
     v: its figure, w: its words}]

   regionMarks/_all   the marks that stay, of every region, once something of them stands: the same, with r their region and
     without their drawing. The World page lists them

   What others add to a mark is a line each in its book, which the server reads out (functions/region-marks.js). 
   A step says in its rules that it has one: mark: 1 (it goes where its nation goes) or mark: 'stay' (it keeps its place, and
   stays when its nation moves away or is gone). Its place is a choice of the kind hex, kept under the step's own hook. */
import { createHash } from 'node:crypto';
import { stTrack } from './server-steps-core.js';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const MK_COL = 'regionMarks', MK_MAX = 400, MK_ALL = '_all', MK_BOOK = 'markBook', MK_BY = 'markBy', BOOK_PAGE = 50, SPAN_KEEP = 4;
/* no document is written above this, in bytes: the store takes one of 1 MiB. MK_MAX marks with every text there is stay well below it */
export const MK_ROOM = 900000;
export const mkId = (uid, f, k) => `${uid}-${Number(f || 0).toString(36)}-${k}`;
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';

/* marks as the document keeps them, and back: {m, w}. A drawing is a list of lists, which the store does not take, so words and
   drawing are one text; the same text is kept once, however many marks have it (400 with their own would not fit) */
const each = (m, fn) => Object.fromEntries(Object.entries(m).map(([id, x]) => [id, obj(x) ? fn(x) : x]));
export function mkPack(marks) {
  const w = {};
  const m = each(marks, x => { if (!obj(x.w)) return x; const t = JSON.stringify(x.w), k = createHash('sha256').update(t).digest('hex').slice(0, 12); w[k] = t; return { ...x, w: k }; });
  return { m, w };
}
export const mkOpen = (m, w) => each(obj(m) ? m : {}, x => { if (typeof x.w !== 'string') return x; const { w: k, ...bare } = x; try { return { ...x, w: JSON.parse(obj(w) && Object.hasOwn(w, k) ? w[k] : k) }; } catch { return bare; } });
export const mkFits = d => Buffer.byteLength(JSON.stringify(d)) <= MK_ROOM;
/* why a mark cannot stand on a hex, as far as the server knows the map: '' or 'map' (no such hex, or water), 'city' (one of
   the nation's own cities), 'mark' (another mark stands there), 'full' (no room for another in this region). Whose land it is is the page's to say, as for a base */
export function mkSpotWhy({ c, land, made, cities, marks, id }) {
  if (!Number.isInteger(c) || c < 0 || !land || c >= land.length || !(land[c] || (made && made.has(c)))) return 'map';
  if (cities && cities.has(c)) return 'city';
  for (const [k, m] of Object.entries(marks || {})) if (k !== id && obj(m) && m.c === c) return 'mark';
  return !(marks && marks[id]) && Object.keys(marks || {}).length >= MK_MAX ? 'full' : '';
}
/* the marks a nation's steps give it: {id: {mark, stay}} for every finished or begun step with a place chosen in this
   region. near: the pack's own near */
export function mkWant(R, near, st, { uid, reg, name }) {
  const out = {};
  for (const [id, s] of Object.entries(R.steps)) {
    if (!s.mark || !stTrack(R, id) || !s.use || s.use.kind !== 'hex') continue;
    const h = s.use.as, p = st.c[h];
    if (!obj(p) || !Number.isInteger(p.c) || p.r !== reg) continue;
    const w = near && obj(near[h]) && obj(near[h].m) ? near[h].m : null, v = {};
    if (s.parts) v.n = st.k[id] || 0;
    if (p.s) v.s = p.s;
    if (p.nm) v.nm = p.nm;
    out[mkId(uid, st.f, h)] = { stay: s.mark === 'stay', m: { k: h, u: uid, f: st.f, nm: text(name, 80), c: p.c, t: p.t || 0, ...(s.mark === 'stay' ? { st: 1 } : {}), ...(Object.keys(v).length ? { v } : {}), ...(w ? { w: mkDrawn(w, v) } : {}) } };
  }
  return out;
}
/* the words and the drawing of a mark as it stands: a drawing may be told by shape (a.by) and by part (each line's third
   and fourth figure: from which part, up to which), and only what this one needs goes out */
export function mkDrawn(w, v = {}) {
  const a = obj(w.a) ? w.a : null;
  if (!a) return { ...w };
  const n = v.n === undefined ? 1e9 : v.n, pick = l => (Array.isArray(l) ? l : []).filter(x => Array.isArray(x) && !(x[2] > n) && !(x[3] > 0 && n >= x[3])).map(x => [x[0], x[1]]);
  const { by, d, ...rest } = a, shape = obj(by) && v.s && Array.isArray(by[v.s]) ? by[v.s] : [];
  return { ...w, a: { ...rest, d: [...pick(d), ...pick(shape)] } };
}
/* a region's marks with one nation's brought up to date: {m, changed}. Marks of an earlier nation of the same account go,
   but for those that stay */
export function mkPut(marks, want, uid) {
  const m = { ...(obj(marks) ? marks : {}) };
  let changed = false;
  for (const [id, x] of Object.entries(m)) if (obj(x) && x.u === uid && !want[id] && !x.st) { delete m[id]; changed = true; }
  for (const [id, x] of Object.entries(want)) {
    /* what others did there (a count, v2) is kept */
    const was = m[id], now = { ...x.m, ...(was && was.x !== undefined ? { x: was.x } : {}) };
    if (JSON.stringify(was) === JSON.stringify(now)) continue;
    if (!was && Object.keys(m).length >= MK_MAX) continue;
    m[id] = now; changed = true;
  }
  return { m, changed };
}
/* the marks once an account is deleted: its own go, and what stays has no account any more. null when nothing changes */
export function mkGone(marks, uid, key) {
  const m = {}; let i = 0, changed = false;
  for (const [id, x] of Object.entries(obj(marks) ? marks : {})) {
    if (!obj(x) || x.u !== uid) { m[id] = x; continue; }
    changed = true; if (x.st) m[`gone-${key}-${i++}`] = { ...x, u: '' };
  }
  return changed ? m : null;
}

/* the marks that stay, for the list of every region's: what of them stands, without the drawing */
export function mkListed(want, reg) {
  const o = {};
  for (const [id, x] of Object.entries(want)) if (x.stay && !(x.m.v && x.m.v.n === 0)) { const { w, ...m } = x.m, { a, ...said } = obj(w) ? w : {}; o[id] = { stay: true, m: { ...m, r: reg, ...(w ? { w: said } : {}) } }; }
  return o;
}
/* a time asked for the whole region: {p: what the step keeps, l: the region's times with it} or {why: 'over', until}. One at a time */
export function mkSpan(list, { k, uid, f, name, reg, over, v, w }, now) {
  const L = (Array.isArray(list) ? list : []).filter(obj), run = L.find(x => x.b > now);
  if (run) return { why: 'over', until: run.b };
  const p = { a: now, b: now + over, r: reg };
  return { p, l: [{ k, u: uid, f, nm: text(name, 80), a: p.a, b: p.b, v, ...(obj(w) ? { w } : {}) }, ...L].slice(0, SPAN_KEEP) };
}
/* a look and a name asked for with a place: {s?, nm?} or {why: 'look' | 'name' | 'words'}. bad: the chat filter */
export function mkWhole(u, c, bad = () => false) {
  const o = {};
  if (u.sh) { if (!u.sh.includes(c.s)) return { why: 'look' }; o.s = c.s; }
  if (u.nm) {
    const nm = text(c.nm, 200), l = [...nm].length;
    if (l < u.nm[0] || l > u.nm[1]) return { why: 'name' };
    if (bad(nm)) return { why: 'words' };
    o.nm = nm;
  }
  return o;
}
/* what one nation adds to a mark, as a line of its book. A flag too long for it is left out */
export const mkLine = (n, reg, now) => { const f = obj(n.flag) ? JSON.stringify(n.flag) : ''; return JSON.stringify({ nm: text(n.name, 80), r: reg, t: now, ...(f && f.length <= 2500 ? { f: n.flag } : {}) }); };

/* Region marks (docs/region-marks.md): what a nation's steps (functions/server-steps.js) put on its region's map for
   everyone to see. The pure rules; functions/region-marks.js reads and writes.

   regionMarks/{reg}  {m: {id: {k, u, f, nm, c, t, st?, v?, w?}}, at}   public, written by the server alone
     k   the hook the mark hangs on (server-steps-core.js), a plain name
     u, f, nm   whose it is: the account, when its nation was founded, its name when the mark was last written
     c   the hex it stands on, t since when
     st  1 when it stays though its nation moves or is gone
     v   what its nation chose or did for it, in figures and short words: {n: parts done, s: a shape, nm: a name}
     w   its words and drawing, from the pack (near[k].m): nothing here says what a mark is before one stands in the region

   A step says in its rules that it has one: mark: 1 (it goes where its nation goes) or mark: 'stay' (it keeps its place, and
   stays when its nation moves away or is gone). Its place is a choice of the kind hex, kept under the step's own hook. */
import { stTrack } from './server-steps-core.js';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const MK_COL = 'regionMarks', MK_MAX = 400;
export const mkId = (uid, f, k) => `${uid}-${Number(f || 0).toString(36)}-${k}`;
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';

/* why a mark cannot stand on a hex, as far as the server knows the map: '' or 'map' (no such hex, or water), 'city' (one of
   the nation's own cities), 'mark' (another mark stands there). Whose land it is is the page's to say, as for a base */
export function mkSpotWhy({ c, land, made, cities, marks, id }) {
  if (!Number.isInteger(c) || c < 0 || !land || c >= land.length || !(land[c] || (made && made.has(c)))) return 'map';
  if (cities && cities.has(c)) return 'city';
  for (const [k, m] of Object.entries(marks || {})) if (k !== id && obj(m) && m.c === c) return 'mark';
  return '';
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

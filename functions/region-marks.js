/* Region marks (docs/region-marks.md): the marks a nation's steps put on its region's map, in one public document a region
   (regionMarks/{reg}, functions/region-marks-core.js), written with the step that changes them (functions/server-steps.js)
   and read by every page of the region. */
import { randomUUID } from 'node:crypto';
import { MK_COL, mkGone, mkId, mkPut, mkSpotWhy, mkWant } from './region-marks-core.js';
import { ST_ID } from './server-steps-core.js';
import { madeLand, regionGrid, regionLand } from './ca-bases.js';
import { capOf } from './ca-muster-day.js';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* a mark's words and drawing (w) are one text in the document: a drawing is a list of lists, which the store does not take */
const each = (m, fn) => Object.fromEntries(Object.entries(m).map(([id, x]) => [id, obj(x) ? fn(x) : x]));
const said = w => { try { return JSON.parse(w); } catch { return undefined; } };
const kept = m => each(m, x => obj(x.w) ? { ...x, w: JSON.stringify(x.w) } : x);
const marksOf = s => s && s.exists && obj(s.get('m')) ? each(s.get('m'), x => typeof x.w === 'string' ? { ...x, w: said(x.w) } : x) : {};
const ref = (db, reg) => db.doc(MK_COL + '/' + reg);
/* the steps that may have a mark, with a place chosen for it */
const placed = (R, st) => Object.values(R.steps).filter(s => s.mark && s.use && s.use.kind === 'hex' && obj(st.c[s.use.as]));

/* the documents a request needs, read before anything is written: the region's own, and that of a region a mark is still in.
   Nothing is read for a nation with no place chosen and none asked for */
export async function marksRead(tx, db, R, st, reg, asks = false) {
  const regs = new Set(placed(R, st).map(s => st.c[s.use.as].r)); if (asks || regs.size) regs.add(reg);
  const l = [...regs].filter(r => typeof r === 'string' && /^[a-z0-9-]{1,40}$/.test(r)), docs = await Promise.all(l.map(r => tx.get(ref(db, r))));
  return Object.fromEntries(l.map((r, i) => [r, marksOf(docs[i])]));
}
/* a place asked for, as a step keeps it: {p: {c, r, t}} or {why}. n: the saved nation, M: marksRead's */
export function marksPlace(R, st, id, c, n, uid, reg, M, now, whole = () => ({})) {
  const s = ST_ID.test(id) && R.steps[id], h = s && s.use && s.use.as, own = new Set((Array.isArray(n.cities) ? n.cities : []).map(x => x && x.c).filter(Number.isInteger));
  if (!h || !obj(c)) return { why: 'choice' };
  const was = obj(st.c[h]) ? st.c[h] : null;
  /* one that keeps its place is placed once */
  if (s.mark === 'stay' && was) return { why: 'open' };
  const why = mkSpotWhy({ c: c.c, land: regionLand(reg), made: madeLand(n), cities: own, marks: M[reg], id: mkId(uid, st.f, h) });
  return why ? { why: 'spot_' + why } : { p: { c: c.c, r: reg, t: was && was.t || now, ...whole(c, was) } };
}
/* a nation that moved to another region takes its marks along, to its new capital's hex, but for those that stay */
export function marksMove(R, st, reg, n) {
  const g = regionGrid(reg), at = g ? capOf(n, g.cols, g.rows) : -1;
  let moved = false;
  for (const s of placed(R, st)) { const h = s.use.as, p = st.c[h]; if (s.mark === 'stay' || p.r === reg || at < 0) continue; st.c[h] = { ...p, c: at, r: reg }; moved = true; }
  return moved;
}
/* the documents brought up to date with what the nation's steps are now */
export function marksWrite(tx, db, R, near, st, who, M, now) {
  /* what others left at a mark goes along with it to another region */
  const carried = {}; for (const m of Object.values(M)) for (const [id, x] of Object.entries(m)) if (x.u === who.uid && x.x !== undefined) carried[id] = x.x;
  for (const [reg, marks] of Object.entries(M)) {
    const want = mkWant(R, near, st, { uid: who.uid, reg, name: who.name });
    for (const id of Object.keys(want)) if (carried[id] !== undefined && !marks[id]) want[id].m.x = carried[id];
    const r = mkPut(marks, want, who.uid);
    if (r.changed) tx.set(ref(db, reg), { m: kept(r.m), at: now });
  }
}
/* an account is deleted (functions/accounts.js): its marks go from every region, and what stays keeps only its nation's name */
export async function marksForget(db, uid) {
  for (const s of (await db.collection(MK_COL).get()).docs) if (mkGone(marksOf(s), uid, 'x')) await db.runTransaction(async tx => {
    const m = mkGone(marksOf(await tx.get(s.ref)), uid, randomUUID().slice(0, 8)); if (m) tx.update(s.ref, { m: kept(m), at: Date.now() });
  });
}

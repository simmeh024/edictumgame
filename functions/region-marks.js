/* Region marks (docs/region-marks.md): the marks a nation's steps put on its region's map, in one public document a region
   (regionMarks/{reg}, functions/region-marks-core.js), written with the step that changes them (functions/server-steps.js)
   and read by every page of the region. A step may let other nations add one each to its mark (adds):

     markBook/{mark}_{page}   {o: whose mark, l: [a line each, as text]}   the mark's book, BOOK_PAGE lines a page
     markBy/{uid}             {m: {mark: when}}                            the marks an account added one to

   Both are the server's alone: civic op mkBook reads a page of it out. How many there are is with the mark (x.n) and in its
   nation's own state (srvPgOf x), which gives it the figure. */
import { randomUUID } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { BOOK_PAGE, MK_ALL, MK_BOOK, MK_BY, MK_COL, mkFits, mkGone, mkId, mkLine, mkListed, mkOpen, mkPack, mkPut, mkSpan, mkSpotWhy, mkWant, mkWhole } from './region-marks-core.js';
import { ST_ID, stClean, stTrack } from './server-steps-core.js';
import { chatFilterWhy } from './chat-filter.js';
import { eligibility, nationJSON } from './eligibility.js';
import { madeLand, regionGrid, regionLand } from './ca-bases.js';
import { capOf } from './ca-muster-day.js';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const said = w => { try { return JSON.parse(w); } catch { return undefined; } };
const marksOf = s => s && s.exists ? mkOpen(s.get('m'), s.get('w')) : {};
const ref = (db, reg) => db.doc(MK_COL + '/' + reg);
const spansOf = s => s && s.exists && Array.isArray(s.get('s')) ? s.get('s').filter(obj) : [];
const REG = /^[a-z0-9-]{1,40}$/, MARK = /^[\w-]{3,190}$/;
/* the steps that may have a mark, with a place chosen for it */
const placed = (R, st) => Object.values(R.steps).filter(s => s.mark && s.use && s.use.kind === 'hex' && obj(st.c[s.use.as]));

/* the documents a request needs, read before anything is written: the region's own, and that of a region a mark is still in.
   Nothing is read for a nation with no place chosen and none asked for. → {region: its marks}, and beside them (not among
   them) spans, {region: its times}, and all, the marks that stay of every region, for a nation that has one.
   at: the hex asked for, {c, uid}. A mark on it goes when its nation is no more, or was founded anew since: no page shows it */
export async function marksRead(tx, db, R, st, reg, asks = false, at = null) {
  const has = placed(R, st), regs = new Set(has.map(s => st.c[s.use.as].r)); if (asks || regs.size) regs.add(reg);
  const l = [...regs].filter(r => typeof r === 'string' && REG.test(r)), all = has.some(s => s.mark === 'stay');
  const docs = await Promise.all([...l, ...(all ? [MK_ALL] : [])].map(r => tx.get(ref(db, r))));
  const M = Object.fromEntries(l.map((r, i) => [r, marksOf(docs[i])]));
  if (at) for (const [id, x] of Object.entries(M[reg] || {})) if (obj(x) && x.c === at.c && !x.st) {
    const n = x.u === at.uid ? null : x.u ? await tx.get(db.doc('nations/' + x.u)) : null;
    if (x.u === at.uid ? x.f !== st.f : !n || !n.exists || (Number(nationJSON(n).founded) || 0) !== x.f) delete M[reg][id];
  }
  return Object.defineProperties(M, {
    spans: { value: Object.fromEntries(l.map((r, i) => [r, spansOf(docs[i])])) }, all: { value: all ? marksOf(docs[l.length]) : null }, dirty: { value: new Set() } });
}
/* a place asked for, as a step keeps it: {p: {c, r, t, s?, nm?}} or {why}. n: the saved nation, M: marksRead's */
export function marksPlace(R, st, id, c, n, uid, reg, M, now) {
  const s = ST_ID.test(id) && R.steps[id], h = s && s.use && s.use.as, own = new Set((Array.isArray(n.cities) ? n.cities : []).map(x => x && x.c).filter(Number.isInteger));
  if (!h || !obj(c)) return { why: 'choice' };
  const was = obj(st.c[h]) ? st.c[h] : null;
  /* one that keeps its place is placed once */
  if (s.mark === 'stay' && was) return { why: 'open' };
  const more = mkWhole(s.use, c, chatFilterWhy); if (more.why) return more;
  const why = mkSpotWhy({ c: c.c, land: regionLand(reg), made: madeLand(n), cities: own, marks: M[reg], id: mkId(uid, st.f, h) });
  return why ? { why: 'spot_' + why } : { p: { c: c.c, r: reg, t: was && was.t || now, ...more } };
}
/* a time asked for its whole region, begun at once: {p} or {why, until}. M's times are written with its marks */
export function marksSpan(R, near, st, id, who, reg, M, now, span = ms => ms) {
  const s = R.steps[id], k = s.use.as, r = mkSpan(M.spans[reg], { k, uid: who.uid, f: st.f, name: who.name, reg, over: span(s.use.over), v: s.fx[k], w: near && obj(near[k]) ? near[k].m : null }, now);
  if (r.p) { M.spans[reg] = r.l; M.dirty.add(reg); }
  return r;
}
const capital = (n, reg) => { const g = regionGrid(reg); return g ? capOf(n, g.cols, g.rows) : -1; };
/* a mark whose own hex was taken goes back to its capital's (h: its hook). The page says so; it does not count as a move */
export function marksHome(R, st, h, reg, n) {
  const s = placed(R, st).find(x => x.use.as === h && x.mark === 1), p = s && st.c[h], at = capital(n, reg); if (!p || p.r !== reg || at < 0 || p.c === at) return false;
  st.c[h] = { ...p, c: at }; return true;
}
/* a nation that moved to another region takes its marks along, to its new capital's hex, but for those that stay */
export function marksMove(R, st, reg, n) {
  const at = capital(n, reg);
  let moved = false;
  for (const s of placed(R, st)) { const h = s.use.as, p = st.c[h]; if (s.mark === 'stay' || p.r === reg || at < 0) continue; st.c[h] = { ...p, c: at, r: reg }; moved = true; }
  return moved;
}
/* the documents brought up to date with what the nation's steps are now */
export function marksWrite(tx, db, R, near, st, who, M, now) {
  /* what others left at a mark goes along with it to another region */
  const carried = {}; for (const m of Object.values(M)) for (const [id, x] of Object.entries(m)) if (x.u === who.uid && x.x !== undefined) carried[id] = x.x;
  let all = M.all, listed = false;
  for (const [reg, marks] of Object.entries(M)) {
    const want = mkWant(R, near, st, { uid: who.uid, reg, name: who.name });
    for (const id of Object.keys(want)) if (carried[id] !== undefined && !marks[id]) want[id].m.x = carried[id];
    const r = mkPut(marks, want, who.uid);
    const doc = r.changed || M.dirty.has(reg) ? { ...mkPack(r.m), ...(M.spans[reg].length ? { s: M.spans[reg].map(x => obj(x.w) ? { ...x, w: JSON.stringify(x.w) } : x) } : {}), at: now } : null;
    /* one that would not fit stays as it was: the step itself goes on */
    if (doc && mkFits(doc)) tx.set(ref(db, reg), doc);
    if (all) { const a = mkPut(all, mkListed(want, reg), who.uid); if (a.changed) { all = a.m; listed = true; } }
  }
  const l = listed ? { ...mkPack(all), at: now } : null; if (l && mkFits(l)) tx.set(ref(db, MK_ALL), l);
}
/* an account is deleted (functions/accounts.js): its marks go from every region, with their books, and what stays keeps only
   its nation's name, as do its lines in the books of others and the times it set */
export async function marksForget(db, uid) {
  for (const s of (await db.collection(MK_COL).get()).docs) if (mkGone(marksOf(s), uid, 'x') || spansOf(s).some(x => x.u === uid)) await db.runTransaction(async tx => {
    const d = await tx.get(s.ref), m = mkGone(marksOf(d), uid, randomUUID().slice(0, 8)), l = spansOf(d); if (m || l.length) tx.update(s.ref, { ...(m ? mkPack(m) : {}), ...(l.length ? { s: l.map(x => x.u === uid ? { ...x, u: '' } : x) } : {}), at: Date.now() });
  });
  for (;;) { const q = await db.collection(MK_BOOK).where('o', '==', uid).limit(200).get(); if (q.empty) break; const b = db.batch(); for (const x of q.docs) b.delete(x.ref); await b.commit(); }
  await db.doc(MK_BY + '/' + uid).delete();
}

/* ── what other nations add to a mark ── */
export const isMarkOp = op => op === 'mkAdd' || op === 'mkBook';
const SAYS = { gone: 'That is not there any more.', own: 'It is your own: only other nations can.', young: 'Your nation has to be a little older for that.' };
const no = (why, more = {}) => { throw new HttpsError('failed-precondition', SAYS[why], { code: 'mk_' + why, ...more }); };
/* civic ops: mkAdd {r: region, id: mark} → {n: how many now, t: since when yours is there}, of a nation of any region, once a mark;
   mkBook {r, id, p: page} → {n, p, of: pages, l: [{nm, r, t, f?}], t}. rules: functions/server-pages.js spRules */
export async function markOp(db, who, d, rules) {
  const reg = typeof d.r === 'string' && REG.test(d.r) ? d.r : '', id = typeof d.id === 'string' && MARK.test(d.id) ? d.id : '';
  if (!reg || !id) throw new HttpsError('invalid-argument', 'Choose a mark.');
  const by = db.doc(MK_BY + '/' + who.uid), since = s => Number(s.exists && obj(s.get('m')) && s.get('m')[id]) || 0;
  if (d.op === 'mkBook') {
    const [doc, mine] = await db.getAll(ref(db, reg), by), m = marksOf(doc)[id]; if (!m) no('gone');
    const n = Number(m.x && m.x.n) || 0, of = Math.max(1, Math.ceil(n / BOOK_PAGE)), p = Math.min(of - 1, Math.max(0, Math.floor(Number(d.p)) || 0)), b = n ? await db.doc(`${MK_BOOK}/${id}_${p}`).get() : null;
    return { n, p, of, t: since(mine), l: b && b.exists ? (b.get('l') || []).map(said).filter(obj) : [] };
  }
  const L = await rules(); if (!L) no('gone');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: true }), now = Date.now(), [doc, mine] = await Promise.all([tx.get(ref(db, reg)), tx.get(by)]), m = marksOf(doc)[id];
    const at = m && Object.keys(L.rules.steps).find(k => { const s = L.rules.steps[k]; return s.adds && s.use.as === m.k && stTrack(L.rules, k); });
    if (!at || !m.u) no('gone');
    if (m.u === who.uid) no('own');
    const n0 = Number(m.x && m.x.n) || 0; if (since(mine)) return { n: n0, t: since(mine) };
    const ready = e.born + L.rules.steps[at].adds.days * 86400000; if (now < ready) no('young', { readyAt: ready });
    const of = db.doc('srvPgOf/' + m.u), s = await tx.get(of), st = stClean(s.exists ? s.data() : null, m.f); if (!s.exists || s.get('f') !== m.f || !st.d[at]) no('gone');
    const n = n0 + 1, marks = { ...marksOf(doc), [id]: { ...m, x: { n } } };
    tx.update(ref(db, reg), { ...mkPack(marks), at: now });
    tx.set(db.doc(`${MK_BOOK}/${id}_${Math.floor(n0 / BOOK_PAGE)}`), { o: m.u, l: FieldValue.arrayUnion(mkLine(e.n, e.n.reg || e.saved.get('reg') || '', now)) }, { merge: true });
    tx.set(by, { m: { [id]: now } }, { merge: true });
    tx.update(of, { ['x.' + at]: n });
    return { n, t: now };
  });
}

// The World Ranking's arithmetic (jobs/stats/world-rank.mjs makes the ranking; game/edictum.html, wrView, shows it):
// the Monday it counts, every region's rows ranked together, the public documents and their writing.
//
//   rankWorld/meta   {v, at, made, n, per, pages, regs, pit, h: [mark…], p: [Potentia…], nets?: [{r, rg, on, of, v}…]}
//                    at: the count's moment (Monday 00:00 UTC); made: when the job wrote it; pit: the records were read
//                    as they stood at `at` (a point-in-time read), not as they were when the job ran; h and p: every
//                    ranked nation's mark (rankHash of its id) and Potentia, in rank order, so a player finds their
//                    own place without reading a page; pages: how many rankWorld/p<k> there are; nets: the regions by
//                    how connected their joint ventures make them (rankNets), left out when they could not be counted
//   rankWorld/p<k>   {v, at, k, rows: [{r, nm, rg, p, f?}]}: per rows from place (k-1)*per+1, with the rank (ties share
//                    the rank of the first of them), the nation's name, its region's id, its Potentia and its flag
//                    (the flag's JSON, as a string, when it is not too long)
//   rankWorld/top    {v, at, w: {n, e, h}, l: [{n, nm, rg, f?}]}: the ten nations with the highest number after their name
//                    (docs/server-pages.md, Hooks: num), in the words that came with it. Only there once there is one
// No uid is public: the mark is the first 12 hex digits of SHA-256('edictum-world-rank|' + uid), which the page works
// out for its own player (and for its region's nations, to open their pages).
import { createHash } from 'node:crypto';

export const RANK_V = 1, RANK_PER = 50, DAY = 864e5, WEEK = 7 * DAY, SALT = 'edictum-world-rank|', FLAG_MAX = 2500;
/* a Firestore commit takes at most 10 MiB: a page of 50 rows with their flags is well under 200 KB */
const BATCH = 20, META_MAX = 900000;

/* the Monday 00:00 UTC on or before t */
export function monday(t) {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay() + 6) % 7) * DAY;
}
export const rankHash = id => createHash('sha256').update(SALT + id).digest('hex').slice(0, 12);

/* every region's rows ({reg, rows: [{id, nm, p, f}]}, as the game's wrBake gives them) in one list: the highest Potentia
   first, ties sharing the rank of the first of them (1, 2, 2, 4) and listed by name; a nation counted twice keeps its
   first row */
export function rankAll(byReg) {
  const all = [], seen = new Set();
  for (const { reg, rows } of byReg || []) for (const x of Array.isArray(rows) ? rows : []) {
    if (!x || typeof x.id !== 'string' || !x.id || seen.has(x.id)) continue;
    seen.add(x.id);
    let f = '';
    if (x.f && typeof x.f === 'object') { try { f = JSON.stringify(x.f); } catch { f = ''; } if (f.length > FLAG_MAX) f = ''; }
    all.push({ id: x.id, nm: String(x.nm || '').replace(/\s+/g, ' ').trim().slice(0, 40), rg: String(reg || ''), p: Math.max(1, Math.round(Number(x.p) || 1)), f, ...(x.u && Number(x.u.n) > 0 ? { u: { n: Math.floor(Number(x.u.n)), w: x.u.w || {} } } : {}) });
  }
  all.sort((a, b) => b.p - a.p || a.nm.localeCompare(b.nm, 'en') || (a.id < b.id ? -1 : 1));
  let r = 0;
  all.forEach((x, i) => { if (!i || x.p !== all[i - 1].p) r = i + 1; x.r = r; });
  return all;
}

/* the regions by how connected they are (docs/region-ventures.md part 4), from each region's {reg, on, of, open}, as the
   game's wrlNetBake gives it: on of its `of` player nations lie on its largest network of joint ventures, and `open`
   ventures are open. The largest share first (the fractions themselves, not their rounded percents), and between equal
   shares the region with more nations on its network; equal in both, they share the rank of the first of them. A region
   of fewer than NET_MIN player nations (JV_NET.one in the game, as for the honour One Region) is not ranked, since two
   nations and one road would lead the world: it follows with r 0. One without a player nation is left out. */
export const NET_MIN = 6;
export function rankNets(list) {
  const whole = v => Math.max(0, Math.floor(Number(v) || 0));
  const rows = (list || []).filter(x => x && x.reg).map(x => { const of = whole(x.of); return { rg: String(x.reg), on: Math.min(of, whole(x.on)), of, v: whole(x.open) }; }).filter(x => x.of > 0);
  const order = (a, b) => b.on * a.of - a.on * b.of || b.on - a.on, by = (a, b) => order(a, b) || (a.rg < b.rg ? -1 : 1);
  const ranked = rows.filter(x => x.of >= NET_MIN).sort(by), small = rows.filter(x => x.of < NET_MIN).sort(by);
  let r = 0;
  return ranked.map((x, i) => { if (!i || order(ranked[i - 1], x)) r = i + 1; return { r, ...x }; }).concat(small.map(x => ({ r: 0, ...x })));
}

/* the highest numbers of all regions, equal ones by Potentia; null while no nation has one */
export const TOP_MAX = 10;
export function rankTop(all, at) {
  const l = all.filter(x => x.u && x.u.n > 0).sort((a, b) => b.u.n - a.u.n || a.r - b.r).slice(0, TOP_MAX);
  if (!l.length) return null;
  const s = (v, m) => String(v || '').slice(0, m), w = l[0].u.w;
  return { v: RANK_V, at, w: { n: s(w.n, 40), e: s(w.e, 80), h: s(w.h, 80) }, l: l.map(x => ({ n: x.u.n, nm: x.nm, rg: x.rg, ...(x.f ? { f: x.f } : {}) })) };
}

/* the documents for a ranked list */
export function rankDocs(all, { at, made = Date.now(), per = RANK_PER, regs = 0, pit = true, nets = null } = {}) {
  per = Math.max(1, Math.floor(per));
  const pages = [];
  for (let k = 0; k * per < all.length; k++) {
    pages.push({ v: RANK_V, at, k: k + 1, rows: all.slice(k * per, (k + 1) * per).map(x => ({ r: x.r, nm: x.nm, rg: x.rg, p: x.p, ...(x.f ? { f: x.f } : {}) })) });
  }
  const meta = { v: RANK_V, at, made, n: all.length, per, pages: pages.length, regs, pit: !!pit, h: all.map(x => rankHash(x.id)), p: all.map(x => x.p), ...(nets ? { nets } : {}) };
  if (JSON.stringify(meta).length > META_MAX) throw new Error(`the ranking's meta would be ${JSON.stringify(meta).length} bytes, too close to Firestore's 1 MiB limit: split h and p over documents`);
  return { meta, pages, top: rankTop(all, at) };
}

/* the pages first and the meta last, so the meta never names a page that is not written yet; then the pages a smaller
   ranking no longer has */
export async function writeRank(db, { meta, pages, top = null }, prevPages = 0) {
  for (let i = 0; i < pages.length; i += BATCH) {
    const b = db.batch();
    for (const p of pages.slice(i, i + BATCH)) b.set(db.doc('rankWorld/p' + p.k), p);
    await b.commit();
  }
  const t = db.doc('rankWorld/top');
  if (top) await t.set(top); else if (t.get && (await t.get()).exists) await t.delete();
  await db.doc('rankWorld/meta').set(meta);
  const gone = [];
  for (let k = pages.length + 1; k <= prevPages; k++) gone.push(db.doc('rankWorld/p' + k));
  for (let i = 0; i < gone.length; i += BATCH) {
    const b = db.batch();
    for (const ref of gone.slice(i, i + BATCH)) b.delete(ref);
    await b.commit();
  }
  return { written: pages.length + 1, deleted: gone.length };
}

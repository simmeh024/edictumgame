/* Base sieges: the rules (#832; docs/ca-sieges.md; ideas 48, 474, 471 and 457 in the private design document). Pure: it reads
   and writes nothing, and imports nothing but the march rules' distance and how many battalions a
   base's reserve holds.

   A siege is kept in three places, all written by the server:
     - on the hold of the base's hex (functions/ca-fight.js HOLD_COL), sg: {o, b, nm, lv, t, end, due}: the base's nation, the
       base, its name and level as the siege began, when it began and ends, and its due event (kind siege). This one counts;
     - on every march of the besieger that stands there, sg: {nm, lv, t, end}, for its own page; when the siege is over, se:
       {nm, t, how};
     - on the base's document, sg: {by, m, t, end, due}, for its nation's page: who besieges it, with which march; when the
       siege is over and the base stands, sl: {by, t, how}.
   how: one of SIEGE_ENDS.

   A base that falls leaves a ruin in its nation's army record, ru: {[base id]: {c, k, w, nm, lv, t, by, mu?, py}}: where it
   stood, its kind, word, name and level, when it fell and to whom, Muster Day's mark, and the payments it took (each pays
   once, a ruin's too). */
import { marchDist } from './ca-march-core.js';
import { RESERVE_MAX } from './ca-div-core.js';

/* the numbers (functions/ca-config.json): how long a siege is by the base's level; what the base adds to the defence of its
   hex; how long the last stand's survivors have no readiness; the share of a new base's price a ruin costs */
export const SIEGE_CFG = Object.freeze({ hours: 'siege.hours', fort: 'siege.fort', rest: 'siege.rest', again: 'siege.rebuild' });
/* the rules' own hours, by the base's level (1 to 5), while the config has none */
export const SIEGE_HOURS = Object.freeze([2, 4, 6, 9, 12]);
/* whatever shortens a siege (heavy artillery on the hex: #874) never takes it below this share of its hours */
export const SIEGE_LEAST = 0.6;
/* how a siege ends: the final storm took the base, or the last stand held; the besieger was driven off its hex, or left it; or
   the war was over */
export const SIEGE_ENDS = Object.freeze(['fell', 'held', 'relief', 'left', 'peace']);
/* the ruins a nation keeps: as many as it could hold bases (functions/ca-forces.js MAX_BASES), the latest ones */
export const RUINS_MAX = 12;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const val = (vals, k) => (plain(vals) ? vals[k] : undefined);
const byLevel = (v, lv) => (Array.isArray(v) && v.length ? v[Math.min(Math.max(1, Number.isInteger(lv) ? lv : 1), v.length) - 1] : undefined);

/* how many hours the siege of a base at level lv is, on the region's clock. mult: what shortens it (1: nothing does), never
   below SIEGE_LEAST */
export function siegeHours(vals, lv, mult = 1) {
  const set = byLevel(val(vals, SIEGE_CFG.hours), lv), h = fin(set) && set > 0 ? set : byLevel(SIEGE_HOURS, lv);
  return h * Math.min(1, Math.max(SIEGE_LEAST, fin(mult) ? mult : 1));
}
/* what a base at level lv adds to the defence of its own hex (the battle formula's ground bucket); nothing while unset */
export const siegeFort = (vals, lv) => { const x = byLevel(val(vals, SIEGE_CFG.fort), lv); return fin(x) && x > 0 ? x : 0; };
/* the hours the last stand's survivors have no readiness; none while unset */
export const siegeRest = vals => { const x = val(vals, SIEGE_CFG.rest); return fin(x) && x > 0 ? x : 0; };
/* what raising a ruin costs: a share (siege.rebuild) of the price of a new base (functions/ca-bases.js basePrice), each material
   rounded up. The page's cbgPrice answers the same (test/ca-siege.test.mjs) */
export function ruinPrice(price, vals) {
  const x = val(vals, SIEGE_CFG.again), share = fin(x) && x >= 0 ? Math.min(1, x) : 0.5, out = {};
  for (const [r, v] of Object.entries(plain(price) ? price : {})) { const p = Math.ceil(v * share - 1e-9); if (p > 0) out[r] = p; }
  return out;
}

/* the other bases of a nation, nearest to hex c first (then the one founded first): where the divisions of a fallen base go.
   bases: [{id, c, at}]; cols: the grid's width */
export const nearFirst = (bases, c, cols) => (Array.isArray(bases) ? bases : []).filter(b => b && Number.isInteger(b.c))
  .map(b => ({ id: b.id, d: marchDist(c, b.c, cols), at: fin(b.at) ? b.at : 0 })).sort((x, y) => x.d - y.d || x.at - y.at || (x.id < y.id ? -1 : 1)).map(b => b.id);
const inOrder = divs => Object.keys(divs).sort((x, y) => divs[x].n - divs[y].n || (x < y ? -1 : 1));
/* the divisions each base has room for still (lim.divs: what its level holds) */
function rooms(divs, ids, lim) {
  const room = {};
  for (const id of ids) room[id] = (lim && plain(lim.divs) && Number.isInteger(lim.divs[id]) ? lim.divs[id] : 0) - Object.values(divs).filter(d => d.b === id).length;
  return room;
}

/* a layout (functions/ca-div-core.js layoutOf) once base b is gone:
     - its divisions, by number, go to the nearest base with room (near: the other bases, nearest first), wherever they are;
       with no room anywhere they have no base (b ''): they are at the capital until one takes them (homesIn). A division that
       was inside the base has no readiness, and counts it again from `at` + rest (real milliseconds);
     - the battalions in its reserve fall with it.
   → {L: the new layout, moved: [{d, b}], fell: [{m, mk, c}]} */
export function baseGone(L0, { b, near, lim, at, rest = 0, left = Infinity }) {
  const divs = {}, moved = [], bases = L0.bases.filter(x => x !== b), room = rooms(L0.divs, bases, lim), sum = new Map();
  for (const id of inOrder(L0.divs)) {
    const d = L0.divs[id];
    if (d.b !== b) { divs[id] = d; continue; }
    const to = near.find(x => room[x] > 0) || '';
    if (to) room[to]--;
    divs[id] = { ...d, b: to, ...(d.mr ? {} : { rd: { gr: d.rd ? d.rd.gr : 1, p: 0, t: at + rest } }) };
    moved.push({ d: id, b: to });
  }
  const rs = Object.fromEntries(Object.entries(L0.rs).filter(([x]) => x !== b));
  /* the reserve falls as far as the day's losses may go (#849: left units); what is over reaches the nearest base's reserve,
     battered. With no room there, or no other base, it waits for one, as units no battalion names do */
  let more = left, saved = 0;
  for (const sl of L0.rs[b] || []) {
    const kept = {};
    for (const [mk, c] of Object.entries(sl.u)) {
      const k = sl.m + '\n' + mk, gone = Math.min(c, more);
      if (gone > 0) sum.set(k, (sum.get(k) || 0) + gone);
      if (c > gone) kept[mk] = c - gone;
      more -= gone;
    }
    const n = Object.values(kept).reduce((t, c) => t + c, 0), to = near.find(x => (rs[x] || []).length < RESERVE_MAX);
    saved += n;
    if (n && to) { const { rf: _rf, ...rest } = sl; rs[to] = [...(rs[to] || []), { ...rest, u: kept, wc: 0, bt: n }]; }
  }
  const fell = [...sum].filter(([, c]) => c > 0).map(([k, c]) => { const [m, mk] = k.split('\n'); return { m, mk: Number(mk), c }; });
  return { L: { ...L0, divs, rs, bases, home: bases[0] || '' }, moved, fell, saved };
}
/* the divisions with no base, once one of the nation's bases has room for them (a base founded or raised a level, a ruin raised
   again, a division disbanded): by number, to the first base with room. Its readiness stays as it is.
   → {L: the new layout, took: [{d, b}]}; the same layout when nothing changed */
export function homesIn(L0, { lim }) {
  const divs = { ...L0.divs }, room = rooms(divs, L0.bases, lim), took = [];
  for (const id of inOrder(divs)) {
    const d = divs[id];
    if (L0.bases.includes(d.b)) continue;
    const to = L0.bases.find(x => room[x] > 0);
    if (!to) break;
    room[to]--;
    divs[id] = { ...d, b: to };
    took.push({ d: id, b: to });
  }
  return took.length ? { L: { ...L0, divs }, took } : { L: L0, took };
}

/* the ruins of a record with one more, or one less (raised again: the new base keeps its payments, functions/ca-bases.js). The
   payments of one too old to keep go to the oldest that is kept */
export function ruinAdd(ru, id, b, { at, by, pays }) {
  const all = { ...(plain(ru) ? ru : {}), [id]: { c: b.c, k: b.k, w: b.w, nm: b.nm, lv: b.lv, t: at, by, ...(b.mu === true ? { mu: true } : {}), py: (Array.isArray(pays) ? pays : []).slice(-60) } };
  const list = Object.entries(all).sort((x, y) => x[1].t - y[1].t || (x[0] < y[0] ? -1 : 1)), cut = list.slice(0, -RUINS_MAX), kept = Object.fromEntries(list.slice(-RUINS_MAX));
  if (cut.length) { const x = list[cut.length][0]; kept[x] = { ...kept[x], py: [...ruinPays(Object.fromEntries(cut)), ...(kept[x].py || [])].slice(-60) }; }
  return kept;
}
/* every payment the bases took that lie in ruins: each has paid */
export const ruinPays = ru => Object.values(plain(ru) ? ru : {}).flatMap(r => (plain(r) && Array.isArray(r.py) ? r.py : []));
/* every payment the army record itself keeps: the ruins', and those of the alerts it raised (alp: functions/ca-plan.js, #860) */
export const armyPays = A => [...ruinPays(plain(A) ? A.ru : null), ...(plain(A) && Array.isArray(A.alp) ? A.alp.filter(x => typeof x === 'string') : [])];
export const ruinDrop = (ru, id) => Object.fromEntries(Object.entries(plain(ru) ? ru : {}).filter(([x]) => x !== id));

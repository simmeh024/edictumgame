/* Peace by a card, the rules (#848; docs/ca-cards.md; ideas 403 and 446 in the private design document). No import, and nothing here
   reads or writes: the op (functions/ca-peace.js) and the resolver (functions/ca-war-due.js) run it.

   One of two nations at war offers the other peace, on terms: each side keeps the land it holds, but for the hexes the offer names,
   which one of the two hands over, or both. The other side takes it, refuses it, or makes an offer of its own, which takes its place.
     - taken, the war is over at that moment: sealed in both armies' ledgers, with the truce of any peace. The land goes by one land
       deal, which the two games carry out by themselves (functions/land.js). Not handed over in time, the truce falls;
     - refused, or taken back, it is gone;
     - left alone, it takes effect by itself once the other side's time to answer has passed (functions/war-rules.js peaceWaitMs), as
       an offer of peace always has. Not one that asks the other side for land: that one falls after PEACE_ASK hours of the
       region's own time.

   On the war (functions/ca-war-core.js, caWars/{pair}):
     po   what is offered: {u: by whom, at, g: the hexes it hands over itself, k: the hexes it asks for, cv: the map's version they are
          numbered by, x: until when it can be taken, for one that asks for land}
     pr   the last one refused, until the next: {u: who refused it, t, ot: when it was offered}
     pc   the peace it led to has, beside when and how: by who offered it, ok who took it (none: it took effect by itself), ot when it
          was offered, g and k as above, l the land deal, lk when that was carried out */

/* the acts of the op: offered; taken; off: refused by the other side, or taken back */
export const PEACE_ACTS = Object.freeze(['offer', 'take', 'off']);
/* how many hexes one can name, both sides' together; and how long one that asks for land stands, in hours */
export const PEACE_HEX_MAX = 400, PEACE_ASK = 24;
export const PEACE_WHY = Object.freeze({
  ca_pc_bad: 'That is not an offer of peace, nor an answer to one.',
  ca_pc_nation: 'Found your nation first.',
  ca_pc_war: 'The two of you are not at war any more.',
  ca_pc_none: 'That offer does not stand any more.',
  ca_pc_many: 'You sent that nation three offers in the last hour. Wait before you send another.',
  ca_pc_twice: 'Some of that land is promised in another deal.',
  ca_pc_npc: 'A computer nation hands over no land.',
});

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const some = l => Array.isArray(l) && l.length > 0;

/* the hexes of an offer as asked for: whole numbers, none twice; null for anything else */
function cells(v) {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) && v.length <= PEACE_HEX_MAX && v.every(c => Number.isInteger(c) && c >= 0) && new Set(v).size === v.length ? [...v].sort((a, b) => a - b) : null;
}
/* an act as asked for: {d: the other nation, a, g, k, cv: an offer's, t: when the offer it is about was made}, or null */
export function peaceInput(q) {
  if (!plain(q) || typeof q.d !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(q.d) || !PEACE_ACTS.includes(q.a)) return null;
  if (q.a !== 'offer') return fin(q.t) && q.t > 0 ? { d: q.d, a: q.a, t: q.t } : null;
  const g = cells(q.g), k = cells(q.k);
  if (!g || !k || g.length + k.length > PEACE_HEX_MAX || g.some(c => k.includes(c))) return null;
  return { d: q.d, a: q.a, g, k, cv: Number.isInteger(q.cv) && q.cv > 0 && q.cv < 1e6 ? q.cv : 0 };
}

const warOn = (W, t) => plain(W) && W.st === 'war' && t < W.x;
/* does offer po ask the other side for land */
export const peaceAsks = po => plain(po) && some(po.k);
/* the offer that stands at t, or null. wait: how long the side that owes the answer has, for one that takes effect by itself */
export const peaceOffer = (W, t, wait = Infinity) => (warOn(W, t) && plain(W.po) && t < (peaceAsks(W.po) ? W.po.x : W.po.at + wait) ? W.po : null);

/* why nation uid may not do this now, or ''. q: peaceInput's; wait: as above, for who asks: it is playing this very moment */
export function peaceWhy(W, uid, q, now, wait) {
  if (!warOn(W, now) || (uid !== W.a && uid !== W.d)) return 'ca_pc_war';
  const po = peaceOffer(W, now, wait);
  if (q.a === 'offer') return W.po && !po && !peaceAsks(W.po) ? 'ca_pc_war' : '';
  return !po || po.at !== q.t || (q.a === 'take' && po.u === uid) ? 'ca_pc_none' : '';
}
/* the same act sent again, after the first one was written */
export function peaceAgain(W, uid, q, now) {
  if (!plain(W)) return false;
  if (q.a === 'take') return W.st === 'peace' && W.pc.ok === uid && W.pc.ot === q.t;
  if (q.a === 'off') return !W.po && plain(W.pr) && W.pr.u === uid && W.pr.ot === q.t;
  const po = peaceOffer(W, now), same = (a, b) => JSON.stringify(a || []) === JSON.stringify(b);
  return !!po && po.u === uid && same(po.g, q.g) && same(po.k, q.k);
}
/* the war once nation uid has offered one; and once the offer that stands is off. None is written. ask: PEACE_ASK as it passes in the region */
export const peaceOffered = ({ pr: _r, ...W }, uid, { g, k, cv }, now, ask) => ({ ...W, po: { u: uid, at: now, ...(some(g) ? { g } : {}), ...(some(k) ? { k, x: now + ask } : {}), ...(cv && (some(g) || some(k)) ? { cv } : {}) } });
export const peaceOff = ({ po, ...W }, uid, now) => (po.u === uid ? W : { ...W, pr: { u: uid, t: now, ot: po.at } });
/* what the peace keeps of the offer it came from. ok: who took it, or nothing; l: the land deal it goes by */
export const peaceFrom = (po, ok, l) => ({ by: po.u, ot: po.at, ...(ok ? { ok } : {}), ...(some(po.g) ? { g: po.g } : {}), ...(peaceAsks(po) ? { k: po.k } : {}), ...(l ? { l } : {}) });
/* the hexes nation uid hands over by peace pc of war W */
export const peaceGives = (pc, uid) => (plain(pc) && typeof pc.by === 'string' ? (pc.by === uid ? pc.g : pc.k) || [] : []);
/* the land deal it goes by, in the name of who offered it: one for each war (functions/land-rules.js LD_X) */
export const peaceDealId = (W, po) => po.u + '_' + String(W.c).toLowerCase() + 'p';
/* nation uid has offered one that asks for no land, and it stands: until it is answered or taken back, its side holds its fire */
export const peaceBy = (W, uid, now) => { const po = peaceOffer(W, now); return !!po && po.u === uid && !peaceAsks(po); };
/* an offer that asks for no land stands in its side's record as one of today's does, for all that reads the two (functions/war-rules.js
   warOf): the side that made it holds its fire, and it takes effect by itself. Not in a war with a computer nation, which has no
   record. → {mine, them}, the records themselves left as they are */
export function peaceStands(W, uid, mine, d, them) {
  const po = plain(W) && W.st === 'war' && plain(W.po) && !peaceAsks(W.po) ? W.po : null;
  if (!po || !them || uid.startsWith('npc-') || d.startsWith('npc-')) return { mine, them };
  const lay = (n, id) => { const p = plain(n && n.peace) ? n.peace : {}; return { ...(n || {}), peace: { ...p, [id]: Math.max(fin(p[id]) ? p[id] : 0, po.at) } }; };
  return po.u === uid ? { mine: lay(mine, d), them } : { mine, them: lay(them, uid) };
}

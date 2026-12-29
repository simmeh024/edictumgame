/* Computer nations' armies, the rules (#810; docs/ca-npc-armies.md; ideas 486, 30, 106, 350 and 442 in the private design
   document). Pure: nothing here reads or writes a database (functions/ca-npc.js does).

   A computer nation has no saved record: the game works everything about it out from its founding papers, and so does the
   server, from the same papers (functions/civic-data.json) and the ground the build measured for it (functions/ca-npc-land.json,
   tools/npc-land.mjs: its capital, its cities and its land). From those come:

     its people       npcPopAt, the game's popNow of a computer nation
     its army number  npcArmy, the game's armyRaw: what nations/{uid}.army is for a player. Ten times it, rounded, is its
                      brigades. The game adds what its buildings give its army; the server cannot see those, and leaves it out
     its roster       npcRoster: as many units as Muster Day gives a player of as many brigades, in divisions of npc.division
                      units, at as many bases as a nation of its people may hold and one more (a player's: Muster Day's free
                      one), each raised as far as its divisions need
     its tier         npcTier: by its people (npc.tier.people). In a real region it is also at most one above the median
                      player's there, and at most one for every npc.tier.days days since its army was mustered. The part of its
                      units npc.tier.modern says is of that tier, the rest of the one below
     its models       npcModel, npcDesign: a design of each office for each tier, offensive, balanced or defensive by how
                      martial it is, with its combat sections raised by how far its science is
     its record       npcRec: a saved record as the battle rules read one (functions/war-rules.js warOf, functions/ca-fight.js
                      landStays), which is all a march against it needs

   npcGrow then makes a layout (functions/ca-div-core.js layoutOf) into the roster: all at once on the day it is mustered,
   and later a few units at a time (npc.refill.share), so losses heal slowly. */
import { readFileSync } from 'node:fs';
import { WORKSHOPS, modelOf, modelsAt } from './ca-models.js';
import { SECTIONS, markOf } from './ca-designs.js';
import { SEC_COMBAT, secBonus } from './ca-section-core.js';
import { DIVS_MAX, capOf, divDeliver, divSlots, slotCount } from './ca-div-core.js';
import { MUSTER_SHOPS, brigadesOf } from './ca-muster.js';
import { homesIn } from './ca-siege-core.js';
import { marchDist } from './ca-march-core.js';
import { EXILE_ID } from './exile-npc.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the config's numbers (functions/ca-config.json, part ca1), and those it shares with players */
export const NPC_CFG = Object.freeze({ people: 'npc.tier.people', days: 'npc.tier.days', modern: 'npc.tier.modern', division: 'npc.division', hours: 'npc.refill.hours', share: 'npc.refill.share', base: 'npc.base.days' });
export const NPC_KEYS = Object.freeze([...Object.values(NPC_CFG), 'muster.perBrigade', 'muster.mix', 'muster.exp', 'bases.popFor', 'bases.gap', 'bases.level.divisions', 'bases.level.slots', 'div.slots', 'battalion.max', 'ready.points']);
/* the most bases one has: a player's summary holds no more (functions/ca-forces.js MAX_BASES) */
export const NPC_BASES_MAX = 6;
/* a hex this near a player's capital, and nearer it than the computer nation's, is taken as the player's core */
export const NPC_CORE = 2;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const num = v => (fin(v) ? v : 0);
const up = x => Math.ceil(x - 1e-9);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const isNpc = id => typeof id === 'string' && id.startsWith('npc-');

/* ── who they are ── */

/* the computer nations by region, the Forbidden Reach's among them, each {id, name, s, pol, pop, room, reg}. The exiles of
   Haalesh (functions/exile-npc.js) join the list while the server runs, with no ground of their own: they have no army here */
const ALL = [...(DATA.regions || []), ...(DATA.hidden ? [DATA.hidden] : [])];
const BY_REG = new Map(ALL.map(R => [R.id, Object.freeze((R.npcs || []).filter(n => n.id !== EXILE_ID).map(n => Object.freeze({ ...n, reg: R.id })))]));
const BY_ID = new Map([...BY_REG.values()].flat().map(n => [n.id, n]));
export const npcsOf = reg => BY_REG.get(reg) || [];
/* one of a region's, or null */
export const npcOf = (id, reg) => { const x = BY_ID.get(id); return x && (reg === undefined || x.reg === reg) ? x : null; };

/* where they stand: {cap, cities: [hex], land: [hex], nearest the capital first, the capital itself first}, or null. The file is
   read on the first question only */
let groundFile = null;
export function npcGround(id) {
  const x = BY_ID.get(id);
  if (!x) return null;
  if (!groundFile) groundFile = JSON.parse(readFileSync(new URL('./ca-npc-land.json', import.meta.url), 'utf8'));
  const g = groundFile.regions && groundFile.regions[x.reg] ? groundFile.regions[x.reg][id] : null;
  return Array.isArray(g) ? { cap: g[0], cities: g[1], land: g[2] } : null;
}
const gridOf = reg => { const R = ALL.find(r => r.id === reg); return R ? { cols: R.cols, rows: R.rows } : null; };

/* its people now, in millions (the game's popNow of a computer nation, game/parts/js/0120-migration.js) */
export function npcPopAt(x, now) {
  const P0 = Math.max(0.1, num(x.pop) * DATA.npcPop), K = P0 * (num(x.room) || 1.5), t = Math.max(0, now - DATA.npcEpoch) / 864e5;
  return K / (1 + (K - P0) / P0 * Math.exp(-0.012 * t));
}
/* its budget by its standing (the game's npcBudget, game/parts/js/0040-helpers.js) and, from it, its army number (armyRaw,
   0050-war-alliances-and-spies.js); test/ca-npc.test.mjs holds both to the game's own */
export function npcBudget(s) {
  return { admin: 4 + s.corrupt / 12, defence: 2 + s.mil / 6, edu: 2 + s.edu / 8, env: 1 + s.env / 10, health: 2 + s.health / 8, commerce: 2 + s.econ / 12, aid: 1 + (100 - s.mil) / 30, law: 2 + s.safety / 12,
    transport: 2 + s.env / 20 + s.equal / 20, equality: 1 + s.equal / 10, spirit: 0.5 + s.relig / 10, welfare: 1 + s.equal / 10 + s.tax / 20 };
}
export const NPC_ARMY_LAWS = Object.freeze({ conscription: 1.15, militaryAcademy: 1.1, militaryCorruption: 0.85, obsoleteEquipment: 0.85 });
export function npcArmy(x, now) {
  const b = npcBudget(x.s), tot = Object.values(b).reduce((a, v) => a + v, 0) || 1, def = b.defence / tot * 100, laws = new Set(x.pol || []);
  const law = Object.entries(NPC_ARMY_LAWS).reduce((m, [k, v]) => (laws.has(k) ? m * v : m), 1);
  return Math.sqrt(Math.max(0.1, npcPopAt(x, now))) * (0.4 + 1.2 * x.s.mil / 100) * (0.6 + def / 15) * (0.85 + x.s.sci / 300) * law;
}
/* a nation's army number as the referee has it: a player's last save declared it (snap: its nations/ document), a computer
   nation's is worked out */
export const armyNumber = (id, snap, now) => { const x = isNpc(id) ? npcOf(id) : null; return x ? npcArmy(x, now) : snap && snap.exists ? snap.get('army') : undefined; };

/* its saved record, as the rules of a war and a battle read a player's, or null for one with no army here (or of another region).
   mine: the record of the nation asking, uid: whose. Its side of a peace is always the player's own: it agrees to every one */
export function npcRec(id, reg, mine, uid) {
  const x = npcOf(id, reg), g = x ? npcGround(id) : null, grid = x ? gridOf(reg) : null;
  if (!g || !grid) return null;
  const at = mine && plain(mine.peace) && fin(mine.peace[id]) ? mine.peace[id] : 0;
  return { npc: true, name: x.name, founded: 0, loc: { r: Math.floor(g.cap / grid.cols), c: g.cap % grid.cols }, cities: g.cities.map(c => ({ c })), policies: Object.fromEntries((x.pol || []).map(p => [p, true])),
    ...(at && uid ? { peace: { [uid]: at } } : {}) };
}

/* ── its tier, its models and its designs ── */

/* the highest tier both offices have models of: a tier joins as the catalogue takes it (functions/ca-models.json) */
export const NPC_TIER_TOP = (() => { let t = 1; while (MUSTER_SHOPS.every(w => modelsAt(w, t + 1).length)) t++; return t; })();
/* reach: the Forbidden Reach, where every tier there is may be met at once; since: when the region's computer nations were
   mustered; median: the tier of the region's median player */
export function npcTier(x, now, { vals, reach = false, since = now, median = 1 }) {
  const people = npcPopAt(x, now) * 1e6, need = Array.isArray(vals[NPC_CFG.people]) ? vals[NPC_CFG.people] : [];
  let t = Math.min(NPC_TIER_TOP, 1 + need.filter(p => fin(p) && people >= p).length);
  if (!reach) {
    const days = vals[NPC_CFG.days];
    t = Math.min(t, 1 + (fin(days) && days > 0 ? Math.floor(Math.max(0, now - since) / (days * 864e5)) : 0), Math.max(1, Math.floor(num(median)) || 1) + 1);
  }
  return Math.max(1, t);
}
/* the tier of a region's median player: tiers, each player's highest (the lower of the two in the middle); 1 with no player */
export function medianTier(tiers) {
  const t = (Array.isArray(tiers) ? tiers : []).filter(x => Number.isInteger(x) && x > 0).sort((a, b) => a - b);
  return t.length ? t[Math.floor((t.length - 1) / 2)] : 1;
}
/* its model of an office at a tier: how martial it is chooses the role */
export function npcModel(x, w, t) {
  const list = modelsAt(w, t), role = r => list.find(m => m.role === r), mil = num(x.s && x.s.mil);
  const M = (mil >= 60 ? role('offensive') : mil <= 40 ? role('defensive') : role('balanced')) || role(mil >= 50 ? 'offensive' : 'defensive') || role('balanced') || list[0];
  return M ? modelOf(M.id) : null;
}
/* the preset design of a model: as drawn at tier I (the blueprint every nation has), and from tier II with each combat section
   at the level its science reaches, 0, 1 or 2. As drawn too while the sections' numbers are not set → a design record */
export function npcDesign(x, w, M, vals) {
  const lv = M.tier > 1 ? clamp(Math.floor(num(x.s && x.s.sci) / 34), 0, 2) : 0;
  let sec = Array.from({ length: SECTIONS }, (_, i) => (i < SEC_COMBAT ? lv : 0)), sb = lv ? secBonus(vals, sec) : 0;
  if (!fin(sb)) { sec = Array(SECTIONS).fill(0); sb = 0; }
  const mark = markOf(sec);
  return { ws: w, br: WORKSHOPS[w].branch, tier: M.tier, m: M.id, sec, mark, mk: { [mark]: { sb, sec: sec.slice() } } };
}

/* ── its roster ── */

/* what it should have now. → {b: brigades, u: units, tier, want: [{m, mk, c, tier, rec}], d: divisions, each: units a division,
   n: bases, lv: their level, gr: its divisions' readiness grade, x: the experience band they start in} */
export function npcRoster(x, now, opt) {
  const { vals } = opt, b = brigadesOf(npcArmy(x, now)), u = Math.max(1, up(b * vals['muster.perBrigade'])), tier = npcTier(x, now, opt);
  const mix = vals['muster.mix'].map(v => Math.max(0, num(v))), all = mix.reduce((a, v) => a + v, 0) || 1, tanks = Math.round(u * mix[1] / all), modern = clamp(num(vals[NPC_CFG.modern]), 0, 1), want = [];
  MUSTER_SHOPS.forEach((w, i) => {
    const c = i ? tanks : u - tanks, top = tier > 1 ? Math.min(c, up(c * modern)) : c;
    for (const [t, k] of [[tier, top], [tier - 1, c - top]]) {
      const M = k > 0 && t > 0 ? npcModel(x, w, t) : null;
      if (!M) continue;
      const rec = npcDesign(x, w, M, vals);
      want.push({ m: M.id, mk: rec.mark, c: k, tier: t, rec });
    }
  });
  const holds = vals['bases.level.divisions'], people = npcPopAt(x, now) * 1e6, most = Math.min(NPC_BASES_MAX, 1 + (vals['bases.popFor'] || []).filter(p => people >= p).length);
  let d = clamp(up(u / Math.max(1, num(vals[NPC_CFG.division]))), 1, DIVS_MAX);
  const n = Math.min(most, d);
  let lv = 1;
  while (lv < holds.length && holds[lv - 1] * n < d) lv++;
  d = Math.min(d, holds[lv - 1] * n);
  return { b, u, tier, want, d, each: up(u / d), n, lv, gr: clamp(1 + Math.floor(num(x.s && x.s.mil) / 25), 1, 4), x: vals['muster.exp'] };
}

/* where its next base stands: the first hex of its land, nearest its capital, that is not the capital, a city or shut (land a
   player holds, a free city, a hex held in the field), nor in the core round a player's capital, and stands at least the gap from
   every base. Its first base, where the gap leaves no such hex, stands closer to another. → the hex, or -1 */
export function npcSpot({ ground, cols, shut, caps, bases, gap, first = false }) {
  const no = new Set([ground.cap, ...ground.cities]), B = (bases || []).map(b => b && b.hex).filter(Number.isInteger), far = (c, list) => list.reduce((m, h) => Math.min(m, marchDist(c, h, cols)), Infinity);
  const ok = ground.land.filter(c => { if (no.has(c) || (shut && shut.has(c))) return false; const o = far(c, caps || []); return !(o <= NPC_CORE && o <= marchDist(c, ground.cap, cols)); });
  const at = d => { const c = ok.find(h => far(h, B) >= d); return c === undefined ? -1 : c; };
  const c = at(Math.max(1, num(gap)));
  return c < 0 && first ? at(1) : c;
}

/* ── the roster filled ── */

const total = L => Object.values(L.divs).reduce((t, d) => t + d.s.reduce((a, s) => a + slotCount(s), 0), 0) + Object.values(L.rs).reduce((t, l) => t + l.reduce((a, s) => a + slotCount(s), 0), 0)
  + Object.values(L.loose || {}).reduce((t, a) => t + Object.values(a).reduce((x, c) => x + c, 0), 0);
const heldOf = (L, m) => Object.values(L.divs).reduce((t, d) => t + d.s.reduce((a, s) => a + (s.m === m ? slotCount(s) : 0), 0), 0) + Object.values(L.rs).reduce((t, l) => t + l.reduce((a, s) => a + (s.m === m ? slotCount(s) : 0), 0), 0)
  + Object.values((L.loose || {})[m] || {}).reduce((x, c) => x + c, 0);

/* a layout taken towards its roster R (npcRoster's). lim: functions/ca-divisions.js divLimits; budget: the units that may come in
   now; shut: the bases that take none (besieged); newId: a new division's id; rd: a new division's readiness; tierOf: a model's tier.
   Its divisions with no base go to one with room first. Then units come in, the model furthest behind first, spread over the
   divisions at home, forming the divisions it is short of; with the roster full, the oldest models make way for the newest, as
   many at a time. → {L, built: [{m, mk, c}], gone: [{m, mk, c}], formed: [id]} */
export function npcGrow(L0, { R, lim, budget, shut = new Set(), newId, now, rd, tierOf }) {
  let L = homesIn(L0, { lim: { ...lim, divs: Object.fromEntries(Object.entries(lim.divs).map(([b, n]) => [b, shut.has(b) ? 0 : n])) } }).L;
  const built = new Map(), gone = new Map(), formed = [], note = (M, m, mk, c) => M.set(m + '\n' + mk, (M.get(m + '\n' + mk) || 0) + c);
  const open = L.bases.filter(b => !shut.has(b)), room = b => (lim.divs[b] || 0) - Object.values(L.divs).filter(d => d.b === b).length;
  const out = () => ({ L, built: [...built].map(([k, c]) => { const [m, mk] = k.split('\n'); return { m, mk: Number(mk), c }; }), gone: [...gone].map(([k, c]) => { const [m, mk] = k.split('\n'); return { m, mk: Number(mk), c }; }), formed });
  if (!open.length || !(budget > 0)) return out();
  const have = total(L), come = Math.max(0, Math.min(budget, R.u - have));
  /* the divisions so many units fill: the ones it is short of are formed, each at the base with the most room */
  for (let n = Object.keys(L.divs).length, want = Math.min(R.d, up((have + come) / R.each)); come > 0 && n < want; n++) {
    const b = open.filter(x => room(x) > 0).sort((p, q) => room(q) - room(p) || open.indexOf(p) - open.indexOf(q))[0];
    if (!b) break;
    const id = newId(), num1 = Object.values(L.divs).reduce((m, d) => Math.max(m, d.n), 0) + 1;
    L = { ...L, divs: { ...L.divs, [id]: { b, n: num1, at: now, ...(num1 === 1 ? { g: true } : {}), rd: { ...rd, t: now }, s: [] } } };
    formed.push(id);
  }
  const home = () => Object.keys(L.divs).filter(id => !L.divs[id].mr && open.includes(L.divs[id].b)).sort((p, q) => L.divs[p].n - L.divs[q].n || (p < q ? -1 : 1));
  const of = (id, m) => L.divs[id].s.reduce((t, s) => t + (s.m === m ? slotCount(s) : 0), 0);
  const place = (id, m) => { const D = L.divs[id], cap = capOf(lim, m); return D.s.reduce((t, s) => t + (s.m === m ? Math.max(0, cap - slotCount(s)) : 0), 0) + Math.max(0, divSlots(lim, D) - D.s.length) * cap; };
  /* c units of a wanted model in: at most each division's share at a time, to the one with the fewest of it */
  const bring = (W, c) => {
    const each = Math.max(1, up(W.c / Math.max(1, Object.keys(L.divs).length)));
    while (c > 0) {
      const id = home().filter(x => place(x, W.m) > 0).sort((p, q) => of(p, W.m) - of(q, W.m))[0];
      const n = id ? Math.min(c, place(id, W.m), Math.max(1, each - of(id, W.m))) : c, r = divDeliver(L, { b: id ? L.divs[id].b : open[0], d: id || '', m: W.m, mk: W.mk, c: n }, lim);
      L = r.L; note(built, W.m, W.mk, n); c -= n;
    }
  };
  let left = come;
  for (const W of R.want.map(w => ({ ...w, need: w.c - heldOf(L, w.m) })).sort((p, q) => q.need - p.need)) {
    const c = Math.min(left, Math.max(0, W.need));
    if (c > 0) { bring(W, c); left -= c; }
  }
  /* short of units, though of no model it wants (it lost old ones it is over with): the newest come in */
  if (left > 0 && R.want.length) { bring(R.want[0], left); left = 0; }
  /* the roster is full: the oldest models make way for the newest it is short of */
  let swap = come > 0 ? 0 : budget;
  while (swap > 0) {
    const W = R.want.map(w => ({ ...w, need: w.c - heldOf(L, w.m) })).filter(w => w.need > 0).sort((p, q) => q.tier - p.tier || q.need - p.need)[0];
    if (!W) break;
    const over = m => { const w = R.want.find(y => y.m === m); return heldOf(L, m) - (w ? w.c : 0); };
    const from = home().flatMap(id => L.divs[id].s.map((s, i) => ({ id, i, s, t: tierOf(s.m) }))).filter(y => y.t > 0 && y.t < W.tier && lim.cat[y.s.m] && lim.cat[y.s.m].branch === W.rec.br && over(y.s.m) > 0).sort((p, q) => p.t - q.t || L.divs[p.id].n - L.divs[q.id].n)[0];
    if (!from) break;
    /* a division with no place for the new model gives up the whole battalion for it */
    const size = slotCount(from.s), n = place(from.id, W.m) > 0 ? Math.min(swap, size, over(from.s.m), W.need) : size, D = L.divs[from.id], u = { ...from.s.u };
    let k = n;
    for (const mk of Object.keys(u).sort((a, b) => a - b)) { const c = Math.min(k, u[mk]); if (!c) continue; note(gone, from.s.m, Number(mk), c); u[mk] -= c; if (!u[mk]) delete u[mk]; k -= c; }
    L = { ...L, divs: { ...L.divs, [from.id]: { ...D, s: Object.keys(u).length ? D.s.map((s, i) => (i === from.i ? { ...s, u } : s)) : D.s.filter((_, i) => i !== from.i) } } };
    const r = divDeliver(L, { b: D.b, d: from.id, m: W.m, mk: W.mk, c: n }, lim);
    L = r.L; note(built, W.m, W.mk, n); swap -= n;
  }
  return out();
}

// GENERATED from functions/ca-march-core.js and functions/ca-models.json by tools/ca-march-lazy.mjs: do not edit. After changing either, run
//   node tools/ca-march-lazy.mjs
// The march rules of Operation Citadel Ares as a lazy page (docs/ca-marches.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).camarchcore=function(G){
'use strict';
const {} = G;
/* Marches: the rules (#825; docs/ca-marches.md; ideas 139, 140, 141, 435, 470 and 493 in the private design document).
   One pure module, with no import, no clock and no Firebase: the server runs it (functions/ca-march.js sets a march out,
   functions/ca-march-due.js handles it on the way), and so does the game (game/lazy/camarchcore.js, written from this file
   by node tools/ca-march-lazy.mjs), so a page never shows a march time the server would work out differently.

   An attack is a march (idea 139). A division leaves its base, travels along a route hex by hex, and the battle is fought
   when it arrives (#828). The route is stored with the time it reaches each hex:
     h   [hex…]    the route, from the base's hex to the target. Each hex is next to the one before on the game's grid: odd
                   rows shifted half a hex, and no step from the east edge to the west (the game's MAP.nbr, marchNbrs)
     g   'oeest…'  the ground of each hex, one letter each (MARCH_GROUND)
     at  [ms…]     when it reaches each hex: at[0] is when it set out, the last when it arrives

   Speed (idea 140). Hexes an hour by branch and tier: the config's march.speed.<branch>, given for tiers I, V and X and on
   a straight line between them. A division marches at the pace of its slowest unit. (The tracks and the engine add 5% a
   level once the Design Bureau's sections raise them, #815; readiness grades add nothing to speed yet.)

   The ground (ideas 141, 470, 493). Each leg takes the time of the hex it enters:
     o  your own land: its roads make land units march.road (1.5×) faster, and Rapid Mobilisation, the rail, march.rail (2×)
     f  a friendly nation's land, passed through on its roads (#925): march.road
     t  a sea tunnel of yours, under the water: march.road, and no sea crossing
     e  enemy land, and h, a hex held in the field (#831): as it is
     s  shallow sea: as it is, at most march.sea hexes in a row, and never deep sea. Until the navy comes (part 2) a march
        that crossed water fights with today's sea-crossing penalty (#828: 25% less, none with a navy)
   Whose land a hex is, the game works out from every nation's record (territory()); the server knows no such map, so it
   checks what it can read for itself (marchCheck: the grid, land and sea, the tunnels) and takes the rest from the game,
   as it does for a military base (functions/ca-bases.js).

   When the ground changes on the way (a post, a crater, a flood, a hex changing hands), the resolver works out the time
   left again (idea 435, marchAgain): what is behind stays as it was, the leg under way keeps the share already done, and
   the rest is timed on the new ground.

   Times run on the region clock: scale(ms) is the region's (functions/forbidden.js regionMs: the Forbidden Reach runs at
   four times the speed).

   The march rules (#827; ideas 144, 145, 458, 466, 467 and 470):
     - a march passes only through your own land, hexes you hold, the land of a nation you are at war with, friendly land
       (#925, below), your sea tunnels and shallow sea (marchRules);
     - a march to a hex you hold is a move; one to enemy land is an attack, whose last step starts from a hex you hold (the
       target borders it). An attack spends one readiness point and reserves a place in the conquest cap when it sets out;
     - a recall before half the way gives back half the readiness spent, rounded up, and nothing after (marchShare,
       marchRefund); a march comes home the way it came, in the time it took (marchHome);
     - at arrival, an attack whose target is now yours becomes a move, and one whose target passed to a nation you are not
       at war with stops on the last hex it holds (marchStopAt), with its readiness back;
     - a defending division that reaches the target first defends dug in (marchDugIn, for the battle, #828);
     - a change of hands is seen from each march's own side (marchOwned): its own land, a host's, or another's.

   Passage (#925; ideas 679, 681, 682 and 692). Whose land is open to a nation's armies is a map of its own (passMap): its own
   land and the hexes it holds, the land of a nation at war with it, and friendly land. A nation is friendly while the two
   share an alliance, of any type, and are not at war with each other. A march goes through friendly land by its roads, and
   never fights, ends or stops there; the nation whose land it is, its host, is named for every such hex as an enemy is.
   Every other nation's land is closed. A route goes round it, and passAsk says what that costs: whose land the straight way
   crosses, and how much sooner it is there. Such a nation can be asked to let them over some of its hexes for a time (#927,
   functions/ca-ask-core.js); what is still on its way there when that is over clears the land (marchClear).

   Range (#829; idea 468: "a range table stands beside the speeds"). Hexes from its base a division reaches, by branch and
   tier: the config's march.range.<branch>, given for tiers I, V and X like the speeds. A division reaches as far as its
   shortest-ranged unit (marchRange), counted in hexes on the grid without crossing the map's east edge, as a march goes
   (marchDist). It defends the hexes in range of its base (#829). Beyond its range from its base it is out of supply
   (marchSupply, #831) and fights with the config's battle.supply less, counted once whatever the cause.

   Holding a hex (#831; ideas 142, 468 and 470). A division that won its battle stands on the hex it took (marchAt) and
   holds it in the field (hd). From there it marches on, or it is ordered home: a march from the hex it stands on starts at
   that hex, and its way home is the way it came, all the way back to its base (hb: the time from its first hex home). */

const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const fin = x => typeof x === 'number' && Number.isFinite(x);

/* the ground a route crosses, one letter a hex. A letter is added, never renamed: every march stores them */
const MARCH_GROUND = Object.freeze({ o: 'your own land', f: 'friendly land', t: 'a sea tunnel', e: 'enemy land', h: 'a hex held in the field', s: 'shallow sea' });
/* the letters a hex of land may have (made land, reclaimed from shallow sea, included) */
const GROUND_LAND = 'ofeh';
/* the branches a division marches with, and the tiers march.speed.* gives a speed for */
const MARCH_BRANCHES = Object.freeze(['infantry', 'artillery', 'tanks']);
const MARCH_TIER_AT = Object.freeze([1, 5, 10]);
/* the config's entries (functions/ca-config.json, part ca1), and the values a march takes where one is missing */
const MARCH_KEYS = Object.freeze({
  speed: Object.freeze({ infantry: 'march.speed.infantry', artillery: 'march.speed.artillery', tanks: 'march.speed.tanks' }),
  range: Object.freeze({ infantry: 'march.range.infantry', artillery: 'march.range.artillery', tanks: 'march.range.tanks' }),
  road: 'march.road', rail: 'march.rail', sea: 'march.sea', max: 'march.max',
});
const MARCH_DEF = Object.freeze({
  speed: Object.freeze({ infantry: Object.freeze([2, 4, 8]), artillery: Object.freeze([2, 5, 10]), tanks: Object.freeze([3, 6, 12]) }),
  range: Object.freeze({ infantry: Object.freeze([12, 24, 48]), artillery: Object.freeze([12, 30, 60]), tanks: Object.freeze([18, 36, 72]) }),
  road: 1.5, rail: 2, sea: 3, max: 120,
});
const HOUR_MS = 3600000;
/* the most hexes one change of the ground names */
const GROUND_MAX = 30;
/* why a route is refused, by its code. The server sends the line; the page says the same before it asks */
const MARCH_WHY = Object.freeze({
  ca_mar_route: 'That route is not a line of hexes, each next to the one before.',
  ca_mar_map: 'That route leaves the map.',
  ca_mar_from: 'A march sets out from its division’s base, or from the hex it stands on.',
  ca_mar_hold: 'No division of yours holds that hex in the field.',
  ca_mar_long: 'That route is longer than a march may go.',
  ca_mar_ground: 'That route’s ground does not match the map.',
  ca_mar_deep: 'A march cannot cross deep sea until the navy comes.',
  ca_mar_sea: 'A march may cross only a few hexes of shallow sea in a row.',
  ca_mar_tunnel: 'That is not a sea tunnel of yours.',
  ca_mar_to: 'A march ends on land.',
  ca_mar_slow: 'That division has no units to march with.',
  ca_mar_pass: 'A march passes only through your own land, hexes you hold, friendly land, and the land of a nation you are at war with.',
  ca_mar_stay: 'A march only passes through friendly land: it never ends there.',
  ca_mar_border: 'An attack starts from a hex you hold: its target must border your land.',
  ca_mar_owner: 'Every hex of another nation on the way needs the nation it belongs to.',
  ca_mar_foes: 'That route crosses the land of too many nations.',
});
/* the two kinds of march (idea 470): an attack, on enemy land, and a move, to a hex you hold. A kind is added, never
   renamed: every march stores it */
const MARCH_KIND = Object.freeze({ at: 'an attack', mv: 'a move' });
/* the ground a march may set out over, and the ground you hold */
const MARCH_PASS = 'oftehs';
const MARCH_HOLD = 'oh';
/* the most nations whose land one route crosses: of those at war with the marcher, and of its hosts */
const MARCH_FOES_MAX = 6;
/* a recall gives readiness back only before this share of the way (idea 458) */
const MARCH_HALF = 0.5;
const uidOk = u => typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* the march values out of the config: get(key) gives an entry's value (undefined for none) */
function marchCfg(get) {
  const v = k => (typeof get === 'function' ? get(k) : undefined);
  const speed = {}, range = {};
  for (const b of MARCH_BRANCHES) {
    const x = v(MARCH_KEYS.speed[b]), y = v(MARCH_KEYS.range[b]);
    speed[b] = Array.isArray(x) && x.length === 3 && x.every(n => fin(n) && n > 0) ? x.slice() : MARCH_DEF.speed[b].slice();
    range[b] = Array.isArray(y) && y.length === 3 && y.every(n => fin(n) && n > 0) ? y.slice() : MARCH_DEF.range[b].slice();
  }
  const pos = (k, d) => { const x = v(k); return fin(x) && x > 0 ? x : d; };
  const whole = (k, d, lo) => { const x = v(k); return Number.isInteger(x) && x >= lo ? x : d; };
  return { speed, range, road: pos(MARCH_KEYS.road, MARCH_DEF.road), rail: pos(MARCH_KEYS.rail, MARCH_DEF.rail), sea: whole(MARCH_KEYS.sea, MARCH_DEF.sea, 0), max: whole(MARCH_KEYS.max, MARCH_DEF.max, 1) };
}

/* hexes an hour at a tier, from the speeds for tiers I, V and X: on a straight line between them */
function tierSpeed(s, tier) {
  const t = Math.min(10, Math.max(1, Math.round(Number(tier)) || 1)), [a, b, c] = s;
  return t <= 5 ? a + (b - a) * (t - 1) / 4 : b + (c - b) * (t - 5) / 5;
}

/* units in a battalion (a slot record, functions/ca-div-core.js: u = {[mark]: count}) */
const unitsIn = s => Object.values(s && s.u && typeof s.u === 'object' ? s.u : {}).reduce((a, n) => a + (Number.isInteger(n) && n > 0 ? n : 0), 0);

/* a division's pace: its slowest unit's speed. slots: its battalions; cat: the models, {id: {branch, tier}}; cfg: marchCfg's;
   rapid: the nation has Rapid Mobilisation. → {sp, m, branch, tier, road, rail, rapid}: sp 0 when it has no unit that can
   march */
function marchPace(slots, cat, cfg, rapid = false) {
  let best = null;
  for (const s of Array.isArray(slots) ? slots : []) {
    if (!s || !unitsIn(s) || typeof s.m !== 'string' || !has(cat, s.m)) continue;
    const M = cat[s.m];
    if (!M || !has(cfg.speed, M.branch)) continue;
    const sp = tierSpeed(cfg.speed[M.branch], M.tier);
    if (!best || sp < best.sp || (sp === best.sp && s.m < best.m)) best = { sp, m: s.m, branch: M.branch, tier: M.tier };
  }
  return { ...(best || { sp: 0, m: '', branch: '', tier: 0 }), road: cfg.road, rail: Math.max(cfg.rail, cfg.road), rapid: !!rapid };
}

/* a division's range in hexes from its base (#829): its shortest-ranged unit's, by branch and tier, from the ranges for tiers
   I, V and X (on a straight line between them, as the speeds). units: [{branch, tier, count}]; cfg: marchCfg's. 0 when it has
   no unit with a range */
function marchRange(units, cfg) {
  let r = Infinity;
  for (const u of Array.isArray(units) ? units : []) {
    if (!u || !(fin(u.count) && u.count > 0) || !has(cfg.range, u.branch)) continue;
    r = Math.min(r, tierSpeed(cfg.range[u.branch], u.tier));
  }
  return r === Infinity ? 0 : r;
}
/* the hexes between two cells of a grid cols wide, as a march goes: odd rows shifted half a hex, and never over the east
   edge to the west (functions/ca-bases.js hexDistIn wraps; a march does not) */
function marchDist(a, b, cols) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || !(cols > 0)) return Infinity;
  const ar = Math.floor(a / cols), ac = a % cols, br = Math.floor(b / cols), bc = b % cols;
  const dq = (ac - (ar - (ar & 1)) / 2) - (bc - (br - (br & 1)) / 2), dr = ar - br;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/* a division's battalions as the ranges read them (marchRange). slots: its battalions; cat: {id: {branch, tier}} */
const marchUnits = (slots, cat) => (Array.isArray(slots) ? slots : []).filter(s => s && typeof s.m === 'string' && has(cat, s.m)).map(s => ({ branch: cat[s.m].branch, tier: cat[s.m].tier, count: unitsIn(s) }));
/* a division's supply on a hex (#831, idea 468): in supply within its range of its base, out of it beyond. base: its base's
   hex (null when it has none: out of supply), to: the hex, units and cfg as for marchRange, cols the grid's width.
   → {d: the hexes between, r: its range, ok} */
function marchSupply(base, to, units, cols, cfg) {
  const r = marchRange(units, cfg), d = marchDist(base, to, cols);
  return { d, r, ok: d <= r };
}

/* how much faster a hex's ground lets a march go (0: it cannot go there). p: {road, rail, rapid} */
function groundMult(g, p) {
  if (g === 'o') return p.rapid ? p.rail : p.road;
  if (g === 'f' || g === 't') return p.road;
  if (g === 'e' || g === 'h' || g === 's') return 1;
  return 0;
}
/* the time of one leg, into a hex of ground g, on the region's clock (scale). p: marchPace's. Infinity where it cannot go */
function legMs(g, p, scale) {
  const k = groundMult(g, p);
  if (!(k > 0) || !(p && p.sp > 0)) return Infinity;
  const ms = HOUR_MS / (p.sp * k);
  return Math.max(1, Math.round(typeof scale === 'function' ? scale(ms) : ms));
}
/* when a march reaches each hex of its route, setting out at dep */
function marchTimes(g, p, dep, scale) {
  const at = [dep];
  for (let i = 1; i < g.length; i++) at.push(at[i - 1] + legMs(g[i], p, scale));
  return at;
}
/* the route crosses water: today's sea-crossing penalty in battle until the navy comes (#828) */
const marchSea = g => typeof g === 'string' && g.includes('s');

/* the hexes next to c on a grid cols wide and rows high, in the game's order (east, then round clockwise): odd rows shifted
   half a hex, and no step over the edge of the map. The same as the game's MAP.nbr (test/ca-march.test.mjs) */
const NB_EVEN = Object.freeze([[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]]), NB_ODD = Object.freeze([[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]]);
function marchNbrs(c, cols, rows) {
  const out = [];
  if (!Number.isInteger(c) || c < 0 || c >= cols * rows) return out;
  const r = Math.floor(c / cols), q = c % cols;
  for (const [dc, dr] of (r & 1) ? NB_ODD : NB_EVEN) {
    const nc = q + dc, nr = r + dr;
    if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) out.push(nr * cols + nc);
  }
  return out;
}

/* what is wrong with a route, by its code, or '' for nothing. h, g: the route and its ground; from: the base's hex;
   cols, rows: the region's grid; land, shallow: the map hex by hex (truthy for land, and for shallow sea); made: the hexes
   the nation made into land (functions/ca-bases.js madeLand); tunnels: the water hexes under the nation's sea tunnels;
   cfg: marchCfg's; field: the division sets out from a hex it stands on in the field (#831), its own land by now or a hex
   held. Land reclaimed by any nation stands on shallow sea, so a land letter is taken there; on deep sea only the nation's
   own made land, or a tunnel */
function marchCheck({ h, g, from, cols, rows, land, shallow, made, tunnels, cfg, field = false }) {
  const N = cols * rows;
  if (!Array.isArray(h) || typeof g !== 'string' || h.length < 2 || g.length !== h.length) return 'ca_mar_route';
  if (h.length - 1 > cfg.max) return 'ca_mar_long';
  if (h.some(c => !Number.isInteger(c) || c < 0 || c >= N)) return 'ca_mar_map';
  if (h[0] !== from || !(g[0] === 'o' || (field && g[0] === 'h'))) return 'ca_mar_from';
  if (new Set(h).size !== h.length) return 'ca_mar_route';
  const set = x => (x instanceof Set ? x : new Set(Array.isArray(x) ? x : [])), T = set(tunnels), M = set(made);
  let run = 0;
  for (let i = 0; i < h.length; i++) {
    const c = h[i], k = g[i], L = !!(land && land[c]), S = !L && !!(shallow && shallow[c]), own = !L && !S && M.has(c);
    if (i && !marchNbrs(h[i - 1], cols, rows).includes(c)) return 'ca_mar_route';
    if (!has(MARCH_GROUND, k)) return 'ca_mar_ground';
    if (k === 't') { if (L || !T.has(c)) return 'ca_mar_tunnel'; }
    else if (!L && !S && !(own && GROUND_LAND.includes(k))) return 'ca_mar_deep';
    else if (k === 's' && L) return 'ca_mar_ground';
    run = k === 's' ? run + 1 : 0;
    if (run > cfg.sea) return 'ca_mar_sea';
  }
  if (!GROUND_LAND.includes(g[g.length - 1])) return 'ca_mar_to';
  return '';
}

/* the fastest route from a base's hex to a target, for a page to offer (#826). groundOf(c) gives a hex's letter, or '' where
   a march may not go (the game knows whose land is whose: marchRules says where a march may pass); the base's own hex is
   your own land. At most cfg.sea hexes of shallow sea in a row and cfg.max legs. p: marchPace's; scale: the region's clock.
   last: the letters the hex before the target may have (an attack's: MARCH_HOLD, its last step from a hex you hold), or
   any. → {h, g, ms}: the route, its ground and its time, or null when there is none. Ties go to the lower hexes, so it is
   the same route every time */
function marchRoute({ from, to, cols, rows, groundOf, p, cfg, scale, last }) {
  const N = cols * rows, S = cfg.sea + 1;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= N || to >= N || from === to || !(p && p.sp > 0)) return null;
  const memo = new Map(), gOf = c => { if (c === from) return 'o'; if (!memo.has(c)) { const k = groundOf(c); memo.set(c, typeof k === 'string' && has(MARCH_GROUND, k) ? k : ''); } return memo.get(c); };
  if (!GROUND_LAND.includes(gOf(to) || '-')) return null;
  const dist = new Float64Array(N * S).fill(Infinity), steps = new Int32Array(N * S), prev = new Int32Array(N * S).fill(-1);
  /* a binary heap of [time, state] (a state is a hex × the shallow sea crossed in a row), by time, then state */
  const heap = [], less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = x => { heap.push(x); let i = heap.length - 1; while (i) { const j = (i - 1) >> 1; if (!less(heap[i], heap[j])) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && less(heap[l], heap[m])) m = l; if (r < heap.length && less(heap[r], heap[m])) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
  const s0 = from * S;
  dist[s0] = 0; push([0, s0]);
  const done = new Uint8Array(N * S);
  let end = -1;
  while (heap.length) {
    const [d0, st] = pop();
    if (done[st] || d0 > dist[st]) continue;
    done[st] = 1;
    const c = Math.floor(st / S), run = st % S;
    if (c === to) { end = st; break; }
    if (steps[st] >= cfg.max) continue;
    for (const nb of marchNbrs(c, cols, rows)) {
      const k = gOf(nb);
      if (!k) continue;
      if (nb === to && typeof last === 'string' && !last.includes(gOf(c))) continue;
      const r2 = k === 's' ? run + 1 : 0;
      if (r2 >= S) continue;
      const ns = nb * S + r2, d = dist[st] + legMs(k, p, scale);
      if (d < dist[ns] || (d === dist[ns] && !done[ns] && st < prev[ns])) { dist[ns] = d; steps[ns] = steps[st] + 1; prev[ns] = st; push([d, ns]); }
    }
  }
  if (end < 0) return null;
  const h = [];
  for (let st = end; st >= 0; st = prev[st]) h.push(Math.floor(st / S));
  h.reverse();
  return { h, g: h.map(gOf).join(''), ms: dist[end] };
}

/* a change of the ground, as the resolver takes it: {[hex]: letter}, from 1 to GROUND_MAX hexes, or null */
function groundChange(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
  const out = {};
  let n = 0;
  for (const [k, v] of Object.entries(g)) {
    if (!/^(0|[1-9]\d{0,6})$/.test(k) || typeof v !== 'string' || !has(MARCH_GROUND, v)) return null;
    out[k] = v; n++;
  }
  return n >= 1 && n <= GROUND_MAX ? out : null;
}

/* the time left worked out again once the ground has changed (idea 435). m: the march ({h, g, at, sp, rd, rl, rp}); T: when
   the ground changed; change: groundChange's. The hexes behind keep their times, the leg under way keeps the share of it
   already done, and the rest is timed on the new ground. → {g, at, end}, or null when nothing ahead of the march changed
   (or it has arrived) */
function marchAgain(m, T, change, scale) {
  const h = m && Array.isArray(m.h) ? m.h : [], at = m && Array.isArray(m.at) ? m.at : [], n = h.length;
  if (n < 2 || at.length !== n || typeof m.g !== 'string' || m.g.length !== n || !fin(T) || !(at[n - 1] > T) || !change) return null;
  let k = 1;
  while (k < n && at[k] <= T) k++;
  const g = m.g.split('');
  let hit = false;
  for (let i = k; i < n; i++) {
    const c = has(change, String(h[i])) ? change[String(h[i])] : undefined;
    if (typeof c === 'string' && has(MARCH_GROUND, c) && c !== g[i]) { g[i] = c; hit = true; }
  }
  if (!hit) return null;
  const p = { sp: m.sp, road: m.rd, rail: m.rl, rapid: !!m.rp };
  const out = at.slice(0, k), L0 = at[k] - at[k - 1], done = L0 > 0 ? Math.min(1, Math.max(0, (T - at[k - 1]) / L0)) : 1;
  out.push(Math.max(T, Math.round(T + (1 - done) * legMs(g[k], p, scale))));
  for (let i = k + 1; i < n; i++) out.push(out[i - 1] + legMs(g[i], p, scale));
  return { g: g.join(''), at: out, end: out[n - 1] };
}

/* ── the march rules (#827) ── */

/* where a march may go and what it is, from the route the page sends: h, g the route and its ground; e: {[hex]: nation}, the
   nation each enemy hex on it belongs to (whose land is whose is the game's word, as the ground is); f: the same for each
   friendly hex (#925); uid: the marcher.
   → {k, to, fo, foes, hosts} (the kind, the target, the target's nation for an attack, every nation at war with it whose land
   it crosses, every friendly one), or {why} */
function marchRules({ h, g, e, f, uid }) {
  const n = Array.isArray(h) ? h.length : 0;
  if (n < 2 || typeof g !== 'string' || g.length !== n) return { why: 'ca_mar_route' };
  for (const c of g) if (!MARCH_PASS.includes(c)) return { why: 'ca_mar_pass' };
  const to = h[n - 1], last = g[n - 1];
  if (last === 'f') return { why: 'ca_mar_stay' };
  const k = MARCH_HOLD.includes(last) ? 'mv' : last === 'e' ? 'at' : '';
  if (!k) return { why: 'ca_mar_to' };
  if (k === 'at' && !MARCH_HOLD.includes(g[n - 2])) return { why: 'ca_mar_border' };
  const foes = namedOn(h, g, 'e', e, uid), hosts = namedOn(h, g, 'f', f, uid);
  if (!foes || !hosts || hosts.some(u => foes.includes(u))) return { why: 'ca_mar_owner' };
  if (foes.length > MARCH_FOES_MAX || hosts.length > MARCH_FOES_MAX) return { why: 'ca_mar_foes' };
  return { k, to, fo: k === 'at' ? e[String(to)] : '', foes, hosts };
}
/* the nations of every hex of a route whose ground is letter k, as the page names them (by: {[hex]: nation}): each of those
   hexes and no other, each with a nation, never the marcher's own. → their ids in order, or null */
function namedOn(h, g, k, by, uid) {
  if (by != null && !plain(by)) return null;
  const need = new Set(), out = new Set(), B = by || {}, keys = Object.keys(B);
  for (let i = 0; i < h.length; i++) if (g[i] === k) need.add(String(h[i]));
  if (keys.length !== need.size) return null;
  for (const key of keys) {
    if (!need.has(key) || !uidOk(B[key]) || B[key] === uid) return null;
    out.add(B[key]);
  }
  return [...out].sort();
}

/* ── passage (#925) ── */

/* what a hex is to a nation's armies, and the letter a route has there: '' where they may not go. A kind is added, never
   renamed. grant: passage a nation gave for a time, over these hexes alone (#927, functions/ca-ask-core.js); free: nobody's
   land */
const PASS_KINDS = Object.freeze({ own: 'o', held: 'h', war: 'e', friend: 'f', grant: 'f', shut: '', free: '' });
/* what another nation's land is to them. war: the two are at war; open: marches may set out in that war (its first attack may,
   and there is no ceasefire); friend: they share an alliance, of any type; grant: it let them through. A war comes before
   either: nobody passes as a friend through the land of a nation it is at war with */
const passOf = ({ war = false, open = true, friend = false, grant = false }) => (war ? (open ? 'war' : 'shut') : friend ? 'friend' : grant ? 'grant' : 'shut');
/* the map of where the armies of nation me may go. ownerOf(c): the nation whose land hex c is, '' for nobody's; held: the hexes
   its divisions hold in the field; of(id): passOf's for nation id, asked once a nation, or what gives it hex by hex, where that
   nation let it over some of its land (#927). → hex c → its kind (PASS_KINDS) */
function passMap({ me, ownerOf, held, of }) {
  const kin = new Map();
  return c => {
    const o = ownerOf(c);
    if (o === me) return 'own';
    if (held.has(c)) return 'held';
    if (!o) return 'free';
    if (!kin.has(o)) kin.set(o, of(o));
    const k = kin.get(o);
    return typeof k === 'function' ? k(c) : k;
  };
}
/* the stretches of friendly land on a route, in the order it meets them: [{u: the host, i, j: its first and last hex, by their
   place on the route}] */
function passRuns(h, g, f) {
  const out = [];
  for (let i = 0; i < h.length; i++) {
    if (g[i] !== 'f') continue;
    const u = f[String(h[i])], last = out[out.length - 1];
    if (last && last.u === u && last.j === i - 1) last.j = i; else out.push({ u, i, j: i });
  }
  return out;
}
/* what going round closed land costs. way: marchRoute's own question; w: its answer, or null for no way at all; shutOf(c): the
   nation whose closed land hex c is, '' where it is not closed or nothing can be done about it. Closed land is taken as the
   land of an enemy, which it would be. Where one nation's land alone saves time, the one that saves the most; otherwise every
   nation the straight way crosses.
   → {over: [their ids, in the order of the way], ms: the time of that way, more: how much longer w takes, or null without one},
   or null when nothing is gained */
function passAsk(way, w, shutOf) {
  const via = ok => marchRoute({ ...way, groundOf: c => { const k = way.groundOf(c); if (k) return k; const u = shutOf(c); return u && ok(u) ? 'e' : ''; } });
  const gain = r => !!r && (!w || r.ms < w.ms), all = via(() => true);
  if (!gain(all)) return null;
  let best = all, over = [...new Set(all.h.slice(1).map(c => (way.groundOf(c) ? '' : shutOf(c))).filter(Boolean))];
  if (!over.length || over.length > MARCH_FOES_MAX) return null;
  if (over.length > 1) {
    const one = over.map(u => ({ u, r: via(x => x === u) })).filter(x => gain(x.r)).sort((a, b) => a.r.ms - b.r.ms)[0];
    if (one) { over = [one.u]; best = one.r; }
  }
  const hx = Object.fromEntries(over.map(u => [u, best.h.filter((c, i) => i && !way.groundOf(c) && shutOf(c) === u)]));
  return { over, ms: best.ms, more: w ? w.ms - best.ms : null, hx };
}

/* the share of its way a march has gone at T: the legs behind it and the share of the leg under way, over all its legs */
function marchShare(m, T) {
  const at = m && Array.isArray(m.at) ? m.at : [], n = at.length;
  if (n < 2 || !fin(T) || T <= at[0]) return 0;
  if (T >= at[n - 1]) return 1;
  let k = 1;
  while (k < n && at[k] <= T) k++;
  const L = at[k] - at[k - 1], f = L > 0 ? (T - at[k - 1]) / L : 1;
  return (k - 1 + f) / (n - 1);
}
/* the other way round: when a march has gone this share of its way (0 to 1), or null. Up to the next whole millisecond, so
   by then it has (#856: a warning comes when so much of the way is left) */
function marchWhen(m, share) {
  const at = m && Array.isArray(m.at) ? m.at : [], n = at.length;
  if (n < 2 || !fin(share)) return null;
  const s = Math.max(0, Math.min(1, share)) * (n - 1), k = Math.min(n - 2, Math.floor(s));
  return Math.min(at[n - 1], Math.max(at[0], Math.ceil(at[k] + (at[k + 1] - at[k]) * (s - k) - 1e-6)));
}
/* the readiness a recall gives back (ideas 145, 458, 466): half the points spent, rounded up, before half the way, and
   nothing after */
const marchRefund = (pt, share) => (Number.isInteger(pt) && pt > 0 && fin(share) && share < MARCH_HALF ? Math.ceil(pt / 2) : 0);
/* how long a march takes to come home from where it is at T, the way it came: as long as it took to get there. On its way
   ('go'): since it set out; arrived ('in'): its whole way; stopped ('stop'): to the hex it stopped on (sc). A march that set
   out from a hex in the field (#831) has the way from there home before it (hb). → ms, or null */
function marchHome(m, T) {
  const at = m && Array.isArray(m.at) ? m.at : [], n = at.length, hb = m && fin(m.hb) && m.hb > 0 ? m.hb : 0;
  if (n < 2) return null;
  if (m.st === 'go') return fin(T) ? hb + Math.max(0, Math.min(T, at[n - 1]) - at[0]) : null;
  if (m.st === 'in') return hb + Math.max(0, at[n - 1] - at[0]);
  if (m.st === 'stop') { const i = Number.isInteger(m.sc) && m.sc >= 0 && m.sc < n ? m.sc : 0; return hb + Math.max(0, at[i] - at[0]); }
  return null;
}
/* the hex a march's division stands on in the field (#831): its target once arrived, or where it stopped; -1 on its way,
   home, or marched on */
function marchAt(m) {
  const h = m && Array.isArray(m.h) ? m.h : [];
  if (h.length < 2) return -1;
  if (m.st === 'in') return h[h.length - 1];
  if (m.st === 'stop') return h[Number.isInteger(m.sc) && m.sc >= 0 && m.sc < h.length ? m.sc : 0];
  return -1;
}
/* it holds the hex in the field (#831): it won it, or moved onto a hex another of its nation's divisions held */
const marchHolds = (m, c) => plain(m) && m.hd === true && m.st === 'in' && marchAt(m) === c;
/* where an attack stops when its target passed to a nation it is not at war with (idea 470): the last hex of its way before
   the target that it holds (its base's at least). → an index into h */
function marchStopAt(m) {
  const g = m && typeof m.g === 'string' ? m.g : '';
  for (let i = g.length - 2; i > 0; i--) if (MARCH_HOLD.includes(g[i])) return i;
  return 0;
}
/* what a march on its way does when a passage is over at T (#927): gr the request its stretches of that land rest on (fr).
   → {do: 'go'}       it goes on: it is past that land, or the way off it is the way it goes
     {do: 'home'}     it is not there yet, and cannot go on through closed land: it turns round
     {do: 'on', s}    it is on that land: on to hex s of its way, the first it may stand on, and there it stays
     {do: 'back', b}  it is on that land, and hex b behind it is nearer: back to it, the way it came */
function marchClear(m, T, gr) {
  const at = Array.isArray(m.at) ? m.at : [], g = typeof m.g === 'string' ? m.g : '', R = (Array.isArray(m.fr) ? m.fr : []).filter(r => plain(r) && r.gr === gr);
  const run = k => R.find(r => r.i <= k && k <= r.j && g[k] === 'f') || null;
  let c = 0;
  while (c + 1 < at.length && at[c + 1] <= T) c++;
  const on = run(c);
  if (!on) { for (let k = c + 1; k < g.length; k++) if (run(k)) return { do: 'home' }; return { do: 'go' }; }
  let s = c + 1, b = c - 1;
  while (s < g.length && !MARCH_HOLD.includes(g[s]) && (run(s) || on) === on) s++;
  while (b > 0 && !MARCH_HOLD.includes(g[b])) b--;
  if (s < g.length && MARCH_HOLD.includes(g[s]) && at[s] - T <= T - at[b]) return s === g.length - 1 ? { do: 'go' } : { do: 'on', s };
  return { do: 'back', b };
}
/* interception (idea 144): a defending division that reaches the target hex before the attacker defends it dug in. atk: the
   attack ({h, end}); moves: the defender's marches ({k, to, st, end}). → true when a move to that hex got there, or gets
   there, first (one called back does not count) */
function marchDugIn(atk, moves) {
  const to = atk && Array.isArray(atk.h) ? atk.h[atk.h.length - 1] : null, end = atk && fin(atk.end) ? atk.end : null;
  if (to === null || end === null || !Array.isArray(moves)) return false;
  return moves.some(m => plain(m) && m.k === 'mv' && m.to === to && (m.st === 'go' || m.st === 'in') && fin(m.end) && m.end < end);
}
/* a change of hands, as the resolver takes it: {[hex]: the nation it passed to}, from 1 to GROUND_MAX hexes, or null */
function groundOwners(w) {
  if (!plain(w)) return null;
  const out = {};
  let n = 0;
  for (const [k, v] of Object.entries(w)) {
    if (!/^(0|[1-9]\d{0,6})$/.test(k) || !uidOk(v)) return null;
    out[k] = v; n++;
  }
  return n >= 1 && n <= GROUND_MAX ? out : null;
}
/* a change of hands seen from one nation's march (uid's): the land of its route its own ('o'), one of its hosts' ('f', #925: the
   nations it set out through as a friend, fr) or another's ('e'), and the target's nation now (fo, when the target changed
   hands). → {change: {[hex]: letter}, fo?} */
function marchOwned(m, uid, w) {
  const h = m && Array.isArray(m.h) ? m.h : [], g = m && typeof m.g === 'string' ? m.g : '', change = {};
  const host = u => !!m && Array.isArray(m.fr) && m.fr.some(r => plain(r) && r.u === u);
  if (!plain(w)) return { change };
  for (let i = 1; i < h.length; i++) {
    const key = String(h[i]);
    if (has(w, key) && GROUND_LAND.includes(g[i])) change[key] = w[key] === uid ? 'o' : host(w[key]) ? 'f' : 'e';
  }
  const to = String(h[h.length - 1]);
  return h.length && has(w, to) ? { change, fo: w[to] } : { change };
}
/* the model catalogue (functions/ca-models.json) */
const CAT = {"boltRifle":{"branch":"infantry","tier":1},"subMachineGun":{"branch":"infantry","tier":2},"lightMachineGun":{"branch":"infantry","tier":2},"assaultRifle":{"branch":"infantry","tier":3},"semiAutoRifle":{"branch":"infantry","tier":3},"gpMachineGun":{"branch":"infantry","tier":3},"landship":{"branch":"tanks","tier":1},"cavalryTank":{"branch":"tanks","tier":2},"infantryTank":{"branch":"tanks","tier":2},"assaultGun":{"branch":"tanks","tier":3},"mediumTank":{"branch":"tanks","tier":3},"tankDestroyer":{"branch":"tanks","tier":3},"fieldGun":{"branch":"artillery","tier":1},"lightHowitzer":{"branch":"artillery","tier":2},"antiTankGun":{"branch":"artillery","tier":2},"rocketArtillery":{"branch":"artillery","tier":3},"spHowitzer":{"branch":"artillery","tier":3},"antiAircraftGun":{"branch":"artillery","tier":3}};
return Object.freeze({MARCH_GROUND, GROUND_LAND, MARCH_BRANCHES, MARCH_TIER_AT, MARCH_KEYS, MARCH_DEF, HOUR_MS, GROUND_MAX, MARCH_WHY, MARCH_KIND, MARCH_PASS, MARCH_HOLD, MARCH_FOES_MAX, MARCH_HALF, marchCfg, tierSpeed, marchPace, marchRange, marchDist, marchUnits, marchSupply, groundMult, legMs, marchTimes, marchSea, marchNbrs, marchCheck, marchRoute, groundChange, marchAgain, marchRules, PASS_KINDS, passOf, passMap, passRuns, passAsk, marchShare, marchWhen, marchRefund, marchHome, marchAt, marchHolds, marchStopAt, marchClear, marchDugIn, groundOwners, marchOwned, CAT});
};

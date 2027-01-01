// Air routes: whether the numbers of the Airports work, for the Statistics page's Air tab and the nightly record (statsDays
// all.air). How many nations have an Airport and fly from it, by tier and line; the routes by kind; the orders by air with
// what is on board; the oil the flights burn, for the distance and for the cargo; the Tourism their passengers bring; the
// airlines designed, landing fees and closed airspaces. Each nation counts as its last save left it, among those played in
// the last week. The oil is worked out as the game does it (airOil, airCargo, 2026-12-28-air-routes.js) with every route
// taken as flying: weather, wars and detours round closed airspace are not seen here. Joint air routes and shared airlines
// are ventures, not counted.
// Pure: rowAir is handed the record as functions/stats.js nationRow joins it, airSummary the rows. AIR holds the game's own
// numbers (AIR_RULES); test/stats-air.test.mjs keeps them the same.
import DATA from './civic-data.json' with { type: 'json' };
import { farHexes as farOnMap } from './gateway-rules.js';
const DAY = 86400000;
export const AIR = { gates: [0, 1, 2, 3, 4], more: 4, oil: [0.75, 40], half: 0.5, land: 100, unit: 25, far: [400, 600] };
export const AIR_KINDS = ['pax', 'deal', 'own', 'far'];
export const AIR_LINES = { 2: ['freight', 'passenger', 'eng'], 3: ['hub', 'grand'], 4: ['hub', 'grand'] };
const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0, round = v => Math.round(v * 10) / 10;
/* the tier and line of a finished building: the retool under way counts once it is done (the game's cxTier) */
function tierOf(b, now) {
  const tu = obj(b.tu), up = num(tu.d) > 0 && tu.d <= now, t = Math.min(4, Math.max(1, Math.floor(num(up ? tu.l : b.tr)) || 1)), ln = up ? tu.ln : b.ln, L = AIR_LINES[t];
  return [t, L ? (L.includes(ln) ? ln : L[0]) : ''];
}
const amount = a => Array.isArray(a) ? Math.max(0, num(a[1])) : 0;
/* a row's part: ap the finished Airports [hex, tier, line], and a fourth, the gates it has from edicts, if any (b.gx); l the routes [kind, from, to, the deal's id or the region]; q the
   order offers that wait; d the nation's own deals, id → [units a day of one side, of the other]; to its Tourism from
   passengers, al an airline of its own, fee, sh the nations it shuts out, lo an oil warning */
export function rowAir(r, now) {
  const ap = [], seen = new Set();
  for (const c of arr(r.cities)) {
    if (!c || typeof c !== 'object' || seen.has(c.c)) continue; seen.add(c.c);
    const b = arr(c.b).find(x => x && x.k === 'airport'); if (!(b && num(b.d) > 0 && b.d <= now)) continue;
    const gx = Number.isInteger(b.gx) && b.gx > 0 ? [Math.min(AIR.more, b.gx)] : []; ap.push([num(c.c), ...tierOf(b, now), ...gx]);
  }
  const all = arr(r.air).filter(x => x && AIR_KINDS.includes(x.k) && (!x.reg || !r.reg || x.reg === r.reg)), l = all.filter(x => !x.w).map(x => [x.k, num(x.a), num(x.b), String((x.k === 'deal' ? x.d : x.rg) || '')]), q = all.length - l.length;
  const d = {}; for (const x of arr(r.deals)) if (x && typeof x.id === 'string' && (amount(x.g) || amount(x.r))) d[x.id] = [amount(x.g), amount(x.r)];
  const o = {}; if (ap.length || l.length) { o.air = { ap, l, q, to: num(r.airt), al: r.aln ? 1 : 0, fee: num(obj(r.airtl).p), sh: Object.keys(obj(r.airsh)).length, lo: num(r.airlo) > 0 ? 1 : 0 }; }
  if (Object.keys(d).length) o.dl = d;
  return o;
}
/* the distance between two hexes of a grid cols wide, round the world the short way (the game's hexDist) */
export function hexes(a, b, cols) {
  const ar = Math.floor(a / cols), br = Math.floor(b / cols), dq = (a % cols - (ar - (ar & 1)) / 2) - (b % cols - (br - (br & 1)) / 2), dr = ar - br, f = q => (Math.abs(q) + Math.abs(dr) + Math.abs(q + dr)) / 2;
  return Math.min(f(dq), f(dq - cols), f(dq + cols));
}
/* how far another region is on the Great Map (the game's airFarD) */
export const farHexes = (a, b) => farOnMap(a, b, AIR.far[0], AIR.far[1]);
const COLS = new Map([...arr(DATA.regions), ...(DATA.hidden ? [DATA.hidden] : [])].map(R => [R.id, R.cols]));
/* oil a day for a flight of d hexes, and for u units on board, from an Airport of this tier and line */
export const oilFar = (d, t, ln) => (AIR.oil[0] + d / AIR.oil[1]) * (t >= 3 || ln === 'eng' ? AIR.half : 1);
export const oilLoad = (u, t, ln) => u / AIR.unit * (t >= 3 || ln === 'eng' || ln === 'freight' ? AIR.half : 1);
/* {of the nations played this week, n with an Airport, fly with a route, t [tier I, II, III] Airports, ln by line, g [gates
   taken, gates], r routes by kind, q offers waiting, ord [orders over what land and sea carry, their units a day], u the
   units a day of all trade by air, oil [distance, cargo], to [nations, their Tourism], al airlines designed, fee percent →
   nations, sh nations that shut others out, lo oil warnings} */
export function airSummary(R, now) {
  const W = R.filter(x => x.t > now - 7 * DAY), L = W.filter(x => x.air), deals = new Map();
  for (const x of R) for (const id in x.dl || {}) deals.set(id, x.dl[id]);
  const o = { of: W.length, n: 0, fly: 0, t: [0, 0, 0, 0], ln: {}, g: [0, 0], r: Object.fromEntries(AIR_KINDS.map(k => [k, 0])), q: 0, ord: [0, 0], u: 0, oil: [0, 0], to: [0, 0], al: 0, fee: {}, sh: 0, lo: 0 };
  for (const x of L) {
    const A = x.air, P = new Map(A.ap.map(p => [p[0], p])), cols = COLS.get(x.reg) || 0; if (A.ap.length) o.n++; if (A.l.length) o.fly++;
    for (const [, t, ln, gx] of A.ap) { const L = t === 4 ? ln + '4' : ln; o.t[t - 1]++; if (ln) o.ln[L] = (o.ln[L] || 0) + 1; o.g[1] += AIR.gates[t] + num(gx); }
    o.g[0] += A.l.length + A.q; o.q += A.q; o.al += A.al; if (A.fee) o.fee[A.fee] = (o.fee[A.fee] || 0) + 1; if (A.sh) o.sh++; o.lo += A.lo; if (A.to > 0) { o.to[0]++; o.to[1] += A.to; }
    for (const [k, a, b, id] of A.l) {
      const [, t, ln] = P.get(a) || [a, 1, '']; o.r[k]++; o.oil[0] += k === 'far' ? oilFar(farHexes(x.reg, id), t, ln) : cols ? oilFar(hexes(a, b, cols), t, ln) : 0;
      if (k === 'deal') { const D = deals.get(id); if (D) { const u = D[0] + D[1]; o.u += u; o.oil[1] += oilLoad(u, t, ln); if (Math.max(...D) > AIR.land) { o.ord[0]++; o.ord[1] += u; } } }
    }
  }
  o.oil = o.oil.map(round); o.u = Math.round(o.u); o.ord[1] = Math.round(o.ord[1]); o.to[1] = round(o.to[1]);
  return o;
}
/* the same for the nightly record: what the chart needs, and nothing where nobody has an Airport */
export function airNight(R, now) { const { of, n, fly, r, ord, u, oil, to } = airSummary(R, now); return n || fly ? { of, n, fly, r, ord, u, oil, to } : {}; }

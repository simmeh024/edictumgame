// Stocks: how full the storehouses are, resource by resource and by the size of the nation, for the Statistics page's
// Stocks tab and the nightly record (statsDays all.stk), so that a change of prices shows in the nights after it. Each
// nation counts as its last save left it, among those played in the last week. Storage is worked out as the game does it
// (stockCap, whCapFrom): 400 of everything, more for each finished Warehouse by its tier, and the two Warehouse policies.
// A Warehouse held in a captured city is not seen here, so a few nations at war count fuller than they are.
// Pure: rowStock is handed the record as functions/stats.js nationRow joins it, stocks the rows.
const DAY = 86400000;
export const RES = ['food', 'timber', 'iron', 'oil', 'goods'];
export const CAP0 = 400, WH_BONUS = [400, 1200, 2400, 4400, 7400];
export const FULL = 0.95, LOW = 0.1;   // full: 95 per cent of the room or more; nearly empty: under a tenth of it
/* the sizes the game itself prices upgrades by (WH_SIZE_BANDS), from this many hexes */
export const SIZES = [['small', 0], ['medium', 500], ['large', 2000], ['huge', 5000]];
const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
export function capOf(r, now) {
  let n = 0, extra = 0;
  const seen = new Set();
  for (const c of arr(r.cities)) {
    if (!c || typeof c !== 'object' || seen.has(c.c)) continue;
    seen.add(c.c);
    const b = arr(c.b).find(x => x && x.k === 'warehouse');
    if (!b || num(b.d) > now) continue;
    const u = obj(b.wu), wl = Number.isInteger(b.wl) ? Math.min(4, Math.max(0, b.wl)) : 0;
    n++; extra += WH_BONUS[u.l === wl + 1 && u.l <= 4 && num(u.d) > 0 && u.d <= now ? u.l : wl];
  }
  if (n) { const p = obj(r.policies); if (p.warehouseRacks) extra += 200; if (p.warehouseArchive) extra -= 200; }
  return Math.max(CAP0, CAP0 + extra);
}
/* a row's part: [storage, food, timber, iron, oil, goods], and the hexes it claimed or took as its size */
export function rowStock(r, now) {
  const s = obj(r.stock);
  if (!RES.some(k => num(s[k]) > 0)) return {};
  return { stk: [capOf(r, now), ...RES.map(k => Math.max(0, Math.round(num(s[k]))))], hx: arr(r.claims).length + arr(r.conq).filter(e => e && !e.n).length };
}
export const sizeOf = hx => SIZES.findLast(([, from]) => hx >= from)[0];
const median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2); };
/* {n, cap (the median room), <resource>: [full, nearly empty, the median held]} */
function part(L) {
  const o = { n: L.length, cap: median(L.map(x => x.stk[0])) };
  RES.forEach((k, i) => { o[k] = [L.filter(x => x.stk[i + 1] >= x.stk[0] * FULL).length, L.filter(x => x.stk[i + 1] < x.stk[0] * LOW).length, median(L.map(x => x.stk[i + 1]))]; });
  return o;
}
/* {all, small, medium, large, huge}, a size without nations left out */
export function stocks(R, now) {
  const L = R.filter(x => x.stk && x.t > now - 7 * DAY), o = {};
  if (!L.length) return o;
  o.all = part(L);
  for (const [k] of SIZES) { const l = L.filter(x => sizeOf(x.hx) === k); if (l.length) o[k] = part(l); }
  return o;
}

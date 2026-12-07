// The echo of war for the admin portal's Statistics page (functions/admin.js, op 'stats', the Births tab): every nation's
// births ledger (game/edictum.html, "the echo of war": n.bl) added up game year by game year for a world or a region, with
// how many nations were at war each year, so that a war's dip in the births, and its echo a generation later, can be seen
// in the data. One nation's ledger (rowBirths) rides on functions/stats.js nationRow as `bt`; birthsSummary adds them up.
// Pure: it reads the record as the game keeps it.
//   n.bl = {s: the slot of its first entry (a slot is a game year: floor(t / YEAR)), f: each year's cohort factor per mille
//           (1000 = a year no war touched), b: each year's births in thousands, k: the years at its start estimated from the
//           war history, w: the wars it remembers [{a, b (0 while on), nm, id}], t: when it was last brought up to date}
export const YEAR = 2 * 86400000; // the game's YEAR_MS: a game year every two days
export const SPAN = 80; // the years counted, as many as a ledger keeps (EC_N)
const arr = v => Array.isArray(v) ? v : [];
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;

export function rowBirths(r) {
  const L = r && r.bl;
  if (!L || typeof L !== 'object' || !Number.isInteger(L.s) || !Array.isArray(L.b) || !Array.isArray(L.f) || !L.b.length || L.b.length !== L.f.length) return {};
  const b = L.b.slice(-SPAN).map(v => Math.max(0, Math.min(1e10, num(v)))), f = L.f.slice(-SPAN).map(v => Math.max(0, Math.min(3000, Math.round(num(v)))));
  const s = L.s + (L.b.length - b.length), k = Math.max(0, Math.min(b.length, Math.round(num(L.k)) - (L.b.length - b.length)));
  const w = arr(L.w).filter(x => x && num(x.a) > 0 && num(x.b) >= 0).slice(-16).map(x => [num(x.a), num(x.b)]);
  return { bt: { s, b, f, k, w } };
}

/* the years from SPAN before now's to now's: births (thousands, summed), the mean cohort factor (per mille), the nations
   counted, how many of them were estimated, and the nations at war (a war still on counts up to now) */
export function birthsSummary(R, now = Date.now()) {
  const sN = Math.floor(now / YEAR), s0 = sN - SPAN + 1, zero = () => Array(SPAN).fill(0);
  const b = zero(), fs = zero(), n = zero(), est = zero(), war = zero();
  let nations = 0;
  for (const x of R) {
    const t = x && x.bt; if (!t) continue;
    nations++;
    t.b.forEach((v, j) => { const i = t.s + j - s0; if (i < 0 || i >= SPAN) return; b[i] += v; fs[i] += t.f[j]; n[i]++; if (j < t.k) est[i]++; });
    const hit = new Set();
    for (const [a, e] of t.w) { const lo = Math.max(s0, Math.floor(a / YEAR)), hi = Math.min(sN, Math.floor((e > 0 ? e : now) / YEAR)); for (let s = lo; s <= hi; s++) hit.add(s - s0); }
    for (const i of hit) war[i]++;
  }
  return { y: YEAR, s0, b: b.map(v => Math.round(v)), f: fs.map((v, i) => n[i] ? Math.round(v / n[i]) : 0), n, est, war, nations };
}

// The morning summary: last night's record held against a normal day, for the first lines of the portal's Statistics and
// Overview pages. A normal day is the middle one (the median) of the nights before, so one odd day does not move it; "more"
// or "fewer" is said only outside the middle half of those nights and by a fair step, so ordinary ups and downs stay "as
// usual". An estimated night (functions/stats-gap.js) counts low, so for what was done on a day only nights that were
// recorded are compared; new nations and new visitors are known for any night, and use both.
// Pure: handed the nightly records, oldest first. The page puts it into words (game/parts/js/2026-12-27-stats-seven.js).
const DAY = 86400000;
export const MORN_NIGHTS = 14, MORN_BACK = 28, MORN_LEAST = 5;   // up to 14 nights of the 28 before; fewer than 5 are no normal
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : null;
const at = (a, p) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, l = Math.floor(i); return s[l] + (s[Math.min(s.length - 1, l + 1)] - s[l]) * (i - l); };
/* [the night's figure, a normal day's or null, 1 more · 0 as usual · -1 fewer] */
export function against(v, L) {
  if (L.length < MORN_LEAST) return [v, null, 0];
  const mid = at(L, 0.5), step = Math.max(3, mid * 0.15), u = Math.round(mid);
  return [v, u, v > at(L, 0.75) && v - mid >= step ? 1 : v < at(L, 0.25) && mid - v >= step ? -1 : 0];
}
const FACTS = [['a1', 1], ['dec1', 1], ['deciders1', 1], ['new1', 0], ['visitors1', 0]];   // 1: recorded nights only
/* what stands out among the kinds of action (act) and the newer features (use): the two biggest steps each way */
function outstanding(last, before) {
  const L = [];
  for (const g of ['act', 'use']) {
    const now = last.all?.[g]; if (!now || typeof now !== 'object') continue;
    const had = before.filter(x => !x.est && x.all?.[g] && typeof x.all[g] === 'object').slice(-MORN_NIGHTS);
    for (const k of new Set(Object.keys(now).concat(...had.map(x => Object.keys(x.all[g]))))) {
      const v = num(now[k]) ?? 0, [, u, dir] = against(v, had.map(x => num(x.all[g][k]) ?? 0));
      if (u != null && dir && Math.max(u, v) >= 10) L.push({ g, k, v, u, dir, r: Math.log((v + 5) / (u + 5)) });
    }
  }
  const pick = s => L.filter(x => x.dir === s).sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 2).map(({ g, k, v, u }) => ({ g, k, v, u }));
  return { up: pick(1), down: pick(-1) };
}
/* days: the nightly records {d, at, est?, all}, oldest first → {d, at, f: {a1: [v, usual, dir] …}, up, down, base} or null */
export function morning(days) {
  const L = (days || []).filter(x => x && x.d && x.all), i = L.findLastIndex(x => !x.est);
  if (i < 0) return null;
  const last = L[i], from = Date.parse(last.d) - MORN_BACK * DAY, before = L.slice(0, i).filter(x => Date.parse(x.d) >= from), f = {};
  for (const [k, real] of FACTS) {
    const v = num(last.all[k]); if (v == null) continue;
    f[k] = against(v, before.filter(x => !(real && x.est) && num(x.all[k]) != null).slice(-MORN_NIGHTS).map(x => x.all[k]));
  }
  const base = before.filter(x => !x.est).slice(-MORN_NIGHTS);
  return { d: last.d, at: Number(last.at) || 0, f, ...outstanding(last, before), base: { n: base.length, from: base[0]?.d || '', to: base.at(-1)?.d || '' } };
}

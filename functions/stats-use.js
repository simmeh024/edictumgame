// The newer parts of the game, and who came back to them: Par Pari, joint ventures, embassies and the rest, which "What
// nations use" (functions/stats.js FEATURES) does not know. A nation's record holds how often it has done each thing over
// its life, but not when it last did, so the nightly job keeps a small ledger (statsEngage/use): for every nation and
// feature the count, the first night it was seen and the last night the count had gone up. From that comes who used it this
// week, and who was still using it a week after their first time. The ledger is written anew from the nations there are, so
// a deleted one goes from it the same night.
// Pure: rowUse is handed the record as functions/stats.js nationRow joins it, useSummary the rows and the ledger.
const DAY = 86400000, WEEK = 7;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const arr = v => Array.isArray(v) ? v : [], num = v => typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
const T = (r, ...k) => k.reduce((s, x) => s + num(obj(r.tly)?.[x]), 0);
/* how often a nation has done each, and where the game first tells it (n.tlf) */
export const USE = {
  parpari: { n: r => { const p = obj(r.ppo) || {}; return num(p.w) + num(p.l) + num(p.d); } },
  venture: { n: r => T(r, 'jvj'), f: ['jvj'] },
  embassy: { n: r => Object.values(obj(r.ems) || {}).reduce((s, m) => s + (obj(m) ? 1 + num(m.l) * 4 + num(m.s) : 0), 0), t: r => Object.values(obj(r.ems) || {}).map(m => obj(m) ? num(m.o) : 0) },
  market: { n: r => T(r, 'mkt'), f: ['mkt'] },
  landdeal: { n: r => T(r, 'ldsell', 'ldbuy', 'ldswap', 'ldgift'), f: ['ldsell', 'ldbuy', 'ldswap', 'ldgift'] },
  riddle: { n: r => T(r, 'rdl'), f: ['rdl'] },
  certamen: { n: r => T(r, 'ctin', 'ctvote'), f: ['ctin', 'ctvote'] },
  cache: { n: r => T(r, 'svc'), f: ['svc'] },
  supply: { n: r => T(r, 'scs'), f: ['scs'] },
  peep: { n: r => T(r, 'flk'), f: ['flk'] },
  brief: { n: r => T(r, 'brf'), f: ['brf'] },
  loan: { n: r => T(r, 'mw:lend'), f: ['mw:lend'] },
  welcome: { n: r => T(r, 'wlg'), f: ['wlg'] },
  design: { n: r => T(r, 'cz'), f: ['cz'] },
  sanction: { n: r => Object.keys(obj(r.emb) || {}).length + Object.keys(obj(r.exb) || {}).length },
};
export const USE_KEYS = Object.keys(USE);
/* a row's part: use {<feature>: [times, first time or 0]}, those it has used only */
export function rowUse(r) {
  const use = {}, F = obj(r.tlf) || {};
  for (const [k, u] of Object.entries(USE)) {
    let n = 0; try { n = u.n(r); } catch { /* an odd record has used nothing */ }
    if (n > 0) { const t = (u.t ? u.t(r) : arr(u.f).map(x => num(F[x]))).filter(Boolean); use[k] = [n, t.length ? Math.min(...t) : 0]; }
  }
  return { use };
}
const dayOf = t => Math.floor(t / DAY);
/* the ledger after a night: was, what it held {since, m: {uid: {<feature>: [times, first day, last day it went up or 0]}}};
   rows, the nations now; day, the night's day. Returns it with today, how many nations used each on that day */
export function nextUse(was, rows, day) {
  const M = obj(was?.m) || {}, m = {}, today = {}, since = was?.since || day, began = !!was?.m;
  for (const x of rows) for (const [k, [n, f]] of Object.entries(x.use || {})) {
    const p = M[x.id]?.[k], first = p ? p[1] : f ? Math.min(day, dayOf(f)) : began ? day : day - 1, up = began && (!p || n > p[0]);
    if (up && (!p || p[2] < day)) today[k] = (today[k] || 0) + 1;
    (m[x.id] || (m[x.id] = {}))[k] = [n, first, up ? day : p ? p[2] : 0];
  }
  return { since, m, today: began ? today : null };
}
/* {since, nights, k: {<feature>: {tried, again, wk, old, back}}} of the nations active in a month: tried it ever; more than
   once; in the last week; first used it a week ago or more (old), and of those still used it a week later or more (back).
   The last three need the ledger: null while it has none, and old and back count only first times since it began, for before
   it nobody knows who came back */
export function useSummary(A, led, now) {
  const day = dayOf(now), M = obj(led?.m), k = {};
  for (const key of USE_KEYS) {
    const o = { tried: 0, again: 0, wk: M ? 0 : null, old: M ? 0 : null, back: M ? 0 : null };
    for (const x of A) {
      const u = x.use?.[key]; if (!u) continue;
      o.tried++; if (u[0] >= 2) o.again++;
      if (!M) continue;
      /* a count higher than the ledger's has gone up since the last night: used today */
      const p = M[x.id]?.[key], last = !p || u[0] > p[0] ? day : p[2], first = p ? p[1] : u[1] ? dayOf(u[1]) : day;
      if (last > day - WEEK) o.wk++;
      if (first >= led.since && first <= day - WEEK) { o.old++; if (last >= first + WEEK) o.back++; }
    }
    k[key] = o;
  }
  return { since: led?.since ? new Date(led.since * DAY).toISOString().slice(0, 10) : '', nights: led?.since ? Math.max(0, day - led.since) : 0, of: A.length, k };
}

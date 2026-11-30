// The construction queue for the admin portal's Statistics page (functions/admin.js, op 'stats'): how many nations use it,
// how long their queues are, members of the Chancery Club against everyone else, what has been done, taken out or stopped
// by events, the materials held, and queues that look stuck. One nation's queue (rowQueue) rides on functions/stats.js
// nationRow as `queue`; queueSummary counts a world or a region. Pure: it reads the record as the game keeps it
// (game/edictum.html, "the construction queue": c.b entries with a start still to come, a building's uq, a city's wq, and
// n.bqs {a added, d done, c taken out, i stopped by events, m most waiting at once, k the room the last time}).
export const DAY = 86400000;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
const arr = v => Array.isArray(v) ? v : [];
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : 0;
const RES = ['food', 'timber', 'iron', 'oil', 'goods'];

export function rowQueue(r, now = Date.now()) {
  let wait = 0, run = 0, stuck = 0;
  const held = {};
  const add = p => { for (const k of RES) { const v = num(obj(p)?.[k]); if (v > 0) held[k] = (held[k] || 0) + v; } };
  /* a work that looks wrong: one waiting to start more than 30 days on, or timed longer than 8 days or backwards */
  const odd = q => num(q.s) > now + 30 * DAY || num(q.d) - num(q.s) > 8 * DAY || num(q.d) < num(q.s);
  for (const c of arr(r.cities)) {
    if (!obj(c)) continue;
    for (const b of arr(c.b)) {
      if (!obj(b)) continue;
      if (num(b.s) > now) { wait++; add(b.p); if (odd(b)) stuck++; } else if (num(b.d) > now) run++;
      for (const q of arr(b.uq)) if (obj(q) && num(q.s) > now) { wait++; add(q.p); if (odd(q)) stuck++; }
    }
    for (const q of arr(c.wq)) if (obj(q) && num(q.s) > now) { wait++; add(q.p); if (odd(q)) stuck++; }
  }
  const s = obj(r.bqs) || {}, n = k => Math.min(1e6, Math.max(0, Math.floor(num(s[k]))));
  if (!wait && !stuck && !n('a')) return {};
  return { queue: { w: wait, r: run, a: n('a'), d: n('d'), c: n('c'), i: n('i'), m: n('m'), k: n('k') === 8 ? 8 : 5, h: held, st: stuck } };
}

export function queueSummary(R) {
  const out = { nations: 0, using: 0, waiting: 0, lengths: [0, 0, 0, 0, 0, 0, 0, 0, 0], club: { nations: 0, waiting: 0 }, base: { nations: 0, waiting: 0 },
    added: 0, done: 0, cancelled: 0, invalid: 0, full: 0, held: {}, stuck: [], peak: 0 };
  for (const x of R) {
    const q = x.queue; if (!q) continue;
    out.nations++;
    if (q.w > 0) { out.using++; out.waiting += q.w; out.lengths[Math.min(8, q.w)]++; }
    const g = q.k === 8 ? out.club : out.base;
    g.nations++; g.waiting += q.w;
    if (q.w >= q.k) out.full++;
    out.added += q.a; out.done += q.d; out.cancelled += q.c; out.invalid += q.i; out.peak = Math.max(out.peak, q.m);
    for (const [k, v] of Object.entries(q.h || {})) out.held[k] = (out.held[k] || 0) + v;
    if (q.st) out.stuck.push([x.id, x.name || '', q.st]);
  }
  out.avg = out.using ? Math.round(out.waiting / out.using * 10) / 10 : 0;
  out.avgHeld = Object.fromEntries(Object.entries(out.held).map(([k, v]) => [k, out.using ? Math.round(v / out.using) : 0]));
  out.stuck = out.stuck.sort((a, b) => b[2] - a[2]).slice(0, 20);
  return out;
}
/* one nation's works under way and waiting, for the admin portal's player page (functions/admin.js, overview): enough to
   see a queue that is stuck or materials held by mistake */
export function queueDetail(r, now = Date.now()) {
  const out = [];
  const name = c => String(c.nm || (r.capital && c.c === r.loc?.c ? r.capital : '') || c.id || '').slice(0, 40);
  const held = p => Object.fromEntries(RES.filter(k => num(obj(p)?.[k]) > 0).map(k => [k, Math.round(num(p[k]))]));
  for (const c of arr(r.cities)) {
    if (!obj(c)) continue;
    for (const b of arr(c.b)) {
      if (!obj(b) || typeof b.k !== 'string') continue;
      if (num(b.d) > now) out.push({ w: 'b', c: name(c), k: b.k, s: num(b.s), d: num(b.d), p: held(b.p), wait: num(b.s) > now });
      for (const q of [b.uu, ...arr(b.uq)]) if (obj(q) && num(q.d) > now) out.push({ w: 'u', c: name(c), k: b.k, u: num(q.u), s: num(q.s), d: num(q.d), p: held(q.p), wait: num(q.s) > now });
    }
    for (const q of [c.wu, ...arr(c.wq)]) if (obj(q) && num(q.d) > now) out.push({ w: 'w', c: name(c), k: '', l: num(q.l), s: num(q.s), d: num(q.d), p: held(q.p), wait: num(q.s) > now });
  }
  return out.sort((a, b) => a.s - b.s).slice(0, 60);
}

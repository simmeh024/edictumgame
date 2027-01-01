/* Keep your army, or stand it down: the rules (#809; docs/ca-stand.md). On Muster Day a nation's army becomes units
   (functions/ca-muster-day.js), and at its first visit after that it is asked once what to do with them. Pure: no clock, no Firebase.

     standWhy     whether the question stands: '' or a code of STAND_WHY
     standLeft    how many of the units mustered are still there, by model, read from the army ledger's own entries
     standTake    those units taken off the layout, and the divisions that leaves empty disbanded
     standBack    what they give back: their price, each material rounded up once, as an order's price is

   The mark of Muster Day, caForces/{uid}.mu, keeps the question: q {t, x}, when it was first shown and until when it can be
   answered; a {k, t, u, p?, r?}, the answer: keep, down, or none when there was nothing left to ask about; u the units it was about;
   and for down, p what came back under the id r. */
import { inDrill, slotCount } from './ca-div-core.js';

/* how long the question stands, in days of the region's own time from the first visit: as long as the free move of the base */
export const STAND_DAYS = 7;
export const STAND_ASKS = Object.freeze(['see', 'keep', 'down']);
/* why an answer is refused, by its code. The same words on the page and from the server */
export const STAND_WHY = Object.freeze({
  ca_sd_bad: 'That is not an answer.',
  ca_sd_nation: 'Found your nation first.',
  ca_sd_none: 'Muster Day gave you no army to keep or stand down.',
  ca_sd_done: 'You have answered this already.',
  ca_sd_late: 'The week for standing your army down is over. You keep it.',
  ca_sd_stale: 'Your army changed in the meantime. Look again before you decide.',
  ca_sd_away: 'One of these divisions is away from its base. Call it home first.',
  ca_sd_drill: 'One of these divisions is in a drill. Wait until it is over.',
  ca_sd_refit: 'Some of these units are in refit. Wait until they are done, or call the refit off.',
  ca_sd_siege: 'Their base is under siege. You cannot stand them down now.',
});
/* the ledger's kinds that take units out of an army for good */
const GONE = Object.freeze(['lose', 'desert', 'sell', 'give', 'disband']);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);

export function standWhy(army, now) {
  const mu = plain(army) ? army.mu : null;
  if (!plain(mu)) return 'ca_sd_none';
  if (plain(mu.a)) return 'ca_sd_done';
  return plain(mu.q) && !(now <= mu.q.x) ? 'ca_sd_late' : '';
}

/* entries: the nation's whole ledger, oldest first; muster: the origin of Muster Day's. Units of a model that left since count
   against the mustered ones, so what a player built and paid for is never stood down. → {model: count} */
export function standLeft(entries, muster) {
  const list = Array.isArray(entries) ? entries : [], out = {};
  let n = 0;
  for (const e of list) if (e && e.k === 'build' && e.o === muster) { out[e.m] = (out[e.m] || 0) + e.c; n = Math.max(n, e.n); }
  for (const e of list) if (e && e.n > n && GONE.includes(e.k) && Object.prototype.hasOwnProperty.call(out, e.m)) out[e.m] = Math.max(0, out[e.m] - e.c);
  return Object.fromEntries(Object.entries(out).filter(([, c]) => c > 0));
}

/* c units off battalion s, the oldest marks first: its peak goes down with them, and its battered ones leave by their share, rounded
   up, as when units move (functions/ca-div-core.js) */
function off(s, c, put) {
  const n = slotCount(s), u = { ...s.u };
  let left = c;
  for (const mk of Object.keys(u).sort((a, b) => a - b)) {
    const k = Math.min(left, u[mk]);
    if (!k) continue;
    left -= k; put(s.m, Number(mk), k);
    if (u[mk] > k) u[mk] -= k; else delete u[mk];
  }
  const { bt, ...rest } = s, hurt = bt > 0 ? Math.max(0, bt - Math.ceil(bt * c / n - 1e-9)) : 0;
  return { ...rest, u, pk: Math.max(n - c, s.pk - c), ...(hurt ? { bt: Math.min(hurt, n - c) } : {}) };
}

/* the units of want {model: count} taken off a layout (functions/ca-div-core.js layoutOf): from Muster Day's own divisions first
   (formed at mt), then those in no battalion, the reserves, and last the divisions formed since. One that is needed and cannot be
   reached now stops it all. siege: the ids of the bases under siege. → {L: the new layout, gone: [{m, mk, c}], n, divs: the ids of
   the divisions left empty, which go} or {why} */
export function standTake(L0, want, { mt, siege = [] } = {}) {
  const need = { ...want }, sum = new Map(), divs = { ...L0.divs }, rs = { ...L0.rs }, loose = { ...L0.loose }, empty = [];
  const put = (m, mk, c) => { const k = m + '\n' + mk; sum.set(k, (sum.get(k) || 0) + c); need[m] -= c; };
  const from = (list, why) => {
    const out = [];
    for (const s of list) {
      const c = Math.min(need[s.m] || 0, slotCount(s));
      if (!(c > 0)) { out.push(s); continue; }
      const no = why || (s.rf ? 'ca_sd_refit' : '');
      if (no) return { why: no };
      const x = off(s, c, put);
      if (slotCount(x)) out.push(x);
    }
    return { out };
  };
  const ids = Object.keys(divs).sort((a, b) => divs[a].n - divs[b].n || (a < b ? -1 : 1)), first = ids.filter(d => divs[d].at === mt);
  const division = id => {
    const d = divs[id], r = from(d.s, d.mr ? 'ca_sd_away' : inDrill(d) ? 'ca_sd_drill' : siege.includes(d.b) ? 'ca_sd_siege' : '');
    if (r.why) return r.why;
    if (d.s.length && !r.out.length) { empty.push(id); delete divs[id]; } else divs[id] = { ...d, s: r.out };
    return '';
  };
  for (const id of first) { const why = division(id); if (why) return { why }; }
  for (const m of Object.keys(loose)) {
    const a = { ...loose[m] };
    for (const mk of Object.keys(a).sort((x, y) => x - y)) { const c = Math.min(need[m] || 0, a[mk]); if (c > 0) { put(m, Number(mk), c); if (a[mk] > c) a[mk] -= c; else delete a[mk]; } }
    if (Object.keys(a).length) loose[m] = a; else delete loose[m];
  }
  for (const b of Object.keys(rs).sort()) { const r = from(rs[b], siege.includes(b) ? 'ca_sd_siege' : ''); if (r.why) return { why: r.why }; if (r.out.length) rs[b] = r.out; else delete rs[b]; }
  for (const id of ids) if (!first.includes(id)) { const why = division(id); if (why) return { why }; }
  const gone = [...sum].map(([k, c]) => { const [m, mk] = k.split('\n'); return { m, mk: Number(mk), c }; });
  return { L: { ...L0, divs, rs, loose }, gone, n: gone.reduce((t, x) => t + x.c, 0), divs: empty };
}

/* counts {model: count}; price {model: {material: its price}}; share: muster.refund. → {material: amount} */
export function standBack(counts, price, share) {
  const sum = {}, out = {};
  for (const [m, c] of Object.entries(counts)) for (const [r, p] of Object.entries(price[m] || {})) if (fin(p) && p > 0) sum[r] = (sum[r] || 0) + p * c;
  for (const [r, x] of Object.entries(sum)) { const v = Math.ceil(x * (fin(share) ? share : 0) - 1e-9); if (v > 0) out[r] = v; }
  return out;
}

/* the request: {a, rv?}, rv with down alone, or null */
export function standInput(d) {
  if (!plain(d) || !STAND_ASKS.includes(d.a)) return null;
  if (d.a !== 'down') return { a: d.a };
  return Number.isInteger(d.rv) && d.rv >= 0 && d.rv <= 1e9 ? { a: 'down', rv: d.rv } : null;
}

/* A ceasefire, the rules (#845; docs/ca-ceasefires.md; ideas 448 and 457 in the private design document). No import, and
   nothing here reads or writes: the op (functions/ca-cease.js) and the resolver (functions/ca-halt-due.js) run it.

   A ceasefire is a pause in a war of two nations, for as many days as they agree on, which the server enforces:
     - one of the two offers it, for 1 to cease.max days; the other takes it or refuses. An offer stands for cease.offer hours,
       and once it was refused or taken back its side makes none before those are over. While one stands either side may put
       another in its place (#848), as often as functions/ca-card-core.js lets it;
     - while it holds neither may attack the other: no march sets out against it, those under way are called back, no battle,
       siege or landing of today's game is let through. Divisions stay where they stand;
     - a siege between the two stands still: it ends as much later as the ceasefire lasts (ceaseStill). So do the war's own
       clocks (functions/ca-war-core.js warAfter);
     - either side may end it early. It then holds for cease.notice hours more: that is what breaking one means;
     - peace, a surrender and the demands accepted end the war in a ceasefire as at any other time.
   All spans are the region's own time.

   On the war (functions/ca-war-core.js, caWars/{pair}):
     co   what is offered: {u: by whom, n: for how many days, at, x: until when it can be taken}
     cq   when each side last offered one: {[nation]: t}
     cr   the last one refused, until another is offered or taken: {u: who refused it, t}
     cf   the latest ceasefire: {at, x: from and until when, n, by, ok: who offered and who took it, ot: when it was offered, nb,
          nt: who gave notice, and when, x0: until when it would have held}
     pa   the pauses before it: [{a, x}] */

export const CEASE_CFG = Object.freeze({ notice: 'cease.notice', max: 'cease.max', offer: 'cease.offer' });
/* the acts of the op (functions/ca-cease.js): offered; taken; off: refused by the other side, or taken back; ended with notice */
export const CEASE_ACTS = Object.freeze(['offer', 'take', 'off', 'end']);
/* how it is sealed in the army ledger (kind cease): it began; this nation ended it early; the other side did */
export const CEASE_SEALS = Object.freeze({ began: 1, ended: 2, broken: 3 });
export const CEASE_WHY = Object.freeze({
  ca_cf_bad: 'That is not an answer to a ceasefire.',
  ca_cf_nation: 'Found your nation first.',
  ca_cf_pause: 'The wars of your region are paused: ceasefires wait until that is over.',
  ca_cf_war: 'The two of you are not at war, or that war can have no ceasefire.',
  ca_cf_unset: 'Ceasefires are not ready yet: some of their numbers are not set.',
  ca_cf_days: 'A ceasefire cannot last that long.',
  ca_cf_on: 'There is a ceasefire between the two of you already.',
  ca_cf_many: 'You sent that nation three offers in the last hour. Wait before you send another.',
  ca_cf_soon: 'You offered that nation a ceasefire a short while ago. Wait before you offer another.',
  ca_cf_none: 'That offer does not stand any more.',
  ca_cf_off: 'There is no ceasefire between the two of you.',
  ca_cf_ending: 'That ceasefire ends soon enough: there is no time left for a notice.',
});

const HOUR = 3600000, DAY = 24 * HOUR;
const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* its spans from the config's values (vals: by key); ms turns a span of the region's own time into real milliseconds. → {k: the
   notice, o: how long an offer stands, max: the most days}; null while a number is missing: nobody can offer one then */
export function ceaseSpans(vals, ms) {
  const v = k => (plain(vals) && fin(vals[CEASE_CFG[k]]) ? vals[CEASE_CFG[k]] : null), k = v('notice'), o = v('offer'), max = v('max');
  return k === null || o === null || !(max >= 1) ? null : { k: ms(k * HOUR), o: ms(o * HOUR), max: Math.floor(max) };
}
/* an act as asked for: {d: the other nation, a, n?: the days, t?: when the offer it is about was made}, or null */
export function ceaseInput(q) {
  if (!plain(q) || typeof q.d !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(q.d) || !CEASE_ACTS.includes(q.a)) return null;
  if (q.a === 'offer') return Number.isInteger(q.n) && q.n >= 1 && q.n <= 365 ? { d: q.d, a: q.a, n: q.n } : null;
  if (q.a === 'end') return { d: q.d, a: q.a };
  return fin(q.t) && q.t > 0 ? { d: q.d, a: q.a, t: q.t } : null;
}

/* is war W on at t: not over, nor past its last moment */
const warOn = (W, t) => plain(W) && W.st === 'war' && t < W.x;
/* the ceasefire of war W that holds at t, or null */
export const ceaseOn = (W, t) => (warOn(W, t) && plain(W.cf) && t >= W.cf.at && t < W.cf.x ? W.cf : null);
/* the offer that stands at t, or null */
export const ceaseOffer = (W, t) => (warOn(W, t) && plain(W.co) && t < W.co.x ? W.co : null);

/* why nation uid may not do this now, or ''. q: ceaseInput's; S: ceaseSpans' */
export function ceaseWhy(W, uid, q, now, S) {
  if (!warOn(W, now) || (uid !== W.a && uid !== W.d)) return 'ca_cf_war';
  const cf = ceaseOn(W, now), co = ceaseOffer(W, now);
  if (q.a === 'end') return !cf ? 'ca_cf_off' : !S ? 'ca_cf_unset' : cf.nb || cf.x - now <= S.k ? 'ca_cf_ending' : '';
  if (cf) return 'ca_cf_on';
  if (q.a === 'offer') return !S ? 'ca_cf_unset' : q.n > S.max ? 'ca_cf_days' : !co && ceaseSoon(W, uid, now, S) ? 'ca_cf_soon' : '';
  return !co || co.at !== q.t || (q.a === 'take' && co.u === uid) ? 'ca_cf_none' : '';
}
/* until when nation uid has to wait before it offers another, or 0 */
export const ceaseSoon = (W, uid, now, S) => { const t = plain(W.cq) && fin(W.cq[uid]) ? W.cq[uid] + S.o : 0; return t > now ? t : 0; };

/* the war once nation uid has offered one of n days; once the offer that stands is off; once nation uid has taken it, ms turning
   its days into real time; and once uid has given notice. None is written, nor its end worked out again (warSum) */
export const ceaseOffered = ({ cr: _r, ...W }, uid, n, now, S) => ({ ...W, co: { u: uid, n, at: now, x: now + S.o }, cq: { ...(plain(W.cq) ? W.cq : {}), [uid]: now } });
export const ceaseOff = ({ co, ...W }, uid, now) => (co.u === uid ? W : { ...W, cr: { u: uid, t: now } });
export function ceaseTaken({ co, cq: _q, cr: _r, cf, ...W }, uid, now, ms) {
  return { ...W, ...(plain(cf) ? { pa: [...(Array.isArray(W.pa) ? W.pa : []), { a: cf.at, x: cf.x }] } : {}), cf: { at: now, x: now + ms(co.n * DAY), n: co.n, by: co.u, ok: uid, ot: co.at } };
}
export const ceaseNotice = (W, uid, now, S) => ({ ...W, cf: { ...W.cf, x: Math.min(W.cf.x, now + S.k), nb: uid, nt: now, x0: W.cf.x } });

/* a siege stands still in ceasefire cf: how long all its pauses are now. g: what it says of them, {pz: their length together, cp:
   the latest {a, x}}. The same ceasefire seen again, with an earlier end once notice is given, counts as it is now, not twice.
   → {pz, cp, by: how much later (or, for a notice, sooner) the siege ends than it said} */
export function ceaseStill(g, cf) {
  const was = plain(g) && fin(g.pz) ? g.pz : 0, p = plain(g) && plain(g.cp) && g.cp.a === cf.at ? g.cp : null, pz = was - (p ? p.x - p.a : 0) + (cf.x - cf.at);
  return { pz, cp: { a: cf.at, x: cf.x }, by: pz - was };
}

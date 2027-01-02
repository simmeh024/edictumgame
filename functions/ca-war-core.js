/* How a war ends, the rules (#844; docs/ca-wars.md; idea 443 in the private design document). Nothing here
   reads or writes: the due event (functions/ca-war-due.js) and the save that starts a war (functions/ca-war.js) run it.

   A war that began with a casus belli has a goal, what its sender demands, and a score. The nation that demands is its
   attacker (a), whichever of the two struck first; the other its defender (d). The server ends it, with a peace it seals in
   both armies' ledgers, at the first of these (warEnd):
     held   the attacker has held all the land it demands, without a break, for war.hold hours
     idle   war.idle days have passed since the attacker last won a battle against the defender, or since the war began
     max    war.max days have passed since it began
   And it is over at once when
     give   the defender meets the demands after all (functions/ca-casus-settle.js)
     terms  the two made peace: one took the other's offer, or it was left unanswered (functions/ca-peace-core.js, #848)
     surr   one of the two surrendered
   After any of them a truce of war.truce days keeps the two apart. All spans are the region's own time. In a ceasefire of the
   two (#845, functions/ca-cease-core.js), and in a pause of the region's wars (#846, functions/ca-pause-core.js), none of these
   clocks runs (warAfter).

   A war (caWars/{pair}, the two nations' ids in order, joined by ~; public: every nation's page draws the wars of its
   region): one for each two nations, their latest.
     {reg, p, a, an, d, dn   the region, the pair, attacker and defender with their names as they were
      c, m, r, ca, nd        its casus belli: its id, its demands and reason, until when it holds its sender; nd true when the
                             war was begun without one (#843); ba true when its demands were accepted once and the land not
                             handed over: they cannot be accepted again
      hex                    the hexes that are demanded: the land of m and its city's (none: the war ends by the clock)
      at, T                  when it began, and its spans {h, i, m, r} (real ms), so a change in the portal moves no war under way
      st                     war, peace; void: a nation of the two is gone, or the lever is off
      wa, wd, lb             the battles each side won against the other, and when the attacker last did (at: never)
      hx                     who last took each demanded hex, and when {<hex>: {u, t}}; none: still the defender's
      hn, hs, sc, x, xw, xl  worked out from those (warSum): the demanded hexes the attacker holds, since when it holds them
                             all (0: it does not), the score, when the war ends as things stand and by which rule, and when
                             it ends at the latest
      cf, pa                 the latest ceasefire {at, x, …}, and the pauses before it [{a, x}], with the region's pauses {i, a, x};
                             co, cq: what is offered (functions/ca-cease-core.js); pu: the region's pause it was last moved for
      po, pr, cd             the offer of peace that stands, the last one refused, and when each side sent its last cards
                             (functions/ca-peace-core.js, functions/ca-card-core.js)
      pc, tu                 the peace {t, w} (when, and which of the above; by terms what was agreed too, peaceFrom), and until
                             when the truce holds
      brk                    when the land of a peace by 'give' or 'terms' was not handed over: the truce fell
      live, open             true while it is on and until the two records say peace too; true until the truce is over
      due, dt                the due event that looks at it next, and when} */

import { pauseClock, spansJoin } from './ca-pause-core.js';

export const WAR_COL = 'caWars';
export const WAR_CFG = Object.freeze({ hold: 'war.hold', idle: 'war.idle', max: 'war.max', truce: 'war.truce' });
/* the score, from the attacker's side: all the demanded land is worth WAR_LAND, a battle won or lost WAR_WIN, and all of them
   together WAR_WINS at the most; without demanded land the battles count up to 100 */
export const WAR_LAND = 60, WAR_WIN = 10, WAR_WINS = 40;
/* it is looked at once more this long after its peace, so that the region has had time to see it */
export const WAR_NEWS = 24 * 3600000;
/* how each peace is sealed in the ledger (kind war), and what it is called */
export const WAR_ENDS = Object.freeze({
  held: Object.freeze({ v: 1, n: 'Demands met' }),
  give: Object.freeze({ v: 2, n: 'Demands accepted' }),
  idle: Object.freeze({ v: 3, n: 'Peace with no gains' }),
  max: Object.freeze({ v: 4, n: 'Peace of exhaustion' }),
  terms: Object.freeze({ v: 5, n: 'Peace by agreement' }),
  surr: Object.freeze({ v: 6, n: 'Surrender' }),
});

const HOUR = 3600000, DAY = 24 * HOUR;
const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* its spans, from the config's values (vals: by key); ms turns a span of the region's own time into real milliseconds.
   null while a number is missing: no war is kept then */
export function warSpans(vals, ms) {
  const v = k => (vals && fin(vals[WAR_CFG[k]]) ? vals[WAR_CFG[k]] : null), h = v('hold'), i = v('idle'), m = v('max'), r = v('truce');
  return h === null || i === null || m === null || r === null ? null : { h: ms(h * HOUR), i: ms(i * DAY), m: ms(m * DAY), r: ms(r * DAY) };
}

/* what follows from the rest: how much of the demanded land the attacker holds, since when all of it, the score and the end */
export function warHeld(W) {
  const mine = W.hex.filter(c => W.hx[c] && W.hx[c].u === W.a);
  return { n: mine.length, of: W.hex.length, since: mine.length && mine.length === W.hex.length ? Math.max(...mine.map(c => W.hx[c].t)) : 0 };
}
export function warScore(W) {
  const H = warHeld(W), top = H.of ? WAR_WINS : 100, b = Math.max(-top, Math.min(top, (W.wa - W.wd) * WAR_WIN));
  return Math.round(b + (H.of ? WAR_LAND * H.n / H.of : 0));
}
/* the pauses of a war, in order: its ceasefires, those before (pa) and the latest (cf), until when it is meant to hold, and the
   region's. Two that overlap are one: that time is left out once */
export const warPauses = W => spansJoin([...(Array.isArray(W.pa) ? W.pa : []), ...(plain(W.cf) ? [{ a: W.cf.at, x: W.cf.x }] : [])]);
/* when a clock of the war that has run since t has run for span: later by every pause it met on the way */
export function warAfter(W, t, span) {
  let e = t + span;
  for (const { a, x } of warPauses(W)) if (x > t && a < e) e += x - Math.max(a, t);
  return e;
}
/* → {t, w}: when it ends as things stand, and by which rule; the land first when two fall together */
export function warEnd(W) {
  const H = warHeld(W), L = [{ t: warAfter(W, W.lb, W.T.i), w: 'idle' }, { t: warAfter(W, W.at, W.T.m), w: 'max' }];
  if (H.since) L.unshift({ t: warAfter(W, H.since, W.T.h), w: 'held' });
  return L.reduce((a, b) => (b.t < a.t ? b : a));
}
export function warSum(W) {
  const H = warHeld(W), E = warEnd(W);
  return { ...W, hn: H.n, hs: H.since, sc: warScore(W), x: E.t, xw: E.w, xl: warAfter(W, W.at, W.T.m) };
}

/* a war that begins at t: c its casus belli (functions/ca-casus-core.js), hex the hexes it demands */
export function warNew(c, hex, t, T) {
  return warSum({ reg: c.reg, p: c.p, a: c.u, an: c.un, d: c.d, dn: c.dn, c: c.id, m: c.m, r: c.r, ca: c.a, ...(c.nd === true ? { nd: true } : {}), ...(c.al ? { al: c.al, aln: c.aln } : {}), ...(c.brk ? { ba: true } : {}), ...(c.npc === true ? { npc: true } : {}),
    hex, at: t, T, st: 'war', wa: 0, wd: 0, lb: t, hx: {}, live: true, open: true });
}
/* a battle between the two: u won it, at t, on hex c; took: its land passed to the winner. One before the war or after its end
   changes nothing. → the war, not written; the same one when nothing changes */
export function warFought(W, { u, t, c, took }) {
  if (W.st !== 'war' || !(t >= W.at) || t > W.x || (u !== W.a && u !== W.d)) return W;
  const n = { ...W, ...(u === W.a ? { wa: W.wa + 1, lb: Math.max(W.lb, t) } : { wd: W.wd + 1 }) };
  if (took && W.hex.includes(c)) n.hx = { ...W.hx, [c]: { u, t } };
  return warSum(n);
}
/* a demanded hex someone else holds since t: a third nation took it, so the attacker's hold on it is over */
export function warLost(W, c, u, t) {
  const h = W.hx[c];
  return W.hex.includes(c) && h && h.u === W.a && u !== W.a && t > h.t ? warSum({ ...W, hx: { ...W.hx, [c]: { u, t } } }) : W;
}
/* over at t, by w: the truce runs from then, or from the end of the pause it was made in, and whatever was offered falls. more: what
   the peace says beside those two */
export function warPeace({ co: _o, cq: _q, cr: _r, po: _p, pr: _s, cd: _c, ...W }, t, w, more) {
  const T = pauseClock(W.pu, t);
  return { ...W, st: 'peace', pc: { t, w, ...(more || {}) }, tu: T + W.T.r, ...(T > t ? { pu: { i: W.pu.i, f: t, n: T - t } } : {}) };
}
/* its peace fell: the land it was made for was not handed over */
export const warBroken = now => ({ tu: now, brk: now });

/* the peace of war W as it counts now: the one it was sealed with, or the one its last moment brought and the resolver is about
   to seal; null while the war is on, or void */
export const warPc = (W, now) => (!plain(W) ? null : W.st === 'peace' ? W.pc : W.st === 'war' && now >= W.x ? { t: W.x, w: W.xw } : null);
/* since when the two records themselves say their latest war is over: one gave up, or both offered peace; 0 while they do not */
export function warAgreed(mine, uid, them, d) {
  const at = (n, k, id) => { const x = plain(n) && plain(n[k]) ? n[k][id] : 0, t = plain(x) ? x.t : x; return fin(t) ? t : 0; };
  const decl = Math.max(at(mine, 'wars', d), at(them, 'wars', uid)), a = at(mine, 'peace', d), b = at(them, 'peace', uid), s = Math.max(at(mine, 'surr', d), at(them, 'surr', uid));
  return !decl ? 0 : s > decl ? s : a > decl && b > decl ? Math.max(a, b) : 0;
}
/* two records as they count once the server's peace between them is laid over them: the war between uid (mine) and d (them) is
   over on both sides from then on, whether their own games have written it down or not. A war declared since is a war. What
   the two agreed on goes before an end by the clock that no run has sealed yet. The records themselves are left as they are. → {mine, them} */
export function peaceLay(W, uid, mine, d, them, now) {
  const pc = warPc(W, now), t = pc ? pc.t : 0;
  if (!t || (W.st === 'war' && warAgreed(mine, uid, them, d))) return { mine, them };
  const lay = (n, id) => { const p = plain(n && n.peace) ? n.peace : {}; return { ...(n || {}), peace: { ...p, [id]: Math.max(fin(p[id]) ? p[id] : 0, t) } }; };
  return { mine: lay(mine, d), them: them && lay(them, uid) };
}

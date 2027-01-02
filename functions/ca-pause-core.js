/* One pause rule, the rules (#846; docs/ca-pause.md). No import, and nothing here reads or writes: the admin's op and the
   go-live step (functions/ca-pause.js) and the resolver (functions/ca-pause-due.js) run it, and so does the game.

   A pause stops every war of a region for a time. It is the same rule whoever asks for it: an admin, the go-live, a holiday.
   It is time that does not pass for a war:
     - it runs from a to x, two moments of the real calendar, in every region: the Forbidden Reach's quicker clock is not used;
     - no march sets out and no war is declared; no battle, siege or landing of today's game is let through;
     - a march stays where it is, and arrives as much later as the pause lasts. So do the end of a siege, the clocks of a war and
       of its ceasefire, the time to answer a casus belli and the time an offer stands;
     - readiness keeps coming back, and everything at home goes on: building, orders, refits, drills.
   It may end sooner or later than it was set to: each clock then moves by the difference, once.

   On regionStatus/_ca, beside the switches and the levers, which every page follows (no extra read):
     pz   {<region>: {i, a, x, w}}   the latest pause of each region: its id, from and until when (ms, real), and why
   On what it holds up (a march, a siege, a war, a casus belli):
     pu   {i, f, n}   the pause it was last moved for: its id, from when it holds this one up, and by how much it was moved */

/* why: the admin's button; the switch of Citadel Ares; a holiday in the calendar */
export const PAUSE_WHY = Object.freeze({ admin: 'The wars of this region are paused', live: 'The wars of this region are paused while the new armies take their posts', truce: 'The wars of this region are paused for the holidays' });
/* an admin's pause: whole hours, and thirty days at most */
export const PAUSE_HOURS_MAX = 720;
/* the go-live's */
export const PAUSE_LIVE_HOURS = 12;

const HOUR = 3600000;
const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const own = (o, k) => plain(o) && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/* a pause as it is kept, or null for anything that is none */
export const pauseOk = p => (plain(p) && typeof p.i === 'string' && /^[A-Za-z0-9]{4,20}$/.test(p.i) && fin(p.a) && fin(p.x) && p.x >= p.a && own(PAUSE_WHY, p.w) ? Object.freeze({ i: p.i, a: p.a, x: p.x, w: p.w }) : null);
/* the latest pause of every region, from the document's data: {<region>: pause} */
export function pausesOf(data) {
  const out = {};
  if (own(data, 'pz') && plain(data.pz)) for (const r of Object.keys(data.pz)) { const p = /^[a-z][a-z0-9-]{0,39}$/.test(r) ? pauseOk(data.pz[r]) : null; if (p) out[r] = p; }
  return Object.freeze(out);
}
/* the pause that holds in region reg at t, or null. P: pausesOf's */
export const pauseOn = (P, reg, t) => (own(P, reg) && t >= P[reg].a && t < P[reg].x ? P[reg] : null);
/* how long the pause that holds at t goes on (0: none does) */
export const pauseLeft = (P, reg, t) => { const p = pauseOn(P, reg, t); return p ? p.x - t : 0; };

/* ── one pause, asked for, and ended sooner or later ── */
/* a new one of h whole hours from now, id i, why w; null for hours it cannot be */
export const pauseNew = (i, h, now, w) => (Number.isInteger(h) && h >= 1 && h <= PAUSE_HOURS_MAX ? pauseOk({ i, a: now, x: now + h * HOUR, w }) : null);
/* the pause p with h whole hours left from now (0: over at once); null when it does not hold, or for hours it cannot be */
export const pauseSet = (p, h, now) => (p && now >= p.a && now < p.x && Number.isInteger(h) && h >= 0 && now + h * HOUR - p.a <= PAUSE_HOURS_MAX * HOUR ? pauseOk({ ...p, x: now + h * HOUR }) : null);

/* ── what it holds up ── */
/* how much later the clocks of o end for pause p, o being what it was moved for last (its pu), and born when they began to run.
   Asked again with the pause as it is now it gives the difference alone: minus when the pause was cut short, 0 when nothing
   changed. → {by, pu: what o says from now on} */
export function pauseMove(pu, p, born = 0) {
  const same = plain(pu) && pu.i === p.i && fin(pu.f) && fin(pu.n), f = same ? pu.f : Math.max(p.a, fin(born) ? born : 0), n = Math.max(0, p.x - f);
  return { by: n - (same ? pu.n : 0), pu: { i: p.i, f, n } };
}
/* a clock that begins at now while pause p holds (or null): what its end is moved by, and its pu */
export const pauseBorn = (p, now) => (p ? { by: p.x - now, pu: { i: p.i, f: now, n: p.x - now } } : { by: 0, pu: null });
/* the moment that counts for a march at t. A march that a pause holds up has all its times moved, those behind it too, so from
   the pause's start to its end it is where it will be at the end */
export const pauseClock = (pu, t) => (plain(pu) && fin(pu.f) && fin(pu.n) && t >= pu.f && t < pu.f + pu.n ? pu.f + pu.n : t);

/* the same for something that sets out, or turns round, at now: {t: when it does, pu: what it says of itself}. In a pause it waits
   for the end */
export const pauseAt = (p, now) => (p && now >= p.a && now < p.x ? { t: p.x, pu: pauseBorn(p, now).pu } : { t: now, pu: null });

/* ── each kind of thing it holds up, moved for pause p: as it is from now on, or null when nothing changes. at: when its due event
   falls due; what was over before the pause began is left as it is ── */
const num = x => (fin(x) ? x : 0);
function moved(pu, p, born, at) {
  const M = pauseMove(pu, p, born);
  return !M.by || at < M.pu.f ? null : M;
}
/* a march (caForces/{uid}/mar/{id}): on its way, or coming home */
export function heldMarch(m, p) {
  if (!plain(m) || !Array.isArray(m.at) || (m.st !== 'go' && m.st !== 'back')) return null;
  const back = m.st === 'back', M = moved(m.pu, p, back ? m.bk : m.dep, back ? m.hm : m.end);
  return M ? { ...m, at: m.at.map(t => t + M.by), end: m.end + M.by, ...(back ? { bk: m.bk + M.by, hm: m.hm + M.by } : {}), pu: M.pu } : null;
}
/* a ceasefire's pause in a siege, {pz: all its pauses together, cp {a, x}: the latest}, that goes on in this pause ends later too */
const ceaseHeld = (g, M) => (plain(g.cp) && g.cp.x > M.pu.f ? { cp: { ...g.cp, x: g.cp.x + M.by }, pz: num(g.pz) + M.by } : {});
/* a base siege (the sg of the hex's hold): its end */
export function heldSiege(g, p, at) {
  const M = plain(g) ? moved(g.pu, p, g.t, at) : null;
  return M ? { by: M.by, sg: { ...g, end: g.end + M.by, ...ceaseHeld(g, M), pu: M.pu } } : null;
}
/* a siege of a capital or a city as today's game has it (sieges/{id}, csieges/{id}), whose length counts from its start: what it
   stood still for (pz) */
export function heldOld(x, p) {
  const M = plain(x) ? pauseMove(x.pu, p, x.t) : { by: 0 };
  return M.by ? { ...ceaseHeld(x, M), pz: num(x.pz) + M.by, pu: M.pu } : null;
}
/* a casus belli that stands, or whose war has begun: its time to answer (w), its time to begin the war (x) and until when its
   sender is held (a) */
export function heldCasus(c, p, at) {
  const M = plain(c) && (c.st === 'on' || c.st === 'war') ? moved(c.pu, p, c.at, at) : null;
  return M ? { by: M.by, c: { ...c, ...Object.fromEntries(['w', 'x', 'a'].filter(k => fin(c[k]) && c[k] > M.pu.f).map(k => [k, c[k] + M.by])), pu: M.pu } } : null;
}
/* a request for passage that waits for its answer, or a passage that was let (#927): it stands as much longer */
export function heldAsk(A, p, at) {
  const M = plain(A) && (A.st === 'ask' || A.st === 'yes') ? moved(A.pu, p, A.st === 'ask' ? A.at : A.oa, at) : null;
  return M ? { by: M.by, A: { ...A, x: A.x + M.by, pu: M.pu } } : null;
}
/* a war: the pause is one of those its clocks leave out (pa), and its ceasefire and an offer of one stand as much longer. At peace:
   its truce. An offer of peace goes on, as peace may be made in a pause. by: how much; the war's own sums are the caller's (warSum) */
export function heldWar(W, p, at) {
  const on = plain(W) && W.st === 'war', M = on || (plain(W) && W.st === 'peace' && plain(W.pc)) ? moved(W.pu, p, on ? W.at : W.pc.t, at) : null;
  if (!M) return null;
  const late = o => ({ ...o, x: o.x + M.by });
  return { by: M.by, W: { ...W, pu: M.pu, ...(on ? { pa: [...(Array.isArray(W.pa) ? W.pa : []).filter(s => s.i !== p.i), { i: p.i, a: M.pu.f, x: p.x }], ...(plain(W.cf) && W.cf.x > M.pu.f ? { cf: late(W.cf) } : {}), ...(plain(W.co) && W.co.x > M.pu.f ? { co: late(W.co) } : {}) }
    : W.tu > M.pu.f ? { tu: W.tu + M.by } : {}) } };
}

/* spans of time put together: in order, those that meet or overlap as one. What a war's clocks leave out (a ceasefire in a pause
   is left out once). l: [{a, x}] */
export function spansJoin(l) {
  const out = [];
  for (const { a, x } of l.filter(s => plain(s) && fin(s.a) && fin(s.x) && s.x > s.a).sort((p, q) => p.a - q.a || p.x - q.x)) {
    const last = out[out.length - 1];
    if (last && a <= last.x) last.x = Math.max(last.x, x); else out.push({ a, x });
  }
  return out;
}

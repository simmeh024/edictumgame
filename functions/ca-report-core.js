/* What each side may know of a battle (#834; docs/ca-battle-report.md; ideas 207 to 210, 212, 261, 264 and 476 in the private
   design document). Pure: functions/ca-march-due.js fightKeep hands it the whole battle, and writes what comes out as each side's own document
   (caForces/{uid}/rep/{battle}), in the battle's transaction. The page shows that and works out nothing of its own, so what
   is not in a side's document is not on its screen, nor in its browser.

   A side knows:
     - the battle: where, when, on what ground, whether it was a base's final storm, who won, the attack's chance and the dice,
       and, once the attack won, what became of the land;
     - its own side, whole: its division, every battalion by model and mark with its losses, its wounded and dead, the
       experience, the readiness left, and what counted for and against it; of a defence, how many units were battered and not
       lost, because it had lost as many as a day may cost it (#849: functions/ca-cap-core.js);
     - of the enemy, what is seen on a battlefield: its nation, its division's number and type (they are on its flag), or its
       Home Guard, or nobody; which models came; whether it stood dug in; whether the division was wiped out; and how many units
       it lost, by branch, as a range (HURT), and whether that limit kept them down.
   Never: how many units the enemy had, their marks and sections, its soldiers, experience, readiness, strength or supply. The
   rough size of a division fought is #883's. Every field below is made here by name: nothing of the battle is copied whole. */
import { MARKS_MAX, divType } from './ca-div-core.js';

/* the kind of the reports' collection under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const REPORT_KIND = 'rep';
/* how long a report is kept, in days: Firestore deletes it from exp on (firestore.indexes.json). The battle itself stays in
   caBattles, which only admins read */
export const REPORT_DAYS = 90;
/* the enemy's losses are told as one of these ranges: nothing, 1 to 4, 5 to 9, 10 to 24, and so on; the last has no end.
   The same for every battle and every nation, so asking twice tells nothing more */
export const HURT = Object.freeze([1, 5, 10, 25, 50, 100, 250, 500, 1000]);
/* n units lost, as {lo, hi} (hi null: or more) */
export function hurtOf(n) {
  const c = Number.isInteger(n) && n > 0 ? n : 0;
  if (!c) return { lo: 0, hi: 0 };
  let i = 0;
  while (i + 1 < HURT.length && c >= HURT[i + 1]) i++;
  return { lo: HURT[i], hi: i + 1 < HURT.length ? HURT[i + 1] - 1 : null };
}
/* a match-up is told as better, even or worse: how far from even counts as better or worse. The number itself would give the
   enemy's mix away */
export const MATCH_AT = 0.05;

const fin = x => typeof x === 'number' && Number.isFinite(x);
const r3 = x => Math.round(x * 1000) / 1000 || 0;
const list = x => (Array.isArray(x) ? x : []);

/* the chance and the dice as whole numbers out of 100, as the page says them: the attack wins on a roll under its chance.
   Rounding never contradicts who won */
export function diceOf(p, roll, win) {
  const chance = Math.max(0, Math.min(100, Math.round((fin(p) ? p : 0) * 100)));
  let r = Math.max(0, Math.min(99, Math.floor((fin(roll) ? roll : 0) * 100)));
  if (win) r = Math.min(r, Math.max(0, chance - 1)); else r = Math.max(r, Math.min(99, chance));
  return { p: chance, q: r };
}

/* what counted for a side, from the formula's own working (functions/ca-battle.js battle's sides): each the share it changed
   the side's strength by, left out where it changed nothing.
     su surprise; hq what its Staff HQ added (#808); gr this ground's help to its battalions; sl what slowed them, wy why (sea, out, refit, bat: battered units,
     ground);
     xp experience and morale; mu the match-up against the enemy, 1 better or -1 worse;
   and for a defence: te the ground it stood on; fx its works: dug in, the base's own defence and an alert together */
function countsOf(S, { att, sea, out, units, terrain, slows }) {
  const us = list(S && S.units).filter(u => fin(u.s) && u.s > 0), all = us.reduce((t, u) => t + u.s, 0), o = {};
  if (!(all > 0)) return o;
  /* its strength with this factor over its strength without it, less one */
  const by = f => { const w = us.reduce((t, u) => t + u.s / f(u), 0); return w > 0 ? r3(all / w - 1) : 0; };
  const put = (k, x) => { if (Math.abs(x) >= 0.005) o[k] = x; };
  if (att && S.situation) put('su', r3(S.situation.used));
  if (S.support) put('hq', r3(S.support.used));
  put('gr', by(u => u.up)); put('xp', by(u => u.f)); put('sl', by(u => u.slow));
  if (o.sl) {
    /* the ground, where a battalion is slower than the rest of it explains */
    const batOf = u => { const x = list(units)[u.i] || {}; return x.bt > 0 && slows.bat ? slows.bat(x.bt, list(units).reduce((t, y) => t + (y.i === x.i ? y.count : 0), 0)) : 1; };
    const own = u => list((list(units)[u.i] || {}).slow).filter(x => x > 0 && x < 1).reduce((t, x) => t * x, 1), known = (sea ? slows.sea : 1) * (out ? slows.out : 1);
    o.wy = [sea && 'sea', out && 'out', us.some(u => own(u) < batOf(u) - 1e-9) && 'refit', us.some(u => batOf(u) < 1) && 'bat', us.some(u => u.slow < known * own(u) - 1e-9) && 'ground'].filter(Boolean);
  }
  const m = by(u => u.c);
  if (Math.abs(m) >= MATCH_AT) o.mu = m > 0 ? 1 : -1;
  if (!att) { if (fin(terrain)) put('te', r3(terrain - 1)); if (S.ground) put('fx', r3(S.ground.used)); }
  return o;
}

/* a division's type from the units that fought (functions/ca-div-core.js divType) */
const typeOf = (units, tierBase) => divType(units.map(u => ({ m: u.m, u: { [u.mk]: u.count } })), Object.fromEntries(units.map(u => [u.m, { branch: u.branch, tier: u.tier }])), { tierBase });
const lostOf = (lost, u) => list(lost).filter(x => x.m === u.m && x.mk === u.mk && (x.i === undefined || x.i === u.i)).reduce((t, x) => t + x.c, 0);
const alive = (units, lost) => units.reduce((t, u) => t + u.count, 0) > list(lost).reduce((t, x) => t + x.c, 0);

/* the levels of a unit's six sections at its mark, for the drawing of a side's own units; null for a blueprint as it came */
function secOf(designs, u) {
  const d = designs && Object.prototype.hasOwnProperty.call(designs, u.m) ? designs[u.m] : null, k = d && d.mk ? d.mk[String(u.mk)] : null;
  const l = k && Array.isArray(k.sec) ? k.sec.slice(0, 6).map(x => (Number.isInteger(x) && x > 0 ? Math.min(x, 5) : 0)) : [];
  return l.some(x => x > 0) ? l : null;
}
/* one side of the battle, from fightKeep:
     {div, n: its number, g: whether it is a Guard division, hg, dug, al (on alert, a defence), out, units, lost, bat (those
     battered instead, a defence), k, w (killed, wounded), xg, rd: {p, m} or null, S: its side of the formula, designs: its nation's}
   as its own nation sees it */
function mineOf(X, { att, sea, terrain, tierBase, slows }) {
  if (!X.units.length) return { no: true };
  const u = X.units.slice(0, MARKS_MAX * 8).map(x => { const sc = secOf(X.designs, x); return { ...(Number.isInteger(x.i) ? { i: x.i } : {}), m: x.m, mk: x.mk, c: x.count, l: X.hg ? 0 : lostOf(X.lost, x), ...(lostOf(X.bat, x) ? { b: lostOf(X.bat, x) } : {}), ...(sc ? { sc } : {}) }; });
  const f = countsOf(X.S, { att, sea: att && sea, out: X.out, units: X.units, terrain, slows });
  /* on alert (#860): its own nation's report alone says so */
  const al = X.al && X.units.length ? { al: true } : {};
  if (X.hg) return { hg: true, u, ...al, f };
  return { d: X.div, n: X.n, ...(X.g ? { g: true } : {}), ty: typeOf(X.units, tierBase), u, k: X.k, w: X.w, xg: X.xg, ...(X.dug ? { dug: true } : {}), ...al, ...(alive(X.units, X.lost) ? {} : { gone: true }), ...(X.rd ? { rd: { p: X.rd.p, m: X.rd.m } } : {}), f };
}
/* and as its enemy does */
function theirsOf(X, { tierBase }) {
  if (!X.units.length) return { no: true };
  const by = new Map();
  for (const x of X.units) {
    const b = by.get(x.branch) || by.set(x.branch, { m: new Set(), l: 0 }).get(x.branch);
    b.m.add(x.m); if (!X.hg) b.l += lostOf(X.lost, x);
  }
  const u = [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([b, x]) => ({ b, m: [...x.m].sort().slice(0, 8), ...(X.hg ? {} : hurtOf(x.l)) }));
  if (X.hg) return { hg: true, u };
  return { n: X.n, ty: typeOf(X.units, tierBase), u, ...(list(X.bat).length ? { hc: true } : {}), ...(X.dug ? { dug: true } : {}), ...(alive(X.units, X.lost) ? {} : { gone: true }) };
}

/* the battle as one side knows it. s: 'a' the attacker's, 'd' the defender's; o: the other nation; B: {c, at, win, p, roll,
   where, sea, ls, storm, bs (the name of the base on the hex, which everyone knows), terrain, tierBase, slows: {sea, out, bat(bt, n)}, what a
   crossing, being out of supply and battered units leave of a battalion's strength, a, d: the two sides above} */
export function reportOf(s, o, B) {
  const att = s === 'a', me = att ? B.a : B.d, him = att ? B.d : B.a, x = { sea: B.sea === true, terrain: B.terrain, tierBase: B.tierBase, slows: B.slows };
  return {
    k: B.storm ? 'storm' : 'at', s, o, c: B.c, at: B.at, w: att ? B.win === true : B.win !== true, ...diceOf(B.p, B.roll, B.win === true),
    g: { terrain: B.where.terrain, forest: B.where.forest === true }, ...(B.sea === true ? { sea: true } : {}), ...(B.win === true ? { ls: B.ls || '' } : {}), ...(B.bs ? { bs: B.bs } : {}),
    me: mineOf(me, { ...x, att }), him: theirsOf(him, x),
  };
}

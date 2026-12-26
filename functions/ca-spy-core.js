/* Spies in the fog of war (#853; docs/ca-spies.md; ideas 96, 433 and 458 in the private design document): the rules alone, with
   nothing of the database in them. functions/ca-spy.js applies them.

   A spy's file never says what a nation's forces are, only between which two numbers they lie. The numbers' width is the
   config's and secret (spy.divs, spy.strength). Three things keep a range from saying more than it should:
     - the truth is anywhere in it, never always in the middle;
     - the ranges lie on a fixed ladder. A second mission finds the same rung as the first, so sending ten spies, or comparing
       notes with an ally, narrows nothing. A range changes only when the truth leaves it;
     - where a nation's ladder starts comes from the server's own secret (phaseOf in functions/ca-spy.js), so nobody can work
       the ladder out from this public file. */

export const SPY_CFG = Object.freeze({ week: 'spy.week', divs: 'spy.divs', strength: 'spy.strength', fresh: 'spy.fresh' });
/* the missions that do a nation harm, by the game's own keys (game/parts/js/0220-round-9.js CV_KINDS): the scandal, stolen
   blueprints, a sabotaged trade deal, counterfeiting, the ratings scare and the cyberattack; w, the military mission, which can
   cut a nation's defences and mark its weakest hex. Not g (gathering intelligence) and not m (bribing a minister), which only
   learn something; and not v (swaying a vote), which is aimed at the Assembly */
export const SPY_HOSTILE = Object.freeze(['s', 'b', 'd', 'c', 'r', 'y', 'w']);
/* the week a nation's hostile missions against another are counted over, in ms of the region's own time */
export const SPY_WEEK = 7 * 86400000;
/* the outcomes of a military mission that bring a file home */
export const SPY_READS = Object.freeze(['dossier', 'informant', 'master']);
/* how long after a mission its file can still be asked for, by the server's clock */
export const SPY_ASK = 86400000;
/* models named in a file at most */
export const SPY_MODELS = 60;

export const SPY_WHY = Object.freeze({
  ca_spy_bad: 'Pick another player’s nation.',
  ca_spy_nation: 'Found your nation first.',
  ca_spy_gone: 'That nation is not in your region.',
  ca_spy_none: 'No agent of yours has read that nation’s forces in the last day.',
  ca_spy_cfg: 'Reports on a nation’s forces are not ready yet.',
});
/* why a hostile mission may not be sent: nm the target's name, N the ratios in words (functions/ca-power.js protectWords) */
export const SPY_SMALL = Object.freeze({
  people: (nm, N) => `${nm} is too small for hostile missions: you have ${N.people} times its people, or more. Gathering intelligence is still possible.`,
  power: (nm, N) => `${nm} is too small for hostile missions: your armed forces are ${N.power} times as strong as its own, or more. Gathering intelligence is still possible.`,
});
export const spyWeekWhy = (nm, max) => (max > 0 ? `You have run ${max} hostile ${max === 1 ? 'mission' : 'missions'} against ${nm} within a week. More have to wait.` : 'Hostile missions are closed for now.');

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* ── ranges ── */

/* between which two whole numbers n lies: 2 × by + 1 of them. phase, 0 up to 1, is where the ladder starts */
export function countRange(n, by, phase) {
  const w = 2 * by + 1, f = Math.floor(phase * w), lo = Math.floor((n - f) / w) * w + f;
  return [Math.max(0, lo), lo + w - 1];
}
/* between which two strengths x lies: no further from their middle than by (a part of 1). Under 1 the range starts at 0:
   next to nothing and nothing at all read the same here (a file without a model's name still tells that there is nothing) */
export function strengthRange(x, by, phase) {
  const q = (1 + by) / (1 - by), v = Math.max(1, x), i = Math.floor(Math.log(v) / Math.log(q) - phase);
  return [x < 1 ? 0 : Math.min(Math.floor(q ** (i + phase)), Math.floor(v)), Math.max(Math.ceil(q ** (i + 1 + phase)), Math.ceil(v))];
}
/* the widths, from the config's values; null while either is not set */
export function spyBlur(vals) {
  const d = vals ? vals[SPY_CFG.divs] : null, s = vals ? vals[SPY_CFG.strength] : null;
  return fin(d) && d >= 0 && fin(s) && s > 0 && s < 1 ? { divs: d, strength: s } : null;
}

/* ── missions ── */

function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* did a covert operation succeed: the game's own roll (cvRoll), which comes from the operation itself */
export const spyRoll = op => rng(hash('cov|' + op.id + '|' + op.t + '|' + op.tg + '|' + op.k))() < op.p;

/* the hostile missions a save adds: covert operations (n.cov, in the shared record) and military missions (n.intel, in the
   private half). was, now: {cov, intel} before and after; aimed: is this id a player's nation other than its own.
   → [{d, k, t, i, m, rv}]: i what the page finds it by, m its own mark, so it counts once however often a save carries it */
export function spyFresh(was, now, reg, aimed) {
  const mark = (k, i, t) => [k, String(i).slice(0, 20), String(t).slice(0, 20)].join('|'), ck = o => [o.id, o.t, o.tg, o.k].join('|'), ik = r => [r.t, r.tg].join('|'), out = [];
  const list = (o, k) => (plain(o) && Array.isArray(o[k]) ? o[k] : []).filter(plain);
  const hadC = new Set(list(was, 'cov').map(ck)), hadI = new Set(list(was, 'intel').map(ik));
  for (const o of list(now, 'cov')) if (SPY_HOSTILE.includes(o.k) && o.k !== 'w' && o.rg === reg && !hadC.has(ck(o)) && aimed(o.tg)) out.push({ d: o.tg, k: o.k, t: o.t, i: String(o.id).slice(0, 20), m: mark(o.k, o.id, o.t), rv: o.rv === 1 });
  for (const r of list(now, 'intel')) if (!hadI.has(ik(r)) && aimed(r.tg)) out.push({ d: r.tg, k: 'w', t: r.t, i: 'w' + r.t, m: mark('w', '', r.t), rv: false });
  return out;
}
/* new missions against one nation, counted with those of the week before: had the ones kept, add the new ones, each {t ms, m its
   mark}, max how many a week holds (null: no limit), span the week. One that is kept already is not counted again: a save that
   was allowed and then lost on its way comes back with it. → {w: the ones to keep}, or {over: which of add is one too many,
   until: when the next may be sent} */
export function spyCount(had, add, max, span, now) {
  const w = (Array.isArray(had) ? had : []).filter(x => plain(x) && fin(x.t) && x.t > now - span && x.t <= now).map(x => ({ t: x.t, m: String(x.m) })).sort((a, b) => a.t - b.t);
  for (const [j, { t, m }] of add.map((x, j) => [j, x]).sort((a, b) => a[1].t - b[1].t)) {
    if (w.some(x => x.m === m)) continue;
    const in7 = w.filter(x => x.t > t - span);
    if (max !== null && in7.length >= max) return { over: j, until: max > 0 ? in7[in7.length - max].t + span : 0 };
    w.push({ t, m }); w.sort((a, b) => a.t - b.t);
  }
  return { w: w.filter(x => x.t > now - span).slice(-50) };
}
/* the last mission of a nation that read nation d's forces: a gathering that succeeded, or a military mission that brought a
   dossier home. rec: its shared record; half: its private one. A device's clock may be ahead, up to the day a mission counts.
   → {i, t}, or null */
export function spyMission(rec, half, d, reg, now) {
  let best = null;
  const see = (i, t) => { if (fin(t) && Math.abs(now - t) < SPY_ASK && (!best || t > best.t)) best = { i, t }; };
  for (const o of plain(rec) && Array.isArray(rec.cov) ? rec.cov : []) if (plain(o) && o.k === 'g' && o.tg === d && o.rg === reg && fin(o.p) && spyRoll(o)) see('g' + String(o.id).slice(0, 20), o.t);
  for (const r of plain(half) && Array.isArray(half.intel) ? half.intel : []) if (plain(r) && r.tg === d && SPY_READS.includes(r.k)) see('w' + r.t, r.t);
  return best;
}
/* has a nation run anything against uid: what a retaliation answers. The page gives the right to one only for an operation that
   was exposed or traced (cvRetal); the server holds it to there being one at all */
export const spyWronged = (rec, uid, reg) => (plain(rec) && Array.isArray(rec.cov) ? rec.cov : []).some(o => plain(o) && o.tg === uid && o.rg === reg);

/* what a file says of a nation's strongest division, for the odds of an attack (functions/ca-odds.js): no more than all its
   divisions together. file: the spy's document's f; ms how long a file counts. → {t, hi} or null */
export function spySeen(file, ms, now) {
  if (!plain(file) || !fin(file.t) || !Array.isArray(file.st) || !fin(file.st[1]) || !(ms > 0) || file.t > now + 60000 || now - file.t >= ms) return null;
  return { t: file.t, hi: file.st[1] };
}

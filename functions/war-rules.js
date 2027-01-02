import { rsWar } from './research-rules.js';
/* War, round two (game/edictum.html, "war, round two"): what the referee (functions/index.js) reads in two nations'
   records, kept apart so the tests can run it (test/war-round-two.test.mjs). SIEGE_MS, SIEGE_MAX and PEACE_AUTO_MS
   match the game's. */
export const SIEGE_MS = 24 * 3600000, SIEGE_MAX = 72 * 3600000, PEACE_AUTO_MS = 24 * 3600000;
/* Peace with a nation that has stopped playing (1 December 2026; dormant decay, functions/fade-rules.js): a peace offer
   the other side leaves unanswered takes effect on its own after this long, in hours by the fade stage of the side that
   owes the answer. The further it has faded the sooner its war ends, because there is nobody there to answer.
   PEACE_AUTO_MS is the wait for a nation still being played; the game and jobs/fx/engine.mjs hold the same figures. */
export const PEACE_WAIT_H = { active: 24, quiet: 16, neglect: 8, unrest: 1, dormant: 0 };
export function peaceWaitMs(stage) { const h = PEACE_WAIT_H[stage]; return (typeof h === 'number' ? h : PEACE_WAIT_H.active) * 3600000; }
/* Economic defence is fixed when a siege begins, so later upgrades cannot move its deadline. The work's own length is
   a span of its region's time (span: functions/forbidden.js callerMs, part 0 PR 9a), which is what the game built it
   in: four times shorter in the Forbidden Reach. */
export function siegeDefence(n, cell, now = Date.now(), span = ms => ms) {
  const c = Array.isArray(n?.cities) ? n.cities.find(x => x && x.c === cell) : null;
  const level = Number.isInteger(c?.econDef) ? Math.max(0, Math.min(3, c.econDef)) : 0;
  const w = c?.econDefWork, durations = [0, 3600000, 7200000, 14400000];
  return w && Number.isInteger(w.l) && w.l === level + 1 && w.l <= 3 && Number.isFinite(w.s) && Number.isFinite(w.d) && w.d - w.s === span(durations[w.l]) && w.d <= now ? w.l : level;
}
/* how long a ceasefire of Citadel Ares has held a siege of a capital or a city up in all, in real ms (#845,
   functions/ca-halt-due.js; pz): it stands ready, and falls, as much later. 0 for any other */
const heldUp = s => (Number(s?.pz) > 0 ? Number(s.pz) : 0);
/* does a siege of a capital still stand: SIEGE_MAX from its start */
export const siegeStands = (s, now, span = ms => ms) => now - (Number(s?.t) || 0) <= span(SIEGE_MAX) + heldUp(s);
/* when a siege stands ready: its own stamp, real time as every stamp is, and the wait in real milliseconds. span turns
   a span of the region's own time into real time (part 0, PR 9a): a day of the Forbidden Reach's is six hours. */
export function siegeReady(s, span = ms => ms) {
  const level = Number.isInteger(s?.ed) ? Math.max(0, Math.min(3, s.ed)) : 0;
  return (Number(s?.t) || 0) + span(SIEGE_MS + level * 3 * 3600000) + heldUp(s);
}
/* City sieges (7 December 2026; game/edictum.html "city sieges"). Every city but a capital is besieged before the battle
   that takes it, for as long as its people say: under a million 30 minutes, one to three million an hour, more than
   three million two and a half hours (csgMs, p in millions, the game's count of the people living on the hex). A forced
   edict on the besieger's desk may hasten it by half (m 0.5) or draw it out by half again (m 1.5), once. A siege stands
   CSG_HOLD after it is ready; then the army lays it again. A nation keeps no more than CSG_MAX_ON standing at once. */
export const CSG_HOLD = 24 * 3600000, CSG_MULTS = [0.5, 1.5], CSG_MAX_ON = 8;
export function csgMs(p) { const v = typeof p === 'number' && isFinite(p) ? p : 0; return v < 1 ? 30 * 60000 : v <= 3 ? 3600000 : 2.5 * 3600000; }
/* ms is the siege's own length, a span of its region's time, so it is scaled where it is read (part 0, PR 9a) */
export function csgReady(s, span = ms => ms) { return (Number(s?.t) || 0) + span((Number(s?.ms) || 0) * (CSG_MULTS.includes(s?.m) ? s.m : 1)) + heldUp(s); }
export function csgLive(s, now, span = ms => ms) { return !!s && s.st === 'on' && now <= csgReady(s, span) + span(CSG_HOLD); }
/* a city of a player's record on hex c (its capital is besieged the old way: the battle says cap: 1) */
export function csgCityAt(n, c) { return Array.isArray(n?.cities) && n.cities.some(x => x && x.c === c); }
const GRACE_MS = 3 * 86400000, SHIELD_MS = 7 * 86400000;
export const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
/* the war between two records as the game reads it (pairWar): declared by either side and not ended since, by both
   offering peace, by an offer left unanswered (peaceWaitMs), or by a surrender ({surr: true}); g the declarer's aim
   ('c' when none: a war from before the aims), offA whether the first record has offered peace.
   stages {mine, foe}: each side's fade stage, for the wait on an unanswered offer; a side left out counts as active,
   which is what the caller of the moment is. */
export function warOf(mine, uid, foe, d, now, stages) {
  const dA = num(mine.wars?.[d]?.t), dB = num(foe.wars?.[uid]?.t), decl = Math.max(dA, dB);
  if (!decl) return null;
  const pA = num(mine.peace?.[d]), pB = num(foe.peace?.[uid]);
  if (pA > decl && pB > decl) return null;
  const off = pA > decl ? pA : pB > decl ? pB : 0;
  /* the wait is the stage of the side that owes the answer: the other one offered */
  if (off && now >= off + peaceWaitMs(stages && (pA > decl ? stages.foe : stages.mine))) return null;
  if (Math.max(num(mine.surr?.[d]), num(foe.surr?.[uid])) > decl) return { surr: true };
  const w = dA && (!dB || dA <= dB) ? mine.wars[d] : foe.wars[uid];
  return { since: decl, g: w && ['b', 'c', 'r'].includes(w.g) ? w.g : 'c', offA: pA > decl };
}
/* the war between two records (warOf) was started by the first one: the earlier of the two declarations, unless a peace or a
   surrender between them ended that war, for a record keeps a war it once declared; then the later one. False with no
   declaration at all */
export function warMine(mine, uid, foe, d) {
  const a = num(mine && mine.wars?.[d]?.t), b = num(foe && foe.wars?.[uid]?.t);
  if (!a || !b) return a > 0;
  const lo = Math.min(a, b), hi = Math.max(a, b), over = [mine.peace?.[d], foe.peace?.[uid], mine.surr?.[d], foe.surr?.[uid]].some(t => num(t) > lo && num(t) < hi);
  return over ? a > b : a <= b;
}
/* a nation nobody may attack now: in its grace after coming back (grc, GRACE_MS at most), or in the days after it rose
   again (shd, SHIELD_MS after its founding at most); the game's wrShielded */
export function shielded(n, now) {
  const g = n && n.grc;
  if (g && now >= num(g.t) && now <= num(g.u) && num(g.u) - num(g.t) <= GRACE_MS + 60000) return true;
  return !!n && num(n.shd) > now && num(n.shd) <= num(n.founded) + SHIELD_MS + 60000;
}

/* Military buildings (22 November 2026; game/edictum.html, "military buildings"): what readiness the attacker's own
   record allows. A finished Drill Ground (drillyard) brings each point back MIL_DRILL sooner, MIL_DRILL_UG more for each upgrade
   block; a finished Arsenal (armoury) holds one point more, two with all five blocks; veterans in the reserve (war, round three:
   vet {k: 'res', t, u}) one more. Read from the record, whoever holds the city now, so never less than the game
   allows (the game counts only the ones in cities it holds). */
export const MIL_DRILL = 0.2, MIL_DRILL_UG = 0.02;
/* the upgrade blocks of the best finished building k in a record's cities (0 to 5), or -1 with none */
export function milBlocks(rec, k, now) {
  let best = -1;
  for (const c of Array.isArray(rec && rec.cities) ? rec.cities.slice(0, 300) : []) {
    for (const b of Array.isArray(c && c.b) ? c.b.slice(0, 40) : []) {
      if (!b || b.k !== k || !(num(b.d) <= now)) continue;
      let u = Number.isInteger(b.ug) && b.ug >= 1 && b.ug <= 5 ? b.ug : 0;
      if (b.uu && b.uu.u === u + 1 && u < 5 && num(b.uu.d) > 0 && num(b.uu.d) <= now) u++;
      if (u > best) best = u;
    }
  }
  return best;
}
/* {cut, extra, rcut}: the share by which a point returns sooner, the points held beyond the rest, and the share
   research takes off a point's time before the Drill Ground's cut (the game's readyMs wrappers run in that order:
   functions/research-rules.js rsWar) */
export function milReady(rec, now) {
  const d = milBlocks(rec, 'drillyard', now), a = milBlocks(rec, 'armoury', now), v = rec && rec.vet;
  const vet = !!v && v.k === 'res' && num(v.t) <= now && num(v.u) > now, rs = rsWar(rec);
  const gs = gsTier(rec, now);
  return { cut: d >= 0 ? MIL_DRILL + MIL_DRILL_UG * d : 0, extra: (a >= 5 ? 2 : a >= 0 ? 1 : 0) + (vet ? 1 : 0) + rs.extra, rcut: rs.rcut,
    bcut: gs.t >= 2 && gs.ln === 'blitz' ? GS_BLITZ : 0 };
}

/* The General Staff (28 November 2026; game/edictum.html, "the General Staff"): an army may take CONQ_BASE hexes in any
   CONQ_WIN, CONQ_STEP more with a General Staff and CONQ_STEP more again with High Command (tier II), whose Blitz
   Command line brings readiness back GS_BLITZ sooner. Read from the record whoever holds the city, so never less than
   the game allows (it counts only one in a city it holds). The referee counts the conquests its own log has for the
   last CONQ_WIN (q: a battle won that took land), with CONQ_SLACK to spare: a hex taken twice in a day counts once in
   the game, and a won battle whose save never landed is not on the record at all.
   7 December 2026 (owner): CONQ_BASE 16 -> 28 and the window CONQ_WIN 24 hours -> 21, so 33 with a General Staff and 38
   with High Command. The game keeps the old rule for conquests before then (gsV2); here the new one holds at once,
   which is only ever more generous than the game. */
export const CONQ_BASE = 28, CONQ_STEP = 5, CONQ_SLACK = 2, GS_BLITZ = 0.1, CONQ_WIN = 21 * 3600000;
/* the best finished General Staff in a record's cities: its tier (0 none, 1, 2) and line */
export function gsTier(rec, now) {
  const out = { t: 0, ln: '' };
  for (const c of Array.isArray(rec && rec.cities) ? rec.cities.slice(0, 300) : []) {
    for (const b of Array.isArray(c && c.b) ? c.b.slice(0, 40) : []) {
      if (!b || b.k !== 'staffhq' || !(num(b.d) > 0 && num(b.d) <= now)) continue;
      let t = Number.isInteger(b.tr) && b.tr >= 2 ? 2 : 1, ln = t >= 2 && typeof b.ln === 'string' ? b.ln : '';
      const tu = b.tu;
      if (t < 2 && tu && typeof tu === 'object' && num(tu.l) >= 2 && num(tu.d) > 0 && num(tu.d) <= now) { t = 2; ln = typeof tu.ln === 'string' ? tu.ln : ''; }
      if (t > out.t || (t === out.t && ln === 'blitz')) { out.t = t; out.ln = ln; }
    }
  }
  return out;
}
/* hq: what the nation's Staff HQ at a military base counts for (functions/ca-bld-core.js bldHQ, #808) */
export const conqCapOf = (rec, now, hq = 0) => CONQ_BASE + CONQ_STEP * Math.min(2, Math.max(gsTier(rec, now).t, hq));
/* a raid takes no land: a war whose aim is a raid (the game counts it a raid only for the side that declared it, so
   this is the more generous reading) */
export function raidOf(mine, uid, foe, d, now, stages) { const w = foe ? warOf(mine, uid, foe, d, now, stages) : null; return !!w && !w.surr && w.g === 'r'; }
/* a point's time with the cut, rounded as the game rounds it (after a training pact's) */
export const milMs = (ms, cut) => cut > 0 ? Math.round(ms * (1 - cut)) : ms;

/* A master spy's gift (27 November 2026; game/edictum.html sendSpy and spyGiftRule). A master result adds a readiness
   point to the game's own count; before this the referee never heard of it and only kept one point of slack, so the first
   gift of a war was covered and later ones were refused at the last attack ("the referee counts no readiness left").
   Now the referee credits the gifts from the spy reports in the private half (nationx/<uid>, intel), at the next battle:
   each report of kind 'master' that gave a point (rp 1; one from an older build has no rp and counts), no older than
   SPY_GIFT_AGE, and at least SPY_GIFT_GAP after the last one credited (gt, kept in armies/<uid>). The game keeps the same
   gap, so it shows no point the referee will not credit, and a record typed with made-up reports gains one point per
   SPY_GIFT_GAP at most. The reports carry the game's own times, so a few minutes ahead of the server's are allowed.
   → {k: the points to credit, gt: the time of the last report credited (gt itself when none)} */
export const SPY_GIFT_GAP = 30 * 60000, SPY_GIFT_AGE = 6 * 3600000, SPY_GIFT_SKEW = 10 * 60000;
export const spyGave = r => !!r && typeof r === 'object' && r.k === 'master' && (r.rp === undefined || r.rp === 1);
export function spyGifts(intel, gt, now) {
  let last = num(gt), k = 0;
  const ts = (Array.isArray(intel) ? intel.slice(0, 40) : []).filter(spyGave).map(r => num(r.t))
    .filter(t => t > now - SPY_GIFT_AGE && t <= now + SPY_GIFT_SKEW).sort((a, b) => a - b);
  for (const t of ts) if (t > last && (!last || t >= last + SPY_GIFT_GAP)) { k++; last = t; }
  return { k, gt: last };
}

/* the capital moves (24 November 2026, the owner: "if there are other cities, the capital moves to the 2nd largest city,
   so the war keeps on going"). When a capital falls and its nation has another city, the government moves there and the
   nation fights on; only a nation with no city left falls. The new capital is its biggest city: the most finished
   buildings, then the oldest, then by id, as the record has them (by id, not by hex: a record from before the frontier
   numbers its hexes on the charted map, and the referee knows no map). Left out: the capital itself (the record's first
   city, as the game saves it, and capitalId), every capital that fell before (prior: the cities they were, ci), and the
   cities the attacker's game sees held by another nation (occ). null when none is left: the nation falls. */
/* the capitals nation n lost before while its government moved on, oldest first: of its sieges, those of the nation as
   founded now, since its land last began (another region, or a sleep) */
export function capitalsLost(sieges, n) {
  const df = num(n && n.founded), d = n && Array.isArray(n.dorm) && n.dorm.length ? num(n.dorm[n.dorm.length - 1]?.b) : 0, from = Math.max(num(n && n.mvAt), d);
  return sieges.filter(x => x && x.st === 'fell' && typeof x.ni === 'string' && num(x.df) === df && num(x.ft) > from).sort((a, b) => num(a.ft) - num(b.ft));
}
/* the fall the record does not know of yet: its capital is where its government fled (ni, nn), until a save since then
   says where it stands (capAt). From then on the record's own first city is the capital: since 2 January 2027 a government
   may move to another city by itself (docs/move-capital.md), after a fall too, and the city it fled to is one like any other */
const fledTo = (n, prior) => { const F = prior[prior.length - 1]; return F && !(num(n && n.capAt) > num(F.ft)) ? F : null; };
export function capitalId(n, prior = []) {
  const F = fledTo(n, prior), cs = n && Array.isArray(n.cities) ? n.cities : [];
  return String(F && F.ni || (cs[0] && cs[0].id) || 'cap');
}
export function capitalName(n, prior = []) { const F = fledTo(n, prior); return F && F.nn || (n && n.capital); }
export function successor(n, { prior = [], occ = [], now = Date.now() } = {}) {
  const cs = Array.isArray(n && n.cities) ? n.cities.filter(c => c && typeof c === 'object' && typeof c.id === 'string' && c.id) : [];
  if (!cs.length) return null;
  const out = new Set([cs[0].id, capitalId(n, prior), ...prior.map(F => F && F.ci), ...(Array.isArray(occ) ? occ : [])].filter(x => typeof x === 'string'));
  let best = null;
  for (const c of cs) {
    if (out.has(c.id)) continue;
    const k = builtKeys(c, now).length, t = num(c.t);
    if (!best || k > best.k || (k === best.k && (t < best.t || (t === best.t && c.id < best.c.id)))) best = { c, k, t };
  }
  return best ? best.c : null;
}
/* a city's finished buildings, by key (what the attacker may keep of a capital it takes over: sieges/<id>.cb) */
export const builtKeys = (c, now) => (c && Array.isArray(c.b) ? c.b : []).filter(b => b && typeof b.k === 'string' && num(b.d) <= now).map(b => b.k.slice(0, 24)).slice(0, 25);

/* what a fallen nation was, kept with its fall (sieges/<id>.m) for the monument every game draws where its capital stood
   (game/edictum.html, "monuments to fallen nations"): its record goes once its player founds a nation again. Short
   strings, a few counts, and its flag as it flew (a flag too big to keep is kept without its layers) */
export function memorial(n) {
  n = n && typeof n === 'object' ? n : {};
  const s = (v, k = 40) => typeof v === 'string' ? v.slice(0, k) : '';
  const f = n.flag && typeof n.flag === 'object' && !Array.isArray(n.flag) ? n.flag : {};
  let fl = f;
  try { if (JSON.stringify(f).length > 4000) fl = { p: s(f.p), c: Array.isArray(f.c) ? f.c.slice(0, 3).map(x => s(x, 9)) : [], e: s(f.e), ec: s(f.ec, 9) }; } catch (e) { fl = {}; }
  const count = v => Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0;
  const dec = Number.isInteger(n.dec) ? n.dec : Array.isArray(n.answered) ? n.answered.filter(a => a && a.o >= 0).length : 0;
  return { pre: s(n.pretitle), ld: s(n.leader), ru: s(n.ruler), mo: s(n.motto, 80), dem: s(n.demonym), cur: s(n.currency, 30), ani: s(n.animal, 30),
    fl, mc: s(n.mapc, 9), pop: Math.round(num(+n.pop) * 100) / 100, ct: count(n.cities), ach: count(n.ach), dec };
}

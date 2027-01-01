/* The odds of an attack before it sets out (#826; docs/ca-odds.md; ideas 59, 285, 400, 433 and 476 in the private design
   document). Picking a division for a hex, the page asks:

     civic({op: 'caOdds', c, f, d: [[division, over the sea (0 or 1)]…]}) →
       {ok, rv, c, f, g: {terrain, forest}, foe, d: {[division]: {p: [low, high], why, next?, su, sea, out, sup, lo, hi, u}}, best}

   for its own divisions against hex c of the player's nation f, in the order the page lists them (the soonest there first).

   What the asker knows, and nothing else (idea 433). This module never reads the other nation's private documents: not its
   army, its divisions, its designs, its ledger, its marches, nor who holds a hex in the field. It reads what every player
   may see of it: its Military Power title and its bases (caPublic/{f}), and today's army and the land it took in war from
   its public record; and what the asker's own agents know (caForces/{uid}/spy/{f}). So nothing it answers can tell more: two
   nations that look alike from outside, and to the asker's agents, get the same answer.

   A range, then, not one number (idea 59: that is where spying matters). The battle is the real one (functions/ca-fight.js
   attackOn), fought twice:
     at best    its Home Guard alone defends: no division of its is in range. Nobody saw the attack coming, where that can be:
                an attack steps onto its target from land the asker holds, so the border patrols every nation has see it
                (functions/ca-warn-core.js, #856), and it is no surprise while they are on;
     at worst   the strongest division its title allows defends, dug in: every unit that nation may have, in one division, of
                the branch that does best against this attack on this ground, with its models' weaknesses worked away. The
                attack was seen, and that nation raised the alert there (#860): whether it did, or could, nobody tells the asker.
   A real battle's chance lies between the two (test/ca-odds.test.mjs fights hundreds and checks each), as long as the title is
   up to date. What narrows it, all of it public:
     - the title: a Standing Army is under 250 in all, so no division of its can be stronger, its Home Guard taken off;
     - its bases: with none within the longest range there is, a division on the hex is far from home, and out of supply.
     - a file its agents brought home (#853, functions/ca-spy.js), while it counts (spy.fresh): its divisions together are no
       stronger than the file's higher number, so no single one is. It is the asker's own document.
   What widens it: an army its government keeps classified (then its Home Guard is not known either, unless the asker's agents
   read it within the week), and land it took in war, which a division of its may still hold in the field: there its Home
   Guard does not fight (functions/ca-fight.js), so at best a handful of soldiers do.

   Each end comes with its four buckets (forces, situation, ground, support) for both sides, the asker's own battalions one by
   one, and of the enemy only the strength in all and what it was reckoned from. best is the division with the best odds of
   those that can set out now: both ends together, the first listed where two are level.

   It writes nothing and holds nothing: its transaction is read only. The departure is judged by its own rules when the march
   is sent (functions/ca-march.js marchDepart). ca1's (functions/ca-gate.js): refused (ca_off) outside the Forbidden Reach
   while Citadel Ares 1 is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { forcesGate, forceRef, forcesRef, publicRef, CA_FORCES, CA_TITLES, TITLE_CFG } from './ca-forces.js';
import { armyNow, forcesLoad, unitStrength } from './ca-strength.js';
import { attackOn, fightCfg, gridOf, groundAt, guardUnits, BASE_COL, SEA_SLOW } from './ca-fight.js';
import { marchReady, fought, MARCH_START_WHY } from './ca-march.js';
import { marchAt, marchDist, marchSupply, MARCH_BRANCHES } from './ca-march-core.js';
import { MARCH_COL, NATION_FIELDS, foeSaved, savedOf } from './ca-march-due.js';
import { BLD_TOP, bldArmy, bldFx } from './ca-bld-core.js';
import { armyNumber, isNpc } from './ca-npc-core.js';
import { rfKept } from './ca-div-core.js';
import { weakOf } from './ca-cap.js';
import { LEVELS } from './ca-designs.js';
import { siegeFort } from './ca-siege-core.js';
import { caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { nationText } from './nationtext.js';
import { regionMs } from './forbidden.js';
import { drOn } from './ca-drill-core.js';
import { SPY_CFG, spySeen } from './ca-spy-core.js';
import { warnCover, warnLeft, warnSees } from './ca-warn-core.js';

export const ODDS_OP = 'caOdds';
export const isOddsOp = op => op === ODDS_OP;
/* divisions asked about at once */
export const ODDS_MAX = 40;
export const ODDS_WHY = Object.freeze({
  ca_odd_bad: 'Pick a hex of another nation, and divisions of yours.',
  ca_odd_nation: 'Found your nation first.',
  ca_odd_gone: 'That nation is not in your region.',
  ca_odd_cfg: 'The numbers for battles are not all set yet, so the odds cannot be worked out.',
});
/* what a government keeps to itself (the game's CLS): its armed forces, and how long an agent's reading of it holds
   (CLS_READ, game/parts/js/0910-founding-draws-one-page.js) */
const CLASSIFIED = 'mil', READ_MS = 7 * 86400000;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const refuse = code => new HttpsError(code === 'ca_odd_bad' ? 'invalid-argument' : 'failed-precondition', ODDS_WHY[code], { code });
const r3 = x => Math.round(x * 1000) / 1000;

/* the odds as asked for: {c, f, d: [{id, sea}]}, or null */
export function oddsInput(q) {
  if (!plain(q) || !Number.isInteger(q.c) || q.c < 0 || q.c >= 1e7 || !uidOk(q.f)) return null;
  if (!Array.isArray(q.d) || q.d.length < 1 || q.d.length > ODDS_MAX) return null;
  const d = q.d.map(x => (Array.isArray(x) && x.length === 2 && idOk(x[0]) && (x[1] === 0 || x[1] === 1) ? { id: x[0], sea: x[1] === 1 } : null));
  return d.some(x => !x) || new Set(d.map(x => x.id)).size !== d.length ? null : { c: q.c, f: q.f, d };
}

/* ── what is known of the defender ── */

/* does a nation keep its armed forces classified? Its choice (vl.c) alone is asked, not how many topics it may classify: one
   chosen beyond that number is taken as classified too, which tells less, never more */
export const armyClassed = rec => plain(rec) && plain(rec.vl) && Array.isArray(rec.vl.c) && rec.vl.c.includes(CLASSIFIED);
/* did the asker's agents read it within the week? mine: the asker's own private half (nationx/{uid}: ifl, its files) */
export function armyRead(mine, foe, now) {
  const f = plain(mine) && plain(mine.ifl) ? mine.ifl[foe] : null, t = plain(f) && plain(f.r) ? f.r[CLASSIFIED] : 0;
  return fin(t) && t > 0 && t <= now + 60000 && now - t < READ_MS;
}
/* the defender on hex to, from public facts alone.
     rec    its saved record; na its army number; shown: whether the asker may know it
     sum    its public summary (caPublic/{f}), or null: a nation without one holds no base yet, and is a Militia
     cols   the grid's width; C fightCfg's; titles the config's power.titles
     seen   what the asker's agents know of its divisions (functions/ca-spy-core.js spySeen), or null
   → {t: its title, top: what all its forces together stay under (Infinity for the highest title), guard: its Home Guard's
      units (functions/ca-fight.js guardUnits), gs: their strength, or null while its army is not known, taken: it took the hex
      in war, near: one of its bases is within the longest range there is, fort: what a base of its on the hex adds to
      whoever defends it (#832; its level is public), b: how many bases it has, seen} */
export function foeKnown({ rec, na, shown, sum, to, cols, C, titles, seen = null }) {
  const i = Math.max(0, CA_TITLES.findIndex(t => plain(sum) && t.k === sum.title)), at = Array.isArray(titles) ? titles[i] : undefined;
  const taken = (plain(rec) && Array.isArray(rec.conq) ? rec.conq : []).some(e => plain(e) && !e.n && e.c === to);
  const guard = shown ? guardUnits(na, C.guard, C.str) : [];
  const far = Math.max(0, ...MARCH_BRANCHES.flatMap(b => C.march.range[b] || []));
  const bases = plain(sum) && Array.isArray(sum.bases) ? sum.bases : [], on = bases.find(b => plain(b) && b.hex === to);
  return { t: CA_TITLES[i].k, top: fin(at) ? at : Infinity, seen, guard, gs: shown ? guard.reduce((s, u) => s + unitStrength(u, C.str), 0) : null, taken,
    near: bases.some(b => plain(b) && Number.isInteger(b.hex) && marchDist(b.hex, to, cols) <= far), fort: on ? siegeFort(C.vals, on.lv) : 0, b: bases.length };
}

/* ── the odds ── */

/* one end of the range, as the page draws it: each side's four buckets and its strength in all. A of the attack, D of the
   defence (null: no limit is known), each a battle's result */
function end(p, A, D) {
  const a = A.sides.att, d = D ? D.sides.def : null;
  return { p, a: { f: r3(a.raw), s: r3(a.situation.used), u: r3(a.support.used), v: r3(A.att) },
    d: d ? { f: r3(d.raw), s: r3(d.situation.used), g: r3(d.ground.used), t: r3(D.terrain), u: r3(d.support.used), v: r3(D.def) } : null };
}
/* the odds of one division's attack, from its battalions as they fight (armyNow's units), and what is known of the defender
   (foeKnown). su: what the surprise is worth, where it can be one (0 where it cannot); al: what an alert would be, for a nation
   that can raise one (#860); staff: what the asker's Staff HQ adds (#808), and hq: the most the defender's may.
   → {lo, hi} (end), and u: each of its battalions [{i, m, mk, n, r, f, up, sl, c: [least, most], s: [least, most]}]: the units,
   one unit's rating, its experience and morale, the ground's help, what slows it, the counter and its strength */
export function oddsOf({ units, foe, where, sea, mountainTroops, out, su, C, al = C.alert, staff = 0, hq = 0 }) {
  const as = { units, where, sea, mountainTroops, out, fort: foe.fort || 0, staff, C }, [min, max] = C.cfg.odds, chance = (a, d) => Math.max(min, Math.min(max, a + d > 0 ? a / (a + d) : 0.5));
  /* at best: its Home Guard, or on land it took in war nobody that is known of */
  const B = attackOn({ ...as, surprise: su })(foe.taken ? [] : foe.guard, false);
  /* at worst: a division of one branch, whichever holds this ground best against this attack. The formula weighs each side by
     the other's mix, evenly, so no mixture of branches does better than the best one alone. Its strength is one tier I unit's
     rating times as many as make it: only the product counts. Its models' self-defence at the highest level (#815) */
  const fight = attackOn({ ...as, surprise: 0, alert: al }), most = Math.min(foe.top - (foe.gs || 0), foe.seen ? foe.seen.hi : Infinity), open = most === Infinity, s = open ? 1 : Math.max(0, most);
  const of = b => fight([{ branch: b, tier: 1, count: s / C.cfg.tierBase[0], sections: 0, exp: 1, morale: 1, sd: LEVELS }], true, !foe.near, hq);
  const W = (s > 0 ? MARCH_BRANCHES.map(of) : []).concat(foe.guard.length || !(s > 0) ? [fight(foe.guard, false)] : []);
  const A = W.reduce((x, y) => (y.att < x.att ? y : x)), D = open ? null : W.reduce((x, y) => (y.def > x.def ? y : x));
  const lo = end(D ? chance(A.att, D.def) : min, A, D), hi = end(chance(B.att, B.def), B, B);
  const ua = A.sides.att.units, ub = B.sides.att.units, two = (x, y) => [r3(Math.min(x, y)), r3(Math.max(x, y))];
  return { lo, hi, u: ub.map((x, j) => { const u = units[x.i]; return { i: u.i, m: u.m, mk: u.mk, n: u.count, r: r3(x.r), f: r3(x.f), up: r3(x.up), sl: r3(x.slow), c: two(x.c, ua[j].c), s: two(x.s, ua[j].s) }; }) };
}
/* the best choice: of the divisions that can set out now, the one with the best odds, both ends together. Level to half a
   percent, the first listed. list: [{id, why, p: [low, high]}] → its id, or '' */
export function bestOf(list) {
  let best = null;
  for (const x of list) if (!x.why && (!best || x.p[0] + x.p[1] > best.p[0] + best.p[1] + 0.01)) best = x;
  return best ? best.id : '';
}

/* what caOdds answers, in its transaction. cfg: the config as caCfgLoad gives it; q: oddsInput's */
export async function oddsAnswer(tx, db, { uid, reg, parts, cfg, q, now = Date.now() }) {
  forcesGate(reg, parts);
  if (q.f === uid) throw refuse('ca_odd_bad');
  const C = fightCfg(cfg.vals), grid = gridOf(reg);
  if (C.missing.length) throw refuse('ca_odd_cfg');
  if (!grid || q.c >= grid.cols * grid.rows) throw refuse('ca_odd_bad');
  const [[nat, them], [sum], own, M] = await Promise.all([
    tx.getAll(db.doc('nations/' + uid), db.doc('nations/' + q.f), { fieldMask: [...NATION_FIELDS, 'army'] }),
    tx.getAll(publicRef(db, q.f)),
    tx.get(forcesRef(db, uid).collection(BASE_COL)),
    forcesLoad(tx, db, [uid]),
  ]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_odd_nation');
  const rec = savedOf(nat), foeRec = foeSaved(them, q.f, reg, rec, uid);
  if (!foeRec) throw refuse('ca_odd_gone');
  const F = M.get(uid), army = plain(F.army) && F.army.reg === reg ? F.army : {}, divs = plain(army.div) ? army.div : {};
  const mine = q.d.filter(x => Object.prototype.hasOwnProperty.call(divs, x.id) && plain(divs[x.id]));
  /* where its divisions in the field stand; and, only where the other one's army is classified, whether it was read */
  const away = mine.filter(x => idOk(divs[x.id].mr)), hid = armyClassed(foeRec);
  const [marches, half, spied] = await Promise.all([
    away.length ? tx.getAll(...away.map(x => forceRef(db, uid, MARCH_COL, divs[x.id].mr))) : [],
    hid ? tx.getAll(db.doc('nationx/' + uid)) : [],
    idOk(q.f) ? tx.getAll(forceRef(db, uid, 'spy', q.f)) : [],
  ]);
  const on = new Map(away.map((x, i) => [x.id, marches[i].exists && marches[i].get('reg') === reg && marches[i].get('div') === x.id ? marches[i].data() : null]));
  const shown = !hid || armyRead(halfOf(half[0]), q.f, now), where = groundAt(reg, q.c);
  const foe = foeKnown({ rec: foeRec, na: armyNumber(q.f, them, now), shown, sum: sum.exists && sum.get('reg') === reg ? sum.data() : null, to: q.c, cols: grid.cols, C, titles: cfg.vals[TITLE_CFG],
    seen: spySeen(spied[0] && spied[0].exists && spied[0].get('reg') === reg ? spied[0].get('f') : null, regionMs(reg, (cfg.vals[SPY_CFG.fresh] || 0) * 3600000), now) });
  const A = armyNow(F, C.str, weakOf(cfg.vals, now)), bases = new Map(own.docs.filter(s => s.get('reg') === reg).map(s => [s.id, { id: s.id, ...s.data() }]));
  const mt = !!(plain(rec.policies) && rec.policies.mountainTroops), d = {}, list = [];
  /* a computer nation raises no alert (#860) */
  const al = isNpc(q.f) ? 0 : C.alert;
  /* its own Staff HQ, and at worst the best there is for a defender that has a base (#808): what stands at one, nobody is told */
  const staff = bldArmy(cfg.vals, [...bases.values()]), hq = !isNpc(q.f) && foe.b ? bldFx(cfg.vals, 'staff', BLD_TOP) || 0 : 0;
  /* the defender's patrols see every attack as it is sent, from a hex the asker holds: what it cannot have is the surprise */
  const pat = warnSees(warnCover({ g: 'oe' }), 1, warnLeft(k => cfg.vals[k]));
  for (const { id, sea } of mine) {
    const D = divs[id], units = plain(A.divs[id]) ? A.divs[id].units : [], base = bases.get(D.b) || null, m = on.get(id) || null;
    /* one on its way somewhere cannot be sent, and one with no unit fights nothing: neither has odds */
    if (!units.length || (D.mr && !(m && marchAt(m) >= 0))) continue;
    const R = marchReady(cfg.vals, D, base, rec, reg, now), refit = (Array.isArray(D.s) ? D.s : []).some(sl => sl && rfKept(sl.rf));
    const why = refit ? 'ca_mar_refit' : drOn(D) ? 'ca_mar_drill' : R.p >= 1 ? '' : 'ca_mar_ready', S = marchSupply(base ? base.c : null, q.c, units, grid.cols, C.march), su = pat || (m && fought(m)) ? 0 : C.surprise;
    const O = oddsOf({ units, foe, where, sea, mountainTroops: mt, out: !S.ok, su, al, staff, hq, C });
    /* each end rounded outwards, so the range still holds the chance */
    const p = [Math.floor(O.lo.p * 1000 + 1e-6) / 1000, Math.ceil(O.hi.p * 1000 - 1e-6) / 1000];
    d[id] = { p, why, ...(why === 'ca_mar_ready' && R.next ? { next: R.next } : {}), su: r3(su), sea: sea ? SEA_SLOW : 1, out: S.ok ? 0 : C.cfg.supply, sup: { d: base ? S.d : null, r: r3(S.r) }, lo: O.lo, hi: O.hi, u: O.u };
    list.push({ id, why, p });
  }
  return { ok: true, rv: Number.isInteger(army.rv) ? army.rv : 0, c: q.c, f: q.f, g: where, mt, dig: C.dig, al, pat,
    foe: { t: foe.t, top: foe.top === Infinity ? null : foe.top, gs: foe.gs === null ? null : r3(foe.gs), gu: foe.guard.map(u => ({ m: u.m, n: u.count })), hid: !shown, taken: foe.taken, near: foe.near, fort: r3(foe.fort), ...(foe.seen ? { seen: foe.seen } : {}) }, d, best: bestOf(list) };
}
/* a private half of a record (nationx/), or {} */
const halfOf = s => { try { const n = s && s.exists ? JSON.parse(nationText(s) || 'null') : null; return plain(n) ? n : {}; } catch { return {}; } };

/* why a division cannot set out now, in the march's own words */
export const oddsWhy = code => MARCH_START_WHY[code] || '';

/* civic({op: 'caOdds', …}): auth is the caller's (a test account's region is the Reach) */
export async function caOddsOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = oddsInput(d);
  if (!q) throw refuse('ca_odd_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_odd_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  return db.runTransaction(tx => oddsAnswer(tx, db, { uid, reg, parts, cfg, q, now }), { readOnly: true });
}

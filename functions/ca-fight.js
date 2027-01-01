/* Battles at arrival (#828, #829 and #831; ideas 150, 107, 431, 476, 463, 89, 440, 469, 275, 142, 468 and 470 in the private design document;
   docs/ca-marches.md › The battle at arrival). When an attack arrives at war, the resolver (functions/ca-march-due.js, the
   arrive handler) fights the battle there and then, whoever is online:
     - each side's strength from the server's army ledger and designs alone (functions/ca-strength.js armyNow);
     - who defends (#829): the defender's divisions that may (defendersOf: in range of their base, or dug in on the hex
       first, and rested since their last battle, one a tick) and the Home Guard (guardUnits) weighed against this attack on
       this hex; the strongest division defends, unless the Home Guard is stronger still, never both together (fightOut).
       A hex a division holds in the field is defended by that division (#831);
     - supply (#831): a side whose division fights beyond its range from its base is out of supply, battle.supply less,
       once (marchSupply);
     - the attacker's chance from the battle formula (functions/ca-battle.js battle), on the target hex's own ground, its
       sea crossing and Mountain Troops; a defender dug in when its division got there first (interception, #827);
     - the surprise (#843): an attack nobody saw coming, in its division's first battle, has battle.surprise in the situation
       bucket (surprised);
     - the dice rolled on the server, as the referee rolls today;
     - both sides' losses by the odds, in whole units (#830, functions/ca-loss-core.js), sealed at once in their ledgers and
       divisions (lossesSeal), the defender's too while offline, so both games show them as they show anything the server
       writes to their army; their crews wounded or killed, and the experience of the battalions that fought;
     - the battle kept for the admins with the config's version it was fought with (caBattles/{id});
     - won, the division holds the hex (HOLD_COL), and its land passes unless landStays says why not (#831).
   This module works the battle out and writes nothing; the handler writes. What later parts replace:
     - a division destroyed (#833);
     - the post bonus (part 1f);
     - fuel, ammunition and cut supply lines (part 2), the popup (#834).
   A hex with a base on it is won, and the base besieged, before it falls: functions/ca-siege-due.js (#832). */
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { battle, cfgFrom } from './ca-battle.js';
import { ALERT_CFG } from './ca-plan-core.js';
import { expOf, moraleOf, strCfg } from './ca-strength.js';
import { HOLD_COL } from './ca-forces.js';
import { marchCfg, marchDugIn, marchHolds, marchSupply } from './ca-march-core.js';
import { cmdOf, cmdWin } from './ca-cmd-core.js';
import { lossCfg, lossRates, lossesOf, xpGain } from './ca-loss-core.js';
import { brigadesOf, guardCounts, MUSTER_SHOPS } from './ca-muster.js';
import { BLUEPRINTS } from './ca-designs.js';
import { csgCityAt, warOf } from './war-rules.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the battles' own collection, read by nobody but the admins (firestore.rules has no match for it) */
export const BATTLE_COL = 'caBattles';
/* who holds a hex in the field (#831): caHex/{region}_{hex} {reg, c, u, d, m, t, ps}: the last nation whose division took
   it (u), from whom (d), with which march (m), when (t), and whether its land passed (ps). Written and read by the server
   alone (no rule opens it): the map shows a hex as its old owner's until the winner's game has saved the conquest, and a
   march onto it must meet the division standing there. The document only says where to look: the hex is held while a march
   of that nation holds it (marchHolds) */
export { HOLD_COL };
export const holdRef = (db, reg, c) => db.doc(`${HOLD_COL}/${reg}_${c}`);
/* the hexes a border war may take, as the game's BORDER_CAP (test/ca-battles.test.mjs checks they match) */
export const BORDER_CAP = 12;
/* what digging in adds to a defence (ground bucket): a config entry, set in the portal; nothing while it is unset */
export const DIG_KEY = 'battle.dig';
/* what an attack nobody saw coming adds to its strength (situation bucket, #843): as digging in, nothing while it is unset */
export const SURPRISE_KEY = 'battle.surprise';
/* today's sea crossing: an attack across water fights with 25% less strength, as long as there is no navy (part 2) */
export const SEA_SLOW = 0.75;
/* a battle whose numbers are not all set yet is put off this long, and fought then */
export const FIGHT_LATER = 3600000;
/* the defender's marches to the target read for interception, at most */
export const DUG_READ_MAX = 20;
/* a defending division fights at most one battle a tick (idea 469): the resolver's tick, five minutes on the region clock
   (functions/ca-tick.js; the Forbidden Reach's 75 seconds are five minutes on its clock) */
export const DEF_REST = 300000;
/* the Home Guard's numbers (functions/ca-muster.js): its share of today's army, and Muster Day's units a brigade and mix */
export const GUARD_KEYS = Object.freeze(['guard.share', 'muster.perBrigade', 'muster.mix']);
/* the bases' collection under caForces/{uid} (functions/ca-forces.js FORCE_KINDS) */
export const BASE_COL = 'bas';

const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* the ground of a battle: each region's hexes, from ca-battle-ground.json (tools/build-civic.mjs, from the game's own map):
   runs of one letter, w water, l lowland, h hills, m mountains, upper case in forest */
let groundFile = null;
const groundMemo = new Map();
const CODE = { w: 0, l: 1, h: 2, m: 3 };
function groundOf(reg) {
  if (groundMemo.has(reg)) return groundMemo.get(reg);
  if (!groundFile) groundFile = JSON.parse(readFileSync(new URL('./ca-battle-ground.json', import.meta.url), 'utf8'));
  const runs = groundFile.regions && typeof groundFile.regions[reg] === 'string' ? groundFile.regions[reg].split(',') : null;
  let g = null;
  if (runs) {
    const n = runs.reduce((t, r) => t + parseInt(r.slice(1), 36), 0), a = new Uint8Array(n);
    let i = 0;
    for (const r of runs) {
      const ch = r[0], low = ch.toLowerCase(), k = parseInt(r.slice(1), 36), v = (CODE[low] || 0) + (ch !== low ? 4 : 0);
      a.fill(v, i, i + k);
      i += k;
    }
    g = a;
  }
  groundMemo.set(reg, g);
  return g;
}
const TERRAIN = ['lowland', 'lowland', 'hills', 'mountains'];
/* a hex's ground as the battle formula reads it: {terrain, forest}; lowland where the map has none (made land, an unknown
   region) */
export function groundAt(reg, c) {
  const g = groundOf(reg), v = g && Number.isInteger(c) && c >= 0 && c < g.length ? g[c] : 0;
  return { terrain: TERRAIN[v & 3], forest: (v & 4) !== 0 };
}

/* a region's grid, as the game builds it ({cols, rows}, functions/ca-bases.js regionGrid answers the same), or null */
export function gridOf(reg) {
  const R = (DATA.regions || []).find(r => r.id === reg) || (DATA.hidden && DATA.hidden.id === reg ? DATA.hidden : null);
  return R && Number.isInteger(R.cols) && Number.isInteger(R.rows) ? { cols: R.cols, rows: R.rows } : null;
}

/* the numbers a battle needs: the formula's, strength's, the Home Guard's, the losses' (#830), the ranges, and digging in;
   vals, the config's own, for self-defence and the crews. missing lists the keys with no value yet (digging in, the surprise
   and the ranges never hold a battle up: nothing, and the rules' own, while unset) */
export function fightCfg(vals) {
  const get = k => (plain(vals) ? vals[k] : undefined), b = cfgFrom(get), s = strCfg(get), l = lossCfg(get), dig = get(DIG_KEY), sp = get(SURPRISE_KEY), al = get(ALERT_CFG.bonus);
  const guard = { share: get('guard.share'), per: get('muster.perBrigade'), mix: get('muster.mix') };
  const gm = GUARD_KEYS.filter(k => get(k) === undefined || get(k) === null);
  return { cfg: b.cfg, str: s.cfg, dig: fin(dig) && dig > 0 ? dig : 0, surprise: fin(sp) && sp > 0 ? sp : 0, alert: fin(al) && al > 0 ? al : 0, march: marchCfg(get), guard, loss: l.cfg, vals: plain(vals) ? vals : {}, missing: [...new Set([...b.missing, ...s.missing, ...gm, ...l.missing])] };
}

/* the dice: a number in [0, 1), as the referee rolls today (functions/index.js) */
export const dice = () => crypto.randomInt(0, 1e6) / 1e6;

/* who may defend a hex (#829; ideas 89, 144, 469): the defender's divisions with units, rested since their last battle (one
   battle a tick: DEF_REST on the region clock, from div.{id}.df), and
     - its division whose move got to the hex before the attack (interception, marchDugIn), dug in, wherever its base; or
     - its division at home (not away on a march) whose base is in range of the hex: in supply there (marchSupply, by its
       shortest-ranged unit).
   A hex its division holds in the field (#831, idea 470: it took it, or moved onto a hex held; marchHolds) is defended by
   that division, dug in, as the first one there: then nobody else is asked. While it rests after a battle, the others are.
   out: a division on the hex beyond its range from its base, out of supply (one with no base left too).
   D the defender's army (armyNow), army its record, bases [{id, c}], to the hex, cols the grid's width, atk the attack
   ({h, end}), moves its marches to the hex, at the battle's time, rest DEF_REST on the region clock, mcfg marchCfg's.
   → [{div, dug, out, hold}], by id */
export function defendersOf({ D, army, bases, to, cols, atk, moves, at, rest, mcfg }) {
  const divs = D && plain(D.divs) ? D.divs : {}, rec = army && plain(army.div) ? army.div : {};
  const baseAt = new Map((Array.isArray(bases) ? bases : []).filter(b => b && typeof b.id === 'string' && Number.isInteger(b.c)).map(b => [b.id, b.c]));
  const fights = id => plain(divs[id]) && Array.isArray(divs[id].units) && divs[id].units.some(u => fin(u.count) && u.count > 0);
  const rested = id => !(fin(rec[id].df) && Math.abs(at - rec[id].df) < rest);
  const here = (Array.isArray(moves) ? moves : []).filter(m => plain(m) && plain(rec[m.div]) && (!m.id || rec[m.div].mr === m.id));
  const dug = new Set(here.filter(m => marchDugIn(atk, [m])).map(m => m.div)), held = new Set(here.filter(m => marchHolds(m, to)).map(m => m.div));
  const list = [];
  for (const id of Object.keys(rec).sort()) {
    const R = rec[id];
    if (!plain(R) || !fights(id) || !rested(id)) continue;
    const S = marchSupply(baseAt.has(R.b) ? baseAt.get(R.b) : null, to, divs[id].units, cols, mcfg);
    if (held.has(id)) list.push({ div: id, dug: true, out: !S.ok, hold: true });
    else if (dug.has(id)) list.push({ div: id, dug: true, out: !S.ok, hold: false });
    else if (!R.mr && S.ok) list.push({ div: id, dug: false, out: false, hold: false });
  }
  return list.some(x => x.hold) ? list.filter(x => x.hold) : list;
}

/* the Home Guard (#829; ideas 440, 90 and 275): a floor that only defends, guard.share of today's army, worked out live
   from the army number the nation's last save declared (nations/{uid}.army, as the referee reads it today), in fresh tier I
   units counted as Muster Day counts them (functions/ca-muster.js guardOf), whole, at least one. It is drawn with the
   nation's oldest models, the tier I blueprints (Mk 1), mixed as Muster Day mixes them (muster.mix), at a new base's
   morale. Never mustered and in no ledger: it takes no losses. army: the number; G: fightCfg's guard; str: strength's
   → [{branch, tier, count, sections, exp, morale, m, mk}] */
export function guardUnits(army, G, str) {
  const share = fin(G && G.share) && G.share > 0 ? G.share : 0, per = fin(G && G.per) && G.per > 0 ? G.per : 0;
  const counts = guardCounts(brigadesOf(army), { guard: share, perBrigade: per, mix: G && G.mix }), exp = expOf(0, str), morale = moraleOf(undefined, str);
  return MUSTER_SHOPS.map((w, i) => {
    const B = Object.values(BLUEPRINTS).find(r => r.ws === w);
    return { branch: B.br, tier: 1, count: counts[i], sections: 0, exp, morale, m: B.m, mk: B.mark };
  }).filter(u => u.count > 0);
}

/* ── the surprise (#843; idea 329) ── */

/* was an attack seen coming? The warning ladder (#856, functions/ca-warn-core.js) saw it on its way: sn, when, which the arrival
   lays on the march (functions/ca-march-due.js fightAt: it is kept where the attacker cannot read it). Or a division of the
   defender's stands on its target as it arrives: dug in, holding it, or there and spent (there). m: the march; cands: who may defend (defendersOf); at: when the battle is fought */
export const marchSeen = (m, { cands, there, at }) => (fin(m.sn) && m.sn <= at) || there === true || (Array.isArray(cands) && cands.some(c => c.dug));
/* what it is worth, or 0: an attack nobody saw coming, in the first battle its division fights since it left its base (fb, on a
   march that goes on from the field after one: functions/ca-march.js). In any war, declared or not */
export const surprised = (m, seen, C) => (C.surprise > 0 && m.fb !== true && !marchSeen(m, seen) ? C.surprise : 0);

/* how strong a defence is against this attack: the defence's strength over the attack's (counters weigh each side by the
   other's mix, so the attack's strength changes with who defends). The higher, the lower the attacker's chance */
const held = r => (r.att > 0 ? r.def / r.att : Infinity);

/* an attack on a hex, as the battle formula reads it: units the division's battalions, sea, mountainTroops, out, surprise, fort,
   alert and where as fightOut has them, staff what the attacker's Staff HQ adds. → fight(units, dug, short, hq): its battle against a
   defence of these units, dug in or not, out of supply (short) or not, hq what the defender's Staff HQ adds to them. The odds shown before a march sets out (functions/ca-odds.js, #826) are this very battle's */
export function attackOn({ units, where, sea = false, mountainTroops = false, out = false, surprise = 0, fort = 0, alert = 0, staff = 0, C }) {
  const att = { units, situation: surprise > 0 ? [surprise] : [], support: staff > 0 ? [staff] : [], slow: sea ? [SEA_SLOW] : [], mountainTroops: mountainTroops === true, outOfSupply: out === true };
  return (du, dug, short, hq = 0) => battle(att, { units: du, situation: [], support: hq > 0 ? [hq] : [], ground: [...(dug && C.dig > 0 ? [C.dig] : []), ...(fort > 0 ? [fort] : []), ...(alert > 0 ? [alert] : [])], outOfSupply: short === true },
    { sea: false, terrain: where.terrain, forest: where.forest }, C.cfg);
}

/* one battle worked out, writing nothing.
     A, D: the attacker's and the defender's army (armyNow); div the attacking division; cands who may defend
     (defendersOf); guard the Home Guard's units (guardUnits); where {terrain, forest}; sea: the march crossed water;
     mountainTroops: the attacker's policy; out: the attacker is out of supply on the hex (#831), as a defender may be
     (cands' out): battle.supply less, once; surprise: surprised's; fort: what the defender's base on the hex adds to whoever
     defends it, the Home Guard too (ground bucket, #832); alert: what an alert the defender raised there adds, the same
     way (#860, functions/ca-plan-core.js alertBonus); staff: {att, def}, what each side's Staff HQ adds to its divisions
     (support bucket, functions/ca-bld-core.js bldArmy, #808), the Home Guard none; C: fightCfg; roll: the dice's number
   Who defends (idea 440): each division that may, weighed against this attack on this hex, dug in if it is; the strongest
   defends (ties: one dug in, then by id). The Home Guard defends instead only where it is stronger still; never both, and
   never on a hex a division holds in the field (hold). With neither, nobody: the attack has its highest chance.
   The losses (#830): by the odds, in whole units (functions/ca-loss-core.js); the Home Guard loses nothing and costs the
   attack very little, whoever wins. carry: what each division still owes from its last battle ({att, def: {div}}, lc on
   its record); lc: what it owes after this one. xp: the experience each side's battalions gain.
   → {p, roll, win, att, def, who: {div, dug, hg, out} or null, gp: the Home Guard's odds against the attack (null without one),
      units: {att, def}, rate: {att, def}, lost: {att, def}, lc: {att, def}, xp: {att, def}, sides, terrain: the formula's own
      working of both sides and of the ground (functions/ca-battle.js battle), for the report (#834)} */
export function fightOut({ A, D, div, cands, guard, where, sea, mountainTroops, out = false, surprise = 0, fort = 0, alert = 0, staff = {}, C, roll, carry = {} }) {
  const au = A && plain(A.divs) && plain(A.divs[div]) ? A.divs[div].units : [];
  const fight = attackOn({ units: au, where, sea, mountainTroops, out, surprise, fort, alert, staff: staff.att, C });
  let best = null;
  for (const c of Array.isArray(cands) ? cands : []) {
    const units = D && plain(D.divs) && plain(D.divs[c.div]) ? D.divs[c.div].units : null;
    if (!units) continue;
    const r = fight(units, c.dug, c.out, staff.def), h = held(r), bh = best ? held(best.r) : -1;
    if (!best || h > bh + 1e-12 || (Math.abs(h - bh) <= 1e-12 && c.dug && !best.who.dug)) best = { who: { div: c.div, dug: !!c.dug, hg: false, out: !!c.out }, units, r };
  }
  const gu = Array.isArray(guard) && !(cands || []).some(c => c.hold) ? guard : [], gr = gu.length ? fight(gu, false) : null;
  if (gr && (!best || held(gr) > held(best.r) + 1e-12)) best = { who: { div: '', dug: false, hg: true, out: false }, units: gu, r: gr };
  const r = best ? best.r : fight([], false), win = roll < r.p, hg = !!(best && best.who.hg), dd = best && !hg ? best.who.div : '';
  /* with nobody defending, a sure win: no losses, and nothing learned */
  const rate = best ? lossRates(C.loss, r.p, win, hg) : { att: 0, def: 0 };
  const la = lossesOf(au, rate.att, { vals: C.vals, div, lc: carry.att, keep: win }), ld = lossesOf(dd ? best.units : [], rate.def, { vals: C.vals, div: dd, lc: dd && carry.def ? carry.def[dd] : undefined, keep: !win });
  return {
    p: r.p, roll, win, att: r.att, def: r.def, sides: r.sides, terrain: r.terrain, who: best ? best.who : null, gp: gr ? gr.p : null,
    units: { att: au, def: best ? best.units : [] },
    rate, lost: { att: la.lost, def: ld.lost }, lc: { att: la.lc, def: ld.lc },
    xp: { att: best ? xpGain(C.loss, r.p, win, hg) : 0, def: dd ? xpGain(C.loss, 1 - r.p, !win) : 0 },
  };
}

/* why a hex won in battle stays its owner's land though the division holds it (#831), or '' when the land passes to the
   winner, as a conquest does today: 'raid' (a war to raid takes no land), 'border' (a border war it declared has taken the
   hexes it may), 'cap' (the owner's capital: it falls only after a siege) or 'city' (a city: it falls only after its
   siege). A hex with a base passes only once the base has fallen ('base', functions/ca-march-due.js, #832), and not while its
   owner has lost all the land a day may cost it ('full', functions/ca-siege-due.js, #849). mine, them: the two saved records; uid, foe their nations; to the hex, cols the grid's
   width */
export function landStays({ mine, them, uid, foe, to, cols, now }) {
  const w = warOf(mine, uid, them, foe, now), l = plain(them) && plain(them.loc) ? them.loc : null;
  if (!w || w.surr) return 'war';
  if (w.g === 'r') return 'raid';
  if (w.g === 'b' && plain(mine.wars) && plain(mine.wars[foe]) && (Array.isArray(mine.conq) ? mine.conq : []).filter(e => plain(e) && !e.n && e.d === foe && e.t >= w.since).length >= BORDER_CAP) return 'border';
  if (l && Number.isInteger(l.r) && Number.isInteger(l.c) && l.r * cols + l.c === to) return 'cap';
  return csgCityAt(them, to) ? 'city' : '';
}

/* the winner's commander banks a victory's merit (cmd.win; functions/ca-cmd-core.js) */
export const victory = (vals, id) => D => ({ ...D, c: cmdWin(vals, cmdOf(D, id)) });

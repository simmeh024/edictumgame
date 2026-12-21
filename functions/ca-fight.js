/* Battles at arrival (#828; ideas 150, 107, 431, 476 and 463 in the private design document; docs/ca-marches.md › The
   battle at arrival). When an attack arrives at war, the resolver (functions/ca-march-due.js, the arrive handler) fights
   the battle there and then, whoever is online:
     - each side's strength from the server's army ledger and designs alone (functions/ca-strength.js armyNow);
     - the attacker's chance from the battle formula (functions/ca-battle.js battle), on the target hex's own ground, its
       sea crossing and Mountain Troops; the defender dug in when its division got there first (interception, #827);
     - the dice rolled on the server, as the referee rolls today;
     - both sides' losses sealed at once in their ledgers and divisions (lossesSeal), the defender's too while offline,
       so both games show them as they show anything the server writes to their army;
     - the battle kept for the admins with the config's version it was fought with (caBattles/{id}).
   This module works the battle out and writes nothing; the handler writes. What later parts replace:
     - the defender (#829 picks the best division in range, or the Home Guard): until then the division that dug in on the
       hex, else the defender's strongest division at home, else nobody (the attack meets no division);
     - the losses (#830, the loss curve, wounded, experience): until then a stand-in, LOSS_STANDIN;
     - holding the hex and the conquest (#831), supply by range (#831), the popup (#834). */
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { battle, cfgFrom } from './ca-battle.js';
import { strCfg } from './ca-strength.js';
import { marchDugIn } from './ca-march-core.js';
import { cmdOf, cmdWin } from './ca-cmd-core.js';

/* the battles' own collection, read by nobody but the admins (firestore.rules has no match for it) */
export const BATTLE_COL = 'caBattles';
/* what digging in adds to a defence (ground bucket): a config entry, set in the portal; nothing while it is unset */
export const DIG_KEY = 'battle.dig';
/* today's sea crossing: an attack across water fights with 25% less strength, as long as there is no navy (part 2) */
export const SEA_SLOW = 0.75;
/* a battle whose numbers are not all set yet is put off this long, and fought then */
export const FIGHT_LATER = 3600000;
/* the losses until #830 writes the loss curve (idea 465): the winner loses 3% of each battalion at even odds, down to 1%
   at 90% and above; the loser 10%. Rounded to whole units, battalion by battalion */
export const LOSS_STANDIN = Object.freeze({ winEven: 0.03, winSure: 0.01, lose: 0.1 });
/* the defender's marches to the target read for interception, at most */
export const DUG_READ_MAX = 20;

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

/* the numbers a battle needs: the formula's, strength's, and digging in. missing lists the keys with no value yet */
export function fightCfg(vals) {
  const get = k => (plain(vals) ? vals[k] : undefined), b = cfgFrom(get), s = strCfg(get), dig = get(DIG_KEY);
  return { cfg: b.cfg, str: s.cfg, dig: fin(dig) && dig > 0 ? dig : 0, missing: [...new Set([...b.missing, ...s.missing])] };
}

/* the dice: a number in [0, 1), as the referee rolls today (functions/index.js) */
export const dice = () => crypto.randomInt(0, 1e6) / 1e6;

/* who defends (until #829): A the defender's army (armyNow), army its record, atk the attack ({h, end}), moves its own
   marches to the target. The division whose move got there first, dug in; else its strongest division at home (not away
   on a march), ties by id; else nobody. → {div, dug} or null */
export function defenderOf(A, army, atk, moves) {
  const divs = A && plain(A.divs) ? A.divs : {}, rec = army && plain(army.div) ? army.div : {};
  const fights = id => plain(divs[id]) && Array.isArray(divs[id].units) && divs[id].units.length > 0;
  const dug = (Array.isArray(moves) ? moves : []).filter(m => m && fights(m.div) && marchDugIn(atk, [m]))
    .sort((a, b) => (a.end !== b.end ? a.end - b.end : String(a.div) < String(b.div) ? -1 : 1));
  if (dug.length) return { div: dug[0].div, dug: true };
  let best = null;
  for (const id of Object.keys(rec).sort()) {
    if (!fights(id) || (plain(rec[id]) && rec[id].mr)) continue;
    if (!best || divs[id].s > divs[best].s) best = id;
  }
  return best ? { div: best, dug: false } : null;
}

/* the share of each battalion a side loses (until #830): p the attacker's chance, win whether the attacker won */
export function lossRates(p, win) {
  const L = LOSS_STANDIN, pw = win ? p : 1 - p, t = Math.max(0, Math.min(1, (pw - 0.5) / 0.4)), w = L.winEven - (L.winEven - L.winSure) * t;
  return win ? { att: w, def: L.lose } : { att: L.lose, def: w };
}
/* a division's losses at a rate: whole units, battalion by battalion, for lossesSeal → [{div, m, mk, c}] */
export function lossesOf(units, rate, div) {
  const out = [];
  for (const u of Array.isArray(units) ? units : []) {
    const c = Math.round(u.count * rate);
    if (c > 0) out.push({ div, m: u.m, mk: u.mk, c });
  }
  return out;
}

/* one battle worked out, writing nothing.
     A, D: the attacker's and the defender's army (armyNow); div the attacking division; def the defender (defenderOf);
     where {terrain, forest}; sea: the march crossed water; mountainTroops: the attacker's policy; C: fightCfg; roll: the
     dice's number
   → {p, roll, win, att, def, units: {att, def}, lost: {att, def}} */
export function fightOut({ A, D, div, def, where, sea, mountainTroops, C, roll }) {
  const au = A && plain(A.divs) && plain(A.divs[div]) ? A.divs[div].units : [];
  const du = def && D && plain(D.divs) && plain(D.divs[def.div]) ? D.divs[def.div].units : [];
  const att = { units: au, situation: [], support: [], slow: sea ? [SEA_SLOW] : [], mountainTroops: mountainTroops === true };
  const dfn = { units: du, situation: [], support: [], ground: def && def.dug && C.dig > 0 ? [C.dig] : [] };
  const r = battle(att, dfn, { sea: false, terrain: where.terrain, forest: where.forest }, C.cfg);
  const win = roll < r.p, rate = lossRates(r.p, win);
  return {
    p: r.p, roll, win, att: r.att, def: r.def, units: { att: au, def: du },
    lost: { att: lossesOf(au, rate.att, div), def: def ? lossesOf(du, rate.def, def.div) : [] },
  };
}

/* the winner's commander banks a victory's merit (cmd.win; functions/ca-cmd-core.js) */
export const victory = (vals, id) => D => ({ ...D, c: cmdWin(vals, cmdOf(D, id)) });

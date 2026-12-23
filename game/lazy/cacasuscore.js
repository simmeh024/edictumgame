// GENERATED from functions/ca-casus-core.js by tools/ca-casus-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-casus-lazy.mjs
// The rules of a casus belli of Operation Citadel Ares as a lazy page (docs/ca-casus.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).cacasuscore=function(G){
'use strict';
const {} = G;
/* A casus belli with demands, the rules (#840; docs/ca-casus.md; ideas 326, 331 and 445 in the private design document).
   No import: the server's op, the save that starts a war and the resolver (functions/ca-casus.js, functions/ca-casus-due.js)
   run this module, and the game runs the very same code as a lazy page, game/lazy/cacasuscore.js, written from it by
   node tools/ca-casus-lazy.mjs (a test fails while the copy is not current).

   - Before a war with a player a nation sends a casus belli: a reason (CAS_REASONS) and one to CAS_DEM_MAX demands, each
     of another kind (CAS_DEMANDS): hexes, a city, tribute for some days, leaving an alliance, reparations, an apology.
     The reason is the sender's word: nobody checks it.
   - The other side has until w to answer, casus.window hours of the region's own time. Then the war may begin, for
     casus.stand days (x). Either of the two may begin it.
   - The nation that sent one sends the other no more for casus.again days (a). While one stands neither of the two sends
     another; once it has run out, the side it was sent to may (casHeld). A nation has CAS_LIVE_MAX of its own standing at
     once.
   - One that ends without a battle costs its sender's reputation for casus.blame days: no war by x, or a war by x and no
     battle between the two by a.

   A casus belli (caCasus/{id}, public: an ultimatum everyone can see), its id made by the page so a request sent twice
   makes one:
     {p, u, un, d, dn    the pair (casPair), who sent it and to whom, with their names as they were
      r, m               the reason and the demands, as casInput makes them; a city with its name (nm), an alliance with its
                         own (nm)
      at, w, x, a        when it was sent, and the three times above (ms, real)
      st                 on: sent, no war yet; war: the war has begun (wt, wb: when, by whom); done: a battle was fought;
                         idle: it ended without one; void: a nation of the two is gone
      live               true while st is on: what the whole region follows; open: true until its sender is free again
      due, bt            the due event that ends it, and the first battle of its war} */

const CAS_COL = 'caCasus';
const CAS_ID = /^cb[A-Za-z0-9]{10}$/;
const CAS_DEM_MAX = 3;
const CAS_HEX_MAX = 10;
const CAS_LIVE_MAX = 3;
/* the clocks of a page and the server differ a little: a war begun this much too early or late still counts */
const CAS_EARLY = 5000;
const CAS_LATE = 60000;
const CAS_CFG = Object.freeze({ window: 'casus.window', stand: 'casus.stand', again: 'casus.again', blame: 'casus.blame' });
const CAS_REASONS = Object.freeze({
  border: Object.freeze({ n: 'A border dispute', s: 'The border between the two is in dispute.' }),
  insult: Object.freeze({ n: 'An insult', s: 'An insult has not been answered for.' }),
  treaty: Object.freeze({ n: 'A broken treaty', s: 'A treaty was signed, and not kept.' }),
  ally: Object.freeze({ n: 'Defence of an ally', s: 'An ally has been wronged.' }),
  land: Object.freeze({ n: 'Lost land', s: 'Land was lost, and is wanted back.' }),
  defy: Object.freeze({ n: 'Defiance of sanctions', s: 'Sanctions were ignored.' }),
});
const CAS_DAYS = Object.freeze([7, 14, 30]);
const CAS_SHARES = Object.freeze([10, 25, 50]);
const CAS_DEMANDS = Object.freeze({
  hex: Object.freeze({ n: 'Land', s: 'Up to 10 hexes of theirs' }),
  city: Object.freeze({ n: 'A city', s: 'Any of theirs but the capital' }),
  tribute: Object.freeze({ n: 'Tribute', s: 'A share of their spare materials every day, for a set time' }),
  leave: Object.freeze({ n: 'Leave an alliance', s: 'One they are a member of' }),
  pay: Object.freeze({ n: 'Reparations', s: 'A share of their stockpile, once' }),
  sorry: Object.freeze({ n: 'A public apology', s: 'Read by the whole region' }),
});
/* why one is refused, by its code. The server sends the line; the page says the same before it asks */
const CAS_WHY = Object.freeze({
  ca_cas_bad: 'That is not a casus belli: choose a reason and one to three demands.',
  ca_cas_nation: 'Found your nation first.',
  ca_cas_gone: 'That nation is not in your region.',
  ca_cas_unset: 'A casus belli cannot be sent yet.',
  ca_cas_war: 'You are at war with that nation already.',
  ca_cas_truce: 'A truce holds between you: neither side may threaten the other before it ends.',
  ca_cas_ally: 'That nation is your ally.',
  ca_cas_pact: 'A treaty between you forbids it. End the treaty on the Diplomacy page first.',
  ca_cas_shield: 'That nation has just come back, and nobody may attack it yet.',
  ca_cas_peaceful: 'Your pacifist constitution forbids declaring war.',
  ca_cas_again: 'You sent this nation a casus belli lately, or one between the two of you still stands.',
  ca_cas_many: 'Three of yours stand already. Wait for one to run out, or begin its war.',
  ca_cas_hex: 'Those hexes are not land of this region.',
  ca_cas_city: 'That is no city of theirs, or it is their capital.',
  ca_cas_leave: 'They are not in that alliance.',
  ca_cas_stale: 'That casus belli has ended already.',
  ca_war_casus: 'A war with a player begins with a casus belli: send one first, and give them time to answer.',
});

const HOUR = 3600000, DAY = 24 * HOUR;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const cell = c => Number.isInteger(c) && c >= 0 && c <= 1e6;
const AID = /^[A-Za-z0-9_-]{1,64}$/;

/* the two nations of a casus belli as one key, whoever sent it */
const casPair = (a, b) => (a < b ? a + '~' + b : b + '~' + a);

/* a demand, checked and cut to what its kind holds; null for anything else */
function casDemand(x) {
  if (!plain(x) || !own(CAS_DEMANDS, x.k)) return null;
  const k = x.k;
  if (k === 'hex') { const c = Array.isArray(x.c) ? [...new Set(x.c)] : []; return c.length && c.length <= CAS_HEX_MAX && c.every(cell) ? { k, c: c.sort((a, b) => a - b) } : null; }
  if (k === 'city') return cell(x.c) ? { k, c: x.c } : null;
  if (k === 'tribute') return CAS_DAYS.includes(x.n) ? { k, n: x.n } : null;
  if (k === 'pay') return CAS_SHARES.includes(x.n) ? { k, n: x.n } : null;
  if (k === 'leave') return typeof x.a === 'string' && AID.test(x.a) ? { k, a: x.a } : null;
  return { k };
}
/* the demands, in the order the form shows them; null when there are none, too many, two of a kind or one that is not */
function casDemands(m) {
  if (!Array.isArray(m) || !m.length || m.length > CAS_DEM_MAX) return null;
  const out = m.map(casDemand), ks = Object.keys(CAS_DEMANDS);
  if (out.some(x => !x) || new Set(out.map(x => x.k)).size !== out.length) return null;
  return out.sort((a, b) => ks.indexOf(a.k) - ks.indexOf(b.k));
}
/* what the op may be sent: {id, d, r, m}, or null */
function casInput(q) {
  if (!plain(q) || typeof q.id !== 'string' || !CAS_ID.test(q.id) || typeof q.d !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(q.d) || !own(CAS_REASONS, q.r)) return null;
  const m = casDemands(q.m);
  return m ? { id: q.id, d: q.d, r: q.r, m } : null;
}

/* its three times, from the config's values (vals: by key); ms turns a span of the region's own time into real
   milliseconds. null while a number is missing */
function casTimes(vals, t, ms) {
  const v = k => (vals && fin(vals[CAS_CFG[k]]) ? vals[CAS_CFG[k]] : null), h = v('window'), s = v('stand'), g = v('again');
  if (h === null || s === null || g === null) return null;
  const w = t + ms(h * HOUR), x = w + ms(s * DAY);
  return { w, x, a: Math.max(t + ms(g * DAY), x) };
}
/* until when one that ended without a battle counts against its sender */
const casBlame = (vals, t, ms) => (vals && fin(vals[CAS_CFG.blame]) ? t + ms(vals[CAS_CFG.blame] * DAY) : t);

/* where it stands: wait (they have until w), ready (its war may begin), late (it may not any more), or its st */
function casPhase(c, now) {
  if (!c) return '';
  if (c.st !== 'on') return c.st;
  return now < c.w ? 'wait' : now <= c.x ? 'ready' : 'late';
}
/* may a war between the two begin on it: the server's own clock, a little to spare on either side */
const casMayWar = (c, now) => !!c && c.st === 'on' && now >= c.w - CAS_EARLY && now <= c.x + CAS_LATE;
/* does it stand: sent, and its war may still begin */
const casStands = (c, now) => !!c && c.st === 'on' && now <= c.x;
/* what keeps nation uid from sending the other of a pair one now, of the pair's (list): one of its own, until its days are
   over (a), or one that stands, whoever sent it (until x). The side it was sent to is free again once it has run out, or a
   weak nation could keep a strong one from its war by sending one first. → {c, until}, the longest, or null */
function casHeld(list, uid, now) {
  return list.filter(c => c && c.open === true).map(c => ({ c, until: c.u === uid ? c.a : casStands(c, now) ? c.x : 0 }))
    .filter(h => h.until > now).sort((a, b) => b.until - a.until)[0] || null;
}
/* of a pair's, the one a battle at time t belongs to: the latest that led to a war, else the latest that stands; or null */
function casFor(list, t) {
  const l = list.filter(c => c && c.open === true && t >= c.at).sort((a, b) => b.at - a.at);
  return l.find(c => c.st === 'war') || l.find(c => c.st === 'on') || null;
}

const some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/* a demand as an order: "hand over 3 hexes"; you: said to the side it is asked of */
function casSay(x, you) {
  const its = you ? 'your' : 'its';
  if (x.k === 'hex') return `hand over ${some(x.c.length, 'hex', 'hexes')}`;
  if (x.k === 'city') return `hand over ${x.nm ? 'the city of ' + x.nm : 'a city'}`;
  if (x.k === 'tribute') return `pay tribute for ${x.n} days`;
  if (x.k === 'leave') return `leave ${x.nm || its + ' alliance'}`;
  if (x.k === 'pay') return `pay ${x.n}% of ${its} stockpile in reparations`;
  return 'apologise in public';
}
/* the demands in one line: "hand over 3 hexes, pay tribute for 14 days and apologise in public" */
function casList(m, you) {
  const l = m.map(x => casSay(x, you));
  return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
}
return Object.freeze({CAS_COL, CAS_ID, CAS_DEM_MAX, CAS_HEX_MAX, CAS_LIVE_MAX, CAS_EARLY, CAS_LATE, CAS_CFG, CAS_REASONS, CAS_DAYS, CAS_SHARES, CAS_DEMANDS, CAS_WHY, casPair, casDemand, casDemands, casInput, casTimes, casBlame, casPhase, casMayWar, casStands, casHeld, casFor, casSay, casList});
};

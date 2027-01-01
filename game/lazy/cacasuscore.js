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
   - The other side has until w to answer. Then the war may begin, for casus.stand days (x). Either of the two may begin it.
     How long that is follows the nation it is sent to (#841, casWindow; ideas 444 and 693), in the region's own time:
       played in the last 14 days, or on holiday   casus.window hours from when it next opens the game, and casus.wait
         hours after it was sent at the latest. Until it opens the game, w is that latest time (aw); then casOpened sets it
       fading, from Quiet on   no time at all: the war may begin the moment it is sent (nw)
       a computer nation   casus.window hours, as one is always at its desk
     A nation that has been Neglected (CAS_LOST) is sent none: the game lets nobody begin a war with it.
   - The nation that sent one sends the other no more for casus.again days (a). While one stands neither of the two sends
     another; once it has run out, the side it was sent to may (casHeld). A nation has CAS_LIVE_MAX of its own standing at
     once.
   - One that ends without a battle costs its sender's reputation for casus.blame days: no war by x, or a war by x and no
     battle between the two by a.
   - Or it ends with no war at all (#842; ideas 327, 353 and 455). The side it was sent to gives in to its demands (casAnswer
     'give'), as long as no war has begun; or, while its time to answer runs, it makes one counter-offer ('offer'): some of
     what is demanded, less of it, or an apology instead (casLess). The sender takes it ('take'), or begins the war when the
     time has passed. Either way it is settled: what was agreed is carried out, and neither side threatens the other before
     its days are over (a), as a settlement binds both.
   - Either side may say no (#848, 'no'): to the demands, or to the counter-offer. The first is a word and no more: the time to
     answer runs on, and the demands can still be met. A counter-offer refused is gone, and there is no second one.
   - A settlement is kept once every hex of it has been handed over, at once where there is none to hand over. Then its sender
     has won without a shot (hon), once in CAS_HONOUR_DAYS a pair, and never inside one alliance. Land that is not handed over
     in CAS_SETTLE breaks it (brk): the casus belli stands again, its war may begin, and there is no second answer.
   - A war can begin without one (#843; functions/ca-undeclared.js, docs/ca-undeclared.md; ideas 328 and 487): nd below. Its
     attacker's first attack sets out undecl.wait hours later (casNdTimes), and it is the pair's one of its days all the same.

   A casus belli (caCasus/{id}, public: an ultimatum everyone can see), its id made by the page so a request sent twice
   makes one:
     {p, u, un, d, dn    the pair (casPair), who sent it and to whom, with their names as they were
      r, m               the reason and the demands, as casInput makes them; a city with its name (nm), an alliance with its
                         own (nm)
      at, w, x, a        when it was sent, and the three times above (ms, real)
      aw, ws             while the other side has not opened the game since: aw true, and w the latest it can be. ws: the
                         time it has from then on (ms, real), kept once it has
      nw                 true when there was no time to answer: nobody had played the nation it was sent to for 14 days
      st                 on: sent, no war yet; war: the war has begun (wt, wb: when, by whom); done: a battle was fought;
                         idle: it ended without one; void: a nation of the two is gone; gave: settled. The war itself,
                         its score and its end are a document of its own (functions/ca-war-core.js, #844)
      live               true while st is on, and until a once it is settled: what the whole region follows; open: true until
                         its sender is free again, or its tribute is paid
      due, bt            the due event that ends it, and the first battle of its war
      no                 when the side it was sent to refused the demands
      o                  the counter-offer {m, at, l, pay, no}: what is offered, when, its land deal (land/{l}) and the reparations
                         set aside in it; l and pay only where there are any; no: when it was refused
      g                  what was agreed {m, at, o, l, pay, te, h, ok, war, a0, hd}: o true when it was the counter-offer, te when
                         the tribute ends, h true when it can earn the honour, ok when it was kept; war true when it ended
                         their war (#844): a is then its truce's end, a0 what it was before, and hd the hexes of it the
                         sender had taken by then
      hon, brk           true when its sender has the honour; when a settlement was broken
      nd                 true for a war begun without one (#843): no reason (r '') and no demand (m []), st war from the start
                         (wt its at, wb its u). w: when its attacker's first attack may set out; x the same} */

const CAS_COL = 'caCasus';
const CAS_ID = /^cb[A-Za-z0-9]{10}$/;
const CAS_DEM_MAX = 3;
const CAS_HEX_MAX = 10;
const CAS_LIVE_MAX = 3;
/* the clocks of a page and the server differ a little: a war begun this much too early or late still counts */
const CAS_EARLY = 5000;
const CAS_LATE = 60000;
const CAS_CFG = Object.freeze({ window: 'casus.window', wait: 'casus.wait', stand: 'casus.stand', again: 'casus.again', blame: 'casus.blame' });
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
/* the share of its spare materials a tribute takes every day, as a surrender's does (TRIB_SHARE); the most of one material in
   reparations, and the time to hand land over, as in any land deal (functions/land-rules.js LD_RULES max, settle); how long
   until the same pair can earn the honour again, on the region's clock */
const CAS_TRIB = 0.15;
const CAS_PAY_MAX = 5000;
const CAS_SETTLE = 3 * 86400000;
const CAS_HONOUR_DAYS = 60;
const CAS_RES = Object.freeze(['food', 'timber', 'iron', 'oil', 'goods']);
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
  ca_cas_away: 'Your nation is on leave, so it begins no war. End your leave first.',
  ca_cas_unset: 'A casus belli cannot be sent yet.',
  ca_cas_war: 'You are at war with that nation already.',
  ca_cas_pause: 'The wars of your region are paused: no war can be threatened or declared until that is over.',
  ca_cas_truce: 'A truce holds between you: neither side may threaten the other before it ends.',
  ca_cas_ally: 'That nation is your ally.',
  ca_cas_pact: 'A treaty between you forbids it. End the treaty on the Diplomacy page first.',
  ca_cas_shield: 'That nation has just come back, and nobody may attack it yet.',
  ca_cas_fade: 'Nobody has given an order there for 25 days or more, so there is nobody to fight: its land is coming free on its own.',
  ca_cas_peaceful: 'Your pacifist constitution forbids declaring war.',
  ca_cas_again: 'You sent this nation a casus belli lately, or one between the two of you still stands.',
  ca_cas_many: 'Three of yours stand already. Wait for one to run out, or begin its war.',
  ca_cas_hex: 'Those hexes are not land of this region.',
  ca_cas_city: 'That is no city of theirs, or it is their capital.',
  ca_cas_leave: 'They are not in that alliance.',
  ca_cas_stale: 'That casus belli has ended already.',
  ca_cas_settled: 'The two of you settled a casus belli. Neither side may threaten the other before its days are over.',
  ca_cas_late: 'The time for a counter-offer has passed. You can still give in, until the war begins.',
  ca_cas_offered: 'You have made your one counter-offer. You can still give in, until the war begins.',
  ca_cas_none: 'There is no counter-offer that stands.',
  ca_cas_less: 'A counter-offer is less than what they demand: fewer hexes, less tribute, or an apology.',
  ca_cas_broke: 'You gave your word on this one before, and the land was not handed over.',
  ca_cas_unpaid: 'The reparations are not set aside in your saved nation yet. Try again in a moment.',
  ca_cas_lost: 'You no longer hold everything they demand. Make a counter-offer instead.',
  ca_cas_moved: 'They no longer hold the city they offered you, so this counter-offer cannot be taken any more.',
  ca_cas_twice: 'One of those hexes is in another land deal of yours. Withdraw that deal first.',
  ca_war_casus: 'A war with a player begins with a casus belli: send one first, and give them time to answer.',
  ca_und_unset: 'A war cannot begin without a casus belli yet.',
  ca_und_wait: 'You began this war without a casus belli, so your first attack has to wait.',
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
/* what the op may be sent: {id, d, r, m, nw?}, or null. nw is for a test: a computer nation of the Forbidden Reach that counts
   as one nobody has played for 14 days, as no nation fades in there */
function casInput(q) {
  if (!plain(q) || typeof q.id !== 'string' || !CAS_ID.test(q.id) || typeof q.d !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(q.d) || !own(CAS_REASONS, q.r)) return null;
  const m = casDemands(q.m);
  return m ? { id: q.id, d: q.d, r: q.r, m, ...(q.nw === true && q.d.startsWith('npc-') ? { nw: true } : {}) } : null;
}

/* how the time to answer of a nation runs (above), from its fade stage (functions/fade-rules.js; a holiday, or an admin's
   hold, keeps it active): 'away' until it opens the game, 'gone' for none at all, '' for a computer nation */
const casWindow = (stage, npc) => (npc ? '' : stage && stage !== 'active' ? 'gone' : 'away');
/* the fade stages in which nobody may begin a war with a nation */
const CAS_LOST = Object.freeze(['neglect', 'unrest', 'dormant']);
/* its three times, from the config's values (vals: by key), and how its time to answer runs (who: casWindow); ms turns a span
   of the region's own time into real milliseconds. null while a number is missing */
function casTimes(vals, t, ms, who = '') {
  const v = k => (vals && fin(vals[CAS_CFG[k]]) ? vals[CAS_CFG[k]] : null), h = v('window'), l = v('wait'), s = v('stand'), g = v('again');
  if (h === null || l === null || s === null || g === null) return null;
  const ws = ms(h * HOUR), w = t + (who === 'gone' ? 0 : who === 'away' ? Math.max(ws, ms(l * HOUR)) : ws), x = w + ms(s * DAY);
  return { w, x, a: Math.max(t + ms(g * DAY), x), ...(who === 'away' ? { aw: true, ws } : who === 'gone' ? { nw: true } : {}) };
}
/* the nation it was sent to opens the game at now: its time to answer runs from here, never past the latest it could be, and
   the last day of the war comes forward with it. The same document when it had, or has none left. → the document, not written */
function casOpened(c, now) {
  if (!c || c.aw !== true || c.st !== 'on' || now >= c.w) return c;
  const { aw: _a, ...o } = c, w = Math.min(c.w, Math.max(now, c.at) + c.ws);
  return { ...o, w, x: c.x - (c.w - w) };
}
/* until when one that ended without a battle counts against its sender */
const casBlame = (vals, t, ms) => (vals && fin(vals[CAS_CFG.blame]) ? t + ms(vals[CAS_CFG.blame] * DAY) : t);

/* where it stands: wait (they have until w), ready (its war may begin), late (it may not any more), or its st */
function casPhase(c, now) {
  if (!c) return '';
  if (c.st !== 'on') return c.st;
  return now < c.w && !c.nw ? 'wait' : now <= c.x ? 'ready' : 'late';
}
/* may a war between the two begin on it: the server's own clock, a little to spare on either side */
const casMayWar = (c, now) => !!c && c.st === 'on' && now >= c.w - CAS_EARLY && now <= c.x + CAS_LATE;
/* does it stand: sent, and its war may still begin */
const casStands = (c, now) => !!c && c.st === 'on' && now <= c.x;
/* what keeps nation uid from sending the other of a pair one now, of the pair's (list): one of its own, until its days are
   over (a), or one that stands, whoever sent it (until x). The side it was sent to is free again once it has run out, or a
   weak nation could keep a strong one from its war by sending one first. One that was settled holds both until a: they
   agreed on it. → {c, until}, the longest, or null */
function casHeld(list, uid, now) {
  return list.filter(c => c && c.open === true).map(c => ({ c, until: c.u === uid || c.st === 'gave' ? c.a : casStands(c, now) ? c.x : 0 }))
    .filter(h => h.until > now).sort((a, b) => b.until - a.until)[0] || null;
}
/* of a pair's, the one a battle at time t belongs to: the latest that led to a war, else the latest that stands; or null */
function casFor(list, t) {
  const l = list.filter(c => c && c.open === true && t >= c.at).sort((a, b) => b.at - a.at);
  return l.find(c => c.st === 'war') || l.find(c => c.st === 'on') || null;
}

/* ── giving in, and a counter-offer (#842) ── */
const CAS_ANSWERS = Object.freeze(['give', 'offer', 'take', 'no']);
/* the hexes a list of demands hands over: the hexes themselves, and a city's */
const casHexes = m => [...new Set(m.flatMap(x => (x.k === 'hex' ? x.c : x.k === 'city' ? [x.c] : [])))];
const casOfKind = (m, k) => m.find(x => x.k === k) || null;
/* a counter-offer to demands m, checked and cut: one to CAS_DEM_MAX of them, each no more than what is demanded, or an
   apology, which can always be offered; and not all that is demanded, which is giving in. null for anything else */
function casLess(m, o) {
  const l = casDemands(o);
  if (!l) return null;
  for (const x of l) {
    const d = casOfKind(m, x.k);
    if (x.k === 'sorry') continue;
    if (!d) return null;
    if (x.k === 'hex' ? !x.c.every(c => d.c.includes(c)) : x.k === 'city' ? x.c !== d.c : x.k === 'leave' ? x.a !== d.a : x.n > d.n) return null;
  }
  const same = d => l.some(x => x.k === d.k && (x.k === 'hex' ? x.c.length === d.c.length : x.n === d.n));
  return m.every(same) ? null : l;
}
/* what an answer may be sent: {id, a, m?}, or null */
function casAnswerInput(q) {
  if (!plain(q) || typeof q.id !== 'string' || !CAS_ID.test(q.id) || !CAS_ANSWERS.includes(q.a)) return null;
  if (q.a !== 'offer') return { id: q.id, a: q.a };
  const m = casDemands(q.m);
  return m ? { id: q.id, a: q.a, m } : null;
}
/* why nation uid cannot give answer a to casus belli c now, as a code of CAS_WHY; or ''. W: the war it led to as it is kept
   (functions/ca-war-core.js, #844), or nothing: while that war is on, the side it was sent to can still do all it demands */
function casAnswerWhy(c, uid, a, now, W) {
  if (!c || (a === 'no' ? uid !== c.u && uid !== c.d : uid !== (a === 'take' ? c.u : c.d))) return 'ca_cas_bad';
  if (a === 'give' && casAtWar(c, W, now)) return !c.m.length ? 'ca_cas_bad' : c.brk ? 'ca_cas_broke' : '';
  if (c.st !== 'on' || now > c.x) return 'ca_cas_stale';
  if (a === 'take' || (a === 'no' && uid === c.u)) return c.o && !c.o.no ? '' : 'ca_cas_none';
  if (c.brk) return 'ca_cas_broke';
  if (a === 'give' || a === 'no') return '';
  return c.o ? 'ca_cas_offered' : c.nw || now >= c.w ? 'ca_cas_late' : '';
}
/* is war W, which casus belli c led to, still on */
const casAtWar = (c, W, now) => !!W && W.st === 'war' && W.c === c.id && c.st !== 'on' && c.st !== 'gave' && now < W.x;
/* the hexes of demands m that the attacker of war W holds already: it took them, so they are not handed over again */
const casTaken = (m, W) => (W && plain(W.hx) ? casHexes(m).filter(c => W.hx[c] && W.hx[c].u === W.a) : []);
/* the land deal an answer is carried out with, in the giver's name: its id's own half (land/{giver}_{x}), made from the
   casus belli's, so an answer sent twice makes one */
const casDeal = (id, a) => id.toLowerCase() + (a === 'offer' ? 'o' : 'g');
/* both of them: what is set aside for either answer to c counts as the giver's stock when a share of it is reckoned, so a
   counter-offer made first does not make giving in cheaper */
const casAside = (giver, id) => ['offer', 'give'].map(a => giver + '_' + casDeal(id, a));
/* a share of a stock in reparations: whole numbers, at most CAS_PAY_MAX of each, nothing of what there is none of */
function casPay(stock, share) {
  const o = {};
  for (const r of CAS_RES) { const v = Math.min(CAS_PAY_MAX, Math.floor((plain(stock) && fin(stock[r]) ? Math.max(0, stock[r]) : 0) * share / 100 + 1e-9)); if (v) o[r] = v; }
  return o;
}
/* until when the tribute of a settlement is paid; 0 for none, or one that is over */
const casTribute = (c, now) => (c && c.st === 'gave' && c.g && fin(c.g.te) && c.g.te > now ? c.g.te : 0);
/* when a settled one is over: its days, and its tribute */
const casOver = c => Math.max(c.a, (c.g && c.g.te) || 0);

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

/* ── a war begun without one (#843) ── */
/* its numbers: the hours its attacker waits, how much faster that war wears the attacker down, and the days it counts against
   its reputation (nothing while that one is unset) */
const CAS_ND_CFG = Object.freeze({ wait: 'undecl.wait', weary: 'undecl.weary', blame: 'undecl.blame' });
/* its times, as casTimes: w, from when its attacker's first attack may set out, and a, when it may send the other side its next
   casus belli. null while a number is missing */
function casNdTimes(vals, t, ms) {
  const h = vals ? vals[CAS_ND_CFG.wait] : null, g = vals ? vals[CAS_CFG.again] : null;
  if (!fin(h) || !fin(g)) return null;
  const w = t + ms(h * HOUR);
  return { w, x: w, a: Math.max(t + ms(g * DAY), w) };
}
/* until when it counts against its attacker; its own time when it does not */
const casNdBlame = (vals, t, ms) => (vals && fin(vals[CAS_ND_CFG.blame]) ? t + ms(vals[CAS_ND_CFG.blame] * DAY) : t);
/* until when nation uid may attack nothing of the other one, in a war of its own begun so; 0 when nothing holds it */
const casNdHold = (c, uid, now) => (c && c.nd === true && c.u === uid && now < c.w ? c.w : 0);
return Object.freeze({CAS_COL, CAS_ID, CAS_DEM_MAX, CAS_HEX_MAX, CAS_LIVE_MAX, CAS_EARLY, CAS_LATE, CAS_CFG, CAS_REASONS, CAS_DAYS, CAS_SHARES, CAS_TRIB, CAS_PAY_MAX, CAS_SETTLE, CAS_HONOUR_DAYS, CAS_RES, CAS_DEMANDS, CAS_WHY, casPair, casDemand, casDemands, casInput, casWindow, CAS_LOST, casTimes, casOpened, casBlame, casPhase, casMayWar, casStands, casHeld, casFor, CAS_ANSWERS, casHexes, casOfKind, casLess, casAnswerInput, casAnswerWhy, casAtWar, casTaken, casDeal, casAside, casPay, casTribute, casOver, casSay, casList, CAS_ND_CFG, casNdTimes, casNdBlame, casNdHold});
};

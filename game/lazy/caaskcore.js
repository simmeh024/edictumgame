// GENERATED from functions/ca-ask-core.js by tools/ca-ask-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-ask-lazy.mjs
// The rules for asking passage of Operation Citadel Ares as a lazy page (docs/ca-passage.md): the very module the server runs.
(window.EdictumLazy||(window.EdictumLazy={})).caaskcore=function(G){
'use strict';
const {} = G;
/* Asking for passage, the rules (#927; docs/ca-passage.md). No import, and nothing here reads or writes: the server's ops
   (functions/ca-ask.js), its due events (functions/ca-ask-due.js) and a march's departure (functions/ca-pass.js) run it, and so
   does the game (game/lazy/caaskcore.js, written from this file by node tools/ca-ask-lazy.mjs).

   A nation asks another that is no friend of it to let its armies over some hexes of its land, for some hours, and may offer
   something for it. The other lets it, or does not. It is between the two: nothing public says so. Whatever it answers, the
   nation asked may tell its allies who asked, for which hexes, and against whom when the request says so.

   One document for the two nations, which the server alone reads and writes (caAsks/{pair}, the two ids in order with a ~):
     reg, p, us   the region, the pair, its two nations
     i            the request's own id: a new request takes the place of the last, and an answer names the one it is about
     u, un, h, hn the nation that asks and the one asked, with their names as they were
     hx, n        the hexes, in the order of the way, and for how many hours
     at, st       when it was asked, and how it stands: ask (waits for its answer), yes (let), no (refused), off (taken back),
                  late (not answered in time), end (over)
     x            until when it can be answered (ask), or until when the land is open (yes)
     oa, rv       when it was let, and when the host gave notice
     ed, w        when it was over, and why, of one that was let (ASK_ENDS)
     tg           {u, n}: the nation the armies go against, when the one that asks says so
     r, pay       what it offers, and the payment set aside for it (functions/ca-bases.js); vow: a promise (ASK_VOWS)
     tl           {[nation]: {t}}: the allies that were told, and when
     no           {[nation]: t}: when its last request was refused, for the wait after that
     py           {[nation]: [{id, r, t, w}]}: what its game is to put in the stock, once each: w 'in' (the offer of a passage
                  that ran its time), 'back' (its own offer, as nothing came of it)
   Each of the two has a copy of its own (askView), with what it knows and no more: whom the host told is in the host's alone. */

/* the numbers of the rules, as issue #927 gives them: hours of the region's clock */
const ASK_RULES = Object.freeze({
  /* the longest passage, how long a request waits for its answer, and the notice a host gives */
  hours: 72, wait: 24, notice: 6,
  /* requests a nation sends in a day, and the days before it asks a nation again that refused */
  day: 3, again: 7,
  /* hexes of one request, allies told of one, and the days one that is over can still be told of */
  hexes: 200, tell: 60, late: 7,
  /* the most of each material, and of gold bars, in one offer; the share of the materials lost on the way, as in a land deal
     (functions/land-rules.js LD_RULES.duty) */
  max: 5000, gold: 50, duty: 0.1,
  /* days a copy is kept once it is over, and payments a copy holds */
  keep: 90, pays: 12,
});
const ASK_COL = 'caAsks';
const ASK_KIND = 'ask';
const ASK_LIMITS = '_';
/* what may be offered: what a payment set aside can hold (CAB_SET, game/parts/js/2026-12-18-ca-bases.js), so no oil */
const ASK_RES = Object.freeze(['food', 'timber', 'iron', 'goods']);
const ASK_PAYS = Object.freeze([...ASK_RES, 'gold']);
/* the promises, in the words of the nation that makes one. The game keeps no watch over them. Added, never renamed */
const ASK_VOWS = Object.freeze({
  pass: 'We will let your armies through our land when you ask',
  peace: 'We will not attack you for the next 30 days',
  help: 'We will stand by you when you are attacked',
  vote: 'You have our next vote in the Council',
});
/* how a passage that was let came to its end */
const ASK_ENDS = Object.freeze({ time: 'its time was up', rv: 'the host called it off', war: 'the two went to war', gone: 'one of the two is gone' });
const ASK_ACTS = Object.freeze(['ask', 'back', 'yes', 'no', 'tell', 'end']);

const ASK_WHY = Object.freeze({
  ca_ask_bad: 'That is not a request for passage.',
  ca_ask_nation: 'Found your nation first.',
  ca_ask_who: 'That nation is not in your region.',
  ca_ask_npc: 'That computer nation lets no army over its land.',
  ca_ask_friend: 'The two of you share an alliance: its land is open to your armies already.',
  ca_ask_war: 'The two of you are at war: there is no asking for passage.',
  ca_ask_army: 'You have no division to send there.',
  ca_ask_open: 'There is a request or a passage between the two of you already: one at a time.',
  ca_ask_again: 'That nation refused you a passage lately, so you cannot ask it again yet.',
  ca_ask_day: 'You have asked for passage as often as you can in a day.',
  ca_ask_target: 'You are not at war with the nation you name as the one you march against.',
  ca_ask_shut: 'That nation takes no requests from you.',
  ca_ask_unpaid: 'What you offer is not set aside yet: try again in a moment.',
  ca_ask_spent: 'What was set aside has paid for something else already.',
  ca_ask_pause: 'The wars of your region are paused: no passage is asked for, and none is answered, until that is over.',
  ca_ask_gone: 'That request does not stand any more.',
  ca_ask_mine: 'That is for the other nation to do.',
  ca_ask_soon: 'That passage is over within six hours as it is.',
  ca_ask_told: 'The nations you chose know of it already.',
  ca_ask_ally: 'You can tell only nations that share an alliance with you.',
});

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const own = (o, k) => plain(o) && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const HOUR = 3600000, DAY = 86400000;
const uidOk = u => typeof u === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(u) && u !== '__proto__';
const reqOk = i => typeof i === 'string' && /^[A-Za-z0-9]{10,40}$/.test(i);

const askPair = (a, b) => [a, b].sort().join('~');
/* an offer as it may be written: whole amounts within the rules, {} for none, or null for what is no offer */
function askOffer(r) {
  if (r === undefined || r === null) return {};
  if (!plain(r)) return null;
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    if (!ASK_PAYS.includes(k) || !Number.isInteger(v) || v < 0 || v > (k === 'gold' ? ASK_RULES.gold : ASK_RULES.max)) return null;
    if (v) out[k] = v;
  }
  return out;
}
const askSome = r => plain(r) && Object.keys(r).length > 0;
/* what the host gets of it: the materials less the stamp duty, as in a land deal, and the gold bars whole */
function askNet(r) {
  const out = {};
  for (const [k, v] of Object.entries(r || {})) { const q = k === 'gold' ? v : Math.floor(v * (1 - ASK_RULES.duty) + 1e-9); if (q > 0) out[k] = q; }
  return out;
}

/* an act as asked for, or null: {a, d: the other nation} with
     ask   {hx, n, r, pay?, vow?, tg?}   the hexes, the hours, the offer with its payment, a promise, the nation marched against
     tell  {i, to}                       the request, and the allies to tell
     back, yes, no, end  {i}             the request */
function askInput(q) {
  if (!plain(q) || !ASK_ACTS.includes(q.a) || !uidOk(q.d)) return null;
  const { a, d } = q;
  if (a !== 'ask') {
    if (!reqOk(q.i)) return null;
    if (a !== 'tell') return { a, d, i: q.i };
    const to = Array.isArray(q.to) && q.to.length >= 1 && q.to.length <= ASK_RULES.tell && q.to.every(uidOk) ? [...new Set(q.to)] : null;
    return to ? { a, d, i: q.i, to } : null;
  }
  const { hx, n, pay, vow, tg } = q, r = askOffer(q.r);
  if (!Array.isArray(hx) || hx.length < 1 || hx.length > ASK_RULES.hexes || !hx.every(c => Number.isInteger(c) && c >= 0 && c < 1e7) || new Set(hx).size !== hx.length) return null;
  if (!Number.isInteger(n) || n < 1 || n > ASK_RULES.hours || !r) return null;
  if (askSome(r) ? typeof pay !== 'string' || !/^cb[A-Za-z0-9]{10}$/.test(pay) : pay !== undefined) return null;
  if (vow !== undefined && !own(ASK_VOWS, vow)) return null;
  if (tg !== undefined && (!uidOk(tg) || tg === d)) return null;
  return { a, d, hx: hx.slice(), n, r, ...(pay ? { pay } : {}), ...(vow ? { vow } : {}), ...(tg ? { tg } : {}) };
}

/* ── how it stands ── */
/* it waits for its answer at t */
const askOpen = (A, t) => plain(A) && A.st === 'ask' && t < A.x;
/* the land is open at t */
const askOn = (A, t) => plain(A) && A.st === 'yes' && t < A.x;
/* until when nation u has to wait before it asks the other again, or 0. ms: the region's clock */
function askAgain(A, u, t, ms) { const no = own(A, 'no') && own(A.no, u) ? A.no[u] : 0, x = no ? no + ms(ASK_RULES.again * DAY) : 0; return x > t ? x : 0; }
/* the times a nation asked in the last day (L: its own document's sn), and until when it has to wait, or 0 */
const askSent = (L, t, ms) => (plain(L) && Array.isArray(L.sn) ? L.sn : []).filter(s => fin(s) && s > t - ms(DAY));
function askDay(L, t, ms) { const l = askSent(L, t, ms); return l.length < ASK_RULES.day ? 0 : [...l].sort((a, b) => a - b)[l.length - ASK_RULES.day] + ms(DAY); }
/* until when the host can tell its allies of it: while it stands, and for some days after */
const askTellTill = (A, ms) => (!plain(A) ? 0 : (fin(A.ed) ? A.ed : A.x) + ms(ASK_RULES.late * DAY));

/* why nation uid cannot do q now, or ''. A: the pair's document, L: the limits of the one that asks. What needs more than the two
   documents (an alliance, a war, the payment) the server looks at itself */
function askWhy(A, L, uid, q, t, ms) {
  if (q.a === 'ask') return askOpen(A, t) || (plain(A) && A.st === 'yes') ? 'ca_ask_open' : askAgain(A, uid, t, ms) ? 'ca_ask_again' : askDay(L, t, ms) ? 'ca_ask_day' : '';
  if (!plain(A) || A.i !== q.i || !A.us.includes(uid) || !A.us.includes(q.d)) return 'ca_ask_gone';
  if (uid !== (q.a === 'back' ? A.u : A.h)) return 'ca_ask_mine';
  if (q.a === 'tell') return t < askTellTill(A, ms) ? (q.to.every(u => own(A.tl, u)) ? 'ca_ask_told' : '') : 'ca_ask_gone';
  if (q.a === 'end') return !askOn(A, t) ? 'ca_ask_gone' : !(A.x > t + ms(ASK_RULES.notice * HOUR)) ? 'ca_ask_soon' : '';
  return askOpen(A, t) ? '' : 'ca_ask_gone';
}
/* the same act sent again, after the first one was written */
function askTwice(A, uid, q) {
  if (!plain(A) || !A.us.includes(uid)) return false;
  if (q.a === 'ask') return A.st === 'ask' && A.u === uid && A.h === q.d && A.n === q.n && (A.pay || '') === (q.pay || '') && A.hx.join() === q.hx.join();
  return A.i === q.i && (q.a === 'back' ? A.u === uid && A.st === 'off' : A.h === uid && (q.a === 'yes' ? A.st === 'yes' : q.a === 'no' ? A.st === 'no' : q.a === 'end' && fin(A.rv) && A.st === 'yes'));
}

/* ── what an act makes of it ── */
/* what a nation's game is to put in the stock, with one more: those of the last days alone */
function pays(A, u, r, w, t) {
  if (!askSome(r)) return A.py || {};
  const P = plain(A.py) ? A.py : {}, l = (Array.isArray(P[u]) ? P[u] : []).filter(p => p.t > t - ASK_RULES.keep * DAY);
  return { ...P, [u]: [...l, { id: `cf${A.i.slice(0, 10)}_0`, r, t, w }].slice(-ASK_RULES.pays) };
}
const back = (A, t) => ({ ...A, py: pays(A, A.u, A.r, 'back', t) });

/* asked: was, the pair's last one or null, of which the waits and the payments go on. o: {reg, i, u, un, h, hn, tn: the name of the
   nation marched against} */
function askNew(was, q, o, t, ms) {
  return { reg: o.reg, p: askPair(o.u, o.h), us: [o.u, o.h].sort(), i: o.i, u: o.u, un: o.un, h: o.h, hn: o.hn, hx: q.hx, n: q.n, at: t, st: 'ask', x: t + ms(ASK_RULES.wait * HOUR),
    ...(askSome(q.r) ? { r: q.r, pay: q.pay } : {}), ...(q.vow ? { vow: q.vow } : {}), ...(q.tg ? { tg: { u: q.tg, n: o.tn } } : {}),
    ...(plain(was) && plain(was.no) ? { no: was.no } : {}), ...(plain(was) && plain(was.py) ? { py: was.py } : {}) };
}
const askBack = (A, t) => back({ ...A, st: 'off', ed: t }, t);
const askNo = (A, t) => back({ ...A, st: 'no', ed: t, no: { ...(A.no || {}), [A.u]: t } }, t);
const askYes = (A, t, ms) => ({ ...A, st: 'yes', oa: t, x: t + ms(A.n * HOUR) });
const askNotice = (A, t, ms) => ({ ...A, rv: t, x: Math.min(A.x, t + ms(ASK_RULES.notice * HOUR)) });
const askTell = (A, list, t) => ({ ...A, tl: { ...(A.tl || {}), ...Object.fromEntries(list.map(u => [u, { t }])) } });
/* its time is up, or it is over sooner (w: 'war', 'gone'). by: who began the war. A request ends unanswered, and its offer goes
   back. A passage that ran its time pays the host; one the host cut short, by its notice or by a war it began, pays nothing; nor
   does one whose host is gone */
function askOver(A, t, { w = '', by = '' } = {}) {
  if (A.st !== 'yes') return back({ ...A, st: 'late', ed: t, ...(w ? { w } : {}) }, t);
  const how = w || (fin(A.rv) ? 'rv' : 'time'), n = { ...A, st: 'end', ed: t, w: how };
  return how === 'time' || (how === 'war' && by === A.u) ? { ...n, py: pays(n, n.h, askNet(n.r), 'in', t) } : back(n, t);
}
/* until when the copies of it are kept */
const askKeep = A => Math.max(fin(A.ed) ? A.ed : 0, fin(A.x) ? A.x : 0, ...Object.values(plain(A.no) ? A.no : {})) + ASK_RULES.keep * DAY;

/* ── who knows what ── */
/* nation uid's own copy: caForces/{uid}/ask/{the other nation} */
function askView(A, uid, ms) {
  const mine = A.u === uid, o = { reg: A.reg, i: A.i, s: mine ? 'u' : 'h', o: mine ? A.h : A.u, on: mine ? A.hn : A.un, hx: A.hx, n: A.n, at: A.at, st: A.st, x: A.x };
  for (const k of ['oa', 'rv', 'ed', 'w', 'tg', 'r', 'vow']) if (A[k] !== undefined) o[k] = A[k];
  const no = plain(A.no) && fin(A.no[uid]) ? A.no[uid] : 0, py = plain(A.py) && Array.isArray(A.py[uid]) ? A.py[uid] : [];
  return { ...o, ...(mine && A.pay ? { pay: A.pay } : {}), ...(!mine ? { tt: askTellTill(A, ms), ...(plain(A.tl) ? { tl: A.tl } : {}) } : {}), ...(no ? { ag: no + ms(ASK_RULES.again * DAY) } : {}), ...(py.length ? { py } : {}) };
}
/* what an ally is told: who asked, for which hexes, and against whom when the request says so. Not what was answered */
const askTip = (A, t) => ({ reg: A.reg, i: A.i, s: 't', h: A.h, hn: A.hn, o: A.u, on: A.un, hx: A.hx, n: A.n, at: t, ...(A.tg ? { tg: A.tg } : {}) });
const askTipId = A => 't-' + A.i;

/* may armies of nation u go over these hexes of nation h's land at t, by A? → {i: the request, x: until when} or null */
const askLets = (A, { u, h, hexes, t }) => (askOn(A, t) && A.u === u && A.h === h && hexes.every(c => A.hx.includes(c)) ? { i: A.i, x: A.x } : null);
return Object.freeze({ASK_RULES, ASK_COL, ASK_KIND, ASK_LIMITS, ASK_RES, ASK_PAYS, ASK_VOWS, ASK_ENDS, ASK_ACTS, ASK_WHY, askPair, askOffer, askSome, askNet, askInput, askOpen, askOn, askAgain, askSent, askDay, askTellTill, askWhy, askTwice, askNew, askBack, askNo, askYes, askNotice, askTell, askOver, askKeep, askView, askTip, askTipId, askLets});
};

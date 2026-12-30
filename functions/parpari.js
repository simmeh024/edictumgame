import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp, FieldValue, FieldPath, AggregateField } from 'firebase-admin/firestore';
import { eligibility, refuse, nationJSON, regionClosed } from './eligibility.js';
import { PP, PP_PLACE, PP_GROUPS, ppWeek, ppWeekStart, ppSeason, ppSeasonStart, ppSeasonEnd, ppRoll, ppCd, ppCdClean, ppCdCheck, ppDeedBacks, PP_DEED_BACKS, PP_GROUP_NAME, ppAuto, ppPicks, ppResolve, ppGroup, ppGroupOf, ppToNext, ppRecord, ppToday, ppTickets, ppMoreText, ppSettle, ppCashIn, ppHonours, ppCanMeet, ppMeetWhy, PP_MEET_WHY, ppRevengeWhy, PP_REVENGE_WHY, ppFriends, ppFriendsOut, ppFriendsPut, PP_STD, ppRankPlaces, ppAward, ppAwardPlaces, ppChallenge, ppLineId, ppStudioLv, PP_VICTOR, PP_LV_G, ppWonBy, ppFirstGate, ppOliveCrown, ppRungs, ppLapisUp, ppStatGroups, ppClubRise, ppClubIds, ppClubOld, ppClubGold, PP_TOP, ppDay, ppCupTable, ppShuffle, ppDrawTurn, ppSwapsLeft,
  PP_THEME, PP_THEMES, ppCard, ppVal, ppStats, ppNums, PP_FIGS, ppOffer, ppDayTheme, ppCupTheme, ppThemeCards, ppThemeTk, ppThemeIn, ppDayStat, ppStatAdd, ppGroupSeals, ppOff, ppAverage } from './parpari-core.js';
import { RC_KEEP, rcFlagOf, rcFlagKey, rcFlagPut, rcFlagSeen } from './regionchat.js';
import { ppNpcStats } from './parpari-npcs.js';
import { clubRuns } from './shop-core.js';
import { inFr, perDb } from './db.js';
import DATA from './civic-data.json' with { type: 'json' };

/* Par Pari (docs/par-pari.md): the ranked head-to-head of every region together, kept wholly here (civic ops pp*); the
   rules are functions/parpari-core.js. The server finds the opponent, reads both nations' saved stats and decides the
   match, so the page sends nothing but the two cards it picks.
     ppLadder/{uid}   signed-in players read: the nation's place on the world ladder (Seals, group, results, the day's
                      counts, its alliance for the matching, a random k for the matching; top, the highest group
                      it has reached, and cd, its Card Studio design, set by ppDesign; pt, the Seals in its Pot, cashed
                      in by ppCash)
     ppHand/{uid}     server only: the defence the nation chose for each theme {f: {theme: [two cards]}, t}; a theme
                      it chose nothing for plays its two strongest cards (ppAuto); and dr, the draw of its next match
                      (ppFind): {d: the UTC day, n: the matches it had played that day, p: the PP.DRAW nations drawn
                      [{u, npc?: 1}], i: the places turned over, the last the one it meets, t}, good until it plays;
                      and fm, the nations it played a friendly match against (ppFriendly): {d, u: [one a match], y: [the day before's]}
     ppMatch/{id}     signed-in players read: a match {w, t, th: its theme, pl, A, B, c, sa, sb, win, npc?, ch?: a
                      challenge, the defender picked from the ladder's ranking (ppRank), with cb its bonus above or cx
                      the share of a win it paid below (ppChallenge); rv?: a revenge (ppRevengeWhy); fr?: a friendly
                      match (ppFriendly), which has no Seals and no line in the chat}
     rchat/pp/chat/…  the Par Pari chat: every ranked match is a line there (sys 'pp'), in the match's own transaction,
                      and so are its shout-outs (sys 'pps', k: up, champ, cup): a promotion to Vellum or above, a
                      season's champions and the Regional Cup's winner. Nothing of Par Pari's is told in a region's chat
     ppBoard/{id}     signed-in players read: the boards, rebuilt by homeLive (ppBoardTick): world, groups (each
                      group's top), r-{region}, c-{group} (the best of the group on each card of the theme of the
                      day), themes (each theme's most wins this week), avg (the most average nations: av), cup (the Regional Cup's week), meta (when each
                      was built, the Cup and the Hall written)
     ppHall/{id}      signed-in players read: s{k}, the champions of season k (0 the preseason; a row's aw: the place
                      it won an award of the Porphyry ladder with), and cups, the Cup's weekly winners
     ppCup/{w}-{n}    server only: the Regional Cup's counts for week w, in eight shards (a match against a nation of
                      another region adds to both regions' p, and to the winner's w; PP.CUP_X times in the week's
                      Cup theme)
     ppStat/{day}-{n} server only: the day's counters for the staff portal's Par Pari page (ppDayStat), in eight shards
                      written after each match and each Pot cashed in (n 0-7), and {day}-bf, the matches played before the counters began,
                      counted once (ppHealth); ppStat/meta {from: when the counting began, bf: that count done};
                      ppStat/lapis {t: when the ladder was carried over to eight groups, n: the records moved} (lapisCarry)
   Every match is played in a theme (docs/par-pari.md › Themes): the attacker chooses one of the four ppOffer gives
   (the same four the page shows) and lays two of its cards. A nation is in the matching once it has played; a defence
   plays the two cards it chose for the theme, or its two strongest (ppAuto). Nobody in the group, or nobody who may be
   met: a computer nation of an open region stands in, at half the Seals. A ladder record also keeps v and vd: the
   nation's numbers on the deck (its twenty stats and six figures, ppNums) and the day they were written, as it plays, is met or opens the page, which the places in a
   group and the cards' boards compare; av, how average its stats are (ppAverage), for the board of the most average; and tk, its wins in each theme this week (ppThemeTk), for the themes' boards. */
const line = (v, k) => String(v || '').slice(0, k);
const FR_REG = (DATA.hidden && DATA.hidden.id) || '';
const ALL_REGIONS = [...DATA.regions, ...(DATA.hidden ? [DATA.hidden] : [])];
const REG_NAME = new Map(ALL_REGIONS.map(r => [r.id, String(r.name || r.id)]));
export const ppRegName = reg => (REG_NAME.get(reg) || reg || 'a region').replace(/^The /, '');
/* the computer nations of the caller's world: those of the open regions (some of them tougher here than on the map,
   ppNpcStats; s0 the map's own, for a match with Middle cards), or the Forbidden Reach's own for its testers */
const NPC_REAL = DATA.regions.filter(r => !r.soon).flatMap(r => r.npcs.map(n => ({ id: n.id, nm: n.name, rg: r.id, s: ppNpcStats(n.id, n.s), s0: n.s })));
const NPC_FR = FR_REG ? (DATA.hidden.npcs || []).map(n => ({ id: n.id, nm: n.name, rg: FR_REG, s: n.s })) : [];
export const ppNpcs = () => inFr() ? NPC_FR : NPC_REAL;
const realRegion = reg => inFr() ? reg === FR_REG : DATA.regions.some(r => r.id === reg);
/* how many matches the matching looks at, and how many of them it tries before a computer nation stands in */
const LOOK = 30, TRIES = 6;

/* the emulators may move Par Pari's clock (ppTest/clock {skew}), so a test can walk through weeks and days */
export async function ppClockNow(db) {
  if (process.env.FUNCTIONS_EMULATOR !== 'true') return Date.now();
  const s = await db.doc('ppTest/clock').get();
  return Date.now() + (s.exists ? Number(s.get('skew')) || 0 : 0);
}
/* a ladder record as it was read (a document, or null for none), on the ladder of eight groups: one kept before Lapis came
   is given its place there first (ppLapisUp). Nothing here reads a ladder record in another way */
const ladderOf = s => s && s.exists ? ppLapisUp(s.data()) : {};
const aidOf = s => s && s.exists && typeof s.get('a') === 'string' && /^[\w-]{1,128}$/.test(s.get('a')) ? s.get('a') : '';
const oldEnough = (el, now) => {
  const at = (el.born || 0) + PP.AGE;
  if (now < at) throw new HttpsError('failed-precondition', 'A nation may play Par Pari once it is a day old.', { code: 'nation_too_young', readyAt: at });
};
const notOpen = now => refuse('pp_closed', `Par Pari opens on ${new Date(PP.START).toUTCString().slice(0, 16)} at 00:00 UTC.`);
/* the player's own record as the page shows it (already carried into this season), with pl: the group it would start
   the next season in, ls: how the last season it played ended, c1: the highest group it stood in in Season I (its
   crates), rk: the highest rank it stood at in each season that rewards every rank-up (PP_RUNGS; rr on the record), ck: the
   highest whose Club reward is open (PP_CLUB_RUNGS; rc on the record) and lv: its Card Studio level (ppStudioLv). The two
   were rr and rc until Lapis came: a game still open from before counts its ranks without Lapis, and would have given Gold
   Porphyry's rewards. Under the new names it reads none, until it is loaded again */
function mineOf(L, now) {
  const R = ppToday(L, now), G = ppGroupOf(R);
  return { s: R.s, ss: R.ss, g: G.g, gn: G.name, w: R.w, l: R.l, d: R.d, st: R.st, sh: R.sh, hi: R.hi, tickets: ppTickets(R, now), toNext: ppToNext(R.s, R.ss),
    pl: PP_GROUPS.indexOf(PP_PLACE[G.k]), ...(R.ls ? { ls: R.ls } : {}), top: R.top, c1: R.c1, lv: ppStudioLv(R), cd: ppCd(R.cd, ppStudioLv(R)), rk: R.rr, ck: R.rc,
    /* the first win of the day taken (fw: 1) or still to win; the record page's figures; the defences since last seen */
    fw: R.fw === ppDay(now) ? 1 : 0,
    /* today's revenge still to be taken (1) or taken (0) */
    rv: R.rvd === ppDay(now) ? 0 : 1,
    /* the Pot (docs/par-pari.md › The Pot): the Seals in it, the wins that filled it; and the attacks lost in a row */
    pt: R.pt, pn: R.pn, lr: R.lr, bs: R.bs, xa: R.xa, xd: R.xd, cs: R.cs, nb: R.nb, ...(R.ay ? { ay: R.ay } : {}),
    /* the awards of the Porphyry ladder it has won, {season: place} (docs/par-pari.md › The Porphyry awards) */
    ...(R.aw ? { aw: R.aw } : {}),
    /* the records (docs/par-pari.md › Records): the day its longest run was reached, its best day, its biggest upset */
    bsd: R.bsd, bd: R.bd, bdd: R.bdd, bu: R.bu, ...(R.bux ? { bux: { n: R.bux.n, t: R.bux.t } } : {}),
    /* the themes: each one's results (tr), this week's (tq) and the last attack's (lt) */
    tr: R.tr, tq: R.tq, lt: R.lt || '',
    /* the achievements: the feats, the regions beaten, and the figures the nation keeps (ppHonours, n.ppo) */
    fx: R.fx, rb: R.rb, ho: ppHonours(R) };
}
/* the numbers a ladder record keeps for the places and the cards' boards (v, on the day vd): ppNums' (the stats and the
   figures); and how average its stats are (av, docs/par-pari.md › The most average nation) */
const snapOf = (s, day) => ({ v: ppStats(s), vd: day, av: ppAverage(s) });
/* the defence a nation chose for each theme, from its ppHand record: {theme: [two cards]}. fz: the version of each
   theme's cards it was chosen for (none: 1); one chosen for an older version than the theme's (PP_THEME v) is set aside
   (old), and its two strongest play until it is chosen again */
function favOf(Hs, old = null) {
  const x = Hs && Hs.exists ? Hs.data() : {}, f = x.f, fz = x.fz && typeof x.fz === 'object' ? x.fz : {}, out = {};
  if (f && typeof f === 'object') for (const k of Object.keys(f)) {
    const T = PP_THEME[k], p = T ? ppPicks(f[k]) : null;
    if (!p) continue;
    if ((Math.floor(+fz[k]) || 1) < T.v) { if (old) old.push(k); continue; }
    out[k] = p;
  }
  return out;
}
/* the nations it played a friendly match against today, one a match (ppHand fm) */
const fmOf = Hs => Hs && Hs.exists ? Hs.get('fm') : null, friendsOf = (Hs, now) => ppFriends(fmOf(Hs), now);
/* those it cannot meet in a ranked match: today's and yesterday's */
const friendsOut = (Hs, now) => ppFriendsOut(fmOf(Hs), now);
/* the matches the page lists, and how many ppLost reads at a time */
const LISTED = 20, LOST_READ = 100;
const fzOf = f => Object.fromEntries(Object.keys(f).map(k => [k, PP_THEME[k].v]));
/* Currency Prestige (a figure's card, docs/par-pari.md › The figures), as the Bureau of Exchange publishes it each day in
   fx/{region} (j: {n: {nation or computer nation id: {p, ...}}}), kept an hour in each instance: {id: prestige} */
const FX_KEEP = process.env.FUNCTIONS_EMULATOR === 'true' ? 0 : 3600000, fxKept = new Map(); // the emulators read it afresh, for the tests
async function prestOf(db, rg) {
  if (typeof rg !== 'string' || !rg) return {};
  const c = fxKept.get(rg), t = Date.now();
  if (c && t - c.t < FX_KEEP) return c.m;
  let m = {};
  try {
    const d = await db.doc('fx/' + rg).get(), j = d.exists && typeof d.get('j') === 'string' ? JSON.parse(d.get('j')) : {};
    for (const [id, e] of Object.entries((j && j.n) || {})) if (e && Number.isFinite(+e.p)) m[id] = +e.p;
  } catch (e) { m = c ? c.m : {}; }
  fxKept.set(rg, { t, m });
  return m;
}
/* the nation whose currency a nation uses: the issuer of the currency union it has joined (its cuu, once the issuer's
   cuo has taken it in, as the game's cuIssuerOf reads it), or '' */
async function issuerOf(db, n, id) {
  const u = n && n.cuu && typeof n.cuu === 'object' && typeof n.cuu.a === 'string' && /^[\w-]{1,128}$/.test(n.cuu.a) && n.cuu.a !== id ? n.cuu : null;
  if (!u) return '';
  try {
    const As = await db.doc('nations/' + u.a).get(), A = As.exists ? nationJSON(As) : null, at = A && A.cuo && typeof A.cuo === 'object' ? +A.cuo[id] : NaN;
    return Number.isFinite(at) && +u.t >= at ? u.a : '';
  } catch (e) { return ''; }
}
/* a nation's numbers on the whole deck (ppNums): its stats, laws, budget and its currency's prestige (its union's) */
const numsOf = async (db, n, id, rg, now) => {
  const P = await prestOf(db, rg), has = k => !!k && Object.prototype.hasOwnProperty.call(P, k), u = await issuerOf(db, n, id), k = has(u) ? u : id;
  return ppNums(n, has(k) ? P[k] : null, now);
};
const regOf = el => el.n.reg || el.saved.get('reg') || '';
/* a board's row: what a board shows of a ladder record (ss: the season its Seals are of, for the page's rank; v: the Victor's laurel; pf: the wooden sword; oc: the olive wreath; cg: which of them are of gold, the Club's) */
const rowOf = (t, u) => ({ u, nm: line(t.nm, 80) || 'A nation', rg: typeof t.rg === 'string' ? t.rg : '', ...(typeof t.fk === 'string' && t.fk ? { fk: t.fk } : {}),
  s: Math.max(0, Math.floor(+t.s || 0)), ss: Math.max(0, Math.floor(+t.ss || 0)), g: ppGroupOf(t).g, w: Math.max(0, Math.floor(+t.w || 0)), l: Math.max(0, Math.floor(+t.l || 0)), d: Math.max(0, Math.floor(+t.d || 0)),
  ...marksOf(ppRecord(t)) });
/* a side's design as a match and its chat line keep it: the pieces its nation has unlocked, the classic ones left out;
   the Victor's laurel (v), for a nation that reached Porphyry in Season I, the wooden sword (pf), for one that did in the
   preseason, and the olive wreath (oc), for one that did in Season II; cg says which of the three are of gold (ppClubGold) */
const cdOf = R => ppCdClean(ppCd(R.cd, ppStudioLv(R)));
function vOf(R) { return (ppStudioLv(R) & PP_LV_G) === PP_VICTOR; }
function marksOf(R) { return { ...(vOf(R) ? { v: 1 } : {}), ...(ppFirstGate(R) ? { pf: 1 } : {}), ...(ppOliveCrown(R) ? { oc: 1 } : {}), ...(ppClubGold(R) ? { cg: ppClubGold(R) } : {}) }; }
/* another nation's ladder record as the matching reads it in season k: carried into it, with its group then */
const asOf = (t, k) => { const R = ppRoll(t, k); return { ...t, ...R, g: ppGroupOf(R).g }; };
/* a match from one side's view, for the list; rv: it was a revenge, fr: a friendly match, av: one lost that may still be
   avenged (L: the nation's own record) */
function seenAs(id, m, uid, sn, L, now) {
  const a = m.A && m.A.u === uid, me = a ? m.A : m.B, them = a ? m.B : m.A, mine = a ? m.sa : m.sb, theirs = a ? m.sb : m.sa;
  const res = !m.win ? 'd' : (m.win === 'a') === a ? 'w' : 'l';
  const why = ppRevengeWhy(L, id, m, uid, now);
  return { id, t: m.t, role: a ? 'a' : 'b', them: { nm: them.nm || '', rg: them.rg || '', ...(them.u && !them.npc ? { u: them.u } : {}), ...(them.fk ? { fk: them.fk } : {}), ...(them.npc ? { npc: 1 } : {}) },
    res, sc: [mine, theirs], d: me.d || 0, ...(me.up ? { up: 1 } : {}), ...(m.th && PP_THEME[m.th] ? { th: m.th } : {}), ...(m.ch ? { ch: 1 } : {}), ...(m.rv ? { rv: 1 } : {}), ...(m.fr ? { fr: 1 } : {}), ...(!why || why === 'used' ? { av: 1 } : {}), seen: a || m.t <= sn };
}
/* the words of a result line, for a game that draws it as plain text (th: the match's theme; ch: a challenge, or 'rv' a
   revenge) */
export function ppLineText(A, B, sa, sb, win, th, ch) {
  const who = S => `${S.nm || 'A nation'} (${ppRegName(S.rg)})`, inT = th && PP_THEME[th] ? `, ${ppThemeIn(th)}` : '';
  if (ch) return `${who(A)} ${ch === 'rv' ? 'sought revenge on' : 'challenged'} ${who(B)} in Par Pari${inT}: ${!win ? `a draw, ${sa}–${sb}` : win === 'a' ? `won ${sa}–${sb}` : `lost ${sa}–${sb}`}.`;
  if (!win) return `${who(A)} drew with ${who(B)} ${sa}–${sb} in Par Pari${inT}.`;
  const [W, L, ws, ls] = win === 'a' ? [A, B, sa, sb] : [B, A, sb, sa];
  return `${who(W)} beat ${who(L)} ${ws}–${ls} in Par Pari${inT}.`;
}
/* a side of a match as it is stored; the attacker's with its run once it is two wins long (rn), the comeback in its Seals (bk)
   and what the match did to its Pot (pot, ppSettle). k: the season it is played in */
const sideOf = (k, u, nm, rg, fk, before, x, npc, cd) => {
  const G = ppGroup(before + x.d, k);
  return { u, nm: line(nm, 80), rg, ...(fk ? { fk } : {}), s: before, d: x.d, g: G.g, gn: G.name, ...(x.up ? { up: 1 } : {}), ...(npc ? { npc: 1 } : {}), ...(cd ? { cd } : {}),
    ...(x.L ? marksOf(x.L) : {}), ...(x.fw ? { fw: 1 } : {}), ...(x.bk ? { bk: 1 } : {}), ...(x.pot ? { pot: x.pot } : {}), ...(x.rn > 1 ? { rn: x.rn } : {}) };
};

async function ppState(db, who, d = {}) {
  const now = await ppClockNow(db), w0 = ppWeek(now), w = Math.max(0, w0), day = w0 >= 0 ? ppDay(now) : ppDay(PP.START);
  const el = await db.runTransaction(tx => eligibility(tx, who, { linked: false, hidden: true }));
  const [Ls, Hs, Ms] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('ppHand/' + who.uid).get(),
    db.collection('ppMatch').where('pl', 'array-contains', who.uid).orderBy('t', 'desc').limit(LISTED).get()]);
  const old = [], k = ppSeason(now), L0 = ladderOf(Ls), sn = +L0.sn || 0, f = favOf(Hs, old), rg = regOf(el);
  const nums = await numsOf(db, el.n, who.uid, rg, now);
  const L = ppRoll(L0, k), matches = Ms.docs.map(d => seenAs(d.id, d.data(), who.uid, sn, L, now));
  /* a new season places the nation again (written once), and opening the page keeps it in the matching (its last Par
     Pari) and its numbers current (v, vd), written at most once an hour or when the day has turned */
  const turned = Ls.exists && ppRecord(L0).ss < k, stale = Ls.exists && now - (+L0.at || 0) > 3600000, snap = Ls.exists && w0 >= 0 && (stale || +L0.vd !== day || !Number.isFinite(L0.av));
  if (turned || stale || snap) await Ls.ref.set({ ...(turned ? { ...L, g: ppGroupOf(L).g } : {}), ...(stale ? { at: now } : {}), ...(snap ? snapOf(nums, day) : {}) }, { merge: true });
  /* the themes of the next attack (the page shows the same; ppPlay checks the one chosen against them) */
  const offer = ppOffer({ uid: who.uid, day, n: ppToday(L, now).dn, last: L.lt, rg });
  /* asked for (pos): where the nation stands, in the world, its group and its region, on each card of the themes
     offered, in its group, and its alliance's board */
  const ids = [...new Set(offer.flatMap(o => ppThemeCards(o.k)))];
  const pos = d && d.pos === true && w0 >= 0 ? await positions(db, who, { L, on: Ls.exists, k, ids, s: nums, rg }) : null;
  /* the draw of the next match, once Find a match has drawn it (ppFind) */
  const dn = ppToday(L, now).dn, dr = w0 >= 0 && ppTickets(L, now) > 0 ? drawOf(Hs, day, dn) : null;
  const draw = dr ? await drawOut(db, { ...L, u: who.uid }, dr, now) : null;
  return { now, w: w0, open: w0 >= 0, start: PP.START, s1: PP.S1, season: k, ends: ppSeasonEnd(k), next: ppWeekStart(w0 + 1),
    day: ppDayTheme(day), cup: ppCupTheme(w), offer, me: mineOf(L, now), def: { f, ...(old.length ? { old } : {}) }, ...(draw ? { draw } : {}),
    /* the friendly matches it may still start today */
    fr: PP.FRIENDLY - friendsOf(Hs, now).length,
    /* the nation's figures, as the server reads them (the page shows these on its own cards) */
    fig: Object.fromEntries(PP_FIGS.map(x => [x, ppVal(nums, x)])),
    matches, ...(Ms.size === LISTED && +Ms.docs[LISTED - 1].get('t') > now - PP.REVENGE_FOR ? { older: +Ms.docs[LISTED - 1].get('t') } : {}), unseen: matches.filter(m => !m.seen).length, reg: !!who.registered, readyAt: (el.born || 0) + PP.AGE, ...(pos ? { pos } : {}) };
}
/* The matches lost before those of the list that may still be avenged (docs/par-pari.md › Revenge): a busy nation plays
   the twenty of the list in an hour, and a revenge may be taken for PP.REVENGE_FOR. t: go on from this time back (ppState
   older, or the next of the answer before); next: where to go on from, 0 once the week has been read. Read LOST_READ
   matches at a time until some are found, at most LISTED of them an answer, by the index of the list */
async function ppLost(db, who, d) {
  const now = await ppClockNow(db), from = now - PP.REVENGE_FOR, Ls = await db.doc('ppLadder/' + who.uid).get();
  const L = ppRoll(ladderOf(Ls), ppSeason(now)), rows = [];
  let next = Number.isFinite(+d.t) && +d.t > 0 ? Math.min(+d.t, now + 1) : now + 1;
  for (let i = 0; i < 6 && next && !rows.length; i++) {
    const q = await db.collection('ppMatch').where('pl', 'array-contains', who.uid).where('t', '<', next).where('t', '>=', from).orderBy('t', 'desc').limit(LOST_READ).get();
    let j = 0;
    for (; j < q.size && rows.length < LISTED; j++) { const m = seenAs(q.docs[j].id, q.docs[j].data(), who.uid, now, L, now); if (m.av) rows.push(m); }
    /* read to the end of the week: nothing to go on from */
    next = j < q.size || q.size === LOST_READ ? +q.docs[j - 1].get('t') : 0;
  }
  return { rows, next };
}
/* [place, of how many]: counted on the ladder (records of this season), the nation itself counted once whether or not
   it is there yet; null when a count fails (an index still building, say) */
async function positions(db, who, { L, on, k, ids, s, rg }) {
  const col = db.collection('ppLadder'), g = ppGroupOf(L).g;
  const cnt = q => q.count().get().then(r => r.data().count, () => null);
  const place = (better, all) => better == null || all == null ? null : [better + 1, Math.max(all + (on ? 0 : 1), better + 1)];
  const season = col.where('ss', '==', k), group = season.where('g', '==', g);
  /* the counts above the nation are ordered as the boards are (most first), so they use the boards' indexes */
  const above = (q, f, v) => cnt(q.where(f, '>', v).orderBy(f, 'desc'));
  /* on a card: the nations of the group with a better number (a higher one on a Most card, a lower on a Least), each
     face counted by the index of its own order (firestore.indexes.json, test/par-pari-themes.test.mjs); on a Middle card
     those nearer the middle than its number, on either side of it: the numbers have one decimal, so the bounds lie
     half a tenth inside its distance (a number on the middle: nobody) */
  const nearer = (f, d) => d > 0 ? cnt(group.where(f, '>', PP.MIDDLE - d + 0.05).where(f, '<', PP.MIDDLE + d - 0.05).orderBy(f, 'desc')) : 0;
  const better = id => { const c = ppCard(id), f = 'v.' + c.s, v = ppVal(s, c.s); if (c.mid) return nearer(f, ppOff(v)); return c.up ? cnt(group.where(f, '>', v).orderBy(f, 'desc')) : cnt(group.where(f, '<', v).orderBy(f, 'asc')); };
  const av = ppAverage(s), [ab, wb, wn, gb, gn, rb, rn, ...cb] = await Promise.all([above(season, 'av', av), above(season, 's', L.s), cnt(season), above(group, 's', L.s), cnt(group),
    rg ? above(season.where('rg', '==', rg), 's', L.s) : null, rg ? cnt(season.where('rg', '==', rg)) : null, ...ids.map(better)]);
  /* a card's place: among the group's nations this season; itself once, whether or not it is there */
  const cards = Object.fromEntries(ids.map((id, i) => [id, place(cb[i], gn)]));
  /* its alliance's board: every member on the ladder, carried into this season */
  let al = null;
  const As = await db.doc('allyOf/' + who.uid).get(), aid = aidOf(As);
  if (aid) {
    const qs = await col.where('al', '==', aid).limit(60).get().catch(() => ({ docs: [] }));
    al = qs.docs.map(x => ({ ...rowOf(asOf(ladderOf(x), k), x.id), ...(x.id === who.uid ? { me: 1 } : {}) })).sort((a, b) => b.s - a.s || a.nm.localeCompare(b.nm)).slice(0, 50);
  }
  return { wd: place(wb, wn), gp: place(gb, gn), rg: place(rb, rn), cards, av: { v: av, p: place(ab, wn) }, ...(al ? { al } : {}) };
}

/* the defence for a theme: two of its cards (p), or none (p null: its two strongest play) */
async function ppDefend(db, who, d) {
  const now = await ppClockNow(db), th = typeof d.th === 'string' && PP_THEME[d.th] ? d.th : '', p = d.p === null ? null : ppPicks(d.p);
  if (!th) refuse('pp_theme', 'Choose a theme for your defence.');
  if (d.p !== null && !p) refuse('pp_picks', 'Choose two of the theme’s cards.');
  const ref = db.doc('ppHand/' + who.uid);
  const f = await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const Hs = await tx.get(ref), f0 = favOf(Hs);
    if (p) f0[th] = p; else delete f0[th];
    /* a defence set aside for an older version of its theme goes (favOf left it out) */
    tx.set(ref, { f: f0, fz: fzOf(f0), t: now }, { mergeFields: ['f', 'fz', 't'] }); // the day's draw (dr) stays: saving a defence does not deal again
    return f0;
  });
  return { ok: true, def: { f } };
}

/* the Card Studio: the nation's design, each piece one it has unlocked (the highest group it has reached) */
async function ppDesign(db, who, d) {
  const now = await ppClockNow(db), ref = db.doc('ppLadder/' + who.uid);
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    /* a Shop pack's back (cd.w), or a Club reward (one of its backs, a win's scene cd.a): only one the nation's finery lists, which settle (functions/shop.js) writes from what was
       paid for; read in the same transaction, so one refunded meanwhile is not kept */
    const w = d.cd && typeof d.cd === 'object' ? d.cd.w || d.cd.a : '', fin = w ? await tx.get(db.doc('finery/' + who.uid)) : null;
    const s = await tx.get(ref), R = ppRoll(ladderOf(s), ppSeason(now)), lv = ppStudioLv(R), own = fin && fin.exists && Array.isArray(fin.get('c')) ? fin.get('c') : [];
    /* a back for a deed (Carved in Stone) is in no finery list: the nation's own record says whether it has it */
    const deed = w && Object.prototype.hasOwnProperty.call(PP_DEED_BACKS, w) ? await tx.get(db.doc('nations/' + who.uid)) : null, why = ppCdCheck(d.cd, lv, deed && deed.exists ? own.concat(ppDeedBacks(nationJSON(deed))) : own);
    if (why.code === 'pp_design') refuse('pp_design', 'That is not a piece of the Card Studio.');
    if (why.code === 'pp_locked') throw new HttpsError('failed-precondition', why.need === PP_VICTOR ? 'That piece is the Victor’s: it is won by reaching Porphyry in Season I.'
      : ppWonBy(why.need) || `That piece is unlocked by reaching ${PP_GROUP_NAME[PP_GROUPS[why.need]]}.`, { code: 'pp_locked', need: why.need });
    if (why.code === 'pp_club') throw new HttpsError('failed-precondition', 'That is a Club reward: it opens with The Chancery Club, for the rank that won it.', { code: 'pp_club' });
    if (why.code === 'pp_deed') throw new HttpsError('failed-precondition', 'That back is for the ten nations that gave the most to their region’s Mountain of Faces.', { code: 'pp_deed' });
    if (why.code === 'pp_pack') throw new HttpsError('failed-precondition', 'That back comes with a pack from the Shop.', { code: 'pp_pack' });
    const cd = ppCdClean(d.cd);
    /* a nation not on the ladder can only keep the classic look, which needs no record */
    if (cd || s.exists) tx.set(ref, { cd: cd || FieldValue.delete() }, { merge: true });
    return { ok: true, cd: ppCd(cd, lv), top: R.top, lv };
  });
}

/* The Pot cashed in (docs/par-pari.md › The Pot): the Seals in it go to the nation's own, in one transaction, so a match
   and a cash-in at the same moment count one after the other. A promotion by it is told as a match's is (ppShouts), and
   the draw of the group left behind goes: Find a match draws from the new one. Counted for the staff page: pc the Pots
   cashed in, ps their Seals (one paid because it was full is in its match's own) */
async function ppCash(db, who) {
  const now = await ppClockNow(db), ref = db.doc('ppLadder/' + who.uid), rise = [];
  if (ppWeek(now) < 0) notOpen(now);
  const out = await db.runTransaction(async tx => {
    rise.length = 0;
    const el = await eligibility(tx, who, { linked: false }), s = await tx.get(ref), k = ppSeason(now);
    const L0 = s.exists ? ppRoll(ladderOf(s), k) : null;
    if (!L0 || L0.pt <= 0) refuse('pp_pot', 'Your Pot is empty. Win a match and Seals go in.');
    const x = ppCashIn(L0, { now }), g = ppGroupOf(x.L).g;
    tx.set(ref, { ...x.L, g, ss: k }, { merge: true });
    if (rankUp(L0, x.L)) rise.push(who.uid);
    if (x.up) {
      tx.set(db.doc('ppHand/' + who.uid), { dr: FieldValue.delete() }, { merge: true });
      const A = { u: who.uid, nm: line(el.saved.get('name') || el.n.name, 80), rg: regOf(el), g, up: 1 }, id = db.collection('ppMatch').doc().id;
      for (const o of ppShouts({ A, B: null })) tx.set(db.doc('rchat/pp/chat/' + shoutId(o.k + o.side, id)), shoutLine(o, now, ''));
    }
    return { ok: true, d: x.d, ...(x.up ? { up: 1 } : {}), me: mineOf(x.L, now) };
  });
  await clubUps(db, rise, now, who.uid, out.me);
  await statPut(db, now, { pc: 1, ps: out.d, up: out.up || 0 });
  return out;
}

/* the matches shown: the list's marks and the report of what the defence hand did while the player was away (ay) */
async function ppSeen(db, who) {
  const now = await ppClockNow(db), ref = db.doc('ppLadder/' + who.uid), s = await ref.get();
  if (s.exists) await ref.set({ sn: now, ay: FieldValue.delete() }, { merge: true });
  return { ok: true };
}

/* A page of a ladder's ranking (docs/par-pari.md › Ladders): the nations of group g this season, the most Seals first
   (equal Seals by id, the last first). at 'me' opens at the player's own place, PP.RANK_UP nations above it (its own
   ladder only); otherwise at the top; after / before [Seals, id] the page below or above a row already shown. Each row
   has its place (p, ppRankPlaces; null when a count fails); on the player's own ladder, why the nation cannot be
   challenged (no: a key of PP_MEET_WHY), or else what a challenge would do: win and loss, the Seals the player would
   gain or lose (ppSettle with ch), b the bonus above, x the share of the win below. up / down: more rows that way; n
   the nations on the ladder (opened at the top or at the player's place). */
async function ppRank(db, who, d) {
  const now = await ppClockNow(db);
  if (ppWeek(now) < 0) notOpen(now);
  const k = ppSeason(now), id = FieldPath.documentId();
  const [Ls, As, Hs] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('allyOf/' + who.uid).get(), db.doc('ppHand/' + who.uid).get()]);
  const L = ppRoll(ladderOf(Ls), k), me = { ...L, u: who.uid, al: aidOf(As), g: ppGroupOf(L).g, fm: friendsOut(Hs, now) };
  const G = Number.isInteger(d.g) && d.g >= 0 && d.g <= PP_TOP ? d.g : me.g, own = G === me.g;
  const cur = x => Array.isArray(x) && x.length === 2 && Number.isFinite(+x[0]) && +x[0] >= 0 && typeof x[1] === 'string' && /^[\w-]{1,128}$/.test(x[1]) ? [Math.floor(+x[0]), x[1]] : null;
  const after = cur(d.after), before = cur(d.before), at = after ? 'after' : before ? 'before' : d.at === 'me' && own ? 'me' : 'top';
  const q = db.collection('ppLadder').where('ss', '==', k).where('g', '==', G);
  const most = () => q.orderBy('s', 'desc').orderBy(id, 'desc'), least = () => q.orderBy('s', 'asc').orderBy(id, 'asc');
  const docs = async qq => (await qq.get()).docs;
  let list, up, down;
  if (at === 'after') { list = await docs(most().startAfter(after[0], after[1]).limit(PP.RANK)); up = true; down = list.length === PP.RANK; }
  else if (at === 'before') { const a = await docs(least().startAfter(before[0], before[1]).limit(PP.RANK)); list = a.reverse(); up = a.length === PP.RANK; down = true; }
  else if (at === 'me') {
    const [a, b] = await Promise.all([docs(least().startAfter(L.s, who.uid).limit(PP.RANK_UP)), docs(most().startAt(L.s, who.uid).limit(PP.RANK - PP.RANK_UP))]);
    list = [...a.reverse(), ...b]; up = a.length === PP.RANK_UP; down = b.length === PP.RANK - PP.RANK_UP;
  } else { list = await docs(most().limit(PP.RANK)); up = false; down = list.length === PP.RANK; }
  /* the places: counted on the ladder above the page's first row, and level with it */
  const cnt = qq => qq.count().get().then(r => r.data().count, () => null), s0 = list.length ? Math.max(0, Math.floor(+list[0].get('s') || 0)) : 0;
  const [gt, eq, n] = await Promise.all([list.length ? cnt(q.where('s', '>', s0).orderBy('s', 'desc')) : 0, list.length ? cnt(q.where('s', '==', s0)) : 0,
    at === 'me' || at === 'top' ? cnt(q) : null]);
  const places = ppRankPlaces(list.map(x => Math.max(0, Math.floor(+x.get('s') || 0))), gt, eq);
  const rows = list.map((x, i) => {
    const t = asOf(ladderOf(x), k), o = { ...rowOf(t, x.id), p: places[i] };
    if (x.id === who.uid) o.me = 1;
    if (!own) return o;
    const why = ppMeetWhy(me, { ...t, u: x.id }, now);
    if (why) return { ...o, no: why };
    const C = ppChallenge(me.s, o.s);
    return { ...o, win: ppSettle(L, { role: 'a', res: 'w', opp: o.s, ch: true, now }).d, loss: ppSettle(L, { role: 'a', res: 'l', opp: o.s, ch: true, now }).d,
      ...(C.b ? { b: C.b } : {}), ...(C.x < 1 ? { x: C.x } : {}) };
  });
  return { g: G, k, at, own, rows, up, down, ...(n != null ? { n } : {}), me: { s: me.s, g: me.g, tickets: ppTickets(me, now) } };
}

/* the nations the matching may put against me, from a random point in my group onwards (wrapping round); one that has
   not been seen since the season turned counts in the group it starts this season in */
async function candidates(db, me, now) {
  const k = ppSeason(now), col = db.collection('ppLadder'), r = Math.random();
  const take = async q => (await q.get()).docs.map(s => ({ ...ladderOf(s), u: s.id }));
  const around = async q => {
    const list = await take(q.where('k', '>=', r).orderBy('k').limit(LOOK));
    return list.length < LOOK ? list.concat(await take(q.where('k', '<', r).orderBy('k').limit(LOOK - list.length))) : list;
  };
  let list = await around(col.where('g', '==', me.g));
  /* in a season's first PP.ASLEEP a nation not seen since it turned is still filed under last season's group (any older
     record is asleep): look among those too */
  if (k > 0 && now - ppSeasonStart(k) < PP.ASLEEP) {
    const had = new Set(list.map(t => t.u));
    list = list.concat((await around(col.where('ss', '==', k - 1))).filter(t => !had.has(t.u)));
  }
  return list.filter(t => ppCanMeet(me, asOf(t, k), now));
}

/* ── the draw (docs/par-pari.md › Who you meet): Find a match draws PP.DRAW nations of the player's group that may be
   met, face down, and the Lot turns one over: the nation of its next match, shown before it chooses the theme. One free
   swap (PP.SWAPS) turns another of them over in its place. Computer nations fill only the places nobody of the group
   can; the Lot turns a player's nation first. The draw is kept (ppHand dr) for the day and the match it was drawn
   for, so reloading the page draws nothing new; it lapses once a match is played. ── */
const drawKey = t => t && typeof t === 'object' && typeof t.u === 'string' && /^[\w:-]{1,140}$/.test(t.u) ? { u: t.u, ...(t.npc ? { npc: 1 } : {}) } : null;
/* the draw kept for this day's next match, or null */
function drawOf(Hs, day, n) {
  const x = Hs && Hs.exists ? Hs.get('dr') : null;
  if (!x || typeof x !== 'object' || +x.d !== day || +x.n !== n || !Array.isArray(x.p) || !Array.isArray(x.i)) return null;
  const p = x.p.map(drawKey);
  const i = x.i.map(v => Math.floor(+v)).filter(v => Number.isInteger(v) && v >= 0 && v < p.length && p[v]);
  return p.every(Boolean) && i.length ? { d: day, n, p, i, t: +x.t || 0 } : null;
}
const npcOf = id => ppNpcs().find(t => t.id === id) || null;
/* a nation of the draw as its card shows it: who, where, its group and record this season, its Card Studio design, and
   what a win and a loss would do to the player (ppSettle: the first win of the day and a comeback with it, and what a win puts
   in the Pot) */
function cardOf(me, t, Fs, now) {
  const k = ppSeason(now), N = t.npc ? npcOf(t.u) : null, R = !t.npc && Fs && Fs.exists ? asOf(ladderOf(Fs), k) : null;
  const opp = R ? R.s : me.s, ev = res => ppSettle(me, { role: 'a', res, opp, npc: !!t.npc, now });
  const W = ev('w'), L = ev('l'), stakes = { win: W.d, loss: L.d, ...(W.fw ? { fw: 1 } : {}), ...(W.bk ? { bk: 1 } : {}), ...(W.pot ? { pot: W.pot } : {}) };
  if (t.npc) return { u: t.u, npc: 1, nm: N ? line(N.nm, 80) : 'A computer nation', rg: N ? N.rg : '', ...stakes };
  if (!R) return { u: t.u, nm: 'A nation', rg: '', gone: 1, ...stakes };
  const G = ppGroupOf(R), cd = cdOf(R);
  return { u: t.u, nm: line(R.nm, 80) || 'A nation', rg: typeof R.rg === 'string' ? R.rg : '', ...(typeof R.fk === 'string' && R.fk ? { fk: R.fk } : {}),
    s: R.s, g: G.g, gn: G.name, w: R.w, l: R.l, d: R.d, ...(cd ? { cd } : {}), ...marksOf(R), ...stakes };
}
/* what the page is told of a draw: how many were drawn (n), the free swaps left (sw) and the cards turned over, each with
   its place (at), the last the nation the match is played against */
async function drawOut(db, me, dr, now) {
  const ts = dr.i.map(j => dr.p[j]);
  const Fs = await Promise.all(ts.map(t => t.npc ? null : db.doc('ppLadder/' + t.u).get()));
  return { n: dr.p.length, sw: ppSwapsLeft(dr.i), cards: ts.map((t, x) => ({ at: dr.i[x], ...cardOf(me, t, Fs[x], now) })) };
}
/* the player's own record for the draw, and whether a ticket is left */
async function drawMe(db, who, now) {
  const [Ls, As] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('allyOf/' + who.uid).get()]);
  const me = { ...ppRoll(ladderOf(Ls), ppSeason(now)), u: who.uid, al: aidOf(As) };
  me.g = ppGroupOf(me).g;
  if (ppTickets(me, now) <= 0) refuse('pp_tickets', `You have no Par Pari matches left just now. ${ppMoreText(0, now)}.`);
  return me;
}
async function ppFind(db, who) {
  const now = await ppClockNow(db);
  if (ppWeek(now) < 0) notOpen(now);
  const me = await drawMe(db, who, now), day = ppDay(now), n = ppToday(me, now).dn, ref = db.doc('ppHand/' + who.uid);
  const Hs = await ref.get();
  me.fm = friendsOut(Hs, now);
  let dr = drawOf(Hs, day, n);
  if (!dr) {
    const real = ppShuffle(await candidates(db, me, now), Math.random).slice(0, PP.DRAW).map(t => ({ u: t.u }));
    const npcs = ppShuffle(ppNpcs(), Math.random).slice(0, Math.max(0, PP.DRAW - real.length)).map(t => ({ u: t.id, npc: 1 }));
    const p = ppShuffle([...real, ...npcs], Math.random), fresh = { d: day, n, p, i: [ppDrawTurn(p, [], Math.random)], t: now };
    /* kept once: two Finds at the same moment both show the draw that was kept */
    dr = await db.runTransaction(async tx => {
      const had = drawOf(await tx.get(ref), day, n);
      if (had) return had;
      tx.set(ref, { dr: fresh }, { merge: true });
      return fresh;
    });
  }
  return { draw: await drawOut(db, me, dr, now) };
}
async function ppSwap(db, who) {
  const now = await ppClockNow(db);
  if (ppWeek(now) < 0) notOpen(now);
  const me = await drawMe(db, who, now), day = ppDay(now), n = ppToday(me, now).dn, ref = db.doc('ppHand/' + who.uid);
  const dr = await db.runTransaction(async tx => {
    const x = drawOf(await tx.get(ref), day, n);
    if (!x) refuse('pp_draw', 'Find a match first: the swap turns over another of the nations drawn.');
    if (ppSwapsLeft(x.i) <= 0) refuse('pp_swap', 'You have used the free swap of this match.');
    const j = ppDrawTurn(x.p, x.i, Math.random);
    if (j < 0) refuse('pp_swap', 'No other nation was drawn for this match.');
    const out = { ...x, i: [...x.i, j] };
    tx.set(ref, { dr: out }, { merge: true });
    return out;
  });
  return { draw: await drawOut(db, me, dr, now) };
}

async function ppPlay(db, who, d) {
  const now = await ppClockNow(db), w = ppWeek(now);
  if (w < 0) notOpen(now);
  const p = ppPicks(d.p), th = typeof d.th === 'string' ? d.th : '';
  if (!p) refuse('pp_picks', 'Choose two of the theme’s cards.');
  const foe = d.foe == null ? '' : typeof d.foe === 'string' && /^[\w-]{1,128}$/.test(d.foe) ? d.foe : null;
  if (foe === null) refuse('pp_foe', PP_MEET_WHY.gone[1]);
  const [Ls, As, Hs] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('allyOf/' + who.uid).get(), db.doc('ppHand/' + who.uid).get()]);
  const fm = friendsOut(Hs, now), me = { ...ppRoll(ladderOf(Ls), ppSeason(now)), u: who.uid, al: aidOf(As), fm };
  me.g = ppGroupOf(me).g;
  if (ppTickets(me, now) <= 0) refuse('pp_tickets', `You have no Par Pari matches left just now. ${ppMoreText(0, now)}.`);
  /* a revenge (docs/par-pari.md › Revenge): the match lost (rv, its id) names the nation; it is met even after a match
     today, and even once it has moved to another group. A ranked match like any other, with no challenge bonus */
  if (d.rv != null) {
    const id = typeof d.rv === 'string' && /^[A-Za-z0-9]{1,40}$/.test(d.rv) ? d.rv : '', V = id ? await db.doc('ppMatch/' + id).get() : null;
    const lost = V && V.exists ? V.data() : null, no = ppRevengeWhy(me, id, lost, who.uid, now);
    if (no) noRevenge(no);
    return done(db, await against(db, who, me, { now, w, p, th, foe: (lost.A.u === who.uid ? lost.B : lost.A).u, fm, rv: { id, m: lost } }), {});
  }
  /* a challenge: the nation picked from the ladder, or nobody (never a computer nation in its place) */
  if (foe) return done(db, await against(db, who, me, { now, w, p, th, foe, fm, ch: true }), {});

  /* the nation of the draw turned over (ppFind); when it can no longer be met (it has defended enough today, say),
     another nation of the draw, a player's first, then the matching as ever */
  const dr = drawOf(Hs, ppDay(now), ppToday(me, now).dn);
  if (dr) {
    const cur = dr.i[dr.i.length - 1], rest = ppShuffle(dr.p.map((t, j) => j).filter(j => j !== cur), Math.random);
    for (const j of [cur, ...rest.filter(j => !dr.p[j].npc)]) {
      const t = dr.p[j], N = t.npc ? npcOf(t.u) : null;
      if (t.npc && !N) continue;
      const out = await match(db, who, t.npc ? { now, w, p, th, npc: N } : { now, w, p, th, foe: t.u, fm });
      if (out) return done(db, out, { sw: dr.i.length > 1, si: j !== cur });
    }
  }
  const x = dr ? { sw: dr.i.length > 1, si: true } : {};
  for (const t of (await candidates(db, me, now)).slice(0, TRIES)) {
    const out = await match(db, who, { now, w, p, th, foe: t.u, fm });
    if (out) return done(db, out, x);
  }
  const list = ppNpcs(), npc = list[Math.floor(Math.random() * list.length)];
  return done(db, await match(db, who, { now, w, p, th, npc }), x);
}
const noRevenge = why => { throw new HttpsError('failed-precondition', PP_REVENGE_WHY[why], { code: 'pp_revenge', why }); };
/* the match against the one nation picked (a challenge, a revenge), or why it cannot be met */
async function against(db, who, me, o) {
  const Fs = await db.doc('ppLadder/' + o.foe).get(), why = Fs.exists ? ppMeetWhy(me, { ...asOf(ladderOf(Fs), ppSeason(o.now)), u: o.foe }, o.now, !!o.rv) : 'gone';
  if (why) throw new HttpsError('failed-precondition', PP_MEET_WHY[why][1], { code: 'pp_foe', why });
  const out = await match(db, who, o);
  if (!out) throw new HttpsError('failed-precondition', `That nation cannot be ${o.rv ? 'met' : 'challenged'} just now. ${o.rv ? 'Try again later.' : 'Choose another one on the ladder.'}`, { code: 'pp_foe', why: 'now' });
  return out;
}
/* a match played: the Regional Cup and the day's counters (both after its transaction), and its answer to the page
   without the counters' own flags (sx) */
async function done(db, out, x) {
  if (!out) return out;
  const { sx, ...res } = out;
  await Promise.all([cupAdd(db, out.match), statAdd(db, out.match, { ...(sx || {}), sw: !!x.sw, si: !!x.si })]);
  return res;
}
/* ── the staff portal's Par Pari page (docs/par-pari.md › Par Pari in the staff portal): every match adds to its UTC
   day's counters (ppDayStat), in one of eight shards so no one record is written by every match in the world. The
   first match counted notes when the counting began (ppStat/meta from); the matches before it are counted once, the
   first time an admin opens the page (ppHealth). A match counted here carries sc: 1. ── */
export const PP_STAT_SHARDS = 8;
let statBegun = false;
const incOf = o => {
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object') { const sub = incOf(v); if (Object.keys(sub).length) out[k] = sub; } else if (+v) out[k] = FieldValue.increment(+v);
  }
  return out;
};
async function statPut(db, t, c) {
  const day = ppDay(t);
  await db.doc(`ppStat/${day}-${Math.floor(Math.random() * PP_STAT_SHARDS)}`).set({ d: day, c: incOf(c) }, { merge: true }).catch(() => {});
}
async function statAdd(db, m, x) {
  if (!m || !Number.isFinite(+m.t)) return;
  await statPut(db, m.t, ppDayStat(m, x));
  if (!statBegun) { statBegun = true; await db.doc('ppStat/meta').create({ from: +m.t }).catch(() => {}); }
}
/* the Regional Cup (docs/par-pari.md › The Regional Cup): a match between two nations of different regions counts for
   both, and the winner's region takes the point; added after the match, outside its transaction, to one of eight
   shards of the week so no one record is written by every match in the world */
export const PP_CUP_SHARDS = 8;
async function cupAdd(db, m) {
  if (!m || m.npc || !m.A || !m.B || !m.A.rg || !m.B.rg || m.A.rg === m.B.rg) return;
  const inc = v => FieldValue.increment(v), x = m.th && m.th === ppCupTheme(m.w) ? PP.CUP_X : 1;
  await db.doc(`ppCup/${m.w}-${Math.floor(Math.random() * PP_CUP_SHARDS)}`).set({ w: m.w,
    r: { [m.A.rg]: { p: inc(x), w: inc(m.win === 'a' ? x : 0) }, [m.B.rg]: { p: inc(x), w: inc(m.win === 'b' ? x : 0) } } }, { merge: true }).catch(() => {});
}

/* another nation as a match reads it, in the match's transaction: {Fs, Hs: its ladder and hand records, n: its save, rg, nm}, or
   null for one that is gone, moderated or in a closed region, or that ok (asked first) turns away */
async function foeIn(tx, db, foe, ok = null) {
  const [Fs, Hs, Ns, ban, mod] = await tx.getAll(db.doc('ppLadder/' + foe), db.doc('ppHand/' + foe), db.doc('nations/' + foe), db.doc('bans/' + foe), db.doc('mod/' + foe));
  if (!Ns.exists || ban.exists || ok && !ok({ Fs, Hs })) return null;
  if (mod.exists && (mod.get('hidden') || (mod.get('removed') && Ns.createTime.toMillis() <= mod.get('removed')))) return null;
  const n = nationJSON(Ns), rg = n.reg || Ns.get('reg') || '';
  if (!realRegion(rg) || regionClosed(await tx.get(db.doc('regionStatus/' + rg)), rg)) return null;
  return { Fs, Hs, n, rg, nm: line(Ns.get('name') || n.name, 80) };
}
/* how a match came about, for its line in the chat: a challenge, a revenge, or neither */
const howOf = m => m.rv ? 'rv' : !!m.ch;

/* A friendly match (docs/par-pari.md › Friendly matches): against any player's nation, an ally, one met today or one of
   another group or region too, on the ladder or not, in any of the twelve themes. The defence and the Lot play as in a ranked match,
   and nothing is counted: no Seals, no match of the day, neither nation's record, no Cup, no line in the chat. The match
   is kept (ppMatch, fr: 1), so both see it in their lists. PP.FRIENDLY a UTC day. It shows the other nation's numbers,
   so it cannot be met in a ranked match for the rest of the day or the day after (ppMeetWhy 'friend'), and the nation turned over for the
   next match cannot be played first. */
async function ppFriendly(db, who, d) {
  const now = await ppClockNow(db), w = ppWeek(now), k = ppSeason(now), day = ppDay(now), flagsPut = [];
  if (w < 0) notOpen(now);
  const p = ppPicks(d.p), th = typeof d.th === 'string' && PP_STD.includes(d.th) ? d.th : '', foe = typeof d.foe === 'string' && /^[\w-]{1,128}$/.test(d.foe) ? d.foe : '';
  if (!p) refuse('pp_picks', 'Choose two of the theme’s cards.');
  if (!th) refuse('pp_theme', 'Choose one of the twelve themes for a friendly match.');
  const no = why => { throw new HttpsError('failed-precondition', PP_MEET_WHY[why][1], { code: 'pp_foe', why }); };
  if (!foe) no('off');
  if (foe === who.uid) no('self');
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const el = await eligibility(tx, who, { linked: false });
    oldEnough(el, now);
    const hRef = db.doc('ppHand/' + who.uid), [Ls, Hs] = await tx.getAll(db.doc('ppLadder/' + who.uid), hRef);
    const me = ppRoll(ladderOf(Ls), k), fm = friendsOf(Hs, now), rg = regOf(el);
    if (fm.length >= PP.FRIENDLY) refuse('pp_friendly', `You have played your ${PP.FRIENDLY} friendly matches of today. More come at 00:00 UTC.`);
    const dr = ppTickets(me, now) > 0 ? drawOf(Hs, day, ppToday(me, now).dn) : null;
    if (dr && dr.p[dr.i[dr.i.length - 1]].u === foe) no('next');
    const F = await foeIn(tx, db, foe);
    if (!F) no('off');
    const them = ppRoll(ladderOf(F.Fs), k), hand = ppThemeCards(th);
    const sa = await numsOf(db, el.n, who.uid, rg, now), sb = await numsOf(db, F.n, foe, F.rg, now);
    const r = ppResolve({ hand, pa: p, pb: favOf(F.Hs)[th] || ppAuto(hand, sb), sa, sb, rnd: Math.random });
    const fl = rcFlagOf(el.n), ffl = rcFlagOf(F.n), ref = db.collection('ppMatch').doc();
    const m = { w, t: now, th, pl: [who.uid, foe], A: sideOf(k, who.uid, el.saved.get('name') || el.n.name, rg, rcFlagKey(fl), me.s, { d: 0, L: me }, false, cdOf(me)),
      B: sideOf(k, foe, F.nm, F.rg, rcFlagKey(ffl), them.s, { d: 0, L: them }, false, cdOf(them)), c: r.c, sa: r.sa, sb: r.sb, win: r.win, fr: 1 };
    tx.set(ref, m);
    tx.set(hRef, { fm: ppFriendsPut(fmOf(Hs), foe, now) }, { merge: true });
    for (const f of [fl, ffl]) rcFlagPut(tx, db, f, flagsPut);
    return { match: { id: ref.id, ...m }, fr: PP.FRIENDLY - fm.length - 1 };
  });
  rcFlagSeen(flagsPut);
  await statPut(db, now, { fr: 1 });
  return out;
}

/* One match, in one transaction: the player's own record and nation, the opponent's (a nation's, or a computer nation's
   stats), the theme (th, one of the four offered; none: the first of them) and its cards, the result, both records,
   the match and its line in the Par Pari chat. Null when the opponent may no longer be met (another match took its
   last defence of the day, it was moderated, its region closed …): the caller tries the next one. fm: the nations met
   in a friendly match today or yesterday; ch: a challenge; rv: a revenge, {id, m: the match lost}. */
async function match(db, who, { now, w, p, th = '', foe = '', npc = null, fm = [], ch = false, rv = null }) {
  const k = ppSeason(now), day = ppDay(now), flagsPut = [], rise = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = rise.length = 0;
    const el = await eligibility(tx, who, { linked: false });
    oldEnough(el, now);
    const meRef = db.doc('ppLadder/' + who.uid), [Ls, As] = await tx.getAll(meRef, db.doc('allyOf/' + who.uid));
    const Lraw = ladderOf(Ls), L0 = ppRoll(Lraw, k), al = aidOf(As), me = { ...L0, u: who.uid, al, fm };
    me.g = ppGroupOf(me).g;
    if (ppTickets(me, now) <= 0) refuse('pp_tickets', `You have no Par Pari matches left just now. ${ppMoreText(0, now)}.`);
    /* the day's one revenge, taken once however fast it is pressed */
    const no = rv ? ppRevengeWhy(L0, rv.id, rv.m, who.uid, now) : '';
    if (no) noRevenge(no);
    /* the theme: one of the four offered for this attack */
    const rg = regOf(el), offer = ppOffer({ uid: who.uid, day, n: ppToday(me, now).dn, last: me.lt, rg }), T = th ? offer.find(o => o.k === th) : offer[0];
    if (!T) refuse('pp_theme', 'That theme is no longer offered: choose one of the themes offered for your next match.');
    const hand = ppThemeCards(T.k);
    /* the opponent */
    let B, bs, bn, brg, bfk = '', pb, fRef = null, F0 = null, Fraw = null;
    if (foe) {
      fRef = db.doc('ppLadder/' + foe);
      const F = await foeIn(tx, db, foe, X => X.Fs.exists && ppCanMeet(me, { ...asOf(ladderOf(X.Fs), k), u: foe }, now, !!rv));
      if (!F) return null;
      const { n } = F;
      Fraw = ladderOf(F.Fs); F0 = ppRoll(Fraw, k); brg = F.rg; bn = F.nm;
      bs = await numsOf(db, n, foe, brg, now); bfk = rcFlagKey(rcFlagOf(n)) || (typeof Fraw.fk === 'string' ? Fraw.fk : '');
      pb = favOf(F.Hs)[T.k] || ppAuto(hand, bs);
    } else {
      /* a tougher one is better on a Middle card by standing nearer the middle (ppNpcStats) */
      bs = await numsOf(db, { s: npc.s0 && hand.some(id => ppCard(id).mid) ? ppNpcStats(npc.id, npc.s0, hand) : npc.s, npc: 1 }, npc.id, npc.rg, now); bn = npc.nm; brg = npc.rg; pb = ppAuto(hand, bs);
    }
    /* the match */
    const sa = await numsOf(db, el.n, who.uid, rg, now);
    const r = ppResolve({ hand, pa: p, pb, sa, sb: bs, rnd: Math.random });
    const resA = r.win === 'a' ? 'w' : r.win === 'b' ? 'l' : 'd', resB = { w: 'l', l: 'w', d: 'd' }[resA];
    const fB = F0 ? ppRecord(F0) : null, oppS = fB ? fB.s : me.s, CH = ch && foe ? ppChallenge(me.s, oppS) : null;
    const fl = rcFlagOf(el.n), fk = rcFlagKey(fl), nm = line(el.saved.get('name') || el.n.name, 80);
    const xa = ppSettle(L0, { role: 'a', res: resA, opp: oppS, npc: !foe, ch: !!(ch && foe), rv: rv ? rv.id : '', foe: foe || npc.id, fnm: bn, c: r.c, th: T.k, org: brg, now });
    const xb = fB ? ppSettle(F0, { role: 'b', res: resB, opp: me.s, foe: who.uid, fnm: nm, c: r.c, th: T.k, org: rg, now }) : null;
    /* the records */
    const A = sideOf(k, who.uid, nm, rg, fk, me.s, { ...xa, rn: resA === 'w' ? xa.L.st : 0 }, false, cdOf(xa.L));
    const Bside = sideOf(k, foe || npc.id, bn, brg, bfk, oppS, xb || { d: 0 }, !foe, xb ? cdOf(xb.L) : null);
    const ref = db.collection('ppMatch').doc(), m = { w, t: now, th: T.k, pl: foe ? [who.uid, foe] : [who.uid], A, B: Bside, c: r.c, sa: r.sa, sb: r.sb, win: r.win, ...(foe ? {} : { npc: 1 }), ...(CH ? { ch: 1, ...(CH.b ? { cb: CH.b } : {}), ...(CH.x < 1 ? { cx: CH.x } : {}) } : {}), ...(rv ? { rv: 1 } : {}), sc: 1 };
    tx.set(meRef, { ...xa.L, nm, rg, g: ppGroupOf(xa.L).g, al, ...(who.registered ? { gu: 0 } : { gu: 1 }), ...(fk ? { fk } : {}), k: Math.random(), ss: k, sn: +Lraw.sn || 0,
      ...snapOf(sa, day), tk: ppThemeTk(xa.L.tq, ppWeek(now)) });
    if (xb) tx.set(fRef, { ...xb.L, g: ppGroupOf(xb.L).g, ...snapOf(bs, day), tk: ppThemeTk(xb.L.tq, ppWeek(now)) }, { merge: true });
    tx.set(ref, m);
    if (rankUp(ppRecord(Lraw), xa.L)) rise.push(who.uid);
    if (xb && rankUp(ppRecord(Fraw), xb.L)) rise.push(foe);
    rcFlagPut(tx, db, fl, flagsPut);
    const ln = { A: { u: A.u, nm: A.nm, rg: A.rg, ...(A.fk ? { fk: A.fk } : {}), g: A.g, gn: A.gn, d: A.d, ...(A.up ? { up: 1 } : {}), ...(A.cd ? { cd: A.cd } : {}), ...(A.v ? { v: 1 } : {}), ...(A.pf ? { pf: 1 } : {}), ...(A.oc ? { oc: 1 } : {}), ...(A.cg ? { cg: A.cg } : {}) },
      B: { u: Bside.u, nm: Bside.nm, rg: Bside.rg, ...(Bside.fk ? { fk: Bside.fk } : {}), g: Bside.g, gn: Bside.gn, d: Bside.d, ...(Bside.up ? { up: 1 } : {}), ...(Bside.npc ? { npc: 1 } : {}), ...(Bside.cd ? { cd: Bside.cd } : {}), ...(Bside.v ? { v: 1 } : {}), ...(Bside.pf ? { pf: 1 } : {}), ...(Bside.oc ? { oc: 1 } : {}), ...(Bside.cg ? { cg: Bside.cg } : {}) } };
    tx.set(db.doc('rchat/pp/chat/' + ppLineId(ref.id)), { a: 'parpari', nm: 'Par Pari', x: ppLineText(A, Bside, r.sa, r.sb, r.win, T.k, howOf(m)), t: now,
      exp: Timestamp.fromMillis(now + RC_KEEP), st: 'admin', tm: true, sys: 'pp', m: ref.id, w, th: T.k, ...ln, ...(m.ch ? { ch: 1 } : {}), ...(m.rv ? { rvg: 1 } : {}), c: r.c.map(x => ({ c: x.c, w: x.w })), sc: [r.sa, r.sb], win: r.win });
    for (const o of ppShouts({ A, B: Bside })) tx.set(db.doc('rchat/pp/chat/' + shoutId(o.k + o.side, ref.id)), shoutLine(o, now + 1, ref.id)); // just after the match's own line
    /* and the four themes of the next attack, which the page shows once the match is played */
    const x0 = ppToday(L0, now), att = R => R.xa[0] + R.xa[1] + R.xa[2];
    return { match: { id: ref.id, ...m }, me: mineOf(xa.L, now), offer: ppOffer({ uid: who.uid, day, n: ppToday(xa.L, now).dn, last: T.k, rg }),
      sx: { p1: x0.dn === 0, nw: att(x0) === 0, cap: ppToday(xa.L, now).dn === PP.TICKETS } };
  });
  if (out) { rcFlagSeen(flagsPut); await clubUps(db, rise, now, who.uid, out.me); }
  return out;
}

/* ── the Club's reward at a rank-up (docs/par-pari.md › Club rewards at every rank-up): a rank reached by a member of
   The Chancery Club, or by one with the season's pass, opens its Club reward at once. Done after the match, in a transaction of its own, for a rank-up is rare
   and the match need not read the Shop: the account's own Shop record says when it was a member (cr, settle in
   functions/shop.js), and the ranks opened go on it (prc), on the ladder record (rc) and into the finery. What fails here is
   put right the next time the game asks for the Shop's status (clubBehind), or its ladder is settled ── */
const rankUp = (a, b) => b.rr.some((v, i) => v > a.rr[i]);
async function clubUp(db, uid, now) {
  const shopRef = db.doc('shop/' + uid), member = await shopRef.get();
  const runs = d => clubRuns(d.get('cr'), d.get('pass'));
  if (!member.exists || !runs(member).length) return null;
  return db.runTransaction(async tx => {
    const [shop, s] = await tx.getAll(shopRef, db.doc('ppLadder/' + uid));
    if (!shop.exists || !s.exists) return null;
    const R = ppRecord(ladderOf(s)), had = ppRungs(shop.get('prc')).map((v, i) => Math.max(v, R.rc[i])), rc = ppClubRise(R.rr, had, runs(shop), now);
    if (!ppClubOld(shop.get('prc')) && rc.every((v, i) => v === R.rc[i]) && rc.every((v, i) => v === ppRungs(shop.get('prc'))[i])) return rc;
    tx.update(shopRef, { prc: rc });
    tx.update(s.ref, { rc });
    tx.set(db.doc('finery/' + uid), { c: FieldValue.arrayUnion(...ppClubIds(rc)), reg: shop.get('reg') || '' }, { merge: true });
    return rc;
  });
}
async function clubUps(db, uids, now, mine, me) {
  await Promise.all(uids.map(async uid => {
    try { const rc = await clubUp(db, uid, now); if (rc && uid === mine && me) me.ck = rc; } catch (e) { console.error('par pari club', e.message); }
  }));
}

/* ── shout-outs (docs/par-pari.md › Shout-outs): a promotion to PP.SHOUT_G (Vellum) or above, told in the Par Pari chat.
   Computer nations are never told. Until 24 December 2026 they were told in the nation's region's chat; the owner had
   every line of Par Pari's moved to its own chat. (An upset was told too, until 23 December 2026.) ── */
export function ppShouts({ A, B }) {
  const out = [];
  for (const [S, side] of [[A, 'a'], [B, 'b']]) {
    if (!S || S.npc || !S.up || S.g < PP.SHOUT_G) continue;
    out.push({ k: 'up', side, u: S.u, x: `${S.nm} (${ppRegName(S.rg)}) moved up to ${PP_GROUP_NAME[PP_GROUPS[S.g]]}.` });
  }
  return out;
}
/* each region's best of a season (rg: {region: its row in the Hall}), the most Seals first, PP_BESTS to a line: a line of
   the chat shows 300 characters, and a line for every region would fill it. How many go to a line is fixed, so a name
   that leaves (ppForget) changes only the line it is in. */
export const PP_BESTS = 5;
const seasonName = kk => kk ? `Season ${roman(kk)}` : 'the preseason';
export function ppBestLines(kk, rg) {
  const rs = Object.entries(rg || {}).filter(([, r]) => r).sort(([a, x], [b, y]) => y.s - x.s || (a < b ? -1 : 1)), out = [];
  const nm = r => { const c = [...String(r.nm || 'A nation')]; return c.length > 24 ? c.slice(0, 23).join('').trimEnd() + '…' : c.join(''); };
  for (let i = 0; i < rs.length; i += PP_BESTS) out.push({ id: shoutId('best', kk + String.fromCharCode(97 + i / PP_BESTS)),
    x: `Each region’s best in ${seasonName(kk)}: ${rs.slice(i, i + PP_BESTS).map(([reg, r]) => `${nm(r)} (${ppRegName(reg)}, ${r.s})`).join(' · ')}` });
  return out;
}
const shoutId = (k, id) => ('pps' + k + String(id)).replace(/[^A-Za-z0-9]/g, '').slice(0, 20).padEnd(20, '0');
const shoutLine = (o, now, m) => ({ a: 'parpari', nm: 'Par Pari', x: o.x, t: now, exp: Timestamp.fromMillis(now + RC_KEEP), st: 'admin', tm: true, sys: 'pps', k: o.k,
  ...(o.u ? { u: o.u } : {}), ...(m ? { m } : {}) });

/* ── the boards, the Regional Cup and the Hall of Champions (docs/par-pari.md › Boards), on homeLive's five-minute tick:
   the world's and the groups' boards every run; the regions', the theme of the day's cards and the themes' every
   quarter of an hour (and when the day turns); the Cup's
   week every run, and its winner once the week has turned; a season's champions once it has ended. The boards are
   records of their own, so a player opening them reads one document, not the ladder. regions: the open regions. ── */
const BOARD_EVERY = 14 * 60000;
export async function ppBoardTick(db, { now: now0 = 0, regions = null } = {}) {
  await lapisCarry(db);
  const now = now0 || await ppClockNow(db), w0 = ppWeek(now), out = {};
  if (w0 < 0) return out;
  const w = w0, k = ppSeason(now), col = db.collection('ppLadder'), metaRef = db.doc('ppBoard/meta');
  const M = (await metaRef.get()).data() || {}, meta = {};
  const regs = regions || DATA.regions.filter(r => !r.soon).map(r => r.id);
  const rows = async (q, n, map = x => rowOf(ladderOf(x), x.id)) => (await q.limit(n).get()).docs.map(map).filter(r => r.w + r.l + r.d > 0);
  /* the world and each group: this season's records, the most Seals first */
  const season = col.where('ss', '==', k);
  const world = await rows(season.orderBy('s', 'desc'), PP.BOARD);
  const groups = await Promise.all(PP_GROUPS.map((_, g) => rows(season.where('g', '==', g).orderBy('s', 'desc'), PP.BOARD_G)));
  const b = db.batch();
  b.set(db.doc('ppBoard/world'), { k, w, t: now, rows: world });
  b.set(db.doc('ppBoard/groups'), { k, w, t: now, g: Object.fromEntries(groups.map((r, g) => [String(g), r])) });
  out.world = world.length;
  /* the regions, the theme of the day's cards and the themes, every quarter of an hour (or when the day, the week or
     the season has turned) */
  const day = ppDay(now);
  if (!(now - (+M.rt || 0) < BOARD_EVERY) || +M.rk !== k || +M.rw !== w || +M.rd !== day) {
    const per = await Promise.all(regs.map(rg => rows(season.where('rg', '==', rg).orderBy('s', 'desc'), PP.BOARD_R)));
    regs.forEach((rg, i) => b.set(db.doc('ppBoard/r-' + rg), { k, w, t: now, rg, rows: per[i] }));
    /* each card of the theme of the day: the group's best numbers this season (the highest on a Most card, the lowest
       on a Least, the nearest the middle on either side of it on a Middle one); h is the number */
    const th = ppDayTheme(day), hand = ppThemeCards(th);
    for (let g = 0; g < PP_GROUPS.length; g++) {
      const cards = await Promise.all(hand.map(id => { const c = ppCard(id), f = 'v.' + c.s;
        if (c.mid) return ppNearest50(season.where('g', '==', g), f, c.s);
        return season.where('g', '==', g).orderBy(f, c.up ? 'desc' : 'asc').limit(PP.BOARD_C).get()
          .then(qs => qs.docs.map(x => ({ ...rowOf(ladderOf(x), x.id), h: Math.round((+(x.get('v') || {})[c.s] || 0) * 10) / 10 })), () => []); }));
      b.set(db.doc('ppBoard/c-' + g), { w, d: day, th, t: now, g, hand, cards: Object.fromEntries(cards.map((r, i) => [String(i), r])) });
    }
    /* each theme: the most wins in it this week (tk: week * 1000 + wins), with the week's results there (tq) */
    const per2 = await Promise.all(PP_THEMES.map(t => { const f = 'tk.' + t.k;
      return col.where(f, '>', w * 1000).orderBy(f, 'desc').limit(PP.BOARD_T).get()
        .then(qs => qs.docs.map(x => { const q = (x.get('tq') || {})[t.k] || []; return { ...rowOf(ladderOf(x), x.id), tw: [1, 2, 3].map(i => Math.max(0, Math.floor(+q[i] || 0))) }; }), () => []); }));
    b.set(db.doc('ppBoard/themes'), { w, t: now, cup: ppCupTheme(w), th: Object.fromEntries(PP_THEMES.map((t, i) => [t.k, per2[i]])) });
    /* the most average nations in the world, this season's (docs/par-pari.md › The most average nation) */
    b.set(db.doc('ppBoard/avg'), { k, w, t: now, rows: await rows(season.orderBy('av', 'desc'), PP.BOARD_A, x => ({ ...rowOf(ladderOf(x), x.id), av: +x.get('av') || 0 })).catch(() => []) });
    b.set(db.doc('ppBoard/records'), { t: now, ...await ppRecords(col) });
    Object.assign(meta, { rt: now, rk: k, rw: w, rd: day });
    out.regions = regs.length;
  }
  /* the Regional Cup: this week's table, from its shards */
  const cupOf = async wk => { const r = {}; for (const s of (await db.collection('ppCup').where('w', '==', wk).get()).docs) for (const [rg, v] of Object.entries(s.get('r') || {})) { const o = r[rg] || (r[rg] = { p: 0, w: 0 }); o.p += +v.p || 0; o.w += +v.w || 0; } return ppCupTable(r); };
  const cup = await cupOf(w), last = Math.floor(+M.cd);
  const cupDoc = { w, t: now, th: ppCupTheme(w), rows: cup };
  /* the week before, once: its winner, kept in the Hall and told in the Par Pari chat */
  if (w > 0 && !(Number.isFinite(last) && last >= w - 1)) {
    const prev = await cupOf(w - 1), win = prev.find(x => x.q) || null;
    if (win) {
      const hall = db.doc('ppHall/cups'), list = ((await hall.get()).get('list') || []).filter(x => x && x.w !== w - 1);
      b.set(hall, { list: [{ w: w - 1, rg: win.rg, p: win.p, ww: win.w }, ...list].slice(0, 52) });
      const x = `${ppRegName(win.rg)} won Par Pari’s Regional Cup for the week of ${new Date(ppWeekStart(w - 1)).toUTCString().slice(5, 16)}: ${win.w} of its ${win.p} matches against other regions won.`;
      b.set(db.doc('rchat/pp/chat/' + shoutId('cup', `${w - 1}pp`)), shoutLine({ k: 'cup', x }, now));
      out.cup = win.rg;
    }
    cupDoc.last = { w: w - 1, rows: prev.slice(0, 12) };
    meta.cd = w - 1;
  } else if (M.cl) cupDoc.last = M.cl;
  if (cupDoc.last) meta.cl = cupDoc.last;
  b.set(db.doc('ppBoard/cup'), cupDoc);
  /* a season ended (the preseason too, at Season I): its champions in the Hall, told in the Par Pari chat */
  if (k > 0 && !(Number.isFinite(+M.hd) && M.hd != null && +M.hd >= k - 1)) {
    const kk = k - 1;
    const best = async q2 => {
      const a = await rows(q2.ss.orderBy('s', 'desc'), PP.HALL * 3);
      const b2 = await rows(q2.ls.orderBy('ls.s', 'desc'), PP.HALL * 3, x => { const t = ladderOf(x), ls = t.ls || {}; return rowOf({ ...t, s: ls.s, ss: ls.k, w: ls.w, l: ls.l, d: ls.d }, x.id); });
      const seen = new Set();
      return [...a, ...b2].sort((x, y) => y.s - x.s).filter(r => !seen.has(r.u) && seen.add(r.u));
    };
    const all = await best({ ss: col.where('ss', '==', kk), ls: col.where('ls.k', '==', kk) });
    /* the awards of the Porphyry ladder (ppAward): the place goes on each winner's own record (aw), from which its game
       adds the goods, the iron and the timber; the Shop's part, the free pack and the Club days, is given below */
    const won = ppAwardPlaces(all, kk), at = new Map(won.map(r => [r.u, r.p]));
    for (const r of won) b.update(db.doc('ppLadder/' + r.u), new FieldPath('aw', String(kk)), r.p);
    const shopFor = won.filter(r => { const a = ppAward(r.p); return a.pack || a.club; });
    if (shopFor.length) meta.aq = { k: kk, l: shopFor };
    out.awards = won.length;
    const top = all.slice(0, PP.HALL).map(r => at.has(r.u) ? { ...r, aw: at.get(r.u) } : r);
    const champ = {};
    for (const rg of regs) { const r = (await best({ ss: col.where('ss', '==', kk).where('rg', '==', rg), ls: col.where('ls.k', '==', kk).where('rg', '==', rg) }))[0]; if (r) champ[rg] = r; }
    const us = [...new Set([...top.map(r => r.u), ...Object.values(champ).map(r => r.u)])];
    b.set(db.doc('ppHall/s' + kk), { k: kk, t: now, top, rg: champ, us });
    const sn = seasonName(kk);
    if (top[0]) b.set(db.doc('rchat/pp/chat/' + shoutId('champ', `${kk}pp`)), shoutLine({ k: 'champ', u: top[0].u, x: `${sn[0].toUpperCase() + sn.slice(1)} of Par Pari has ended. Its champion is ${top[0].nm} (${ppRegName(top[0].rg)}), with ${top[0].s} Seals.` }, now));
    ppBestLines(kk, champ).forEach((o, i) => b.set(db.doc('rchat/pp/chat/' + o.id), shoutLine({ k: 'champ', x: o.x }, now + 1 + i)));
    meta.hd = kk;
    out.hall = kk;
  }
  b.set(metaRef, { ...meta, t: now }, { merge: true });
  await b.commit();
  const due = meta.aq || M.aq;
  if (due && Array.isArray(due.l) && due.l.length) out.shop = await ppAwardShop(metaRef, due, now);
  return out;
}
/* the Shop's part of a season's awards (ppBoard/meta.aq {k: the season, l: [{u, p}] still to give}): the first place's free
   pack and the second's Club days, each kept under the season's key, so giving one twice gives nothing more. One that fails
   (the Shop's settling, say) stops no other, and is tried again at the next run. */
async function ppAwardShop(metaRef, due, now) {
  const { grantPrizeDays, grantPrizePack } = await import('./shop.js'), left = [];
  for (const r of due.l) {
    const a = ppAward(r.p) || {}, key = 'pp-' + due.k;
    try { if (a.pack) await grantPrizePack(r.u, key, now); if (a.club) await grantPrizeDays(r.u, key, now, a.club); }
    catch (err) { left.push(r); console.error('par pari: award', due.k, r.u, err && err.message); }
  }
  await metaRef.set({ aq: left.length ? { k: due.k, l: left } : FieldValue.delete() }, { merge: true });
  return due.l.length - left.length;
}
/* a Middle card's board: the group's nations nearest the middle, from both sides of it, each side read by its own index;
   nearest first, a level pair as the ladder has them */
async function ppNearest50(group, f, st) {
  const read = q => q.limit(PP.BOARD_C).get().then(qs => qs.docs.map(x => ({ ...rowOf(ladderOf(x), x.id), h: Math.round((+(x.get('v') || {})[st] || 0) * 10) / 10 })), () => []);
  const [up, down] = await Promise.all([read(group.where(f, '>=', PP.MIDDLE).orderBy(f, 'asc')), read(group.where(f, '<', PP.MIDDLE).orderBy(f, 'desc'))]);
  return [...up, ...down].sort((a, b) => ppOff(a.h) - ppOff(b.h) || b.s - a.s).slice(0, PP.BOARD_C);
}
/* the records (docs/par-pari.md › Records): of every nation on the ladder, for good, the longest runs of wins (bs), the
   most attacks won in a UTC day (bd) and the biggest upsets (bu), PP.REC of each from PP.REC_MIN; r is the record, dy
   the UTC day it was set, fo the nation beaten in an upset */
export async function ppRecords(col) {
  const top = async (f, min, more) => (await col.orderBy(f, 'desc').limit(PP.REC * 2).get().catch(() => ({ docs: [] }))).docs
    .map(x => { const t = ladderOf(x); return { ...rowOf(t, x.id), r: Math.max(0, Math.floor(+t[f] || 0)), ...more(t) }; }).filter(r => r.r >= min).slice(0, PP.REC);
  const day = v => Number.isFinite(+v) && +v > 0 ? { dy: Math.floor(+v) } : {};
  const [run, best, upset] = await Promise.all([
    top('bs', PP.REC_MIN.run, t => day(t.bsd)),
    top('bd', PP.REC_MIN.day, t => day(t.bdd)),
    top('bu', PP.REC_MIN.upset, t => { const x = t.bux && typeof t.bux === 'object' ? t.bux : {}; return { fo: line(x.n, 80) || 'A nation', ...day(+x.t > 0 ? ppDay(+x.t) : 0) }; })]);
  return { run, day: best, upset };
}
function roman(k) { let n = Math.max(0, Math.floor(k) || 0), o = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { o += r; n -= v; } return o; }

/* a closed account, or a nation an admin removes: its place on the ladder and its defence hand go, and its name leaves
   the matches it played and their lines in the Par Pari chat, the Hall of Champions and the other nations' records of
   the nations they met, and the upsets other nations keep of it (bux); the shout-outs about it (its promotions, a champion's) are
   removed from the Par Pari chat, those told in the regions' chats until 24 December 2026 too, and its name leaves the
   lines of each region's best (the boards forget it at their next run) */
export async function ppForget(db, uid) {
  await db.doc('ppLadder/' + uid).delete().catch(() => {});
  await db.doc('ppHand/' + uid).delete().catch(() => {});
  const halls = await db.collection('ppHall').where('us', 'array-contains', uid).limit(50).get().catch(() => ({ docs: [] }));
  for (const h of halls.docs) {
    const blank = r => r && r.u === uid ? { ...r, u: '', nm: 'A former nation', fk: '' } : r, rg = h.get('rg') || {};
    const rg2 = Object.fromEntries(Object.entries(rg).map(([k, r]) => [k, blank(r)]));
    await h.ref.set({ top: (h.get('top') || []).map(blank), rg: rg2, us: (h.get('us') || []).filter(x => x !== uid) }, { merge: true }).catch(() => {});
    const kk = h.get('k');
    if (Number.isFinite(kk)) {
      const was = ppBestLines(kk, rg);
      await Promise.all(ppBestLines(kk, rg2).filter((o, i) => o.x !== was[i].x).map(o => db.doc('rchat/pp/chat/' + o.id).update({ x: o.x }).catch(() => {})));
    }
  }
  const told = await db.collection('rchat/pp/chat').where('u', '==', uid).limit(500).get().catch(() => ({ docs: [] }));
  await Promise.all(told.docs.filter(x => x.get('sys') === 'pps').map(x => x.ref.delete().catch(() => {})));
  const beat = await db.collection('ppLadder').where('bux.u', '==', uid).limit(500).get().catch(() => ({ docs: [] }));
  for (const x of beat.docs) await x.ref.update({ 'bux.u': '', 'bux.n': 'A former nation' }).catch(() => {});
  const met = await db.collection('ppLadder').where(new FieldPath('nb', uid, 't'), '>', 0).limit(500).get().catch(() => ({ docs: [] }));
  for (const x of met.docs) await x.ref.update(new FieldPath('nb', uid), FieldValue.delete()).catch(() => {});
  const ms = await db.collection('ppMatch').where('pl', 'array-contains', uid).limit(500).get().catch(() => ({ docs: [] }));
  for (const s of ms.docs) {
    const m = s.data(), side = m.A && m.A.u === uid ? 'A' : 'B', blank = { [side]: { ...m[side], u: '', nm: 'A former nation', fk: '' } };
    await s.ref.set({ ...blank, pl: (m.pl || []).filter(x => x !== uid) }, { merge: true }).catch(() => {});
    const A = side === 'A' ? blank.A : m.A, B = side === 'B' ? blank.B : m.B;
    await db.doc('rchat/pp/chat/' + ppLineId(s.id)).update({ [side + '.nm']: 'A former nation', [side + '.u']: '', [side + '.fk']: '', x: ppLineText(A, B, m.sa, m.sb, m.win, m.th, howOf(m)) }).catch(() => {});
    /* what the regions' chats were told until 24 December 2026 (their lines last 30 days) */
    const own = m[side] && m[side].rg, rgs = [...new Set([m.A && m.A.rg, m.B && m.B.rg].filter(Boolean))];
    const gone = [...(own ? ['rchat/' + own + '/chat/' + shoutId('up' + side.toLowerCase(), s.id)] : []), ...rgs.flatMap(rg => ['w', 'l'].map(x => `rchat/${rg}/chat/` + shoutId('upset' + x, s.id)))];
    await Promise.all(gone.map(x => db.doc(x).delete().catch(() => {})));
  }
}

/* ── the staff portal's Par Pari page (admin op ppHealth; docs/par-pari.md › Par Pari in the staff portal): the last
   PP_HEALTH_DAYS UTC days' counters, the season's nations in each group with their average Seals, and how many nations
   have a ladder record. The first time it is asked (ppStat/meta has no bf), the matches played before the counters
   began are counted once, from ppMatch (ppBackfill). now: a test's own clock (the admin op passes none). ── */
export const PP_HEALTH_DAYS = 14;
export async function ppHealth(db, { now: now0 = 0 } = {}) {
  await lapisCarry(db);
  const now = now0 || await ppClockNow(db), day = ppDay(now), k = ppSeason(now), metaRef = db.doc('ppStat/meta');
  let M = (await metaRef.get()).data();
  /* nothing counted yet: the counting begins now (a match after this carries sc and is counted as it is played) */
  if (!M) { await metaRef.create({ from: now }).catch(() => {}); M = (await metaRef.get()).data() || { from: now }; }
  const bf = M.bf || await ppBackfill(db, M, now);
  const qs = await db.collection('ppStat').where('d', '>', day - PP_HEALTH_DAYS).get();
  const per = {};
  for (const s of qs.docs) { const d = Math.floor(+s.get('d')); if (Number.isFinite(d)) per[d] = ppStatAdd(per[d] || {}, s.get('c') || {}); }
  const days = [];
  for (let d = day; d > day - PP_HEALTH_DAYS && d >= ppDay(PP.START); d--) { const { gk, ...c } = per[d] || {}; days.push({ d, c: { ...c, ...(gk || c.g ? { g: ppStatGroups(per[d]) } : {}) } }); }
  const col = db.collection('ppLadder'), season = col.where('ss', '==', k), cnt = q => q.count().get().then(a => a.data().count, () => null);
  const groups = await Promise.all(PP_GROUPS.map((_, g) => season.where('g', '==', g).aggregate({ n: AggregateField.count(), s: AggregateField.average('s') }).get()
    .then(a => ({ g, n: a.data().n, s: Math.round(+a.data().s || 0) }), () => ({ g, n: null, s: null }))));
  const [all, inSeason] = await Promise.all([cnt(col), cnt(season)]);
  return { now, day, k, from: +M.from || 0, bf, days, groups, nations: { all, season: inSeason }, tickets: PP.TICKETS, most: PP.TICKETS + PP.TOPUP, attacks: PP.ATTACKS,
    /* what the page names: the groups, the themes, the Seals a group takes this season and where its top group begins */
    names: { g: PP_GROUPS.map(x => PP_GROUP_NAME[x]), th: Object.fromEntries(PP_THEMES.map(t => [t.k, t.n])) }, gs: ppGroupSeals(k), top: PP_TOP * ppGroupSeals(k) };
}
/* The matches played before the counters began (they carry no sc), counted once into ppStat/{day}-bf; and every
   nation's best day and biggest upset from all the matches so far, which ppSettle keeps only from now on (bd, bdd,
   bu, bux; today's dw too). Read in time order, PP_BF_PAGE at a time, at most PP_BF_MAX; the first hour after the
   counting began is read as well, for a match an older build still played during the deploy. */
export const PP_BF_MAX = 60000, PP_BF_PAGE = 1000;
async function ppBackfill(db, M, now) {
  const end = (+M.from || now) + 3600000, per = {}, seen = new Set(), dayN = {}, wins = {}, ups = {}, today = ppDay(now);
  let n = 0, cur = null, more = false;
  for (;;) {
    let q = db.collection('ppMatch').where('t', '<', end).orderBy('t').limit(PP_BF_PAGE);
    if (cur) q = q.startAfter(cur);
    const qs = await q.get();
    for (const s of qs.docs) {
      const m = s.data(), A = m.A || {}, B = m.B || {}, day = ppDay(+m.t || 0), npc = !!(m.npc || B.npc);
      if (m.fr) continue; // a friendly match counts nowhere
      n++;
      if (A.u && m.win === 'a') { const kd = A.u + '|' + day; wins[kd] = (wins[kd] || 0) + 1; }
      if (!npc && m.win && A.u && B.u) {
        const [W, L] = m.win === 'a' ? [A, B] : [B, A], gap = Math.round((+L.s || 0) - (+W.s || 0));
        if (gap > 0 && !(ups[W.u] && ups[W.u].v >= gap)) ups[W.u] = { v: gap, u: L.u, n: line(L.nm, 80), t: +m.t || 0 };
      }
      if (m.sc) { if (A.u) seen.add(A.u); continue; }
      const kd = (A.u || '-') + '|' + day, c = dayN[kd] = (dayN[kd] || 0) + 1;
      per[day] = ppStatAdd(per[day] || {}, ppDayStat(m, { p1: !!A.u && c === 1, nw: !!A.u && !seen.has(A.u), cap: !!A.u && c === PP.TICKETS }));
      if (A.u) seen.add(A.u);
    }
    if (qs.size < PP_BF_PAGE) break;
    cur = qs.docs[qs.size - 1];
    if (n >= PP_BF_MAX) { more = true; break; }
  }
  const b = db.batch();
  for (const [d, c] of Object.entries(per)) b.set(db.doc(`ppStat/${d}-bf`), { d: +d, c, bf: 1 });
  await b.commit();
  /* the nations' bests: written only where they beat what the record holds */
  const best = {};
  for (const [kd, v] of Object.entries(wins)) { const [u, d] = kd.split('|'), o = best[u] || (best[u] = {}); if (!o.d || v > o.d.v) o.d = { v, d: +d }; if (+d === today) o.dw = v; }
  for (const [u, x] of Object.entries(ups)) (best[u] || (best[u] = {})).u = x;
  const us = Object.keys(best);
  for (let i = 0; i < us.length; i += 20) await Promise.all(us.slice(i, i + 20).map(u => db.runTransaction(async tx => {
    const ref = db.doc('ppLadder/' + u), L = await tx.get(ref);
    if (!L.exists) return;
    const R = ppRecord(ladderOf(L)), o = best[u], patch = {};
    if (o.d && o.d.v > R.bd) Object.assign(patch, { bd: o.d.v, bdd: o.d.d });
    if (o.dw && R.dd === today && o.dw > R.dw) patch.dw = o.dw;
    if (o.u && o.u.v > R.bu) Object.assign(patch, { bu: o.u.v, bux: { u: o.u.u, n: o.u.n, t: o.u.t } });
    if (Object.keys(patch).length) tx.update(ref, patch);
  }).catch(() => {})));
  const bf = { n, t: now, ...(more ? { more: 1 } : {}) };
  await db.doc('ppStat/meta').set({ bf }, { merge: true });
  return bf;
}

/* ── Lapis joins the ladder (docs/par-pari.md › Lapis joins the ladder): the records of the nations at 1,500 Seals or more, or
   that once reached Gold, carried over to the eight groups (ppLapisUp), so the matching, the ranking and the boards, which
   ask for a group or for Seals, find them where they belong. Once for each database, by the first Par Pari op, tick of the
   boards or look of the staff after the deploy, each record in a transaction of its own; one already carried over (gv) is left as it is, so two servers at it at
   once do no harm. The op waits for it. One that fails is read as it should be all the same (ladderOf), and the next op
   tries again ── */
const lapisDone = perDb(() => ({ ok: false, run: null }));
export async function lapisCarry(db) {
  const c = lapisDone(db);
  if (c.ok) return;
  if (!c.run) c.run = (async () => {
    const mark = db.doc('ppStat/lapis');
    if (!(await mark.get()).exists) {
      const col = db.collection('ppLadder'), qs = await Promise.all([col.where('s', '>=', 1500).get(), col.where('top', '>=', 5).get()]);
      const refs = [...new Map(qs.flatMap(q => q.docs).filter(x => !x.get('gv')).map(x => [x.id, x.ref])).values()];
      for (let i = 0; i < refs.length; i += 20) await Promise.all(refs.slice(i, i + 20).map(ref => db.runTransaction(async tx => {
        const s = await tx.get(ref);
        if (!s.exists || s.get('gv')) return;
        const o = ppLapisUp(s.data());
        tx.update(ref, Object.fromEntries(['gv', 's', 'hi', 'g', 'top', 'c1', 'ls'].filter(k => k in o).map(k => [k, o[k]])));
      })));
      await mark.set({ t: Date.now(), n: refs.length });
    }
    c.ok = true;
  })().catch(e => { console.error('Par Pari: the ladder was not carried over to Lapis', e); }).finally(() => { c.run = null; });
  await c.run;
}

const OPS = { ppState, ppDefend, ppPlay, ppFriendly, ppLost, ppSeen, ppDesign, ppRank, ppFind, ppSwap, ppCash };
export const isParPariOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export async function parPariOp(db, who, d) { await lapisCarry(db); return OPS[d.op](db, who, d); }

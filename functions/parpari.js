import { HttpsError } from 'firebase-functions/v2/https';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';
import { eligibility, refuse, nationJSON, regionClosed } from './eligibility.js';
import { PP, PP_PLACE, PP_GROUPS, ppWeek, ppWeekStart, ppSeason, ppSeasonStart, ppSeasonEnd, ppRoll, ppCd, ppCdClean, ppCdCheck, PP_GROUP_NAME, ppHand, ppAuto, ppPicks, ppResolve, ppGroup, ppToNext, ppRecord, ppToday, ppTickets, ppSettle, ppCanMeet, ppLineId, ppStudioLv, PP_VICTOR } from './parpari-core.js';
import { RC_KEEP, rcFlagOf, rcFlagKey, rcFlagPut, rcFlagSeen } from './regionchat.js';
import { inFr } from './db.js';
import DATA from './civic-data.json' with { type: 'json' };

/* Par Pari (docs/par-pari.md): the ranked head-to-head of every region together, kept wholly here (civic ops pp*); the
   rules are functions/parpari-core.js. The server finds the opponent, reads both nations' saved stats and decides the
   match, so the page sends nothing but the two cards it picks.
     ppLadder/{uid}   signed-in players read: the nation's place on the world ladder (Seals, group, results, the day's
                      counts, its alliance for the matching, a random k for the matching; top, the highest group
                      it has reached, and cd, its Card Studio design, set by ppDesign)
     ppHand/{uid}     server only: the defence hand {w, p, t} the nation set for a week
     ppMatch/{id}     signed-in players read: a match {w, t, pl, A, B, c, sa, sb, win, npc?}
     rchat/pp/chat/…  the Par Pari chat: every ranked match is a line there (sys 'pp'), in the match's own transaction
   A nation is in the matching once it has played; a defence plays its defence hand for it, or its two strongest cards
   (ppAuto). Nobody in the group, or nobody who may be met: a computer nation of an open region stands in, at half the
   Seals. */
const line = (v, k) => String(v || '').slice(0, k);
const FR_REG = (DATA.hidden && DATA.hidden.id) || '';
const ALL_REGIONS = [...DATA.regions, ...(DATA.hidden ? [DATA.hidden] : [])];
const REG_NAME = new Map(ALL_REGIONS.map(r => [r.id, String(r.name || r.id)]));
export const ppRegName = reg => (REG_NAME.get(reg) || reg || 'a region').replace(/^The /, '');
/* the computer nations of the caller's world: those of the open regions, or the Forbidden Reach's own for its testers */
const NPC_REAL = DATA.regions.filter(r => !r.soon).flatMap(r => r.npcs.map(n => ({ id: n.id, nm: n.name, rg: r.id, s: n.s })));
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
const aidOf = s => s && s.exists && typeof s.get('a') === 'string' && /^[\w-]{1,128}$/.test(s.get('a')) ? s.get('a') : '';
const oldEnough = (el, now) => {
  const at = (el.born || 0) + PP.AGE;
  if (now < at) throw new HttpsError('failed-precondition', 'A nation may play Par Pari once it is a day old.', { code: 'nation_too_young', readyAt: at });
};
const notOpen = now => refuse('pp_closed', `Par Pari opens on ${new Date(PP.START).toUTCString().slice(0, 16)} at 00:00 UTC.`);
/* the player's own record as the page shows it (already carried into this season), with pl: the group it would start
   the next season in, ls: how the last season it played ended, c1: the highest group it stood in in Season I (its
   crates) and lv: its Card Studio level (ppStudioLv) */
function mineOf(L, now) {
  const R = ppToday(L, now), G = ppGroup(R.s);
  return { s: R.s, g: G.g, gn: G.name, w: R.w, l: R.l, d: R.d, st: R.st, sh: R.sh, hi: R.hi, tickets: ppTickets(R, now), toNext: ppToNext(R.s),
    pl: PP_GROUPS.indexOf(PP_PLACE[G.k]), ...(R.ls ? { ls: R.ls } : {}), top: R.top, c1: R.c1, lv: ppStudioLv(R), cd: ppCd(R.cd, ppStudioLv(R)) };
}
/* a side's design as a match and its chat line keep it: the pieces its nation has unlocked, the classic ones left out;
   and the Victor's laurel (v), for a nation that reached Porphyry in Season I */
const cdOf = R => ppCdClean(ppCd(R.cd, ppStudioLv(R)));
const vOf = R => ppStudioLv(R) === PP_VICTOR;
/* another nation's ladder record as the matching reads it in season k: carried into it, with its group then */
const asOf = (t, k) => { const R = ppRoll(t, k); return { ...t, ...R, g: ppGroup(R.s).g }; };
/* a match from one side's view, for the list */
function seenAs(id, m, uid, sn) {
  const a = m.A && m.A.u === uid, me = a ? m.A : m.B, them = a ? m.B : m.A, mine = a ? m.sa : m.sb, theirs = a ? m.sb : m.sa;
  const res = !m.win ? 'd' : (m.win === 'a') === a ? 'w' : 'l';
  return { id, t: m.t, role: a ? 'a' : 'b', them: { nm: them.nm || '', rg: them.rg || '', ...(them.fk ? { fk: them.fk } : {}), ...(them.npc ? { npc: 1 } : {}) },
    res, sc: [mine, theirs], d: me.d || 0, ...(me.up ? { up: 1 } : {}), seen: a || m.t <= sn };
}
/* the words of a result line, for a game that draws it as plain text */
export function ppLineText(A, B, sa, sb, win) {
  const who = S => `${S.nm || 'A nation'} (${ppRegName(S.rg)})`;
  if (!win) return `${who(A)} drew with ${who(B)} ${sa}–${sb} in Par Pari.`;
  const [W, L, ws, ls] = win === 'a' ? [A, B, sa, sb] : [B, A, sb, sa];
  return `${who(W)} beat ${who(L)} ${ws}–${ls} in Par Pari.`;
}
/* a side of a match as it is stored */
const sideOf = (u, nm, rg, fk, before, x, npc, cd) => {
  const G = ppGroup(before + x.d);
  return { u, nm: line(nm, 80), rg, ...(fk ? { fk } : {}), s: before, d: x.d, g: G.g, gn: G.name, ...(x.up ? { up: 1 } : {}), ...(npc ? { npc: 1 } : {}), ...(cd ? { cd } : {}),
    ...(x.L && vOf(x.L) ? { v: 1 } : {}) };
};

async function ppState(db, who) {
  const now = await ppClockNow(db), w0 = ppWeek(now), w = Math.max(0, w0), hand = ppHand(w);
  const el = await db.runTransaction(tx => eligibility(tx, who, { linked: false, hidden: true }));
  const [Ls, Hs, Ms] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('ppHand/' + who.uid).get(),
    db.collection('ppMatch').where('pl', 'array-contains', who.uid).orderBy('t', 'desc').limit(20).get()]);
  const k = ppSeason(now), L0 = Ls.exists ? Ls.data() : {}, sn = +L0.sn || 0, p = Hs.exists && Hs.get('w') === w ? ppPicks(Hs.get('p')) : null;
  const matches = Ms.docs.map(d => seenAs(d.id, d.data(), who.uid, sn)), L = ppRoll(L0, k);
  /* a new season places the nation again (written once), and opening the page keeps it in the matching (its last Par
     Pari), written at most once an hour */
  const turned = Ls.exists && ppRecord(L0).ss < k, stale = Ls.exists && now - (+L0.at || 0) > 3600000;
  if (turned || stale) await Ls.ref.set({ ...(turned ? { ...L, g: ppGroup(L.s).g } : {}), ...(stale ? { at: now } : {}) }, { merge: true });
  return { now, w: w0, open: w0 >= 0, start: PP.START, s1: PP.S1, season: k, ends: ppSeasonEnd(k), next: ppWeekStart(w0 + 1), hand,
    me: mineOf(L, now), def: p ? { p, auto: false } : { p: ppAuto(hand, el.n.s), auto: true },
    matches, unseen: matches.filter(m => !m.seen).length, reg: !!who.registered, readyAt: (el.born || 0) + PP.AGE };
}

async function ppDefend(db, who, d) {
  const now = await ppClockNow(db), w = Math.max(0, ppWeek(now)), p = ppPicks(d.p);
  if (!p) refuse('pp_picks', 'Choose two of the week’s cards.');
  await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    tx.set(db.doc('ppHand/' + who.uid), { w, p, t: now });
  });
  return { ok: true, def: { p, auto: false } };
}

/* the Card Studio: the nation's design, each piece one it has unlocked (the highest group it has reached) */
async function ppDesign(db, who, d) {
  const now = await ppClockNow(db), ref = db.doc('ppLadder/' + who.uid);
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const s = await tx.get(ref), R = ppRoll(s.exists ? s.data() : {}, ppSeason(now)), lv = ppStudioLv(R), why = ppCdCheck(d.cd, lv);
    if (why.code === 'pp_design') refuse('pp_design', 'That is not a piece of the Card Studio.');
    if (why.code === 'pp_locked') throw new HttpsError('failed-precondition', why.need === PP_VICTOR ? 'That piece is the Victor’s: it is won by reaching Porphyry in Season I.'
      : `That piece is unlocked by reaching ${PP_GROUP_NAME[PP_GROUPS[why.need]]}.`, { code: 'pp_locked', need: why.need });
    const cd = ppCdClean(d.cd);
    /* a nation not on the ladder can only keep the classic look, which needs no record */
    if (cd || s.exists) tx.set(ref, { cd: cd || FieldValue.delete() }, { merge: true });
    return { ok: true, cd: ppCd(cd, lv), top: R.top, lv };
  });
}

async function ppSeen(db, who) {
  const now = await ppClockNow(db), ref = db.doc('ppLadder/' + who.uid), s = await ref.get();
  if (s.exists) await ref.set({ sn: now }, { merge: true });
  return { ok: true };
}

/* the nations the matching may put against me, from a random point in my group onwards (wrapping round); one that has
   not been seen since the season turned counts in the group it starts this season in */
async function candidates(db, me, now) {
  const k = ppSeason(now), col = db.collection('ppLadder'), r = Math.random();
  const take = async q => (await q.get()).docs.map(s => ({ ...s.data(), u: s.id }));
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

async function ppPlay(db, who, d) {
  const now = await ppClockNow(db), w = ppWeek(now);
  if (w < 0) notOpen(now);
  const p = ppPicks(d.p);
  if (!p) refuse('pp_picks', 'Choose two of the week’s cards.');
  const [Ls, As] = await Promise.all([db.doc('ppLadder/' + who.uid).get(), db.doc('allyOf/' + who.uid).get()]);
  const me = { ...ppRoll(Ls.exists ? Ls.data() : {}, ppSeason(now)), u: who.uid, al: aidOf(As) };
  me.g = ppGroup(me.s).g;
  if (ppTickets(me, now) <= 0) refuse('pp_tickets', 'You have played your ten Par Pari matches today. More at 00:00 UTC.');
  for (const t of (await candidates(db, me, now)).slice(0, TRIES)) {
    const out = await match(db, who, { now, w, p, foe: t.u });
    if (out) return out;
  }
  const list = ppNpcs(), npc = list[Math.floor(Math.random() * list.length)];
  return match(db, who, { now, w, p, npc });
}

/* One match, in one transaction: the player's own record and nation, the opponent's (a nation's, or a computer nation's
   stats), the hand, the result, both records, the match and its line in the Par Pari chat. Null when the opponent may
   no longer be met (another match took its last defence of the day, it was moderated, its region closed …): the caller
   tries the next one. */
async function match(db, who, { now, w, p, foe = '', npc = null }) {
  const hand = ppHand(w), k = ppSeason(now), flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const el = await eligibility(tx, who, { linked: false });
    oldEnough(el, now);
    const meRef = db.doc('ppLadder/' + who.uid), [Ls, As] = await tx.getAll(meRef, db.doc('allyOf/' + who.uid));
    const Lraw = Ls.exists ? Ls.data() : {}, L0 = ppRoll(Lraw, k), al = aidOf(As), me = { ...L0, u: who.uid, al };
    me.g = ppGroup(me.s).g;
    if (ppTickets(me, now) <= 0) refuse('pp_tickets', 'You have played your ten Par Pari matches today. More at 00:00 UTC.');
    /* the opponent */
    let B, bs, bn, brg, bfk = '', pb, fRef = null, F0 = null, Fraw = null;
    if (foe) {
      fRef = db.doc('ppLadder/' + foe);
      const [Fs, Hs, Ns, ban, mod] = await tx.getAll(fRef, db.doc('ppHand/' + foe), db.doc('nations/' + foe), db.doc('bans/' + foe), db.doc('mod/' + foe));
      if (!Fs.exists || !Ns.exists || ban.exists) return null;
      Fraw = Fs.data(); F0 = ppRoll(Fraw, k);
      if (!ppCanMeet(me, { ...asOf(Fraw, k), u: foe }, now)) return null;
      const gen = Ns.createTime.toMillis();
      if (mod.exists && (mod.get('hidden') || (mod.get('removed') && gen <= mod.get('removed')))) return null;
      const n = nationJSON(Ns);
      brg = n.reg || Ns.get('reg') || '';
      if (!realRegion(brg) || regionClosed(await tx.get(db.doc('regionStatus/' + brg)), brg)) return null;
      bs = n.s || {}; bn = line(Ns.get('name') || n.name, 80); bfk = rcFlagKey(rcFlagOf(n)) || (typeof Fraw.fk === 'string' ? Fraw.fk : '');
      pb = Hs.exists && Hs.get('w') === w ? ppPicks(Hs.get('p')) : null;
      if (!pb) pb = ppAuto(hand, bs);
    } else {
      bs = npc.s; bn = npc.nm; brg = npc.rg; pb = ppAuto(hand, bs);
    }
    /* the match */
    const r = ppResolve({ hand, pa: p, pb, sa: el.n.s || {}, sb: bs, rnd: Math.random });
    const resA = r.win === 'a' ? 'w' : r.win === 'b' ? 'l' : 'd', resB = { w: 'l', l: 'w', d: 'd' }[resA];
    const fB = F0 ? ppRecord(F0) : null, oppS = fB ? fB.s : me.s;
    const xa = ppSettle(L0, { role: 'a', res: resA, opp: oppS, npc: !foe, guest: !who.registered, foe: foe || npc.id, now });
    const xb = fB ? ppSettle(F0, { role: 'b', res: resB, opp: me.s, guest: Fraw.gu === 1, foe: who.uid, now }) : null;
    /* the records */
    const fl = rcFlagOf(el.n), fk = rcFlagKey(fl), nm = line(el.saved.get('name') || el.n.name, 80), rg = el.n.reg || el.saved.get('reg') || '';
    const A = sideOf(who.uid, nm, rg, fk, me.s, xa, false, cdOf(xa.L));
    const Bside = sideOf(foe || npc.id, bn, brg, bfk, oppS, xb || { d: 0 }, !foe, xb ? cdOf(xb.L) : null);
    const ref = db.collection('ppMatch').doc(), m = { w, t: now, pl: foe ? [who.uid, foe] : [who.uid], A, B: Bside, c: r.c, sa: r.sa, sb: r.sb, win: r.win, ...(foe ? {} : { npc: 1 }) };
    tx.set(meRef, { ...xa.L, nm, rg, g: ppGroup(xa.L.s).g, al, ...(who.registered ? { gu: 0 } : { gu: 1 }), ...(fk ? { fk } : {}), k: Math.random(), ss: k, sn: +Lraw.sn || 0 });
    if (xb) tx.set(fRef, { ...xb.L, g: ppGroup(xb.L.s).g }, { merge: true });
    tx.set(ref, m);
    rcFlagPut(tx, db, fl, flagsPut);
    const ln = { A: { u: A.u, nm: A.nm, rg: A.rg, ...(A.fk ? { fk: A.fk } : {}), g: A.g, gn: A.gn, d: A.d, ...(A.up ? { up: 1 } : {}), ...(A.cd ? { cd: A.cd } : {}), ...(A.v ? { v: 1 } : {}) },
      B: { u: Bside.u, nm: Bside.nm, rg: Bside.rg, ...(Bside.fk ? { fk: Bside.fk } : {}), g: Bside.g, gn: Bside.gn, d: Bside.d, ...(Bside.up ? { up: 1 } : {}), ...(Bside.npc ? { npc: 1 } : {}), ...(Bside.cd ? { cd: Bside.cd } : {}), ...(Bside.v ? { v: 1 } : {}) } };
    tx.set(db.doc('rchat/pp/chat/' + ppLineId(ref.id)), { a: 'parpari', nm: 'Par Pari', x: ppLineText(A, Bside, r.sa, r.sb, r.win), t: now,
      exp: Timestamp.fromMillis(now + RC_KEEP), st: 'admin', tm: true, sys: 'pp', m: ref.id, w, ...ln, c: r.c.map(x => ({ c: x.c, w: x.w })), sc: [r.sa, r.sb], win: r.win });
    return { match: { id: ref.id, ...m }, me: mineOf(xa.L, now) };
  });
  if (out) rcFlagSeen(flagsPut);
  return out;
}

/* a closed account, or a nation an admin removes: its place on the ladder and its defence hand go, and its name leaves
   the matches it played and their lines in the Par Pari chat */
export async function ppForget(db, uid) {
  await db.doc('ppLadder/' + uid).delete().catch(() => {});
  await db.doc('ppHand/' + uid).delete().catch(() => {});
  const ms = await db.collection('ppMatch').where('pl', 'array-contains', uid).limit(500).get().catch(() => ({ docs: [] }));
  for (const s of ms.docs) {
    const m = s.data(), side = m.A && m.A.u === uid ? 'A' : 'B', blank = { [side]: { ...m[side], u: '', nm: 'A former nation', fk: '' } };
    await s.ref.set({ ...blank, pl: (m.pl || []).filter(x => x !== uid) }, { merge: true }).catch(() => {});
    const A = side === 'A' ? blank.A : m.A, B = side === 'B' ? blank.B : m.B;
    await db.doc('rchat/pp/chat/' + ppLineId(s.id)).update({ [side + '.nm']: 'A former nation', [side + '.u']: '', [side + '.fk']: '', x: ppLineText(A, B, m.sa, m.sb, m.win) }).catch(() => {});
  }
}

const OPS = { ppState, ppDefend, ppPlay, ppSeen, ppDesign };
export const isParPariOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function parPariOp(db, who, d) { return OPS[d.op](db, who, d); }

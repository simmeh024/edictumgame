// Par Pari on the server (functions/parpari.js), against the emulators: matches across regions, computer nations when
// nobody fits, defence hands, the day's limits, alliances, the Par Pari chat's result lines, the preseason and the
// turn of a season, the Season I crates a save may keep, the first win of the day, the places, the record and the
// report of the defences while away, the shout-outs in the Par Pari chat, the boards, the Regional Cup and the Hall of
// Champions (ppBoardTick, run here as homeLive runs it), the themes (the four offered, the defence chosen in each, the
// record by theme, the Cup’s theme, the themes’ board, the save’s laurels), the ladders and challenges (ppRank, ppPlay
// with foe), friendly matches (ppFriendly) and the day's revenge (ppPlay with rv), the Pot cashed in (ppCash) and the comeback, the staff portal's day counters and the records (ppHealth, the records board), and a closed account, with
// Par Pari's clock moved by ppTest/clock (honoured in the emulators only).
//   npm run test:parpari
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PP, PP_TOP, ppLineId, ppDay, ppGain, ppLoss, ppSettle, PP_CRATES, ppWeek, ppWeekStart, ppSeason, PP_STD, ppDayTheme, ppCupTheme, ppOffer, ppThemeCards, ppThemeIn, ppThemeBits, PP_MEET_WHY, PP_DECK, ppNums, ppVal, PP_FIGS, PP_FEAT, PP_MID_WON, ppHonours, PP_RUNGS, PP_CLUB_RUNGS } from '../functions/parpari-core.js';
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-edictum', AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099', FN = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
initializeApp({ projectId: PROJECT });
const db = getFirestore(), auth = getAuth(), DAY = 86400000, H = 3600000;

async function sign(method, data) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, returnSecureToken: true }) });
  const b = await r.json(); assert.ok(r.ok, JSON.stringify(b)); return { uid: b.localId, token: b.idToken };
}
const STATS = v => Object.fromEntries(['civil', 'econ', 'pol', 'wealth', 'equal', 'health', 'edu', 'safety', 'crime', 'env', 'relig', 'cons', 'happy', 'mil', 'corrupt', 'tax', 'culture', 'tour', 'sci', 'weird'].map(k => [k, v]));
async function player(name, { linked = true, old = true, reg = 'meridian', s = STATS(50), extra = {} } = {}) {
  let p;
  if (linked) { const email = `pp-${crypto.randomUUID()}@example.test`, password = 'test-only-password'; await auth.createUser({ email, password, emailVerified: true }); p = await sign('signInWithPassword', { email, password }); }
  else p = await sign('signUp', {});
  const j = { reg, name, ruler: 'Ruler of ' + name, seed: name.toLowerCase(), pop: 10, s, founded: Date.now() - 9 * DAY, ...extra };
  await db.doc('nations/' + p.uid).set({ v: 1, j: JSON.stringify(j), reg, name, pop: 10, army: 1, cl: 0, updatedAt: Date.now(), rev: 1, ts: new Date() });
  if (old) { const sn = await db.doc('nations/' + p.uid).get(); await db.doc('accountIdentity/' + p.uid).set({ nationAt: Math.min(Date.now(), PP.START) - 20 * DAY, nationGeneration: sn.createTime.toMillis() }, { merge: true }); }
  return { ...p, name };
}
async function civic(p, data, tries = 12) {
  try { return await civic1(p, data); }
  catch (e) { if (e.code !== 'paced' || tries <= 0) throw e; await new Promise(r => setTimeout(r, 1100)); return civic(p, data, tries - 1); }
}
async function civic1(p, data) {
  const r = await fetch(`http://${FN}/${PROJECT}/europe-west1/civic`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.token }, body: JSON.stringify({ data }) });
  const b = await r.json(); if (b.error) throw Object.assign(new Error(b.error.message), { code: b.error.details?.code, status: b.error.status }); return b.result;
}
const rejects = (p, code) => assert.rejects(p, e => e.code === code || e.status === code, code);
const clockTo = t => db.doc('ppTest/clock').set({ skew: t - Date.now() });
/* each test starts with an empty ladder, so the matching meets only the nations it makes */
async function wipe() {
  for (const c of ['ppLadder', 'ppHand', 'ppMatch', 'ppBoard', 'ppHall', 'ppCup', 'ppStat']) { const qs = await db.collection(c).get(); await Promise.all(qs.docs.map(d => d.ref.delete())); }
}
const ladder = async p => (await db.doc('ppLadder/' + p.uid).get()).data();
/* the theme of the day at a time, and its five cards: the theme a nation's first match of the day is played in */
const dayTh = t => ppDayTheme(ppDay(t)), hand = t => ppThemeCards(dayTh(t));

test('before Par Pari opens: the page shows the first hand, a match is refused', async () => {
  await wipe(); await clockTo(PP.START - DAY);
  const A = await player('Earlybird');
  const st = await civic(A, { op: 'ppState' });
  assert.equal(st.open, false); assert.equal(st.w, -1); assert.equal(st.day, ppDayTheme(ppDay(PP.START)), 'the first day’s theme'); assert.equal(st.start, PP.START); assert.equal(st.season, 0);
  assert.equal(st.me.gn, 'Paper III'); assert.equal(st.me.tickets, PP.TICKETS); assert.deepEqual(st.def, { f: {} }); assert.deepEqual(st.matches, []);
  await rejects(civic(A, { op: 'ppPlay', p: [0, 1] }), 'pp_closed');
});

test('the first match: nobody else plays yet, so a computer nation stands in at half the Seals; the result is a line in the Par Pari chat', async () => {
  await wipe(); const now = PP.START + 2 * H; await clockTo(now);
  const A = await player('Valoria', { reg: 'mistral', s: STATS(90), extra: { flag: { p: 'tri-v', c: ['#0F6E67', '#FFFFFF', '#152451'] } } });
  await rejects(civic(A, { op: 'ppPlay', p: [1, 1] }), 'pp_picks');
  await rejects(civic(A, { op: 'ppPlay', th: 'nope', p: [0, 1] }), 'pp_theme');
  const r = await civic(A, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.th, dayTh(now), 'no theme sent: the first offered, the theme of the day');
  assert.equal(r.match.npc, 1); assert.equal(r.match.B.npc, 1); assert.match(r.match.B.u, /^npc-/);
  assert.deepEqual(r.match.pl, [A.uid]); assert.equal(r.match.A.nm, 'Valoria'); assert.equal(r.match.A.rg, 'mistral'); assert.ok(r.match.A.fk, 'the flag’s key');
  const mine = r.match.c.filter(c => c.by === 'a' || c.by === 'ab').map(c => c.c);
  assert.ok([hand(now)[0], hand(now)[1]].every(id => mine.includes(id)), 'its two picks are played');
  const L = await ladder(A);
  assert.equal(L.s, r.me.s); assert.equal(L.g, 0); assert.equal(L.dn, 1); assert.equal(L.dd, ppDay(now)); assert.ok(L.at >= now && L.at < now + 60000, 'its last Par Pari'); assert.equal(L.nm, 'Valoria'); assert.equal(L.gu, 0);
  assert.ok(Math.abs(r.match.A.d) <= 16 + PP.FIRST_WIN, 'half Seals against a computer nation: ' + r.match.A.d);
  assert.equal(L.fw === ppDay(now), r.match.win === 'a', 'a first win of the day, if it won');
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(r.match.id)).get()).data();
  assert.equal(ln.sys, 'pp'); assert.equal(ln.a, 'parpari'); assert.equal(ln.tm, true); assert.equal(ln.m, r.match.id);
  assert.equal(ln.A.nm, 'Valoria'); assert.equal(ln.B.npc, 1); assert.deepEqual(ln.sc, [r.match.sa, r.match.sb]);
  assert.ok(ln.x.endsWith(`in Par Pari, ${ppThemeIn(dayTh(now))}.`), ln.x); assert.equal(ln.th, dayTh(now)); assert.ok(ln.exp, 'it expires as a chat line does');
  assert.ok((await db.doc('chatFlags/' + r.match.A.fk).get()).exists, 'the flag kept once, as the chat keeps flags');
  assert.equal((await db.doc('ppMatch/' + r.match.id).get()).get('A').u, A.uid);
});

test('one world ladder: a nation of another region meets the first, whose defence hand plays for it while it is away', async () => {
  await wipe(); const now = PP.START + DAY + 2 * H; await clockTo(now);
  const th = dayTh(now), h = hand(now);
  const A = await player('Svoboda', { reg: 'frostmarch' }), B = await player('Lumen', { reg: 'gilded' });
  await civic(A, { op: 'ppPlay', p: [0, 1] });   // A is now on the ladder
  const pick = [h.length - 2, h.length - 1];
  assert.deepEqual((await civic(A, { op: 'ppDefend', th, p: pick })).def, { f: { [th]: pick } });
  const r = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.B.u, A.uid, 'met the nation of the other region'); assert.equal(r.match.npc, undefined);
  assert.deepEqual(r.match.pl, [B.uid, A.uid]);
  assert.deepEqual(r.match.c.filter(c => c.by === 'b').map(c => c.c), pick.map(i => h[i]), 'A’s defence in the theme');
  assert.ok(r.match.c.every(c => c.va === c.vb), 'equal nations: every card is level');
  assert.equal(r.match.win, '', 'a draw'); assert.equal(r.match.A.d, 0);
  const LA = await ladder(A);
  assert.equal(LA.df, 1, 'one defence today'); assert.equal(LA.d, 1); assert.equal(LA.dn, 1, 'its own match only');
  /* A sees the defence, unseen until it looks */
  const st = await civic(A, { op: 'ppState' });
  assert.equal(st.unseen, 1); assert.equal(st.matches[0].role, 'b'); assert.equal(st.matches[0].them.nm, 'Lumen'); assert.equal(st.matches[0].seen, false);
  assert.deepEqual(st.def, { f: { [th]: pick } });
  await civic(A, { op: 'ppSeen' });
  assert.equal((await civic(A, { op: 'ppState' })).unseen, 0);
  /* met today: B's next match is a computer nation, as A is the only other nation on the ladder */
  assert.equal((await civic(B, { op: 'ppPlay', p: [0, 1] })).match.npc, 1);
  /* the next day they may meet again */
  await clockTo(now + DAY);
  assert.equal((await civic(B, { op: 'ppPlay', p: [2, 3] })).match.B.u, A.uid);
});

test('the better nation takes the Seals; the defender loses half', async () => {
  await wipe(); const now = PP.START + 3 * DAY + H; await clockTo(now);
  const h = hand(now);
  const strong = Object.fromEntries(h.map(id => [id.slice(0, -1), id.endsWith('+') ? 95 : 5]));
  const A = await player('Weakling'), B = await player('Paragon', { s: { ...STATS(50), ...strong } });
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  const before = (await ladder(A)).s;
  const r = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.win, 'a'); assert.equal(r.match.sa, 3); assert.equal(r.match.sb, 0);
  assert.equal(r.match.A.d, ppGain(0, before) + PP.FIRST_WIN, 'a win by the gap, and the day’s first win');
  assert.equal(r.match.A.fw, 1); assert.equal(r.me.fw, 1);
  assert.equal(r.me.s, r.match.A.d);
  const LA = await ladder(A);
  assert.equal(LA.s, Math.max(0, before - Math.round(ppLoss(before, 0) / 2)), 'half the loss');
  assert.equal(r.match.B.d, LA.s - before);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(r.match.id)).get()).data();
  assert.equal(ln.x, `Paragon (Meridian Reach) beat Weakling (Meridian Reach) 3–0 in Par Pari, ${ppThemeIn(dayTh(now))}.`);
  assert.deepEqual(ln.c.map(c => c.w), ['a', 'a', 'a']);
});

test('the limits: a day old, 25 a day, twelve defences a day, never an ally', async () => {
  await wipe(); const now = PP.START + 5 * DAY + H; await clockTo(now);
  const young = await player('Newborn', { old: false });
  await db.doc('accountIdentity/' + young.uid).set({ nationAt: now - H, nationGeneration: (await db.doc('nations/' + young.uid).get()).createTime.toMillis() }, { merge: true });
  await rejects(civic(young, { op: 'ppPlay', p: [0, 1] }), 'nation_too_young');
  const A = await player('Ally One'), B = await player('Ally Two'), C = await player('Stranger');
  await Promise.all([A, B].map(p => db.doc('allyOf/' + p.uid).set({ a: 'al-test-1' })));
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  assert.equal((await civic(B, { op: 'ppPlay', p: [0, 1] })).match.npc, 1, 'never its own ally');
  assert.equal((await civic(C, { op: 'ppPlay', p: [0, 1] })).match.npc, undefined, 'a stranger meets one of them');
  /* twelve defences a day */
  await db.doc('ppLadder/' + A.uid).set({ df: PP.ATTACKS, dd: ppDay(now) }, { merge: true });
  await db.doc('ppLadder/' + B.uid).set({ df: PP.ATTACKS, dd: ppDay(now) }, { merge: true });
  const D = await player('Fourth');
  assert.equal((await civic(D, { op: 'ppPlay', p: [0, 1] })).match.B.u, C.uid, 'the one with defences left today');
  const E = await player('Fifth');
  await db.doc('ppLadder/' + C.uid).set({ df: PP.ATTACKS, dd: ppDay(now) }, { merge: true });
  await db.doc('ppLadder/' + D.uid).set({ df: PP.ATTACKS, dd: ppDay(now) }, { merge: true });
  assert.equal((await civic(E, { op: 'ppPlay', p: [0, 1] })).match.npc, 1, 'everyone has defended twelve times today');
  /* 25 a day */
  await db.doc('ppLadder/' + E.uid).set({ dn: PP.TICKETS, dd: ppDay(now) }, { merge: true });
  await rejects(civic(E, { op: 'ppPlay', p: [0, 1] }), 'pp_tickets');
  assert.equal((await civic(E, { op: 'ppState' })).me.tickets, 0);
  /* 25 more at 12:00 UTC (the owner, 23 December 2026), never more than 25 left */
  await clockTo(now - H + 12 * H);
  assert.equal((await civic(E, { op: 'ppState' })).me.tickets, PP.TOPUP, 'all 25 again at 12:00 UTC');
  await civic(E, { op: 'ppPlay', p: [0, 1] });
  const e1 = (await db.doc('ppLadder/' + E.uid).get()).data();
  assert.equal(e1.dn, PP.TICKETS + 1); assert.equal(e1.dp, 1, 'a match of the afternoon');
  assert.equal((await civic(E, { op: 'ppState' })).me.tickets, PP.TOPUP - 1);
  await db.doc('ppLadder/' + E.uid).set({ dp: PP.TOPUP, dn: PP.TICKETS + PP.TOPUP }, { merge: true });
  await rejects(civic(E, { op: 'ppPlay', p: [0, 1] }), 'pp_tickets');
  await clockTo(now + DAY);
  assert.equal((await civic(E, { op: 'ppState' })).me.tickets, PP.TICKETS, 'a new day');
});

test('groups: nations meet only their own group; a guest climbs past Vellum as any other nation', async () => {
  await wipe(); const now = PP.START + 8 * DAY + H; await clockTo(now);
  const A = await player('Parchmenter'), B = await player('Papyrus');
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  await db.doc('ppLadder/' + A.uid).set({ s: 450, g: 1 }, { merge: true });
  assert.equal((await civic(B, { op: 'ppPlay', p: [0, 1] })).match.npc, 1, 'Paper never meets Parchment');
  const G = await player('Guesty', { linked: false });
  await civic(G, { op: 'ppPlay', p: [0, 1] });
  assert.equal((await ladder(G)).gu, 1);
  await db.doc('ppLadder/' + G.uid).set({ s: 898, g: 2 }, { merge: true });
  for (let i = 0, s = 898; i < 3; i++) {
    /* strong in the theme it chooses */
    const th = (await civic(G, { op: 'ppState' })).offer[0].k, strong = Object.fromEntries(ppThemeCards(th).map(id => [id.slice(0, -1), id.endsWith('+') ? 99 : 1]));
    await db.doc('nations/' + G.uid).update({ j: JSON.stringify({ reg: 'meridian', name: 'Guesty', s: { ...STATS(50), ...strong } }) });
    const r = await civic(G, { op: 'ppPlay', th, p: [0, 1] }); assert.equal(r.match.win, 'a'); assert.ok(r.match.A.d > 0 && r.me.s === s + r.match.A.d, 'every win pays: ' + r.me.s); s = r.me.s;
  }
  assert.equal((await ladder(G)).g, 3, 'in Bronze');
});

test('the preseason, then Season I: every nation is placed again by the group it ended in, and the matching finds one not seen since', async () => {
  await wipe(); await clockTo(PP.S1 - 2 * DAY);
  const A = await player('Vellumia'), B = await player('Bronzeholm', { reg: 'frostmarch' }), C = await player('Parchmont');
  let st = await civic(A, { op: 'ppState' });
  assert.equal(st.open, true); assert.equal(st.season, 0, 'the preseason'); assert.equal(st.s1, PP.S1); assert.equal(st.ends, PP.S1);
  for (const p of [A, B, C]) await civic(p, { op: 'ppPlay', p: [0, 1] });
  await db.doc('ppLadder/' + A.uid).set({ s: 700, g: 2, w: 9, l: 3, d: 1 }, { merge: true });
  await db.doc('ppLadder/' + B.uid).set({ s: 1000, g: 3 }, { merge: true });
  await db.doc('ppLadder/' + C.uid).set({ s: 450, g: 1 }, { merge: true });
  st = await civic(A, { op: 'ppState' });
  assert.equal(st.me.gn, 'Vellum II'); assert.equal(st.me.pl, 1, 'Vellum would start Season I in Parchment');
  await clockTo(PP.S1 + 2 * H);
  st = await civic(A, { op: 'ppState' });
  assert.equal(st.season, 1); assert.equal(st.ends, Date.UTC(2027, 1, 28), 'a month');
  assert.equal(st.me.s, 450, 'on the longer ladder of Season I'); assert.equal(st.me.ss, 1); assert.equal(st.me.toNext, 150); assert.equal(st.me.gn, 'Parchment III'); assert.equal(st.me.w, 0); assert.equal(st.me.pl, 0);
  assert.deepEqual(st.me.ls, { k: 0, g: 2, s: 700, w: 9, l: 3, d: 1 }, 'how the preseason ended');
  const L = await ladder(A); assert.equal(L.ss, 1); assert.equal(L.g, 1); assert.equal(L.s, 450);
  /* B is still filed under Bronze from the preseason, and starts Season I in Parchment: the matching finds it there. C ended
     the preseason in Parchment, so it starts in Paper and is not met. */
  const r = await civic(A, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.B.u, B.uid, 'met the nation not seen since the season turned'); assert.equal(r.match.B.s, 450, 'at its Season I place');
  const LB = await ladder(B); assert.equal(LB.ss, 1); assert.equal(LB.ls.s, 1000); assert.equal(LB.ls.g, 3);
  const r2 = await civic(A, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r2.match.npc, 1, 'B met today and C in Paper: a computer nation');
  const sc = await civic(C, { op: 'ppState' });
  assert.equal(sc.me.gn, 'Paper III'); assert.equal(sc.me.ls.g, 1);
  /* the staff page: the ladder of the season it is */
  const { ppHealth } = await import('../functions/parpari.js'), h = await ppHealth(db, { now: PP.S1 + 2 * H }); assert.deepEqual([h.k, h.gs, h.top], [1, 450, 3150]);
});

test('the Card Studio: a design kept from Vellum, by the highest group ever reached, and shown to the other side and the chat', async () => {
  await wipe(); const now = PP.START + 3 * DAY + 2 * H; await clockTo(now);
  const A = await player('Studiolo', { reg: 'meridian' }), B = await player('Visitor', { reg: 'gilded' });
  await rejects(civic(A, { op: 'ppDesign', cd: { b: 'lattice' } }), 'pp_locked');
  await rejects(civic(A, { op: 'ppDesign', cd: { b: 'nope' } }), 'pp_design');
  await rejects(civic(A, { op: 'ppDesign', cd: 'lattice' }), 'pp_design');
  assert.deepEqual((await civic(A, { op: 'ppDesign', cd: {} })).cd.b, 'classic', 'the classic look: always');
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  /* A once reached Vellum and has fallen back to Paper: what Vellum unlocked stays its own */
  await db.doc('ppLadder/' + A.uid).set({ s: 120, g: 0, top: 2 }, { merge: true });
  let st = await civic(A, { op: 'ppState' });
  assert.equal(st.me.top, 2); assert.equal(st.me.cd.b, 'classic');
  const r = await civic(A, { op: 'ppDesign', cd: { b: 'lattice', t: 'navy', s: 'blue', zz: 'x' } }).catch(e => e);
  assert.equal(r.code, 'pp_design', 'an unknown kind refuses the whole design');
  const ok = await civic(A, { op: 'ppDesign', cd: { b: 'lattice', t: 'navy', s: 'blue' } });
  assert.equal(ok.cd.b, 'lattice'); assert.equal(ok.top, 2);
  assert.deepEqual((await ladder(A)).cd, { b: 'lattice', t: 'navy', s: 'blue' }, 'only the pieces that differ from the classic look');
  await rejects(civic(A, { op: 'ppDesign', cd: { b: 'marble' } }), 'pp_locked');
  assert.deepEqual((await ladder(A)).cd, { b: 'lattice', t: 'navy', s: 'blue' }, 'a refused design changes nothing');
  st = await civic(A, { op: 'ppState' });
  assert.deepEqual(st.me.cd, { b: 'lattice', t: 'navy', e: 'pp', f: 'plain', s: 'blue', x: 'matte' });
  /* B of another region meets A: A's design is on its side of the match and the chat line; B has none */
  const m = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(m.match.B.u, A.uid);
  assert.deepEqual(m.match.B.cd, { b: 'lattice', t: 'navy', s: 'blue' }); assert.equal(m.match.A.cd, undefined);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(m.match.id)).get()).data();
  assert.deepEqual(ln.B.cd, { b: 'lattice', t: 'navy', s: 'blue' }); assert.equal(ln.A.cd, undefined);
  const LA = await ladder(A);
  assert.deepEqual(LA.cd, { b: 'lattice', t: 'navy', s: 'blue' }, 'the match keeps the design'); assert.equal(LA.top, 2, 'and the highest group');
  /* back to the classic look */
  assert.equal((await civic(A, { op: 'ppDesign', cd: {} })).cd.b, 'classic');
  assert.equal((await ladder(A)).cd, undefined);
});

/* a save, as the game sends one: the nation's record with what it holds */
const sidOf = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
async function saveAs(p, rev, j) {
  await new Promise(r => setTimeout(r, 1100)); /* one save a second */
  const rec = await db.doc('nations/' + p.uid).get(), n = { ...JSON.parse(rec.get('j')), ...j }; delete n.asm; /* the server's to add */
  return civic(p, { op: 'save', sid: sidOf(), rev, zip: 0, cap: 1, x: JSON.stringify({ inbox: [] }), o: '{}', s: '', sum: {}, rk: [],
    record: { j: JSON.stringify(n), reg: rec.get('reg'), name: rec.get('name'), pop: 10, army: 1, cl: 0, updatedAt: Date.now() } });
}
test('the Season I crates: a save keeps a crate opened, and its pieces, only as far as the ladder record has earned', async () => {
  await wipe(); const now = PP.S1 + 2 * DAY; await clockTo(now);
  const A = await player('Arenaria', { reg: 'meridian' }), B = await player('Spectatrix', { reg: 'meridian' });
  const ALL = PP_CRATES.flatMap(c => c.ids), held = async p => JSON.parse((await db.doc('nations/' + p.uid).get()).get('j'));
  /* A stood in Bronze in a Season I match: its first three crates, and nothing of the rest */
  await db.doc('ppLadder/' + A.uid).set({ s: 1450, g: 3, top: 3, c1: 3, ss: 1 });
  await saveAs(A, 1, { ppc: 127, cz: { u: ['sh-hoplon', ...ALL] } });
  let n = await held(A);
  assert.equal(n.ppc, 7, 'Parchment, Vellum and Bronze');
  assert.deepEqual(n.cz.u, ['sh-hoplon', ...PP_CRATES.slice(0, 3).flatMap(c => c.ids)], 'their pieces, and a Shop piece as it was');
  /* then Gold, in a match: Marble's, Lapis' and Gold's, to open */
  await db.doc('ppLadder/' + A.uid).set({ gv: 1, c1: 6, g: 6, s: 2750, top: 6 }, { merge: true });
  await saveAs(A, 2, { ppc: 63, cz: { u: ['sh-hoplon', ...ALL] } });
  n = await held(A);
  assert.equal(n.ppc, 63); assert.equal(n.cz.u.length, 1 + PP_CRATES.slice(0, 6).reduce((k, c) => k + c.ids.length, 0)); assert.ok(!n.cz.u.includes('pn-colosseum'), 'not the Victor’s');
  /* B has no ladder record at all: none */
  await saveAs(B, 1, { ppc: 1, cz: { u: ['t-spectator'] } });
  n = await held(B);
  assert.equal(n.ppc, undefined); assert.deepEqual(n.cz?.u || [], []);
});

test('a reward at every rank-up: the page is told the ranks reached, a match raises them, a rank lost keeps them, and a save keeps them as far as the ladder record has earned', async () => {
  await wipe(); const now = PP.START + 8 * DAY; await clockTo(now);
  const A = await player('Ludia', { reg: 'meridian' }), held = async p => JSON.parse((await db.doc('nations/' + p.uid).get()).get('j')), ids = PP_RUNGS[0].at.flatMap(x => x.ids);
  /* a record from before the rewards: Parchment I now, Vellum II at its highest */
  await db.doc('ppLadder/' + A.uid).set({ s: 540, g: 1, top: 2, hi: 760, w: 20, l: 14, ss: 0 });
  assert.deepEqual((await civic(A, { op: 'ppState' })).me.rk, [7, 0, 0, 0], 'the ranks of its highest Seals');
  await saveAs(A, 1, { pprk: [21, 21, 21, 0], cz: { u: ['sh-hoplon', ...ids, 'te-flood', 'pn-zeus'] } });
  let n = await held(A);
  assert.deepEqual(n.pprk, [7, 0, 0, 0], 'no more than earned'); assert.deepEqual(n.cz.u, ['sh-hoplon', ...PP_RUNGS[0].at.filter(x => x.r <= 7).flatMap(x => x.ids)], 'their pieces, and a Shop piece as it was');
  /* an old tab's save, without the field, takes nothing away */
  await saveAs(A, 2, { pprk: undefined, cz: { u: ['sh-hoplon'] } });
  assert.deepEqual((await held(A)).pprk, [7, 0, 0, 0], 'put back');
  /* a match played: the ladder record keeps the ranks for good, whatever the match did to the Seals */
  await db.doc('ppLadder/' + A.uid).set({ s: 795, hi: 795 }, { merge: true });
  const st = await civic(A, { op: 'ppState' }); assert.deepEqual(st.me.rk, [7, 0, 0, 0]);
  const m = await civic(A, { op: 'ppPlay', p: [0, 1] }), L = (await db.doc('ppLadder/' + A.uid).get()).data();
  assert.deepEqual(L.rr, [m.me.hi >= 800 ? 8 : 7, 0, 0, 0]); assert.deepEqual(m.me.rk, L.rr, 'and the page is told with the match');
  /* Porphyry in the preseason: the Gate of Life may be kept, and the sword is beside the name */
  await assert.rejects(civic(A, { op: 'ppDesign', cd: { b: 'gate' } }), /reaching Porphyry in the preseason/);
  await db.doc('ppLadder/' + A.uid).set({ gv: 1, s: 2110, g: 7, top: 7, hi: 2110 }, { merge: true });
  assert.equal((await civic(A, { op: 'ppDesign', cd: { b: 'gate' } })).cd.b, 'gate');
  const m2 = await civic(A, { op: 'ppPlay', p: [0, 1] }); assert.equal(m2.match.A.pf, 1); assert.equal(m2.match.A.v, undefined, 'no laurel: that is Season I’s');
});

test('the Club’s reward at a rank-up: a member’s opens with the match, everyone else’s waits; the free days open none; a Club back and a win’s scene only for who holds them; the mark turns to gold', async () => {
  await wipe(); const now = PP.START + 8 * DAY; await clockTo(now);
  const CR = PP_CLUB_RUNGS[0].at, up = { s: 795, g: 2, top: 2, hi: 795, w: 20, l: 14, ss: 0, rr: [7, 0, 0] }, fin = async p => ((await db.doc('finery/' + p.uid).get()).get('c') || []);
  /* strong on every card of the day's theme, which is the one played: a win comes soon */
  const M = await player('Clubland', { s: strongIn(now) }), F = await player('Freeland', { s: strongIn(now) }), T = await player('Trialand', { s: strongIn(now) });
  /* one is a member with six ranks open, one never was, one has the days that only show the Club */
  await db.doc('shop/' + M.uid).set({ cr: [{ s: now - DAY, e: now + 20 * DAY }], prc: [6, 0, 0], reg: 'meridian', vip: { status: 'active', until: now + 20 * DAY } });
  await db.doc('shop/' + T.uid).set({ cr: [], reg: 'meridian', vip: { status: 'active', until: now + 2 * DAY, d7: 1 } });
  await db.doc('finery/' + M.uid).set({ c: ['sh-hoplon'], reg: 'meridian' });
  for (const [p, rc] of [[M, [6, 0, 0]], [F, [0, 0, 0]], [T, [0, 0, 0]]]) await db.doc('ppLadder/' + p.uid).set({ ...up, rc });
  assert.deepEqual((await civic(M, { op: 'ppState' })).me.ck, [6, 0, 0, 0], 'the page is told what is open');
  /* a win at 795 Seals is a rank-up to Vellum I (8), one at 2,095 to Porphyry (21); each plays until it wins */
  const rise = async (p, s = 795, to = 8) => { for (let i = 0; i < 12; i++) { const r = await civic(p, { op: 'ppPlay', p: [0, 1] }); if (r.me.rk[0] >= to) return r; await db.doc('ppLadder/' + p.uid).set({ s }, { merge: true }); } throw new Error('no win in twelve matches'); };
  const m = await rise(M), f = await rise(F), t = await rise(T);
  assert.equal(m.me.ck[0], m.me.rk[0], 'the answer to the match says it is open'); assert.deepEqual((await ladder(M)).rc, m.me.ck);
  assert.deepEqual((await db.doc('shop/' + M.uid).get()).get('prc'), m.me.ck, 'and the Shop’s record keeps it');
  const c = await fin(M); assert.ok(c.includes('sh-hoplon') && CR.slice(0, 8).flat().every(id => c.includes(id)) && !c.includes('cm-beatengold'), 'its pieces are in the finery, with what was there: ' + c);
  assert.deepEqual(f.me.ck, [0, 0, 0, 0]); assert.deepEqual(await fin(F), []); assert.deepEqual(t.me.ck, [0, 0, 0, 0], 'the free days open none'); assert.deepEqual(await fin(T), []);
  /* a card back and a win's scene: refused without the reward, kept with it */
  await rejects(civic(F, { op: 'ppDesign', cd: { w: 'paradehelm' } }), 'pp_club'); await rejects(civic(M, { op: 'ppDesign', cd: { a: 'gold' } }), 'pp_club');
  assert.equal((await civic(M, { op: 'ppDesign', cd: { w: 'paradehelm' } })).cd.w, 'paradehelm');
  /* Porphyry: the sword beside its name is of gold for the member, of wood for the other */
  for (const p of [M, F]) await db.doc('ppLadder/' + p.uid).set({ gv: 1, s: 2095, g: 6, top: 6, hi: 2095, rr: [20, 0, 0, 0] }, { merge: true });
  const m2 = await rise(M, 2095, 21); await rise(F, 2095, 21); const f2 = await civic(F, { op: 'ppPlay', p: [0, 1] });
  assert.deepEqual(m2.me.ck, [21, 0, 0, 0]); assert.equal(f2.match.A.pf, 1); assert.equal(f2.match.A.cg, undefined);
  assert.equal((await civic(M, { op: 'ppDesign', cd: { a: 'gold' } })).cd.a, 'gold');
  const m3 = await civic(M, { op: 'ppPlay', p: [0, 1] }); assert.equal(m3.match.A.pf, 1); assert.equal(m3.match.A.cg, 1, 'the gold sword');
  /* one that left the Club with Gold I open before Lapis came between: at its next rank-up Lapis' three come, Porphyry's wait */
  const O = await player('Oldgold', { s: strongIn(now) });
  await db.doc('shop/' + O.uid).set({ cr: [{ s: now - 2 * DAY, e: now - DAY }], prc: [17, 0, 0], reg: 'meridian' }); await db.doc('finery/' + O.uid).set({ c: [...CR.slice(0, 14).flat(), ...CR.slice(17, 20).flat()], reg: 'meridian' });
  await db.doc('ppLadder/' + O.uid).set({ gv: 1, s: 2095, g: 6, top: 6, hi: 2095, w: 20, l: 14, ss: 0, rr: [20, 0, 0, 0], rc: [17, 0, 0] });
  const o = await rise(O, 2095, 21), oc = await fin(O); assert.deepEqual(o.me.ck, [20, 0, 0, 0]); assert.ok(CR.slice(14, 17).flat().every(id => oc.includes(id)), 'the three of Lapis: ' + oc); assert.ok(!oc.includes('rp-goldhelm'));
  assert.deepEqual((await db.doc('shop/' + O.uid).get()).get('prc'), [20, 0, 0, 0], 'kept in its new form: never twice');
  /* it leaves the Club: what is open stays, and the next season's ranks wait */
  await db.doc('shop/' + M.uid).set({ cr: [{ s: now - DAY, e: now - 1 }] }, { merge: true });
  await clockTo(PP.S1 + 3 * DAY); await db.doc('ppLadder/' + M.uid).set({ s: 295, hi: 295, g: 0, top: 7, ss: 1, rr: [21, 1, 0, 0] }, { merge: true });
  for (let i = 0; i < 12; i++) { const r = await civic(M, { op: 'ppPlay', p: [0, 1] }); assert.deepEqual(r.me.ck, [21, 0, 0, 0]); if (r.me.rk[1] >= 2) break; await db.doc('ppLadder/' + M.uid).set({ s: 295 }, { merge: true }); }
});

test('a friendly match opens nothing: a member at the edge of a rank wins friendlies, and neither the rank, its reward nor the Club’s comes; the ranked win after them brings all three', async () => {
  await wipe(); const now = PP.START + 8 * DAY; await clockTo(now);
  /* a friendly is played in one of the twelve themes, which the theme of the day need not be */
  const th = PP_STD[0], M = await player('Clubland', { s: handStats(ppThemeCards(th), true) }), B = await player('Weakland', { s: handStats(ppThemeCards(th), false) });
  await db.doc('shop/' + M.uid).set({ cr: [{ s: now - DAY, e: now + 20 * DAY }], prc: [7, 0, 0], reg: 'meridian', vip: { status: 'active', until: now + 20 * DAY } });
  await db.doc('finery/' + M.uid).set({ c: ['sh-hoplon'], reg: 'meridian' });
  await db.doc('ppLadder/' + M.uid).set({ s: 799, g: 2, top: 2, hi: 799, w: 20, l: 14, ss: 0, rr: [7, 0, 0], rc: [7, 0, 0] });
  await civic(M, { op: 'ppState' }); /* the page opened: its record is written current here, not by a friendly */
  const all = async () => Promise.all(['ppLadder/', 'shop/', 'finery/', 'nations/'].map(async c => (await db.doc(c + M.uid).get()).data())), before = await all();
  let won = 0; for (let i = 0; i < 3; i++) { const r = await civic(M, { op: 'ppFriendly', foe: B.uid, th, p: [0, 1] }); won += r.match.win === 'a'; assert.equal(r.me, undefined); assert.equal(r.match.A.up, undefined); }
  /* and with the member as the one played */
  await civic(B, { op: 'ppFriendly', foe: M.uid, th, p: [0, 1] });
  assert.ok(won > 0, 'won at least one'); assert.deepEqual(await all(), before, 'the ladder, the Shop’s record, the finery and the nation as they were');
  const st = await civic(M, { op: 'ppState' }); assert.deepEqual([st.me.rk, st.me.ck, st.me.s], [[7, 0, 0, 0], [7, 0, 0, 0], 799]);
  await stats(M, strongIn(now));
  let r = null; for (let i = 0; i < 12 && !(r && r.me.rk[0] >= 8); i++) { r = await civic(M, { op: 'ppPlay', p: [0, 1] }); if (r.me.rk[0] < 8) await db.doc('ppLadder/' + M.uid).set({ s: 799 }, { merge: true }); }
  assert.ok(r.me.rk[0] >= 8); assert.equal(r.me.ck[0], r.me.rk[0]);
});

test('themes: four offered and one played, a theme not offered refused, the defence chosen in each, the record by theme, the Cup’s theme twice, the laurels a save may keep', async () => {
  await wipe();
  const w = ppWeek(PP.START + 29 * DAY), sun = ppWeekStart(w) + 6 * DAY + 2 * H; await clockTo(sun);
  const day = ppDay(sun), dt = dayTh(sun);
  assert.equal(dt, ppCupTheme(w), 'Sunday is Cup day: the theme of the day is the Cup’s');
  const A = await player('Themis', { reg: 'meridian' }), B = await player('Thalia', { reg: 'frostmarch' });
  let st = await civic(A, { op: 'ppState' });
  assert.deepEqual(st.offer, ppOffer({ uid: A.uid, day, n: 0, last: '', rg: 'meridian' }), 'the page and the server offer the same four');
  assert.equal(st.offer.length, 4); assert.equal(st.offer[3].why, 'mid'); assert.equal(st.offer[0].k, dt); assert.equal(st.day, dt); assert.equal(st.cup, ppCupTheme(w));
  const notOffered = PP_STD.find(k => !st.offer.some(o => o.k === k));
  await rejects(civic(A, { op: 'ppPlay', th: notOffered, p: [0, 1] }), 'pp_theme');
  /* the defence in a theme: two cards, or (null) back to its two strongest */
  await rejects(civic(A, { op: 'ppDefend', th: 'nope', p: [0, 1] }), 'pp_theme');
  await rejects(civic(A, { op: 'ppDefend', th: dt, p: [1, 1] }), 'pp_picks');
  assert.deepEqual((await civic(A, { op: 'ppDefend', th: dt, p: [4, 3] })).def, { f: { [dt]: [3, 4] } });
  assert.deepEqual((await civic(A, { op: 'ppDefend', th: 'forum', p: [0, 2] })).def, { f: { [dt]: [3, 4], forum: [0, 2] } });
  assert.deepEqual((await civic(A, { op: 'ppDefend', th: 'forum', p: null })).def, { f: { [dt]: [3, 4] } });
  assert.deepEqual((await civic(A, { op: 'ppState' })).def, { f: { [dt]: [3, 4] } });
  /* A attacks in the second theme offered: its cards are that theme's; the next four leave it out */
  const t2 = st.offer[1].k, r = await civic(A, { op: 'ppPlay', th: t2, p: [0, 1] });
  assert.equal(r.match.th, t2);
  assert.ok(r.match.c.filter(c => c.by === 'a' || c.by === 'ab').every(c => ppThemeCards(t2).includes(c.c)));
  assert.deepEqual(r.offer, ppOffer({ uid: A.uid, day, n: 1, last: t2, rg: 'meridian' })); assert.ok(!r.offer.some(o => o.k === t2), 'never the last again');
  assert.equal(r.me.lt, t2); assert.deepEqual((await civic(A, { op: 'ppState' })).offer, r.offer);
  /* B meets A in the theme of the day: A's chosen defence plays */
  const rb = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(rb.match.B.u, A.uid); assert.equal(rb.match.th, dt);
  assert.deepEqual(rb.match.c.filter(c => c.by === 'b').map(c => c.c), [3, 4].map(i => ppThemeCards(dt)[i]), 'the defence A chose for it');
  assert.equal((await db.doc('ppMatch/' + rb.match.id).get()).get('th'), dt);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(rb.match.id)).get()).data();
  assert.equal(ln.th, dt); assert.ok(ln.x.endsWith(`in Par Pari, ${ppThemeIn(dt)}.`));
  st = await civic(A, { op: 'ppState' });
  assert.equal(st.matches.find(m => m.id === rb.match.id).th, dt, 'the list says the theme');
  /* the record by theme */
  const LA = await ladder(A), LB = await ladder(B), res = (L, k) => (L.tr[k] || [0, 0, 0]).reduce((a, b) => a + b, 0);
  assert.equal(res(LA, t2), 1); assert.equal(res(LA, dt), 1, 'its defence counts in the theme too'); assert.equal(res(LB, dt), 1);
  assert.equal(LA.tq[dt][0], w); assert.equal(LA.lt, t2); assert.equal(LB.lt, dt);
  assert.equal(st.me.tr[t2].length, 3, 'on the page');
  /* the Cup: a match between two regions in the Cup's theme counts twice */
  const cup = {}; for (const d of (await db.collection('ppCup').where('w', '==', w).get()).docs) for (const [rg, v] of Object.entries(d.get('r'))) { cup[rg] = cup[rg] || { p: 0, w: 0 }; cup[rg].p += v.p; cup[rg].w += v.w; }
  assert.equal(cup.meridian.p, PP.CUP_X); assert.equal(cup.frostmarch.p, PP.CUP_X);
  /* a save keeps the themes won and mastered only as far as the ladder record says */
  await setLadder(A, { tr: { legion: [50, 1, 0], forum: [3, 0, 0] } });
  await saveAs(A, 1, { ppw: 4095, ppm: 4095 });
  const tr = (await ladder(A)).tr, n = JSON.parse((await db.doc('nations/' + A.uid).get()).get('j'));
  assert.equal(n.ppw, ppThemeBits(tr, 1)); assert.ok(n.ppw & 0b110, 'the Forum and the Legion');
  assert.equal(n.ppm, 0b100, 'the Legion mastered, nothing else');
  await saveAs(B, 1, { ppm: 1 });
  assert.equal(JSON.parse((await db.doc('nations/' + B.uid).get()).get('j')).ppm, undefined, 'nothing mastered: nothing kept');
});

test('achievements: a save keeps the nation’s Par Pari figures (n.ppo) only as far as its ladder record says', async () => {
  await wipe(); const now = PP.START + 12 * DAY + H; await clockTo(now);
  const A = await player('Honoria');
  await setLadder(A, { s: 650, g: 2, top: 2, ss: 0, w: 2, xa: [5, 1, 0], xd: [2, 1, 1], bs: 4, rb: ['frostmarch', 'gilded'], fx: PP_FEAT.sd | PP_FEAT.sweep, tr: { legion: [50, 0, 0] } });
  const st = await civic(A, { op: 'ppState' });
  assert.deepEqual(st.me.ho, { w: 7, l: 2, d: 1, h: 2, r: 4, g: 2, b: 2, m: 1, f: PP_FEAT.sd | PP_FEAT.sweep }, 'what the page passes to the game');
  assert.deepEqual(st.me.rb, ['frostmarch', 'gilded']);
  await saveAs(A, 1, { ppo: { w: 999, l: 2, d: 5, h: 2, r: 50, g: 6, b: 26, m: 12, f: 63 } });
  const held = async () => JSON.parse((await db.doc('nations/' + A.uid).get()).get('j')).ppo;
  assert.deepEqual(await held(), st.me.ho, 'each figure no higher than the record, and only the feats it has done');
  await saveAs(A, 2, { ppo: { w: 3 } });
  assert.deepEqual(await held(), { w: 3 }, 'lower claims nothing: saved as it came');
});

test('a closed account leaves the ladder, and its name leaves the matches and the chat', async () => {
  await wipe(); const now = PP.START + 10 * DAY + H; await clockTo(now);
  const A = await player('Leaver'), B = await player('Stayer');
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  const r = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.B.u, A.uid);
  const { ppForget } = await import('../functions/parpari.js');
  await ppForget(db, A.uid);
  assert.equal((await db.doc('ppLadder/' + A.uid).get()).exists, false);
  const m = (await db.doc('ppMatch/' + r.match.id).get()).data();
  assert.equal(m.B.nm, 'A former nation'); assert.equal(m.B.u, ''); assert.deepEqual(m.pl, [B.uid]);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(r.match.id)).get()).data();
  assert.equal(ln.B.nm, 'A former nation'); assert.ok(!ln.x.includes('Leaver'));
});

/* the theme of the day's cards decided for one side: every stat of the theme at 95 on a Most card, 5 on a Least one */
/* a figure's card (docs/par-pari.md › The figures) is won through the stats it is worked out from: those the hand does
   not hold already are set to the side's end (Currency Prestige is the Bureau's, 50 for every nation here) */
const FIG_BY = { appr: { happy: 1, corrupt: -1, wealth: 1, pol: 1, civil: 1 }, debt: { tax: 1, wealth: -1, corrupt: 1 }, infl: { corrupt: 1 },
  unemp: { econ: -1, wealth: -1 }, law: { corrupt: -1, safety: 1, pol: 1 }, prest: {} };
const handStats = (cards, strong) => {
  const s = { ...STATS(50), ...Object.fromEntries(cards.map(id => [id.slice(0, -1), id.endsWith('+') === strong ? (strong ? 95 : 100) : (strong ? 5 : 0)])) };
  for (const id of cards) { const f = id.slice(0, -1); if (!FIG_BY[f]) continue;
    for (const [k, dir] of Object.entries(FIG_BY[f])) if (!cards.some(c => c.slice(0, -1) === k)) s[k] = (id.endsWith('+') === strong) === (dir > 0) ? 100 : 0; }
  return s;
};
const strongIn = t => handStats(hand(t), true);
/* the worst numbers on the theme of the day's cards: a nation that never wins a card of it (a computer nation met
   included), so it wins nothing */
const weakIn = t => handStats(hand(t), false);
const stats = async (p, s) => { const rec = await db.doc('nations/' + p.uid).get(); await rec.ref.update({ j: JSON.stringify({ ...JSON.parse(rec.get('j')), s }) }); };
const setLadder = (p, o) => db.doc('ppLadder/' + p.uid).set(o, { merge: true });
const lines = async (rg, k) => (await db.collection(`rchat/${rg}/chat`).where('sys', '==', 'pps').where('k', '==', k).get()).docs.map(d => ({ id: d.id, ...d.data() }));
async function clearChats(...rgs) { for (const rg of rgs) { const qs = await db.collection(`rchat/${rg}/chat`).where('sys', '==', 'pps').get(); await Promise.all(qs.docs.map(d => d.ref.delete())); } }

test('the places, the record and the report of the defences while away: counted when asked, cleared once seen', async () => {
  await wipe(); const w = ppWeek(PP.START + 15 * DAY), now = ppWeekStart(w) + 2 * H; await clockTo(now);
  const A = await player('Ardent'), B = await player('Borea', { reg: 'frostmarch', s: strongIn(now) }), C = await player('Calyx', { s: strongIn(now) });
  await civic(A, { op: 'ppPlay', p: [0, 1] });
  const rb = await civic(B, { op: 'ppPlay', p: [0, 1] }), rc = await civic(C, { op: 'ppPlay', p: [2, 3] });
  assert.equal(rb.match.B.u, A.uid); assert.equal(rc.match.B.u === A.uid || rc.match.B.u === B.uid, true);
  const LA = await ladder(A), def = rc.match.B.u === A.uid ? 2 : 1;
  assert.equal(LA.ay.n, def, 'its defences while away'); assert.equal(LA.ay.l, def); assert.ok(LA.ay.s <= 0);
  assert.deepEqual(LA.xd, [0, def, 0]); assert.equal(LA.xa.reduce((a, b) => a + b, 0), 1);
  assert.equal(LA.nb[B.uid].n, 'Borea'); assert.equal(LA.nb[B.uid].l, 1);
  assert.ok(Object.values(LA.cs).every(c => Array.isArray(c) && c.length === 4), 'every card it played');
  assert.equal(LA.vd, ppDay(now)); assert.equal(Object.keys(LA.v).length, PP_DECK.length, 'the twenty stats and the six figures'); assert.equal(LA.v.civil, 50, 'its numbers, for the places and the boards');
  assert.equal(LA.hw, undefined, 'no weekly hand any more');
  /* the state with the places */
  const st = await civic(A, { op: 'ppState', pos: true });
  assert.equal(st.me.ay.n, def, 'the report on the page'); assert.ok(st.me.xa && st.me.cs && st.me.nb);
  const all = (await db.collection('ppLadder').where('ss', '==', ppSeason(now)).get()).size;
  assert.equal(all, 3);
  assert.equal(st.pos.wd[1], 3); assert.equal(st.pos.gp[1], 3); assert.equal(st.pos.rg[1], 2, 'Ardent and Calyx are of Meridian Reach');
  if (rc.match.B.u === A.uid) assert.equal(st.pos.wd[0], 3, 'the two that beat it have more Seals');
  const ids = [...new Set(st.offer.flatMap(o => ppThemeCards(o.k)))];
  assert.deepEqual(Object.keys(st.pos.cards).sort(), ids.sort(), 'a place on every card of the themes offered');
  assert.ok(Object.values(st.pos.cards).every(c => c[1] === 3 && c[0] >= 1 && c[0] <= 3));
  /* on a card where B and C are far ahead, A is third */
  const c0 = hand(now)[0];
  if (ids.includes(c0)) assert.equal(st.pos.cards[c0][0], 3);
  assert.equal((await civic(A, { op: 'ppState' })).pos, undefined, 'only when asked');
  /* seen: the report goes */
  await civic(A, { op: 'ppSeen' });
  assert.equal((await ladder(A)).ay, undefined); assert.equal((await civic(A, { op: 'ppState' })).me.ay, undefined);
  /* the Regional Cup counts the match between two regions, not the one inside Meridian Reach */
  const cup = {}; for (const d of (await db.collection('ppCup').where('w', '==', w).get()).docs) for (const [rg, v] of Object.entries(d.get('r'))) { cup[rg] = cup[rg] || { p: 0, w: 0 }; cup[rg].p += v.p; cup[rg].w += v.w; }
  const inside = rc.match.B.u === A.uid;
  assert.deepEqual(cup.frostmarch, { p: inside ? 1 : 2, w: inside ? 1 : 1 + (rc.match.win === 'b' ? 1 : 0) });
  assert.equal(cup.meridian.p, inside ? 1 : 2);
});

test('shout-outs: a promotion to Vellum in the Par Pari chat and in no region’s (24 December 2026); an upset is told nowhere', async () => {
  await wipe(); await clearChats('meridian', 'frostmarch', 'pp');
  const w = ppWeek(PP.START + 22 * DAY), now = ppWeekStart(w) + 2 * H; await clockTo(now);
  const A = await player('Hightower'), B = await player('Underdog', { reg: 'frostmarch', s: strongIn(now) });
  await civic(A, { op: 'ppPlay', p: [0, 1] }); await setLadder(A, { s: 560, g: 1 });
  await civic(B, { op: 'ppPlay', p: [0, 1] }); await setLadder(B, { s: 300, g: 1 });
  await clockTo(now + DAY); await stats(B, strongIn(now + DAY));
  const r = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.B.u, A.uid); assert.equal(r.match.win, 'a'); assert.equal(r.match.th, dayTh(now + DAY));
  for (const rg of ['meridian', 'frostmarch', 'pp']) assert.equal((await lines(rg, 'upset')).length, 0, 'no upset told in ' + rg);
  /* the achievements (docs/par-pari.md › Achievements): 260 Seals above is an upset and a giant, on the winner's record
     for good with the region it beat and the day's attack won; the page has the figures the nation keeps */
  const LB = await ladder(B);
  assert.equal(LB.fx & (PP_FEAT.upset | PP_FEAT.giant), PP_FEAT.upset | PP_FEAT.giant);
  assert.ok(LB.rb.includes('meridian'), 'the region beaten'); assert.equal(LB.dw, 1, 'the day’s first attack, won');
  assert.deepEqual(r.me.ho, ppHonours(LB)); assert.ok(r.me.ho.f & PP_FEAT.giant); assert.ok(r.me.ho.b >= 1);
  assert.ok(!((await ladder(A)).fx & PP_FEAT.upset), 'the nation beaten has no upset of it');
  assert.equal((await lines('pp', 'up')).length, 0, 'no promotion yet');
  /* the next day: Underdog moves up to Vellum */
  await setLadder(B, { s: 590 }); await clockTo(now + 2 * DAY); await stats(B, strongIn(now + 2 * DAY));
  const r2 = await civic(B, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r2.match.A.up, 1); assert.equal(r2.match.A.g, 2);
  const ups = await lines('pp', 'up'), [up] = ups; assert.equal(ups.length, 1);
  assert.equal(up.x, 'Underdog (Frostmarch) moved up to Vellum.'); assert.equal(up.t, r2.match.t + 1, 'just after the match’s own line'); assert.equal(up.u, B.uid); assert.equal(up.m, r2.match.id);
  assert.equal(up.a, 'parpari'); assert.equal(up.tm, true); assert.ok(up.exp);
  for (const rg of ['meridian', 'frostmarch']) assert.equal((await db.collection(`rchat/${rg}/chat`).where('a', '==', 'parpari').get()).size, 0, 'nothing of Par Pari’s in ' + rg);
  /* a closed account takes its shout-outs with it, those told in the regions' chats until 24 December 2026 (ids as shoutId made them) too */
  await db.doc('rchat/frostmarch/chat/' + ('ppsupa' + r2.match.id).slice(0, 20)).set({ a: 'parpari', nm: 'Par Pari', x: 'Underdog moved up to Vellum in Par Pari.', t: now, st: 'admin', tm: true, sys: 'pps', k: 'up', u: B.uid, m: r2.match.id });
  for (const [rg, side] of [['frostmarch', 'w'], ['meridian', 'l']]) await db.doc(`rchat/${rg}/chat/` + ('ppsupset' + side + r.match.id).slice(0, 20)).set({ a: 'parpari', nm: 'Par Pari', x: 'An upset in Par Pari: …', t: now, st: 'admin', tm: true, sys: 'pps', k: 'upset', u: B.uid, m: r.match.id });
  assert.equal((await lines('frostmarch', 'upset')).length + (await lines('meridian', 'upset')).length, 2);
  const { ppForget } = await import('../functions/parpari.js');
  await ppForget(db, B.uid);
  assert.equal((await lines('pp', 'up')).length + (await lines('frostmarch', 'up')).length + (await lines('frostmarch', 'upset')).length + (await lines('meridian', 'upset')).length, 0);
  assert.equal((await ladder(A)).nb[B.uid], undefined, 'and leaves the record of the nations Hightower met');
});

test('the middle way: on the Ides the Golden Mean, won by the number nearest 50 with a bullseye on the record; the places and the card boards count from both sides; the most average nations', async () => {
  await wipe(); await clearChats('pp', 'meridian', 'frostmarch');
  const { ppBoardTick } = await import('../functions/parpari.js');
  const now = Date.UTC(2027, 0, 13, 2); await clockTo(now);
  assert.equal(dayTh(now), 'mean');
  const A = await player('Mediocra', { s: STATS(50) }), B = await player('Lowe', { reg: 'frostmarch', s: STATS(46) }), C = await player('Highe', { reg: 'frostmarch', s: STATS(57) });
  /* B and C on the ladder first; A meets one of the two */
  await civic(B, { op: 'ppPlay', p: [0, 1] }); await civic(C, { op: 'ppPlay', p: [0, 1] });
  const st0 = await civic(A, { op: 'ppState' });
  assert.deepEqual(st0.offer[0], { k: 'mean', why: 'day' }); assert.equal(st0.offer.length, 4); assert.equal(st0.offer[3].why, 'mid'); assert.notEqual(st0.offer[3].k, 'mean');
  const r = await civic(A, { op: 'ppPlay', th: 'mean', p: [0, 3] });
  assert.equal(r.match.th, 'mean'); assert.equal(r.match.win, 'a'); assert.ok(r.match.c.every(c => /=$/.test(c.c) && c.va === 50 && c.w === 'a'), JSON.stringify(r.match.c));
  const L = await ladder(A);
  assert.ok(L.fx & PP_FEAT.bull, 'the bullseye kept'); assert.equal(L.tr.mean[0], 1); assert.equal(L.av, 100); assert.equal((await ladder(B)).av, 92); assert.equal((await ladder(C)).av, 86);
  assert.ok(r.me.ho.f & PP_MID_WON.mean, 'the page is told the win in the Golden Mean');
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(r.match.id)).get()).data(); assert.ok(ln.x.endsWith('in Par Pari, in the Golden Mean.'));
  /* the places on the Middle cards of a theme offered: A on the middle first, B (4 below) second, C (7 above) third */
  for (const [p, at] of [[A, 1], [B, 2], [C, 3]]) {
    const st = await civic(p, { op: 'ppState', pos: true }), ids = Object.keys(st.pos.cards).filter(id => id.endsWith('='));
    assert.ok(ids.length >= 2, 'a theme of the middle way is offered'); for (const id of ids) assert.deepEqual(st.pos.cards[id], [at, 3], p.name + ' ' + id);
    assert.deepEqual(st.pos.av.p, [at, 3], p.name + ': how average');
  }
  await ppBoardTick(db, { now, regions: ['meridian', 'frostmarch'] });
  const avg = (await db.doc('ppBoard/avg').get()).data();
  assert.deepEqual(avg.rows.map(x => [x.nm, x.av]), [['Mediocra', 100], ['Lowe', 92], ['Highe', 86]]);
  const c0 = (await db.doc('ppBoard/c-0').get()).data();
  assert.equal(c0.th, 'mean'); for (const i of ['0', '1', '2', '3', '4']) assert.deepEqual(c0.cards[i].map(x => [x.nm, x.h]), [['Mediocra', 50], ['Lowe', 46], ['Highe', 57]], 'the nearest first');
});

test('the boards, the Regional Cup and its winner, the Hall of Champions: built on homeLive’s tick, each once', async () => {
  await wipe(); await clearChats('meridian', 'frostmarch', 'pp');
  const { ppBoardTick } = await import('../functions/parpari.js');
  const w = ppWeek(PP.S1) - 1, now = ppWeekStart(w) + 2 * H; await clockTo(now);
  const A = await player('Aurum', { s: weakIn(now) }), B = await player('Brine', { reg: 'frostmarch', s: strongIn(now) }), C = await player('Cinder', { s: strongIn(now) });
  await civic(A, { op: 'ppPlay', p: [0, 1] }); await civic(B, { op: 'ppPlay', p: [0, 1] }); await civic(C, { op: 'ppPlay', p: [0, 1] });
  await civic(A, { op: 'ppState' }); await civic(B, { op: 'ppState' }); await civic(C, { op: 'ppState' });
  const regions = ['meridian', 'frostmarch'];
  let out = await ppBoardTick(db, { now, regions });
  assert.equal(out.world, 3); assert.equal(out.regions, 2);
  const world = (await db.doc('ppBoard/world').get()).data();
  assert.equal(world.k, 0); assert.equal(world.w, w); assert.equal(world.rows.length, 3);
  assert.deepEqual(world.rows.map(r => r.s), [...world.rows.map(r => r.s)].sort((a, b) => b - a), 'the most Seals first');
  assert.deepEqual(Object.keys(world.rows[0]).filter(k => !['fk', 'v'].includes(k)).sort(), ['d', 'g', 'l', 'nm', 'rg', 's', 'ss', 'u', 'w'], 'nothing else of the record; ss is the season its Seals are of'); assert.ok(world.rows.every(r => r.ss === 0));
  assert.equal((await db.doc('ppBoard/groups').get()).data().g['0'].length, 3);
  const rm = (await db.doc('ppBoard/r-meridian').get()).data();
  assert.deepEqual(rm.rows.map(r => r.nm).sort(), ['Aurum', 'Cinder']);
  const c0 = (await db.doc('ppBoard/c-0').get()).data();
  assert.equal(c0.th, dayTh(now)); assert.equal(c0.d, ppDay(now)); assert.deepEqual(c0.hand, hand(now), 'the theme of the day’s cards');
  assert.ok(['0', '1', '2', '3', '4'].every(i => c0.cards[i].length === 3 && c0.cards[i].every(r => typeof r.h === 'number')));
  /* each card: the best number first, the highest on a Most card, the lowest on a Least one; Aurum (the worst) last */
  hand(now).forEach((id, i) => { const rows = c0.cards[String(i)], st = id.slice(0, -1); assert.equal(rows[2].nm, 'Aurum', id);
    assert.equal(rows[0].h, PP_FIGS.includes(st) ? ppVal(ppNums({ s: strongIn(now) }, null, now), st) : id.endsWith('+') ? 95 : 5, id); });
  /* the themes: the most wins in each this week */
  const th = (await db.doc('ppBoard/themes').get()).data();
  assert.equal(th.w, w); assert.equal(th.cup, ppCupTheme(w)); assert.deepEqual(Object.keys(th.th).sort(), [...PP_STD, 'saturnalia', 'golden', 'dark', 'mean', 'fence', 'subura'].sort());
  const won = th.th[dayTh(now)];
  assert.ok(won.length >= 1 && won.every(r => Array.isArray(r.tw) && r.tw[0] >= 1), 'the winners in the theme of the day');
  assert.ok(!won.some(r => r.nm === 'Aurum'), 'not Aurum, which won nothing');
  assert.deepEqual(won.map(r => r.tw[0]), [...won.map(r => r.tw[0])].sort((a, b) => b - a), 'the most wins first');
  const cup = (await db.doc('ppBoard/cup').get()).data();
  assert.equal(cup.w, w); assert.equal(cup.th, ppCupTheme(w)); assert.ok(cup.rows.some(r => r.rg === 'frostmarch' && r.q === false), 'under ten matches: not in the Cup yet');
  /* the regions are not counted again inside a quarter of an hour */
  out = await ppBoardTick(db, { now: now + 5 * 60000, regions });
  assert.equal(out.regions, undefined);
  /* the week turns: its Cup is won once, kept in the Hall and told */
  await db.doc(`ppCup/${w}-x`).set({ w, r: { meridian: { p: 12, w: 9 }, frostmarch: { p: 12, w: 3 } } });
  const next = ppWeekStart(w + 1) + H;
  out = await ppBoardTick(db, { now: next, regions });
  assert.equal(out.cup, 'meridian');
  const cups = (await db.doc('ppHall/cups').get()).data().list;
  assert.equal(cups.length, 1); assert.equal(cups[0].w, w); assert.equal(cups[0].rg, 'meridian'); assert.ok(cups[0].p >= 12);
  assert.equal((await lines('pp', 'cup')).length, 1); assert.equal((await lines('meridian', 'cup')).length, 0, 'not in the winner’s region'); assert.equal((await lines('frostmarch', 'cup')).length, 0);
  assert.equal((await db.doc('ppBoard/cup').get()).get('last.w'), w);
  out = await ppBoardTick(db, { now: next + 10 * 60000, regions });
  assert.equal(out.cup, undefined, 'once'); assert.equal((await db.doc('ppHall/cups').get()).data().list.length, 1);
  assert.equal((await db.doc('ppBoard/cup').get()).get('last.w'), w, 'last week’s table stays');
  /* the preseason ends: its champions in the Hall, the champion and each region's best told */
  const s1 = PP.S1 + H;
  out = await ppBoardTick(db, { now: s1, regions });
  assert.equal(out.hall, 0);
  const hall = (await db.doc('ppHall/s0').get()).data();
  assert.equal(hall.top.length, 3); assert.ok(hall.top.every(x => x.ss === 0), 'their Seals on the preseason’s ladder'); assert.ok([A.uid, B.uid, C.uid].includes(hall.top[0].u));
  assert.deepEqual(Object.keys(hall.rg).sort(), ['frostmarch', 'meridian']); assert.equal(hall.rg.frostmarch.nm, 'Brine');
  assert.deepEqual(hall.us.sort(), [A.uid, B.uid, C.uid].sort());
  const champ = (await lines('pp', 'champ')).sort((a, b) => a.t - b.t);
  assert.equal(champ.length, 2, 'the champion, and each region’s best under it'); assert.match(champ[0].x, /^The preseason of Par Pari has ended\. Its champion is /);
  assert.match(champ[1].x, /^Each region’s best in the preseason: /); assert.ok(champ[1].x.includes(`Brine (Frostmarch, ${hall.rg.frostmarch.s})`), champ[1].x); assert.match(champ[1].x, /\(Meridian Reach, \d+\)/);
  for (const rg of regions) assert.equal((await lines(rg, 'champ')).length, 0, 'nothing in ' + rg);
  assert.equal((await ppBoardTick(db, { now: s1 + 6 * 60000, regions })).hall, undefined, 'once');
  /* a closed account leaves the Hall and its lines */
  const { ppForget } = await import('../functions/parpari.js');
  await ppForget(db, B.uid);
  const h2 = (await db.doc('ppHall/s0').get()).data();
  assert.equal(h2.rg.frostmarch.nm, 'A former nation'); assert.ok(!h2.us.includes(B.uid));
  const left = await lines('pp', 'champ');
  assert.ok(left.length >= 1 && left.every(x => !/Brine/.test(x.x) && x.u !== B.uid), JSON.stringify(left.map(x => x.x)));
  assert.ok(left.some(x => x.x.includes(`A former nation (Frostmarch, ${hall.rg.frostmarch.s})`)), 'its place among the regions’ best stays, without its name');
});

test('the awards of the Porphyry ladder: at the season’s end each of the ten best has its place on its record, the first a free pack to choose, the second five days of the Club, once; a nation below Porphyry nothing; what the Shop could not give is tried again', async () => {
  await wipe(); await clearChats('meridian', 'pp');
  const { ppBoardTick, ppForget } = await import('../functions/parpari.js');
  const s1 = PP.S1 + H, regions = ['meridian'], P = 2100; await clockTo(s1);
  const [A, B, C, D] = await Promise.all(['Prima', 'Secunda', 'Tertia', 'Infra'].map(n => player(n)));
  const base = { ss: 0, at: PP.S1 - DAY, rg: 'meridian', w: 9, l: 2, d: 0, k: 0.5, g: PP_TOP };
  /* Prima has played in Season I already: its preseason is carried on (ls) */
  await setLadder(A, { ...base, nm: 'Prima', ss: 1, s: 940, g: 3, ls: { k: 0, g: PP_TOP, s: P + 900, w: 20, l: 3, d: 0 } });
  await setLadder(B, { ...base, nm: 'Secunda', s: P + 800 }); await setLadder(C, { ...base, nm: 'Tertia', s: P + 700 });
  await setLadder(D, { ...base, nm: 'Infra', s: P - 1, g: PP_TOP - 1 });
  /* nine more in Porphyry: the eleventh and twelfth win nothing. Two are level */
  const fill = Array.from({ length: 9 }, (_, i) => 'por-' + i), S = i => i === 1 ? P + 500 : P + 500 - i * 10;
  await Promise.all(fill.map((u, i) => db.doc('ppLadder/' + u).set({ ...base, nm: 'Filler ' + i, s: S(i) })));
  let out = await ppBoardTick(db, { now: s1, regions });
  assert.equal(out.hall, 0); assert.equal(out.awards, 10); assert.equal(out.shop, 2, 'the pack and the Club days');
  const aw = async u => (await db.doc('ppLadder/' + u).get()).get('aw');
  assert.deepEqual(await Promise.all([A.uid, B.uid, C.uid, ...fill].map(aw)), [{ 0: 1 }, { 0: 2 }, { 0: 3 }, { 0: 4 }, { 0: 4 }, { 0: 6 }, { 0: 7 }, { 0: 8 }, { 0: 9 }, { 0: 10 }, undefined, undefined], 'level Seals share a place');
  assert.equal(await aw(D.uid), undefined, 'not in Porphyry');
  assert.deepEqual((await db.doc('ppHall/s0').get()).data().top.map(r => r.aw), [1, 2, 3, 4, 4, 6, 7, 8, 9, 10]);
  /* the Shop's part */
  const prize = async p => (await db.doc('shopPrize/' + p.uid).get()).data(), shop = async p => (await db.doc('shop/' + p.uid).get()).data();
  assert.deepEqual(await prize(A), { pk: { 'pp-0': { at: s1 } } }); assert.equal((await shop(A)).pw, 1);
  assert.deepEqual(await prize(B), { d5: { 'pp-0': s1 } }); assert.equal((await shop(B)).vip.until, s1 + 5 * DAY); assert.equal((await shop(B)).pw, undefined);
  assert.equal(await prize(C), undefined);
  assert.equal((await db.doc('ppBoard/meta').get()).get('aq'), undefined, 'nothing left to give');
  /* the player's own page, and a match that writes the record whole */
  assert.deepEqual((await civic(A, { op: 'ppState' })).me.aw, { 0: 1 });
  await civic(A, { op: 'ppPlay', p: [0, 1] }); assert.deepEqual(await aw(A.uid), { 0: 1 }, 'a match keeps it');
  /* once only */
  out = await ppBoardTick(db, { now: s1 + 6 * 60000, regions });
  assert.equal(out.awards, undefined); assert.equal(out.shop, undefined); assert.deepEqual(await prize(A), { pk: { 'pp-0': { at: s1 } } });
  /* one the Shop could not give waits, and the next run gives it; one given already is not given again */
  await db.doc('ppBoard/meta').set({ aq: { k: 0, l: [{ u: C.uid, p: 2 }, { u: B.uid, p: 2 }] } }, { merge: true });
  out = await ppBoardTick(db, { now: s1 + 12 * 60000, regions });
  assert.equal(out.shop, 2); assert.deepEqual(await prize(C), { d5: { 'pp-0': s1 + 12 * 60000 } }); assert.deepEqual(await prize(B), { d5: { 'pp-0': s1 } });
  assert.equal((await db.doc('ppBoard/meta').get()).get('aq'), undefined);
  /* a closed account leaves the Hall; its place stays there without its name */
  await ppForget(db, B.uid);
  const top = (await db.doc('ppHall/s0').get()).data().top; assert.equal(top[1].nm, 'A former nation'); assert.equal(top[1].u, '');
});

test('ladders: the ranking opened at my place, paged both ways with shared places, another ladder to look at; challenges pay a bonus above, less below, nothing far below, and are refused where the matching would not meet', async () => {
  await wipe(); const now = PP.START + 9 * DAY + H; await clockTo(now);
  const day = ppDay(now), base = { ss: 0, at: now - H, rg: 'meridian', w: 1, l: 0, d: 0, k: 0.5 };
  const strongIn = th => handStats(ppThemeCards(th), true);
  const A = await player('Climber', { s: strongIn(dayTh(now)) });
  const [B, D, E, F, V] = await Promise.all(['Summit', 'Lowly', 'Floor', 'Friend', 'Vellumite'].map(n => player(n)));
  const put = (p, s, o = {}) => setLadder(p, { ...base, s, g: Math.floor(s / 300), nm: p.name, ...o });
  await Promise.all([put(A, 150, { al: 'al-ladder' }), put(B, 290), put(D, 150), put(E, 60), put(F, 200, { al: 'al-ladder' }), put(V, 700)]);
  await Promise.all([A, F].map(p => db.doc('allyOf/' + p.uid).set({ a: 'al-ladder' })));
  /* 24 nations level on 250 (no nation of their own: they can be seen, not met) */
  const fill = Array.from({ length: 24 }, (_, i) => 'fill-' + String(i).padStart(2, '0'));
  await Promise.all(fill.map(id => db.doc('ppLadder/' + id).set({ ...base, s: 250, g: 0, nm: 'Filler ' + id.slice(5) })));
  /* my place: the ten above me, me, those below; places counted on the whole ladder, level Seals sharing one */
  const r = await civic(A, { op: 'ppRank', at: 'me' });
  assert.equal(r.g, 0); assert.equal(r.at, 'me'); assert.equal(r.own, true); assert.equal(r.n, 29); assert.equal(r.up, true); assert.equal(r.down, false);
  const at = u => r.rows.findIndex(x => x.u === u), mine = r.rows[at(A.uid)];
  assert.equal(at(A.uid) >= PP.RANK_UP, true, 'ten nations above me first');
  assert.equal(mine.me, 1); assert.equal(mine.p, 27, '1 + 24 + 1 above me'); assert.equal(mine.win, undefined, 'no challenge of my own nation');
  assert.equal(r.rows[at(F.uid)].p, 26); assert.equal(r.rows[at(F.uid)].no, 'ally');
  assert.equal(r.rows[at(D.uid)].p, 27, 'level with me'); assert.equal(r.rows[at(E.uid)].p, 29);
  assert.equal(r.rows[0].p, 2, 'a filler: below Summit only'); assert.equal(r.rows[0].s, 250);
  assert.equal(r.rows[at(E.uid)].x, 0.1); assert.equal(r.rows[at(E.uid)].win, Math.round((ppGain(150, 60) + PP.FIRST_WIN) * 0.1), 'ninety below: a tenth of the win'); assert.equal(r.rows[at(E.uid)].loss, -ppLoss(150, 60));
  assert.deepEqual(r.me, { s: 150, g: 0, tickets: PP.TICKETS });
  /* more above: the rest of the fillers and Summit, its bonus at most ten */
  const first = r.rows[0], up = await civic(A, { op: 'ppRank', before: [first.s, first.u] });
  assert.equal(up.up, false); assert.equal(up.rows.length, 29 - r.rows.length, 'all the rest');
  assert.equal(up.rows[0].u, B.uid); assert.equal(up.rows[0].p, 1); assert.ok(up.rows.slice(1).every(x => x.p === 2 && x.s === 250));
  assert.equal(new Set([...up.rows, ...r.rows].map(x => x.u)).size, 29, 'every nation once, none twice');
  assert.equal(up.rows[0].b, 10); assert.equal(up.rows[0].win, Math.min(PP.WIN_MAX, ppGain(150, 290)) + PP.FIRST_WIN + 10); assert.equal(up.rows[0].loss, -ppLoss(150, 290));
  /* from the top, then on down */
  const top = await civic(A, { op: 'ppRank' });
  assert.equal(top.at, 'top'); assert.equal(top.n, 29); assert.equal(top.rows.length, PP.RANK); assert.equal(top.down, true); assert.equal(top.rows[0].u, B.uid);
  const last = top.rows.at(-1), t2 = await civic(A, { op: 'ppRank', g: 0, after: [last.s, last.u] });
  assert.equal(t2.up, true); assert.equal(t2.down, false); assert.equal(t2.rows.length, 29 - PP.RANK);
  assert.equal(new Set([...top.rows, ...t2.rows].map(x => x.u)).size, 29);
  assert.deepEqual(t2.rows.map(x => x.p), t2.rows.map(x => x.s === 200 ? 26 : x.s === 150 ? 27 : x.s === 60 ? 29 : 2), 'places go on from the page above');
  /* another ladder: at its top, to look at */
  const vel = await civic(A, { op: 'ppRank', g: 2, at: 'me' });
  assert.equal(vel.at, 'top'); assert.equal(vel.own, false); assert.equal(vel.n, 1);
  assert.deepEqual(vel.rows.map(x => [x.u, x.p, x.win, x.no]), [[V.uid, 1, undefined, undefined]]);
  /* refused: myself, another ladder, an ally, a nation with no nation, a bad id */
  const ch = (foe, th) => civic(A, { op: 'ppPlay', th, p: [0, 1], foe });
  for (const [foe, why] of [[A.uid, 'self'], [V.uid, 'group'], [F.uid, 'ally'], ['nobody-here', 'gone'], ['a/b', 'gone']]) await assert.rejects(ch(foe), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY[why][1], why);
  await assert.rejects(ch(fill[3]), e => e.code === 'pp_foe' && /cannot be challenged just now/.test(e.message), 'a nation the match cannot read');
  assert.equal((await ladder(A)).dn, undefined, 'none of them played');
  /* Summit, 140 above: the win, the first win and the bonus of ten */
  const r1 = await ch(B.uid, dayTh(now));
  assert.equal(r1.match.win, 'a'); assert.equal(r1.match.ch, 1); assert.equal(r1.match.cb, 10); assert.equal(r1.match.cx, undefined);
  assert.equal(r1.match.B.u, B.uid); assert.equal(r1.match.npc, undefined);
  assert.equal(r1.match.A.d, ppGain(150, 290) + PP.FIRST_WIN + 10); assert.equal(r1.match.A.fw, 1);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(r1.match.id)).get()).data();
  assert.equal(ln.ch, 1); assert.equal(ln.x, `Climber (Meridian Reach) challenged Summit (Meridian Reach) in Par Pari, ${ppThemeIn(dayTh(now))}: won ${r1.match.sa}–${r1.match.sb}.`);
  assert.equal((await civic(A, { op: 'ppState' })).matches[0].ch, 1, 'the list says so');
  assert.equal((await civic(B, { op: 'ppState' })).matches[0].ch, 1, 'and the defender’s');
  await assert.rejects(ch(B.uid, r1.offer[0].k), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.met[1], 'met today');
  const again = await civic(A, { op: 'ppRank' });
  assert.equal(again.rows[0].u, B.uid); assert.equal(again.rows[0].no, 'met'); assert.equal(again.rows[0].win, undefined);
  /* Lowly, fifty below: half the win (the first win had) */
  const s1 = (await ladder(A)).s;
  assert.equal(s1, 150 + r1.match.A.d);
  let th = r1.offer[0].k; await stats(A, strongIn(th));
  const r2 = await ch(D.uid, th);
  assert.equal(r2.match.win, 'a'); assert.equal(r2.match.cx, 0.5); assert.equal(r2.match.cb, undefined);
  assert.equal(r2.match.A.d, Math.round(ppGain(s1, 150) * 0.5)); assert.equal(r2.match.A.fw, undefined);
  /* Floor, far below: nothing, the run of wins all the same */
  th = r2.offer[0].k; await stats(A, strongIn(th));
  const r3 = await ch(E.uid, th);
  assert.equal(r3.match.win, 'a'); assert.equal(r3.match.cx, 0); assert.equal(r3.match.A.d, 0);
  const L = await ladder(A);
  assert.equal(L.s, s1 + r2.match.A.d); assert.equal(L.w, 4); assert.equal(L.st, 3); assert.equal(L.dn, 3); assert.equal(L.fw, day);
  const LB = await ladder(B);
  assert.equal(LB.s, 290 - Math.round(ppLoss(290, 150) / 2), 'the defender as ever');
});

test('the draw: Find a match draws five of the group face down and the Lot turns one over, kept until the match; one free swap; the match is played against the nation turned over, or another of the draw when it can no longer be met', async () => {
  await wipe(); const now = PP.START + 6 * DAY + 2 * H; await clockTo(now);
  const A = await player('Drawer'), others = [];
  for (const nm of ['Dove', 'Dune', 'Dusk']) others.push(await player(nm));
  const ids = new Set(others.map(p => p.uid));
  /* three nations of Paper in the matching (they have played), Drawer with 150 Seals */
  for (const p of others) await db.doc('ppLadder/' + p.uid).set({ nm: p.name, rg: 'meridian', s: 120, g: 0, at: now - H, k: Math.random(), ss: 0, w: 2, l: 1 });
  await db.doc('ppLadder/' + A.uid).set({ nm: A.name, rg: 'meridian', s: 150, g: 0, at: now - H, k: Math.random(), ss: 0 });
  await rejects(civic(A, { op: 'ppSwap' }), 'pp_draw');
  const f1 = (await civic(A, { op: 'ppFind' })).draw;
  assert.equal(f1.n, PP.DRAW); assert.equal(f1.sw, PP.SWAPS); assert.equal(f1.cards.length, 1);
  const c1 = f1.cards[0];
  assert.ok(ids.has(c1.u), 'a player’s nation is turned over first');
  assert.equal(c1.nm, others.find(p => p.uid === c1.u).name); assert.equal(c1.gn, 'Paper II'); assert.equal(c1.s, 120); assert.equal(c1.w, 2); assert.equal(c1.l, 1); assert.equal(c1.rg, 'meridian');
  assert.equal(c1.win, ppGain(150, 120) + PP.FIRST_WIN); assert.equal(c1.fw, 1); assert.equal(c1.loss, -ppLoss(150, 120));
  const H1 = (await db.doc('ppHand/' + A.uid).get()).data().dr;
  assert.equal(H1.p.length, PP.DRAW); assert.equal(H1.p.filter(t => !t.npc).length, 3, 'the three of the group, computer nations in the other places');
  assert.ok(H1.p.filter(t => t.npc).every(t => /^npc-/.test(t.u)));
  assert.deepEqual((await civic(A, { op: 'ppFind' })).draw, f1, 'Find again: the same draw');
  assert.deepEqual((await civic(A, { op: 'ppState' })).draw, f1, 'and the state has it');
  /* a defence chosen meanwhile keeps the draw (it shares the record): no new draw by the back door */
  const th0 = (await civic(A, { op: 'ppState' })).offer[1].k;
  await civic(A, { op: 'ppDefend', th: th0, p: [0, 2] });
  assert.deepEqual((await civic(A, { op: 'ppFind' })).draw, f1, 'the draw kept after a defence is chosen');
  await civic(A, { op: 'ppDefend', th: th0, p: null });
  assert.deepEqual((await civic(A, { op: 'ppState' })).def.f, {}, 'and a defence taken back is gone, the draw still kept');
  assert.deepEqual((await civic(A, { op: 'ppFind' })).draw, f1);
  /* the swap: another of the group, the first one face up beside it */
  const f2 = (await civic(A, { op: 'ppSwap' })).draw;
  assert.equal(f2.sw, 0); assert.equal(f2.cards.length, 2); assert.equal(f2.cards[0].u, c1.u);
  const c2 = f2.cards[1];
  assert.ok(ids.has(c2.u) && c2.u !== c1.u, 'another player’s nation');
  await rejects(civic(A, { op: 'ppSwap' }), 'pp_swap');
  /* played against the one turned over */
  const st = await civic(A, { op: 'ppState' });
  const r = await civic(A, { op: 'ppPlay', th: st.offer[0].k, p: [0, 1] });
  assert.equal(r.match.B.u, c2.u); assert.equal(r.match.npc, undefined);
  assert.equal((await civic(A, { op: 'ppState' })).draw, undefined, 'the draw lapsed with the match');
  /* the next draw: a new one, without the nation met today */
  const f3 = (await civic(A, { op: 'ppFind' })).draw;
  assert.equal(f3.cards.length, 1); assert.equal(f3.sw, PP.SWAPS);
  assert.notEqual(f3.cards[0].u, c2.u); assert.ok(ids.has(f3.cards[0].u));
  assert.equal((await db.doc('ppHand/' + A.uid).get()).data().dr.p.filter(t => !t.npc).length, 2);
  /* the nation turned over has since defended twelve times: the other one of the group stands in */
  await db.doc('ppLadder/' + f3.cards[0].u).set({ df: PP.ATTACKS, dd: ppDay(now) }, { merge: true });
  const r2 = await civic(A, { op: 'ppPlay', th: (await civic(A, { op: 'ppState' })).offer[0].k, p: [0, 1] });
  assert.ok(ids.has(r2.match.B.u) && r2.match.B.u !== f3.cards[0].u && r2.match.B.u !== c2.u, 'the third nation of the group');
  /* nobody of the group left to meet: five computer nations, at half the Seals */
  const f4 = (await civic(A, { op: 'ppFind' })).draw;
  assert.equal(f4.cards[0].npc, 1); assert.ok(/^npc-/.test(f4.cards[0].u)); assert.ok(f4.cards[0].nm);
  const L = await ladder(A);
  assert.equal(f4.cards[0].win, ppSettle(L, { role: 'a', res: 'w', opp: L.s, npc: true, now }).d, 'half a win, as the match would pay it');
  assert.ok(f4.cards[0].win < ppGain(L.s, L.s) + PP.FIRST_WIN);
  const f5 = (await civic(A, { op: 'ppSwap' })).draw;
  assert.equal(f5.cards[1].npc, 1); assert.notEqual(f5.cards[1].u, f4.cards[0].u);
  const r3 = await civic(A, { op: 'ppPlay', th: (await civic(A, { op: 'ppState' })).offer[0].k, p: [0, 1] });
  assert.equal(r3.match.npc, 1); assert.equal(r3.match.B.u, f5.cards[1].u, 'the computer nation turned over');
  /* the day's matches all played: nothing to draw */
  await db.doc('ppLadder/' + A.uid).set({ dn: PP.TICKETS, dd: ppDay(now) }, { merge: true });
  await rejects(civic(A, { op: 'ppFind' }), 'pp_tickets');
  await rejects(civic(A, { op: 'ppSwap' }), 'pp_tickets');
});

test('the staff portal’s counters and the records: every match counted as it is played, the older ones once; the bests kept and boarded; a closed account leaves the upsets', async () => {
  await wipe(); const now = PP.START + 12 * DAY + 2 * H; await clockTo(now);
  const { ppHealth, ppBoardTick, ppForget } = await import('../functions/parpari.js');
  const A = await player('Counter', { s: strongIn(now) }), B = await player('Countee', { s: weakIn(now) });
  await setLadder(A, { s: 40, ss: 0, g: 0, nm: 'Counter', rg: 'meridian', k: 0.5, at: now - H });
  await setLadder(B, { s: 250, ss: 0, g: 0, nm: 'Countee', rg: 'meridian', k: 0.4, at: now - H });
  /* three matches from before the counters began (no sc), the day before: A beat B, 210 Seals above it, twice */
  const d0 = now - DAY, old = (t, win, Ad, Bd) => db.collection('ppMatch').add({ w: ppWeek(t), t, th: 'legion', pl: [A.uid, B.uid], c: [], sa: 3, sb: 2, win,
    A: { u: A.uid, nm: 'Counter', rg: 'meridian', s: 40, d: Ad }, B: { u: B.uid, nm: 'Countee', rg: 'meridian', s: 250, d: Bd } });
  await old(d0, 'a', 30, -12); await old(d0 + 60000, 'a', 28, -11); await old(d0 + 120000, 'b', -10, 5);
  let h = await ppHealth(db, { now });
  assert.equal(h.bf.n, 3, 'the three older matches counted once'); assert.ok(h.from > 0);
  const y = h.days.find(x => x.d === ppDay(d0)).c;
  assert.deepEqual([y.m, y.p1, y.nw, y.aw, y.bw, y.ap, y.am, y.bp, y.bm, y.us, y.th.legion], [3, 1, 1, 2, 1, 58, 10, 5, 23, 2, 3]);
  let L = await ladder(A);
  assert.deepEqual([L.bd, L.bdd, L.bu, L.bux.n, L.bux.u], [2, ppDay(d0), 210, 'Countee', B.uid], 'the bests from the older matches');
  assert.equal(h.groups[0].n, 2, 'two nations in Paper this season'); assert.equal(h.nations.all, 2);
  assert.equal(h.names.g[7], 'Porphyry'); assert.equal(h.top, 2100); assert.equal(h.days[0].d, ppDay(now));
  /* a match now: counted as it is played, with sc on the match */
  await civic(A, { op: 'ppFind' });
  const r = await civic(A, { op: 'ppPlay', p: [0, 1] });
  assert.equal(r.match.B.u, B.uid); assert.equal(r.match.win, 'a'); assert.equal(r.sx, undefined, 'the counters’ flags stay on the server');
  assert.equal((await db.doc('ppMatch/' + r.match.id).get()).get('sc'), 1);
  const shards = (await db.collection('ppStat').where('d', '==', ppDay(now)).get()).docs.filter(x => !x.id.endsWith('-bf'));
  assert.equal(shards.length, 1); assert.match(shards[0].id, new RegExp(`^${ppDay(now)}-[0-7]$`));
  h = await ppHealth(db, { now });
  assert.equal(h.bf.n, 3, 'the older matches are not counted again');
  const t0 = h.days.find(x => x.d === ppDay(now)).c;
  assert.deepEqual([t0.m, t0.p1, t0.aw, t0.n, t0.sw, t0.si].map(v => v || 0), [1, 1, 1, 0, 0, 0], 'a count still at nought is not written');
  assert.equal(h.days.find(x => x.d === ppDay(d0)).c.m, 3);
  L = await ladder(A);
  assert.deepEqual([L.dw, L.bd], [1, 2], 'today’s attacks won; the best day stays');
  /* the records board: a record counts from PP.REC_MIN */
  await setLadder(A, { bs: 4, bsd: ppDay(d0) });
  await ppBoardTick(db, { now, regions: ['meridian'] });
  const rec = (await db.doc('ppBoard/records').get()).data();
  assert.deepEqual(rec.run.map(x => [x.u, x.r, x.dy]), [[A.uid, 4, ppDay(d0)]]);
  assert.deepEqual(rec.day, [], 'two wins in a day: not yet a record');
  assert.deepEqual(rec.upset.map(x => [x.u, x.r, x.fo]), [[A.uid, 210, 'Countee']]);
  /* a closed account: its name leaves the upsets of others */
  await ppForget(db, B.uid);
  L = await ladder(A);
  assert.deepEqual([L.bux.n, L.bux.u, L.bu], ['A former nation', '', 210]);
});

test('the figures’ cards: the page’s figures from the save and the Bureau’s rating (a union’s, its issuer’s), a match on one, a defence chosen for a theme’s older cards set aside', async () => {
  await wipe(); const now = PP.START + 5 * DAY + 2 * H; await clockTo(now);
  const { ppNums, ppVal, PP_FIGS, PP_DECK, PP_THEME } = await import('../functions/parpari-core.js');
  const extra = { policies: { priceCaps: true, minimumWage: true }, budget: { welfare: 30, admin: 10, edu: 10 } };
  const A = await player('Figland', { s: STATS(60), extra }), I = await player('Issuerland'), M = await player('Memberland', { extra: { cuu: { a: I.uid, t: now - DAY } } });
  /* the issuer has taken Memberland into its union (cuo); the Bureau rates Figland 61.5, the issuer 88, the member's old currency 12 */
  const Is = await db.doc('nations/' + I.uid).get(), Ij = JSON.parse(Is.get('j'));
  await Is.ref.update({ j: JSON.stringify({ ...Ij, cuo: { [M.uid]: now - 2 * DAY } }) });
  await db.doc('fx/meridian').set({ v: 1, day: '2026-12-19', t: now, j: JSON.stringify({ u: 'Meridian', n: { [A.uid]: { p: 61.5 }, [I.uid]: { p: 88 }, [M.uid]: { p: 12 } } }) });
  try {
    /* a defence chosen for the Treasury before its cards changed (no fz) is set aside; the Legion's stands */
    await db.doc('ppHand/' + A.uid).set({ f: { treasury: [0, 1], legion: [0, 1] }, t: now - DAY });
    const st = await civic(A, { op: 'ppState' }), want = ppNums({ s: STATS(60), ...extra }, 61.5, now);
    for (const k of PP_FIGS) assert.equal(st.fig[k], ppVal(want, k), 'the page’s ' + k);
    assert.equal(st.fig.prest, 61.5, 'the Bureau’s rating');
    assert.deepEqual(st.def.f, { legion: [0, 1] }); assert.deepEqual(st.def.old, ['treasury']);
    const sm = await civic(M, { op: 'ppState' });
    assert.equal(sm.fig.prest, 88, 'a union’s member: its issuer’s rating');
    assert.equal((await civic(I, { op: 'ppState' })).fig.prest, 88);
    /* chosen again: kept for the Treasury's cards as they are now (fz) */
    const d = await civic(A, { op: 'ppDefend', th: 'treasury', p: [0, 4] });
    assert.deepEqual(d.def.f, { legion: [0, 1], treasury: [0, 4] });
    const H1 = (await db.doc('ppHand/' + A.uid).get()).data();
    assert.deepEqual(H1.fz, { legion: 1, treasury: PP_THEME.treasury.v });
    assert.equal((await civic(A, { op: 'ppState' })).def.old, undefined);
    /* a match in the Forum (Meridian's home theme): Most Popular Consuls is played on Figland's approval */
    const fh = ppThemeCards('forum'), i = fh.indexOf('appr+');
    const r = await civic(A, { op: 'ppPlay', th: 'forum', p: [i, i === 0 ? 1 : 0].sort((x, y) => x - y) });
    const c = r.match.c.find(x => x.c === 'appr+');
    assert.equal(c.va, ppVal(want, 'appr'), 'the attacker’s approval');
    const L = await ladder(A);
    assert.equal(Object.keys(L.v).join(), PP_DECK.join(), 'the ladder record keeps the whole deck');
    assert.equal(L.v.prest, 61.5); assert.equal(L.v.infl, ppVal(want, 'infl'));
  } finally { await db.doc('fx/meridian').delete(); }
});

test('the Pot: filled by the wins in a row, cashed in once, with a promotion told and the old draw gone; emptied by a loss; full, paid with the match; a guest’s above Vellum, as far as Porphyry; the comeback; counted for the staff', async () => {
  await wipe(); await clearChats('meridian', 'frostmarch', 'pp');
  const now = PP.START + 16 * DAY + 2 * H, today = ppDay(now); await clockTo(now);
  const { ppHealth } = await import('../functions/parpari.js');
  const A = await player('Potter'), B = await player('Kiln'), base = { ss: 0, rg: 'meridian', at: now - H, dd: today, fw: today };
  /* A and B on the ladder; A meets B in the first theme offered, and wins (or loses) every card of it */
  const meet = async (o, won = true) => {
    await setLadder(A, { ...base, nm: 'Potter', k: 0.5, mt: [], ...o }); await setLadder(B, { ...base, nm: 'Kiln', k: 0.4, s: o.s, g: o.g, df: 0, mt: [] });
    const th = (await civic(A, { op: 'ppState' })).offer[0].k, ids = ppThemeCards(th);
    await stats(A, handStats(ids, won)); await stats(B, handStats(ids, !won));
    const r = await civic(A, { op: 'ppPlay', th, p: [0, 1] });
    assert.equal(r.match.B.u, B.uid); assert.equal(r.match.win, won ? 'a' : 'b'); return r;
  };
  await rejects(civic(A, { op: 'ppCash' }), 'pp_pot');
  let r = await meet({ s: 100, g: 0 });
  assert.deepEqual(r.match.A.pot, { a: 2, t: 2 }); assert.equal(r.match.A.rn, undefined, 'one win is no run'); assert.deepEqual([r.me.pt, r.me.pn, r.me.lr], [2, 1, 0]); assert.equal(r.match.B.pot, undefined);
  r = await meet({ s: 100, g: 0 });
  assert.deepEqual(r.match.A.pot, { a: 4, t: 6 }); assert.equal(r.match.A.rn, 2); assert.equal((await db.doc('ppMatch/' + r.match.id).get()).get('A.pot.t'), 6, 'and on the match kept');
  /* cashed in: asked twice at once, paid once */
  const s0 = (await ladder(A)).s, two = await Promise.allSettled([civic(A, { op: 'ppCash' }), civic(A, { op: 'ppCash' })]);
  assert.deepEqual(two.map(x => x.status).sort(), ['fulfilled', 'rejected']); assert.equal(two.find(x => x.status === 'rejected').reason.code, 'pp_pot');
  const c = two.find(x => x.status === 'fulfilled').value; assert.equal(c.d, 6); assert.equal(c.up, undefined); assert.deepEqual([c.me.s, c.me.pt, c.me.pn, c.me.st], [s0 + 6, 0, 0, 2], 'the run goes on');
  let L = await ladder(A); assert.deepEqual([L.s, L.pt, L.pn, L.st], [s0 + 6, 0, 0, 2]);
  /* the draw's card says what a win puts in; a promotion by the Pot: the group, the shield, the shout-out, and no old draw */
  await setLadder(A, { s: 590, g: 1, pt: 20, pn: 4, st: 4, mt: [], sh: 0 }); await setLadder(B, { s: 590, g: 1, df: 0 });
  assert.deepEqual((await civic(A, { op: 'ppFind' })).draw.cards[0].pot, { a: 10, t: 30 });
  assert.ok((await db.doc('ppHand/' + A.uid).get()).get('dr'));
  const u = await civic(A, { op: 'ppCash' }); assert.equal(u.up, 1); assert.deepEqual([u.d, u.me.s, u.me.g, u.me.sh], [20, 610, 2, PP.SHIELD]);
  L = await ladder(A); assert.deepEqual([L.g, L.top], [2, 2]); assert.equal((await db.doc('ppHand/' + A.uid).get()).get('dr'), undefined);
  assert.deepEqual((await lines('pp', 'up')).filter(x => x.u === A.uid).map(x => x.x), ['Potter (Meridian Reach) moved up to Vellum.']); assert.equal((await lines('meridian', 'up')).length, 0);
  /* a loss empties it; the third in a row makes the next win a comeback, on the card and in the match */
  r = await meet({ s: 300, g: 1, pt: 20, pn: 4, st: 4, lr: 0, sh: 0 }, false);
  assert.deepEqual(r.match.A.pot, { x: 20 }); assert.deepEqual([r.me.pt, r.me.pn, r.me.lr, r.me.st], [0, 0, 1, 0]);
  await setLadder(A, { s: 300, g: 1, lr: 3, mt: [] }); await setLadder(B, { s: 300, g: 1, df: 0 });
  assert.equal((await civic(A, { op: 'ppFind' })).draw.cards[0].bk, 1);
  r = await meet({ s: 300, g: 1, lr: 3 }); assert.equal(r.match.A.bk, 1); assert.equal(r.match.A.d, ppGain(300, 300) + PP.COME_BONUS); assert.equal(r.me.lr, 0);
  /* the seventh in a row: full, and paid with the match */
  r = await meet({ s: 300, g: 1, pt: 42, pn: 6, st: 6 });
  assert.deepEqual(r.match.A.pot, { a: 8, t: 0, p: 50 }); assert.equal(r.match.A.rn, 7); assert.equal(r.match.A.d, ppGain(300, 300) + 50); assert.deepEqual([r.me.pt, r.me.pn], [0, 0]);
  /* a guest nation: all of it, out of Vellum and into Porphyry (VIT-JJ6NG: until 26 December 2026 it stopped at 899 Seals) */
  const G = await player('Guestpot', { linked: false });
  await setLadder(G, { ...base, nm: 'Guestpot', gu: 1, k: 0.3, s: 890, g: 2, pt: 20, pn: 4 });
  const g = await civic(G, { op: 'ppCash' }); assert.deepEqual([g.d, g.up, g.me.s, g.me.gn, g.me.pt], [20, 1, 910, 'Bronze III', 0]);
  await setLadder(G, { s: 2090, g: 6, pt: 20, pn: 4 });
  const top = await civic(G, { op: 'ppCash' }); assert.deepEqual([top.d, top.up, top.me.s, top.me.gn], [20, 1, 2110, 'Porphyry']); assert.equal((await ladder(G)).g, 7);
  /* the staff page's counts: four Pots cashed in, 66 Seals, three promotions by it */
  const day = (await ppHealth(db, { now })).days.find(x => x.d === today).c; assert.deepEqual([day.pc, day.ps, day.up], [4, 6 + 20 + 20 + 20, 3]);
  /* a new season: empty, for a nation that did not cash in */
  await setLadder(A, { pt: 30, pn: 5 }); await clockTo(PP.S1 + H);
  assert.equal((await civic(A, { op: 'ppState' })).me.pt, 0); await rejects(civic(A, { op: 'ppCash' }), 'pp_pot');
});

test('friendly matches: any player’s nation in any of the twelve themes, an ally or one not on the ladder; nothing counted on either side; ten a day; not met in a ranked match that day or the next', async () => {
  await wipe(); const now = PP.START + 9 * DAY + H; await clockTo(now);
  const day = ppDay(now), themes = PP_STD.filter(t => t !== dayTh(now)), th = themes[0], s = handStats(ppThemeCards(th), true);
  const A = await player('Amicus', { s }), B = await player('Bonamy', { reg: 'frostmarch' }), C = await player('Comrade');
  await Promise.all([A, B].map(p => db.doc('allyOf/' + p.uid).set({ a: 'al-friends' })));
  assert.equal((await civic(A, { op: 'ppState' })).fr, PP.FRIENDLY);
  const fr = (o = {}) => civic(A, { op: 'ppFriendly', foe: B.uid, th, p: [0, 1], ...o });
  /* an ally of another region, neither of them on the ladder yet */
  const r = await fr(), m = r.match;
  assert.equal(m.fr, 1); assert.equal(m.win, 'a'); assert.equal(m.th, th); assert.equal(m.A.d, 0); assert.equal(m.B.d, 0); assert.equal(m.B.u, B.uid); assert.equal(m.B.rg, 'frostmarch');
  assert.equal(m.sc, undefined); assert.equal(m.A.fw, undefined, 'no first win of the day'); assert.equal(m.A.pot, undefined); assert.equal(r.fr, PP.FRIENDLY - 1); assert.equal(r.me, undefined);
  assert.equal(await ladder(A), undefined, 'no ladder record from it'); assert.equal(await ladder(B), undefined);
  assert.equal((await db.doc('rchat/pp/chat/' + ppLineId(m.id)).get()).exists, false, 'no line in the chat');
  assert.equal((await db.collection('ppCup').get()).size, 0, 'nothing for the Cup');
  const stat = (await db.collection('ppStat').where('d', '==', day).get()).docs.map(d => d.get('c') || {});
  assert.equal(stat.reduce((n, c) => n + (c.fr || 0), 0), 1, 'counted for the staff'); assert.equal(stat.reduce((n, c) => n + (c.m || 0), 0), 0, 'not among the matches');
  /* both see it, the other nation's marked new */
  const sa = await civic(A, { op: 'ppState' }), sb = await civic(B, { op: 'ppState' });
  assert.equal(sa.fr, PP.FRIENDLY - 1); assert.equal(sa.me.tickets, PP.TICKETS, 'no match of the day'); assert.equal(sa.me.w, 0);
  assert.equal(sa.matches[0].fr, 1); assert.equal(sa.matches[0].res, 'w'); assert.equal(sa.matches[0].them.u, B.uid);
  assert.equal(sb.matches[0].fr, 1); assert.equal(sb.matches[0].res, 'l'); assert.equal(sb.matches[0].av, undefined, 'no revenge for a friendly'); assert.equal(sb.unseen, 1); assert.equal(sb.fr, PP.FRIENDLY);
  await rejects(civic(B, { op: 'ppPlay', th: dayTh(now), p: [0, 1], rv: m.id }), 'pp_revenge');
  /* the ranked record of a nation that has one stays as it was, and it is not met in a ranked match the same day */
  const base = { ss: 0, at: now - H, rg: 'meridian', w: 1, l: 0, d: 0, k: 0.5, s: 150, g: 0 };
  await setLadder(A, { ...base, nm: 'Amicus' }); await setLadder(C, { ...base, nm: 'Comrade' });
  const before = [await ladder(A), await ladder(C)];
  await fr({ foe: C.uid }); await fr({ foe: C.uid, th: themes[1] });
  assert.deepEqual([await ladder(A), await ladder(C)], before, 'nothing on either record');
  await assert.rejects(civic(A, { op: 'ppPlay', th: dayTh(now), p: [0, 1], foe: C.uid }), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.friend[1]);
  assert.equal((await civic(A, { op: 'ppRank' })).rows.find(x => x.u === C.uid).no, 'friend');
  assert.equal((await civic(A, { op: 'ppFind' })).draw.cards[0].npc, 1, 'nor drawn: nobody else is in the group');
  assert.equal((await civic(A, { op: 'ppPlay', th: dayTh(now), p: [0, 1] })).match.npc, 1);
  /* refused: a theme that is not one of the twelve, one card, itself, a nation that is not there */
  await rejects(fr({ th: 'golden' }), 'pp_theme'); await rejects(fr({ th: '' }), 'pp_theme'); await rejects(fr({ p: [0] }), 'pp_picks');
  for (const [foe, why] of [[A.uid, 'self'], ['nobody-here', 'off'], ['a/b', 'off']]) await assert.rejects(fr({ foe }), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY[why][1], why);
  /* the nation of the next ranked match is played first */
  const D = await player('Drawn'); await setLadder(D, { ...base, nm: 'Drawn' });
  assert.equal((await civic(A, { op: 'ppFind' })).draw.cards[0].u, D.uid);
  await assert.rejects(fr({ foe: D.uid }), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.next[1]);
  /* ten a day */
  await db.doc('ppHand/' + A.uid).set({ fm: { d: day, u: Array(PP.FRIENDLY).fill(B.uid) } }, { merge: true });
  await rejects(fr(), 'pp_friendly'); assert.equal((await civic(A, { op: 'ppState' })).fr, 0);
  await clockTo(now + DAY);
  assert.equal((await civic(A, { op: 'ppState' })).fr, PP.FRIENDLY, 'ten more the next day');
  assert.equal((await fr()).fr, PP.FRIENDLY - 1);
  /* a friendly five minutes before midnight, and a challenge ten minutes later: still refused, until the midnight after */
  const night = PP.START + 12 * DAY - 300000; await clockTo(night); await fr({ foe: C.uid });
  await clockTo(night + 600000); await setLadder(C, { at: night });
  const go = () => civic(A, { op: 'ppPlay', th: dayTh(night + 600000), p: [0, 1], foe: C.uid });
  await assert.rejects(go(), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.friend[1]);
  assert.equal((await civic(A, { op: 'ppRank' })).rows.find(x => x.u === C.uid).no, 'friend');
  await fr(); await assert.rejects(go(), e => e.code === 'pp_foe', 'another friendly in between forgets nobody');
  await clockTo(night + 600000 + DAY);
  assert.equal((await civic(A, { op: 'ppPlay', th: dayTh(night + 600000 + DAY), p: [0, 1], foe: C.uid })).match.B.u, C.uid);
});

test('the older losses: a match lost before the twenty of the list is found again for its seven days, whatever was played since', async () => {
  await wipe(); const now = PP.START + 9 * DAY + H; await clockTo(now);
  const base = { ss: 0, at: now - H, rg: 'meridian', w: 1, l: 0, d: 0, k: 0.5, s: 150, g: 0 };
  const A = await player('Avenger', { s: weakIn(now) }), B = await player('Bully', { s: strongIn(now) });
  await setLadder(A, { ...base, nm: 'Avenger', rvm: ['taken'] }); await setLadder(B, { ...base, nm: 'Bully' });
  const side = (u, nm) => ({ u, nm, rg: 'meridian', s: 150, d: 0, g: 0 }), put = l => { const b = db.batch(); for (const [id, t, o] of l) b.set(db.doc('ppMatch/' + id), { w: 0, t, th: PP_STD[0], pl: [A.uid, B.uid], A: side(A.uid, 'Avenger'), B: side(B.uid, 'Bully'), c: [], sa: 1, sb: 3, win: 'b', ...o }); return b.commit(); };
  const st0 = await civic(A, { op: 'ppState' }); assert.equal(st0.older, undefined, 'a list that is not full holds them all');
  /* 20 wins on the list, 130 more behind it, and the losses behind those */
  await put(Array.from({ length: 150 }, (_, i) => ['won' + i, now - 1000 - i * 60000, { win: 'a', sa: 3, sb: 1 }]));
  await put([['lost3', now - 3 * DAY, {}], ['lost7', now - 7 * DAY + H, {}], ['late', now - 7 * DAY - 1, {}], ['friendly', now - 2 * DAY, { fr: 1 }], ['taken', now - 2 * DAY - 1, {}], ['npc', now - 2 * DAY - 2, { npc: 1, B: { ...side('npc-x', 'Computer'), npc: 1 }, pl: [A.uid] }], ['other', now - DAY, { pl: [B.uid] }]]);
  const st = await civic(A, { op: 'ppState' });
  assert.equal(st.matches.length, 20); assert.ok(st.matches.every(m => !m.av)); assert.equal(st.older, now - 1000 - 19 * 60000);
  const r = await civic(A, { op: 'ppLost', t: st.older });
  assert.deepEqual(r.rows.map(m => m.id), ['lost3', 'lost7']); assert.equal(r.next, 0); assert.deepEqual([r.rows[0].av, r.rows[0].res, r.rows[0].them.u, r.rows[0].seen], [1, 'l', B.uid, true]);
  /* a loss among the first hundred: answered at once, with where to go on from */
  await put([['lost0', now - 1000 - 50 * 60000 - 1, {}]]);
  const p1 = await civic(A, { op: 'ppLost', t: st.older }), p2 = await civic(A, { op: 'ppLost', t: p1.next });
  assert.deepEqual(p1.rows.map(m => m.id), ['lost0']); assert.ok(p1.next > now - DAY && p1.next < st.older); assert.deepEqual(p2.rows.map(m => m.id), ['lost3', 'lost7']); assert.equal(p2.next, 0);
  /* with no time, or one that is none, from now */
  for (const t of [undefined, 'x', -5, null]) assert.deepEqual((await civic(A, { op: 'ppLost', ...(t === undefined ? {} : { t }) })).rows.map(m => m.id), ['lost0']);
  /* B lost the 150 A won: twenty an answer, each once, to the last, with none of those it won itself */
  const all = []; let t = now, n = 0; while (t && n++ < 12) { const x = await civic(B, { op: 'ppLost', t }); assert.ok(x.rows.length <= 20 && x.rows.every(m => m.res === 'l' && m.them.u === A.uid)); all.push(...x.rows.map(m => m.id)); t = x.next; }
  assert.equal(n, 8); assert.deepEqual(all, Array.from({ length: 150 }, (_, i) => 'won' + i));
  /* and it can be taken */
  assert.equal((await civic(A, { op: 'ppPlay', th: st.offer[0].k, p: [0, 1], rv: 'lost7' })).match.B.u, B.uid);
  assert.deepEqual((await civic(A, { op: 'ppLost', t: p1.next })).rows.map(m => m.id), ['lost3'], 'once');
  await clockTo(now + 4 * DAY + 1); assert.deepEqual((await civic(A, { op: 'ppLost', t: now - 2 * DAY })).rows, [], 'a week later it is gone');
});

test('the revenge: once a day, on a nation that beat this one, even one met today or one of another group since; a ranked match with no bonus; told in the list and the chat', async () => {
  await wipe(); const now = PP.START + 9 * DAY + H; await clockTo(now);
  const base = { ss: 0, at: now - H, rg: 'meridian', w: 1, l: 0, d: 0, k: 0.5, s: 150, g: 0, fw: ppDay(now) };
  const A = await player('Avenger', { s: weakIn(now) }), B = await player('Bully', { s: strongIn(now) }), C = await player('Cudgel', { reg: 'frostmarch', s: strongIn(now) });
  await Promise.all([[A, 'Avenger'], [B, 'Bully'], [C, 'Cudgel']].map(([p, nm]) => setLadder(p, { ...base, nm, rg: p === C ? 'frostmarch' : 'meridian' })));
  /* A loses its challenge of B, and its defence loses to C */
  const lost = (await civic(A, { op: 'ppPlay', th: dayTh(now), p: [0, 1], foe: B.uid })).match, held = (await civic(C, { op: 'ppPlay', th: dayTh(now), p: [0, 1], foe: A.uid })).match;
  assert.equal(lost.win, 'b'); assert.equal(held.win, 'a');
  const st = await civic(A, { op: 'ppState' });
  assert.equal(st.me.rv, 1); assert.deepEqual(st.matches.map(m => [m.id, m.av]).sort(), [[lost.id, 1], [held.id, 1]].sort());
  assert.equal((await civic(B, { op: 'ppState' })).matches[0].av, undefined, 'the winner has none to take');
  const rv = (id, th) => civic(A, { op: 'ppPlay', th, p: [0, 1], rv: id });
  await assert.rejects(civic(A, { op: 'ppPlay', th: st.offer[0].k, p: [0, 1], foe: B.uid }), e => e.code === 'pp_foe', 'met today: no challenge');
  for (const id of ['nothere', 'a/b', '']) await rejects(rv(id, st.offer[0].k), 'pp_revenge');
  await rejects(civic(B, { op: 'ppPlay', p: [0, 1], rv: lost.id }), 'pp_revenge');
  /* B has moved up a group since: met all the same */
  await setLadder(B, { s: 700, g: 2 });
  const th = st.offer[0].k, s0 = (await ladder(A)).s, dn0 = (await ladder(A)).dn;
  await stats(A, handStats(ppThemeCards(th), true)); await stats(B, handStats(ppThemeCards(th), false));
  const r = await rv(lost.id, th), m = r.match;
  assert.equal(m.rv, 1); assert.equal(m.ch, undefined); assert.equal(m.cb, undefined); assert.equal(m.win, 'a'); assert.equal(m.B.u, B.uid); assert.equal(m.fr, undefined);
  assert.equal(m.A.d, ppGain(s0, 700) + (m.A.bk ? PP.COME_BONUS : 0), 'the Seals of any match: no challenge bonus');
  const L = await ladder(A);
  assert.equal(L.s, s0 + m.A.d); assert.equal(L.dn, dn0 + 1, 'one of the day’s matches'); assert.equal(L.rvd, ppDay(now)); assert.deepEqual(L.rvm, [lost.id]);
  assert.ok((await ladder(B)).s < 700, 'and the defence loses what it always does');
  assert.equal(r.me.rv, 0);
  const ln = (await db.doc('rchat/pp/chat/' + ppLineId(m.id)).get()).data();
  assert.equal(ln.rvg, 1); assert.equal(ln.ch, undefined); assert.equal(ln.x, `Avenger (Meridian Reach) sought revenge on Bully (Meridian Reach) in Par Pari, ${ppThemeIn(th)}: won ${m.sa}–${m.sb}.`);
  assert.equal((await civic(B, { op: 'ppState' })).matches[0].rv, 1, 'B’s list says it was a revenge');
  /* one a day, and each match once */
  await assert.rejects(rv(held.id, r.offer[0].k), e => e.code === 'pp_revenge' && /revenge of today/.test(e.message));
  await clockTo(now + DAY);
  const s2 = await civic(A, { op: 'ppState' });
  assert.equal(s2.me.rv, 1); assert.deepEqual(s2.matches.filter(x => x.av).map(x => x.id), [held.id], 'the one avenged is done');
  await assert.rejects(rv(lost.id, s2.offer[0].k), e => e.code === 'pp_revenge' && /already taken/.test(e.message));
  /* a friendly match first: not met in a ranked one that day or the next, a revenge neither */
  await civic(A, { op: 'ppFriendly', foe: C.uid, th: PP_STD[0], p: [0, 1] });
  await assert.rejects(rv(held.id, s2.offer[0].k), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.friend[1]);
  await clockTo(now + 2 * DAY); await assert.rejects(rv(held.id, dayTh(now + 2 * DAY)), e => e.code === 'pp_foe' && e.message === PP_MEET_WHY.friend[1]);
  /* two pressed at once: one is taken */
  await clockTo(now + 3 * DAY); const s3 = await civic(A, { op: 'ppState' });
  const two = await Promise.allSettled([rv(held.id, s3.offer[0].k), rv(held.id, s3.offer[0].k)]);
  assert.equal(two.filter(x => x.status === 'fulfilled').length, 1); assert.equal((await ladder(A)).dn, 1);
  /* over a week old: too late */
  await db.doc('ppMatch/' + held.id).set({ t: now }, { merge: true }); await setLadder(A, { rvd: 0, rvm: [] });
  await clockTo(now + 8 * DAY);
  await assert.rejects(rv(held.id, dayTh(now + 8 * DAY)), e => e.code === 'pp_revenge' && /over a week old/.test(e.message));
});

/* Lapis (docs/par-pari.md › Lapis joins the ladder): the ladder of before 24 December 2026, carried over once, here by
   servers of their own, a copy of the module each: the function's, and this file's, did it at their first op or tick */
test('Lapis joins the ladder: every nation at 1,500 Seals or more, or once in Gold, carried over once; the others untouched; read right before that too', async () => {
  await wipe(); const now = PP.START + 8 * DAY; await clockTo(now);
  const col = db.collection('ppLadder'), put = (id, o) => col.doc(id).set({ nm: id, rg: 'meridian', ss: 0, w: 1, at: now, ...o });
  await put('lp-gold', { s: 1510, hi: 1620, g: 5, top: 5, c1: 0, rr: [16, 0, 0] });
  await put('lp-porphyry', { s: 1900, hi: 1900, g: 6, top: 6, rr: [18, 0, 0], ls: { k: -1, g: 5, s: 1500, w: 1, l: 0, d: 0 } });
  await put('lp-fallen', { s: 1450, hi: 1530, g: 4, top: 5, rr: [15, 0, 0] });
  await put('lp-marble', { s: 1499, hi: 1499, g: 4, top: 4, rr: [14, 0, 0] });
  await put('lp-new', { gv: 1, s: 1560, hi: 1560, g: 5, top: 5, rr: [15, 0, 0, 0] });
  /* a page read before the carry-over sees the nation where it belongs */
  const A = await player('Aurelia', { s: STATS(50) }); await db.doc('ppLadder/' + A.uid).set({ s: 1550, hi: 1550, g: 5, top: 5, ss: 0, w: 9, rr: [15, 0, 0], nm: 'Aurelia', rg: 'meridian' });
  const st0 = await civic(A, { op: 'ppState' }); assert.deepEqual([st0.me.s, st0.me.gn, st0.me.top, st0.me.rk[0]], [1850, 'Gold III', 6, 18]); assert.equal(st0.me.rr, undefined, 'nothing under the old names');
  const [one, two] = await Promise.all(['one', 'two'].map(x => import('../functions/parpari.js?lapis-' + x))); await Promise.all([one.lapisCarry(db), one.lapisCarry(db)]);
  const get = async id => (await col.doc(id).get()).data(), pick = o => [o.gv, o.s, o.hi, o.g, o.top];
  assert.deepEqual(pick(await get('lp-gold')), [1, 1810, 1920, 6, 6]); assert.equal((await get('lp-gold')).c1, 0);
  const P = await get('lp-porphyry'); assert.deepEqual(pick(P), [1, 2200, 2200, 7, 7]); assert.deepEqual([P.ls.g, P.ls.s], [6, 1800]);
  assert.deepEqual(pick(await get('lp-fallen')), [1, 1450, 1830, 4, 6], 'its Seals are Marble’s, its highest was Gold');
  assert.deepEqual(pick(await get('lp-marble')), [undefined, 1499, 1499, 4, 4], 'below the line: as it was'); assert.deepEqual(pick(await get('lp-new')), [1, 1560, 1560, 5, 5], 'one that climbed into Lapis stays there');
  const mark = (await db.doc('ppStat/lapis').get()).data(); assert.equal(mark.n, 4); assert.ok(mark.t > 0);
  const all = async () => (await col.get()).docs.map(d => [d.id, d.data()]), before = await all(); await one.lapisCarry(db); await two.lapisCarry(db); assert.deepEqual(await all(), before, 'never twice: the mark says it is done');
  await db.doc('ppStat/lapis').delete(); const three = await import('../functions/parpari.js?lapis-three'); await three.lapisCarry(db); assert.deepEqual(await all(), before, 'nor by a server that finds no mark: each record says it is on the new ladder');
  /* and the player's own, with its 300 Seals kept by the next match */
  assert.deepEqual(pick(await ladder(A)), [1, 1850, 1850, 6, 6]); await stats(A, strongIn(now));
  const m = await civic(A, { op: 'ppPlay', p: [0, 1] }); assert.ok(m.me.s > 1800, String(m.me.s)); assert.equal((await ladder(A)).gv, 1);
});

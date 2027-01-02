// Newcomers (2 January 2027, docs/newcomers.md): a mentor, an ambassador or a member of staff welcomes a nation in its
// first three days with a letter in their own words and a gift box, and is that nation's mentor for its first two weeks.
// It takes the place of the ambassadors' "Newly founded" list, and keeps its record: ambGreet/{uid}, one for a nation.
//
// The ops, all on the civic callable (functions/civic.js sends NW_OPS here):
//   mentors, ambassadors, staff
//     nwDesk    {}            the list: every nation founded in the last NW_SPAN and every one that asked for another
//                             mentor, with when it was founded, last saved and last online, and who has welcomed it; and
//                             how the caller's own newcomers are doing
//     nwHold    {uid}         reserves a nation for NW_HOLD while the letter is written, and tells what it has done so far
//     nwDrop    {uid}         gives it back
//     nwSend    {uid, x, box} the letter x, and with it one of the boxes of NW_BOX ('' for none)
//     nwWords   {x}           the caller's own saved welcome (mentorStats/{uid}.wl)
//     nwFigures {}            the last 30 days: how many were welcomed, how fast, how many answered and how many still play
//     nwGive    {uid, to, x}  asks another of the desk to take over one of the caller's newcomers, with a note x; to '' puts
//                             it back on the list for anyone. The nation keeps its mentor until the other one has written
//     nwNo      {uid}         declines what nwGive asked, or takes the asking back
//     nwHours   {d, e, z}     when the caller is usually around: the hours of a weekday (d) and of a weekend day (e), one
//                             bit an hour, on their own clock (z, a time zone)
//     nwCover   {z}           for each hour on the clock of z, how many of the desk are usually around and how many
//                             nations are founded
//   the newcomer
//     nwSeen    {}            the letter was read
//     nwOpen    {h}           half 1 or 2 of the box opened. The game pays what this says to (pay)
//     nwOther   {}            asks for another mentor
//     nwReport  {x}           a support ticket about the mentor, with the letter
//     nwThank   {y}           "Did your mentor help?", from NW_HELP after the welcome, once for each mentor. A yes is a
//                             thank-you like any other; a no is counted in everyone's figures and told to nobody
//     nwLang    {l}           the language the player reads best, shown on the desk's list
//
// Who may take a nation: its own region's desk at once; anyone else's once it is NW_FIRST old, or at once while nobody
// from its region is on duty. The first to take it has it, as it always was (ambassador.js, ambGreet).
//
// ambGreet/{uid} {by, nm, r, mr, reg, f, t, g, x, wrote, until, bx?, bt?, o1?, o2?, sn?, sw?, left?, rp?, h?, ...}: by, nm, r
// and mr the mentor, their desk role and region; reg and f the nation's region and founding time (summaries/); t when it
// was welcomed and until the end of its two weeks; g the nation's birth as the server knows it; x the letter; bx the box,
// o1, o2 when its halves were opened and bt the time of the letter it came with, when that was an earlier mentor's; sn
// when the letter was read; sw when it asked for another mentor, or (left) when its mentor lost the role or (gave) put it
// back on the list; rp the report's ticket. h {by, nm, t, until} is a reservation over whatever is there.
// lg the language the player reads best, which may be there before any welcome; th when they thanked this mentor; o {to,
// nm, t} another mentor asked to take over (nwGive), for NW_ASK, whose note is in rcHello/{uid}.gv, which the nation's own
// game cannot read; pb {u, t} the mentor before this one and the time of
// their welcome, for fair play; kc whether it was counted for Mentor of the Month (mentors.js, sweepKept), once a nation. Records from before 2 January 2027 are {by, nm,
// t, reg, wrote}. Written here (and by ambGreet) only; the newcomer and the mentor read it (firestore.rules).
// The letter itself is an ordinary one (letters/), written here in the same transaction, so a box never comes without it.
// The box is paid by the newcomer's own game, which alone saves its stock: opened once here, and paid again only while the
// answer may have been lost (NW_PAY) and the saved nation does not say it was paid (nwb, one bit a half).
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { eligibility, refuse, nationJSON } from './eligibility.js';
import { deskRoleOf, mtBell, mtDeskOnline, mtMeOf, mtRole, mtStat } from './mentors.js';
import { serverTicket } from './support.js';
import { perDb } from './db.js';
import DATA from './civic-data.json' with { type: 'json' };

export const NW_OPS = ['nwDesk', 'nwHold', 'nwDrop', 'nwSend', 'nwWords', 'nwFigures', 'nwGive', 'nwNo', 'nwHours', 'nwCover', 'nwSeen', 'nwOpen', 'nwOther', 'nwReport', 'nwThank', 'nwLang'];
export const isNwOp = op => NW_OPS.includes(op);

const MIN = 60000, HOUR = 3600000, DAY = 86400000;
export const NW_SPAN = 3 * DAY, NW_FIRST = 5 * MIN, NW_HOLD = 15 * MIN, NW_KEEP = 14 * DAY, NW_FAIR = 7 * DAY, NW_FAST = 10 * MIN;
/* a letter's length, a saved welcome's; boxes a mentor sends a day (UTC); the second half opens this long after the letter */
export const NW_MIN = 20, NW_TEXT = 1500, NW_WORDS = 1200, NW_DAY = 20, NW_NEXT = 20 * HOUR, NW_PAY = DAY;
/* the boxes: what each holds in all, half of it in each half (the game's NWG_BOX says the same: test/newcomers.test.mjs) */
export const NW_BOX = { b: { timber: 30, iron: 30 }, m: { goods: 30, oil: 30 }, s: { lc: 2 } };
/* "Did your mentor help?" is asked from this long after the welcome; another mentor asked to take over has this long */
export const NW_HELP = 3 * DAY, NW_ASK = 3 * DAY, NW_NOTE = 400, NW_LANGS = ['en', 'fr', 'es'];
const LETTER_KEEP = 365 * DAY, LIST_MAX = 250, MINE_MAX = 80, FIG_DAYS = 30, FIG_MAX = 3000;
const REG_NAME = new Map((DATA.regions || []).map(r => [r.id, r.name]));

const uidOf = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-') ? v : '';
const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const ms = v => v && typeof v.toMillis === 'function' ? v.toMillis() : num(v);
const line = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const para = (v, max) => typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const invalid = x => { throw new HttpsError('invalid-argument', x); };
const greetRef = (db, uid) => db.doc('ambGreet/' + uid);
/* a nation founded again by a move into or out of the roleplay region (functions/roleplay-move.js) is no newcomer: its
   rpMember/{uid}.at is when it last moved, and the founding f is that move's. It is on no desk, in no figure, and nobody
   is told of it */
export const nwMoved = (at, f) => num(at) > 0 && num(at) > f - HOUR;
const rpCame = async (db, since) => new Map((await db.collection('rpMember').where('at', '>', since).select('at').get()).docs.map(s => [s.id, num(s.get('at'))]));

/* ── the record, read (pure, for the tests) ── */

/* whether a record is about the nation there now, and not one the same player dissolved before founding this one: by the
   birth it was written for (g), else its founding time, else by being no older than the nation, clocks apart */
export function nwOfNation(v, { f = 0, born = 0 } = {}) {
  if (!v || !v.by) return false;
  if (born && v.g) return v.g === born;
  if (f && v.f) return v.f === f;
  return !f || num(v.t) > f - 10 * MIN;
}
/* whether `uid` has been asked to take this nation over, and may still say yes */
export const nwAsked = (v, uid, now) => !!(v && v.o && v.o.to === uid && uid && now - num(v.o.t) < NW_ASK && !v.sw && num(v.until) > now);
/* who has it now: {st: 'hold', by, nm, until} reserved, 'done' welcomed, 'other' it asks for another mentor (left: its own
   has stopped, gave: its own put it back on the list), '' free */
export function nwState(v, nation, now) {
  const mine = nwOfNation(v, nation), h = v && v.h && typeof v.h === 'object' ? v.h : null;
  if (h && num(h.until) > now) return { st: 'hold', by: String(h.by || ''), nm: line(h.nm, 80), until: num(h.until) };
  if (!mine) return { st: '' };
  if (v.sw) return { st: now - num(v.t) < NW_KEEP ? 'other' : 'done', by: String(v.by), nm: line(v.nm, 80), ...(v.left ? { left: true } : {}), ...(v.gave ? { gave: true } : {}) };
  return { st: 'done', by: String(v.by), nm: line(v.nm, 80) };
}
/* when someone of region `mine` may take a nation of region `reg` founded at f: 0 for now */
export const nwFrom = ({ reg, f, mine, duty, now }) => reg === mine || !duty || now >= f + NW_FIRST ? 0 : f + NW_FIRST;
/* the boxes left today, from mentorStats/{uid}.nwd {d, n} */
export const nwDayOf = now => Math.floor(now / DAY);
export const nwLeft = (d, now) => NW_DAY - (d && d.d === nwDayOf(now) ? Math.min(NW_DAY, num(d.n)) : 0);
/* half h of a box, as the game pays it */
export const nwHalf = k => Object.fromEntries(Object.entries(NW_BOX[k] || {}).map(([r, v]) => [r, v / 2]));
/* what opening half h does now: {at} not yet (when it will), {pay} */
export function nwOpens(v, h, now, { paid = 0, born = 0 } = {}) {
  if (!v || !NW_BOX[v.bx] || (h !== 1 && h !== 2)) return { gone: true };
  const next = (num(v.bt) || num(v.t)) + NW_NEXT;
  if (h === 2 && !v.o2 && now < next) return { at: next };
  const o = num(v['o' + h]);
  return { pay: !o || now - o <= NW_PAY && o >= born && !(paid & h), first: !o };
}
/* the desk's figures from rows {f founded, t last saved, at welcomed (0 never), rp answered, hp what it said of its mentor
   (true helped, false not, undefined nothing), du how many of the desk were on duty then (undefined when it was not
   noted)}: kept counts those who saved a week after their founding, of the
   nations founded at least a week ago. Nations that are gone are in no row */
export function nwCount(rows, now) {
  const kept = L => { const old = L.filter(r => r.f <= now - 7 * DAY); return { n: old.length, k: old.filter(r => r.t >= r.f + 7 * DAY).length }; };
  const got = rows.filter(r => r.at > 0), noted = rows.filter(r => Number.isFinite(r.du));
  return { n: rows.length, got: got.length, fast: got.filter(r => r.at - r.f <= NW_FAST).length, rep: got.filter(r => r.rp).length, yes: got.filter(r => r.hp === true).length, said: got.filter(r => typeof r.hp === 'boolean').length,
    keptGot: kept(got), keptNot: kept(rows.filter(r => !(r.at > 0))), keptOn: kept(noted.filter(r => r.du > 0)), keptOff: kept(noted.filter(r => !(r.du > 0))) };
}
/* minutes a time zone is ahead of UTC at t, or null for a name that is no time zone */
export function nwAhead(z, t) {
  if (typeof z !== 'string' || !/^[A-Za-z0-9_+\-/]{1,64}$/.test(z)) return null;
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map(x => [x.type, Number(x.value)]));
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / MIN) * MIN) / MIN);
  } catch { return null; }
}
/* on a clock `ahead` minutes before UTC, the kind of day at t (d a weekday, e the weekend) and the hour */
const dayHour = (t, ahead) => { const x = new Date(t + ahead * MIN), w = x.getUTCDay(); return [w === 0 || w === 6 ? 'e' : 'd', x.getUTCHours()]; };
/* for each hour of a weekday (d) and of a weekend day (e) on that clock: m how many of the desk are usually around (list:
   [{d, e, ahead}], each in their own hours), and f how many nations are founded in it on such a day, from the founding
   times of the last `days` days. An hour that is a weekday here and the weekend there counts when it is so most days */
export function nwCovers(list, founded, ahead, now, days = FIG_DAYS) {
  const none = () => ({ d: Array(24).fill(0), e: Array(24).fill(0) }), m = none(), f = none(), start = Math.floor(now / HOUR) * HOUR, seen = { d: 0, e: 0 };
  for (const p of list) {
    const n = none();
    for (let i = 0; i < 168; i++) { const t = start + i * HOUR, [k, h] = dayHour(t, ahead), [pk, ph] = dayHour(t, p.ahead); if (num(p[pk]) >> ph & 1) n[k][h]++; }
    for (const k of ['d', 'e']) for (let h = 0; h < 24; h++) if (2 * n[k][h] >= (k === 'd' ? 5 : 2)) m[k][h]++;
  }
  for (let i = 0; i < days; i++) seen[dayHour(now - i * DAY, ahead)[0]]++;
  for (const t of founded) if (t > now - days * DAY && t <= now) { const [k, h] = dayHour(t, ahead); f[k][h]++; }
  for (const k of ['d', 'e']) f[k] = f[k].map(v => Math.round(100 * v / Math.max(1, seen[k])) / 100);
  return { m, f };
}
/* what a nation has done so far, for the one who writes to it: its capital, flag and motto, and what its first edicts
   did. All of it is on its public page; its laws are left out while its player keeps them classified */
export function nwAbout(n) {
  const shut = n && n.vl && Array.isArray(n.vl.c) ? n.vl.c : [], flag = n && n.flag && typeof n.flag === 'object' ? n.flag : null;
  const eds = shut.includes('leg') ? [] : (Array.isArray(n && n.answered) ? n.answered : []).filter(a => a && a.o >= 0 && typeof a.fx === 'string' && a.fx);
  return { cap: line(n && n.capital, 60), motto: line(n && n.motto, 120), pre: line(n && n.pretitle, 60), cities: Array.isArray(n && n.cities) ? n.cities.length : 0,
    fx: eds.slice(-4).reverse().map(a => line(a.fx, 160)), ...(shut.includes('leg') ? { shut: true } : {}),
    ...(flag && JSON.stringify(flag).length < 20000 ? { flag } : {}) };
}

/* ── the list ── */

/* the same for every desk, kept 45 seconds an instance (for each database: functions/db.js); a nation taken, given back
   or welcomed here throws it away */
const listIn = perDb(() => ({ kept: null, mine: new Map(), give: new Map(), fig: null, hrs: null }));
const listStale = db => { const L = listIn(db); L.kept = null; L.mine.clear(); L.give.clear(); };
export const nwReset = () => listIn.clear();
async function listOf(db, now) {
  const L = listIn(db);
  if (L.kept && now - L.kept.at < 45000) return L.kept;
  const sum = db.collection('summaries');
  /* those who moved take no newcomer's place on the list */
  const came = await rpCame(db, now - NW_SPAN - HOUR);
  const [all, asks, online] = await Promise.all([sum.where('f', '>', now - NW_SPAN).orderBy('f', 'desc').limit(LIST_MAX + Math.min(came.size, 1000)).select('name', 'reg', 'pop', 't', 'f').get(),
    db.collection('ambGreet').where('sw', '>', now - NW_KEEP).limit(40).select().get(), mtDeskOnline(db, now)]);
  const fresh = { docs: all.docs.filter(s => !nwMoved(came.get(s.id), num(s.get('f')))).slice(0, LIST_MAX) }, have = new Set(fresh.docs.map(s => s.id)), more = asks.docs.filter(s => !have.has(s.id) && !came.has(s.id));
  const docs = fresh.docs.concat(more.length ? (await db.getAll(...more.map(s => db.doc('summaries/' + s.id)))).filter(s => s.exists) : []);
  const got = docs.length ? await db.getAll(...docs.flatMap(s => [greetRef(db, s.id), db.doc('presence/' + s.id)])) : [];
  const duty = {};
  for (const o of online) duty[o.reg] = (duty[o.reg] || 0) + 1;
  const rows = docs.map((s, i) => {
    const g = got[2 * i], p = got[2 * i + 1], v = g.exists ? g.data() : null, f = num(s.get('f'));
    return { uid: s.id, name: line(s.get('name'), 80), reg: line(s.get('reg'), 40), pop: num(s.get('pop')), f, t: num(s.get('t')), on: p.exists ? ms(p.get('t')) : 0, v };
  }).filter(r => r.name);
  return (L.kept = { at: now, rows, duty });
}
/* the newcomers someone welcomed, with what became of them: whether they answered (lpair/{uid~by}, which their first
   letter back makes), were online since, and what is left of their box */
async function mineOf(db, uid, now) {
  const L = listIn(db), hit = L.mine.get(uid);
  if (hit && now - hit.at < 45000) return hit.rows;
  const qs = await db.collection('ambGreet').where('by', '==', uid).where('t', '>', now - FIG_DAYS * DAY).orderBy('t', 'desc').limit(MINE_MAX).get();
  const got = qs.size ? await db.getAll(...qs.docs.flatMap(s => [db.doc('summaries/' + s.id), db.doc('presence/' + s.id), db.doc('lpair/' + s.id + '~' + uid)])) : [];
  const rows = qs.docs.map((s, i) => {
    const v = s.data(), [m, p, l] = got.slice(3 * i, 3 * i + 3);
    if (!m.exists || !v.wrote || !nwOfNation(v, { f: num(m.get('f')) })) return null;
    return { uid: s.id, name: line(m.get('name'), 80), reg: line(m.get('reg'), 40), f: num(m.get('f')), at: num(v.t), save: num(m.get('t')), on: p.exists ? ms(p.get('t')) : 0,
      rp: l.exists && ms(l.get('l')) > num(v.t) ? ms(l.get('l')) : 0, sn: num(v.sn), bx: v.bx || '', o1: num(v.o1), o2: num(v.o2), ...(v.sw ? { sw: num(v.sw) } : {}), ...(v.left ? { left: true } : {}), ...(v.gave ? { gave: true } : {}),
      ...(v.th ? { th: num(v.th) } : {}), ...(NW_LANGS.includes(v.lg) ? { lg: v.lg } : {}), until: num(v.until), ...(v.o && nwAsked(v, v.o.to, now) ? { o: { to: String(v.o.to), nm: line(v.o.nm, 80), t: num(v.o.t) } } : {}) };
  }).filter(Boolean);
  L.mine.set(uid, { at: now, rows });
  if (L.mine.size > 200) L.mine.clear();
  return rows;
}
/* what the mentor who asks wrote with it (nwGive) */
const noteOf = (w, v) => { const g = w.exists && w.get('gv'); return g && v.o && g.t === v.o.t ? para(g.x, NW_NOTE) : ''; };
/* the newcomers another mentor asks this one to take over */
async function givenTo(db, uid, now) {
  const L = listIn(db), hit = L.give.get(uid);
  if (hit && now - hit.at < 45000) return hit.rows;
  const docs = (await db.collection('ambGreet').where('o.to', '==', uid).limit(40).get()).docs.filter(s => nwAsked(s.data(), uid, now));
  const got = docs.length ? await db.getAll(...docs.flatMap(s => [db.doc('summaries/' + s.id), db.doc('presence/' + s.id), db.doc('rcHello/' + s.id)])) : [];
  const rows = docs.map((s, i) => {
    const v = s.data(), [m, p, w] = got.slice(3 * i, 3 * i + 3);
    if (!m.exists || !nwOfNation(v, { f: num(m.get('f')) })) return null;
    return { uid: s.id, name: line(m.get('name'), 80), reg: line(m.get('reg'), 40), f: num(m.get('f')), save: num(m.get('t')), on: p.exists ? ms(p.get('t')) : 0, by: String(v.by), nm: line(v.nm, 80), t: num(v.o.t), x: noteOf(w, v), at: num(v.t),
      ...(NW_LANGS.includes(v.lg) ? { lg: v.lg } : {}) };
  }).filter(Boolean).sort((a, b) => a.t - b.t);
  L.give.set(uid, { at: now, rows });
  if (L.give.size > 200) L.give.clear();
  return rows;
}
async function nwDesk(db, who, d, me) {
  const now = Date.now();
  const [L, give, mine, stats] = await Promise.all([listOf(db, now), givenTo(db, who.uid, now).catch(e => { console.warn('newcomers: what is handed over failed:', e.message); return []; }), mineOf(db, who.uid, now).catch(e => { console.warn('newcomers: one’s own list failed:', e.message); return []; }), db.doc('mentorStats/' + who.uid).get()]);
  const rows = L.rows.filter(r => r.uid !== who.uid).map(({ v, ...r }) => {
    const s = nwState(v, { f: r.f }, now), at = nwFrom({ reg: r.reg, f: r.f, mine: me.reg, duty: L.duty[r.reg] || 0, now });
    return { ...r, st: s.st, ...(s.st ? { by: s.by, nm: s.nm } : {}), ...(s.until ? { until: s.until } : {}), ...(s.left ? { left: true } : {}), ...(s.gave ? { gave: true } : {}), ...(v && NW_LANGS.includes(v.lg) ? { lg: v.lg } : {}), ...(s.st === 'done' ? { at: num(v.t), wrote: v.wrote === true } : {}), ...(at && s.st !== 'done' ? { from: at } : {}) };
  });
  return { now, reg: me.reg, rows, mine, give, hrs: !!(stats.exists && stats.get('hrs')), duty: L.duty, left: nwLeft(stats.exists ? stats.get('nwd') : null, now) };
}

/* ── taking one, and writing to it ── */

/* what both nwHold and nwSend check of the nation, read in their transaction */
async function target(tx, db, who, uid, now, me) {
  const ref = greetRef(db, uid);
  const [g, sum, nat, idn, mod, ban, block, seenA, seenB, stats, hello, rpm] = await tx.getAll(ref, db.doc('summaries/' + uid), db.doc('nations/' + uid), db.doc('accountIdentity/' + uid), db.doc('mod/' + uid),
    db.doc('bans/' + uid), db.doc('lblock/' + uid + '~' + who.uid), db.doc('accountSeen/' + uid), db.doc('accountSeen/' + who.uid), db.doc('mentorStats/' + who.uid), db.doc('rcHello/' + uid), db.doc('rpMember/' + uid));
  if (!sum.exists || !nat.exists) refuse('nw_gone', 'That nation is no longer there.');
  if (ban.exists || mod.exists && mod.get('hidden')) refuse('nw_gone', 'That nation is under moderation, so nobody can write to it now.');
  if (block.exists) refuse('nw_block', 'That nation takes no letters from you.');
  const made = nat.createTime.toMillis(), born = idn.exists && idn.get('nationGeneration') === made ? num(idn.get('nationAt')) || made : made;
  const v = g.exists ? g.data() : null, f = num(sum.get('f')), s = nwState(v, { f, born }, now), reg = line(sum.get('reg'), 40);
  if (s.st === 'hold' && s.by !== who.uid) refuse('nw_held', `${s.nm || 'Another mentor'} is writing to this nation now.`);
  const mine = nwOfNation(v, { f, born }), asked = mine && nwAsked(v, who.uid, now);
  /* as it is without the reservation: one asked back while it was being written to is its own mentor's again */
  if (!asked && nwState(v && { ...v, h: null }, { f, born }, now).st === 'done') refuse('nw_taken', `${v.by === who.uid ? 'You have' : (line(v.nm, 80) || 'Another mentor') + ' has'} already welcomed this nation.`);
  if (mine && v.sw && !v.left && !v.gave && v.by === who.uid) refuse('nw_swap', 'This nation asked for another mentor.');
  const again = mine && (!!v.sw || asked);
  if (!again && (now - born > NW_SPAN + HOUR || rpm.exists && nwMoved(rpm.get('at'), born))) refuse('nw_old', 'That nation is no longer new.');
  /* one box for an account, ever: bx stays on the record whoever welcomes it next (had) */
  const had = !!(v && (v.bx || v.had));
  /* a box not yet opened in full stays the nation's when another mentor takes over */
  const keep = again && NW_BOX[v.bx] && !(v.o1 && v.o2) ? { bx: v.bx, bt: num(v.bt) || num(v.t), ...(v.o1 ? { o1: v.o1 } : {}), ...(v.o2 ? { o2: v.o2 } : {}) } : null;
  const ip = seenA.exists && seenA.get('ip'), left = nwLeft(stats.exists ? stats.get('nwd') : null, now);
  const box = had ? 'had' : ip && seenB.exists && seenB.get('ip') === ip ? 'addr' : left <= 0 ? 'day' : '';
  return { ref, v, s, sum, nat, born, f, reg, had, keep, left, box, again, asked, note: asked ? noteOf(hello, v) : '', mineHeld: !!(v && v.h && v.h.by === who.uid), me };
}
/* why no box goes along, in words */
export const NW_NOBOX = { had: 'This nation has had its gift box. Each nation gets one.', addr: 'No gift box goes to a nation that plays from your own connection.', day: `You have sent ${NW_DAY} gift boxes today. More after midnight UTC.` };

async function nwHold(db, who, d, me) {
  const uid = uidOf(d.uid), now = Date.now();
  if (!uid || uid === who.uid) invalid('Choose another player’s nation.');
  const online = await mtDeskOnline(db, now);
  const out = await db.runTransaction(async tx => {
    const T = await target(tx, db, who, uid, now, me);
    const at = nwFrom({ reg: T.reg, f: T.f, mine: me.reg, duty: online.filter(o => o.reg === T.reg).length, now });
    if (at && !T.mineHeld) refuse('nw_wait', `${REG_NAME.get(T.reg) || 'That region'} has a mentor on duty, who goes first. You can take this nation in ${Math.max(1, Math.ceil((at - now) / MIN))} min.`);
    const h = { by: who.uid, nm: me.nm, t: now, until: now + NW_HOLD };
    tx.set(T.ref, T.v ? { ...T.v, h } : { h, reg: T.reg });
    return { ok: true, uid, name: line(T.sum.get('name'), 80), reg: T.reg, f: T.f, until: h.until, left: T.left, box: T.box, ...(T.box ? { why: NW_NOBOX[T.box] } : {}), ...(T.v && NW_LANGS.includes(T.v.lg) ? { lg: T.v.lg } : {}),
      ...(T.again ? { from: { nm: line(T.v.nm, 80), x: para(T.v.x, NW_TEXT), ...(T.note ? { note: T.note } : {}) } } : {}), about: nwAbout(nationJSON(T.nat)) };
  });
  listStale(db);
  return out;
}
async function nwDrop(db, who, d) {
  const uid = uidOf(d.uid);
  if (!uid) invalid('Choose a nation.');
  await db.runTransaction(async tx => {
    const ref = greetRef(db, uid), s = await tx.get(ref), v = s.exists ? s.data() : null;
    if (!v || !v.h || v.h.by !== who.uid) return;
    if (v.by || v.bx || v.had || v.lg) tx.update(ref, { h: FieldValue.delete() }); else tx.delete(ref);
  });
  listStale(db);
  return { ok: true, uid };
}
async function nwSend(db, who, d, me) {
  const uid = uidOf(d.uid), x = para(d.x, NW_TEXT), bx = typeof d.box === 'string' && Object.hasOwn(NW_BOX, d.box) ? d.box : '', now = Date.now();
  if (!uid || uid === who.uid) invalid('Choose another player’s nation.');
  if (x.length < NW_MIN) invalid('Write a few words of your own first.');
  const online = await mtDeskOnline(db, now);
  const out = await db.runTransaction(async tx => {
    const T = await target(tx, db, who, uid, now, me), pairRef = db.doc('lpair/' + who.uid + '~' + uid), pair = await tx.get(pairRef);
    if (!T.mineHeld && nwFrom({ reg: T.reg, f: T.f, mine: me.reg, duty: online.filter(o => o.reg === T.reg).length, now })) refuse('nw_wait', 'A mentor of that region is on duty and goes first. Try again in a few minutes.');
    if (bx && T.box) refuse('nw_box_' + T.box, NW_NOBOX[T.box] + ' You can send the letter without it.');
    const id = who.uid + '~' + uid + '~' + now;
    tx.create(db.doc('letters/' + id), { by: who.uid, to: uid, x, t: now, ts: FieldValue.serverTimestamp(), exp: Timestamp.fromMillis(now + LETTER_KEEP) });
    tx.set(pairRef, { by: who.uid, to: uid, u: Math.min(10, (pair.exists ? num(pair.get('u')) : 0) + 1), l: FieldValue.serverTimestamp() });
    tx.set(T.ref, { by: who.uid, nm: me.nm, r: me.role, mr: me.reg, reg: T.reg, f: T.f, t: now, g: T.born, x, wrote: true, until: now + NW_KEEP, ...(bx ? { bx } : T.keep || {}), ...(T.had ? { had: true } : {}),
      ...(T.v && T.v.lg ? { lg: T.v.lg } : {}), ...(T.again && T.v.by !== who.uid ? { pb: { u: T.v.by, t: num(T.v.t) } } : {}), ...(T.again && T.v.kc !== undefined ? { kc: T.v.kc } : {}) });
    if (T.asked) mtBell(tx, db, T.v.by, 'newcomer', `${me.nm} has written to ${line(T.sum.get('name'), 80)} and is its mentor now.`, uid, now);
    mtStat(tx, db, who.uid, { nw: 1, nwq: now - T.f <= NW_FAST ? 1 : 0 }, now);
    if (bx) tx.set(db.doc('mentorStats/' + who.uid), { nwd: { d: nwDayOf(now), n: NW_DAY - T.left + 1 } }, { merge: true });
    return { ok: true, uid, id, t: now, box: bx, left: T.left - (bx ? 1 : 0) };
  });
  listStale(db);
  return out;
}
/* the caller's own welcome, written once and used again: {name} is the nation's name. One for each language (wl, wlfr, wles) */
async function nwWords(db, who, d) {
  const x = para(d.x, NW_WORDS), l = NW_LANGS.includes(d.l) && d.l !== 'en' ? d.l : '';
  await db.doc('mentorStats/' + who.uid).set({ ['wl' + l]: x }, { merge: true });
  return { ok: true, x };
}

/* ── handing one over ── */
async function nwGive(db, who, d, me) {
  const uid = uidOf(d.uid), to = uidOf(d.to), x = para(d.x, NW_NOTE), now = Date.now();
  if (!uid) invalid('Choose one of your newcomers.');
  if (d.to && !to || to === who.uid || to === uid) invalid('Choose another mentor.');
  const out = await db.runTransaction(async tx => {
    const ref = greetRef(db, uid), [g, sum, m, a, st, sm, ban] = await tx.getAll(ref, db.doc('summaries/' + uid), ...['mentors/', 'ambassadors/', 'staff/', 'summaries/', 'bans/'].map(c => db.doc(c + (to || who.uid)))), v = g.exists ? g.data() : null;
    if (!v || !sum.exists || v.by !== who.uid || !v.wrote || v.sw || !(num(v.until) > now) || !nwOfNation(v, { f: num(sum.get('f')) })) refuse('nw_notyours', 'You are not this nation’s mentor any more.');
    const name = line(sum.get('name'), 80), reg = line(sum.get('reg'), 40);
    if (!to) { tx.update(ref, { sw: now, gave: true, o: FieldValue.delete() }); return { ok: true, uid, name, reg }; }
    if (!deskRoleOf(m, a, st) || ban.exists) refuse('nw_nodesk', 'That player is not on the Mentor Desk.');
    const nm = line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80) || 'A mentor';
    tx.update(ref, { o: { to, nm, t: now } });
    tx.set(db.doc('rcHello/' + uid), { gv: { t: now, x } }, { merge: true });
    mtBell(tx, db, to, 'newcomer', `${me.nm} asks you to take over ${name}.`, uid, now);
    return { ok: true, uid, name, reg, to, nm };
  });
  listStale(db);
  if (!to) await tell(db, out.reg, new Set([who.uid, uid]), `${out.name} in ${REG_NAME.get(out.reg) || 'the world'} needs another mentor.`, uid, now).catch(e => console.warn('newcomers: the desk was not told:', e.message));
  return out;
}
async function nwNo(db, who, d, me) {
  const uid = uidOf(d.uid), now = Date.now();
  if (!uid) invalid('Choose a nation.');
  await db.runTransaction(async tx => {
    const ref = greetRef(db, uid), [g, sum] = await tx.getAll(ref, db.doc('summaries/' + uid)), v = g.exists ? g.data() : null, mine = !!v && v.by === who.uid;
    if (!v || !v.o || !mine && v.o.to !== who.uid) return;
    tx.update(ref, { o: FieldValue.delete(), ...(v.h && v.h.by === v.o.to ? { h: FieldValue.delete() } : {}) });
    if (!mine && nwAsked(v, who.uid, now)) mtBell(tx, db, v.by, 'newcomer', `${me.nm} cannot take over ${line(sum.exists ? sum.get('name') : '', 80) || 'your newcomer'}.`, uid, now);
  });
  listStale(db);
  return { ok: true, uid };
}

/* ── when the desk is usually around ── */
async function nwHours(db, who, d) {
  const mask = v => Number.isInteger(v) && v >= 0 && v < 1 << 24 ? v : invalid('Choose the hours again.'), w = mask(d.d), e = mask(d.e), now = Date.now();
  if (nwAhead(d.z, now) === null) invalid('Your time zone was not understood.');
  await db.doc('mentorStats/' + who.uid).set({ hrs: w || e ? { d: w, e, z: d.z, t: now } : FieldValue.delete() }, { merge: true });
  listIn(db).hrs = null;
  return { ok: true, d: w, e, z: d.z };
}
async function nwCover(db, who, d) {
  const L = listIn(db), now = Date.now(), ahead = nwAhead(d.z, now);
  if (ahead === null) invalid('Your time zone was not understood.');
  /* kept for ten minutes an instance, unless the caller has changed their own hours since, here or on another instance */
  const own = await db.doc('mentorStats/' + who.uid).get(), h0 = own.exists && own.get('hrs'), t0 = h0 ? num(h0.t) : 0;
  if (!L.hrs || now - L.hrs.at > 10 * MIN || t0 !== (L.hrs.t.get(who.uid) || 0)) {
    const [qs, ms_, as] = await Promise.all([db.collection('mentorStats').where('hrs.t', '>', 0).limit(300).get(), db.collection('mentors').limit(500).select().get(), db.collection('ambassadors').limit(200).select().get()]);
    /* those who still have a role on the desk; of: everyone who has one, the staff among them only when they gave their hours */
    const staff = qs.size ? await db.getAll(...qs.docs.map(s => db.doc('staff/' + s.id))) : [], desk = new Set([...ms_.docs, ...as.docs].map(s => s.id));
    const list = qs.docs.filter((s, i) => desk.has(s.id) || staff[i].exists).map(s => { desk.add(s.id); const h = s.get('hrs'); return { d: num(h.d), e: num(h.e), ahead: nwAhead(h.z, now) || 0 }; });
    L.hrs = { at: now, list, of: desk.size, t: new Map(qs.docs.map(s => [s.id, num(s.get('hrs').t)])) };
  }
  const { rows } = await figRows(db, now);
  return { at: now, days: FIG_DAYS, n: L.hrs.list.length, of: L.hrs.of, ...nwCovers(L.hrs.list, rows.map(r => r.f), ahead, now) };
}

/* ── the figures ── */
/* every nation of the last 30 days, counted once an hour an instance, and once for the two that ask for it at the same time */
function figRows(db, now) {
  const L = listIn(db);
  if (!L.fig || now - L.fig.at > HOUR) {
    const fig = L.fig = { at: now, p: figRead(db, now).then(rows => ({ at: now, rows }), e => { if (L.fig === fig) L.fig = null; throw e; }) };
  }
  return L.fig.p;
}
async function figRead(db, now) {
  const [qs, came] = await Promise.all([db.collection('summaries').where('f', '>', now - FIG_DAYS * DAY).orderBy('f', 'desc').limit(FIG_MAX).select('f', 't').get(), rpCame(db, now - FIG_DAYS * DAY - HOUR)]), docs = qs.docs.filter(s => !nwMoved(came.get(s.id), num(s.get('f')))), rows = [];
  for (let i = 0; i < docs.length; i += 300) {
    const part = docs.slice(i, i + 300), got = await db.getAll(...part.flatMap(s => [greetRef(db, s.id), db.doc('rcHello/' + s.id)]));
    part.forEach((s, j) => {
      const v = got[2 * j].exists ? got[2 * j].data() : null, w = got[2 * j + 1].exists ? got[2 * j + 1].data() : {}, f = num(s.get('f')), ok = !!v && v.wrote === true && nwOfNation(v, { f });
      rows.push({ uid: s.id, f, t: num(s.get('t')), at: ok ? num(v.t) : 0, by: ok ? v.by : '', rp: false, ...(ok && w.hp && w.hp.t === v.t ? { hp: w.hp.y === true } : {}), ...(Number.isFinite(w.du) ? { du: w.du } : {}) });
    });
  }
  const w = rows.filter(r => r.by);
  for (let i = 0; i < w.length; i += 300) { const part = w.slice(i, i + 300); (await db.getAll(...part.map(r => db.doc('lpair/' + r.uid + '~' + r.by)))).forEach((p, j) => { part[j].rp = p.exists && ms(p.get('l')) > part[j].at; }); }
  return rows;
}
async function nwFigures(db, who) {
  const now = Date.now(), { at, rows } = await figRows(db, now);
  /* how many said no is in everyone's figure only: among a mentor's own few it would say who */
  const { said, ...mine } = nwCount(rows.filter(r => r.by === who.uid), now);
  return { at, days: FIG_DAYS, all: nwCount(rows, now), mine };
}

/* ── the newcomer ── */
async function own(tx, db, who) {
  const e = await eligibility(tx, who, { linked: false, hidden: true }), ref = greetRef(db, who.uid), s = await tx.get(ref), v = s.exists ? s.data() : null;
  if (!v || !v.wrote || !nwOfNation(v, { born: e.born, f: num(e.n.founded) })) refuse('nw_none', 'There is no letter from a mentor here any more.');
  return { e, ref, v };
}
const nwSeen = (db, who) => db.runTransaction(async tx => {
  const { ref, v } = await own(tx, db, who), now = Date.now();
  if (!v.sn) tx.update(ref, { sn: now });
  return { ok: true };
});
const nwOpen = (db, who, d) => db.runTransaction(async tx => {
  const { e, ref, v } = await own(tx, db, who), h = d.h === 2 ? 2 : 1, now = Date.now(), r = nwOpens(v, h, now, { paid: num(e.n.nwb) | 0, born: e.generation });
  if (r.gone) refuse('nw_nobox', 'No gift box came with this letter.');
  if (r.at) throw new HttpsError('failed-precondition', 'The second half opens the day after the letter.', { code: 'nw_early', at: r.at });
  if (r.first) tx.update(ref, { ['o' + h]: now });
  return { ok: true, h, bx: v.bx, pay: r.pay, r: nwHalf(v.bx) };
});
async function nwOther(db, who) {
  const now = Date.now();
  const r = await db.runTransaction(async tx => {
    const { e, ref, v } = await own(tx, db, who);
    if (v.sw) return { ok: true, again: true };
    tx.update(ref, { sw: now });
    return { ok: true, by: v.by, nm: line(e.saved.get('name'), 80) || 'A nation', reg: e.n.reg || e.saved.get('reg') || '' };
  });
  if (r.again) return { ok: true };
  listStale(db);
  await tell(db, r.reg, new Set([who.uid, r.by]), `${r.nm} in ${REG_NAME.get(r.reg) || 'the world'} asks for another mentor.`, who.uid, now).catch(e => console.warn('newcomers: the desk was not told:', e.message));
  return { ok: true };
}
const nwReport = (db, who, d) => db.runTransaction(async tx => {
  const x = para(d.x, 1000), now = Date.now();
  if (x.length < 10) invalid('Say in a sentence or two what went wrong.');
  const { e, ref, v } = await own(tx, db, who);
  if (v.rp) refuse('nw_reported', 'You have reported this already. The team will look at it.');
  const rp = serverTicket(tx, db, { by: who.uid, topic: 'other', name: line(e.saved.get('name'), 80), reg: e.n.reg || e.saved.get('reg') || '', src: 'mentor-report', now,
    x: `A report about mentor ${v.nm} (${v.by}), who welcomed this nation: ${x}\n\nTheir letter:\n${para(v.x, 700)}` });
  tx.update(ref, { rp });
  return { ok: true, ticket: rp };
});
/* a yes is a thank-you, as for a question solved; a no goes beside the nation's welcome in the chat (rcHello, the server's
   own), for everyone's figures, and its mentor is not told. From the mentor's own connection a yes is not counted */
const nwThank = (db, who, d) => db.runTransaction(async tx => {
  const { e, ref, v } = await own(tx, db, who), now = Date.now(), y = d.y === true, at = num(v.t) + NW_HELP, kept = db.doc('rcHello/' + who.uid);
  if (v.sw || !(num(v.until) > now)) refuse('nw_none', 'This nation has no mentor now.');
  if (now < at) throw new HttpsError('failed-precondition', 'You can say whether your mentor helped three days after their letter.', { code: 'nw_early', at });
  const [h, a, b] = await tx.getAll(kept, db.doc('accountSeen/' + who.uid), db.doc('accountSeen/' + v.by));
  if (h.exists && h.get('hp') && h.get('hp').t === v.t) return { ok: true, again: true };
  tx.set(kept, { hp: { t: v.t, y } }, { merge: true });
  if (!y) return { ok: true, y };
  const ip = a.exists && a.get('ip'), same = !!ip && b.exists && b.get('ip') === ip;
  tx.update(ref, { th: now });
  if (!same) mtStat(tx, db, v.by, { thanks: 1 }, now, false);
  mtBell(tx, db, v.by, 'thanks', `${line(e.saved.get('name') || e.n.name, 80) || 'A nation'} says you helped, and thanks you.`, '', now);
  return { ok: true, y };
});
async function nwLang(db, who, d) {
  const l = NW_LANGS.includes(d.l) ? d.l : invalid('Choose a language.'), now = Date.now();
  const set = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false, hidden: true }), ref = greetRef(db, who.uid), s = await tx.get(ref);
    if (!(now - e.born < NW_SPAN + NW_KEEP)) refuse('nw_old', 'That is for a nation’s first weeks.');
    if (s.exists && s.get('lg') === l) return false;
    tx.set(ref, { lg: l }, { merge: true });
    return true;
  });
  if (set) listStale(db);
  return { ok: true, l };
}

/* ── what other parts ask ── */

/* the bell of the mentors on duty: those of the region, or all of them when none of them is from there */
async function tell(db, reg, but, x, uid, now) {
  const on = await mtDeskOnline(db, now), all = on.filter(o => !but.has(o.uid)), near = all.filter(o => o.reg === reg), to = near.length ? near : all;
  if (!to.length) return on.length;
  const b = db.batch();
  to.slice(0, 60).forEach(o => mtBell(b, db, o.uid, 'newcomer', x, uid, now));
  await b.commit();
  return on.length;
}
/* a nation was founded and the region's chat has said so (functions/regionchat.js, rcHello, once for a nation): the
   mentors on duty hear of it, and how many there were is kept beside that welcome, for the figures */
export async function nwFounded(db, uid, reg, nm) {
  const now = Date.now(), M = await db.doc('rpMember/' + uid).get();
  if (M.exists && now - num(M.get('at')) < HOUR) return;
  const du = await tell(db, reg, new Set([uid]), `${nm} has just been founded in ${REG_NAME.get(reg) || 'the world'}. Be the first to write to them.`, uid, now);
  await db.doc('rcHello/' + uid).set({ du }, { merge: true });
  listStale(db);
}
/* fair play: for a week after the welcome the mentor, and one they took over from, sends that nation no invitation to an
   alliance and no trade or land offer (functions/alliances.js, functions/land.js; the trade offers, which a game writes itself, in its own page) */
export const nwFairly = (v, by, now) => !(v && v.wrote && (v.by === by && now - num(v.t) < NW_FAIR || v.pb && v.pb.u === by && now - num(v.pb.t) < NW_FAIR));
export async function nwFair(tx, db, by, to, now = Date.now()) {
  const s = await tx.get(greetRef(db, to));
  if (s.exists && !nwFairly(s.data(), by, now)) refuse('nw_fair', 'You are this nation’s mentor. For its first week with you, mentors make no offers and send no invitations.');
}

const DESK = { nwDesk, nwHold, nwDrop, nwSend, nwWords, nwFigures, nwGive, nwNo, nwHours, nwCover }, PLAYER = { nwSeen, nwOpen, nwOther, nwReport, nwThank, nwLang };
export async function newcomers(db, who, d) {
  if (Object.hasOwn(DESK, d.op)) return DESK[d.op](db, who, d, await mtMeOf(db, who, mtRole(who, false)));
  if (Object.hasOwn(PLAYER, d.op)) return PLAYER[d.op](db, who, d);
  invalid('Unknown request.');
}

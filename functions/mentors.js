// Mentors (5 Dec 2026, docs/mentors.md): players ask for help in the game, and mentors answer them. A mentor is a player
// with a linked sign-in whom an admin accepted (mentors/{uid}, no claim); an Edictum Ambassador (claim amb) and an admin
// hold every mentor tool too, and ambassadors a few more. Nothing here takes anything away from a player: a mentor
// answers, hands a question on to the ambassadors or the team, and is thanked. The Ambassador's Desk (ambassador.js)
// stays as it is.
//
// The ops, all on the civic callable (functions/civic.js sends MT_OPS here):
//   any nation
//     mtAsk       {topic, x, lang, to?}  a help request; with `to`, straight to that mentor if they are on duty and were
//                                        seen in the last MT_ONLINE (src 'urgent', claimed by them), otherwise open to all
//     mtMine      {}                     the player's requests, newest first, and their mentor application
//     mtReply     {id, x}                the player writes again: an answered request goes back to its mentor
//     mtSolve     {id, thank?, tx?}      solved, with thanks (stats, Mentor of the Month) if they like
//     mtClose     {id}                   withdrawn
//     mtReport    {id, x}                a support ticket about the mentor, with the thread (src 'mentor-report')
//     mtApply     {why, when, exp, lang} an application to be a mentor (a Registered Nation 3 days old)
//     mtWithdraw  {}                     the application taken back
//   mentors (a mentors/{uid} record, an ambassador or an admin)
//     mtDesk      {refresh?}             the desk: the queue, their own requests, questions in the chats and on the
//                                        boards, who is on duty, their stats, the Mentor of the Month; an ambassador's
//                                        also the mentors, the applications and the newest mentors' answers
//     mtTake      {id}                   takes an open request (an 'amb' one needs an ambassador)
//     mtAnswer    {id, x}                answers it (the holder, an ambassador or an admin)
//     mtRelease   {id}                   back to the queue
//     mtEscalate  {id, to, why}          to the ambassadors ('amb') or to the team ('team': a support ticket)
//     mtTakeChat  {rc, id}               takes a help question in a chat (hm on the line, a request src 'chat')
//   ambassadors (or admins)
//     mtAssign    {id, to}               gives a request to a mentor
//     mtNudge     {uid, x}               a team letter to a mentor (k 'nudge')
//     mtCoach     {uid, x, id?}          private feedback for a mentor in their first week (k 'coach')
//     mtEndorse   {uid, v, x}            backs ('yes') or flags ('concern') a new application, one each
//     mtBoardSolve {reg, tid}            a board help topic marked solved (also its own author)
// and on adminConsole (functions/admin.js sends MT_ADMIN_OPS here, admins only): mtApps, mtDecide, setMentor, mtList.
//
// What is stored, and who reads it (firestore.rules):
//   mentors/{uid}        {t, by, nm, reg, lang}: the role; everyone (pills, online list)
//   mentorDuty/{uid}     {on, t}: on duty, written by the mentor's own game with the server's time; everyone
//   helpReq/{id}         a request (docs/mentors.md): the asker, its mentor and anyone mentorish. Times are ms. `due` is
//                        the next time the sweep has something to do with it (mtDue), absent once it is settled
//   mentorApps/{uid}     an application; the applicant
//   mentorStats/{uid}    {take, ans, solved, thanks, esc (sent to the team), amb (second opinions asked), rsum, rn
//                        (answer time in ms, summed, and how many), last (last mentor op), rem?, kept (newcomers who
//                        stayed), hrs? (when they are usually around: newcomers.js), mon {YYYY-MM: {th, k, s, a}}};
//                        the mentor, ambassadors and admins
//   mentorMail/{uid}/items/{id}  {k, x, t, by?, nm?, hr?, m?}: letters from the Edictum team; the player
//   mentorMonth/current and /{YYYY-MM}  {m, uid, nm, th, k, s, a, t, v}: Mentor of the Month; everyone. v: MT_MONTH_RULES
//   mentorSweep/last     {t, th}: when the sweep last ran, and its hourly part; nobody
//   mentorSweep/kept     {t}: the newcomers welcomed until then have been looked at (sweepKept); nobody
// The bell: mentions/{uid}/m/{id} {k: 'mentor', reg: 'mentor', by: 'mentor-desk', nm: 'Mentor Desk', ev, x, hr, t}.
//
// The sweep runs lazily, at most once a minute, at the start of mtDesk, mtAsk and mtMine (mtSweep): requests whose
// `due` has come (12 h unanswered by their holder: back to the queue; 24 h with no answer at all: to the team, a chat
// question closed instead; answered and quiet for 7 days: closed), the Mentor of the Month once a month, and, hourly,
// mentors away for 30 days (a reminder) and 37 (no longer mentors, after a week's notice) and the newcomers who stayed.
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, FieldPath } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { eligibility, refuse, registered } from './eligibility.js';
import { serverTicket, SUPPORT, supportText } from './support.js';
import { perDb } from './db.js';

export const MT_PLAYER_OPS = ['mtAsk', 'mtTicket', 'mtMine', 'mtReply', 'mtSolve', 'mtClose', 'mtReport', 'mtApply', 'mtWithdraw'];
export const MT_MENTOR_OPS = ['mtDesk', 'mtTake', 'mtAnswer', 'mtRelease', 'mtEscalate', 'mtTakeChat'];
export const MT_AMB_OPS = ['mtAssign', 'mtNudge', 'mtCoach', 'mtEndorse', 'mtBoardSolve'];
export const MT_OPS = [...MT_PLAYER_OPS, ...MT_MENTOR_OPS, ...MT_AMB_OPS];
export const isMtOp = op => MT_OPS.includes(op);
export const MT_ADMIN_OPS = ['mtApps', 'mtDecide', 'setMentor', 'mtList'];

const MIN = 60000, HOUR = 3600000, DAY = 86400000;
/* a player's open requests at once, and one new request a minute */
export const MT_OPEN_MAX = 5, MT_ASK_GAP = MIN;
/* what a mentor answers, and what goes to the team instead (the page sends those to the support ticket form) */
export const MT_TOPICS = ['start', 'econ', 'land', 'war', 'diplo', 'look', 'other'];
export const MT_TEAM_TOPICS = ['shop', 'account', 'bug', 'report'];
export const MT_TOPIC_NAME = { start: 'getting started', econ: 'money, goods and buildings', land: 'land and the map', war: 'war',
  diplo: 'letters, alliances and the Assembly', look: 'Customise, flags and studios', other: 'something else' };
export const MT_LANGS = ['en', 'fr'];
export const MT_STATES = ['open', 'claimed', 'answered', 'amb', 'team', 'solved', 'closed'];
/* open, for the limit and the sweep: still waiting on somebody */
export const MT_OPEN_STATES = ['open', 'claimed', 'answered', 'amb'];
export const MT_SRCS = ['page', 'urgent', 'chat', 'board', 'ticket'];
export const MT_TEXT = 1000, MT_MSGS = 40, MT_IN_A_ROW = 5, MT_THANK_TEXT = 300, MT_WHY_MIN = 10, MT_WHY_TEXT = 600;
export const MT_CLAIM_WAIT = 12 * HOUR, MT_AUTO_TEAM = 24 * HOUR, MT_IDLE_CLOSE = 7 * DAY;
export const MT_ONLINE = 5 * MIN, MT_SWEEP_GAP = MIN, MT_SWEEP_MAX = 60, MT_BELL_MAX = 60;
export const MT_APP_AGE = 3 * DAY, MT_APP_AGAIN = 30 * DAY, MT_APP_WHY = 600, MT_APP_WHEN = 200, MT_APP_EXP = 600;
export const MT_FRESH = 7 * DAY, MT_REMIND = 30 * DAY, MT_LAPSE = 37 * DAY, MT_NOTICE = 7 * DAY;
export const MT_BOARD_AGE = 14 * DAY, MT_CHAT_AGE = DAY, MT_LIST = 40;
export const MT_NOTE_TEXT = 600, MT_ENDORSE_TEXT = 300, MT_REASON_MIN = 10, MT_REASON_TEXT = 600;
export const MT_LETTERS = ['accepted', 'declined', 'removed', 'reminder', 'lapsed', 'motm', 'nudge', 'coach'];
export const MT_BELLS = ['new', 'assigned', 'reply', 'answer', 'thanks', 'returned', 'amb', 'team'];
/* the chats whose help questions the desk lists (the region chats and the open shared ones; never a closed one) */
export const MT_CHAT_SHARED = ['world', 'fr', 'es', 'pp'];
/* the boards that are no region's whose help topics count (the Chancery is closed to most mentors, the Colloquium is
   the developer's): General discussion and the Help board (functions/board.js CB_HELPB) */
export const MT_BOARD_SHARED = ['general', 'help'];

/* Words that ask for help, in English, French and Spanish (functions/regionchat.js marks such a chat line hq; functions/board.js
   tags such a General topic help). Built with letter-aware edges, as \b knows nothing of é or à. Better to miss a
   question than to flag every "how are you": each phrase asks for something. */
const B = '(?<![\\p{L}\\p{N}_])', E = '(?![\\p{L}\\p{N}_])', AP = "\\s*['’`]\\s*";
export const MT_HELP_RE = new RegExp([
  // English
  `${B}(?:can|could|would|will)\\s+(?:some\\s?one|some\\s?body|any\\s?one|any\\s?body|you(?:\\s+guys)?|u|y['’]?all)\\s+(?:please\\s+|pls\\s+|plz\\s+)?help${E}`,
  `${B}help\\s+(?:me|pls|please|plz|needed|wanted)${E}`,
  `${B}(?:please|pls|plz)\\s+help${E}`,
  `${B}(?:i|we)\\s+(?:really\\s+)?need\\s+(?:some\\s+|a\\s+little\\s+|a\\s+bit\\s+of\\s+)?(?:help|advice)${E}`,
  `${B}need\\s+(?:some\\s+)?help\\s+(?:with|on|please|pls)${E}`,
  `${B}how\\s+(?:do|can|should|would|could|did)\\s+(?:i|we)${E}`,
  `${B}how\\s+do\\s+(?:you|u)\\s+(?!like|feel|do${E}|think|know${E}|say${E})`,
  `^\\s*how\\s+to${E}`,
  `${B}(?:any\\s?one|any\\s?body|some\\s?one|some\\s?body)\\s+knows?\\s+(?:how|where|why|what|if)${E}`,
  `${B}(?:i${AP}m|i\\s+am|im)\\s+(?:so\\s+|really\\s+|completely\\s+|totally\\s+|a\\s+bit\\s+)?(?:stuck|lost|confused)${E}`,
  `${B}what\\s+(?:do|should|can)\\s+i\\s+do${E}`,
  `${B}where\\s+(?:do|can|should)\\s+i${E}`,
  `${B}why\\s+(?:can(?:${AP})?t|cannot|can\\s+not|won(?:${AP})?t|doesn(?:${AP})?t|isn(?:${AP})?t)\\s+(?:i|my)${E}`,
  // French
  `${B}quelqu(?:${AP}|\\s*)un\\s+(?:peut|pourrait|pour|veut)\\s+m${AP}aider${E}`,
  `${B}(?:vous\\s+pouvez|pouvez[\\s-]vous|pourriez[\\s-]vous|tu\\s+peux|peux[\\s-]tu|pourrais[\\s-]tu)\\s+m${AP}aider${E}`,
  `${B}aide[zr]?[\\s-]+moi${E}`,
  `${B}(?:besoin|demande)\\s+d${AP}(?:un\\s+peu\\s+d${AP})?aide${E}`,
  `${B}comment\\s+(?:(?:je|faire|fait[\\s-]on|puis[\\s-]je|dois[\\s-]je|faut[\\s-]il)${E}|j${AP}|on\\s+(?:fait|peut|doit|trouve|obtient)${E}|est[\\s-]ce\\s+qu|ça\\s+marche|ca\\s+marche)`,
  `${B}je\\s+(?:suis\\s+)?bloqu[ée]e?s?${E}`,
  `${B}je\\s+bloque${E}`,
  `${B}je\\s+(?:ne\\s+)?comprends?\\s+(?:pas|rien)${E}`,
  `${B}je\\s+(?:ne\\s+)?sais\\s+pas\\s+(?:comment|quoi\\s+faire|où)`,
  `${B}(?:à|a)\\s+l${AP}aide${E}`,
  `${B}où\\s+(?:est[\\s-]ce\\s+que\\s+)?(?:je|j${AP}|on)\\s+(?:peux|peut|trouve|vois|dois)${E}`,
  `${B}(?:aide|help)\\s+(?:svp|stp|s${AP}il\\s+(?:te|vous)\\s+pla[iî]t)`,
  // Spanish (2026-12-19, for the Spanish chat)
  `${B}alguien\\s+(?:me\\s+)?(?:puede|podr[ií]a|quiere)\\s+ayudar${E}`,
  `${B}alguien\\s+(?:puede|podr[ií]a|quiere)\\s+ayudarme${E}`,
  `${B}me\\s+(?:puedes|puede|pueden|podr[ií]as|podr[ií]a|podr[ií]an)\\s+ayudar${E}`,
  `${B}(?:puedes|puede|pueden|podr[ií]as|podr[ií]a|podr[ií]an)\\s+ayudarme${E}`,
  `${B}ay[uú]d(?:a|e|en)me${E}`,
  `${B}(?:necesito|necesitamos)\\s+(?:un\\s+poco\\s+de\\s+|algo\\s+de\\s+|tu\\s+|su\\s+)?(?:ayuda|consejo)${E}`,
  `${B}c[oó]mo\\s+(?:hago|hacemos|puedo|podemos|consigo|obtengo|construyo|debo|funciona|se\\s+(?:hace|puede|consigue|obtiene|construye|juega|gana))${E}`,
  `${B}estoy\\s+(?:muy\\s+|un\\s+poco\\s+|bastante\\s+|totalmente\\s+|completamente\\s+)?(?:atascad|perdid|confundid|trabad|bloquead)[oa]s?${E}`,
  `${B}no\\s+(?:lo\\s+)?entiendo${E}`,
  `${B}no\\s+s[eé]\\s+(?:c[oó]mo|qu[eé]\\s+hacer|d[oó]nde)${E}`,
  `${B}d[oó]nde\\s+(?:encuentro|consigo|puedo|se\\s+(?:encuentra|consigue|compra))${E}`,
  `${B}por\\s*qu[eé]\\s+no\\s+(?:puedo|me\\s+deja)${E}`,
  `${B}(?:ayuda|help)\\s+(?:por\\s+favor|porfa|porfavor|pls|plz)${E}`,
  `${B}(?:por\\s+favor|porfa|porfavor)\\s+ay[uú]d`
].join('|'), 'iu');
export const mtHelpish = x => typeof x === 'string' && MT_HELP_RE.test(x);

const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
/* longer words: line breaks kept (two in a row at most), everything else as line() */
const para = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
  .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const uidOf = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-') ? v : '';
const id20 = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
const num = v => Number(v) || 0;
const ms = v => v && typeof v.toMillis === 'function' ? v.toMillis() : num(v);
const langs = v => { const l = [...new Set(Array.isArray(v) ? v.filter(x => MT_LANGS.includes(x)) : [])]; return l; };
const invalid = msg => { throw new HttpsError('invalid-argument', msg); };
const denied = (msg, code) => { throw new HttpsError('permission-denied', msg, code ? { code } : undefined); };
/* a part of the desk that fails (an index still building after a deploy) is left out, never the whole desk */
const safe = (p, fallback) => p.catch(e => { console.warn('mentors: a part of the desk failed:', e.message); return fallback; });

/* ── who is who ── */

/* who answers on the Mentor Desk: an admin, a moderator, an ambassador, or a player with a mentors/{uid} record ('' for
   anyone else). A moderator holds every tool an ambassador holds (18 Dec 2026: a moderator always has a little more
   than an ambassador, never less; test/role-parity.test.mjs) */
export const mtRole = (who, hasDoc) => !who ? '' : who.admin === true ? 'admin' : who.mod === true ? 'mod' : who.amb === true ? 'amb' : hasDoc ? 'mentor' : '';
export function mtGate(who, hasDoc) {
  const r = mtRole(who, hasDoc);
  if (!r) denied('Only Edictum mentors and ambassadors use the Mentor Desk.', 'mt_mentor_only');
  return r;
}
export function mtAmbGate(who) {
  if (!who || (who.admin !== true && who.mod !== true && who.amb !== true)) denied('Only Edictum ambassadors and staff can do that.', 'mt_amb_only');
  return who.admin === true ? 'admin' : who.mod === true ? 'mod' : 'amb';
}
/* someone's desk role from their records: a staff/{uid} mark (with m, a moderator's), an ambassadors/{uid} record or a
   mentors/{uid} one; '' for none of them */
export const deskRoleOf = (m, a, st) => st && st.exists ? (st.get('m') === true ? 'mod' : 'admin') : a && a.exists ? 'amb' : m && m.exists ? 'mentor' : '';
/* what a role is called in a sentence a player reads */
export const mtRoleWords = r => r === 'amb' ? 'an Edictum Ambassador' : r === 'mod' ? 'an Edictum Moderator' : r === 'admin' ? 'of the Edictum team' : 'an Edictum Mentor';
/* the one acting on the desk: their role, their nation's name and region, their languages and when they became a mentor */
export async function mtMeOf(db, who, role) {
  const [m, s, ban] = await db.getAll(db.doc('mentors/' + who.uid), db.doc('summaries/' + who.uid), db.doc('bans/' + who.uid));
  if (ban.exists) refuse('banned', 'This account is banned. You can contact support.');
  const r = role || mtGate(who, m.exists);
  return { uid: who.uid, role: r, doc: m.exists, nm: line(m.exists ? m.get('nm') : '', 80) || line(s.exists ? s.get('name') : '', 80) || (r === 'mentor' ? 'A mentor' : r === 'amb' ? 'An ambassador' : r === 'mod' ? 'A moderator' : 'The Edictum team'),
    reg: line(m.exists ? m.get('reg') : '', 40) || line(s.exists ? s.get('reg') : '', 40), lang: m.exists && langs(m.get('lang')).length ? langs(m.get('lang')) : MT_LANGS.slice(0, 1),
    since: m.exists ? num(m.get('t')) : 0 };
}

/* ── a request, its life and its sweep (pure, for the tests) ── */

/* the newest line of `a` ('p' the player, 'm' a mentor), or when the request last moved */
export function mtLastWord(r, a) {
  let t = 0;
  for (const m of Array.isArray(r && r.msgs) ? r.msgs : []) if (m && m.a === a) t = Math.max(t, num(m.t));
  return t || num(r && r.la) || num(r && r.t);
}
/* a claimed request waits on its holder since it was claimed, or since the player last wrote */
export const mtWaitSince = r => Math.max(num(r.ct), mtLastWord(r, 'p'));
/* counts toward the player's MT_OPEN_MAX: one they asked themselves (a chat question a mentor took does not) */
export const mtCounts = r => !!r && MT_OPEN_STATES.includes(r.st) && r.src !== 'chat' && r.src !== 'board' && r.src !== 'ticket';
export const mtOpenCount = list => (Array.isArray(list) ? list : []).filter(mtCounts).length;
/* the sweep's next look at a request (ms), or 0 when there is nothing left for it to do */
export function mtDue(r) {
  if (!r || !MT_OPEN_STATES.includes(r.st)) return 0;
  const at = [];
  if (r.st !== 'answered' && !r.at) at.push(num(r.t) + MT_AUTO_TEAM);
  if (r.st === 'claimed' && r.aw === 'm') at.push(mtWaitSince(r) + MT_CLAIM_WAIT);
  if (r.st === 'answered') at.push(mtLastWord(r, 'm') + MT_IDLE_CLOSE);
  return at.length ? Math.min(...at) : 0;
}
/* what the sweep does to a request now: 'team' (a day and no answer at all; a chat question is closed instead, as nobody
   asked the team), 'release' (its holder has not answered for 12 hours), 'close' (answered, and a week with no word from
   the player), or '' */
export function mtSweepAct(r, now) {
  if (!r || !MT_OPEN_STATES.includes(r.st)) return '';
  if (r.st !== 'answered' && !r.at && now - num(r.t) >= MT_AUTO_TEAM) return r.src === 'chat' ? 'close' : 'team';
  if (r.st === 'claimed' && r.aw === 'm' && now - mtWaitSince(r) >= MT_CLAIM_WAIT) return 'release';
  if (r.st === 'answered' && now - mtLastWord(r, 'm') >= MT_IDLE_CLOSE) return 'close';
  return '';
}
/* the lines the player (or a mentor) has written in a row at the end, system lines aside */
export function mtInARow(msgs, a) {
  let n = 0;
  for (let i = (Array.isArray(msgs) ? msgs.length : 0) - 1; i >= 0; i--) { const m = msgs[i]; if (!m || m.a === 's') continue; if (m.a !== a) break; n++; }
  return n;
}
/* a line added: past MT_MSGS, the first question stays and the oldest of the rest go (only system lines get that far) */
export function mtAddMsg(msgs, m) {
  const list = Array.isArray(msgs) ? msgs : [];
  return list.length < MT_MSGS ? list.concat(m) : [list[0], ...list.slice(list.length - MT_MSGS + 2), m];
}
const sys = (r, x, now) => { r.msgs = mtAddMsg(r.msgs, { a: 's', x, t: now }); };
/* a mentor's answer: the line, the state, and whether it is the first (which the stats count) */
export function mtAnswered(r, me, x, now) {
  const first = !r.at;
  return { first, r: { ...r, msgs: mtAddMsg(r.msgs, { a: 'm', by: me.uid, nm: me.nm, r: me.role, x, t: now }), st: 'answered', aw: 'p', la: now, ...(first ? { at: now } : {}) } };
}
/* the mentor who last answered, when the request has no holder any more */
/* a question a mentor took from the chat (src 'chat') that someone else answered there: done, solved by that answer */
export function mtChatSolved(r, nm, now) {
  Object.assign(r, { st: 'solved', sv: now, la: now });
  sys(r, `${nm || 'Someone'} answered it in the chat, so it is closed.`, now);
  return r;
}
export function mtLastMentor(r) {
  if (r && uidOf(r.m)) return { uid: r.m, nm: line(r.mnm, 80) || 'A mentor' };
  const msgs = Array.isArray(r && r.msgs) ? r.msgs : [];
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i] && msgs[i].a === 'm' && uidOf(msgs[i].by)) return { uid: msgs[i].by, nm: line(msgs[i].nm, 80) || 'A mentor' };
  return null;
}
/* on duty and seen in the last MT_ONLINE */
export const mtOnline = (duty, now) => !!duty && duty.on === true && now - ms(duty.t) < MT_ONLINE && ms(duty.t) <= now + MIN;
/* the whole thread, for a support ticket: the first question always, then the newest lines that fit */
export function mtTicketText(r, head, max = 2000) {
  const role = x => x === 'amb' ? 'ambassador' : x === 'mod' ? 'moderator' : x === 'admin' ? 'admin' : 'mentor';
  const who = m => m.a === 'p' ? (line(m.nm, 80) || line(r.nm, 80) || 'The player') : m.a === 'm' ? `${line(m.nm, 80) || 'A mentor'} (${role(m.r)})` : 'Mentor Desk';
  const top = `${head}\n\nTopic: ${MT_TOPIC_NAME[r.topic] || 'something else'}. Language: ${r.lang === 'fr' ? 'French' : 'English'}.\n\n`;
  const lines = (Array.isArray(r.msgs) ? r.msgs : []).filter(Boolean).map(m => `${who(m)}: ${String(m.x || '')}`);
  const first = lines[0] || '', rest = [];
  for (let i = lines.length - 1; i >= 1; i--) {
    if ((top + first + '\n[99 earlier lines left out]\n' + [lines[i], ...rest].join('\n')).length > max) break;
    rest.unshift(lines[i]);
  }
  const skipped = Math.max(0, lines.length - 1 - rest.length);
  return (top + first + (skipped ? `\n[${skipped} earlier ${skipped === 1 ? 'line' : 'lines'} left out]` : '') + (rest.length ? '\n' + rest.join('\n') : '')).slice(0, max);
}
/* an application: may this player apply now? null, or {code, message, readyAt?} */
export function mtApplyGate({ born, now, mentor, app }) {
  if (mentor) return { code: 'mt_already', message: 'You are a mentor already.' };
  if (!(now - num(born) >= MT_APP_AGE)) return { code: 'mt_young', message: `Your nation must be at least ${MT_APP_AGE / DAY} days old before you apply.`, readyAt: num(born) + MT_APP_AGE };
  if (app && app.st === 'new') return { code: 'mt_app_open', message: 'Your application is waiting for an answer already.' };
  if (app && app.st === 'declined' && now - num(app.dt) < MT_APP_AGAIN) {
    const readyAt = num(app.dt) + MT_APP_AGAIN;
    return { code: 'mt_app_wait', message: `You can apply again from ${new Date(readyAt).toISOString().slice(0, 10)}.`, readyAt };
  }
  return null;
}
/* a mentor (a mentors record, not an ambassador) who has done nothing on the desk since `last`: 'remind' at 30 days,
   'lapse' at 37 once reminded at least a week before, 'clear' (the reminder) once they are back, or '' */
export function mtIdleAct(last, rem, now) {
  if (rem && now - num(last) >= MT_LAPSE && now - num(rem) >= MT_NOTICE) return 'lapse';
  if (!rem && now - num(last) >= MT_REMIND) return 'remind';
  if (rem && now - num(last) < MT_REMIND) return 'clear';
  return '';
}
/* the month, as the stats and the award name it (UTC) */
export const mtMonthKey = t => new Date(t).toISOString().slice(0, 7);
export const mtLastMonth = t => { const d = new Date(t); return mtMonthKey(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)); };
export const mtMonthName = m => { const [y, mo] = String(m).split('-').map(Number); return new Date(Date.UTC(y, mo - 1, 1)).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
/* Mentor of the Month among the stats rows [{uid, mon}]: the most thanks (th) and newcomers who stayed (k: sweepKept)
   together, then the most solved, then the most answered, with at least one of the first two; a tie after all three goes to the lower id, so every instance picks the same. null if nobody.
   staff: the ids of the admins and moderators among them, who never win (the owner, 2 Jan 2027); an ambassador may */
export function mtPickWinner(rows, m, staff = new Set()) {
  let best = null;
  for (const row of Array.isArray(rows) ? rows : []) {
    const c = (row && row.mon && row.mon[m]) || {}, th = num(c.th), k = num(c.k), p = th + k, s = num(c.s), a = num(c.a), top = best ? best.th + best.k : 0;
    if (p < 1 || !uidOf(row.uid) || staff.has(row.uid)) continue;
    if (!best || p > top || (p === top && (s > best.s || (s === best.s && (a > best.a || (a === best.a && row.uid < best.uid))))))
      best = { uid: row.uid, th, k, s, a };
  }
  return best;
}

/* ── writing ── */

const reqRef = (db, id) => db.doc('helpReq/' + id);
/* a request written whole, inside a transaction that read it, with the sweep's next look (due) worked out */
export function mtWrite(tx, ref, r) {
  const out = {};
  for (const [k, v] of Object.entries(r)) if (v !== undefined && k !== 'due' && k !== 'id') out[k] = v;
  const due = mtDue(out);
  if (due) out.due = due;
  tx.set(ref, out);
}
async function reqGet(tx, db, d) {
  const id = id20(d.id);
  if (!id) invalid('Choose a request.');
  const s = await tx.get(reqRef(db, id));
  if (!s.exists) refuse('mt_gone', 'That request is no longer there.');
  return { id, ref: s.ref, r: s.data() };
}
const reqOut = s => { const r = { id: s.id, ...s.data() }; delete r.due; return r; };
/* the bell (the page drops a mention with no string reg, so it is always 'mentor') */
export function mtBell(w, db, uid, ev, x, hr, now) {
  if (!uidOf(uid)) return;
  w.create(db.collection('mentions/' + uid + '/m').doc(), { k: 'mentor', reg: 'mentor', by: 'mentor-desk', nm: 'Mentor Desk', ev, x: line(x, 160), hr: hr || '', t: now });
}
async function bells(db, uids, ev, x, hr, now) {
  const to = [...new Set(uids.filter(uidOf))].slice(0, MT_BELL_MAX);
  if (!to.length) return;
  const b = db.batch();
  to.forEach(u => mtBell(b, db, u, ev, x, hr, now));
  await b.commit();
}
/* a letter from the Edictum team (the page draws it from the office 'office-team') */
export function mtLetter(w, db, uid, k, x, now, extra = {}) {
  w.create(db.collection('mentorMail/' + uid + '/items').doc(), { k, x: para(x, 1000), t: now, ...extra });
}
/* the mentor's stats: counts added (thanks, newcomers who stayed, solved and first answers also count in the month), and their last mentor op
   (touch: false when somebody else's act counts for them, a player's thanks) */
const MON_KEY = { thanks: 'th', kept: 'k', solved: 's', ans: 'a' };
export function mtStat(w, db, uid, add, now, touch = true) {
  if (!uidOf(uid)) return;
  const doc = {}, mon = {};
  for (const [k, v] of Object.entries(add || {})) {
    if (!v) continue;
    doc[k] = FieldValue.increment(v);
    if (MON_KEY[k]) mon[MON_KEY[k]] = FieldValue.increment(v);
  }
  if (Object.keys(mon).length) doc.mon = { [mtMonthKey(now)]: mon };
  if (touch) doc.last = now;
  if (Object.keys(doc).length) w.set(db.doc('mentorStats/' + uid), doc, { merge: true });
}
/* who hears of a new request: the mentors who speak its language, then the ambassadors, at most MT_BELL_MAX */
async function bellList(db, lang, but) {
  const [ms_, as] = await Promise.all([safe(db.collection('mentors').where('lang', 'array-contains', lang).limit(MT_BELL_MAX).select().get(), { docs: [] }),
    safe(db.collection('ambassadors').limit(MT_BELL_MAX).select().get(), { docs: [] })]);
  return [...new Set([...ms_.docs, ...as.docs].map(s => s.id))].filter(u => u !== but).slice(0, MT_BELL_MAX);
}
const audit = (w, db, actor, action, target, name, reason) => w.create(db.collection('adminAudit').doc(),
  { actor, action, target, ...(name ? { name } : {}), reason, outcome: 'completed', at: FieldValue.serverTimestamp() });

/* ── the sweep ── */

/* lazily, at most once every MT_SWEEP_GAP (mentorSweep/last): whoever finds it due claims it in a transaction and runs it */
export async function mtSweep(db, now = Date.now()) {
  const ref = db.doc('mentorSweep/last'), s = await ref.get();
  if (now - num(s.get('t')) < MT_SWEEP_GAP) return false;
  const go = await db.runTransaction(async tx => {
    const c = await tx.get(ref);
    if (now - num(c.get('t')) < MT_SWEEP_GAP) return null;
    const th = num(c.get('th')), hourly = now - th >= HOUR;
    tx.set(ref, { t: now, th: hourly ? now : th });
    return { hourly };
  });
  if (!go) return false;
  const qs = await db.collection('helpReq').where('due', '<=', now).limit(MT_SWEEP_MAX).get();
  for (const d of qs.docs) await sweepOne(db, d.ref, now).catch(e => console.warn('mentors: sweep of', d.id, 'failed:', e.message));
  await sweepTickets(db, now).catch(e => console.warn('mentors: the play tickets failed:', e.message));
  if (go.hourly) await sweepKept(db, now).catch(e => console.warn('mentors: counting the newcomers who stayed failed:', e.message));
  await sweepMonth(db, now).catch(e => console.warn('mentors: Mentor of the Month failed:', e.message));
  if (go.hourly) await sweepIdle(db, now).catch(e => console.warn('mentors: the idle check failed:', e.message));
  return true;
}
const sweepSoon = db => mtSweep(db).catch(e => console.warn('mentors: the sweep failed:', e.message));
async function sweepOne(db, ref, now) {
  await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists) return;
    const r = s.data(), act = mtSweepAct(r, now);
    if (!act) { if (num(r.due) !== mtDue(r)) mtWrite(tx, ref, r); return; }
    if (act === 'release') {
      const was = r.m;
      delete r.m; delete r.mnm; delete r.mr; delete r.ct;
      Object.assign(r, { st: 'open', aw: 'm', la: now });
      sys(r, 'No answer came within 12 hours, so the question is back in the queue for any mentor.', now);
      mtBell(tx, db, was, 'returned', `A request you held went back to the queue after 12 hours: ${line(r.x, 120)}`, s.id, now);
    } else if (act === 'team' && r.src === 'ticket') {
      delete r.m; delete r.mnm; delete r.mr;
      Object.assign(r, { st: 'team', esc: { to: 'team', by: 'system', nm: 'Mentor Desk', why: 'No mentor answered within a day.', t: now, auto: true }, sup: r.tk, la: now });
      sys(r, 'No mentor answered within a day. Your support ticket is with the Edictum team, who answer it on the Help page.', now);
    } else if (act === 'team') {
      const esc = { to: 'team', by: 'system', nm: 'Mentor Desk', why: 'No mentor answered within a day.', t: now, auto: true };
      r.sup = serverTicket(tx, db, { by: r.by, topic: 'play', x: mtTicketText(r, 'A help request no mentor answered within a day, sent on to the team by the Mentor Desk.'), name: r.nm, reg: r.reg, src: 'mentor', hr: s.id, now });
      delete r.m; delete r.mnm; delete r.mr;
      Object.assign(r, { st: 'team', esc, la: now });
      sys(r, 'No mentor answered within a day, so the Edictum team has your question now. Their answer comes to your support tickets on the Help page.', now);
      mtBell(tx, db, r.by, 'team', 'The Edictum team has your question now. Their answer comes to your support tickets on the Help page.', s.id, now);
    } else {
      const quiet = r.st === 'answered';
      Object.assign(r, { st: 'closed', la: now });
      sys(r, quiet ? 'Closed after a week with no reply.' : 'Closed: no mentor could answer in time. Ask on the Get help page if you still need help.', now);
    }
    mtWrite(tx, ref, r);
  });
}
/* the admins and moderators among these players, by their claims: an admin's staff/{uid} mark is written by their own page,
   so it may be missing. A failed lookup throws, and the next sweep tries again, rather than an award to the wrong one */
async function staffAmong(uids) {
  const out = new Set();
  for (let i = 0; i < uids.length; i += 100) {
    const r = await getAuth().getUsers(uids.slice(i, i + 100).map(uid => ({ uid })));
    for (const u of r.users) if (u.customClaims?.admin === true || u.customClaims?.mod === true) out.add(u.uid);
  }
  return out;
}
/* a newcomer who stayed: the nation a mentor welcomed (functions/newcomers.js, ambGreet/{uid}) wrote back to them or
   thanked them, and saved at least a week after the letter. Looked at once, ten days after it, and counted for the one
   who is its mentor then; not from that mentor's own connection */
export const MT_KEPT_LOOK = 10 * DAY, MT_KEPT_WEEK = 7 * DAY;
const MT_KEPT_FROM = Date.UTC(2027, 0, 2), MT_KEPT_MAX = 150;
export async function sweepKept(db, now) {
  const at = db.doc('mentorSweep/kept'), s = await at.get(), from = num(s.exists ? s.get('t') : 0) || MT_KEPT_FROM, to = now - MT_KEPT_LOOK;
  if (!(to > from)) return 0;
  const qs = await db.collection('ambGreet').where('t', '>', from).where('t', '<=', to).orderBy('t').limit(MT_KEPT_MAX).get();
  let n = 0;
  for (const g of qs.docs) n += await keptOne(db, g.ref, now);
  await at.set({ t: qs.docs.length < MT_KEPT_MAX ? to : num(qs.docs[qs.docs.length - 1].get('t')) });
  return n;
}
const keptOne = (db, ref, now) => db.runTransaction(async tx => {
  const g = await tx.get(ref), v = g.exists ? g.data() : null, by = v && uidOf(v.by), uid = ref.id, t = num(v && v.t), old = v && v.pb && typeof v.pb === 'object' ? uidOf(v.pb.u) : '';
  if (!by || by === 'gone' || v.wrote !== true || v.sw || v.kc !== undefined || t > now - MT_KEPT_LOOK) return 0;
  const [sm, a, b, l, l0] = await tx.getAll(db.doc('summaries/' + uid), db.doc('accountSeen/' + uid), db.doc('accountSeen/' + by), db.doc('lpair/' + uid + '~' + by), db.doc('lpair/' + uid + '~' + (old || by)));
  const wrote = (p, since) => p.exists && ms(p.get('l')) > since, ip = a.exists && a.get('ip');
  const ok = sm.exists && (!v.f || num(sm.get('f')) === num(v.f)) && num(sm.get('t')) >= t + MT_KEPT_WEEK && (!!v.th || wrote(l, t) || !!old && wrote(l0, num(v.pb.t))) && !(ip && b.exists && b.get('ip') === ip);
  tx.update(ref, { kc: ok ? now : 0 });
  if (ok) mtStat(tx, db, by, { kept: 1 }, now, false);
  return ok ? 1 : 0;
});
/* the rules an award was chosen by (its v). Last month's award chosen by older ones is chosen once more: December 2026
   went to an admin. 2: no admins or moderators. (The newcomers who stayed count from January 2027, the first month that has
   any: no month is chosen again for them) */
const MT_MONTH_RULES = 2;
async function sweepMonth(db, now) {
  const last = mtLastMonth(now), cur = db.doc('mentorMonth/current'), done = c => c.exists && c.get('m') === last && num(c.get('v')) >= MT_MONTH_RULES;
  if (done(await cur.get())) return;
  const got = await Promise.all(['th', 'k'].map(k => db.collection('mentorStats').where(new FieldPath('mon', last, k), '>', 0).limit(500).get()));
  const rows = [...new Map(got.flatMap(qs => qs.docs).map(d => [d.id, d])).values()];
  const win = mtPickWinner(rows.map(d => ({ uid: d.id, mon: d.get('mon') })), last, await staffAmong(rows.map(d => d.id)));
  await db.runTransaction(async tx => {
    const c = await tx.get(cur);
    if (done(c)) return;
    /* chosen again, and the same winner: they have their letter already */
    const told = c.exists && c.get('m') === last ? c.get('uid') : null;
    let nm = '';
    if (win) {
      const [m, sm] = await tx.getAll(db.doc('mentors/' + win.uid), db.doc('summaries/' + win.uid));
      nm = line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80) || 'A mentor';
    }
    const doc = { m: last, uid: win ? win.uid : null, nm, th: win ? win.th : 0, k: win ? win.k : 0, s: win ? win.s : 0, a: win ? win.a : 0, t: now, v: MT_MONTH_RULES };
    tx.set(cur, doc);
    tx.set(db.doc('mentorMonth/' + last), doc);
    if (win && win.uid !== told) mtLetter(tx, db, win.uid, 'motm', `You are Mentor of the Month for ${mtMonthName(last)}: ${win.th} ${win.th === 1 ? 'thank' : 'thanks'}, ${win.k ? `${win.k} ${win.k === 1 ? 'newcomer' : 'newcomers'} who stayed, ` : ''}${win.s} solved and ${win.a} answered. The gold star is yours for the whole of ${mtMonthName(mtMonthKey(now))}.`, now, { m: last });
  });
}
async function sweepIdle(db, now) {
  const qs = await db.collection('mentors').limit(1000).get();
  for (let i = 0; i < qs.docs.length; i += 100) {
    const part = qs.docs.slice(i, i + 100);
    const got = await db.getAll(...part.flatMap(d => [db.doc('mentorStats/' + d.id), db.doc('ambassadors/' + d.id)]));
    for (let j = 0; j < part.length; j++) {
      const m = part[j], st = got[2 * j], amb = got[2 * j + 1];
      if (amb.exists) continue;
      const last = num(st.exists ? st.get('last') : 0) || num(m.get('t')), rem = num(st.exists ? st.get('rem') : 0), act = mtIdleAct(last, rem, now);
      if (act === 'remind') {
        const b = db.batch();
        b.set(st.ref, { rem: now }, { merge: true });
        mtLetter(b, db, m.id, 'reminder', 'You have not been on the Mentor Desk for 30 days. Look in within a week to stay a mentor.', now);
        await b.commit();
      } else if (act === 'clear') await st.ref.update({ rem: FieldValue.delete() });
      else if (act === 'lapse') await dropMentor(db, m.id, 'lapsed', 'You were away from the Mentor Desk for more than 37 days, so you are no longer a mentor. You may apply again whenever you like.', 'system', line(m.get('nm'), 80));
    }
  }
}
/* a mentor no more (removed by an admin, lapsed, or their account closed): the record and the duty go, the requests they
   held but had not answered go back to the queue, and a letter says why (none for a closed account) */
async function dropMentor(db, uid, k, reason, actor, nm) {
  const now = Date.now(), held = await db.collection('helpReq').where('m', '==', uid).limit(200).get();
  for (const h of held.docs) {
    if (h.get('st') !== 'claimed') continue;
    await db.runTransaction(async tx => {
      const s = await tx.get(h.ref);
      if (!s.exists || s.get('st') !== 'claimed' || s.get('m') !== uid) return;
      const r = s.data();
      delete r.m; delete r.mnm; delete r.mr; delete r.ct;
      Object.assign(r, { st: 'open', aw: 'm', la: now });
      sys(r, 'Your mentor has stepped down, so the question is back in the queue for any mentor.', now);
      mtWrite(tx, h.ref, r);
    }).catch(e => console.warn('mentors: releasing', h.id, 'failed:', e.message));
  }
  const b = db.batch();
  b.delete(db.doc('mentors/' + uid));
  b.delete(db.doc('mentorDuty/' + uid));
  if (k) {
    b.set(db.doc('mentorStats/' + uid), { rem: FieldValue.delete() }, { merge: true });
    mtLetter(b, db, uid, k, reason, now, actor && actor !== 'system' ? { by: actor } : {});
    audit(b, db, actor || 'system', 'mentor_' + k, uid, nm, reason);
  }
  await b.commit();
  await (k ? mtLeftDesk(db, uid, now) : mtFreeNewcomers(db, uid, now, true)).catch(e => console.warn('mentors: freeing the newcomers failed:', e.message));
}
/* a role at the desk ended: a mentor's (dropMentor), an ambassador's or a moderator's (functions/admin.js setAmb, setMod),
   their record already gone. Their newcomers are freed unless they still have another of those roles */
export async function mtLeftDesk(db, uid, now = Date.now()) {
  const [m, a, st] = await db.getAll(db.doc('mentors/' + uid), db.doc('ambassadors/' + uid), db.doc('staff/' + uid));
  if (deskRoleOf(m, a, st)) return false;
  await mtFreeNewcomers(db, uid, now, false);
  return true;
}
/* the newcomers a mentor was still the mentor of (functions/newcomers.js, ambGreet/{uid}) go back on the desk's list, for
   another, marked left: they did not ask for it themselves. An account that closes (wipe) leaves neither its name nor its
   letter on their records */
export async function mtFreeNewcomers(db, uid, now, wipe) {
  const qs = await db.collection('ambGreet').where('by', '==', uid).get();
  const docs = qs.docs.filter(s => wipe || num(s.get('until')) > now);
  for (let i = 0; i < docs.length; i += 400) {
    const b = db.batch();
    docs.slice(i, i + 400).forEach(s => b.update(s.ref, { ...(num(s.get('until')) > now && !s.get('sw') ? { sw: now, left: true } : {}), ...(wipe ? { by: 'gone', nm: 'A mentor', x: '' } : {}) }));
    await b.commit();
  }
  /* and not as the one asked to take a nation over, or as the mentor before (nwGive) */
  if (wipe) for (const [k, f] of [['o', 'o.to'], ['pb', 'pb.u']]) {
    const more = (await db.collection('ambGreet').where(f, '==', uid).get()).docs;
    for (let i = 0; i < more.length; i += 400) { const b = db.batch(); more.slice(i, i + 400).forEach(s => b.update(s.ref, { [k]: FieldValue.delete() })); await b.commit(); }
  }
}
/* an account closed (functions/accounts.js): the requests it asked go, and those it held as a mentor go back to the queue */
export async function mtForget(db, uid) {
  if (!uidOf(uid)) return;
  await dropMentor(db, uid, '', '', '', '');
  const mine = await db.collection('helpReq').where('by', '==', uid).select().get();
  for (let i = 0; i < mine.docs.length; i += 400) { const b = db.batch(); mine.docs.slice(i, i + 400).forEach(s => b.delete(s.ref)); await b.commit(); }
}

/* ── support tickets about playing (5 Dec 2026) ──
   A ticket from the Help page about playing (support/{id}, topic 'play', written by the player's browser: src/shim.js)
   goes on the Mentor Desk too: a help request with the ticket's id (helpReq/{id}, src 'ticket', tk: the ticket), in the
   queue like any other; the ticket gets hr. The page asks for it as the ticket is sent (mtTicket); the sweep links any
   it missed. A mentor's answer is added to the ticket as well, so the player and the team read it there (mtAnswer). Not
   for tickets the server opened itself (src 'mentor': a help request sent on to the team) or mail, nor old ones. */
export const MT_TICKET_DAYS = 14;
export const mtTicketOk = (t, now) => !!t && t.topic === 'play' && t.st === 'open' && !t.hr && !t.src && typeof t.by === 'string' && !!uidOf(t.by)
  && typeof t.x === 'string' && !!t.x.trim() && now - msOf(t.t) < MT_TICKET_DAYS * DAY;
const msOf = v => v && typeof v.toMillis === 'function' ? v.toMillis() : Number(v) || 0;
async function linkTicket(db, id, uid, lang, now) {
  const tref = db.doc('support/' + id), ref = reqRef(db, id);
  const r = await db.runTransaction(async tx => {
    const [ts, rs] = await tx.getAll(tref, ref);
    if (!ts.exists) return null;
    const t = ts.data();
    if (uid && t.by !== uid) return null;
    if (rs.exists) return null;
    if (!mtTicketOk(t, now)) return null;
    const x = para(t.x, MT_TEXT), nm = line(t.name, 80) || 'A nation', reg = line(t.reg, 40);
    const q = { by: t.by, nm, reg, lang: MT_LANGS.includes(lang) ? lang : 'en', topic: 'other', x, t: now, la: now, st: 'open', aw: 'm', src: 'ticket', tk: id,
      msgs: [{ a: 'p', by: t.by, nm, x, t: now }] };
    mtWrite(tx, ref, q);
    tx.update(tref, { hr: id });
    return q;
  });
  if (r) await bells(db, await bellList(db, r.lang, r.by), 'new', `${r.nm} asks about playing, in a support ticket: ${line(r.x, 120)}`, id, now);
  return r;
}
async function mtTicket(db, who, d) {
  const id = id20(d.id);
  if (!id) invalid('Choose a ticket.');
  const r = await linkTicket(db, id, who.uid, d.lang, Date.now());
  return { ok: true, id, linked: !!r };
}
async function sweepTickets(db, now) {
  const qs = await db.collection('support').where('topic', '==', 'play').where('st', '==', 'open').limit(60).get();
  for (const d of qs.docs) if (id20(d.id) && mtTicketOk(d.data(), now)) await linkTicket(db, d.id, '', 'en', now).catch(e => console.warn('mentors: ticket', d.id, 'failed:', e.message));
}
/* a mentor's answer to a request from a ticket: on the ticket too, as the team's word, with who wrote it */
const ticketOf = (tx, db, r) => id20(r && r.src === 'ticket' ? r.tk : '') ? tx.get(db.doc('support/' + r.tk)) : null;
function ticketAnswer(tx, ts, uid, me, x, now) {
  if (!ts || !ts.exists || ts.get('st') !== 'open' || (Array.isArray(ts.get('m')) ? ts.get('m').length : 0) >= SUPPORT.MAX_MSGS) return;
  tx.update(ts.ref, { m: FieldValue.arrayUnion({ a: 's', x: supportText(`${me.nm}, ${mtRoleWords(me.role)}, answered on the Mentor Desk:\n\n${x}`, SUPPORT.TEAM_LEN), t: now, by: uid, mt: 1 }),
    w: 'p', pc: 0, lt: FieldValue.serverTimestamp() });
}

/* ── the player's side ── */

async function mtAsk(db, who, d) {
  const topic = typeof d.topic === 'string' ? d.topic : '';
  if (MT_TEAM_TOPICS.includes(topic)) refuse('mt_team_topic', 'The Edictum team answers that one: send a support ticket from the Help page.');
  if (!MT_TOPICS.includes(topic)) invalid('Choose what your question is about.');
  const x = para(d.x, MT_TEXT), lang = MT_LANGS.includes(d.lang) ? d.lang : 'en', to = d.to != null && d.to !== '' ? uidOf(d.to) : '';
  if (d.to != null && d.to !== '' && !to) invalid('Choose a mentor.');
  if (x.length < 10) invalid('Say in a sentence or two what you need help with.');
  if (to === who.uid) refuse('mt_own', 'You cannot ask yourself.');
  await sweepSoon(db);
  const now = Date.now(), ref = db.collection('helpReq').doc();
  const r = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const mine = await tx.get(db.collection('helpReq').where('by', '==', who.uid).limit(100));
    let helper = null;
    if (to) {
      const [m, a, duty, sm, st] = await tx.getAll(db.doc('mentors/' + to), db.doc('ambassadors/' + to), db.doc('mentorDuty/' + to), db.doc('summaries/' + to), db.doc('staff/' + to));
      if (!deskRoleOf(m, a, st)) refuse('mt_not_mentor', 'That player is not a mentor.');
      if (!mtOnline(duty.exists ? duty.data() : null, now)) refuse('mt_offline', 'That mentor has just gone off duty. Ask without choosing one, and every mentor will see it.');
      helper = { nm: line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80) || 'A mentor', r: deskRoleOf(m, a, st) };
    }
    const list = mine.docs.map(s => s.data());
    if (mtOpenCount(list) >= MT_OPEN_MAX) refuse('mt_limit', `You have ${MT_OPEN_MAX} requests open. Solve or close one before you ask again.`);
    const lastT = Math.max(0, ...list.map(q => num(q.t)).filter(t => t <= now));
    if (now - lastT < MT_ASK_GAP) throw new HttpsError('failed-precondition', 'Wait a minute between requests.', { code: 'mt_paced', wait: lastT + MT_ASK_GAP - now });
    const nm = line(e.saved.get('name'), 80) || 'A nation', reg = line(e.n.reg || e.saved.get('reg') || '', 40);
    const q = { by: who.uid, nm, reg, lang, topic, x, t: now, la: now, st: to ? 'claimed' : 'open', aw: 'm', src: to ? 'urgent' : 'page',
      ...(to ? { m: to, mnm: helper.nm, mr: helper.r, ct: now } : {}), msgs: [{ a: 'p', by: who.uid, nm, x, t: now }] };
    mtWrite(tx, ref, q);
    if (to) mtStat(tx, db, to, { take: 1 }, now, false);
    return q;
  });
  const words = line(x, 120);
  if (to) await bells(db, [to], 'new', `${r.nm} asks you directly: ${words}`, ref.id, now);
  else await bells(db, await bellList(db, lang, who.uid), 'new', `${r.nm} asks about ${MT_TOPIC_NAME[topic]}: ${words}`, ref.id, now);
  return { ok: true, id: ref.id, st: r.st, t: now };
}

async function mtMine(db, who) {
  await sweepSoon(db);
  const [qs, app] = await Promise.all([db.collection('helpReq').where('by', '==', who.uid).limit(100).get(), db.doc('mentorApps/' + who.uid).get()]);
  const reqs = qs.docs.map(reqOut).sort((a, b) => num(b.t) - num(a.t));
  return { now: Date.now(), reqs, open: mtOpenCount(reqs), max: MT_OPEN_MAX, app: app.exists ? appOut(app) : null };
}

/* the asker's own request, still open: someone else's answers exactly as a missing one does */
async function ownOpen(tx, db, who, d) {
  const got = await reqGet(tx, db, d);
  if (got.r.by !== who.uid) refuse('mt_gone', 'That request is no longer there.');
  if (!MT_OPEN_STATES.includes(got.r.st)) refuse('mt_closed', got.r.st === 'team' ? 'The Edictum team has this request now: write to them on your support ticket on the Help page.' : 'This request is closed. Ask again if you still need help.');
  return got;
}
async function mtReply(db, who, d) {
  const x = para(d.x, MT_TEXT);
  if (!x) invalid('Write your reply first.');
  const now = Date.now();
  const got = await db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { id, ref, r } = await ownOpen(tx, db, who, d);
    const msgs = Array.isArray(r.msgs) ? r.msgs : [];
    if (msgs.length >= MT_MSGS) refuse('mt_full', 'This conversation is as long as one can be. Solve it and ask again to go on.');
    if (mtInARow(msgs, 'p') >= MT_IN_A_ROW) refuse('mt_wait', 'Wait for a mentor to answer before you write again.');
    r.msgs = msgs.concat({ a: 'p', by: who.uid, nm: r.nm, x, t: now });
    Object.assign(r, { la: now, aw: 'm', ...(r.st === 'answered' ? { st: r.m ? 'claimed' : 'open' } : {}) });
    mtWrite(tx, ref, r);
    return { id, r };
  });
  if (got.r.m) await bells(db, [got.r.m], 'reply', `${got.r.nm}: ${line(x, 120)}`, got.id, now);
  return { ok: true, id: got.id, st: got.r.st };
}

async function mtSolve(db, who, d) {
  const thank = d.thank === true, words = line(d.tx, MT_THANK_TEXT), now = Date.now();
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { id, ref, r } = await ownOpen(tx, db, who, d);
    const helper = r.at ? mtLastMentor(r) : null;
    if (thank && !helper) refuse('mt_no_mentor', 'No mentor has answered this request yet.');
    Object.assign(r, { st: 'solved', sv: now, la: now, ...(thank ? { th: { t: now, ...(words ? { x: words } : {}) } } : {}) });
    mtWrite(tx, ref, r);
    if (helper) {
      mtStat(tx, db, helper.uid, { solved: 1, ...(thank ? { thanks: 1 } : {}) }, now, false);
      if (thank) mtBell(tx, db, helper.uid, 'thanks', `${r.nm} thanked you${words ? ': ' + words : '.'}`, id, now);
    }
    return { ok: true, id, st: 'solved', ...(thank ? { thanked: helper.uid } : {}) };
  });
}

async function mtClose(db, who, d) {
  const now = Date.now();
  return db.runTransaction(async tx => {
    const { id, ref, r } = await ownOpen(tx, db, who, d);
    Object.assign(r, { st: 'closed', la: now });
    sys(r, 'The player withdrew the request.', now);
    mtWrite(tx, ref, r);
    return { ok: true, id, st: 'closed' };
  });
}

async function mtReport(db, who, d) {
  const x = para(d.x, MT_TEXT), now = Date.now();
  if (x.length < 10) invalid('Say in a sentence or two what went wrong.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, hidden: true });
    const { id, ref, r } = await reqGet(tx, db, d);
    if (r.by !== who.uid) refuse('mt_gone', 'That request is no longer there.');
    const about = mtLastMentor(r);
    if (!about) refuse('mt_no_mentor', 'No mentor has written in this request.');
    if (r.rp) refuse('mt_reported', 'You have reported this already. The team will look at it.');
    r.rp = serverTicket(tx, db, { by: who.uid, topic: 'other', x: mtTicketText(r, `A report about mentor ${about.nm} (${about.uid}): ${x}`), name: r.nm, reg: r.reg, src: 'mentor-report', hr: id, now });
    mtWrite(tx, ref, r);
    return { ok: true, id, ticket: r.rp };
  });
}

const appOut = s => ({ uid: s.id, t: num(s.get('t')), nm: line(s.get('nm'), 80), reg: line(s.get('reg'), 40), lang: langs(s.get('lang')), why: String(s.get('why') || ''),
  when: String(s.get('when') || ''), exp: String(s.get('exp') || ''), st: line(s.get('st'), 20) || 'new', dt: num(s.get('dt')), dby: line(s.get('dby'), 128),
  reason: String(s.get('reason') || ''), en: Array.isArray(s.get('en')) ? s.get('en') : [] });
async function mtApply(db, who, d) {
  const why = para(d.why, MT_APP_WHY), when = line(d.when, MT_APP_WHEN), exp = para(d.exp, MT_APP_EXP), lang = langs(d.lang);
  if (why.length < 20) invalid('Tell us in a few sentences why you would like to be a mentor.');
  if (!when) invalid('Say when you are usually around to help.');
  if (!lang.length) invalid('Choose the languages you can help in.');
  if (who.admin || who.mod) refuse('mt_staff', 'Edictum staff hold every mentor tool already.');
  if (who.amb) refuse('mt_amb', 'Ambassadors are mentors already.');
  const now = Date.now();
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: true });
    const ref = db.doc('mentorApps/' + who.uid), [m, app] = await tx.getAll(db.doc('mentors/' + who.uid), ref);
    const gate = mtApplyGate({ born: e.born, now, mentor: m.exists, app: app.exists ? app.data() : null });
    if (gate) throw new HttpsError('failed-precondition', gate.message, { code: gate.code, ...(gate.readyAt ? { readyAt: gate.readyAt } : {}) });
    tx.set(ref, { t: now, nm: line(e.saved.get('name'), 80) || 'A nation', reg: line(e.n.reg || e.saved.get('reg') || '', 40), lang, why, when, exp, st: 'new', en: [] });
    return { ok: true, st: 'new', t: now };
  });
}
async function mtWithdraw(db, who) {
  return db.runTransaction(async tx => {
    const ref = db.doc('mentorApps/' + who.uid), s = await tx.get(ref);
    if (!s.exists || s.get('st') !== 'new') refuse('mt_no_app', 'You have no application waiting.');
    tx.update(ref, { st: 'withdrawn', wt: Date.now() });
    return { ok: true, st: 'withdrawn' };
  });
}

/* ── the Mentor Desk ── */

const statsOut = s => {
  const d = s && s.exists ? s.data() : {};
  return { take: num(d.take), ans: num(d.ans), solved: num(d.solved), thanks: num(d.thanks), esc: num(d.esc), amb: num(d.amb), rsum: num(d.rsum), rn: num(d.rn), kept: num(d.kept),
    ...(d.hrs && typeof d.hrs === 'object' ? { hrs: { d: num(d.hrs.d), e: num(d.hrs.e), z: line(d.hrs.z, 64) } } : {}),
    last: num(d.last), ...(d.rem ? { rem: num(d.rem) } : {}), mon: d.mon && typeof d.mon === 'object' ? d.mon : {} };
};
const dutyOut = (s, now) => { const d = s && s.exists ? s.data() : null; return { on: !!(d && d.on === true), t: d ? ms(d.t) : 0, online: mtOnline(d, now) }; };
const monthOut = s => s && s.exists ? { m: line(s.get('m'), 7), uid: s.get('uid') || null, nm: line(s.get('nm'), 80), th: num(s.get('th')), k: num(s.get('k')), s: num(s.get('s')), a: num(s.get('a')), t: num(s.get('t')) } : null;

/* what every desk shows alike (the questions on the boards and in the chats, and who is on duty), kept 30 seconds an
   instance (for each database: functions/db.js); a take or a solve here throws them away */
const sharedIn = perDb(() => ({ kept: null }));
export const mtDeskStale = () => { sharedIn.clear(); };
async function deskShared(db, regions, now, refresh) {
  const S = sharedIn(db), shared = S.kept;
  if (shared && !refresh && now - shared.at < 30000) return shared.v;
  const v = await Promise.all([deskBoard(db, regions, now), deskChats(db, regions, now), mtDeskOnline(db, now)]).then(([board, chatQs, online]) => ({ board, chatQs, online }));
  S.kept = { at: now, v };
  return v;
}
/* help topics no mentor has answered or solved yet, younger than MT_BOARD_AGE, on every region's board and General
   discussion: mq is the topic's time while it waits (board.js), so one range on one field, no composite index */
async function deskBoard(db, regions, now) {
  const boards = [...regions, ...MT_BOARD_SHARED];
  const lists = await Promise.all(boards.map(reg => safe(db.collection('cb/' + reg + '/posts').where('mq', '>', now - MT_BOARD_AGE).orderBy('mq', 'desc').limit(15)
    .select('ti', 'nm', 'a', 't', 'rc', 'tg', 'hd', 'mh', 'sv', 'rg').get()
    .then(qs => qs.docs.filter(s => !s.get('hd') && !s.get('mh') && !s.get('sv') && s.get('tg') === 'help').map(s => ({ reg, tid: s.id, ti: line(s.get('ti'), 120),
      nm: line(s.get('nm'), 80), a: line(s.get('a'), 128), rg: line(s.get('rg'), 40), t: num(s.get('t')), rc: num(s.get('rc')) }))), [])));
  return lists.flat().sort((a, b) => a.t - b.t).slice(0, MT_LIST);
}
/* help questions in the chats in the last MT_CHAT_AGE that no mentor has taken; index (hq, t desc) on 'chat' */
async function deskChats(db, regions, now) {
  const chats = [...regions, ...MT_CHAT_SHARED];
  const lists = await Promise.all(chats.map(rc => safe(db.collection('rchat/' + rc + '/chat').where('hq', '==', true).where('t', '>', now - MT_CHAT_AGE).orderBy('t', 'desc').limit(15).get()
    .then(qs => qs.docs.filter(s => !s.get('hm') && !(num(s.get('qn')) > 0)).map(s => ({ rc, id: s.id, a: line(s.get('a'), 128), nm: line(s.get('nm'), 80), x: line(s.get('x'), 300),
      t: num(s.get('t')), rg: line(s.get('rg'), 40) || (regions.has(rc) ? rc : ''), ...(s.get('q') === true ? { q: true } : {}) }))), [])));
  return lists.flat().sort((a, b) => b.t - a.t).slice(0, MT_LIST);
}
/* mentors and ambassadors on duty now */
export async function mtDeskOnline(db, now) {
  const qs = await safe(db.collection('mentorDuty').where('on', '==', true).limit(300).get(), { docs: [] });
  const on = qs.docs.filter(s => mtOnline(s.data(), now)).slice(0, 100);
  if (!on.length) return [];
  const got = await db.getAll(...on.flatMap(s => [db.doc('mentors/' + s.id), db.doc('ambassadors/' + s.id), db.doc('summaries/' + s.id), db.doc('staff/' + s.id)]));
  return on.map((s, i) => {
    const m = got[4 * i], a = got[4 * i + 1], sm = got[4 * i + 2], st = got[4 * i + 3];
    if (!deskRoleOf(m, a, st)) return null;
    return { uid: s.id, nm: line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80) || 'A mentor',
      reg: line(m.exists ? m.get('reg') : '', 40) || line(sm.exists ? sm.get('reg') : '', 40), lang: m.exists && langs(m.get('lang')).length ? langs(m.get('lang')) : ['en'],
      r: deskRoleOf(m, a, st), t: ms(s.get('t')) };
  }).filter(Boolean).sort((a, b) => b.t - a.t);
}
/* the mentors, with their stats, duty and last activity (an ambassador's desk, the admin portal) */
async function mentorRows(db, docs, now) {
  const rows = [];
  for (let i = 0; i < docs.length; i += 100) {
    const part = docs.slice(i, i + 100), got = await db.getAll(...part.flatMap(m => [db.doc('mentorStats/' + m.id), db.doc('mentorDuty/' + m.id)]));
    part.forEach((m, j) => {
      const stats = statsOut(got[2 * j]);
      rows.push({ uid: m.id, nm: line(m.get('nm'), 80), reg: line(m.get('reg'), 40), lang: langs(m.get('lang')), since: num(m.get('t')), by: line(m.get('by'), 128),
        stats, duty: dutyOut(got[2 * j + 1], now), last: stats.last });
    });
  }
  return rows.sort((a, b) => b.last - a.last || b.since - a.since);
}
/* the ambassadors' part: every mentor, the applications waiting, and the newest mentors with their latest answers */
async function deskAmb(db, now) {
  const [all, apps] = await Promise.all([safe(db.collection('mentors').limit(500).get(), { docs: [] }), safe(db.collection('mentorApps').where('st', '==', 'new').limit(60).get(), { docs: [] })]);
  const fresh = all.docs.filter(m => now - num(m.get('t')) < MT_FRESH).slice(0, 20);
  const answers = await Promise.all(fresh.map(m => safe(db.collection('helpReq').where('m', '==', m.id).limit(20).get(), { docs: [] }).then(qs => qs.docs.flatMap(s => {
    const r = s.data();
    return (Array.isArray(r.msgs) ? r.msgs : []).filter(x => x && x.a === 'm' && x.by === m.id).map(x => ({ hr: s.id, topic: r.topic, pnm: line(r.nm, 80), q: line(r.x, 200), x: String(x.x || ''), t: num(x.t) }));
  }).sort((a, b) => b.t - a.t).slice(0, 5))));
  return { mentors: await mentorRows(db, all.docs, now), apps: apps.docs.map(appOut).sort((a, b) => a.t - b.t),
    fresh: fresh.map((m, i) => ({ uid: m.id, nm: line(m.get('nm'), 80), since: num(m.get('t')), answers: answers[i] })) };
}
async function mtDesk(db, who, d, me, regions) {
  await sweepSoon(db);
  const now = Date.now(), boss = me.role !== 'mentor';
  const [stats, duty, month, open, mine, second, part] = await Promise.all([db.doc('mentorStats/' + who.uid).get(), db.doc('mentorDuty/' + who.uid).get(),
    db.doc('mentorMonth/current').get(), safe(db.collection('helpReq').where('st', '==', 'open').limit(100).get(), { docs: [] }),
    safe(db.collection('helpReq').where('m', '==', who.uid).limit(100).get(), { docs: [] }), boss ? safe(db.collection('helpReq').where('st', '==', 'amb').limit(60).get(), { docs: [] }) : null,
    deskShared(db, regions, now, d.refresh === true)]);
  /* the desk counts as a mentor op for the idle check, written at most every ten minutes */
  if (now - num(stats.exists ? stats.get('last') : 0) > 10 * MIN) await db.doc('mentorStats/' + who.uid).set({ last: now }, { merge: true });
  const speaks = new Set(me.lang);
  const out = { now, me: { uid: who.uid, role: me.role, nm: me.nm, reg: me.reg, lang: me.lang, since: me.since, duty: dutyOut(duty, now) },
    stats: statsOut(stats), month: monthOut(month), board: part.board, chatQs: part.chatQs, online: part.online,
    queue: open.docs.map(reqOut).filter(r => r.by !== who.uid).sort((a, b) => (speaks.has(a.lang) ? 0 : 1) - (speaks.has(b.lang) ? 0 : 1) || num(a.t) - num(b.t)),
    mine: mine.docs.map(reqOut).filter(r => MT_OPEN_STATES.includes(r.st)).sort((a, b) => num(b.la) - num(a.la)) };
  if (boss) Object.assign(out, { second: second.docs.map(reqOut).sort((a, b) => num(a.t) - num(b.t)), ...(await deskAmb(db, now)) });
  return out;
}

async function mtTake(db, who, d, me) {
  const now = Date.now();
  return db.runTransaction(async tx => {
    const { id, ref, r } = await reqGet(tx, db, d);
    if (r.by === who.uid) refuse('mt_own', 'You cannot take your own request.');
    if (r.st === 'amb') { if (me.role === 'mentor') denied('Only an ambassador or staff can take a request waiting for a second opinion.', 'mt_amb_only'); }
    else if (r.st !== 'open') {
      if (r.m === who.uid && r.st === 'claimed') return { ok: true, id, st: r.st, already: true };
      refuse('mt_taken', r.m && MT_OPEN_STATES.includes(r.st) ? `${line(r.mnm, 80) || 'Another mentor'} has taken this request.` : 'This request is no longer waiting.');
    }
    Object.assign(r, { st: 'claimed', m: who.uid, mnm: me.nm, mr: me.role, ct: now, aw: 'm', la: now });
    sys(r, `${me.nm} is looking at your question.`, now);
    mtWrite(tx, ref, r);
    mtStat(tx, db, who.uid, { take: 1 }, now);
    return { ok: true, id, st: 'claimed' };
  });
}

async function mtAnswer(db, who, d, me) {
  const x = para(d.x, MT_TEXT), now = Date.now();
  if (!x) invalid('Write your answer first.');
  return db.runTransaction(async tx => {
    const { id, ref, r } = await reqGet(tx, db, d);
    if (r.by === who.uid) refuse('mt_own', 'You cannot answer your own request.');
    const ts = await ticketOf(tx, db, r);
    const boss = me.role !== 'mentor';
    if (r.m !== who.uid && !boss) denied('Take the request before you answer it.', 'mt_not_yours');
    if (!MT_OPEN_STATES.includes(r.st)) refuse('mt_closed', 'This request is closed.');
    if ((Array.isArray(r.msgs) ? r.msgs.length : 0) >= MT_MSGS) refuse('mt_full', 'This conversation is as long as one can be. The player can ask again.');
    /* an ambassador or an admin answering a request nobody holds takes it */
    const takes = !r.m || r.st === 'open' || r.st === 'amb';
    if (takes) Object.assign(r, { m: who.uid, mnm: me.nm, mr: me.role, ct: now });
    const { first, r: out } = mtAnswered(r, me, x, now);
    mtWrite(tx, ref, out);
    mtStat(tx, db, who.uid, { ...(takes ? { take: 1 } : {}), ...(first ? { ans: 1, rsum: Math.max(0, now - num(r.t)), rn: 1 } : {}) }, now);
    mtBell(tx, db, r.by, 'answer', `${me.nm}: ${line(x, 120)}`, id, now);
    ticketAnswer(tx, ts, who.uid, me, x, now);
    return { ok: true, id, st: 'answered', first };
  });
}

async function mtRelease(db, who, d, me) {
  const now = Date.now();
  return db.runTransaction(async tx => {
    const { id, ref, r } = await reqGet(tx, db, d);
    if (r.st !== 'claimed' && r.st !== 'answered') refuse('mt_not_held', 'Nobody holds this request.');
    if (r.m !== who.uid && me.role === 'mentor') denied('This request is another mentor’s.', 'mt_not_yours');
    delete r.m; delete r.mnm; delete r.mr; delete r.ct;
    Object.assign(r, { st: 'open', aw: 'm', la: now });
    sys(r, 'Your question is back in the queue, so another mentor can answer it.', now);
    mtWrite(tx, ref, r);
    mtStat(tx, db, who.uid, {}, now);
    return { ok: true, id, st: 'open' };
  });
}

async function mtEscalate(db, who, d, me) {
  const to = d.to === 'amb' || d.to === 'team' ? d.to : '', why = para(d.why, MT_WHY_TEXT), now = Date.now();
  if (!to) invalid('Choose who to send it to: the ambassadors or the team.');
  if (why.length < MT_WHY_MIN) invalid('Say in a sentence why you are sending it on.');
  const got = await db.runTransaction(async tx => {
    const { id, ref, r } = await reqGet(tx, db, d);
    if (r.by === who.uid) refuse('mt_own', 'You cannot send on your own request.');
    if (!MT_OPEN_STATES.includes(r.st)) refuse('mt_closed', 'This request is closed.');
    if (me.role === 'mentor' && r.m && r.m !== who.uid) denied('This request is another mentor’s.', 'mt_not_yours');
    if (me.role === 'mentor' && r.st === 'amb') denied('The ambassadors have this request.', 'mt_amb_only');
    if (to === 'amb' && r.st === 'amb') refuse('mt_amb_already', 'The ambassadors have this request already.');
    const esc = { to, by: who.uid, nm: me.nm, why, t: now };
    delete r.m; delete r.mnm; delete r.mr; delete r.ct;
    if (to === 'amb') {
      Object.assign(r, { st: 'amb', esc, aw: 'm', la: now });
      sys(r, 'A mentor has asked an Edictum Ambassador for a second opinion.', now);
    } else {
      r.sup = serverTicket(tx, db, { by: r.by, topic: 'play', x: mtTicketText(r, `A help request sent on to the team by ${me.nm} (${me.role === 'mentor' ? 'mentor' : me.role === 'amb' ? 'ambassador' : me.role === 'mod' ? 'moderator' : 'admin'}): ${why}`),
        name: r.nm, reg: r.reg, src: 'mentor', hr: id, now });
      Object.assign(r, { st: 'team', esc, la: now });
      sys(r, 'The Edictum team has your question now. Their answer comes to your support tickets on the Help page.', now);
      mtBell(tx, db, r.by, 'team', 'The Edictum team has your question now. Their answer comes to your support tickets on the Help page.', id, now);
    }
    mtWrite(tx, ref, r);
    mtStat(tx, db, who.uid, to === 'amb' ? { amb: 1 } : { esc: 1 }, now);
    return { id, r };
  });
  if (to === 'amb') {
    const as = await safe(db.collection('ambassadors').limit(MT_BELL_MAX).select().get(), { docs: [] });
    await bells(db, as.docs.map(s => s.id).filter(u => u !== who.uid && u !== got.r.by), 'amb', `${me.nm} asks for a second opinion: ${line(got.r.x, 100)}`, got.id, now);
  }
  return { ok: true, id: got.id, st: got.r.st, ...(got.r.sup ? { ticket: got.r.sup } : {}) };
}

async function mtTakeChat(db, who, d, me, regions) {
  const rc = typeof d.rc === 'string' && (regions.has(d.rc) || MT_CHAT_SHARED.includes(d.rc)) ? d.rc : '', lid = id20(d.id), now = Date.now();
  if (!rc || !lid) invalid('Choose a question in a chat.');
  const ref = db.collection('helpReq').doc();
  const out = await db.runTransaction(async tx => {
    const ls = await tx.get(db.doc('rchat/' + rc + '/chat/' + lid));
    if (!ls.exists) refuse('mt_gone', 'That line is no longer in the chat.');
    if (ls.get('hq') !== true && ls.get('q') !== true) refuse('mt_not_q', 'That line is not a help question.');
    const hm = ls.get('hm');
    if (hm && typeof hm === 'object') {
      if (hm.by === who.uid) return { ok: true, already: true, id: id20(hm.hr) || '', rc, line: lid };
      refuse('mt_taken', `${line(hm.nm, 80) || 'A mentor'} is on it already.`);
    }
    const a = uidOf(ls.get('a'));
    if (!a) refuse('mt_gone', 'That line is no longer in the chat.');
    if (a === who.uid) refuse('mt_own', 'You cannot take your own question.');
    if (num(ls.get('qn')) > 0) refuse('mt_answered', 'Someone has answered that question in the chat already.');
    /* its other copy (a newcomer's question in its region and in the World chat) shows who is on it as well */
    const qr = ls.get('qr'), qid = qr && typeof qr === 'object' ? id20(qr.id) : '', uw = id20(ls.get('uw'));
    const oref = qid && typeof qr.reg === 'string' && regions.has(qr.reg) ? db.doc('rchat/' + qr.reg + '/chat/' + qid) : uw ? db.doc('rchat/world/chat/' + uw) : null;
    const os = oref ? await tx.get(oref) : null;
    const x = para(ls.get('x'), MT_TEXT) || '…', nm = line(ls.get('nm'), 80) || 'A nation', reg = regions.has(rc) ? rc : line(ls.get('rg'), 40);
    mtWrite(tx, ref, { by: a, nm, reg, lang: rc === 'fr' ? 'fr' : 'en', topic: 'other', x, t: now, la: now, st: 'claimed', aw: 'm', m: who.uid, mnm: me.nm, mr: me.role, ct: now,
      src: 'chat', ref: { rc, id: lid }, msgs: [{ a: 'p', by: a, nm, x, t: num(ls.get('t')) || now }] });
    const hmv = { hm: { by: who.uid, nm: me.nm, r: me.role, t: now, hr: ref.id } };
    tx.update(ls.ref, hmv);
    if (os && os.exists && !(os.get('hm') && typeof os.get('hm') === 'object')) tx.update(os.ref, hmv);
    mtStat(tx, db, who.uid, { take: 1 }, now);
    return { ok: true, id: ref.id, rc, line: lid };
  });
  mtDeskStale();
  return out;
}

/* ── the ambassadors' part ── */

async function mtAssign(db, who, d, me) {
  const to = uidOf(d.to), now = Date.now();
  if (!to) invalid('Choose a mentor.');
  return db.runTransaction(async tx => {
    const { id, ref, r } = await reqGet(tx, db, d);
    if (!MT_OPEN_STATES.includes(r.st)) refuse('mt_closed', 'This request is closed.');
    if (to === r.by) refuse('mt_own', 'A player cannot answer their own request.');
    const [m, a, sm, st] = await tx.getAll(db.doc('mentors/' + to), db.doc('ambassadors/' + to), db.doc('summaries/' + to), db.doc('staff/' + to));
    if (!deskRoleOf(m, a, st)) refuse('mt_not_mentor', 'That player is not a mentor.');
    const nm = line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80) || 'A mentor';
    Object.assign(r, { m: to, mnm: nm, mr: deskRoleOf(m, a, st), ct: now, la: now, ...(r.st === 'answered' ? {} : { st: 'claimed', aw: 'm' }) });
    sys(r, `Your question has been given to ${nm}.`, now);
    mtWrite(tx, ref, r);
    mtStat(tx, db, to, { take: 1 }, now, to === who.uid);
    if (to !== who.uid) { mtStat(tx, db, who.uid, {}, now); mtBell(tx, db, to, 'assigned', `${me.nm} gave you a request: ${line(r.x, 120)}`, id, now); }
    return { ok: true, id, st: r.st, m: to };
  });
}

async function teamNote(db, who, d, me, k) {
  const uid = uidOf(d.uid), x = para(d.x, MT_NOTE_TEXT), now = Date.now(), hr = k === 'coach' ? id20(d.id) : '';
  if (!uid) invalid('Choose a mentor.');
  if (uid === who.uid) refuse('mt_own', 'That letter would go to yourself.');
  if (x.length < 10) invalid('Write a sentence or two.');
  const m = await db.doc('mentors/' + uid).get();
  if (!m.exists) refuse('mt_not_mentor', 'That player is not a mentor.');
  if (k === 'coach' && now - num(m.get('t')) >= MT_FRESH) refuse('mt_not_fresh', 'Coaching is for mentors in their first week.');
  const b = db.batch();
  mtLetter(b, db, uid, k, x, now, { by: who.uid, nm: me.nm, ...(hr ? { hr } : {}) });
  mtStat(b, db, who.uid, {}, now);
  await b.commit();
  return { ok: true, uid, k };
}
const mtNudge = (db, who, d, me) => teamNote(db, who, d, me, 'nudge');
const mtCoach = (db, who, d, me) => teamNote(db, who, d, me, 'coach');

async function mtEndorse(db, who, d, me) {
  const uid = uidOf(d.uid), v = d.v === 'yes' || d.v === 'concern' ? d.v : '', x = line(d.x, MT_ENDORSE_TEXT), now = Date.now();
  if (!uid) invalid('Choose an application.');
  if (!v) invalid('Back the application or raise a concern.');
  if (v === 'concern' && x.length < 10) invalid('Say in a sentence what the concern is.');
  if (uid === who.uid) refuse('mt_own', 'You cannot endorse yourself.');
  return db.runTransaction(async tx => {
    const ref = db.doc('mentorApps/' + uid), s = await tx.get(ref);
    if (!s.exists || s.get('st') !== 'new') refuse('mt_no_app', 'That application is no longer waiting.');
    const en = (Array.isArray(s.get('en')) ? s.get('en') : []).filter(e => e && e.by !== who.uid).concat({ by: who.uid, nm: me.nm, v, x, t: now }).slice(-30);
    tx.update(ref, { en });
    return { ok: true, uid, en };
  });
}

async function mtBoardSolve(db, who, d, regions) {
  const reg = typeof d.reg === 'string' && (regions.has(d.reg) || MT_BOARD_SHARED.includes(d.reg) || d.reg === 'chancery') ? d.reg : '', tid = id20(d.tid), now = Date.now();
  if (!reg || !tid) invalid('Choose a topic.');
  const boss = who.admin === true || who.mod === true || who.amb === true, me = boss ? await mtMeOf(db, who, mtAmbGate(who)) : null;
  const out = await db.runTransaction(async tx => {
    const ref = db.doc('cb/' + reg + '/posts/' + tid), p = await tx.get(ref);
    if (!p.exists || p.get('hd')) refuse('mt_gone', 'That topic is no longer there.');
    if (!boss && p.get('a') !== who.uid) denied('Only the topic’s author, an ambassador or staff can mark it solved.', 'mt_amb_only');
    if (p.get('sv')) return { ok: true, already: true, sv: p.get('sv') };
    const nm = boss ? me.nm : line(p.get('nm'), 80) || 'A nation', sv = { by: who.uid, nm, t: now };
    tx.update(ref, { sv, mq: FieldValue.delete() });
    if (boss) mtStat(tx, db, who.uid, {}, now);
    return { ok: true, sv };
  });
  mtDeskStale();
  return out;
}

const PLAYER = { mtAsk, mtTicket, mtMine, mtReply, mtSolve, mtClose, mtReport, mtApply, mtWithdraw };
const MENTOR = { mtDesk, mtTake, mtAnswer, mtRelease, mtEscalate, mtTakeChat };
const AMB = { mtAssign, mtNudge, mtCoach, mtEndorse };
export async function mentors(db, who, d, regions) {
  const op = d.op;
  if (op === 'mtBoardSolve') return mtBoardSolve(db, who, d, regions);
  if (Object.hasOwn(AMB, op)) { const role = mtAmbGate(who); return AMB[op](db, who, d, await mtMeOf(db, who, role), regions); }
  if (Object.hasOwn(MENTOR, op)) return MENTOR[op](db, who, d, await mtMeOf(db, who, mtRole(who, false) || ''), regions);
  if (Object.hasOwn(PLAYER, op)) return PLAYER[op](db, who, d, regions);
  invalid('Unknown request.');
}

/* ── the admin portal (adminConsole, admins only; functions/admin.js) ── */

async function usersOf(uids) {
  const out = new Map();
  for (let i = 0; i < uids.length; i += 100) {
    const r = await getAuth().getUsers(uids.slice(i, i + 100).map(uid => ({ uid }))).catch(() => ({ users: [] }));
    for (const u of r.users) out.set(u.uid, { registered: registered(u), created: Date.parse(u.metadata?.creationTime || '') || 0 });
  }
  return out;
}
async function mtApps(db) {
  const now = Date.now(), [fresh, done] = await Promise.all([db.collection('mentorApps').where('st', '==', 'new').limit(100).get(),
    db.collection('mentorApps').orderBy('dt', 'desc').limit(40).get()]);
  const decided = done.docs.filter(s => s.get('st') === 'accepted' || s.get('st') === 'declined').slice(0, 30), all = [...fresh.docs, ...decided];
  const ids = [...new Set(all.map(s => s.id))], [users, sums] = await Promise.all([usersOf(ids), ids.length ? db.getAll(...ids.map(u => db.doc('summaries/' + u))) : []]);
  const nation = new Map(sums.map(s => [s.id, s.exists ? { name: line(s.get('name'), 80), reg: line(s.get('reg'), 40), pop: num(s.get('pop')), f: num(s.get('f')) } : null]));
  const row = s => { const u = users.get(s.id); return { ...appOut(s), registered: !!(u && u.registered), acct: u ? u.created : 0, age: u && u.created ? Math.floor((now - u.created) / DAY) : null, nation: nation.get(s.id) || null }; };
  return { at: now, apps: fresh.docs.map(row).sort((a, b) => a.t - b.t), decided: decided.map(row) };
}
async function userOf(uid) {
  try { return await getAuth().getUser(uid); } catch { throw new HttpsError('not-found', 'No such player.'); }
}
/* a mentor must have a linked sign-in, and is not staff or an ambassador already (who hold every mentor tool) */
function mayMentor(u) {
  if (!registered(u)) throw new HttpsError('failed-precondition', 'A mentor needs a linked sign-in account, and this player has none.');
  if (u.customClaims?.admin === true || u.customClaims?.mod === true) throw new HttpsError('failed-precondition', 'That player is Edictum staff.');
  if (u.customClaims?.amb === true) throw new HttpsError('failed-precondition', 'That player is an ambassador, who holds every mentor tool already.');
}
async function mtDecide(db, actor, d) {
  const uid = uidOf(d.uid), ok = d.ok === true, reason = para(d.reason, MT_REASON_TEXT);
  if (!uid) invalid('Choose an application.');
  if (reason.length < MT_REASON_MIN) invalid(`Write the reason the player will read (at least ${MT_REASON_MIN} characters).`);
  const u = await userOf(uid);
  if (ok) mayMentor(u);
  const now = Date.now();
  return db.runTransaction(async tx => {
    const ref = db.doc('mentorApps/' + uid), s = await tx.get(ref);
    if (!s.exists || s.get('st') !== 'new') throw new HttpsError('failed-precondition', 'That application is no longer waiting.');
    const nm = line(s.get('nm'), 80);
    if (ok) tx.set(db.doc('mentors/' + uid), { t: now, by: actor, nm, reg: line(s.get('reg'), 40), lang: langs(s.get('lang')).length ? langs(s.get('lang')) : ['en'] });
    tx.update(ref, { st: ok ? 'accepted' : 'declined', dt: now, dby: actor, reason });
    mtLetter(tx, db, uid, ok ? 'accepted' : 'declined', reason, now, { by: actor });
    audit(tx, db, actor, ok ? 'mentor_accepted' : 'mentor_declined', uid, nm, reason);
    return { uid, ok, st: ok ? 'accepted' : 'declined' };
  });
}
async function setMentor(db, actor, d) {
  const uid = uidOf(d.uid), on = d.on === true, reason = para(d.reason, MT_REASON_TEXT);
  if (!uid) invalid('Choose a player.');
  if (!on && reason.length < MT_REASON_MIN) invalid(`Write the reason the player will read (at least ${MT_REASON_MIN} characters).`);
  const u = await userOf(uid);
  if (on) mayMentor(u);
  const now = Date.now(), [m, sm, app] = await db.getAll(db.doc('mentors/' + uid), db.doc('summaries/' + uid), db.doc('mentorApps/' + uid));
  const nm = line(m.exists ? m.get('nm') : '', 80) || line(sm.exists ? sm.get('name') : '', 80);
  if (!on) {
    if (!m.exists) return { uid, mentor: false, already: true };
    await dropMentor(db, uid, 'removed', reason, actor, nm);
    return { uid, mentor: false };
  }
  if (m.exists) return { uid, mentor: true, already: true };
  const why = reason || 'Appointed a mentor by the Edictum team.', b = db.batch();
  b.set(db.doc('mentors/' + uid), { t: now, by: actor, nm: nm || 'A nation', reg: line(sm.exists ? sm.get('reg') : '', 40), lang: langs(d.lang).length ? langs(d.lang) : ['en'] });
  if (app.exists && app.get('st') === 'new') b.update(app.ref, { st: 'accepted', dt: now, dby: actor, reason: why });
  mtLetter(b, db, uid, 'accepted', why, now, { by: actor });
  audit(b, db, actor, 'mentor_appointed', uid, nm, why);
  await b.commit();
  return { uid, mentor: true };
}
async function mtList(db) {
  const now = Date.now(), [all, month] = await Promise.all([db.collection('mentors').limit(1000).get(), db.doc('mentorMonth/current').get()]);
  return { at: now, mentors: await mentorRows(db, all.docs, now), month: monthOut(month) };
}
const ADMIN = { mtApps, mtDecide, setMentor, mtList };
export function mentorAdmin(db, actor, d) {
  if (!Object.hasOwn(ADMIN, d.op)) invalid('Unknown console request.');
  return ADMIN[d.op](db, actor, d);
}

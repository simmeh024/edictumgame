import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, FieldPath, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { eligibility, refuse, nationJSON } from './eligibility.js';
import { pushChatMention } from './letters.js';
import { nwFounded } from './newcomers.js';
import { MT_HELP_RE, MT_OPEN_STATES, mtRole, mtStat, mtAnswered, mtChatSolved, mtWrite, mtDeskStale } from './mentors.js';
import DATA from './civic-data.json' with { type: 'json' };
import { gifIn, gifShown } from './gifs.js';
import { almCardIn } from './almanac-core.js';
import { WORLD_AT, gwPorts } from './gateway-rules.js';

/* Region chat: one live channel per region, where the region's nations talk in short lines. Written only here (civic
   ops rcPost, rcDelete), so every line carries the author the server knows; read only by the region's own nations and
   admins (firestore.rules).
     rchat/{reg}/chat/{id}   a line {a, nm, x, t, exp, st?}: the author's uid and nation name as it was, the words, the
                             server's time (ms), when Firestore's time-to-live policy may delete it (exp, RC_KEEP on)
                             and an Edictum staff mark (st 'admin' or 'mod')
     rcPace/{uid}            {p, h}: the times of the player's lines in the last hour and a hash of their last words,
                             server-only
   The lines are a 'chat' collection with the author in `a`, as the alliance channels are, so deleting an account or an
   admin removing or banning a nation takes them too (functions/accounts.js, functions/admin.js).
   Any nation writes in its own region's chat: a Registered Nation RC_HOUR lines an hour, a guest RC_GUEST_HOUR. Blocking a nation (lblock, Letters) hides
   its lines in the blocker's game; the author is not told. A reported line is a 'post' report rc:<reg>:<id>, which the
   admin portal removes (functions/admin.js, delete_post).
   Staff (an admin or mod claim) also, from the admin portal's Region chats page or a line's menu:
     - write in any region's chat as the Edictum team (rcPost team: a line {tm: true, nm 'Edictum team', a: the staff
       member's uid}), which needs no nation there;
     - silence a player (rcMute: rcMute/{uid} {until, perm?, amb?, why, by, t, nm, reg}), for an hour, a day, a week, 30 days
       or until lifted, optionally removing their lines of the last 24 hours in that region; rcPost refuses a silenced
       player, who reads their own silence (firestore.rules) and sees it in place of the writing box; admins read every
       one. rcUnmute lifts it. Both are in the audit log; staff cannot be silenced.
   An Edictum Ambassador (claim amb, functions/admin.js setAmb) may silence a player too (marked amb, so the player is
   told an ambassador did it), the same way, but takes no lines
   with it (no wipe), cannot silence another ambassador, and lifts only the silences they set themselves (rcUnmute;
   staff lift any). Since 18 December 2026 an ambassador may also hold one line for the moderators (rcHold): its words
   (and picture) move to rcHeld/{reg~id}, the server's alone, and the line stays as an empty one marked hd, which every
   game draws as "held for a moderator". A note waits in ambNotes (kind 'held'); a moderator puts the line back or deletes
   it (rcRelease). Staff may hold a line too (a moderator holds every ambassador's tool; test/role-parity.test.mjs).
   A line may answer another line of the same chat (re: it keeps r {id, a, nm, x} with a few of its words) and @mention
   up to RC_MN nations of the region (mn: the ids the writer's game picked; the server keeps those whose saved name
   follows an @ in the words, who have not blocked the writer, as mn {uid: name}). Each one mentioned, and the author of
   the line answered, gets mentions/{uid}/m/{id} {k: 'chat', by, nm, reg, rc, x, t, rp?} for their bell, and a push
   notification when they are not in the game (functions/letters.js, pushChatMention). Reactions (rcReact): one of
   RC_REACT per nation per line, kept as rv {uid: kind} on the line; rcForget takes a nation's away with its account.
   A nation founded a moment ago is welcomed in its region's chat (rcHello, which its game asks once the new record is
   saved): a line {a: the new nation's uid, nm, x, t, exp, sys: 'found'} that the game draws as an announcement with a
   Welcome button (see rcHello for when it is written).
   The first nation of a region to open a route to another region is named in its region's chat too (rcRoute, sys 'rt').
   An admin's line may carry a picture (rcPost pic, see rcPicIn): the line keeps a small copy for the chat to show,
   im {s, w, h, fw, fh, k}, and the picture itself is rcimg/{reg}/chat/{id} {a, d, k, t, exp} under the line's id, read
   only when a reader opens it. rcimg's collection is a 'chat' collection too, with the author in `a` and the same `exp`,
   so the time-to-live policy, an account's deletion and an admin's removal of a nation take it with the lines.
   Any player's line may carry a GIF from the GIF search (rcPost gf {id, w, h}, functions/gifs.js), with words or without:
   the line keeps gf, and the game draws it from GIPHY by its id. Only a GIF the server showed the writer is taken.
   An admin also writes a system message to every region at once (rcCast): the same line, {a, nm 'Edictum team', x, t,
   exp, st 'admin', tm: true, sys: 'all'}, in each region's chat under one id, which the game draws as a notice from the
   team; rcUncast takes it out of every region again. A game from before draws it as an ordinary Edictum team line.
   The world chat is one more channel beside the regions' (RC_WORLD, rchat/world/chat/{id}): every nation, of any region,
   reads it and writes in it, with the same ops (rcPost, rcReact, rcDelete, rcMute's wipe) given reg 'world'. A line there
   also carries what readers in other regions cannot look up, as the Community Board's posts do: the author's region
   (rg), flag (fk: its key in chatFlags, rcFlagKey; lines before 13 Dec 2026 carry the flag itself, fl), rank (rk, the index the author's game sends), alliance (al {n, c?}) and Founding Supporter
   mark (fd). Mentions there name any nation, of any region. Its lines count in the player's hour with their region lines
   (rcPace p), and come at most one every RC_WORLD_GAP; the repeat check is its own (rcPace w, wh: the time and words of
   the player's last world line). No welcome lines and no messages to every region go there.
   The French chat (RC_FR, rchat/fr/chat/{id}; 2026-11-20) is a second such channel, for the nations that play in French:
   the same lines, marks and ops as the world chat, which the game shows on its own tab when the interface is in French
   or the player turned it on in Settings › Chat (dmx.rf). Its pacing is its own (rcPace f, fh), and staff read it in the
   admin portal whatever their language.
   The Spanish chat (RC_ES, rchat/es/chat/{id}; 2026-12-19) is the same again for the nations that play in Spanish: its
   own tab when the interface is in Spanish or the player turned it on in Settings › Chat (dmx.rs), paced on its own
   (rcPace s, sh), read by staff whatever their language.
   The Par Pari chat (RC_PP, rchat/pp/chat/{id}; 2026-12-20, docs/par-pari.md) is the chat of Par Pari, the ranked
   head-to-head of every region: the same lines, marks and ops as the world chat, on its own tab (Par Pari) for every
   player unless they turned it off in Settings › Chat (dmx.pp 0), paced on its own (rcPace pp, pph; p is the hour's
   lines). The server writes every ranked match there as a line of its own (functions/parpari.js: a 'parpari', sys
   'pp', tm), which players answer and react to like any line; an answer quotes it as Par Pari. No Colloquium
   proclamation goes there, so it stays on Par Pari.
   The ambassadors' chat (RC_AMB, rchat/amb/chat/{id}; 2026-11-23) is a third, closed one: only Edictum Ambassadors
   (claim amb) and staff (admin or mod) write in it, react in it or read it (firestore.rules: staff, or a player with an
   ambassadors/{uid} record), so they can talk over help questions and players to look after away from the players. Its
   lines carry the same marks, it is paced on its own (rcPace b, bh), and a mention there names only an ambassador or a
   member of staff (ambassadors/{uid} or staff/{uid}), as no one else could read the line.
   The Council chat (RC_WAC, rchat/wac/chat/{id}; 2026-11-27) is a fourth, closed one, for the World Assembly Council
   (functions/council.js): the Delegates holding a seat (a councilSeats/{uid} record, which the Council writes and takes
   away with the seat) and staff write, react and read there; a mention names only one of them.
   The mentors' chat (RC_MENTORS, rchat/mentors/chat/{id}; 2026-12-05) is a fifth, closed one, for the Edictum Mentors
   (a mentors/{uid} record, functions/mentors.js), the ambassadors and staff (firestore.rules: staff, or a mentors/{uid}
   or ambassadors/{uid} record), paced on its own (rcPace m, mh); a mention there names only one of them.
   Together they are RC_SHARED, the chats that are no one region's.
   Help questions (2026-12-05, functions/mentors.js): a player's line in a region's chat, the world chat or the French
   chat that is a newcomer's question (q) or whose words ask for help (MT_HELP_RE) is marked hq, so the page draws a (!)
   on it and the Mentor Desk lists it; never a team line, staff's, an ambassador's or a mentor's, nor in a closed chat.
   A mentor (or an ambassador or admin) answering such a line marks it taken, hm {by, nm, r, t}, unless a mentor took it
   already from the desk (mtTakeChat, which adds hr: the request it made); it counts as an answer in their stats, and
   when they are the one who took it, their answer goes on that request too.
   A nation in its first week may ask the region a question (rcPost q: true, 2026-11-29): the line is marked q, at most
   RC_ASK_DAY a day (rcPace q). An answer to it (a line answering it, by anyone but the asker) counts on the question
   (qn, and qb {a, nm} the first to answer). A question still unanswered after RC_ASK_WAIT goes up to the world chat
   (rcAskUp, which the asker's game asks for, or any game of the region a little later): a copy there under the asker's
   name, marked q with qr {reg, id} (an answer there counts on both), and a pointer in the ambassadors' chat; the region's
   line keeps up (when) and uw (the world line's id). */
/* RC_RANKS bounds the rank index a game may send with a line, a rank card or a nation card: a sanity bound, not the
   ladder's length, and well clear of it (the ladder was 72 ranks on 14 November 2026 and 103 on the 25th, so the top
   index is 102). A card above the bound is refused outright, so this must stay ahead of every ladder the game ships. */
export const RC_WORLD = 'world', RC_FR = 'fr', RC_ES = 'es', RC_PP = 'pp', RC_AMB = 'amb', RC_WAC = 'wac', RC_MENTORS = 'mentors', RC_SHARED = [RC_WORLD, RC_FR, RC_ES, RC_PP, RC_AMB, RC_WAC, RC_MENTORS], RC_WORLD_GAP = 4000, RC_RANKS = 299;
/* a chat that is no one region's: the world chat, the French or Spanish chat, the Par Pari chat, or a closed one (ambassadors, Council, mentors) */
export const rcShared = reg => RC_SHARED.includes(reg);
/* each region's chat keeps how lively it is, for the list of regions mentors, ambassadors and staff read (2026-12-05):
   rchat/{reg} {t: its newest line, h: {hour: lines}}, the hours (since 1970, UTC) of the last day only */
export const RC_ACT_HOURS = 24;
export function rcActNext(prev, now) {
  const hr = Math.floor(now / 3600000), h = {}, old = prev && prev.h && typeof prev.h === 'object' ? prev.h : {};
  for (const [k, v] of Object.entries(old)) { const n = Number(k); if (Number.isInteger(n) && n > hr - RC_ACT_HOURS && n <= hr && Number(v) > 0) h[k] = Math.floor(Number(v)); }
  h[hr] = (h[hr] || 0) + 1;
  return { t: Math.max(now, Number(prev && prev.t) || 0), h };
}
/* the lines of the last day in such a record */
export const rcActDay = (a, now) => { const hr = Math.floor(now / 3600000); return Object.entries(a && a.h && typeof a.h === 'object' ? a.h : {}).reduce((k, [x, v]) => k + (Number(x) > hr - RC_ACT_HOURS && Number(x) <= hr ? Math.max(0, Number(v) | 0) : 0), 0); };
/* who may write in another region's chat as themselves: Edictum Mentors, ambassadors and staff (mentor: their mentors record) */
export const rcRoams = (who, mentor) => !!(who && (who.admin || who.mod || who.amb || mentor));
/* a help question: a newcomer's (q) or a line that asks for help (hq); who has answered it (qa), each counted once */
export const RC_QA_MAX = 50;
export const rcAsks = s => !!s && (s.get('q') === true || s.get('hq') === true);
export const rcAnswerers = s => { const a = s && s.get('qa'); return Array.isArray(a) ? a.filter(u => typeof u === 'string') : []; };
export const rcFirstAnswer = (s, uid) => !rcAnswerers(s).includes(uid);
/* who may write, react and read in a shared chat: everyone, but the ambassadors' chat only ambassadors and staff, the
   Council chat only the seats of the Council (who.wac, read by withSeat) and staff, and the mentors' chat only mentors
   (who.mt, read by withSeat), ambassadors and staff */
export const rcMayUse = (reg, who) => reg === RC_AMB ? !!(who && (who.admin || who.mod || who.amb)) : reg === RC_WAC ? !!(who && (who.admin || who.mod || who.wac))
  : reg === RC_MENTORS ? !!(who && (who.admin || who.mod || who.amb || who.mt)) : true;
const ambOnly = (reg, who) => {
  if (rcMayUse(reg, who)) return;
  if (reg === RC_WAC) throw new HttpsError('permission-denied', 'Only the Delegates on the World Assembly Council and staff talk in the Council chat.', { code: 'rc_wac_only' });
  if (reg === RC_MENTORS) throw new HttpsError('permission-denied', 'Only Edictum Mentors, ambassadors and staff talk in the mentors’ chat.', { code: 'rc_mentor_only' });
  throw new HttpsError('permission-denied', 'Only Edictum Ambassadors and staff talk in the ambassadors’ chat.', { code: 'rc_amb_only' });
};
/* a line or a reaction in the Council chat: does this account hold a seat (councilSeats/{uid}); in the mentors' chat, is
   it a mentor (mentors/{uid}) */
async function withSeat(db, who, d) {
  if (d.reg === RC_MENTORS && !who.admin && !who.mod && !who.amb) {
    const s = await db.doc('mentors/' + who.uid).get();
    return s.exists ? { ...who, mt: true } : who;
  }
  if (d.reg !== RC_WAC || who.admin || who.mod) return who;
  const s = await db.doc('councilSeats/' + who.uid).get();
  return s.exists ? { ...who, wac: true } : who;
}
/* a closed chat's readers: the records that let a nation read it, so a mention there names only them */
const CLOSED_READERS = { [RC_AMB]: ['ambassadors/', 'staff/'], [RC_WAC]: ['councilSeats/', 'staff/'], [RC_MENTORS]: ['mentors/', 'ambassadors/', 'staff/'] };
/* each shared chat's own pacing fields in rcPace: the time and the words of the player's last line there */
const RC_SHARED_PACE = { [RC_WORLD]: ['w', 'wh'], [RC_FR]: ['f', 'fh'], [RC_ES]: ['s', 'sh'], [RC_PP]: ['pp', 'pph'], [RC_AMB]: ['b', 'bh'], [RC_WAC]: ['c', 'ch'], [RC_MENTORS]: ['m', 'mh'] };
/* a shared chat's name, as messages and the audit log say it */
const RC_SHARED_NAME = { [RC_WORLD]: 'the world chat', [RC_FR]: 'the French chat', [RC_ES]: 'the Spanish chat', [RC_PP]: 'the Par Pari chat', [RC_AMB]: 'the ambassadors’ chat', [RC_WAC]: 'the Council chat', [RC_MENTORS]: 'the mentors’ chat' };
/* a chat the browser names: a region of the game or a shared chat, or '' */
const chatOf = (d, regions) => typeof d.reg === 'string' && (regions.has(d.reg) || rcShared(d.reg)) ? d.reg : '';
export const RC_TEXT = 300, RC_GAP = 1500, RC_MINUTE = 12, RC_HOUR = 150, RC_GUEST_HOUR = 20, RC_SAME = 120000, RC_KEEP = 30 * 86400000;
const id20 = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
/* any line's id: Firestore's own, or a system line's that is written once under a name (ws3-<uid>, sym-<id>-o,
   wac-count-<month>), which players react to and staff remove as they do any other. Letters, digits, - and _ from a letter
   or digit on: never a path, nor a name Firestore keeps for itself */
export const rcLineId = v => typeof v === 'string' && /^[A-Za-z0-9][\w-]{0,139}$/.test(v) ? v : '';
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
/* the same words, however they are spaced or capitalised, for the repeat check */
const sameKey = x => line(x, RC_TEXT).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export const RC_OPS = ['rcPost', 'rcDelete', 'rcMute', 'rcUnmute', 'rcReact', 'rcHello', 'rcCast', 'rcUncast', 'rcAskUp', 'rcWillow', 'rcRoute', 'rcHold', 'rcRelease', 'rcPin', 'rcDuel'];
/* questions from nations in their first week (see the header) */
export const RC_ASK_AGE = 7 * 86400000, RC_ASK_DAY = 3, RC_ASK_WAIT = 15 * 60000, RC_ASK_UP_MAX = 86400000;
export const RC_MN = 5, RC_REACT = ['hear', 'ha', 'bravo', 'shame', 'fire', 'love', 'wow', 'hmm', 'sad', 'angry', 'hundred', 'thanks', 'eyes', 'salute'], RC_RV_MAX = 300;
export const isRegionChatOp = op => RC_OPS.includes(op);
/* how long a silence lasts, in hours: 0 is until lifted (kept as a far-off until, with perm) */
export const RC_MUTE_HOURS = [1, 24, 168, 720, 0], RC_FOREVER = Date.UTC(2100, 0, 1), RC_WIPE = 86400000;
const uidOf = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-') ? v : '';
const staffOnly = who => { if (!who.admin && !who.mod) throw new HttpsError('permission-denied', 'Only Edictum staff can do that.'); };
/* a silence still running at `now`, or null; amb: an ambassador set it */
export function rcSilence(data, now) {
  if (!data || !Number.isFinite(data.until) || data.until <= now) return null;
  return { until: data.until, perm: data.perm === true, why: typeof data.why === 'string' ? data.why : '', ...(data.amb === true ? { amb: true } : {}) };
}
const whenText = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

/* pictures (admins only). The game draws each picture anew on a canvas (nothing of a camera's metadata goes with it)
   and sends two data URLs: th, the small copy the line shows (JPEG, PNG or WebP, at most RC_THUMB_MAX bytes and
   RC_THUMB_SIDE pixels a side), and d, the picture (those or a GIF, kept as sent so it still moves; at most RC_PIC_MAX
   bytes, which with base64 keeps its document under Firestore's 1 MiB, and RC_PIC_SIDE pixels a side). The server checks
   each is what it says it is, by its first bytes, and keeps the sizes the game measured only to lay the picture out. */
export const RC_IMG_KINDS = ['jpeg', 'png', 'webp', 'gif'], RC_THUMB_MAX = 48 * 1024, RC_PIC_MAX = 700 * 1024, RC_THUMB_SIDE = 640, RC_PIC_SIDE = 4096;
const MAGIC = {
  jpeg: b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: b => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  gif: b => b.length > 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString('latin1')),
  webp: b => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
};
/* a data URL of a picture of one of `kinds`, at most `max` bytes, whose bytes are that kind: {kind, size}, or null */
export function rcPicData(s, max, kinds = RC_IMG_KINDS) {
  if (typeof s !== 'string' || s.length > Math.ceil(max / 3) * 4 + 40) return null;
  const m = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);
  if (!m || !kinds.includes(m[1]) || m[2].length % 4) return null;
  const b = Buffer.from(m[2], 'base64');
  return b.length && b.length <= max && MAGIC[m[1]](b) ? { kind: m[1], size: b.length } : null;
}
const px = (v, max) => Number.isInteger(v) && v >= 1 && v <= max ? v : 0;
/* the picture a line carries, from rcPost's pic {th, w, h, d, fw, fh}: {im, d, kind} or, for anything else, a refusal */
export function rcPicIn(p) {
  const bad = () => { throw new HttpsError('invalid-argument', 'That picture cannot be posted. Choose a PNG, JPEG, WebP or GIF picture.', { code: 'rc_pic' }); };
  if (!p || typeof p !== 'object' || Array.isArray(p)) bad();
  const th = rcPicData(p.th, RC_THUMB_MAX, ['jpeg', 'png', 'webp']), full = rcPicData(p.d, RC_PIC_MAX);
  const w = px(p.w, RC_THUMB_SIDE), h = px(p.h, RC_THUMB_SIDE), fw = px(p.fw, RC_PIC_SIDE), fh = px(p.fh, RC_PIC_SIDE);
  if (!th || !full || !w || !h || !fw || !fh) bad();
  return { im: { s: p.th, w, h, fw, fh, k: full.kind }, d: p.d, kind: full.kind };
}

/* how long the player must wait before another line: a second and a half after the last, at most RC_MINUTE in any
   minute and `hour` in any hour (RC_HOUR, or RC_GUEST_HOUR for a guest). p: the times of their lines (ms), newest last */
export function rcWait(p, now, hour = RC_HOUR) {
  const recent = (Array.isArray(p) ? p : []).filter(t => typeof t === 'number' && t <= now && now - t < 3600000).sort((a, b) => a - b);
  let wait = recent.length ? recent[recent.length - 1] + RC_GAP - now : 0;
  const minute = recent.filter(t => now - t < 60000);
  if (minute.length >= RC_MINUTE) wait = Math.max(wait, minute[minute.length - RC_MINUTE] + 60000 - now);
  if (recent.length >= hour) wait = Math.max(wait, recent[recent.length - hour] + 3600000 - now);
  return { wait: Math.max(0, wait), recent };
}

/* a card a line may carry (2026-11-18, the owner picked "quick commands"): the writer typed /stock, /rank or /nation <name>
   and their game sends what it shows, as cd. Only these fields, in these ranges, are kept; the words of the line are the
   command as typed. A nation card names a nation of the writer's region (any region, in the world chat) that the server
   finds, under the name saved on it. The figures are the writer's game's, as a /stock or /rank line is about the writer.
     {k: 'stock', v: [5 amounts], r: [5 a day]}   food, timber, iron, oil, goods
     {k: 'rank', i: rank, p: points, n: achievements}
     {k: 'nation', id, nm, pop, ci: cities, hx: hexes, i: rank, al?: alliance name}
     {k: 'border', id: a border agreement of this region (functions/borders.js), drawn by each reader's game}
     {k: 'help', s: the key of a section of How to play (/help <topic>), drawn by each reader's game}
     {k: 'alm', t, at, e?, ky?, go?, sc?: a date shared from the Almanac (functions/almanac-core.js, almCardIn), drawn by
       each reader's game with its countdown and a bell for the reader's own Almanac}  */
export const RC_CARDS = ['stock', 'rank', 'nation', 'border', 'help', 'alm'];
const num = (v, lo, hi) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x * 10) / 10)) : null; };
const int = (v, lo, hi) => { const x = Number(v); return Number.isInteger(x) && x >= lo && x <= hi ? x : null; };
/* rkn: which numbering a published rank index is written in (the game: RK_MARK_VER), kept beside it so a reader can
   tell a place on today's ladder from one on the ladder as it stood before the middle ranks were added. A game from
   before that sends none, and the reader then reads the index on the older numbering. */
export const rkVer = c => { const n = int(c && c.rkn, 0, 9); return n == null ? {} : { rkn: n }; };
export function rcCardIn(c) {
  const bad = () => { throw new HttpsError('invalid-argument', 'That card cannot be shown.', { code: 'rc_card' }); };
  if (!c || typeof c !== 'object' || Array.isArray(c) || !RC_CARDS.includes(c.k)) bad();
  if (c.k === 'stock') {
    if (!Array.isArray(c.v) || !Array.isArray(c.r) || c.v.length !== 5 || c.r.length !== 5) bad();
    const v = c.v.map(x => num(x, 0, 1e9)), r = c.r.map(x => num(x, -1e7, 1e7));
    if (v.includes(null) || r.includes(null)) bad();
    return { k: 'stock', v, r };
  }
  if (c.k === 'rank') {
    const i = int(c.i, 0, RC_RANKS), p = int(c.p, 0, 1e8), n = int(c.n, 0, 1e5);
    if (i == null || p == null || n == null) bad();
    return { k: 'rank', i, p, n, ...rkVer(c) };
  }
  if (c.k === 'border') {
    const id = typeof c.id === 'string' && /^[a-z0-9]{12}$/.test(c.id) ? c.id : '';
    if (!id) bad();
    return { k: 'border', id };
  }
  if (c.k === 'alm') { const o = almCardIn(c, Date.now()); if (!o) bad(); return o; }
  if (c.k === 'help') {
    const s = typeof c.s === 'string' && /^[a-z0-9-]{1,40}$/.test(c.s) ? c.s : '';
    if (!s) bad();
    return { k: 'help', s };
  }
  const id = typeof c.id === 'string' && /^[\w-]{1,128}$/.test(c.id) ? c.id : '', pop = num(c.pop, 0, 1e9), ci = int(c.ci, 0, 1e4), hx = int(c.hx, 0, 1e6), i = int(c.i, 0, RC_RANKS);
  if (!id || pop == null || ci == null || hx == null || i == null) bad();
  const al = line(c.al, 40);
  return { k: 'nation', id, pop, ci, hx, i, ...rkVer(c), ...(al ? { al } : {}) };
}

async function rcPost(db, who, d, regions) {
  /* world: the line goes to a chat every region shares (the world chat, the French or the Spanish chat), named by shared */
  const x = line(d.x, RC_TEXT), team = d.team === true, re = d.re ? id20(d.re) : '', world = rcShared(d.reg), shared = world ? d.reg : '';
  /* a picture: an admin's alone, with or without words */
  if (d.pic != null && !who.admin) throw new HttpsError('permission-denied', 'Only Edictum admins can post pictures in the chat.');
  const pic = d.pic != null ? rcPicIn(d.pic) : null;
  const cd = d.cd != null ? rcCardIn(d.cd) : null;
  if (cd && pic) throw new HttpsError('invalid-argument', 'A card goes on its own line.');
  /* a GIF from the GIF search (functions/gifs.js), with words or without */
  const gf = d.gf != null ? gifIn(d.gf) : null;
  if (gf && (pic || cd)) throw new HttpsError('invalid-argument', 'A GIF goes on a line of its own, with words or without.');
  /* a question to the region: words alone, in the region's own chat, never an answer itself */
  const isQ = d.q === true;
  if (isQ && (team || world || pic || cd || gf || d.re)) throw new HttpsError('invalid-argument', 'A question to the region is a line of words of its own, in the region chat.');
  /* a duel (Edict, Army, Gold; see rcDuel): a line of its own, with words or without, never the team's, never in a closed chat */
  const du = d.du != null ? rcDuelIn(d.du) : null;
  if (du && (pic || cd || gf || isQ || team)) throw new HttpsError('invalid-argument', 'A duel goes on a line of its own, with words or without.');
  if (du && world && CLOSED_READERS[shared]) throw new HttpsError('invalid-argument', 'Duels are for the region chats, the World chat and the French chat.');
  if (!x && !pic && !gf && !du) throw new HttpsError('invalid-argument', 'Write something first.');
  if (team) staffOnly(who);
  if (world) ambOnly(shared, who);
  if (d.re && !re) throw new HttpsError('invalid-argument', 'Choose a line to answer.');
  const asked = [...new Set(Array.isArray(d.mn) ? d.mn.map(uidOf).filter(u => u && u !== who.uid) : [])].slice(0, RC_MN);
  /* a help question (see the header): a player's words, in a chat that is open to them all */
  const helpish = !team && !CLOSED_READERS[shared] && !who.admin && !who.mod && !who.amb && (isQ || (!!x && MT_HELP_RE.test(x)));
  let tell = [], hmTaken = false;
  const flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    /* the team writes in any region, open or not, with no nation of its own there */
    const e = await eligibility(tx, who, team ? { linked: false, nation: false, hidden: true, allowClosedRegion: true } : { linked: false });
    const home = team ? '' : e.n.reg || e.saved.get('reg') || '';
    /* a mentor, an ambassador or staff writes in another region's chat as themselves; the line carries their region */
    const away = !world && !team && typeof d.reg === 'string' && !!d.reg && d.reg !== home && regions.has(d.reg);
    const mentorAway = away && !rcRoams(who, false) ? (await tx.get(db.doc('mentors/' + who.uid))).exists : false;
    const roam = away && rcRoams(who, mentorAway);
    if (roam && isQ) throw new HttpsError('invalid-argument', 'A question to the region goes in your own region’s chat.');
    const reg = world ? shared : team ? (typeof d.reg === 'string' && regions.has(d.reg) ? d.reg : '') : roam ? d.reg : home;
    if (team && !reg) throw new HttpsError('invalid-argument', 'Choose a region.');
    if (!world && !regions.has(reg)) refuse('rc_region', 'Your nation has no region to talk in.');
    if (world && !team && !regions.has(home)) refuse('rc_region', 'Your nation has no region to talk from.');
    if (!world && !team && typeof d.reg === 'string' && d.reg && d.reg !== reg) refuse('rc_region', 'Your nation is in another region now. Reload the game to join its chat.');
    /* in a shared chat, the author's marks: their shop (the Founding Supporter mark) and alliance, read with the pacing */
    const extra = (world || roam) && !team ? [db.doc('shop/' + who.uid), db.doc('allyOf/' + who.uid)] : [];
    /* a region's line counts on its chat's activity record */
    const act = world ? null : db.doc('rchat/' + reg);
    const pace = db.doc('rcPace/' + who.uid), got0 = await tx.getAll(pace, db.doc('rcMute/' + who.uid), ...extra, ...(act ? [act] : [])), now = Date.now();
    const [ps, ms] = got0, shop = extra.length ? got0[2] : null, ally = extra.length ? got0[3] : null, actS = act ? got0[got0.length - 1] : null;
    /* a GIF: one the GIF search showed this player */
    if (gf) await gifShown(tx, db, who.uid, gf);
    const sil = rcSilence(ms.exists ? ms.data() : null, now);
    if (sil) throw new HttpsError('failed-precondition', `You are silenced in the ${world ? 'chats' : 'region chat'}${sil.perm ? '' : ' until ' + whenText(sil.until)}${sil.why ? ': ' + sil.why : ''}.`, { code: 'rc_silenced', until: sil.until, perm: sil.perm, why: sil.why, ...(sil.amb ? { amb: true } : {}) });
    /* a guest writes RC_GUEST_HOUR lines in any hour; a sign-in lifts it to RC_HOUR */
    const guest = !team && e.kind === 'guest';
    const { wait, recent } = rcWait(ps.exists ? ps.get('p') : [], now, guest ? RC_GUEST_HOUR : RC_HOUR);
    if (guest && recent.length >= RC_GUEST_HOUR) {
      const w = recent[recent.length - RC_GUEST_HOUR] + 3600000 - now, m = Math.max(1, Math.ceil(w / 60000));
      throw new HttpsError('failed-precondition', `Guests can send ${RC_GUEST_HOUR} lines an hour. You can write again in ${m} ${m === 1 ? 'minute' : 'minutes'}, or link a sign-in to chat freely.`, { code: 'rc_guest', wait: w, max: RC_GUEST_HOUR });
    }
    /* a shared chat: one line every RC_WORLD_GAP at most, each chat on its own */
    const [pw, ph] = world ? RC_SHARED_PACE[shared] : ['', 'h'];
    const wLast = world && ps.exists ? Number(ps.get(pw)) || 0 : 0, slow = Math.max(wait, wLast && wLast <= now ? wLast + RC_WORLD_GAP - now : 0);
    if (slow > 0) throw new HttpsError('failed-precondition', `Slow down a little. You can write again in ${Math.ceil(slow / 1000)} ${Math.ceil(slow / 1000) === 1 ? 'second' : 'seconds'}.`, { code: 'rc_paced', wait: slow });
    /* the same words again, or the same picture with the same words (each shared chat's on their own) */
    const h = hash(sameKey(x) + (pic ? '#' + pic.im.s.length + pic.im.s.slice(-48) : '') + (gf ? '#gif:' + gf.id : '') + (du ? '#duel' : '')), last = world ? wLast : recent.length ? recent[recent.length - 1] : 0;
    if (ps.exists && ps.get(ph) === h && now - last < RC_SAME) refuse('rc_same', 'You just wrote that.');
    /* a duel: one challenge every RC_DUEL_GAP at most (rcPace dz), in any chat */
    const dz = du && ps.exists ? Number(ps.get('dz')) || 0 : 0;
    if (du && dz && dz <= now && now - dz < RC_DUEL_GAP) { const s = Math.ceil((dz + RC_DUEL_GAP - now) / 1000); refuse('rc_duel_pace', `You can call another duel in ${s} ${s === 1 ? 'second' : 'seconds'}.`); }
    /* a question: from a nation in its first week, RC_ASK_DAY a day */
    const asked0 = isQ ? (Array.isArray(ps.exists ? ps.get('q') : null) ? ps.get('q') : []).map(Number).filter(t => t > now - 86400000 && t <= now) : [];
    if (isQ && now - e.born > RC_ASK_AGE) refuse('rc_ask_old', 'Questions to the region are for nations in their first week. Ask in the chat as anyone would.');
    if (isQ && asked0.length >= RC_ASK_DAY) refuse('rc_ask_day', `You have asked the region ${RC_ASK_DAY} questions today. Ask in the chat as anyone would, or ask again tomorrow.`);
    /* a nation card: the nation is there, in this region (any, in the world chat), and goes under its saved name */
    if (cd && cd.k === 'nation') {
      const ns = await tx.get(db.doc('nations/' + cd.id)), nm = ns.exists ? line(ns.get('name'), 80) : '';
      if (!nm || (!world && ns.get('reg') !== reg)) refuse('rc_card', 'That nation is not in this region.');
      cd.nm = nm;
    }
    /* a border card: the agreement is of this region, never in the world chat */
    if (cd && cd.k === 'border') {
      const bs = await tx.get(db.doc('borders/' + cd.id));
      if (world || !bs.exists || bs.get('reg') !== reg) refuse('rc_card', 'That border agreement is not of this region.');
    }
    /* the line answered: in the same chat, still there */
    let r = null, rs = null;
    /* an answer to a newcomer's question counts on it (and on the region's line, for one that went up to the world chat) */
    const qUp = [];
    if (re) {
      rs = await tx.get(db.doc('rchat/' + reg + '/chat/' + re));
      if (!rs.exists) refuse('rc_gone', 'That line is no longer in the chat.');
      /* a Par Pari result (sys 'pp', functions/parpari.js) is quoted as Par Pari, not as the Edictum team */
      const ppR = rs.get('sys') === 'pp' && rs.get('a') === 'parpari';
      r = { id: re, a: line(rs.get('a'), 128), nm: ppR ? 'Par Pari' : rs.get('tm') === true ? 'Edictum team' : line(rs.get('nm'), 80) || 'A nation', x: line(rs.get('x'), 90),
        ...(rs.get('tm') === true && !ppR ? { tm: true } : {}), ...(ppR ? { pp: true } : {}), ...(rs.get('im') ? { im: true } : {}), ...(rs.get('gf') ? { gf: true } : {}) };
      if (rcAsks(rs) && r.a !== who.uid && rcFirstAnswer(rs, who.uid)) {
        qUp.push([rs.ref, !rs.get('qb'), rs]);
        /* its other copy: the region's line a World chat copy came from (qr), or the World chat copy of a region's line (uw) */
        const qr = rs.get('qr'), qid = qr && typeof qr === 'object' ? id20(qr.id) : '', uw = !world ? id20(rs.get('uw')) : '';
        const other = world && qid && typeof qr.reg === 'string' && regions.has(qr.reg) ? db.doc('rchat/' + qr.reg + '/chat/' + qid) : uw ? db.doc('rchat/' + RC_WORLD + '/chat/' + uw) : null;
        if (other) {
          const os = await tx.get(other);
          if (os.exists && rcAsks(os) && rcFirstAnswer(os, who.uid)) qUp.push([os.ref, !os.get('qb'), os]);
        }
      }
    }
    /* help questions (functions/mentors.js): is the writer a mentor (who.mt, or their mentors record), whose own words are
       never one; and a help question answered: marked taken (hm) by the first mentor to answer, or, for the mentor who
       took it from the desk, their answer on its request (hr) */
    const qLine = qUp.length ? qUp[0][2] : null, hqTo = qLine && !team ? qLine : null;
    /* this answer is the question's first: it closes it */
    const opened = !!qLine && !qUp.some(([, , s]) => Number(s.get('qn')) > 0);
    const mtDoc = !who.admin && !who.mod && !who.amb && !who.mt && (helpish || hqTo) ? await tx.get(db.doc('mentors/' + who.uid)) : null;
    const mtR = team ? '' : mtRole(who, who.mt === true || !!(mtDoc && mtDoc.exists)), hq = helpish && !mtR;
    let hmSet = false, hmReq = null, hmClose = null;
    /* the mentor who took it (hm, on either copy) answering on its request (hr); anyone else's answer closes that request */
    const hm0 = qLine ? qUp.map(([, , s]) => s.get('hm')).find(h => h && typeof h === 'object') : null;
    if (hqTo && mtR && !hm0) hmSet = true;
    if (hm0 && id20(hm0.hr)) {
      const hs = await tx.get(db.doc('helpReq/' + hm0.hr));
      if (hs.exists && MT_OPEN_STATES.includes(hs.get('st'))) { if (hm0.by === who.uid && hs.get('m') === who.uid && mtR) hmReq = hs; else hmClose = hs; }
    }
    /* the nations mentioned: of this region (of any, in the world chat), named after an @, not blocking the writer; and
       the author answered. In a closed chat, only those who read it (CLOSED_READERS) */
    const readers = CLOSED_READERS[shared] || [], closed = readers.length > 0, k = 2 + readers.length;
    const low = x.toLowerCase(), mn = {}, toTell = new Map();
    const ask = asked.concat(r && !r.tm && !r.pp && r.a !== who.uid && !asked.includes(r.a) ? [r.a] : []);
    const got = ask.length ? await tx.getAll(...ask.flatMap(u => [db.doc('nations/' + u), db.doc('lblock/' + u + '~' + who.uid), ...readers.map(c => db.doc(c + u))])) : [];
    ask.forEach((u, i) => {
      const n = got[k * i], block = got[k * i + 1], nm = n.exists ? line(n.get('name'), 80) : '';
      if (!nm || block.exists || (!world && n.get('reg') !== reg)) return;
      if (closed && !readers.some((c, j) => got[k * i + 2 + j].exists)) return;
      if (asked.includes(u) && low.includes('@' + nm.toLowerCase())) { mn[u] = nm; toTell.set(u, false); }
      else if (r && u === r.a) toTell.set(u, true);
    });
    /* a duel for one nation: the nation its words @mention (mn), so it hears of it as of any mention */
    if (du && du.to && !mn[du.to]) refuse('rc_duel_to', 'Name the nation you challenge with an @ before its name. It must be able to read this chat.');
    const ref = db.collection('rchat/' + reg + '/chat').doc(), me = team ? 'Edictum team' : line(e.saved.get('name'), 80) || 'A nation';
    /* a team line keeps the staff member's own nation name (wn), so readers see who on the team wrote it */
    const wn = team && e.saved && e.saved.exists ? line(e.saved.get('name'), 80) : '';
    /* the author as a reader in another region sees them: region, flag, rank, alliance, Founding Supporter mark */
    let marks = {};
    const fl = team ? '' : rcFlagOf(e.n), fk = rcFlagKey(fl), rk = Number.isInteger(d.rk) && d.rk >= 0 && d.rk <= RC_RANKS ? d.rk : null;
    if (extra.length) {
      const aid = ally.exists && typeof ally.get('a') === 'string' && /^[\w-]{1,128}$/.test(ally.get('a')) ? ally.get('a') : '';
      const al = aid ? await tx.get(db.doc('alliances/' + aid)) : null, mem = al && al.exists && al.get('mem') && typeof al.get('mem') === 'object' ? al.get('mem') : {};
      const an = al && al.exists && mem[who.uid] ? line(al.get('name'), 40) : '', col = an && /^#[0-9a-fA-F]{6}$/.test(al.get('col') || '') ? al.get('col').toUpperCase() : '';
      const tg = an && /^[A-Z0-9]{2,4}$/.test(al.get('tg') || '') ? al.get('tg') : '', ty = an && ['def', 'trade', 'culture', 'research'].includes(al.get('ty')) ? al.get('ty') : '';
      marks = { rg: home, ...(fk ? { fk } : {}), ...(rk != null ? { rk, ...rkVer(d) } : {}), ...(an ? { al: { n: an, ...(col ? { c: col } : {}), ...(tg ? { t: tg } : {}), ...(ty ? { y: ty } : {}) } } : {}),
        ...(shop.exists && shop.get('owns.founder') ? { fd: true } : {}) };
    }
    /* a line of the writer's own region keeps their flag and rank too (no more reads: the record is open already), so a
       mentor or member of staff visiting the region's chat, whose page does not hold its nations, still sees them */
    else if (!world && !team) marks = { ...(fk ? { fk } : {}), ...(rk != null ? { rk, ...rkVer(d) } : {}) };
    tx.set(pace, { p: recent.concat(now).slice(-RC_HOUR), ...(world ? { [pw]: now, [ph]: h } : { h }), ...(isQ ? { q: asked0.concat(now).slice(-RC_ASK_DAY) } : {}), ...(du ? { dz: now } : {}) }, { merge: true });
    const exp = Timestamp.fromMillis(now + RC_KEEP);
    const hm = hmSet ? { hm: { by: who.uid, nm: me, r: mtR, t: now } } : {};
    /* each answerer counts once on the line (qa), and the first names it (qb) */
    for (const [qref, first, s] of qUp) tx.update(qref, { qn: FieldValue.increment(1), ...(rcAnswerers(s).length < RC_QA_MAX ? { qa: FieldValue.arrayUnion(who.uid) } : {}),
      ...(first ? { qb: { a: who.uid, nm: me } } : {}), ...(hmSet && qref.path === hqTo.ref.path ? hm : {}) });
    /* a mentor's answer counts on their figures: answered, and solved for the one that closed the question */
    const qWait = qLine ? Math.max(0, now - (Number(qLine.get('t')) || now)) : 0;
    if (hmReq) {
      const { first, r: answered } = mtAnswered(hmReq.data(), { uid: who.uid, nm: me, role: mtR }, x || (du ? '⚔️ A duel' : gf ? 'A GIF' : '📷 A picture'), now);
      mtWrite(tx, hmReq.ref, Object.assign(answered, { st: 'solved', sv: now }));
      mtStat(tx, db, who.uid, { ...(first ? { ans: 1, rsum: Math.max(0, now - (Number(hmReq.get('t')) || now)), rn: 1 } : {}), solved: 1 }, now);
    } else if (qLine && mtR) mtStat(tx, db, who.uid, { ans: 1, ...(opened ? { solved: 1, rsum: qWait, rn: 1 } : {}) }, now);
    if (hmClose) mtWrite(tx, hmClose.ref, mtChatSolved(hmClose.data(), me, now));
    if (act) tx.set(act, rcActNext(actS && actS.exists ? actS.data() : null, now));
    hmTaken = hmSet || !!hmClose || !!hmReq || opened;
    if (marks.fk) rcFlagPut(tx, db, fl, flagsPut);
    tx.create(ref, { a: who.uid, nm: me, x, t: now, exp, ...marks, ...(isQ ? { q: true } : {}), ...(hq ? { hq: true } : {}),
      ...(who.admin ? { st: 'admin' } : who.mod ? { st: 'mod' } : {}), ...(team ? { tm: true, ...(wn ? { wn } : {}) } : {}), ...(r ? { r } : {}), ...(Object.keys(mn).length ? { mn } : {}), ...(pic ? { im: pic.im } : {}), ...(gf ? { gf } : {}), ...(cd ? { cd } : {}), ...(du ? { du: rcDuelNew(du, mn, now) } : {}) });
    if (pic) tx.create(db.doc('rcimg/' + reg + '/chat/' + ref.id), { a: who.uid, d: pic.d, k: pic.kind, t: now, exp });
    for (const [u, rp] of toTell) tx.create(db.collection('mentions/' + u + '/m').doc(), { k: 'chat', by: who.uid, nm: me, reg, rc: ref.id, x: line(x, 160) || (du ? '⚔️ A duel: Edict, Army, Gold' : gf ? 'A GIF' : '📷 A picture'), t: now, ...(rp ? { rp: true } : {}) });
    tell = [...toTell].map(([u, rp]) => ({ u, rp, nm: me }));
    return { ok: true, id: ref.id, reg, t: now, ...(isQ ? { q: true } : {}), ...(hq ? { hq: true } : {}), ...(hmSet ? { hm: true } : {}), ...(hmReq ? { hr: hmReq.id } : {}), ...(qUp.length ? { qa: true } : {}), ...(Object.keys(mn).length ? { mn } : {}), ...(guest ? { guest: true, left: Math.max(0, RC_GUEST_HOUR - recent.length - 1), gt: recent.concat(now).slice(-RC_GUEST_HOUR) } : {}) };
  });
  rcFlagSeen(flagsPut);
  if (hmTaken) mtDeskStale();
  /* a push notification for those not in the game; never holds the line up */
  if (tell.length) await Promise.all(tell.map(t => pushChatMention(db, t.u, who.uid, t.nm, t.rp, shared).catch(() => 0)));
  return out;
}

/* a reaction: the same one again takes it back; another replaces it */
async function rcReact(db, who, d, regions) {
  const reg = chatOf(d, regions), id = rcLineId(d.id), kind = RC_REACT.includes(d.k) ? d.k : '';
  if (!reg || !id || !kind) throw new HttpsError('invalid-argument', 'Choose a line and a reaction.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    if (!rcShared(reg) && !rcRoams(who, false) && (e.n.reg || e.saved.get('reg')) !== reg && !(await tx.get(db.doc('mentors/' + who.uid))).exists) throw new HttpsError('permission-denied', 'React in your own region’s chat.');
    ambOnly(reg, who);
    const ref = db.doc('rchat/' + reg + '/chat/' + id), s = await tx.get(ref);
    if (!s.exists) refuse('rc_gone', 'That line is no longer in the chat.');
    const rv = s.get('rv') && typeof s.get('rv') === 'object' ? s.get('rv') : {}, had = rv[who.uid] || '', pick = had === kind ? '' : kind;
    if (pick && !had && Object.keys(rv).length >= RC_RV_MAX) refuse('rc_full', 'This line has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    return { ok: true, k: pick };
  });
}
/* a nation's reactions go with its account (functions/accounts.js) or its removal by an admin (functions/admin.js) */
export async function rcForget(db, uid, regs) {
  if (!uidOf(uid)) return 0;
  const found = await Promise.all([...new Set([...regs, ...RC_SHARED])].map(reg => db.collection('rchat/' + reg + '/chat').where(new FieldPath('rv', uid), 'in', RC_REACT).get().catch(() => ({ docs: [] }))));
  const docs = found.flatMap(q => q.docs);
  if (!docs.length) return 0;
  const w = db.bulkWriter();
  await Promise.all([Promise.all(docs.map(s => w.update(s.ref, new FieldPath('rv', uid), FieldValue.delete()))), w.close()]);
  return docs.length;
}

/* the author deletes their own line; staff delete anyone's, which the audit log keeps (with the words) */
export async function rcDelete(db, who, d, regions) {
  const reg = chatOf(d, regions), id = rcLineId(d.id);
  if (!reg || !id) throw new HttpsError('invalid-argument', 'Choose a line.');
  const ref = db.doc('rchat/' + reg + '/chat/' + id), s = await ref.get();
  if (!s.exists) return { ok: true };
  const staff = who.admin || who.mod;
  if (s.get('a') !== who.uid && !staff) throw new HttpsError('permission-denied', 'You can only delete your own lines.');
  const b = db.batch();
  b.delete(ref);
  if (s.get('im')) b.delete(db.doc('rcimg/' + reg + '/chat/' + id));
  /* the pin, when it is this line, and a duel's waiting picks */
  await rcPinGoes(db, reg, [id], b);
  if (s.get('du')) b.delete(db.doc('rcduel/' + reg + '/chat/' + id));
  if (s.get('a') !== who.uid) {
    b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_delete', outcome: 'completed', at: FieldValue.serverTimestamp(),
      target: line(s.get('a'), 128), name: line(s.get('nm'), 80), reg, line: id, x: line(s.get('x'), RC_TEXT), ...(s.get('im') ? { pic: true } : {}), reason: line(d.reason, 300) || 'Removed from ' + (RC_SHARED_NAME[reg] || 'the region chat') });
    const report = typeof d.report === 'string' && /^[\w-]{1,128}$/.test(d.report) ? d.report : '';
    if (report) b.delete(db.doc('reports/' + report));
  }
  await b.commit();
  return { ok: true };
}

/* staff silence a player in every region's chat and the shared chats; with wipe, their lines of the last 24 hours in `reg`
   (a region or a shared chat; their own region if not given) go too. The audit log keeps who, why, until when and how many lines went */
async function rcMute(db, who, d, regions) {
  const staff = who.admin || who.mod;
  if (!staff && !who.amb) throw new HttpsError('permission-denied', 'Only Edictum staff and ambassadors can do that.');
  if (!staff && d.wipe === true) throw new HttpsError('permission-denied', 'Removing lines stays with the moderators.');
  const uid = uidOf(d.uid), hours = Number(d.hours), why = line(d.why, 200);
  if (!uid) throw new HttpsError('invalid-argument', 'Choose a player.');
  if (uid === who.uid) throw new HttpsError('failed-precondition', 'You cannot silence yourself.');
  if (!RC_MUTE_HOURS.includes(hours)) throw new HttpsError('invalid-argument', 'Choose how long.');
  let target = null;
  try { target = await getAuth().getUser(uid); } catch { /* an account Firebase no longer has: silenced all the same */ }
  if (target && (target.customClaims?.admin === true || target.customClaims?.mod === true)) refuse('rc_staff', 'Edictum staff cannot be silenced.');
  if (!staff && target && target.customClaims?.amb === true) refuse('rc_amb', 'An ambassador cannot silence another ambassador.');
  const [nation, was] = await Promise.all([db.doc('nations/' + uid).get(), staff ? null : db.doc('rcMute/' + uid).get()]), now = Date.now();
  /* an ambassador's silence never replaces one that is running and not their own: a moderator's, or another
     ambassador's, would otherwise be theirs to shorten and then to lift (rcUnmute) */
  if (was && was.exists && Number(was.get('until')) > now && !(was.get('amb') === true && was.get('by') === who.uid))
    refuse('rc_muted', 'This nation is silenced already. Ask a moderator if that should change.');
  const nm = line(nation.get('name'), 80), home = line(nation.get('reg'), 40);
  const reg = chatOf(d, regions) || (regions.has(home) ? home : '');
  const until = hours ? now + hours * 3600000 : RC_FOREVER;
  let removed = 0;
  if (d.wipe === true && reg) {
    const qs = await db.collection('rchat/' + reg + '/chat').where('a', '==', uid).get();
    /* one batch: a line with a picture is two deletes */
    const old = []; let writes = 0;
    for (const s of qs.docs) {
      if (!(Number(s.get('t')) > now - RC_WIPE && s.get('tm') !== true)) continue;
      const k = s.get('im') ? 2 : 1; if (writes + k > 450) break; old.push(s); writes += k;
    }
    if (old.length) { const b = db.batch(); old.forEach(s => { b.delete(s.ref); if (s.get('im')) b.delete(db.doc('rcimg/' + reg + '/chat/' + s.id)); }); await rcPinGoes(db, reg, old.map(s => s.id), b); await b.commit(); removed = old.length; }
  }
  const b = db.batch();
  b.set(db.doc('rcMute/' + uid), { until, ...(hours ? {} : { perm: true }), ...(staff ? {} : { amb: true }), why, by: who.uid, t: now, nm, reg: home });
  b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_silence', outcome: 'completed', at: FieldValue.serverTimestamp(),
    target: uid, name: nm, reg: reg || home, until, hours, removed, ...(staff ? {} : { role: 'amb' }), reason: why || 'Silenced in the region chat' });
  await b.commit();
  return { ok: true, until, perm: !hours, removed };
}
/* staff lift any silence; an ambassador only one they set themselves */
async function rcUnmute(db, who, d) {
  const staff = who.admin || who.mod;
  if (!staff && !who.amb) throw new HttpsError('permission-denied', 'Only Edictum staff and ambassadors can do that.');
  const uid = uidOf(d.uid);
  if (!uid) throw new HttpsError('invalid-argument', 'Choose a player.');
  const ref = db.doc('rcMute/' + uid), s = await ref.get();
  if (!s.exists) return { ok: true };
  if (!staff && !(s.get('amb') === true && s.get('by') === who.uid)) refuse('rc_not_yours', 'An ambassador lifts only the silences they set themselves. Ask a moderator.');
  const b = db.batch();
  b.delete(ref);
  b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_unsilence', outcome: 'completed', at: FieldValue.serverTimestamp(),
    target: uid, name: line(s.get('nm'), 80), reg: line(s.get('reg'), 40), ...(staff ? {} : { role: 'amb' }), reason: line(d.why, 200) || 'Silence lifted' });
  await b.commit();
  return { ok: true };
}

/* "X has been founded, welcome to #Region!": written once for a nation whose record Firestore created in the last
   RC_HELLO_AGE (its birth as functions/eligibility.js knows it, never the founding time the record claims), once a day for an account (rcHello/{uid} {g: the
   record's birth, t}, so founding again and again names no one), once a day for a name in a region (a nation carried
   into another account on signing in is saved anew there) and at most RC_HELLO_HOUR a region an hour (rcHello/~{reg}
   {w: [{t, k}]}, the welcomes of the last day), and never for an account silenced in the chat. Otherwise it answers
   {ok: true, skip} and writes no line, so the game asks no more. */
export const RC_HELLO_AGE = 3600000, RC_HELLO_GAP = 86400000, RC_HELLO_HOUR = 20;
/* a nation's flag as JSON, up to 4,000 characters, or nothing (a relation's chat line keeps it so, fl; a chat line
   names it by its key, rcFlagKey) */
export const rcFlagOf = n => { const f = n && n.flag && typeof n.flag === 'object' && !Array.isArray(n.flag) ? JSON.stringify(n.flag) : ''; return f && f.length <= 4000 ? f : ''; };
/* A chat line names its writer's flag by a short key (fk) instead of carrying it: the flag itself is kept once, in
   chatFlags/{fk} {f}, which the game reads once per flag and keeps (chat load speed, option 4, 13 Dec 2026). A chat's 60
   lines used to carry up to 60 copies of the same flag, each up to 4,000 characters. The key is the start of the flag's
   SHA-256, so the same flag always has the same key and a changed flag a new one. The flag is written in the line's own
   transaction (rcFlagPut, beside the line), and an instance remembers the keys it wrote once that transaction is through
   (rcFlagSeen), so a writer's next lines write only the line. */
export const rcFlagKey = fl => fl ? createHash('sha256').update(fl).digest('base64url').slice(0, 16) : '';
const RC_FLAGS_PUT = new Set();
export function rcFlagPut(tx, db, fl, put) {
  if (!fl) return;
  const fk = rcFlagKey(fl);
  if (RC_FLAGS_PUT.has(fk) || put.includes(fk)) return;
  tx.set(db.doc('chatFlags/' + fk), { f: fl });
  put.push(fk);
}
export function rcFlagSeen(put) {
  if (RC_FLAGS_PUT.size > 20000) RC_FLAGS_PUT.clear();
  for (const k of put) RC_FLAGS_PUT.add(k);
}
const REG_NAME = new Map(DATA.regions.map(r => [r.id, String(r.name || r.id)]));
export const rcHelloText = (nm, reg) => `${nm} has been founded, welcome to #${(REG_NAME.get(reg) || reg).replace(/^The /, '')}!`;
async function rcHello(db, who, d, regions) {
  const flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const e = await eligibility(tx, who, { linked: false }), now = Date.now();
    const reg = e.n.reg || e.saved.get('reg') || '', nm = line(e.saved.get('name'), 80);
    if (!regions.has(reg) || !nm) return { ok: true, skip: 'region' };
    if (now - e.born > RC_HELLO_AGE) return { ok: true, skip: 'old' };
    const mine = db.doc('rcHello/' + who.uid), area = db.doc('rcHello/~' + reg);
    const [hs, rs, ms] = await tx.getAll(mine, area, db.doc('rcMute/' + who.uid));
    if (hs.exists && now - Number(hs.get('t') || 0) < RC_HELLO_GAP) return { ok: true, skip: 'done' };
    const k = sameKey(nm), w = (Array.isArray(rs.get('w')) ? rs.get('w') : []).filter(x => x && Number(x.t) > now - RC_HELLO_GAP && Number(x.t) <= now);
    const skip = rcSilence(ms.exists ? ms.data() : null, now) ? 'silenced' : w.some(x => x.k === k) ? 'again'
      : w.filter(x => x.t > now - 3600000).length >= RC_HELLO_HOUR ? 'busy' : '';
    tx.set(mine, { g: e.generation, t: now });
    if (skip) return { ok: true, skip };
    const ref = db.collection('rchat/' + reg + '/chat').doc();
    tx.set(area, { w: w.concat({ t: now, k }).slice(-100) });
    const fl = rcFlagOf(e.n), fk = rcFlagKey(fl);
    rcFlagPut(tx, db, fl, flagsPut);
    tx.create(ref, { a: who.uid, nm, x: rcHelloText(nm, reg), t: now, exp: Timestamp.fromMillis(now + RC_KEEP), sys: 'found', ...(fk ? { fk } : {}) });
    return { ok: true, id: ref.id, reg, t: now, nm };
  });
  rcFlagSeen(flagsPut);
  /* the mentors on duty hear of it at once (functions/newcomers.js); the welcome stands whether they do or not */
  if (out.id) await nwFounded(db, who.uid, out.reg, out.nm).catch(e => console.warn('regionchat: the desk was not told of a founding:', e.message));
  return out;
}

/* "X is the 1st nation in Meridian Reach to finish Letters from Willow Street, with N of 24 letters answered.": a card
   from the system that the game draws in the story's colours (sys 'ws3'), written as the welcome is: once for a nation
   that has finished the citizens' story (its shared record's wsf, the time the story ended, after RC_WS3_FROM and within
   the last RC_WS3_AGE; wsm, the letters answered, one bit each). Each region numbers its nations in the order they
   finish: rcHello/~ws3~{reg} {n} counts them. A nation is named once, in the region it is in then, and keeps that on its
   own welcome record, rcHello/{uid} {w3: {k, reg, g: the record's birth, t}}, so moving region or a line removed brings
   no second line and no second number (an account's deletion takes it, functions/accounts.js). Never for an account
   silenced in the chat (which is given no number). It lasts as every line does (RC_KEEP). Otherwise {ok: true, skip}
   and no line, so the game asks no more. */
export const RC_WS3_FROM = Date.UTC(2026, 11, 14), RC_WS3_AGE = 7 * 86400000, RC_WS3_N = 24;
export const rcOrd = k => k.toLocaleString('en-US') + (k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th');
export const rcRegIn = reg => (REG_NAME.get(reg) || reg).replace(/^The /, 'the ');
export const rcWillowText = (nm, k, ans, reg) => `${nm} is the ${rcOrd(k)} nation in ${rcRegIn(reg)} to finish Letters from Willow Street, with ${ans === RC_WS3_N ? 'all' : ans + ' of'} ${RC_WS3_N} letters answered. The street’s file is closed.`;
async function rcWillow(db, who, d, regions) {
  const flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const e = await eligibility(tx, who, { linked: false }), now = Date.now();
    const reg = e.n.reg || e.saved.get('reg') || '', nm = line(e.saved.get('name'), 80), t = e.n.wsf;
    if (!regions.has(reg) || !nm) return { ok: true, skip: 'region' };
    if (!Number.isInteger(t) || t < RC_WS3_FROM || t > now + 60000) return { ok: true, skip: 'story' };
    if (now - t > RC_WS3_AGE) return { ok: true, skip: 'old' };
    const ref = db.doc('rchat/' + reg + '/chat/ws3-' + who.uid), mine = db.doc('rcHello/' + who.uid), count = db.doc('rcHello/~ws3~' + reg);
    const [ls, ms, hs, cs] = await tx.getAll(ref, db.doc('rcMute/' + who.uid), mine, count);
    const had = hs.exists ? hs.get('w3') : null;
    if (ls.exists || (had && had.g === e.generation)) return { ok: true, skip: 'done' };
    if (rcSilence(ms.exists ? ms.data() : null, now)) return { ok: true, skip: 'silenced' };
    const k = Math.max(0, Math.floor(Number(cs.exists ? cs.get('n') : 0)) || 0) + 1;
    tx.set(count, { n: k }, { merge: true });
    tx.set(mine, { w3: { k, reg, g: e.generation, t: now } }, { merge: true });
    let ans = 0;
    for (let m = Number.isInteger(e.n.wsm) && e.n.wsm > 0 ? e.n.wsm % 2 ** RC_WS3_N : 0; m; m = Math.floor(m / 2)) ans += m % 2;
    const fl = rcFlagOf(e.n), fk = rcFlagKey(fl);
    rcFlagPut(tx, db, fl, flagsPut);
    tx.create(ref, { a: who.uid, nm, x: rcWillowText(nm, k, ans, reg), t: now, exp: Timestamp.fromMillis(now + RC_KEEP), sys: 'ws3', k, ans, ...(fk ? { fk } : {}) });
    return { ok: true, id: ref.id, reg, t: now, k };
  });
  rcFlagSeen(flagsPut);
  return out;
}

/* "X is the first nation in this region to open a route to Mistral Sea.": a card from the system (sys 'rt', to: the region
   flown to), once for each region a region's nations reach (31 Dec 2026). A route is a long-haul flight (n.air, k far,
   from an Airport of tier III or IV) or, by a World Gateway, a flight or a trade by air that this nation asked for and the
   other accepted (regionLinks, docs/world-gateway.md). The game asks once such a route is saved; the server reads the
   saved record and the links, never what the page says. rcHello/~rt~{reg} {region: when its first route opened} keeps
   which regions have been reached, so a route closed, a nation gone or a line removed brings no second "first".
   A region with nothing kept yet is looked up in the records of the nations here, as routes were flown before this line
   existed: one opened before RC_ROUTE_FROM, or more than RC_ROUTE_AGE ago, is kept without a line. An earlier route
   whose own nation can still be named is left to it. A nation silenced in the chat is not named, and stays the first. */
export const RC_ROUTE_FROM = Date.UTC(2026, 11, 31), RC_ROUTE_AGE = 7 * 86400000;
export const rcRouteText = (nm, rg) => `${nm} is the first nation in this region to open a route to ${rcRegIn(rg)}.`;
const soonest = (L, now) => L.reduce((a, t) => typeof t === 'number' && t > 0 && t <= now && (!a || t < a) ? t : a, 0);
/* when nation record n opened its long-haul flight from region reg to region rg, or 0; ports: only from one of these Airports */
export const rcFarAt = (n, reg, rg, now, ports = null) => soonest((Array.isArray(n && n.air) ? n.air : [])
  .filter(r => r && r.k === 'far' && r.reg === reg && r.rg === rg && (!ports || ports.some(p => p.c === r.a && p.t >= 3))).map(r => r.t), now);
/* the same for the links of a region: those asked for by a nation `by` says yes to */
export const rcLinkAt = (links, reg, rg, now, by) => soonest(links.filter(V => V && (V.k === 'fly' || V.k === 'deal') && V.ra === reg && V.rb === rg && by(V.a)).map(V => V.at), now);
async function rcRoute(db, who, d, regions) {
  const rg = typeof d.rg === 'string' && regions.has(d.rg) && Object.hasOwn(WORLD_AT, d.rg) ? d.rg : '';
  if (!rg) throw new HttpsError('invalid-argument', 'Choose a region.');
  const home = await db.doc('nations/' + who.uid).get(), reg = home.exists ? String(home.get('reg') || '') : '';
  const book = db.doc('rcHello/~rt~' + (regions.has(reg) ? reg : 'none'));
  /* the other nations' routes, read once and outside the transaction: a whole region is too much to hold */
  let others = [], links = [];
  if (regions.has(reg) && reg !== rg && !(await book.get()).get(rg)) {
    const [ns, ls] = await Promise.all([db.collection('nations').where('reg', '==', reg).select('j', 'z').get(), db.collection('regionLinks').where('r', 'array-contains', reg).get()]);
    links = ls.docs.map(s => s.data());
    others = ns.docs.filter(s => s.id !== who.uid).map(s => rcFarAt(nationJSON(s), reg, rg, Date.now()));
  }
  const flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const e = await eligibility(tx, who, { linked: false }), now = Date.now(), nm = line(e.saved.get('name'), 80);
    if (!regions.has(reg) || reg === rg || (e.n.reg || e.saved.get('reg')) !== reg || !nm) return { ok: true, skip: 'region' };
    const [bs, ms] = await tx.getAll(book, db.doc('rcMute/' + who.uid));
    if (bs.exists && bs.get(rg)) return { ok: true, skip: 'done' };
    /* the flight's time is the player's clock, which may run up to an hour ahead */
    const mine = Math.min(now, soonest([rcFarAt(e.n, reg, rg, now + 3600000, gwPorts(e.n, now)), rcLinkAt(links, reg, rg, now, a => a === who.uid)], now + 3600000));
    if (!mine) return { ok: true, skip: 'none' };
    const old = t => t < RC_ROUTE_FROM || now - t > RC_ROUTE_AGE, other = soonest([...others, rcLinkAt(links, reg, rg, now, a => a !== who.uid)], now);
    if (other && other < mine) {
      if (old(other)) tx.set(book, { [rg]: other }, { merge: true });
      return { ok: true, skip: 'later' };
    }
    tx.set(book, { [rg]: mine }, { merge: true });
    if (old(mine)) return { ok: true, skip: 'old' };
    if (rcSilence(ms.exists ? ms.data() : null, now)) return { ok: true, skip: 'silenced' };
    const ref = db.collection('rchat/' + reg + '/chat').doc(), fl = rcFlagOf(e.n), fk = rcFlagKey(fl);
    rcFlagPut(tx, db, fl, flagsPut);
    tx.create(ref, { a: who.uid, nm, x: rcRouteText(nm, rg), t: now, exp: Timestamp.fromMillis(now + RC_KEEP), sys: 'rt', to: rg, ...(fk ? { fk } : {}) });
    return { ok: true, id: ref.id, reg, t: now };
  });
  rcFlagSeen(flagsPut);
  return out;
}

/* a newcomer's question no one has answered in RC_ASK_WAIT goes up to the world chat: any nation of its region may ask
   for it (the asker's game does, and the others' a little later, in case the asker has gone); the first does it, the
   rest are told it is done. Not for a question answered, gone, older than RC_ASK_UP_MAX, or whose asker is silenced */
export const rcAskText = (reg, x) => `A newcomer’s question in #${(REG_NAME.get(reg) || reg).replace(/^The /, '')} has had no answer for 15 minutes, so it is in the World chat now: “${line(x, 160)}”`;
async function rcAskUp(db, who, d, regions) {
  const id = id20(d.id);
  if (!id) throw new HttpsError('invalid-argument', 'Choose a question.');
  const flagsPut = [];
  const out = await db.runTransaction(async tx => {
    flagsPut.length = 0;
    const e = await eligibility(tx, who, { linked: false }), now = Date.now();
    const reg = e.n.reg || e.saved.get('reg') || '';
    if (!regions.has(reg)) refuse('rc_region', 'Your nation has no region to talk in.');
    const ref = db.doc('rchat/' + reg + '/chat/' + id), s = await tx.get(ref);
    if (!s.exists || s.get('q') !== true) return { ok: true, skip: 'gone' };
    if (s.get('up')) return { ok: true, skip: 'done', w: line(s.get('uw'), 40) };
    if (Number(s.get('qn')) > 0) return { ok: true, skip: 'answered' };
    const t = Number(s.get('t')) || 0;
    if (now - t < RC_ASK_WAIT) return { ok: true, skip: 'early', wait: t + RC_ASK_WAIT - now };
    if (now - t > RC_ASK_UP_MAX) return { ok: true, skip: 'old' };
    const a = uidOf(s.get('a'));
    if (!a) return { ok: true, skip: 'gone' };
    const [ns, ms] = await tx.getAll(db.doc('nations/' + a), db.doc('rcMute/' + a));
    if (rcSilence(ms.exists ? ms.data() : null, now)) return { ok: true, skip: 'silenced' };
    const flag = ns.exists && ns.get('flag') && typeof ns.get('flag') === 'object' ? JSON.stringify(ns.get('flag')) : '', fl = flag.length <= 4000 ? flag : '', fk = rcFlagKey(fl);
    const exp = Timestamp.fromMillis(now + RC_KEEP), x = line(s.get('x'), RC_TEXT), nm = line(s.get('nm'), 80) || 'A nation', w = db.collection('rchat/' + RC_WORLD + '/chat').doc();
    rcFlagPut(tx, db, fl, flagsPut);
    tx.create(w, { a, nm, x, t: now, exp, rg: reg, ...(fk ? { fk } : {}), q: true, qr: { reg, id } });
    tx.update(ref, { up: now, uw: w.id });
    tx.create(db.collection('rchat/' + RC_AMB + '/chat').doc(), { a, nm: 'Edictum team', x: rcAskText(reg, x), t: now, exp, tm: true });
    return { ok: true, id: w.id, reg };
  });
  rcFlagSeen(flagsPut);
  return out;
}

/* a system message to every region: one line in each region's chat (open, coming soon or closed for maintenance), all
   with the same id. Admins only. Paced like the admin's own lines (rcPace), so a second click on Send, the same words
   within RC_SAME, is refused rather than sent twice. The audit log keeps the words and how many regions had it */
const castOnly = who => { if (!who.admin) throw new HttpsError('permission-denied', 'Only Edictum admins can write to every region at once.'); };
async function rcCast(db, who, d, regions) {
  castOnly(who);
  const x = line(d.x, RC_TEXT), regs = [...regions];
  if (!x) throw new HttpsError('invalid-argument', 'Write something first.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false, nation: false, hidden: true, allowClosedRegion: true });
    const pace = db.doc('rcPace/' + who.uid), ps = await tx.get(pace), now = Date.now();
    const { wait, recent } = rcWait(ps.exists ? ps.get('p') : [], now);
    if (wait > 0) throw new HttpsError('failed-precondition', `Slow down a little. You can write again in ${Math.ceil(wait / 1000)} ${Math.ceil(wait / 1000) === 1 ? 'second' : 'seconds'}.`, { code: 'rc_paced', wait });
    const h = hash(sameKey(x)), last = recent.length ? recent[recent.length - 1] : 0;
    if (ps.exists && ps.get('h') === h && now - last < RC_SAME) refuse('rc_same', 'You just sent that.');
    const id = db.collection('rchat/' + regs[0] + '/chat').doc().id, exp = Timestamp.fromMillis(now + RC_KEEP);
    tx.set(pace, { p: recent.concat(now).slice(-RC_HOUR), h });
    for (const reg of regs) tx.create(db.doc('rchat/' + reg + '/chat/' + id), { a: who.uid, nm: 'Edictum team', x, t: now, exp, st: 'admin', tm: true, sys: 'all' });
    tx.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_broadcast', outcome: 'completed', at: FieldValue.serverTimestamp(),
      line: id, x, regions: regs.length, reason: 'A system message to every region’s chat' });
    return { ok: true, id, t: now, regions: regs.length };
  });
}
/* the system message out of every region's chat it is still in (a region's copy an admin or the time-to-live policy
   already took is skipped); only lines that are system messages, so an id can never take anything else */
async function rcUncast(db, who, d, regions) {
  castOnly(who);
  const id = id20(d.id);
  if (!id) throw new HttpsError('invalid-argument', 'Choose a system message.');
  const got = await db.getAll(...[...regions].map(reg => db.doc('rchat/' + reg + '/chat/' + id)));
  const lines = got.filter(s => s.exists && s.get('sys') === 'all');
  if (!lines.length) return { ok: true, removed: 0 };
  const b = db.batch();
  lines.forEach(s => b.delete(s.ref));
  /* a region that pinned it: its pin goes too */
  const pins = await db.getAll(...lines.map(s => rcPinRef(db, s.ref.parent.parent.id)));
  pins.forEach(p => { if (p.exists && p.get('id') === id) b.delete(p.ref); });
  b.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_broadcast_delete', outcome: 'completed', at: FieldValue.serverTimestamp(),
    line: id, x: line(lines[0].get('x'), RC_TEXT), removed: lines.length, reason: line(d.reason, 300) || 'Removed from every region’s chat' });
  await b.commit();
  return { ok: true, removed: lines.length };
}

/* ── holding a line for the moderators (18 Dec 2026) ── */
export const RC_HOLD_WHY = 200, RC_HOLD_HOUR = 10;
const heldId = (reg, id) => reg + '~' + id;
/* An ambassador (or staff) holds one line: nobody reads it until a moderator decides. Not a team line, not a line by
   staff, and for an ambassador not another ambassador's line, as with silences. */
async function rcHold(db, who, d, regions) {
  const staff = who.admin || who.mod;
  if (!staff && !who.amb) throw new HttpsError('permission-denied', 'Only Edictum staff and ambassadors can do that.');
  const reg = chatOf(d, regions), id = id20(d.id), why = line(d.why, RC_HOLD_WHY);
  if (!reg || !id) throw new HttpsError('invalid-argument', 'Choose a line.');
  /* only in a chat one may read (the Council's, the ambassadors' and the mentors' are closed) */
  if (!rcMayUse(reg, who)) throw new HttpsError('permission-denied', 'You cannot hold a line in that chat.');
  const ref = db.doc('rchat/' + reg + '/chat/' + id), first = await ref.get();
  if (!first.exists) refuse('rc_gone', 'That line is no longer there.');
  const author = line(first.get('a'), 128);
  if (author === who.uid) refuse('rc_own', 'You cannot hold your own line. Delete it instead.');
  if (first.get('tm') === true || first.get('st')) refuse('rc_staff', 'A line by Edictum staff cannot be held.');
  if (!staff && author) {
    let u = null; try { u = await getAuth().getUser(author); } catch { /* gone: held all the same */ }
    if (u && (u.customClaims?.admin === true || u.customClaims?.mod === true)) refuse('rc_staff', 'A line by Edictum staff cannot be held.');
    if (u && u.customClaims?.amb === true) refuse('rc_amb', 'An ambassador cannot hold another ambassador’s line.');
  }
  const [me, img] = await Promise.all([db.doc('summaries/' + who.uid).get(), first.get('im') ? db.doc('rcimg/' + reg + '/chat/' + id).get() : null]);
  const bynm = line(me.exists ? me.get('name') : '', 80) || (staff ? 'Edictum team' : 'An Edictum ambassador'), now = Date.now();
  const hRef = db.doc('rcHeld/' + heldId(reg, id)), nRef = db.collection('ambNotes').doc();
  /* an ambassador holds RC_HOLD_HOUR lines an hour at most (rcHoldPace/<uid> {h: the hour, n}): a moderator decides each */
  const paceRef = staff ? null : db.doc('rcHoldPace/' + who.uid), hour = Math.floor(now / 3600000);
  const out = await db.runTransaction(async tx => {
    const [s, pace, pin] = await Promise.all([tx.get(ref), paceRef ? tx.get(paceRef) : null, tx.get(rcPinRef(db, reg))]);
    if (!s.exists) refuse('rc_gone', 'That line is no longer there.');
    if (s.get('hd')) return { ok: true, already: true };
    /* the pin goes with a held line; a duel on it stops (its waiting picks go) */
    if (pin.exists && pin.get('id') === id) tx.delete(pin.ref);
    const du = rcDuelOf(s.get('du')), duOff = du && rcDuelLive(du) ? { du: { ...du, s: 'off', why: 'held', pk: '' } } : {};
    if (du) tx.delete(db.doc('rcduel/' + reg + '/chat/' + id));
    const used = pace && pace.exists && Number(pace.get('h')) === hour ? Number(pace.get('n')) || 0 : 0;
    if (paceRef && used >= RC_HOLD_HOUR) refuse('rc_hold_pace', `You have held ${RC_HOLD_HOUR} lines this hour. Pass anything more to a moderator with a note.`);
    if (paceRef) tx.set(paceRef, { h: hour, n: used + 1 });
    const x = line(s.get('x'), RC_TEXT), nm = line(s.get('nm'), 80);
    /* the picture waits in a record of its own (rcHeldImg/<held id>), as big as it was, read by nobody until it is decided */
    tx.set(hRef, { reg, id, a: author, nm, x, t: Number(s.get('t')) || 0, by: who.uid, bynm, at: now, why, note: nRef.id,
      ...(s.get('im') ? { im: s.get('im') } : {}), ...(img && img.exists ? { img: true } : {}) });
    if (img && img.exists) tx.set(db.doc('rcHeldImg/' + hRef.id), img.data());
    tx.update(ref, { x: '', hd: { by: who.uid, t: now, ...(staff ? { st: 1 } : {}) }, ...(s.get('im') ? { im: FieldValue.delete() } : {}), ...duOff });
    if (img && img.exists) tx.delete(img.ref);
    tx.create(nRef, { by: who.uid, nm: bynm, kind: 'held', x: why || 'Held a line in the chat for a moderator to read.', t: now, state: 'waiting',
      target: author, name: nm, reg, line: id, lx: x, held: hRef.id });
    tx.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'chat_hold', outcome: 'completed', at: FieldValue.serverTimestamp(),
      target: author, name: nm, reg, line: id, x, ...(staff ? {} : { role: 'amb' }), reason: why || 'Held for a moderator' });
    return { ok: true, held: hRef.id, note: nRef.id };
  });
  return out;
}
/* A moderator decides on a held line: back as it was (restore), or gone (delete). The note it came with is dealt with. */
export async function rcRelease(db, who, d) {
  staffOnly(who);
  const hid = typeof d.held === 'string' && /^[a-z0-9_-]{1,40}~[A-Za-z0-9]{20}$/.test(d.held) ? d.held : '';
  const act = d.act === 'restore' || d.act === 'delete' ? d.act : '';
  if (!hid || !act) throw new HttpsError('invalid-argument', 'Choose a held line and what to do with it.');
  const hRef = db.doc('rcHeld/' + hid), now = Date.now();
  return db.runTransaction(async tx => {
    const h = await tx.get(hRef);
    if (!h.exists) return { ok: true, gone: true };
    const reg = line(h.get('reg'), 40), id = id20(h.get('id')), ref = db.doc('rchat/' + reg + '/chat/' + id), s = await tx.get(ref);
    const nid = id20(h.get('note')), nRef = nid ? db.doc('ambNotes/' + nid) : null, n = nRef ? await tx.get(nRef) : null;
    const imgRef = db.doc('rcHeldImg/' + hid), img = h.get('img') ? await tx.get(imgRef) : null;
    if (act === 'restore' && s.exists) {
      tx.update(ref, { x: line(h.get('x'), RC_TEXT), hd: FieldValue.delete(), ...(h.get('im') ? { im: h.get('im') } : {}) });
      if (img && img.exists) tx.set(db.doc('rcimg/' + reg + '/chat/' + id), img.data());
    }
    if (act === 'delete' && s.exists) tx.delete(ref);
    tx.delete(hRef);
    if (img && img.exists) tx.delete(imgRef);
    /* the moderator's own word back to the ambassador, else what became of the line */
    const said = line(d.said, 300) || (act === 'restore' ? 'A moderator put the line back.' : 'A moderator deleted the line.');
    if (n && n.exists) tx.update(nRef, { state: 'done', said, dt: now, dby: who.uid });
    tx.create(db.collection('adminAudit').doc(), { actor: who.uid, action: act === 'restore' ? 'chat_restore' : 'chat_delete', outcome: 'completed', at: FieldValue.serverTimestamp(),
      target: line(h.get('a'), 128), name: line(h.get('nm'), 80), reg, line: id, x: line(h.get('x'), RC_TEXT), reason: act === 'restore' ? 'A held line put back' : 'A held line deleted' });
    return { ok: true, act };
  });
}
/* a deleted account takes its held lines with it (functions/accounts.js): the held words and picture, and the words
   the ambassador's note carried; the note itself says what became of the line */
export async function rcHeldForget(db, uid) {
  if (!uidOf(uid)) return 0;
  const qs = await db.collection('rcHeld').where('a', '==', uid).get();
  if (qs.empty) return 0;
  const w = db.bulkWriter(), now = Date.now(), jobs = [];
  for (const h of qs.docs) {
    jobs.push(w.delete(h.ref));
    if (h.get('img')) jobs.push(w.delete(db.doc('rcHeldImg/' + h.id)));
    const nid = id20(h.get('note'));
    if (nid) jobs.push(w.update(db.doc('ambNotes/' + nid), { lx: FieldValue.delete(), state: 'done', said: 'The player deleted their account, and the line with it.', dt: now }));
  }
  await Promise.all([Promise.all(jobs.map(j => j.catch(() => null))), w.close()]);
  return qs.size;
}
/* ── a pinned line (19 December 2026; chat ideas of 19 December, 11) ──
   One line of a chat may stand pinned above its lines, where every reader sees it however far the talk has run on:
     rcpin/{reg}/chat/now  {id, a, nm, x, t, by, bynm, pt, exp, st?, tm?, im?, gf?, cd?, du?, fk?, rg?}
   a copy of the line as the bar shows it (its author and name, its first RC_PIN_TEXT characters, when it was written,
   what else it carries), who pinned it and when (by, bynm, pt; st: Edictum staff did). It is a 'chat' collection with
   the line's author in a and the line's own exp, as rcimg is, so the time-to-live policy takes it with the line, and an
   account's deletion or an admin's removal of the nation with the author's lines. Deleting the line, holding it for a
   moderator, a silence that wipes it or taking back a message to every region takes the pin too.
   Who pins (rcPin {reg, id}; rcPin {reg, off: true} takes the pin away): Edictum staff (admins and moderators) in any
   chat, and a region's Delegate, as the Assembly has it now (ctx.delegateOf, the same reading the Council uses), in its
   region's own chat. A pin staff set stays theirs: the Delegate neither replaces nor removes it. Pinning another line
   replaces the pin. */
export const RC_PIN_TEXT = 200;
const rcPinRef = (db, reg) => db.doc('rcpin/' + reg + '/chat/now');
async function rcPin(db, who, d, regions, ctx) {
  const reg = chatOf(d, regions), off = d.off === true, id = off ? '' : id20(d.id), staff = !!(who.admin || who.mod);
  if (!reg || (!off && !id)) throw new HttpsError('invalid-argument', 'Choose a line to pin.');
  let bynm = 'Edictum team';
  if (!staff) {
    if (rcShared(reg)) throw new HttpsError('permission-denied', 'Only Edictum staff pin lines in the shared chats.', { code: 'rc_pin_who' });
    const D = ctx && typeof ctx.delegateOf === 'function' ? await ctx.delegateOf(reg) : null;
    if (!D || D.id !== who.uid) throw new HttpsError('permission-denied', 'Only the region’s Delegate and Edictum staff pin lines.', { code: 'rc_pin_who' });
    bynm = line(D.nm, 80) || 'The Delegate';
  }
  const pref = rcPinRef(db, reg), ref = id ? db.doc('rchat/' + reg + '/chat/' + id) : null;
  return db.runTransaction(async tx => {
    const [ps, ls] = await Promise.all([tx.get(pref), ref ? tx.get(ref) : null]), now = Date.now();
    const was = ps.exists ? ps.data() : null, live = !!was && !(was.exp instanceof Timestamp && was.exp.toMillis() <= now);
    if (!staff && live && was.st === true) refuse('rc_pin_staff', 'Edictum staff pinned this line. Only staff can change it.');
    if (off) { if (ps.exists) tx.delete(pref); return { ok: true, off: true }; }
    if (!ls.exists) refuse('rc_gone', 'That line is no longer in the chat.');
    if (ls.get('hd')) refuse('rc_held', 'A line held for a moderator cannot be pinned.');
    const t = Number(ls.get('t')) || now, exp = ls.get('exp') instanceof Timestamp ? ls.get('exp') : Timestamp.fromMillis(t + RC_KEEP), tm = ls.get('tm') === true;
    const cd = ls.get('cd'), fk = ls.get('fk'), rg = ls.get('rg');
    const pin = { id, a: line(ls.get('a'), 128), nm: tm ? 'Edictum team' : line(ls.get('nm'), 80) || 'A nation', x: line(ls.get('x'), RC_PIN_TEXT), t, by: who.uid, bynm, pt: now, exp,
      ...(staff ? { st: true } : {}), ...(tm ? { tm: true } : {}), ...(ls.get('im') ? { im: true } : {}), ...(ls.get('gf') ? { gf: true } : {}),
      ...(cd && typeof cd === 'object' && RC_CARDS.includes(cd.k) ? { cd: cd.k } : {}), ...(ls.get('du') ? { du: true } : {}),
      ...(typeof fk === 'string' && /^[\w-]{16}$/.test(fk) ? { fk } : {}), ...(typeof rg === 'string' && regions.has(rg) ? { rg } : {}) };
    tx.set(pref, pin);
    return { ok: true, id, pt: now };
  });
}
/* the pin, when it is one of these lines: to be deleted with them (a batch or a transaction, b) */
async function rcPinGoes(db, reg, ids, b, tx) {
  const ref = rcPinRef(db, reg), s = tx ? await tx.get(ref) : await ref.get();
  if (s.exists && ids.includes(s.get('id'))) { b.delete(ref); return true; }
  return false;
}

/* ── duels: Edict, Army, Gold (19 December 2026; chat ideas of 19 December, 9) ──
   A nation calls a duel with a line (rcPost du {to?}), in a region's chat, the World chat or the French chat: best of
   three rounds of Edict, Army, Gold, where an Edict commands an Army, an Army seizes Gold and Gold buys an Edict (the
   same pick is played again). The line keeps the duel as all its readers see it:
     du {s: 'open' | 'on' | 'done' | 'off',
         to?, tn?: the one nation it is for (named after an @ in the words, so it is told as any mention is),
         b?, bn?: the nation that took it up,
         r: ['ea', …] the rounds played (the challenger's pick, then the other's), sc: [a, b] rounds won,
         pk: '' | 'a' | 'b' who has chosen in the round being played (never what),
         dl: until when (open: to be taken up, RC_DUEL_OPEN; on: to choose, RC_DUEL_ROUND a round),
         w?: 'a' | 'b' | '' (a draw) once done, why?: how it ended ('time': one did not choose in time, 'yield', 'max':
         RC_DUEL_MAX rounds; off: 'gone' withdrawn, 'late' nobody took it up, 'left' neither chose, 'held')}
   The picks of the round being played wait where no game reads them, rcduel/{reg}/chat/{line} {a: the challenger, pa?,
   pb?, exp} (a 'chat' collection with the author in a, as rcimg is, so the time-to-live policy and an account's
   deletion take it), until both have chosen; then the round goes on the line and the picks go. rcDuel {reg, id, act}:
     join  take it up: anyone who may write in that chat (only the nation it is for, if it names one; not one the
           challenger blocked, not one silenced), while it is open;
     pick  {k: 'e' | 'a' | 'g'}, once a round, for each duellist;
     drop  the challenger withdraws it while it is open; a duellist yields while it is on (the other wins);
     tick  a deadline passed: an open duel nobody took up is off; a round in which one duellist chose wins the duel for
           them, one where neither chose leaves it off.
   Every act applies the deadlines first; the duellists' games ask for tick when one passes, so no timer runs on the
   server. A player calls one duel every RC_DUEL_GAP at most (rcPace dz). */
export const RC_DUEL_PICKS = ['e', 'a', 'g'], RC_DUEL_BEATS = { e: 'a', a: 'g', g: 'e' };
export const RC_DUEL_OPEN = 10 * 60000, RC_DUEL_ROUND = 90000, RC_DUEL_WIN = 2, RC_DUEL_MAX = 7, RC_DUEL_GAP = 60000;
const RC_DUEL_STATES = ['open', 'on', 'done', 'off'];
/* what rcPost's du asks for: {} (anyone) or {to} (one nation) */
export function rcDuelIn(v) {
  const bad = () => { throw new HttpsError('invalid-argument', 'That duel cannot be called.', { code: 'rc_duel' }); };
  if (v === true) return {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) bad();
  if (v.to == null || v.to === '') return {};
  const to = uidOf(v.to);
  if (!to) bad();
  return { to };
}
export const rcDuelNew = (du, mn, now) => ({ s: 'open', ...(du.to ? { to: du.to, tn: line(mn[du.to], 80) } : {}), r: [], sc: [0, 0], pk: '', dl: now + RC_DUEL_OPEN });
/* a duel as a line keeps it, read back: only these fields, in these shapes; null for anything else */
export function rcDuelOf(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v) || !RC_DUEL_STATES.includes(v.s)) return null;
  const r = Array.isArray(v.r) ? v.r.filter(x => typeof x === 'string' && /^[eag]{2}$/.test(x)).slice(0, RC_DUEL_MAX) : [];
  const sc = [0, 1].map(i => Math.max(0, Math.min(RC_DUEL_MAX, Math.floor(Number(Array.isArray(v.sc) ? v.sc[i] : 0)) || 0)));
  return { s: v.s, ...(uidOf(v.to) ? { to: v.to, tn: line(v.tn, 80) } : {}), ...(uidOf(v.b) ? { b: v.b, bn: line(v.bn, 80) } : {}), r, sc,
    pk: typeof v.pk === 'string' && /^(a|b|ab|ba)?$/.test(v.pk) ? v.pk : '', dl: Number.isFinite(v.dl) ? v.dl : 0,
    ...(v.s === 'done' && ['a', 'b', ''].includes(v.w) ? { w: v.w } : {}), ...(typeof v.why === 'string' && /^[a-z]{1,8}$/.test(v.why) ? { why: v.why } : {}) };
}
/* a round's winner: 'a', 'b', or '' when both chose the same */
export const rcDuelBeat = (pa, pb) => pa === pb ? '' : RC_DUEL_BEATS[pa] === pb ? 'a' : 'b';
/* the duel once both have chosen: the round on it, and the duel done or the next round begun */
export function rcDuelRound(du, pa, pb, now) {
  const w = rcDuelBeat(pa, pb), sc = [...du.sc];
  if (w) sc[w === 'a' ? 0 : 1]++;
  const o = { ...du, r: [...du.r, pa + pb], sc, pk: '' };
  if (sc[0] >= RC_DUEL_WIN || sc[1] >= RC_DUEL_WIN) return { ...o, s: 'done', w: sc[0] > sc[1] ? 'a' : 'b' };
  if (o.r.length >= RC_DUEL_MAX) return { ...o, s: 'done', w: sc[0] > sc[1] ? 'a' : sc[1] > sc[0] ? 'b' : '', why: 'max' };
  return { ...o, dl: now + RC_DUEL_ROUND };
}
/* the duel at `now`, its deadline applied */
export function rcDuelLate(du, now) {
  if (!du || !(now > du.dl)) return du;
  if (du.s === 'open') return { ...du, s: 'off', why: 'late' };
  if (du.s !== 'on') return du;
  return du.pk.length === 1 ? { ...du, s: 'done', w: du.pk, why: 'time' } : { ...du, s: 'off', why: 'left' };
}
const rcDuelLive = du => du.s === 'open' || du.s === 'on';
async function rcDuel(db, who, d, regions) {
  const reg = chatOf(d, regions), id = id20(d.id), act = ['join', 'pick', 'drop', 'tick'].includes(d.act) ? d.act : '';
  const k = act === 'pick' && RC_DUEL_PICKS.includes(d.k) ? d.k : '';
  if (!reg || !id || !act || (act === 'pick' && !k)) throw new HttpsError('invalid-argument', 'Choose a duel and what to do in it.');
  if (CLOSED_READERS[reg]) throw new HttpsError('invalid-argument', 'Duels are for the region chats, the World chat and the French chat.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), home = e.n.reg || e.saved.get('reg') || '';
    const ref = db.doc('rchat/' + reg + '/chat/' + id), sref = db.doc('rcduel/' + reg + '/chat/' + id);
    const [s, ss] = await tx.getAll(ref, sref), now = Date.now();
    if (!s.exists) refuse('rc_gone', 'That duel is no longer in the chat.');
    const du0 = rcDuelOf(s.get('du'));
    if (!du0) refuse('rc_duel_none', 'That line is not a duel.');
    if (s.get('hd')) refuse('rc_held', 'That line is held for a moderator.');
    const a = line(s.get('a'), 128), side = who.uid === a ? 'a' : du0.b && who.uid === du0.b ? 'b' : '';
    let du = rcDuelLate(du0, now), sec = ss.exists ? ss.data() : {}, mine = '';
    if (act === 'join') {
      if (du.s !== 'open') refuse('rc_duel_shut', du.s === 'on' ? 'Another nation took up this duel first.' : 'This duel is over.');
      if (side === 'a') refuse('rc_duel_self', 'You cannot take up your own duel.');
      if (du.to && du.to !== who.uid) refuse('rc_duel_not_you', `This duel is for ${du.tn || 'another nation'}.`);
      /* one who may write in this chat: any nation in a shared chat; in a region's, its own nations, and the mentors,
         ambassadors and staff who write there as visitors */
      if (rcShared(reg)) { if (!regions.has(home)) refuse('rc_region', 'Your nation has no region to talk from.'); }
      else if (home !== reg && !rcRoams(who, false) && !(await tx.get(db.doc('mentors/' + who.uid))).exists) throw new HttpsError('permission-denied', 'Take up duels in your own region’s chat.');
      const [ms, bl] = await tx.getAll(db.doc('rcMute/' + who.uid), db.doc('lblock/' + a + '~' + who.uid));
      const sil = rcSilence(ms.exists ? ms.data() : null, now);
      if (sil) throw new HttpsError('failed-precondition', 'You are silenced in the chats, so you cannot take up a duel.', { code: 'rc_silenced', until: sil.until, perm: sil.perm, why: sil.why });
      if (bl.exists) refuse('rc_duel_not_you', 'This duel is not open to you.');
      du = { ...du, s: 'on', b: who.uid, bn: line(e.saved.get('name'), 80) || 'A nation', pk: '', dl: now + RC_DUEL_ROUND };
      sec = {};
    } else if (act === 'pick') {
      if (!side) refuse('rc_duel_not_in', 'Only the two duellists choose.');
      if (du.s !== 'on') refuse('rc_duel_shut', du.s === 'open' ? 'Nobody has taken up this duel yet.' : 'This duel is over.');
      if (du.pk.includes(side)) refuse('rc_duel_picked', 'You have chosen this round already.');
      mine = k;
      const pa = side === 'a' ? k : sec.pa, pb = side === 'b' ? k : sec.pb;
      if (RC_DUEL_PICKS.includes(pa) && RC_DUEL_PICKS.includes(pb)) { du = rcDuelRound(du, pa, pb, now); sec = {}; }
      else { du = { ...du, pk: du.pk + side }; sec = { ...sec, ['p' + side]: k }; }
    } else if (act === 'drop') {
      if (du.s === 'open' && side === 'a') du = { ...du, s: 'off', why: 'gone' };
      else if (du.s === 'on' && side) du = { ...du, s: 'done', w: side === 'a' ? 'b' : 'a', why: 'yield', pk: '' };
      else if (rcDuelLive(du)) refuse('rc_duel_not_in', du.s === 'open' ? 'Only the nation that called this duel can withdraw it.' : 'Only the two duellists can end this duel.');
    }
    if (JSON.stringify(du) !== JSON.stringify(du0)) tx.update(ref, { du });
    /* the picks wait only while one duellist has chosen and the other has not */
    if (du.s === 'on' && du.pk) tx.set(sref, { a, ...(RC_DUEL_PICKS.includes(sec.pa) ? { pa: sec.pa } : {}), ...(RC_DUEL_PICKS.includes(sec.pb) ? { pb: sec.pb } : {}),
      exp: s.get('exp') instanceof Timestamp ? s.get('exp') : Timestamp.fromMillis(now + RC_KEEP) });
    else if (ss.exists) tx.delete(sref);
    return { ok: true, du, ...(mine ? { k: mine } : {}) };
  });
}

const OPS = { rcPost, rcDelete, rcMute, rcUnmute, rcReact, rcHello, rcCast, rcUncast, rcAskUp, rcWillow, rcRoute, rcHold, rcRelease, rcPin, rcDuel };
/* ctx: what the civic callable lends, {delegateOf(reg)}: the region's Delegate now ({id, nm} or null), for rcPin */
export async function regionChat(db, who, d, regions, ctx) {
  return OPS[d.op](db, await withSeat(db, who, d), d, regions, ctx);
}

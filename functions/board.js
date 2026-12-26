import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, FieldPath } from 'firebase-admin/firestore';
import { eligibility, refuse } from './eligibility.js';
import { rcPicIn } from './regionchat.js';
import { CB_COLLOQ, ccGate, ccDropped } from './colloquium.js';
import { MT_HELP_RE, mtRole, mtStat, mtDeskStale } from './mentors.js';

/* The Community Board: one board per region, read by everyone, written only here (civic ops cb*), so every post
   carries what the server knows rather than what a browser claims.
     cb/{reg}                         {n: topics, r: replies, la: last activity (ms), dd: day (UTC date), dn: posts that day}
     cb/{reg}/posts/{tid}             a topic {a, nm, rg, fl?, fd?, st?, of?, rl?, ti, x, tg, t, la, rc, pn?, lk?, hd?, ed?}
     cb/{reg}/posts/{tid}/posts/{rid} a reply {a, nm, rg, fl?, fd?, st?, of?, rl?, x, t, hd?, ed?}
     cbHidden/{id}                    what a hidden topic or reply said, for admins only {reg, tid, rid?, ti?, x, by, t}
     cbPace/{uid}                     the pacing of each player's posts {p, q} (paced(), below)
     cbSubs/{tid}                     who hears of a topic's replies {reg, f: {uid: 1 following | 0 muted}}, server-only
     cbWatch/{uid}/t/{tid}            the player's own copy {reg, ti, f, n, t, nt?, nm?, s?}: following or muted, the n new
                                      replies since they last read it (the newest by someone else at nt, by nm), the last
                                      activity t; they mark it read (n 0, s their time)
     cbUser/{uid}                     what readers show beside a nation's posts {n, t, nm, rg, rk?, al?, cl?, fd?, sg?}
     cbRx/{uid}                       where the player reacted {p: ['reg/tid[/rid]']}, so the reactions go with the account
     cbMe/{uid}                       the player's own bookmarks and ignore list {bm: {tid: [reg, ti, t]}, ig: {uid: nm}},
                                      written by their browser (firestore.rules), read by nobody else
     cbNew/{tid}                      a New here topic no one else has answered yet {reg, ti, nm, t}, for the Ambassadors &
                                      Mentors board; gone at the first answer by someone else
   A topic or reply may carry reactions rv {uid: kind} (cbReact), and a reply the id of the post it quotes, q.
   Topics and replies are 'posts' collections so deleting an account, or an admin removing a nation, takes them too.
   Any nation, a guest too, may open a topic or reply in any region; the author is shown as their nation was when they
   posted: its name, region, flag, a Founding Supporter mark (fd) and an Edictum staff mark (st).
   An admin may instead sign as the Edictum team (of: true, with a name and a role of their choosing, no flag or
   region): that needs no nation of their own, reaches a closed region's board too, and any admin may edit it.
   cbPost, from the admin portal, opens the same topic on several boards (or all of them) at once.
   The Assembly opens a debate topic for each resolution at the vote (functions/civic.js, debateTopic): signed by its
   clerk (a: 'assembly', as: true): staff may lock, hide or delete it like any other.
   Help topics and mentors (2026-12-05, functions/mentors.js): a topic posted as general whose title or words ask for
   help (MT_HELP_RE) is tagged help by the game (ta: 1). A help topic waits for a mentor with mq, its time (ms), until a
   mentor, an ambassador or an admin replies to it (mh {by, nm, r, t}, the first of them, which counts as an answer in
   their stats) or it is marked solved (sv {by, nm, t}, mentors.js mtBoardSolve); the Mentor Desk reads mq with one
   range on one field, so no composite index.
   Topic pages (2026-12-14, PR 2 of the board redesign, docs/community-board.md):
     ed, en, eb?, er?  edited: when, how many times, by whom when not the author (an admin, for the team), the reason
     mo {x, t}         a moderator's note under a post (cbMod act note; empty takes it away)
     qs [{i, x?}]      the posts a reply quotes, up to CB_QUOTES, each with the words chosen from it (q: the first, for
                       older pages)
     sm                the topic's first post is kept as its summary by its author (cbEdit sm)
     nh                a New here topic: its author's first post on the board (cbNew, above)
     cbUser f, ct      when the nation first posted, and a Chancery Club member's own board title
   Board features (2026-12-15, PR 3 of the board redesign, docs/community-board.md):
     vw                views: cbSeen counts a nation's first look at a topic each UTC day (not the author's) in
                       cbVc/{tid} {n}, and copies n to the topic only in steps (vwStep), so a topic read by many
                       does not redraw every board page that lists it; cbVw/{uid} {d, l} is the day's list
     pl {q, o, e}      a poll: its question, 2 to CB_POLL_O options, when it closes; the counts are cbPoll/{tid}
                       {n: [per option], v: voters}, each vote cbPv/{tid}~{uid} {a, tid, i, t} (cbVote; a vote may change
                       until the poll closes). firestore.rules: anyone signed in reads the counts, a player their own vote
     up                support on the Suggestions board (cbSupport), each cbSu/{tid}~{uid} {a, tid, t}; never the author's
     ss                a suggestion's status, set by staff (cbMod act status): one of CB_SS
     sv {by, nm, t, r?} solved (functions/mentors.js mtBoardSolve); r, a help topic's accepted answer (cbAnswer)
     dl                a trade topic's deal is done, marked by its author or staff (cbDeal)
     ps                an Assembly debate topic's result, 'p' passed or 'f' failed, written as its vote closes
                       (functions/civic.js) */
export const CB_QUOTES = 5, CB_CT = 24;
export const CB_POLL_O = 8, CB_POLL_DAYS = 14, CB_VW_DAY = 300, CB_SS = ['planned', 'building', 'live', 'declined'];
/* views copied to the topic: every one to 20, then every 5th to 200, every 50th to 2,000, every 500th after */
export const vwStep = n => n <= 20 || (n <= 200 ? n % 5 === 0 : n <= 2000 ? n % 50 === 0 : n % 500 === 0);
const DAY_MS = 864e5;
/* a poll as the author sent it: {q, o: [labels], days}; null without one, an error when it is not a poll */
export function pollIn(d, ti) {
  const P = d && d.poll;
  if (!P || typeof P !== 'object') return null;
  const o = [...new Set((Array.isArray(P.o) ? P.o : []).map(v => line(v, 80)).filter(Boolean))];
  if (o.length < 2) throw new HttpsError('invalid-argument', 'A poll needs at least two different answers.');
  if (o.length > CB_POLL_O) throw new HttpsError('invalid-argument', `A poll may have up to ${CB_POLL_O} answers.`);
  const days = Number.isInteger(P.days) ? Math.min(CB_POLL_DAYS, Math.max(1, P.days)) : 7;
  return { q: line(P.q, 140) || ti, o, days };
}
export const CB_TAGS = ['general', 'trade', 'diplomacy', 'war', 'help', 'offtopic', 'assembly'];
const id20 = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const body = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const day = t => new Date(t).toISOString().slice(0, 10);
export const CB_TITLE = 120, CB_TEXT = 4000;

/* What a post may carry besides its words (2026-11-18):
     am  the author's coat of arms as JSON, when the words show it ([my arms]); the game sends its own arms, at most
         CB_ARMS characters. The flag needs nothing more: every post keeps the author's flag already (fl).
     pc  {w, h, k}: a picture, kept beside the post: its small copy in cbPic/{postId} {a, reg, tid, ch?, th, w, h, fw,
         fh, k, t} and the picture in cbPicD/{postId} {a, ch?, d} (both checked as the chat's are, rcPicIn), so a board's list of topics stays small;
         readers fetch it on opening the topic. At most CB_PIC_DAY pictures a player in any 24 hours (cbPicPace/{uid}
         {p}); 6 until 2026-11-26, when the owner raised it to 12 for players posting their achievements.
   Deleting the post, its topic, the nation or the account deletes the picture too. */
export const CB_ARMS = 4000, CB_PIC_DAY = 12;
const picRef = (db, id) => db.doc('cbPic/' + id), picDRef = (db, id) => db.doc('cbPicD/' + id);
function armsIn(d, x) {
  if (!/\[my arms\]/i.test(x) || !d.am || typeof d.am !== 'object' || Array.isArray(d.am)) return {};
  const j = JSON.stringify(d.am);
  return j.length > 2 && j.length <= CB_ARMS ? { am: j } : {};
}
/* the picture a post carries (rcPicIn checks it), and the player's pictures in the last 24 hours. Over the limit, the
   refusal says when the oldest of them leaves the 24 hours (wait, ms) and that the words alone can go now: the game
   shows it as it is (2026-11-26, Balbosa only saw "could not be saved" after six achievement posts with pictures). */
const PIC_SPAN = 86400000;
export const cbPicWords = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m < 60 ? m + (m === 1 ? ' minute' : ' minutes') : m < 90 ? 'about an hour' : 'about ' + Math.round(m / 60) + ' hours'; };
async function picIn(tx, db, who, d, now) {
  if (d.pic == null) return null;
  const pic = rcPicIn(d.pic), pr = db.doc('cbPicPace/' + who.uid), ps = await tx.get(pr);
  const p = (ps.exists && Array.isArray(ps.get('p')) ? ps.get('p') : []).filter(t => typeof t === 'number' && t <= now && now - t < PIC_SPAN).sort((a, b) => a - b);
  if (p.length >= CB_PIC_DAY) {
    const wait = Math.max(60000, p[p.length - CB_PIC_DAY] + PIC_SPAN - now);
    throw new HttpsError('failed-precondition', `You have posted ${CB_PIC_DAY} pictures on the boards in the last 24 hours, the most there may be. The next can go up in ${cbPicWords(wait)}. Remove the picture to post the words now.`, { code: 'cb_pic_day', wait });
  }
  return { pic, mark: () => tx.set(pr, { p: p.concat(now) }) };
}
function picOut(tx, db, who, P, id, reg, tid, now) {
  const im = P.pic.im;
  const ch = reg === CB_CHANCERY ? { ch: true } : CB_SHUT.includes(reg) ? { bd: reg } : {};
  tx.set(picRef(db, id), { a: who.uid, reg, tid, ...ch, th: im.s, w: im.w, h: im.h, fw: im.fw, fh: im.fh, k: im.k, t: now });
  tx.set(picDRef(db, id), { a: who.uid, ...ch, d: P.pic.d });
  P.mark();
  return { pc: { w: im.w, h: im.h, k: im.k } };
}

/* The Chancery: one more board, not a region's, for Chancery Club members (a paid-up vip.until) and Founding
   Supporters (owns.founder), both read from the server's own shop/{uid}; staff always. firestore.rules keeps the
   same test for reading it. */
export const CB_CHANCERY = 'chancery';
export const chanceryOk = (shop, now = Date.now()) => !!(shop && shop.exists && (shop.get('owns.founder') || (shop.get('vip.until') || 0) > now));
/* General discussion: one more board that is no region's, for anything that belongs to all of Edictum (asked
   2026-11-29). Open to everyone, read and written as a region's board is; an admin may post to it from the portal
   with the regions, and staff may move a topic to it or from it. firestore.rules needs nothing: only the Chancery
   is closed. */
export const CB_GENERAL = 'general';
/* Colloquium Conditorum (functions/colloquium.js, 2026-11-30): the developer's AMA is one more board that is no
   region's. Its topics are the questions of every session (each carries its session, cs), its replies the discussion
   under them. Open to every nation, as every board is (signer), but only while the session is open (ccGate):
   questions, replies, edits and reactions are refused once it concludes, except staff's. It is never moved to or from. */
export { CB_COLLOQ };
/* a board's id: a region's, or one of the boards that are no region's */
/* The boards of the redesign (2026-12-14, docs/community-board.md › The 2026-12-14 redesign), none of them a region's:
     help         questions about the game (2026-12-15): open to everyone; every topic on it is a help topic (tg help),
                  so it waits on the Mentor Desk (mq) and takes an accepted answer, unless the team signs it
     suggestions  ideas for the game; open to everyone, as General discussion is
     offtopic     anything that is not Edictum; open to everyone
     council      the World Assembly Council's: its Delegates and Envoys (councilSeats/{uid}, which wacRefresh writes for
                  both) and its Chair (council/state ch.id), and staff
     staff        Admins & Moderators: staff only
     ambmentors   Ambassadors & Mentors: Edictum Ambassadors (claim amb, ambassadors/{uid}), Mentors (mentors/{uid}) and staff
   The last three, like the Chancery, are closed: firestore.rules lets only those read their topics, their summaries
   carry no last post (lp, below), and their topics never reach the Mentor Desk or the Ambassador's Desk. */
export const CB_HELPB = 'help', CB_SUGGEST = 'suggestions', CB_OFFTOPIC = 'offtopic', CB_COUNCIL = 'council', CB_STAFF = 'staff', CB_AMM = 'ambmentors';
export const CB_OPEN_X = [CB_GENERAL, CB_HELPB, CB_SUGGEST, CB_OFFTOPIC];
export const CB_SHUT = [CB_COUNCIL, CB_STAFF, CB_AMM];
export const cbBoardId = (regions, r) => typeof r === 'string' && (regions.has(r) || r === CB_CHANCERY || r === CB_GENERAL || r === CB_COLLOQ || CB_OPEN_X.includes(r) || CB_SHUT.includes(r));
/* a closed board, the Chancery's included: no last post on its summary */
export const cbClosed = r => r === CB_CHANCERY || CB_SHUT.includes(r);
/* may this player read and write the board? (who.admin, who.mod: staff always) */
export async function cbMay(db, who, reg, get = r => r.get()) {
  if (who.admin || who.mod) return true;
  if (reg === CB_CHANCERY) return chanceryOk(await get(db.doc('shop/' + who.uid)));
  if (reg === CB_STAFF) return false;
  if (reg === CB_AMM) return !!who.amb || (await get(db.doc('mentors/' + who.uid))).exists || (await get(db.doc('ambassadors/' + who.uid))).exists;
  if (reg === CB_COUNCIL) {
    if ((await get(db.doc('councilSeats/' + who.uid))).exists) return true;
    const st = await get(db.doc('council/state'));
    return !!(st.exists && st.get('ch') && st.get('ch').id === who.uid);
  }
  return true;
}
const SHUT_WHY = {
  [CB_CHANCERY]: ['cb_chancery', 'The Chancery board is for Chancery Club members and Founding Supporters.'],
  [CB_COUNCIL]: ['cb_closed', 'The World Assembly Council’s board is for its Delegates, Envoys and Chair.'],
  [CB_STAFF]: ['cb_closed', 'This board is for Edictum’s admins and moderators.'],
  [CB_AMM]: ['cb_closed', 'This board is for Edictum Ambassadors, Mentors and staff.'] };
async function gate(db, who, reg) {
  if (!cbClosed(reg) || await cbMay(db, who, reg)) return;
  refuse(...SHUT_WHY[reg]);
}
/* @mentions: the browser sends the ids of the nations it picked (mn, at most CB_MN), the server keeps only those whose
   saved name follows an @ in the text, who are not the author, have not blocked them (lblock/{to~by}) and, on the
   Chancery board, may read it. Each gets mentions/{uid}/m/{id} {by, nm, reg, tid, rid?, ti, x, t} for their bell,
   and the post keeps mn {uid: name} so readers see the names as mentions. */
export const CB_MN = 5;
async function mentioned(tx, db, who, d, reg, text) {
  const ids = [...new Set(Array.isArray(d.mn) ? d.mn.filter(u => typeof u === 'string' && /^[A-Za-z0-9_-]{6,128}$/.test(u) && u !== who.uid) : [])].slice(0, CB_MN);
  if (!ids.length) return {};
  const low = text.toLowerCase(), out = {};
  const docs = await Promise.all(ids.map(u => Promise.all([tx.get(db.doc('nations/' + u)), tx.get(db.doc('lblock/' + u + '~' + who.uid)), cbClosed(reg) ? mayRead(tx, db, u, reg) : true])));
  ids.forEach((u, i) => {
    const [n, block, may] = docs[i], nm = n.exists ? line(n.get('name'), 80) : '';
    if (!nm || block.exists || !may || !low.includes('@' + nm.toLowerCase())) return;
    out[u] = nm;
  });
  return out;
}
/* another nation may read a closed board: staff (staff/{uid}, which setMod and the admins' list keep) or as cbMay says */
async function mayRead(tx, db, uid, reg) {
  const get = r => tx.get(r);
  if ((await get(db.doc('staff/' + uid))).exists) return true;
  return cbMay(db, { uid }, reg, get);
}
function notifyMentions(tx, db, mn, me, reg, tid, rid, ti, x, now) {
  for (const u of Object.keys(mn)) tx.create(db.collection('mentions/' + u + '/m').doc(),
    { by: me.a, nm: me.nm, reg, tid, ...(rid ? { rid } : {}), ti: line(ti, CB_TITLE), x: line(x, 160), t: now });
}
function where(regions, d) {
  const reg = cbBoardId(regions, d.reg) ? d.reg : '';
  if (!reg) throw new HttpsError('invalid-argument', 'Choose a board.');
  return reg;
}
/* the author as readers see them, from the saved nation and the server's own records. Beside it, not stored on the
   post (not enumerable, so a spread leaves it out): pf, the marks their board profile carries (cbUser, below) */
async function author(tx, db, who, e) {
  const [shop, ally] = await tx.getAll(db.doc('shop/' + who.uid), db.doc('allyOf/' + who.uid));
  const aid = ally.exists && typeof ally.get('a') === 'string' && /^[\w-]{1,128}$/.test(ally.get('a')) ? ally.get('a') : '';
  const al = aid ? await tx.get(db.doc('alliances/' + aid)) : null, mem = al && al.exists && al.get('mem') && typeof al.get('mem') === 'object' ? al.get('mem') : {};
  const flag = e.n.flag && typeof e.n.flag === 'object' ? JSON.stringify(e.n.flag) : '';
  const me = { a: who.uid, nm: line(e.saved.get('name'), 80) || 'A nation', rg: e.n.reg || e.saved.get('reg') || '',
    ...(flag && flag.length <= 4000 ? { fl: flag } : {}), ...(shop.exists && shop.get('owns.founder') ? { fd: true } : {}), ...(who.admin ? { st: 'admin' } : who.mod ? { st: 'mod' } : {}) };
  const col = al && al.exists && /^#[0-9a-fA-F]{6}$/.test(al.get('col') || '') ? al.get('col').toUpperCase() : '';
  const tg = al && al.exists && /^[A-Z0-9]{2,4}$/.test(al.get('tg') || '') ? al.get('tg') : '';
  /* its type (functions/alliance-rules.js), for the mark beside the code: the alliance the author wears (allyOf a) */
  const ty = al && al.exists && ['def', 'trade', 'culture', 'research'].includes(al.get('ty')) ? al.get('ty') : '';
  Object.defineProperty(me, 'pf', { enumerable: false, value: {
    al: mem[who.uid] && line(al.get('name'), 40) ? { n: line(al.get('name'), 40), ...(col ? { c: col } : {}), ...(tg ? { t: tg } : {}), ...(ty ? { y: ty } : {}) } : null,
    cl: !!(shop.exists && (shop.get('vip.until') || 0) > Date.now()) } });
  return me;
}
/* who signs a new post: the player's nation, or for an admin who asks (as: 'team') the Edictum team. The team needs
   no nation, so only a ban stops it, and a nation of the admin's in a closed region does not. The region page's
   message board (civic op 'topic') signs the same way. */
export const TEAM_OK = { nation: false, hidden: true, linked: false, allowClosedRegion: true };
export const asTeam = (who, d) => who.admin && d.as === 'team';
/* the team's signature: the name and role the admin chose, the staff mark */
export function teamMark(d) { const rl = line(d.rl, 60); return { nm: line(d.nm, 80) || 'Edictum team', st: 'admin', of: true, ...(rl ? { rl } : {}) }; }
/* any nation in good standing signs with its own name, a guest too (since 26 Dec 2026) */
async function signer(tx, db, who, d) {
  if (!asTeam(who, d)) return author(tx, db, who, await eligibility(tx, who, { linked: false }));
  await eligibility(tx, who, TEAM_OK);
  return { a: who.uid, rg: '', ...teamMark(d) };
}
/* the board's counts with a post added (also the Assembly's debates, functions/civic.js) */
export function cbCounted(meta, now, add) { return counted(meta, now, add); }
function counted(meta, now, add) {
  const m = meta.exists ? meta.data() : {}, same = m.dd === day(now), lp = add.lp || m.lp;
  return { n: (m.n || 0) + (add.n || 0), r: (m.r || 0) + (add.r || 0), la: add.n > 0 || add.r > 0 ? now : m.la || 0,
    dd: day(now), dn: (same ? m.dn || 0 : 0) + Math.max(0, (add.n || 0) + (add.r || 0)), ...(lp ? { lp } : {}) };
}
/* The board's last post (2026-12-14), so the index of boards needs nothing but the summaries: lp {tid, ti, nm, t} on
   cb/{board}, the topic and who wrote in it last. A closed board's summary is read by everyone, so it has none. */
function lastPost(reg, tid, ti, nm, now) {
  return cbClosed(reg) ? null : { tid, ti: line(ti, CB_TITLE), nm: line(nm, 80) || 'A nation', t: now };
}
/* after a topic is hidden, deleted or moved: the newest topic still shown, or none */
async function lpFix(db, reg) {
  if (cbClosed(reg)) return;
  try {
    const qs = await db.collection('cb/' + reg + '/posts').orderBy('la', 'desc').limit(6).get(), p = qs.docs.find(d => !d.get('hd') && d.get('ti'));
    await db.doc('cb/' + reg).set({ lp: p ? { tid: p.id, ti: line(p.get('ti'), CB_TITLE), nm: line(p.get('lr') || p.get('nm'), 80) || 'A nation', t: Number(p.get('la')) || Number(p.get('t')) || 0 } : FieldValue.delete() }, { merge: true });
  } catch { /* the next post writes it */ }
}
/* Pacing (cbPace/{uid} {p: times of the player's posts in the last hour, q: of their topics}): one post every
   CB_GAP, at most CB_HOUR an hour, CB_TOPICS of them new topics. Staff are not paced. Read in the post's
   transaction; the returned function records the post, after the transaction's other reads. */
export const CB_GAP = 30000, CB_HOUR = 20, CB_TOPICS = 5;
const HOUR = 3600000;
const inWords = ms => { const s = Math.ceil(ms / 1000); return s < 90 ? s + (s === 1 ? ' second' : ' seconds') : Math.ceil(s / 60) + ' minutes'; };
async function paced(tx, db, who, topic, now) {
  const ref = db.doc('cbPace/' + who.uid), s = await tx.get(ref);
  const recent = k => (s.exists && Array.isArray(s.get(k)) ? s.get(k) : []).filter(t => typeof t === 'number' && t <= now && now - t < HOUR);
  const p = recent('p'), q = recent('q');
  if (!who.admin && !who.mod) {
    const gap = p.length ? Math.max(...p) + CB_GAP - now : 0;
    const hour = p.length >= CB_HOUR ? Math.min(...p.slice(-CB_HOUR)) + HOUR - now : 0;
    const topics = topic && q.length >= CB_TOPICS ? Math.min(...q.slice(-CB_TOPICS)) + HOUR - now : 0;
    const wait = Math.max(gap, hour, topics);
    if (wait > 0) {
      const why = topics >= wait ? `You have opened ${CB_TOPICS} topics in the last hour.` : hour >= wait ? `You have posted ${CB_HOUR} times in the last hour.` : 'Slow down a little.';
      throw new HttpsError('failed-precondition', `${why} You can post again in ${inWords(wait)}.`, { code: 'cb_paced', wait });
    }
  }
  return () => tx.set(ref, { p: p.concat(now).slice(-CB_HOUR), q: topic ? q.concat(now).slice(-CB_TOPICS) : q });
}
const staffOnly = who => { if (!who.admin && !who.mod) throw new HttpsError('permission-denied', 'Only Edictum staff can do that.'); };
const audit = (b, db, who, action, extra) => b.create(db.collection('adminAudit').doc(), { actor: who.uid, action, outcome: 'completed', at: FieldValue.serverTimestamp(), ...extra });

/* ── the author's board profile ──
   cbUser/{uid} {n, t, nm, rg, rk?, al?: {n, c?, t?}, cl?, fd?, sg?}: what every reader shows beside a nation's posts (the
   author column): how many it has written on the Community Board, its rank (the index its own game sends with each
   post, from the achievements it saves), its alliance, the Chancery Club and Founding Supporter marks, and the
   signature it chose (cbSig). Refreshed with every post; written only here, read by everyone. A profile written before
   the count existed is counted once from the posts already on the boards (posts where a == uid under cb/). */
/* CB_RANKS bounds the rank index a game may send: a sanity bound, not the ladder's length, and well clear of it (the
   ladder was 72 ranks on 14 November 2026 and 103 on the 25th, so the top index is 102). A rank above the bound is
   dropped, and the author's posts lose their rank mark, so this must stay ahead of every ladder the game ships. */
export const CB_SIG = 100, CB_RANKS = 299;
const userRef = (db, uid) => db.doc('cbUser/' + uid);
const counts = u => u.exists && typeof u.get('n') === 'number';
async function backCount(db, uid) {
  if (counts(await userRef(db, uid).get())) return 0;
  try { return (await db.collectionGroup('posts').where('a', '==', uid).select().get()).docs.filter(d => d.ref.path.startsWith('cb/')).length; }
  catch { return 0; }
}
function profiled(tx, db, who, d, me, u, back, now) {
  if (me.of) return;
  const rk = Number.isInteger(d.rk) && d.rk >= 0 && d.rk <= CB_RANKS ? d.rk : null, pf = me.pf || {};
  /* rkn: which numbering rk is written in (the game: RK_MARK_VER). A profile written before the middle of the ladder
     grew carries none, and a reader then reads rk on the older numbering. */
  const rkn = rk != null && Number.isInteger(d.rkn) && d.rkn >= 0 && d.rkn <= 9 ? d.rkn : null;
  tx.set(userRef(db, who.uid), { n: (counts(u) ? u.get('n') : back) + 1, t: now, nm: me.nm, rg: me.rg, ...(counts(u) ? {} : { f: now }),
    rk: rk == null ? FieldValue.delete() : rk, rkn: rkn == null ? FieldValue.delete() : rkn, al: pf.al || FieldValue.delete(), cl: pf.cl ? true : FieldValue.delete(), fd: me.fd ? true : FieldValue.delete() }, { merge: true });
}
/* posts gone: each author's count drops by the posts of theirs that went (only profiles that exist) */
async function uncount(db, tally) {
  const ids = [...tally.keys()].filter(u => typeof u === 'string' && /^[\w-]{1,128}$/.test(u));
  for (let i = 0; i < ids.length; i += 300) {
    const docs = await db.getAll(...ids.slice(i, i + 300).map(u => userRef(db, u))), b = db.batch();
    docs.forEach(s => { if (counts(s)) b.update(s.ref, { n: Math.max(0, s.get('n') - tally.get(s.id)) }); });
    await b.commit();
  }
}

/* ── following a topic ──
   cbSubs/{tid} {reg, f: {uid: 1 | 0}}: who hears of the topic's replies (1) and who muted it (0); cbWatch/{uid}/t/{tid}
   is each one's own copy, which their bell and the board read. The author follows a topic from the start, and so does
   everyone who replies to it, unless they muted it. A reply counts one more on every other follower's copy (n, with the
   newest reply's time and author), so the bell says "3 new replies"; reading the topic sets n back to 0 (firestore.rules).
   At most CB_SUBS follow one topic, which keeps a reply's transaction far below Firestore's 500 writes. */
export const CB_SUBS = 200;
const subsRef = (db, tid) => db.doc('cbSubs/' + tid);
const watchRef = (db, uid, tid) => db.doc('cbWatch/' + uid + '/t/' + tid);
const subsOf = s => { const f = s && s.exists ? s.get('f') : null; return f && typeof f === 'object' && !Array.isArray(f) ? f : {}; };
const following = f => Object.keys(f).filter(u => f[u] === 1);

export async function cbTopic(db, who, d, regions) {
  const reg = where(regions, d), ti = line(d.ti, CB_TITLE), x = body(d.x, CB_TEXT), tg0 = CB_TAGS.includes(d.tg) ? d.tg : 'general';
  /* a general topic that asks for help is a help topic (ta: tagged by the game), never the team's or the Colloquium's */
  const ta = tg0 === 'general' && (regions.has(reg) || reg === CB_GENERAL || reg === CB_CHANCERY) && !asTeam(who, d) && MT_HELP_RE.test(ti + '\n' + x), tg = ta || (reg === CB_HELPB && !asTeam(who, d)) ? 'help' : tg0;
  await gate(db, who, reg);
  if (ti.length < 3) throw new HttpsError('invalid-argument', 'Give the topic a title of at least three characters.');
  if (!x) throw new HttpsError('invalid-argument', 'Write something first.');
  const back = asTeam(who, d) ? 0 : await backCount(db, who.uid), cc = reg === CB_COLLOQ, PL = cc ? null : pollIn(d, ti);
  return db.runTransaction(async tx => {
    const me = await signer(tx, db, who, d), metaRef = db.doc('cb/' + reg), [meta, u] = await tx.getAll(metaRef, userRef(db, who.uid));
    const now = Date.now(), ref = db.collection('cb/' + reg + '/posts').doc(), mark = await paced(tx, db, who, true, now);
    const mn = await mentioned(tx, db, who, d, reg, ti + ' ' + x), P = await picIn(tx, db, who, d, now);
    const C = cc ? await ccGate(tx, db, who, 'ask', d, null) : null;
    /* New here: the nation's first post on the board (no profile with posts, none found before profiles began) */
    const nh = !me.of && !cc && !back && !(counts(u) && u.get('n') > 0);
    mark();
    if (nh && !CB_SHUT.includes(reg)) tx.set(db.doc('cbNew/' + ref.id), { reg, ti, nm: me.nm, t: now });
    if (PL) tx.set(db.doc('cbPoll/' + ref.id), { n: PL.o.map(() => 0), v: 0 });
    tx.create(ref, { ...me, ti, x, ...(nh ? { nh: now } : {}), ...(PL ? { pl: { q: PL.q, o: PL.o, e: now + PL.days * DAY_MS } } : {}), ...(reg === CB_SUGGEST ? { up: 0 } : {}), tg: cc ? 'general' : tg, ...(ta && !cc ? { ta: 1 } : {}), ...(tg === 'help' && !cc && !me.of && !CB_SHUT.includes(reg) ? { mq: now } : {}), t: now, la: now, rc: 0, ...(C ? C.fields : {}), ...(Object.keys(mn).length ? { mn } : {}), ...(me.of ? {} : armsIn(d, x)), ...(P ? picOut(tx, db, who, P, ref.id, reg, ref.id, now) : {}) });
    if (C) C.done(me, now);
    notifyMentions(tx, db, mn, me, reg, ref.id, '', ti, x, now);
    tx.set(metaRef, counted(meta, now, { n: 1, lp: lastPost(reg, ref.id, ti, me.nm, now) }));
    // the author follows their topic
    tx.set(subsRef(db, ref.id), { reg, f: { [who.uid]: 1 } });
    tx.set(watchRef(db, who.uid, ref.id), { reg, ti, f: 1, n: 0, t: now, s: now });
    profiled(tx, db, who, d, me, u, back, now);
    return { id: ref.id };
  });
}

export async function cbReply(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), x = body(d.x, CB_TEXT);
  await gate(db, who, reg);
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  if (!x) throw new HttpsError('invalid-argument', 'Write a reply first.');
  /* the quotes: the topic itself, or other replies under it, up to CB_QUOTES, each with the words chosen from it (x);
     without them the page shows each post's words as they are now. q alone: one, as older pages send it */
  const Q = (Array.isArray(d.qs) ? d.qs.slice(0, CB_QUOTES) : d.q ? [{ i: d.q }] : []).map(o => ({ i: id20(o && o.i), x: body(o && o.x, 300) }));
  if (Q.some(o => !o.i)) throw new HttpsError('invalid-argument', 'Choose the post to quote.');
  const q = Q.length ? Q[0].i : '', qr = [...new Set(Q.map(o => o.i).filter(i => i !== tid))];
  const back = asTeam(who, d) ? 0 : await backCount(db, who.uid), cc = reg === CB_COLLOQ;
  let mentored = false;
  const out = await db.runTransaction(async tx => {
    const me = await signer(tx, db, who, d), metaRef = db.doc('cb/' + reg), topicRef = db.doc('cb/' + reg + '/posts/' + tid);
    const [meta, topic, subs, u, ...qp] = await tx.getAll(metaRef, topicRef, subsRef(db, tid), userRef(db, who.uid), ...qr.map(i => topicRef.collection('posts').doc(i)));
    if (!topic.exists || topic.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    if (topic.get('lk') && !who.admin && !who.mod) refuse('cb_locked', 'This topic is locked: it takes no more replies.');
    /* a help topic's first answer from a mentor, an ambassador or an admin (functions/mentors.js): mh, and their stats */
    const helpTo = topic.get('tg') === 'help' && !topic.get('mh') && topic.get('a') !== who.uid && !me.of;
    const mtDoc = helpTo && !who.admin && !who.mod && !who.amb ? await tx.get(db.doc('mentors/' + who.uid)) : null;
    const mtR = helpTo ? mtRole(who, !!(mtDoc && mtDoc.exists)) : '';
    if (qp.some(p => !p.exists || p.get('hd'))) refuse('cb_quote_missing', 'The post you quoted is no longer there.');
    const now = Date.now(), ref = topicRef.collection('posts').doc(), mark = await paced(tx, db, who, false, now);
    const mn = await mentioned(tx, db, who, d, reg, x), P = await picIn(tx, db, who, d, now);
    const C = cc ? await ccGate(tx, db, who, 'reply', d, topic) : null;
    mark();
    if (C) C.done(me, now);
    const qs = Q.length > 1 || Q.some(o => o.x) ? Q.map(o => o.x ? o : { i: o.i }) : null;
    if (topic.get('nh') && topic.get('a') !== who.uid) tx.delete(db.doc('cbNew/' + tid));
    tx.create(ref, { ...me, x, t: now, ...(q ? { q } : {}), ...(qs ? { qs } : {}), ...(Object.keys(mn).length ? { mn } : {}), ...(me.of ? {} : armsIn(d, x)), ...(P ? picOut(tx, db, who, P, ref.id, reg, tid, now) : {}) });
    notifyMentions(tx, db, mn, me, reg, tid, ref.id, topic.get('ti'), x, now);
    /* lr: who replied last, shown in the lists (game/edictum.html cbRow) */
    tx.update(topicRef, { rc: (topic.get('rc') || 0) + 1, la: now, lr: String(me.nm || '').slice(0, 80), ...(mtR ? { mh: { by: who.uid, nm: me.nm, r: mtR, t: now }, mq: FieldValue.delete() } : {}) });
    if (mtR) mtStat(tx, db, who.uid, { ans: 1, rsum: Math.max(0, now - (Number(topic.get('t')) || now)), rn: 1 }, now);
    tx.set(metaRef, counted(meta, now, { r: 1, lp: topic.get('hd') ? null : lastPost(reg, tid, topic.get('ti'), me.nm, now) }));
    profiled(tx, db, who, d, me, u, back, now);
    if (mtR) mentored = true;
    /* the followers: a topic from before following began starts with its author; the one replying joins unless they
       muted it, and every other follower's copy counts one more reply */
    const f = { ...subsOf(subs) }, ti = line(topic.get('ti'), CB_TITLE), add = {};
    if (!subs.exists && !topic.get('as') && typeof topic.get('a') === 'string' && topic.get('a')) add[topic.get('a')] = 1;
    if (f[who.uid] === undefined && following(f).length < CB_SUBS) add[who.uid] = 1;
    Object.assign(f, add);
    if (Object.keys(add).length || !subs.exists) tx.set(subsRef(db, tid), { reg, f: add }, { merge: true });
    for (const v of following(f).slice(0, CB_SUBS)) {
      if (v === who.uid) tx.set(watchRef(db, v, tid), { reg, ti, f: 1, n: 0, t: now, s: now }, { merge: true });
      else tx.set(watchRef(db, v, tid), { reg, ti, f: 1, n: FieldValue.increment(1), t: now, nt: now, nm: me.nm }, { merge: true });
    }
    return { id: ref.id, ...(mtR ? { mh: true } : {}) };
  });
  if (mentored) mtDeskStale();
  return out;
}

/* An admin's topic on several boards at once, from the admin portal: the same words as a topic of its own on each
   chosen board, pinned or locked as asked, signed as the Edictum team or as the admin's nation. One transaction:
   two writes a board and the audit entry, far below Firestore's 500. */
export async function cbPost(db, who, d, regions) {
  if (!who.admin) throw new HttpsError('permission-denied', 'Only admins can post to several boards at once.');
  const regs = [...new Set(Array.isArray(d.regs) ? d.regs.filter(r => typeof r === 'string' && (regions.has(r) || CB_OPEN_X.includes(r))) : [])];
  const ti = line(d.ti, CB_TITLE), x = body(d.x, CB_TEXT), tg = CB_TAGS.includes(d.tg) ? d.tg : 'general';
  if (!regs.length) throw new HttpsError('invalid-argument', 'Choose at least one board.');
  if (ti.length < 3) throw new HttpsError('invalid-argument', 'Give the topic a title of at least three characters.');
  if (!x) throw new HttpsError('invalid-argument', 'Write something first.');
  return db.runTransaction(async tx => {
    const me = await signer(tx, db, who, d), metaRefs = regs.map(r => db.doc('cb/' + r)), metas = await tx.getAll(...metaRefs);
    const now = Date.now(), ids = {};
    regs.forEach((reg, i) => {
      const ref = db.collection('cb/' + reg + '/posts').doc(); ids[reg] = ref.id;
      tx.create(ref, { ...me, ti, x, tg, t: now, la: now, rc: 0, ...(d.pn === true ? { pn: true } : {}), ...(d.lk === true ? { lk: true } : {}) });
      tx.set(metaRefs[i], counted(metas[i], now, { n: 1, lp: lastPost(reg, ref.id, ti, me.nm, now) }));
    });
    audit(tx, db, who, 'board_post', { target: who.uid, name: me.nm, reg: regs.join(', '), topics: ids, x: line(ti + ': ' + x, 1000),
      reason: line(`“${ti}” on ${regs.length === 1 ? 'the board of ' + regs[0] : regs.length + ' boards: ' + regs.join(', ')}`, 300),
      ...(d.pn === true ? { pinned: true } : {}), ...(d.lk === true ? { locked: true } : {}) });
    return { ids };
  });
}

/* the author changes their own words, and any admin those signed by the Edictum team; the post shows when it was edited */
export async function cbEdit(db, who, d, regions) {
  /* a topic on the Help board stays a help topic, whatever kind its author picks (staff may change it) */
  if (d && d.reg === CB_HELPB && !d.reply && d.tg !== undefined && !who.admin && !who.mod) d = { ...d, tg: 'help' };
  const reg = where(regions, d), tid = id20(d.topic), rid = d.reply ? id20(d.reply) : '', x = body(d.x, CB_TEXT), ti = line(d.ti, CB_TITLE);
  await gate(db, who, reg);
  if (!tid || (d.reply && !rid)) throw new HttpsError('invalid-argument', 'Choose a post.');
  if (!x || (!rid && ti.length < 3)) throw new HttpsError('invalid-argument', 'A post needs its text, and a topic its title.');
  return db.runTransaction(async tx => {
    const ref = db.doc('cb/' + reg + '/posts/' + tid + (rid ? '/posts/' + rid : '')), p = await tx.get(ref);
    const team = p.get('of') === true && who.admin, cc = reg === CB_COLLOQ;
    if (p.exists && p.get('a') !== who.uid && !team) throw new HttpsError('permission-denied', 'You can only edit your own posts.');
    await eligibility(tx, who, team ? TEAM_OK : { linked: false });
    if (cc && p.exists) await ccGate(tx, db, who, 'edit', d, rid ? await tx.get(db.doc('cb/' + reg + '/posts/' + tid)) : p);
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This post is no longer there.');
    const am = p.get('of') ? {} : armsIn(d, x);
    /* retagged help, a topic waits for a mentor (mq) unless one answered it or it is solved; retagged otherwise, it does not */
    const mq = rid || !CB_TAGS.includes(d.tg) || d.tg === p.get('tg') || reg === CB_COLLOQ ? {}
      : { mq: d.tg === 'help' && !p.get('mh') && !p.get('sv') && !p.get('of') ? Number(p.get('t')) || Date.now() : FieldValue.delete() };
    /* the edit line: how many times, why (the latest reason, or none), and by whom when not the author; the author
       keeps their topic's first post as its summary (sm) or stops */
    const er = line(d.why, 80), sm = !rid && p.get('a') === who.uid && typeof d.sm === 'boolean' ? { sm: d.sm || FieldValue.delete() } : {};
    tx.update(ref, { x, ...(rid ? {} : { ti, ...(CB_TAGS.includes(d.tg) ? { tg: d.tg } : {}) }), ...mq, ...am, ...sm, ed: Date.now(), en: FieldValue.increment(1),
      er: er || FieldValue.delete(), eb: p.get('a') === who.uid ? FieldValue.delete() : 'Edictum team' });
    return { ok: true };
  });
}

/* every reply under a topic, in batches (the topic itself goes last); how many each author wrote */
async function dropTopic(db, ref) {
  const tally = new Map();
  for (;;) {
    const qs = await ref.collection('posts').limit(400).get();
    if (qs.empty) break;
    const b = db.batch(); qs.docs.forEach(r => { const a = r.get('a'); if (!r.get('of')) tally.set(a, (tally.get(a) || 0) + 1); b.delete(r.ref); b.delete(db.doc('cbHidden/' + r.id)); if (r.get('pc')) { b.delete(picRef(db, r.id)); b.delete(picDRef(db, r.id)); } }); await b.commit();
  }
  return tally;
}
/* a topic gone: who followed it, and their copies */
async function dropSubs(db, tid) {
  const s = await subsRef(db, tid).get(), uids = Object.keys(subsOf(s));
  for (let i = 0; i < uids.length; i += 400) { const b = db.batch(); uids.slice(i, i + 400).forEach(u => b.delete(watchRef(db, u, tid))); await b.commit(); }
  if (s.exists) await s.ref.delete();
}

/* the author deletes their own post, or staff delete anyone's */
export async function cbDelete(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), rid = d.reply ? id20(d.reply) : '';
  await gate(db, who, reg);
  if (!tid || (d.reply && !rid)) throw new HttpsError('invalid-argument', 'Choose a post.');
  const topicRef = db.doc('cb/' + reg + '/posts/' + tid), ref = rid ? topicRef.collection('posts').doc(rid) : topicRef, p = await ref.get();
  if (!p.exists) return { ok: true };
  const staff = who.admin || who.mod;
  if (p.get('a') !== who.uid && !staff) throw new HttpsError('permission-denied', 'You can only delete your own posts.');
  if (reg === CB_COLLOQ && !staff) await db.runTransaction(async tx => ccGate(tx, db, who, 'delete', d, rid ? await tx.get(db.doc('cb/' + reg + '/posts/' + tid)) : p), { readOnly: true });
  const replies = rid ? 0 : p.get('rc') || 0;
  const tally = rid ? new Map() : await dropTopic(db, ref);
  if (!p.get('of') && !p.get('as')) tally.set(p.get('a'), (tally.get(p.get('a')) || 0) + 1);
  await db.runTransaction(async tx => {
    const metaRef = db.doc('cb/' + reg), [meta, topic] = await Promise.all([tx.get(metaRef), rid ? tx.get(topicRef) : null]);
    const m = meta.exists ? meta.data() : {};
    tx.set(metaRef, { n: Math.max(0, (m.n || 0) - (rid ? 0 : 1)), r: Math.max(0, (m.r || 0) - (rid ? 1 : replies)) }, { merge: true });
    if (rid && topic.exists) tx.update(topicRef, { rc: Math.max(0, (topic.get('rc') || 0) - 1) });
    tx.delete(ref); tx.delete(db.doc('cbHidden/' + (rid || tid))); tx.delete(picRef(db, rid || tid)); tx.delete(picDRef(db, rid || tid));
  });
  await uncount(db, tally);
  if (!rid) await Promise.all([dropSubs(db, tid), db.doc('cbNew/' + tid).delete(), db.doc('cbPoll/' + tid).delete(), db.doc('cbVc/' + tid).delete(), dropVotes(db, 'tid', tid)]);
  if (!rid) await lpFix(db, reg);
  /* a question gone takes its counts and votes from its session; a reply gone, one reply */
  if (reg === CB_COLLOQ && !rid) await ccDropped(db, tid, p.data());
  if (reg === CB_COLLOQ && rid) { const t = await db.doc('cb/' + reg + '/posts/' + tid).get(); if (t.exists && t.get('cs')) await db.doc('colloquium/' + t.get('cs')).update({ r: FieldValue.increment(-1) }).catch(() => {}); }
  if (p.get('a') !== who.uid) {
    const b = db.batch();
    audit(b, db, who, 'board_delete', { target: line(p.get('a'), 128), name: line(p.get('nm'), 80), reg, topic: tid, ...(rid ? { reply: rid } : {}),
      x: line((p.get('ti') ? p.get('ti') + ': ' : '') + (p.get('x') || ''), 1000), reason: line(d.reason, 300) || 'Removed from the Community Board' });
    const report = typeof d.report === 'string' && /^[\w-]{1,128}$/.test(d.report) ? d.report : '';
    if (report) b.delete(db.doc('reports/' + report));
    await b.commit();
  }
  return { ok: true };
}

/* staff, from inside the board: pin, lock, hide (its words move to cbHidden, which only admins read) and move */
export async function cbMod(db, who, d, regions) {
  staffOnly(who);
  const reg = where(regions, d), tid = id20(d.topic), rid = d.reply ? id20(d.reply) : '', act = d.act, reason = line(d.reason, 300);
  if (!tid || (d.reply && !rid)) throw new HttpsError('invalid-argument', 'Choose a post.');
  const acts = rid ? ['hide', 'unhide', 'nosig', 'note'] : ['pin', 'unpin', 'lock', 'unlock', 'hide', 'unhide', 'move', 'nosig', 'note', 'status'];
  if (!acts.includes(act)) throw new HttpsError('invalid-argument', 'Unknown moderation action.');
  if (['pin', 'unpin', 'move'].includes(act) && !who.admin) throw new HttpsError('permission-denied', 'Only admins can pin or move topics.');
  if (act === 'move' && reg === CB_COLLOQ) throw new HttpsError('invalid-argument', 'Questions of the Colloquium stay in the Colloquium.');
  if (act === 'status' && (reg !== CB_SUGGEST || (d.v && !CB_SS.includes(d.v)))) throw new HttpsError('invalid-argument', 'A status is for a suggestion: planned, building, live or declined.');
  const topicRef = db.doc('cb/' + reg + '/posts/' + tid), ref = rid ? topicRef.collection('posts').doc(rid) : topicRef;
  if (act === 'move') return cbMove(db, who, reg, tid, d, regions, reason);
  const out = await db.runTransaction(async tx => {
    const hidRef = db.doc('cbHidden/' + (rid || tid)), [p, h, subs] = await tx.getAll(ref, hidRef, subsRef(db, tid));
    if (!p.exists) refuse('cb_missing', 'This post is no longer there.');
    // a hidden topic's title leaves the followers' copies too (their bells show them), and comes back with it
    const titled = ti => { if (!rid) for (const u of Object.keys(subsOf(subs))) tx.set(watchRef(db, u, tid), { ti }, { merge: true }); };
    let was = '';
    if (act === 'pin' || act === 'unpin') tx.update(ref, { pn: act === 'pin' ? true : FieldValue.delete() });
    // a moderator's note under the post, for everyone to read; an empty one takes it away
    else if (act === 'note') { const x = line(d.note, 200); was = x; tx.update(ref, { mo: x ? { x, t: Date.now() } : FieldValue.delete() }); }
    // a suggestion's status (the Suggestions board): planned, building, live or declined; none takes it away
    else if (act === 'status') { was = d.v || 'none'; tx.update(ref, { ss: d.v || FieldValue.delete() }); }
    else if (act === 'lock' || act === 'unlock') tx.update(ref, { lk: act === 'lock' ? true : FieldValue.delete() });
    else if (act === 'hide') {
      if (p.get('hd')) return { ok: true };
      tx.set(hidRef, { reg, tid, ...(rid ? { rid } : { ti: p.get('ti') || '' }), x: p.get('x') || '', by: who.uid, t: Date.now(), ...(reason ? { why: reason } : {}) });
      tx.update(ref, { hd: true, x: '', ...(rid ? {} : { ti: '' }) });
      titled('');
    } else if (act === 'unhide') {
      if (!p.get('hd')) return { ok: true };
      const ti = h.exists ? h.get('ti') || 'Untitled' : 'Untitled';
      tx.update(ref, { hd: FieldValue.delete(), x: h.exists ? h.get('x') || '' : '', ...(rid ? {} : { ti }) });
      tx.delete(hidRef);
      titled(line(ti, CB_TITLE));
    } else if (act === 'nosig') {
      // the author's signature, which shows under all their posts: staff take it away (the author may write another)
      const a = p.get('a'), u = typeof a === 'string' && /^[\w-]{1,128}$/.test(a) && !p.get('of') && !p.get('as') ? await tx.get(userRef(db, a)) : null;
      if (!u || !u.exists || !u.get('sg')) return { ok: true };
      was = line(u.get('sg'), CB_SIG);
      tx.update(u.ref, { sg: FieldValue.delete() });
    }
    audit(tx, db, who, 'board_' + act, { target: line(p.get('a'), 128), name: line(p.get('nm'), 80), reg, topic: tid, ...(rid ? { reply: rid } : {}), ...(was ? { x: was } : {}), ...(reason ? { reason } : {}) });
    return { ok: true };
  });
  if (!rid && (act === 'hide' || act === 'unhide')) await lpFix(db, reg);
  return out;
}

/* a topic, with its replies, to another region's board, or to General discussion, under the same ids */
async function cbMove(db, who, reg, tid, d, regions, reason) {
  const to = typeof d.to === 'string' && (regions.has(d.to) || CB_OPEN_X.includes(d.to)) && d.to !== reg ? d.to : '';
  if (!to) throw new HttpsError('invalid-argument', 'Choose another board.');
  const from = db.doc('cb/' + reg + '/posts/' + tid), dest = db.doc('cb/' + to + '/posts/' + tid), p = await from.get();
  if (!p.exists) refuse('cb_missing', 'This topic is no longer there.');
  const replies = await from.collection('posts').get();
  for (let i = 0; i < replies.docs.length; i += 400) {
    const b = db.batch(); replies.docs.slice(i, i + 400).forEach(r => b.set(dest.collection('posts').doc(r.id), r.data())); await b.commit();
  }
  const n = replies.size;
  await db.runTransaction(async tx => {
    const [mf, mt] = await Promise.all([tx.get(db.doc('cb/' + reg)), tx.get(db.doc('cb/' + to))]), f = mf.exists ? mf.data() : {}, t = mt.exists ? mt.data() : {};
    tx.set(dest, { ...p.data(), rc: n });
    tx.set(db.doc('cb/' + reg), { n: Math.max(0, (f.n || 0) - 1), r: Math.max(0, (f.r || 0) - n) }, { merge: true });
    tx.set(db.doc('cb/' + to), { n: (t.n || 0) + 1, r: (t.r || 0) + n, la: Math.max(t.la || 0, p.get('la') || 0) }, { merge: true });
    tx.delete(from);
    audit(tx, db, who, 'board_move', { target: line(p.get('a'), 128), name: line(p.get('nm'), 80), reg, to, topic: tid, ...(reason ? { reason } : {}) });
  });
  for (let i = 0; i < replies.docs.length; i += 400) {
    const b = db.batch(); replies.docs.slice(i, i + 400).forEach(r => b.delete(r.ref)); await b.commit();
  }
  const hid = await db.collection('cbHidden').where('tid', '==', tid).get();
  if (!hid.empty) { const b = db.batch(); hid.docs.forEach(h => b.update(h.ref, { reg: to })); await b.commit(); }
  // its followers follow it to its new board
  const s = await subsRef(db, tid).get(), uids = Object.keys(subsOf(s));
  for (let i = 0; i < uids.length; i += 400) { const b = db.batch(); uids.slice(i, i + 400).forEach(u => b.set(watchRef(db, u, tid), { reg: to }, { merge: true })); await b.commit(); }
  if (s.exists) await s.ref.update({ reg: to });
  if (p.get('nh')) await db.doc('cbNew/' + tid).update({ reg: to }).catch(() => {});
  await Promise.all([lpFix(db, reg), lpFix(db, to)]);
  return { ok: true, reg: to };
}

/* follow a topic (its replies come to the bell) or stop: stopping mutes it, so replying to it again does not follow it
   again; Follow does. Any nation that reads the board may follow, a guest too */
export async function cbFollow(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), on = d.on === true;
  await gate(db, who, reg);
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const topicRef = db.doc('cb/' + reg + '/posts/' + tid), [p, s] = await tx.getAll(topicRef, subsRef(db, tid));
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    const f = subsOf(s), now = Date.now();
    if (on && f[who.uid] !== 1 && following(f).length >= CB_SUBS) refuse('cb_subs_full', `This topic already has ${CB_SUBS} followers, all it can tell of its replies.`);
    if (f[who.uid] === undefined && Object.keys(f).length >= 2 * CB_SUBS) refuse('cb_subs_full', 'This topic cannot take more followers.');
    tx.set(subsRef(db, tid), { reg, f: { [who.uid]: on ? 1 : 0 } }, { merge: true });
    tx.set(watchRef(db, who.uid, tid), { reg, ti: line(p.get('ti'), CB_TITLE), f: on ? 1 : 0, n: 0, t: now, s: now }, { merge: true });
    return { ok: true, f: on ? 1 : 0 };
  });
}

/* a reaction on a topic or a reply: one per nation on each post (the kinds of the region page's board), the same kind
   again takes it back. Any nation that reads the board may react, a guest too; a moderated or banned one may not.
   cbRx/{uid} lists where, so the reactions go with the account (cbForget) */
export const CB_RV_MAX = 500, CB_RX_KEEP = 2000;
export async function cbReact(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), rid = d.reply ? id20(d.reply) : '', kind = RMB_REACT.includes(d.e) ? d.e : '';
  await gate(db, who, reg);
  if (!tid || (d.reply && !rid) || !kind) throw new HttpsError('invalid-argument', 'Choose a post and a reaction.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const ref = db.doc('cb/' + reg + '/posts/' + tid + (rid ? '/posts/' + rid : '')), kRef = db.doc('cbRx/' + who.uid), [p, k] = await tx.getAll(ref, kRef);
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This post is no longer there.');
    if (reg === CB_COLLOQ) await ccGate(tx, db, who, 'react', d, rid ? await tx.get(db.doc('cb/' + reg + '/posts/' + tid)) : p);
    const rv = p.get('rv') && typeof p.get('rv') === 'object' ? p.get('rv') : {}, had = rv[who.uid] || '', pick = had === kind ? '' : kind;
    if (pick && !had && Object.keys(rv).length >= CB_RV_MAX) refuse('cb_rx_full', 'This post has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    const at = reg + '/' + tid + (rid ? '/' + rid : ''), was = (k.exists && Array.isArray(k.get('p')) ? k.get('p') : []).filter(x => typeof x === 'string' && x !== at);
    tx.set(kRef, { p: pick ? was.concat(at).slice(-CB_RX_KEEP) : was });
    return { e: pick };
  });
}

/* the signature under the player's posts (Customise › Community Board): a line of their own, or none. Any
   nation, as for posting; it shows at once under every post of theirs */
export async function cbSig(db, who, d) {
  const sg = line(d.sg, CB_SIG), ct = typeof d.ct === 'string' ? line(d.ct, CB_CT) : null;
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    /* a board title of their own, in place of the one their posts earn: Chancery Club members only */
    if (ct) { const shop = await tx.get(db.doc('shop/' + who.uid)), now = Date.now(); if (!((shop.exists && shop.get('vip.until')) > now)) refuse('cb_club', 'A board title of your own comes with the Chancery Club.'); }
    tx.set(userRef(db, who.uid), { sg: sg || FieldValue.delete(), ...(ct == null ? {} : { ct: ct || FieldValue.delete() }) }, { merge: true });
    return { ok: true, sg, ...(ct == null ? {} : { ct }) };
  });
}

/* an account closed, or a nation removed by an admin (functions/accounts.js, functions/admin.js): its reactions, the
   topics it followed, its copies of them and its board profile */
/* ── board features (2026-12-15) ── */
/* a poll's votes and a suggestion's support, by topic (the topic deleted) or by nation (the account deleted); the
   counts stay, without names */
async function dropVotes(db, k, v) {
  for (const c of ['cbPv', 'cbSu']) {
    const q = await db.collection(c).where(k, '==', v).select().get();
    for (let i = 0; i < q.docs.length; i += 400) { const b = db.batch(); q.docs.slice(i, i + 400).forEach(r => b.delete(r.ref)); await b.commit(); }
  }
}
const voteId = (tid, uid) => tid + '~' + uid;
/* a look at a topic: counted once a UTC day for each nation, never the author's own, at most CB_VW_DAY topics a day */
export async function cbSeen(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic);
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  await gate(db, who, reg);
  const day = new Date().toISOString().slice(0, 10), vwRef = db.doc('cbVw/' + who.uid), vcRef = db.doc('cbVc/' + tid), topicRef = db.doc('cb/' + reg + '/posts/' + tid);
  return db.runTransaction(async tx => {
    const [v, c, p] = await tx.getAll(vwRef, vcRef, topicRef);
    if (!p.exists || p.get('hd') || p.get('a') === who.uid) return { ok: true };
    const l = v.exists && v.get('d') === day && Array.isArray(v.get('l')) ? v.get('l') : [];
    if (l.includes(tid) || l.length >= CB_VW_DAY) return { ok: true };
    const n = (c.exists ? Number(c.get('n')) || 0 : 0) + 1;
    tx.set(vwRef, { d: day, l: l.concat(tid) });
    tx.set(vcRef, { n });
    if (vwStep(n)) tx.update(topicRef, { vw: n });
    return { ok: true, vw: n };
  });
}
/* a vote in a topic's poll: one answer each, which may change until the poll closes */
export async function cbVote(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), i = Number.isInteger(d.i) ? d.i : -1;
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  await gate(db, who, reg);
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const topicRef = db.doc('cb/' + reg + '/posts/' + tid), pollRef = db.doc('cbPoll/' + tid), mineRef = db.doc('cbPv/' + voteId(tid, who.uid));
    const [p, P, mine] = await tx.getAll(topicRef, pollRef, mineRef), pl = p.exists ? p.get('pl') : null, now = Date.now();
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    if (p.get('lk')) refuse('cb_locked', 'This topic is locked.');
    if (!pl || !Array.isArray(pl.o)) refuse('cb_no_poll', 'This topic has no poll.');
    if (now > (Number(pl.e) || 0)) refuse('cb_poll_closed', 'This poll has closed.');
    if (i < 0 || i >= pl.o.length) throw new HttpsError('invalid-argument', 'Choose one of the answers.');
    const was = mine.exists && Number.isInteger(mine.get('i')) ? mine.get('i') : -1;
    if (was === i) return { ok: true, i };
    const n = pl.o.map((_, k) => Math.max(0, Number(P.exists && Array.isArray(P.get('n')) ? P.get('n')[k] : 0) || 0));
    if (was >= 0 && was < n.length) n[was] = Math.max(0, n[was] - 1);
    n[i] += 1;
    tx.set(pollRef, { n, v: Math.max(0, (P.exists ? Number(P.get('v')) || 0 : 0) + (was < 0 ? 1 : 0)) });
    tx.set(mineRef, { a: who.uid, tid, i, t: now });
    return { ok: true, i, n };
  });
}
/* support for a suggestion (the Suggestions board), or taking it back; never the author's own */
export async function cbSupport(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), on = d.on === true;
  if (reg !== CB_SUGGEST || !tid) throw new HttpsError('invalid-argument', 'Support is for a topic on the Suggestions board.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const topicRef = db.doc('cb/' + reg + '/posts/' + tid), mineRef = db.doc('cbSu/' + voteId(tid, who.uid)), [p, mine] = await tx.getAll(topicRef, mineRef);
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    if (p.get('a') === who.uid) refuse('cb_own', 'Your own suggestion has your support already.');
    const up = Math.max(0, Number(p.get('up')) || 0);
    if (on === mine.exists) return { ok: true, up, on };
    if (on) tx.set(mineRef, { a: who.uid, tid, t: Date.now() }); else tx.delete(mineRef);
    tx.update(topicRef, { up: Math.max(0, up + (on ? 1 : -1)) });
    return { ok: true, up: Math.max(0, up + (on ? 1 : -1)), on };
  });
}
/* a help topic's accepted answer: one of its replies, chosen by the topic's author, an ambassador or staff; it marks the
   topic solved as mtBoardSolve does (sv, with the reply r), and takes it off the Mentor Desk's list */
export async function cbAnswer(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), rid = id20(d.reply);
  if (!tid || !rid) throw new HttpsError('invalid-argument', 'Choose the reply that answers it.');
  await gate(db, who, reg);
  const boss = !!(who.admin || who.mod || who.amb);
  const out = await db.runTransaction(async tx => {
    const topicRef = db.doc('cb/' + reg + '/posts/' + tid), [p, r, u] = await tx.getAll(topicRef, topicRef.collection('posts').doc(rid), userRef(db, who.uid));
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    if (p.get('tg') !== 'help') refuse('cb_not_help', 'Only a help topic has an accepted answer.');
    if (!boss && p.get('a') !== who.uid) throw new HttpsError('permission-denied', 'Only the topic’s author, an ambassador or staff can choose its answer.');
    if (!r.exists || r.get('hd')) refuse('cb_missing', 'That reply is no longer there.');
    if (r.get('a') === p.get('a')) refuse('cb_own', 'An answer is someone else’s reply.');
    const nm = p.get('a') === who.uid ? line(p.get('nm'), 80) : who.admin || who.mod ? 'Edictum team' : line(u.exists ? u.get('nm') : '', 80) || 'An ambassador';
    const sv = { by: who.uid, nm, t: Date.now(), r: rid };
    tx.update(topicRef, { sv, mq: FieldValue.delete() });
    return { ok: true, sv };
  });
  mtDeskStale();
  return out;
}
/* a trade topic's deal marked done (or not) by its author or staff */
export async function cbDeal(db, who, d, regions) {
  const reg = where(regions, d), tid = id20(d.topic), on = d.on === true;
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  await gate(db, who, reg);
  return db.runTransaction(async tx => {
    const ref = db.doc('cb/' + reg + '/posts/' + tid), p = await tx.get(ref);
    if (!p.exists || p.get('hd')) refuse('cb_missing', 'This topic is no longer there.');
    if (p.get('tg') !== 'trade') refuse('cb_not_trade', 'Only a trade topic has a deal to mark done.');
    if (p.get('a') !== who.uid && !who.admin && !who.mod) throw new HttpsError('permission-denied', 'Only the topic’s author or staff can mark its deal done.');
    tx.update(ref, { dl: on ? 1 : FieldValue.delete() });
    return { ok: true, on };
  });
}

export async function cbForget(db, uid) {
  if (typeof uid !== 'string' || !/^[\w-]{1,128}$/.test(uid)) return;
  const [k, ws] = await Promise.all([db.doc('cbRx/' + uid).get(), db.collection('cbWatch/' + uid + '/t').get()]);
  const w = db.bulkWriter(), quiet = p => p.catch(() => {});
  w.onWriteError(() => false);
  const done = [];
  for (const at of k.exists && Array.isArray(k.get('p')) ? k.get('p') : []) {
    const m = /^([a-z]{2,40})\/([A-Za-z0-9]{20})(?:\/([A-Za-z0-9]{20}))?$/.exec(String(at));
    if (m) done.push(quiet(w.update(db.doc('cb/' + m[1] + '/posts/' + m[2] + (m[3] ? '/posts/' + m[3] : '')), new FieldPath('rv', uid), FieldValue.delete())));
  }
  for (const s of ws.docs) done.push(quiet(w.update(subsRef(db, s.id), new FieldPath('f', uid), FieldValue.delete())));
  await Promise.all([Promise.all(done), w.close()]);
  await db.recursiveDelete(db.collection('cbWatch/' + uid + '/t'));
  for (const c of ['cbPic', 'cbPicD']) {
    const pics = await db.collection(c).where('a', '==', uid).select().get();
    for (let i = 0; i < pics.docs.length; i += 400) { const b = db.batch(); pics.docs.slice(i, i + 400).forEach(r => b.delete(r.ref)); await b.commit(); }
  }
  await db.doc('cbPicPace/' + uid).delete();
  await Promise.all([db.doc('cbRx/' + uid).delete(), userRef(db, uid).delete(), db.doc('cbMe/' + uid).delete(), db.doc('cbVw/' + uid).delete(), dropVotes(db, 'a', uid)]);
}

/* ── the Region page's message board ──
     boards/{reg}/posts/{pid}  {a, t, x, re?, rv?, of?, nm?, rl?, st?}
   A reply is a message of its own in the same collection, with re: the id of the message it answers. Threads stay
   one level deep: a reply answers a message on the same board that is not itself a reply (civic op 'topic' checks it
   with rmbParent). Reactions are rv {uid: kind}, written only here (civic op 'topicReact'): one per nation on each
   message, and the same kind again takes it back. Everyone reads them, so readers see which nations reacted. */
export const RMB_REACT = ['up', 'heart', 'party', 'think'];
export const RMB_RV_MAX = 500;
export async function rmbParent(tx, db, reg, re) {
  const id = id20(re);
  if (!id) throw new HttpsError('invalid-argument', 'Choose a message to reply to.');
  const p = await tx.get(db.doc('boards/' + reg + '/posts/' + id));
  if (!p.exists || p.get('re')) refuse('rmb_reply_missing', 'That message is no longer there to reply to.');
  return id;
}
/* any nation of the region reacts (a guest too, as on development news); a moderated or banned one may not */
export async function rmbReact(db, who, d) {
  const pid = id20(d.post), kind = RMB_REACT.includes(d.e) ? d.e : '';
  if (!pid || !kind) throw new HttpsError('invalid-argument', 'Choose a message and a reaction.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false }), reg = e.n.reg;
    if (d.reg && d.reg !== reg) throw new HttpsError('permission-denied', 'React on your own region’s board.');
    const ref = db.doc('boards/' + reg + '/posts/' + pid), p = await tx.get(ref);
    if (!p.exists) refuse('rmb_missing', 'That message is no longer on the board.');
    const rv = p.get('rv') && typeof p.get('rv') === 'object' ? p.get('rv') : {}, had = rv[who.uid] || '', pick = had === kind ? '' : kind;
    if (pick && !had && Object.keys(rv).length >= RMB_RV_MAX) refuse('rmb_full', 'This message has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    return { e: pick };
  });
}
/* a nation's reactions go with its account (functions/accounts.js) or with its removal by an admin (functions/admin.js) */
export async function rmbForget(db, uid, regs) {
  if (typeof uid !== 'string' || !uid) return 0;
  const found = await Promise.all([...regs].map(reg => db.collection('boards/' + reg + '/posts').where(new FieldPath('rv', uid), 'in', RMB_REACT).get()));
  const docs = found.flatMap(q => q.docs);
  if (!docs.length) return 0;
  const w = db.bulkWriter();
  await Promise.all([Promise.all(docs.map(d => w.update(d.ref, new FieldPath('rv', uid), FieldValue.delete()))), w.close()]);
  return docs.length;
}

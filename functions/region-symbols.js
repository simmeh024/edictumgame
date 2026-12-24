// Regional symbols (docs/region-symbols.md; 2026-12-24): a region's members choose a thing and up to three colours, which make
// its seal and its flag (drawn by the page, game/lazy/regsym.js). Beside the Assembly's three-day cycle, not in it:
//
//   1. Any member with a seat sends in a suggestion (symSuggest): a thing and two or three colours. One each; the Delegate
//      up to SYM.own, so a small region can fill a ballot. The Delegate can ask the region for them in the chat (symCall).
//   2. The Delegate, or its Vice-Delegate while it is away, puts two to four of them to the vote (symOpen), with a sentence of
//      its own if it likes. The server posts a line in the region's chat, which the page draws as a card with a button.
//   3. Members choose one, or none of them, for three days, and can change it until the close (symVote). Twelve hours before,
//      the page shows a last call in the chat to the members who have not voted; nothing is written for it.
//   4. At the close the server counts (region-symbols-core.js symCount), writes the winner to regionIdentity/<reg> and
//      posts the result. The winner stays for at least 60 days; then the region can vote again, with the symbols it has on
//      the ballot in the place of "none of these". A vote that changes nothing can be held again after a week.
//   No two regions have the same thing, nor the same colours.
//
// What is stored:
//   regionSymbols/<reg>   the server's own (firestore.rules): sg [{u, nm, th, co, t}] the suggestions; rd {t, u} the last call
//                         for them; v the vote open now {id, t0, t1, u, nm, q, o [{th, co, u, nm}], vo {uid: {v, t}}}; end its
//                         close, for the clock's query; ag when the next vote may open; last the last result
//   regionSymbols/_all    r {reg: {th, co}}: what each region has, so no two choose the same
//   regionIdentity/<reg>  public: sy {th, co, u, nm, t, un} the symbols (un: until when they stay), sv {id, t0, t1} the vote
//                         open now, so a page knows without asking
//   rchat/<reg>/chat/     sym-<id>-c a call for suggestions, sym-<id>-o a vote opened, sym-<id>-r its result (sys 'sym', sy: what
//                         the page draws, kd: which of the three; x: the words, for a page from before)
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { RC_KEEP, RC_TEXT, rcRegIn } from './regionchat.js';
import { chatFilterWhy } from './chat-filter.js';
import { SYM, symAnd, symColWords, symCount, symKey, symSetWhy, symTakenBy, symThe } from './region-symbols-core.js';

export const SYM_OPS = ['symState', 'symSuggest', 'symDrop', 'symCall', 'symOpen', 'symVote', 'symHush'];
export const isSymOp = op => SYM_OPS.includes(op);

const refuse = (code, message) => { throw new HttpsError('failed-precondition', message, { code }); };
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const DOC = reg => 'regionSymbols/' + reg, ALL = 'regionSymbols/_all', IDENT = reg => 'regionIdentity/' + reg;
const set = s => s && typeof s === 'object' && !symSetWhy(s.th, s.co) ? { th: s.th, co: s.co.slice() } : null;
const dayWords = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);

/* the region's record, whole: every write sets it again whole */
const recOf = s => {
  const d = s.exists ? s.data() || {} : {};
  return { sg: (Array.isArray(d.sg) ? d.sg : []).filter(x => x && typeof x.u === 'string' && set(x)), rd: d.rd || null, v: d.v && d.v.id && Array.isArray(d.v.o) ? d.v : null, ag: Number(d.ag) || 0, last: d.last || null };
};
const recPut = R => ({ sg: R.sg, rd: R.rd, v: R.v, ag: R.ag, last: R.last, ...(R.v ? { end: R.v.t1 } : {}), at: Date.now() });
const chatLine = (x, t, sy) => ({ a: 'assembly', nm: 'Regional Assembly', x: line(x, RC_TEXT), t, exp: Timestamp.fromMillis(t + RC_KEEP), st: 'admin', tm: true, sys: 'sym', sy });
const chatRef = (db, reg, id, k) => db.doc('rchat/' + reg + '/chat/sym-' + id + '-' + k);

/* what each part of the chat says, for a page from before and for the admin portal's Region chats */
export const symCallText = (reg, nm) => `${nm}, the Delegate, asks for regional symbols: a thing and up to three colours for the seal and the flag of ${rcRegIn(reg)}. Send in yours on the Assembly page, under Proposals.`;
export const symOpenText = (reg, v) => `Your region votes: which symbol shall stand for ${rcRegIn(reg)}? ${cap(symAnd(v.o.map(o => symThe(o.th))))}. Vote on the Assembly page until ${dayWords(v.t1)}.`;
export function symResultText(reg, v, c, had) {
  const tail = c.k ? ` ${c.k} of ${c.m} voted.` : '';
  if (c.w < 0) return !c.k ? `Nobody voted on the symbols of ${rcRegIn(reg)}, so nothing changes.` : `The region has chosen: ${had ? symThe(had.th) + ' stays' : 'none of the suggestions'}.${tail}`;
  const o = v.o[c.w];
  return `The region has chosen: ${symThe(o.th)} wins. ${symColWords(o.co)} fly over ${rcRegIn(reg)} from today, with ${symThe(o.th)} in the middle.${tail}`;
}

/* ── the close: counts a vote whose time is up, once, whoever notices first (the clock, or a page that asks) ── */
export async function symSettle(db, reg, seatsOf, now = Date.now()) {
  const pre = recOf(await db.doc(DOC(reg)).get());
  if (!pre.v || now < pre.v.t1) return false;
  const T = await seatsOf(reg);
  return db.runTransaction(async tx => {
    const [s, all, id] = await Promise.all([tx.get(db.doc(DOC(reg))), tx.get(db.doc(ALL)), tx.get(db.doc(IDENT(reg)))]);
    const R = recOf(s), v = R.v;
    if (!v || now < v.t1) return false;
    const taken = all.exists ? all.get('r') || {} : {}, had = set(id.exists ? id.get('sy') : null), seats = new Set(T.members.map(m => m.id));
    const gone = new Set(v.o.map((o, i) => { const b = symTakenBy(taken, reg, o.th, o.co); return b.th || b.co ? i : -1; }).filter(i => i >= 0));
    const c = { ...symCount(v, seats, T.D ? T.D.id : '', gone), m: T.members.length }, win = c.w >= 0 ? v.o[c.w] : null;
    /* the 60 days count again for a set the region chose, and for the one it chose to keep */
    const un = v.t1 + SYM.hold, kept = !win && had && c.k > 0;
    const sy = win ? { th: win.th, co: win.co, u: win.u, nm: win.nm, t: v.t1, un } : null;
    R.last = { id: v.id, t: v.t1, o: v.o.map(o => ({ th: o.th, co: o.co, u: o.u, nm: o.nm })), w: c.w, n: c.n, nn: c.nn, k: c.k, m: c.m, ...(c.tie ? { tie: 1 } : {}), ...(had ? { had } : {}) };
    R.v = null; R.ag = win || kept ? un : v.t1 + SYM.again;
    /* chosen: the round starts afresh. Otherwise what was voted down goes and the rest waits for the next vote */
    R.sg = win ? [] : R.sg.filter(x => !v.o.some(o => o.u === x.u && o.th === x.th));
    tx.set(db.doc(DOC(reg)), recPut(R));
    tx.set(db.doc(IDENT(reg)), { sv: FieldValue.delete(), ...(sy ? { sy } : kept ? { sy: { ...id.get('sy'), un } } : {}), at: now }, { merge: true });
    if (sy) tx.set(db.doc(ALL), { r: { [reg]: { th: sy.th, co: sy.co } } }, { merge: true });
    const { t, ...res } = R.last;
    tx.set(chatRef(db, reg, v.id, 'r'), chatLine(symResultText(reg, v, c, had), now, { kd: 'res', ...res, o: res.o.map(o => ({ th: o.th, co: o.co })) }));
    return true;
  });
}
/* the clock (functions/haalesh-exile-clock.js, every minute): one query, and the votes whose time is up */
export async function symTick(db, seatsOf, now = Date.now()) {
  const due = await db.collection('regionSymbols').where('end', '<=', now).limit(10).get(), done = [];
  for (const s of due.docs) if (await symSettle(db, s.id, seatsOf, now)) done.push(s.id);
  return done;
}

/* ── what the page shows: the same for every member but for its own seat and vote ── */
function viewOf(reg, R, T, taken, id, uid, now) {
  const v = R.v, here = new Set(T.members.map(m => m.id)), sy = id.exists ? id.get('sy') || null : null;
  const c = v ? symCount(v, here, T.D ? T.D.id : '') : null, mine = v && v.vo && v.vo[uid];
  return { reg, now, seat: here.has(uid), run: !!uid && (T.D && T.D.id === uid || T.stand === uid), D: T.D ? { id: T.D.id, nm: T.D.nm } : null, m: T.members.length,
    sy, ag: Math.max(R.ag, sy && Number(sy.un) || 0), rd: R.rd ? { t: R.rd.t } : null, last: R.last,
    sg: R.sg.filter(x => here.has(x.u)).map(x => ({ u: x.u, nm: x.nm, th: x.th, co: x.co, t: x.t })),
    v: v ? { id: v.id, t0: v.t0, t1: v.t1, u: v.u, nm: v.nm, q: v.q || '', o: v.o, n: c.n, nn: c.nn, k: c.k, mine: here.has(uid) && mine && Number.isInteger(mine.v) ? mine.v : null } : null,
    tk: Object.fromEntries(Object.entries(taken).filter(([r, s]) => r !== reg && set(s)).map(([r, s]) => [r, set(s)])) };
}
async function read(get, db, reg) {
  const [s, all, id] = await Promise.all([get(db.doc(DOC(reg))), get(db.doc(ALL)), get(db.doc(IDENT(reg)))]);
  return { R: recOf(s), taken: all.exists ? all.get('r') || {} : {}, id };
}

/* ctx: regions (is this a region?), eligibility, seatsOf(reg) → {D: {id, nm} | null, stand: the Vice-Delegate standing in,
   or '', members: [{id, nm}]} as the Assembly has them now, mayObserve(who) */
export async function regionSymbols(db, who, d, ctx) {
  const now = Date.now(), staff = who.admin || who.mod;
  if (d.op === 'symState' && typeof d.obs === 'string' && d.obs || d.op === 'symHush' && typeof d.reg === 'string' && d.reg) {
    const reg = d.op === 'symHush' ? d.reg : d.obs;
    if (!ctx.isRegion(reg)) throw new HttpsError('invalid-argument', 'Choose a region.');
    if (d.op === 'symHush') return hush(db, who, reg, staff, ctx);
    await ctx.mayObserve(who);
    await symSettle(db, reg, ctx.seatsOf, now);
    const X = await read(ref => ref.get(), db, reg);
    return viewOf(reg, X.R, await ctx.seatsOf(reg), X.taken, X.id, '', now);
  }
  const reg = String((await db.doc('nations/' + who.uid).get()).get('reg') || '');
  if (!ctx.isRegion(reg)) refuse('nation_required', 'Found a nation first.');
  await symSettle(db, reg, ctx.seatsOf, now);
  const T = await ctx.seatsOf(reg);
  if (d.op === 'symState') { const X = await read(ref => ref.get(), db, reg); return viewOf(reg, X.R, T, X.taken, X.id, who.uid, now); }
  return db.runTransaction(async tx => {
    const e = await ctx.eligibility(tx, who, { linked: false }), X = await read(ref => tx.get(ref), db, reg), { R, taken, id } = X;
    if (e.n.reg !== reg) refuse('moved', 'Your nation has moved to another region. Load the page again.');
    const me = T.members.find(m => m.id === who.uid);
    if (!me) refuse('seat_required', 'Only members with a seat in the Assembly take part.');
    const sy = id.exists ? id.get('sy') || null : null, free = Math.max(R.ag, sy && Number(sy.un) || 0), isD = !!T.D && T.D.id === who.uid, run = isD || T.stand === who.uid;
    const v = R.v && now < R.v.t1 ? R.v : null, out = () => viewOf(reg, R, T, taken, id, who.uid, now);
    const quiet = () => { if (R.v) refuse('voting', 'The vote is open. Suggestions wait until it has closed.'); if (sy && now < Number(sy.un)) refuse('held', `The region’s symbols stay until ${dayWords(sy.un)}. Suggestions open again then.`); };
    const mayRun = () => { if (!run) refuse('delegate_required', 'Only the Delegate, or its Vice-Delegate while it is away, can do that.'); };
    if (d.op === 'symVote') {
      if (!v || d.id !== v.id) refuse('vote_closed', 'This vote has closed. Load the page again.');
      if (!Number.isInteger(d.v) || d.v < -1 || d.v >= v.o.length) throw new HttpsError('invalid-argument', 'Choose one of the suggestions.');
      v.vo = { ...(v.vo || {}), [who.uid]: { v: d.v, t: now } };
    } else if (d.op === 'symSuggest') {
      quiet();
      const why = symSetWhy(d.th, d.co);
      if (why) throw new HttpsError('invalid-argument', why === 'read' ? 'The thing hardly shows on that field. Choose colours further apart.' : why === 'show' ? 'The trim hardly shows on that field. Choose colours further apart.' : 'Choose a thing and two or three different colours.');
      const tb = symTakenBy(taken, reg, d.th, d.co);
      if (tb.th) refuse('taken', `${cap(symThe(d.th))} already stands for ${rcRegIn(tb.th)}. Choose another thing.`);
      if (tb.co) refuse('taken', `${cap(rcRegIn(tb.co))} already has those colours. Change one of them.`);
      if (R.sg.some(x => x.u !== who.uid && x.th === d.th && symKey(x.co) === symKey(d.co))) refuse('twice', 'Another member has already sent in this one.');
      const mine = R.sg.filter(x => x.u === who.uid && x.th !== d.th), rest = R.sg.filter(x => x.u !== who.uid), one = { u: who.uid, nm: line(me.nm, 40), th: d.th, co: d.co.slice(), t: now };
      if (rest.length + mine.length >= SYM.max) refuse('full', 'The list of suggestions is full.');
      if (run && mine.length >= SYM.own) refuse('limit', `You have ${SYM.own} suggestions in already. Take one back first.`);
      R.sg = rest.concat(run ? mine : [], one);
    } else if (d.op === 'symDrop') {
      if (R.v) refuse('voting', 'The vote is open. Suggestions wait until it has closed.');
      R.sg = R.sg.filter(x => !(x.u === who.uid && (typeof d.th !== 'string' || x.th === d.th)));
    } else if (d.op === 'symCall') {
      mayRun(); quiet();
      if (R.rd && now - R.rd.t < SYM.call) refuse('call_cooldown', 'You can ask for suggestions once every three days.');
      const cid = now.toString(36);
      R.rd = { t: now, u: who.uid };
      tx.set(chatRef(db, reg, cid, 'c'), chatLine(symCallText(reg, line(me.nm, 40)), now, { kd: 'call', id: cid, u: who.uid, nm: line(me.nm, 40) }));
    } else if (d.op === 'symOpen') {
      mayRun();
      if (R.v) refuse('voting', 'A vote on the region’s symbols is open already.');
      if (now < free) refuse('held', `The next vote on the region’s symbols can open on ${dayWords(free)}.`);
      const here = new Set(T.members.map(m => m.id)), pk = Array.isArray(d.pk) ? d.pk.slice(0, SYM.picks + 1) : [];
      const o = pk.map(p => R.sg.find(x => p && x.u === p.u && x.th === p.th && here.has(x.u)));
      if (o.length < SYM.min || o.length > SYM.picks || o.some(x => !x)) throw new HttpsError('invalid-argument', `Put ${SYM.min} to ${SYM.picks} suggestions on the ballot.`);
      if (new Set(o.map(x => x.th)).size !== o.length) refuse('same_thing', 'Each suggestion on the ballot needs a thing of its own.');
      const lost = o.find(x => { const b = symTakenBy(taken, reg, x.th, x.co); return b.th || b.co; });
      if (lost) refuse('taken', `Another region has taken ${symThe(lost.th)}, or its colours, since. Choose another suggestion.`);
      if (sy && o.some(x => x.th === sy.th && symKey(x.co) === symKey(sy.co))) refuse('same_set', 'The region has these symbols now. They are on the ballot already.');
      const q = line(d.q, SYM.line);
      if (q && chatFilterWhy(q)) refuse('filter', chatFilterWhy(q) === 'link' ? 'Your sentence may not hold a link.' : 'Choose other words for your sentence.');
      R.v = { id: now.toString(36), t0: now, t1: now + SYM.vote, u: who.uid, nm: line(me.nm, 40), q, o: o.map(x => ({ th: x.th, co: x.co, u: x.u, nm: x.nm })), vo: {} };
      tx.set(chatRef(db, reg, R.v.id, 'o'), chatLine(symOpenText(reg, R.v), now, { kd: 'open', id: R.v.id, t1: R.v.t1, u: who.uid, nm: R.v.nm, q, o: R.v.o.map(x => ({ th: x.th, co: x.co })) }));
      tx.set(db.doc(IDENT(reg)), { sv: { id: R.v.id, t0: now, t1: R.v.t1 }, at: now }, { merge: true });
    } else throw new HttpsError('invalid-argument', 'Unknown action.');
    tx.set(db.doc(DOC(reg)), recPut(R));
    return out();
  });
}

/* a moderator takes the Delegate's sentence off the ballot and out of the chat's card */
async function hush(db, who, reg, staff, ctx) {
  if (!staff) throw new HttpsError('permission-denied', 'Only Edictum moderators can do that.');
  await db.runTransaction(async tx => {
    const s = await tx.get(db.doc(DOC(reg))), R = recOf(s);
    if (!R.v || !R.v.q) return;
    const c = chatRef(db, reg, R.v.id, 'o'), m = await tx.get(c), was = R.v.q;
    R.v.q = '';
    tx.set(db.doc(DOC(reg)), recPut(R));
    if (m.exists) tx.update(c, { 'sy.q': '' });
    tx.create(db.collection('adminAudit').doc(), { actor: who.uid, action: 'symbols_hush', target: R.v.u, name: R.v.nm, region: reg, x: was, reason: 'The Delegate’s sentence taken off the vote on the region’s symbols', outcome: 'completed', at: FieldValue.serverTimestamp() });
  });
  const X = await read(ref => ref.get(), db, reg);
  return viewOf(reg, X.R, await ctx.seatsOf(reg), X.taken, X.id, who.uid, Date.now());
}

/* a deleted account (functions/index.js, forget): its suggestions and its vote go, and its name leaves the ballot, the
   symbols, the last result and the chat's lines. Read first, so a region it had no part in costs a read and no more */
export async function symForget(db, uid, regs) {
  const has = x => !!x && x.u === uid, bare = x => has(x) ? { ...x, u: '', nm: '' } : x;
  await Promise.all(regs.map(async reg => {
    const [doc, ident, lines] = await Promise.all([db.doc(DOC(reg)).get(), db.doc(IDENT(reg)).get(), db.collection('rchat/' + reg + '/chat').where('sy.u', '==', uid).get()]);
    const touched = R => R.sg.some(has) || R.v && (has(R.v) || R.v.vo && R.v.vo[uid] || R.v.o.some(has)) || R.last && (R.last.o || []).some(has);
    if (doc.exists && touched(recOf(doc))) await db.runTransaction(async tx => {
      const R = recOf(await tx.get(db.doc(DOC(reg)))), v = R.v;
      R.sg = R.sg.filter(x => !has(x));
      if (v) { if (v.vo) delete v.vo[uid]; v.o = v.o.map(bare); if (has(v)) Object.assign(v, { u: '', nm: '', q: '' }); }
      if (R.last) R.last.o = (R.last.o || []).map(bare);
      tx.set(db.doc(DOC(reg)), recPut(R));
    });
    if (ident.exists && has(ident.get('sy'))) await db.doc(IDENT(reg)).update({ 'sy.u': '', 'sy.nm': '' });
    /* a call for suggestions names the Delegate in its words, so it goes; a vote's line stays without the name */
    for (const l of lines.docs) await (l.get('sy.kd') === 'call' ? l.ref.delete() : l.ref.update({ 'sy.u': '', 'sy.nm': '', 'sy.q': '' }));
  }));
}

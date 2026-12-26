import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, FieldPath } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';
import { eligibility, refuse, nationJSON, DAY, regionClosed } from './eligibility.js';
import { gifIn, gifShown } from './gifs.js';
import { pushChatMention } from './letters.js';
import { rcSilence, rcFlagOf, rkVer, RC_RANKS } from './regionchat.js';
import { inFr } from './db.js';
import { AL_SECOND_ACTS, AL_TYPES } from './alliance-rules.js';
import DATA from './civic-data.json' with { type: 'json' };
import { FA_LIMITS as L, FA_CATS, FA_TEMPLATES, FA_CQ_OPEN, FA_REACT, FA_FREACT, FA_ACH, faAnnivDue, faPairKey, faSlots,
  faSlotFree, faActive, faWhyNot, faNorm } from './diplomacy-rules.js';

/* ── Diplomatic Relations (docs/diplomatic-relations.md) ──
   Alliances of the same type, in any eligible region, establish permanent relationships: a shared channel, a shared
   forum, joint pinned messages and joint communiques, with a public record on both alliances' pages. Nothing military
   or economic comes with it. Everything is written here, through civic ops fa*, and the admin console's faAdmin.

     faCfg/main            {mode: 'on' | 'staff' | 'off', inc {reg: true}, ex {reg: true}, tst [uid], t, by}: the switch
                           (on with no document: the feature is live; an admin closes it in an emergency, or opens it to
                           staff and testers only), restricted regions let in (inc), open regions left out (ex) and the
                           testers who may use it while it is 'staff'. Read by all.
     faRel/{rid}           the one record of a relationship, shared by both alliances and read by everyone (it is public):
                           {v, al [a, b] (sorted), k (pair key), rg [reg of a, reg of b], reg {aid: region}, ty, st
                           ('active' | 'suspended' | 'ended'), t (established), rq (the alliance that asked), sg {aid:
                           {u, nm, r}} (who signed), n {aid: {nm, tg, col, em}} (each as it was), pc (communiques
                           published), an (the anniversary last marked, in days), pv (the pair's previous relationship),
                           su {t} (suspended since), end, eb (an alliance id, 'admin' or 'system'), why (FA_ENDS), tu}
     faRel/{rid}/priv/s    what only the members of both read: {lc, lf (last line and post), mc, tc, rc (counts), pin
                           [{id, x, a, nm, al, mt, by, bn, bal, at}], cats [{k, n}], cqh [published words, hashed],
                           qx (the request's words), why (a leader's own reason for ending it)}
     faRel/{rid}/chat/{id} the shared channel {a, nm, al, x, t, ro?, fl?, rk?, mn?, gf?, rv?, sys?, cq?}: one copy, read
                           by members of either alliance. A collection called chat, so an account's deletion takes its
                           lines (functions/accounts.js); no exp, so the region chats' time-to-live leaves it alone.
     faRel/{rid}/topics/{tid}            a forum topic {a, nm, al, ro?, ti, x, c, t, u, n, lr?, pin?, lk?, rv?, fw}
     faRel/{rid}/topics/{tid}/replies/{id}  a reply {a, nm, al, ro?, x, t, q?, rv?}. Never called posts, which every
                           player may read (firestore.rules).
     faRel/{rid}/cq/{cid}  a joint communique being drafted {tpl, ti, x, st, al, by, bn, t, u, v, ap {aid: {u, nm, v,
                           t}}, pin, sup?, rj?}: read by members of both
     faCq/{cid}            a published communique, public {rid, al, n, tpl, ti, x, t, sg [{aid, u, nm}], by, sup?, sb?}
                           (faCqHid/{cid} when staff hid it: the server's alone)
     faReq/{q}             a request {f, to, k, ty, fr, tr, by, nm, t, st, x, at?, ab?, abn?, rid?, why?}: server only,
                           read through faReqs by the members of both alliances
     faPair/{k}            the pair's index {q (the open request), qf, r (the relationship in force), h [rids], nd
                           {aid: until} (no new request from aid before)}: server only; every request, answer and ending
                           reads and writes it, so two at once cannot both go through
     faHist/{id}           the public history {al [aid…], rid?, k, t, x?, n {aid: name}}
     faAudit/{id}          the private audit {al, rid?, k, by, bn, r, t, …}: server only, read through faAudit by the
                           representatives and by admins
     faCred/{uid}          what a player did for the achievements {e, x, o, p, c [ids], f {n, d}, dd [days]}: read by
                           that player alone
     faPace/{uid}, faPace/~{aid}  pacing, server only
   An alliance's slots are its own record's dp {region: rid}, read in every transaction that changes them. */

const REAL = new Set(DATA.regions.map(r => r.id));
const line = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const body = (x, max) => typeof x === 'string' ? x.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
const isAid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v);
const isUid = v => typeof v === 'string' && /^[\w-]{1,128}$/.test(v) && !v.startsWith('npc-');
const isDoc = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v);
const nameOf = s => (s && s.exists && line(s.get('name'), 80)) || 'A nation';
const dayOf = t => new Date(t).toISOString().slice(0, 10);
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 24);
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const TY_WORD = { def: 'defence pact', trade: 'trade bloc', culture: 'cultural union', research: 'research accord' };
const seatTy = ty => AL_TYPES.includes(ty) ? ty : 'def';
/* the titles that speak for an alliance in diplomacy: its leader and Diplomatic Officer by type, unless the leader named
   the office (functions/alliances.js keeps the full table) */
const FA_TITLE = { def: ['Marshal', 'Legate'], trade: ['Steward', 'Consul'], culture: ['Patron', 'Emissary'], research: ['Chancellor', 'Attaché'] };
const SECOND = { def: 'Lieutenant Marshal', trade: 'Deputy Steward', culture: 'Vice-Patron', research: 'Vice-Chancellor' };
const ldTitle = A => FA_TITLE[seatTy(A.ty)][0];
const doTitle = A => (A.ot && typeof A.ot.d === 'string' && A.ot.d) || FA_TITLE[seatTy(A.ty)][1];
const roleOf = (A, uid) => !A || !A.mem || !A.mem[uid] ? '' : A.ld === uid ? 'ld' : (A.mem[uid].r || 'm');

/* ── the switch, and which regions take part ── */
async function cfgOf(tx, db) { const s = await (tx ? tx.get(db.doc('faCfg/main')) : db.doc('faCfg/main').get()); return s.exists ? s.data() : {}; }
const modeOf = C => ['on', 'staff', 'off'].includes(C && C.mode) ? C.mode : 'on';
function gateCfg(C, who) {
  if (inFr()) refuse('fa_off', 'Diplomatic relations are not held from the Forbidden Reach.');
  const m = modeOf(C);
  if (m === 'on') return;
  if (m === 'staff' && (who.admin || who.mod || (Array.isArray(C.tst) && C.tst.includes(who.uid)))) return;
  refuse('fa_off', 'The Foreign Office is closed for the moment. Relationships already made are kept.');
}
/* a region takes part when it is one of the game's, open (or let in by an admin) and not left out by an admin */
async function regionsOk(tx, db, C, regs) {
  const want = [...new Set(regs.filter(r => REAL.has(r)))];
  const snaps = want.length ? await tx.getAll(...want.map(r => db.doc('regionStatus/' + r))) : [];
  const open = new Map(want.map((r, i) => [r, !regionClosed(snaps[i], r)]));
  return r => REAL.has(r) && !obj(C.ex)[r] && (open.get(r) || obj(C.inc)[r] === true);
}

/* ── who speaks for an alliance ── */
/* the leader, its Diplomatic Officer, or the Second while it acts for a leader away AL_SECOND_ACTS; for severing, the
   leader or that Second alone. Returns the role ('ld', 'd' or 's') or refuses. */
async function rep(tx, db, A, uid, now, sever = false) {
  const r = roleOf(A, uid);
  if (!r) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  if (r === 'ld') return 'ld';
  if (r === 'd' && !sever) return 'd';
  if (r === 's') {
    const Ls = await tx.get(db.doc('nations/' + A.ld)), at = Ls.exists ? Number(Ls.get('updatedAt')) || 0 : 0;
    if (!Ls.exists || now - at >= AL_SECOND_ACTS) return 's';
  }
  throw new HttpsError('permission-denied', sever ? `Only the ${ldTitle(A)} severs diplomatic relations.`
    : `Only the ${ldTitle(A)} or the ${doTitle(A)} can do that.`);
}
/* the same, without refusing and without the Second (whose absence test needs a read): for the page's own checks */
const repNow = (A, uid) => { const r = roleOf(A, uid); return r === 'ld' || r === 'd'; };
/* who is told of a request or a communique: the leader and the Diplomatic Officer, or the Second when there is none */
function repsOf(A) {
  if (!A || !A.mem) return [];
  const d = Object.entries(A.mem).filter(([id, m]) => m && m.r === 'd').map(([id]) => id);
  const s = d.length ? [] : Object.entries(A.mem).filter(([id, m]) => m && m.r === 's').map(([id]) => id);
  return [...new Set([A.ld, ...d, ...s].filter(isUid))];
}
/* what a relationship keeps of an alliance as it was: its name, code, colour and banner, region and type */
const snapOf = (A) => ({ nm: line(A.name, 40), tg: line(A.tg || '', 4), col: typeof A.col === 'string' ? A.col : '#3A8FD1', em: A.em && typeof A.em === 'object' ? A.em : null, reg: A.reg || '' });
const nmOf = A => line(A && A.name, 40) || 'An alliance';

async function loadAl(tx, db, aid) {
  if (!isAid(aid)) throw new HttpsError('invalid-argument', 'Choose an alliance.');
  const s = await tx.get(db.doc('alliances/' + aid));
  if (!s.exists) refuse('fa_missing', 'That alliance no longer exists.');
  const A = s.data(); A.mem = obj(A.mem); A.dp = { ...faSlots(A) };
  return { aid, ref: s.ref, A };
}
/* the alliance's log (functions/alliances.js logged): the last 40 events, which every member's game shows */
const logged = (A, e, now) => { A.log = [{ t: now, ...e }, ...(Array.isArray(A.log) ? A.log : [])].slice(0, 40); };
/* the bell: mentions/{uid}/m (the game reads k 'fa'), once for each player however many alliances name them */
function tell(tx, db, uids, e, now) {
  for (const u of [...new Set(uids)].filter(isUid)) tx.create(db.collection('mentions/' + u + '/m').doc(), { k: 'fa', ...e, t: now });
}
function audit(tx, db, e, now) { tx.create(db.collection('faAudit').doc(), { ...e, t: now }); }
function hist(tx, db, e, now) { tx.create(db.collection('faHist').doc(), { ...e, t: now }); }
const relRef = (db, rid) => db.doc('faRel/' + rid);
const privRef = (db, rid) => db.doc('faRel/' + rid + '/priv/s');
const pairRef = (db, k) => db.doc('faPair/' + k);

/* the error words, for the reasons faWhyNot gives */
function whyText(code, A, B) {
  const nb = nmOf(B), na = nmOf(A);
  return {
    fa_missing: 'That alliance no longer exists.',
    fa_self: 'An alliance cannot establish diplomatic relations with itself, however well it gets on with itself.',
    fa_type: `Diplomatic relations cannot be established between alliances of different types. ${nb} is a ${TY_WORD[seatTy(B && B.ty)]}. Even diplomacy has paperwork.`,
    fa_inactive_us: `${na} has been quiet too long to open relations. Play a day, and the Foreign Office reopens.`,
    fa_inactive_them: `${nb} has been quiet too long to answer the Foreign Office.`,
    fa_region_us: 'Your region does not take part in diplomatic relations at the moment.',
    fa_region_them: `${nb}’s region does not take part in diplomatic relations at the moment.`,
    fa_slot_us: `Your alliance already maintains diplomatic relations in ${REGION_NM[B && B.reg] || 'that region'}. Your diplomats will have to disappoint somebody.`,
    fa_slot_them: `${nb} already maintains diplomatic relations in ${REGION_NM[A && A.reg] || 'your region'}.`
  }[code] || 'Diplomatic relations cannot be established.';
}
const REGION_NM = Object.fromEntries(DATA.regions.map(r => [r.id, r.name || r.id]));

/* ── requests ── */
async function faReq(db, who, d) {
  const x = body(d.x, L.intro), to = isAid(d.to) ? d.to : '';
  if (!to) throw new HttpsError('invalid-argument', 'Choose an alliance.');
  const out = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { aid, A } = await loadAl(tx, db, d.aid), now = Date.now();
    if (to === aid) refuse('fa_self', whyText('fa_self'));
    const role = await rep(tx, db, A, who.uid, now);
    const { ref: bref, A: B } = await loadAl(tx, db, to);
    const k = faPairKey(aid, to), pref = pairRef(db, k), ps = await tx.get(pref), P = ps.exists ? ps.data() : {};
    const pace = db.doc('faPace/~' + aid), pc = await tx.get(pace);
    const open = P.q ? await tx.get(db.doc('faReq/' + P.q)) : null;
    const ok = await regionsOk(tx, db, C, [A.reg, B.reg]);
    if (P.r) {
      const R = await tx.get(relRef(db, P.r));
      if (R.exists && R.get('st') !== 'ended') refuse('fa_exists', `${nmOf(A)} and ${nmOf(B)} already maintain diplomatic relations.`);
    }
    /* they asked first: asking them is accepting */
    if (open && open.exists && open.get('st') === 'open') {
      if (open.get('f') === aid) refuse('fa_pending', `Your request to ${nmOf(B)} is still waiting for an answer.`);
      return { accept: open.id };
    }
    const nd = obj(P.nd)[aid];
    if (Number(nd) > now) refuse('fa_wait', `${nmOf(B)} declined your last request. You may ask again ${dayOf(nd)}.`);
    const why = faWhyNot(A, aid, B, to, now, ok);
    if (why.length) refuse(why[0], whyText(why[0], A, B));
    /* spam: open requests at once, and requests a day, from one alliance */
    const today = dayOf(now), PC = pc.exists ? pc.data() : {}, sent = PC.d === today ? Number(PC.n) || 0 : 0;
    if (sent >= L.reqDay) refuse('fa_paced', `Your alliance has sent ${L.reqDay} requests today. The Foreign Office reopens its post bag at midnight UTC.`);
    const mine = await tx.get(db.collection('faReq').where('f', '==', aid).where('st', '==', 'open'));
    if (mine.size >= L.reqOpen) refuse('fa_open_max', `Your alliance has ${L.reqOpen} requests waiting already. Cancel one, or wait for an answer.`);
    const qref = db.collection('faReq').doc(), nm = nameOf(e.saved);
    tx.create(qref, { f: aid, to, k, ty: seatTy(A.ty), fr: A.reg, tr: B.reg, by: who.uid, nm, r: role, t: now, st: 'open', ...(x ? { x } : {}) });
    tx.set(pref, { q: qref.id, qf: aid, t: now }, { merge: true });
    tx.set(pace, { d: today, n: sent + 1 });
    audit(tx, db, { al: [aid, to], k: 'req', by: who.uid, bn: nm, r: role, q: qref.id }, now);
    tell(tx, db, repsOf(B), { e: 'req', q: qref.id, aid: to, oa: aid, on: nmOf(A), oreg: A.reg, nm, x: line(x, 160) }, now);
    return { ok: true, q: qref.id };
  });
  if (out.accept) return faAnswer(db, who, { aid: d.aid, q: out.accept, yes: true, crossed: true });
  return out;
}

async function faCancel(db, who, d) {
  const q = isDoc(d.q) ? d.q : '';
  if (!q) throw new HttpsError('invalid-argument', 'Choose a request.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { aid, A } = await loadAl(tx, db, d.aid), now = Date.now();
    const role = await rep(tx, db, A, who.uid, now);
    const qref = db.doc('faReq/' + q), Q = await tx.get(qref);
    if (!Q.exists || Q.get('f') !== aid) refuse('fa_no_request', 'That request is no longer there.');
    if (Q.get('st') !== 'open') return { ok: true, st: Q.get('st') };
    const pref = pairRef(db, Q.get('k')), ps = await tx.get(pref), Bs = await tx.get(db.doc('alliances/' + Q.get('to')));
    tx.update(qref, { st: 'cancelled', at: now, ab: who.uid });
    if (ps.exists && ps.get('q') === q) tx.update(pref, { q: null, qf: null });
    audit(tx, db, { al: [aid, Q.get('to')], k: 'cancel', by: who.uid, bn: nameOf(e.saved), r: role, q }, now);
    if (Bs.exists) tell(tx, db, repsOf(Bs.data()), { e: 'cancel', q, aid: Q.get('to'), oa: aid, on: nmOf(A), nm: nameOf(e.saved) }, now);
    return { ok: true };
  });
}

/* the answer to a request: no declines it (the same alliance may not ask again for FA_LIMITS.reqAgain); yes checks both
   alliances and both slots again, and establishes the relationship in the same transaction */
async function faAnswer(db, who, d) {
  const q = isDoc(d.q) ? d.q : '';
  if (!q) throw new HttpsError('invalid-argument', 'Choose a request.');
  let conflict = null;
  try {
    return await db.runTransaction(async tx => {
      conflict = null;
      const e = await eligibility(tx, who, { linked: false });
      const C = await cfgOf(tx, db); gateCfg(C, who);
      const { aid, ref, A } = await loadAl(tx, db, d.aid), now = Date.now();
      const role = await rep(tx, db, A, who.uid, now);
      const qref = db.doc('faReq/' + q), Qs = await tx.get(qref);
      if (!Qs.exists || Qs.get('to') !== aid) refuse('fa_no_request', 'That request is no longer there.');
      const Q = Qs.data();
      /* a retried acceptance finds its own work done */
      if (Q.st === 'accepted' && d.yes) return { ok: true, rid: Q.rid, again: true };
      if (Q.st !== 'open') refuse('fa_no_request', 'That request has already been answered or withdrawn.');
      const bs = await tx.get(db.doc('alliances/' + Q.f)), pref = pairRef(db, Q.k), ps = await tx.get(pref), P = ps.exists ? ps.data() : {};
      const me = nameOf(e.saved);
      if (!d.yes) {
        tx.update(qref, { st: 'declined', at: now, ab: who.uid });
        tx.set(pref, { q: null, qf: null, nd: { ...obj(P.nd), [Q.f]: now + L.reqAgain } }, { merge: true });
        audit(tx, db, { al: [aid, Q.f], k: 'decline', by: who.uid, bn: me, r: role, q }, now);
        if (bs.exists) tell(tx, db, repsOf(bs.data()), { e: 'declined', q, aid: Q.f, oa: aid, on: nmOf(A), nm: me }, now);
        return { ok: true, declined: true };
      }
      if (!bs.exists) { tx.update(qref, { st: 'void', at: now, why: 'gone' }); tx.set(pref, { q: null, qf: null }, { merge: true }); return { ok: false, why: 'gone' }; }
      const B = bs.data(); B.mem = obj(B.mem); B.dp = { ...faSlots(B) };
      const old = P.r ? await tx.get(relRef(db, P.r)) : null;
      if (old && old.exists && old.get('st') !== 'ended') refuse('fa_exists', `${nmOf(A)} and ${nmOf(B)} already maintain diplomatic relations.`);
      const ok = await regionsOk(tx, db, C, [A.reg, B.reg]);
      /* one player who speaks for both alliances (a member of both while a type change settles) does not sign twice */
      if (Q.by === who.uid) refuse('fa_same_signer', 'The same diplomat cannot sign for both alliances. Ask another representative to accept.');
      /* checked as the asking alliance sees it, and told as the answering one does */
      const why = faWhyNot(B, Q.f, A, aid, now, ok), flip = c => c.endsWith('_us') ? c.slice(0, -3) + '_them' : c.endsWith('_them') ? c.slice(0, -5) + '_us' : c;
      if (why.length) {
        /* a slot taken since the request was sent: the request stands, and the asking alliance is told why it waits */
        if (why[0] === 'fa_slot_us' || why[0] === 'fa_slot_them') conflict = { B, A, aid, f: Q.f, nm: me, slot: why[0] === 'fa_slot_us' ? A.reg : B.reg };
        refuse(flip(why[0]), whyText(flip(why[0]), A, B));
      }
      /* the relationship: one record, both slots, the pair's index, the channel's private half and the history */
      const rref = db.collection('faRel').doc(), rid = rref.id, al = [aid, Q.f].sort();
      const AB = { [aid]: A, [Q.f]: B };
      const sg = { [Q.f]: { u: Q.by, nm: line(Q.nm, 80), r: Q.r || 'ld' }, [aid]: { u: who.uid, nm: me, r: role } };
      tx.create(rref, { v: 1, al, k: Q.k, rg: al.map(x => AB[x].reg), reg: { [aid]: A.reg, [Q.f]: B.reg }, ty: seatTy(A.ty), st: 'active', t: now, rq: Q.f, sg,
        n: { [aid]: snapOf(A), [Q.f]: snapOf(B) }, pc: 0, an: 0, tu: now, ...(Array.isArray(P.h) && P.h.length ? { pv: P.h[P.h.length - 1] } : {}) });
      tx.set(privRef(db, rid), { lc: 0, lf: 0, mc: 0, tc: 0, rc: 0, pin: [], cats: FA_CATS.map(([k, n]) => ({ k, n })), cqh: [], ...(Q.x ? { qx: Q.x } : {}) });
      A.dp[B.reg] = rid; B.dp[A.reg] = rid;
      logged(A, { k: 'faon', a: who.uid, b: nmOf(B), x: rid }, now); logged(B, { k: 'faon', a: who.uid, b: nmOf(A), x: rid }, now);
      tx.update(ref, { dp: A.dp, log: A.log }); tx.update(bs.ref, { dp: B.dp, log: B.log });
      tx.set(pref, { q: null, qf: null, r: rid, h: [...(Array.isArray(P.h) ? P.h : []), rid].slice(-20) }, { merge: true });
      tx.update(qref, { st: 'accepted', at: now, ab: who.uid, abn: me, rid });
      tx.create(rref.collection('chat').doc(), { a: who.uid, nm: me, al: aid, x: `${nmOf(B)} and ${nmOf(A)} have formally established diplomatic relations.`, t: now, sys: 'on' });
      hist(tx, db, { al, rid, k: 'on', n: { [aid]: nmOf(A), [Q.f]: nmOf(B) } }, now);
      audit(tx, db, { al, rid, k: 'accept', by: who.uid, bn: me, r: role, q }, now);
      tell(tx, db, repsOf(B), { e: 'accepted', q, rid, aid: Q.f, oa: aid, on: nmOf(A), nm: me }, now);
      /* the achievements: the two who signed (functions/diplomacy-rules.js FA_ACH), each pair once */
      const cross = A.reg !== B.reg;
      for (const [x, S] of Object.entries(sg)) {
        const add = { e: FieldValue.arrayUnion(Q.k), ...(cross ? { x: FieldValue.arrayUnion(Q.k) } : {}), ...(S.r === 'd' ? { o: FieldValue.arrayUnion(Q.k) } : {}), t: now };
        if (isUid(S.u)) tx.set(db.doc('faCred/' + S.u), add, { merge: true });
      }
      return { ok: true, rid };
    });
  } catch (err) {
    /* a slot conflict is told to the requesting alliance's representatives, outside the refused transaction */
    if (conflict) {
      const now = Date.now(), b = db.batch();
      for (const u of repsOf(conflict.B)) b.create(db.collection('mentions/' + u + '/m').doc(), { k: 'fa', e: 'slot', q, aid: conflict.f, oa: conflict.aid, on: nmOf(conflict.A), reg: conflict.slot, nm: conflict.nm, t: now });
      await b.commit().catch(() => 0);
    }
    throw err;
  }
}

/* the open requests an alliance sent and received, with their words, and the last answered ones: for its members */
async function faReqs(db, who, d) {
  const C = await cfgOf(null, db); gateCfg(C, who);
  const aid = isAid(d.aid) ? d.aid : '';
  const s = aid ? await db.doc('alliances/' + aid).get() : null;
  if (!s || !s.exists) refuse('fa_missing', 'That alliance no longer exists.');
  if (!obj(s.get('mem'))[who.uid] && !who.admin) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  const [inq, outq] = await Promise.all([db.collection('faReq').where('to', '==', aid).orderBy('t', 'desc').limit(30).get(), db.collection('faReq').where('f', '==', aid).orderBy('t', 'desc').limit(30).get()]);
  const other = new Set(), rows = [];
  for (const [dir, qs] of [['in', inq], ['out', outq]]) for (const q of qs.docs) { const v = q.data(); other.add(dir === 'in' ? v.f : v.to); rows.push({ id: q.id, dir, ...v }); }
  const ids = [...other].filter(isAid), al = ids.length ? await db.getAll(...ids.map(x => db.doc('alliances/' + x))) : [];
  const pub = new Map(al.map(a => [a.id, a.exists ? { id: a.id, nm: nmOf(a.data()), tg: a.get('tg') || '', col: a.get('col') || '', em: a.get('em') || null, reg: a.get('reg') || '', ty: seatTy(a.get('ty')), m: Object.keys(obj(a.get('mem'))).length, ld: a.get('ld') || '' } : null]));
  /* the leaders' and officers' names, from their summaries */
  const people = new Set();
  for (const a of al) if (a.exists) { people.add(a.get('ld')); for (const [u, m] of Object.entries(obj(a.get('mem')))) if (m && m.r === 'd') { people.add(u); const P = pub.get(a.id); if (P) P.dpo = u; } }
  const pl = [...people].filter(isUid), ns = pl.length ? await db.getAll(...pl.map(u => db.doc('summaries/' + u))) : [], nm = new Map(ns.map(s2 => [s2.id, nameOf(s2)]));
  for (const P of pub.values()) if (P) { P.ldn = nm.get(P.ld) || ''; if (P.dpo) P.dpon = nm.get(P.dpo) || ''; }
  const now = Date.now();
  return { list: rows.filter(r => r.st === 'open' || now - (Number(r.at) || r.t) < 30 * DAY).map(r => ({ id: r.id, dir: r.dir, st: r.st, t: r.t, at: r.at || 0, x: r.x || '', nm: r.nm || '', by: r.by, abn: r.abn || '', rid: r.rid || '', o: pub.get(r.dir === 'in' ? r.f : r.to) || { id: r.dir === 'in' ? r.f : r.to, gone: true } })) };
}

/* ── ending a relationship: everything read first (endRead), then written (endWrite). own: an alliance whose record
   the caller writes itself (a type change), changed here in memory only ── */
async function endRead(tx, db, rid, own) {
  const rref = relRef(db, rid), rs = await tx.get(rref);
  if (!rs.exists) return null;
  const R = rs.data(), al = Array.isArray(R.al) ? R.al : [];
  const docs = await Promise.all(al.map(a => own && own.aid === a ? null : tx.get(db.doc('alliances/' + a))));
  const As = al.map((a, i) => own && own.aid === a ? { aid: a, ref: own.ref, A: own.A, own: true } : docs[i].exists ? { aid: a, ref: docs[i].ref, A: { ...docs[i].data(), dp: { ...faSlots(docs[i].data()) } } } : { aid: a, gone: true });
  const ps = await tx.get(pairRef(db, R.k)), drafts = await tx.get(rref.collection('cq').where('st', 'in', FA_CQ_OPEN));
  return { rid, rref, R, As, ps, drafts };
}
function endWrite(tx, db, X, { why, eb, by = '', bn = '', text = '', now }) {
  const { rid, rref, R, As, ps, drafts } = X;
  if (R.st === 'ended') return false;
  tx.update(rref, { st: 'ended', end: now, eb, why, tu: now, su: FieldValue.delete() });
  const nm = a => { const o = As.find(x => x.aid === a); return o && o.A ? nmOf(o.A) : (obj(R.n)[a] || {}).nm || 'An alliance'; };
  for (const o of As) {
    if (o.gone) continue;
    const other = As.find(x => x.aid !== o.aid), reg = obj(R.reg)[other ? other.aid : ''] || '';
    if (o.A.dp[reg] === rid) delete o.A.dp[reg];
    logged(o.A, { k: 'faoff', a: by, b: other ? nm(other.aid) : '', x: rid, y: why }, now);
    if (!o.own) tx.update(o.ref, { dp: o.A.dp, log: o.A.log });
  }
  if (ps.exists && ps.get('r') === rid) tx.update(ps.ref, { r: null });
  for (const c of drafts.docs) tx.update(c.ref, { st: 'archived', u: now });
  tx.set(privRef(db, rid), { ...(text ? { why: text } : {}), end: now }, { merge: true });
  tx.create(rref.collection('chat').doc(), { a: by || 'system', nm: bn || 'The Foreign Office', al: eb, x: why === 'type' ? 'Diplomatic relations have formally ended: alliance type incompatibility.' : 'Diplomatic relations have formally ended. The archives remain open to the members of both alliances.', t: now, sys: 'off' });
  hist(tx, db, { al: R.al, rid, k: 'off', x: why, n: Object.fromEntries(R.al.map(a => [a, nm(a)])) }, now);
  audit(tx, db, { al: R.al, rid, k: 'end', by, bn, x: why }, now);
  return true;
}
/* a leader severs (the other alliance is not asked): leader, or the Second acting for a leader away */
async function faSever(db, who, d) {
  const rid = isDoc(d.rid) ? d.rid : '', text = body(d.why, L.reason);
  if (!rid) throw new HttpsError('invalid-argument', 'Choose a relationship.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { aid, ref, A } = await loadAl(tx, db, d.aid), now = Date.now();
    await rep(tx, db, A, who.uid, now, true);
    const X = await endRead(tx, db, rid, { aid, ref, A });
    if (!X || !X.R.al.includes(aid)) refuse('fa_no_rel', 'That relationship is not your alliance’s.');
    if (X.R.st === 'ended') return { ok: true, again: true };
    endWrite(tx, db, X, { why: 'severed', eb: aid, by: who.uid, bn: nameOf(e.saved), text, now });
    tx.update(ref, { dp: A.dp, log: A.log });
    return { ok: true };
  });
}

/* ── alliance lifecycle (called from functions/alliances.js) ── */
/* a type change about to happen: everything it ends, read before the caller writes (relationships and open requests) */
export async function faTypeRead(tx, db, aid, ref, A) {
  A.dp = { ...faSlots(A) };
  const rids = [...new Set(Object.values(faSlots(A)).filter(isDoc))];
  const own = { aid, ref, A };
  const rels = [];
  for (const rid of rids) { const X = await endRead(tx, db, rid, own); if (X) rels.push(X); }
  const [qf, qt] = await Promise.all([tx.get(db.collection('faReq').where('f', '==', aid).where('st', '==', 'open')), tx.get(db.collection('faReq').where('to', '==', aid).where('st', '==', 'open'))]);
  const reqs = [...qf.docs, ...qt.docs];
  const pairs = reqs.length ? await tx.getAll(...reqs.map(q => pairRef(db, q.get('k')))) : [];
  return { aid, rels, reqs, pairs };
}
/* the type changed to ty: relationships with alliances of another type end ('type'), and open requests between them
   are void. A.dp and A.log are changed in memory; the caller writes A's record, with dp. */
export function faTypeApply(tx, db, P, A, ty, now) {
  if (!P) return 0;
  let n = 0;
  for (const X of P.rels) {
    if (X.R.st === 'ended') continue;
    const other = X.As.find(o => o.aid !== P.aid);
    const oty = other && other.A ? seatTy(other.A.ty) : '';
    if (oty === seatTy(ty)) continue;
    endWrite(tx, db, X, { why: 'type', eb: 'system', text: 'Alliance type incompatibility.', now }); n++;
  }
  P.reqs.forEach((q, i) => {
    if (seatTy(q.get('ty')) === seatTy(ty)) return;
    tx.update(q.ref, { st: 'void', at: now, why: 'type' });
    if (P.pairs[i] && P.pairs[i].exists && P.pairs[i].get('q') === q.id) tx.update(P.pairs[i].ref, { q: null, qf: null });
  });
  return n;
}
/* what a type change would end, for the warning before it is proposed or decided (the game's charter shows it) */
async function faTypeWarn(db, who, d) {
  const ty = AL_TYPES.includes(d.ty) ? d.ty : '';
  const s = isAid(d.aid) ? await db.doc('alliances/' + d.aid).get() : null;
  if (!s || !s.exists || !ty) return { rels: [], reqs: 0 };
  if (!obj(s.get('mem'))[who.uid]) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  const rids = [...new Set(Object.values(faSlots(s.data())).filter(isDoc))];
  const rs = rids.length ? await db.getAll(...rids.map(r => relRef(db, r))) : [];
  const out = [];
  for (const r of rs) if (r.exists && r.get('st') !== 'ended' && seatTy(r.get('ty')) !== ty) { const o = (r.get('al') || []).find(x => x !== d.aid); out.push({ rid: r.id, nm: (obj(r.get('n'))[o] || {}).nm || 'An alliance', reg: obj(r.get('reg'))[o] || '' }); }
  const [a, b] = await Promise.all([db.collection('faReq').where('f', '==', d.aid).where('st', '==', 'open').get(), db.collection('faReq').where('to', '==', d.aid).where('st', '==', 'open').get()]);
  return { rels: out, reqs: [...a.docs, ...b.docs].filter(q => q.get('ty') !== ty).length };
}
/* an alliance dissolved (its last member left, it disbanded, the tally found it empty, or a merger took it): each of its
   relationships ends and its open requests are void, outside the transaction that deleted it. Safe to repeat. */
export async function faGone(db, aid, why = 'disband') {
  if (!isAid(aid)) return;
  try {
    const rels = await db.collection('faRel').where('al', 'array-contains', aid).get();
    for (const r of rels.docs) {
      if (r.get('st') === 'ended') continue;
      await db.runTransaction(async tx => { const X = await endRead(tx, db, r.id); if (X) endWrite(tx, db, X, { why, eb: 'system', now: Date.now() }); });
    }
    const [a, b] = await Promise.all([db.collection('faReq').where('f', '==', aid).where('st', '==', 'open').get(), db.collection('faReq').where('to', '==', aid).where('st', '==', 'open').get()]);
    for (const q of [...a.docs, ...b.docs]) await db.runTransaction(async tx => {
      const s = await tx.get(q.ref), p = await tx.get(pairRef(db, q.get('k')));
      if (!s.exists || s.get('st') !== 'open') return;
      tx.update(q.ref, { st: 'void', at: Date.now(), why: 'gone' });
      if (p.exists && p.get('q') === q.id) tx.update(p.ref, { q: null, qf: null });
    });
  } catch (e) { console.warn('faGone', aid, e && e.message); }
}
/* a Diplomatic Officer appointed: a line in the alliance's public diplomatic history */
export function faOfficer(tx, db, aid, A, nm, now) {
  hist(tx, db, { al: [aid], k: 'officer', x: line(nm, 80), n: { [aid]: nmOf(A) } }, now);
}

/* ── the shared channel ── */
/* the relationship, its two alliances and the caller's place in them: a member of either (both, for a player who belongs
   to both: its first) */
async function inRel(tx, db, rid, uid, { write = false } = {}) {
  if (!isDoc(rid)) throw new HttpsError('invalid-argument', 'Choose a relationship.');
  const rs = await tx.get(relRef(db, rid));
  if (!rs.exists) refuse('fa_no_rel', 'That relationship no longer exists.');
  const R = rs.data(), al = Array.isArray(R.al) ? R.al : [];
  const ds = await tx.getAll(...al.map(a => db.doc('alliances/' + a)));
  const As = ds.map(s => s.exists ? { aid: s.id, A: { ...s.data(), mem: obj(s.get('mem')) } } : { aid: s.id, A: null });
  const mine = As.find(o => o.A && o.A.mem[uid]);
  if (!mine) throw new HttpsError('permission-denied', 'Only the members of both alliances take part in their diplomatic relations.');
  if (write) {
    if (R.st === 'ended') refuse('fa_ended', 'These diplomatic relations have ended. The archives are read-only.');
    if (R.st === 'suspended') refuse('fa_suspended', 'The Edictum team has suspended these diplomatic relations for the moment.');
  }
  return { rref: rs.ref, R, As, mine };
}
const roMark = (A, uid) => { const r = roleOf(A, uid); return r === 'ld' ? 'ld' : r === 'd' ? 'd' : ''; };
/* pacing: the times of a player's lines (k 'c') or posts (k 'f') in the last hour */
function paced(ps, k, gap, hour, now) {
  const p = (ps.exists && Array.isArray(ps.get(k)) ? ps.get(k) : []).filter(t => typeof t === 'number' && t <= now && now - t < 3600000);
  const wait = Math.max(p.length ? Math.max(...p) + gap - now : 0, p.length >= hour ? Math.min(...p.slice(-hour)) + 3600000 - now : 0);
  if (wait > 0) throw new HttpsError('failed-precondition', `Slow down a little. You can write again in ${Math.ceil(wait / 1000)} seconds.`, { code: 'fa_paced', wait });
  return p.concat(now).slice(-hour);
}
function silenced(ms, now) {
  const sil = rcSilence(ms.exists ? ms.data() : null, now);
  if (sil) throw new HttpsError('failed-precondition', 'A moderator has silenced you' + (sil.perm ? '' : ' until ' + new Date(sil.until).toISOString().slice(0, 16).replace('T', ' ') + ' UTC') + (sil.why ? ': ' + sil.why : '.'), { code: 'rc_silenced', until: sil.until, perm: sil.perm });
}
/* the participant's day, for the analytics and the achievements: written only on a new day */
function credDay(tx, db, uid, cs, now, extra) {
  const dd = cs.exists && Array.isArray(cs.get('dd')) ? cs.get('dd') : [], today = dayOf(now);
  if (!dd.includes(today) || extra) tx.set(db.doc('faCred/' + uid), { dd: dd.includes(today) ? dd : [...dd, today].slice(-40), t: now, ...(extra || {}) }, { merge: true });
}
/* @mentions: members of either alliance, named after an @ in the words, who have not blocked the writer */
async function mentionsOf(tx, db, d, x, As, uid) {
  const asked = [...new Set(Array.isArray(d.mn) ? d.mn.filter(u => isUid(u) && u !== uid && As.some(o => o.A && o.A.mem[u])) : [])].slice(0, 5);
  const got = asked.length ? await tx.getAll(...asked.flatMap(u => [db.doc('nations/' + u), db.doc('lblock/' + u + '~' + uid)])) : [];
  const mn = {}, low = x.toLowerCase();
  asked.forEach((u, i) => {
    const n = got[2 * i], nm = n.exists ? line(n.get('name'), 80) : '';
    if (!nm || got[2 * i + 1].exists) return;
    const at = '@' + nm.toLowerCase(); let j = low.indexOf(at);
    while (j >= 0) { const nx = low.charAt(j + at.length); if (!nx || !/[\p{L}\p{N}]/u.test(nx)) { mn[u] = nm; break; } j = low.indexOf(at, j + 1); }
  });
  return mn;
}
async function faPost(db, who, d) {
  const x = body(d.x, L.chat), gf = d.gf != null ? gifIn(d.gf) : null;
  if (!x && !gf) throw new HttpsError('invalid-argument', 'Write something first.');
  let tell2 = [];
  const out = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, As, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const [ps, ms, cs] = await tx.getAll(db.doc('faPace/' + who.uid), db.doc('rcMute/' + who.uid), db.doc('faCred/' + who.uid));
    const now = Date.now();
    silenced(ms, now);
    if (gf) await gifShown(tx, db, who.uid, gf);
    const mn = await mentionsOf(tx, db, d, x, As, who.uid);
    const p = paced(ps, 'c', L.chatGap, L.chatHour, now);
    const ref = rref.collection('chat').doc(), me = nameOf(e.saved), fl = rcFlagOf(e.n), rk = Number.isInteger(d.rk) && d.rk >= 0 && d.rk <= RC_RANKS ? d.rk : null, ro = roMark(mine.A, who.uid);
    tx.set(db.doc('faPace/' + who.uid), { c: p }, { merge: true });
    tx.create(ref, { a: who.uid, nm: me, al: mine.aid, x, t: now, ...(ro ? { ro } : {}), ...(fl ? { fl } : {}), ...(rk != null ? { rk, ...rkVer(d) } : {}), ...(Object.keys(mn).length ? { mn } : {}), ...(gf ? { gf } : {}) });
    tx.set(privRef(db, rref.id), { lc: now, mc: FieldValue.increment(1) }, { merge: true });
    credDay(tx, db, who.uid, cs, now);
    for (const u of Object.keys(mn)) tx.create(db.collection('mentions/' + u + '/m').doc(), { k: 'faChat', by: who.uid, nm: me, rid: rref.id, rc: ref.id, x: line(x, 160) || 'A GIF', t: now });
    tell2 = Object.keys(mn).map(u => ({ u, me }));
    return { ok: true, id: ref.id };
  });
  await Promise.all(tell2.map(t => pushChatMention(db, t.u, who.uid, t.me, false, 'fa/' + d.rid).catch(() => 0)));
  return out;
}
async function faReact(db, who, d) {
  const id = isDoc(d.id) ? d.id : '';
  if (!id || !FA_REACT.includes(d.k)) throw new HttpsError('invalid-argument', 'Choose a line and a reaction.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const ref = rref.collection('chat').doc(id), s = await tx.get(ref);
    if (!s.exists) refuse('fa_gone', 'That line is no longer in the channel.');
    const rv = obj(s.get('rv')), had = rv[who.uid] || '', pick = had === d.k ? '' : d.k;
    if (pick && !had && Object.keys(rv).length >= 300) refuse('fa_full', 'This line has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    const own = db.doc('alReactions/' + who.uid + '/items/' + id);
    if (pick) tx.set(own, { rid: rref.id }); else tx.delete(own);
    return { ok: true, k: pick };
  });
}
/* deleting a line: its writer, a representative of either alliance (in their shared channel only), or staff */
async function faDel(db, who, d) {
  const id = isDoc(d.id) ? d.id : '';
  if (!id || !isDoc(d.rid)) throw new HttpsError('invalid-argument', 'Choose a message.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const staff = who.admin || who.mod;
    let rref, R, As, mine;
    if (staff) { const rs = await tx.get(relRef(db, d.rid)); if (!rs.exists) return { ok: true }; rref = rs.ref; R = rs.data(); }
    else ({ rref, R, As, mine } = await inRel(tx, db, d.rid, who.uid));
    const ref = rref.collection('chat').doc(id), s = await tx.get(ref), ps = await tx.get(privRef(db, rref.id)), now = Date.now();
    if (!s.exists) return { ok: true };
    let role = '';
    if (!staff && s.get('a') !== who.uid) {
      if (R.st === 'ended') refuse('fa_ended', 'These diplomatic relations have ended. The archives are read-only.');
      role = await rep(tx, db, mine.A, who.uid, now);
    }
    tx.delete(ref);
    const pin = ps.exists && Array.isArray(ps.get('pin')) ? ps.get('pin') : [];
    if (pin.some(p => p && p.id === id)) tx.set(ps.ref, { pin: pin.filter(p => p && p.id !== id) }, { merge: true });
    if (staff || role) audit(tx, db, { al: R.al, rid: rref.id, k: staff ? 'staffdel' : 'del', by: who.uid, bn: nameOf(e.saved), r: staff ? 'staff' : role, id, x: line(s.get('x'), 300), wa: s.get('a') || '' }, now);
    return { ok: true };
  });
}
/* joint pinned messages: a representative of either alliance pins a line (its words kept as they were) or unpins one */
async function faPin(db, who, d) {
  const id = isDoc(d.id) ? d.id : '';
  if (!id) throw new HttpsError('invalid-argument', 'Choose a message.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const now = Date.now(), role = await rep(tx, db, mine.A, who.uid, now);
    const ps = await tx.get(privRef(db, rref.id)), pin = (ps.exists && Array.isArray(ps.get('pin')) ? ps.get('pin') : []).filter(p => p && p.id !== id);
    const me = nameOf(e.saved);
    if (d.on) {
      const s = await tx.get(rref.collection('chat').doc(id));
      if (!s.exists) refuse('fa_gone', 'That line is no longer in the channel.');
      if (pin.length >= L.pins) refuse('fa_pins', `At most ${L.pins} messages are pinned. Unpin one first.`);
      pin.unshift({ id, x: line(s.get('x'), 400) || (s.get('gf') ? 'A GIF' : ''), a: s.get('a') || '', nm: line(s.get('nm'), 80), al: s.get('al') || '', mt: Number(s.get('t')) || 0, by: who.uid, bn: me, bal: mine.aid, at: now });
    }
    tx.set(ps.ref, { pin }, { merge: true });
    audit(tx, db, { al: R.al, rid: rref.id, k: d.on ? 'pin' : 'unpin', by: who.uid, bn: me, r: role, id }, now);
    return { ok: true, pin };
  });
}

/* ── the shared forum ── */
const catsOf = ps => ps && ps.exists && Array.isArray(ps.get('cats')) ? ps.get('cats').filter(x => x && typeof x.k === 'string') : FA_CATS.map(([k, n]) => ({ k, n }));
function catOk(ps, c) { return catsOf(ps).some(x => x.k === c); }
async function faTopic(db, who, d) {
  const ti = line(d.ti, L.topicTitle), x = body(d.x, L.topic), c = typeof d.c === 'string' ? d.c : 'gen';
  if (ti.length < 3) throw new HttpsError('invalid-argument', 'Give the topic a title of at least three characters.');
  if (!x) throw new HttpsError('invalid-argument', 'Write something first.');
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, As, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const [ps, ms, cs, pv] = await tx.getAll(db.doc('faPace/' + who.uid), db.doc('rcMute/' + who.uid), db.doc('faCred/' + who.uid), privRef(db, rref.id));
    const now = Date.now();
    silenced(ms, now);
    if (!catOk(pv, c)) throw new HttpsError('invalid-argument', 'Choose a category.');
    const p = paced(ps, 'f', L.forumGap, L.forumHour, now), me = nameOf(e.saved), ro = roMark(mine.A, who.uid);
    const ref = rref.collection('topics').doc();
    tx.set(db.doc('faPace/' + who.uid), { f: p }, { merge: true });
    tx.create(ref, { a: who.uid, nm: me, al: mine.aid, ...(ro ? { ro } : {}), ti, x, c, t: now, u: now, n: 0, fw: { [who.uid]: 1 } });
    tx.set(pv.ref, { lf: now, tc: FieldValue.increment(1) }, { merge: true });
    credDay(tx, db, who.uid, cs, now, penCredit(cs, x, now));
    return { ok: true, tid: ref.id };
  });
}
/* the Pen is Mightier: a post of FA_ACH.penChars characters or more counts, on its day (not the same words twice) */
function penCredit(cs, x, now) {
  if (faNorm(x).length < FA_ACH.penChars) return null;
  const f = cs.exists ? obj(cs.get('f')) : {}, h = hash(faNorm(x)), today = dayOf(now);
  if (f.h === h) return null;
  const days = Array.isArray(f.d) ? f.d : [];
  return { f: { n: (Number(f.n) || 0) + 1, d: days.includes(today) ? days : [...days, today].slice(-10), h } };
}
async function faReply(db, who, d) {
  const x = body(d.x, L.reply), tid = isDoc(d.tid) ? d.tid : '', q = isDoc(d.q) ? d.q : '';
  if (!tid) throw new HttpsError('invalid-argument', 'Choose a topic.');
  if (!x) throw new HttpsError('invalid-argument', 'Write something first.');
  let follow = [];
  const out = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, As, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const tref = rref.collection('topics').doc(tid);
    const [ts, ps, ms, cs, pv] = await tx.getAll(tref, db.doc('faPace/' + who.uid), db.doc('rcMute/' + who.uid), db.doc('faCred/' + who.uid), privRef(db, rref.id));
    const now = Date.now();
    if (!ts.exists) refuse('fa_gone', 'That topic is no longer on the board.');
    silenced(ms, now);
    if (ts.get('lk') && !repNow(mine.A, who.uid)) refuse('fa_locked', 'This topic is locked.');
    if (q && !(await tx.get(tref.collection('replies').doc(q))).exists) refuse('fa_gone', 'The post you quote is no longer there.');
    const mn = await mentionsOf(tx, db, d, x, As, who.uid);
    const p = paced(ps, 'f', L.forumGap, L.forumHour, now), me = nameOf(e.saved), ro = roMark(mine.A, who.uid);
    const ref = tref.collection('replies').doc(), fw = obj(ts.get('fw'));
    tx.set(db.doc('faPace/' + who.uid), { f: p }, { merge: true });
    tx.create(ref, { a: who.uid, nm: me, al: mine.aid, ...(ro ? { ro } : {}), x, t: now, ...(q ? { q } : {}) });
    /* the replier follows the topic, unless they muted it */
    const fw2 = { ...fw }; if (fw2[who.uid] !== 0 && Object.keys(fw2).length < L.follow) fw2[who.uid] = 1;
    tx.update(tref, { n: FieldValue.increment(1), u: now, lr: { a: who.uid, nm: me, t: now }, fw: fw2 });
    tx.set(pv.ref, { lf: now, rc: FieldValue.increment(1) }, { merge: true });
    credDay(tx, db, who.uid, cs, now, penCredit(cs, x, now));
    /* followers: one notice a topic, its count raised by each reply; mentions: their own */
    const members = u => As.some(o => o.A && o.A.mem[u]);
    follow = Object.entries(fw2).filter(([u, v]) => v === 1 && u !== who.uid && members(u) && !mn[u]).map(([u]) => u);
    for (const u of follow) tx.set(db.doc('mentions/' + u + '/m/fat_' + tid), { k: 'faTopic', rid: rref.id, tid, ti: line(ts.get('ti'), 100), nm: me, n: FieldValue.increment(1), t: now }, { merge: true });
    for (const u of Object.keys(mn)) tx.create(db.collection('mentions/' + u + '/m').doc(), { k: 'faForum', by: who.uid, nm: me, rid: rref.id, tid, ti: line(ts.get('ti'), 100), x: line(x, 160), t: now });
    return { ok: true, id: ref.id };
  });
  return out;
}
/* following a topic, or muting it (on false) */
async function faFollow(db, who, d) {
  const tid = isDoc(d.tid) ? d.tid : '';
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const { rref } = await inRel(tx, db, d.rid, who.uid);
    const tref = rref.collection('topics').doc(tid), ts = await tx.get(tref);
    if (!ts.exists) refuse('fa_gone', 'That topic is no longer on the board.');
    const fw = obj(ts.get('fw'));
    if (d.on && !(who.uid in fw) && Object.keys(fw).length >= L.follow) refuse('fa_full', 'This topic has all the followers it can hold.');
    tx.update(tref, new FieldPath('fw', who.uid), d.on ? 1 : 0);
    return { ok: true };
  });
}
async function faFReact(db, who, d) {
  const tid = isDoc(d.tid) ? d.tid : '', id = d.id ? (isDoc(d.id) ? d.id : null) : '';
  if (!tid || id === null || !FA_FREACT.includes(d.k)) throw new HttpsError('invalid-argument', 'Choose a post and a reaction.');
  return db.runTransaction(async tx => {
    await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const ref = id ? rref.collection('topics').doc(tid).collection('replies').doc(id) : rref.collection('topics').doc(tid), s = await tx.get(ref);
    if (!s.exists) refuse('fa_gone', 'That post is no longer there.');
    const rv = obj(s.get('rv')), pick = rv[who.uid] === d.k ? '' : d.k;
    if (pick && !rv[who.uid] && Object.keys(rv).length >= 300) refuse('fa_full', 'This post has all the reactions it can hold.');
    tx.update(ref, new FieldPath('rv', who.uid), pick || FieldValue.delete());
    return { ok: true, k: pick };
  });
}
/* moderating the shared forum: a representative of either alliance pins, locks, moves or deletes a topic, or deletes a
   reply; a writer deletes their own post; staff anything */
async function faMod(db, who, d) {
  const tid = isDoc(d.tid) ? d.tid : '', id = isDoc(d.id) ? d.id : '', act = typeof d.act === 'string' ? d.act : '';
  if (!tid || !isDoc(d.rid) || !['pin', 'unpin', 'lock', 'unlock', 'move', 'del', 'delr'].includes(act)) throw new HttpsError('invalid-argument', 'Choose a topic and what to do.');
  let wipe = null;
  const out = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const staff = who.admin || who.mod;
    let rref, R, mine;
    if (staff) { const rs = await tx.get(relRef(db, d.rid)); if (!rs.exists) return { ok: true }; rref = rs.ref; R = rs.data(); }
    else ({ rref, R, mine } = await inRel(tx, db, d.rid, who.uid));
    const tref = rref.collection('topics').doc(tid), ts = await tx.get(tref), pv = await tx.get(privRef(db, rref.id)), now = Date.now();
    const rs2 = act === 'delr' && id ? await tx.get(tref.collection('replies').doc(id)) : null;
    if (!ts.exists) return { ok: true };
    const own = act === 'delr' ? rs2 && rs2.exists && rs2.get('a') === who.uid : act === 'del' && ts.get('a') === who.uid && !ts.get('n');
    let role = staff ? 'staff' : '';
    if (!staff && !own) {
      if (R.st === 'ended') refuse('fa_ended', 'These diplomatic relations have ended. The archives are read-only.');
      role = await rep(tx, db, mine.A, who.uid, now);
    }
    const me = nameOf(e.saved);
    if (act === 'pin' || act === 'unpin') tx.update(tref, { pin: act === 'pin' });
    else if (act === 'lock' || act === 'unlock') tx.update(tref, { lk: act === 'lock' });
    else if (act === 'move') { if (!catOk(pv, d.c)) throw new HttpsError('invalid-argument', 'Choose a category.'); tx.update(tref, { c: d.c }); }
    else if (act === 'delr') {
      if (!rs2 || !rs2.exists) return { ok: true };
      tx.delete(rs2.ref); tx.update(tref, { n: FieldValue.increment(-1) });
      if (pv.exists) tx.set(pv.ref, { rc: FieldValue.increment(-1) }, { merge: true });
    } else { wipe = tref; if (pv.exists) tx.set(pv.ref, { tc: FieldValue.increment(-1) }, { merge: true }); }
    if (role) audit(tx, db, { al: R.al, rid: rref.id, k: 'forum:' + act, by: who.uid, bn: me, r: role, tid, ...(id ? { id } : {}), ...(act === 'del' ? { x: line(ts.get('ti'), 100) } : act === 'delr' && rs2 ? { x: line(rs2.get('x'), 300) } : {}) }, now);
    return { ok: true };
  });
  if (wipe) await db.recursiveDelete(wipe);
  return out;
}
/* the categories of the shared forum: representatives add (a new name), rename or remove one with no topic */
async function faCats(db, who, d) {
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const now = Date.now(), role = await rep(tx, db, mine.A, who.uid, now);
    const pv = await tx.get(privRef(db, rref.id)), cats = catsOf(pv).map(c => ({ ...c }));
    const nm = line(d.nm, L.catName), key = typeof d.c === 'string' && /^[a-z0-9]{1,12}$/.test(d.c) ? d.c : '';
    if (d.act === 'add') {
      if (nm.length < 3) throw new HttpsError('invalid-argument', 'Name the category.');
      if (cats.length >= L.cats) refuse('fa_cats', `A diplomatic forum holds at most ${L.cats} categories.`);
      cats.push({ k: 'c' + now.toString(36).slice(-8), n: nm });
    } else if (d.act === 'rename') {
      const c = cats.find(x => x.k === key); if (!c || nm.length < 3) throw new HttpsError('invalid-argument', 'Choose a category and its new name.');
      c.n = nm;
    } else if (d.act === 'remove') {
      if (cats.length <= 1) refuse('fa_cats', 'A forum keeps at least one category.');
      const used = await tx.get(rref.collection('topics').where('c', '==', key).limit(1));
      if (!used.empty) refuse('fa_cat_used', 'Move its topics to another category first.');
      const i = cats.findIndex(x => x.k === key); if (i < 0) return { ok: true }; cats.splice(i, 1);
    } else throw new HttpsError('invalid-argument', 'Choose what to do.');
    tx.set(pv.ref, { cats }, { merge: true });
    audit(tx, db, { al: R.al, rid: rref.id, k: 'cats:' + d.act, by: who.uid, bn: nameOf(e.saved), r: role, x: nm || key }, now);
    return { ok: true, cats };
  });
}

/* ── joint communiques ──
   One side drafts (draft), submits it (await, its own approval given), the other approves (approved) or rejects it,
   either side publishes it once both approved this very version (published: public, on both alliances' pages), and
   the drafting side withdraws it. Any change to the words invalidates the approvals already given. At publication the
   approvers must still speak for their alliances and the relationship must be in force. */
/* the communiques waiting for each alliance's approval, kept on the relationship's shared record (aw: [{a: alliance,
   c: communique}]), so its representatives' games count them among what waits without reading the drafts. Called with
   the communique's state after the step: one awaiting approval waits on each alliance that has not approved its words. */
function awNext(pv, cid, R, st, ap, v) {
  const was = pv.exists && Array.isArray(pv.get('aw')) ? pv.get('aw') : [];
  const keep = was.filter(w => w && typeof w === 'object' && isDoc(w.c) && w.c !== cid && R.al.includes(w.a));
  const need = st === 'await' ? R.al.filter(a => !(ap[a] && ap[a].v === v)).map(a => ({ a, c: cid })) : [];
  return [...keep, ...need].slice(-40);
}
async function faCq(db, who, d) {
  const act = typeof d.act === 'string' ? d.act : '';
  if (!['draft', 'edit', 'submit', 'approve', 'reject', 'withdraw', 'publish'].includes(act)) throw new HttpsError('invalid-argument', 'Choose what to do.');
  let pinLine = null;
  const out = await db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const C = await cfgOf(tx, db); gateCfg(C, who);
    const { rref, R, As, mine } = await inRel(tx, db, d.rid, who.uid, { write: true });
    const now = Date.now(), role = await rep(tx, db, mine.A, who.uid, now), me = nameOf(e.saved), other = As.find(o => o.aid !== mine.aid);
    const words = () => {
      const tpl = FA_TEMPLATES.includes(d.tpl) ? d.tpl : 'custom', ti = line(d.ti, L.cqTitle), x = body(d.x, L.cq);
      if (ti.length < 3) throw new HttpsError('invalid-argument', 'Give the communique a title of at least three characters.');
      if (x.length < 20) throw new HttpsError('invalid-argument', 'A communique says a little more than that: twenty characters at least.');
      return { tpl, ti, x };
    };
    if (act === 'draft') {
      const w = words(), ref = rref.collection('cq').doc();
      let sup = '';
      if (isDoc(d.sup)) { const s = await tx.get(db.doc('faCq/' + d.sup)); if (!s.exists || s.get('rid') !== rref.id) throw new HttpsError('invalid-argument', 'A communique supersedes one of this relationship’s.'); sup = d.sup; }
      tx.create(ref, { ...w, st: 'draft', al: mine.aid, by: who.uid, bn: me, t: now, u: now, v: 1, ap: {}, pin: !!d.pin, ...(sup ? { sup } : {}) });
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:draft', by: who.uid, bn: me, r: role, cid: ref.id }, now);
      return { ok: true, cid: ref.id };
    }
    const cid = isDoc(d.cid) ? d.cid : '', cref = rref.collection('cq').doc(cid), cs = cid ? await tx.get(cref) : null;
    if (!cs || !cs.exists) refuse('fa_no_cq', 'That communique is no longer there.');
    const Q = cs.data(), ap = obj(Q.ap), ours = Q.al === mine.aid;
    if (!FA_CQ_OPEN.includes(Q.st)) refuse('fa_cq_closed', 'That communique is closed.');
    const pv = await tx.get(privRef(db, rref.id)), waits = (st, ap2, v) => tx.set(pv.ref, { aw: awNext(pv, cid, R, st, ap2, v) }, { merge: true });
    if (act === 'edit') {
      const w = words();
      if (!ours && Q.st === 'draft') throw new HttpsError('permission-denied', 'The other alliance is still drafting this communique.');
      const same = w.ti === Q.ti && w.x === Q.x && w.tpl === Q.tpl;
      if (same && d.pin === undefined) return { ok: true };
      /* new words: every approval given goes, and a submitted text waits for approval again */
      tx.update(cref, { ...w, ...(same ? {} : { v: (Number(Q.v) || 1) + 1, ap: {}, st: Q.st === 'draft' ? 'draft' : 'await' }), ...(d.pin !== undefined ? { pin: !!d.pin } : {}), u: now, eb: who.uid, ebn: me });
      if (!same && Q.st !== 'draft') waits('await', {}, (Number(Q.v) || 1) + 1);
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:edit', by: who.uid, bn: me, r: role, cid }, now);
      if (!same && Q.st !== 'draft') tell(tx, db, repsOf(mine.A).concat(other && other.A ? repsOf(other.A) : []).filter(u => u !== who.uid), { e: 'cqedit', rid: rref.id, cid, oa: mine.aid, on: nmOf(mine.A), ti: Q.ti, nm: me }, now);
      return { ok: true, v: same ? Q.v : (Number(Q.v) || 1) + 1 };
    }
    if (act === 'submit') {
      if (!ours) throw new HttpsError('permission-denied', 'Only the drafting alliance submits its communique.');
      if (Q.st !== 'draft') return { ok: true };
      tx.update(cref, { st: 'await', ap: { [mine.aid]: { u: who.uid, nm: me, v: Q.v, t: now } }, u: now });
      waits('await', { [mine.aid]: { v: Q.v } }, Q.v);
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:submit', by: who.uid, bn: me, r: role, cid }, now);
      if (other && other.A) tell(tx, db, repsOf(other.A), { e: 'cqask', rid: rref.id, cid, aid: other.aid, oa: mine.aid, on: nmOf(mine.A), ti: Q.ti, nm: me }, now);
      return { ok: true };
    }
    if (act === 'approve') {
      if (Q.st === 'draft') refuse('fa_cq_draft', 'This communique has not been submitted yet.');
      if (Number(d.v) !== Number(Q.v)) refuse('fa_cq_changed', 'The words have changed since you read them. Read them again before approving.');
      const ap2 = { ...ap, [mine.aid]: { u: who.uid, nm: me, v: Q.v, t: now } };
      const both = R.al.every(a => ap2[a] && ap2[a].v === Q.v);
      tx.update(cref, { ap: ap2, st: both ? 'approved' : 'await', u: now });
      waits(both ? 'approved' : 'await', ap2, Q.v);
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:approve', by: who.uid, bn: me, r: role, cid, v: Q.v }, now);
      return { ok: true, approved: both };
    }
    if (act === 'reject') {
      if (ours) throw new HttpsError('permission-denied', 'The drafting alliance withdraws its communique instead.');
      tx.update(cref, { st: 'rejected', rj: { u: who.uid, nm: me, t: now, why: line(d.why, L.reason) }, u: now });
      waits('rejected');
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:reject', by: who.uid, bn: me, r: role, cid }, now);
      if (other && other.A) tell(tx, db, repsOf(other.A), { e: 'cqno', rid: rref.id, cid, aid: other.aid, oa: mine.aid, on: nmOf(mine.A), ti: Q.ti, nm: me }, now);
      return { ok: true };
    }
    if (act === 'withdraw') {
      if (!ours) throw new HttpsError('permission-denied', 'Only the drafting alliance withdraws its communique.');
      tx.update(cref, { st: 'withdrawn', u: now });
      waits('withdrawn');
      audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:withdraw', by: who.uid, bn: me, r: role, cid }, now);
      return { ok: true };
    }
    /* publish: both approvals of this version, given by players who still speak for their alliances */
    if (!R.al.every(a => ap[a] && ap[a].v === Q.v)) refuse('fa_cq_unapproved', 'Both alliances approve the final words before publication.');
    for (const o of As) {
      const g = ap[o.aid], r = o.A ? roleOf(o.A, g.u) : '';
      if (!o.A) refuse('fa_missing', 'One of the alliances no longer exists.');
      if (!(r === 'ld' || r === 'd' || r === 's')) refuse('fa_cq_signer', `${g.nm} no longer speaks for ${nmOf(o.A)}. Its approval must be given again.`);
    }
    const hx = hash(faNorm(Q.ti) + '|' + faNorm(Q.x)), cqh = pv.exists && Array.isArray(pv.get('cqh')) ? pv.get('cqh') : [];
    if (cqh.includes(hx)) refuse('fa_cq_dup', 'The same communique has already been published by these alliances.');
    const pubRef = db.doc('faCq/' + cid), sg = R.al.map(a => ({ aid: a, u: ap[a].u, nm: ap[a].nm }));
    let supOk = false;
    if (Q.sup) { const s = await tx.get(db.doc('faCq/' + Q.sup)); supOk = s.exists && s.get('rid') === rref.id && !s.get('sb'); }
    tx.create(pubRef, { rid: rref.id, al: R.al, n: Object.fromEntries(As.map(o => [o.aid, snapOf(o.A)])), tpl: Q.tpl, ti: Q.ti, x: Q.x, t: now, sg, by: { aid: Q.al, u: Q.by, nm: Q.bn }, ...(supOk ? { sup: Q.sup } : {}) });
    if (supOk) tx.update(db.doc('faCq/' + Q.sup), { sb: cid });
    tx.update(cref, { st: 'published', pt: now, u: now });
    tx.update(rref, { pc: FieldValue.increment(1), tu: now });
    tx.set(pv.ref, { cqh: [...cqh, hx].slice(-100), aw: awNext(pv, cid, R, 'published') }, { merge: true });
    const line2 = rref.collection('chat').doc();
    tx.create(line2, { a: who.uid, nm: me, al: mine.aid, x: `Joint communique published: ${Q.ti}`, t: now, sys: 'cq', cq: cid });
    if (Q.pin) pinLine = { rid: rref.id, id: line2.id, x: 'Joint communique: ' + line(Q.ti, 200), a: who.uid, nm: me, al: mine.aid, mt: now, by: who.uid, bn: me, bal: mine.aid, at: now };
    const names = Object.fromEntries(As.map(o => [o.aid, nmOf(o.A)]));
    hist(tx, db, { al: R.al, rid: rref.id, k: 'cq', x: line(Q.ti, 120), cid, n: names }, now);
    audit(tx, db, { al: R.al, rid: rref.id, k: 'cq:publish', by: who.uid, bn: me, r: role, cid }, now);
    for (const o of As) { logged(o.A, { k: 'facq', a: who.uid, b: names[As.find(x => x.aid !== o.aid).aid], x: cid, y: line(Q.ti, 80) }, now); tx.update(db.doc('alliances/' + o.aid), { log: o.A.log }); }
    /* the achievements: whoever drafted it and both who approved it took part; the approvers signed it */
    const part = new Set([Q.by, ...sg.map(s => s.u)].filter(isUid));
    for (const u of part) tx.set(db.doc('faCred/' + u), { c: FieldValue.arrayUnion(cid), ...(sg.some(s => s.u === u) ? { p: FieldValue.arrayUnion(cid) } : {}), t: now }, { merge: true });
    return { ok: true, published: cid };
  });
  /* published with "pin it": pinned as a representative would (outside, so a full pin board never stops publication) */
  if (pinLine) await db.runTransaction(async tx => {
    const ps = await tx.get(privRef(db, pinLine.rid)), pin = ps.exists && Array.isArray(ps.get('pin')) ? ps.get('pin') : [];
    const { rid, ...p } = pinLine; tx.set(ps.ref, { pin: [p, ...pin].slice(0, L.pins) }, { merge: true });
  }).catch(() => 0);
  return out;
}

/* ── anniversaries, and an alliance's relationships kept true: asked by a member's game (at most once an hour an
   alliance on each server). Each relationship in force marks its newest anniversary once (an), with a line in the
   channel and an entry in the history; one whose partner is gone or of another type now ends; names are refreshed. ── */
const TICKED = new Map();
const ANNIV_WORDS = days => days === 7 ? 'one week' : days === 30 ? 'thirty days' : days === 100 ? 'one hundred days' : days === 180 ? 'half a year' : days === 365 ? 'a full year' : `${Math.round(days / 365)} years`;
async function faTick(db, who, d) {
  const C = await cfgOf(null, db); gateCfg(C, who);
  const aid = isAid(d.aid) ? d.aid : '', now = Date.now();
  if (!aid) throw new HttpsError('invalid-argument', 'Choose an alliance.');
  if (now - (TICKED.get(aid) || 0) < 3600000) return { ok: true, skipped: true };
  const s = await db.doc('alliances/' + aid).get();
  if (!s.exists) return { ok: true };
  if (!obj(s.get('mem'))[who.uid]) throw new HttpsError('permission-denied', 'You are not a member of this alliance.');
  TICKED.set(aid, now);
  let marked = 0, ended = 0;
  for (const rid of [...new Set(Object.values(faSlots(s.data())).filter(isDoc))]) {
    await db.runTransaction(async tx => {
      const X = await endRead(tx, db, rid);
      if (!X || X.R.st === 'ended') return;
      const t2 = Date.now(), gone = X.As.find(o => o.gone), tys = X.As.filter(o => o.A).map(o => seatTy(o.A.ty));
      if (gone) { endWrite(tx, db, X, { why: 'gone', eb: 'system', now: t2 }); ended++; return; }
      if (tys[0] !== tys[1]) { endWrite(tx, db, X, { why: 'type', eb: 'system', text: 'Alliance type incompatibility.', now: t2 }); ended++; return; }
      const up = {};
      const n2 = Object.fromEntries(X.As.map(o => [o.aid, snapOf(o.A)]));
      if (JSON.stringify(n2) !== JSON.stringify(X.R.n)) up.n = n2;
      const days = Math.floor((t2 - (Number(X.R.t) || t2)) / DAY), due = X.R.st === 'active' ? faAnnivDue(days, X.R.an) : 0;
      if (due) {
        up.an = due;
        const [a, b] = X.R.al.map(x => nmOf(X.As.find(o => o.aid === x).A));
        tx.create(X.rref.collection('chat').doc(), { a: 'system', nm: 'The Foreign Office', al: 'system', x: `For ${ANNIV_WORDS(due)}, ${a} and ${b} have maintained uninterrupted diplomatic relations.${due === 100 ? ' Remarkably, neither side has misplaced the paperwork.' : due === 365 ? ' The paperwork now fills a modest cabinet.' : ''}`, t: t2, sys: 'anniv', d: due });
        hist(tx, db, { al: X.R.al, rid, k: 'anniv', x: String(due), n: { [X.R.al[0]]: a, [X.R.al[1]]: b } }, t2);
        /* every member of both sees it in the alliance's news */
        for (const o of X.As) { logged(o.A, { k: 'faanniv', b: o.aid === X.R.al[0] ? b : a, x: rid, y: String(due) }, t2); tx.update(o.ref, { log: o.A.log }); }
        marked++;
      }
      if (Object.keys(up).length) tx.update(X.rref, { ...up, tu: t2 });
    });
  }
  return { ok: true, marked, ended };
}

/* the private audit, for an alliance's representatives */
async function faAuditOp(db, who, d) {
  const C = await cfgOf(null, db); gateCfg(C, who);
  const aid = isAid(d.aid) ? d.aid : '', s = aid ? await db.doc('alliances/' + aid).get() : null;
  if (!s || !s.exists) refuse('fa_missing', 'That alliance no longer exists.');
  const A = s.data(); A.mem = obj(A.mem);
  if (!repNow(A, who.uid) && roleOf(A, who.uid) !== 's') throw new HttpsError('permission-denied', `Only the ${ldTitle(A)}, the ${doTitle(A)} and the ${SECOND[seatTy(A.ty)]} read the diplomatic audit.`);
  let q = db.collection('faAudit').where('al', 'array-contains', aid).orderBy('t', 'desc').limit(60);
  if (Number.isFinite(d.before)) q = q.where('t', '<', d.before);
  const qs = await q.get();
  return { list: qs.docs.map(x => { const v = x.data(); return { k: v.k, t: v.t, bn: v.bn || '', r: v.r || '', rid: v.rid || '', x: v.k === 'del' || v.k === 'staffdel' ? '' : (v.x || ''), al: v.al }; }) };
}

/* ── the diplomatic directory: every alliance of every eligible region, cached on each server instance ── */
let DIR = { at: 0, list: null, key: '' };
async function faDir(db, who, d) {
  const C = await cfgOf(null, db); gateCfg(C, who);
  const now = Date.now(), key = JSON.stringify([C.inc || {}, C.ex || {}]) + (inFr() ? 'fr' : '');
  if (!DIR.list || DIR.key !== key || now - DIR.at > L.dirCache || d.fresh && who.admin) {
    const [qs, st] = await Promise.all([db.collection('alliances').get(), db.collection('regionStatus').get()]);
    const status = new Map(st.docs.map(x => [x.id, x]));
    const ok = r => REAL.has(r) && !obj(C.ex)[r] && (!regionClosed(status.get(r) || { exists: false, get: () => undefined }, r) || obj(C.inc)[r] === true);
    const people = new Set(), rows = [];
    for (const a of qs.docs) {
      const A = a.data(), mem = obj(A.mem);
      if (!A.reg || !REAL.has(A.reg)) continue;
      const dpo = Object.entries(mem).filter(([u, m]) => m && m.r === 'd').map(([u]) => u)[0] || '';
      if (isUid(A.ld)) people.add(A.ld); if (dpo) people.add(dpo);
      rows.push({ id: a.id, nm: nmOf(A), tg: line(A.tg || '', 4), col: typeof A.col === 'string' ? A.col : '#3A8FD1', em: A.em && typeof A.em === 'object' ? A.em : null, reg: A.reg, ty: seatTy(A.ty),
        m: Object.keys(mem).length + Object.keys(obj(A.npc)).length, xp: Number(A.xp) || 0, ld: A.ld || '', dpo, dp: faSlots(A), act: faActive({ ...A, mem }, now), el: ok(A.reg) });
    }
    const pl = [...people], names = new Map();
    for (let i = 0; i < pl.length; i += 300) { const got = await db.getAll(...pl.slice(i, i + 300).map(u => db.doc('summaries/' + u))); for (const g of got) names.set(g.id, nameOf(g)); }
    for (const r of rows) { r.ldn = names.get(r.ld) || ''; r.dpon = r.dpo ? names.get(r.dpo) || '' : ''; }
    const regs = [...REAL].filter(ok);
    DIR = { at: now, list: rows, regs, key };
  }
  return { at: DIR.at, list: DIR.list, regs: DIR.regs };
}
/* for the tests: forget the cached directory */
export function faDirForget() { DIR = { at: 0, list: null, key: '' }; TICKED.clear(); }

const OPS = { faReq, faCancel, faAnswer, faReqs, faSever, faPost, faReact, faDel, faPin, faTopic, faReply, faFollow, faFReact, faMod, faCats, faCq, faTick, faAudit: faAuditOp, faDir, faTypeWarn };
export const isFaOp = op => Object.prototype.hasOwnProperty.call(OPS, op);
export function foreign(db, who, d) { return OPS[d.op](db, who, d); }

/* ═════════ the admin console (functions/admin.js, op faAdmin) ═════════ */
async function adminAudit(db, actor, action, target, extra = {}) {
  await db.collection('adminAudit').doc().set({ actor, action, target, outcome: 'completed', ...extra, at: FieldValue.serverTimestamp() });
}
/* an admin suspends a relationship (it keeps its slots; nothing new is written until it is restored), restores it, or
   ends it. None of these can make a relationship between two types, or a second one in a region. */
async function adminState(db, actor, d) {
  const rid = isDoc(d.rid) ? d.rid : '', why = line(d.why, 300), act = d.act;
  if (!rid || !why) throw new HttpsError('invalid-argument', 'Choose a relationship and give a reason.');
  const out = await db.runTransaction(async tx => {
    const X = await endRead(tx, db, rid), now = Date.now();
    if (!X) throw new HttpsError('not-found', 'That relationship no longer exists.');
    const R = X.R, names = Object.fromEntries(R.al.map(a => { const o = X.As.find(x => x.aid === a); return [a, o && o.A ? nmOf(o.A) : (obj(R.n)[a] || {}).nm || '']; }));
    if (act === 'end') { if (R.st === 'ended') return { ok: true }; endWrite(tx, db, X, { why: 'admin', eb: 'admin', by: actor, bn: 'The Edictum team', text: why, now }); return { ok: true }; }
    if (act === 'suspend') {
      if (R.st !== 'active') refuse('fa_state', 'Only a relationship in force is suspended.');
      tx.update(X.rref, { st: 'suspended', su: { t: now }, tu: now });
    } else {
      if (R.st !== 'suspended') refuse('fa_state', 'Only a suspended relationship is restored.');
      /* restored only as it was: two alliances of one type, each still holding this slot */
      const bad = X.As.find(o => o.gone) ? 'gone' : seatTy(X.As[0].A.ty) !== seatTy(X.As[1].A.ty) ? 'type' : X.As.some(o => o.A.dp[obj(R.reg)[X.As.find(y => y.aid !== o.aid).aid]] !== rid) ? 'slot' : '';
      if (bad) refuse('fa_restore', bad === 'type' ? 'The alliances are no longer of the same type: end the relationship instead.' : bad === 'gone' ? 'One of the alliances is gone: end the relationship instead.' : 'A slot no longer names this relationship: run the consistency check.');
      tx.update(X.rref, { st: 'active', su: FieldValue.delete(), tu: now });
    }
    for (const o of X.As) if (!o.gone) { logged(o.A, { k: act === 'suspend' ? 'fasus' : 'fares', b: names[X.As.find(y => y.aid !== o.aid).aid], x: rid }, now); tx.update(o.ref, { log: o.A.log }); }
    hist(tx, db, { al: R.al, rid, k: act === 'suspend' ? 'sus' : 'res', n: names }, now);
    audit(tx, db, { al: R.al, rid, k: 'admin:' + act, by: actor, bn: 'The Edictum team', r: 'admin', x: why }, now);
    return { ok: true };
  });
  await adminAudit(db, actor, 'fa_' + act, rid, { reason: why });
  return out;
}
/* what is wrong between the relationships, the slots and the pair index (read only) */
async function check(db) {
  const [rels, als, pairs] = await Promise.all([db.collection('faRel').where('st', 'in', ['active', 'suspended']).get(), db.collection('alliances').get(), db.collection('faPair').get()]);
  const A = new Map(als.docs.map(a => [a.id, a.data()])), issues = [];
  const live = new Map(rels.docs.map(r => [r.id, r.data()]));
  for (const [rid, R] of live) {
    for (const a of R.al) {
      const D = A.get(a), o = R.al.find(x => x !== a), reg = obj(R.reg)[o];
      if (!D) { issues.push({ k: 'orphan', rid, aid: a }); continue; }
      if (D.reg !== obj(R.reg)[a]) issues.push({ k: 'region', rid, aid: a });
      if (faSlots(D)[reg] !== rid) issues.push({ k: 'slot_missing', rid, aid: a, reg });
    }
    const tys = R.al.map(a => A.get(a)).filter(Boolean).map(D => seatTy(D.ty));
    if (tys.length === 2 && tys[0] !== tys[1]) issues.push({ k: 'type', rid });
  }
  for (const [aid, D] of A) for (const [reg, rid] of Object.entries(faSlots(D))) {
    const R = live.get(rid);
    if (!R || !R.al.includes(aid)) issues.push({ k: 'slot_stale', aid, reg, rid });
  }
  for (const p of pairs.docs) { const r = p.get('r'); if (r && !live.has(r)) issues.push({ k: 'pair_stale', pk: p.id, rid: r }); }
  for (const [rid, R] of live) { const p = pairs.docs.find(x => x.id === R.k); if (!p || p.get('r') !== rid) issues.push({ k: 'pair_missing', pk: R.k, rid }); }
  return issues;
}
/* each issue put right by a checked operation: a relationship whose alliance is gone, or whose types differ, ends; a
   slot that names nothing ends its life; a missing slot is restored when free, else the relationship ends; the pair
   index follows the relationships */
async function repair(db, actor) {
  const issues = await check(db), done = [];
  for (const I of issues) {
    try {
      if (I.k === 'orphan' || I.k === 'type' || I.k === 'region') {
        await db.runTransaction(async tx => { const X = await endRead(tx, db, I.rid); if (X) endWrite(tx, db, X, { why: I.k === 'type' ? 'type' : 'gone', eb: 'admin', by: actor, bn: 'The Edictum team', text: 'Repaired by the Edictum team.', now: Date.now() }); });
      } else if (I.k === 'slot_stale') {
        await db.runTransaction(async tx => {
          const s = await tx.get(db.doc('alliances/' + I.aid)), r = await tx.get(relRef(db, I.rid));
          if (!s.exists || faSlots(s.data())[I.reg] !== I.rid) return;
          if (r.exists && r.get('st') !== 'ended' && (r.get('al') || []).includes(I.aid)) return;
          const dp = { ...faSlots(s.data()) }; delete dp[I.reg]; tx.update(s.ref, { dp });
        });
      } else if (I.k === 'slot_missing') {
        await db.runTransaction(async tx => {
          const X = await endRead(tx, db, I.rid); if (!X || X.R.st === 'ended') return;
          const o = X.As.find(x => x.aid === I.aid); if (!o || o.gone) return;
          if (faSlotFree(o.A, I.reg, I.rid)) { o.A.dp[I.reg] = I.rid; tx.update(o.ref, { dp: o.A.dp }); }
          else endWrite(tx, db, X, { why: 'admin', eb: 'admin', by: actor, bn: 'The Edictum team', text: 'A regional slot conflict, repaired by the Edictum team.', now: Date.now() });
        });
      } else if (I.k === 'pair_stale' || I.k === 'pair_missing') {
        await db.runTransaction(async tx => {
          const r = await tx.get(relRef(db, I.rid)), p = await tx.get(pairRef(db, I.pk));
          const live = r.exists && r.get('st') !== 'ended';
          if (I.k === 'pair_stale' && p.exists && p.get('r') === I.rid && !live) tx.update(p.ref, { r: null });
          if (I.k === 'pair_missing' && live) tx.set(pairRef(db, I.pk), { r: I.rid, h: FieldValue.arrayUnion(I.rid) }, { merge: true });
        });
      }
      done.push(I);
    } catch (e) { done.push({ ...I, err: e.message }); }
  }
  await adminAudit(db, actor, 'fa_repair', 'diplomacy', { n: done.length });
  return { issues, done };
}
/* the analytics: counted when asked, from the records (no counter is written for a minor interaction) */
async function stats(db) {
  const now = Date.now(), cnt = async q => (await q.count().get()).data().count;
  const R = db.collection('faReq');
  const [sent, acc, dec, can, open, pub, alN, act30] = await Promise.all([cnt(R), cnt(R.where('st', '==', 'accepted')), cnt(R.where('st', '==', 'declined')), cnt(R.where('st', '==', 'cancelled')), cnt(R.where('st', '==', 'open')),
    cnt(db.collection('faCq')), cnt(db.collection('alliances')), cnt(db.collection('summaries').where('t', '>', now - 30 * DAY))]);
  const rels = await db.collection('faRel').get(), live = rels.docs.filter(r => r.get('st') !== 'ended');
  const alliances = new Set(), regions = new Set(), byTy = {}, ended = rels.docs.filter(r => r.get('st') === 'ended');
  let cross = 0;
  for (const r of live) { for (const a of r.get('al') || []) alliances.add(a); for (const g of r.get('rg') || []) regions.add(g); byTy[r.get('ty')] = (byTy[r.get('ty')] || 0) + 1; if ((r.get('rg') || [])[0] !== (r.get('rg') || [])[1]) cross++; }
  const privs = live.length ? await db.getAll(...live.map(r => privRef(db, r.id))) : [];
  const sum = k => privs.reduce((s, p) => s + (p.exists ? Number(p.get(k)) || 0 : 0), 0);
  const als = alliances.size ? await db.getAll(...[...alliances].map(a => db.doc('alliances/' + a))) : [];
  const nations = new Set(); for (const a of als) if (a.exists) Object.keys(obj(a.get('mem'))).forEach(u => nations.add(u));
  const creds = await db.collection('faCred').get(), d7 = dayOf(now - 7 * DAY), d30 = dayOf(now - 30 * DAY);
  const days = c => (Array.isArray(c.get('dd')) ? c.get('dd') : []);
  const uniq30 = creds.docs.filter(c => days(c).some(x => x >= d30));
  const rep7 = creds.docs.filter(c => days(c).filter(x => x >= d7).length >= 2).length, rep30 = uniq30.filter(c => days(c).filter(x => x >= d30).length >= 2).length;
  /* retention, as a comparison and nothing more: of those who took part 8 to 30 days ago, how many played this week,
     against every player who played 8 to 30 days ago */
  const earlier = uniq30.filter(c => days(c).some(x => x < d7)).slice(0, 400);
  const sm = earlier.length ? await db.getAll(...earlier.map(c => db.doc('summaries/' + c.id))) : [];
  const back = sm.filter(s => s.exists && Number(s.get('t')) > now - 7 * DAY).length;
  const [allEarlier, allBack] = await Promise.all([cnt(db.collection('summaries').where('t', '>', now - 30 * DAY)), cnt(db.collection('summaries').where('t', '>', now - 7 * DAY))]);
  const dur = ended.map(r => (Number(r.get('end')) || 0) - (Number(r.get('t')) || 0)).filter(x => x > 0);
  const offAct = await cnt(db.collection('faAudit').where('r', '==', 'd').where('t', '>', now - 30 * DAY));
  return {
    requests: { sent, accepted: acc, declined: dec, cancelled: can, open, rate: acc + dec ? Math.round(1000 * acc / (acc + dec)) / 10 : 0 },
    relationships: { active: live.filter(r => r.get('st') === 'active').length, suspended: live.filter(r => r.get('st') === 'suspended').length, ended: ended.length, cross, same: live.length - cross, byType: byTy, avgDays: dur.length ? Math.round(dur.reduce((s, x) => s + x, 0) / dur.length / DAY * 10) / 10 : 0 },
    alliances: alliances.size, alliancePct: alN ? Math.round(1000 * alliances.size / alN) / 10 : 0, nations: nations.size, regions: regions.size,
    activity: { lines: sum('mc'), topics: sum('tc'), replies: sum('rc'), communiques: pub },
    participants: { d30: uniq30.length, all: creds.size, repeat7: rep7, repeat30: rep30, pct: act30 ? Math.round(1000 * uniq30.length / act30) / 10 : 0, officer30: offAct },
    retention: { participants: earlier.length, back, pct: earlier.length ? Math.round(1000 * back / earlier.length) / 10 : 0, all: allEarlier, allBack, allPct: allEarlier ? Math.round(1000 * allBack / allEarlier) / 10 : 0 }
  };
}
const relRow = r => { const v = r.data(); return { id: r.id, al: v.al, n: v.n, rg: v.rg, ty: v.ty, st: v.st, t: v.t, end: v.end || 0, why: v.why || '', pc: v.pc || 0, tu: v.tu || 0 }; };
export const FA_ADMIN_OPS = ['faAdmin'];
export async function faAdmin(db, actor, d) {
  const act = typeof d.act === 'string' ? d.act : '';
  if (act === 'dash' || act === 'list') {
    const qs = await db.collection('faRel').get(), C = await cfgOf(null, db);
    let rows = qs.docs.map(relRow);
    if (act === 'list') {
      const q = String(d.q || '').toLowerCase(), st = d.st, ty = d.ty, reg = d.reg;
      rows = rows.filter(r => (!st || r.st === st) && (!ty || r.ty === ty) && (!reg || (r.rg || []).includes(reg)) && (!q || Object.values(obj(r.n)).some(n => String(n && n.nm || '').toLowerCase().includes(q))));
    }
    rows.sort((a, b) => b.tu - a.tu);
    const [openReq, reports] = await Promise.all([db.collection('faReq').where('st', '==', 'open').count().get(), db.collection('reports').where('post', '>=', 'fa').where('post', '<', 'fb').limit(50).get().catch(() => null)]);
    return { cfg: { mode: modeOf(C), inc: obj(C.inc), ex: obj(C.ex), tst: Array.isArray(C.tst) ? C.tst : [] }, rows: rows.slice(0, 300), open: openReq.data().count,
      reports: reports ? reports.docs.filter(r => /^(fa|fat|far|facq):/.test(String(r.get('post') || ''))).map(r => ({ id: r.id, post: r.get('post'), reason: r.get('reason'), x: line(r.get('x'), 200), t: r.get('t') && r.get('t').toMillis ? r.get('t').toMillis() : 0 })) : [] };
  }
  if (act === 'inspect') {
    const rid = isDoc(d.rid) ? d.rid : '', r = rid ? await relRef(db, rid).get() : null;
    if (!r || !r.exists) throw new HttpsError('not-found', 'That relationship no longer exists.');
    const [pv, chat, topics, cq, reqs] = await Promise.all([privRef(db, rid).get(), r.ref.collection('chat').orderBy('t', 'desc').limit(200).get(), r.ref.collection('topics').orderBy('u', 'desc').limit(50).get(), r.ref.collection('cq').orderBy('u', 'desc').limit(30).get(), db.collection('faReq').where('k', '==', r.get('k')).limit(20).get()]);
    await adminAudit(db, actor, 'fa_read', rid, { name: Object.values(obj(r.get('n'))).map(n => n && n.nm).join(' · ') });
    return { rel: relRow(r), priv: pv.exists ? pv.data() : {}, chat: chat.docs.map(x => ({ id: x.id, ...x.data() })).reverse(), topics: topics.docs.map(x => { const v = x.data(); delete v.fw; return { id: x.id, ...v }; }), cq: cq.docs.map(x => ({ id: x.id, ...x.data() })), reqs: reqs.docs.map(x => ({ id: x.id, ...x.data() })) };
  }
  if (act === 'topic') {
    const rid = isDoc(d.rid) ? d.rid : '', tid = isDoc(d.tid) ? d.tid : '';
    const qs = await db.collection('faRel/' + rid + '/topics/' + tid + '/replies').orderBy('t').limit(300).get();
    return { replies: qs.docs.map(x => ({ id: x.id, ...x.data() })) };
  }
  if (act === 'suspend' || act === 'restore' || act === 'end') return adminState(db, actor, d);
  if (act === 'audit') {
    let q = db.collection('faAudit');
    if (isAid(d.aid)) q = q.where('al', 'array-contains', d.aid);
    else if (isDoc(d.rid)) q = q.where('rid', '==', d.rid);
    const qs = await q.orderBy('t', 'desc').limit(150).get();
    return { list: qs.docs.map(x => ({ id: x.id, ...x.data() })) };
  }
  if (act === 'check') return { issues: await check(db) };
  if (act === 'repair') return repair(db, actor);
  if (act === 'stats') return stats(db);
  if (act === 'cfg') {
    const up = { t: Date.now(), by: actor };
    if (d.mode !== undefined) { if (!['off', 'staff', 'on'].includes(d.mode)) throw new HttpsError('invalid-argument', 'Choose off, staff or on.'); up.mode = d.mode; }
    const regs = v => Object.fromEntries(Object.entries(obj(v)).filter(([r, on]) => REAL.has(r) && on === true));
    if (d.inc !== undefined) up.inc = regs(d.inc);
    if (d.ex !== undefined) up.ex = regs(d.ex);
    if (d.tst !== undefined) up.tst = (Array.isArray(d.tst) ? d.tst : []).filter(isUid).slice(0, 50);
    await db.doc('faCfg/main').set(up, { merge: true });
    faDirForget();
    await adminAudit(db, actor, 'fa_config', 'diplomacy', { mode: up.mode || '', reason: line(d.why, 300) });
    return { ok: true };
  }
  if (act === 'cqhide') {
    const cid = isDoc(d.cid) ? d.cid : '';
    if (!cid || !(await cqHide(db, cid, !!d.on))) throw new HttpsError('not-found', 'That communique is not there.');
    await adminAudit(db, actor, d.on ? 'fa_cq_hidden' : 'fa_cq_shown', cid, { reason: line(d.why, 300) });
    return { ok: true };
  }
  if (act === 'del') return faModDelete(db, actor, String(d.post || ''), line(d.why, 300));
  throw new HttpsError('invalid-argument', 'Unknown diplomacy request.');
}
/* a reported diplomatic post removed by staff (the Reports queue's delete_post, or the Diplomacy page): fa:<rel>:<line>,
   fat:<rel>:<topic>, far:<rel>:<topic>:<reply>, facq:<communique> */
export async function faModDelete(db, actor, post, why = '', log = true) {
  const m = /^(fa|fat|far|facq):([A-Za-z0-9]{20})(?::([A-Za-z0-9]{20}))?(?::([A-Za-z0-9]{20}))?$/.exec(String(post || ''));
  if (!m) throw new HttpsError('invalid-argument', 'That is not a diplomatic post.');
  const who = { uid: actor, admin: true };
  if (m[1] === 'fa') await db.runTransaction(async tx => {
    const ref = db.doc('faRel/' + m[2] + '/chat/' + m[3]), s = await tx.get(ref), pv = await tx.get(privRef(db, m[2])), r = await tx.get(relRef(db, m[2]));
    if (!s.exists) return;
    tx.delete(ref);
    const pin = pv.exists && Array.isArray(pv.get('pin')) ? pv.get('pin') : [];
    if (pin.some(p => p && p.id === m[3])) tx.set(pv.ref, { pin: pin.filter(p => p && p.id !== m[3]) }, { merge: true });
    audit(tx, db, { al: r.exists ? r.get('al') : [], rid: m[2], k: 'staffdel', by: actor, bn: 'The Edictum team', r: 'staff', id: m[3], x: line(s.get('x'), 300) }, Date.now());
  });
  else if (m[1] === 'fat') { await faModStaff(db, who, { rid: m[2], tid: m[3], act: 'del' }); }
  else if (m[1] === 'far') { await faModStaff(db, who, { rid: m[2], tid: m[3], id: m[4], act: 'delr' }); }
  else if (m[1] === 'facq') await cqHide(db, m[2], true);
  if (log) await adminAudit(db, actor, 'fa_post_removed', post, { reason: why });
  return { ok: true };
}
/* a published communique hidden by staff: moved to faCqHid (the server's alone), so nobody reads it, and back when shown
   again; the history keeps its line, which the game shows as withheld */
async function cqHide(db, cid, on) {
  return db.runTransaction(async tx => {
    const from = db.doc((on ? 'faCq/' : 'faCqHid/') + cid), to = db.doc((on ? 'faCqHid/' : 'faCq/') + cid), s = await tx.get(from);
    if (!s.exists) return false;
    tx.set(to, s.data()); tx.delete(from);
    return true;
  });
}
/* staff moderation of the forum without a nation (faMod reads eligibility, which an admin without one would fail) */
async function faModStaff(db, who, d) {
  const rref = relRef(db, d.rid), tref = rref.collection('topics').doc(d.tid);
  if (d.act === 'delr') {
    await db.runTransaction(async tx => {
      const s = await tx.get(tref.collection('replies').doc(d.id)), r = await tx.get(rref); if (!s.exists) return;
      tx.delete(s.ref); tx.update(tref, { n: FieldValue.increment(-1) });
      audit(tx, db, { al: r.exists ? r.get('al') : [], rid: d.rid, k: 'staffdel', by: who.uid, bn: 'The Edictum team', r: 'staff', tid: d.tid, id: d.id, x: line(s.get('x'), 300) }, Date.now());
    });
  } else {
    const s = await tref.get(); if (!s.exists) return;
    const r = await rref.get();
    await db.collection('faAudit').doc().set({ al: r.exists ? r.get('al') : [], rid: d.rid, k: 'staffdel', by: who.uid, bn: 'The Edictum team', r: 'staff', tid: d.tid, x: line(s.get('ti'), 100), t: Date.now() });
    await db.recursiveDelete(tref);
  }
}
/* an account deleted, or a nation removed by an admin: its forum posts and its diplomatic records go (its channel lines
   go with every other chat line, functions/accounts.js) */
export async function faForget(db, uid) {
  try {
    const [t, r] = await Promise.all([db.collectionGroup('topics').where('a', '==', uid).get(), db.collectionGroup('replies').where('a', '==', uid).get()]);
    for (const x of t.docs) if (x.ref.path.startsWith('faRel/')) await db.recursiveDelete(x.ref);
    const w = db.bulkWriter(), writes = [];
    for (const x of r.docs) if (x.ref.path.startsWith('faRel/')) writes.push(w.delete(x.ref));
    writes.push(w.delete(db.doc('faCred/' + uid)), w.delete(db.doc('faPace/' + uid)));
    await Promise.all([Promise.all(writes.map(p => p.catch(() => 0))), w.close()]);
  } catch (e) { console.warn('faForget', uid, e && e.message); }
}

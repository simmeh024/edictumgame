/* A casus belli answered: giving in, and a counter-offer (#842; docs/ca-casus.md; ideas 327, 353 and 455 in the private
   design document). The rules are functions/ca-casus-core.js, which the game runs too.

     civic({op: 'caCasusAns', id, a, m?, cv?}) → {ok, casus, dup?}
       a 'no'     either side refuses what the other asks or offers (#848): the demands, which stands as a word and no more, or
                  the counter-offer, whose land deal falls with it, so the reparations set aside in it come back.
       a 'give'   the side it was sent to gives in: everything demanded, before the war or while it is on (#844), which
                  ends it at once. Hexes its enemy has taken by then are its enemy's already.
       a 'offer'  the same side makes its one counter-offer m, while its time to answer runs: less than what is demanded
                  (casLess), or an apology.
       a 'take'   its sender takes that counter-offer.
       Giving in and taking settle it, in one transaction. What was agreed is carried out:
         land and reparations  through one land deal in the giver's name (land/{giver}_{x}, functions/land.js), marked with
                    the casus belli's id (cas). The server keeps no land, so the giver's game hands its hexes over as in any
                    deal, by itself, within CAS_SETTLE; reparations are set aside in its saved record first (n.lne), and
                    checked here against its saved stock, and the stamp duty is paid. A city goes with its hex. With no land
                    in it the deal is done at once.
         tribute    CAS_TRIB of the giver's spare materials a day until g.te. Both games read it from this document.
         an alliance   left at once (functions/alliances.js leaveRead, leaveWrite), and not joined again before its days are
                    over.
         an apology    this document says it: the region's news and the Dispatch carry it.
       Both sides hold still until its days are over (casHeld). It is kept when the land has been handed over, or at once
       where there is none (casusKept in functions/ca-casus-due.js): sealed in both army ledgers, and its sender has won
       without a shot, unless the two share an alliance or it won so against the same nation in CAS_HONOUR_DAYS.
     dealKept, dealBroken: the land deal's own steps (functions/land.js ldCede, ldFail), in their transactions. Land that is
       not handed over breaks the settlement (casusBroken): the casus belli stands again.
     A computer nation takes any counter-offer at once; the scenario "Answer my casus belli" has one make its own
       (casusFromNpcAnswer, functions/fr-scenario.js).

   A ca1 op of the lever group cb, as the casus belli itself: refused where either is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caOn, caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { ledgerLoad } from './ca-ledger.js';
import { forcesGate, publicRef } from './ca-forces.js';
import { regionGrid } from './ca-bases.js';
import { capOf } from './ca-muster-day.js';
import { savedOf } from './ca-march-due.js';
import { leaveAfter, leaveRead, leaveWrite } from './alliances.js';
import { partyTo, promised } from './land.js';
import { ldPay } from './land-rules.js';
import { num } from './war-rules.js';
import { regionMs } from './forbidden.js';
import { CASUS_KIND, casusBroken, casusBrokeWar, casusKept, casusOpen, casusRef, casusSet, dealRef, isNpc, settledDue } from './ca-casus-due.js';
import { CAS_COL, CAS_HONOUR_DAYS, CAS_WHY, casAnswerInput, casAnswerWhy, casAside, casAtWar, casDeal, casHexes, casLess, casList, casOfKind, casOpened, casPay, casTaken } from './ca-casus-core.js';
import { warEnded, warRead, warSet } from './ca-war-due.js';
import { chanBack, chanEnd, chanLeave, chanSay, chanWith } from './ca-chan.js';

export const CASUS_ANSWER = 'caCasusAns';
const DAY = 86400000;
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_cas_bad' ? 'invalid-argument' : 'failed-precondition', CAS_WHY[code] || 'That cannot be done.', { code, ...extra });
const bare = m => JSON.stringify(m.map(({ nm: _n, ...x }) => x));

/* the alliances a nation is in, from its seats (allyOf/{id}, functions/alliances.js) */
function seatsOf(s) {
  if (!s || !s.exists) return [];
  const d = s.data();
  return [...Object.values(plain(d.s) ? d.s : {}), ...Object.values(plain(d.w) ? d.w : {}).flat(), d.a].filter(x => typeof x === 'string' && x);
}
/* the reparations of share % set aside in a saved record under key, held to the stock saved with it: what is there now and
   what was set aside, together, are what there was. all: the keys of both answers (casAside): what a counter-offer set
   aside is the giver's still, and comes back to it when it gives in. A hundredth less is let through: the stock grows
   between the two. → {res: n}, or null when too little is set aside */
function payOf(n, key, all, share) {
  const L = (Array.isArray(n && n.lne) ? n.lne : []).filter(x => x && all.includes(x.id)).map(x => ({ id: x.id, r: ldPay(x.r) || {} })), r = (L.find(x => x.id === key) || {}).r || {};
  const st = [plain(n && n.stock) ? n.stock : {}, ...L.map(x => x.r)], want = casPay(Object.fromEntries([...new Set(st.flatMap(Object.keys))].map(k => [k, st.reduce((s, x) => s + num(x[k]), 0)])), share);
  return Object.entries(want).every(([k, v]) => num(r[k]) >= v - Math.max(1, v * 0.01)) ? r : null;
}

/* one answer, in the caller's transaction: reads, then writes. uid: who answers, a player or a computer nation. cv: the map's
   version its page numbers hexes by, for the land deal. → {ok, casus, dup?, gone: an alliance it was the last to leave} */
export async function casusAnswer(tx, db, { uid, reg, parts, q, cv = 0, now = Date.now(), dueAdd, dueDrop }) {
  /* who answers has opened the game, whether its page has said so (civic op caCasusSee, #841) or not: its time runs from now */
  const s = await tx.get(casusRef(db, q.id)), was = s.exists ? { ...s.data(), id: q.id } : null, c = was && uid === was.d ? casOpened(was, now) : was, ms = x => regionMs(reg, x);
  if (!c || c.reg !== reg) throw refuse('ca_cas_stale');
  const take = q.a === 'take', offer = q.a === 'offer', no = q.a === 'no', mine = uid === (take ? c.u : c.d);
  if (no && (uid === c.d ? c.no : uid === c.u && c.o && c.o.no)) return { ok: true, dup: true, casus: c };
  if (mine && !offer && c.st === 'gave' && (c.g.o === true) === take) return { ok: true, dup: true, casus: c };
  if (mine && offer && c.st === 'on' && c.o && bare(c.o.m) === bare(q.m)) return { ok: true, dup: true, casus: c };
  /* the war it led to, while that is on (#844) */
  const W = c.st !== 'on' && q.a === 'give' ? await warRead(tx, db, reg, c.u, c.d, parts) : null, atWar = casAtWar(c, W, now);
  const why = casAnswerWhy(c, uid, q.a, now, W);
  if (why) throw refuse(why);
  if (no) return refused(tx, db, { c, was, uid, reg, parts, now, dueAdd, dueDrop });
  const cut = offer ? casLess(c.m, q.m) : take ? c.o.m : c.m;
  if (!cut) throw refuse('ca_cas_less');
  const m = cut.map(x => ({ ...(casOfKind(c.m, x.k) || {}), ...x }));
  /* the two nations as they are saved: both still the ones it was sent between */
  const ids = [c.u, c.d].filter(id => !isNpc(id)), rec = new Map((await tx.getAll(...ids.map(id => db.doc('nations/' + id)))).map((x, i) => [ids[i], x.exists && x.get('reg') === reg ? { n: savedOf(x), nm: text(x.get('name')) } : null]));
  for (const id of ids) { const r = rec.get(id); if (!r || num(r.n.founded) > c.at) throw refuse('ca_cas_gone'); }
  const taken = atWar ? casTaken(m, W) : [], giver = rec.get(c.d), cells = casHexes(m).filter(x => !taken.includes(x)), city = ((x) => (x && !taken.includes(x.c) ? x : null))(casOfKind(m, 'city')), pay = casOfKind(m, 'pay'), trib = casOfKind(m, 'tribute'), out = casOfKind(m, 'leave');
  /* what the giver hands over is still its own. Its hexes are its game's to say: the server knows no holder */
  if (city) {
    const g = regionGrid(reg), cap = g && giver ? capOf(giver.n, g.cols, g.rows) : -1;
    if (!giver || city.c === cap || !(Array.isArray(giver.n.cities) ? giver.n.cities : []).some(y => y && y.c === city.c)) throw refuse(take ? 'ca_cas_moved' : 'ca_cas_lost');
  }
  const own = c.d + '_' + casDeal(c.id, q.a), had = c.o && c.o.l ? await tx.get(dealRef(db, c.o.l)) : null;
  let pa = {};
  if (!take && pay) { pa = giver ? payOf(giver.n, own, casAside(c.d, c.id), pay.n) : {}; if (!pa) throw refuse('ca_cas_unpaid'); }
  if (!take && cells.length) { const p = promised(await partyTo(tx, db, c.d), c.d, now, c.o && c.o.l); if (cells.some(x => p.has(x))) throw refuse('ca_cas_twice'); }
  if (take && c.o.l && !(had && had.exists && had.get('st') === 'offered')) throw refuse('ca_cas_none');
  const some = cells.length > 0 || Object.keys(pa).length > 0;
  const deal = (st, more) => ({ reg, cv: Number.isInteger(cv) && cv > 0 && cv < 1e6 ? cv : 0, k: 'deal', a: c.d, an: text(c.dn), b: c.u, bn: text(c.un), ga: cells, gb: [], pa, pb: {}, ins: null, ds: '', ro: 0, val: 0, st, t: now, x: c.x,
    f: Object.fromEntries([...rec].filter(([, r]) => num(r.n.founded) > 0).map(([id, r]) => [id, r.n.founded])), cas: c.id, ...more });

  if (offer) {
    const n = { ...casusOpen(tx, db, was, { reg, parts, now, dueAdd, dueDrop }), o: { m, at: now, ...(some ? { l: own } : {}), ...(Object.keys(pa).length ? { pay: pa } : {}) } };
    if (some) tx.create(dealRef(db, own), deal('offered'));
    casusSet(tx, db, c.id, n, now);
    chanSay(tx, db, c, 'offer', { by: c.d }, { reg, parts, now });
    return { ok: true, casus: { ...n, v: 1, t: now } };
  }

  /* settled. The honour is for a win over a stranger: not inside one alliance (as it was before the giver left one for it),
     and not again for the same pair in its days */
  const [seatU, seatD] = await tx.getAll(db.doc('allyOf/' + c.u), db.doc('allyOf/' + c.d)), theirs = new Set(seatsOf(seatD));
  const won = (await tx.get(db.collection(CAS_COL).where('p', '==', c.p).where('hon', '==', true).limit(20))).docs.some(x => x.get('reg') === reg && num(x.get('g').ok) > now - ms(CAS_HONOUR_DAYS * DAY));
  const h = !atWar && !isNpc(c.u) && !won && !seatsOf(seatU).some(a => theirs.has(a));
  const A = out && giver ? await tx.get(db.doc('alliances/' + out.a)) : null;
  const leave = A && A.exists && A.get('reg') === reg && Object.prototype.hasOwnProperty.call(A.get('mem') || {}, c.d) ? await leaveRead(tx, db, c.d, { aid: out.a }, now) : null;
  /* the wars of allies one of the two had joined with this one (#847) */
  const joined = atWar ? await Promise.all(chanWith(W).map(x => warRead(tx, db, reg, ...x.p, parts))) : [];
  const heads = cells.length && !atWar ? null : await ledgerLoad(tx, db, ids), pub = !cells.length && h ? await tx.get(publicRef(db, c.u)) : null;

  const l = take ? c.o.l || '' : some ? own : '', paid = take ? c.o.pay || {} : pa, done = cells.length ? { st: 'agreed', at: now } : { st: 'done', at: now, dt: now };
  if (take && l) tx.update(dealRef(db, l), done);
  else if (l) tx.create(dealRef(db, l), deal(done.st, done));
  if (!take && had && had.exists && had.get('st') === 'offered') tx.update(had.ref, { st: 'void', why: 'withdrawn', vt: now });
  const { o: _o, aw: _a, ...rest } = c;
  /* one that ends their war holds both for as long as its truce does (a0: until when it held before) */
  let n = { ...rest, st: 'gave', live: true, open: true, ...(atWar ? { a: Math.max(c.a, now + W.T.r) } : {}), g: { m, at: now, ...(take ? { o: true } : {}), ...(l ? { l } : {}), ...(Object.keys(paid).length ? { pay: paid } : {}), ...(trib ? { te: now + ms(trib.n * DAY) } : {}), ...(h ? { h: true } : {}), ...(atWar ? { war: true, a0: c.a } : {}), ...(taken.length ? { hd: taken } : {}) } };
  if (!cells.length) n = casusKept(tx, db, n, { reg, parts, heads, pub, o: CASUS_ANSWER, now });
  if (c.due) dueDrop(tx, db, c.due);
  n.due = dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: settledDue(n, now) || now, dep: now, u: c.u, x: c.id, now });
  casusSet(tx, db, c.id, n, now);
  /* and their war is over, by the defender's own word */
  if (atWar) warSet(tx, db, warEnded(tx, W, { t: now, w: 'give', reg, parts, heads, o: CASUS_ANSWER, now, add: e => dueAdd(tx, db, { reg, parts, now, ...e }), drop: x => dueDrop(tx, db, x) }), now);
  /* the war channel is read only from now on */
  chanEnd(tx, db, atWar ? W : c, { how: atWar ? 'give' : 'gave', o: take, reg, parts, at: now, now });
  if (atWar) chanLeave(tx, db, W, joined, { reg, parts, at: now, now });
  const gone = leave ? leaveWrite(tx, db, c.d, leave, { nm: giver.nm || c.dn, now, bar: n.a }).gone : '';
  return { ok: true, casus: { ...n, v: 1, t: now }, ...(gone ? { gone } : {}) };
}

/* what the other side asks or offers refused by nation uid, in the same transaction (casusAnswer). → as it answers */
async function refused(tx, db, { c, was, uid, reg, parts, now, dueAdd, dueDrop }) {
  const said = uid === c.d, had = !said && c.o.l ? await tx.get(dealRef(db, c.o.l)) : null;
  const n = said ? { ...casusOpen(tx, db, was, { reg, parts, now, dueAdd, dueDrop }), no: now } : { ...c, o: { ...c.o, no: now } };
  if (had && had.exists && had.get('st') === 'offered') tx.update(had.ref, { st: 'void', why: 'declined', vt: now });
  casusSet(tx, db, c.id, n, now);
  chanSay(tx, db, c, said ? 'no' : 'ofr', { by: uid }, { reg, parts, now });
  return { ok: true, casus: { ...n, v: 1, t: now } };
}

/* the other side told at once, best effort: a push, and a letter to a player who takes war letters */
async function answerTell(db, c, a, uid) {
  const to = uid === c.u ? c.d : c.u;
  if (isNpc(to)) return;
  const L = a === 'no' ? '' : casList((a === 'offer' ? c.o : c.g).m), by = uid === c.u ? c.un : c.dn;
  const say = a === 'no' ? uid === c.d ? { title: `${by} refuses your demands`, body: 'You may begin the war once its time to answer has passed. It can still accept them until then.' } : { title: `${by} refuses your counter-offer`, body: 'What you set aside for it is yours again. You can still accept its demands, until the war begins.' }
    : a === 'give' ? { title: c.g.war ? `${by} accepts your demands` : `${by} gives in to your casus belli`, body: `It will ${L}. ${c.g.war ? 'The war is over.' : 'There is no war.'}` }
    : a === 'offer' ? { title: `${by} makes you a counter-offer`, body: `It offers to ${L} instead of what you demand. Take it in the war office, or begin the war once its time to answer has passed.` }
      : { title: `${by} takes your counter-offer`, body: `You ${casList(c.g.m, true)}. There is no war.${c.g.ok ? '' : ' Your game hands the land over by itself: open it within three days.'}` };
  try { const { warWord } = await import('./letters.js'); await warWord(db, to, 'casans', { by, ...say }); } catch (e) { console.warn('ca-casus answer word', c.id, String(e && e.message).slice(0, 200)); }
}

/* civic({op: 'caCasusAns', …}) (above). auth, able: as caCasusOp's (functions/ca-casus.js). A nation that is only a guest, or
   hidden while under moderation, may still answer one: nobody is kept from a peace */
export async function casusAnswerOp(db, auth, d, able, now = Date.now()) {
  const q = casAnswerInput(d);
  if (!q) throw refuse('ca_cas_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_cas_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  const o = { reg, parts, cv: d.cv, now, dueAdd, dueDrop };
  let r = await db.runTransaction(async tx => { await able(tx, { linked: false, hidden: true }); return casusAnswer(tx, db, { ...o, uid: auth.uid, q }); });
  if (!r.dup) { await leaveAfter(db, r.gone); await answerTell(db, r.casus, q.a, auth.uid); }
  /* a computer nation takes it, whatever it is */
  if (q.a === 'offer' && isNpc(r.casus.u) && r.casus.st === 'on') {
    r = await db.runTransaction(tx => casusAnswer(tx, db, { ...o, uid: r.casus.u, q: { id: q.id, a: 'take' } }));
    if (!r.dup) await leaveAfter(db, r.gone);
  }
  return { ok: true, casus: r.casus, ...(r.dup ? { dup: true } : {}) };
}

/* a computer nation's answer to one sent to it, in the scenario: it offers an apology, and gives in where that is all that is
   demanded. In the caller's transaction → as casusAnswer */
export const casusFromNpcAnswer = (tx, db, { c, ...o }) => casusAnswer(tx, db, { ...o, uid: c.d, q: c.m.length === 1 && c.m[0].k === 'sorry' ? { id: c.id, a: 'give' } : { id: c.id, a: 'offer', m: [{ k: 'sorry' }] } });

/* ── its land deal's own steps, in the transactions of functions/land.js: the reads, then a function that writes ── */
const nothing = () => {};
async function ofDeal(tx, db, id, D) {
  const s = typeof D.cas === 'string' ? await tx.get(casusRef(db, D.cas)) : null, c = s && s.exists ? { ...s.data(), id: D.cas } : null, parts = await caParts(db);
  return c && c.st === 'gave' && !c.g.ok && c.g.l === id && caOn(c.reg, 'ca1', parts) ? { c, parts, reg: c.reg, ...(await import('./ca-resolver.js')) } : null;
}
/* handed over: the settlement is kept */
export async function dealKept(tx, db, id, D, now) {
  const K = await ofDeal(tx, db, id, D);
  if (!K) return nothing;
  const { c, parts, reg, dueAdd, dueDrop } = K, heads = await ledgerLoad(tx, db, [c.u, c.d].filter(x => !isNpc(x))), pub = c.g.h && !isNpc(c.u) ? await tx.get(publicRef(db, c.u)) : null;
  return () => {
    const n = casusKept(tx, db, c, { reg, parts, heads, pub, o: CASUS_ANSWER, now });
    if (c.due) dueDrop(tx, db, c.due);
    n.due = dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: settledDue(n, now) || now, dep: now, u: c.u, x: c.id, now });
    casusSet(tx, db, c.id, n, now);
  };
}
/* called off: the casus belli stands again. vals: the tests hand the config's numbers in; read otherwise */
export async function dealBroken(tx, db, id, D, now, vals = null) {
  const K = await ofDeal(tx, db, id, D);
  if (!K) return nothing;
  const { c, parts, reg, dueAdd, dueDrop } = K, V = vals || (await caCfgLoad()).vals;
  return () => {
    const n = casusBroken(c, now, V, x => regionMs(reg, x));
    if (c.due) dueDrop(tx, db, c.due);
    n.due = dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: n.x, dep: now, u: c.u, x: c.id, now });
    casusSet(tx, db, c.id, n, now);
    casusBrokeWar(tx, db, c, now);
    chanBack(tx, db, c, { reg, parts, now });
  };
}

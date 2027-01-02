/* A casus belli with demands, the server's half (#840; docs/ca-casus.md; ideas 326, 331 and 445 in the private design
   document). The rules are functions/ca-casus-core.js, which the game runs too; what ends one is functions/ca-casus-due.js.

     civic({op: 'caCasus', id, d, r, m}) → {ok, casus, dup?}
       A casus belli sent to nation d: reason r and one to three demands m (casInput). In one transaction the server reads
       both nations, their alliances, treaties and recruits' pact, the pair's casus belli and the sender's own standing ones,
       refuses what may not be (CAS_WHY; a nation too small or too new to attack with the sentences of
       functions/ca-power.js), and writes it, caCasus/{id}, with its times. It is sealed in the sender's army ledger (kind
       casus, 1), and a due event of kind casus ends it. Then the other side is told at once: a push and a letter
       (functions/letters.js warWord). A request sent again with the same id is answered with the one that stands (dup).
       To a computer nation: in the Forbidden Reach alone, where the update is tested. Everywhere else war with one is
       declared at once, as it was.

       Its time to answer follows the nation it is sent to (#841; casWindow, with the fade stage of functions/ca-power.js
       sidesRead): from when it next opens the game, none at all for one nobody has played for 14 days, and none is sent to
       one nobody has played for 25 (ca_cas_fade), as no war can begin with it.

     civic({op: 'caCasusSee', id}) → {ok, casus, z?}
       From the nation it was sent to: it has the game open, so its time to answer runs from now (casusOpen). From its sender:
       z, the other side's clock in minutes from UTC, read from its own record when asked for and kept nowhere. Not for a
       nation that hides its online status, nor once the casus belli is over.

     civic({op: 'caCasusAns', …}): the answer to one, giving in or a counter-offer (#842): functions/ca-casus-settle.js.

     casusWars (functions/civic.js settleSave): a save that starts a war with a player needs a casus belli of the two whose
       time to answer has passed. Whoever sent it, either side may begin the war; who may attack whom was judged when it was
       sent, and the war is noted as let through, so its marches set out (functions/ca-power.js marchBarred). Without one the
       save is refused (ca_war_casus), and the game takes the war back out of the record. casusWarNote writes it. A save that
       says its war begins without one (n.wars[d].nd) declares it so, at a price: functions/ca-undeclared.js (#843). One that
       says it joins an ally's (n.wars[d].al) needs that war instead: functions/ca-pact-war.js (#850).

   It is a ca1 op of the lever group cb (functions/ca-gate.js): refused (ca_off, ca_lever) where either is off, and a war is
   then declared as it is without it (functions/ca-power.js warDeclared). */
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_REG, caLevers, caLvOpen, caOn, caParts, caPause, caRegionOf } from './ca-gate.js';
import { caCfgGet, caCfgLoad } from './ca-config.js';
import { ledgerLoad, ledgerSeal } from './ca-ledger.js';
import { forcesGate, publicRef } from './ca-forces.js';
import { lvUntil } from './ca-leave-core.js';
import { regionGrid, regionLand } from './ca-bases.js';
import { capOf } from './ca-muster-day.js';
import { DECLARE_CODE, POWER_PART, judged, leaveOf, sidesRead, warDeclared, warNote } from './ca-power.js';
import { savedOf } from './ca-march-due.js';
import { NPC, warWithNpc } from './alliances.js';
import { npcFell } from './npc-falls.js';
import { TR_PEACE, trId, trLive, trVoid } from './treaty-rules.js';
import { rcPactUntil } from './recruit-rules.js';
import { csgCityAt, num, shielded, warOf } from './war-rules.js';
import { regionMs } from './forbidden.js';
import { nationText } from './nationtext.js';
import { askLive, askWarDue } from './ca-ask-due.js';
import { CASUS_KIND, CASUS_LEVER, casusList, casusOf, casusOpen, casusRef, casusSet, dealRef, isNpc } from './ca-casus-due.js';
import { CASUS_ANSWER, casusAnswerOp } from './ca-casus-settle.js';
import { warBegin, truceUntil } from './ca-war.js';
import { warRead } from './ca-war-due.js';
import { peaceLay } from './ca-war-core.js';
import { chanOpen, chanWar } from './ca-chan.js';
import { casusId, undeclBegin, undeclKeep, undeclMark, undeclNote, undeclTell } from './ca-undeclared.js';
import { allyBegin, allyKeep, allyMark, allyNote, allyTell } from './ca-pact-war.js';
import { CAS_CFG, CAS_COL, CAS_ID, CAS_LIVE_MAX, CAS_LOST, CAS_REASONS, CAS_WHY, casHeld, casInput, casList, casMayWar, casNdTimes, casPair, casTimes, casTribute, casWindow } from './ca-casus-core.js';

export const CASUS_OP = 'caCasus', CASUS_SEE = 'caCasusSee';
export const isCasusOp = op => op === CASUS_OP || op === CASUS_ANSWER || op === CASUS_SEE;
/* of a nation's own that the region follows, read when it sends another: those that stand, and those settled lately */
const CASUS_LIVE_READ = 40;

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const refuse = (code, extra = {}) => new HttpsError(code === 'ca_cas_bad' ? 'invalid-argument' : 'failed-precondition', CAS_WHY[code] || 'That cannot be done.', { code, ...extra });

/* a war between two records that is still on: one side's surrender ended it */
const warOn = (mine, uid, them, d, now) => { const w = warOf(mine, uid, them, d, now); return !!w && !w.surr; };

/* until when a truce holds between two nations, or 0 (#844, functions/ca-war.js truceUntil): war.truce days after any peace.
   Asked before one of them threatens or attacks the other. In the caller's transaction, before its writes; mine, them: their
   saved records */
export async function casusTruce(tx, db, { mine, uid, them, d, reg, parts, vals, now }) {
  return truceUntil({ W: await warRead(tx, db, reg, uid, d, parts), mine, uid, them, d, reg, vals, now });
}
/* a demand held to what the server knows of the other nation: hexes that are land of the region, a city of its own that is
   not its capital, an alliance it is a member of. With the city's and the alliance's own names. A refusal's code, or it */
function demandNow(x, { reg, them, cap, alliance, d }) {
  if (x.k === 'hex') { const L = regionLand(reg); return !L || x.c.every(c => L[c] === 1 || csgCityAt(them, c)) ? x : 'ca_cas_hex'; }
  if (x.k === 'city') {
    const c = (Array.isArray(them.cities) ? them.cities : []).find(y => y && y.c === x.c);
    return c && x.c !== cap ? { ...x, nm: text(c.nm, 40) } : 'ca_cas_city';
  }
  if (x.k !== 'leave') return x;
  const A = alliance && alliance.exists && alliance.get('reg') === reg ? alliance.data() : null;
  return A && ((plain(A.mem) && Object.prototype.hasOwnProperty.call(A.mem, d)) || (plain(A.npc) && Object.prototype.hasOwnProperty.call(A.npc, d))) ? { ...x, nm: text(A.name, 40) } : 'ca_cas_leave';
}

/* one sent, in the caller's transaction: reads, then writes. npc: the computer nation it is sent to ({name, …}), or null.
   → the answer */
export async function casusSend(tx, db, { uid, reg, parts, cfg, q, npc = null, now = Date.now(), dueAdd }) {
  const allied = q.m.find(x => x.k === 'leave');
  const [S, [was, seatA, seatB, rcA, rcB, ...more], held, mineOn, heads] = await Promise.all([
    sidesRead(tx, db, npc ? [uid] : [uid, q.d], { reg, now }),
    tx.getAll(casusRef(db, q.id), db.doc('allyOf/' + uid), db.doc('allyOf/' + q.d), db.doc('recruits/' + uid), db.doc('recruits/' + q.d),
      ...TR_PEACE.map(k => db.doc('treaties/' + trId(k, uid, q.d))), ...(allied ? [db.doc('alliances/' + allied.a)] : [])),
    tx.get(casusOf(db, uid, q.d)),
    tx.get(db.collection(CAS_COL).where('u', '==', uid).where('live', '==', true).limit(CASUS_LIVE_READ)),
    ledgerLoad(tx, db, [uid]),
  ]);
  const trs = more.slice(0, TR_PEACE.length), alliance = more[TR_PEACE.length] || null;
  const a = S.get(uid), b = npc ? { nm: npc.name, rec: npc } : S.get(q.d);
  if (!a) throw refuse('ca_cas_nation');
  if (was.exists) { if (was.get('u') !== uid) throw refuse('ca_cas_bad'); return { ok: true, dup: true, casus: { ...was.data(), id: q.id } }; }
  if (!b) throw refuse('ca_cas_gone');
  /* the two as they stand with the server's own peace, should there be one (#844) */
  const W = await warRead(tx, db, reg, uid, q.d, parts), { mine, them } = peaceLay(W, uid, a.rec, q.d, b.rec, now);
  if (npc ? warWithNpc(mine, q.d) : warOn(mine, uid, them, q.d, now)) throw refuse('ca_cas_war');
  if (plain(mine.policies) && mine.policies.pacifistConstitution === true) throw refuse('ca_cas_peaceful');
  const def = s => (s && s.exists && plain(s.get('s')) ? s.get('s').def : '') || '';
  if (def(seatA) && def(seatA) === def(seatB)) throw refuse('ca_cas_ally');
  const recs = { [uid]: mine, ...(npc ? {} : { [q.d]: them }) };
  if (trs.some(s => s.exists && trLive(s.data(), now) && !trVoid(s.data(), recs))) throw refuse('ca_cas_pact');
  if (Math.max(rcPactUntil(rcA, q.d, now), rcPactUntil(rcB, uid, now))) throw refuse('ca_cas_pact');
  const truce = truceUntil({ W, mine, uid, them, d: q.d, reg, vals: cfg.vals, now });
  if (truce) throw refuse('ca_cas_truce', { until: truce });
  if (!npc && shielded(them, now)) throw refuse('ca_cas_shield');
  if (!npc && CAS_LOST.includes(b.stage)) throw refuse('ca_cas_fade');
  /* nobody on leave sends one, to a computer nation either (#852); between players judged says so, below */
  if (npc && leaveOf(a, now)) throw refuse('ca_cas_away', { until: leaveOf(a, now) });
  /* its own holds it for its days; one that stands holds both */
  const open = casHeld(casusList(held).filter(c => c.reg === reg), uid, now);
  if (open) throw refuse(open.c.st === 'gave' ? 'ca_cas_settled' : 'ca_cas_again', { until: open.until, d: q.d });
  if (mineOn.docs.filter(s => s.get('reg') === reg && s.get('st') === 'on' && s.get('x') >= now).length >= CAS_LIVE_MAX) throw refuse('ca_cas_many');
  /* a protected nation is sent none: too small, or new, or the sender is (#839) */
  if (!npc) {
    const J = await judged(tx, db, { uid, d: q.d, reg, vals: cfg.vals, now, S });
    if (J.why) throw new HttpsError('failed-precondition', J.say, { code: DECLARE_CODE[J.why], d: q.d, by: J.why, ...(J.until ? { until: J.until } : {}) });
  }
  const g = regionGrid(reg), cap = g ? capOf(them, g.cols, g.rows) : -1;
  const m = q.m.map(x => demandNow(x, { reg, them, cap, alliance, d: q.d })), no = m.find(x => typeof x === 'string');
  if (no) throw refuse(no);
  const T = casTimes(cfg.vals, now, ms => regionMs(reg, ms), npc && q.nw ? 'gone' : casWindow(b.stage, !!npc));
  if (!T) throw refuse('ca_cas_unset');
  const c = { reg, p: casPair(uid, q.d), u: uid, un: text(a.nm), d: q.d, dn: text(b.nm), r: q.r, m, at: now, ...T, st: 'on', live: true, open: true, cv: cfg.v ?? null, ...(npc ? { npc: true } : {}) };
  c.due = dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: c.x, dep: now, u: uid, x: q.id, now });
  casusSet(tx, db, q.id, c, now);
  /* the two nations' war channel opens with it (#847) */
  chanOpen(tx, db, { ...c, id: q.id }, { reg, parts, now });
  ledgerSeal(tx, heads.get(uid), { reg, parts, o: CASUS_OP, entries: [{ k: 'casus', x: q.d.slice(0, 40), v: 1, r: q.id }], now });
  return { ok: true, casus: { ...c, id: q.id, v: 1, t: now } };
}

/* one a computer nation sends a test nation, in the Forbidden Reach's scenario (functions/fr-scenario.js): as casusSend, with
   demands of its own. x: the computer nation {id, name}; name: the test nation's; war: as if nobody had played the test
   nation for 14 days, so there is no time to answer and the war has begun; bare: its war has begun without one (#843).
   → {id, casus, again?} */
export async function casusFromNpc(tx, db, { x, uid, name, reg, parts, cfg, war = false, bare = false, now = Date.now(), dueAdd, dueDrop }) {
  const open = casHeld(casusList(await tx.get(casusOf(db, uid, x.id))).filter(c => c.reg === reg), x.id, now);
  if (open) return { id: open.c.id, casus: open.c, again: true };
  const was = await warRead(tx, db, reg, uid, x.id, parts);
  if (was && was.st === 'peace' && was.tu > now) throw refuse('ca_cas_truce', { until: was.tu });
  /* on leave nobody begins a war with it, a computer nation neither (#852) */
  const pub = await tx.get(publicRef(db, uid)), until = lvUntil(pub.exists ? pub.get('lv') : 0, now);
  if (until) throw refuse('ca_cas_away', { until });
  /* a war ends what one of the two asked the other, or let it (#927) */
  const asks = war || bare ? await askLive(tx, db, reg, [[x.id, uid]]) : new Set();
  const ms = t => regionMs(reg, t), T = bare ? casNdTimes(cfg.vals, now, ms) : casTimes(cfg.vals, now, ms, war ? 'gone' : 'away'), id = casusId();
  if (!T) throw refuse(bare ? 'ca_und_unset' : 'ca_cas_unset');
  const c = { reg, p: casPair(uid, x.id), u: x.id, un: text(x.name), d: uid, dn: text(name), ...(bare ? { nd: true, r: '', m: [] } : { r: 'border', m: [{ k: 'tribute', n: 14 }, { k: 'pay', n: 10 }, { k: 'sorry' }] }), at: now, ...T,
    ...(war || bare ? { st: 'war', live: bare, wt: now, wb: x.id } : { st: 'on', live: true }), open: true, cv: cfg.v ?? null, npc: true };
  c.due = dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: c.x, dep: now, u: x.id, x: id, now });
  casusSet(tx, db, id, c, now);
  chanOpen(tx, db, { ...c, id }, { reg, parts, now });
  if (war) chanWar(tx, db, { ...c, id }, { by: x.id, reg, parts, at: now, now });
  if (asks.size) dueAdd(tx, db, { reg, parts, now, ...askWarDue(x.id, uid, now) });
  if (war || bare) warBegin(tx, db, { c: { ...c, id }, t: now, was, reg, vals: cfg.vals, now, add: e => dueAdd(tx, db, { reg, parts, now, ...e }), drop: x => dueDrop(tx, db, x) });
  return { id, casus: { ...c, id } };
}

/* told at once, best effort: the game shows it anyway */
async function casusTell(db, c) {
  try {
    const { warWord } = await import('./letters.js');
    await warWord(db, c.d, 'casus', { by: c.un, nation: c.dn, at: c.w, away: c.aw === true ? c.ws : 0, gone: c.nw === true, reason: CAS_REASONS[c.r].n, demands: casList(c.m, true), from: c.u });
  } catch (e) { console.warn('ca-casus word', c.id, String(e && e.message).slice(0, 200)); }
}

/* ── its time to answer, and whose clock it runs on (#841) ── */
/* a private half's JSON as an object; {} when there is none */
const halfOf = s => { try { const n = s && s.exists ? JSON.parse(nationText(s) || 'null') : null; return plain(n) ? n : {}; } catch { return {}; } };
/* nation d's clock, in minutes from UTC (n.crz, which its own game keeps for the hours a crisis falls in); null when it is
   not known, or its player hides when they are online (dmx.on 0, as for the green dot: functions/presence.js) */
export async function casusClock(db, d) {
  const [x, o] = await db.getAll(db.doc('nationx/' + d), db.doc('nationp/' + d)), z = halfOf(x).crz, dmx = halfOf(o).dmx;
  return Number.isInteger(z) && Math.abs(z) <= 840 && !(plain(dmx) && dmx.on === 0) ? z : null;
}
/* one looked at by nation uid, one of its two, in the caller's transaction → the document as it is from now on */
export async function casusSeen(tx, db, { uid, reg, parts, id, now = Date.now(), dueAdd, dueDrop }) {
  const s = await tx.get(casusRef(db, id)), c = s.exists ? { ...s.data(), id } : null;
  if (!c || c.reg !== reg || (uid !== c.u && uid !== c.d)) throw refuse('ca_cas_stale');
  if (uid !== c.d) return c;
  const n = casusOpen(tx, db, c, { reg, parts, now, dueAdd, dueDrop });
  if (n === c) return c;
  casusSet(tx, db, id, n, now);
  return { ...n, v: 1, t: now };
}
async function casusSeeOp(db, uid, d, reg, parts, able, now) {
  const id = typeof d.id === 'string' && CAS_ID.test(d.id) ? d.id : '';
  if (!id) throw refuse('ca_cas_stale');
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  const casus = await db.runTransaction(async tx => { await able(tx, { linked: false, hidden: true }); return casusSeen(tx, db, { uid, reg, parts, id, now, dueAdd, dueDrop }); });
  const z = casus.u === uid && casus.st === 'on' && now <= casus.x && !isNpc(casus.d) ? await casusClock(db, casus.d) : null;
  return { ok: true, casus, ...(z === null ? {} : { z }) };
}

/* civic({op: 'caCasus', …}) (above). auth is the caller's (a test account's region is the Reach); able: the caller's own
   standing (functions/eligibility.js: banned, moderated, a closed region, a Registered Nation against a player), asked in
   the transaction before anything else is read */
export async function caCasusOp(db, auth, d, able, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  if (d.op === CASUS_ANSWER) return casusAnswerOp(db, auth, d, able, now);
  const see = d.op === CASUS_SEE, q = see ? null : casInput(d);
  if (!see && (!q || q.d === uid)) throw refuse('ca_cas_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_cas_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  if (see) return casusSeeOp(db, uid, d, reg, parts, able, now);
  const npc = isNpc(q.d) ? NPC.get(q.d) : null;
  if (isNpc(q.d) && (!npc || npc.reg !== reg || reg !== CA_REG || await npcFell({ get: r => r.get() }, db, reg, q.d))) throw refuse('ca_cas_gone');
  /* none is sent in a pause of the region's wars (#846) */
  const halt = await caPause(db, reg, now);
  if (halt) throw refuse('ca_cas_pause', { until: halt.x });
  const cfg = await caCfgLoad();
  for (const k of Object.values(CAS_CFG)) caCfgGet(cfg, k);
  /* the resolver imports this feature's handler, so its dueAdd is fetched when first needed */
  const { dueAdd } = await import('./ca-resolver.js');
  const r = await db.runTransaction(async tx => { await able(tx, { linked: !npc }); return casusSend(tx, db, { uid, reg, parts, cfg, q, npc, now, dueAdd }); });
  if (!r.dup && !npc) await casusTell(db, r.casus);
  return r;
}

/* ── the war ── */

/* a save that starts wars with players, in its transaction and before its writes (functions/civic.js settleSave). As
   functions/ca-power.js warDeclared, which it is where the Casus belli lever is off: a war already on starts nothing; one
   that starts needs the pair's casus belli, or the mark of one begun without (#843) or for an ally (#850). → {list: the wars let
   through, for warNote, cas: those casus belli, nd: the ones begun in either of those two ways, dueAdd: for those, begun: all of
   those wars, each with its document, for functions/ca-war.js warSaves}. Reads nothing where the part is off.
   vals, parts, lv: the tests hand them in; read otherwise */
export async function casusWars(tx, db, o) {
  const { uid, reg, before, n, ids, now = Date.now(), parts, lv } = o;
  if (!ids.length) return { list: [], cas: [] };
  const on = caOn(reg, POWER_PART, parts || null) || (!parts && caOn(reg, POWER_PART, await caParts(db)));
  if (!on || !caLvOpen(reg, CASUS_LEVER, lv || await caLevers(db))) return { list: await warDeclared(tx, db, o), cas: [] };
  const list = [], cas = [], nd = [], begun = [], own = {}, conf = async () => (o.vals ? { vals: o.vals } : caCfgLoad()), them = await tx.getAll(...ids.map(d => db.doc('nations/' + d)), { fieldMask: ['reg', 'j', 'z'] });
  for (let i = 0; i < ids.length; i++) {
    const d = ids[i], t = n.wars && plain(n.wars[d]) ? n.wars[d].t : 0;
    const foe = them[i].exists && them[i].get('reg') === reg ? savedOf(them[i]) : null, bare = undeclMark(n, d), ally = allyMark(n, d);
    /* a war the server has ended is over, though neither record may say so yet (#844) */
    const W = foe ? await warRead(tx, db, reg, uid, d, parts) : null, L = peaceLay(W, uid, before || {}, d, foe || {}, now);
    /* the mark stays as the war began: the server's word, not the page's */
    if (!foe || warOn(L.mine, uid, L.them, d, now)) { undeclKeep(n, before, d); allyKeep(n, before, d); continue; }
    const pair = casusList(await tx.get(casusOf(db, uid, d))).filter(x => x.reg === reg), c = pair.find(x => casMayWar(x, now));
    if (c || ally) undeclKeep(n, null, d);
    if (c) allyKeep(n, null, d);
    /* none, and it says so: declared without one, where that may be, and its attacker's first attack waits (ho) */
    if (!c && (bare || ally) && num(t) > 0) {
      const cfg = await conf(), truce = truceUntil({ W, mine: L.mine, uid, them: L.them, d, reg, vals: cfg.vals, now }), q = { uid, reg, d, before: before || {}, pair, truce, own, cfg, now };
      const U = ally ? await allyBegin(tx, db, { ...q, ally, parts }) : await undeclBegin(tx, db, q);
      nd.push(U); list.push({ d, t, ...(ally ? {} : { ho: U.c.w }) }); begun.push({ c: U.c, t, W });
      continue;
    }
    /* none: a nation that may not be attacked at all is refused in the protection's own words, any other for want of one */
    if (!c) await warDeclared(tx, db, { ...o, ids: [d] });
    if (!c) throw new HttpsError('failed-precondition', CAS_WHY.ca_war_casus, { code: 'ca_war_casus', d });
    /* and never while a truce of theirs holds, on a casus belli from before their last war's peace (#844) */
    const until = truceUntil({ W, mine: L.mine, uid, them: L.them, d, reg, vals: (await conf()).vals, now });
    if (until) throw refuse('ca_cas_truce', { until, d });
    if (!(num(t) > 0)) continue;
    const deal = c.o && c.o.l ? await tx.get(dealRef(db, c.o.l)) : null;
    list.push({ d, t }); begun.push({ c, t, W }); cas.push({ c, t, deal: deal && deal.exists && deal.get('st') === 'offered' ? deal.ref : null, trib: pair.filter(x => casTribute(x, now)) });
  }
  return { list, cas, begun, ...(nd.length ? { nd, dueAdd: (await import('./ca-resolver.js')).dueAdd } : {}) };
}
/* then, with its writes: the wars noted as let through, and their casus belli as spent. Their due events stand. A
   counter-offer not taken falls, with the reparations set aside for it, and so does a tribute from an earlier one (#842).
   And the wars begun without one (#843), or for an ally (#850). sf: undeclNote's. → those, to be told (begunTell) */
export function casusWarNote(tx, db, uid, { reg, parts, list, cas, nd = [], dueAdd, sf, now = Date.now() }) {
  warNote(tx, db, uid, { reg, parts, list, now });
  for (const { c, t, deal, trib } of cas) {
    casusSet(tx, db, c.id, { ...c, st: 'war', live: false, wt: Math.max(t, c.at), wb: uid }, now);
    if (deal) tx.update(deal, { st: 'void', why: 'war', vt: now });
    for (const x of trib) casusSet(tx, db, x.id, { ...x, g: { ...x.g, te: now } }, now);
  }
  return nd.map(U => (U.c.al ? allyNote : undeclNote)(tx, db, uid, U, { reg, parts, sf, now, dueAdd }));
}
export async function begunTell(db, list) { await undeclTell(db, list.filter(c => !c.al)); await allyTell(db, list.filter(c => c.al)); }

/* A casus belli in the region's resolver (#840; docs/ca-casus.md): what ends one, and the battle that settles it. Kept
   apart from the op (functions/ca-casus.js), which reads what the marches' module does, so that module can note a battle
   here. The rules are functions/ca-casus-core.js.

     CASUS_DUE, the due event's handler (functions/ca-resolver.js RES_KINDS.casus): {u: its sender, x: the casus belli}
       It falls due when its war may not begin any more (x). No war by then: it ended without a battle. A war by then: it
       falls due again when its sender is free again (a), and looks for a battle between the two since it was sent and
       before the next one of the pair was: one the
       resolver fought (bt, noted by casusFought) or one the referee logged (armies/{uid}/log). None: it ended without one
       too.
       Ended without a battle, it costs its sender: caPublic/{uid}.bl, until when it counts against its reputation
       (functions/reputation-rules.js), and a record of kind casus, 0, in its army ledger. A computer nation pays nothing.
       A nation of the two gone, founded again or moved away: void, and nobody pays. The same while the Casus belli lever
       is off here.
       One that was settled (#842, functions/ca-casus-settle.js) comes back when the time to hand its land over has passed
       (kept by then, or broken: casusKept, casusBroken), when its days are over and when its tribute is.
     casusLoad, casusFought: a battle at a march's arrival (functions/ca-march-due.js) is noted on the casus belli of its
       two nations, read with the battle's other reads. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caLevers, caLvOpen } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { ledgerOfRun, ledgerSeal } from './ca-ledger.js';
import { publicBlame, publicRef, publicWon } from './ca-forces.js';
import { nationText } from './nationtext.js';
import { regionMs } from './forbidden.js';
import { CAS_CFG, CAS_COL, CAS_ID, CAS_SETTLE, CAS_WHY, casBlame, casFor, casOpened, casOver, casPair } from './ca-casus-core.js';
import { warFell, warRef } from './ca-war-due.js';
import { warBroken } from './ca-war-core.js';
import { chanBack, chanEnd } from './ca-chan.js';
import { pauseClock } from './ca-pause-core.js';

export const CASUS_LEVER = 'cb', CASUS_KIND = 'casus';
export const casusRef = (db, id) => db.doc(CAS_COL + '/' + id);
/* a pair's casus belli that are not closed: one of each side at most, as its own holds the sender until then, those whose
   tribute is still paid, and the odd one whose last event is late */
export const casusOf = (db, a, b) => db.collection(CAS_COL).where('p', '==', casPair(a, b)).where('open', '==', true).limit(10);
export const casusList = qs => qs.docs.map(s => ({ ...s.data(), id: s.id }));
export const isNpc = id => typeof id === 'string' && id.startsWith('npc-');

/* the nation it was sent to opens the game (#841): its time to answer follows it (casOpened), and the event that ends it
   comes forward with its last day. In the caller's transaction, after its reads. → the document as it is from now on, not
   written; the same one when nothing changes */
export function casusOpen(tx, db, c, { reg, parts, now, dueAdd, dueDrop }) {
  /* in a pause of the region's wars its time to answer begins once that is over (#846) */
  const n = casOpened(c, pauseClock(c.pu, now));
  if (n === c || n.x === c.x) return n;
  if (c.due) dueDrop(tx, db, c.due);
  return { ...n, due: dueAdd(tx, db, { reg, parts, k: CASUS_KIND, at: n.x, dep: now, u: c.u, x: c.id, now }) };
}

/* battles read from a referee's log at most, when a war's casus belli runs out */
export const CASUS_LOG_MAX = 500;
const FIELDS = ['reg', 'j', 'z'];
const refuse = code => new HttpsError('failed-precondition', CAS_WHY[code] || 'That cannot be done.', { code });
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const keyOf = id => 'casus:' + id, pairKey = p => 'casusOf:' + p;
const recordOf = (s, reg) => { if (!s || !s.exists || s.get('reg') !== reg) return null; try { const n = JSON.parse(nationText(s) || 'null'); return n && typeof n === 'object' ? n : null; } catch { return null; } };
/* a casus belli without what its writer adds */
const bare = ({ id: _i, v: _v, t: _t, ...x }) => x;
export function casusSet(w, db, id, c, now) { w.set(casusRef(db, id), { ...bare(c), v: 1, t: now }); }
/* one as it stands now in the run: as an earlier event left it, else as it was read */
const nowOf = (ctx, c) => (c && ctx.state.get(keyOf(c.id))) || c;
function put(tx, ctx, c) { casusSet(tx, ctx.db, c.id, c, ctx.now); ctx.state.set(keyOf(c.id), c); }

/* a battle to be fought between two nations: their casus belli that are not closed, read once a run */
export async function casusLoad(tx, ctx, a, b) {
  const k = pairKey(casPair(a, b));
  if (ctx.state.has(k)) return;
  ctx.state.set(k, []);
  if (!isNpc(a) && !isNpc(b)) ctx.state.set(k, casusList(await tx.get(casusOf(ctx.db, a, b))).filter(c => c.reg === ctx.reg));
}
/* and once it was: the first battle of its war is noted on the one it belongs to (casFor), never on an earlier one */
export function casusFought(tx, ctx, a, b, battle, at) {
  const c = casFor((ctx.state.get(pairKey(casPair(a, b))) || []).map(x => nowOf(ctx, x)), at);
  if (!c || c.bt) return;
  put(tx, ctx, { ...c, bt: battle });
}

/* ── a settlement (#842) ── */
/* its land deal, made by the server in the giver's name (functions/land.js) */
export const dealRef = (db, id) => db.doc('land/' + id);
/* when it is looked at next: a minute after the time to hand its land over, else the end of its days, else of its tribute;
   0 when there is nothing left to come */
export function settledDue(c, now) {
  if (!c.g.ok) return c.g.at + CAS_SETTLE + 60000;
  return [c.a, c.g.te || 0].filter(t => t > now).sort((a, b) => a - b)[0] || 0;
}
/* it was kept: everything it asks has been carried out, or runs by itself as a tribute does. Sealed in both armies' ledgers
   (kind casus: 2, its demands were met; 3, it met them), and its sender has the honour where it can earn it (c.g.h).
   heads: their ledgers by nation; pub: the sender's public summary. → the document as it is from now on, not written */
export function casusKept(tx, db, c, { reg, parts, heads, pub, kept, o, now }) {
  for (const [uid, x, v] of [[c.u, c.d, 2], [c.d, c.u, 3]]) {
    const L = heads.get(uid);
    if (L) ledgerSeal(tx, L, { reg, parts, o, entries: [{ k: 'casus', x: x.slice(0, 40), v, r: c.id }], now });
  }
  const hon = c.g.h === true && !isNpc(c.u);
  if (hon) publicWon(tx, db, c.u, { reg, parts, snap: pub, kept, now });
  return { ...c, g: { ...c.g, ok: now }, ...(hon ? { hon: true } : {}) };
}
/* it was not: the land was not handed over. It stands again, with casus.stand days to begin its war, and is not answered a
   second time (brk). → the document, not written */
export function casusBroken({ g, o: _o, ...c }, now, vals, ms) {
  const x = Math.max(c.x, now + ms(num(vals && vals[CAS_CFG.stand]) * 86400000));
  return { ...c, st: 'on', live: true, open: true, brk: now, x, a: Math.max(g && num(g.a0) ? g.a0 : c.a, x) };
}

/* and when it had ended their war, the peace falls with it, and so does its truce (#844): the war may begin again */
export function casusBrokeWar(w, db, c, now, ctx) {
  if (!c.g || c.g.war !== true) return;
  w.set(warRef(db, c.u, c.d), { ...warBroken(now), t: now }, { merge: true });
  /* a run that looks at the war too (functions/ca-war-due.js) goes on from this */
  if (ctx) warFell(ctx, c.u, c.d, now);
}

/* the war between the two that began after it was sent (after its settlement was broken, for one that stands again) and before
   the next of the pair was (next): when, and by whom; null for none. A record keeps a war it once
   declared, so one ended by a peace since is found too */
function warSince(c, mine, them, next) {
  const l = [[mine && mine.wars && mine.wars[c.d], c.u], [them && them.wars && them.wars[c.u], c.d]].map(([w, by]) => ({ t: num(w && w.t), by: w && w.by === 1 ? (by === c.u ? c.d : c.u) : by }))
    .filter(w => w.t >= Math.max(c.at, num(c.brk)) && w.t < next).sort((a, b) => a.t - b.t);
  return l[0] || null;
}

export const CASUS_DUE = Object.freeze({
  n: 'a casus belli runs out',
  async load(tx, ev, ctx) {
    if (typeof ev.x !== 'string' || !CAS_ID.test(ev.x)) throw refuse('ca_cas_stale');
    const s = await tx.get(casusRef(ctx.db, ev.x)), c = s.exists ? { ...s.data(), id: ev.x } : null;
    if (!c || c.reg !== ctx.reg) throw refuse('ca_cas_stale');
    if (!ctx.state.has('cfg')) ctx.state.set('cfg', ctx.conf || await caCfgLoad());
    const { db } = ctx, ids = [c.u, c.d], [u, d] = await tx.getAll(...ids.map(id => db.doc('nations/' + id)), { fieldMask: FIELDS });
    const mine = recordOf(u, ctx.reg), them = recordOf(d, ctx.reg), lv = caLvOpen(ctx.reg, CASUS_LEVER, ctx.lv || await caLevers(db));
    /* a nation of the two gone, or founded since */
    const here = (id, n) => isNpc(id) || (!!n && !(num(n.founded) > c.at)), gone = !here(c.u, mine) || !here(c.d, them);
    /* a war or a battle after the next one of the pair was sent is that one's */
    const next = gone ? Infinity : Math.min(Infinity, ...casusList(await tx.get(casusOf(db, c.u, c.d))).filter(x => x.reg === ctx.reg && x.at > c.at).map(x => x.at));
    let logged = false;
    if (!gone && !c.bt && c.st !== 'gave' && ctx.now >= c.a) for (const [id, foe] of [[c.u, c.d], [c.d, c.u]]) {
      if (isNpc(id) || logged) continue;
      logged = (await tx.get(db.collection(`armies/${id}/log`).where('t', '>=', c.at).limit(CASUS_LOG_MAX))).docs.some(x => x.get('d') === foe && x.get('t') < next);
    }
    const pay = !isNpc(c.u), L = pay && !gone ? await ledgerOfRun(tx, ctx, c.u) : null, wait = !gone && c.st === 'gave' && !c.g.ok;
    return { c, mine, them, gone, next, lv, logged, L, pub: pay && !gone ? await tx.get(publicRef(db, c.u)) : null,
      ...(wait ? { deal: c.g.l ? await tx.get(dealRef(db, c.g.l)) : null, Ld: isNpc(c.d) ? null : await ledgerOfRun(tx, ctx, c.d) } : {}) };
  },
  run(tx, ev, { c: read, mine, them, gone, next, lv, logged, L, pub, deal, Ld }, ctx) {
    const { db, reg, parts, now } = ctx, c = nowOf(ctx, read);
    if (c.due !== ev.id || c.open !== true) throw refuse('ca_cas_stale');
    /* over: nothing more to come once its sender is free again */
    const end = (x, out) => {
      const n = { ...c, ...x, live: false, due: '', open: c.a > now && x.st !== 'void' };
      if (n.open) n.due = ctx.add(tx, { k: CASUS_KIND, at: c.a, dep: c.at, u: c.u, x: c.id });
      put(tx, ctx, n);
      return out;
    };
    /* its channel closes with it (#847); a war's closes with the war (functions/ca-war-due.js) */
    if (gone || !lv) { if (c.st === 'on') chanEnd(tx, db, c, { how: 'void', reg, parts, at: now, now }); return end({ st: 'void' }, { x: c.id, st: 'void' }); }
    if (c.st === 'gave') {
      const st = deal && deal.exists ? deal.get('st') : '';
      if (!c.g.ok && st !== 'done') {
        const b = casusBroken(c, now, ctx.state.get('cfg').vals, ms => regionMs(reg, ms));
        if (st === 'agreed') tx.update(deal.ref, { st: 'void', why: 'late', vt: now });
        casusBrokeWar(tx, db, c, now, ctx);
        chanBack(tx, db, c, { reg, parts, now });
        b.due = ctx.add(tx, { k: CASUS_KIND, at: b.x, dep: now, u: c.u, x: c.id });
        put(tx, ctx, b);
        return { x: c.id, st: 'broken' };
      }
      const n = { ...(c.g.ok ? c : casusKept(tx, db, c, { reg, parts, heads: new Map([[c.u, L], [c.d, Ld]]), pub, kept: ctx.state.get('bases:' + c.u), o: 'resolver', now })), live: c.a > now, open: casOver(c) > now, due: '' };
      if (n.open) n.due = ctx.add(tx, { k: CASUS_KIND, at: settledDue(n, now), dep: c.at, u: c.u, x: c.id });
      put(tx, ctx, n);
      return { x: c.id, st: 'gave', ...(n.open ? {} : { free: true }) };
    }
    if (c.st === 'idle' || c.st === 'done') return end({}, { x: c.id, free: true });
    const war = c.st === 'war' ? { t: c.wt, by: c.wb } : warSince(c, mine, them, next), W = war ? { st: 'war', wt: war.t, wb: war.by } : {};
    if (war && (c.bt || logged)) return end({ ...W, st: 'done' }, { x: c.id, st: 'done' });
    if (war && now < c.a) return end(W, { x: c.id, st: 'war' });
    if (!war) chanEnd(tx, db, c, { how: 'lapse', reg, parts, at: Math.min(ev.at, now), now });
    /* it ended without a battle: counted from the moment it did, however late the run */
    const bl = casBlame(ctx.state.get('cfg').vals, Math.min(ev.at, now), ms => regionMs(reg, ms));
    /* a war joined for an ally (#850) counts against nobody, battle or not: the other side began it */
    if (c.al) return end({ ...W, st: 'idle' }, { x: c.id, st: 'idle' });
    if (L) {
      ledgerSeal(tx, L, { reg, parts, o: 'resolver', entries: [{ k: 'casus', x: c.d.slice(0, 40), v: 0, r: c.id }], now });
      if (bl > now) publicBlame(tx, db, c.u, { reg, parts, snap: pub, bl, now, kept: ctx.state.get('bases:' + c.u) });
    }
    return end({ ...W, st: 'idle' }, { x: c.id, st: 'idle', ...(L && bl > now ? { bl } : {}) });
  },
});

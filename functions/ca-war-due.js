/* How a war ends, in the region's resolver (#844; docs/ca-wars.md). The rules are functions/ca-war-core.js; a war begins in
   functions/ca-war.js, and one ended by the defender meeting the demands in functions/ca-casus-settle.js.

     WAR_DUE, the due event's handler (functions/ca-resolver.js RES_KINDS.war): {u: its attacker, d: {p: the pair}}
       It falls due when the war is over as things stand (warEnd), when an offer of peace takes effect, or at once when one of
       the two offers peace or surrenders (functions/ca-war.js warSaves, functions/ca-peace.js). It sees whether another
       nation took a demanded hex (caHex), and reads what the two records say of the war. Over: the peace is sealed in both
       armies' ledgers (kind war), the truce begins and both players are told. Not over: it falls due again.
       After the peace it comes back a day later, until the two nations' own games have written the peace down, and once more
       when the truce is over.
       A nation of the two gone, founded again or moved away: the war is void. So it is when one is Dormant, or its army
       left with it since the war began (#851, functions/ca-quit.js), but then a truce stands. Whatever the two still have
       on the way against each other or on the other's land goes home (functions/ca-halt-due.js, 'gone').
       The same while the Casus belli lever is off here, but that nothing is called home; a truce stands whatever the lever.
     warBattle: a battle between the two noted on it as it is fought: one of the referee's (functions/index.js), or one at a
       march's arrival (functions/ca-march-due.js, warLoad and warFight).
     warRead, warDone: is there a war between two nations, everywhere else the server asks. The peace is the server's: it holds
       from the war's last moment, whatever the two records still say (peaceLay). Read only where Citadel Ares 1 is on */
import { HttpsError } from 'firebase-functions/v2/https';
import { caLevers, caLvOpen, caOn, caParts } from './ca-gate.js';
import { ledgerOfRun, ledgerSeal } from './ca-ledger.js';
import { holdRef } from './ca-fight.js';
import { nationText } from './nationtext.js';
import { num, peaceWaitMs, warOf } from './war-rules.js';
import { casPair } from './ca-casus-core.js';
import { quitAt } from './ca-quit-core.js';
import { quitGone, quitLoad } from './ca-quit.js';
import { peaceAsks, peaceDealId, peaceFrom, peaceStands } from './ca-peace-core.js';
import { chanEnd, chanLeave, chanWith } from './ca-chan.js';
import { PACT_KIND } from './ca-pact.js';
import { WAR_COL, WAR_ENDS, WAR_NEWS, warBroken, warFought, warLost, warPc, warPeace } from './ca-war-core.js';

export const WAR_KIND = 'war', HALT_KIND = 'halt', WAR_PART = 'ca1', WAR_LEVER = 'cb';
export const warRef = (db, a, b) => db.doc(WAR_COL + '/' + casPair(a, b));
const FIELDS = ['reg', 'j', 'z', 'ts'];
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const isNpc = id => typeof id === 'string' && id.startsWith('npc-');
const stale = () => new HttpsError('failed-precondition', 'That war is over already.', { code: 'ca_war_stale' });
const keyOf = p => 'war:' + p, overKey = p => 'warOver:' + p;
const recordOf = (s, reg) => { if (!s || !s.exists || s.get('reg') !== reg) return null; try { const n = JSON.parse(nationText(s) || 'null'); return plain(n) ? n : null; } catch { return null; } };

/* the latest war of two nations as it is kept, or null; no read at all where the part is off. parts: the caller's, when it
   has them. tx: a transaction, or anything with a get */
export async function warRead(tx, db, reg, a, b, parts) {
  if (!caOn(reg, WAR_PART, parts || null) && (parts || !caOn(reg, WAR_PART, await caParts(db)))) return null;
  const s = await tx.get(warRef(db, a, b));
  return s.exists && s.get('reg') === reg ? s.data() : null;
}
/* war W (warRead) between uid (its record mine) and d (them) is over by the server's peace, though their records may not say so
   yet. False for a war declared since, and where the two are not at war */
export function warDone(W, mine, uid, them, d, now) {
  const pc = warPc(W, now), t = Math.max(num(mine && mine.wars?.[d]?.t), num(them && them.wars?.[uid]?.t));
  return !!pc && t > 0 && t <= pc.t;
}

/* written, in the caller's transaction */
export function warSet(w, db, W, now) { w.set(warRef(db, W.a, W.d), { ...W, v: 1, t: now }); }
/* its due event moved to at. add, drop: functions/ca-resolver.js dueAdd and dueDrop, or a run's own */
export function warDue(W, at, now, add, drop) {
  if (W.due) drop(W.due);
  return { ...W, dt: at, due: add({ k: WAR_KIND, at, dep: now, u: W.a, d: { p: W.p } }) };
}
/* the war as a ceasefire has changed it (warSum): its due event moved with its end, unless that was to look at it sooner, for an
   offer of peace that takes effect */
export function warMoved(W, n, now, add, drop) {
  const at = Math.max(now, Math.min(n.x, W.dt < W.x ? W.dt : n.x));
  return at === n.dt ? n : warDue(n, at, now, add, drop);
}
/* war W is over, by a peace or void: whoever of its two waits for that to join or leave a defence pact (wl, #850) is looked at now
   (a due event of kind pact, functions/ca-pact-due.js). → W without the note */
export function warCall({ wl, ...W }, now, add) {
  for (const u of Array.isArray(wl) ? wl : []) add({ k: PACT_KIND, at: now, dep: now, u });
  return W;
}
/* a peace made at t by rule w (WAR_ENDS), in the caller's transaction and after its reads: sealed in the ledgers it has
   (heads: by nation), its truce begun, and looked at again a day later. Whatever the two still have on the way against each other
   or standing on the other's land goes home (a due event of kind halt, functions/ca-halt-due.js, #845). more: what the peace
   says of itself beside those (functions/ca-peace-core.js peaceFrom). → the war, not written */
export function warEnded(tx, W, { t, w, more, reg, parts, heads, o, now, add, drop }) {
  for (const [id, x] of [[W.a, W.d], [W.d, W.a]]) {
    const L = heads.get(id);
    if (L) ledgerSeal(tx, L, { reg, parts, o, entries: [{ k: 'war', x: x.slice(0, 40), v: WAR_ENDS[w].v, ...(W.c ? { r: W.c } : {}) }], now });
  }
  add({ k: HALT_KIND, at: now, dep: now, u: W.a, d: { p: W.p, w: 'peace', at: t } });
  return warDue(warPeace(warCall(W, now, add), t, w, more), Math.max(now, t + WAR_NEWS), now, add, drop);
}
/* the same for a peace by the offer that stands on it (#848): taken by nation ok, or by nobody, as it takes effect by itself. The
   land it hands over goes by one deal of the two (functions/land.js), marked with the war (pw), which their games carry out.
   f: when each of the two was founded, as far as the caller knows */
export function peaceMade(tx, db, W, { ok = '', f = {}, now, ...o }) {
  const po = W.po, g = po.g || [], k = peaceAsks(po) ? po.k : [], l = g.length + k.length ? peaceDealId(W, po) : '', b = po.u === W.a ? W.d : W.a, nm = u => (u === W.a ? W.an : W.dn) || '';
  if (l) tx.set(db.doc('land/' + l), { reg: W.reg, cv: po.cv || 0, k: 'deal', a: po.u, an: nm(po.u), b, bn: nm(b), ga: g, gb: k, pa: {}, pb: {}, ins: null, ds: '', ro: 0, val: 0, st: 'agreed', t: po.at, at: now, x: now, f, pw: W.p });
  return warEnded(tx, W, { ...o, now, w: 'terms', more: peaceFrom(po, ok, l) });
}

/* ── its battles ── */
/* one noted on war W, with the writes of the battle itself: u won it, at t, on hex c; took: its land passed to the winner. The
   war as it was read in the same transaction. → the war now */
export function warBattle(tx, db, W, fight, now, add, drop) {
  let n = W && warFought(W, fight);
  if (!W || n === W) return W;
  /* the land it wanted is all held now: the war is over sooner than its due event thinks */
  if (n.x < n.dt) n = warDue(n, Math.max(now, n.x), now, add, drop);
  warSet(tx, db, n, now);
  return n;
}
/* a nation of the two has fallen: its wars are over with no peace, and no truce */
export function warGone(tx, db, W, now, add, drop) { if (W.due) drop(W.due); warSet(tx, db, { ...warCall(W, now, add), st: 'void', live: false, open: false, due: '', dt: 0 }, now); }
/* at a march's arrival, in a run of the resolver */
/* the war of two nations, read once a run, before anything is written → it, or null */
export async function warLoad(tx, ctx, a, b) {
  const k = keyOf(casPair(a, b));
  if (!ctx.state.has(k)) ctx.state.set(k, await warRead(tx, ctx.db, ctx.reg, a, b, ctx.parts));
  return ctx.state.get(k);
}
/* it ended earlier in this very run, after the battle's reads */
export const warOverNow = (ctx, a, b) => ctx.state.get(overKey(casPair(a, b))) === true;
/* the war of two nations as this run has it now (warLoad read it) */
export const warNow = (ctx, a, b) => ctx.state.get(keyOf(casPair(a, b))) || null;
export function warFight(tx, ctx, a, b, fight) {
  const k = keyOf(casPair(a, b)), W = ctx.state.get(k);
  if (W) ctx.state.set(k, warBattle(tx, ctx.db, W, fight, ctx.now, e => ctx.add(tx, e), id => ctx.drop(tx, ctx.db, id)));
}

/* its truce fell earlier in this very run (functions/ca-casus-due.js casusBrokeWar) */
export function warFell(ctx, a, b, now) { const k = keyOf(casPair(a, b)), W = ctx.state.get(k); if (W) ctx.state.set(k, { ...W, ...warBroken(now) }); }

/* war W written, as the run has it from now on */
export function warKeep(tx, ctx, W) { warSet(tx, ctx.db, W, ctx.now); ctx.state.set(keyOf(W.p), W); }

/* what the two records say of it: {t, w} over since t; {none} neither knows of a war; {ends} an offer of peace takes effect
   then; {} it is on. A computer nation has no record: its enemy's says it all. st: how far each has faded {mine, foe}
   (functions/ca-quit.js quitLoad), for the wait on a peace offer one leaves unanswered */
function recordsSay(W, mine, them, now, st) {
  if (isNpc(W.a) || isNpc(W.d)) {
    const [n, foe] = isNpc(W.a) ? [them, W.a] : [mine, W.d], t = num(n.wars?.[foe]?.t), p = num(n.peace?.[foe]), s = num(n.surr?.[foe]);
    return t && s > t ? { t: s, w: 'surr' } : t && p > t ? { t: p, w: 'terms' } : {};
  }
  const decl = Math.max(num(mine.wars?.[W.d]?.t), num(them.wars?.[W.a]?.t));
  if (!decl) return { none: true };
  const w = warOf(mine, W.a, them, W.d, now, st), pA = num(mine.peace?.[W.d]), pB = num(them.peace?.[W.a]);
  if (w && w.surr) return { t: Math.max(num(mine.surr?.[W.d]), num(them.surr?.[W.a])), w: 'surr' };
  /* offered by one of the two: the other has its time to answer */
  const off = pA > decl === pB > decl ? 0 : pA > decl ? pA + peaceWaitMs(st.foe) : pB + peaceWaitMs(st.mine);
  return w ? (off ? { ends: off } : {}) : { t: off || Math.max(pA, pB), w: 'terms' };
}

export const WAR_DUE = Object.freeze({
  n: 'a war is looked at',
  async load(tx, ev, ctx) {
    const { db, reg } = ctx, p = plain(ev.d) && typeof ev.d.p === 'string' ? ev.d.p : '', [a, d] = p.split('~');
    if (!a || !d || casPair(a, d) !== p) throw stale();
    const W = await warLoad(tx, ctx, a, d);
    if (!W || W.due !== ev.id) throw stale();
    const [sa, sd] = await tx.getAll(db.doc('nations/' + W.a), db.doc('nations/' + W.d), { fieldMask: FIELDS }), [qa, qd] = await Promise.all([quitLoad(tx, ctx, W.a, sa), quitLoad(tx, ctx, W.d, sd)]);
    const mine = recordOf(sa, reg), them = recordOf(sd, reg), here = (id, n) => isNpc(id) || (!!n && !(num(n.founded) > W.at));
    const gone = !here(W.a, mine) || !here(W.d, them), L = { mine, them, gone, left: W.st === 'war' && (quitAt(qa).gone || quitAt(qd).gone || Math.max(quitGone(ctx, W.a), quitGone(ctx, W.d)) > W.at), st: { mine: qa, foe: qd }, lv: caLvOpen(reg, WAR_LEVER, ctx.lv || await caLevers(db)), lost: [], heads: new Map() };
    /* the wars of allies one of the two had joined with this one (#847) */
    if (W.st === 'war') for (const x of chanWith(W)) await warLoad(tx, ctx, ...x.p);
    if (gone || L.left || W.st !== 'war') return L;
    for (const id of [W.a, W.d]) if (!isNpc(id)) L.heads.set(id, await ledgerOfRun(tx, ctx, id));
    if (W.hex.length) L.lost = (await tx.getAll(...W.hex.map(c => holdRef(db, reg, c)))).filter(s => s.exists && s.get('ps') === true).map(s => s.data());
    return L;
  },
  run(tx, ev, { mine, them, gone, left, st, lv, lost, heads }, ctx) {
    const { db, reg, parts, now } = ctx, [a0, d0] = ev.d.p.split('~'), W = ctx.state.get(keyOf(casPair(a0, d0)));
    if (!W || W.due !== ev.id || W.open !== true) throw stale();
    /* this event is spent, whatever becomes of the war */
    const add = e => ctx.add(tx, e), drop = id => { if (id !== ev.id) ctx.drop(tx, db, id); };
    const put = n => { warSet(tx, db, n, now); ctx.state.set(keyOf(W.p), n); };
    const close = x => put({ ...warCall(W, now, add), ...x, live: false, open: false, due: '', dt: 0 });
    /* the war channel is read only from here on, and whoever of the two joined an ally's war with this one leaves it (#847) */
    const hush = (how, at) => {
      if (W.st !== 'war') return;
      chanEnd(tx, db, W, { how, reg, parts, at, now });
      for (const V of chanLeave(tx, db, W, chanWith(W).map(x => warNow(ctx, ...x.p)), { reg, parts, at, now })) ctx.state.set(keyOf(V.p), V);
    };
    if (gone || (W.st === 'war' && (left || !lv))) {
      hush('void', now); close({ st: 'void' }); ctx.state.set(overKey(W.p), true);
      if (W.st === 'war' && (gone || left)) add({ k: HALT_KIND, at: now, dep: now, u: W.a, d: { p: W.p, w: 'gone', at: now } });
      return { st: 'void', ...(left && !gone ? { left: true } : {}) };
    }
    if (W.st !== 'war') {
      if (now >= W.tu) { close({}); return { st: W.st, free: true }; }
      /* both records say peace: the region's pages need the war no longer, its two nations until the truce is over */
      const live = W.live === true && !carried(W, mine, them, now, st);
      put(warDue({ ...W, live }, live ? Math.min(W.tu, now + WAR_NEWS) : W.tu, now, add, drop));
      return { st: W.st, ...(live ? {} : { told: true }) };
    }
    /* a demanded hex a third nation took since */
    let n = W;
    for (const h of lost) n = warLost(n, h.c, h.u, num(h.t));
    /* an offer made by a card counts as one in its side's record does */
    const P = peaceStands(W, W.a, mine, W.d, them), say = recordsSay(W, P.mine, P.them, now, st);
    if (say.none) { hush('void', now); close({ st: 'void' }); ctx.state.set(overKey(W.p), true); return { st: 'void' }; }
    const own = n.x <= now && !(say.t < n.x), over = own ? { t: n.x, w: n.xw } : say.t ? { t: Math.min(now, Math.max(say.t, W.at)), w: say.w } : null;
    if (!over) {
      put(warDue(n, Math.max(now + 1000, Math.min(n.x, say.ends || Infinity)), now, add, drop));
      return { st: 'war', x: n.x };
    }
    hush(over.w, over.t);
    const by = { reg, parts, heads, o: 'resolver', now, add, drop }, f = Object.fromEntries([[W.a, mine], [W.d, them]].filter(([, x]) => x && num(x.founded) > 0).map(([u, x]) => [u, x.founded]));
    put(over.w === 'terms' && n.po && !peaceAsks(n.po) ? peaceMade(tx, db, n, { ...by, t: over.t, f }) : warEnded(tx, n, { ...over, ...by }));
    ctx.state.set(overKey(W.p), true);
    if (own && ctx.tell) ctx.tell.push({ k: WAR_KIND, W: { a: W.a, an: W.an, d: W.d, dn: W.dn, w: over.w, T: W.T, ...(W.nd || W.al ? { nd: true } : {}) } });
    return { st: 'peace', w: over.w };
  },
});
/* the two nations' own records say the war is over too */
function carried(W, mine, them, now, st) {
  if (isNpc(W.a) || isNpc(W.d)) { const [n, foe] = isNpc(W.a) ? [them, W.a] : [mine, W.d], t = num(n.wars?.[foe]?.t); return Math.max(num(n.peace?.[foe]), num(n.surr?.[foe])) >= t; }
  const w = warOf(mine, W.a, them, W.d, now, st);
  return !w || w.surr === true;
}

/* ── both players told, once the run that made the peace is done ── */
/* a span as it passes for the player: 24 hours, 7 days; four times shorter in the Forbidden Reach, whose time runs faster */
export const spanWord = ms => { const h = Math.round(ms / 360000) / 10; return h === 1 ? 'an hour' : h < 72 ? `${h} hours` : `${Math.round(h / 2.4) / 10} days`; };
/* the push message and the letter for one of the two; att: it is the attacker; nd: a war begun without a casus belli (#843),
   or beside an ally (#850), which had no demands */
export function peaceWords({ an, dn, w, T, nd }, att) {
  const foe = (att ? dn : an) || 'the other side', truce = ` A truce holds for ${spanWord(T.r)}.`;
  if (w === 'held') return att ? { title: `Your demands on ${foe} are met`, body: `You held all the land you demanded for ${spanWord(T.h)}, so the war is over and the land is yours.${truce}` }
    : { title: `The war with ${foe} is over`, body: `It held all the land it demanded for ${spanWord(T.h)}, so its demands are met and it keeps that land.${truce}` };
  if (w === 'idle') return att ? { title: `The war with ${foe} is over`, body: `Your army won no battle against it for ${spanWord(T.i)}, so the war ends with ${nd ? 'nothing gained' : 'your demands unmet'}.${truce}` }
    : { title: `You held out against ${foe}`, body: `It won no battle against you for ${spanWord(T.i)}, so the war is over${nd ? ', and each side keeps the land it holds' : ' and its demands fall'}.${truce}` };
  return { title: `The war with ${foe} is over`, body: `It lasted ${spanWord(T.m)}, the longest a war can. Each side keeps the land it holds.${truce}` };
}
/* best effort: the game shows it anyway */
export async function warTell(db, list) {
  const { warWord } = await import('./letters.js');
  for (const { W } of list) for (const [to, att] of [[W.a, true], [W.d, false]]) {
    if (isNpc(to)) continue;
    try { await warWord(db, to, 'casans', { by: att ? W.dn : W.an, ...peaceWords(W, att), lead: 'A sealed peace' }); } catch (e) { console.warn('ca-war word', to, String(e && e.message).slice(0, 200)); }
  }
}

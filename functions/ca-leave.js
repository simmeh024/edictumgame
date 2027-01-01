/* Leave, made safe: the server's half (#852; docs/ca-leave.md; ideas 450 and 270 in the private design document). The rules are
   functions/ca-leave-core.js, which the game runs too.

     civic({op: 'caLeave', a: 'ask', n})  → {ok, lv, away: {a, b}}
       Leave of n days asked for. Refused with LV_WHY: more days than the limits leave, a war or a casus belli open with anybody, a
       leave asked for or on already. It is kept in the army record (lv) and its beginning put down as a due event (kind leave). The
       page puts away in the saved record (n.away), as the holiday it is there: no edicts come, and the fade clock waits.
     civic({op: 'caLeave', a: 'end'})     → {ok, lv, away?: {a, b}}
       One that has not begun is called off; one that is on ends now, and what it had of it counts.

   The due event (LEAVE_DUE) falls when it begins, and again when it ends. It begins only if no war and no casus belli is open then
   either; otherwise it is off, and its player told (leaveTell). As it begins every division in the field is called home, every base
   is on Hold, and the public summary says until when (lv), which is how everybody else's page and every declaration know it
   (functions/ca-power.js judged). While it is on:
     - nobody begins a war with the nation and it begins none (judged, and leaveSave for a save that begins one);
     - no division of it sets out (functions/ca-march.js);
     - its days of morale pass without a change (functions/ca-upkeep.js), and its upkeep is the reserve's
       (game/parts/js/2027-01-12-ca-leave.js: the bill is the game's to charge).

   leaveSave looks at a save, in its transaction: a holiday in the record that is not its leave is not kept, where leave is the rule.

   caLeave is a ca1 op (functions/ca-gate.js CA_OPS), and every write is gated again (forcesSet, publicSet, dueAdd): nothing of it is
   read or written in a real region while Citadel Ares 1 is off, where holiday mode is as it was. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caOn, caParts, caRegionOf } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { TITLE_CFG, forceRef, forcesGate, forcesRef, forcesSet, publicKeep, publicRef, publicSet } from './ca-forces.js';
import { regionMs } from './forbidden.js';
import { BASE_COL } from './ca-fight.js';
import { marchAt } from './ca-march-core.js';
import { MARCH_COL, NATION_FIELDS, armyKey, armyLoad, callBack, keyOf, savedOf, turnHome } from './ca-march-due.js';
import { openWith } from './ca-quit-leave.js';
import { goneAt } from './ca-quit.js';
import { lvAsk, lvAskDone, lvAt, lvAway, lvBegun, lvNot, lvOf, lvOn, lvOver, lvSay } from './ca-leave-core.js';

export const LEAVE_OP = 'caLeave', LEAVE_KIND = 'leave', LEAVE_PART = 'ca1';
export const isLeaveOp = op => op === LEAVE_OP;

const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const idOk = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x) && x !== '__proto__';
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const refuse = (why, r = {}) => new HttpsError(why === 'ca_lv_bad' ? 'invalid-argument' : 'failed-precondition', lvSay({ ...r, why }), { code: why, ...(r.n ? { n: r.n } : {}) });
const stale = () => new HttpsError('failed-precondition', 'That leave is not there any more.', { code: 'ca_lv_stale' });
/* what is asked: {a: 'ask', n} or {a: 'end'}, or null */
export const leaveInput = d => (!plain(d) ? null : d.a === 'end' ? { a: 'end' } : d.a === 'ask' && Number.isInteger(d.n) ? { a: 'ask', n: d.n } : null);
/* an army record without what every document has, and with its leave as L says (none: {}) */
const put = (A, L) => { const { v: _v, t: _t, reg: _r, lv: _l, ...keep } = plain(A) ? A : {}; return { ...keep, ...(Object.keys(L).length ? { lv: L } : {}) }; };

/* the bases its summary names, when it is this region's */
const basesOf = (pub, reg) => (pub.exists && pub.get('reg') === reg && Array.isArray(pub.get('bases')) ? pub.get('bases') : []);

/* in the caller's transaction: reads, then writes → the answer */
export async function leaveRunOp(tx, db, { uid, reg, parts, cfg, q, now, dueAdd, dueDrop }) {
  forcesGate(reg, parts);
  const [nat, army, pub] = await Promise.all([tx.getAll(db.doc('nations/' + uid), { fieldMask: NATION_FIELDS }).then(l => l[0]), tx.get(forcesRef(db, uid)), tx.get(publicRef(db, uid))]);
  if (!nat.exists || nat.get('reg') !== reg) throw refuse('ca_lv_nation');
  const A = army.exists ? army.data() : {}, V = lvAt(lvOf(A), now), ms = x => regionMs(reg, x), save = L => forcesSet(tx, db, uid, { reg, parts, data: put(A, L), now });
  if (q.a === 'end') {
    if (!V.a) throw refuse('ca_lv_none');
    const on = V.on, L = on ? lvOver(cfg.vals, V, { now, ms }) : lvNot(cfg.vals, V, { w: 'off', now, ms });
    if (idOk(V.due)) dueDrop(tx, db, V.due);
    save(L);
    if (on && pub.exists) publicSet(tx, db, uid, { reg, parts, src: { ...publicKeep(pub), bases: basesOf(pub, reg), lv: 0 }, titles: cfg.vals[TITLE_CFG], now });
    return { ok: true, lv: L, ...(on ? { away: { a: V.a, b: Math.max(V.a + 1, Math.min(now, V.b)) } } : {}) };
  }
  const open = V.a ? {} : await openWith(tx, db, { uid, reg, rec: savedOf(nat), since: goneAt(A) }), r = lvAsk(cfg.vals, V, { n: q.n, now, ms, war: open.war, casus: open.casus });
  if (r.why) throw refuse(r.why, r);
  const L = lvAskDone(cfg.vals, V, { ...r, now, ms, due: dueAdd(tx, db, { reg, parts, k: LEAVE_KIND, at: r.a, dep: now, u: uid, now }) });
  save(L);
  return { ok: true, lv: L, away: { a: r.a, b: r.b } };
}

/* civic({op: 'caLeave', …}): auth is the caller's (a test account's region is the Reach) */
export async function caLeaveOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid;
  if (!uidOk(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const q = leaveInput(d);
  if (!q) throw refuse('ca_lv_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_lv_nation');
  const parts = await caParts(db);
  forcesGate(reg, parts);
  const cfg = await caCfgLoad();
  /* the resolver imports this feature's handler, so its functions are fetched when first needed */
  const { dueAdd, dueDrop } = await import('./ca-resolver.js');
  return db.runTransaction(tx => leaveRunOp(tx, db, { uid, reg, parts, cfg, q, now, dueAdd, dueDrop }));
}

/* ── it begins, and it ends (functions/ca-resolver.js RES_KINDS.leave) ── */
export const LEAVE_DUE = Object.freeze({
  n: 'a leave begins or ends',
  async load(tx, ev, ctx) {
    if (!uidOk(ev.u)) throw stale();
    const { db, reg } = ctx;
    if (!ctx.state.has('cfg')) ctx.state.set('cfg', ctx.conf || await caCfgLoad());
    await armyLoad(tx, ctx, ev.u);
    const A = ctx.state.get(armyKey(ev.u)), V = lvOf(A);
    if (!V.a || V.due !== ev.id || A.reg !== reg) throw stale();
    const pub = await tx.get(publicRef(db, ev.u));
    if (V.on) return { pub };
    const ids = [...new Set(Object.values(plain(A.div) ? A.div : {}).filter(x => plain(x) && idOk(x.mr)).map(x => x.mr))];
    const [nat, bases, mar] = await Promise.all([tx.getAll(db.doc('nations/' + ev.u), { fieldMask: NATION_FIELDS }).then(l => l[0]), tx.get(forcesRef(db, ev.u).collection(BASE_COL)),
      ids.length ? tx.getAll(...ids.map(id => forceRef(db, ev.u, MARCH_COL, id))) : []]);
    const here = nat.exists && nat.get('reg') === reg, M = mar.filter(s => s.exists && s.get('reg') === reg).map(s => ({ ...s.data(), id: s.id }));
    const open = here ? await openWith(tx, db, { uid: ev.u, reg, rec: savedOf(nat), since: goneAt(A) }) : {};
    /* what the server knows of an attack on its way, on its arrival (#856): with no war open there is none, but the record decides */
    const seen = M.filter(m => m.st === 'go' && m.k === 'at' && idOk(m.due)), arr = new Map();
    if (seen.length) (await tx.getAll(...seen.map(m => db.doc('caDue/' + m.due)))).forEach((s, i) => { if (s.exists) arr.set(seen[i].id, s.get('d')); });
    return { here, open, M, arr, pub, fall: bases.docs.filter(s => s.get('reg') === reg && s.get('so') === 'f').map(s => s.ref) };
  },
  run(tx, ev, { here, open, M, arr, pub, fall }, ctx) {
    const { db, reg, parts, now } = ctx, u = ev.u, vals = ctx.state.get('cfg').vals, ms = x => regionMs(reg, x), V = lvOf(ctx.state.get(armyKey(u)));
    if (!V.a || V.due !== ev.id) throw stale();
    const save = L => { const data = put(ctx.state.get(armyKey(u)), L); forcesSet(tx, db, u, { reg, parts, data, now }); ctx.state.set(armyKey(u), { ...data, v: 1, t: now, reg }); };
    const say = lv => { if (pub.exists || lv) publicSet(tx, db, u, { reg, parts, src: { ...publicKeep(pub), bases: basesOf(pub, reg), lv }, titles: vals[TITLE_CFG], now }); };
    if (V.on) { save(lvOver(vals, V, { now: V.b, ms })); if (pub.exists) say(0); return { on: false }; }
    /* gone, or moved to another region */
    if (!here) { save(lvNot(vals, V, { w: 'off', now, ms })); return { off: 'gone' }; }
    const w = open.war ? 'war' : open.casus ? 'casus' : '';
    if (w) {
      save(lvNot(vals, V, { w, now, ms }));
      if (ctx.tell) ctx.tell.push({ k: LEAVE_KIND, u, w, n: open[w] });
      return { off: w };
    }
    /* every division comes home: from its way, or from the hex it stands on, as when its player calls it */
    let home = 0;
    for (const m of M) if (m.st === 'go') { callBack(tx, ctx, u, { ...(ctx.state.get(keyOf(u, m.id)) || m), id: m.id }, now, LEAVE_KIND, arr.get(m.id)); home++; }
    for (const m of M) if (m.st === 'in' || m.st === 'stop') home += turnHome(tx, ctx, u, [m], marchAt(m), now, { cs: false, cb: LEAVE_KIND });
    for (const ref of fall) tx.update(ref, { so: 'h', t: now });
    save(lvBegun(vals, V, { now, ms, due: ctx.add(tx, { k: LEAVE_KIND, at: V.b, dep: V.a, u }) }));
    say(V.b);
    return { on: true, home };
  },
});
/* told once the run is done: a leave that did not begin. list: [{u, w, n}] of ctx.tell */
export async function leaveTell(db, list) {
  const { warWord } = await import('./letters.js');
  for (const { u, w, n } of list) {
    const body = w === 'war' ? `You are at war with ${n}, so your leave did not begin. Your nation can be attacked while you are away.` : `There is a casus belli open between you and ${n}, so your leave did not begin. Your nation can be attacked while you are away.`;
    try { await warWord(db, u, 'casans', { by: n, title: 'Your leave did not begin', body, lead: 'Your leave' }); } catch (e) { console.warn('ca-leave word', u, String(e && e.message).slice(0, 200)); }
  }
}

/* ── a save (functions/civic.js settleSave), in its transaction and before its writes ──
   before, n: the saved record and the new one; ids: the nations whose war entry it changes, computer nations too. n.away is put right
   where leave is the rule; a war begun on leave is refused. Reads nothing where the part is off, and nothing for a save that does
   neither */
const same = (x, y) => (plain(x) ? `${x.a}|${x.b}` : '') === (plain(y) ? `${y.a}|${y.b}` : '');
export async function leaveSave(tx, db, { uid, reg, before, n, ids, parts, now = Date.now() }) {
  const was = plain(before) ? before : {}, moved = !same(n.away, was.away), begun = ids.filter(d => plain(n.wars) && plain(n.wars[d]) && Number(n.wars[d].t) > Number(plain(was.wars) && plain(was.wars[d]) ? was.wars[d].t : 0));
  if (!moved && !begun.length) return null;
  if (!caOn(reg, LEAVE_PART, parts || null) && (parts || !caOn(reg, LEAVE_PART, await caParts(db)))) return null;
  const s = await tx.get(forcesRef(db, uid)), V = lvOf(s.exists && s.get('reg') === reg ? s.data() : null);
  if (begun.length && lvOn(V, now)) throw new HttpsError('failed-precondition', 'Your nation is on leave, so it begins no war. End your leave first.', { code: 'ca_cas_leave', d: begun[0], until: V.b });
  if (!moved) return null;
  const w = lvAway(n.away, was.away, V, now);
  if (same(w, n.away)) return null;
  if (w) n.away = w; else delete n.away;
  return { kept: w || null };
}

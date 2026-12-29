/* A warning reaches its player (#859; docs/ca-warnings.md › How it reaches the player; the rules: functions/ca-tell-core.js).

   The only thing told of is a warning the server itself has written: a real attack, in a war, that a level of the ladder has seen
   (functions/ca-warn-due.js). When one is written its run hands it on (ctx.tell), and once the run is done warnTell tells the
   nation's player: a push message on every device that asked for them (functions/letters.js), and a letter by post for a player
   who takes them (mailAccounts p.warn). The warning is read again first, so an attack that arrived or turned back in that same run
   is told to nobody. Nothing a player writes, a chat line among it, comes this way.

   What has to wait (quiet hours, letters gathered) is a due event of kind `tell` (TELL_DUE): u whom, x the march; with no x, the
   gathered letter. What is kept, and what the player chose, is one document of their own forces, caForces/{uid}/tel/me:
     on, q, z   the choices (tellChoice): the player's own, set with civic({op: 'caWarnMe', on?, q?, z?}) → {ok, me}
     p          the last push message for each attacker, for an hour
     h          the push messages held back: when each goes, by march
     l, g, gd   when the last letter went, the warnings gathered since, and when their letter goes
   Best effort, as every message of the game: the bell and the map have each warning anyway. A message is counted as sent before it
   is, so one that fails is not sent twice. Dark: every write is refused outside the Forbidden Reach while ca1 is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { forceRef, forcesGate, forcesSet } from './ca-forces.js';
import { gridOf } from './ca-fight.js';
import { marchDist } from './ca-march-core.js';
import { WARN_COL } from './ca-warnings.js';
import { nationText } from './nationtext.js';
import { regionMs } from './forbidden.js';
import { cleanPrefs } from './mail-core.js';
import { tzOk } from './almanac-core.js';
import { TELL_GAP, TELL_GATHER, TELL_KIND, TELL_NEAR, TELL_OLD, TELL_ROWS, pushWords, quietOk, tellChoice, tellGathered, tellMail, tellPush } from './ca-tell-core.js';

/* the kind of private document (functions/ca-forces.js FORCE_KINDS), and its one document */
export const TELL_COL = 'tel', TELL_ID = 'me';
export const WARN_ME_OP = 'caWarnMe';
export const isWarnMeOp = op => op === WARN_ME_OP;
/* in the game just now (functions/letters.js ONLINE) */
const ONLINE = 3 * 60000;
/* how near a city has to be for a hex to be named after it, in hexes */
const NEAR_CITY = 12;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ms = v => (fin(v) ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0);
const plays = u => typeof u === 'string' && !!u && !u.startsWith('npc-');
const text = (v, max = 60) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const recOf = s => { try { const n = s && s.exists ? JSON.parse(nationText(s) || 'null') : null; return plain(n) ? n : {}; } catch { return {}; } };

/* something held back is due: told as a warning new now is, by the same rules, once this run is done */
export const TELL_DUE = Object.freeze({
  n: 'a warning held back is told, or the gathered letter goes',
  run(tx, ev, L, ctx) { if (ev.u && ctx.tell) ctx.tell.push({ k: TELL_KIND, u: ev.u, ...(ev.x ? { x: ev.x, held: true } : {}) }); },
});

/* where a hex of nation rec's is, in words: near its nearest city, by that city's own name, or '' */
export function hexWhere(rec, c, cols) {
  let best = '', far = NEAR_CITY + 1;
  if (!(cols > 0)) return '';
  const see = (at, nm) => { if (!Number.isInteger(at) || at < 0 || !text(nm)) return; const d = marchDist(at, c, cols); if (d < far) { far = d; best = text(nm, 40); } };
  const l = rec.loc;
  if (plain(l)) see(l.r * cols + l.c, rec.capital);
  for (const x of Array.isArray(rec.cities) ? rec.cities : []) if (plain(x)) see(x.c, x.nm);
  return best && 'near ' + best;
}

/* what a run's warnings and held messages come to, for one nation u, in a transaction of its own: what is kept of it is written
   here, and what goes out is returned. fresh, held: marches; gathered: its gathered letter is due. add: adds a due event */
export async function tellOf(tx, db, { u, fresh, held, gathered: due, reg, parts, now, add }) {
  const [own, subs, acc, here] = await tx.getAll(forceRef(db, u, TELL_COL, TELL_ID), db.doc('pushSubs/' + u), db.doc('mailAccounts/' + u), db.doc('presence/' + u));
  const was = own.exists ? own.data() : {}, me = tellChoice(was), seen = here.exists ? ms(here.get('t')) : 0;
  const push = me.on && subs.exists && Array.isArray(subs.get('s')) && subs.get('s').length > 0;
  const mail = acc.exists && acc.get('ok') === true && !!acc.get('e') && cleanPrefs(acc.get('p')).warn === true;
  if (!push && !mail) return null;
  /* a held message counts once, whenever its event comes */
  const hs = plain(was.h) ? was.h : {}, back = held.filter(x => fin(hs[x])), g0 = Array.isArray(was.g) ? was.g : [], gathered = due && g0.length > 0;
  const ids = [...new Set([...fresh, ...back, ...(gathered ? g0.map(w => w.x) : [])])];
  if (!ids.length) return null;
  const live = new Map((await tx.getAll(...ids.map(x => forceRef(db, u, WARN_COL, x)))).filter(s => s.exists && s.get('reg') === reg && s.get('end') > now)
    .map(s => [s.id, { x: s.id, f: s.get('f'), c: s.get('c'), end: s.get('end'), sn: s.get('sn') }]));
  if (!gathered && !live.size) return null;
  const of = l => l.filter(x => live.has(x)).map(x => live.get(x)), span = t => regionMs(reg, t);
  const P = push ? tellPush([...new Map([...of(fresh), ...of(back)].map(w => [w.x, w])).values()], { me, now, p: was.p, near: span(TELL_NEAR), gap: span(TELL_GAP) }) : { push: [], hold: [], p: {} };
  /* letters: nothing while its player is in the game */
  const M = tellMail(mail && now - seen >= ONLINE ? of(fresh) : [], { now, l: was.l, g: gathered ? [] : g0, gather: span(TELL_GATHER) });
  const old = gathered && mail ? tellGathered(g0, { live, seen: Math.max(seen, now - span(TELL_OLD)), now }) : [], rows = [...(M.send || []).map(w => ({ ...w, past: false })), ...old].sort((a, b) => a.end - b.end);
  let names = new Map(), rec = {};
  if (P.push.length || rows.length) {
    const fs = [...new Set([...P.push.map(m => m.f), ...rows.map(w => w.f)])], [mine] = await tx.getAll(db.doc('nations/' + u), { fieldMask: ['reg', 'j', 'z'] });
    names = new Map((await tx.getAll(...fs.map(f => db.doc('nations/' + f)), { fieldMask: ['name'] })).map(s => [s.id, (s.exists && text(s.get('name'))) || 'An enemy']));
    rec = recOf(mine);
  }
  const grid = gridOf(reg), cols = grid ? grid.cols : 0, at = w => ({ ...w, where: hexWhere(rec, w.c, cols) });
  /* the messages still held: those of before that have yet to come, and the new ones, each with its event. One that is to go
     sooner than its event gets another, and what comes after it finds nothing left to tell */
  const h = Object.fromEntries(Object.entries(hs).filter(([x, t]) => fin(t) && t > now && !back.includes(x) && !fresh.includes(x)));
  for (const { x, at: t } of P.hold) { if (!(hs[x] > now && hs[x] <= t)) add(tx, { k: TELL_KIND, at: t, u, x }); h[x] = hs[x] > now ? Math.min(hs[x], t) : t; }
  let gd = !gathered && was.gd > now ? was.gd : 0;
  if (M.at !== null && !gd) { gd = M.at; add(tx, { k: TELL_KIND, at: gd, u }); }
  const g = M.g, keep = { ...(was.on === 0 ? { on: 0 } : {}), ...(was.q !== undefined ? { q: was.q } : {}), ...(me.z ? { z: me.z } : {}), ...(Object.keys(P.p).length ? { p: P.p } : {}), ...(Object.keys(h).length ? { h } : {}),
    ...(rows.length ? { l: now } : fin(was.l) ? { l: was.l } : {}), ...(g.length ? { g, ...(gd ? { gd } : {}) } : {}) };
  forcesSet(tx, db, u, { reg, parts, kind: TELL_COL, id: TELL_ID, data: keep, now });
  return {
    push: P.push.map(m => ({ ...pushWords(names.get(m.f), m.list.map(at), now, me.z), tag: 'warn-' + m.f, url: '/#map', end: Math.max(...m.list.map(w => w.end)) })),
    letter: rows.length ? { to: acc.get('e'), tok: acc.get('tok'), nation: text(rec.name), z: me.z, first: !!M.send, more: Math.max(0, rows.length - TELL_ROWS),
      rows: rows.slice(0, TELL_ROWS).map(at).map(w => ({ by: names.get(w.f), where: w.where, end: w.end, past: w.past })) } : null,
  };
}

/* what the runs of the resolver handed on, once they are done. list: {u, x?, held?}; add: the resolver's dueAdd, bound to its region.
   Each nation by itself: one that fails keeps nobody else waiting */
export async function warnTell(db, list, { reg, parts, now = Date.now(), add }) {
  const by = new Map();
  for (const t of list) {
    if (!plays(t.u)) continue;
    if (!by.has(t.u)) by.set(t.u, { fresh: [], held: [], gathered: false });
    const e = by.get(t.u);
    if (!t.x) e.gathered = true; else (t.held ? e.held : e.fresh).push(t.x);
  }
  for (const [u, e] of by) {
    try {
      const out = await db.runTransaction(tx => tellOf(tx, db, { u, ...e, reg, parts, now, add }));
      if (!out) continue;
      const { pushTo, warnMail } = await import('./letters.js');
      /* one that is delivered after the attack has come tells nothing: it is kept for no longer than that */
      for (const { end, ...m } of out.push) await pushTo(db, u, m, { ttl: Math.max(30, Math.round((end - now) / 1000)), urgency: 'high' }).catch(err => console.warn('ca-warn push', u, String(err && err.message).slice(0, 200)));
      if (out.letter) await warnMail(db, { ...out.letter, now });
    } catch (err) { console.warn('ca-warn tell', u, String(err && err.message).slice(0, 200)); }
  }
}

/* civic({op: 'caWarnMe', on?, q?, z?}) → {ok, me}: what the player chose, and the time zone of their device. Only what is named
   changes, and with nothing named nothing is written. on: whether warnings are pushed; q: [from, to], whole hours, or 0 for no quiet hours */
export async function caWarnMeOp(db, auth, d, now = Date.now()) {
  const uid = auth && auth.uid, bad = () => new HttpsError('invalid-argument', 'That is not a choice of warnings.', { code: 'ca_warn_bad' });
  if (typeof uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { on, q, z } = d || {};
  if (on !== undefined && typeof on !== 'boolean' || q !== undefined && q !== 0 && !quietOk(q) || z !== undefined && !tzOk(z)) throw bad();
  const reg = await caRegionOf(db, auth);
  if (!reg) throw new HttpsError('failed-precondition', 'Found a nation first.', { code: 'ca_warn_nation' });
  const parts = await caParts(db);
  forcesGate(reg, parts);
  return db.runTransaction(async tx => {
    const s = await tx.get(forceRef(db, uid, TELL_COL, TELL_ID)), { v: _v, t: _t, reg: _r, ...was } = s.exists ? s.data() : {}, data = { ...was };
    if (on !== undefined) { if (on) delete data.on; else data.on = 0; }
    if (q !== undefined) data.q = q === 0 ? 0 : [...q];
    if (z !== undefined) data.z = z;
    if (on === undefined && q === undefined && z === undefined) return { ok: true, me: tellChoice(data) };
    forcesSet(tx, db, uid, { reg, parts, kind: TELL_COL, id: TELL_ID, data, now });
    return { ok: true, me: tellChoice(data) };
  });
}

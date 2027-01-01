/* The army ledger of Operation Citadel Ares (#789; docs/ca-ledger.md; ideas 431 and 108).

   Every change to a nation's forces is an entry the server seals, with the server's time: every unit built, bought, got
   as aid, lost, sold, given as aid or disbanded, and every refit; every base and post level, minefield and charge; every
   section upgrade, phase, course and edict outcome. Unit counts are worked out from it alone:
       count = built + bought + got − lost − sold − given − disbanded ± refits
   and the referee (#791) and the resolver (#792) will read them from here, never from the browser. Players cannot write
   it (firestore.rules: its nation and admins read it, nobody writes it).

   Where it lives, in the database of whoever calls (functions/db.js: a Forbidden Reach test nation's in the Reach's):
     caLedger/{uid}           the head: everything the referee needs, in one small document
                                {v, n, t, h, p, pn, u, lv}
                                n   the last entry's number (1, 2, 3 …); h its seal; t its time (ms, the server's)
                                p   the page the next entry goes to, with pn entries in it already
                                u   {<model>: {<mark>: {b, y, g, l, s, a, d, ri, ro}}}: each counter of each model and
                                    mark, non-zero ones only (never one entry per soldier: counts per model and mark)
                                lv  {<kind>: {<subject>: <value>}}: the latest base and post levels, mines and charges
     caLedger/{uid}/p/{page}  {e: [entry, …]}: the entries, oldest first, LEDGER_PAGE to a page (page 0, 1, 2 …)
   An entry is {n, t, k, o, h, …its kind's fields, r?}: its number, time and kind, what sealed it (o: the op or job),
   its seal, and a reference to what it came from (r: a battle, a sale, an aid shipment). Its seal is the first 16 hex of
   sha256(the seal before it, then the entry), so an entry changed, dropped or put in later breaks every seal after it
   (ledgerVerify).

   For a builder (docs/ca-ledger.md › For a builder):
     - in a transaction of your own: ledgerLoad(tx, db, [uids]) with your other reads, then ledgerSeal(tx, L.get(uid),
       {reg, parts, o, entries}) with your writes. Several nations, or several seals of one nation, in one transaction;
     - on its own: ledgerAppend(db, {uid, reg, o, entries}), one transaction;
     - read the counts with ledgerCount(head, model, mark) and ledgerCounts(head); the levels with head.lv;
     - a new kind of entry goes into LEDGER_KINDS: it is added, never renamed (its key is stored in every entry).
   Every seal refuses (ca_off) outside the Forbidden Reach while ca1 is off, so nothing is written in a real region
   before the part goes live; an entry that takes away more units than there are is refused (ca_ledger_short), and so
   is anything malformed (ca_ledger_bad).

   Reads and writes: a seal reads the head once and writes it and one page (two pages when it fills one), however many
   entries it seals (at most LEDGER_BATCH). Reading the counts is one read of the head. */
import { createHash } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { caOn, caParts } from './ca-gate.js';

export const CA_LEDGER = 'caLedger';
export const LEDGER_PAGE = 500;
export const LEDGER_BATCH = 100;
export const LEDGER_PART = 'ca1';
const MAX_COUNT = 1e6, MAX_MARK = 999, MAX_LEVEL = 1e6;

/* the unit counters, and how each moves a count */
export const LEDGER_COUNTERS = Object.freeze({ b: 1, y: 1, g: 1, ri: 1, l: -1, e: -1, s: -1, a: -1, d: -1, ro: -1 });
/* the kinds of entry. A kind's key is stored in every entry of it: a kind is added, never renamed.
     unit    the units of one model and mark: {m, mk, c}, c units, moving counter `ctr`
     refit   c units of a model refitted from mark mk to mark to: {m, mk, to, c}
     level   the latest value of a subject, kept in the head (head.lv[kind][x] = v): {x, v}; v 0 takes it away
     record  kept in the pages alone: {x, v, m?} */
export const LEDGER_KINDS = Object.freeze({
  build: Object.freeze({ type: 'unit', ctr: 'b', n: 'built' }),
  buy: Object.freeze({ type: 'unit', ctr: 'y', n: 'bought', ref: true }),
  get: Object.freeze({ type: 'unit', ctr: 'g', n: 'received as aid', ref: true }),
  lose: Object.freeze({ type: 'unit', ctr: 'l', n: 'lost' }),
  /* units that deserted a base whose morale was too low (functions/ca-upkeep.js, #804): gone, but no loss in battle */
  desert: Object.freeze({ type: 'unit', ctr: 'e', n: 'deserted' }),
  sell: Object.freeze({ type: 'unit', ctr: 's', n: 'sold', ref: true }),
  give: Object.freeze({ type: 'unit', ctr: 'a', n: 'given as aid', ref: true }),
  disband: Object.freeze({ type: 'unit', ctr: 'd', n: 'disbanded' }),
  refit: Object.freeze({ type: 'refit', n: 'refitted' }),
  base: Object.freeze({ type: 'level', n: 'base level' }),
  bld: Object.freeze({ type: 'level', n: 'base building level' }),
  post: Object.freeze({ type: 'level', n: 'post level' }),
  mine: Object.freeze({ type: 'level', n: 'minefield' }),
  charge: Object.freeze({ type: 'level', n: 'charge' }),
  upgrade: Object.freeze({ type: 'record', n: 'section upgrade' }),
  phase: Object.freeze({ type: 'record', n: 'phase' }),
  course: Object.freeze({ type: 'record', n: 'course' }),
  edict: Object.freeze({ type: 'record', n: 'edict outcome' }),
  /* a division formed, its units moved or the division disbanded (functions/ca-divisions.js, #800): {x: the division,
     v: form, move or disband, m?: the model moved} */
  div: Object.freeze({ type: 'record', n: 'division change' }),
  /* a division raised a readiness grade (functions/ca-ready.js, #802): {x: the division, v: its new grade, 2 to 5} */
  ready: Object.freeze({ type: 'record', n: 'readiness grade' }),
  /* a division's commander promoted (functions/ca-cmd.js, #801): {x: the division, v: the new rank's officer code, 6 to 9} */
  cmd: Object.freeze({ type: 'record', n: 'commander promoted' }),
  /* a division's drill done (functions/ca-drill.js, #805): {x: the division, v: the experience each battalion below Veteran
     gained, in thousandths of a band} */
  drill: Object.freeze({ type: 'record', n: 'drill' }),
  /* an order for units placed, or called off (functions/ca-order.js, #819): {x: the order, v: its units, m: the model};
     called off, v is the units not built, below zero. Its units come in as build entries, r the order */
  order: Object.freeze({ type: 'record', n: 'unit order' }),
  /* a casus belli (functions/ca-casus.js, #840): {x: the nation it was sent to, v: 1 sent, 0 ended without a battle}, r
     its id; settled (#842): 2 its demands were met, 3 it met the other's; 4 a war begun without one (functions/ca-undeclared.js, #843);
     5 an ally's war joined (functions/ca-pact-war.js, #850) */
  casus: Object.freeze({ type: 'record', n: 'casus belli' }),
  /* a war's end (functions/ca-war-due.js, #844): {x: the other nation, v: how it ended, 1 to 6 (functions/ca-war-core.js
     WAR_ENDS)}, r the casus belli it began with */
  war: Object.freeze({ type: 'record', n: 'peace' }),
  /* a ceasefire (functions/ca-cease.js, #845): {x: the other nation, v: 1 it began, 2 this nation ended it early, 3 the other
     side did (functions/ca-cease-core.js CEASE_SEALS)} */
  cease: Object.freeze({ type: 'record', n: 'ceasefire' }),
  /* the answer to "Keep your army, or stand it down?" (functions/ca-stand.js, #809): {x: keep or down, v: the mustered units it was
     about}, r the refund's id; and what it gave back, one a material: {x: the material, v: how much}, r the same id */
  stand: Object.freeze({ type: 'record', n: 'army kept or stood down' }),
  refund: Object.freeze({ type: 'record', n: 'refund' }),
});

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const ID = /^[A-Za-z0-9_-]{1,40}$/, REF = /^[A-Za-z0-9_:-]{1,80}$/, ORIGIN = /^[A-Za-z][A-Za-z0-9]{0,31}$/;
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
/* a model or subject: a short name, never one an object already has */
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const bad = (why, i) => new HttpsError('invalid-argument', `The ledger refused entry ${i + 1}: ${why}.`, { code: 'ca_ledger_bad' });

/* a head with nothing in it: a nation with no entry yet */
export const ledgerEmpty = () => ({ v: 1, n: 0, t: 0, h: '', p: 0, pn: 0, u: {}, lv: {} });
/* a head as stored, made whole: anything missing or not what it should be is read as empty */
export function ledgerHead(d) {
  const e = ledgerEmpty();
  if (!d || typeof d !== 'object') return e;
  for (const k of ['n', 't', 'p', 'pn']) if (int(d[k], 0, Number.MAX_SAFE_INTEGER)) e[k] = d[k];
  if (typeof d.h === 'string') e.h = d.h;
  if (d.u && typeof d.u === 'object') e.u = JSON.parse(JSON.stringify(d.u));
  if (d.lv && typeof d.lv === 'object') e.lv = JSON.parse(JSON.stringify(d.lv));
  return e;
}

/* canonical JSON: keys sorted, so the same entry always gives the same seal */
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v);
export function ledgerSealOf(prev, entry) {
  const { h, ...rest } = entry;
  return createHash('sha256').update(String(prev || '') + '\n' + canon(rest)).digest('hex').slice(0, 16);
}

/* an entry as asked for, checked and cut to its kind's fields (without n, t, o and h, which the server adds) */
function clean(x, i) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw bad('not an entry', i);
  const k = x.k;
  if (typeof k !== 'string' || !has(LEDGER_KINDS, k)) throw bad('no such kind of entry', i);
  const K = LEDGER_KINDS[k], out = { k };
  if (K.type === 'unit' || K.type === 'refit') {
    if (!idOk(x.m)) throw bad('a model is a short name', i);
    if (!int(x.mk, 1, MAX_MARK)) throw bad('a mark is a whole number from 1', i);
    if (!int(x.c, 1, MAX_COUNT)) throw bad('a count is a whole number from 1', i);
    Object.assign(out, { m: x.m, mk: x.mk, c: x.c });
    if (K.type === 'refit') {
      if (!int(x.to, 1, MAX_MARK) || x.to === x.mk) throw bad('a refit goes to another mark', i);
      out.to = x.to;
    }
  } else {
    if (!idOk(x.x)) throw bad('a subject is a short name', i);
    out.x = x.x;
    if (K.type === 'level') {
      if (!int(x.v, 0, MAX_LEVEL)) throw bad('a level is a whole number from 0', i);
      out.v = x.v;
    } else {
      if (!(int(x.v, -MAX_LEVEL, MAX_LEVEL) || idOk(x.v))) throw bad('a value is a whole number or a short name', i);
      out.v = x.v;
      if (x.m !== undefined) { if (!idOk(x.m)) throw bad('a model is a short name', i); out.m = x.m; }
    }
  }
  if (x.r !== undefined) { if (typeof x.r !== 'string' || !REF.test(x.r)) throw bad('a reference is a short id', i); out.r = x.r; }
  else if (K.ref) throw bad(`${K.n} needs a reference to where they came from or went`, i);
  return out;
}

/* one entry's effect on a head's counters and levels (the head is changed in place) */
const slot = (u, m, mk) => { const a = has(u, m) ? u[m] : (u[m] = {}); return has(a, mk) ? a[mk] : (a[mk] = {}); };
function tidy(u, m, mk) {
  const a = has(u, m) ? u[m] : null, s = a && has(a, mk) ? a[mk] : null;
  if (s) for (const c of Object.keys(s)) if (!s[c]) delete s[c];
  if (s && !Object.keys(s).length) delete a[mk];
  if (a && !Object.keys(a).length) delete u[m];
}
const countOf = s => s && typeof s === 'object' ? Object.entries(LEDGER_COUNTERS).reduce((t, [c, w]) => t + w * (has(s, c) && Number.isInteger(s[c]) ? s[c] : 0), 0) : 0;
function apply(head, e, i) {
  const K = LEDGER_KINDS[e.k];
  if (K.type === 'unit') {
    const s = slot(head.u, e.m, e.mk), w = LEDGER_COUNTERS[K.ctr];
    if (w < 0 && countOf(s) < e.c) { tidy(head.u, e.m, e.mk); throw short(e, countOf(s), i); }
    s[K.ctr] = (s[K.ctr] || 0) + e.c;
    tidy(head.u, e.m, e.mk);
  } else if (K.type === 'refit') {
    const from = slot(head.u, e.m, e.mk);
    if (countOf(from) < e.c) { tidy(head.u, e.m, e.mk); throw short(e, countOf(from), i); }
    from.ro = (from.ro || 0) + e.c;
    const to = slot(head.u, e.m, e.to);
    to.ri = (to.ri || 0) + e.c;
    tidy(head.u, e.m, e.mk); tidy(head.u, e.m, e.to);
  } else if (K.type === 'level') {
    const l = has(head.lv, e.k) ? head.lv[e.k] : (head.lv[e.k] = {});
    if (e.v) l[e.x] = e.v; else delete l[e.x];
    if (!Object.keys(l).length) delete head.lv[e.k];
  }
}
function short(e, have, i) {
  return new HttpsError('failed-precondition', `The ledger refused entry ${i + 1}: ${e.c} ${e.m} mark ${e.mk} ${LEDGER_KINDS[e.k].n}, but there ${have === 1 ? 'is' : 'are'} ${have}.`, { code: 'ca_ledger_short', m: e.m, mk: e.mk, have });
}

/* the pure step: a head and the entries asked for → the next head, and each page's new entries. Sealed with the server's
   time, never earlier than the last entry's (so the ledger reads in order even if a clock steps back); one entry fails,
   none is sealed. → {head, sealed, pages: [[page, entries]]} */
export function ledgerNext(head0, entries, { now = Date.now(), o } = {}) {
  if (typeof o !== 'string' || !ORIGIN.test(o)) throw new HttpsError('invalid-argument', 'The ledger needs to know what sealed an entry.', { code: 'ca_ledger_bad' });
  if (!Array.isArray(entries) || !entries.length || entries.length > LEDGER_BATCH)
    throw new HttpsError('invalid-argument', `The ledger seals 1 to ${LEDGER_BATCH} entries at a time.`, { code: 'ca_ledger_bad' });
  const head = ledgerHead(head0), t = Math.max(Math.floor(Number(now) || 0), head.t), sealed = [], pages = [];
  entries.forEach((x, i) => {
    const e = clean(x, i);
    apply(head, e, i);
    const s = { n: head.n + 1, t, ...e, o };
    s.h = ledgerSealOf(head.h, s);
    head.n = s.n; head.h = s.h; head.t = t;
    if (head.pn >= LEDGER_PAGE) { head.p++; head.pn = 0; }
    const last = pages[pages.length - 1];
    if (last && last[0] === head.p) last[1].push(s); else pages.push([head.p, [s]]);
    head.pn++;
    sealed.push(s);
  });
  return { head, sealed, pages };
}

/* the counts: one model and mark, and every model and mark with units */
export const ledgerCount = (head, m, mk) => { const a = head && has(head.u, m) ? head.u[m] : null; return a && has(a, mk) ? countOf(a[mk]) : 0; };
export function ledgerCounts(head) {
  const out = {};
  for (const [m, a] of Object.entries(head && head.u || {})) for (const [mk, s] of Object.entries(a || {})) {
    const c = countOf(s);
    if (c) (out[m] || (out[m] = {}))[mk] = c;
  }
  return out;
}

/* the head the entries make, from nothing, and whether the stored head and every seal agree with them. → {ok, why?, n?} */
export function ledgerFold(entries) {
  const head = ledgerEmpty();
  (entries || []).forEach((e, i) => {
    apply(head, e, i);
    head.n = e.n; head.h = e.h; head.t = e.t;
    if (head.pn >= LEDGER_PAGE) { head.p++; head.pn = 0; }
    head.pn++;
  });
  return head;
}
export function ledgerVerify(stored, entries) {
  const L = Array.isArray(entries) ? entries : [];
  let prev = '';
  for (let i = 0; i < L.length; i++) {
    const e = L[i];
    if (!e || e.n !== i + 1) return { ok: false, n: i + 1, why: 'an entry is missing or out of order' };
    if (i && e.t < L[i - 1].t) return { ok: false, n: e.n, why: 'an entry is earlier than the one before it' };
    if (ledgerSealOf(prev, e) !== e.h) return { ok: false, n: e.n, why: 'its seal does not match' };
    prev = e.h;
  }
  let f;
  try { f = ledgerFold(L); } catch (err) { return { ok: false, why: 'the entries take away units that were not there' }; }
  const h = ledgerHead(stored);
  for (const k of ['n', 'h', 't', 'p', 'pn']) if (f[k] !== h[k]) return { ok: false, why: `the head's ${k} does not match the entries` };
  if (canon(f.u) !== canon(h.u)) return { ok: false, why: 'the head’s unit counters do not match the entries' };
  if (canon(f.lv) !== canon(h.lv)) return { ok: false, why: 'the head’s levels do not match the entries' };
  return { ok: true };
}

/* ── the store ── */
export const ledgerRef = (db, uid) => db.doc(CA_LEDGER + '/' + uid);
const pageRef = (db, uid, p) => db.doc(CA_LEDGER + '/' + uid + '/p/' + p);
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);

/* refused (ca_off) outside the Forbidden Reach while ca1 is off: nothing is sealed in a real region before go-live */
export function ledgerGate(reg, parts) {
  if (!caOn(reg, LEDGER_PART, parts)) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
}

/* in a transaction: the heads, read with the transaction's other reads. → Map uid → {db, uid, ref, head} */
export async function ledgerLoad(tx, db, uids) {
  const list = [...new Set(uids)];
  if (!list.length || !list.every(uidOk)) throw new HttpsError('invalid-argument', 'The ledger needs a nation.', { code: 'ca_ledger_bad' });
  const refs = list.map(u => ledgerRef(db, u)), snaps = await tx.getAll(...refs);
  return new Map(list.map((uid, i) => [uid, { db, uid, ref: refs[i], head: ledgerHead(snaps[i].exists ? snaps[i].data() : null) }]));
}
/* in a resolver run (functions/ca-resolver.js): one nation's head, read once and shared by every handler of the run
   (ctx.state), so two seals of one nation in one run (a base raised, a design phase sealed) follow each other.
   → {db, uid, ref, head} */
export async function ledgerOfRun(tx, ctx, uid) {
  const k = 'ledger:' + uid;
  if (ctx.pw) ctx.pw.add(uid); /* its army may change: its Military Power title is worked out again after the run (#839) */
  if (!ctx.state.has(k)) ctx.state.set(k, (await ledgerLoad(tx, ctx.db, [uid])).get(uid));
  return ctx.state.get(k);
}
/* a nation's head read by another loader in the same run (functions/ca-strength.js forcesLoad: {L}): the run keeps one, so
   what one handler seals the next one sees. The first one read is the one kept; every load comes before every write, so
   they are the same */
export function ledgerShare(ctx, uid, F) {
  const k = 'ledger:' + uid;
  if (ctx.state.has(k)) F.L = ctx.state.get(k); else ctx.state.set(k, F.L);
}
/* then, with its writes: seals the entries into one nation's ledger. L is that nation's from ledgerLoad, and keeps the
   new head, so a second seal of the same nation in the same transaction follows the first. → the sealed entries */
export function ledgerSeal(tx, L, { reg, parts, o, entries, now = Date.now() }) {
  ledgerGate(reg, parts);
  const x = ledgerNext(L.head, entries, { now, o });
  tx.set(L.ref, x.head);
  for (const [p, es] of x.pages) tx.set(pageRef(L.db, L.uid, p), { e: FieldValue.arrayUnion(...es) }, { merge: true });
  L.head = x.head;
  return x.sealed;
}
/* on its own: one transaction for one nation. parts may be left out (the switches are read, cached 30 seconds).
   → {n, sealed, head} */
export async function ledgerAppend(db, { uid, reg, parts, o, entries, now }) {
  const P = parts || await caParts(db);
  ledgerGate(reg, P);
  return db.runTransaction(async tx => {
    const L = (await ledgerLoad(tx, db, [uid])).get(uid);
    const sealed = ledgerSeal(tx, L, { reg, parts: P, o, entries, now: now ?? Date.now() });
    return { n: L.head.n, sealed, head: L.head };
  });
}

/* every entry of a nation, oldest first (for checks and the unit history): one read for the head and one a page */
export async function ledgerEntries(db, uid) {
  const s = await ledgerRef(db, uid).get(), head = ledgerHead(s.exists ? s.data() : null);
  if (!head.n) return { head, entries: [] };
  const pages = await db.getAll(...Array.from({ length: head.p + 1 }, (_, p) => pageRef(db, uid, p)));
  return { head, entries: pages.flatMap(x => x.exists && Array.isArray(x.get('e')) ? x.get('e') : []).sort((a, b) => a.n - b.n) };
}
/* a nation that is gone, or a test nation founded again: its ledger goes with it */
export async function ledgerForget(db, uid) {
  if (!uidOk(uid)) return;
  await db.recursiveDelete(ledgerRef(db, uid));
}

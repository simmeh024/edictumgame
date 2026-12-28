/* Pages kept on the server (docs/server-pages.md). The game's own script can be read by anyone, and so can this
   repository, so a page that must not be read before a player has reached it is in neither: an admin puts it on the
   server in the portal (Publishing › Pages on the server) as one file, a pack, and the server hands it out itself, to a
   nation whose saved record has reached it.

   In (default) whoever calls, no client reads or writes any of it (firestore.rules has no rule for them):
     srvPg/live       {on, v, t, by}   the switch, and the version handed out
     srvPgVer/{v}     {v, t, by, note, label, ready, parts: {name: {sha, len, n}}, rules, near}  every version ever saved;
                      rules is what the server holds a save to (spRules), near what other players may see of it
     srvPgBit/{sha_i} {d}              a part's bytes, by what they are: a version that keeps the pictures keeps no copy
     srvPgUp/{uid_i}  {s, n, t}        a pack on its way in, until it is saved
   In the caller's own database:
     srvPgTk/{uid}    {l: [{h, p, sha, x}], hs}  a player's one-time addresses (server-pages-core.js) */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { defaultDb, frDb, isTestCaller } from './db.js';
import { eligibility, nationJSON } from './eligibility.js';
import { RS_N, RS_RC, RS_LAND_MAX, rsBits, rsHas, rsCost, rsRateMax } from './research-rules.js';
import { rowResearch } from './stats-research.js';
import { SP_PARTS, SP_FMT, SP_SLICE, SP_SLICES, SP_CHUNK, SP_TTL, SP_HEADERS, SP_MISS, spPackIn, spChunks, spWhole, spMay, spToken, spUrl, spPath, spIsPath, spTickets, shaOf } from './server-pages-core.js';

export const isServerPageOp = op => op === 'spAsk';
export const SP_ADMIN_OPS = ['srvPg', 'srvPgPut', 'srvPgSave', 'srvPgUse', 'srvPgSwitch', 'srvPgLook'];
export { spIsPath };
const LIVE = 'srvPg/live', VER = 'srvPgVer', BIT = 'srvPgBit', UP = 'srvPgUp', TK = 'srvPgTk';
const text = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
/* one answer for everyone who is not to have it: it does not say why, nor that there is anything */
const nothing = () => { throw new HttpsError('not-found', 'There is nothing here yet.', { code: 'sp_none' }); };

/* the live version's record. A save asks for it often, so it may be 30 seconds old there; a player who asks for a page is
   answered by the switch as it stands (fresh), as one who may not have it must not be told anything a moment too soon */
let LIVE_AT = 0, LIVE_IS = null, RULES_IS = null;
export function spForget() { LIVE_AT = 0; LIVE_IS = null; RULES_IS = null; }
async function live(now = Date.now(), fresh = false) {
  if (!fresh && LIVE_IS && now - LIVE_AT < 30e3) return LIVE_IS;
  const db = defaultDb(), s = await db.doc(LIVE).get(), v = s.exists ? Number(s.get('v')) || 0 : 0;
  /* a version never changes once saved */
  const same = LIVE_IS && LIVE_IS.v === v && LIVE_IS.ver, ver = v && !same ? await db.doc(VER + '/' + v).get() : null;
  LIVE_IS = { on: s.exists && s.get('on') === true, v, ver: same || (ver && ver.exists ? ver.data() : null) }; LIVE_AT = now;
  return LIVE_IS;
}
/* the live version's rules as the save permit needs them ({v, on, ready, rules}), or null while there is none */
export async function spRules(now = Date.now()) {
  const L = await live(now);
  if (!L.ver) return null;
  if (!RULES_IS || RULES_IS.v !== L.v) RULES_IS = { v: L.v, rules: JSON.parse(L.ver.rules), near: JSON.parse(L.ver.near || '{}') };
  return { v: L.v, on: L.on, ready: L.ver.ready === true, rules: RULES_IS.rules, near: RULES_IS.near };
}

/* an admin's own Forbidden Reach test account, whose holder is an admin still (as functions/forbidden-tools.js) */
export async function spBoss(token) {
  if (!token || token.fra !== 1 || typeof token.frt !== 'string' || !token.frt) return false;
  try { const u = await getAuth().getUser(token.frt); return !u.disabled && u.customClaims?.admin === true; } catch { return false; }
}

/* the live pack for a caller who may be handed something of it, or nothing(): {v, ver, on, ready, rules, test, auth}. The
   caller's nation is looked at in the transaction that uses it (spReached) */
export async function spLive(auth, now = Date.now()) {
  const test = isTestCaller(auth), L = await live(now, true);
  if (!L.ver || (!test && !L.on)) nothing();
  if (!RULES_IS || RULES_IS.v !== L.v) RULES_IS = { v: L.v, rules: JSON.parse(L.ver.rules), near: JSON.parse(L.ver.near || '{}') };
  return { v: L.v, ver: L.ver, on: L.on, ready: L.ver.ready === true, rules: RULES_IS.rules, near: RULES_IS.near, test };
}
/* the caller's account and nation, once its own saved record has reached the pages, or nothing(). A read of tx */
export async function spReached(tx, who, auth, L) {
  const e = await eligibility(tx, who, { linked: false }), whole = spWhole(e.n), boss = L.test && whole ? await spBoss(auth.token) : false;
  if (!spMay({ on: L.on, ready: L.ready, test: L.test, boss, whole })) nothing();
  return e;
}

async function ticket(db, uid, p, ver, now) {
  const token = spToken(), ref = db.doc(TK + '/' + uid), add = { h: shaOf(token), p, sha: ver.parts[p].sha, n: ver.parts[p].n, x: now + SP_TTL };
  await db.runTransaction(async tx => {
    const s = await tx.get(ref), l = spTickets(s.exists ? s.get('l') : [], add, now);
    tx.set(ref, { l, hs: l.map(t => t.h), t: now });
  });
  return { url: spUrl(token), v: ver.v, x: add.x };
}

/* civic op spAsk {p}: an address for one of the live pack's pages, for a nation whose own record has reached them */
export async function serverPageOp(db, who, auth, d) {
  const p = SP_PARTS.includes(d.p) ? d.p : '';
  if (!p) nothing();
  const now = Date.now(), L = await spLive(auth, now);
  await db.runTransaction(tx => spReached(tx, who, auth, L), { readOnly: true });
  return ticket(db, who.uid, p, L.ver, now);
}

/* GET /sp/<token>.js, on the game's own address (firebase.json) through the project's one public HTTP function
   (functions/shop.js). The ticket is taken out before the page is sent, so an address works once. HEAD takes nothing */
const PARTS = new Map();
export async function spServe(req, res) {
  const token = spPath(req.path), miss = () => res.status(404).set(SP_MISS).send('');
  if (!token || req.method !== 'GET') { miss(); return; }
  try {
    const h = shaOf(token), now = Date.now();
    let t = null;
    for (const db of [defaultDb(), frDb()]) {
      const q = await db.collection(TK).where('hs', 'array-contains', h).limit(1).get().catch(e => { if (db === defaultDb()) throw e; return { docs: [] }; });
      if (!q.docs.length) continue;
      t = await db.runTransaction(async tx => {
        const s = await tx.get(q.docs[0].ref), all = s.exists && Array.isArray(s.get('l')) ? s.get('l') : [], mine = all.find(x => x && x.h === h);
        if (!mine) return null;
        const l = spTickets(all.filter(x => x !== mine), null, now);
        if (l.length) tx.set(s.ref, { l, hs: l.map(x => x.h), t: now }); else tx.delete(s.ref);
        return Number(mine.x) > now ? mine : null;
      });
      break;
    }
    if (!t) { miss(); return; }
    let buf = PARTS.get(t.sha);
    if (!buf) {
      const db = defaultDb(), bits = await db.getAll(...Array.from({ length: t.n }, (_, i) => db.doc(BIT + '/' + t.sha + '_' + i)));
      if (bits.some(b => !b.exists)) { console.error('server page: a part is missing', t.p); miss(); return; }
      buf = Buffer.concat(bits.map(b => { const d = b.get('d'); return Buffer.isBuffer(d) ? d : Buffer.from(d.toUint8Array ? d.toUint8Array() : d); }));
      PARTS.set(t.sha, buf); while (PARTS.size > 4) PARTS.delete(PARTS.keys().next().value);
    }
    res.status(200).set(SP_HEADERS).end(buf);
  } catch (e) {
    console.error('server page', e.message);
    res.status(503).set(SP_MISS).send('');
  }
}

/* ── the admin portal's page (game/lazy/srvpages.js): admins only ── */
const verRow = d => ({ v: d.v, t: d.t, by: d.by, note: d.note || '', label: d.label || '', ready: d.ready === true, near: Object.keys(JSON.parse(d.near || '{}')).length,
  parts: Object.fromEntries(SP_PARTS.map(p => [p, d.parts[p] ? { len: d.parts[p].len, sha: d.parts[p].sha.slice(0, 8) } : null])) });
const auditRow = (actor, action, target, reason) => ({ actor, action, target, reason, outcome: 'completed', at: FieldValue.serverTimestamp() });

async function pageOf(db) {
  spForget();
  const [s, vs] = await Promise.all([db.doc(LIVE).get(), db.collection(VER).orderBy('v', 'desc').limit(30).get()]);
  const rows = vs.docs.map(x => verRow(x.data())), by = [...new Set([s.exists ? s.get('by') : '', ...rows.map(r => r.by)].filter(Boolean))];
  const named = by.length ? await db.getAll(...by.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [];
  return { at: Date.now(), on: s.exists && s.get('on') === true, v: s.exists ? Number(s.get('v')) || 0 : 0, t: s.exists ? s.get('t') || 0 : 0, by: s.exists ? s.get('by') || '' : '', rows,
    names: Object.fromEntries(named.filter(x => x.exists).map(x => [x.id, text(x.get('name'), 80)])), slice: SP_SLICE, slices: SP_SLICES, fmt: SP_FMT };
}
/* a slice of a pack on its way in */
async function put(db, actor, d) {
  const n = d.n, i = d.i;
  if (!Number.isInteger(n) || n < 1 || n > SP_SLICES || !Number.isInteger(i) || i < 0 || i >= n || typeof d.s !== 'string' || !d.s || d.s.length > SP_SLICE) throw new HttpsError('invalid-argument', 'That is not a piece of a pack.');
  /* kept as bytes: a string of 700 K characters may weigh more than a document holds */
  const b = Buffer.from(d.s, 'utf8');
  if (b.length > SP_CHUNK) throw new HttpsError('invalid-argument', 'That piece of the pack is too large.');
  await db.doc(`${UP}/${actor}_${i}`).set({ s: b, n, t: Date.now() });
  return { ok: true, i };
}
const bytes = d => Buffer.isBuffer(d) ? d : Buffer.from(d && d.toUint8Array ? d.toUint8Array() : d || '');
/* the pack sent is checked and kept as a new version, and put live when asked. sha: the page's own hash of the file, so
   a piece of an earlier file never gets into this one */
async function save(db, actor, d) {
  const n = d.n;
  if (!Number.isInteger(n) || n < 1 || n > SP_SLICES) throw new HttpsError('invalid-argument', 'Send the pack first.');
  const ups = await db.getAll(...Array.from({ length: n }, (_, i) => db.doc(`${UP}/${actor}_${i}`)));
  if (ups.some(s => !s.exists || s.get('n') !== n)) throw new HttpsError('failed-precondition', 'A piece of the pack did not arrive. Choose the file again.', { code: 'sp_piece' });
  const raw = Buffer.concat(ups.map(s => bytes(s.get('s')))).toString('utf8');
  if (typeof d.sha !== 'string' || d.sha !== shaOf(raw)) throw new HttpsError('failed-precondition', 'The pack did not arrive as it was sent. Choose the file again.', { code: 'sp_piece' });
  const { pack, err } = spPackIn(raw);
  if (err) throw new HttpsError('invalid-argument', err, { code: 'sp_bad' });
  const parts = {};
  for (const p of SP_PARTS) {
    const buf = Buffer.from(pack.parts[p], 'utf8'), sha = shaOf(buf), bits = spChunks(buf);
    parts[p] = { sha, len: buf.length, n: bits.length };
    const have = await db.doc(BIT + '/' + sha + '_' + (bits.length - 1)).get();
    if (!have.exists) for (let i = 0; i < bits.length; i++) await db.doc(BIT + '/' + sha + '_' + i).set({ d: bits[i] });
  }
  const now = Date.now(), note = text(d.note, 300), use = d.use === true;
  const v = await db.runTransaction(async tx => {
    const [s, last] = await Promise.all([tx.get(db.doc(LIVE)), tx.get(db.collection(VER).orderBy('v', 'desc').limit(1))]);
    const cur = s.exists ? s.data() : { on: false, v: 0 }, v = (last.docs.length ? last.docs[0].get('v') : 0) + 1;
    tx.create(db.doc(VER + '/' + v), { v, t: now, by: actor, note, label: pack.label, ready: pack.ready, parts, rules: JSON.stringify(pack.rules), near: JSON.stringify(pack.near) });
    /* a pack that is not finished never goes to players: put live, it shuts the switch */
    if (use) tx.set(db.doc(LIVE), { on: cur.on === true && pack.ready, v, t: now, by: actor });
    tx.set(db.collection('adminAudit').doc(), auditRow(actor, 'server_pages_save', 'v' + v, note || (use ? 'A new version, put live' : 'A new version')));
    return v;
  });
  await Promise.all(ups.map(s => s.ref.delete()));
  spForget();
  return { ok: true, saved: v, page: await pageOf(db) };
}
/* an earlier version (or a newer one) handed out from now on */
async function use(db, actor, d) {
  const v = d.v;
  if (!Number.isInteger(v) || v < 1) throw new HttpsError('invalid-argument', 'Choose a version.');
  await db.runTransaction(async tx => {
    const [s, w] = await tx.getAll(db.doc(LIVE), db.doc(VER + '/' + v));
    if (!w.exists) throw new HttpsError('not-found', 'There is no such version.');
    const cur = s.exists ? s.data() : { on: false, v: 0 };
    tx.set(db.doc(LIVE), { on: cur.on === true && w.get('ready') === true, v, t: Date.now(), by: actor });
    tx.set(db.collection('adminAudit').doc(), auditRow(actor, 'server_pages_use', 'v' + v, `Version ${v} instead of ${cur.v || 'none'}`));
  });
  spForget();
  return { ok: true, page: await pageOf(db) };
}
async function flip(db, actor, d) {
  const on = d.on === true;
  await db.runTransaction(async tx => {
    const s = await tx.get(db.doc(LIVE)), cur = s.exists ? s.data() : null, w = cur && cur.v ? await tx.get(db.doc(VER + '/' + cur.v)) : null;
    if (on && (!w || !w.exists)) throw new HttpsError('failed-precondition', 'There is no version to hand out yet.', { code: 'sp_unready' });
    if (on && w.get('ready') !== true) throw new HttpsError('failed-precondition', 'This version is not finished: its pack does not say it is ready.', { code: 'sp_unready' });
    if (!cur && !on) return;
    tx.set(db.doc(LIVE), { ...cur, on, t: Date.now(), by: actor });
    tx.set(db.collection('adminAudit').doc(), auditRow(actor, 'server_pages_switch', on ? 'on' : 'off', on ? 'Handed out to nations that have reached them' : 'Handed out to nobody'));
  });
  spForget();
  return { ok: true, page: await pageOf(db) };
}
/* an admin's own look at any version's page, without a nation */
async function look(db, actor, d) {
  const p = SP_PARTS.includes(d.p) ? d.p : '', v = Number.isInteger(d.v) && d.v > 0 ? d.v : 0;
  if (!p || !v) throw new HttpsError('invalid-argument', 'Choose a page of a version.');
  const w = await db.doc(VER + '/' + v).get();
  if (!w.exists) throw new HttpsError('not-found', 'There is no such version.');
  return ticket(db, actor, p, w.data(), Date.now());
}
/* the nations furthest into the Research Programme, and when each may have the whole of it: at what it has earned a day on
   average since its laboratory opened (at), and never before (soon): at the most any nation at all can earn in a day.
   list: the Statistics page's own list (functions/stats-research.js), so nothing is counted here; the few at its top are
   read again for what they still lack */
const DAY = 86400000, RATE = rsRateMax(100, 8, Object.values(RS_RC).reduce((a, b) => a + b, 0), RS_LAND_MAX);
export function spAhead(rs, now) {
  const b = rsBits(rs.k, rs.k2);
  let cost = 0; for (let i = 0; i < RS_N; i++) if (!rsHas(b, i)) cost += rsCost(i);
  const need = Math.max(0, cost - Math.max(0, rs.bal)), day = rs.re / Math.max(1, (now - rs.i) / DAY), at = r => cost <= 0 ? 0 : r > 0 ? now + need / r * DAY : 0;
  return { n: rs.n, of: RS_N, need: Math.round(need), day: Math.round(day * 10) / 10, at: Math.round(at(day)), soon: Math.round(at(Math.max(RATE, day))) };
}
export async function serverPagesFar(db, list, now = Date.now()) {
  const top = (Array.isArray(list) ? list : []).filter(x => x && x.i > 0 && x.n > 0).slice(0, 5);
  if (!top.length) return { at: now, rows: [] };
  const docs = await db.getAll(...top.map(x => db.doc('nations/' + x.id)));
  return { at: now, rows: docs.map((s, i) => { const rs = s.exists ? rowResearch(nationJSON(s), now).rs : null; return rs && rs.i > 0 ? { id: top[i].id, name: top[i].name, reg: top[i].reg, seen: top[i].t || 0, ...spAhead(rs, now) } : null; }).filter(Boolean) };
}

export async function serverPagesAdmin(actor, d) {
  const db = defaultDb();
  if (d.op === 'srvPg') return pageOf(db);
  if (d.op === 'srvPgPut') return put(db, actor, d);
  if (d.op === 'srvPgSave') return save(db, actor, d);
  if (d.op === 'srvPgUse') return use(db, actor, d);
  if (d.op === 'srvPgSwitch') return flip(db, actor, d);
  if (d.op === 'srvPgLook') return look(db, actor, d);
  throw new HttpsError('invalid-argument', 'Unknown action.');
}

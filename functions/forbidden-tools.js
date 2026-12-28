// Tester tools (docs/forbidden-reach.md › 12; part 0, PR 12; #775): an admin's grants to a test nation in the
// Forbidden Reach, and its reset.
//
// The test nation's record is its own game's to save, as every nation's is, so nothing here writes it. A tool writes a
// grant instead, in the Reach's own database: frGrant/{test account} {g: [{id, k (the tool), …, t, by, why}]}, read by that
// account's game alone (firestore.rules) and written by the server alone. The game applies each grant once, to the
// nation that held the account when it was given (founded before t), and remembers it (n.frgd); a game open at the
// time takes it at once, one closed when next opened (game/parts/js/2026-12-11-reach-tester-tools.js, FRG_APPLY).
// The save permit (functions/civic.js) lets in what a research era grant gives, which the research rules alone would
// take back (frGiven, rsSettle's `given`).
//
// Two ways in, one check: the admin portal (adminConsole op frTool, an admin) and, inside the Reach, an admin's own
// test account (accounts op frTool, the claim fra, its holder still an admin). Every tool is refused unless its target
// is a Forbidden Reach test account with a nation in the Reach, so a real account and a real region are never touched,
// and every one is written to the audit log (adminAudit, in the real world's database, beside the role's own entries).
//
// A later part adds its own grant (a design tier, units) to FR_TOOLS here and to FRG_APPLY in the game: that is the hook.
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { randomBytes } from 'node:crypto';
import { defaultDb, frDb, isTestCaller } from './db.js';
import { RS_N, RS_TRACKS, RS_TIERS, RS_PER, rsIdx, rsPut, rsLevelMax } from './research-rules.js';
import { BLUEPRINTS, designsLoad, markNow } from './ca-designs.js';
import { ledgerAppend } from './ca-ledger.js';
import { nationText } from './nationtext.js';
import { stClean } from './server-steps-core.js';

const FR_REGION = 'forbidden';
/* the grants a test account's document keeps, newest last */
export const FR_GRANT_KEEP = 40;
/* the five materials of the stockpile (the game's RES), and the most of each, or of gold, one grant gives */
export const FR_MAT = ['food', 'timber', 'iron', 'oil', 'goods'], FR_MAT_MAX = 100000, FR_GOLD_MAX = 1000;
/* tier I units of Citadel Ares (#800): the blueprints' models (every nation holds them, functions/ca-designs.js), at the
   mark the test nation's design has now (#815: Mk 1 until a section is upgraded), and the most of each one grant gives */
export const FR_UNIT_MODELS = Object.freeze(Object.keys(BLUEPRINTS)), FR_UNIT_MAX = 500;
/* the research eras (the game's RS_ERAS): four tiers each, Foundations to Golden Age */
export const FR_ERAS = 6, FR_ERA_TIERS = 4;
/* the Research Credits 'all' gives in all, for the steps kept on the server: more than any pack's together cost */
export const FR_ALL_RC = 200000;

const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const bad = m => { throw new HttpsError('invalid-argument', m); };
const no = (code, m) => { throw new HttpsError('failed-precondition', m, { code }); };

/* each tool: what its grant carries, from what the admin sent, and its line in the audit log */
export const FR_TOOLS = Object.freeze({
  /* materials: an amount of any of the five, added to the stockpile as far as its storage allows */
  mat: Object.freeze({
    take(d) {
      const src = d && d.g && typeof d.g === 'object' ? d.g : {}, g = {};
      for (const r of FR_MAT) {
        const v = src[r];
        if (v === undefined || v === null || v === 0) continue;
        if (!Number.isInteger(v) || v < 0 || v > FR_MAT_MAX) bad(`Give between 0 and ${FR_MAT_MAX.toLocaleString('en')} of each material.`);
        g[r] = v;
      }
      if (!Object.keys(g).length) bad('Give an amount of at least one material.');
      return { g };
    },
    line: x => 'Materials: ' + FR_MAT.filter(r => x.g[r]).map(r => x.g[r] + ' ' + r).join(', '),
  }),
  /* gold bars: no storage limit */
  gold: Object.freeze({
    take(d) {
      const n = d && d.n;
      if (!Number.isInteger(n) || n < 1 || n > FR_GOLD_MAX) bad(`Give between 1 and ${FR_GOLD_MAX.toLocaleString('en')} gold bars.`);
      return { n };
    },
    line: x => `Gold: ${x.n} ${x.n === 1 ? 'bar' : 'bars'}`,
  }),
  /* the research era: every technology of the eras before it, and the institution's level those allow. Research is
     never taken away, so an earlier era than the nation's own gives nothing; a reset starts it again */
  era: Object.freeze({
    take(d) {
      const e = d && d.e;
      if (!Number.isInteger(e) || e < 2 || e > FR_ERAS) bad(`Choose an era from 2 to ${FR_ERAS}.`);
      return { e };
    },
    line: x => `Research era ${x.e}`,
  }),
  /* the nation dissolved and founded again at once from the same particulars, as Settings › Dissolve nation does in
     the Reach */
  reset: Object.freeze({ take: () => ({}), line: () => 'Reset the test nation' }),
  /* everything researched, for an admin's own test nation alone (own): every technology, as an era grant one past the last
     gives; and on the server, for the steps it keeps (functions/server-steps.js), FR_ALL_RC credits once, and the studies
     and voyages under way at their end. Used again it ends the next ones */
  all: Object.freeze({
    own: true,
    take: () => ({ e: FR_ERAS + 1 }),
    line: () => 'Everything researched, and what is under way finished',
    async seal(uid, x, now, nat) {
      let founded = 0;
      try { founded = Number(JSON.parse(nationText(nat)).founded) || 0; } catch { founded = 0; }
      if (!founded) no('fr_no_nation', 'That test nation has not been saved yet.');
      const db = frDb(), ref = db.doc('srvPgOf/' + uid);
      await db.runTransaction(async tx => {
        const s = await tx.get(ref), was = s.exists ? s.data() : null, st = frAllDone(stClean(was, founded), now);
        tx.set(ref, { ...st, v: (was && was.v) || 0, t: now });
      });
    },
  }),
  /* tier I units (#800), built at once: the server seals them in the test nation's army ledger (functions/ca-ledger.js,
     kind build, at each model's mark now), and they wait in its first base's reserve until it forms them into divisions
     (functions/ca-div-core.js layoutOf). The grant is only the record of it: the game has nothing to apply */
  units: Object.freeze({
    take(d) {
      const src = d && d.u && typeof d.u === 'object' ? d.u : {}, u = {};
      for (const m of FR_UNIT_MODELS) {
        const v = src[m];
        if (v === undefined || v === null || v === 0) continue;
        if (!Number.isInteger(v) || v < 0 || v > FR_UNIT_MAX) bad(`Give between 0 and ${FR_UNIT_MAX} units of each model.`);
        u[m] = v;
      }
      if (!Object.keys(u).length) bad('Give a number of units of at least one model.');
      return { u };
    },
    line: x => 'Units: ' + FR_UNIT_MODELS.filter(m => x.u[m]).map(m => x.u[m] + ' ' + m).join(', '),
    /* sealed in the Reach's own database before the grant is written, so a grant never names units the ledger lacks */
    async seal(uid, x, now) {
      const db = frDb(), models = FR_UNIT_MODELS.filter(m => x.u[m]), designs = await designsLoad(null, db, uid, models);
      return ledgerAppend(db, { uid, reg: FR_REGION, parts: {}, o: 'frTool', entries: models.map(m => ({ k: 'build', m, mk: markNow(designs, m) || 1, c: x.u[m] })), now });
    },
  }),
});

/* a state of the steps kept on the server with the credits of 'all', its studies at their end and its voyages home (in place) */
export function frAllDone(st, now) {
  st.g = Math.max(st.g, FR_ALL_RC);
  for (const q of Object.values(st.q)) { q.s = Math.min(q.s, now - 1); q.e = Math.min(q.e, now); }
  for (const c of Object.values(st.c)) if (c && typeof c === 'object' && Array.isArray(c.got) && !c.w && c.b > now) { c.a = Math.min(c.a, now - 1); c.b = now; }
  return st;
}
/* the technologies an era grant gives, and the institution's level they allow */
export function frEraBits(e) {
  const b = new Uint8Array(RS_N / 8), top = Math.min(RS_TIERS, Math.max(0, (e - 1) * FR_ERA_TIERS));
  for (let k = 0; k < RS_TRACKS.length; k++) for (let t = 1; t <= top; t++) for (let s = 0; s < RS_PER; s++) rsPut(b, rsIdx(k, t, s));
  return { bits: b, l: rsLevelMax(b) };
}
/* what a test nation's grants give its research, for the save permit: every era grant given to this nation (founded
   before the grant), as one set of technologies and the highest level among them. null when there is none. A start's
   grant (af: the reset's id; functions/fr-reset.js, #780) is this nation's only when that reset founded it (frrs) */
export function frGiven(list, founded, frrs = '') {
  const f = Number(founded) || 0;
  let out = null;
  for (const x of Array.isArray(list) ? list : []) {
    if (!x || !Number.isInteger(x.e) || x.e < 2 || !(x.k === 'era' ? x.e <= FR_ERAS : x.k === 'all' && x.e === FR_ERAS + 1)) continue;
    if (x.af ? !(typeof frrs === 'string' && frrs && x.af === frrs) : !(Number(x.t) > f)) continue;
    const { bits, l } = frEraBits(x.e);
    if (!out) out = { bits: new Uint8Array(RS_N / 8), l: 0 };
    for (let i = 0; i < out.bits.length; i++) out.bits[i] |= bits[i];
    out.l = Math.max(out.l, l);
  }
  return out;
}

const isAdmin = async uid => { try { const u = uid ? await getAuth().getUser(uid) : null; return !!u && !u.disabled && u.customClaims?.admin === true; } catch { return false; } };
const grantRef = uid => frDb().doc('frGrant/' + uid);
const newId = () => randomBytes(9).toString('base64url');

/* A tool used on a test nation: checked, given and logged. who {actor, name, via}: the admin (a test account acts for
   its holder; name is their display name, never an address, as the tester's game reads the grant) and which way in.
   → {ok, id, t, name} */
export async function frTool(who, data) {
  const kind = text(data && data.kind, 16), tool = Object.prototype.hasOwnProperty.call(FR_TOOLS, kind) ? FR_TOOLS[kind] : null;
  if (!tool) bad('Choose a tool.');
  const uid = text(data.uid);
  if (!uid || uid.includes('/')) bad('Choose a test nation.');
  const x = tool.take(data), why = text(data.why, 300);
  /* a Forbidden Reach test account, and none other: frOf/{test} names its holder, in the real world's database */
  const def = defaultDb(), of = await def.doc('frOf/' + uid).get();
  if (!of.exists) no('fr_not_test', 'That is not a Forbidden Reach test nation: tester tools work in the Forbidden Reach alone.');
  if (tool.own && !(await isAdmin(text(of.get('uid'))))) no('fr_not_own', 'That one is for an admin’s own test nation.');
  /* with a nation in the Reach (its own database; a test account has none anywhere else) */
  const nat = await frDb().doc('nations/' + uid).get();
  if (!nat.exists || nat.get('reg') !== FR_REGION) no('fr_no_nation', 'That tester has no test nation just now: it is founded the next time they enter the Forbidden Reach.');
  const name = text(nat.get('name'), 80), now = Date.now(), id = newId();
  const entry = { id, k: kind, ...x, t: now, by: text(who.name, 80) || 'An admin', ...(why ? { why } : {}) };
  if (tool.seal) await tool.seal(uid, x, now, nat);
  await frDb().runTransaction(async tx => {
    const s = await tx.get(grantRef(uid)), g = s.exists && Array.isArray(s.get('g')) ? s.get('g') : [];
    tx.set(grantRef(uid), { g: g.concat([entry]).slice(-FR_GRANT_KEEP), at: now });
  });
  await def.collection('adminAudit').doc().set({
    actor: who.actor, action: 'fr_tool', target: uid, name, tool: kind, via: who.via,
    reason: tool.line(x) + (why ? ': ' + why : ''), holder: text(of.get('uid')), outcome: 'completed', at: FieldValue.serverTimestamp(),
  });
  return { ok: true, id, t: now, name };
}

/* the admin portal's way in (functions/forbidden.js frAdmin, an admin by the console's own check) */
export async function frToolAdmin(actor, data) {
  let name = '';
  try { const u = await getAuth().getUser(actor); name = u.displayName || ''; } catch (e) { name = ''; }
  return frTool({ actor, name, via: 'portal' }, data);
}
/* inside the Reach: an admin's own test account (the claim fra), whose holder is an admin still */
export async function frToolReach(auth, data) {
  if (!isTestCaller(auth) || auth.token.fra !== 1) throw new HttpsError('permission-denied', 'Tester tools are for admins.');
  const holder = String(auth.token.frt);
  let u = null;
  try { u = await getAuth().getUser(holder); } catch (e) { u = null; }
  if (!u || u.disabled || u.customClaims?.admin !== true) throw new HttpsError('permission-denied', 'Tester tools are for admins.');
  return frTool({ actor: holder, name: u.displayName || '', via: 'reach' }, data);
}

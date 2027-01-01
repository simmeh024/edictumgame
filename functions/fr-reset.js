/* The Forbidden Reach stays open, reset and not wiped (docs/forbidden-reach.md › 17; part 0, PR 18; #780).

   The Reach is open until the last part of the update ships, and every part goes live there first (functions/ca-gate.js:
   in the Reach every part is always on). A part going live closes nothing in there. Two things happen at its go-live
   instead (functions/ca-golive.js caGoRun, once at least one switch has turned on):
     1. the reset, when the press asked for one: every test nation goes back to a start the admin chose (FR_STARTS). The
        nations are not deleted, and neither are the testers, their test accounts, their roles or anything else in the
        Reach. Each test nation is founded again from its tester's particulars, as the tester tools' reset does
        (functions/forbidden-tools.js), and the start's grants (a research era, materials, gold) follow it. A tester who is
        not playing now is reset the next time they come in;
     2. the Forbidden Reach Veteran badge, once and for good, to every tester who has a nation of their own in the real
        world: the record frVet/{uid} in (default), written by the server alone and read by no client, and the claim frv
        on their own account, which their game reads from the sign-in token it already fetches (no read). The game puts
        n.frv on their real nation, and the save keeps it only for an account with that claim (functions/civic.js), so
        nobody can wear it who was not given it.
   The same reset can be run at any other time from Admin portal › Forbidden Reach › Reset the Forbidden Reach (ops
   frResetDry and frReset, functions/forbidden.js frAdmin): a dry run first, which writes nothing, then one confirmation.
   The badge can be given from there too, but only once a part is live in the real regions (a go-live whose own grant
   did not finish).

   The computer nations' armies are taken away and mustered afresh in the same reset (functions/ca-npc.js npcReseed).

   How a start reaches the nation founded after the reset. The reset is a grant ({k: 'reset', s: <start>}), and the start's
   grants carry af: <the reset's id>. A grant with af reaches only the nation that reset founded (n.frrs, which the game
   writes on it), never the one before it: the tester tools' grants otherwise reach a nation founded before them, and the
   new nation is founded after these were written (game/parts/js/2026-12-11-reach-tester-tools.js, frgDue). The save
   permit lets their research era in the same way (frGiven). A game from before this build takes the reset and leaves
   the start's grants, as it leaves every grant given before a reset. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { createHash, randomBytes } from 'node:crypto';
import { defaultDb, frDb } from './db.js';
import { CA_DOC, caPartsOf } from './ca-gate.js';
import { ledgerForget } from './ca-ledger.js';
import { forcesForget } from './ca-forces.js';
import { FR_MAT, FR_GRANT_KEEP } from './forbidden-tools.js';
import { npcFallsOf, npcFallsRef } from './npc-falls.js';

const FR_REGION = 'forbidden';
/* the Veterans, one record each, in (default): server only (no rule lets a client in) */
export const FR_VET_COL = 'frVet';
/* the starts a reset can put the test nations back to. The keys are stored in grants and presses, so they never change */
export const FR_STARTS = Object.freeze({
  fresh: Object.freeze({ label: 'A new founding', e: 0, each: 0, gold: 0 }),
  head: Object.freeze({ label: 'A head start', e: 2, each: 20000, gold: 50 }),
  mid: Object.freeze({ label: 'The middle game', e: 4, each: 60000, gold: 200 }),
  late: Object.freeze({ label: 'The late game', e: 6, each: 100000, gold: 500 }),
});
/* the most test nations one reset lists by name (the Reach holds a few dozen) */
const FR_RESET_LIST = 300;
const LANES = 8;

const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const sha = s => createHash('sha256').update(s).digest('hex');
const newId = () => randomBytes(9).toString('base64url');
const refuse = (msg, code) => new HttpsError('failed-precondition', msg, { code });
const fmt = n => Number(n).toLocaleString('en');
async function lanes(items, n, f) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await f(items[k], k); } }));
}
async function getAll(db, refs) {
  const out = [];
  for (let i = 0; i < refs.length; i += 100) out.push(...await db.getAll(...refs.slice(i, i + 100)));
  return out;
}

/* a start's key from what was sent: '' (no reset) when allowed and asked for, else one of FR_STARTS */
export function frStartOf(v, { none = false } = {}) {
  if (none && (v === '' || v === null || v === undefined)) return '';
  if (has(FR_STARTS, v)) return v;
  throw new HttpsError('invalid-argument', 'Choose a start for the test nations.', { code: 'fr_start' });
}
/* what a start gives, in words */
export function frStartLine(k) {
  const S = FR_STARTS[k];
  if (!S) return '';
  if (!S.e && !S.each && !S.gold) return 'founded again, with nothing more';
  return `founded again, with research up to era ${S.e}, ${fmt(S.each)} of each material and ${fmt(S.gold)} gold bars`;
}
/* the grants of a reset to start k: the reset itself, then the start's own grants, which reach only the nation it founds */
export function frStartGrants(k, base, id = newId) {
  const S = FR_STARTS[k], R = id(), out = [{ id: R, k: 'reset', s: k, ...base }];
  if (S.e >= 2) out.push({ id: id(), k: 'era', e: S.e, af: R, ...base });
  if (S.each > 0) out.push({ id: id(), k: 'mat', g: Object.fromEntries(FR_MAT.map(r => [r, S.each])), af: R, ...base });
  if (S.gold > 0) out.push({ id: id(), k: 'gold', n: S.gold, af: R, ...base });
  return out;
}

/* every test nation in the Reach, with its tester as the real world has them: whether they still hold the role, their own
   nation's name, a ban, and whether they are a Veteran already */
async function testers(db) {
  const qs = await frDb().collection('nations').where('reg', '==', FR_REGION).select('name').get();
  const tests = qs.docs.map(d => ({ test: d.id, name: text(d.get('name'), 80) }));
  const ofs = await getAll(db, tests.map(r => db.doc('frOf/' + r.test)));
  tests.forEach((r, i) => { r.holder = ofs[i].exists ? text(ofs[i].get('uid')) : ''; });
  const hs = [...new Set(tests.map(r => r.holder).filter(Boolean))];
  const docs = await getAll(db, hs.flatMap(h => ['frRole/', 'nations/', 'bans/', FR_VET_COL + '/'].map(c => db.doc(c + h))));
  const by = new Map(hs.map((h, i) => { const [role, nat, ban, vet] = docs.slice(i * 4, i * 4 + 4);
    return [h, { role: role.exists, real: nat.exists ? text(nat.get('name'), 80) || '—' : '', banned: ban.exists, vet: vet.exists }]; }));
  for (const r of tests) Object.assign(r, r.holder ? by.get(r.holder) : { role: false, real: '', banned: false, vet: false });
  return tests.sort((a, b) => a.name.localeCompare(b.name));
}
/* a tester who becomes a Veteran: holds the role, plays a test nation in the Reach, and has a nation of their own */
const vetDue = r => !!r.holder && r.role && !!r.real && !r.banned;
/* each tester once, whatever number of test nations name them (a pair left from an earlier test account) */
const byHolder = rows => [...new Map(rows.filter(r => r.holder).map(r => [r.holder, r])).values()];

/* what a reset would do, and how many testers would become Veterans. It reads, and writes nothing */
export async function frResetDry(db, data, { now = Date.now() } = {}) {
  const start = frStartOf(data && data.start, { none: true });
  const [rows, sw] = await Promise.all([testers(db), db.doc(CA_DOC).get()]);
  const on = Object.entries(caPartsOf(sw.exists ? sw.data() : null)).filter(([, v]) => v).map(([k]) => k);
  const linked = rows.filter(r => r.holder), people = byHolder(rows), due = people.filter(vetDue);
  const out = {
    at: now, start, line: start ? frStartLine(start) : '', on,
    nations: rows.length, linked: linked.length, orphan: rows.length - linked.length,
    vetNew: due.filter(r => !r.vet).length, vetHave: people.filter(r => r.vet).length,
    rows: rows.slice(0, FR_RESET_LIST).map(r => ({ test: r.test, name: r.name, real: r.real, role: r.role, vet: r.vet, due: vetDue(r), orphan: !r.holder })),
  };
  /* what a confirmation must match: the start and which test nations would be reset */
  out.digest = sha(JSON.stringify([start, linked.map(r => r.test).sort()])).slice(0, 16);
  return out;
}

/* the reset itself: one grant list per test nation, the start's grants after the reset. → {n, failed, start} */
export async function frResetRun(db, { start, actor = '', byName = '', why = '', now = Date.now(), press = '' } = {}) {
  const k = frStartOf(start), rows = (await testers(db)).filter(r => r.holder), base = { t: now, by: text(byName, 80) || 'An admin', ...(why ? { why: text(why, 300) } : {}) };
  let n = 0;
  const failed = [];
  await lanes(rows, LANES, async r => {
    try {
      const ref = frDb().doc('frGrant/' + r.test), add = frStartGrants(k, base);
      /* its army ledger and forces first (functions/ca-ledger.js, #789; functions/ca-forces.js, #790): the nation founded
         again starts with no forces */
      await ledgerForget(frDb(), r.test);
      await forcesForget(frDb(), r.test);
      await frDb().runTransaction(async tx => {
        const s = await tx.get(ref), g = s.exists && Array.isArray(s.get('g')) ? s.get('g') : [];
        tx.set(ref, { g: g.concat(add).slice(-FR_GRANT_KEEP), at: now });
      });
      n++;
    } catch (e) { failed.push(r.name || r.test); console.error('fr-reset: ' + r.test + ' was not reset: ' + text(String(e && e.message || e), 300)); }
  });
  /* the computer nations' armies start again too (functions/ca-npc.js, #810). One that could not is mustered by the Reach's own
     tick, which finds it without an army; a reset is never held up by it. Loaded here, not above: this module is part of
     functions/forbidden.js, which everything of theirs is built on */
  let npcs = 0;
  /* and those that fell stand again (functions/npc-falls.js): the falls go, with the sieges that say so */
  try { for (const id of Object.keys(npcFallsOf(await npcFallsRef(frDb(), FR_REGION).get()))) for (const s of (await frDb().collection('sieges').where('d', '==', id).get()).docs) await s.ref.delete(); await npcFallsRef(frDb(), FR_REGION).delete(); }
  catch (e) { console.error('fr-reset: the fallen computer nations stay fallen: ' + text(String(e && e.message || e), 300)); }
  try { const { npcReseed } = await import('./ca-npc.js'), r = await npcReseed(frDb(), { now }); npcs = r.muster; if (r.failed.length || r.missing) console.error('fr-reset: computer nations without an army', r.missing || r.failed); }
  catch (e) { console.error('fr-reset: the computer nations got no armies: ' + text(String(e && e.message || e), 300)); }
  await db.collection('adminAudit').doc().set({
    actor, action: 'fr_reset', target: press || 'forbidden', name: FR_STARTS[k].label,
    reason: `${n} test ${n === 1 ? 'nation' : 'nations'} reset in the Forbidden Reach, ${frStartLine(k)}${failed.length ? `; ${failed.length} could not be reset` : ''}${why ? ': ' + text(why, 300) : ''}`,
    outcome: failed.length ? 'partial' : 'completed', at: FieldValue.serverTimestamp(),
  });
  return { n, failed: failed.slice(0, 20), start: k, npcs };
}

/* one Veteran, once: the record, then the claim on their own account (every other claim kept). The claim is set again
   if the record is there without it (a grant that stopped between the two). → true when made just now */
async function vetOne(db, r, { parts, press, actor, now }) {
  const ref = db.doc(FR_VET_COL + '/' + r.holder);
  let made = false;
  await db.runTransaction(async tx => {
    made = false;
    const s = await tx.get(ref);
    if (s.exists) return;
    tx.create(ref, { t: now, parts, press, name: r.real, test: r.name });
    made = true;
  });
  const u = await getAuth().getUser(r.holder);
  if (u.customClaims?.frv !== 1) await getAuth().setCustomUserClaims(r.holder, { ...(u.customClaims || {}), frv: 1 });
  if (made) await db.collection('adminAudit').doc().set({
    actor, action: 'fr_vet', target: r.holder, name: r.real, reason: `Forbidden Reach Veteran: tested as ${r.name}, before ${parts.join(', ')} went live`,
    outcome: 'completed', at: FieldValue.serverTimestamp(),
  });
  return made;
}
/* every tester who has earned it. → {granted, had, failed} */
export async function frVetAll(db, { parts = [], press = '', actor = '', now = Date.now() } = {}) {
  const rows = byHolder(await testers(db)).filter(vetDue);
  let granted = 0, had = 0;
  const failed = [];
  await lanes(rows, LANES, async r => {
    try { if (await vetOne(db, r, { parts, press, actor, now })) granted++; else had++; }
    catch (e) { failed.push(r.real || r.holder); console.error('fr-reset: ' + r.holder + ' was not made a Veteran: ' + text(String(e && e.message || e), 300)); }
  });
  return { granted, had, failed: failed.slice(0, 20) };
}

/* the reset from the admin portal, at any time: the dry run again, then the reset, and the badge if asked (only once a part
   is live in the real regions) */
export async function frReset(db, actor, byName, data, { now = Date.now() } = {}) {
  const start = frStartOf(data && data.start), vet = data && data.vet === true;
  const dry = await frResetDry(db, { start }, { now });
  if (text(data && data.digest, 40) !== dry.digest) throw refuse('Something changed since the dry run. Run it again and read it before you reset.', 'fr_changed');
  if (vet && !dry.on.length) throw refuse('The Veteran badge is given once a part has gone live in the real regions.', 'fr_vet_dark');
  const why = text(data && data.why, 300);
  const reset = await frResetRun(db, { start, actor, byName, why, now });
  const vets = vet ? await frVetAll(db, { parts: dry.on, press: 'portal', actor, now }) : null;
  return { reset, ...(vets ? { vets } : {}) };
}

/* after a press turned at least one switch on (functions/ca-golive.js caGoRun): the reset it asked for, then the badge.
   Neither can undo the go-live: a failure is reported and logged, and the admin runs the reset again from the portal */
export async function frAfterGoLive(db, p, { id, parts, reset, now = Date.now() }) {
  const out = [];
  const start = has(FR_STARTS, p.fr) ? p.fr : '';
  if (start && reset) {
    try { out.push({ reach: await frResetRun(db, { start, actor: p.by || '', byName: p.byName || '', why: `${parts.join(', ')} went live`, now, press: id }) }); }
    catch (e) { out.push({ reach: false, error: 'The Forbidden Reach was not reset: ' + text(String(e && e.message || e), 300) }); }
  }
  try { out.push({ vet: await frVetAll(db, { parts, press: id, actor: p.by || '', now }) }); }
  catch (e) { out.push({ vet: false, error: 'The Veteran badges were not given: ' + text(String(e && e.message || e), 300) }); }
  return out;
}

/* the portal's way in (functions/forbidden.js frAdmin, an admin by the console's own check) */
export async function frResetAdmin(actor, data) {
  const db = defaultDb();
  if (data.op === 'frResetDry') return frResetDry(db, data);
  const [n] = await db.getAll(db.doc('nations/' + actor), { fieldMask: ['name'] });
  return frReset(db, actor, n && n.exists ? text(n.get('name'), 80) : '', data);
}

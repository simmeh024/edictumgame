/* The ship-dark gate (docs/forbidden-reach.md › The ship-dark gate; part 0, PR 2). Every piece of Operation Citadel Ares,
   Pax Aeterna and Doctrina Imperii ships dark: merged and deployed as usual, but on only in the Forbidden Reach until its
   part's switch is turned on. There is one switch per part, because the parts go live at different times.

   The switches are one server-written document, regionStatus/_ca {parts: {<part>: true}, t}. The players' pages already
   read and follow the regions' status, so the switches reach them at no extra read, and an absent document costs nothing.
   No document, or no key for a part, is off. Only the audited go-live op (part 0, PR 15) will write it; the rules let no
   client write it (firestore.rules, regionStatus).

   The same registry is in the game (game/edictum.html, between the ca-core marks) and in the rules (caParts() in
   firestore.rules); test/ca-dark.test.mjs keeps the three equal, and checks that the game, the server and the rules
   answer the same for every region and every part.

   For a builder:
     - a callable op of the update goes into CA_OPS under its part. The callables (civic, accounts, adminConsole and the
       referee) call caGateOp before they dispatch, which refuses it (ca_off) outside the Forbidden Reach while the part
       is off. An op that is not registered costs nothing here: no read at all.
     - a field the update adds to a nation's record goes into CA_FIELDS under its part.
     - a scheduled job, or any code that has the region at hand, asks caOn(reg, part, await caParts(db)). */
import { HttpsError } from 'firebase-functions/v2/https';
import { defaultDb, dbName, DEFAULT_DB, isTestCaller } from './db.js';

/* the region's id: the Forbidden Reach (functions/forbidden.js FR_REGION), where every part is always on */
export const CA_REG = 'forbidden';
/* the switches' document, in regionStatus/ with the regions' status (its id can never be a region's) */
export const CA_DOC = 'regionStatus/_ca';

/* the parts, one switch each: Operation Citadel Ares by release, Pax Aeterna and Doctrina Imperii by release. The keys
   are stored in the switches' document, so they never change; a new part is added, never renamed */
export const CA_PARTS = Object.freeze({
  ca1: 'Citadel Ares R1: parts 0 and 1 (1a to 1f), with the pieces moved into it',
  ca2: 'Citadel Ares 2: campaigns, air and sea',
  ca3: 'Citadel Ares 3: intelligence and war channels',
  ca4: 'Citadel Ares 4: industry, the Defence Fund and aid',
  ca5: 'Citadel Ares 5: the Military Wing and Expositio Militaris',
  ca6: 'Citadel Ares 6: peacetime uses, world reactions and extras',
  ca7: 'Citadel Ares 7: tier waves IV to X',
  pa1: 'Pax Aeterna R1: neutrality, appeals and Humanitas',
  pas: 'Pax Aeterna R1 stretch: centres, vehicles, teams and Pax Day',
  pa2: 'Pax Aeterna R2: centres in full, teams, hosts and the Peace Prize',
  pal: 'Pax Aeterna later: eras IV to X, neutral missions and exports',
  di1: 'Doctrina Imperii R1: identity',
  di2: 'Doctrina Imperii R2: doctrines and modifiers',
  dil: 'Doctrina Imperii later: deeper pools and the 2027 foundations',
});
const each = f => Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k => [k, Object.freeze(f(k))])));
/* what each part adds, for the dark checks (test/ca-dark.test.mjs, the browser suite ca-dark): the callable ops it adds
   (refused outside the Forbidden Reach while the part is off), and the fields it adds to a nation's record. Its page
   markers are data-ca="<part>" on its UI, in the game */
export const CA_OPS = each(() => []);
export const CA_FIELDS = each(() => []);

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/* the part an op belongs to, or '' for every op that is not part of the update */
const OP_PART = new Map(Object.entries(CA_OPS).flatMap(([part, ops]) => ops.map(op => [op, part])));
export const caPartOf = op => OP_PART.get(op) || '';

/* the switches from the document's data: only parts.<key> === true is on, anything else is off */
export function caPartsOf(data) {
  const p = data && typeof data === 'object' && data.parts && typeof data.parts === 'object' && !Array.isArray(data.parts) ? data.parts : null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k => [k, !!p && has(p, k) && p[k] === true])));
}
/* whether a part is on in a region: always in the Forbidden Reach, elsewhere only with its switch on. An unknown part is
   off everywhere, so a misspelt key shows nothing rather than everything. The game's caOn answers the same */
export function caOn(reg, part, parts) {
  if (!has(CA_PARTS, part)) return false;
  return reg === CA_REG || (!!parts && typeof parts === 'object' && has(parts, part) && parts[part] === true);
}

/* the switches, read at most every 30 seconds by an instance: a switch turned on reaches the server within that. They
   are the real world's, so they are read from (default) whoever calls (functions/db.js): given the Forbidden Reach's
   database, caParts reads (default)'s, and what it keeps is always theirs */
const TTL = 30e3;
let kept = null;
export async function caParts(db, now = Date.now()) {
  if (kept && now - kept.at < TTL) return kept.parts;
  const s = await (dbName(db) === DEFAULT_DB ? db : defaultDb()).doc(CA_DOC).get();
  kept = { at: now, parts: caPartsOf(s.exists ? s.data() : null) };
  return kept.parts;
}
/* for the tests: forget the switches read */
export function caForget() { kept = null; }

/* refuses unless the part is on in the region */
export async function caGate(db, reg, part) {
  if (!has(CA_PARTS, part)) throw new HttpsError('internal', 'Unknown part of the update.', { code: 'ca_part' });
  if (reg === CA_REG) return;
  if (!caOn(reg, part, await caParts(db))) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
}

/* the caller's region: a Forbidden Reach test account's is the Forbidden Reach (its claim frt, part 0, PR 6), anyone
   else's is their nation's. The same test as the one that picks the caller's database (functions/db.js) */
export async function caRegionOf(db, auth) {
  if (isTestCaller(auth)) return CA_REG;
  if (!auth || !auth.uid) return '';
  const [n] = await db.getAll(db.doc('nations/' + auth.uid), { fieldMask: ['reg'] });
  const reg = n && n.exists ? n.get('reg') : '';
  return typeof reg === 'string' ? reg : '';
}

/* every callable, before it dispatches: an op of the update is refused (ca_off) outside the Forbidden Reach while its
   part is off. Any other op returns at once, having read nothing */
export async function caGateOp(db, auth, op) {
  const part = caPartOf(op);
  if (!part) return;
  await caGate(db, await caRegionOf(db, auth), part);
}

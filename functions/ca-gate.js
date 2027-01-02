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
     - a field the update adds to a nation's record goes into CA_FIELDS under its part. A save keeps it as the saved
       record had it wherever the part is off (caHold, below): it reaches a real region's record only once the switch is on.
     - a scheduled job, or any code that has the region at hand, asks caOn(reg, part, await caParts(db)).

   The levers (#794): beside the part switches, one switch per feature group (casus belli, campaigns, the market and aid,
   spies and leaks and bombing, demolitions and floods and mines, forgery and interception), so an admin can stop one
   group without turning a whole part back. They are in the same document, lv {<group>: 'reach' | 'off'}: no key is on,
   'reach' is on in the Forbidden Reach alone, 'off' is off everywhere, the Reach included. A group's features run only
   where their part is on and their lever lets them (caLvOpen), so a lever is off until its part ships whatever it says.
   Only the audited admin op writes them (functions/ca-levers.js), and copies them into the Reach's own database, whose
   pages read the regions' status there.
     - a callable op of a group goes into CA_GROUPS under it too (and into CA_OPS under its part): caGateOp then refuses
       it (ca_lever) where its lever is off, after the part's own check;
     - any other code asks caLvOpen(reg, group, await caLevers(db)), or caLever(db, reg, group), which refuses.

   The Pax switches (#931): beside them too, one switch for each of Pax Aeterna's own features, pax {<key>: true}: neutral,
   appeals, centres, eras and prize. Unlike a lever, a Pax switch is off until it is turned on: a Pax feature runs in the
   Forbidden Reach always, and in a real region only once its part and its switch are both on (paxOn). Only the go-live
   turns one on (Pax's go-live issues register them: #950, #959, #1003, #1014).
     - a callable op of a Pax feature goes into PAX_SW under its switch too (and into CA_OPS under its part): caGateOp then
       refuses it (pax_off) where its switch is off, after the part's own check;
     - any other code asks paxOn(reg, sw, part, await caParts(db), await caPax(db)), or paxGate(db, reg, sw, part), which
       refuses.

   The pauses (#846; docs/ca-pause.md): the latest pause of each region's wars is in the same document too, pz {<region>: {i,
   a, x, w}}, for the pages and for whoever refuses an attack while one holds (caPause). Only functions/ca-pause.js writes it. */
import { HttpsError } from 'firebase-functions/v2/https';
import { defaultDb, dbName, DEFAULT_DB, isTestCaller } from './db.js';
import { pauseOn, pausesOf } from './ca-pause-core.js';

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
/* the ops by part: ca1's resolver (functions/ca-resolver.js, #792), the founding and raising of a military base
   (functions/ca-bases.js, #797, #798), its buildings (functions/ca-base-bld.js, #799), the changes to divisions
   (functions/ca-divisions.js, #800), their readiness grades (functions/ca-ready.js, #802), their commanders'
   promotions (functions/ca-cmd.js, #801), the free move of Muster Day's base (functions/ca-muster-day.js, #807), the
   marches (functions/ca-march.js, #827) and the odds of one before it sets out (functions/ca-odds.js, #826), a spy's file on another nation (functions/ca-spy.js, #853), a new model's design phases and its finale (functions/ca-phase.js, #814), the
   upgrades of a design's sections (functions/ca-section.js, #815), a nation's own Military Power and who may attack
   whom (functions/ca-power.js, #839), an order for units placed or called off (functions/ca-order.js, #819), battalions
   refitted at their base, a refit called off and Keep current (functions/ca-refit.js, #821), a division's drill
   (functions/ca-drill.js, #805), and a casus belli
   sent, looked at by its two nations (functions/ca-casus.js, #840, #841) and answered (functions/ca-casus-settle.js, #842), and a
   fallen base's ruin raised again (functions/ca-siege.js, #832), and how warnings of an attack reach the player
   (functions/ca-warn-tell.js, #859), and a base's standing order and the alert (functions/ca-plan.js, #860), and peace offered and answered by a card (functions/ca-peace.js, #848) and a war channel
   muted (functions/ca-chan-mute.js, #848), and Muster Day's army kept or stood down (functions/ca-stand.js, #809),
   and leave asked for, called off and ended (functions/ca-leave.js, #852) */
const OPS_OF = { ca1: ['caResolve', 'caBase', 'caBaseUp', 'caBld', 'caDivNew', 'caDivMove', 'caDivDisband', 'caReadyUp', 'caBaseMove', 'caCmdUp', 'caMarch', 'caMarchBack', 'caOdds', 'caSpy', 'caPhase', 'caPhaseFin', 'caSection', 'caPower', 'caOrder', 'caOrderOff', 'caRefit', 'caRefitOff', 'caRefitKeep', 'caDrill', 'caCasus', 'caCasusAns', 'caCasusSee', 'caRebuild', 'caCease', 'caWarnMe', 'caPlan', 'caAlert', 'caPeace', 'caChanMute', 'caStand', 'caLeave', 'caAsk'] };
export const CA_OPS = each(k => OPS_OF[k] || []);
/* the fields by part: the price set aside for a military base's founding (n.cbe, #797) and for a design phase or a
   section upgrade (n.cde, #814 and #815), an order's (n.coe) and the orders called off whose materials are back in the
   stock (n.cor, #819), a refit's (n.cfe) and the refits called off whose price is back (n.cfb, #821), and Doctrina Imperii's (#960, docs/doctrina-gate.md), all in the shared half of the record. R1, the identity layer: gv, the settled government; ih, the institutions' history; inm, the institution names the player built.
   R2: dc, the doctrine; dct, the days held per doctrine */
const FIELDS_OF = { ca1: ['cbe', 'cde', 'coe', 'cor', 'cfe', 'cfb'], di1: ['gv', 'ih', 'inm'], di2: ['dc', 'dct'] };
export const CA_FIELDS = each(k => FIELDS_OF[k] || []);

/* the feature groups, one lever each (#794): its name, the parts its features ship in, and the callable ops it adds (each
   also under its part in CA_OPS). The keys are stored in the switches' document, so they never change: a group is added,
   never renamed */
export const CA_GROUPS = Object.freeze({
  cb: Object.freeze({ n: 'Casus belli', parts: Object.freeze(['ca1']), ops: Object.freeze(['caCasus', 'caCasusAns', 'caCasusSee', 'caCease', 'caPeace', 'caChanMute', 'caAsk']) }),
  camp: Object.freeze({ n: 'Campaigns', parts: Object.freeze(['ca2']), ops: Object.freeze([]) }),
  mkt: Object.freeze({ n: 'The market and aid', parts: Object.freeze(['ca4']), ops: Object.freeze([]) }),
  spy: Object.freeze({ n: 'Spies, leaks and bombing', parts: Object.freeze(['ca3', 'ca2']), ops: Object.freeze([]) }),
  dmg: Object.freeze({ n: 'Demolitions, floods and mines', parts: Object.freeze(['ca6']), ops: Object.freeze([]) }),
  fake: Object.freeze({ n: 'Forgery and interception', parts: Object.freeze(['ca3']), ops: Object.freeze([]) }),
  /* Doctrina Imperii's two (#960): the identity layer, which goes live with the update (di1), and doctrines and
     modifiers, which go live with their own part (di2) */
  gov: Object.freeze({ n: 'Doctrina: names, the settled government and its edicts', parts: Object.freeze(['di1']), ops: Object.freeze([]) }),
  doc: Object.freeze({ n: 'Doctrina: doctrines and modifiers', parts: Object.freeze(['di2']), ops: Object.freeze([]) }),
});
/* a lever's three states: on (no key in the document), on in the Forbidden Reach alone, off everywhere */
export const CA_LV_STATES = Object.freeze(['on', 'reach', 'off']);

/* The Pax switches (#931; docs/forbidden-reach.md › The Pax switches): beside the part switches, one switch for each of
   Pax Aeterna's own features, pax.<key> in the same document: {pax: {<key>: true}}. A Pax feature runs only where its part
   is on (caOn) and its Pax switch lets it (paxOpen): always in the Forbidden Reach, and in a real region only once both
   are on. So a part can go live while one of its features waits for its own switch (pax.prize after Pax R2, a wave of
   eras when it is green). Only true turns a switch on; no key, no document or any other value is off. Each switch: its
   name, the parts its features ship in, and the callable ops (each also under its part in CA_OPS), the collections and the
   fields of a nation's record (each also under its part in CA_FIELDS) its features add, for the dark checks
   (test/pax-gate.test.mjs, the browser suite ca-dark). The keys are stored in the switches' document, so they never
   change: a switch is added, never renamed. The same registry is in the game (the ca-core block) and in the rules
   (paxParts() in firestore.rules) */
const paxSw = (n, parts) => Object.freeze({ n, parts: Object.freeze(parts), ops: Object.freeze([]), docs: Object.freeze([]), fields: Object.freeze([]) });
export const PAX_SW = Object.freeze({
  neutral: paxSw('Neutrality: the declaration, the register of neutrals, the white pennant and what it protects', ['pa1', 'pal']),
  appeals: paxSw('Appeals: missions, consignments, Humanitas, and their edicts and honours', ['pa1', 'pas', 'pa2', 'pal']),
  centres: paxSw('Civil Protection Centres: centres, vehicles, teams, deployments and Pax Day', ['pas', 'pa2', 'pal']),
  eras: paxSw('The civil eras after the first two: era III, then IV to X, wave by wave', ['pa2', 'pal']),
  prize: paxSw('The International Peace Prize', ['pa2']),
});

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/* the part an op belongs to, or '' for every op that is not part of the update */
const OP_PART = new Map(Object.entries(CA_OPS).flatMap(([part, ops]) => ops.map(op => [op, part])));
export const caPartOf = op => OP_PART.get(op) || '';
/* the group an op belongs to, or '' */
const OP_GROUP = new Map(Object.entries(CA_GROUPS).flatMap(([g, x]) => x.ops.map(op => [op, g])));
export const caGroupOf = op => OP_GROUP.get(op) || '';
/* the Pax switch an op belongs to, or '' */
const OP_PAX = new Map(Object.entries(PAX_SW).flatMap(([s, x]) => x.ops.map(op => [op, s])));
export const caPaxOf = op => OP_PAX.get(op) || '';

/* the part a record's field belongs to, or '' for every field that is not part of the update */
const FIELD_PART = new Map(Object.entries(CA_FIELDS).flatMap(([part, f]) => f.map(k => [k, part])));
export const caFieldPart = k => FIELD_PART.get(k) || '';
/* the lever a part's fields answer to besides their part (Doctrina's two, #960): gov for the identity layer's, doc for the
   doctrines'. A field of a part with no lever here answers to its part alone */
const FIELD_LV = Object.freeze({ di1: 'gov', di2: 'doc' });
export const caFieldLever = k => FIELD_LV[FIELD_PART.get(k)] || '';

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
/* when each part went live in the real regions: since.<key>, which the go-live switch writes with the part's switch
   (functions/ca-golive.js); 0 for a part with no time. The game's caSinceOf answers the same */
export function caSinceOf(data) {
  const s = data && typeof data === 'object' && data.since && typeof data.since === 'object' && !Array.isArray(data.since) ? data.since : null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_PARTS).map(k => {
    const t = s && has(s, k) ? s[k] : 0;
    return [k, typeof t === 'number' && Number.isFinite(t) && t > 0 ? t : 0];
  })));
}
/* the levers from the document's data: 'reach' and 'off' as written, anything else (no key) on */
export function caLvOf(data) {
  const l = data && typeof data === 'object' && data.lv && typeof data.lv === 'object' && !Array.isArray(data.lv) ? data.lv : null;
  return Object.freeze(Object.fromEntries(Object.keys(CA_GROUPS).map(g => [g, l && has(l, g) && (l[g] === 'reach' || l[g] === 'off') ? l[g] : 'on'])));
}
/* whether a group's lever lets it run in a region: on, or on in the Forbidden Reach alone and this is the Reach. An unknown
   group is off everywhere. Its features also need their part on (caOn): the lever only ever stops what the part allows.
   The game's caLvOpen answers the same */
export function caLvOpen(reg, group, lv) {
  if (!has(CA_GROUPS, group)) return false;
  const s = lv && typeof lv === 'object' && has(lv, group) ? lv[group] : 'on';
  return s === 'off' ? false : s === 'reach' ? reg === CA_REG : true;
}
/* the Pax switches from the document's data: only pax.<key> === true is on, anything else is off */
export function paxOf(data) {
  const p = data && typeof data === 'object' && data.pax && typeof data.pax === 'object' && !Array.isArray(data.pax) ? data.pax : null;
  return Object.freeze(Object.fromEntries(Object.keys(PAX_SW).map(k => [k, !!p && has(p, k) && p[k] === true])));
}
/* whether a Pax switch lets its features run in a region: always in the Forbidden Reach, elsewhere only with it on. An
   unknown switch is off everywhere. Its features need their part on too: ask paxOn */
export function paxOpen(reg, sw, pax) {
  if (!has(PAX_SW, sw)) return false;
  return reg === CA_REG || (!!pax && typeof pax === 'object' && has(pax, sw) && pax[sw] === true);
}
/* whether a Pax feature of part `part` and switch `sw` runs in a region: the part is one the switch's features ship in,
   the part is on there (caOn) and the switch lets it (paxOpen). The game's paxOn and the rules' answer the same */
export function paxOn(reg, sw, part, parts, pax) {
  return has(PAX_SW, sw) && PAX_SW[sw].parts.includes(part) && caOn(reg, part, parts) && paxOpen(reg, sw, pax);
}

/* the switches, read at most every 30 seconds by an instance: a switch turned on reaches the server within that. They
   are the real world's, so they are read from (default) whoever calls (functions/db.js): given the Forbidden Reach's
   database, caParts reads (default)'s, and what it keeps is always theirs */
const TTL = 30e3;
let kept = null;
async function switches(db, now) {
  if (kept && now - kept.at < TTL) return kept;
  const s = await (dbName(db) === DEFAULT_DB ? db : defaultDb()).doc(CA_DOC).get(), d = s.exists ? s.data() : null;
  kept = { at: now, parts: caPartsOf(d), lv: caLvOf(d), pax: paxOf(d), since: caSinceOf(d), pz: pausesOf(d) };
  return kept;
}
export async function caParts(db, now = Date.now()) { return (await switches(db, now)).parts; }
/* when each part went live, from the same read of the same document */
export async function caSince(db, now = Date.now()) { return (await switches(db, now)).since; }
/* the levers, from the same read of the same document as the switches (default's, whoever calls: the Reach's copy is
   for its pages) */
export async function caLevers(db, now = Date.now()) { return (await switches(db, now)).lv; }
/* the Pax switches, from the same read of the same document (#931) */
export async function caPax(db, now = Date.now()) { return (await switches(db, now)).pax; }
/* the pause of region reg's wars that holds now, or null (#846), from the same read of the same document. None where Citadel Ares 1
   is not on */
export async function caPause(db, reg, now = Date.now()) { const s = await switches(db, now), p = pauseOn(s.pz, reg, now); return p && caOn(reg, 'ca1', s.parts) ? p : null; }
/* for the tests: forget the switches read */
export function caForget() { kept = null; }

/* refuses unless the part is on in the region */
export async function caGate(db, reg, part) {
  if (!has(CA_PARTS, part)) throw new HttpsError('internal', 'Unknown part of the update.', { code: 'ca_part' });
  if (reg === CA_REG) return;
  if (!caOn(reg, part, await caParts(db))) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
}
/* refuses unless the group's lever lets it run in the region (#794) */
export async function caLever(db, reg, group) {
  if (!has(CA_GROUPS, group)) throw new HttpsError('internal', 'Unknown feature group.', { code: 'ca_group' });
  if (!caLvOpen(reg, group, await caLevers(db))) throw new HttpsError('failed-precondition', 'That is switched off for now.', { code: 'ca_lever', group });
}
/* refuses unless a Pax feature of part `part` and switch `sw` runs in the region (#931): pax_off while its switch is off
   outside the Forbidden Reach, ca_off while its part is */
export async function paxGate(db, reg, sw, part) {
  if (!has(PAX_SW, sw) || !PAX_SW[sw].parts.includes(part)) throw new HttpsError('internal', 'Unknown Pax switch.', { code: 'pax_sw' });
  if (reg === CA_REG) return; /* always open there: no switch to read */
  await caGate(db, reg, part);
  if (!paxOpen(reg, sw, await caPax(db))) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'pax_off', sw });
}

/* A nation's save (functions/civic.js, settleSave): a field the update adds to the record (CA_FIELDS) is saved only where
   its part is on. Where it is off, the field stays as the saved record had it: never added, changed or taken away. So a
   record of a real region gains none of them before the switch, whatever a page sends, and one that has them (saved
   while a part was on, before it was turned back) keeps them, for the part to find again. The rules cannot read the
   record's text: they take only what the server permitted (firestore.rules, permitted), and this is what it permits.
   caTouched: the fields of the update this save adds, changes or takes away (a cheap look, with no read) */
const same = (a, b) => a === b || (a !== undefined && b !== undefined && JSON.stringify(a) === JSON.stringify(b));
const ownVal = (o, k) => o && typeof o === 'object' && has(o, k) ? o[k] : undefined;
export function caTouched(n, before) {
  return [...FIELD_PART.keys()].filter(k => !same(ownVal(n, k), ownVal(before, k)));
}
/* puts back each touched field whose part is off in the region, or whose lever is (lv: the levers, as caLvOf reads them;
   none given is every lever on), as the saved record had it (or takes it away again), and names them. In the Forbidden
   Reach every part is on, so there only a lever turned off everywhere holds one */
export function caHold(n, before, reg, parts, lv) {
  const held = [];
  for (const k of caTouched(n, before)) {
    const g = caFieldLever(k);
    if (caOn(reg, FIELD_PART.get(k), parts) && (!g || caLvOpen(reg, g, lv))) continue;
    const was = ownVal(before, k);
    if (was === undefined) delete n[k]; else n[k] = JSON.parse(JSON.stringify(was));
    held.push(k);
  }
  return held;
}
/* the same, reading the switches and levers (at most every 30 seconds) only when a save touches such a field */
export async function caHoldSave(db, n, before, reg) {
  if (!caTouched(n, before).length) return [];
  const s = await switches(db, Date.now());
  return caHold(n, before, reg, s.parts, s.lv);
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
   part is off, an op of a feature group (ca_lever) where its lever is off, and an op of a Pax feature (pax_off) outside
   the Forbidden Reach while its Pax switch is off. Any other op returns at once, having read nothing */
export const caGateOpFor = (partOf, groupOf, paxOfOp = () => '') => async function caGateOp(db, auth, op) {
  const part = partOf(op);
  if (!part) return;
  const reg = await caRegionOf(db, auth), group = groupOf(op), sw = paxOfOp(op);
  await caGate(db, reg, part);
  if (group) await caLever(db, reg, group);
  if (sw) await paxGate(db, reg, sw, part);
};
/* built from the registries above; caGateOpFor lets a test run the same steps with an op of its own, before a group or
   a Pax switch registers one (test/ca-dark.test.mjs, test/pax-gate.test.mjs) */
export const caGateOp = caGateOpFor(caPartOf, caGroupOf, caPaxOf);

/* Forces are private (#790; docs/ca-forces.md; ideas 433 and 95).

   A nation's army, its designs and its marches live in documents only that nation can read. Nobody else reads them:
   not another nation, not a moderator, and not an admin's page (the admins' tools read them on the server). The server
   alone writes them and decides what others may see, through one writer (viewOf): today the public summary, with the
   nation's bases and its Military Power title and nothing about its divisions, and what a spy brings home (#853,
   functions/ca-spy.js): how many divisions, how strong and which models, as ranges. The copies for defence-pact members
   (part 3) are a further view of the same writer.

   Where it lives, in the database of whoever calls (functions/db.js: a Forbidden Reach test nation's in the Reach's):
     caForces/{uid}               the army: its divisions and their slots (1b-05 fills it), {v, t, reg, …}
     caForces/{uid}/{kind}/{id}   the rest of a nation's forces, one collection a kind (FORCE_KINDS): designs (des) and
                                  marches (mar) today; the Defence Plan, charges, decoys and side rooms as their parts come
     caPublic/{uid}               the public summary: {v, t, reg, bases: [{id, hex, lv, nm?, air?, sea?}], title?, sf?, bl?, wn?, ag?, mb?}
     caBaseMap/{reg}              every summary of a region in one document, written with each of them (functions/ca-base-map.js, #1200)
   The rules (firestore.rules): caForces and every collection under it are read by their own nation alone; caPublic by
   anyone; no client writes either.

   The summary holds only what the view lists (CA_VIEWS.public): whatever else the server hands the writer (divisions,
   strengths, designs, marches) never reaches it. The title comes from the Military Power Index (the server's sum of
   division strengths plus the Home Guard, idea 452: functions/ca-power.js, #839) and the config's thresholds
   (power.titles, functions/ca-config.json): with no thresholds set, the summary carries no title. The index itself is in
   no document anyone reads. sf is when a new nation's protection ends (#839), which other nations' pages say too.

   Every write is refused (ca_off) outside the Forbidden Reach while ca1 is off, so nothing is written in a real region
   before the part goes live. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caOn, caParts } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { CAS_COL } from './ca-casus-core.js';
import { WAR_COL } from './ca-war-core.js';
import { SPY_MODELS, countRange, strengthRange } from './ca-spy-core.js';
import { CA_PUBLIC, mapDrop, mapFace, mapPart, mapSet } from './ca-base-map.js';

export const CA_FORCES = 'caForces';
export { CA_PUBLIC };
export const FORCES_PART = 'ca1';
/* the private collections under caForces/{uid}: a kind is added, never renamed (its key is in every path). bas: the
   nation's military bases, one document each (functions/ca-bases.js, #797); dph: the builds of new models in their five
   design phases, one document a model (functions/ca-phase.js, #814); dec: the wars it declared that the server let
   start, one document a nation declared on (functions/ca-power.js, #839); ord: its orders for units
   (functions/ca-order.js, #819); spy: what its agents know of other nations and when it sent them out, one document a nation
   spied on (functions/ca-spy.js, #853); rep: the battles it fought, as it may know them, one document a battle
   (functions/ca-report-core.js, #834); wrn: the attacks on it that were seen coming, as much of each as its level of warning tells,
   one document a march, until it is there (functions/ca-warnings.js, #856); pas: the friendly armies that passed through its
   land, one document a nation (functions/ca-pass.js, #925); ask: what it asked of a nation that is no friend, or was asked by
   one, passage over its land, one document a nation, with what it was told of others' requests (t-…) and how many it sent in
   a day (_) (functions/ca-ask-core.js, #927); chn and chl: its war channels and their lines, as it
   may know them, one document each (functions/ca-chan-core.js, #847); tel: how warnings reach the player, their
   choices and what was sent (functions/ca-warn-tell.js, #859) */
export const FORCE_KINDS = Object.freeze({ des: 'designs', mar: 'marches', bas: 'bases', dph: 'design builds', dec: 'declarations', ord: 'unit orders', spy: 'files on other nations', cap: 'what it lost in a day', rep: 'battle reports', wrn: 'warnings', chn: 'war channels', chl: 'lines of its war channels', tel: 'how warnings reach the player', pas: 'armies that passed through its land', ask: 'requests for passage' });
/* the Military Power titles, lowest first. They are the same for everyone, so rankings compare like with like
   (decision 20): never per region, never from the config. Their thresholds are the config's power.titles */
export const CA_TITLES = Object.freeze([
  Object.freeze({ k: 'militia', n: 'Militia' }),
  Object.freeze({ k: 'standing', n: 'Standing Army' }),
  Object.freeze({ k: 'regional', n: 'Regional Power' }),
  Object.freeze({ k: 'great', n: 'Great Power' }),
  Object.freeze({ k: 'super', n: 'Superpower' }),
  Object.freeze({ k: 'hyper', n: 'Hyperpower' }),
]);
export const TITLE_CFG = 'power.titles';
export const MAX_BASES = 12;
/* what each view may hold. One writer for every copy of a nation's forces that someone else reads: the public summary
   and a spy's file (#853) now; a defence-pact member's copy in part 3 */
export const CA_VIEWS = Object.freeze({
  public: Object.freeze({ fields: Object.freeze(['bases', 'title', 'sf', 'bl', 'wn', 'ag', 'mb', 'lv']), n: 'everyone' }),
  spy: Object.freeze({ fields: Object.freeze(['dv', 'st', 'md']), n: 'the nation whose agents read it' }),
});

const ID = /^[A-Za-z0-9_-]{1,40}$/;
const idOk = v => typeof v === 'string' && ID.test(v) && v !== '__proto__';
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const timeOk = t => Number.isSafeInteger(t) && t > 0;

/* the title for a Military Power Index: Militia below the first threshold, Hyperpower from the fifth. '' when either is
   missing: no thresholds set, or no index worked out */
export function titleOf(power, at) {
  if (!fin(power) || power < 0 || !Array.isArray(at) || at.length !== CA_TITLES.length - 1 || !at.every(fin)) return '';
  let i = 0;
  while (i < at.length && power >= at[i]) i++;
  return CA_TITLES[i].k;
}
export const titleName = k => (CA_TITLES.find(t => t.k === k) || { n: '' }).n;

/* a base's name, as its kind and word make it (functions/ca-bases.js baseName): Fort Ardent */
const BASE_NM = /^[A-Z][A-Za-z]*( [A-Z][A-Za-z]*){1,2}$/;
/* one base as everyone sees it: where it is, its level, its name (#797), any airstrip or naval base. Nothing of what is
   in it */
function baseOf(b) {
  if (!b || typeof b !== 'object' || !idOk(b.id) || !Number.isInteger(b.hex) || b.hex < 0 || !Number.isInteger(b.lv) || b.lv < 1 || b.lv > 99) return null;
  return { id: b.id, hex: b.hex, lv: b.lv, ...(typeof b.nm === 'string' && b.nm.length <= 40 && BASE_NM.test(b.nm) ? { nm: b.nm } : {}),
    ...(b.air === true ? { air: true } : {}), ...(b.sea === true ? { sea: true } : {}) };
}
/* the writer: what a view may hold of a nation's forces, from what the server knows (src: {bases, power, …}). Only the
   view's fields are made, each from its own rule: nothing else of src is ever copied */
export function viewOf(level, src, { titles, blur } = {}) {
  const V = Object.prototype.hasOwnProperty.call(CA_VIEWS, level) ? CA_VIEWS[level] : null;
  if (!V) throw new HttpsError('internal', 'No such view of a nation’s forces.', { code: 'ca_view' });
  const s = src && typeof src === 'object' ? src : {}, out = {};
  if (V.fields.includes('bases')) {
    const seen = new Set();
    out.bases = (Array.isArray(s.bases) ? s.bases : []).map(baseOf).filter(b => b && !seen.has(b.id) && seen.add(b.id)).slice(0, MAX_BASES);
  }
  /* the title from the index; or, written again without one (a base founded, #797), the title it had */
  if (V.fields.includes('title')) { const t = titleOf(s.power, titles) || (s.power === undefined && titleName(s.title) ? s.title : ''); if (t) out.title = t; }
  /* when a new nation's protection ends (functions/ca-power.js) */
  if (V.fields.includes('sf') && timeOk(s.sf)) out.sf = s.sf;
  /* until when a casus belli that ended without a battle counts against its reputation (functions/ca-casus-due.js, #840) */
  if (V.fields.includes('bl') && timeOk(s.bl)) out.bl = s.bl;
  /* how many times its demands were met without a shot (functions/ca-casus-due.js, #842) */
  if (V.fields.includes('wn') && timeOk(s.wn)) out.wn = s.wn;
  /* until when a war it began without a casus belli counts against its reputation (functions/ca-undeclared.js, #843) */
  if (V.fields.includes('ag') && timeOk(s.ag)) out.ag = s.ag;
  /* when its military buildings moved from its cities to its first base (functions/ca-bld-move.js, #808) */
  if (V.fields.includes('mb') && timeOk(s.mb)) out.mb = s.mb;
  /* until when it is on leave: nobody begins a war with it (functions/ca-leave.js, #852) */
  if (V.fields.includes('lv') && timeOk(s.lv)) out.lv = s.lv;
  /* a spy's file (functions/ca-spy.js): how many divisions it has and how strong they are together, each only as a range
     (blur: the ranges' widths and, by at, where this nation's ladder starts), and the names of their models */
  if (V.fields.includes('dv')) {
    if (!blur || !Number.isInteger(s.divisions) || s.divisions < 0 || !fin(s.strength) || s.strength < 0) throw new HttpsError('internal', 'A spy’s file needs its ranges.', { code: 'ca_view' });
    out.dv = countRange(s.divisions, blur.divs, blur.at('divs'));
    out.st = strengthRange(s.strength, blur.strength, blur.at('strength'));
    out.md = (Array.isArray(s.models) ? s.models : []).filter(idOk).slice(0, SPY_MODELS);
  }
  return out;
}
/* what a summary written again keeps of the one before it (snap: the document as it was, or none): its title, the end of
   a new nation's protection, until when a casus belli without a battle counts against it, how often it won without a shot, and
   until when a war without a casus belli counts against it; and the region it was in, which no view shows (publicSet) */
export const publicKeep = snap => (snap && snap.exists ? { reg: snap.get('reg'), title: snap.get('title'), sf: snap.get('sf'), bl: snap.get('bl'), wn: snap.get('wn'), ag: snap.get('ag'), mb: snap.get('mb'), lv: snap.get('lv') } : {});

/* refused (ca_off) outside the Forbidden Reach while ca1 is off */
export function forcesGate(reg, parts) {
  if (!caOn(reg, FORCES_PART, parts)) throw new HttpsError('failed-precondition', 'That is not open yet.', { code: 'ca_off' });
}
export const forcesRef = (db, uid) => db.doc(CA_FORCES + '/' + uid);
export const publicRef = (db, uid) => db.doc(CA_PUBLIC + '/' + uid);
export function forceRef(db, uid, kind, id) {
  if (!Object.prototype.hasOwnProperty.call(FORCE_KINDS, kind) || !idOk(id)) throw new HttpsError('invalid-argument', 'No such kind of forces document.', { code: 'ca_forces_bad' });
  return db.doc(`${CA_FORCES}/${uid}/${kind}/${id}`);
}
const need = uid => { if (!uidOk(uid)) throw new HttpsError('invalid-argument', 'The forces need a nation.', { code: 'ca_forces_bad' }); };

/* a private document, in a transaction or a batch (w: either): the army (kind and id left out) or one of a kind's.
   The server's own data, never a player's; t is the server's time */
export function forcesSet(w, db, uid, { reg, parts, kind, id, data, now = Date.now() }) {
  need(uid);
  forcesGate(reg, parts);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpsError('invalid-argument', 'A forces document is a record.', { code: 'ca_forces_bad' });
  const ref = kind === undefined ? forcesRef(db, uid) : forceRef(db, uid, kind, id);
  w.set(ref, { ...data, v: 1, t: now, reg });
  return ref;
}

/* the public summary, in a transaction or a batch: written whole each time from the server's data (src) and the title
   thresholds (titles: the config's power.titles). Its copy on the region's base map goes with it, as in each writer below
   (functions/ca-base-map.js); src.reg, which publicKeep gives, is the region it was in until now */
export function publicSet(w, db, uid, { reg, parts, src, titles, now = Date.now() }) {
  need(uid);
  forcesGate(reg, parts);
  const doc = { v: 1, t: now, reg, ...viewOf('public', src, { titles }) };
  w.set(publicRef(db, uid), doc);
  mapSet(w, db, uid, { reg, face: mapFace(doc), was: src && src.reg, now });
  return doc;
}
/* the same fields on the base map, in the region the summary is in (snap, when there was one): with the bases it starts with
   when the writer makes the summary (fresh) */
const partOf = (w, db, uid, { reg, snap, fresh, now, ...part }) => {
  const r = snap && snap.exists ? snap.get('reg') : '';
  mapPart(w, db, uid, { reg: typeof r === 'string' && r ? r : reg, part: { ...(fresh ? { bases: [] } : {}), ...part }, now });
};
/* that alone, in a transaction, whatever else of the summary the same transaction writes (snap: the document as it was
   read): never earlier than it was. kept: what another handler of the run writes the summary again with */
export function publicBlame(w, db, uid, { reg, parts, snap, bl, kept, now = Date.now() }) {
  need(uid);
  forcesGate(reg, parts);
  if (!timeOk(bl)) return;
  const was = snap && snap.exists && timeOk(snap.get('bl')) ? snap.get('bl') : 0, x = { bl: Math.max(was, bl), t: now };
  const had = !!(snap && snap.exists || kept);
  w.set(publicRef(db, uid), had ? x : { v: 1, reg, bases: [], ...x }, { merge: true });
  partOf(w, db, uid, { reg, snap, fresh: !had, now, bl: x.bl });
  if (kept && kept.kept) kept.kept = { ...kept.kept, bl: x.bl };
}
/* a casus belli settled and kept (#842): one more won without a shot, by the nation that sent it. As publicBlame */
export function publicWon(w, db, uid, { reg, parts, snap, kept, now = Date.now() }) {
  need(uid);
  forcesGate(reg, parts);
  const x = { wn: (snap && snap.exists && timeOk(snap.get('wn')) ? snap.get('wn') : 0) + 1, t: now };
  const had = !!(snap && snap.exists || kept);
  w.set(publicRef(db, uid), had ? x : { v: 1, reg, bases: [], ...x }, { merge: true });
  partOf(w, db, uid, { reg, snap, fresh: !had, now, wn: x.wn });
  if (kept && kept.kept) kept.kept = { ...kept.kept, wn: x.wn };
}
/* a war begun without a casus belli (functions/ca-undeclared.js, #843): until when it counts against the nation, never earlier
   than it was. As publicBlame; sf: a new nation's protection, when the same save has just noted it (functions/ca-power.js
   grownNote, which writes a summary of its own) */
export function publicAggress(w, db, uid, { reg, parts, snap, ag, sf, now = Date.now() }) {
  need(uid);
  forcesGate(reg, parts);
  if (!timeOk(ag)) return;
  const had = !!(snap && snap.exists), x = { ag: Math.max(had && timeOk(snap.get('ag')) ? snap.get('ag') : 0, ag), t: now };
  w.set(publicRef(db, uid), had || timeOk(sf) ? x : { v: 1, reg, bases: [], ...x }, { merge: true });
  partOf(w, db, uid, { reg, snap, fresh: !had && !timeOk(sf), now, ag: x.ag });
}
/* on its own: reads the switches and the config itself (each cached 30 seconds) → the summary written */
export async function publicWrite(db, { uid, reg, src, parts, titles, now }) {
  const P = parts || await caParts(db);
  forcesGate(reg, P);
  const T = titles !== undefined ? titles : (await caCfgLoad()).vals[TITLE_CFG];
  const b = db.batch(), doc = publicSet(b, db, uid, { reg, parts: P, src, titles: T, now: now ?? Date.now() });
  await b.commit();
  return doc;
}

/* who holds a hex in the field (#831, functions/ca-fight.js holdRef) */
export const HOLD_COL = 'caHex';
/* a nation that is gone, or a test nation founded again: its forces, its summary and the hexes its divisions held go with it */
export async function forcesForget(db, uid) {
  if (!uidOk(uid)) return;
  const held = await db.collection(HOLD_COL).where('u', '==', uid).get();
  for (let i = 0; i < held.docs.length; i += 400) { const b = db.batch(); for (const d of held.docs.slice(i, i + 400)) b.delete(d.ref); await b.commit(); }
  /* and every casus belli it sent or was sent (functions/ca-casus.js, #840) and every war it fought (functions/ca-war.js,
     #844), which name it */
  for (const [col, f] of [[CAS_COL, 'u'], [CAS_COL, 'd'], [WAR_COL, 'a'], [WAR_COL, 'd']]) { const l = await db.collection(col).where(f, '==', uid).get(); for (let i = 0; i < l.docs.length; i += 400) { const b = db.batch(); for (const d of l.docs.slice(i, i + 400)) b.delete(d.ref); await b.commit(); } }
  await db.recursiveDelete(forcesRef(db, uid));
  /* its summary, and with it its place on the region's base map: a nation without one (every one of a real region while ca1 is
     off) has none there either */
  const pub = await publicRef(db, uid).get(), reg = pub.exists ? pub.get('reg') : '', b = db.batch();
  if (typeof reg === 'string' && reg) mapDrop(b, db, uid, { reg, now: Date.now() });
  b.delete(publicRef(db, uid));
  await b.commit();
}

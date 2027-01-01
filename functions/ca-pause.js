/* One pause rule (#846; docs/ca-pause.md): who asks for a pause of a region's wars, and where it is kept. The rules are
   functions/ca-pause-core.js, what a pause moves functions/ca-pause-due.js, and who refuses while one holds asks
   functions/ca-gate.js caPause.

   Two ask for one, by the same function (pausePut): an admin, from the portal's Forbidden Reach page (here), and the go-live
   of Citadel Ares 1 (PAUSE_STEP, functions/ca-pause-live.js). A region has one pause at a time.

   Where it lives:
     regionStatus/_ca   pz {<region>: {i, a, x, w}} in (default), beside the switches and the levers: every page follows it, and
                        every op reads it with them. Its copy in the Forbidden Reach's database holds the Reach's alone, for the
                        Reach's own pages.
     caRes/{region}     pz, the same pause on the run record of the region's resolver, in the region's own database, written
                        together with a due event of kind pause, which moves everything the pause holds up.
     caPzLog/{id}       {g: the region, i, a: until when it ran before (0: a new one), b: until when it runs now, t, by, note}. Server
                        only. Every change is in the audit log too (ca_pause, ca_pause_sync).
   For a real region the three are one transaction. The Forbidden Reach has a database of its own: (default) is written first, and
   then the Reach, so a failure in between leaves a pause that refuses but does not move yet, which the page shows and
   caPzSync puts right.

   The admin console's ops (functions/admin.js), admins only, from their real account, as the levers' are and not ops of the
   update: caPz (the page), caPzSet {reg, h, note} (a pause of h whole hours from now; one that holds ends h hours from now
   instead, at once for 0) and caPzSync (the Reach's half written again). A region where Citadel Ares 1 is not on has no war of
   it, and cannot be paused. */
import { randomBytes } from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { defaultDb, frDb } from './db.js';
import { CA_DOC, CA_REG, caForget, caOn, caPartsOf, caPause } from './ca-gate.js';
import { CAS_WHY } from './ca-casus-core.js';
import { PAUSE_HOURS_MAX, pauseNew, pauseOk, pauseSet, pausesOf } from './ca-pause-core.js';
import { PAUSE_KIND } from './ca-pause-due.js';
import { dueAdd, resRef, resolveRegion } from './ca-resolver.js';
import DATA from './civic-data.json' with { type: 'json' };

export const CA_PZ_OPS = ['caPz', 'caPzSet', 'caPzSync'];
export const CA_PZ_LOG = 'caPzLog';
const LOG_SHOWN = 25, PART = 'ca1';

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const bad = (m, code = 'ca_pz_bad') => new HttpsError('invalid-argument', m, { code });
const ID = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
export const pauseId = () => [...randomBytes(10)].map(b => ID[b % ID.length]).join('');
/* the regions as the page names them: the Reach first */
const REGS = Object.freeze([{ id: CA_REG, n: 'The Forbidden Reach' }, ...(DATA.regions || []).filter(R => R.id !== CA_REG).map(R => ({ id: R.id, n: R.name || R.id }))]);
const nameOf = id => (REGS.find(R => R.id === id) || { n: id }).n;
const when = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

/* pause p of region reg put on its resolver, in the caller's transaction or batch on the region's own database: from now on its runs
   know it, and the first thing the next one does is to move what it holds up */
export function pausePut(w, db, { reg, parts, p, now }) {
  w.set(resRef(db, reg), { pz: p }, { merge: true });
  return dueAdd(w, db, { reg, parts, k: PAUSE_KIND, at: now, dep: now, d: { i: p.i }, now });
}
/* the Reach's own half: its resolver, and the copy its pages read */
async function reachPut(p, parts, now) {
  const db = frDb();
  await db.runTransaction(async tx => {
    await tx.get(resRef(db, CA_REG));
    tx.set(db.doc(CA_DOC), { pz: { [CA_REG]: p } }, { mergeFields: ['pz'] });
    pausePut(tx, db, { reg: CA_REG, parts, p, now });
  });
}
/* carried out at once: the tick does it within a minute otherwise */
async function carry(reg, parts, now) {
  try { await resolveRegion(reg === CA_REG ? frDb() : defaultDb(), reg, { now, by: 'pause', parts }); } catch (e) { console.warn('ca-pause resolve', reg, String(e && e.message).slice(0, 200)); }
}

/* the page: every region, whether it can be paused, its latest pause, the Reach's half, and the recent changes */
async function pageOf(now) {
  const db = defaultDb(), fr = frDb();
  const [sw, copy, run, logQ] = await Promise.all([
    db.doc(CA_DOC).get(),
    fr.doc(CA_DOC).get().catch(() => null),
    resRef(fr, CA_REG).get().catch(() => null),
    db.collection(CA_PZ_LOG).orderBy('t', 'desc').limit(LOG_SHOWN).get(),
  ]);
  const d = sw.exists ? sw.data() : null, parts = caPartsOf(d), P = pausesOf(d), mine = P[CA_REG] || null;
  const same = s => { const q = s && s.exists ? s.get('pz') : null, p = pauseOk(q && s.ref.path === CA_DOC ? q[CA_REG] : q); return mine ? !!p && p.i === mine.i && p.x === mine.x : true; };
  const log = logQ.docs.map(x => ({ g: x.get('g') || '', a: num(x.get('a')), b: num(x.get('b')), t: num(x.get('t')), by: x.get('by') || '', note: x.get('note') || '' }));
  const uids = [...new Set(log.map(x => x.by).filter(Boolean))];
  const named = uids.length ? await db.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [];
  const names = Object.fromEntries(named.filter(x => x.exists).map(x => [x.id, text(x.get('name'), 80)]));
  return { at: now, max: PAUSE_HOURS_MAX, regs: REGS.map(R => ({ ...R, on: caOn(R.id, PART, parts), pz: P[R.id] || null })), behind: copy === null || run === null ? null : !(same(copy) && same(run)), log, names };
}

/* a region's wars paused for h hours from now, or its pause set to end h hours from now: one transaction on the switches' document, the
   log, the audit entry and, for a real region, its resolver */
async function setPause(actor, d, now) {
  const reg = text(d && d.reg, 40), note = text(d && d.note, 300), h = d && d.h;
  if (!REGS.some(R => R.id === reg)) throw bad('Choose one of the regions.');
  if (!Number.isInteger(h) || h < 0 || h > PAUSE_HOURS_MAX) throw bad(`Choose a whole number of hours, ${PAUSE_HOURS_MAX} at the most.`, 'ca_pz_hours');
  const db = defaultDb(), ref = db.doc(CA_DOC), id = pauseId();
  const out = await db.runTransaction(async tx => {
    const s = await tx.get(ref), data = s.exists ? s.data() : null, parts = caPartsOf(data), was = pausesOf(data)[reg] || null, on = !!was && now < was.x;
    if (!caOn(reg, PART, parts)) throw new HttpsError('failed-precondition', 'The new wars are not open in that region yet, so there is nothing to pause.', { code: 'ca_off' });
    if (reg !== CA_REG) await tx.get(resRef(db, reg));
    const p = on ? pauseSet(was, h, now) : pauseNew(id, h, now, 'admin');
    if (!p) throw on ? bad(`A pause lasts ${PAUSE_HOURS_MAX} hours at the most, from its beginning.`, 'ca_pz_hours') : bad('That region’s wars are not paused.', 'ca_pz_none');
    tx.set(ref, { pz: { ...pausesOf(data), [reg]: p } }, { mergeFields: ['pz'] });
    tx.set(db.collection(CA_PZ_LOG).doc(), { g: reg, i: p.i, a: on ? was.x : 0, b: p.x, t: now, by: actor, note });
    const say = !on ? `Paused until ${when(p.x)}` : h === 0 ? 'The pause ended early' : `The pause now ends ${when(p.x)}, and not ${when(was.x)}`;
    tx.set(db.collection('adminAudit').doc(), { actor, action: 'ca_pause', target: reg, name: nameOf(reg), reason: `${say}${note ? '. ' + note : ''}`, outcome: 'completed', at: FieldValue.serverTimestamp() });
    if (reg !== CA_REG) pausePut(tx, db, { reg, parts, p, now });
    return { p, parts, was: on ? was.x : 0 };
  });
  caForget(); /* this instance hears it at once; the others within 30 seconds (caPause) */
  let warn = '';
  if (reg === CA_REG) try { await reachPut(out.p, out.parts, now); } catch (e) { console.warn('ca-pause: the Forbidden Reach’s half was not written', e); warn = 'The Forbidden Reach’s own half could not be written, so its marches are not held yet: copy it again from this page.'; }
  if (!warn) await carry(reg, out.parts, now);
  return { reg, pz: out.p, was: out.was, ...(warn ? { warn } : {}) };
}

/* the Reach's half written again from (default)'s */
async function sync(actor, now) {
  const db = defaultDb(), s = await db.doc(CA_DOC).get(), data = s.exists ? s.data() : null, p = pausesOf(data)[CA_REG], parts = caPartsOf(data);
  if (!p) throw bad('The Forbidden Reach has never been paused.', 'ca_pz_none');
  await reachPut(p, parts, now);
  await db.collection('adminAudit').doc().set({ actor, action: 'ca_pause_sync', target: CA_REG, reason: 'The pause copied into the Forbidden Reach again', outcome: 'completed', at: FieldValue.serverTimestamp() });
  await carry(CA_REG, parts, now);
  return { pz: p };
}

export async function caPzAdmin(actor, d, now = Date.now()) {
  if (d.op === 'caPz') return pageOf(now);
  if (d.op === 'caPzSet') { const r = await setPause(actor, d, now); return { ...r, page: await pageOf(now) }; }
  if (d.op === 'caPzSync') { const r = await sync(actor, now); return { ...r, page: await pageOf(now) }; }
  throw new HttpsError('invalid-argument', 'Unknown action.');
}

/* a save that begins a war while the wars of its region are paused is refused, and names the nation, so that the page takes the war back
   out and saves again (functions/civic.js; the game's cpwRefused). ids: the wars of record n that are not as the saved record (before)
   has them; npc: is an id a computer nation's. One with a computer nation that began before the pause did, by its own time, goes
   through: nothing of it can be fought until the pause is over */
export async function pauseSave(db, { reg, before, n, ids, npc, now = Date.now() }) {
  const at = (r, id) => num(plain(r) && plain(r.wars) && plain(r.wars[id]) ? r.wars[id].t : 0), fresh = ids.filter(id => at(n, id) > 0 && at(n, id) !== at(before, id));
  if (!fresh.length) return;
  const p = await caPause(db, reg, now), d = p && fresh.find(id => !npc(id) || at(n, id) >= p.a);
  if (d) throw new HttpsError('failed-precondition', CAS_WHY.ca_cas_pause, { code: 'ca_cas_pause', d, until: p.x });
}

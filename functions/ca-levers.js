/* The levers: a switch per feature group (#794; docs/forbidden-reach.md › The ship-dark gate › The levers).

   Beside the part switches, an admin can stop one group of features without turning its whole part back: casus belli,
   campaigns, the market and aid, spies and leaks and bombing, demolitions and floods and mines, forgery and
   interception (CA_GROUPS in functions/ca-gate.js, which reads them). Each lever is
     on      no key: the group runs wherever its part is on (the Forbidden Reach always; a real region once it shipped);
     reach   on in the Forbidden Reach alone: the real regions are spared it while it is put right, and testers keep it;
     off     off everywhere, the Reach included.
   A lever never opens what its part has not: until the part ships, its groups run in the Reach alone, whatever the lever.

   Where it lives:
     regionStatus/_ca   lv {<group>: 'reach' | 'off'}, lvt  in (default), beside the part switches (parts, since, off,
                                                           back), which the go-live writes. The server and every real
                                                           region's page read it there.
                        the same lv in the Forbidden Reach's database: the Reach's pages read the regions' status there.
                        Written after (default)'s, so a failure leaves the real world right and the Reach's pages behind,
                        which the portal shows and caLvSync puts right. The server always reads (default)'s.
     caLvLog/{id}       {g, a, b, t, by, note}: one per change, from a to b. Server only (no rule: no client reads it).
   and every change, and every copy into the Reach, is in the audit log (adminAudit, ca_lever and ca_lever_sync).

   The admin console's ops (functions/admin.js), admins only, from their real account: caLv (the page), caLvSet (one
   lever to a state, with a note) and caLvSync (the Reach's copy written again). Not ops of the update (CA_OPS): the
   levers must work before the parts do, so the console's gate lets them through. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { defaultDb, frDb } from './db.js';
import { CA_DOC, CA_PARTS, CA_GROUPS, CA_LV_STATES, caLvOf, caPartsOf, caForget } from './ca-gate.js';

export const CA_LV_OPS = ['caLv', 'caLvSet', 'caLvSync'];
export const CA_LV_LOG = 'caLvLog';
const LOG_SHOWN = 25;
/* what each state is called on the page and in the log */
export const CA_LV_WORDS = Object.freeze({ on: 'On', reach: 'Forbidden Reach only', off: 'Off everywhere' });

const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const bad = (m, code = 'ca_lv_bad') => new HttpsError('invalid-argument', m, { code });
/* what the document holds of the levers: only those not on, so no document and an empty map say the same */
export const lvStored = lv => Object.fromEntries(Object.keys(CA_GROUPS).filter(g => lv[g] !== 'on').map(g => [g, lv[g]]));
const sameLv = (a, b) => Object.keys(CA_GROUPS).every(g => a[g] === b[g]);

/* the Reach's copy of the levers */
async function mirror(lv, now) {
  await frDb().doc(CA_DOC).set({ lv: lvStored(lv), lvt: now }, { mergeFields: ['lv', 'lvt'] });
}
async function mirrored(lv, now) {
  try { await mirror(lv, now); return ''; } catch (e) { console.warn('ca-levers: the Forbidden Reach copy was not written', e); return 'The Forbidden Reach’s copy could not be written: copy it again from this page.'; }
}

/* the page: every group with its lever, its parts and whether they are live, the Reach's copy, and the recent changes */
async function pageOf(now) {
  const db = defaultDb(), fr = frDb();
  const [sw, copy, logQ] = await Promise.all([
    db.doc(CA_DOC).get(),
    fr.doc(CA_DOC).get().catch(() => null),
    db.collection(CA_LV_LOG).orderBy('t', 'desc').limit(LOG_SHOWN).get(),
  ]);
  const d = sw.exists ? sw.data() : null, lv = caLvOf(d), parts = caPartsOf(d);
  const reach = copy === null ? null : caLvOf(copy.exists ? copy.data() : null);
  const log = logQ.docs.map(x => ({ g: x.get('g') || '', a: x.get('a') || 'on', b: x.get('b') || 'on', t: Number(x.get('t')) || 0, by: x.get('by') || '', note: x.get('note') || '' }));
  const uids = [...new Set(log.map(x => x.by).filter(Boolean))];
  const named = uids.length ? await db.getAll(...uids.map(u => db.doc('nations/' + u)), { fieldMask: ['name'] }) : [];
  const names = Object.fromEntries(named.filter(x => x.exists).map(x => [x.id, text(x.get('name'), 80)]));
  const groups = Object.fromEntries(Object.entries(CA_GROUPS).map(([g, x]) => [g, { n: x.n, parts: x.parts.map(p => ({ k: p, n: CA_PARTS[p], live: parts[p] })) }]));
  return { at: now, lv, reach, behind: reach !== null && !sameLv(lv, reach), groups, states: CA_LV_STATES, words: CA_LV_WORDS, log, names };
}

/* one lever to a state: {g, to, note}. One transaction on the switches' document, its log and the audit entry */
async function setLever(actor, d, now) {
  const g = text(d && d.g, 8), to = text(d && d.to, 8), note = text(d && d.note, 300);
  if (!has(CA_GROUPS, g)) throw bad('Choose one of the feature groups.');
  if (!CA_LV_STATES.includes(to)) throw bad('Choose On, Forbidden Reach only or Off everywhere.');
  const db = defaultDb(), ref = db.doc(CA_DOC);
  const out = await db.runTransaction(async tx => {
    const s = await tx.get(ref), lv = caLvOf(s.exists ? s.data() : null), from = lv[g];
    if (from === to) return { lv, from, changed: false };
    const next = { ...lv, [g]: to };
    tx.set(ref, { lv: lvStored(next), lvt: now }, { mergeFields: ['lv', 'lvt'] });
    tx.set(db.collection(CA_LV_LOG).doc(), { g, a: from, b: to, t: now, by: actor, note });
    tx.set(db.collection('adminAudit').doc(), { actor, action: 'ca_lever', target: g, reason: `${CA_GROUPS[g].n}: ${CA_LV_WORDS[from]} → ${CA_LV_WORDS[to]}${note ? '. ' + note : ''}`, outcome: 'completed', at: FieldValue.serverTimestamp() });
    return { lv: next, from, changed: true };
  });
  caForget(); /* this instance hears it at once; the others within 30 seconds (caParts) */
  const warn = out.changed ? await mirrored(out.lv, now) : '';
  return { g, from: out.from, to, unchanged: !out.changed, ...(warn ? { warn } : {}) };
}

/* the Reach's copy written again from (default)'s levers */
async function sync(actor, now) {
  const db = defaultDb(), s = await db.doc(CA_DOC).get(), lv = caLvOf(s.exists ? s.data() : null);
  await mirror(lv, now);
  await db.collection('adminAudit').doc().set({ actor, action: 'ca_lever_sync', target: 'forbidden', reason: 'The levers copied into the Forbidden Reach again', outcome: 'completed', at: FieldValue.serverTimestamp() });
  return { lv };
}

export async function caLvAdmin(actor, d, now = Date.now()) {
  if (d.op === 'caLv') return pageOf(now);
  if (d.op === 'caLvSet') { const r = await setLever(actor, d, now); return { ...r, page: await pageOf(now) }; }
  if (d.op === 'caLvSync') { const r = await sync(actor, now); return { ...r, page: await pageOf(now) }; }
  throw new HttpsError('invalid-argument', 'Unknown action.');
}

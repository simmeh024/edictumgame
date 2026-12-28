// The write of a new visitor's steps (accounts, op 'visit'): one set, of a day's totals. What is counted, for whom and why is
// in visits-core.js.
import { FieldValue } from 'firebase-admin/firestore';
import { visitNew, VISIT_PARTS } from './visits-core.js';

export async function visitStep(db, auth, d, now = Date.now(), part = Math.floor(Math.random() * VISIT_PARTS)) {
  const v = visitNew(auth.uid, auth.token, d, now);
  if (v) await db.doc(`visitDays/${v.day}-${part}`).set({ d: v.day, [v.on]: Object.fromEntries(v.s.map(k => [k, FieldValue.increment(1)])) }, { merge: true });
  return { ok: true };
}

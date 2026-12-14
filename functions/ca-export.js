/* The rollback export (docs/forbidden-reach.md › 16; part 0, PR 17; #779; ideas 358, 359, 441).

   Just before a press turns any switch on (functions/ca-golive.js caGoRun), the server copies every nation in the real
   regions, each of its five documents as it is (nations/, nationx/, nationp/, space/ and summaries/), into
   caExport/{press}/caxRows/{uid}~{collection}. A nation's five are read together, in pages of PAGE nations, each page at
   one moment (a read-only transaction), so a record and its private halves always agree (its xt and pt). If the export
   fails, nothing goes live.
   The export is the emergency way back, the second of two. The first, turning a switch back (#778), keeps everyone's
   progress. A restore puts every exported nation back as it was just before the switch, which undoes everything its
   player did since:
     1. the dry run (op caRestoreDry). It shows the export, its 48 hours and the parts it was taken for: each must be off
        (turned back first, its turn-back steps finished, no press waiting for it). It counts the nations it would put
        back, those deleted since (they stay deleted: a player's deletion stands), those founded since (kept as they
        are), and the accounts that paid since. It writes nothing.
     2. one confirmation (op caRestore), with the word RESTORE typed. The server runs the dry run again and refuses if it
        fails or no longer matches (its digest). The restore is recorded on the export and logged (ca_restore). Then
        each nation is put back in a transaction of its own: its five documents as they were exported (one absent then is
        removed), the record's revision one past the one it holds now, so every open page takes the restored record as
        the newest save (game/parts/js/0410-state-storage.js, syncOwnNation). Then the purchases are applied again: every
        account with a payment, a subscription change, a refund or a chargeback since the export is worked out again
        from its billing records (functions/shop.js settle). A restore never touches those records, nor shop/ or finery/.
        The restore ends restored (ca_restore_done) or failed (ca_restore_failed). A failed or stopped one is run again
        from where it stopped (ca_restore_again): each nation put back is marked on its row.
   The export is deleted 48 hours after it was made, whatever its state. The every-minute clock (caGoClock) deletes it in
   the minute it falls due (ca_export_deleted), and Firestore's TTL on exp is the backstop. No rule lets a client read
   it, admins included: admins see it only through the console. Point-in-time recovery (7 days) stays behind both ways
   back. */
import { createHash } from 'node:crypto';
import { FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_PARTS, CA_DOC, caPartsOf } from './ca-gate.js';
import { CA_GO_COL, CA_GO_NEXT, CA_GO_STALE, caGoQueue, caBackFacts, caBackBusy } from './ca-golive.js';

export const CA_X_COL = 'caExport';
export const CA_X_ROWS = 'caxRows';
/* the exports still kept, {x: {press: until}}: what the clock reads, beside the press queue, to delete each in its minute */
export const CA_X_LIVE = CA_X_COL + '/_live';
export const CA_X_KEEP = 48 * 36e5;
/* a nation's documents, the record first */
export const CA_X_DOCS = Object.freeze(['nations', 'nationx', 'nationp', 'space', 'summaries']);
export const CA_X_WORD = 'RESTORE';
const PAGE = 100, LANES = 16, LIST = 10;
const X_ID = /^g[0-9a-f]{19}$/;

const text = (v, max = 128) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const sha = s => createHash('sha256').update(s).digest('hex');
const bad = (msg, code) => new HttpsError('invalid-argument', msg, { code });
const refuse = (msg, code, extra) => new HttpsError('failed-precondition', msg, { code, ...extra });
const utc = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const partsOf = a => (Array.isArray(a) ? a : []).filter(k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(CA_PARTS, k));
const audit = (tx, db, e) => tx.create(db.collection('adminAudit').doc(), { ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
const auditNow = (db, e) => db.collection('adminAudit').doc().set({ ...e, outcome: e.outcome || 'completed', at: FieldValue.serverTimestamp() });
const msgOf = e => text(String(e && e.message || e), 300);

/* where a nation's document is kept in an export */
export const caRowId = (uid, col) => uid + '~' + col;
const rows = (db, id) => db.collection(CA_X_COL + '/' + id + '/' + CA_X_ROWS);
const rowRef = (db, id, uid, col) => rows(db, id).doc(caRowId(uid, col));

/* runs fn over the items, LANES at a time */
async function lanes(items, fn, k = LANES) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(k, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

/* the export chosen to restore */
export function caExportId(v) {
  if (typeof v !== 'string' || !X_ID.test(v)) throw bad('Choose an export.', 'ca_export');
  return v;
}

/* ───────── the export, just before a press turns a switch on ───────── */
export async function caExportMake(db, press, p, { now = Date.now() } = {}) {
  const ref = db.doc(CA_X_COL + '/' + press), liveRef = db.doc(CA_X_LIVE), parts = partsOf(p && p.parts);
  const until = now + CA_X_KEEP, exp = Timestamp.fromMillis(until);
  await ref.set({ press, parts, by: (p && p.by) || '', at: now, until, exp, state: 'making', n: 0, docs: 0 });
  await liveRef.set({ x: { [press]: until }, t: now }, { merge: true });
  let n = 0, docs = 0, last = '';
  try {
    for (;;) {
      let q = db.collection('nations').orderBy(FieldPath.documentId()).limit(PAGE);
      if (last) q = q.startAfter(last);
      /* one page at one moment: each record with its private halves, its space record and its summary */
      const page = await db.runTransaction(async tx => {
        const qs = await tx.get(q);
        if (qs.empty) return [];
        const side = await tx.getAll(...qs.docs.flatMap(s => CA_X_DOCS.slice(1).map(c => db.doc(c + '/' + s.id))));
        return qs.docs.map((s, i) => [s, ...side.slice(i * 4, i * 4 + 4)]);
      }, { readOnly: true });
      if (!page.length) break;
      await lanes(page, async snaps => {
        const uid = snaps[0].id, b = db.batch();
        snaps.forEach((s, j) => { if (s.exists) { b.set(rowRef(db, press, uid, CA_X_DOCS[j]), { c: CA_X_DOCS[j], u: uid, d: s.data(), exp }); docs++; } });
        await b.commit();
      });
      n += page.length; last = page[page.length - 1][0].id;
      if (page.length < PAGE) break;
    }
  } catch (e) {
    /* a half-made export is no way back: it is deleted in the clock's next minute */
    const error = msgOf(e), t = Date.now();
    await ref.update({ state: 'failed', error, n, docs, until: t, exp: Timestamp.fromMillis(t) });
    await liveRef.set({ x: { [press]: t }, t }, { merge: true });
    await auditNow(db, { actor: (p && p.by) || '', action: 'ca_export_failed', target: press, name: parts.join(', '), reason: error, outcome: 'failed' });
    throw e;
  }
  const done = Date.now();
  await ref.update({ state: 'ready', done, n, docs });
  await auditNow(db, { actor: (p && p.by) || '', action: 'ca_export_made', target: press, name: parts.join(', '),
    reason: `${n} nations exported just before ${parts.join(', ')} went live; deleted ${utc(until)}` });
  return { id: press, at: now, until, n, docs };
}

/* ───────── deleting it after 48 hours ───────── */
/* the clock, every minute (caGoClock): the exports whose 48 hours are over, from the list it read beside the queue */
export function caExportsDue(live, now) {
  const x = live && live.x && typeof live.x === 'object' ? live.x : {};
  return Object.keys(x).filter(id => X_ID.test(id) && Number(x[id]) <= now).sort();
}
export async function caExportDelete(db, id, { now = Date.now(), why = '48 hours after it was made' } = {}) {
  const ref = db.doc(CA_X_COL + '/' + id), s = await ref.get(), X = s.exists ? s.data() : null;
  await db.recursiveDelete(ref);
  await db.doc(CA_X_LIVE).set({ x: { [id]: FieldValue.delete() }, t: now }, { merge: true });
  if (X) await auditNow(db, { actor: 'system', action: 'ca_export_deleted', target: id, name: partsOf(X.parts).join(', '),
    reason: `The rollback export of ${Number(X.n) || 0} nations deleted, ${why}` });
  return { id, deleted: !!X };
}

/* ───────── the restore ───────── */
/* the accounts with a payment, a subscription change, a refund or a chargeback since the export: the billing records the
   Paddle notifications stored (and the server's own questions to Paddle), whose accounts the restore works out again */
export async function caPaidSince(db, at) {
  const [txs, subs, adjs] = await Promise.all([
    db.collection('shopTx').where('paid', '>=', at).select('uid', 'payer').get(),
    db.collection('shopSubs').where('occ', '>=', at).select('uid').get(),
    db.collection('shopAdj').where('occ', '>=', at).select('txn').get()]);
  const out = new Set(), add = v => { if (typeof v === 'string' && v && v.length <= 128) out.add(v); };
  for (const s of txs.docs) { add(s.get('uid')); add(s.get('payer')); }
  for (const s of subs.docs) add(s.get('uid'));
  const txns = [...new Set(adjs.docs.map(s => s.get('txn')).filter(t => typeof t === 'string' && /^txn_[a-z0-9]{8,64}$/.test(t)))];
  for (let i = 0; i < txns.length; i += 100)
    for (const s of await db.getAll(...txns.slice(i, i + 100).map(t => db.doc('shopTx/' + t)), { fieldMask: ['uid', 'payer'] })) { add(s.get('uid')); add(s.get('payer')); }
  return [...out].sort();
}
/* a restore whose run stopped half-way (its instance died) or failed may be run again */
const restoreAgain = (R, now) => !!R && (R.state === 'failed' || (R.state === 'running' && now - (+R.runAt || 0) > CA_GO_STALE));
/* what a confirmation would do: restore, run a failed or stopped restore again, or nothing */
export function caRestoreMode(X, now) {
  if (!X || X.state !== 'ready') return '';
  if (!X.restore) return 'restore';
  return restoreAgain(X.restore, now) ? 'again' : '';
}
/* what a restore's confirmation must match: the export, what the confirmation would do, the parts' switches, a press or a
   turn-back under way, and how far a restore got. Not the counts that move as players play */
export function caRestoreDigest(d) {
  return sha(JSON.stringify({ x: d.id, m: d.mode, s: d.state, r: d.restore ? [d.restore.state, d.restore.tries] : '', on: d.parts.map(k => [k, !!d.on[k]]),
    q: d.pending, b: d.backBusy, done: d.done })).slice(0, 16);
}
function restoreOut(R) {
  if (!R || typeof R !== 'object') return null;
  return { state: R.state || '', by: R.by || '', byName: R.byName || '', t: +R.t || 0, runAt: +R.runAt || 0, doneAt: +R.doneAt || 0, tries: +R.tries || 0,
    put: +R.put || 0, gone: +R.gone || 0, settled: +R.settled || 0, unsettled: Array.isArray(R.unsettled) ? R.unsettled : [], error: R.error || '' };
}
/* the exported nations: each one's account, and whether a restore has put it back already */
async function exported(db, id) {
  return (await rows(db, id).where('c', '==', 'nations').select('u', 'r').get()).docs.map(s => ({ u: s.get('u'), r: +s.get('r') || 0 })).filter(x => typeof x.u === 'string' && x.u);
}

/* the dry run: what restoring the export would do, and whether it can. It reads, and writes nothing */
export async function caRestoreDry(db, data, { now = Date.now() } = {}) {
  const id = caExportId(data && data.id);
  const [x, sw, nx] = await db.getAll(db.doc(CA_X_COL + '/' + id), db.doc(CA_DOC), db.doc(CA_GO_NEXT));
  if (!x.exists) throw refuse('That export is not there: it was deleted 48 hours after it was made, or never made.', 'ca_export_gone');
  const X = x.data(), d = sw.exists ? sw.data() : null, on = caPartsOf(d), parts = partsOf(X.parts), mode = caRestoreMode(X, now);
  const queue = caGoQueue(nx.exists ? nx.data() : null);
  const pending = parts.map(k => { const e = queue.find(q => q.parts.includes(k)); return e ? e.id : ''; });
  /* a part turned back whose own turn-back steps are not finished (#778) */
  const lastBack = parts.map(k => caBackFacts(d, k).last);
  const backBusy = await Promise.all(lastBack.map(b => b ? db.doc(CA_GO_COL + '/' + b).get().then(s => s.exists && caBackBusy(s.data()) ? b : '') : ''));
  const list = await exported(db, id), done = list.filter(e => e.r).length, todo = list.filter(e => !e.r);
  /* the records still there, of the nations still to put back */
  let back = 0;
  for (let i = 0; i < todo.length; i += 300)
    back += (await db.getAll(...todo.slice(i, i + 300).map(e => db.doc('nations/' + e.u)), { fieldMask: ['rev'] })).filter(s => s.exists).length;
  const gone = todo.length - back;
  const total = (await db.collection('nations').count().get()).data().count;
  const fresh = Math.max(0, total - back - done);
  const paid = (await caPaidSince(db, +X.at || 0)).length;
  const until = +X.until || 0, R = restoreOut(X.restore);
  const problems = [];
  if (X.state === 'making') problems.push(now - (+X.at || 0) > CA_GO_STALE ? 'This export stopped before it was finished, so it cannot be restored.' : 'This export is still being made.');
  else if (X.state === 'failed') problems.push('This export failed before it was finished, so it cannot be restored.');
  else if (R && R.state === 'done') problems.push(`It was restored ${utc(R.doneAt)}.`);
  else if (R && R.state === 'running' && !restoreAgain(X.restore, now)) problems.push('It is being restored right now.');
  if (now > until && X.state === 'ready') problems.push(`Its 48 hours ended ${utc(until)}: it can no longer be restored.`);
  for (const [i, k] of parts.entries()) {
    if (on[k]) problems.push(`${k} is still on in the real regions. Turn it back first (Live in the real regions › Turn back…).`);
    if (backBusy[i]) problems.push(`${k} was turned back, and that turn-back’s own steps have not finished (${backBusy[i]}). Run them again first.`);
    if (pending[i]) problems.push(`A press for ${k} is waiting or under way (${pending[i]}). Cancel it first.`);
  }
  const out = { at: now, id, parts, on: Object.fromEntries(parts.map(k => [k, !!on[k]])), made: +X.at || 0, until, left: Math.max(0, until - now), state: X.state || '', mode,
    restore: R, n: +X.n || 0, docs: +X.docs || 0, back, gone, done, fresh, paid, pending, backBusy, problems, ok: !problems.length };
  out.digest = caRestoreDigest(out);
  return out;
}

/* one nation put back, in a transaction of its own: its five documents as exported, the record's revision one past the
   one it holds now. A nation deleted since stays deleted. Run again, a nation already put back is left as it is */
async function restoreOne(db, id, uid) {
  const rowRefs = CA_X_DOCS.map(c => rowRef(db, id, uid, c)), liveRefs = CA_X_DOCS.map(c => db.doc(c + '/' + uid));
  return db.runTransaction(async tx => {
    const got = await tx.getAll(...rowRefs, ...liveRefs), kept = got.slice(0, 5), cur5 = got.slice(5);
    if (!kept[0].exists) return 'missing';
    if (kept[0].get('r')) return 'done';
    const t = Date.now();
    if (!cur5[0].exists) { tx.update(kept[0].ref, { r: t, gone: true }); return 'gone'; }
    const cur = cur5[0].data(), rec = { ...kept[0].get('d'), rev: (Number(cur.rev) || 0) + 1, ts: FieldValue.serverTimestamp() };
    /* once there, these stay (the rules, and functions/civic.js serverSave): expanded storage, and a desk that has held more
       than five edicts */
    if (cur.storageV === 1) rec.storageV = 1;
    if (cur.iq === 1) rec.iq = 1;
    tx.set(liveRefs[0], rec);
    for (let j = 1; j < CA_X_DOCS.length; j++) {
      if (kept[j].exists) tx.set(liveRefs[j], kept[j].get('d'));
      else if (cur5[j].exists) tx.delete(liveRefs[j]);
    }
    tx.update(kept[0].ref, { r: t });
    return 'put';
  });
}

/* the confirmation: the dry run again, then the restore, recorded on the export and logged, and run */
export async function caRestore(db, actor, byName, data, { now = Date.now() } = {}) {
  if (text(data && data.word, 20) !== CA_X_WORD) throw bad(`Type ${CA_X_WORD} to restore the export.`, 'ca_word');
  const dry = await caRestoreDry(db, data, { now });
  if (!dry.ok) throw refuse('This export cannot be restored: ' + dry.problems.join(' '), !dry.mode ? 'ca_restore_no' : now > dry.until ? 'ca_restore_late' : dry.parts.some(k => dry.on[k]) ? 'ca_restore_live' : 'ca_restore_no', { problems: dry.problems });
  if (text(data && data.digest, 40) !== dry.digest) throw refuse('Something changed since the dry run. Run it again and read it before you restore.', 'ca_changed');
  const id = dry.id, ref = db.doc(CA_X_COL + '/' + id);
  let X = null, already = false, tries = 0;
  await db.runTransaction(async tx => {
    const [x, sw, nx] = await tx.getAll(ref, db.doc(CA_DOC), db.doc(CA_GO_NEXT));
    if (!x.exists) throw refuse('That export is not there: it was deleted 48 hours after it was made.', 'ca_export_gone');
    X = x.data();
    const on = caPartsOf(sw.exists ? sw.data() : null), parts = partsOf(X.parts), q = caGoQueue(nx.exists ? nx.data() : null);
    /* checked again inside the transaction, on the server's clock */
    if (now > (+X.until || 0)) throw refuse(`Its 48 hours ended ${utc(+X.until || 0)}: it can no longer be restored.`, 'ca_restore_late');
    if (parts.some(k => on[k])) throw refuse(`${parts.filter(k => on[k]).join(', ')} is on in the real regions again. Turn it back first.`, 'ca_restore_live');
    if (parts.some(k => q.some(e => e.parts.includes(k)))) throw refuse('A press for its parts is waiting or under way. Cancel it first.', 'ca_pending');
    /* a second confirmation finds the restore taken */
    if (caRestoreMode(X, now) !== dry.mode) { already = true; return; }
    const R = X.restore || null;
    tries = (+(R && R.tries) || 0) + 1;
    tx.update(ref, { restore: { state: 'running', by: actor, byName: text(byName, 80), t: (R && +R.t) || now, runAt: now, tries } });
    audit(tx, db, { actor, action: dry.mode === 'again' ? 'ca_restore_again' : 'ca_restore', target: id, name: parts.join(', '),
      reason: `${dry.mode === 'again' ? 'Restoring again' : 'Restoring'} the nations as they were ${utc(+X.at || 0)}, just before ${parts.join(', ')} went live (${dry.back} to put back)` });
  });
  if (already) return { id, already: true, restore: restoreOut(X && X.restore) };
  return { id, ...(await caRestoreRun(db, actor, id, X, tries, { now })) };
}

async function caRestoreRun(db, actor, id, X, tries, { now }) {
  const ref = db.doc(CA_X_COL + '/' + id), parts = partsOf(X.parts), errors = [];
  let put = 0, gone = 0;
  try {
    const todo = (await exported(db, id)).filter(e => !e.r).map(e => e.u);
    await lanes(todo, async uid => {
      try { const r = await restoreOne(db, id, uid); if (r === 'put') put++; else if (r === 'gone') gone++; }
      catch (e) { errors.push(uid + ': ' + msgOf(e)); }
    });
  } catch (e) { errors.push(msgOf(e)); }
  /* the purchases since, applied again from the billing records */
  let settled = 0;
  const unsettled = [];
  try {
    const paid = await caPaidSince(db, +X.at || 0);
    if (paid.length) {
      const { shopResettle } = await import('./shop.js');
      for (const uid of paid) { try { await shopResettle(uid); settled++; } catch (e) { unsettled.push(uid); } }
    }
  } catch (e) { errors.push('The purchases since could not be applied again: ' + msgOf(e)); }
  const end = Date.now(), prev = restoreOut(X.restore);
  const error = errors.length ? `${errors.length} ${errors.length === 1 ? 'thing' : 'things'} failed: ${errors.slice(0, 5).join(' · ')}. Run the restore again.` : '';
  const R = { state: error ? 'failed' : 'done', by: actor, byName: prev ? prev.byName : '', t: (prev && prev.t) || now, runAt: now, doneAt: end, tries,
    put: ((prev && prev.put) || 0) + put, gone: ((prev && prev.gone) || 0) + gone, settled, unsettled: unsettled.slice(0, 20), ...(error ? { error } : {}) };
  await db.runTransaction(async tx => {
    const x = await tx.get(ref);
    if (!x.exists) return;
    R.byName = (x.get('restore') && x.get('restore').byName) || R.byName;
    tx.update(ref, { restore: R });
    audit(tx, db, { actor, action: error ? 'ca_restore_failed' : 'ca_restore_done', target: id, name: parts.join(', '),
      reason: error || `${R.put} nations put back as they were ${utc(+X.at || 0)}${R.gone ? `, ${R.gone} deleted since left deleted` : ''}; ${settled} ${settled === 1 ? 'account' : 'accounts'} that paid since worked out again${unsettled.length ? ` (${unsettled.length} could not be)` : ''}`,
      ...(error ? { outcome: 'failed' } : {}) });
  });
  return { restore: restoreOut(R) };
}

/* ───────── the list on the portal ───────── */
export async function caExportList(db, { now = Date.now(), on = {} } = {}) {
  const qs = await db.collection(CA_X_COL).orderBy('at', 'desc').limit(LIST).get();
  return qs.docs.filter(s => X_ID.test(s.id)).map(s => {
    const X = s.data(), parts = partsOf(X.parts), until = +X.until || 0, R = restoreOut(X.restore), mode = caRestoreMode(X, now);
    const live = parts.filter(k => on[k]);
    return { id: s.id, parts, at: +X.at || 0, done: +X.done || 0, until, left: Math.max(0, until - now), open: now <= until, n: +X.n || 0, docs: +X.docs || 0,
      state: X.state || '', stale: X.state === 'making' && now - (+X.at || 0) > CA_GO_STALE, error: X.error || '', restore: R, mode, live,
      can: !!mode && now <= until && !live.length };
  });
}

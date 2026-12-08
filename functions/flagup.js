/* Flag Studio uploads (6 December 2026): a player's own picture as a layer of their flag. Seen by everyone at once;
   an admin or a moderator marks each one seen, or removes it, on the portal's Flag uploads page. docs/flag-uploads.md.

     flagUp/{id}   {a, nm, reg, k, w, h, sz, hs, t, st, g?, sb?, sat?, gby?, gt?, why?}: who uploaded it (a, with their
                   nation's name and region then), its kind, size in pixels and bytes, the hash of its bytes (hs), when
                   (t), and its state st: 'new' (no one of the staff has looked yet), 'seen' (sb, sat: by whom and when)
                   or 'gone' (removed: gby, gt, why). Read by its uploader and by staff (firestore.rules); written here.
     flagImg/{id}  {a, d, k, t}: the picture's bytes (d), served at /fu/<id> by fuServe through the project's one public
                   HTTP function (functions/shop.js, paddle), so Firebase Hosting's cache serves most requests. Deleted
                   when the upload is removed; no client reads it.
     fuPace/{uid}  {p}: the times of the player's uploads in the last day (flagup-rules.js, fuWait). Server only.

   The flag keeps only the upload's id, in a layer {k: 'img', u: id, ...} (game/edictum.html, fglNorm), so every copy
   of the flag (the region's flag, chat lines, versions) points at the same picture, and a removed one shows nowhere. */
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { getFirestore } from './db.js';
import { eligibility, refuse } from './eligibility.js';
import { FU_STATES, FU_PAGE, FU_WHY, FU_TYPE, FU_MISS, fuId, fuPath, fuPicIn, fuWait, fuHeaders, fuRow } from './flagup-rules.js';

export const isFlagUpOp = op => op === 'fuUp';
export const FU_ADMIN_OPS = ['flagUps', 'flagUp'];
const line = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const inWords = ms => { const m = Math.ceil(ms / 60000); return m < 60 ? `${m} ${m === 1 ? 'minute' : 'minutes'}` : `${Math.ceil(m / 60)} ${Math.ceil(m / 60) === 1 ? 'hour' : 'hours'}`; };

/* civic op fuUp {pic: {d, w, h}} from a player with a nation (a guest too, fewer a day), not banned, silenced by
   moderation or in a closed region (eligibility). The same picture uploaded again by the same player is the upload they
   made before; a picture a moderator removed is refused, whoever sends it. Answers {id, k, w, h, again?}. */
export async function flagUpOp(db, who, d) {
  const pic = fuPicIn(d && d.pic);
  if (!pic) throw new HttpsError('invalid-argument', 'That picture cannot be used. Choose a PNG, JPEG or WebP picture.', { code: 'fu_pic' });
  const ref = db.collection('flagUp').doc();
  return db.runTransaction(async tx => {
    const e = await eligibility(tx, who, { linked: false });
    const paceRef = db.doc('fuPace/' + who.uid);
    const [ps, same] = await Promise.all([tx.get(paceRef), tx.get(db.collection('flagUp').where('hs', '==', pic.hs).limit(20))]);
    if (same.docs.some(s => s.get('st') === 'gone')) refuse('fu_removed', 'A moderator removed this picture before. Choose another one.');
    const mine = same.docs.find(s => s.get('a') === who.uid);
    if (mine) return { id: mine.id, k: mine.get('k'), w: mine.get('w'), h: mine.get('h'), again: true };
    const now = Date.now(), guest = e.kind === 'guest', { wait, recent, day, full } = fuWait(ps.exists ? ps.get('p') : [], now, guest);
    if (full) throw new HttpsError('resource-exhausted', `You can upload ${day} pictures a day. You can upload again in ${inWords(wait)}${guest ? ', or link a sign-in to upload more' : ''}.`, { code: 'fu_day', wait, max: day });
    if (wait > 0) throw new HttpsError('failed-precondition', `One moment: you can upload again in ${Math.ceil(wait / 1000)} seconds.`, { code: 'fu_paced', wait });
    tx.set(paceRef, { p: [...recent, now].slice(-30) });
    tx.create(db.doc('flagImg/' + ref.id), { a: who.uid, d: pic.buf, k: pic.kind, t: now });
    tx.create(ref, { a: who.uid, nm: line(e.saved.get('name'), 80), reg: line(e.n.reg || e.saved.get('reg'), 40), k: pic.kind, w: pic.w, h: pic.h,
      sz: pic.buf.length, hs: pic.hs, t: now, st: 'new', ...(guest ? { g: true } : {}) });
    return { id: ref.id, k: pic.kind, w: pic.w, h: pic.h };
  });
}

/* the portal (functions/admin.js, for admins and moderators alike):
     flagUps {f: 'new' | 'seen' | 'gone' | 'all', after?: id}: a page of FU_PAGE uploads, newest first, with how many
       there are in each state (n, the menu's count is n.new) and the id to go on from (more), or ''
     flagUp {action: 'seen' | 'new' | 'remove', id, why?}: mark one seen, back to new, or remove it (its picture is
       deleted at once, the record stays with who removed it and why, and the audit log says so)
     flagUp {action: 'allSeen', upTo}: every new upload up to the time of the newest the page showed, 400 at a time */
export async function flagUpAdmin(db, actor, d) {
  if (d.op === 'flagUps') return fuList(db, d);
  return fuAct(db, actor, d);
}
async function fuList(db, d) {
  const f = FU_STATES.includes(d.f) || d.f === 'all' ? d.f : 'new', col = db.collection('flagUp');
  let q = (f === 'all' ? col : col.where('st', '==', f)).orderBy('t', 'desc');
  const after = fuId(d.after);
  if (after) { const s = await col.doc(after).get(); if (s.exists) q = q.startAfter(s); }
  const [qs, ...counts] = await Promise.all([q.limit(FU_PAGE + 1).get(), ...FU_STATES.map(s => col.where('st', '==', s).count().get())]);
  const docs = qs.docs.slice(0, FU_PAGE);
  return { at: Date.now(), f, rows: docs.map(s => fuRow(s.id, s.data())), more: qs.size > FU_PAGE ? docs[docs.length - 1].id : '',
    n: Object.fromEntries(FU_STATES.map((s, i) => [s, counts[i].data().count])) };
}
async function fuAct(db, actor, d) {
  const action = ['seen', 'new', 'remove', 'allSeen'].includes(d.action) ? d.action : '', now = Date.now();
  if (!action) throw new HttpsError('invalid-argument', 'Choose what to do with the upload.');
  if (action === 'allSeen') {
    const upTo = Number.isFinite(d.upTo) && d.upTo > 0 ? d.upTo : now;
    const qs = await db.collection('flagUp').where('st', '==', 'new').where('t', '<=', upTo).orderBy('t', 'desc').limit(400).get();
    const b = db.batch();
    qs.docs.forEach(s => b.update(s.ref, { st: 'seen', sb: actor, sat: now }));
    if (qs.size) b.create(db.collection('adminAudit').doc(), { actor, action: 'flag_upload_seen_all', outcome: 'completed', at: FieldValue.serverTimestamp(),
      reason: `${qs.size} flag ${qs.size === 1 ? 'upload' : 'uploads'} marked as seen` });
    await b.commit();
    return { ok: true, n: qs.size, more: qs.size === 400 };
  }
  const id = fuId(d.id);
  if (!id) throw new HttpsError('invalid-argument', 'Choose an upload.');
  const ref = db.doc('flagUp/' + id);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists) throw new HttpsError('not-found', 'That upload is no longer there.');
    const st = s.get('st');
    if (action === 'remove') {
      if (st === 'gone') return { ok: true, st: 'gone', gby: s.get('gby') || '', gt: s.get('gt') || 0, why: s.get('why') || '', again: true };
      const why = line(d.why, FU_WHY);
      tx.delete(db.doc('flagImg/' + id));
      tx.update(ref, { st: 'gone', gby: actor, gt: now, why });
      tx.create(db.collection('adminAudit').doc(), { actor, action: 'flag_upload_remove', target: s.get('a') || '', name: s.get('nm') || '', upload: id,
        reason: why || 'An uploaded flag picture was removed', outcome: 'completed', at: FieldValue.serverTimestamp() });
      return { ok: true, st: 'gone', gby: actor, gt: now, why };
    }
    if (st === 'gone') throw new HttpsError('failed-precondition', 'That upload was removed.');
    if (action === 'seen') { tx.update(ref, { st: 'seen', sb: actor, sat: now }); return { ok: true, st: 'seen', sb: actor, sat: now }; }
    tx.update(ref, { st: 'new', sb: FieldValue.delete(), sat: FieldValue.delete() });
    return { ok: true, st: 'new' };
  });
}

/* GET or HEAD /fu/<id>: the picture, or 404 once it is removed (or never was). A browser asking again with the ETag it
   has gets 304 while the upload stands, read from its small record rather than the picture. */
export async function fuServe(req, res) {
  const id = fuPath(req.path), db = getFirestore();
  if (!id) { res.status(404).set(FU_MISS).send(''); return; }
  try {
    const tag = '"' + id + '"', inm = String(req.get('if-none-match') || '').replace(/^W\//, '');
    if (inm === tag) {
      const up = await db.doc('flagUp/' + id).get();
      if (up.exists && up.get('st') !== 'gone') { const h = fuHeaders(up.get('k'), 0, id); res.status(304).set({ 'Cache-Control': h['Cache-Control'], ETag: tag }).end(); return; }
    }
    const s = await db.doc('flagImg/' + id).get(), raw = s.exists ? s.get('d') : null, kind = s.exists ? s.get('k') : '';
    if (!raw || !FU_TYPE[kind]) { res.status(404).set(FU_MISS).send(''); return; }
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.toUint8Array ? raw.toUint8Array() : raw);
    res.status(200).set(fuHeaders(kind, buf.length, id));
    if (req.method === 'HEAD') res.end(); else res.end(buf);
  } catch (e) {
    console.error('flag upload', id, e.message);
    res.status(503).set({ 'Cache-Control': 'no-store' }).send('');
  }
}
export { fuPath };

/* a nation removed or banned by an admin (functions/admin.js): its uploads are removed as a moderator would, so their
   hashes keep the same pictures from coming back on another account */
export async function fuStrike(db, uid, actor, why) {
  const qs = await db.collection('flagUp').where('a', '==', uid).get(), now = Date.now();
  const live = qs.docs.filter(s => s.get('st') !== 'gone');
  for (let i = 0; i < live.length; i += 200) {
    const b = db.batch();
    for (const s of live.slice(i, i + 200)) { b.delete(db.doc('flagImg/' + s.id)); b.update(s.ref, { st: 'gone', gby: actor, gt: now, why: line(why, FU_WHY) }); }
    await b.commit();
  }
  return live.length;
}
/* an account deleted (functions/accounts.js): its uploads, their pictures and its pacing go altogether */
export async function fuForget(db, uid) {
  const qs = await db.collection('flagUp').where('a', '==', uid).get();
  const w = db.bulkWriter();
  const all = qs.docs.flatMap(s => [w.delete(s.ref), w.delete(db.doc('flagImg/' + s.id))]);
  all.push(w.delete(db.doc('fuPace/' + uid)));
  await Promise.all([Promise.all(all), w.close()]);
  return qs.size;
}

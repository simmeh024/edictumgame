/* Captured hexes without their signatures (docs/nation-size.md; 25 Dec 2026).

   A conquest (n.conq) and a raid (n.raid) carry the referee's signatures (functions/referee-key.js), so that every page
   can tell a battle won from an entry typed into a record. They are 86 characters each and do not pack: three of them
   were nine tenths of what a captured hex took, and a nation at war filled its record with them, without end.

   Every save goes through this server, which can check a signature as well as any page. So it checks each one once, when
   the entry first arrives, and keeps the entry with ok: 1 in place of the signatures. A page trusts ok (the game's
   sealed and ppSealed), because only this module writes it: an ok this server did not give is taken off at every save.
   An entry whose signature does not hold keeps it, so pages leave it out and staff see it, as they always did.

   What was checked is known by the saved record: an entry the record has with ok: 1 stands as the record has it, whatever
   the page sends. The hex's number is part of that, so a change of map numbers (MAP_VER) has to renumber the saved
   entries here too; test/conq-keep.test.mjs fails when the map changes, to say so. */
import crypto from 'node:crypto';
import { refereeKey, sealText2 } from './referee-key.js';
import { ppText } from './people-rules.js';

/* Entries from before the frontier (the game's FRONT_AT) keep their signatures: they were signed over other hex numbers,
   and no more of them can come. */
export const CQ_FROM = Date.UTC(2026, 10, 19, 19, 41, 53);
/* The first SAVE_BV whose pages know ok. An older page would take its own captured land for lost. */
export const CQ_BV = 2;
/* From when signatures are taken off. A tab opened before the build that knows ok shows such land as its former owner's
   until it reloads, which it does by itself within minutes of coming to the front, so those get a week. */
export const CQ_AT = process.env.FUNCTIONS_EMULATOR === 'true' ? 0 : Date.UTC(2027, 0, 1);
/* the most entries checked in one save (two signatures each, about a quarter of a second); the rest at the next */
export const CQ_STEP = 400;

const LISTS = ['conq', 'raid'];
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const keyOf = e => [e.c, e.t, e.d || '', e.w || ''].join('|');
const signed = (pub, text, sig) => {
  try { return typeof sig === 'string' && sig.length <= 100 && crypto.verify('sha256', Buffer.from(text), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')); }
  catch { return false; }
};
/* an entry the referee has to have signed: not a computer nation's counterattack (n), which the nation it hit records */
const due = (e, isNpc) => plain(e) && !(typeof e.n === 'string' && isNpc(e.n)) && Number.isInteger(e.c) && Number.isFinite(e.t) && e.t >= CQ_FROM;

/* whether this save has an entry to check: the key is read only then */
export function conqWaits(n, now, bv) {
  return now >= CQ_AT && bv >= CQ_BV && LISTS.some(k => Array.isArray(n[k]) && n[k].some(e => plain(e) && typeof e.s2 === 'string' && e.t >= CQ_FROM));
}
/* n as it is saved: entries the saved record (before) has as checked stay as they are there, new ones are checked with pub
   (null: none are, they keep their signatures), and any other ok goes. uid: whose record. → {kept, checked, bad} */
export function conqSettle(n, before, uid, pub, isNpc = () => false) {
  const out = { kept: 0, checked: 0, bad: 0 };
  let room = CQ_STEP;
  for (const k of LISTS) {
    if (!Array.isArray(n[k])) continue;
    const had = new Map((plain(before) && Array.isArray(before[k]) ? before[k] : []).filter(e => plain(e) && e.ok === 1).map(e => [keyOf(e), e]));
    n[k] = n[k].map(e => {
      if (!plain(e)) return e;
      const was = due(e, isNpc) ? had.get(keyOf(e)) : null;
      if (was) { out.kept++; return was; }
      const { ok, ...r } = e;
      if (!pub || !due(e, isNpc) || typeof e.s2 !== 'string' || room <= 0) return ok === undefined ? e : r;
      room--;
      if (!signed(pub, sealText2(uid, e.c, e.t, e.w || '', e.d || ''), e.s2)) { out.bad++; return r; }
      out.checked++;
      /* its people move only with a signature of their own; a computer nation's need none (the game's ppIncoming) */
      const people = e.pp > 0 && (isNpc(e.d) || signed(pub, ppText(uid, e.c, e.t, e.d, e.pp), e.s3));
      return { c: e.c, t: e.t, ...(e.w ? { w: e.w } : {}), ...(e.d ? { d: e.d } : {}), ...(people ? { pp: e.pp } : {}), ok: 1 };
    });
  }
  return out;
}

const PUB = new WeakMap(), SENT = new WeakMap();
/* the same for a save (functions/civic.js, settleSave). A key that cannot be read stands in no save's way: the signatures
   stay, and the next save checks them. A transaction that met another write runs again with the same n: every run starts
   from the lists as the page sent them, or the second would find marks the saved record does not have and no signatures. */
export async function conqSave(db, n, before, uid, now, bv, isNpc) {
  if (SENT.has(n)) Object.assign(n, SENT.get(n));
  else SENT.set(n, Object.fromEntries(LISTS.filter(k => Array.isArray(n[k])).map(k => [k, n[k]])));
  let pub = null;
  if (conqWaits(n, now, bv)) {
    try { const key = await refereeKey(db); pub = PUB.get(key) || crypto.createPublicKey(key); PUB.set(key, pub); }
    catch (e) { console.error('conq-keep: the referee’s key was not read: ' + ((e && e.message) || 'unknown')); }
  }
  return conqSettle(n, before, uid, pub, isNpc);
}

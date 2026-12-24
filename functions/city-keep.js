/* Captured cities and the Hall of Keys never leave a nation by the save of an older page (24 December 2026;
   docs/captured-cities.md).
   A tab keeps the build it loaded, for days on a phone. Every build from before that day keeps the first OLD_CAP captured
   cities of a record as it reads it and leaves the rest out, and leaves out a building it does not know, so its next save,
   on the right revision, wrote the nation without them (as VIT-LPG31 did to a Moon colony: functions/space-keep.js).
   A page that knows them says so: cqw on the record (2026-12-24-hall-of-keys.js, ckSum). What it leaves out its player
   gave up. A save without cqw is an older page's, and what that page could not see stays as the saved record had it:
     - the captured cities past the first OLD_CAP, and those put back before (cqk, their ids, kept on the saved record:
       a tab that never reloads goes on without them, however few it has left);
     - the Hall of Keys, in its city or in the capital packed up for a move (mvCap);
     - the fates decided (ccd, cqd) and the cities razed (czr) past the few it keeps.
   What an older page can see it can also give up (a city abandoned, let go, or lost in war, a colony given up), and that
   stands. So does a nation that moved or settled again: none of its cities stands where one stood.
   The page is told (cq in the answer) and takes them up again (ckTakeBack): this build's own page, when it had started
   from the copy an older tab left in the browser. Pure: the record is changed in place, nothing is read or written. */
const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v), arr = v => Array.isArray(v) ? v : [];
export const OLD_CAP = 10, HALL = 'keyhall', LISTS_MAX = 250;
/* the lists an older page cuts: how many it keeps, and what tells two entries apart */
export const OLD_LISTS = { ccd: [60, String], cqd: [20, String], czr: [60, z => isPlain(z) ? z.d + '|' + z.c + '|' + z.t : ''] };
const captured = c => isPlain(c) && typeof c.id === 'string' && typeof c.cq === 'string' && !!c.cq.trim();
const placesOf = n => [...arr(n.cities), n.mvCap].filter(isPlain);
const hallIn = c => arr(c.b).find(b => isPlain(b) && b.k === HALL);

/* a save's transaction can run again on the record it has already changed: what was put back then is the answer again */
const DONE = new WeakMap();

/* n: the record as sent, changed in place; before: the saved one. → null, or what was put back: {c: the cities, h: the
   Hall ({id: its city, b}), l: the lists as they are now} */
export function cityKeep(n, before) {
  if (DONE.has(n)) return structuredClone(DONE.get(n));
  if (!isPlain(n) || !isPlain(before) || n.founded !== before.founded || typeof n.cqw === 'string') { if (isPlain(n)) delete n.cqk; return null; }
  const out = { c: [], h: null, l: {} };
  delete n.cqk;
  const was = arr(before.cities).filter(isPlain), here = arr(n.cities).filter(isPlain), stood = new Set(was.map(c => c.c));
  if (n.reg === before.reg && n.cv === before.cv && here.some(c => stood.has(c.c))) {
    const held = new Set(arr(before.cqk)), ids = new Set(here.map(c => c.id));
    let seen = 0;
    for (const c of was) {
      if (!captured(c) || !(held.has(c.id) || ++seen > OLD_CAP) || ids.has(c.id)) continue;
      /* a city the older page founded on its hex, which looked free to it, gives way; the capital does not */
      const at = here.findIndex(x => x.c === c.c), back = structuredClone(c);
      if (at === 0) continue;
      if (at > 0) here[at] = back; else here.push(back);
      out.c.push(back);
    }
    if (out.c.length) { n.cities = here; n.cqk = out.c.map(c => c.id); }
    for (const [k, [max, key]] of Object.entries(OLD_LISTS)) {
      const L = arr(before[k]), have = new Set(arr(n[k]).map(key)), cut = L.length > max ? L.filter(x => !have.has(key(x))) : [];
      if (cut.length) out.l[k] = n[k] = cut.concat(arr(n[k])).slice(-LISTS_MAX);
    }
  }
  /* the Hall: in its city, wherever that stands now */
  const from = placesOf(before).find(hallIn), to = from && !placesOf(n).some(hallIn) && placesOf(n).find(c => c.id === from.id);
  if (to) { const b = structuredClone(hallIn(from)); to.b = arr(to.b).concat(b); out.h = { id: to.id, b }; }
  if (!out.c.length && !out.h && !Object.keys(out.l).length) return null;
  DONE.set(n, structuredClone(out));
  return structuredClone(out);
}
/* what was put back, for the log */
export const cityKept = k => [k.c.length && k.c.length + ' cities', k.h && HALL, ...Object.keys(k.l)].filter(Boolean).join();

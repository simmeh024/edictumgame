/* Doctrina Imperii on the server (#960, docs/doctrina-gate.md): what the referee reads from a nation's record about its
   government. The game holds the same between its gov-rules marks (game/parts/js/2026-12-18-doctrina-gate.js), and
   test/doctrina-gate.test.mjs keeps the two answering alike, as the fade and war rules are kept.

   This first piece says what a record means that has none of Doctrina's fields, so that no save needs a migration:
     - gv, the settled government {c, o, t, p, pt}: the settled category, the one before it, settled since, the category
       pending (GV_NONE for none) and pending since. A record without one counts as settled in its current category since
       the switch (when di1 went live, since.di1 in regionStatus/_ca; functions/ca-gate.js caSince), with nothing pending.
     - dc, the doctrine {k, f, t, pt}: the doctrine, the one before it ('' for none), started at, the previous start. A
       record without one holds no doctrine.
   A field that is there but malformed counts as absent, so a tampered record gains nothing. The band rule, the settling
   and transition times, the modifiers and the doctrine effects join this file in their own pull requests (#963, #977,
   #981). Like everything of the update, the fields are saved only where their part is on (CA_FIELDS, caHold). */

/* the Bureau's categories (CATS in the game): three bands each of civil rights, economic freedom and political freedom */
export const GV_CATS = 27;
/* no category pending */
export const GV_NONE = -1;

const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isCat = v => Number.isInteger(v) && v >= 0 && v < GV_CATS;
const isTime = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isKey = v => typeof v === 'string' && /^[a-z][a-zA-Z0-9]{1,23}$/.test(v);

/* a settled government as stored: every part present and in range */
export function gvOk(g) {
  return plain(g) && isCat(g.c) && isCat(g.o) && isTime(g.t) && (g.p === GV_NONE || isCat(g.p)) && isTime(g.pt);
}
/* the nation's settled government: its own, or, for a record without one, settled in its current category `cat` since
   `at` (the switch), with nothing pending. null only when `cat` is no category */
export function gvOf(n, cat, at = 0) {
  const g = plain(n) ? n.gv : null;
  if (gvOk(g)) return { c: g.c, o: g.o, t: g.t, p: g.p, pt: g.pt };
  return isCat(cat) ? { c: cat, o: cat, t: isTime(at) ? at : 0, p: GV_NONE, pt: 0 } : null;
}
/* a doctrine as stored */
export function dcOk(d) {
  return plain(d) && isKey(d.k) && (d.f === '' || isKey(d.f)) && isTime(d.t) && isTime(d.pt);
}
/* the nation's doctrine, or null: a record without one holds none */
export function dcOf(n) {
  const d = plain(n) ? n.dc : null;
  return dcOk(d) ? { k: d.k, f: d.f, t: d.t, pt: d.pt } : null;
}

/* nations/{uid} keeps a nation's shared half as JSON text: v 1 in j (a string), v 2 deflated in z (bytes), which is a
   fifth of the size or less, so every player in the region downloads less at every save (docs/cost-test.md). Readers
   take either; the save permit (civic.js) writes z. Only node:zlib here, so the stats job can import it. */
import { deflateRawSync, inflateRawSync } from 'node:zlib';

const field = (d, k) => (d && typeof d.get === 'function' ? d.get(k) : d ? d[k] : undefined);

/* the JSON text of a nations/ document (snapshot or its data), or null */
export function nationText(d) {
  const j = field(d, 'j');
  if (typeof j === 'string') return j; // j first, as src/shim.js reads it: the rules never let a save hold both
  const z = field(d, 'z');
  if (z && z.length) {
    try { return inflateRawSync(Buffer.from(z.buffer ? new Uint8Array(z.buffer, z.byteOffset || 0, z.byteLength) : z)).toString('utf8'); } catch { return null; }
  }
  return null;
}

export const deflateNation = j => deflateRawSync(Buffer.from(j, 'utf8'), { level: 9 });

/* How large a nation may be (docs/nation-size.md). What the database holds is the packed text, so that is what counts:
   NATION_PACKED bytes, as firestore.rules takes z (a document holds 1 MiB). NATION_CHARS bounds the text before packing,
   four times that, so nobody can send a small package that unpacks to something no page could read; a real nation packs
   to a third or a quarter. src/shim.js holds a save to the same number (MAX_JSON) before it is sent. Until 25 Dec 2026 the
   text itself was held to 700,000 characters, which Tela tyhate, 200 KB packed, was two days from. */
export const NATION_PACKED = 750000, NATION_CHARS = 3000000, HALF_CHARS = 750000;
/* The mark a part of a nation passes with this save (0.5, 0.7 or 0.85 of its room), or 0: from was to now, so each is told
   once as the nation grows, not at every save. It goes to the error log, which mails the owner (civic.js, sizeTell). */
const SIZE_MARKS = [0.85, 0.7, 0.5];
export const sizeMark = (was, now, max) => { const m = SIZE_MARKS.find(x => now >= x * max) || 0; return m && !(was >= m * max) ? m : 0; };

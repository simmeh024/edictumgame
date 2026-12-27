// Chat marks describe the current office, even on old lines or in another region's chat.
// Read each author's current region and ask the protected Assembly engine once per region.
import { HttpsError } from 'firebase-functions/v2/https';

/* A region's delegate, kept ten minutes in this instance (27 December 2026). Working one out reads every nation of the
   region with its ban, moderation and account, about four documents each, and an open chat asked again every 75
   seconds: just after the Assembly's own minute (civic.js, REGION_TTL) had passed, so nearly every ask read all the
   regions of its authors again and took two seconds. The mark is only for show, so it may be late; nothing that counts
   (a vote, a seat at the Council) asks here. kept: a Map for one database (functions/db.js, perDb). Shared by requests
   that come together; one that fails is not kept. */
export const CHAIR_KEEP = 10 * 60000;
export function keptChair(kept, reg, load, now = Date.now()) {
  const hit = kept.get(reg);
  if (hit && now - hit.at < CHAIR_KEEP) return hit.p;
  const entry = { at: now, p: Promise.resolve().then(() => load(reg)) };
  kept.set(reg, entry);
  entry.p.catch(() => { if (kept.get(reg) === entry) kept.delete(reg); });
  return entry.p;
}

export async function chatDelegates(db, ids, regions, chairOf) {
  if (!Array.isArray(ids) || ids.length > 80 || ids.some(id => typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id))) {
    throw new HttpsError('invalid-argument', 'Choose up to 80 chat authors.');
  }
  const authors = [...new Set(ids)], badges = Object.fromEntries(authors.map(id => [id, '']));
  if (!authors.length) return { badges };
  const nations = await db.getAll(...authors.map(id => db.doc('nations/' + id)));
  const home = new Map(nations.filter(s => s.exists && regions.has(s.get('reg'))).map(s => [s.id, s.get('reg')]));
  const chairs = new Map(await Promise.all([...new Set(home.values())].map(async reg => [reg, await chairOf(reg)])));
  for (const [id, reg] of home) if (chairs.get(reg) === id) badges[id] = reg;
  return { badges };
}

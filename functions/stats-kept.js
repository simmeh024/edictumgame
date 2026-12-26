// The Statistics page's last count, kept (26 December 2026). Counting every nation and every account takes seconds, and the
// console's instance has usually gone to sleep since the last one, so the page used to wait for a new count each time it
// opened. Now each finished count is kept: statsKept/world and statsKept/<region> {at, z}, z the page's figures as the
// console answers them (functions/admin.js, op 'stats'), JSON text deflated as nations/ keeps its own (nationtext.js). The
// page reads its copy straight from the database (firestore.rules: admins and moderators), shows it with its time, and
// asks for a new count behind it. The console writes a copy whenever it has counted, and jobs/stats every region's nightly.
// statsEngage/founded {at, z} is beside them for the Shop statistics: when each nation was founded and how many edicts it
// had decided, which was all that page wanted from the whole count.
// Pure: handed a Firestore instance, so the job and the tests use it as well.
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { summarize } from './stats.js';
import { moreSummary } from './stats-more.js';

export const KEPT_MAX = 1000000;   // a document holds 1 MiB; a copy over this is not kept, and the page counts as before
export const FOUNDED_DOC = 'statsEngage/founded';
export const keptDoc = reg => 'statsKept/' + (reg || 'world');
export const pack = v => deflateRawSync(Buffer.from(JSON.stringify(v), 'utf8'), { level: 6 });
export const unpack = z => JSON.parse(inflateRawSync(Buffer.from(z)).toString('utf8'));

/* what the Statistics page shows for the world (reg '') or one region: g is stats.js gather(), with gatherMore() in more */
export const statsPage = (g, reg = '') => ({ ...summarize(g, reg), more: moreSummary(g, g.more, reg) });

async function write(db, path, at, value) {
  const z = pack(value);
  if (z.length > KEPT_MAX) { console.warn(`${path}: ${z.length} bytes, too large to keep`); return false; }
  await db.doc(path).set({ at, z });
  return true;
}
async function read(db, path) {
  try { const s = await db.doc(path).get(), z = s.exists && s.get('z'); return z ? { at: Number(s.get('at')) || 0, value: unpack(z) } : null; }
  catch (e) { console.warn(`${path}: ${e?.message || e}`); return null; }
}
export const keepPage = (db, reg, page) => write(db, keptDoc(reg), page.at, page);
export const loadPage = async (db, reg) => (await read(db, keptDoc(reg)))?.value || null;

/* {uid: [founded, edicts decided]} of every nation in a count */
export const foundedOf = rows => Object.fromEntries(rows.map(x => [x.id, [x.founded, x.dec]]));
export const keepFounded = (db, g) => write(db, FOUNDED_DOC, g.at, foundedOf(g.rows));
export const loadFounded = async db => (await read(db, FOUNDED_DOC))?.value || {};

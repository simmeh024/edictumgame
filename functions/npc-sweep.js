/* What was still running with a computer nation that has just fallen (functions/npc-falls.js): its treaties, its joint ventures,
   its places in alliances and its army end with it. Run once, after the battle that took its capital is written. Best effort:
   the parts do not wait for one another, and one that fails is named in the logs. The games count none of it with a nation that
   is gone, so nothing is wrong meanwhile. */
import { Timestamp } from 'firebase-admin/firestore';
import { ledgerForget } from './ca-ledger.js';
import { forcesForget } from './ca-forces.js';
import { alNpcGone } from './alliances.js';
import { JV_KEEP, jvIsLine, jvNowLine } from './venture-rules.js';

export async function npcSweep(db, id, now = Date.now(), log = console) {
  const part = async (what, f) => { try { await f(); } catch (e) { log.error('A fallen computer nation’s ' + what + ' did not end', id, String((e && e.message) || e)); } };
  const mine = async col => (await db.collection(col).where('p', 'array-contains', id).get()).docs;
  await Promise.all([
    /* a treaty in force ends at once, without notice; one it had only offered is taken back */
    part('treaties', async () => { for (const s of await mine('treaties')) {
      if (s.get('st') === 'offered') await s.ref.delete(); else if (['active', 'ending'].includes(s.get('st'))) await s.ref.update({ st: 'ending', end: now, by: id });
    } }),
    /* a joint venture too; a line goes on without it where it stood at an end, as when a player leaves one */
    part('joint ventures', async () => { for (const s of await mine('ventures')) {
      const V = s.data(), out = { ...(V.out || {}), [id]: now };
      if (V.st === 'offered') { await s.ref.delete(); continue; }
      if (!['active', 'ending'].includes(V.st)) continue;
      const L = jvIsLine(V) ? jvNowLine({ ...V, out }, now) : null;
      await s.ref.update(L && L.m.length > 1 && !L.m.includes(id) ? { out } : { st: 'ending', end: now, by: id, exp: Timestamp.fromMillis(now + JV_KEEP) });
    } }),
    part('alliances', () => alNpcGone(db, id, now)),
    part('army', async () => { await ledgerForget(db, id); await forcesForget(db, id); }),
  ]);
}

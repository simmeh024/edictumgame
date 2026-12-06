/* "Tell me when the next edict arrives" (game/edictum.html, "the first steps"; 6 December 2026, retention).

   A new nation's player who asks for it on the result page of their first decision (accounts op letters, step edicts,
   functions/letters.js) has pushSubs/<uid>.ed set to the time it lapses, three days on. homeLive (functions/home-live.js,
   every five minutes) runs edictPushTick: for each such player it works out from the saved record when edicts have
   come since the last notification (edictArrivals, functions/edict-arrivals.js) and sends one notification for them
   to every device that asked (pushTo, functions/letters.js; in the emulators, pushOutbox/).
   Never while the player is in the game or for an edict that came before they left it (presence/<uid>.t), never for
   one older than ED_FRESH (a run that was skipped sends no stale news), and at most ED_MAX_DAY a day (edk, edn). */
import { nationText } from './nationtext.js';
import { pushTo } from './letters.js';
import { edictArrivals, edictNote } from './edict-arrivals.js';

export const ED_MAX_DAY = 6, ED_ONLINE = 3 * 60000, ED_FRESH = 15 * 60000, ED_SCAN = 300;
const DAY = 86400000;
const ms = v => typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : 0;
const parse = t => { if (typeof t !== 'string') return null; try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };

/* one run: the players whose notifications have not lapsed */
export async function edictPushTick(db, now = Date.now()) {
  const q = await db.collection('pushSubs').where('ed', '>', now).limit(ED_SCAN).get();
  let seen = 0, sent = 0;
  for (const d of q.docs) {
    seen++;
    try {
      const uid = d.id, subs = d.get('s');
      if (!Array.isArray(subs) || !subs.length) continue;
      const [n, x, pres] = await db.getAll(db.doc('nations/' + uid), db.doc('nationx/' + uid), db.doc('presence/' + uid));
      if (!n.exists || !x.exists) continue;
      const here = pres.exists ? ms(pres.get('t')) : 0;
      if (now - here < ED_ONLINE) continue;
      const sh = n.data(), txt = nationText(sh), own = txt != null ? parse(txt) : sh, priv = parse(x.get('j'));
      if (!own || !priv || typeof own.name !== 'string') continue;
      const got = edictArrivals(Object.assign({}, priv, own), Math.max(Number(d.get('edl')) || 0, here, now - ED_FRESH), now);
      if (!got.length) continue;
      const dk = Math.floor(now / DAY), had = d.get('edk') === dk ? Number(d.get('edn')) || 0 : 0;
      if (had >= ED_MAX_DAY) continue;
      const k = await pushTo(db, uid, edictNote(own.name, got.length));
      await d.ref.set({ edl: now, edk: dk, edn: had + 1 }, { merge: true });
      if (k) sent++;
    } catch (err) { /* one player's odd record never stops the others */ }
  }
  return { seen, sent };
}

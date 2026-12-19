/* Pax missions and their realm (#931; docs/forbidden-reach.md › The Pax switches › Missions and their realm; design idea 598).

   Every Pax document that names a world carries its realm: 'reach' for one created in the Forbidden Reach, 'real' for one
   of the real world. A mission (an appeal, missions/{id}, #936) created in the Forbidden Reach carries realm: 'reach', is
   hosted by the Reach's own computer nations (npc-forbidden-*), and never shows outside it; a real one is hosted by the
   real regions' computer nations and never shows inside the Reach. A document with no realm, or any other value, shows
   nowhere, so a mission written without one is never seen by mistake.

   The Reach's missions are written into its own database (functions/db.js, by caller), so they are apart already; the
   realm keeps them apart wherever they are read: on the server (paxSees, paxRealmOfDb), on the page (paxSees in the
   ca-core block, which answers the same) and in the rules (paxSees(d) in firestore.rules, by the database read).
   test/pax-gate.test.mjs checks the three. */
import { HttpsError } from 'firebase-functions/v2/https';
import { CA_REG } from './ca-gate.js';
import { dbName, FR_DB } from './db.js';
import DATA from './civic-data.json' with { type: 'json' };

/* the two realms: the real world and the Forbidden Reach */
export const PAX_REALMS = Object.freeze(['real', 'reach']);
/* a region's realm: the Forbidden Reach's is 'reach', every other region's (and the high seas') 'real' */
export const paxRealmOf = reg => reg === CA_REG ? 'reach' : 'real';
/* a database's realm: the Forbidden Reach's own database is the Reach's, (default) the real world's */
export const paxRealmOfDb = db => dbName(db) === FR_DB ? 'reach' : 'real';

/* the computer nations that may host a realm's missions: the Reach's own (functions/civic-data.json hidden), or the real
   regions'. Player hosts come with Pax R2 (#994) */
const REACH_HOSTS = Object.freeze((DATA.hidden && DATA.hidden.id === CA_REG ? DATA.hidden.npcs : []).map(n => n.id));
const REAL_HOSTS = Object.freeze(DATA.regions.flatMap(R => R.npcs.map(n => n.id)));
export const paxHosts = realm => realm === 'reach' ? REACH_HOSTS : realm === 'real' ? REAL_HOSTS : Object.freeze([]);
export const paxHostOk = (realm, host) => typeof host === 'string' && paxHosts(realm).includes(host);

/* whether a viewer in region `reg` sees a Pax document: only one of its own realm */
export const paxSees = (reg, d) => !!d && typeof d === 'object' && PAX_REALMS.includes(d.realm) && d.realm === paxRealmOf(reg);
/* the same, for what is read from a database: the Reach's database shows the Reach's alone, (default) the real world's */
export const paxSeesDb = (db, d) => !!d && typeof d === 'object' && PAX_REALMS.includes(d.realm) && d.realm === paxRealmOfDb(db);

/* a new mission for region `reg` (the Forbidden Reach, a real region or the high seas): its realm set from the region, and
   refused (pax_host) unless its host is one of that realm's own computer nations. Returns a new object */
export function paxMission(m, reg) {
  const realm = paxRealmOf(reg);
  if (!m || typeof m !== 'object') throw new HttpsError('internal', 'No mission.', { code: 'pax_mission' });
  if (m.realm !== undefined && m.realm !== realm) throw new HttpsError('internal', 'A mission belongs to the realm it is created in.', { code: 'pax_realm' });
  if (!paxHostOk(realm, m.host)) throw new HttpsError('internal', realm === 'reach' ? 'A mission in the Forbidden Reach is hosted by its own computer nations.' : 'A mission of the real world is hosted by its computer nations.', { code: 'pax_host' });
  return { ...m, realm };
}

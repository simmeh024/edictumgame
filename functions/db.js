/* Which Firestore database a call reads and writes (docs/forbidden-reach.md › Where the region's data lives; part 0, PR 4).

   The Forbidden Reach keeps everything in a database of its own, forbidden. A call made by one of its test accounts (the
   claim frt on the caller's verified token: a non-empty string, its holder's uid; PR 6 makes them) reads and writes that
   database. Every other call reads and writes (default), and so does everything that runs with no caller at all: the
   scheduled functions, the Firestore trigger discordDispatch, the Paddle webhook and the pages it serves, and module load.

   Each callable (civic, accounts, adminConsole and the referee) runs its handler in its caller's context (inCaller), held
   by an AsyncLocalStorage, and getFirestore() answers that context's database. Only the token decides, never the data a
   request sends.

   Some records are the real world's whoever calls, and are read from (default) by name (defaultDb):
     - the gate's switches, regionStatus/_ca (functions/ca-gate.js, caParts);
     - the Forbidden Reach role: frRole/{uid}, the claim and the audit (functions/forbidden.js; its copy is on frDb());
     - the exiles of Haalesh, once settled a computer nation of Cloudspine for every caller (functions/exile-npc.js).

   A process-wide cache of Firestore data is kept one per database (perDb), so what a test account's call fills never
   answers a real call, and the other way round. No instance has .settings() applied; any that ever is goes here, for
   both databases. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { getFirestore as adminFirestore } from 'firebase-admin/firestore';

export const DEFAULT_DB = '(default)';
/* the Forbidden Reach's own database (firebase.forbidden.json) */
export const FR_DB = 'forbidden';

const caller = new AsyncLocalStorage();

/* a Forbidden Reach test account: frt on its verified token, a non-empty string */
export const isTestCaller = auth => !!(auth && auth.token && typeof auth.token.frt === 'string' && auth.token.frt.length > 0);
/* the same account as Auth lists it, by its claims rather than a token: Auth is one for both databases, so the figures
   that count the world's players read these too unless they leave them out (functions/stats.js gather; part 0, PR 8c) */
export const isTestAccount = u => !!(u && u.customClaims && typeof u.customClaims.frt === 'string' && u.customClaims.frt.length > 0);
/* whether the call under way is one of theirs, from its context alone: what getFirestore() answers with, for the code
   that has no db at hand (the computer nations of the caller's world, functions/alliances.js; part 0, PR 6) */
export const inFr = () => caller.getStore()?.fr === true;
/* the real world's database, whoever calls */
export const defaultDb = () => adminFirestore();
/* the Forbidden Reach's database, whoever calls */
export const frDb = () => adminFirestore(FR_DB);
/* the database of the call under way: the Forbidden Reach's for a test account, (default) for anyone else, and with no
   call at all. It takes no argument: name the one you want with defaultDb() or frDb() */
export function getFirestore(...given) {
  if (given.length) throw new Error('getFirestore() in functions/db.js takes no argument: use defaultDb() or frDb().');
  return caller.getStore()?.fr === true ? frDb() : defaultDb();
}
/* the database a Firestore instance is (a stand-in without one, as the unit tests use, counts as (default)) */
export const dbName = db => (db && typeof db.databaseId === 'string' && db.databaseId) || DEFAULT_DB;
/* fn, run in the context of the caller whose request.auth this is */
export const asCaller = (auth, fn) => caller.run(Object.freeze({ fr: isTestCaller(auth) }), fn);
/* fn, run as the Forbidden Reach with no caller at all: its own tick (functions/forbidden-tick.js; part 0, PR 11), so
   every helper the tick calls reads and writes the Reach's database and keeps the Reach's clock, as a test account's
   call does */
export const asReach = fn => caller.run(Object.freeze({ fr: true }), fn);
/* a callable's handler, run in its caller's context */
export const inCaller = handler => (req, ...rest) => asCaller(req && req.auth, () => handler(req, ...rest));
/* a process-wide cache, one for each database: of(db) is db's own (the call's database when none is given), made by
   make() the first time; of.clear() forgets them all (for the tests) */
export function perDb(make) {
  const by = new Map();
  const of = db => {
    const k = dbName(db || getFirestore());
    if (!by.has(k)) by.set(k, make());
    return by.get(k);
  };
  of.clear = () => by.clear();
  return of;
}

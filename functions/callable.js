/* onCall for the functions the page calls (civic, accounts, referee, adminConsole), with the browser's permission check
   remembered (24 December 2026).

   The site is on edictumgame.com and the functions on cloudfunctions.net, and every call carries the player's token, so
   the browser first asks the function whether it may call at all (an OPTIONS request, the CORS preflight) and only then
   sends the call. Without Access-Control-Max-Age it forgets the answer after 5 seconds: nearly every save, chat line and
   battle paid one trip to Europe more, about 0.17 s from Mexico (measured 28 November 2026). The answer is the same for
   everybody and changes only with a deploy, so the browser may keep it for PREFLIGHT_KEEP seconds. Chrome keeps it 2
   hours at most and Safari 10 minutes, whatever a server says.

   onCall has no option for it, and its own cors step leaves a header that is already there alone, so the header goes on
   the answer first. Only the OPTIONS answer carries it; a call itself, and who may make it, is as it was. */
import { onCall as firebaseOnCall } from 'firebase-functions/v2/https';

export const PREFLIGHT_KEEP = 7200;

/* a callable that also says how long its preflight may be kept: the same function to Firebase, with everything onCall
   hangs on it (its endpoint for the deploy, run for the tests) */
export function keepPreflight(callable) {
  const fn = (req, res) => {
    if (req.method === 'OPTIONS') res.setHeader('Access-Control-Max-Age', String(PREFLIGHT_KEEP));
    return callable(req, res);
  };
  for (const k of Reflect.ownKeys(callable)) if (!['length', 'name', 'prototype'].includes(k)) Object.defineProperty(fn, k, Object.getOwnPropertyDescriptor(callable, k));
  return fn;
}
export const onCall = (...given) => keepPreflight(firebaseOnCall(...given));

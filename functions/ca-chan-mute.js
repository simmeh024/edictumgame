/* A war channel muted by its defender (#848; docs/ca-channel.md; idea 446 in the private design document).

     civic({op: 'caChanMute', c, on}) → {ok, c, on}
       The nation a war is waged on may quiet its own copy of the channel, c the casus belli's id, or have it told again. That is
       kept on its copy alone (chn/{c}.mu, functions/ca-chan-core.js), so it holds on every device, and the other side is never
       told. Its page then counts the channel's lines as nothing new. The lines are written as ever, and a deal card is no line:
       it still counts, and it is still sent as a push and a letter, as whoever sends one never looks at this (functions/ca-peace.js,
       ca-cease.js, ca-casus-settle.js). Warnings of an attack are no part of the channel either (functions/ca-warnings.js).

   It is a ca1 op of the lever group cb (functions/ca-gate.js): refused (ca_off, ca_lever) where either is off. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caParts, caRegionOf } from './ca-gate.js';
import { forceRef, forcesGate } from './ca-forces.js';
import { CAS_ID } from './ca-casus-core.js';
import { CHAN_KIND } from './ca-chan-core.js';

export const MUTE_OP = 'caChanMute';
export const isMuteOp = op => op === MUTE_OP;
export const MUTE_WHY = Object.freeze({
  ca_mute_bad: 'That is no war channel of yours.',
  ca_mute_side: 'Only the nation that is attacked can mute its war channel.',
});
const refuse = code => new HttpsError(code === 'ca_mute_bad' ? 'invalid-argument' : 'failed-precondition', MUTE_WHY[code], { code });

export async function caMuteOp(db, auth, d, able, now = Date.now()) {
  const uid = auth && auth.uid;
  if (typeof uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new HttpsError('unauthenticated', 'Sign in first.');
  if (typeof d.c !== 'string' || !CAS_ID.test(d.c) || typeof d.on !== 'boolean') throw refuse('ca_mute_bad');
  const reg = await caRegionOf(db, auth);
  if (!reg) throw refuse('ca_mute_bad');
  forcesGate(reg, await caParts(db));
  const ref = forceRef(db, uid, CHAN_KIND, d.c);
  await db.runTransaction(async tx => {
    await able(tx, { linked: false, hidden: true });
    const s = await tx.get(ref), H = s.exists && s.get('reg') === reg ? s.data() : null;
    if (!H) throw refuse('ca_mute_bad');
    if (H.d !== uid) throw refuse('ca_mute_side');
    if ((H.mu === true) !== d.on) tx.set(ref, { mu: d.on, v: 1, t: now, reg }, { merge: true });
  });
  return { ok: true, c: d.c, on: d.on };
}

/* The referee's key and its seals (functions/index.js, the battle; #831, functions/ca-march-due.js, a battle at arrival).
   A conquest counts on every map only with the referee's seal: a signature over the attacker, the hex, the server's time,
   the ally whose war it was, and (SEAL2) the defender. The game checks it against the public key (referee/pub;
   game/edictum.html refText and refVerify). The private key (referee/key) is read by the server alone: no rule opens it.
   One module, so a battle fought in the callable and one fought by the resolver are sealed the same way. */
import crypto from 'node:crypto';
import { dbName } from './db.js';

export const SEAL = 'edictum-battle-1', SEAL2 = 'edictum-battle-2';

/* the key, once read, for each database (functions/db.js) */
const KEY = new Map();
export async function refereeKey(db) {
  const name = dbName(db);
  if (KEY.has(name)) return KEY.get(name);
  const ref = db.doc('referee/key');
  let s = await ref.get();
  if (!s.exists) {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const priv = privateKey.export({ type: 'pkcs8', format: 'pem' }), pub = publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), at = Date.now();
    /* create() fails if another instance (or a request beside this one) made the key first; then theirs stands */
    try { await db.batch().create(ref, { priv, pub, at }).set(db.doc('referee/pub'), { k: pub, at }).commit(); } catch (e) { /* made meanwhile */ }
    s = await ref.get();
  }
  const key = crypto.createPrivateKey(s.get('priv'));
  KEY.set(name, key);
  return key;
}
export function sealText(uid, c, t, w) { return [SEAL, uid, c, t, w || ''].join('|'); }
export function sealText2(uid, c, t, w, d) { return [SEAL2, uid, c, t, w || '', d].join('|'); }
/* a text signed with the key, as the game reads a seal */
export const sealSign = (key, text) => crypto.sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
/* a conquest sealed: hex c taken by uid from d at t (the server's time) → the entry the winner's record keeps (n.conq) */
export const sealConquest = (key, { uid, c, t, d }) => ({ c, t, d, s: sealSign(key, sealText(uid, c, t, '')), s2: sealSign(key, sealText2(uid, c, t, '', d)) });

/* Flag Studio uploads (6 December 2026): a player's own picture on their flag, seen by everyone at once, and removed
   afterwards by an admin or a moderator if it must go. The rules here are pure (no Firebase), so functions/flagup.js
   and the tests share them. The whole design is in docs/flag-uploads.md.

   The game makes the picture smaller in the player's browser before it sends it: drawn anew on a canvas (nothing of a
   camera's metadata goes with it, the place a photo was taken included), at most FU_GAME_SIDE pixels on its long side,
   and kept without loss (PNG or lossless WebP) whenever that fits; a photograph that does not fit losslessly goes as a
   WebP or JPEG of very high quality. The server takes only a data URL of a PNG, JPEG or WebP (never SVG, which could
   carry a script on our own address), checks its first bytes are what it claims, and keeps the bytes as they are. */
import { createHash } from 'node:crypto';

export const FU_KINDS = ['png', 'webp', 'jpeg'];
export const FU_MAX = 750 * 1024;            // bytes of the picture as kept: its document stays under Firestore's 1 MiB
export const FU_SIDE = 4096;                 // pixels a side the server accepts
export const FU_GAME_SIDE = 2048;            // pixels the game sends on the long side, at most
export const FU_GAP = 15 * 1000;             // between two uploads of one player
export const FU_DAY = 12, FU_GUEST_DAY = 4;  // uploads in any 24 hours: a player with a sign-in, a guest
export const FU_STATES = ['new', 'seen', 'gone'];
export const FU_PAGE = 60;                   // uploads on a page of the portal's list
export const FU_WHY = 300;                   // characters of a removal's reason
export const FU_PATH = /^\/fu\/([A-Za-z0-9]{20})$/;

const MAGIC = {
  png: b => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpeg: b => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: b => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
};
export const FU_TYPE = { png: 'image/png', webp: 'image/webp', jpeg: 'image/jpeg' };

/* an upload's id: what Firestore makes (20 letters and digits), or '' */
export const fuId = v => typeof v === 'string' && /^[A-Za-z0-9]{20}$/.test(v) ? v : '';
/* the path the picture is served at (functions/shop.js, the paddle function; firebase.json rewrites /fu/** there) */
export const fuPath = p => { const m = FU_PATH.exec(String(p || '')); return m ? m[1] : ''; };
const side = v => Number.isInteger(v) && v >= 1 && v <= FU_SIDE ? v : 0;

/* a data URL of a PNG, JPEG or WebP picture of at most FU_MAX bytes whose bytes are that kind: {kind, buf}, or null */
export function fuData(s) {
  if (typeof s !== 'string' || s.length > Math.ceil(FU_MAX / 3) * 4 + 40) return null;
  const m = /^data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);
  if (!m || m[2].length % 4) return null;
  const buf = Buffer.from(m[2], 'base64');
  return buf.length && buf.length <= FU_MAX && MAGIC[m[1]](buf) ? { kind: m[1], buf } : null;
}
/* the upload the game sends, pic {d, w, h}: {kind, buf, w, h, hs} or null. hs names the bytes: the same picture
   uploaded again is the same upload, and one a moderator removed cannot come back under another name */
export function fuPicIn(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const data = fuData(p.d), w = side(p.w), h = side(p.h);
  if (!data || !w || !h) return null;
  return { ...data, w, h, hs: createHash('sha256').update(data.buf).digest('hex').slice(0, 40) };
}
/* how long the player must wait before another upload: FU_GAP after the last, and at most `day` (FU_DAY, or
   FU_GUEST_DAY for a guest) in any 24 hours. p: the times of their uploads (ms) */
export function fuWait(p, now, guest = false) {
  const day = guest ? FU_GUEST_DAY : FU_DAY;
  const recent = (Array.isArray(p) ? p : []).filter(t => typeof t === 'number' && t <= now && now - t < 86400000).sort((a, b) => a - b);
  let wait = recent.length ? recent[recent.length - 1] + FU_GAP - now : 0, full = false;
  if (recent.length >= day) { wait = Math.max(wait, recent[recent.length - day] + 86400000 - now); full = true; }
  return { wait: Math.max(0, wait), recent, day, full };
}
/* the headers a served picture goes with: an hour in the browser and in Firebase Hosting's cache. After that hour, for
   up to a week (FU_STALE), a cache shows the picture it has at once and asks here behind it, so a flag seen before never
   waits for this function to start (27 December 2026: 2 to 5 seconds, for 84 pictures in a week). A picture never
   changes under its id, but one an admin removed must stop showing soon: the answer behind it is then a 404, so a cache
   that had it shows it once more at most. Nothing on the page may run (sandbox), and the browser takes the type as given
   (nosniff). */
export const FU_STALE = 7 * 86400;
export function fuHeaders(kind, size, id) {
  return { 'Content-Type': FU_TYPE[kind] || 'application/octet-stream', 'Content-Length': String(size),
    'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=' + FU_STALE, ETag: '"' + id + '"', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': 'inline' };
}
/* a picture that is not there (never was, or removed): five minutes in a cache, so a new one shows soon,
   and never longer: a removed picture's 404 is asked for again in the ordinary way */
export const FU_MISS = { 'Cache-Control': 'public, max-age=300, s-maxage=300', 'X-Content-Type-Options': 'nosniff' };
/* a row of the portal's list from a flagUp document's fields */
export function fuRow(id, d) {
  const s = v => typeof v === 'string' ? v : '', n = v => Number.isFinite(v) ? v : 0;
  return { id, a: s(d.a), nm: s(d.nm), reg: s(d.reg), k: s(d.k), w: n(d.w), h: n(d.h), sz: n(d.sz), t: n(d.t),
    st: FU_STATES.includes(d.st) ? d.st : 'new', g: d.g === true, ...(d.sb ? { sb: s(d.sb), sat: n(d.sat) } : {}),
    ...(d.st === 'gone' ? { gby: s(d.gby), gt: n(d.gt), why: s(d.why) } : {}) };
}

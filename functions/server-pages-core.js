/* Pages kept on the server (docs/server-pages.md): the pure rules. What a pack of pages must look like, who may be handed
   one, and the one-time addresses. functions/server-pages.js reads and writes; test/server-pages.test.mjs tries these. */
import { createHash, randomBytes } from 'node:crypto';
import { RS_N, rsBits, rsHas } from './research-rules.js';
import { stRulesErr } from './server-steps-core.js';

/* the scripts a page of the game may ask for, one address each */
export const SP_PARTS = ['core', 'page', 'pics'];
/* the pack's own form, for a later build that reads it differently */
export const SP_FMT = 1;
/* the most a pack may weigh in all, one part of it, and its rules (the server reads those on a save, so they stay small) */
export const SP_MAX = 6 * 1024 * 1024, SP_PART_MAX = 4 * 1024 * 1024, SP_RULES_MAX = 200 * 1024, SP_NEAR_MAX = 600 * 1024;
/* the pack arrives in slices (a callable takes 10 MB, a Firestore document 1 MiB): characters a slice, slices a pack */
export const SP_SLICE = 700 * 1024, SP_SLICES = Math.ceil(SP_MAX / SP_SLICE);
/* bytes of a part in one document */
export const SP_CHUNK = 900 * 1024;
/* an address works once, and for this long; a player holds at most this many at a time (three parts, two tabs) */
export const SP_TTL = 5 * 60000, SP_TICKETS = 6;

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const shaOf = v => createHash('sha256').update(v).digest('hex');

/* a pack as the portal sent it: {pack} once it is right, or {err} in words for the admin */
export function spPackIn(text) {
  if (typeof text !== 'string' || !text) return { err: 'Choose a pack file.' };
  if (Buffer.byteLength(text) > SP_MAX) return { err: `The pack is larger than ${SP_MAX / 1048576} MB.` };
  let p; try { p = JSON.parse(text); } catch { return { err: 'That file is not a pack: it is not JSON.' }; }
  if (!obj(p) || p.fmt !== SP_FMT) return { err: 'That file is not a pack this build can read.' };
  if (!obj(p.parts)) return { err: 'The pack has no pages.' };
  const keys = Object.keys(p.parts), odd = keys.find(k => !SP_PARTS.includes(k));
  if (odd) return { err: 'The pack has a page this build does not know: ' + odd.slice(0, 40) + '.' };
  if (!SP_PARTS.every(k => typeof p.parts[k] === 'string' && p.parts[k].length)) return { err: 'The pack lacks a page: it needs ' + SP_PARTS.join(', ') + '.' };
  for (const k of SP_PARTS) {
    if (Buffer.byteLength(p.parts[k]) > SP_PART_MAX) return { err: `The page ${k} is larger than ${SP_PART_MAX / 1048576} MB.` };
    /* a page registers itself under its own name, as every lazy page does (game/parts/js/1250-lazy-pages.js) */
    if (!new RegExp(`\\[['"]sp-${k}['"]\\]\\s*=\\s*function`).test(p.parts[k])) return { err: `The page ${k} does not register itself as sp-${k}.` };
  }
  if (!obj(p.rules)) return { err: 'The pack has no rules.' };
  if (Buffer.byteLength(JSON.stringify(p.rules)) > SP_RULES_MAX) return { err: 'The pack’s rules are too large.' };
  { const err = stRulesErr(p.rules); if (err) return { err }; }
  if (p.near !== undefined && (!obj(p.near) || Object.values(p.near).some(v => !obj(v)))) return { err: 'What others may see (near) must be a list of things.' };
  if (p.near && Buffer.byteLength(JSON.stringify(p.near)) > SP_NEAR_MAX) return { err: 'What others may see (near) is too large.' };
  return { pack: { fmt: SP_FMT, ready: p.ready === true, label: typeof p.label === 'string' ? p.label.trim().slice(0, 80) : '', parts: p.parts, rules: p.rules, near: p.near || {} } };
}
/* a part's bytes in documents of SP_CHUNK each, and back */
export function spChunks(buf) { const out = []; for (let i = 0; i < buf.length; i += SP_CHUNK) out.push(buf.subarray(i, i + SP_CHUNK)); return out; }

/* whether the server's own record of a nation has the whole Research Programme, with its laboratory open. What the
   player's page says does not come into it */
export function spWhole(n) {
  const p = obj(n) && obj(n.nrp) ? n.nrp : null;
  if (!p || !(Number(p.i) > 0) || Number(p.st) < 5) return false;
  const b = rsBits(p.k, p.k2);
  for (let i = 0; i < RS_N; i++) if (!rsHas(b, i)) return false;
  return true;
}
/* may this caller be handed a page: test, a Forbidden Reach test account, never is, unless it is an admin's own (boss),
   who may before the switch is on as well */
export const spMay = ({ on, ready, test, boss, whole }) => !!whole && (test ? !!boss : !!on && !!ready);

/* one-time addresses: /sp/<43 characters>.js. Only the hash of one is kept, so a reader of the store could not use it */
export const spToken = () => randomBytes(32).toString('base64url');
export const spUrl = token => '/sp/' + token + '.js';
const PATH = /^\/sp\/([A-Za-z0-9_-]{43})\.js$/;
export const spPath = p => { const m = PATH.exec(String(p || '')); return m ? m[1] : ''; };
export const spIsPath = p => /^\/sp(\/|$)/.test(String(p || ''));
/* a player's tickets with one more: those still good, the newest last */
export function spTickets(list, add, now) {
  return [...(Array.isArray(list) ? list : []).filter(t => obj(t) && typeof t.h === 'string' && Number(t.x) > now), ...(add ? [add] : [])].slice(-SP_TICKETS);
}
/* no cache may keep a page, and no other site may read it */
export const SP_HEADERS = { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer' };
export const SP_MISS = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

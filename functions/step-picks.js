/* Steps kept on the server (docs/server-pages.md, Steps): what a page asks for, made into a choice the server keeps, for
   the kinds that need the nation as it is saved: one of its own cities, and a row of places filled one by one. Pure;
   functions/server-steps.js calls it, test/city-hooks.test.mjs tries it. */
import { chatFilterWhy } from './chat-filter.js';
import { randomInt } from 'node:crypto';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* the blocks a city's people give it at the most (the game's BLK_MAX, 0340-outfitters-tier-ii.js): a test keeps them alike */
export const CITY_BLOCKS = 25;
const cities = n => (Array.isArray(n && n.cities) ? n.cities : []).filter(c => obj(c) && typeof c.id === 'string' && c.id);
/* the city a choice names, while it still is one the nation has besides its capital (the record's first), or null */
export function cityOf(v, n, reg) { if (!obj(v) || v.r !== reg) return null; const l = cities(n), i = l.findIndex(c => c.id === v.id); return i > 0 ? l[i] : null; }

/* a city asked for, {id}: {p: {id, r}, free: the wait does not count, as the one before is no longer the nation's} or {why} */
export function cityPick(R, st, id, c, n, reg) {
  const h = R.steps[id].use.as, was = cityOf(st.c[h], n, reg), p = obj(c) && typeof c.id === 'string' ? { id: c.id, r: reg } : null;
  if (!p) return { why: 'choice' };
  if (!cityOf(p, n, reg)) return { why: 'city' };
  if (was && (Array.isArray(was.b) ? was.b : []).length > CITY_BLOCKS) return { why: 'full' };
  return { p, free: !was };
}

/* one of the nation's own laws, by its key, that the pack does not leave out (use.not): {p} or {why}. That a resolution of the
   Assembly made it is known to the page alone (lwAsm, 2026-12-27-law-hooks.js), which does not offer such a law */
export function lawPick(R, st, id, c, n) {
  const u = R.steps[id].use, P = n && n.policies;
  if (typeof c !== 'string' || !/^[A-Za-z][A-Za-z0-9]{1,39}$/.test(c) || (u.not || []).includes(c) || st.c[u.as] === c) return { why: 'choice' };
  return obj(P) && Object.prototype.hasOwnProperty.call(P, c) && P[c] ? { p: c } : { why: 'law' };
}

/* a voyage begun: {p: {a, b, got, m}, z: [the throw, the find it brings if that is enough]} or {why}. The finds come in any
   order, but the last of the list comes last. What was thrown is kept apart (z), so that no page can tell it before the voyage is home */
export function tripPick(R, st, id, now, span = ms => ms, die = randomInt) {
  const u = R.steps[id].use, c = obj(st.c[u.as]) ? st.c[u.as] : null, got = c && Array.isArray(c.got) ? c.got : [];
  if (c && !c.w) return { why: 'out' };
  const left = Array.from({ length: u.of }, (_, i) => i).filter(i => !got.includes(i));
  if (!left.length) return { why: 'all' };
  const l = left.length > 1 ? left.filter(i => i < u.of - 1) : left;
  return { p: { a: now, b: now + span(u.over), got, m: c && c.m > 0 ? c.m : 0 }, z: [1 + die(20), l[die(l.length)]] };
}

/* a place of a row filled, {i: which, t: the day it is about, x: at most 80 characters, p: how it looks}: {p: the whole row}
   or {why}. A place is filled again once it has stood long enough (use.rest) */
export const ROW_TEXT = 80;
export function rowPick(R, st, id, c, n, now, span = ms => ms) {
  const s = R.steps[id], h = s.use.as, max = s.fx[h], row = Array.from({ length: max }, (_, i) => (Array.isArray(st.c[h]) && obj(st.c[h][i]) ? st.c[h][i] : null));
  if (!obj(c) || !Number.isInteger(c.i) || c.i < 0 || c.i >= max || typeof c.x !== 'string' || typeof c.p !== 'string' || !/^[a-z]{2,12}$/.test(c.p)) return { why: 'choice' };
  if (row[c.i] && row[c.i].at + span(s.use.rest) > now) return { why: 'wait' };
  const x = c.x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim(), t = Number(c.t);
  if (!x || [...x].length > ROW_TEXT) return { why: 'text' };
  if (chatFilterWhy(x)) return { why: 'words' };
  /* a day of this nation's: not before it was founded, nor still to come */
  if (!(t >= (Number(n && n.founded) || 0) - 86400000 && t <= now)) return { why: 'choice' };
  row[c.i] = { t: Math.round(t), x, p: c.p, at: now };
  return { p: row };
}

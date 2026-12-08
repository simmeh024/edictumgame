/* Dormant decay (29 November 2026; game/edictum.html, "dormant decay"): a nation its founder stops playing fades in
   stages instead of vanishing all at once after 250 days.

     Quiet      14 days without a save: its coasts are open to peaceful landings (landing parties, LND_AWAY)
     Neglected  25 days: its countryside lapses, outermost first; neighbours may take its border hexes without a war;
                its wars, deals and alliance seats end; nobody may start a new war with it
     Unrest     35 days (up to 7 later for a happy, free nation, up to 7 sooner for a harsh one, so never before
                Neglected nor after Dormant): its cities break away as free cities, one every five days
     Dormant    50 days (30 for a nation played on fewer than 3 days): what is left goes, its cities stay behind as
                settlements, and the old wake screen asks for its name

   Until 8 December 2026 the stages came at 30, 50 and 100 days (the shift was 15, the letters went at 21, 45 and 90);
   the owner halved the long sleep to 50 days and the stages before it moved up with it.

   The clock runs from the last save (the server's time of it here, the record's updatedAt in the game), not counting a
   holiday (n.away {a, b}), and stands still while an admin holds it (fadeHold/{uid} {u}). It began on FADE.epoch for
   everyone: a nation already idle then counts from that day, so nothing was lost overnight when the rules came in, and
   the old 250 days still apply where they come sooner. The game keeps the same numbers in FADE (test/dormant-decay
   .test.mjs holds the two equal), and works the land out from the records; the server checks only times and counts
   (it knows no map). */
/* the browser tests move the epoch back (EDICTUM_FADE_EPOCH, as the game's window.EDICTUM_FADE_EPOCH), to fade today */
const TEST_EPOCH = typeof process !== 'undefined' && process.env ? Number(process.env.EDICTUM_FADE_EPOCH) || 0 : 0;
export const FADE = {
  epoch: TEST_EPOCH || Date.UTC(2026, 10, 30), quiet: 14, neglect: 25, unrest: 35, dormant: 50, old: 250, driveBy: 30, played: 3,
  warn: [21, 30, 45], rate: 0.015, ring: 2, revoltGap: 5, shift: 7, dibs: 2, reclaim: 7, gw: 30, revoltMax: 12, settleMax: 12
};
export const DAY = 86400000;
const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* the time a holiday covers between t0 and t1 */
export function fadeAway(rec, t0, t1) {
  const w = rec && rec.away;if (!w || typeof w !== 'object') return 0;
  const a = num(w.a), b = num(w.b);if (!(b > a) || !(t1 > t0)) return 0;
  return Math.max(0, Math.min(t1, b) - Math.max(t0, a));
}
/* the fade clock of a record: last its last save, hold an admin's hold (until then the nation counts as seen) */
export function fadeClock(rec, last, hold, now) {
  const l = num(last), h = num(hold);if (!(l > 0)) return null;
  const seen = h > l ? Math.min(now, h) : l, base = Math.max(seen, FADE.epoch);
  const real = (now - seen - fadeAway(rec, seen, now)) / DAY, d = Math.max(0, (now - base - fadeAway(rec, base, now)) / DAY);
  const fd = num(rec && rec.founded), slept = Array.isArray(rec && rec.dorm) && rec.dorm.length > 0;
  const drive = fd > 0 && l - fd < FADE.played * DAY && !slept;
  const at = days => base + days * DAY + fadeAway(rec, base, Infinity);
  /* dormant: the new rule from the clock, or the old 250 days from the last save, whichever comes first */
  const dz = Math.min(seen + FADE.old * DAY + fadeAway(rec, seen, Infinity), at(drive ? FADE.driveBy : FADE.dormant));
  return { seen, base, real, d, drive, dz, held: h > now, at };
}
export function fadeStage(c, now) {
  if (!c || c.held) return 'active';
  if (now >= c.dz) return 'dormant';
  if (c.d >= FADE.unrest) return 'unrest';
  if (c.d >= FADE.neglect) return 'neglect';
  if (c.real >= FADE.quiet) return 'quiet';
  return 'active';
}
/* a happy, free nation holds together longer: happiness and civil rights at the last save move the first revolt by up
   to FADE.shift days either way (later when positive) */
export function revoltShift(rec) {
  const s = rec && rec.s && typeof rec.s === 'object' ? rec.s : {}, h = Number.isFinite(+s.happy) ? +s.happy : 50, c = Number.isFinite(+s.civil) ? +s.civil : 50;
  return Math.round(clamp((h - 50 + c - 50) / 100, -1, 1) * FADE.shift);
}
/* how many cities should have broken away by now */
export function revoltsDue(c, rec, now) {
  if (!c || c.held || now >= c.dz) return 0;
  const start = FADE.unrest + revoltShift(rec);if (c.d < start) return 0;
  return Math.min(FADE.revoltMax, Math.floor((c.d - start) / FADE.revoltGap) + 1);
}
/* the summary time before which a nation counts as dormant, for counting a region's active nations (drive-by nations
   and holds are left to the game) */
export function dormSince(now) { return now >= FADE.epoch + FADE.dormant * DAY ? now - FADE.dormant * DAY : now - FADE.old * DAY; }
/* the warning a founder is owed by post: the latest of FADE.warn passed, or 0 */
export function warnDue(c, now) {
  if (!c || c.held || now >= c.dz) return 0;
  let w = 0;for (const k of FADE.warn) if (c.d >= k) w = k;return w;
}
/* a breakaway city's title and its flag: the old flag with its colours turned round */
const TITLES = ['Free Republic of', 'Free State of', 'Commune of', 'Free Territory of', 'People’s Republic of', 'Free City of'];
export function revoltTitle(seed) { let h = 2166136261;for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);return TITLES[(h >>> 0) % TITLES.length]; }
export function revoltFlag(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f) || typeof f.p !== 'string' || !Array.isArray(f.c) || !f.c.length) return null;
  const c = f.c.filter(x => typeof x === 'string' && /^#[0-9a-fA-F]{6}$/.test(x)).slice(0, 6);if (!c.length) return null;
  const o = { p: f.p.slice(0, 24), c: c.slice(1).concat(c[0]) };
  if (typeof f.e === 'string') o.e = f.e.slice(0, 24);
  if (typeof f.ec === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.ec)) o.ec = c[0];
  return o;
}

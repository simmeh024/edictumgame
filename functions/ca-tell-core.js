/* How a warning reaches its player: the rules (#859; docs/ca-warnings.md › How it reaches the player; ideas 153, 314, 447 and
   458 in the private design document). Pure: no clock and no Firebase. Who is told, and what is kept of it:
   functions/ca-warn-tell.js.

   The bell and the map show every warning at once (the page). What reaches a player who is not there:
     a push message  for every warning, those of one attacker seen in the same run in one message. In the player's quiet hours
                     only for an attack less than an hour away, and at most one an hour for each attacker. One held back waits
                     until it may go, or until the quiet hours are over, whichever comes first
     a letter        for the first warning at once; the rest are gathered, and come in one letter an hour after it. None for what
                     came while its player was in the game, or what they have seen there since */
import { tzOk } from './almanac-core.js';

/* the due event's kind (functions/ca-resolver.js), and what a run hands on to be told once it is done */
export const TELL_KIND = 'tell';
/* an attack this near is told of in quiet hours too; there, one push message for each attacker in this time; and how long letters
   after the first are gathered. As they pass in a real region (regionMs) */
export const TELL_NEAR = 3600000, TELL_GAP = 3600000, TELL_GATHER = 3600000;
/* the quiet hours until a player chooses: from 22:00 to 8:00 on their own clock */
export const TELL_QUIET = Object.freeze([22, 8]);
/* warnings a letter names, and those kept for the next one; one gathered longer ago than this (its player took no letters for a
   while) is no news */
export const TELL_ROWS = 12, TELL_KEEP = 60, TELL_OLD = 6 * 3600000;

const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const hourOk = h => Number.isInteger(h) && h >= 0 && h <= 23;
export const quietOk = q => Array.isArray(q) && q.length === 2 && q.every(hourOk) && q[0] !== q[1];
/* what a player chose, from what is kept of it: on, whether warnings are pushed; q, the quiet hours [from, to], or null for
   none; z, the time zone of the device that told last ('' while none has) */
export function tellChoice(d) {
  const o = plain(d) ? d : {};
  return { on: o.on !== 0, q: o.q === 0 ? null : quietOk(o.q) ? [...o.q] : [...TELL_QUIET], z: tzOk(o.z) };
}
/* minutes since midnight, on zone z's clock */
function clockOf(t, z) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t), v = k => Number(p.find(x => x.type === k).value);
  return v('hour') * 60 + v('minute');
}
/* when the quiet hours that `now` falls in are over, or 0 outside them. With no zone known there are none: a warning that comes
   at a bad hour is better than one that never came */
export function quietUntil(now, { q, z }) {
  if (!q || !z) return 0;
  const [a, b] = q.map(h => h * 60), m = clockOf(now, z);
  if (!(a < b ? m >= a && m < b : m >= a || m < b)) return 0;
  const end = Math.floor(now / 60000) * 60000 + ((b - m + 1440) % 1440) * 60000;
  /* the clocks changed on the way */
  const off = ((clockOf(end, z) - b + 2160) % 1440) - 720, fixed = end - off * 60000;
  return fixed > now ? fixed : end;
}

/* when a push message of an attack may go: now, at a later time, or never (null: it is there before it may). end: when it
   arrives; quiet: quietUntil's; last: the last message about that attacker */
export function pushWhen({ now, end, quiet, last, near, gap }) {
  if (!(end > now)) return null;
  if (!quiet) return now;
  const at = Math.min(quiet, Math.max(now, end - near, fin(last) ? last + gap : now));
  return at < end ? at : null;
}
/* the push messages of some warnings, each {x, f, end, …}: → {push: [{f, list}], one message for each attacker; hold: [{x, at}];
   p: the last message for each attacker, those that still count} */
export function tellPush(list, { me, now, p, near = TELL_NEAR, gap = TELL_GAP }) {
  const last = Object.fromEntries(Object.entries(plain(p) ? p : {}).filter(([, t]) => fin(t) && t > now - gap)), quiet = quietUntil(now, me), by = new Map(), hold = [];
  if (!me.on) return { push: [], hold, p: last };
  const when = w => pushWhen({ now, end: w.end, quiet, last: last[w.f], near, gap }), later = [];
  for (const w of [...list].sort((a, b) => a.end - b.end)) if (when(w) === now) by.set(w.f, [...(by.get(w.f) || []), w]); else later.push(w);
  for (const f of by.keys()) last[f] = now;
  for (const w of later) { const at = when(w); if (at !== null) hold.push({ x: w.x, at }); }
  return { push: [...by].map(([f, l]) => ({ f, list: l })), hold, p: last };
}

/* the letters. g: the warnings gathered for the next one; l: when the last one went. The first goes at once with all that this
   run saw → {send: the warnings of a letter now, or null; g; at: when the gathered ones go, or null while none are} */
export function tellMail(list, { now, l, g, gather = TELL_GATHER }) {
  const was = Array.isArray(g) ? g : [];
  if (!list.length) return { send: null, g: was, at: null };
  if (!was.length && !(fin(l) && now < l + gather)) return { send: list, g: [], at: null };
  return { send: null, g: [...was, ...list].slice(-TELL_KEEP), at: Math.max(now, (fin(l) ? l : now) + gather) };
}
/* the gathered ones as their letter tells them. live: the warnings that still stand, by march; seen: when their player was last in
   the game. Left out: what they have seen there since, and an attack that turned back. One that is there by now is `past` */
export function tellGathered(g, { live, seen, now }) {
  return (Array.isArray(g) ? g : []).filter(w => plain(w) && w.sn > seen).map(w => ({ ...w, ...(live.has(w.x) ? { end: live.get(w.x).end } : {}) }))
    .filter(w => live.has(w.x) || w.end <= now).map(w => ({ ...w, past: w.end <= now })).sort((a, b) => a.end - b.end);
}

/* ── the words ── */
/* a time on their own clock, or how long from now while their zone is not known */
export function tellTime(t, now, z) {
  if (z) return 'at ' + new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
  const m = Math.max(1, Math.round((t - now) / 60000));
  return m < 90 ? `in ${m} ${m === 1 ? 'minute' : 'minutes'}` : `in ${Math.round(m / 60)} hours`;
}
/* the push message about one attacker. list: the soonest first, each with where: 'near Braskholm', or '' */
export function pushWords(nm, list, now, z) {
  const w = list[0], n = list.length, when = tellTime(w.end, now, z), hex = `one of your hexes${w.where ? ' ' + w.where : ''}`;
  return { title: `Troops of ${nm} are coming`, body: n === 1 ? `They reach ${hex} ${when}. Open the map to see which.` : `${n} attacks are on their way. The first reaches ${hex} ${when}. Open the map to see them.` };
}

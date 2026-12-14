/* The Almanac's reminders and calendar feed: the parts that touch no database (functions/almanac.js has the rest, and
   says what the Almanac is; docs/almanac.md). The mail job (jobs/mail/run.mjs) and the tests import these alone. */
export const ALM_MAX = 60, ALM_EV_MAX = 80, ALM_SCAN = 300, ALM_ONLINE = 3 * 60000, ALM_LATE = 10 * 60000, ALM_LEADS = [15, 60, 180, 1440];
export const MIN = 60000, DAY = 86400000;
const YEAR = 400 * DAY;
export const tzOk = z => { if (typeof z !== 'string' || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(z) || z.length > 40) return ''; try { new Intl.DateTimeFormat('en-GB', { timeZone: z }); return z; } catch { return ''; } };
export const almTxt = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const KEY = /^[a-z0-9][\w:.-]{0,79}$/i, PAGE = /^[a-z][a-z0-9-]{0,24}$/;

/* one reminder or event as the game sends it, made safe: a key, a time, words, the page it opens */
function oneOf(x, now, ld) {
  if (!x || typeof x !== 'object' || typeof x.k !== 'string' || !KEY.test(x.k)) return null;
  const a = Math.round(Number(x.a));
  if (!Number.isSafeInteger(a) || a < now - DAY || a > now + YEAR) return null;
  const t = almTxt(x.t, 140);
  if (!t) return null;
  const o = { k: x.k, a, t, l: almTxt(x.l, 160), p: typeof x.p === 'string' && PAGE.test(x.p) ? x.p : '' };
  if (ld != null) o.f = a - ld * MIN;
  else { const e = Math.round(Number(x.e)); if (Number.isSafeInteger(e) && e > a && e < a + 60 * DAY) o.e = e; }
  return o;
}
/* the list the game sends: known shapes only, one of each key, soonest first, at most max */
export function almList(list, now, max, ld) {
  if (!Array.isArray(list)) return [];
  const seen = new Set(), out = [];
  for (const x of list.slice(0, max * 2)) { const o = oneOf(x, now, ld); if (o && !seen.has(o.k)) { seen.add(o.k); out.push(o); } }
  return out.sort((p, q) => p.a - q.a).slice(0, max);
}
export const almLead = v => ALM_LEADS.includes(Number(v)) ? Number(v) : 60;
/* the next time a reminder is due: the earliest of those not yet sent whose event is still ahead (0: none) */
export function almNext(r, now) {
  let nx = 0;
  for (const x of r || []) if (!x.s && x.a > now - ALM_LATE && (!nx || x.f < nx)) nx = x.f;
  return nx;
}

/* the words of a reminder, in the player's own time zone ('' : UTC) */
export function almWhen(a, now, tz) {
  const m = Math.round((a - now) / MIN), z = tzOk(tz) || 'UTC';
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(a);
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: z, weekday: 'long', day: 'numeric', month: 'long' }).format(a);
  const sameDay = new Intl.DateTimeFormat('en-GB', { timeZone: z, dateStyle: 'short' }).format(a) === new Intl.DateTimeFormat('en-GB', { timeZone: z, dateStyle: 'short' }).format(now);
  const rel = m <= 1 ? 'now' : m < 60 ? `in ${m} minutes` : m < 1440 ? `in ${Math.round(m / 60)} hour${Math.round(m / 60) === 1 ? '' : 's'}` : `in ${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? '' : 's'}`;
  return { clock: clock + (z === 'UTC' ? ' UTC' : ''), day, rel, sameDay };
}
/* the notification: one reminder, or several at once */
export function almNote(due, now, tz) {
  if (due.length === 1) {
    const x = due[0], w = almWhen(x.a, now, tz);
    return { title: x.t, body: `${w.rel === 'now' ? 'Now' : w.rel[0].toUpperCase() + w.rel.slice(1)}, at ${w.clock}${w.sameDay ? '' : ' on ' + w.day}.${x.l ? ' ' + x.l : ''}`, tag: 'alm-' + x.k, url: '/#' + (x.p || 'almanac') };
  }
  return { title: `${due.length} reminders from your Almanac`, body: due.slice(0, 3).map(x => `${almWhen(x.a, now, tz).clock} ${x.t}`).join(' · ') + (due.length > 3 ? ` · and ${due.length - 3} more` : ''), tag: 'alm', url: '/#almanac' };
}

/* the reminders a letter by post carries (jobs/mail/run.mjs): those of the next day not yet in a letter (mailed: the
   account's amk, keys and times already sent) */
export function almMailDue(doc, now, mailed) {
  if (!doc || !doc.ch || doc.ch.m !== 1) return [];
  const had = new Set(Array.isArray(mailed) ? mailed : []);
  return (doc.r || []).filter(x => x && x.a > now && x.a <= now + DAY && !had.has(x.k + '@' + x.a)).sort((p, q) => p.a - q.a).slice(0, 12);
}

/* ── the calendar feed ── */
export const almCalPath = p => typeof p === 'string' && /^\/cal\/[A-Za-z0-9_-]{20,40}\.ics$/.test(p);
const icsText = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsTime = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/* lines longer than 75 bytes are folded (RFC 5545 3.1), never inside a character */
function fold(line) {
  const out = []; let cur = '', n = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
export function almIcs(ev, { name, site, now }) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Edictum//Almanac//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + icsText(name ? 'Edictum: ' + name : 'Edictum Almanac'), 'X-PUBLISHED-TTL:PT1H', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H'];
  for (const x of ev || []) {
    L.push('BEGIN:VEVENT', 'UID:' + icsText(x.k) + '@edictumgame.com', 'DTSTAMP:' + icsTime(now), 'DTSTART:' + icsTime(x.a), 'DTEND:' + icsTime(x.e || x.a + 15 * MIN),
      'SUMMARY:' + icsText(x.t));
    if (x.l) L.push('DESCRIPTION:' + icsText(x.l));
    L.push('URL:' + site + '/#' + (x.p || 'almanac'), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

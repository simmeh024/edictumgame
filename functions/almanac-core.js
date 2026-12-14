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

/* ── round two (15 December 2026; docs/almanac.md, "Round two") ── */
const SCOPES = ['nation', 'region', 'alliance', 'world', 'season'];
/* the player's own dates: kept here with the reminders, so every device of the account has them. A date that repeats
   keeps its first time; one that does not is dropped a month after it went by */
export const ALM_OWN_MAX = 40, ALM_OWN_RP = ['', 'd', 'w', 'm', 'y'];
export function almOwn(list, now) {
  if (!Array.isArray(list)) return [];
  const seen = new Set(), out = [];
  for (const x of list.slice(0, ALM_OWN_MAX * 2)) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) continue;
    const i = typeof x.i === 'string' && /^[a-z0-9]{4,12}$/.test(x.i) ? x.i : '', t = almTxt(x.t, 80), at = Math.round(Number(x.at)), rp = ALM_OWN_RP.includes(x.rp) ? x.rp : '';
    if (!i || !t || seen.has(i) || !Number.isSafeInteger(at) || at > now + 2 * 365 * DAY || at < now - (rp ? 5 * 365 : 30) * DAY) continue;
    seen.add(i);
    const l = almTxt(x.l, 120);
    out.push({ i, t, at, ...(rp ? { rp } : {}), ...(l ? { l } : {}) });
    if (out.length >= ALM_OWN_MAX) break;
  }
  return out;
}
/* the Edictum team's dates (the admin portal, Events › Almanac dates): a live stream, maintenance, an event on Discord, a
   game update or anything else; at most ALM_WORLD_MAX, each with words, a time, perhaps an end and a link to Edictum's
   own site, its Discord, YouTube or Twitch */
export const ALM_WORLD_MAX = 20, ALM_WORLD_KINDS = ['stream', 'maint', 'discord', 'update', 'event'];
const URL_HOST = /^(?:[a-z0-9-]+\.)*(?:edictumgame\.com|discord\.gg|discord\.com|youtube\.com|youtu\.be|twitch\.tv)$/i;
export function almUrl(v) {
  if (typeof v !== 'string' || !v || v.length > 300) return '';
  try { const u = new URL(v.trim()); return u.protocol === 'https:' && URL_HOST.test(u.hostname) && !u.username && !u.password && !u.port ? u.href : ''; } catch { return ''; }
}
/* one of them made safe, or the reason it cannot be kept */
export function almWorldOne(x, now) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return { err: 'is not a date' };
  const i = typeof x.i === 'string' && /^[a-z0-9]{4,12}$/.test(x.i) ? x.i : '', k = ALM_WORLD_KINDS.includes(x.k) ? x.k : '';
  const t = almTxt(x.t, 80), l = almTxt(x.l, 160), at = Math.round(Number(x.at)), e = x.e == null || x.e === 0 ? 0 : Math.round(Number(x.e));
  if (!i) return { err: 'has no id' };
  if (!k) return { err: 'has no kind' };
  if (!t) return { err: 'needs a title' };
  if (!Number.isSafeInteger(at) || at < now - 7 * DAY || at > now + 400 * DAY) return { err: 'needs a time within the next year' };
  if (e && (!Number.isSafeInteger(e) || e <= at || e > at + 14 * DAY)) return { err: 'ends before it starts, or more than 14 days after' };
  const u = x.u ? almUrl(x.u) : '';
  if (x.u && !u) return { err: 'has a link Edictum does not allow (https only: edictumgame.com, Discord, YouTube, Twitch)' };
  return { o: { i, k, t, at, ...(l ? { l } : {}), ...(e ? { e } : {}), ...(u ? { u } : {}) } };
}
/* the whole list as the portal sends it: every date valid, one of each id, soonest first; those over a day gone are left out */
export function almWorldIn(list, now) {
  if (!Array.isArray(list) || list.length > ALM_WORLD_MAX * 2) return { err: `At most ${ALM_WORLD_MAX} dates.` };
  const out = [], seen = new Set();
  for (let j = 0; j < list.length; j++) {
    const r = almWorldOne(list[j], now);
    if (r.err) return { err: `Date ${j + 1} ${r.err}.` };
    if (seen.has(r.o.i)) return { err: `Date ${j + 1} is there twice.` };
    seen.add(r.o.i);
    if ((r.o.e || r.o.at) > now - DAY) out.push(r.o);
  }
  if (out.length > ALM_WORLD_MAX) return { err: `At most ${ALM_WORLD_MAX} dates.` };
  return { e: out.sort((p, q) => p.at - q.at) };
}
/* a date shared from the Almanac in a chat (functions/regionchat.js, rcCardIn; functions/alliances.js, alPost): its words,
   its time and end, and, for the readers' own Almanacs, its key, scope and page. Each reader's game draws it */
export function almCardIn(c, now) {
  if (!c || typeof c !== 'object' || Array.isArray(c) || c.k !== 'alm') return null;
  const t = almTxt(c.t, 100), at = Math.round(Number(c.at));
  if (!t || !Number.isSafeInteger(at) || at < now - 3600000 || at > now + 400 * DAY) return null;
  const o = { k: 'alm', t, at };
  const e = Math.round(Number(c.e));
  if (c.e != null && Number.isSafeInteger(e) && e > at && e < at + 60 * DAY) o.e = e;
  if (typeof c.ky === 'string' && KEY.test(c.ky)) o.ky = c.ky;
  if (typeof c.go === 'string' && PAGE.test(c.go)) o.go = c.go;
  if (SCOPES.includes(c.sc)) o.sc = c.sc;
  return o;
}
/* ── round two, part 2: events an alliance's officers or a region's Delegate and cabinet post for their members, who
   answer "I'll be there" (functions/almanac-events.js, functions/alliances.js alEvent, alEventGo). Each list holds at
   most ALM_EVN_MAX events still to come (or under a day past); each event at most ALM_GO_MAX answers ── */
export const ALM_EVN_MAX = 10, ALM_GO_MAX = 1000, ALM_EVN_AHEAD = 90 * DAY, ALM_EVN_NOTE = 160;
const EVN_ID = /^[a-z0-9]{6,12}$/;
export const almEvId = v => typeof v === 'string' && EVN_ID.test(v) ? v : '';
/* the words and time of one, made safe, or why it cannot be kept */
export function almEvIn(d, now) {
  const t = almTxt(d && d.t, 80), l = almTxt(d && d.l, ALM_EVN_NOTE), at = Math.round(Number(d && d.at));
  if (!t) return { err: 'Give the event a few words.' };
  if (!Number.isSafeInteger(at) || at < now + 5 * 60000 || at > now + ALM_EVN_AHEAD) return { err: 'Choose a time from five minutes to 90 days ahead.' };
  return { t, at, ...(l ? { l } : {}) };
}
/* the kept list: well-formed events, those over a day past dropped, soonest first */
export function almEvKeep(list, now) {
  return (Array.isArray(list) ? list : []).filter(x => x && almEvId(x.i) && typeof x.t === 'string' && Number.isFinite(Number(x.at)) && Number(x.at) > now - DAY)
    .sort((p, q) => p.at - q.at);
}
/* one event added, changed or removed (by its id; the answers stay with a changed one), or why not */
export function almEvPut(list, d, by, nm, now) {
  const L = almEvKeep(list, now), i = almEvId(d.i);
  if (d.del === true) { if (!L.some(x => x.i === i)) return { err: 'That event is gone already.' }; return { e: L.filter(x => x.i !== i) }; }
  const v = almEvIn(d, now); if (v.err) return v;
  if (i) {
    const old = L.find(x => x.i === i); if (!old) return { err: 'That event is gone already.' };
    return { e: L.map(x => x.i === i ? { ...v, i, by: old.by, nm: old.nm, ed: by, p: old.p && typeof old.p === 'object' ? old.p : {} } : x).sort((p, q) => p.at - q.at), i };
  }
  if (L.length >= ALM_EVN_MAX) return { err: `At most ${ALM_EVN_MAX} events at once. Remove one first.` };
  let id = ''; do { id = Math.random().toString(36).slice(2, 10).padEnd(8, '0'); } while (L.some(x => x.i === id));
  return { e: L.concat({ ...v, i: id, by, nm: almTxt(nm, 80), p: {} }).sort((p, q) => p.at - q.at), i: id };
}
/* a member's answer: going (the time they said so) or not */
export function almEvGo(list, i, uid, on, now) {
  const L = almEvKeep(list, now), x = L.find(e => e.i === almEvId(i));
  if (!x || x.at <= now - 3600000) return { err: 'That event is over or gone.' };
  const p = { ...(x.p && typeof x.p === 'object' ? x.p : {}) };
  if (on) { if (!p[uid] && Object.keys(p).length >= ALM_GO_MAX) return { err: 'This event is full.' }; p[uid] = now; } else delete p[uid];
  return { e: L.map(e => e === x ? { ...x, p } : e), n: Object.keys(p).length };
}

/* ── part 3: Founding Day (15 December 2026; docs/almanac.md › Founding Day) ──
   A nation's Founding Day is the day of the year it was founded on, in UTC, every year from its first birthday; a
   nation founded on 29 February keeps it on 28 February in other years. On the day its neighbours may send greetings
   (civic op fdGreet, functions/almanac-events.js), kept in almGreet/{uid} {y, g: [{u, nm, t}], t}, which only the
   nation itself reads. The game reckons the same day (game/parts/js/2026-12-15-almanac-year.js fdAt). */
export const FD_GREET_MAX = 200;
const leapYear = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export function fdAt(founded, y) {
  const d = new Date(founded), m = d.getUTCMonth(), day = d.getUTCDate();
  return Date.UTC(y, m, m === 1 && day === 29 && !leapYear(y) ? 28 : day);
}
/* the Founding Day around now, with half a day's grace either side for the world's time zones: {at, y: the years it
   marks, yr: the calendar year}, or null */
export function fdNear(founded, now) {
  const f = Number(founded);
  if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(now)) return null;
  const y0 = new Date(f).getUTCFullYear(), y1 = new Date(now).getUTCFullYear();
  for (const yr of [y1 - 1, y1, y1 + 1]) {
    const at = fdAt(f, yr);
    if (yr - y0 >= 1 && now >= at - DAY / 2 && now < at + DAY + DAY / 2) return { at, y: yr - y0, yr };
  }
  return null;
}
/* one more greeting in a nation's list for this Founding Day (a list from another year starts afresh), or why not */
export function fdGreetPut(doc, yr, uid, nm, now) {
  const g = doc && doc.y === yr && Array.isArray(doc.g) ? doc.g.filter(x => x && typeof x.u === 'string') : [];
  if (g.some(x => x.u === uid)) return { err: 'You have sent your greetings already.' };
  if (g.length >= FD_GREET_MAX) return { err: 'Their post bag is full: no more greetings fit this year.' };
  return { y: yr, g: g.concat({ u: uid, nm: almTxt(nm, 80) || 'A neighbour', t: now }) };
}

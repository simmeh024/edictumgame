// The nights the record of the statistics missed (statsDays/<date>, jobs/stats). From 11 to 25 December 2026 the nightly
// job failed and nobody was told, so those nights are not there. What nations keep of themselves says a good part of it:
// when each was founded, every ruling, claim, building and trade with its time, and a point of history every few hours
// while the game was open. So the job fills a missing night from that, marked est (an estimate), and whatever draws the
// record says so.
//
// An estimate counts AT LEAST: a nation dissolved since is not in it, nor one that only looked around on the day. What
// cannot be told afterwards is left out rather than guessed: who had played in the thirty days before (a30, act30), what
// nations used then (feat), how many had a linked sign-in, and every action but a building, a hex and a city (TOLD). A
// nation keeps its newest 60 events and 12 spy reports, and of an upgrade only the one under way: on 27 December 2026 the
// same day's upgrades went from 532 to 215 between two runs five hours apart. Rulings (its newest RULED) are counted for
// the nights that nearly every nation's list still reaches. An action that is not known is null, which the page says.
// Nothing that compares nights puts a real one beside an estimate (functions/trend.js, functions/stats-morning.js).
// Pure: handed the rows functions/stats.js gather() makes.
import { ACT, actDay } from './stats-acts.js';

const DAY = 86400000;
const dayKey = t => new Date(t).toISOString().slice(0, 10), noon = d => Date.parse(d + 'T12:00:00Z');
export const GAP_BACK = 20;    // how far back a missing night is filled: further, the nations' own lists have thinned out
export const PLAYED_BACK = 40; // days of play a row keeps (pd): the week before the oldest night filled, and room
export const NIGHT_BY = 14;    // the hour (UTC) by which last night's record is in, even when GitHub starts the job late

/* the days a nation was played, as whole days since 1970: `times` are the moments its record can prove */
export function playedDays(times, now) {
  const from = now - PLAYED_BACK * DAY, s = new Set();
  for (const t of times) if (typeof t === 'number' && t > from && t <= now + 60000) s.add(Math.floor(t / DAY));
  return [...s].sort((a, b) => a - b);
}

/* the dates missing from the record, oldest first: after its first night, up to and including yesterday */
export function missingNights(days, now, back = GAP_BACK) {
  const have = new Set((days || []).map(x => x && x.d).filter(Boolean)), first = [...have].sort()[0], out = [];
  if (!first) return out;
  for (let i = back; i >= 1; i--) { const d = dayKey(now - i * DAY); if (d > first && !have.has(d)) out.push(d); }
  return out;
}

const TOLD = ['build', 'claim', 'city'], RULED = 80, RULED_CUT = 0.05;
/* one night, from what the nations keep: the record's shape, without what cannot be told afterwards */
export function rebuildNight(g, d, now = g.at) {
  const a = Date.parse(d), end = a + DAY, day = a / DAY, regs = {}, A = actDay(g.rows, a);
  /* the rulings: known when at most RULED_CUT of the nations that played that day have a full list that begins after it */
  const played = g.rows.filter(x => (x.pd || []).includes(day)), cut = played.filter(x => x.ans.length >= RULED && Math.min(...x.ans.map(r => r[0])) > a);
  const ruled = cut.length <= played.length * RULED_CUT, told = ruled ? [...TOLD, 'edict'] : TOLD;
  const acts = o => Object.fromEntries(ACT.map(k => [k, told.includes(k) ? (o || {})[k] || 0 : null]));
  const head = R => {
    const n = f => R.reduce((k, x) => k + (f(x) ? 1 : 0), 0), born = (x, k) => x.founded > end - k * DAY && x.founded < end;
    const on = (x, k) => (x.pd || []).some(p => p <= day && p > day - k);
    let dec1 = 0, deciders1 = 0;
    for (const x of R) { const k = x.ans.filter(r => r[2] >= 0 && r[0] >= a && r[0] < end).length; dec1 += k; if (k) deciders1++; }
    return { nations: n(x => x.founded < end), a1: n(x => on(x, 1)), a7: n(x => on(x, 7)), new1: n(x => born(x, 1)), new7: n(x => born(x, 7)), new30: n(x => born(x, 30)), ...(ruled ? { dec1, deciders1 } : {}) };
  };
  for (const r of new Set(g.rows.map(x => x.reg))) if (r) regs[r] = { ...head(g.rows.filter(x => x.reg === r)), act: acts(A.regs[r]) };
  const made = g.accts.filter(x => x.created && x.created < end);
  return { d, at: now, est: true, all: { ...head(g.rows), act: acts(A.all), accounts: made.length, visitors1: made.filter(x => x.created >= a).length }, regs };
}

/* where the record stands, for the page: the last night taken and when, the nights that are estimates, those missing, and
   whether last night's is late (past NIGHT_BY) or only not in yet */
export function nightsOf(days, now) {
  const real = (days || []).filter(x => x && x.d && !x.est), last = real.at(-1) || null, yest = dayKey(now - DAY), got = (days || []).some(x => x && x.d === yest && !x.est);
  return { last: last ? { d: last.d, at: Number(last.at) || 0 } : null, est: (days || []).filter(x => x && x.est).map(x => x.d), miss: missingNights(days, now),
    late: !got && !!last && new Date(now).getUTCHours() >= NIGHT_BY };
}
/* the same for the staff's alerts (functions/alerts.js), once a day: `have` is whether yesterday's record is there */
export function nightAlerts({ have, last }, now) {
  const d = dayKey(now - DAY);
  if (have || !last || new Date(now).getUTCHours() < NIGHT_BY) return [];
  const say = x => new Date(noon(x)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return [{ id: `stats~${d}`, k: 'stats', lvl: 'alert', ti: `The statistics of ${say(d)} were not recorded`,
    x: `The last night on record is ${say(last)}. The Statistics workflow on GitHub (stats.yml) takes it every night; its latest run says what went wrong, and it can be run again there.` }];
}

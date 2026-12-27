// The lines on the admin Overview's cards (owner's pick 14, 25 Dec 2026): how each figure stood every night. The players'
// figures are in the nightly record as they were (statsDays/<date>.all, functions/stats.js headline); standing() counts the
// others beside them from 25 December 2026 (statsDays/<date>.std), so their lines grow from there. trend() is what the
// Overview asks for (functions/admin.js, op 'trend'): the last nights, only these figures, a read a night, and the morning
// summary of the last one (functions/stats-morning.js). A night the record missed and got back as an estimate
// (functions/stats-gap.js) counts low, so it is on no line: a line only joins nights that were counted.
// Pure: handed a Firestore instance, so the job (jobs/stats/run.mjs) and the tests use it as well.
import { dormSince } from './fade-rules.js';
import { morning, MORN_BACK } from './stats-morning.js';
import { nightsOf } from './stats-gap.js';

const DAY = 86400000;
export const TREND_NIGHTS = 15;   // a fortnight and the night before it: the change over a week, and the week before that
const whole = v => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : null;

/* the figures the Overview counts from the live database, counted the same way (game/parts/js/0490-events.js admLoad and
   0190 sumActive): act, the nations active in 50 days, a holiday counting as activity; space, those off the Earth; rep,
   open reports; help, tickets waiting for the team; bugs, new bug reports. One that could not be counted is left out. */
export async function standing(db, regs, now = Date.now()) {
  const cnt = q => q.count().get().then(s => s.data().count, () => null), since = dormSince(now);
  const act = Promise.all(regs.map(async reg => {
    const Q = db.collection('summaries').where('reg', '==', reg);
    const [a, h] = await Promise.all([cnt(Q.where('t', '>', since).where('t', '<=', now + DAY)), cnt(Q.where('t', '<=', since).where('e', '>', since))]);
    return a == null ? null : a + (h || 0);
  })).then(l => l.includes(null) ? null : l.reduce((s, n) => s + n, 0));
  const help = db.collection('support');
  const [a, space, rep, open, wait, bugs] = await Promise.all([act, cnt(db.collection('space')), cnt(db.collection('reports')),
    cnt(help.where('st', '==', 'open')), cnt(help.where('w', '==', 'p')), cnt(db.collection('bugs').where('st', '==', 'new'))]);
  const out = { act: a, space, rep, help: open == null || wait == null ? null : Math.max(0, open - wait), bugs };
  for (const k of Object.keys(out)) if (out[k] == null) delete out[k];
  return out;
}

/* {days: the last nights, oldest first: {d, nations, a1, a7, act?, space?, rep?, help?, bugs?}, mor: the morning summary
   or null, nights: where the record stands} */
export async function trend(db, nights = TREND_NIGHTS, now = Date.now()) {
  const qs = await db.collection('statsDays').orderBy('d', 'desc').limit(Math.max(nights, MORN_BACK + 1)).select('d', 'at', 'est', 'all', 'std').get();
  const L = qs.docs.map(s => s.data()), up = L.slice().reverse();
  return { mor: morning(up), nights: nightsOf(up, now), days: L.slice(0, nights).filter(x => !x.est).map(x => {
    const all = x.all || {}, std = x.std || {}, o = { d: String(x.d || '') };
    for (const [k, v] of [['nations', all.nations], ['a1', all.a1], ['a7', all.a7], ['act', std.act], ['space', std.space], ['rep', std.rep], ['help', std.help], ['bugs', std.bugs]])
      if (whole(v) != null) o[k] = whole(v);
    return o;
  }).reverse() };
}

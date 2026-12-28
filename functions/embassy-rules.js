/* The missions a nation keeps with other players (game/parts/js/0870-embassies.js, n.ems), held to the server's clock.

   Until 24 December 2026 nothing checked a mission: it gave its opener goodwill, and nobody else anything. Since then it
   brings the nation that hosts it goods every day and a place in the Census (EM_HOST, STATS.host), so a forged record would
   pay another nation. One rule stands against that: a mission is no further than its age allows. v is when this server
   first saw the mission, and each finished stage must have had the least time it can take since then (its hours times
   EM_MIN_K: a hurry halves them, and research takes at most 28% off). What a save claims past that is cut back to the
   stage the age allows; as time passes the page's next saves are let in, so a player whose clock runs ahead loses nothing.
   A mission from before the rule counts as if its finished stages had taken the least time, before the works under way
   began (us) or the server last saw it (savedAt): so none goes down, and a stage already paid for ends when it should.

   Missions in computer nations bring no other player anything, and are left as they come. Materials are the game's to
   count, as everywhere (functions/build-rules.js). Pure: test/embassy-rules.test.mjs runs it, and holds EM_H to the
   game's own table. */
export const EM_H = [[2, 4, 4], [6, 8, 10, 6], [10, 12, 14, 14, 10]], EM_MIN_K = 0.3, EM_SLACK = 3600000, EM_KEEP = 15;
const HOURS = EM_H.flat(), OFF = EM_H.map((_, i) => EM_H.slice(0, i).flat().length).concat(HOURS.length);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const when = v => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
/* the stages finished in all, 0 to 12 */
export function emAt(m) {
  const l = Math.min(3, Math.max(0, m.l | 0));
  return l >= 3 ? HOURS.length : OFF[l] + Math.min(EM_H[l].length - 1, Math.max(0, m.s | 0));
}
/* the least time the first i stages take; span: a span of the caller's region in real time (functions/forbidden.js) */
export function emLeast(i, span = ms => ms) {
  return span(HOURS.slice(0, i).reduce((a, h) => a + h, 0) * 3600000 * EM_MIN_K);
}
/* n: the record this save asks for (changed in place); before: the saved one ({} for a new nation); now: the server's
   time; isNpc(id); trust: a nation carried over from an earlier record, taken as it is; savedAt: when the saved one was
   written, by the server's clock; soon: {id, ms}, the one mission whose works its nation may end so much sooner
   (functions/server-steps.js soonOf). Stamps are real time everywhere, the Reach too. → the hosts whose mission was cut */
export function emSettle(n, before, now, isNpc, span = ms => ms, trust = false, savedAt = 0, soon = null) {
  const cut = [];
  if (!isObj(n) || !isObj(n.ems)) return cut;
  const was = isObj(before) && isObj(before.ems) && before.founded === n.founded ? before.ems : {};
  /* fifteen missions at most; past that the newest go */
  const ids = Object.keys(n.ems).filter(id => isObj(n.ems[id])).sort((a, b) => (Object.hasOwn(was, a) ? 0 : 1) - (Object.hasOwn(was, b) ? 0 : 1) || when(n.ems[a].o) - when(n.ems[b].o));
  for (const id of ids.slice(EM_KEEP)) { delete n.ems[id]; cut.push(id); }
  for (const id of ids.slice(0, EM_KEEP)) {
    const m = n.ems[id];
    if (isNpc(id)) { delete m.v; continue; }
    /* the same mission, not one closed and opened again */
    const o = Object.hasOwn(was, id) && isObj(was[id]) && was[id].o === m.o ? was[id] : null, claims = emAt(m), had = o ? emAt(o) : trust ? claims : 0;
    /* only a record from before the rule, or a carried one, has no v: a page cannot set us for a mission it opens now */
    const began = Math.min(now, when((o || (trust ? m : {})).us) || now, o && when(savedAt) || now);
    m.v = o && when(o.v) ? Math.min(o.v, now) : began - emLeast(had, span);
    let i = claims;
    while (i > had && emLeast(i, span) > now - m.v + EM_SLACK + (soon && soon.id === id ? span(soon.ms) : 0)) i--;
    if (i === claims) continue;
    m.l = OFF.findLastIndex(x => x <= i);
    m.s = i - OFF[m.l];
    for (const k of ['g', 'u', 'us', 'h']) delete m[k];
    cut.push(id);
  }
  return cut;
}

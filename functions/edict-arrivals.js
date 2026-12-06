/* When a nation's edicts come, worked out on the server from its saved record (functions/edict-push.js; 6 December
   2026, retention). No imports, so the unit tests load it as it is (test/edict-push.test.mjs checks it against the
   game's own syncInbox).

   edictArrivals(r, from, now): the times edicts come after `from` and up to `now`, as syncInbox (game/edictum.html)
   draws them: one a slot of freq minutes from issueClock while the desk (crises aside) has room for DESK; when the
   fourth (issueSeq 3) comes in the first slot after founding, the clock is set back a slot less NEXT minutes (edictHead,
   EDICT_NEXT). A holiday (away {a, b}) holds them back, as awayAdd does: none while it lasts, the slots after it moved on. */
export const DESK = 5, NEXT = 10;
const MIN = 60000;

export function edictArrivals(r, from, now) {
  if (!r || typeof r !== 'object') return [];
  const f = (Number(r.freq) || 30) * MIN;
  let t = Number(r.issueClock);
  if (!(f > 0) || !Number.isFinite(t)) return [];
  const w0 = r.away, w = w0 && typeof w0.a === 'number' && typeof w0.b === 'number' && w0.b > w0.a ? w0 : null;
  if (w && w.a <= now && now < w.b) return [];
  const add = (t, d) => !w || t >= w.b ? t + d : t >= w.a ? w.b + d : t + d <= w.a ? t + d : w.b + (t + d - w.a);
  let seq = Number(r.issueSeq) | 0, desk = (Array.isArray(r.inbox) ? r.inbox : []).filter(x => !(x && x.cr)).length;
  const founded = Number(r.founded) || 0, out = [];
  for (let i = 0; i < 500 && desk < DESK; i++) {
    const at = add(t, f);
    if (at > now) break;
    t = at; desk++; seq++;
    if (seq === 3 && founded > 0 && at >= founded && at < founded + f) t = at - Math.max(0, f - NEXT * MIN);
    if (at > from) out.push(at);
  }
  return out;
}

/* the notification for `count` new edicts of the nation called name */
export const edictNote = (name, count) => ({ title: count > 1 ? `${count} new edicts are on your desk` : 'A new edict is on your desk', body: `${String(name || 'Your nation').slice(0, 60)} awaits your decision.`, tag: 'edict', url: '/#issues' });

/* A nation that waited for peace joins or leaves its defence pact (#850; docs/ca-pacts.md), in the region's resolver.

     PACT_DUE, the due event's handler (functions/ca-resolver.js RES_KINDS.pact): {u: the nation}
       Set as a war of a nation that waits ends (functions/ca-war-due.js warCall), and once a day by alTally for anyone still waiting.
       At peace, it leaves or joins as it asked to (functions/alliances.js waitRead, waitWrite), under the same checks as anyone who does
       that in peacetime. With another war still on it goes on waiting, and that war is told of it (wl).
       Two nations of one pact can come to peace in one run, and both change the same document: a run settles one nation, and the
       event of the next falls due again a moment later. */
import { HttpsError } from 'firebase-functions/v2/https';
import { caLevers, caLvOpen } from './ca-gate.js';
import { leaveAfter, waitRead, waitWrite } from './alliances.js';
import { warKeep, warNow, warOverNow } from './ca-war-due.js';
import { warLive } from './ca-pact-core.js';
import { PACT_KIND, PACT_LEVER, warsOf } from './ca-pact.js';

const ONE = 'pact:one', LATER = 1000;
export const PACT_DUE = Object.freeze({
  n: 'a defence pact is joined or left at peace',
  async load(tx, ev, ctx) {
    if (!ev.u) throw new HttpsError('failed-precondition', 'Nobody waits.', { code: 'ca_pact_none' });
    if (ctx.state.has(ONE)) return { later: true };
    ctx.state.set(ONE, ev.u);
    const on = caLvOpen(ctx.reg, PACT_LEVER, ctx.lv || await caLevers(ctx.db));
    const [W, wars] = await Promise.all([waitRead(tx, ctx.db, ev.u, ctx.now), on ? warsOf(tx, ctx.db, ev.u, { reg: ctx.reg, now: ctx.now }) : []]);
    return { W, wars };
  },
  run(tx, ev, { later, W, wars }, ctx) {
    const again = () => ctx.add(tx, { k: PACT_KIND, at: ctx.now + LATER, dep: ctx.now, u: ev.u });
    if (later) { again(); return { later: true }; }
    if (!W) return { none: true };
    /* each of its wars as this run has it now: one may have ended in it */
    const on = wars.map(V => warNow(ctx, V.a, V.d) || V).filter(V => warLive(V, ctx.now) && !warOverNow(ctx, V.a, V.d));
    if (on.length) {
      for (const V of on) if (!(V.wl || []).includes(ev.u)) warKeep(tx, ctx, { ...V, wl: [...(V.wl || []), ev.u] });
      return { wait: on.length };
    }
    const r = waitWrite(tx, ctx.db, ev.u, W, ctx.now);
    if (W.rest) again();
    if (r.gone) ctx.tell.push({ k: PACT_KIND, gone: r.gone });
    return { a: W.aid, ...r };
  },
});
/* what an alliance that ended with its last member leaves behind, cleared once the run is done */
export async function pactAfter(db, list) { for (const x of list) if (x.gone) await leaveAfter(db, x.gone); }

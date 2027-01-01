/* How far a nation has faded, for what its army still does (#851; docs/ca-quit.md). The rules are functions/ca-quit-core.js; the
   clock is the fade ladder's (functions/fade-rules.js), which runs from the nation's last save, not counting a holiday, and stands
   still while an admin holds it.

     quitOf     from what the caller has read
     quitLoad   in a run of the resolver: read once a run for each nation, for the day of morale, a batch of units, a battle's
                defenders and a war; with its army record, which most of them need anyway
     quitGone   after it: when the nation's army last left with it (its record's lf, which the server alone writes), or 0. A war or a
                casus belli from before then is over. A nation's own word for a sleep (n.dorm) ends no war: it is only the
                player's to write, so it is taken where it costs them the army (functions/ca-upkeep.js)

   Nothing fades in the Forbidden Reach (functions/forbidden.js fadeHoldOf), so none of this would ever be seen there. A tester's
   army fades by the scenario "Let my army fade" (functions/fr-scenario.js, functions/ca-quit-leave.js quitTry): its army record says
   the stage and until when (qt {s, x}), which is read in the Reach alone and counts for its army alone. */
import { CA_REG } from './ca-gate.js';
import { fadeHoldOf } from './forbidden.js';
import { fadeClock, fadeStage } from './fade-rules.js';
import { nationText } from './nationtext.js';
import { forcesRef } from './ca-forces.js';
import { QUIT_STAGES } from './ca-quit-core.js';

export const QUIT_FIELDS = Object.freeze(['reg', 'j', 'z', 'ts']);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const recOf = s => { try { const n = JSON.parse(nationText(s) || 'null'); return plain(n) ? n : {}; } catch { return {}; } };

/* the stage of a nation: snap its document, with QUIT_FIELDS at least; hold: its fadeHold; army: its army record. 'active' for one
   that is not in the region */
export function quitOf({ reg, snap, hold, army, now }) {
  if (!snap || !snap.exists || snap.get('reg') !== reg) return 'active';
  const q = reg === CA_REG && plain(army) && plain(army.qt) ? army.qt : null;
  if (q && q.x > now && QUIT_STAGES.includes(q.s)) return q.s;
  const ts = snap.get('ts'), last = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : snap.updateTime ? snap.updateTime.toMillis() : now;
  return fadeStage(fadeClock(recOf(snap), last, fadeHoldOf(hold), now), now);
}

/* snap: the nation's document, when the caller has it with QUIT_FIELDS */
export async function quitLoad(tx, ctx, u, snap = null) {
  const k = 'quit:' + u, { db, reg, now, state } = ctx;
  if (state.has(k)) return state.get(k);
  /* a computer nation is always there */
  if (u.startsWith('npc-')) { state.set(k, 'active'); return 'active'; }
  /* the army record under the key the run keeps it by (functions/ca-march-due.js armyKey) */
  const own = 'army:' + u, army = state.has(own) ? state.get(own) : tx.get(forcesRef(db, u)).then(s => (s.exists ? s.data() : null));
  const [n, [hold], A] = await Promise.all([snap || tx.getAll(db.doc('nations/' + u), { fieldMask: [...QUIT_FIELDS] }).then(l => l[0]), tx.getAll(db.doc('fadeHold/' + u)), army]);
  if (!state.has(own)) state.set(own, A);
  const st = quitOf({ reg, snap: n, hold, army: A, now });
  state.set(k, st);
  return st;
}
/* a: an army record */
export const goneAt = a => (plain(a) && plain(a.lf) && typeof a.lf.t === 'number' && Number.isFinite(a.lf.t) ? a.lf.t : 0);
export const quitGone = (ctx, u) => goneAt(ctx.state.get('army:' + u));

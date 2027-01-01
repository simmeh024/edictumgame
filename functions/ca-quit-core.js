/* The army of a nation nobody plays any more (#851; docs/ca-quit.md; ideas 456 and 457 in the private design document). The rules
   alone: no import, no clock and no Firebase. The stage is the fade ladder's (functions/fade-rules.js fadeStage; docs/fading.md);
   what reads it for a nation is functions/ca-quit.js.

     Quiet      units ordered wait at the factory, and every base's morale falls to nothing, morale.step a day
     Neglected  and quit.loss of each base's units desert it a day. Desertion is no loss in battle: it counts towards no cap (#849)
     Unrest     and its divisions defend nothing any more: the Home Guard alone does
     Dormant    its army leaves with it, and its wars are over

   A nation somebody plays again is active at its next save, and what is still there is its own again.

   And who may leave a region (quitMove): nobody who is at war, who has a casus belli that is not settled, sent or received, or
   with a division away from its base. */
export const QUIT_CFG = Object.freeze({ loss: 'quit.loss' });
/* functions/fade-rules.js fadeStage's answers, in the order they come */
export const QUIT_STAGES = Object.freeze(['active', 'quiet', 'neglect', 'unrest', 'dormant']);
const fin = x => typeof x === 'number' && Number.isFinite(x);
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* what holds for an army at a stage: wait, no units come in; floor, its morale falls to nothing; leave, units desert each day;
   guard, only the Home Guard defends; gone, the army leaves */
export function quitAt(stage) {
  const r = QUIT_STAGES.indexOf(stage);
  return { wait: r >= 1, floor: r >= 1, leave: r === 2 || r === 3, guard: r >= 3, gone: r === 4 };
}
/* the share of each base's units that desert it in a day at a stage; 0 while the config has no number */
export const quitShare = (vals, stage) => (quitAt(stage).leave && plain(vals) && fin(vals[QUIT_CFG.loss]) ? Math.max(0, Math.min(1, vals[QUIT_CFG.loss])) : 0);

/* the nation fell asleep and was woken since t: its record's last sleep ended after it (n.dorm [{a, b}]). It left its army behind
   then, whoever was the first to look */
export function quitSlept(rec, t) {
  const l = plain(rec) && Array.isArray(rec.dorm) ? rec.dorm : [], e = l[l.length - 1];
  return !!e && fin(e.b) && e.b > (fin(t) ? t : 0);
}

/* the note an army keeps of it, on its days (caForces/{uid} mo.q): {s: the stage, t: since when, c: the units that deserted for
   it in all, b?: when somebody played again}. was: the note as it is; gone: how many deserted today; day: a day of the region's
   own time. → the note from today on, or null when there is none to keep (QUIT_TOLD days after the return) */
export const QUIT_TOLD = 3;
export function quitNote(was, { stage, gone = 0, now, day }) {
  const on = plain(was) && !fin(was.b);
  if (quitAt(stage).floor) return { s: stage, t: on && fin(was.t) ? was.t : now, c: (on && Number.isInteger(was.c) ? was.c : 0) + gone };
  if (!plain(was)) return null;
  return on ? { ...was, b: now } : now - was.b < QUIT_TOLD * day ? was : null;
}

/* ── leaving the region ── */
export const QUIT_MOVE = Object.freeze({
  ca_move_war: 'A nation at war cannot move to another region. End the war with {n} first: make peace, or surrender.',
  ca_move_casus: 'A nation cannot move to another region with a casus belli open. The one between you and {n} has to be settled, or to run out, first.',
  ca_move_away: 'A nation cannot move to another region with divisions away from their bases. Call them home first.',
});
/* war: the name of a nation it is at war with; casus: the same of an open casus belli; away: how many of its divisions are away.
   → {code, say}, the first that holds, or null when it may go */
export function quitMove({ war = '', casus = '', away = 0 } = {}) {
  const code = war ? 'ca_move_war' : casus ? 'ca_move_casus' : away > 0 ? 'ca_move_away' : '';
  return code ? { code, say: QUIT_MOVE[code].replace('{n}', () => war || casus) } : null;
}

// The gamewide citizens (2026-12-06): the people of every player nation added up, from the public summaries
// (summaries/<uid> pop, in millions; the computer's nations have none), measured on the front page's five-minute tick
// (functions/home-live.js), one aggregation (a read per thousand summaries). It was 5.15 billion that day.
//
// The first run to find CZ_MILE or more (8.3 billion, about as many people as live on Earth) marks it, once, in the
// public home/citizens {p, at, m83: {at, p}} (firestore.rules: home/ is read by anyone and written by the server alone),
// and in the same transaction writes one line in every region's chat:
//   rchat/{reg}/chat/<CZ_LINE> {a 'milestone', nm 'Edictum', x, t, exp, st 'admin', tm: true, sys 'mile', k 'cz83'}
// under one id (CZ_LINE: 20 letters and digits, so staff can remove it like any line), so a second run, or a retried one,
// never writes it twice. game/edictum.html draws it with a button to the gift (the obsidian achievement 8.3 Billion,
// I Was Here and the Multitudo card pattern); a game from before draws it as an Edictum team line with the words.
// Until then (and after) the run keeps p, the latest total, and at, when it was measured.
import { AggregateField, Timestamp } from 'firebase-admin/firestore';
import { RC_KEEP } from './regionchat.js';

export const CZ_MILE = 8300;
export const CZ_DOC = 'home/citizens';
export const CZ_LINE = 'milestoneCitizens83b';
export const CZ_TEXT = 'The game just surpassed 8.3 billion simulated citizens gamewide! Get a free gift here.';

/* the people of every player nation, in millions */
export async function czSum(db) {
  const s = await db.collection('summaries').aggregate({ p: AggregateField.sum('pop') }).get();
  const p = Number(s.data().p);
  return Number.isFinite(p) && p > 0 ? p : 0;
}

/* one run: measure, keep the total, and mark the milestone (with its chat lines) the first time it is passed.
   regions: the region ids whose chats get the line. sum: how the total is measured (czSum; a test gives its own).
   Returns {p, m83}: the total and whether this run marked the milestone. */
export async function citizensTick(db, { now = Date.now(), regions = [], sum = czSum } = {}) {
  const p = Math.round((await sum(db)) * 1000) / 1000, ref = db.doc(CZ_DOC);
  return db.runTransaction(async tx => {
    const s = await tx.get(ref), d = s.exists ? s.data() || {} : {}, done = !!(d.m83 && d.m83.at > 0);
    if (done || !(p >= CZ_MILE)) {
      /* only when the total moved, or once an hour, so a quiet game costs no writes */
      if (d.p !== p || !(now - (Number(d.at) || 0) < 3600e3)) tx.set(ref, { p, at: now }, { merge: true });
      return { p, m83: false };
    }
    const exp = Timestamp.fromMillis(now + RC_KEEP);
    tx.set(ref, { p, at: now, m83: { at: now, p } }, { merge: true });
    for (const reg of regions) tx.set(db.doc('rchat/' + reg + '/chat/' + CZ_LINE), { a: 'milestone', nm: 'Edictum', x: CZ_TEXT, t: now, exp, st: 'admin', tm: true, sys: 'mile', k: 'cz83' });
    return { p, m83: true };
  });
}

/* What a nation can lose at most, on the server (#849; docs/ca-caps.md). The rules are functions/ca-cap-core.js; here is where
   its count of a day is read and written: caForces/{uid}/cap/day, for a player's nation and a computer nation alike.
     capRead          in a transaction, for the march rules (functions/ca-march.js): may an attack for land set out
     capLoad, capNow, capSet   in a run of the resolver (functions/ca-march-due.js, functions/ca-siege-due.js): read once a
                      run, so a second battle meets what the first one took
     capAttack, capTook   the same for an attack of today's wars, which the referee fights at once (functions/index.js attack)
     capWin           how long a destroyed unit counts, on the region's clock
     capHave          how many units a nation has, from its ledger
     weakOf           what a refit and battered units leave of a battalion's strength in a battle at a time */
import { forceRef, forcesSet } from './ca-forces.js';
import { ledgerCounts } from './ca-ledger.js';
import { caOn, caParts } from './ca-gate.js';
import { caCfgLoad } from './ca-config.js';
import { CAP_ID, CAP_KIND, UNITS_MS, batteredSlow, landFull, landOf, landPass } from './ca-cap-core.js';
import { rfSlow } from './ca-refit-core.js';
import { regionMs } from './forbidden.js';

export const capRef = (db, u) => forceRef(db, u, CAP_KIND, CAP_ID);
const dayOf = (s, reg) => (s && s.exists && s.get('reg') === reg ? s.data() : null);
/* the days of several nations, in the order asked */
export const capRead = async (tx, db, uids, reg) => (await tx.getAll(...uids.map(u => capRef(db, u)))).map(s => dayOf(s, reg));

const keyOf = u => 'cap:' + u;
export async function capLoad(tx, ctx, uids) {
  const want = [...new Set(uids)].filter(u => !ctx.state.has(keyOf(u)));
  if (want.length) (await capRead(tx, ctx.db, want, ctx.reg)).forEach((d, i) => ctx.state.set(keyOf(want[i]), d));
}
export const capNow = (ctx, u) => ctx.state.get(keyOf(u)) || null;
export function capSet(tx, ctx, u, day) {
  const { v: _v, t: _t, reg: _r, ...data } = day;
  forcesSet(tx, ctx.db, u, { reg: ctx.reg, parts: ctx.parts, kind: CAP_KIND, id: CAP_ID, data, now: ctx.now });
  ctx.state.set(keyOf(u), { ...data, reg: ctx.reg });
}

/* before the referee's writes: u attacks hex c of o. → null where the part is off, else {reg, parts, a, b: the two days, until: 0, or
   until when o loses no more land}. What u lost itself in that time it may always win back */
export async function capAttack(tx, db, { u, o, c, reg, parts, vals, now }) {
  const P = parts || await caParts(db);
  if (!caOn(reg, 'ca1', P)) return null;
  const [a, b] = await capRead(tx, db, [o, u], reg);
  return { reg, parts: P, a, b, until: Object.prototype.hasOwnProperty.call(landOf(b, now), c) ? 0 : landFull(a, vals || (await caCfgLoad()).vals, now) };
}
/* and won: the hex passes, with the referee's own writes */
export function capTook(w, db, L, { u, o, c, now }) {
  const P = landPass(L.a, L.b, { c, t: now, u }, now), { v: _v, t: _t, reg: _r, ...data } = P.back ? P.to : P.from;
  forcesSet(w, db, P.back ? u : o, { reg: L.reg, parts: L.parts, kind: CAP_KIND, id: CAP_ID, data, now });
}

export const capWin = reg => regionMs(reg, UNITS_MS);
/* every unit its ledger holds, in a division or not */
export const capHave = head => Object.values(ledgerCounts(head)).reduce((t, a) => t + Object.values(a).reduce((x, c) => x + c, 0), 0);
/* for functions/ca-strength.js armyOf */
export const weakOf = (vals, at) => (rf, bt, n) => [rfSlow(vals, rf, at), batteredSlow(vals, bt, n)];

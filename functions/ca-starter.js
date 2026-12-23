/* The starter division (#820; docs/ca-bases.md › The starter division). Every base a nation founds comes with a small
   division, free: starter.units of the tier I small-arms model and the tier I tank (functions/ca-config.json: 20
   Bolt-action rifles and 10 Landships), so a new nation has something to defend itself with and to order more for.

   It comes from the founding alone (functions/ca-bases.js baseFound), in the founding's own transaction and seal, so a
   base has it once and never again: a base raised, moved or won back brings none. The base Muster Day gives brings none
   either (functions/ca-muster-day.js musterNation writes that base itself, with the divisions it musters).

   The units are the server's, like any others: build entries in the army ledger, their r the base's id, at the mark the
   nation builds each model at now (Mk 1 while its design is as drawn). The division is one as any other: the next number
   of the nation's, Green, at readiness grade I, under a Colonel. They count towards the nation's crew as every unit does;
   they come even when the nation is past its manpower pool or the base's Barracks cannot hold them, which stop no unit
   from being built (docs/ca-manpower.md, docs/ca-base-buildings.md). When the nation has as many divisions as it may
   (DIVS_MAX), or the config allows the base none, the units wait in the base's reserve.

   Pure: the caller has read the ledger's head, the army record and the two designs, and writes what this returns. */
import { modelsAt } from './ca-models.js';
import { BLUEPRINT_SHOPS, markNow } from './ca-designs.js';
import { ledgerCounts } from './ca-ledger.js';
import { divLimits } from './ca-divisions.js';
import { DIVS_MAX, divDeliver, divFit, divsAt, layoutOf, layoutRecord } from './ca-div-core.js';
import { cmdNames, cmdNew } from './ca-cmd-core.js';

export const STARTER_CFG = 'starter.units';
/* its models, in the order starter.units counts them: the tier I model of each office whose blueprint every nation holds
   (small arms, tanks), which Muster Day musters too */
export const STARTER_MODELS = Object.freeze(BLUEPRINT_SHOPS.map(ws => modelsAt(ws, 1)[0].id));
/* its units: [{m, c}], none for a count of 0 */
export function starterUnits(vals) {
  const v = vals[STARTER_CFG];
  return STARTER_MODELS.map((m, i) => ({ m, c: Array.isArray(v) && Number.isInteger(v[i]) && v[i] > 0 ? v[i] : 0 })).filter(x => x.c);
}

/* the starter of a base just founded. b: the base's id; bases: the nation's bases, the new one with them ([{id, lv, at}]);
   head: its ledger's head before the founding; army: its army record; designs: its designs (designsLoad of
   STARTER_MODELS); id: the division's. → {data: the army record to write, entries: the ledger's, div: the division's id,
   '' when its units wait in the reserve, units: [{m, mk, c}]}; null when starter.units gives none */
export function starterOf({ b, bases, head, army, designs, id, vals, now }) {
  const units = starterUnits(vals).map(({ m, c }) => ({ m, mk: markNow(designs, m) || 1, c }));
  if (!units.length) return null;
  const A = army || {}, lim = divLimits(vals, bases);
  let L = divFit(layoutOf(ledgerCounts(head), A, bases), lim), div = '';
  if (Object.keys(L.divs).length < DIVS_MAX && divsAt(L, b).length < lim.divs[b]) {
    const n = Object.values(L.divs).reduce((m, d) => Math.max(m, d.n), 0) + 1;
    L.divs[id] = { b, n, at: now, c: cmdNew(id, now, cmdNames(L.divs)), s: [] };
    div = id;
  }
  for (const u of units) L = divDeliver(L, { b, d: div, ...u }, lim).L;
  /* no battalion of it stands in the division (battalion.max gives none a place): then it is no division */
  if (div && !L.divs[div].s.length) { delete L.divs[div]; div = ''; }
  const { v: _v, t: _t, reg: _r, div: _d, rs: _s, rv, ...keep } = A;
  return {
    data: { ...keep, ...layoutRecord(L), rv: (Number.isInteger(rv) ? rv : 0) + 1 },
    entries: [...units.map(u => ({ k: 'build', ...u, r: b })), ...(div ? [{ k: 'div', x: div, v: 'form' }] : [])],
    div, units,
  };
}

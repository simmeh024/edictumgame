/* Hex numbers from before the frontier (30 December 2026, VIT-COLF5 and VIT-RJPT6). A hex is kept by its number, row × the
   width of a row + column. On 19 November 2026 every region's rows grew wider (the game's FRONT_AT, map version 5), so
   the same hex has another number since. A nation's own page moves its record at its next save, and every other page moves
   it as it reads it (remapFront, frontCell). A nation not played since is still kept on the old numbers, so whatever the
   server reads by hex from such a record goes through here first. Without it the cities the first sleeping nations left
   behind (free-cities.js, 'sleep') were written on the old numbers: most of them out at sea.
   The old grid of each region is chart [columns, rows] in civic-data.json (tools/build-civic.mjs), left out where the
   map did not grow. Map version 6 only added rows, so its numbers are those of version 5. */
import DATA from './civic-data.json' with { type: 'json' };

const OLD = 4;
const GRID = new Map(DATA.regions.concat(DATA.hidden || []).map(R => [R.id, R]));
/* whether a record's hexes are on the old numbers, by the game's own test (remapFront) */
export const onOldMap = rec => !!rec && typeof rec === 'object' && (rec.cv === OLD || !!rec.loc && typeof rec.loc === 'object' && rec.loc.m === OLD);
/* an old number as today's (the game's frontCell); anything that is no hex of the old grid stays as it is */
export function cellNow(c, reg) {
  const R = GRID.get(reg), g = R && R.chart;
  return g && Number.isInteger(c) && c >= 0 && c < g[0] * g[1] ? Math.floor(c / g[0]) * R.cols + c % g[0] : c;
}
/* a record's cities on today's numbers, in the record's order; the record itself is left alone */
export function citiesNow(rec, reg) {
  const a = Array.isArray(rec && rec.cities) ? rec.cities : [];
  return onOldMap(rec) ? a.map(x => x && typeof x === 'object' ? { ...x, c: cellNow(x.c, reg) } : x) : a;
}

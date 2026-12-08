// The regions and their computer-run nations, read from the game itself (game/edictum.html), so a region
// added to the game needs nothing here: the daily job values its currencies the next day.
//
// The Forbidden Reach (docs/forbidden-reach.md; part 0, PR 5) comes back apart, as `hidden`, and never in `regions`:
// the currency job, the World Ranking, the statistics and every region list read `regions` alone and so can never
// see it. tools/build-civic.mjs carries it apart in functions/civic-data.json in the same way.
//
// The game keeps them as plain data: REGIONS_EXTRA (every region but the first, each with its npcs),
// NPCS_MER (the Meridian Reach's own), NPC_ROOM (the Meridian nations' room to grow; the other regions'
// npcs carry `room`), NPC_POP (computer nations have this share of their founding population) and
// NPC_EPOCH (when their populations started growing). Those slices are evaluated on their own in a
// sandbox; nothing else of the game runs.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const GAME = new URL('../../game/edictum.html', import.meta.url);

function slice(src, start, end, what) {
  const a = src.indexOf(start);
  const b = a < 0 ? -1 : src.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error(`jobs/fx/world.mjs: cannot find ${what} in the game (looked for "${start}")`);
  return src.slice(a, b);
}
function evaluate(code, name) {
  const ctx = vm.createContext({ Date });
  vm.runInContext(code.replace(new RegExp('^const\\s+' + name + '\\s*='), name + '='), ctx, { timeout: 5000 });
  return ctx[name];
}

export function loadWorld(src = readFileSync(GAME, 'utf8')) {
  const extra = evaluate(slice(src, 'const REGIONS_EXTRA=', 'const REGION_MER=', 'REGIONS_EXTRA'), 'REGIONS_EXTRA');
  /* the Forbidden Reach, kept out of REGIONS in the game (only REG_BY_ID knows it) and out of `regions` here */
  const fr = evaluate(slice(src, 'const REGION_FR=', 'const REGIONS=[REGION_MER]', 'REGION_FR'), 'REGION_FR');
  const mer = evaluate(slice(src, 'const NPCS_MER = [', '\n];', 'NPCS_MER') + '\n];', 'NPCS_MER');
  const room = evaluate(slice(src, 'const NPC_ROOM=', ';', 'NPC_ROOM'), 'NPC_ROOM');
  const npcPop = Number((/const NPC_POP=([\d.]+);/.exec(src) || [])[1]);
  const ep = /const NPC_EPOCH=Date\.UTC\((\d+),(\d+),(\d+)\)/.exec(src);
  if (!Array.isArray(extra) || !Array.isArray(mer) || !(npcPop > 0) || !ep) throw new Error('jobs/fx/world.mjs: the game\'s regions are not in the expected shape');
  if (!fr || fr.id !== 'forbidden' || !fr.geo || !Array.isArray(fr.npcs)) throw new Error('jobs/fx/world.mjs: the Forbidden Reach is not in the expected shape');
  const npc = d => ({ id: d.id, name: d.name, s: d.s, pol: d.pol || [], pop: d.pop, room: d.room || room[d.id] || 1.5 });
  const meridianName = (/const REGION_MER=\{id:'meridian',name:'([^']+)'/.exec(src) || [])[1] || 'Meridian Reach';
  /* cap: the room a region has for active nations where it differs from the usual 250 (Terra's 300), which the
     server needs as the game has it (functions/efo.js) */
  const entry = r => ({ id: r.id, name: r.name, ...(r.soon ? { soon: true } : {}), ...(Number(r.cap) > 0 ? { cap: Number(r.cap) } : {}), npcs: (r.npcs || []).map(npc) });
  const regions = [{ id: 'meridian', name: meridianName, npcs: mer.map(npc) }].concat(extra.map(entry));
  if (regions.some(r => r.id === fr.id)) throw new Error('jobs/fx/world.mjs: the Forbidden Reach must stay out of REGIONS');
  return { regions, hidden: entry(fr), npcPop, npcEpoch: Date.UTC(+ep[1], +ep[2], +ep[3]) };
}

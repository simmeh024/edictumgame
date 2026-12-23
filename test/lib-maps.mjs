// Every region's real map, for tests that check all of them. Making one takes half a second to a second, and several test
// files each want all of them, so when the runner gives a folder (EDICTUM_MAPS, scripts/ci-quick.mjs; gone again after
// the run) the first file to need a map leaves it there for the others. Without one, each file makes its own, as before.
// The name holds a hash of the generators' code, so a kept map is always the map this source makes.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import { bakeMaps, mapKit } from '../scripts/bake-maps.mjs';

const dir = process.env.EDICTUM_MAPS || '', keys = new Map();
const keyOf = s => { if (!keys.has(s)) keys.set(s, createHash('sha256').update(s).digest('hex').slice(0, 16)); return keys.get(s); };
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function kept(name, make) {
  if (!dir) return make();
  const file = path.join(dir, name), lock = file + '.lock', read = () => v8.deserialize(readFileSync(file));
  for (let waited = 0; ; waited += 25) {
    if (existsSync(file)) return read();
    try { mkdirSync(lock); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    if (waited > 120e3) return make();   /* whoever was making it is gone */
    pause(25);
  }
  try {
    if (existsSync(file)) return read();
    const made = make(), part = `${file}.${process.pid}`;
    writeFileSync(part, v8.serialize(made)); renameSync(part, file);
    return made;
  } finally { rmdirSync(lock); }
}
/* the generated map of a region: MAP as the game has it before the wrap (mapKit(source, id).generate()) */
export const mapOf = (source, id) => kept(`${keyOf(source)}-${id}.map`, () => mapKit(source, id).generate());
/* every region's baked entry, as the build makes them */
export const bakedMaps = source => kept(`${keyOf(source)}-baked`, () => bakeMaps(source));

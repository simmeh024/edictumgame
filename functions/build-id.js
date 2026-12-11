/* The server's own build, for the Forbidden Reach's bug report (docs/forbidden-reach.md, part 0 PR 14b).
   The game's build is the hash in its own file name (game.<hash>.js); the server's is made the same way, from its own
   source as it was deployed: every .js and .json file at the top of functions/ (node_modules is not read), by name
   and by content, in the order of their names. The same source gives the same build wherever it runs, so the team
   reads a report's build against a checkout with `node tools/server-build.mjs`.
   Worked out from the files, not written in by Deploy: a build stamped into the source would change every function's
   source on every deploy, and Firebase would then deploy every function again instead of skipping the ones that did
   not change. It is read once per instance, on the first call that asks for it. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
export function serverBuildOf(dir) {
  const h = createHash('sha256');
  for (const f of readdirSync(dir).filter(f => /\.(js|json)$/.test(f)).sort()) h.update(f + '\0').update(readFileSync(join(dir, f))).update('\0');
  return h.digest('hex').slice(0, 10);
}
let BUILD = '';
export function serverBuild() {
  if (!BUILD) try { BUILD = serverBuildOf(HERE); } catch (e) { return ''; }
  return BUILD;
}

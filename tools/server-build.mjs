// The server's build as a Forbidden Reach bug report names it ("Server: … · build 1a2b3c4d5e"), for this checkout's
// functions/ (functions/build-id.js; docs/forbidden-reach.md, part 0 PR 14b). Check out the commit you suspect and run
//   node tools/server-build.mjs
// The same build means the same server source.
import { fileURLToPath } from 'node:url';
import { serverBuildOf } from '../functions/build-id.js';

console.log(serverBuildOf(fileURLToPath(new URL('../functions/', import.meta.url))));

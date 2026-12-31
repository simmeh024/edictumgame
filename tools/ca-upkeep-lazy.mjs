// The game's copy of the rules of upkeep and base morale (#804; docs/ca-upkeep.md): game/lazy/caupkeepcore.js is written from
// functions/ca-upkeep-core.js, the module the server's op runs, so a page and the server keep one set of rules. The lazy
// page registers one function, as every lazy page does (game/parts/js/1250-lazy-pages.js), whose body is the module with
// its export keywords taken off and which returns the module's exports. test/ca-upkeep.test.mjs fails while the
// file is not current. After changing functions/ca-upkeep-core.js, run:
//   node tools/ca-upkeep-lazy.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SRC = 'functions/ca-upkeep-core.js', OUT = 'game/lazy/caupkeepcore.js', NAME = 'caupkeepcore';
const root = new URL('../', import.meta.url);

export const HEADER = `// GENERATED from ${SRC} by tools/ca-upkeep-lazy.mjs: do not edit. After changing it, run
//   node tools/ca-upkeep-lazy.mjs
// The rules of upkeep and base morale of Operation Citadel Ares as a lazy page (docs/ca-upkeep.md): the very module the server runs.
`;

/* the lazy page made of the module: only plain exports of a const, let or function, and no import, may be in it, or the
   two could differ */
export function lazyOf(src) {
  if (/^\s*import\s/m.test(src)) throw new Error(SRC + ' imports something: the lazy page would not have it');
  if (/^\s*export\s+(default\b|\{|\*|async\s|class\s|var\s)/m.test(src)) throw new Error(SRC + ': only export const, let or function can be taken over');
  const names = [...src.matchAll(/^export\s+(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  if (!names.length) throw new Error(SRC + ' exports nothing');
  const body = src.replace(/^export\s+(?=(?:const|let|function)\s)/gm, '');
  return HEADER + `(window.EdictumLazy||(window.EdictumLazy={})).${NAME}=function(G){
'use strict';
const {} = G;
${body.trimEnd()}
return Object.freeze({${names.join(', ')}});
};
`;
}

export const read = p => readFileSync(new URL(p, root), 'utf8');
export const current = () => lazyOf(read(SRC));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(OUT, root), current());
  console.log('wrote ' + OUT);
}

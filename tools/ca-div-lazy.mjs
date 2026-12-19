// The game's copy of the division rules (#800; docs/ca-divisions.md): game/lazy/cadivcore.js is written from
// functions/ca-div-core.js, the module the server's ops run, with the model catalogue (functions/ca-models.json) as CAT,
// each model's branch, tier, role and name, as the server's DIV_CAT (functions/ca-divisions.js). So a page and the
// server keep one set of rules. The lazy page registers one function, as every lazy page does
// (game/parts/js/1250-lazy-pages.js), whose body is the module with its export keywords taken off and which returns the
// module's exports and CAT. test/ca-divisions.test.mjs fails while the file is not current. After changing
// functions/ca-div-core.js or functions/ca-models.json, run:
//   node tools/ca-div-lazy.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SRC = 'functions/ca-div-core.js', MODELS = 'functions/ca-models.json', OUT = 'game/lazy/cadivcore.js', NAME = 'cadivcore';
const root = new URL('../', import.meta.url);

export const HEADER = `// GENERATED from ${SRC} and ${MODELS} by tools/ca-div-lazy.mjs: do not edit. After changing either, run
//   node tools/ca-div-lazy.mjs
// The division rules of Operation Citadel Ares as a lazy page (docs/ca-divisions.md): the very module the server runs.
`;

/* the catalogue as the rules read it, in the file's order: {id: {branch, tier, role, name}} */
export function catOf(json) {
  const out = {};
  for (const o of Object.values(json.workshops || {})) (o.tiers || []).forEach((list, i) => { for (const m of list) out[m.id] = { branch: o.branch, tier: i + 1, role: m.role, name: m.name }; });
  return out;
}

/* the lazy page made of the module: only plain exports of a const, let or function, and no import, may be in it, or the
   two could differ */
export function lazyOf(src, json) {
  if (/^\s*import\s/m.test(src)) throw new Error(SRC + ' imports something: the lazy page would not have it');
  if (/^\s*export\s+(default\b|\{|\*|async\s|class\s|var\s)/m.test(src)) throw new Error(SRC + ': only export const, let or function can be taken over');
  const names = [...src.matchAll(/^export\s+(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  if (!names.length) throw new Error(SRC + ' exports nothing');
  if (names.includes('CAT')) throw new Error(SRC + ' may not export CAT: the lazy page adds it');
  const body = src.replace(/^export\s+(?=(?:const|let|function)\s)/gm, '');
  return HEADER + `(window.EdictumLazy||(window.EdictumLazy={})).${NAME}=function(G){
'use strict';
const {} = G;
${body.trimEnd()}
/* the model catalogue (${MODELS}) */
const CAT = ${JSON.stringify(catOf(json))};
return Object.freeze({${names.join(', ')}, CAT});
};
`;
}

export const read = p => readFileSync(new URL(p, root), 'utf8');
export const current = () => lazyOf(read(SRC), JSON.parse(read(MODELS)));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(OUT, root), current());
  console.log('wrote ' + OUT);
}

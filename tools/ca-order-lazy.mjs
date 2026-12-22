// The game's copy of the order rules (#819; docs/ca-orders.md): game/lazy/caordercore.js is written from
// functions/ca-order-core.js, the module the server's ops and the resolver run, so a page's price and time are the ones
// the server charges and keeps. The lazy page registers one function, as every lazy page does
// (game/parts/js/1250-lazy-pages.js), whose body is the module with its export keywords taken off. It also carries the
// models a nation can order, from the server's catalogue (functions/ca-models.js) and blueprints
// (functions/ca-designs.js): those of the offices the Design Bureau has opened (DRAWN_OFFICES).
// test/ca-orders.test.mjs fails while the file is not current. After changing any of them, run:
//   node tools/ca-order-lazy.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DRAWN_OFFICES, WORKSHOPS } from '../functions/ca-models.js';
import { BLUEPRINTS } from '../functions/ca-designs.js';

export const SRC = 'functions/ca-order-core.js', OUT = 'game/lazy/caordercore.js', NAME = 'caordercore';
const root = new URL('../', import.meta.url);

export const HEADER = `// GENERATED from ${SRC}, functions/ca-models.json and functions/ca-designs.js by
// tools/ca-order-lazy.mjs: do not edit. After changing any of them, run
//   node tools/ca-order-lazy.mjs
// The rules of an order for units of Operation Citadel Ares as a lazy page (docs/ca-orders.md): the very module the
// server runs, and the models that can be ordered.
`;

/* the models that can be ordered: {id: {ws, tier, name, bp}}, bp the ones every nation holds as blueprints */
export const models = () => Object.fromEntries(DRAWN_OFFICES.flatMap(ws => WORKSHOPS[ws].tiers.flatMap((l, i) => l.map(m =>
  [m.id, { ws, tier: i + 1, name: m.name, bp: Object.prototype.hasOwnProperty.call(BLUEPRINTS, m.id) }]))));

/* the lazy page made of the module: only plain exports of a const, let or function, and no import, may be in it, or the
   two could differ */
export function lazyOf(src, list = models()) {
  if (/^\s*import\s/m.test(src)) throw new Error(SRC + ' imports something: the lazy page would not have it');
  if (/^\s*export\s+(default\b|\{|\*|async\s|class\s|var\s)/m.test(src)) throw new Error(SRC + ': only export const, let or function can be taken over');
  const names = [...src.matchAll(/^export\s+(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  if (!names.length) throw new Error(SRC + ' exports nothing');
  const body = src.replace(/^export\s+(?=(?:const|let|function)\s)/gm, '');
  return HEADER + `(window.EdictumLazy||(window.EdictumLazy={})).${NAME}=function(G){
'use strict';
const {} = G;
const ORD_MODELS = Object.freeze(${JSON.stringify(list)});
${body.trimEnd()}
return Object.freeze({ORD_MODELS, ${names.join(', ')}});
};
`;
}

export const read = p => readFileSync(new URL(p, root), 'utf8');
export const current = () => lazyOf(read(SRC));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(OUT, root), current());
  console.log('wrote ' + OUT);
}

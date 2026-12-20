// The Design Bureau's catalogue as a lazy page (#812; docs/ca-bureau.md): game/lazy/cabureaucore.js is written from the
// server's own modules, so the page and the server keep one list of offices, models, phases and sections, and one set
// of blueprints: functions/ca-models.json (through functions/ca-models.js) and functions/ca-designs.js. Nothing in it is
// typed a second time. test/ca-bureau.test.mjs fails while the file is not current. After changing either, run:
//   node tools/ca-bureau-lazy.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WORKSHOPS, ROLES, DRAWN_OFFICES, SELF_DEFENCE_SECTION, PHASES } from '../functions/ca-models.js';
import { SECTIONS, COMBAT, SELF_DEFENCE, LEVELS, LEVEL_ENDS, MARK_MAX, BLUEPRINT_SHOPS, BLUEPRINTS } from '../functions/ca-designs.js';

export const OUT = 'game/lazy/cabureaucore.js', NAME = 'cabureaucore';
const root = new URL('../', import.meta.url);

export const HEADER = `// GENERATED from functions/ca-models.json and functions/ca-designs.js by tools/ca-bureau-lazy.mjs: do not edit.
// After changing either, run
//   node tools/ca-bureau-lazy.mjs
// The Design Bureau's catalogue (docs/ca-bureau.md): the offices it can open, their models by tier, phases and sections,
// and the tier I blueprints every nation holds, as the server has them.
`;

/* what the page reads: plain data, frozen where it is made */
export function bureauData() {
  const offices = Object.fromEntries(DRAWN_OFFICES.map(k => {
    const o = WORKSHOPS[k];
    return [k, { name: o.name, branch: o.branch, phases: o.phases, finale: o.finale, sections: o.sections, tiers: o.tiers }];
  }));
  return { OFFICES: offices, ROLES, SELF_DEFENCE_SECTION, PHASES, SECTIONS, COMBAT, SELF_DEFENCE, LEVELS, LEVEL_ENDS, MARK_MAX, BLUEPRINT_SHOPS, BLUEPRINTS };
}

export function lazyOf(data) {
  const body = Object.entries(data).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join('\n');
  return HEADER + `(window.EdictumLazy||(window.EdictumLazy={})).${NAME}=function(G){
'use strict';
const {} = G;
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
${body}
return freeze({${Object.keys(data).join(', ')}});
};
`;
}

export const read = p => readFileSync(new URL(p, root), 'utf8');
export const current = () => lazyOf(bureauData());

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(OUT, root), current());
  console.log('wrote ' + OUT);
}

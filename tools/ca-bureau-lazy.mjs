// The Design Bureau's catalogue as a lazy page (#812; docs/ca-bureau.md): game/lazy/cabureaucore.js is written from the
// server's own modules, so the page and the server keep one list of offices, models, phases and sections, and one set
// of blueprints: functions/ca-models.json (through functions/ca-models.js) and functions/ca-designs.js. Nothing in it is
// typed a second time. It also carries the rules of the five design phases (#814) and of the section upgrades (#815): the
// very modules the server's ops run, functions/ca-phase-core.js and functions/ca-section-core.js, with their export
// keywords taken off (as tools/ca-bld-lazy.mjs takes the base buildings').
// test/ca-bureau.test.mjs fails while the file is not current. After changing any of them, run:
//   node tools/ca-bureau-lazy.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WORKSHOPS, ROLES, DRAWN_OFFICES, SELF_DEFENCE_SECTION, PHASES } from '../functions/ca-models.js';
import { SECTIONS, COMBAT, SELF_DEFENCE, LEVELS, LEVEL_ENDS, MARK_MAX, BLUEPRINT_SHOPS, BLUEPRINTS } from '../functions/ca-designs.js';

export const OUT = 'game/lazy/cabureaucore.js', NAME = 'cabureaucore', PHASE_SRC = 'functions/ca-phase-core.js', SECTION_SRC = 'functions/ca-section-core.js';
const root = new URL('../', import.meta.url);

export const HEADER = `// GENERATED from functions/ca-models.json, functions/ca-designs.js, functions/ca-phase-core.js and
// functions/ca-section-core.js by tools/ca-bureau-lazy.mjs: do not edit. After changing any of them, run
//   node tools/ca-bureau-lazy.mjs
// The Design Bureau's catalogue (docs/ca-bureau.md): the offices it can open, their models by tier, phases and sections,
// and the tier I blueprints every nation holds, as the server has them; then the rules of the five design phases
// (docs/ca-phases.md) and of the section upgrades (docs/ca-sections.md), the very modules the server runs.
`;

/* what the page reads: plain data, frozen where it is made */
export function bureauData() {
  const offices = Object.fromEntries(DRAWN_OFFICES.map(k => {
    const o = WORKSHOPS[k];
    return [k, { name: o.name, branch: o.branch, phases: o.phases, finale: o.finale, sections: o.sections, defence: o.defence || [], tiers: o.tiers }];
  }));
  return { OFFICES: offices, ROLES, SELF_DEFENCE_SECTION, PHASES, SECTIONS, COMBAT, SELF_DEFENCE, LEVELS, LEVEL_ENDS, MARK_MAX, BLUEPRINT_SHOPS, BLUEPRINTS };
}

/* a rules module as the lazy page takes it: only plain exports of a const, let or function, and no import, may be in it,
   or the two could differ. → {body, names} */
export function rulesOf(src, from = PHASE_SRC) {
  if (/^\s*import\s/m.test(src)) throw new Error(from + ' imports something: the lazy page would not have it');
  if (/^\s*export\s+(default\b|\{|\*|async\s|class\s|var\s)/m.test(src)) throw new Error(from + ': only export const, let or function can be taken over');
  const names = [...src.matchAll(/^export\s+(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  if (!names.length) throw new Error(from + ' exports nothing');
  return { body: src.replace(/^export\s+(?=(?:const|let|function)\s)/gm, '').trimEnd(), names };
}

/* a second rules module, in a scope of its own: two modules may use one name inside */
export const scoped = r => ({ body: `const {${r.names.join(', ')}} = (() => {\n${r.body}\nreturn {${r.names.join(', ')}};\n})();`, names: r.names });
export const both = (a, b) => ({ body: a.body + '\n' + b.body, names: a.names.concat(b.names) });

export function lazyOf(data, rules = { body: '', names: [] }) {
  const body = Object.entries(data).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`).join('\n');
  return HEADER + `(window.EdictumLazy||(window.EdictumLazy={})).${NAME}=function(G){
'use strict';
const {} = G;
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
${body}
${rules.body}
return freeze({${Object.keys(data).concat(rules.names).join(', ')}});
};
`;
}

export const read = p => readFileSync(new URL(p, root), 'utf8');
export const current = () => lazyOf(bureauData(), both(rulesOf(read(PHASE_SRC)), scoped(rulesOf(read(SECTION_SRC), SECTION_SRC))));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL(OUT, root), current());
  console.log('wrote ' + OUT);
}

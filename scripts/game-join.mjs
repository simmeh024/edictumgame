// Writes the game's page joined from its parts (game/source.mjs) to a file, for a tool or a person who wants it whole.
// Never the source: edit the parts. game/edictum.html is git-ignored for this, so it can be the place it goes.
//
//   node scripts/game-join.mjs --out game/edictum.html
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gameSource } from '../game/source.mjs';

const i = process.argv.indexOf('--out'), out = i > 0 ? process.argv[i + 1] : '';
if (!out) { console.error('usage: node scripts/game-join.mjs --out <file>');process.exit(2); }
const text = gameSource();
writeFileSync(resolve(out), text);
console.log(`${out}: ${text.length} characters, ${text.split('\n').length - 1} lines, joined from game/parts`);

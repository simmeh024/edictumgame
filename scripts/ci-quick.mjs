// The quick tests: every test/*.test.mjs that needs no emulators, no built page and no browser (npm run test:fx).
// A new one runs by being there: nothing to add to package.json, so pull requests do not conflict over a list and no test
// is forgotten (eight were, until 23 December 2026). A test that does need more is named in a package.json script that
// starts the emulators or builds the page, and that script is what keeps it out of here.
//
// Usage: node scripts/ci-quick.mjs [--list] [words…]   words: only the files with one of them in their name
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILES = /test\/[\w./-]+\.mjs/g;

/* the files the scripts that start emulators or build the page run */
export function heavyFiles(scripts) {
  const heavy = new Set();
  for (const cmd of Object.values(scripts)) if (/emulators:|build\.py/.test(cmd)) for (const f of cmd.match(FILES) || []) heavy.add(f);
  return heavy;
}
export function quickFiles(all, scripts) {
  const heavy = heavyFiles(scripts);
  return all.filter(f => /\.test\.mjs$/.test(f)).map(f => 'test/' + f).filter(f => !heavy.has(f)).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), words = args.filter(a => !a.startsWith('--'));
  const { scripts } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  let files = quickFiles(readdirSync(path.join(ROOT, 'test')), scripts);
  if (words.length) files = files.filter(f => words.some(w => f.includes(w)));
  if (args.includes('--list')) { console.log(files.join('\n')); process.exit(0); }
  if (!files.length) { console.error('no such test'); process.exit(1); }
  /* the region maps the files share while they run (test/lib-maps.mjs), about 300 MB, gone afterwards */
  const maps = mkdtempSync(path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'edictum-maps-'));
  let code = 1;
  try {
    code = spawnSync(process.execPath, ['--test', ...args.filter(a => a.startsWith('--')), ...files], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, EDICTUM_MAPS: maps } }).status ?? 1;
  } finally { rmSync(maps, { recursive: true, force: true }); }
  process.exit(code);
}

// When each topic of How to play was last written, for the "Updated" line under it (docs/help.md): the newest line of the
// topic's own text in game/parts/js, from the history. Writes HELP_DATES into game/parts/js/2027-01-09-help-news.js.
//   node tools/help-dates.mjs          (run it when the guide's texts change, before the commit: new lines count as today)
// The game was one file until 11 December 2026 (commit SPLIT), so the history knows no date for a line older than that: a
// topic without a newer line has no date, and the guide says nothing.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), DIR = 'game/parts/js/', OUT = DIR + '2027-01-09-help-news.js', SPLIT = '4a2036aa2';
const git = (...a) => promisify(execFile)('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).then(r => r.stdout);
/* [line text, time, commit] of every line of a file */
async function blame(...a) {
  const out = [], T = new Map(); let c = '';
  for (const l of (await git('blame', '-p', ...a)).split('\n')) { const m = /^([0-9a-f]{40}) \d+ \d+/.exec(l); if (m) c = m[1]; else if (l.startsWith('author-time ')) T.set(c, +l.slice(12)); else if (l[0] === '\t') out.push([l.slice(1), T.get(c), c]); }
  return out;
}
/* where each topic's text stands: {key: [file, first line, last line]} */
const files = fs.readdirSync(path.join(ROOT, DIR)).filter(f => f.endsWith('.js') && !/^(0360|0365)|-help-/.test(f)), at = {}, text = {};
for (const f of files) {
  const L = text[f] = fs.readFileSync(path.join(ROOT, DIR, f), 'utf8').split('\n');
  const end = i => { let j = i; while (j < L.length - 1 && !/`\}\);?\s*$|`\);?\s*$|'\}\);?\s*$|^\}/.test(L[j]) && j - i < 60) j++; return j; };
  L.forEach((l, i) => {
    for (const m of l.matchAll(/HELP_EXT\.push\(\{k:'([a-z0-9-]+)'/g)) {
      at[m[1]] = [f, i, end(i)];
      const fn = /body: ?\(?n?\)? ?=> ?([A-Za-z]\w*)\(/.exec(l.slice(m.index)); if (fn) { const j = L.findIndex(x => x.startsWith('function ' + fn[1] + '(') || x.startsWith('const ' + fn[1] + '=')); if (j >= 0) at[m[1]] = [f, j, end(j)]; }
    }
    const h = /^H\('([a-z0-9-]+)'/.exec(l); if (h) at[h[1]] = [f, i, end(i)];
  });
  if (f.startsWith('0140')) { const a = L.findIndex(l => /^function helpBody\(/.test(l)); let k = ''; if (a >= 0) for (let i = a; i < L.length && !/^\}/.test(L[i]); i++) { const m = /^ {4}(?:'([a-z0-9-]+)'|([a-z0-9]+)):/.exec(L[i]); if (m) { k = m[1] || m[2]; at[k] = [f, i, i]; } else if (k) at[k][2] = i; } }
}
const used = [...new Set(Object.values(at).map(x => x[0]))], B = {};
await Promise.all(used.map(async f => { B[f] = await blame('--', DIR + f); }));
const dates = {};
for (const [k, [f, a, b]] of Object.entries(at)) {
  let best = 0; for (let i = a; i <= b; i++) { const [t, d, c] = B[f][i] || ['', 0, '']; if (t.trim().length >= 40 && !c.startsWith(SPLIT)) best = Math.max(best, d); }
  if (best) dates[k] = new Date(best * 1000).toISOString().slice(0, 10);
}
const keys = Object.keys(dates).sort(), src = fs.readFileSync(path.join(ROOT, OUT), 'utf8');
const line = `const HELP_DATES={${keys.map(k => (/^[a-z]\w*$/.test(k) ? k : `'${k}'`) + `:'${dates[k]}'`).join(',')}};`;
fs.writeFileSync(path.join(ROOT, OUT), src.replace(/const HELP_DATES=\{[^}]*\};/, () => line));
console.log(keys.length + ' topics dated', JSON.stringify(Object.values(dates).reduce((o, d) => { o[d] = (o[d] || 0) + 1; return o; }, {})));

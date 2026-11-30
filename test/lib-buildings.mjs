// The game's building table as the server needs it (functions/build-rules.js BQ_B, BQ_W): each building's hours and
// whether it is a wonder, read from game/edictum.html, where BUILDINGS is put together from several object literals
// (const BUILDINGS = {...}, the Object.assign(BUILDINGS, {...}) of later sections and a few BUILDINGS.key = {...}).
// Used by test/build-queue.test.mjs to check the server's copy, and runnable to print it afresh:
//   node test/lib-buildings.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/* the end of the literal opening at i (a brace), skipping strings and template literals */
function close(s, i) {
  let d = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '{') d++;
    else if (c === '}') { if (--d === 0) return j; }
    else if (c === "'" || c === '"' || c === '`') { const q = c; j++; while (j < s.length && s[j] !== q) { if (s[j] === '\\') j++; j++; } }
  }
  return -1;
}
const entry = ent => { const h = /[,{]h:([\d.]+)/.exec(ent); return { h: h ? +h[1] : null, w: /[,{]w:1\b/.test(ent) }; };
export function gameBuildings(html) {
  const out = {};
  for (const m of html.matchAll(/(?:\nconst BUILDINGS=\{|Object\.assign\(BUILDINGS,\{)/g)) {
    const i = m.index + m[0].length - 1, j = close(html, i), body = html.slice(i + 1, j);
    let k = 0;
    for (;;) {
      /* the next key, past commas, white space and comments */
      const e = /^(?:\s|,|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*([A-Za-z_]\w*)\s*:\s*\{/.exec(body.slice(k));
      if (!e) break;
      const p = k + e[0].length - 1, q = close(body, p);
      out[e[1]] = entry(body.slice(p, q + 1));
      k = q + 1;
    }
  }
  /* and those set one at a time (BUILDINGS.lunar = {...}) */
  for (const m of html.matchAll(/\bBUILDINGS\.([A-Za-z_]\w*)=\{/g)) {
    const i = m.index + m[0].length - 1;
    out[m[1]] = entry(html.slice(i, close(html, i) + 1));
  }
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const B = gameBuildings(fs.readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8'));
  console.log('export const BQ_B = ' + JSON.stringify(Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v.h]))) + ';');
  console.log('export const BQ_W = ' + JSON.stringify(Object.keys(B).filter(k => B[k].w)) + ';');
}

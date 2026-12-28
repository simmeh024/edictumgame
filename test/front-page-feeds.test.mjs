/* The feeds that wait while a visitor only looks at the front page (hmQuiet) all start at the first click (hmEngage).
   Six of them did not until 28 December 2026: a player who read the front page first and then founded a nation never heard
   of the region's sieges, and the land office showed 0 credits until the page was loaded again. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const DIR = new URL('../game/parts/js/', import.meta.url), parts = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().map(f => [f, fs.readFileSync(new URL(f, DIR), 'utf8')]);
const all = parts.map(p => p[1]).join('\n'), front = parts.find(p => p[0].startsWith('0470-'))[1];
/* the functions whose first line leaves while the visitor only looks */
const waiting = [...all.matchAll(/^function (\w+)\(\w*\)\{\s*if\((?:typeof hmQuiet==='function'&&)?hmQuiet\(\)[^\n]*?\)\s*return\b/gm)].map(m => m[1]);
/* and the ones started another way, and by what: read from the source, so that the exception goes when its reason does */
const OTHER = {
  csgConnect: /^wrConnect=\(f=>function\(\)\{const r=f\.apply\(this,arguments\);try\{csgConnect\(\);\}/m,
  jvcConnect: /^jvConnect=\(f=>function\(\)\{const r=f\.apply\(this,arguments\);try\{jvcConnect\(\);\}/m,
  /* the Forbidden Reach alone, where nobody founds from the front page */
  frgConnect: /for\(const ev of \['edictum:sync','edictum:saved'\]\)window\.addEventListener\(ev,\(\)=>\{if\(!FR_IN\)return;try\{frgConnect\(\);/,
};
const engage = front.match(/^function hmEngage\(\)\{[\s\S]*?\n\}/m)[0];

test('every feed that waits for the first click is found, and started by it', () => {
  for (const f of ['wrConnect', 'fcConnect', 'ldConnect', 'mkConnect', 'alConnect', 'rgcConnect', 'csgConnect', 'ctWatch']) assert.ok(waiting.includes(f), f + ' is one that waits');
  assert.ok(waiting.length >= 18, String(waiting));
  const ran = [], ctx = vm.createContext({ hmEngaged: false, connectEngaged: false, S: { nation: null }, hmVisit() {}, engageNow() { ran.push('engageNow'); }, rctrlListen() { ran.push('rctrlListen'); } });
  /* one that breaks does not keep the others from starting */
  for (const f of waiting) ctx[f] = () => { ran.push(f); if (f === 'wrConnect') throw Error('no server'); };
  vm.runInContext(engage, ctx); vm.runInContext('hmEngage();hmEngage();', ctx);
  assert.equal(ctx.hmEngaged, true);
  for (const f of waiting) if (OTHER[f]) assert.match(all, OTHER[f]); else assert.equal(ran.filter(x => x === f).length, 1, f + ' starts at the first click, once');
  assert.ok(ran.includes('engageNow') && ran.includes('rctrlListen'));
});

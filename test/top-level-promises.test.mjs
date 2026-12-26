// The game's script may not ask the browser for a promise at its own level, outside every function (26 December 2026).
// Chrome notes which line of code asked for one, and compiled code comes without line numbers: V8 reads the function
// around that line again to find them. At the script's own level that is all of game.js, 10 MB. One such line,
// document.fonts.ready.then(...), held a returning visit up by 1.0-1.5 s on the slowed-down phone profile, on about four
// visits in ten (docs/load-speed.md). Inside any function, however small, it costs nothing: see fontsIn (0490-events.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'acorn';

/* reads and calls that make a new promise in the browser itself (new Promise and async functions are V8's own: no line asked) */
const READS = /(^|\.)(fonts|serviceWorker)\.ready$|\.finished$/;
const CALLS = /^(window\.|self\.|globalThis\.)?(fetch|createImageBitmap)$|(^|\.)caches\.\w+$|\.fonts\.load$|\.serviceWorker\.\w+$|(^|\.)crypto\.subtle\.\w+$|navigator\.(storage|permissions|locks|clipboard|wakeLock|mediaDevices)\.\w+$|navigator\.(share|getBattery|requestMIDIAccess)$|\.(decode|play|requestFullscreen|exitFullscreen|whenDefined|startViewTransition|arrayBuffer)$/;
const LISTENS = /\.(addEventListener|removeEventListener)$/;

/** Every place in `src` that makes the browser create a promise while the script itself runs, outside every function. */
function asksAtTopLevel(src) {
  const at = [];
  const walk = (n) => {
    if (!n || typeof n.type !== 'string' || /Function/.test(n.type)) return;
    const text = (m) => src.slice(m.start, m.end).replace(/\s+|\?/g, '');
    if (n.type === 'MemberExpression' && READS.test(text(n))) at.push(`${n.loc.start.line}: ${text(n)}`);
    if (n.type === 'CallExpression' && CALLS.test(text(n.callee)) && !LISTENS.test(text(n.callee))) at.push(`${n.loc.start.line}: ${text(n.callee)}()`);
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object' && k !== 'loc') walk(v); }
  };
  walk(parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true }));
  return [...new Set(at)];
}

test('no part of the game asks the browser for a promise at its own level', () => {
  const dir = new URL('../game/parts/js/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.js'));
  assert.ok(files.length > 100, 'the parts of the game are where this test looks: ' + files.length);
  const bad = files.flatMap(f => asksAtTopLevel(readFileSync(new URL(f, dir), 'utf8')).map(x => `game/parts/js/${f}:${x}`));
  assert.deepEqual(bad, [], 'put the call in a function (fontsIn for the typefaces): at the top level it can make V8 read the whole game again');
});

test('the check sees a call at the top level, also in a block, and leaves one in a function alone', () => {
  assert.deepEqual(asksAtTopLevel('if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{a();});'), ['1: document.fonts.ready']);
  assert.deepEqual(asksAtTopLevel('try{\nfetch("/x").then(f);}catch(e){}'), ['2: fetch()']);
  assert.deepEqual(asksAtTopLevel('const p=navigator.serviceWorker?.ready;'), ['1: navigator.serviceWorker.ready']);
  assert.deepEqual(asksAtTopLevel('function g(){return fetch("/x");}(()=>{document.fonts.ready.then(g);})();'), []);
  assert.deepEqual(asksAtTopLevel('document.fonts.addEventListener("loadingdone",()=>{});navigator.serviceWorker.addEventListener("message",f);'), []);
});

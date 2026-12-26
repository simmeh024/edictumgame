// The players' game without the tests' windows (scripts/test-windows.mjs; docs/game-source.md, "The players' file and the
// tests' file"): what goes, what stays, and that a window written another way stops the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { withoutWindows } from '../scripts/test-windows.mjs';
import { gameSource } from '../game/source.mjs';

const game = body => `(function(){\n'use strict';\n${body}\n})();`;
const P = "if(typeof window.EDICTUM_PROBE==='function')";

test('a window goes, whatever it does, and so do the functions only it used', () => {
  const r = withoutWindows(game([
    'const S={n:1};', 'function used(){return S.n;}', 'function probeOnly(){return deeper(used());}', 'const deeper=x=>x+1;', 'function self(){return self;}',
    P + 'try{window.EDICTUM_PROBE.a={probeOnly,s:()=>S};}catch(e){}', P + 'EDICTUM_PROBE({S,used});', 'out(used());'].join('\n')));
  assert.equal(r.windows, 2);
  assert.deepEqual(r.functions, ['deeper', 'probeOnly'], 'and those only these used');
  assert.ok(!/EDICTUM_PROBE|probeOnly|deeper/.test(r.code));
  assert.match(r.code, /const S=\{n:1\};\nfunction used\(\)\{return S\.n;\}/, 'the rest is as written');
  assert.match(r.code, /function self\(\)/, 'a function nobody used before is not this script\'s to judge');
  let got; new Function('out', r.code)(v => { got = v; }); assert.equal(got, 1);
});

test('a window inside other code goes alone, and one that asks for more too', () => {
  const r = withoutWindows(game(['if(typeof grow===\'function\'){', '  let a=1;', '  ' + P + '{const w=window.EDICTUM_PROBE;w.b=a;}', '  out(a);', '}',
    "if(typeof window.EDICTUM_PROBE==='function'&&window.EDICTUM_PROBE.ALM)try{window.EDICTUM_PROBE.ALM.x=1;}catch(e){}"].join('\n')));
  assert.equal(r.windows, 2);
  assert.match(r.code, /let a=1;\s*;\s*out\(a\);/);
});

test('the finished script has the game in a second function, with its texts: its functions go all the same', () => {
  const g = game(['function a(){return t;}', 'function b(){}', P + 'window.EDICTUM_PROBE.x={a,b};', 'b();'].join('\n'));
  const r = withoutWindows(`(()=>{const t=1;\n${g}\n})();`);
  assert.deepEqual(r.functions, ['a']);
  assert.match(r.code, /const t=1;/);
  /* two functions of one name in different places: neither is judged */
  assert.deepEqual(withoutWindows(`(()=>{function a(){}\n${g}\n})();`).functions, []);
});

test('a function some other code still names stays: a property of the same name is not such a use', () => {
  const r = withoutWindows(game(['function a(){}', 'function b(){}', 'function c(){}', 'let f=()=>0;f=(g=>function(){return c(g);})(f);', P + 'window.EDICTUM_PROBE.x={a,b,c,f};', 'const o={a:1};out(o.a,{b});'].join('\n')));
  assert.deepEqual(r.functions, ['a']);
});

test('anything else that names the window stops the build', () => {
  const no = (s, re) => assert.throws(() => withoutWindows(game(s)), re);
  no('if(window.EDICTUM_PROBE)window.EDICTUM_PROBE.x=1;', /outside a test window.*line 3/);
  no('const p=window.EDICTUM_PROBE;', /outside a test window/);
  no("const p=window['EDICTUM_PROBE'];", /outside a test window/);
  no("if(ready&&typeof window.EDICTUM_PROBE==='function')window.EDICTUM_PROBE.x=1;", /outside a test window/);
  no(P + 'window.EDICTUM_PROBE.x=1;else out(2);', /with an else/);
  no(P + '{var kept=1;}out(kept);', /declares a var/);
  assert.equal(withoutWindows(game('/* read through EDICTUM_PROBE */out(1);')).windows, 0, 'a comment is only a comment');
});

test('the game itself: every window goes, and nothing the game uses', () => {
  const html = gameSource(), src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const r = withoutWindows(src);
  assert.ok(r.windows > 150 && r.chars > 80000, `${r.windows} windows, ${r.chars} characters`);
  const bare = r.code.replace(/\/\*[\s\S]*?\*\/|(?<=^|[\s;{}])\/\/.*$/gm, '');
  assert.equal(bare.includes('EDICTUM_PROBE'), false);
  assert.ok(r.functions.length < 80, r.functions.join());
  const calls = new Set([...bare.matchAll(/(?<![\w$.'"`-])([\w$]+)\(/g)].map(m => m[1]));
  for (const f of r.functions) assert.ok(!calls.has(f), f + ' is still called');
});

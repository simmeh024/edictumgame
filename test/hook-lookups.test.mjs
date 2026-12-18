// Hook lookups that read a function's code must survive the live build's minifying (18 Dec 2026): the map room's
// dock looked for the landing alert by the name lndThreatCard, which the live build renames, so the alert showed twice.
// test/hook-lookups.mjs explains the rule and holds the check.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARTS_DIR } from '../game/source.mjs';
import { lookups, declared, problem, minify, checkGame } from './hook-lookups.mjs';

test('every hook lookup that reads a function\'s code still finds its hook in the minified live build', () => {
  const { found, bad } = checkGame();
  assert.ok(found.length >= 2, `expected the two lookups by text (0700 /mp-tools/, 1100 People on a hex), found ${found.length}`);
  assert.deepEqual(bad, []);
});

test('the map room finds the landing alert by reference, not by searching its code', () => {
  const p1060 = readFileSync(join(PARTS_DIR, 'js/1060-landing-parties-and-colonies.js'), 'utf8');
  const p1080 = readFileSync(join(PARTS_DIR, 'js/1080-world-assembly-council-in-the-portal.js'), 'utf8');
  assert.match(p1060, /\nfunction lndThreatTop\(\)\{/);
  assert.match(p1060, /\nMAP_PANEL_TOP\.push\(lndThreatTop\);/);
  assert.match(p1080, /MAP_PANEL_TOP\.indexOf\(lndThreatTop\)/);
  assert.doesNotMatch(p1080, /\/lndThreatCard\/\.test/);
});

test('the check catches a lookup by a renamed name and passes one by a class name (self-test)', () => {
  const script = `(function(){
    const MAP_PANEL_TOP=[],MAP_LEGEND=[];
    function lndThreatCard(t){return '<div class="lnd-threat">'+t+'</div>';}
    MAP_PANEL_TOP.push(()=>[1,2].map(t=>lndThreatCard(t)).join(''));
    MAP_PANEL_TOP.push(()=>'<section class="mp-tools">tools</section>');
    MAP_LEGEND.push(()=>'<span class="lg">People on a hex: under 50,000</span>');
    function showCard(x){return 'card '+x;}
    MAP_LEGEND.push(x=>showCard(x));
    {const i=MAP_PANEL_TOP.findIndex(f=>/lndThreatCard/.test(String(f)));if(i>=0)MAP_PANEL_TOP[i]=()=>'';}
    {const i=MAP_PANEL_TOP.findIndex(f=>/mp-tools/.test(String(f)));if(i>=0)MAP_PANEL_TOP[i]=()=>'';}
    {const k=MAP_LEGEND.findIndex(f=>String(f).includes('People on a hex: under 50,000'));}
    {const k=MAP_LEGEND.findIndex(g=>/showCard\\(/.test(String(g)));}
    {const k=MAP_LEGEND.findIndex(g=>g.toString().length>3);}
  })();`;
  const mini = minify(script), names = declared(script), L = lookups(script);
  assert.deepEqual(L.map(x => x.kind), ['re', 're', 'str', 're', 'unknown']);
  const why = L.map(x => problem(x, names, mini));
  assert.match(why[0], /"lndThreatCard", a name the game declares/);
  assert.equal(why[1], '');
  assert.equal(why[2], '');
  assert.match(why[3], /finds nothing in the minified game: its pattern \/showCard\\\(\//);
  assert.match(why[4], /cannot check/);
  assert.ok(!/lndThreatCard\(/.test(mini), 'esbuild renames a function inside the game\'s function');
});

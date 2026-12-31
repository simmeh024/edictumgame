import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
const html=gameSource();
const start=html.indexOf('function cxTerrain(ct){'),end=html.indexOf('\nfunction cxItem(',start);
assert.ok(start>=0&&end>start);
const context=vm.createContext({MAP:{T:[2,3,4,2,1,3,2,2]},BIOME:[1,5,6,1,0,2,2,4],isCoastal:c=>c===0||c===2||c===5});
vm.runInContext(html.slice(start,end),context);
const terrain=c=>Array.from(context.cxTerrain({c}));
test('city labels show coast independently of the city hex terrain',()=>{
  assert.deepEqual(terrain(0),['Coastal','Plains']);
  assert.deepEqual(terrain(1),['Hills']);
  assert.deepEqual(terrain(2),['Coastal','Mountain']);
  assert.deepEqual(terrain(3),['Plains']);
  assert.deepEqual(terrain(4),[]);
  assert.deepEqual(terrain(5),['Forest','Coastal']);
  assert.deepEqual(terrain(6),['Forest','Plains']);
  assert.deepEqual(terrain(7),['Desert','Plains']);
  assert.deepEqual(terrain(-1),[]);
  assert.deepEqual(terrain(undefined),[]);
});
test('the labels are readable in city navigation, overview cards and details',()=>{
  const mixed=context.cxTerrainHTML({c:2});
  assert.match(mixed,/>Coastal<\/span>.*>Mountain<\/span>/);
  assert.equal((mixed.match(/<svg/g)||[]).length,1);
  assert.equal((mixed.match(/<g transform/g)||[]).length,2);
  assert.equal((context.cxTerrainHTML({c:1}).match(/<svg/g)||[]).length,1);
  assert.match(html,/function cxItem\([\s\S]*?\$\{cxTerrainHTML\(ct\)\}/);
  assert.match(html,/function cxCardHTML\([\s\S]*?\$\{cxTerrainHTML\(ct\)\}/);
  assert.match(html,/<div class="cx-terrain-title"><h3 class="city-n">\$\{esc\(ct\.nm\)\}<\/h3>\$\{[^}]*scrPlate\([^}]*\}\$\{cxTerrainHTML\(ct\)\}/); // with the name in the nation's script between them, where it has one
});

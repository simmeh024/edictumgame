import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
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
  assert.match(context.cxTerrainHTML({c:2}),/>Coastal<\/span>.*>Mountain<\/span>/);
  assert.match(html,/function cxItem\([\s\S]*?\$\{cxTerrainHTML\(ct\)\}/);
  assert.match(html,/function cxCardHTML\([\s\S]*?\$\{cxTerrainHTML\(ct\)\}/);
  assert.match(html,/<div class="cx-terrain-title"><h3 class="city-n">\$\{esc\(ct\.nm\)\}<\/h3>\$\{cxTerrainHTML\(ct\)\}/);
});

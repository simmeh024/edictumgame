import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { siegeDefence, siegeReady, SIEGE_MS } from '../functions/war-rules.js';
const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const line = name => src.split(/\r?\n/).find(s => s.startsWith(`function ${name}(`));
const ctx = vm.createContext({ SIEGE_MS });
for (const name of ['cxCyberCut', 'cxRaidLoot', 'wrSiegeReady']) vm.runInContext(line(name), ctx);
test('cyber defence softens sabotage only by its stated share', () => {
  assert.deepEqual([0, 1, 2, 3].map(ctx.cxCyberCut), [25, 20, 15, 10]);
});
test('economic defence reduces each raid resource with rounding', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.cxRaidLoot({food:20, goods:10}, 2))), {food:14, goods:7});
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.cxRaidLoot({food:20}, 0))), {food:20});
});
test('sieges snapshot the capital level and client agrees with the referee', () => {
  const nation = { cities: [{c:7, econDef:2}, {c:8, econDef:3}] };
  assert.equal(siegeDefence(nation, 7), 2);
  assert.equal(siegeDefence(nation, 9), 0);
  assert.equal(siegeDefence({cities:[{c:7,econDef:999}]}, 7), 3);
  for (const ed of [undefined, 0, 1, 2, 3, 99]) {
    const siege = {t:123456, ed};
    assert.equal(ctx.wrSiegeReady(siege), siegeReady(siege));
  }
  assert.equal(siegeReady({t:123456,ed:2}), 123456 + SIEGE_MS + 6*3600000);
});

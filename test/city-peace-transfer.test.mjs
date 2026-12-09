// Cities on peacefully transferred land should not remain in the former holder’s Cities list.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const start = src.indexOf('function myCityStates(){');
const end = src.indexOf('\n/* where a city may stand', start);
assert.ok(start >= 0 && end > start);
function view(cities, owners, occupied) {
  const T = { list: [{ id: 'me', me: true }, { id: 'other' }], byId: { me: 0, other: 1 }, owner: owners, occ: occupied };
  const context = vm.createContext({ territory: () => T, cityState: () => ({ all: cities }), myId: () => 'me' });
  vm.runInContext(src.slice(start, end), context);
  return context.myCityStates();
}
test('a peaceful transfer leaves the former holder’s list, while occupied and uncertain cities remain', () => {
  const cities = [
    { id: 'capital', c: 1, fid: 'me', hi: 0, fi: 0, active: true },
    { id: 'peace', c: 2, fid: 'me', hi: 1, fi: 0, active: false },
    { id: 'war', c: 3, fid: 'me', hi: 1, fi: 0, active: true },
    { id: 'unknown', c: 4, fid: 'me', hi: -1, fi: 0, active: false },
    { id: 'held', c: 5, fid: 'other', hi: 0, fi: 1, active: true },
  ];
  const r = view(cities, [-1, 0, 1, 1, -1, 0], [0, 0, 0, 1, 0, 1]);
  assert.deepEqual(Array.from(r.mine, c => c.id), ['capital', 'war', 'unknown']);
  assert.deepEqual(Array.from(r.held, c => c.id), ['held']);
  // A later return to the original holder restores its city.
  cities[1].hi = 0; cities[1].active = true;
  assert.ok(Array.from(view(cities, [-1, 0, 0, 1, -1, 0], [0, 0, 0, 1, 0, 1]).mine).some(c => c.id === 'peace'));
});

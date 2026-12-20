// VIT-G87SU (19 December 2026): a captured city adopted by edict (Fenford, 11.8 million people) went straight under the
// capital in the list of cities, because that list went largest first. Your own cities now go capital first, then in
// the order they became yours, so a city you found, take or adopt joins the bottom and the order stays put as they grow.
// Run with: node --test test/city-order.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const fnSrc = n => { const at = src.indexOf('\nfunction ' + n + '('); assert.ok(at >= 0, n); let i = src.indexOf('{', at), d = 0; for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; } return src.slice(at, i + 1); };
const c = {}; vm.createContext(c); vm.runInContext(fnSrc('cxJoinSorted'), c);
const order = cs => c.cxJoinSorted(cs).map(x => x.nm);
const city = (nm, t, o = {}) => ({ id: nm.toLowerCase().replace(/\W/g, ''), nm, cap: false, rec: t === undefined ? { b: [] } : { t, b: [] }, ...o });

test('the report: an adopted captured city joins the bottom, under the cities founded before it', () => {
  const d = 864e5, cs = [city('Godrock', 0, { cap: true }), city('Port Stone', 5 * d), city('Coral Gate', 9 * d), city('Fenford', 40 * d, { rec: { t: 40 * d, b: [], cq: 'Velmora' } })];
  /* the order cityState gives them in does not matter: Fenford first here, as if it were the largest */
  assert.deepEqual(order([cs[3], cs[1], cs[0], cs[2]]), ['Godrock', 'Port Stone', 'Coral Gate', 'Fenford']);
  /* the city founded after the adoption goes under it */
  assert.deepEqual(order(cs.concat(city('Ashmere', 41 * d))), ['Godrock', 'Port Stone', 'Coral Gate', 'Fenford', 'Ashmere']);
});

test('the capital is first wherever it stands and however late it was founded (a capital that moved)', () => {
  assert.deepEqual(order([city('Old Seat', 1), city('New Seat', 9, { cap: true }), city('Brook', 3)]), ['New Seat', 'Old Seat', 'Brook']);
});

test('records without a time keep their place in the records, after those with one; equal times keep theirs', () => {
  assert.deepEqual(order([city('A', undefined), city('B', 7), city('C', undefined), city('D', 2)]), ['D', 'B', 'A', 'C']);
  assert.deepEqual(order([city('E', 5), city('F', 5), city('G', 5)]), ['E', 'F', 'G']);
  assert.deepEqual(order([city('H', 4, { rec: null }), city('I', 1), city('J', 2, { rec: { t: '2' } })]), ['I', 'H', 'J'], 'no record or a time that is not a number counts as none');
  const cs = [city('K', 3), city('L', 1)];
  assert.deepEqual(order(cs), ['L', 'K']); assert.deepEqual(cs.map(x => x.nm), ['K', 'L'], 'the list given is not changed');
});

test('every list of your own cities uses that order; the captured cities you hold and other nations\' lists go largest first', () => {
  for (const [what, re] of [
    ['the Cities page', /all=cxJoinSorted\(mine\)\.concat\(cpSorted\(held,T\)\),v=S\.cxvNow/],
    ['the list beside a city', /const own=cxJoinSorted\(mine\),cap=cpSorted\(held,T\),all=own\.concat\(cap\);/],
    ['the city before and after ([ and ])', /function cxOrder\(\)\{try\{const \{T,mine,held\}=myCityStates\(\);return cxJoinSorted\(mine\)\.concat\(cpSorted\(held,T\)\);/],
    ['finding a building in any city', /all=cxJoinSorted\(mine\)\.concat\(cpSorted\(held,T\)\);/],
    ['the Upgrades page', /const \{mine\}=myCityStates\(\),own=cxJoinSorted\(mine\),st=stockNow\(n,now\);/],
    ['the nation and visit pages', /function citiesSection\(id,n\)\{[^]*?cs=cpSorted\(CS\.all\.filter\(c=>c\.active&&c\.hi===i\),T\);/],
  ]) assert.match(src, re, what);
  assert.doesNotMatch(src, /cpSorted\(mine,T\)/, 'no list of your own cities goes largest first');
});

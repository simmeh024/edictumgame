// Every hex of your land has a place among all of it (2 January 2027, a player's request): also near a city, under one,
// and where no city could stand. The place goes by all your land within two hexes, a city's too; the older rank, among
// the hexes where a city could stand, goes by what is left for a new city. The page: test/city-sites.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function fn(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  if (at < 0) throw new Error('no function ' + name);
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { if (html[i] === '{') depth++; else if (html[i] === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const line = start => { const at = html.indexOf(start); if (at < 0) throw new Error('missing ' + start); return html.slice(at, html.indexOf('\n', at)); };
const J = x => JSON.parse(JSON.stringify(x));

/* a row of 20 hexes: 0 to 14 are mine, 15 to 17 another nation's, 18 and 19 free; hex 5 is a lake of mine. My capital
   stands on 7 and works the land two hexes each way. Nothing is coastal unless a test says so */
function world(food = {}) {
  const N = 20, nbr = new Int32Array(N * 6).fill(-1), T = new Uint8Array(N).fill(2), Z = () => new Float32Array(N);
  for (let i = 0; i < N; i++) { if (i) nbr[i * 6] = i - 1; if (i < N - 1) nbr[i * 6 + 1] = i + 1; }
  T[5] = 1;
  const res = { food: Z(), timber: Z(), iron: Z(), oil: Z() }; for (const [c, v] of Object.entries(food)) res.food[c] = v;
  const owner = Int16Array.from({ length: N }, (_, i) => i < 15 ? 0 : i < 18 ? 1 : -1);
  const TT = { byId: { me: 0 }, owner, isCap: Uint8Array.from({ length: N }, (_, i) => i === 7 ? 1 : 0), list: [{ id: 'me', me: true, cap: 7 }, { id: 'b' }] };
  const cap = { c: 7, fid: 'me', nm: 'Aurelia', active: true, hi: 0, fi: 0, dist: [6, 7, 8, 9] };
  const CS = { all: [cap], byCell: new Map([[7, cap]]) };
  const ctx = vm.createContext({ MAP: { N, nbr, T }, CELL_RES: res, IRON_DEP: new Uint8Array(N), FS_FISH_FOOD: 5, CITY_MIN_DIST: 4, myId: () => 'me', cityState: () => CS, coast: new Set(),
    hexDist: (a, b) => Math.abs(a - b), fsNear: () => ({ f: [], w: [] }), cityLimitProblem: () => '', esc: s => String(s), terrName: () => 'Lowland', landName: () => 'Testland',
    list: a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0], cap1: s => s[0].toUpperCase() + s.slice(1) });
  vm.runInContext(`function isCoastal(c){return coast.has(c);} ${line('const ordinal=')} ${line('const CITY_DISTRICT=').replace(/CITY_MIN_DIST=4,[\s\S]*/, 'X_=0;')}
    let siteMemo={CS:null};const ringMemo=new Map();
    ${['ringCells', 'citySpotProblem', 'siteNear', 'siteRing', 'siteValue', 'landWorth', 'siteSpots', 'landRanks', 'landBest', 'landRows', 'bestLandBox'].map(fn).join('\n')}
    this.X={siteSpots,landRanks,landBest,landRows,bestLandBox,siteValue,citySpotProblem};`, ctx);
  return { X: ctx.X, T: TT, ctx, res, CS };
}

test('every land hex you hold is ranked, the capital and its neighbours too; lakes and others’ land are not', () => {
  const { X, T } = world({ 7: 10, 12: 4 });
  const L = X.landRanks(T);
  assert.deepEqual(J([...L.list]).sort((a, b) => a - b), [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.equal(L.at.get(5), undefined, 'the lake');
  assert.equal(L.at.get(15), undefined, 'another nation’s');
  assert.ok(!X.siteSpots(T).includes(7) && !X.siteSpots(T).includes(8), 'the older rank leaves them out');
});

test('the best land is the best whether a city works it or not', () => {
  const { X, T } = world({ 7: 10, 12: 4 });
  const L = X.landRanks(T);
  /* hexes within two of 7 reach its ten; 5 is a lake, so 6, 7, 8 and 9 lead, in order of their number */
  assert.deepEqual(J(L.list.slice(0, 4)), [6, 7, 8, 9]);
  /* hex 10 counts hex 12's four, and hex 9 and 10's nothing: behind the capital's land, before the bare hexes */
  assert.ok(L.at.get(10) > 3 && L.at.get(10) < L.at.get(0));
  /* and the site rank still goes by what is left: a city works the ten already */
  assert.equal(X.siteValue(8, T), 0);
});

test('the three best are spread out, with their true places', () => {
  const { X, T } = world({ 7: 10, 12: 4 });
  const b = J(X.landBest(T)), L = X.landRanks(T);
  assert.equal(b.length, 3); assert.equal(b[0][0], L.list[0]); assert.equal(b[0][1], 0);
  for (const [c, k] of b) assert.equal(L.at.get(c), k);
  for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.abs(b[i][0] - b[j][0]) >= 3);
});

test('the card: the place in words, and the deposits', () => {
  const { X, T, ctx, res } = world({ 7: 10 });
  assert.match(X.landRows(6, T), /<dt>Its land ranks<\/dt><dd>The best of all your 14 hexes of land<\/dd>/);
  assert.match(X.landRows(7, T), /<dd>2nd best of all your 14 hexes of land<\/dd>/, 'under the capital');
  assert.doesNotMatch(X.landRows(7, T), /Deposits/);
  res.oil[7] = 1; ctx.IRON_DEP[7] = 1;
  assert.match(X.landRows(7, T), /<dt>Deposits<\/dt><dd>Oil and a large iron deposit<\/dd>/);
  assert.equal(X.landRows(5, T), '', 'a lake has neither');
});

test('the list of your best land says what stands there or keeps a city off it', () => {
  const { X, T } = world({ 7: 10, 12: 4 });
  const h = X.bestLandBox(T);
  assert.match(h, /The best: Lowland on Testland/);
  assert.match(h, /That is too close to Aurelia\. Cities must be at least 4 hexes apart\./);
  assert.match(h, /A city could stand here\./);
  const none = world(); none.T.byId = {}; none.T.owner.fill(-1);
  assert.equal(none.X.bestLandBox(none.T), '', 'a nation with no land yet');
});

test('the coast counts, as it does for a site', () => {
  const { X, T, ctx } = world({ 7: 1 });
  ctx.coast.add(0);
  assert.equal(X.landRanks(T).list[0], 0);
});

test('every card of your own land shows it: a free hex, a city, a discovery', () => {
  const hex = fn('hexPanel');
  assert.equal(hex.split('landRows(cell,T)').length - 1, 2, 'the city’s card and the free hex’s');
  const panel = fn('mapPanel0');
  assert.match(panel, /T\.owner\[sc\]===mi&&MAP\.T\[sc\]>=2\?`<dl class="mp-dl land-dl">\$\{landRows\(sc,T\)\}<\/dl>`/, 'a discovery on your land');
  assert.match(panel, /\$\{bestLandBox\(T\)\}/);
  assert.match(html, /data-uxk="tile"\$\{S\.mapClaim\|\|S\.mapSite!=null\|\|S\.mapSel!=null\|\|S\.mapTarget!=null\?' open':''\}><summary>Tile details/, 'others’ land says what is on the hex without a click more');
});

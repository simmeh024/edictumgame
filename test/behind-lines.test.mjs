// Land behind another nation's lines is never claimed for the player (VIT-IWUVO): the game's own picker (autoPlan) on
// small drawn maps. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const line = h => { const m = src.split('\n').find(l => l.startsWith(h)); assert.ok(m, h); return m; };
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const CODE = [line('const STEP='), line('function hexDist('),
  cut('let landMemo=', 'function claimableBlocks('), cut('const LINE_SIGHT=', 'function writeClaims('),
  cut('function autoNoneWhy(', '/* convert a nation from'),
  cut('const MP_SEA_CACHE=', 'function mpClaimSequence(')].join('\n');

/* M my land, X and Y two other nations', . free land, ~ sea, o a lake; C my capital, H a city of mine with a harbour,
   K and J a city of X's and of Y's (the first one found is the capital) */
function world(rows, { rule = true } = {}) {
  const ROWS = rows.length, COLS = rows[0].length, N = ROWS * COLS, nbr = new Int32Array(N * 6).fill(-1), T = new Uint8Array(N), lake = new Uint8Array(N);
  const DE = [[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]], DO = [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]];
  const owner = new Int16Array(N).fill(-1), isCap = new Uint8Array(N), at = (r, c) => r * COLS + c, seats = { 0: [], 1: [], 2: [] }, harbours = new Set();
  rows.forEach((row, r) => { assert.equal(row.length, COLS, 'row ' + r); [...row].forEach((ch, c) => {
    const i = at(r, c); (r & 1 ? DO : DE).forEach(([x, y], d) => { if (c + x >= 0 && c + x < COLS && r + y >= 0 && r + y < ROWS) nbr[i * 6 + d] = at(r + y, c + x); });
    T[i] = ch === '~' ? 0 : ch === 'o' ? 1 : 2; if (ch === 'o') lake[i] = 1;
    const o = 'MCH'.includes(ch) ? 0 : 'XK'.includes(ch) ? 1 : 'YJ'.includes(ch) ? 2 : -1; owner[i] = o;
    if ('CHKJ'.includes(ch)) seats[o].push(i); if (ch === 'H') harbours.add(i); }); });
  const list = ['me', 'x', 'y'].map((id, o) => ({ id, me: !o, npc: false, cap: seats[o][0] ?? -1, n: { policies: {}, cities: seats[o].map(c => ({ id: 'c' + c, c, b: harbours.has(c) ? [{ k: 'harbour', d: 1 }] : [] })) } }));
  for (const x of list) if (x.cap >= 0) isCap[x.cap] = 1;
  const W = { byId: { me: 0, x: 1, y: 2 }, list, owner, isCap, occ: new Uint8Array(N) }, sea = i => { for (let d = 0; d < 6; d++) { const v = nbr[i * 6 + d]; if (v >= 0 && T[v] === 0) return true; } return false; };
  const ctx = vm.createContext({ MAP: { N, COLS, ROWS, nbr, T }, S: { nation: list[0].n }, RECL: { sig: 'a' }, MP_SEA_REACH: 14, BLOCKS: { of: new Int32Array(N) }, myId: () => 'me', pol: n => n.policies || {},
    isLake: c => lake[c] === 1, freeCell: (t, c) => (T[c] >= 2 || lake[c] === 1) && t.owner[c] === -1, cityList: n => n.cities, npcCities: () => [], isCoastal: sea, cityLabel: () => 'City', mpCell: c => Number.isInteger(c) && c >= 0 && c < N });
  vm.runInContext(CODE + '\nthis.autoPlan=autoPlan;this.claimFrontier=claimFrontier;this.landSides=landSides;this.autoNoneWhy=autoNoneWhy;' + (rule ? '' : 'behindLines=()=>false;'), ctx);
  return { ctx, W, at, name: L => [...L].map(i => `${Math.floor(i / COLS)},${i % COLS}`).sort() };
}
/* the claims one at a time, as credits come in over days: each is on the map before the next is chosen */
function oneByOne(w, k) { const out = []; for (let i = 0; i < k; i++) { const T = { ...w.W, owner: w.W.owner.slice() }; w.W = T; const [c] = w.ctx.autoPlan(T, 1); if (c === undefined) break; T.owner[c] = 0; out.push(c); } return out; }

/* a neighbour's border with one gap in it, and a free pocket behind */
const POCKET = [
  'MMMMMXXXXXXXXXX',
  'MMMMMXXXXXXXXXX',
  'MMMMMXX....XXXX',
  'MMCMM......XXKX',
  'MMMMMXX....XXXX',
  'MMMMMXXXXXXXXXX',
  'MMMMMXXXXXXXXXX'];
test('a free pocket behind a gap in a neighbour’s border is left alone, in one go and a credit at a time', () => {
  const all = world(POCKET, { rule: false }); assert.equal(all.ctx.autoPlan(all.W, 99).length, 14, 'as it was: the whole pocket');
  for (const pick of [w => w.ctx.autoPlan(w.W, 99), w => oneByOne(w, 99)]) {
    const w = world(POCKET); assert.deepEqual(w.name(pick(w)), []);
  }
});
/* the same with a gap three hexes wide, the pocket close to the neighbour's city */
const WIDE = [
  'MMMMMXXXXXXXXXXX',
  'MMMMMXX......XXX',
  'MMMMM........XXX',
  'CMMMM........XKX',
  'MMMMM........XXX',
  'MMMMMXX......XXX',
  'MMMMMXXXXXXXXXXX'];
test('through a wide gap the player’s own end of it is taken, never the part by the neighbour’s city', () => {
  const all = world(WIDE, { rule: false }), free = WIDE.join('').split('.').length - 1; assert.equal(oneByOne(all, 99).length, free, 'as it was: the whole pocket');
  const w = world(WIDE), cells = oneByOne(w, 99);
  assert.ok(cells.length > 0 && cells.every(c => c % 16 < 9), w.name(cells).join(' '));
});

/* a bay: my harbour on the east side, the neighbour on the west with free land on its shore and inside its border */
const BAY = [
  'XXXXXX~~~~~~MMMMM',
  'XXX...~~~~~~MMMMM',
  'XKX...~~~~~~HMMCM',
  'XXX...~~~~~~MMMMM',
  'XXXXXX~~~~~~MMMMM'];
test('a neighbour’s shore that only a harbour reaches is not claimed for the player, and still can be by hand', () => {
  const was = world(BAY, { rule: false }); assert.equal(was.ctx.autoPlan(was.W, 99).length, 9, 'as it was: the whole shore');
  const w = world(BAY); assert.equal(w.ctx.autoPlan(w.W, 99).length, 0);
  assert.ok(w.ctx.claimFrontier(w.W).size > 0, 'the land office still offers it');
  assert.match(w.ctx.autoNoneWhy(w.W), /behind another nation’s lines/);
});
test('nor is more of that shore once the player holds a hex there', () => {
  const w = world(BAY); w.W.owner[w.at(2, 5)] = 0; assert.deepEqual(w.name(oneByOne(w, 9)), []);
});
test('a shore nobody stands on is claimed across the water as before', () => {
  const w = world(BAY.map(r => r.replace(/[XK]/g, '.'))); w.W.list[1].cap = -1; w.W.list[1].n.cities = [];
  assert.equal(w.ctx.autoPlan(w.W, 12).length, 12);
});

test('a small nation wrapped round by a larger one still grows on its own doorstep', () => {
  const rows = ['XXXXXXXXXXXXXXX', 'XKXXXXXXXXXXXKX', 'XXXX.......XXXX', 'XXX..MMMM..XXXX', 'XXX..MMCMM..XXX', 'XXX..MMMM..XXXX', 'XXXX.......XXXX', 'XKXXXXXXXXXXXKX', 'XXXXXXXXXXXXXXX'];
  const w = world(rows), free = rows.join('').split('.').length - 1, got = oneByOne(w, 99);
  assert.ok(got.length >= free * 0.8, `${got.length} of ${free}`);
});

test('an open front between two nations is contested as before, whoever’s city is nearer', () => {
  const rows = Array.from({ length: 9 }, (_, r) => (r === 4 ? 'MCMM....XKXXXX' : 'MMMM....XXXXXX'));
  const a = world(rows), b = world(rows, { rule: false }), A = oneByOne(a, 99), B = oneByOne(b, 99);
  assert.equal(B.length, 36); assert.ok(A.length >= 34, 'nearly all of it: ' + A.length);
});

test('two nations that share the land round a hex do not add up to one line', () => {
  const rows = ['XXXXXXXX', 'XXKXXXXX', 'XXX..YYY', 'MMM..YYY', 'MMMM.YJY', 'MCMMYYYY'];
  const w = world(rows), s = w.ctx.landSides(w.W, w.at(3, 3)); assert.ok(s.mine >= 2 && [...s.by.values()].every(k => k <= s.mine), JSON.stringify([s.mine, [...s.by]]));
  assert.ok(w.name(w.ctx.autoPlan(w.W, 9)).includes('3,3'));
});

test('a side open to the sea counts for nobody, and a lake is looked across', () => {
  const w = world(['~~~~~~', 'MC.oXK', '~~~~~~']), s = w.ctx.landSides(w.W, w.at(1, 2));
  assert.equal(JSON.stringify([s.mine, [...s.by]]), '[1,[[1,1]]]');
});

test('a captured city counts for the nation that holds it', () => {
  const w = world(POCKET), c = w.at(3, 13); w.W.list[1].cap = w.at(0, 14); w.W.owner[c] = 0;
  const seats = vm.runInContext('landSeats', w.ctx)(w.W); assert.ok(seats.get(0).includes(c)); assert.ok(!seats.get(1).includes(c));
});

test('nothing in reach at all is said in other words', () => {
  const w = world(['MMXX', 'MCXK', 'MMXX']); assert.equal(w.ctx.autoPlan(w.W, 5).length, 0);
  assert.match(w.ctx.autoNoneWhy(w.W), /^There is no free land within reach/);
});

// A city works three hexes from two million people, by the people the page shows (VIT-V8A95, 2 January 2027). The map
// panel showed a city's people with those still arriving and those it kept when it changed hands (cpPop, people of the
// place), but its reach went by its natural share of the nation alone: "2-hex reach · 2.4 million residents". Both are
// worked out here by the game's own code, cut from its source, on a flat map. Run with: npm run test:fx
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource(), NOW = 1800000000000 - (1800000000000 % 60000), DAY = 864e5;
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const W = 30, HT = 30, N = W * HT, at = (q, r) => r * W + q;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];

/* the game's own code: the cities, their people, their reach and the panel (compiled once) */
const CODE = new vm.Script([
  cut('const ringMemo=', 'function cityList('), cut('const GROW_LIM=', '/* the military buildings that have moved to a base'), 'const CT_MOVED={of:()=>null,add:null};', 'let cityMemo={T:null,k:"",v:null};',
  cut('function cityState(T){', 'function cityDefMult('), cut('/* a city population, in millions, in words', '/* a nation\'s capital, for the skylines'),
  cut('const MP_CITY_GROW=', 'function mpDraft('), 'mpNetworkBonuses=()=>{};', cut('/* where a city\'s third ring goes', 'MAP_PANEL.push(ctx=>{if(ctx.cell==null)'),
  cut('const PP_AT=', '/* a city taken with its people'), cut('function ppRampLeft(', '\n'), cut('function ppUrbanAt(', 'cpCapPop=(f=>'),
].join('\n'));

/* a nation of `people` million with a capital and cities `gap` hexes apart on land all its own */
function game(people, { rec = {}, gap = 7, mode = 'world' } = {}) {
  const nbr = new Int32Array(N * 6).fill(-1);
  for (let r = 0; r < HT; r++) for (let q = 0; q < W; q++) DIRS.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < HT) nbr[at(q, r) * 6 + d] = at(x, y); });
  const cells = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cells.push(at(6 + i * gap, 6 + j * gap));
  const n = { s: { wealth: 50, sci: 50 }, policies: {}, cities: cells.map((c, i) => ({ id: i ? 'c' + i : 'cap', c, nm: 'City ' + i, t: NOW - 90 * DAY, b: [] })), ...rec };
  const T = { byId: { me: 0 }, list: [{ id: 'me', me: true, n, pop: people, cap: cells[0] }], owner: new Int16Array(N).fill(0), occ: new Uint8Array(N) };
  let k = 0;
  const flat = v => new Float64Array(N).fill(v), nothing = () => {};
  const ctx = vm.createContext({
    DAY, YEAR_MS: 2 * DAY, CITY_DISTRICT: 2, MAP: { N, nbr, T: new Uint8Array(N).fill(2), comp: new Int32Array(N) }, S: { mode, nation: n }, REG: { id: 'meridian' }, REG_BY_ID: { meridian: {} }, RECL: { sig: '' },
    CELL_RES: { food: flat(2), timber: flat(1), iron: flat(0.5), oil: flat(0) }, RES: ['food', 'timber', 'iron', 'oil', 'goods'], BUILDINGS: {}, NORM_HOOKS: [], performance: { now: () => (k += 100) },
    Date: class extends Date { static now() { return NOW; } },
    pol: x => (x && x.policies) || {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), num0: v => typeof v === 'number' && isFinite(v) ? v : 0, hash: () => 1, isCoastal: () => false, esc: String, fmt0: String, myId: () => 'me',
    cityList: x => x.cities, npcCities: () => [], cityLabel: (x, c) => c.nm, cityEpochKey: () => String(++k), cxUpMap: () => ({}), cxTrMap: () => ({}), elMap: () => ({}), cxMoodOn: nothing, nbCity: nothing, cxCityAgg: nothing, elCityAdd: () => 0,
    WR: { docs: new Map(), rev: 0 }, FC: { rev: 0 }, regMs: ms => ms, SIEGE_MS: 2 * DAY, wrSiegeEnd: s => s.t + 9 * DAY, ppNpcDelta: () => 0, ppIncoming: () => 0, PP_RAW: 0, territory: () => T, cpCapPop: nothing,
  });
  CODE.runInContext(ctx);
  const cs = () => vm.runInContext('cityState(territory())', ctx).all;
  return { ctx, T, n, cells, cs, people: ct => ctx.cpPop(ct, T), panel: ct => ctx.mpInfluenceHTML(ct, T).replace(/<[^>]+>/g, '') };
}
const arriving = p => ({ ppr: [{ p, t: NOW, u: NOW + 3 * DAY, k: 'q' }] });

test('a city shown past two million works three hexes while its new people are still arriving', () => {
  const plain = game(20), before = plain.cs();
  assert.ok(before.slice(1).every(ct => plain.people(ct) < 2 && ct.radius === 2), 'two hexes under two million');
  const g = game(20, { rec: arriving(12) }), after = g.cs();
  assert.ok(after.slice(1).every(ct => g.people(ct) > 2), 'shown past two million: ' + after.map(ct => g.people(ct).toFixed(2)));
  for (const ct of after) {
    assert.equal(ct.radius, 3, `${ct.nm}, ${g.people(ct)} million`);
    assert.equal(ct.dist.length, 37, 'and really works the third ring');
    assert.match(g.panel(ct), /3-hex reach/);assert.doesNotMatch(g.panel(ct), /At two million city residents/);
  }
});

test('a city taken with its people works three hexes, whatever its natural share', () => {
  const probe = game(20), c = probe.cells[4], g = game(20, { rec: { ppa: { [c]: [2.6, NOW, 20] } } });
  const ct = g.cs().find(x => x.c === c);
  assert.ok(ct.population < 2, 'its share alone is under two million');
  assert.ok(g.people(ct) >= 2, 'but ' + g.people(ct) + ' million live there');
  assert.equal(ct.radius, 3);
});

test('the reach and the people shown agree for every city, over many sizes and arrivals', () => {
  let grown = 0;
  for (let people = 2; people <= 60; people += 2) for (const more of [0, 1, 4, 15]) {
    const g = game(people, { rec: more ? arriving(more) : {} });
    for (const ct of g.cs()) {
      const p = g.people(ct);
      assert.equal(ct.radius, p >= 2 ? 3 : 2, `${ct.nm}: ${p} million of ${people} + ${more}`);
      if (p >= 2 && ct.population < 2) grown++;
    }
  }
  assert.ok(grown > 20, `${grown} cities the old rule kept at two hexes`);
});

test('no city loses its third ring: a sack or a siege that empties it takes no land away', () => {
  const probe = game(40), c = probe.cells[4], siege = game(12);
  assert.ok(probe.cs().every(ct => ct.radius === 3));
  const g = game(40, { rec: { ppa: { [c]: [0.4, NOW, 40] } } }), ct = g.cs().find(x => x.c === c);
  assert.ok(g.people(ct) < 2);assert.equal(ct.radius, 3);
  const cap = siege.cs()[0], full = siege.people(cap);
  siege.ctx.WR.docs.set('w', { st: 'on', d: 'me', t: NOW - 3 * DAY });siege.ctx.WR.rev++;
  const held = siege.cs()[0];
  assert.ok(siege.people(held) < full, 'people fled the siege');assert.equal(held.radius, cap.radius);
});

test('people still arriving raise the reach, not what the cities eat or the share they are given', () => {
  const a = game(20).cs(), b = game(20, { rec: arriving(12) }).cs();
  a.forEach((ct, i) => assert.equal(ct.population, b[i].population));
});

test('each hex is still worked once, and the panel says where a third ring goes', () => {
  const g = game(200, { gap: 4 }), all = g.cs(), seen = all.flatMap(ct => ct.dist);
  assert.equal(new Set(seen).size, seen.length);
  const mid = all[4], r = g.ctx.mpThirdRing(mid, g.T);
  assert.equal(r.n, 18);assert.equal(r.own + r.near + r.off, 18);assert.equal(r.off, 0);assert.ok(r.near > 0);
  assert.equal(r.own, mid.dist.length - mid.popDist.length, 'what it works past its first two rings');
  assert.match(g.panel(mid), new RegExp(`Of the 18 hexes in its third ring it works ${r.own || 'none'}; ${r.near} ${r.near === 1 ? 'is' : 'are'} worked by a neighbouring city\\.`));
  /* a lone city with its whole ring, and one by another nation's border */
  const wide = game(200), c = wide.cs()[4];
  assert.match(wide.panel(c), /Of the 18 hexes in its third ring it works all\./);
  const edge = wide.ctx.ringCells(c.c, 3).filter(([, d]) => d === 3).slice(0, 2).map(x => x[0]);edge.forEach(x => { wide.T.owner[x] = -1; });
  assert.match(wide.panel(wide.cs()[4]), /it works 16; 2 are sea or land outside your borders\./);
});

// The region's ventures, part 1 (17 December 2026; docs/region-ventures.md): open joint ventures join nations into the
// region's network. A city linked to its capital gains mood for the foreign capitals its nation reaches (Linked abroad),
// deals with a nation on the same network flow 2% more, a city where three or five open ventures end is a crossroads, a
// city gains at most +30% from ventures, and the region page, the Almanac, the newspaper, the map and two honours show it.
// These checks run the game's own functions on a small map of four player nations and a computer nation.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function block(name) {
  const at = html.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return html.slice(at + 1, i + 1);
}
const line = name => { const m = html.match(new RegExp('\\nconst ' + name + '=[^\\n]+')); assert.ok(m, name + ' is found'); return m[0]; };
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')');
}

/* the map: 40 by 7 hexes, four player nations in bands from west to east, a computer nation in the south-east corner */
const W = 40, H = 7, N = W * H, DAY = 864e5, NOW = Date.UTC(2026, 11, 17, 12);
const cell = (q, r) => r * W + q;
function world() {
  const nbr = new Int32Array(N * 6).fill(-1), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) dirs.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < H) nbr[(r * W + q) * 6 + d] = y * W + x; });
  const owner = new Int16Array(N).fill(-1), cx = new Float64Array(N), cy = new Float64Array(N);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const c = cell(q, r); cx[c] = q * 17.3 + (r % 2) * 8.66; cy[c] = r * 15; owner[c] = q < 10 ? 0 : q < 20 ? 1 : q < 30 ? 2 : r < 5 ? 3 : 4; }
  const city = { a: cell(5, 3), b: cell(15, 3), c: cell(25, 3), d: cell(35, 2), e: cell(35, 6) };
  const names = { a: 'Avel', b: 'Bel', c: 'Corr', d: 'Dun', e: 'Ember' };
  const list = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, npc: id === 'e', cap: city[id], n: { name: names[id], capital: names[id] + ' City', cities: id === 'e' ? undefined : [{ id: 'cap', c: city[id] }] } }));
  const T = { owner, byId: { a: 0, b: 1, c: 2, d: 3, e: 4 }, list };
  return { T, MAP: { N, nbr, cx, cy, T: new Uint8Array(N).fill(2) }, city, names };
}
/* a route along a row, then up or down a column to its end */
const route = (from, to) => { const P = [from]; let q = from % W, r = (from - q) / W; const tq = to % W, tr = (to - tq) / W;
  while (q !== tq) { q += Math.sign(tq - q); P.push(cell(q, r)); } while (r !== tr) { r += Math.sign(tr - r); P.push(cell(q, r)); } return P; };
let seq = 0;
const venture = (k, a, b, ca, cb, o = {}) => ({ id: 'v' + (++seq), k, p: [a, b], a, b, ca, cb, path: route(ca, cb), st: 'active', t: NOW - 9 * DAY, at: NOW - 9 * DAY, d: NOW - 8 * DAY, end: 0, f: {}, ...o });

function load() {
  const { T, MAP, city, names } = world();
  const JV = { docs: new Map(), rev: 0, ready: true };
  const cities = () => T.list.map((x, hi) => ({ id: 'cap', c: city[x.id], nm: x.n.capital, fid: x.id, hi, active: true, npc: !!x.npc, dist: [], buildOutput: { food: 100, timber: 100, iron: 100, oil: 0, goods: 100 } }));
  const ctx = vm.createContext({
    JV, JV_RULES: constOf('JV_RULES'), REG: { id: 'meridian', name: 'Meridian Reach', the: 'the Meridian Reach' }, MAP, MAP_COLS: W, HEX_W: 17.3, HEX_R: 10, DAY,
    docOf: () => null, npcFell: () => false, atWar: () => false, cityList: n => n.cities || [], npcCities: id => id === 'e' ? [{ id: 'cap', c: city.e }] : [],
    cityState: () => ({ all: cities() }), territory: () => T, RES: ['food', 'timber', 'iron', 'oil', 'goods'], CELL_RES: {}, RES_POL: {},
    nameOf: id => names[id] || id, cap1: s => s.charAt(0).toUpperCase() + s.slice(1), list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1],
    esc: s => String(s), fmtDate: t => new Date(t).toISOString().slice(0, 10), jvName: V => `the ${names[V.a]}–${names[V.b]} ${V.k === 'rail' ? 'railway' : V.k}`,
    S: { nation: null }, OBS: false, mpNets: () => ({ linked: c => c === cell(8, 3) }), clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  });
  vm.runInContext([line('JV_NET').replace(',JV_NET_MEMO=new WeakMap();', ';') + '\nconst JV_NET_MEMO=new WeakMap();',
    ...['jvLive', 'jvVoid', 'jvIsLine', 'jvMembers', 'jvStops', 'jvNowLine', 'jvLevel', 'jvWays', 'jvWar', 'jvAdj', 'jvWhole', 'jvState', 'jvCityAt', 'jvOpenAt', 'jvNet', 'jvCross', 'jvEndsAt', 'jvFlow', 'jvCityFx',
      'rgvMoodLines', 'rgvCityLine', 'rgvPath', 'rgvDealLine', 'rgvMapSVG', 'rgvJoin', 'rgvGrows', 'rgvHubs', 'rgvCard', 'rgvMarks', 'rgvMarkText'].map(block),
    line('numWord'), line('RGV_SVG'), line('RGV_MARKS'), line('RGV_MARK_W'), 'this.JV_NET=JV_NET;'].join('\n'), ctx);
  const put = (...L) => { for (const V of L) JV.docs.set(V.id, V); JV.rev++; return L; };
  return { ctx, T, JV, city, put, cities };
}

test('the owner’s numbers: +1 mood a foreign capital up to +4, deals 2% more, crossroads at 3 and 5, +30% at most', () => {
  const { ctx } = load();
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.JV_NET)), { abroad: 4, flow: 0.02, cross: [[5, 0.12, 3, 'Grand Crossroads'], [3, 0.06, 2, 'Crossroads']], cityMax: 0.3, marks: [25, 50, 75, 100], one: 6 });
  assert.equal(ctx.jvCross(2), null);
  assert.equal(ctx.jvCross(3)[3], 'Crossroads');
  assert.equal(ctx.jvCross(4)[3], 'Crossroads');
  assert.equal(ctx.jvCross(5)[3], 'Grand Crossroads');
  assert.equal(ctx.jvCross(7)[3], 'Grand Crossroads');
});

test('open ventures join nations into networks; the largest counts player nations, two at the least', () => {
  const { ctx, T, city, put } = load(), now = NOW;
  assert.equal(ctx.jvNet(T, now).pct, 0, 'no ventures, no network');
  const [ab, bc] = put(venture('road', 'a', 'b', city.a, city.b), venture('rail', 'b', 'c', city.b, city.c));
  put(venture('road', 'd', 'e', city.d, city.e));
  const net = ctx.jvNet(T, now);
  assert.equal(net.players, 4, 'the computer nation is no player');
  assert.equal(net.on, 3); assert.equal(net.pct, 75); assert.equal(net.whole, false);
  assert.deepEqual([...net.big.ids], ['a', 'b', 'c']);
  assert.ok(net.same('a', 'c') && !net.same('a', 'd') && !net.same('a', 'a'));
  assert.equal(net.reach('a'), 2); assert.equal(net.reach('d'), 1, 'a computer nation’s capital is a foreign capital too');
  assert.ok(net.onBig('c') && !net.onBig('d'));
  /* a venture still being built, at war, ending past its notice, or with its end city lost does not join */
  const t = venture('road', 'c', 'd', city.c, city.d, { d: now + DAY });
  put(t);
  assert.equal(ctx.jvNet(T, now).on, 3, 'being built');
  t.d = now - DAY; ctx.JV.rev++;
  assert.equal(ctx.jvNet(T, now).on, 4, 'built: every player nation on one network');
  assert.equal(ctx.jvNet(T, now).whole, true);
  ctx.atWar = (a, b) => a === 'c' && b === 'd'; ctx.JV.rev++;
  assert.equal(ctx.jvNet(T, now).on, 3, 'closed while the two are at war');
  ctx.atWar = () => false; T.list[3].n.cities = []; ctx.JV.rev++;
  assert.equal(ctx.jvNet(T, now).on, 3, 'a road with no city of its own at an end');
  T.list[3].n.cities = [{ id: 'cap', c: city.d }]; t.st = 'ending'; t.end = now - 1; ctx.JV.rev++;
  assert.equal(ctx.jvNet(T, now).on, 3, 'ended');
  assert.ok(ab && bc);
});

test('a deal with a nation on the network flows 2% more, unless a venture of their own does better', () => {
  const { ctx, T, city, put } = load();
  put(venture('road', 'a', 'b', city.a, city.b), venture('rail', 'b', 'c', city.b, city.c));
  assert.ok(Math.abs(ctx.jvFlow('a', 'b', T) - 1.05) < 1e-9, 'their own road');
  assert.ok(Math.abs(ctx.jvFlow('a', 'c', T) - 1.02) < 1e-9, 'through Bel');
  assert.equal(ctx.jvFlow('a', 'd', T), 1, 'not on the network');
  assert.equal(ctx.rgvDealLine('a', 'b', NOW), 'The Avel–Bel road: flows 5% more');
  assert.equal(ctx.rgvDealLine('a', 'c', NOW), 'Linked through Bel by joint ventures: flows 2% more');
  assert.equal(ctx.rgvDealLine('a', 'd', NOW), '');
});

test('a crossroads works more goods, and a city gains at most +30% from ventures', () => {
  const { ctx, T, city, put, cities } = load(), now = NOW;
  const run = () => { const all = cities(), agg = T.list.map(() => ({ add: { food: 0, timber: 0, iron: 0, oil: 0, goods: 0 } })); ctx.jvCityFx(T, all, agg, now); return { all, agg }; };
  /* a road and a railway to Avel, a road to Corr: three end at Bel */
  put(venture('road', 'a', 'b', city.a, city.b), venture('rail', 'a', 'b', city.a, city.b), venture('road', 'b', 'c', city.b, city.c));
  let { all, agg } = run();
  const bel = all.find(c => c.fid === 'b');
  assert.equal(bel.jvn, 3); assert.equal(bel.jvx[3], 'Crossroads');
  assert.ok(Math.abs(bel.jv - 0.16) < 1e-9, 'the three shares'); assert.ok(Math.abs(bel.jvg - 0.22) < 1e-9, 'and the crossroads’ goods');
  assert.ok(Math.abs(agg[1].add.food - 16) < 1e-6 && Math.abs(agg[1].add.goods - 22) < 1e-6, JSON.stringify(agg[1].add));
  assert.equal(bel.jvcap, undefined);
  const avel = all.find(c => c.fid === 'a');
  assert.equal(avel.jvx, undefined, 'two end at Avel'); assert.ok(Math.abs(avel.jv - 0.12) < 1e-9);
  assert.match(ctx.rgvCityLine(bel).replace(/<[^>]+>/g, ''), /^Crossroads: 3 joint ventures end here, adding 16% to its output and 22% to its goods\. Two more would make it a Grand Crossroads\.$/);
  assert.match(ctx.rgvCityLine(avel).replace(/<[^>]+>/g, ''), /^2 joint ventures end here, adding 12% to its output\. One more would make it a crossroads\.$/);
  /* three sea tunnels' shares are 36%: the limit holds them at 30%, the crossroads' goods too */
  ctx.JV.docs.clear();
  put(venture('tunnel', 'a', 'b', city.a, city.b), venture('tunnel', 'a', 'b', city.a, city.b), venture('tunnel', 'a', 'b', city.a, city.b));
  ({ all, agg } = run());
  const b2 = all.find(c => c.fid === 'b');
  assert.ok(Math.abs(b2.jv - 0.3) < 1e-9 && b2.jvg === undefined && b2.jvcap === 1, JSON.stringify(b2));
  assert.ok(Math.abs(agg[1].add.food - 30) < 1e-6 && Math.abs(agg[1].add.goods - (30 + 3 * 20)) < 1e-6, 'tolls come on top: ' + JSON.stringify(agg[1].add));
  assert.match(ctx.rgvCityLine(b2), /That is the most a city gains from joint ventures: \+30%\./);
  /* a computer nation's city gains nothing */
  ctx.JV.docs.clear();
  put(venture('road', 'd', 'e', city.d, city.e), venture('rail', 'd', 'e', city.d, city.e), venture('road', 'd', 'e', city.d, city.e));
  ({ all } = run());
  assert.equal(all.find(c => c.fid === 'e').jvn, undefined);
  assert.equal(all.find(c => c.fid === 'd').jvx[3], 'Crossroads');
});

test('city mood: Linked abroad for a city linked to its capital, and a crossroads’ mood', () => {
  const { ctx, T, city, put } = load(), now = NOW;
  put(venture('road', 'a', 'b', city.a, city.b), venture('rail', 'b', 'c', city.b, city.c), venture('road', 'c', 'd', city.c, city.d), venture('road', 'd', 'e', city.d, city.e));
  const ct = c => ({ c, tT: T, npc: false });
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMoodLines(ct(city.a), now))), [[4, 'Linked abroad: 4 foreign capitals, through joint ventures']], 'four reached, the most it gives');
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMoodLines(ct(cell(8, 3)), now))), [[4, 'Linked abroad: 4 foreign capitals, through joint ventures']], 'a city its routes link to the capital');
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMoodLines(ct(cell(2, 0)), now))), [], 'a city its routes do not link');
  ctx.JV.docs.clear(); put(venture('road', 'a', 'b', city.a, city.b));
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMoodLines(ct(city.a), now))), [[1, 'Linked abroad: 1 foreign capital, through joint ventures']]);
  put(venture('rail', 'a', 'b', city.a, city.b), venture('road', 'b', 'c', city.b, city.c));
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMoodLines(ct(city.b), now))), [[2, 'Linked abroad: 2 foreign capitals, through joint ventures'], [2, 'Crossroads: 3 joint ventures end here']]);
  /* the lines follow the capital's own routes, and the mood is added up again from its parts */
  assert.match(html, /cxMood=\(f=>function\(ct,now\)\{\n  const m=f\.apply\(this,arguments\);let L=\[\];try\{L=rgvMoodLines\(ct,now\|\|Date\.now\(\)\);\}catch\(e\)\{L=\[\];\}/);
  assert.match(html, /m\.parts\.findIndex\(p=>typeof p\[1\]==='string'&&\/\^Linked to \/\.test\(p\[1\]\)\)/);
  /* city mood is worked out inside cityState: these read the ventures without it */
  assert.doesNotMatch(block('jvOpenAt') + block('jvNet') + block('jvEndsAt') + block('jvCityAt') + block('rgvMoodLines'), /cityState/);
});

test('the region’s marks come from the ventures’ dates, and the Almanac and the region page tell them', () => {
  const { ctx, T, city, put } = load(), now = NOW;
  const t1 = now - 20 * DAY, t2 = now - 10 * DAY, t3 = now - 5 * DAY, t4 = now - 2 * DAY;
  put(venture('road', 'a', 'b', city.a, city.b, { d: t1, st: 'ending', end: t4 }), venture('rail', 'b', 'c', city.b, city.c, { d: t2 }), venture('road', 'c', 'd', city.c, city.d, { d: t3 }));
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.rgvMarks(T, now))), [[t1, 25, 2, 4], [t1, 50, 2, 4], [t2, 75, 3, 4], [t3, 100, 4, 4]], 'falling back to 75% on the road’s end is no new mark');
  assert.equal(ctx.rgvMarkText(50, 2, 4), 'The Meridian Reach is half connected: 2 of its 4 player nations now lie on one network of joint ventures.');
  assert.equal(ctx.rgvMarkText(100, 4, 4), 'The Meridian Reach is wholly connected: all 4 of its player nations lie on one network of joint ventures.');
  assert.match(html, /ALY_PAST_MORE\.push\(\(n,from,now\)=>\{if\(!JV\.docs\.size\)return \[\];return rgvMarks\(territory\(\),now\)/);
  assert.match(block('alyPast'), /for\(const f of ALY_PAST_MORE\)try\{for\(const x of f\(n,from,now\)\|\|\[\]\)add\(x\[0\],x\[1\],x\[2\]\);\}catch\(e\)\{\}/);
  /* a venture being built that would grow the network */
  ctx.JV.docs.clear();
  put(venture('road', 'a', 'b', city.a, city.b), venture('rail', 'b', 'c', city.b, city.c), venture('road', 'c', 'd', city.c, city.d, { d: now + 6 * 3600e3 }), venture('road', 'd', 'e', city.d, city.e));
  const net = ctx.jvNet(T, now), G = ctx.rgvGrows(T, net, now);
  assert.equal(G.length, 1); assert.equal(G[0].on, 4); assert.equal(G[0].join, true, 'Dun is on a network with Ember already');
  const card = ctx.rgvCard(now);
  assert.match(card, /<b>75%<\/b> <span class="hint">3 of 4 player nations on one network<\/span>/);
  assert.match(card, /When Corr and Dun finish the Corr–Dun road on 2026-12-17, the two networks join: 4 of 4\./);
  assert.match(card, /<li><span>Hubs<\/span><span>Bel, 2 partners<\/span><\/li>/);
  assert.match(card, /<svg class="rgv-svg" viewBox="[-\d]+ [-\d]+ \d+ \d+" role="img"/);
  assert.match(card, /<path class="rgv-m1" d="M/); assert.match(card, /<path class="rgv-mb" d="M/);
  assert.match(html, /ALM_SOURCES\.push\(\(n,now\)=>\{\n  if\(!n\|\|n\.npc\|\|!JV\.docs\.size\)return \[\];const T=territory\(\),N=jvNet\(T,now\)/);
  assert.match(html, /rgnOverview=\(f=>function\(\)\{\n  const h=f\.apply\(this,arguments\);\n  try\{const c=rgvCard\(Date\.now\(\)\)/);
});

test('the rest is wired: the Cities page, the deals, the newspaper, the map, the honours and the help', () => {
  assert.match(html, /cxOverview=\(f=>function\(T,all\)\{/);
  assert.match(html, /cxCardHTML=\(f=>function\(r\)\{/);
  assert.match(html, /cxFxLine=\(f=>function\(ct\)\{const h=f\.apply\(this,arguments\);let j='';try\{j=rgvCityLine\(ct\);\}/);
  assert.match(html, /trDealSt=\(f=>function\(d,partner\)\{/);
  assert.match(html, /h:grand\?`\$\{nm\} becomes a grand crossroads`:`All roads lead to \$\{nm\}`/);
  assert.match(html, /MAP_LAYERS\.push\(\{stage:'over',kinds:\['main','visit'\],draw:M=>\{\n  if\(!JV\.docs\.size\|\|!mapOpt\('mp-networks',true\)\)return;const \{g,T,s\}=M;let all=\[\];try\{all=cityState\(T\)\.all;\}/);
  assert.match(html, /achDef\('dip','dip-jvx','s','All Roads Lead Here',[^\n]+x=>aT\(x,'jvx'\),\{mp:1\}\);/);
  assert.match(html, /achDef\('dip','dip-jv1r','g','One Region',[^\n]+x=>aT\(x,'jv1r'\),\{mp:1\}\);/);
  assert.match(html, /if\(!tallyOf\(n,'jv1r'\)&&N\.whole&&N\.players>=JV_NET\.one&&N\.onBig\(me\)\)gbBump\(n,'jv1r',1,now\);/);
  assert.match(html, /HELP_EXT\.push\(\{k:'jv-net',t:'The region’s network of ventures'/);
  assert.match(html, /jvProbe=\(f=>function\(\)\{return Object\.assign\(f\.apply\(this,arguments\),\{JV_NET,jvNet,/);
  /* the city's effects and the deals are the venture part's, beside the rules the cities and the economy call early */
  assert.match(html, /const JV_NET=\{abroad:4,flow:0\.02,cross:\[\[5,0\.12,3,'Grand Crossroads'\],\[3,0\.06,2,'Crossroads'\]\],cityMax:0\.3,marks:\[25,50,75,100\],one:6\},JV_NET_MEMO=new WeakMap\(\);/);
  assert.ok(html.indexOf('const JV_NET=') < html.indexOf('\nfunction jvCityFx('), 'the numbers come before the code that reads them');
  assert.match(block('jvFlow'), /if\(!f\)try\{if\(jvNet\(T,now\)\.same\(a,b\)\)f=JV_NET\.flow;\}catch\(e\)\{\}/);
});

// Joint ventures between two neighbours (functions/ventures.js): the game keeps a copy of their rules (JV_RULES), and works
// out which ventures are in force just as the server does (jvLive, jvWaiting, jvVoid beside the server's). These checks
// keep the copies in step, and hold the costs to the owner's numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as J from '../functions/venture-rules.js';
import { gameSource } from '../game/source.mjs';

const html = gameSource();
function constOf(name) {
  const at = html.indexOf('const ' + name + '=');
  assert.ok(at >= 0, name + ' is found');
  let i = html.indexOf('{', at), depth = 0;
  for (; i < html.length; i++) { const ch = html[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return JSON.parse(JSON.stringify(vm.runInNewContext('(' + html.slice(html.indexOf('{', at), i + 1) + ')')));
}
const fnOf = name => { const m = html.match(new RegExp('\\nfunction ' + name + '\\([^)]*\\)\\{[^\\n]*\\}\\n')); assert.ok(m, name + ' is found'); return m[0]; };

test('the game and the server share the joint ventures’ rules', () => {
  const G = constOf('JV_RULES');
  assert.deepEqual(G.kinds, J.JV_KINDS);
  assert.deepEqual(G.cost, J.JV_COST);
  assert.deepEqual(G.hours, J.JV_HOURS);
  assert.equal(G.max, J.JV_MAX); assert.equal(G.airMax, J.JV_AIR_MAX);
  assert.equal(G.answer, J.JV_ANSWER); assert.equal(G.notice, J.JV_NOTICE); assert.equal(G.keep, J.JV_KEEP); assert.equal(G.old, J.JV_OLD);
  assert.equal(G.npcMin, J.JV_NPC_MIN); assert.equal(G.leaveGw, J.JV_LEAVE_GW); assert.equal(G.path, J.JV_PATH); assert.equal(G.tunnel, J.JV_TUNNEL);
  assert.deepEqual(G.fx, J.JV_FX);
  const K = vm.runInNewContext('(' + html.slice(html.indexOf('{', html.indexOf('const JV_K=')), html.indexOf('};', html.indexOf('const JV_K=')) + 1) + ')');
  assert.deepEqual(Object.keys(K), J.JV_KINDS);
  /* the ids the game makes are the ids the server takes */
  assert.match(html, /const JV_ID=\/\^\[a-z0-9\]\{6,16\}\$\/,JV_DOC=\/\^\[\\w-\]\{1,128\}_\[a-z0-9\]\{6,16\}\$\//);
  assert.equal(String(J.JV_ID), '/^[a-z0-9]{6,16}$/'); assert.equal(String(J.JV_DOC), '/^[\\w-]{1,128}_[a-z0-9]{6,16}$/');
});

test('each side pays the owner’s numbers, and a nation takes part in five at most', () => {
  assert.deepEqual(J.JV_COST, { road: { iron: 120, goods: 20, food: 250 }, rail: { goods: 50, iron: 80, timber: 400 }, bridge: { timber: 120, iron: 60 }, tunnel: { iron: 380, goods: 250, oil: 120, timber: 200 },
    /* a joint air route (28 Dec 2026, docs/air-routes.md): its number is not the owner's yet */
    air: { goods: 200, iron: 120, oil: 100 } });
  /* a sea tunnel with another nation reaches ten hexes under water, and each half costs more than the longest tunnel a
     nation bores alone (six hexes of water: seven steps of MP_TYPES.tunnel) */
  assert.equal(J.JV_TUNNEL, 10);
  const solo = vm.runInNewContext('(' + html.match(/tunnel:(\{n:'Sea tunnel',cost:\{[^}]*\},mins:\d+,bonus:[\d.]+\})/)[1] + ')'), MAXSTEPS = 7;
  assert.match(html, /const MP_TUNNEL=6,/);
  for (const [r, v] of Object.entries(solo.cost)) assert.ok(J.JV_COST.tunnel[r] > v * MAXSTEPS, r + ': a half costs more than a whole tunnel of one’s own');
  assert.equal(J.JV_MAX, 5);
  /* joint air routes have three places of their own */
  assert.equal(J.JV_AIR_MAX, 3); assert.equal(J.jvMaxOf('air'), 3); for (const k of ['road', 'rail', 'bridge', 'tunnel']) assert.equal(J.jvMaxOf(k), 5);
});

test('a venture is in force once accepted and under notice; an offer waits until it lapses; a nation founded again is not bound', () => {
  const now = 1e12;
  assert.equal(J.jvLive({ st: 'offered', x: now + 1 }, now), false);
  assert.equal(J.jvLive({ st: 'active' }, now), true);
  assert.equal(J.jvLive({ st: 'ending', end: now + 1 }, now), true);
  assert.equal(J.jvLive({ st: 'ending', end: now }, now), false);
  assert.equal(J.jvLive({ st: 'declined' }, now), false);
  assert.equal(J.jvWaiting({ st: 'offered', x: now + 1 }, now), true);
  assert.equal(J.jvWaiting({ st: 'offered', x: now }, now), false);
  assert.equal(J.jvHolds({ st: 'offered', x: now + 1 }, now), true);
  assert.equal(J.jvHolds({ st: 'declined' }, now), false);
  const t = { f: { a: 5 } };
  assert.equal(J.jvVoid(t, { a: { founded: 5 } }), false);
  assert.equal(J.jvVoid(t, { a: { founded: 6 } }), true);
  assert.equal(J.jvVoid(t, { a: {} }), false);
});

test('a route is read as written: a bridge is two hexes, a road or railway two to seventeen, each hex once, end to end', () => {
  assert.deepEqual(J.jvRoute('bridge', 4, 5, [4, 5]), [4, 5]);
  assert.equal(J.jvRoute('bridge', 4, 5, [4, 6, 5]), null);
  assert.deepEqual(J.jvRoute('air', 4, 90210, [4, 90210]), [4, 90210], 'an air route is its two ends, however far apart'); assert.equal(J.jvRoute('air', 4, 9, [4, 5, 9]), null);
  assert.deepEqual(J.jvRoute('road', 1, 3, [1, 2, 3]), [1, 2, 3]);
  assert.equal(J.jvRoute('road', 1, 3, [1, 2, 2, 3]), null, 'a hex twice');
  assert.equal(J.jvRoute('road', 1, 3, [2, 3]), null, 'not from its start');
  assert.equal(J.jvRoute('road', 1, 3, [1, 2]), null, 'not to its end');
  assert.equal(J.jvRoute('rail', 0, 17, Array.from({ length: 18 }, (_, i) => i)), null, 'too long');
  assert.deepEqual(J.jvRoute('rail', 0, 16, Array.from({ length: 17 }, (_, i) => i)).length, 17);
  assert.equal(J.jvRoute('canal', 1, 2, [1, 2]), null);
  assert.deepEqual(J.jvRoute('tunnel', 1, 3, [1, 2, 3]), [1, 2, 3], 'one hex of water');
  assert.equal(J.jvRoute('tunnel', 1, 2, [1, 2]), null, 'a tunnel crosses some water');
  assert.equal(J.jvRoute('tunnel', 0, 11, Array.from({ length: 12 }, (_, i) => i)).length, 12, 'ten hexes of water');
  assert.equal(J.jvRoute('tunnel', 0, 12, Array.from({ length: 13 }, (_, i) => i)), null, 'eleven is too far');
  assert.equal(J.jvRoute('road', 1, 1.5, [1, 1.5]), null);
});

test('the game works out the same: in force, waiting, and void', () => {
  const ctx = vm.createContext({ recs: {} });
  ctx.docOf = id => ctx.recs[id] || null;
  vm.runInContext(fnOf('jvLive') + fnOf('jvWaiting') + fnOf('jvVoid') + fnOf('jvIsLine') + fnOf('jvMembers') + fnOf('jvStops') + html.slice(html.indexOf('\nfunction jvNowLine('), html.indexOf('\n}\n', html.indexOf('\nfunction jvNowLine(')) + 3), Object.assign(ctx, { npcFell: id => id === 'npc-gone' }));
  const now = 1e12;
  for (const V of [{ st: 'active' }, { st: 'ending', end: now + 1 }, { st: 'ending', end: now }, { st: 'offered', x: now + 1 }, { st: 'offered', x: now - 1 }, { st: 'declined' }]) {
    assert.equal(ctx.jvLive(V, now), J.jvLive(V, now), JSON.stringify(V));
    assert.equal(ctx.jvWaiting(V, now), J.jvWaiting(V, now), JSON.stringify(V));
  }
  ctx.recs = { a: { founded: 6 } };
  assert.equal(ctx.jvVoid({ f: { a: 5 } }), true);
  assert.equal(ctx.jvVoid({ a: 'a', b: 'npc-gone', f: {} }), true, 'over with a computer nation that fell');
  const line = { m: ['npc-gone', 'b', 'c'], c: [1, 2, 3], path: [1, 2, 3], f: {} }; assert.equal(ctx.jvVoid(line), true); assert.equal(ctx.jvVoid({ ...line, out: { 'npc-gone': 1 } }), false, 'a line goes on once it has left');
  ctx.recs = { a: { founded: 5 } };
  assert.equal(ctx.jvVoid({ f: { a: 5 } }), false);
});

test('the Diplomacy page has a Ventures tab with its own pane, shown by the tab rule', () => {
  assert.match(html, /\['treaties','Treaties'\],\['ventures','Ventures'\]/);
  assert.match(html, /\.dp\[data-tab="ventures"\]>#dp-p-ventures/);
  assert.match(html, /pane\('ventures',safe\(\(\)=>jvTab\(now\)\)\)/);
  /* the trade between two nations flows more with a road or railway between them */
  assert.match(html, /\*jvFlow\(d\.a,d\.b,T\)[^;]*,qa=/);
  /* the venture's payments live in the shared half, where the server reads them */
  const shim = fs.readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
  assert.doesNotMatch(shim, /'jvp'/);
});

test('the server keeps them: civic answers the four requests, deletes them with an account, and Firestore lets every nation read them', () => {
  const civic = fs.readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
  assert.match(civic, /isVentureOp\(d\.op\)\) return venture\(db, who, d\)/);
  for (const f of ['accounts.js', 'admin.js']) assert.match(fs.readFileSync(new URL('../functions/' + f, import.meta.url), 'utf8'), /await jvDrop\(db, /, f);
  assert.match(fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), /match \/ventures\/\{vid\} \{ allow read: if true; \}/);
  const idx = JSON.parse(fs.readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8'));
  assert.ok(idx.fieldOverrides.some(o => o.collectionGroup === 'ventures' && o.fieldPath === 'exp' && o.ttl === true), 'a TTL on ventures.exp');
});

test('a sea tunnel joins a shore of one nation to land of another under at most ten hexes of water; only its ends must stay theirs', () => {
  const W = 30, H = 7, N = W * H, nbr = new Int32Array(N * 6).fill(-1), TT = new Uint8Array(N), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) dirs.forEach(([dq, dr], d) => { const x = q + dq, y = r + dr; if (x >= 0 && x < W && y >= 0 && y < H) nbr[(r * W + q) * 6 + d] = y * W + x; });
  const cell = (q, r) => r * W + q;
  const hexDist = (a, b) => { const aq = a % W, ar = (a - aq) / W, bq = b % W, br = (b - bq) / W, dq = aq - bq, dr = ar - br; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };
  /* our land west of a strait `gap` hexes wide, theirs east of it */
  const lay = gap => { const owner = new Int16Array(N).fill(-1); TT.fill(2);
    for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const c = cell(q, r); if (q < 4) owner[c] = 0; else if (q < 4 + gap) TT[c] = 0; else owner[c] = 1; }
    return { owner, byId: { me: 0, them: 1 }, list: [{ id: 'me', cap: cell(0, 3), n: { name: 'Us' } }, { id: 'them', n: { name: 'Them' } }] }; };
  const ctx = vm.createContext({ MAP: { N, nbr, T: TT, comp: new Int32Array(N).fill(-1), comps: [] }, hexDist, JV_RULES: constOf('JV_RULES'), myId: () => 'me',
    warWith: () => ({ war: false }), jvNeighbours: () => [], cityState: () => ({ all: [] }), resName: r => r, bordersOf: () => [], atWar: () => false,
    list: a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] });
  const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
  vm.runInContext([html.match(/const mpWetBy=[^\n]+/)[0], fnOf('jvAdj'), cut('\nfunction jvIsLine(', '\n/* a member now:'), cut('const JV_SEA=new WeakMap();', '\nfunction jvEntries(n){'), cut('\nfunction jvWhole(', '\n/* offered, lapsed'), cut('\nfunction jvGives(', '\nfunction jvCostHTML(')].join('\n'), ctx);

  const T = lay(10), site = ctx.jvTunnelSite(T, 0, 1);
  assert.ok(site.path, JSON.stringify(site));
  assert.equal(site.path.length, 12, 'ten hexes of water between the two shores');
  assert.equal(T.owner[site.ca], 0); assert.equal(T.owner[site.cb], 1);
  assert.ok(site.path.slice(1, -1).every(c => TT[c] < 2), 'under water the whole way');
  assert.ok(site.path.every((c, i) => !i || ctx.jvAdj(site.path[i - 1], c)), 'a chain of neighbours');
  assert.ok(ctx.jvSeaReach(T, 0).has(1));
  assert.deepEqual([...ctx.jvPartners(T).map(x => x.id)], ['them'], 'a partner across the water, with no shared border');

  const V = { k: 'tunnel', a: 'me', b: 'them', ca: site.ca, cb: site.cb, path: site.path };
  assert.equal(ctx.jvWhole(V, T, []), true, 'no city needed at either end');
  const mid = site.path[5]; TT[mid] = 2; T.owner[mid] = 1;
  assert.equal(ctx.jvWhole(V, T, []), true, 'land raised over it does not cut it');
  TT[mid] = 0; T.owner[mid] = -1; T.owner[site.ca] = 1;
  assert.equal(ctx.jvWhole(V, T, []), false, 'an end that changed hands does');

  const far = lay(11);
  assert.match(ctx.jvTunnelSite(far, 0, 1).why, /within 10 hexes/);
  assert.equal(ctx.jvSeaReach(far, 0).has(1), false);
  assert.equal(ctx.jvPartners(far).length, 0);

  assert.equal(ctx.jvGives('tunnel'), '+20 goods and +8 iron a day for each side in tolls, +12% output in a city at either end, and deals between the two nations flow 8% more');
  assert.equal(ctx.jvGives('bridge'), '+8 goods and +4 timber a day for each side, from the tolls');
  assert.equal(ctx.jvGives('road'), '+4% output in the city at each end, and deals between the two nations flow 5% more');
});

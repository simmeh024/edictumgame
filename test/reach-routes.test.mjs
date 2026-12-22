// Roads, bridges and railways a player builds in the Forbidden Reach (bug report FR-VIT-HWCM, 13 December 2026).
// A tester built roads and a bridge (Khepri > bridge > Calliope); when the first was due to open, every one of them
// went, and the network was back as it had been. Since the region clock (part 0, PR 9b, 10 Dec 2026) a route's builder
// stamps it with its length in the Reach's own time (d: now + regMs(ms), a quarter of real time), but mpRouteShape still
// asked for the full length in real time. Every route built in the Reach since then failed it, so the map never drew
// one, and the first time the record was read again (normalize: a reload, another device's save, the region's
// listener) NORM_HOOKS dropped them all from it, and the next save wrote it so.
//
// Checked with the game's own code, cut from its source: mpRouteShape with the length it asks for (mpBuildMs), the
// record's normaliser for n.infra, and the Reach's clock (regionMs, regMs).
// Run with: node --test test/reach-routes.test.mjs
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const line = re => { const m = src.match(re); assert.ok(m, `the game still has ${re}`); return m[0]; };
const fn = name => { const i = src.indexOf('\nfunction ' + name + '('); assert.ok(i >= 0, `the game still has ${name}`); let j = src.indexOf('{', i), d = 0;
  for (; j < src.length; j++) { const c = src[j]; if (c === '{') d++; else if (c === '}' && --d === 0) break; } return src.slice(i + 1, j + 1); };
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a > 0 && b > a, `the game still has ${from} … ${to}`); return src.slice(a, b); };

const FR = 'forbidden', REAL = 'meridian', MIN = 60000, DAY = 864e5, NOW = Date.UTC(2026, 11, 13, 9);
const J = x => JSON.parse(JSON.stringify(x));
const MINS = { road: 15, rail: 30, sea: 20, bridge: 180, tunnel: 360, canal: 120 };
const COLS = 30, ROWS = 4, at = (r, c) => r * COLS + c;

/* an odd-r map of land, as test/transport-networks.test.mjs lays it out */
function makeMap() {
  const N = COLS * ROWS, T = new Uint8Array(N).fill(3), nbr = new Int32Array(N * 6).fill(-1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = at(r, c), ds = r & 1 ? [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, 0], [1, 1]] : [[0, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
    ds.forEach(([dr, dc], d) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) nbr[i * 6 + d] = at(rr, cc); });
  }
  return { N, T, nbr };
}

/* the game's pieces, in a page of the region `reg` */
function page(reg) {
  const ctx = vm.createContext({ MAP: makeMap(), REG: { id: reg }, REGION_FR: { id: FR }, REG_BY_ID: { [FR]: { id: FR }, [REAL]: { id: REAL } }, NORM_HOOKS: [], DAY });
  vm.runInContext([
    line(/^const MP_CITY_GROW=[^\n]+/m), line(/^const MP_TYPES=[^\n]+/m), line(/^const MP_BRIDGE=[^\n]+/m), line(/^const MP_TUNNEL=[^\n]+/m),
    line(/^const mpCell=[^\n]+/m), line(/^const mpAdjacent=[^\n]+/m), line(/^const MP_CNL=[^\n]+/m),
    fn('mpRouteShape'), fn('mpBuildMs'),
    cut('NORM_HOOKS.push((n,d)=>{\n  const seen=new Set();if(Array.isArray(d.infra))', 'function mpDraft('),
    line(/^const FR_SPEED=[^\n]+/m), fn('regionSpeed'), fn('regionNow'), fn('regionMs'), fn('regMs'),
  ].join('\n'), ctx);
  const run = code => vm.runInContext(code, ctx);
  return {
    shape: r => run('mpRouteShape')(r),
    regMs: ms => run('regMs')(ms),
    /* a record read again (normalize): the normaliser's own hook for the routes */
    reread: d => { const n = { reg: d.reg }; for (const h of run('NORM_HOOKS')) h(n, JSON.parse(JSON.stringify(d))); return n; },
    /* a route as this page's builders stamp it (mpBuildRoute, mpBuildPair, cxBuildRoad, mpRailUp): its length in the
       region's own time, d: now + regMs(steps × minutes) */
    built: (k, path, id, t = NOW) => ({ id, k, a: path[0], b: path.at(-1), path, t, d: t + run('regMs')((path.length - 1) * MINS[k] * MIN), reg }),
  };
}

const row = (r, c0, len) => Array.from({ length: len }, (_, i) => at(r, c0 + i));
const ROAD = row(0, 2, 5), BRIDGE = row(1, 10, 3), RAIL = row(2, 2, 9), ROAD2 = row(3, 2, 4);

test('a road, a bridge and a railway built in the Forbidden Reach are routes, and a reread keeps them', () => {
  const P = page(FR);
  assert.equal(P.regMs(4 * 15 * MIN), 15 * MIN, 'the Reach builds a road of four hexes in a quarter of an hour');
  const net = [P.built('road', ROAD, 'net-a'), P.built('bridge', BRIDGE, 'net-b'), P.built('rail', RAIL, 'net-c')];
  for (const r of net) assert.deepEqual(J(P.shape(r)), r, `the ${r.k} has the shape of a route`);
  /* the tester's case: the first one is due to open, the others are still being built */
  const later = P.built('road', ROAD2, 'net-d', NOW + 5 * MIN);
  const n = P.reread({ reg: FR, infra: [...net, later] });
  assert.deepEqual(J(n.infra.map(r => r.id)), ['net-a', 'net-b', 'net-c', 'net-d'], 'every route is still in the record after it is read again');
});

test('a route of the Reach still takes its quarter: one stamped quicker than that is refused', () => {
  const P = page(FR), r = P.built('road', ROAD, 'net-q'), quick = { ...r, d: r.d - 1 };
  assert.equal(P.shape(quick), null, 'the same road a moment short of its quarter is not a route');
  assert.equal(P.reread({ reg: FR, infra: [quick] }).infra, undefined, 'and a reread drops it');
});

test('a real region keeps real time: a road there that claims the Reach’s quarter is refused, a full one kept', () => {
  const P = page(REAL);
  assert.equal(P.regMs(4 * 15 * MIN), 60 * MIN, 'a real region builds a road of four hexes in an hour');
  const full = P.built('road', ROAD, 'net-r');
  assert.deepEqual(J(P.shape(full)), full, 'a road built in a real region is a route');
  const quick = { ...full, d: full.t + (full.d - full.t) / 4 };
  assert.equal(P.shape(quick), null, 'stamped with the Reach’s quarter, it is not');
  assert.equal(P.reread({ reg: REAL, infra: [quick] }).infra, undefined, 'and a reread drops it');
  /* a route's own region sets its pace, not the page it is read on */
  assert.equal(page(FR).shape(quick), null, 'nor is it a route on a page of the Reach: its region is a real one');
});

test('the Reach’s computer nations’ roads, finished long ago on the real clock, are still routes', () => {
  const P = page(FR), t = Date.UTC(2026, 9, 1);
  const r = { id: 'graticule-road0', k: 'road', a: ROAD[0], b: ROAD.at(-1), path: ROAD, t, d: t + 4 * 15 * MIN, reg: FR };
  assert.deepEqual(J(P.shape(r)), r);
});

test('every builder of a route stamps its length on the region’s clock, as mpRouteShape reads it', () => {
  for (const s of [
    /* since 21 Dec 2026 each also carries the reach it was planned with and the Public Works mark (mpRecX, infra-reach.test.mjs) */
    "path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)};next.infra=(next.infra||[]).concat(r);", // mpBuildRoute
    "next.infra=(next.infra||[]).concat({id:'net-'+now.toString(36)+'-'+(n.infra||[]).length,k,a,b,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)});", // cxBuildRoad
    "path:ap.p.path,t:now,d:now+regMs(ap.p.ms),reg:REG.id,...mpRecX(ap.p)};", // mpBuildPair's approach road
    "{...x,k:'rail',a:p.a,b:p.b,path:p.path,t:now,d:now+regMs(p.ms)}", // mpRailUp
  ]) assert.ok(src.includes(s), `the game still builds with ${s}`);
  for (const s of ['d:now+p.ms', 'd:now+ap.p.ms', 'd:now+preview.ms', 'd:t+p.ms'])
    assert.ok(!src.includes(s), `no route is stamped on the real clock (${s})`);
});

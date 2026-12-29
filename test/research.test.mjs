// The National Research Programme (game/edictum.html, "the National Research Programme"; functions/research-rules.js;
// jobs/fx/engine.mjs researchOf; docs/research.md): the catalogue, its prerequisites and costs, the balance targets,
// what the server holds a save to (clock manipulation, replayed and unpaid saves, studies, grants, a nation founded
// again), readiness for the referee, alliances and licences, and the agreement of the game's copies with the server's.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../functions/research-rules.js';
import { milReady } from '../functions/war-rules.js';
import * as E from '../jobs/fx/engine.mjs';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const civic = readFileSync(new URL('../functions/civic.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const HEAD = '/* ───────── the National Research Programme (22 November 2026) ─────────';
const SEC = cut(HEAD, '/* ───────── military buildings (22 November 2026)');
const PURE = cut(HEAD, '/* ── the record ──');
const DAY = 864e5, HOUR = 36e5;

/* the pure part of the section in a context of its own: the catalogue, the rules, the effects */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, Uint8Array, isFinite, console, roman: v => String(v), list: a => a.join(', ') };
  vm.createContext(ctx);
  vm.runInContext(PURE.replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), ctx);
  /* the institutions and the Grand Challenges are later in the section: their tables alone */
  const inst = cut('const RS_INST=[', '];') + '];', ch = cut('const RS_CH={', '\nconst RS_CH_KEYS=');
  vm.runInContext(inst.replace(/^const /, 'var ') + '\n' + ch.replace(/^const /, 'var '), ctx);
  return ctx;
}
const G = game(), J = v => JSON.parse(JSON.stringify(v));
const SPEC = [
  ['Market Economics', 'Sanitation', 'Basic Military Training'], ['Domestic Commerce', 'Public Health', 'Defensive Engineering'], ['Banking', 'Agricultural Science', 'Military Logistics'],
  ['Industrial Engineering', 'Public Education', 'Military Medicine'], ['International Commerce', 'Urban Planning', 'Intelligence Networks'], ['Mass Production', 'Civil Infrastructure', 'Mechanised Forces'],
  ['Global Logistics', 'Social Welfare', 'Strategic Command'], ['Financial Engineering', 'Advanced Medicine', 'Electronic Warfare'], ['Industrial Automation', 'Renewable Energy', 'Aerospace Defence'],
  ['Digital Economy', 'Smart Cities', 'Autonomous Defence'], ['Artificial Intelligence', 'Biotechnology', 'Cyber Warfare'], ['Advanced Economic Modelling', 'Advanced Infrastructure', 'Satellite Surveillance'],
  ['Advanced Manufacturing', 'Integrated Infrastructure', 'Strategic Intelligence'], ['International Banking', 'Universal Healthcare', 'Military Engineering'], ['Global Supply Chains', 'Advanced Education', 'Joint Operations'],
  ['Economic Resilience', 'Sustainable Development', 'National Security'], ['Financial Stability', 'Metropolitan Planning', 'Crisis Preparedness'], ['International Investment', 'Advanced Public Services', 'Cyber Defence'],
  ['Strategic Industries', 'National Innovation', 'Military Modernisation'], ['Economic Diplomacy', 'Institutional Excellence', 'Integrated Defence'], ['Industrial Independence', 'Resource Security', 'Strategic Deterrence'],
  ['Global Financial Leadership', 'Environmental Restoration', 'National Resilience'], ['Economic Sovereignty', 'Generational Prosperity', 'International Security'], ['Golden Economy', 'Golden Civilisation', 'Guardian of Sovereignty']];

test('exactly 720 technologies: six tracks, 24 tiers, five a tier, each complete', () => {
  assert.equal(G.RS.length, 720);assert.deepEqual(J(G.RS_TRACKS.map(T => T.k)), R.RS_TRACKS, 'the same tracks in the same order on the server');
  assert.equal(new Set(G.RS.map(r => r.id)).size, 720, 'ids are unique');
  assert.equal(new Set(G.RS.map(r => r.n)).size, 720, 'names are unique');
  for (const [k, T] of G.RS_TRACKS.entries()) {
    assert.equal(G.RS_DATA[T.k].length, 24, T.n + ' has 24 tiers');
    for (let t = 1; t <= 24; t++) {
      assert.equal(G.RS_DATA[T.k][t - 1].length, 5, `${T.n} tier ${t} has five`);
      /* the first three tracks' milestones were the owner's own list; the later three's are docs/research.md's */
      if (k < 3) assert.equal(G.RS[G.rsIdx(k, t, 0)].n, SPEC[t - 1][k], `${T.n} tier ${t}'s milestone is ${SPEC[t - 1][k]}`);
    }
  }
  const icons = new Set(Object.keys(cut('const RS_ICO={', '\nconst RS_ICO_ALIAS=').match(/^\s+(\w+):'/gm).reduce((o, l) => (o[l.trim().split(':')[0]] = 1, o), {})));
  const alias = JSON.parse(cut('const RS_ICO_ALIAS=', ';\n').slice('const RS_ICO_ALIAS='.length).replace(/(\w+):/g, '"$1":').replace(/'/g, '"'));
  for (const r of G.RS) {
    assert.match(r.id, /^[tgwxcs]-[a-z0-9-]+$/, r.id + ': a stable id');
    assert.equal(r.id[0], G.RS_TRACKS[r.k].k, r.id + ' is in its track');
    /* the later three tracks' lines are shorter, as the owner approved them on 22 December 2026 */
    assert.ok(r.d.length > (r.k < 3 ? 30 : 12) && /[.!?]$/.test(r.d), r.id + ' has a description');
    assert.ok(icons.has(r.ico) || icons.has(alias[r.ico]), r.id + ' has an icon: ' + r.ico);
    const fx = Object.keys(r.fx).filter(k => k !== 'u');
    assert.ok(fx.length, r.id + ' does something');
    assert.equal(r.i, G.rsIdx(r.k, r.t, r.s));
  }
  assert.deepEqual(J(G.RS_ERAS.map(e => e[0])), ['Foundations', 'Industrialisation', 'Modernisation', 'National Excellence', 'International Leadership', 'Golden Age']);
});

test('prices: tier I at 2, 3, 4, 6 and 10; each tier at its average; 125,415 for three tracks and as much for the later three; the grant buys three', () => {
  assert.deepEqual([1, 2, 3, 4, 0].map(s => G.RS[s].cost), [2, 3, 4, 6, 10]);
  for (let t = 1; t <= 24; t++) for (let k = 0; k < 6; k++) {
    const sum = [0, 1, 2, 3, 4].reduce((s, j) => s + G.RS[G.rsIdx(k, t, j)].cost, 0);
    assert.equal(sum, 5 * R.RS_AVG[t - 1], `tier ${t} averages ${R.RS_AVG[t - 1]}`);
    assert.equal(G.RS[G.rsIdx(k, t, 0)].cost, Math.max(...[0, 1, 2, 3, 4].map(j => G.RS[G.rsIdx(k, t, j)].cost)), 'the milestone is the dearest');
  }
  assert.equal(G.RS.reduce((s, r) => s + (r.k < 3 ? r.cost : 0), 0), 125415);assert.equal(G.RS.reduce((s, r) => s + r.cost, 0), 2 * 125415);
  for (let i = 0; i < 720; i++) assert.equal(G.RS[i].cost, R.rsCost(i), 'the server prices it the same: ' + G.RS[i].id);
  /* the grant of 12: the three cheapest of tier I cost 9, and nothing in tiers I and II needs materials or waits */
  const cheap = G.RS.filter(r => r.t === 1 && r.k === 0).map(r => r.cost).sort((a, b) => a - b);
  assert.ok(cheap[0] + cheap[1] + cheap[2] <= R.RS_GRANTS.f && cheap[0] + cheap[1] + cheap[2] + cheap[3] > R.RS_GRANTS.f);
  for (const r of G.RS.filter(r => r.t <= 2)) { assert.deepEqual(J(G.rsMat(r.i)), {}, r.id + ': no materials'); assert.equal(r.h, 0, r.id + ': no timer'); }
  for (const r of G.RS.filter(r => r.t >= 3)) assert.ok(Object.values(G.rsMat(r.i)).every(v => v > 0), r.id + ': materials from tier III');
  for (const r of G.RS) assert.equal(r.h, R.rsHours(r.i), r.id + ': the same study time as the server');
});

test('prerequisites: valid, from lower tiers across tracks, and without a cycle', () => {
  assert.deepEqual(J(G.RS_X), R.RS_X);assert.deepEqual(J(G.RS_C), R.RS_C);assert.deepEqual(J(G.RS_RC), R.RS_RC);assert.deepEqual(J(G.RS_READY), R.RS_READY);assert.deepEqual(J(G.RS_RMAX), R.RS_RMAX);
  for (const [i, xs] of Object.entries(G.RS_X)) for (const x of xs) {
    assert.ok(G.RS[x], 'exists');assert.ok(G.RS[x].t < G.RS[i].t, `${G.RS[i].id} needs ${G.RS[x].id} of a lower tier`);assert.notEqual(G.RS[x].k, G.RS[i].k, 'of another track');
  }
  for (const c of Object.values(G.RS_C)) assert.ok(G.RS_CH[c], 'a Grand Challenge: ' + c);
  for (let i = 0; i < 720; i++) assert.deepEqual(J(G.rsPre(i)), R.rsPre(i), 'the same prerequisites on the server');
  /* acyclic: every technology can be reached in the server's order, each after its prerequisites */
  const seen = new Set();
  for (const i of R.RS_ORDER) { for (const p of R.rsPre(i)) assert.ok(seen.has(p), `${G.RS[i].id} after ${G.RS[p].id}`); seen.add(i); }
  assert.equal(seen.size, 720);
  /* the cross-track gates as asked: IX-X another track at IV, XI-XII both at VI, then all tracks, XVII the Grand Academy */
  assert.deepEqual(R.rsGates(0, 9), [{ o: 1, at: 4 }]);assert.deepEqual(R.rsGates(1, 11), [{ o: 2, at: 6 }]);assert.deepEqual(R.rsGates(2, 13), [{ o: 2, at: 8 }]);
  assert.deepEqual(R.rsGates(0, 17), [{ lab: 4 }]);assert.deepEqual(R.rsGates(0, 24), [{ o: 2, at: 22 }]);assert.deepEqual(R.rsGates(0, 8), []);
  for (let k = 0; k < 6; k++) for (let t = 1; t <= 24; t++) assert.deepEqual(J(G.rsGates(k, t)), R.rsGates(k, t));
  /* everything can be researched alone, with no alliance and no space programme: no technology needs either */
  for (const r of G.RS) assert.ok(!r.q.sp && !r.q.al, r.id);
});

test('effects: summed within their caps, and the readiness the referee reads', () => {
  const tot = {};
  for (const r of G.RS) for (const k of G.RS_FX_KEYS) if (r.fx[k]) tot[k] = (tot[k] || 0) + r.fx[k];
  for (const k of G.RS_FX_KEYS) assert.ok((tot[k] || 0) <= G.RS_FX_CAP[k] + 1e-9, `${k}: ${tot[k]} within ${G.RS_FX_CAP[k]}`);
  assert.ok(G.RS_FX_CAP.army <= 0.07 && G.RS_FX_CAP.def <= 0.16, 'no large combat multipliers');
  const all = new Uint8Array(90).fill(255), k = G.rsEnc(all), F = G.rsFxBits(k, G.rsEnc(all, 1));
  assert.equal(F.n, 720);assert.equal(G.rsFxBits(k).n, 360, 'the first three tracks alone');assert.equal(F.army, G.RS_FX_CAP.army);
  const w = R.rsWar({ nrp: { k } });
  assert.equal(w.rcut, F.rcut, 'the game and the referee cut readiness alike');assert.equal(w.extra, 1);
  const m = milReady({ nrp: { k }, cities: [] }, Date.now());
  assert.equal(m.extra, 1);assert.equal(m.rcut, w.rcut);
  assert.deepEqual(R.rsWar({}), { rcut: 0, extra: 0 }, 'none without research');
  /* the referee: a point's time cut by research before a Drill Ground's, as the game's wrappers run */
  assert.ok(readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8').includes('milMs(milMs(trReadyMs((pol.rapidMobilisation ? 10 : 15) * 60000, drills || 0), m.rcut || 0), m.cut)'));
  assert.ok(SEC.indexOf('readyMs=(f=>function(n){const ms=f.apply(this,arguments),c=rsFxN(n).rcut') < src.indexOf('readyMs=(f=>function(n){const ms=f.apply(this,arguments),c=milDrillCut('), 'research wraps readyMs before the Drill Ground does');
});

test('Research Credits: 10 + Science / 5 + the institution, the targets at Science 50, and the most a save may earn', () => {
  assert.equal(R.rsBase(50, 0, 0), 20, 'a research statistic of 50 gives 20 a day');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(l => R.rsBase(50, l, 0)), [20, 30, 40, 55, 70, 95, 130, 175, 250]);
  assert.deepEqual(J(G.RS_INST.map(x => x[1])), R.RS_INST_BONUS);assert.deepEqual(J(G.RS_RULES.inst), R.RS_INST_BONUS);
  assert.equal(R.rsBase(100, 0, 0), 30);assert.equal(R.rsBase(-5, 0, 0), 10);assert.equal(R.rsBase(250, 0, 0), 30, 'Science counts to 100');
  assert.ok(R.rsRateMax(50, 0, 0) >= 20 * (1 + R.RS_INTL_MAX + R.RS_DOM_MAX) * G.RS_RULES.rk, 'room for cooperation and the nation’s own boosts');
  assert.equal(G.RS_RULES.rk, R.RS_RC_K, 'the running costs: the same share kept in the game and on the server');assert.equal(R.RS_RC_K, 0.8);
  assert.equal(G.RS_RULES.intlMax, R.RS_INTL_MAX);assert.equal(G.RS_RULES.discMax, R.RS_DISC_MAX);assert.equal(G.RS_RULES.domMax, R.RS_DOM_MAX);
  assert.deepEqual(JSON.parse(cut('const RS_GRANTS=', ';').slice(16).replace(/(\w+):/g, '"$1":')), R.RS_GRANTS);
  /* the institutions: the first with one track at tier IV, later ones with more of every track */
  const B = top => { const b = new Uint8Array(90); top.forEach((t, k) => { for (let x = 1; x <= t; x++) for (let s = 0; s < 5; s++) R.rsPut(b, R.rsIdx(k, x, s)); }); return b; };
  assert.equal(R.rsLevelMax(B([3, 0, 0])), 0);assert.equal(R.rsLevelMax(B([4, 0, 0])), 1);assert.equal(R.rsLevelMax(B([8, 4, 0])), 2);assert.equal(R.rsLevelMax(B([12, 8, 8])), 3);
  assert.equal(R.rsLevelMax(B([16, 16, 16])), 4);assert.equal(R.rsLevelMax(B([24, 24, 24])), 8);
  for (const t of [[4, 0, 0], [8, 4, 0], [16, 16, 16], [20, 18, 18]]) assert.equal(G.rsLevelMax(B(t)), R.rsLevelMax(B(t)));
  /* a timeline at Science 50: Tier I of one track in the first day, Tier IV (the first expansion) inside two weeks */
  let rc = 12, day = 0, done = 0;const order = [];for (let t = 1; t <= 4; t++) for (const s of [1, 2, 3, 4, 0]) order.push(R.rsCost(R.rsIdx(0, t, s)));
  const tierAt = [];for (const c of order) { while (rc < c) { rc += 20; day++; } rc -= c; done++; if (done % 5 === 0) tierAt.push(day); }
  assert.ok(tierAt[0] <= 1, 'Tier I within a day: ' + tierAt[0]);assert.ok(tierAt[3] <= 14, 'Tier IV within two weeks: ' + tierAt[3]);
});

test('the land and the research buildings: a credit a day for every 200 hexes held, the same in the game and on the server', () => {
  assert.equal(G.RS_RULES.landRc, R.RS_LAND_RC);assert.equal(G.RS_RULES.landPer, R.RS_LAND_PER);
  assert.equal(+/const HEX_MAX=(\d+);/.exec(src)[1], R.RS_LAND_MAX, 'counted up to the most a nation may hold');
  assert.deepEqual([0, 16, 199, 200, 399, 400, 1234, 7000, 9000, NaN].map(R.rsLandRc), [0, 0, 0, 1, 1, 2, 6, 35, 35, 0]);
  /* the game's count: the record's, or the map's if that is less (a claim lost in war stays on record) */
  const me = {}, other = {}, ctx = { Math, Array, RS_RULES: G.RS_RULES, HEX_MAX: 7000, CORE_HEXES: 16, S: { nation: me }, islMine: () => false, held: 0, hexesHeld: () => ctx.held };
  vm.createContext(ctx);
  vm.runInContext([cut('function rsRecHexes(n)', '\n'), cut('function rsTerrHexes(n)', 'const rsTerrRc='), cut('const rsTerrRc=', '\n').replace('const ', 'var ')].join('\n'), ctx);
  me.claims = other.claims = Array.from({ length: 484 }, (_, c) => ({ c }));me.conq = other.conq = [{ c: 1 }, { c: 2, n: 'npc' }];
  assert.equal(ctx.rsTerrHexes(me), 501, 'its core, its claims and what it won; a hex lost is none');
  ctx.held = 300;assert.equal(ctx.rsTerrHexes(me), 300, 'land lost earns nothing');assert.equal(ctx.rsTerrHexes(other), 501, 'the map’s count is the player’s own');
  ctx.held = 900;assert.equal(ctx.rsTerrHexes(me), 501, 'never more than the server can see');
  for (const h of [0, 199, 200, 501, 6999, 7000]) assert.equal(ctx.rsTerrRc(h), R.rsLandRc(h), 'the same credits for ' + h);
  assert.equal(ctx.rsTerrHexes({ claims: Array(7000).fill({}), conq: Array(200).fill({}) }), 7000);
  /* the buildings, and the room the server leaves for them and the university quarter */
  const B = JSON.parse(cut('const RS_BLD_RC=', ';').slice(16).replace(/(\w+):/g, '"$1":'));
  assert.deepEqual(B, { techcol: 1, datacen: 3, scipark: 6 });
  assert.equal(R.RS_BLD_RC_MAX, Object.values(B).reduce((a, b) => a + b, 0) + 2);
  assert.match(src, /datacen:\{[^}]*three more Research Credits a day/);assert.match(src, /scipark:\{[^}]*six more Research Credits a day/);
});

test('the server: a nation may earn its land’s credits, and no more than its record shows', () => {
  const land = k => ({ claims: Array.from({ length: k }, (_, c) => ({ c })) });
  const day = (k, add) => { const before = { ...rec(), ...land(k) }, n = next(before, p => { p.re = 100 + add; p.ra = T0; });return [R.rsSettle(n, before, T0, T0 - DAY).ok, n.nrp.re]; };
  /* 6,984 claims and the core: 7,000 hexes, 35 a day more (past the room the server leaves for the buildings) */
  const honest = (20 + 35) * (1 + R.RS_INTL_MAX + R.RS_DOM_MAX + R.RS_ED_MAX) * R.RS_RC_K;
  assert.deepEqual(day(6984, honest), [true, 100 + honest]);
  const [ok, re] = day(0, honest);assert.equal(ok, false, 'the same from a nation without the land is cut back');
  assert.ok(re <= 100 + R.rsRateMax(50, 0, 0) + R.RS_EPS, re);
  assert.equal(R.rsRateMax(50, 0, 0, 1000) - R.rsRateMax(50, 0, 0) > 5 * R.RS_RC_K, true);
});

test('the land office: land credits for Research Credits at RS_LC_PER to one, held to what a nation could have earned', () => {
  assert.equal(R.RS_LC_PER, 25, '25 land credits for one Research Credit');
  assert.equal(G.RS_RULES.lcPer, R.RS_LC_PER, 'the rate: the same in the game and on the server');
  assert.equal(G.RS_RULES.lcFree, R.RS_LC_FREE, 'the allowance for every other source of land credits');
  /* the server's copies of the game's budgetOf and popMarkCredits */
  const land = { Math };
  vm.createContext(land);
  vm.runInContext(cut('const budgetOf=p=>', ';\n').replace(/^const /, 'var ') + ';\n'
    + cut('function popMarkCredits(p)', '\nfunction popMarkNext'), land);
  for (const p of [0, 1, 9, 10, 17, 99, 100, 124, 125, 500, 1000, 5000, 1e5]) {
    assert.equal(R.rsLandBudget(p), land.budgetOf(p), 'the population\u2019s own credits at ' + p);
    assert.equal(R.rsLandMarks(p), land.popMarkCredits(p), 'the population marks at ' + p);
  }
  assert.equal(R.rsLandMax(100), land.budgetOf(100) + land.popMarkCredits(100) + R.RS_LC_FREE);
  /* the game gives whole multiples of the rate, and takes them off the land credits earned */
  assert.match(SEC, /const rsLandMost=n=>Math\.floor\(landCredits\(n\)\/rsLandPer\(n\)\)/);
  assert.match(SEC, /if\(cap\)p\.lz=rsLandGivenCap\(n0\)\+cost;else p\.lx=rsLandGiven\(n0\)\+cost;p\.re=Math\.round\(\(p\.re\+k\)\*100\)\/100/);
  assert.ok(cut('function landEarned(n)', '\nfunction landCredits').includes('-rsLandGiven(n)-rsLandGivenCap(n)'), 'landEarned takes the credits signed over off those earned, at either rate');
  assert.ok(cut('function earnedAt(n,p)', '\n').includes('-rsLandGiven(n)-rsLandGivenCap(n)'), 'so does the next credit\u2019s arrival');
});

/* a saved record with research, and the save that follows */
const T0 = Date.UTC(2026, 10, 22, 12);
const rec = (o = {}) => ({ founded: T0 - 30 * DAY, s: { sci: 50 }, nrp: { v: 1, a: T0 - 9 * DAY, i: T0 - 8 * DAY, ra: T0 - DAY, re: 100, rs: 80, l: 0, st: 5, k: R.rsEnc(new Uint8Array(90)), q: [], ap: [], gr: 'f', ...o } });
const bits = (...ix) => { const b = new Uint8Array(90); ix.forEach(i => R.rsPut(b, i)); return R.rsEnc(b); };
const next = (before, f) => { const n = JSON.parse(JSON.stringify(before)); f(n.nrp, n); return n; };

test('the server: credits by its own clock, never faster than the record allows', () => {
  const before = rec(), now = T0;
  /* a day at Science 50 and the laboratory: at most 20 a day (36.25 with every boost) */
  const honest = next(before, p => { p.re = 120; p.ra = now; });
  let k = R.rsSettle(honest, before, now, T0 - DAY);
  assert.equal(k.ok, true);assert.equal(honest.nrp.re, 120);
  /* a clock pushed a year ahead: the credits held to the server's day */
  const ahead = next(before, p => { p.re = 100 + 20 * 365; p.ra = now + 365 * DAY; });
  k = R.rsSettle(ahead, before, now, T0 - DAY);
  assert.equal(k.ok, false);assert.ok(ahead.nrp.re <= 100 + R.rsRateMax(50, 0, 0) + R.RS_EPS && ahead.nrp.ra <= now + R.RS_SKEW, ahead.nrp);
  /* a save sent twice: the second adds nothing the first did not */
  const again = next(honest, () => {});
  k = R.rsSettle(again, honest, now + 1000, now);
  assert.equal(again.nrp.re, 120);
  /* spent never falls, earned never falls, research never lost */
  const back = next(honest, p => { p.rs = 0; p.re = 10; p.k = bits(); });
  const withK = next(honest, p => { p.k = bits(1, 2); });
  R.rsSettle(back, withK, now + 2000, now);
  assert.ok(back.nrp.rs >= 80 && back.nrp.re >= 120 && R.rsHas(R.rsBits(back.nrp.k), 1) && R.rsHas(R.rsBits(back.nrp.k), 2), back.nrp);
});

test('the server: a technology needs its prerequisites, its gates and its price', () => {
  const before = rec({ re: 50, rs: 0, ra: T0 }), now = T0 + 1000;
  /* three of tier I paid for (9, or 6.75 with the most discount) */
  const ok = next(before, p => { p.k = bits(1, 2, 3); p.rs = 9; p.ra = now; });
  assert.equal(R.rsSettle(ok, before, now, T0).ok, true);assert.equal(ok.nrp.k, bits(1, 2, 3));
  /* unpaid: taken back whole */
  const free = next(before, p => { p.k = bits(1, 2, 3); p.ra = now; });
  const kf = R.rsSettle(free, before, now, T0);
  assert.equal(kf.ok, false);assert.equal(free.nrp.k, bits());
  /* a milestone before its tier's four, a tier before the last is complete: refused */
  const early = next(before, p => { p.k = bits(0, 5); p.rs = 30; p.ra = now; });
  R.rsSettle(early, before, now, T0);
  assert.equal(early.nrp.k, bits());
  /* a gate: Tier IX of Trade before any other track reaches IV */
  const b8 = []; for (let t = 1; t <= 8; t++) for (let s = 0; s < 5; s++) b8.push(R.rsIdx(0, t, s));
  const deep = rec({ k: bits(...b8), re: 1e5, rs: 0, ra: T0 });
  assert.equal(R.rsOpen(R.rsIdx(0, 9, 1), R.rsBits(deep.nrp.k), 0, null), false);
  const b4 = []; for (let t = 1; t <= 4; t++) for (let s = 0; s < 5; s++) b4.push(R.rsIdx(1, t, s));
  assert.equal(R.rsOpen(R.rsIdx(0, 9, 1), R.rsBits(bits(...b8, ...b4)), 0, null), true);
});

test('the server: studies start after the saved record, run their time, and finish only by its clock', () => {
  const b4 = []; for (let t = 1; t <= 4; t++) for (let s = 0; s < 5; s++) b4.push(R.rsIdx(0, t, s));
  const i = R.rsIdx(0, 5, 1), price = R.rsCost(i), now = T0;
  const before = rec({ k: bits(...b4), re: 1000, rs: 0, ra: now });
  /* begun now, paid, two hours */
  const start = next(before, p => { p.q = [[i, now, now + 2 * HOUR, price, 0]]; p.rs = price; p.ra = now; });
  assert.equal(R.rsSettle(start, before, now, now - 60000).ok, true);assert.equal(start.nrp.q.length, 1);
  /* backdated a day: refused */
  const back = next(before, p => { p.q = [[i, now - DAY, now - DAY + 2 * HOUR, price, 0]]; p.rs = price; p.ra = now; });
  R.rsSettle(back, before, now, now - 60000);assert.equal(back.nrp.q.length, 0);
  /* shorter than its time: refused */
  const quick = next(before, p => { p.q = [[i, now, now + 60000, price, 0]]; p.rs = price; p.ra = now; });
  R.rsSettle(quick, before, now, now - 60000);assert.equal(quick.nrp.q.length, 0);
  /* finished before its end: not yet */
  const soon = next(start, p => { p.k = bits(...b4, i); p.q = []; });
  R.rsSettle(soon, start, now + HOUR, now);assert.equal(R.rsHas(R.rsBits(soon.nrp.k), i), false);
  /* finished after its end: researched, the study gone */
  const done = next(start, p => { p.k = bits(...b4, i); p.q = []; p.ra = now + 3 * HOUR; });
  assert.equal(R.rsSettle(done, start, now + 3 * HOUR, now).ok, true);assert.equal(R.rsHas(R.rsBits(done.nrp.k), i), true);assert.equal(done.nrp.q.length, 0);
  /* emergency funding halves it, once */
  const half = next(start, p => { p.q[0][2] = now + HOUR; p.q[0][4] = 1; });
  R.rsSettle(half, start, now + 60000, now);assert.equal(half.nrp.q[0][2], now + HOUR);
  /* a technology of tier V bought outright, with no study: refused */
  const direct = next(before, p => { p.k = bits(...b4, i); p.rs = price; p.ra = now; });
  R.rsSettle(direct, before, now, now - 60000);assert.equal(R.rsHas(R.rsBits(direct.nrp.k), i), false);
});

test('the server: grants once, institutions one at a time, pledges paid, a nation founded again starts afresh', () => {
  const now = T0;
  /* the founding grant at the inauguration, once */
  const before = { founded: T0 - 30 * DAY, s: { sci: 50 }, nrp: { v: 1, a: T0 - DAY, st: 4, l: 0, k: bits(), q: [], ap: [], re: 0, rs: 0 } };
  const open = next(before, p => { p.st = 5; p.i = now; p.ra = now; p.re = 12; p.gr = 'f'; });
  assert.equal(R.rsSettle(open, before, now, now - 60000).ok, true);assert.equal(open.nrp.re, 12);
  const twice = next(open, p => { p.re = 24; p.gr = 'ff'; });
  R.rsSettle(twice, open, now + 1000, now);assert.ok(twice.nrp.re < 13, 'the grant counts once');
  /* a letter's grant: once */
  const letter = next(open, p => { p.re = 27; p.gr = 'fa'; });
  assert.equal(R.rsSettle(letter, open, now + 1000, now).ok, true);assert.equal(letter.nrp.re, 27);
  /* the institution: not past what the research allows, and one level at a time */
  const jump = next(open, p => { p.l = 3; });
  R.rsSettle(jump, open, now + 1000, now);assert.equal(jump.nrp.l, 0);
  /* a pledge to an alliance's project must be paid for */
  const pl = rec({ re: 200, rs: 0, ra: now });
  const unpaid = next(pl, p => { p.ap = [{ t: now, a: 'al1', q: 100 }]; });
  R.rsSettle(unpaid, pl, now, now - 60000);assert.equal(unpaid.nrp.ap.length, 0);
  const paid = next(pl, p => { p.ap = [{ t: now, a: 'al1', q: 100 }]; p.rs = 100; });
  assert.equal(R.rsSettle(paid, pl, now, now - 60000).ok, true);assert.equal(paid.nrp.ap.length, 1);
  /* founded again: the old research is not carried over, and a new record cannot claim it */
  const fresh = { founded: now, s: { sci: 50 }, nrp: { v: 1, a: now, st: 0, l: 0, k: bits(1, 2, 3), re: 500, rs: 9, q: [], ap: [] } };
  R.rsSettle(fresh, rec(), now, now - 60000);assert.equal(fresh.nrp.k, bits());assert.ok(fresh.nrp.re < 1);
  /* a save without its research: the research stays */
  const gone = { founded: T0 - 30 * DAY, s: { sci: 50 } };
  R.rsSettle(gone, rec({ k: bits(1) }), now, now - 60000);assert.equal(gone.nrp.k, bits(1));
  assert.equal(R.rsSettle({ founded: 1 }, {}, now, 0), null, 'nothing to settle without research');
});

test('the server: land credits signed over never fall, stay within a nation\u2019s size and buy credits at the rate', () => {
  const now = T0, before = rec({ re: 100, rs: 80, ra: now, lx: 50 });
  before.pop = 40;
  const max = Math.floor(R.rsLandMax(40));
  /* 250 land credits more: 10 Research Credits */
  const paid = next(before, p => { p.lx = 300; p.re = 110; });
  assert.equal(R.rsSettle(paid, before, now + 1000, now).ok, true);
  assert.equal(paid.nrp.lx, 300);assert.equal(paid.nrp.re, 110);
  /* the same credits claimed twice: the second save buys nothing */
  const twice = next(paid, p => { p.re = 120; });
  R.rsSettle(twice, paid, now + 2000, now + 1000);
  assert.ok(twice.nrp.re < 111, 'land credits already signed over pay once');
  /* credits claimed without signing any land over */
  const free = next(before, p => { p.re = 200; });
  assert.equal(R.rsSettle(free, before, now + 1000, now).ok, false);
  assert.ok(free.nrp.re < 101, free.nrp);
  /* more land credits than a nation of that size could ever have earned */
  const greedy = next(before, p => { p.lx = max + 1e6; p.re = 100 + 1e6 / 25; });
  const g = R.rsSettle(greedy, before, now + 1000, now);
  assert.equal(greedy.nrp.lx, max);assert.equal(g.lx, max, 'the permit says what it kept, so the game hands the rest back');
  assert.match(SEC, /if\(typeof k\.lx==='number'&&k\.lx>=0\)/);
  assert.ok(greedy.nrp.re <= 100 + (max - 50) / R.RS_LC_PER + 1, greedy.nrp);
  /* signing them back to take the land again */
  const giveBack = next(paid, p => { p.lx = 0; });
  R.rsSettle(giveBack, paid, now + 2000, now + 1000);
  assert.equal(giveBack.nrp.lx, 300);
  /* nothing is signed over before the laboratory opens */
  const shut = { founded: T0 - 30 * DAY, pop: 40, s: { sci: 50 }, nrp: { v: 1, a: T0 - DAY, st: 4, l: 0, k: bits(), q: [], ap: [], re: 0, rs: 0, lx: 0 } };
  const early = next(shut, p => { p.lx = 250; p.re = 10; });
  R.rsSettle(early, shut, now, now - 60000);
  assert.equal(early.nrp.lx, 0);assert.ok(early.nrp.re < 1, early.nrp);
});

test('the server: land credits signed over at the land limit (lz) buy credits at RS_LZ_PER, for a record of that size', () => {
  assert.equal(R.RS_LZ_PER, 10, '10 land credits for one Research Credit once no more land can be claimed');
  assert.equal(G.RS_RULES.lzPer, R.RS_LZ_PER, 'the rate: the same in the game and on the server');
  assert.equal(G.RS_RULES.lzMin, R.RS_LZ_MIN, 'the size of record it needs: the same in the game and on the server');
  assert.ok(R.RS_LZ_MIN <= 7000 && R.RS_LZ_MIN >= 5000, 'a little below the limit, for land the record does not show');
  const now = T0, big = rec({ re: 100, rs: 80, ra: now, lx: 50 });
  big.pop = 40;big.claims = Array.from({ length: R.RS_LZ_MIN - 20 }, (_, i) => ({ c: i, t: 1 }));big.conq = [{ c: 1e5 }, { c: 1e5 + 1 }, { c: 1e5 + 2 }, { c: 1e5 + 3 }, { c: 1e5 + 4, n: 1 }];
  assert.equal(R.rsRecordHexes(big), R.RS_LZ_MIN, 'its core, its claims and its conquests (not the computer nations\u2019)');
  /* 100 land credits at the limit: 10 Research Credits; lx is left as it was */
  const paid = next(big, p => { p.lz = 100; p.re = 110; });
  const k = R.rsSettle(paid, big, now + 1000, now);
  assert.equal(k.ok, true);assert.equal(k.lz, 100);
  assert.equal(paid.nrp.lz, 100);assert.equal(paid.nrp.re, 110);assert.equal(paid.nrp.lx, 50);
  /* at the usual rate the same 100 would have bought 4 */
  const dear = next(big, p => { p.lx = 150; p.re = 110; });
  assert.equal(R.rsSettle(dear, big, now + 1000, now).ok, false);assert.ok(dear.nrp.re <= 104 + 0.5, dear.nrp);
  /* never falls, and pays once */
  const back = next(paid, p => { delete p.lz; p.re = 120; });
  const kb = R.rsSettle(back, paid, now + 2000, now + 1000);
  assert.equal(back.nrp.lz, 100);assert.equal(kb.lz, 100);assert.ok(back.nrp.re < 111, back.nrp);
  /* a record one hex short: the limit's rate is refused, and the permit says what it kept */
  const small = JSON.parse(JSON.stringify(big));small.claims.pop();
  const short = next(small, p => { p.lz = 100; p.re = 110; });
  const ks = R.rsSettle(short, small, now + 1000, now);
  assert.equal(ks.ok, false);assert.equal(ks.lz, 0);assert.equal(short.nrp.lz, undefined);assert.ok(short.nrp.re < 101, short.nrp);
  assert.match(SEC, /if\(typeof k\.lz==='number'&&k\.lz>=0\)/, 'the game takes back what the server would not');
  /* lx and lz together stay within what a nation of that size could have earned: lz gives way first */
  const max = Math.floor(R.rsLandMax(40));
  const greedy = next(big, p => { p.lz = max; p.re = 100 + max / 10; });
  const kg = R.rsSettle(greedy, big, now + 1000, now);
  assert.equal(kg.ok, false);assert.equal(greedy.nrp.lz, max - 50);assert.equal(greedy.nrp.lx, 50);
  assert.ok(greedy.nrp.re <= 100 + (max - 50) / R.RS_LZ_PER + 1, greedy.nrp);
  /* nothing is signed over before the laboratory opens */
  const shut = JSON.parse(JSON.stringify(big));delete shut.nrp.i;shut.nrp.st = 4;shut.nrp.re = 0;shut.nrp.rs = 0;
  const early = next(shut, p => { p.lz = 100; p.re = 10; });
  R.rsSettle(early, shut, now, now - 60000);
  assert.equal(early.nrp.lz, undefined);assert.ok(early.nrp.re < 1, early.nrp);
  /* a record without lz keeps none */
  const plain = next(big, p => { p.re = 100; });
  R.rsSettle(plain, big, now + 1000, now);assert.equal('lz' in plain.nrp, false);
});

test('the save permit settles research on every save, and the game takes back what the server did not keep', () => {
  assert.match(civic, /const rsKept = rsSettle\(n, before, now,/);assert.match(civic, /rs: rsKept/);
  assert.match(shim, /rs: isObj\(approved\.rs\) \? approved\.rs : null/);
  assert.match(SEC, /window\.addEventListener\('edictum:saved',e=>\{[\s\S]*?k\.ok===false/);
  assert.ok(!/NX_KEYS\.nrp|'nrp'/.test(shim.slice(shim.indexOf('var NX_KEYS'), shim.indexOf('function splitNation'))), 'n.nrp stays in the shared half, which the server and the referee read');
  assert.match(shim, /NX_KEYS\.nrx = 1/);
});

test('the currency job reads research as the game does', () => {
  assert.deepEqual(E.RS_FXI, J(Object.fromEntries(G.RS.filter(r => r.fx.fx).map(r => [r.i, r.fx.fx]))));
  assert.deepEqual(E.RS_CFI, J(Object.fromEntries(G.RS.filter(r => r.fx.cf).map(r => [r.i, r.fx.cf]))));
  assert.deepEqual(E.RS_CBI, J(Object.fromEntries(G.RS.filter(r => r.fx.bx && r.fx.bx.cbank).map(r => [r.i, r.fx.bx.cbank]))));
  const all = G.rsEnc(new Uint8Array(90).fill(255)), F = G.rsFxBits(all);
  assert.deepEqual(E.researchOf({ nrp: { i: 1, k: all } }, false), { fx: F.fx, cf: F.cf });
  assert.deepEqual(E.researchOf({ nrp: { i: 1, k: all } }, true), { fx: F.fx, cf: Math.min(0.5, F.cf + F.bx.cbank * 0.5) });
  assert.deepEqual(E.researchOf({ nrp: { k: all } }, true), { fx: 0, cf: 0 }, 'nothing before the laboratory opens');
  assert.deepEqual(E.researchOf({}, true), { fx: 0, cf: 0 });
});

test('the laboratory’s five stages: hours of works 1.5, 3, 4.5, 12 and 6 for the inauguration', () => {
  const L = cut('const RS_LAB=[', '\n/* the institutions');
  assert.deepEqual([...L.matchAll(/\},(\d+(?:\.\d+)?)\]/g)].map(m => +m[1]), [1.5, 3, 4.5, 12, 6]);
});

test('the petition, the letters and the edicts research brings', () => {
  const disc = cut('const RS_DISC={', '\nconst RS_DISC_FX=');
  for (const f of ['rep', 'crn', 'imp', 'sul', 'the', 'peo', 'col', 'bor']) assert.match(disc, new RegExp(`\\n  ${f}:\\{q:'`), 'a version for ' + f);
  assert.equal((disc.match(/“[^”]+,” says /g) || []).length, 24, 'three answers each, in the house style');
  assert.match(SEC, /const RS_AT=40,RS_AGAIN=5,RS_ID='rs-discovery'/);
  assert.match(SEC, /ISSUES\.push\(\{id:RS_ID,c:'tech',fo:1,rsx:1,t:'A Nation of Discovery'/);
  const L = cut('const RS_LETTERS=[', '\nfor(const L of RS_LETTERS)'), ids = [...L.matchAll(/\{id:'(rsl-[a-z-]+)'/g)].map(m => m[1]);
  assert.equal(ids.length, 12);assert.equal(new Set(ids).size, 12);
  assert.ok(/inauguration|open/.test(L) && /emigrat|chair abroad/.test(L) && /trials/i.test(L) && /accident/i.test(L) && /interfere|Minister Disagrees/.test(L) && /Request From Abroad/.test(L), 'the events asked for');
  const D = cut('const RS_DILEMMAS=[', '\nfor(const D of RS_DILEMMAS)');
  for (const m of D.matchAll(/rq:'([a-z0-9-]+)'/g)) assert.ok(G.RS_BY[m[1]], 'a dilemma needs a real technology: ' + m[1]);
  /* every edict research brings sits under one of the edict topics (the Edicts page's badge, the admin's All edicts) */
  const topics = [...src.match(/const ISSUE_TOPICS = (\[.*?\]\]);/)[1].matchAll(/\['([a-z]+)','/g)].map(m => m[1]);
  assert.equal(topics.length, 10);
  for (const m of D.matchAll(/\{id:'(rse-[a-z]+)',rq:'[a-z0-9-]+',c:'([a-z]+)'/g)) assert.ok(topics.includes(m[2]), `${m[1]}: no edict topic “${m[2]}”`);
  assert.equal([...D.matchAll(/\{id:'rse-/g)].length, [...D.matchAll(/\{id:'rse-[a-z]+',rq:'[a-z0-9-]+',c:'([a-z]+)'/g)].length, 'every dilemma read');
  assert.match(src, /if\(k<0\)\{if\(a\.o>=0&&!\/\^\(mc\|rsl\|nu\)-\/\.test\(a\.id\)\)W\(\)\.e\+\+;continue;\}/, 'letters are not enacted edicts');
  /* appended after every other edict, so no edict number moves */
  const last = Math.max(...[...src.matchAll(/ISSUES\.push\(/g)].map(m => m.index));
  assert.ok(last > src.indexOf(HEAD), 'the last edicts pushed are research’s');
  for (const id of ['openScience', 'classifiedResearch', 'researchEthics', 'healthCoop', 'sciExchange', 'tradeStandards', 'natureConvention', 'researchFund', 'nuclearSafety', 'armsControl'])
    assert.match(src, new RegExp(`\\n  ${id}:\\['`), 'a law: ' + id);
  const asm = readFileSync(new URL('../functions/assembly-engine.js', import.meta.url), 'utf8');
  for (const c of ['healthcoop', 'sciex', 'standards', 'natcon', 'resfund', 'nuclear', 'armsctl']) { assert.match(asm, new RegExp(`\\b${c}:\\{n:'`), 'the server knows the convention ' + c); }
  const req = cut('const RS_ASM_REQ=', ';');for (const m of req.matchAll(/:'([a-z0-9-]+)'/g)) assert.ok(G.RS_BY[m[1]], m[1]);
});

test('alliances and licences: the same rules in the game and on the server', () => {
  const g = cut('const RS_AL_PROJ=', '\nconst RS_LIC=');
  for (const [ty, P] of Object.entries(R.RS_AL_PROJ)) for (const k of ['p', 'g']) assert.ok(g.includes(`n:'${P[k].n}',tr:'${P[k].tr}',disc:${P[k].disc}`), ty + ' ' + k);
  assert.ok(g.includes(JSON.stringify(R.RS_AL_SCALE).replace(/"/g, '').slice(1, -1).slice(0, 40)), 'the same scale');
  for (const ty of Object.keys(R.RS_AL_PROJ)) for (const k of ['p', 'g']) { const d = R.RS_AL_PROJ[ty][k].disc; assert.ok(d <= R.RS_DISC_MAX); }
  assert.equal(R.rsAlNeed('p', 1), 360);assert.equal(R.rsAlNeed('p', 5), 600);assert.equal(R.rsAlNeed('p', 40), 1500);assert.equal(R.rsAlNeed('g', 4), 2000);
  assert.equal(R.RS_LIC.disc, 0.2, 'a licence takes at most 20% off');
  const fee = cut('function rsLicFee(i){', '\nconst rsAlCost=');
  vm.runInContext(fee.replace(/^function /, 'function '), G);
  for (const i of [0, 5, 130, 250, 359]) assert.deepEqual(J(G.rsLicFee(i)), R.rsLicFee(i));
  const al = readFileSync(new URL('../functions/alliances.js', import.meta.url), 'utf8'), tr = readFileSync(new URL('../functions/treaties.js', import.meta.url), 'utf8');
  assert.match(al, /alStudy, alRsStart, alRsGive\b/);assert.match(tr, /trEnd, trLic, trLicAns \};/);
  assert.match(tr, /refuse\('lic_pact'/);assert.match(tr, /refuse\('lic_once'/);assert.match(tr, /refuse\('lic_week'/);assert.match(tr, /refuse\('lic_age'/);
  assert.match(al, /if \(!p \|\| p\.a !== aid \|\| !Number\.isFinite\(p\.t\) \|\| p\.t <= lt/, 'a pledge is credited once (watermark)');
  assert.match(readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), /match \/rsLic\/\{lid\} \{ allow read: if request\.auth != null && request\.auth\.uid in resource\.data\.p; \}/);
});

/* The research buildings and stolen plans. The research section wraps bldUnlocked for the six RS_BLD buildings;
   that wrapper must still fall through to the covert unlock, or a blueprint stolen for one of them can never be
   spent and the Cities page shows it locked. */
test('a stolen blueprint opens a research building, and only while the blueprint is live', () => {
  const D = 864e5, now = 1_800_000_000_000, ctx = {
    Math, Object, Array, Number, JSON, String, Set, Map, isFinite, console,
    DAY: D, Date: { now: () => now }, REG: { id: 'meridian' },
    cvRoll: () => ({ ok: true }),
    RS_BY: { 'g-renewable-energy': { i: 0 }, 'g-national-innovation': { i: 1 } },
    rsOf: n => (n.rs ? { k: n.rs } : null), rsBitsOf: p => p && p.k, rsHas: (bits, i) => !!bits[i] };
  vm.createContext(ctx);
  vm.runInContext([
    cut('const CV_GAP=', '\n'),
    /* with how long plans last and how many buildings each makes (the bureau's tier III, Plan Room) */
    cut('function cvBpMs(', 'function cvBlueprints('),
    cut('const RS_BLD={', '\n'),
    cut('const rsKnows=', '\n'),
    /* the base check as the game has it before the research section wraps it: the people, or stolen plans */
    'var bldUnlocked=(n,key)=>n.pop>=1e9||cvBlueOk(n,key);',
    cut('bldUnlocked=(f=>function(n,key){if(RS_BLD[key])', '\n')].join('\n'), ctx);
  const nation = (cov, rs) => ({ pop: 1e6, cov, ...(rs ? { rs } : {}) });
  const plans = (b, o = {}) => [{ k: 'b', b, t: now - D, rg: 'meridian', ...o }];

  assert.equal(ctx.bldUnlocked(nation([]), 'windfarm'), false, 'no research and no plans: locked');
  assert.equal(ctx.bldUnlocked(nation([], [1]), 'windfarm'), true, 'Renewable Energy opens it');
  assert.equal(ctx.bldUnlocked(nation(plans('windfarm')), 'windfarm'), true, 'stolen plans open it too');
  assert.equal(ctx.bldUnlocked(nation(plans('windfarm', { u: 1 })), 'windfarm'), false, 'spent plans do not');
  assert.equal(ctx.bldUnlocked(nation(plans('windfarm', { t: now - 8 * D })), 'windfarm'), false, 'after 7 days they do not');
  assert.equal(ctx.bldUnlocked(nation(plans('windfarm', { rg: 'kalderi' })), 'windfarm'), false, 'plans stolen in another region do not');
  assert.equal(ctx.bldUnlocked(nation(plans('windfarm')), 'scipark'), false, 'they open that building and no other');
  /* a building with no research gate still answers to the base check */
  assert.equal(ctx.bldUnlocked(nation([]), 'housing'), false);
  assert.equal(ctx.bldUnlocked(nation(plans('housing')), 'housing'), true);
});

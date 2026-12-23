// Par Pari's tougher computer nations (docs/par-pari.md › The tougher computer nations; functions/parpari-npcs.js): who
// they are, what they gain, that the map's own numbers stay as they are, and that each really wins more often.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PP_TOUGH, PP_HARD, ppNpcStats } from '../functions/parpari-npcs.js';
import { PP_G, PP_THEME, ppNums, ppAuto, ppResolve, ppStrength, ppShuffle, ppThemeCards, ppRng } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const DATA = JSON.parse(read('functions/civic-data.json'));
const open = DATA.regions.filter(r => !r.soon).flatMap(r => r.npcs.map(n => ({ ...n, rg: r.id })));
const of = id => open.find(n => n.id === id);
const ALL = { ...PP_TOUGH, ...PP_HARD };

test('ten a little tougher and two larger ones more, each a computer nation of an open region', () => {
  const ids = Object.keys(PP_TOUGH), big = ids.filter(id => PP_TOUGH[id] === 8), small = ids.filter(id => PP_TOUGH[id] === 4);
  assert.equal(ids.length, 12); assert.equal(big.length, 2); assert.equal(small.length, 10);
  for (const id of ids) assert.ok(of(id), id + ' is in civic-data.json, in an open region');
  assert.ok(Math.min(...big.map(id => of(id).pop)) > Math.max(...small.map(id => of(id).pop)), 'the two are the larger nations');
});

test('and ten hard ones, on one list only; every one of the 22 from another region', () => {
  const ids = Object.keys(PP_HARD);
  assert.equal(ids.length, 10); assert.equal(Object.keys(ALL).length, 22, 'no nation on both lists');
  for (const id of ids) { assert.ok(of(id), id + ' is in civic-data.json, in an open region'); assert.ok(PP_HARD[id] > 0 && PP_HARD[id] <= 14, id); }
  assert.equal(new Set(Object.keys(ALL).map(id => of(id).rg)).size, 22);
});

test('every stat is better by the points on the list: Crime and Corruption lower, the rest higher, never past 1 or 99', () => {
  for (const [id, d] of Object.entries(ALL)) {
    const s = of(id).s, was = JSON.stringify(s), t = ppNpcStats(id, s);
    assert.deepEqual(Object.keys(t), Object.keys(s));
    for (const k of Object.keys(s)) assert.equal(t[k], Math.max(1, Math.min(99, s[k] + (PP_G[k] < 0 ? -d : d))), id + ' ' + k);
    assert.equal(JSON.stringify(s), was, 'the nation’s own stats are not touched');
  }
  const t = ppNpcStats('npc-gilded-denarra', { crime: 2, corrupt: 50, sci: 99, tax: 10 });
  assert.deepEqual(t, { crime: 1, corrupt: 46, sci: 99, tax: 14 });
});

test('every other computer nation keeps its own stats', () => {
  for (const n of open) if (!ALL[n.id]) assert.equal(ppNpcStats(n.id, n.s), n.s, n.id);
  assert.equal(ppNpcStats('constructor', open[0].s), open[0].s);
});

test('the server plays them with these stats, in the open world only', () => {
  const srv = read('functions/parpari.js');
  assert.match(srv, /const NPC_REAL = .*s: ppNpcStats\(n\.id, n\.s\)/);
  assert.match(srv, /const NPC_FR = .*s: n\.s \}\)\)/, 'the Forbidden Reach’s own are as they were');
});

test('each of them wins more matches than with its own stats; the hard ones 55 to 60% of them, the others less than half', () => {
  /* the nations it meets: every computer nation there is, each choosing the theme it is strongest in of three offered and
     laying its two strongest cards (as a player does; docs/par-pari.md's figures are counted this way) */
  const themes = Object.keys(PP_THEME).filter(k => k !== 'golden' && k !== 'dark').map(ppThemeCards);
  const foes = DATA.regions.flatMap(r => r.npcs).map(n => {
    const v = ppNums({ s: n.s, npc: 1 }, null, 0), p = themes.map(h => ppAuto(h, v));
    return { id: n.id, v, p, x: p.map((q, t) => q.reduce((a, i) => a + ppStrength(themes[t][i], v), 0)) };
  });
  const share = (id, s, N = 8000) => {
    const rnd = ppRng('tough ' + id), b = ppNums({ s, npc: 1 }, null, 0), pb = themes.map(h => ppAuto(h, b)); let w = 0;
    for (let i = 0; i < N; i++) {
      let a; do a = foes[Math.floor(rnd() * foes.length)]; while (a.id === id);
      const t = ppShuffle(themes.map((_, j) => j), rnd).slice(0, 3).sort((x, y) => a.x[y] - a.x[x])[0];
      if (ppResolve({ hand: themes[t], pa: a.p[t], pb: pb[t], sa: a.v, sb: b, rnd }).win === 'b') w++;
    }
    return w / N * 100;
  };
  for (const [id, d] of Object.entries(ALL)) {
    const a = share(id, of(id).s), b = share(id, ppNpcStats(id, of(id).s)), said = `${id} +${d}: ${a.toFixed(1)}% → ${b.toFixed(1)}%`;
    if (process.env.SHOW) console.log(said);
    assert.ok(b > a + 1, said);
    if (PP_HARD[id]) assert.ok(b >= 55 && b <= 60, said); else assert.ok(b < 50, said);
  }
});

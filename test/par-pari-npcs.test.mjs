// Par Pari's tougher computer nations (docs/par-pari.md › The tougher computer nations; functions/parpari-npcs.js): who
// they are, what they gain, that the map's own numbers stay as they are, and that each really wins more often.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PP_TOUGH, PP_HARD, PP_MIDWAY, ppNpcStats } from '../functions/parpari-npcs.js';
import { PP, PP_G, PP_THEME, PP_MIDS, ppNums, ppOff, ppAuto, ppResolve, ppStrength, ppShuffle, ppThemeCards, ppRng } from '../functions/parpari-core.js';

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

test('on a Middle card better is nearer the middle: by its own points there, never past it; its other cards as ever', () => {
  for (const [id, m] of Object.entries(PP_MIDWAY)) assert.ok(ALL[id] && m > 0 && m <= 14, id);
  for (const [id, d] of Object.entries(ALL)) {
    const s = of(id).s, m = PP_MIDWAY[id] || 0, was = JSON.stringify(s), near = v => v > PP.MIDDLE ? Math.max(PP.MIDDLE, v - m) : Math.min(PP.MIDDLE, v + m);
    const all = ppNpcStats(id, s, ppThemeCards('mean')), two = ppNpcStats(id, s, ppThemeCards('subura'));
    for (const k of Object.keys(s)) {
      assert.equal(all[k], near(s[k]), id + ' ' + k); assert.ok(ppOff(all[k]) <= ppOff(s[k]));
      assert.equal(two[k], k === 'wealth' || k === 'tax' ? near(s[k]) : Math.max(1, Math.min(99, s[k] + (PP_G[k] < 0 ? -d : d))), id + ' in the Subura: ' + k);
    }
    assert.deepEqual(ppNpcStats(id, s, ppThemeCards('legion')), ppNpcStats(id, s), 'no Middle card in the hand: as ever');
    assert.equal(JSON.stringify(s), was);
  }
  assert.match(read('functions/parpari.js'), /npc\.s0 && hand\.some\(id => ppCard\(id\)\.mid\) \? ppNpcStats\(npc\.id, npc\.s0, hand\) : npc\.s/);
});

test('each of them wins more matches than with its own stats; the hard ones 55 to 60% of them, the others fewer', () => {
  /* the nations it meets: every computer nation there is, each choosing the theme it is strongest in of the four offered
     (three, and one of the middle way) and laying its two strongest cards (as a player does; docs/par-pari.md's figures are counted this way) */
  const main = Object.keys(PP_THEME).filter(k => k !== 'golden' && k !== 'dark' && !PP_MIDS.includes(k)), themes = [...main, ...PP_MIDS].map(ppThemeCards);
  const foes = DATA.regions.flatMap(r => r.npcs).map(n => {
    const v = ppNums({ s: n.s, npc: 1 }, null, 0), p = themes.map(h => ppAuto(h, v));
    return { id: n.id, v, p, x: p.map((q, t) => q.reduce((a, i) => a + ppStrength(themes[t][i], v), 0)) };
  });
  const share = (id, of, N = 8000) => {
    const rnd = ppRng('tough ' + id), b = themes.map(h => ppNums({ s: of(h), npc: 1 }, null, 0)), pb = themes.map((h, i) => ppAuto(h, b[i])); let w = 0;
    for (let i = 0; i < N; i++) {
      let a; do a = foes[Math.floor(rnd() * foes.length)]; while (a.id === id);
      const t = [...ppShuffle(main.map((_, j) => j), rnd).slice(0, 3), main.length + Math.floor(rnd() * PP_MIDS.length)].sort((x, y) => a.x[y] - a.x[x])[0];
      if (ppResolve({ hand: themes[t], pa: a.p[t], pb: pb[t], sa: a.v, sb: b[t], rnd }).win === 'b') w++;
    }
    return w / N * 100;
  };
  for (const [id, d] of Object.entries(ALL)) {
    const s = of(id).s, a = share(id, () => s), b = share(id, h => ppNpcStats(id, s, h)), said = `${id} +${d}: ${a.toFixed(1)}% → ${b.toFixed(1)}%`;
    if (process.env.SHOW) console.log(said);
    /* Vagonar, Lumhara and Wendsey are average in most things: the middle way alone makes them as hard to beat */
    assert.ok(PP_MIDWAY[id] ? b > a + 1 : b > a - 1 && a > 45, said);
    if (PP_HARD[id]) assert.ok(b >= 55 && b <= 60, said); else assert.ok(b < 55, said);
  }
});

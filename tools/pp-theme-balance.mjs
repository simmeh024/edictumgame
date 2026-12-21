// Par Pari's themes, replayed (docs/par-pari.md › Themes; the owner's idea 21 of 20 December 2026: "a balance replay
// before launch"). Every computer nation of every region (functions/civic-data.json) meets every other in every theme,
// both sides laying their two strongest cards there (ppAuto, as a defence left to itself does), the Lot seeded by the
// pair. Written to docs/par-pari-balance.md: for each theme, how often the attacker wins and the match is drawn, how
// lopsided it is (the nations that win three in four or lose three in four), and the kind of nation it favours and
// the kind it is hardest for; then the home grounds (do a region's nations win more at home?) and how many nations the
// themes put on top between them.
// Run with: node tools/pp-theme-balance.mjs [--nations file.json] [--out docs/par-pari-balance.md]
//   --nations: other nations to replay as well, a JSON array of {id, rg, s: {the twenty stats}} (an export of players)
import { readFileSync, writeFileSync } from 'node:fs';
import { PP, PP_THEMES, PP_STD, PP_STATS, PP_STAT_NAME, ppHome, ppAuto, ppResolve, ppRng, ppVal, ppOffer, ppDayTheme, ppDay } from '../functions/parpari-core.js';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const root = new URL('../', import.meta.url);
const data = JSON.parse(readFileSync(new URL('functions/civic-data.json', root), 'utf8'));
const nations = data.regions.flatMap(r => (r.npcs || []).map(n => ({ id: n.id, rg: r.id, s: n.s })));
if (arg('--nations')) for (const x of JSON.parse(readFileSync(arg('--nations'), 'utf8'))) if (x && x.s) nations.push({ id: String(x.id), rg: String(x.rg || ''), s: x.s });

/* a nation's kind: the stat it stands out on most, and which way */
const kindOf = s => { let best = '', far = -1; for (const st of PP_STATS) { const v = ppVal(s, st), d = Math.abs(v - 50); if (d > far) { far = d; best = st + (v >= 50 ? '+' : '-'); } } return best; };
const kindName = k => `${k.endsWith('+') ? 'high' : 'low'} ${PP_STAT_NAME[k.slice(0, -1)].toLowerCase()}`;
for (const n of nations) n.kind = kindOf(n.s);

const seedOf = (a, b, t) => { let h = 2166136261; for (const ch of a + '|' + b + '|' + t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h || 1; };
const N = nations.length, rows = [], winsBy = {}, res = {};
for (const T of PP_THEMES) {
  const hand = T.c.slice(), auto = nations.map(n => ppAuto(hand, n.s));
  let aw = 0, dr = 0, games = 0;
  const won = new Array(N).fill(0), played = new Array(N).fill(0), R = res[T.k] = new Int8Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (i === j) continue;
    const r = ppResolve({ hand, pa: auto[i], pb: auto[j], sa: nations[i].s, sb: nations[j].s, rnd: ppRng(seedOf(nations[i].id, nations[j].id, T.k)) });
    games++; played[i]++; played[j]++;
    if (r.win === 'a') { aw++; won[i]++; R[i * N + j] = 1; } else if (r.win === 'b') { won[j]++; R[i * N + j] = -1; } else dr++;
  }
  const rate = won.map((w, i) => w / played[i]);
  winsBy[T.k] = rate;
  const hi = rate.filter(x => x >= 0.75).length, lo = rate.filter(x => x <= 0.25).length;
  const mean = rate.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(rate.reduce((a, b) => a + (b - mean) ** 2, 0) / N);
  const byKind = {};
  nations.forEach((n, i) => { (byKind[n.kind] = byKind[n.kind] || []).push(rate[i]); });
  const kinds = Object.entries(byKind).filter(([, v]) => v.length >= 3).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length]).sort((x, y) => y[1] - x[1]);
  rows.push({ T, games, aw: aw / games, dr: dr / games, hi, lo, sd, fav: kinds[0], hard: kinds[kinds.length - 1] });
}

/* the home grounds: a region's nations in their home theme against the same nations in the twelve on average */
const regs = [...new Set(nations.map(n => n.rg))].filter(Boolean), home = [];
for (const rg of regs) {
  const k = ppHome(rg), idx = nations.map((n, i) => n.rg === rg ? i : -1).filter(i => i >= 0);
  if (!idx.length || !winsBy[k]) continue;
  const at = idx.reduce((a, i) => a + winsBy[k][i], 0) / idx.length;
  const all = idx.reduce((a, i) => a + PP_STD.reduce((b, t) => b + winsBy[t][i], 0) / PP_STD.length, 0) / idx.length;
  home.push({ rg, k, at, all, n: idx.length });
}
home.sort((a, b) => (b.at - b.all) - (a.at - a.all));
const homeGain = home.reduce((a, h) => a + (h.at - h.all), 0) / home.length;
/* the tops: the ten best of each of the twelve, and how many nations that makes */
const tops = new Set(PP_STD.flatMap(k => winsBy[k].map((r, i) => [r, i]).sort((x, y) => y[0] - x[0]).slice(0, 10).map(x => nations[x[1]].id)));
/* each nation's best theme against its worst */
const swing = nations.map((n, i) => { const r = PP_STD.map(k => winsBy[k][i]); return Math.max(...r) - Math.min(...r); });
const meanSwing = swing.reduce((a, b) => a + b, 0) / N;

/* the attacker chooses: of the three themes offered, the one it does best in (its own win rate there), against the
   theme of the day alone; over a fortnight of days */
const d0 = ppDay(PP.START) + 40;
let chose = 0, dayOnly = 0, cnt = 0;
for (let i = 0; i < N; i++) for (let d = d0; d < d0 + 14; d++) {
  const offer = ppOffer({ uid: nations[i].id, day: d, n: 0, last: '', rg: nations[i].rg }).map(o => o.k);
  const pick = offer.reduce((b, k) => winsBy[k][i] > winsBy[b][i] ? k : b, offer[0]), dk = ppDayTheme(d);
  for (let j = (i * 7 + d) % 5; j < N; j += 5) { if (j === i) continue; cnt++; if (res[pick][i * N + j] === 1) chose++; if (res[dk][i * N + j] === 1) dayOnly++; }
}
const pc = x => Math.round(x * 100) + '%', pp = x => (x >= 0 ? '+' : '−') + Math.abs(Math.round(x * 100)) + ' points';
const out = `# Par Pari: the themes, replayed

Written by \`node tools/pp-theme-balance.mjs\` (docs/par-pari.md › Themes). Every computer nation of every region
(${N} nations, ${regs.length} regions) met every other in every theme, ${rows[0].games.toLocaleString('en-GB')} matches a theme, both sides laying their two
strongest cards there (as a defence left to itself does), the Lot seeded by the pair. Run it again after changing a
theme's cards, and before a season.

- **Attacker wins**: both sides play alike, so it stays near half of the matches not drawn.
- **Win ≥ 75% / ≤ 25%**: the nations that win three matches in four in the theme, or lose three in four. Many of
  either means the theme decides more than the nations do.
- **Spread**: how far the nations' win rates in the theme lie apart (a standard deviation). Higher: the theme sorts
  nations more sharply.
- **Favours / hardest for**: the kind of nation (the stat it stands out on most) that wins most and least in the
  theme, among kinds with three nations or more.

| Theme | Attacker wins | Drawn | Win ≥ 75% | Win ≤ 25% | Spread | Favours | Hardest for |
|---|---|---|---|---|---|---|---|
${rows.map(r => `| ${r.T.n} | ${pc(r.aw)} | ${pc(r.dr)} | ${r.hi} | ${r.lo} | ${r.sd.toFixed(2)} | ${r.fav ? `${kindName(r.fav[0])} (${pc(r.fav[1])})` : '—'} | ${r.hard ? `${kindName(r.hard[0])} (${pc(r.hard[1])})` : '—'} |`).join('\n')}

## Choosing the theme

An attacker that chooses, of the three themes offered, the one it does best in wins ${pc(chose / cnt)} of its matches;
playing the theme of the day alone, ${pc(dayOnly / cnt)}. The choice is worth ${pp((chose - dayOnly) / cnt)} to an attacker who knows its
nation, which is the skill the themes ask for. A defence lost costs half the Seals, as before.

## Home grounds

A region's nations in their home theme, against the same nations in the twelve on average: ${pp(homeGain)} on
average. Largest: ${home.slice(0, 3).map(h => `${h.rg} in ${h.k} (${pp(h.at - h.all)})`).join(', ')}. Smallest:
${home.slice(-3).map(h => `${h.rg} in ${h.k} (${pp(h.at - h.all)})`).join(', ')}.

## Different themes, different nations

The ten best of each of the twelve themes are ${tops.size} different nations of ${N}. A nation's best theme and its
worst lie ${pc(meanSwing)} apart on average: choosing the theme matters.
`;
const file = arg('--out') || 'docs/par-pari-balance.md';
writeFileSync(new URL(file, root), out);
console.log(`wrote ${file}: ${N} nations, ${PP_THEMES.length} themes`);
for (const r of rows) console.log(r.T.k.padEnd(11), pc(r.aw).padStart(4), pc(r.dr).padStart(4), String(r.hi).padStart(4), String(r.lo).padStart(4), r.sd.toFixed(2), r.fav && kindName(r.fav[0]), '|', r.hard && kindName(r.hard[0]));
console.log('home', pp(homeGain), 'tops', tops.size, 'swing', pc(meanSwing), 'chose', pc(chose / cnt), 'day only', pc(dayOnly / cnt));

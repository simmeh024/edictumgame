// The head of the Research page and its six categories (22 December 2026; docs/research.md › The page): the count with
// its share of the 720, the bar in six parts, what the credits go towards, the laboratory's way to its next level, a
// category's card with its 24 tiers, and the owner's colour for each category, readable as words in both themes.
// Run with: node --test test/research-head.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const src = readFileSync('game/parts/js/1010-player-survey.js', 'utf8'), css = readFileSync('game/parts/css/2026-12-22-research-head.css', 'utf8'), layout = readFileSync('game/parts/css/0010-layout.css', 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const HEAD = cut('/* ── the head of every tab and the six categories', '/* ── the research tree: a track');

/* a nation is its state here: d the technologies per track and tier, st the states and prices of the open ones */
function game(o = {}) {
  const ctx = { Math, Object, Array, String, Number, RS_N: 720, RS_TN: 120, RS_PER: 5, RS_TIERS: 24, DAY: 864e5,
    RS_TRACKS: [['t', 'Trade'], ['g', 'Growth'], ['w', 'War'], ['x', 'Exploration'], ['c', 'Culture'], ['s', 'Statecraft']].map(([k, n]) => ({ k, n, ico: k })),
    RS_ERAS: [['Foundations', 1, 4], ['Industrialisation', 5, 8], ['Modernisation', 9, 12], ['National Excellence', 13, 16], ['International Leadership', 17, 20], ['Golden Age', 21, 24]],
    RS: Array.from({ length: 720 }, (_, i) => ({ id: 'id' + i, n: 'Tech ' + i })), rsIdx: (k, t, s) => k * 120 + (t - 1) * 5 + s, rsEraOf: t => Math.floor((t - 1) / 4),
    rsOf: n => n.p, rsPlaced: n => n.placed !== false, rsBitsOf: p => p, rsDone: p => p.d, rsCount: p => p.d.flat().reduce((a, b) => a + b, 0),
    rsTopTier: (d, k) => { let t = 0; while (t < 24 && d[k][t + 1] >= 5) t++; return t; }, rsBest: d => d.map((_, k) => ctx.rsTopTier(d, k)).sort((a, b) => b - a).slice(0, 3),
    rsHas: () => false, stockNow: () => ({}), rsState: (n, i) => (n.st || {})[i]?.[0] || 'locked', rsPrice: (n, i) => n.st[i][1], rsMat: i => i, lacking: i => o.lack?.[i] || [],
    rsBal: n => n.bal || 0, rsRate: n => n.rate ?? 24, mtcDay: n => n.mtcDay || 0, rsRateParts: n => ({ v: n.rate ?? 24 }), rsIdleShort: () => '', rsBuildState: n => n.B || null, rsLabState: n => n.L || { st: 5, f: 0, xf: 0 },
    rsInstName: () => 'the Institute', rsIco: (k, w) => `[${k}${w}]`, esc: String, cap1: s => s[0].toUpperCase() + s.slice(1), list: a => a.join(' and '), roman: v => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][v] || String(v),
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), fmtAmt: String, fmtDur: ms => Math.round(ms / 36e5 * 10) / 10 + ' h', rsArt: id => (o.art || []).includes(id) ? `<img ${id}>` : '' };
  vm.createContext(ctx); vm.runInContext(HEAD.replace(/^const /gm, 'var '), ctx); return ctx;
}
const tiers = c => { const a = new Array(25).fill(0); for (let i = 0; i < c; i++) a[1 + Math.floor(i / 5)]++; return a; };
const nation = (counts, { p, ...more } = {}) => ({ p: { d: counts.map(tiers), i: 1, st: 5, l: 1, c: 7, q: [], ...p }, ...more });
const text = h => h.replace(/<[^>]*>/g, '').replace(/\[\w+?\d+\]/g, '').replace(/\s+/g, ' ');
const OWN = [27, 28, 27, 2, 4, 3];

test('the count comes with its share of all 720, in tenths, and only a full tree reads 100%', () => {
  const G = game(), h = G.rsFigs(nation(OWN), 0);
  assert.match(text(h), /Technologies researched91\/720 \(12\.6%\)/);
  assert.equal(G.rsShare(719, 720), '99.9%'); assert.equal(G.rsShare(720, 720), '100.0%'); assert.equal(G.rsShare(0, 720), '0.0%');
  assert.match(text(G.rsFigs(nation(OWN, { p: { q: [[1], [2]] } }), 0)), /\(12\.6%\)2 under study/);
});

test('the bar has a part for each category, in its colour and filled to its share of 120; an empty one shows nothing', () => {
  const h = game().rsFigs(nation([60, 0, 120, 1, 0, 0]), 0), parts = [...h.matchAll(/<span class="rsk-(\w)"><i class="rs-six-b">(?:<i style="width:([\d.]+)%"><\/i>)?<\/i>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(parts, [['t', '50.0'], ['g', undefined], ['w', '100.0'], ['x', '0.8'], ['c', undefined], ['s', undefined]]);
  assert.match(h, /role="img" aria-label="Trade 60 of 120, Growth 0 of 120, War 120 of 120, /);
});

test('the Materials Laboratory adds what it makes a day, to the figure and to the wait', () => {
  const day = o => text(game().rsFigs(nation(OWN, o), 0));
  assert.match(day({}), /\+24 RC/); assert.match(day({ mtcDay: 6 }), /\+30 RC/);
  assert.equal(text(game().rsNextHTML(nation(OWN, { st: { 361: ['poor', 31] }, bal: 1, mtcDay: 6 }), 0)), 'Tech 361, 31 RC: in 24 h');
});

test('the credits say what they go towards: what can be had now, else the cheapest to save for, else what is short', () => {
  /* the time keeps together on one line (no-break spaces) */
  const N = (st, bal, o, rate) => text(game(o).rsNextHTML(nation(OWN, { st, bal, rate }), 0));
  /* Trade's first unfinished tier is VI (25 to 29), Exploration's is I (360 to 364) */
  assert.equal(N({ 26: ['open', 9], 361: ['open', 4], 362: ['poor', 12] }, 10), 'Tech 361, 4 RC: ready now');
  assert.equal(N({ 26: ['poor', 24], 361: ['poor', 4] }, 1), 'Tech 361, 4 RC: in 3 h');
  assert.equal(N({ 26: ['poor', 24], 361: ['poor', 4] }, 5, { lack: { 361: ['30 iron'] } }), 'Tech 26, 24 RC: in 19 h', 'one short of materials waits behind one that only needs credits');
  assert.equal(N({ 361: ['poor', 4] }, 5, { lack: { 361: ['30 iron', '5 oil'] } }), 'Tech 361, 4 RC: needs 30 iron and 5 oil');
  assert.equal(N({ 361: ['poor', 4] }, 1.5, {}, 0), 'Tech 361, 4 RC: 3 RC to go', 'no time while the laboratory earns nothing');
  assert.equal(N({}, 5), '', 'nothing open, nothing said');
  assert.equal(N({ 40: ['open', 1] }, 5), '', 'a tier beyond the first unfinished one is never looked at');
});

test('the laboratory says how far its next level is: its own stages, then the research, then the works', () => {
  const G = game(), f = (n, g = G) => { const r = g.rsLabNext(n, 0); return r && [Math.round(r.f * 100), r.t]; };
  assert.deepEqual(f(nation(OWN)), [75, 'Research for Level III: 75%'], 'five tiers in the best and four of the second count, of eight and four');
  assert.deepEqual(f(nation([39, 20, 0, 0, 0, 0])), [92, 'Research for Level III: 91%'], 'the words rounded down: 100% is only said when it is');
  assert.deepEqual(f(nation(OWN, { B: { ok: true, j: 1, N: 3 }, L: { st: 5, f: 0, xf: 0.5 } })), [50, 'Level III: stage 2 of 3']);
  assert.deepEqual(f(nation(OWN, { p: { st: 2, i: 0 }, L: { st: 2, f: 0.5 } })), [50, 'until it opens']);
  assert.deepEqual(f(nation(OWN, { p: { l: 8 } })), [100, 'Every institution is built']);
  assert.equal(f(nation(OWN, { placed: false })), null, 'no bar while there is no laboratory');
});

test('a category’s card: count, share, where it is, and its 24 tiers as blocks', () => {
  const G = game({ art: ['g-public-health', 'id245', 'id250'] }), d = OWN.map(tiers), h = G.rsTrackHTML(0, true, d);
  assert.match(h, /^<button type="button" class="rs-track rsk-t on" data-act="rs-track" data-v="0" aria-pressed="true" aria-label="Trade: 27 of 120 researched, 22\.5%\. Tier VI · Industrialisation">/);
  assert.match(text(h), /Trade27\/120 \(22\.5%\)Tier VI · Industrialisation/);
  const blocks = h.slice(h.indexOf('rs-tk-s')).match(/<i( style="--f:\d+%")?><\/i>/g);
  assert.equal(blocks.length, 24); assert.equal(blocks.filter(b => /100%/.test(b)).length, 5); assert.match(blocks[5], /40%/); assert.equal(blocks[6], '<i></i>');
  assert.match(text(G.rsTrackHTML(4, false, d)), /Tier I · Foundations/);
  assert.match(text(G.rsTrackHTML(2, false, [0, 0, 120].map(tiers))), /120\/120 \(100\.0%\)Every tier complete/);
  /* its picture: the one chosen, else the first of the category's that is drawn, else its own sign */
  assert.match(G.rsTrackHTML(1, false, d), /has-rsart.*<img g-public-health>/s);
  assert.match(G.rsTrackHTML(2, false, d), /has-rsart.*<img id245>/s);
  assert.match(h, /<span class="rs-tk-g" aria-hidden="true">\[t116\]/); assert.doesNotMatch(h, /has-rsart/);
});

/* the colours */
const OWNER = { dark: { t: '#b89a5b', g: '#559879', w: '#b65b60', x: '#638eaf', c: '#9876b4', s: '#5da9b4' }, light: { t: '#8c692d', g: '#376f54', w: '#943e48', x: '#416b8a', c: '#75518f', s: '#287985' } };
const vars = b => Object.fromEntries([...b.matchAll(/--(rkt?-\w|[\w-]+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const block = (s, sel) => { const i = s.indexOf(sel + '{'); assert.ok(i >= 0, sel); return vars(s.slice(i, s.indexOf('}', i))); };
const DARK = [':root[data-theme="dark"]', ':root:not([data-theme="light"])'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => rgb(a).map((v, i) => v * p + rgb(b)[i] * (1 - p));
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('each category has the owner’s colour, and its words read at 4.5:1 on a card, chosen or not, in both themes', () => {
  for (const [theme, sels] of [['light', [':root']], ['dark', DARK]]) for (const sel of sels) {
    const v = block(css, sel), { sheet, ink } = block(layout, sel);
    for (const k of 'tgwxcs') {
      const own = v['rk-' + k], words = v['rkt-' + k];
      assert.equal(own, OWNER[theme][k], `${sel} ${k}`);
      for (const ground of [rgb(sheet), mix(own, sheet, 0.17)]) assert.ok(ratio(rgb(words), ground) >= 4.5, `${sel} ${k}: ${ratio(rgb(words), ground).toFixed(2)}`);
      assert.ok(ratio(mix(words, ink, 0.45), rgb(sheet)) >= 7, `${sel} ${k}: a researched name`);
    }
  }
});

test('the colour goes on in the tree, not in the button that spends the credits', () => {
  assert.match(css, /\.rs-inks\{--accent:var\(--rkt\);/);
  assert.match(src, /class="rs-eras \$\{ink\}"/); assert.match(src, /class="rs-treebox \$\{ink\}"/);
  assert.match(src, /<\/div><\/div>\$\{rsDetailHTML\(n,RSU\.sel,now\)\}/, 'the detail panel stands outside the coloured box');
});

test('sizes follow the text size chosen in Settings: none is hidden in a font shorthand with a variable (axScale)', () => {
  assert.doesNotMatch(css, /font:[^;}]*\dpx[^;}]*var\(/);
});

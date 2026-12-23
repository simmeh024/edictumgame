// Par Pari's theme colours stay readable (game/parts/css/2026-12-22-par-pari-themes.css), in the light and in the dark.
// On 23 December 2026 the theme cards could hardly be read in the dark: the theme's light colour lay under letters that
// are light there too. Each theme's two colours (functions/parpari-core.js) are mixed here as the stylesheet mixes them,
// and every pair of letters and ground must reach 4.5 to 1. Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PP_THEMES } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('game/parts/css/2026-12-22-par-pari-themes.css'), base = read('game/parts/css/0010-layout.css');
const rgb = h => { const x = h.slice(1), f = x.length === 3 ? [...x].map(c => c + c).join('') : x; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)); };
const mix = (a, pct, b) => a.map((v, i) => v * pct / 100 + b[i] * (1 - pct / 100));
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const num = (re, what) => { const m = css.match(re); assert.ok(m, what + ' is in the stylesheet'); return +m[1]; };
const block = (from) => { const s = base.slice(base.indexOf(from)); return s.slice(0, s.indexOf('}')); };
const tone = (b, k) => rgb(b.match(new RegExp('--' + k + ':(#[0-9a-f]+)'))[1]);
const LIGHT = block(':root{'), DARK = block(':root[data-theme="dark"]{');

const deep = num(/--prt-d:color-mix\(in srgb,var\(--prt-a\) (\d+)%,#000\)/, 'the deep colour');
const dark = num(/:root\[data-theme="dark"\]\{--prt-mx:(\d+)%;--prt-ax:0%\}/, 'the dark’s share');
/* the shares in the light, each place's own */
const share = { chips: num(/\.prt-cn span\{[^}]*var\(--prt-mx,(\d+)%\)/, 'the card names'), band: num(/\.prt-band\{[^}]*var\(--prt-mx,(\d+)%\)/, 'the band'),
  match: num(/\.prt-mband\{[^}]*var\(--prt-mx,(\d+)%\)/, 'the match’s band'), list: num(/\.prt-mth\{[^}]*var\(--prt-mx,(\d+)%\)/, 'the match list') };

test('both ways into the dark set the same shares', () => {
  assert.match(css, new RegExp(`prefers-color-scheme:dark\\)\\{:root:not\\(\\[data-theme="light"\\]\\)\\{--prt-mx:${dark}%;--prt-ax:0%\\}`));
});

test('every theme’s letters reach 4.5 to 1 on their ground, in the light and in the dark', () => {
  const low = [], want = (T, what, a, b) => { const r = ratio(a, b); if (r < 4.5) low.push(`${T.n}, ${what}: ${r.toFixed(2)}`); };
  for (const T of PP_THEMES) {
    const a = rgb(T.tone[0]), b = rgb(T.tone[1]), d = mix(a, deep, [0, 0, 0]);
    want(T, 'its name on the card’s head', [255, 255, 255], d);
    want(T, 'its line on the card’s head', b, d);
    for (const [mode, vars] of [['light', LIGHT], ['dark', DARK]]) {
      const sheet = tone(vars, 'sheet'), ink = tone(vars, 'ink'), ink2 = tone(vars, 'ink-2'), own = mode === 'dark' ? b : d;
      for (const [k, pct] of Object.entries(share)) {
        const ground = mix(b, mode === 'dark' ? dark : pct, sheet);
        want(T, `ink, ${k}, ${mode}`, ink, ground);
        if (k !== 'chips') want(T, `its own colour, ${k}, ${mode}`, own, ground);
        if (k === 'match' || k === 'band') want(T, `its line, ${k}, ${mode}`, ink2, ground);
      }
    }
  }
  assert.deepEqual(low, []);
});

test('a theme card is as tall as its words: its face is not laid over a fixed height', () => {
  assert.match(css, /\.prt-tc \.prp-in\{position:relative;/);
  assert.doesNotMatch(css.match(/\.prt-tf\{[^}]*\}/)[0], /position:absolute/);
});

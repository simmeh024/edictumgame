/* ───────── The laboratory, drawn (23 December 2026; a lazy page; docs/research.md › The laboratory, drawn) ─────────
   The Research page's picture of the laboratory: a building site that becomes a laboratory, then an academy. Fetched the
   first time the page shows it (game/parts/js/2026-12-23-lab-art.js); all of it is SVG made here from the state rsLabState
   reads, with nothing a player writes in it but the nation's own flag (as an image of its own).
   scene(S, key, label) is the whole picture; pic(kind, j, nation, site) is the address of a small one, of a building stage
   or an institution, which the page shows as an image. The colours are custom properties of its own (--la-…), by theme.
   The ground is at y = GY; the sheet is 960 by 460, and the view is closer while the
   laboratory is small (VIEW). Shapes of one colour are one path, so the whole campus stays near 550 elements. */
(window.EdictumLazy || (window.EdictumLazy = {})).labart = function (G) {
  'use strict';
  const { flagSVG, redraw } = G;
  /* the colours by theme: a clear morning in the light, dusk with its windows lit in the dark; the domes and the glass
     take the player's accent colour */
  const LIGHT = '--la-sky1:#b9d3dc;--la-sky2:#dce9e8;--la-sky3:#fbf3df;--la-far:#bfd2d3;--la-mid:#a6c0bf;--la-near:#94b3a5;--la-mist:#f7f1df;--la-cloud:#fff;--la-clo:.75;' +
    '--la-dark:0;--la-wire:#6d7f7d;--la-star:#fff;--la-moon:#fff;--la-sun:#fff3c9;--la-glow:#fff0c4;' +
    '--la-st0:#fffdf6;--la-st1:#f1ecdd;--la-st2:#d8d4c4;--la-st3:#a9aea4;--la-st4:#5f706e;--la-rf1:#8aa3a8;--la-rf2:#5d7a83;' +
    '--la-cu0:#fff;--la-cu1:color-mix(in srgb,var(--accent) 42%,#d9efe5);--la-cu2:color-mix(in srgb,var(--accent) 66%,#cfe6dc);--la-cu3:color-mix(in srgb,var(--accent) 88%,#12292a);' +
    '--la-gold0:#fff6d2;--la-gold1:#e6b94f;--la-gold2:#b98a2e;--la-gold3:#8a6217;--la-gl:#5d7d88;--la-glass:#bfe0e2;--la-lit1:#fff0bf;--la-lit2:#efbd5c;--la-halo:.12;' +
    '--la-gr1:#b5d0a6;--la-gr2:#83ab7c;--la-pa1:#f3e8cf;--la-pa2:#dfd0ae;--la-pa3:#b6a37b;--la-tr1:#a3c78f;--la-tr2:#6b9b74;--la-tr3:#44735c;--la-bark:#7a6249;' +
    '--la-wa0:#fff;--la-wa1:#a9cfd8;--la-wa2:#7fb0be;--la-earth:#cdb48c;--la-earth2:#a98a60;--la-sand:#e3cd98;--la-brick:#b87a62;--la-wood:#c59a5e;--la-wood2:#80592b;--la-hd1:#3f7f73;--la-hd2:#5b978b;--la-net:#3f7f73;' +
    '--la-tyre:#33403f;--la-red:#b9443c;--la-hi:#e98a3a;--la-skin:#c99a78;--la-pe1:#3d5a75;--la-pe2:#9c4350;--la-pe3:#a4803a;--la-sh:#1f3b3a;--la-plan:#2b6d8a;' +
    '--la-fl1:#3a6ea5;--la-fl2:#b9443c;--la-fl3:#3b8a5f;--la-fl4:#7a55a0;--la-fl5:#d08a2e;--la-fl6:#2f8c97';
  const DARK = '--la-sky1:#0a171d;--la-sky2:#173440;--la-sky3:#5b7470;--la-far:#24444c;--la-mid:#1b373d;--la-near:#152d2f;--la-mist:#5d7873;--la-cloud:#7d9a9c;--la-clo:.16;' +
    '--la-dark:1;--la-wire:#a3b7b2;--la-star:#e8f1ee;--la-moon:#f3ecd2;--la-sun:#cfe0d8;--la-glow:#e9b765;' +
    '--la-st0:#c9d6d0;--la-st1:#98ada9;--la-st2:#6f8886;--la-st3:#435b5d;--la-st4:#1c2f33;--la-rf1:#4d6a70;--la-rf2:#2a424a;' +
    '--la-cu0:#e9fff7;--la-cu1:color-mix(in srgb,var(--accent) 74%,#d4efe6);--la-cu2:color-mix(in srgb,var(--accent) 56%,#1a3a40);--la-cu3:color-mix(in srgb,var(--accent) 24%,#10262b);' +
    '--la-gold0:#fff3c4;--la-gold1:#eac46c;--la-gold2:#b0822f;--la-gold3:#6e4d17;--la-gl:#15272d;--la-glass:#27525a;--la-lit1:#ffe7a6;--la-lit2:#e9a43f;--la-halo:.2;' +
    '--la-gr1:#25453c;--la-gr2:#0f201e;--la-pa1:#7d8d82;--la-pa2:#4a5f59;--la-pa3:#2a3c39;--la-tr1:#5b8a6d;--la-tr2:#2f5648;--la-tr3:#16302b;--la-bark:#3a3429;' +
    '--la-wa0:#cfe6e6;--la-wa1:#2d5661;--la-wa2:#132c36;--la-earth:#4c4635;--la-earth2:#352f24;--la-sand:#8d7d55;--la-brick:#74493c;--la-wood:#9a7443;--la-wood2:#52391b;--la-hd1:#1f4b45;--la-hd2:#2f665d;--la-net:#5ec2a9;' +
    '--la-tyre:#0c1615;--la-red:#d9604f;--la-hi:#e98a3a;--la-skin:#d3a684;--la-pe1:#56789a;--la-pe2:#b95a66;--la-pe3:#c39a4b;--la-sh:#020a0a;--la-plan:#9fd3e6;' +
    '--la-fl1:#5a8fc6;--la-fl2:#d9604f;--la-fl3:#4fae7b;--la-fl4:#9a78c2;--la-fl5:#e0a045;--la-fl6:#4cb3be';
  const dk = (sel, body) => `:root[data-theme="dark"]${sel}{${body}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"])${sel}{${body}}}`;
  /* what moves: the crane's load and the digger while the builders are at work; flags, beacons, the fountain, smoke and
     fireworks; nothing for players who prefer reduced motion */
  const CSS = `:root{${LIGHT}}${dk('', DARK)}.la-night{display:none}${dk(' .la-night', 'display:inline')}${dk(' .la-day', 'display:none')}` + `
.la.busy .la-trol{animation:la-trol 9s ease-in-out infinite alternate}
.la.busy .la-load{transform-box:fill-box;transform-origin:50% 0;animation:la-swing 2.6s ease-in-out infinite alternate}
.la.busy .la-dig{transform-box:fill-box;transform-origin:100% 90%;animation:la-dig 3.4s ease-in-out infinite alternate}
.la-flag{transform-box:fill-box;transform-origin:0 50%;animation:la-wave 2.4s ease-in-out infinite alternate}
.la-beacon{animation:la-blink 2.8s ease-in-out infinite}
.la-jets{transform-box:fill-box;transform-origin:50% 100%;animation:la-jet 1.7s ease-in-out infinite alternate}
.la-smoke{animation:la-smoke 7s ease-in-out infinite alternate}
.la-fw path{transform-box:fill-box;transform-origin:50% 50%;animation:la-fw 3.6s ease-out infinite}.la-fw path:nth-child(2){animation-delay:1.2s}.la-fw path:nth-child(3){animation-delay:2.3s}
@keyframes la-trol{from{transform:translateX(-22px)}to{transform:translateX(26px)}}
@keyframes la-swing{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes la-dig{from{transform:rotate(-5deg)}to{transform:rotate(7deg)}}
@keyframes la-wave{from{transform:skewY(-5deg) scaleX(.94)}to{transform:skewY(4deg) scaleX(1)}}
@keyframes la-blink{0%,55%,100%{opacity:1}75%{opacity:.25}}
@keyframes la-jet{from{transform:scaleY(.9)}to{transform:scaleY(1.05)}}
@keyframes la-smoke{from{transform:translate(-3px,2px)}to{transform:translate(6px,-5px)}}
@keyframes la-fw{0%{opacity:0;transform:scale(.2)}25%{opacity:1}70%,100%{opacity:0;transform:scale(1.15)}}
:root[data-motion="reduce"] .la *{animation:none!important}
@media (prefers-reduced-motion:reduce){.la *{animation:none!important}}`;
  if (typeof document !== 'undefined' && document.head) {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    /* the small pictures are images, which cannot follow the page's theme by themselves */
    try { new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw); } catch (e) { /* an older browser: at the next page */ }
  }
  const GY = 340, q = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const c = n => `var(--la-${n})`;
  /* the small pieces: p a filled path, l a line, r a box's outline as path data, R a filled box, g a group */
  const p = (d, f, x) => `<path d="${d}" fill="${f[0] === 'u' ? f : c(f)}"${x ? ' ' + x : ''}/>`;
  const l = (d, s, w, x) => `<path d="${d}" fill="none" stroke="${s[0] === 'u' ? s : c(s)}" stroke-width="${w || 1}"${x ? ' ' + x : ''}/>`;
  const r = (x, y, w, h) => `M${q(x)} ${q(y)}h${q(w)}v${q(h)}h${q(-w)}z`;
  const R = (x, y, w, h, f, x2) => p(r(x, y, w, h), f, x2);
  const el = (x, y, a, b) => `M${q(x - a)} ${q(y)}a${q(a)} ${q(b)} 0 1 0 ${q(2 * a)} 0a${q(a)} ${q(b)} 0 1 0 ${q(-2 * a)} 0z`;
  const op = o => `opacity="${o}"`;

  /* ── the paints, one set to a picture (its ids start with the picture's key) ── */
  const paints = k => {
    const st = a => a.map(([o, f, z]) => `<stop offset="${o}" stop-color="${c(f)}"${z == null ? '' : ` stop-opacity="${z}"`}/>`).join('');
    const lg = (n, a, x, y) => `<linearGradient id="${k}${n}" x1="0" y1="0" x2="${x}" y2="${y}">${st(a)}</linearGradient>`;
    const rg = (n, a) => `<radialGradient id="${k}${n}">${st(a)}</radialGradient>`;
    return `<linearGradient id="${k}sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${GY}">${st([[0, 'sky1'], [.55, 'sky2'], [1, 'sky3']])}</linearGradient>` +
      lg('wall', [[0, 'st1'], [1, 'st2']], 0, 1) + lg('side', [[0, 'st2'], [1, 'st3']], 1, 0) + lg('roof', [[0, 'rf1'], [1, 'rf2']], .35, 1) +
      lg('cu', [[0, 'cu2'], [.3, 'cu1'], [.62, 'cu2'], [1, 'cu3']], 1, 0) + lg('gd', [[0, 'gold2'], [.32, 'gold1'], [.6, 'gold2'], [1, 'gold3']], 1, 0) +
      lg('lit', [[0, 'lit1'], [1, 'lit2']], 0, 1) + lg('grass', [[0, 'gr1'], [1, 'gr2']], 0, 1) + lg('path', [[0, 'pa2'], [1, 'pa1']], 0, 1) +
      lg('drop', [[0, 'sh', .5], [1, 'sh', 0]], 0, 1) + lg('mist', [[0, 'mist', 0], [1, 'mist', .75]], 0, 1) + lg('water', [[0, 'wa1'], [1, 'wa2']], 0, 1) +
      lg('glass', [[0, 'lit1', .5], [.5, 'glass', .5], [1, 'lit2', .55]], 1, 1) + lg('drum', [[0, 'st2'], [.28, 'st0'], [.62, 'st2'], [1, 'st3']], 1, 0) +
      rg('glow', [[0, 'glow', .55], [1, 'glow', 0]]) + rg('sun', [[0, 'sun', .95], [.16, 'sun', .5], [1, 'sun', 0]]) + rg('lamp', [[0, 'lit1', .8], [.3, 'lit2', .3], [1, 'lit2', 0]]) +
      `<pattern id="${k}brick" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 .5H14M0 5.5H14M3.5 .5v5M10.5 5.5v5" fill="none" stroke="${c('st4')}" stroke-width=".5" opacity=".26"/></pattern>` +
      `<pattern id="${k}slate" width="8" height="6" patternUnits="userSpaceOnUse"><path d="M0 .5H8M0 3.5H8M2 .5v3M6 3.5v3" fill="none" stroke="${c('st4')}" stroke-width=".5" opacity=".4"/></pattern>`;
  };

  /* ── the parts of a building; U is `url(#key…)` ── */
  /* a wall of stone with its courses, a lit left edge and a shaded right one */
  const wall = (U, x, y, w, h) => R(x, y, w, h, U('wall')) + R(x, y, w, h, U('brick')) + R(x, y, 2, h, 'st0', op(.7)) + R(x + w - 5, y, 5, h, 'st3', op(.55));
  /* a cornice over it: two mouldings, a row of dentils, the shadow it throws */
  const cornice = (U, x, y, w, sh) => R(x + 5, y + 8, w - 10, sh || 12, U('drop')) + R(x, y, w, 3, 'st0') + R(x + 1.5, y + 3, w - 3, 3, 'st2') + l(`M${x + 4} ${y + 7.2}H${x + w - 4}`, 'st1', 2.4, 'stroke-dasharray="2.6 2.4"');
  /* a balustrade along a roof's edge */
  const rail = (x, y, w) => l(`M${x} ${y + 5.5}H${x + w}`, 'st2', 6, 'stroke-dasharray="1.8 2.6"') + R(x - 1, y, w + 2, 2, 'st0') + R(x - 1, y + 8, w + 2, 2, 'st1');
  /* windows, all of one set: their surrounds, glass, glazing bars and sills; every sixth or so stays dark */
  const wins = (U, xs, ys, w, h, lit, arch) => {
    let fr = '', a = '', b = '', bars = '', sill = '';
    const one = (x, y, w, h) => arch ? `M${q(x)} ${q(y + h)}V${q(y + w / 2)}a${q(w / 2)} ${q(w / 2)} 0 0 1 ${q(w)} 0V${q(y + h)}z` : r(x, y, w, h);
    ys.forEach((y, j) => xs.forEach((x, i) => {
      fr += one(x - 2, y - 2, w + 4, h + 3); if (lit && Math.sin(x * 12.9 + y * 78.2) > -.82) a += one(x, y, w, h); else b += one(x, y, w, h);
      bars += `M${q(x + w / 2)} ${q(y + (arch ? 1 : 0))}V${q(y + h)}M${q(x)} ${q(y + h * .5)}h${q(w)}`; sill += r(x - 3, y + h + 1, w + 6, 2);
    }));
    return p(fr, 'st0', op(.85)) + (b ? p(b, 'gl') : '') + (a ? `<path class="la-lit" d="${a}" fill="${U('lit')}" stroke="${c('lit2')}" stroke-width="5" stroke-opacity="${c('halo')}" paint-order="stroke"/>` : '') + l(bars, 'st4', .8, op(.8)) + p(sill, 'st1');
  };
  /* columns from y0 to y1: shaft, light, shade, base and capital */
  const cols = (xs, y0, y1, w) => {
    let a = '', hi = '', sh = '', cap = '';
    for (const x of xs) { a += r(x - w / 2, y0, w, y1 - y0); hi += r(x - w * .28, y0 + 3, w * .22, y1 - y0 - 6); sh += r(x + w * .16, y0, w * .34, y1 - y0); cap += r(x - w * .75, y0, w * 1.5, 2.6) + r(x - w * .62, y0 + 2.6, w * 1.24, 2) + r(x - w * .7, y1 - 3, w * 1.4, 3); }
    return p(a, 'st1') + p(sh, 'st3', op(.7)) + p(hi, 'st0') + p(cap, 'st0');
  };
  /* a pediment: x0 to x1 at y, its apex h higher, with a wreath in it */
  const pediment = (x0, x1, y, h, gilt) => {
    const m = (x0 + x1) / 2, s = Math.min(1, h / 34);
    return p(`M${x0} ${y}L${m} ${y - h}L${x1} ${y}z`, 'st0') + p(`M${x0 + 13} ${y - 3}L${m} ${y - h + 6}L${x1 - 13} ${y - 3}z`, 'st2') + p(`M${m} ${y - h + 6}L${x1 - 13} ${y - 3}H${m}z`, 'st3', op(.4)) +
      l(`M${q(m - 6 * s)} ${q(y - 15 * s)}a${q(7 * s)} ${q(7 * s)} 0 1 0 ${q(12 * s)} 0`, gilt ? 'gold1' : 'st0', 1.6 * s) + p(`M${q(m - 1.6 * s)} ${q(y - 19 * s)}h${q(3.2 * s)}v${q(4 * s)}l${q(3 * s)} ${q(5 * s)}h${q(-9.2 * s)}l${q(3 * s)} ${q(-5 * s)}z`, gilt ? 'gold1' : 'st0');
  };
  /* a dome of half-width a and height b standing on y, with its ribs and lantern */
  const dome = (U, x, y, a, b, gilt, lan) => {
    let ribs = ''; for (const f of [-.72, -.38, 0, .38, .72]) ribs += `M${q(x + a * f)} ${q(y)}Q${q(x + a * f * .92)} ${q(y - b * .8)} ${x} ${q(y - b)}`;
    const t = y - b, z = lan || a / 38;
    return p(`M${q(x - a)} ${y}C${q(x - a)} ${q(y - b * .62)} ${q(x - a * .55)} ${q(t)} ${x} ${q(t)}S${q(x + a)} ${q(y - b * .62)} ${q(x + a)} ${y}z`, U(gilt ? 'gd' : 'cu')) + l(ribs, gilt ? 'gold3' : 'cu3', .9, op(.65)) +
      p(`M${q(x - a * .74)} ${q(y - 2)}C${q(x - a * .74)} ${q(y - b * .5)} ${q(x - a * .5)} ${q(y - b * .84)} ${q(x - a * .2)} ${q(y - b * .94)}C${q(x - a * .46)} ${q(y - b * .74)} ${q(x - a * .56)} ${q(y - b * .4)} ${q(x - a * .55)} ${q(y - 2)}z`, gilt ? 'gold0' : 'cu0', op(.5)) +
      R(x - 7 * z, t - 11 * z, 14 * z, 13 * z, U('drum')) + p(r(x - 4 * z, t - 9 * z, 2.4 * z, 9 * z) + r(x + 1.6 * z, t - 9 * z, 2.4 * z, 9 * z), 'lit2') + R(x - 8.4 * z, t - 13 * z, 16.8 * z, 2.4 * z, 'st0') +
      p(`M${q(x - 7 * z)} ${q(t - 13 * z)}a${q(7 * z)} ${q(8 * z)} 0 0 1 ${q(14 * z)} 0z`, U(gilt ? 'gd' : 'cu')) + l(`M${x} ${q(t - 21 * z)}v${q(-9 * z)}`, 'gold1', 1.6 * z) + p(el(x, t - 23 * z, 2 * z, 2 * z), 'gold1');
  };
  /* the drum a dome stands on, with its little arched windows */
  const drum = (U, x, y0, y1, a, n, lit) => {
    const xs = [...Array(n)].map((_, i) => { const t = -.84 + 1.68 * (i + .5) / n; return x + a * Math.sin(t * 1.35) / Math.sin(1.35) - 3; });
    return R(x - a, y0, 2 * a, y1 - y0, U('drum')) + wins(U, xs, [y0 + 8], 6, y1 - y0 - 15, lit, 1) + R(x - a - 3, y0 - 2, 2 * a + 6, 3, 'st0') + R(x - a - 1.5, y0 + 1, 2 * a + 3, 3, 'st3', op(.6)) + R(x - a - 3, y1 - 4, 2 * a + 6, 4, 'st1');
  };
  /* a hipped roof of slates */
  const hip = (U, x, y, w, h, d) => { const s = `M${x} ${y}L${x + d} ${y - h}H${x + w - d}L${x + w} ${y}z`; return p(s, U('roof')) + p(s, U('slate')) + p(`M${x + w - d} ${y - h}L${x + w} ${y}H${x + w - d * 1.5}z`, 'st4', op(.35)) + l(`M${x + d} ${y - h}H${x + w - d}`, 'st1', 1.6); };
  const chimney = (x, y, h) => R(x, y - h, 9, h, 'st2') + R(x + 6, y - h, 3, h, 'st4', op(.5)) + R(x - 1.5, y - h - 2, 12, 3, 'st0');
  const plinth = (x, w) => R(x, 322, w, 18, 'st2') + l(`M${x} 328.5H${x + w}M${x} 334.5H${x + w}`, 'st4', .6, op(.4)) + R(x - 1, 320, w + 2, 3, 'st0');

  /* ── the laboratory itself, in the pieces its five stages build ── */
  const LABP = {
    plinth: U => plinth(336, 288),
    hall: (U, lit) => wall(U, 344, 230, 272, 92) + wins(U, [353, 377, 401, 546, 570, 594], [242], 13, 28, lit, 1) + wins(U, [353, 377, 401, 546, 570, 594], [287], 13, 24, lit) + R(344, 279, 272, 2.6, 'st0', op(.8)) + R(344, 281.6, 272, 2, 'st3', op(.5)),
    cornice: U => cornice(U, 338, 222, 284) + rail(342, 212, 276),
    roof: U => hip(U, 350, 214, 260, 28, 34) + chimney(398, 192, 18),
    portico: (U, lit) => R(420, 240, 120, 82, 'st4', op(.62)) + `<path d="M467 322V291a13 13 0 0 1 26 0V322z" fill="${U(lit ? 'lit' : 'side')}" stroke="${c('st0')}" stroke-width="2.4"/>` + l('M480 280V322', 'st4', 1.2) +
      wins(U, [435, 513], [250, 290], 12, 24, lit) + cols([425, 447, 469, 491, 513, 535].map((x, i) => x + (i - 2.5) * .4), 238, 322, 8) +
      R(414, 226, 132, 12, 'st1') + R(414, 236, 132, 2.4, 'st3') + R(412, 224, 136, 3, 'st0') + pediment(408, 552, 225, 34) +
      p('M416 322h128v5h7v4.5h7v4.5h7v4h-170v-4h7v-4.5h7v-4.5h7z', 'st1') + l('M409 327.2H551M402 331.7H558M395 336.2H565', 'st3', 1, op(.75)) + R(398, 318, 14, 22, 'st2') + R(548, 318, 14, 22, 'st2') + R(396, 316, 18, 3, 'st0') + R(546, 316, 18, 3, 'st0'),
    lantern: (U, lit) => R(464, 170, 32, 18, U('drum')) + wins(U, [469, 477.5, 486], [173], 5, 10, lit, 1) + R(461, 168, 38, 3, 'st0') + dome(U, 480, 168, 17, 15, 0, .5),
    obs: U => R(560, 178, 34, 12, U('drum')) + R(557, 176, 40, 3, 'st0') + dome2(U, 577, 176, 17),
    mast: () => l('M366 198V128', 'wire', 1.8) + l('M358 142h16M360 152h12M362 162h8', 'wire', 1.3) + l('M366 160L350 204M366 160L382 204', 'wire', .6) + `<circle class="la-beacon" cx="366" cy="126" r="2.6" fill="${c('red')}"/>`
  };
  /* an observatory's round dome with its slit open and a telescope looking out */
  function dome2(U, x, y, a) { return p(`M${x - a} ${y}a${a} ${a} 0 0 1 ${2 * a} 0z`, U('cu')) + l(`M${q(x + a * .2)} ${q(y - a * .5)}L${q(x + a * .85)} ${q(y - a * 1.2)}`, 'st0', a * .15) + p(`M${q(x - a * .05)} ${y}V${q(y - a * .99)}Q${q(x + a * .3)} ${q(y - a * .97)} ${q(x + a * .42)} ${q(y - a * .9)}V${y}z`, 'gl', op(.75)) + l(`M${q(x + a * .2)} ${q(y - a * .5)}L${q(x + a * .55)} ${q(y - a * .9)}`, 'st0', a * .15); }
  const LABO = { plinth: 'M336 322H624V340H336z', hall: 'M344 230H616V322H344zM338 222H622V230H338z', roof: 'M350 214L384 186H576L610 214z', portico: 'M414 226H546M408 225L480 191L552 225zM425 238V322M447 238V322M469 238V322M491 238V322M513 238V322M535 238V322', lantern: 'M464 186V168a17 15 0 0 1 32 0V186', obs: 'M560 188V176a17 17 0 0 1 34 0V188', mast: 'M366 198V128M358 142h16' };
  const labo = (...a) => plan(Object.entries(LABO).filter(([n]) => !a.includes(n)).map(e => e[1]).join(''));

  /* ── what each institution adds: b its box, o its outline, d its drawing (gilt once it is the Eternal Academy) ── */
  const wing = (U, lit, m) => { const X = (x, w) => m ? 960 - x - w : x;
    return R(X(614, 172), 322, 172, 18, 'st2') + l(`M${X(614, 172)} 328.5h172M${X(614, 172)} 334.5h172`, 'st4', .6, op(.4)) + wall(U, X(616, 124), 256, 124, 66) + wins(U, [628, 651, 674, 697, 720].map(x => X(x, 12)).sort((a, b) => a - b), [266], 12, 18, lit, 1) + wins(U, [628, 651, 674, 697, 720].map(x => X(x, 12)).sort((a, b) => a - b), [295], 12, 17, lit) +
      cornice(U, X(614, 128), 249, 128, 9) + hip(U, X(616, 124), 250, 124, 20, 16) + chimney(X(690, 9), 236, 16) +
      /* the end bay, stepping forward under a gable of its own */
      R(X(738, 48), 320, 48, 20, 'st1') + wall(U, X(738, 48), 244, 48, 78) + wins(U, [X(755, 14)], [254], 14, 26, lit, 1) + wins(U, [X(755, 14)], [294], 14, 18, lit) + cols([X(741, 5) + 2.5, X(778, 5) + 2.5], 246, 320, 5) + cornice(U, X(734, 56), 236, 56, 9) + pediment(X(734, 56), X(734, 56) + 56, 237, 18); };
  const PARTS = {
    1: { b: [612, 214, 792, 340], o: 'M614 322H786V340H614zM616 256H740V322H616zM616 250L632 230H724L740 250zM738 244H786V322H738zM734 237L762 219L790 237z', d: (U, lit) => wing(U, lit) },
    2: { b: [168, 214, 348, 340], o: 'M174 322H346V340H174zM220 256H344V322H220zM220 250L236 230H328L344 250zM174 244H222V322H174zM170 237L198 219L226 237z', d: (U, lit) => wing(U, lit, 1) },
    /* over the hall while it is an Academy of Sciences */
    '2d': { b: [436, 84, 524, 190], o: 'M444 188V152H516V188M441 150H519M446 150a34 34 0 0 1 68 0', d: (U, lit) => R(438, 182, 84, 8, 'st1') + drum(U, 480, 152, 186, 37, 7, lit) + dome(U, 480, 151, 35, 34) },
    3: { b: [796, 84, 862, 340], o: 'M798 322H860V340H798zM802 168H856V322H802zM808 128H850V168H808zM816 104H842V128H816zM829 104V72', d: (U, lit) => {
      const w = [[806, 5], [817, 5], [828, 5], [839, 5], [847, 5]].map(a => a[0]);
      return R(798, 322, 62, 18, 'st2') + R(797, 320, 64, 3, 'st0') + wall(U, 802, 166, 54, 156) + wins(U, [808, 820, 832, 844], [174, 192, 210, 228, 246, 264, 282, 300], 7, 11, lit) + R(800, 163, 58, 4, 'st0') +
        wall(U, 808, 128, 42, 36) + wins(U, [814, 825.5, 837], [134, 148], 7, 10, lit) + R(806, 125, 46, 4, 'st0') + wall(U, 816, 106, 26, 20) + wins(U, [821, 831], [110], 6, 10, lit) + R(814, 103, 30, 4, 'st0') +
        l('M829 103V70M824 80h10M825.5 88h7', 'wire', 1.6) + `<circle class="la-beacon" cx="829" cy="68" r="2.6" fill="${c('red')}"/>` + p('M843 122a9 9 0 0 1 14-9z', 'st0') + l('M850 117l5 -7M848 122v4', 'st1', 1.2) + (w ? '' : ''); } },
    4: { b: [344, 40, 616, 340], o: 'M352 240H608V322M396 226L480 180L564 226zM408 186V152H552V186M420 150V130H540V150M418 130a62 62 0 0 1 124 0M352 240V322M380 240V322M408 240V322M436 240V322M464 240V322M496 240V322M524 240V322M552 240V322M580 240V322', d: (U, lit, gilt) =>
      R(404, 178, 152, 12, 'st1') + R(400, 175, 160, 4, 'st0') + drum(U, 480, 136, 178, 66, 11, lit) + dome(U, 480, 135, 61, 62, gilt, 1.05) +
      /* the colonnade, the whole front long */
      R(346, 240, 268, 82, 'st4', op(.5)) + wins(U, [364, 392, 420, 527, 555, 583], [252, 290], 13, 24, lit) + `<path d="M464 322V284a16 16 0 0 1 32 0V322z" fill="${U(lit ? 'lit' : 'side')}" stroke="${c('st0')}" stroke-width="2.6"/>` + l('M480 270V322', 'st4', 1.2) +
      cols([351, 379, 407, 435, 460, 500, 525, 553, 581, 609], 240, 322, 9) + R(342, 226, 276, 14, 'st1') + l('M348 233H612', gilt ? 'gold1' : 'st3', gilt ? 2 : 1, op(.8)) + R(342, 238, 276, 2.4, 'st3') + R(338, 222, 284, 4, 'st0') + pediment(392, 568, 224, 44, gilt) +
      p('M342 322h276v5h7v4.5h7v4.5h7v4h-318v-4h7v-4.5h7v-4.5h7z', 'st1') + l('M335 327.2H625M328 331.7H632M321 336.2H639', 'st3', 1, op(.75)) },
    5: { b: [30, 214, 156, 340], o: 'M34 322H152V340H34zM42 284H144V322H42zM60 262H126V284H60zM60 260a33 33 0 0 1 66 0', d: (U, lit, gilt) =>
      R(34, 322, 118, 18, 'st2') + R(33, 320, 120, 3, 'st0') + wall(U, 42, 286, 102, 34) + wins(U, [50, 68, 104, 122], [293], 13, 20, lit, 1) + `<path d="M86 320V303a7 7 0 0 1 14 0V320z" fill="${U(lit ? 'lit' : 'side')}" stroke="${c('st0')}" stroke-width="1.8"/>` + cornice(U, 38, 279, 110, 8) + rail(44, 270, 98) +
      R(60, 260, 66, 20, U('drum')) + wins(U, [66, 79, 101, 114], [265], 6, 11, lit, 1) + R(56, 257, 74, 4, gilt ? 'gold1' : 'st0') + dome2(U, 93, 257, 33) },
    6: { b: [860, 236, 956, 340], o: 'M864 326H952V340H864zM866 326V290a42 42 0 0 1 84 0V326zM887 326V254M908 326V248M929 326V254', d: (U, lit) =>
      `<path d="M866 326V290a42 42 0 0 1 84 0V326z" fill="${U('glass')}" stroke="${c('cu1')}" stroke-width="2"/>` + (lit ? p(el(908, 312, 38, 26), U('lamp')) : '') +
      p('M880 326c-2-14-10-14-8-24 8 2 10 10 10 16 2-14 0-22 8-28 6 10 0 20-2 36zM924 326c0-12-4-22 4-32 8 8 4 18 2 24 4-8 8-10 12-10 0 10-8 10-10 18z', 'tr2') +
      l('M887 326V254M908 326V248M929 326V254M866 308H950M866 290H950M874 270H942', 'cu1', 1.1, op(.8)) + l('M876 316L904 262M912 300L934 262', 'st0', 2, op(.35)) + R(862, 326, 92, 14, 'st2') + R(861, 324, 94, 3, 'st0') + `<path d="M900 326V308h16v18z" fill="${c('gl')}" stroke="${c('cu1')}" stroke-width="1.4"/>` },
    7: { b: [146, 34, 200, 340], o: 'M150 132H192V340H150zM146 126H196V132H146zM154 92H188V126H154zM150 92L171 40L192 92z', d: (U, lit, gilt) =>
      wall(U, 150, 132, 42, 208) + wins(U, [160, 175], [186, 212, 238], 7, 15, lit, 1) + l('M150 176H192M150 232H192', 'st0', 2) + `<circle cx="171" cy="156" r="14" fill="${c('st0')}"/><circle cx="171" cy="156" r="11.5" fill="${lit ? U('lit') : c('st2')}" stroke="${gilt ? c('gold1') : c('st4')}" stroke-width="1.4"/>` + l('M171 156V148M171 156l5.5 3', 'st4', 1.7) + l('M171 146.5v1.5M171 164v1.5M161.5 156h1.5M179 156h1.5', 'st4', 1.2) +
      cornice(U, 145, 124, 52, 10) + R(153, 94, 36, 30, U('drum')) + p('M158 124V106a5 5 0 0 1 10 0V124zM174 124V106a5 5 0 0 1 10 0V124z', 'gl') + p('M168.5 116a2.5 3 0 0 1 5 0l1.5 4h-8z', 'gold2') + R(149, 90, 44, 4, 'st0') + p('M150 90L171 40L192 90z', U(gilt ? 'gd' : 'roof')) + p('M171 40L192 90H176z', 'st4', op(.3)) + l('M171 42V28', 'gold1', 1.8) + p(el(171, 30, 2.4, 2.4), 'gold1') },
    /* the golden statue in its pool, before the steps */
    8: { b: [380, 352, 580, 440], o: 'M390 416a90 18 0 1 0 180 0a90 18 0 1 0 -180 0zM468 414V384H492V414zM480 384V346', d: U =>
      p(el(480, 416, 98, 21), 'st1') + p(el(480, 414, 98, 20), 'st0') + p(el(480, 415, 90, 17), U('water')) + l('M420 414q12-3 24 0t24 0M500 422q12-3 24 0t24 0M432 422q8-2 16 0', 'st0', 1, op(.4)) +
      `<g class="la-jets">${l('M440 414q4-30 14-32M440 414q-4-30-14-32M520 414q4-30 14-32M520 414q-4-30-14-32M440 414v-36M520 414v-36', 'wa0', 1.6, 'stroke-linecap="round" ' + op(.75))}</g>` +
      R(466, 412, 28, 6, 'st1') + R(470, 386, 20, 27, U('drum')) + R(467, 383, 26, 4, 'st0') +
      p('M473 383c1-10 3-16 4-21-3-3-7-3-9-9 4 3 8 3 10 3l0-3a3.4 3.4 0 1 1 4.5 0l0 3c3-1 6-6 6-14l2 0c1 9-2 15-6 19 2 7 3 14 3.5 22z', U('gd')) + p(el(489.5, 338, 4, 4.5), 'lit1') + p(el(489.5, 338, 13, 13), U('lamp')) }
  };

  /* ── the land about it ── */
  /* a tree of three tones, seeded by where it stands; a cypress */
  const tree = (x, y, s) => {
    const R1 = rnd(Math.round(x * 31 + y)), bl = (dx, dy, n, a, z) => { let d = ''; for (let i = 0; i < n; i++) { const t = i / n * 6.283 + R1(); d += el(x + (dx + Math.cos(t) * a) * s, y + (dy + Math.sin(t) * a * .8) * s, z * s * (.8 + R1() * .4), z * s * (.75 + R1() * .35)); } return d; };
    return p(el(x + 6 * s, y, 20 * s, 3.2 * s), 'sh', op(.3)) + l(`M${x} ${y}V${q(y - 22 * s)}M${x} ${q(y - 13 * s)}l${q(7 * s)} ${q(-9 * s)}M${x} ${q(y - 11 * s)}l${q(-7 * s)} ${q(-8 * s)}`, 'bark', 2.8 * s) +
      p(bl(0, -36, 7, 11, 10) + el(x, y - 36 * s, 15 * s, 13 * s), 'tr3') + p(bl(-3, -39, 6, 8.5, 7) + el(x - 3 * s, y - 39 * s, 9 * s, 8 * s), 'tr2') + p(bl(-6, -44, 5, 6, 3.6), 'tr1', op(.85));
  };
  const cypress = (x, y, h) => { const w = h * .13; return p(el(x + 4, y, w * 1.3, 2), 'sh', op(.3)) + p(`M${x} ${y}C${q(x - w * 1.5)} ${q(y - h * .16)} ${q(x - w)} ${q(y - h * .66)} ${x} ${q(y - h)}C${q(x + w)} ${q(y - h * .66)} ${q(x + w * 1.5)} ${q(y - h * .16)} ${x} ${y}z`, 'tr3') + p(`M${x} ${q(y - 3)}C${q(x - w * 1.3)} ${q(y - h * .18)} ${q(x - w * .9)} ${q(y - h * .62)} ${x} ${q(y - h * .96)}C${q(x - w * .3)} ${q(y - h * .6)} ${q(x - w * .2)} ${q(y - h * .3)} ${x} ${q(y - 3)}z`, 'tr2'); };
  const bush = (x, y, w, h, seed) => {
    const R1 = rnd(seed), env = t => Math.sin(Math.PI * clamp(t, 0, 1)) ** .6; let d = '', e = '', g = '';
    for (let i = 0, n = Math.round(w / 9); i <= n; i++) { const t = i / n, z = h * (.2 + R1() * .1), cx = x + w * t, cy = y - h * env(t) * (.6 + R1() * .3); d += el(cx, cy, z, z) + r(cx - z, cy, 2 * z, y - cy); e += el(cx - z * .2, cy - z * .1 + R1() * 6, z * .7, z * .62); if (R1() < .8) g += el(cx - z * .4, cy - z * .35 + R1() * 9, z * .26, z * .2); }
    return p(d, 'tr3') + p(e, 'tr2') + p(g, 'tr1', op(.75));
  };
  const balus = (x0, x1, m) => { const w = x1 - x0, px = m ? x0 : x1 - 20; return R(x0, 436, w, 24, 'sh', op(.35)) + l(`M${x0} 444H${x1}`, 'st3', 17, 'stroke-dasharray="5 6"') + l(`M${x0 + 1.4} 444H${x1}`, 'st1', 17, 'stroke-dasharray="1.6 9.4"') + R(x0, 431, w, 5, 'st1') + R(x0, 430, w, 1.6, 'st0') + R(x0, 452, w, 8, 'st2') + R(px, 426, 20, 34, 'st2') + R(px, 426, 5, 34, 'st1') + R(px - 3, 423, 26, 4, 'st0') + p(el(px + 10, 415, 7.5, 7.5), 'st1') + p(el(px + 7.6, 412.4, 3, 2.6), 'st0'); };
  const hedge = (x, w) => R(x, 334, w, 9, 'tr3') + R(x, 332.5, w, 5, 'tr2') + l(`M${x + 1} 333H${x + w - 1}`, 'tr1', 1.4, 'stroke-dasharray="3 2" ' + op(.7));
  const lamp = (U, x, y, on, s) => { const h = 34 * s; return l(`M${x} ${y}V${q(y - h)}`, 'st4', 1.8 * s) + R(x - 3 * s, y - 2 * s, 6 * s, 2 * s, 'st4') + (on ? p(el(x, y - h - 3 * s, 17 * s, 17 * s), U('lamp')) : '') + p(`M${q(x - 2.6 * s)} ${q(y - h)}h${q(5.2 * s)}l${q(1 * s)} ${q(-6 * s)}h${q(-7.2 * s)}z`, on ? 'lit1' : 'gl') + p(`M${q(x - 4.2 * s)} ${q(y - h - 6 * s)}h${q(8.4 * s)}l${q(-4.2 * s)} ${q(-3.6 * s)}z`, 'st4'); };
  /* people: a scientist in a white coat, a builder in a hard hat, a guest, a soldier */
  const PF = { sci: ['st0', 'skin', ''], man: ['pe1', 'skin', ''], red: ['pe2', 'skin', ''], gold: ['pe3', 'skin', ''], bld: ['hi', 'skin', 'hat'], foe: ['red', 'skin', 'cap'] };
  const person = (x, y, k, s) => { const [f, h, t] = PF[k] || PF.man; s = s || 1; return `<g class="la-p la-${k}" transform="translate(${q(x)} ${q(y)}) scale(${s})">` + p(el(2, 0, 5, 1.2), 'sh', op(.35)) + l('M-1.5 -5V0M1.5 -5V0', 'st4', 1.6) + p('M-2.8 -5L-2.4 -12.4Q0 -14 2.4 -12.4L2.8 -5z', f) + p(el(0, -15, 2, 2.2), h) + (t === 'hat' ? p('M-3 -15.6a3 3 0 0 1 6 0z', 'gold1') : t === 'cap' ? p('M-2.6 -15.8h5.2v-2h-5.2z', 'st4') + l('M3 -14V-4', 'st4', 1.2) : '') + '</g>'; };

  /* what lies behind it, by the kind of site: 0 the university quarter, 1 the coast, 2 the hills */
  const line = (y, amp, seed, n) => { const R1 = rnd(seed); let d = `M-10 ${GY + 20}V${y}`, py = y; for (let i = 1; i <= n; i++) { const w = 980 / n, x = -10 + i * w, ny = y - amp * (R1() * 1.5 - .5); d += `C${q(x - w * .6)} ${q(py)} ${q(x - w * .4)} ${q(ny)} ${q(x)} ${q(ny)}`; py = ny; } return d + `V${GY + 20}z`; };
  const town = (seed, x0, x1, y, k) => { const R1 = rnd(seed); let d = '', w = ''; for (let x = x0; x < x1;) { const a = 12 + R1() * 20, h = (10 + R1() * 24) * k; d += r(x, y - h, a, h + 30); if (R1() < .5) d += `M${q(x - 1)} ${q(y - h)}l${q(a / 2 + 1)} ${q(-6 - R1() * 5)}l${q(a / 2 + 1)} ${q(6)}z`; else if (R1() < .3) d += `M${q(x + a / 2 - 3)} ${q(y - h)}v-16l3 -9l3 9v16z`; for (let j = 0; j < 2; j++) if (R1() < .7) w += r(x + 3 + R1() * (a - 8), y - h + 5 + j * 7, 2, 2.6); x += a + R1() * 5; } return [d, w]; };
  function land(U, site, v, left) {
    const z = v[2] / 960, mx = v[0] + v[2] * (left ? .17 : v[2] < 750 ? .87 : .7), my = v[1] + v[2] * HW * .2;
    let h = `<rect width="960" height="460" fill="${U('sky')}"/>`;
    let s1 = '', s2 = ''; const R1 = rnd(77); for (let i = 0; i < 70; i++) { const x = R1() * 960, y = R1() * 210, z = R1(); if (i % 6) s1 += el(x, y, .5 + z * .5, .5 + z * .5); else s2 += el(x, y, 1.3, 1.3); }
    h += `<g class="la-night">${p(s1, 'star', op(.55))}${p(s2, 'star', op(.9))}${p(el(mx, my, 82 * z, 82 * z), U('sun'), op(.5))}${p(el(mx, my, 18 * z, 18 * z), 'moon')}${p(el(mx - 6 * z, my - 5 * z, 4 * z, 3 * z) + el(mx + 6 * z, my + 5 * z, 5 * z, 4 * z) + el(mx + 3 * z, my - 8 * z, 2.4 * z, 2 * z), 'sky3', op(.35))}</g>`;
    h += `<g class="la-day">${p(el(mx, my, 150 * z, 150 * z), U('sun'))}${l('M288 128q5-5 9 0q4-5 9 0M318 142q4-4 7 0q3-4 7 0M270 148q3-3 6 0q3-3 6 0', 'st4', 1.3, op(.6))}</g>`;
    h += p('M40 152q14-20 40-13q14-24 46-14q30-8 38 14q26-2 30 13zM560 70q12-16 34-10q16-20 42-9q24-5 30 9q20 0 24 10zM250 74q10-10 26-6q14-14 36-6q22-2 26 12zM800 172q12-16 36-10q14-18 40-8q26-4 30 10q18-2 22 8z', 'cloud', op(c('clo')));
    if (site === 2) h += p('M-10 360V262L60 196L104 232L176 150L238 226L300 188L372 252L452 196L520 246L606 158L664 218L716 184L792 250L858 182L970 262V360z', 'far') + p('M176 150L196 174L182 180L170 172L158 180L150 180zM606 158L624 178L610 184L600 176L586 180zM60 196L72 206L60 210L50 206zM858 182L874 194L860 198L846 194z', 'st0', op(.5)) + p(line(272, 34, 21, 7), 'mid');
    else if (site === 1) { h += p(line(262, 20, 9, 6), 'far') + `<rect x="-10" y="272" width="980" height="80" fill="${U('water')}"/>` + l('M20 286h60M130 296h90M250 282h46M690 284h70M790 296h110M860 282h60M640 300h40', 'wa0', 1.4, op(.5)) + p('M112 282l22-26v26zM138 282v-32l20 32zM106 284h56l-8 7h-40zM880 280l12-15v15zM895 280v-19l12 19zM877 281h33l-5 4h-24z', 'st0', op(.85)) + p('M-10 350V300C40 292 80 300 120 312S220 322 260 330V350zM970 350V286C930 282 900 300 860 306S760 320 720 330V350z', 'near') + p('M38 298l3-46h10l3 46z', 'st1') + p('M41.5 246h9v6h-9zM40 246l6-7l6 7z', 'red') + p(el(46, 249, 16, 16), U('lamp')); }
    else { const [d, w] = town(5, 30, 250, 262, 1), [d2, w2] = town(12, 700, 930, 262, 1); h += p(line(250, 34, 3, 6), 'far') + p(d + d2 + 'M296 290v-62h4v-10l3 5l3-5l3 5l3-5l3 5v72zM648 290v-40l9-22l9 22v40z', 'mid') + p(w + w2, 'lit2', op(.55)); }
    h += `<rect x="-10" y="210" width="980" height="130" fill="${U('mist')}"/>`;
    if (site !== 1) h += p(line(304, 16, 31, 9), 'near');
    /* the wood along the foot of the hills */
    let wd = `M-10 345V322`; const R2 = rnd(8); for (let x = -10; x < 970;) { const a = 10 + R2() * 14; wd += `q${q(a / 2)} ${q(-9 - R2() * 9)} ${q(a)} 0`; x += a; } h += p(wd + 'V345z', 'tr3', op(.75));
    for (const [x, z] of [[214, 46], [226, 34], [748, 42], [760, 54], [772, 36], [22, 40], [934, 44]]) h += cypress(x, 326, z);
    return h + `<rect x="-10" y="332" width="980" height="130" fill="${U('grass')}"/>` + l('M-10 332.5H970', 'tr1', 1, op(.4));
  }
  /* the grounds, better kept as the institution grows */
  function grounds(U, L, lit) {
    const w = L >= 4 ? 150 : 70;
    let h = p(`M${480 - w} 340H${480 + w}L${480 + w + 34} 352H${480 - w - 34}z`, U('path')) + p('M458 346H502L570 462H390z', U('path')) + l('M455 356H505M450 366H510M444 378H516M437 392H523M428 409H532M417 430H543', 'pa3', 1, op(.55)) + l('M458 346L390 462M502 346L570 462', 'st1', 1.8, op(.6));
    if (L >= 1) h += p('M502 352C620 350 700 352 960 366V376C720 360 620 360 508 362z', U('path'), op(.8));
    if (L >= 2) h += p('M458 352C340 350 260 352 0 366V376C240 360 340 360 452 362z', U('path'), op(.8));
    if (L >= 4) h += p(el(480, 418, 130, 27), U('path')) + l(el(480, 418, 112, 21), 'pa3', 1, op(.5));
    /* mown lawns, and beds of flowers from the Research Institute of the world on */
    if (L >= 3) h += p('M0 392H330L306 408H0zM654 408L630 392H960V408zM0 424H282L262 440H0zM698 440L678 424H960V440z', 'gr1', op(.35));
    if (L >= 5) for (const x of [150, 810]) h += p(el(x, 402, 74, 13), 'tr3') + p(el(x, 400, 72, 11.5), 'tr2') + p(el(x, 400, 50, 7), U('grass')) + p([...Array(26)].map((_, i) => { const t = i / 26 * 6.283; return el(x + Math.cos(t) * 61, 399.5 + Math.sin(t) * 9, 2, 1.7); }).join(''), x < 480 ? 'red' : 'gold1');
    return h;
  }

  /* ── the builders ── */
  /* a scaffold: uprights, boards, braces, a ladder and a net over part of it */
  const scaf = (x0, y0, x1, y1) => {
    const n = Math.max(2, Math.round((x1 - x0) / 26)), w = (x1 - x0) / n; let up = '', bd = '', br = '';
    for (let i = 0; i <= n; i++) up += `M${q(x0 + i * w)} ${y1}V${q(y0 - 6)}`;
    for (let y = y1 - 20; y > y0 - 1; y -= 20) bd += r(x0 - 4, y, x1 - x0 + 8, 2);
    for (let i = 0; i < n; i += 2) for (let y = y1; y - 20 > y0 - 1; y -= 40) br += `M${q(x0 + i * w)} ${q(y)}L${q(x0 + (i + 1) * w)} ${q(y - 20)}`;
    const lx = x0 + w * .3; let ld = `M${q(lx)} ${y1}V${q(Math.max(y0, y1 - 40))}M${q(lx + 6)} ${y1}V${q(Math.max(y0, y1 - 40))}`; for (let y = y1 - 4; y > Math.max(y0, y1 - 40); y -= 5) ld += `M${q(lx)} ${q(y)}h6`;
    return `<g class="la-scaf">` + (y1 - y0 > 44 ? R(x0 + w, y1 - 40, w * Math.max(1, n >> 1), 20, 'net', op(.35)) : '') + l(br, 'gold2', 1, op(.7)) + l(up, 'gold2', 1.8) + p(bd, 'gold1') + l(ld, 'st0', 1, op(.8)) + '</g>';
  };
  /* what is built of a part so far: cut off along a line of half-laid courses, over its plan */
  const rise = (k, name, box, body, plan, f, y0) => {
    const [x0, t, x1, b] = box, top = b - (b - t) * clamp(f, 0, 1), n = Math.max(4, Math.round((x1 - x0) / 14)), w = (x1 - x0 + 8) / n;
    let d = `M${x0 - 4} ${b + 4}`; for (let i = 0; i < n; i++) { const y = f >= 1 ? t - 4 : top + [0, 5, 10, 5, 0, 10][i % 6]; d += `V${q(y)}H${q(x0 - 4 + (i + 1) * w)}`; }
    return plan + `<clipPath id="${k}${name}"><path d="${d}V${b + 4}z"/></clipPath><g clip-path="url(#${k}${name})">${body}</g>`;
  };
  const plan = d => `<path class="la-plan" d="${d}" fill="${c('plan')}" fill-opacity=".07" stroke="${c('plan')}" stroke-width="1.2" stroke-dasharray="5 4" stroke-linejoin="round"/>`;
  /* the tower crane: its mast at mx, its jib reaching over tx, its load hanging to ty */
  const crane = (mx, tx, ty, top) => {
    const dir = tx < mx ? -1 : 1, j = tx + dir * 74, cj = mx - dir * 62, a = Math.min(j, cj), b = Math.max(j, cj); let m = '', z = '';
    for (let y = GY; y > top + 6; y -= 13) m += `M${mx - 6} ${q(y)}L${mx + 6} ${q(y - 13)}M${mx - 6} ${q(y - 13)}h12`;
    for (let x = a, i = 0; x < b - 1; x += 11, i++) z += `${i ? 'L' : 'M'}${q(x)} ${i % 2 ? top - 9 : top}`;
    return `<g class="la-crane">` + l(`M${mx - 6} ${GY}V${top}M${mx + 6} ${GY}V${top}`, 'gold1', 2) + l(m, 'gold2', 1.2) + l(`M${a} ${top}H${b}M${a + 6} ${top - 9}H${b - 6}`, 'gold1', 1.8) + l(z, 'gold2', 1) + l(`M${mx - 6} ${top - 9}L${mx} ${top - 34}L${mx + 6} ${top - 9}`, 'gold1', 1.8) + l(`M${mx} ${top - 34}L${q(tx)} ${top - 9}M${mx} ${top - 34}L${cj + dir * 8} ${top - 9}`, 'wire', .9) +
      R(dir > 0 ? mx + 5 : mx - 19, top + 2, 14, 14, 'gold1') + R(dir > 0 ? mx + 10 : mx - 17, top + 4, 7, 6, 'gl') + R(Math.min(cj, cj + dir * 20), top - 2, 20, 15, 'st3') + R(mx - 14, GY - 6, 28, 6, 'st3') +
      `<g class="la-trol"><g transform="translate(${q(tx)} 0)">${R(-7, top, 14, 5, 'st3')}<g class="la-load">${l(`M0 ${top + 5}V${ty}M0 ${ty}L-19 ${ty + 13}M0 ${ty}L19 ${ty + 13}`, 'wire', 1)}${R(-24, ty + 13, 48, 6, 'gold2')}${R(-24, ty + 13, 48, 2, 'gold1')}</g></g></g></g>`;
  };
  const crate = (x, y, s) => R(x, y - s, s, s, 'wood') + l(`M${x} ${y - s}h${s}v${s}h${-s}zM${x} ${y - s}l${s} ${s}M${x + s} ${y - s}l${-s} ${s}`, 'wood2', 1);
  const lorry = (x, y) => `<g transform="translate(${x} ${y})">` + p(el(4, 1, 48, 3), 'sh', op(.35)) + R(-42, -32, 52, 24, 'wood') + l('M-42 -24H10M-42 -16H10M-29 -32v24M-16 -32v24M-3 -32v24', 'wood2', 1) + p('M12 -8V-28H26Q32 -28 34 -20L42 -17V-8z', 'red') + p('M18 -25H26Q29 -25 30.5 -18H18z', 'gl') + R(-44, -9, 88, 4, 'st4') + p(el(-28, -4, 6, 6) + el(-13, -4, 6, 6) + el(28, -4, 6, 6), 'tyre') + p(el(-28, -4, 2.4, 2.4) + el(-13, -4, 2.4, 2.4) + el(28, -4, 2.4, 2.4), 'st1') + p(el(42, -12, 2, 2), 'lit1') + '</g>';
  /* a digger, its arm over the ground to its left */
  const digger = (x, y) => `<g transform="translate(${x} ${y})">` + p(el(0, 1, 34, 3), 'sh', op(.35)) + p('M-22 -8h44a4.5 4.5 0 0 1 0 8h-44a4.5 4.5 0 0 1 0 -8z', 'tyre') + p(el(-20, -4, 2.4, 2.4) + el(-7, -4, 2.4, 2.4) + el(7, -4, 2.4, 2.4) + el(20, -4, 2.4, 2.4), 'st2') + p('M-18 -9V-24H22Q26 -20 26 -9z', 'gold1') + R(8, -22, 16, 11, 'gold2') + p('M-18 -24V-40H0L6 -24z', 'gold1') + p('M-14 -26V-37H-2L2 -26z', 'gl') + `<g class="la-dig">` + l('M-16 -18L-44 -46L-62 -20', 'gold2', 5, 'stroke-linejoin="round"') + l('M-16 -18L-44 -46L-62 -20', 'gold1', 2.4, 'stroke-linejoin="round"') + p('M-68 -20h12l-2 12h-11l-5 -5z', 'st3') + '</g></g>';
  const hoarding = (x0, n) => { let a = '', b = ''; for (let i = 0; i < n; i++) (i % 2 ? (b += r(x0 + i * 24, 318, 24, 24)) : (a += r(x0 + i * 24, 318, 24, 24))); return n < 1 ? '' : p(a, 'hd1') + (b ? p(b, 'hd2') : '') + R(x0 - 1, 316, n * 24 + 2, 2.6, 'st1') + l(`M${x0} 336H${x0 + n * 24}`, 'gold1', 2.6, 'stroke-dasharray="7 7"'); };
  const heap = (x, y, w, h, f) => p(`M${x - w} ${y}Q${q(x - w * .5)} ${q(y - h * .9)} ${x} ${y - h}Q${q(x + w * .45)} ${q(y - h * .75)} ${x + w} ${y}z`, f) + p(`M${x - w} ${y}Q${q(x - w * .5)} ${q(y - h * .9)} ${x} ${y - h}Q${q(x - w * .1)} ${q(y - h * .4)} ${q(x - w * .3)} ${y}z`, 'st1', op(.22));

  /* ── flags: the nation's own, an enemy's, other nations' ── */
  const flagOf = S => { if (S._fl !== undefined) return S._fl; let u = ''; try { const s = S.nat && S.nat.flag ? flagSVG(S.nat.flag, '') : ''; if (s) u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')); } catch (e) { u = ''; } return S._fl = u; };
  const flag = (S, x, y, t, w) => { const h = q(w * .64), u = S.lost ? '' : flagOf(S);
    return l(`M${x} ${y}V${t - 3}`, 'wire', 1.8) + p(el(x, t - 4, 2, 2), 'gold1') + `<g class="la-flag${S.lost ? ' enemy' : ''}">` + (u ? `<image href="${u}" x="${x + 1}" y="${t}" width="${w}" height="${h}" preserveAspectRatio="none"/>` : R(x + 1, t, w, h, S.lost ? 'red' : 'cu1') + (S.lost ? l(`M${x + 1} ${t}l${w} ${h}M${x + 1 + w} ${t}l${-w} ${h}`, 'st4', 2) : '')) + '</g>'; };
  const guests = [['fl1', 290], ['fl2', 322], ['fl3', 354], ['fl4', 606], ['fl5', 638], ['fl6', 670]].map(([f, x], i) => p(el(x + 3, 420, 7, 1.6), 'sh', op(.3)) + l(`M${x} 420V366`, 'wire', 1.8) + p(el(x, 365, 2, 2), 'gold1') + `<g class="la-flag">${R(x + 1, 368, 22, 14, f)}${i % 2 ? R(x + 1, 372.7, 22, 4.6, 'st0') : R(x + 7, 368, 5, 14, 'st0')}</g>`).join('');
  const burst = (x, y, z, f) => { let d = ''; for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283, a = z * (i % 2 ? .62 : 1); d += `M${q(x + Math.cos(t) * a * .35)} ${q(y + Math.sin(t) * a * .35)}L${q(x + Math.cos(t) * a)} ${q(y + Math.sin(t) * a)}`; } return l(d, f, 1.8, 'stroke-linecap="round"'); };

  /* ── the view: [x, y, width], the height by the sheet's shape; closer in while it is small ── */
  const VIEW = [[196, 104, 568], [204, 78, 640], [112, 46, 736], [104, 10, 830], [0, 0, 960]], SITE = [158, 64, 644], HW = 460 / 960;
  const viewBox = S => S.plan || S.ruin || !S.open ? SITE : VIEW[Math.min(4, Math.max(S.l || 0, S.xl || 0))];
  const viewOf = S => { const v = viewBox(S); return `${v[0]} ${v[1]} ${v[2]} ${q(v[2] * HW)}`; };

  /* the picture's inside; want(box) tells whether a part shows in the crop (the small pictures leave out the rest) */
  function inside(S, k, want) {
    const U = n => `url(#${k}${n})`, H = [], add = (...a) => H.push(...a), st = S.st | 0, f = clamp(S.f || 0, 0, 1), L = S.open ? S.l | 0 : 0, X = S.open ? S.xl | 0 : 0, xf = S.xf || 0, lit = !!(S.open && !S.lost), gilt = L >= 8, see = want || (() => true), P = LABP;
    const v = viewBox(S);
    add(`<defs>${paints(k)}</defs>`, land(U, S.site | 0, S.v || v, !S.open && !S.ruin));
    const busy = !S.plan && !S.ruin && (!S.open && st < 4 || X > 0);
    if (!S.open) add(p('M330 346C300 340 660 340 630 346C700 352 740 366 700 372S250 374 250 366S262 350 330 346z', 'earth'));
    if (S.ruin) {
      add(labo('plinth'), plinth(336, 288), `<clipPath id="${k}rn"><path d="M340 322V262l10 8 9-22 14 16 12-10 9 26 12-8 6 50zM546 322V270l12-14 10 20 12-34 14 18 12-12 14 22V322z"/></clipPath><g clip-path="url(#${k}rn)">${P.hall(U, false)}${R(340, 222, 284, 100, 'sh', op(.3))}</g>`,
        cols([425, 535], 268, 322, 8), p('M446 322l58-18 3 8-52 16zM512 318l40 6-1 7-40-6z', 'st1') + p('M446 322l58-18 1 3-57 18z', 'st0'),
        heap(404, 342, 34, 16, 'st3'), heap(560, 343, 44, 20, 'st3'), heap(486, 344, 30, 10, 'st2'), p([[380, 344], [398, 338], [452, 347], [520, 345], [590, 340], [606, 347], [350, 346], [436, 338], [548, 332]].map(([x, y]) => `M${x} ${y}l7-6 8 2 3 5-5 3z`).join(''), 'st1'),
        `<g class="la-smoke">${l('M388 252c-14-18 14-28 0-48s12-30 2-50M572 236c-12-16 12-26 0-44s12-28 0-46', 'st3', 9, 'stroke-linecap="round" ' + op(.35))}</g>`, l('M300 350H660', 'red', 3, 'stroke-dasharray="10 7"'), l([300, 390, 480, 570, 660].map(x => `M${x} 356V338`).join(''), 'st1', 2));
      return H.join('');
    }
    if (S.plan) {
      const pegs = [336, 408, 480, 552, 624];
      add(labo(), l('M336 336H624', 'red', 2, 'stroke-dasharray="8 6"'), l(pegs.map(x => `M${x} 346V328`).join(''), 'wood', 3), p(pegs.map(x => `M${x} 328l10 3-10 4z`).join(''), 'red'), tree(262, 346, 1.2), tree(706, 348, 1.3),
        l('M660 350l7-26 7 26M667 324v26', 'st1', 1.6) + R(661, 316, 13, 8, 'gold1'), person(684, 351, 'bld', 1.3), person(300, 352, 'sci', 1.3), person(316, 354, 'man', 1.3));
      return H.join('');
    }
    /* the clock tower stands behind the west wing, the research tower beside the east one */
    const part = (lv, id, box) => { const D = PARTS[id || lv]; if (!see(D.b)) return; if (L >= lv) add(D.d(U, lit, gilt)); else if (X === lv) add(rise(k, 'r' + (id || lv), D.b, D.d(U, false, false), plan(D.o), xf)); };
    if (S.open) { part(7); part(3); part(1); part(2); part(5); part(6); }
    /* ── the laboratory ── */
    if (S.open || st >= 4) {
      if (S.open && L < 4) { if (L < 2) add(P.lantern(U, lit)); else part(2, '2d'); if (X === 2) part(2, '2d'); }
      const grand = L >= 4;
      if (!grand && !(L >= 2) && !S.open) add(P.lantern(U, lit));
      add(P.plinth(U), P.roof(U), P.obs(U), P.mast(U));
      if (!grand) add(P.hall(U, lit), P.cornice(U), P.portico(U, lit)); else { add(P.hall(U, lit), P.cornice(U)); part(4); }
      if (X === 4) part(4);
    } else {
      add(st < 2 ? labo() : st < 3 ? labo('plinth') : labo('plinth', 'hall', f > .1 && 'roof', f > .3 && 'portico', f > .5 && 'lantern', f > .68 && 'obs', f > .86 && 'mast'));
      if (st === 0) {
        /* the old warehouse comes down as the site is cleared */
        const g = clamp(1 - f / .6, 0, 1);
        if (g > 0) add(rise(k, 'wh', [420, 232, 560, 342], p('M424 342V262L446 246V262L470 246V262L494 246V262L518 246V262L542 246V262H556V342z', 'brick') + R(424, 262, 132, 80, U('brick')) + p([434, 462, 490, 518].map(x => r(x, 274, 16, 14) + r(x, 304, 16, 14)).join(''), 'gl') + l('M434 274l16 14M490 318l16-14', 'st1', 1) + R(474, 316, 24, 26, 'st4'), '', g), heap(404, 344, 34, 7 + 13 * (1 - g), 'brick'), heap(576, 345, 30, 5 + 14 * (1 - g), 'brick'));
        if (f > .55) add(l('M344 338H616', 'red', 2, 'stroke-dasharray="8 6"') + l([344, 412, 480, 548, 616].map(x => `M${x} 346V328`).join(''), 'wood', 3));
        add(digger(g > .3 ? 636 : 600, 354), heap(518, 356, 40 * clamp(f + .3, 0, 1), 18 * clamp(f + .2, 0, 1), 'earth2'), person(384, 356, 'bld', 1.2), person(396, 358, 'bld', 1.2));
      }
      if (st === 1) {
        add(p('M326 342l12 13h284l12-13z', 'earth2') + l('M326 342l12 13h284l12-13', 'st4', 1.4, op(.6)), rise(k, 'pl', [336, 318, 624, 342], P.plinth(U), '', f));
        let rb = ''; for (let x = 346; x < 620; x += 12) rb += `M${x} ${q(342 - 22 * f)}v-13`; add(l(rb, 'st4', 1.6), l(`M344 ${q(336 - 22 * f)}H616`, 'st4', 1), heap(702, 354, 34, 19, 'sand'), heap(300, 352, 28, 14, 'earth2'),
          `<g transform="translate(752 360)">${p('M-14 0l5-14M14 0l-5-14', 'st4')}${l('M-13 0L-6 -14M13 0L6 -14', 'st4', 2.4)}<g class="la-mix">${p('M-12 -30L10 -34L14 -16L-8 -12z', 'gold1')}${p('M-12 -30L-8 -12L-14 -16L-16 -26z', 'gold2')}</g></g>`, person(430, 358, 'bld', 1.2), person(560, 360, 'bld', 1.2), person(730, 362, 'bld', 1.2));
      }
      if (st >= 2) add(P.plinth(U));
      if (st === 2) {
        const h = 92 + 18, body = P.hall(U, false) + P.cornice(U), t = Math.max(214, 322 - h * f);
        add(rise(k, 'hl', [338, 212, 622, 322], body, '', f), scaf(340, q(Math.max(226, t - 4)), 418, 340), scaf(544, q(Math.max(226, t - 4)), 620, 340));
        if (f > .15) add(person(362, 320 - (f > .5 ? 20 : 0), 'bld', 1), person(590, 320 - (f > .5 ? 40 : 0), 'bld', 1));
        add(R(690, 350, 40, 6, 'st1') + R(694, 344, 32, 6, 'st2') + R(700, 338, 22, 6, 'st1'), heap(296, 354, 26, 13, 'sand'), person(470, 356, 'bld', 1.2), person(486, 357, 'bld', 1.2));
      }
      if (st === 3) {
        if (f > .5) add(P.lantern(U, false));
        if (f > .1) add(f < .3 ? l('M350 214L384 186H576L610 214M384 186V214M416 186V214M448 186V214M480 186V214M512 186V214M544 186V214M576 186V214M384 186L416 214M448 186L480 214M512 186L544 214', 'wood', 2.6) : P.roof(U));
        if (f > .68) add(P.obs(U)); if (f > .86) add(P.mast(U));
        add(P.hall(U, false), P.cornice(U));
        if (f > .3) add(rise(k, 'po', [394, 190, 566, 340], P.portico(U, false), '', clamp((f - .25) / .3, 0, 1)));
        if (f < .62) add(scaf(406, q(Math.max(206, 330 - 330 * f)), 554, 340));
        add(lorry(752, 358)); const n = Math.round(2 + f * 5); for (let i = 0; i < n; i++) add(crate(664 + (i % 3) * 15 + (i > 2 ? 7 : 0), 358 - Math.floor(i / 3) * 14, 14));
        for (let i = 0; i < Math.round(f * 5); i++) add(person(372 + i * 17, 356 + (i % 2) * 3, 'sci', 1.2)); add(person(648, 362, 'bld', 1.2));
      }
    }
    if (!S.open) {
      /* the hoardings go up in the first stage and come down for the opening; the power line comes with the foundations */
      const n = st ? (st >= 4 ? 0 : 4) : Math.round(clamp((f - .15) / .6, 0, 1) * 4); add(hoarding(212, n), hoarding(696, Math.min(n, 3)));
      if (st > 1 || st === 1 && f > .4) add(l('M236 340V232M222 242h28M226 252h20', 'wood', 3) + l('M196 238C206 242 214 244 224 242M250 242C280 262 316 268 338 262M248 252C280 272 316 278 338 270', 'wire', 1, op(.8)));
      if (st || f > .4) add(R(262, 322, 46, 24, 'hd2') + R(259, 318, 52, 5, 'st1') + R(268, 328, 10, 8, st ? 'lit1' : 'gl') + R(288, 327, 11, 19, 'st4'));
    }
    if (busy) {
      const T = !S.open ? [654, st >= 3 ? 500 : 520, st >= 3 ? 124 : st === 2 ? 168 : 226, 104] : ({ 1: [808, 700, 170, 118], 2: [146, 262, 166, 100], 3: [888, 829, 74, 48], 4: [718, 560, 96, 48], 5: [182, 94, 178, 130], 6: [846, 908, 190, 142], 7: [250, 171, 40, 14], 8: [0, 0, 0, 0] })[X];
      if (S.open) { const D = PARTS[X], y = D.b[3] - (D.b[3] - D.b[1]) * xf; if (X !== 8) add(scaf(D.b[0] + 2, q(Math.max(D.b[1] + 6, y - 4)), D.b[2] - 2, X === 4 ? 340 : 342)); if (X === 8) add(heap(400, 442, 26, 12, 'sand'), crate(560, 440, 15), crate(577, 440, 15)); }
      if (X !== 8) add(crane(T[0], T[1], T[2], T[3]));
    }
    /* ── the grounds, the flags and the people ── */
    if (S.open || st >= 4) {
      const n = S.open ? L : 0, on = lit || !S.open;
      add(grounds(U, n, lit)); if (L >= 1) add(hedge(646, 88)); if (L >= 2) add(hedge(226, 88));
      const T = [[312, 350, 1.08, X !== 2], [652, 351, 1.15, X !== 1], [272, 356, 1.35, n < 1], [706, 358, 1.42, n < 1 && X !== 1], [764, 358, 1.25, n >= 1], [210, 358, 1.25, n >= 2], [880, 372, 1.3, n >= 3 && X !== 6], [76, 360, 1.5, n < 5 && X !== 5], [118, 352, 1.15, n < 5 && X !== 5], [918, 362, 1.5, n < 6 && X !== 6 && X !== 3]];
      for (const [x, y, z, on1] of T) if (on1 && see([x - 24 * z, y - 56 * z, x + 24 * z, y])) add(tree(x, y, z));
      if (n >= 5 && see([280, 360, 700, 420])) add(guests);
      if (see([370, 326, 590, 396])) add(lamp(U, 424, 362, on, 1), lamp(U, 536, 362, on, 1), lamp(U, 392, 396, on, 1.35), lamp(U, 568, 396, on, 1.35));
      if (L >= 8 || X === 8) { const D = PARTS[8]; if (see(D.b)) add(L >= 8 ? D.d(U) : rise(k, 'r8', D.b, D.d(U), plan(D.o), xf)); }
      if (S.open || f > .4) add(flag(S, 346, 214, 172, 28), flag(S, 614, 214, 172, 28));
      if (S.lost) add(l('M330 366H630', 'red', 3, 'stroke-dasharray="10 7"'), l([330, 405, 480, 555, 630].map(x => `M${x} 372V354`).join(''), 'st1', 2), [420, 452, 508, 540].map(x => person(x, 352, 'foe', 1.25)).join(''));
      /* the opening: bunting, banners, a ribbon and a crowd, while it is prepared and for three days after; fireworks then */
      const fest = S.lost ? 0 : S.open ? (S.fresh ? 1 : 0) : f;
      if (fest > .12) { let pn = '', pm = ''; for (let i = 0; i < 26; i++) { const x = 348 + i * 10.4, y = 233 + 7 * Math.abs(Math.sin(i / 26 * 12.566)); if (i > 5 && i < 20) continue; i % 2 ? pn += `M${q(x)} ${q(y)}h7l-3.5 8z` : pm += `M${q(x)} ${q(y)}h7l-3.5 8z`; } add(p(pn, 'gold1'), p(pm, 'red')); }
      if (fest > .3) add(p('M418 244h11v44l-5.5-6-5.5 6zM531 244h11v44l-5.5-6-5.5 6z', 'red'), p(el(423.5, 256, 3, 3) + el(536.5, 256, 3, 3), 'gold1'));
      if (!S.open && fest > .55) add(l('M412 334C450 346 510 346 548 334', 'red', 3.6), p('M480 343l-9-5v9zM480 343l9-5v9zM478 344l-4 11 4-1.5zM482 344l4 11-4-1.5z', 'red'));
      if (fest > 0) { const kd = ['man', 'sci', 'red', 'man', 'gold', 'sci'], n = Math.round(clamp(fest, 0, 1) * 26); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, j = i >> 1; add(person(480 + s * (34 + (j % 7) * 15 + (j > 6 ? 8 : 0)), 356 + (j > 6 ? 9 : 0) + (j % 3), kd[(i * 5 + j) % 6], 1.2)); } }
      else if (S.open && !S.lost) add(person(456, 356, 'sci', 1.15), person(468, 357, 'man', 1.15), person(514, 372, 'sci', 1.25), person(372, 352, 'man', 1.1), person(604, 354, 'sci', 1.1), L >= 1 ? person(700, 358, 'red', 1.15) + person(712, 358, 'sci', 1.15) : '', L >= 2 ? person(262, 358, 'sci', 1.15) : '', L >= 5 ? person(104, 350, 'man', 1.1) : '');
      if (S.open && S.fresh && !S.lost) add(`<g class="la-fw">${burst(248, 152, 26, 'gold1')}${burst(536, 134, 23, 'cu1')}${burst(422, 138, 19, 'red')}</g>`);
    }
    if (!S.lost && S.open) add(p(el(480, 300, 300, 120), U('glow'), 'class="la-night" ' + op(.5)));
    /* the near shrubs that frame it */
    if (v[2] > 900 || S.v) { if (L >= 4) add(balus(-10, 352), balus(608, 970, 1)); add(bush(-40, 472, 210, 62, 4), bush(790, 472, 210, 58, 14)); }
    return H.join('');
  }
  const svg = (vb, x) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice"${x}>`;
  const CROP = [[270, 104, 440], [500, 104, 420], [140, 46, 520], [458, 60, 500], [200, 10, 580], [0, 150, 380], [478, 60, 480], [0, 24, 560], [120, 10, 740]];
  /* a small picture of its own: stage j of the building (0-4), or the institution l (0-8) as it opens */
  const small = (kind, j, nat, site) => {
    const st = kind === 's', S = st ? { st: j, f: [.42, .72, .62, .58, 1][j], open: false } : { st: 5, f: 0, open: true, l: j }, v = st ? [262, 128, 436] : CROP[j], h = q(v[2] * 9 / 16), y0 = Math.min(v[1], 460 - h);
    S.nat = nat; S.site = site | 0; S.v = [v[0], y0, v[2]];
    return svg(`${v[0]} ${q(y0)} ${v[2]} ${h}`, ` xmlns="http://www.w3.org/2000/svg" width="${v[2]}" height="${h}" class="la"`) + inside(S, 'k', b => b[0] < v[0] + v[2] && b[2] > v[0] && b[1] < y0 + h && b[3] > y0);
  };
  /* the theme and the accent as they are now, written into an image that cannot see the page */
  const now = () => { const cs = getComputedStyle(document.documentElement); return [cs.getPropertyValue('--la-dark').trim() === '1', cs.getPropertyValue('--accent').trim()]; };
  let HAVE = { key: '', url: {} };
  return {
    /* the whole picture; label is written (and escaped) by the game */
    scene: (S, key, label) => svg(viewOf(S), ` class="la${S.works ? ' busy' : ''}" role="img" aria-label="${label}"`) + inside(S, `la-${key}-`) + '</svg>',
    /* the address of a small picture: kind 's' and a stage, or 'i' and an institution; drawn once for a theme, an accent, a flag and a site */
    pic: (kind, j, nat, site) => {
      const [dark, accent] = now(), key = [dark, accent, site | 0, flagOf({ nat })].join('|');
      if (HAVE.key !== key) { const old = Object.values(HAVE.url); HAVE = { key, url: {} }; setTimeout(() => old.forEach(u => URL.revokeObjectURL(u)), 4000); }
      return HAVE.url[kind + j] || (HAVE.url[kind + j] = URL.createObjectURL(new Blob([small(kind, j, nat, site) + `<style>.la{--accent:${accent};${dark ? DARK : LIGHT}}.la-${dark ? 'day' : 'night'}{display:none}</style></svg>`], { type: 'image/svg+xml' })));
    },
    small,
    /* the pieces, lent to the embassies' drawing (game/lazy/embart.js), so both are of one stone */
    kit: { GY, q, clamp, rnd, c, p, l, r, R, el, op, paints, wall, cornice, rail, wins, cols, pediment, dome, drum, hip, chimney, tree, cypress, bush, hedge, lamp, person, land, scaf, rise, plan, crane, crate, lorry, heap, now },
    VIEW, PARTS, CSS, LIGHT, DARK
  };
};

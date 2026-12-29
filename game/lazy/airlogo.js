/* ───────── an airline's logo, drawn (29 December 2026; docs/air-routes.md, "The Airline Studio"; a lazy page) ─────────
   The emblems, the badges and what stands behind an emblem, and every picture they make: the logo alone, the logo beside
   the airline's name, an aircraft seen from the side, a boarding pass and a departures board. What a record keeps of a logo
   is a few letters and numbers (airLogoClean, 2026-12-28-air-routes.js), so nobody can send a drawing of their own to
   others: a player chooses among what is here. Used by the Airline Studio (airstudio.js), the Air routes page, the nation
   pages and Customise. G is what the game lends this file (LZ_API.airlogo, 2026-12-29-airline-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).airlogo = function (G) {
  'use strict';
  const { esc, hash, flagSVG, AIR_PAINT } = G;
  /* the airline on a nation page (alCard) */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('alg-css')) document.head.insertAdjacentHTML('beforeend', `<style id="alg-css">.alg{overflow:visible}.alc{margin:26px 0 0}.alc .scr-acts{margin-top:10px}.alc-b{display:flex;flex-wrap:wrap;gap:14px 20px;align-items:center;padding:16px 18px;border:1px solid var(--rule);border-radius:6px;background:var(--sheet)}.alc-b>svg:first-child{flex:none}.alc-t{flex:1 1 200px;min-width:0}.alc-t p{margin:4px 0 0}.alc-t .alg-w{display:block;line-height:1.25;overflow-wrap:anywhere}.alc-s{flex:0 1 360px;min-width:0;border-radius:6px;overflow:hidden;line-height:0}.alc-s svg{width:100%;height:auto}</style>`);

  /* ── the drawings ──
     Each emblem in a 100 by 100 box, as a list of shapes, in the shorthand of the region symbols (regsym.js): a colour
     letter (a the emblem's own, d the badge behind it, l the second colour), then a number when it is a line of that
     width, then path data. O x y r is a circle, E x y rx ry an ellipse; a leading ~ draws the shape and its mirror image;
     a list inside the list is a group: its transform, then its shapes. */
  const MARKS = {
    /* birds and wings */
    swallow: ['Swallow', 'aM98 22C84 19 75 23 67 32 56 26 38 13 8 11 25 24 38 38 46 51 34 60 20 74 9 93 20 84 33 78 46 75L30 97C49 88 63 76 70 60 77 48 80 38 98 22Z', 'l3.4M47 51C54 52 61 49 66 42', 'dO80 27 2'],
    crane: ['Crane', 'lM38 49C30 34 30 18 39 3 48 13 53 26 52 40Z', 'aM2 37L14 31C18 29 22 32 23 36 26 44 32 47 40 47 52 44 62 48 70 57L98 67 68 65C56 69 42 65 34 57 26 53 20 46 17 38L2 37Z', 'aM40 51C42 32 52 14 74 3 71 12 78 11 85 11 78 17 81 20 87 23 78 27 79 31 83 35 73 40 69 49 63 58 54 60 44 57 40 51Z', 'dO16.5 34.5 1.5'],
    geese: ['Three geese', ...[[0, 0, .92], [-24, 31, .62], [27, 29, .62]].map(([x, y, s]) => [`translate(${50 + x - 50 * s} ${33 + y - 33 * s}) scale(${s})`, 'aM2 22C20 14 36 18 46 32 58 18 76 12 98 20 82 24 70 32 62 44 58 52 52 56 46 56 42 50 38 44 32 38 24 30 14 24 2 22Z'])],
    gull: ['Gull', 'aM2 40C18 24 38 28 50 50 62 28 82 24 98 40 82 36 68 42 58 60 54 67 46 67 42 60 32 42 18 36 2 40Z', 'lM50 50C46 43 42 37 37 33 44 35 48 40 50 45 52 40 56 35 63 33 58 37 54 43 50 50Z'],
    eagle: ['Eagle', '~aM48 40C40 24 24 16 2 14 4 24 9 31 16 36 10 36 8 35 6 34 9 44 16 50 24 52 20 53 17 53 14 52 20 62 32 66 42 60Z', 'aM50 18C58 18 62 24 61 30L58 58 66 84 50 78 34 84 42 58 39 30C38 24 42 18 50 18Z', 'l:d1.6M55 27l12 3-10 5Z', 'dO52 27 2', '~l2.4M42 50C32 50 22 44 14 34'],
    swift: ['Swift', 'aM50 8L58 40 98 64 62 58 50 94 38 58 2 64 42 40Z', 'lM50 8L58 40 98 64 62 58 50 94Z'],
    wing: ['Wing', 'aM4 30C36 34 66 28 96 12 92 32 80 46 58 52 40 56 20 48 4 30Z', 'aM16 54C36 62 58 62 80 50 74 66 62 74 46 74 34 74 24 66 16 54Z', 'lM30 78C42 84 54 82 66 76 60 88 48 92 40 88 36 86 32 82 30 78Z'],
    wings: ['Pair of wings', ['translate(-9 -5) scale(1.18)', '~aM42 34C32 24 18 22 2 26 6 32 12 36 18 38 14 39 11 39 8 39 13 46 20 49 27 49 24 51 21 51 19 51 25 60 35 61 42 57Z', 'lO50 45 13']],
    feather: ['Feather', 'aM88 6C52 8 24 32 20 72 26 78 32 80 38 78 70 70 88 44 88 6Z', 'd3.4M80 16C58 34 38 54 22 78', 'd2.6M64 30L58 44 72 42M50 43L44 58 60 55M38 57L34 70 48 67', 'a5M22 76L10 95'],
    hummingbird: ['Hummingbird', 'aM2 30L36 38C42 30 52 30 58 38 62 48 60 60 50 68L34 94C32 82 34 72 38 64 32 58 30 50 33 43Z', 'lM52 38C58 20 74 8 96 4 94 28 82 46 62 54 58 50 54 44 52 38Z', 'd2M60 40C70 32 80 22 88 12', 'dO43 40 2.4'],
    paperbird: ['Paper bird', 'aM16 27L30 34 44 72 34 74Z', 'lM16 27L2 40 21 40Z', 'lM48 4L82 24 64 64Z', 'aM48 4L64 64 38 66Z', 'aM98 28L58 82 38 66 64 64Z', 'd1.8M38 66L64 64L58 82'],
    /* aircraft */
    jet: ['Jet', ['rotate(45 50 50)', 'aM50 2C55 8 57 16 57 26V38L96 62V72L57 60V80L70 90V97L50 92 30 97V90L43 80V60L4 72V62L43 38V26C43 16 45 8 50 2Z', 'lM50 2C55 8 57 16 57 26V38L96 62V72L57 60V80L70 90V97L50 92Z']],
    dart: ['Paper plane', 'aM98 6L4 44 34 56Z', 'lM98 6L34 56 40 90 54 66Z', 'aM98 6L54 66 78 82Z'],
    propeller: ['Propeller', ...[0, 120, 240].map(r => [`rotate(${r} 50 50)`, 'aM50 48C40 36 38 18 47 4 60 12 64 32 50 48Z']), 'l:d2O50 50 9'],
    trail: ['Vapour trail', 'aM98 14L58 24 70 34C48 42 24 58 4 88 34 68 58 58 80 52L82 66Z', 'l3.6M4 66C18 52 34 42 50 36M22 94C36 82 50 74 64 70'],
    glider: ['Glider', 'aM2 56C32 48 68 40 98 22 74 48 58 58 52 62L46 92 38 66C24 66 12 62 2 56Z', 'lM52 62L98 22C76 30 52 40 38 66Z'],
    /* the sky */
    sunrise: ['Sunrise', 'aM18 60A32 32 0 0 1 82 60Z', 'a5M50 6V18M18 19L26 28M82 19L74 28M3 48L15 51M97 48L85 51', 'l5M6 70H94M18 81H82M32 92H68'],
    sun: ['Sun', ...[0, 45, 90, 135, 180, 225, 270, 315].map(r => [`rotate(${r} 50 50)`, 'aM50 1L58 22H42Z']), 'aO50 50 24', 'lO50 50 15'],
    star: ['Star', 'aM50 4L62 37 97 38 69 59 79 93 50 73 21 93 31 59 3 38 38 37Z', 'lM50 4L62 37 50 52ZM97 38L69 59 50 52ZM79 93L50 73V52ZM21 93L31 59 50 52ZM3 38L38 37 50 52Z'],
    comet: ['Shooting star', 'aM72 4L78 21 96 21 82 32 87 49 72 39 57 49 62 32 48 21 66 21Z', 'l5M50 40L6 84M62 52L32 94M40 26L4 56'],
    northstar: ['North Star', 'aM50 1L58 42 99 50 58 58 50 99 42 58 1 50 42 42Z', 'lM50 1L58 42 50 50ZM99 50L58 58 50 50ZM50 99L42 58 50 50ZM1 50L42 42 50 50Z', '~aM20 20L42 36 36 42ZM20 80L42 64 36 58Z'],
    moon: ['Crescent and star', 'aM64 8A43 43 0 1 0 92 66 36 36 0 1 1 64 8Z', 'lM72 26L76 38 89 38 79 46 83 58 72 51 61 58 65 46 55 38 68 38Z'],
    cloud: ['Cloud', 'aM22 70C8 70 2 60 4 50 6 42 14 38 20 39 22 24 36 14 50 18 60 20 66 28 68 36 84 32 98 42 96 56 94 66 86 70 78 70Z', 'l5M20 82H80M34 93H66'],
    bolt: ['Lightning', 'aM62 2L16 56 46 56 34 98 86 38 54 38Z', 'lM62 2L54 38H86L34 98 50 50H28Z'],
    globe: ['Globe', 'aO50 50 45', 'd3.4M5 50H95M50 5V95M13 27H87M13 73H87', 'd3.4E50 50 21 45'],
    orbit: ['Orbit', 'aO50 50 24', ['rotate(-24 50 50)', 'l6E50 50 47 16', 'aM26 50A24 24 0 0 1 74 50Z'], 'aO88 26 6'],
    /* land and sea */
    peaks: ['Peaks', 'aM2 84L38 18 56 50 66 34 98 84Z', 'lM38 18L50 40 42 36 36 44 30 36 25 42ZM66 34L77 51 70 48 64 54 60 44Z'],
    waves: ['Waves', ...[0, 24, 48].map((y, i) => (i === 1 ? 'l' : 'a') + `M2 ${36 + y}C14 ${16 + y} 28 ${16 + y} 38 ${28 + y} 48 ${40 + y} 58 ${40 + y} 68 ${28 + y} 76 ${18 + y} 88 ${18 + y} 98 ${30 + y} 88 ${28 + y} 82 ${31 + y} 76 ${38 + y} 62 ${52 + y} 46 ${50 + y} 34 ${38 + y} 24 ${28 + y} 14 ${28 + y} 2 ${36 + y}Z`)],
    leaf: ['Leaf', 'aM92 6C40 6 8 34 14 84 60 92 94 58 92 6Z', 'd3.6M80 18C52 38 32 60 16 88', 'lM92 6C94 58 60 92 14 84 40 62 64 38 92 6Z'],
    lotus: ['Lotus', '~aM50 84C26 84 8 70 2 48 18 46 30 50 38 58Z', '~lM50 84C32 74 22 54 24 28 38 34 46 44 50 58Z', 'aM50 10C64 28 68 50 50 84 32 50 36 28 50 10Z'],
    palmsun: ['Palm and sun', 'lO64 44 28', 'a5M34 96C34 76 38 58 46 42', 'aM46 42C32 34 16 38 6 54 20 46 32 44 46 42ZM46 42C36 24 22 20 8 24 24 28 34 32 46 42ZM46 42C46 24 56 14 72 12 60 20 52 28 46 42ZM46 42C60 32 76 38 84 56 72 46 60 42 46 42ZM46 42C56 44 64 56 64 72 56 58 52 50 46 42Z'],
    lionhead: ['Lion', 'aM50 4C74 2 96 22 94 50 94 76 76 96 50 97 24 96 6 76 6 50 4 22 26 2 50 4Z', 'l:d2M50 24C64 22 74 32 74 46L68 66C64 78 56 84 50 84 44 84 36 78 32 66L26 46C26 32 36 22 50 24Z', '~dM34 45L45 49C43 54 36 54 34 45Z', 'dM42 63H58C58 69 54 72 50 72S42 69 42 63Z', 'd2.6M50 72V77M42 79C46 82 54 82 58 79', '~d3M16 40L24 44M14 56L24 55M20 72L29 66M27 22L33 30'],
    /* shapes */
    chevrons: ['Chevrons', 'aM4 62L50 14 96 62 96 40 50 -4 4 40Z'.replace('-4', '2'), 'lM14 78L50 42 86 78 86 62 50 28 14 62Z', 'aM26 92L50 68 74 92 74 78 50 54 26 78Z'],
    ribbon: ['Ribbon', 'aM4 70C28 70 40 24 66 24 84 24 96 38 96 50 92 40 82 38 74 42 54 52 40 86 4 86Z', 'lM4 30C24 30 36 50 48 62 58 72 78 76 96 50 98 74 82 90 64 88 40 84 28 46 4 46Z'],
    knot: ['Endless knot', 'a10M30 30C6 30 6 70 30 70 50 70 50 30 70 30 94 30 94 70 70 70', 'l10M70 70C50 70 50 30 30 30'],
    pinwheel: ['Pinwheel', ...[0, 60, 120, 180, 240, 300].map((r, i) => [`rotate(${r} 50 50)`, (i % 2 ? 'l' : 'a') + 'M50 50L50 4 72 20Z'])],
    crown: ['Crown', 'aM6 28L28 50 50 14 72 50 94 28 84 76H16Z', 'lM16 82H84V93H16Z', 'aO6 24 6O94 24 6O50 10 6', 'dO50 62 5O32 64 3.6O68 64 3.6'],
    sail: ['Sails', 'aM52 4C70 24 84 48 86 76H52Z', 'lM44 18C38 38 26 60 8 76H44Z', 'aM4 82H96C90 94 80 98 68 98H32C20 98 10 94 4 82Z'],
    swoosh: ['Swoosh', 'aM2 66C30 78 66 62 98 10 86 58 54 92 20 88 10 86 4 78 2 66Z', 'lM14 46C34 54 58 44 82 14 66 24 38 40 14 46Z'],
    gem: ['Gemstone', 'aM24 12H76L96 38 50 94 4 38Z', 'lM50 12L68 38 50 94 32 38Z', 'd2.4M4 38H96M24 12L32 38 50 12 68 38 76 12']
  };
  /* the shapes of a drawing as SVG, in the colours a, d and l (as regsym.js draws a region's symbol) */
  function shapes(L, a, d, l) {
    const C = { a, d, l }, f = x => {
      if (Array.isArray(x)) return `<g transform="${x[0]}">${x.slice(1).map(f).join('')}</g>`;
      const m = /^(~?)([adl])([\d.]*)(?::([adl])([\d.]+))?(.*)$/.exec(x); if (!m) throw new Error('bad shape ' + x);
      const p = m[6].replace(/O(-?[\d.]+) (-?[\d.]+) ([\d.]+)/g, (q, x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).replace(/E(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)/g, (q, x, y, r, s) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0Z`);
      const s = m[3] !== '' ? `fill="none" stroke="${C[m[2]]}" stroke-width="${m[3]}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${C[m[2]]}"` + (m[4] ? ` stroke="${C[m[4]]}" stroke-width="${m[5]}" stroke-linejoin="round"` : '');
      const e = `<path d="${p}" ${s}/>`; return m[1] ? e + `<g transform="matrix(-1 0 0 1 100 0)">${e}</g>` : e;
    };
    return L.map(f).join('');
  }

  /* an emblem as a charge of the arms, in one colour: c its tincture (a colour, or a fur's pattern), d its dark line. The
     second colour is a shade of the first; flat leaves out the dark line round it (czCharge, 2026-12-29-shared-emblems.js) */
  function charge(L, c, d, flat) {
    const ring = x => Array.isArray(x) ? [x[0], ...x.slice(1).map(ring).filter(Boolean)] : (m => !m || m[2] === 'd' ? '' : `${m[1]}d${+(+(m[3] || 0) + 2.8).toFixed(2)}${m[4]}`)(/^(~?)([adl])([\d.]*)(?::[adl][\d.]+)?(.*)$/.exec(x)), hex = v => /^#[0-9a-f]{6}$/i.test(v), D = hex(d) ? d : '#000000';
    const mix = hex(c) ? '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .72 + parseInt(D.slice(i, i + 2), 16) * .28).toString(16).padStart(2, '0')).join('') : c, B = L.slice(1);
    return (flat ? '' : shapes(B.map(ring).filter(Boolean), c, d, c)) + shapes(B, c, d, mix);
  }

  /* ── the badge: [name, its outline in a 200 by 200 box, where the emblem stands (x, y) and how large (a 100 box times that)] ── */
  const BADGES = [
    ['Round', 'M100 4A96 96 0 1 1 100 196 96 96 0 1 1 100 4Z', 100, 100, 1.22], ['Shield', 'M12 14C42 20 72 18 100 4 128 18 158 20 188 14 192 98 172 164 100 197 28 164 8 98 12 14Z', 100, 92, 1.14],
    ['Tail fin', 'M8 8H92C108 8 120 14 130 28L190 170C196 186 188 194 174 194H66C50 194 42 186 38 172L4 24C2 12 2 8 8 8Z', 94, 106, .98], ['Lozenge', 'M88 9C96 2 104 2 112 9L191 88C198 96 198 104 191 112L112 191C104 198 96 198 88 191L9 112C2 104 2 96 9 88Z', 100, 100, .98],
    ['Square', 'M38 6H162C182 6 194 18 194 38V162C194 182 182 194 162 194H38C18 194 6 182 6 162V38C6 18 18 6 38 6Z', 100, 100, 1.4], ['Hexagon', 'M92 6C97 3 103 3 108 6L180 48C186 51 188 56 188 62V138C188 144 186 149 180 152L108 194C103 197 97 197 92 194L20 152C14 149 12 144 12 138V62C12 56 14 51 20 48Z', 100, 100, 1.18],
    ['Drop', 'M8 100C8 48 48 6 100 6H182C190 6 194 10 194 18V100C194 152 152 194 100 194 48 194 8 152 8 100Z', 101, 100, 1.2], ['Oval', 'M100 26C158 26 198 58 198 100S158 174 100 174 2 142 2 100 42 26 100 26Z', 100, 100, 1.02],
    ['Winged disc', 'M100 34A66 66 0 1 1 100 166 66 66 0 1 1 100 34Z', 100, 100, .84], ['Pennant', 'M10 22C70 10 130 34 194 22L168 100 194 178C130 190 70 166 10 178Z', 90, 100, 1.06]];
  /* the wings of the winged disc, in the badge's colour */
  const BWINGS = 'M40 72C28 62 14 58 0 60 4 68 10 72 16 74 10 76 6 76 2 76 8 86 16 90 24 90 18 94 14 94 10 94 16 106 26 112 36 112Z';
  const BACKS = ['Plain', 'Rays', 'Horizon', 'Halves', 'Speed lines', 'Rings', 'Edge line'], TURNS = [['Level', 0], ['Climbing', -16], ['Steep climb', -34], ['Gliding', 16]], SIZES = [['Normal', 1], ['Large', 1.2], ['Small', .8]], TAILS = ['The whole logo', 'The emblem alone', 'The emblem, large'];
  /* the lettering of the airline's name, in the typefaces the game has: [name, the font shorthand without its size, spacing in em, capitals, how wide a letter is] */
  const LETTERS = [['Modern', '700', '"Public Sans"', 0, 0, .57], ['Wide', '600', '"Public Sans"', .16, 1, .84], ['Swift', 'italic 800', '"Public Sans"', -.01, 0, .6], ['Classic', '600', '"Bodoni Moda"', 0, 0, .53], ['Elegant', 'italic 500', '"Bodoni Moda"', 0, 0, .52], ['Roman', '600', 'Cinzel', .04, 0, .72], ['Poster', '400', '"Bebas Neue"', .05, 1, .46], ['Signature', '400', '"Great Vibes"', 0, 0, .43]];
  const COLS = ['Navy', 'Blue', 'Sky', 'Teal', 'Turquoise', 'Green', 'Lime', 'Yellow', 'Gold', 'Orange', 'Coral', 'Red', 'Crimson', 'Pink', 'Plum', 'Violet', 'Lilac', 'Brown', 'Sand', 'Cream', 'White', 'Silver', 'Graphite', 'Black'];
  /* how far two colours stand apart, 1 to 21 */
  const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const apart = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, P = i => AIR_PAINT[i], gap = (i, j) => apart(P(i), P(j));
  /* the first of the colours that reads on this one */
  const reads = (on, L, min) => L.find(i => gap(i, on) >= min) ?? (lum(P(on)) > .3 ? 0 : 20);

  /* the logo an airline has: its own, or one made of its nation's name and its colours, the same for everyone */
  const AUTO = ['swallow', 'crane', 'geese', 'gull', 'eagle', 'swift', 'wing', 'wings', 'feather', 'hummingbird', 'paperbird', 'dart', 'trail', 'glider', 'sunrise', 'star', 'comet', 'northstar', 'globe', 'orbit', 'swoosh', 'chevrons'];
  function logoOf(v, nm) {
    if (v.lg) return v.lg;
    const h = hash('logo:' + String(nm || v.n || '')), f = v.c, a = reads(f, [v.b, 20, 0], 2.6), l = reads(f, [[8, 2, 10, 4][h % 4], 7, 20, 12], 1.5);
    return { g: [0, 0, 1, 2, 4, 5, 6, 8][h % 8], k: [0, 0, 6, 0][(h >>> 3) % 4], m: AUTO[(h >>> 5) % AUTO.length], f, a, l: l === a ? reads(f, [7, 10, 2, 12], 1.5) : l, t: 0, x: 0, z: 0, w: (h >>> 11) % 6, o: 0 };
  }
  /* the emblems among the region symbols (regsym.js), once that file is here; it is asked for when a logo needs one */
  const known = id => MARKS[id] || (G.syms() || {})[id] || null;
  /* the emblem to draw for a nation's logo: a charge of the arms only while that nation holds it, its initials otherwise */
  const markOf = (g, n) => g.m.startsWith('c-') && (!G.chName(g.m) || n && !G.holds(n, g.m)) ? 'initials' : g.m;
  /* an airline's initials, three letters at most, from the name others see */
  const initials = nm => { const L = String(nm || '').normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean); return (L.length > 1 ? L.slice(0, 3).map(w => [...w][0]).join('') : [...(L[0] || '?')][0]).toUpperCase(); };
  const font = (w, px) => { const L = LETTERS[w] || LETTERS[0]; return `font:${L[1]} ${px}px ${L[2].replace(/"/g, "'")},sans-serif;letter-spacing:${L[3]}em${L[4] ? ';text-transform:uppercase' : ''}`; };
  /* the emblem by itself in a 100 by 100 box, in the colours a, d and l (hex) */
  function emblem(id, nm, w, a, d, l) {
    if (id.startsWith('c-') && G.chName(id)) return G.charge(id.slice(2), a, d);
    const D = id === 'initials' || id === 'flag' ? null : known(id); if (D) return shapes(D.slice(1), a, d, l);
    const t = initials(nm), z = [0, 104, 78, 56][Math.min(3, [...t].length)]; return `<text x="50" y="52" text-anchor="middle" dominant-baseline="central" fill="${a}" style="${esc(font(w, z)).replace(/letter-spacing:[^;"]*/, 'letter-spacing:0')}" data-no-tr>${esc(t)}</text>`;
  }
  /* a flag inside a drawing: its own opening tag has the page's sizes */
  const flagIn = (f, x, y, w, h) => flagSVG(f, '').replace(/^<svg[^>]*>/, t => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${(/viewBox="([^"]+)"/.exec(t) || [0, '0 0 300 200'])[1]}" preserveAspectRatio="xMidYMid slice">`);
  /* the logo in a 200 by 200 box. slot: one word of its own for each place on a page, as its outline is named by it */
  function draw(v, n, slot) {
    const g = logoOf(v, n && n.name), B = BADGES[g.g] || BADGES[0], F = P(g.f), A = P(g.a), L = P(g.l), id = `alg-${slot}`, fl = g.m === 'flag' && n && n.flag, clip = g.k || fl ? `<clipPath id="${id}"><path d="${B[1]}"/></clipPath>` : '';
    const K = ['', () => Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} ${B[2]} ${B[3]})" d="M${B[2]} ${B[3]}l-15 -170h30Z" fill="${L}" fill-opacity=".45"/>`).join(''), () => `<path d="M0 132H200V200H0Z" fill="${L}"/><path d="M0 122H200M0 112H200" stroke="${L}" stroke-width="4"/>`, () => `<path d="M200 0V200H0Z" fill="${L}" fill-opacity=".6"/>`,
      () => `<path d="M-10 150L120 20M10 190L190 10M80 200L210 70" stroke="${L}" stroke-width="11" stroke-opacity=".5"/>`, () => [84, 64, 44].map(r => `<circle cx="${B[2]}" cy="${B[3]}" r="${r}" fill="none" stroke="${L}" stroke-width="6" stroke-opacity=".5"/>`).join(''), () => `<path d="${B[1]}" fill="none" stroke="${L}" stroke-width="20"/>`][g.k];
    const s = B[4] * SIZES[g.z][1], w = `<path d="${BWINGS}" fill="${F}"/>`, body = fl ? `<g clip-path="url(#${id})">${flagIn(n.flag, -50, 0, 300, 200)}</g><path d="${B[1]}" fill="none" stroke="${L}" stroke-width="7"/>`
      : `${K ? `<g clip-path="url(#${id})">${K()}</g>` : ''}<g transform="translate(${B[2]} ${B[3]}) rotate(${TURNS[g.t][1]}) scale(${g.x ? -s : s} ${s}) translate(-50 -50)">${emblem(markOf(g, n), v.n, g.w, A, F, L)}</g>`;
    return `${clip}${g.g === 8 ? `${w}<g transform="matrix(-1 0 0 1 200 0)">${w}</g>` : ''}<path d="${B[1]}" fill="${F}"/>${body}`;
  }
  const logo = (v, n, w, slot, label) => `<svg class="alg" viewBox="0 0 200 200" width="${w}" height="${w}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} focusable="false">${draw(v, n, slot)}</svg>`;
  /* the airline's name in its own letters, px high */
  const word = (v, n, px) => `<span class="alg-w" style="${esc(font(logoOf(v, n && n.name).w, px))}" data-no-tr>${esc(v.n)}</span>`;

  /* what the emblem is, in words */
  const markName = id => id === 'flag' ? 'Your flag' : id === 'initials' ? 'Initials' : id.startsWith('c-') ? G.chName(id) || 'Emblem' : (known(id) || ['Emblem'])[0];
  const say = (v, n) => { const g = logoOf(v, n && n.name); return `The logo of ${v.n}: ${g.m === 'flag' ? 'the national flag' : markName(g.m).toLowerCase()}, on a ${BADGES[g.g][0].toLowerCase()} badge`; };
  return { MARKS, BADGES, BACKS, TURNS, SIZES, TAILS, LETTERS, COLS, AUTO, shapes, logo, draw, word, emblem, charge, markOf, flagIn, logoOf, markName, initials, say, gap, reads, font };
};

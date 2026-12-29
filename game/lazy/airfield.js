/* ───────── The airfield, drawn (29 December 2026; a lazy page; docs/air-routes.md › The Airline Studio) ─────────
   An airline's aircraft at its gate, in the style of the embassies and the laboratory: scene() is the whole picture, made of
   the laboratory's pieces (labart.js, its kit) with the land of the nation's own capital behind it, by day in the light theme
   and at dusk with its windows lit in the dark one; plane() is the aircraft alone. The aircraft has an airliner's own
   proportions (24 to the metre on a sheet 1000 wide, its nose to the right and its wheels at y = 318) and is painted in the
   airline's colours, its pattern, its lettering and its logo (airlogo.js). The scene's sheet is 960 by 460.
   G is what the game lends this file (LZ_API.airfield, 2026-12-29-airline-studio.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).airfield = function (G) {
  'use strict';
  const { esc, AIR_PAINT } = G;
  const P = i => AIR_PAINT[i] || AIR_PAINT[0], q = v => Math.round(v * 10) / 10, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const el = (x, y, a, b) => `M${q(x - a)} ${q(y)}a${q(a)} ${q(b)} 0 1 0 ${q(2 * a)} 0a${q(a)} ${q(b)} 0 1 0 ${q(-2 * a)} 0z`;
  const f = (d, c, o) => `<path d="${d}" fill="${c}"${o == null ? '' : ` fill-opacity="${o}"`}/>`, s = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o == null ? '' : ` stroke-opacity="${o}"`}/>`;
  const INK = '#0b1a26', MET = '#c3ccd3';

  /* ── the aircraft ── */
  const BODY = 'M58 203C150 190 250 178 352 178H842C880 178 906 190 924 207C940 216 951 228 951 240C951 254 930 266 898 272C872 277 850 277 830 277H392C300 277 190 244 62 217C53 214 52 205 58 203Z';
  const FIN = 'M270 184C248 180 236 171 226 159L129 45C125 40 121 37 114 37H77C70 37 68 40 70 46L104 199Z';
  const FAIR = 'M420 264C444 283 474 290 540 290H622C668 290 696 284 722 263C694 272 660 275 620 275H540C490 275 452 273 420 264Z';
  const NAC = 'M556 267C574 253 602 248 640 248H657C664 249 669 262 669 277C669 292 664 305 657 306H632C602 306 574 300 556 291Z';
  /* a pattern of AIR_LIV: [what the second colour covers of the body, does it cover the fin] */
  const PAINT = [
    ['M40 170H318C286 196 262 236 256 290H40Z', 1],
    ['M40 214H960V233H40Z', 1],
    ['M40 170H318C286 196 262 236 256 290H40ZM960 170H846C868 200 872 244 850 290H960Z', 1],
    ['M40 206C150 232 240 239 350 239H960V300H40Z', 0],
    ['', 0],
    ['M40 170H492C420 196 356 236 326 290H40Z', 1]
  ];
  /* everything of one aircraft; k names its paints; night: with the pieces that show in the dark theme only */
  function craft(v, n, k, night) {
    const A = G.art(), g = A.logoOf(v, n && n.name), C = P(v.c), B = P(v.b), pt = PAINT[v.p] || PAINT[0], T = pt[1] ? v.b : v.c, U = x => `url(#${k}${x})`, X = A.LETTERS[g.w] || A.LETTERS[0];
    const st = a => a.map(([o, c, z]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${z}"/>`).join(''), lg = (id, x1, y1, x2, y2, a) => `<linearGradient id="${k}${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(a)}</linearGradient>`;
    const defs = `<defs><clipPath id="${k}b"><path d="${BODY}"/></clipPath><clipPath id="${k}f"><path d="${FIN}"/></clipPath>` +
      /* a round body under an open sky: a bright band high on its side, its belly in the shade, a little light back from the ground */
      lg('r', 0, 178, 0, 278, [[0, '#fff', .16], [.1, '#fff', .5], [.2, '#fff', .3], [.4, '#fff', .04], [.52, INK, .02], [.74, INK, .26], [.92, INK, .46], [1, INK, .34]]) +
      lg('e', 50, 0, 951, 0, [[0, INK, .3], [.24, INK, 0], [.88, INK, 0], [1, INK, .24]]) + lg('fs', 90, 90, 210, 120, [[0, INK, .2], [.24, INK, .1], [.3, '#fff', .02], [.8, '#fff', .16], [1, '#fff', .4]]) +
      lg('w', 640, 256, 352, 292, [[0, '#eef2f5', 1], [.5, '#c4cdd4', 1], [1, '#9eabb5', 1]]) + lg('n', 0, 248, 0, 306, [[0, '#fff', .22], [.16, '#fff', .52], [.38, '#fff', .05], [.62, INK, .16], [.9, INK, .5], [1, INK, .36]]) +
      lg('m', 0, 248, 0, 306, [[0, '#dfe6ea', 1], [.2, '#ffffff', 1], [.55, '#aab6be', 1], [1, '#56646e', 1]]) + lg('g', 0, 188, 0, 214, [[0, '#7fa0b3', 1], [.5, '#2b4351', 1], [1, '#14232c', 1]]) +
      `<radialGradient id="${k}s">${st([[0, INK, .55], [.7, INK, .3], [1, INK, 0]])}</radialGradient></defs>`;
    /* the logo on the fin */
    let tail; const z = g.o === 2 ? 1.52 : .74;
    if (g.o === 0) tail = `<svg x="90" y="88" width="72" height="72" viewBox="0 0 200 200">${A.draw(v, n, k + 't')}</svg>`;
    else { const a = A.reads(T, [g.a, g.f, g.l], 2), l = A.reads(T, [g.l, g.f, g.a], 1.4); tail = `<g transform="translate(${g.o === 2 ? '142 120' : '127 122'}) rotate(${A.TURNS[g.t][1]}) scale(${g.x ? -z : z} ${z}) translate(-50 -50)">${g.m === 'flag' && n && n.flag ? A.flagIn(n.flag, -25, 0, 150, 100) : A.emblem(A.markOf(g, n), v.n, g.w, P(a), P(T), P(l))}</g>`; }
    /* the name before the wing, over the windows */
    const x0 = v.p === 5 ? 500 : 372, room = 838 - x0, fs = Math.min(36, room / (([...v.n].length || 1) * (X[5] + X[3]))), ink = P(A.reads(v.c, [v.b, g.f, 0, 20], 3));
    const win = seq(38, i => 354 + i * 12.8).filter(x => x < 838), W = win.map(x => el(x, 224.5, 2.9, 4.3)).join(''), wheel = (x, y, r) => f(el(x, y, r, r), '#1b2226') + f(el(x, y, r * .52, r * .52), '#aab4ba') + f(el(x, y, r * .2, r * .2), '#48545b') + s(`M${q(x - r * .7)} ${q(y - r * .5)}A${r} ${r} 0 0 1 ${q(x + r * .3)} ${q(y - r * .85)}`, '#fff', 1.4, .28);
    const nac = f(NAC, B) + f(NAC, U('n')) + s('M604 249.6C600 262 600 292 604 304M556 267V291', INK, 1, .3) + f('M648 248H657C664 249 669 262 669 277C669 292 664 305 657 306H648C655 294 655 260 648 248Z', U('m')) + f(el(661.6, 277, 5.2, 25), '#1a262d') + s(seq(7, i => `M661.6 277L${q(661.6 + 4.6 * Math.cos(i * .9))} ${q(277 + 23 * Math.sin(i * .9))}`).join(''), '#7c8b95', 1, .7) + f(el(662, 277, 2, 6), '#9aa7af');
    return defs + f(el(506, 319, 452, 13), U('s')) + f(el(610, 318, 120, 7), INK, .28) + f(el(508, 319, 40, 5), INK, .4) + f(el(828, 319, 26, 4), INK, .4) +
      /* the far side: its engine, its wheels, its tailplane */
      `<g transform="translate(26 -7)">${f(NAC, B)}${f(NAC, INK, .55)}</g>` + s('M524 280L520 300M836 272L838 300', '#5d6a72', 5) + wheel(521, 301, 13) + wheel(837, 307, 8.4) + f('M166 197L96 178C90 176 80 176 77 178L122 200Z', P(T)) + f('M166 197L96 178C90 176 80 176 77 178L122 200Z', INK, .3) +
      /* the fin, its rudder and the logo */
      f(FIN, P(T)) + `<g clip-path="url(#${k}f)">${tail}</g>` + f(FIN, U('fs')) + s('M96 38L131 196M81 92L107 90M89 128L115 126M97 162L123 160', INK, 1.2, .26) + s('M226 159L129 45', '#fff', 2, .5) + s(FIN, INK, 1, .3) +
      /* the body: its paint, then its light and shade */
      f(BODY, C) + `<g clip-path="url(#${k}b)">${pt[0] ? f(pt[0], B) : ''}${f(BODY, U('r'))}${f(BODY, U('e'))}` +
      s('M300 178C292 210 292 246 300 277M430 178V277M548 178V277M690 178V277M790 178V277M846 178C852 210 852 246 846 277M926 206C934 222 934 250 926 266', INK, 1, .13) + `<text x="${x0}" y="${fs > 27 ? 213 : 211}" fill="${ink}" style="${esc(A.font(g.w, fs.toFixed(1)))}" data-no-tr>${esc(v.n)}</text></g>` + s(BODY, INK, 1.1, .34) +
      f(FAIR, C) + f(FAIR, INK, .4) + s('M420 264C444 283 474 290 540 290H622C668 290 696 284 722 263', INK, 1, .3) +
      f(W, '#22343f') + s(W, '#fff', .9, .5) + (night ? `<g class="la-night">${f(W, '#ffe2a0')}${s(W, '#efb45a', 2.4, .35)}</g>` : '') +
      s('M860 206Q860 203 863 203H873Q876 203 876 206V247Q876 250 873 250H863Q860 250 860 247ZM316 207Q316 204 319 204H328Q331 204 331 207V246Q331 249 328 249H319Q316 249 316 246ZM556 217h11v19h-11zM576 217h11v19h-11z', INK, 1.3, .36) + f(el(868, 217, 2.8, 4) + el(324, 218, 2.6, 3.8), '#22343f') + s('M752 250h26v20h-26zM392 251h26v18h-26z', INK, 1, .28) +
      /* the windscreen */
      f('M925 209L909 194.5L902 194L905.5 210.5Z', U('g')) + f('M899.5 193.5L886.5 193L888.5 211L903 211Z', U('g')) + f('M884 193.4L875 196.5L874 210.6L886 211Z', U('g')) + s('M925 209L909 194.5L886.5 193L875 196.5L874 210.6L905.5 210.6Z', '#fff', 1.1, .4) +
      f('M690 178l5 -9h5l4 9zM470 178l5 -8h5l3 8z', C) + f('M690 178l5 -9h5l4 9zM470 178l5 -8h5l3 8z', INK, .3) + f(el(600, 176.4, 4, 3), '#c8362c') +
      /* the near tailplane, wheels and engine, and the wing over it with its own tip */
      f('M188 207L86 233C78 235 63 236 58 233L114 209Z', P(T)) + f('M188 207L86 233C78 235 63 236 58 233L114 209Z', U('fs')) + s('M188 207L86 233C78 235 63 236 58 233L114 209Z', INK, 1, .34) + s('M170 209L78 232', INK, 1, .2) +
      s('M826 274L828 304', MET, 6) + s('M838 276L829 292', '#8d999f', 2.6) + f('M814 274h9v17h-9z', C) + f('M814 274h9v17h-9z', INK, .25) + wheel(828, 309, 9) + s('M512 284L509 300', MET, 9) + s('M530 286L512 298', '#8d999f', 3.4) + f('M494 284h13v13h-10z', C) + f('M494 284h13v13h-10z', INK, .32) + wheel(508, 304.4, 13.8) +
      f('M570 262L648 246L664 256L572 276Z', MET) + f('M570 262L648 246L664 256L572 276Z', INK, .3) + f('M557 268V290L534 285V273Z', '#69757d') + f('M536 274L516 279.5L536 284Z', '#454f56') + nac +
      f('M448 270q-26 0 -34 5q14 6 40 3zM420 279q-24 0 -32 4q14 6 38 3zM492 266q-30 0 -38 6q16 6 44 2z', '#8896a0') + f('M650 257C640 255 630 256 618 258L384 286C372 288 358 290 352 293L390 294.5L642 268C652 266 656 260 650 257Z', U('w')) + s('M352 293L390 294.5L642 268C652 266 656 260 650 257', INK, 1.4, .34) + s('M640 258.5L388 288.5', '#fff', 2.2, .75) + s('M602 263.8L468 268L402 287M520 271.5L508 268.4', INK, 1, .2) +
      f('M400 290.5C378 292 360 285 353 268L342 238C341 234 343.5 233 346 236L369 268C376 279 385 284.5 401 286Z', P(T)) + f('M400 290.5C378 292 360 285 353 268L342 238C341 234 343.5 233 346 236L369 268C376 279 385 284.5 401 286Z', U('fs')) + s('M346 236L369 268C376 279 385 284.5 401 286', '#fff', 1.4, .55) +
      (night ? `<g class="la-night">${f(BODY + FIN + NAC, '#04121a', .2)}${f(W, '#ffe2a0', .85)}${f(el(866, 217, 2.8, 4), '#ffe2a0')}${f(el(334, 226, 3, 3), '#ff6a55')}</g>` : '');
  }
  const wrap = (box, w, label, body, x) => `<svg class="alf${box[0] === '4' ? '' : ' la'}" viewBox="${box}" width="${w}" ${x || ''} ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} focusable="false">${body}</svg>`;

  /* ── the airfield about it, of the laboratory's pieces ── */
  const V = [172, 152, 606, 252], BACK = {};
  function back(K, site) {
    const id = 'alf-b' + site; if (BACK[id]) return BACK[id];
    const { p, l, r, R, op, c, lamp, tree, person, wins, GY } = K, U = x => `url(#${id}${x})`, e = K.el; let h = `<defs>${K.paints(id)}</defs>` + K.land(U, site, V, 1);
    /* the terminal: a wall of glass under one long roof that rises over the hall */
    const roof = 'M-20 286C90 286 150 270 230 262C330 252 380 214 486 214C590 214 634 262 724 266C800 270 860 262 980 262';
    h += `<path d="${roof}V${GY}H-20Z" fill="${U('glass')}"/>` + `<path d="${roof}V${GY}H-20Z" fill="${c('gl')}" class="la-day" opacity=".34"/><path d="${roof}V${GY}H-20Z" fill="${U('lit')}" class="la-night" opacity=".62"/>` +
      l(seq(82, i => `M${-14 + i * 12} ${GY}V206`).join(''), 'st4', .7, `clip-path="url(#${id}t)" ` + op(.42)) + l('M-20 300H980M-20 318H980M-20 280H980M-20 260H980M-20 240H980', 'st4', .8, `clip-path="url(#${id}t)" ` + op(.4)) +
      p(seq(26, i => r(4 + i * 37 + (i * 53) % 17, 325 - (i % 3) * .8, 2.6, 8) + e(5.3 + i * 37 + (i * 53) % 17, 323 - (i % 3) * .8, 1.5, 1.6)).join(''), 'st4', op(.5)) + `<clipPath id="${id}t"><path d="${roof}V${GY}H-20Z"/></clipPath>` +
      l(seq(9, i => { const x = 60 + i * 106, y = [285, 273, 262, 246, 217, 229, 262, 266, 264][i]; return `M${x} ${GY}V${y + 34}L${x - 17} ${y + 6}M${x} ${y + 34}L${x + 17} ${y + 6}`; }).join(''), 'st0', 3.2) +
      `<path d="${roof}" fill="none" stroke="${c('sh')}" stroke-width="9" opacity=".2" transform="translate(0 6)"/><path d="${roof}" fill="none" stroke="${c('st2')}" stroke-width="9"/><path d="${roof}" fill="none" stroke="${c('st0')}" stroke-width="3.4" transform="translate(0 -3.4)"/>` + R(-20, 334, 1000, 7, 'st2') + R(-20, 333, 1000, 1.6, 'st0');
    /* the control tower */
    h += R(694, 214, 24, 128, U('drum')) + l('M694 246H718M694 280H718M694 312H718', 'st3', 1, op(.7)) + p('M688 214L682 200H730L724 214z', 'st2') + p('M680 200L675 180H737L732 200z', 'gl') + `<path d="M680 200L675 180H737L732 200z" fill="${U('lit')}" class="la-night"/>` + l('M688 200L685 180M699 200L698 180M713 200L714 180M724 200L727 180', 'st0', 1.4) + R(672, 176, 68, 5, 'st0') + R(672, 181, 68, 1.6, 'st4', op(.35)) + R(679, 199, 54, 3, 'st1') + R(686, 169, 40, 8, 'st1') + l('M706 169V148M697 169V158M718 169V160M702 154h8', 'wire', 1.3) + `<circle class="la-beacon" cx="706" cy="147" r="2.4" fill="${c('red')}"/>`;
    /* the bridge from the terminal to the aircraft's far door */
    h += p('M596 286L700 296V318L596 312z', 'st1') + p('M600 291L696 300V310L600 304z', 'gl') + `<path d="M600 291L696 300V310L600 304z" fill="${U('lit')}" class="la-night"/>` + l('M616 292.5V305M632 294V306M648 295.5V307M664 297V308M680 298.5V309', 'st0', 1.2) + R(694, 290, 24, 32, 'st1') + R(694, 288, 24, 3, 'st0') + R(700, 322, 5, 24, 'st3') + l('M596 286L700 296', 'st0', 2);
    /* the apron: its slabs, the yellow line in, the lamps, trees at its edge */
    h += R(-20, 341, 1000, 130, 'st3') + R(-20, 341, 1000, 130, 'st2', op(.55)) + R(-20, 341, 1000, 14, U('drop'), op(.5)) + l('M-20 356H980M-20 374H980M-20 398H980M' + seq(16, i => `${-200 + i * 90} 341L${-330 + i * 106} 460`).join('M'), 'st4', .8, op(.2)) + l('M-20 394H760', 'gold1', 2.2, op(.75)) + l('M744 386V402', 'gold1', 2.2, op(.75)) +
      tree(186, 343, .72) + tree(764, 344, .8) + tree(206, 342, .5) + lamp(U, 232, 342, 1, 1.05) + lamp(U, 656, 342, 1, .9) + lamp(U, 748, 343, 1, 1.05);
    return BACK[id] = h;
  }
  /* before the aircraft: the ground crew, the carts for the luggage, the marshal at the nose */
  function front(K, B) {
    const { p, l, R, person, op } = K, e = K.el, cart = (x, y, L) => p(e(x + 13, y + 1, 17, 2), 'sh', op(.35)) + R(x, y - 5, 26, 3, 'st4') + L.map(([a, w, h, c]) => R(x + a, y - 5 - h, w, h, c) + l(`M${x + a + w * .3} ${y - 5 - h}v-1.6h${q(w * .4)}v1.6`, 'st4', .8)).join('') + l(`M${x} ${y - 5}V${y - 17}H${x + 26}V${y - 5}`, 'wire', 1) + p(e(x + 5, y - 1, 2.4, 2.4) + e(x + 21, y - 1, 2.4, 2.4), 'tyre');
    return cart(246, 398, [[2, 8, 7, 'red'], [11, 6, 9, 'wood2'], [18, 7, 6, 'hd1']]) + cart(278, 398, [[2, 9, 6, 'pe1'], [12, 6, 8, 'gold2'], [19, 6, 5, 'pe2']]) + l('M272 394H278M304 394H312', 'st4', 1.4) +
      p(e(326, 399, 19, 2.2), 'sh', op(.35)) + `<path d="M311 395V385H324L327 378H337V395z" fill="${B}"/>` + R(328.6, 380, 6, 6, 'gl') + R(311, 389, 26, 1.4, 'st0', op(.5)) + p(e(317, 395.6, 3.6, 3.6) + e(331, 395.6, 3.6, 3.6), 'tyre') +
      person(352, 399, 'bld', 1.25) + person(420, 397, 'bld', 1.2) + person(620, 398, 'man', 1.2) + person(764, 397, 'bld', 1.3) + l('M760.6 383L755 375M767.4 383L773 375', 'hi', 2.2, 'stroke-linecap="round"') + p('M548 396l4 -10l4 10zM486 397l4 -10l4 10z', 'hi') + p('M550.6 390h2.8l1 2.4h-4.8zM488.6 391h2.8l1 2.4h-4.8z', 'st0');
  }
  return {
    /* the whole picture, w wide, or the aircraft by itself until the laboratory's pieces are in */
    scene: (v, n, w, slot, label, x) => {
      const m = G.lab(), K = m && m.kit; if (!K) return wrap('40 20 924 316', w, label, craft(v, n, `alf-${slot}-`), x);
      return wrap(V.join(' '), w, label, back(K, G.site(n) | 0) + `<g transform="translate(180.4 200.6) scale(.6)">${craft(v, n, `alf-${slot}-`, 1)}</g>` + front(K, P(v.b)) + `<rect x="${V[0]}" y="${V[1]}" width="${V[2]}" height="${V[3]}" fill="${K.c('sky1')}" opacity=".05"/>`, x);
    },
    plane: (v, n, w, slot, label) => wrap('40 20 924 316', w, label, craft(v, n, `alf-${slot}-`)),
    PAINT, V
  };
};

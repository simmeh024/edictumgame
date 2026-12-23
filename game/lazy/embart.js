/* ───────── Embassies, drawn (23 December 2026; a lazy page; docs/embassies.md › The missions, drawn) ─────────
   The Embassies tab's pictures: a mission in a street of its host's capital, as it stands or as its builders have got on.
   An outpost is a narrow house in a terrace, a Foreign Office three storeys of stone with a telegraph on its roof, an
   Embassy a residence with two wings behind gates of its own. The pieces (stone, windows, columns, people, trees, the
   crane) are the laboratory's (labart.js, its kit), so this file asks for that one too, and draws nothing until it is in.
   Every mission's picture is an image made once for its state (pic, a blob: address), so fifteen of them cost a page
   fifteen elements. The flags are not in it: the page lays them over it (flags), where they can stir for little.
   Nothing a player writes is in a picture. The sheet is 960 by 460, the ground at y = 340, the view 16 to 9. */
(window.EdictumLazy || (window.EdictumLazy = {})).embart = function (G) {
  'use strict';
  const { flagSVG, redraw, lab } = G;
  if (typeof document !== 'undefined' && document.documentElement) {
    /* the pictures are images, which cannot follow the page's theme by themselves */
    try { new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw); } catch (e) { /* an older browser: at the next page */ }
  }
  /* closer in on the small house, wider for the grounds: [x, y, width] */
  const VIEW = { 1: [294, 153, 372], 2: [226, 104, 508], 3: [146, 42, 668] };
  const viewOf = L => { const v = VIEW[L]; return [v[0], v[1], v[2], v[2] * 9 / 16]; };
  /* where the flags fly: [x, y of the cloth's corner, its width], the mission's own and its host's; `was`: over the
     building the mission still works from while the next one rises beside it */
  const FLY = { 1: { own: [481, 160, 32], host: [381, 246, 21] }, 2: { own: [481, 118, 38], host: [672, 256, 25], was: [309, 160, 32] }, 3: { own: [481, 62, 42], host: [664, 292, 28], was: [205.5, 232, 19] } };
  /* each host builds in its own stone and tiles: over the kit's colours, by theme */
  const STONE = [
    { l: '', d: '' },
    { l: '--la-st1:#f3dfca;--la-st2:#dfc0a4;--la-st3:#b49a85;--la-rf1:#a9726a;--la-rf2:#7d4d4b;', d: '--la-st1:#a8968c;--la-st2:#7f6c64;--la-st3:#54463f;--la-rf1:#6e4944;--la-rf2:#432c2b;' },
    { l: '--la-st1:#f6e8be;--la-st2:#e3cc93;--la-st3:#b8a578;--la-rf1:#c07a55;--la-rf2:#94543a;', d: '--la-st1:#aea488;--la-st2:#857a5d;--la-st3:#584f3b;--la-rf1:#7a4d38;--la-rf2:#4a2d22;' },
    { l: '--la-st1:#e4eaf0;--la-st2:#c3ced9;--la-st3:#98a5b2;--la-rf1:#6d7f96;--la-rf2:#495a72;', d: '--la-st1:#93a4b4;--la-st2:#687b8d;--la-st3:#40505f;--la-rf1:#46586c;--la-rf2:#273546;' },
    { l: '--la-st1:#e9ead6;--la-st2:#ccd2b4;--la-st3:#a0a98b;--la-rf1:#6f9a86;--la-rf2:#47705f;', d: '--la-st1:#9aa68e;--la-st2:#707e68;--la-st3:#46513f;--la-rf1:#3f6b5b;--la-rf2:#234338;' }
  ];
  let KIT = null, DRAW = null;
  const draw = () => { const m = lab(), k = m && m.kit; if (!k) return null; if (KIT !== k) { KIT = k; DRAW = make(k); } return DRAW; };

  /* the drawing, made of the kit's pieces */
  function make(K) {
    const { GY, q, clamp, rnd, c, p, l, r, R, el, op, wall, cornice, rail, wins, cols, pediment, dome, drum, hip, chimney, tree, cypress, hedge, lamp, person, scaf, rise, plan, crane, crate, lorry, heap } = K;
    const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));

    /* ── the street ── */
    /* one house of the host's: a front of colour f, its roof by kind (0 a gable, 1 slates with dormers, 2 a stepped gable,
       3 flat behind a cornice), a shop or a door below, some of its windows lit */
    const house = (U, x, w, top, f, kind, R1) => {
      const n = Math.max(2, Math.round(w / 23)), s = w / n, xs = seq(n, i => q(x + s * (i + .5) - 5)), ys = []; for (let y = top + 13; y < GY - 56; y += 29) ys.push(y);
      const a = [], b = []; for (const y of ys) for (const X of xs) (R1() < .4 ? a : b).push([X, y]);
      let h = '';
      if (kind === 0) h += p(`M${x - 3} ${top + 1}L${q(x + w / 2)} ${q(top - w * .46)}L${x + w + 3} ${top + 1}z`, U('roof')) + p(`M${x - 3} ${top + 1}L${q(x + w / 2)} ${q(top - w * .46)}L${x + w + 3} ${top + 1}z`, U('slate'));
      if (kind === 1) { const d = `M${x} ${top + 1}l6 -23h${w - 12}l6 23z`; h += p(d, U('roof')) + p(d, U('slate')) + seq(Math.max(1, n - 1), i => x + w * (i + 1) / Math.max(2, n) - 5).map(X => R(X - 2, top - 18, 14, 17, 'st0') + R(X + 1, top - 14, 8, 12, 'gl') + p(`M${q(X - 4)} ${top - 17}l9 -6l9 6z`, 'st2')).join(''); }
      if (kind === 2) { let d = `M${x} ${top + 1}`; const m = 4, u = w / 2 / m; for (let i = 0; i < m; i++) d += `v-9h${q(u)}`; for (let i = 0; i < m; i++) d += `h${q(u)}v9`; h += p(d + 'z', f) + p(d + 'z', U('brick')) + p(el(x + w / 2, top - 14, 4, 5), 'gl'); }
      h += R(x, top, w, GY - top, f) + R(x, top, w, GY - top, U('brick')) + R(x, top, 1.6, GY - top, 'st0', op(.5)) + R(x + w - 5, top, 5, GY - top, 'st4', op(.28));
      if (kind === 3) h += R(x - 3, top - 5, w + 6, 6, 'st1') + R(x - 3, top - 6, w + 6, 2, 'st0') + chimney(x + w * .7, top - 5, 14);
      if (kind === 0) h += chimney(x + w * .68, top - w * .2, 14);
      const set = (L, lit) => L.map(([X, y]) => r(X - 1.6, y - 1.6, 13.2, 19.6)).join('') && p(L.map(([X, y]) => r(X - 1.6, y - 1.6, 13.2, 19.6)).join(''), 'st0', op(.8)) + p(L.map(([X, y]) => r(X, y, 10, 16)).join(''), lit ? 'lit2' : 'gl', lit ? op(.92) : '') + l(L.map(([X, y]) => `M${q(X + 5)} ${y}v16M${X} ${y + 7}h10`).join(''), 'st4', .7, op(.7));
      h += set(b, 0) + set(a, 1);
      return h + (R1() < .55 ? R(x + 4, GY - 34, w - 8, 34, 'st4', op(.75)) + R(x + 7, GY - 28, w - 26, 20, 'lit2', op(.75)) + R(x + w - 16, GY - 28, 9, 28, 'wood2') + p(seq(Math.floor((w - 4) / 8), i => r(x + 2 + i * 8, GY - 38, 4, 9)).join(''), R1() < .5 ? 'red' : 'hd2') + p(seq(Math.floor((w - 4) / 8), i => r(x + 6 + i * 8, GY - 38, 4, 9)).join(''), 'st0')
        : R(x + w / 2 - 7, GY - 30, 14, 30, 'st0') + R(x + w / 2 - 5, GY - 28, 10, 28, R1() < .5 ? 'hd1' : 'wood2') + p(el(x + w / 2 + 3, GY - 13, .9, .9), 'gold1'));
    };
    /* the terrace on both sides of a gap, from x0 to x1 */
    const terrace = (U, x0, x1, seed, low) => { const R1 = rnd(seed), F = ['brick', 'st2', 'pa1', 'hd2', 'st1', 'pa2', 'rf1']; let h = '', k = Math.floor(R1() * 4), i = Math.floor(R1() * 7); for (let x = x0; x < x1 - 1;) { let w = 42 + Math.round(R1() * 24); if (x1 - x - w < 36) w = x1 - x; h += house(U, x, w, Math.round((low ? 268 : 226) + R1() * 34), F[i % 7], k % 4, R1); x += w; k += 1 + Math.floor(R1() * 2); i += 1 + Math.floor(R1() * 5); } return h; };
    /* the pavement and the cobbles before it */
    const street = () => R(-10, GY, 980, 10, 'st2') + R(-10, GY, 980, 1.6, 'st0') + R(-10, GY + 9, 980, 2.6, 'st3') + l(`M${seq(60, i => `${i * 17} ${GY + 1.6}v7.4`).join('M')}`, 'st3', .8, op(.6)) + R(-10, GY + 11.6, 980, 110, 'st4', op(.62)) + l(seq(5, i => `M-10 ${q(GY + 18 + i * i * 2.2 + i * 6)}H970`).join(''), 'st3', 1, op(.28) + ' stroke-dasharray="9 5"');
    const railing = (x0, x1, y, h) => l(seq(Math.floor((x1 - x0) / 5) + 1, i => `M${q(x0 + i * 5)} ${y}v${-h}`).join(''), 'st4', 1.3) + l(`M${x0} ${y - h + 3}H${x1}M${x0} ${y - 3}H${x1}`, 'st4', 1.6) + p(seq(Math.floor((x1 - x0) / 5) + 1, i => `M${q(x0 + i * 5 - 1.5)} ${y - h}l1.5 -3.6l1.5 3.6z`).join(''), 'gold1');
    const pole = (x, y0, y1, w) => l(`M${x} ${y0}V${y1}`, 'wire', w || 1.8) + p(el(x, y1 - 1, 2.2, 2.2), 'gold1');
    const bunting = (x0, y0, x1, y1, n) => { let a = '', b = ''; const Y = t => y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 9; let d = `M${x0} ${y0}`; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, s = `M${q(x - 3.4)} ${q(Y(t))}h6.8l-3.4 8z`; i % 2 ? (a += s) : (b += s); } for (let i = 1; i <= 12; i++) d += `L${q(x0 + (x1 - x0) * i / 12)} ${q(Y(i / 12))}`; return l(d, 'wire', .8) + p(a, 'gold1') + p(b, 'red'); };
    /* people with something in hand: a case, a placard */
    const bearer = (x, y, k, s) => person(x, y, k, s) + R(x + 3.6 * s, y - 6.4 * s, 5.4 * s, 4.4 * s, 'wood2') + l(`M${q(x + 5.2 * s)} ${q(y - 6.4 * s)}v${q(-1.2 * s)}h${q(2.2 * s)}v${q(1.2 * s)}`, 'wood2', .8);
    const protester = (x, y, k, s, i) => l(`M${q(x + 4 * s)} ${q(y - 8 * s)}V${q(y - 27 * s)}`, 'wood', 1.3) + R(x - 3 * s, y - 36 * s, 14 * s, 10 * s, i % 2 ? 'st0' : 'gold0') + l(i % 3 ? `M${q(x - .6 * s)} ${q(y - 33 * s)}h${q(9 * s)}M${q(x - .6 * s)} ${q(y - 29.6 * s)}h${q(6 * s)}` : `M${q(x + 1 * s)} ${q(y - 34 * s)}l${q(6 * s)} ${q(6 * s)}m0 ${q(-6 * s)}l${q(-6 * s)} ${q(6 * s)}`, 'red', 1.5 * s) + person(x, y, k, s);
    const motor = (x, y, f, m) => `<g transform="translate(${x} ${y})${m ? ' scale(-1 1)' : ''}">` + p(el(0, 0, 32, 2.6), 'sh', op(.4)) + p('M-29 -5V-11Q-28 -15 -20 -15.5L-13 -25H7L15 -15.5Q28 -14.5 29 -10V-5z', f) + p('M-11 -16L-6.6 -22.6H-1V-16zM1.4 -16V-22.6H6L11.4 -16z', 'gl') + R(-29, -8, 58, 1.4, 'st0', op(.5)) + p(el(-17, -4, 5.4, 5.4) + el(17, -4, 5.4, 5.4), 'tyre') + p(el(-17, -4, 2.2, 2.2) + el(17, -4, 2.2, 2.2), 'st1') + p(el(28, -10, 1.8, 1.8), 'lit1') + '</g>';
    /* a carriage and pair, for the day the credentials are presented */
    const carriage = (x, y) => { const wh = (X, z) => `<circle cx="${X}" cy="${-z}" r="${z}" fill="none" stroke="${c('gold1')}" stroke-width="1.8"/>` + l(`M${X - z} ${-z}h${2 * z}M${X} ${-2 * z}v${2 * z}M${q(X - z * .7)} ${q(-z * 1.7)}l${q(z * 1.4)} ${q(z * 1.4)}M${q(X - z * .7)} ${q(-z * .3)}l${q(z * 1.4)} ${q(-z * 1.4)}`, 'gold1', .9); const horse = (X, f) => l(`M${X + 3} -12L${X + 1} 0M${X + 7} -12L${X + 8} 0M${X + 21} -12L${X + 19} 0M${X + 24} -12L${X + 27} -1`, f, 2) + p(`M${X} -15Q${X} -20 ${X + 6} -20H${X + 20}L${X + 26} -30Q${X + 28} -32 ${X + 31} -31L${X + 37} -26.5L${X + 35.6} -24L${X + 30} -25L${X + 27} -15Q${X + 26} -10.5 ${X + 21} -10.5H${X + 6}Q${X} -10.5 ${X} -15z`, f) + l(`M${X} -18q-4 3 -3 10M${X + 20} -20L${X + 27} -31`, 'st4', 1.6) + p(`M${X + 28} -31l1 -4l2 3.6z`, 'gold1'); return `<g transform="translate(${x} ${y})">` + p(el(18, 0, 62, 3), 'sh', op(.35)) + l('M10 -14H46', 'wood2', 1.4) + horse(42, 'st3') + horse(34, 'st0') + p('M-27 -34Q-10 -41 9 -34L12 -14Q-8 -6 -30 -14z', 'pe2') + p('M-20 -31H-9V-19H-22zM-5 -31H4L6 -19H-5z', 'lit1') + l('M-30 -14Q-8 -6 12 -14M-27 -34Q-10 -41 9 -34', 'gold1', 1.6) + wh(-22, 9) + wh(12, 7) + person(16, -20, 'gold', .95) + '</g>'; };

    /* ── the outpost: a narrow house, its door in the middle, five floors with the attic ── */
    const POST = { b: [438, 168, 522, GY], o: 'M441 206H519V340H441zM441 206l7 -28h64l7 28M470 340V304h20v36' };
    const post = (U, lit, open) => {
      const d = 'M441 207l7 -29h64l7 29z';
      return p(d, U('roof')) + p(d, U('slate')) + chimney(450, 180, 14) + chimney(501, 180, 14) + [455, 474.5, 494].map(x => R(x - 2, 185, 15, 20, 'st0') + R(x + 1, 189, 9, 14, lit ? 'lit1' : 'gl') + p(`M${x - 4} 186l9.5 -7l9.5 7z`, 'st1')).join('') +
        wall(U, 441, 210, 78, 130) + cornice(U, 437, 205, 86, 9) + R(441, 249, 78, 2, 'st0', op(.8)) + R(441, 285, 78, 3, 'st0') + R(441, 288, 78, 2, 'st3', op(.6)) +
        wins(U, [450, 474.5, 499], [218], 11, 22, lit, 1) + wins(U, [450, 474.5, 499], [256], 11, 22, lit) + wins(U, [449, 499], [299], 13, 22, lit) +
        /* the balcony over the door, the door in the player's colour, its lamp and its brass plate */
        R(466, 282, 28, 3, 'st0') + l(seq(8, i => `M${467 + i * 3.7} 282v-9`).join('') + 'M466 273h28', 'st4', 1.1) + p('M468 340V304a12 12 0 0 1 24 0V340z', 'st0') + p('M470.5 340V304.5a9.5 9.5 0 0 1 19 0V340z', open ? U('cu') : 'st4') + (open ? p('M472.5 303.5a7.6 7.6 0 0 1 15 0z', lit ? 'lit1' : 'gl') + l('M480 306V340', 'cu3', 1) + p(el(483, 324, 1, 1), 'gold0') + R(493.6, 312, 4, 6, 'gold1') : l('M471 312h18M471 320h18M471 328h18', 'wood', 3.4)) + R(462, 336, 36, 4, 'st0') + R(465, 333, 30, 3, 'st1') +
        (open ? railing(441, 461, 340, 13) + railing(499, 519, 340, 13) : '');
    };
    const boards = xs => xs.map(([x, y, w, h]) => l(`M${x - 2} ${y + 3}l${w + 4} ${h * .3}M${x - 2} ${y + h * .55}l${w + 4} ${-h * .22}M${x - 1} ${y + h * .95}h${w + 2}`, 'wood', 3.2)).join('');

    /* ── the Foreign Office: three storeys on a rusticated ground floor, the middle bay stepping forward ── */
    const XB = [371, 393, 415, 534, 556, 578], OFFICE = { b: [352, 160, 608, GY], o: 'M356 322H604V340H356zM360 216H600V322H360zM360 208l26 -32h188l26 32M446 322V214l34 -24l34 24V322M470 340V296h20v44' };
    const office = (U, lit) => {
      const half = lit === 2, at = half ? XB.slice(0, 3) : XB, dark = half ? XB.slice(3) : [];
      const W = (ys, w, h, arch) => wins(U, at, ys, w, h, lit, arch) + (dark.length ? wins(U, dark, ys, w, h, 0, arch) : ''), rf = 'M360 209l24 -32h192l24 32z';
      return p(rf, U('roof')) + p(rf, U('slate')) + R(383, 175, 194, 3, 'st1') + chimney(398, 178, 16) + chimney(552, 178, 16) + [386, 418, 532, 564].map(x => R(x - 3, 184, 16, 22, 'st0') + R(x, 188, 10, 15, lit ? 'lit1' : 'gl') + p(`M${x - 5} 185l10 -8l10 8z`, 'st1')).join('') +
        wall(U, 360, 216, 240, 106) + cornice(U, 354, 207, 252, 11) + W([222], 12, 22, 1) + W([253], 12, 21) + R(360, 281, 240, 3, 'st0') + R(360, 284, 240, 2, 'st3', op(.6)) + l('M360 292H600M360 300H600M360 308H600M360 316H600', 'st4', .9, op(.28)) + W([291], 13, 24, 1) +
        R(353, 322, 254, 18, 'st2') + l('M353 331H607', 'st4', .7, op(.4)) + R(352, 320, 256, 3, 'st0') +
        /* the middle bay: giant pilasters, a pediment, the balcony and the arched door */
        wall(U, 446, 212, 68, 110) + wins(U, [457, 474, 491], [221], 12, 23, lit, 1) + wins(U, [457, 474, 491], [254], 12, 20, lit) + cols([450, 510], 216, 281, 6) + pediment(440, 520, 213, 25) + R(442, 211, 76, 3, 'st0') +
        R(456, 280, 48, 4, 'st0') + l(seq(11, i => `M${458 + i * 4.4} 280v-10`).join('') + 'M457 270h46', 'st4', 1.1) + p('M462 340V303a18 15 0 0 1 36 0V340z', 'st0') + p('M466 340V304a14 12 0 0 1 28 0V340z', U('cu')) + p('M468 303a12 10 0 0 1 24 0z', lit ? 'lit1' : 'gl') + l('M480 304V340M480 293V303', 'cu3', 1.2) + p(el(477, 323, 1.1, 1.1) + el(483, 323, 1.1, 1.1), 'gold0') + R(456, 336, 48, 4, 'st0') + R(452, 340, 56, 4, 'st1') +
        lamp(U, 450, 340, !!lit, .9) + lamp(U, 510, 340, !!lit, .9);
    };
    const AERIAL = { b: [534, 104, 584, 180], o: 'M560 177V112M546 118H574M549 128H571' };
    const aerial = () => l('M560 178V108M545 118H575M549 129H571M560 150L545 176M560 150L575 176', 'wire', 1.8) + p(el(547, 116, 1.6, 2) + el(554, 116, 1.6, 2) + el(566, 116, 1.6, 2) + el(573, 116, 1.6, 2), 'st0') + l('M545 118C500 130 470 136 408 164M575 118C640 132 700 140 770 146M549 129C520 140 500 146 416 166', 'wire', .8, op(.75)) + p(el(560, 106, 2.4, 2.4), 'red');

    /* ── the Embassy: the residence with its portico and dome, a wing each side, a ballroom of glass, gates of its own ── */
    const HOUSE3 = { b: [372, 96, 588, GY], o: 'M376 322H584V340H376zM380 216H580V322H380zM420 226L480 188L540 226zM446 188V164H514V188M448 162a32 30 0 0 1 64 0M432 240V322M456 240V322M480 240V322M504 240V322M528 240V322' };
    const residence = (U, lit) => hip(U, 384, 206, 192, 22, 26) + drum(U, 480, 164, 190, 32, 7, lit) + dome(U, 480, 163, 30, 30, 1) + wall(U, 380, 216, 200, 106) + cornice(U, 374, 206, 212, 10) + rail(378, 197, 40) + rail(542, 197, 40) +
      wins(U, [389, 406, 542, 559], [226], 12, 24, lit, 1) + wins(U, [389, 406, 542, 559], [260], 12, 22, lit) + wins(U, [389, 406, 542, 559], [292], 12, 22, lit) + R(380, 286, 200, 2.6, 'st0', op(.8)) +
      R(374, 322, 212, 18, 'st2') + R(373, 320, 214, 3, 'st0') + l('M374 331H586', 'st4', .7, op(.4)) + R(424, 236, 112, 86, 'st4', op(.6)) + wins(U, [440, 508], [246, 288], 12, 24, lit) + p('M465 322V288a15 15 0 0 1 30 0V322z', U(lit ? 'lit' : 'side')) + l('M480 276V322M465 294h30', 'st4', 1.3) +
      cols([429, 449, 469, 491, 511, 531], 236, 322, 8) + R(418, 226, 124, 11, 'st1') + l('M424 231.5H536', 'gold1', 1.8) + R(416, 223, 128, 3.4, 'st0') + pediment(412, 548, 224, 34, 1) + p('M420 322h120v5h6v4.5h6v4.5h6v4h-156v-4h6v-4.5h6v-4.5h6z', 'st1') + l('M414 327.2H546M408 331.7H552M402 336.2H558', 'st3', 1, op(.75));
    const WINGS = { b: [250, 224, 710, GY], o: 'M262 322H376V340H262zM266 250H376V322H266zM584 322H698V340H584zM584 250H694V322H584z' };
    const wing = (U, x, lit) => { const xs = seq(5, i => x + 9 + i * 20.4); return R(x - 4, 322, 118, 18, 'st2') + R(x - 5, 320, 120, 3, 'st0') + wall(U, x, 250, 110, 72) + wins(U, xs, [258], 11, 20, lit, 1) + wins(U, xs, [291], 11, 20, lit) + R(x, 284, 110, 2.4, 'st0', op(.8)) + cornice(U, x - 5, 242, 120, 9) + rail(x - 3, 233, 116) + [x + 2, x + 104].map(X => R(X - 3, 224, 10, 11, 'st1') + p(el(X + 2, 221, 4, 4), 'st0')).join(''); };
    const wings = (U, lit) => wing(U, 266, lit) + wing(U, 584, lit);
    const HALL = { b: [700, 262, 764, GY], o: 'M704 326H760V340H704zM706 326V292a26 28 0 0 1 52 0V326z' };
    const ballroom = (U, lit) => `<path d="M705 326V293a27 29 0 0 1 54 0V326z" fill="${U('glass')}" stroke="${c('cu1')}" stroke-width="2"/>` + (lit ? p(el(732, 312, 30, 24), U('lamp')) : '') + p('M714 326c-2-12-8-12-7-20 7 2 9 9 9 14 2-12 0-18 7-23 5 9 0 17-1 29zM744 326c0-10-3-18 4-26 6 7 3 15 1 20 3-6 6-8 8-8 0 8-6 8-8 14z', 'tr2') + l('M718 326V270M732 326V264M746 326V270M705 308H759M706 291H758', 'cu1', 1.1, op(.85)) + R(701, 326, 62, 14, 'st2') + R(700, 324, 64, 3, 'st0');
    /* the grounds: a drive to the gates, lawns; then the gates, railings and the gatehouse; then beds and the fountain */
    const drive = U => p('M-10 340H970V462H-10z', U('grass')) + p('M404 340H556L590 352H370z', U('path')) + p('M456 346H504L548 404H412z', U('path')) + l('M452 356H508M445 368H515M437 382H523', 'pa3', 1, op(.5)) + l('M456 346L412 404M504 346L548 404', 'st1', 1.8, op(.6));
    const GATES = { b: [146, 330, 814, 420], o: 'M412 404V356h16v48zM532 404V356h16v48zM146 404V374H412M548 404H814V374H548M190 404V350h34v54' };
    const gates = (U, lit) => R(146, 398, 266, 6, 'st2') + R(548, 398, 266, 6, 'st2') + R(146, 397, 266, 1.6, 'st0') + R(548, 397, 266, 1.6, 'st0') + railing(148, 410, 398, 28) + railing(550, 812, 398, 28) +
      [182, 296, 664, 778].map(x => R(x - 5, 364, 10, 40, 'st2') + R(x - 5, 364, 3, 40, 'st1') + R(x - 7, 361, 14, 4, 'st0') + p(el(x, 356, 4.6, 4.6), 'st1')).join('') + [420, 540].map(x => R(x - 8, 350, 16, 54, 'st2') + R(x - 8, 350, 4, 54, 'st1') + R(x - 11, 346, 22, 5, 'st0') + (lit ? p(el(x, 336, 17, 17), U('lamp')) : '') + p(`M${x - 4} 346l-1 -11h10l-1 11z`, lit ? 'lit1' : 'gl') + p(`M${x - 6.5} 335h13l-6.5 -7z`, 'st4')).join('') +
      /* the gates stand open */
      l('M428 402V360L450 368V394zM434 400V362M440 397V364M445 395V366M428 378L450 382M532 402V360L510 368V394zM526 400V362M520 397V364M515 395V366M532 378L510 382', 'st4', 1.6) + l('M430 358q9 -7 20 9M530 358q-9 -7 -20 9', 'gold1', 1.6);
    const gatehouse = (U, lit) => { const d = 'M206 348l21 -19l21 19z'; return wall(U, 209, 348, 36, 44) + p(d, U('roof')) + p(d, U('slate')) + wins(U, [214], [357], 10, 14, lit) + p('M230 392V366a5.5 5.5 0 0 1 11 0V392z', 'hd1') + R(207, 390, 40, 3, 'st0'); };
    const garden = (U, done) => { let h = ''; for (const x of [318, 642]) h += p(el(x, 366, 44, 9), 'tr3') + p(el(x, 364.6, 42, 7.6), 'tr2') + p(el(x, 364.6, 30, 4.6), U('grass')) + p(seq(18, i => el(x + Math.cos(i / 18 * 6.283) * 36, 364 + Math.sin(i / 18 * 6.283) * 6, 1.9, 1.6)).join(''), x < 480 ? 'red' : 'gold1');
      h += hedge(268, 104) + hedge(588, 104); if (!done) return h;
      return h + p(el(480, 372, 27, 7), 'st1') + p(el(480, 371, 27, 6.6), 'st0') + p(el(480, 371.6, 24, 5.2), U('water')) + R(477.6, 356, 4.8, 15, 'st1') + p(el(480, 357, 9, 2.4), 'st0') + l('M480 356q3 -14 10 2M480 356q-3 -14 -10 2M480 356v-9', 'wa0', 1.3, op(.85)); };

    /* ── what is wrong: the door barred, papers on it; at war, sandbags and a sentry of the host's ── */
    const barred = (S, x0, x1, y, z) => l(`M${x0} ${y - 13 * z}H${x1}`, 'st0', 6 * z) + l(`M${x0} ${y - 13 * z}H${x1}`, 'red', 6 * z, `stroke-dasharray="${9 * z} ${9 * z}"`) + l([x0 + 5, (x0 + x1) / 2, x1 - 5].map(x => `M${q(x - 5 * z)} ${y}L${q(x)} ${q(y - 18 * z)}L${q(x + 5 * z)} ${y}`).join(''), 'wood2', 2 * z) +
      (S.state === 'war' ? seq(9, i => { const a = i < 5 ? 0 : 1; return p(`M${q(x1 + 10 + (i - a * 5 + a * .5) * 13 * z)} ${q(y - a * 6.4 * z)}q6.5 -9 13 0z`, i % 2 ? 'sand' : 'pa3'); }).join('') + person(x0 - 12, y, 'foe', 1.35 * z) + person(x1 + 24, y + 5, 'foe', 1.35 * z) : bearer(x1 + 16, y + 3, 'sci', 1.25 * z) + bearer(x1 + 34, y + 5, 'red', 1.25 * z) + crate(x0 - 26, y + 2, 12 * z) + crate(x0 - 40, y + 3, 10 * z));

    /* ── a whole picture: S is {L the level drawn, st stages of it finished, f how far the next has got, done, works,
       state, mood −1 cold, 0, 1 warm, site 0 inland, 1 the coast, 2 hills, seed} ── */
    return function inside(S, k) {
      const U = n => `url(#${k}${n})`, H = [], add = (...a) => H.push(...a), { L, done } = S, st = done ? 99 : S.st | 0, f = clamp(S.f || 0, 0, 1), off = S.state === 'war' || S.state === 'expelled', lit = done && !off, seed = (S.seed >>> 0) || 1, fly = FLY[L];
      const v = viewOf(L), works = !done && (st > 0 || f > 0);
      add(`<defs>${K.paints(k)}</defs>`, K.land(U, S.site | 0, v, L !== 3 && !done));
      if (L === 1) {
        add(terrace(U, 260, 441, seed), terrace(U, 519, 700, seed * 7 + 3), street());
        const open = done || st > 0; add(post(U, lit, open));
        if (!open) add(boards([[450, 218, 11, 22], [474.5, 256, 11, 22], [499, 218, 11, 22], [449, 299, 13, 22], [499, 299, 13, 22]].slice(Math.floor(f * 5))), f > .4 ? '' : l('M512 296h22M534 292v10', 'wood2', 2) + R(523, 300, 22, 13, 'st0') + l('M526 304.6h16M526 308.6h11', 'red', 1.6)); /* the boards come off one by one, the board to let first */
        if (st > 1 || st === 1 && f > .55) add(pole(480, 178, 157)); else add(plan('M480 178V158M480 160h32v20h-32'));
        if (st === 1 && f > 0) add(scaf(441, q(340 - 130 * clamp(f * 1.6, .2, 1)), 519, 340), person(462, 320, 'bld', 1.05), person(540, 346, 'bld', 1.2));
        if (st === 0 && f > 0) add(bearer(536, 347, 'sci', 1.3), person(551, 347, 'gold', 1.3));
        if (st === 2 && !done) add(seq(2 + Math.round(f * 4), i => crate(528 + (i % 3) * 14 + (i > 2 ? 6 : 0), 348 - (i > 2 ? 13 : 0), 13)).join(''), f > 0 ? bearer(446, 347, 'man', 1.3) + person(580, 347, 'sci', 1.3) : '', f > .5 ? R(451.6, 220, 8, 19, 'lit1', op(.9)) + R(500.6, 301, 10, 19, 'lit1', op(.9)) : '');
        add(pole(380, 350, 243, 1.8), lamp(U, 412, 348, !off, 1.25), lamp(U, 560, 348, !off, 1.25), tree(616, 348, .95), tree(338, 348, 1));
        if (off) add(barred(S, 456, 504, 349, 1));
        else if (done) { add(person(466, 346, 'sci', 1.25), person(586, 350, 'man', 1.25), person(432, 350, 'red', 1.25)); if (S.mood > 0) add(bunting(412, 306, 480, 270, 9), bunting(480, 270, 560, 306, 10)); }
      } else if (L === 2) {
        const was = !done; add(terrace(U, 180, was ? 268 : 356, seed), terrace(U, 604, 790, seed * 7 + 3), street());
        if (was) add(`<g transform="translate(-172 0)">${post(U, !off, true)}${pole(480, 178, 157)}</g>`);
        if (done) add(office(U, lit), aerial(), pole(480, 190, 115));
        else {
          const F = st === 0 ? f : 1, lt = st > 1 ? 1 : st === 1 && f > .5 ? 2 : 0;
          if (st === 0) add(rise(k, 'of', OFFICE.b, office(U, 0), plan(OFFICE.o), F)); else add(office(U, lt));
          if (st > 2) add(aerial()); else add(st === 2 && f > .02 ? rise(k, 'ae', AERIAL.b, aerial(), plan(AERIAL.o), f) : plan(AERIAL.o));
          add(st > 2 && f > .7 ? pole(480, 190, 115) : plan('M480 188V116M480 118h38v24h-38'));
          if (st === 0 && f > 0) add(scaf(362, q(Math.max(212, 336 - 150 * f)), 444, 340), scaf(516, q(Math.max(212, 336 - 150 * f)), 598, 340), crane(640, 520, q(Math.max(166, 250 - 90 * f)), 144), heap(330, 350, 22, 11, 'sand'), person(478, 349, 'bld', 1.25), person(546, 350, 'bld', 1.25));
          if (st === 1 && f > 0) add(lorry(620, 356), seq(2 + Math.round(f * 5), i => crate(520 + (i % 4) * 14 + (i > 3 ? 7 : 0), 350 - (i > 3 ? 13 : 0), 13)).join(''), bearer(430, 349, 'man', 1.25), bearer(446, 350, 'bld', 1.25));
          if (st === 2 && f > 0) add(scaf(536, 150, 584, 178), person(545, 176, 'bld', 1), crate(610, 350, 14), crate(626, 350, 12), person(596, 350, 'bld', 1.25));
          if (st === 3 && f > 0) add(motor(616, 358, 'pe1'), f > .4 ? motor(388, 360, 'red', 1) : '', seq(Math.round(1 + f * 5), i => bearer(436 + i * 17, 350 + (i % 2) * 2, ['man', 'sci', 'red', 'gold', 'man', 'sci'][i], 1.25)).join(''));
        }
        add(pole(671, 352, 253, 1.8), lamp(U, 344, 350, !off, 1.4), lamp(U, 632, 350, !off, 1.4)); if (!was) add(tree(300, 350, 1.15)); add(tree(708, 350, 1.2));
        if (off) add(barred(S, 448, 512, 352, 1.15));
        else if (done) { add(railing(360, 440, 344, 13), railing(520, 600, 344, 13), S.mood < 0 ? '' : motor(572, 362, 'pe1'), person(462, 351, 'sci', 1.3), person(474, 352, 'man', 1.3), person(388, 354, 'red', 1.3), person(324, 353, 'man', 1.3)); if (S.mood > 0) add(bunting(344, 302, 456, 282, 13), bunting(504, 282, 632, 302, 14)); }
      } else {
        add(terrace(U, 100, 250, seed, 1), terrace(U, 716, 860, seed * 7 + 3, 1), drive(U));
        if (!done) add(`<g transform="translate(-37 170) scale(.5)">${office(U, off ? 0 : 1)}${aerial()}${pole(480, 190, 115, 3)}</g>`);
        if (done) add(cypress(252, 342, 84), cypress(256, 344, 60), cypress(770, 343, 80));
        const part = (i, A, body) => { if (st > i) add(body); else if (st === i && f > .02) add(rise(k, 'e' + i, A.b, body, plan(A.o), f)); else add(plan(A.o)); };
        part(2, WINGS, wings(U, lit)); part(1, HOUSE3, residence(U, lit)); part(3, HALL, ballroom(U, lit));
        if (done) add(pole(480, 110, 59, 2)); else add(plan('M480 128V60M480 62h42v27h-42'));
        if (done || st > 3) add(garden(U, done)); else if (st === 3 && f > .4) add(hedge(268, 104), hedge(588, Math.round(104 * f)));
        if (st > 3 || done) add(tree(232, 350, 1.05), tree(792, 356, 1.3)); if (st > 0) add(tree(176, 362, 1.25));
        if (st > 0) add(gatehouse(U, !off && done)); else if (f > .5) add(rise(k, 'gh', [205, 328, 249, 393], gatehouse(U, 0), '', (f - .5) * 2));
        if (st === 1 && f > 0) add(scaf(382, q(Math.max(214, 336 - 150 * f)), 422, 340), scaf(540, q(Math.max(214, 336 - 150 * f)), 580, 340));
        if (st === 2 && f > 0) add(scaf(268, q(Math.max(250, 336 - 100 * f)), 374, 340), scaf(586, q(Math.max(250, 336 - 100 * f)), 692, 340));
        if (works && st > 0 && st < 4) add(crane(st === 1 ? 630 : 400, st === 1 ? 530 : st === 2 ? 320 : 330, st === 1 ? q(Math.max(140, 270 - 140 * f)) : 218, st === 1 ? 104 : 150), heap(610, 356, 30, 14, 'sand'), heap(352, 354, 22, 10, 'earth2'), lorry(700, 368), person(470, 356, 'bld', 1.25), person(500, 358, 'bld', 1.25), person(566, 352, 'bld', 1.2));
        if (st === 0 && f > 0) add(heap(330, 372, 30, 12, 'earth2'), heap(620, 376, 34, 14, 'sand'), lorry(690, 380), person(456, 372, 'bld', 1.35), person(470, 374, 'bld', 1.35), person(560, 384, 'bld', 1.35));
        if (st > 0 || done) add(gates(U, !off && (done || st > 0))); else add(f > .02 ? rise(k, 'gt', [146, 322, 814, 406], gates(U, 0), plan(GATES.o), f) : plan(GATES.o));
        add(R(-10, 404, 980, 7, 'st2'), R(-10, 404, 980, 1.6, 'st0'), R(-10, 411, 980, 60, 'st4', op(.62)), pole(663, 404, 289, 2));
        /* the day itself: a red carpet, a crowd and the carriage; the last stage prepares it */
        const fest = st === 4 && !done ? f : 0;
        if (fest > 0) { if (fest > .2) add(p('M472 341H488L496 404H464z', 'red'), l('M472 341L464 404M488 341L496 404', 'gold1', 1.4)); if (fest > .5) add(carriage(600, 412)); add(bunting(420, 336, 540, 336, 14), seq(Math.round(4 + fest * 16), i => { const s = i % 2 ? 1 : -1, j = i >> 1; return person(480 + s * (30 + (j % 5) * 11 + (j > 4 ? 5 : 0)), 392 - (j > 4 ? 12 : 0), ['man', 'red', 'sci', 'gold'][i * 3 % 4], 1.3); }).join('')); }
        if (off) add(barred(S, 428, 532, 408, 1.45));
        else if (done) { add(person(444, 398, 'foe', 1.45).replace('la-foe', 'la-guard'), person(516, 398, 'foe', 1.45).replace('la-foe', 'la-guard'), person(464, 352, 'sci', 1.2), person(500, 352, 'man', 1.2), person(410, 356, 'red', 1.2), motor(336, 412, 'pe1')); if (S.mood > 0) add(bunting(296, 362, 420, 336, 14), bunting(420, 336, 540, 336, 13), bunting(540, 336, 664, 362, 14)); }
      }
      /* how the host's people take it: placards at the door while their record with you is cold */
      if (!off && S.mood < 0) { const [x, y, z] = { 1: [520, 354, 1.25], 2: [520, 362, 1.4], 3: [560, 413, 1.6] }[L]; add(seq(5, i => protester(x + i * 15 * z, y + (i % 2) * 3, ['man', 'red', 'sci', 'gold', 'man'][i], z, i + seed % 3)).join('')); }
      if (lit) add(p(el(480, L === 1 ? 300 : 296, v[2] * .3, 100), U('glow'), 'class="la-night" ' + op(.5)));
      return H.join('');
    };
  }

  /* a picture of its own, complete without the page: its theme and accent are written into it */
  const svg = (S, dark, accent) => {
    const D = draw(); if (!D) return ''; const m = lab(), v = viewOf(S.L), T = STONE[(S.seed >>> 3) % STONE.length], shut = S.state === 'war' || S.state === 'expelled';
    return `<svg xmlns="http://www.w3.org/2000/svg" class="la" viewBox="${v.map(x => Math.round(x * 100) / 100).join(' ')}" width="${v[2] * 2}" height="${v[3] * 2}" preserveAspectRatio="xMidYMid slice"><style>.la{--accent:${accent};${dark ? m.DARK + ';' + T.d : m.LIGHT + ';' + T.l}}.la-${dark ? 'day' : 'night'}{display:none}</style>${shut ? '<g style="filter:saturate(.45)">' : ''}${D(S, 'k')}${shut ? '</g>' : ''}</svg>`;
  };
  /* one address to a place on the page, made again only when what it shows has changed */
  const HAVE = new Map();
  const url = (slot, key, body) => {
    const h = HAVE.get(slot); if (h && h.key === key) return h.url;
    const s = body(); if (!s) return h ? h.url : '';
    if (h) setTimeout(() => URL.revokeObjectURL(h.url), 4000);
    const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); HAVE.set(slot, { key, url: u }); return u;
  };
  const flagUrl = (slot, f) => { if (!f) return ''; const s = flagSVG(f, ''); return s ? url('flag:' + slot, s, () => s.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')) : ''; };
  return {
    /* the address of a mission's picture; '' until the laboratory's pieces are in */
    pic: (slot, S) => { const m = lab(); if (!m || !m.kit) return ''; const [dark, accent] = m.kit.now(); return url(slot, [dark, accent, S.L, S.done ? 1 : 0, S.st | 0, Math.round((S.f || 0) * 20), S.state, S.mood, S.site, S.seed].join('|'), () => svg({ ...S, f: Math.round((S.f || 0) * 20) / 20 }, dark, accent)); },
    /* the cloths to lay over it, in hundredths of the picture: [address, left, top, width, whose]; who: the
       opener's id when it is another nation's mission here */
    flags: (slot, S, own, host, who) => {
      const v = viewOf(S.L), F = FLY[S.L], off = S.state === 'war' || S.state === 'expelled', at = (u, b, k) => u ? [u, (b[0] - v[0]) / v[2] * 100, (b[1] - v[1]) / v[3] * 100, b[2] / v[2] * 100, k] : null;
      return [off ? null : S.done ? at(flagUrl('own' + (who || ''), own), F.own, 'own') : F.was ? at(flagUrl('own' + (who || ''), own), F.was, 'own') : null, at(flagUrl(who ? 'home' : slot, host), F.host, 'host')].filter(Boolean);
    },
    svg, VIEW, FLY, STONE
  };
};

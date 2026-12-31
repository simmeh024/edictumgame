/* ───────── portraits: ten more of everything (19 December 2026) ─────────
   The owner asked for ten new pieces for each part of the portraits (Customise › Portraits). Their names, the skin
   colours, the inks, the nicknames and where each row's new pieces start (PT10) stay in the game
   (game/parts/js/2026-12-19-portrait-ten.js); their drawings live here, fetched the first time a portrait wears one or
   the Portraits section is opened, to keep the start-up total under its ceiling (scripts/load-budget.json).
   - hair(i, bk, nk): a new hair's outline for ptBust, as ptHairNew gives the older ones: the crown and back of the
     bust's outline, the hair's own outline (hp), cover (the hair hides the ear) and add (a shape added to both, a bun
     or a knot).
   - draw(stage, X): ptBust's hook (ptHook), called at each layer with what it knows of the bust (X.lay, the layers so
     far; X.L the look; X.SK the skin colour or null; X.HR the hair's own class, ink or silver; X.PP the outline's
     points...): h after the hair, e after the facial hair, d after the dress, x after the details, w after the headwear.
     The long beards fall over the dress, so they are drawn at d.
   - masks(): the ten new rings, as mask images for .cv-med.cv-rg11 … cv-rg20, like ptMasks' own.
   Every piece is drawn as the older ones are: the ink (k), silver hair (g), paper lines (l), paper cuts (f), paper (F),
   ink lines (n) and lines in the skin's own darker tone (m), so it reads in one ink, in a skin colour, mirrored, on a
   banknote and as a silhouette. G is what the game lends this file (LZ_API.ptmore). */
(window.EdictumLazy || (window.EdictumLazy = {})).ptmore = function (G) {
  'use strict';
  const { ptQ, ptLeaf, ptTp, ptCuts, ptCut, ptK, ptL, ptM, ptN, ptC, ptInP, ptBraid, ptSeg, ptPt, ptR2, ptT, cvF, cvSmooth, rng, hash, PT_RT, PT10 } = G;
  const F = d => `<path class="F" d="${d}"/>`;
  const E = (x, y, rx, ry) => `M${cvF(x - rx)} ${cvF(y)}A${rx} ${ry} 0 1 1 ${cvF(x + rx)} ${cvF(y)}A${rx} ${ry} 0 1 1 ${cvF(x - rx)} ${cvF(y)}Z`;
  /* a line in paper on the engraving, in the ink on a skin colour */
  const PL = (X, d, w, a) => X.SK ? ptN(d, w, a) : ptL(d, w, a);
  /* a polyline through points */
  const poly = (P, close) => 'M' + P.map(p => cvF(p[0]) + ' ' + cvF(p[1])).join('L') + (close ? 'Z' : '');
  /* points along a cubic or a quadratic, and a band of width w(t) along them */
  const band = (Q, w) => { const A = [], Z = []; Q.forEach((p, i) => { const t = i / (Q.length - 1), ww = w(t), nx = -p.ty, ny = p.tx; A.push([p.x + nx * ww, p.y + ny * ww]); Z.push([p.x - nx * ww, p.y - ny * ww]); }); return poly([...A, ...Z.reverse()], 1); };
  /* the outline's x range across height y (where a horizontal line crosses it), for stripes over the clothes */
  const xsAt = (P, y) => { const xs = []; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi)); } return xs.sort((a, b) => a - b); };

  /* ── hair: the outline ── */
  const SB = (bk, nk) => [[24.4, 75.4], [37.4 + nk * .3, 69.6], [39 + nk * .3, 62.2], [35.6 + bk, 55], [33.4 + bk, 45]];
  const SH = bk => [[38.8, 61], [35.6 + bk, 55], [33.4 + bk, 45]];
  const HL = [[60, 31.2], [57.4, 33.6], [55.4, 37.6], [54.6, 43.4], [52.8, 42.4], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45.2, 49], [43.4, 54.8], [40.8, 59.8]];
  const TIGHT = bk => [[35.7 + bk, 35.2], [40.4, 28.6], [48.3, 25.4], [56, 26.6], [60.8, 31]];
  const KNOTS = bk => [[39.6, 29.4, 2.9], [45.3, 25, 3.1], [52.2, 24.4, 3.1], [58, 27, 2.7], [35.6 + bk, 37.4, 2.6]];
  const TOPKNOT = 'M40.4 28.6C42 25.4 46.4 22.4 50.6 21.4C52.6 21 54 21.8 53.6 23.2C53.2 24.4 50.8 25 48.2 25.8C45.6 26.8 43.2 28.4 41.8 30Z';
  function hair(i, bk, nk) {
    const sb = SB(bk, nk), sh = SH(bk);
    if (i === 26) { const crown = TIGHT(bk); return { crown, back: sb, hp: [...sh, ...crown, ...HL] }; }
    if (i === 27) { const crown = [[35.4 + bk, 34.8], [39.8, 27.6], [47, 23.4], [54.8, 23.6], [60, 26.4], [62.8, 30.2], [63.2, 33.2]];
      return { crown, back: sb, hp: [...sh, ...crown, [61.6, 34], [60.4, 33], [59.2, 35.2], [57.6, 34.4], [56.2, 37.2], [55, 40.8], [54, 44.6], [52.6, 42], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45.4, 48], [44, 52.4], [42.6, 54.6], [41.2, 57.4]] }; }
    if (i === 28) { const crown = TIGHT(bk), add = KNOTS(bk).map(([x, y, r]) => E(x, y, r, r)).join(''); return { crown, back: sb, hp: [...sh, ...crown, ...HL], add }; }
    if (i === 29) { const crown = [[33.4 + bk, 33.6], [39, 25.4], [48.5, 21.8], [57.6, 23.6], [61.8, 29.6]], back = [[21.6, 79], [27.4, 77.4], [26.4, 69], [28.2, 61.4], [28.6, 53], [31.8 + bk * .6, 44.8]];
      return { crown, back, cover: 1, hp: [...back.slice(1), ...crown, [60, 31.2], [57.2, 34], [55.4, 38.6], [54.6, 44], [54, 50.4], [53.6, 56.4], [52.6, 62.2], [50, 64.2], [47.4, 61.6], [45.4, 65], [42, 67.4], [38.8, 70.4], [35.2, 73.6], [31.4, 77.8]] }; }
    if (i === 30) { const crown = [[35.2 + bk, 34.4], [40.4, 27.4], [48.4, 23.8], [56.2, 25], [61.2, 29.8]];
      return { crown, back: sb, hp: [...sh, ...crown, [60.6, 31.4], [57.8, 33], [55.8, 36.8], [54.8, 43], ...HL.slice(4)] }; }
    if (i === 31) { const crown = [[36 + bk, 35.2], [39.2, 28.8], [43, 22.6], [50.4, 19.4], [57.8, 20.4], [62.8, 24], [64.8, 27.8], [63.2, 29.8], [61.4, 30.8]];
      return { crown, back: sb, hp: [[38.6, 31.8], ...crown.slice(1, 8), [60.4, 30.2], [56.8, 29.6], [52, 29.6], [46.4, 30.6], [41.8, 32.4]] }; }
    if (i === 32) { const crown = [[34.4 + bk, 36], [33.8, 28.6], [36.2, 20.4], [41.6, 14.4], [48.6, 11.8], [55.6, 13.4], [60.2, 18.6], [62, 24.6], [61.8, 29.6]];
      return { crown, back: sb, hp: [...sh, ...crown, ...HL] }; }
    if (i === 33) { const crown = [[33.2 + bk, 33.8], [38.8, 25.4], [48.5, 21.6], [57.8, 23.4], [62.2, 28.6], [63.8, 32.4], [64.2, 35.8]], back = [[24.4, 75.4], [37.4 + nk * .3, 69.6], [39.6 + nk * .3, 63.4], [39.6, 60.6], [32.6 + bk * .6, 60.2], [31 + bk * .8, 48]];
      return { crown, back, cover: 1, hp: [[32.6 + bk * .6, 60.2], [31 + bk * .8, 48], ...crown, [63.6, 36.2], [58.8, 36.2], [57, 37.8], [56.2, 41], [55.8, 46], [55.4, 51.4], [55, 56.4], [54.8, 59.8], [47, 60.4], [40, 60.8]] }; }
    if (i === 34) { const crown = [[35.4 + bk, 34.8], [40.4, 27.8], [48.4, 24.4], [56.4, 25.8], [61.2, 30.6]];
      return { crown, back: sb, hp: [...sh, ...crown, [60, 31.2], [57.8, 33.2], [56.4, 36], [57.6, 38.6], [55.6, 41.2], [54.6, 43.4], ...HL.slice(4)] }; }
    if (i === 35) { const crown = [[35.8 + bk, 35.4], [40.4, 28.8], [48.2, 25.6], [55.8, 26.8], [60.6, 31.2]];
      return { crown, back: sb, add: TOPKNOT + E(40.6, 29.4, 1.9, 1.9), hp: [...sh, [34.8 + bk, 38.4], [37.6, 33.6], [40.6, 31.6], [43.8, 33.8], [46.4, 38.4], [47.2, 40.4], [45.6, 43.6], [45.2, 49], [43.4, 54.8], [40.8, 59.8]] }; }
    return null;
  }
  /* spirals: a coil of t turns from radius r0 in, at (x, y) */
  const spiral = (x, y, r0, t, a0) => { let d = ''; const N = Math.round(t * 14); for (let i = 0; i <= N; i++) { const u = i / N, a = (a0 || 0) + u * t * 6.2832, r = r0 * (1 - u * .82); d += (i ? 'L' : 'M') + cvF(x + r * Math.cos(a)) + ' ' + cvF(y + r * Math.sin(a)); } return d; };
  /* fine dots inside an outline (a buzz cut, shaved sides), off the face and the ear */
  const fuzz = (X, A, seed, step, r) => { const R = rng(hash(seed)); let dt = '', row = 0;
    for (let y = 18; y < 62; y += step, row++) for (let x = 26 + (row % 2) * step / 2; x < 64; x += step) { const jx = x + (R() - .5) * step * .5, jy = y + (R() - .5) * step * .5;
      if (!ptInP(A, jx, jy) || !ptInP(X.PP, jx - .4, jy) || !ptInP(X.PP, jx + .4, jy) || !ptInP(X.PP, jx, jy - .4) || (jx > 46.6 && jx < 51.8 && jy > 41.6 && jy < 50)) continue; dt += ptC(jx, jy, r); }
    return dt; };
  function hairDraw(X) {
    const H = X.hair, bk = X.bk, HR = X.HR, lay = X.lay, paperDots = (dt, a) => X.SK ? `<path class="${X.grey ? 'g' : 'k'}" d="${dt}" fill-opacity="${a + .15}"/>` : `<path class="${X.grey ? 'g' : 'f'}" d="${dt}" fill-opacity="${a}"/>`;
    if (H === 26) { lay.push(paperDots(fuzz(X, [...SH(bk), ...TIGHT(bk), ...HL], 'buzz', 1.15, .22), .5), ptL('M41.4 30.4Q47 27.4 53.6 28.4', .6, .25)); }
    if (H === 27) lay.push(ptCut([[40.2, 28.8, 50, 23.8, 61.6, 31.6], [39, 33, 49, 27.6, 59.6, 34.2], [42, 37.2, 50, 31.4, 57.4, 35.4], [43.6, 39.4, 50.4, 34, 55.8, 38.2]], .38, .62, PT_RT),
      ptCut([[44.6, 47.6, 44.2, 51.6, 43.2, 54.2], [40.6, 50.4, 41.4, 54.6, 41.4, 57.2]], .3, .5, PT_RT));
    if (H === 28) { let sp = '', pt = ''; for (const [x, y, r] of KNOTS(bk)) sp += spiral(x, y, r * .82, 1.6, 2.4);
      lay.push(HR(KNOTS(bk).map(([x, y, r]) => E(x, y, r, r)).join('')), ptL(KNOTS(bk).map(([x, y, r]) => E(x, y, r, r)).join(''), .45, .85), ptL(sp, .38, .8));
      for (const [a, b] of [[[41.4, 26.2], [44.6, 33.6]], [[48.2, 22.6], [50.2, 30.4]], [[55, 23], [56, 30.6]], [[36.6, 33.2], [42, 38.4]]]) pt += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
      lay.push(ptL(pt, .35, .55)); }
    if (H === 29) { let rl = ''; for (const [cx, y0, y1, w] of [[52.4, 45, 61.4, 1.35], [46.8, 47, 63.6, 1.5], [41.2, 50, 68.6, 1.55], [35.2, 47, 74, 1.6], [30, 52, 77.6, 1.45]]) {
        const N = Math.round((y1 - y0) / 2.6), st = (y1 - y0) / N; for (let k = 0; k <= N * 10; k++) { const t = k / 10 * 6.2832, x = cx + w * Math.sin(t), y = y0 + st * k / 10 - w * .75 * Math.cos(t) + w * .75; rl += (k ? 'L' : 'M') + cvF(x) + ' ' + cvF(y); } }
      lay.push(ptL(rl, .36, .72), ptCut([[58.8, 27.4, 48.6, 24.2, 37.6, 31.4], [59.4, 31, 50, 28.6, 38.6, 37.2]], .32, .5)); }
    if (H === 30) { let ln = ''; for (let k = 0; k < 6; k++) ln += `M${cvF(59.4 - k * .5)} ${cvF(31.2 + k * 1.5)}Q${cvF(48 - k * .3)} ${cvF(24.4 + k * 2.7)} ${cvF(36 + bk - k * .1)} ${cvF(36 + k * 3.4)}`;
      lay.push(ptL(ln, .34, .55), ptCut([[56.6, 26.8, 48, 24.4, 40, 28.8]], .55, .55), ptCut([[36.4 + bk, 52.6, 35.6 + bk, 56.6, 37.6, 59.4]], .3, .5)); }
    if (H === 31) { const top = [[38.6, 31.8], [39.2, 28.8], [43, 22.6], [50.4, 19.4], [57.8, 20.4], [62.8, 24], [64.8, 27.8], [63.2, 29.8], [60.4, 30.2], [56.8, 29.6], [52, 29.6], [46.4, 30.6], [41.8, 32.4]];
      const side = [[35.8 + bk, 36], [38.6, 31.8], [41.8, 32.4], [46.4, 30.6], [52, 29.6], [56.8, 29.6], [60.4, 30.8], [57.4, 33.6], [55.4, 37.6], [54.6, 43.4], [52.8, 42.4], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45.2, 49], [43.4, 54.8], [40.8, 59.8], [38.8, 61], [35.6 + bk, 55], [33.4 + bk, 45]];
      if (X.SK) lay.push(X.grey ? `<path class="g" d="${cvSmooth(top)}"/>` : `<path class="c" d="${cvSmooth(top)}"/>`);
      lay.push(paperDots(fuzz(X, side, 'undercut', 1.05, .2), .45), ptL('M41.8 32.4Q46.4 30.6 52 29.6Q56.8 29.4 60.4 30.4', .55, .85),
        ptCut([[40.4, 30.6, 47.4, 21.8, 62.4, 25], [42.6, 31.4, 50, 24, 63.4, 28.2], [45.6, 30.8, 52.6, 26.4, 60.2, 29.4]], .4, .7, PT_RT)); }
    if (H === 32) { let sw = ''; for (const [y, b] of [[16.8, 2.2], [20.6, 3.4], [24.4, 4.2], [28.2, 4.6]]) sw += `M${cvF(35.4 + (y - 16) * .02)} ${cvF(y + 6.4)}Q${cvF(47.6)} ${cvF(y - b)} ${cvF(61.2 - (28.2 - y) * .18)} ${cvF(y + 2.2)}`;
      lay.push(ptL(sw, .4, .62), ptCut([[60.6, 26.4, 57.6, 30.2, 55, 33.8], [47.4, 14, 54.4, 13.8, 59.4, 18.4]], .4, .6)); }
    if (H === 33) lay.push(ptCut([[37.6, 27.4, 34.6, 42, 35.6, 59], [43, 23.8, 40.8, 40, 41.4, 59.8], [48.4, 22.4, 46.8, 40, 47.2, 59.8], [53.6, 23, 52.4, 40, 52.6, 59.4]], .38, .5),
      ptL('M55 59.6L32.8 60', .6, .85), ptL('M63.6 36.2L58.4 36.2', .6, .9), ptL('M59.4 27.4L59.2 35.6M61.4 29L61.4 35.8M57.2 26.4L56.8 35.8', .3, .55));
    if (H === 34) { let wv = ''; for (let k = 0; k < 5; k++) { const y0 = 27 + k * 5.4, lo = [35.6, 35.4, 35.4, 36.4, 38.4][k], hi = [59, 58, 55.6, 43.2, 42][k]; let s = ''; /* on the hair only: not over the ear and the cheek */ for (let j = 0; j <= 48; j++) { const u = j / 48, x = 59 - u * 23.4 - k * .4, y = y0 + u * 6 + Math.sin(u * 6.2832 * 1.5) * 1.6; if (x >= lo && x <= hi) s += (s ? 'L' : 'M') + cvF(x) + ' ' + cvF(y); } wv += s; }
      lay.push(ptL(wv, .5, .7), ptL(spiral(57.2, 38.8, 1.5, 1.3, 3.6), .4, .85)); }
    if (H === 35) { lay.push(HR('M38.4 28.6L42.2 30L44.8 35L34 41.6Q34.8 33 38.4 28.6Z'), HR(TOPKNOT + E(40.6, 29.4, 1.9, 1.9)), ptL(TOPKNOT, .4, .85), ptL('M43.6 26.6L45 28.6M45.6 25.2L47 27.2', .55, .9), ptCut([[44.6, 26.2, 48.4, 23.6, 52.8, 22.2]], .3, .6),
      ptL('M47.4 28.4Q53 28 58.2 30.8', .7, .3), ptCut([[36.2 + bk, 40.4, 38.8, 34.6, 43.4, 34.8], [36 + bk, 46.6, 39.6, 40, 44.8, 40.8]], .32, .5)); }
  }

  /* ── facial hair ── */
  const MOUS = 'M60.6 48.2C62.4 47 65.6 46.9 67.4 48.4C68.2 49.6 67.8 51.2 66.8 52.2C65.8 51 64.2 50.6 62.4 50.8C61.4 50.6 60.8 49.6 60.6 48.2Z';
  const mousCuts = [ptCut([[62.2, 48.2, 62.9, 49.4, 63.4, 50.4], [64.2, 47.8, 65, 49.2, 65.3, 50.5], [66.1, 48.2, 66.9, 49.5, 66.7, 51]], .32, 0, PT_RT), ptCut([[60.8, 48.1, 62.4, 47.3, 64.3, 47.5]], .2, .5)];
  const BEARD_TOP = 'M52 40C53 44.4 55.6 48.4 59.4 50.2L61.4 51.2C62.8 51.8 64.2 52 65.2 52.6';
  function faceHair(X) {
    const e = X.E, HR = X.HR, lay = X.lay, cn = X.chin, edge = (d, w) => X.SK ? '' : ptL(d, w || .3, .55);
    if (e === 10) { const s = 'M60.2 48.4C61.4 46.8 64.2 46.4 66.6 47C68.4 47.6 69.4 49.2 69.2 51C69 52.8 68.2 54.4 67.2 55.4C66.6 54.4 65.8 53.8 65 53.8C64.4 54.6 63.6 54.8 63 54.4C62.6 53.2 61.8 52.6 61 52.4C60.4 51.2 60.1 49.8 60.2 48.4Z';
      lay.push(HR(s), ptCut([[61.4, 48, 61.4, 50.6, 61.6, 52.6], [62.8, 47.6, 63, 50.4, 63.4, 53.8], [64.4, 47.4, 64.6, 50.6, 65, 53.6], [66, 47.6, 66.4, 50.8, 66.6, 54.2], [67.6, 48.4, 68.2, 51, 67.6, 54.4, .36]], .42, 0, PT_RT),
        ptCut([[62.6, 52.4, 63, 53.4, 63.2, 54.2], [65.4, 52.8, 65.6, 53.8, 65.4, 54.6], [67.4, 52.6, 67.6, 53.6, 67.2, 54.8]], .24, .75, PT_RT), ptCut([[60.6, 48.2, 62.8, 46.8, 66, 47]], .22, .5)); }
    if (e === 11) { const s = 'M61.2 49.6Q63.6 48 66 48.2Q66.4 48.8 65.8 49.3Q63.6 49.3 61.4 50.5Z'; lay.push(HR(s), edge('M61.4 50.5Q63.6 49.3 65.8 49.3', .26)); }
    if (e === 12) { const bar = `M61.4 50.4C62 52.6 62 55.6 61.6 58.2L60.8 60.4L59.2 60.2C59.6 57.2 59.8 54 59.6 51.2Z`;
      lay.push(HR(MOUS + bar), ...mousCuts, ptCut([[60.6, 51.6, 60.8, 55.4, 60.2, 59.6]], .3, .7, PT_RT), edge('M59.4 51.4C59.8 54 59.6 57.2 59.2 60.2', .28)); }
    if (e === 13) { const s = `M63 52.8C64.2 53 ${cvF(65 + cn * .3)} 53.9 ${cvF(64.8 + cn * .3)} 55.4C64.5 56.8 63.6 57.8 62.8 57.6C62.2 56.6 62.2 54.4 63 52.8Z`; lay.push(HR(s), edge(s, .3), ptCut([[63.2, 53.6, 63.5, 55.2, 63.2, 57], [64.2, 54, 64.3, 55.2, 63.9, 56.6]], .24, .75, PT_RT)); }
    if (e === 14) { const s = `M52.2 41C51.4 45 51.2 50 51.8 54.4C52.6 58.6 55 61.2 58.4 62.4C61.6 63.4 ${cvF(64.8 + cn * .5)} 62.2 ${cvF(66 + cn)} 59.4C${cvF(66.8 + cn)} 57.6 66.4 55.4 65 54.4C64.2 53.8 63.4 53.8 63 54.4C62.4 56.2 61.4 57.6 59.8 58C57.6 58.4 55.8 56.8 55 54C54.2 50.6 53.8 46 53.8 41.6Z`;
      lay.push(HR(s), ptCut([[52.6, 43, 52.4, 48, 53.2, 53.4], [54.4, 53.6, 55.6, 57.6, 58.2, 60.4], [58.4, 59, 61, 60.4, 63.4, 60.6], [63.4, 55.2, 64.8, 57, 64.8, 59.6, .3]], .4, 0, PT_RT), edge('M53.8 41.6C53.8 46 54.2 50.6 55 54C55.8 56.8 57.6 58.4 59.8 58C61.4 57.6 62.4 56.2 63 54.4', .3)); }
    if (e === 17) { const s = 'M52.6 41C53.4 45 55.6 48.6 59 50.4L61.2 51.4C62.6 52 63.8 52.2 64.8 52.6C66 53.2 66.4 54.8 66 56.4C66.2 58.2 65.4 59.8 64 60.6C62.6 61.6 60.6 61.8 59 61.2C56.6 60.4 54.4 58.4 53.2 55.6C52.4 53 52.2 49.8 52.2 46.8C52.2 44.6 52.4 42.6 52.6 41Z';
      lay.push(HR(s), ptCut([[53, 43.4, 52.8, 47.6, 53.6, 51.8], [55.2, 48.6, 55, 52.4, 56.4, 56.2], [58, 51.4, 57.8, 55, 59, 58.6], [61, 53, 61, 56.4, 61.6, 59.6], [63.6, 54.4, 64.2, 57, 63.6, 59.6, .3]], .34, 0, PT_RT),
        HR(MOUS), ...mousCuts, ptCut([[61.6, 51.5, 63.6, 51.7, 65.9, 52.5]], .24, .85)); }
  }
  function longBeard(X) {
    const e = X.E, HR = X.HR, lay = X.lay, edge = (d, w) => X.SK ? '' : ptL(d, w || .3, .55);
    if (e === 15) { const s = BEARD_TOP + 'C66.8 53.4 67.6 55.4 67.2 57.4C67.9 61 67.8 65 67.2 68.6C66.9 71 67.2 73 68 75.4C65.6 74.4 64 72.2 63.4 69.8C62.8 72.4 61.6 74.8 59.6 77C59 73.6 58.4 70.4 57 67.6C54.2 64.2 52.2 60.4 51.4 56.4C50.8 53 50.8 49.6 51 46.4C51.2 44 51.4 42 52 40Z';
      lay.push(HR(s), ptCut([[52.7, 43.4, 52.3, 48.8, 53.6, 54.6], [55, 48.2, 54.6, 56, 56.8, 63.4], [57.8, 51.2, 57.4, 60, 59.6, 70.4], [60.9, 53.2, 60.4, 62, 61, 72.4], [63.5, 54.6, 64.2, 62, 64.6, 69.8], [65.6, 56.2, 66.4, 63, 66.8, 72.6, .36]], .44, 0, PT_RT),
        ptCut([[60.6, 70.8, 60.4, 73.4, 59.8, 75.6], [65.4, 69.8, 66, 72, 67.2, 74.4]], .26, .8, PT_RT), ptCut([[52.2, 40.8, 53.6, 45.8, 58.8, 49.9]], .22, .45), HR(MOUS), ...mousCuts); }
    if (e === 16) { const s = BEARD_TOP + 'C66.6 53.6 67.2 55.2 67 57L67.4 70.4C67.4 71.6 66.6 72.4 65.4 72.4L57 72.6C55.6 72.6 54.6 71.8 54.4 70.6C53.6 66.6 52 62.6 51.4 58C50.8 53.6 50.8 46 52 40Z';
      const P = [[52, 40], [59.4, 50.2], [65.2, 52.6], [67, 57], [67.4, 70.4], [65.4, 72.4], [57, 72.6], [54.4, 70.6], [51.4, 58], [51, 46]];
      let cu = '', rows = ''; for (const y of [55.2, 58.6, 62, 65.4, 68.8]) { rows += `M${cvF(52 + (y - 50) * .18)} ${cvF(y + 1.7)}L67.2 ${cvF(y + 1.7)}`; for (let x = 53.4 + (y % 2) * .6; x < 66.6; x += 2.3) if (ptInP(P, x, y) && ptInP(P, x + 1, y + 1) && ptInP(P, x - 1, y - 1)) cu += spiral(x, y, .95, 1.4, (x * 7) % 6); }
      lay.push(HR(s), ptL(cu, .3, .8), ptL(rows, .3, .45), ptCut([[52.6, 43, 53.2, 47.6, 56.6, 51.4], [54.6, 46, 56, 49.4, 59.6, 52.2]], .3, .55),
        HR('M61 48C63.4 47.5 65.6 47.9 66.4 48.9C67.8 48.5 69 47.2 69.3 45.2C70.3 47.2 69.8 49.6 67.9 50.6C66.4 51.3 64.6 50.9 63 50.5Z'), ptL(spiral(69, 46.6, 1.1, 1.2, 1), .3, .8), ptCut([[62.4, 48.3, 63.4, 49.3, 63.9, 50.3], [64.6, 48.3, 65.5, 49.2, 66.2, 49.8]], .28, 0, PT_RT)); }
    if (e === 18) { const s = BEARD_TOP + 'C66.8 53.4 67.6 55.4 67.2 57.4C67.4 60 66.2 62.4 64.6 64C63.6 65 62.6 65.4 61.6 65C58 63.8 54.4 61 52.4 57C51 53 50.8 46 52 40Z';
      const Q = ptQ([63.2, 64.2], [65, 72], [62, 80.6], 9), br = ptBraid(Q, t => 1.45 - .45 * t), e2 = Q[Q.length - 1];
      lay.push(HR(s + br), ptCut([[52.7, 43.4, 52.3, 48.8, 53.6, 54.6], [55, 48.2, 54.8, 54.6, 56.8, 59.6], [57.8, 51.2, 57.6, 56.6, 59.6, 62], [60.9, 53.2, 60.8, 58.4, 62, 63.4], [63.6, 54.6, 64.4, 58.4, 63.8, 62.4, .36]], .42, 0, PT_RT),
        ptL(br, .32, .85), F(E(e2.x, e2.y + 1.2, 1.1, 1.3)), ptN(E(e2.x, e2.y + 1.2, 1.1, 1.3), .3, .9), `<path class="k" d="${ptCuts([[e2.x, e2.y + 2.2, e2.x - .6, e2.y + 3.6, e2.x - 1.2, e2.y + 5], [e2.x, e2.y + 2.2, e2.x + .2, e2.y + 3.8, e2.x + .6, e2.y + 5.2]], .5, PT_RT)}"/>`,
        HR(MOUS), ...mousCuts); }
    if (e === 19) { const s = 'M61.2 56.4C62.6 57.2 64 57.4 65.4 57L66.8 69.6C67 71.2 66.4 72.6 65 73.2C64 72.6 63.4 71.4 63.2 70.2L60.6 58.4Z';
      lay.push(HR(s), edge(s, .35), ptL('M61.4 59.6L65.8 59.2M61.9 62.2L66.1 61.8M62.4 64.8L66.4 64.4M62.9 67.4L66.7 67M63.3 70L66.9 69.6', .32, .7), PL(X, 'M61 57.4Q55.4 58.6 50.8 49', .45, .85)); }
  }

  /* ── dress: the clothes below the neckline, as the skin colour's own clothes are drawn ── */
  const clothes = X => { const fi = X.back.length + X.crown.length, fr = fi + 11, end = ptPt(X.PP[fr]); return { d: `M${end}${ptSeg(X.PP, fr, 1)}Q47 72.8 ${end}Z`, P: [...X.PP.slice(fr), X.PP[0], X.PP[1], [47, 72.2]] }; };
  function dress(X) {
    const D = X.D, lay = X.lay, SK = X.SK;
    if (D < PT10.d) return;
    const C = clothes(X), inC = (x, y, m) => ptInP(C.P, x, y) && (!m || ptInP(C.P, x - m, y) && ptInP(C.P, x + m, y) && ptInP(C.P, x, y - m) && ptInP(C.P, x, y + m));
    if (D === 26) { const flap = 'M38.6 68.6L26.8 75L31 85.2L47 77.8L44.6 72.4Z', inner = 'M39 70.6L29.4 75.8L32.2 82.6L45 76.6L43.4 73.2Z';
      lay.push(F(flap), ptN(flap, .4, .9), ptN(inner, .45, .9), ptN('M39.4 72.4L31 77M33.2 80.8L44 76', .3, .7), F('M56.4 66.4L61.6 73.4L63.4 80.6L60.2 80.2L58.2 74Z'), ptN('M56.6 66.8L60.2 74.6', .4, .8),
        F('M60.2 74.2C61.6 73 63.8 73.6 64 75.4C63.6 77 61.6 77.4 60.4 76.4Z'), ptN('M60.2 74.2C61.6 73 63.8 73.6 64 75.4C63.6 77 61.6 77.4 60.4 76.4Z', .3, .9),
        F('M61.4 76.8L60.4 83.6L62 83L62.8 77Z'), ptN('M61.4 76.8L60.4 83.6L62 83L62.8 77Z', .28, .85)); }
    if (D === 27) { const band = 'M38.6 63.8Q48 63.4 56.6 61.4Q58.8 61.8 59 64.2L59.2 68.4Q48 71.4 38.2 71.4Z'; let fr = '', sl = '', lb = '';
      ptQ([38.8, 63.8], [48, 63.2], [57.8, 61.4], 13).forEach((p, i) => { if (i % 1 === 0) fr += `M${cvF(p.x - .7)} ${cvF(p.y)}A.7 .7 0 0 1 ${cvF(p.x + .7)} ${cvF(p.y)}`; });
      for (const [x, y] of [[42, 76.6], [45.4, 75.4], [48.8, 74.6], [43.6, 81.2], [47, 80], [50.4, 79.2], [44.8, 85.6], [48.4, 84.6], [51.8, 83.8]]) sl += `M${x} ${y}l1.1 2.4`;
      ptQ([26.6, 78.6], [33.4, 72.2], [40.4, 72.6], 7).forEach(p => { lb += E(p.x, p.y, 1.2, 1.2); });
      lay.push(ptK(band), ptL(band, .55, .9), ptL(fr, .4, .9), ptL('M59.2 68.6Q60.6 77.4 63.4 86', .8, .9), `<path class="F" d="${[0, 1, 2, 3, 4, 5].map(i => ptC(59.6 + i * .6, 70.4 + i * 2.6, .52)).join('')}"/>`,
        PL(X, sl, .55, .85), ptK(lb), ptL(lb, .4, .85), ptL('M38.4 75.8Q46 73.8 57.8 75.2M39 82.4Q47 80.4 59.8 81.6', .3, .4)); }
    if (D === 28) { let rg = ''; const hem = 'M37.2 69.8Q47.4 74.6 59.6 71.2', under = (x, y) => x < 37.4 ? y > 70.4 : x > 60 || y > 70.6 + 1.98 * Math.sin((x - 37.4) / 22.6 * Math.PI);
      for (let y = 69.4, row = 0; y < 100; y += 1.75, row++) for (let x = 8 + (row % 2) * 1.45; x < 92; x += 2.9) if (inC(x, y, 1) && inC(x + 2.4, y, .6) && under(x, y) && under(x + 2.6, y)) rg += `M${cvF(x)} ${cvF(y)}a1.45 1.55 0 0 0 2.9 0`;
      lay.push(ptL(rg, .55, .92), ptL(hem, 1.5, .95), ptN(hem, .4, .7)); }
    if (D === 29) { const lap = 'M56.4 66.6Q57.6 72.6 60.4 77L57.8 78.4L62 81.8L63.2 86';
      lay.push(F(C.d), ptN(C.d, .55, .9), ptN(lap, .6, .95), ptN('M60.2 66.6Q61.8 70.6 62 73', .45, .85), ptK('M58.2 67L59.8 67.2L60.8 71.4L59.9 74.8L59 71.4Z'),
        ptN('M47.4 79.4h6.4v6.6', .45, .8), ptK('M48.6 76.6h.9v3.4h-.9ZM50.6 77.4h.9v2.6h-.9ZM52.6 76.2h.8v3.8h-.8Z'), ptN('M33.4 78.4Q38 76 42.6 75.4', .35, .5)); }
    if (D === 30) { const R = rng(hash('floral-shirt')); let fl = '', ct = '';
      for (let y = 71.6, row = 0; y < 92; y += 4.4, row++) for (let x = 22 + (row % 2) * 2.6; x < 72; x += 5.2) { const jx = x + (R() - .5) * 1.6, jy = y + (R() - .5) * 1.4, r = 1.5 + R() * .4, a0 = R() * 72; if (!inC(jx, jy, r + .6)) continue;
        for (let k = 0; k < 5; k++) fl += ptLeaf(jx, jy, a0 + k * 72, r * 1.3, r * .55); ct += ptC(jx, jy, r * .28); }
      const col = 'M56.6 66.2L62.8 70.6L58.6 73.4ZM38.4 67.6Q44 71.2 50.6 70.6L48.2 74.6Q42.2 73.6 37.4 70.4Z';
      if (SK) lay.push(`<path d="M56.6 66.4L60.4 72.2Q58.6 74.6 57.4 76.4Q56.4 71.4 56.4 66.6Z" fill="${SK[0]}"/>`);
      lay.push(F(fl), ptK(ct), F(col), ptN(col, .35, .9), ptN('M58.6 73.4Q58.4 79 60.6 86', .5, .8)); }
    if (D === 31) { let st = '', zz = '';
      for (const [y0, h, kind] of [[73.2, 1.6, 'F'], [75.8, .55, 'F'], [77.4, 2.4, 'z'], [80.6, .55, 'F'], [82, 1.6, 'F'], [85, 2.4, 'z'], [88.2, 1.6, 'F']]) {
        const a = xsAt(C.P, y0), b = xsAt(C.P, y0 + h); if (a.length < 2 || b.length < 2) continue; const xl = Math.max(a[0], b[0]) + .4, xr = Math.min(a[a.length - 1], b[b.length - 1]) - .4;
        if (kind === 'F') st += `M${cvF(xl)} ${cvF(y0)}H${cvF(xr)}V${cvF(y0 + h)}H${cvF(xl)}Z`;
        else { st += `M${cvF(xl)} ${cvF(y0)}H${cvF(xr)}V${cvF(y0 + .4)}H${cvF(xl)}ZM${cvF(xl)} ${cvF(y0 + h - .4)}H${cvF(xr)}V${cvF(y0 + h)}H${cvF(xl)}Z`; let z = ''; for (let x = xl + .6, k = 0; x < xr - .6; x += 1.4, k++) z += (z ? 'L' : 'M') + cvF(x) + ' ' + cvF(y0 + (k % 2 ? h - .7 : .7)); zz += z; } }
      lay.push(F(st), PL(X, zz, .45, .9), ptN('M56.6 66.6L61 76.6', .5, .9), PL(X, 'M38.2 69.6Q47 74 56.8 67', .9, .85)); }
    if (D === 32) { const bd = 'M38.2 68.2Q48 72.6 56.6 66.4L64 80.2L60.8 81.6L55.4 71.4Q48 76.6 37.4 71.8Z'; let zz = '', dt = '';
      const A = ptQ([37.8, 70], [48, 74.6], [56, 68.8], 12); A.forEach((p, i) => { zz += (i ? 'L' : 'M') + cvF(p.x) + ' ' + cvF(p.y + (i % 2 ? .7 : -.7)); });
      for (let i = 0; i <= 6; i++) { const t = i / 6, x = 56.2 + t * 6.2, y = 69.6 + t * 10.8; zz += `M${cvF(x - .9)} ${cvF(y - .6)}L${cvF(x + .3)} ${cvF(y + .9)}L${cvF(x + 1.3)} ${cvF(y - .9)}`; dt += ptC(x + .2, y + .2, .28); }
      lay.push(F(bd), ptN(bd, .4, .9), ptK(dt), ptN(zz, .4, .9), ptL('M40.6 79.4Q47.4 77.6 54 79.2M42.4 85.4Q49 83.8 55.6 85.2', .35, .4)); }
    if (D === 33) { const pl = 'M36.8 69.4Q41.4 71.8 46 72.4L67.2 88.4L61.2 92.6L42 77.6Q33.8 74.8 29.6 73.4Z'; let dots = '';
      ptQ([31.6, 72.8], [44.6, 77.2], [64.6, 91.4], 16).forEach((p, i) => { if (i % 2 === 0) dots += ptC(p.x, p.y, .42); });
      lay.push(ptK('M37.4 68.2Q47 72.8 57 66.4L60 71.8Q47 75 36.8 70.8Z'), PL(X, 'M37.4 68.2Q47 72.8 57 66.4', .8, .8), F('M36.8 69.4Q41.4 71.8 46 72.4L67.2 88.4L66.2 89.2L45.4 73.6Q41 72.8 36.4 70.6Z'), F('M29.6 73.4Q33.8 74.8 42 77.6L61.2 92.6L62.4 91.8L42.8 76.4Q34.6 73.6 30.4 72.2Z'),
        `<path class="F" d="${dots}"/>`, PL(X, 'M38.6 72.8Q42.6 75.4 52.2 82.6M37.2 74.2Q41 76.8 50 83.8M40.2 71.6Q44 74 54.6 81.6', .3, .55)); }
    if (D === 34) { const nb = 'M38.4 62.8Q48 65.6 57 61.4L59.6 69.4Q48.6 74.6 37 71.6Z', cable = (a, b, c) => ptBraid(ptQ(a, b, c, 11), () => 2); let rib = '';
      for (let i = 0; i < 9; i++) { const x = 40 + i * 2.2; rib += `M${cvF(x)} ${cvF(64.6 - (i > 5 ? (i - 5) * .5 : 0))}Q${cvF(x - .2)} 68 ${cvF(x + .2)} ${cvF(72.2 - Math.abs(i - 4) * .35)}`; }
      lay.push(ptK(nb), ptL(nb, .6, .95), ptL(rib, .5, .8), ptL(cable([35, 75], [33, 86], [34, 100]) + cable([47.4, 76.4], [47, 88], [48.6, 101]) + cable([59.4, 74.8], [62, 86], [63, 100]), .55, .95), ptL('M28.6 77Q26.4 88 27 100M41 76.6Q39.8 88 40.6 101M53.6 76.2Q54.2 88 55.6 101M66.6 77.4Q69.4 88 70 99', .4, .55)); }
    if (D === 35) { const hood = 'M38.4 68.2C33.8 70.6 29.4 74.8 26.8 80.4C25.2 84 24.8 88 25.4 92L31.4 92C31 88 31.6 84.2 33.6 81C35.6 77.8 38.6 75.4 42.2 74Z', lin = 'M38.6 70.4C34.8 72.6 31.6 76 29.6 80.4C28.4 83.4 28 86.6 28.2 90';
      lay.push(F(hood), ptN(hood, .45, .9), ptN(lin, .9, .9), F('M56.4 66.4L60.6 67.4L61.6 72.4L58.6 74.4Q57 70.6 56.4 66.4Z'), F('M58.2 68.2h1.3v5.4h-1.3ZM59.9 68h1.3v5.2h-1.3Z'), ptN('M58.2 68.2h1.3v5.4h-1.3ZM59.9 68h1.3v5.2h-1.3Z', .25, .9),
        ptL('M58.6 74.4Q60.4 80 62.8 86M57.6 74Q59.2 80 61.2 86.6', .5, .85), ptL('M44 76.4Q46.6 80.6 46.8 88M48.4 75.2Q51 79.6 51.4 87.6', .3, .45)); }
  }

  /* ── details ── */
  function detail(X) {
    const x = X.X, lay = X.lay, SK = X.SK;
    if (x === 21) { const ln = E(61, 41.6, 2.4, 2.6); lay.push(`<path d="${ln}" fill="var(--sheet)" fill-opacity=".4"/>`);
      if (SK) lay.push(ptN(ln, .85), ptN('M59.6 43.9Q55.4 53 58 63.4Q59 67 57.6 70', .45, .85)); else lay.push(ptL(ln, .85, .95), ptL('M59.6 43.9Q55.4 53 58 63.4', .45, .8)); }
    if (x === 22) { const lens = 'M59 39.8C60.8 39 63.6 39.2 64.2 40.6C64.4 42.4 63.2 44.4 61.2 44.4C59.6 44.2 58.8 42.8 58.8 41.2C58.8 40.6 58.8 40.2 59 39.8Z';
      lay.push(ptK(lens), (SK ? ptN : ptL)('M59.2 40.4L50.4 41.8', .6, .9), ptL(lens, .5, .95), ptL('M60.4 41Q61.6 40.4 62.6 40.8', .35, .7)); }
    if (x === 23) { const fr = 'M56.6 65.2L60 66.4L66.6 75.4L62.6 83Q57.6 75 56.6 65.2Z', bow = 'M59.4 69L52.6 65.4C51.4 65 50.8 65.6 51 66.8L51.8 72.6C52 73.8 52.8 74.2 53.8 73.6L59.6 70.8ZM61.2 69.2L67.2 66.8C68.2 66.4 69 67 68.8 68.2L68 73.8C67.8 74.8 67 75 66.2 74.4L61 71Z', kn = 'M58.8 68.2L61.8 68.4C62.4 69.4 62.4 70.8 61.6 71.8L58.8 71.6C58 70.6 58 69.2 58.8 68.2Z';
      lay.push(F(fr), ptN('M60 66.4L66.6 75.4', .4, .6), ptK(bow), ptL(bow, .75, 1), ptK(kn), ptL(kn, .65, 1), ptL('M57.6 69.4L54.4 68.2M57.4 70.6L54.6 71.4M62.8 69.8L65.8 69M62.8 71L65.2 72', .45, .8), ptN('M63 77.6l.1 0M63.4 80.4l.1 0', .9, .8)); }
    if (x === 24) lay.push(SK ? `<path d="${ptC(60.6, 50.4, .5)}" fill="#2a1a12" fill-opacity=".85"/>` : F(ptC(60.6, 50.4, .7)) + ptK(ptC(60.6, 50.4, .42)));
    if (x === 25 && X.earOn) { let co = ''; for (let k = 0; k <= 80; k++) { const t = k / 80, a = t * 6.2832 * 9, y = 47.4 + t * 13.4, xx = 48.6 - t * 2 + .7 * Math.sin(a); co += (k ? 'L' : 'M') + cvF(xx) + ' ' + cvF(y + .35 * Math.cos(a)); }
      lay.push(PL(X, co + 'M46.6 60.8Q45.4 64.4 44.2 68', .32, .9), F(ptC(49.4, 45.8, .75)), ptN(ptC(49.4, 45.8, .75), .28, .9)); }
    if (x === 26) { const r = (a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), P = (u, v) => cvF(56.8 + u * c - v * s) + ' ' + cvF(45.6 + u * s + v * c); return `M${P(-2.6, -.75)}L${P(2.6, -.75)}Q${P(3.1, 0)} ${P(2.6, .75)}L${P(-2.6, .75)}Q${P(-3.1, 0)} ${P(-2.6, -.75)}Z`; };
      const pl = r(35) + r(-35); lay.push(F(pl), ptN(pl, .25, .85), ptK(ptC(56.8, 45.6, .3) + ptC(55.9, 44.9, .18) + ptC(57.7, 46.3, .18) + ptC(55.9, 46.3, .18) + ptC(57.7, 44.9, .18))); }
    if (x === 27) { let st = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .55 : 1.3; st += (i ? 'L' : 'M') + cvF(52.6 + r * Math.cos(a)) + ' ' + cvF(77 + r * Math.sin(a)); }
      lay.push(F(ptC(52.6, 77, 2.6)), ptN(ptC(52.6, 77, 2.6), .35, .95), ptN(ptC(52.6, 77, 2.05), .3, .7), ptK(st + 'Z')); }
    if (x === 28) { if (SK) lay.push(`<path d="${ptC(57.6, 48.2, 2.9)}" fill="#e0606c" fill-opacity=".26"/><path d="${ptC(57.8, 48.4, 1.7)}" fill="#e0606c" fill-opacity=".22"/>`);
      else { let h = ''; for (let k = -3; k <= 3; k++) { const w = Math.sqrt(Math.max(0, 7.3 - k * k * .8)); h += `M${cvF(57.6 + k * .85 - w * .45)} ${cvF(48.4 + w * .7)}L${cvF(57.6 + k * .85 + w * .45)} ${cvF(48.4 - w * .7)}`; } lay.push(ptL(h, .22, .5)); } }
    if (x === 29) { const body = 'M34.6 80C29.6 79.6 25.2 75.4 24.4 69.4C23.6 63 26.4 57.4 31.6 56.2C35.6 55.4 39 57.6 39.2 61C39.2 63 38.4 64.4 38.6 66.6C39.4 72 38.4 77 34.6 80Z', wing = 'M24.6 66C29 65.4 32.6 69.4 33 75C33.2 78.6 31.4 82.4 28.6 85C25.4 80 23 73 24.6 66Z', tail = 'M29.4 79.4C27.6 84.6 24.4 89.4 20.4 93.6L25.2 94.2C29.4 90 32.4 85 33.8 80Z', beak = 'M38.4 59.4C41.4 59.2 43.2 61.8 41.8 65.4C41 64.4 39.6 64 38.2 64Z';
      lay.push(ptT('bl', ptK(tail)), ptL(tail, .6, .9), ptT('rd', ptK(body)), ptL(body, .8, 1), ptT('gn', ptK(wing)), ptL(wing, .6, .95), ptCut([[26, 69, 30, 72, 30.8, 78], [25.6, 72.6, 28.2, 76, 29.4, 81], [26.4, 77, 27.6, 80, 28.6, 83]], .5, .9), F('M34.4 58.4C37.4 58 39 60 38.8 62.6C36.6 63.4 34.2 62.6 33.6 60.8C33.4 59.8 33.6 58.8 34.4 58.4Z'),
        ptT('au', F(beak)), ptN(beak, .5, .95), ptK(ptC(36, 60.4, .8)), ptN('M34.2 80.2l-.4 2.4M36.2 78.8l.2 2.4', .8, .9)); }
    if (x === 30) { const Q = ptQ([39.6, 70.6], [48, 83], [58.8, 72], 13); let ch = ''; Q.forEach((p, i) => { if (i && i < 12) ch += ptC(p.x, p.y, .5); });
      const hh = 'M49.4 82.6C44.9 77.5 47.9 73.9 49.9 76.9C52.1 73.9 54.8 77.8 49.9 84.1Z'; lay.push(F(ch), ptT('au', F(hh)), ptN(hh, .6, .95), ptN(ch, .2, .5)); }
  }

  /* ── headwear ── */
  function hat(X) {
    const w = X.H, lay = X.lay, H = (sil, lines) => lay.push(ptK(sil), ...lines);
    if (w === 31) { let st = ''; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? .5 : 1.1; st += (i ? 'L' : 'M') + cvF(58.4 + r * Math.cos(a)) + ' ' + cvF(27.4 + r * Math.sin(a)); }
      H('M36 38.2L37.4 22.2Q47.8 19.8 58.6 23.6L61.6 32.4Q66.2 32.6 69.8 35.2Q65 36.2 61 35.6Q48 36.2 36 38.2Z',
        [ptL('M37.4 22.2Q47.8 19.8 58.6 23.6', .5, .7), ptL('M36.4 33.8Q48 31.2 61.2 30.2', .7, .9), ptL('M36.2 36.2Q48 33.6 61.4 32.8', .45, .7), ptL('M41.6 23.2L40.4 33.4M47 22.4L46.4 32.6M52.4 22.4L52.4 31.6', .3, .45),
          ptL('M61.6 32.4Q66.2 32.6 69.8 35.2', .55, .85), `<path class="f" d="${st}Z"/>`]); }
    if (w === 32) H('M34 41.4C32.4 32 36.6 23.4 45 20.6L46.6 20.4L48.4 6.6L50.4 20.4C57.4 21.2 62.6 27 63.2 33.8L67.6 35.8L62.6 36.8Q48 38.4 37.4 42.6L31.6 45.4L30.6 43.4Z',
      [ptL('M46.6 20.4L48.4 6.6L50.4 20.4', .35, .55), F('M46.4 20.6h4.2l.3 1.6h-4.8Z'), ptL('M34.8 37.6Q48 33.8 63 34', .55, .8), F('M55.6 25.6C57.8 25 59.6 26.2 59.8 28.4C59.6 30.6 58 32 56.4 32.2C55 31 54.6 29 54.8 27.4Z'), ptK('M56.6 27.4l1.2 1.4-1 1.4-.8-1.4Z'),
        ptCut([[39, 27.6, 44.4, 22.6, 52.6, 22.4]], .5, .45), `<path class="f" d="${ptC(37.4, 39.2, .55) + ptC(61.2, 35, .55)}"/>`]);
    if (w === 33) { let wv = ''; for (let y = 24.6; y < 30.6; y += 1.4) for (let x = 39.4 + (y * 3 % 2); x < 59.4; x += 2) wv += `M${cvF(x)} ${cvF(y + (x - 39) * -.05)}h.9`;
      H('M38.6 33.2L38.2 23.4Q49 21.2 59.8 22.4L60.6 31.4ZM26.8 35.8Q30 33.2 38.4 32.8L60.6 31Q70.6 30.2 73.4 32.2Q70.6 34.6 61 34.6L38.6 36.2Q30 37.2 26.8 35.8Z',
        [ptL('M38.2 23.4Q49 21.2 59.8 22.4', .55, .8), F('M38.5 28.6Q49 26.8 60.2 27.2L60.4 30.2Q49 29.8 38.6 31.6Z'), ptL(wv, .3, .45), ptL('M26.8 35.8Q30 37.2 38.6 36.2L61 34.6Q70.6 34.6 73.4 32.2', .7, .9), ptL('M28.8 35.2Q32 34.4 38.6 34.4L61 33Q68.6 32.6 72 32.6', .25, .45)]); }
    if (w === 34) { const bw = ptLeaf(39.6, 38.4, -150, 4, 1.6) + ptLeaf(39.6, 38.4, 160, 3.6, 1.4);
      H('M33.2 46C31.4 36 33.6 26.6 40.4 21.6C47.6 17.6 56.6 19 61 25C63 28 63.8 31.6 63.6 35.2C64.8 35.8 65.4 37 64.8 37.8C62 37 58.6 36.8 55.4 37.6C48.6 39.4 41.4 43.2 33.2 46Z',
        [ptL('M33.8 40.4C41 37.6 48 34.6 54.8 33.4C57.6 33 60.4 33 63.2 33.4', .6, .85), ptL('M34.2 37.8C41 35 48 32.2 54.6 31.2C57.6 30.8 60.4 30.8 62.8 31.2', .45, .7), ptL('M64.8 37.8C62 37 58.6 36.8 55.4 37.6C48.6 39.4 41.4 43.2 33.2 46', .75, .95),
          F(bw), ptN(bw, .25, .85), ptCut([[40.2, 24.4, 48.4, 20.2, 57, 22.4]], .45, .45)]); }
    if (w === 35) { let pt = ''; for (const [y0, y1] of [[33.6, 31.6], [30.2, 28]]) { const P = ptQ([36, y0 + 2.4], [48, y0 - 1], [60.8, y1], 13); P.forEach((p, i) => { if (i < 12) pt += `M${cvF(p.x)} ${cvF(p.y)}l.6 -.9l.6 .9`; }); }
      H('M35.4 37.4C34.6 29.6 39 24 46.6 22.6C53.4 21.6 59 24.4 61.4 30.6L61.6 32.2Q48 34.4 35.4 37.4Z',
        [ptL('M35.6 35.2Q48 32.2 61.4 30.2', .7, .9), ptL(pt, .34, .85), ptL('M38.4 26.6Q48 23.6 57.8 25.4', .3, .5), `<path class="f" d="${ptC(42.4, 24.4, .45) + ptC(48.4, 23.4, .45) + ptC(54.4, 24.2, .45)}"/>`]); }
    if (w === 36) { const bowl = 'M34.6 37.6C33.4 27.4 38.6 18.4 48.6 16.8C57.4 17 62.6 23 63 31.2Q48 32.8 34.6 37.6Z', rim = 'M33.8 39.4Q48 34.2 63.8 32.4L63.4 28.6Q48 30.4 33.8 35.4Z', nose = 'M60.8 29.8L64 29.4L67.4 42.2L65 44.2L62.2 40Z', S = d => ptT('st', F(d));
      lay.push(S(bowl), ptN(bowl, .7, .95), '<path class="k" d="M34.6 37.6C33.4 27.4 38.6 18.4 48.6 16.8C42.6 21.6 40.6 28.4 41.4 35.4Z" fill-opacity=".36"/>', S('M46.2 17.4L51 16.9L52.4 32.6L47 33.6Z'), ptN('M46.2 17.4L47 33.6M51 16.9L52.4 32.6', .5, .8), S(rim), ptN(rim, .6, .95), S(nose), ptN(nose, .6, .95),
        ptK([36.6, 41.4, 46.4, 51.4, 56.4, 60.6].map((x, i) => ptC(x, 36.4 - i * 1.02, .6)).join('')), ptN('M63 31.4L65.4 41.6', .4, .5)); }
    if (w === 37) { let rb = ''; for (const x of [27.6, 33.4, 39.6, 45.8, 52, 58.4, 64.6, 70]) rb += `M48.4 11.4L${x} ${cvF(38.6 - (x - 24) * .16)}`;
      H('M23 39.6L48.4 11.4L74.4 31Q49.6 33.4 23 39.6Z', [ptL(rb, .3, .5), ptL('M30.2 31.8Q49.6 26 66.6 25.4M37.6 23.6Q49 19.6 59 18.8', .35, .55), ptL('M23 39.6Q49.6 33.4 74.4 31', .7, .9), PL(X, 'M40.6 36.4Q48 48 57.6 60.4', .35, .6)]); }
    if (w === 38) { const C4 = [[34.2, 41], [31.6, 30.8], [31.8, 16.8], [35.4, 7.6], [42.2, 1.6], [52.2, .6], [59.8, 4.6], [64, 12.6], [64.6, 22.6], [63.4, 30.6], [62.6, 33.6]]; let fz = '';
      for (let i = 0; i < C4.length - 1; i++) { const [a, b] = [C4[i], C4[i + 1]]; for (let k = 0; k < 4; k++) { const t = k / 4, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1, o = .3 + .7 * Math.abs(Math.sin((i * 4 + k) * 2.3)); fz += (fz ? 'L' : 'M') + cvF(x - nx / l * o) + ' ' + cvF(y - ny / l * o); } }
      fz += 'L62.6 33.6Q48 36.6 34.2 41Z'; const R = rng(hash('bearskin')); let fr = ''; for (let i = 0; i < 40; i++) { const x = 34.6 + R() * 27, y = 4 + R() * 30; if (!ptInP(C4.concat([[48, 37]]), x, y)) continue; fr += ptTp(x, y, x + .3, y + 1.2, x + (R() - .5) * .6, y + 2.6, .28); }
      H(fz, [`<path class="f" d="${fr}" fill-opacity=".6"/>`, ptL('M34.6 38.4Q48 34.6 62.8 32', .5, .5), PL(X, 'M53.6 35.4Q53.4 50 58.6 60.4', .75, .85)]); }
    if (w === 39) H('M38.4 35.2C37.6 27 38.6 21.4 42.4 19.8C44.6 18.8 47 20.4 49.2 20.6C51.6 20.6 54.6 18.4 57 19.6C60 21.2 60.6 26.6 60.2 32.8ZM24.2 31.4Q29.6 36.6 38.6 35.4L60.4 32.6Q68.6 31.4 73.6 25.8Q73.4 31.8 68.4 35Q64 37.6 60.8 36.6L38.8 38.8Q28.6 39.2 24.2 31.4Z',
      [ptL('M38.5 31.4Q49 29.4 60.4 29.4', .9, .85), ptL('M38.5 33.2Q49 31.4 60.4 31.2', .3, .5), ptL('M49.2 20.6Q49.6 24.6 49 28.6', .4, .6), ptCut([[56.2, 21.4, 58.6, 25.2, 59, 28.6]], .6, .4),
        ptL('M24.2 31.4Q28.6 39.2 38.8 38.8L60.8 36.6Q64 37.6 68.4 35Q73.4 31.8 73.6 25.8', .8, .95), ptL('M27 32.6Q31 36.4 38.6 36.4L60.6 34.4Q67.6 33.4 71.4 29.4', .25, .45)]);
    if (w === 40) { const R = rng(hash('tweed')); let tw = ''; for (let i = 0; i < 46; i++) { const x = 37 + R() * 26, y = 25 + R() * 10; if (y < 25.6 + Math.abs(x - 48) * .12 || y > 36.4 - (x - 36) * .1) continue; tw += `M${cvF(x)} ${cvF(y)}l.5 .3`; }
      H('M35.6 37.6C34.6 31.6 37.6 26.4 44 24.8C51 23.2 58.4 24.6 63.6 28.4C65.6 29.8 67.2 31.4 66.8 33C63.6 32.4 61.4 32.6 61.2 33.8Q48 35 35.6 37.6ZM61 33.6Q65 32.2 69.6 34Q66 36 61.2 35.6Z',
        [ptL('M35.8 35.4Q48 32.8 61 31.8', .6, .8), ptL('M44 24.8Q52.6 28.6 61.6 32.6M38.6 28.6Q47 29.4 56.4 32.8', .3, .5), ptL(tw, .3, .45), F(ptC(48.8, 24.4, .9)), ptN(ptC(48.8, 24.4, .9), .25, .8), ptL('M61 35.6Q65.6 36 69.6 34', .55, .85)]); }
  }

  const lay = X => X.lay.length; /* the long beard is the hair's layer again (X.mk, ptBust) */
  function draw(stage, X) {
    try {
      if (stage === 'h' && X.hair >= PT10.h) hairDraw(X);
      else if (stage === 'e' && X.E >= PT10.e) faceHair(X);
      else if (stage === 'd') { if (X.D >= PT10.d) dress(X); if (X.E >= PT10.e) { if (X.mk.long == null) X.mk.long = lay(X); longBeard(X); } }
      else if (stage === 'x' && X.X >= PT10.x) detail(X);
      else if (stage === 'w' && X.H >= PT10.w) hat(X);
    } catch (e) { console.warn('portrait pieces', e); }
  }

  /* ── the ten new rings, as mask images: a rim, the band's ornament, the inner rules ── */
  function rings() {
    const C = (r, w) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#000" stroke-width="${w}"/>`;
    const P = (a, r) => cvF(50 + r * Math.cos(a)) + ' ' + cvF(50 + r * Math.sin(a));
    const rim = C(48.7, 1.3) + C(47.3, .45), inner = C(39.6, .45) + C(38.2, 1.1) + C(36.4, 1.2), S = (d, w) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, Fl = d => `<path d="${d}" fill="#000"/>`;
    const at = (a, r, ang) => [50 + r * Math.cos(a), 50 + r * Math.sin(a), ang == null ? a * 180 / Math.PI + 90 : ang];
    const R = {};
    /* rope: strands twisted round the band */
    R[11] = rim + C(46, .4) + C(40.8, .4) + Fl((() => { let d = ''; for (let i = 0; i < 56; i++) { const [x, y, t] = at(i / 56 * 6.2832, 43.4), b = (t + 48) * Math.PI / 180; d += ptLeaf(x - 3.1 * Math.cos(b), y - 3.1 * Math.sin(b), t + 48, 6.2, 1.25); } return d; })()) + inner;
    /* the Greek key: a running meander between two rules */
    R[12] = rim + S((() => { let d = ''; const N = 16, sp = 6.2832 / N; for (let i = 0; i < N; i++) { const Q = (u, v) => P(i * sp + u * sp, 40.4 + v * 6.2); d += 'M' + [[0, 0], [0, .86], [.78, .86], [.78, .22], [.36, .22], [.36, .56], [.56, .56]].map(([u, v]) => Q(u, v)).join('L') + 'M' + Q(0, 0) + 'L' + Q(1, 0); } return d; })(), 1) + C(38.2, 1.1) + C(36.4, 1.2);
    /* oak leaves and acorns along a stem */
    const oak = (x, y, ang, L, W) => { const r = ang * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), A = [], B = [];
      for (let k = 0; k <= 20; k++) { const u = k / 20, v = W * Math.sin(Math.PI * Math.min(1, u * 1.08)) * (.68 + .32 * Math.cos(u * 6.2832 * 3.5)); A.push([u * L, v]); B.push([u * L, -v]); }
      return 'M' + [...A, ...B.reverse()].map(([u, v]) => cvF(x + u * c - v * sn) + ' ' + cvF(y + u * sn + v * c)).join('L') + 'Z'; };
    R[13] = rim + C(43.4, .45) + Fl((() => { let d = ''; const N = 26; for (let i = 0; i < N; i++) { const [x, y, t] = at(i / N * 6.2832, 43.4); d += oak(x, y, t + (i % 2 ? 24 : -24), 6, 1.6);
      if (i % 3 === 1) { const [ax, ay, at2] = at((i + .5) / N * 6.2832, 43.4), q = at2 * Math.PI / 180, ux = Math.cos(q), uy = Math.sin(q); d += `M${cvF(ax + ux * .6 - .95)} ${cvF(ay + uy * .6)}a.95 1.2 0 1 0 1.9 0a.95 1.2 0 1 0 -1.9 0Z` + `M${cvF(ax - ux * .7 - 1.15)} ${cvF(ay - uy * .7)}a1.15 .75 0 1 0 2.3 0a1.15 .75 0 1 0 -2.3 0Z`; } } return d; })()) + inner;
    /* stars between two rules */
    R[14] = rim + C(45.6, .45) + Fl((() => { let d = ''; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, [cx, cy] = at(a, 42.8); for (let k = 0; k < 10; k++) { const b = a + k / 10 * 6.2832, r = k % 2 ? 1 : 2.4; d += (k ? 'L' : 'M') + cvF(cx + r * Math.cos(b)) + ' ' + cvF(cy + r * Math.sin(b)); } d += 'Z'; } return d; })()) + C(40.2, .45) + C(38.2, 1.1) + C(36.4, 1.2);
    /* a chain: links flat and edge on, in turn */
    R[15] = C(48.7, 1.3) + S((() => { let d = ''; const N = 30; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, [x, y, t] = at(a, 43.4), rx = 2.9, ry = i % 2 ? .55 : 1.45, c = Math.cos((t - 90) * Math.PI / 180), s = Math.sin((t - 90) * Math.PI / 180);
      d += `M${cvF(x - rx * c)} ${cvF(y - rx * s)}A${rx} ${ry} ${cvF(t - 90)} 1 0 ${cvF(x + rx * c)} ${cvF(y + rx * s)}A${rx} ${ry} ${cvF(t - 90)} 1 0 ${cvF(x - rx * c)} ${cvF(y - rx * s)}Z`; } return d; })(), .85) + inner;
    /* ears of wheat, two branches rising from the foot to meet at the top */
    R[16] = C(48.7, 1.2) + C(47.3, .4) + S((() => { let d = ''; for (const sd of [-1, 1]) d += `M${P((90 + sd * 6) * Math.PI / 180, 43.4)}A43.4 43.4 0 0 ${sd > 0 ? 1 : 0} ${P((90 + sd * 172) * Math.PI / 180, 43.4)}`; return d; })(), .55)
      + Fl((() => { let d = ''; for (const sd of [-1, 1]) for (let i = 0; i < 11; i++) { const ph = (90 + sd * (10 + i * 15.2)) * Math.PI / 180, [x, y] = at(ph, 43.4), tg = ph + sd * Math.PI / 2, ux = Math.cos(tg), uy = Math.sin(tg), tgd = tg * 180 / Math.PI;
        for (let k = 0; k < 5; k++) { const cx = x + ux * (k * 1.15 + .5), cy = y + uy * (k * 1.15 + .5), l = 2.5 - k * .22; d += ptLeaf(cx, cy, tgd - 30, l, .9) + ptLeaf(cx, cy, tgd + 30, l, .9); }
        d += ptLeaf(x + ux * 5.6, y + uy * 5.6, tgd, 1.8, .55); } return d; })()) + inner;
    /* a sunburst: rays long and short */
    R[17] = C(48.7, 1.3) + Fl((() => { let d = ''; const N = 48; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, w = .034, r1 = i % 2 ? 44.2 : 47.6; d += `M${P(a - w, 39.6)}L${P(a, r1)}L${P(a + w, 39.6)}Z`; } return d; })()) + inner;
    /* running waves, each with its curl */
    R[18] = rim + Fl((() => { let d = ''; const N = 14, sp = 6.2832 / N; for (let i = 0; i < N; i++) { const Q = (u, v) => P(i * sp + u * sp, 40 + v * 6.4);
      d += 'M' + [[0, 0], [.18, .14], [.34, .46], [.48, .8], [.66, .92], [.84, .8], [.88, .56], [.76, .42], [.62, .5], [.64, .64], [.74, .66], [.7, .54], [.56, .4], [.5, .2], [.62, 0], [1, 0]].map(([u, v]) => Q(u, v)).join('L') + 'L' + Q(1, -.04) + 'L' + Q(0, -.04) + 'Z'; } return d; })()) + C(38.2, 1.1) + C(36.4, 1.2);
    /* egg and dart */
    R[19] = rim + S((() => { let d = ''; const N = 18; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, [x, y, t] = at(a, 43.4), c = Math.cos((t - 90) * Math.PI / 180), s = Math.sin((t - 90) * Math.PI / 180);
      for (const [rx, ry] of [[2.6, 3], [1.6, 2]]) d += `M${cvF(x - rx * c)} ${cvF(y - rx * s)}A${rx} ${ry} ${cvF(t - 90)} 1 0 ${cvF(x + rx * c)} ${cvF(y + rx * s)}A${rx} ${ry} ${cvF(t - 90)} 1 0 ${cvF(x - rx * c)} ${cvF(y - rx * s)}Z`; } return d; })(), .6)
      + Fl((() => { let d = ''; const N = 18; for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.2832; d += `M${P(a, 46.6)}L${P(a - .03, 42.2)}L${P(a, 40.4)}L${P(a + .03, 42.2)}Z`; } return d; })()) + inner;
    /* a cogwheel: teeth round a band, with bolts */
    R[20] = `<path fill="#000" fill-rule="evenodd" d="${(() => { let d = ''; const N = 36; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, h = 6.2832 / N; d += (i ? 'L' : 'M') + P(a, 44.6) + 'L' + P(a + h * .12, 48.6) + 'L' + P(a + h * .48, 48.6) + 'L' + P(a + h * .6, 44.6); } d += 'Z' + `M${P(0, 41.2)}A41.2 41.2 0 1 0 ${P(3.1416, 41.2)}A41.2 41.2 0 1 0 ${P(0, 41.2)}Z`;
      for (let i = 0; i < 12; i++) { const [x, y] = at(i / 12 * 6.2832 + .13, 42.9); d += `M${cvF(x - .8)} ${cvF(y)}a.8 .8 0 1 0 1.6 0a.8 .8 0 1 0 -1.6 0Z`; } return d; })()}"/>` + C(38.2, 1.1) + C(36.4, 1.2);
    return R;
  }
  function masks() {
    if (typeof document === 'undefined' || !document.head || document.getElementById('pt-masks-10')) return;
    const url = svg => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + svg + '</svg>')}")`;
    const R = rings(), mk = (sel, u) => `${sel}{-webkit-mask:${u} center/100% 100% no-repeat;mask:${u} center/100% 100% no-repeat}`;
    document.head.insertAdjacentHTML('beforeend', `<style id="pt-masks-10">${Object.keys(R).map(k => mk('.cv-med.cv-rg' + k + '::after', url(R[k]))).join('')}</style>`);
  }
  return { hair, draw, rings, masks };
};

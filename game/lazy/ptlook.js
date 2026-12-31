/* ───────── portraits of state, round two (31 December 2026): the drawings ─────────
   The owner's order was "build everything, smaller head yes, white paper, all 20 free and 2 new pieces for each pack". The
   names, the look's new keys and what may be worn stay in the game (game/parts/js/2027-01-04-portraits-two.js); the repairs
   to the older pieces were made where those are drawn (0920, ptmore). This file holds:
   - hair(i, bk, nk) and draw(stage, X): the new pieces, called as ptmore's are (ptHook, ptHairNew). PT2A says where each
     row's begin: the twenty free ones, then the forty-four of the Shop's packs.
   - bust(o) and bg(o): the medallion in layers, each with its own colour (hair, coat, hat), the engraver's shading, the
     face's expression, eyes and lips, the head's shape, the years in office, three details at once, medals, and what is
     behind the sitter.
   - ring21(o): the Inscription ring, with the nation's name and the year.
   Everything is flat, like the older pieces. A piece's list holds one tag an item, and only plain marks carry a class (k the
   ink, F paper, l paper lines, n ink lines, f paper cuts), so a banknote prints it in its one ink; what is clipped or shaded
   has no class and is left off a note. data-t names a colour of its own, worn only where the portrait is in colour. */
(window.EdictumLazy || (window.EdictumLazy = {})).ptlook = function (G) {
  'use strict';
  const { ptQ, ptLeaf, ptTp, ptCuts, ptCut, ptK, ptG, ptL, ptM, ptN, ptC, ptInP, ptBraid, ptR2, ptT, ptPush, ptSpi, ptDash, ptFit, cvF, cvSmooth, rng, hash, PT_RT, PT2A, PT_COAT, PT_SKIN, ptBust, flagSVG, seq } = G;
  const F = d => `<path class="F" d="${d}"/>`;
  const El = (x, y, rx, ry) => `M${cvF(x - rx)} ${cvF(y)}A${rx} ${ry == null ? rx : ry} 0 1 1 ${cvF(x + rx)} ${cvF(y)}A${rx} ${ry == null ? rx : ry} 0 1 1 ${cvF(x - rx)} ${cvF(y)}Z`;
  /* paper with an ink outline; the ink with a paper outline */
  const Fl = (d, w, a) => F(d) + ptN(d, w || .5, a || .95), Kl = (d, w, a) => ptK(d) + ptL(d, w || .6, a || .95);
  /* a colour of its own; m: the piece's main colour, which the player's own hat colour takes over */
  const T = ptT, Tm = (t, s) => ptT(t, s).replace(/ data-t=/g, ' data-m="" data-t=');
  const star = (x, y, R, r, n, a0) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 - 1.5708 + (a0 || 0), q = i % 2 ? r : R; d += (i ? 'L' : 'M') + cvF(x + q * Math.cos(a)) + ' ' + cvF(y + q * Math.sin(a)); } return d + 'Z'; };
  /* what is drawn inside an outline: no class, so a banknote leaves it off */
  const clip = (d, s) => { const id = '§c' + (++uid); return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${s}</g>`; };
  const raw = (d, w, o, col, t) => `<path${t ? ` data-t="${t}" data-s=""` : ''} d="${d}" fill="none" stroke="${col || 'currentColor'}" stroke-width="${w}" stroke-opacity="${o}"/>`;
  const fuzzy = (x, y, r, n, sd) => { const R = rng(hash(sd)); let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832, q = r * (i % 2 ? .82 : 1 + R() * .12); d += (i ? 'L' : 'M') + cvF(x + q * Math.cos(a)) + ' ' + cvF(y + q * Math.sin(a)); } return d + 'Z'; };
  let uid = 0;
  const { h: NH, w: NW, d: ND, x: NX } = PT2A;

  /* ── the new hair: the outline (crown, back), the hair's own shape (hp), whether it hides the ear (cover) ── */
  const HLn = [[60, 31.2], [57.4, 33.6], [55.4, 37.6], [54.6, 43.4], [52.8, 42.4], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45.2, 49], [43.4, 54.8], [40.8, 59.8]];
  function hair(h, bk, nk) {
    const SB = [[24.4, 75.4], [37.4 + nk * .3, 69.6], [39 + nk * .3, 62.2], [35.6 + bk, 55], [33.4 + bk, 45]], SH = [[38.8, 61], [35.6 + bk, 55], [33.4 + bk, 45]], k = h - NH;
    if (k === 0) { const c = [[34.4 + bk, 41], [34 + bk, 34], [35 + bk, 26.6], [37.4 + bk, 22.4], [42.6, 20.2], [49.6, 18.8], [56.6, 18], [60.4, 18.8], [61.8, 22], [61.6, 26.8], [61, 30.8]];
      return { crown: c, back: SB, hp: [...c, [58.6, 31.8], [56.4, 31], [54, 32.4], [51.4, 31.6], [49, 33], [46.4, 32.4], [44, 34.2], [41.6, 33.8], [39.4, 36.2], [37.4, 36.4]] }; }
    if (k === 1) { const crown = [[33.6 + bk, 35], [37.6, 27], [45.6, 21.6], [54.4, 20.2], [60.4, 22.8], [63.4, 27.4], [62.4, 31]], back = [[21.4, 79.6], [27.6, 77.8], [28.4, 70.4], [31.8, 64], [33.4, 57.4], [32.6 + bk * .7, 46]];
      return { crown, back, hp: [[27.6, 77.8], [28.4, 70.4], [31.8, 64], [33.4, 57.4], [32.6 + bk * .7, 46], ...crown, [60.2, 32.4], [58, 31.6], [56.6, 35], [55.2, 38.6], [54.6, 43.4], [52.8, 42.4], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45, 49.6], [43.6, 55.6], [42.4, 61.4], [41.8, 66.4], [39.4, 69.4], [38.6, 73.4], [34.6, 74.6], [32.4, 77.8]] }; }
    if (k === 2) { const c = []; for (let i = 0; i <= 11; i++) { const a = (160 + i * 172 / 11) * Math.PI / 180, r = 16.6 + (i % 2 ? -1 : .7); c.push([46.4 + r * Math.cos(a), 34.8 + r * .92 * Math.sin(a)]); } c.push([62.8, 32]);
      const bw = [[18.6, 81], [24.4, 79.6], [22.4, 74.4], [25.6, 70.6], [23.6, 65.6], [26.6, 61.6], [25, 56.6], [28.2, 52.4], [27.4, 47], [30, 42.6]];
      return { crown: c, back: bw, cover: 1, hp: [...bw.slice(1), ...c, [60.8, 33.2], [57.8, 34.4], [58, 38.4], [55, 40.4], [56, 44.4], [53.2, 47], [54.4, 51.6], [51.2, 54.2], [52.4, 58.6], [48.8, 61.4], [49.6, 66], [45.8, 68.2], [46, 73], [41.6, 74.4], [40.6, 78.6], [35.6, 77.8], [31.6, 81.4]] }; }
    if (k === 3) { const crown = [[35.8 + bk, 35.4], [40.4, 28.8], [48.2, 25.6], [55.8, 26.8], [60.6, 31.2]];
      return { crown, back: SB, hp: [...SH, [33.2 + bk, 39.4], [35 + bk, 36.4], [41.4, 37], [49, 35.6], [56.4, 33], [61, 31.4], [61.4, 33.6], [58, 35.6], [56, 38.6], [54.6, 43.4], ...HLn.slice(4)] }; }
    if (k === 4) { const crown = [[32 + bk, 37], [35, 28.8], [40.6, 24], [46, 21.6], [49.6, 18.4], [55, 17], [61, 18.2], [64.8, 22.4], [64.4, 27.2], [61.4, 31]], back = [[24.4, 75.4], [37.4 + nk * .3, 70.4], [38.6, 67.4], [32.6, 67.6], [28, 64], [27.6, 57.8], [30.4, 51.6]];
      return { crown, back, cover: 1, hp: [[38.6, 67.4], [32.6, 67.6], [28, 64], [27.6, 57.8], [30.4, 51.6], ...crown, [58.4, 33], [56, 36.4], [55.4, 42], [54.4, 48], [52, 53], [50.4, 58.6], [47.4, 63.4], [43.4, 66.4]] }; }
    return null;
  }
  function hairDraw(X) {
    const k = X.hair - NH, bk = X.bk;
    if (k === 0) { /* a high-top fade: tight curls on top, the side thinning from full at the temple to skin above the neck */
      const R = rng(hash('fade')), top = [[36, 34.6], [35.4, 24.6], [37, 21], [48.6, 18.6], [59.4, 17.8], [61, 21.4], [60.4, 29.6], [50, 30.4], [42.6, 32]]; let cu = '', r = 0, dt = '';
      for (let y = 19; y < 34; y += 2.1, r++) for (let x = 35 + (r % 2) * 1.1; x < 62; x += 2.3) { const a = x + (R() - .5) * .7, b = y + (R() - .5) * .6; if (ptInP(top, a, b) && ptInP(top, a + 1.3, b - .8) && ptInP(top, a + .6, b + .9)) cu += R() < .5 ? `M${cvF(a)} ${cvF(b)}a.9 .9 0 1 0 1.2 -.7` : `M${cvF(a)} ${cvF(b)}a.95 .95 0 1 1 1.3 .8`; }
      const side = [[38.8, 60], [35.6 + bk, 54.6], [33.7 + bk, 45], [34 + bk, 36], [36.4 + bk, 30], [48, 28], [61, 28.6], [60.8, 31.4], [57.6, 32.6], [55.6, 37], [54.4, 42.8], [50.2, 39.8], [47, 40], [45.2, 43.6], [44.6, 49], [42.8, 54.6]], S = 'M' + side.map(p => cvF(p[0]) + ' ' + cvF(p[1])).join('L') + 'Z', id = '§f' + (++uid);
      r = 0; for (let y = 34; y < 59; y += 1.5, r++) for (let x = 34 + (r % 2) * .8; x < 57; x += 1.6) { const a = x + (R() - .5) * .6, b = y + (R() - .5) * .6; if (R() < (y - 30) / 34 || !ptInP([[38.6, 59], [36, 54], [34.6, 45], [36, 35], [55.4, 34], [54.2, 41.6], [50.2, 39], [46.6, 39.4], [44.6, 43.6], [44, 49], [42.4, 54]], a, b)) continue; dt += ptC(a, b, .24); }
      return (X.SK ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="29" x2="0" y2="57"><stop offset="0" stop-color="currentColor"/><stop offset=".3" stop-color="currentColor" stop-opacity=".78"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${S}" fill="url(#${id})"/><path d="${dt}" fill="currentColor" fill-opacity=".8"/>` : ptL('M36.4 33.8Q48 29.4 60.6 30.8', .6, .7)) + ptL(cu, .42, .65); }
    if (k === 1) return ptCut([[62, 27.4, 54, 20.8, 44, 24.4], [60.8, 30.4, 50.6, 23.8, 38.6, 30.4], [57.6, 33.6, 47.6, 28, 36, 37.4], [54.8, 39.4, 45.6, 34.4, 35.2, 45], [62.6, 25.6, 60.4, 22.6, 57, 21.6, .3]], .42, .68, PT_RT) ;
    if (k === 2) return ptL('M37.6 27.4q3.4-4.6 7-2.6q3.8-4 7-1.2q4-2 6.4 2.4', .55, .55);
    if (k === 3) return ptL(ptDash([[39, 60], [35.8 + bk, 54.6], [33.8 + bk, 45], [35.2, 38], [41.4, 38.4], [49, 37], [56.4, 34.4], [59.6, 33.6], [55.6, 38.6], [54.2, 42.8], [50.2, 39.8], [47, 40], [45.2, 43.6], [44.8, 49], [43, 54.6], [40.6, 59.4]], 'ton', 2.1, .8), .42, .65) + (X.SK ? ptM('M41.4 30.6Q47 27.2 53.8 28.4', X.SK[1], .7, .3) : ptL('M41.4 30.6Q47 27.2 53.8 28.4', .8, .35) + ptL('M35 36.4Q42 38 61 31.4', .7, .9));
    if (k === 4) return ptL(ptSpi(57, 23.6, 5, 1.9, 2.6, .92), .62, .85) + ptL(ptSpi(33.4, 60.8, 4.8, 1.7, -.4, .95), .6, .75) + ptCut([[50.4, 20.8, 41, 25, 35.6, 38.6], [53.6, 28.4, 42.4, 30, 34.2, 46], [56.8, 30.4, 46.4, 36, 37.6, 54.6], [55, 41, 49, 49, 41.4, 57.4], [52, 51, 48.4, 57.6, 42.6, 62.6]], .42, .64);
    return '';
  }

  /* what hangs below the collar, drawn after the clothes: the tail of the mullet and the long curls */
  function tail(X) {
    const k = X.hair - NH, hang = L => X.SK && !X.grey ? `<path class="c" d="${cvSmooth(L)}"/>` : X.HR(cvSmooth(L));
    if (k === 1) return hang([[27.6, 77.8], [28.4, 70.4], [31.8, 64], [33, 59], [42.6, 60.4], [41.8, 66.4], [39.4, 69.4], [38.6, 73.4], [34.6, 74.6], [32.4, 77.8]]) + ptCut([[43.4, 47, 40.4, 60, 34.6, 74], [41, 45.6, 37.2, 58, 31.6, 76], [37.8, 46.4, 34.8, 59, 29.6, 76.4], [44, 54, 42, 64, 37.4, 72.8]], .4, .66);
    if (k === 2) { const lock = (x, y0, y1, am) => { let d = `M${x} ${y0}`, q = 1; for (let y = y0; y < y1; y += 4.6) { d += `q${am * q} 2.3 0 4.6`; q = -q; } return d; };
      return hang([[24.4, 79.6], [22.4, 74.4], [25.6, 70.6], [23.6, 65.6], [26.6, 61.6], [52.4, 58.6], [48.8, 61.4], [49.6, 66], [45.8, 68.2], [46, 73], [41.6, 74.4], [40.6, 78.6], [35.6, 77.8], [31.6, 81.4]]) + ptL(lock(31, 41, 74, 3.2) + lock(35.4, 33, 74, 3.4) + lock(40, 29, 70, 3.4) + lock(44.6, 28, 64, 3.2) + lock(49, 30, 57, 3) + lock(53, 33, 49, 2.6), .62, .66); }
    return '';
  }

  /* ── clothes: five free ones, then the packs' fourteen. They hang from PT_COAT, and what shows is above y 89 ── */
  const PLATE = 'M29.6 76C36 73.2 42 75.8 48.6 75.4C55 75 60.4 72 65 74.8C71.6 80 73 90 72 101L27 101C25 92 25.4 82 29.6 76Z', SHELL = 'M1 101C3 88 11 79.4 24 75C30 73.2 34.4 71.6 37.2 69.2L60.2 71C63.2 73.4 68 74.8 72.8 76.6C84 80.6 96 87 99 101Z';
  const pts = (L, r, t) => { const d = L.map(([x, y]) => ptC(x, y, r)).join(''); return t ? T(t, F(d)) : F(d); };
  /* the ribbed neck of a shirt, along the coat's upper edge */
  const NECK = () => ptL('M37.8 69.6Q47 72.7 59.2 71.6', 1.25, .85);
  const DRESS = [
    () => { /* a space suit: a white shell, the neck standing in the ring the helmet locks on, two connectors, a flag patch */
      const up = 'M36 66C34.4 67.6 34.6 69.8 36.2 71C42 75.8 55.6 75.6 61.2 70.4C62.6 69 62.4 66.8 60.8 65.4C57.8 69.8 41 70.8 36 66Z', lo = 'M36.2 71C34.6 71.4 33.8 72.6 34.4 74C41 80.4 56.6 80 63.2 73.2C63.6 71.8 62.6 70.6 61.2 70.4C55.6 75.6 42 75.8 36.2 71Z', cn = (x, z, t) => F(ptC(x, z, 2.4)) + ptN(ptC(x, z, 2.4), .55) + T(t, ptK(ptC(x, z, 1.4)));
      return Fl(SHELL, .7) + T('st', F(lo)) + ptN(lo, .6) + Fl(up, .7) + ptN('M38.6 69.6Q48 73.6 58.6 69.2', .45, .5) + ptN('M40.6 76.2l-.5 1.8M46 77.4l-.2 1.8M51.8 77.4l.2 1.8M57.2 76l.7 1.7', .5, .8)
        + cn(41, 82.8, 'bl') + cn(48.9, 84.2, 'rd') + cn(56.8, 82.6, 'bl') + ptN('M34.6 78.4Q36 82 35.4 88M63.8 77.6Q62.6 82 63.4 88', .5, .55) + T('bl', ptK('M25.4 77.4l6-1.7 1.2 4.2-6 1.7Z')) + ptL('M25.8 78.8l6-1.7M26.2 80.2l6-1.7', .6, .95) + T('rd', ptN('M67.6 75.6Q69.4 79 68.8 83M70.4 76.6Q72 79.4 71.6 82', 1.2, 1)); },
    () => { /* a leather jacket: the collar up at the back, wide lapels, a zip and a white shirt */
      const c = 'M34.4 66.4C33.8 63.4 35 60.8 37.4 60.2C40.4 64.4 45 67.8 50 70.4L46.8 78.6C41 76 36.4 71.8 34.4 66.4Z', l = 'M50 70.4L59.6 87L50.6 84.4L52.4 80.4L46.8 78.6Z', r = 'M60.6 70.8L64.4 72.4C66.6 76 66.8 79.6 65.6 83.4L62.4 86.4L60.4 79.6Z', t = 'M48.6 70.4Q55 72.6 60 70L62.6 86L58.6 90Z';
      return F(t) + ptN('M50.6 72.4Q56 74.4 60.4 72.2', .45, .7) + [c, l, r].map(q => Kl(q, .7)).join('') + ptL('M58.6 88L56 100', 1.3, .9) + ptN('M58.6 88L56 100', .45, .9) + ptL('M20 79.6Q26 87 25 100M29 76.6Q33.6 80 38.8 80.4M41.6 88.6L49 91.6M41.2 90L48.6 93', .5, .7) + pts([[53.2, 86.2], [63.4, 83.8], [37.2, 64.4]], .75, 'st'); },
    () => { /* a hooded top: the hood lying round the neck, two cords and a pocket seam */
      const h = 'M31.6 76.6C27 71 28.4 62.6 35 59.2C39.4 63.8 46.6 66.4 54.6 64.4C60 64.4 64 68 64.6 72.6C61 80.4 50.6 84.4 42 82.6C37.4 81.8 33.8 79.6 31.6 76.6Z', i = 'M35 59.2C35.8 66.6 43.6 73 52.4 73.4C57 73.4 61 71.4 62.4 68.4C60.6 65.8 57.8 64.4 54.6 64.4C46.6 66.4 39.4 63.8 35 59.2Z', eye = ptC(54.4, 77, 1) + ptC(59.4, 75.8, 1);
      return Kl(h, .8) + ptL(i, .6, .85) + ptCut([[33.4, 64.6, 33.2, 72.4, 38.2, 78.6], [36.4, 70, 38.6, 76, 44.4, 79.6], [47.6, 81, 54.6, 80.6, 60.8, 75.6]], .45, .6)
        + ptL('M54.4 77.2Q53.8 84 54.8 91M59.4 76Q60.6 82.6 60 88.4', 1.1, .95) + ptK(eye) + ptL(eye, .4, .9) + ptL('M20 80Q24.6 88 24 100', .5, .5); },
    () => { /* a tartan plaid over the shoulder, held by a round brooch */
      const p = 'M60.8 72.2Q47 74.2 37.2 70.2C34 72.6 29.6 73.8 24.4 75.6C16 78 9 84 5 92L3 101L30 101C40 96 53 88.6 63 78.6Z'; let a = '', b = ''; for (let i = 0; i < 9; i++) { a += `M${-2 + i * 9} 104L${20 + i * 9} 66`; b += `M0 ${70 + i * 7}Q36 ${72 + i * 6} 70 ${62 + i * 6.4}`; }
      return F(p) + clip(p, raw(a, 3.6, .5) + raw(b, 3, .5) + `<g transform="translate(4.4 0)">${raw(a, .5, .9)}</g><g transform="translate(0 3.4)">${raw(b, .5, .9)}</g>`) + ptN(p, .7) + T('au', F(ptC(59.4, 75.6, 3.7))) + ptN(ptC(59.4, 75.6, 3.7), .6) + ptN(star(59.4, 75.6, 2.6, 1.1, 4) + ptC(59.4, 75.6, .7), .4, .9) + NECK(); },
    () => { /* a judge's robe: pleats from a yoke, a white collar and two bands */
      const c = 'M38 65.4Q47.8 69.6 57 64L60 70.8Q48.4 75.4 36.8 71.4Z', t = 'M53.6 70.4L58.8 68L62.6 84.4L56.6 86.6ZM59.2 67.8L62 68.4L68.6 82L63.8 84Z';
      return ptL('M24.6 77.4Q40 84.6 54.8 80.4M66 77.4Q74 79 82 84.4', .7, .8) + ptCut([[28, 79.8, 26.4, 90, 27.4, 101], [34, 81.6, 32.6, 92, 33.4, 101], [40.4, 82.8, 39.4, 93, 40.2, 101], [46.8, 83, 46.6, 93, 47.4, 101], [53, 82.4, 53.6, 93, 54.6, 101], [72.6, 80, 75.2, 90, 75.4, 101], [79.4, 83, 82, 92, 82.4, 101]], .5, .75, PT_RT) + Fl(t, .5) + ptN('M56 70.6L59.4 83.6M61.6 70L66 81.4', .3, .45) + Fl(c, .5) + ptN('M38 68.4Q48.2 72 58 66.4', .35, .6); },
    /* ── the packs' ── */
    () => { /* founder: a frock coat with velvet lapels, a stand collar and a dark cravat */
      const s = 'M45 67Q54 69.6 60.4 66.6L64 84L58.6 92Z', l = 'M37.4 69.2C33.6 71.6 32.6 75.6 35 79.6L55.4 94L58.2 87Q51.4 78.4 47.4 70.4Z', r = 'M60.6 69.8L66 72.8C69.4 76 70 80 68.6 84L62.4 91L59.4 87Q62.4 79 60.6 69.8Z', col = 'M38 62.8Q48 66 57.4 61.4L59.2 67.4Q48 72.4 37.2 69.4Z', cr = 'M51.6 67.6L58.8 65.6L63.4 74.4L58.6 80.4L53 75.6Z';
      return F(s) + Kl(l, .7) + Kl(r, .7) + clip(l + r, raw(Array.from({ length: 26 }, (_, i) => `M${20 + i * 2} 100L${40 + i * 2} 66`).join(''), .35, .55, 'var(--sheet)')) + Fl(col, .5) + Kl(cr, .6) + ptL('M55.4 68.6Q56.6 74 58.4 78.6', .4, .6) + T('au', F(ptC(57.4, 71.4, 1.2))) + ptN(ptC(57.4, 71.4, 1.2), .35) + pts([[41.4, 87.4], [38.6, 82.6], [67.6, 87], [70.4, 81.8]], 1.15, 'au') + ptL('M20 79.4Q25 88 24 100M78 79.6Q76 88 78 100', .5, .5); },
    () => { /* bfpack: a sleeping bag, worn to the queue */
      const b = 'M4 101C6 88 15 78.6 27 73.6C32.6 71 35.4 66.6 38.6 62.4C46 66.6 54 66 60.2 62C63.6 67.4 67.4 71.4 73.6 74.4C85 80 93 90 95 101Z', q = [];
      for (let i = 0; i < 4; i++) q.push(`M4 ${84 + i * 7}Q20 ${74 + i * 7} 34 ${77.6 + i * 6.6}T62 ${76 + i * 6.6}T97 ${84 + i * 7}`); let v = ''; for (const [x, y] of [[24, 76.4], [32, 84], [40, 77], [47.4, 84], [55, 77], [70, 78], [77.4, 85], [16, 85]]) v += `M${x} ${y}q1.4 3 0 6.6`;
      return Tm('or', ptK(b)) + ptL(b, .8) + clip(b, raw(q.join(''), .75, .85, 'var(--sheet)') + raw(v, .5, .6, 'var(--sheet)')) + ptL('M38.6 62.4C38.8 68 44 71.6 50.6 71.8C56.4 71.8 60.6 68 60.2 62', 1, .95) + ptL('M61.6 68L63.6 92', 1.5, .95) + ptN('M61.6 68L63.6 92', .6, .95) + F('M61.4 72.6h2.6l.6 4h-2.6Z') + ptN('M61.4 72.6h2.6l.6 4h-2.6Z', .4) + ptL('M52 71.6Q50.6 76 52.6 79.4M47.6 71.2Q45.4 75 46.4 79', .8, .95) + pts([[52.8, 80.4], [46.6, 80]], 1.1); },
    () => { /* orpack: a muscled bronze cuirass with three phalerae, and a red cloak */
      const ck = 'M4 101C5 88 14 77.6 30 74.2C33.4 73.4 36 72.4 38 71L44 74.6C35 79 30 88 30 101Z', ph = [[42.6, 80.8], [57.4, 79.6], [50.2, 86.6]];
      return T('bz', F(PLATE)) + ptN(PLATE, .8) + ptN('M33.4 84.4Q41.4 90 49.4 85Q58 89.4 67.4 82.4M49.4 76V101', .7, .6) + ptN('M36.4 75.4L64 92M63.6 74.4L37 92', 1.3, .8) + ph.map(([x, y]) => T('au', F(ptC(x, y, 3))) + ptN(ptC(x, y, 3), .5) + ptN(ptC(x, y, 1.7), .35, .8) + ptK(ptC(x, y, .7))).join('') + T('rd', ptK(ck)) + ptL(ck, .7) + ptCut([[36, 74.6, 22, 80, 14, 98], [40, 75.4, 28, 82, 23, 99]], .5, .7) + T('au', F(ptC(38.6, 74.6, 2.5))) + ptN(ptC(38.6, 74.6, 2.5) + ptC(38.6, 74.6, 1.2), .4) + NECK(); },
    () => { /* cbpack: a banker's pinstripes, a wing collar and a pearl pin */
      let st = ''; for (let i = -9; i < 16; i++) st += `M${46 + i * 4.2} 101L${47 + i * 2.7} 66`;
      const s = 'M44.4 67Q54 69.4 61.6 66.4L66 79L60 94Z', l = 'M41 70.4L35.6 73.4L39.8 78.8L36.8 81L58.6 98L59.6 92.6Q49.6 81 45 70Z', r = 'M61.4 70L65 71.6L69.4 76.4L66.8 78.8L69.8 81L62 95L59.6 92.6Q64.6 81.6 61.4 70Z', c1 = 'M38.4 62.8Q48 65.6 57 61.4L59.4 67L65.6 70.4L59 72.4L56.4 68.8Q47.6 72.4 37.4 70.2Z', kn = 'M55.2 71L59.8 70.2L61 74.4L57.2 75Z', tie = 'M57.2 75L61 74.4L63 86L60.2 92L57.4 87Z';
      const line = raw(st, .5, .8, 'var(--sheet)'); return clip(PT_COAT, line) + F(s) + ptK(l + r) + clip(l + r, line) + ptL(l, .65) + ptL(r, .65) + T('rd', ptK(kn + tie)) + ptL(kn + tie, .5, .9) + Fl(c1, .55) + F(ptC(59.6, 79.4, 1.2)) + ptN(ptC(59.6, 79.4, 1.2), .35) + F('M27.6 78.6L33.4 77.2L34.2 80L28.4 81.6Z') + ptN('M27.4 78.8L33.6 77.2', .55); },
    () => { /* tulippack: a falling collar of linen, with a lace edge and two tassels */
      const sc = [[23.4, 82], [28.4, 86], [34.4, 87.4], [40.8, 88], [47.4, 88], [54, 87], [60.4, 85.4], [66.4, 83.6], [71.6, 80.4]]; let e = 'M37.6 66Q47.6 70 58 64.4C62 69 67.4 72 72.6 75.4L74.4 78.4', eg = '';
      sc.slice().reverse().forEach(([x, y], i, A) => { const n = A[i + 1]; e += `A3.4 3.4 0 0 1 ${n ? `${cvF((x + n[0]) / 2)} ${cvF((y + n[1]) / 2)}` : '21.6 80'}`; eg += ptC(x - .4, y - 2.4, 1.1); }); e += 'L22.4 77.4C28.4 73.4 33.6 70 37.6 66Z';
      return Fl(e, .65) + ptN(eg, .42, .85) + ptN('M26 78.8Q36 83 47 83.2Q60 82 70 76.2M38.4 68.4Q48 72.4 58.6 66.8', .42, .7) + ptN('M57 68.6Q56.4 74 57.6 78.4M59.4 68.2Q61.4 73 63.4 76.4', .7, .95) + ptK('M56.2 78.2h2.8l.6 5h-4ZM62.2 76.6l2.6-1 2 4.6-3.8 1.4Z') + ptL('M57 79.4v3M58.4 79.4l.2 3', .3, .8); },
    () => { /* cartopack: an explorer's jacket: a flat collar, a red kerchief, two pockets and the strap of a map tube */
      const cl = 'M37.6 66.4Q43 70.4 49.6 71.4L45.6 82.4L31.4 76.4Z', cr = 'M59.6 69.6L63.4 70.2L72.4 78L64.6 84.6L59.4 76Z', st = 'M26 75.6L30.6 73.8L62 97L57.6 99.6Z', p = 'M31 84.4L42.4 85.6L42 92L30.6 91ZM66.6 84.4L77 83L78 89.4L67.4 91Z', kn = 'M39.2 66Q48.6 70.6 58.4 65.4L60.2 69.6L56.4 78.4L52.4 72.6Q44.6 72 38.4 69.4Z';
      return ptL(p, .6, .9) + ptL('M31 87L42.2 88.2M67 87L77.4 85.6', .5, .8) + pts([[36.6, 87.8], [72.2, 86.4]], .6) + ptL('M57.4 78L56 101', .6, .8) + pts([[59.4, 84], [59, 90]], .7) + T('br', F(st)) + ptN(st, .5) + T('au', F('M40.6 83.6l3-1.8 2.6 2-3 2Z')) + ptN('M40.6 83.6l3-1.8 2.6 2-3 2Z', .4) + Kl(cl, .7) + Kl(cr, .7) + T('rd', F(kn)) + ptN(kn, .55) + ptN('M54 72.4L56.2 77M46 69.8Q50 71 54.6 70', .4, .7); },
    () => { /* afripack: kente over one shoulder, in woven strips */
      const p = 'M60.8 72.2Q47 74.2 37.2 70.2C34 72.6 29.6 73.8 24.4 75.6C16 78 9 84 5 92L3 101L74 101C72.4 91 68 80 60.8 72.2Z', C = ['au', 'gn', 'rd', 'bk']; let s = '';
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = -4 + i * 9, y = 64 + j * 6.4, c = C[(i * 3 + j * 2) % 4], q = (i + j) % 2;
        s += `<path data-t="${c}" d="M${x} ${y}h9v6.4h-9Z" fill="currentColor" fill-opacity="${[.12, .5, .75, .95][(i * 3 + j * 2) % 4]}"/>` + (q ? raw(`M${x + 1.5} ${y}v6.4M${x + 3.5} ${y}v6.4M${x + 5.5} ${y}v6.4M${x + 7.5} ${y}v6.4`, .7, .95, 'var(--sheet)', (i + j) % 3 ? 'au' : 'wh') : raw(`M${x} ${y + 1.3}h9M${x} ${y + 3.2}h9M${x} ${y + 5.1}h9`, .8, .95, 'var(--sheet)', (i + j) % 3 ? 'wh' : 'au')); }
      let g = ''; for (let i = 0; i < 10; i++) g += `M${-4 + i * 9} 60V112`;
      return F(p) + clip(p, `<g transform="rotate(-20 40 86)">${s}${raw(g, .6, .9)}</g>`) + ptN(p, .8) + NECK(); },
    () => { /* sparpack: a linen cuirass, its shoulder yoke tied down in front */
      const yl = 'M27.6 75L39 70.8Q45 76 47.6 82.8L39.4 86.6Q35 79.6 27.6 75Z', yr = 'M60 71.8L69.8 76Q65.4 79.6 63.6 85.6L56 81.6Q58.6 76.4 60 71.8Z', key = (x, y) => `M${x} ${y}h3.4v-3h-2.2v1.6h1`; let k = ''; for (let i = 0; i < 9; i++) k += key(29.4 + i * 4.8, 91.4);
      return T('wh', F(PLATE)) + ptN(PLATE, .8) + ptN('M27.4 87.2H72M26.8 92.8H72', .5, .8) + T('rd', ptN(k, .7, .95)) + Fl(yl, .7) + Fl(yr, .7) + T('au', F(star(37.6, 77.6, 2.7, 1, 8) + star(63.6, 77, 2.3, .9, 8))) + ptN(star(37.6, 77.6, 2.7, 1, 8) + star(63.6, 77, 2.3, .9, 8), .35) + T('rd', ptN('M46.4 81.6Q51 85.4 56.6 81.2M50.6 83.6L48.8 88.6M52 83.6L54 88.2', .9, 1)) + ptN(ptC(42.6, 83.4, .9) + ptC(58.4, 80.8, .8), .4) + NECK(); },
    X => { /* retropack: a butterfly collar over an open neck, with a medallion */
      const v = 'M44 69.4Q52 73 60.6 69L57.4 90Z', l = 'M37.8 65.8Q42 69.4 47.4 71L48.6 88L27 79.6Z', r = 'M59.4 66.4L61.6 69.4L78.6 77.6L67.4 87.6L58.6 76Z', R = []; for (const [x, y, z] of [[18, 86, 3], [27, 90, 2.4], [74, 87, 3], [83, 87, 2.4], [38, 91, 2.2]]) R.push(El(x, y, z) + El(x, y, z * .55));
      return ptL(R.join(''), .7, .8) + `<path d="${v}" fill="${X.SK ? X.SK[0] : 'currentColor'}"/>` + (X.SK ? ptM('M53.6 74.4Q55 80 56 86', X.SK[1], .45, .5) : '') + raw('M45.4 71.4Q52.6 88 60 70.4', .95, 1, 'var(--sheet)', 'au') + T('au', F(ptC(53.4, 82.2, 3))) + ptN(ptC(53.4, 82.2, 3), .45) + ptN(star(53.4, 82.2, 1.9, .8, 6), .35) + Fl(l, .7) + Fl(r, .7) + ptN('M29.6 78.8L47 85.6M75.8 77.8L67 85', .35, .7) + ptN('M38.6 68Q43 71 47.6 72.4', .4, .6); },
    () => { /* medpack: a herald's tabard, quartered */
      const b = 'M30.4 75.4L39.6 70.8Q48.6 74.6 60 71.8L70.8 76.2L75 101H25.6Z', a = 'M30.4 75.4L39.6 70.8Q44.2 73 50 73.2V86.6H27.8Z', c = 'M50 86.6H72.6L75 101H50Z', sl = 'M30.4 75.4L12 84.4L17 99L27 94Z', sr = 'M70.8 76.2L88 84L84.6 98L74 93Z', fl = (x, y) => ptLeaf(x, y + 2.6, -90, 7.4, 2) + ptLeaf(x - .3, y + 1, -148, 4.4, 1.6) + ptLeaf(x + .3, y + 1, -32, 4.4, 1.6) + `M${x - 2} ${y + 1.2}h4v1.1h-4Z`;
      return Fl(sl, .7) + Fl(sr, .7) + T('rd', ptK('M20.4 83L26 80.6L25.6 95.4L21 97.6Z')) + T('bl', ptK('M76.6 80L82.6 83L81.4 96L76.4 94Z')) + Fl(b, .8) + T('rd', ptK(a)) + T('bl', ptK(c)) + T('au', F(fl(38.8, 78.8))) + T('au', ptK(star(61.4, 79, 4.2, 1.8, 5))) + ptN(b + 'M50 73.2V101M27.8 86.6H72.6', .7, .95) + NECK(); },
    () => { /* floatpack: a kimono with the great wave on the shoulder */
      const bd = 'M38.4 65.6Q47 70.6 63.4 84L60.6 89Q45 78 34.8 72.4Z', b2 = 'M59.4 66.6L62.4 68.4Q62 77 57.4 82.4L53.4 79.2Q58.4 73.4 59.4 66.6Z', v = 'M40 67Q50 71 59.8 68L57.4 80.4L50 75Z';
      const mv = d => d.replace(/([\d.]+) ([\d.]+)/g, (m, x, y) => cvF((x - 30) * .98 + 35.6) + ' ' + cvF((y - 85) * .98 + 82)), w = mv('M3 101C5 89 13 80.4 23 79.4C31 78.8 36.6 82.8 35.6 87.4C35 90.4 31.4 91 30 88.8C31.6 88.6 32 86.4 30 85.2C26 83.4 21 86.4 20 92C19.6 95.6 21 98.6 23.4 101Z'), cr = mv('M23 79.4C31 78.8 36.6 82.8 35.6 87.4C35 90.4 31.4 91 30 88.8C31.6 88.6 32 86.4 30 85.2C28 84.2 25.6 84.4 23.6 85.6C26 82.4 25 80.6 23 79.4Z'); let s = '', f = '';
      for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) { const x = 6 + i * 6.4 + (j % 2) * 3.2, y = 98 - j * 3.2; for (const r of [3, 1.9, .9]) s += `M${cvF(x - r)} ${cvF(y)}a${r} ${r} 0 0 1 ${2 * r} 0`; }
      for (const [x, y, r] of [[36.4, 84, 1], [38.4, 87, .8], [34, 81, .9], [38, 81.4, .6], [32.8, 91.2, .9], [36, 90.6, .7], [29, 78.2, .7]]) f += ptC((x - 30) * .98 + 35.6, (y - 85) * .98 + 82, r);
      return clip(PT_COAT, raw(s, .45, .55, 'var(--sheet)')) + Fl(v, .4) + T('bl', ptK(w)) + ptL(w, .8) + F(cr) + ptL(mv('M6 100C8 91 14 84 21 83M11 101C12 94 15.4 88.6 19.6 87'), .7, .85) + F(f) + Fl(b2, .6) + Fl(bd, .6) + ptN('M36.8 69Q46.4 74.2 62 86.4', .4, .6); },
    () => { /* banqpack: the head cook's whites */
      const col = 'M38.2 63.4Q48 66 57 61.8L58.8 68.4Q48 73.2 37.4 70.2Z', kn = 'M41 69.8Q50 73.4 59.6 67.6L61.6 71.4L56.4 80.6L52.4 74.6Q46 74.6 40.6 73Z', bt = [[46, 81], [45.4, 87.4], [62, 79.6], [63.4, 86]].map(([x, y]) => ptC(x, y, 1.15)).join('');
      return T('wh', F(SHELL)) + ptN(SHELL, .7) + ptN('M60.6 72Q66 80 66.8 101M40.6 74Q43 88 42 101', .55, .8) + ptK(bt) + ptN('M20 78.6Q24 88 23 100M78 79.4Q75 88 77 100', .5, .5) + Fl(col, .55) + T('rd', ptK(kn)) + ptL(kn, .6) + ptL('M53.4 74.4L56 79.4M46 72Q50.6 73.2 55.4 71.4', .4, .7) + ptN('M68.6 84.4L76 82.6L77 87.4', .5, .7); },
    () => { /* glasspack: a cope of stained glass, leaded, with a gold clasp */
      const p = PT_COAT, C = ['rd', 'bl', 'au', 'gn', 'vi']; let s = '', l = '', n = 0; const rr = [6, 14, 21, 28, 36, 46, 58], P = (a, r) => [49 + r * 1.12 * Math.cos(a), 64 + r * Math.sin(a)];
      for (let j = 0; j < 6; j++) { const N = 9 + j * 2; for (let i = 0; i < N; i++) { const a = -.15 + i / N * 3.45 + (j % 2) * .06, b = a + 3.45 / N, q = [P(a, rr[j]), P(b, rr[j]), P(b, rr[j + 1]), P((a + b) / 2, rr[j + 1] + 1.4), P(a, rr[j + 1])], d = 'M' + q.map(z => cvF(z[0]) + ' ' + cvF(z[1])).join('L') + 'Z', c = (n = (n * 3 + i + j * 2 + 1) % 5); s += `<path data-t="${C[c]}" d="${d}" fill="currentColor" fill-opacity="${[.7, .35, .1, .5, .85][c]}"/>`; l += d; } }
      return F(p) + clip(p, s + raw(l, 1, .95)) + ptN(p, .9) + T('au', F('M36.8 69.4Q47 72.8 60.4 71.6L62.8 74Q47 76.4 34.4 71.6Z')) + ptN('M36.8 69.4Q47 72.8 60.4 71.6L62.8 74Q47 76.4 34.4 71.6Z', .5) + ptN('M58 75Q54.6 84 53.6 101', 1.1, .95) + T('au', F(ptC(57.4, 76.4, 2.8))) + ptN(ptC(57.4, 76.4, 2.8) + ptC(57.4, 76.4, 1.4), .5) + NECK(); },
    () => { /* signpack: a quilted smoking jacket, a silk scarf and the owner's own flourish */
      const s = 'M46.4 69.6Q54 72.4 60.4 69.4L62.6 84L58.4 92Z', l = 'M37.4 69C31.8 72 32.2 79 36.4 83.4L56.6 98L58.8 89Q50.4 79 47 70Z', r = 'M60.6 69.6L66.8 73.4C70.8 78.4 69 85 64.6 90L59.8 92Q62.6 80 60.6 69.6Z', sc = 'M39 65.4Q48.6 70 58 64.6L61 70.6L60.4 82L55 84.6Q53 76 49.6 72.4Q44 72 38.2 69.4Z'; let q = '';
      for (let i = 0; i < 26; i++) q += `M${16 + i * 3} 102L${36 + i * 3} 64M${16 + i * 3} 64L${36 + i * 3} 102`;
      return F(s) + ptK(l + r) + clip(l + r, raw(q, .38, .7, 'var(--sheet)')) + ptL(l + r, .75) + T('vi', F(sc)) + ptN(sc, .55) + ptN('M53 71Q57 76 57.4 82M45 69.8Q51 71.4 57 68.6', .4, .7) + raw('M23.6 79.6c1.3-2.6 2.7-3.5 3-2.1s-1.6 3.3-1.8 2 2.4-2.1 3.2-.9.9 1.1 1.6 0 1.4 1.1 2.3.2', .75, 1, 'var(--sheet)', 'au'); }
  ];

  /* ── headwear: six free, then the packs' sixteen. BD(u, v): a point on the band round the brow, u from the back of the
     head to the forehead, v above it ── */
  const BD = (u, v) => { const q = 1 - u; return [q * q * 33.8 + 2 * q * u * 48 + u * u * 62.8 + (u - .5) * .2 * v, q * q * 38.6 + 2 * q * u * 33 + u * u * 31.6 - v]; };
  const pl = P => 'M' + P.map(([x, y]) => cvF(x) + ' ' + cvF(y)).join('L');
  const strip = (v0, v1) => { const a = [], b = []; for (let i = 0; i <= 12; i++) { a.push(BD(i / 12, v0)); b.unshift(BD(i / 12, v1)); } return pl(a.concat(b)) + 'Z'; };
  const rule = v => pl(Array.from({ length: 13 }, (_, i) => BD(i / 12, v)));
  /* a rose seen from the front, and a tulip standing on its stalk */
  const rose = (x, y, r, t) => T(t, ptK(ptC(x, y, r))) + ptL(ptC(x, y, r), .45, .9) + ptL(ptSpi(x, y, r * .78, 1.7, x), .42, .9);
  const tulip = (x, y, s, a, t) => { const c = Math.cos(a), n = Math.sin(a), P = (u, v) => cvF(x + (u * c - v * n) * s) + ' ' + cvF(y + (u * n + v * c) * s), d = `M${P(-2.3, -5.6)}Q${P(-3.4, -1.4)} ${P(0, 0)}Q${P(3.4, -1.4)} ${P(2.3, -5.6)}L${P(1.1, -3.8)}L${P(0, -6.2)}L${P(-1.1, -3.8)}Z`;
    return T(t, ptK(d)) + ptL(d, .45, .95) + ptL(`M${P(-1.1, -3.8)}Q${P(-1.1, -1.6)} ${P(0, -.6)}M${P(1.1, -3.8)}Q${P(1.1, -1.6)} ${P(0, -.6)}`, .35, .7); };
  const bell = (x, y) => T('au', F(ptC(x, y, 2.3))) + ptN(ptC(x, y, 2.3), .5) + ptN(`M${cvF(x - 2)} ${cvF(y + .4)}h4`, .35, .7) + ptK(ptC(x, y + 1.3, .5));
  const HATS = [
    () => { /* a hijab: over the hair, round the face and folded across the chest */
      const s = 'M62.4 31.2C58.4 21.4 47.4 18.2 38.8 23C31.4 27.6 28.6 37.4 30.2 48C31 56.4 28 66 15.4 78.6C24 86.4 38 89.6 50.6 87C61 84.8 70.6 81.6 76.4 78.2C69.4 74.4 67 64.4 62.8 60.4C58.6 60 56.2 55.8 55.4 50.4C54.4 43 56.4 36 62.4 31.2Z';
      return ptK(s) + ptCut([[58.8, 29.4, 45, 25, 36, 40], [56, 35.6, 45.6, 33, 37.4, 50], [54.2, 44, 46, 46, 38.6, 60], [55.6, 54, 46, 58, 33.6, 68.4], [60.8, 61.4, 48, 68, 28, 75], [65.6, 65.6, 53, 75.6, 35.6, 80.4], [68.4, 71.6, 58, 80.4, 45.6, 84]], .5, .6) + ptL('M62.4 31.2C56.4 36 54.4 43 55.4 50.4C56.2 55.8 58.6 60 62.8 60.4', 1, .95) + T('au', F(ptC(43.4, 62.2, 1.2))) + ptN(ptC(43.4, 62.2, 1.2), .35); },
    () => { /* a keffiyeh and its black cord */
      const s = 'M62.6 31.4C59 22.4 49 18.6 40 22.4C32.4 26 29.4 35.4 28 46C26.6 57 22.6 68 16.6 78.6C25 85.6 38 88.6 47.4 86C49.8 76 50.6 66 51.2 57C51.6 48 54.6 39 62.6 31.4Z', g = 'M30.4 39.2Q46 33.4 62.6 30.2L61.9 26.6Q45.6 29.6 31.2 35.2Z'; let n = ''; for (let i = 0; i < 20; i++) n += `M${2 + i * 4} 92L${22 + i * 4} 14M${-6 + i * 4.6} 14L${22 + i * 4.6} 92`;
      return F(s) + clip(s, raw(n, .55, .62)) + ptN(s, .75) + ptN('M40 42Q36.6 58 30.6 81M46.4 42Q43.8 60 41.4 86', .8, .5) + T('bk', ptK(g)) + ptL('M30.8 37.2Q46 31.4 62.2 28.4', .5, .9); },
    () => /* a baseball cap */
      ptK('M34.8 37.4C33.2 26.4 39.8 19 48.8 18.6C56.8 18.4 61.8 23.4 62.2 30L77 33.8C78.4 35.2 77.4 36.8 75.4 36.6C69 35 62.6 34.2 56 34.4C48 34.8 41 35.8 34.8 37.4Z') + ptL('M48.8 18.6Q46.4 26 47 34.8M48.8 18.6Q40.4 24 39.4 36.2M62.2 30Q54.6 30.4 47 34.8', .5, .7) + ptL('M62.2 30.2Q69.4 31.6 76.6 34.6', .5, .7) + ptK(ptC(48.8, 18.4, 1.2)) + ptL(ptC(48.8, 18.4, 1.2), .4, .8) + F(star(55.6, 25.4, 3.4, 1.4, 5)) + ptCut([[35.4, 34.6, 41, 33, 46, 32.2]], .35, .6),
    () => { /* an aviator's cap with the goggles pushed up */
      const s = 'M62 31C58.8 21.6 49 18.4 41 21.8C33.4 25.4 30.6 34.6 32.4 44.6C33.2 50.6 35.4 55.6 38.2 60C43 61.8 48.4 61 51.4 58.4C54.4 55 55.2 49.6 55.2 44C55.4 39.4 57.8 34.8 62 31Z', g2 = 'M51 31.8Q41.6 34.6 32.6 38.4L32 35.4Q41 31.4 50.4 28.4Z', R = 'transform="rotate(-14 57 28)"', o = El(57.4, 28.2, 6.6, 5);
      return Tm('br', ptK(s)) + ptL('M48.6 19.4Q42.6 34 43.2 60.4', .5, .7) + ptL(El(46.4, 47.4, 4.6, 5.4), .6, .85) + F([[44.4, 45.4], [48.4, 45.4], [46.4, 49.6]].map(([x, y]) => ptC(x, y, .55)).join('')) + ptL('M62 31C57.8 34.8 55.4 39.4 55.2 44C55.2 49.6 54.4 55 51.4 58.4', .8, .95) + ptN('M51 57.4Q53.8 60 58.4 59.6', 1.7, 1) + ptL('M51 57.4Q53.8 60 58.4 59.6', .4, .8) + ptK(g2) + ptL(g2, .5, .9)
        + (ptK(o) + ptL(o, .6, 1) + F(El(57.4, 28.2, 4.8, 3.4)) + ptN('M54.6 30.2L58.4 26M57.2 30.6L60 27.4', .5, .6)).replace(/<path (class="\w+")/g, '<path $1 ' + R); },
    () => { /* a nemes: the striped cloth of a pharaoh, a gold band and the cobra */
      const s = 'M62.4 30.6C58 21.4 47.4 18.6 39.8 22.6C33.4 26.4 29.4 36 25 47C21.6 56.4 21.4 64 25.6 69.4L28 84.6L47.4 85.4C49.8 76 50.6 66.6 49.8 57.6C49.2 49.4 52 43.4 56.2 39C59 36.2 61 33.4 62.4 30.6Z', b = 'M28.4 39.2Q46 32 62.8 29L62.5 32.4Q47 35.2 26.9 42.9Z', u = 'M61.6 30.4C60.6 27.4 60.8 24.2 61.8 21.4C62.4 19.4 62 17.4 63.6 15.6C65 14 68 14.2 71 15.8C71.6 16.3 71.2 16.9 70.4 17C68.8 17.2 67.4 17.2 66.8 18C67.4 19.8 69 21.6 68.6 24.4C68.2 27 66 28.4 65.4 30.2Z'; let st = '';
      for (let i = 0; i < 20; i++) st += `M66 ${26 + i * 2.4}Q${44 - i * .3} ${26 + i * 3.2} 8 ${40 + i * 4.6}`;
      return Tm('bl', ptK(s)) + clip(s, raw(st, 1.25, .95, 'var(--sheet)', 'au')) + ptN(s, .7) + T('au', F(b)) + ptN(b, .5) + T('au', F(u)) + ptN(u, .5) + ptN('M64.4 20.6L68 21.4M64 22.8L68.6 23.4M63.8 25L68.2 25.6M63.8 27.2L66.8 27.6M64.6 18.8Q63.4 24 64 30', .35, .75) + ptN('M71 16.4l1.8 .2M72.8 16.6l1 -.7M72.8 16.6l1 .8', .35, 1) + ptK(ptC(66.6, 15.8, .45)); },
    () => /* a hard hat */
      Tm('yl', ptK('M33.6 37C32.4 25.2 39.8 17.8 49 17.4C58 17.2 63.8 23.4 64.4 31.2L72 33C73 34.8 71.8 36 70 35.8C56.4 33.8 44.6 35.6 34.4 39.8C32 40.2 31.6 37.8 33.6 37Z')) + ptL('M33.6 37Q48 31 64.4 31.2', .7, .95) + ptCut([[37.4, 33.6, 39.4, 22.6, 50.4, 19.4], [43.6, 31.6, 46, 24, 55, 20.4]], .6, .6) + Tm('yl', ptK('M39.4 22.8Q48.4 11.8 58.4 20.8L56.6 22Q48.6 16.8 41.4 24.2Z')) + ptL('M41.4 24.2Q48.6 16.8 56.6 22', .6, .9) + F('M52.6 24.4h6.4l.4 4.6l-6.4.6Z') + ptN('M54.2 26h3.4M54.4 27.6h3.4', .45, .8),
    /* ── the packs' ── */
    () => { /* founder: the mural crown, the walls of a city with its five towers */
      const P = [[0, 0], [0, 7.4]]; for (let i = 0; i < 5; i++) { const c = .1 + i * .2, w = .06; P.push([c - w, 7.4], [c - w, 12.4], [c + w, 12.4], [c + w, 7.4]); } P.push([1, 7.4]); for (let i = 12; i >= 0; i--) P.push([i / 12, 0]);
      const d = pl(P.slice(1).map(([u, v]) => BD(u, v))) + 'Z'; let dr = ''; for (let i = 0; i < 5; i++) { const [x, y] = BD(.1 + i * .2, 2.2); dr += `M${cvF(x - 1)} ${cvF(y)}v-3a1 1.2 0 0 1 2 0v3Z`; } let br = ''; for (let i = 0; i < 4; i++) { const [x, y] = BD(.2 + i * .2, 5); br += `M${cvF(x - 1.2)} ${cvF(y)}h2.4M${cvF(x - .2)} ${cvF(y + 1.7)}h1.8`; }
      const b = strip(-1.5, 1.4); return T('au', F(d)) + ptN(d, .7) + ptK(dr) + ptN(br, .35, .7) + T('au', F(b)) + ptN(b, .5); },
    () => { /* idpack: a customs officer's cap, a globe for its badge */
      const c = 'M31 29.8C32 22.4 42 17.4 52.4 17C62.4 16.8 69.6 20.4 69.8 25.2C69.6 28.6 66.6 30.4 63 30.8Q48 32.4 34.8 37.4C32 35.2 30.6 32.6 31 29.8Z', b = 'M34.4 37.6Q48 32.4 62.8 30.8L63.2 34.4Q48 36 34 41.6Z', v = 'M53.4 34.6Q58.4 33.6 63.2 33C68.4 33.2 73.8 35.4 76.4 39.4C76.6 40.8 75.4 41.2 74.2 40.6C68.2 37.6 61 36.2 54.6 37.2C53.2 36.8 52.8 35.4 53.4 34.6Z';
      return Tm('bl', ptK(c)) + ptL('M33 32.4Q46 26.4 68.8 27.4', .55, .75) + T('bk', ptK(b)) + ptL('M34.4 38.8Q48 33.6 62.8 32M34.2 40.4Q48 35 63 33.2', .5, .9) + T('bk', ptK(v)) + ptL(v, .6, .9) + ptL('M61.6 34.6Q68 34.8 72.6 38', .5, .6) + T('au', F(ptC(58.4, 24.4, 3.5))) + ptN(ptC(58.4, 24.4, 3.5) + El(58.4, 24.4, 1.4, 3.5) + 'M54.9 24.4h7', .4, .9); },
    () => { /* bfpack: the shopping bag, once it is empty */
      const s = 'M33.2 13.4L44 6L64.4 3.6L56 9.4Z', e = 'M56 9.4L64.4 3.6L70.6 27L65.4 33.4Z'; let z = 'M31.8 41'; for (let i = 1; i <= 12; i++) z += `L${cvF(31.8 + 33.6 * (i - .5) / 12)} ${cvF(41 - 7.6 * (i - .5) / 12 + 1.5)}L${cvF(31.8 + 33.6 * i / 12)} ${cvF(41 - 7.6 * i / 12)}`;
      return Tm('br', F(s)) + ptN(s, .6) + Tm('br', F(e)) + ptN(e, .6) + '<path class="k" d="' + e + '" fill-opacity=".3"/>' + Tm('br', F(z + 'L56 9.4L33.2 13.4Z')) + ptN(z + 'L56 9.4L33.2 13.4Z', .7) + ptN('M60.2 6.5L68 30.4', .45, .7) + ptN('M41.6 35.6L55.4 17', 1.5, 1) + ptN(El(42.6, 21.8, 3.4, 3.8) + El(54, 30.4, 3.4, 3.8), 1.5, 1); },
    () => { /* orpack: the lion's skin a standard-bearer wore over his helmet */
      const mn = 'M58 22C53 14.6 43 13.4 37 19.6L33.6 19.4L33.8 23.6L29.4 26L31 30L26.8 34.4L29.4 38L25.4 43.4L28.4 47L24.4 53L27.6 56L22.8 62.6L26.4 65.4L20.4 73L24.6 75.4L22.6 82L32 82.6L36.4 86L40.6 82.4L46.4 83.4C49.4 74 51 65 50.6 57.4C50.4 49 53 40.6 60.4 34Z', hd = 'M46 21C50 15.4 58.6 14.6 65 18.6C69.4 21.4 73 24.4 74.6 27C75.4 29 74.4 30.8 72 31L61.4 32.6C56.6 34.6 52.4 34.8 49.6 32C46.6 29 44.8 24.6 46 21Z';
      return Tm('br', ptK(mn)) + ptCut([[40, 24, 33, 36, 31, 50], [44, 30, 37, 44, 34, 62], [47.4, 35, 42, 50, 36.6, 73], [50.6, 38.4, 46.4, 52, 43.4, 76], [36.4, 26, 31.6, 34, 29.4, 44]], .6, .7) + T('bz', ptK(El(45.6, 18.6, 3.4, 3.2))) + ptL(El(45.6, 18.6, 3.4, 3.2) + ptC(45.8, 18.9, 1.5), .5, .9) + T('bz', ptK(hd)) + ptL(hd, .7) + F('M60.4 32.6l.9 3.9 1.7-4.2ZM68.6 31.4l1.2 3.6 1.5-4Z') + ptN('M60.4 32.6l.9 3.9 1.7-4.2M68.6 31.4l1.2 3.6 1.5-4', .35) + T('bk', ptK('M71.4 23.8C73.6 24.6 75.4 26.4 74.8 28.2C73.4 28.4 71.4 26.6 71.4 23.8Z')) + F('M58 21.4Q61 19.6 63.4 21.8Q60.6 23.4 58 21.4Z') + ptK(ptC(61.2, 21.4, .8)) + ptL('M55.4 19Q59 16.8 63.4 18.8M66.4 28.4l.1 0M68.4 27.4l.1 0M68 29.4l.1 0', .6, .9); },
    () => { /* sailpack: a sou'wester, long behind to keep the rain off the neck */
      const s = 'M36 35.6C35.8 24.8 41 18.6 49.6 18.2C57.8 18.2 62 23.4 62.6 30.4L73 32.6C74.8 34 74 36.2 72 36.2C62.4 35 50.4 36.4 43.4 41C37.4 45.4 33 53 26.6 58.4C24.2 59.6 22 58 22.6 55.4C26.2 48.6 31 41.6 36 35.6Z';
      return Tm('yl', ptK(s)) + ptL(s, .6, .9) + ptL('M36 35.6Q48 30 62.6 30.4', .8, .95) + ptCut([[49.4, 18.4, 43.4, 22, 41.4, 32.6], [49.8, 18.4, 51, 24, 50.6, 30.6], [50.2, 18.4, 57.4, 21.4, 58.4, 29.8]], .45, .8) + ptL('M34.4 39.6Q30 47.4 25.4 56M66 32.8Q58 31.8 48.6 34.6Q40 38 35.6 45', .45, .65) + ptN('M46 40.6Q48.4 52.6 55.8 59.6', .95, .95) + ptL('M46.6 43Q49 53 55.4 59.2', .3, .6); },
    () => { /* cbpack: a teller's green eyeshade: a band, and a shade the light comes through */
      const v = 'M54.6 35.4L64.2 32.2L80.4 38.2L79.8 40.2Q67 38 56 40.6Z', b = strip(-1.6, 2.6);
      return T('bk', ptK(b)) + ptL(b, .5, .9) + ptL(rule(.5), .4, .7) + T('gn', `<path class="k" d="${v}" fill-opacity=".8"/>`) + ptN(v, .7) + ptL('M65.4 34.6L76.6 38.4', .5, .8) + T('au', F(ptC(57.4, 37.2, .7))); },
    () => { /* tulippack: a crown of tulips */
      let lf = ''; for (let i = 0; i < 9; i++) { const [x, y] = BD(.04 + i * .115, .4); lf += ptLeaf(x, y, -60 + (i % 2 ? 100 : -50), 5.4, 1.5); }
      const C = ['rd', 'yl', 'pk', 'rd', 'yl', 'pk']; return T('gn', ptK(lf)) + ptL(lf, .3, .75) + T('gn', ptN(rule(.2), 1.4, 1)) + C.map((c, i) => { const [x, y] = BD(.06 + i * .176, 1.6); return tulip(x, y, 1.18 + (i % 2 ? .12 : 0), (i - 2.5) * .13, c); }).join(''); },
    () => { /* embpack: an ambassador's cocked hat, edged with white ostrich feather */
      const s = 'M22.6 36.6C28 27.4 39.4 17 50.4 14.6C61.4 16.2 71.6 23.6 78.6 31.4C73 34.6 67 34 62.4 31.6Q48 33 35 38.8C30.6 40 25.4 39.6 22.6 36.6Z', Q = ptQ([23, 35.4], [48, 5], [78, 30.4], 15); let f = '', q = '';
      Q.forEach((p, i) => { const r = 2.7 + (i % 2) * .4; f += ptC(p.x, p.y, r); q += `M${cvF(p.x - r * .7)} ${cvF(p.y + .8)}q${cvF(r * .6)} ${cvF(-r * 1.1)} ${cvF(r * 1.3)} ${cvF(-.2)}`; });
      return ptN(f, 1.1, 1) + F(f) + ptN(q, .4, .7) + ptK(s) + ptL('M35 38.8Q48 33 62.4 31.6', .6, .85) + ptL('M28.6 34.6Q38 22.6 50.4 18Q63 20.6 72 29.4', .45, .5) + T('au', ptN('M51.6 18.6L50.4 28.8M55 19L53 28.6', .9, 1)) + F(ptC(51.8, 29.6, 2.7)) + T('rd', ptK(ptC(51.8, 29.6, 1.8))) + T('au', F(ptC(51.8, 29.6, .8))) + ptN(ptC(51.8, 29.6, 2.7), .4); },
    () => { /* mayapack: the maize god's headdress: a cob in its leaves over a band of jade */
      const cob = 'M41.6 27.6C38.4 19 40.6 8.4 47.4 3.4C54.4 7.6 58 17.6 55.8 26.4Z'; let g = ''; for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) g += `M${cvF(39.6 + i * 3 + (j % 2) * 1.5)} ${cvF(6 + j * 2.5)}a1.3 1.05 0 1 0 .01 0`;
      const L = 'M40.6 29C32.4 26.6 27.6 19.4 27 9.4C35.4 11.8 41.4 18.4 43.6 28.4Z', R = 'M53.8 28C55 17.6 60.6 10.6 69.6 8C70.2 17.6 66 25.4 58.4 28.8Z', b = strip(-1.4, 3.6); let jd = ''; for (let i = 0; i < 8; i++) { const [x, y] = BD(.06 + i * .126, 1.1); jd += ptC(x, y, 1.75); }
      return T('yl', F(cob)) + clip(cob, raw(g, .4, .85)) + ptN(cob, .7) + ptN('M46.6 3.6Q44 0 40.6 .6M47.4 3.4Q48 -.6 46.6 -2.6M48 3.6Q51 .4 54.4 1.4', .6, .9) + T('gn', ptK(L)) + ptL(L, .55) + T('gn', ptK(R)) + ptL(R, .55) + ptL('M29 12.4Q36 18.6 41.4 28M68 11Q60.6 18 56.4 28', .45, .8) + ptK(b) + T('gn', F(jd)) + ptN(jd, .4) + ptL(b, .5, .8); },
    () => { /* beastpack: a helmet with a dragon lying along its crest */
      const bw = 'M33.2 41C31.4 28.8 38 20.8 48.4 19.6C58 19.4 63.4 25.4 63.8 32.6L64 35.2Q48 36 33.2 41Z', w = 'M43 13.6C36.6 9.6 33.4 4 34.4 -2.6C38.4 .2 41.6 .2 44.6 -1.6C46 1.8 49 3 52.6 2.4C51 6.4 50.8 9.6 52 12.8Z', dr = 'M23.4 47C21.6 40.6 24.4 36.8 28.4 34.4C27.6 24.6 33 15.6 42 12.4C47.6 10.4 53.4 10.8 57.6 13L58.6 8.6L61.8 12.4C66.6 12 71.6 14 74.4 17.8L73.6 20L67.6 20.2L71.2 22.6L69.4 24.6C64.4 24.4 60 22.2 57 19C50.6 16.6 43.6 18.2 39.4 22.8C35.6 27 34.4 32 34.6 37.4C30.6 38 27.4 40.4 27 44.6L29.6 46.8Z';
      return T('st', F(bw)) + ptN(bw, .7) + '<path class="k" d="M33.2 41C31.4 28.8 38 20.8 48.4 19.6C41.6 24 39.4 31 40 38.4Z" fill-opacity=".34"/>' + ptN('M33 38Q48 32.8 64 32', .5, .85) + ptK([36.4, 42.4, 48.6, 54.8, 60.8].map((x, i) => ptC(x, 38.5 - i * 1.15, .6)).join('')) + T('gn', ptK(w)) + ptL(w + 'M44 12.6Q39.6 6 36.4 .8M47.4 11.8Q45.4 6 44.8 1.4M50.4 11.8Q49.8 7 50.4 3.8', .5, .9) + T('gn', ptK(dr)) + ptL(dr, .65) + ptL('M31.6 34.4Q31.4 24.6 39.4 18.6M44 15.4Q51.4 13.4 57.4 16.8', .5, .6) + F(ptC(63.6, 15.8, 1)) + ptK(ptC(63.9, 15.8, .45)) + F('M66.6 20.2l.8 1.7 1-1.6ZM70 20.2l.6 1.5 1-1.6Z') + ptL(ptC(72.2, 17.6, .3), .5, .9); },
    () => { /* winterpack: a knitted hat with a bobble */
      const c = 'M33.6 38C31.8 26 38.4 18 48 17.4C57.2 17.2 62.6 23.6 62.8 31Z', b = 'M32.2 41.4L31.8 35.4Q47.6 29 62.8 27.6L63.6 33.2Q48 34.8 32.2 41.4Z', f = fuzzy(46.4, 13.4, 5.6, 15, 'bobble'); let z = '', r = ''; for (let i = 0; i <= 10; i++) { const x = 35.2 + i * 2.6; z += (i ? 'L' : 'M') + cvF(x) + ' ' + cvF(29.6 - i * .56 + (i % 2 ? -2.6 : 0)); } for (let i = 1; i < 12; i++) r += `M${cvF(32 + i * 2.6)} ${cvF(35.4 - i * .68 + (i < 6 ? -(i % 6) * .16 : -.5))}l.35 5.2`;
      return Tm('rd', ptK(c)) + clip(c, raw(z, 1.4, .95, 'var(--sheet)') + raw(z.replace(/([ML])([\d.]+) ([\d.]+)/g, (m, a, x, y) => a + x + ' ' + cvF(+y - 5)), .7, .8, 'var(--sheet)')) + ptL(c, .5, .6) + T('wh', F(b)) + ptN(b, .65) + ptN(r, .45, .6) + T('wh', F(f)) + ptN(f, .55) + ptN(ptSpi(46.4, 13.4, 3.6, 1.4, .5), .4, .5); },
    () => { /* sagapack: a helm with a guard round the eye, a crest and a curtain of mail */
      const bw = 'M33.6 39C32 27.4 38.6 18.8 48.6 17.6C57.8 17.8 63.2 24 63.6 32Q48 33.4 33.6 39Z', ma = 'M33.4 38.4Q43 34.4 55.6 33.8C53.4 39.6 53.6 46.4 55.4 52L52.8 59.6C46.6 63.4 38.4 63 32.6 59.4C31.4 52 31.8 45 33.4 38.4Z', gd = 'M53.4 35.6C57 33.6 63.4 32.8 66 35L66.8 40.6L68.6 45L66 46.4C64.4 47 60.6 47.4 57.4 46.2C53.6 44 52 39.4 53.4 35.6Z' + El(60.8, 41, 2.9, 2.7), cr = 'M30.4 39.8C28.4 26.4 36.6 14.6 48.8 13.4C59.8 13.4 66.4 21.4 66.8 31.4L63.4 32C62.8 24 57.8 17.8 48.6 17.6C38.6 18.8 32 27.4 33.6 39Z'; let mr = ''; for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) mr += `M${cvF(30 + i * 2.5 + (j % 2) * 1.25)} ${cvF(36 + j * 2)}a1.2 1.3 0 0 0 2.4 0`;
      return T('st', F(ma)) + clip(ma, raw(mr, .45, .85)) + ptN(ma, .65) + T('st', F(bw)) + ptN(bw, .7) + '<path class="k" d="M33.6 39C32 27.4 38.6 18.8 48.6 17.6C42 22 39.4 29.4 40.2 36.4Z" fill-opacity=".34"/>' + T('au', F(cr)) + ptN(cr, .6) + ptN('M34 21.6l2.4 1.6M31.2 27.6l2.8 1M30.4 34l2.8.2M39.6 16.8l1.6 2.2M46.4 13.8l.6 3.6M53.8 14l-1 3.6M60 17l-2 2.8M64.4 22l-2.8 1.8M66.4 27.4l-3 .8', .4, .7) + T('au', `<path class="F" d="${gd}" fill-rule="evenodd"/>`) + ptN(gd, .65) + ptN('M55 36.6Q58.4 34.8 64.4 35.4M64.6 37.4L66.6 44.4', .35, .6); },
    () => { /* retropack: a towelling sweatband */
      const b = strip(-2.4, 5.2); return Tm('rd', ptK(b)) + F(strip(-.2, 1.1)) + T('yl', ptK(strip(1.1, 2.1))) + F(strip(2.1, 3.2)) + ptL(b, .8) + ptL(Array.from({ length: 30 }, (_, i) => { const u = .02 + i * .0325, [x, y] = BD(u, 4.7), [a, c] = BD(u, 3.7), [e, g] = BD(u, -.8), [h, k] = BD(u, -1.8); return `M${cvF(x)} ${cvF(y)}L${cvF(a)} ${cvF(c)}M${cvF(e)} ${cvF(g)}L${cvF(h)} ${cvF(k)}`; }).join(''), .35, .55); },
    () => { /* medpack: a jester's cap and bells */
      const a = 'M34.6 39.4C31.8 31.6 28.4 27.8 23.4 28.2C20 28.8 18 31.4 17.2 34.6C14.6 26.4 18.4 17.4 27 15.6C34.8 14.2 41 18.4 43.6 24.6L46.8 36Z', b = 'M39.4 26C39.6 14.4 46.4 6.4 56 5.8C61.4 5.8 65 8.8 66 13C61.4 11.2 57.4 13 56.4 17.6L57.6 32.4L44 36.4Z', c = 'M50.4 34.2C49.6 25 54.6 18.4 62.6 17.8C71.6 17.8 78.4 24.2 78.4 33.8C76 30.4 72.6 29.2 69 30.2C66 31.2 64 33.4 62.8 36.4Q56.4 34.6 50.4 34.2Z', b2 = strip(-2.2, 1.6);
      return T('gn', ptK(b)) + ptL(b, .65) + T('rd', ptK(a)) + ptL(a, .65) + T('yl', ptK(c)) + ptL(c, .65) + ptL('M22 20.6Q31 17 38.4 26M47 13Q51 8.8 58 8.6M60 21.6Q68.4 20.4 74 26', .5, .5) + F(b2) + ptN(b2, .55) + ptN(Array.from({ length: 10 }, (_, i) => { const [x, y] = BD(.03 + i * .1, -2.2), [e, f] = BD(.08 + i * .1, 1.6), [g, h] = BD(.13 + i * .1, -2.2); return `M${cvF(x)} ${cvF(y)}L${cvF(e)} ${cvF(f)}L${cvF(Math.min(g, 63.4))} ${cvF(h)}`; }).join(''), .45, .85) + bell(17.4, 37) + bell(67.2, 15.4) + bell(78.6, 36.2); },
    () => { /* glasspack: a mitre in glass and lead */
      const m = 'M34.4 38C31.4 30 31 22.4 34.4 15.8C37.6 10 42.2 6.6 45.8 1.8C51 4.8 57.4 8 61.4 13.6C65.2 19.4 65.2 25.6 63.4 31.4Q48 32.4 34.4 38Z', bk = 'M45.8 1.8C54 4 63.4 8.8 66.8 15.2C69.4 20.6 67.6 26.8 63.4 31.4C65.2 25.6 65.2 19.4 61.4 13.6C57.4 8 51 4.8 45.8 1.8Z', lp = 'M33.8 37.4C31.4 43 31 49.4 32 56.4L36.6 55.6C35.6 49 36 43 37.6 36.4Z', x = 48.2, y = 20.6, r = 5.6, C = [['rd', .75], ['bl', .45], ['gn', .6], ['au', .15], ['vi', .85], ['bl', .45], ['rd', .7], ['gn', .3]];
      let ray = '', cl = ''; for (let i = 0; i < 8; i++) { const a = (i - .5) * Math.PI / 4 - 1.79, b = a + Math.PI / 4, p = (q, u) => cvF(x + u * Math.cos(q)) + ' ' + cvF(y + u * Math.sin(q)); cl += `<path data-t="${C[i][0]}" d="M${x} ${y}L${p(a, 44)}L${p(b, 44)}Z" fill="currentColor" fill-opacity="${C[i][1]}"/>`; ray += `M${p(a, r)}L${p(a, 44)}`; }
      return T('rd', ptK(lp)) + ptL(lp, .55, .9) + T('au', F('M32.2 52.6l4-.6.6 4-4.6.8Z')) + T('st', F(bk)) + ptN(bk, .7) + F(m) + clip(m, cl + raw(ray, 1, .95)) + ptN(m, .95) + T('au', F(ptC(x, y, r))) + ptN(ptC(x, y, r), .9) + ptN(`M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`, .8, .95) + T('rd', ptK(ptC(x, y, 1.9))) + ptL(ptC(x, y, 1.9), .4) + T('au', F(strip(-2, 2.4))) + ptN(strip(-2, 2.4), .6) + ptN(rule(.2), .4, .6); },
    () => { /* valpack: a crown of roses */
      let lf = ''; for (let i = 0; i < 9; i++) { const [x, y] = BD(.05 + i * .112, 1.4); lf += ptLeaf(x, y, i % 2 ? -150 : -30, 6, 1.8) + ptLeaf(x, y, i % 2 ? 30 : 140, 5, 1.6); }
      return T('gn', ptK(lf)) + ptL(lf, .3, .75) + [[.03, 1.8, 2.9, 'pk'], [.22, 2.6, 3.5, 'rd'], [.44, 3, 3.1, 'pk'], [.66, 3, 3.6, 'rd'], [.86, 2.4, 2.9, 'pk'], [1.01, 1.6, 2.3, 'rd']].map(([u, v, r, t]) => { const [x, y] = BD(u, v); return rose(x, y, r, t); }).join(''); }
  ];

  /* ── details: four free, then the packs' fourteen ── */
  const glass = (d, o) => `<path d="${d}" fill="var(--sheet)" fill-opacity="${o}"/>`;
  const DETS = [
    () => { /* a hearing aid */
      const b = 'M48.4 40.2C46 40 44.4 41.8 44.2 44.6C44 47.2 44.8 49.6 46.2 49.8C47.6 49.8 47.6 48 47.4 46.2C47.2 44 47.8 42.6 49.4 42Z', t = 'M48.8 41C51.6 40.4 52.8 42.6 51.8 45.2C51.2 46.6 50.4 47 49.6 47'; return Fl(b, .55) + `<path d="${t}" fill="none" stroke="var(--sheet)" stroke-width="1.3"/>` + ptN(t, .5, .9) + Fl(ptC(49.4, 46.8, 1.15), .45) + ptN('M45 43.8l1.6 .3M45 46.6h1.4', .4, .8); },
    () => { /* a flower behind the ear */
      let p = ''; for (let i = 0; i < 5; i++) p += ptLeaf(48.4, 39.6, i * 72 - 90, 6, 2.7); const l = ptLeaf(47, 42, 118, 9, 2.2) + ptLeaf(46, 40.6, 160, 7.4, 1.9); return T('gn', ptK(l)) + ptL(l, .35, .8) + T('pk', F(p)) + ptN(p, .45) + T('au', F(ptC(48.4, 39.6, 1.6))) + ptN(ptC(48.4, 39.6, 1.6), .4); },
    () => { /* a cat, asleep on the shoulder by nobody's leave */
      const b = 'M16.6 82.4C13.4 76 16.4 69 22.4 66.6C23 62.6 25.2 60 28 59.4L28 55.6L31.2 58.6C32.6 58.2 34 58.2 35.4 58.6L38.4 55.4L38.8 60.4C40.6 62.8 40.4 66 38.2 68C37 72.6 37.8 76.4 39.6 79.6C32 78.8 24 79.8 16.6 82.4Z', t = 'M17.6 80C10.6 81 9.6 88 14.6 91.4C17.6 93 20 90.8 18.4 88.6C15.6 87.4 16 84.6 20 83.6Z';
      return T('or', ptK(t)) + ptL(t, .6, .9) + T('or', ptK(b)) + ptL(b, .7) + ptL('M32 62.8Q33.2 61.8 34.4 62.8M36.6 62.6Q37.6 61.8 38.6 62.8', .6, .95) + F('M35 65.2h1.8l-.9 1Z') + ptL('M35.9 66.2Q35 67.6 33.8 67M35.9 66.2Q36.8 67.6 38 66.8M31.6 65.4L27.4 64.8M31.6 66.6L27.8 67.4M39.4 65L43 64.2M39.4 66.2L43 66.8', .35, .85) + ptCut([[19.6, 72.6, 23, 74, 25, 78.6], [22.6, 69, 26.6, 71.6, 28.4, 77], [28, 61.4, 29.6, 62.2, 30.4, 61]], .45, .6); },
    X => { /* half-moon glasses, low on the nose */
      const g = 'M58 43.8L66 42.6C66.2 46 64.4 48 62 48.2C59.6 48.2 58 46.4 58 43.8Z'; return glass(g, .42) + (X.SK ? ptN(g, .8) + ptN('M58 43.8L49.4 43.4', .75) : ptL(g + 'M58 43.8L49.4 43.4', .85, .95)); },
    /* ── the packs' ── */
    () => { /* idpack: a passport, ready in the breast pocket */
      const b = 'M49.4 70.6L58.4 68.4L61.4 80.6L52.4 82.8Z', p = 'M48.6 79.6L64.4 75.8L65.4 80L49.8 84Z'; return T('bl', F(b)) + ptN(b, .65) + T('au', ptN(ptC(54.6, 74.2, 2.2) + El(54.6, 74.2, .9, 2.2) + 'M52.4 74.2h4.4', .5, 1)) + ptK(p) + ptL(p, .55); },
    () => { /* sailpack: a brass spyglass, held to the eye */
      const P = (u, v) => cvF(62.2 + (u * .985 + v * .17) * .72) + ' ' + cvF(41.3 + (v * .985 - u * .17) * .8), q = (a, b, w, z) => `M${P(a, -w)}L${P(b, -(z || w))}L${P(b, z || w)}L${P(a, w)}Z`;
      return [q(0, 6.4, 1.8), q(6.4, 14, 2.5), q(14, 23, 3.3)].map((d, i) => T(i === 1 ? 'br' : 'au', i === 1 ? ptK(d) : F(d)) + ptN(d, .6)).join('') + T('au', F(q(-1, .6, 2.6) + q(22, 23.6, 4) + q(13.2, 14.8, 3.6))) + ptN(q(-1, .6, 2.6) + q(22, 23.6, 4) + q(13.2, 14.8, 3.6), .5) + ptL(`M${P(7.4, -1.2)}L${P(13, -1.2)}`, .5, .8) + ptN(`M${P(15.6, -1.9)}L${P(21.4, -1.9)}M${P(1.4, -.8)}L${P(5.6, -.8)}`, .4, .55); },
    () => { /* cartopack: a loupe on a strap */
      const t = 'M59.6 39L63.4 38.7L68.6 37.4L69.6 44.8L63.8 44.2L59.8 43.9Z', r = 'M68.2 36.8L70 36.6L71 45.3L69.2 45.5Z'; return ptN('M60 41.4Q47.6 37.8 34.6 38.2', 1.2, 1) + ptL('M59.6 41.3Q47.6 37.8 35.4 38.2', .35, .8) + T('bk', ptK(t)) + ptL(t, .6) + ptL('M63.4 38.7L63.8 44.2', .4, .8) + T('au', F(r)) + ptN(r, .5) + ptL('M60.8 40.3L62.4 40.2', .45, .7); },
    () => { /* embpack: a commander's cross on its ribbon, at the neck */
      const l = 'M37.8 69.5Q40.4 70.6 43.4 71.2L55 76.8L53 79.6Z', r = 'M56.4 71.9L60.4 71.7L56.8 79.2L53.8 77.4Z', x = 54.4, y = 83; let c = ''; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, p = (u, v) => cvF(x + u * Math.cos(a) - v * Math.sin(a)) + ' ' + cvF(y + u * Math.sin(a) + v * Math.cos(a)); c += `M${p(.6, -.6)}L${p(5, -2.6)}L${p(4, 0)}L${p(5, 2.6)}L${p(.6, .6)}Z`; }
      return T('bl', F(l)) + ptN(l, .5) + T('bl', F(r)) + ptN(r, .5) + T('au', ptN(ptC(54.6, 78.4, .9), .8, 1)) + F(c) + ptN(c, .55) + T('au', F(ptC(x, y, 1.7))) + ptN(ptC(x, y, 1.7), .4); },
    () => { /* mayapack: an obsidian mirror in a jade rim, on a cord of beads */
      const Q = ptQ([38.4, 70], [46, 79.6], [58.8, 71.8], 15); let b = ''; Q.forEach((p, i) => { if (i < 13) b += ptC(p.x, p.y, .75); }); let j = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; j += ptC(50.6 + 5.4 * Math.cos(a), 80.4 + 5.4 * Math.sin(a), 1.15); }
      return T('gn', F(b)) + ptN(b, .3) + T('bk', ptK(ptC(50.6, 80.4, 5))) + T('gn', F(j)) + ptN(j, .35) + ptL('M47.4 82.6L52.6 76.8M49.6 83.8L54.2 78.6', .6, .8); },
    () => { /* afripack: great twisted earrings of gold */
      const o = 'M49.6 48.6C54.6 49.6 57 54 55.6 58.4C54 62.8 48.6 64.4 44.8 61.8C41.2 59 41 53.6 44.4 50.4L46.2 52.6C44.4 55 45 58 47 59.2C49.4 60.4 52 59 52.4 56.4C52.6 54 51.2 52 49 51.4Z'; return T('au', F(o)) + ptN(o, .65) + ptN('M54.4 51.4Q53.4 54 52.4 56.4M56 55.6Q54 56.6 52.4 56.6M54 61Q52.6 59 50.6 59M49.4 63.2Q49 61 48.2 59.6M44.8 61.6Q45.8 60 46.4 58.8M42 57Q43.8 57 45.2 56.4M43 52.4Q44.4 53.2 45.6 53.8', .45, .8) + F(ptC(49, 48.6, 1)) + ptN(ptC(49, 48.6, 1), .4); },
    () => { /* beastpack: a young griffin on the shoulder */
      const b = 'M20 82.6C16.6 77 18.6 70.4 24 67.6C25.4 63.6 26 60.6 29 58.4C32.6 56 37.6 57 39.4 60.6L43.6 62.6C44 64.6 43 66.6 41.4 67.4C40.8 65.8 39.4 65.2 38 65.6C36.8 70 37.6 75 40 79.6C33 79 26 80 20 82.6Z', w = 'M27.4 76.4C22.6 72 17.4 66 16 57.6C19.4 58.4 21.4 60.4 22.8 62.8C22.6 60 23 58 24 56.2C28 61.4 31.4 67.6 31.6 74.4Z', t = 'M20.6 80.6C13.6 82.4 12.4 88.6 16.6 92.6', e = 'M30 58.4L29 53.6L33.4 57Z';
      return ptN(t, 1.7, 1) + T('br', ptK(ptLeaf(16.4, 90.6, 60, 5.6, 2.2))) + T('br', ptK(b + e)) + ptL(b + e, .65) + T('au', F('M39 60.4L43.6 62.6C44 64.6 43 66.6 41.4 67.4C40.8 65.8 39.4 65 37.8 65.4Z')) + ptN('M39 60.4L43.6 62.6C44 64.6 43 66.6 41.4 67.4C40.8 65.8 39.4 65 37.8 65.4Z', .5) + F(ptC(35.8, 61.4, 1.1)) + ptK(ptC(36.1, 61.4, .55)) + T('au', ptK(w)) + ptL(w + 'M19 61.4Q22.6 68.6 28.4 74.4M24.4 60.6Q26.6 67.4 30.2 73', .5, .9) + ptL('M29.4 67.6l1.4 1.4 1.4-1.4 1.4 1.4 1.4-1.4M30 70.8l1.4 1.4 1.4-1.4 1.4 1.4', .45, .75); },
    X => { /* winterpack: a pair of earmuffs */
      const f = fuzzy(48.4, 46.2, 6.6, 17, 'muff'), top = X.H ? 25 : Math.min(...X.crown.map(p => p[1])) + .5, w = q => `M${cvF(48.4 - q)} 42C${cvF(47.4 - q)} 36 ${cvF(46.8 - q)} 30 ${cvF(47 - q)} ${cvF(top)}L${cvF(47 + q)} ${cvF(top - .1)}C${cvF(46.8 + q)} 30 ${cvF(47.4 + q)} 36 ${cvF(48.4 + q)} 42Z`; return ptK(w(1.35)) + T('st', F(w(.8))) + T('pk', F(f)) + ptN(f, .6) + ptN(ptSpi(48.4, 46.2, 4.4, 1.5, 1), .45, .5); },
    () => { /* sparpack: a round shield, slung at the shoulder */
      const x = 34, y = 81.4, r = 11.4; return T('au', F(ptC(x, y, r))) + ptN(ptC(x, y, r) + ptC(x, y, r - 2), .65) + T('rd', ptK(ptC(x, y, r - 2.3))) + ptN(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832; return `M${cvF(x + (r - 1.6) * Math.cos(a))} ${cvF(y + (r - 1.6) * Math.sin(a))}L${cvF(x + (r - .5) * Math.cos(a))} ${cvF(y + (r - .5) * Math.sin(a))}`; }).join(''), .45, .8) + ptL('M28.6 87.4L34 75.4L39.4 87.4', 2.3, 1); },
    () => { /* sagapack: a raven on the shoulder, with news */
      const b = 'M13.4 90.6C16.4 82 20 74.6 24.6 69.4C26.4 63.6 27 59.4 30.8 57.2C34.4 55.4 38.4 57 39.4 60.2L46 62.8L39.4 64.6C39 69.6 37 75 33 79.4C29 82.6 25 83 21.4 83.6L16 92Z', w = 'M24.8 69.8C29 69 32.4 71.2 32 75C31 79.4 26 83.6 19 87.6C20 80.6 21.6 74.6 24.8 69.8Z';
      return ptK(b) + ptL(b, .7) + ptL(w + 'M24.4 74Q28 73.6 31.4 75.4M22.6 78.4Q26.4 78 29.6 79M20.8 82.6Q24 82.2 26.4 82.4', .5, .8) + F(ptC(35.6, 60.4, 1.15)) + ptK(ptC(35.9, 60.4, .55)) + ptL('M39.4 62.4L45 62.9M31 64.6l1 1.6 1-1.6M33.6 66l1 1.6 1-1.6M31.4 68l1 1.6 1-1.6', .45, .8) + ptN('M27.6 82.6l-.6 2.6M31.4 80.8l.2 2.4', .8, .9); },
    () => { /* floatpack: two hairpins, one hung with wisteria */
      const p = 'M33.6 23.6L49.6 38.4M41.4 19.4L45.8 40.4'; let f = '', s = ''; for (const [x, n] of [[31.4, 7], [34.6, 9], [37.8, 6]]) { s += `M${x} 25.4V${27 + n * 2.1}`; for (let i = 0; i < n; i++) f += El(x + (i % 2 ? .55 : -.55), 28 + i * 2.1, 1.25 - i * .07, 1.05); }
      return ptN(p, 1.9, 1) + T('au', ptN(p, 1.1, 1)) + ptL(p, .3, .6) + ptN(s, .45, .9) + T('vi', F(f)) + ptN(f, .3, .9) + T('rd', F(ptC(33.6, 23.6, 2.5))) + ptN(ptC(33.6, 23.6, 2.5), .55) + T('gn', F(ptC(41.4, 19.4, 2))) + ptN(ptC(41.4, 19.4, 2), .5) + T('au', F('M30.4 25h8.2v1.5h-8.2Z')) + ptN('M30.4 25h8.2v1.5h-8.2Z', .35); },
    X => { /* banqpack: a spoon, balanced on the nose */
      const x = 67.6 + X.nose * .8, y = 45.4 + X.tipY, b = `M${cvF(x - .3)} ${cvF(y - 4.6)}C${cvF(x + 2.6)} ${cvF(y - 4.4)} ${cvF(x + 3.6)} ${cvF(y + 2)} ${cvF(x + 1.4)} ${cvF(y + 4.4)}L${cvF(x + 2.8)} ${cvF(y + 18.4)}C${cvF(x + 3)} ${cvF(y + 20.4)} ${cvF(x + .2)} ${cvF(y + 20.4)} ${cvF(x + .3)} ${cvF(y + 18.4)}L${cvF(x + .2)} ${cvF(y + 4.4)}C${cvF(x - 1.6)} ${cvF(y + 2.4)} ${cvF(x - 2)} ${cvF(y - 3.4)} ${cvF(x - .3)} ${cvF(y - 4.6)}Z`;
      return T('st', F(b)) + ptN(b, .65) + ptN(`M${cvF(x + .9)} ${cvF(y - 2.6)}Q${cvF(x + 1.7)} ${cvF(y)} ${cvF(x + .8)} ${cvF(y + 2.4)}`, .45, .6); },
    () => { /* valpack: a rose between the teeth */
      const l = ptLeaf(67.4, 51.6, 62, 5.4, 1.8) + ptLeaf(69.6, 50.6, -120, 4.6, 1.5); return ptN('M59.6 53.6L73.4 49.2', 1.7, 1) + T('gn', ptN('M59.6 53.6L73.4 49.2', 1, 1)) + T('gn', ptK(l)) + ptL(l, .35, .8) + rose(75.6, 48.4, 3.9, 'rd'); },
    X => { /* signpack: gilt spectacles, on a chain */
      const c = El(61, 41.6, 3.1, 3.2), a = 'M57.9 41L49.4 42.6', Q = ptQ([49.4, 43], [40, 55], [45, 68], 13); let k = ''; Q.forEach((p, i) => { if (i) k += El(p.x, p.y, .75, .55); });
      return glass(c, .36) + (X.SK ? ptN(c + a, 1.5, 1) + T('au', ptN(c + a, .85, 1)) : ptL(c + a, .85, 1)) + ptN('M64 40.8Q65 40.2 65.6 41', .8, 1) + T('au', F(k)) + ptN(k, .3, .95); }
  ];
  const PUT = (X, s) => { ptPush(X.lay, s); };
  function draw(stage, X) {
    try {
      if (stage === 'h' && X.hair >= NH) PUT(X, hairDraw(X));
      else if (stage === 'd') {
        const f = X.D >= ND && DRESS[X.D - ND]; if (f) { const a = []; ptPush(a, f(X)); const at = X.mk.long == null ? X.lay.length : X.mk.long; X.lay.splice(at, 0, ...a); if (X.mk.long != null) X.mk.long += a.length; }
        const t = tail(X); if (t) { if (X.mk.long == null) X.mk.long = X.lay.length; PUT(X, t); }
      }
      else if (stage === 'x' && X.X >= NX) { const f = DETS[X.X - NX]; if (f) PUT(X, f(X)); }
      else if (stage === 'w' && X.H >= NW) { const f = HATS[X.H - NW]; if (f) PUT(X, f(X)); }
    } catch (e) { console.warn('portrait pieces two', e); }
  }

  /* ── the face: expression (z), eyes (l), lips (m), lashes, the years in office ── */
  const EYES = ['', '#5a3417', '#8a6a2a', '#3f7a4a', '#3a6fa8', '#6d7a86'], LIPS = ['', '#c0566a', '#b0202e', '#6e2648', '#d8694c'];
  function face(L, X, ink, age) {
    const x = L.z || 0, br = X.brow * .4, o = [], lash = (L.k || 0) & 4, eye = EYES[L.l || 0], lip = LIPS[L.m || 0];
    o.push(ptM([`M57.8 38.9Q60.2 37.5 ${cvF(62.6 + br)} 38.4`, 'M57.4 37.5Q59.6 37.5 62 39.3', `M57.8 38.6Q60 36.9 ${cvF(62.6 + br)} 37.8`, 'M57.8 38.2Q59.4 35.4 62.8 36.4', 'M57.6 39.8Q60 37.6 62.8 37.4'][x], ink, [.8, 1, .8, .85, .8][x], .92));
    const sq = x === 2 ? .35 : x === 1 ? .2 : 0, up = x === 3 ? .5 : 0;
    o.push(`<path d="M59.1 41.5Q60.5 ${cvF(40.4 + sq - up)} 61.9 41.2Q60.6 ${cvF(42.3 - sq)} 59.1 41.5Z" fill="#f7f0e6" fill-opacity=".95"/>`, eye ? `<path d="${ptC(61, 41.35, .78)}" fill="${eye}"/><path d="${ptC(61.1, 41.35, .34)}" fill="#140c08"/>` : `<path d="${ptC(61, 41.35, .52)}" fill="${ink}"/>`);
    o.push(ptM(`M58.9 41.5Q60.5 ${cvF(40.2 + sq - up)} 62 41.1`, ink, lash ? .95 : .62, .95), ptM(x === 2 ? 'M59 42.7Q60.5 42 61.8 42' : 'M59.3 42Q60.5 42.6 61.7 41.8', ink, .35, .55));
    if (lash) o.push(ptM('M61.8 41.1L63 40.2M61 40.5L61.8 39.4M59 41.4L58 40.8', ink, .42, .95));
    if (lip) o.push(`<path d="M61.2 51.4C62.4 49.8 63.6 49.2 64.8 49.7C64.9 50.4 64.4 50.9 63.9 51C64.6 51.6 64.8 52.2 64.4 52.7C63.2 53.2 62 52.6 61.2 51.4Z" fill="${lip}"/>`);
    o.push(ptM('M63.1 46.3Q63.8 47.3 64.9 46.7', ink, .45, .75), ptM(['M61.3 51.5Q62.6 51.7 63.9 51.1', 'M60.9 52.5Q62.2 51.3 63.9 51.2', 'M60.2 50Q61.4 51.9 63.9 51.1', 'M61.6 51.2Q62.8 51.3 63.9 51.1', 'M61 52.2Q62.6 52 63.9 51.2'][x], ink, [.55, .65, .62, .55, .55][x], .9));
    if (x === 1) o.push(ptM('M62.9 37.6L63.2 39.4', ink, .45, .7));
    if (x === 2) o.push(ptM('M59.2 48.4Q58.2 50.2 59.4 52.4M57.6 45.6Q59.4 44.8 61.4 45.4', ink, .4, .5));
    if (x === 3) o.push(ptM('M58.8 34.2Q60.8 33 62.8 33.6', ink, .35, .5));
    return o.join('') + G.ptAgeLines(age, ink);
  }

  /* ── head shapes (p): the head's own points moved, the shoulders left where they are ── */
  const SHAPES = [null, { x: .92, y: 1.02 }, { x: 1.1, y: .985 }, { x: 1.07, y: .945, j: -.9 }, { x: .965, y: 1.07 }, { x: 1.03, y: 1, j: 2.1 }];
  const warpF = s => { const q = SHAPES[s || 0]; return q ? (x, y) => { let t = Math.max(0, Math.min(1, (70 - y) / 9)); t = t * t * (3 - 2 * t); const j = (q.j || 0) * Math.exp(-(((x - 61) / 7) ** 2) - (((y - 58) / 4.6) ** 2)); return [48.5 + (x - 48.5) * (1 + (q.x - 1) * t) + j, y < 63 ? 63 + (y - 63) * (1 + (q.y - 1) * t) + j * .18 : y]; } : null; };
  const NARG = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, S: 4, T: 2, A: 7, Z: 0 };
  function warpD(d, W) {
    let o = '', x = 0, y = 0, sx = 0, sy = 0, i = 0, c = ''; const K = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [], P = (a, b) => { const p = W(a, b); return ptR2(p[0]) + ' ' + ptR2(p[1]); };
    while (i < K.length) {
      if (/[a-zA-Z]/.test(K[i])) c = K[i++];
      const U = c.toUpperCase(), rel = c !== U, n = NARG[U]; if (n == null) return d; if (U === 'Z') { o += 'Z'; x = sx; y = sy; continue; }
      /* an arc's two flags may be written against the number after them */
      const a = K.slice(i, i + n).map(Number); if (a.length < n || a.some(v => !isFinite(v))) return d; i += n;
      const X = v => rel ? x + v : v, Y = v => rel ? y + v : v;
      if (U === 'M' || U === 'L') { x = X(a[0]); y = Y(a[1]); if (U === 'M') { sx = x; sy = y; } o += U + P(x, y); if (U === 'M') c = rel ? 'l' : 'L'; }
      else if (U === 'H') { x = X(a[0]); o += 'L' + P(x, y); }
      else if (U === 'V') { y = Y(a[0]); o += 'L' + P(x, y); }
      else if (U === 'A') { x = X(a[5]); y = Y(a[6]); o += `A${a[0]} ${a[1]} ${a[2]} ${a[3]} ${a[4]} ` + P(x, y); }
      else { const e = []; for (let k = 0; k < n; k += 2) e.push(P(X(a[k]), Y(a[k + 1]))); x = X(a[n - 2]); y = Y(a[n - 1]); o += U + e.join(' '); }
    }
    return o;
  }

  /* ── the engraver's shading (k, 1): fine lines, clipped to the skin, the coat and the hair ── */
  const hatch = (d, reg, col, sp, w, ang, op, to) => { const id = '§h' + (++uid); let l = ''; for (let y = -60; y < 160; y += sp) l += `M-20 ${cvF(y)}Q50 ${cvF(y + 3.5)} 120 ${cvF(y)}`;
    const gr = to ? `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${to[0]}" y1="50" x2="${to[1]}" y2="50"><stop offset="0" style="stop-color:${col}"/><stop offset="1" style="stop-color:${col};stop-opacity:0"/></linearGradient>` : '';
    return `<defs><clipPath id="${id}a"><path d="${d}"/></clipPath><clipPath id="${id}b"><path d="${reg}"/></clipPath>${gr}</defs><g clip-path="url(#${id}a)"><g clip-path="url(#${id}b)"><path data-w="" d="${l}" transform="rotate(${ang} 50 50)" fill="none" stroke="${to ? `url(#${id}g)` : col}" stroke-width="${w}" stroke-opacity="${op}"/></g></g>`; };

  /* ── the hair's colour (a): [the hair, the lines on it], going grey with the years ── */
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const hairCol = (a, age) => { const H = G.PT_HAIRC[a || 0]; if (!H || !H[1]) return null; const t = [0, .3, .68, 1][age || 0]; return t ? [mix(H[1], '#b4b7b9', t), mix(H[2], '#f4f5f5', t)] : [H[1], H[2]]; };

  /* ── medals (v): ribbon, stripe and the emblem on the disc, for those really won (PT_MED) ── */
  const MED = [['rd', 'yl', (x, y) => ptN(El(x - .7, y, .8) + El(x + .7, y, .8), .3)], ['bl', 'wh', (x, y) => ptN(`M${cvF(x - 1)} ${cvF(y - 1)}l2 2M${cvF(x + 1)} ${cvF(y - 1)}l-2 2`, .45)],
    ['gn', 'yl', (x, y) => ptN(`M${cvF(x - 1.1)} ${cvF(y + .9)}h2.2M${cvF(x - .8)} ${cvF(y + .8)}v-1.4M${cvF(x)} ${cvF(y + .8)}v-1.4M${cvF(x + .8)} ${cvF(y + .8)}v-1.4M${cvF(x - 1.2)} ${cvF(y - .6)}l1.2-.8l1.2 .8`, .3)], ['vi', 'wh', (x, y) => ptK(star(x, y, 1.4, .6, 5))], ['sk', 'wh', (x, y) => ptK(ptLeaf(x - 1.2, y + .6, -40, 2.6, .7))]];
  function medals(v) {
    const a = MED.filter((m, i) => v & 1 << i), n = a.length, x0 = 40.4 - (n - 3) * 1.2; if (!n) return '';
    return ptL(`M${cvF(x0 - 2.2)} 77.6L${cvF(x0 - 2.5 + n * 4.7)} ${cvF(77.6 - n * .55)}`, 1.5, 1) + a.map(([r, s, f], i) => { const x = x0 + i * 4.7, y = 77.4 - i * .55, q = `M${cvF(x - 1.7)} ${cvF(y)}h3.4v5h-3.4Z`; return T(r, ptK(q)) + T(s, F(`M${cvF(x - .55)} ${cvF(y)}h1.1v5h-1.1Z`)) + ptL(q, .35, .8) + T('au', F(ptC(x, y + 6.8, 2.15))) + ptN(ptC(x, y + 6.8, 2.15), .4) + f(x, y + 6.8); }).join('');
  }

  /* ── the medallion in layers ── */
  const OLD = ['s', 'h', 'n', 'c', 'b', 'f', 'g', 'e', 'w', 'd'], METW = new Set([1, 2, 24]), METX = new Set([5, 6, 9, 27]), SHADE_D = new Set([4, 5, 13, 28, 34]), BUST = new Map();
  /* o: ptMedHTML's own; o.age the years in office (0-3); o.sm a small medallion (no shading). Placeholders (§) become ids of this medallion's own */
  function bust(o) {
    const L = o.look || {}, sm = !!o.sm, key = JSON.stringify([o.seed, L, o.old ? 1 : 0, o.age | 0, sm]); let r = BUST.get(key);
    if (!r) { r = layers(o, L, sm); if (BUST.size > 900) BUST.clear(); BUST.set(key, r); }
    return Object.assign({}, r, { body: r.body.replace(/§/g, 'pl' + seq() + '-') });
  }
  function layers(o, L, sm) {
    const P = {}; for (const k of OLD) if (L[k] != null) P[k] = L[k];
    const b = ptBust(o.seed, P, !!o.old), m = b.mk, l = b.list, X = b.cx, SK = X.SK, seg = (a, z) => l.slice(m[a], z ? m[z] : undefined).join(''), base = l.slice(0, m.ear), age = L.k & 2 ? 0 : o.age | 0;
    const ink = i => i && G.PT_INK2[i] ? ` style="color:${G.PT_INK2[i][2]}"` : '', coat = ink(L.t), two = !!L.t;
    let skin = '', cl = '', hr = '';
    if (SK) { skin = base[1] + face(L, X, SK[1], age) + base[8] + base[9]; cl = base[10] || ''; hr = base[11] || ''; }
    else { hr = base.slice(1).join(''); if (two && X.D !== 14) cl = `<path class="c cl" d="${PT_COAT}"/>`; if (L.a && !hr) hr = `<path class="c hr" d="${b.h}"/>`;
      /* cropped hair (4, and 8 under the topknot) is drawn as the back of the head alone in silver; in a colour of its own it covers the crown too */
      if (L.a && X.crown && b.h && (X.hair === 4 || X.hair === 8)) hr = hr.replace(b.h, cvSmooth([[38.8, 61], [35.6 + X.bk, 55], [33.4 + X.bk, 45], ...X.crown, [60, 31.2], [57.4, 33.6], [55.4, 37.6], [54.6, 43.4], [52.8, 42.4], [50.2, 40.2], [47.2, 40.4], [45.6, 43.6], [45.2, 49], [43.4, 54.8], [40.8, 59.8]])); }
    if (L.k & 1 && !sm) { const D = (s, re) => { const q = s.match(re); return q ? q[1] : ''; }, sk = SK && D(base[1], /class="s" d="([^"]*)"/), hp = D(hr, /class="(?:c hr|g|k)" d="([^"]*)"/), cp = D(cl, / d="([^"]*)"/);
      if (sk) skin += hatch(sk, 'M36 41L45.4 41Q45 53 57.2 60.4L62 61.6L62 90L30 90Z', SK[1], 1.15, .42, -24, .7) + hatch(sk, 'M36 57Q48 63 57 61L58 69L56 90L26 90Z', SK[1], 1.15, .4, 38, .6) + hatch(sk, 'M56.4 44.6Q58 50 61 49.4L59.6 55Q55 52 56.4 44.6Z', SK[1], 1.05, .32, -30, .6);
      if (cp && !SHADE_D.has(X.D)) cl += hatch(cp, 'M0 60L60 60L60 101L0 101Z', 'var(--sheet)', 1.5, .36, 20, .6, [26, 56]);
      if (hp) hr += hatch(hp, 'M20 18L42 18Q36.6 48 45 82L18 82Z', 'var(--hl,var(--sheet))', 1.25, .32, -58, .45); }
    const W = warpF(L.p), H = s => W && s ? s.replace(/ d="([^"]*)"/g, (q, d) => ' d="' + warpD(d, W) + '"') : s, g = (c, s, st) => s ? `<g class="${c}"${st || ''}>${s}</g>` : '';
    const hc = hairCol(L.a, age), hs = hc ? ` style="color:${hc[0]};--hl:${hc[1]}"` : '';
    /* a detail by itself: the same bust with that detail and no hat, and what it added */
    const det = v => { if (!v) return ''; const q = ptBust(o.seed, Object.assign({}, P, { x: v, w: 0 }), !!o.old), s = q.list.slice(q.mk.det, q.mk.hat).concat(q.list.slice(q.mk.end)).join(''); return g('gx', G.PT_CHEST.has(v) ? s : H(s), METX.has(v) && two ? ' style="color:var(--pt-goldk)"' : ''); };
    const noEar = G.ptCovers(L.w), x = L.x && !(noEar && G.PT_EAR.has(L.x)) ? L.x : 0, D = [x, noEar ? 0 : L.j, L.v ? 0 : L.q], chest = D.filter(v => G.PT_CHEST.has(v)), rest = D.filter(v => v && !G.PT_CHEST.has(v));
    const body = g('gb', H(base[0]), SK ? coat : '') + H(skin) + g('gd', cl, coat) + g('gh', H(hr), hs) + H(seg('ear', 'hair')) + g('gh', H(seg('hair', 'beard')), hs) + g('gh', H(seg('beard', 'dress')), hs) + g('gd', seg('dress', 'long'), coat) + g('gh', H(seg('long', 'det')), hs)
      + chest.map(det).join('') + (o.fl && D.includes(13) ? G.ptPinFlag(o.fl, b.f) : '') + (L.v ? g('gx', medals(L.v)) : '') + rest.map(det).join('') + g('gw' + (L.u ? ' hc' : ''), H(seg('hat', 'end') + l.slice(m.end).join('')), L.u ? ink(L.u) : METW.has(X.H) && two ? ' style="color:var(--pt-goldk)"' : '');
    return { body, f: b.f, s: b.s, tc: L.s > 0 && L.s !== 19 || L.a > 0 || two || L.u > 0 };
  }

  /* ── what is behind the sitter (y), in the medallion's own box ── */
  const BURST = (() => { let d = ''; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18, b = a + .085; d += `M50 54L${cvF(50 + 60 * Math.cos(a))} ${cvF(54 + 60 * Math.sin(a))}L${cvF(50 + 60 * Math.cos(b))} ${cvF(54 + 60 * Math.sin(b))}Z`; } return d; })();
  function bg(k, flag) {
    const c = (d, o) => `<path d="${d}" fill="currentColor" fill-opacity="${o}"/>`, l = (d, o, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-opacity="${o}" stroke-width="${w || .6}"/>`, disc = ptC(50, 50, 36.4);
    if (k === 1) return c(disc, .15);
    if (k === 2) return c(BURST, .3);
    if (k === 3) return c('M12 90V62h5v-6h5v6h3V48l2.4-5 2.4 5v12h4V90Z', .3) + c('M64 90V58h3v-6c0-5 3.4-8.4 7-9.2V39h1v3.8c3.6.8 7 4.2 7 9.2v6h6v32Z', .3) + l('M67 58h16M69 58v14M73 58v14M77 58v14M81 58v14M18 66v2M22 66v2M18 72v2M22 72v2M28 54v2M28 60v2', .5, .8) + l('M16 30h20M20 34h10M66 26h16M62 30h14', .28, .7);
    if (k === 4) { let s = ''; try { s = flag ? flagSVG(flag, '') : ''; } catch (e) {} return s ? `<image x="7" y="24.2" width="86" height="51.6" transform="translate(50 50) scale(1.42) translate(-50 -50)" preserveAspectRatio="xMidYMid slice" opacity=".6" href="data:image/svg+xml,${encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}"/>` : c(disc, .15); }
    if (k === 5) return c('M10 74L26 44L34 56L42 46L60 78L72 42L92 74V92H10Z', .24) + c('M26 44L31 51.6L27.4 50.4L24.4 53.6L21.4 52.6ZM72 42L79 53.2L74.4 51L71 55L67 57Z', .35) + l('M14 80H88M12 76H40M60 77H90', .3, .6) + c('M70 30a5.4 5.4 0 1 0 .01 0Z', .22);
    if (k === 6) return c('M10 66H90V92H10Z', .2) + l('M14 70q3-2 6 0t6 0t6 0M66 71q3-2 6 0t6 0t6 0M12 76q3-2 6 0t6 0t6 0M64 78q3-2 6 0t6 0t6 0', .5, .7) + c('M66 62H86L83 66.4H68ZM75 40V60H65C66 52 69.4 45 75 40ZM76.6 44C81 49 84 54.6 84.6 60H76.6Z', .36) + c('M22 66V40h5V66ZM20.6 40h7.8L27 35h-5Z', .3) + l('M29 37L46 32M29 39L46 42', .25, 1);
    if (k === 7) { const R = rng(hash('stars')); let d = ''; for (let i = 0; i < 34; i++) { const a = R() * 6.283, r = 10 + R() * 25, x = 50 + r * Math.cos(a), y = 48 + r * Math.sin(a); d += i % 5 ? ptC(x, y, .35 + R() * .3) : star(x, y, 1.7, .6, 5); } return c(disc, .34) + `<path d="${d}" fill="var(--sheet)"/><path d="M74 27a6 6 0 1 0 4.6 8.4A5 5 0 0 1 74 27Z" fill="var(--sheet)"/>`; }
    return '';
  }

  /* ── the Inscription ring (21): the nation's name above, the year the sitter took office below ── */
  function ring21(name, year) {
    const id = 'pi' + seq(), t = (String(name || '').replace(/\s+/g, ' ').trim().toUpperCase() || 'EDICTUM').slice(0, 40), n = Array.from(t).length, fs = n > 30 ? 4.6 : n > 22 ? 5.4 : n > 16 ? 6.3 : 7.2, len = n * fs * .74, fit = len > 118 ? ' textLength="118" lengthAdjust="spacingAndGlyphs"' : '', e = G.esc;
    return `<svg class="pt-in" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><path id="${id}a" d="M8.9 50A41.1 41.1 0 0 1 91.1 50"/><path id="${id}b" d="M4.4 50A45.6 45.6 0 0 0 95.6 50"/></defs><g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="48.7" stroke-width="1.4"/><circle cx="50" cy="50" r="47" stroke-width=".5"/><circle cx="50" cy="50" r="38" stroke-width=".5"/><circle cx="50" cy="50" r="36.4" stroke-width="1.2"/></g><g fill="currentColor" font-family="Inter,system-ui,sans-serif" font-weight="700" text-anchor="middle"><text font-size="${fs}" letter-spacing="${fit ? 0 : .5}"><textPath href="#${id}a" startOffset="50%"${fit}>${e(t)}</textPath></text>${year ? `<text font-size="6.6" letter-spacing=".5"><textPath href="#${id}b" startOffset="50%">${e(String(year))}</textPath></text>` : ''}<path d="${star(7.6, 55, 1.7, .7, 5) + star(92.4, 55, 1.7, .7, 5)}"/></g></svg>`;
  }

  /* ── the seven rings a nation earns (22 to 28), as mask images like ptmore's: what is black takes the ink. On the band
     (radius 39.6 to 47.3) a point is q(a, u, v): a the place on the circle, u along it, v outwards from the middle ── */
  function rings() {
    const C = (r, w, x) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#000" stroke-width="${w}"${x || ''}/>`, TAU = 6.28319, UP = -TAU / 4;
    const q = (a, u, v) => { const c = Math.cos(a), s = Math.sin(a), r = 43.4 + v; return cvF(50 + r * c - u * s) + ' ' + cvF(50 + r * s + u * c); };
    const P = (a, p, z) => 'M' + p.map(([u, v]) => q(a, u, v)).join('L') + (z ? 'Z' : ''), dot = (a, u, v, r) => { const [x, y] = q(a, u, v).split(' ').map(Number); return ptC(x, y, r); };
    const S = (d, w) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`, B = d => `<path d="${d}" fill="#000" fill-rule="evenodd"/>`, each = (n, f) => { let d = ''; for (let i = 0; i < n; i++) d += f(UP + i / n * TAU, i); return d; };
    const arc = (a, b, r) => `M${cvF(50 + r * Math.cos(a))} ${cvF(50 + r * Math.sin(a))}A${r} ${r} 0 ${b - a > TAU / 2 ? 1 : 0} 1 ${cvF(50 + r * Math.cos(b))} ${cvF(50 + r * Math.sin(b))}`;
    const rim = C(48.7, 1.3) + C(47.3, .45), inner = C(39.6, .45) + C(38.2, 1.1) + C(36.4, 1.2), R = {};
    /* anchors, with a length of rope between each two */
    const N1 = 10, st = TAU / N1;
    R[22] = rim + S(each(N1, a => dot(a, 0, 2.35, .75) + P(a, [[0, 1.5], [0, -2.9]]) + P(a, [[-1.5, .8], [1.5, .8]]) + P(a, [[-2.6, -.6], [-2.3, -1.7], [-1.3, -2.6], [0, -2.9], [1.3, -2.6], [2.3, -1.7], [2.6, -.6]])), .85)
      + B(each(N1, a => P(a, [[-3.4, -1.2], [-2.7, .5], [-1.8, -1.1]], 1) + P(a, [[3.4, -1.2], [2.7, .5], [1.8, -1.1]], 1))) + S(each(N1, a => { let d = ''; for (let k = 0; k < 5; k++) { const b = a + st / 2 + (k - 2) * .052; d += P(b, [[-.75, -1], [.75, 1]]); } return d; }), .8) + inner;
    /* a range of mountains: a high peak and a low one, each with snow on it */
    R[23] = rim + B(each(11, a => P(a, [[-4.9, -3.4], [-1.8, .9], [-1, 0], [-.3, .9], [.4, -.1], [1.3, .9], [4.6, -3.4]], 1) + P(a + TAU / 22, [[-3.4, -3.4], [-1.1, -.6], [-.4, -1.3], [.2, -.6], [1, -.8], [3.2, -3.4]], 1)))
      + S(each(11, a => P(a, [[-4.9, -3.4], [0, 3.4], [4.6, -3.4]]) + P(a + TAU / 22, [[-3.4, -3.4], [0, .8], [3.2, -3.4]])), .6) + C(40, 1) + C(38.2, 1.1) + C(36.4, 1.2);
    /* EDICTUM in Morse code, twice round, a star between the two */
    const code = ['.', '-..', '..', '-.-.', '-', '..-', '--'], un = TAU / 2 / 64, star5 = a => { const p = []; for (let k = 0; k < 10; k++) { const b = k / 10 * TAU, z = k % 2 ? 1 : 2.4; p.push([z * Math.sin(b), z * Math.cos(b)]); } return P(a, p, 1); }; let dt = '', ds = '';
    for (const h of [UP, UP + TAU / 2]) { let t = 3.5; for (const l of code) { for (const c of l) { if (c === '.') { dt += dot(h + (t + .5) * un, 0, 0, 1.15); t += 2; } else { ds += arc(h + (t + .5) * un, h + (t + 2.5) * un, 43.4); t += 4; } } t += 2; } dt += star5(h); }
    R[24] = rim + C(46.4, .4) + B(dt) + S(ds, 2.2) + C(40.4, .4) + inner;
    /* a colonnade: fluted columns between the step and the beam */
    R[25] = C(48.7, 1.3) + C(47.1, 1) + B(each(26, a => P(a, [[-1.35, -2.7], [-1.1, 2.1], [-.45, 2.1], [-.55, -2.7]], 1) + P(a, [[-.2, -2.7], [-.16, 2.1], [.16, 2.1], [.2, -2.7]], 1) + P(a, [[1.35, -2.7], [1.1, 2.1], [.45, 2.1], [.55, -2.7]], 1) + P(a, [[-1.2, 2.3], [-2, 3.1], [2, 3.1], [1.2, 2.3]], 1) + P(a, [[-1.9, -3.4], [-1.6, -2.8], [1.6, -2.8], [1.9, -3.4]], 1))) + C(39.4, 1.2) + C(38, .4) + C(36.4, 1.2);
    /* the phases of the Moon: full at the top, new at the foot, waning on the right and waxing on the left */
    const moon = i => { const a = UP + i / 16 * TAU, r = 2.95, k = Math.cos(i / 16 * TAU), l = i < 8 ? 1 : -1, x = 50 + 43.4 * Math.cos(a), y = 50 + 43.4 * Math.sin(a), h = (rx, sw) => `A${cvF(Math.abs(rx))} ${r} 0 0 ${sw} `, top = cvF(x) + ' ' + cvF(y - r), foot = cvF(x) + ' ' + cvF(y + r);
      if (!i) return S(ptC(x, y, r) + ptC(x - 1, y - .7, .75) + ptC(x + .9, y + .7, .95) + ptC(x + .8, y - 1.5, .4), .5); if (i === 8) return B(ptC(x, y, r));
      return S(ptC(x, y, r), .5) + B(`M${top}${h(r, l > 0 ? 1 : 0)}${foot}${h(Math.max(.01, Math.abs(k) * r), (k > 0) === (l > 0) ? 0 : 1)}${top}Z`); };
    let mn = ''; for (let i = 0; i < 16; i++) mn += moon(i); R[26] = rim + mn + B(each(16, a => dot(a + TAU / 32, 0, 0, .55))) + inner;
    /* a runway: the dashed line down the middle, the bars of the threshold at the top and the foot, lights along both sides */
    const g = .2; let rw = '', kb = ''; for (const h of [UP, UP + TAU / 2]) { const a = h + g, b = h + TAU / 2 - g; rw += `<path d="${arc(a, b, 45.3)}${arc(a, b, 41.5)}" fill="none" stroke="#000" stroke-width="2.3"/>`; const n = 11, w = (b - a) / (n * 2 - 1); for (let i = 0; i < n; i++) kb += arc(a + i * 2 * w, a + (i * 2 + 1) * w, 43.4);
      for (const v of [41.1, 42.6, 44.1, 45.6]) rw += `<path d="${arc(h - g + .035, h - .035, v)}${arc(h + .035, h + g - .035, v)}" fill="none" stroke="#000" stroke-width=".85"/>`; }
    R[27] = C(48.9, 1) + rw + `<path d="${kb}" fill="none" stroke="#000" stroke-width="1.7"/>` + B(each(48, a => dot(a, 0, 4.05, .42) + dot(a, 0, -3.95, .38))) + C(38, .9) + C(36.4, 1.2);
    /* a flight path: an aeroplane at the top, three towns, and the dashed line of the route from one to the next */
    const plane = a => P(a, [[5.2, 0], [4.7, .55], [3, .75], [1.3, .78], [-1.3, 4], [-2.3, 4], [-1, .8], [-3.4, .62], [-4.4, 1.9], [-5.1, 1.9], [-4.6, 0], [-5.1, -1.9], [-4.4, -1.9], [-3.4, -.62], [-1, -.8], [-2.3, -4], [-1.3, -4], [1.3, -.78], [3, -.75], [4.7, -.55]], 1);
    let fp = ''; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const f = u => { const a = UP + (i + u) * TAU / 4; return q(a, 0, (i % 2 ? -1 : 1) * 2.1 * Math.sin(u * TAU / 2)); }, z = i === 0 ? .1 : i === 3 ? 0 : 0, u0 = .1 + j * .092, u1 = u0 + .052; if (i === 0 && j === 0 || i === 3 && j === 8) continue; fp += 'M' + f(u0) + 'L' + f((u0 + u1) / 2) + 'L' + f(u1); }
    R[28] = rim + B(plane(UP)) + S(fp, .95) + S(each(4, (a, i) => i ? dot(a, 0, 0, 2.1) : ''), .7) + B(each(4, (a, i) => i ? dot(a, 0, 0, .95) : '')) + inner;
    return R;
  }
  function masks() {
    if (typeof document === 'undefined' || !document.head || document.getElementById('pt-masks-2')) return;
    const R = rings(), mk = (sel, u) => `${sel}{-webkit-mask:${u} center/100% 100% no-repeat;mask:${u} center/100% 100% no-repeat}`;
    const url = svg => `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + svg + '</svg>')}")`;
    document.head.insertAdjacentHTML('beforeend', `<style id="pt-masks-2">${Object.keys(R).map(k => mk('.cv-med.cv-rg' + k + '::after', url(R[k]))).join('')}</style>`);
  }

  return { hair, draw, bust, bg, ring21, rings, masks, star, HATS: HATS.length, DRESS: DRESS.length, DETS: DETS.length, EYES, LIPS };
};

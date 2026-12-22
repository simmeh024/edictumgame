/* ───────── The Saga Pack's large pictures (23 December 2026; a lazy page; docs/shop.md › The Saga Pack) ─────────
   The fjord at dawn with its longships (the Shop's scene, the nation card and the postage stamp), the raven pressed in
   amber wax, the stave church beside a capital and the World Tree under its dome on the Moon. All of it is SVG made here
   from numbers with the pack's own drawing kit (SGK, in 2026-12-23-saga-pack.js, which asks for this page when one of them is
   about to show), with nothing a player writes in it. Each picture becomes an image of its own (pkUrl, pkImg), so the ids
   inside one never meet another's. scene, dome, pin, card, wax and post return the SVG text, '' for one there is none of. */
(window.EdictumLazy || (window.EdictumLazy = {})).sagaart = function (G) {
  'use strict';
  const {SGK} = G;
  const { q, q1, rnd, P, L, C, S, braid, RU, RENOWN, blade, raven, ravenAt, dragon } = SGK, at = SGK.G;
  let seq = 0;
  const uid = p => p + (++seq), R = (x, y, w, h, f, a) => `<rect x="${q1(x)}" y="${q1(y)}" width="${q1(w)}" height="${q1(h)}" fill="${f}"${a ? ' ' + a : ''}/>`;
  const st = a => a.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lg = (id, a, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 || 0}" y2="${y2 == null ? 1 : y2}">${st(a)}</linearGradient>`;
  const rg = (id, a, cx, cy, r) => `<radialGradient id="${id}" cx="${cx == null ? .5 : cx}" cy="${cy == null ? .5 : cy}" r="${r == null ? .5 : r}">${st(a)}</radialGradient>`;
  const pic = (vb, w, h, b, x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}"${x ? ' ' + x : ''}>${b}</svg>`;
  /* one rune, its middle at x, y, turned a degrees, h high */
  const rune = (k, x, y, a, h, col, w) => `<path d="${RU[k]}" transform="translate(${q(x)} ${q(y)}) rotate(${q(a)}) scale(${q(h / 16)}) translate(-5 -8)" fill="none" stroke="${col}" stroke-width="${q(w * 16 / h)}" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* ── the longship, its bow to the right, the waterline at y 0: about 250 long, 160 high ── */
  const HULL = 'M-122,-66C-118,-36 -104,-14 -70,-2C-40,8 40,8 70,-2C104,-14 118,-36 122,-66L113,-64C105,-42 92,-27 62,-20C24,-13 -24,-13 -62,-20C-92,-27 -105,-42 -113,-64Z';
  const SAIL = 'M-60,-136C-30,-141 30,-141 60,-136C70,-106 72,-74 62,-44C30,-33 -30,-33 -62,-44C-52,-74 -52,-106 -60,-136Z';
  const PAINT = [['#d9a13a', '#1d3a4a'], ['#efe6d3', '#a3322a'], ['#1d4a52', '#efe6d3']];
  function ship(o) {
    const { s1 = '#b23a2a', s2 = '#f0e4c8', bird = true } = o || {}, dk = '#1a110b', lit = '#c98f52', hull = '#5b3a21', id = uid('sh');
    let stripe = '', shl = '', pl = '';
    for (let i = 0; i < 9; i += 2) { const a = -60 + i * 13.33, b = a + 13.33; stripe += `M${q1(a)},-142C${q1(a * 1.12 + 6)},-110 ${q1(a * 1.12 + 5)},-74 ${q1(a * 1.03)},-30H${q1(b * 1.03)}C${q1(b * 1.12 + 5)},-74 ${q1(b * 1.12 + 6)},-110 ${q1(b)},-142Z`; }
    for (let i = 0; i < 13; i++) {
      const u = (i - 6) / 6, x = q1(u * 78), y = q1(-21.5 - 13 * Math.pow(Math.abs(u), 2.6)), [a, b] = PAINT[i % 3];
      shl += C(x, y, 8.2, dk) + C(x, y, 7.3, a) + P(`M${x},${y}V${q1(y - 7.3)}A7.3,7.3 0 0 1 ${q1(x + 7.3)},${y}ZM${x},${y}V${q1(y + 7.3)}A7.3,7.3 0 0 1 ${q1(x - 7.3)},${y}Z`, b) + C(x, y, 2.3, '#c4ccd0', `stroke="${dk}" stroke-width=".7"`) + S(`M${q1(x - 5)},${q1(y - 3.6)}A6.2,6.2 0 0 1 ${q1(x - 1)},${q1(y - 6)}`, '#fff', .9, 'opacity=".55"');
    }
    for (const [k, op] of [[.75, .75], [.5, .65], [.25, .6]]) { const e = 119 - k * 6, y = q1(-60 + (1 - k) * 8), a = q1(-34 * k - 12), b = q1(-17 * k - 5), c = q1(-20 * k + 1), d = q1(-13 * k + 6); pl += S(`M${-e},${y}C-112,${a} -98,${b} -66,${c}C-26,${d} 26,${d} 66,${c}C98,${b} 112,${a} ${e},${y}`, dk, .9, `opacity="${op}"`); }
    const oars = 'M-66,-14L-100,13M-38,-10L-70,16M-10,-8L-40,18M18,-8L-10,18M46,-11L20,16', curl = 'M-108,-104C-101,-103 -101,-94 -107,-93C-111,-93 -112,-98 -108,-98.5';
    return `<defs><clipPath id="${id}s"><path d="${SAIL}"/></clipPath>${lg(id + 'g', [[0, '#000', .3], [.22, '#fff', .06], [.55, '#fff', .24], [.8, '#000', .02], [1, '#000', .38]], 1, 0) + lg(id + 'v', [[0, '#000', .22], [.2, '#000', 0], [.78, '#000', 0], [1, '#000', .3]]) + lg(id + 'h', [[0, lit], [.35, hull], [1, dk]])}</defs>`
      + S('M0,-152L-112,-62M0,-152L112,-62M-62,-46L-78,-24M62,-46L78,-24', dk, .8, 'opacity=".75"') + S('M0,-14V-160', '#3b2412', 4) + S('M-.8,-16V-158', lit, 1)
      + `<g clip-path="url(#${id}s)">${R(-80, -150, 160, 130, s2) + P(stripe, s1) + S('M-80,-118Q0,-108 80,-118M-80,-92Q0,-80 80,-92M-80,-66Q0,-54 80,-66', dk, .7, 'opacity=".28"') + (bird ? ravenAt(6, -88, .56, dk, s2, true, true) : '') + R(-80, -150, 160, 130, `url(#${id}g)`) + R(-80, -150, 160, 130, `url(#${id}v)`)}</g>` + L(SAIL, dk, 1.6, 'stroke-linejoin="round"')
      + S('M-67,-137Q0,-145 67,-137', '#3b2412', 4) + S('M-66,-138Q0,-146 66,-138', lit, 1) + P('M1,-159C12,-164 20,-155 34,-160C28,-154 28,-151 32,-147C20,-150 12,-145 1,-150Z', s1, `stroke="${dk}" stroke-width=".8"`) + C(0, -161, 2.2, '#e0a53c', `stroke="${dk}" stroke-width=".7"`)
      + at('translate(117 -62) rotate(6) scale(.6) translate(-11 -62)', dragon(lit, dk, '#f3d9a0', 1.7)) + P(blade([[-117, -60], [-128, -80], [-124, -104], [-108, -104]], 9, .4, 18), lit, `stroke="${dk}" stroke-width="1"`) + S(curl, dk, 4.2) + S(curl, lit, 2.4)
      + P(HULL, `url(#${id}h)`, `stroke="${dk}" stroke-width="1.6" stroke-linejoin="round"`) + pl + S('M-113,-64C-105,-42 -92,-27 -62,-20C-24,-13 24,-13 62,-20C92,-27 105,-42 113,-64', '#f0c684', 1.6) + S(oars, dk, 3) + S(oars, lit, 1.5) + shl;
  }
  /* a ship far off, as one dark shape */
  const farShip = c => P(HULL, c) + P(SAIL, c) + S('M0,-10V-156', c, 3.4) + S('M-66,-137Q0,-144 66,-137', c, 3) + at('translate(116 -62) rotate(8) scale(.5) translate(-11 -62)', P('M1,64C-3,42 3,23 18,13C27,7 38,7 47,11.5C53,14 58,12 60.5,7.5C68,10 63,18.5 54,20C50,20.6 46,20.4 42.5,21.5L58,25.5C57,31 51,33.5 44,31.5C37,29.5 30,31 27,37C22.5,46 21.5,55 22,64Z', c)) + S('M-118,-64C-126,-80 -124,-98 -112,-102C-104,-104 -100,-96 -105,-92', c, 6);
  /* a ship on the water at x, y, s times its size, with its reflection and its wake: drawn once, used twice */
  const wake = (x, y, s) => { const p = (a, b) => `${q1(x + a * s)},${q1(y + b * s)}`; return L(`M${p(-150, 5)}C${p(-90, 13)} ${p(60, 15)} ${p(104, 1)}C${p(116, 6)} ${p(130, 9)} ${p(146, 9)}M${p(-190, 14)}C${p(-120, 24)} ${p(40, 26)} ${p(120, 15)}M${p(-230, 9)}h${q1(50 * s)}`, '#ffe9cf', q(2.4 * s), 'opacity=".7" stroke-linecap="round"'); };
  const sail = (x, y, s, o, dim) => { const id = uid('v'); return at(`translate(${x} ${q1(y + 6 * s)}) scale(${s} ${q(-s * .62)})`, `<use href="#${id}"/>`, `opacity="${dim}"`) + at(`translate(${x} ${y}) scale(${s})`, `<g id="${id}">${ship(o)}</g>`) + wake(x, y + 3 * s, s); };

  /* ── the fjord: a ridge of rock, its lit and its dark faces and its snow; clouds, stars, the water; a village on its
     headland where it is asked for ── */
  function ridge(seed, x0, x1, y, amp, n) { const F = rnd(seed); let p = [[x0, y - amp * (.2 + F() * .5)], [x1, y - amp * (.2 + F() * .5)]], a = amp; for (let k = 0; k < (n || 6); k++) { const o = []; for (let i = 0; i < p.length - 1; i++) o.push(p[i], [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2 + (F() - .55) * a]); o.push(p[p.length - 1]); p = o; a *= .555; } return p; }
  const pts = a => a.map(v => q1(v[0]) + ',' + q1(v[1])).join('L'), poly = (p, base) => `M${q1(p[0][0])},${q1(base)}L${pts(p)}L${q1(p[p.length - 1][0])},${q1(base)}Z`;
  function faces(p, base, seed, sun) {
    const F = rnd(seed), N = p.length; let lit = '', dark = '', snow = '';
    for (let i = 2; i < N - 2; i++) {
      if (!(p[i][1] <= p[i - 1][1] && p[i][1] <= p[i + 1][1] && p[i][1] <= p[i - 2][1] && p[i][1] <= p[i + 2][1])) continue;
      const [x, y] = p[i], h = base - y, mid = []; let l = i, r = i, gx = x; while (l > 0 && p[l - 1][1] >= p[l][1] - .5) l--; while (r < N - 1 && p[r + 1][1] >= p[r][1] - .5) r++;
      for (let k = 1; k <= 6; k++) { gx += (F() - .5) * h * .14 + (x < sun ? -.02 : .02) * h; mid.push([gx, y + h * k / 6 * (.75 + .2 * F())]); }
      const e = mid[5], a = `M${pts(p.slice(l, i + 1))}L${pts(mid)}L${q1((p[l][0] + e[0]) / 2)},${q1(e[1] - h * .1)}Z`, b = `M${pts(p.slice(i, r + 1))}L${q1((p[r][0] + e[0]) / 2)},${q1(e[1] - h * .12)}L${pts(mid.slice().reverse())}Z`;
      if (x < sun) { lit += b; dark += a; } else { lit += a; dark += b; }
      if (h > 60) { const d = h * (.16 + F() * .1), c = [-3, -2, -1, 0, 1, 2, 3].map(k => p[Math.max(0, Math.min(N - 1, i + k))]), s = c[0], t = c[6]; let z = ''; for (let k = 7; k >= 1; k--) { const u = k / 8; z += `L${q1(s[0] + (t[0] - s[0]) * u)},${q1(Math.max(y, s[1] + (t[1] - s[1]) * u) + d * (k % 2 ? .35 : .95) * (.7 + F() * .5))}`; } snow += `M${pts(c)}${z}Z`; }
    }
    return [lit, dark, snow];
  }
  const rocks = (p, base, seed, sun, c) => { const [a, b, s] = faces(p, base, seed, sun); return P(poly(p, base), c[0]) + P(a, c[1], `opacity="${c[2]}"`) + P(b, c[3], `opacity="${c[4]}"`) + P(s, c[5], 'opacity=".8"'); };
  const pines = (seed, x0, x1, yf, n, s0, s1) => { const F = rnd(seed); let o = ''; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * F(), s = s0 + (s1 - s0) * F(), y = yf(x); const m = (a, b) => `${q1(x + a * s)},${q1(y + b * s * 1.15)}`; o += 'M' + [[0, 0], [-2, 0], [-2, -6], [-11, -6], [-5, -15], [-9, -15], [-3, -24], [-7, -24], [0, -39], [7, -24], [3, -24], [9, -15], [5, -15], [11, -6], [2, -6], [2, 0]].map(v => m(v[0], v[1])).join('L') + 'Z'; } return P(o, '#0f1c22'); };
  /* the long hall under turf, the stave church, the headland they stand on, and the jetty */
  const hall = P('M-60,0V-20H60V0Z', '#3b2616') + P('M-74,-16C-64,-22 -58,-36 -50,-52C-20,-57 20,-57 50,-52C58,-36 64,-22 74,-16Z', '#2c3a24', 'stroke="#120d0a" stroke-width="1.5"') + P('M-50,-52C-20,-57 20,-57 50,-52L52,-48C20,-53 -20,-53 -52,-48Z', '#6d8a45') + S('M-50,-52L-60,-64M-50,-52L-42,-64M50,-52L60,-64M50,-52L42,-64', '#8a5d35', 2.2) + [-44, -28, 24, 40].map(x => R(x, -13, 6, 7, '#ffc067')).join('') + P('M-9,0V-15q9,-6 18,0V0Z', '#ffb65c') + L('M0,-17V0', '#a35a1c', 1);
  function village(w, h, hz, seed, F) {
    const top = u => hz - h * (.052 + .012 * Math.sin(u * 5 + .6)) * Math.min(1, (1 - u) * 2.6) + h * .012 * u, bot = u => hz + h * (.05 - .034 * u) + h * .004 * Math.sin(u * 40);
    const E = Array.from({ length: 25 }, (_, i) => { const u = i / 24; return i === 24 ? [w * .43, hz + h * .015, hz + h * .0155] : [w * .42 * u, top(u) + (F() - .5) * h * .006, bot(u) + (F() - .5) * h * .008]; }), up = E.map(v => [v[0], v[1]]), dn = E.map(v => [v[0], v[2]]).reverse();
    let rk = '', rl = ''; const gs = [];
    for (let i = 0; i < 24; i++) { const [x0, a0, b0] = E[i], [x1, a1, b1] = E[i + 1], g0 = a0 + (b0 - a0) * (.34 + F() * .2), g1 = a1 + (b1 - a1) * (.34 + F() * .2), m = x0 + (x1 - x0) * (.35 + F() * .3), n = m + (x1 - x0) * .2, mb = (b0 + b1) / 2; rl += `M${pts([[m, g0], [x1, g1], [x1, b1], [n, mb]])}Z`; rk += `M${pts([[x0, g0], [m, g0], [n, mb], [x0, b0]])}Z`; gs.unshift([(x0 + x1) / 2, (g0 + g1) / 2 + h * .006], [x0, g0]); }
    const land = P(`M${pts(up)}L${pts(dn)}Z`, '#1a2a33') + P(rl, '#8f6a62', 'opacity=".5"') + P(rk, '#101d25', 'opacity=".75"') + P(`M${pts(up)}L${pts(gs)}Z`, '#22342c') + L(`M${pts(up)}`, '#c98a5c', q(h / 600), 'opacity=".7"');
    const x = w * .285, y = hz + h * .012, s = h / 1000; let leg = ''; for (let i = 0; i < 6; i++) leg += `M${q1(x + i * 17 * s)},${q1(y)}v${q1((22 + i * 2) * s)}`;
    return `<g transform="translate(0 ${q1(2 * hz + h * .1)}) scale(1 -1)" opacity=".3"><use href="#hl"/></g>` + pines(seed + 90, 0, w * .13, () => hz - h * .044, 30, h / 900, h / 560) + pines(seed + 91, w * .24, w * .3, v => hz - h * .043 + (v - w * .24) * .1, 8, h / 1150, h / 800)
      + at(`translate(${q1(w * .1625)} ${q1(hz - h * .046)}) scale(${q(s * 1.05)})`, hall) + at(`translate(${q1(w * .228)} ${q1(hz - h * .044)}) scale(${q(s * 2.05)}) translate(-62 -46)`, church('#120d0a')) + L(`M${q1(w * .1625)},${q1(hz - h * .1)}c-8,-18 10,-26 2,-46s8,-28 -4,-50`, '#f3d9c4', 5, 'opacity=".22" stroke-linecap="round"')
      + `<g id="hl">${land}</g>` + L(leg, '#0b1318', q(4 * s)) + P(`M${q1(x - 12 * s)},${q1(y - 4 * s)}H${q1(x + 96 * s)}V${q1(y + 3 * s)}H${q1(x - 12 * s)}Z`, '#2a1c13') + L(`M${q1(x - 12 * s)},${q1(y - 4 * s)}H${q1(x + 96 * s)}`, '#c98a5c', q(1.6 * s));
  }
  /* w × h, the horizon at hz, the sun at x sun; clear [x, y]: no clouds above and left of it */
  function fjord({ w, h, hz, sun, seed, people, clear }) {
    const f = hz + 4, far = ridge(seed + 31, -20, w + 20, f, h * .16), a = ridge(seed + 8, -20, w * .6, f, h * .3), b = ridge(seed + 57, sun + w * .06, w + 20, f, h * .3);
    a.forEach(p => { p[1] = f - (f - p[1]) * Math.max(.02, 1.15 - Math.pow(Math.max(0, p[0] / (w * .6)), 2.2) * 1.13); });
    b.forEach(p => { p[1] = f - (f - p[1]) * Math.min(1.3, .04 + 1.3 * Math.pow(Math.max(0, (p[0] - sun - w * .06) / (w - sun - w * .06)), .8)); });
    const land = `<g id="mt">${rocks(far, f, seed + 2, sun, ['#7d7488', '#d99a7d', .6, '#5d5f78', .55, '#f7d9c4']) + R(0, hz - h * .1, w, h * .1 + 4, 'url(#fm)') + rocks(a, f, seed + 5, sun, ['#33485a', '#7d6a70', .75, '#1f3344', .8, '#e8d9d6']) + rocks(b, f, seed + 6, sun, ['#2f4456', '#8a6d6d', .75, '#1c2f40', .8, '#e8d9d6'])}</g>`;
    const F = rnd(seed + 70); let cl = '', cu = ''; const star = ['', '', ''];
    for (let i = 0; i < 26; i++) { const y = h * .08 + (hz - h * .16) * Math.pow(F(), .7), x = F() * w, l = w * (.06 + F() * .2), t = 2 + F() * 6; if (clear && y < clear[1] && x - l < clear[0]) continue; const p = (u, v) => `${q1(x + u * l)},${q1(y + v)}`; cl += `M${p(-1, 0)}C${p(-.4, -t * 1.6)} ${p(.3, -t * 1.3)} ${p(1, 0)}C${p(.4, t * .4)} ${p(-.5, t * .5)} ${p(-1, 0)}Z`; cu += `M${p(-.8, 1)}C${p(-.2, t * .7)} ${p(.3, t * .6)} ${p(.8, 1)}`; }
    for (let i = 0; i < 90; i++) { const y = Math.pow(F(), 1.7) * hz * .5, x = F() * w, k = (1 - y / (hz * .55)) * (.3 + F() * .7); star[k > .55 ? 0 : k > .3 ? 1 : 2] += `M${q1(x)},${q1(y)}h.01`; }
    let gl = ['', '', ''], wa = '', wb = ''; const Y = rnd(seed + 12);
    for (let i = 0; i < 150; i++) { const u = Math.pow(Y(), 1.4), t = w * (.03 + .17 * u), l = t * (.2 + Y() * .5); gl[i % 3] += `M${q1(sun + (Y() - .5) * t * 1.5 - l / 2)},${q1(hz + 3 + (h - hz - 3) * u)}h${q1(l)}`; }
    for (let i = 0; i < 150; i++) { const u = Math.pow(F(), 1.3), y = hz + 6 + (h - hz) * u, x = F() * w, l = 10 + u * 90 * (.4 + F()), d = `M${q1(x)},${q1(y)}q${q1(l / 2)},${q1((i % 2 ? -1 : 1) * (1 + u * 5))} ${q1(l)},0`; if (i % 2) wa += d; else wb += d; }
    return `<defs>${lg('fk', [[0, '#0b1a2a'], [.24, '#1b3a50'], [.48, '#54607a'], [.68, '#b0737a'], [.84, '#ee9a5c'], [1, '#ffd694']]) + rg('fu', [[0, '#fff6d8', 1], [.12, '#ffe7a8', .9], [.4, '#ffb765', .35], [1, '#ff9a4a', 0]]) + lg('fm', [[0, '#ffd9b0', 0], [1, '#ffd9b0', .5]]) + lg('fw', [[0, '#f3b57c'], [.1, '#c98474'], [.3, '#5a6478'], [.62, '#1e3b4c'], [1, '#0a1822']]) + lg('fn', [[0, '#ffd9b0', .55], [1, '#ffd9b0', 0]])}<clipPath id="fc"><rect y="${hz}" width="${w}" height="${h - hz}"/></clipPath></defs>`
      + R(0, 0, w, hz + 6, 'url(#fk)') + star.map((d, i) => L(d, '#fff', [2.6, 2, 1.5][i], `stroke-linecap="round" opacity="${[.8, .5, .3][i]}"`)).join('') + C(sun, hz - h * .035, h * .5, 'url(#fu)') + P(cl, '#2d3e55', 'opacity=".42"') + L(cu, '#ffb277', 1.8, 'opacity=".6" stroke-linecap="round"') + C(sun, hz - h * .035, h * .042, '#fff7dd') + land
      + `<g clip-path="url(#fc)">${R(0, hz, w, h - hz, 'url(#fw)')}<g transform="translate(0 ${2 * hz + 6}) scale(1 -1)" opacity=".34"><use href="#mt"/></g>${R(0, hz, w, h * .14, 'url(#fn)')}</g>`
      + gl.map((d, i) => L(d, '#ffe2ae', [1.2, 2, 2.8][i], `stroke-linecap="round" opacity="${[.55, .7, .5][i]}"`)).join('') + L(wa, '#ffd9ae', 1.3, 'opacity=".32" stroke-linecap="round"') + L(wb, '#071019', 1.7, 'opacity=".38" stroke-linecap="round"') + (people ? village(w, h, hz, seed, F) : '');
  }

  /* ── the stave church: three roofs of shingle one over the other, dragons on its gables, a lamp behind the door. Its
     foot at y 46, its middle at x 62 ── */
  function church(ink) {
    const X = 62, o = `stroke="${ink}" stroke-width=".75" stroke-linejoin="round"`;
    const roof = (y0, y1, w0, w1) => { let d = ''; for (let y = y0 + 1.5; y < y1 - .5; y += 1.5) { const w = w0 + (w1 - w0) * (y - y0) / (y1 - y0); d += `M${q(X - w + .7)},${q(y)}`; for (let x = X - w + .7; x < X + w - 1.5; x += 1.5) d += 'q.75,.8 1.5,0'; } return P(`M${X - w0},${y0}H${X + w0}L${X + w1},${y1}H${X - w1}Z`, '#5b3a21', o) + P(`M${q(X + w0 * .2)},${y0}H${X + w0}L${X + w1},${y1}H${q(X + w1 * .28)}Z`, '#2a180c', 'opacity=".45"') + L(d, '#c78f52', .32, 'opacity=".75"') + L(`M${q(X - w1)},${y1}H${q(X + w1)}`, '#d9a15e', .5); };
    const wall = (y0, y1, w) => { let d = ''; for (let x = X - w + 1.4; x < X + w - .4; x += 1.4) d += `M${q(x)},${y0}V${y1}`; const b = (x, z, f, e) => `<rect x="${q(x)}" y="${y0}" width="${q(z)}" height="${q(y1 - y0)}" fill="${f}" ${e}/>`; return b(X - w, 2 * w, '#8b5e36', o) + L(d, '#4a2c16', .35) + b(X + w * .35, w * .65, '#2a180c', 'opacity=".3"'); };
    const horn = 'M0,0C1.5,-1.2 1.4,-3 2.6,-4.2C3.6,-5 5,-4.6 5.4,-3.6', beast = (y, f) => at(`translate(${X} ${y}) scale(${f * .72} .72)`, S(horn, ink, 1.7) + S(horn, '#d9a15e', .8) + S('M3.4,-4.8L3,-6', ink, .6));
    const gable = (y0, y1, w) => { let d = ''; for (let x = -w + 2.4; x < w - 1; x += 1.4) d += `M${q(X + x)},${y1}V${q(y0 + (y1 - y0) * Math.abs(x) / w + 1.8)}`; return P(`M${X},${y0}L${X + w},${y1}H${X - w}Z`, '#8b5e36', o) + L(`M${X},${y0 + 1.6}L${q(X - w + 1.6)},${y1 - .5}M${X},${y0 + 1.6}L${q(X + w - 1.6)},${y1 - .5}`, '#d9a15e', .55) + L(d, '#4a2c16', .32) + beast(y0, 1) + beast(y0, -1); };
    return wall(40.5, 46, 12.5) + [-9.6, -6.6, 6.6, 9.6].map(x => P(`M${q(X + x - 1)},46V43.2a1,1 0 0 1 2,0V46Z`, '#2a180c')).join('') + roof(35, 41, 8.8, 14.6) + wall(31.5, 35.2, 7.6) + C(X - 5.2, 33.4, .7, '#ffc067') + C(X + 5.2, 33.4, .7, '#ffc067') + roof(24.6, 32, 4, 9.4)
      + P('M57.6,46V39.6H66.4V46Z', '#8b5e36', o) + gable(33.4, 40, 5.8) + P('M60.1,46V42.6a1.9,1.9 0 0 1 3.8,0V46Z', '#ffb65c', o) + L('M62,41.2V46', '#a35a1c', .35) + wall(21.4, 24.9, 3.6) + gable(16.6, 22, 5) + wall(14, 16.9, 1.7) + roof(11.4, 14.2, .9, 3) + P('M61,11.5L62,3.4L63,11.5Z', '#5b3a21', o) + L('M62,3.8V1.8', ink, .7, 'stroke-linecap="round"') + C(X, 1.8, .55, '#e0a53c', `stroke="${ink}" stroke-width=".35"`);
  }

  const SCENE = {
    /* the pack's ground in the Shop: three ships leave the fjord at sunrise, a rune stone and a raven on the near shore */
    sagapack() {
      const band = 'M-34,0C-40,-54 -42,-110 -32,-144C-24,-166 -10,-174 5,-174C24,-174 34,-162 38,-142C46,-104 44,-50 40,0', F = rnd(44); let cut = '', gr = '', gl = '';
      for (let i = 0; i < 18; i++) { const [x, y, a] = i < 9 ? [-37.5 - (i > 4 ? -(i - 4) * .6 : i * .5), -10 - i * 15.5, -88] : [41.5, -134 + (i - 9) * 15.5, 92]; cut += rune(RENOWN[i % RENOWN.length], x, y, a, 9.9, '#d2492f', 1.36); }
      const plait = y => braid({ x0: -24, x1: 32, p: 28, a: 7, y, w: 3.2, gap: 1 }).map(d => L(d, '#d2492f', 3.2)).join('');
      const stone = at('translate(196 806) rotate(-4)', P('M-52,8C-58,-54 -60,-118 -46,-158C-34,-186 -14,-196 6,-196C32,-196 48,-178 54,-152C64,-108 60,-50 56,8Z', '#39454a', 'stroke="#0c1418" stroke-width="3"') + P('M20,-194C40,-188 50,-172 54,-152C64,-108 60,-50 56,8H34C42,-60 46,-130 20,-194Z', '#c98a6a', 'opacity=".6"') + L(band, '#8c2a1c', 17, 'opacity=".95"') + L(band, '#46535a', 12.5) + cut + ravenAt(4, -112, .42, '#d2492f', '#39454a', true) + plait(-52) + plait(-28));
      for (let i = 0; i < 130; i++) { const x = F() * 560, b = (F() - .35) * 16, l = 12 + F() * 26, d = `M${q1(x)},${q1((x < 190 ? 800 : 800 + (x - 190) * .33) + 14)}q${q1(b * .3)},${q1(-l * .6)} ${q1(b)},${q1(-l)}`; gr += d; if (i % 4 === 1) gl += d; }
      return pic('0 0 1600 1000', 640, 400, fjord({ w: 1600, h: 1000, hz: 560, sun: 1040, seed: 3, people: true, clear: [960, 312] }) + sail(620, 604, .34, { s1: '#c9572e', bird: false }, .22) + sail(800, 652, .66, { s1: '#1d4a52', s2: '#e9b657' }, .26) + sail(1148, 828, 1.9, {}, .3)
        + P('M0,1000V806C36,792 64,800 92,790C130,776 150,792 186,790C226,788 246,812 288,816C330,822 352,850 398,862C440,874 470,902 520,914C566,926 600,962 660,1000Z', '#0c161b') + L('M92,790C130,776 150,792 186,790C226,788 246,812 288,816C330,822 352,850 398,862C440,874 470,902 520,914', '#e08a56', 2.5, 'opacity=".75"') + stone + L(gr, '#0c161b', 2.6, 'stroke-linecap="round"') + L(gl, '#d98a55', 1.2, 'stroke-linecap="round" opacity=".7"') + ravenAt(350, 806, .92, '#0a1014', '#c9825a', true, true)
        + [[1030, 262, 1], [1090, 236, .8], [1420, 300, .9]].map(([x, y, s]) => at(`translate(${x} ${y}) scale(${s})`, S('M-24,-8C-14,-16 -6,-8 0,0C6,-8 14,-16 24,-8', '#0d1820', 4.5))).join('') + `<defs>${rg('VG', [[0, '#000', 0], [.62, '#000', 0], [1, '#000', .4]], .5, .48, .74)}</defs>` + R(0, 0, 1600, 1000, 'url(#VG)'), 'preserveAspectRatio="xMidYMid slice"');
    }
  };
  const CARD = {
    /* Longships at Dawn: dark on the left, where the nation's name stands */
    longship: () => pic('0 40 1280 340', 1280, 340, fjord({ w: 1280, h: 400, hz: 250, sun: 860, seed: 12 }) + at('translate(560 256) scale(.2)', farShip('#1b2a36')) + sail(686, 262, .27, { s1: '#1d4a52', s2: '#e9b657' }, .28) + sail(1010, 310, .96, {}, .3) + `<defs>${lg('cs', [[0, '#08131c', .82], [.45, '#08131c', .35], [.7, '#08131c', 0]], 1, 0)}</defs>` + R(0, 0, 1280, 400, 'url(#cs)'), 'preserveAspectRatio="xMidYMid slice"')
  };
  const POST = {
    /* Longship Post: a perforated stamp, the ship on her way */
    longship() {
      let pf = ''; for (let i = 0; i <= 17; i++) pf += C(6 + i * 40.7, 6, 11, '#000') + C(6 + i * 40.7, 554, 11, '#000'); for (let i = 1; i < 13; i++) pf += C(6, 6 + i * 42.15, 11, '#000') + C(698, 6 + i * 42.15, 11, '#000');
      return pic('0 0 704 560', 352, 280, `<defs><mask id="pf" maskUnits="userSpaceOnUse" x="0" y="0" width="704" height="560"><rect x="6" y="6" width="692" height="548" fill="#fff"/>${pf}</mask></defs><g mask="url(#pf)">${R(0, 0, 704, 560, '#f6efdc')}<svg x="52" y="48" width="600" height="400" viewBox="0 0 600 400">${fjord({ w: 600, h: 400, hz: 246, sun: 420, seed: 21 }) + sail(300, 296, 1.12, {}, .32)}</svg>${R(52, 48, 600, 400, 'none', 'stroke="#2c1d13" stroke-width="3"')}<text x="54" y="506" font-family="monospace" font-weight="700" font-size="42" textLength="380" fill="#2c1d13">LONGSHIP POST</text><text x="650" y="507" text-anchor="end" font-family="Georgia,serif" font-weight="700" font-size="50" fill="#a3322a">5</text></g>`);
    }
  };
  const WAX = {
    /* the Raven Seal: amber wax run out round the matrix, the raven and a ring of runes pressed into it */
    raven() {
      const F = rnd(5), N = 40, p = Array.from({ length: N }, (_, i) => { const a = i / N * 2 * Math.PI, r = 55 + 3.2 * Math.sin(a * 3 + 1) + 2.3 * Math.sin(a * 5) + F() * 1.2; return [60 + r * Math.cos(a), 60 + r * Math.sin(a)]; }), mid = (a, b) => `${q1((a[0] + b[0]) / 2)},${q1((a[1] + b[1]) / 2)}`;
      let b = `M${mid(p[N - 1], p[0])}`; for (let i = 0; i < N; i++) b += `Q${q1(p[i][0])},${q1(p[i][1])} ${mid(p[i], p[(i + 1) % N])}`;
      const ring = [...RENOWN, '.'], art = (c, k) => { let s = ravenAt(60, 61, .53, c, k, true); for (let i = 0; i < 24; i++) { const a = i * 15; s += rune(ring[i], 60 + 38.5 * Math.sin(a * Math.PI / 180), 60 - 38.5 * Math.cos(a * Math.PI / 180), a, 7.6, c, 1.35); } return s; };
      return pic('0 0 120 120', 120, 120, `<defs>${rg('wx', [[0, '#f0b952'], [.45, '#c98427'], [1, '#8a4d10']], .36, .28, .82) + rg('wi', [[0, '#b87320'], [1, '#d9962f']], .4, .3, .8)}</defs><ellipse cx="62" cy="64" rx="55" ry="54" fill="#3a1f05" opacity=".28"/>${P(b + 'Z', 'url(#wx)', 'stroke="#6b3a0a" stroke-width="1"') + L('M20,40C28,22 44,12 62,10', '#ffe6a8', 3, 'stroke-linecap="round" opacity=".6"') + C(60, 60, 45.5, 'url(#wi)', 'stroke="#7a430c" stroke-width="1.4"') + C(60, 61.2, 45.5, 'none', 'stroke="#ffe0a0" stroke-width=".9" opacity=".6"') + C(60, 60, 32, 'none', 'stroke="#7a430c" stroke-width=".9"') + at('translate(.9 1.1)', art('#ffe3a6', '#ffe3a6'), 'opacity=".75"') + art('#5e3206', '#dc9b36')}`);
    }
  };
  const PIN = { 'pn-stave': () => at('translate(62 46) scale(.93) translate(-62 -46)', church('currentColor')) };
  const DOME = {
    /* the World Tree: its crown, the well and the ember at its roots, the serpent round its trunk, the raven on top */
    'mo-worldtree'() {
      const F = rnd(77); let lv = '', l2 = '', l3 = '';
      for (const [x, y, r] of [[40, 17, 8.5], [30, 21, 8], [50, 21, 8], [22.5, 28.5, 7], [57.5, 28.5, 7], [34.5, 14.5, 6], [45.5, 14.5, 6], [30, 31, 6], [50, 31, 6], [40, 26, 8]]) for (let i = 0; i < 58; i++) { const a = F() * 6.28, k = Math.sqrt(F()) * r, px = x + k * Math.cos(a), py = y + k * .85 * Math.sin(a), e = 1.5 + F() * .7, d = `M${q1(px)},${q1(py)}q${q(e * .5)},${q(-e * .55)} ${q(e)},0q${q(-e * .5)},${q(e * .55)} ${q(-e)},0z`, up = (y - py) / r + (38 - x) * .012; if (up > .3) l3 += d; else if (up > -.2) l2 += d; else lv += d; }
      const tr = 'M40,57C38,51 37.6,46 38.4,41C38.8,36 36.5,31 33,27M41,57C43,51 43,46 42,41C41.4,36 43.5,31 47,27M39,45C34,41 29,36 25,31.5M42,45C47,41 51,36 55,31.5M40.2,42C40,34 40,28 40,20', rt = 'M39,55C35,58.5 29,58 24,61C21,62.7 18,62 15,62.6M41.5,55C45,58.5 51,58 56,61C59,62.7 62,62 65,62.6M39.6,56C38,60 34,61 31,65M41,56C42.5,60 46,61 49,65M40.3,57V66.5', sn = 'M36,53.5C39,55 43,54 44.8,51.8C42.5,49.6 38,50.2 36.4,48C38,45.8 42.5,46.4 44.2,44.2';
      const well = (x, c) => `<ellipse cx="${x}" cy="61.5" rx="4.8" ry="1.3" fill="${c}" stroke="#2e4a2c" stroke-width=".4"/>`;
      return pic('0 0 80 80', 80, 80, `<defs>${rg('tl', [[0, '#ffe7a0', .5], [1, '#ffe7a0', 0]]) + rg('tg', [[0, '#fff', .02], [.72, '#cfefff', .07], [.93, '#dff6ff', .32], [1, '#fff', .62]], .5, .62, .62) + lg('tb', [[0, '#f4f7f8'], [.45, '#aab6bc'], [1, '#5c6a72']]) + lg('tt', [[0, '#5f7f45'], [1, '#2e4a2c']])}</defs><ellipse cx="42" cy="68" rx="35" ry="8" opacity=".28"/><path d="M6 61v5c0 5 15 9 34 9s34-4 34-9v-5z" fill="url(#tb)"/><ellipse cx="40" cy="61" rx="34" ry="9.5" fill="#e9eef0"/><ellipse cx="40" cy="60.6" rx="31" ry="8" fill="url(#tt)"/><path d="M10 68.5q30 9 60 0" fill="none" stroke="#e2b659" stroke-width="1.6"/>`
        + C(40, 26, 32, 'url(#tl)') + well(20, '#bfe8f5') + well(60.5, '#f1b45a') + P('M40,8C46,7 51,9.5 53,13C58,14 61.5,18.5 61.5,22.5C65,26 65.5,31 62.5,34C59,37.5 53,37.5 49,35.5C45,37 35,37 31,35.5C27,37.5 21,37.5 17.5,34C14.5,31 15,26 18.5,22.5C18.5,18.5 22,14 27,13C29,9.5 34,7 40,8Z', '#173d28', 'opacity=".85"') + P('M37.5,40H43.5L42.5,57H38Z', '#24140a') + S(rt, '#24140a', 3.6) + S(tr, '#24140a', 3.6) + P('M38.5,41H42.5L41.5,57H39Z', '#8a5d35') + S(rt, '#8a5d35', 2.2) + S(tr, '#8a5d35', 2.2) + S('M39.2,55C37.8,49 38,45 39.2,40M41.8,54C42.8,48 42.5,44 41.6,40', '#e0ab6a', .55)
        + P(lv, '#23633c') + P(l2, '#4f9447') + P(l3, '#b4cc58') + S(sn, '#101a12', 2) + S(sn, '#e0a53c', 1.1) + C(44.4, 43.9, 1, '#e0a53c', 'stroke="#101a12" stroke-width=".4"') + C(44.6, 43.7, .3, '#101a12') + at('translate(40.5 12.5) scale(.088) translate(-51 -58)', raven('#101418', '#f0d79a')) + at('translate(27 61)', P('M-2,0C-2.2,-3 -2,-5.6 0,-5.6S2.2,-3 2,0Z', '#9aa29f', 'stroke="#2c3331" stroke-width=".35"') + S('M0,-4V-1.3M0,-3L.9,-2.4', '#a8281c', .45))
        + '<path d="M9 61C7 26 22 6 40 6s33 20 31 55c-3 5-16 8.5-31 8.5S12 66 9 61z" fill="url(#tg)" stroke="#e8f8ff" stroke-width="1.1"/><path d="M15 46C15 28 22 16 32 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/><path d="M15.5 53v-1.5M65 44c.5-9-1.5-16-5-21" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>');
    }
  };
  const get = (T, k) => Object.prototype.hasOwnProperty.call(T, k) ? T[k]() : '';
  return Object.freeze({ scene: k => get(SCENE, k), card: k => get(CARD, k), post: k => get(POST, k), wax: k => get(WAX, k), pin: k => get(PIN, k), dome: k => get(DOME, k) });
};

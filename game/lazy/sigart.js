/* ───────── The Signature Set's large pictures (31 December 2026; a lazy page; docs/shop.md › The Signature Set) ─────────
   The scene behind the set in the Shop, the flourish on the nation card, the midnight wax, the watermark and the pressed nib of the
   letter paper, and the pen that lies in the case (fountain, for 2026-12-31-signature-shop.js). SVG made here from numbers with
   the set's drawing kit (NSK, in 2026-12-31-signature-set.js, which asks for this page when one of them is about to show). No
   player's words are in any of them. scene, card, wax and paper return the SVG text, '' for one there is none of. */
(window.EdictumLazy || (window.EdictumLazy = {})).sigart = function (G) {
  'use strict';
  const { NSK } = G;
  const { q, uid, P, C, R, lg, rg, ln, paraph, nib, GOLD } = NSK, at = NSK.G;
  const pic = (vb, w, h, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${b}</svg>`;
  /* the whole pen, lying, its nib to the left. 520 by 60 */
  function fountain() {
    const i = uid('fp'), g = `url(#${i}g)`;
    return `<defs>${lg(i + 'l', [[0, '#050818'], [.1, '#1c2866'], [.24, '#7f92e6'], [.33, '#25327c'], [.6, '#0d1438'], [.86, '#060a20'], [1, '#1b2558']], 0, 1)}${lg(i + 'g', [[0, '#6b4611'], [.16, '#e3bd6a'], [.3, '#fff6d8'], [.45, '#dfb862'], [.78, '#8a5e1d'], [1, '#c89a48']], 0, 1)}${lg(i + 'k', [[0, '#000'], [.22, '#5a6078'], [.36, '#14182c'], [1, '#02030a']], 0, 1)}</defs>`
      + at('translate(98 30) rotate(90) scale(.34 .5) translate(-50 0)', nib({ full: true })) + P('M96,17.5C112,14 124,12 138,11.5V48.5C124,48 112,46 96,42.5Z', `url(#${i}k)`) + P('M138,10.5H146V49.5H138Z', g)
      + P('M146,10C200,7.5 250,7 292,7V53C250,53 200,52.5 146,50Z', `url(#${i}l)`) + P('M299,6H302V54H299ZM305,6C380,5 440,6 486,10C498,11.5 502,18 502,30C502,42 498,48.5 486,50C440,54 380,55 305,54Z', `url(#${i}l)`)
      + P('M292,5.5H299V54.5H292ZM302,5.5H305V54.5H302ZM484,9.8H489V50.2H484Z', g) + P('M489,15C487,11.5 480,10.5 470,10.5L352,13.5C346,13.5 342,15.5 342,18.5C342,21.5 346,23.5 352,23.5C356,23.5 358,22 360,20.5L472,19.5C482,19.5 488,18.5 489,15Z', g, 'stroke="#4a2f0c" stroke-width=".8"')
      + ln('M152,17.5C220,14.5 260,14 288,14M310,13.5H338', '#dfe6ff', 1.6, 'opacity=".55"');
  }
  /* behind the set: midnight lacquer, a light from the left, and the flourish very large in the dark of it */
  function scene() {
    const i = uid('sc');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" preserveAspectRatio="xMidYMid slice"><defs>${rg(i, [[0, '#33439f'], [.45, '#151e55'], [1, '#070a20']], .3, .16, .95)}${lg(i + 'b', [[0, 'rgba(190,205,255,0)'], [.5, 'rgba(190,205,255,.16)'], [1, 'rgba(190,205,255,0)']], 1, 0)}</defs>${R(0, 0, 800, 600, `url(#${i})`)}`
      + P('M120,-20H300L60,620H-120ZM340,-20H372L132,620H100Z', `url(#${i}b)`) + P(paraph(8, 1.2), '#dfb862', 'opacity=".2" transform="translate(-60 296) rotate(-8) scale(2.9)"') + '</svg>';
  }
  /* the flourish of the card, at its foot on the right: with a glow of its own */
  function card(id) {
    const i = uid('cd'), g = lg(i, [[0, '#8a5e1d'], [.24, '#f6dc9a'], [.46, '#c89a48'], [.68, '#fff1c4'], [1, '#a87526']], 1, 0);
    if (id === 'small') return pic('0 0 320 84', 320, 84, `<defs>${g}</defs>` + P(paraph(12, 2), `url(#${i})`));
    return pic('0 0 320 84', 960, 252, `<defs>${g}</defs>` + P(paraph(9, 1), '#000', 'opacity=".5" transform="translate(.8 1.6)"') + P(paraph(9, 1), `url(#${i})`));
  }
  /* midnight wax, run out a little under the stamp, and the nib in gold leaf */
  function wax() {
    const i = uid('wx'), rim = []; for (let k = 0; k < 22; k++) { const a = k / 22 * 2 * Math.PI, r = 88 + [5, -3, 7, 0, -5, 4, 8, -2, 3, -6, 6][k % 11]; rim.push([110 + r * Math.cos(a), 110 + r * Math.sin(a)]); }
    const d = NSK.cr(rim, true);
    return pic('0 0 220 220', 220, 220, `<defs>${rg(i, [[0, '#5468cf'], [.4, '#25338a'], [.78, '#131b52'], [1, '#080c28']], .36, .28, .86)}${rg(i + 'd', [[0, '#1c2768'], [.8, '#141c55'], [1, '#0a0f30']], .5, .56, .6)}${lg(i + 'g', GOLD, 1, 1)}</defs>` + P(d, '#000', 'opacity=".35" transform="translate(4 7)"') + P(d, `url(#${i})`, 'stroke="#060922" stroke-width="2"')
      + ln('M40,86C48,56 74,36 104,32', '#fff', 7, 'opacity=".32"') + C(110, 110, 66, `url(#${i}d)`, 'stroke="#060922" stroke-width="3"') + C(110, 111.5, 67, 'none', 'stroke="#7f92e6" stroke-width="1.4" opacity=".55"') + C(110, 110, 58, 'none', `stroke="url(#${i}g)" stroke-width="2.4" stroke-dasharray="1 5" stroke-linecap="round"`)
      + at('translate(87 56) scale(.46 .53)', at('translate(3 5)', nib({ c: '#05081c', d: '#05081c', sw: 5, plain: true })) + nib({ c: `url(#${i}g)`, d: '#16205c', sw: 4 })));
  }
  function paper(id) {
    if (id === 'mark') return pic('0 0 320 84', 640, 168, P(paraph(9, 1), '#a88a4e', 'opacity=".17"'));
    return pic('-4 -4 108 212', 54, 106, at('translate(0 2)', nib({ c: 'none', d: '#fff', sw: 4 })) + nib({ c: 'none', d: '#b08a44', sw: 4 }));
  }
  return { scene: id => id === 'signpack' ? scene() : '', card, wax, paper, fountain };
};

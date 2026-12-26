/* ───────── Citadel Ares: the kits of parts (#817 tanks, #818 small arms; docs/ca-kits.md; ideas 65, 68 and 122; a lazy
   page) ─────────
   Every model of the Design Bureau is drawn here, put together from a kit of parts for its workshop: a tank from tracks,
   wheels, hull, turret, gun and crew, a small arm from barrel, action, stock, sight and magazine. A model is a few numbers
   (TANKS, ARMS): where its parts sit and what shape they have. The functions under them draw the part, each at six levels,
   as drawn to gold.
     parts(id, sec)   the drawing as a list, back to front: {k, p, s, d, svg}. k is the part's name; p the design phase
                      that draws it (0 to 4; 5: there once the model is held); s the section whose level changes it (0 to
                      4, 5 self-defence), or -1 for a part no level changes; d where it slides in from.
     model(id, o)     the same as groups for a page's own SVG. o.sec: the six levels; o.done: how many phases are drawn
                      (the rest is dashed), o.now: the one under way; o.held: whether the nation holds it; o.was {sec,
                      done, held}: what was shown before, so only what changed moves, o.n: which change it is; o.alone:
                      a small arm without its soldier.
     back(id)         the painted look's workshop, behind a model. muzzle(id, sec): where its shot leaves.
   A level changes the parts of its own section and nothing else: test/ca-kits.test.mjs holds the kits to that.
   Every model faces right, inside 320 by 200, its feet or its tracks on GROUND, so a battle (#834) can use the same
   drawings, turned round for the other side. Two looks share the one geometry, by the class on the SVG: cak-bp, white
   lines on blueprint blue, and cak-pt, painted, in the theme's light or dark. Nothing here is a player's text. */
(window.EdictumLazy || (window.EdictumLazy = {})).cakit = function (G) {
  'use strict';
  const {} = G; // the kits need nothing of the game's
  const GROUND = 152, LEVELS = 5, SELF = 5, PHASES = 5;

  /* ── the two looks ── */
  const LIGHT = '--k-o:#262c22;--k-b:#7f8c5b;--k-b2:#9aa874;--k-b3:#5e6a45;--k-m:#939b9f;--k-m2:#5a6266;--k-r:#3b3f41;--k-in:#2a2f2a;--k-g:#a8d6e0;--k-w:#a06f3f;--k-w2:#7d5230;--k-s:#d3a27c;--k-u:#cfa448;--k-au:#d8a520;'
    + '--k-sky:#e3eaea;--k-sky2:#cfd9d8;--k-fl:#b9c4bf;--k-fl2:#9fada7;--k-ink:#22393a';
  const DARK = '--k-o:#0d120e;--k-b:#84925f;--k-b2:#a3b27c;--k-b3:#5a6643;--k-m:#a0a9ad;--k-m2:#636c71;--k-r:#2b3032;--k-in:#161b18;--k-g:#8fd0de;--k-w:#a87545;--k-w2:#7f5432;--k-s:#cf9f7a;--k-u:#d2a94f;--k-au:#e8b93a;'
    + '--k-sky:#2c3d40;--k-sky2:#213032;--k-fl:#1a2628;--k-fl2:#31464a;--k-ink:#dbe8e4';
  const CSS = `:root{${LIGHT}}:root[data-theme="dark"]{${DARK}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${DARK}}}
.cak path,.cak circle,.cak rect{stroke-linejoin:round;stroke-linecap:round;stroke-width:1.1}
.cak-pt :is(.k-b,.k-b2,.k-b3,.k-m,.k-m2,.k-r,.k-in,.k-g,.k-w,.k-w2,.k-s,.k-u){stroke:var(--k-o)}
.cak-pt .k-b{fill:var(--k-b)}.cak-pt .k-b2{fill:var(--k-b2)}.cak-pt .k-b3{fill:var(--k-b3)}.cak-pt .k-m{fill:var(--k-m)}.cak-pt .k-m2{fill:var(--k-m2)}
.cak-pt .k-r{fill:var(--k-r)}.cak-pt .k-in{fill:var(--k-in)}.cak-pt .k-g{fill:var(--k-g)}.cak-pt .k-w{fill:var(--k-w)}.cak-pt .k-w2{fill:var(--k-w2)}
.cak-pt .k-s{fill:var(--k-s)}.cak-pt .k-u{fill:var(--k-u);stroke-width:.7}
.cak-pt .k-l{fill:none;stroke:var(--k-o)}.cak-pt .k-lm{fill:none;stroke:var(--k-m)}
.cak-pt .k-h{fill:#fff;fill-opacity:.2;stroke:none}.cak-pt .k-d{fill:#000;fill-opacity:.2;stroke:none}.cak-pt .k-e{fill:var(--k-g);fill-opacity:.28;stroke:var(--k-g)}
.cak-bp :is(.k-b,.k-b2,.k-b3,.k-m,.k-m2,.k-r,.k-in,.k-g,.k-w,.k-w2,.k-s,.k-u){fill:#173a63;stroke:#e8f1fb}
.cak-bp :is(.k-l,.k-lm,.k-e){fill:none;stroke:#e8f1fb;stroke-width:.9}.cak-bp :is(.k-h,.k-d){display:none}
.cak .k-au{fill:none;stroke:var(--k-au);stroke-width:1.5}.cak-bp .k-au{stroke:#ffd76a}
.cak .k-lk{fill:none;stroke:var(--k-m2)}.cak-bp .k-lk{stroke:#e8f1fb;stroke-opacity:.65}
.cak .k-tooth{fill:none;stroke:var(--k-r)}.cak-bp .k-tooth{stroke:#e8f1fb}
.cak .k-wo{fill:none;stroke:var(--k-o);stroke-width:4.6}.cak .k-wi{fill:none;stroke:var(--k-m);stroke-width:2.4}.cak-bp .k-wo{stroke:#e8f1fb}.cak-bp .k-wi{stroke:#173a63}
.cak-bp .todo .k-wo{stroke-width:1.1}.cak-bp .todo .k-wi{display:none}
.cak-bp .todo{opacity:.42}.cak-bp .todo.now{opacity:.9}.cak-bp .todo *{fill:none!important;stroke-dasharray:4 3}.cak-bp .todo :is(.k-lk,.k-tooth){display:none}
.cak .out{opacity:0}
.cak .in{animation:cak-in-a .6s cubic-bezier(.2,.8,.3,1) both}.cak .in.n1{animation-name:cak-in-b}.cak .out{animation:cak-out .3s both}
.cak-bp .in{animation-name:cak-fade-a}.cak-bp .in.n1{animation-name:cak-fade-b}
.cak-bp .in [pathLength]{stroke-dasharray:1;animation:cak-draw-a 1.1s ease-out both}.cak-bp .in.n1 [pathLength]{animation-name:cak-draw-b}
.cak-roll{animation:cak-roll 1s cubic-bezier(.2,.8,.3,1) both}.cak-kick{animation:cak-kick .5s ease-out .15s both}
.cak-flash{opacity:0;animation:cak-flash .32s linear .15s both}
@keyframes cak-in-a{from{opacity:0;transform:translate(var(--dx,0),var(--dy,0))}}@keyframes cak-in-b{from{opacity:0;transform:translate(var(--dx,0),var(--dy,0))}}
@keyframes cak-fade-a{from{opacity:0}}@keyframes cak-fade-b{from{opacity:0}}@keyframes cak-out{from{opacity:1}}
@keyframes cak-draw-a{from{stroke-dashoffset:1;fill-opacity:0}}@keyframes cak-draw-b{from{stroke-dashoffset:1;fill-opacity:0}}
@keyframes cak-roll{from{opacity:0;transform:translateX(-56px)}}
@keyframes cak-kick{0%,100%{transform:none}25%{transform:translateX(-7px)}}@keyframes cak-flash{0%,70%{opacity:1}100%{opacity:0}}
:root[data-motion="reduce"] :is(.cak,.cak *){animation:none!important}
@media (prefers-reduced-motion:reduce){.cak,.cak *{animation:none!important}}`;
  if (typeof document !== 'undefined' && document.head && !document.getElementById('cak-css')) document.head.insertAdjacentHTML('beforeend', `<style id="cak-css">${CSS}</style>`);

  /* ── the pen ── */
  const q = v => Math.round(v * 10) / 10;
  const P = (c, d, w) => (d ? `<path class="k-${c}" d="${d}"${w ? ` style="${w}"` : ''}/>` : '');
  const pts = (l, open) => 'M' + l.map(([x, y]) => q(x) + ' ' + q(y)).join('L') + (open ? '' : 'Z');
  const poly = (c, l) => P(c, pts(l));
  const line = (c, ...l) => P(c, l.map(s => pts(s, true)).join(''));
  const box = (x, y, w, h) => `M${q(x)} ${q(y)}h${q(w)}v${q(h)}h${q(-w)}Z`;
  /* a box with round corners: r on every corner */
  const rbox = (x, y, w, h, r) => { const e = Math.min(r, w / 2, h / 2), a = (dx, dy) => `a${q(e)} ${q(e)} 0 0 1 ${q(dx)} ${q(dy)}`;
    return `M${q(x + e)} ${q(y)}h${q(w - 2 * e)}${a(e, e)}v${q(h - 2 * e)}${a(-e, e)}h${q(2 * e - w)}${a(-e, -e)}v${q(2 * e - h)}${a(e, -e)}Z`; };
  const ring = ([x, y, r]) => `M${q(x - r)} ${q(y)}a${q(r)} ${q(r)} 0 1 0 ${q(2 * r)} 0a${q(r)} ${q(r)} 0 1 0 ${q(-2 * r)} 0Z`;
  const rings = l => l.map(ring).join('');
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  /* a belt stretched round circles named clockwise, g further out: their common outer tangents and the arcs between */
  function belt(C, g) {
    const n = C.length, T = C.map(([ax, ay, ar], i) => {
      const [bx, by, br] = C[(i + 1) % n], D = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / D, dy = (by - ay) / D;
      const s = (ar - br) / D, c = Math.sqrt(1 - s * s), nx = s * dx + c * dy, ny = s * dy - c * dx;
      return [ax + (ar + g) * nx, ay + (ar + g) * ny, bx + (br + g) * nx, by + (br + g) * ny];
    });
    return `M${q(T[0][0])} ${q(T[0][1])}` + T.map((t, i) => { const r = q(C[(i + 1) % n][2] + g), u = T[(i + 1) % n];
      return `L${q(t[2])} ${q(t[3])}A${r} ${r} 0 0 1 ${q(u[0])} ${q(u[1])}`; }).join('') + 'Z';
  }
  /* a plate laid on the outside (the right hand) of a slope from a to b, t thick */
  function plate([ax, ay], [bx, by], t, c = 'b2') {
    const D = Math.hypot(bx - ax, by - ay), nx = (by - ay) / D * t, ny = -(bx - ax) / D * t;
    return poly(c, [[ax, ay], [bx, by], [bx + nx, by + ny], [ax + nx, ay + ny]]);
  }
  const along = ([ax, ay], [bx, by], f) => [ax + (bx - ax) * f, ay + (by - ay) * f];

  /* ───────── the tank kit (#817) ─────────
     belt: the circles the track runs round, clockwise from the rear top. wheels {r, y, x[]}; rollers: the small wheels
     that carry the track's top run. tub: the chassis. hull and turret: the bodies, each {d, hi, lo, ln}: its outline, its
     lit edge, its shaded foot and its seams. gun {x, y, n: length, r: half its height}. E: the engine deck {x, y, w}, its
     block, its pipe and its fuel drum. front: the slope that takes the extra plate; side, nose, cheek, skirt: where more
     armour goes. C: the commander's hatch. ant: the aerial. aim: the sight. smoke, space, era, aps, jam: self-defence.
     guard: the track guards' ends. */
  const TANKS = {
    landship: {
      belt: [[96, 92, 9], [214, 87, 10], [246, 105, 9], [206, 140.5, 8], [104, 140.5, 8], [60, 118, 10]], rhomb: true,
      wheels: { r: 3.4, y: 145, x: seq(12, i => 108 + i * 8.9) },
      tub: [[72, 116], [98, 96], [214, 92], [238, 106], [204, 136], [106, 136]],
      hull: { d: 'M66 118 98 90H213L240 105 205 138H105Z', hi: 'M98 90H213L216 92.5H97Z', lo: 'M84 128 105 138H205L217 128Z', ln: [[[126, 90], [126, 138]], [[196, 90], [196, 138]], [[82, 104.5], [126, 104.5]]] },
      rivets: [[72, 116, 100, 92.8], [104, 93, 210, 93], [130, 134.5, 192, 134.5], [100, 131, 122, 134.5], [200, 134, 232, 106]],
      turret: { d: 'M172 87 176 69H203L212 87ZM136 100H172L186 105V121L172 127H136Z', hi: 'M176 69H203L204.5 72H175.5ZM136 100H172L178 102.5H136Z', lo: 'M136 121.5H186V121L172 127H136Z', ln: [[[182, 76], [190, 76]], [[195, 76], [201, 76]], [[172, 100], [172, 127]]] },
      gun: { x: 184, y: 113, n: 34, r: 2.5 }, mant: 'M183 106.5h5a4 6.5 0 0 1 0 13h-5Z',
      E: { x: 84, y: 91, w: 40, grille: [90, 104.5, 32, 8.5], block: [84, 100, 44, 28], pipe: [146, 76.6, -1], drum: [67, 95], hump: [[96, 80], [101, 73], [131, 71.5], [136, 78]] },
      front: [[203, 69], [212, 87]], side: [[88, 115.5, 35, 10.5], [129, 129, 34, 7], [165, 129, 27, 7]], nose: [[199, 92], [214, 91], [238, 105], [226, 115], [199, 98]], cheek: [[138, 103], [168, 103], [168, 119], [138, 119]],
      skirt: [[88, 95.5], [126, 95.5], [126, 102], [80, 102]], C: [187, 69], ant: [168, 87], aim: [199, 69], smoke: [207, 77], space: [[129, 126], [129, 101]], era: [[199, 124], [214, 124], 3], aps: [160, 100], jam: [160, 90],
      guard: [[222, 80, 256, 98], [49, 108, 60, 101]]
    },
    cavalryTank: {
      belt: [[64, 126, 8.5], [232, 125, 8], [204, 136, 12.6], [92, 136, 12.6]], wheels: { r: 12.6, y: 136, x: [92, 120, 148, 176, 204], big: true },
      tub: [[58, 112], [240, 112], [236, 126], [220, 138], [78, 138], [60, 126]],
      hull: { d: 'M52 114 60 99H188L246 110 244 114Z', hi: 'M60 99H188L198 101H59Z', lo: 'M53.5 111H246V114H52Z', ln: [[[104, 99], [101, 111]], [[186, 99], [186, 111]]] },
      rivets: [[108, 102, 182, 102]],
      turret: { d: 'M114 99 119 83 132 77H163L180 87 183 99Z', hi: 'M119 83 132 77H163L167 79.5H131L121 84Z', lo: 'M115 96H182.3L183 99H114Z', ln: [[[134, 79], [131, 96]]] },
      gun: { x: 180, y: 90, n: 50, r: 2 }, mant: 'M177 83h6a5 7 0 0 1 0 14h-6Z',
      E: { x: 62, y: 99, w: 40, grille: [66, 103, 30, 6], block: [62, 100, 44, 13], pipe: [55, 104, -1], drum: [55, 93], hump: [[66, 99], [71, 92], [98, 92], [104, 99]] },
      front: [[190, 99.3], [244, 109.6]], side: [[107, 101.5, 24, 8], [133, 101.5, 24, 8], [159, 101.5, 24, 8]], nose: [[236, 108], [252, 113], [240, 121], [232, 114]], cheek: [[138, 81], [160, 81], [172, 89], [173, 95], [135, 95]],
      skirt: [[74, 111.5], [222, 111.5], [218, 121], [78, 121]], C: [149, 77], ant: [117, 88], aim: [166, 79], smoke: [165, 84], space: [[107, 98], [112, 82]], era: [[192, 98.5], [238, 107.3], 7], aps: [129, 79], jam: [120, 84],
      guard: [[228, 111, 252, 119], [44, 120, 54, 113]]
    },
    infantryTank: {
      belt: [[62, 126, 9.5], [244, 124, 9], [222, 142.6, 6], [82, 142.6, 6]], wheels: { r: 6, y: 142.6, x: seq(10, i => 82 + i * 15.55) },
      tub: [[56, 112], [248, 112], [244, 126], [228, 140], [76, 140], [58, 128]],
      hull: { d: 'M46 113 52 91H206L213 97 252 104 256 113ZM72 113H232L226 135H78Z', hi: 'M52 91H206L209 93.5H51.3Z', lo: 'M78 131H227L226 135H79ZM48 109H254L256 113H46Z', ln: [[[206, 91], [206, 113]], [[104, 113], [104, 135]], [[136, 113], [136, 135]], [[168, 113], [168, 135]], [[200, 113], [200, 135]]], holes: seq(5, i => [88 + i * 32, 123, 5]) },
      rivets: [[58, 94.5, 202, 94.5], [214, 100, 250, 106.4]],
      turret: { d: 'M116 91C114 74 122 63 142 62H170C184 63 192 75 191 91Z', hi: 'M121 73C125 66 132 62 142 62H170C176 62.5 181 65 184.5 69 172 66 134 64 121 73Z', lo: 'M116 87H191V91H116Z', ln: [[[150, 63], [148, 87]]] },
      gun: { x: 188, y: 79, n: 30, r: 3 }, mant: 'M184 71h7a6 8 0 0 1 0 17h-7Z',
      E: { x: 54, y: 91, w: 48, grille: [58, 97, 38, 9], block: [54, 93, 52, 19], pipe: [49, 98, -1], drum: [47, 85], hump: [[60, 91], [65, 84], [98, 84], [104, 91]] },
      front: [[213, 97], [252, 104]], side: [[108, 96, 29, 13], [139, 96, 29, 13], [170, 96, 29, 13]], nose: [[244, 102.5], [262, 110], [250, 122], [240, 113]], cheek: [[146, 67], [170, 67], [180, 74], [180, 85], [145, 85]],
      skirt: [[62, 113], [244, 113], [236, 129], [70, 129]], C: [150, 62], ant: [117, 82], aim: [170, 62], smoke: [174, 70], space: [[108, 90], [111, 69]], era: [[214, 97], [246, 102.8], 5], aps: [131, 65], jam: [120, 74],
      guard: [[240, 111, 262, 119], [38, 120, 48, 112]]
    },
    assaultGun: {
      belt: [[60, 128, 8.5], [232, 124, 9.5], [206, 139, 9.6], [86, 139, 9.6]], wheels: { r: 9.6, y: 139, x: seq(6, i => 86 + i * 24) }, rollers: [98, 146, 194],
      tub: [[54, 112], [242, 112], [238, 126], [218, 139], [74, 139], [56, 128]],
      hull: { d: 'M46 114 52 101H214L248 110 250 114Z', hi: 'M52 101H214L222 103H51Z', lo: 'M47 111H249L250 114H46Z', ln: [[[96, 101], [96, 111]], [[214, 101], [214, 111]]] },
      rivets: [[100, 107.5, 210, 107.5]],
      turret: { d: 'M94 101 101 80H178L200 90 207 101Z', hi: 'M101 80H178L183 82.3H100.2Z', lo: 'M95 98H205L207 101H94Z', ln: [[[126, 81], [122, 98]], [[178, 80], [184, 98]]] },
      gun: { x: 198, y: 92, n: 28, r: 4 }, mant: 'M192 82h8c8 2 12 6 12 10s-4 8-12 10h-6Z',
      E: { x: 54, y: 101, w: 38, grille: [58, 104.5, 28, 6], block: [54, 102, 42, 11], pipe: [49, 105, -1], drum: [47, 95], hump: [[58, 101], [62, 94], [86, 94], [91, 101]] },
      front: [[179, 80.4], [200, 90]], side: [[101, 84, 19, 12], [128, 84, 24, 12], [154, 84, 24, 12]], nose: [[240, 107.8], [257, 113], [244, 122], [234, 114]], cheek: [[214, 101], [246, 109.5], [243, 105.5], [216, 98]],
      skirt: [[72, 111], [222, 111], [216, 128], [78, 128]], C: [140, 80], ant: [99, 88], aim: [166, 80], smoke: [186, 84], space: [[86, 100], [92, 80]], era: [[208, 99.3], [240, 107.8], 5], aps: [120, 80], jam: [107, 80],
      guard: [[228, 111, 256, 119], [38, 121, 48, 113]]
    },
    mediumTank: {
      belt: [[60, 125.5, 9.5], [235, 124.5, 8.5], [205, 136.6, 12], [90, 136.6, 12]], wheels: { r: 12, y: 136.6, x: [90, 117, 147, 176, 205], big: true },
      tub: [[54, 112], [244, 112], [238, 126], [220, 138], [76, 138], [56, 126]],
      hull: { d: 'M44 114 66 94H186L251 111 252 114Z', hi: 'M66 94H186L194 96H64Z', lo: 'M47 111H251L252 114H44Z', ln: [[[106, 94], [98, 111]], [[186, 94], [190, 111]]] },
      rivets: [],
      turret: { d: 'M121 94 113 84 126 68H171L191 79 187 94Z', hi: 'M126 68H171L175 70.3H128L116 85 113 84Z', lo: 'M118.5 91H187.8L187 94H121Z', ln: [[[142, 69], [138, 91]]] },
      gun: { x: 188, y: 81, n: 54, r: 2.7 }, mant: 'M184 72h6a7 9 0 0 1 0 18h-6Z',
      E: { x: 66, y: 94, w: 42, grille: [70, 98.5, 30, 8], block: [64, 97, 42, 15], pipe: [51, 103, -1], drum: [55, 95], hump: [[70, 94], [75, 87], [102, 87], [107, 94]] },
      front: [[188, 94.5], [249, 110.5]], side: [[108, 97, 25, 11], [135, 97, 25, 11], [162, 97, 25, 11]], nose: [[241, 108.4], [259, 113], [246, 122], [236, 114]], cheek: [[146, 72], [170, 72], [184, 80], [182, 89], [142, 89]],
      skirt: [[70, 111], [226, 111], [222, 124], [74, 124]], C: [150, 68], ant: [116, 82], aim: [168, 68], smoke: [172, 74], space: [[105, 93], [105, 74]], era: [[192, 95.5], [240, 108.2], 7], aps: [131, 68], jam: [119, 77],
      guard: [[232, 111, 260, 119], [36, 121, 46, 113]]
    },
    tankDestroyer: {
      belt: [[58, 127, 8.5], [235, 122.5, 10], [210, 139.4, 9.2], [80, 139.4, 9.2]], wheels: { r: 9.2, y: 139.4, x: seq(8, i => 80 + i * 18.57), inter: true },
      tub: [[52, 112], [246, 112], [242, 126], [220, 139], [70, 139], [54, 128]],
      hull: { d: 'M42 114 48 99H206L250 110 252 114Z', hi: 'M48 99H206L214 101H47Z', lo: 'M43 111H251L252 114H42Z', ln: [[[160, 99], [160, 111]], [[206, 99], [206, 111]]] },
      rivets: [],
      turret: { d: 'M52 99 65 65H131L151 82 157 99Z', hi: 'M65 65H131L134.5 68H64Z', lo: 'M53 96H156L157 99H52Z', ln: [[[92, 66], [84, 96]], [[131, 65], [136, 96]]] },
      gun: { x: 150, y: 84, n: 96, r: 3 }, mant: 'M144 75h8c7 2 10 5 10 9s-3 7-10 9h-6Z', lock: [220, 102.5],
      E: { x: 162, y: 99, w: 42, grille: [166, 102.5, 34, 6], block: [160, 100, 46, 13], pipe: [45, 104, -1], drum: [43, 94], hump: [[166, 99], [170, 93.5], [198, 93.5], [203, 99]] },
      front: [[132, 65.8], [151, 82]], side: [[72, 72, 17, 20], [94, 72, 17, 20], [113, 72, 17, 20]], nose: [[242, 108], [259, 113], [246, 122], [236, 114]], cheek: [[208, 99.5], [248, 109.5], [246, 105], [210, 96.5]],
      skirt: [[66, 111], [226, 111], [220, 128], [72, 128]], C: [102, 65], ant: [60, 78], aim: [121, 65], smoke: [139, 72], space: [[46, 87], [54, 66]], era: [[208, 99.5], [244, 108.5], 6], aps: [82, 65], jam: [70, 65],
      guard: [[230, 111, 260, 119], [34, 121, 44, 113]]
    }
  };

  /* tracks and wheels (section 0): heavier links, more bolts, teeth that bite, track guards, golden hubs */
  function track(T, lv) {
    const t = 3.4 + lv * .35;
    let s = lv > 2 ? P('tooth', belt(T.belt, t + .7), 'stroke-width:2.4;stroke-dasharray:2.2 4.6') : '';
    s += P('r', belt(T.belt, t)) + P('lk', belt(T.belt, t / 2), `stroke-width:${q(t - 1.4)};stroke-linecap:butt;stroke-dasharray:${lv ? '1.3 3.3' : '1.1 5.8'}`) + P('in', belt(T.belt, 0));
    return s;
  }
  function wheels(T, lv) {
    const { r, y, x, big, inter } = T.wheels, W = x.map(v => [v, y, r]), ends = T.rhomb ? [] : [T.belt[0], T.belt[1]], hub = Math.max(1.3, r * .24);
    const spokes = c => rings(c.flatMap(([a, b, R]) => seq(6, i => [a + Math.cos(i * 1.047 + .5) * R * .47, b + Math.sin(i * 1.047 + .5) * R * .47, R * .12])));
    let s = '';
    if (T.rollers) s += P('m2', rings(T.rollers.map(v => [v, 119.5, 2.6])));
    if (T.rhomb) return P('m2', rings(W)) + (lv > 1 ? P('m', rings(W.map(([a, b]) => [a, b, 1.2]))) : '') + (lv > 4 ? P('au', rings(W.filter((_, i) => i % 3 === 1).map(([a, b]) => [a, b, 2.2]))) : '');
    s += P('m2', rings(ends.map(([a, b, R]) => [a, b, R - .6]))) + P('b', rings(ends.map(([a, b, R]) => [a, b, R * .62]))) + P('in', spokes(ends)) + P('m', rings(ends.map(([a, b]) => [a, b, 1.8])));
    if (inter) { const back = W.filter((_, i) => i % 2), front = W.filter((_, i) => !(i % 2)); s += P('r', rings(back)) + P('b3', rings(back.map(([a, b, R]) => [a, b, R * .74]))) + P('r', rings(front)) + P('b', rings(front.map(([a, b, R]) => [a, b, R * .74]))); }
    else s += P('r', rings(W)) + P('b', rings(W.map(([a, b, R]) => [a, b, R * (big ? .78 : .7)])));
    if (big) s += P('in', spokes(W));
    s += P('m', rings(W.map(([a, b]) => [a, b, hub])));
    if (lv > 1) s += P('l', rings((inter ? W.filter((_, i) => !(i % 2)) : W).map(([a, b, R]) => [a, b, R * .56])), 'stroke-width:1.5;stroke-dasharray:.1 3.2');
    if (lv > 4) s += P('au', rings(W.concat(ends).map(([a, b]) => [a, b, hub + .5])));
    return s;
  }
  /* the track guards' ends, over the hull's foot (level 4) */
  const guards = (T, lv) => (lv > 3 ? T.guard.map(([a, b, c, d]) => plate([Math.min(a, c), a < c ? b : d], [Math.max(a, c), a < c ? d : b], 2.4, 'b3')).join('') : '');

  const body = B => P('b', B.d) + (B.holes ? P('in', rings(B.holes)) : '') + P('d', B.lo) + P('h', B.hi) + (B.ln.length ? P('l', B.ln.map(l => pts(l, true)).join(''), 'stroke-width:.8') : '');
  const rivets = L => (L.length ? P('l', rings(L.flatMap(([a, b, c, d]) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 9)); return seq(n + 1, i => [a + (c - a) * i / n, b + (d - b) * i / n, .55]); })), 'stroke-width:.9') : '');

  /* the engine itself, on the bare chassis: the hull covers it */
  function motor({ E: { block: [x, y, w, h] } }) {
    const n = 4, c = (w - 8) / n;
    return P('m', rbox(x + 2, y + h * .42, w - 4, h * .5, 2)) + P('m2', seq(n, i => box(x + 5 + i * c, y + h * .1, c - 2, h * .32)).join('')) + P('m', ring([x + 4, y + h * .66, h * .2])) + line('l', [[x + 8, y + h * .68], [x + w - 5, y + h * .68]]);
  }
  /* the engine from outside (section 2): grille and pipe, a silencer, a wider grille, a raised deck, a fuel drum, two
     golden-banded stacks */
  function engine({ E }, lv) {
    const [gx, gy, gw, gh] = E.grille, n = lv > 1 ? 7 : 4, w = lv > 1 ? gw : gw * .62, [px, py, dir] = E.pipe;
    let s = '';
    if (lv > 2) s += poly('b2', E.hump) + line('l', ...seq(5, i => { const f = .18 + i * .16; return [along(E.hump[0], E.hump[3], f), along(E.hump[1], E.hump[2], f)]; }));
    s += P('in', rbox(gx, gy, w, gh, 1)) + P('lm', seq(n, i => `M${q(gx + 2.5 + i * (w - 5) / (n - 1))} ${q(gy + 1.2)}v${q(gh - 2.4)}`).join(''), 'stroke-width:1.3');
    s += P('m2', `M${px + 6} ${py}h${dir * 9}a3 3 0 0 1 -3 -3v-${lv > 4 ? 9 : 4}h3v3h9Z`);
    if (lv > 0) s += P('m', rbox(px - 5, py - 1, 15, 5.6, 2.8)) + line('l', [[px - 1, py - .6], [px - 1, py + 4.2]], [[px + 6, py - .6], [px + 6, py + 4.2]]);
    if (lv > 3) s += P('b3', ring([E.drum[0], E.drum[1], 6.4])) + P('l', ring([E.drum[0], E.drum[1], 4.4])) + P('m', ring([E.drum[0], E.drum[1], 1.3]));
    if (lv > 4) { const [a, b] = [along(E.hump[1], E.hump[2], .3), along(E.hump[1], E.hump[2], .62)]; s += P('m2', [a, b].map(([x, y]) => box(x - 2, y - 8, 4, 9)).join('')) + line('au', ...[a, b].map(([x, y]) => [[x - 2, y - 5.5], [x + 2, y - 5.5]])); }
    return s;
  }
  /* armour (section 3): a plate on the front, plates on the sides, a sloped nose, a second skin on the turret, skirts
     with golden bolts */
  function armour(T, lv) {
    let s = '';
    if (lv > 1) s += P('b2', T.side.map(([x, y, w, h]) => rbox(x, y, w, h, 1)).join('')) + P('l', rings(T.side.flatMap(([x, y, w, h]) => [[x + 2.4, y + 2.4, .6], [x + w - 2.4, y + 2.4, .6], [x + 2.4, y + h - 2.4, .6], [x + w - 2.4, y + h - 2.4, .6]])));
    if (lv > 2) s += poly('b2', T.nose);
    if (lv > 0) s += plate(T.front[0], T.front[1], lv > 2 ? 4.4 : 2.8);
    return s;
  }
  const cheek = (T, lv) => (lv > 3 ? poly('b2', T.cheek) + P('l', rings(T.cheek.map(([x, y], i) => { const c = T.cheek.reduce((a, b) => [a[0] + b[0] / T.cheek.length, a[1] + b[1] / T.cheek.length], [0, 0]); return [...along([x, y], c, .18), .6]; }))) : '');
  function skirt(T, lv) {
    if (lv < 5) return '';
    const [a, b, c, d] = T.skirt, n = 4;
    return poly('b2', T.skirt) + line('l', ...seq(n - 1, i => [along(a, b, (i + 1) / n), along(d, c, (i + 1) / n)])) + P('au', rings(seq(n, i => [...along(along(a, b, (i + .5) / n), along(d, c, (i + .5) / n), .4), 1])));
  }
  /* the cannon (section 1): longer with each level; a thicker sleeve, a fume extractor, a muzzle brake, a double one with
     a golden band */
  function cannon({ gun: { x, y, n, r } }, lv) {
    const L = n + lv * 5, R = r + lv * .12, e = x + L;
    let s = P('m2', rbox(x - 4, y - R, L + 4, 2 * R, 1)) + P('h', box(x, y - R + .5, L - 1, R * .6));
    if (lv > 0) s += P('b', rbox(x + 2, y - R - .9, L * .34, 2 * R + 1.8, 1.2));
    if (lv > 1) s += P('b2', rbox(x + 2, y - R - 1.7, L * .16, 2 * R + 3.4, 1.4));
    if (lv > 2) s += P('m', rbox(x + L * .52, y - R - 1.6, 10, 2 * R + 3.2, 2));
    if (lv > 3) s += P('m2', rbox(e - 2, y - R - 1.8, 8, 2 * R + 3.6, 1.2)) + line('lm', [[e + 1.4, y - R], [e + 1.4, y + R]], [[e + 3.8, y - R], [e + 3.8, y + R]]);
    if (lv > 4) s += P('m2', rbox(e + 6.5, y - R - 2.6, 5.5, 2 * R + 5.2, 1.4)) + line('au', [[x + L * .52 - 3, y - R], [x + L * .52 - 3, y + R]], [[e - 4, y - R], [e - 4, y + R]]);
    return s;
  }
  const mantlet = T => P('b2', T.mant) + (T.lock ? line('l', [[T.lock[0] - 4, T.lock[1]], [T.lock[0], T.gun.y + 2], [T.lock[0] + 4, T.lock[1] + 1.5]]) : '');
  /* the crew's place (section 4): the commander in the hatch, a cupola, its glass, an aerial, a sight, a wide range finder */
  function crew(T, lv) {
    const [x, y] = T.C, up = lv > 0 ? 6 : 2.4, h = y - up;
    let s = '';
    if (lv > 2) s += line('l', [[T.ant[0], T.ant[1]], [T.ant[0] - 7, T.ant[1] - 34]]) + P('m2', box(T.ant[0] - 1.6, T.ant[1] - 3, 3.2, 4)) + P('au', `M${q(T.ant[0] - 7)} ${q(T.ant[1] - 34)}l-9 2.6 9.7 1.8`, 'stroke-width:1.1');
    /* the commander: shoulders, face, a crewman's cap with its earpiece */
    s += P('b3', `M${x - 7.5} ${h + 1}c0-5.5 3-7 7.5-7s7.5 1.5 7.5 7Z`) + P('s', ring([x + .6, h - 9.5, 4.1])) + P('m2', `M${x - 4} ${h - 10}a4.7 4.7 0 0 1 9.2-1.5l-3.6.5-.4 1-1.6 2.6a1.5 1.5 0 0 1-2.8-.6Z`);
    s += P('b3', `M${x - 11} ${h + 1}l-3.5-9 2.6-.8 3.4 9.8Z`);
    if (lv > 0) s += P('b', rbox(x - 10, h, 20, 6.5, 1.5)); else s += P('b', rbox(x - 9, h, 18, 3, 1));
    if (lv > 1) s += P('g', seq(3, i => box(x - 7 + i * 5.3, h + 1.8, 3.6, 2.2)).join(''));
    if (lv > 3) s += P('b2', `M${T.aim[0] - 4} ${T.aim[1]}v-5.5h8.5l1.5 2v3.5Z`) + P('g', box(T.aim[0] + 2.2, T.aim[1] - 4.2, 2.8, 2.6));
    if (lv > 4) s += P('m2', rbox(T.aim[0] - 9, T.aim[1] - 10.5, 20, 4.2, 2)) + P('g', rings([[T.aim[0] - 6, T.aim[1] - 8.4, 1.3], [T.aim[0] + 8, T.aim[1] - 8.4, 1.3]])) + line('au', [[x - 9.5, h + 5.2], [x + 9.5, h + 5.2]]);
    return s;
  }
  /* self-defence, as the office names it: smoke launchers, spaced armour, reactive armour, active protection, an
     anti-drone jammer */
  function shield(T, lv) {
    let s = '';
    if (lv > 1) { const [a, b] = T.space, m = along(a, b, .25), n = along(a, b, .75); s += line('l', [[m[0] + 9, m[1]], m], [[n[0] + 9, n[1]], n]) + plate(a, b, 2.4, 'b3'); }
    if (lv > 2) { const [a, b, n] = T.era; s += seq(n, i => plate(along(a, b, (i + .06) / n), along(a, b, (i + .9) / n), 4.6, 'b')).join(''); }
    if (lv > 0) { const [x, y] = T.smoke; s += P('m2', seq(3, i => `M${q(x - 6 + i * 4.2)} ${q(y + 5 + i * 1.4)}l3.2-7 3 1.3-3.2 7Z`).join('')); }
    if (lv > 3) { const [x, y] = T.aps; s += P('m2', `M${x - 5} ${y}l1.5-7.5h7l2.5 3-1 4.5Z`) + P('g', `M${x + 2.5} ${y - 6.2}l2.3 2.6-.7 2h-2.6Z`); }
    if (lv > 4) { const [x, y] = T.jam; s += P('m2', box(x - 1.2, y - 13, 2.4, 14)) + P('b2', rbox(x - 7, y - 19, 14, 6.5, 1.5)) + line('l', ...seq(4, i => [[x - 5 + i * 3.3, y - 19], [x - 5 + i * 3.3, y - 25 - (i % 2) * 3]])) + P('au', rings(seq(4, i => [x - 5 + i * 3.3, y - 25.5 - (i % 2) * 3, .7]))); }
    return s;
  }
  function tank(T, L) {
    return [
      ['track', 1, 0, [0, 12], track(T, L[0])],
      ['tub', 0, -1, [0, 10], poly('b3', T.tub) + P('l', rings((T.rhomb ? [] : T.wheels.x).map(x => [x, 130, 1.6])))],
      ['wheels', 1, 0, [0, 12], wheels(T, L[0])],
      ['motor', 2, -1, [0, -16], motor(T)],
      ['hull', 3, -1, [0, -16], body(T.hull) + rivets(T.rivets)],
      ['guards', 3, 0, [0, -10], guards(T, L[0])],
      ['engine', 3, 2, [-16, 0], engine(T, L[2])],
      ['skirt', 3, 3, [0, 12], skirt(T, L[3])],
      ['turret', 4, -1, [0, -16], body(T.turret)],
      ['armour', 3, 3, [16, -4], armour(T, L[3])],
      ['cheek', 4, 3, [10, -8], cheek(T, L[3])],
      ['cannon', 4, 1, [24, 0], cannon(T, L[1])],
      ['mantlet', 4, -1, [12, 0], mantlet(T)],
      ['crew', 4, 4, [0, -14], crew(T, L[4])],
      ['shield', 5, 5, [10, -12], shield(T, L[5])]
    ];
  }

  /* ───────── the small-arms kit (#818) ─────────
     The bore runs along BORE. barrel {x, n: length, r, sh: the heat shield, from, to and its foot}; body: the receiver {d, hi, lo, ln};
     port: its ejection port; cap: its rear end [x, y, h]; knob: the charging handle [x, y, how far it hangs]; plate: the side plate; grip and guard: the
     pistol grip and the trigger's guard; stock {d, c: its material, end: the butt's edge, cheek, sling, med: the
     medallion}; fore: the hand guard; wire: a stock of bent steel; sight {x, y: the rear sight, fx: the front one, sx: the
     scope's middle}; mag {x, y, w, h, bend, up, belt}; bipod: its hinge; vents: the holes in a jacket. */
  const BORE = 78;
  const ARMS = {
    boltRifle: {
      barrel: { x: 150, n: 108, r: 2.1, sh: [176, 214, 76] }, stock: { c: 'w', d: 'M25 88 84 82C94 81 99 84 105 84L113 80H224C229 80 229 88 224 88H152L120 92C110 93 105 96 98 98L32 113C29 113 28 111 27.5 109Z', end: [[25, 88], [28.5, 112]], cheek: [44, 86, 38], sling: [62, 106, 206, 88], med: [48, 98] },
      body: { d: 'M108 73H156L160 76V84H108Z', hi: 'M108 73H156L158 75H108Z', lo: 'M108 81.5H160V84H108Z', ln: [[[146, 73], [146, 84]]] }, guard: [120, 91, 15], port: [122, 75, 18, 4], cap: [108, 73.5, 10], knob: [114, 78, 11], plate: [128, 77.5, 26, 5],
      sight: { x: 164, y: 75.5, fx: 250, sx: 136 }, mag: { x: 136, y: 89, w: 17, h: 4, bend: 0 }
    },
    subMachineGun: {
      barrel: { x: 184, n: 58, r: 2.2, sh: [196, 226, 72.6] }, wire: [[108, 80], [52, 84], [50, 108], [58, 108], [62, 96], [112, 88]], stock: { c: 'm2', d: 'M102 75H114V90H102Z', end: [[51, 83], [49, 109]], cheek: [62, 84, 34], sling: [60, 104, 226, 84], med: [56, 96] },
      fore: { c: 'm', d: 'M186 72H232C235 72 235 84 232 84H186Z', vents: [[194, 226, 75.6, 5], [194, 226, 80.4, 5]] },
      body: { d: 'M108 71H186V86H172V89H112L108 86Z', hi: 'M108 71H186V73.5H108Z', lo: 'M108 84H186V86H172V89H112L108 86Z', ln: [[[128, 71], [128, 89]], [[172, 71], [172, 86]]] }, grip: 'M116 88H130L126 113C125 116 115 116 114 113Z', guard: [131, 88, 15], port: [152, 74, 16, 4.5], cap: [108, 72, 15], knob: [140, 76, 7], plate: [130, 81, 36, 5.5],
      sight: { x: 122, y: 71, fx: 230, sx: 142 }, mag: { x: 174, y: 86, w: 12, h: 26, bend: 0 }
    },
    lightMachineGun: {
      barrel: { x: 172, n: 92, r: 3, sh: [184, 220, 75] }, stock: { c: 'w', d: 'M24 82 60 80 104 77V91L78 92C66 94 54 104 44 106L28 107C25 107 24 104 24 101Z', end: [[24, 82], [24.5, 106]], cheek: [36, 81.5, 34], sling: [48, 104, 212, 82], med: [42, 94] },
      body: { d: 'M100 72H168L178 75V88H170L166 92H100Z', hi: 'M100 72H168L174 74H100Z', lo: 'M100 88.5H168.5L166 92H100Z', ln: [[[126, 72], [126, 92]], [[166, 72], [166, 92]]] }, grip: 'M108 91H121L117 114C116 117 106 117 105 114Z', guard: [122, 91, 15], port: [140, 83, 16, 4], cap: [100, 73.5, 17], knob: [150, 78, 8], plate: [128, 76, 32, 5.5],
      carry: [180, 74, 26], sight: { x: 110, y: 72, fx: 254, sx: 112 }, mag: { x: 138, y: 72, w: 17, h: 27, bend: 11, up: true }, bipod: [236, 81]
    },
    assaultRifle: {
      barrel: { x: 166, n: 84, r: 2.1, sh: [172, 208, 71.6] }, stock: { c: 'w', d: 'M27 84 72 78 108 76V90L84 91 33 108C30 109 29 107 28.5 105Z', end: [[27, 84], [29.5, 107]], cheek: [44, 82, 36], sling: [54, 101, 214, 88], med: [46, 94] },
      fore: { c: 'w', d: 'M168 73H214C218 73 218 90 214 90H174L168 88Z', vents: [[178, 210, 76.5, 4]] }, tube: [170, 71, 58],
      body: { d: 'M106 76 112 70H164L170 74V92H106Z', hi: 'M112 70H164L167.5 72.5H109.5Z', lo: 'M106 88.5H170V92H106Z', ln: [[[106, 78], [170, 78]], [[162, 78], [162, 92]]] }, grip: 'M112 91H125L119 115C118 118 107 117 107 113Z', guard: [126, 91, 15], port: [134, 72, 20, 4.5], cap: [106, 78.5, 12.5], knob: [150, 75, 7], plate: [128, 80.5, 28, 6],
      sight: { x: 160, y: 70, fx: 238, sx: 140 }, mag: { x: 143, y: 92, w: 17, h: 24, bend: 10 }
    },
    semiAutoRifle: {
      barrel: { x: 168, n: 100, r: 2.2, sh: [180, 218, 76] }, stock: { c: 'w', d: 'M25 86 82 81C92 80 98 82 106 82H170L176 79H226C230 79 230 90 226 90H172L128 92L118 106C116 110 106 108 107 103L108 95C100 96 96 98 90 100L32 113C29 113.5 28 112 27.5 110Z', end: [[25, 86], [28.5, 112]], cheek: [44, 84.5, 38], sling: [60, 107, 210, 90], med: [48, 97] },
      tube: [226, 84, 22],
      body: { d: 'M112 72H166L172 75V84H112Z', hi: 'M112 72H166L169.5 74H112Z', lo: 'M112 81.5H172V84H112Z', ln: [[[164, 72], [164, 84]]] }, guard: [128, 91, 14], port: [134, 74, 20, 4], cap: [112, 73, 10], knob: [156, 77, 8], plate: [116, 77, 30, 5.5],
      sight: { x: 120, y: 72, fx: 256, sx: 140 }, mag: { x: 144, y: 90, w: 17, h: 13, bend: 2 }
    },
    gpMachineGun: {
      barrel: { x: 182, n: 88, r: 3, sh: [190, 250, 70.6] }, stock: { c: 'm2', d: 'M24 78 70 76 98 74V90L72 92 54 108 26 109C24 109 23 107 23 105Z', end: [[24, 78], [23.5, 108]], cheek: [36, 77.5, 34], sling: [46, 107, 218, 88], med: [42, 93] },
      fore: { c: 'm', d: 'M184 70H254L258 73V86L254 88H184Z', vents: [[196, 250, 76, 7], [196, 250, 82.5, 7]] },
      body: { d: 'M94 70H188V90H174L170 94H94Z', hi: 'M94 70H188V72.5H94Z', lo: 'M94 90H174L170 94H94Z', ln: [[[120, 70], [120, 94]], [[172, 70], [172, 92]]] }, grip: 'M102 93H115L111 116C110 119 100 119 99 116Z', guard: [116, 93, 15], port: [150, 84, 16, 4], cap: [94, 72, 20], knob: [132, 84, 8], plate: [124, 74, 40, 6],
      carry: [192, 71, 26], sight: { x: 106, y: 70, fx: 248, sx: 132 }, mag: { x: 134, y: 97, w: 32, h: 17, belt: true }, bipod: [240, 87]
    }
  };

  /* the barrel (section 0): longer with each level; a flash hider, a heat shield, a compensator with ports, golden bands */
  function barrel({ barrel: { x, n, r, sh } }, lv) {
    const L = n + lv * 3.6, R = r + lv * .14, e = x + L, y = BORE;
    let s = P('m2', rbox(x, y - R, L, 2 * R, .8)) + P('h', box(x, y - R + .4, L - 1, R * .6));
    if (lv > 0) s += P('m', rbox(x + L * .74, y - R - 1.1, 6, 2 * R + 2.2, 1));
    if (lv > 1) s += P('m2', `M${q(e - 1)} ${q(y - R - .6)}l9-1.4v${q(2 * R + 4)}l-9-1.4Z`) + line('lm', [[e + 2, y - R], [e + 6.5, y - R - .4]], [[e + 2, y + R], [e + 6.5, y + R + .4]]);
    if (lv > 3) s += P('m', rbox(e + 6, y - R - 2.6, 9, 2 * R + 5.2, 1.4)) + P('in', [0, 1, 2].map(i => box(e + 7.6 + i * 2.4, y - R - 1, 1.1, 2 * R + 2)).join(''));
    if (lv > 4) s += line('au', ...[.6, .7].map(f => [[x + L * f, y - R], [x + L * f, y + R]]), [[e + 10, y - R - 2.6], [e + 10, y - R - 2.6]], [[e - 3, y - R - .4], [e - 3, y + R + .4]]);
    return s;
  }
  /* the heat shield lies over the hand guard, so it is drawn after it (level 3) */
  const cooling = ({ barrel: { sh: [a, b, y] } }, lv) => (lv < 3 ? '' : P('m', rbox(a, y - 4.6, b - a, 4.6, 2)) + P('in', seq(5, i => rbox(a + 3 + i * (b - a - 6) / 5, y - 3.3, (b - a - 6) / 5 - 2, 2, 1)).join('')));
  function fore(A) {
    let s = '';
    if (A.tube) s += P('m2', rbox(A.tube[0], A.tube[1], A.tube[2], 3.6, 1.6));
    if (A.fore) s += P(A.fore.c, A.fore.d) + A.fore.vents.map(([a, b, y, n]) => P('in', seq(n, i => rbox(a + i * (b - a) / n, y - 1.3, (b - a) / n - 2.6, 2.6, 1.3)).join(''))).join('');
    if (A.carry) { const [x, y, w] = A.carry; s += P('l', `M${x} ${y}v-7h${w * .3}M${x + w * .3} ${y - 9}h${w}`, 'stroke-width:2') + P('w2', rbox(x + w * .3, y - 11.5, w, 4.6, 2.2)); }
    if (A.bipod) { const [x, y] = A.bipod; s += P('m2', `M${x - 2} ${y}l-13 35 -4 0 -1 2.6h8l13-37ZM${x + 1} ${y}l11 35 4 0 1 2.6h-8l-11-37Z`) + P('m', ring([x, y + 1, 3])); }
    return s;
  }
  const frame = A => (A.grip ? P('w2', A.grip) : '') + P('l', `M${A.guard[0]} ${A.guard[1]}c0 9 ${A.guard[2] * .25} 10 ${A.guard[2] * .5} 10s${A.guard[2] * .5}-1 ${A.guard[2] * .5}-10M${A.guard[0] + A.guard[2] * .42} ${A.guard[1]}c2 3 1 5-1 7`, 'stroke-width:1.6') + P('m', A.body.d) + P('d', A.body.lo) + P('h', A.body.hi) + P('l', A.body.ln.map(l => pts(l, true)).join(''), 'stroke-width:.8');
  /* the action (section 1): a charging handle; a cut-open port, a bigger knob, a side plate; a heavy
     rear cap, a selector and its screws; golden engraving */
  function action(A, lv) {
    const [px, py, pw, ph] = A.port, [kx, ky, kn] = A.knob, [sx, sy, sw, sh] = A.plate, R = lv > 1 ? 3.4 : 2.4;
    let s = lv > 0 ? P('in', rbox(px, py, pw, ph, 1)) + P('u', box(px + 3, py + ph * .3, pw * .45, ph * .45)) : line('l', [[px, py + ph], [px + pw, py + ph]]);
    if (lv > 2) s += P('b3', rbox(sx, sy, sw, sh, 1.2));
    if (lv > 3) s += P('m2', rbox(A.cap[0] - 4.5, A.cap[1], 7, A.cap[2], 2)) + P('l', rings([[sx + 2.4, sy + sh / 2, .8], [sx + sw - 2.4, sy + sh / 2, .8]])) + P('m2', ring([sx + sw * .3, sy + sh / 2, 1.8])) + line('l', [[sx + sw * .3, sy + sh / 2], [sx + sw * .3 + 5, sy + sh / 2 - 1.4]]);
    if (lv > 4) s += P('au', `M${q(sx + sw * .5)} ${q(sy + sh / 2)}q${q(sw * .1)}-3 ${q(sw * .2)} 0t${q(sw * .2)} 0`) + line('au', [[sx, sy - 1.4], [sx + sw, sy - 1.4]]);
    return s + P('m2', `M${q(kx - 1.2)} ${ky}l-2 ${kn} 2.4 0 2-${kn}Z`) + P('m', ring([kx - 1.8, ky + kn + 1, R])) + (lv > 1 ? P('l', ring([kx - 1.8, ky + kn + 1, R * .5])) : '');
  }
  /* the sling (section 2, level 4) hangs behind everything */
  function sling({ stock: { sling: [x1, y1, x2, y2] } }, lv) {
    if (lv < 4) return '';
    const d = `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 44} ${x2} ${y2}`;
    return P('l', d, 'stroke-width:4.4') + P('w2', d, 'fill:none;stroke:var(--k-w2);stroke-width:2.6') + P('m', rings([[x1, y1, 2.2], [x2, y2, 2.2]]));
  }
  /* the stock (section 2): a steel butt plate, a cheek rest, a rubber recoil pad, a sling, a golden medallion */
  function butt(A, lv) {
    const S = A.stock, [a, b] = S.end, [cx, cy, cw] = S.cheek;
    let s = '';
    if (A.wire) s += P('wo', pts(A.wire, true)) + P('wi', pts(A.wire, true));
    s += P(S.c, S.d);
    if (lv > 1) s += P(S.c === 'w' ? 'w2' : 'r', `M${cx} ${cy + 1}c2-6 5-6.6 9-6.8l${cw - 12}-2c3 0 4 2 4 5.4Z`);
    if (lv > 0) s += plate(b, a, 2.6, 'm');
    if (lv > 2) s += plate([b[0] - 2.4, b[1]], [a[0] - 2.4, a[1]], 4.6, 'r') + line('l', ...[.25, .5, .75].map(f => { const p = along(a, b, f); return [[p[0] - 6, p[1]], [p[0] - 3.4, p[1]]]; }));
    if (lv > 4) s += P('u', ring([S.med[0], S.med[1], 3.6])) + P('au', ring([S.med[0], S.med[1], 5]));
    return s;
  }
  /* the sight (section 3): a notch and a post; a leaf, a ring with a hood, a scope, a longer one, a large one with
     golden rings */
  function sight({ sight: { x, y, fx, sx } }, lv) {
    let s = P('m2', `M${fx - 3} ${BORE - 2}l1.6-8h2.8l1.6 8Z`);
    if (lv > 1) s += P('l', `M${fx - 4} ${BORE - 9}a4 4.6 0 0 1 8 0`, 'stroke-width:1.5');
    if (lv < 3) {
      s += P('m2', box(x - 4, y - 2.6, 9, 3)) + P('m2', box(x + 2.6, y - 6, 2.2, 4));
      if (lv > 0) s += P('m', `M${x - 1} ${y - 2.6}v-11h6v11h-1.8v-8.5h-2.4v8.5Z`);
      if (lv > 1) s += P('l', ring([x - 5.5, y - 6, 3]), 'stroke-width:1.7') + line('l', [[x - 5.5, y - 3], [x - 5.5, y]]);
      return s;
    }
    const w = [30, 42, 54][lv - 3], r = [2.8, 3.2, 3.6][lv - 3], c = y - 9.5, a = sx - w / 2, b = sx + w / 2;
    s += P('m2', [box(sx - w * .24 - 2, c, 4, y - c + .5), box(sx + w * .2 - 2, c, 4, y - c + .5)].join('')) + P('m2', rbox(a + 5, c - r, w - 10, 2 * r, 1));
    s += P('m2', `M${q(a)} ${q(c - r - 1.4)}h6l3 1.4v${q(2 * r)}l-3 1.4h-6Z`) + P('m2', `M${q(b)} ${q(c - r - 2.6)}h-9l-4 2.6v${q(2 * r)}l4 2.6h9Z`) + P('g', rbox(b - 1.6, c - r - 1.8, 2.6, 2 * r + 3.6, 1.2)) + P('h', box(a + 8, c - r + .7, w - 24, 1.3));
    if (lv > 3) s += P('m', rbox(sx - 3, c - r - 4, 6, 4.4, 1) + rbox(sx - 3.6, c - 2, 7.2, 4, 1));
    if (lv > 4) s += line('au', [[a + 11, c - r], [a + 11, c + r]], [[b - 15, c - r], [b - 15, c + r]], [[b - 5, c - r - 2.6], [b - 5, c + r + 2.6]]);
    return s;
  }
  /* the magazine (section 4): deeper with each level; ribs, a window on its rounds, a second one clamped beside it, a
     golden foot. A belt gun has a box, and a belt that shows more rounds */
  function magazine({ mag: M }, lv) {
    const u = M.up ? -1 : 1, h = M.h + lv * (M.belt ? 1.8 : 2.8), at = (x0, f, g) => [x0 + M.bend * f * f + M.w * g, M.y + u * (h * f)];
    const one = (x0, c) => P(c, `M${[at(x0, 0, 0), at(x0, .5, 0), at(x0, 1, 0), at(x0, 1, 1), at(x0, .5, 1), at(x0, 0, 1)].map(p => q(p[0]) + ' ' + q(p[1])).join('L')}Z`);
    let s = '';
    if (M.belt) {
      const n = 5 + lv, X = i => M.x + M.w + 2 - i * 4.4, Y = i => M.y - 5 - Math.sin(Math.min(1, i / (n - 1)) * 3) * 4;
      if (lv > 3) s += P('b3', rbox(M.x - 9, M.y + 3, M.w, h, 2));
      s += P('b', rbox(M.x, M.y, M.w, h, 2)) + P('l', box(M.x + 3, M.y + 3, M.w - 6, h - 6));
      if (lv > 1) s += line('l', ...seq(3, i => [[M.x + M.w * (i + 1) / 4, M.y + 3], [M.x + M.w * (i + 1) / 4, M.y + h - 3]]));
      if (lv > 2) s += P('u', seq(4, i => rbox(M.x + M.w - 2 + i * 1.6, M.y + 1 + i * 4.4, 9, 3, 1.4)).join(''));
      s += P('u', seq(n, i => rbox(X(i), Y(i), 3, 9, 1.4)).join(''));
      if (lv > 4) s += line('au', [[M.x + 2, M.y + h - 1.6], [M.x + M.w - 2, M.y + h - 1.6]]) + P('au', ring([M.x + M.w / 2, M.y + 1.5, 2]));
      return s;
    }
    if (lv > 3) s += one(M.x + M.w * .62, 'm') + P('m2', box(M.x - 1, M.y + u * h * .45 - 2.5, M.w * 1.62 + 5, 5));
    s += one(M.x, 'm2');
    if (lv > 1 && h > 9) s += line('lm', ...[.24, .76].map(g => [.12, .5, .88].map(f => at(M.x, f, g))));
    if (lv > 2) s += P('u', seq(3, i => { const p = at(M.x, .34 + i * .17, .3); return rbox(p[0], p[1] - 1.1, M.w * .42, Math.min(2.2, h * .1), .8); }).join(''));
    if (lv > 0) { const a = at(M.x, 1, 0), b = at(M.x, 1, 1); s += P('m', rbox(a[0] - 1.4, Math.min(a[1], a[1] + u * 2.6), b[0] - a[0] + 2.8, 2.6, 1)); if (lv > 4) s += line('au', [[a[0] - 1, a[1] + u * 1.3], [b[0] + 1, a[1] + u * 1.3]]); }
    return s;
  }
  /* the soldier (section 5, self-defence): a field cap; a steel helmet, body armour, night vision, a camouflage suit, an
     exo-shield, as the office names them */
  function soldier(lv) {
    const x = 270, y = 172;
    let s = '';
    if (lv > 4) s += P('m2', `M${x - 25} ${y}v-20l5-9 3 1.6-4 8.4v19ZM${x + 25} ${y}v-20l-5-9-3 1.6 4 8.4v19Z`) + P('m', rings([[x - 21.5, y - 20, 2.6], [x + 21.5, y - 20, 2.6]]));
    s += P('b', `M${x - 21} ${y}v-9c0-7 5-11 12-12.5l5-2.5h8l5 2.5c7 1.5 12 5.5 12 12.5v9Z`) + P('s', `M${x - 4.5} ${y - 29}h9v6l-4.5 3.5-4.5-3.5Z`) + P('s', `M${x - 7.5} ${y - 41}c0-9 15-9 15 0v5c0 5-3.5 9.5-7.5 9.5s-7.5-4.5-7.5-9.5Z`);
    if (lv > 3) s += P('b3', `M${x - 19} ${y - 9}c3-4 6-1 8-4s5 0 4 3-5 2-6 5-6 1-6-4ZM${x + 9} ${y - 15}c4-1 9 1 9 4s-4 1-5 4-6-1-4-8ZM${x + 12} ${y - 3}c3-2 6 0 7 3h-8Z`, 'stroke-width:.5') + P('b2', `M${x - 16} ${y - 2}c2-2 5-1 5 2h-6ZM${x + 5} ${y - 19}c3-1 4 1 3 2.6s-4 0-3-2.6Z`, 'stroke-width:.5');
    if (lv > 1) s += P('b3', `M${x - 11.5} ${y}v-17l4-2 2.5 6h10l2.5-6 4 2v17Z`) + P('b2', [rbox(x - 9.5, y - 8, 5.5, 7, 1), rbox(x - 2.7, y - 8, 5.4, 7, 1), rbox(x + 4, y - 8, 5.5, 7, 1)].join(''));
    s += P('l', `M${x - 4} ${y - 38}h.8M${x + 3.2} ${y - 38}h.8M${x - 2} ${y - 31.5}q2 1 4 0`, 'stroke-width:1.4');
    if (lv < 1) s += P('b3', `M${x - 9} ${y - 42.5}l1.5-6.5c5-2.5 10-2.5 15 0l1.5 6.5c-6-1.6-12-1.6-18 0Z`) + P('b', `M${x - 9} ${y - 42.5}c6-1.6 12-1.6 18 0l1 2.4c-6-1.8-14-1.8-20 0Z`);
    else s += P('l', `M${x - 8} ${y - 39}q.5 9 5 12M${x + 8} ${y - 39}q-.5 9-5 12`) + P(lv > 3 ? 'b2' : 'b', `M${x - 12} ${y - 40}c-.5-3 1-3.5 1.5-5 1-6 5.5-9 10.5-9s9.5 3 10.5 9c.5 1.5 2 2 1.5 5-7-2-17-2-24 0Z`) + P('h', `M${x - 7} ${y - 47}c2-4 6-5 9-4.5-3 .5-6 2-7.5 5Z`);
    if (lv > 3) s += P('b3', `M${x - 9} ${y - 46}c2-3 5-3 5 0s-5 3-5 0ZM${x + 1} ${y - 50}c3-1 6 1 5 3s-6 0-5-3Z`, 'stroke-width:.5');
    if (lv > 2) s += P('m2', `M${x - 2} ${y - 48}h4v5h-4ZM${x - 7.5} ${y - 42.5}h6.5v6h-6.5ZM${x + 1} ${y - 42.5}h6.5v6h-6.5Z`) + P('g', rings([[x - 4.2, y - 39.5, 2], [x + 4.2, y - 39.5, 2]]));
    if (lv > 4) s += P('e', `M${x} ${y - 60}l25 9v24c0 14-10 22-25 27-15-5-25-13-25-27v-24Z`) + P('au', `M${x - 25} ${y - 51}l25-9 25 9`) + P('au', ring([x, y - 13, 2.4]));
    return s;
  }
  function arm(A, L) {
    return [
      ['sling', 2, 2, [0, 16], sling(A, L[2])],
      ['magazine', 4, 4, [0, A.mag.up ? -20 : 20], magazine(A, L[4])],
      ['stock', 2, 2, [-20, 0], butt(A, L[2])],
      ['barrel', 0, 0, [24, 0], barrel(A, L[0])],
      ['fore', 0, -1, [14, 0], fore(A)],
      ['shield', 0, 0, [0, -10], cooling(A, L[0])],
      ['frame', 1, -1, [0, -14], frame(A)],
      ['action', 1, 1, [0, -10], action(A, L[1])],
      ['sight', 3, 3, [0, -14], sight(A, L[3])],
      ['soldier', 5, 5, [0, 14], soldier(L[5])]
    ];
  }

  /* ── a model's drawing ── */
  const has = id => Object.prototype.hasOwnProperty.call(TANKS, id) || Object.prototype.hasOwnProperty.call(ARMS, id);
  const levels = sec => seq(6, i => Math.max(0, Math.min(LEVELS, (sec && sec[i]) | 0)));
  function parts(id, sec) {
    if (!has(id)) return [];
    const L = levels(sec);
    return (TANKS[id] ? tank(TANKS[id], L) : arm(ARMS[id], L)).filter(x => x[4]).map(([k, p, s, d, svg]) => ({ k, p, s, d, svg }));
  }
  function model(id, { sec, done = PHASES, held = done >= PHASES, now: at = -1, was = null, n = 0, alone = false } = {}) {
    const now = parts(id, sec).filter(x => !alone || x.k !== 'soldier'), old = was ? new Map(parts(id, was.sec).map(x => [x.k, x])) : null;
    const on = (p, d, h) => (p >= PHASES ? h : p < d);
    return now.map(x => {
      const there = on(x.p, done, held);
      if (!there && x.p >= PHASES) return '';
      const o = old && old.get(x.k), before = old && o && on(x.p, was.done, was.held !== undefined ? was.held : was.done >= PHASES), moved = old && there && (!before || o.svg !== x.svg);
      const draw = moved ? x.svg.replace(/<path class="k-(?!lk|tooth)/g, m => m.replace('<path', '<path pathLength="1"')) : x.svg;
      return (moved && before ? `<g class="out" aria-hidden="true">${o.svg}</g>` : '')
        + `<g class="cak-p ${there ? 'done' : x.p === at ? 'todo now' : 'todo'}${moved ? ' in' + (n % 2 ? ' n1' : '') : ''}" data-k="${x.k}" data-p="${x.p}"${moved ? ` style="--dx:${x.d[0]}px;--dy:${x.d[1]}px"` : ''}>${draw}</g>`;
    }).join('');
  }
  /* where a model stands in the sheet, and the part of it a small picture shows */
  const floor = id => (TANKS[id] ? GROUND : 172);
  const view = id => (TANKS[id] ? '28 30 268 128' : '14 20 292 139');
  function back(id) {
    const y = floor(id), f = v => `style="fill:var(--k-${v})"`;
    return `<rect width="320" height="${y}" ${f('sky')}/><rect y="${y - 34}" width="320" height="34" ${f('sky2')}/><rect y="${y}" width="320" height="${200 - y}" ${f('fl')}/><rect y="${y}" width="320" height="1.4" ${f('fl2')}/>`
      + (TANKS[id] ? `<ellipse cx="150" cy="${y + 3}" rx="112" ry="4.5" fill="#000" fill-opacity=".22"/>` : `<ellipse cx="270" cy="${y + 1}" rx="27" ry="3" fill="#000" fill-opacity=".22"/>`);
  }
  function muzzle(id, sec) {
    const lv = levels(sec)[TANKS[id] ? 1 : 0], G = TANKS[id] && TANKS[id].gun, B = !G && ARMS[id] && ARMS[id].barrel;
    if (G) return [q(G.x + G.n + lv * 5 + [0, 0, 0, 0, 6, 12][lv]), G.y];
    return B ? [q(B.x + B.n + lv * 3.6 + [0, 0, 8, 8, 15, 15][lv]), BORE] : null;
  }
  return { GROUND, SELF, TANKS, ARMS, has, parts, model, belt, back, view, floor, muzzle };
};

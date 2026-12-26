/* ───────── Citadel Ares: the kits of parts (#817 tanks, #818 small arms; docs/ca-kits.md; ideas 65, 68 and 122; a lazy
   page) ─────────
   Every model of the Design Bureau is drawn here, put together from a kit of parts for its workshop: a tank from tracks,
   wheels, hull, turret, gun and crew, a small arm from barrel, action, stock, sight and magazine. A model is a few numbers
   (TANKS, ARMS): where its parts sit and what shape they have. The functions under them draw the part, each at six levels,
   as drawn to gold. A part is a solid (solid, tube, can, roll): its outline from the side drawn out into the depth, so its
   top and its front show, each face lit by the way it looks.
     parts(id, sec)   the drawing as a list, back to front: {k, p, s, d, svg}. k is the part's name; p the design phase
                      that draws it (0 to 4; 5: there once the model is held); s the section whose level changes it (0 to
                      4, 5 self-defence), or -1 for a part no level changes; d where it slides in from.
     model(id, o)     the same as groups for a page's own SVG. o.sec: the six levels; o.done: how many phases are drawn
                      (the rest is dashed), o.now: the one under way; o.held: whether the nation holds it; o.was {sec,
                      done, held}: what was shown before, so only what changed moves, o.n: which change it is; o.alone:
                      a small arm without its soldier.
     small(id, o)     the same for a small picture, kept once on the page and pointed at.
     back(id)         the scene behind a painted model: a proving ground, or the armoury's wall. paper(id): a blueprint's.
     muzzle(id, sec)  where its shot leaves.
   A level changes the parts of its own section and nothing else: test/ca-kits.test.mjs holds the kits to that.
   Every model faces right, inside 320 by 200, a tank's tracks round GROUND, so a battle (#834) can use the same drawings,
   turned round for the other side. Two looks share the one geometry, by the class on the SVG: cak-bp, white lines on
   blueprint blue, and cak-pt, painted, by day in the light theme and by night in the dark one. Colours are the variables
   --k-*, light and shade are mixed into them, so another army's colours are a few variables on its SVG. Nothing here is a
   player's text. */
(window.EdictumLazy || (window.EdictumLazy = {})).cakit = function (G) {
  'use strict';
  const {} = G; // the kits need nothing of the game's
  const GROUND = 152, LEVELS = 5, SELF = 5, PHASES = 5;

  /* ── the two looks ── */
  const LIGHT = '--k-o:#1c2119;--k-b:#76834f;--k-b2:#84925c;--k-b3:#5b6740;--k-c:#4c5636;--k-tk:#77736b;--k-m:#a9b1b4;--k-m2:#5d666b;--k-gm:#59636a;--k-r:#33373a;--k-in:#1b1f1d;--k-g:#a5dbe8;--k-w:#a4683a;--k-w2:#7b4b2a;--k-s:#d6a37e;--k-h:#4a3527;--k-un:#7c7b52;--k-lh:#6b4a31;--k-u:#d2a13c;--k-au:#f0bb35;--k-md:#8a7350;--k-y:#fff3bf;'
    + '--k-sky:#a9cbdc;--k-sky2:#f4e7cd;--k-sun:#fff6d8;--k-hl1:#9fb5b6;--k-hl2:#7f9a86;--k-hl3:#5f7c5c;--k-fl:#b7a779;--k-fl2:#8f8257;--k-wl:#8c5f3d;--k-wl2:#5e3b25;--k-ft:#33584c;--k-ft2:#1c3a31;--k-cl:rgb(255 255 255/.42);--k-star:transparent;--k-moon:#fffbe9';
  const DARK = '--k-o:#0a0e0b;--k-b:#6d7a4a;--k-b2:#7b8956;--k-b3:#525d3a;--k-c:#414a2f;--k-tk:#6a675f;--k-m:#a3acb0;--k-m2:#566067;--k-gm:#525c64;--k-r:#25292b;--k-in:#0e1211;--k-g:#8fd6e8;--k-w:#965d33;--k-w2:#6c4124;--k-s:#c5946f;--k-h:#3c2a1f;--k-un:#6b6b48;--k-lh:#5b3e28;--k-u:#c7973a;--k-au:#f2c14a;--k-md:#5d4d36;--k-y:#ffe9a0;'
    + '--k-sky:#0f2233;--k-sky2:#35566b;--k-sun:#cfe3ee;--k-hl1:#2b4557;--k-hl2:#1f3440;--k-hl3:#16272c;--k-fl:#3a3f35;--k-fl2:#1f2521;--k-wl:#4c3323;--k-wl2:#2c1c13;--k-ft:#24443b;--k-ft2:#12261f;--k-cl:rgb(150 180 200/.16);--k-star:rgb(235 244 255/.8);--k-moon:#e9f1f5';
  const CSS = `:root{${LIGHT}}:root[data-theme="dark"]{${DARK}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${DARK}}}
.cak-pt{--lt:#fff0c4;--dk:#0b1a26}.cak-bp{--lt:#a9d2ff;--dk:#08182f}
.cak .u1{--t:var(--lt) 6%}.cak .u2{--t:var(--lt) 12%}.cak .u3{--t:var(--lt) 19%}.cak .u4{--t:var(--lt) 27%}.cak .u5{--t:var(--lt) 35%}.cak .u6{--t:var(--lt) 44%}
.cak .d1{--t:var(--dk) 10%}.cak .d2{--t:var(--dk) 20%}.cak .d3{--t:var(--dk) 30%}.cak .d4{--t:var(--dk) 40%}.cak .d5{--t:var(--dk) 50%}.cak .d6{--t:var(--dk) 60%}
.cak path{stroke-linejoin:round;stroke-linecap:round;stroke-width:.6}
.cak-pt :is(.k-b,.k-b2,.k-b3,.k-tk,.k-m,.k-m2,.k-gm,.k-r,.k-in,.k-g,.k-w,.k-w2,.k-s,.k-h,.k-un,.k-lh,.k-u){stroke:var(--k-o);stroke-opacity:.72}
${['b', 'b2', 'b3', 'tk', 'm', 'm2', 'gm', 'r', 'in', 'g', 'w', 'w2', 's', 'h', 'un', 'lh', 'u'].map(c => `.cak-pt .k-${c}{fill:color-mix(in srgb,var(--k-${c}),var(--t,#fff 0%))}`).join('')}
.cak-pt .k-y{fill:var(--k-y);stroke:var(--k-o);stroke-opacity:.6}.cak-pt .k-c{fill:var(--k-c);fill-opacity:.62}
.cak-pt .k-ed{fill:none;stroke:var(--k-o);stroke-opacity:.6}.cak-pt .k-hl{fill:none;stroke:#fff6d6;stroke-opacity:.5}
.cak-pt :is(.k-sm,.k-aw){fill:none;stroke:var(--k-o);stroke-opacity:.62}.cak-pt .k-sl{fill:none;stroke:#fff6d6;stroke-opacity:.22;stroke-width:.5}
.cak-pt .k-bt{fill:var(--k-o);fill-opacity:.55}.cak-pt .k-bh{fill:#fff6d6;fill-opacity:.6}.cak-pt .k-gl{fill:none;stroke:var(--k-m2);stroke-width:1.3}
.cak-pt .k-lk{fill:none;stroke:var(--k-o);stroke-opacity:.7}.cak-pt .k-gp{fill:none;stroke:#fff6d6;stroke-opacity:.2}.cak-pt .k-gp2{fill:none;stroke:color-mix(in srgb,var(--k-tk),#fff6d6 14%);stroke-width:1.3}
.cak-pt .k-hk{fill:none;stroke:var(--k-m2);stroke-width:1.5}.cak-pt .k-rp{fill:none;stroke:color-mix(in srgb,var(--k-m2),#14181a 35%);stroke-width:1.4}.cak-pt .k-st2{fill:none;stroke:var(--k-m2);stroke-width:1.6}
.cak-pt .k-ch{fill:none;stroke:#cfd2c4;stroke-opacity:.7;stroke-width:.8}.cak-pt .k-st{fill:none;stroke:#2a2214;stroke-opacity:.2;stroke-width:1.1}

.cak-pt :is(.k-tr,.k-s1,.k-s2,.k-s3,.k-gn,.k-sp,.k-fl,.k-fm,.k-ag,.k-hx,.k-wo,.k-wi,.k-wh){fill:none}.cak-pt .k-tr{stroke:color-mix(in srgb,var(--k-gm),#101416 30%);stroke-width:1.9}
.cak-pt .k-s1{stroke:var(--k-o);stroke-width:5;stroke-opacity:.85}.cak-pt .k-s2{stroke:var(--k-w2);stroke-width:3.6}.cak-pt .k-s3{stroke:#fff6d6;stroke-opacity:.4;stroke-width:.6;stroke-dasharray:1.6 1.8}
.cak-pt .k-gn{stroke:#2a1408;stroke-opacity:.3;stroke-width:.55}.cak-pt .k-sp{stroke:var(--k-h);stroke-width:1.7}.cak-pt .k-fl{stroke:var(--k-h);stroke-width:1.2}.cak-pt .k-fm{stroke:#6e3a26;stroke-opacity:.75;stroke-width:.8}
.cak-pt .k-fs{fill:#5a2a18;fill-opacity:.22}.cak-pt .k-ey{fill:#fbf6ee;stroke:var(--k-h);stroke-width:.5}.cak-pt .k-nv{fill:url(#cak-nv)}.cak-pt .k-cy{fill:none;stroke:color-mix(in srgb,var(--k-gm),#fff 26%);stroke-width:2}.cak-pt .k-ag{stroke:var(--k-au);stroke-width:1}
.cak-pt .k-e{fill:var(--k-g);fill-opacity:.2;stroke:var(--k-g);stroke-width:1}.cak-pt .k-hx{stroke:var(--k-g);stroke-opacity:.55;stroke-width:.6}
.cak-pt .k-wo{stroke:var(--k-o);stroke-width:4.8}.cak-pt .k-wi{stroke:var(--k-gm);stroke-width:3.6}.cak-pt .k-wh{stroke:#fff6d6;stroke-opacity:.5;stroke-width:.8}
${[['gv'], ['gc'], ['gx'], ['gr'], ['gt'], ['ga'], ['mu'], ['gs'], ['gw'], ['gz'], ['so']].map(([c]) => `.cak-pt .k-${c}{fill:url(#cak-${c})}`).join('')}
.cak-bp :is(.k-b,.k-b2,.k-b3,.k-tk,.k-m,.k-m2,.k-gm,.k-r,.k-in,.k-g,.k-w,.k-w2,.k-s,.k-h,.k-un,.k-lh,.k-u,.k-y){fill:color-mix(in srgb,#1a4270,var(--t,#fff 0%));stroke:#e3effc;stroke-width:.7}.cak-bp .k-in{fill:#10305a}
.cak-bp :is(.k-ed,.k-aw,.k-hk,.k-rp,.k-st2,.k-cy){fill:none;stroke:#e3effc;stroke-width:.7}.cak-bp :is(.k-sm,.k-lk,.k-gl,.k-bt){fill:none;stroke:#e3effc;stroke-opacity:.6;stroke-width:.5}
.cak-bp :is(.k-tr,.k-s1,.k-sp,.k-fl,.k-fm,.k-ag,.k-e,.k-hx,.k-ey){fill:none;stroke:#e3effc;stroke-width:.7}.cak-bp .k-nv{fill:#8fe6b0}.cak-bp .k-hx{stroke-opacity:.5}.cak-bp .k-tr{stroke-width:1.4}
.cak-bp .k-wo{fill:none;stroke:#e3effc;stroke-width:4.6}.cak-bp .k-wi{fill:none;stroke:#1a4270;stroke-width:3.2}.cak-bp .todo .k-wo{stroke-width:1}.cak-bp .todo .k-wi{display:none}
.cak-bp :is(.k-s2,.k-s3,.k-gn,.k-wh,.k-fs,.k-c,.k-hl,.k-sl,.k-bh,.k-gp,.k-gp2,.k-ch,.k-st,.k-gv,.k-gc,.k-gx,.k-gr,.k-gt,.k-ga,.k-mu,.k-gs,.k-gw,.k-gz,.k-so){display:none}
.cak .k-au{fill:none;stroke:var(--k-au);stroke-width:1.5}.cak-bp .k-au{stroke:#ffd76a}
.cak .n{stroke:none}.cak-hang{filter:drop-shadow(1.6px 4px 2.6px rgb(0 0 0/.42))}
.cak-bp .todo{opacity:.5}.cak-bp .todo.now{opacity:.95}.cak-bp .todo *{fill:none!important;stroke-dasharray:3 2.4}.cak-bp .todo :is(.k-lk,.k-gl,.k-sm,.k-bt,.k-tk){display:none}.cak-bp .todo .k-tk:not(.n){display:inline}
.cak .out{opacity:0}
.cak .in{animation:cak-in-a .6s cubic-bezier(.2,.8,.3,1) both}.cak .in.n1{animation-name:cak-in-b}.cak .out{animation:cak-out .3s both}
.cak-bp .in{animation-name:cak-fade-a}.cak-bp .in.n1{animation-name:cak-fade-b}
.cak-bp .in [pathLength]{stroke-dasharray:1;animation:cak-draw-a 1.1s ease-out both}.cak-bp .in.n1 [pathLength]{animation-name:cak-draw-b}
.cak-roll{animation:cak-roll 1s cubic-bezier(.2,.8,.3,1) both}.cak-kick>.cak-p:not([data-k=soldier]){animation:cak-kick .5s ease-out .15s}
.cak-flash{opacity:0;animation:cak-flash .32s linear .15s}
@keyframes cak-in-a{from{opacity:0;transform:translate(var(--dx,0),var(--dy,0))}}@keyframes cak-in-b{from{opacity:0;transform:translate(var(--dx,0),var(--dy,0))}}
@keyframes cak-fade-a{from{opacity:0}}@keyframes cak-fade-b{from{opacity:0}}@keyframes cak-out{from{opacity:1}}
@keyframes cak-draw-a{from{stroke-dashoffset:1;fill-opacity:0}}@keyframes cak-draw-b{from{stroke-dashoffset:1;fill-opacity:0}}
@keyframes cak-roll{from{opacity:0;transform:translateX(-56px)}30%{opacity:1}}
@keyframes cak-kick{0%,100%{transform:none}25%{transform:translateX(-7px)}}@keyframes cak-flash{0%,70%{opacity:1}100%{opacity:0}}
:root[data-motion="reduce"] :is(.cak,.cak *){animation:none!important}
@media (prefers-reduced-motion:reduce){.cak,.cak *{animation:none!important}}`;
  /* light and shade over any colour, and the scenes' skies: once on the page, for every drawing on it */
  const stops = s => s.split(' ').map(v => { const [o, c, a = 1] = v.split('/'); return `<stop offset="${o}" ${c.startsWith('k-') ? `style="stop-color:var(--${c});stop-opacity:${a}"` : `stop-color="${c}" stop-opacity="${a}"`}/>`; }).join('');
  const lin = (id, s, v = 'x2="0" y2="1"') => `<linearGradient id="cak-${id}" ${v}>${stops(s)}</linearGradient>`, rad = (id, s, v = '') => `<radialGradient id="cak-${id}" ${v}>${stops(s)}</radialGradient>`;
  const W = '#fff3cf', B = '#081018';
  const DEFS = lin('gv', `0/${W}/.24 .38/${W}/0 .6/${B}/0 1/${B}/.42`) + lin('gc', `0/${B}/.25 .1/${W}/.05 .3/${W}/.62 .5/${W}/.05 .8/${B}/.5 1/${B}/.3`) + lin('gx', `0/${B}/.3 .3/${W}/.4 .55/${B}/.05 1/${B}/.5`, 'x2="1" y2="0"')
    + rad('gr', `0/${W}/.12 .55/${B}/.05 1/${B}/.55`, 'cx=".42" cy=".36" r=".68"') + rad('gt', `0/${W}/.4 .45/${W}/0 1/${B}/.55`, 'cx=".34" cy=".2" r=".95"') + lin('ga', `0/${B}/.75 1/${B}/0`) + lin('mu', '.45/k-md/0 1/k-md/.72')
    + rad('gs', `0/${B}/.5 .6/${B}/.28 1/${B}/0`) + lin('gw', `0/${W}/.1 .22/${W}/.42 .5/${B}/0 1/${B}/.55`) + lin('gz', '0/#fff/.75 .45/#fff/.1 1/#fff/0', 'x2="1" y2="1"') + rad('pa', '0/#7fb4ee/.3 1/#7fb4ee/0', 'cx=".45" cy=".5" r=".7"') + rad('nv', '0/#e9ffe0/1 .5/#7dfb9a/1 1/#1f7a45/1', 'cx=".4" cy=".4"') + lin('sk', '0/k-sky/1 .62/k-sky2/1') + rad('su', '0/k-sun/.95 .25/k-sun/.5 1/k-sun/0') + lin('gd', '0/k-fl/1 1/k-fl2/1') + rad('du', '0/k-fl/.75 1/k-fl/0') + lin('wl', '0/k-wl/1 1/k-wl2/1') + lin('ft', '0/k-ft/1 1/k-ft2/1') + rad('la', `0/${W}/.42 .5/${W}/.1 1/${B}/.4`, 'cx=".42" cy=".2" r=".85"') + rad('so', '0/#3a3a38/.5 1/#3a3a38/0');
  /* both are looked for at every drawing, and put back should they be gone */
  function ready() {
    if (typeof document === 'undefined' || !document.head) return;
    if (!document.getElementById('cak-css')) document.head.insertAdjacentHTML('beforeend', `<style id="cak-css">${CSS}</style>`);
    if (document.body && !document.getElementById('cak-defs')) document.body.insertAdjacentHTML('beforeend', `<svg id="cak-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${DEFS}</defs></svg>`);
  }
  ready();

  /* ── the pen ── */
  const q = v => Math.round(v * 10) / 10;
  const P = (c, d, w) => (d ? `<path class="k-${c}" d="${d}"${w ? ` style="${w}"` : ''}/>` : '');
  /* an outline through points: the first where it stands, the others as steps, written short */
  const num = v => String(v).replace(/^(-?)0\./, '$1.');
  const pts = (l, open) => { let [x, y] = l[0].map(q), s = `M${x} ${y}`; l.slice(1).forEach(([a, b], i) => { a = q(a); b = q(b); const u = num(q(a - x)), v = num(q(b - y)); s += (i ? (u[0] === '-' ? '' : ' ') : 'l') + u + (v[0] === '-' ? '' : ' ') + v; x = a; y = b; }); return s + (open ? '' : 'Z'); };
  const poly = (c, l) => P(c, pts(l));
  const line = (c, ...l) => P(c, l.map(s => pts(s, true)).join(''));
  const ell = (x, y, a, b) => `M${q(x - a)} ${q(y)}a${q(a)} ${q(b)} 0 1 0 ${q(2 * a)} 0a${q(a)} ${q(b)} 0 1 0 ${q(-2 * a)} 0Z`;
  const ring = ([x, y, r]) => ell(x, y, r, r);
  const rings = l => l.map(ring).join('');
  /* a box with round corners: r on every corner */
  const rbox = (x, y, w, h, r = .8) => { const e = Math.min(r, w / 2, h / 2), a = (dx, dy) => `a${q(e)} ${q(e)} 0 0 1 ${q(dx)} ${q(dy)}`;
    return `M${q(x + e)} ${q(y)}h${q(w - 2 * e)}${a(e, e)}v${q(h - 2 * e)}${a(-e, e)}h${q(2 * e - w)}${a(-e, -e)}v${q(2 * e - h)}${a(e, -e)}Z`; };
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const along = ([ax, ay], [bx, by], f) => [ax + (bx - ax) * f, ay + (by - ay) * f];
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  /* the same scratches every time: chance from a fixed seed */
  const dice = s => { let v = s * 7919 + 17; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
  /* an outline in capitals (M, L, H, V, C) as points, clockwise */
  function flat(d) {
    const l = []; let x = 0, y = 0, c = 'L', n = [];
    for (const [t] of d.matchAll(/[A-Z]|-?[\d.]+/g)) {
      if (/[A-Z]/.test(t)) { c = t; n = []; continue; }
      n.push(+t);
      if (c === 'H') x = n.pop(); else if (c === 'V') y = n.pop();
      else if (c === 'C') { if (n.length < 6) continue; const [a, b, e, f, g, h] = n; for (let i = 1; i < 5; i++) { const u = i / 5, v = 1 - u; l.push([v * v * v * x + 3 * v * v * u * a + 3 * v * u * u * e + u * u * u * g, v * v * v * y + 3 * v * v * u * b + 3 * v * u * u * f + u * u * u * h]); } x = g; y = h; }
      else { if (n.length < 2) continue; [x, y] = n; }
      n = []; l.push([x, y]);
    }
    return cw(l);
  }
  const cw = l => (l.reduce((s, [a, b], i) => { const [e, f] = l[(i + 1) % l.length]; return s + a * f - e * b; }, 0) < 0 ? [...l].reverse() : l);
  /* the top and the foot of an outline at x */
  function scan(p, x) {
    let a = Infinity, b = -Infinity;
    p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if (ax !== bx && (ax - x) * (bx - x) <= 0) { const y = ay + (by - ay) * (x - ax) / (bx - ax); a = Math.min(a, y); b = Math.max(b, y); } });
    return b > a ? [a, b] : null;
  }

  /* ── solids. A model is seen from its side, a little from the front and from above: what lies deeper sits further right
     and higher. Depth z runs from 0, the near side, to 1, the far one; .5, the middle, is where the numbers stand ── */
  let VX = 34, VY = -17;
  const at = ([x, y], z) => [x + (z - .5) * VX, y + (z - .5) * VY];
  const put = (z, l) => l.map(p => at(p, z));
  /* the light comes from the upper left: a face's tone, by the way it looks. u1 to u6 lighter, d1 to d6 darker */
  const tone = v => { const n = Math.max(-6, Math.min(6, Math.round(v))); return n ? (n > 0 ? ' u' : ' d') + Math.abs(n) : ''; };
  const lit = (nx, ny) => (ny < 0 ? -ny * 4.4 : -ny * 5) - nx * 4;
  /* a profile drawn out from depth z0 to z1 (each a number, or a function of the point, for a side that leans in): the
     faces that look up or forward, then the near side with its shade, its seams and its lit edge */
  function solid(p, z0, z1, m, { t = 0, g = 'gv', hl = true } = {}) {
    const f = z => (typeof z === 'function' ? z : () => z), n = p.length, N = p.map(v => at(v, f(z0)(v))), F = p.map(v => at(v, f(z1)(v)));
    const E = p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % n], D = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / D, ny = (ax - bx) / D; return { nx, ny, on: nx * VX + ny * VY > .4 }; });
    const by = new Map(), ed = [], up = [];
    E.forEach((e, i) => {
      const j = (i + 1) % n, k = (i + n - 1) % n, h = E[k];
      if (e.on) { const c = tone(lit(e.nx, e.ny) + t); by.set(c, (by.get(c) || '') + pts([N[i], N[j], F[j], F[i]])); ed.push([F[i], F[j]]); }
      if (e.on !== h.on || (e.on && e.nx * h.nx + e.ny * h.ny < .9)) ed.push([N[i], F[i]]);
      if (e.ny < -.25) up.push([N[i], N[j]]);
    });
    return [...by].map(([c, d]) => P(m + ' n' + c, d)).join('') + P(m + tone(t), pts(N)) + (g ? P(g, pts(N)) : '') + line('ed', ...ed) + (hl && up.length ? line('hl', ...up) : '');
  }
  /* drawings of the same make beside each other, as one: their paths joined shade by shade. What is shaded by its own
     outline (a disc) stays apart */
  function weave(l) {
    const out = [], R = /<path class="([^"]*)" d="([^"]*)"\/>/g;
    l.filter(Boolean).forEach(s => { let i = 0; for (const [, c, d] of s.matchAll(R)) { let j = i; while (j < out.length && (out[j][0] !== c || c === 'k-gr')) j++; if (j < out.length) { out[j][1] += d; i = j + 1; } else { out.splice(i, 0, [c, d]); i++; } } });
    return out.map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('');
  }
  /* a plate laid on the outside (the right hand) of a slope from a to b, t thick, as a profile */
  const slab = ([ax, ay], [bx, by], t) => { const D = Math.hypot(bx - ax, by - ay), nx = (by - ay) / D * t, ny = (ax - bx) / D * t; return [[ax + nx, ay + ny], [bx + nx, by + ny], [bx, by], [ax, ay]]; };
  /* round things. tube: lying along the drawing; its front end shows. can: standing. roll: lying across, its near end shows */
  function tube(x0, x1, y, r, m, { z = .5, t = 0, r1 = r, end = t + 1 } = {}) {
    const [a, b] = at([x0, y], z), c = a + x1 - x0, d = `M${q(a)} ${q(b - r)}L${q(c)} ${q(b - r1)}A${q(r1 * .4)} ${q(r1)} 0 0 1 ${q(c)} ${q(b + r1)}L${q(a)} ${q(b + r)}A${q(r * .4)} ${q(r)} 0 0 1 ${q(a)} ${q(b - r)}Z`;
    return P(m + tone(t), d) + P('gc', d) + P(m + tone(end), ell(c, b, r1 * .4, r1));
  }
  function can(x, y, r, h, m, { z = .5, t = 0, k = .3 } = {}) {
    const [a, b] = at([x, y], z), e = r * k, d = `M${q(a - r)} ${q(b - h)}V${q(b)}A${q(r)} ${q(e)} 0 0 0 ${q(a + r)} ${q(b)}V${q(b - h)}Z`;
    return P(m + tone(t), d) + P('gx', d) + P(m + tone(t + 3), ell(a, b - h, r, e));
  }
  function roll(x, y, r, z0, z1, m, { t = 0 } = {}) {
    const [a, b] = at([x, y], z0), [c, d] = at([x, y], z1), D = Math.hypot(VX, VY), ux = -VY / D * r, uy = VX / D * r, s = `M${q(a - ux)} ${q(b - uy)}L${q(c - ux)} ${q(d - uy)}A${q(r)} ${q(r)} 0 0 1 ${q(c + ux)} ${q(d + uy)}L${q(a + ux)} ${q(b + uy)}Z`;
    return P(m + tone(t), s) + P('gv', s) + P(m + tone(t + 1), ring([a, b, r])) + P('gr', ring([a, b, r]));
  }
  /* bolts and rivets: a head and the light on it */
  const bolts = (l, z = 0, r = .8) => { const c = put(z, l); return P('bt', rings(c.map(([x, y]) => [x, y, r]))) + P('bh', rings(c.map(([x, y]) => [x - r * .3, y - r * .35, r * .45]))); };
  /* paint in two greens: bands down a side and over its top, never past its outline */
  function camo(p, z0, z1, L) {
    const Z = z => (typeof z === 'function' ? z : () => z), a = Z(z0), b = Z(z1), d = [];
    for (const [x, w, lean] of L) {
      const edge = (o, s) => seq(6, i => { const f = i / 5, u = x + o + lean * f + Math.sin(x + f * 6 + s) * 2.2, r = scan(p, u); return r && [u, r[0] + (r[1] - r[0]) * f]; }).filter(Boolean);
      const l = edge(0, 0), r = edge(w, 2); if (l.length < 6 || r.length < 6) continue;
      d.push(pts(l.concat(r.reverse()).map(v => at(v, a(v)))));
      const tl = l[0], tr = r[r.length - 1], cut = (u, e) => { const s = scan(p, u); return s ? [u, s[0]] : e; }, mid = [cut(tr[0] + 3, tr), cut(tl[0] - 2, tl)], half = v => (a(v) + b(v)) / 2;
      d.push(pts([at(tl, a(tl)), at(tr, a(tr)), at(mid[0], half(mid[0])), at(cut(tr[0] - 2, tr), b(tr)), at(cut(tl[0] + 2, tl), b(tl)), at(mid[1], half(mid[1]))]));
    }
    return P('c', d.join(''));
  }
  /* wear: paint chipped off the upper edge, and streaks the rain left */
  function wear(p, z, seed, n = 9) {
    const R = dice(seed), xs = p.map(v => v[0]), a = Math.min(...xs) + 3, b = Math.max(...xs) - 3, ch = [], st = [], Z = typeof z === 'function' ? z : () => z;
    for (let i = 0; i < n; i++) { const x = a + R() * (b - a), s = scan(p, x), e = scan(p, x + 1.6 + R() * 1.6); if (!s || !e || s[1] - s[0] < 6) continue;
      const u = [x, s[0] + .9], v = [x + 1.6 + R() * 1.4, e[0] + .9]; ch.push([at(u, Z(u)), at(v, Z(v))]);
      const g = [x + 3, s[0] + 2 + R() * 3], h = [x + 3, Math.min(s[1] - 1, g[1] + 3 + R() * 7)]; if (scan(p, x + 3)) st.push([at(g, Z(g)), at(h, Z(h))]); }
    return (st.length ? line('st', ...st) : '') + (ch.length ? line('ch', ...ch) : '');
  }

  /* ───────── the tank kit (#817) ─────────
     belt: the circles the track runs round, clockwise from the rear top. wheels {r, y, x[]}; rollers: the small wheels
     that carry the track's top run. tub: the chassis between the tracks. hull and turret: the bodies' outlines, low: the
     side plate under the hull, ln: their seams; lean: how deep the turret's side stands at its foot and at its roof. mant:
     the gun's shield, x from and to, y from and to. gun {x, y, n: length, r: half its height}. E: the engine: its grille,
     its block, its pipe, its fuel drum and its raised deck. front: the slope that takes the extra plate; side, nose,
     cheek, skirt: where more armour goes. C: the commander's hatch. ant: the aerial. aim: the sight. smoke, space, era,
     aps, jam: self-defence. guard: the track guards' ends. camo: its bands, x, width and lean. */
  const NEAR = [0, .23], FAR = [.77, 1];
  const TANKS = {
    landship: {
      belt: [[96, 92, 9], [214, 87, 10], [246, 105, 9], [206, 140.5, 8], [104, 140.5, 8], [60, 118, 10]], rhomb: true,
      wheels: { r: 3.4, y: 145, x: seq(12, i => 108 + i * 8.9) }, tub: 'M66 114 97 82H216L247 99 206 140H104Z',
      hull: 'M74 117 101 94H211L234 105 203 134H107Z', ln: [[[126, 93.5], [126, 134]], [[196, 93.5], [196, 134]], [[87, 104.5], [126, 104.5]]], rivets: [[78, 115, 101, 95.6], [105, 95.6, 210, 95.6], [130, 132.5, 194, 132.5], [100, 128, 108, 132.5], [203, 131, 229, 106]],
      cab: 'M168 88 175 68H204L215 88Z', turret: 'M134 100H170L186 106V120L172 127H134Z', lean: [-.2, -.17], tln: [[[170, 101], [170, 126]]],
      gun: { x: 188, y: 113, n: 32, r: 2.6, z: -.1 }, mant: [181, 188, 106.5, 119.5],
      E: { grille: [90, 106.5, 30, 9], block: [84, 100, 44, 28], pipe: [118, 76, 1], drum: [66, 95], hump: [[98, 86], [103, 75], [133, 73.5], [139, 84]] },
      front: [[204, 68], [215, 88]], side: [[90, 119, 32, 8], [198, 100, 22, 11], [198, 114, 17, 9]], nose: [[212, 88], [249, 101], [256, 107], [250, 116], [212, 96]], cheek: [[137, 103], [167, 103], [167, 123], [137, 123]],
      skirt: [[92, 96.5], [130, 96.5], [130, 103.5], [84, 103.5]], C: [189, 68], ant: [172, 78], aim: [200, 68], smoke: [212, 82], space: [112, 127, 90, 6.6], era: [[218, 89], [244, 99], 3], aps: [160, 80.5], jam: [139, 80.5],
      guard: [[222, 80, 258, 98], [47, 108, 60, 100]], camo: [[104, 17, -10], [150, 20, -14], [212, 14, -12]]
    },
    cavalryTank: {
      belt: [[64, 126, 8.5], [232, 125, 8], [204, 136, 12.6], [92, 136, 12.6]], wheels: { r: 12.6, y: 136, x: [92, 120, 148, 176, 204], big: true }, tub: 'M58 112H240L236 126 220 142H78L60 126Z',
      hull: 'M50 114 60 99H188L248 110 246 115H50Z', ln: [[[104, 99.5], [101, 113]], [[186, 99.5], [186, 113]]], rivets: [[108, 102, 182, 102]],
      turret: 'M114 99 119 84 131 77H163L180 87 183 99Z', lean: [.14, .26], tln: [[[135, 78], [132, 98]]],
      gun: { x: 186, y: 90, n: 44, r: 2.1 }, mant: [178, 187, 83.5, 96.5],
      E: { grille: [66, 103.5, 30, 6.5], block: [62, 100, 44, 13], pipe: [55, 104, -1], drum: [52, 95], hump: [[66, 99], [71, 92], [98, 92], [104, 99]] },
      front: [[190, 99.4], [246, 109.7]], side: [[107, 102, 24, 9], [133, 102, 24, 9], [159, 102, 24, 9]], nose: [[240, 108], [254, 113], [242, 122], [234, 114]], cheek: [[139, 81], [161, 81], [172, 89], [173, 95], [136, 95]],
      skirt: [[72, 114], [224, 114], [219, 123], [78, 123]], C: [148, 77], ant: [118, 85], aim: [166, 79], smoke: [166, 86], space: [[107, 98], [112, 82]], era: [[192, 99.8], [242, 109], 6], aps: [129, 78], jam: [121, 83],
      guard: [[230, 111, 254, 119], [42, 120, 52, 113]], camo: [[76, 20, -8], [136, 22, -10], [196, 16, -8]], tcamo: [[124, 12, -5], [152, 15, 6]]
    },
    infantryTank: {
      belt: [[62, 126, 9.5], [244, 124, 9], [222, 142.6, 6], [82, 142.6, 6]], wheels: { r: 6, y: 142.6, x: seq(10, i => 82 + i * 15.55) }, tub: 'M56 112H248L244 126 228 146H76L58 128Z',
      hull: 'M46 113 52 91H206L213 97 252 104 257 113Z', low: 'M66 113H238L230 135H76Z', holes: seq(5, i => [88 + i * 32, 124, 5]), ln: [[[206, 92], [206, 112]]], lln: seq(5, i => [[104 + i * 32, 114], [104 + i * 32, 134]]), rivets: [[58, 94.5, 202, 94.5], [214, 100, 250, 106.4], [80, 117, 226, 117]],
      turret: 'M116 91C113 74 122 63 142 62H168C184 63 192 75 191 91Z', lean: [.1, .34], tln: [], cast: true,
      gun: { x: 194, y: 79, n: 25, r: 3.1 }, mant: [184, 195, 70, 88],
      E: { grille: [58, 97.5, 38, 9], block: [54, 93, 52, 19], pipe: [49, 98, -1], drum: [46, 86], hump: [[60, 91], [65, 84], [98, 84], [104, 91]] },
      front: [[213, 97], [252, 104]], side: [[108, 97, 29, 13], [139, 97, 29, 13], [170, 97, 29, 13]], nose: [[246, 102.5], [264, 110], [251, 122], [242, 113]], cheek: [[146, 68], [168, 68], [180, 75], [181, 86], [145, 86]],
      skirt: [[60, 113], [246, 113], [238, 130], [70, 130]], C: [150, 62], ant: [118, 82], aim: [170, 63], smoke: [176, 73], space: [[109, 90], [112, 69]], era: [[215, 97.4], [250, 103.6], 5], aps: [131, 64], jam: [122, 72],
      guard: [[242, 111, 264, 119], [36, 120, 46, 112]], camo: [[62, 20, -7], [120, 24, -9], [182, 18, -8]], tcamo: [[128, 14, -6], [160, 14, 6]]
    },
    assaultGun: {
      belt: [[60, 128, 8.5], [232, 124, 9.5], [206, 139, 9.6], [86, 139, 9.6]], wheels: { r: 9.6, y: 139, x: seq(6, i => 86 + i * 24) }, rollers: [98, 146, 194], tub: 'M54 112H242L238 126 218 143H74L56 128Z',
      hull: 'M46 115 52 101H214L250 110 251 115Z', ln: [[[96, 101.5], [96, 114]], [[214, 101.5], [214, 114]]], rivets: [[100, 111.5, 210, 111.5]],
      turret: 'M94 101 101 80H178L200 90 207 101Z', lean: [.03, .14], tln: [[[126, 81], [123, 100]], [[178, 81], [184, 100]]],
      gun: { x: 210, y: 92, n: 20, r: 4.1 }, mant: [194, 211, 83, 101],
      E: { grille: [58, 104.5, 30, 6.5], block: [54, 102, 42, 11], pipe: [49, 105, -1], drum: [46, 96], hump: [[58, 101], [62, 94], [86, 94], [91, 101]] },
      front: [[179, 80.4], [200, 90]], side: [[101, 85, 20, 13], [129, 85, 23, 13], [155, 85, 23, 13]], nose: [[242, 107.8], [259, 113], [246, 122], [236, 114]], cheek: [[186, 84], [200, 90.5], [206, 99.5], [186, 99.5]],
      skirt: [[70, 114], [224, 114], [217, 128], [78, 128]], C: [138, 80], ant: [100, 88], aim: [164, 80], smoke: [184, 87], space: [[86, 100], [92, 80]], era: [[216, 101.6], [246, 109.2], 4], aps: [120, 80], jam: [108, 80],
      guard: [[230, 111, 258, 119], [36, 121, 46, 113]], camo: [[62, 18, -6], [128, 22, -8], [206, 14, -6]], tcamo: [[110, 16, -8], [156, 18, -9]]
    },
    mediumTank: {
      belt: [[60, 125.5, 9.5], [235, 124.5, 8.5], [205, 136.6, 12], [90, 136.6, 12]], wheels: { r: 12, y: 136.6, x: [90, 118.8, 147.5, 176.2, 205], big: true }, tub: 'M54 112H244L238 126 220 142H76L56 126Z',
      hull: 'M44 115 66 94H186L253 111 253 115Z', ln: [[[106, 94.5], [98, 114]], [[186, 94.5], [190, 114]]], rivets: [],
      turret: 'M121 94 112 84 126 68H171L191 79 187 94Z', lean: [.12, .27], tln: [[[143, 69], [139, 93]]],
      gun: { x: 196, y: 81, n: 46, r: 2.8 }, mant: [186, 197, 73, 90],
      E: { grille: [70, 98.5, 28, 9], block: [64, 97, 42, 15], pipe: [51, 103, -1], drum: [54, 96], hump: [[70, 94], [75, 87], [102, 87], [107, 94]] },
      front: [[188, 94.5], [251, 110.5]], side: [[108, 97.5, 25, 13], [135, 97.5, 25, 13], [162, 97.5, 25, 13]], nose: [[243, 108.4], [261, 113], [248, 122], [238, 114]], cheek: [[147, 72], [170, 72], [184, 80], [182, 89.5], [143, 89.5]],
      skirt: [[68, 114], [228, 114], [223, 125], [74, 125]], C: [149, 68], ant: [117, 80], aim: [168, 68], smoke: [174, 77], space: [[105, 93], [105, 74]], era: [[192, 95.5], [246, 109.2], 6], aps: [131, 68], jam: [120, 76],
      guard: [[234, 111, 262, 119], [34, 121, 44, 113]], camo: [[72, 20, -12], [130, 24, -10], [194, 16, -4]], tcamo: [[128, 14, -8], [160, 16, 6]]
    },
    tankDestroyer: {
      belt: [[58, 127, 8.5], [235, 122.5, 10], [210, 139.4, 9.2], [80, 139.4, 9.2]], wheels: { r: 9.2, y: 139.4, x: seq(8, i => 80 + i * 18.57), inter: true }, tub: 'M52 112H246L242 126 220 143H70L54 128Z',
      hull: 'M42 115 48 99H206L252 110 253 115Z', ln: [[[160, 99.5], [160, 114]], [[206, 99.5], [206, 114]]], rivets: [],
      turret: 'M52 99 65 65H131L151 82 157 99Z', lean: [.04, .2], tln: [[[92, 66], [84, 98]], [[131, 66], [137, 98]]],
      gun: { x: 160, y: 84, n: 86, r: 3 }, mant: [146, 161, 75.5, 92.5], lock: [220, 102.5],
      E: { grille: [166, 103, 32, 6.5], block: [160, 100, 46, 13], pipe: [45, 104, -1], drum: [42, 95], hump: [[166, 99], [170, 93.5], [198, 93.5], [203, 99]] },
      front: [[132, 65.8], [151, 82]], side: [[72, 73, 17, 20], [94, 73, 17, 20], [113, 73, 16, 20]], nose: [[244, 108], [261, 113], [248, 122], [238, 114]], cheek: [[136, 73], [149, 83], [155, 97], [139, 97]],
      skirt: [[64, 114], [228, 114], [221, 128], [72, 128]], C: [102, 65], ant: [62, 80], aim: [121, 65], smoke: [140, 76], space: [[46, 87], [54, 66]], era: [[210, 100], [248, 109.2], 5], aps: [82, 65], jam: [72, 65],
      guard: [[232, 111, 262, 119], [32, 121, 42, 113]], camo: [[60, 18, -5], [118, 20, -7], [178, 18, -6], [222, 12, -4]], tcamo: [[76, 18, -10], [118, 14, -6]]
    }
  };
  for (const T of Object.values(TANKS)) for (const k of ['tub', 'hull', 'low', 'turret', 'cab']) if (T[k]) T[k] = flat(T[k]);

  /* a belt stretched round circles named clockwise, g further out, as points at even steps with the way each looks: along
     the circles' common outer tangents and round the arcs between */
  function belt(C, g, step) {
    const n = C.length, T = C.map(([ax, ay, ar], i) => {
      const [bx, by, br] = C[(i + 1) % n], D = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / D, dy = (by - ay) / D, s = (ar - br) / D, c = Math.sqrt(1 - s * s), nx = s * dx + c * dy, ny = s * dy - c * dx;
      return { a: [ax + (ar + g) * nx, ay + (ar + g) * ny], b: [bx + (br + g) * nx, by + (br + g) * ny], nx, ny };
    }), run = [];
    T.forEach((t, i) => {
      const u = T[(i + 1) % n], [cx, cy, r] = C[(i + 1) % n], w = Math.atan2(t.ny, t.nx); let e = Math.atan2(u.ny, u.nx) - w; if (e < 0) e += 2 * Math.PI;
      run.push([Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), f => [...along(t.a, t.b, f), t.nx, t.ny]], [e * (r + g), f => { const v = w + e * f, x = Math.cos(v), y = Math.sin(v); return [cx + x * (r + g), cy + y * (r + g), x, y]; }]);
    });
    const all = run.reduce((s, r) => s + r[0], 0), N = Math.round(all / step), out = []; let i = 0, gone = 0;
    for (let k = 0; k < N; k++) { const w = k * all / N; while (w > gone + run[i][0]) gone += run[i++][0]; out.push(run[i][1]((w - gone) / run[i][0])); }
    return out;
  }
  /* a track (section 0), z0 to z1: its links one by one where they look up or forward, then its near edge: closer links
     with pins, grips that stand out */
  function track(T, lv, [z0, z1], near) {
    const t = 3.4 + lv * .3, S = belt(T.belt, t, lv ? 5.6 : 7.6), n = S.length, inn = belt(T.belt, 0, 9), by = new Map(), grip = []; let under = '';
    S.forEach((a, i) => {
      const b = S[(i + 1) % n]; if ((a[2] + b[2]) * VX + (a[3] + b[3]) * VY < 4) return;
      under += pts([at(a, z0), at(b, z0), at(b, z1), at(a, z1)]);
      const e = along(a, b, .8), c = tone(lit(a[2], a[3]) + (lv > 1 ? .6 : 0)); by.set(c, (by.get(c) || '') + pts([at(a, z0), at(e, z0), at(e, z1), at(a, z1)]));
      const o = lv > 2 ? 1.5 : .5, m = along(a, b, .4), r = [m[0] + a[2] * o, m[1] + a[3] * o]; if (a[2] * VX + a[3] * VY > 9) grip.push([at(r, z0 + .02), at(r, z1 - .02)]);
    });
    const out = put(z0, S), hole = put(z0, inn).reverse();
    let s = (near ? '' : P('r d3', pts(out)) + P('in n', pts(hole))) + P('r n d3', under) + [...by].map(([c, d]) => P('tk n' + c, d)).join('') + line(lv > 2 ? 'gp2' : 'gp', ...grip);
    if (!near) return s;
    if (lv > 2) s += P('tk n d1', S.map((a, i) => { const b = S[(i + 1) % n], c = along(a, b, .15), d = along(a, b, .65), o = 1.7; return pts(put(z0, [c, [c[0] + a[2] * o, c[1] + a[3] * o], [d[0] + a[2] * o, d[1] + a[3] * o], d])); }).join(''));
    s += P('in', pts(hole)) + P('tk d1', pts(out) + pts(hole)) + P('lk', S.map(a => pts(put(z0, [[a[0], a[1]], [a[0] - a[2] * t, a[1] - a[3] * t]]), true)).join(''));
    if (lv) s += P('m n', rings(put(z0, S.map((a, i) => { const b = along(a, S[(i + 1) % n], .5); return [b[0] - a[2] * t * .5, b[1] - a[3] * t * .5]; })).map(([x, y]) => [x, y, .75])));
    return s + P('mu', pts(out) + pts(hole));
  }
  /* the wheels (section 0): a rubber tyre, a dished disc, its hub; bolts, golden hubs */
  function wheels(T, lv) {
    const { r, y, x, big, inter } = T.wheels, W = x.map(v => [...at([v, y], 0), r]);
    const wheel = ([a, b, R], c, holes, tyre = .8) => P('r', ring([a, b, R])) + P(c + ' u1', ring([a, b, R * tyre])) + P(c + ' n d2', ring([a + .3, b + .3, R * tyre * .84])) + P('gr', ring([a, b, R * tyre * .84]))
      + (holes ? P('in n', rings(seq(6, i => [a + Math.cos(i * 1.047 + .5) * R * .49, b + Math.sin(i * 1.047 + .5) * R * .49, R * .125]))) : '')
      + (lv > 1 ? P('bh', rings(seq(8, i => [a + Math.cos(i * .785) * R * tyre * .7, b + Math.sin(i * .785) * R * tyre * .7, R > 8 ? .65 : .5]))) : '')
      + P(c + ' u2', ring([a, b, Math.max(1.6, R * .3)])) + P(lv > 4 ? 'u' : 'm', ring([a, b, Math.max(1, R * .17)])) + P('hl', `M${q(a - R * .62)} ${q(b - R * .42)}A${q(R * .75)} ${q(R * .75)} 0 0 1 ${q(a + R * .2)} ${q(b - R * .72)}`);
    if (T.rhomb) return P('in', pts(put(-.01, cw([[98, 138.5], [212, 138.5], [207, 149], [103, 149]])))) + P('r', rings(W)) + P('m2 u1', rings(W.map(([a, b, R]) => [a, b, R * .66]))) + (lv > 1 ? P('bh', rings(W.map(([a, b]) => [a, b, 1]))) : '') + (lv > 4 ? P('au', rings(W.filter((_, i) => i % 3 === 1).map(([a, b]) => [a, b, 2.1]))) : '');
    const ends = [T.belt[0], T.belt[1]].map(([a, b, R]) => [...at([a, b], 0), R - .4]);
    let s = T.rollers ? P('m2', rings(T.rollers.map(v => [...at([v, 119.5], 0), 2.8]))) : '';
    s += weave(ends.map(([a, b, R]) => P('m2 d1', seq(12, i => { const g = i * .5236, h = [Math.cos(g) * R, Math.sin(g) * R]; return ring([a + h[0], b + h[1], 1.1]); }).join('')) + wheel([a, b, R], 'b', true, .86)));
    s += (inter ? weave(W.filter((_, i) => i % 2).map(w => wheel(w, 'b3', false, .76))) + weave(W.filter((_, i) => !(i % 2)).map(w => wheel(w, 'b', false, .76))) : weave(W.map(w => wheel(w, 'b', big, big ? .8 : .72))));
    return s;
  }
  /* the chassis between the tracks, with the arms its wheels hang on */
  const tub = T => solid(T.tub, .2, .8, 'b3', { t: -2, g: '' }) + (T.rhomb ? '' : P('m2 d2', T.wheels.x.map(x => pts(put(.02, [[x - 1.6, T.wheels.y + 1], [x - 9, 119], [x - 5.5, 118], [x + 2, T.wheels.y - 1]]))).join('')));
  const seams = (l, z) => (l && l.length ? P('sm', l.map(s => pts(s.map(p => at(p, typeof z === 'function' ? z(p) : z)), true)).join('')) + P('sl', l.map(s => pts(s.map(p => at([p[0] + .8, p[1]], typeof z === 'function' ? z(p) : z)), true)).join('')) : '');
  const studs = (L, z) => (L.length ? bolts(L.flatMap(([a, b, c, d]) => { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 9)); return seq(n + 1, i => [a + (c - a) * i / n, b + (d - b) * i / n]); }), z, .75) : '');
  /* the hull: its shadow on the wheels, its body, and what every tank carries: tools, a tow rope, lamps, hooks, a visor */
  function hull(T) {
    const H = T.hull, z = T.rhomb ? [.02, .2] : [0, 1], foot = Math.max(...H.map(p => p[1])), xs = H.map(p => p[0]), a = Math.min(...xs), b = Math.max(...xs);
    if (T.rhomb) { const in0 = pts(put(0, belt(T.belt, -1.2, 9).map(([x, y]) => [x, Math.min(y, 139)]))); return P('b3', in0) + P('gv', in0) + solid(H, -.03, .02, 'b') + camo(H, -.02, .03, T.camo) + studs(T.rivets, -.02) + seams(T.ln, -.02) + wear(H, -.02, 5, 12); }
    let s = P('ga', pts(put(0, rect(a + 10, foot, b - a - 22, 14))));
    if (T.low) s += solid(T.low, 0, .03, 'b', { t: -1 }) + P('in', rings(T.holes.map(([x, y, r]) => [...at([x, y], 0), r]))) + P('hl', T.holes.map(([x, y, r]) => { const [u, v] = at([x, y], 0); return `M${q(u - r + .6)} ${q(v + 1.5)}A${r - .5} ${r - .5} 0 0 0 ${q(u + r - .6)} ${q(v + 1.5)}`; }).join('')) + seams(T.lln, 0);
    s += solid(H, z[0], z[1], 'b') + camo(H, 0, 1, T.camo) + seams(T.ln, 0) + studs(T.rivets, 0) + wear(H, 0, a + b, 14);
    /* on the slope of the front: the driver's visor, lamps, hooks */
    const [f, g] = T.front[0][1] > 90 ? T.front : [T.era[0], T.era[1]], on = (u, w) => at(along(f, g, u), w);
    s += solid(slab(along(f, g, .1), along(f, g, .3), 2.6), .16, .4, 'b2') + P('g', pts([on(.31, .19), on(.31, .37), on(.36, .37), on(.36, .19)]));
    for (const w of [.1, .9]) { const [x, y] = on(.82, w); s += P('m2', ell(x - .6, y - 3.4, 2.6, 3)) + P('y', ell(x + .5, y - 3.4, 1.9, 2.5)); }
    const [nx, ny] = g; s += P('hk', [.3, .7].map(w => { const [x, y] = at([nx + 1, ny + 4], w); return `M${q(x - 2)} ${q(y)}a2.2 2.2 0 1 0 3.4 .4`; }).join(''));
    return s;
  }
  /* what is strapped to its side: a rope, a shovel, a box: under the side plates of a later level */
  function kitbag(T) {
    if (T.rhomb) return '';
    const y = Math.max(...T.hull.map(p => p[1])) - 5, x = T.side[0][0] < 100 ? 170 : T.side[0][0], f = at([x + 2, y], -.03);
    return P('rp', `M${q(f[0])} ${q(f[1] - .6)}c12 3.4 24 3.4 36 .4s20-1.6 30 1`) + P('hk', ring([f[0] - 1.4, f[1] - .8, 1.5]) + ring([f[0] + 67.4, f[1] + 1, 1.5])) + P('w', rbox(f[0] - 40, f[1] - .6, 22, 1.7, .8)) + P('m2', `M${q(f[0] - 19)} ${q(f[1] - 1.8)}h5.5c2.4 0 3.4 1.2 3.4 2s-1 2-3.4 2h-5.5Z`);
  }
  /* the track guards' ends (section 0, level 4) */
  const guards = (T, lv) => (lv > 3 ? T.guard.map(([a, b, c, d]) => solid(slab([Math.min(a, c), a < c ? b : d], [Math.max(a, c), a < c ? d : b], 2.2), -.02, .24, 'b', { t: -1 })).join('') : '');

  /* the engine itself, on the bare chassis: the hull covers it */
  function motor({ E: { block: [x, y, w, h] } }) {
    const n = 4, c = (w - 8) / n;
    return solid(rect(x + 2, y + h * .4, w - 4, h * .55), .3, .7, 'm2') + seq(n, i => can(x + 5 + i * c + c / 2 - 1, y + h * .4, c * .36, h * .34, 'm', { z: .5 })).join('') + roll(x + 5, y + h * .68, h * .2, .24, .3, 'm') + line('rp', put(.27, [[x + 9, y + h * .7], [x + w - 5, y + h * .7]]));
  }
  /* the engine from outside (section 2): grille and pipe, a silencer, a wider grille, a raised deck, a fuel drum, two
     golden-banded stacks: deck, what stands on top, and engine, the grille in the side */
  function deck(T, lv) {
    const E = T.E, [px, py, dir] = E.pipe, [a0, a1, b1, b0] = E.hump, R = T.rhomb, z = R ? .3 : -.05, [ex, ey] = at([px, py], z), l = R ? [.32, .68] : [.2, .8];
    let s = '';
    if (lv > 3) { const x = E.drum[0] + (R ? 22 : 0), y = E.drum[1] - (R ? 14 : 2); s += roll(x, y, 6.4, R ? .28 : .1, R ? .72 : .9, 'b3', { t: 1 }) + P('sm', [.36, .64].map(k => { const [a, b] = at([x, y], k); return `M${q(a - 2.9)} ${q(b - 5.8)}A6.4 6.4 0 0 1 ${q(a + 6)} ${q(b + 2)}`; }).join('')); }
    if (lv > 2) s += solid(E.hump, l[0], l[1], 'b2') + P('sm', seq(6, i => { const p = along(a1, b1, .14 + i * .144); return pts([at(p, l[0] + .06), at(p, l[1] - .06)], true); }).join('') + seq(5, i => { const f = .18 + i * .16; return pts(put(l[0], [along(a0, b0, f), along(a1, b1, f)]), true); }).join(''));
    else { const y = a0[1] - (R ? 2 : 0); s += P('in n', pts([at([a0[0] + 4, y], l[0]), at([b0[0] - 4, y], l[0]), at([b0[0] - 4, y], l[1]), at([a0[0] + 4, y], l[1])])) + P('gl', seq(7, i => { const x = a0[0] + 7 + i * (b0[0] - a0[0] - 14) / 6; return pts([at([x, y], l[0] + .02), at([x, y], l[1] - .02)], true); }).join('')); }
    s += P('m2', `M${q(ex + 7)} ${q(ey)}h${dir * 9}a3 3 0 0 1 -3 -3v-${lv > 4 ? 9 : 4}h3v3h9Z`) + P('so', ell(ex - 3.5, ey - (lv > 4 ? 14 : 9), 3.4, 2.6));
    if (lv > 0) s += tube(px - 5, px + 12, py + 1.8, 3.2, 'm2', { z, t: 1 }) + P('sm', [px - 1, px + 7].map(x => { const [a, b] = at([x, py + 1.8], z); return `M${q(a)} ${q(b - 3.2)}A1.3 3.2 0 0 1 ${q(a)} ${q(b + 3.2)}`; }).join(''));
    if (lv > 4) for (const k of [.66, .36]) { const [x, y] = along(a1, b1, .36); s += can(x, y, 2.6, 10, 'm2', { z: k, t: 1 }); const [a, b] = at([x, y - 7], k); s += P('au', `M${q(a - 2.6)} ${q(b)}A2.6 .8 0 0 0 ${q(a + 2.6)} ${q(b)}`) + P('in n', ell(a, b - 3, 1.6, .5)); }
    return s;
  }
  function engine(T, lv) {
    const [gx, gy, gw, h] = T.E.grille, w = lv > 1 ? gw : gw * .62, n = lv > 1 ? 8 : 5, [a, b] = at([gx, gy], T.rhomb ? -.03 : 0);
    return P('in', rbox(a, b, w, h, 1)) + P('gl', seq(n, i => `M${q(a + 2.2 + i * (w - 4.4) / (n - 1))} ${q(b + 1)}v${q(h - 2)}`).join('')) + P('hl', `M${q(a + .6)} ${q(b + h + .5)}h${q(w - 1.2)}`);
  }
  /* armour (section 3): a plate on the front, plates on the sides, a sloped nose, a second skin on the turret, skirts
     with golden bolts */
  function armour(T, lv) {
    /* on the hull's side, or on a turret that stands as wide as the hull */
    const z = T.rhomb ? () => -.02 : T.front[0][1] > 90 ? () => 0 : leaning(T), o = v => z(v) - .06; let s = '';
    if (lv > 1) s += weave(T.side.map(([x, y, w, h]) => solid(rect(x, y, w, h), o, z, 'b2') + [y + 2.4, y + h - 2.4].map(v => bolts([[x + 2.4, v], [x + w - 2.4, v]], o([x, v]), .8)).join('')));
    return s;
  }
  function nose(T, lv) {
    let s = '';
    if (lv > 2) { const N = cw(T.nose); s += solid(N, T.rhomb ? .24 : .16, T.rhomb ? .76 : .84, 'b2') + P('sm', [.38, .62].map(z => pts([at(T.nose[0], z), at(T.nose[1], z), at(T.nose[2], z)], true)).join('')); }
    return s;
  }
  function plate(T, lv) {
    if (!lv) return '';
    const t = lv > 2 ? 4 : 2.6, [a, b] = T.front, l = T.rhomb ? [.3, .7] : a[1] < 90 ? [.2, .8] : [.1, .9], S = slab(a, b, t);
    return solid(S, l[0], l[1], 'b2') + P('bt', seq(4, i => [.08, .92].map(f => { const [x, y] = at(along(S[0], S[1], f), l[0] + .06 + i * (l[1] - l[0] - .12) / 3); return ell(x, y, 1, .8); }).join('')).join(''));
  }
  function cheek(T, lv) {
    if (lv < 4) return '';
    const p = cw(T.cheek), z = leaning(T), y = v => z(v) - .05, c = p.reduce((a, b) => [a[0] + b[0] / p.length, a[1] + b[1] / p.length], [0, 0]);
    return solid(p, y, z, 'b2') + weave(p.map(v => bolts([along(v, c, .17)], y(along(v, c, .17)), .8)));
  }
  function skirt(T, lv) {
    if (lv < 5) return '';
    const [a, b, c, d] = T.skirt, n = T.rhomb ? 2 : 5, z = T.rhomb ? -.03 : -.02;
    return weave(seq(n, i => solid([along(a, b, (i + .02) / n), along(a, b, (i + .98) / n), along(d, c, (i + .98) / n), along(d, c, (i + .02) / n)], z - .05, z, 'b2'))) + P('mu', pts(put(z - .05, T.skirt))) + P('u', rings(seq(n, i => [...at(along(along(a, b, (i + .5) / n), along(d, c, (i + .5) / n), .36), z - .05), 1.2])));
  }
  /* how deep the turret's side stands at a height: it leans in towards its roof */
  function leaning(T, far) {
    const ys = T.turret.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys), [f, r] = T.lean;
    return ([, y]) => { const h = Math.max(0, Math.min(1, (b - y) / (b - a))), v = f + (r - f) * (T.cast ? h * h : h); return far ? 1 - v : v; };
  }
  function turret(T) {
    if (T.rhomb) return solid(T.turret, T.lean[0], -.02, 'b') + seams(T.tln, T.lean[0]) + studs([[138, 103, 167, 103], [138, 124, 167, 124]], T.lean[0]) + wear(T.turret, T.lean[0], 9, 6);
    const n = leaning(T), f = leaning(T, true), y = Math.max(...T.turret.map(p => p[1])), xs = T.turret.map(p => p[0]), [cx, cy] = at([(Math.min(...xs) + Math.max(...xs)) / 2, y], .5);
    let s = P('gs', ell(cx + 4, cy + 3, (Math.max(...xs) - Math.min(...xs)) * .56, 11)) + solid(T.turret, n, f, 'b', { g: T.cast ? 'gt' : 'gv' }) + camo(T.turret, n, f, T.tcamo) + seams(T.tln, n) + wear(T.turret, n, xs[0], 8);
    /* lifting hooks, and a port in its side */
    const h = T.turret.find(p => p[1] === Math.min(...T.turret.map(v => v[1]))), k = [(Math.min(...xs) + Math.max(...xs)) / 2 - 13, y - 9];
    s += P('hk', [[h[0] + 5, h[1] + 3.4], [h[0] + 31, h[1] + 3.4]].map(p => { const [a, b] = at(p, n(p)); return `M${q(a - 1.6)} ${q(b)}a1.7 1.9 0 0 1 3.2 0`; }).join(''));
    const [a, b] = at(k, n(k)); return s + P('b d1', rbox(a, b, 7, 4.4, 1.2)) + P('in n', rbox(a + 1.6, b + 1.6, 3.8, 1.2, .6));
  }
  const cab = T => (T.cab ? solid(T.cab, .28, .72, 'b') + P('in', pts([at([207.8, 75], .34), at([207.8, 75], .46), at([210, 79], .46), at([210, 79], .34)]) + pts([at([207.8, 75], .54), at([207.8, 75], .66), at([210, 79], .66), at([210, 79], .54)]) + rbox(...at([184, 74], .28), 8, 2.6, 1)) + studs([[177, 84, 209, 84]], .28) : '');
  /* the gun's shield, and the crutch a long gun rests on */
  function mantlet(T) {
    const [x0, x1, y0, y1] = T.mant, z = T.gun.z || .5, c = (y0 + y1) / 2, h = (y1 - y0) / 2, w = T.rhomb ? .07 : .17;
    const p = [[x0, y0], [x1 - 3, y0 + .6], [x1, y0 + h * .5], [x1, y1 - h * .5], [x1 - 3, y1 - .6], [x0, y1]];
    const l = T.lock ? P('m2', pts(put(.38, [[T.lock[0] - 1, T.lock[1] + 1], [T.lock[0] + 1, T.lock[1] + 1], [T.lock[0] + .8, T.gun.y + 3], [T.lock[0] - .8, T.gun.y + 3]])) + pts(put(.62, [[T.lock[0] - 1, T.lock[1] + 1], [T.lock[0] + 1, T.lock[1] + 1], [T.lock[0] + .8, T.gun.y + 3], [T.lock[0] - .8, T.gun.y + 3]]))) : '';
    return l + solid(p, z - w, z + w, 'b2', { t: -1 }) + P('in n', ell(...at([x1, c], z), T.gun.r * .8, T.gun.r * 1.5));
  }
  /* the cannon (section 1): longer with each level; a thicker sleeve, a second one, a fume extractor, a muzzle brake, a
     double one with golden bands */
  function cannon({ gun: { x, y, n, r, z = .5 } }, lv) {
    const L = n + lv * 5, R = r + lv * .13, e = x + L, o = { z }, bore = (X, b) => P('in n', ell(...at([X, y], z), b * .24, b * .62));
    let s = tube(x - 1, e, y, R + .5, 'b', { ...o, r1: R, t: -1 }) + (lv < 4 ? tube(e - 3.4, e + .6, y, R + .8, 'b3', o) + bore(e + .6, R + .8) : '');
    if (lv > 0) s += tube(x - 1, x + L * .36, y, R + 1.3, 'b', o);
    if (lv > 1) s += tube(x - 1, x + L * .18, y, R + 2.2, 'b2', o);
    if (lv > 2) s += tube(x + L * .52, x + L * .52 + 11, y, R + 1.9, 'b2', o);
    if (lv > 4) s += P('au', [x + L * .52 - 2.5, e - 6].map(X => { const [a, b] = at([X, y], z), h = R + .5; return `M${q(a)} ${q(b - h)}A${q(h * .4)} ${q(h)} 0 0 1 ${q(a)} ${q(b + h)}`; }).join(''));
    const brake = (X, h, w) => { const [a, b] = at([X, y], z); return tube(X, X + w, y, h, 'm2', { z, t: 1 }) + P('in n', rbox(a + w * .28, b - h * .55, w * .2, h * 1.1, .6) + rbox(a + w * .62, b - h * .55, w * .2, h * 1.1, .6)); };
    if (lv > 3) s += brake(e - 2, R + 2, 8) + (lv < 5 ? bore(e + 6, R + 2) : '');
    if (lv > 4) s += brake(e + 6, R + 2.8, 6) + bore(e + 12, R + 2.8);
    return s;
  }
  /* the crew's place (section 4): the commander in the hatch, a cupola, its glass, an aerial, a sight, a wide range finder */
  function crew(T, lv) {
    const [x, y] = T.C, up = lv > 0 ? 6 : 2.2, h = y - up;
    let s = '';
    if (lv > 2) { const a = at(T.ant, .2), b = [a[0] - 6, a[1] - 34]; s += P('m2', rbox(a[0] - 1.6, a[1] - 3, 3.2, 4)) + P('aw', `M${q(a[0])} ${q(a[1] - 2)}Q${q(a[0] - 1)} ${q(a[1] - 20)} ${q(b[0])} ${q(b[1])}`) + P('u', `M${q(b[0])} ${q(b[1])}c-3-.8-5 1.6-9 .4l1.6 2.4-1.2 2.4c4 1 6-1.4 9.4-.6Z`); }
    s += can(x, y, lv > 0 ? 10 : 9.4, up, 'b', { t: 0, k: .34 }) + P('in n', ell(x, h, 7.4, 2.5));
    /* the open lid, then the commander: shoulders, face, a padded helmet with goggles, a microphone */
    s += P('b d2', ell(x - 11.4, h - 5.4, 2.6, 6.6)) + P('b u1', ell(x - 12.2, h - 5.6, 2.4, 6.4));
    const D = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => q(x + +a) + ' ' + q(h + +b)), C = (c, d) => P(c, D(d)), COAT = 'M-9 1C-9.4 -3.4 -8.4 -6.2 -5.6 -7.2L-1.6 -8.8L3.2 -8.8L6 -7.4C8.6 -6.4 9.4 -3.4 9 1C4 2.6 -4 2.6 -9 1Z', HELM = 'M-4.4 -11.6C-6 -17 -3.4 -20.6 1 -20.6C5.4 -20.6 7.4 -17.8 6.6 -14.8L1.8 -14.6L1 -9.8C-1.4 -9 -3.6 -9.4 -4.4 -11.6Z';
    s += C('un', COAT) + C('gx', COAT) + C('sm', 'M-5.6 1.8C-5.2 -1 -5.6 -3 -6.6 -4.6M5.8 1.8C5.6 -1 6 -3 6.8 -4.6M1.6 -6.8L1.8 2') + C('s d2', 'M-1.4 -11L3.2 -11L3.4 -8L1.4 -6.4L-1.8 -8.4Z') + C('un u1', 'M-2.4 -9.4L-3.4 -6.6L.6 -5L1.4 -6.8ZM3.4 -9L4.8 -6.8L2.4 -5L1.4 -6.8Z');
    s += C('s', 'M-2.4 -14C-2 -18 5.4 -18 6.2 -15.4L6.4 -13.8L7.4 -12L6.5 -11.6L6.3 -10C5.6 -8.8 3.6 -8.4 2 -8.8C-.4 -9.4 -2.4 -11.4 -2.4 -14Z') + C('fm', 'M4.6 -10.4L6.2 -10.6M4.2 -13.4L5.4 -13.6') + C('lh', HELM) + C('gt', HELM) + C('sm', 'M-3.6 -16.8C-1 -18.4 3.6 -18.8 6.4 -17') + C('m2', 'M1.4 -18.4L6.6 -18L7 -15.6L1.6 -15.8Z') + C('g n', 'M3.2 -17.6L6.2 -17.4L6.4 -16.2L3.2 -16.3Z') + P('m2', ring([x - .6, h - 12.4, 1.8])) + C('sm', 'M-.4 -11C.4 -9.4 2.6 -8.4 5 -9');
    s += P('b u2', `M${q(x - 10)} ${q(h)}A10 3.4 0 0 0 ${q(x + 10)} ${q(h)}A10.6 3.8 0 0 1 ${q(x - 10)} ${q(h)}Z`);
    if (lv > 1) s += P('g', [[-6.4, 2.1], [-2.2, 3.4], [2.4, 3.4], [6.4, 2.2]].map(([a, b]) => rbox(x + a - 1.6, h + b - .4, 3.2, 1.9, .5)).join(''));
    if (lv > 3) { const [a, b] = T.aim; s += solid([[a - 4, b - 5.5], [a + 3.5, b - 5.5], [a + 5, b - 3.5], [a + 5, b], [a - 4, b]], .56, .74, 'b2') + P('g', pts([at([a + 5, b - 3.2], .59), at([a + 5, b - 3.2], .71), at([a + 5, b - .8], .71), at([a + 5, b - .8], .59)])); }
    if (lv > 4) { const [a, b] = T.aim; s += can(a - 1, b, 1.5, 6.4, 'm2', { z: .5 }) + roll(a - 1, b - 7.6, 2.4, .28, .72, 'b3', { t: 1 }) + P('g', ring([...at([a - 1, b - 7.6], .28), 1.5])) + P('au', `M${q(x - 10)} ${q(h + 5)}A10 3.4 0 0 0 ${q(x + 10)} ${q(h + 5)}`); }
    return s;
  }
  /* self-defence, as the office names it: smoke launchers, spaced armour, reactive armour, active protection, an
     anti-drone jammer */
  function blocks(T, lv) {
    if (lv < 3) return '';
    const [a, b, n] = T.era, w = T.rhomb ? [.3, .5] : [.2, .4, .6, .8].map(v => v - .1), d = T.rhomb ? .19 : .185, l = [];
    for (const z of [...w].reverse()) l.push(weave(seq(n, i => solid(slab(along(a, b, (i + .08) / n), along(a, b, (i + .92) / n), 3.4), z, z + d * .93, 'b2', { g: '' }))));
    return l.join('');
  }
  function shield(T, lv) {
    let s = '';
    if (lv > 1) { if (T.rhomb) { const [x, y, w, h] = T.space; s += solid(rect(x, y, w, h), -.13, -.09, 'b2') + P('sm', seq(8, i => pts(put(-.13, [[x + 6 + i * (w - 12) / 7, y + 1.4], [x + 6 + i * (w - 12) / 7, y + h - 1.4]]), true)).join('')); } else { const [a, b] = T.space, l = [.16, .84], o = slab([a[0] + 4, a[1]], [a[0] + 4 + (b[0] - a[0]) * .7, a[1] + (b[1] - a[1]) * .7], 2.6), m = along(a, b, .25), n = along(a, b, .75); s += line('st2', put(l[0], [[m[0] + 9, m[1]], m]), put(l[0], [[n[0] + 9, n[1]], n])) + solid(cw(o), l[0], l[1], 'b2', { t: -1 }); } }
    if (lv > 0) { const [x, y] = T.smoke, z = T.rhomb ? .24 : T.lean[0] - .02; s += seq(3, i => { const [a, b] = at([x - 7 + i * 4.4, y + 4 + i * 1.3], z), d = `M${q(a)} ${q(b)}l3.4-7.4 3.4 1.5-3.4 7.4Z`; return P('m2 u1', d) + P('gx', d) + P('in', ell(a + 5.1, b - 6.7, 1.9, 1)); }).join(''); }
    if (lv > 3) { const [x, y] = T.aps, p = [[x - 3.6, y - 8], [x + 3, y - 8], [x + 5.4, y - 5], [x + 4, y], [x - 5, y]]; s += solid(p, .3, .52, 'b2') + P('g', pts([at([x + 3.5, y - 7.4], .33), at([x + 3.5, y - 7.4], .49), at([x + 5.2, y - 5.2], .49), at([x + 5.2, y - 5.2], .33)])); }
    if (lv > 4) { const [x, y] = T.jam, z = .72; s += can(x, y, 1.4, 13, 'm2', { z }) + solid(rect(x - 7, y - 20, 14, 7), z - .12, z + .12, 'b2'); const m = seq(4, i => at([x - 5 + i * 3.3, y - 20], z)); s += P('aw', m.map(([a, b], i) => `M${q(a)} ${q(b)}v-${6 + (i % 2) * 3}`).join('')) + P('u', rings(m.map(([a, b], i) => [a, b - 6.6 - (i % 2) * 3, 1.1]))); }
    return s;
  }
  function tank(T, L) {
    VX = 34; VY = -17;
    const far = ['far', 1, 0, [0, 12], track(T, L[0], FAR)], bed = ['tub', 0, -1, [0, 10], tub(T)], near = [['track', 1, 0, [0, 12], track(T, L[0], NEAR, true)], ['wheels', 1, 0, [0, 12], wheels(T, L[0])]];
    const eng = ['engine', 3, 2, [-16, 0], engine(T, L[2])], dk = ['deck', 3, 2, [-16, 0], deck(T, L[2])], mot = ['motor', 2, -1, [0, -16], motor(T)], arm = ['armour', 3, 3, [0, 10], armour(T, L[3])], nos = ['nose', 3, 3, [16, -4], nose(T, L[3])], up = ['blocks', 5, 5, [10, -8], blocks(T, L[5])], pl = ['plate', 3, 3, [16, -4], plate(T, L[3])];
    const body = ['hull', 3, -1, [0, -16], hull(T) + kitbag(T)], tur = ['turret', 4, -1, [0, -16], turret(T)], side = [['guards', 3, 0, [0, -10], guards(T, L[0])], ['skirt', 3, 3, [0, 12], skirt(T, L[3])]];
    const top = [['cheek', 4, 3, [10, -8], cheek(T, L[3])], ['mantlet', 4, -1, [12, 0], mantlet(T)], ['cannon', 4, 1, [24, 0], cannon(T, L[1])], ['crew', 4, 4, [0, -14], crew(T, L[4])], ['shield', 5, 5, [10, -12], shield(T, L[5])]];
    /* a track that runs round the whole hull stands before the cab and the deck; else the hull lies over the tracks. The
       extra plate lies on the hull's slope, or on the turret's */
    if (T.rhomb) return [far, bed, mot, dk, ['cab', 4, -1, [0, -16], cab(T)], nos, up, pl, ...near, body, arm, eng, ...side, tur, ...top];
    const low = T.front[0][1] > 90;
    return [far, bed, mot, ...near, body, ...(low ? [pl, arm] : []), nos, up, dk, eng, ...side, tur, ...(low ? [] : [pl, arm]), ...top];
  }

  /* ───────── the small-arms kit (#818) ─────────
     The bore runs along BORE. barrel {x, n: length, r, sh: the heat shield, from, to and its foot}; body: the receiver's
     outline, ln: its seams; port: its ejection port; cap: its rear end [x, y, h]; knob: the charging handle [x, y, how far
     it hangs]; plate: the side plate; grip and guard: the pistol grip and the trigger's guard; stock {d, c: its material,
     end: the butt's edge, cheek, sling, med: the medallion}; fore: the hand guard, vents: the holes in a jacket; wire: a
     stock of bent steel; tube: a gas tube; sight {x, y: the rear sight, fx: the front one, sx: the scope's middle}; mag {x,
     y, w, h, bend, up, belt}; carry: the handle; bipod: its hinge. */
  const BORE = 78;
  const ARMS = {
    boltRifle: {
      barrel: { x: 156, n: 102, r: 2.2, sh: [176, 214, 76] }, stock: { c: 'w', d: 'M25 88 84 82C94 81 99 84 105 84L113 80H224C229 80 229 88 224 88H152L120 92C110 93 105 96 98 98L32 113C29 113 28 111 27.5 109Z', end: [[25, 88], [28.5, 112]], cheek: [44, 86, 38], sling: [62, 106, 206, 88], med: [48, 98] }, bands: [[172, 80, 88], [216, 80, 88]],
      body: 'M108 73H156L160 76V84H108Z', ln: [[[146, 73.5], [146, 83.5]]], guard: [120, 91, 15], port: [122, 75, 18, 4], cap: [108, 73.5, 10], knob: [114, 78, 11], plate: [128, 77.5, 26, 5],
      sight: { x: 164, y: 75.5, fx: 250, sx: 136 }, mag: { x: 136, y: 89, w: 17, h: 4, bend: 0 }
    },
    subMachineGun: {
      barrel: { x: 184, n: 58, r: 2.3, sh: [196, 226, 72.6] }, wire: [[108, 80], [52, 84], [50, 108], [58, 108], [62, 96], [112, 88]], stock: { c: 'gm', d: 'M102 75H114V90H102Z', end: [[51, 83], [49, 109]], cheek: [62, 84, 34], sling: [60, 104, 226, 84], med: [56, 96] },
      fore: { c: 'gm', d: 'M186 72H232C235 72 235 84 232 84H186Z', vents: [[194, 226, 75.6, 5], [194, 226, 80.4, 5]] },
      body: 'M108 71H186V86H172V89H112L108 86Z', ln: [[[128, 71.5], [128, 88.5]], [[172, 71.5], [172, 85.5]]], grip: 'M116 88H130L126 113C125 116 115 116 114 113Z', guard: [131, 88, 15], port: [152, 74, 16, 4.5], cap: [108, 72, 15], knob: [140, 76, 7], plate: [130, 81, 36, 5.5],
      sight: { x: 122, y: 71, fx: 230, sx: 142 }, mag: { x: 174, y: 86, w: 12, h: 26, bend: 0 }
    },
    lightMachineGun: {
      barrel: { x: 172, n: 92, r: 3, sh: [184, 220, 75] }, stock: { c: 'w', d: 'M24 82 60 80 104 77V91L78 92C66 94 54 104 44 106L28 107C25 107 24 104 24 101Z', end: [[24, 82], [24.5, 106]], cheek: [36, 81.5, 34], sling: [48, 104, 212, 82], med: [42, 94] },
      body: 'M100 72H168L178 75V88H170L166 92H100Z', ln: [[[126, 72.5], [126, 91.5]], [[166, 72.5], [166, 91.5]]], grip: 'M108 91H121L117 114C116 117 106 117 105 114Z', guard: [122, 91, 15], port: [140, 83, 16, 4], cap: [100, 73.5, 17], knob: [150, 78, 8], plate: [128, 76, 32, 5.5],
      carry: [180, 74, 26], sight: { x: 110, y: 72, fx: 254, sx: 112 }, mag: { x: 138, y: 72, w: 17, h: 27, bend: 11, up: true }, bipod: [236, 81]
    },
    assaultRifle: {
      barrel: { x: 166, n: 84, r: 2.2, sh: [172, 208, 71.6] }, stock: { c: 'w', d: 'M27 84 72 78 108 76V90L84 91 33 108C30 109 29 107 28.5 105Z', end: [[27, 84], [29.5, 107]], cheek: [44, 82, 36], sling: [54, 101, 214, 88], med: [46, 94] },
      fore: { c: 'w', d: 'M168 73H214C218 73 218 90 214 90H174L168 88Z', vents: [[178, 210, 76.5, 4]] }, tube: [170, 71, 58],
      body: 'M106 76 112 70H164L170 74V92H106Z', ln: [[[107, 79], [169, 79]], [[162, 79], [162, 91.5]]], grip: 'M112 91H125L119 115C118 118 107 117 107 113Z', guard: [126, 91, 15], port: [134, 72, 20, 4.5], cap: [106, 78.5, 12.5], knob: [150, 75, 7], plate: [128, 81, 28, 6],
      sight: { x: 160, y: 70, fx: 238, sx: 140 }, mag: { x: 143, y: 92, w: 17, h: 24, bend: 10 }
    },
    semiAutoRifle: {
      barrel: { x: 168, n: 100, r: 2.3, sh: [180, 218, 76] }, stock: { c: 'w', d: 'M25 86 82 81C92 80 98 82 106 82H170L176 79H226C230 79 230 90 226 90H172L128 92L118 106C116 110 106 108 107 103L108 95C100 96 96 98 90 100L32 113C29 113.5 28 112 27.5 110Z', end: [[25, 86], [28.5, 112]], cheek: [44, 84.5, 38], sling: [60, 107, 210, 90], med: [48, 97] }, bands: [[186, 79, 90]],
      tube: [226, 84, 22],
      body: 'M112 72H166L172 75V84H112Z', ln: [[[164, 72.5], [164, 83.5]]], guard: [128, 91, 14], port: [134, 74, 20, 4], cap: [112, 73, 10], knob: [156, 77, 8], plate: [116, 77, 30, 5.5],
      sight: { x: 120, y: 72, fx: 256, sx: 140 }, mag: { x: 144, y: 90, w: 17, h: 13, bend: 2 }
    },
    gpMachineGun: {
      barrel: { x: 182, n: 88, r: 3, sh: [190, 250, 70.6] }, stock: { c: 'gm', d: 'M24 78 70 76 98 74V90L72 92 54 108 26 109C24 109 23 107 23 105Z', end: [[24, 78], [23.5, 108]], cheek: [36, 77.5, 34], sling: [46, 107, 218, 88], med: [42, 93] },
      fore: { c: 'gm', d: 'M184 70H254L258 73V86L254 88H184Z', vents: [[196, 250, 76, 7], [196, 250, 82.5, 7]] },
      body: 'M94 70H188V90H174L170 94H94Z', ln: [[[120, 70.5], [120, 93.5]], [[172, 70.5], [172, 91.5]]], grip: 'M102 93H115L111 116C110 119 100 119 99 116Z', guard: [116, 93, 15], port: [150, 84, 16, 4], cap: [94, 72, 20], knob: [132, 84, 8], plate: [124, 74, 40, 6],
      carry: [192, 71, 26], sight: { x: 106, y: 70, fx: 248, sx: 132 }, mag: { x: 134, y: 97, w: 32, h: 17, belt: true }, bipod: [240, 87]
    }
  };
  for (const A of Object.values(ARMS)) { A.body = flat(A.body); A.stock.p = flat(A.stock.d); if (A.grip) A.grip = flat(A.grip); if (A.fore) A.fore.p = flat(A.fore.d); }

  /* a weapon's body: a solid, not deep; wood is rounder than steel, and shows its grain */
  const flank = (p, m, o = {}) => solid(p, o.z0 || 0, o.z1 === undefined ? 1 : o.z1, m, { g: m[0] === 'w' ? 'gw' : 'gv', ...o });
  function grain(p, seed, n = 5) {
    const R = dice(seed), xs = p.map(v => v[0]), a = Math.min(...xs) + 1.5, b = Math.max(...xs) - 1.5;
    return P('gn', seq(n, i => { const f = (i + .6) / (n + .2), w = R() * 6, l = []; for (let x = a; x <= b; x += 6) { const s = scan(p, x); if (s && s[1] - s[0] > 3) l.push(at([x, s[0] + (s[1] - s[0]) * Math.max(.08, Math.min(.92, f + Math.sin(x / 17 + w) * .05))], 0)); } return l.length > 2 ? pts(l, true) : ''; }).join(''));
  }
  const screw = (x, y, r = 1.5) => { const [a, b] = at([x, y], 0); return P('m', ring([a, b, r])) + P('sm', `M${q(a - r * .7)} ${q(b + r * .3)}L${q(a + r * .7)} ${q(b - r * .3)}`); };

  /* the barrel (section 0): longer with each level; a collar, a flash hider, a compensator with ports, golden bands */
  function barrel({ barrel: { x, n, r } }, lv) {
    const L = n + lv * 3.6, R = r + lv * .14, e = x + L, y = BORE, slot = (l, a, b) => P('in n', l.map(X => { const [u, v] = at([X, y], .5); return rbox(u, v - a, b, 2 * a, .5); }).join('')), bore = (X, b) => P('in n', ell(...at([X, y], .5), b * .2, b * .5));
    let s = tube(x, e, y, R, 'gm') + (lv < 2 ? bore(e, R + .8) : '');
    if (lv > 0) s += tube(x + L * .74, x + L * .74 + 7, y, R + 1.2, 'gm', { t: 1 });
    if (lv > 1) s += tube(e - 1, e + 8, y, R + .5, 'gm', { t: 1, r1: R + 1.9 }) + slot([e + 1.6, e + 4.6], (R + 1) * .5, 1.3) + (lv < 4 ? bore(e + 8, R + 1.9) : '');
    if (lv > 3) s += tube(e + 6, e + 15, y, R + 2.6, 'gm', { t: 1 }) + slot([e + 7.8, e + 10.2, e + 12.6], (R + 2.6) * .55, 1.1) + bore(e + 15, R + 2.6);
    if (lv > 4) s += P('au', [x + L * .6, x + L * .7, e - 3].map(X => { const [a, b] = at([X, y], .5); return `M${q(a)} ${q(b - R)}A${q(R * .4)} ${q(R)} 0 0 1 ${q(a)} ${q(b + R)}`; }).join(''));
    return s;
  }
  /* the heat shield lies over the hand guard, so it is drawn after it (level 3) */
  function cooling({ barrel: { sh: [a, b, y] } }, lv) {
    if (lv < 3) return '';
    const w = (b - a - 6) / 6;
    return solid([[a, y - 3.4], [a + 1.6, y - 5], [b - 1.6, y - 5], [b, y - 3.4], [b, y], [a, y]], .1, .9, 'gm', { t: 1 }) + P('in', seq(6, i => rbox(...at([a + 3.4 + i * w, y - 3.6], .1), w - 1.8, 2, 1)).join(''));
  }
  function fore(A) {
    let s = '';
    if (A.tube) s += tube(A.tube[0], A.tube[0] + A.tube[2], A.tube[1] + 1.8, 1.8, 'gm');
    if (A.fore) { const F = A.fore; s += flank(F.p, F.c, F.c === 'w' ? {} : { g: 'gc' }) + (F.c === 'w' ? grain(F.p, 7, 5) : '') + F.vents.map(([a, b, y, n]) => { const h = seq(n, i => { const [u, v] = at([a + i * (b - a) / n, y - 1.3], 0); return [u, v, (b - a) / n - 2.6]; }); return P('in', h.map(([u, v, w]) => rbox(u, v, w, 2.6, 1.3)).join('')) + P('hl', h.map(([u, v, w]) => `M${q(u + 1)} ${q(v + 2.9)}h${q(w - 2)}`).join('')); }).join(''); }
    if (A.bands) s += A.bands.map(([x, a, b]) => solid(rect(x, a - .6, 4.6, b - a + 1.2), -.08, 1.04, 'gm', { t: 1 })).join('');
    if (A.carry) { const [x, y, w] = A.carry, h = x + w * .3; s += P('cy', `M${q(x + 1)} ${y + 1}V${q(y - 9.3)}H${q(h + 3)}`) + P('w2', rbox(h, y - 11.8, w, 5, 2.4)) + P('gw', rbox(h, y - 11.8, w, 5, 2.4)) + P('sm', [.25, .5, .75].map(f => `M${q(h + w * f)} ${q(y - 11.6)}v4.6`).join('')); }
    if (A.bipod) { const [x, y] = A.bipod, leg = (dx, z) => { const [a, b] = at([x, y], z); return P('gm', `M${q(a - 1.3)} ${q(b)}l${dx} 34h2.4l${-dx + .4} -34Z`) + P('gx', `M${q(a - 1.3)} ${q(b)}l${dx} 34h2.4l${-dx + .4} -34Z`) + P('r', rbox(a - 3 + dx, b + 33, 6.6, 2.4, 1)); }; s += leg(11, 1) + leg(-13, 0) + P('gm u1', ring([...at([x, y + .6], .3), 3.2])) + P('gr', ring([...at([x, y + .6], .3), 3.2])) + screw(x + 1, y + .3, 1.2); }
    return s;
  }
  function frame(A) {
    const [gx, gy, gw] = A.guard, B = A.body, tr = at([gx, gy], .3);
    let s = P('tr', `M${q(tr[0])} ${q(tr[1])}c0 9 ${q(gw * .25)} 10 ${q(gw * .5)} 10s${q(gw * .5)}-1 ${q(gw * .5)}-10`) + P('m', `M${q(tr[0] + gw * .36)} ${q(tr[1])}h2.6c1.6 2.8.8 5.2-1 7.4l-1.2-.6c.8-2.2.6-4.4-.4-6.8Z`);
    if (A.grip) { const xs = A.grip.map(p => p[0]), ys = A.grip.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys); s += solid(A.grip, .1, .9, 'w2', { g: 'gx' }) + P('sm', seq(5, i => { const y = a + 6 + i * (b - a - 9) / 4, f = (y - a) / (b - a), l = Math.min(...xs) + (1 - f) * 2 + 2, r = Math.max(...xs) - f * 5 - 1.6; return pts(put(.1, [[l, y], [r, y - 1.4]]), true); }).join('')) + screw((Math.min(...xs) + Math.max(...xs)) / 2, a + 4, 1.1); }
    const x0 = Math.min(...B.map(p => p[0])), x1 = Math.max(...B.map(p => p[0])), y1 = Math.max(...B.map(p => p[1]));
    return s + flank(B, 'gm') + seams(A.ln, 0) + weave([screw(x0 + 5, y1 - 3), screw(x1 - 16, y1 - 3), screw((x0 + x1) / 2 - 4, y1 - 2.6, 1.1)]) + wear(B, 0, x0, 6);
  }
  /* the action (section 1): a charging handle; a cut-open port, a bigger knob, a side plate; a heavy
     rear cap, a selector and its screws; golden engraving */
  function action(A, lv) {
    const [px, py] = at(A.port, 0), pw = A.port[2], ph = A.port[3], [kx, ky] = at(A.knob, 0), kn = A.knob[2], [sx, sy, sw, sh] = A.plate, R = lv > 1 ? 3.5 : 2.6, [ux, uy] = at([sx, sy], -.12);
    let s = lv > 0 ? P('in', rbox(px, py, pw, ph, 1)) + P('m u2', rbox(px + 1, py + ph * .2, pw * .5, ph * .5, .8)) + P('u', rbox(px + pw * .55, py + ph * .25, pw * .34, ph * .5, .8)) + P('hl', `M${q(px + 1)} ${q(py + ph + .5)}h${q(pw - 2)}`) : P('sm', `M${q(px)} ${q(py + ph)}h${q(pw)}`) + P('sl', `M${q(px)} ${q(py + ph + .7)}h${q(pw)}`);
    if (lv > 2) s += solid(rect(sx, sy, sw, sh), -.12, .05, 'b3', { t: 1 });
    if (lv > 3) s += solid(rect(A.cap[0] - 4.5, A.cap[1], 7, A.cap[2]), -.1, 1.1, 'gm', { t: -1 }) + screw(sx + 2.4, sy + sh / 2, .9) + screw(sx + sw - 2.4, sy + sh / 2, .9) + P('m', ring([ux + sw * .3, uy + sh / 2, 2])) + P('m u2', `M${q(ux + sw * .3)} ${q(uy + sh / 2 - .9)}l6-1.2.3 1.4-6 1.6Z`);
    if (lv > 4) s += P('ag', `M${q(ux + sw * .46)} ${q(uy + sh / 2 + .6)}q${q(sw * .06)}-3.6 ${q(sw * .13)}-.6t${q(sw * .13)}-.4${q(sw * .13)} .2M${q(ux + sw * .5)} ${q(uy + sh / 2 + 1.4)}h${q(sw * .34)}`) + P('au', `M${q(ux)} ${q(uy - .2)}h${q(sw)}`);
    const bx = kx - 2.4, by = ky + kn + 1;
    return s + P('m', `M${q(kx - 1.4)} ${q(ky)}l-1.8 ${kn} 2.8 0 1.8-${kn}Z`) + P('gx', `M${q(kx - 1.4)} ${q(ky)}l-1.8 ${kn} 2.8 0 1.8-${kn}Z`) + P('m', ring([bx, by, R])) + P('gr', ring([bx, by, R])) + P('bh', ring([bx - R * .35, by - R * .4, R * .24])) + (lv > 1 ? P('sm', ring([bx, by, R * .55])) : '');
  }
  /* the sling (section 2, level 4) hangs behind everything */
  function sling({ stock: { sling: [x1, y1, x2, y2] } }, lv) {
    if (lv < 4) return '';
    const m = Math.max(y1, y2) + 44, d = `M${x1} ${y1}Q${(x1 + x2) / 2} ${m} ${x2} ${y2}`;
    return P('s1', d) + P('s2', d) + P('s3', d) + P('m', rings([[x1, y1, 2.4], [x2, y2, 2.4]])) + P('in n', rings([[x1, y1, 1], [x2, y2, 1]]));
  }
  /* the stock (section 2): a steel butt plate, a cheek rest, a rubber recoil pad, a sling, a golden medallion */
  function butt(A, lv) {
    const S = A.stock, [a, b] = S.end, [cx, cy, wide] = S.cheek;
    let s = '';
    if (A.wire) s += P('wo', pts(put(1, A.wire), true)) + P('wo', pts(put(0, A.wire), true)) + P('wi', pts(put(0, A.wire), true)) + P('wh', pts(put(0, A.wire.map(([x, y]) => [x, y - .6])), true));
    s += flank(S.p, S.c) + (S.c === 'w' ? grain(S.p, 3, 7) : seams([[[S.end[0][0] + 9, S.end[0][1] + 5], [S.end[0][0] + 40, S.end[0][1] + 4]]].slice(A.wire ? 1 : 0), 0)) + (A.wire ? '' : screw(a[0] + 14, (a[1] + b[1]) / 2 + 2, 1.3));
    if (lv > 1) { const p = pad(cx, cy, wide); s += solid(p, -.08, 1.05, S.c === 'w' ? 'w2' : 'r', { g: 'gw', t: 1 }) + P('sm', [.3, .5, .7].map(f => { const c = scan(p, cx + wide * f); return c ? pts(put(-.08, [[cx + wide * f, c[0] + .4], [cx + wide * f, c[1] - .4]]), true) : ''; }).join('')); }
    if (lv > 0) s += solid(cw(slab(b, a, 2.8)), -.05, 1.05, 'm', { t: -1 });
    if (lv > 2) s += solid(cw(slab([b[0] - 2.6, b[1]], [a[0] - 2.6, a[1]], 5)), -.05, 1.05, 'r', { t: 1 }) + P('sm', [.2, .4, .6, .8].map(f => { const p = along(a, b, f); return pts(put(-.05, [[p[0] - 7, p[1]], [p[0] - 3.4, p[1]]]), true); }).join(''));
    if (lv > 4) { const [x, y] = at(S.med, 0); s += P('u', ring([x, y, 5])) + P('gr', ring([x, y, 5])) + P('u u3', `M${q(x)} ${q(y - 3.6)}l1 2.4 2.5.2-1.9 1.7.6 2.5-2.2-1.4-2.2 1.4.6-2.5-1.9-1.7 2.5-.2Z`); }
    return s;
  }
  const pad = (x, y, w) => flat(`M${x} ${y + 1.4}C${x + 2} ${y - 5} ${x + 5} ${y - 5.6} ${x + 9} ${y - 5.8}L${x + w - 3} ${y - 7.8}C${x + w} ${y - 7.8} ${x + w + 1} ${y - 6} ${x + w + 1} ${y - 2.4}Z`);
  /* the sight (section 3): a notch and a post; a leaf, a ring with a hood, a scope, a longer one, a large one with
     golden rings */
  function sight({ sight: { x, y, fx, sx } }, lv) {
    let s = solid([[fx - 1.2, BORE - 10], [fx + 1.2, BORE - 10], [fx + 3, BORE - 2], [fx - 3, BORE - 2]], .2, .8, 'gm');
    if (lv > 1) s += P('tr', `M${q(fx - 4)} ${BORE - 7}v-2a4.2 4.8 0 0 1 8.4 0v2`);
    if (lv < 3) {
      s += solid(rect(x - 5, y - 2.6, 11, 3), .1, .9, 'gm', { t: 1 }) + solid(rect(x + 2.6, y - 6, 2.4, 3.6), .15, .85, 'gm');
      if (lv > 0) s += P('m', `M${q(x - 1)} ${q(y - 2.6)}v-11.4h6.2v11.4h-1.9v-8.8h-2.4v8.8Z`) + P('sm', [4, 6, 8].map(v => `M${q(x - .8)} ${q(y - 2.6 - v)}h1.4`).join(''));
      if (lv > 1) s += P('tr', ring([x - 6, y - 6.4, 3.2]) + `M${q(x - 6)} ${q(y - 3.2)}v3`);
      return s;
    }
    const w = [32, 44, 56][lv - 3], r = [2.9, 3.3, 3.7][lv - 3], c = y - 9.8, a = sx - w / 2, b = sx + w / 2, m = [sx - w * .22, sx + w * .2];
    s += solid(rect(sx - w * .34, y - 2, w * .66, 2.6), .1, .9, 'gm', { t: -1 }) + m.map(X => solid([[X - 2, c + 1], [X + 2, c + 1], [X + 3, y - 1.6], [X - 3, y - 1.6]], .15, .85, 'gm')).join('');
    s += tube(a, a + 6.5, c, r + 1.5, 'gm') + tube(a + 5, b - 9, c, r, 'gm') + tube(b - 13, b - 7, c, r, 'gm', { r1: r + 2.8 }) + tube(b - 7, b, c, r + 2.8, 'gm');
    const [lx, ly] = at([b, c], .5), R = r + 2.1; s += P('g', ell(lx, ly, R * .4, R)) + P('gz', ell(lx, ly, R * .4, R)) + P('hl', `M${q(lx - R * .2)} ${q(ly - R * .5)}q${q(R * .16)}-.8 ${q(R * .3)}-.6`);
    s += m.map(X => tube(X - 1.8, X + 1.8, c, r + .9, 'gm', { t: 1 })).join('');
    if (lv > 3) s += can(sx + 1, c - r + .6, 3, 4, 'gm', { t: 1 }) + P('gm u1', ring([...at([sx + 1, c + .4], 0), 2.6])) + P('gr', ring([...at([sx + 1, c + .4], 0), 2.6]));
    if (lv > 4) s += P('au', [[a + 11, r], [b - 16, r], [b - 3.4, r + 2.8]].map(([X, h]) => { const [u, v] = at([X, c], .5); return `M${q(u)} ${q(v - h)}A${q(h * .4)} ${q(h)} 0 0 1 ${q(u)} ${q(v + h)}`; }).join(''));
    return s;
  }
  /* the magazine (section 4): deeper with each level; ribs, a window on its rounds, a second one clamped beside it, a
     golden foot. A belt gun has a box, and a belt that shows more rounds */
  const round = (x, y, w, h) => P('u', rbox(x, y, w * .66, h, .7)) + P('w2 u1', `M${q(x + w * .66)} ${q(y + h * .1)}Q${q(x + w)} ${q(y + h * .2)} ${q(x + w)} ${q(y + h * .5)}Q${q(x + w)} ${q(y + h * .8)} ${q(x + w * .66)} ${q(y + h * .9)}Z`);
  function magazine({ mag: M }, lv) {
    const u = M.up ? -1 : 1, h = M.h + lv * (M.belt ? 1.8 : 2.8), on = (x0, f, g) => [x0 + M.bend * f * f + M.w * g, M.y + u * (h * f)];
    const F = M.bend > 4 ? [0, .25, .5, .75, 1] : [0, 1], one = (x0, c, z0, z1, t) => solid(cw([...F.map(f => on(x0, f, 0)), ...[...F].reverse().map(f => on(x0, f, 1))]), z0, z1, c, { g: 'gx', t });
    let s = '';
    if (M.belt) {
      const n = 5 + lv, X = i => M.x + M.w + 1 - i * 4.4, Y = i => M.y - 6 - Math.sin(Math.min(1, i / (n - 1)) * 3) * 4;
      if (lv > 3) s += solid(rect(M.x - 9, M.y + 3, M.w, h), .3, 1.4, 'b3');
      s += solid(rect(M.x, M.y, M.w, h), 0, 1.3, 'b') + P('sm', pts(put(0, rect(M.x + 3, M.y + 3, M.w - 6, h - 6)))) + P('m', rbox(...at([M.x + M.w / 2 - 3, M.y - .6], -.1), 6, 3.4, 1)) + wear(rect(M.x, M.y, M.w, h), 0, 11, 4);
      if (lv > 1) s += seams(seq(3, i => [[M.x + M.w * (i + 1) / 4, M.y + 3.4], [M.x + M.w * (i + 1) / 4, M.y + h - 3.4]]), 0);
      if (lv > 2) s += P('in', rbox(...at([M.x + M.w - 12, M.y + 2.4], 0), 9.6, h - 5, 1)) + weave(seq(4, i => { const [a, b] = at([M.x + M.w - 11.4, M.y + 3.2 + i * (h - 6.4) / 4], 0); return round(a, b, 8.4, (h - 6.4) / 4 - .7); }));
      s += weave(seq(n, i => { const [a, b] = at([X(i), Y(i)], .1); return P('u', rbox(a, b + 2.6, 3.4, 7.4, .8)) + P('w2 u1', `M${q(a + .3)} ${q(b + 2.6)}q.2-3 1.4-3.6 1.2.6 1.4 3.6Z`) + P('hl', `M${q(a + 1)} ${q(b + 3.6)}v5`) + P('m2', rbox(a - .5, b + 5.4, 4.4, 1.6, .5)); }));
      if (lv > 4) s += P('au', pts(put(0, [[M.x + 1, M.y + h - 1.4], [M.x + M.w - 1, M.y + h - 1.4]]), true) + ring([...at([M.x + M.w / 2, M.y + 1.1], -.1), 2.4]));
      return s;
    }
    if (lv > 3) { const y = M.y + u * h * .45 - 2.5; s += one(M.x + M.w * .62, 'gm', .4, 1.4, 1) + solid(rect(M.x - 1.4, y, M.w * 1.62 + 5, 5), -.12, 1.3, 'r', { t: 1 }); }
    s += one(M.x, 'gm', .05, .95, 0);
    if (lv > 1 && h > 9) { const l = [.22, .78].map(g => F.map(f => on(M.x, .08 + f * .84, g))); s += P('sm', l.map(v => pts(put(.05, v), true)).join('')) + P('sl', l.map(v => pts(put(.05, v.map(([a, b]) => [a + .9, b])), true)).join('')); }
    if (lv > 2) { const g = seq(4, i => at(on(M.x, .3 + i * .13, .3), .05)), t = Math.min(2.3, h * .1); s += P('in', pts(put(.05, [on(M.x, .26, .25), on(M.x, .26, .76), on(M.x, .5, .76), on(M.x, .76, .76), on(M.x, .76, .25), on(M.x, .5, .25)]))) + weave(g.map(([a, b]) => round(a, b - t / 2 + u * .6, M.w * .42, t))); }
    if (lv > 0) { const a = on(M.x, 1, 0), b = on(M.x, 1, 1), y = Math.min(a[1], a[1] + u * 2.8); s += solid(rect(a[0] - 1.4, y, b[0] - a[0] + 2.8, 2.8), -.08, 1.1, 'gm', { t: 1 }); if (lv > 4) s += P('au', pts(put(-.08, [[a[0] - 1, y + 1.4], [b[0] + 1, y + 1.4]]), true)); }
    return s;
  }
  /* the soldier (section 5, self-defence): a field cap; a steel helmet, body armour, night vision, a camouflage suit, an
     exo-shield, as the office names them. Drawn round its own middle, x across and y up from its foot (all in capitals) */
  function soldier(lv) {
    const X = 276, Y = 176, D = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => q(X + +a) + ' ' + q(Y + +b)), S = (c, ...d) => P(c, d.map(D).join('')), mir = d => D(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => -a + ' ' + b)), both = (c, d) => P(c, D(d) + mir(d)), dot = (c, l) => P(c, rings(l.map(([a, b, r]) => [X + a, Y + b, r])));
    const TORSO = 'M-27 0C-27 -9 -25.6 -14 -19 -17C-14 -19.4 -9 -20.4 -6 -23L6 -23C9 -20.4 14 -19.4 19 -17C25.6 -14 27 -9 27 0Z', HEAD = 'M-8.6 -42C-9 -36 -7.8 -31.6 -4.8 -28.6C-2.6 -26.4 2.6 -26.4 4.8 -28.6C7.8 -31.6 9 -36 8.6 -42C8.4 -51 -8.4 -51 -8.6 -42Z', SHELL = 'M-12.8 -40.4C-13.8 -52 -8.4 -58.4 0 -58.4C8.4 -58.4 13.8 -52 12.8 -40.4C11.2 -39.8 10.4 -41.8 9.4 -43.4C4 -45 -4 -45 -9.4 -43.4C-10.4 -41.8 -11.2 -39.8 -12.8 -40.4Z';
    let s = '';
    if (lv > 4) s += both('m2', 'M-30 0L-30 -13L-24 -23L-19.6 -21L-25.4 -11.6L-25.4 0Z') + dot('m', [[-22, -21.6, 3.2], [22, -21.6, 3.2]]) + dot('au', [[-22, -21.6, 1.6], [22, -21.6, 1.6]]);
    s += S('un', TORSO) + S('gx', TORSO) + S('sm', 'M-18 0C-17.4 -5 -18 -9 -20 -12.6M18 0C17.4 -5 18 -9 20 -12.6M-24 -5C-22.6 -6 -21 -6 -19.6 -5.2M24 -6C22.6 -7 21 -7 19.6 -6.2');
    if (lv > 3) s += S('c', 'M-26 -4C-23 -9 -20 -6 -20.6 -2C-21 0 -25 0 -26 -4ZM-19 -15C-14 -18 -12 -13 -15 -10C-18 -8 -21 -11 -19 -15ZM17 -15C22 -14 23 -9 20 -8C16 -7 13 -12 17 -15ZM20 -3C23 -6 26 -4 26 -1L20 -1ZM-9 -18C-5 -17 -6 -13 -9 -13ZM8 -9C12 -9 12 -5 9 -4C6 -4 5 -8 8 -9Z', ) + S('b2 n', 'M-24 -11C-21 -12 -21 -9 -23 -8ZM14 -17C17 -17 17 -15 15 -14ZM-14 -6C-11 -7 -10 -3 -13 -2ZM21 -10C24 -11 24 -7 22 -6.6Z');
    if (lv < 2) s += S('sm', 'M0 -16L0 0') + both('un d1', 'M-15.4 -9.6L-5.4 -9.6L-5.4 -.4L-15.4 -.4Z') + both('un u1', 'M-16 -10.6L-4.8 -10.6L-4.8 -7.6L-10.4 -5.8L-16 -7.6Z') + dot('m', [[-10.4, -7.6, .8], [10.4, -7.6, .8], [1.2, -11, .7], [1.2, -5, .7]]);
    s += S('s', 'M-5 -30L5 -30L5.6 -22.6L0 -15.6L-5.6 -22.6Z') + S('ga', 'M-5 -29L5 -29L5.4 -23C2 -20.6 -2 -20.6 -5.4 -23Z') + both('un u1', 'M-5.8 -24.4L-10 -20.4L-3.2 -13.4L0 -17.4Z');
    if (lv > 1) {
      s += S('b3', 'M-14.6 0L-14.6 -13L-11.4 -19.8L-7.2 -20.4L-5 -13.4L5 -13.4L7.2 -20.4L11.4 -19.8L14.6 -13L14.6 0Z') + S('gv', 'M-14.6 0L-14.6 -13L-11.4 -19.8L-7.2 -20.4L-5 -13.4L5 -13.4L7.2 -20.4L11.4 -19.8L14.6 -13L14.6 0Z') + S('sm', 'M-14 -10.6L14 -10.6M-14 -8.8L14 -8.8') + both('m2', 'M-11.6 -16.6L-7.4 -17L-7 -15L-11.4 -14.6Z');
      s += [-9.6, 0, 9.6].map(v => S('b2', `M${v - 4.2} -7.4L${v + 4.2} -7.4L${v + 4.2} 0L${v - 4.2} 0Z`) + S('b u2', `M${v - 4.4} -8.2L${v + 4.4} -8.2L${v + 4.4} -4.8L${v} -3.8L${v - 4.4} -4.8Z`)).join('') + dot('m', [[-9.6, -5.2, .7], [0, -5.2, .7], [9.6, -5.2, .7]]) + S('m2', 'M8 -14.4L12.6 -14.4L12.6 -9L8 -9Z') + S('aw', 'M12 -14.4L12.6 -27');
    }
    if (lv > 3) s += S('b2 d1', 'M-9 -26C-10.6 -21 -5 -16.6 0 -16C5 -16.6 10.6 -21 9 -26C5 -22.6 -5 -22.6 -9 -26Z') + S('sm', 'M-8 -22.6C-3 -19 3 -19 8 -22.6M-6 -20C-2 -17.4 2 -17.4 6 -20');
    s += both('s d1', 'M-8.2 -41C-10.8 -42.4 -11 -35.4 -7.8 -35.4Z') + S('s', HEAD) + S('fs', 'M2 -48C7 -47 8.6 -45 8.6 -42C9 -36 7.8 -31.6 4.8 -28.6C3.4 -27.2 1.6 -27 .4 -27C5.4 -31 5.4 -41 2 -48ZM-7.8 -36C-7.4 -32 -5 -28.6 -2.6 -27.4C-1 -26.8 1 -26.8 2.6 -27.4C1 -28.6 -1.6 -28.4 -3.2 -29.6C-5.2 -31.2 -6.6 -33.4 -7.8 -36Z');
    s += S('fl', 'M-6.4 -41C-5.2 -42.2 -3.2 -42.2 -2 -41.2M2 -41.2C3.2 -42.2 5.2 -42.2 6.4 -41') + S('ey', 'M-5.8 -39C-5 -40.2 -3 -40.2 -2.3 -39C-3 -38.2 -5 -38.2 -5.8 -39ZM2.3 -39C3 -40.2 5 -40.2 5.8 -39C5 -38.2 3 -38.2 2.3 -39Z') + dot('h n', [[-3.9, -39.1, .85], [4, -39.1, .85]]) + S('fm', 'M-.8 -39.4C-1 -37.4 -1.8 -35.8 -1.7 -35C-1 -34.2 1 -34.2 1.7 -35M-2.8 -31.6C-1.2 -31 1.2 -31 2.8 -31.6M-1.2 -30C-.4 -29.7 .4 -29.7 1.2 -30');
    if (lv < 1) s += both('h n', 'M-8.9 -45L-8.7 -38.8L-7.5 -39.8L-7 -45Z') + S('fs', 'M-8.6 -43L8.6 -43L8.2 -40.6C4 -42 -4 -42 -8.2 -40.6Z') + S('un', 'M-9.8 -44C-10.8 -51.6 -8 -54.8 0 -54.8C8 -54.8 10.8 -51.6 9.8 -44C4 -46 -4 -46 -9.8 -44Z') + S('gt', 'M-9.8 -44C-10.8 -51.6 -8 -54.8 0 -54.8C8 -54.8 10.8 -51.6 9.8 -44C4 -46 -4 -46 -9.8 -44Z') + S('sm', 'M-9.6 -47C-4 -49 4 -49 9.6 -47M0 -54.6L0 -48.6') + S('un d2', 'M-9.8 -44.6C-4 -46.8 4 -46.8 9.8 -44.6C10.4 -42.4 9 -40.8 7.8 -41.2C3 -43 -3 -43 -7.8 -41.2C-9 -40.8 -10.4 -42.4 -9.8 -44.6Z') + S('hl', 'M-8.8 -44.2C-4 -46 4 -46 8.8 -44.2') + S('u', 'M-1.4 -51L0 -52.6L1.4 -51L0 -48.8Z');
    else {
      s += S('sp', 'M-9.2 -41C-9.4 -34.6 -7 -29.6 -3.4 -27.2M9.2 -41C9.4 -34.6 7 -29.6 3.4 -27.2') + S('h', 'M-3.8 -28.8C-2 -27.4 2 -27.4 3.8 -28.8L3.2 -26C1.6 -25.2 -1.6 -25.2 -3.2 -26Z') + S('fs', 'M-8.6 -43.6L8.6 -43.6L8.2 -40.8C4 -42.4 -4 -42.4 -8.2 -40.8Z') + S(lv > 3 ? 'b2' : 'b', SHELL);
      if (lv > 3) s += S('c', 'M-11 -45C-11 -50 -7 -52 -5.4 -49C-4.6 -46 -8 -44 -11 -45ZM1 -55C5 -57 9 -53 7 -50.6C4 -49 0 -51 1 -55ZM7.6 -47C10 -49 12.4 -46 12 -43C10.6 -43 9 -45 7.6 -47ZM-4 -47.6C-1 -49 2 -47 1 -45.2L-3.4 -45.2Z');
      s += S('gt', SHELL) + S('hl', 'M-12.4 -41.4C-11 -41.6 -10.4 -43.4 -9.4 -44.8C-4 -46.6 4 -46.6 9.4 -44.8C10.4 -43.4 11 -41.6 12.4 -41.4M-8.4 -53C-6.4 -55.6 -3.6 -56.8 -.6 -57') + dot('bt', [[-10.6, -46.6, .8], [10.6, -46.6, .8]]);
    }
    if (lv > 2) s += S('m2', 'M-2.6 -53L2.6 -53L3 -46.4L-3 -46.4Z') + S('m', 'M-1.2 -47L1.2 -47L1.2 -42L-1.2 -42Z') + dot('m2', [[-4.3, -40, 3.9], [4.3, -40, 3.9]]) + dot('r u1', [[-4.3, -40, 3]]) + dot('r u1', [[4.3, -40, 3]]) + dot('nv', [[-4.3, -40, 2.4], [4.3, -40, 2.4]]) + dot('bh', [[-5.1, -40.9, .8], [3.5, -40.9, .8]]);
    if (lv > 4) { const E = 'M0 -68C9 -63 19 -61 29 -60.6L29 -28C29 -13 16 -4 0 1.4C-16 -4 -29 -13 -29 -28L-29 -60.6C-19 -61 -9 -63 0 -68Z', hex = []; for (let r = 0; r < 7; r++) for (let c = -2; c < 3; c++) { const a = c * 11 + (r % 2 ? 5.5 : 0), b = -56 + r * 9.4, k = Math.abs(a) / 29; if (k > .85 || b > -10 - (1 - k) * -4 - k * 14) continue; hex.push(pts(seq(6, i => [X + a + Math.sin(i * 1.0472) * 5.6, Y + b + Math.cos(i * 1.0472) * 5.6]))); } s += S('e', E) + P('hx', hex.join('')) + S('gz', E) + S('au', 'M-29 -52L-29 -60.6C-19 -61 -9 -63 0 -68C9 -63 19 -61 29 -60.6L29 -52'); }
    return s;
  }
  function arm(A, L) {
    VX = 5; VY = -3.6;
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
  const drawn = new Map();
  function parts(id, sec) {
    if (!has(id)) return [];
    ready();
    const L = levels(sec), key = id + L.join('');
    if (!drawn.has(key)) { if (drawn.size > 60) drawn.clear(); drawn.set(key, (TANKS[id] ? tank(TANKS[id], L) : arm(ARMS[id], L)).filter(x => x[4]).map(([k, p, s, d, svg]) => ({ k, p, s, d, svg }))); }
    return drawn.get(key);
  }
  function model(id, { sec, done = PHASES, held = done >= PHASES, now: at = -1, was = null, n = 0, alone = false } = {}) {
    const now = parts(id, sec).filter(x => !alone || x.k !== 'soldier'), old = was ? new Map(parts(id, was.sec).map(x => [x.k, x])) : null;
    const on = (p, d, h) => (p >= PHASES ? h : p < d);
    return now.map(x => {
      const there = on(x.p, done, held);
      if (!there && x.p >= PHASES) return '';
      const o = old && old.get(x.k), before = old && o && on(x.p, was.done, was.held !== undefined ? was.held : was.done >= PHASES), moved = old && there && (!before || o.svg !== x.svg);
      const draw = moved ? x.svg.replace(/<path class="k-(?!s3)/g, m => m.replace('<path', '<path pathLength="1"')) : x.svg;
      return (moved && before ? `<g class="out" aria-hidden="true">${o.svg}</g>` : '')
        + `<g class="cak-p ${there ? 'done' : x.p === at ? 'todo now' : 'todo'}${moved ? ' in' + (n % 2 ? ' n1' : '') : ''}" data-k="${x.k}" data-p="${x.p}"${moved ? ` style="--dx:${x.d[0]}px;--dy:${x.d[1]}px"` : ''}>${draw}</g>`;
    }).join('');
  }

  /* where a model stands in the sheet, and the part of it a small picture shows */
  const floor = id => (TANKS[id] ? GROUND : 176);
  const view = id => (TANKS[id] ? '20 26 280 140' : '14 26 292 136');
  /* ── the scenes behind a painted model: a proving ground for a tank, the armoury's wall for a small arm ── */
  const ridge = (y, h, seed, step, foot) => { const R = dice(seed); let s = `M0 ${foot}`; for (let x = 0; x <= 320; x += step) s += `L${x} ${q(y - R() * h)}`; return s + `L320 ${foot}Z`; };
  const pines = (y, seed) => { const R = dice(seed); let s = `M0 ${y + 8}`; for (let x = 0; x < 320;) { const w = 3 + R() * 4, h = 4 + R() * 9; s += `L${q(x)} ${y}L${q(x + w / 2)} ${q(y - h)}L${q(x + w)} ${y}`; x += w * .8; } return s + `L320 ${y + 8}Z`; };
  const fill = (d, c, o = 1) => `<path d="${d}" style="fill:${c}${o < 1 ? `;fill-opacity:${o}` : ''}"/>`, k = c => `var(--k-${c})`;
  const stage = {};
  function ground() {
    const R = dice(41), y = 114, tuft = [], stone = [], rut = [], star = seq(46, () => ring([R() * 320, R() * 84, .3 + R() * .5]));
    for (let i = 0; i < 34; i++) { const u = R() * 316, v = y + 6 + R() * R() * 76, s = .5 + (v - y) / 60; (i % 3 ? tuft : stone).push(i % 3 ? `M${q(u)} ${q(v)}l${q(-1.6 * s)} ${q(-3 * s)}M${q(u)} ${q(v)}l${q(.2 * s)} ${q(-3.8 * s)}M${q(u)} ${q(v)}l${q(1.8 * s)} ${q(-2.6 * s)}` : ell(u, v, 2.4 * s, 1.1 * s)); }
    for (let x = -4; x < 300; x += 7.4) rut.push(`M${q(x)} 162l3.4-2.2`, `M${q(x + 5)} 146.4l2.6-1.6`);
    return `<rect width="320" height="200" fill="url(#cak-sk)"/>${fill(star.join(''), k('star'))}<circle cx="66" cy="70" r="62" fill="url(#cak-su)"/>${fill(ell(66, 70, 9, 9), k('moon'), .9)}${fill('M196 44c8-7 20-6 25 0 9-3 17 1 19 6h-52c1-3 4-6 8-6ZM30 38c6-5 15-4 19 0 6-2 12 1 14 4H22c1-2 4-4 8-4ZM262 72c6-4 14-3 17 0 6-2 11 0 13 4h-40c2-2 5-4 10-4Z', k('cl'))}`
      + fill(ridge(92, 26, 5, 20, 120), k('hl1'), .8) + fill(ridge(104, 14, 12, 16, 122), k('hl2')) + fill(pines(y, 3), k('hl3')) + `<rect y="${y}" width="320" height="${200 - y}" fill="url(#cak-gd)"/>` + fill('M0 159.4H300L292 164.4H0ZM0 143.8H318L314 147.4H0Z', k('fl2'), .55)
      + `<path d="${rut.join('')}" fill="none" style="stroke:var(--k-fl2);stroke-width:1.2;stroke-opacity:.8"/><path d="${tuft.join('')}" fill="none" stroke-linecap="round" style="stroke:var(--k-b3);stroke-width:.8"/>` + fill(stone.join(''), k('fl2'), .8)
      + `<ellipse cx="156" cy="155" rx="142" ry="13" fill="url(#cak-gs)"/><ellipse cx="146" cy="160" rx="112" ry="5" fill="url(#cak-gs)"/>` + [[34, 156, 26, 9], [16, 150, 22, 10], [52, 161, 18, 5]].map(([x, u, a, b]) => `<ellipse cx="${x}" cy="${u}" rx="${a}" ry="${b}" fill="url(#cak-du)"/>`).join('');
  }
  function armoury() {
    const plank = seq(9, i => `M${i * 40 - 12} 0V172`).join(''), R = dice(8), knots = seq(26, () => { const x = R() * 320, y = R() * 168; return `M${q(x)} ${q(y)}q${q(R() * 2 - 1)} 9 0 ${q(12 + R() * 16)}`; }).join('');
    return `<rect width="320" height="200" fill="url(#cak-wl)"/><path d="${plank}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/><path d="${knots}" fill="none" stroke="#000" stroke-opacity=".14" stroke-width=".8"/>`
      + `<rect x="8" y="29" width="304" height="124" rx="5" style="fill:var(--k-u)"/><rect x="8" y="29" width="304" height="124" rx="5" fill="url(#cak-gv)"/><rect x="11" y="32" width="298" height="118" rx="3.4" fill="#000" fill-opacity=".45"/><rect x="12.4" y="33.6" width="295.2" height="115" rx="2.8" fill="url(#cak-ft)"/><rect x="12.4" y="33.6" width="295.2" height="115" rx="2.8" fill="url(#cak-la)"/>`
      + `<rect y="170" width="320" height="30" style="fill:var(--k-wl2)"/><rect y="170" width="320" height="3" style="fill:var(--k-w)"/><rect y="173" width="320" height="8" fill="url(#cak-ga)"/><ellipse cx="277" cy="173.6" rx="36" ry="3.4" fill="url(#cak-gs)"/>`;
  }
  /* a blueprint's paper: a glow under the drawing, the coarse lines, the line it stands on, how long it is, the frame */
  function paper(id) {
    const [a, b, y] = TANKS[id] ? [30, 282, 158] : [22, 292, 128];
    return `<rect width="320" height="200" fill="url(#cak-pa)"/><path d="M80 6V194M160 6V194M240 6V194M6 64H314M6 128H314" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width=".8"/>`
      + `<path d="M${a} ${y + 12}H${b}M${a} ${y + 7}v10M${b} ${y + 7}v10" fill="none" stroke="#dce9f7" stroke-opacity=".55" stroke-width=".7"/><path d="M${a} ${y + 12}l7-2v4ZM${b} ${y + 12}l-7-2v4Z" fill="#dce9f7" fill-opacity=".6"/><path d="M${a - 8} ${TANKS[id] ? 156 : BORE}H${b + 8}" fill="none" stroke="#9cc8ff" stroke-opacity=".45" stroke-width=".6" stroke-dasharray="9 3 2 3"/>`
      + `<path d="M6 20V6H20M300 6H314V20M314 180V194H300M20 194H6V180" fill="none" stroke="#dce9f7" stroke-opacity=".9" stroke-width="1.6"/>`;
  }
  const back = id => (stage[TANKS[id] ? 't' : 'a'] || (stage[TANKS[id] ? 't' : 'a'] = TANKS[id] ? ground() : armoury()));
  function muzzle(id, sec) {
    const lv = levels(sec)[TANKS[id] ? 1 : 0], g = TANKS[id] && TANKS[id].gun, B = !g && ARMS[id] && ARMS[id].barrel, z = (g && g.z || .5) - .5;
    if (g) return [q(g.x + g.n + lv * 5 + [1, 1, 1, 1, 6, 12][lv] + z * 34), q(g.y - z * 17)];
    return B ? [q(B.x + B.n + lv * 3.6 + [0, 0, 8, 8, 15, 15][lv]), BORE] : null;
  }
  /* a small drawing for a model's card: painted once held, else its blueprint. It is kept beside the shades, once, and the
     card only points at it, so a page of twelve cards stays light to draw again */
  const kept = new Map();
  function small(id, o = {}) {
    const svg = (o.held ? back(id) : '') + model(id, { ...o, was: null, alone: true }), box = typeof document !== 'undefined' && document.querySelector && document.querySelector('#cak-defs defs');
    if (!box || !has(id)) return svg;
    const key = 'cak-s-' + id; let g = document.getElementById(key);
    if (!g) { box.insertAdjacentHTML('beforeend', `<g id="${key}"></g>`); g = document.getElementById(key); kept.delete(key); }
    const as = (o.held ? 'pt' : 'bp') + svg;
    if (kept.get(key) !== as) { g.setAttribute('class', 'cak cak-' + (o.held ? 'pt' : 'bp')); g.innerHTML = svg; kept.set(key, as); }
    return `<use href="#${key}"/>`;
  }
  return { GROUND, SELF, TANKS, ARMS, has, parts, model, small, back, paper, view, floor, muzzle };
};

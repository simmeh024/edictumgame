/*@eager: the cleaners of a nation's save drop a shield, charge, pattern, coin face or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the Floating World Pack: thirty-two pieces out of old Japanese woodblock prints, €1.99 (28 December 2026; docs/shop.md › The Floating World Pack) ─────────
   The owner chose the theme from a list ("Do 5. 1,99 too"), saw every piece on a design sheet and said "Build it as drawn and
   release it now". A tanuki who works as a clerk runs through all of it. The pieces and where they live:
     the arms    sh-paperfan, a summer fan on its bamboo; c-tanuki, the clerk with its stamp and its ledger
     the flag    e-papercrane, fp-greatwave, f-hangscroll (the flag mounted as a picture in an alcove)
     the banner  p-hempleaf
     the map     pn-pagoda, te-mist, tb-redbridge, hx-wisteria, pl-thirtysix (the poster as a woodblock print)
     the name    t-floatworld, cd-officesea (CSS), s-bowed, a-shallows (CSS), m-curtain (CSS)
     passport    in-umbrella, ps-umbrella (0530)
     letters     lp-i-grasses, ls-fw-knot, lg-fw-bow, lm-cranepost
     money       cn-cranes, cm-kintsugi, cs-koban
     portraits   rp-sedgehat (headwear 44) and rp-foxmask (detail 34)
     newer parts np-lantern (CSS), mo-moonrabbits, pb-twocarp (functions/parpari-core.js)
     an office and an anthem style: of-teahouse (src/office/decor.json, 1130) and an-matsuri (src/anthem.js, 1140)
   What must be there the moment a nation is drawn is here, made from numbers with the Saga Pack's small kit (SGK), the Medieval
   Pack's (MDK) and the pack's own (FWK). The large pictures are the lazy page game/lazy/fwart.js, asked for the first time one is
   about to show (fwArt); until then each has a plain stand-in. Words in brushed letters are outlines, not a font. What is
   Japanese here says what it should: the seal on a finished paper is 済 (done), the festival's lantern 祭, the print's seal 浮世.
   There is no rising sun, no crest of a real house and no shrine gate in the pack: those belong to somebody */
const FWK=(()=>{
  const {rnd,P,L,C,G,R,keep,lg,rg,round}=MDK;const q1=v=>Math.round(v*10)/10;let QK=100,PH='',pn=0;
  const q=v=>Math.round(v*QK)/QK,uid=p=>PH?PH+p+(++pn):'fw'+p+(++czSeq);
  const U = { pap: '#f4ead2', pap2: '#e7d8b6', pap3: '#cdb98d', ink: '#1a2030', ind: '#22365e', pru: '#1c4a7a', blu: '#3d7ba6', pale: '#a5c8d0', mist: '#d9e4dc', foam: '#fbf7ea', red: '#c93f28', redd: '#8c2216', redl: '#ea8f73', pink: '#eab3a4', och: '#dda640', ochl: '#f3d68c', ochd: '#96661c', grn: '#5f8159', grnd: '#2c4a3a', grnl: '#a9c39a', brn: '#87603f', brnd: '#523524', brnl: '#c49a6c', dk: '#2e2523', plum: '#6b4766', lil: '#b9a3cf' };
  const ln = (d, c, w, x = '') => L(d, c, w, round + ' ' + x), st = (w = 1.7, c = U.ink) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const el = (x, y, a, b, f, z = '') => `<ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(a)}" ry="${q(b)}" fill="${f}" ${z}/>`;
  function cr(p, closed = false, join = false) { const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; let d = `${join ? 'L' : 'M'}${q(p[0][0])},${q(p[0][1])}`; for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${q(b[0] + (c[0] - a[0]) / 6)},${q(b[1] + (c[1] - a[1]) / 6)} ${q(c[0] - (e[0] - b[0]) / 6)},${q(c[1] - (e[1] - b[1]) / 6)} ${q(c[0])},${q(c[1])}`; } return d + (closed ? 'Z' : ''); }
  function along(p, N = 60, closed = false) { const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))], out = [], S = closed ? n : n - 1; for (let k = 0; k <= N; k++) { const u = Math.min(S - 1e-6, k / N * S), i = Math.floor(u), t = u - i, [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3), h = j => .5 * ((c[j] - a[j]) + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t), dx = h(0), dy = h(1), m = Math.hypot(dx, dy) || 1; out.push([f(0), f(1), dx / m, dy / m]); } return out; }
  /* bands of mist with round ends: bars = [[x0, x1], …] from the top, h thick, g apart */
  function mistPath(bars, y, h, g) { const r = h / 2, s = g / 2, n = bars.length; let d = `M${q(bars[0][0] + r)},${q(y)}`, v = y; for (let i = 0; i < n; i++) { d += `H${q(bars[i][1] - r)}A${q(r)},${q(r)} 0 0 1 ${q(bars[i][1] - r)},${q(v + h)}`; if (i < n - 1) { const x = Math.min(bars[i][1], bars[i + 1][1]) - r - (bars[i][3] ?? h * 1.4); d += `H${q(x)}A${q(s)},${q(s)} 0 0 0 ${q(x)},${q(v + h + g)}`; } v += h + g; } v -= h + g; for (let i = n - 1; i >= 0; i--) { d += `H${q(bars[i][0] + r)}A${q(r)},${q(r)} 0 0 1 ${q(bars[i][0] + r)},${q(v)}`; if (i) { const x = Math.max(bars[i][0], bars[i - 1][0]) + r + (bars[i - 1][2] ?? h * 1.4); d += `H${q(x)}A${q(s)},${q(s)} 0 0 0 ${q(x)},${q(v - g)}`; } v -= h + g; } return d + 'Z'; }
  /* the claws of foam: one paw of three hooks, at the origin, reaching to the right and falling over */
  const CLAW = 'M-2,-4.6C3,-7.6 9.5,-6.8 12.5,-2.6C14.2,-.2 14.2,3.4 12.2,6C11.9,3.2 10.9,1.5 8.8,1.1C9.2,4 8.2,6.6 5.9,8.2C6.1,5.4 5.3,3.6 3.3,3C3.2,5.2 1.8,7 -.6,7.7C.1,5.6 -.3,4.2 -2,3.6Z';
  let CW = '';
  const claw = (x, y, a, s, f = U.foam, c = U.ink, w = 1.2, flip = 1) => CW ? `<use href="#${CW}" stroke-width="${q1(w / s)}" transform="translate(${q(x)} ${q(y)}) rotate(${Math.round(a)}) scale(${q1(s)})"/>` : G(`translate(${q(x)} ${q(y)}) rotate(${q(a)}) scale(${q(s)} ${q(s * flip)})`, P(CLAW, f, `stroke="${c}" stroke-width="${q(w / s)}" stroke-linejoin="round"`));
  /* the Great Wave in a box of 600 × 400, breaking to the right: its back B and its hollow I, and everything between them follows the two */
  const WB = [[-30, 420], [48, 338], [104, 250], [148, 172], [200, 112], [262, 70], [330, 50], [400, 56], [458, 86], [496, 130], [508, 176]], WI = [[452, 410], [372, 368], [326, 322], [306, 270], [312, 220], [336, 172], [374, 141], [420, 130], [455, 137], [482, 152], [503, 174]];
  function wave({ sea = U.pru, deep = U.ind, pale = U.pale, foam = U.foam, ink = U.ink, w = 2.2, spray = true, flat = false, seed = 5 } = {}) {
  const id = uid('wv'), lerp = t => WB.map((p, i) => [p[0] + (WI[i][0] - p[0]) * t, p[1] + (WI[i][1] - p[1]) * t]), body = cr(WB) + cr([...WI].reverse(), false, true) + 'Z', Rn = rnd(seed);
  const strip = (a, b, i0, i1) => { const A = lerp(a).slice(i0, i1), B = lerp(b).slice(i0, i1); B[B.length - 1] = A[A.length - 1]; return cr(A) + cr(B.reverse(), false, true) + 'Z'; };
  let s = `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>` + P(body, sea) + `<g clip-path="url(#${id})">` + (flat ? '' : P(strip(0, .13, 0, 8), deep)) + [[.18, .25, 0, 9], [.33, .395, 0, 10], [.47, .53, 0, 10], [.6, .655, 0, 10], [.72, .77, 0, 10], [.83, .875, 0, 9], [.925, .96, 0, 9]].map(([a, b, c, e]) => P(strip(a, b, c, e), pale)).join('') + (flat ? '' : ln(cr(lerp(.29)) + cr(lerp(.565)) + cr(lerp(.8)), deep, w * .6, 'opacity=".7"')) + '</g>' + ln(body, ink, w);
  /* the foam: a band inside the crest with a lobed edge, then the claws, three rows deep at the tip */
  const top = along(WB, 200).slice(82), inn = []; for (let i = 0; i < top.length; i += 1) { const u = i / (top.length - 1), dp = 6 + 34 * Math.sin(Math.min(1, u * 1.15) * Math.PI * .62), k = i / 9; const p = top[i], bump = dp + 5.5 * Math.abs(Math.sin(k * Math.PI)); inn.push([p[0] - p[3] * bump, p[1] + p[2] * bump]); }
  { let o = ''; for (let i = 4; i < top.length - 3; i += 7) { const p = top[i], u = i / top.length, a = Math.atan2(p[3], p[2]) * 180 / Math.PI; o += claw(p[0] - p[3] * 7, p[1] + p[2] * 7, a - 62 + 26 * u + (Rn() - .5) * 16, (1.25 + 1.25 * u) * (.88 + Rn() * .3), foam, ink, w * .72); } s += o; }
  s += `<g>` + P('M' + top.map(p => `${q(p[0])},${q(p[1])}`).join('L') + 'L' + inn.reverse().map(p => p.map(q).join(',')).join('L') + 'Z', foam, st(w * .8, ink));
  const row = (n0, n1, st_, off, sc, turn) => { let o = ''; for (let i = n0; i < n1; i += st_) { const p = top[Math.min(top.length - 1, i)], u = i / top.length, a = Math.atan2(p[3], p[2]) * 180 / Math.PI; o += claw(p[0] - p[3] * off(u), p[1] + p[2] * off(u), a - turn * (1 - u * .5) + (Rn() - .5) * 14, sc(u) * (.88 + Rn() * .26), foam, ink, w * .72); } return o; };
  s += row(18, top.length - 4, 8, u => 19 - 4 * u, u => .9 + .9 * u, 22) + row(6, top.length, 9, u => 9, u => .8 + 1.05 * u, 34) + '</g>';
  const tip = top[top.length - 1]; s += [[-4, 6, 62, 2.3], [-14, -2, 84, 1.9], [6, -8, 40, 2.3], [-24, -8, 104, 1.6], [-37, -14, 116, 1.35], [-51, -18, 124, 1.15]].map(([x, y, a, z]) => claw(tip[0] + x, tip[1] + y, a, z, foam, ink, w * .72)).join('');
  let dots = ''; if (spray) for (let i = 0; i < 46; i++) { const p = top[Math.floor(20 + Rn() * (top.length - 20))], r = 34 + Rn() * 62, a = -.9 + Rn() * 1.7; const X = p[0] + (p[3] * Math.cos(a) + p[2] * Math.sin(a)) * r + 8, Y = p[1] + (-p[2] * Math.cos(a) + p[3] * Math.sin(a)) * r + Rn() * 24, z = .8 + Rn() * 2; if (CW) dots += `M${q(X)},${q(Y)}h.01`; else s += C(X, Y, z, foam, flat ? '' : `stroke="${ink}" stroke-width="${q(w * .22)}"`); }
  if (dots) s += ln(dots, ink, 4.6) + ln(dots, foam, 3.2);
  return s;
  }
  /* a long swell: its crest y = f(x) from x0 to x1, filled down to yb, streaked along the crest, foam where asked: [[x, n, size], …] */
  function swell(pts, yb, { sea = U.pru, pale = U.pale, foam = U.foam, ink = U.ink, w = 2, rows = 4, gap = 15, caps = [] } = {}) { const id = uid('sw'), top = cr(pts), x0 = pts[0][0], x1 = pts[pts.length - 1][0], body = `${top}L${x1},${yb}L${x0},${yb}Z`; let s = `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>` + P(body, sea) + `<g clip-path="url(#${id})">`;
  for (let i = 1; i <= rows; i++) { const o = i * gap, A = pts.map(([x, y], k) => [x + i * 7, y + o + k % 2 * 2]), B = pts.map(([x, y], k) => [x + i * 7, y + o + gap * (.18 + .2 * Math.abs(Math.sin(k * 1.7 + i)))]); s += P(cr(A) + cr(B.reverse(), false, true) + 'Z', pale); } s += '</g>' + ln(top, ink, w);
  const al = along(pts, 160); for (const [x, n, z] of caps) { for (let i = 0; i < n; i++) { const xx = x + i * z * 7.2, p = xx > x1 + 14 ? null : al.find(p => p[0] >= Math.min(xx, x1 - .5)) ; if (p) s += claw(p[0], p[1] + 2 * z, Math.atan2(p[3], p[2]) * 180 / Math.PI - 18 + i * 9, z * (.8 + .5 * i / n), foam, ink, w * .7); } } return s; }
  /* ── the Tanuki, 200 × 262: on its hind legs, a leaf on its head, its stamp raised and the ledger in its other paw ──
  full: in its colours; else in two, c the beast and d its lines */
  const TB = 'M100,108C128,108 145,124 154,150C163,176 166,202 156,224C148,241 126,248 100,248C74,248 52,241 44,224C34,202 37,176 46,150C55,124 72,108 100,108Z', TL = 'M100,140C125,140 139,162 139,190C139,217 123,235 100,235C77,235 61,217 61,190C61,162 75,140 100,140Z';
  const TT = 'M146,214C168,220 190,206 195,180C200,152 189,130 172,117C175,134 167,146 157,157C146,170 140,196 146,214Z';
  const TH = 'M100,28C118,28 134,34 145,45C151,51 155,58 157,65C165,72 175,80 181,92C171,91 164,94 159,99C151,117 128,129 100,129C72,129 49,117 41,99C36,94 29,91 19,92C25,80 35,72 43,65C45,58 49,51 55,45C66,34 82,28 100,28Z';
  const EYE = 'M91,69C83,62 68,63 58,73C49,82 46,95 53,100C61,105 75,101 84,93C92,86 96,75 91,69Z';
  const LEAF = 'M0,0C-9,-4 -15,-13 -12,-25C-10,-33 -5,-38 0,-45C5,-38 10,-33 12,-25C15,-13 9,-4 0,0Z';
  const mir = s => G('translate(200 0) scale(-1 1)', s);
  function tanuki({ c = '#fff', d = U.ink, full = false, sw = 2.6, fur = U.brn, furd = U.brnd, pale = '#efddb9', mask = U.dk, leaf = U.grn, robe = null, pose = 'stamp', eye = '#fff', shut = false, band = null, headOnly = false } = {}) {
  const id = uid('tn'), F = full ? fur : c, B = full ? pale : c, M = full ? mask : d, s = st(full ? sw * .85 : sw, d);
  const ear = P('M57,49C44,44 38,30 43,20C49,11 65,13 74,24C76,28 77,32 77,36Z', M, s) + P('M58,42C50,38 47,30 50,24C54,20 62,22 67,29Z', full ? U.brnl : c);
  const foot = P('M50,240C46,227 57,220 71,223C84,226 91,238 87,248C80,256 56,256 50,240Z', M, s) + ln('M58,252Q56,246 58,241M67,254Q65,247 67,242M76,254Q75,248 77,243', full ? U.brnl : c, sw * .6);
  let tuft = ''; for (const [x, y, a] of [[47, 160, 200], [42, 176, 195], [40, 193, 188], [41, 210, 175], [153, 176, -15], [158, 193, -8], [158, 210, 5]]) { const t = a * Math.PI / 180; tuft += `M${x},${y}q${q(4 * Math.cos(t))},${q(4 * Math.sin(t) + 1)} ${q(6 * Math.cos(t))},${q(6 * Math.sin(t) + 5)}`; }
  let fz = ''; if (full) { const Rn = rnd(7); for (let i = 0; i < 40; i++) { const l = i % 2, x = (l ? 146 : 46) + (Rn() - .5) * 12, y = 150 + Rn() * 78; fz += `M${q(x)},${q(y)}l${q((l ? 1 : -1) * 1.5)},6`; } }
  const armL = (full ? '' : P('M56,134C40,142 26,160 24,178C23,190 34,196 43,190C52,182 60,170 68,158Z', c, `stroke="${c}" stroke-width="${sw * 2.6}"`)) + P('M56,134C40,142 26,160 24,178C23,190 34,196 43,190C52,182 60,170 68,158Z', M, s), book = G('translate(29 199) rotate(-9)', P('M-19,-24H19V25H-19Z', full ? U.pap : c, s) + P('M-19,-24H19V-15H-19Z', full ? U.red : d) + ln('M-9,-8V18M0,-8V14M9,-8V18', d, sw * .62) + ln('M-19,-24C-26,-32 -10,-38 -6,-28', d, sw * .7)) + (full ? '' : P('M22,170C14,172 12,184 20,190C28,196 42,194 44,184C45,176 34,168 22,170Z', c, `stroke="${c}" stroke-width="${sw * 2.2}"`)) + P('M22,170C14,172 12,184 20,190C28,196 42,194 44,184C45,176 34,168 22,170Z', M, s) + ln('M20,178Q26,181 31,178M21,184Q27,187 33,184', full ? U.brnl : c, sw * .55);
  const halo = full ? '' : `stroke="${c}" stroke-width="${sw * 2.6}" stroke-linejoin="round"`, dark = d_ => (full ? '' : P(d_, c, halo)) + P(d_, M, s);
  const armR = 'M144,132C156,130 164,118 166,104C166,92 175,86 184,89C194,92 195,104 191,116C185,136 172,152 152,162Z';
  const stampr = pose === 'stamp' ? G('translate(181 92) rotate(16)', P('M-5,6C-5,-6 -6,-16 -9,-24H9C6,-16 5,-6 5,6Z', full ? U.brnl : c, s) + P('M-17,-40H17V-24H-17Z', full ? U.brn : c, s) + (full ? ln('M-13,-29H13', U.brnl, 1.2) : '') + P('M-15,-47H15V-40H-15Z', full ? U.red : d, s)) + dark(armR) + ln('M170,99Q178,95 188,99M170,106Q178,102 189,106', full ? U.brnl : c, sw * .55) : pose === 'sit' ? dark('M144,134C160,142 174,160 176,178C177,190 166,196 157,190C148,182 140,170 132,158Z') : '';
  const stick = G('translate(181 92) rotate(16)', R(-4, -62, 8, 74, full ? U.brnl : c, s + ' rx="4"')), armD = stick + dark(armR) + ln('M170,99Q178,95 188,99M170,106Q178,102 189,106', full ? U.brnl : c, sw * .55), hb = band ? P('M44,66C68,51 132,51 156,66L152.5,55C130,42 70,42 47.5,55Z', band, s) + P('M152,57C160,50 168,48 172,52C168,58 162,61 156,62ZM154,61C163,60 170,64 171,70C164,71 158,68 154,65Z', band, s) : '';
  const face = (full ? P('M100,34C110,34 117,42 115,56C113,68 108,76 100,76C92,76 87,68 85,56C83,42 90,34 100,34Z', pale, 'opacity=".75"') : '') + P(EYE, M) + mir(P(EYE, M)) + (full ? ln('M54,69C60,60 74,57 86,62', pale, 4.5) + mir(ln('M54,69C60,60 74,57 86,62', pale, 4.5)) : '')
  + P('M100,84C114,84 125,93 125,104C125,115 114,121 100,121C86,121 75,115 75,104C75,93 86,84 100,84Z', full ? '#f8ecd0' : c, full ? '' : `stroke="${d}" stroke-width="${sw * .5}"`) + P('M89,89C93,84.5 107,84.5 111,89C112,95 105,99.5 100,99.5C95,99.5 88,95 89,89Z', d) + el(97, 88.5, 3, 1.5, full ? '#fff' : c, 'opacity=".8"') + ln('M100,99.5V105M100,105C96,112 86,112 82,106M100,105C104,112 114,112 118,106', d, sw * .85) + (full ? P('M94,109C96,115 104,115 106,109C102,111 98,111 94,109Z', U.red) : '')
  + (shut ? ln('M63,86Q71,92 79,83', eye, sw * 1.1) + mir(ln('M63,86Q71,92 79,83', eye, sw * 1.1)) : [71.5, 128.5].map((x, i) => C(x, 83, 8.2, full ? eye : c) + C(x + (i ? -1.5 : 1.5), 84, 4.3, d) + C(x + (i ? -3 : 0), 82, 1.5, full ? '#fff' : c)).join('')) + ln('M70,104L50,102M71,109L52,113M130,104L150,102M129,109L148,113', d, sw * .38);
  const lf = leaf === null ? '' : G('translate(100 33) rotate(10)', P(LEAF, full ? leaf : c, s) + ln('M0,2V-36M0,-10L-7,-16M0,-10L7,-16M0,-19L-7,-25M0,-19L7,-25M0,-28L-4,-32M0,-28L4,-32', full ? U.grnd : d, sw * .55));
  const head = ear + mir(ear) + P(TH, F, s) + `<clipPath id="${id}h"><path d="${TH}"/></clipPath><g clip-path="url(#${id}h)">` + (full ? P('M19,92C36,88 46,100 60,112C74,122 86,126 100,130C114,126 126,122 140,112C154,100 164,88 181,92L160,140H40Z', pale, 'opacity=".8"') : '') + '</g>' + face + hb + ln(TH, d, full ? sw * .85 : sw) + lf;
  if (headOnly) return head;
  return P(TT, F, s) + `<clipPath id="${id}t"><path d="${TT}"/></clipPath><g clip-path="url(#${id}t)">` + P('M160,112H205V150C190,156 176,152 164,146Z', M) + (full ? ln('M146,214C168,220 190,206 195,180', furd, 9, 'opacity=".5"') : '') + '</g>' + ln(TT, d, full ? sw * .85 : sw) + P(TB, F, s) + `<clipPath id="${id}b"><path d="${TB}"/></clipPath><g clip-path="url(#${id}b)">` + (full ? ln('M154,150C163,176 166,202 156,224C148,241 126,248 100,248', furd, 14, 'opacity=".45"') + ln(fz, furd, 1.3, 'opacity=".7"') : '') + (robe || '') + '</g>' + P(TL, B, full ? st(sw * .5, furd) : st(sw * .7, d)) + (full ? ln('M100,235C123,235 139,217 139,190', '#cbb083', 5, 'opacity=".6"') : '') + ln('M96,206Q100,209 104,206', d, sw * .7) + ln(TB, d, full ? sw * .85 : sw) + foot + mir(foot) + (pose === 'drum' ? mir(armD) + armD : armL + book + stampr) + head;
  }
  const tanukiAt = (x, y, s, o = {}, rot = 0) => G(`translate(${q(x)} ${q(y)}) rotate(${rot}) scale(${s}) translate(-100 -125)`, tanuki(o));
  /* ── the Paper Crane, 200 × 160, flying to the left: folded from one sheet ── */
  function crane({ c = '#fff', d = U.ink, sw = 2.4, full = false, sh = .16 } = {}) { const s = st(sw, d), T = (pts, k) => P('M' + pts.map(p => p.join(',')).join('L') + 'Z', c, s) + (k ? P('M' + pts.map(p => p.join(',')).join('L') + 'Z', d, `opacity="${q(k * sh)}"`) : '');
  return T([[114, 100], [196, 44], [128, 118]], 2) + T([[114, 100], [196, 44], [120, 90]], 0) + T([[98, 96], [132, 92], [72, 6]], 2.2) + T([[132, 92], [72, 6], [112, 60]], 1) + T([[84, 104], [92, 94], [30, 42]], 0) + T([[84, 104], [30, 42], [78, 112]], 1.7) + T([[30, 42], [36.5, 49.5], [6, 60]], 1) + T([[78, 108], [104, 148], [134, 104], [106, 88]], 0) + T([[78, 108], [104, 148], [106, 88]], 1.2) + T([[84, 106], [142, 106], [138, 2]], 0) + T([[84, 106], [116, 106], [138, 2]], 1); }
  const craneAt = (x, y, s, o = {}, rot = 0) => G(`translate(${q(x)} ${q(y)}) rotate(${rot}) scale(${s}) translate(-100 -76)`, crane(o));
  /* a drawing with places left in it: its ids begin with \u0001 and its numbers have one decimal, so that it can be kept and used again */
  const mould=(k,f)=>keep('fw'+k,()=>{const a=[QK,PH,pn];QK=10;PH='\u0001';pn=0;try{return f();}finally{[QK,PH,pn]=a;}}),cast=(s,...v)=>{const id='fwm'+(++czSeq);return s.replace(/[\u0001-\u0008]/g,c=>c==='\u0001'?id:v[c.charCodeAt(0)-2]);};
  /* the wave of the flag, in five colours to be filled in (\u0002 the paper, \u0003 the sea, \u0004 the foam, \u0005 the pale, \u0006 the deep); its claws are one drawing, used over and over */
  const flagWave=()=>mould('flag',()=>{CW='\u0001k';try{const t={sea:'\u0003',deep:'\u0006',pale:'\u0005',foam:'\u0004'};
    return `<defs><path id="\u0001k" d="${CLAW}" fill="\u0004" stroke="${U.ink}" stroke-linejoin="round"/></defs>`+R(0,0,300,200,'\u0002')+G('translate(-26 -6) scale(.505)',(QK=1,wave({...t,w:3})))
      +(QK=10,swell)([[-6,176],[40,184],[96,176],[150,156],[196,150],[246,168],[306,160]],206,{...t,w:1.6,gap:11,rows:3,caps:[[176,8,1.12],[284,4,.9]]})+swell([[-6,186],[44,178],[90,190],[140,196],[200,184],[250,192],[306,184]],206,{...t,w:1.6,gap:9,rows:2,caps:[[28,6,.95],[190,5,.85]]});}finally{CW='';}});
  return {q,uid,rnd,P,L,C,G,R,keep,lg,rg,round,U,ln,st,el,cr,along,mistPath,wave,swell,tanuki,tanukiAt,crane,craneAt,LEAF,mould,cast,flagWave};
})();

/* ── the large pictures: a lazy page of the pack's own, as the Medieval Pack's (mdArt) ── */
LZ_API.fwart=()=>({FWK});
const FW_ART={ask:false};
function fwArt(){
  try{const m=LZ.mods.fwart;if(m)return m;
    if(!FW_ART.ask&&!LZ.bad.fwart){FW_ART.ask=true;lzLoad('fwart').then(fwCome,()=>{FW_ART.ask=false;});}
  }catch(e){}
  return null;
}
function fwCome(){
  const m=LZ.mods.fwart;if(!m)return;SHOP_PIN['pn-pagoda']=m.pin('pn-pagoda')||SHOP_PIN['pn-pagoda'];
  try{const el=document.createElement('style');el.id='fw-art';el.textContent=':root{'+[['sea','card','sea'],['knot','wax','knot'],['post','post','crane'],...['cloud','dusk','reeds','tuft'].map(k=>[k,'paper',k])].map(([v,k,id])=>`--fw-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{for(const e of document.querySelectorAll('path[data-fw]'))e.setAttribute('d',m.say(e.dataset.fw));}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}
/* words that come with the pictures: a path that waits for its words says which (data-fw), and fwCome fills it */
const fwSay=k=>{const m=fwArt();return m?m.say(k):'M0,0';},fwWord=(k,c,x,y,s,a)=>`<path data-fw="${k}" d="${fwSay(k)}" fill="${c}" transform="translate(${x} ${y}) scale(${s})"${a?' '+a:''}/>`;

/* ── 1. the Paper Fan, a shield: a stiff summer fan. The field is its paper, with the split bamboo showing through; the red
   binding, the foot and the handle are drawn over the field, and charges and a bordure keep inside the binding ── */
const FW_FAN='M50,3C79,3 97,20 97,45C97,69 81,86 61,93.5C57,95 54,96.5 53,99H47C46,96.5 43,95 39,93.5C19,86 3,69 3,45C3,20 21,3 50,3Z',FW_FANI='M50,9.5C75,9.5 90.5,24 90.5,45C90.5,65 77,80 59,87.2C55.5,88.6 52.5,90.2 50,92.4C47.5,90.2 44.5,88.6 41,87.2C23,80 9.5,65 9.5,45C9.5,24 25,9.5 50,9.5Z';
const FW_BORD=FW_FAN+'M50,18.6C69.5,18.6 81.4,29.6 81.4,45.4C81.4,60.6 71,72 56.8,77.4C53.8,78.6 51.6,79.8 50,81.2C48.4,79.8 46.2,78.6 43.2,77.4C29,72 18.6,60.6 18.6,45.4C18.6,29.6 30.5,18.6 50,18.6Z';
const fwRibs=()=>FWK.keep('fwribs',()=>{const {q,ln}=FWK;let d='';for(let i=-9;i<=9;i++){const t=(-90+i*8.6)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);d+=`M50,97Q${q(50+34*c*.92)},${q(97+40*s)} ${q(50+94*c)},${q(97+94*s)}`;}return ln(d,'#000',1.1,'opacity=".13"')+ln(d,'#fff',.8,'opacity=".2" transform="translate(.7 0)"');});
function fwRim(){
  const {U,P,R,ln,st,lg}=FWK,id='fwr'+(++czSeq),foot='M23,82.5C32,93.5 41,96 50,96C59,96 68,93.5 77,82.5';
  return `<defs>${lg(id,[[0,'#8f6a35'],[.3,'#ecd08d'],[.55,'#d2a95a'],[1,'#7d5a2a']],1,0)}</defs>`+P('M45.2,90H54.8V115.5C54.8,118.2 52.5,119.3 50,119.3C47.5,119.3 45.2,118.2 45.2,115.5Z',`url(#${id})`,st(1.9))+ln('M45.4,104H54.6M45.4,105.8H54.6','#6b4a20',.8)
    +P(FW_FAN+FW_FANI,U.red,'fill-rule="evenodd"')+ln('M9,30C14,16 29,7 48,6.2','#e8795c',1.7,'opacity=".9"')+ln(FW_FANI,U.ink,1.4)+ln(foot,U.ink,5)+ln(foot,'#dcb667',2.9)+ln('M26,84.6C34,92.6 42,94.9 50,94.9','#fff3cc',.8)+R(44.2,92.8,11.6,6.4,U.ink,'rx="1.2"')+R(45.2,93.8,9.6,4.4,U.ochl,'rx=".8"')+ln('M47.6,94V98M50,94V98M52.4,94V98',U.ochd,.7);
}
CZ_SHIELDS.paperfan='Paper fan';CZ_SH_SHOP.paperfan='sh-paperfan';
czShieldPath=(f=>function(s){return s==='paperfan'?FW_FAN:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='paperfan'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>fwRim()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='paperfan')return f.apply(this,arguments);
  let y=47.5,s=.62;if(a.d==='chief'){y=58;s*=.72;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;return {x:50,y,s};
})(czChargePos);
czDivBody=(f=>function(d,b,sp){return d==='bordure'&&sp===FW_FAN?`<path d="${FW_BORD}" fill="${b}" fill-rule="evenodd"/>`:f.apply(this,arguments);})(czDivBody);
agLayer=(f=>function(key,m){return f.call(this,key,key==='sh|paperfan'?`<path d="${FW_FANI}"/>`:m);})(agLayer);
czChargeSpots=(f=>function(a){
  const sp=f.apply(this,arguments);if(!a||a.s!=='paperfan'||a.cn!==2&&a.cn!==3||a.ca&&a.ca!=='pale'&&a.ca!=='fess')return sp;
  const p=czChargePos(a);return czArrFit(a,sp,typeof a.px==='number'?a.px:p.x,typeof a.py==='number'?a.py:p.y,a.ps||1);
})(czChargeSpots);

/* ── 2. the Tanuki, a charge for the arms: a clerk with a leaf on its head, its stamp raised, the ledger under its arm.
   3. the Paper Crane, an emblem for the flag: one colour, its folds paler where the paper turns away ── */
czCharge=(f=>function(k,c,d,flat){return k==='tanuki'?FWK.tanukiAt(48,53,.364,{c,d,sw:flat?3.2:4.2,eye:flat?'none':c}):f.apply(this,arguments);})(czCharge);
CZ_CHB.tanuki='a tanuki rampant, a leaf upon its head, holding a stamp and a ledger';
EMBLEMS['e-papercrane']='Paper Crane';if(!CZ_EMBS.includes('e-papercrane'))CZ_EMBS.push('e-papercrane');FG_EU.add('e-papercrane');
/* one colour, so the folds are cut out of it (a mask). Each part is cut free of the one behind it by a line round itself, drawn
   before it is filled: no part loses its own edge, and the thin neck and the beak stay whole however small the flag is */
const FW_CRANE=[[[[114,100,196,44,128,118],2],[[114,100,196,44,120,90],0],'M114,100L156,71.3'],[[[98,96,132,92,72,6],2.2],[[132,92,72,6,112,60],1.2]],[[[84,104,92,94,30,42],0],[[84,104,30,42,78,112],1.7],[[30,42,37.5,50.5,6,60],1],'M84,104L46,61.6M38.6,50.4L31,44.4'],[[[78,108,104,148,134,104,106,88],0],[[78,108,104,148,106,88],1.2],'M104.4,140L106,88'],[[[84,106,142,106,138,2],0],[[84,106,116,106,138,2],1],'M116,106L135.4,14']];
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-papercrane')return f.apply(this,arguments);
  const {q,P,ln}=FWK,s=r/72,id='fwc'+(++czSeq),poly=t=>'M'+t[0].join(',').replace(/(-?[\d.]+,-?[\d.]+),/g,'$1L')+'Z';
  const m=FW_CRANE.map(g=>{const t=g.filter(Array.isArray),d=t.map(poly).join('');return P(d,'#000','stroke="#000" stroke-width="6.4" stroke-linejoin="round"')+t.map(p=>P(poly(p),'#fff')+(p[1]?P(poly(p),'#000',`opacity="${q(p[1]*.14)}"`):'')).join('')+(typeof g[g.length-1]==='string'?ln(g[g.length-1],'#000',2.8):'');}).join('');
  return `<g transform="translate(${q(x-101*s)},${q(y-76*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-6" width="210" height="164">${m}</mask><rect x="-4" y="-6" width="210" height="164" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── 4. the Great Wave, a flag pattern: the wave in the second colour over the first, its foam the third, and the emblem in
   the sky it is about to fall on ── */
FG_PAT.greatwave=(a,b,c)=>[FWK.cast(FWK.flagWave(),a,b,c,cuMix(b,c,.58),cuMix(b,'#000000',.22)),190,104,.7];
PATTERNS.greatwave=['Great Wave',3];FG_PU.greatwave='fp-greatwave';FG_PFB.greatwave='bi-h';FG_UNDER.greatwave=0;

/* ── 5. the Hanging Scroll, a frame: the flag mounted on brocade as a picture is hung in an alcove. Drawn 408 wide with the
   flag 300 of them, set at 300/408 ── */
const FW_FZ=300/408;
CZ_FR['f-hangscroll']=[54*FW_FZ,149*FW_FZ,300*FW_FZ,88*FW_FZ].map(FWK.q);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-hangscroll')return f.apply(this,arguments);
  return fwScroll().map(b=>`<g transform="translate(${FWK.q(54*FW_FZ)} ${FWK.q(149*FW_FZ)}) scale(${FW_FZ.toFixed(5)})">${FWK.cast(b)}</g>`);
})(czFrameArt);
function fwScroll(){
  const {U,q,P,L,R,C,G,ln,st,lg,mould}=FWK,H=200,X0=-30,X1=330,Y0=-92,Y1=H+66,W=X1-X0,s=st(1.8);
  /* brocade: hexagons, one in another, a flower in each */
  const kikko=(id,a,b,c)=>{const z=9,h=z*Math.sqrt(3),hx=(x,y,r)=>'M'+[0,1,2,3,4,5].map(i=>`${q(x+r*Math.cos(i*Math.PI/3))},${q(y+r*Math.sin(i*Math.PI/3))}`).join('L')+'Z',at=[[0,0],[z*3,0],[0,h],[z*3,h],[z*1.5,h/2]];
    return `<pattern id="${id}" width="27" height="${h.toFixed(3)}" patternUnits="userSpaceOnUse">`+R(0,0,27,16,a)+L(at.map(p=>hx(...p,z)).join(''),b,1.1)+L(at.map(p=>hx(...p,z*.62)).join(''),b,.6,'opacity=".8"')+L(at.map(([x,y])=>[0,1,2,3,4,5].map(i=>`M${q(x+2.3*Math.cos(i*Math.PI/3+.5))},${q(y+2.3*Math.sin(i*Math.PI/3+.5))}h.01`).join('')).join(''),c,2.3,'stroke-linecap="round"')+at.map(([x,y])=>C(x,y,1,a)).join('')+'</pattern>';};
  const strip=x=>R(x-8,Y0,16,39,'url(#\u0001g)',st(1.3))+P(`M${x-8},${Y0+39}H${x+8}L${x+5.5},${Y0+44}H${x-5.5}Z`,U.foam,st(1.1))+ln(`M${x-4},${Y0+45}V${Y0+50}M${x},${Y0+45}V${Y0+51}M${x+4},${Y0+45}V${Y0+50}`,U.foam,1.4);
  const knob=(x,m)=>G(`translate(${x} ${Y1+7}) scale(${m} 1)`,P('M0,-7H8C12,-10 18,-9 19,-4V4C18,9 12,10 8,7H0Z',U.foam,s)+ln('M8,-6V6',U.pap3,1.2)+ln('M11,-5C13,-6.5 15,-6 16,-3.5','#fff',1.3));
  return [mould('scrollA',()=>`<defs>${kikko('\u0001k',U.ind,'#c79a3c',U.ochl)+kikko('\u0001g','#c9962f','#8f5f14','#fbe7ac')}<pattern id="\u0001w" width="9" height="3" patternUnits="userSpaceOnUse"><path d="M0,1H9" stroke="${U.redd}" stroke-width=".6" opacity=".35"/></pattern></defs>`+R(X0+6,Y0+8,W,Y1-Y0+6,'#000','opacity=".16"')
      +ln(`M70,${Y0-8}L150,${Y0-48}L230,${Y0-8}`,U.ink,4.2)+ln(`M70,${Y0-8}L150,${Y0-48}L230,${Y0-8}`,U.red,2.3)+C(150,Y0-49,5,U.ochl,s)+C(148.6,Y0-50.5,1.3,'#fff')+R(X0,Y0,W,Y1-Y0,'#b8573a',s)+R(X0,Y0,W,Y1-Y0,'url(#\u0001w)')+strip(82)+strip(218)
      +R(X0,-36,W,H+66,'url(#\u0001k)',s)+R(-3,-17,306,17,'url(#\u0001g)',st(1.3))+R(-3,H,306,13,'url(#\u0001g)',st(1.3))),
    mould('scrollB',()=>`<defs>${lg('\u0001r',[[0,'#c98b5a'],[.35,'#8a4f2c'],[1,'#4a2614']])}</defs>`+R(0,0,300,H,'none',s)+L(`M1.5,${H}V1.5H300`,'#000',3,'opacity=".16"')+R(X0-6,Y0-9,W+12,11,'url(#\u0001r)',s+' rx="3"')+ln(`M${X0-1},${Y0-6.5}H${X1+1}`,'#eab98d',1.2,'opacity=".8"')+[70,230].map(x=>C(x,Y0-6,3.6,U.ochl,st(1.2))).join('')
      +knob(X0-3,-1)+knob(X1+3,1)+R(X0-4,Y1,W+8,14,'url(#\u0001r)',s+' rx="4"')+ln(`M${X0+1},${Y1+3.5}H${X1-1}`,'#eab98d',1.3,'opacity=".8"'))];
}

/* ── 6. Hemp Leaf, a banner pattern: the six-pointed lattice carpenters cut and children wore ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-hempleaf')return f.apply(this,arguments);
  const {q,L,round}=FWK,id='czp'+(++czSeq),s=74,H=s*Math.sqrt(3)/2,d=FWK.keep('hemp',()=>{let d='';for(let r=-1;r<=2;r++)for(let k=-1;k<=2;k++){const x=k*s+(r&1?s/2:0),y=r*H,A=[x,y],B=[x+s,y],D=[x+s/2,y+H],E=[x-s/2,y+H];for(const T of [[A,B,D],[A,D,E]]){const m=[(T[0][0]+T[1][0]+T[2][0])/3,(T[0][1]+T[1][1]+T[2][1])/3];d+=`M${T.map(p=>p.map(q)).join('L')}Z`+T.map(p=>`M${p.map(q)}L${m.map(q)}`).join('');}}return d;});
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="${s}" height="${(H*2).toFixed(3)}" patternUnits="userSpaceOnUse">${L(d,'currentColor',2.2,round)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── 7. the Five-Storey Pagoda beside the capital: walls and roofs, until the drawing with its doors and its spire has come ── */
const FW_PAG=(()=>{const q=FWK.q,X=62,o=[['M49,46.5V44.4H51.5V42.9H72.5V44.4H75V46.5Z','#b9b2a0']];let top=0;
  for(let i=0;i<5;i++){const y=42.9-i*6,w=7.8-i*.95,r=14.6-i*1.5,t=y-4.3;top=t-2.5;o.push([`M${q(X-w)},${q(t)}H${q(X+w)}V${q(y)}H${q(X-w)}Z`,'#c93f28'],[`M${q(X-w*.5)},${q(t+.7)}H${q(X+w*.5)}V${q(y)}H${q(X-w*.5)}Z`,'#f4ead2'],[`M${q(X-r)},${q(t+.9)}C${q(X-r*.72)},${q(t+.2)} ${q(X-w*.8)},${q(t-.8)} ${q(X-w*.58)},${q(t-2.5)}H${q(X+w*.58)}C${q(X+w*.8)},${q(t-.8)} ${q(X+r*.72)},${q(t+.2)} ${q(X+r)},${q(t+.9)}L${q(X+r*.7)},${q(t+1.3)}H${q(X-r*.7)}Z`,'#3d5a63']);}
  o.push([`M${X-1.7},${q(top)}H${X+1.7}L${X+.5},${q(top-5)}V${q(top-7.8)}H${X-.5}V${q(top-5)}Z`,'#dda640']);return o;})();
SHOP_PIN['pn-pagoda']=FW_PAG.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-pagoda',FW_PAG);

/* ── 8. Drifting Mist, the land on the map: small hills and pines, and over them bands of cloud with a gold edge, as on a
   painted screen. One piece of screen, 96 by 60, laid side by side; far out only the clouds are left ── */
const FW_TW=96,FW_TH=60,FW_MIST=FWK.keep('mist',()=>{
  const {q,mistPath}=FWK,hill=(x,y,s)=>`M${q(x-6*s)},${y}C${q(x-3.5*s)},${q(y-1.5*s)} ${q(x-2*s)},${q(y-6.5*s)} ${x},${q(y-7*s)}C${q(x+1.8*s)},${q(y-6.5*s)} ${q(x+3*s)},${q(y-2*s)} ${q(x+6.5*s)},${y}M${q(x-.8*s)},${q(y-4.5*s)}l-1.2,2.2M${q(x+1.2*s)},${q(y-4.2*s)}l.9,2`;
  const at=[[36,26],[40,27.5],[68,11],[73,12],[4,53],[50,48],[91,14],[30,9]];
  return {hill:[[46,13,1],[53,14.5,.7],[12,31,.9],[84,35,1.05],[54,38,.85],[20,55,1],[78,57,.8]].map(h=>hill(...h)).join('')+at.map(([x,y])=>`M${x},${y}v-2.4`).join(''),
    tree:at.map(([x,y])=>`M${q(x-2.3)},${q(y-2.2)}c.2,-1.5 1.3,-1.6 1.7,-1.1c.3,-1.3 1.9,-1.3 2.2,0c.5,-.5 1.5,-.3 1.5,1.1c-1.6,.7 -3.8,.7 -5.4,0Z`).join(''),
    mist:[[[[6,34],[.5,42],[12,30]],5,3.4],[[[56,86],[48,80],[60,92]],17,3.4],[[[20,44],[10,38]],33,3.4],[[[66,90],[58,94],[70,84]],41,3.4],[[[34,52]],51.5,3]].map(([b,v,h])=>mistPath(b.map(z=>[...z,3,3]),v,h,1.5)).join('')};
});
let FW_MP=null;
CTG_TE.push('te-mist');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-mist')return f.apply(this,arguments);
  const px=M.s*HEX_W;if(M.draft||px<7||!cells.length)return;const U=FWK.U,far=px<13;
  if(!FW_MP)FW_MP={hill:new Path2D(FW_MIST.hill),tree:new Path2D(FW_MIST.tree),mist:new Path2D(FW_MIST.mist)};
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;g.beginPath();for(const i of cells){hexFill(g,i,HEX_R+0.4);const x=MAP.cx[i],y=MAP.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  g.clip();g.globalAlpha=.18;g.fillStyle=col;g.fill();g.lineCap='round';g.lineJoin='round';
  for(let j=Math.floor((y0-HEX_R)/FW_TH);j*FW_TH<y1+HEX_R;j++)for(let i=Math.floor((x0-HEX_R)/FW_TW);i*FW_TW<x1+HEX_R;i++){g.save();g.translate(i*FW_TW,j*FW_TH);fwMistTile(g,U,far);g.restore();}
})(ctgFinish);
function fwMistTile(g,U,far){
  if(!far){g.globalAlpha=.62;g.strokeStyle=g.fillStyle=U.ink;g.lineWidth=.62;g.stroke(FW_MP.hill);g.fill(FW_MP.tree);g.save();g.translate(.5,.9);g.globalAlpha=.28;g.fill(FW_MP.mist);g.restore();}
  g.globalAlpha=far?.8:.94;g.fillStyle=U.foam;g.fill(FW_MP.mist);if(!far){g.strokeStyle='#c9962f';g.lineWidth=.42;g.stroke(FW_MP.mist);}
}
/* the same screen for the Shop's and Customise's picture of the land */
function fwMistSVG(own,ownD,u,id){
  const {U,P,L,ln}=FWK,M=FW_MIST,t=P(M.tree,U.ink)+ln(M.hill,U.ink,.62);
  return `<defs><pattern id="${id}m" x="-8" y="4" width="${FW_TW}" height="${FW_TH}" patternUnits="userSpaceOnUse"><g opacity=".62">${t}</g><g transform="translate(.5 .9)" opacity=".28">${P(M.mist,U.ink)}</g>${P(M.mist,U.foam,'fill-opacity=".94"')+L(M.mist,'#c9962f',.42)}</pattern></defs><path d="${ownD}" fill="url(#${id}m)"/>`;
}

/* ── 9. the Vermilion Bridge, the border on the map: a red railing over a plank deck, a post with a bronze cap at every other
   corner. As the Castle Wall's towers, the posts are counted along the whole border once and kept, so they stand still ── */
const FW_RAIL={red:'#c93f28',dk:'#3a130c',hi:'#ef8a6c',deck:'#f0dcb4',cap:'#4c7a6d',col:'#33514b'};
function fwRail(segs){
  const {q}=FWK,o={line:'',sh:'',post:'',hi:'',col:'',cap:'',lit:''},at=[];
  for(const l of mdLoops(segs)){o.line+='M'+l.map(p=>q(p[0])+','+q(p[1])).join('L')+'Z';l.forEach((p,i)=>{if(i%2===0&&(l.length-i>1||l.length<4))at.push(p);});}
  at.sort((a,b)=>a[1]-b[1]||a[0]-b[0]).forEach(([x,y])=>{const c=(a,b)=>q(x+a)+','+q(y+b);
    o.sh+=`M${c(-1.5,2)}a2.2,.8 0 1 0 4.4,0a2.2,.8 0 1 0 -4.4,0Z`;o.post+=`M${c(-1.35,-4.2)}h2.7v6.2h-2.7Z`;o.hi+=`M${c(-.6,-3.2)}v4.4`;o.col+=`M${c(-1.7,-4.9)}h3.4v1.15h-3.4Z`;
    o.cap+=`M${c(0,-9)}C${c(.5,-7.9)} ${c(1.9,-7.5)} ${c(1.7,-6.1)}C${c(1.6,-5.3)} ${c(.9,-4.9)} ${c(0,-4.9)}C${c(-.9,-4.9)} ${c(-1.6,-5.3)} ${c(-1.7,-6.1)}C${c(-1.9,-7.5)} ${c(-.5,-7.9)} ${c(0,-9)}Z`;o.lit+=`M${c(-.75,-6.7)}Q${c(-.8,-6)} ${c(-.5,-5.7)}`;});
  return o;
}
/* the railing, from the ground up: [the line's colour, its width, its dashes, where they begin] */
const FW_LINES=[['dk',4.5],['red',3.7],['dk',2.1],['deck',1.6],['dk',2,[1.25,2.083],-.2],['red',2.2,[.72,2.613],-.465]];
CTG_TB.push('tb-redbridge');
const FW_RAILS=new WeakMap();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-redbridge')return f.apply(this,arguments);
  const s=M.s,T=M.T,D=FW_RAIL,out=(i,j)=>j<0||T.owner[j]!==o;g.lineJoin='round';g.lineCap='round';const line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;p?g.stroke(p):g.stroke();},fill=(p,c)=>{g.fillStyle=c;g.fill(p);};
  if(M.draft||HEX_R*s<6.5){g.beginPath();edgeList(g,cells,out);line(null,M.col.sheet,Math.max(3.2,(mine?5.4:4.6)/s));line(null,D.dk,Math.max(2.2,(mine?4:3.4)/s));line(null,D.red,Math.max(1.4,(mine?2.6:2.1)/s));return;}
  let by=FW_RAILS.get(T);if(!by)FW_RAILS.set(T,by=new Map());let w=by.get(o);
  if(!w){const all=[],seg=[];let px=0,py=0;for(let i=0;i<MAP.N;i++)if(T.owner[i]===o)all.push(i);edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},all,out);const d=fwRail(seg);w={};for(const k in d)w[k]=new Path2D(d[k]);by.set(o,w);}
  const near=HEX_R*s>=9;g.lineCap='butt';FW_LINES.forEach(([c,z,ds,at],k)=>{if(k>3&&!near)return;g.setLineDash(ds||[]);g.lineDashOffset=at||0;line(w.line,D[c],z);});g.setLineDash([]);g.lineDashOffset=0;g.lineCap='round';
  g.save();g.globalAlpha*=.28;fill(w.sh,'#000');g.restore();fill(w.post,D.red);line(w.post,D.dk,.5);if(near)line(w.hi,D.hi,.45);fill(w.col,D.col);line(w.col,D.dk,.4);fill(w.cap,D.cap);line(w.cap,D.dk,.45);if(near)line(w.lit,'#cfe6d4',.4);
})(ctgBorder);
/* the same railing for the picture of the land: sides as [[x,y],[x,y]] */
function fwRailSVG(sides){
  const {P,L,ln}=FWK,D=FW_RAIL,w=fwRail(sides.map(([p,q])=>[p[0],p[1],q[0],q[1]])),e=x=>`stroke="${D.dk}" stroke-width="${x}" stroke-linejoin="round"`;
  return L(w.line,'#2b1611',1.3,'stroke-linejoin="round" opacity=".35" transform="translate(.8 1.6)"')+FW_LINES.map(([c,z,ds,at])=>L(w.line,D[c],z,ds?`stroke-dasharray="${ds.join(' ')}" stroke-dashoffset="${at}"`:'stroke-linejoin="round"')).join('')+P(w.sh,'#000','opacity=".28"')+P(w.post,D.red,e(.5))+ln(w.hi,D.hi,.45)+P(w.col,D.col,e(.4))+P(w.cap,D.cap,e(.45))+ln(w.lit,'#cfe6d4',.4);
}

/* ── 10. Wisteria, for the territory on the world map ── */
CTG_MC['#9A72BE']=['hx-wisteria','Wisteria'];

/* ── 11. Thirty-Six Views, a look of the poster: a woodblock print. The sky shades from deep blue at its edge to the warm air
   over the sea, a snow-capped mountain stands behind the title, clouds drift in over two corners of the map and a swell runs
   along the foot; the print's seal stands in the corner. All of that is a picture of the lazy page; without it a plain sheet with
   its thin line. The line over the name says how many views there are ── */
PST_LOOKS.thirtysix={n:'Thirty-Six Views',lock:'pl-thirtysix',pack:'floatpack',paper:'#f7efdb',ink:'#1a2030',ink2:'#5a4a3c',accent:'#a5301c',veil:0.34,ol:'#1a2030',frame:'views',wash:true,
  pal:{'--sea':'#4a86ab','--sea-2':'#8dbcc6','--land':'#ece0b8','--hill':'#cdd19c','--mount':'#b59f7c','--forest':'#8fae7c','--marsh':'#a5c8b8','--arid':'#eccb92','--polder':'#d6d698','--coast':'#1a2030','--terr-a':'.62','--ink':'#1a2030','--sheet':'#f7efdb','--stamp':'#1c4a7a','--down':'#a5301c','--accent':'#a5301c'}};
const FW_PM={img:null,sh:null};
pstRender=(f=>async function(look,shape,big){
  if(look!=='thirtysix')return f.apply(this,arguments);
  /* the sheet, a little while waited for: the poster can do without it */
  const Sh=PST_SHAPES[shape]||PST_SHAPES.portrait,wait=(p,t)=>Promise.race([p,new Promise(r=>setTimeout(r,t))]);let img=null;
  try{fwArt();for(let i=0;i<40&&!LZ.mods.fwart&&!LZ.bad.fwart;i++)await new Promise(r=>setTimeout(r,100));
    const m=LZ.mods.fwart;if(m&&!PST.noImg){const i=new Image(),s=big?pstPrintK():pstDensity();img=await wait(new Promise(ok=>{i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.sheet(Sh.W,Sh.H,Sh.map,Sh.seal).replace(/ width="\d+" height="\d+"/,` width="${Sh.W*s}" height="${Sh.H*s}"`));}),6000)||null;}}catch(e){img=null;}
  FW_PM.img=img;FW_PM.sh=Sh;return f.apply(this,arguments);
})(pstRender);
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='views')return f.apply(this,arguments);
  g.fwViews=true;if(FW_PM.img)g.drawImage(FW_PM.img,0,0,W,H);else{g.strokeStyle=L.ink;g.lineWidth=1.4;g.strokeRect(14,14,W-28,H-28);}
})(pstFrame);
/* the map as a print: a shade of blue along its head, clouds with a gold edge over two of its corners, an ink line round it */
pstWash=(f=>function(c,k,L){
  if(L.frame!=='views')return f.apply(this,arguments);
  const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const g=t.getContext('2d');if(!g)return c;
  const w=c.width/k,h=c.height/k,U=FWK.U;g.scale(k,k);g.drawImage(c,0,0,w,h);
  g.globalCompositeOperation='multiply';let s=g.createLinearGradient(0,0,0,h);[[0,'#5f8db2'],[.12,'#d5e3e6'],[.3,'#ffffff'],[.86,'#ffffff'],[1,'#c4d6de']].forEach(([o,x])=>s.addColorStop(o,x));g.fillStyle=s;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
  for(const d of [FWK.mistPath([[w*.66,w+40],[w*.78,w+40]],10,9,4.5),FWK.mistPath([[-40,w*.13],[-40,w*.27],[-40,w*.19]],h-46,9,4.5)]){const p=new Path2D(d);g.fillStyle=U.foam;g.fill(p);g.strokeStyle='#c9962f';g.lineWidth=1;g.stroke(p);}
  g.strokeStyle=L.ink;g.lineWidth=2.8;g.strokeRect(0,0,w,h);return t;
})(pstWash);
pstText=(f=>function(g,t,x,y,o){return g&&g.fwViews&&/^A map of\b/.test(t)?f.call(this,g,'Thirty-Six Views of'+String(t).slice(8),x,y,o):f.apply(this,arguments);})(pstText);
/* the same print in little, for the Shop and Customise */
function fwPosterMini(n){
  const nm=String(n&&n.name||'').toUpperCase().slice(0,18),m=fwArt();if(m)return m.small(esc(nm),nm.length);
  const {U,R,C}=FWK;return `<svg class="ctg-pst fw-pst" viewBox="0 0 300 420" aria-hidden="true">${R(0,0,300,420,'#f7efdb')+R(14,14,272,200,'#c5d8d2')+C(76,74,23,'#fdf6e0')+R(14,212,272,194,U.blu)+R(14,14,272,392,'none',`stroke="${U.ink}" stroke-width="1.7"`)}</svg>`;
}

/* ── 13. the Office Hours at Sea card, its picture --fw-sea (CSS); asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{const c=cz(n);if(c.cd==='cd-officesea'||c.st==='s-bowed')fwArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-officesea')fwArt();return f.apply(this,arguments);})(shopCardMini);

/* ── 14. Stamped, Bowed, Done, the stamp on every decree: the round seal on a finished paper, 済, and what was done to it ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-bowed')return f.apply(this,arguments);
  const draw=()=>{const {q,C,R,L,ln,rnd}=FWK,k='#c0301f',id='fws'+(++czSeq),Rn=rnd(5),w=(k2,x,y)=>fwWord(k2,k,x,y,.17);let wear='';for(let i=0;i<70;i++)wear+=`M${q(Rn()*176)},${q(Rn()*112)}h.01`;
    return `<svg viewBox="-4 -4 184 120" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="184" height="120">${R(-4,-4,184,120,'#fff')+L(wear,'#000',1.5,'stroke-linecap="round" opacity=".7"')}</mask></defs><g transform="rotate(-4 88 56)" mask="url(#${id})">`
      +C(47,56,40,'none',`stroke="${k}" stroke-width="3.4"`)+C(47,56,34.5,k)+fwWord('sumi','#fffaf0',21.5,74,.51)+w('stamped',97,41)+w('bowed',97,62)+w('done',97,83)+ln('M97,90C112,87 140,88 168,91',k,2.1)+ln('M97,22.5H168',k,1.2)
      +`<text x="97" y="18" font-family="'IBM Plex Mono',monospace" font-weight="700" font-size="6.6" letter-spacing=".15" fill="${k}">ENACTED BY DECREE</text></g></svg>`;};
  return fwArt()?FWK.keep('bowed',draw):draw();
})(czStampArt);

/* ── 15. Shallows (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-shallows')CZ.disp.acc='a-shallows';}catch(e){}

/* ── 16. the passport's inscription: a haiku of five, seven and five, and the small umbrella it is about ── */
const FW_HAI=[['h1',8,25],['h2',46,54],['h3',84,83]],fwUmbrella=(c,d)=>{const {P,ln,st}=FWK;return ln('M0,2V34C0,39 6,39 6,34',d,2.2)+P('M-27,4C-22,-12 -9,-20 0,-22C9,-20 22,-12 27,4C23,1 18,1 13.5,4C9,1 4.5,1 0,4C-4.5,1 -9,1 -13.5,4C-18,1 -23,1 -27,4Z',c,st(1.7,d))+ln('M0,-22V4M0,-22C-8,-14 -12,-6 -13.5,4M0,-22C8,-14 12,-6 13.5,4M0,-22V-27',d,1.3);};
const fwHaiku=(red,blue,ink)=>FW_HAI.map(([k,x,y])=>fwWord(k,ink,x,y,.4083)).join('')+FWK.G('translate(478 46) rotate(13) scale(1.12)',fwUmbrella(red,ink))+FWK.ln('M434,16l-5,10M449,5l-4,9M506,4l-5,10M517,22l-4,9M441,64l-4,9M513,62l-4,9',blue,1.4);
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-umbrella')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=d&&d.g&&d.g.tc?ppTintOf(d.g.tc):PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],[red,blue,ink]=dark?['#f0987c','#9cc6dc','#f4ead2']:['#c93f28','#3d7ba6','#1a2030'];
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${ink}" stroke-width="1"/><path d="M22,133.5H278M22,188.5H278" stroke="${red}" stroke-width="1.6"/><g transform="translate(30.4 139.4) scale(.46)">${fwHaiku(red,blue,ink)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const fwInsMini=()=>`<span class="shop-ins-mini fw"><svg viewBox="0 0 520 92" aria-hidden="true">${fwHaiku('var(--fw-red)','var(--fw-blue)','currentColor')}</svg></span>`;

/* ── 18. the Shop Curtain, a motto frame (CSS): a split indigo curtain on a bamboo pole. The motto is dyed into the cloth, so
   it stands without quotation marks ── */
hero=(f=>function(n){const h=f.apply(this,arguments);return typeof h==='string'&&h.includes('mf-curtain')?h.replace(/(<p class="hero-motto mf-curtain">)“([\s\S]*?)”(?=<)/,'$1$2'):h;})(hero);
/* ── 19. Autumn Grasses, a letter paper: clouds dyed into the sheet at its head and its foot, flecks of gold, the moon behind
   the reeds in the corner (all CSS; the pictures are --fw-cloud, --fw-dusk and --fw-reeds). Wherever it is shown on
   its own its pictures are asked for ── */
const fwAsk=h=>{if(typeof h==='string'&&h.includes('lp-i-grasses'))fwArt();return h;};
czArt=(f=>function(){return fwAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return fwAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return fwAsk(f.apply(this,arguments));})(lpClass);
{const v=LP_X['lp-i-grasses']={n:'Autumn Grasses',bg:'#f8f1e0',ink:'#1a2030',bd:'#cdb584',acc:'#7a2a1a',ff:"'Bodoni Moda',Georgia,serif",
    pat:'var(--fw-reeds,none),var(--fw-cloud,linear-gradient(rgba(79,127,174,.6),rgba(79,127,174,0) 40%)),var(--fw-dusk,none),linear-gradient(#f9f3e2,#f4ead0)',ps:'auto 46%,100% auto,100% auto,100% 100%',pr:'no-repeat',po:'100% 100%,50% 0,50% 100%,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-fw';el.textContent=`.lp-i-grasses{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 20. the Plum Knot, instead of a seal: five paper cords tied in one five-petalled knot (--fw-knot) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-fw-knot'||!n)return f.apply(this,arguments);fwArt();return '<span class="dm-wax ls-fw-knot" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-fw-knot']='#C93F28';
/* ── 21. With a deep bow, a sign-off: brushed, and under the line the clerk who bows ── */
const FW_BOW=()=>{const {P,G,ln,st,el,LEAF}=FWK,c='currentColor',p='var(--lp-bg,var(--sheet))',s=st(2.3,c);
  return fwWord('bow',c,4,42,.37)+ln('M8,97C70,93 220,95 334,97',c,2.4)+ln('M60,102C120,100 180,100 236,101.5',c,1.1)+G('translate(222 45) scale(.98)',P('M88,40C102,44 116,36 118,22C120,8 110,0 102,0C106,8 102,16 94,22Z',p,s)+P('M102,0C110,0 120,8 118,22L104,14C106,9 105,4 102,0Z',c)+P('M34,50C29,28 42,9 64,9C88,9 102,27 97,50Z',p,s)+P('M66,50C62,36 74,28 85,31C96,34 99,43 97,50Z',c)+ln('M70,48C69,40 76,34 84,36',p,1.5)+P('M26,22C24,12 30,6 37,9C43,12 43,20 39,25Z',c,s)
    +P('M7,47C1,40 6,27 17,22C29,17 44,22 47,33C49,43 43,50 34,50H14C11,50 9,49 7,47Z',p,s)+P('M13,33C18,26 30,27 33,34C34,40 27,45 20,44C14,43 10,38 13,33Z',c)+ln('M17,36Q22,40 27,35',p,1.9)+el(6.5,46,4,3,c)+ln('M30,45L40,43M30,47.5L39,48',c,1.1)+P('M40,41C32,43 18,46 -4,45.5C-9,46 -9,51.5 -4,51.5H38C45,51.5 47,42 40,41Z',c,st(1.2,c))+ln('M-3,47.5H2M-3,49.5H2',p,.9)+G('translate(-22 50) rotate(-74) scale(.5)',P(LEAF,c)+ln('M0,-4V-34M0,-12L-6,-17M0,-12L6,-17M0,-21L-6,-26M0,-21L6,-26',p,2.2)));};
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-fw-bow')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc fw-bow"><svg viewBox="-12 0 352 104" width="166" height="49" role="img" aria-label="With a deep bow">${fwArt()?FWK.keep('fwbow',FW_BOW):FW_BOW()}</svg>${who}</span>`;})(dmSignN);
/* ── 22. Crane Post: a stamp of the clerk on a paper crane under the moon (--fw-post), the sender's name small beside its value,
   cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-cranepost')return f.apply(this,arguments);
  fwArt();const nm=String(n&&n.name||'').toUpperCase().slice(0,16),w=Math.min(11.5,120/(Math.max(1,nm.length)*.82));
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-cranepost').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>`<span class="dm-pm-st"><svg viewBox="-4 -4 308 246" aria-hidden="true"><text x="262" y="219" text-anchor="end" font-family="'Bodoni Moda',Georgia,serif" font-weight="600" font-size="${FWK.q(w)}" letter-spacing=".8" fill="#1a2030">${esc(nm)}</text></svg></span>`);})(dmStampN);

/* ── 23. the Sedge Hat (headwear 44), woven, tied under the chin; 24. the Fox Mask (detail 34), worn over the face ── */
const FW_W=44,FW_X=34;
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===FW_W)PT_ROW_BY.w[2].push('Sedge hat');
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===FW_X)PT_ROW_BY.x[2].push('Fox mask');
PT_SHOP['w'+FW_W]='rp-sedgehat';PT_SHOP_BY['rp-sedgehat']='w'+FW_W;PT_SHOP['x'+FW_X]='rp-foxmask';PT_SHOP_BY['rp-foxmask']='x'+FW_X;
PT_HAT_S[FW_W]=.85;const FW_XS=.84;
const fwInk=(d,w)=>`<path class="n" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,fwPap=(d,w)=>`<path class="F" d="${d}"/>`+(w?`<path class="n" d="${d}" fill="none" stroke-width="${w}" stroke-linejoin="round"/>`:'');
const fwHat=()=>FWK.keep('sedge',()=>{
  const q=FWK.q,H='M48.5,8.5C50,8 51.5,8.3 52.8,9.3C64,17 77,26.5 87.5,36.5C89,38 88,39.5 86,38.8C74,35.2 62,34 50,34.2C38,34.4 26,36.2 14,40.4C12,41 11.2,39.5 12.5,38C22,27 36,16 48.5,8.5Z',cord='M35,36C38,46 46,57 57.5,62.5M63.5,35.5C61,45 59,54 58.3,62',knot='M58,62.5l-3.5,6M58.2,62.5l2.5,6.5';let wv='';
  for(let i=-6;i<=6;i++){const x=50+i*5.3,e=33.5+(x-50)*(x-50)*(x<50?.0047:.0035);wv+=`M50,9.5Q${q(50+i*3.2)},${q(20+Math.abs(i)*.4)} ${q(x)},${q(e)}`;}
  for(const [y,w,d] of [[14.5,6.4,.8],[19.5,13.6,1.3],[24.5,21,1.7],[29.5,28.4,1.9],[33.6,33,1.5]])wv+=`M${q(50-w)},${q(y+d*1.3)}Q50,${q(y-d)} ${q(50+w)},${q(y+d)}`;
  return ptL(cord,2.6,1)+fwInk(cord,1)+ptL(knot,2.4,1)+fwInk(knot,.9)+`<g transform="translate(0 -1.2)">${ptL(H,1.8,1)+ptK(H)+ptL(wv,.62,1)+ptL('M15,39.3C27,35.3 38,33.6 50,33.5C62,33.4 74,34.5 85.5,37.7',.9,1)}</g>`;});
const fwMask=()=>FWK.keep('fox',()=>{
  const face='M53.5,30C57.5,27.8 63.5,28.6 66.5,32.8C68.7,36 69.5,39.5 72.5,42C76.5,45.2 82,47.3 86,49.8C88,51.3 87,54.3 84.5,54.6C78.5,55.3 72.5,56.8 68,60C64,62.8 57.5,63.3 54.5,59.5C50.5,53 50,37 53.5,30Z';
  return ptL('M54,42.5C46,39 38,38 30.5,39.5',1.9,1)+ptL('M54,44C46,42 40,42 31,44.5',1,1)+fwPap('M53.2,31C51.5,26 51.2,19 52.8,14.5C57,17.5 61.5,23 63.8,29.5Z',1.3)+ptK('M55.2,28C54.3,24.5 54.2,21.5 54.6,19.5C57,21.7 59,24.7 60,27.5Z')+fwPap(face,1.4)+ptK('M59.5,41C62.5,38.3 66.5,38.2 69.5,40.3C67,41.5 63,42.6 59.5,41Z')+ptK('M83.5,48.7C86.5,50 87.6,52 86,53.3C84,53.2 82.7,51.3 83.5,48.7Z')
    +fwInk('M84,54C80,53.6 76,52.8 72,53.8',.9)+fwInk('M56.5,48.5C59.5,49.5 63,49.3 65.5,47.8M56.8,52C60,53.3 64,53 66.5,51.2M57.5,55.5C60,56.7 63,56.5 65.5,55',1.15)+ptK('M58.5,33.5C60,31.2 62.5,31.2 64,33.2C62.8,35.5 60,36 58.5,33.5Z');});
ptBust=(f=>function(seed,look,old){
  const L=look||{},w=L.w===FW_W,x=L.x===FW_X;if(!w&&!x)return f.apply(this,arguments);
  /* the mask goes on over the face, the hat over the mask; the hair that would stand up through the hat lies under it */
  const o=f.call(this,seed,{...L,...(w?{w:0}:{}),...(x?{x:0}:{})},old),add=[x?fwMask():'',w?fwHat():''].filter(Boolean);
  return {...o,lay:o.lay+add.join(''),list:[...o.list,...add],s:Math.min(o.s||1,w?PT_HAT_S[FW_W]:1,x?FW_XS:1)};
})(ptBust);

/* ── 25. Thousand Cranes, a banknote engraving: folded cranes, small birds between them ── */
CU_PATS.cranes='Thousand Cranes';CU_LOCK.pat.cranes='cn-cranes';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='cranes')return f.apply(this,arguments);
  return FWK.keep('cranes',()=>{const S='M36.5,49.5L6,60L30,42L78,92L92,84L72,6L112,60L138,2L141,92L196,44L128,118L104,148L78,112Z',F='M84,106H142M104,148L106,106M116,106L138,2M30,42L78,112',i='\u0002';
    return `<pattern id="\u0001" width="40" height="34" patternUnits="userSpaceOnUse">${[[8,7,-8,1],[28,15.5,6,1],[12,25,-4,1],[33,32,-10,.8],[33,-2,-10,.8]].map(([x,y,a,z])=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${(.092*z).toFixed(4)}) translate(-100 -76)" stroke="${i}" stroke-linejoin="round"><path d="${S}" fill="${i}" fill-opacity=".34" stroke-width="7"/><path d="${F}" fill="none" stroke-width="5"/></g>`).join('')}<path d="${[[21,5],[2,17],[38,23],[22,30],[18,14]].map(([x,y])=>`M${x-1.5},${y}q.8,-1.2 1.5,0q.8,-1.2 1.5,0`).join('')}" fill="none" stroke="${i}" stroke-width=".6"/></pattern>`;}).split('\u0001').join(id).split('\u0002').join(ink);
})(cuPattern);
/* ── 26 and 27. Kintsugi, a coin's metal: a pale green glaze that has crazed, broken, and been mended with gold, over
   everything struck on it. Koban, a shape in any metal: a hammered oval with two cartouches. It is narrower than a round coin, so
   what is on it is set a little smaller. Both are drawn in a box of 200 and set at .6 in the coin's 120 ── */
CU_METALS.kintsugi=['Kintsugi','#A3CBB2','#24483F'];CU_LOCK.met.kintsugi='cm-kintsugi';
CU_SHAPES.koban='Koban';CU_LOCK.shape.koban='cs-koban';
const FW_KOB='M60,.6C85.8,.6 101.4,27.6 101.4,60C101.4,92.4 85.8,119.4 60,119.4C34.2,119.4 18.6,92.4 18.6,60C18.6,27.6 34.2,.6 60,.6Z',FW_KS=.72;
cuShapePath=(f=>function(sh){return sh==='koban'?FW_KOB:f.apply(this,arguments);})(cuShapePath);
/* the cracks run from edge to edge and meet where the coin was struck */
const FW_SEAM=oval=>FWK.keep('seam'+(oval?1:0),()=>{
  const {cr,ln,C,G}=FWK,E=oval?[[[143,86],[146,62],[156,44],[160,18]],[[143,86],[130,56],[112,40],[84,28],[70,0]],[[143,86],[132,112],[104,121],[78,113],[56,126],[24,120]],[[143,86],[150,116],[138,146],[144,176],[140,200]],[[56,126],[64,148],[56,170],[62,200]]]
    :[[[131,71],[146,52],[152,32],[166,14]],[[131,71],[112,52],[104,28],[92,0]],[[131,71],[104,88],[76,86],[46,104],[0,112]],[[131,71],[142,104],[132,134],[146,164],[144,200]],[[131,71],[160,82],[176,78],[204,92]],[[46,104],[56,132],[46,158],[54,192]]],d=E.map(l=>cr(l)).join(''),b=(x,y,r)=>C(x,y,r,'#d59b2f','stroke="#4a2c0c" stroke-width="1.2"')+C(x-1.5,y-1.7,r*.45,'#fff0b8');
  return ln(d,'#4a2c0c',6.4)+ln(d,'#c88d25',4.4)+ln(d,'#f3cc62',2.3)+G('translate(-.8 -.9)',ln(d,'#fff3c4',.9))+(oval?b(143,86,6.5):b(131,71,6.5)+b(46,104,5)+[[70,60],[160,126],[92,150]].map(([x,y])=>C(x,y,2.3,'#d59b2f','stroke="#4a2c0c" stroke-width=".8"')).join(''));});
cuCoinBase=(f=>function(id,n,c,o){
  const B=f.apply(this,arguments),kin=c.coin.met==='kintsugi',ko=c.coin.shape==='koban';if(!kin&&!ko)return B;
  const {q,C,G,ln,P,rnd,keep}=FWK,sp=cuShapePath(c.coin.shape,c.coin.sides),hole=c.coin.shape==='holed'?'M60 49a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z':c.coin.shape==='sqhole'?'M50 50h20v20H50Z':'';let {defs,disc,deep,dev,inner}=B,end='',top='';
  const body=new RegExp(`(<path d="[^"]*" fill="url\\(#${id}o\\)"[^>]*/>)`);
  if(ko){/* the rims drawn in to the oval, the hammer's marks, and a cartouche at either end */
    const fit=(m,a)=>`<g transform="translate(60 60) scale(${FW_KS} 1) translate(-60 -60)">${a}</g>`;
    if(c.coin.met!=='bi')disc=disc.replace(/((?:<circle cx="60" cy="60" r="[\d.]+" fill="none"[^>]*>\s*)+)/,fit);disc=disc.replace(/M60 11\.6a48\.4 48\.4 0 1 1-\.01 0/,'M60 6.6C81 6.6 95 30 95 60S81 113.4 60 113.4S25 90 25 60S39 6.6 60 6.6');
    const ham=keep('ham',()=>{const r=rnd(17);let d='';for(let y=12,j=0;y<192;y+=5.6,j++)for(let x=34+(j%2)*8;x<168;x+=16)d+=`M${q(x+r()*2)},${q(y+r())}q5,1.6 ${q(10+r()*2)},0`;return d;}),ink=kin?'#24483f':cuMix(B.outer,'#000000',.6),fill=kin?'#86b39d':cuMix(B.outer,'#000000',.16);
    top+=ln(ham,kin?'#3f7565':cuMix(B.outer,'#000000',.4),1.5,'opacity=".42"')+ln(ham,'#fff',.8,'opacity=".4" transform="translate(0 1.3)"')+(o.mini||hole?'':[[100,25,1],[100,175,-1]].map(([x,y,m])=>G(`translate(${x} ${y}) scale(1 ${m})`,P('M-23,7C-17,-12 17,-12 23,7L10,12C6,6 -6,6 -10,12Z',fill,`stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"`)+ln('M0,-7V7M-9,-6L-5,8M9,-6L5,8',ink,.8,'opacity=".6"'))).join(''));
  }
  if(kin){/* the glaze, its crazing, a bare foot round the edge */
    const cra=keep('craze',()=>{const r=rnd(17);let s='';for(let i=0;i<46;i++){let x=r()*200,y=r()*200,a=r()*6.283,d=`M${q(x)},${q(y)}`;for(let k=0;k<3;k++){a+=(r()-.5)*1.6;x+=Math.cos(a)*(9+r()*10);y+=Math.sin(a)*(9+r()*10);d+=`L${q(x)},${q(y)}`;}s+=d;}return s;});
    disc=disc.replace(body,m=>`<path d="${sp}" fill-rule="evenodd" fill="#7b5338" stroke="#3a2a20" stroke-width="1.3"/><g transform="translate(60 60) scale(.965) translate(-60 -60)">${m.replace(/ stroke="[^"]*" stroke-width="[^"]*"/,'')}</g>`);
    top=ln(cra,'#2f6455',.55,'opacity=".42"')+top;deep='#24483f';dev='#1d3b34';inner='#cfe6d6';end=FW_SEAM(ko);
  }
  /* the seams lie over all that is struck, so they are put in when the coin is whole (fwMend) */
  defs+=`<clipPath id="${id}fw"><path d="${sp}" clip-rule="evenodd"/></clipPath>`;
  if(top)disc+=`<g clip-path="url(#${id}fw)"><g transform="scale(.6)">${top}</g></g>`;
  return {...B,defs,disc:disc+(ko?'<!--koban-->':'')+(end?`<!--mend ${id}-->`:''),deep,dev,inner};
})(cuCoinBase);
const fwMend=h=>{
  if(typeof h!=='string'||!h.includes('<!--koban-->')&&!h.includes('<!--mend '))return h;
  let end='';h=h.replace(/<!--mend (\w+)-->/,(m,id)=>{end=`<g clip-path="url(#${id}fw)"><g transform="scale(.6)">${FW_SEAM(h.includes('<!--koban-->'))}</g></g>`;return '';});
  if(h.includes('<!--koban-->')){h=h.replace('<!--koban-->',`<g transform="translate(60 60) scale(${FW_KS}) translate(-60 -60)">`);end='</g>'+end;}
  return h.replace(/<\/svg>\s*$/,()=>end+'</svg>');};
cuCoinSVG0=(f=>function(){return fwMend(f.apply(this,arguments));})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(){return fwMend(f.apply(this,arguments));})(cuCoinBackSVG0);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^thirtysix\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='thirtysix';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopFwWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?tea(house|mats|shoji|plaster|pond|bench|table|andon|rack|tray|bonsai|screen|hearth|alcove|tanuki)$/.test(v);
  return [...new Set([a.s==='paperfan'?'sh-paperfan':'',a.c==='c-tanuki'||a.c2==='c-tanuki'?'c-tanuki':'',f.e==='e-papercrane'?'e-papercrane':'',f.p==='greatwave'?'fp-greatwave':'',N.pat==='cranes'?'cn-cranes':'',K.met==='kintsugi'?'cm-kintsugi':'',K.shape==='koban'?'cs-koban':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-teahouse':'',n.anth&&n.anth.st==='matsuri'?'an-matsuri':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.floatpack.includes(id)))];}
/* the browser check's window into the pack (test/floating-world.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.fw={kit:FWK,fan:FW_FANI,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>fwPosterMini(n),render:(sh,big)=>pstRender('thirtysix',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'fwpv'+(++czSeq),false),page:(n,d)=>ppObsSVG(shopPv(n,{ins:'in-umbrella'}),d||ppDesign(n)),note:n=>cuNoteSVG(n,shopCbCur(n,{pat:'cranes'},{}),{cls:'fw-note-n',label:'Thousand Cranes'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Floating World Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-grasses','ls-fw-knot','lg-fw-bow',lm===''?'':'lm-cranepost',x),
  piece:(id,n,big)=>shpPiece(id,n,'floatpack',big),drawer:(n,t)=>shpPackView('floatpack',n,t),worn:n=>shopFwWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.floatpack.slice(),art:fwArt,url:pkUrl,rail:fwRail,
  names:()=>({sh:CZ_SHIELDS.paperfan,ch:CZ_CHB.tanuki,pat:PATTERNS.greatwave&&PATTERNS.greatwave[0],cu:CU_PATS.cranes,met:CU_METALS.kintsugi&&CU_METALS.kintsugi[0],shape:CU_SHAPES.koban,emb:EMBLEMS['e-papercrane'],w44:PT_ROW_BY.w[2][44],x34:PT_ROW_BY.x[2][34],look:PST_LOOKS.thirtysix&&PST_LOOKS.thirtysix.n})};}catch(e){}

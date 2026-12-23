/*@eager: the cleaners of a nation's save drop a shield, charge, pattern, coin face or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the Medieval Pack: thirty-two pieces out of the margins of old books, €1.99 (25 December 2026; docs/shop.md › The Medieval Pack) ─────────
   The owner asked for a pack on the middle ages ("lets do a new pack 32 items, theme: fuedal/middle ages", with three pictures of
   illuminated pages: a cat with a drum, a cat with a crown of oak leaves, a gate in gold leaf), saw every piece on a design sheet
   and said "Build it as drawn". The pieces and where they live:
     the arms    sh-tracery, a quatrefoil with coloured glass in its rim; c-oakcat, the crowned cat
     the flag    e-drumcat (the drumming cat as an emblem), fp-mantling (slashed cloth from both edges), f-abbey
     the banner  p-vinescroll
     the map     pn-keep, te-strips, tb-castle, hx-lapis, pl-mappa (the poster as a round map of the world)
     the name    t-besieged, cd-margin, s-marketcross, a-turnsole (CSS), m-initial (CSS)
     passport    in-bearer, ps-tollgate (0530)
     letters     lp-i-indenture, ls-md-rider, lg-md-mark, lm-snailpost
     money       cn-exchequer, cm-champleve, cs-siege
     portraits   rp-coif (headwear 42) and rp-oakcrown (headwear 43)
     newer parts np-scroll (CSS), mo-cathedral, pb-drummer (functions/parpari-core.js)
     an office and an anthem style: of-scriptorium (src/office/decor.json, 1130) and an-macabre (src/anthem.js, 1140)
   As with the Retro Pack, what must be there the moment a nation is drawn is here, made from numbers with the Saga Pack's small
   kit (SGK) and the pack's own (MDK). The large pictures and the two typefaces are the lazy page game/lazy/medart.js, asked for
   the first time one is about to show (mdArt); until then each has a plain stand-in. Words in old letters that must be there at
   once are outlines, not a font. The two cats, the snail and the hare are drawn for this game after nothing in particular: such
   creatures stood in the margins of countless books. */
const MDK=(()=>{
  const {q,q1,rnd,P,L,C,G,RL,keep}=SGK;
  const R=(x,y,w,h,f,a)=>`<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${f}"${a?' '+a:''}/>`;
  const stops=a=>a.map(([o,c,p])=>`<stop offset="${o}" stop-color="${c}"${p==null?'':` stop-opacity="${p}"`}/>`).join('');
  const lg=(id,a,x2,y2)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2||0}" y2="${y2==null?1:y2}">${stops(a)}</linearGradient>`;
  const rg=(id,a,cx,cy,r)=>`<radialGradient id="${id}" cx="${cx==null?.5:cx}" cy="${cy==null?.5:cy}" r="${r==null?.5:r}">${stops(a)}</radialGradient>`;
  const uid=p=>'md'+p+(++czSeq),round='stroke-linecap="round" stroke-linejoin="round"';
  const V = { vel: '#f4e9cf', vel2: '#e8d8b2', vel3: '#cdb584', ink: '#23150e', lap: '#2f4fa3', lapd: '#1b2c66', lapl: '#8aa6dc', ver: '#c9341b', verd: '#85190d', verl: '#ef8a68', gold: '#dfa62c', goldl: '#f9e08c', goldd: '#8f5d0e', grn: '#4d8c5f', grnd: '#214c34', grnl: '#a6cfa6', rose: '#cf8d9c', rosed: '#8b4557', vio: '#8171ad', white: '#fdf8ea', grey: '#8d959d' };
  /* gold leaf: burnished, with the punch marks of the gilder's tool; d is any closed path */
  const leafDef = id => lg(id, [[0, '#fbe79a'], [.22, '#e3ad35'], [.45, '#f7d873'], [.7, '#c98d1f'], [1, '#efc654']], .8, 1);
  function punch(x0, y0, x1, y1, st = 7, r = .55, c = '#8f5d0e', o = .5) { let d = ''; for (let j = 0, y = y0 + st / 2; y < y1; y += st * .866, j++) for (let x = x0 + st / 2 + (j % 2 ? st / 2 : 0); x < x1; x += st) d += `M${q(x)},${q(y)}h.01`; return L(d, c, q(r * 2), `stroke-linecap="round" opacity="${o}"`); }
  /* the ivy leaf of the margins: three points and a stalk; at the origin, growing to the right */
  const IVY = 'M0,0C1.5,-1.2 2.2,-3 1.8,-5.4C3.6,-4.7 4.8,-3.6 5.6,-2.3C7.4,-2.5 9.6,-1.7 11.5,0C9.6,1.7 7.4,2.5 5.6,2.3C4.8,3.6 3.6,4.7 1.8,5.4C2.2,3 1.5,1.2 0,0Z';
  const ivy = (x, y, deg, s, f, st = V.ink, sw = .55) => G(`translate(${q(x)} ${q(y)}) rotate(${q(deg)}) scale(${q(s)})`, P(IVY, f, `stroke="${st}" stroke-width="${q(sw / s)}" stroke-linejoin="round"`));
  /* a spiral shoot with leaves on it: from (x, y) heading deg, turning t (+1 right, -1 left), n leaves */
  function shoot(x, y, deg, r, t, { cols = [V.gold, V.lap, V.ver], w = 1.1, turns = 1.45, n = 9, ls = 1, c = V.ink, hub = null, leafSt = V.ink } = {}) {
    let a = deg * Math.PI / 180, px = x, py = y, d = `M${q(x)},${q(y)}`, lv = ''; const N = 64, tot = turns * 2 * Math.PI; let rr = r; const every = Math.floor(N / (n + .5));
    for (let i = 1; i <= N; i++) { rr = r * (1 - .72 * i / N); const da = tot / N * t; a += da; const s = Math.abs(rr * da) * 1.02; px += Math.cos(a) * s; py += Math.sin(a) * s; d += `L${q(px)},${q(py)}`; if (i % every === 0 && i < N - 3) { const k = i / every | 0, out = -t, la = a + out * 1.05, st = 3.2 * ls; const lx = px + Math.cos(la) * st, ly = py + Math.sin(la) * st; lv += L(`M${q(px)},${q(py)}L${q(lx)},${q(ly)}`, c, w * .7, round) + ivy(lx, ly, la * 180 / Math.PI, .8 * ls, cols[k % cols.length], leafSt); } }
    return L(d, c, w, round) + lv + (hub ? hub(px, py, a * 180 / Math.PI) : ivy(px, py, a * 180 / Math.PI, 1.25 * ls, cols[0], leafSt));
  }
  /* the shaded bar round a miniature: four mitred boards, each lit from its inner edge, in two pigments */
  function bars(x, y, w, h, t, { a = ['#e2a184', '#b4553b', '#7a2c1c'], b = ['#c3c6dd', '#7d83ad', '#444a78'], ink = V.ink, sw = 1.4 } = {}) {
    const X = x + w, Y = y + h, z = t * .36, band = (pts, k) => P('M' + pts.map(p => p.map(q).join(',')).join('L') + 'Z', k); let s = '';
    const ring = (i0, i1, ka, kb) => band([[x + i0, y + i0], [X - i0, y + i0], [X - i1, y + i1], [x + i1, y + i1]], ka) + band([[x + i0, Y - i0], [X - i0, Y - i0], [X - i1, Y - i1], [x + i1, Y - i1]], ka) + band([[x + i0, y + i0], [x + i1, y + i1], [x + i1, Y - i1], [x + i0, Y - i0]], kb) + band([[X - i0, y + i0], [X - i1, y + i1], [X - i1, Y - i1], [X - i0, Y - i0]], kb);
    s += ring(0, t, a[1], b[1]) + ring(0, t * .28, a[2], b[2]) + ring(z, z + t * .3, a[0], b[0]) + ring(t * .5, t * .56, V.white, V.white);
    s += L(`M${q(x)},${q(y)}L${q(x + t)},${q(y + t)}M${q(X)},${q(y)}L${q(X - t)},${q(y + t)}M${q(x)},${q(Y)}L${q(x + t)},${q(Y - t)}M${q(X)},${q(Y)}L${q(X - t)},${q(Y - t)}`, ink, sw * .8) + R(x, y, w, h, 'none', `stroke="${ink}" stroke-width="${sw}"`) + R(x + t, y + t, w - 2 * t, h - 2 * t, 'none', `stroke="${ink}" stroke-width="${sw}"`); return s;
  }
  const ln = (d, c, w, x = '') => L(d, c, w, round + ' ' + x);
  /* a pen line: thin on the lit side, thick on the side in shadow */
  const pen = (d, c, w, full) => full ? ln(d, c, w * .62) + G('translate(.75 .95)', ln(d, c, w * .5)) : ln(d, c, w);
  /* ── the Drumming Cat, 200 × 262: upright on its hind legs, a square drum on its arm ──
     full: in woad blue with its stripes; else in two colours, c the cat and d its lines */
  const DB = 'M68,66C57,76 51,95 50,117C49,139 53,156 57,171C61,187 64,201 64,214C64,225 60,233 62,241C64,249 76,254 91,254C101,254 108,251.5 107,247C105,242 95,240 90,233C86,226 88,212 90,201C91.5,193 93,188 95,183C103,187 110,196 119,206C127,215 133,219 139,226C144,232 154,232 166,227.5C173,225 175,219 170,216.5C161,214 152,212 146,204C138,194 131,181 127,168C123,154 124,139 124,123C124,103 121,84 113,72C104,60 80,55 68,66Z';
  const DT = 'M58,166C54,188 46,204 33,207C19,210 11,198 10,182C9.5,174 11,167 13.5,162.5C16.5,166 18.5,171 19.5,178C21,188 25,193.5 31,191.5C41,188 47,170 49,150Z';
  const DH = 'M64,31C62,22 58,12 53,6C62,5 72,9 78,15.5C85,13 94,12.5 101,14.5C106,8 115,3.5 124,3.5C120,10 117.5,19 116.5,28.5C120.5,36 120.5,46 116,54C111,63 101,69.5 91,69.5C80,69.5 69,64 64,55C60,47.5 60,38.5 64,31Z';
  const cl = (x, y, a, s = 1) => { const t = a * Math.PI / 180; return `M${q(x)},${q(y)}q${q(Math.cos(t) * 3.5 * s)},${q(Math.sin(t) * 3.5 * s)} ${q(Math.cos(t + .35) * 7 * s)},${q(Math.sin(t + .35) * 7 * s)}`; };
  function drummer({ c = '#fff', d = V.ink, full = false, sw = 2.4, body = '#3f74ad', bodyd = '#234a7c', bodyl = '#a9cbe4', drum = [V.ver, V.vel], stick = V.white, eye = V.white } = {}) {
    const id = uid('dc'), B = full ? body : c, S = full ? bodyl : d, st = `stroke="${d}" stroke-width="${full ? sw * .72 : sw}" stroke-linejoin="round"`;
    let str = ''; const y0 = [86, 97, 108, 119, 130, 141, 152, 163]; y0.forEach((y, i) => { str += `M${48 - (i > 4 ? -(i - 4) * 2 : 0)},${y - 3}Q${72},${y + 7} ${104 - i * 1.5},${y - 1}`; });
    const legS = 'M60,186Q74,193 90,188M62,199Q74,205 90,200M62,212Q74,217 88,212M61,225Q72,229 87,225M108,193Q117,190 126,180M117,203Q126,200 136,190M128,213Q137,210 144,200';
    const tailS = 'M50,166L59,170M46,178L56,184M40,189L48,198M31,190L34,207M21,185L17,201M18.5,175L10,180';
    const paw = (x, y, r) => G(`translate(${x} ${y}) rotate(${r})`, P('M-9,-5.5C-3,-8 5,-8 9,-4.5C12,-1.5 11.5,4 8,6C2,8.5 -5,7.5 -9,5Z', B, st) + ln('M4,-6.5Q8,-3 8.5,-2M3.5,-1Q7,1 9,1.5M2,4Q5,5 7.5,5.5', d, sw * .6) + ln(cl(10, -4, -20, .9) + cl(11.5, .5, 5, .9) + cl(9.5, 5, 30, .9), d, sw * .62));
    const feet = ln(cl(103, 246, 15) + cl(99, 249.5, 35) + cl(92, 252.5, 50), d, sw * .7) + ln(cl(168, 217.5, 5) + cl(170, 222, 25) + cl(164, 227, 45), d, sw * .7) + ln('M88,240Q95,243 99,249M80,243Q86,247 88,252.5M151,219Q160,218 166,225M147,224Q154,223 158,229', d, sw * .6);
    const drm = G('translate(152 82) rotate(14)', P('M-29,-29C-10,-24 10,-24 29,-29C24,-10 24,10 29,29C10,24 -10,24 -29,29C-24,10 -24,-10 -29,-29Z', full ? V.ink : d, st) + P('M-25,-25C-9,-21 9,-21 25,-25C21,-9 21,9 25,25C9,21 -9,21 -25,25C-21,9 -21,-9 -25,-25Z', full ? drum[0] : c) + P('M-17.5,-17.5C-6,-15 6,-15 17.5,-17.5C15,-6 15,6 17.5,17.5C6,15 -6,15 -17.5,17.5C-15,6 -15,-6 -17.5,-17.5Z', full ? drum[1] : c, `stroke="${d}" stroke-width="${sw * .8}" stroke-linejoin="round"`) + (full ? C(0, 0, 6, 'none', `stroke="${V.gold}" stroke-width="1.6"`) : '') + ln('M-15,-8Q0,-6 15,-8M-15,8Q0,6 15,8', d, sw * .3, 'opacity=".5"'));
    const face = (full ? P('M80,34C84,28 96,28 101,33C104,42 104,52 100,59C95,64 86,64 82,59C78,51 77,42 80,34Z', bodyl, 'opacity=".75"') : '')
      + [[77, 37.5], [104.5, 36]].map(([x, y]) => C(x, y, full ? 6.4 : 7, eye, `stroke="${d}" stroke-width="${sw * .75}"`) + (full ? C(x + 1.8, y + 1.2, 3.5, '#d9b24a') + C(x + 1.8, y + 1.2, 2.1, d) + ln(`M${x - 7},${y - 3.5}Q${x},${y - 9.5} ${x + 7},${y - 3.5}`, d, sw * .9) : C(x + 1.4, y + 1, 2.9, eye === d ? c : d))).join('') + ln('M69.5,30Q76,25.5 83.5,29.5M97,28.5Q104,24 111,28', d, sw * .75)
      + ln('M87.5,37C87,44 86.5,48 85,51.5M94.5,37C95,43 96,47.5 98,50.5', d, sw * .6) + P('M85.5,51.5C89,49.8 94.5,49.8 98,51C96.5,55 94,57 92,57C89.5,57 87,55 85.5,51.5Z', full ? V.verl : d, `stroke="${d}" stroke-width="${sw * .6}" stroke-linejoin="round"`) + ln('M92,57V60M92,60Q87.5,64.5 82.5,61M92,60Q97,64 102,60', d, sw * .75) + ln('M103,52Q116,49 130,41M104,55.5Q119,55 133,50M103,59Q116,62 129,60M80,53.5Q68,53 57,46M79,57Q67,59 55,56M80,60.5Q69,65 59,66', d, sw * .38)
      + P('M66,26C64.5,20 62,14.5 59,10.5C65,11.5 70,14.5 73.5,18.5Z', full ? V.rose : d, full ? '' : 'opacity=".9"') + P('M113.5,23.5C114.5,17.5 116.5,12 118.5,8C113.5,9.5 109,12.5 106,16.5Z', full ? V.rose : d, full ? '' : 'opacity=".9"');
    return `<defs><clipPath id="${id}"><path d="${DB}"/></clipPath><clipPath id="${id}h"><path d="${DH}"/></clipPath></defs>` + P(DT, B, st) + `<clipPath id="${id}t"><path d="${DT}"/></clipPath><g clip-path="url(#${id}t)">` + (full ? ln('M58,166C54,188 46,204 33,207C19,210 11,198 10,182', bodyd, 7, 'opacity=".55"') : '') + ln(tailS, S, full ? 3 : sw * .7) + '</g>' + pen(DT, d, sw, full)
      + P('M108,84C116,82 122,76 127,68C131,63 138,66 137,72C134,84 126,95 114,100Z', B, st) + drm + P(DB, B, st) + `<g clip-path="url(#${id})">` + (full ? ln('M50,117C49,139 53,156 57,171C61,187 64,201 64,214C64,225 60,233 62,241', bodyd, 13, 'opacity=".5"') + ln('M95,183C103,187 110,196 119,206C127,215 133,219 139,226', bodyd, 9, 'opacity=".5"') + ln('M122,100C125,122 122,142 124,156C128,172 138,190 148,204', '#7fb0d6', 5, 'opacity=".6"') + ln('M92,196C89,208 87,220 90,232', '#7fb0d6', 3, 'opacity=".6"') : '') + ln(str, S, full ? 3.4 : sw * .75, full ? 'opacity=".9"' : '') + ln(legS, S, full ? 3 : sw * .7, full ? 'opacity=".9"' : '') + (full ? ln('M116,84C121,100 120,124 120.5,142M103,176C112,184 120,196 128,205', '#fff', 1.1, 'opacity=".7"') : '') + '</g>' + pen(DB, d, sw, full) + feet
      + ln('M157,132C156,118 158,104 160,92C161,84 164,79 169,81.5C173,84 170,89 166.5,88', d, sw + 3.6) + ln('M157,132C156,118 158,104 160,92C161,84 164,79 169,81.5C173,84 170,89 166.5,88', full ? stick : c, 3)
      + P('M88,103C96,99 105,103 113,109C122,115 132,117 145,111C151,108.5 157,113 154,119C143,129 124,132 109,126C98,121 88,116 86,110C85,107 86,104 88,103Z', B, st) + ln('M104,107Q101,114 103,121M114,112Q111,119 113,126M124,115Q122,121 124,129M134,115Q133,121 135,127', S, full ? 3 : sw * .7, full ? 'opacity=".9"' : '') + paw(156, 113, -14)
      + G('rotate(9 92 60)', P(DH, B, st) + `<g clip-path="url(#${id}h)">` + (full ? ln('M64,31C60,38.5 60,47.5 64,55C69,64 80,69.5 91,69.5', bodyd, 8, 'opacity=".5"') : '') + ln('M88,14L88.5,24M94.5,13.5L94,23M81.5,16L83,24.5M62,44L70,45.5M61,50L69,50M119,42L111,44M118,48.5L110.5,49', S, full ? 3 : sw * .7) + '</g>' + face + pen(DH, d, sw, full));
  }
  /* ── the Crowned Cat, 200 × 262: seated, its face to you, a crown of oak leaves on its head ── */
  const OAK = 'M0,0C-1.5,-3 -1.5,-5 -1,-7C-4,-5.5 -7.5,-7 -7.5,-10.5C-7.5,-13 -5.5,-14 -4,-14C-7.5,-15.5 -8.5,-19 -6.5,-21.5C-4.8,-23.5 -2.2,-23 -1.2,-21.5C-2.5,-25 -1.5,-28.5 1,-28.5C3.5,-28.5 4.3,-25 3,-21.5C4.2,-23 6.8,-23.2 8.3,-21.2C10,-18.8 9,-15.5 5.5,-14C7.2,-14 9,-12.8 8.8,-10.3C8.5,-7 5,-5.6 2.2,-7C2.6,-5 2.4,-3 1.5,0Z';
  const CB = 'M74,88C66,102 62,121 64,140C66,158 65,176 59,198C56,209 52,216 45,221C39,225.5 41,233 49,234C58,235 67,234 73,231C79,227 81,218 82.5,208C84,214 85,220 83.5,226C81,232 84,237 91,237.5C101,238 110,236.5 113,232C117,234 121,236 126,237C140,239.5 153,235 158,222C164,205 161,180 152,158C143,137 133,119 128,102C126,94 124,88 121,84C108,72 84,73 74,88Z';
  const CT = 'M150,224C166,226 180,217 184,200C188,182 179,168 170,156C162,145 160,134 166,125C171,117.5 181,117 186,123C190,128 188.5,135 183.5,136.5C186.5,130.5 181.5,126 176.5,129.5C171.5,133.5 174,142 181,151C192,165 202,181 197,203C192,226 172,242 146,237Z';
  const CH = 'M62,60C59,53 56,45 51.5,39.5C60,39.5 69,43 74.5,48C84,43.5 107,43 118,47.5C123.5,42 132.5,38.5 141,38.5C137,44.5 134.5,52.5 132.5,60C136.5,68 136,79 130,87C122.5,97 109,102.5 97,102.5C84.5,102.5 71,97 64,87.5C58.5,79.5 58,68.5 62,60Z';
  function crown({ f = V.gold, d = V.ink, sw = 2.2, l = V.goldl, two = false } = {}) { const st = `stroke="${d}" stroke-width="${sw}" stroke-linejoin="round"`, leaf = (x, y, r, s) => G(`translate(${x} ${y}) rotate(${r}) scale(${s})`, P(OAK, f, `stroke="${d}" stroke-width="${q(sw / s)}" stroke-linejoin="round"`) + ln('M.4,-1V-22M.4,-9L-4,-11M.4,-9L5,-11M.4,-16L-3.5,-19M.4,-16L4.6,-19', d, sw / s * .5)); return leaf(63, 28, -24, two ? 1.18 : 1.02) + leaf(97, 20, 0, two ? 1.25 : 1.12) + leaf(131, 28, 24, two ? 1.18 : 1.02) + P('M66.5,49C63.5,40 62,32 61.5,24.5L74,35L81.5,19.5L89,32L97,17L105,32L112.5,19.5L120,35L132.5,24.5C132,32 130.5,40 127.5,49C108,43.5 86,43.5 66.5,49Z', f, st) + (two ? '' : P('M66.5,49C65.7,46.5 65,44 64.3,41.5C86,36 108,36 129.7,41.5C129,44 128.3,46.5 127.5,49C108,43.5 86,43.5 66.5,49Z', l)) + ln('M64.5,41.5C86,36 108,36 129.5,41.5', d, sw * .8) + [[74, 43.2, V.lap], [85.5, 41.4, V.ver], [97, 40.9, V.lap], [108.5, 41.4, V.ver], [120, 43.2, V.lap]].map(([x, y, k]) => C(x, y, 2.3, two ? d : k, two ? '' : `stroke="${d}" stroke-width=".9"`)).join(''); }
  function crowned({ c = '#fff', d = V.ink, full = false, sw = 2.4, body = '#f3ecdc', bodyd = '#b9ab90', tongue = V.ver, gold = V.gold, crownC = null, eye = '#fff' } = {}) {
    const id = uid('cc'), B = full ? body : c, st = `stroke="${d}" stroke-width="${full ? sw * .72 : sw}" stroke-linejoin="round"`, Rn = rnd(12);
    let hair = ''; for (let i = 0; i < 74; i++) { const y = 104 + Rn() * 122, x = 70 + (y - 104) * .06 + Rn() * (52 + (y - 104) * .28), a = 1.25 + Rn() * .5, l = 5 + Rn() * 4; if (y > 196 && x < 92) continue; hair += `M${q(x)},${q(y)}l${q(Math.cos(a) * l)},${q(Math.sin(a) * l)}`; }
    let edge = ''; const e = [[128, 100, -25], [131, 111, -20], [136, 123, -18], [141, 135, -18], [147, 147, -16], [153, 160, -12], [158, 174, -8], [161, 189, 0], [162, 203, 10], [68, 104, 200], [65, 117, 190], [63.5, 131, 182], [64.5, 145, 176], [65, 160, 172], [63.5, 176, 168]]; for (const [x, y, a] of e) { const t = a * Math.PI / 180; edge += `M${x},${y}q${q(Math.cos(t) * 3)},${q(Math.sin(t) * 3 + 1)} ${q(Math.cos(t) * 5)},${q(Math.sin(t) * 5 + 4.5)}`; }
    const bands = 'M163,221L166.5,236M175,215L184,227M182,204L197,209M184,192L199.5,190M180,177L194,170M173,163L185,155.5M166,150L177,143M163,137L175,134';
    const face = [[80, 69], [114.5, 69]].map(([x, y]) => C(x, y, 8.2, eye, `stroke="${d}" stroke-width="${sw * .85}"`) + C(x, y, 3, d)).join('') + ln('M69.5,59Q79,53.5 89,58.5M105.5,58.5Q115,53.5 125,59M70.5,64L66,61M71,69H65.5M124,64L128.5,61M123.5,69H129', d, sw * .7)
      + ln('M92,68C91.5,75 90.5,79 88.5,82.5M102.5,68C103,75 104,79 106,82.5', d, sw * .65) + P('M89,82.5C93,80.5 101.5,80.5 105.5,82.5C104,86.5 100,89 97.3,89C94.5,89 90.5,86.5 89,82.5Z', full ? V.rose : d, `stroke="${d}" stroke-width="${sw * .6}" stroke-linejoin="round"`) + P('M92.5,92C93,98 95,104.5 98,104.5C101.5,104.5 103,98 102.5,92Z', full ? tongue : c, `stroke="${d}" stroke-width="${sw * .75}" stroke-linejoin="round"`) + ln('M97.3,89V91.5M97.3,91.5Q90,97 83,91M97.3,91.5Q105,97 112,91', d, sw * .85) + ln('M112,82Q128,79 143,71M113,86Q130,87 146,83M112,90Q127,95 141,95M83,82Q67,79 52,71M82,86Q65,87 49,83M83,90Q68,95 54,95', d, sw * .36)
      + P('M65,57C63,52 60.5,47.5 57.5,44C63,45 68,47.5 71.5,50.5Z', full ? V.ver : d) + P('M129,56C130.5,51 132.5,46.5 135,43.2C129.5,44.5 124.5,47 121.5,50Z', full ? V.ver : d);
    return `<defs><clipPath id="${id}"><path d="${CB}"/></clipPath></defs>` + P(CT, B, st) + `<clipPath id="${id}t"><path d="${CT}"/></clipPath><g clip-path="url(#${id}t)">` + ln(bands, full ? '#8f7f66' : d, full ? 4.2 : sw * .8) + '</g>' + pen(CT, d, sw, full) + P(CB, B, st)
      + `<g clip-path="url(#${id})">` + (full ? ln('M121,84C124,88 126,94 128,102C133,119 143,137 152,158C161,180 164,205 158,222', bodyd, 15, 'opacity=".6"') + ln('M64,140C66,158 65,176 59,198', bodyd, 6, 'opacity=".5"') + ln('M112,194C105,206 106,222 113,232', bodyd, 5, 'opacity=".6"') : '') + '</g>' + pen(CB, d, sw, full) + ln(hair, d, full ? .9 : sw * .5, full ? 'opacity=".75"' : '') + ln(edge, d, sw * .6) + ln('M82.5,208C82,190 80,176 78,165M113,232C106,222 105,206 112,194C119,184 132,184 140,191', d, sw * .85)
      + ln('M52,226Q55,229 54,233.5M60,225Q63,228.5 62.5,234M93,230Q96,233 95,237.5M102,229.5Q105,232.5 104.5,237.5M128,229Q131,232.5 130,238', d, sw * .65) + ln(cl(44, 230, 140, .8) + cl(52, 234, 100, .8) + cl(61, 234.5, 80, .8) + cl(87, 236, 110, .8) + cl(97, 238, 90, .8), d, sw * .6)
      + P(CH, B, st) + ln('M97,50V56M91,50.5L92,56M103,50.5L102,56M62,74L56,73M63,80L57.5,81.5M132,74L138,73M131,80L136.5,81.5', d, sw * .55) + face + pen(CH, d, sw, full) + crown({ f: crownC || (full ? gold : c), d, sw, two: !full });
  }
  const drummerAt = (x, y, s, o, rot = 0) => G(`translate(${q(x)} ${q(y)}) rotate(${rot}) scale(${s}) translate(-92 -128)`, drummer(o));
  const crownedAt = (x, y, s, o) => G(`translate(${q(x)} ${q(y)}) scale(${s}) translate(-118 -116)`, crowned(o));
  const quat = (g, k = 1) => { /* a barbed quatrefoil round (50, 60); g draws it in by so much */ const cx = 50, cy = 60, rx = 46 - g, ry = 55 - g, a = rx * .5, b = ry * .46, p = (x, y) => `${q(cx + x)},${q(cy + y)}`, br = 5.5 * k;
    return `M${p(-a, -b - .01)}C${p(-a - 1, -ry * 1.04)} ${p(a + 1, -ry * 1.04)} ${p(a, -b)}L${p(a + br, -b - br)}L${p(a + br * .55, -b + 1)}C${p(rx * 1.05, -b - 1)} ${p(rx * 1.05, b + 1)} ${p(a + br * .55, b - 1)}L${p(a + br, b + br)}L${p(a, b)}C${p(a + 1, ry * 1.04)} ${p(-a - 1, ry * 1.04)} ${p(-a, b)}L${p(-a - br, b + br)}L${p(-a - br * .55, b - 1)}C${p(-rx * 1.05, b + 1)} ${p(-rx * 1.05, -b - 1)} ${p(-a - br * .55, -b + 1)}L${p(-a - br, -b - br)}Z`; };
  return {q,q1,rnd,P,L,C,G,R,keep,lg,rg,uid,round,V,leafDef,punch,IVY,ivy,shoot,bars,ln,pen,OAK,drummer,drummerAt,crown,crowned,crownedAt,quat};
})();

/* ── the large pictures: a lazy page of the pack's own, as the Retro Pack's (rtArt) ── */
LZ_API.medart=()=>({MDK});
const MD_ART={ask:false};
function mdArt(){
  try{const m=LZ.mods.medart;if(m)return m;
    if(!MD_ART.ask&&!LZ.bad.medart){MD_ART.ask=true;lzLoad('medart').then(mdCome,()=>{MD_ART.ask=false;});}
  }catch(e){}
  return null;
}
function mdCome(){
  const m=LZ.mods.medart;if(!m)return;SHOP_PIN['pn-keep']=m.pin('pn-keep')||SHOP_PIN['pn-keep'];
  try{const el=document.createElement('style');el.id='md-art';el.textContent=':root{'+[['margin','card','margin'],['wax','wax','rider'],['post','post','snail'],...['head','bar','curl','foot','vine','tip','initial'].map(k=>[k,'paper',k])].map(([v,k,id])=>`--md-${v}:url("${pkUrl(k,id)}")`).join(';')+'}'
    +['Margin','Uncial'].map(k=>`@font-face{font-family:'Edictum ${k}';src:url(data:font/woff2;base64,${m.font(k.toLowerCase())}) format('woff2');font-display:swap}`).join('');document.head.appendChild(el);}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}

/* ── 1. Tracery: a barbed quatrefoil, as over a church door. The field shows in the middle of it; round it lie a ring of
   coloured glass, its panes meeting at the lead, and the stone, over everything ── */
const MD_TRAC=MDK.quat(0),MD_TRACI=MDK.quat(11.5,.8);
function mdRim(){
  const {V,q,lg,keep,L}=MDK,id='mdr'+(++czSeq),mid=MDK.quat(6);
  const gl=keep('glass',()=>{const by=new Map(),cols=[V.ver,V.goldl,V.lapl,'#5fae78',V.goldl,V.ver,'#9b86c9',V.goldl];let lead='';
    for(let k=0;k<32;k++){const z=t=>`${q(50+90*Math.cos(t))},${q(60+90*Math.sin(t))}`,a=(k-.5)/32*2*Math.PI,b=(k+.5)/32*2*Math.PI,c=cols[k%8];by.set(c,(by.get(c)||'')+`M50,60L${z(a)}L${z(b)}Z`);lead+=`M50,60L${z(a)}`;}
    return [...by].map(([c,d])=>`<path d="${d}" fill="${c}"/>`).join('')+L(lead,V.ink,1);});
  return `<defs>${lg(id+'s',[[0,'#f1ead9'],[.5,'#cfc4ab'],[1,'#93866c']],.6,1)}<clipPath id="${id}g"><path clip-rule="evenodd" d="${mid+MD_TRACI}"/></clipPath></defs>`
    +`<path d="${MD_TRAC+mid}" fill="url(#${id}s)" fill-rule="evenodd"/>`+L(MDK.quat(3),'#fffaf0',.9,'opacity=".75"')+L(MDK.quat(4.2),'#7a6d54',.8,'opacity=".8"')
    +`<g clip-path="url(#${id}g)">${gl}</g>`+L(mid,V.ink,1.5,'stroke-linejoin="round"')+L(MD_TRACI,V.ink,1.5,'stroke-linejoin="round"');
}
CZ_SHIELDS.tracery='Tracery';CZ_SH_SHOP.tracery='sh-tracery';
czShieldPath=(f=>function(s){return s==='tracery'?MD_TRAC:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='tracery'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>mdRim()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='tracery')return f.apply(this,arguments);
  let y=60,s=.56;if(a.d==='chief'){y+=9;s*=.84;}else if(a.d==='bordure')s*=.88;return {x:50,y,s};
})(czChargePos);

/* ── 2. the Crowned Cat, a charge for the arms, face to face with whoever looks; 3. the Drumming Cat, an emblem for the flag:
   one colour, its lines cut through to the field ── */
czCharge=(f=>function(k,c,d,flat){return k==='oakcat'?MDK.crownedAt(54,50,.392,{c,d,sw:flat?2.8:3.6,eye:flat?'none':'#fff'}):f.apply(this,arguments);})(czCharge);
CZ_CHB.oakcat='a seated cat, crowned with oak leaves';
EMBLEMS['e-drumcat']='Drumming Cat';if(!CZ_EMBS.includes('e-drumcat'))CZ_EMBS.push('e-drumcat');FG_EU.add('e-drumcat');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-drumcat')return f.apply(this,arguments);
  const {q}=MDK,s=r/98,id='mdd'+(++czSeq);
  return `<g transform="translate(${q(x-92*s)},${q(y-129*s)}) scale(${s.toFixed(4)})"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="-4" width="200" height="268">${MDK.drummer({c:'#fff',d:'#000',sw:3.3,eye:'#fff'})}</mask><rect x="0" y="-4" width="200" height="268" fill="${col}" mask="url(#${id})"/></g>`;})(czEmblemSVG);

/* ── 4. Mantling, a flag pattern: slashed cloth in the second colour curls in from both edges, its lining (the third) turned
   out, and the emblem stands between ── */
const MD_CLOTH=['M-4,-4H92C104,2 112,14 106,26C102,34 92,36 87,30C92,29 95,24 92,19C86,10 70,16 64,28C84,28 100,40 98,56C96,70 80,75 71,66C78,66 83,60 80,53C74,42 54,46 46,60C68,62 84,78 80,97C77,112 60,117 50,107C58,107 64,100 61,92C56,80 38,82 30,96C52,100 68,116 64,136C61,151 44,157 34,147C42,147 48,140 45,132C40,120 24,122 16,134C38,140 52,156 48,174C45,188 30,194 20,186C27,185 32,179 30,172C26,162 12,164 6,174C16,182 20,194 16,204H-4Z',
  'M106,26C102,34 92,36 87,30C92,29 95,24 92,19C86,10 70,16 64,28C72,20 82,18 87,23C82,27 82,33 88,36C96,40 105,35 106,26ZM98,56C96,70 80,75 71,66C78,66 83,60 80,53C74,42 54,46 46,60C55,51 68,49 74,56C70,61 66,64 71,71C80,79 97,72 98,56ZM80,97C77,112 60,117 50,107C58,107 64,100 61,92C56,80 38,82 30,96C38,87 50,86 55,94C52,100 46,104 50,112C59,121 78,114 80,97ZM64,136C61,151 44,157 34,147C42,147 48,140 45,132C40,120 24,122 16,134C24,127 34,126 39,134C36,140 30,144 34,152C43,161 62,154 64,136ZM48,174C45,188 30,194 20,186C27,185 32,179 30,172C26,162 12,164 6,174C12,169 20,168 24,174C22,180 17,183 20,190C29,197 46,190 48,174Z',
  'M-4,-4H104C122,8 124,30 108,42C116,52 114,74 96,82C100,96 94,116 76,122C78,140 70,156 54,160C54,176 46,190 34,196L28,204H-4Z'];
FG_PAT.mantling=(a,b,c,d,R)=>{
  const {V,P,ln}=MDK,l=c||V.vel,o=w=>`stroke="${V.ink}" stroke-width="${w}" stroke-linejoin="round"`;
  const side=P(MD_CLOTH[2],l,o(2))+ln('M104,-2C118,8 120,28 104,40M108,45C113,56 109,72 93,79M96,86C98,98 90,113 74,119M75,125C75,140 67,153 52,157M53,163C52,176 44,187 32,192',V.ink,.8,'opacity=".45"')+ln('M112,34L104,30M110,64L101,60M91,101L83,96M71,143L64,138M50,178L44,173',V.ink,1.3)
    +P(MD_CLOTH[0],b,o(2))+ln('M-4,10C30,8 66,8 88,16M-4,30C20,28 40,32 58,42M-4,62C16,60 32,66 46,78M-4,98C10,98 20,104 32,116M-4,132C6,132 12,140 18,152M-4,164C2,166 6,170 8,178',V.ink,.9,'opacity=".5"')+P(MD_CLOTH[1],l,o(1.5));
  return [R(0,0,300,200,a)+side+`<g transform="matrix(-1 0 0 1 300 0)">${side}</g>`,150,101,1.38];};
PATTERNS.mantling=['Mantling',3];FG_PU.mantling='fp-mantling';FG_PFB.mantling='tri-v';FG_UNDER.mantling=0;

/* ── 5. Abbey Gate, a frame: two towers with their domes, a gable over a tiled roof, gold leaf behind, all of it inside a
   shaded bar, and the flag in the gateway. Drawn 436 wide with the flag 300 of them, set at 300/436 ── */
const MD_FZ=300/436;
CZ_FR['f-abbey']=[68*MD_FZ,120*MD_FZ,300*MD_FZ,64*MD_FZ].map(MDK.q);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-abbey')return f.apply(this,arguments);
  const at=b=>`<g transform="translate(${MDK.q(68*MD_FZ)} ${MDK.q(120*MD_FZ)}) scale(${MD_FZ.toFixed(5)})">${b.split('\u0001').join(id)}</g>`,[a,b]=mdAbbey();return [at(a),at(b)];
})(czFrameArt);
const mdAbbey=()=>MDK.keep('abbey',()=>{
  const {V,q,P,L,R,C,ln,leafDef,punch,bars}=MDK,H=200,k=V.ink,id='\u0001',st=`stroke="${k}" stroke-width="1.8" stroke-linejoin="round"`,X0=-52,X1=352,Y0=-104,Y1=H+48;
  const tower=(x,c1,c2,c3)=>{const w=40;let s=R(x,-26,w,H+60,c2,st)+R(x+2,-25,6,H+58,c1)+R(x+w-9,-25,8,H+58,c3)+ln(`M${x+14},-20V${H+30}M${x+18},-20V${H+30}`,V.white,.8,'opacity=".75"')+ln(`M${x+25},-20V${H+30}`,c3,.9,'opacity=".8"')
      +R(x-3,-38,w+6,13,V.ver,st)+ln(`M${x},-34.5H${x+w}`,V.verl,1.8)+P(`M${x-3},-38C${x-4},-62 ${x+8},-76 ${x+w/2},-78C${x+w-8},-76 ${x+w+4},-62 ${x+w+3},-38Z`,V.ver,st),sc='',win='';
    [[-46,4],[-56,4],[-65,3]].forEach(([y,n],j)=>{for(let i=0;i<n;i++){const sx=x+w/2+(i-(n-1)/2)*(10.5-j*.6);sc+=`M${q(sx)},${y-5}C${q(sx-4.5)},${y-1} ${q(sx-3.5)},${y+5} ${q(sx)},${y+5.5}C${q(sx+3.5)},${y+5} ${q(sx+4.5)},${y-1} ${q(sx)},${y-5}`;}});
    for(const y of [4,118])for(const dx of [9,23])win+=P(`M${x+dx},${y+20}V${y+5}a4.5,5 0 0 1 9,0V${y+20}Z`,V.goldl,st)+ln(`M${x+dx+2},${y+19}V${y+6}`,V.white,1);
    return s+ln(sc,V.verl,1.2)+ln(sc,V.white,.4)+C(x+w/2,-83,6,V.ver,st)+C(x+w/2-1.8,-85,1.8,V.verl)+win;};
  let tiles='',beads='',lz='';for(let r=0;r<4;r++)for(let i=0;i<26;i++)tiles+=`M${-14+i*13+(r%2)*6.5},${-46+r*9.5}a6.5,6 0 0 0 13,0`;for(let i=0;i<=40;i++)beads+=`M${q(-12+i*8.1)},-49h.01`;
  for(let i=0;i<15;i++){const x=6+i*20.6;lz+=P(`M${q(x-6)},${H+18.5}L${q(x)},${H+13.5}L${q(x+6)},${H+18.5}L${q(x)},${H+23.5}Z`,i%2?V.ver:V.lap,`stroke="${k}" stroke-width=".9"`);}
  const roof='M-12,-48H312V-14H-12Z';
  return [`<defs>${leafDef(id+'l')}<clipPath id="${id}r"><path d="${roof}"/></clipPath></defs>`+R(X0,Y0,X1-X0,Y1-Y0,`url(#${id}l)`)+punch(X0,Y0,X1,0,8,.6)+P(roof,V.lapl,st)+`<g clip-path="url(#${id}r)">${ln(tiles,V.lapd,1.1)+ln(tiles,V.white,.5,'transform="translate(0 -1.4)"')}</g>`+P(roof,'none',st)+L(beads,k,4,'stroke-linecap="round"')+L(beads,V.white,2.4,'stroke-linecap="round"')
      +P('M52,-14L150,-74L248,-14Z','#8fb39b',st)+P('M70,-17.5L150,-66L230,-17.5Z','#b9d3bb',`stroke="${k}"`)+ln('M80,-20L150,-61L220,-20',V.white,1)+[138,154].map(x=>P(`M${x},-24V-38a4,4.5 0 0 1 8,0V-24Z`,V.goldl,st)).join('')+C(150,-80,7.5,'#8fb39b',st)+C(148,-82,2.2,V.white)
      +R(-12,-16,324,H+50,'#a9b3cf',st)+ln(`M-8,-12V${H+30}M-4.5,-12V${H+30}M304,-12V${H+30}M307.5,-12V${H+30}M-8,-11H308`,V.white,1),
    R(0,0,300,H,'none',st)+L(`M1.5,${H}V1.5H300`,'#000',3,'opacity=".22"')+tower(-50,'#f0b795','#cf7a52','#9c4c2c')+tower(310,'#cfe0c8','#8fb088','#5d8260')
      +P(`M-12,${H+6}H312V${H+32}H-12Z`,'#c9b98f',st)+ln(`M-8,${H+11}H308`,V.white,1.4)+ln(`M-8,${H+26}H308`,'#8a7747',1.6)+lz+bars(X0-13,Y0-13,X1-X0+26,Y1-Y0+26,15)];
});

/* ── 6. Vine Scroll, a banner pattern: a stem that winds from side to side, a curled shoot in every bend ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-vinescroll')return f.apply(this,arguments);
  const id='czp'+(++czSeq),tile=MDK.keep('vines',()=>{const {G,L,shoot,ivy}=MDK,c='currentColor',H=88,o={cols:[c],c,w:2.2,n:7,ls:1.42,leafSt:'none',turns:1.25};
    const row=L('M-100,44C-62,-6 -38,-6 0,44S62,94 100,44S162,-6 200,44S262,94 300,44',c,3.2)+[-100,0,100,200].map((x,i)=>i%2?shoot(x+9,54,46,25,-1,o)+ivy(x+62,80,92,1.3,c,'none')+ivy(x+96,48,200,1.2,c,'none'):shoot(x+9,34,-46,25,1,o)+ivy(x+62,8,-92,1.3,c,'none')+ivy(x+96,40,160,1.2,c,'none')).join('');
    return row+[[-100,H],[100,H],[-100,-H],[100,-H],[0,2*H]].map(([x,y])=>G(`translate(${x} ${y})`,row)).join('');});
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="200" height="176" patternUnits="userSpaceOnUse">${tile}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── 7. the Keep beside the capital: plain walls and towers, until the drawing with its portcullis and its flag has come ── */
const MD_KEEP=[['M40,46.5C44,42.8 80,42.8 84,46.5Z','#6f8a4a'],['M53.5,44V11.6H57.5V14H60.5V11.6H63.5V14H66.5V11.6H70.5V44Z','#ded0ac'],['M43.5,45V20H51V45Z','#ded0ac'],['M41.8,20L47.25,9L52.7,20Z','#2f4fa3'],['M73,45V20H80.5V45Z','#ded0ac'],['M71.3,20L76.75,9L82.2,20Z','#2f4fa3'],['M49.5,46V30.5H53V33H57V30.5H60.5V33H64V30.5H67.5V33H71V30.5H74.5V46Z','#efe5cb'],['M57.3,46V39.5a4.7,4.9 0 0 1 9.4,0V46Z','#23150e'],['M61.6,11.6V4.6L68.5,6.5L62.4,8.6V11.6Z','#c9341b']];
SHOP_PIN['pn-keep']=MD_KEEP.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-keep',MD_KEEP);

/* ── 8. Ploughed Strips, the land on the map: the open fields of a village. A hex is one furlong or two, each ploughed its
   own way, every furrow a dark line with its lit ridge, here and there one left green, a balk of grass round it all and a
   tree at a corner. The furrows are worked out between the sides of their hex, so nothing has to be clipped. Which way a
   field runs follows the hex, so it never changes; far out only the balks and the green strips are left ── */
function mdField(x,y,seed){
  const r=MDK.rnd(seed*7919+3),q=MDK.q,R=9.7,W=R*.866,g=['','','','','',''],hex=[];for(let k=0;k<6;k++){const a=k*Math.PI/3;hex.push([Math.cos(a),Math.sin(a),W]);}
  r();r();const a0=Math.floor(r()*3)*60,two=r()<.62,t0=a0*Math.PI/180,side=r()<.5?1:-1,off=1+r()*2.5,cut=[-Math.sin(t0)*side,Math.cos(t0)*side];
  const plough=(deg,half)=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),sp=1.72;
    for(let i=-7;i<=7;i++){const o=i*sp+(half>0?.6:0);let u0=-20,u1=20;/* where the furrow enters and leaves the field: a side is nx·X + ny·Y ≤ w */
      for(const [nx,ny,w] of half?[...hex,[cut[0]*-half,cut[1]*-half,-half*off]]:hex){const k=nx*c+ny*s,m=w-o*(ny*c-nx*s);if(Math.abs(k)<1e-6){if(m<0)u1=-99;}else if(k>0)u1=Math.min(u1,m/k);else u0=Math.max(u0,m/k);}
      if(u1-u0<1.2)continue;const at=(u,v)=>q(x+u*c-(o+v)*s)+','+q(y+u*s+(o+v)*c),um=(u0+u1)/2,b=(u1-u0)*.055,ln=v=>`M${at(u0,v)}Q${at(um,v+b)} ${at(u1,v)}`;
      g[0]+=ln(0);g[1]+=ln(.42);if((i+60)%5===0)g[2]+=ln(0);}};
  if(two){plough(a0,-1);plough(a0+(r()<.5?60:120),1);
    /* the balk between the two furlongs */
    const c=Math.cos(t0),s=Math.sin(t0);let u0=-20,u1=20;for(const [nx,ny,w] of hex){const k=nx*c+ny*s,m=w-off*(nx*cut[0]+ny*cut[1]);if(Math.abs(k)<1e-6)continue;if(k>0)u1=Math.min(u1,m/k);else u0=Math.max(u0,m/k);}
    g[3]+=`M${q(x+cut[0]*off+u0*c)},${q(y+cut[1]*off+u0*s)}L${q(x+cut[0]*off+u1*c)},${q(y+cut[1]*off+u1*s)}`;}
  else plough(a0,0);
  g[4]='M'+[0,1,2,3,4,5].map(k=>q(x+HCX[k]*R)+','+q(y+HCY[k]*R)).join('L')+'Z';
  if(r()<.55){const k=Math.floor(r()*6);g[5]=[x+HCX[k]*R,y+HCY[k]*R];}
  return g;
}
const MD_FUR=[['#2b1a08',.62,.5],['#fff6d8',.5,.7],['#4c6b2c',.8,.75],['#3f5a2a',1.15,.85],['#3f5a2a',.75,.55]],MD_TREE=[['#23381a',1.45,.35,0],['#5c7f3a',1.3,0,0],['#a5c178',.5,-.45,-.4]];
CTG_TE.push('te-strips');
const MD_FIELDS=new Map();
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-strips')return f.apply(this,arguments);
  const px=M.s*HEX_W;if(M.draft||px<7)return;
  g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+0.4);g.clip();g.globalAlpha=.16;g.fillStyle=col;g.fill();
  if(MD_FIELDS.size>4000)MD_FIELDS.clear();
  const F=cells.map(i=>{let p=MD_FIELDS.get(i);if(!p){const d=mdField(MAP.cx[i],MAP.cy[i],i);p=d.map((v,k)=>k<5?new Path2D(v):v);MD_FIELDS.set(i,p);}return p;});
  g.lineCap='round';g.lineJoin='round';
  MD_FUR.forEach(([c,w,a],k)=>{if(px<15&&k<2)return;g.strokeStyle=c;g.globalAlpha=a;g.lineWidth=Math.max(w,.5/M.s);for(const p of F)g.stroke(p[k]);});
  g.globalAlpha=1;if(px>=11)for(const [c,r,dy,dx] of MD_TREE){g.fillStyle=c;g.beginPath();for(const p of F)if(p[5]){const [x,y]=p[5];g.moveTo(x+dx+r,y+dy);g.arc(x+dx,y+dy,r,0,Math.PI*2);}g.fill();}
})(ctgFinish);
/* the same fields for the Shop's and Customise's picture of the land */
function mdStripsSVG(own,ownD,u,id){
  const {C,ln}=MDK,F=own.map((c,i)=>mdField(c.x,c.y,i+5));
  return `<clipPath id="${id}f"><path d="${ownD}"/></clipPath><g clip-path="url(#${id}f)">${MD_FUR.map(([c,w,a],k)=>ln(F.map(p=>p[k]).join(''),c,Math.max(w,.45*u),`opacity="${a}"`)).join('')}${MD_TREE.map(([c,r,dy,dx])=>F.map(p=>p[5]?C(p[5][0]+dx,p[5][1]+dy,r,c):'').join('')).join('')}</g>`;
}

/* ── 9. Castle Wall, the border on the map: a wall with its battlements all along the frontier and a round tower at every third
   corner. The towers are counted along the nation's whole border, not only the part in view, so they stand still when the
   map moves; that is worked out once and kept until the borders change ── */
const MD_WALL={dk:'#3a2a1a',st1:'#e9dfc6',st2:'#c6b68f'};
/* segments [x0,y0,x1,y1] joined into closed lines, each from its first corner by place */
function mdLoops(segs){
  const key=(x,y)=>Math.round(x*4)+','+Math.round(y*4),from=new Map(),out=[];for(const s of segs){const k=key(s[0],s[1]);if(!from.has(k))from.set(k,[]);from.get(k).push(s);}
  for(const k0 of [...from.keys()])for(let s;(s=(from.get(k0)||[]).pop());){const l=[[s[0],s[1]]];for(let n=0;s&&n<20000;n++){if(key(s[2],s[3])===k0)break;l.push([s[2],s[3]]);s=(from.get(key(s[2],s[3]))||[]).pop();}
    if(l.length<3)continue;let m=0;l.forEach((p,i)=>{if(p[1]<l[m][1]-.01||Math.abs(p[1]-l[m][1])<.01&&p[0]<l[m][0])m=i;});out.push([...l.slice(m),...l.slice(0,m)]);}
  return out;
}
/* the wall as paths: the line itself, the merlons, and the towers, far ones first: shadow, body, shade, window, roofs, light */
function mdWall(segs){
  const {q}=MDK,o={line:'',mer:'',sh:'',body:'',side:'',win:'',r0:'',r1:'',lit:''},at=[];
  for(const l of mdLoops(segs)){const n=l.length;o.line+='M'+l.map(p=>q(p[0])+','+q(p[1])).join('L')+'Z';
    for(let i=0;i<n;i++){const a=l[i],b=l[(i+1)%n],m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/m,ty=(b[1]-a[1])/m;
      for(let j=0;j<5;j++){const u=(j+.5)*m/5,c=(p,v)=>q(a[0]+tx*(u+p)+ty*(1.25+v))+','+q(a[1]+ty*(u+p)-tx*(1.25+v));o.mer+=`M${c(-.62,.8)}L${c(.62,.8)}L${c(.62,-.7)}L${c(-.62,-.7)}Z`;}}
    for(let i=0;i<n;i+=3)if(n-i>1||n<4)at.push(l[i]);}
  at.sort((p,r)=>p[1]-r[1]||p[0]-r[0]).forEach(([x,y],i)=>{const c=(a,b)=>q(x+a)+','+q(y+b);
    o.sh+=`M${c(-2.1,2.3)}a3,1 0 1 0 6,0a3,1 0 1 0 -6,0Z`;o.body+=`M${c(-2.3,2)}V${q(y-2.2)}H${q(x+2.3)}V${q(y+2)}C${c(1.2,2.7)} ${c(-1.2,2.7)} ${c(-2.3,2)}Z`;o.side+=`M${c(.7,2.5)}V${q(y-2.2)}H${q(x+2.3)}V${q(y+2)}C${c(1.8,2.3)} ${c(1.3,2.45)} ${c(.7,2.5)}Z`;
    o.win+=`M${c(-.45,.6)}v-1.05a.45,.45 0 0 1 .9,0v1.05Z`;o[i%2?'r1':'r0']+=`M${c(-2.9,-2.1)}L${c(0,-7)}L${c(2.9,-2.1)}C${c(1.3,-1.4)} ${c(-1.3,-1.4)} ${c(-2.9,-2.1)}Z`;o.lit+=`M${c(-1.1,-2.7)}L${c(-.1,-5.7)}`;});
  return o;
}
CTG_TB.push('tb-castle');
const MD_WALLS=new WeakMap();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-castle')return f.apply(this,arguments);
  const s=M.s,T=M.T,D=MD_WALL,V=MDK.V,out=(i,j)=>j<0||T.owner[j]!==o;g.lineJoin='round';g.lineCap='round';const line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;p?g.stroke(p):g.stroke();},fill=(p,c)=>{g.fillStyle=c;g.fill(p);};
  if(M.draft||HEX_R*s<6.5){g.beginPath();edgeList(g,cells,out);line(null,M.col.sheet,Math.max(3,(mine?5.2:4.4)/s));line(null,D.dk,Math.max(2,(mine?3.8:3.2)/s));line(null,D.st1,Math.max(1.1,(mine?2:1.6)/s));return;}
  let by=MD_WALLS.get(T);if(!by)MD_WALLS.set(T,by=new Map());let w=by.get(o);
  if(!w){const all=[],seg=[];let px=0,py=0;for(let i=0;i<MAP.N;i++)if(T.owner[i]===o)all.push(i);edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},all,out);const d=mdWall(seg);w={};for(const k in d)w[k]=new Path2D(d[k]);by.set(o,w);}
  line(w.line,D.dk,3.5);line(w.line,D.st2,2.7);line(w.line,D.st1,1.25);if(HEX_R*s>=9){fill(w.mer,D.st1);line(w.mer,D.dk,.32);}
  g.save();g.globalAlpha*=.25;fill(w.sh,'#000');g.restore();fill(w.body,D.st1);fill(w.side,D.st2);line(w.body,D.dk,.5);fill(w.win,D.dk);fill(w.r0,V.ver);fill(w.r1,V.lap);line(w.r0,D.dk,.5);line(w.r1,D.dk,.5);if(HEX_R*s>=11){g.save();g.globalAlpha*=.75;line(w.lit,'#fff',.45);g.restore();}
})(ctgBorder);
/* the same wall for the picture of the land: sides as [[x,y],[x,y]] */
function mdWallSVG(sides){
  const {P,ln,V}=MDK,D=MD_WALL,w=mdWall(sides.map(([p,q])=>[p[0],p[1],q[0],q[1]])),e=(x,k)=>`stroke="${D.dk}" stroke-width="${x}"`;
  return ln(w.line,D.dk,3.5)+ln(w.line,D.st2,2.7)+ln(w.line,D.st1,1.25)+P(w.mer,D.st1,e(.32))+P(w.sh,'#000','opacity=".25"')+P(w.body,D.st1,e(.5))+P(w.side,D.st2)+P(w.win,D.dk)+P(w.r0,V.ver,e(.5)+' stroke-linejoin="round"')+P(w.r1,V.lap,e(.5)+' stroke-linejoin="round"')+ln(w.lit,'#fff',.45,'opacity=".75"');
}

/* ── 10. Lapis Lazuli, for the territory on the world map ── */
CTG_MC['#1F2F8F']=['hx-lapis','Lapis Lazuli'];

/* ── 11. Mappa Mundi, a look of the poster: the map cut to a round world inside a gold ring, the four winds blowing at it from
   the corners. The game's map has north at the top, so that is where the ring says Septentrio. The sheet itself (vellum, ruled
   lines, winds, ring) is a picture of the lazy page; without it a plain ring and two ruled lines ── */
PST_LOOKS.mappa={n:'Mappa Mundi',lock:'pl-mappa',pack:'medpack',paper:'#f4e9cf',ink:'#23150e',ink2:'#6b4f35',accent:'#a5281a',veil:0.38,ol:'#23150e',frame:'mappa',wash:true,
  pal:{'--sea':'#6f9cb8','--sea-2':'#8fb6cc','--land':'#f1dfae','--hill':'#e3c98e','--mount':'#c39f69','--forest':'#a9bd84','--marsh':'#a5c4ae','--arid':'#efcf8c','--polder':'#dcd592','--coast':'#23506b','--terr-a':'.66','--ink':'#23150e','--sheet':'#f6ecd2','--stamp':'#1b2c66','--down':'#a5281a','--accent':'#a5281a'}};
const MD_SHAPES={
  portrait:s=>({...s,map:[88,176,424,424],facts:{...s.facts,y:640},frule:704,key:{...s.key,y:724},foot:{...s.foot,y:772}}),
  wide:s=>({...s,map:[356,50,460,460]}),
  square:s=>({...s,map:[184,172,372,372],facts:{...s.facts,y:586},frule:654,key:{...s.key,y:672},foot:{...s.foot,y:717}})
};
const MD_PM={m:null,img:null};
pstRender=(f=>async function(look,shape,big){
  if(look!=='mappa')return f.apply(this,arguments);
  const k=PST_SHAPES[shape]?shape:'portrait',was=PST_SHAPES[k],Sh=MD_SHAPES[k]?MD_SHAPES[k](was):was;
  /* the sheet and the letters of the ring, a little while waited for: the poster can do without either */
  const wait=(p,t)=>Promise.race([p,new Promise(r=>setTimeout(r,t))]);let img=null;
  try{await wait(document.fonts.load('16px UnifrakturMaguntia'),1500);mdArt();for(let i=0;i<40&&!LZ.mods.medart&&!LZ.bad.medart;i++)await new Promise(r=>setTimeout(r,100));
    const m=LZ.mods.medart;if(m&&!PST.noImg&&Sh.map){const [x,y,w]=Sh.map,i=new Image(),s=big?pstPrintK():pstDensity();img=await wait(new Promise(ok=>{i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.sheet(Sh.W,Sh.H,x+w/2,y+w/2,w/2).replace(/ width="\d+" height="\d+"/,` width="${Sh.W*s}" height="${Sh.H*s}"`));}),6000)||null;}}catch(e){img=null;}
  MD_PM.m=Sh.map;MD_PM.img=img;
  /* the shape is read before the first wait inside, so it can be put back at once */
  PST_SHAPES[k]=Sh;let p;try{p=f.call(this,look,shape,big);}finally{PST_SHAPES[k]=was;}
  return p;
})(pstRender);
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='mappa'||!MD_PM.m)return f.apply(this,arguments);
  const {V}=MDK,[mx,my,mw]=MD_PM.m,r=mw/2,cx=mx+r,cy=my+r,TAU=Math.PI*2,disc=(z,c)=>{g.beginPath();g.arc(cx,cy,z,0,TAU);g.fillStyle=c;g.fill();};
  if(MD_PM.img)g.drawImage(MD_PM.img,0,0,W,H);
  else{g.strokeStyle=V.ver;g.lineWidth=1.6;g.strokeRect(13,13,W-26,H-26);g.strokeStyle=V.lap;g.lineWidth=1;g.strokeRect(17.5,17.5,W-35,H-35);disc(r+16.5,V.ink);disc(r+15,V.gold);disc(r+1.4,V.ink);}
  /* the four quarters of the world, letter by letter round the ring */
  g.save();g.fillStyle=V.verd;g.font='12px UnifrakturMaguntia,serif';g.textAlign='center';g.textBaseline='alphabetic';
  for(const [t,a,up] of [['Septentrio',-Math.PI/2,1],['Oriens',0,1],['Meridies',Math.PI/2,-1],['Occidens',Math.PI,1]]){
    const z=up>0?r+5.4:r+13,w=[...t].map(c=>g.measureText(c).width+.7),all=w.reduce((s,v)=>s+v,0);let u=-all/2;
    [...t].forEach((c,i)=>{const h=a+up*(u+w[i]/2)/z;u+=w[i];g.save();g.translate(cx+z*Math.cos(h),cy+z*Math.sin(h));g.rotate(h+up*Math.PI/2);g.fillText(c,0,0);g.restore();});}
  g.restore();
})(pstFrame);
/* the map cut round, a thin ink line at its edge */
pstWash=(f=>function(c,k,L){
  const o=f.apply(this,arguments);if(L.frame!=='mappa')return o;
  const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const g=t.getContext('2d');if(!g)return o;
  const r=c.width/2,circ=z=>{g.beginPath();g.arc(r,c.height/2,z,0,Math.PI*2);};
  circ(r-.5*k);g.save();g.clip();g.drawImage(c,0,0);g.globalAlpha=.55;g.drawImage(o,0,0);g.restore();circ(r-.8*k);g.strokeStyle=L.ink;g.lineWidth=1.6*k;g.stroke();return t;
})(pstWash);
/* no compass and no inset inside the round world, and the scale at its foot */
pstCompass=(f=>function(g,x,y,r,L){if(L&&L.frame==='mappa')return;return f.apply(this,arguments);})(pstCompass);
pstInset=(f=>function(g,x,y,w,h,L){if(L&&L.frame==='mappa')return;return f.apply(this,arguments);})(pstInset);
pstScaleBar=(f=>function(g,x,y,s,L){return L&&L.frame==='mappa'&&MD_PM.m?f.call(this,g,MD_PM.m[0]+MD_PM.m[2]/2,MD_PM.m[1]+MD_PM.m[3]-50,s,L,'c'):f.apply(this,arguments);})(pstScaleBar);
/* the same poster in little, for the Shop and Customise */
function mdPosterMini(n){
  const nm=String(n&&n.name||'').toUpperCase().slice(0,18),m=mdArt();if(m)return m.small(esc(nm));
  const {V,R,C}=MDK;return `<svg class="ctg-pst md-pst" viewBox="0 0 300 420" aria-hidden="true">${R(0,0,300,420,V.vel)+R(9,9,282,402,'none',`stroke="${V.ver}" stroke-width="1.2"`)+C(150,192,133,V.gold,`stroke="${V.ink}" stroke-width="1.5"`)+C(150,192,116,'#5f8fae',`stroke="${V.ink}" stroke-width="1.5"`)}</svg>`;
}

/* ── 13. the Margin Parade card, its picture --md-margin (CSS); asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{const c=cz(n);if(c.cd==='cd-margin'||c.m==='m-initial')mdArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-margin')mdArt();return f.apply(this,arguments);})(shopCardMini);

/* words in old letters, as outlines, 100 to the em: "Cried at the", "Market Cross", "L", "et the bearer pass", "By my mark," */
const MD_SAYS={cried:"m19-67q-1 0-2 1l0 41q0 4 1 7q0 2 2 5q3 5 15 5l0 2q-1 0-8 3q-7 3-8 3q-5 0-9-6q-5-6-5-12l0-50q0 0 11-5q12-4 14-4q0 0 1 3q1 3 2 7q1 4 2 6q1 2 4 2l0 2q-2 1-7 3q-5 3-6 3q-1 0-4-8q-2-8-3-8zm21 16l12-6q0 0 1 1q1 0 3 1q1 2 1 4q1 0 5-3q4-3 6-3q3 0 6 4q2 4 2 8l0 5l-10 6l-2-2q0-8-1-9q-2-2-6-2l0 32q0 6 5 7l0 2l-11 6q-2-1-4-3q-2-2-2-4l0-33q0-4-1-7q-2-2-4-2zm55 1l0 35q0 6 5 7l0 2l-11 6q-2-1-4-3q-2-2-2-4l0-35q0-6-4-7l0-2l10-6q3 1 5 3q1 2 1 4zm-13-20l0-6q0 0 4-1q4-2 5-2q1 0 2 2q1 1 1 3l0 8q0 0-4 1q-4 2-5 2q-1 0-2-2q-1-2-1-5zm48 13q0 0 2 2q2 1 4 4q2 3 2 5l0 17q0 2-5 4q-5 3-10 5q-5 1-5 1q0 8 6 10q3 1 8 1l0 2q-16 6-17 6q-3 0-7-4q-3-4-3-10l0-34q0 0 12-5q11-4 13-4zm-13 11l0 23q9-3 9-11l0-7q0-3-1-5q-1-2-3-2q-2 0-5 2zm50-31q2 0 8 13q6 13 6 18l0 31q0 2 1 4q2 2 4 3l0 2q-1 0-11 6q-2-1-4-3q-2-2-2-4q-11 7-13 7q0 0-2-2q-2-1-4-4q-2-3-2-6l0-36q0-1 17-7q-4-8-6-11q-2-3-4-3l-4 0l0-3q11-5 16-5zm-2 68q2 0 4-2l0-35q0 0-1-2q-1-2-1-2q-3 0-6 2l-1 0l0 31q0 8 5 8zm76-35l0 28q0 4 1 6q1 1 4 2l0 2l-11 6q-2-1-4-3q-2-2-2-4l-13 7q0 0-1-1q0 0-2-1q-1-1-2-2q-3-4-3-8l0-16q0-2 5-4q5-3 11-5l5-1q0-6-3-8q-3-2-12-2l0-4q16-5 18-5q3 0 6 4q3 5 3 9zm-12 33l0-23q-3 1-4 2q-1 0-3 2q-2 2-2 8l0 6q0 3 1 5q2 1 4 1q2 0 4-1zm34-56l0 11l5 0l-1 5l-4 0l0 36q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4l0-43l-4 0l1-5q3 0 7-4q4-4 5-8zm41 0l0 11l5 0l-1 5l-4 0l0 36q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4l0-43l-4 0l1-5q3 0 7-4q4-4 5-8zm10 60l0-49q0-3-1-4q-1-1-3-1l0-3q13-7 23-13l2 3q-1 1-3 2q-2 2-3 3q-3 4-3 9l0 8q10-5 12-5q3 0 6 4q3 4 3 9l0 29q0 6 5 7l0 2l-11 6q-2-1-4-3q-2-2-2-4l0-29q0-10-4-11q-1-1-5-1l0 33q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4zm67-50q1 0 3 2q2 1 4 4q2 3 2 5l0 17q0 2-5 4q-6 3-11 5q-5 1-5 1q0 8 7 10q3 1 8 1l0 2q-17 6-18 6q-3 0-6-4q-3-4-3-10l0-34q0 0 11-5q12-4 13-4zm-12 11l0 23q9-3 9-11l0-7q0-3-1-5q-2-2-4-2q-2 0-4 2z",cross:"m5-10l0-51q0-3-1-5q-2-3-4-3l0-2q1 0 11-6q1 0 2 0q1 1 2 2q2 2 2 4q1 0 3-2q8-4 10-4q1 0 3 2q3 2 4 4q0 0 4-2q8-4 9-4q3 0 6 4q3 4 3 8l0 50q0 6 5 7l0 2l-11 6q-2-1-4-3q-2-2-2-4l0-49q0-6-2-8q-2-2-7-3l0 52q0 6 5 7l0 2l-11 6q-2-1-4-3q-2-2-2-4l0-49q0-6-2-8q-2-3-7-3l0 52q0 3 1 5q1 2 3 2l0 3l-20 8l-2-3q2 0 4-3q2-2 2-7zm97-34l0 28q0 4 1 6q1 1 4 2l0 2l-11 6q-2-1-4-3q-2-2-2-4l-13 7q0 0-1-1q0 0-2-1q-1-1-2-2q-3-4-3-8l0-16q0-2 5-4q5-3 10-5l6-1q0-6-3-8q-3-2-12-2l0-4q16-5 18-5q3 0 6 4q3 5 3 9zm-12 33l0-23q-3 1-4 2q-1 0-3 2q-2 2-2 8l0 6q0 3 1 5q2 1 4 1q2 0 4-1zm19-40l11-6q1 0 1 1q1 0 3 1q2 2 2 4q0 0 4-3q5-3 6-3q3 0 6 4q3 4 3 8l0 5l-11 6l-1-2q0-8-2-9q-2-2-5-2l0 32q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4l0-33q0-4-2-7q-1-2-3-2zm57 36q0 6 4 7l0 2l-10 6q-3-1-5-3q-1-2-1-4l0-49q0-3-1-4q-1-1-3-1l0-3q13-7 23-13l1 3q-1 1-2 2q-2 2-3 3q-3 4-3 9l0 9q9-6 11-6q2 0 6 4q3 3 3 8l0 11q0 1-10 5q6 17 12 19q2 1 4 1l0 3q-9 6-11 6q-4 0-9-10q-5-10-6-16zm0-16q2 0 7-2l2-1l0-5q0-8-6-8l-3 0zm57-26q0 0 2 2q2 1 4 4q2 3 2 5l0 17q0 2-5 4q-5 3-10 5q-5 1-5 1q0 8 6 10q4 1 8 1l0 2q-16 6-17 6q-3 0-6-4q-4-4-4-10l0-34q0 0 12-5q11-4 13-4zm-13 11l0 23q9-3 9-11l0-7q0-3-1-5q-1-2-3-2q-2 0-5 2zm45-21l0 11l5 0l-1 5l-4 0l0 36q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4l0-43l-4 0l1-5q3 0 7-4q4-4 5-8zm46 0q-1 0-2 1l0 41q0 4 1 7q0 2 2 5q3 5 15 5l0 2q0 0-7 3q-7 3-9 3q-5 0-9-6q-5-6-5-12l0-50q0 0 12-5q11-4 13-4q1 0 1 3q1 3 2 7q1 4 3 6q1 2 4 2l0 2q-2 1-8 3q-5 3-5 3q-2 0-4-8q-2-8-4-8zm24 16l11-6q1 0 1 1q1 0 3 1q2 2 2 4q0 0 4-3q5-3 6-3q3 0 6 4q3 4 3 8l0 5l-11 6l-1-2q0-8-2-9q-2-2-5-2l0 32q0 6 4 7l0 2l-10 6q-2-1-4-3q-2-2-2-4l0-33q0-4-2-7q-1-2-3-2zm45 36l0-33q0 0 11-5q11-4 13-4q2 0 5 4q4 4 4 7l0 37q0 1-11 5q-11 4-14 4q-2 0-5-4q-3-5-3-11zm17 6q2 0 4-2l0-29q0-8-6-8q-2 0-3 2l0 29q0 8 5 8zm32-13q-2 0-4-4q-2-4-2-9l0-11q0-2 11-6q10-5 12-5q1 0 1 1q1 1 1 2q1 0 2 2q0 2 1 2q1 3 3 3l0 2q-1 1-4 2q-6 3-7 3q-1 0-3-4q-2-5-3-5q-2 0-2 3l0 12q0 4 2 4q0 0 6-3q6-2 7-2q2 0 4 4q2 3 2 9l0 12q0 2-11 6q-12 5-13 5q-1 0-2-1q0-2-2-4q-1-3-2-4q-1-3-3-3l0-2q1-1 4-2q6-3 7-3q1 0 4 5q2 6 3 6q1 0 2-1q1 0 1-2l0-12q0-5-2-5q-1 0-7 3q-5 2-6 2zm42 0q-2 0-4-4q-2-4-2-9l0-11q0-2 11-6q10-5 12-5q1 0 2 1q0 1 1 2q0 0 1 2q1 2 1 2q2 3 4 3l0 2q-2 1-5 2q-6 3-6 3q-2 0-4-4q-1-5-3-5q-2 0-2 3l0 12q0 4 2 4q1 0 6-3q6-2 7-2q3 0 5 4q1 3 1 9l0 12q0 2-11 6q-11 5-13 5q-1 0-1-1q-1-2-2-4q-1-3-3-4q-1-3-3-3l0-2q2-1 4-2q7-3 7-3q2 0 4 5q2 6 4 6q1 0 2-1q0 0 0-2l0-12q0-5-2-5q-1 0-6 3q-6 2-7 2z",L:"m3-90l24 0l0 86l36 0q-2 2-3 4q-2 3-2 5q-1 3-2 5l-2 1q0-1 0-2q0-1 0-2q0-3-2-4q-2-2-5-3q-4 0-10 0q-5 0-12 0l-22 0l0-2q3 0 5 0q1-1 2-2q1-1 2-2q0-1 0-2l0-74q0-1 0-2q-1-1-2-2q-1-1-2-1q-2-1-5-1z",bearer:"m25-2l-23-9q1-7 1-15q0-8-1-17l17-10l19 14l-20 21q2 2 4 2q3 1 4 1q2 0 4-1q2 0 6 0q-3 4-6 7q-2 4-5 7zm-8-38q-3 0-3 8q0 5 2 9q0 0 0 1l8-9q1 0 1-1q0-1-1-3q-1-1-2-2q-3-3-5-3zm60 27l-11 11q-4-2-8-5q-3-3-7-5q6-5 6-10l0-21l-4 0l0-4q6-9 16-24l3 0q-1 5-2 9q-1 3-1 8l9 0l0 11l-9 0l0 21q0 3 0 4q1 0 8 5zm76 0l-11 11q-4-2-8-5q-3-3-7-5q6-5 6-10l0-21l-4 0l0-4q6-9 16-24l3 0q-1 5-2 9q-1 3-1 8l9 0l0 11l-9 0l0 21q0 3 0 4q1 0 8 5zm40 0q-9 10-11 12q-4-2-7-5q-4-3-8-6q4-3 5-5q1-2 1-5l0-29q0-3 0-8q0-4-2-7l16-9q-2 6-2 12q0 7 0 13l0 5l9-8q14 13 14 30q0 18-14 40l-7-3q11-12 11-27q0-17-13-28l0 20q0 3 0 4q1 0 8 4zm54 11l-23-9q1-7 1-15q0-8-2-17l17-10l19 14l-19 21q2 2 4 2q2 1 4 1q2 0 4-1q2 0 5 0q-2 4-5 7q-3 4-5 7zm-8-38q-3 0-3 8q0 5 1 9q0 0 1 1l7-9q1 0 1-1q0-1-1-3q0-1-1-2q-3-3-5-3zm71-23l0-2q10-4 21-10l3 2q-7 4-7 16l0 10l8-7q4 2 7 6q6 9 7 20q1 1 1 3q0 2-1 3l-17 21l-21-10q2-3 3-6q1-3 1-6l-1-34q0-4-4-6zm17 21l0 22q0 2 3 3q3 2 4 2q1 0 2 0q4-1 4-6q0-1-1-2q-1-8-4-13q-3-4-8-6zm61 40l-24-9q2-7 2-15q0-8-2-17l17-10l19 14l-20 21q2 2 5 2q2 1 4 1q2 0 4-1q2 0 5 0q-3 4-5 7q-3 4-5 7zm-8-38q-3 0-3 8q0 5 1 9q0 0 1 1l7-9q1 0 1-1q0-1-1-3q0-1-1-2q-3-3-5-3zm35 3l19-16l21 11q-4 3-4 7l0 16q0 2 2 4q2 2 3 3l-10 10l-7-7q-3 2-6 4q-2 2-5 4q-7-3-13-9q1-2 2-7l0-14q0 0 0-1q0-3-2-5zm16-4q-2 4-2 8l0 12q0 3 1 5q1 2 2 3q1 1 3 2l4-3l0-23zm58-5l6-6q10 7 13 14l-7 10q-2-4-4-7q-2-3-8-6l-1 3l-1 16q0 3 3 5q4 3 5 4l-8 11l-15-11q3-4 3-7l0-19q0-2-4-4l8-10zm57 44l-23-9q1-7 1-15q0-8-1-17l16-10l1 0l19 14l-20 21q2 2 4 2q3 1 4 1q2 0 4-1q2 0 5 0q-2 4-5 7q-2 4-5 7zm-8-38q-3 0-3 8q0 5 2 9q0 0 0 1l8-9q1 0 1-1q0-1-1-3q-1-1-2-2q-3-3-5-3zm52-6l7-6q10 7 13 14l-8 10q-1-4-3-7q-3-3-8-6l-1 3l-1 16q-1 3 3 5q3 3 5 4l-8 11l-15-11q3-4 3-7l0-19q-1-2-4-4l7-10zm89 58q-8 2-17 7l-3-2q2-1 4-6q3-5 3-9l0-10l-7-3q2-3 4-6q2-2 3-5l0-10q0-4-3-7q-3-2-4-3l10-11l10 9l7-9q3 2 7 6q9 9 10 18q0 1 0 2q0 4-2 6l-16 20l-7-2l0 1q0 1 0 2q0 0 1 12zm0-30q6 3 9 3q0 0 0 0q5-1 5-5q0-2-1-3q-1-6-4-10q-3-4-7-6q-1 1-1 2q-1 2-1 4zm39-19l19-16l22 11q-4 3-4 7l-1 16q0 2 2 4q2 2 4 3l-10 10l-8-7q-3 2-5 4q-3 2-5 4q-8-3-14-9q2-2 2-7l0-14q0 0 0-1q0-3-2-5zm17-4q-3 4-3 8l0 12q0 3 1 5q1 2 2 3q1 1 3 2l4-3l0-23zm39 30l9-8q-5-7-7-14q6-10 17-20q9 3 21 5l1 0l-9 9l8 20q-9 7-17 17q-9-5-23-9zm26-3q5 0 5-3q0-4-7-13l-12 12q8 4 14 4zm-8-15l10-10q-9-3-12-3q-3 0-3 1q0 1 0 1q0 3 5 11zm37 18l9-8q-5-7-7-14q6-10 18-20q9 3 21 5l1 0l-9 9l8 20q-10 7-17 17q-10-5-24-9zm26-3q5 0 5-3q0-4-7-13l-12 12q8 4 14 4zm-7-15l9-10q-8-3-11-3q-3 0-4 1q0 1 0 1q0 3 6 11z",mark:"m19-14q-1 0-1 0q0 1-1 1q0 0 0 0q-1 0-1-1q0-1 0-1q8-4 16-10q8-6 8-17q0-6-5-13q-4-7-13-7q-6 0-11 4q-5 4-5 9q0 6 3 10q3 4 10 5q6 0 9-2q0-1 1-1q1-1 1-1q1 0 1 1q0 0 0 1q-1 1-3 2q-4 2-8 2q-11 0-15-5q-4-6-3-15q0-8 8-15q7-6 16-5q8 0 13 3q5 3 7 8q1 1 1 0q1 0 1 0q1-5 5-8q4-3 10-3q5 0 10 3q4 4 6 12q1 5 4 5q1 0 1 1q0 1-1 1l-11 6q-1 0-1 0q1 1 1 1q6 1 10 6q5 5 5 13q0 11-15 19q-8 5-16 6q-7 1-14-1q-7-3-13-9q-5-7-10-5zm32-23l19-9q1 0 1-1q0 0-1 0q-3-2-5-9q-1-5-3-8q-2-3-6-2q-5 1-6 5q-1 5 0 10q1 9-5 17q-6 7-13 12q4 0 9 5q3 3 7 6q3 2 7 4q5 3 10 2q5 0 9-5q3-4 3-8q0-5-4-9q-3-5-8-7q-6-1-13-1q-1 0-2-1q0-1 1-1zm59-6q3-1 6-3q3-2 5-5q2-1 2 1q0 2 2 3q1 2 2 3q7 8 7 18q0 14-10 25q-11 11-19 17q-1 1-2 1q0-1 0-2q7-6 14-13q7-7 7-23q-1-6-2-12q-2-5-6-9q-2-2-7 1q0 0 0 1q0 9 0 16q0 6 0 13q0 4 3 3l3-2q0 0 1 0q1 1 0 1q-3 3-5 5q-2 3-4 5q0 1-1 0q-3-3-4-4q-1-1-6-3q-1 0-1-1q0 0 1 0q3-2 3-7q0-5 0-11q0-6 0-11q0-3-1-4q-1-1-2-2q-5-3-4-8q1-4 6-9q1-1 2 0q0 0 0 1q-2 2-2 4q0 2 3 3q4 2 6 3q1 2 1 4q1 1 1 1q0 0 1 0zm75 5l0 20q0 8 3 9q0 1 0 1q0 0 0 1q-4 3-7 8q0 1-1 1q0 0 0-1q-3-5-8-8q0-1 0-1q0 0 0-1q3-1 3-9l0-17q0-5-2-6q-2-1-3 1q-1 1-1 1q-1-1 0-2q1-2 3-5q1-2 2-4q1-2 2-1q7 3 9 9q0 0 0 0q1 0 1 0q3-2 5-4q3-3 4-4q1-2 2-1q7 3 9 8q0 1 0 1q1 0 1 0q3-2 5-5q3-2 4-4q0-1 1 0q3 3 6 5q2 2 7 3q0 0 0 0q0 1 0 1q-1 1-2 2q-1 1-1 4l0 21q0 5 1 6q3 1 4-1q0-1 1 0q1 0 0 1q-1 3-3 5q-1 2-2 4q-1 2-2 1q-5-2-7-5q-2-3-2-8l0-25q0-2-1-2l-4-4q-1 0-1 0q-3 3-4 3q-1 1-1 2l0 20q0 8 3 9q0 1 0 1q0 0 0 1q-4 3-7 8q0 1-1 1q0 0-1-1q-2-5-7-8q0-1 0-1q0 0 0-1q3-1 3-9l0-17q0-4-2-6q-2-3-4-1l-4 3l-1 0zm72-5q3-1 6-3q3-2 5-5q2-1 2 1q0 2 2 3q1 2 2 3q7 8 7 18q0 14-10 25q-11 11-19 17q-1 1-2 1q0-1 0-2q7-6 14-13q7-7 7-23q-1-6-2-12q-2-5-6-9q-2-2-7 1q0 0 0 1q0 9 0 16q0 6 0 13q0 4 3 3l3-2q0 0 1 0q1 1 0 1q-3 3-5 5q-2 3-4 5q0 1-1 0q-3-3-4-4q-1-1-6-3q-1 0-1-1q0 0 1 0q3-2 3-7q0-5 0-11q0-6 0-11q0-3-1-4q-1-1-2-2q-4-3-4-8q1-4 6-9q1-1 2 0q1 0 0 1q-2 2-2 4q0 2 3 3q4 2 6 3q1 2 2 4q0 1 0 1q0 0 1 0zm75 5l0 20q0 8 3 9q1 1 1 1q0 0-1 1q-4 3-7 8q0 1-1 1q0 0 0-1q-3-5-8-8q0-1 0-1q0 0 0-1q4-1 3-9l0-17q0-5-1-6q-3-1-4 1q0 1-1 1q-1-1 0-2q1-2 3-5q1-2 2-4q1-2 2-1q8 3 9 9q0 0 1 0q0 0 0 0q3-2 5-4q3-3 4-4q1-2 2-1q7 3 9 8q0 1 0 1q1 0 1 0q3-2 5-5q3-2 4-4q0-1 2 0q2 3 5 5q2 2 7 3q0 0 0 0q0 1 0 1q-1 1-2 2q-1 1-1 4l0 21q0 5 2 6q2 1 3-1q1-1 1 0q1 0 0 1q-1 3-3 5q-1 2-2 4q-1 2-2 1q-5-2-7-5q-2-3-2-8l0-25q0-2-1-2l-4-4q-1 0-1 0q-3 3-4 3q-1 1-1 2l0 20q0 8 3 9q0 1 0 1q0 0 0 1q-4 3-7 8q0 1-1 1q0 0-1-1q-2-5-7-8q0-1 0-1q0 0 0-1q4-1 3-9l0-17q0-4-2-6q-2-3-4-1l-4 3l-1 0zm78 31q-3 2-6 4q-3 3-5 4q-1 1-2 1q0 0 0-1q0-1-3-4q-8-7-8-19q0-10 10-18q2-2 5-4q2-2 4-6q1-1 2 0q8 8 15 10q3 0 1 2q-3 1-3 4l0 22q0 3 2 3q2 1 4-1q0-1 1 0q1 0 0 1q-2 3-3 5q-2 3-3 6q-1 1-2 0q0-1-1-1q-6-1-7-7q0-1-1-1q0 0 0 0zm0-29q-3 0-7-4q-2-3-3-1q-5 8-4 17q1 14 9 17q0 0 0 0q2 0 5-3q0 0 0 0q0-1 0-2l1-23q0 0-1-1zm39-1l0 24q0 2 0 2l4 2q1 1 3-2q1-1 2-1q0 1 0 2q-6 5-8 11q-1 1-2 0q-3-3-5-5q-3-2-7-3q-1 0-1 0q0-1 1-1q3-1 3-6l0-20q0-5-2-7q-2-1-4 1q0 1-1 1q0-1 0-2q2-2 3-4q1-3 3-5q0-2 2-1q7 4 8 9q1 1 1 1q0 0 1-1l7-8q1 0 1 0q0 0 1 0l5 10q0 0 0 1l-6 7q-1 0-1 0q0 0-1 0l-3-8q-1 0-1 0q0 0-1 0l-2 3q0 0 0 0zm19-5q0 0 1 0q3-1 4-3q1-2 1-6q0-5-2-8q-1-3-3-5q-1-1-1-1q1-1 2 0q1 1 2 3q2 1 2 3q1 1 1 1q1 0 1-1q3-5 8-8q5-3 11-3q1 1 1 1q0 1-1 1q-5 0-8 3q-3 3-3 11q0 0 1 1q0 0 1-1q3-6 9-8q1 0 1 1l0 8q0 1-1 1q-5-1-9 3q-1 1-1 2q0 1 1 1l9 0q1 0 1 1l0 3q0 1-1 1l-10 0q-1 0-1 1l0 28q0 1 1 2l3 2q2 0 4-3q0 0 1 0q1 1 0 1q-5 6-8 11q0 1-2 0q-2-3-4-5q-3-1-8-2q0 0 0-1q0 0 0-1q1 0 2-1q1-2 1-4l0-27q0-1-1-1l-4 0q-1 0-1-1zm32 34q4-2 6-6q1-1 2 0q2 4 6 6q1 0 1 1q0 4-3 10q-3 5-6 9q0 0-1 0q-1-1 0-1q3-5 2-9q0-5-7-8q-1-1 0-2z"};

/* ── 14. Cried at the Market Cross, the stamp on every decree: the crier's two bells over a solid band, the word cut out of it ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-marketcross')return f.apply(this,arguments);
  return SGK.keep('mcross',()=>{const {q1,P,C,G}=SGK,{ln}=MDK,k='#b02a1c',z=.27,X=88-492.4*z/2,Y=70.5,u=v=>q1(v/z);
    const sh='M12,6C14,12 8,16 4,14V46C10,46 10,66 4,66V98C8,96 14,100 12,106H72C74,100 102,100 104,106H164C162,100 168,96 172,98V66C166,66 166,46 172,46V14C168,16 162,12 164,6H104C102,12 74,12 72,6Z';
    const bell=(x,r)=>G(`translate(${x} 33) rotate(${r}) scale(.92)`,P('M-2.5,-12C-7,-10 -7,-3 -8,2C-8.6,5 -10,6.5 -11,8.5H11C10,6.5 8.6,5 8,2C7,-3 7,-10 2.5,-12ZM-1.7,-19H1.7V-11H-1.7Z',k)+C(0,11,2.4,k));
    return `<svg viewBox="-4 -4 184 120" aria-hidden="true"><g transform="rotate(-5 88 56)"><g fill="none" stroke="${k}" stroke-linejoin="round"><path d="${sh}" stroke-width="2.8"/><path d="${sh}" stroke-width="1.2" transform="translate(88 56) scale(.935 .9) translate(-88 -56)"/></g>${bell(30,-24)+bell(146,24)+ln('M14,24Q11,30 14,37M162,24Q165,30 162,37',k,1.3)}`
      +`<path transform="translate(${q1(X)} ${Y}) scale(${z})" fill="${k}" fill-rule="evenodd" d="M${u(15-X)},${u(48-Y)}H${u(161-X)}V${u(77-Y)}H${u(15-X)}ZM0,0${MD_SAYS.cross}"/><path transform="translate(${q1(88-394.4*.17/2)} 42.5) scale(.17)" fill="${k}" d="${MD_SAYS.cried}"/>`
      +`<g fill="${k}" text-anchor="middle" font-family="'IBM Plex Mono',monospace" font-weight="600"><text x="88" y="25.5" font-size="6.6" letter-spacing=".6">ENACTED BY DECREE</text><text x="88" y="91.5" font-size="6.4" letter-spacing="1.1">HEAR YE · HEAR YE</text></g></g></svg>`;});
})(czStampArt);

/* ── 15. Turnsole (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-turnsole')CZ.disp.acc='a-turnsole';}catch(e){}

/* ── 16. the passport's inscription: Let the bearer pass, its first letter in red with a scribe's pen-work round it ── */
const mdBearer=(red,blue,ink)=>{const {ln,ivy,P}=MDK;return ln('M58,14C40,4 16,10 12,34C8,58 20,80 48,80C60,80 66,76 70,72M20,30C14,16 34,2 52,8M14,58C6,72 18,88 40,86C120,82 260,86 420,83C450,82 470,78 474,70C477,63 466,60 464,68C462,78 486,84 508,72',blue,1.3)+ln('M8,24V72M3,30V66',blue,1.1)+ivy(508,72,-30,1,red,'none')+P(MD_SAYS.L,red,'transform="translate(12 70) scale(.76)"')+P(MD_SAYS.bearer,ink,'transform="translate(66 66) scale(.5)"');};
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-bearer')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],[red,blue,ink]=dark?['#ff9d84','#9db6ea','#f3e6cb']:['#c9341b','#2f4fa3','#23150e'];
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${red}" stroke-width="1.2"/><rect x="25" y="131" width="250" height="60" rx="1" fill="none" stroke="${blue}" stroke-width=".6"/><g transform="translate(30.4 139.4) scale(.46)">${mdBearer(red,blue,ink)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const mdInsMini=()=>`<span class="shop-ins-mini md"><svg viewBox="0 0 520 92" aria-hidden="true">${mdBearer('var(--md-red)','var(--md-blue)','currentColor')}</svg></span>`;

/* ── 18. the Illuminated Initial (CSS: the first letter of the motto, --md-initial behind it, --md-vine under the line). A
   motto in it stands without quotation marks, so that the letter painted is the motto's own ── */
hero=(f=>function(n){const h=f.apply(this,arguments);return typeof h==='string'&&h.includes('mf-initial')?h.replace(/(<p class="hero-motto mf-initial">)“([\s\S]*?)”(<\/p>)/,'$1$2$3'):h;})(hero);
/* wherever a motto frame is shown on its own, its pictures are asked for */
const mdAsk=h=>{if(typeof h==='string'&&(h.includes('mf-initial')||h.includes('lp-i-indenture')))mdArt();return h;};
czArt=(f=>function(){return mdAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return mdAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return mdAsk(f.apply(this,arguments));})(lpClass);

/* ── 19. Indenture, a letter paper: the word the two copies were cut apart through along its head, a bar with ivy leaves down
   its side and the drummer at its foot (all CSS, the pictures --md-head, --md-bar, --md-curl and --md-foot) ── */
{const v=LP_X['lp-i-indenture']={n:'Indenture',bg:'#f6ecd2',ink:'#23150e',bd:'#b59a63',acc:'#85190d',ff:"'Bodoni Moda',Georgia,serif",
    pat:'var(--md-head,none),var(--md-bar,none),radial-gradient(120% 90% at 50% 40%,#fbf3de,#f4e9cf 60%,#e3cf9f)',ps:'82% auto,9px auto,100% 100%',pr:'no-repeat,repeat-y,no-repeat',po:'50% -4px,3px 0,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-md';el.textContent=`.lp-i-indenture{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 20. the Equestrian Seal: honey-coloured wax on two plaited cords (--md-wax) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-md-rider'||!n)return f.apply(this,arguments);mdArt();return '<span class="dm-wax ls-md-rider" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-md-rider']='#CF9440';
/* ── 21. By my mark, the sign-off of someone who cannot write ── */
const MD_MARK=()=>{const {P,C,ln}=MDK,c='currentColor';return P(MD_SAYS.mark,c,'transform="translate(6 54) scale(.4)"')+P('M242,18C256,34 278,58 314,88C318,92 314,97 309,94C276,70 254,46 238,24C235,19 238,14 242,18ZM314,14C298,36 274,62 246,86C241,91 236,86 240,82C264,58 288,34 306,10C311,5 318,8 314,14Z',c)+[[276,24],[306,52],[276,80],[247,52]].map(([x,y])=>P(`M${x},${y-6}C${x+6},${y-3} ${x+5},${y+4} ${x},${y+6}C${x-6},${y+3} ${x-5},${y-4} ${x},${y-6}Z`,c)).join('')+C(328,78,2,c)+C(334,84,1.2,c)+ln('M10,76C60,68 130,84 214,72',c,1.5)+ln('M34,87C80,81 130,92 180,84',c,.9);};
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-md-mark')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc md-mark"><svg viewBox="0 0 340 104" width="160" height="49" role="img" aria-label="By my mark">${SGK.keep('mdmark',MD_MARK)}</svg>${who}</span>`;})(dmSignN);
/* ── 22. Snail Post: a stamp of the knight on his snail (--md-post), cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-snailpost')return f.apply(this,arguments);
  mdArt();return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-snailpost').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>'<span class="dm-pm-st"></span>');})(dmStampN);

/* ── 23 and 24. the Mail Coif (headwear 42) and the Oak-Leaf Crown (headwear 43) ── */
const MD_W=[42,43];
[['Mail coif','rp-coif'],['Oak-leaf crown','rp-oakcrown']].forEach(([nm,id],i)=>{const at=MD_W[i];if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===at)PT_ROW_BY.w[2].push(nm);PT_SHOP['w'+at]=id;PT_SHOP_BY[id]='w'+at;});
PT_HAT_S[42]=.96;PT_HAT_S[43]=.93;
/* the rings of the mail, row by row: where a run of them starts, and how many there are */
const MD_MAIL=[[42.5,23.7,3],[41.25,25.55,6],[37.5,27.4,8],[36.25,29.25,9],[35.0,31.1,9],[33.75,32.95,8],[35.0,34.8,7],[33.75,36.65,7],[32.5,38.5,8],[31.25,40.35,8],[32.5,42.2,7],[31.25,44.05,8],[32.5,45.9,7],[31.25,47.75,8],[30.0,49.6,8],[31.25,51.45,8],[30.0,53.3,9],[31.25,55.15,8],[30.0,57.0,9],[31.25,58.85,9],[30.0,60.7,10],[28.75,62.55,11],[27.5,64.4,13],[28.75,66.25,13],[27.5,68.1,13],[26.25,69.95,14],[22.5,71.8,16],[21.25,73.65,18],[20.0,75.5,19],[16.25,77.35,22],[15.0,79.2,23],[13.75,81.05,24],[15.0,82.9,1],[20.0,82.9,22],[21.25,84.75,19],[73.75,84.75,1],[22.5,86.6,2],[30.0,86.6,12],[62.5,86.6,2],[31.25,88.45,2],[41.25,88.45,3],[51.25,88.45,3],[63.75,88.45,1],[32.5,90.3,1],[42.5,90.3,2],[55.0,90.3,1],[43.75,92.15,1]];
const mdCoif=()=>SGK.keep('coif',()=>{
  const cf='M58.5,27.5C52,21.5 42,21.5 36.5,28C31.5,34 30,46 29.5,56C29,66 24,72 15,78.5C13,80.5 12.5,83.5 13,86.5L19.5,83.5L22.5,90.5L29,85.5L33.5,93L39.5,87L45,94.5L50,87.5L56.5,94L60.5,86.5L67.5,91.5L70,84L77,87C76.5,81 72,76.5 66.5,74C62.5,72 60.5,68.5 61.5,63C58,63.5 54.5,61.5 53,57C51.5,51 51.5,42 53.5,36.5C54.5,33.5 56.5,31 60,30.5Z';
  return ptL(cf,3,1)+ptK(cf)+ptL(MD_MAIL.map(([x,y,n])=>`M${x},${y}`+'q1.25,1.7 2.5,0'.repeat(n)).join(''),.62,.95)+`<path class="n" d="M59.5,29.5C55.5,30.5 53,33.5 52,37.5C50.5,43.5 50.5,51.5 52,57C53.5,61.5 57,64 61,63.5" fill="none" stroke-width="1.9" stroke-linecap="round"/>`+ptL('M60.3,31C56.8,31.6 54.6,34 53.7,37C52.2,43 52.2,51 53.5,56.5C54.9,60.6 58,62.6 61.3,62.3',.7,1);});
const mdOak=()=>SGK.keep('oakcrown',()=>{
  const {OAK,q,G}=MDK,leaf=(x,y,r,s)=>G(`translate(${x} ${y}) rotate(${r}) scale(${s})`,ptL(OAK,q(2.6/s),1)+ptK(OAK)+ptL('M.4,-1V-22M.4,-9L-4,-11M.4,-9L5,-11M.4,-16L-3.5,-19M.4,-16L4.6,-19',q(.55/s),1)),pap=d=>`<path class="F" d="${d}"/>`;
  const up='M31.5,35L31.8,23.5L37.5,28L41,19.8L46,26L50.8,18.6L54.3,25.2L60.8,20.3L62.8,31.6C53,29.5 41,30.8 31.5,35Z',band='M30.8,39.5L31.5,34C41,29.8 53,28.5 63.3,30.7L64.2,35.5C53.5,33.7 41,35 30.8,39.5Z';
  return leaf(36.5,24,-24,.4)+leaf(47.3,19.5,-7,.45)+leaf(58,21.5,13,.4)+ptL(up,2.2,1)+ptK(up)+ptL(band,2,1)+ptK(band)+[[36,35],[41.7,33.1],[47.6,32.2],[53.5,32],[59.2,32.7]].map(([x,y],i)=>pap(i%2?`M${x},${q(y-1.5)}L${q(x+1.6)},${y}L${x},${q(y+1.5)}L${q(x-1.6)},${y}Z`:ptC(x,y,1.15))).join('');});
ptBust=(f=>function(seed,look,old){
  const L=look||{},a=L.w===MD_W[0],b=L.w===MD_W[1];if(!a&&!b)return f.apply(this,arguments);
  /* the hair is put away under the mail */
  const o=f.call(this,seed,{...L,w:0,...(a?{h:0}:{})},old),add=a?mdCoif():mdOak();return {...o,lay:o.lay+add,list:[...o.list,add],s:Math.min(o.s||1,PT_HAT_S[L.w])};
})(ptBust);

/* ── 25. the Exchequer, a banknote engraving: the chequered cloth a treasury counted on, and the counters lying on it ── */
CU_PATS.exchequer='The Exchequer';CU_LOCK.pat.exchequer='cn-exchequer';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='exchequer')return f.apply(this,arguments);
  return SGK.keep('exchq',()=>{let d='',o='',z='';const w=10,h=8.5,c=(x,y,r)=>`M${x-r},${y}a${r},${r} 0 1 0 ${2*r},0a${r},${r} 0 1 0 ${-2*r},0`;
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*w,y=j*h,at=l=>l.some(([a,b])=>a===i&&b===j);if((i+j)%2)d+=`M${x},${y}h${w}v${h}h-${w}z`;if(at([[0,0],[1,1],[3,1],[2,2],[1,3],[2,0]]))o+=c(x+5,y+4.25,2.9)+c(x+5,y+4.25,1.6);if(at([[1,0],[3,2],[0,1],[2,3]]))z+=`M${x+5},${y+1.6}l2.5,2.65l-2.5,2.65l-2.5,-2.65z`;}
    return `<pattern id="\u0001" width="40" height="34" patternUnits="userSpaceOnUse"><path d="${d}" fill="\u0002" fill-opacity=".4"/><path d="${o}" fill="none" stroke="\u0002" stroke-width=".55" stroke-opacity=".8"/><path d="${z}" fill="none" stroke="\u0002" stroke-width=".6" stroke-opacity=".9"/></pattern>`;}).split('\u0001').join(id).split('\u0002').join(ink);
})(cuPattern);
/* ── 26 and 27. Champlevé Enamel, a coin's metal: gold cut away and filled, a blue field and a ring of cells round it, the
   lettering left standing in the gold. Siege Piece, a shape in any metal: a lozenge clipped from the governor's plate, its
   four corners struck by hand. A lozenge is narrower than a round coin, so what is on it is set a little smaller ── */
CU_METALS.champleve=['Champlevé Enamel','#DBA23A','#6E430E'];CU_LOCK.met.champleve='cm-champleve';
CU_SHAPES.siege='Siege piece';CU_LOCK.shape.siege='cs-siege';
const MD_SIEGE='M58.2,1.8C59.4,.9 61.2,.9 62.4,2.1C79.2,20.4 99.6,40.8 117.6,57.6C119.1,59.1 119.1,61.2 117.6,62.7C98.4,79.2 80.4,98.4 62.7,117.6C61.2,118.8 59.1,118.8 57.9,117.6C40.8,98.4 21,79.8 2.4,62.4C.9,60.9 1.2,58.8 2.4,57.6C21.6,40.2 39.6,21.6 58.2,1.8Z',MD_SZ=.82;
cuShapePath=(f=>function(sh){return sh==='siege'?MD_SIEGE:f.apply(this,arguments);})(cuShapePath);
const mdRoman=v=>{v=Math.max(0,Math.min(3999,v|0));let s='';for(const [n,t] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(v>=n){s+=t;v-=n;}return s;};
cuCoinBase=(f=>function(id,n,c,o){
  const B=f.apply(this,arguments),en=c.coin.met==='champleve',sg=c.coin.shape==='siege';if(!en&&!sg)return B;
  const {q,P,L,C,rg,ln,ivy}=MDK,dk=cuMix(B.outer,'#000000',.45);let {defs,disc,deep,dev,inner}=B;
  if(sg){/* the rims drawn in, and the marks in the corners */
    if(c.coin.met!=='bi')disc=disc.replace(/(<circle cx="60" cy="60" r=")([\d.]+)"/g,(m,a,r)=>`${a}${q(r*MD_SZ)}"`);disc=disc.replace('M60 11.6a48.4 48.4 0 1 1-.01 0','M60 20a40 40 0 1 1-.01 0');
    const ink=en?'#6E430E':cuMix(B.outer,'#000000',.62),t=(y,v)=>v?`<text x="60" y="${y}" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="700" font-size="${q(Math.min(7,20/(v.length*.72+.6)))}" fill="${ink}">${esc(v)}</text>`:'';
    if(!o.mini)disc+=L('M60,6L114,60L60,114L6,60Z','#fff',.8,'opacity=".5" stroke-linejoin="round"')+t(16.4,String(n&&n.name||'').normalize('NFD').replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase())+t(109,mdRoman(c.coin.den||1))+[14.6,105.4].map(x=>C(x,60,4.7,'none',`stroke="${ink}" stroke-width=".8"`)+ivy(x-3.4,60,0,.6,ink,'none')).join('');
  }
  if(en){
    const r0=sg?35.4:47,r1=sg?40.6:52.4,N=sg?16:24,sp=cuShapePath(c.coin.shape,c.coin.sides),cols=['#2f4fa3','#3aa39b','#2f4fa3','#c9341b'],pt=(r,t)=>`${q(60+r*Math.cos(t))},${q(60+r*Math.sin(t))}`;let g='';
    if(!B.hole||!sg)for(let i=0;i<N;i++){const a=(i+.09)/N*2*Math.PI,b=(i+.91)/N*2*Math.PI,m=(a+b)/2;g+=P(`M${pt(r0+1,a)}L${pt(r1,a)}A${r1},${r1} 0 0 1 ${pt(r1,b)}L${pt(r0+1,b)}A${r0+1},${r0+1} 0 0 0 ${pt(r0+1,a)}Z`,cols[i%4],'stroke="#6E430E" stroke-width=".5"')+C(60+(r0+r1+1)/2*Math.cos(m),60+(r0+r1+1)/2*Math.sin(m),sg?.85:1.05,i%4===3?'#fbe3a0':'#fff');}
    const hole=c.coin.shape==='holed'?'M60 49a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z':c.coin.shape==='sqhole'?'M50 50h20v20H50Z':'';
    g=`<g clip-path="url(#${id}mc)">${g}</g><path d="M60 ${60-r0}a${r0} ${r0} 0 1 1 0 ${2*r0}a${r0} ${r0} 0 1 1 0-${2*r0}Z${hole}" fill-rule="evenodd" fill="url(#${id}mf)" stroke="#6E430E" stroke-width=".9"/>`;
    if(!o.mini&&!B.hole)g+=(sg?[[27.6,60],[92.4,60]]:[[21.4,60],[98.6,60]]).map(([x,y])=>[0,72,144,216,288].map(a=>C(x+2.1*Math.sin(a*Math.PI/180),y-2.1*Math.cos(a*Math.PI/180),1.35,'#fff','stroke="#dba23a" stroke-width=".35"')).join('')+C(x,y,1.05,'#c9341b')).join('');
    defs+=rg(id+'mf',[[0,'#4a72cc'],[.7,'#2b4aa0'],[1,'#1b2f70']],.38,.32,.8)+`<clipPath id="${id}mc"><path d="${sp}" transform="translate(60 60) scale(.965) translate(-60 -60)"/></clipPath>`;
    disc=disc.replace(new RegExp(`<path d="[^"]*" fill="url\\(#${id}o\\)"[^>]*/>`),m=>m+g).replace(/<circle cx="60" cy="60"[^>]*>/g,m=>m.split(`stroke="${dk}"`).join('stroke="#f2cf7a"'));deep=dev='#f9e3a6';inner='#2b4aa0';
  }
  return {...B,defs,disc:sg?disc+'<!--siege-->':disc,deep,dev,inner};
})(cuCoinBase);
const mdSiegeIn=h=>typeof h==='string'&&h.includes('<!--siege-->')?h.replace('<!--siege-->',`<g transform="translate(60 60) scale(${MD_SZ}) translate(-60 -60)">`).replace(/<\/svg>\s*$/,'</g></svg>'):h;
cuCoinSVG0=(f=>function(){return mdSiegeIn(f.apply(this,arguments));})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(){return mdSiegeIn(f.apply(this,arguments));})(cuCoinBackSVG0);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^mappa\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='mappa';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopMdWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?script/.test(v);
  return [...new Set([a.s==='tracery'?'sh-tracery':'',a.c==='c-oakcat'||a.c2==='c-oakcat'?'c-oakcat':'',f.e==='e-drumcat'?'e-drumcat':'',f.p==='mantling'?'fp-mantling':'',N.pat==='exchequer'?'cn-exchequer':'',K.met==='champleve'?'cm-champleve':'',K.shape==='siege'?'cs-siege':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-scriptorium':'',n.anth&&n.anth.st==='macabre'?'an-macabre':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.medpack.includes(id)))];}
/* the browser check's window into the pack (test/medieval-pack.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.md={kit:MDK,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>mdPosterMini(n),render:(sh,big)=>pstRender('mappa',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'mdpv'+(++czSeq),false),page:(n,d)=>ppObsSVG(shopPv(n,{ins:'in-bearer'}),d||ppDesign(n)),note:n=>cuNoteSVG(n,shopCbCur(n,{pat:'exchequer'},{}),{cls:'md-note-n',label:'The Exchequer'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Medieval Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-indenture','ls-md-rider','lg-md-mark',lm===''?'':'lm-snailpost',x),
  piece:(id,n,big)=>shpPiece(id,n,'medpack',big),drawer:(n,t)=>shpPackView('medpack',n,t),worn:n=>shopMdWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.medpack.slice(),art:mdArt,url:pkUrl,wall:mdWall,loops:mdLoops,field:mdField,
  names:()=>({sh:CZ_SHIELDS.tracery,ch:CZ_CHB.oakcat,pat:PATTERNS.mantling&&PATTERNS.mantling[0],cu:CU_PATS.exchequer,met:CU_METALS.champleve&&CU_METALS.champleve[0],shape:CU_SHAPES.siege,emb:EMBLEMS['e-drumcat'],w42:PT_ROW_BY.w[2][42],w43:PT_ROW_BY.w[2][43],look:PST_LOOKS.mappa&&PST_LOOKS.mappa.n})};}catch(e){}

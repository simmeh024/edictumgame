/* ───────── the World map's land, drawn by the graphics chip (28 December 2026; docs/map-webgl.md; a lazy page) ─────────
   One canvas (.map-gl) under the World map's own. Everything the 2D map paints up to the national borders is worked out
   here for each pixel by one WebGL2 program: the sea with its depths, water lines and the land's shadow, the terrain and
   the peaks, the season (snow, ice, the year's colours), a map lens, the nations' colours, the relief, the coast and the
   borders. Rivers, signs, names and everything after them stay on the 2D canvas above, which is then see-through.
   The program looks the pixel's hex up in small tables, one texel a hex, so moving the map is one draw call whatever is
   in view, and new land is one table written again:
     ground  paint, coast edges, season colour       written once a region, reclaimed land or season step
     rim     the light and shade along height steps  once a region and reclaimed land
     cell    who holds the hex, border edges         whenever the land changes hands
     pal     the colours                             whenever one of them changes
     sea     the distance to land (sfField), rel     the soft relief (rlfField)
   The numbers of the look (depths, alphas, snow lines) are the 2D map's own, lent by the game, so a change there shows
   here too. What the 2D map draws by another rule than these must be changed in both: docs/map-webgl.md says what.
   The part that asks for this file, with the switch, is game/parts/js/2026-12-28-map-webgl.js. */
(window.EdictumLazy || (window.EdictumLazy = {})).mapgl = function (G) {
  'use strict';
  const { MAP, REG, RECL, HEX_W, HEX_R, MAP_PW, LAKE_A, PAINT_COL, RLF_H, RLF_RS, RLF_FC, RLF_VEC, SF_WL, SF_WA, SF_DL, SF_LW, SF_LWMAX, SF_SH, SF_RAMP,
    SEA_ICE, SEA_CAP, SEA_CAPK, SEA_CAPF, paintOf, sfField, sfPal, rlfField, rlfDark, seaState, seaPal, mtpCells, mapTerrCol, lensEdge, lensOn, lensFill,
    lensColors, axMapFlat, axMapB, mfxDpr, mapMoving, redraw } = G;

  const f = v => { const s = String(+(+v).toFixed(6)); return /[.e]/.test(s) ? s : s + '.'; }, list = a => a.map(f).join(','), arr = a => `float[${a.length}](${list(a)})`;
  /* a hex this many device pixels wide or less is drawn at twice the size and shrunk, or the far view would sparkle; so is
     a map at rest on an ordinary screen (less than DENSE pixels to the CSS pixel), for smooth edges between the hexes. In a drag 1.4 times will do, half the pixels */
  const SOFT = 14, SOFT_MAX = 12e6, SOFT_MOVE = 1.4, DENSE = 1.5;
  /* season codes in the ground table: 1 + the land's key (up to 545), then two of ice and three of a peak's snow */
  const S_ICE = 545, S_CAP = 547, PAL_W = 1024;

  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp sampler2D;
uniform usampler2D uGround, uRim, uCell; uniform sampler2D uPal, uSea, uRel;
uniform vec2 uGrid, uRes, uHalf, uC, uRelSz; uniform vec4 uSf, uRlA, uLine, uWl; uniform float uPx, uPW, uMapH, uTA, uFlat, uBev, uDark, uHasSea, uHasRel, uMute, uMuteAll, uShA, uDl;
uniform vec3 uBand[4], uDeep, uShC, uCoast, uLand;
out vec4 o;
const float R=${f(HEX_R)}, W=${f(HEX_W)}, H=${f(HEX_W / 2)};
const vec2 N[6]=vec2[6](vec2(1.,0.),vec2(.5,.8660254),vec2(-.5,.8660254),vec2(-1.,0.),vec2(-.5,-.8660254),vec2(.5,-.8660254));
const float FC[6]=${arr(RLF_FC)}, CAPF[6]=${arr(SEA_CAPF)}, CAPK[4]=${arr(SEA_CAPK)};
/* how much of the pixel a line of half width h covers, its middle d away (map units) */
float cov(float d,float h){ return clamp((min(d+h,.5*uPx)-max(d-h,-.5*uPx))/uPx,0.,1.); }
vec4 cov4(vec4 d,float h){ return clamp((min(d+h,vec4(.5*uPx))-max(d-h,vec4(-.5*uPx)))/uPx,0.,1.); }
vec4 pal(int x,int y){ return texelFetch(uPal,ivec2(x,y),0); }
float cross2(vec2 a,vec2 b){ return a.x*b.y-a.y*b.x; }
float dist(vec2 m){ return textureLod(uSea,(m/uSf.xy+.5)/uSf.zw,0.).r; }
vec2 corner(int k){ float a=(float(k)*60.-30.)*.01745329; return vec2(cos(a),sin(a)); }
float hash(uint a,uint b,uint s){ uint h=a*374761393u+b*668265263u+s; h=(h^(h>>13u))*1274126177u; return float(h^(h>>16u))/4294967296.; }
void main(){
  vec2 m=uC+(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-uHalf)*uPx; m.x=mod(m.x,uPW);
  /* how far out at sea, and how fast that changes: the lines between the depths are as thin where it is nearly level */
  float D=dist(m), steep=max(length(vec2(dFdx(D),dFdy(D)))/uPx,.08);
  /* the hex under the pixel */
  float fr=(m.y-R)/(1.5*R), fq=(m.x-H)/W-fr*.5, fs=-fq-fr, q=round(fq), r=round(fr), s=round(fs);
  float dq=abs(q-fq), dr=abs(r-fr), ds=abs(s-fs); if(dq>dr&&dq>ds)q=-r-s; else if(dr>ds)r=-q-s;
  int ri=int(r), odd=ri&1, ci=int(q)+(ri-odd)/2, CC=int(uGrid.x), RR=int(uGrid.y);
  if(ri<0||ri>=RR){ o=vec4(uDeep,1.); return; }
  ivec2 at=ivec2(((ci%CC)+CC)%CC,ri); vec2 d=m-vec2(W*(float(ci)+.5*float(odd))+H,1.5*R*r+R);
  uvec4 gr=texelFetch(uGround,at,0), ce=texelFetch(uCell,at,0);
  int paint=int(gr.r), sea=int(gr.b)+int(gr.a)*256, own=int(ce.r)+int(ce.g)*256; bool land=paint>1; vec3 col;
  /* its nearest edge, and the coast and border edges the pixel lies on */
  float ed=1e3, coast=0., bord=0.; int ek=0, bk=0;
  for(int k=0;k<6;k++){ float e=H-dot(d,N[k]); if(e<ed){ ed=e; ek=k; }
    if(((gr.g>>uint(k))&1u)!=0u)coast=max(coast,cov(e,uLine.x));
    if(((ce.b>>uint(k))&1u)!=0u){ float c=cov(e,uLine.y); if(c>bord){ bord=c; bk=k; } } }
  vec2 e=d+vec2(0.,3.2); /* from the summit of a peak */
  int fk=0; if(paint==4){ float a=degrees(atan(e.y,e.x)); if(a<-10.9)a+=360.; fk=a<43.9?0:a<90.?1:a<136.1?2:a<190.9?3:a<270.?4:5; }
  if(!land){
    if(uHasSea>.5){
      if(paint==1)col=pal(1,0).rgb;
      else { col=mix(uBand[0],uBand[1],smoothstep(${f(SF_DL[0] - SF_RAMP)},${f(SF_DL[0] + SF_RAMP)},D)); col=mix(col,uBand[2],smoothstep(${f(SF_DL[1] - SF_RAMP)},${f(SF_DL[1] + SF_RAMP)},D)); col=mix(col,uBand[3],smoothstep(${f(SF_DL[2] - SF_RAMP)},${f(SF_DL[2] + SF_RAMP)},D)); }
      col=mix(col,uShC,(1.-smoothstep(${f(SF_SH[2])},${f(SF_SH[3])},dist(m-vec2(${f(SF_SH[0])},${f(SF_SH[1])}))))*uShA);
      vec4 dl=cov4(abs(vec4(D)-vec4(${list(SF_DL)},1e5))/steep,uLine.w), wl=cov4(abs(vec4(D)-vec4(${list(SF_WL)}))/steep,uLine.z)*uWl;
      col=mix(col,uCoast,min(1.,max(max(dl.x,max(dl.y,dl.z))*uDl,max(max(wl.x,wl.y),max(wl.z,wl.w)))));
    } else col=paint==1?pal(1,0).rgb:uDeep;
  } else {
    col=pal(paint,0).rgb;
    if(paint==4&&uFlat<.5&&ed>.35){ float b=FC[fk]; col=b>0.?mix(col,uDark>.5?vec3(.925,.949,.91):vec3(1.,1.,.98),b*(uDark>.5?.07:.46)):mix(col,uDark>.5?vec3(0.):vec3(.18,.149,.157),-b*(uDark>.5?.32:.2)); }
  }
  /* the season: a wash over the hex, or a snow cap round the summit, with a ragged edge */
  if(sea>0){ vec4 c=pal(sea,1); float a=c.a;
    if(sea>${S_CAP}){ float k=CAPK[sea-${S_CAP}]*(.86+.28*hash(uint(at.y*CC+at.x),3u,9u)); int k2=(fk+1)%6; vec2 sm=vec2(0.,3.2), c1=corner(fk)*R*.96+sm, c2=corner(k2)*R*.96+sm, mid=(c1+c2)*.5;
      vec2 A=c1*k*CAPF[fk], B=c2*k*CAPF[k2], M=mid*k*(CAPF[fk]+CAPF[k2])*.36; vec2 u=cross2(mid,e)<0.?A:M, v=cross2(mid,e)<0.?M:B, uv=v-u;
      a*=clamp(cross2(uv,e-u)/length(uv)/uPx+.5,0.,1.); }
    col=mix(col,c.rgb,a); }
  int ny=2+(own-1)/${PAL_W}*3, nx=(own-1)%${PAL_W};
  if(uMute>0.&&land&&(own==0||uMuteAll>.5))col=mix(col,uLand,uMute);
  if(own>0){ float wet=land?1.:${f(LAKE_A)}; vec4 l=pal(nx,ny+2); col=mix(col,l.rgb,l.a*wet); col=mix(col,pal(nx,ny).rgb,uTA*wet); }
  /* the relief: close up as crisp light and shade along each step in height, further out as the soft picture */
  if(uFlat<.5){
    if(uBev>.5){ uint rm=(texelFetch(uRim,at,0).r>>uint(ek*5))&31u; int t=int(rm&15u); vec3 hi=uDark>.5?vec3(.886,.941,.894):vec3(1.,.992,.941), lo=uDark>.5?vec3(0.,.012,.024):vec3(.102,.149,.204);
      if(rm>15u)col=mix(col,uDark>.5?vec3(.51,.769,.769):vec3(1.),max(0.,.227-.0455*ed)*(uDark>.5?.32:1.));
      if(t>0){ int k=(t-1)%4; float edge=clamp((1.6-ed)/uPx+.5,0.,1.); vec4 HA=uDark>.5?vec4(.05,.08,.11,.14):vec4(.18,.3,.42,.55), LA=uDark>.5?vec4(.12,.19,.26,.34):vec4(.06,.1,.14,.18), DA=uDark>.5?vec4(.16,.25,.34,.45):vec4(.06,.1,.14,.19);
        if(t<5)col=mix(col,hi,HA[k]*edge); else if(t<9)col=mix(col,lo,LA[k]*edge); else col=mix(col,lo,DA[k]*clamp(1.115-.2344*ed,0.,1.)); }
    } else if(uHasRel>.5){ float v=textureLod(uRel,m/uRelSz,0.).r*.5; col=v>0.?mix(col,uDark>.5?vec3(.886,.941,.894):vec3(1.,.992,.941),min(uRlA.z,v*uRlA.x)):mix(col,uDark>.5?vec3(0.,.012,.024):vec3(.102,.149,.204),min(uRlA.w,-v*uRlA.y)); }
  }
  col=mix(col,uCoast,coast);
  /* a border has the colour of whichever of the two nations is painted last */
  if(bord>0.){ int dx=bk==0?1:bk==3?-1:bk==1||bk==5?odd:odd-1, dy=bk==0||bk==3?0:bk<3?1:-1, y2=at.y+dy, w=own; if(y2>=0&&y2<RR){ uvec4 n=texelFetch(uCell,ivec2((at.x+dx+CC)%CC,y2),0); w=max(own,int(n.r)+int(n.g)*256); }
    vec4 b=pal((w-1)%${PAL_W},3+(w-1)/${PAL_W}*3); col=mix(col,b.rgb,b.a*bord); }
  o=vec4(col,1.);
}`;

  /* any colour the stylesheet or a nation may have, as four bytes */
  const seen = new Map(); let one = null;
  function rgba(s) {
    s = String(s || '').trim(); let c = seen.get(s); if (c) return c;
    const m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) { const v = parseInt(m[1], 16); c = [v >> 16, (v >> 8) & 255, v & 255, 255]; }
    else {
      const n = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/i.exec(s);
      if (n) c = [+n[1], +n[2], +n[3], Math.round((n[4] == null ? 1 : +n[4]) * 255)];
      else { if (!one) one = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); one.clearRect(0, 0, 1, 1); one.fillStyle = '#000'; one.fillStyle = s; one.fillRect(0, 0, 1, 1); c = [...one.getImageData(0, 0, 1, 1).data]; }
    }
    if (seen.size > 4000) seen.clear(); seen.set(s, c); return c;
  }
  const n3 = c => [c[0] / 255, c[1] / 255, c[2] / 255];

  /* ── the canvas, the context and the program ── */
  let c = null, gl = null, prog = null, u = null, ok = false, why = '', lost = 0, wait = 0, up = {}, soft = null, maxTex = 0, draws = 0, cells = null;
  function start(any) {
    if (c || why) return;
    c = document.createElement('canvas'); c.className = 'map-gl'; c.setAttribute('aria-hidden', 'true'); c.width = c.height = 1;
    /* no graphics chip (a browser that works WebGL out on the processor): the 2D map is the faster one */
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !any });
    if (!gl) { why = 'none'; c = null; return; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost++; ok = false; clearTimeout(wait); if (lost > 3) why = 'lost'; hide(); redraw(); });
    c.addEventListener('webglcontextrestored', () => { if (!why) build(); });
    build();
  }
  function build() {
    up = {}; soft = null; prog = null; ok = false; maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    /* the browser may compile beside the page: asked again until it is done, and the map stays as it was meanwhile */
    const par = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
    const look = () => {
      if (gl.isContextLost()) return;
      if (par && !gl.getProgramParameter(P, par.COMPLETION_STATUS_KHR)) { wait = setTimeout(look, 40); return; }
      if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { why = 'program: ' + (gl.getAttachedShaders(P).map(x => gl.getShaderInfoLog(x)).join(' ') || gl.getProgramInfoLog(P)); redraw(); return; }
      prog = P; u = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(P, n); }
      gl.useProgram(P); ['uGround', 'uRim', 'uCell', 'uPal', 'uSea', 'uRel'].forEach((n, k) => gl.uniform1i(u[n], k));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (let k = 0; k < 6; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); const l = k > 3 ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, k === 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); ok = true; redraw();
    };
    wait = setTimeout(look, 0);
  }

  /* ── the tables ── */
  /* the light along a hex's edges: for edge k, 5 bits: 1-4 lit, 5-8 shaded (this hex the higher), 9-12 in the shadow of a
     higher one, each in four strengths; 16 more on water beside land, for its glow (rlfVec) */
  const step = v => (v < 0.07 ? 0 : v < 0.16 ? 1 : v < 0.3 ? 2 : v < 0.5 ? 3 : 4);
  function grounds(st) {
    const N = MAP.N, nb = MAP.nbr, T = MAP.T, base = [REG.id, N, RECL.sig].join('|');
    if (up.base !== base) {
      const P = new Uint8Array(N), coast = new Uint8Array(N), rim = new Uint32Array(N); for (let i = 0; i < N; i++) P[i] = paintOf(i);
      for (let i = 0; i < N; i++) {
        if (P[i] < 2) continue; const h = RLF_H[P[i]];
        for (let k = 0; k < 6; k++) {
          const j = nb[i * 6 + k], e = (k + 3) % 6; if (j < 0 || T[j] < 2) { coast[i] |= 1 << k; if (j >= 0) coast[j] |= 1 << e; }
          const df = h - (j < 0 ? 0 : RLF_H[P[j]] || 0); if (df <= 0.02) continue; if (j >= 0 && T[j] < 2) rim[j] = (rim[j] | (16 << (e * 5))) >>> 0;
          const lf = RLF_FC[k], q = step(df * Math.abs(lf)); if (!q) continue;
          rim[i] = (rim[i] | ((lf > 0 ? q : 4 + q) << (k * 5))) >>> 0; if (lf <= 0 && j >= 0) rim[j] = (rim[j] | ((8 + q) << (e * 5))) >>> 0;
        }
      }
      up.P = P; up.coast = coast; up.base = base; up.st = null; put(1, gl.R32UI, MAP.COLS, MAP.ROWS, gl.RED_INTEGER, gl.UNSIGNED_INT, rim);
    }
    if (up.st !== st) {
      const a = new Uint8Array(N * 4), P = up.P, co = up.coast;
      for (let i = 0, j = 0; i < N; i++, j += 4) { const p = P[i]; a[j] = p; a[j + 1] = co[i]; const c = p < 2 ? (st.ice[i] ? S_ICE + st.ice[i] : 0) : p === 4 ? (st.snow[i] ? S_CAP + st.snow[i] : 0) : st.key[i] + 1; a[j + 2] = c & 255; a[j + 3] = c >> 8; }
      up.st = st; put(0, gl.RGBA8UI, MAP.COLS, MAP.ROWS, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a);
    }
  }
  function put(k, inside, w, h, format, type, data) { gl.activeTexture(gl.TEXTURE0 + k); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data); }
  /* who holds what. A nation's number here is its place in the order the 2D map paints them (by their first hex on the
     map), so the higher of two neighbours has their border */
  function holders(T) {
    if (up.T === T) return; const N = MAP.N, O = T.owner, nb = MAP.nbr, C = mtpCells(T), order = [];
    for (let o = 0; o < C.length; o++) if (C[o].length) order.push(o); order.sort((a, b) => C[a][0] - C[b][0]);
    const a = cells && cells.length === N * 4 ? cells.fill(0) : (cells = new Uint8Array(N * 4));
    order.forEach((o, n) => { for (const i of C[o]) { const j = i * 4; a[j] = (n + 1) & 255; a[j + 1] = (n + 1) >> 8;
      for (let k = 0; k < 6; k++) { const q = nb[i * 6 + k]; if (q < 0) a[j + 2] |= 1 << k; else if (O[q] !== o) { a[j + 2] |= 1 << k; a[q * 4 + 2] |= 1 << ((k + 3) % 6); } } } });
    up.T = T; up.order = order; put(2, gl.RGBA8UI, MAP.COLS, MAP.ROWS, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a);
  }
  function colours(T, col, st, dk) {
    const lens = lensOn('main'); if (lens) lensColors(col);
    const fill = [], edge = [], tint = []; for (const o of up.order) { fill.push(mapTerrCol(T, o, 'main')); edge.push(lensEdge(T, o, 'main')); tint.push(lens ? lensFill(T, o, 'main') || '' : ''); }
    const paint = PAINT_COL.map(n => (n ? col[n] : col.sea)), key = [paint.join(), st.step, dk, fill.join(), edge.join(), tint.join()].join('|'); if (up.pal === key) return;
    const h = 2 + 3 * Math.max(1, Math.ceil(fill.length / PAL_W)), a = new Uint8Array(PAL_W * h * 4), set = (x, y, s, k) => { const v = rgba(s), j = (y * PAL_W + x) * 4; a[j] = v[0]; a[j + 1] = v[1]; a[j + 2] = v[2]; a[j + 3] = Math.round(v[3] * (k == null ? 1 : k)); };
    paint.forEach((s, x) => set(x, 0, s)); const th = dk ? 'd' : 'l';
    seaPal(st, dk).forEach((s, x) => { if (s) set(x + 1, 1, s); }); for (const b of [1, 2]) set(S_ICE + b, 1, SEA_ICE[th][b]); for (const b of [1, 2, 3]) set(S_CAP + b, 1, SEA_CAP[th][b]);
    fill.forEach((s, n) => { const x = n % PAL_W, y = 2 + 3 * Math.floor(n / PAL_W); set(x, y, s); set(x, y + 1, edge[n]); if (tint[n]) set(x, y + 2, tint[n], 0.78); });
    up.pal = key; put(3, gl.RGBA8, PAL_W, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
  }
  function fields() {
    const F = sfField(), L = rlfField();
    if (F && up.sea !== F) { put(4, gl.R16F, F.nx, F.ny, gl.RED, gl.FLOAT, F.D); up.sea = F; }
    /* the relief's light, doubled into a signed byte: its alphas are full well before a half */
    if (L && up.rel !== L) { const V = L.V, a = new Int8Array(V.length); for (let i = 0; i < a.length; i++) { const v = V[i] * 254; a[i] = v > 127 ? 127 : v < -127 ? -127 : v; } put(5, gl.R8_SNORM, L.W, L.H, gl.RED, gl.BYTE, a); up.rel = L; }
  }

  /* ── a frame: the land of this view; false when it could not be drawn (the 2D map then draws it) ── */
  function draw(cv, T, view, s, col, ta, moving) {
    if (!ok || gl.isContextLost()) return false;
    if (Math.max(MAP.COLS, MAP.ROWS, Math.ceil(MAP.W * RLF_RS)) > maxTex) { why = 'size'; return false; }
    const wrap = cv.parentElement, dpr = mfxDpr(cv), w = cv.clientWidth, h = cv.clientHeight, PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (!wrap || !PW || !PH) return false;
    if (c.parentElement !== wrap) wrap.prepend(c); if (c.width !== PW || c.height !== PH) { c.width = PW; c.height = PH; }
    const dk = rlfDark(col), st = seaState(), q = s * dpr; /* a frame of a drag: the same land, so its tables are not looked at again */
    if (!(moving && up.T === T && up.st === st && up.pal)) { grounds(st); holders(T); colours(T, col, st, dk); fields(); }
    const F = up.sea, P = sfPal(col), flat = axMapFlat();
    let k = q * HEX_W < SOFT || (dpr < DENSE && !mapMoving(cv)) ? Math.min(moving ? SOFT_MOVE : 2, Math.sqrt(SOFT_MAX / (PW * PH))) : 1; if (k < 1.3) k = 1; const TW = Math.round(PW * k), TH = Math.round(PH * k);
    if (k > 1) {
      if (!soft) { soft = { fb: gl.createFramebuffer(), rb: gl.createRenderbuffer(), w: 0, h: 0 }; gl.bindFramebuffer(gl.FRAMEBUFFER, soft.fb); gl.bindRenderbuffer(gl.RENDERBUFFER, soft.rb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, soft.rb); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, soft.fb); if (soft.w !== TW || soft.h !== TH) { gl.bindRenderbuffer(gl.RENDERBUFFER, soft.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, TW, TH); soft.w = TW; soft.h = TH; }
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const f1 = (n, v) => gl.uniform1f(u[n], v), f2 = (n, a, b) => gl.uniform2f(u[n], a, b), f3 = (n, a) => gl.uniform3f(u[n], a[0], a[1], a[2]);
    gl.viewport(0, 0, TW, TH); f2('uGrid', MAP.COLS, MAP.ROWS); f2('uRes', TW, TH); f2('uHalf', w * dpr / 2 * TW / PW, h * dpr / 2 * TH / PH); f2('uC', view.cx, view.cy);
    f1('uPx', 1 / (q * TW / PW)); f1('uPW', MAP_PW); f1('uTA', ta); f1('uFlat', flat ? 1 : 0); f1('uBev', s * HEX_W >= RLF_VEC ? 1 : 0); f1('uDark', dk ? 1 : 0);
    /* half the width of the coast, the borders, the water lines and the lines between the depths, in map units */
    gl.uniform4f(u.uLine, Math.min(1.6, 1 / s) / 2, 1.4 * axMapB() / s / 2, Math.min(SF_LW[0], SF_LWMAX[0] / s) / 2, Math.min(SF_LW[1], SF_LWMAX[1] / s) / 2);
    f1('uHasSea', F ? 1 : 0); f3('uDeep', F ? n3(P.bands[3]) : n3(rgba(col.sea))); f3('uCoast', n3(rgba(col.coast))); f3('uLand', n3(rgba(col.land)));
    if (F) { gl.uniform4f(u.uSf, F.gx, F.gy, F.nx, F.ny); gl.uniform3fv(u.uBand, P.bands.flatMap(n3)); f3('uShC', n3(P.sh)); f1('uShA', P.shA); gl.uniform4fv(u.uWl, SF_WA.map(a => Math.min(0.9, a * (dk ? 1.25 : 1)))); f1('uDl', dk ? 0.5 : 0.42); }
    f1('uHasRel', up.rel ? 1 : 0); if (up.rel) { f2('uRelSz', up.rel.W / RLF_RS, up.rel.H / RLF_RS); gl.uniform4f(u.uRlA, dk ? 0.42 : 1.05, dk ? 1.3 : 0.95, dk ? 0.17 : 0.42, dk ? 0.6 : 0.42); }
    f1('uMute', lensOn('main') ? 0.55 : 0); f1('uMuteAll', s <= 0.9 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (k > 1) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, TW, TH, 0, 0, PW, PH, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    draws++; return true;
  }
  /* taken off the page: the pictures the size of the screen are let go, the tables stay for the next visit */
  function hide() {
    if (!c) return; if (c.parentElement) c.remove(); if (c.width > 1) c.width = c.height = 1;
    if (soft && gl && !gl.isContextLost()) { gl.deleteRenderbuffer(soft.rb); gl.deleteFramebuffer(soft.fb); } soft = null;
  }
  return { start, ready: () => ok, why: () => why, draw, hide, info: () => ({ ok, why, lost, draws, canvas: c, gl, up }), FS };
};

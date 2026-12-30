/* ───────── the ground of the Moon and Mars, drawn by the graphics chip (30 December 2026; docs/map-webgl.md; a lazy page) ─────────
   One canvas (.map-gl) under the map's own (.sp-cv), as the World map has (mapgl.js). Drawn here: the tiles in their
   colours, the engraving on them, rilles and riverbeds, volcanoes, the rims of the craters, the mountain and ice marks, the
   tiles' outlines, and who holds what with the borders. The stars, the lunar night, buildings, landmarks, names and the
   selection stay on the 2D canvas above, which is then see-through.
   The 2D map paints every tile in view as a shape, tens of thousands in full screen, so further out it shows ready-made
   pictures of the ground instead, a little blurred. Here the tile under a pixel is looked up in tables, one texel a tile:
     G  the colours: the 2D map's own overview (spOv), two texels a tile; far out it is simply shown smaller
     T  the kind of ground, which decides the engraving and the marks
     O  the holder's colour, and which edges are borders; W the same for the far view (spOw)
   The ground is worked out in chunks of 32 by 32 tiles, a few at a time and those in view first (spIdleStep, part 0290),
   and until a chunk is in its tiles have the colours of the rough preview.
   Every number of the look is the one spPaintCells and its helpers (part 0290) use: one changed there must be changed here.
   The part that asks for this file is game/parts/js/2026-12-28-map-webgl.js (spGl). */
(window.EdictumLazy || (window.EdictumLazy = {})).moongl = function (G) {
  'use strict';
  const { HEX_W, HEX_R, SP_CH, spOv, spOw, spNb, spCratersIn, spMoonBasins, spMarsGeo, spFX, spFY, mglSoft, mglProbe, redraw } = G;
  const f = v => { const s = String(+(+v).toFixed(6)); return /[.e]/.test(s) ? s : s + '.'; };
  /* the tile's size in pixels between which the far view gives way to the tiles themselves */
  const FAR = [2.2, 4.5];

  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp sampler2D;
uniform usampler2D uT, uO; uniform sampler2D uG, uW; uniform ivec2 uGrid; uniform vec2 uRes, uHalf, uC; uniform vec4 uA; uniform float uPx, uS, uLod, uMoon, uDark; uniform vec3 uSpace; uniform uint uSeed;
out vec4 o;
const float R=${f(HEX_R)}, W=${f(HEX_W)}, H=${f(HEX_W / 2)}, PI=3.14159265;
const vec2 N[6]=vec2[6](vec2(1.,0.),vec2(.5,.8660254),vec2(-.5,.8660254),vec2(-1.,0.),vec2(-.5,-.8660254),vec2(.5,-.8660254));
/* how much of the pixel a line of half width h covers, its middle d away (map units) */
float cov(float d,float h){ return clamp((min(d+h,.5*uPx)-max(d-h,-.5*uPx))/uPx,0.,1.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 u=b-a; return length(p-a-u*clamp(dot(p-a,u)/dot(u,u),0.,1.)); }
bool on(ivec2 a){ return a.x>=0&&a.y>=0&&a.x<uGrid.x&&a.y<uGrid.y; }
ivec2 next(ivec2 a,int k){ int d=a.y&1; return a+ivec2(k==0?1:k==3?-1:k==1||k==5?d:d-1,k==0||k==3?0:k<3?1:-1); }
vec2 map(){ return uC+(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-uHalf)*uPx; }
/* the tile under the pixel, and the pixel's place on it */
ivec2 tile(vec2 m,out vec2 d){
  float fr=(m.y-R)/(1.5*R), fq=(m.x-H)/W-fr*.5, fs=-fq-fr, q=round(fq), r=round(fr), s=round(fs);
  float dq=abs(q-fq), dr=abs(r-fr), ds=abs(s-fs); if(dq>dr&&dq>ds)q=-r-s; else if(dr>ds)r=-q-s;
  int ri=int(r), odd=ri&1, ci=int(q)+(ri-odd)/2; d=m-vec2(W*(float(ci)+.5*float(odd))+H,1.5*R*r+R); return ivec2(ci,ri); }
/* the far view's place in its pictures: two texels a tile across, one down */
vec2 far(vec2 m){ return vec2(m.x/H,(m.y-.25*R)/(1.5*R))/vec2(float(2*uGrid.x+1),float(uGrid.y)); }
bool inside(vec2 u){ return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.; }
`;
  /* the ground */
  const FS = HEAD + `
float sph(uint x,uint y,uint s){ uint h=(x*0x27d4eb2du)^((y+0x3c6ef372u)*0x165667b1u)^(s*0x9e3779b1u); h=(h^(h>>15u))*0x85ebca6bu; h=(h^(h>>13u))*0xc2b2ae35u; return float(h^(h>>16u))/4294967296.; }
vec3 ground(ivec2 a){ if(!on(a))return uSpace; return mix(uSpace,texelFetch(uG,ivec2(2*a.x+(a.y&1),a.y),0).rgb,uA.x); }
void main(){
  vec2 m=map(), u=far(m); vec3 col=uSpace; if(uA.z<1.&&inside(u)){ vec4 t=textureLod(uG,u,uLod); col=mix(uSpace,uSpace*(1.-t.a)+t.rgb,uA.x); }
  if(uA.z>0.){
    vec2 d; ivec2 at=tile(m,d); float ed=1e3; int ek=0; for(int k=0;k<6;k++){ float e=H-dot(d,N[k]); if(e<ed){ ed=e; ek=k; } }
    vec3 c=ground(at); float w=clamp(.5-ed/uPx,0.,.5); if(w>0.)c=mix(c,ground(next(at,ek)),w);
    float near=clamp(uS*W-11.,0.,1.);
    if(near>0.&&on(at)){ int t=int(texelFetch(uT,at,0).r)-1; uint id=uint(at.y*uGrid.x+at.x); vec3 ink=uDark>.5?vec3(.882,.922,.906):vec3(.071,.161,.165); bool moon=uMoon>.5;
      if(moon?(t==1||t==5):(t==1||t==2)){ float a=0.; for(uint k=0u;k<4u;k++)a=max(a,clamp((.75-length(d-vec2((sph(id,k,11u)-.5)*13.,(sph(id,k,12u)-.5)*12.)))/uPx+.5,0.,1.)); c=mix(c,ink,a*near*(uDark>.5?.16:.2)); }
      else if(t==0||(moon?t==7:t==10)){ float a=0.; for(uint k=0u;k<2u;k++){ vec2 q=d-vec2((sph(id,k,13u)-.5)*10.,(sph(id,k,14u)-.5)*9.); a=max(a,cov(seg(q,vec2(-2.6,1.5),vec2(2.6,-1.5)),.45/uS)); } c=mix(c,ink,a*near*(uDark>.5?.12:.13)); }
      float n2=clamp(uS*W-17.,0.,1.);
      if(n2>0.&&t>=0&&t!=4&&sph(id,9u,uSeed)<(moon?.16:.09)){ vec2 q=d-vec2((sph(id,1u,15u)-.5)*6.,(sph(id,2u,15u)-.5)*6.); float r=1.8+2.4*sph(id,3u,15u), a=atan(q.y,q.x)/PI, v=cov(abs(length(q)-r),max(.4/uS,.35))*n2;
        c=a>-.38&&a<=.62?mix(c,vec3(1.),v*(uDark>.5?.1:.7)):mix(c,ink,v*(uDark>.5?.4:.32)); } }
    col=mix(col,c,uA.z); }
  o=vec4(col,1.);
}`;
  /* what lies over the lines and the craters: the marks, the outlines of the tiles, the colonies */
  const FT = HEAD + `
void over(vec3 c,float a){ o=vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a)); }
void main(){
  o=vec4(0.); vec2 m=map(), u=far(m); if(uA.z<1.&&inside(u))o=textureLod(uW,u,uLod)*uA.y*(1.-uA.z); if(uA.z<=0.)return;
  vec2 d; ivec2 at=tile(m,d); if(at.x<-1||at.y<-1||at.x>uGrid.x||at.y>uGrid.y)return; vec4 l=o; o=vec4(0.); bool in_=on(at);
  int t=in_?int(texelFetch(uT,at,0).r)-1:-1; uvec4 w=in_?texelFetch(uO,at,0):uvec4(0u); float ed=1e3, b=0.; int bk=0;
  for(int k=0;k<6;k++){ float e=H-dot(d,N[k]); ed=min(ed,e); bool line=((w.a>>uint(k+1))&1u)!=0u; if(!in_){ ivec2 q=next(at,k); line=on(q)&&(texelFetch(uO,q,0).a&1u)!=0u; } if(line){ float c=cov(e,.75/uS); if(c>b){ b=c; bk=k; } } }
  bool moon=uMoon>.5;
  if(t==4)over(uDark>.5?vec3(.882,.922,.906):vec3(.071,.161,.165),cov(min(seg(d,vec2(-4.4,2.8),vec2(0.,-3.4)),seg(d,vec2(0.,-3.4),vec2(4.4,2.8))),.55/uS)*clamp(uS*W-8.,0.,1.)*(uDark>.5?.45:.42));
  if(t==(moon?6:7)){ vec2 q=d-vec2(2.,-1.); over(uDark>.5?vec3(.784,.902,.941):vec3(.275,.471,.549),cov(min(seg(q,vec2(-2.6,0.),vec2(2.6,0.)),seg(q,vec2(0.,-2.6),vec2(0.,2.6))),.45/uS)*clamp(uS*W-13.,0.,1.)*(uDark>.5?.6:.55)); }
  /* the outline of a tile and that of its neighbour lie on each other */
  if(in_)over(uDark>.5?vec3(.882,.922,.906):vec3(.071,.161,.165),cov(ed,.4/uS)*.135*clamp(uS*W-21.,0.,1.));
  if((w.a&1u)!=0u)over(vec3(w.rgb)/255.,uA.w);
  if(b>0.){ uvec4 n=(w.a&1u)!=0u?w:texelFetch(uO,next(at,bk),0); over(vec3(n.rgb)/255.,b); }
  o=l+o*uA.z*uA.y;
}`;
  /* rilles and riverbeds: a strip along each, wide enough for the wider of its two lines; past its ends a half circle */
  const PLACE = `uniform vec2 uC, uHalf, uRes; uniform float uQ; vec4 put(vec2 m,vec2 off){ vec2 P=((m-uC)*uQ+off+uHalf)/uRes*2.-1.; return vec4(P.x,-P.y,0.,1.); }`;
  const LVS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec3 b; ${PLACE} uniform float uD; out vec2 p; flat out vec2 h;
void main(){ float w=b.y*${f(HEX_W)}*uQ; h=vec2(max(uD,w*.55),max(.6*uD,w*.15))*.5; float r=h.x+1.; vec2 t=vec2(a.w,-a.z)/dot(a.zw,a.zw); p=vec2(b.x,abs(b.z))*r; gl_Position=put(a.xy,(a.zw*b.x+t*b.z)*r); }`;
  const LFS = `#version 300 es
precision highp float; in vec2 p; flat in vec2 h; uniform vec4 uL[2]; out vec4 o;
void main(){ float d=length(p); vec2 c=clamp(min(vec2(d)+h,.5)-max(vec2(d)-h,-.5),0.,1.); float a=c.x*uL[0].a, b=c.y*uL[1].a; o=vec4(uL[0].rgb*a*(1.-b)+uL[1].rgb*b,a+b-a*b); }`;
  /* rings: 0 a crater's rim (shadow inside the north-west wall, light inside the south-east, and a thin line round it),
     1 a contour of a volcano, 2 its mouth */
  const RVS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; ${PLACE} uniform float uD, uFade; out vec2 p; flat out float r, k; flat out float v;
void main(){ r=a.z*uQ; k=a.w; v=k>.5?uFade:clamp(r/uD-3.,0.,1.)*uFade; float e=r*1.1+4.*uD; p=vec2((gl_VertexID&1)==0?-e:e,gl_VertexID<2?-e:e); gl_Position=v>0.?put(a.xy,p):vec4(2.,2.,2.,1.); }`;
  const RFS = `#version 300 es
precision highp float; in vec2 p; flat in float r, k, v; uniform float uD, uQ, uDark; out vec4 o;
float cov(float d,float w){ return clamp(min(d+w*.5,.5)-max(d-w*.5,-.5),0.,1.); } void over(vec3 c,float a){ o=vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a)); }
void main(){ o=vec4(0.); float l=length(p), a=atan(p.y,p.x)/3.14159265; bool dark=a>.62||a<-.12, light=a>-.38&&a<=.62, dk=uDark>.5;
  if(k<.5){ float w=max(uD,min(r*.16,5.*uD)); if(dark)over(dk?vec3(0.):vec3(.157,.18,.18),cov(abs(l-r*.9),w)*(dk?.55:.3)); if(light)over(vec3(1.),cov(abs(l-r*.9),w*.8)*(dk?.1:.55)); over(dk?vec3(.882,.922,.906):vec3(.071,.161,.165),cov(abs(l-r*1.02),.9*uD)*(dk?.16:.18)); }
  else if(k<1.5)over(dk?vec3(.078,.039,.024):vec3(.431,.235,.157),cov(abs(l-r),max(.8*uD,1.2*uQ))*(dk?.35:.22));
  else if(dark)over(dk?vec3(0.):vec3(.275,.137,.078),cov(abs(l-r),max(uD,r*.12))*(dk?.5:.45));
  o*=v; }`;

  /* ── the canvas, the context and the programs ── */
  let c = null, gl = null, P = null, ok = false, why = '', lost = 0, wait = 0, tab = {}, quad = null, maxTex = 0, draws = 0, last = null;
  function start(any) {
    if (c || why) return;
    c = document.createElement('canvas'); c.className = 'map-gl'; c.setAttribute('aria-hidden', 'true'); c.width = c.height = 1;
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !any });
    if (!gl || (!any && mglSoft(gl))) { why = 'none'; c = gl = null; return; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost++; ok = false; clearTimeout(wait); if (lost > 3) why = 'lost'; hide(); redraw(); });
    c.addEventListener('webglcontextrestored', () => { if (!why) build(); });
    build();
  }
  function build() {
    tab = {}; ok = false; maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const par = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const all = [[VS, FS], [VS, FT], [LVS, LFS], [RVS, RFS]].map(([v, s]) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, s)); if (v === VS) gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; });
    const look = () => {
      if (gl.isContextLost()) return; if (par && all.some(p => !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) { wait = setTimeout(look, 40); return; }
      for (const p of all) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { why = 'program: ' + (gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join(' ') || gl.getProgramInfoLog(p)); redraw(); return; }
      P = all.map(p => { const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; });
      for (const { p, u } of P.slice(0, 2)) { gl.useProgram(p); ['uT', 'uO', 'uG', 'uW'].forEach((n, k) => { if (u[n]) gl.uniform1i(u[n], k); }); }
      quad = shape([-1, -1, 3, -1, -1, 3], [2]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); ok = true; redraw();
    };
    wait = setTimeout(look, 0);
  }
  /* numbers in a buffer of their own, sizes: how many go to each attribute; each: one set a copy, not one a corner */
  function shape(a, sizes, each) {
    const va = gl.createVertexArray(), b = gl.createBuffer(), n = sizes.reduce((x, y) => x + y, 0); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
    let at = 0; sizes.forEach((s, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, s, gl.FLOAT, false, n * 4, at * 4); if (each) gl.vertexAttribDivisor(k, 1); at += s; }); return { va, b, n: a.length / n };
  }

  /* ── the tables of a body ── */
  function body(B) {
    if (tab[B.id]) return tab[B.id]; const t = tab[B.id] = { tex: [0, 1, 2, 3].map(() => gl.createTexture()), kind: new Uint8Array(B.N), sent: new Set(), gk: null, gd: null, all: false, W: null, tv: -1, wtv: -1 };
    t.tex.forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); const l = k > 1; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, l ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
    /* the rings: volcanoes and the larger craters in the order they are painted, oldest first; the many small ones from north to south, so that only the rows in view are drawn */
    const big = [], small = []; if (B.id === 'mars') for (const v of spMarsGeo(B).vol) { const x = spFX(v.X), y = spFY(v.Y), n = v.big ? 7 : 4; for (let k = 1; k <= n; k++) { const r = v.R * HEX_W * k / (n + 0.6); big.push([x + r * 0.04, y + r * 0.04, r, 1]); } big.push([x, y, Math.max(2.2, v.R * 0.12) * HEX_W, 2]); }
    for (const q of spCratersIn(B, 0, 0, B.XM, B.YM)) (q.r > 3 ? big : small).push([spFX(q.X), spFY(q.Y), q.r * HEX_W, 0]);
    small.sort((a, b) => a[1] - b[1]); t.big = shape(big.flat(), [4], true); t.small = shape(small.flat(), [4], true); t.y = small.map(a => a[1]); t.lines = strips(B); return t;
  }
  function strips(B) {
    const a = [], L = B.id === 'moon' ? spMoonBasins(B).flatMap(b => b.rl) : spMarsGeo(B).riv;
    for (const r of L) {
      /* the bends of spLines: from the middle of one piece to that of the next, round the point between them */
      const q = r.pts.map(([x, y]) => [spFX(x), spFY(y)]), p = [q[0]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let at = q[0];
      for (let i = 1; i < q.length; i++) { const to = mid(q[i - 1], q[i]), b = q[i - 1], n = i === 1 ? 1 : 8; for (let k = 1; k <= n; k++) { const t = k / n, e = 1 - t; p.push([e * e * at[0] + 2 * e * t * b[0] + t * t * to[0], e * e * at[1] + 2 * e * t * b[1] + t * t * to[1]]); } at = to; }
      const dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, out = [], n = p.length - 1;
      const add = (i, cap) => { const u = dir(p[Math.max(0, i - 1)], p[Math.max(1, i)]), v = dir(p[Math.min(n - 1, i)], p[Math.min(n, i + 1)]); let x = -(u[1] + v[1]), y = u[0] + v[0]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const m = Math.max(0.5, Math.abs(x * -v[1] + y * v[0])); for (const s of [-1, 1]) out.push([p[i][0], p[i][1], x / m, y / m, s, r.w, cap]); };
      add(0, -1); for (let i = 0; i <= n; i++) add(i, 0); add(n, 1);
      /* the strips are one: from one to the next by triangles without a surface */
      if (a.length) a.push(a[a.length - 1], out[0]); a.push(...out);
    }
    return a.length ? shape(a.flat(), [4, 3]) : null;
  }
  const tex = (t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t.tex[k]); };
  function tables(B, W, t, wide) {
    const O = spOv(B), ow = spOw(B, W), GW = O.cv.width, GH = O.cv.height; for (let k = 0; k < 4; k++) tex(t, k);
    /* the colours: the overview whole, with its preview, and after that each chunk as it comes in */
    gl.activeTexture(gl.TEXTURE2); if (t.gk !== O.key || t.ov !== O) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, O.cv); t.gk = O.key; t.ov = O; t.gd = O.done.slice(); t.all = false; t.mip = false; }
    if (!t.all) { let n = 0; for (let i = 0; i < O.done.length; i++) { if (!O.done[i]) continue; n++; if (t.gd[i]) continue; const x = i % B.CX * 2 * SP_CH, y = Math.floor(i / B.CX) * SP_CH; gl.pixelStorei(gl.UNPACK_ROW_LENGTH, GW); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, Math.min(2 * SP_CH, GW - x), Math.min(SP_CH, GH - y), gl.RGBA, gl.UNSIGNED_BYTE, O.img.data); t.gd[i] = 1; t.mip = false; }
      for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) gl.pixelStorei(k, 0);
      if (n === O.done.length) { t.all = true; t.mip = false; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, O.img.data); } }
    /* the smaller versions, for the far view; and once in any case, as a texture without them has no colours at all */
    if (!t.mip && (wide || !t.had)) { gl.generateMipmap(gl.TEXTURE_2D); t.mip = t.had = true; }
    /* the kinds of ground; the table is there from the first picture on, before any chunk is */
    if (!t.made || t.sent.size !== B.ch.size) { const D = t.kind; let from = B.ROWS, to = 0; for (const [k, K] of B.ch) { if (t.sent.has(k)) continue; t.sent.add(k); for (let o = 0; o < K.id.length; o++) if (K.id[o] >= 0) D[K.id[o]] = K.T[o] + 1; from = Math.min(from, K.cj * SP_CH); to = Math.max(to, Math.min(B.ROWS, (K.cj + 1) * SP_CH)); }
      gl.activeTexture(gl.TEXTURE0); if (!t.made) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, B.COLS, B.ROWS, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, D); t.made = true; } else if (to > from) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, B.COLS, to - from, gl.RED_INTEGER, gl.UNSIGNED_BYTE, D.subarray(from * B.COLS, to * B.COLS)); }
    /* the colonies; ow.tv counts the changes to each chunk */
    let tv = 0; for (const v of ow.tv) tv += v;
    if (t.W !== W || t.tv !== tv) { const a = t.own ? t.own.fill(0) : (t.own = new Uint8Array(B.N * 4)), own = W.own;
      for (const C of W.cols) for (const i of C.held) { const j = i * 4; a[j] = C.rgb[0]; a[j + 1] = C.rgb[1]; a[j + 2] = C.rgb[2]; a[j + 3] |= 1; for (let k = 0; k < 6; k++) { const q = spNb(B, i, k); if (q >= 0 && own[q] === C.i) continue; a[j + 3] |= 2 << k; if (q >= 0) a[q * 4 + 3] |= 2 << ((k + 3) % 6); } }
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, B.COLS, B.ROWS, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a); t.W = W; t.tv = tv; }
    if (wide && (t.ow !== ow.W || t.wtv !== tv || t.wdk !== ow.dk)) { gl.activeTexture(gl.TEXTURE3); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, ow.img.data); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); t.ow = ow.W; t.wtv = tv; t.wdk = ow.dk; }
  }

  /* ── a frame: the ground of body B with the colonies W at the view v, s CSS pixels to the map unit ──
     q: {dpr, pal (spPal), ground, held (how strongly each is drawn: a teaser is faint), copy (as in mapgl.js)}. 0 when it
     could not be drawn, 1 when it is */
  function draw(cv, B, W, v, s, q) {
    if (!ok || gl.isContextLost()) return 0; if (2 * B.COLS + 1 > maxTex) { why = 'size'; return 0; }
    const wrap = cv.parentElement, w = cv.clientWidth, h = cv.clientHeight, dpr = q.dpr, PW = cv.width, PH = cv.height; if (!wrap || !PW || !PH) return 0;
    if (!q.copy && c.parentElement !== wrap) wrap.prepend(c); if (c.width !== PW || c.height !== PH) { c.width = PW; c.height = PH; }
    const Q = s * dpr, px = Q * HEX_W, z = Math.max(0, Math.min(1, (px - FAR[0]) / (FAR[1] - FAR[0]))), t = body(B), x0 = v.cx - w / 2 / s, y0 = v.cy - h / 2 / s, x1 = v.cx + w / 2 / s, y1 = v.cy + h / 2 / s;
    tables(B, W, t, z < 1);
    const dk = q.pal.dk ? 1 : 0, rgb = k => [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16) / 255), hx = w * dpr / 2, hy = h * dpr / 2; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PW, PH);
    const whole = k => { const { p, u } = P[k]; gl.useProgram(p); gl.uniform2i(u.uGrid, B.COLS, B.ROWS); gl.uniform2f(u.uRes, PW, PH); gl.uniform2f(u.uHalf, hx, hy); gl.uniform2f(u.uC, v.cx, v.cy); gl.uniform4f(u.uA, q.ground, q.held, z * z * (3 - 2 * z), dk ? 0.5 : 0.42); gl.uniform1f(u.uPx, 1 / Q); gl.uniform1f(u.uS, s); gl.uniform1f(u.uLod, Math.log2(Math.max(1, (2 / px + 1 / (Q * 1.5 * HEX_R)) / 2))); gl.uniform1f(u.uMoon, B.id === 'moon' ? 1 : 0); gl.uniform1f(u.uDark, dk); if (u.uSpace) gl.uniform3fv(u.uSpace, rgb(q.pal.space)); if (u.uSeed) gl.uniform1ui(u.uSeed, B.seed); gl.bindVertexArray(quad.va); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const set = k => { const { p, u } = P[k]; gl.useProgram(p); gl.uniform2f(u.uRes, PW, PH); gl.uniform2f(u.uHalf, hx, hy); gl.uniform2f(u.uC, v.cx, v.cy); gl.uniform1f(u.uQ, Q); gl.uniform1f(u.uD, dpr); return u; };
    gl.disable(gl.BLEND); whole(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (z > 0) { const a = z * q.ground;
      const rings = (S, from, n) => { if (n < 1) return; const u = set(3); gl.uniform1f(u.uFade, a); gl.uniform1f(u.uDark, dk); gl.bindVertexArray(S.va); gl.bindBuffer(gl.ARRAY_BUFFER, S.b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, from * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
      if (t.lines) { const u = set(2), moon = B.id === 'moon'; gl.uniform4fv(u.uL, moon ? (dk ? [0, 0, 0, 0.45 * a, 1, 1, 1, 0.07 * a] : [0.157, 0.196, 0.204, 0.35 * a, 1, 1, 1, 0.35 * a]) : dk ? [0.078, 0.039, 0.024, 0.45 * a, 1, 1, 1, 0.07 * a] : [0.471, 0.275, 0.188, 0.35 * a, 1, 1, 1, 0.35 * a]); gl.bindVertexArray(t.lines.va); gl.drawArrays(gl.TRIANGLE_STRIP, 0, t.lines.n); }
      rings(t.big, 0, t.big.n); if (3 * HEX_W * s > 3) { const m = 3.2 * HEX_W, A = row(t.y, y0 - m); rings(t.small, A, row(t.y, y1 + m) - A); } }
    whole(1); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    draws++; if (!q.copy) last = [cv, B, W, { ...v }, s, q]; return 1;
  }
  const row = (y, v) => { let a = 0, b = y.length; while (a < b) { const m = (a + b) >> 1; if (y[m] < v) a = m + 1; else b = m; } return a; };
  /* the picture under its own map again, after one that was copied elsewhere */
  const again = () => (last && c.parentElement && last[0].parentElement === c.parentElement ? draw(...last) : 0);
  /* ── names and flags as ready pictures ── each lies on one sheet, in rows, and is put at its place while the map moves;
     painting a name is three strokes of text, and there are some seventy of them. put: whether it has drawn the picture k,
     w by h with its corner l, t from (x, y); one that is not on the sheet yet is laid there by paint in the next idle
     moment, all of them together, as a sheet that is written and read in turn is copied each time */
  const SW = 2048, SH = 1024; let sh = null, want = new Map(), asked = false;
  function put(g, k, x, y, l, t, w, h, dpr, moving, paint) {
    if (sh && sh.d !== dpr) wipe(); const q = sh && sh.m.get(k);
    if (!q) { if (!sh || !sh.full) { want.set(k, [l, t, w, h, dpr, paint]); if (!asked) { asked = true; (window.requestIdleCallback || setTimeout)(lay, window.requestIdleCallback ? { timeout: 300 } : 60); } } return false; }
    if (!moving) return false; g.drawImage(sh.c, q[0], q[1], q[2], q[3], Math.round((x + l) * dpr) / dpr, Math.round((y + t) * dpr) / dpr, q[2] / dpr, q[3] / dpr); return true;
  }
  function lay() {
    asked = false; if (!sh) { const e = document.createElement('canvas'); e.width = SW; e.height = SH; sh = { c: e, g: e.getContext('2d'), d: 0, x: 0, y: 0, r: 0, m: new Map(), full: false }; } const e = sh.g;
    for (const [k, [l, t, w, h, d, paint]] of want) { if (!sh.d) sh.d = d; if (d !== sh.d || sh.m.has(k)) continue; const W = Math.ceil(w * d), H = Math.ceil(h * d); if (sh.x + W > SW) { sh.x = 0; sh.y += sh.r + 1; sh.r = 0; } if (W > SW || sh.y + H > SH) { sh.full = true; break; }
      e.save(); e.setTransform(d, 0, 0, d, sh.x - l * d, sh.y - t * d); paint(e); e.restore(); sh.m.set(k, [sh.x, sh.y, W, H]); sh.x += W + 1; sh.r = Math.max(sh.r, H); }
    want = new Map();
  }
  /* a full sheet starts afresh once the map is left or a typeface has come in */
  function wipe() { if (sh) sh.c.width = sh.c.height = 1; sh = null; want = new Map(); }
  try { document.fonts.addEventListener('loadingdone', wipe); } catch (e) {}
  function hide() { last = null; wipe(); if (!c) return; if (c.parentElement) c.remove(); if (c.width > 1) c.width = c.height = 1; }
  /* as in mapgl.js; and no more of it */
  const time = (frame, done) => mglProbe(gl, frame, done);
  const stop = w => { why = w; ok = false; clearTimeout(wait); hide(); };
  return { start, ready: () => ok, why: () => why, draw, again, put, time, stop, hide, picture: () => c, at: () => (c ? c.parentElement : null), info: () => ({ ok, why, lost, draws, canvas: c, gl, tab }) };
};

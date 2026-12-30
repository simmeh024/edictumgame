/* ───────── the World map's land, drawn by the graphics chip (28 December 2026; docs/map-webgl.md; a lazy page) ─────────
   One canvas (.map-gl) under the World map's own. Everything the 2D map paints up to the national borders is worked out
   here for each pixel by one WebGL2 program: the sea with its depths, water lines and the land's shadow, the terrain and
   the peaks, the season (snow, ice, the year's colours), a map lens, the nations' colours, the relief, the hex signs, the
   coast, the rivers and the borders. Bridges, names and everything after them stay on the 2D canvas above, which is then
   see-through.
   The program looks the pixel's hex up in small tables, one texel a hex, so moving the map is one draw call whatever is
   in view, and new land is one table written again:
     ground  paint, coast edges, season colour       written once a region, reclaimed land or season step
     rim     the light and shade along height steps  once a region and reclaimed land
     cell    who holds the hex, border edges, sign   whenever the land changes hands, a season step
     pal     the colours                             whenever one of them changes
     sea     the distance to land (sfField), rel     the soft relief (rlfField)
   The hex signs (trees, hills, peaks, ore, fish) are drawn by the 2D map's own functions, one of each kind, on one sheet
   at the scale of the view (signs), and the program lays each hex's sign on it. The rivers, lakes and their ice are lines
   and fans of triangles (rivers): a second program draws them first into two pictures of the view, one channel for each
   colour, keeping the most any piece covers of a pixel, so pieces that overlap do not show where they join.
   The numbers of the look (depths, alphas, snow lines) are the 2D map's own, lent by the game, so a change there shows
   here too. What the 2D map draws by another rule than these must be changed in both: docs/map-webgl.md says what.
   The part that asks for this file, with the switch, is game/parts/js/2026-12-28-map-webgl.js. */
(window.EdictumLazy || (window.EdictumLazy = {})).mapgl = function (G) {
  'use strict';
  const { MAP, mglBase, HEX_W, HEX_R, MAP_PW, LAKE_A, PAINT_COL, RLF_H, RLF_RS, RLF_FC, RLF_VEC, SF_WL, SF_WA, SF_DL, SF_LW, SF_LWMAX, SF_SH, SF_RAMP,
    SEA_ICE, SEA_CAP, SEA_CAPK, SEA_CAPF, paintOf, sfField, sfPal, rlfField, rlfDark, seaState, seaPal, mtpCells, mapTerrCol, lensEdge, lensOn, lensFill,
    lensColors, axMapFlat, axMapB, mfxDpr, mapMoving, mglSeason, mglSoft, mglProbe, mglUnmade,
    rvReady, rvPieces, rvLook, rvCols, rvTier, seaIcePieces, seaLakeIce, SEA_RIVICE, SEA_RIVICE_W, mglFells, mglSignKeys, mglSign, redraw } = G;

  const f = v => { const s = String(+(+v).toFixed(6)); return /[.e]/.test(s) ? s : s + '.'; }, list = a => a.map(f).join(','), arr = a => `float[${a.length}](${list(a)})`;
  /* a hex this many device pixels wide or less is drawn at twice the size and shrunk, or the far view would sparkle; so is
     a map at rest on an ordinary screen (less than DENSE pixels to the CSS pixel), for smooth edges between the hexes. In a drag 1.4 times will do, half the pixels;
     and pixel for pixel once the map goes faster than an eye can follow a single one (quick) */
  const SOFT = 14, SOFT_MAX = 12e6, SOFT_MOVE = 1.4, DENSE = 1.5;
  /* season codes in the ground table: 1 + the land's key (up to 545), then two of ice and three of a peak's snow */
  const S_ICE = 545, S_CAP = 547, PAL_W = 1024;
  /* the sheet of hex signs: how many in a row, the room of each in map units, its widest in pixels, and the zoom steps
     (pixels to the hex) at which what a sign shows changes: mapSigns and seaSigns */
  const SG_COLS = 16, SG_W = 18.4, SG_H = 21, SG_PX = 168, SG_AT = [13, 19, 24];

  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D; precision highp sampler2D;
uniform usampler2D uGround, uRim, uCell; uniform sampler2D uPal, uSea, uRel, uRv0, uRv1, uSign;
uniform vec2 uGrid, uRes, uHalf, uC, uRelSz; uniform vec4 uSf, uRlA, uLine, uWl; uniform float uPx, uPW, uMapH, uTA, uFlat, uBev, uDark, uHasSea, uHasRel, uMute, uMuteAll, uShA, uDl;
uniform vec3 uBand[4], uDeep, uShC, uCoast, uLand; uniform vec4 uRc[6], uSg; uniform float uRiv;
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
  /* the season: a wash over the hex, or a snow cap round the summit, with a ragged edge (a flat map has no summits) */
  if(sea>0&&(uFlat<.5||sea<=${S_CAP})){ vec4 c=pal(sea,1); float a=c.a;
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
  /* the hex's sign, from the sheet of them */
  int sg=int(ce.a); if(uSg.x>0.&&sg>0){ vec4 t=textureLod(uSign,(vec2(float((sg-1)%${SG_COLS}),float((sg-1)/${SG_COLS}))+.5)*uSg.zw+d*uSg.xy,0.); col=col*(1.-t.a)+t.rgb; }
  col=mix(col,uCoast,coast);
  /* rivers: the banks, the water, the light on it; lakes: their line and the rings in them; then the ice */
  if(uRiv>.5){ vec2 at=gl_FragCoord.xy/uRes; vec4 a=textureLod(uRv0,at,0.), b=vec4(0.); if(uRiv>1.5)b=textureLod(uRv1,at,0.);
    col=mix(col,uRc[0].rgb,a.r); col=mix(col,uRc[1].rgb,a.g); col=mix(col,uRc[2].rgb,a.b*uRc[2].a); col=mix(col,uRc[5].rgb,b.b); col=mix(col,uRc[0].rgb,b.r); col=mix(col,uRc[3].rgb,b.g*uRc[3].a); col=mix(col,uRc[4].rgb,a.a*uRc[4].a); }
  /* a border has the colour of whichever of the two nations is painted last */
  if(bord>0.){ int dx=bk==0?1:bk==3?-1:bk==1||bk==5?odd:odd-1, dy=bk==0||bk==3?0:bk<3?1:-1, y2=at.y+dy, w=own; if(y2>=0&&y2<RR){ uvec4 n=texelFetch(uCell,ivec2((at.x+dx+CC)%CC,y2),0); w=max(own,int(n.r)+int(n.g)*256); }
    vec4 b=pal((w-1)%${PAL_W},3+(w-1)/${PAL_W}*3); col=mix(col,b.rgb,b.a*bord); }
  o=vec4(col,1.);
}`;
  /* the pieces of the rivers: a line from a.xy to a.zw with round ends, b.x wide, of kind b.y: 1-3 a river's class, 4 a lake's
     line, 5 and 6 the rings in it, 7 ice, 8 and 9 the water and the ice of a lake (a triangle to its middle, b.zw), 10 the ice's
     edge there. g.w is the most a piece covers: the ice of a lake lets a tenth of it through (seaRivers) */
  const RVS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform vec2 uC, uHalf, uRes; uniform float uQ, uOx; uniform vec4 uMin, uW, uOn;
out vec2 p; flat out float L; flat out vec4 h, g;
void main(){ int k=int(b.y+.5), v=gl_VertexID; vec2 A=(a.xy+vec2(uOx,0.)-uC)*uQ, B=(a.zw+vec2(uOx,0.)-uC)*uQ, P; h=vec4(0.); g=vec4(0.,0.,0.,1.); p=vec2(0.); L=-1.;
  if(k==8||k==9){ P=v==0?A:v==1?B:(b.zw+vec2(uOx,0.)-uC)*uQ; if(k==8)g.z=1.; else h.w=.9; }
  else { float w=max(b.x,k<4?uMin[k]:k==4?uW.y:k==7||k==10?uMin.x:uW.z); if(k<4)h=vec4((w+uW.x)*uOn.x,w,b.x<uOn.w?0.:b.x*uOn.y,0.); else if(k==4)g.x=w; else if(k==7||k==10)h.w=w; else g.y=w;
    h*=.5*uQ; g.xy*=.5*uQ; if(k==10)g.w=.9; float r=max(max(h.x,h.y),max(h.w,max(g.x,g.y)))+1., e=(v&1)==1?1.:0., q=v>1?1.:-1.; L=length(B-A); vec2 t=L>1e-4?(B-A)/L:vec2(1.,0.);
    if(k==6&&uOn.z<.5)r=0.; p=vec2(e*L+(e*2.-1.)*r,q*r); P=A+t*p.x+vec2(-t.y,t.x)*p.y; }
  P=(P+uHalf)/uRes*2.-1.; gl_Position=vec4(P.x,-P.y,0.,1.); }`, RFS = `#version 300 es
precision highp float; in vec2 p; flat in float L; flat in vec4 h, g; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec4 cov(float d,vec4 h){ return clamp(min(d+h,.5)-max(d-h,-.5),0.,1.)*step(vec4(1e-4),h); }
void main(){ if(L<0.){ o0=h; o1=vec4(g.xyz,0.); return; } float d=length(vec2(p.x-clamp(p.x,0.,L),p.y)); o0=cov(d,h)*g.w; o1=cov(d,vec4(g.xy,0.,0.)); }`;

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
  let c = null, gl = null, prog = null, u = null, ru = null, mask = null, sheet = null, ok = false, why = '', lost = 0, wait = 0, up = {}, soft = null, maxTex = 0, draws = 0, cells = null;
  function start(any) {
    if (c || why) return;
    c = document.createElement('canvas'); c.className = 'map-gl'; c.setAttribute('aria-hidden', 'true'); c.width = c.height = 1;
    /* no graphics chip (a browser that works WebGL out on the processor): the 2D map is the faster one */
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !any });
    if (!gl || (!any && mglSoft(gl))) { why = 'none'; c = gl = null; return; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost++; ok = false; clearTimeout(wait); if (lost > 3) why = 'lost'; hide(); redraw(); });
    c.addEventListener('webglcontextrestored', () => { if (!why) build(); });
    build();
  }
  function build() {
    up = {}; soft = null; mask = null; prog = null; ok = false; maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    /* the browser may compile beside the page: asked again until it is done, and the map stays as it was meanwhile */
    const par = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const link = (v, f) => { const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, v)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); return P; };
    const P = link(VS, FS), Q = link(RVS, RFS), names = P => { const u = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(P, n); } return u; };
    const look = () => {
      if (gl.isContextLost()) return;
      if (par && !(gl.getProgramParameter(P, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(Q, par.COMPLETION_STATUS_KHR))) { wait = setTimeout(look, 40); return; }
      for (const X of [P, Q]) if (!gl.getProgramParameter(X, gl.LINK_STATUS)) { why = 'program: ' + (gl.getAttachedShaders(X).map(x => gl.getShaderInfoLog(x)).join(' ') || gl.getProgramInfoLog(X)); redraw(); return; }
      prog = [P, Q]; u = names(P); ru = names(Q);
      gl.useProgram(P); ['uGround', 'uRim', 'uCell', 'uPal', 'uSea', 'uRel', 'uRv0', 'uRv1', 'uSign'].forEach((n, k) => gl.uniform1i(u[n], k));
      up.va = gl.createVertexArray(); gl.bindVertexArray(up.va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      up.rva = gl.createVertexArray(); gl.bindVertexArray(up.rva); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(up.va); up.tex = [];
      for (let k = 0; k < 9; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, up.tex[k] = gl.createTexture()); const l = k > 3 ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, k === 4 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); ok = true; redraw();
    };
    wait = setTimeout(look, 0);
  }

  /* ── the tables ── */
  /* the light along a hex's edges: for edge k, 5 bits: 1-4 lit, 5-8 shaded (this hex the higher), 9-12 in the shadow of a
     higher one, each in four strengths; 16 more on water beside land, for its glow (rlfVec) */
  const step = v => (v < 0.07 ? 0 : v < 0.16 ? 1 : v < 0.3 ? 2 : v < 0.5 ? 3 : 4);
  function grounds(st, kind) {
    const N = MAP.N, nb = MAP.nbr, not = mglUnmade(kind), base = [mglBase(), N, not.join()].join('|');
    if (up.base !== base) {
      const P = new Uint8Array(N), coast = new Uint8Array(N), rim = new Uint32Array(N); for (let i = 0; i < N; i++) P[i] = paintOf(i);
      /* land from the sea that the atlas has not come to yet: still water */
      for (const i of not) P[i] = 1; up.not = new Set(not);
      for (let i = 0; i < N; i++) {
        if (P[i] < 2) continue; const h = RLF_H[P[i]];
        for (let k = 0; k < 6; k++) {
          const j = nb[i * 6 + k], e = (k + 3) % 6; if (j < 0 || P[j] < 2) { coast[i] |= 1 << k; if (j >= 0) coast[j] |= 1 << e; }
          const df = h - (j < 0 ? 0 : RLF_H[P[j]] || 0); if (df <= 0.02) continue; if (j >= 0 && P[j] < 2) rim[j] = (rim[j] | (16 << (e * 5))) >>> 0;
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
    if (up.T === T && up.cs === up.slot) return; const N = MAP.N, sl = up.slot, O = T.owner, nb = MAP.nbr, C = mtpCells(T), order = [];
    for (let o = 0; o < C.length; o++) if (C[o].length) order.push(o); order.sort((a, b) => C[a][0] - C[b][0]);
    const a = cells && cells.length === N * 4 ? cells.fill(0) : (cells = new Uint8Array(N * 4));
    order.forEach((o, n) => { for (const i of C[o]) { const j = i * 4; a[j] = (n + 1) & 255; a[j + 1] = (n + 1) >> 8;
      for (let k = 0; k < 6; k++) { const q = nb[i * 6 + k]; if (q < 0) a[j + 2] |= 1 << k; else if (O[q] !== o) { a[j + 2] |= 1 << k; a[q * 4 + 2] |= 1 << ((k + 3) % 6); } } } });
    for (let i = 0, j = 3; i < N; i++, j += 4) a[j] = sl[i];
    up.T = T; up.cs = sl; up.order = order; put(2, gl.RGBA8UI, MAP.COLS, MAP.ROWS, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, a);
  }
  function colours(T, col, st, dk, kind) {
    const lens = lensOn(kind); if (lens) lensColors(col);
    const fill = [], edge = [], tint = []; for (const o of up.order) { fill.push(mapTerrCol(T, o, kind)); edge.push(lensEdge(T, o, kind)); tint.push(lens ? lensFill(T, o, kind) || '' : ''); }
    const paint = PAINT_COL.map(n => (n ? col[n] : col.sea)), key = [paint.join(), st.step, dk, fill.join(), edge.join(), tint.join()].join('|'); if (up.pal === key) return;
    const h = 2 + 3 * Math.max(1, Math.ceil(fill.length / PAL_W)), a = new Uint8Array(PAL_W * h * 4), set = (x, y, s, k) => { const v = rgba(s), j = (y * PAL_W + x) * 4; a[j] = v[0]; a[j + 1] = v[1]; a[j + 2] = v[2]; a[j + 3] = Math.round(v[3] * (k == null ? 1 : k)); };
    paint.forEach((s, x) => set(x, 0, s)); const th = dk ? 'd' : 'l';
    if (st !== bare) seaPal(st, dk).forEach((s, x) => { if (s) set(x + 1, 1, s); }); for (const b of [1, 2]) set(S_ICE + b, 1, SEA_ICE[th][b]); for (const b of [1, 2, 3]) set(S_CAP + b, 1, SEA_CAP[th][b]);
    fill.forEach((s, n) => { const x = n % PAL_W, y = 2 + 3 * Math.floor(n / PAL_W); set(x, y, s); set(x, y + 1, edge[n]); if (tint[n]) set(x, y + 2, tint[n], 0.78); });
    up.pal = key; put(3, gl.RGBA8, PAL_W, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
  }
  function fields() {
    const F = sfField(), L = rlfField();
    if (F && up.sea !== F) { put(4, gl.R16F, F.nx, F.ny, gl.RED, gl.FLOAT, F.D); up.sea = F; }
    /* the relief's light, doubled into a signed byte: its alphas are full well before a half */
    if (L && up.rel !== L) { const V = L.V, a = new Int8Array(V.length); for (let i = 0; i < a.length; i++) { const v = V[i] * 254; a[i] = v > 127 ? 127 : v < -127 ? -127 : v; } put(5, gl.R8_SNORM, L.W, L.H, gl.RED, gl.BYTE, a); up.rel = L; }
  }

  /* the provinces' map and the atlas have no seasons: a state with none of it, in the place of seaState's */
  let bare = null;
  function noSeason() { const N = MAP.N; if (!bare || bare.ice.length !== N) bare = { step: '-', nCold: 0, nIce: 0, snow: new Uint8Array(N), ice: new Uint8Array(N), key: new Int16Array(N).fill(-1), B: { grp: new Int16Array(N).fill(-1) } }; return bare; }

  /* ── the hex signs ── */
  /* which sign each hex has: a number from 1 for each kind there is on this map, and one hex to draw it from (reps) */
  function kinds(T, st, kind) {
    const F = mglFells(T, kind) ? T : null; if (up.slot && up.sb === up.base && up.ss === st && up.sf === F) return;
    const K = mglSignKeys(T, st, kind), slot = new Uint8Array(MAP.N), at = new Map(), reps = [];
    for (let i = 0; i < slot.length; i++) { const k = K[i]; if (!k || up.not.has(i)) continue; let n = at.get(k); if (n === undefined) { n = reps.length < 255 ? reps.push(i) : 0; at.set(k, n); } slot[i] = n; }
    up.slot = slot; up.reps = reps; up.sk = [...at.keys()].join(); up.sb = up.base; up.ss = st; up.sf = F;
  }
  /* the sheet for this scale (s CSS pixels, q pixels drawn, to the map unit): drawn at twice the size where the map is not
     itself, so that a sign set between two pixels stays sharp. While the map moves, one drawn for a scale near this will do */
  function signs(T, s, q, k, col, st, dk, flat, moving, kind) {
    const hx = s * HEX_W, n = up.reps.length, on = SG_AT.filter(v => hx >= v).length; if (!on || !n) return null;
    const A = Math.min(k > 1 ? q * k : 2 * q, SG_PX / SG_W), base = [kind, on, dk, flat, st.step, up.sk, Object.values(col).join()].join('|'), key = A + '|' + s + '|' + base;
    if (up.sheet && (up.sheet.key === key || (moving && up.sheet.base === base && Math.abs(Math.log(A / up.sheet.A)) < 0.5))) return up.sheet;
    const w = Math.ceil(SG_W * A), h = Math.ceil(SG_H * A), W = w * Math.min(n, SG_COLS), H = h * Math.ceil(n / SG_COLS); if (W > maxTex || H > maxTex) return null;
    if (!sheet) sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; const g = sheet.getContext('2d');
    up.reps.forEach((i, j) => { g.setTransform(A, 0, 0, A, (j % SG_COLS + 0.5) * w, (Math.floor(j / SG_COLS) + 0.5) * h); mglSign(g, i, s, col, T, flat, kind); });
    gl.activeTexture(gl.TEXTURE0 + 8); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    return up.sheet = { key, base, A, v: [A / W, A / H, w / W, h / H] };
  }

  /* ── the rivers, the lakes and their ice ── */
  /* pieces to draw, eight numbers each (see RVS): add(kind, width, x, y, bend x, bend y, to x, to y) cuts a bend into lines
     that stray less than RV_DEV map units from it */
  const RV_DEV = 0.05;
  function pieces() {
    const a = [], one = (k, w, x, y, X, Y, mx, my) => { a.push([x, y, X, Y, w, k, mx || 0, my || 0]); };
    const add = (k, w, x, y, bx, by, X, Y) => { if (bx === undefined) { one(k, w, x, y, X, Y); return; } const n = Math.max(1, Math.ceil(Math.sqrt(Math.hypot(x - 2 * bx + X, y - 2 * by + Y) / 4 / RV_DEV))); let px = x, py = y;
      for (let j = 1; j <= n; j++) { const t = j / n, e = 1 - t, qx = e * e * x + 2 * e * t * bx + t * t * X, qy = e * e * y + 2 * e * t * by + t * t * Y; one(k, w, px, py, qx, qy); px = qx; py = qy; } };
    /* a lake's line at k times its size, as rvLoopPath draws it, and the triangles from its middle to the line */
    const loop = (L, k, f) => { const P = L.loop, n = P.length / 2, X = j => L.x + (P[(j % n) * 2] - L.x) * k, Y = j => L.y + (P[(j % n) * 2 + 1] - L.y) * k; for (let j = 1; j <= n; j++) f((X(j - 1) + X(j)) / 2, (Y(j - 1) + Y(j)) / 2, X(j), Y(j), (X(j) + X(j + 1)) / 2, (Y(j) + Y(j + 1)) / 2); };
    const fan = (k, L) => { const from = a.length; loop(L, 1, (...q) => add(k, 0, ...q)); for (let j = from; j < a.length; j++) { a[j][6] = L.x; a[j][7] = L.y; } };
    return { a, add, loop, fan };
  }
  /* one buffer: the parts of each group (main rivers, rivers, streams) lie together from north to south, so that a frame
     draws only the rows of the map in view */
  function load(groups) {
    const all = [], out = []; for (const a of groups) { a.sort((p, q) => p[1] - q[1]); out.push({ from: all.length, y: Float32Array.from(a, p => p[1]) }); for (const p of a) all.push(p); }
    const d = new Float32Array(all.length * 8); all.forEach((p, i) => d.set(p, i * 8)); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return { b, g: out, n: all.length };
  }
  function geometry(st) {
    const R = rvReady(); if (!R) return false;
    if (up.R !== R) { const by = [pieces(), pieces(), pieces(), pieces()]; for (const r of R.list) { const B = by[3 - r.cls]; if (B) rvPieces(r, (b, x, y, cx, cy, X, Y) => B.add(r.cls, b / 4, x, y, cx, cy, X, Y)); }
      const K = rvLook(1), Q = by[3]; for (const L of R.lakes) { Q.fan(8, L); for (const [k, z] of [[4, 1], [5, K.k1], [6, K.k2]]) Q.loop(L, z, (...q) => Q.add(k, 0, ...q)); } if (up.riv) gl.deleteBuffer(up.riv.b); up.riv = load(by.map(B => B.a)); up.R = R;
      up.lakes = R.lakes.map(L => [L.x, L.y, L.loop.reduce((m, v, i) => Math.max(m, Math.abs(v - (i & 1 ? L.y : L.x))), 0)]); up.is = null; }
    if (up.is !== st) { const by = [pieces(), pieces(), pieces(), pieces()]; if (st.nCold) { for (const r of R.list) { const B = by[3 - r.cls]; if (B) seaIcePieces(r, st, (w, first, x, y, cx, cy, X, Y) => B.add(7, w, x, y, cx, cy, X, Y)); }
      /* the line round it softens the edge of the triangles */
      for (const L of R.lakes) if (seaLakeIce(L, st)) { by[3].fan(9, L); by[3].loop(L, 1, (...q) => by[3].add(10, 0, ...q)); } } if (up.ice) gl.deleteBuffer(up.ice.b); up.ice = load(by.map(B => B.a)); up.is = st; }
    return true;
  }
  const from = (y, v) => { let a = 0, b = y.length; while (a < b) { const m = (a + b) >> 1; if (y[m] < v) a = m + 1; else b = m; } return a; };
  /* the two pictures: red the banks, green the water, blue the light on it, alpha the ice; and red the lakes' line, green
     their rings, blue their water. 0 when there is nothing to lay, 1 without a lake in view, 2 with one */
  function rivers(view, s, q, w, h, PW, PH, st, kind) {
    if (!geometry(st)) return 0; const K = rvLook(s), tier = kind === 'mini' ? 2 : rvTier(s);
    if (!mask) { mask = { fb: gl.createFramebuffer(), w: 0, h: 0 }; gl.bindFramebuffer(gl.FRAMEBUFFER, mask.fb); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, mask.fb); gl.viewport(0, 0, PW, PH);
    /* the second picture is for the lakes only, which few views have: it is made for the first that has one, and drawn only
       there (a third of a frame's time in full screen on a laptop) */
    const pic = (k, on) => { if (on) put(6 + k, gl.RGBA8, PW, PH, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, on ? up.tex[6 + k] : null, 0); };
    if (mask.w !== PW || mask.h !== PH) { mask.w = PW; mask.h = PH; mask.two = false; pic(1, false); pic(0, true); }
    const hw = w / 2 / s + 30, y0 = view.cy - h / 2 / s - 30, y1 = view.cy + h / 2 / s + 30, far = x => { const d = Math.abs(x - view.cx) % MAP_PW; return Math.min(d, MAP_PW - d); };
    const lakes = up.lakes.some(([x, y, r]) => far(x) < hw + r && y > y0 - r && y < y1 + r); if (lakes && !mask.two) { mask.two = true; pic(1, true); }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, lakes ? gl.COLOR_ATTACHMENT1 : gl.NONE]);
    gl.useProgram(prog[1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.bindVertexArray(up.rva);
    gl.uniform2f(ru.uC, view.cx, view.cy); gl.uniform2f(ru.uHalf, w * q / s / 2, h * q / s / 2); gl.uniform2f(ru.uRes, PW, PH); gl.uniform1f(ru.uQ, q);
    gl.uniform4f(ru.uMin, SEA_RIVICE_W / s, K.min[1], K.min[2], K.min[3]); gl.uniform4f(ru.uW, K.add, K.lake, K.ring, 0); gl.uniform4f(ru.uOn, K.bank ? 1 : 0, K.hi ? K.hiW : 0, K.r2 ? 1 : 0, K.hiMin);
    for (const B of [up.riv, up.ice]) { if (!B.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, B.b);
      B.g.forEach((g, j) => { if (j < 3 && 3 - j < tier) return; const a = from(g.y, y0), n = from(g.y, y1) - a; if (n < 1) return; gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, (g.from + a) * 32); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, (g.from + a) * 32 + 16);
        for (let t = Math.floor((view.cx - hw - MAP.W) / MAP_PW); t * MAP_PW < view.cx + hw; t++) { if (t * MAP_PW + MAP.W < view.cx - hw) continue; gl.uniform1f(ru.uOx, t * MAP_PW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }); }
    gl.disable(gl.BLEND); gl.bindVertexArray(up.va); gl.useProgram(prog[0]); return lakes ? 2 : 1;
  }

  /* The detail of the land in a movement goes by its speed: over QUICK CSS pixels a second (at the side of the map, for a
     zoom) it is drawn pixel for pixel, until it is under half of that again. A frame then takes the graphics chip about two
     fifths less, and a map that is held still is drawn in full 150 ms later (MAP_SETTLE), so the coarser land is never one
     to look at. */
  const QUICK = 500; let run = null;
  function quick(view, s, w, moving) {
    const t = performance.now(), r = run; run = { cx: view.cx, cy: view.cy, s, t, v: 0, on: false }; if (!moving || !r || t - r.t > 100) return false;
    let dx = view.cx - r.cx; dx -= Math.round(dx / MAP_PW) * MAP_PW; const px = Math.hypot(dx, view.cy - r.cy) * s + Math.abs(Math.log(s / r.s)) * w / 2;
    run.v = r.v / 2 + px / Math.max(t - r.t, 4) * 500; run.on = run.v > (r.on ? QUICK / 2 : QUICK); return run.on;
  }

  /* ── a frame: the land of this view; false when it could not be drawn (the 2D map then draws it) ──
     kind: which map (the canvas's data-map); it says whose colours, and whether there are seasons. copy: the drawing is not
     put under the map but left on its own canvas, for the caller to copy in the same task (picture()) */
  function draw(cv, T, view, s, col, ta, moving, kind = 'main', copy = false) {
    if (!ok || gl.isContextLost()) return false;
    if (Math.max(MAP.COLS, MAP.ROWS, Math.ceil(MAP.W * RLF_RS)) > maxTex) { why = 'size'; return false; }
    const wrap = cv.parentElement, dpr = mfxDpr(cv), w = cv.clientWidth, h = cv.clientHeight, PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (!wrap || !PW || !PH) return false;
    if (!copy && c.parentElement !== wrap) wrap.prepend(c); if (c.width !== PW || c.height !== PH) { c.width = PW; c.height = PH; }
    const dk = rlfDark(col), st = mglSeason(kind) ? seaState() : noSeason(), q = s * dpr; /* a frame of a drag: the same land, so its tables are not looked at again */
    if (!(moving && up.T === T && up.st === st && up.pal && up.kind === kind)) { grounds(st, kind); kinds(T, st, kind); holders(T); colours(T, col, st, dk, kind); fields(); up.kind = kind; }
    const F = up.sea, P = sfPal(col), flat = axMapFlat();
    let k = q * HEX_W < SOFT || (dpr < DENSE && !mapMoving(cv)) ? Math.min(moving ? SOFT_MOVE : 2, Math.sqrt(SOFT_MAX / (PW * PH))) : 1; if (k < 1.3) k = 1; const kSign = k; if (!copy && quick(view, s, w, moving)) k = 1; const TW = Math.round(PW * k), TH = Math.round(PH * k);
    const sg = signs(T, s, q, kSign, col, st, dk, flat, moving, kind), riv = rivers(view, s, q, w, h, PW, PH, st, kind);
    if (riv) { /* drawn pixel for pixel, or on a land twice the size; at 1.4 times the size it is smoothed */
      const l = TW % PW || TH % PH ? gl.LINEAR : gl.NEAREST; if (mask.l !== l) { mask.l = l; for (const t of [6, 7]) { gl.activeTexture(gl.TEXTURE0 + t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, l); } } }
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
    f1('uRiv', riv); if (riv) { const C = rvCols(col), K = rvLook(s), v4 = (s, k) => { const v = rgba(s); return [v[0] / 255, v[1] / 255, v[2] / 255, v[3] / 255 * k]; }; gl.uniform4fv(u.uRc, [...v4(C.b, 1), ...v4(K.bank ? C.w : C.f, 1), ...v4(C.hi, K.hiA), ...v4(C.dk ? C.i : C.b, K.r1 ? K.ringA : 0), ...v4(SEA_RIVICE[dk ? 'd' : 'l'], 1), ...v4(C.w, 1)]); } /* from afar the rivers are darker, the lakes are not */
    if (sg) gl.uniform4fv(u.uSg, sg.v); else gl.uniform4f(u.uSg, 0, 0, 0, 0);
    f1('uMute', lensOn(kind) ? 0.55 : 0); f1('uMuteAll', s <= 0.9 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (k > 1) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, TW, TH, 0, 0, PW, PH, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    draws++; return true;
  }
  /* taken off the page: the pictures the size of the screen are let go, the tables stay for the next visit */
  function hide() {
    if (!c) return; if (c.parentElement) c.remove(); if (c.width > 1) c.width = c.height = 1;
    if (soft && gl && !gl.isContextLost()) { gl.deleteRenderbuffer(soft.rb); gl.deleteFramebuffer(soft.fb); } soft = null;
    if (mask && gl && !gl.isContextLost()) { for (const t of [6, 7]) put(t, gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, null); mask.w = mask.h = 0; }
  }
  /* how long a frame takes here (mglProbe): frame draws one, done has the milliseconds */
  const time = (frame, done) => mglProbe(gl, frame, done);
  /* too slow here: the 2D map from now on */
  const stop = w => { why = w; ok = false; clearTimeout(wait); hide(); };
  return { start, ready: () => ok, why: () => why, draw, time, stop, hide, picture: () => c, at: () => (c ? c.parentElement : null), info: () => ({ ok, why, lost, draws, canvas: c, gl, up, sheet }), FS };
};

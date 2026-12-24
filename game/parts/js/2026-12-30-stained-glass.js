/*@eager: the cleaners of a nation's save drop a shield, charge, pattern, banknote portrait, coin face or portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── the Stained Glass Pack: thirty-five pieces of glass and lead, €1.99 (30 December 2026; docs/shop.md › The Stained Glass Pack) ─────────
   The owner chose the theme from a list ("Do 10, 1,99 too"), asked for no music and for two more card backs and two more pieces of
   money instead, saw every piece on a design sheet and said "Build it as drawn". The patron is a tortoise, Saint Pending: a quill in
   one hand, the in-tray in the other, a halo behind. The pieces and where they live:
     the arms    sh-quatrelight, a barbed quatrefoil with a beaded border of glass; c-saintpending
     the flag    e-windowmoth, fp-rosewindow, f-rubycobalt
     the banner  p-grisaille
     the map     pn-glassspire, te-panes, tb-jewellead, hx-opaline, pl-eastwindow (the poster as a great window)
     the name    t-semitransparent, cd-nave (CSS), s-clear, a-amethyst (CSS), m-donor (CSS)
     passport    in-heldup, ps-windowseat (vtSeat, from 0530)
     letters     lp-i-afternoon, ls-vt-bullseye, lg-vt-goodlight, lm-riverdawn
     money       cn-rosace, cx-glassthread (strip 6), cv-patron (a portrait, the first one sold), cm-goldruby, cs-lancet
     portraits   rp-halo (headwear 49) and rp-rosespecs (detail 36)
     newer parts np-leadlight (CSS), mo-earthlight, pb-tortoisehare, pb-mothlamp, pb-peacock (functions/parpari-core.js)
     an office   of-chapel (src/office/decor.json, 1130)
   What must be there the moment a nation is drawn is here, made from numbers with the Floating World Pack's kit (FWK) and the
   pack's own (VTK). The large pictures are the lazy page game/lazy/vtart.js, asked for the first time one is about to show
   (vtArt); until then each has a plain stand-in. The words in the pack's own letters are outlines, not a font */
const VTK=(()=>{
  const {q,uid,P,L,C,G,R,lg,rg,round,ln,el,keep,mould,cast,rnd}=FWK;
  const B={lead:'#17131f',leadh:'#7d7690',stone:'#b9ad9b',stoned:'#7d7062',stonel:'#ddd3c3',cream:'#fdf3dc',milk:'#fbeccb',rub:'#c3142d',rubd:'#7d0a22',cob:'#1f47b8',cobd:'#122a78',amb:'#f3a51c',ambd:'#b5640c',ambl:'#ffd45e',eme:'#12805a',emel:'#46bb7e',vio:'#6b2fa3',viod:'#3b1664',viol:'#a56fd8',ros:'#ee8ba6',ink:'#241a33'};
  const st=(w=2,c=B.lead)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`,clip=(id,d,body)=>`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
  /* mouth-blown glass: five tones of each colour, no two panes the same */
  const TON={r:[B.rub,'#d5253a','#a80f28','#e0384a','#b8122b'],b:[B.cob,'#2b5bd0','#1a3a9c','#3a72e0','#2350c2'],a:[B.amb,'#ffc03f','#e58f12','#ffd061','#f0b02c'],g:[B.eme,'#1c9a68','#0c6a4b','#36b077','#138a60'],v:[B.vio,'#7f3dbb','#56238a','#9250cc','#6f33aa'],w:[B.milk,'#fff7e2','#f3e0b6','#fdf0d2','#f7e7c4'],s:['#7fb6ef','#9ccbf7','#65a2e2','#b0d7fa','#86bdf2'],p:[B.ros,'#f7a5ba','#e07593','#fbbccb','#ec92aa'],k:['#2a2140','#342a50','#221a36','#3b3058','#2a2140'],o:['#e8691c','#f5832f','#cc5410','#fa9a48','#e0701f']};
  const tone=(k,i)=>TON[k]?TON[k][((i%5)+5)%5]:k,pol=(x,y,r,a)=>[x+r*Math.cos(a*Math.PI/180),y+r*Math.sin(a*Math.PI/180)],pt=p=>q(p[0])+','+q(p[1]),pd=p=>p.length?'M'+p.map(pt).join('L')+'Z':'';
  /* the shapes of a window: a piece of a ring, a petal, a circle, a pointed light, a foil of n lobes */
  function sector(x,y,r0,r1,a0,a1){const b=a1-a0>180?1:0;return r0>0?`M${pt(pol(x,y,r0,a0))}L${pt(pol(x,y,r1,a0))}A${q(r1)},${q(r1)} 0 ${b} 1 ${pt(pol(x,y,r1,a1))}L${pt(pol(x,y,r0,a1))}A${q(r0)},${q(r0)} 0 ${b} 0 ${pt(pol(x,y,r0,a0))}Z`:`M${q(x)},${q(y)}L${pt(pol(x,y,r1,a0))}A${q(r1)},${q(r1)} 0 ${b} 1 ${pt(pol(x,y,r1,a1))}Z`;}
  const petal=(x,y,r0,r1,a,h)=>{const m=r0+(r1-r0)*.62,k=q(m*Math.sin(h*Math.PI/180)*1.02);return `M${pt(pol(x,y,r0,a-h*.35))}L${pt(pol(x,y,m,a-h))}A${k},${k} 0 0 1 ${pt(pol(x,y,m,a+h))}L${pt(pol(x,y,r0,a+h*.35))}Z`;};
  const circ=(x,y,r,s=1)=>`M${q(x-r)},${q(y)}a${q(r)},${q(r)} 0 1,${s} ${q(2*r)},0a${q(r)},${q(r)} 0 1,${s} ${q(-2*r)},0Z`;
  const lancet=(x,y,w,h)=>{const a=w/2,s=y-h+w*.9;return `M${q(x-a)},${q(y)}V${q(s)}C${q(x-a)},${q(s-w*.5)} ${q(x-a*.42)},${q(y-h+w*.12)} ${q(x)},${q(y-h)}C${q(x+a*.42)},${q(y-h+w*.12)} ${q(x+a)},${q(s-w*.5)} ${q(x+a)},${q(s)}V${q(y)}Z`;};
  const foil=(x,y,r,n,a0=-90,k=.56)=>{const c=r*(1-k),rr=r*k,h=180/n,o=c*Math.cos(h*Math.PI/180)+Math.sqrt(Math.max(0,rr*rr-(c*Math.sin(h*Math.PI/180))**2)),ix=i=>pt(pol(x,y,o,a0+h+i*2*h));let d='M'+ix(-1);for(let i=0;i<n;i++)d+=`A${q(rr)},${q(rr)} 0 ${n<5?1:0} 1 ${ix(i)}`;return d+'Z';};
  /* panes cut by hand: the cells round scattered points; with per=[w,h] they repeat without a seam */
  function cells(x,y,w,h,pts,per=null){const all=per?pts.flatMap(p=>[-1,0,1].flatMap(i=>[-1,0,1].map(j=>[p[0]+i*per[0],p[1]+j*per[1]]))):pts,m=per?Math.max(w,h):0,box=[[x-m,y-m],[x+w+m,y-m],[x+w+m,y+h+m],[x-m,y+h+m]];
    return pts.map(p=>{let poly=box;for(const o of all){if(o[0]===p[0]&&o[1]===p[1])continue;const mx=(p[0]+o[0])/2,my=(p[1]+o[1])/2,nx=o[0]-p[0],ny=o[1]-p[1],f=v=>(v[0]-mx)*nx+(v[1]-my)*ny,out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a),fb=f(b);if(fa<=0)out.push(a);if(fa*fb<0){const t=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}poly=out;if(!poly.length)break;}return poly;});}
  const scatter=(x,y,w,h,n,seed,wrap=false)=>{const Rn=rnd(seed),o=[];for(let i=0;i<n;i++){let best=null,bd=-1;for(let k=0;k<14;k++){const c=[x+Rn()*w,y+Rn()*h];let m=1e9;for(const s of o){let dx=Math.abs(s[0]-c[0]),dy=Math.abs(s[1]-c[1]);if(wrap){dx=Math.min(dx,w-dx);dy=Math.min(dy,h-dy);}m=Math.min(m,Math.hypot(dx,dy));}if(m>bd){bd=m;best=c;}}o.push(best);}return o;};
  /* a pane a little smaller than its hole, its corners rounded: the gap is the lead */
  const area=p=>p.reduce((A,a,i)=>{const b=p[(i+1)%p.length];return A+a[0]*b[1]-b[0]*a[1];},0);
  function inset(p,g){const n=p.length,s=area(p)>0?1:-1,e=p.map((a,i)=>{const b=p[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return [a[0]-dy/l*s*g,a[1]+dx/l*s*g,dx,dy];});return e.map((a,i)=>{const b=e[(i+n-1)%n],D=b[2]*a[3]-b[3]*a[2];if(Math.abs(D)<1e-6)return [a[0],a[1]];const t=((a[0]-b[0])*a[3]-(a[1]-b[1])*a[2])/D;return [b[0]+b[2]*t,b[1]+b[3]*t];});}
  const roundP=(p,r)=>{const n=p.length;let d='';for(let i=0;i<n;i++){const b=p[i],u=k=>{const l=Math.hypot(k[0]-b[0],k[1]-b[1]),t=Math.min(r,l/2.2)/l;return pt([b[0]+(k[0]-b[0])*t,b[1]+(k[1]-b[1])*t]);};d+=`${i?'L':'M'}${u(p[(i+n-1)%n])}Q${pt(b)} ${u(p[(i+1)%n])}`;}return d+'Z';};
  /* ── the Moth at the Window (100 × 96), cut from panes; one path in one colour, the eyes on its wings left open ── */
  const HMP=[[[47,33],[36,25],[33,39],[46,50]],[[36,25],[20,15],[20,32],[33,39]],[[20,15],[2,11],[6,25],[20,32]],[[20,32],[6,25],[11,39],[19,50]],[[33,39],[20,32],[19,50],[33,52]],[[46,53],[33,54.5],[33,67],[47.5,68]],[[33,54.5],[19,53.5],[13,63],[33,67]],[[13,63],[16,75],[27,83],[33,67]],[[33,67],[27,83],[36,93],[42,80],[47.5,68]]];
  const moth=()=>keep('vtmoth',()=>{let d='';for(const p of HMP)for(const k of [p,p.map(([x,y])=>[100-x,y])])d+=roundP(inset(area(k)<0?[...k].reverse():k,1.15),2.2);
    return d+'M50,29C54,33 54.5,42 54,52C53.5,65 52.5,76 50,84C47.5,76 46.5,65 46,52C45.5,42 46,33 50,29Z'+circ(50,24,4.6)+'M47,20.5C42,12 35,7 27,5.5C26,5.3 25.7,3.5 27,3.5C37,4.5 45,10 49.5,19ZM53,20.5C58,12 65,7 73,5.5C74,5.3 74.3,3.5 73,3.5C63,4.5 55,10 50.5,19Z'+[[24,40.5,2.6],[76,40.5,2.6],[23,70,2.5],[77,70,2.5]].map(a=>circ(...a,0)).join('');});
  /* ── Saint Pending (200 × 290), facing left: the glass in one colour, the lead in another; base: on his two ledgers. In his own
     colours he is on the lazy page ── */
  const SH='M100,98C139,98 170,128 175,172C180,217 152,256 100,258C48,256 20,217 25,172C30,128 61,98 100,98Z',PL='M100,112C128,112 146,134 149,170C152,208 134,240 100,242C66,240 48,208 51,170C54,134 72,112 100,112Z';
  const HD='M118,122C119,106 124,96 127,82C132,58 121,33 98,28C80,24 62,31 55,44C49,49 42,54 40,62C39,68 41,73 45,74C47,79 52,81 58,81C68,82 77,84 81,90C84,98 82,110 80,122C92,130 108,130 118,122Z';
  const ARML='M56,132C42,128 33,120 28,108C26,100 14,100 12,109C9,120 20,142 34,153C41,158 50,158 55,152Z',ARMR='M146,140C160,146 168,158 163,172C158,186 140,196 122,199C112,200 108,190 114,184C126,178 136,172 140,164Z',LEG='M-19,-22C-20,-8 -22,2 -21,8C-20,13 -14,14 -10,13H12C18,13 21,9 19,3C16,-6 15,-14 16,-22Z';
  const saint=(col,lead,sw=3.4,base)=>cast(mould('vtsaint'+sw+(base?'b':''),()=>{
    const c='\u0002',d='\u0003',w=sw,s=st(w,d),W=k=>q(w*k),leg=(x,m)=>G(`translate(${x} 246) scale(${m} 1)`,P(LEG,c,s)+ln('M-13,12V6M-5,12.5V6M3,12.5V6M11,12.5V6',d,W(.8))),x=(r,t)=>[100+90*r*Math.cos(t),178+92*r*Math.sin(t)];let ry='',rl='';
    for(let i=0;i<20;i++)ry+=`M${pt(pol(92,56,40,i*18))}L${pt(pol(92,56,53,i*18))}`;for(let i=0;i<22;i++){const a=(i/22*360-90)*Math.PI/180;rl+=`M${pt(x(.5,a))}L${pt(x(1.1,a))}`;}
    return P(circ(92,56,53),c,s)+ln(ry,d,W(.62))+C(92,56,39,'none',st(W(.8),d))+(base?P('M30,272H168C172,272 172,287 168,287H30ZM36,257H176V272H36C30,272 30,257 36,257Z',c,s)+ln('M60,273V286M70,273V286M146,258V271M155,258V271',d,W(.6)):'')+leg(64,1)+leg(138,-1)+P(SH,c)+clip(uid('r'),SH,ln(rl,d,W(.8)))+ln(SH,d,w)
      +P(PL,c)+clip(uid('p'),PL,ln('M100,112V243M46,136Q73,145 100,141Q127,145 154,136M46,165Q73,170 100,168Q127,170 154,165M46,198Q73,194 100,196Q127,194 154,198M46,225Q73,215 100,219Q127,215 154,225',d,W(.8)))+ln(PL,d,w)
      +P(HD,c,s)+ln('M120,92C110,98 96,98 85,95M118,103C108,109 95,109 84,106M118,114C107,120 93,120 82,117',d,W(.66))+ln('M43,66C54,69 66,68 78,64C81,63 83,60 83,58',d,W(.85))+C(48,55,1.5+w*.15,d)+C(72,48,8.5,c,st(W(.8),d))+C(70,50,3.6,d)+P('M62.5,46C64,38 78,36 81.5,45C75,44 68,45 62.5,46Z',c,st(W(.7),d))+C(70,49.5,13,'none',st(W(.8),d))+ln('M83,48C92,44 102,44 112,50',d,W(.8))
      +G('translate(17 112) rotate(-14) scale(1.15)',P('M0,0C-6,-18 -10,-40 -2,-64C4,-54 14,-34 6,-10L1.5,0Z',c,st(W(.87),d))+ln('M0,2C0,-18 0,-36 -1,-56M0,-12L-6,-20M0,-24L-7,-33M0,-12L6,-20M.5,-24L7,-33',d,W(.52)))+P(ARML,c,s)+ln('M13,112L20,114M14,119L22,119',d,W(.7))
      +G('translate(118 176) rotate(-4)',P('M-30,-10L-26,-27L22,-30L28,-12Z',c,s)+P('M-27,-13L-25,-36L20,-33L25,-13Z',c,s)+ln('M-19,-29L13,-27M-19,-23L8,-21.5',d,W(.6))+P('M-3,-35L4,-34.5L5,-12H-3Z',c,st(W(.7),d))+P('M-36,-14H34L30,6H-32Z',c,s)+ln('M-10,-4H9',d,w))+P(ARMR,c,s)+ln('M114,188L121,186M116,195L123,192',d,W(.7));
  }),col,lead);
  const saintAt=(x,y,s,c,d,sw,flip=1,base)=>G(`translate(${q(x)} ${q(y)}) scale(${(s*flip).toFixed(4)} ${s}) translate(-100 -146)`,saint(c,d,sw,base));
  return {q,uid,P,L,C,G,R,lg,rg,round,ln,el,keep,mould,cast,rnd,B,st,clip,TON,tone,pol,pt,pd,sector,petal,circ,lancet,foil,cells,scatter,area,inset,roundP,HMP,moth,saint,saintAt,SAINT:{SH,PL,HD,ARML,ARMR,LEG}};
})();

/* ── the large pictures: a lazy page of the pack's own, as the State Banquet Pack's (sqArt) ── */
LZ_API.vtart=()=>({VTK});
const VT_ART={ask:false};
function vtArt(){
  try{const m=LZ.mods.vtart;if(m)return m;
    if(!VT_ART.ask&&!LZ.bad.vtart){VT_ART.ask=true;lzLoad('vtart').then(vtCome,()=>{VT_ART.ask=false;});}
  }catch(e){}
  return null;
}
function vtCome(){
  const m=LZ.mods.vtart;if(!m)return;SHOP_PIN['pn-glassspire']=m.pin('pn-glassspire')||SHOP_PIN['pn-glassspire'];
  try{const el=document.createElement('style');el.id='vt-art';el.textContent=':root{'+[['nave','card','nave'],['bull','wax','bull'],['post','post','river'],...['strip','cast','gems','panel','banner','boss','donor','donorr'].map(k=>[k,'paper',k])].map(([v,k,id])=>`--vt-${v}:url("${pkUrl(k,id)}")`).join(';')+'}';document.head.appendChild(el);}catch(e){}
  try{for(const e of document.querySelectorAll('path[data-vt]'))e.setAttribute('d',m.say(e.dataset.vt));for(const e of document.querySelectorAll('g[data-vtg]'))e.innerHTML=VTK.cast(m.part(e.dataset.vtg));}catch(e){}
  try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}
/* words and small drawings that come with the pictures: a path that waits for its words says which (data-vt), a group that waits
   for its drawing says so too (data-vtg), and vtCome fills them */
const vtSay=k=>{const m=vtArt();return m?m.say(k):'M0,0';},vtWord=(k,c,x,y,s,a)=>`<path data-vt="${k}" d="${vtSay(k)}" fill="${c}" transform="translate(${x} ${y}) scale(${s})"${a?' '+a:''}/>`;
const vtPart=(k,t)=>{const m=vtArt();return `<g data-vtg="${k}" transform="${t}">${m?VTK.cast(m.part(k)):''}</g>`;};

/* ── 1. the Quatrefoil Light, a shield: four lobes and four points, a border of ruby and cobalt with a pearl between each two, and
   the field leaded in quarries. The border is drawn over the field, so charges and a bordure keep inside it ── */
const vtQuatre=(o,z=1)=>{const {q}=VTK,X=v=>q(50+(v-50)*z),Y=v=>q(60+(v-60)*z),x0=17+o,y0=20+o,r1=22.6-o,r2=24.3-o,h1=Math.sqrt(r1*r1-(25.1-y0)**2),h2=Math.sqrt(r2*r2-(26.8-x0)**2),g1=25.1<y0?1:0,g2=26.8<x0?1:0,a=(r,g,x,y)=>`A${q(r*z)},${q(r*z)} 0 ${g} 1 ${X(x)},${Y(y)}`;
  return `M${X(x0)},${Y(y0)}H${X(50-h1)}${a(r1,g1,50+h1,y0)}H${X(100-x0)}V${Y(60-h2)}${a(r2,g2,100-x0,60+h2)}V${Y(120-y0)}H${X(50+h1)}${a(r1,g1,50-h1,120-y0)}H${X(x0)}V${Y(60+h2)}${a(r2,g2,x0,60-h2)}Z`;};
const VT_SH=vtQuatre(0),VT_SHI=vtQuatre(8.2),VT_SHB=VT_SH+vtQuatre(8.2,.83);
const vtRim=()=>VTK.keep('vtrim',()=>{const {B,P,L,ln,round}=VTK,M=vtQuatre(4.3),run=(c,w,d,o)=>L(M,c,w,`pathLength="60" stroke-dasharray="${d}" stroke-dashoffset="${o}"`);
  return P(VT_SH+VT_SHI,B.lead,'fill-rule="evenodd"')+run('#d5253a',5.2,'1.5 2.5',-.25)+run('#2f63d8',5.2,'1.5 2.5',-2.25)+L(M,'#fff3d6',2.7,`stroke-linecap="round" pathLength="60" stroke-dasharray=".01 1.99"`)+ln(VT_SHI,B.lead,2.2)+ln(VT_SHI,B.leadh,.5,'opacity=".6" transform="translate(-.3 -.3)"');});
/* the quarries, on the field and under the charges (0160 asks for them) */
const vtQuarry=()=>VTK.keep('vtquarry',()=>{let d='';for(let i=-14;i<20;i++)d+=`M${i*10},0L${i*10+70},120M${i*10+70},0L${i*10},120`;return VTK.L(d,'#fff',4.4,'opacity=".13"')+VTK.L(d,'#0c0814',.8,'opacity=".5"');});
CZ_SHIELDS.quatrelight='Quatrefoil light';CZ_SH_SHOP.quatrelight='sh-quatrelight';
czShieldPath=(f=>function(s){return s==='quatrelight'?VT_SH:f.apply(this,arguments);})(czShieldPath);
czArmsSVG=(f=>function(a,o){const h=f.apply(this,arguments);return a&&a.s==='quatrelight'?h.replace(/<path d="[^"]*" class="cz-ol"/,m=>vtRim()+m):h;})(czArmsSVG);
czChargePos=(f=>function(a){
  if(!a||a.s!=='quatrelight')return f.apply(this,arguments);
  let y=60,s=.66;if(a.c==='c-saintpending'&&!a.d&&!a.cn)s=.78;if(a.d==='chief'){y=68;s*=.74;}else if(a.d==='bordure')s*=.8;else if(CZ_ORD[a.d])s*=.92;return {x:50,y,s};
})(czChargePos);
czDivBody=(f=>function(d,b,sp){return d==='bordure'&&sp===VT_SH?`<path d="${VT_SHB}" fill="${b}" fill-rule="evenodd"/>`:f.apply(this,arguments);})(czDivBody);
agLayer=(f=>function(key,m){return f.call(this,key,key==='sh|quatrelight'?`<path d="${VT_SHI}"/>`:m);})(agLayer);
czChargeSpots=(f=>function(a){
  const sp=f.apply(this,arguments);if(!a||a.s!=='quatrelight'||a.cn!==2&&a.cn!==3||a.ca&&a.ca!=='pale'&&a.ca!=='fess')return sp;
  const p=czChargePos(a);return czArrFit(a,sp,typeof a.px==='number'?a.px:p.x,typeof a.py==='number'?a.py:p.y,a.ps||1);
})(czChargeSpots);

/* ── 2. Saint Pending, a charge for the arms.
   3. the Moth at the Window, an emblem for the flag: cut from panes in one colour ── */
czCharge=(f=>function(k,c,d,flat){return k==='saintpending'?VTK.saintAt(51,51,.335,c,d,flat?3.8:4.8,1,1):f.apply(this,arguments);})(czCharge);
CZ_CHB.saintpending='a tortoise with a halo, a quill in one hand and an in-tray in the other';
EMBLEMS['e-windowmoth']='Moth at the Window';if(!CZ_EMBS.includes('e-windowmoth'))CZ_EMBS.push('e-windowmoth');FG_EU.add('e-windowmoth');
czEmblemSVG=(f=>function(e,x,y,r,col){
  if(e!=='e-windowmoth')return f.apply(this,arguments);
  const {q,moth}=VTK,s=r/43;return `<path transform="translate(${q(x-50*s)},${q(y-48*s)}) scale(${s.toFixed(4)})" d="${moth()}" fill="${col}"/>`;})(czEmblemSVG);

/* ── 4. the Rose Window, a flag pattern: the first colour the wall of quarries, the second and the third the petals and the ring;
   the nation's emblem is the light in the middle. The tones of the glass are white and black laid over the three colours ── */
const vtRose=()=>VTK.mould('vtrose',()=>{
  const {R,P,C,ln,pol,sector,petal,circ}=VTK,X=150,Y=100,[a,b,c,k]=['\u0002','\u0003','\u0004','\u0005'],f={[a]:'',[b]:'',[c]:''},g={...f},t=['','','','',''],e1=[],e2=[],on=(o,ed,d,col,i)=>{o[col]+=d;t[i%5]+=d;ed.push(d);};
  for(let i=0;i<24;i++)on(f,e1,sector(X,Y,101,200,i*15-97.5,i*15-82.5),a,i%2?i:i+2);for(let i=0;i<12;i++)on(f,e1,sector(X,Y,92,101,i*30-105,i*30-75),i%2?c:b,i);
  for(let i=0;i<12;i++)on(g,e2,petal(X,Y,46,88,i*30-90,13.2),i%2?c:b,i);for(let i=0;i<12;i++)on(g,e2,circ(...pol(X,Y,81.5,i*30-75),5.6),a,i%2?0:3);
  return R(0,0,300,200,a)+P(f[b],b)+P(f[c],c)+C(X,Y,92,'#0c0814','opacity=".46"')+[b,c,a].map(v=>P(g[v],v)).join('')+P(t[0],'#fff','opacity=".2"')+P(t[2],'#000','opacity=".16"')+P(t[3],'#fff','opacity=".09"')+P(t[4],'#000','opacity=".07"')
    +ln(e1.join(''),k,2.6)+ln(circ(X,Y,92)+e2.join(''),k,3)+C(X,Y,43,a,`stroke="${k}" stroke-width="4"`)+C(X,Y,43,'#fff','opacity=".18"')+C(X,Y,38,'none',`stroke="${c}" stroke-width="2.2"`);});
FG_PAT.rosewindow=(a,b,c)=>[VTK.cast(vtRose(),a,b,c,cuMix(a,'#0c0814',.74)),150,100,.64];
PATTERNS.rosewindow=['Rose Window',3];FG_PU.rosewindow='fp-rosewindow';FG_PFB.rosewindow='centre';FG_UNDER.rosewindow=2;

/* ── 5. Ruby and Cobalt, a frame: the jewelled border of an old window. Drawn 358 wide with the flag 300 of them ── */
const VT_FZ=300/358;
CZ_FR['f-rubycobalt']=[28*VT_FZ,28*VT_FZ,300*VT_FZ,33*VT_FZ].map(VTK.q);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-rubycobalt')return f.apply(this,arguments);
  return vtJewels().map(b=>`<g transform="translate(${VTK.q(28*VT_FZ)} ${VTK.q(28*VT_FZ)}) scale(${VT_FZ.toFixed(5)})">${VTK.cast(b)}</g>`);
})(czFrameArt);
function vtJewels(){
  const {B,R,P,C,G,ln,lg,st,mould,tone,foil}=VTK,out='M-25,-25H325V225H-25Z',flag='M0,0H300V200H0Z';
  return [mould('vtjewA',()=>{
      const gem=(c,l)=>`<g id="\u0001${c}"><path d="M0,0H19V17H0Z" ${st(1.7)}/>${P('M9.5,3L16,8.5L9.5,14L3,8.5Z',l,'opacity=".55"')}</g>`,
        bar=(x,y,n,len,a)=>{const s=len/n;let o='';for(let i=0;i<n;i++){const u=VTK.q(i*s);o+=`<use href="#\u0001${i%2?'b':'r'}" x="${u}" fill="${tone(i%2?'b':'r',i+a/90)}"/><use href="#\u0001p" x="${VTK.q(i*s+19)}"/>`;}return G(`translate(${x} ${y}) rotate(${a})`,o);};
      return `<defs>${gem('r','#ff9aa0')+gem('b','#86bdf2')}<g id="\u0001p">${R(0,0,5.6,17,'#1a1424',st(1.2))+[3,8.5,14].map(y=>C(2.8,y,1.9,'#fff3d6')).join('')}</g></defs>`+R(-21,-18,350,250,'#000','opacity=".2"')+P(out,B.lead,st(5))+bar(2,-21,12,296,0)+bar(2,204,12,296,0)+bar(-4,2,8,196,90)+bar(321,2,8,196,90)
        +[[-12.5,-12.5],[312.5,-12.5],[-12.5,212.5],[312.5,212.5]].map(([x,y])=>R(x-10,y-10,20,20,tone('g',1),st(1.7))+P(foil(x,y,9,4,-90,.5),B.ambl,st(1.3))+C(x,y,2.6,B.rub,st(1))).join('');}),
    mould('vtjewB',()=>`<defs>${lg('\u0001g',[[0,'#fff',.22],[.5,'#fff',0],[1,'#000',.16]],1,1)}</defs>`+ln(flag,B.lead,4)+ln(flag,B.leadh,.9,'opacity=".7" transform="translate(-.6 -.6)"')+ln(out,B.leadh,1,'opacity=".7" transform="translate(-.7 -.7)"')+P(out+'M0,0V200H300V0Z','url(#\u0001g)','fill-rule="evenodd"'))];
}

/* ── 6. Grisaille, a banner pattern in one colour: grey glass, a leaf painted in every quarry ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-grisaille')return f.apply(this,arguments);
  const {P,L,G,C,ln,keep}=VTK,id='czp'+(++czSeq),b=keep('vtgris',()=>{const c='currentColor',X='M0,0L84,112M84,0L0,112',leaf=(x,y)=>G(`translate(${x} ${y})`,ln('M0,26C0,12 0,2 0,-8',c,1.6)+P('M0,-30C6,-22 7,-14 0,-6C-7,-14 -6,-22 0,-30ZM0,2C8,-8 17,-9 23,-5C20,3 11,8 0,6ZM0,2C-8,-8 -17,-9 -23,-5C-20,3 -11,8 0,6ZM0,16C6,9 12,8 16,11C14,17 8,20 0,19ZM0,16C-6,9 -12,8 -16,11C-14,17 -8,20 0,19Z',c));
    return L(X,c,3)+[7,-7].map(y=>L(X,c,.8,`transform="translate(0 ${y})" opacity=".8"`)).join('')+[[42,12],[42,124],[0,68],[84,68]].map(a=>leaf(...a)).join('')+[[42,56],[0,0],[84,0],[0,112],[84,112]].map(a=>C(...a,5,c)).join('');});
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><pattern id="${id}" width="84" height="112" patternUnits="userSpaceOnUse">${b}</pattern></defs><rect width="1000" height="320" fill="url(#${id})"/></svg>`;
})(czPatSVG);

/* ── 7. the Glass Spire beside the capital: all window and no wall. A few plain panes, until the drawing with its tracery has come ── */
const VT_SPIRE=[['M58.9,23.5L62,6.3L65.1,23.5Z','#1f47b8'],['M48.4,46.8L48.4,44.6L75.7,44.6L75.7,46.8Z','#b9ad9b'],['M51.5,44.6L51.5,30.8L54.1,26.3L56.8,30.8L56.8,44.6Z','#ddd3c3'],['M67.3,44.6L67.3,30.8L69.9,26.3L72.5,30.8L72.5,44.6Z','#ddd3c3'],['M56.4,44.6L56.4,28.5L62,20.7L67.6,28.5L67.6,44.6Z','#ddd3c3'],['M52.5,43.1V35.2Q52.5,33.4 54.1,32.6Q55.7,33.4 55.7,35.2V43.1Z','#1f47b8'],['M68.3,43.1V35.2Q68.3,33.4 69.9,32.6Q71.5,33.4 71.5,35.2V43.1Z','#1f47b8'],['M57.5,43.1V33.2Q57.5,31.3 59.2,30.5Q60.9,31.3 60.9,33.2V43.1Z','#c3142d'],['M63.1,43.1V33.2Q63.1,31.3 64.8,30.5Q66.5,31.3 66.5,33.2V43.1Z','#c3142d'],['M60.3,43.1V31.2Q60.3,29.3 62,28.4Q63.8,29.3 63.8,31.2V43.1Z','#f3a51c'],['M60.3,25.9a1.7,1.7 0 1 0 3.4,0a1.7,1.7 0 1 0 -3.4,0Z','#a56fd8']];
SHOP_PIN['pn-glassspire']=VT_SPIRE.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-glassspire',VT_SPIRE);

/* ── 8. Leaded Panes, the land on the map: the nation's own colour as a window, no two panes alike. One tile, 60 by 52, that repeats
   without a seam; far out the glint and the light on the lead are left off ── */
const vtPane=()=>VTK.keep('vtpane',()=>{const W=60,H=52,{q,pd,scatter,cells}=VTK,o={l0:'',l1:'',l2:'',d0:'',d1:'',ed:'',gl:''};
  cells(0,0,W,H,scatter(0,0,W,H,34,11,true),[W,H]).forEach((p,i)=>{const k=['l0','d0','l1','d1','l2','','l0','d0',''][i%9];
    for(const X of [-W,0,W])for(const Y of [-H,0,H]){const z=p.map(([x,y])=>[x+X,y+Y]),xs=z.map(v=>v[0]),ys=z.map(v=>v[1]);if(Math.max(...xs)<-1||Math.min(...xs)>W+1||Math.max(...ys)<-1||Math.min(...ys)>H+1)continue;
      const d=pd(z),m=[xs.reduce((s,v)=>s+v,0)/z.length,ys.reduce((s,v)=>s+v,0)/z.length];if(k)o[k]+=d;o.ed+=d;o.gl+=`M${q(m[0]-2.2+(i%3)*.5)},${q(m[1]+.6)}l${q(1.3+(i%4)*.3)},${q(-2.6-(i%3)*.5)}`;}});
  return o;});
/* what a tile is made of, from the bottom up: [the path, its colour, how strongly, a line's width, how far it is moved] */
const VT_PL=[['l0','#fff',.12],['l1','#fff',.28],['l2','#fff',.46],['d0','#0a0618',.12],['d1','#0a0618',.24],['gl','#fff',.5,.7],['ed','#17131f',.9,.95],['ed','#fff',.5,.22,-.3]];
let VT_PP=null;
CTG_TE.push('te-panes');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-panes')return f.apply(this,arguments);
  const px=M.s*HEX_W;if(M.draft||px<7||!cells.length)return;const far=px<13;
  if(!VT_PP){VT_PP={};const d=vtPane();for(const k in d)VT_PP[k]=new Path2D(d[k]);}
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;g.beginPath();for(const i of cells){hexFill(g,i,HEX_R+0.4);const x=MAP.cx[i],y=MAP.cy[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  g.clip();g.globalAlpha=.55;g.fillStyle=col;g.fill();g.lineCap='round';g.lineJoin='round';
  for(let j=Math.floor((y0-HEX_R)/52);j*52<y1+HEX_R;j++)for(let i=Math.floor((x0-HEX_R)/60);i*60<x1+HEX_R;i++)for(const [k,c,a,w,m] of VT_PL){
    if(far&&(k==='gl'||m))continue;g.save();g.translate(i*60+(m||0),j*52+(m||0));g.globalAlpha=far&&w?.5:a;if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(VT_PP[k]);}else{g.fillStyle=c;g.fill(VT_PP[k]);}g.restore();}
})(ctgFinish);
/* the same panes for the Shop's and Customise's picture of the land */
function vtPanesSVG(ownD,id,col){const {P,ln}=VTK,d=vtPane();
  return `<defs><pattern id="${id}m" x="9" y="8" width="60" height="52" patternUnits="userSpaceOnUse">${VT_PL.map(([k,c,a,w,m])=>w?ln(d[k],c,w,`opacity="${a}"${m?` transform="translate(${m} ${m})"`:''}`):P(d[k],c,`fill-opacity="${a}"`)).join('')}</pattern></defs><path d="${ownD}" fill="${col}" fill-opacity=".55"/><path d="${ownD}" fill="url(#${id}m)"/>`;}

/* ── 9. Jewelled Lead, the border on the map: ruby, cobalt and amber set in lead, a pearl between each two. The jewels are counted
   along the whole border, always so many threes, so they meet where the line closes ── */
function vtLead(segs){
  const {q}=VTK;return mdLoops(segs).map(l=>{let tot=0;l.forEach((p,i)=>{const b=l[(i+1)%l.length];tot+=Math.hypot(b[0]-p[0],b[1]-p[1]);});const n=Math.max(6,Math.round(tot/31.2)*6);return {d:'M'+l.map(p=>q(p[0])+','+q(p[1])).join('L')+'Z',n,u:tot/n};});
}
/* the lead under them [colour, width, how strongly], and the jewels: [where the first one starts, every how many, its length, its width, its colour] */
const VT_LL=[['#17131f',5.3,1],['#7d7690',4.7,.55],['#17131f',4.2,1]],VT_LJ=[[.2,3,.6,3.1,'#e2263d'],[1.2,3,.6,3.1,'#3b78ee'],[2.2,3,.6,3.1,'#ffc02e'],[.28,3,.34,.9,'#ff9aa2'],[1.28,3,.34,.9,'#a5c8ff'],[2.28,3,.34,.9,'#fff0b0'],[0,1,.002,1.5,'#fff5de']];
CTG_TB.push('tb-jewellead');
const VT_LEADS=new WeakMap();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-jewellead')return f.apply(this,arguments);
  const s=M.s,T=M.T,out=(i,j)=>j<0||T.owner[j]!==o;g.lineJoin='round';g.lineCap='round';
  if(M.draft||HEX_R*s<6.5){g.beginPath();edgeList(g,cells,out);for(const [c,w] of [[M.col.sheet,Math.max(3.4,(mine?5.6:4.8)/s)],['#17131f',Math.max(2.8,(mine?4.6:4)/s)],['#d5253a',Math.max(1.4,(mine?2.4:2)/s)]]){g.strokeStyle=c;g.lineWidth=w;g.stroke();}return;}
  let by=VT_LEADS.get(T);if(!by)VT_LEADS.set(T,by=new Map());let w=by.get(o);
  if(!w){const all=[],seg=[];let px=0,py=0;for(let i=0;i<MAP.N;i++)if(T.owner[i]===o)all.push(i);edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);}},all,out);w=vtLead(seg).map(l=>({p:new Path2D(l.d),u:l.u}));by.set(o,w);}
  const near=HEX_R*s>=9,A=g.globalAlpha;g.save();g.translate(.7,1.4);g.globalAlpha=A*.22;g.strokeStyle='#0c0814';g.lineWidth=5.2;for(const l of w)g.stroke(l.p);g.restore();
  g.save();for(const [c,z,a] of VT_LL){g.globalAlpha=A*a;g.strokeStyle=c;g.lineWidth=z;for(const l of w)g.stroke(l.p);}g.globalAlpha=A;
  for(const [k,n,a,z,c] of VT_LJ){if(!near&&z===.9)continue;g.lineCap=n>1?'butt':'round';g.strokeStyle=c;g.lineWidth=z;for(const l of w){g.setLineDash([a*l.u,(n-a)*l.u]);g.lineDashOffset=-k*l.u;g.stroke(l.p);}}
  g.setLineDash([]);g.restore();
})(ctgBorder);
/* the same lead for the picture of the land: sides as [[x,y],[x,y]] */
function vtLeadSVG(sides){const {q,ln,L}=VTK,w=vtLead(sides.map(([p,b])=>[p[0],p[1],b[0],b[1]])),all=w.map(l=>l.d).join('');
  return ln(all,'#0c0814',5.2,'opacity=".22" transform="translate(.7 1.4)"')+VT_LL.map(([c,z,a])=>ln(all,c,z,`opacity="${a}"`)).join('')+w.map(l=>VT_LJ.map(([k,n,a,z,c])=>L(l.d,c,z,`stroke-linejoin="round"${n>1?'':' stroke-linecap="round"'} pathLength="${l.n}" stroke-dasharray="${a} ${q(n-a)}" stroke-dashoffset="${-k}"`)).join('')).join('');}

/* ── 10. Opaline, for the territory on the world map: paler than on the design sheet (#AEBAF0), which stood too near the Forget-me-not
   (test/friend-gift.test.mjs) ── */
CTG_MC['#CAD8F6']=['hx-opaline','Opaline'];

/* ── 11. the East Window, a look of the poster: the map as the great window at the end of the nave. The sea is leaded in blue, the
   neighbours in milk glass, and every hex of the nation is a pane of its own green. The wall round it is stone; the name and the
   facts stand on ruby glass with a jewelled border ── */
PST_LOOKS.eastwin={n:'The East Window',lock:'pl-eastwindow',pack:'glasspack',paper:'#5a0b1e',ink:'#fff1c8',ink2:'#f6ccb8',accent:'#ffd45e',veil:0.34,ol:'#17131f',frame:'eastwin',wash:true,
  pal:{'--sea':'#2b5bd0','--sea-2':'#6fa3ea','--land':'#ecd6a4','--hill':'#e2c78e','--mount':'#d0b487','--forest':'#d8cf97','--marsh':'#cfd3b0','--arid':'#f0dca8','--polder':'#dcd7a0','--coast':'#122a78','--terr-a':'.5','--ink':'#17131f','--sheet':'#fff3d6','--stamp':'#c3142d','--down':'#c3142d','--accent':'#c3142d'}};
const vtEast=()=>{const R=PST.run;return R&&R.L.frame==='eastwin'?R:null;};
MAP_LAYERS.push({stage:'terrain',kinds:['visit'],draw:M=>{
  if(!vtEast())return;const g=M.g,{scatter,cells,rnd,tone}=VTK,z=1/M.s,X=x=>(x-M.ox)*z,Y=y=>(y-M.oy)*z,W=M.w,H=M.h,pts=scatter(0,0,W,H,Math.round(W*H/1800),5),v=cells(0,0,W,H,pts),r=rnd(21),
    path=p=>{p.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.closePath();},sea=M.byT[0].concat(M.byT[1]);
  g.save();g.beginPath();for(const i of sea)hexFill(g,i,HEX_R+.4);g.clip();v.forEach((p,i)=>{g.beginPath();path(p);g.fillStyle=tone(pts[i][1]<H*.34?'s':'b',i+Math.floor(r()*5));g.globalAlpha=.86;g.fill();});g.restore();
  v.forEach((p,i)=>{if(i%3===1)return;g.beginPath();path(p);g.fillStyle=i%3?'#fff':'#0a0618';g.globalAlpha=i%3?.12:.07;g.fill();});
  g.beginPath();v.forEach(path);g.globalAlpha=.85;g.strokeStyle='#17131f';g.lineWidth=1.7*z;g.lineJoin='round';g.stroke();
}});
MAP_LAYERS.push({stage:'land',kinds:['visit'],draw:M=>{
  const R=vtEast(),own=R&&M.byO.get(R.mi);if(!own||!own.length)return;const g=M.g,{tone}=VTK,hex=(t,r)=>{g.beginPath();own.forEach((c,i)=>{if(t(i))hexFill(g,c,r);});};
  for(let k=0;k<5;k++){hex(i=>(i*3+i%4)%5===k,HEX_R+.4);g.fillStyle=tone('g',k);g.fill();}
  if(HEX_R*M.s>5){hex(i=>i%5===2,HEX_R-3.4);g.fillStyle='#ffd45e';g.globalAlpha=.72;g.fill();hex(i=>i%5===4,HEX_R-4.4);g.fillStyle='#8fe0ae';g.fill();g.globalAlpha=1;}
  hex(()=>true,HEX_R);g.strokeStyle='#17131f';g.lineWidth=Math.max(1.1,1/M.s);g.lineJoin='round';g.stroke();
}});
MAP_LAYERS.push({stage:'over',kinds:['visit'],draw:M=>{
  const R=vtEast(),own=R&&M.byO.get(R.mi);if(!own||ctgLook(M.T.list[R.mi]).tb)return;const g=M.g,T=M.T;
  g.beginPath();edgeList(g,own,(i,j)=>j<0||T.owner[j]!==R.mi);g.lineJoin='round';g.lineCap='round';for(const [c,w] of [['#17131f',4.6],['#ffd45e',1.9]]){g.strokeStyle=c;g.lineWidth=Math.max(w,w*.8/M.s);g.stroke();}
}});
pstRender=(f=>async function(look,shape,big){
  if(look==='eastwin'){try{vtArt();for(let i=0;i<40&&!LZ.mods.vtart&&!LZ.bad.vtart;i++)await new Promise(r=>setTimeout(r,100));}catch(e){}}
  return f.apply(this,arguments);
})(pstRender);
/* a pointed arch: x, y, width, height, and how far the point rises; VT_ROOM: what the window leaves of the map's place to the ruby panels
   beside it, so their jewels stand clear of the words (on the left of a wide poster, above and below on the others) */
const VT_RISE=124,VT_ROOM=[8,12,14];
function vtArch(x,y,w,h,k){const p=new Path2D(),m=x+w/2;p.moveTo(x,y+h);p.lineTo(x,y+k);p.bezierCurveTo(x,y+k*.46,x+w*.24,y+k*.2,m,y);p.bezierCurveTo(x+w*.76,y+k*.2,x+w,y+k*.46,x+w,y+k);p.lineTo(x+w,y+h);p.closePath();return p;}
/* gems in a row, a pearl between each two, from x, y for len, turned a */
function vtGems(g,x,y,len,a,h){const {tone}=VTK,n=Math.max(2,Math.round(len/15)),s=len/n;g.save();g.translate(x,y);g.rotate(a);for(let i=0;i<n;i++){g.fillStyle=tone('rabg'[i%4],i);g.fillRect(i*s+1.4,0,s-4.6,h);g.fillStyle='#fff';g.globalAlpha=.4;g.fillRect(i*s+2.4,1,s-6.8,1.1);g.globalAlpha=1;g.fillStyle='#fff3d6';g.beginPath();g.arc(i*s+s-.8,h/2,1.35,0,7);g.fill();}g.restore();}
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='eastwin')return f.apply(this,arguments);
  const Sh=Object.values(PST_SHAPES).find(s=>s.W===W&&s.H===H)||PST_SHAPES.portrait,[mx,my,mw,mh]=Sh.map,wide=W>H*1.2,wall=g.createLinearGradient(0,0,0,H);g.vtWin={x:mx+mw/2,y:my+mh/2,t:wide?0:VT_ROOM[1],b:wide?0:VT_ROOM[2],l:wide?VT_ROOM[0]+4:0};
  wall.addColorStop(0,'#6b6178');wall.addColorStop(1,'#352b45');g.fillStyle=wall;g.fillRect(0,0,W,H);
  g.beginPath();for(let y=0,j=0;y<H;y+=34,j++){g.moveTo(0,y);g.lineTo(W,y);for(let x=(j%2)*36;x<W;x+=72){g.moveTo(x,y);g.lineTo(x,y+34);}}g.globalAlpha=.5;g.strokeStyle='#1c1628';g.lineWidth=1.4;g.stroke();g.globalAlpha=1;
  const pane=(x,y,w,h)=>{const b=10;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+2,y+4,w,h);g.fillStyle='#17131f';g.fillRect(x,y,w,h);
    vtGems(g,x+b,y+1.8,w-2*b,0,6.6);vtGems(g,x+b,y+h-8.4,w-2*b,0,6.6);vtGems(g,x+8.4,y+b,h-2*b,Math.PI/2,6.6);vtGems(g,x+w-1.8,y+b,h-2*b,Math.PI/2,6.6);
    g.fillStyle='#ffd45e';for(const [a,c] of [[x+b/2,y+b/2],[x+w-b/2,y+b/2],[x+b/2,y+h-b/2],[x+w-b/2,y+h-b/2]]){g.beginPath();g.arc(a,c,3.1,0,7);g.fill();}
    const X=x+b,Y=y+b,w2=w-2*b,h2=h-2*b;g.save();g.beginPath();g.rect(X,Y,w2,h2);g.clip();g.fillStyle=L.paper;g.fill();g.beginPath();for(let i=-h2;i<w2+h2;i+=46){g.moveTo(X+i,Y);g.lineTo(X+i+h2,Y+h2);g.moveTo(X+i,Y);g.lineTo(X+i-h2,Y+h2);}g.strokeStyle='#17131f';g.globalAlpha=.3;g.lineWidth=1.3;g.stroke();g.restore();
    g.strokeStyle=L.accent;g.lineWidth=.9;g.globalAlpha=.8;g.strokeRect(X+2.5,Y+2.5,w2-5,h2-5);g.globalAlpha=1;};
  if(wide)pane(8,8,mx-9,H-16);else{pane(12,10,W-24,my-4.5);pane(12,my+mh-5,W-24,H-my-mh-5);}
})(pstFrame);
/* the map as what is seen through the window: a pointed arch in dressed stone, a small rose where its two halves meet, a light in
   each corner of the wall beside it */
pstWash=(f=>function(c,k,L){
  if(L.frame!=='eastwin')return f.apply(this,arguments);
  const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const g=t.getContext('2d');if(!g)return c;const w=c.width/k,h=c.height/k,{tone,foil,circ,petal}=VTK;g.scale(k,k);
  const wd=Math.abs(w-PST_SHAPES.wide.map[2])<1,l0=wd?VT_ROOM[0]:0,t0=wd?0:VT_ROOM[1],b0=wd?0:VT_ROOM[2],step=(i,col,ln)=>{const p=vtArch(l0+i,t0+i*1.25,w-l0-2*i,h-t0-b0-i*1.25-i*.6,VT_RISE);if(col){g.fillStyle=col;g.fill(p);}if(ln){g.strokeStyle='#17131f';g.lineWidth=ln;g.stroke(p);}return p;},at=(d,x,y,col,lw)=>{const p=new Path2D(d);g.save();g.translate(x,y);if(col){g.fillStyle=col;g.fill(p);}if(lw){g.strokeStyle='#17131f';g.lineWidth=lw;g.lineJoin='round';g.stroke(p);}g.restore();};
  step(1,'#17131f');step(3,'#8d8172',1);step(7,'#ddd3c3',1);step(11.5,'#a99d8c',1);
  const open=step(14.5);g.save();g.clip(open);g.drawImage(c,0,0,w,h);const sh=g.createRadialGradient(w/2,h*.42,h*.2,w/2,h*.5,Math.hypot(w,h)*.56);sh.addColorStop(0,'rgba(255,255,255,.1)');sh.addColorStop(.6,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(10,6,24,.42)');g.fillStyle=sh;g.fillRect(0,0,w,h);g.restore();step(14.5,'',3);
  const rose=(x,y,r,n,col)=>{at(circ(0,0,r+4),x,y,'#ddd3c3',1.2);at(circ(0,0,r),x,y,'#2a2140',2.2);for(let i=0;i<n;i++)at(petal(0,0,r*.34,r*.94,i*360/n-90,160/n),x,y,tone(col[i%col.length],i),1.1);at(circ(0,0,r*.3),x,y,'#ffd45e',1.2);};
  rose((w+l0)/2,t0+32,24,10,'rb');for(const x of [l0+28,w-28]){at(foil(0,0,21,4),x,t0+30,'#ddd3c3',1.2);at(foil(0,0,16.5,4),x,t0+30,tone('b',1),1.6);at(foil(0,0,8,4),x,t0+30,'#ffd45e',1.1);at(circ(0,0,2.4),x,t0+30,tone('r',0),.9);}
  return t;
})(pstWash);
/* what stands in the corners of a map stands inside the arch here */
pstCompass=(f=>function(g,x,y,...r){const c=g&&g.vtWin;return f.call(this,g,c?x+(x<c.x?26:-26):x,c?y+(y<c.y?86+c.t*.7:-20-c.b):y,...r);})(pstCompass);
pstInset=(f=>function(g,x,y,w,h,...r){const c=g&&g.vtWin;return f.call(this,g,c?x+(x+w/2<c.x?16:-16):x,c?y+(y+h/2<c.y?104+c.t:-18-c.b):y,w,h,...r);})(pstInset);
pstScaleBar=(f=>function(g,x,y,s,L,at){const c=g&&g.vtWin;return f.call(this,g,c?x+(at==='l'?18+c.l:at==='r'?-18:0):x,c?y+(y<c.y?(at==='l'||at==='r'?112:46)+c.t:-16-c.b):y,s,L,at);})(pstScaleBar);
pstText=(f=>function(g,t,x,y,o){
  if(!g||!g.vtWin||!/^A map of\b/.test(t))return f.apply(this,arguments);
  const m=LZ.mods.vtart,d=m&&m.say('east');if(!d)return f.call(this,g,'The East Window',x,y,{...o,fill:'#ffd45e'});
  const z=Math.min(.4,(o.max||320)/680);g.save();g.translate(x-311.2*z,y+3);g.scale(z,z);g.fillStyle='#ffd45e';g.fill(new Path2D(d));g.restore();return o.size;
})(pstText);
/* the same window in little, for the Shop and Customise */
function vtPosterMini(n){
  const nm=String(n&&n.name||'').toUpperCase().slice(0,18),m=vtArt();let sv='';try{sv=fmtPop(popNow(n))+' souls';}catch(e){}if(m)return m.small(esc(nm),nm.length,esc(sv));
  const {B,R,P,C,st,lancet}=VTK;return `<svg class="ctg-pst vt-pst" viewBox="0 0 300 420" aria-hidden="true">${R(0,0,300,420,'#4a4058')+P(lancet(150,402,256,386),B.cob,st(10,'#ddd3c3'))+C(150,96,44,B.rub,st(4))+P('M60,200L240,170L250,300L80,320Z',B.eme,st(4,B.ambl))+R(20,346,260,56,B.rubd)}</svg>`;
}

/* ── 13. Morning in the Nave, a nation card, its picture --vt-nave (CSS); asked for when a card in it is drawn ── */
czHeroCls=(f=>function(n){try{const c=cz(n);if(c.cd==='cd-nave'||c.st==='s-clear'||c.mf==='m-donor'||c.m==='m-donor')vtArt();}catch(e){}return f.apply(this,arguments);})(czHeroCls);
shopCardMini=(f=>function(n,cd){if(cd==='cd-nave')vtArt();return f.apply(this,arguments);})(shopCardMini);

/* ── 14. Perfectly Clear, the stamp on every decree: a pane with one crack in it ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-clear')return f.apply(this,arguments);
  const draw=()=>{const {q,R,L,ln,rnd}=VTK,k='#1f3f9e',id='vts'+(++czSeq),r=rnd(8);let wear='';for(let i=0;i<70;i++)wear+=`M${q(r()*176)},${q(r()*112)}h.01`;
    return `<svg viewBox="-4 -4 184 120" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="184" height="120">${R(-4,-4,184,120,'#fff')+L(wear,'#000',1.3,'stroke-linecap="round" opacity=".7"')}</mask></defs><g transform="rotate(-5 88 56)" mask="url(#${id})">`
      +ln('M24,20H62C66,8 110,8 114,20H152V42C168,46 168,70 152,74V94H114C110,106 66,106 62,94H24V74C8,70 8,46 24,42Z',k,3.2)+ln('M29,25H66C70,14 106,14 110,25H147V46C161,50 161,66 147,70V89H110C106,100 70,100 66,89H29V70C15,66 15,50 29,46ZM88,10.5V17M88,97.5V103.5M12,58H18.5M157.5,58H164M33,36L41,29M33,42L49,29',k,1.2)
      +vtWord('made',k,70.9,32.5,.2)+vtWord('perfectly',k,37,57,'.2507 .28')+vtWord('clear',k,59,82,.2535)+ln('M147,84L139,79L135,83L127,77L122,80M139,79L140,74M127,77L126,72',k,1.5)+'</g></svg>';};
  return vtArt()?VTK.keep('vtclear',draw):draw();
})(czStampArt);

/* ── 15. Amethyst (CSS), kept on this device like every colour: read again now that it is known ── */
try{if(JSON.parse(localStorage.getItem(CZ_DKEY)||'{}').acc==='a-amethyst')CZ.disp.acc='a-amethyst';}catch(e){}

/* ── 16. the passport's inscription: the holder may be held up to the light, and a pane that was ── */
const vtHeld=ink=>VTK.cast(VTK.mould('vtheld',()=>{const {P,C,G,ln,rg,st,tone,B}=VTK;
  return `<defs>${rg('\u0001g',[[0,'#ffe08a',.95],[.5,'#ffd45e',.35],[1,'#ffd45e',0]])}</defs>`+C(462,46,50,'url(#\u0001g)')+G('translate(462 46) rotate(8)',P('M-22,-32H22V32H-22Z','#d9ecfb',st(3))+[['M-22,-32H0V0H-22Z','r',1],['M0,0H22V32H0Z','b',3],['M0,-32H22V0H0Z','a',1],['M-22,0H0V32H-22Z','g',1]].map(([d,k,i])=>P(d,tone(k,i),'opacity=".85"')).join('')+P('M0,-14L11,0L0,14L-11,0Z','#fff7e2',st(2))+ln('M-22,-32H22V32H-22ZM0,-32V-14M0,14V32M-22,0H-11M11,0H22',B.lead,2.6)+ln('M-17,-20L-11,-28M-17,-12L-8,-24M5,24L11,16','#fff',1.8,'opacity=".7"'))
    +ln('M462,-1V4M506,18L501,21M418,18L423,21M512,50H507M412,50H417','\u0002',2);}),ink==='#fff6e4'?'#ffd45e':'#b5640c')+vtWord('held1',ink,8,38,.4333)+vtWord('held2',ink,8,74,.4333);
ppObsSVG=(f=>function(n,d){
  const h=f.apply(this,arguments);let ins='';try{ins=n?cz(n).ins:'';}catch(e){}if(ins!=='in-heldup')return h;
  const dark=d&&d.g&&d.g.tint==='pt-night',[bg]=PP_TINT[d&&d.g&&d.g.tint]||PP_TINT['pt-cream'],[rul,ink]=dark?['#ffd45e','#fff6e4']:['#6b2fa3','#241a33'];
  return h.replace(/(<svg x="168" y="300")/,()=>`<g class="pp-ins"><rect x="22" y="128" width="256" height="66" rx="2" fill="${bg}" fill-opacity=".96" stroke="${ink}" stroke-width="1"/><path d="M22,133.5H278M22,188.5H278" stroke="${rul}" stroke-width="1.6"/><g transform="translate(30.4 139.4) scale(.46)">${vtHeld(ink)}</g></g><svg x="168" y="300"`);
})(ppObsSVG);
const vtInsMini=()=>`<span class="shop-ins-mini vt"><svg viewBox="0 0 520 92" aria-hidden="true">${vtHeld('currentColor')}</svg></span>`;

/* ── 17. Window Seat, a passport stamp (0530 asks for it): three lights over a sill. The day is left open in the middle one, the
   saint (or the owner's device) in the right one, and the nation's name stands under them. ADMITTED goes without saying ── */
const vtSeatEdge=()=>VTK.keep('vtseat',()=>VTK.lancet(24,76,28,48)+VTK.lancet(98,76,28,48));
function vtSeat(id,ink,nm,word,date,dev,font){
  const {q,P,C,G,ln,pol,pt,circ,sector,foil,lancet,cast,mould,saintAt}=VTK,D=date.split(' '),mid=lancet(61,76,38,70),low=word.toUpperCase()==='ADMITTED'?nm:nm+' · '+word,on=(t,y,f)=>`<text x="61" y="${y}" text-anchor="middle" font-family="${font}" font-size="${f}" font-weight="700" stroke="none" fill="#000">${t}</text>`,
    half=mould('vtseat1',()=>{const l=lancet(24,76,28,48);let r='';for(let i=0;i<7;i++)r+=`M${pt(pol(24,58,9.4,-180+i*30))}L${pt(pol(24,58,40,-180+i*30))}`;return VTK.clip('\u0001w',l,ln(r+'M10,64C14,62 18,66 22,64S30,62 38,65M10,70C14,68 18,72 22,70S30,68 38,71','\u0002',1.3)+P('M10,58H38V59.5H10Z'+sector(24,58,0,6.5,180,360),'\u0002','stroke="none"'));});
  return {defs:`<clipPath id="${id}r"><path d="${lancet(98,76,28,48)}"/></clipPath><mask id="${id}y" maskUnits="userSpaceOnUse" x="0" y="0" width="122" height="92">${P(mid,'#fff')+ln(mid,'#000',1,'transform="translate(61 41) scale(.88 .92) translate(-61 -41)"')+P(foil(61,25,6.5,4),'#000')+C(61,25,1.9,'#fff')+(D.length===3?on(D[0],47,17)+on(D[1].toUpperCase(),57,8.5)+on(D[2],66,7.4):on(date,50,7.5))}<g clip-path="url(#${id}r)">${dev?G('translate(86 48) scale(.24)',dev('#fff')):saintAt(99,58.5,.182,'#000','#fff',7.5)}</g></mask>`,
    g:b=>`<g transform="translate(17.4 .2) scale(.714) rotate(-4 61 46)">${b}${cast(half,ink)}<rect width="122" height="92" fill="${ink}" stroke="none" mask="url(#${id}y)"/><path d="M5,78.5H117V82H5Z" stroke="none"/><text x="61" y="91" text-anchor="middle" font-size="${q(Math.min(10.4,112/(low.length*.72+.6)))}" font-weight="700" letter-spacing=".8" stroke="none">${low}</text></g>`};
}

/* ── 18. the Donor Panel, a motto frame (CSS): the tortoise on its knees on both sides, as whoever paid for a window is; the motto
   stands without quotation marks ── */
hero=(f=>function(n){const h=f.apply(this,arguments);return typeof h==='string'&&h.includes('mf-donor')?h.replace(/(<p class="hero-motto mf-donor">)“([\s\S]*?)”(<\/p>)/,'$1$2$3'):h;})(hero);
/* ── 19. Afternoon Light, a letter paper: leaded glass down the left side, and what the window throws across the sheet (--vt-strip and
   --vt-cast, CSS). Wherever it or the Donor Panel is shown on its own the pictures are asked for ── */
const vtAsk=h=>{if(typeof h==='string'&&(h.includes('lp-i-afternoon')||h.includes('mf-donor')))vtArt();return h;};
czArt=(f=>function(){return vtAsk(f.apply(this,arguments));})(czArt);
rcUlArt=(f=>function(){return vtAsk(f.apply(this,arguments));})(rcUlArt);
lpClass=(f=>function(){return vtAsk(f.apply(this,arguments));})(lpClass);
{const v=LP_X['lp-i-afternoon']={n:'Afternoon Light',bg:'#fbf7ed',ink:'#241a33',bd:'#d8ccb6',acc:'#6b2fa3',ff:"'Bodoni Moda',Georgia,serif",
    pat:'var(--vt-strip,linear-gradient(90deg,#6b2fa3,#6b2fa3)),var(--vt-cast,none),linear-gradient(#fffdf7,#f6efe2)',ps:'10px auto,82% auto,100% 100%',pr:'repeat-y,no-repeat,no-repeat',po:'0 0,100% 0,0 0'};
  try{const el=document.createElement('style');el.id='lp-papers-vt';el.textContent=`.lp-i-afternoon{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc};--lp-pat:${v.pat};--lp-ps:${v.ps};--lp-pr:${v.pr};--lp-ff:${v.ff};background-position:${v.po}}`;document.head.appendChild(el);}catch(e){}}
/* ── 20. the Bull's-Eye, instead of a seal: the thick middle of a pane of crown glass, a moth pressed into it while it was hot (--vt-bull) ── */
dmWaxN=(f=>function(n,ls){if(ls!=='ls-vt-bullseye'||!n)return f.apply(this,arguments);vtArt();return '<span class="dm-wax ls-vt-bullseye" aria-hidden="true"></span>';})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-vt-bullseye']='#12805A';
/* ── 21. In a Good Light, a sign-off, with the lamp that did it ── */
const VT_SIGN=()=>{const {rg,el}=VTK,c='currentColor',id='vtg'+(++czSeq);return `<defs>${rg(id,[[0,'#ffd45e',.75],[1,'#ffd45e',0]])}</defs>`+el(294,66,46,38,`url(#${id})`)+vtWord('yours',c,4,40,.35)+vtWord('good',c,26,86,.38)+vtPart('lamp','translate(296 92) scale(1.08)');};
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-vt-goodlight')return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return `<span class="dm-sig hc vt-goodlight"><svg viewBox="0 0 340 104" width="160" height="49" role="img" aria-label="Yours, in a good light">${VT_SIGN()}</svg>${who}</span>`;})(dmSignN);
/* ── 22. River at Dawn: a stamp with the river, two cypresses and the tortoise in his boat (--vt-post), the sender's name on the lead
   along its foot, cancelled as the flag's is ── */
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-riverdawn')return f.apply(this,arguments);
  vtArt();const nm=String(n&&n.name||'').toUpperCase().slice(0,18),w=Math.min(17,196/(Math.max(1,nm.length)*.86));
  return f.call(this,n,'lm-flag',t).replace('dm-pm lm-flag','dm-pm lm-riverdawn').replace(/<span class="dm-pm-st"><span class="dm-pm-in">[\s\S]*?<small>POSTAGE<\/small><\/span><\/span>/,()=>`<span class="dm-pm-st"><svg viewBox="0 0 300 238" aria-hidden="true"><text x="27" y="${VTK.q(209.5+w*.36)}" font-family="'Bodoni Moda',Georgia,serif" font-weight="700" font-size="${VTK.q(w)}" letter-spacing="1.2" fill="#fff1c8">${esc(nm)}</text></svg></span>`);})(dmStampN);

/* ── 23. Rose-Tinted Spectacles (detail 36), every pane of them rose; 24. the Borrowed Halo (headwear 49): a hoop on a wire, a peg at
   the collar, and the ticket still on it ── */
const VT_W=49,VT_X=36;
if(PT_ROW_BY.w&&Array.isArray(PT_ROW_BY.w[2])&&PT_ROW_BY.w[2].length===VT_W)PT_ROW_BY.w[2].push('Borrowed halo');
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===VT_X)PT_ROW_BY.x[2].push('Rose-tinted spectacles');
PT_SHOP['w'+VT_W]='rp-halo';PT_SHOP_BY['rp-halo']='w'+VT_W;PT_SHOP['x'+VT_X]='rp-rosespecs';PT_SHOP_BY['rp-rosespecs']='x'+VT_X;
PT_HAT_S[VT_W]=.82;
const vtHalo=()=>VTK.keep('vthalo',()=>{const {G,ln}=VTK,W='M31,73C20,62 17,40 22,25C24,19 27,15.5 31,14',H='M29,13.5a20,6 0 1 0 40,0a20,6 0 1 0 -40,0Z';
  return ptL(W,3.2,1)+fwInk(W,1.35)+fwInk(H,4.7)+ptL(H,2.3,1)+ln(H,'#ffd45e',2.3)+ln('M35,10.2C41,8.4 50,8 57,8.7','#fff6d0',.8)+G('translate(29.5 70.5) rotate(-28)',fwPap('M-2.2,-6H2.2L1.7,5H-1.7Z',1.1)+fwInk('M-2,-1.2H2',.9))+fwInk('M67,16C69.5,18 71.5,19 73.5,20',.8)
    +G('translate(74 19.5) rotate(14)',fwPap('M0,0L4.5,3.5V13H-4.5V3.5Z',1.05)+ptK('M-.9,3a.9,.9 0 1 0 1.8,0a.9,.9 0 1 0 -1.8,0Z')+fwInk('M-2.6,6.2H2.6M-2.6,8.4H2.6M-2.6,10.6H1',.75));});
const vtSpecs=()=>VTK.keep('vtspecs',()=>{const {q,P,ln,pol}=VTK,B='M50.5,42.5C46,41 42,40.5 37.5,42.5C36.8,44.5 36.6,46 37,48',
    lens=(x,y,r,sx)=>{const e=k=>`M${q(x-k*sx)},${y}a${q(k*sx)},${q(k)} 0 1 0 ${q(2*k*sx)},0a${q(k*sx)},${q(k)} 0 1 0 ${q(-2*k*sx)},0Z`,p=(k,a)=>{const v=pol(0,0,k,a);return q(x+v[0]*sx)+','+q(y+v[1]);},a6=[0,1,2,3,4,5];
      return fwPap(e(r),1.9)+a6.map(i=>P(`M${p(r*.36,i*60-90)}L${p(r*.95,i*60-90)}A${q(r*.95*sx)},${q(r*.95)} 0 0 1 ${p(r*.95,i*60-30)}L${p(r*.36,i*60-30)}Z`,['#ee7f9e','#f9b6c6','#e8698c','#fbc8d4','#f08fab','#f6a3b8'][i])).join('')+P(e(r*.4),'#ffdbe4')+fwInk(e(r*.4),.6)+fwInk(a6.map(i=>`M${p(r*.4,i*60-90)}L${p(r,i*60-90)}`).join(''),.75)+ln(`M${p(r*.64,198)}A${q(r*.65*sx)},${q(r*.65)} 0 0 1 ${p(r*.64,262)}`,'#fff',1.15);};
  return ptL(B,3.6,1)+fwInk(B,1.9)+fwInk('M64,40C65,38.5 66,38.5 67,39.5',1.7)+lens(69.6,42.5,6.6,.56)+lens(57.2,42.8,7.6,.95);});
ptBust=(f=>function(seed,look,old){
  const L=look||{},w=L.w===VT_W,x=L.x===VT_X;if(!w&&!x)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,...(w?{w:0}:{}),...(x?{x:0}:{})},old),add=[x?vtSpecs():'',w?vtHalo():''].filter(Boolean);
  return {...o,lay:o.lay+add.join(''),list:[...o.list,...add],s:Math.min(o.s||1,w?PT_HAT_S[VT_W]:1)};
})(ptBust);

/* ── 25. Rosace, a banknote engraving: rose windows, a large one in the middle of each tile and a small one at its corners ── */
CU_PATS.rosace='Rosace';CU_LOCK.pat.rosace='cn-rosace';
cuPattern=(f=>function(pat,id,ink,n){
  if(pat!=='rosace')return f.apply(this,arguments);
  return VTK.keep('vtrosace',()=>{const {circ,petal,pol}=VTK,ro=(x,y,r,w)=>{let d=circ(x,y,r)+circ(x,y,r*.9)+circ(x,y,r*.3)+circ(x,y,r*.2);for(let i=0;i<12;i++)d+=petal(x,y,r*.36,r*.8,i*30-90,12.5)+circ(...pol(x,y,r*.76,i*30-75),r*.055);return `<path d="${d}" fill="none" stroke="\u0002" stroke-width="${w}" stroke-linejoin="round"/>`;};
    return `<pattern id="\u0001" width="40" height="34" patternUnits="userSpaceOnUse">${ro(20,17,14.6,.42)+[[0,0],[40,0],[0,34],[40,34]].map(([x,y])=>ro(x,y,9.4,.34)).join('')}</pattern>`;}).split('\u0001').join(id).split('\u0002').join(ink);
})(cuPattern);
/* ── 26. the Glass Thread, a banknote's strip (0410 draws it for strip 6): eleven panes set in lead, one above the other ── */
const vtThread=(x,w,h,mini)=>VTK.keep('vtthread'+[x,w,h,mini?1:0],()=>{const {q,R,P,ln,foil,tone,B,st}=VTK,X=x+1,W=w-2,s=h/11;let o=R(x+.2,0,w-.4,h,B.lead);
  for(let i=0;i<11;i++){const y=i*s,a=q(y+.5),b=q(y+s-.5),z=X+W;o+=i%3===1?P(`M${X},${a}H${z}V${b}Z`,tone('rbagvb'[i%6],1))+P(`M${X},${a}V${b}H${z}Z`,tone('rbagvb'[(i+2)%6],3))+ln(`M${X},${a}L${z},${b}`,B.lead,.9):R(X,a,W,q(s-1),tone('rbagvb'[i%6],i%2))+(mini?'':i%3===2?P(foil(X+W/2,y+s/2,3.9,4),'#ffe08a',st(.7)):P(`M${X+W/2},${q(y+2.5)}L${z-2},${q(y+s/2)}L${X+W/2},${q(y+s-2.5)}L${X+2},${q(y+s/2)}Z`,'#fff','opacity=".38"'));}
  return o+ln(`M${X+1.5},0V${h}`,'#fff',.9,'opacity=".45"');});
/* ── 27. the Patron of Paperwork, a banknote's portrait: Saint Pending in the oval, light all round his halo; and small beside it, where
   the watermark goes. The portrait of a past series and what the Face Value edict chose stay as they are ── */
CU_POR.patron='The patron of paperwork';CU_LOCK.por.patron='cv-patron';
cuSubject=(f=>function(n,c,den,o){
  const s=f.apply(this,arguments),N=c.note||{},ov=N.ov&&N.ov[den],por=ov&&cuHas(CU_POR,ov.por)?ov.por:N.por;
  return por==='patron'&&!(o&&o.who)&&!(den===50&&n.cuF)?{k:'saint',cap:'Saint Pending'}:s;
})(cuSubject);
function vtPatron(id,b,w,vc,pin,m,mini){
  const [px,py,rx,ry]=b,z=ry/41,{pol,pt,ln,saintAt}=VTK;let r='';for(let i=0;i<28;i++)r+=`M${pt(pol(px-3*m*z,py-21.5*z,19*z,i*360/28))}L${pt(pol(px-3*m*z,py-21.5*z,64*z,i*360/28))}`;
  return [`<clipPath id="${id}vs"><ellipse cx="${px}" cy="${py}" rx="${rx}" ry="${ry}"/></clipPath><g clip-path="url(#${id}vs)">${mini?'':ln(r,pin,.5,'opacity=".45"')+saintAt(px+m*z,py+12*z,.372*z,vc,pin,3,m)}${mini?saintAt(px+m*z,py+12*z,.372*z,vc,pin,6,m):''}</g>`,mini?'':saintAt(w[0],w[1],.17,vc,pin,7,m)];
}
/* ── 28 and 29. Gold Ruby, a coin's metal: glass made red with gold, in a gold rim. Lancet, a shape in any metal: a coin with a point, so
   the rims run along its edge and what is struck on it stands a little lower and smaller ── */
CU_METALS.goldruby=['Gold Ruby','#C2243A','#4A0614'];CU_LOCK.met.goldruby='cm-goldruby';
CU_SHAPES.lancet='Lancet';CU_LOCK.shape.lancet='cs-lancet';
const VT_LAN='M24,117.6C19.8,117.6 16.8,114.6 16.8,110.4V62.4C16.8,39.6 34.8,18 55.8,3.6C58.8,1.5 61.2,1.5 64.2,3.6C85.2,18 103.2,39.6 103.2,62.4V110.4C103.2,114.6 100.2,117.6 96,117.6Z',VT_LIN='translate(60 69) scale(.8) translate(-60 -60)';
cuShapePath=(f=>function(sh){return sh==='lancet'?VT_LAN:f.apply(this,arguments);})(cuShapePath);
cuCoinBase=(f=>function(id,n,c,o){
  const B=f.apply(this,arguments),rb=c.coin.met==='goldruby',la=c.coin.shape==='lancet',bi=c.coin.met==='bi';if(!rb&&!la)return B;
  const {q,ln,lg,rg,pol,pt}=VTK,sp=cuShapePath(c.coin.shape,c.coin.sides),cy=la?66:60,by=k=>`transform="translate(60 ${cy}) scale(${q(k)}) translate(-60 ${-cy})"`;let {defs,disc,deep,dev,inner,over}=B;
  if(la){
    const move=(a,e)=>{const i=disc.indexOf(a);if(i<0)return;let j=e(i);if(j<0)j=disc.length;disc=disc.slice(0,i)+`<g transform="${VT_LIN}">`+disc.slice(i,j).replace(/ clip-path="url\(#\w+mc\)"/,'')+'</g>'+disc.slice(j);};
    if(bi)move('<path d="M60 22a38',()=>-1);
    else disc=disc.replace(/<circle cx="60" cy="60" r="([\d.]+)"( fill="(?:none|#000)"[^>]*)\/>/g,(m,r,x)=>`<path d="${sp}"${x} ${by(r/52)}/>`);
    move(`<g clip-path="url(#${id}mc)">`,i=>{const a=disc.indexOf(`<path d="${sp}"`,i),b=disc.indexOf('\n',i);return a<0?b:b<0?a:Math.min(a,b);});
    disc=disc.replace('M60 11.6a48.4 48.4 0 1 1-.01 0','M60 30.4a38.6 38.6 0 1 1-.01 0');if(over)over=`<g transform="translate(60 60) scale(1.25) translate(-60 -69)">${over}</g>`;
  }
  if(rb){
    let ray='';if(!o.mini)for(let i=0;i<32;i++)ray+=`M${pt(pol(60,cy-22,14.4,i*11.25))}L${pt(pol(60,cy-22,102,i*11.25))}`;
    defs+=lg(id+'vg',[[0,'#ffe9a8'],[.45,'#dca438'],[1,'#9c6418']],.8,1)+rg(id+'vf',[[0,'#ff8a86'],[.35,'#ea2f43'],[.75,'#a80f28'],[1,'#5c0518']],.42,.38,.72)+`<clipPath id="${id}vc"><path d="${sp}" clip-rule="evenodd"/></clipPath><clipPath id="${id}vd"><path d="${sp}" ${by(.86)}/></clipPath>`;
    const field=`<path d="${sp}" fill="none" stroke="#4a0614" stroke-width=".8" opacity=".55" ${by(.94)}/><g clip-path="url(#${id}vc)"><path d="${sp}" fill="url(#${id}vf)" stroke="#4a0614" stroke-width="1.2" ${by(.86)}/><g clip-path="url(#${id}vd)">${ln(ray,'#ffd0c8',.8,'opacity=".3"')+ln('M18,42C30,18 54,8.4 72,12M15.6,77C21.6,99.6 42,111.6 62.4,111.6','#ffd9d2',3,'opacity=".28"')+(o.mini?'':ln('M27.6,90l.9,-1.8M34.8,25.2l.9,-1.8M90,36l.9,-1.8M93.6,84l.9,-1.8M79.2,20.4l.7,-1.4M37.2,102l.7,-1.4','#ffe3dc',1.6,'opacity=".8"'))}</g></g>`;
    disc=disc.replace(new RegExp(`(<path d="[^"]*" fill="url\\(#${id})o(\\)"[^>]*?) stroke="[^"]*"([^>]*/>)`),(m,a,b,e)=>a+'vg'+b+' stroke="#4a0614"'+e+field).split(`stroke="${cuMix(B.outer,'#000000',.45)}"`).join('stroke="#ffc4b4"');
    deep='#ffe2b4';dev='#ffa79c';inner='#a80f28';
  }
  return {...B,defs,disc:la?disc+'<!--lancet-->':disc,deep,dev,inner,over};
})(cuCoinBase);
const vtLancetIn=h=>typeof h==='string'&&h.includes('<!--lancet-->')?h.replace('<!--lancet-->',`<g transform="${VT_LIN}">`).replace(/<\/svg>\s*$/,'</g></svg>'):h;
cuCoinSVG0=(f=>function(){return vtLancetIn(f.apply(this,arguments));})(cuCoinSVG0);
cuCoinBackSVG0=(f=>function(){return vtLancetIn(f.apply(this,arguments));})(cuCoinBackSVG0);

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^eastwin\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='eastwin';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopVtWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},K=k.coin||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?vt/.test(v);
  return [...new Set([a.s==='quatrelight'?'sh-quatrelight':'',a.c==='c-saintpending'||a.c2==='c-saintpending'?'c-saintpending':'',f.e==='e-windowmoth'?'e-windowmoth':'',f.p==='rosewindow'?'fp-rosewindow':'',N.pat==='rosace'?'cn-rosace':'',N.strip===6?'cx-glassthread':'',N.por==='patron'||Object.values(N.ov||{}).some(o=>o&&o.por==='patron')?'cv-patron':'',K.met==='goldruby'?'cm-goldruby':'',K.shape==='lancet'?'cs-lancet':'',
    (CTG_MC[safeColor(n.mapc,'')]||[])[0]||'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-chapel':'',
    ...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.glasspack.includes(id)))];}
/* "the Semi-Transparent" keeps its hyphen: the letters of a name are cut very fine, and at that size the hyphen is a hair (.vt-ep, CSS) */
czEpithet=(f=>function(n){const h=f.apply(this,arguments);return h&&czTitle(n)==='the Semi-Transparent'?h.replace('class="cz-ep"','class="cz-ep vt-ep"'):h;})(czEpithet);

/* the browser check's window into the pack (test/stained-glass.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.vt={kit:VTK,well:VT_SHI,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h)=>czFramed(fr,h),pat:(p,s)=>czPatSVG(p,s),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),post:(n,lm,t)=>dmStampN(n,lm,t),sign:(n,lg)=>dmSignN(n,lg),poster:n=>vtPosterMini(n),render:(sh,big)=>pstRender('eastwin',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'vtpv'+(++czSeq),false),page:(n,d)=>ppObsSVG(shopPv(n,{ins:'in-heldup'}),d||ppDesign(n)),note:(n,k,o)=>cuNoteSVG(n,shopCbCur(n,k||{pat:'rosace'},{}),{cls:'vt-note-n',label:'A note of the Stained Glass Pack',...(o||{})}),noteb:(n,k)=>cuNoteBackSVG(n,shopCbCur(n,k,{}),{cls:'vt-note-n',label:'The back of a note of the Stained Glass Pack'}),
  coin:(n,k,back)=>(back?cuCoinBackSVG:cuCoinSVG)(n,shopCbCur(n,{},k),{label:'A coin of the Stained Glass Pack'}),med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lm)=>shopEmbLetter(n,'lp-i-afternoon','ls-vt-bullseye','lg-vt-goodlight',lm===''?'':'lm-riverdawn',x),
  piece:(id,n,big)=>shpPiece(id,n,'glasspack',big),drawer:(n,t)=>shpPackView('glasspack',n,t),worn:n=>shopVtWorn(n,cz(n)),shop:()=>SHOP,enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.glasspack.slice(),art:vtArt,url:pkUrl,lead:vtLead,
  names:()=>({sh:CZ_SHIELDS.quatrelight,ch:CZ_CHB.saintpending,pat:PATTERNS.rosewindow&&PATTERNS.rosewindow[0],cu:CU_PATS.rosace,strip:CU_STRIPS[6],por:CU_POR.patron,met:CU_METALS.goldruby&&CU_METALS.goldruby[0],shape:CU_SHAPES.lancet,emb:EMBLEMS['e-windowmoth'],w46:PT_ROW_BY.w[2][46],x36:PT_ROW_BY.x[2][36],look:PST_LOOKS.eastwin&&PST_LOOKS.eastwin.n})};}catch(e){}

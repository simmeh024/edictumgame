/*@eager: the pieces of Par Pari's seasons (2026-12-21-colosseum.js, 2026-12-26-par-pari-rankups.js, 2026-12-27-par-pari-olympia.js) are drawn with it, some of them while the page starts*/
/* ───────── The drawing kit of Par Pari's rewards (23 December 2026; docs/par-pari.md › A reward at every rank-up) ─────────
   One hand for three seasons: people as the vase painters drew them (a dark shape, its muscles and folds scratched in with
   a fine line), and the horses, temples and trees round them. Every figure is a pose, a handful of joints in a box of 100,
   dressed and armed by its options; pzMan turns it into tapered limbs, a chest seen from the front and a head in profile.
   Nothing here keeps anything: functions of their arguments, no class, no colour of the page's own. Prefix pz. */
const PZ=v=>(Math.round(v*10)/10).toString(),PZP=p=>PZ(p[0])+','+PZ(p[1]);
const pzMix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
/* a limb from a to b: r and s its half widths there, m the swell of the muscle on the left side, k on the right */
function pzLimb(a,b,r,s,m,k){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]],at=(p,w)=>[p[0]+n[0]*w,p[1]+n[1]*w],c=pzMix(a,b,.38),w=(r+s)/2;
  return `M${PZP(at(a,r))}Q${PZP(at(c,w+(m||0)*1.6))} ${PZP(at(b,s))}A${PZ(s)},${PZ(s)} 0 0 0 ${PZP(at(b,-s))}Q${PZP(at(c,-w-(k==null?m||0:k)*1.6))} ${PZP(at(a,-r))}A${PZ(r)},${PZ(r)} 0 0 0 ${PZP(at(a,r))}Z`;
}
/* a shape of several parts that overlap, with one line round the whole of it */
const pzPart=(q,c,d,S)=>(d==='none'?'':`<path d="${q}" fill="${d}" stroke="${d}" stroke-width="${PZ(S*2)}" stroke-linejoin="round"/>`)+`<path d="${q}" fill="${c}"/>`;
/* a point t of the way along a limb and w across it */
const pzOn=(a,b,t,w)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [a[0]+(b[0]-a[0])*t-(b[1]-a[1])/L*w,a[1]+(b[1]-a[1])*t+(b[0]-a[0])/L*w];};
/* the heads, in profile and facing right, their neck at 0,9: a beard, a youth, a woman with her hair up, the murmillo's
   and the thraex's helmets */
const PZ_HEAD={
  beard:['M-4.6,10L-4.2,5.6C-7.8,3.4 -8.4,-3.4 -4.8,-6.8C-1.4,-9.6 4.2,-8.8 5.8,-5L6,-2.4L8.2,1L6.4,1.8L6.9,3C8.4,5.6 7.8,9 5.4,11C3.6,10.6 2.6,9.4 2,8L2.2,10Z','M5.9,-4.2C2.6,-4.4 .8,-2.6 .6,0C.2,2.6 -1.4,4 -4.2,5M2,3.4C3.6,2.4 5.2,2.6 6.6,3M3,5.4L5.6,10M4.6,4.6L7,8.6M1.2,3L2.4,7.6'],
  youth:['M-4.4,10L-4,5.6C-7.6,3.4 -8.2,-3.4 -4.6,-6.8C-1.2,-9.6 4.4,-8.8 5.8,-5L6,-2.4L8,1L6.4,1.8L6.8,3L6,3.8L6.3,5.2C5.8,6.6 4,6.8 2.4,6.2L2.4,10Z','M5.9,-4.4C2.6,-4.4 .6,-2.8 .2,-.4C0,2.2 -1.4,3.8 -4.2,5M5.6,3.4H4.2'],
  woman:['M-3.4,10L-3.2,5.4C-6,6.2 -10.6,5 -10.8,1C-10.8,-1.6 -9,-3 -7.2,-3C-6.6,-7.6 -2.4,-9.6 1.4,-9C4.4,-8.6 5.8,-6.6 5.9,-4.4L6,-2.4L7.8,1L6.3,1.8L6.6,3L5.8,3.8L6,5.2C5.4,6.6 3.6,6.8 2,6.2L2,10Z','M5.9,-4.4C2.6,-4.2 .4,-2.4 0,0C-.6,2 -2,3 -4,3.4M-7.4,-2.8Q-6.6,1.6 -3.4,3.6M5.4,3.4H4'],
  murmillo:['M-5.6,10L-6.2,4.6H-8.4C-9,3.4 -8.6,2.6 -7.4,2.6C-7.8,-3.4 -4.6,-7.4 0,-7.6C4.6,-7.6 7,-4.6 7,-1L11,.4C11.8,1.2 11.4,2.2 10.4,2.4H7.4V8.4C6.4,10.2 4.4,10.8 2,10.4ZM-7,-4C-8.8,-11 -2.4,-15.6 5.6,-13.6C7.6,-13 8.8,-11.6 9,-9.8C5.4,-10.4 2.6,-9.8 .8,-7.8Z','M-7.4,2.6H10.4M1,4.4H6.6M1,6.2H6.6M1,8H6.2M-4.6,-7.4C-4,-10.6 -.6,-12.6 4,-12.2'],
  thraex:['M-5.6,10L-6.2,4.6H-8.4C-9,3.4 -8.6,2.6 -7.4,2.6C-7.8,-3.4 -4.6,-7.4 0,-7.6C4.6,-7.6 7,-4.6 7,-1L11,.4C11.8,1.2 11.4,2.2 10.4,2.4H7.4V8.4C6.4,10.2 4.4,10.8 2,10.4ZM-6.6,-5C-6.4,-10 -2.6,-12.8 1.4,-12.6C2,-15.4 5.4,-16.4 7.6,-14.4L10.4,-13L7.4,-12C6.6,-9.4 4,-8 1.6,-7.4Z','M-7.4,2.6H10.4M1,4.4H6.6M1,6.2H6.6M1,8H6.2M-4.4,-7C-4,-9.4 -1.8,-10.8 .8,-10.6']};
/* a figure. p: joints {n: the neck, l and r: the shoulders (the far and the near one), h: the hips, le lh re rh: elbows and
   hands, lk lf lt and rk rf rt: knees, ankles and toes}; o: {hd: the head, ha: its tilt, fl: 1 looking the other way, eye}.
   wear: 'cloth' the athlete's wrap, 'belt' the gladiator's, 'robe' a long dress. c its colour, d the scratched line, x the
   colour of cloth. back and hand: drawn behind everything, and over the near hand */
function pzMan(p,o){
  const c=o.c,d=o.d,x=o.x||d,S=o.sw==null?1:o.sw,P=(q,f)=>pzPart(q,f||c,d,S),ln=[];
  const foot=(a,t)=>pzLimb(pzMix(a,t,-.24),t,2.5,1.2,.3,-.2);
  const leg=(k,f,t)=>{const hip=pzMix(p.h,[p.h[0],p.h[1]],0);ln.push(`M${PZP(pzOn(hip,k,.45,-1.2))}L${PZP(pzOn(hip,k,.9,-1.8))}M${PZP(pzOn(k,f,.12,1.6))}Q${PZP(pzOn(k,f,.4,2))} ${PZP(pzOn(k,f,.7,.6))}M${PZP(pzOn(hip,k,.9,-2.4))}Q${PZP(pzOn(hip,k,1.02,0))} ${PZP(pzOn(hip,k,.94,2.2))}`);
    return pzLimb(k,f,4,2.1,1.5,.7)+foot(f,t)+pzLimb(hip,k,7,4,1.1,.8);};
  const arm=(s,e,h)=>{ln.push(`M${PZP(pzOn(s,e,.34,1))}Q${PZP(pzOn(s,e,.6,1.6))} ${PZP(pzOn(s,e,.86,.5))}`);return pzLimb(e,h,2.8,1.6,1,.3)+pzLimb(s,e,4.3,2.8,1,.7)+`M${PZP(pzOn(e,h,.97,-1.7))}Q${PZP(pzOn(e,h,1.24,-2.4))} ${PZP(pzOn(e,h,1.34,0))}Q${PZP(pzOn(e,h,1.24,2.4))} ${PZP(pzOn(e,h,.97,1.7))}Z`;};
  const split=(q,f)=>{const i=ln.length,s=P(q(),f),l=ln.splice(i).join('');return s+(l?`<path d="${l}" fill="none" stroke="${d}" stroke-width="${PZ(S*.7)}" stroke-linecap="round"/>`:'');};
  const M=pzMix(p.l,p.r,.5),H=p.h,ax=Math.hypot(H[0]-M[0],H[1]-M[1])||1,u=[(H[0]-M[0])/ax,(H[1]-M[1])/ax],v=[-u[1],u[0]],at=(t,w)=>[M[0]+(H[0]-M[0])*t+v[0]*w,M[1]+(H[1]-M[1])*t+v[1]*w];
  const sg=(p.l[0]-M[0])*v[0]+(p.l[1]-M[1])*v[1]>0?1:-1,W=Math.hypot(p.l[0]-M[0],p.l[1]-M[1]),wd=(t,w)=>at(t,w*sg);
  const torso=`M${PZP(wd(-.1,W+1.4))}Q${PZP(wd(-.26,W*.4))} ${PZP(p.n)}Q${PZP(wd(-.26,-W*.4))} ${PZP(wd(-.1,-W-1.4))}C${PZP(wd(.3,-W-2))} ${PZP(wd(.5,-5.4))} ${PZP(wd(.72,-5.2))}Q${PZP(wd(.9,-5.8))} ${PZP(wd(1.12,-6.6))}Q${PZP(wd(1.3,0))} ${PZP(wd(1.12,6.6))}Q${PZP(wd(.9,5.8))} ${PZP(wd(.72,5.2))}C${PZP(wd(.5,5.4))} ${PZP(wd(.3,W+2))} ${PZP(wd(-.1,W+1.4))}Z`;
  const abs=`M${PZP(wd(.02,W*.86))}Q${PZP(wd(.38,W*.7))} ${PZP(wd(.32,.3))}Q${PZP(wd(.38,-W*.7))} ${PZP(wd(.02,-W*.86))}M${PZP(wd(-.06,0))}L${PZP(wd(.86,0))}M${PZP(wd(.48,3.4))}L${PZP(wd(.48,-3.4))}M${PZP(wd(.62,3.4))}L${PZP(wd(.62,-3.4))}M${PZP(wd(.78,5))}Q${PZP(wd(.98,3))} ${PZP(wd(1.02,0))}Q${PZP(wd(.98,-3))} ${PZP(wd(.78,-5))}`;
  let wear='';
  if(o.wear==='cloth'||o.wear==='belt'){const e=wd(1.5,8.4),g=wd(1.62,-1),h=wd(1.42,-8.8);
    wear=`<path d="M${PZP(wd(.84,6.2))}Q${PZP(wd(.94,0))} ${PZP(wd(.84,-6.2))}L${PZP(h)}Q${PZP(wd(1.56,-5))} ${PZP(g)}Q${PZP(wd(1.6,4))} ${PZP(e)}Z" fill="${x}" stroke="${d}" stroke-width="${S}" stroke-linejoin="round"/><path d="M${PZP(wd(.95,4))}L${PZP(wd(1.44,5))}M${PZP(wd(.97,.6))}L${PZP(wd(1.5,.6))}M${PZP(wd(.95,-3))}L${PZP(wd(1.42,-4.4))}" stroke="${c}" stroke-width="${PZ(S*.8)}"/>`
      +(o.wear==='belt'?`<path d="M${PZP(wd(.76,5.8))}Q${PZP(wd(.86,0))} ${PZP(wd(.76,-5.8))}L${PZP(wd(.98,-6.4))}Q${PZP(wd(1.08,0))} ${PZP(wd(.98,6.4))}Z" fill="${o.m||d}" stroke="${d}" stroke-width="${PZ(S*.8)}"/>`:'');}
  const hd=PZ_HEAD[o.hd||'youth'],a=o.ha||0,ey=o.hd==='murmillo'||o.hd==='thraex'?'':'M2.4,-1.8Q4.4,-3.4 5.8,-1.9Q4.4,-.9 2.4,-1.8Z';
  const head=`<g transform="translate(${PZP(p.n)}) rotate(${a}) scale(${o.fl?-1.02:1.02},1.02) translate(0,-8.6)"><path d="${hd[0]}" fill="${c}" stroke="${d}" stroke-width="${S}" stroke-linejoin="round"/><path d="${hd[1]}" fill="none" stroke="${d}" stroke-width="${PZ(S*.75)}" stroke-linecap="round"/>${ey?`<path d="${ey}" fill="${d}"/>`:''}${o.band&&!/murm|thra/.test(o.hd||'')?`<path d="M-6.9,-1.8Q-1,-6.6 5.9,-4.6" fill="none" stroke="${x===d?c:x}" stroke-width="1.7"/><path d="M-6.8,-1.6L-11,1.6M-6.8,-1.6L-10,4.4" stroke="${x===d?c:x}" stroke-width="1.2" stroke-linecap="round"/>`:''}${o.wr?pzCrown(o.wr):''}</g>`;
  const robe=o.wear==='robe',legs=robe?'':split(()=>leg(p.lk,p.lf,p.lt));
  let gown='';if(robe){const A=wd(.1,W*.9),B=wd(.1,-W*.9),f=p.lf,g=p.rf;let fo='';for(let i=1;i<7;i++){const t=i/7;fo+=`M${PZP(pzMix(wd(.86,5.4),wd(.86,-5.4),t))}L${PZP(pzMix([f[0]-2.6,f[1]-1],[g[0]+2.6,g[1]-1],t))}`;}
    gown=`<path d="${foot(p.lf,p.lt)+foot(p.rf,p.rt)}" fill="${c}" stroke="${d}" stroke-width="${S}"/><path d="M${PZP(A)}Q${PZP(wd(.5,W*.5))} ${PZP(wd(.7,5.4))}L${PZP([f[0]-4,f[1]])}Q${PZP([(f[0]+g[0])/2,Math.max(f[1],g[1])+3])} ${PZP([g[0]+4,g[1]])}L${PZP(wd(.7,-5.4))}Q${PZP(wd(.5,-W*.5))} ${PZP(B)}Q${PZP(wd(.04,0))} ${PZP(A)}Z" fill="${x===d?c:x}" stroke="${d}" stroke-width="${S}" stroke-linejoin="round"/><path d="${fo}M${PZP(wd(.7,5.4))}Q${PZP(wd(.8,0))} ${PZP(wd(.7,-5.4))}M${PZP(wd(.2,W*.6))}Q${PZP(wd(.5,1))} ${PZP(wd(.2,-W*.6))}" fill="none" stroke="${d}" stroke-width="${PZ(S*.7)}"/>`;}
  return (o.back||'')+split(()=>arm(p.l,p.le,p.lh))+(o.far||'')+legs+head+P(torso)+(robe?gown:`<path d="${abs}" fill="none" stroke="${d}" stroke-width="${PZ(S*.7)}" stroke-linecap="round"/>`+split(()=>leg(p.rk,p.rf,p.rt))+wear)+(o.mid||'')+split(()=>arm(p.r,p.re,p.rh))+(o.hand||'');
}
/* the poses */
const PZ_POSE={
  run:{n:[55,22],l:[62,26],r:[46,27],h:[50,53],le:[75,36],lh:[86,24],re:[31,35],rh:[21,24],lk:[72,55],lf:[70,77],lt:[78,79],rk:[36,67],rf:[15,69],rt:[10,78]},
  discus:{n:[63,28],l:[69,35],r:[54,29],h:[43,55],le:[74,50],lh:[63,61],re:[41,20],rh:[29,25],lk:[50,76],lf:[31,87],lt:[26,95],rk:[66,66],rf:[57,88],rt:[69,92]},
  javelin:{n:[50,22],l:[59,27],r:[42,26],h:[48,54],le:[73,24],lh:[86,17],re:[28,24],rh:[30,11],lk:[66,66],lf:[72,87],lt:[82,90],rk:[38,71],rf:[22,86],rt:[31,90]},
  walk:{n:[50,21],l:[57,26],r:[43,26],h:[49,54],le:[68,37],lh:[75,29],re:[38,40],rh:[50,45],lk:[58,70],lf:[60,87],lt:[70,90],rk:[42,71],rf:[32,87],rt:[42,90]},
  win:{n:[50,21],l:[59,26],r:[41,26],h:[50,54],le:[71,33],lh:[73,19],re:[30,35],rh:[33,49],lk:[54,71],lf:[53,88],lt:[63,91],rk:[46,71],rf:[42,88],rt:[34,91]},
  fight:{n:[48,24],l:[57,29],r:[40,29],h:[44,55],le:[68,39],lh:[77,37],re:[27,37],rh:[33,49],lk:[61,66],lf:[62,87],lt:[72,90],rk:[36,71],rf:[21,86],rt:[31,90]},
  throwNet:{n:[52,23],l:[60,28],r:[44,28],h:[48,55],le:[73,34],lh:[84,31],re:[30,31],rh:[22,20],lk:[64,67],lf:[67,87],lt:[77,90],rk:[38,71],rf:[24,86],rt:[34,90]}};
/* the runner, the thrower and the others as the pieces use them: c the figure, d its scratched line, x its cloth */
const pzRunner=(c,d,x,o)=>pzMan(PZ_POSE.run,{c,d,x,wear:'cloth',hd:'beard',band:1,...o});
const pzThrower=(c,d,x,o)=>pzMan(PZ_POSE.discus,{c,d,x,wear:'cloth',hd:'youth',fl:1,ha:-14,band:1,...o,hand:`<circle cx="24" cy="22" r="11" fill="${c}" stroke="${d}" stroke-width="${(o&&o.sw)||1}"/><circle cx="24" cy="22" r="7.4" fill="none" stroke="${d}" stroke-width="${PZ(((o&&o.sw)||1)*.7)}"/>`});
/* an olive leaf from x,y at the angle a: L long, w half as wide as its curve */
const pzLeaf=(x,y,a,L,w)=>{const c=Math.cos(a),s=Math.sin(a),p=(u,v)=>PZ(x+u*c-v*s)+','+PZ(y+u*s+v*c);return `M${p(0,0)}Q${p(L*.45,-w)} ${p(L,0)}Q${p(L*.45,w)} ${p(0,0)}Z`;};
/* an olive tree: a trunk that twists, a crown of leaves; its foot at 0,0, about 40 high */
function pzTree(c,d){let l='';for(const [x,y,r] of [[-9,-27,8.4],[2,-33,9.4],[11,-26,8]])for(const [n,q,z] of [[13,.42,.74],[8,.02,.6]])for(let i=0;i<n;i++){const a=i*Math.PI*2/n+x+q;l+=pzLeaf(x+r*q*Math.cos(a),y+r*q*.9*Math.sin(a),a,r*z,1.6);}
  return `<path d="M-3.4,0C-1.4,-6 -4,-10 -2.4,-15C-5,-18 -8,-20 -10,-24L-8,-25C-5.4,-21.4 -2.6,-19.4 -.4,-18.4C.6,-22 1.4,-26 2,-30L4,-29.6C3.4,-25 3,-21.6 3,-19C6,-20.6 8.6,-22.6 11,-25.4L12.4,-24C9.6,-19.6 6.4,-17 3.6,-15C2.4,-10 5,-6 5.4,0Z" fill="${c}"/><path d="${l}" fill="${c}"/><path d="M-.4,-2C.4,-6 -1,-10 .4,-14" fill="none" stroke="${d}" stroke-width=".7"/>`;}
/* a key pattern: n turns from x,y, z its height; and the running wave */
const pzKey=(x,y,n,z)=>{let d='';for(let i=0;i<n;i++)d+=`M${PZ(x+i*z*1.25)},${PZ(y+z)}v${PZ(-z)}h${PZ(z)}v${PZ(z*.72)}h${PZ(-z*.5)}v${PZ(-z*.34)}`;return d;};
/* a horse at the gallop to the right, in a box of 110 by 74 */
function pzHorse(c,d,sw){
  const S=sw||1,L=(a,b,r,s,m)=>pzLimb(a,b,r,s,m,m/2),hoof=(a,b)=>pzLimb(a,b,1.9,2.3,0);
  const f=(k,h,t)=>L(k[0],k[1],4.2,2.4,.6)+L(k[1],k[2],2.3,1.6,.2)+hoof(k[2],k[3]),st=q=>pzPart(q,c,d,S);
  return st(f([[78,40],[93,40],[101,49],[106,53]])+f([[28,40],[17,51],[5,55],[0,60]]))
    +st('M20,37C12,29 6,34 -6,30C-2,38 8,42 21,41Z')
    +st('M18,38C17,29 25,24.4 36,25C46,25.6 56,27.6 64,24C70,20.6 74,14 78,7.4L79,1.6L82,5L85,1.4L86,6.4C90,9.4 95,14 99.6,18.6C101,20.6 100.4,23.4 98,24C95.4,24 92.4,22.6 89.6,21.4C87,24 87,29 85.6,34C84,40 80,45 73.6,46C62,48 51,43.6 42,44.4C36.6,49.6 27,51.4 22,47C19,44.4 18.2,41.6 18,38Z')
    +st(f([[73,42],[88,49],[97,58],[103,60]])+f([[27,42],[21,55],[9,62],[5,68]]))
    +`<path d="M77,9C72,12 70,18 66,23M76,13L71,12M74,16.6L69,16M71.4,20.4L66.6,20.2M80,8L74.6,17" fill="none" stroke="${d}" stroke-width="${PZ(S*.9)}" stroke-linecap="round"/><path d="M96,20.4L90.6,14.4L85.6,20.6M90.6,14.4L84,8M64,29Q69,36 65,43M36,28Q42,36 35,44M46,40Q54,43 62,42" fill="none" stroke="${d}" stroke-width="${PZ(S*.8)}" stroke-linecap="round"/><circle cx="87.4" cy="11.4" r="1.1" fill="${d}"/>`;
}
/* the four-horse chariot at full gallop, 262 by 92: four horses abreast, each a step ahead of the one behind, the driver in
   his long white dress leaning on the reins. w: the colour of what is painted white */
function pzQuadriga(c,d,w,sw){
  const S=sw||1;let hs='';for(let i=3;i>=0;i--)hs+=`<g transform="translate(${PZ(126+i*8.4)},${PZ(17-i*3.6)}) scale(1.04)">${pzHorse(c,d,S*1.15)}</g>`;
  const spoke=`M52,73.4L52,56.6M43.6,65L60.4,65M46.1,59.1L57.9,70.9M57.9,59.1L46.1,70.9`,D=(q,f,x)=>`<path d="${q}" fill="${f}" stroke="${d}" stroke-width="${S}" stroke-linejoin="round"${x||''}/>`;
  return `<path d="M66,60L150,45" stroke="${c}" stroke-width="2.6" fill="none"/>`+hs
    +D('M72,28C78,31 84,34 92,33L93,36C84,38.6 76,36 69,32Z',c)
    +D('M44,59L50,33C50,27 55,24.4 60,25C65,25.6 67,29 66,34L72,59Z',w)+`<path d="M52,34L48,58M56,34L54,58.4M60,34L60,58.6M63.4,34L66,58.4M49.6,39.6H67.4" stroke="${d}" stroke-width="${PZ(S*.7)}" fill="none"/>`
    +`<g transform="translate(60,25) rotate(12) translate(0,-8.6)"><path d="${PZ_HEAD.beard[0]}" fill="${c}" stroke="${d}" stroke-width="${S}"/><path d="${PZ_HEAD.beard[1]}" fill="none" stroke="${d}" stroke-width="${PZ(S*.75)}"/><path d="M2.4,-1.8Q4.4,-3.4 5.8,-1.9Q4.4,-.9 2.4,-1.8Z" fill="${d}"/></g>`
    +D('M58,29C64,36 74,39 84,37L85,40C74,43 62,40.6 54,33.4Z',c)
    +D('M36,62C32,52 34,44 42,41L44,43.6C38,47 38,54 41,59H70C76,54 77,48 73,42L76,40.4C81,48 80,57 73,63H36Z',c)
    +`<path d="M85,38.6Q140,30 196,30M85,39.4Q140,36 204,38M92,34.6Q140,24 190,22" fill="none" stroke="${c}" stroke-width="${PZ(S*.9)}"/>`
    +`<circle cx="52" cy="65" r="12.4" fill="none" stroke="${d}" stroke-width="${PZ(4.4+S)}"/><circle cx="52" cy="65" r="12.4" fill="none" stroke="${c}" stroke-width="4"/><path d="${spoke}" stroke="${d}" stroke-width="${PZ(2+S)}"/><path d="${spoke}" stroke="${c}" stroke-width="2.2"/><circle cx="52" cy="65" r="3" fill="${c}" stroke="${d}" stroke-width="${S}"/>`;
}
/* a wing spread up and back from the shoulder at 0,0, three rows of feathers */
function pzWing(c,d,sw){
  const S=sw||1;let f='',l='';for(let i=0;i<9;i++){const a=(196+i*8.6)*Math.PI/180,L=44-i*2.6;f+=pzLimb([-4-i*.8,-2+i*.2],[-4+L*Math.cos(a),-2+L*Math.sin(a)],3.4,2,.4);l+=`M${PZ(-4+L*.34*Math.cos(a))},${PZ(-2+L*.34*Math.sin(a))}L${PZ(-4+L*.9*Math.cos(a))},${PZ(-2+L*.9*Math.sin(a))}`;}
  return pzPart(f+'M4,4C2,-10 -8,-22 -20,-28C-22,-18 -18,-4 -4,6Z',c,d,S)+`<path d="${l}M-2,-4Q-8,-14 -17,-20M-6,0Q-12,-8 -19,-12" fill="none" stroke="${d}" stroke-width="${PZ(S*.7)}" stroke-linecap="round"/>`;
}
/* an eagle from the front, its wings up, its head to the right: in a box of 100 by 80 */
function pzEagle(c,d,sw){
  const S=sw||1;let l='';const half=m=>{let f='';for(let i=0;i<8;i++){const a=(-86+i*15)*Math.PI/180,L=44-i*2.4,x0=50+m*(7+i*.5),y0=34+i*1.1,x=x0+m*L*Math.cos(a),y=y0+L*Math.sin(a);f+=pzLimb([x0,y0],[x,y],4,2.6,.4);l+=`M${PZ(x0+(x-x0)*.42)},${PZ(y0+(y-y0)*.42)}L${PZ(x0+(x-x0)*.92)},${PZ(y0+(y-y0)*.92)}`;}return pzPart(f,c,d,S);};
  let br='';for(const [x,y] of [[46,36],[51,36],[56,36],[48.4,41],[53.4,41],[46,46],[51,46],[56,46],[48.4,51],[53.4,51]])br+=`M${x-2},${y}q2,3 4,0`;
  return half(-1)+half(1)+pzPart('M44,60L36,76L42,75L45,79L50,75L55,79L58,75L64,76L56,60Z',c,d,S)+pzPart('M50,14C54,9 61,10 63,15L68,17.4C68.4,19.6 66.6,20.6 65,20L61.4,20C61,24 61,28 61.6,33C62.4,46 58,58 50,63C42,58 38,46 40,34C41.4,26 46,21 50,14Z',c,d,S)
    +`<path d="${l}${br}M46,64L44,74M50,65V74M54,64L56,74M61.4,20Q63.6,18.6 67.6,18.8" fill="none" stroke="${d}" stroke-width="${PZ(S*.8)}" stroke-linecap="round"/><circle cx="59.6" cy="15.6" r="1.2" fill="${d}"/>`;
}
/* a lion leaping to the right, in a box of 110 by 72. m: its mane */
function pzLion(c,d,m,sw){
  const S=sw||1,L=pzLimb,leg=(a,b,e,t)=>L(a,b,5.4,3,1.2)+L(b,e,3,2,.6)+L(e,t,2.6,2.8,0);
  let mane='',ml='';for(let i=0;i<17;i++){const a=i*Math.PI*2/17,x=79+9*Math.cos(a),y=25+10*Math.sin(a);mane+=L([x,y],[79+18.6*Math.cos(a+.16),25+19.4*Math.sin(a+.16)],4.4,1.1,.5);if(i>2&&i<14)ml+=`M${PZ(79+11*Math.cos(a))},${PZ(25+12*Math.sin(a))}L${PZ(79+16.4*Math.cos(a+.13))},${PZ(25+17*Math.sin(a+.13))}`;}
  return pzPart(leg([72,40],[88,48],[98,47],[104,49])+leg([26,40],[16,50],[8,60],[2,61]),c,d,S)
    +pzPart(L([20,32],[4,22],2.4,1.6,1)+L([4,22],[2,9],1.6,1.5,.6)+'M-1,10C-3,4 0,0 4,-2C7,3 6,8 3,11Z',c,d,S)
    +pzPart('M18,38C15,28 24,23.6 34,25C46,26.6 58,24 70,19C78,20 84,30 82,40C78,47 66,46 56,43.6C46,42 40,43 34,46C26,49.6 19,46 18,38Z',c,d,S)
    +pzPart(leg([72,42],[86,55],[96,57],[102,60])+leg([27,42],[24,55],[12,64],[8,69]),c,d,S)
    +pzPart(mane+'M79,14a12,12 0 1 0 .1,0Z',m||c,d,S)
    +pzPart('M72,20C73,13 82,11 88,14.4C92,16 97,18.6 98.4,21C99,23 97.8,24.4 96,24.8L91,25.6L96.6,29.6C96,32.4 92,34.4 88,33.6C80,33.4 72.6,29.6 72,20Z',c,d,S)
    +`<path d="${ml}M96,24.8L90,24.4Q87.4,24.6 86.6,27M92.4,25.4L92.8,27.4M94.6,28L94,26.4M78,14C76,11 72.4,12 73,16M88,33.6Q85,32 84.6,29M34,28Q41,34 35,44M62,26Q68,33 64,43M42,41Q50,38 58,41" fill="none" stroke="${d}" stroke-width="${PZ(S*.8)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M84.4,18.4Q87,16.8 89.4,18.8Q86.8,20 84.4,18.4Z" fill="${d}"/><path d="M96,20.2L98.6,21.4L96.8,22.8Z" fill="${d}"/>`;
}
/* a temple's front, 100 by 70: six columns, a gable with a round shield in it, three steps. w its stone, d its line, r the
   red and b the blue it was painted in */
function pzTemple(w,d,r,b){
  let c='',l='',t='';for(let i=0;i<6;i++){const x=11+i*15.6;c+=`M${PZ(x-3.6)},62L${PZ(x-3)},33H${PZ(x+3)}L${PZ(x+3.6)},62ZM${PZ(x-5)},29H${PZ(x+5)}V31L${PZ(x+3.4)},33H${PZ(x-3.4)}L${PZ(x-5)},31Z`;l+=`M${PZ(x-1.2)},34V62M${PZ(x+1.2)},34V62`;}
  for(let i=0;i<12;i++)t+=`M${PZ(7.4+i*7.6)},23.4h3.2v3.6h-3.2Z`;
  return `<path d="M8,30H92V62H8Z" fill="${d}" fill-opacity=".5"/><g fill="${w}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"><path d="${c}"/><path d="M4,22H96V29H4Z"/><path d="M50,2L98,22H2Z"/><path d="M4,62H96V64.6H4ZM2,64.6H98V67.4H2ZM0,67.4H100V70H0Z"/></g><path d="M50,6L86,20.4H14Z" fill="${r}"/><circle cx="50" cy="15.4" r="3.6" fill="${w}"/><path d="M28,19.6Q36,14 43,18.6M72,19.6Q64,14 57,18.6" fill="none" stroke="${w}" stroke-width="1.6" stroke-linecap="round"/><path d="${t}" fill="${b}"/><path d="${l}" stroke="${d}" stroke-width=".5" stroke-opacity=".7"/>`;
}
/* the wreath of a winner on a head in profile (as PZ_HEAD is drawn): leaves along the hair */
const pzCrown=(c)=>{let l='';for(let i=0;i<6;i++){const t=i/5,x=-6.6+t*12,y=-1.6-Math.sin(t*2.2+.3)*4.6;l+=pzLeaf(x,y,-.9+t*.7,5.4,1.5)+pzLeaf(x,y,.2+t*.5,4.2,1.3);}return `<path d="${l}" fill="${c}"/>`;};
/* what the pages that are fetched later draw with (game/lazy/parpari.js, G.rungs.pz) */
const PZ_KIT={man:pzMan,pose:PZ_POSE,head:PZ_HEAD,runner:pzRunner,thrower:pzThrower,quadriga:pzQuadriga,horse:pzHorse,lion:pzLion,eagle:pzEagle,wing:pzWing,temple:pzTemple,tree:pzTree,key:pzKey,leaf:pzLeaf,crown:pzCrown,limb:pzLimb};

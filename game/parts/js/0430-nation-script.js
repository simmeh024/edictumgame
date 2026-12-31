/* ───────── the nation's script: an alphabet of its own (Script Studio) ─────────
   Every nation writes in letters of its own: 36 signs (A–Z, then 0–9) drawn from a seed in one of nineteen families. The
   script is a skin over ordinary words. The record keeps and sends the words as they are typed; the script is only how
   some of them are drawn: under the Overview on the nation page (always), and where the nation turns it on, its name
   under the title, the motto on the arms' scroll and on the banknotes, a line under the signature of its letters, and
   the words of a letter or of a chat line written between [[ and ]]. Every drawing carries the plain words for screen readers and as a
   tooltip, and a moderator reads the letter as it was written. n.scr {s seed, f family, w weight 1–3, sl slant in
   degrees, tm ends, ink, on [where]}; without it a nation has the script its seed gives it. Drawn as SVG paths, so
   nothing is downloaded. */
const SCR_FAM={ang:'Angular',brush:'Brush',wedge:'Wedge',loop:'Loops',dot:'Dots and bars',knot:'Knotwork',ink:'Ink squares',stamp:'Stamped',mod:'Modern',rom:'Roman',chan:'Chancery',mos:'Mosaic',star:'Constellations',blk:'Blackletter',stn:'Stencil',spr:'Sprigs',cord:'Knotted cords',seal:'Seal cut',pict:'Pictograms'};
/* a nation that never chose draws its family from the first six, so families added later never change its script */
const SCR_FAM0=['ang','brush','wedge','loop','dot','knot'];
/* the families drawn with a brush (tapered, filled strokes: no ends to choose) */
const SCR_BRF=new Set(['brush','ink','rom','chan','mos','star','blk','stn','seal','pict']);
/* the families whose strokes keep their own turns (the pen's roundness does nothing to them) */
const SCR_NRD=new Set(['mos','star','stn','cord','seal','pict']);
const SCR_TM={round:'Round',flat:'Flat',serif:'Serifs',dot:'Dots'};
const SCR_INK={iron:['Iron gall','#2B2622'],sepia:['Sepia','#6B4423'],oxblood:['Oxblood','#7A1F1F'],royal:['Royal blue','#1F3A7A'],verdigris:['Verdigris','#1F6B5C'],gold:['Gold','#A07818']};
const SCR_ON={title:'Under your name on your nation page',arms:'On the motto scroll of your arms',note:'The motto on your banknotes',sign:'Under your signature in letters',
  val:'The value on your banknotes, beside the plain number',coin:'Your name round the foot of your coins',pass:'Your name on your identity card',map:'Your capital’s name on the map, close up',city:'The name plates of your cities',air:'The name of your airline',edict:'Over the edicts you decide'};
/* the finer pen: how round the strokes turn (rd), how much thick differs from thin (ct); numerals of their own (nm);
   first letters (cp); what joins the letters of a word (jn); what the ink does (fx) */
const SCR_RD={0:'As drawn',1:'Cut',2:'Soft',3:'Round'},SCR_CT={0:'Even',1:'A little',2:'Clear',3:'Strong'},SCR_NM={tally:'Tally marks',bars:'Dots and bars',rods:'Counting rods'},SCR_CP={0:'All the same',1:'Larger first letters',2:'A framed first letter'},SCR_JN={link:'Linked',foot:'A line at the foot',head:'A line at the head'},SCR_FX={gold:'Gold leaf',bleed:'Bleeding ink',aged:'Aged'};
const SCR_GP=[-2,8],SCR_HT=[80,130];
const SCR_W=[0,.8,1.25,1.75],SCR_H=14,SCR_SL=14;
const SCR_ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/* which way the words run (dr). Columns need room: the nation page and the Studio set them; a scroll, a banknote, a
   letter or the title keep a line, read from left to right */
const SCR_DIR={ltr:'Left to right',rtl:'Right to left',ttb:'In columns',bou:'Ox-turning'};
/* signs drawn by hand (cg): on a grid of 5 × 8 points (scrNode), each stroke a run of points, one character a point
   (SCR_B); "~" makes a stroke a curve, a stroke that ends where it began is a closed shape, ".x" is a dot */
const SCR_B='0123456789abcdefghijklmnopqrstuvwxyzABCD',SCR_MAX={st:10,pt:20,dt:6,len:480,all:9000};
/* the letter editor draws on a finer grid, in half units (one base-36 character across, 0–k, one down, 0–s): a stroke
   is "@", s or c (straight or curved), its brush (0 the pen, 1 even, 2 swelling, 3 pressed then lifted, 4 lifted then
   pressed, 5 heavy at both ends), its width (1 thin, 2 normal, 3 thick) and its points; one that ends where it began is
   closed. A dot is ":", its size (1–3) and its point. The pen follows the script's weight and ends; a brush has its own */
const SCR_BRUSH={0:'Pen',1:'Even',2:'Swelling',3:'Pressed, then lifted',4:'Lifted, then pressed',5:'Heavy ends'};
const SCR_PFC={1:4,2:0,3:1,4:3,5:2},SCR_WM={1:.55,2:1,3:1.6},SCR_DS={1:.7,2:1.05,3:1.5};
const scrH=ch=>parseInt(ch,36)/2,scrHc=v=>Math.round(v*2).toString(36);
/* the stored choice, checked: anything not understood is left out */
function scrClean(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;const o={};
  if(Number.isInteger(r.s)&&r.s>=0&&r.s<4294967296)o.s=r.s;
  if(Object.prototype.hasOwnProperty.call(SCR_FAM,r.f))o.f=r.f;
  if([1,2,3].includes(r.w))o.w=r.w;
  if(Number.isInteger(r.sl)&&Math.abs(r.sl)<=SCR_SL&&r.sl)o.sl=r.sl;
  if(Object.prototype.hasOwnProperty.call(SCR_TM,r.tm))o.tm=r.tm;
  if(Object.prototype.hasOwnProperty.call(SCR_INK,r.ink)||/^#[0-9a-f]{6}$/.test(r.ink))o.ink=r.ink;
  const has=(t,v)=>typeof v!=='object'&&!!v&&Object.prototype.hasOwnProperty.call(t,v),num=(k,a,b)=>{if(Number.isInteger(r[k])&&r[k]>=a&&r[k]<=b&&r[k])o[k]=r[k];};
  num('gp',...SCR_GP);num('rd',1,3);num('ct',1,3);num('cp',1,2);if(Number.isInteger(r.ht)&&r.ht>=SCR_HT[0]&&r.ht<=SCR_HT[1]&&r.ht%5===0&&r.ht!==100)o.ht=r.ht;
  if(has(SCR_NM,r.nm))o.nm=r.nm;if(has(SCR_JN,r.jn))o.jn=r.jn;if(has(SCR_FX,r.fx))o.fx=r.fx;
  const on=Array.isArray(r.on)?[...new Set(r.on.filter(k=>Object.prototype.hasOwnProperty.call(SCR_ON,k)))]:[];if(on.length)o.on=on;
  /* direction; a second family blended in (mx) for a share of the letters (mp); a family for single letters (lf);
     signs drawn by hand (cg) */
  if(['rtl','ttb','bou'].includes(r.dr))o.dr=r.dr;
  if(Object.prototype.hasOwnProperty.call(SCR_FAM,r.mx))o.mx=r.mx;
  if(Number.isInteger(r.mp)&&r.mp>=10&&r.mp<=90&&r.mp%10===0)o.mp=r.mp;
  const per=(x,ok)=>{if(!x||typeof x!=='object'||Array.isArray(x))return null;const q={};for(const [k,v] of Object.entries(x))if(k.length===1&&SCR_ABC.includes(k)&&ok(v))q[k]=v;return Object.keys(q).length?q:null;};
  const lf=per(r.lf,v=>Object.prototype.hasOwnProperty.call(SCR_FAM,v));if(lf)o.lf=lf;
  /* a letter drawn again (rr: how many times), a letter that is locked (pn: the seed, the family and the drawing it has) */
  const rr=per(r.rr,v=>Number.isInteger(v)&&v>0&&v<1000);if(rr)o.rr=rr;const pn=per(r.pn,scrPinOk);if(pn)o.pn=pn;
  const cg=per(r.cg,scrCodeOk);if(cg){let tot=0;for(const k of Object.keys(cg)){tot+=cg[k].length;if(tot>SCR_MAX.all)delete cg[k];}if(Object.keys(cg).length)o.cg=cg;}
  return Object.keys(o).length?o:null;
}
/* the script a nation writes in: its own choice over what its seed gives it */
const scrPinOk=v=>{const q=typeof v==='string'?/^([0-9a-z]{1,7})\.([a-z]+)\.(\d{1,3})$/.exec(v):null;return !!q&&parseInt(q[1],36)<4294967296&&Object.prototype.hasOwnProperty.call(SCR_FAM,q[2]);};
function scrDef(n){const k=String(n&&(n.seed||n.name)||'x'),fk=SCR_FAM0;return {s:hash('scr:'+k),f:fk[hash('scrf:'+k)%fk.length],w:2,sl:0,tm:'round',ink:'',on:[],dr:'ltr',mx:'',mp:30,lf:{},cg:{},rr:{},pn:{},gp:0,ht:100,rd:0,ct:0,nm:'',cp:0,jn:'',fx:''};}
function scrOf(n){return Object.assign(scrDef(n),scrClean(n&&n.scr)||{});}

/* ── the letters: each is strokes (points, smooth or not, closed or not), filled shapes and dots, on a 10 × 14 box ── */
const scrP=(x,y)=>[Math.round(x*100)/100,Math.round(y*100)/100];
/* plane geometry for the stencil and the sprigs: a point's distance from a segment; a line's length; a line resampled
   at even steps; a point and the way forward a fraction of the way along a line; a line thinned to the points it needs
   (Ramer, Douglas and Peucker); a run of points with its box and its thinned line, so a point far from it is turned
   away without measuring and a near one is measured against a few segments, not hundreds */
const scrSegD=(q,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L)):0;return Math.hypot(a[0]+dx*t-q[0],a[1]+dy*t-q[1]);};
const scrLen=P=>{let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return l;};
function scrDense(P,step){const o=[P[0]];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let j=1;j<=n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);}return o;}
function scrAlong(P,f){
  const L=scrLen(P)*Math.max(0,Math.min(1,f));let acc=0;
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(acc+l>=L||i===P.length-1){const t=l?(L-acc)/l:0;return {p:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d:[(b[0]-a[0])/(l||1),(b[1]-a[1])/(l||1)]};}acc+=l;}
  return {p:P[0],d:[0,-1]};
}
function scrThin(P,eps){
  if(P.length<3)return P;let m=0,k=0;const a=P[0],b=P[P.length-1];
  for(let i=1;i<P.length-1;i++){const d=scrSegD(P[i],a,b);if(d>m){m=d;k=i;}}
  return m<=eps?[a,b]:scrThin(P.slice(0,k+1),eps).slice(0,-1).concat(scrThin(P.slice(k),eps));
}
function scrRun(P){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const v of P){a=Math.min(a,v[0]);b=Math.max(b,v[0]);c=Math.min(c,v[1]);d=Math.max(d,v[1]);}return {P,Q:scrThin(P,.04),box:[a,b,c,d]};}
function scrNear(q,o,D){const [a,b,c,d]=o.box;if(q[0]<a-D||q[0]>b+D||q[1]<c-D||q[1]>d+D)return false;for(let i=0;i+1<o.Q.length;i++)if(scrSegD(q,o.Q[i],o.Q[i+1])<D)return true;return false;}
/* the stencil's bridge: a stroke stops this far (from line to line) short of a stroke laid before it */
const SCR_STN_GAP=2.35;
const SCR_GEN={
  /* a stave or two, cut with straight branches */
  ang(r){
    const S=[],rows=[0,3.5,7,10.5,14],pk=a=>a[Math.floor(r()*a.length)];
    const two=r()<.2,sx=two?0:pk([0,0,5]),staves=two?[0,10]:[sx];
    for(const x of staves)S.push({p:[scrP(x,0),scrP(x,14)]});
    const nb=1+Math.floor(r()*(two?2:3));
    for(let i=0;i<nb;i++){
      const x0=pk(staves),y0=pk(rows),dirs=x0===0?[1]:x0===10?[-1]:[-1,1],d=pk(dirs),x1=x0+d*(sx===5&&!two?5:pk([5,10])),dy=pk([-7,-3.5,3.5,7,0,-3.5,3.5]);
      const y1=Math.min(14,Math.max(0,y0+dy));
      if(r()<.25&&!two){const ym=Math.min(14,y0+7);S.push({p:[scrP(x0,y0),scrP(x1,(y0+ym)/2),scrP(x0,ym)]});}
      else if(x1>=0&&x1<=10)S.push({p:[scrP(x0,y0),scrP(x1,y1)]});
    }
    return {S};
  },
  /* curved strokes through three or four points, drawn as a brush would: thick in the middle, fine at the ends */
  brush(r){
    const S=[],n=r()<.35?1:2;
    for(let i=0;i<n;i++){const m=3+Math.floor(r()*2),p=[],x0=r()*10;for(let j=0;j<m;j++)p.push(scrP(Math.min(10,Math.max(0,x0+(r()-.5)*(i?9:12))),(i?3+r()*8:0)+j/(m-1)*(i?4+r()*3:14)));S.push({p,sm:1});}
    const D=r()<.3?[[scrP(1+r()*8,r()<.5?1.5:12.5),1.15]]:[];
    return scrFit({S,D,br:1});
  },
  /* wedges: a triangular head pressed in, and its tail */
  wedge(r){
    const F=[],S=[],n=2+Math.floor(r()*3),used=new Set();
    for(let i=0;i<n;i++){
      const t=['h','h','v','v','d','k'][Math.floor(r()*6)];let x,y,dx,dy,L;
      if(t==='h'){x=0;y=[1.5,7,12.5][Math.floor(r()*3)];dx=1;dy=0;L=[6,10][Math.floor(r()*2)];if(L<10&&r()<.5)x=4;}
      else if(t==='v'){x=[1.5,5,8.5][Math.floor(r()*3)];y=0;dx=0;dy=1;L=[7,14][Math.floor(r()*2)];if(L<14&&r()<.5)y=7;}
      else if(t==='d'){x=r()<.5?0:10;y=r()<.5?0:7;dx=x?-.7071:.7071;dy=.7071;L=8;}
      else{x=[3,7][Math.floor(r()*2)];y=[3.5,10.5][Math.floor(r()*2)];}
      const key=t+x+','+y;if(used.has(key))continue;used.add(key);
      if(t==='k'){F.push([scrP(x+2.6,y-2.6),scrP(x-1.6,y),scrP(x+2.6,y+2.6),scrP(x+1,y)]);continue;}
      const h=2.6,px=-dy,py=dx;
      F.push([scrP(x+px*1.7,y+py*1.7),scrP(x+dx*h,y+dy*h),scrP(x-px*1.7,y-py*1.7)]);
      S.push({p:[scrP(x+dx*h*.6,y+dy*h*.6),scrP(x+dx*L,y+dy*L)],th:1});
    }
    return {S,F};
  },
  /* a ring or a bow, with a hook, a tail or a curl on it */
  loop(r){
    const S=[],D=[],cx=[3,5,7][Math.floor(r()*3)],cy=[4,7,10][Math.floor(r()*3)],R=2.6+r()*1.6,ring=k=>{const p=[];for(let i=0;i<k;i++){const a=i/k*Math.PI*2;p.push(scrP(cx+Math.cos(a)*R,cy+Math.sin(a)*R*1.15));}return p;};
    const kind=Math.floor(r()*3);
    if(kind===0)S.push({p:ring(8),sm:1,z:1});
    else{const a0=Math.floor(r()*4)*Math.PI/2,sp=Math.PI*(1+r()*.5),p=[];for(let i=0;i<=6;i++){const a=a0+sp*i/6;p.push(scrP(cx+Math.cos(a)*R,cy+Math.sin(a)*R*1.15));}S.push({p,sm:1});}
    const add=1+Math.floor(r()*2);
    for(let i=0;i<add;i++){
      const w=Math.floor(r()*4);
      if(w===0)S.push({p:[scrP(cx+R*(r()<.5?-1:1),cy),scrP(cx+R*(r()<.5?-1:1)*.4,cy<7?14:0)],sm:0});
      else if(w===1){const y=r()<.5?1:13,x=r()*4+3;S.push({p:[scrP(x-2.5,y),scrP(x,y+(y<7?2.5:-2.5)),scrP(x+2.5,y),scrP(x+1.2,y+(y<7?-.6:.6))],sm:1});}
      else if(w===2)D.push([scrP(cx,cy<7?13:1),1.1]);
      else{const y=cy<7?cy+R+1:cy-R-1;S.push({p:[scrP(.5,y),scrP(9.5,y)]});}
    }
    return {S,D};
  },
  /* bars and dots hanging from a headline that joins the letters of a word */
  dot(r){
    const S=[],D=[],n=1+Math.floor(r()*3),seen=new Set();
    for(let i=0;i<n;i++){
      const t=r();
      if(t<.45){const x=[1,5,9][Math.floor(r()*3)],L=[6,10,13][Math.floor(r()*3)],k='v'+x;if(seen.has(k))continue;seen.add(k);S.push({p:[scrP(x,1),scrP(x,1+L)]});}
      else if(t<.75){const y=[5,9,13][Math.floor(r()*3)],x0=r()<.5?0:3,k='h'+y;if(seen.has(k))continue;seen.add(k);S.push({p:[scrP(x0,y),scrP(x0+7,y)]});}
      else{const x=[2.5,7.5][Math.floor(r()*2)],y=[5,9.5][Math.floor(r()*2)];S.push({p:[scrP(x-2.5,y+2.5),scrP(x,y),scrP(x+2.5,y+2.5)]});}
    }
    const nd=Math.floor(r()*3);for(let i=0;i<nd;i++)D.push([scrP([2,5,8][Math.floor(r()*3)],[4,8,12.5][Math.floor(r()*3)]),1]);
    if(!S.length)S.push({p:[scrP(5,1),scrP(5,11)]});
    return {S,D,hl:1};
  },
  /* a band that loops from side to side and crosses itself, the same on both sides (a figure of eight, a trefoil, or a
     ring the band passes through), with a stem, a bar, a small ring or two dots on it */
  knot(r){
    const S=[],D=[],ring=(cx,cy,R,k)=>{const p=[];for(let i=0;i<k;i++){const a=i/k*Math.PI*2;p.push(scrP(cx+Math.cos(a)*R,cy+Math.sin(a)*R));}return {p,sm:1,z:1};};
    if(r()<.75){const k=r()<.55?2:3,L=[];
      for(let i=0;i<k;i++)L.push([Math.round(r()*3.5*2)/2,Math.round((i/(k-1)*12+1+(r()-.5)*2.4)*2)/2]);
      const M=q=>[10-q[0],q[1]],p=k===2?[L[0],M(L[1]),L[1],M(L[0])]:[L[0],M(L[1]),L[2],M(L[0]),L[1],M(L[2])];
      S.push({p:p.map(q=>scrP(q[0],q[1])),sm:1,z:1});}
    else{const cy=4+Math.round(r()*6),R=2.4+r()*1.2,up=r()<.5;S.push(ring(5,cy,R,8));S.push({p:[scrP(1,up?1:13),scrP(3,cy),scrP(7,cy),scrP(9,up?13:1)],sm:1});}
    const t=r();
    if(t<.22)S.push({p:[scrP(5,0),scrP(5,14)]});else if(t<.38)S.push({p:[scrP(1,7),scrP(9,7)]});
    else if(t<.56){const top=r()<.5;S.push(ring(5,top?1.4:12.6,1.3,6));}else if(t<.7)D.push([scrP(1.2,7),1],[scrP(8.8,7),1]);
    return scrFit({S,D});
  },
  /* brush strokes in a square: a level stroke heavy at both ends, an upright one (perhaps flicked into a hook), a
     sweep falling to the left, a press falling to the right, a dot, a stroke that turns its corner; two to four */
  ink(r){
    const S=[],pk=a=>a[Math.floor(r()*a.length)],J=()=>(r()-.5)*.6,used=new Set(),n=2+Math.floor(r()*2.6),add=(k,t)=>{if(!used.has(k)){used.add(k);S.push(t);}};
    for(let tries=0;S.length<n&&tries<24;tries++){
      const t=r();
      if(t<.28){const y=pk([2.5,5,7.5,10,12]),a=pk([0,1.5,3]),b=pk([7,8.5,10]);add('h'+y,{p:[scrP(a,y+.3),scrP(b,y-.3)],pf:2});}
      else if(t<.5){const x=pk([2,5,8]),y0=pk([1.5,3.5]),y1=pk([10.5,12.5]),hk=r()<.4;add('v'+x,{p:hk?[scrP(x,y0),scrP(x,y1),scrP(x-1.6,y1-1.3)]:[scrP(x,y0),scrP(x,y1)],pf:hk?1:2});}
      else if(t<.64){const x=pk([5,6.5,8]);add('l'+x,{p:[scrP(x,2+J()),scrP(x-1.5,7),scrP(x-5,11.5+J())],pf:1});}
      else if(t<.76){const x=pk([1.5,3]);add('r'+x,{p:[scrP(x,4.5),scrP(x+2.8,8.5),scrP(x+6.5,11.5)],pf:3});}
      else if(t<.88){const x=pk([1.5,3,7,8.5]),y=pk([2,4.5,9]);add('d'+x+','+y,{p:[scrP(x,y),scrP(x+1.1,y+1.5)],pf:3});}
      else{const y=pk([2.5,4]),x1=pk([8,9.5]);add('c'+y,{p:[scrP(1,y),scrP(x1,y-.3),scrP(x1-.3,12)],pf:2});}
    }
    return {S,br:1};
  },
  /* a stamped sign: a ring, a diamond, a square, a triangle, an hourglass or a ladder with a zigzag, and one or two
     marks on it (a dot, a cross, a bar, an inner ring, corner dots, rays, a staff through it, two short bars) */
  stamp(r){
    const S=[],D=[],pk=a=>a[Math.floor(r()*a.length)],ring=(cx,cy,R,k)=>({p:[...Array(k)].map((_,i)=>scrP(cx+Math.cos(i/k*2*Math.PI)*R,cy+Math.sin(i/k*2*Math.PI)*R)),sm:1,z:1});
    const m=Math.floor(r()*6),cy=m===3?8.5:7;
    if(m===0)S.push(ring(5,7,4.4,10));
    else if(m===1)S.push({p:[scrP(5,1.8),scrP(9.8,7),scrP(5,12.2),scrP(.2,7)],z:1});
    else if(m===2)S.push({p:[scrP(1,2.5),scrP(9,2.5),scrP(9,11.5),scrP(1,11.5)],z:1});
    else if(m===3)S.push({p:[scrP(5,2),scrP(9.8,12),scrP(.2,12)],z:1});
    else if(m===4)S.push({p:[scrP(1,2),scrP(9,2),scrP(1,12),scrP(9,12)],z:1});
    else S.push({p:[scrP(1.5,1),scrP(1.5,13)]},{p:[scrP(8.5,1),scrP(8.5,13)]},{p:[scrP(1.5,3),scrP(8.5,6),scrP(1.5,9),scrP(8.5,12)]});
    const marks=new Set(),k=1+Math.floor(r()*2);while(marks.size<k)marks.add(pk(['dot','cross','bar','inner','corners','rays','staff','pair']));
    for(const q of marks){
      if(q==='dot')D.push([scrP(5,cy),1.3]);
      else if(q==='cross')S.push({p:[scrP(5,cy-2.4),scrP(5,cy+2.4)]},{p:[scrP(2.6,cy),scrP(7.4,cy)]});
      else if(q==='bar')S.push({p:[scrP(0,cy),scrP(10,cy)]});
      else if(q==='inner')S.push(ring(5,cy,1.7,8));
      else if(q==='corners')D.push([scrP(.6,.8),.9],[scrP(9.4,.8),.9],[scrP(.6,13.2),.9],[scrP(9.4,13.2),.9]);
      else if(q==='rays')S.push({p:[scrP(5,0),scrP(5,1.4)]},{p:[scrP(5,12.6),scrP(5,14)]});
      else if(q==='staff')S.push({p:[scrP(5,0),scrP(5,14)]});
      else S.push({p:[scrP(3.6,cy-2),scrP(3.6,cy+2)]},{p:[scrP(6.4,cy-2),scrP(6.4,cy+2)]});
    }
    return {S,D};
  },
  /* one even line along the grid's right angles, its corners rounded; perhaps a dot or a short bar beside it */
  mod(r){
    const N=i=>[(i%3)*5,Math.floor(i/3)*7],nb=i=>[i-3,i+3,i%3?i-1:-1,i%3<2?i+1:-1].filter(j=>j>=0&&j<9);let path=[];
    for(let tries=0;tries<30;tries++){const len=4+Math.floor(r()*3);path=[Math.floor(r()*9)];
      while(path.length<len){const c=nb(path[path.length-1]).filter(j=>!path.includes(j));if(!c.length)break;path.push(c[Math.floor(r()*c.length)]);}
      if(path.length>=4&&path.some(j=>j<3)&&path.some(j=>j>5))break;}
    const S=[{p:scrRound(path.map(N),2.2)}],D=[],t=r(),free=[...Array(9).keys()].filter(i=>!path.includes(i));
    if(t<.3&&free.length){const q=N(free[Math.floor(r()*free.length)]);D.push([scrP(q[0],q[1]),1]);}
    else if(t<.45&&free.length){const q=N(free[Math.floor(r()*free.length)]);S.push({p:[scrP(q[0],Math.max(0,q[1]-2.5)),scrP(q[0],Math.min(14,q[1]+2.5))]});}
    return {S,D};
  },
  /* Roman capitals: a stem with bowls or bars, diagonals, or a round, thick and thin from a chisel-edged brush held at
     thirty degrees, with serifs; most signs carry a mark of their own (a dot above, below or inside, a bar above) */
  rom(r){
    const S=[],D=[],pk=a=>a[Math.floor(r()*a.length)],L=(...q)=>({p:q.map(v=>scrP(v[0],v[1]))}),C=(...q)=>({p:q.map(v=>scrP(v[0],v[1])),sm:1}),ser=(x,y)=>L([x-1.4,y],[x+1.4,y]),k=Math.floor(r()*4);
    if(k===0){const b=Math.floor(r()*4);S.push(L([1.5,0],[1.5,14]),ser(1.5,14));
      if(b===0||b===2)S.push(C([1.5,0],[6,0],[8.5,1.8],[8.5,5.2],[6,7],[1.5,7]));
      if(b===1||b===2)S.push(C([1.5,7],[6.5,7],[9,9],[9,12],[6.5,14],[1.5,14]));
      if(b===3)S.push(C([1.5,0],[5.5,0],[9,3.5],[9,10.5],[5.5,14],[1.5,14]));
      if(b===1)S.push(ser(1.5,0));if(b===0&&r()<.5)S.push(L([4.5,7],[9,14]),ser(9,14));}
    else if(k===1){const x=pk([1.5,5]),bars=pk([[0],[7],[14],[0,7],[0,14],[7,14],[0,7,14]]);S.push(L([x,0],[x,14]));
      if(!bars.includes(0))S.push(ser(x,0));if(!bars.includes(14))S.push(ser(x,14));
      for(const y of bars)S.push(x<3?L([x,y],[y===7?7:8.5,y]):L([1,y],[9,y]));}
    else if(k===2){const d=Math.floor(r()*6);
      if(d===0)S.push(L([.5,14],[5,0],[9.5,14]),ser(.5,14),ser(9.5,14));
      else if(d===1)S.push(L([.5,0],[5,14],[9.5,0]),ser(.5,0),ser(9.5,0));
      else if(d===2)S.push(L([1,14],[1,0],[9,14],[9,0]),ser(1,14),ser(9,0));
      else if(d===3)S.push(L([.5,0],[9.5,14]),L([9.5,0],[.5,14]),ser(.5,0),ser(9.5,0),ser(.5,14),ser(9.5,14));
      else if(d===4)S.push(L([1.5,0],[1.5,14]),L([9,0],[1.5,8]),L([4,5.6],[9.5,14]),ser(1.5,0),ser(1.5,14),ser(9.5,14));
      else S.push(L([.5,0],[5,7],[9.5,0]),L([5,7],[5,14]),ser(5,14),ser(.5,0),ser(9.5,0));
      if(d===0&&r()<.6)S.push(L([2.6,9],[7.4,9]));}
    else{const d=Math.floor(r()*5);
      if(d===0)S.push({p:[[5,0],[9.5,3.5],[9.5,10.5],[5,14],[.5,10.5],[.5,3.5]].map(v=>scrP(v[0],v[1])),sm:1,z:1});
      else if(d===1)S.push(C([9,2],[6,0],[2,1.5],[.5,7],[2,12.5],[6,14],[9,12]));
      else if(d===2)S.push(C([1,2],[4,0],[8,1.5],[9.5,7],[8,12.5],[4,14],[1,12]));
      else if(d===3)S.push(C([8.5,2],[5,0],[1.5,2.5],[3,6],[7,8],[8.5,11.5],[5,14],[1.5,12]));
      else S.push(C([1,0],[1,9],[3,13.5],[7,13.5],[9,9],[9,0]),ser(1,0),ser(9,0));
      if(d<3&&r()<.5)S.push(L([5.5,7.5],[9.5,7.5]));}
    const m=Math.floor(r()*5);
    if(m===0)D.push([scrP(5,-1.6),.9]);else if(m===1)D.push([scrP(5,15.6),.9]);else if(m===2)S.push(L([3.5,-1.5],[6.5,-1.5]));else if(m===3)D.push([scrP(5,7),.85]);
    return {S,D,br:1,nib:.52,nk:.62};
  },
  /* a chancery hand: one flowing stroke from the join on the left to the join on the right (both at the same height,
     so the signs of a word run into each other) through an arch, a cup, a bowl, a loop up or down, a wave or a peak,
     perhaps with a dot, a crossbar or a tick; a broad nib at forty-five degrees */
  chan(r){
    const J=(v,a)=>v+(r()-.5)*a,B=[
      [[2,6],[2,11],[3,7],[6,5.5],[7.5,7],[7.5,11]],[[1.5,5.5],[2,10.5],[4.5,11],[6.5,6],[7,10.5]],[[5,5.5],[2.5,7],[2.5,10.5],[5,11],[6,6],[6.5,10.5]],
      [[4,4],[4.5,.8],[3,1.5],[2.5,6],[3,10.8]],[[4,6],[4.5,10],[4.5,13.5],[2.5,13.5],[3,11]],[[3,6],[6,7],[4,10],[7,11]],[[2,6],[4.5,11],[7,6],[7.5,9]],
      [[3,4],[3.5,.8],[2.5,1.5],[2.5,10.5],[3.5,7],[6.5,5.8],[7.5,8],[7.5,11]]];
    const b=B[Math.floor(r()*B.length)].map(q=>[Math.min(9.4,Math.max(.6,J(q[0],1.2))),Math.min(13.8,Math.max(.4,J(q[1],1)))]),S=[{p:[[0,10],...b,[10,10]].map(q=>scrP(q[0],q[1])),sm:1}],D=[],x=r();
    if(x<.22)D.push([scrP(J(4,2),3),.9]);else if(x<.4)S.push({p:[scrP(J(2,1),5),scrP(J(7,1),4.6)]});else if(x<.52)S.push({p:[scrP(J(6,1.5),2),scrP(J(7.5,1.5),4)]});
    return {S,D,br:1,nib:.79,nk:.55,jn:1};
  },
  /* mosaic: lines of tiles on a grid of 5 × 7 (a column, a row, a diagonal; two or three of them), perhaps a lone
     tile, each tile laid a little askew; a sign less than five rows tall gets a column */
  mos(r){
    const cells=new Set(),add=(c,y)=>{if(c>=0&&c<5&&y>=0&&y<7)cells.add(c+','+y);},n=2+Math.floor(r()*2);
    for(let i=0;i<n;i++){const t=r();
      if(t<.35){const c=Math.floor(r()*5),a=Math.floor(r()*3),b=4+Math.floor(r()*3);for(let y=a;y<=b;y++)add(c,y);}
      else if(t<.7){const y=Math.floor(r()*7),a=Math.floor(r()*2),b=3+Math.floor(r()*2);for(let x=a;x<=b;x++)add(x,y);}
      else{const dx=r()<.5?1:-1,y0=Math.floor(r()*3);let c=dx>0?Math.floor(r()*2):4-Math.floor(r()*2);for(let y=y0;y<y0+4;y++){add(c,y);c+=dx;}}}
    if(r()<.4)add(Math.floor(r()*5),Math.floor(r()*7));
    const ys=[...cells].map(k=>+k.split(',')[1]);if(Math.max(...ys)-Math.min(...ys)<4){const c=Math.floor(r()*5);for(let y=1;y<=5;y++)add(c,y);}
    return {S:[],T:[...cells].sort().map(k=>{const [c,y]=k.split(',').map(Number);return [scrP(c*2.5,y*2.2+.4),Math.round((r()-.5)*14)];})};
  },
  /* constellations: three to five stars on a loose grid of 3 × 4, joined by hairlines that stop short of each star (a
     step to a neighbour, or two rows down and one across), perhaps with a branch, a closed figure or a faint lone star;
     no two lines cross. The brightest star of a sign is a four-pointed spark, the others dots of two sizes */
  star(r){
    const N=[];for(let row=0;row<4;row++)for(let col=0;col<3;col++)N.push([1+col*4+(r()-.5)*1.4,1+row*4+(r()-.5)*1.2]);
    const cr=i=>[i%3,Math.floor(i/3)],adj=(a,b)=>{const dc=Math.abs(cr(a)[0]-cr(b)[0]),dr=Math.abs(cr(a)[1]-cr(b)[1]);return a!==b&&(dc<=1&&dr<=1||dc===1&&dr===2);};
    const side=(p,q,t)=>Math.sign((N[q][0]-N[p][0])*(N[t][1]-N[p][1])-(N[q][1]-N[p][1])*(N[t][0]-N[p][0]));
    const cross=(a,b,c,d)=>a!==c&&a!==d&&b!==c&&b!==d&&side(a,b,c)!==side(a,b,d)&&side(c,d,a)!==side(c,d,b);
    const near=(j,a,b)=>{const [px,py]=N[j],[ax,ay]=N[a],[bx,by]=N[b],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(ax+dx*t-px,ay+dy*t-py);};
    const ok=(E,a,b,used)=>!E.some(([p,q])=>cross(p,q,a,b))&&[...used].every(j=>j===a||j===b||near(j,a,b)>1.6);
    let path=[],E=[];
    for(let tries=0;tries<40;tries++){
      const len=3+Math.floor(r()*3);path=[Math.floor(r()*12)];E=[];
      while(path.length<len){const last=path[path.length-1],c=[...Array(12).keys()].filter(j=>!path.includes(j)&&adj(last,j)&&ok(E,last,j,path));if(!c.length)break;const j=c[Math.floor(r()*c.length)];E.push([last,j]);path.push(j);}
      const rows=path.map(i=>cr(i)[1]);if(path.length>=3&&Math.max(...rows)-Math.min(...rows)>=2)break;
    }
    const used=new Set(path),t=r();
    if(t<.3&&path.length>=3){const m=path[1+Math.floor(r()*(path.length-2))],c=[...Array(12).keys()].filter(j=>!used.has(j)&&adj(m,j)&&ok(E,m,j,used)&&E.every(([p,q])=>near(j,p,q)>1.6));if(c.length){const j=c[Math.floor(r()*c.length)];E.push([m,j]);used.add(j);}}
    else if(t<.45&&path.length>=4){const a=path[path.length-1],b=path[0];if(adj(a,b)&&ok(E,a,b,used))E.push([a,b]);}
    const st=[...used],bc=st.filter(i=>N[i][1]>=3&&N[i][1]<=11),bi=(bc.length?bc:st)[Math.floor(r()*(bc.length||st.length))],rad={},F=[],D=[];
    for(const i of st){const [x,y]=N[i];
      if(i===bi){const R=2.05,s=.46;F.push([[x,y-R],[x+s,y-s],[x+R,y],[x+s,y+s],[x,y+R],[x-s,y+s],[x-R,y],[x-s,y-s]].map(q=>scrP(q[0],q[1])));rad[i]=.9;}
      else{const m=r()<.5?.95:.62;D.push([scrP(x,y),m]);rad[i]=m*1.05;}}
    const lo=Math.min(...st.map(i=>N[i][0]))-1,hi=Math.max(...st.map(i=>N[i][0]))+1;
    if(r()<.25){const c=[...Array(12).keys()].filter(j=>!used.has(j)&&N[j][0]>=lo&&N[j][0]<=hi&&st.every(u=>Math.hypot(N[u][0]-N[j][0],N[u][1]-N[j][1])>3.2)&&E.every(([p,q])=>near(j,p,q)>2));if(c.length){const j=c[Math.floor(r()*c.length)];D.push([scrP(N[j][0],N[j][1]),.42]);}}
    const S=E.map(([a,b])=>{const A=N[a],B=N[b],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),ga=rad[a]+.45,gb=rad[b]+.45,k=Math.min(1,(l-1)/(ga+gb));
      return {p:[scrP(A[0]+dx/l*ga*k,A[1]+dy/l*ga*k),scrP(B[0]-dx/l*gb*k,B[1]-dy/l*gb*k)],pf:4};});
    return {S,F,D,br:1,nk:.16};
  },
  /* black letter: narrow upright strokes from a broad nib held at forty degrees, broken into diamonds at the head and
     the foot. One to three stems side by side: a plain stem, one rising above the line or falling below it, a broken
     bowl or a pair meeting at the foot, joined at the head or the foot. Every sign has a mark of its own (a bar, a
     hairline tongue or slash, a diamond beside the stem or below the line, a flicked tail), a sign of one stem two of
     them; a diamond above or a flag comes only as a second (alone they would read as a Latin i or r) */
  blk(r){
    const pk=a=>a[Math.floor(r()*a.length)],T=3.2,B=11.6,M=(T+B)/2,P=(...q)=>({p:q.map(v=>scrP(v[0],v[1]))}),S=[],parts=[];
    let stems=0;const want=pk([1,2,2,2,3,3]);
    while(stems<want){const room=want-stems,k=pk(room>=2&&!parts.some(q=>q.k==='o'||q.k==='v')?['m','m','a','d','o','v']:['m','m','m','a','d']);
      if(k==='a'&&parts.some(q=>q.k==='a')||k==='d'&&parts.some(q=>q.k==='d'))continue;
      const x=1+stems*3.8,two=k==='o'||k==='v';parts.push({k,x,x2:two?x+3.8:x});stems+=two?2:1;}
    for(const q of parts){const {k,x,x2}=q,xm=(x+x2)/2;
      if(k==='m')S.push(P([x-1,T],[x,T+1],[x,B-1],[x+1,B]));
      else if(k==='a')S.push(P([x-1,.3],[x,1.3],[x,B-1],[x+1,B]));
      else if(k==='d')S.push(P([x-1,T],[x,T+1],[x,13.9]));
      else if(k==='o')S.push({p:[[xm,T],[x2,T+1.4],[x2,B-1.4],[xm,B],[x,B-1.4],[x,T+1.4]].map(v=>scrP(v[0],v[1])),z:1});
      else S.push(P([x-1,T],[x,T+1],[x,B-2.6],[xm,B]),P([x2-1,T],[x2,T+1],[x2,B-2.6],[xm,B]));}
    for(let i=0;i+1<parts.length;i++){const a=parts[i],b=parts[i+1],arch=b.k!=='o'&&b.k!=='a',cup=a.k==='m'||a.k==='a',j=pk([arch&&'arch',cup&&'cup',''].filter(v=>v!==false));
      if(j==='arch')S.push(P([a.x2+.15,T+2.2],[b.x-1,T]));else if(j==='cup')S.push(P([a.x2+1,B],[b.x,B-2.2]));}
    const first=parts[0],last=parts[parts.length-1],xs=parts.flatMap(q=>q.k==='o'||q.k==='v'?[q.x,q.x2]:[q.x]),hasA=x=>parts.some(q=>q.k==='a'&&q.x===x),hasD=x=>parts.some(q=>q.k==='d'&&q.x===x);
    const strong=['bar','tongue','spur','cross','tail','down'].filter(m=>m==='down'?xs.some(x=>!hasD(x)):m==='tail'?last.k==='m'||last.k==='a':true),
      weak=['up','flag'].filter(m=>m==='up'?xs.some(x=>!hasA(x)):last.k==='m'||last.k==='a'),marks=new Set([pk(strong)]);
    if(xs.length===1||r()<.4){const all=[...strong,...weak,...weak];for(let t=0;marks.size<2&&t<12;t++)marks.add(pk(all));}
    for(const m of marks){
      if(m==='up'){const x=pk(xs.filter(x=>!hasA(x)));S.push(P([x-.55,.6],[x+.55,1.75]));}
      else if(m==='down'){const x=pk(xs.filter(x=>!hasD(x)));S.push(P([x-.55,12.6],[x+.55,13.75]));}
      else if(m==='bar'){const x=pk(xs),y=hasA(x)||hasD(x)?T+.5:M;S.push(P([x-1.9,y],[x+1.9,y]));}
      else if(m==='tongue'){const a=xs[0],b=xs[xs.length-1];S.push(b-a>2?P([a+.3,M+1.3],[b-.3,M-1.3]):P([a+.3,M+1],[a+2.6,M-1.2]));}
      else if(m==='spur'){const x=xs[0];S.push(P([x-2.4,M-.7],[x-1.3,M+.4]));}
      else if(m==='cross'){const x=pk(xs);S.push(P([x-1.7,M+1.5],[x+1.7,M-1.5]));}
      else if(m==='flag'){const x=last.x;S.push(P([x+.2,T+1.7],[x+1.3,T],[x+2.6,T+1.1]));}
      else{const x=last.x;S.push(P([x+1,B],[x-.7,13.8]));}}
    return {S,br:1,nib:.7,nk:.72};
  },
  /* stencil: heavy, even strokes with flat ends on a frame of three columns (1.5, 5, 8.5) and three heights. A main
     shape (a stem, two stems, a ring, an open round, a chevron or a slash), one or two more strokes (a bar, a half
     bowl, a leg, a short stem, a bar through a round) and nearly always a square block of its own. Then the stencil:
     each stroke stops short wherever it meets one laid before it, and a ring is broken at its top and its foot, so no
     two strokes touch, no shape closes and nothing would fall out of the stencil */
  stn(r){
    const pk=a=>a[Math.floor(r()*a.length)],X=[1.5,5,8.5],T=1,M=7,B=13,G=SCR_STN_GAP,parts=[],add=(p,k)=>parts.push({p,k});
    const arc=(a0,a1)=>{const o=[],n=Math.max(4,Math.ceil(Math.abs(a1-a0)/8));for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180;o.push([5+Math.cos(a)*3.7,7+Math.sin(a)*6.2]);}return o;};
    const main=pk(['stem','stem','stem','two','ring','open','open','chev','slash']);let xs=[],rnd=false;
    if(main==='stem'){const x=pk(X);xs=[x];add([[x,0],[x,14]]);}
    else if(main==='two'){xs=[1.5,8.5];add([[1.5,0],[1.5,14]]);add([[8.5,0],[8.5,14]]);}
    else if(main==='ring'){rnd=true;add(arc(104,256));add(arc(-76,76));}
    else if(main==='open'){rnd=true;const a={r:0,l:180,t:270,b:90}[pk(['r','l','t','b'])];add(arc(a+55,a+305));}
    else if(main==='chev'){const o=pk(['v','a','l','g']);add(o==='v'?[[1,0],[5,14],[9,0]]:o==='a'?[[1,14],[5,0],[9,14]]:o==='l'?[[8.5,0],[1.5,7],[8.5,14]]:[[1.5,0],[8.5,7],[1.5,14]],'chev');}
    else add(r()<.5?[[1.5,14],[8.5,0]]:[[1.5,0],[8.5,14]]);
    const more=1+(r()<.45?1:0),used=new Set();
    for(let k=0;k<more;k++){
      let o=pk(xs.length?['bar','bar','bowl','leg','short']:rnd?['thru','thru','bar','short']:['bar','short','leg']);if(used.has(o)&&o!=='bar')o='bar';used.add(o);
      const x=xs.length?pk(xs):pk(X),s=x===8.5?-1:x===1.5?1:pk([-1,1]),cl=(q,a,b)=>[Math.max(a,Math.min(b,q[0])),q[1]];
      if(o==='bar'){const y=pk([T,M,B]);add(xs.length===1?[[x,y],[x+s*7,y]].map(q=>cl(q,1.5,8.5)):[[1.5,y],[8.5,y]]);}
      else if(o==='bowl'){const up=r()<.5,y0=up?0:7,y1=up?7:14,ex=x+s*5.2;add([[x,y0+.9],[ex-s*1.2,y0+.9],[ex,y0+2.6],[ex,y1-2.6],[ex-s*1.2,y1-.9],[x,y1-.9]],'bowl');}
      else if(o==='leg')add([[x,M],[x+s*7,pk([0,14])]].map(q=>cl(q,1,9)));
      else if(o==='short'){const xx=xs.length===2?5:xs.length===1?(x===5?pk([1.5,8.5]):x===1.5?8.5:1.5):pk(X);add(pk([[[xx,0],[xx,7]],[[xx,7],[xx,14]]]));}
      else add(r()<.5?[[0,7],[10,7]]:[[5,0],[5,14]]);
    }
    /* the stencil: each stroke, sampled every quarter unit, loses what comes nearer than the bridge to one before it */
    const runs=[];
    for(const q of parts){
      let mine=[scrDense(q.k==='bowl'?scrSample(q.p,6):q.p,.25)];
      for(const o of runs)mine=mine.flatMap(P=>{const out=[];let cur=[];for(const v of P){if(scrNear(v,o,G)){if(cur.length)out.push(cur);cur=[];}else cur.push(v);}if(cur.length)out.push(cur);return out;});
      for(const P of mine)if(scrLen(P)>=1.1)runs.push(Object.assign(scrRun(P),{sharp:q.k==='chev'}));
    }
    /* a chevron keeps every point, so its corner stays sharp (the brush draws a curve through the points it is given) */
    const S=runs.map(o=>({p:(o.sharp?o.P:o.Q).map(v=>scrP(v[0],v[1])),pf:4})),F=[];
    /* a block of its own (without it a stem and bars would read as a Latin E, F, H or L) on a point of the frame
       within the sign's width, or above or below its middle, that no stroke comes near. Never beside the sign: there
       it would read as a full stop, an apostrophe or the Roman dot between words */
    if(r()<.92){
      let x0=1e9,x1=-1e9;for(const o of runs){x0=Math.min(x0,o.box[0]);x1=Math.max(x1,o.box[1]);}
      const spots=[];for(const x of X)if(x>=x0-.01&&x<=x1+.01)for(const y of [T,M,B])spots.push([x,y]);spots.push([(x0+x1)/2,-1.2],[(x0+x1)/2,15.2]);
      const free=spots.filter(c=>runs.every(o=>!scrNear(c,o,G+.5)));
      if(free.length){const [cx,cy]=pk(free);F.push([[cx-1,cy-1],[cx+1,cy-1],[cx+1,cy+1],[cx-1,cy+1]].map(v=>scrP(v[0],v[1])));}
    }
    return {S,F,br:1,nk:.8};
  },
  /* sprigs: a stalk drawn with the pen from the foot of the line to the top (straight, bowed, an S, leaning, nodding
     over at the tip, curled at the top like a young fern, or forked). Along it one to three leaves, brush strokes
     swelling in the middle, alone or in pairs and lower ones longer; at the tip a bud, a leaf, three berries or
     nothing; now and then a tendril or two thorns low on the stalk */
  spr(r){
    const pk=a=>a[Math.floor(r()*a.length)],J=(v,a)=>v+(r()-.5)*a,s=pk([-1,1]),S=[],D=[];
    const kind=pk(['straight','bow','bow','s','lean','nod','curl','fork','fork']);let stem,top=1,branch=null;
    if(kind==='straight')stem=[[5,14],[J(5,.6),9.5],[J(5,.6),5],[J(5,.8),.8]];
    else if(kind==='bow')stem=[[5-s*1.2,14],[5+s*.6,9.5],[5+s*1.4,5],[5+s*.4,.8]];
    else if(kind==='s')stem=[[5,14],[5+s*1.6,10.5],[5-s*1.4,5.5],[5+s*.3,.8]];
    else if(kind==='lean')stem=[[5-s*2.4,14],[5-s*1.1,9.5],[5+s*.8,5],[5+s*2.8,.9]];
    else if(kind==='nod'){stem=[[5-s*1.8,14],[5-s*1.8,8],[5-s*1.2,3],[5+s*.6,.9],[5+s*2.6,1.8],[5+s*3.3,4.4]];top=0;}
    else if(kind==='curl'){stem=[[5-s*.8,14],[5-s*.8,8],[5-s*.4,3.4],[5+s*1.2,1],[5+s*3.2,1.4],[5+s*3.6,3.6],[5+s*2.2,4.6],[5+s*1.4,3.2]];top=-1;}
    else{stem=[[5-s*.6,14],[5-s*.6,9],[J(5-s*.8,.5),5],[5-s*1.2,.8]];branch={f:pk([.38,.48]),to:[5+s*3.4,2.4]};}
    const SP=scrSample(stem,10);S.push({p:stem.map(v=>scrP(v[0],v[1])),sm:1});
    /* the branch of a fork leaves the stalk and bends up */
    let BP=null;if(branch){const a=scrAlong(SP,branch.f).p,p=[a,[(a[0]+branch.to[0])/2+s*.6,(a[1]+branch.to[1])/2+.6],branch.to];BP=scrSample(p,10);S.push({p:p.map(v=>scrP(v[0],v[1])),sm:1});}
    /* a leaf from P, turned ang degrees from the way d toward the side, bowed a little upward */
    const leaf=(P,d,side,len,ang)=>{
      const a=Math.atan2(d[1],d[0])+side*ang*Math.PI/180,u=[Math.cos(a),Math.sin(a)],n=[-u[1]*side,u[0]*side];
      const b=[P[0]+u[0]*.3,P[1]+u[1]*.3],e=[P[0]+u[0]*len,P[1]+u[1]*len];
      S.push({p:[b,[(b[0]+e[0])/2-n[0]*.5,(b[1]+e[1])/2-n[1]*.5],e].map(v=>scrP(v[0],v[1])),sm:1,br:1,wm:1.2});
    };
    /* where leaves grow: one to three of four places, shuffled by the seed (never by sort with a random order, which
       draws a different number of times in each browser, and so would give the same nation other letters there) */
    const cands=[.26,.42,.58,.74].filter(f=>f<=(top===1?.78:.45)),n=Math.min(cands.length,1+Math.floor(r()*(top===1?3:2)));
    for(let i=cands.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cands[i],cands[j]]=[cands[j],cands[i]];}
    const at=cands.slice(0,n).sort((a,b)=>a-b);let sd=pk([-1,1]);const pair=r()<.2;
    for(const f of at){const {p,d}=scrAlong(SP,f),len=J(5.2-f*2.2,.5);if(pair){leaf(p,d,-1,len,55);leaf(p,d,1,len,55);}else{leaf(p,d,sd,len,J(58,10));sd=-sd;}}
    if(BP&&r()<.6){const {p,d}=scrAlong(BP,.55);leaf(p,d,s,3.4,50);}
    /* the tip */
    const tip=P=>({p:P[P.length-1],d:scrAlong(P,.98).d});
    if(top===1){const t=pk(['bud','bud','leaf','berries','bare']),{p,d}=tip(SP);
      if(t==='bud'||t==='bare'&&at.length<2)D.push([scrP(p[0],p[1]),1.05]);
      else if(t==='leaf')S.push({p:[p,[p[0]+d[0]*1.6+.4*s,p[1]+d[1]*1.6],[p[0]+d[0]*2.8,p[1]+d[1]*2.8]].map(v=>scrP(v[0],Math.max(-2.2,v[1]))),sm:1,br:1,wm:1.4});
      else if(t==='berries')for(const [dx,dy] of [[-.85,-.35],[.85,-.35],[0,-1.25]])D.push([scrP(p[0]+dx,p[1]+dy),.6]);}
    else if(top===0){const {p}=tip(SP);D.push([scrP(p[0],p[1]+.6),1.15]);}
    if(BP&&r()<.5){const {p}=tip(BP);D.push([scrP(p[0],p[1]),.85]);}
    /* now and then a tendril or two thorns, low on the stalk where no leaf grows */
    const x=r();
    if(x<.22){const {p,d}=scrAlong(SP,.16),o=[d[1]*s,-d[0]*s],c=[p[0]+o[0]*2,p[1]+o[1]*2+.4];
      S.push({p:[p,[c[0],c[1]-.8],[c[0]+o[0]*1.1,c[1]+.4],[c[0],c[1]+1.1],[c[0]-o[0]*.5,c[1]+.2]].map(v=>scrP(v[0],v[1])),sm:1});}
    else if(x<.36)for(const f of [.16,.24]){const {p,d}=scrAlong(SP,f),q=f<.2?1:-1,o=[-d[1]*q,d[0]*q];S.push({p:[p,[p[0]+o[0]*1.5-d[0]*.9,p[1]+o[1]*1.5-d[1]*.9]].map(v=>scrP(v[0],v[1]))});}
    return {S,D};
  },
  /* knotted cords: one to three cords hanging from the rope (scrJoin draws it over the word), each with one to three
     knots at four heights: a single knot, a long one, a loop; now and then a side cord with a knot at its end */
  cord(r){
    const S=[],D=[],n=[1,2,2,3][Math.floor(r()*4)],side=r()<.28?Math.floor(r()*n):-1;
    for(let i=0;i<n;i++){
      const x=1+i*4.3,L=[8.6,11.2,13.6][Math.floor(r()*3)],b=(r()-.5)*1.3,p=[[x,.6],[x+b,L*.5],[x+b*.2,L]];S.push({p:p.map(q=>scrP(q[0],q[1])),sm:1});
      const C=scrSample(p,10),at=y=>scrAlong(C,(y-.6)/(L-.6)).p,slot=[3.4,6,8.6,11.2].filter(y=>y<L-.4),m=Math.min(slot.length,1+Math.floor(r()*3));
      for(let j=slot.length-1;j>0;j--){const q=Math.floor(r()*(j+1));[slot[j],slot[q]]=[slot[q],slot[j]];}
      for(const y of slot.slice(0,m)){const [a,c]=at(y),t=r();
        if(t<.5)D.push([scrP(a,c),1.12]);else if(t<.76)D.push([scrP(a,c-.95),.82],[scrP(a,c),.82],[scrP(a,c+.95),.82]);
        else S.push({p:[0,1,2,3,4,5].map(q=>scrP(a+Math.cos(q*Math.PI/3)*1.25,c+Math.sin(q*Math.PI/3)*1.25)),sm:1,z:1});}
      if(i===side){const [a,c]=at(4.7);S.push({p:[scrP(a,c),scrP(a+1.5,c+1.1),scrP(a+1.8,c+3.4)],sm:1});D.push([scrP(a+1.8,c+3.6),.85]);}
    }
    return {S,D,hl:1};
  },
  /* seal cut: two to four lines, level or upright, between the points of a grid of 3 × 4, cut out of a solid block. C
     holds the cells that are cut (a lattice of 7 × 9: a wall, a point, a wall…), F what is left of the block (scrCut) */
  seal(r){
    const C=new Set(),n=2+Math.floor(r()*2.7),cut=(a,b)=>C.add(a+','+b),row=(y,a,b)=>{for(let x=2*a+1;x<=2*b+1;x++)cut(x,2*y+1);},col=(x,a,b)=>{for(let y=2*a+1;y<=2*b+1;y++)cut(2*x+1,y);};
    const used=new Set();
    for(let t=0;used.size<n&&t<20;t++){
      const v=r()<.5,i=Math.floor(r()*(v?3:4)),k=(v?'v':'h')+i;if(used.has(k))continue;used.add(k);
      if(v){const a=Math.floor(r()*2),b=a+2+Math.floor(r()*(2-a));col(i,a,b);}else{const w=r()<.6?2:1,a=Math.floor(r()*(3-w));row(i,a,a+w);}
    }
    if(r()<.45){const x=Math.floor(r()*3),y=Math.floor(r()*4);cut(2*x+1,2*y+1);}
    const c=[...C].sort();return {S:[],C:c,F:scrCut(c,2)};
  },
  /* pictograms: one of the pictures below (SCR_PIC) */
  pict(r){return scrPic(Math.floor(r()*SCR_PIC.length));}
};
/* a seal's block with its cells cut out, as few level bars; the heavier the pen, the thicker the walls */
function scrCut(C,w){
  const a=[0,1,1.3,1.62][w]||1.3,c=(10-4*a)/3,e=(14-5*a)/4,X=[0],Y=[0],cut=new Set(C),out=[];let open=[];
  for(let i=0;i<7;i++)X.push(X[i]+(i%2?c:a));for(let i=0;i<9;i++)Y.push(Y[i]+(i%2?e:a));
  for(let y=0;y<=9;y++){const runs=[];if(y<9)for(let x=0;x<7;x++)if(!cut.has(x+','+y)){let b=x;while(b<6&&!cut.has((b+1)+','+y))b++;runs.push([x,b]);x=b;}
    const keep=[];for(const o of open){const j=runs.findIndex(q=>q[0]===o[0]&&q[1]===o[1]);if(j>=0){runs.splice(j,1);keep.push(o);}
      else out.push([[X[o[0]],Y[o[2]]],[X[o[1]+1],Y[o[2]]],[X[o[1]+1],Y[y]+(y<9?.05:0)],[X[o[0]],Y[y]+(y<9?.05:0)]].map(q=>scrP(q[0],q[1])));}
    open=keep.concat(runs.map(q=>[q[0],q[1],y]));}
  return out;
}
/* the pictures, in half units (scrH: one character across, 0–k, one down, 0–s): l a line, c a curve, z and o the same
   closed, p a filled shape, q a filled round shape, d a dot (its size 1–6, its place) */
const SCR_PIC='qeedhai7h6e7baadb la3a7 lalap l0e3e lheke l3759 lh7f9 l3l5j lhlfj|qe3652e6nep9k8e98|o1e68c9fecj6k pfek7kl d25d|c0753a7fbk7 c0f5baffjkf c0n5janfrkn|z0p84dffckp p845c7b9dbb|p0da3kd z3dhdhp3p p8p8icicp|qh9feag5e3954a2f4 laeaq l5qfq|pa1ga4a pa7jl1l lalar|o0e59a7f9kefjal5j d6ae|of6eaab6a5662a1e2 labaq lakfk laqgq|pa2dakbeggpak4p6g0b7a|p0ikigp4p laia2 pb3ifbf p969f3f|p0l075da4fdk7kl l0pkp|oa2h9gham4h39 la7ar ladda lah7e|qa2eahieoaq6o3i6a|qb1g9ihfoaq5o2h5a8d|p23i3gbbg9g4b lagap l4pgp|l626r p74g1k8gf7c|pa2f6ggkl0l4g56 d3ap|lara6 pa1g949 lam5r lamfr|okehlao3l0e37a4h7 la4ao l0eke l37hl lh73l|q0d36a3h6kdae p7edefq5q|cf48348bcghbn2o d3h5|zap0d35a3h5kd lapa3 lap47 lapg7|p72d2c6fccneq6q8n5c86 c8425296c cc4i5i9ec|l414r lg1gr l47g7 l4ege l4lgl|za3kp0p pacep6p la3a0|p2262658582c2c5e5e2i2i9fcgq4q5c29|qi1944c5kchha l9d1r|qa8e4j6jdap1d1664|z54f4kbap0b l0bkb lap6b lapeb|z33h33php pagfp5p p68e8ae|q3h0d4994e6gakdhh l5k3p lak8p lfkdp|qa9f7jchlcqap8q3l1c57 la9a4 pb5h1g6|p1b55f5jb la5a1 q3dhdgkar4k|z1378d8j3jhdo7o1h d26e d2ee l8jcj|ohefkam5k3e58a6f8 d5a3 d318 d3j8 d32m d3im za9eeaj6e|qhhflam5l3h5dacfd c4d0833 cgdk8h3 l3366 lh3e6 l4k0o lgkko l7l5q ldlfq|od4c6a7867482a1c2 la7aq l5bfb c1g4naqgnjg|pa0c4ci8i84 l3jhj lajaq d3ar|z13j3jeaq1e p13a3ad1d padjdjeaq|p55f5gi4i l0kkk|p52d2dfkjkn5n l5qkq|z58f8hl3l l2pip c58a1f8 qaadgaj7g|oj6g8a9481644a3g4 l161m lj6jm c1m5paqfpjm l1a6nabenja|c0955acf5k9 c4k7hamdhgk|q4986cck9gi9k4f p09575b l9k9r ldjdr|p5dgdgldq8q5l l6d65 l9d92 lcdc3 lfdf6 l6k1e|p23f3j7fb2b l9b9r|p09k9kniniigfefcicn8n8i6f4f2i2n0n l05k5 l4549 la5a9 lg5g9|l313r p42j2e8je4e|z05a8k5kmap0m la8ap l3b7c ldchb l3g7h ldhhg|p6cecep6p qa1d6aa76 l1qjq|d5a3 d5g7 d5ee d56e d547 lacar paphjgp|lara2 la954 la9f4 laf49 lafg9 lal4f lalgf|p04k4kb0b l1b1o l6b6o labao lebeo ljbjo|caeddch7h5ba6h9iibo2l|pa1cckecgar8g0e8c|la2aq l4qgq l36h6 l363f lh6hf p0f6f3k pefkfhk|pa1h5kd0d35 cadandqgm|p79d9fr5r p72d2d777 l0143 l0846 lg3k1 lg6k8|p7dddgr4r l22ii li22i|p81c1cq8q l8h2h29 lceiei5|ojchhcj7h5c77c5h7 c183l9oko l1803 l1844 ccce9999f|q9d23094e1m8j qbdi3k9gejmcj la9an la973 la9d3|l12j2 l36h6 l565m la6am lf6fm l1qjq|la6ar c373c6gaheghch7 pa0d777 p326808 ph2k8e8'.split('|');
const SCR_PICM=new Map();
function scrPic(i){
  let g=SCR_PICM.get(i);if(!g){const S=[],F=[],D=[];
    for(const t of SCR_PIC[i].split(' ')){const k=t[0],P=[];if(k==='d'){D.push([[scrH(t[2]),scrH(t[3])],+t[1]*.42]);continue;}
      for(let j=1;j+1<t.length;j+=2)P.push([scrH(t[j]),scrH(t[j+1])]);
      if(k==='p')F.push(P);else if(k==='q')F.push(scrSampleZ(P,5,1).slice(0,-1).map(q=>scrP(q[0],q[1])));else S.push(Object.assign({p:P,sm:k==='c'||k==='o'?1:0},k==='z'||k==='o'?{z:1}:{}));}
    g={S,F,D};SCR_PICM.set(i,g);}
  return {S:g.S,F:g.F,D:g.D};
}
/* a polyline of right angles with each corner turned on a quarter circle of radius rad */
function scrRound(P,rad){
  const out=[scrP(P[0][0],P[0][1])];
  for(let i=1;i<P.length-1;i++){
    const a=P[i-1],b=P[i],c=P[i+1],d1=[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])],d2=[Math.sign(c[0]-b[0]),Math.sign(c[1]-b[1])];
    if(d1[0]===d2[0]&&d1[1]===d2[1]){out.push(scrP(b[0],b[1]));continue;}
    const sx=b[0]-d1[0]*rad,sy=b[1]-d1[1]*rad,cx=sx+d2[0]*rad,cy=sy+d2[1]*rad,a0=Math.atan2(sy-cy,sx-cx);let da=Math.atan2(b[1]+d2[1]*rad-cy,b[0]+d2[0]*rad-cx)-a0;
    if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;for(let k=0;k<=4;k++){const an=a0+da*k/4;out.push(scrP(cx+Math.cos(an)*rad,cy+Math.sin(an)*rad));}
  }
  if(P.length>1)out.push(scrP(P[P.length-1][0],P[P.length-1][1]));return out;
}
/* a glyph stretched to the full height of the line (brush and knotwork wander; letters should not be tiny) */
function scrFit(g){
  let y0=1e9,y1=-1e9;for(const s of g.S)for(const q of s.p){y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
  if(!(y1-y0>.5)||y1-y0>=11)return g;const k=12/(y1-y0),Y=y=>Math.round((1+(y-y0)*k)*100)/100;
  for(const s of g.S)s.p=s.p.map(q=>[q[0],Y(q[1])]);if(g.D)g.D=g.D.map(([c,r])=>[[c[0],Math.min(13.5,Math.max(.5,Y(c[1])))],r]);return g;
}
/* punctuation, the same in every family */
const SCR_PUNCT={'.':{D:[[[1,13],1.1]],w:2.2},',':{S:[{p:[[1.6,12],[.6,15]]}],w:2.2},'-':{S:[{p:[[0,7],[5,7]]}],w:5},'!':{S:[{p:[[1,0],[1,9.5]]}],D:[[[1,13],1.1]],w:2.2},'?':{S:[{p:[[0,3],[2,0],[4,3],[2,6],[2,9.5]],sm:1}],D:[[[2,13],1.1]],w:4},':':{D:[[[1,4.5],1.1],[[1,12],1.1]],w:2.2},';':{D:[[[1.6,4.5],1.1]],S:[{p:[[1.6,11],[.6,14.5]]}],w:2.2},'\'':{S:[{p:[[1,0],[1,4]]}],w:2},'"':{S:[{p:[[.6,0],[.6,4]]},{p:[[2.6,0],[2.6,4]]}],w:3.2},'(':{S:[{p:[[3,0],[.6,7],[3,14]],sm:1}],w:3.6},')':{S:[{p:[[0,0],[2.4,7],[0,14]],sm:1}],w:3.6}};
/* the glyph's own outline, for telling two letters apart */
const scrGSig=g=>JSON.stringify([g.S||[],g.F||[],g.D||[],g.T||[]]);
const SCR_MEMO=new Map();
/* the drawn shape of a glyph as points about half a unit apart, for telling two letters apart by eye and for the link
   between two letters */
const SCR_PTS=new WeakMap();
function scrPts(g){
  let v=SCR_PTS.get(g);if(v)return v;v=[];
  for(const t of g.S||[])if(t.p.length>1)v.push(...scrDense(t.z?scrSampleZ(t.p,6,t.sm):t.sm||g.br&&!g.nib?scrSample(t.p,6):t.p,.6));
  for(const q of g.F||[])v.push(...scrDense(q.concat([q[0]]),.6));
  for(const [c,r] of g.D||[])v.push(c,[c[0]-r,c[1]],[c[0]+r,c[1]],[c[0],c[1]-r],[c[0],c[1]+r]);for(const [c] of g.T||[])v.push(c);
  if(!v.length)v.push([g.x0||0,7]);SCR_PTS.set(g,v);return v;
}
/* two letters look alike when every point of each lies this close to the other, each set on its own middle; a letter drawn
   again is to be further than SCR_APART from every other. First by a coarse picture of each, a row of bits a step high
   (m), against the other's a step wider all round (w): almost every pair is told apart there, and only the rest are
   measured point by point */
const SCR_ALIKE=.8,SCR_APART=1.3,SCR_BITS=new WeakMap();
function scrBits(g){
  let v=SCR_BITS.get(g);if(v)return v;const c=(g.x0||0)+g.w/2,m=new Int32Array(24),w=new Int32Array(24),P=(g.C?g.C.map(k=>k.split(',').map((q,i)=>q*1.5+(i?.7:.5))):scrPts(g)).map(p=>[p[0]-c,p[1]]);
  for(const p of P)m[Math.max(1,Math.min(22,Math.floor(p[1]/SCR_APART)+4))]|=1<<Math.max(1,Math.min(29,Math.floor(p[0]/SCR_APART)+15));
  for(let i=1;i<23;i++){const b=m[i-1]|m[i]|m[i+1];w[i]=b|b<<1|b>>1;}
  v={P,m,w};SCR_BITS.set(g,v);return v;
}
function scrAlike(a,b,far){
  if(a===b)return true;const A=scrBits(a),B=scrBits(b);for(let i=1;i<23;i++)if(A.m[i]&~B.w[i]||B.m[i]&~A.w[i])return false;
  const T=(far||SCR_ALIKE)**2,near=(P,Q)=>P.every(p=>Q.some(q=>{const x=p[0]-q[0],y=p[1]-q[1];return x*x+y*y<=T;}));return near(A.P,B.P)&&near(B.P,A.P);
}
const scrSet1=g=>{scrBox(g);if(g.jn){g.x0=0;g.w=10;}return g;};
/* one letter drawn again: the k-th drawing of this letter in this alphabet, unlike the others (G) */
function scrAgain(s,f,i,k,G){
  const r=rng(hash('scr-r:'+s+':'+f+':'+i+':'+k)),gen=SCR_GEN[f]||SCR_GEN.ang;let g=null;
  for(let t=0;t<60;t++){g=scrSet1(gen(r));if(!G.some((o,j)=>o&&j!==i&&scrAlike(g,o,t<45?SCR_APART:0)))break;}
  return g;
}
const SCR_RR=new Map();
function scrDraw(s,f,i,k){
  const G=scrGlyphs(s,f);if(!k)return G[i];const key=s+':'+f+':'+i+':'+k;let g=SCR_RR.get(key);
  if(!g){g=scrAgain(s,f,i,k,G);SCR_RR.set(key,g);if(SCR_RR.size>200)SCR_RR.delete(SCR_RR.keys().next().value);}
  return g;
}
function scrGlyphs(s,f){
  const key=s+':'+f;let v=SCR_MEMO.get(key);if(v)return v;
  const r=rng(hash('scr-g:'+key)),gen=SCR_GEN[f]||SCR_GEN.ang,seen=new Set();v=[];
  for(let i=0;i<SCR_ABC.length;i++){
    let g=null;for(let t=0;t<40;t++){g=gen(r);const k=scrGSig(g);if(!seen.has(k)){seen.add(k);break;}}
    v.push(scrSet1(g));
  }
  /* a letter that came out like one before it (until 31 December 2026 some alphabets had such pairs) is drawn again, from
     numbers of its own, so every other letter of the alphabet stays as it was */
  for(let i=1;i<v.length;i++)if(v.some((o,j)=>j<i&&scrAlike(o,v[i])))v[i]=scrAgain(s,f,i,0,v);
  SCR_MEMO.set(key,v);if(SCR_MEMO.size>40)SCR_MEMO.delete(SCR_MEMO.keys().next().value);
  return v;
}
/* where a glyph starts and how wide it is (x0, w); a sign at least 3 wide (exactly 3 when widened: m+1.5 less m-1.5
   can come out a hair under 3 in floating point) */
function scrBox(g){
  let x0=1e9,x1=-1e9;const xs=[...(g.S||[]).flatMap(q=>q.p),...(g.F||[]).flat(),...(g.D||[]).map(d=>d[0]),...(g.T||[]).flatMap(t=>[[t[0][0]-.9,0],[t[0][0]+.9,0]])];for(const q of xs){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);}
  if(!(x1>=x0)){x0=0;x1=4;}if(x1-x0<3){const m=(x0+x1)/2;x0=m-1.5;x1=m+1.5;}
  g.x0=x0;g.w=Math.max(3,x1-x0);return g;
}
/* a point of the drawing grid: 5 across (every 2.5), 8 down (every 2) */
const scrNode=i=>[(i%5)*2.5,Math.floor(i/5)*2];
function scrCodeOk(v){
  if(typeof v!=='string'||!v||v.length>SCR_MAX.len)return false;let st=0,dt=0;
  for(const q of v.split(',')){
    if(/^\.[0-9a-zA-D]$/.test(q)||/^:[1-3][0-9a-k][0-9a-s]$/.test(q))dt++;
    else if(/^~?[0-9a-zA-D]{2,11}$/.test(q)||/^@[sc][0-5][1-3](?:[0-9a-k][0-9a-s]){2,21}$/.test(q))st++;
    else return false;
  }
  return st<=SCR_MAX.st&&dt<=SCR_MAX.dt&&st+dt>0;
}
/* a sign drawn by hand, as a glyph: pen strokes are drawn as the script's own, brush strokes with their own pressure
   (pf) and width (wm); the sign keeps a little room either side for a thick brush */
function scrCustom(code){
  const g={S:[],D:[],own:1};
  for(const q of String(code).split(',')){
    if(q[0]==='.'){g.D.push([scrNode(SCR_B.indexOf(q[1])),1]);continue;}
    if(q[0]===':'){g.D.push([[scrH(q[2]),scrH(q[3])],SCR_DS[q[1]]||1]);continue;}
    if(q[0]==='@'){const P=[];for(let i=4;i+1<q.length;i+=2)P.push([scrH(q[i]),scrH(q[i+1])]);const z=P.length>2&&P[0][0]===P[P.length-1][0]&&P[0][1]===P[P.length-1][1];
      g.S.push(Object.assign({p:z?P.slice(0,-1):P,sm:q[1]==='c'?1:0},z?{z:1}:{},q[2]!=='0'?{br:1,pf:SCR_PFC[q[2]],wm:SCR_WM[q[3]]||1}:{}));continue;}
    const sm=q[0]==='~',ids=[...(sm?q.slice(1):q)].map(c=>SCR_B.indexOf(c)),z=ids.length>2&&ids[0]===ids[ids.length-1],p=(z?ids.slice(0,-1):ids).map(scrNode);
    g.S.push(Object.assign({p,sm:sm?1:0},z?{z:1}:{}));
  }
  scrBox(g);if(g.S.some(t=>t.br)){g.x0-=.6;g.w+=1.2;}return g;
}
/* the sign as strokes and dots to edit, and back: the old grid's strokes come over as pen strokes, its dots as dots */
function scrEdParse(code){
  const st=[],dt=[];
  for(const q of String(code||'').split(',').filter(Boolean)){
    if(q[0]==='.'){dt.push({z:'2',p:scrNode(SCR_B.indexOf(q[1]))});continue;}
    if(q[0]===':'){dt.push({z:q[1],p:[scrH(q[2]),scrH(q[3])]});continue;}
    if(q[0]==='@'){const p=[];for(let i=4;i+1<q.length;i+=2)p.push([scrH(q[i]),scrH(q[i+1])]);st.push({c:q[1],b:q[2],w:q[3],p});continue;}
    const sm=q[0]==='~';st.push({c:sm?'c':'s',b:'0',w:'2',p:[...(sm?q.slice(1):q)].map(ch=>scrNode(SCR_B.indexOf(ch)))});
  }
  return {st,dt};
}
function scrEdCode(m){return m.st.filter(t=>t.p.length>=2).map(t=>'@'+t.c+t.b+t.w+t.p.map(q=>scrHc(q[0])+scrHc(q[1])).join('')).concat(m.dt.map(t=>':'+t.z+scrHc(t.p[0])+scrHc(t.p[1]))).join(',');}
/* the family a letter is drawn from: the one it is locked with (pn), its own (lf), else the blended family for its share
   of the letters, else the alphabet's; 'own' for a sign drawn by hand, 'num' for a numeral of its own kind (nm) */
function scrFamOf(sp,c){
  if(sp.cg&&sp.cg[c])return 'own';if(sp.pn&&sp.pn[c])return sp.pn[c].split('.')[1];if(sp.lf&&SCR_FAM[sp.lf[c]])return sp.lf[c];if(sp.nm&&SCR_NM[sp.nm]&&c>='0'&&c<='9')return 'num';
  const mx=sp.mx&&sp.mx!==sp.f&&SCR_FAM[sp.mx]?sp.mx:'';return mx&&hash('scr-mix:'+sp.s+':'+c)%100<(sp.mp||30)?mx:sp.f;
}
/* the 36 signs as this nation writes them */
const SCR_SET=new Map();
function scrSet(sp){
  const mx=sp.mx&&sp.mx!==sp.f?sp.mx:'',key=JSON.stringify([sp.s,sp.f,mx,sp.mp||30,sp.lf||{},sp.cg||{},sp.rr||{},sp.pn||{},sp.nm||'',sp.rd||0,sp.ht||100,sp.w||2]);let v=SCR_SET.get(key);if(v)return v;
  const F=[...SCR_ABC].map(c=>scrFamOf(sp,c)),rr=sp.rr||{},pn=sp.pn||{},lf=sp.lf||{};
  v=[...SCR_ABC].map((c,i)=>{const f=F[i];if(f==='own')return scrCustom(sp.cg[c]);if(f==='num')return scrNum(sp.nm,i-26);
    if(pn[c]){const q=pn[c].split('.');return scrDraw(parseInt(q[0],36),q[1],i,+q[2]);}return scrDraw(sp.s,f,i,rr[c]||0);});
  /* letters of several families in one alphabet: one that happens to look like another is drawn again, unless the nation
     chose it itself (then the Studio says so) */
  if(F.some(f=>f!==sp.f))for(let i=0;i<v.length;i++){const c=SCR_ABC[i];if(F[i]==='own'||F[i]==='num'||pn[c]||lf[c]||rr[c])continue;if(v.some((o,j)=>j!==i&&scrAlike(o,v[i])))v[i]=scrAgain(sp.s,F[i],i,-1,v);}
  v=v.map((g,i)=>scrShape(g,sp,F[i]));
  SCR_SET.set(key,v);if(SCR_SET.size>60)SCR_SET.delete(SCR_SET.keys().next().value);return v;
}
/* a glyph with every point moved: X and Y the new places, kx how much wider, k the size of its tiles and dots */
function scrMove(g,X,Y,kx,k){
  const P=q=>scrP(X(q[0]),Y(q[1]));
  return Object.assign({},g,{S:(g.S||[]).map(t=>Object.assign({},t,{p:t.p.map(P)})),F:(g.F||[]).map(q=>q.map(P)),D:(g.D||[]).map(([c,r])=>[P(c),r*k]),T:(g.T||[]).map(([c,a])=>[P(c),a]),x0:X(g.x0||0),w:g.w*kx,k:(g.k||1)*k});
}
/* the finer pen's shapes: the walls of a seal, the turns of the strokes (rd: cut straight, corners eased, every stroke
   bowed), and the letter's height against its width (ht), drawn as narrower or wider letters so a line keeps its height */
function scrShape(g,sp,f){
  let o=g;if(g.C&&(sp.w||2)!==2)o=Object.assign({},g,{F:scrCut(g.C,sp.w)});
  if(sp.rd&&!SCR_NRD.has(f)&&f!=='num')o=Object.assign({},o,{S:(o.S||[]).map(t=>scrTurn(t,sp.rd))});
  const k=100/(sp.ht||100);if(k!==1){const a=o.x0||0;o=scrMove(o,x=>a+(x-a)*k,y=>y,k,1);if(k<1)o.k=k;}
  return o;
}
function scrTurn(t,rd){
  const p=t.p,n=p.length,ln=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(rd===1)return t.sm||t.pf!=null?Object.assign({},t,{sm:0,sh:1}):t;if(t.sm)return t;
  if(rd===2){if(n<3)return t;const out=[],z=t.z?1:0;
    for(let i=0;i<n;i++){if(!z&&(i===0||i===n-1)){out.push(p[i]);continue;}const b=p[i],a=p[(i+n-1)%n],c=p[(i+1)%n],u=Math.min(.42,1.9/(ln(a,b)||1)),v=Math.min(.42,1.9/(ln(b,c)||1)),A=[b[0]+(a[0]-b[0])*u,b[1]+(a[1]-b[1])*u],B=[b[0]+(c[0]-b[0])*v,b[1]+(c[1]-b[1])*v];
      for(let j=0;j<=4;j++){const s=j/4;out.push(scrP((1-s)*(1-s)*A[0]+2*(1-s)*s*b[0]+s*s*B[0],(1-s)*(1-s)*A[1]+2*(1-s)*s*b[1]+s*s*B[1]));}}
    return Object.assign({},t,{p:out,sh:1});}
  if(n>2)return Object.assign({},t,{sm:1});const L=ln(p[0],p[1]);if(L<4)return t;const dx=(p[1][0]-p[0][0])/L,dy=(p[1][1]-p[0][1])/L,h=L*.085*((Math.round(p[0][0]*2+p[1][1]*2)&1)?-1:1);
  return Object.assign({},t,{p:[p[0],scrP((p[0][0]+p[1][0])/2-dy*h,(p[0][1]+p[1][1])/2+dx*h),p[1]],sm:1});
}
/* numerals of their own (nm): tally marks (five are four crossed through), a bar for five and a dot for one, or counting
   rods (a level rod for five over upright ones); nought is a small ring */
function scrNum(k,d){
  const S=[],D=[],v=(x,a,b)=>S.push({p:[scrP(x,a),scrP(x,b)]}),one=d%5,five=d>=5;
  if(!d)S.push({p:[0,1,2,3,4,5,6,7].map(i=>scrP(3+Math.cos(i*Math.PI/4)*2.6,(k==='bars'?9:7)+Math.sin(i*Math.PI/4)*3.4)),sm:1,z:1});
  else if(k==='tally'){let x=0;if(five){for(let i=0;i<4;i++)v(i*1.9,1,13);S.push({p:[scrP(-1.1,10.6),scrP(6.8,3.4)]});x=8.7;}for(let i=0;i<one;i++)v(x+i*1.9,1,13);}
  else if(k==='bars'){if(five)S.push({p:[scrP(0,10.5),scrP(9,10.5)]});for(let i=0;i<one;i++)D.push([scrP(4.5+(i-(one-1)/2)*2.6,five?6.6:9),1.15]);}
  else{if(five)S.push({p:[scrP(0,1.4),scrP(8,1.4)]});const n=five?one:d,w=Math.min(8,(n-1)*2.4);for(let i=0;i<n;i++)v(4+(n>1?i*w/(n-1)-w/2:0),five?1.4:1,13);if(five&&!one)S.push({p:[scrP(0,5),scrP(8,5)]});}
  /* room either side: marks side by side would run into the next figure's */
  const g=scrBox({S,D});g.x0-=1.4;g.w+=2.8;return g;
}
/* first letters (cp 1): the letters after the first are drawn smaller, their feet on the line (from the rope, or round
   the join of a flowing hand); cp 2: the first letter of a line in a frame with a diamond at each corner */
const SCR_SML=new WeakMap(),SCR_INI=new WeakMap();
function scrSmall(g){let m=SCR_SML.get(g);if(!m){const k=.76,a=g.x0||0,b=g.hl?1:g.jn?10:14;m=scrMove(g,x=>a+(x-a)*k,y=>b+(y-b)*k,k,k);SCR_SML.set(g,m);}return m;}
function scrInitial(g){
  let m=SCR_INI.get(g);if(m)return m;const k=.7,a=g.x0||0,W=Math.max(11,g.w*k+4.4),o=(W-g.w*k)/2;m=scrMove(g,x=>o+(x-a)*k,y=>7+(y-7)*k,k,k);
  const box=(l,t,e,b)=>[[l,t],[e,t],[e,b],[l,b]],dia=(x,y)=>[[x,y-1.15],[x+1.15,y],[x,y+1.15],[x-1.15,y]];
  m.F=m.F.concat([box(0,0,W,14),box(.8,.8,W-.8,13.2).reverse(),dia(0,0),dia(W,0),dia(W,14),dia(0,14)]);
  m.x0=-.6;m.w=W+1.2;m.jn=0;m.ini=1;SCR_INI.set(g,m);return m;
}
/* a glyph turned left for right, within its own width (the ox-turning words) */
const SCR_MIR=new WeakMap();
function scrMirror(g){
  let m=SCR_MIR.get(g);if(m)return m;const X=x=>Math.round((2*g.x0+g.w-x)*100)/100,P=q=>[X(q[0]),q[1]];
  m=Object.assign({},g,{S:(g.S||[]).map(t=>Object.assign({},t,{p:t.p.map(P)})),F:(g.F||[]).map(q=>q.map(P)),D:(g.D||[]).map(([c,r])=>[P(c),r]),T:(g.T||[]).map(([c,a])=>[P(c),-a])});SCR_MIR.set(g,m);return m;
}
/* the words as letters of the script: accents fall off, case is one, letters it has no sign for are left out */
const SCR_FOLD={'ß':'SS','Æ':'AE','Œ':'OE','Ø':'O','Ł':'L','Đ':'D','Þ':'TH','Ð':'D','Ħ':'H','Ŋ':'NG','ı':'I'};
/* Cyrillic and Greek words are written by their sound: each letter, then the letters that stand for it (none for the
   hard and the soft sign) */
for(const q of 'АA БB ВV ГG ДD ЕE ЁYO ЖZH ЗZ ИI ЙY КK ЛL МM НN ОO ПP РR СS ТT УU ФF ХKH ЦTS ЧCH ШSH ЩSHCH Ъ ЫY Ь ЭE ЮYU ЯYA ҐG ЄYE ІI ЇYI ЎU ЈJ ЉLJ ЊNJ ЂDJ ЋC ЏDZ ЃGJ ЌKJ ЅDZ ΑA ΒV ΓG ΔD ΕE ΖZ ΗI ΘTH ΙI ΚK ΛL ΜM ΝN ΞX ΟO ΠP ΡR ΣS ΤT ΥY ΦF ΧCH ΨPS ΩO'.split(' '))SCR_FOLD[q[0]]=q.slice(1);
const SCR_FOLDR=/[ßÆŒØŁĐÞÐĦŊıЀ-ґΑ-Ω]/g;
function scrChars(t){
  const up=String(t||'').normalize('NFC').replace(/[ЁёЙйЇїЎўЃѓЌќ]/g,c=>SCR_FOLD[c.toUpperCase()]);
  const s=up.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(SCR_FOLDR,c=>SCR_FOLD[c]!=null?SCR_FOLD[c]:c);
  const out=[];for(const c of s){if(/\s/.test(c)){if(out.length&&out[out.length-1]!==' ')out.push(' ');}else if(SCR_ABC.includes(c)||SCR_PUNCT[c])out.push(c);}
  while(out[out.length-1]===' ')out.pop();return out;
}
/* letters set in a line: each glyph with where it starts (x; y in columns), the words, and the size of the whole.
   o.v: columns are allowed here (else writing in columns keeps a line, left to right); o.wi: the number of the first
   word, so ox-turning alternates when a line is drawn a word at a time */
function scrLay(sp,t,o){
  o=o||{};const G=scrSet(sp),dr=sp.dr==='ttb'&&!o.v?'ltr':(sp.dr||'ltr'),wt=SCR_W[sp.w||2],hg=sp.f==='dot',gp=(sp.gp||0)*.6,gap=(hg?1.6:sp.f==='seal'?1.1:2.4+wt*.6)+gp,sw=(hg?4:6)+Math.max(gp*1.5,0),words=[],items=[];let word=[];
  for(const c of scrChars(t)){
    if(c===' '){if(word.length){words.push(word);word=[];}continue;}
    let g=SCR_PUNCT[c]?Object.assign({x0:0,pt:1},SCR_PUNCT[c]):G[SCR_ABC.indexOf(c)];if(sp.cp&&!g.pt)g=word.length?sp.cp===1?scrSmall(g):g:sp.cp===2&&!words.length&&!o.wi?scrInitial(g):g;
    word.push({g,c,x:0,y:0});
  }
  if(word.length)words.push(word);
  if(dr==='ttb'){
    const vg=3+wt*.6;let x=0,h=0;
    for(let wi=words.length-1;wi>=0;wi--){const w=words[wi],cw=Math.max(...w.map(it=>it.g.w));
      w.forEach((it,i)=>{it.x=x+(cw-it.g.w)/2-(it.g.x0||0);it.y=i*(SCR_H+vg);items.push(it);});h=Math.max(h,w.length*(SCR_H+vg)-vg);x+=cw+sw;}
    return {items,words,w:Math.max(0,x-sw),h,v:1};
  }
  let x=0;
  words.forEach((w,wi)=>{const back=dr==='bou'&&(wi+(o.wi||0))%2===1;let pv=null;for(const it of back?w.slice().reverse():w){if(back)it.g=scrMirror(it.g);if(pv&&pv.g.jn&&it.g.jn)x-=gap;it.x=x-(it.g.x0||0);items.push(it);x+=it.g.w+gap;pv=it;}x+=sw-gap;});
  const W=Math.max(0,x-sw);
  if(dr==='rtl')for(const it of items){const l=it.x+(it.g.x0||0);it.x=W-(l+it.g.w)-(it.g.x0||0);}
  if(sp.jn||sp.f==='cord')scrJoin(sp,words,gap);
  return {items,words,w:W,h:SCR_H,v:0};
}
/* what joins the letters of a word, as path data on each letter (it.j), so it bends with them on a scroll: the rope the
   cords hang from (two strands that cross), a line at the foot or the head, or a link from the right edge of a letter to
   the left edge of the next */
function scrJoin(sp,words,gap){
  const f=v=>Math.round(v*100)/100;
  for(const w of words){const W=w.slice().sort((a,b)=>a.x+(a.g.x0||0)-b.x-(b.g.x0||0));
    W.forEach((it,i)=>{const l=it.x+(it.g.x0||0),a=i?l-gap/2:l-.8,nx=W[i+1],b=nx?l+it.g.w+gap/2:l+it.g.w+.8;let d='';
      if(sp.f==='cord'){const n=Math.max(4,Math.ceil((b-a)/.55));for(const s of [1,-1])for(let k=0;k<=n;k++){const x=a+(b-a)*k/n;d+=(k?'L':'M')+f(x)+' '+f(.5+s*.95*Math.sin(x*1.45));}}
      if(sp.jn==='foot'||sp.jn==='head'&&sp.f!=='dot'&&sp.f!=='cord')d+=`M${f(a)} ${sp.jn==='foot'?14:0}H${f(b)}`;
      else if(sp.jn==='link'&&nx&&!it.g.pt&&!nx.g.pt&&!(it.g.jn&&nx.g.jn)){
        let e=null,s=null;for(const q of scrPts(it.g))if(!e||q[0]+q[1]*.12>e[0]+e[1]*.12)e=q;for(const q of scrPts(nx.g))if(!s||q[0]-q[1]*.12<s[0]-s[1]*.12)s=q;
        const x1=e[0]+it.x,x2=s[0]+nx.x,h=Math.max(.8,(x2-x1)/2);d+=`M${f(x1)} ${f(e[1])}C${f(x1+h)} ${f(e[1]+1)} ${f(x2-h)} ${f(s[1]+1)} ${f(x2)} ${f(s[1])}`;}
      it.j=d;});}
}
/* Catmull-Rom through the points, as cubic Béziers */
function scrSmooth(p,z){
  const n=p.length,P=i=>z?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))],f=v=>Math.round(v*100)/100;let d=`M${f(p[0][0])} ${f(p[0][1])}`;
  for(let i=0;i<(z?n:n-1);i++){const a=P(i-1),b=P(i),c=P(i+1),e=P(i+2);d+=`C${f(b[0]+(c[0]-a[0])/6)} ${f(b[1]+(c[1]-a[1])/6)} ${f(c[0]-(e[0]-b[0])/6)} ${f(c[1]-(e[1]-b[1])/6)} ${f(c[0])} ${f(c[1])}`;}
  return d+(z?'Z':'');
}
/* points along a Catmull-Rom stroke, for the brush outline */
function scrSample(p,k){
  const n=p.length,P=i=>p[Math.max(0,Math.min(n-1,i))],out=[];
  for(let i=0;i<n-1;i++){const a=P(i-1),b=P(i),c=P(i+1),e=P(i+2);for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;out.push([0,1].map(q=>.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*t2+(-a[q]+3*b[q]-3*c[q]+e[q])*t3)));}}
  out.push(p[n-1]);return out;
}
const SCR_PF=[t=>.18+.82*Math.pow(Math.sin(Math.PI*t),.7),t=>Math.max(.12,1-.88*Math.pow(t,.8)),t=>.48+.52*Math.pow(Math.abs(2*t-1),1.4),t=>.14+.86*Math.pow(t,.9),()=>1];
/* points along straight segments, and round a closed stroke (curved or straight) */
function scrSampleL(p,k){const out=[];for(let i=0;i<p.length-1;i++)for(let j=0;j<k;j++){const t=j/k;out.push([p[i][0]+(p[i+1][0]-p[i][0])*t,p[i][1]+(p[i+1][1]-p[i][1])*t]);}out.push(p[p.length-1]);return out;}
function scrSampleZ(p,k,sm){
  const n=p.length,P=i=>p[(i+n)%n],out=[];
  for(let i=0;i<n;i++){const a=P(i-1),b=P(i),c=P(i+1),e=P(i+2);for(let j=0;j<k;j++){const t=j/k;if(!sm){out.push([b[0]+(c[0]-b[0])*t,b[1]+(c[1]-b[1])*t]);continue;}const t2=t*t,t3=t2*t;out.push([0,1].map(q=>.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*t2+(-a[q]+3*b[q]-3*c[q]+e[q])*t3)));}}
  out.push(out[0]);return out;
}
/* how thin a pen's thinnest stroke is, by its contrast (ct) */
const SCR_CTL=[1,.5,.3,.16];
/* one glyph as path data at x0: strokes (drawn with the pen) and fills (wedge heads, dots, brush strokes, end dots) */
function scrPaths(g,ox,sp){
  const f=v=>Math.round(v*100)/100,X=x=>f(x+ox),w=SCR_W[sp.w||2];let st='',fl='';
  const dot=(x,y,r)=>`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
  for(const s of g.S||[]){
    const p=s.p.map(q=>[q[0]+ox,q[1]]);
    const pc=!g.br&&!s.br&&sp.ct?sp.ct:0;
    if(g.br||s.br||pc){const pts=s.z?scrSampleZ(p,8,s.sm):(s.sm||g.br&&!g.nib)&&!s.sh?scrSample(p,8):scrSampleL(p,8),n=pts.length,L=[],R=[],pf=s.pf||0,k=pc?.5+.1*pc:g.br?(g.nk||(s.pf?.8:.75)):(.42+.18*w)/w*(s.wm||1),nib=g.nib||(pc?.62:0),lo=pc?SCR_CTL[pc]:sp.ct?.16-.04*sp.ct:.16,ex=1+(pc?0:(sp.ct||0)*.3),D=[];
      for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=i/(n-1),h=w*k*(nib?lo+(1-lo)*Math.pow(Math.abs(Math.sin(Math.atan2(dy,dx)+nib)),ex):Math.pow(SCR_PF[pf](t),ex));D.push([dx/l,dy/l,h]);L.push([pts[i][0]-dy/l*h,pts[i][1]+dx/l*h]);R.push([pts[i][0]+dy/l*h,pts[i][1]-dx/l*h]);}
      /* an even brush ends round: half a circle from one side to the other, out past the end */
      const cap=(c,dx,dy,h)=>{const o=[];for(let a=1;a<8;a++){const th=a/8*Math.PI,cs=Math.cos(th),sn=Math.sin(th);o.push([c[0]+h*(-dy*cs+dx*sn),c[1]+h*(dx*cs+dy*sn)]);}return o;};
      const rd=!s.z&&pf===4&&!g.br,e1=rd?cap(pts[n-1],D[n-1][0],D[n-1][1],D[n-1][2]):[],e0=rd?cap(pts[0],-D[0][0],-D[0][1],D[0][2]):[];
      fl+='M'+L.concat(e1,R.reverse(),e0).map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z';if(!pc)continue;}
    else st+=s.sm?scrSmooth(p,s.z):'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L')+(s.z?'Z':'');
    if(!s.z&&(sp.tm==='serif'||sp.tm==='dot'))for(const [a,b] of [[p[0],p[1]],[p[p.length-1],p[p.length-2]]]){
      if(sp.tm==='dot'){fl+=dot(a[0],a[1],w*.85);continue;}
      const dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1,k=.8+w*.25;st+=`M${f(a[0]-dy/l*k)} ${f(a[1]+dx/l*k)}L${f(a[0]+dy/l*k)} ${f(a[1]-dx/l*k)}`;
    }
  }
  for(const q of g.F||[])fl+='M'+q.map(v=>X(v[0])+' '+f(v[1])).join('L')+'Z';
  for(const [c,r] of g.D||[])fl+=dot(c[0]+ox,c[1],r*(.7+w*.25));
  for(const [c,a] of g.T||[]){const hs=(.78+.2*w)*(g.k||1),th=a*Math.PI/180,cs=Math.cos(th)*hs,sn=Math.sin(th)*hs,x=c[0]+ox,y=c[1];fl+=`M${f(x-cs+sn)} ${f(y-sn-cs)}L${f(x+cs+sn)} ${f(y+sn-cs)}L${f(x+cs-sn)} ${f(y+sn+cs)}L${f(x-cs-sn)} ${f(y-sn+cs)}Z`;}
  return {st,fl};
}
/* the Roman dot between words: a small diamond at mid-height */
function scrPoint(x,sp){const h=.55+.18*SCR_W[sp.w||2],r=v=>Math.round(v*100)/100;return `M${r(x)} ${r(7-h)}L${r(x+h)} 7L${r(x)} ${r(7+h)}L${r(x-h)} 7Z`;}
/* the slant as a shift of the top of the line, in glyph units */
const scrSk=sp=>Math.round(Math.tan((sp.sl||0)*Math.PI/180)*SCR_H*100)/100;
/* the ink on the paper: a path for the pen, a path for what is filled; gold leaf raised a little (a dark and a light edge
   under it), ink that has run into the paper, ink that has cracked and faded. No ids, so it can be drawn anywhere */
function scrInkP(sp,st,fl){
  const w=SCR_W[sp.w||2],lay=(c,a,b,at)=>`${st?`<path d="${st}"${c?` stroke="${c}"`:''}${a||''}${at||''}/>`:''}${fl?`<path d="${fl}" fill="${c||'currentColor'}" stroke="${b?c||'currentColor':'none'}"${b||''}${at||''}/>`:''}`;
  if(sp.fx==='gold')return lay('#7A5312','','',' transform="translate(.38 .42)"')+lay('#FFF2BF','','',' transform="translate(-.3 -.32)"')+lay('#D8A321');
  if(sp.fx==='bleed')return lay('',` stroke-width="${Math.round((w+1.9)*100)/100}"`,' stroke-width="1.9"',' opacity=".16"')+lay('',` stroke-width="${Math.round((w+.8)*100)/100}"`,' stroke-width=".8"',' opacity=".3"')+lay('');
  if(sp.fx==='aged')return lay('','','',' opacity=".62"')+(st?`<path d="${st}" stroke-dasharray="4.7 .5 1.9 .3 6.3 .8 2.6 .4" stroke-linecap="butt"/>`:'')+(fl?`<path d="${fl}" stroke-width=".4" stroke-dasharray="3.1 1.3 1.2 .8 5 1.9"/>`:'');
  return lay('');
}
/* the letters of a laid-out line as one group: a path for the pen, a path for what is filled; the dot family's
   headline runs over each word. In columns each letter is its own group, so the slant leans the letter, not the column */
function scrInner(sp,L){
  const r=v=>Math.round(v*100)/100,sk=scrSk(sp),att=`stroke="currentColor" fill="none" stroke-width="${SCR_W[sp.w||2]}" stroke-linecap="${sp.tm==='flat'?'butt':'round'}" stroke-linejoin="round"`,P=(st,fl)=>scrInkP(sp,st,fl);
  if(L.v)return `<g ${att}>${L.items.map(it=>{const p=scrPaths(it.g,it.x,sp);return `<g transform="translate(${sk} ${r(it.y)})${sk?` skewX(${-sp.sl})`:''}">${P(p.st,p.fl)}</g>`;}).join('')}</g>`;
  let st='',fl='';for(const it of L.items){const p=scrPaths(it.g,it.x,sp);st+=p.st+(it.j||'');fl+=p.fl;}
  if(sp.f==='dot')for(const w of L.words){let a=1e9,b=-1e9;for(const it of w){const l=it.x+(it.g.x0||0);a=Math.min(a,l);b=Math.max(b,l+it.g.w);}st+=`M${r(a-.8)} 1H${r(b+.8)}`;}
  if(sp.f==='rom'&&L.words.length>1){const ex=L.words.map(w=>{let a=1e9,b=-1e9;for(const it of w){const l=it.x+(it.g.x0||0);a=Math.min(a,l);b=Math.max(b,l+it.g.w);}return [a,b];}).sort((p,q)=>p[0]-q[0]);
    for(let k=0;k+1<ex.length;k++)fl+=scrPoint((ex[k][1]+ex[k+1][0])/2,sp);}
  return `<g${sk?` transform="translate(${sk} 0) skewX(${-sp.sl})"`:''} ${att}>${P(st,fl)}</g>`;
}
/* a line of the script as its own SVG: o.label is what screen readers hear and the tooltip ('' for neither), o.ink a
   colour (else the text's own), o.cls; o.v and o.wi as for scrLay. A column carries --k, its width in line heights */
function scrSVG(sp,t,o){
  o=o||{};const L=scrLay(sp,t,o);if(!L.items.length)return '';const r=v=>Math.round(v*100)/100;
  const sk=scrSk(sp),pad=SCR_W[sp.w||2]+1.6,x0=r(-pad+Math.min(0,sk)),W=r(L.w+2*pad+Math.abs(sk)),H=r(L.h+2*pad),lab=o.label==null?String(t||''):o.label;
  const st=[L.v?`--k:${Math.round(W/(SCR_H+2*pad)*1000)/1000}`:'',o.ink?'color:'+o.ink:''].filter(Boolean).join(';');
  return `<svg class="scr${o.cls?' '+o.cls:''}" viewBox="${x0} ${-pad} ${W} ${H}" width="${Math.round(W*10)/10}" height="${H}"${st?` style="${st}"`:''}${lab?` role="img" aria-label="${esc(lab)}"`:' aria-hidden="true"'} focusable="false">${lab&&!o.notitle?`<title>${esc(lab)}</title>`:''}${scrInner(sp,L)}</svg>`;
}
/* the script inside another drawing: a row centred on cx, its foot on base, h tall and at most mw wide */
function scrRow(sp,t,cx,base,h,mw,ink){
  const L=scrLay(sp,t);if(!L.items.length)return '';const sk=scrSk(sp),tw=L.w+Math.abs(sk),r=v=>Math.round(v*1000)/1000;let k=h/SCR_H;if(tw*k>mw)k=mw/tw;
  return `<g class="scr-in" transform="translate(${r(cx-(Math.min(0,sk)+tw/2)*k)} ${r(base-SCR_H*k)}) scale(${r(k)})"${ink?` style="color:${ink}"`:''} aria-hidden="true">${scrInner(sp,L)}</g>`;
}
/* the script along a curve: P is the three points of a quadratic Bézier through the middle of the band (the arms' motto
   scroll), or a function from 0–1 to a point (round a coin) */
function scrCurve(sp,t,P,h,mw,ink){
  const L=scrLay(sp,t);if(!L.items.length)return '';
  const B=typeof P==='function'?P:u=>[0,1].map(i=>(1-u)*(1-u)*P[0][i]+2*(1-u)*u*P[1][i]+u*u*P[2][i]),N=64,pts=[B(0)],len=[0];
  for(let i=1;i<=N;i++){pts.push(B(i/N));len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));}
  let k=h/SCR_H;if(L.w*k>mw)k=mw/L.w;const s0=(len[N]-L.w*k)/2,r=v=>Math.round(v*100)/100;
  const at=s=>{let i=1;while(i<N&&len[i]<s)i++;const f=(s-len[i-1])/((len[i]-len[i-1])||1),a=pts[i-1],b=pts[i];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI];};
  let out='';
  for(const it of L.items){const c=it.x+(it.g.x0||0)+it.g.w/2,[x,y,a]=at(s0+c*k),p=scrPaths(it.g,it.x,sp);
    out+=`<g transform="translate(${r(x)} ${r(y)}) rotate(${r(a)}) scale(${Math.round(k*1000)/1000})${sp.sl?` skewX(${-sp.sl})`:''} translate(${r(-c)} ${-SCR_H/2})">${scrInkP(sp,p.st+(it.j||''),p.fl)}</g>`;}
  return `<g class="scr-cv" aria-hidden="true"${ink?` style="color:${ink}"`:''} stroke="currentColor" fill="none" stroke-width="${SCR_W[sp.w||2]}" stroke-linecap="${sp.tm==='flat'?'butt':'round'}" stroke-linejoin="round">${out}</g>`;
}
/* the Script Studio draws its previews with the draft: while SCR_OVR is set, that nation writes in it everywhere */
let SCR_OVR=null;
function scrWith(n,sp,f){const was=SCR_OVR;SCR_OVR={n,sp};try{return f();}finally{SCR_OVR=was;}}
/* the nation's script where it has it turned on (k), or null */
function scrFor(n,k){try{if(!n||n.npc&&k!=='page')return null;const sp=SCR_OVR&&SCR_OVR.n===n?SCR_OVR.sp:scrOf(n);return k==='page'||sp.on.includes(k)?sp:null;}catch(e){return null;}}
const scrInk=sp=>!sp?'':SCR_INK[sp.ink]?SCR_INK[sp.ink][1]:/^#[0-9a-f]{6}$/.test(sp.ink||'')?sp.ink:'';
/* a line of the script on the page, a word to an SVG so a long line wraps; the plain words for screen readers and as a
   tooltip (o.notitle: none) */
function scrLine(n,t,o){
  try{
    o=o||{};const sp=o.sp||scrFor(n,'page');if(!sp)return '';const v=!!o.v&&sp.dr==='ttb',W=String(t||'').split(/\s+/).filter(Boolean).map((w,i)=>scrSVG(sp,w,{label:'',v,wi:i})).filter(Boolean);if(!W.length)return '';
    const ink=scrInk(sp),lab=o.label!=null?o.label:String(t),dir=v?' scr-v':sp.dr==='rtl'?' scr-rtl':'';
    /* Roman: a dot between the words, drawn as a narrow SVG of the line's height */
    if(sp.f==='rom'&&!v&&W.length>1){const pad=SCR_W[sp.w||2]+1.6,H=SCR_H+2*pad,ip=`<svg class="scr scr-ip" viewBox="-1.6 ${-pad} 3.2 ${H}" width="3.2" height="${H}" aria-hidden="true" focusable="false"><path d="${scrPoint(0,sp)}" fill="currentColor"/></svg>`;for(let k=W.length-1;k>0;k--)W.splice(k,0,ip);}
    return `<span class="scr-l${dir}${o.cls?' '+o.cls:''}${ink?' scr-ink':''}" role="img" aria-label="${esc(lab)}"${o.notitle?'':` title="${esc(t)}"`}${ink?` style="--scr-ink:${ink}"`:''}>${W.join('')}</span>`;
  }catch(e){return '';}
}
/* the key: every sign over its letter (the Studio has its own, whose letters open) */
function scrKey(sp,cls){
  const ink=scrInk(sp);
  return `<div class="scr-keys${cls?' '+cls:''}${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''}>${[...SCR_ABC].map(c=>{const f=scrFamOf(sp,c);return `<span class="scr-k${f==='own'?' own':f!==sp.f?' fam':''}">${scrSVG(sp,c,{label:''})}<b>${c}</b></span>`;}).join('')}</div>`;
}
const scrFamLine=sp=>{const own=Object.keys(sp.cg||{}).length,lf=Object.keys(sp.lf||{}).filter(c=>!(sp.pn||{})[c]).length,mx=sp.mx&&sp.mx!==sp.f?`, with ${sp.mp||30}% ${SCR_FAM[sp.mx]}`:'';
  return `${SCR_FAM[sp.f]}${mx}${sp.w===1?', fine':sp.w===3?', bold':''}${sp.sl>0?', leaning forward':sp.sl<0?', leaning back':''}${sp.dr&&sp.dr!=='ltr'?', '+SCR_DIR[sp.dr].toLowerCase():''}${sp.fx&&SCR_FX[sp.fx]?', '+(sp.fx==='gold'?'in gold leaf':sp.fx==='bleed'?'in ink that runs':'in aged ink'):''}${lf?`, ${lf} ${lf===1?'letter':'letters'} from other families`:''}${own?`, ${own} drawn by hand`:''}`;};

/* ── where it is seen ── */
/* the nation page, under the Overview (every nation; your own with the way into the Studio) */
function scrCard(x){
  try{
    const n=x&&x.n;if(!n)return '';const sp=scrFor(n,'page'),me=!!x.me;if(!sp)return '';
    return `<div class="scr-card" id="scr-card"><h3 class="scr-h">${me?'Our script':'The script of '+esc(n.name)}</h3>
      <p class="scr-row" data-scw="${esc(n.name)}">${scrLine(n,n.name,{sp,cls:'scr-big',v:1})}<span class="scr-pl">${esc(n.name)}</span></p>
      ${n.motto?`<p class="scr-row" data-scw="${esc(n.motto)}">${scrLine(n,n.motto,{sp,v:1})}<span class="scr-pl">“${esc(n.motto)}”</span></p>`:''}
      <details class="scr-keyd"${S.scrKey?' open':''}><summary>${me?'The key to our letters':'The key to their letters'}</summary>${S.scrKey?scrKey(sp):''}</details>
      <p class="hint scr-fam">${esc(scrFamLine(sp))}. ${me?(n.scr?'Designed in the Script Studio.':'Drawn from your nation’s seed: make it yours in the Script Studio.'):'Each nation writes in letters of its own.'}</p>
      <div class="row scr-acts">${me?'<button type="button" class="btn ghost small" data-scs="open">Design in the Script Studio</button><button type="button" class="btn ghost small" data-scs="open" data-v="charter">Charter card</button>':''}${mfxRM()?'':`<button type="button" class="btn ghost small" data-scr-play="${me?'':esc(x.id||'')}">Watch it written</button>`}${!me&&!x.prev&&!OBS&&S.nation?`<button type="button" class="btn ghost small" data-cbk="open" data-id="${esc(x.id||'')}">${cbkDone(x.id)?'Their cipher is broken':'Break their cipher'}</button>`:''}</div></div>`;
  }catch(e){return '';}
}
/* the key (36 letters, each a drawing) is drawn only once it is opened (Nation page speed, 30 Nov 2026): folded, it was
   drawn on every draw of the page for nobody to see */
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('scr-keyd')){S.scrKey=d.open;if(d.open&&!d.querySelector('.scr-k'))render();}},true);
/* under the nation's name at the top of its page */
function scrHero(n){const sp=scrFor(n,'title');return sp?`<p class="hero-scr">${scrLine(n,n.name,{sp,label:n.name+', in its own script'})}</p>`:'';}
/* the motto on a banknote, where it would be printed (x, foot, height, width, the note's ink) */
function scrNoteMotto(n,t,x,y,h,mw,ink){const sp=scrFor(n,'note');if(!sp)return '';try{return `<g><title>${esc('“'+t+'”')}</title>${scrRow(sp,t,x,y,h,mw,ink)}</g>`;}catch(e){return '';}}
/* the value of a banknote in the nation's own numerals, over its code: x is the line's start, or its end (at) */
function scrNoteVal(n,t,x,y,h,at,ink){const sp=scrFor(n,'val');if(!sp)return '';try{const p={...sp,cp:0,fx:''},L=scrLay(p,t),w=(L.w+Math.abs(scrSk(p)))*Math.min(h/SCR_H,60/(L.w||1));return L.items.length?`<g opacity=".9">${scrRow(p,t,at?x-w/2:x+w/2,y,h,60,ink)}</g>`:'';}catch(e){return '';}}
/* a line under the signature of every letter the nation sends; with no written signature (Customise › Stationery)
   above it, the name follows in plain letters, so a reader on a phone (no tooltips) can read it too */
function scrSig(id){
  try{const x=dmFind(id);if(!x||x.far)return '';const n=x.n,sp=scrFor(n,'sign');if(!sp)return '';const who=String(n.ruler||'').trim()||String(n.name||'');
    let lg='';try{lg=dmPaper(id).lg;}catch(e){}
    return `<span class="dm-scr-sig">${scrLine(n,who,{sp,label:who+', signed in the script of '+n.name})}${lg?'':`<span class="dm-scr-who">${esc(who)}</span>`}</span>`;}catch(e){return '';}
}
/* Customise › National symbols: the way into the Studio */
function scrCzBox(n){
  let s='';try{s=scrLine(n,n.name,{cls:'scr-cz'});}catch(e){}
  return `<div class="cu-st-open cz-st-top scr-cz-top"><button type="button" class="btn" data-scs="open">Design your script in the Script Studio</button>${s}<span class="hint">An alphabet of your own for your name, your motto and your letters: nineteen families of signs, the pen, the ink, and where it is shown. Your words stay as you write them; only how they are drawn changes.</span></div>`;
}

/* ── lines of a letter or of a chat line in the script: [[words]] ──
   The writer marks words with [[ and ]] (the button beside the writing box does it). The words are kept and sent with
   those marks, so they read plainly anywhere else (the list of conversations, a quoted answer, a moderator's report);
   where they are read they are drawn in the writer's script, with a Translate button beside them. */
const DM_SCR=/\[\[(?=\S)([^\n]*?\S)\]\]/g;
let SCR_DM=null;const SCR_TR=new Set();
function scrDmWith(id,f){let n=null;try{const x=dmFind(id);n=x&&!x.far?x.n:null;}catch(e){}const was=SCR_DM;SCR_DM=n;try{return f();}finally{SCR_DM=was;}}
/* a line of a chat: the nation that wrote it, if this page holds it. A line from another region, a computer nation or
   the Edictum team has no script, and its words read plainly. */
function scrChatWith(id,f){let n=null;try{const x=id?findNation(id):null;n=x&&!x.npc?x.n:null;}catch(e){}const was=SCR_DM;SCR_DM=n;try{return f();}finally{SCR_DM=was;}}
const scrUnesc=s=>String(s).replace(/&(lt|gt|quot|#39|amp);/g,(m,k)=>({lt:'<',gt:'>',quot:'"','#39':"'",amp:'&'}[k]));
function scrSeal(te){
  const plain=scrUnesc(te),n=SCR_DM,art=n?scrLine(n,plain,{label:plain,notitle:1,cls:'scr-seal-l'}):'';if(!art)return te;const open=SCR_TR.has(plain);
  return `<span class="scr-seal">${art}<button type="button" class="scr-tr" data-scr-tr="${esc(plain)}" aria-expanded="${open}">${open?'Hide':'Translate'}</button><span class="scr-tr-x"${open?'':' hidden'}>${te}</span></span>`;
}
/* the formatting bar's button: the chosen words (or the line being written) go into the script, or come out of it */
function scrFmt(v,a,b){
  let st=a,en=b;if(st===en){st=v.lastIndexOf('\n',a-1)+1;const e=v.indexOf('\n',a);en=e<0?v.length:e;}
  while(st<en&&/\s/.test(v[st]))st++;while(en>st&&/\s/.test(v[en-1]))en--;
  const sel=v.slice(st,en);if(!sel)return null;
  if(sel.length>4&&sel.startsWith('[[')&&sel.endsWith(']]')&&!sel.slice(2,-2).includes(']]'))return [v.slice(0,st)+sel.slice(2,-2)+v.slice(en),st,en-4];
  if(v.slice(st-2,st)==='[['&&v.slice(en,en+2)===']]')return [v.slice(0,st-2)+sel+v.slice(en+2),st-2,en-2];
  const w=sel.split('\n').map(l=>l.trim()?l.replace(/^(\s*)(.*?)(\s*)$/,'$1[[$2]]$3'):l).join('\n');
  return [v.slice(0,st)+w+v.slice(en),st,st+w.length];
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-scr-tr]');if(!b)return;e.preventDefault();
  const k=b.dataset.scrTr,x=b.nextElementSibling,open=b.getAttribute('aria-expanded')!=='true';
  if(open)SCR_TR.add(k);else SCR_TR.delete(k);b.setAttribute('aria-expanded',String(open));b.textContent=open?'Hide':'Translate';if(x)x.hidden=!open;
});

NORM_HOOKS.push((n,d)=>{const v=scrClean(d&&d.scr);if(v)n.scr=v;else delete n.scr;});
/* ── hooks ── */
EXT_PAGES.push('exchange');NAV_LABELS.exchange='Exchange Bureau';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('exchange'))g.v.splice(g.v.indexOf('trade')+1||g.v.length,0,'exchange');})();
NAV_WORDS.exchange='currency money rates foreign exchange prestige bank finance banknote coin';
VIEWS_EXT.exchange=now=>cuView(now);
NATION_SECTIONS.push(nvTag('honours',(x,now)=>cuSection(x,true)));
vsAdd('cu',(x,now)=>cuSection(x,false));
NORM_HOOKS.push((n,d)=>{const c=cuClean(d&&d.cur);if(c)n.cur=c;else delete n.cur;const e=Number(d&&d.cuEv);if(Number.isInteger(e)&&e>0&&e<1e6)n.cuEv=e;
  /* n.cuF: the Face Value edict's answer ({o, t}); n.cuS: the past series of notes, one per leader before this one */
  const f=d&&d.cuF;if(f&&typeof f==='object'&&[0,1,2,3].includes(f.o)&&Number.isFinite(+f.t))n.cuF={o:f.o,t:+f.t};else delete n.cuF;
  const s=Array.isArray(d&&d.cuS)?d.cuS.filter(x=>x&&typeof x==='object').slice(-12).map(x=>{const o={r:cuStr(x.r,40),l:cuStr(x.l,40),a:Math.max(0,+x.a||0),b:Math.max(0,+x.b||0)},cc=cuClean(x.c);if(cc)o.c=cc;const p=ptSnapNorm(x.p);if(p)o.p=p;return o;}):[];if(s.length)n.cuS=s;else delete n.cuS;
  /* n.cuI: when the Note Studio last issued a new series; n.cuV: the designer's saved versions (name, time, design) */
  const ci=+(d&&d.cuI);if(ci>0&&Number.isFinite(ci))n.cuI=ci;else delete n.cuI;
  /* n.cuC: commemorative issues ({t, k note|coin, ev, den, c}); n.cuP: saved palettes; n.cuE: the months the nation
     entered its note in the region's Note of the Month; n.cuVo: its vote each month (month → nation id) */
  const cc=Array.isArray(d&&d.cuC)?d.cuC.filter(x=>x&&typeof x==='object').slice(-CU_COMMS).map(x=>({t:Math.max(0,+x.t||0),k:x.k==='coin'?'coin':'note',ev:cuStr(x.ev,40)||'Anniversary',den:+x.den||0,c:cuClean(x.c)||{}})).filter(x=>x.t>0):[];if(cc.length)n.cuC=cc;else delete n.cuC;
  const pl=Array.isArray(d&&d.cuP)?d.cuP.filter(x=>x&&cuHex(x.c1)&&cuHex(x.c2)).slice(-8).map(x=>({nm:cuStr(x.nm,30)||'Palette',c1:cuHex(x.c1),c2:cuHex(x.c2)})):[];if(pl.length)n.cuP=pl;else delete n.cuP;
  const ce=Array.isArray(d&&d.cuE)?[...new Set(d.cuE.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}$/.test(x)))].slice(-2):[];if(ce.length)n.cuE=ce;else delete n.cuE;
  const vo=d&&d.cuVo&&typeof d.cuVo==='object'&&!Array.isArray(d.cuVo)?Object.entries(d.cuVo).filter(([m,id])=>/^\d{4}-\d{2}$/.test(m)&&typeof id==='string'&&id.length>0&&id.length<=128).sort().slice(-2):[];if(vo.length)n.cuVo=Object.fromEntries(vo);else delete n.cuVo;
  const v=Array.isArray(d&&d.cuV)?d.cuV.filter(x=>x&&typeof x==='object').slice(-CU_VERS).map(x=>({nm:cuStr(x.nm,40)||'Version',t:Math.max(0,+x.t||0),c:cuClean(x.c)||{}})):[];if(v.length)n.cuV=v;else delete n.cuV;});
/* the Face Value edict's answer is kept (n.answered holds only the last eighty), and when a new leader takes office
   the notes of the last one become a past series, kept for the museum */
COMMIT_HOOKS.push((n,old)=>{
  if(!old||n.npc)return;
  const a=(Array.isArray(n.answered)?n.answered:[]).filter(x=>x&&x.id==='banknote-face'&&x.o>=0&&x.o<4).pop();if(a&&(!n.cuF||a.t>n.cuF.t))n.cuF={o:a.o,t:a.t};
  if((old.ruler||'')!==(n.ruler||'')&&typeof n.lt==='number'&&n.lt!==old.lt){
    n.cuS=(Array.isArray(n.cuS)?n.cuS:[]).concat(Object.assign({r:old.ruler||'',l:old.leader||'',a:Math.max(typeof old.lt==='number'?old.lt:(old.founded||0),+old.cuI||0),b:n.lt},cuClean(old.cur)?{c:cuClean(old.cur)}:{})).slice(-12);
    if(cuOf(n).note.por==='leader')return `The Central Bank begins Series ${roman(n.cuS.length+1)} of the ${cuOf(n).nm}, with a new portrait.`;
  }
});
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!CU.pub)return [];
  const out=[],me=myId();
  for(const [d,id,code,arg] of CU.pub.ev){
    const t=d*DAY+2*3600e3;if(t<ctx.from||t>=ctx.to)continue;
    const x=id===me?{n:S.nation}:findNation(id);if(!x||!x.n)continue;const c=cuOf(x.n),txt=cuMileText(id,code,arg,c.nm,REG.name);if(!txt)continue;
    const good=code==='tu'||code==='top'||code==='t5'||code==='hi';
    out.push({t,sec:'business',h:(good?['Confidence grows in the ','Markets warm to the ','A vote of confidence for the ']:['Doubts gather over the ','Markets cool on the ','A hard week for the '])[hash(id+':'+d)%3]+c.nm,b:txt+` The Foreign Exchange Bureau records the change in its daily publication.`,who:[id],w:code==='top'?7:code==='tu'||code==='td'?6:4,k:'cu:'+d+':'+id+':'+code});
  }
  return out;
});
HELP_EXT.push({k:'currency',t:'Currencies and the Foreign Exchange Bureau',body:n=>`<p>Every nation has its own currency. Name it, choose its code and symbol, and design its banknotes and coins in the <b>Note Studio</b>, which opens from the Customise page; a suggestion is ready from the day the nation is founded.</p>
<p>Banknotes are engraved: the leader in profile (the face from the cabinet), the capital, the national animal or the arms, signed by the leader and the Finance Minister. Every value of the series has its own colour and size, and its back carries a map of your territory: turn the note over to see it. Answer the <b>Face Value</b> edict and its choice appears on the 50. When a new leader takes office, the notes begin a new series, and the old ones go to the leaders’ hall of the museum.</p>
<p>The <b>Foreign Exchange Bureau</b> (in the menu, under Abroad) publishes every currency’s exchange rate once a day, from each nation’s real economy: productivity, growth, stable government and prices, trade and development. Each currency also has a <b>Currency Prestige</b> rating from 0 to 100, from Fragile to Highly Trusted, which measures confidence, not value: a currency worth a hundred of another is not, for that, more trusted. Prestige is earned slowly, by staying stable, growing, trading and keeping inflation and debt in check, and a young currency needs 180 days to build a full track record.</p>
<p>The <b>Currency &amp; finance</b> achievements and the <b>National Mint</b> set in the museum earn more designs: engravings, coin metals and shapes, and holographic and gold-foil security strips. The <b>Central Bank Pack</b> in the Shop adds two more engravings, a clear window, Patina coins and a square-holed coin. In the tutorial, the <b>Next steps</b> on your Nation page pay ${TUT_BY.fxv.lc} land credits and ${TUT_BY.fxv.gift.oil} oil each for visiting the Bureau and designing your currency.</p>
<p>Names and designs never change a currency’s value or prestige, and nothing can be bought that does. New resource quotes use relative economic strength, up to 8% either way. A stronger currency buys imports with fewer exports; a weaker currency makes its exports cheaper to foreign buyers. Signed deals retain their daily quantities. The Bureau explains policy effects on confidence, and records decisions that change monetary credibility, debt, prices, income or employment. Counterfeit currency operations add temporary verification costs to new quotes, halved by Counter-Intelligence.</p>`});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="cu-"]');if(!el||!S.nation)return;const a=el.dataset.act,u=CU.ui;
  if(a==='cu-swap'){[u.from,u.to]=[u.to,u.from];render();}
  else if(a==='cu-sort'){const k=el.dataset.k;if(u.sort===k)u.dir=-u.dir;else{u.sort=k;u.dir=k==='name'||k==='rank'||k==='stab'?1:-1;}render();}
  else if(a==='cu-mode'){u.mode=el.dataset.v==='pres'?'pres':'rate';render();}
  else if(a==='cu-range'){u.range=CU_RANGES.some(r=>r[0]===el.dataset.v)?el.dataset.v:'30';render();}
  else if(a==='cu-all'){u.all=!u.all;render();}
  else if(a==='cu-open'){if(el.dataset.id){u.from=el.dataset.id;u.to=myId();}go('exchange');}
  else if(a==='cu-set'){if(!CU.d)CU.d=cuDraft(S.nation);cuSetDraft(el.dataset.f,el.dataset.v);render();}
  else if(a==='cu-reset'){CU.d=cuDraft(Object.assign({},S.nation,{cur:undefined}));render();}
  else if(a==='cu-locked'){toast('Locked. '+unlockHow(el.dataset.u));}
  else if(a==='cu-era-locked'){toast(`The ${CU_ERAS[el.dataset.v]||''} era opens later. ${CU_ERA_HOW[el.dataset.v]||''}`);}
  else if(a==='cu-preset'){if(!CU.d)CU.d=cuDraft(S.nation);cuPreset(el.dataset.v);render();}
  else if(a==='cu-shop'){SHOP.dr=el.dataset.p||'';SHOP.drNew=true;go('shop');}
  else if(a==='cu-view'){cuViewOpen(el.dataset.k);}
  else if(a==='cu-flip'){
    const box=el.closest('.cu-flip'),k=el.dataset.k;if(!box)return;const on=!box.classList.contains('on'),front=box.querySelector('.cu-face:not(.cu-back)'),back=box.querySelector('.cu-back');
    (u.flip||(u.flip={}))[k]=on;
    if(on&&back&&!back.firstChild){const nc=cuFlipNC(k);if(nc)back.innerHTML=cuNoteBackSVG(nc[0],nc[1],{cls:back.dataset.cls});}
    box.classList.toggle('on',on);if(front)front.setAttribute('aria-hidden',String(on));if(back)back.setAttribute('aria-hidden',String(!on));
    el.setAttribute('aria-pressed',String(on));el.textContent=on?'Show the front':'Turn the note over';
  }
});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-cu-jump]');if(el)setTimeout(()=>{const t=document.getElementById('cz-sec-c');if(t)t.scrollIntoView({block:'start'});},0);});
const cuInput=e=>{
  const t=e.target;if(!t||!S.nation)return;
  if(t.id==='cu-amt'){CU.ui.amt=String(t.value).slice(0,40);const o=document.getElementById('cu-out');if(o)o.innerHTML=cuConvOut();return;}
  const sel=t.dataset&&t.dataset.cuSel;if(sel&&e.type==='change'){CU.ui[sel]=t.value;if(CU.ui.from===CU.ui.to)CU.ui[sel==='from'?'to':'from']='';render();return;}
  const k=t.dataset&&t.dataset.cu;if(!k)return;if(!CU.d)CU.d=cuDraft(S.nation);
  if(k.indexOf('.')>0)cuSetDraft(k,t.type==='color'?String(t.value).toUpperCase():t.value);else CU.d[k]=k==='sn'?+t.value:t.value;
  if(t.type==='color'&&e.type==='change'){render();return;}
  cuPrevPaint();
};
document.addEventListener('input',cuInput);document.addEventListener('change',cuInput);
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='cu-form'){e.preventDefault();cuSave();}});
/* the chart's crosshair and tip, from the pointer (the table under it reads the same days aloud) */
function cuTipAt(box,i){
  const C=CU.chart;if(!C||!C.pts.length)return;i=clamp(i,0,C.pts.length-1);const x=C.pts.length>1?i/(C.pts.length-1):0;
  const ln=box.querySelector('.cu-x'),tp=box.querySelector('.cu-tip');if(!ln||!tp)return;
  ln.hidden=false;tp.hidden=false;ln.style.left=(x*100)+'%';tp.textContent=C.lab[i];tp.style.left=clamp(x*100,12,88)+'%';box.dataset.i=i;
}
document.addEventListener('pointermove',e=>{const b=e.target.closest&&e.target.closest('[data-cu-chart]');if(!b||!CU.chart)return;const r=b.getBoundingClientRect();cuTipAt(b,Math.round((e.clientX-r.left)/r.width*(CU.chart.pts.length-1)));});
document.addEventListener('pointerout',e=>{const b=e.target.closest&&e.target.closest('[data-cu-chart]');if(!b||b.contains(e.relatedTarget))return;for(const s of b.querySelectorAll('.cu-x,.cu-tip'))s.hidden=true;});
/* ── rewards: designs to earn, the Currency & finance achievements, the National Mint, and the Treasury steps ── */
Object.assign(UNLOCKS,{
  'cn-moire':{k:'cunote',n:'Moiré',src:'ach'},'cn-basket':{k:'cunote',n:'Basketweave',src:'ach'},'cn-mosaic':{k:'cunote',n:'Mosaic',src:'ach'},
  'cn-stars':{k:'cunote',n:'Constellation',src:'ach'},'cn-filigree':{k:'cunote',n:'Filigree',src:'set'},
  'cm-rose':{k:'cumetal',n:'Rose gold',src:'ach'},'cm-platinum':{k:'cumetal',n:'Platinum',src:'ach'},'cm-black':{k:'cumetal',n:'Black nickel',src:'ach'},
  'cs-holed':{k:'cushape',n:'Holed',src:'ach'},'cs-octo':{k:'cushape',n:'Eight-sided',src:'set'},
  'cx-holo':{k:'custrip',n:'Holographic',src:'ach'},'cx-gold':{k:'custrip',n:'Gold foil',src:'ach'},
  't-treasurer':{k:'title',n:'the Treasurer',src:'set'}});
/* other players' screens show an earned design only if the record lists it (n.cz.u, as for every cosmetic) */
CU_HOLDS=(n,id)=>!!n&&!n.npc&&czHolds(n,id,n.cz);
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||!n.cur)return;const c=cuClean(n.cur)||{},N=c.note||{},K=c.coin||{};
  if(![CU_LOCK.pat[N.pat],CU_LOCK.strip[N.strip],CU_LOCK.met[K.met],CU_LOCK.shape[K.shape]].some(Boolean))return;
  if(!n.cz||typeof n.cz!=='object')n.cz={};n.cz.u=[...unlocksOf(n)].filter(id=>czU(id)&&UNLOCKS[id].src!=='free').sort();
});
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];if(!U)return '';const w={cunote:`the ${U.n} banknote engraving`,cumetal:`${U.n} coins`,cushape:`the ${U.n.toLowerCase()} coin`,custrip:`the ${U.n.toLowerCase()} security strip`,cupor:`the ${U.n} vignette for your banknotes`}[U.k];return w||f(u);})(achUnlockWords);
/* milestones the Bureau recorded in the nation's history (k 'fxm'), and, on your own page, today's rating */
const cuEv=(n,f)=>((n&&n.log)||[]).some(l=>{try{return l&&l.k==='fxm'&&f(l);}catch(e){return false;}});
const cuLive=n=>n&&S.nation&&n.seed!=null&&n.seed===S.nation.seed?cuE(myId()):null; /* the record being saved is a copy of the player's own */
const cuTop=(e,k)=>!!e&&CU.pub&&Object.keys(CU.pub.n).length>=(k===1?3:8)&&e.r<=k&&e.p>=40;
const cuTrust=(n,t)=>cuEv(n,l=>l.a==='tu'&&+l.b>=t)||(()=>{const e=cuLive(n);return !!e&&cuTier(e.p)>=t;})();
const cuTop5=n=>cuEv(n,l=>l.a==='t5'||l.a==='top')||cuTop(cuLive(n),5),cuTop1=n=>cuEv(n,l=>l.a==='top')||cuTop(cuLive(n),1);
/* a visit is in n.tut.lc once a save has recorded it; the player's own game knows a moment sooner (achievements and finds are
   checked before the tutorial records it in the same save) */
const cuVisited=n=>tutLcOf(n).includes('fxv')||(!!n&&!!S.nation&&n.seed!=null&&n.seed===S.nation.seed&&tutDevGet().includes('x')),cuRenamed=n=>((n&&n.log)||[]).some(l=>l&&l.k==='cur');
ACH_CATS.splice(ACH_CATS.length-1,0,['cur','Currency & finance']);ACH_CAT.cur='Currency & finance';
{const C=(id,t,nm,d,f,u)=>achDef('cur',id,t,nm,d,1,x=>f(x.n)?1:0,{u});
  C('cur-design','b','Legal Tender','Design your national currency on the Customise page.',n=>!!n.cur,'cn-moire');
  C('cur-bureau','b','Bureau de Change','Visit the Foreign Exchange Bureau.',cuVisited,'cn-basket');
  C('cur-rename','b','New Money','Rename your national currency.',cuRenamed,'cn-mosaic');
  C('cur-full','s','Master of the Mint','Give your currency a name or code of your own, and design both its banknote and its coin.',n=>{const c=n.cur||{};return !!((c.nm||c.cd)&&c.note&&c.coin);},'cx-holo');
  C('cur-high','b','Bull Market','See your currency reach its highest value in ninety days.',n=>cuEv(n,l=>l.a==='hi'),'cn-stars');
  C('cur-low','b','Bear Market','See your currency fall to its lowest value in ninety days. It happens to the best of them.',n=>cuEv(n,l=>l.a==='lo'),'cm-black');
  C('cur-trusted','s','In Good Standing','Have your currency classed as Trusted.',n=>cuTrust(n,3),'cs-holed');
  C('cur-top5','s','Blue Chip','Have one of the five most trusted currencies in your region.',cuTop5,'cm-rose');
  C('cur-hightrust','g','Sound Money','Have your currency classed as Highly Trusted.',n=>cuTrust(n,4),'cm-platinum');
  C('cur-top','g','The Gold Standard','Have the most trusted currency in your region.',cuTop1,'cx-gold');
}
{const R=f=>({f:n=>{try{return !!f(n);}catch(e){return false;}}});
  const s={id:'mint',n:'The National Mint',d:'Dies, proofs and ledgers from the nation’s money, kept by the Mint and shown to visitors on Tuesdays.',u:['t-treasurer','cs-octo','cn-filigree'],fx:{culture:1},items:[
    ['mi-proof','The Proof Coin','coin','#C9961A','c','The first coin struck with the new design, polished until the Minister of Finance can straighten their tie in it.','Design your national currency.',R(n=>n.cur)],
    ['mi-ledger','The Bureau’s First Ledger','book','#2E6B5C','c','Page one of the Foreign Exchange Bureau’s rates, ruled by hand. Someone asked for a better rate before the ink was dry.','Visit the Foreign Exchange Bureau.',R(cuVisited)],
    ['mi-specimen','A Specimen Note','ticket','#6A3DB3','u','Overprinted SPECIMEN in red, so that nobody spends it. Somebody once tried, at a bakery, and very nearly managed.','Rename your currency.',R(cuRenamed)],
    ['mi-ingot','The Reserve Ingot','ingot','#B8860B','u','Stamped with the national seal and locked in a vault for confidence. Nobody has seen it since, which is rather the point.','See your currency reach a ninety-day high.',R(n=>cuEv(n,l=>l.a==='hi'))],
    ['mi-seal','The Seal of Confidence','seal','#1D6A5C','r','Pressed on the Bureau’s certificate the day the currency was declared Trusted. Bankers bow slightly as it passes.','Have your currency classed as Trusted.',R(n=>cuTrust(n,3))],
    ['mi-purse','The Merchant’s Purse','purse','#7A3F1D','r','Coins from five neighbours, and a note asking which one to spend first.','Have one of the five most trusted currencies in your region.',R(cuTop5)],
    ['mi-crown','The Gold Standard','crown','#E3B341','l','A crown of the national currency, cast in the metal it is supposed to be as good as. For once, it is.','Have your currency classed as Highly Trusted.',R(n=>cuTrust(n,4))]]};
  COL_SETS.push(s);COL_SET_BY_ID[s.id]=s;s.items=s.items.map(([id,n,g,c,r,l,h,q])=>{const a={id,set:s.id,n,g,c,r,l,h,q};COL_ITEMS.push(a);COL_BY_ID[id]=a;return a;});}


/* a draft left on the Customise page is dropped on leaving it */
go=(f=>function(v){if(v!=='customise')CU.d=null;return f.apply(this,arguments);})(go);


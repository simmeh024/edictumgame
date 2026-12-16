/* ───────── the nation's script: an alphabet of its own (Script Studio) ─────────
   Every nation writes in letters of its own: 36 signs (A–Z, then 0–9) drawn from a seed in one of six families. The
   script is a skin over ordinary words. The record keeps and sends the words as they are typed; the script is only how
   some of them are drawn: under the Overview on the nation page (always), and where the nation turns it on, its name
   under the title, the motto on the arms' scroll and on the banknotes, a line under the signature of its letters, and
   the words of a letter or of a chat line written between [[ and ]]. Every drawing carries the plain words for screen readers and as a
   tooltip, and a moderator reads the letter as it was written. n.scr {s seed, f family, w weight 1–3, sl slant in
   degrees, tm ends, ink, on [where]}; without it a nation has the script its seed gives it. Drawn as SVG paths, so
   nothing is downloaded. */
const SCR_FAM={ang:'Angular',brush:'Brush',wedge:'Wedge',loop:'Loops',dot:'Dots and bars',knot:'Knotwork',ink:'Ink squares',stamp:'Stamped',mod:'Modern',rom:'Roman',chan:'Chancery',mos:'Mosaic',star:'Constellations',blk:'Blackletter',stn:'Stencil',spr:'Sprigs'};
/* a nation that never chose draws its family from the first six, so families added later never change its script */
const SCR_FAM0=['ang','brush','wedge','loop','dot','knot'];
/* the families drawn with a brush (tapered, filled strokes: no ends to choose) */
const SCR_BRF=new Set(['brush','ink','rom','chan','mos','star','blk','stn']);
const SCR_FAM_H={ang:'Straight cuts on a stave, as if carved in wood or stone',brush:'Strokes of a brush, thick in the middle and fine at the ends',wedge:'Wedges pressed into wet clay',loop:'Rings, hooks and curls',dot:'Bars and dots hanging from a line',knot:'Bands that loop and cross, mirrored left and right',ink:'Brush strokes pressed and lifted inside a square, after the ink-brush calligraphy of East Asia. Every sign is invented: none is a real character',stamp:'Bold rings, diamonds, bars and dots, as if pressed onto cloth with a carved stamp, after the stamped and woven cloth of West Africa. Every sign is invented',mod:'One even line, right angles and rounded corners, as on a modern sign or logo',rom:'Capitals as if cut in stone, after the inscriptions of Rome: thick and thin from a chisel-edged brush, serifs, and a dot between the words. Most signs carry a mark of their own: they are signs of your script, not Latin letters',chan:'A flowing hand for decrees and letters: each sign runs into the next, written with a broad nib held at an angle, so the downstrokes swell and the joins are hairlines',mos:'Small square tiles, each laid a little askew, as in the lettering of a Roman mosaic floor',star:'Stars of three sizes joined by fine lines, as on a chart of the night sky: each sign is a small constellation of its own, its brightest star a four-pointed spark',blk:'A dense, upright book hand for charters and decrees, after the black letter of medieval Europe: narrow strokes from a broad nib, broken into diamonds at the head and the foot. Every sign carries a mark of its own: they are signs of your script, not Latin letters',stn:'Heavy strokes cut through a stencil, as on crates and road signs: wherever two strokes meet or a shape closes, a narrow bridge of bare paper holds the stencil together, or its middle would fall out',spr:'A fine stem with leaves, buds and tendrils, as in the margins of an old herbal. The stem is only a stalk: the leaves are what you read, by how many there are, which side they grow on and how high'};
const SCR_TM={round:'Round',flat:'Flat',serif:'Serifs',dot:'Dots'};
const SCR_INK={iron:['Iron gall','#2B2622'],sepia:['Sepia','#6B4423'],oxblood:['Oxblood','#7A1F1F'],royal:['Royal blue','#1F3A7A'],verdigris:['Verdigris','#1F6B5C'],gold:['Gold','#A07818']};
const SCR_ON={title:'Under your name on your nation page',arms:'On the motto scroll of your arms',note:'The motto on your banknotes',sign:'Under your signature in letters'};
const SCR_W=[0,.8,1.25,1.75],SCR_H=14,SCR_SL=14;
const SCR_ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/* which way the words run (dr). Columns need room: the nation page and the Studio set them; a scroll, a banknote, a
   letter or the title keep a line, read from left to right */
const SCR_DIR={ltr:'Left to right',rtl:'Right to left',ttb:'In columns',bou:'Ox-turning'};
const SCR_DIR_H={ltr:'The line starts at the left, as this one does.',rtl:'The line starts at the right; the letters keep their shape.',ttb:'Each word stands in a column, read from the top, and the columns run from right to left. Your nation page and the Studio set your words in columns; the arms, banknotes, letters and the title under your name keep a line.',bou:'Every other word runs back the other way with its letters mirrored, as an ox turns the plough at the end of a furrow.'};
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
  if(Object.prototype.hasOwnProperty.call(SCR_INK,r.ink))o.ink=r.ink;
  const on=Array.isArray(r.on)?[...new Set(r.on.filter(k=>Object.prototype.hasOwnProperty.call(SCR_ON,k)))]:[];if(on.length)o.on=on;
  /* direction; a second family blended in (mx) for a share of the letters (mp); a family for single letters (lf);
     signs drawn by hand (cg) */
  if(['rtl','ttb','bou'].includes(r.dr))o.dr=r.dr;
  if(Object.prototype.hasOwnProperty.call(SCR_FAM,r.mx))o.mx=r.mx;
  if(Number.isInteger(r.mp)&&r.mp>=10&&r.mp<=90&&r.mp%10===0)o.mp=r.mp;
  const per=(x,ok)=>{if(!x||typeof x!=='object'||Array.isArray(x))return null;const q={};for(const [k,v] of Object.entries(x))if(k.length===1&&SCR_ABC.includes(k)&&ok(v))q[k]=v;return Object.keys(q).length?q:null;};
  const lf=per(r.lf,v=>Object.prototype.hasOwnProperty.call(SCR_FAM,v));if(lf)o.lf=lf;
  const cg=per(r.cg,scrCodeOk);if(cg){let tot=0;for(const k of Object.keys(cg)){tot+=cg[k].length;if(tot>SCR_MAX.all)delete cg[k];}if(Object.keys(cg).length)o.cg=cg;}
  return Object.keys(o).length?o:null;
}
/* the script a nation writes in: its own choice over what its seed gives it */
function scrDef(n){const k=String(n&&(n.seed||n.name)||'x'),fk=SCR_FAM0;return {s:hash('scr:'+k),f:fk[hash('scrf:'+k)%fk.length],w:2,sl:0,tm:'round',ink:'',on:[],dr:'ltr',mx:'',mp:30,lf:{},cg:{}};}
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
  }
};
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
function scrGlyphs(s,f){
  const key=s+':'+f;let v=SCR_MEMO.get(key);if(v)return v;
  const r=rng(hash('scr-g:'+key)),gen=SCR_GEN[f]||SCR_GEN.ang,seen=new Set();v=[];
  for(let i=0;i<SCR_ABC.length;i++){
    let g=null;for(let t=0;t<40;t++){g=gen(r);const k=scrGSig(g);if(!seen.has(k)){seen.add(k);break;}}
    scrBox(g);if(g.jn){g.x0=0;g.w=10;}v.push(g);
  }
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
/* the family a letter is drawn from: its own (lf), else the blended family for its share of the letters, else the
   alphabet's; 'own' for a sign drawn by hand */
function scrFamOf(sp,c){
  if(sp.cg&&sp.cg[c])return 'own';if(sp.lf&&SCR_FAM[sp.lf[c]])return sp.lf[c];
  const mx=sp.mx&&sp.mx!==sp.f&&SCR_FAM[sp.mx]?sp.mx:'';return mx&&hash('scr-mix:'+sp.s+':'+c)%100<(sp.mp||30)?mx:sp.f;
}
/* the 36 signs as this nation writes them */
const SCR_SET=new Map();
function scrSet(sp){
  const key=JSON.stringify([sp.s,sp.f,sp.mx&&sp.mx!==sp.f?sp.mx:'',sp.mp||30,sp.lf||{},sp.cg||{}]);let v=SCR_SET.get(key);if(v)return v;
  v=[...SCR_ABC].map((c,i)=>{const f=scrFamOf(sp,c);return f==='own'?scrCustom(sp.cg[c]):scrGlyphs(sp.s,f)[i];});
  SCR_SET.set(key,v);if(SCR_SET.size>60)SCR_SET.delete(SCR_SET.keys().next().value);return v;
}
/* a glyph turned left for right, within its own width (the ox-turning words) */
const SCR_MIR=new WeakMap();
function scrMirror(g){
  let m=SCR_MIR.get(g);if(m)return m;const X=x=>Math.round((2*g.x0+g.w-x)*100)/100,P=q=>[X(q[0]),q[1]];
  m=Object.assign({},g,{S:(g.S||[]).map(t=>Object.assign({},t,{p:t.p.map(P)})),F:(g.F||[]).map(q=>q.map(P)),D:(g.D||[]).map(([c,r])=>[P(c),r]),T:(g.T||[]).map(([c,a])=>[P(c),-a])});SCR_MIR.set(g,m);return m;
}
/* the words as letters of the script: accents fall off, case is one, letters it has no sign for are left out */
const SCR_FOLD={'ß':'SS','Æ':'AE','Œ':'OE','Ø':'O','Ł':'L','Đ':'D','Þ':'TH','Ð':'D','Ħ':'H','Ŋ':'NG'};
function scrChars(t){
  const s=String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[ßÆŒØŁĐÞÐĦŊ]/g,c=>SCR_FOLD[c]||c);
  const out=[];for(const c of s){if(/\s/.test(c)){if(out.length&&out[out.length-1]!==' ')out.push(' ');}else if(SCR_ABC.includes(c)||SCR_PUNCT[c])out.push(c);}
  while(out[out.length-1]===' ')out.pop();return out;
}
/* letters set in a line: each glyph with where it starts (x; y in columns), the words, and the size of the whole.
   o.v: columns are allowed here (else writing in columns keeps a line, left to right); o.wi: the number of the first
   word, so ox-turning alternates when a line is drawn a word at a time */
function scrLay(sp,t,o){
  o=o||{};const G=scrSet(sp),dr=sp.dr==='ttb'&&!o.v?'ltr':(sp.dr||'ltr'),wt=SCR_W[sp.w||2],gap=sp.f==='dot'?1.6:2.4+wt*.6,sw=sp.f==='dot'?4:6,words=[],items=[];let word=[];
  for(const c of scrChars(t)){
    if(c===' '){if(word.length){words.push(word);word=[];}continue;}
    word.push({g:SCR_PUNCT[c]?Object.assign({x0:0},SCR_PUNCT[c]):G[SCR_ABC.indexOf(c)],c,x:0,y:0});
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
  return {items,words,w:W,h:SCR_H,v:0};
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
/* one glyph as path data at x0: strokes (drawn with the pen) and fills (wedge heads, dots, brush strokes, end dots) */
function scrPaths(g,ox,sp){
  const f=v=>Math.round(v*100)/100,X=x=>f(x+ox),w=SCR_W[sp.w||2];let st='',fl='';
  const dot=(x,y,r)=>`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2*r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2*r)} 0Z`;
  for(const s of g.S||[]){
    const p=s.p.map(q=>[q[0]+ox,q[1]]);
    if(g.br||s.br){const pts=s.z?scrSampleZ(p,8,s.sm):s.sm||g.br&&!g.nib?scrSample(p,8):scrSampleL(p,8),n=pts.length,L=[],R=[],pf=s.pf||0,k=g.br?(g.nk||(s.pf?.8:.75)):(.42+.18*w)/w*(s.wm||1),D=[];
      for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=i/(n-1),h=w*k*(g.nib?.16+.84*Math.abs(Math.sin(Math.atan2(dy,dx)+g.nib)):SCR_PF[pf](t));D.push([dx/l,dy/l,h]);L.push([pts[i][0]-dy/l*h,pts[i][1]+dx/l*h]);R.push([pts[i][0]+dy/l*h,pts[i][1]-dx/l*h]);}
      /* an even brush ends round: half a circle from one side to the other, out past the end */
      const cap=(c,dx,dy,h)=>{const o=[];for(let a=1;a<8;a++){const th=a/8*Math.PI,cs=Math.cos(th),sn=Math.sin(th);o.push([c[0]+h*(-dy*cs+dx*sn),c[1]+h*(dx*cs+dy*sn)]);}return o;};
      const rd=!s.z&&pf===4&&!g.br,e1=rd?cap(pts[n-1],D[n-1][0],D[n-1][1],D[n-1][2]):[],e0=rd?cap(pts[0],-D[0][0],-D[0][1],D[0][2]):[];
      fl+='M'+L.concat(e1,R.reverse(),e0).map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z';continue;}
    st+=s.sm?scrSmooth(p,s.z):'M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L')+(s.z?'Z':'');
    if(!s.z&&(sp.tm==='serif'||sp.tm==='dot'))for(const [a,b] of [[p[0],p[1]],[p[p.length-1],p[p.length-2]]]){
      if(sp.tm==='dot'){fl+=dot(a[0],a[1],w*.85);continue;}
      const dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1,k=.8+w*.25;st+=`M${f(a[0]-dy/l*k)} ${f(a[1]+dx/l*k)}L${f(a[0]+dy/l*k)} ${f(a[1]-dx/l*k)}`;
    }
  }
  for(const q of g.F||[])fl+='M'+q.map(v=>X(v[0])+' '+f(v[1])).join('L')+'Z';
  for(const [c,r] of g.D||[])fl+=dot(c[0]+ox,c[1],r*(.7+w*.25));
  for(const [c,a] of g.T||[]){const hs=.78+.2*w,th=a*Math.PI/180,cs=Math.cos(th)*hs,sn=Math.sin(th)*hs,x=c[0]+ox,y=c[1];fl+=`M${f(x-cs+sn)} ${f(y-sn-cs)}L${f(x+cs+sn)} ${f(y+sn-cs)}L${f(x+cs-sn)} ${f(y+sn+cs)}L${f(x-cs-sn)} ${f(y-sn+cs)}Z`;}
  return {st,fl};
}
/* the Roman dot between words: a small diamond at mid-height */
function scrPoint(x,sp){const h=.55+.18*SCR_W[sp.w||2],r=v=>Math.round(v*100)/100;return `M${r(x)} ${r(7-h)}L${r(x+h)} 7L${r(x)} ${r(7+h)}L${r(x-h)} 7Z`;}
/* the slant as a shift of the top of the line, in glyph units */
const scrSk=sp=>Math.round(Math.tan((sp.sl||0)*Math.PI/180)*SCR_H*100)/100;
/* the letters of a laid-out line as one group: a path for the pen, a path for what is filled; the dot family's
   headline runs over each word. In columns each letter is its own group, so the slant leans the letter, not the column */
function scrInner(sp,L){
  const r=v=>Math.round(v*100)/100,sk=scrSk(sp),att=`stroke="currentColor" fill="none" stroke-width="${SCR_W[sp.w||2]}" stroke-linecap="${sp.tm==='flat'?'butt':'round'}" stroke-linejoin="round"`,P=(st,fl)=>`${st?`<path d="${st}"/>`:''}${fl?`<path d="${fl}" fill="currentColor" stroke="none"/>`:''}`;
  if(L.v)return `<g ${att}>${L.items.map(it=>{const p=scrPaths(it.g,it.x,sp);return `<g transform="translate(${sk} ${r(it.y)})${sk?` skewX(${-sp.sl})`:''}">${P(p.st,p.fl)}</g>`;}).join('')}</g>`;
  let st='',fl='';for(const it of L.items){const p=scrPaths(it.g,it.x,sp);st+=p.st;fl+=p.fl;}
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
/* the script along a curve (the arms' motto scroll): P is a quadratic Bézier through the middle of the band */
function scrCurve(sp,t,P,h,mw,ink){
  const L=scrLay(sp,t);if(!L.items.length)return '';
  const B=u=>[0,1].map(i=>(1-u)*(1-u)*P[0][i]+2*(1-u)*u*P[1][i]+u*u*P[2][i]),N=64,pts=[B(0)],len=[0];
  for(let i=1;i<=N;i++){pts.push(B(i/N));len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));}
  let k=h/SCR_H;if(L.w*k>mw)k=mw/L.w;const s0=(len[N]-L.w*k)/2,r=v=>Math.round(v*100)/100;
  const at=s=>{let i=1;while(i<N&&len[i]<s)i++;const f=(s-len[i-1])/((len[i]-len[i-1])||1),a=pts[i-1],b=pts[i];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI];};
  let out='';
  for(const it of L.items){const c=it.x+(it.g.x0||0)+it.g.w/2,[x,y,a]=at(s0+c*k),p=scrPaths(it.g,it.x,sp);
    out+=`<g transform="translate(${r(x)} ${r(y)}) rotate(${r(a)}) scale(${Math.round(k*1000)/1000})${sp.sl?` skewX(${-sp.sl})`:''} translate(${r(-c)} ${-SCR_H/2})">${p.st?`<path d="${p.st}"/>`:''}${p.fl?`<path d="${p.fl}" fill="currentColor" stroke="none"/>`:''}</g>`;}
  return `<g class="scr-cv" aria-hidden="true"${ink?` style="color:${ink}"`:''} stroke="currentColor" fill="none" stroke-width="${SCR_W[sp.w||2]}" stroke-linecap="${sp.tm==='flat'?'butt':'round'}" stroke-linejoin="round">${out}</g>`;
}
/* the Script Studio draws its previews with the draft: while SCR_OVR is set, that nation writes in it everywhere */
let SCR_OVR=null;
function scrWith(n,sp,f){const was=SCR_OVR;SCR_OVR={n,sp};try{return f();}finally{SCR_OVR=was;}}
/* the nation's script where it has it turned on (k), or null */
function scrFor(n,k){try{if(!n||n.npc&&k!=='page')return null;const sp=SCR_OVR&&SCR_OVR.n===n?SCR_OVR.sp:scrOf(n);return k==='page'||sp.on.includes(k)?sp:null;}catch(e){return null;}}
const scrInk=sp=>sp&&SCR_INK[sp.ink]?SCR_INK[sp.ink][1]:'';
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
/* the key: every sign over its letter; in the Studio (ed) each is a button that opens the letter */
function scrKey(sp,cls,ed){
  const ink=scrInk(sp);
  return `<div class="scr-keys${cls?' '+cls:''}${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''}>${[...SCR_ABC].map(c=>{const g=scrSVG(sp,c,{label:''}),f=scrFamOf(sp,c),mk=f==='own'?' own':f!==sp.f?' fam':'';
    return ed?`<button type="button" class="scr-k${mk}${SCS.ed&&SCS.ed.c===c?' on':''}" data-scs="ed" data-v="${c}" aria-label="${c}, ${f==='own'?'drawn by hand':'from '+SCR_FAM[f]}: change it">${g}<b>${c}</b></button>`:`<span class="scr-k${mk}">${g}<b>${c}</b></span>`;}).join('')}</div>`;
}
const scrFamLine=sp=>{const own=Object.keys(sp.cg||{}).length,lf=Object.keys(sp.lf||{}).length,mx=sp.mx&&sp.mx!==sp.f?`, with ${sp.mp||30}% ${SCR_FAM[sp.mx]}`:'';
  return `${SCR_FAM[sp.f]}${mx}${sp.w===1?', fine':sp.w===3?', bold':''}${sp.sl>0?', leaning forward':sp.sl<0?', leaning back':''}${sp.dr&&sp.dr!=='ltr'?', '+SCR_DIR[sp.dr].toLowerCase():''}${lf?`, ${lf} ${lf===1?'letter':'letters'} from other families`:''}${own?`, ${own} drawn by hand`:''}`;};

/* ── where it is seen ── */
/* the nation page, under the Overview (every nation; your own with the way into the Studio) */
function scrCard(x){
  try{
    const n=x&&x.n;if(!n)return '';const sp=scrFor(n,'page'),me=!!x.me;if(!sp)return '';
    return `<div class="scr-card" id="scr-card"><h3 class="scr-h">${me?'Our script':'The script of '+esc(n.name)}</h3>
      <p class="scr-row">${scrLine(n,n.name,{sp,cls:'scr-big',v:1})}<span class="scr-pl">${esc(n.name)}</span></p>
      ${n.motto?`<p class="scr-row">${scrLine(n,n.motto,{sp,v:1})}<span class="scr-pl">“${esc(n.motto)}”</span></p>`:''}
      <details class="scr-keyd"${S.scrKey?' open':''}><summary>${me?'The key to our letters':'The key to their letters'}</summary>${S.scrKey?scrKey(sp):''}</details>
      <p class="hint scr-fam">${esc(scrFamLine(sp))}. ${me?(n.scr?'Designed in the Script Studio.':'Drawn from your nation’s seed: make it yours in the Script Studio.'):'Each nation writes in letters of its own.'}</p>
      ${me?`<div class="row scr-acts"><button type="button" class="btn ghost small" data-scs="open">Design in the Script Studio</button><button type="button" class="btn ghost small" data-scs="open" data-v="charter">Charter card</button></div>`:''}</div>`;
  }catch(e){return '';}
}
/* the key (36 letters, each a drawing) is drawn only once it is opened (Nation page speed, 30 Nov 2026): folded, it was
   drawn on every draw of the page for nobody to see */
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('scr-keyd')){S.scrKey=d.open;if(d.open&&!d.querySelector('.scr-k'))render();}},true);
/* under the nation's name at the top of its page */
function scrHero(n){const sp=scrFor(n,'title');return sp?`<p class="hero-scr">${scrLine(n,n.name,{sp,label:n.name+', in its own script'})}</p>`:'';}
/* the motto on a banknote, where it would be printed (x, foot, height, width, the note's ink) */
function scrNoteMotto(n,t,x,y,h,mw,ink){const sp=scrFor(n,'note');if(!sp)return '';try{return `<g><title>${esc('“'+t+'”')}</title>${scrRow(sp,t,x,y,h,mw,ink)}</g>`;}catch(e){return '';}}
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
  return `<div class="cu-st-open cz-st-top scr-cz-top"><button type="button" class="btn" data-scs="open">Design your script in the Script Studio</button>${s}<span class="hint">An alphabet of your own for your name, your motto and your letters: six families of signs, the pen, the ink, and where it is shown. Your words stay as you write them; only how they are drawn changes.</span></div>`;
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

/* ── the charter card: the nation's letters on one sheet, to keep or share ── */
function scrCharterSVG(n,sp){
  const ink=scrInk(sp)||'#2B2622',br='#6B4423',dk='#2B1F10',W=1080,H=1350,name=String(n.name||''),fz=Math.min(50,Math.round(1700/Math.max(12,name.length+14))),motto=String(n.motto||'');
  let flag='';try{flag=cuNest(flagSVG(n.flag,''),450,64,180,120);}catch(e){}
  const keys=[...SCR_ABC].map((c,i)=>{const cx=100+(i%9)*110,y=760+Math.floor(i/9)*122;return `<rect x="${cx-46}" y="${y-8}" width="92" height="106" rx="8" fill="#FBF4E2" stroke="#D9C69C"/>${scrRow(sp,c,cx,y+64,52,74,ink)}<text x="${cx}" y="${y+90}" text-anchor="middle" font-family="Georgia,serif" font-size="20" style="font-variant-numeric:lining-nums" fill="${br}">${c}</text>`;}).join('');
  let when='';try{when=`${annoOf(n)} · ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}`;}catch(e){}
  return `<svg xmlns="http://www.w3.org/2000/svg" class="scr-charter" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc('The charter of letters of '+name)}">
<rect width="${W}" height="${H}" fill="#F3E7C9"/><rect x="28" y="28" width="${W-56}" height="${H-56}" fill="none" stroke="${br}" stroke-width="4"/><rect x="42" y="42" width="${W-84}" height="${H-84}" fill="none" stroke="${br}" stroke-width="1.5"/>
${[[42,42],[W-42,42],[42,H-42],[W-42,H-42]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="${br}"/>`).join('')}
${flag}<text x="${W/2}" y="250" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="7" fill="${br}">CHARTER OF LETTERS</text>
<text x="${W/2}" y="${300+fz*.2}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="${fz}" fill="${dk}">${esc('The script of '+name)}</text>
${scrRow(sp,name,W/2,440,72,900,ink)}
${motto?`${scrRow(sp,motto,W/2,545,42,900,ink)}<text x="${W/2}" y="598" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="26" fill="${dk}">${esc('“'+motto.slice(0,70)+'”')}</text>`:''}
<path d="M140 650H${W-140}" stroke="${br}" stroke-width="1.5"/><text x="${W/2}" y="712" text-anchor="middle" font-family="Georgia,serif" font-size="20" letter-spacing="6" fill="${br}">THE KEY</text>
${keys}
<text x="${W/2}" y="1262" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="24" fill="${dk}">${esc('Given at '+(n.capital||name)+(when?', '+when:''))}</text>
<text x="${W/2}" y="1300" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="4" fill="${br}">${esc(SCR_FAM[sp.f].toUpperCase())} · EDICTUMGAME.COM</text></svg>`;
}
const scrSlug=n=>String(n&&n.name||'nation').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'nation';
function scrCharterBlob(n,sp){
  return new Promise(ok=>{
    const svg=scrCharterSVG(n,sp),img=new Image(),u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    img.onload=()=>{try{const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;cv.getContext('2d').drawImage(img,0,0);URL.revokeObjectURL(u);cv.toBlob(b=>ok(b),'image/png');}catch(e){ok(null);}};
    img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;
  });
}
async function scrCharterOut(share){
  const n=S.nation;if(!n)return;const sp=SCS.on&&SCS.d?SCS.d:scrOf(n),b=await scrCharterBlob(n,sp);
  if(!b){toast('The picture could not be made in this browser.');return;}
  const file=scrSlug(n)+'-script-charter.png';
  if(share){try{const f=new File([b],file,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'The script of '+n.name,text:n.name+' writes in letters of its own · edictumgame.com'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
    toast('This browser cannot share pictures, so the charter is saved instead.');}
  cstDown(b,file);toast('The charter card is saved as a picture.');
}

/* ── the Script Studio: the script on one screen, over the page ── */
const SCS={on:false,d:null,hist:[],fut:[],tab:'style',see:'key',try:'',opener:null,ed:null};
const SCS_SEE={key:'The key',title:'Nation page',arms:'Arms',note:'Banknote',letter:'Letter',charter:'Charter card'};
const SCS_TABS={style:'Alphabet',pen:'Pen and ink',one:'One letter'};
const scsN=()=>S.nation;
const scsDraft=n=>JSON.parse(JSON.stringify(scrOf(n)));
function scsDirty(){const n=scsN();return !!(SCS.d&&n&&JSON.stringify(scrClean(SCS.d))!==JSON.stringify(scrClean(scrOf(n))));}
function scsOpen(see){
  const n=scsN();if(!n)return;Object.assign(SCS,{on:true,d:scsDraft(n),hist:[],fut:[],see:SCS_SEE[see]?see:'key',opener:document.activeElement,ed:null});
  let el=document.getElementById('sc-st');if(!el){el=document.createElement('div');el.id='sc-st';el.className='cst scst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Script Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');scsPaint();requestAnimationFrame(()=>{const b=document.getElementById('scs-close');if(b)b.focus({preventScroll:true});});
}
function scsClose(){const lost=scsDirty();SCS.on=false;const el=document.getElementById('sc-st');if(el){el.hidden=true;el.innerHTML='';}document.documentElement.classList.remove('cst-on');render();if(lost)toast('Closed. Your unsaved script is kept on this device: open the Script Studio to go on.');const o=SCS.opener;if(o&&o.isConnected)o.focus({preventScroll:true});}
function scsDo(label,f){SCS.hist.push({l:label,d:JSON.stringify(SCS.d)});if(SCS.hist.length>40)SCS.hist.shift();SCS.fut=[];f(SCS.d);}
function scsUndo(){const h=SCS.hist.pop();if(!h)return;SCS.fut.push({l:h.l,d:JSON.stringify(SCS.d)});SCS.d=JSON.parse(h.d);scsPaint();}
function scsRedo(){const h=SCS.fut.pop();if(!h)return;SCS.hist.push({l:h.l,d:JSON.stringify(SCS.d)});SCS.d=JSON.parse(h.d);scsPaint();}
function scsSave(){
  const n=scsN(),v=scrClean(SCS.d);if(!n||!v)return;if(!scsDirty()&&n.scr){toast('Your script is already saved as it is here.');return;}
  const m=clone(n);m.scr=v;commit(m);if(!S.nation||JSON.stringify(S.nation.scr)!==JSON.stringify(v)){toast('Your script could not be saved here.');return;}SCS.hist=[];SCS.fut=[];toast('Your script is saved.');scsPaint();
}
function scsBar(){
  const b=(k,l,t,dis,id)=>`<button type="button" class="cst-b"${id?` id="${id}"`:''} data-scs="${k}"${t?` title="${esc(t)}"`:''}${dis?' disabled':''}>${l}</button>`;
  return `<div class="cst-bar"><h2 class="cst-h">Script Studio</h2>
  <div class="cst-g">${b('undo','↶ Undo','Undo (Ctrl+Z)',!SCS.hist.length)}${b('redo','↷ Redo','Redo (Ctrl+Y)',!SCS.fut.length)}</div>
  <div class="cst-g">${b('new','🎲 New letters','Draw a new alphabet in the same family')}</div><span class="cst-sp"></span>
  <div class="cst-g">${b('png','Charter card','Save the charter card as a picture')}</div>
  <div class="cst-g">${b('discard','Discard','',!scsDirty())}<button type="button" class="cst-b cst-pri" id="scs-save" data-scs="save">Save script</button><button type="button" class="cst-b" id="scs-close" data-scs="close" aria-label="Close the Script Studio">✕</button></div></div>`;
}
function scsLeft(n,d){
  return `<div class="cst-ph">Where it shows</div><div class="scs-on">
    <p class="scs-al">${CZ_TICK||'✓'} Your nation page, under the Overview: always</p>
    ${Object.entries(SCR_ON).map(([k,l])=>`<label class="scs-ck"><input type="checkbox" data-scs-on="${k}"${d.on.includes(k)?' checked':''}> ${esc(l)}</label>`).join('')}
    <p class="hint">Letters and chat lines you write can also hold words in your script: choose them and press the script button beside the box (in the chat it may be in the + menu), or put them between [[ and ]].</p>
    <p class="hint">Click a letter in the key to give it a sign from another family, or to draw it yourself.</p></div>
    <div class="cst-ph">Try a line</div><div class="cst-insp"><input class="input" id="scs-try" data-scs-in="try" maxlength="60" value="${esc(SCS.try)}" placeholder="Type anything" autocomplete="off"></div>`;
}
function scsNote(n,d){try{const c=cuOf(n);return scrWith(n,{...d,on:Object.keys(SCR_ON)},()=>cuNoteSVG(n,Object.assign({},c,{mo:c.mo||n.motto||'Our motto'}),{nocache:1,cls:'scs-note'}));}catch(e){return '';}}
function scsArms(n,d){try{const a=Object.assign({},cz(n).a||czDefaultArms(n,1),{m:1});return czArmsSVG(a,{full:1,motto:a.mt||n.motto||'Our motto',label:'Coat of arms of '+n.name,cls:'scs-arms',scr:{...d,on:['arms']}});}catch(e){return '';}}
function scsLetter(n,d){
  let P={lp:'',ls:'',lg:''};try{const c=cz(n);P={lp:c.lp&&c.lp!=='lp-plain'?c.lp:'',ls:c.ls||'',lg:c.lg||''};}catch(e){}
  const who=String(n.ruler||'').trim()||n.name,sig=scrLine(n,who,{sp:d,label:who});
  return `<div class="scs-letter"><div class="bub mine ${lpClass(P.lp)}"${lpGlyph(P.lp)}><p>To our neighbours, greetings. We write with news of the harvest, and one line in our own hand:</p><p>${scrLine(n,'Long may our friendship last',{sp:d,cls:'scr-seal-l'})}</p>${dmSignN(n,P.lg)}<span class="dm-scr-sig">${sig}</span>${dmWaxN(n,P.ls)}<span class="bub-t">just now</span></div></div>`;
}
function scsStage(n,d){
  const see=SCS.see;let main='';
  if(see==='key')main=`<div class="scs-sheet">${scrLine(n,n.name,{sp:d,cls:'scr-big',v:1})}<span class="scr-pl">${esc(n.name)}</span>${n.motto?`${scrLine(n,n.motto,{sp:d,v:1})}<span class="scr-pl">“${esc(n.motto)}”</span>`:''}${SCS.try.trim()?`${scrLine(n,SCS.try,{sp:d,v:1})}<span class="scr-pl">${esc(SCS.try)}</span>`:''}${scrKey(d,'scs-key',1)}<p class="hint">Click a letter to change it.</p></div>`;
  else if(see==='edit'&&SCS.ed)main=scsGrid(n,d);
  else if(see==='title')main=`<div class="scs-sheet scs-hero"><p class="hero-pre">The ${esc(n.pretitle||'Nation')} of</p><p class="hero-name">${esc(n.name)}</p><p class="hero-scr">${scrLine(n,n.name,{sp:d})}</p>${n.motto?`<p class="hero-motto">“${esc(n.motto)}”</p>`:''}</div>`;
  else if(see==='arms')main=`<div class="scs-fig">${scsArms(n,d)}</div>`;
  else if(see==='note')main=`<div class="scs-fig scs-fig-w">${scsNote(n,d)}</div>`;
  else if(see==='letter')main=scsLetter(n,d);
  else main=`<div class="scs-fig scs-fig-c">${scrCharterSVG(n,d)}</div><div class="row scs-ch-acts"><button type="button" class="btn" data-scs="png">Save picture</button><button type="button" class="btn ghost" data-scs="share">Share…</button></div>`;
  return `<div class="cst-cv scs-cv" id="scs-cv" data-scs-see="${see}">${main}</div><p class="scs-line"><span class="hint">Script</span> ${esc(scrFamLine(d))}${scsDirty()?' · <i class="cst-ovr">not saved yet</i>':''}</p>
  <div class="cst-hist" aria-label="History"><span class="hint">History</span>${SCS.hist.length?SCS.hist.map((h,i)=>`<button type="button" class="cst-b" data-scs="jump" data-i="${i}">${esc(h.l)}</button>`).join(''):'<span class="hint">Your changes will be listed here; click one to go back to before it.</span>'}</div>`;
}
function scsRight(n,d){
  const tab=SCS.tab,sample=(String(n.name||'').replace(/[^A-Za-z]/g,'')+'ABC').slice(0,4);let b='';
  if(tab==='style')b=`<div class="scs-fams">${Object.keys(SCR_FAM).map(f=>`<button type="button" class="scs-fam${d.f===f?' on':''}" data-scs="set" data-f="f" data-v="${f}" aria-pressed="${d.f===f}" title="${esc(SCR_FAM_H[f])}">${scrSVG({...d,f},sample,{label:''})}<span>${esc(SCR_FAM[f])}</span></button>`).join('')}</div>
    <p class="hint">${esc(SCR_FAM_H[d.f])}. 🎲 New letters draws another alphabet in this family; your words stay the same, and so do letters you drew yourself.</p>
    ${scsBlend(d)}
    <div class="cst-row"><span class="cst-lab">Direction <b>${esc(SCR_DIR[d.dr||'ltr'])}</b></span><div class="cst-seg">${Object.entries(SCR_DIR).map(([k,l])=>`<button type="button" class="cst-b${(d.dr||'ltr')===k?' on':''}" data-scs="set" data-f="dr" data-v="${k}" aria-pressed="${(d.dr||'ltr')===k}">${esc(l)}</button>`).join('')}</div></div>
    <p class="hint">${esc(SCR_DIR_H[d.dr||'ltr'])}</p>`;
  else if(tab==='one')b=scsOne(n,d);
  else{const seg=(lab,f,opts)=>`<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v,l])=>`<button type="button" class="cst-b${String(d[f])===String(v)?' on':''}" data-scs="set" data-f="${f}" data-v="${v}" aria-pressed="${String(d[f])===String(v)}">${esc(l)}</button>`).join('')}</div></div>`;
    b=`${seg('Weight','w',[[1,'Fine'],[2,'Medium'],[3,'Bold']])}
    <div class="cst-row"><label class="cst-lab" for="scs-sl">Slant <b>${d.sl?Math.abs(d.sl)+'° '+(d.sl>0?'forward':'back'):'upright'}</b></label><input type="range" id="scs-sl" data-scs-in="sl" min="${-SCR_SL}" max="${SCR_SL}" step="1" value="${d.sl||0}"></div>
    ${SCR_BRF.has(d.f)?'<p class="hint">This family makes its own ends (the brush, the chisel, the nib, the tiles, the stars or the stencil): there are none to choose.</p>':seg('Ends of the strokes','tm',Object.entries(SCR_TM))}
    <div class="cst-row"><span class="cst-lab">Ink <b>${esc(d.ink&&SCR_INK[d.ink]?SCR_INK[d.ink][0]:'The page’s own')}</b></span><div class="cst-sws"><button type="button" class="cst-sw scs-sw0${d.ink?'':' on'}" data-scs="set" data-f="ink" data-v="" aria-pressed="${!d.ink}" title="The page’s own ink" aria-label="The page’s own ink"></button>${Object.entries(SCR_INK).map(([k,[l,c]])=>`<button type="button" class="cst-sw${d.ink===k?' on':''}" style="background:${c}" data-scs="set" data-f="ink" data-v="${k}" aria-pressed="${d.ink===k}" title="${esc(l)}" aria-label="${esc(l)}"></button>`).join('')}</div></div>
    <p class="hint">The ink is lightened on a dark screen so the letters stay readable; the charter card prints it as chosen.</p>`;}
  return `<div class="cst-tabs" role="tablist">${Object.entries(SCS_TABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-scs="tab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
}
function scsFilm(n,d){
  const sm=t=>scrSVG(d,t,{label:''}),card={key:sm('ABC'),title:sm(String(n.name||'').split(/\s+/)[0]||'Name'),arms:'<span class="scs-fi" aria-hidden="true">⛨</span>',note:'<span class="scs-fi" aria-hidden="true">▭</span>',letter:'<span class="scs-fi" aria-hidden="true">✉</span>',charter:'<span class="scs-fi" aria-hidden="true">📜</span>'};
  return `<span class="cst-film-l">See it</span>${Object.entries(SCS_SEE).map(([k,l])=>`<button type="button" class="cst-card scs-use${SCS.see===k?' on':''}${scrInk(d)?' scr-ink':''}"${scrInk(d)?` style="--scr-ink:${scrInk(d)}"`:''} data-scs="see" data-v="${k}" aria-pressed="${SCS.see===k}">${card[k]}<span>${esc(l)}</span></button>`).join('')}`;
}
/* the Alphabet tab: a second family for a share of the letters */
function scsBlend(d){
  const mx=d.mx&&d.mx!==d.f?d.mx:'';
  return `<div class="cst-row"><span class="cst-lab">Blend in a second family <b>${esc(mx?SCR_FAM[mx]:'none')}</b></span><div class="cst-seg">${[['','None'],...Object.entries(SCR_FAM).filter(([k])=>k!==d.f)].map(([k,l])=>`<button type="button" class="cst-b${mx===k?' on':''}" data-scs="set" data-f="mx" data-v="${k}" aria-pressed="${mx===k}">${esc(l)}</button>`).join('')}</div></div>
  ${mx?`<div class="cst-row"><label class="cst-lab" for="scs-mp">Its share of the letters <b>${d.mp||30}%</b></label><input type="range" id="scs-mp" data-scs-in="mp" min="10" max="90" step="10" value="${d.mp||30}"></div>`:''}`;
}
/* the One letter tab: where the letter's sign comes from, and the tools to draw it. The stroke settings change the stroke
   chosen on the grid, or, with none chosen, the next one drawn */
const SCS_GD={coarse:[2.5,2,'Coarse'],fine:[1,1,'Fine'],finer:[.5,.5,'Finest']};
const SCS_TF={sans:"'Hiragino Sans','Yu Gothic','Noto Sans CJK JP','Noto Sans JP','Microsoft YaHei','Malgun Gothic',sans-serif",serif:"'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP','SimSun','Batang',serif"};
const scsEdNew=(c,E)=>({c,tool:E?E.tool:'draw',cur:null,sel:null,gd:E?E.gd:'fine',kx:E?E.kx:5,ky:E?E.ky:7,pen:E?E.pen:{c:'c',b:'1',w:'2',dz:'2'},tr:E?E.tr:'',tf:E?E.tf:'sans'});
function scsOne(n,d){
  const E=SCS.ed;if(!E)return '<p class="hint">Click a letter in the key to give it a sign from another family, or to draw it yourself.</p>';
  const c=E.c,i=SCR_ABC.indexOf(c),from=scrFamOf(d,c),pick=(d.cg||{})[c]?'own':(d.lf||{})[c]||'',G=scrSet(d),sig=scrGSig(G[i]),dup=[...SCR_ABC].filter((x,j)=>j!==i&&scrGSig(G[j])===sig);
  const nx=k=>SCR_ABC[(i+k+36)%36],m=scsModel(),sel=E.sel&&m.st[E.sel.s]?m.st[E.sel.s]:null,st=E.cur||sel||E.pen;
  const opt=(k,l,g)=>`<button type="button" class="scs-lf${pick===k?' on':''}" data-scs="lfam" data-v="${k}" aria-pressed="${pick===k}">${g}<span>${esc(l)}</span></button>`;
  const seg=(a,cur,opts,dis)=>`<div class="cst-seg">${opts.map(([v,l])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}" data-scs="${a}" data-v="${v}" aria-pressed="${String(cur)===String(v)}"${dis?' disabled':''}>${esc(l)}</button>`).join('')}</div>`;
  const which=E.cur?'The stroke being drawn':sel?`Stroke ${E.sel.s+1} of ${m.st.length}, chosen on the grid`:'The next stroke';
  return `<div class="scs-lh"><button type="button" class="cst-b" data-scs="step" data-d="-1" aria-label="The letter before, ${nx(-1)}">← ${nx(-1)}</button><span class="scs-lc">${c}</span><button type="button" class="cst-b" data-scs="step" data-d="1" aria-label="The next letter, ${nx(1)}">${nx(1)} →</button></div>
    <p class="hint scs-lfrom">${from==='own'?'Drawn by hand.':`From ${esc(SCR_FAM[from])}${pick?'':from===d.f?', as the alphabet draws it':', the blended family'}.`}</p>
    <div class="cst-row"><span class="cst-lab">Take its sign from</span><div class="scs-lfs">${opt('','The alphabet’s',scrSVG({...d,cg:{},lf:{}},c,{label:''}))}${Object.keys(SCR_FAM).map(f=>opt(f,SCR_FAM[f],scrSVG({...d,cg:{},lf:{[c]:f}},c,{label:''}))).join('')}</div></div>
    <div class="cst-row"><span class="cst-lab">Draw it yourself <b>${m.st.length} of ${SCR_MAX.st} strokes · ${m.dt.length} of ${SCR_MAX.dt} dots</b></span>${seg('tool',E.tool,[['draw','Strokes'],['dot','Dots']])}</div>
    <div class="cst-row"><span class="cst-lab">Grid</span>${seg('gd',E.gd,Object.entries(SCS_GD).map(([k,v])=>[k,v[2]]))}</div>
    ${E.tool==='dot'?`<div class="cst-row"><span class="cst-lab">Size of the next dot</span>${seg('pz',E.pen.dz,[['1','Small'],['2','Medium'],['3','Large']])}</div><p class="hint">Click a point to put a dot there, or click a dot to take it off.</p>`
    :`<div class="scs-stroke"><p class="cst-lab scs-which">${which}</p>
      <div class="cst-row"><span class="cst-lab">Shape</span>${seg('pc',st.c,[['s','Straight'],['c','Curve']])}</div>
      <div class="cst-row"><span class="cst-lab">Brush</span>${seg('pb',st.b,Object.entries(SCR_BRUSH))}</div>
      <div class="cst-row"><span class="cst-lab">Width${st.b==='0'?' <b>the pen follows the script’s weight</b>':''}</span>${seg('pw',st.w,[['1','Thin'],['2','Normal'],['3','Thick']],st.b==='0')}</div>
      ${sel&&!E.cur?`<div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="rev">Reverse it</button><button type="button" class="cst-b cst-out" data-scs="del">${E.sel.p!=null?'Delete the point':'Delete the stroke'}</button><button type="button" class="cst-b cst-out" data-scs="desel">Done with it</button></div>`:''}</div>
    <div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="end"${E.cur&&E.cur.p.length>=2?'':' disabled'}>Finish the stroke</button><button type="button" class="cst-b cst-out" data-scs="back"${E.cur||m.st.length||m.dt.length?'':' disabled'}>Take a point back</button><button type="button" class="cst-b cst-out" data-scs="clear"${m.st.length||m.dt.length?'':' disabled'}>Clear</button></div>
    <p class="hint">Click the grid to place points; click the last point again, or press Enter, to finish the stroke, and click its first point to close a shape. Drag any point to move it; Shift-click begins a new stroke even on another stroke’s point. Click a stroke to choose it and change its shape, brush or width; the brush runs the way the stroke was drawn. Keys: arrows move (a chosen point moves with them), Space adds a point, Enter finishes, Backspace takes back, Escape lets go.</p>`}
    <div class="cst-row"><label class="cst-lab" for="scs-tr">Trace a character <b>not saved</b></label><div class="scs-trrow"><input class="input" id="scs-tr" data-scs-in="tr" maxlength="2" value="${esc(E.tr)}" placeholder="あ" autocomplete="off" lang="ja">${seg('tf',E.tf,[['sans','Gothic'],['serif','Mincho']])}</div></div>
    <p class="hint">A character from your device’s own fonts, shown faintly behind the grid to draw over.</p>
    ${dup.length?`<p class="cst-chip w">${c} looks the same as ${esc(dup.join(', '))}: readers cannot tell them apart.</p>`:''}
    <div class="cst-seg"><button type="button" class="cst-b cst-out" data-scs="done">Back to the key</button></div>`;
}
/* the drawing grid on the stage: the grid's points, a character to trace, the sign as it will look (faint while it is
   not drawn by hand), each stroke's line and points (the chosen one stronger), the stroke being drawn and the
   keyboard's cursor; beside it, the letter at size and in a word */
const scsNear=(a,b)=>Math.abs(a[0]-b[0])<.01&&Math.abs(a[1]-b[1])<.01;
const scsClosed=t=>t.p.length>2&&scsNear(t.p[0],t.p[t.p.length-1]);
function scsModel(){return scrEdParse(((SCS.d&&SCS.d.cg)||{})[SCS.ed.c]);}
function scsSetModel(m,label){const c=SCS.ed.c,code=scrEdCode(m);scsDo(label,d=>scrPut(d,c,code?code.split(','):[]));}
function scsSkel(t){const r=v=>Math.round(v*100)/100,z=scsClosed(t),P=z?t.p.slice(0,-1):t.p;if(t.p.length<2)return '';return t.c==='c'&&P.length>2?scrSmooth(P,z?1:0):'M'+t.p.map(q=>r(q[0])+' '+r(q[1])).join('L');}
function scsGrid(n,d){
  const E=SCS.ed,c=E.c,i=SCR_ABC.indexOf(c),own=!!(d.cg||{})[c],g=scrSet(d)[i],r=v=>Math.round(v*100)/100,m=scsModel(),[sx,sy]=SCS_GD[E.gd]||SCS_GD.fine,look=scrPaths(g,0,{...d,sl:0}),ink=scrInk(d);
  let pts='';for(let y=0;y<=14.001;y+=sy)for(let x=0;x<=10.001;x+=sx)pts+=`<circle cx="${r(x)}" cy="${r(y)}" r="${E.gd==='finer'?.08:.15}" class="scs-nd"/>`;
  let sk='',hd='';
  m.st.forEach((t,si)=>{const on=!!E.sel&&E.sel.s===si;sk+=`<path d="${scsSkel(t)}" class="scs-sk${on?' on':''}"/>`;
    (scsClosed(t)?t.p.slice(0,-1):t.p).forEach((q,pi)=>{hd+=`<circle cx="${r(q[0])}" cy="${r(q[1])}" r="${on?.36:.24}" class="scs-hd${on?' on':''}${on&&E.sel.p===pi?' sel':''}${pi===0?' first':''}"/>`;});});
  const cur=E.cur&&E.cur.p.length?`<path d="${E.cur.p.length>1?scsSkel(E.cur):''}" class="scs-cur"/>${E.cur.p.map((q,pi)=>`<circle cx="${r(q[0])}" cy="${r(q[1])}" r="${pi===0?.4:.3}" class="scs-nd on"/>`).join('')}`:'';
  const tr=E.tr?`<text x="5" y="12.3" text-anchor="middle" font-size="13" class="scs-tr" font-family="${SCS_TF[E.tf]||SCS_TF.sans}" aria-hidden="true">${esc(E.tr)}</text>`:'';
  const word=String(n.name||'').toUpperCase().normalize('NFD').includes(c)?n.name:`${n.name} ${c}`;
  return `<div class="scs-edit"><svg class="scs-grid${E.cur?' drawing':''}${E.tool==='dot'?' dots':''}" id="scs-grid" viewBox="-1.2 -1.2 12.4 16.4" tabindex="0" role="application" aria-label="Drawing grid for ${c}: arrows move, Space adds a point, Enter finishes the stroke, Backspace takes back">${tr}<rect x="0" y="0" width="10" height="14" class="scs-box"/><path d="M0 7H10M5 0V14" class="scs-box"/>${pts}
    <g class="${own?'scs-own':'scs-ghost'}${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''} stroke="currentColor" fill="none" stroke-width="${SCR_W[d.w||2]}" stroke-linecap="${d.tm==='flat'?'butt':'round'}" stroke-linejoin="round">${look.st?`<path d="${look.st}"/>`:''}${look.fl?`<path d="${look.fl}" fill="currentColor" stroke="none"/>`:''}</g>
    ${sk}${hd}${cur}<circle cx="${r(E.kx)}" cy="${r(E.ky)}" r=".65" class="scs-kc"/></svg>
    <div class="scs-edit-side${ink?' scr-ink':''}"${ink?` style="--scr-ink:${ink}"`:''}><div class="scs-big">${scrSVG(d,c,{label:''})}</div><p class="scs-lc">${c}</p>${scrLine(n,word,{sp:d})}<span class="scr-pl">${esc(word)}</span><p class="hint${own?' scs-hold':''}">The faint sign is the one it has now. Draw on the grid to make your own.</p></div></div>`;
}
/* drawing: where a click falls on the grid, snapped to its points */
const scrParts=(d,c)=>String((d.cg||{})[c]||'').split(',').filter(Boolean);
function scrPut(d,c,q){d.cg=Object.assign({},d.cg);if(q.length)d.cg[c]=q.join(',');else delete d.cg[c];if(d.lf&&d.lf[c]){d.lf=Object.assign({},d.lf);delete d.lf[c];}}
function scsSnap(x,y){const [sx,sy]=SCS_GD[SCS.ed.gd]||SCS_GD.fine,h=v=>Math.round(v*2)/2;return [h(Math.min(10,Math.max(0,Math.round(x/sx)*sx))),h(Math.min(14,Math.max(0,Math.round(y/sy)*sy)))];}
function scsAt(svg,ev){const M=svg.getScreenCTM();if(!M)return null;const q=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(M.inverse());return [q.x,q.y];}
/* what is under a point of the grid: a stroke's point (the chosen stroke first), else a stroke's line */
function scsHit(m,q){
  const E=SCS.ed,d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let best=null;
  m.st.forEach((t,si)=>(scsClosed(t)?t.p.slice(0,-1):t.p).forEach((pt,pi)=>{const k=d2(pt,q)-(E.sel&&E.sel.s===si?.2:0);if(k<.7&&(!best||k<best.k))best={s:si,p:pi,k};}));
  if(best)return {s:best.s,p:best.p};
  let bs=null;m.st.forEach((t,si)=>{const P=t.c==='c'&&t.p.length>2?(scsClosed(t)?scrSampleZ(t.p.slice(0,-1),8,1):scrSample(t.p,8)):t.p;
    for(let j=0;j+1<P.length;j++){const a=P[j],b=P[j+1],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1,u=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/L)),k=Math.hypot(a[0]+dx*u-q[0],a[1]+dy*u-q[1]);if(k<.6&&(!bs||k<bs.k))bs={s:si,k};}});
  return bs?{s:bs.s,p:null}:null;
}
/* a click (or Space) at a point of the grid: a dot on or off; the next point of the stroke being drawn (its last point
   again finishes it, its first closes it); a point or a stroke chosen; or, with nothing chosen (or force: Shift), a new
   stroke begun */
function scsTap(q,raw,force){
  const E=SCS.ed;if(!E)return;const c=E.c,m=scsModel();SCS.see='edit';E.kx=q[0];E.ky=q[1];
  if(E.tool==='dot'){const j=m.dt.findIndex(t=>scsNear(t.p,q));if(j<0&&m.dt.length>=SCR_MAX.dt){toast(`A sign holds up to ${SCR_MAX.dt} dots.`);return;}
    if(j<0)m.dt.push({z:E.pen.dz||'2',p:q});else m.dt.splice(j,1);scsSetModel(m,j<0?`A dot on ${c}`:`A dot off ${c}`);scsPaint();return;}
  if(E.cur){const P=E.cur.p;
    if(P.length&&scsNear(q,P[P.length-1])){scsEnd();return;}
    if(P.length>=2&&scsNear(q,P[0])){P.push(P[0].slice());scsEnd();return;}
    if(P.length>=SCR_MAX.pt){toast(`A stroke holds up to ${SCR_MAX.pt} points: finish it first.`);return;}
    P.push(q);scsPaint();return;}
  const hit=force?null:scsHit(m,raw||q);
  if(hit){E.sel=hit;scsPaint();return hit;}
  if(E.sel&&!force){E.sel=null;scsPaint();return;}
  if(m.st.length>=SCR_MAX.st){toast(`A sign holds up to ${SCR_MAX.st} strokes. Delete one first.`);return;}
  E.cur={c:E.pen.c,b:E.pen.b,w:E.pen.w,p:[q]};scsPaint();
}
function scsEnd(){
  const E=SCS.ed;if(!E||!E.cur)return;const t=E.cur;E.cur=null;if(t.p.length<2){scsPaint();return;}
  const m=scsModel();m.st.push(t);scsSetModel(m,`A ${scsClosed(t)?'closed shape':t.c==='c'?'curve':'stroke'} on ${E.c}`);E.sel=null;scsPaint();
}
/* Backspace: a point of the stroke being drawn, the chosen point or stroke, else the last stroke (or dot) */
function scsBack(){
  const E=SCS.ed;if(!E)return;if(E.cur){E.cur.p.pop();if(!E.cur.p.length)E.cur=null;scsPaint();return;}
  const m=scsModel(),c=E.c;
  if(E.sel&&m.st[E.sel.s]){scsDel();return;}
  if(m.st.length){m.st.pop();scsSetModel(m,`Took a stroke off ${c}`);}else if(m.dt.length){m.dt.pop();scsSetModel(m,`Took a dot off ${c}`);}else return;scsPaint();
}
function scsDel(){
  const E=SCS.ed,m=scsModel(),t=E&&E.sel&&m.st[E.sel.s];if(!t)return;
  if(E.sel.p!=null){const z=scsClosed(t),P=z?t.p.slice(0,-1):t.p;P.splice(E.sel.p,1);t.p=z&&P.length>2?P.concat([P[0].slice()]):P;if(t.p.length<2)m.st.splice(E.sel.s,1);E.sel=t.p.length<2?null:{s:E.sel.s,p:null};scsSetModel(m,`Took a point off ${E.c}`);}
  else{m.st.splice(E.sel.s,1);E.sel=null;scsSetModel(m,`Deleted a stroke of ${E.c}`);}
  scsPaint();
}
/* a setting of the stroke: the chosen stroke's, else the next stroke's (and the one being drawn) */
function scsPen(k,v){
  const E=SCS.ed;if(!E)return;
  if(k==='dz'){E.pen.dz=v;scsPaint();return;}
  const m=scsModel(),t=!E.cur&&E.sel&&m.st[E.sel.s];
  if(t){if(t[k]===v)return;t[k]=v;scsSetModel(m,`Stroke ${E.sel.s+1} of ${E.c}: ${k==='c'?(v==='c'?'curve':'straight'):k==='b'?SCR_BRUSH[v].toLowerCase():['thin','normal','thick'][+v-1]}`);}
  else{E.pen[k]=v;if(E.cur)E.cur[k]=v;}
  scsPaint();
}
/* moving a point: by dragging it, or with the arrow keys once it is chosen */
function scsMove(si,pi,q,label,first){
  const E=SCS.ed,m=scsModel(),t=m.st[si];if(!t)return false;const z=scsClosed(t),cur=t.p[pi];if(!cur||scsNear(cur,q))return false;
  t.p[pi]=q;if(z&&pi===0)t.p[t.p.length-1]=q.slice();
  const c=E.c,code=scrEdCode(m);if(first)scsDo(label,d=>scrPut(d,c,code.split(',')));else scrPut(SCS.d,c,code.split(','));return true;
}
let SCS_DRAG=null;
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest&&e.target.closest('#scs-grid');if(!g||!SCS.on||!SCS.ed||e.button>0)return;e.preventDefault();g.focus({preventScroll:true});
  const raw=scsAt(g,e);if(!raw)return;const q=scsSnap(raw[0],raw[1]),hit=scsTap(q,raw,e.shiftKey);
  if(hit&&hit.p!=null)SCS_DRAG={s:hit.s,p:hit.p,moved:false};
});
document.addEventListener('pointermove',e=>{
  const D=SCS_DRAG;if(!D||!SCS.on||!SCS.ed)return;const g=document.getElementById('scs-grid'),raw=g&&scsAt(g,e);if(!raw)return;
  const q=scsSnap(raw[0],raw[1]);if(scsMove(D.s,D.p,q,`Moved a point of ${SCS.ed.c}`,!D.moved)){D.moved=true;SCS.ed.kx=q[0];SCS.ed.ky=q[1];scsPaint('stage');}
});
document.addEventListener('pointerup',()=>{const D=SCS_DRAG;SCS_DRAG=null;if(D&&D.moved&&SCS.on)scsPaint();});
function scsPaint(only){
  const el=document.getElementById('sc-st');if(!el||!SCS.on)return;const n=scsN();if(!n){scsClose();return;}const d=SCS.d;
  /* a redraw keeps the stage scrolled where it was while it shows the same view: a point clicked low on the grid stays in sight */
  const cv0=document.getElementById('scs-cv'),top=cv0&&cv0.dataset.scsSee===SCS.see?cv0.scrollTop:0,keep=()=>{const cv=top&&document.getElementById('scs-cv');if(cv)cv.scrollTop=top;};
  if(only==='stage'){const s=document.getElementById('scs-stage'),f=document.getElementById('scs-film'),bar=document.getElementById('scs-bar'),fid=s&&s.contains(document.activeElement)?document.activeElement.id:'';if(s)s.innerHTML=scsStage(n,d);keep();if(f)f.innerHTML=scsFilm(n,d);if(bar)bar.innerHTML=scsBar();if(fid){const x=document.getElementById(fid);if(x)x.focus({preventScroll:true});}return;}
  const foc=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:'';
  el.innerHTML=`<div id="scs-bar">${scsBar()}</div><div class="cst-main"><aside class="cst-pane" id="scs-left">${scsLeft(n,d)}</aside><section class="cst-pane cst-stage" id="scs-stage">${scsStage(n,d)}</section><aside class="cst-pane" id="scs-right">${scsRight(n,d)}</aside></div><div class="cst-film" id="scs-film">${scsFilm(n,d)}</div>`;keep();
  if(foc){const x=document.getElementById(foc);if(x)x.focus({preventScroll:true});}
}
const SCS_LAB={f:'Alphabet',w:'Weight',tm:'Ends',ink:'Ink',mx:'Blended in',dr:'Direction'};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-scs]');if(!el||!S.nation)return;const a=el.dataset.scs,v=el.dataset.v;
  if(a==='open'){e.preventDefault();e.stopPropagation();scsOpen(v);return;}if(!SCS.on)return;
  switch(a){
    case 'close':scsClose();break;case 'undo':scsUndo();break;case 'redo':scsRedo();break;case 'jump':{const i=+el.dataset.i;while(SCS.hist.length>i)scsUndo();break;}
    case 'tab':SCS.tab=SCS_TABS[v]?v:'style';scsPaint();break;
    case 'see':SCS.see=SCS_SEE[v]?v:'key';scsPaint('stage');break;
    case 'save':scsSave();break;
    case 'discard':SCS.d=scsDraft(S.nation);SCS.hist=[];SCS.fut=[];scsPaint();toast('Back to your saved script.');break;
    case 'new':scsDo('New letters',d=>{d.s=hash(String(d.s)+':'+Date.now()+':'+Math.random())>>>0;});scsPaint();break;
    case 'png':scrCharterOut(false);break;case 'share':scrCharterOut(true);break;
    case 'set':{const f=el.dataset.f;if(!SCS_LAB[f])break;const val=f==='w'?+v:v;if(SCS.d[f]===val)break;
      scsDo(`${SCS_LAB[f]}: ${f==='f'?SCR_FAM[v]:f==='mx'?(SCR_FAM[v]||'none'):f==='dr'?SCR_DIR[v]:(el.getAttribute('title')||el.textContent).trim()||'the page’s own'}`,d=>{d[f]=val;});scsPaint();break;}
    /* one letter: open it, take its sign from a family, draw it */
    case 'ed':if(SCR_ABC.includes(v)&&v.length===1){SCS.ed=scsEdNew(v,SCS.ed);SCS.tab='one';SCS.see='edit';scsPaint();}break;
    case 'step':if(SCS.ed){const i=(SCR_ABC.indexOf(SCS.ed.c)+(+el.dataset.d)+36)%36;SCS.ed=scsEdNew(SCR_ABC[i],SCS.ed);SCS.see='edit';scsPaint();}break;
    case 'done':if(SCS.ed){SCS.ed.cur=null;SCS.ed.sel=null;}SCS.see='key';scsPaint();break;
    case 'lfam':{const c=SCS.ed&&SCS.ed.c;if(!c||v&&!SCR_FAM[v])break;scsDo(v?`${c}: from ${SCR_FAM[v]}`:`${c}: the alphabet’s own`,d=>{d.lf=Object.assign({},d.lf);d.cg=Object.assign({},d.cg);delete d.cg[c];if(v)d.lf[c]=v;else delete d.lf[c];});SCS.ed.cur=null;SCS.ed.sel=null;scsPaint();break;}
    case 'tool':if(SCS.ed){SCS.ed.tool=v==='dot'?'dot':'draw';SCS.ed.cur=null;SCS.ed.sel=null;SCS.see='edit';scsPaint();}break;
    case 'gd':if(SCS.ed&&SCS_GD[v]){SCS.ed.gd=v;[SCS.ed.kx,SCS.ed.ky]=scsSnap(SCS.ed.kx,SCS.ed.ky);SCS.see='edit';scsPaint();}break;
    case 'pc':if(v==='s'||v==='c')scsPen('c',v);break;case 'pb':if(SCR_BRUSH[v])scsPen('b',v);break;case 'pw':if(['1','2','3'].includes(v))scsPen('w',v);break;case 'pz':if(['1','2','3'].includes(v))scsPen('dz',v);break;
    case 'tf':if(SCS.ed&&SCS_TF[v]){SCS.ed.tf=v;SCS.see='edit';scsPaint();}break;
    case 'rev':if(SCS.ed&&SCS.ed.sel){const m=scsModel(),t=m.st[SCS.ed.sel.s];if(t){t.p.reverse();SCS.ed.sel.p=null;scsSetModel(m,`Reversed a stroke of ${SCS.ed.c}`);scsPaint();}}break;
    case 'del':scsDel();break;case 'desel':if(SCS.ed){SCS.ed.sel=null;scsPaint();}break;
    case 'end':scsEnd();break;case 'back':scsBack();break;
    case 'clear':if(SCS.ed&&scrParts(SCS.d,SCS.ed.c).length){const c=SCS.ed.c;SCS.ed.cur=null;SCS.ed.sel=null;scsDo(`Cleared ${c}`,d=>scrPut(d,c,[]));scsPaint();}break;
  }
});
document.addEventListener('change',e=>{
  if(!SCS.on)return;const t=e.target,k=t.dataset&&t.dataset.scsOn;if(!k||!SCR_ON[k])return;
  scsDo(`${t.checked?'Shown':'Hidden'}: ${SCR_ON[k].toLowerCase()}`,d=>{d.on=t.checked?[...new Set(d.on.concat(k))]:d.on.filter(x=>x!==k);});
  if(k==='title'||k==='sign')SCS.see=k==='title'?'title':'letter';else SCS.see=k;scsPaint('stage');
});
document.addEventListener('input',e=>{
  if(!SCS.on)return;const t=e.target,k=t.dataset&&t.dataset.scsIn;if(!k)return;
  if(k==='try'){SCS.try=String(t.value).slice(0,60);if(SCS.see!=='key')SCS.see='key';scsPaint('stage');return;}
  if(k==='tr'){if(SCS.ed){SCS.ed.tr=[...String(t.value)].slice(0,2).join('');SCS.see='edit';scsPaint('stage');}return;}
  if(k==='mp'){const v=Math.max(10,Math.min(90,Math.round(+t.value/10)*10||30));const h=SCS.hist[SCS.hist.length-1];if(h&&h.l==='Share of the blend')SCS.d.mp=v;else scsDo('Share of the blend',d=>{d.mp=v;});
    const lab=t.closest('.cst-row')&&t.closest('.cst-row').querySelector('b');if(lab)lab.textContent=v+'%';if(SCS.see!=='key')SCS.see='key';scsPaint('stage');return;}
  if(k==='sl'){const v=Math.max(-SCR_SL,Math.min(SCR_SL,Math.round(+t.value)||0));const h=SCS.hist[SCS.hist.length-1];if(h&&h.l==='Slant')SCS.d.sl=v;else scsDo('Slant',d=>{d.sl=v;});
    const lab=t.closest('.cst-row')&&t.closest('.cst-row').querySelector('b');if(lab)lab.textContent=v?Math.abs(v)+'° '+(v>0?'forward':'back'):'upright';scsPaint('stage');}
});
document.addEventListener('keydown',e=>{
  if(!SCS.on)return;const tg=e.target,typing=tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)&&tg.type!=='range'&&tg.type!=='checkbox';
  if(tg&&tg.id==='scs-grid'&&SCS.ed){const E=SCS.ed,k=e.key,[sx,sy]=SCS_GD[E.gd]||SCS_GD.fine,mv={ArrowLeft:[-sx,0],ArrowRight:[sx,0],ArrowUp:[0,-sy],ArrowDown:[0,sy]}[k];
    if(mv){e.preventDefault();
      if(E.sel&&E.sel.p!=null&&!E.cur){const t=scsModel().st[E.sel.s],pt=t&&t.p[E.sel.p];if(pt){const q=scsSnap(pt[0]+mv[0],pt[1]+mv[1]);if(scsMove(E.sel.s,E.sel.p,q,`Moved a point of ${E.c}`,true)){E.kx=q[0];E.ky=q[1];scsPaint();}}return;}
      [E.kx,E.ky]=scsSnap(E.kx+mv[0],E.ky+mv[1]);scsPaint('stage');return;}
    if(k===' '){e.preventDefault();scsTap([E.kx,E.ky]);return;}if(k==='Enter'){e.preventDefault();scsEnd();return;}
    if(k==='Backspace'||k==='Delete'){e.preventDefault();scsBack();return;}}
  if(e.key==='Escape'){e.preventDefault();if(SCS.ed&&SCS.ed.cur){SCS.ed.cur=null;scsPaint();return;}if(SCS.ed&&SCS.ed.sel){SCS.ed.sel=null;scsPaint();return;}scsClose();return;}
  if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();scsUndo();}else if(k==='y'||k==='z'&&e.shiftKey){e.preventDefault();scsRedo();}}
  if(e.key==='Tab'){const el=document.getElementById('sc-st');const f=el?[...el.querySelectorAll('button:not([disabled]),input,[tabindex="0"],summary')].filter(x=>x.offsetParent!==null):[];if(!f.length)return;const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}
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


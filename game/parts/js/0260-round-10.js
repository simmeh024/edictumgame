/* ───────── round 10 (c): seasons and drifting weather ─────────
   One calendar for everyone, and since Round 13 (RD) it is the real one: seaPhase is the fraction of the
   UTC year gone (day of the year and time of day over 365 or 366 days), the date is today's date in UTC,
   and the seasons are the meteorological ones (winter December to February, spring March to May, and so
   on), so a season lasts about three months. Ages, growth and history keep the game year (YEAR_MS, two real
   days), and day and night on the map keep their quick game day (MFX_DAY). A hex's temperature is its
   climate (climateOf(i).temp) shifted by the season, by up to 11 degrees at high latitude and the other way
   round south of the equator, where the seasonal tint of the land also runs half a year apart. A region's
   season (the label on the map, the Dispatch, issues, fleeting finds, Flock) is the northern one unless all
   its land lies south of the equator (seaHemi; none does today). The Verdant Basin and Coral Reach cross
   the equator, and the forecast under their map gives the southern season too.
   On the land, worked out per season step (96 a year, about four days) and laid at the 'terrain' stage: snow on
   mountains (always far north, in winter wherever it is cold enough), on hills in deep winter far north
   and on flat land in the far north; ice along cold shallow coasts; forests, fields, hills, marsh and
   steppe tinted by the season. Zoomed out it is one cached bitmap per step and theme; zoomed in it is
   batched hex fills of the visible hexes, with snow caps, crowns of trees and cracked ice at 'land'.
   Weather: seven tracks of systems per region, each a sequence of rain fronts, storms, fog banks, snow,
   blizzards, heatwaves and dust storms, chosen and placed from the region id and the time alone and
   drifting with a slowly veering prevailing wind (westerlies in the middle latitudes, easterlies in the
   tropics and the far north), so every viewer sees the same sky. Three tracks always carry a system and
   four come and go, so 3 to 7 are about at once. Storms and blizzards weaken attacks into a hex by 15%
   and cost expeditions 2; fog and dust cost expeditions 1. Clouds are drawn in the animated overlay from
   small cached sprites; the Daily Dispatch's weather box reads the same model. No saved fields. */
const SEA_STEPS=96,SEA_KEYS=[0.04,0.29,0.54,0.79],SEA_AMP=[0.22,0.6,1],
  SEA_MON=['January','February','March','April','May','June','July','August','September','October','November','December'],
  SEA_SUB=['Midwinter','Late winter','Early spring','Mid-spring','Late spring','Early summer','Midsummer','Late summer','Early autumn','Mid-autumn','Late autumn','Early winter'],
  SEA_SI=[3,3,0,0,0,1,1,1,2,2,2,3],SEA_NAME=['spring','summer','autumn','winter'],
  SEA_TP=[0,0,0,1,0,2,3,4,5],SEA_TINT=[2,3,5,6,7,8],
  /* seasonal washes over the land, light theme, per paint [winter, spring, summer, autumn] × variant [r,g,b,alpha] */
  SEA_PAL=[
    /* farmland */[[[238,234,222,.42],[226,218,200,.38],[212,202,182,.34]],[[156,206,104,.34],[180,214,124,.32],[138,192,100,.3]],[[238,206,110,.34],[228,210,128,.3],[168,198,104,.26]],[[178,134,90,.32],[200,162,100,.3],[160,124,84,.28]]],
    /* hills */[[[222,218,214,.3],[216,212,208,.28],[210,206,202,.26]],[[164,202,124,.26],[174,208,130,.25],[154,196,118,.24]],[[214,186,120,.26],[208,182,126,.25],[176,190,112,.22]],[[184,124,80,.28],[198,144,90,.26],[174,132,94,.24]]],
    /* forest */[[[158,148,134,.44],[152,140,128,.42],[64,106,80,.3]],[[168,216,108,.4],[152,210,100,.38],[106,166,100,.28]],[[70,134,66,.32],[64,128,68,.32],[54,112,72,.32]],[[230,170,50,.5],[200,96,44,.44],[70,118,76,.3]]],
    /* marsh */[[[196,204,192,.28],[190,198,188,.26],[184,194,184,.24]],[[130,196,140,.28],[144,204,150,.26],[120,186,134,.26]],[[96,162,116,.24],[104,168,120,.24],[90,154,112,.24]],[[184,152,96,.32],[170,140,92,.3],[160,136,98,.28]]],
    /* steppe */[[[206,192,162,.18],[200,186,158,.16],[196,182,156,.14]],[[188,202,122,.26],[198,206,130,.24],[178,196,118,.22]],[[252,234,184,.36],[248,226,170,.34],[244,222,166,.32]],[[218,166,96,.26],[210,158,92,.24],[204,154,94,.22]]],
    /* reclaimed land, as farmland */null],
  /* tree crowns when zoomed in: [winter, spring, summer, autumn] × variant (2 is evergreen); null leaves the crown bare */
  SEA_CROWN=[[null,null,[48,98,62]],[[150,206,88],[136,198,84],[78,140,80]],[[58,122,58],[54,116,60],[44,100,60]],[[232,164,36],[196,78,32],[52,106,64]]],
  /* snow over flat land and hills by bucket, frost on cold marsh, coastal ice, mountain caps; light and dark */
  SEA_SNOW={l:[null,[255,255,255,.3],[255,255,255,.5],[255,255,255,.66],[232,242,248,.42]],d:[null,[214,226,236,.16],[214,226,236,.26],[220,232,240,.36],[180,200,215,.2]]},
  SEA_ICE={l:[null,'rgba(242,249,251,.62)','rgba(246,251,252,.9)'],d:[null,'rgba(160,190,204,.26)','rgba(176,204,216,.4)']},
  SEA_CAP={l:[null,'rgba(255,255,255,.72)','rgba(255,255,255,.86)','rgba(255,255,255,.94)'],d:[null,'rgba(214,228,238,.34)','rgba(220,232,242,.46)','rgba(226,236,244,.56)']},
  SEA_CAPK=[0,0.4,0.58,0.74],SEA_CAPF=[0.95,0.62,0.45,0.66,0.95,1],SEA_BMPS=[0.2,0.4];
let seaClock=null,SEA=null,seaSt=null,seaBmpK='',seaMs={base:0,state:0,bmp:0,draw:0,n:0},seaYr={a:0,b:-1,y:0},seaHm=null;
function seaNow(){return seaClock!=null?seaClock:Date.now();}
function seaT(t){t=t==null?seaNow():+t;return Number.isFinite(t)?t:Date.now();}
/* the UTC year holding t: its first moment a, the next year's b (ms) and the year y, cached */
function seaYear(t){if(t>=seaYr.a&&t<seaYr.b)return seaYr;const y=new Date(t).getUTCFullYear(),d=new Date(0);d.setUTCFullYear(y,0,1);const a=d.getTime();d.setUTCFullYear(y+1,0,1);return seaYr={a,b:d.getTime(),y};}
/* the real fraction of the year at t, in UTC: 0 at midnight on 1 January */
function seaPhase(t){t=seaT(t);const Y=seaYear(t);return (t-Y.a)/(Y.b-Y.a);}
/* the region's hemisphere for its season: -1 when all its land lies south of the equator, else 1; s: some land lies south */
function seaHemi(){
  if(seaHm&&seaHm.id===REG.id&&seaHm.N===MAP.N)return seaHm.h;let n=0,south=0;
  try{for(let i=0;i<FRONT_N;i++){if(MAP.T[i]<2)continue;n++;if(regLat((i/MAP.COLS)|0)<0)south++;}}catch(e){}
  seaHm={id:REG.id,N:MAP.N,h:n&&south===n?-1:1,s:south>0,f:n?south/n:0};return seaHm.h;
}
function seaCrosses(){seaHemi();return seaHm.s&&seaHm.h>0;}
/* the seasonal shift of temperature: coldest in mid-January, warmest in mid-July, stronger far from the equator */
function seaShift(lat,p){return Math.cos((p-196/365)*2*Math.PI)*Math.min(11,Math.abs(lat)/5)*(lat<0?-1:1);}
/* today's date and season at t, in UTC. h: -1 for the southern seasons, 1 for the northern, or the region's own.
   A season starts on 1 March, 1 June, 1 September or 1 December (the same days in both hemispheres); nextAt is the next one. */
function seaInfo(t,h){
  t=seaT(t);const D=new Date(t),m=D.getUTCMonth(),y=D.getUTCFullYear(),hs=(h==null?seaHemi():h)<0,k=hs?(m+6)%12:m,si=SEA_SI[k],nm=m>=11||m<2?2:m<5?5:m<8?8:11,d=new Date(0);
  d.setUTCFullYear(m>=11?y+1:y,nm,1);const nextAt=d.getTime();
  return {t,p:seaPhase(t),m,y,day:D.getUTCDate(),month:SEA_MON[m],sub:SEA_SUB[k],si,season:SEA_NAME[si],next:SEA_NAME[(si+1)%4],nextIn:nextAt-t,nextAt,hemi:hs?-1:1};
}
/* when the next season comes, in days: “Winter comes on 1 December, in 36 days.” */
function seaNextText(I){const d0=I.t-(((I.t%DAY)+DAY)%DAY),n=Math.round((I.nextAt-d0)/DAY),D=new Date(I.nextAt);
  return `${cap1(I.next)} comes on ${D.getUTCDate()} ${SEA_MON[D.getUTCMonth()]}, ${n<=1?'tomorrow':'in '+n+' days'}.`;}
const seaHash=(a,b,s)=>{let h=(Math.imul(a,374761393)+Math.imul(b,668265263)+s)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
function seaNoise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=seaHash(ix,iy,s),b=seaHash(ix+1,iy,s),c=seaHash(ix,iy+1,s),d=seaHash(ix+1,iy+1,s);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
/* per hex, once per region and reclaimed-land state: base temperature, tint group (hemisphere, paint, variant, how
   strongly the season shows at that latitude) and coastal ice ring (1 next to land, 2 one hex further out) */
function seaBase(){
  if(SEA&&SEA.sig===RECL.sig&&SEA.N===MAP.N&&SEA.reg===REG.id)return SEA;
  const t0=performance.now(),N=MAP.N,C=MAP.COLS,R=MAP.ROWS,la=new Float32Array(R),tb=new Float32Array(N),grp=new Int16Array(N).fill(-1),ring=new Uint8Array(N),rs=hash('sea:'+REG.id)|0,shal=[];
  for(let r=0;r<R;r++)la[r]=regLat(r);
  for(let i=0;i<N;i++){
    const t=MAP.T[i],r=(i/C)|0,c=i%C,lat=la[r];
    if(t<2){tb[i]=26-(Math.abs(lat)-22)*0.42+1;if(t===1){shal.push(i);for(let d=0;d<6;d++){const j=MAP.nbr[i*6+d];if(j>=0&&MAP.T[j]>=2){ring[i]=1;break;}}}continue;}
    tb[i]=climateOf(i).temp;const p=paintOf(i),tp=SEA_TP[p];if(tp==null||p===4)continue;
    const al=Math.abs(lat),a=al<16?0:al<26?1:2,n1=seaNoise(c/4.5,r/3.5,rs),n2=seaNoise(c/7+11,r/5+7,rs^0x5bd1);
    let v;if(p===5){const ev=al>56?0.62:al>42?0.3:0.14;v=n2<ev?2:n1<0.5?0:1;}else v=n1<0.38?0:n1<0.66?1:2;
    grp[i]=(lat<0?54:0)+tp*9+v*3+a;
  }
  for(const i of shal)if(!ring[i])for(let d=0;d<6;d++){const j=MAP.nbr[i*6+d];if(j>=0&&ring[j]===1&&MAP.T[j]===1){ring[i]=2;break;}}
  SEA={sig:RECL.sig,N,reg:REG.id,la,tb,grp,ring};seaMs.base=performance.now()-t0;seaSt=null;return SEA;
}
const seaMix=(a,b,w)=>[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w,a[2]+(b[2]-a[2])*w,a[3]+(b[3]-a[3])*w];
/* colour b laid over colour a (straight alpha) */
function seaOver(a,b){if(!a)return b;if(!b)return a;const al=b[3]+a[3]*(1-b[3]);if(al<=0)return null;const f=c=>(b[c]*b[3]+a[c]*a[3]*(1-b[3]))/al;return [f(0),f(1),f(2),al];}
/* blend the four seasonal keys at phase p: plateaus round each key, a change between them */
function seaKey(arr,p){let k=3;for(let q=0;q<4;q++)if(p>=SEA_KEYS[q])k=q;const k0=SEA_KEYS[k],u=((p-k0+1)%1)/0.25,w=mfxSm(0.18,0.82,u);return [arr[k],arr[(k+1)%4],w];}
/* per season step: one colour key per land hex (tint group × snow or frost), mountain caps and coastal ice */
function seaState(t){
  const B=seaBase(),step=Math.floor(seaPhase(t)*SEA_STEPS);
  if(seaSt&&seaSt.step===step&&seaSt.B===B)return seaSt;
  const t0=performance.now(),p=(step+0.5)/SEA_STEPS,N=MAP.N,C=MAP.COLS,R=MAP.ROWS,sh=new Float32Array(R),lag=new Float32Array(R);
  for(let r=0;r<R;r++){sh[r]=seaShift(B.la[r],p);lag[r]=seaShift(B.la[r],(p+0.96)%1);}
  const snow=new Uint8Array(N),ice=new Uint8Array(N),key=new Int16Array(N).fill(-1);let nCap=0,nIce=0,nSnow=0,nCold=0;
  for(let i=0;i<N;i++){
    const t=MAP.T[i],r=(i/C)|0;
    if(t>=2){const te=B.tb[i]+sh[r]-(t===4?14:t===3?3:0),sn=clamp(((t===4?2:t===3?-1:-1.5)-te)/5,0,1),b=sn<0.12?0:sn<0.45?1:sn<0.8?2:3;snow[i]=b;
      if(te+(t===4?14:t===3?3:0)<-2)nCold++;if(t===4){if(b)nCap++;continue;}if(b)nSnow++;const g=B.grp[i],sb=b||(t===2&&BIOME[i]===3&&te<2.5?4:0);if(g>=0||sb)key[i]=(g<0?108:g)*5+sb;}
    else if(t===1&&B.ring[i]){const ts=B.tb[i]+lag[r],am=B.ring[i]===1?clamp((-1-ts)/4,0,1):clamp((-4.5-ts)/4,0,1),b=am<0.15?0:am<0.6?1:2;if(b){ice[i]=b;nIce++;}}
  }
  seaSt={step,p,B,snow,ice,key,nCap,nIce,nSnow,nCold,pal:{}};seaMs.state=performance.now()-t0;return seaSt;
}
/* the fill colour of each key for this step and theme: the season's wash with any snow or frost laid over it */
function seaPal(st,dk){
  const th=dk?'d':'l';if(st.pal[th])return st.pal[th];const tint=[];
  for(let hs=0;hs<2;hs++)for(let tp=0;tp<6;tp++)for(let v=0;v<3;v++){const P=(SEA_PAL[tp]||SEA_PAL[0]).map(s=>s[v]),[a,b,w]=seaKey(P,hs?(st.p+0.5)%1:st.p),c=seaMix(a,b,w);
    for(let am=0;am<3;am++){let q=seaMix(P[2],c,SEA_AMP[am]);if(dk)q=[q[0]*0.55,q[1]*0.55,q[2]*0.55,q[3]*0.82];tint[hs*54+tp*9+v*3+am]=q;}}
  const out=[];for(let g=0;g<=108;g++)for(let sb=0;sb<5;sb++){const q=seaOver(g<108?tint[g]:null,sb?SEA_SNOW[th][sb]:null);out[g*5+sb]=q&&q[3]>=0.02?`rgba(${q[0]|0},${q[1]|0},${q[2]|0},${q[3].toFixed(3)})`:null;}
  return st.pal[th]=out;
}
function seaCrown(st,v,am,hs){
  const P=SEA_CROWN.map(s=>s[v]),S=P[2],F=P.map(c=>c?[c[0],c[1],c[2],0.88]:[S[0],S[1],S[2],0]),[a,b,w]=seaKey(F,hs?(st.p+0.5)%1:st.p),c=seaMix(F[2],seaMix(a,b,w),SEA_AMP[am]);
  return c[3]<0.08?null:c;
}
/* a snow cap round a mountain's summit: the upper faces whiten first, with a ragged snow line */
function seaCap(p,i,b){
  const x=MAP.cx[i],y=MAP.cy[i],sy=y-3.2,k=SEA_CAPK[b]*(0.86+0.28*seaHash(i,3,9)),r=HEX_R*0.96;
  for(let d=0;d<6;d++){const d2=(d+1)%6,ax=x+HCX[d]*r,ay=y+HCY[d]*r,bx=x+HCX[d2]*r,by=y+HCY[d2]*r,f=k*SEA_CAPF[d],g=k*(SEA_CAPF[d]+SEA_CAPF[d2])*0.36,px=x+(ax-x)*f,py=sy+(ay-sy)*f;
    if(d)p.lineTo(px,py);else p.moveTo(px,py);p.lineTo(x+((ax+bx)/2-x)*g,sy+((ay+by)/2-sy)*g);}
}
/* fill the season for a set of hexes: one pre-blended fill per land hex, caps on peaks (a flat map has no peaks), ice on coasts */
function seaPaint(g,st,dk,land,mtn,shal){
  const pal=seaPal(st,dk),th=dk?'d':'l',paths=new Map(),get=k=>{let q=paths.get(k);if(!q)paths.set(k,q=new Path2D());return q;};
  for(const cells of land)for(const i of cells){const k=st.key[i];if(k>=0&&pal[k])hexFill(get(pal[k]),i,HEX_R+0.25);}
  if(st.nIce)for(const i of shal){const b=st.ice[i];if(b)hexFill(get(SEA_ICE[th][b]),i,HEX_R+0.25);}
  if(st.nCap&&!axMapFlat())for(const i of mtn){const b=st.snow[i];if(b)seaCap(get(SEA_CAP[th][b]),i,b);}
  for(const [k,q] of paths){g.fillStyle=k;g.fill(q);}
}
/* zoomed out: the same fills baked into bitmaps over the whole map, once per step and theme: a 0.4 scale one
   (with a quarter-size copy) for the usual zoomed-out views, and a 0.8 one only when a closer view needs it */
const seaBmps=[null,null,null],seaBmpKs=['','',''];let seaIdle=0;
function seaBitmap(st,dk,lv,lazy){
  const key=st.step+'|'+dk+'|'+st.B.sig+'|'+st.B.reg+(axMapFlat()?'|flat':''),pl=lv===2?2:1,kp=seaBmpKs[lv];
  if(kp===key&&seaBmps[lv])return seaBmps[lv];
  /* a bitmap a step or two old (same theme and land) stays on show while the new one is made when the page is idle */
  const ks=kp.split('|'),dst=(st.step-(+ks[0])+SEA_STEPS)%SEA_STEPS,stale=seaBmps[lv]&&dst<=2&&ks.slice(1).join('|')===key.split('|').slice(1).join('|');
  if(stale||lazy){if(!seaIdle){const go=()=>{seaIdle=0;const s2=seaState();seaBitmap(s2,dk,lv,false);redrawMaps();};seaIdle=window.requestIdleCallback?requestIdleCallback(go,{timeout:1500}):setTimeout(go,200);}return stale?seaBmps[lv]:null;}
  const t0=performance.now(),sc=pl===2?TBMP_SCALE:SEA_BMPS[1],W=Math.ceil(MAP.W*sc),H=Math.ceil(MAP.H*sc);
  if(seaBmpKs[pl]!==key||!seaBmps[pl]){
    let c=seaBmps[pl];if(!c)c=document.createElement('canvas');if(c.width!==W||c.height!==H){c.width=W;c.height=H;}const g=c.getContext('2d');if(!g)return null;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.setTransform(sc,0,0,sc,0,0);const all=[[],[],[],[],[]];for(let i=0;i<MAP.N;i++)all[MAP.T[i]].push(i);
    seaPaint(g,st,dk,[all[2],all[3]],all[4],all[1]);seaBmps[pl]=c;seaBmpKs[pl]=key;}
  if(lv===0){let c=seaBmps[0];if(!c)c=document.createElement('canvas');const w=Math.ceil(MAP.W*SEA_BMPS[0]),h=Math.ceil(MAP.H*SEA_BMPS[0]);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,w,h);q.imageSmoothingEnabled=true;q.drawImage(seaBmps[1],0,0,w,h);seaBmps[0]=c;seaBmpKs[0]=key;}
  seaMs.bmp=performance.now()-t0;seaBmpK=seaBmpKs.join(',');return seaBmps[lv];
}
MAP_LAYERS.push({stage:'terrain',kinds:['main','mini','found','visit'],draw:M=>{
  /* the small map on the Nation page never pays for the first build: it waits for an idle moment */
  if(M.kind==='mini'&&!SEA){if(!seaIdle)seaIdle=setTimeout(()=>{seaIdle=0;seaState();redrawMaps();},300);return;}
  const t0=performance.now(),st=seaState(),dk=rlfDark(M.col),g=M.g,need=M.s*M.dpr;
  /* with the land by WebGL (M.gl) the season is in it, but for the cracks in the ice */
  if(M.gl){if(!M.draft&&M.s*HEX_W>=22&&st.nIce)seaCracks(g,st,dk,M.s,M.byT[1]);return;}
  if(need<=1.35){const c=seaBitmap(st,dk,need<=0.25?0:need<=0.5?1:2,M.kind==='mini');if(c){g.setTransform(M.dpr,0,0,M.dpr,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,M.ox,M.oy,MAP.W*M.s,MAP.H*M.s);}}
  else{seaPaint(g,st,dk,[M.byT[2],M.byT[3]],M.byT[4],M.byT[1]);if(M.s*HEX_W>=22&&st.nIce)seaCracks(g,st,dk,M.s,M.byT[1]);}
  seaMs.draw+=performance.now()-t0;seaMs.n++;
}});
/* pale cracks across the coastal ice when zoomed in */
function seaCracks(g,st,dk,s,cells){
  const p=new Path2D();let any=false;
  for(const i of cells){if(!st.ice[i])continue;any=true;const x=MAP.cx[i],y=MAP.cy[i],h=seaHash(i,7,3),a=h*Math.PI,ca=Math.cos(a),sa=Math.sin(a);
    p.moveTo(x-ca*7,y-sa*7);p.lineTo(x-ca*2+sa*1.6,y-sa*2-ca*1.6);p.lineTo(x+ca*2.5,y+sa*2.5);p.lineTo(x+ca*7.5-sa*1.2,y+sa*7.5+ca*1.2);
    p.moveTo(x-ca*2+sa*1.6,y-sa*2-ca*1.6);p.lineTo(x-ca*0.5+sa*5.5,y-sa*0.5-ca*5.5);}
  if(!any)return;g.strokeStyle=dk?'rgba(110,150,170,.55)':'rgba(116,156,176,.55)';g.lineWidth=0.9/s;g.lineJoin='round';g.stroke(p);
}
/* zoomed in, above the national colours: crisp caps on the mountain marks, snow on the hill marks, the season's
   tree crowns, frozen rivers; none of them where the mark itself is not drawn: a felled wood, and all of a flat map. The land
   by WebGL has them in its hex signs (mglSign) */
MAP_LAYERS.push({stage:'land',kinds:['main','found','visit'],draw:M=>{if(!M.gl)seaSigns(M);}});
function seaSigns(M){
  if(M.s*HEX_W<19||M.draft||axMapFlat())return;const t0=performance.now(),st=seaState(),dk=rlfDark(M.col),g=M.g,s=M.s,B=st.B,sw=dk?'rgb(222,232,240)':'#ffffff';
  const caps=new Path2D(),edge=new Path2D(),hc=new Path2D();let nc=0,nh=0;
  if(st.nCap)for(const i of M.byT[4]){const b=st.snow[i];if(!b)continue;nc++;const x=MAP.cx[i],y=MAP.cy[i],k=[0,0.42,0.66,0.9][b],yb=y-3.2+5.8*0.62*k,w=4.2*(yb-(y-3.2))/5.8;
    caps.moveTo(x,y-3.2);caps.lineTo(x+w,yb);caps.lineTo(x+w*0.48,yb-0.9*k);caps.lineTo(x+w*0.08,yb+0.5*k);caps.lineTo(x-w*0.42,yb-0.85*k);caps.lineTo(x-w,yb);
    edge.moveTo(x-w,yb);edge.lineTo(x,y-3.2);edge.lineTo(x+w,yb);}
  /* on the hill marks (hillGlyphs): a hill under trees shows the trees, and their snow is below */
  if(st.nSnow)for(const i of M.byP[3]){const b=st.snow[i];if(b<2)continue;nh++;const x=MAP.cx[i],y=MAP.cy[i];
    for(const [ax,ay,hw] of [[x-2.3,y,1.5],[x+1.8,y-0.9,1.7]]){hc.moveTo(ax-hw,ay+0.55);hc.quadraticCurveTo(ax,ay-1.15,ax+hw,ay+0.55);hc.quadraticCurveTo(ax,ay-0.1,ax-hw,ay+0.55);}}
  if(nc){g.fillStyle=sw;g.globalAlpha=dk?0.8:0.95;g.fill(caps);g.globalAlpha=1;g.strokeStyle=M.col.coast;g.lineWidth=1.1/s;g.lineJoin='round';g.stroke(edge);}
  if(nh){g.fillStyle=sw;g.globalAlpha=dk?0.75:0.92;g.fill(hc);g.globalAlpha=1;}
  /* crowns of trees, filled with the season's colour inside the drawn outline, once the trees are big enough to read */
  if(s*HEX_W>=24){const crowns=new Map(),sc=new Path2D();let ns=0;
    for(const i of M.byP[5]){const k=B.grp[i];if(k<0||treeFelled(M.T,i,M.kind))continue;if(st.snow[i]>=2){ns++;const x=MAP.cx[i],y=MAP.cy[i];for(const [dx,dy] of [[-2.4,-0.4],[2.2,1.2]]){sc.moveTo(x+dx+1.3,y+dy-2.2);sc.arc(x+dx,y+dy-2.2,1.3,Math.PI,0,true);}continue;}
      const ck=(k>=54?9:0)+(((k%9)/3)|0)*3+k%3;let e=crowns.get(ck);if(!e)crowns.set(ck,e=[]);e.push(i);}
    for(const [ck,cells] of crowns){const c=seaCrown(st,((ck%9)/3)|0,ck%3,ck>=9);if(!c)continue;const q=new Path2D();
      for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];for(const [dx,dy] of [[-2.4,-0.4],[2.2,1.2]]){q.moveTo(x+dx+1.22,y+dy-1.6);q.arc(x+dx,y+dy-1.6,1.22,0,Math.PI*2);}}
      g.fillStyle=`rgb(${(dk?c[0]*0.7:c[0])|0},${(dk?c[1]*0.7:c[1])|0},${(dk?c[2]*0.7:c[2])|0})`;g.globalAlpha=c[3]*(dk?0.8:1);g.fill(q);}
    g.globalAlpha=1;if(ns){g.fillStyle=sw;g.globalAlpha=0.9;g.fill(sc);g.globalAlpha=1;}}
  seaMs.draw+=performance.now()-t0;
}
/* Agent A's rivers and lakes, when present (typeof RIVERS === 'function'): in winter they freeze where the land
   along them is cold enough, as a pale line of ice over the water following A's own curve. This layer moves itself
   to the end of the list once every module has loaded, so the ice lies on the rivers whatever the merge order. */
const SEA_RIVER_LAYER={stage:'land',kinds:['main','mini','found','visit'],draw:M=>{if(!M.gl)seaRivers(M);}};
MAP_LAYERS.push(SEA_RIVER_LAYER);
setTimeout(()=>{const i=MAP_LAYERS.indexOf(SEA_RIVER_LAYER);if(i>=0&&i<MAP_LAYERS.length-1){MAP_LAYERS.splice(i,1);MAP_LAYERS.push(SEA_RIVER_LAYER);}},0);
function seaFrozen(c,st){st=st||seaState();return c>=0&&c<MAP.N&&st.B.tb[c]+seaShift(st.B.la[(c/MAP.COLS)|0],st.p)<-2;}
/* the frozen stretches of river r, piece by piece, for the 2D map and the land by WebGL alike: f(width, whether a stretch
   starts here, from x, y, bend x, y (none: a straight line), to x, y) */
function seaIcePieces(r,st,f){
  const P=r.pts.slice(),W=Array.isArray(r.w)?r.w.slice():[];if(r.tail){P.push(r.tail);W.push((W[W.length-1]||1)*1.25);}
  const E=P.length-1,m=k=>[(P[k][0]+P[k+1][0])/2,(P[k][1]+P[k+1][1])/2];
  /* piece 0 runs from the source to the first midpoint, piece j bends round point j, the last runs to the mouth */
  const fr=P.map((q,j)=>seaFrozen(cellAt(q[0]+(j===E?0:0.6),q[1]+0.4),st));
  for(let a=0;a<=E;a++){if(!fr[a])continue;let b=a;while(b+1<=E&&fr[b+1])b++;
    if(b>a||E===1){const w=Math.max(0.5,Math.round(Math.max(...W.slice(Math.max(0,a-1),Math.min(E,b+1)).concat([1]))*0.9*2)/2);let [x,y]=a===0?P[0]:m(a-1);
      for(let j=a;j<=b;j++){const q=j===E?P[E]:m(j),bend=j>0&&j<E;f(w,j===a,x,y,bend?P[j][0]:undefined,bend?P[j][1]:undefined,q[0],q[1]);x=q[0];y=q[1];}}
    a=b;}
}
/* a lake is ice once half of its hexes freeze */
const seaLakeIce=(L,st)=>!!L&&Array.isArray(L.cells)&&!!L.cells.length&&L.cells.filter(c=>seaFrozen(c,st)).length*2>=L.cells.length;
const SEA_RIVICE={l:'rgba(238,246,250,.95)',d:'rgba(168,194,208,.72)'},SEA_RIVICE_W=0.8;
function seaRivers(M){
  if(typeof RIVERS!=='function')return;const st=seaState();if(!st.nCold)return;let R=null;try{R=RIVERS();}catch(e){return;}if(!R||!Array.isArray(R.list))return;
  const dk=rlfDark(M.col),g=M.g,s=M.s,hx=s*HEX_W,tier=M.kind==='mini'?2:hx<9?3:hx<20?2:1,bins=new Map(),get=k=>{let p=bins.get(k);if(!p)bins.set(k,p=new Path2D());return p;};
  for(const r of R.list){
    if(!(r.cls>=tier)||!Array.isArray(r.pts)||r.pts.length<2)continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of r.tail?r.pts.concat([r.tail]):r.pts){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}
    if(x1<M.x0||x0>M.x1||y1<M.y0||y0>M.y1)continue;
    let p=null;seaIcePieces(r,st,(w,first,x,y,cx,cy,nx,ny)=>{if(first){p=get(w);p.moveTo(x,y);}if(cx===undefined)p.lineTo(nx,ny);else p.quadraticCurveTo(cx,cy,nx,ny);});
  }
  g.lineCap='round';g.lineJoin='round';g.strokeStyle=SEA_RIVICE[dk?'d':'l'];for(const [w,p] of bins){g.lineWidth=Math.max(w,SEA_RIVICE_W/s);g.stroke(p);}
  if(Array.isArray(R.lakes)){g.fillStyle=g.strokeStyle;for(const L of R.lakes){if(!L||!L.path||!seaLakeIce(L,st))continue;g.globalAlpha=0.9;g.fill(L.path);g.globalAlpha=1;}}
}
function seaTemp(c,p){const B=seaBase();return B.tb[c]+seaShift(B.la[(c/MAP.COLS)|0],p==null?seaPhase():p);}
/* the season and date, stamped in the corner of the main map (in full screen its bar shows them instead) */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],fixed:true,draw:M=>{
  if(mfxTilted(M.cv)||M.w<260||(M.cv.dataset.map==='main'&&mapFsOn('main')))return;const I=seaInfo(),g=M.g,col=M.col,txt=I.sub+' · '+I.day+' '+I.month.slice(0,3);
  g.font='italic 600 12.5px '+MAP_FONT;const tw=g.measureText(txt).width,x=10,y=10,h=22,w=tw+34;if(M.fixed)M.fixed.push([x-2,y-2,w+4,h+4]);
  g.globalAlpha=0.9;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,3);else g.rect(x,y,w,h);g.fillStyle=col.sheet;g.fill();g.globalAlpha=0.35;g.lineWidth=1;g.strokeStyle=col.ink;g.stroke();g.globalAlpha=1;
  seaIcon(g,x+13,y+h/2,I.si,col,rlfDark(col));g.fillStyle=col.ink;g.textAlign='left';g.textBaseline='middle';g.fillText(txt,x+25,y+h/2+0.5);g.textBaseline='alphabetic';
}});
function seaIcon(g,x,y,si,col,dk){
  g.save();g.translate(x,y);g.lineCap='round';g.lineJoin='round';
  if(si===3){g.strokeStyle=dk?'#a9c6d8':'#5b87a3';g.lineWidth=1.3;g.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3+Math.PI/2,c=Math.cos(a)*5.2,s=Math.sin(a)*5.2;g.moveTo(-c,-s);g.lineTo(c,s);}g.stroke();}
  else if(si===0){g.fillStyle=dk?'#7fbf6a':'#5f9e4a';g.beginPath();g.ellipse(-1.6,-0.6,2.2,4.3,-0.6,0,Math.PI*2);g.ellipse(2.2,0.2,1.9,3.6,0.7,0,Math.PI*2);g.fill();g.strokeStyle=col.ink;g.lineWidth=1;g.beginPath();g.moveTo(0.3,5);g.lineTo(0.3,1.5);g.stroke();}
  else if(si===1){g.fillStyle=dk?'#e6b74a':'#d99a1e';g.beginPath();g.arc(0,0,2.9,0,Math.PI*2);g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=1.2;g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4;g.moveTo(Math.cos(a)*4.3,Math.sin(a)*4.3);g.lineTo(Math.cos(a)*5.8,Math.sin(a)*5.8);}g.stroke();}
  else{g.fillStyle=dk?'#d08a3c':'#c0622a';g.rotate(-0.7);g.beginPath();g.moveTo(0,-5.4);g.quadraticCurveTo(4.2,0,0,5.4);g.quadraticCurveTo(-4.2,0,0,-5.4);g.fill();g.strokeStyle=col.sheet;g.lineWidth=0.8;g.beginPath();g.moveTo(0,-4.2);g.lineTo(0,5.6);g.stroke();}
  g.restore();
}

/* ───── weather systems ───── */
const WX_HR=3600e3,WX_K=7,
  WX_TYPES={rain:{n:'Rain',a:'rain',exp:0,att:1,rank:1},storm:{n:'Storm',a:'a storm',exp:-2,att:0.85,rank:3},fog:{n:'Fog',a:'fog',exp:-1,att:1,rank:2},snow:{n:'Snow showers',a:'snow showers',exp:0,att:1,rank:1},
    blizzard:{n:'Blizzard',a:'a blizzard',exp:-2,att:0.85,rank:3},heat:{n:'Heatwave',a:'a heatwave',exp:0,att:1,rank:0},dust:{n:'Dust storm',a:'a dust storm',exp:-1,att:1,rank:2}},
  WX_NAMES=['Ada','Bram','Cora','Dilys','Edda','Fenn','Greta','Hal','Ines','Jory','Kit','Lorna','Mabli','Nye','Orla','Piet','Rhona','Sten','Tamsin','Ulla','Vaughn','Wren','Ysolde','Zeb'],
  WX_COL={rain:[[112,128,146,.42],[150,168,186,.3]],storm:[[80,88,110,.48],[124,136,160,.4]],fog:[[250,250,246,.62],[196,206,212,.3]],snow:[[238,244,252,.5],[206,216,230,.3]],
    blizzard:[[226,234,246,.64],[204,214,230,.4]],heat:[[255,160,80,.16],[255,140,60,.12]],dust:[[198,154,92,.4],[172,130,76,.34]]};
let wxR=null,wxMemo=new Map(),wxOn=null,wxBuf=null,wxWh=new Map();
/* the region's winds: direction by latitude band, a speed that crosses the map in about thirteen hours, a slow veer */
function wxReg(){
  if(wxR&&wxR.id===REG.id&&wxR.W===MAP.W)return wxR;
  const g=REG.geo||{lat:[50,40],wet:0,isles:0.3},lm=(g.lat[0]+g.lat[1])/2,al=Math.abs(lm),h=k=>(hash('wxr:'+REG.id+':'+k)&65535)/65535;
  const west=al<28||al>=63,ang=west?Math.PI-0.18*(lm<0?-1:1):-0.16*(lm<0?-1:1),a=ang+(h(0)-0.5)*0.5,U=MAP.W*0.55/(7*WX_HR),trk=[];
  for(let k=0;k<WX_K;k++){const q=hash('wxk:'+REG.id+':'+k),P=(4+3*((q&1023)/1023))*WX_HR;trk.push({P,o:((q>>>10)&1023)/1023*P});}
  return wxR={id:REG.id,W:MAP.W,wet:g.wet||0,isles:g.isles||0,lm,dx:Math.cos(a),dy:Math.sin(a),U,A:0.4*U,VP:10*WX_HR,ph:h(1)*6.2832,trk};
}
function wxVeer(R,t){const a=((t%R.VP)+R.VP)%R.VP/R.VP*2*Math.PI+R.ph,k=R.A*R.VP/(2*Math.PI);return [k*Math.sin(a),-k*Math.cos(a)];}
function wxMake(k,j,b,L){
  const key=REG.id+':'+k+':'+j;let s=wxMemo.get(key);if(s)return s;
  if(wxMemo.size>80){const now=seaNow();for(const [m,q] of wxMemo)if(q.b+q.L<now-WX_HR||q.b>now+13*WX_HR)wxMemo.delete(m);if(wxMemo.size>120)wxMemo.clear();}
  const R=wxReg(),r=rng(hash('wx:'+key)),tm=b+L/2,pm=seaPhase(tm),hx=HEX_W;
  /* the Southern Reaches: a system that began before SOUTH_AT keeps to the old map, where it always was */
  const wH=SOUTH&&b<SOUTH_AT?FRONT_H:MAP.H,wR=SOUTH&&b<SOUTH_AT?FRONT_ROWS:MAP.ROWS;
  const mx=(0.06+0.88*r())*MAP.W,my=(0.08+0.84*r())*wH,row=clamp(Math.round(my/wH*(wR-1)),0,wR-1),lat=regLat(row),temp=26-(Math.abs(lat)-22)*0.42+seaShift(lat,pm),wet=R.wet,arid=wet<-0.3;
  const W={rain:Math.max(0.4,3+3*Math.max(0,wet)-(arid?2.2:0)),storm:Math.max(0.3,0.8+1.8*Math.max(0,wet)+(temp>16?1.2:0)-(arid?0.4:0)),fog:Math.max(0.3,1.1+(temp>0&&temp<14?1.3:0)+R.isles*0.8-(arid?0.6:0)),
    blizzard:temp<-3?1.4:0,heat:temp>21&&wet<0.6?1.2+Math.max(0,-wet)*2:0,dust:arid&&temp>4?2.5*(-wet):0};
  let tot=0;for(const q in W)tot+=W[q];let u=r()*tot,type='rain';for(const q in W){u-=W[q];if(u<0){type=q;break;}}
  if(type==='rain'&&temp<1)type='snow';if(type==='storm'&&temp<0.5)type='blizzard';
  const z=r(),Z={rain:[(6+4*z)*hx,(14+12*r())*hx],storm:[(5+4*z)*hx,(5+4*z)*hx*(1+0.3*r())],fog:[(10+8*z)*hx,(3.5+3*r())*hx],snow:[(7+4*z)*hx,(12+8*r())*hx],
    blizzard:[(6+4*z)*hx,(8+6*r())*hx],heat:[(14+10*z)*hx,(14+10*z)*hx*(0.8+0.3*r())],dust:[(8+4*z)*hx,(10+6*r())*hx]}[type];
  const sp={rain:1,storm:1.3,fog:0.35,snow:0.9,blizzard:1.1,heat:0.25,dust:1.2}[type]*(0.75+0.5*r()),side=(r()-0.5)*0.5,vx=R.U*sp*(R.dx-R.dy*side),vy=R.U*sp*(R.dy+R.dx*side);
  const [ax,ay]=wxVeer(R,tm),[bx,by]=wxVeer(R,b),th=Math.atan2(vy,vx);
  /* puffs in the system's own frame: a few large ones in the middle and a ring of smaller ones that make a cauliflower edge */
  const el=Math.max(Z[0],Z[1])/Math.min(Z[0],Z[1]),ni=Math.round({rain:6,storm:7,fog:0,snow:6,blizzard:6,heat:5,dust:7}[type]*Math.min(3,el)),ne=type==='fog'?0:clamp(Math.round(8+6*Math.max(Z[0],Z[1])/Math.min(Z[0],Z[1])),10,26),puffs=[];
  for(let q=0;q<ni;q++){const ang=r()*Math.PI*2,rad=Math.sqrt(r())*0.42;puffs.push([Math.cos(ang)*rad,Math.sin(ang)*rad,0.3+0.16*r()]);}
  for(let q=0;q<ne;q++){const ang=(q+r()*0.6)/ne*Math.PI*2,rad=0.5+0.18*r();puffs.push([Math.cos(ang)*rad,Math.sin(ang)*rad,0.17+0.12*r()]);}
  const pts=new Float32Array(420);for(let q=0;q<140;q++){const ang=r()*Math.PI*2,rad=Math.sqrt(r())*0.78;pts[q*3]=Math.cos(ang)*rad;pts[q*3+1]=Math.sin(ang)*rad;pts[q*3+2]=r();}
  s={id:key,k,j,b,L,type,a:Z[0],bb:Z[1],x0:mx-vx*(L/2)-(ax-bx),y0:my-vy*(L/2)-(ay-by),vx,vy,th,cos:Math.cos(th),sin:Math.sin(th),lump:[r()*6.2832,r()*6.2832],seed:r(),puffs,pts,
    name:type==='storm'?'Storm '+WX_NAMES[hash('wxn:'+key)%WX_NAMES.length]:''};
  wxMemo.set(key,s);return s;
}
/* the systems about at time t: {s, x, y, e} with e the strength, rising over the first 15% of a life and fading over the last 22% */
function wxSys(t){
  t=t==null?seaNow():t;const R=wxReg(),out=[];
  for(let k=0;k<WX_K;k++){const T=R.trk[k],j=Math.floor((t-T.o)/T.P),b=T.o+j*T.P,L=k<3?T.P:T.P*(0.35+0.55*((hash('wxl:'+REG.id+':'+k+':'+j)&1023)/1023)),age=t-b;
    if(age>=L)continue;const s=wxMake(k,j,b,L),[vx,vy]=wxVeer(R,t),[ux,uy]=wxVeer(R,b),x=age/L;
    out.push({s,x:s.x0+s.vx*age+vx-ux,y:s.y0+s.vy*age+vy-uy,e:mfxSm(0,0.15,x)*(1-mfxSm(0.78,1,x))});}
  return out;
}
/* distance of a map point from a system's centre, in units of its lumpy edge (1 = edge) */
function wxDist(q,x,y){const s=q.s,dx=x-q.x,dy=y-q.y,u=(dx*s.cos+dy*s.sin)/s.a,v=(-dx*s.sin+dy*s.cos)/s.bb,a=Math.atan2(v,u);return Math.hypot(u,v)/(1+0.13*Math.sin(3*a+s.lump[0])+0.08*Math.sin(5*a+s.lump[1]));}
const wxCore=e=>0.8*(0.6+0.4*e);
/* the weather over a hex: the system that matters most, or null */
function wxOver(cell,t,list){
  if(!(cell>=0&&cell<MAP.N))return null;const x=MAP.cx[cell],y=MAP.cy[cell];let best=null;
  for(const q of list||wxSys(t)){if(q.e<0.3)continue;const d=wxDist(q,x,y);if(d>=wxCore(q.e))continue;const sc=WX_TYPES[q.s.type].rank*10+1-d;if(!best||sc>best.sc)best={s:q.s,e:q.e,d,sc,q};}
  return best;
}
/* how long a hex stays under the same kind of weather, in ms (Infinity beyond twelve hours) */
function wxClears(cell,type,t){t=t==null?seaNow():t;for(let m=5;m<=720;m+=5){const o=wxOver(cell,t+m*60000);if(!o||o.s.type!==type)return m*60000;}return Infinity;}
/* the next system that matters for play arriving over a hex within three hours */
function wxComing(cell,t){t=t==null?seaNow():t;for(let m=5;m<=180;m+=5){const o=wxOver(cell,t+m*60000);if(o&&(WX_TYPES[o.s.type].exp<0))return {o,ms:m*60000};}return null;}
function wxAbout(ms){if(!isFinite(ms))return 'for some hours yet';const m=ms/60000;return m<=50?'in about '+Math.max(5,Math.round(m/5)*5)+' min':'in about '+Math.max(1,Math.round(m/60))+' h';}
function wxLabel(s){return s.name||WX_TYPES[s.type].n;}
function wxPhrase(s){return s.name||WX_TYPES[s.type].a;}
const WX_DIRS=['east','south-east','south','south-west','west','north-west','north','north-east'];
function wxDir(s){return WX_DIRS[((Math.round(Math.atan2(s.vy,s.vx)/(Math.PI/4))%8)+8)%8];}
/* where a system lies: the landmass it covers most, or the coast it lies off */
function wxWhere(q){
  const key=q.s.id+'|'+Math.round(q.x/40)+'|'+Math.round(q.y/40);let w=wxWh.get(key);if(w)return w;if(wxWh.size>200)wxWh.clear();
  const s=q.s,R=Math.max(s.a,s.bb)*wxCore(q.e)*1.15,st=HEX_W*1.3,cnt=new Map();let land=0,sea=0;
  for(let y=q.y-R;y<=q.y+R;y+=st)for(let x=q.x-R;x<=q.x+R;x+=st){if(wxDist(q,x,y)>=wxCore(q.e))continue;const c=cellAt(x,y);if(c<0)continue;if(MAP.T[c]<2){sea++;continue;}land++;const k=MAP.comp[c];if(k>=0&&MAP.comps[k].name)cnt.set(k,(cnt.get(k)||0)+1);}
  let bk=-1,bn=0;for(const [k,n] of cnt)if(n>bn||(n===bn&&k<bk)){bk=k;bn=n;}
  if(bk<0||bn<3){let nd=Infinity;const c0=cellAt(q.x,q.y);for(let k=0;k<MAP.comps.length&&k<40;k++){const C=MAP.comps[k];if(!C.name||C.size<12)continue;for(let m=0;m<C.cells.length;m+=7){const c=C.cells[m],d=Math.hypot(MAP.cx[c]-q.x,MAP.cy[c]-q.y);if(d<nd){nd=d;bk=k;}}}
    w=bk>=0&&nd<Math.max(s.a,s.bb)*1.6?{k:bk,sea:true,txt:'off '+MAP.comps[bk].name}:{k:-1,sea:true,txt:'over the open sea'};}
  else w={k:bk,sea:land<sea*0.4,txt:(land<sea*0.4?'off ':s.type==='fog'||s.type==='heat'?'over ':'across ')+MAP.comps[bk].name};
  wxWh.set(key,w);return w;
}
/* a forecast clause for systems of one kind heading one way: "rain spreading east across Vellorn and off Ostra" */
function wxClause(type,dir,places,name){
  const pre=places.map(w=>w.split(' ')[0]),same=pre.every(x=>x===pre[0]),pl=same&&places.length>1?pre[0]+' '+list(places.map(w=>w.slice(pre[0].length+1))):list(places);
  return {rain:`rain spreading ${dir} ${pl}`,storm:`${name} rolling ${dir} ${pl}`,fog:`fog lingering ${pl}`,snow:`snow showers drifting ${dir} ${pl}`,blizzard:`a blizzard sweeping ${dir} ${pl}`,heat:`a heatwave ${pl.replace(/^across /,'over ')}`,dust:`a dust storm blowing ${dir} ${pl}`}[type];
}
/* the region's forecast: the systems that matter most (alike ones together), then the snow and the ice */
function wxForecast(t){
  t=t==null?seaNow():t;const L=wxSys(t).filter(q=>q.e>0.3).sort((a,b)=>WX_TYPES[b.s.type].rank*2+b.e*Math.max(b.s.a,b.s.bb)/200-(WX_TYPES[a.s.type].rank*2+a.e*Math.max(a.s.a,a.s.bb)/200)||(a.s.id<b.s.id?-1:1));
  const groups=[],by=new Map();
  for(const q of L){const ty=q.s.type,k=ty==='storm'?q.s.id:ty+'|'+(ty==='fog'||ty==='heat'?'':wxDir(q.s)),w=wxWhere(q).txt;let gr=by.get(k);
    if(!gr){if(groups.length>=2)continue;gr={ty,dir:wxDir(q.s),name:q.s.name,places:[]};by.set(k,gr);groups.push(gr);}if(!gr.places.includes(w)&&gr.places.length<3)gr.places.push(w);}
  const parts=groups.map(gr=>wxClause(gr.ty,gr.dir,gr.places,gr.name)),st=seaState(t);
  if(st.nIce>20)parts.push('ice along the northern coasts');else if(st.nCap>0)parts.push('snow on the high passes');
  return parts.length?cap1(parts.join('; '))+'.':'Settled and fair across '+REGION+'.';
}
function wxShown(){if(wxOn==null)wxOn=!!mapOpt('wx',true);return wxOn;}
/* the overlay: a soft cloud sprite per system, cached per zoom band, with rain, snow, dust and lightning drawn live */
let wxTmp=null;
function wxSprite(s,q,dk){
  const key=q+'|'+dk;if(s.cv&&s.ck===key)return s.cv;
  const R=Math.max(s.a,s.bb)*1.2,res=Math.min(1,230/(R*q)),k=q*res,D=Math.max(8,Math.ceil(2*R*k)),c=s.cv&&s.cv.width===D?s.cv:document.createElement('canvas');c.width=c.height=D;
  const g=c.getContext('2d'),C=WX_COL[s.type][dk?1:0],m=Math.min(s.a,s.bb),ty=s.type,rgb=`${C[0]},${C[1]},${C[2]}`;
  /* every system but a turning storm is baked already turned to its heading, so it is drawn without rotation */
  const ro=ty==='storm'?0:s.th,rc=Math.cos(ro),rs=Math.sin(ro),lx=-0.18*rc-0.22*rs,ly=0.18*rs-0.22*rc,Tk=q2=>q2.setTransform(k*rc,k*rs,-k*rs,k*rc,D/2,D/2);
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,D,D);Tk(g);
  const P=s.puffs.map(p=>[p[0]*s.a,p[1]*s.bb,p[2]*m]);
  const puff=(x,y,r,a,col,st)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(st,`rgba(${col},${a*0.85})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);};
  if(ty==='fog'){
    /* fog: pale bands along the wind */
    for(let b=0;b<4;b++){const v=(b-1.5)*0.3*s.bb,len=s.a*(0.9-Math.abs(b-1.5)*0.16),off=(((s.seed*13+b*0.61)%1)-0.5)*0.25*s.a,n=12,ph=s.seed*9+b*1.7;
      for(let j=0;j<n;j++){const u=(j/(n-1)-0.5)*2*len*0.8+off,w=1-Math.pow(Math.abs(j/(n-1)-0.5)*2,3);puff(u,v+Math.sin(u/s.a*3+ph)*0.08*s.bb,(0.2+0.06*w)*s.bb,0.34*w+0.06,'255,255,255',0.35);}}
    g.globalCompositeOperation='source-in';g.setTransform(1,0,0,1,0,0);g.fillStyle=`rgb(${rgb})`;g.fillRect(0,0,D,D);g.globalCompositeOperation='source-over';
  }else{
    /* the body: soft puffs as a mask, coloured, then lit from above and shaded below */
    for(const [x,y,r] of P)puff(x,y,r,0.62,'255,255,255',0.62);
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${rgb})`;g.fillRect(0,0,D,D);
    if(ty!=='heat'&&ty!=='dust'){g.globalCompositeOperation='source-atop';Tk(g);
      for(const [x,y,r] of P.slice(0,10))puff(x+lx*r,y+ly*r,r*0.62,dk?0.16:0.42,'255,255,255',0.3);
      if(ty==='storm'||ty==='rain')for(const [x,y,r] of P.slice(0,7))puff(x*0.7-lx*0.7*r,y*0.7-ly*0.7*r,r*0.75,dk?0.32:0.26,'18,22,34',0.4);
      if(ty==='storm'){/* the eye and spiral bands of a turning storm */
        puff(0,0,m*0.22,dk?0.34:0.26,'14,18,30',0.3);g.strokeStyle=dk?'rgba(220,230,245,.35)':'rgba(255,255,255,.6)';g.lineWidth=1.3/k;g.lineCap='round';
        for(let a=0;a<3;a++){g.beginPath();for(let u=0;u<=1;u+=0.08){const th=a*2.0944+s.seed*6+u*2.3,r=m*(0.16+0.5*u);if(u)g.lineTo(Math.cos(th)*r,Math.sin(th)*r);else g.moveTo(Math.cos(th)*r,Math.sin(th)*r);}g.stroke();}}
      /* an engraved edge, the outer outline of the puffs only, while the system is small on screen */
      const oa=clamp((300-R*q)/200,0,1)*(dk?0.34:0.42);if(oa>0.02){
      if(!wxTmp)wxTmp=document.createElement('canvas');if(wxTmp.width<D||wxTmp.height<D){wxTmp.width=Math.max(wxTmp.width,D);wxTmp.height=Math.max(wxTmp.height,D);}
      const o=wxTmp.getContext('2d');o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,D,D);Tk(o);o.beginPath();for(const [x,y,r] of P){o.moveTo(x+r*0.78,y);o.arc(x,y,r*0.78,0,6.2832);}
      o.lineWidth=2/k;o.strokeStyle=dk?'rgb(206,218,232)':'rgb(52,62,84)';o.stroke();o.globalCompositeOperation='destination-out';o.fill();o.globalCompositeOperation='source-over';
      g.globalCompositeOperation='source-over';g.setTransform(1,0,0,1,0,0);g.globalAlpha=oa;g.drawImage(wxTmp,0,0,D,D,0,0,D,D);g.globalAlpha=1;}}
    g.globalCompositeOperation='source-over';
  }
  s.cv=c;s.ck=key;s.cD=D;s.cK=k;return c;
}
function wxDrawOne(f,g,q,t,rm,X,Y){
  const s=q.s,dk=f.dk,core=wxCore(q.e),C=WX_COL[s.type][dk?1:0],bq=Math.pow(2,Math.round(Math.log2(f.s)*2)/2),cv=wxSprite(s,bq,dk);
  const breath=rm?1:0.93+0.07*Math.sin(t*0.45+s.seed*20),sc=f.s/s.cK*core/0.8;
  g.save();g.translate(X,Y);if(s.type==='storm')g.rotate(s.th+(rm?0:t*0.012));g.scale(sc,sc);g.globalAlpha=Math.min(1,C[3]*breath*(0.35+0.65*q.e));g.drawImage(cv,-s.cD/2,-s.cD/2);g.restore();
  const am=Math.min(s.a,s.bb)*f.s*core;if(am<20)return;
  const n=Math.min(140,Math.round(Math.PI*s.a*s.bb*f.s*f.s*core*core/(s.type==='blizzard'?700:1100))),P=s.pts,cs=s.cos,sn=s.sin,A=s.a*f.s*core,Bb=s.bb*f.s*core,wx=s.cos;
  const at=k=>{const u=P[k*3]*A,v=P[k*3+1]*Bb;return [X+u*cs-v*sn,Y+u*sn+v*cs,P[k*3+2]];};
  if(s.type==='rain'||s.type==='storm'){const p=new Path2D();for(let k=0;k<n;k++){const [x,y,ph]=at(k),c=rm?ph:(t*1.6+ph)%1,dy=(c-0.5)*14;if(c>0.85)continue;p.moveTo(x-wx*2,y+dy-4);p.lineTo(x+wx*2,y+dy+4);}
    g.strokeStyle=dk?'rgba(170,190,210,.5)':'rgba(84,104,128,.42)';g.lineWidth=1;g.lineCap='round';g.stroke(p);}
  else if(s.type==='snow'||s.type==='blizzard'){const p=new Path2D(),bz=s.type==='blizzard';for(let k=0;k<n;k++){const [x0,y0,ph]=at(k),c=rm?ph:(t*(bz?0.6:0.3)+ph)%1,x=x0+(bz?(c-0.5)*18*wx:(rm?0:Math.sin(t*1.1+ph*6.28)*1.6)),y=y0+(c-0.5)*10,r=bz?1.35:1.1;p.moveTo(x+r,y);p.arc(x,y,r,0,6.2832);}
    g.fillStyle=dk?'rgba(225,235,245,.7)':'rgba(255,255,255,.95)';g.fill(p);if(!dk){g.strokeStyle='rgba(120,140,160,.35)';g.lineWidth=0.6;g.stroke(p);}}
  else if(s.type==='dust'){const p=new Path2D();for(let k=0;k<n;k++){const [x0,y0,ph]=at(k),c=rm?ph:(t*0.8+ph)%1,o=(c-0.5)*20,x=x0+o*s.cos,y=y0+o*s.sin;p.rect(x-0.7,y-0.7,1.4,1.4);}g.fillStyle=dk?'rgba(214,170,110,.6)':'rgba(150,108,58,.55)';g.fill(p);}
  else if(s.type==='heat'&&am>60){const p=new Path2D();for(let k=0;k<5;k++){const y=Y+(k-2)*Bb*0.28,w=A*0.6*(1-Math.abs(k-2)*0.2);for(let x=-w;x<=w;x+=4){const yy=y+Math.sin(x*0.15+(rm?0:t*1.4)+k)*1.6;if(x===-w)p.moveTo(X+x,yy);else p.lineTo(X+x,yy);}}g.strokeStyle=dk?'rgba(255,170,90,.22)':'rgba(214,110,40,.2)';g.lineWidth=1;g.stroke(p);}
  if(s.type==='storm'&&!rm&&!(typeof axNoFlash==='function'&&axNoFlash())){const per=13+6*s.seed,u=(t+s.seed*40)%per;if(u<0.22){const a=1-u/0.22,rg=g.createRadialGradient(X,Y,0,X,Y,A*0.7);rg.addColorStop(0,`rgba(255,252,230,${(0.32*a).toFixed(3)})`);rg.addColorStop(1,'rgba(255,252,230,0)');g.fillStyle=rg;g.fillRect(X-A,Y-A,2*A,2*A);
    if(A>45){const r=rng(hash(s.id+':'+Math.floor((t+s.seed*40)/per))),p=new Path2D();let x=X+(r()-0.5)*A*0.5,y=Y-A*0.25;p.moveTo(x,y);for(let k=0;k<5;k++){x+=(r()-0.5)*A*0.14;y+=A*0.09;p.lineTo(x,y);}g.strokeStyle=`rgba(255,248,214,${(0.85*a).toFixed(3)})`;g.lineWidth=1.4;g.stroke(p);}}}
}
MFX_LAYERS.push({
  busy:(f,rm)=>!rm&&!!f.wxAny&&(f.kind==='main'||f.kind==='visit')&&wxShown(),
  build:(f,T)=>{f.wxCap=null;if(f.kind!=='main'&&f.kind!=='visit')return;const i=T.list.findIndex(x=>x.me);if(i>=0&&T.count[i])f.wxCap=[MAP.cx[T.list[i].cap]*f.s+f.ox,MAP.cy[T.list[i].cap]*f.s+f.oy];},
  draw:(f,g,t,rm)=>{
    f.wxAny=false;if((f.kind!=='main'&&f.kind!=='visit')||!wxShown())return;const t0=performance.now(),L=wxSys(rm?Math.floor(seaNow()/60000)*60000:undefined),cap=f.wxCap,capR=Math.max(34,2.6*HEX_W*f.s),near=[];let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;
    for(const q of L){
      const X=q.x*f.s+f.ox,Y=q.y*f.s+f.oy,Rs=Math.max(q.s.a,q.s.bb)*1.2*f.s*wxCore(q.e)/0.8;if(X+Rs<0||Y+Rs<0||X-Rs>f.w||Y-Rs>f.h||q.e<0.02)continue;f.wxAny=true;
      if(cap&&Math.hypot(cap[0]-X,cap[1]-Y)<Rs+capR){near.push([q,X,Y]);bx0=Math.min(bx0,X-Rs);by0=Math.min(by0,Y-Rs);bx1=Math.max(bx1,X+Rs);by1=Math.max(by1,Y+Rs);}
      else wxDrawOne(f,g,q,t,rm,X,Y);
    }
    if(near.length){
      /* lighter over your own capital: the systems round it go on a buffer, are thinned out round the capital, then laid on */
      const W=f.ov.width,H=f.ov.height,d=f.dpr,sx=Math.max(0,Math.floor(bx0*d)),sy=Math.max(0,Math.floor(by0*d)),sw=Math.min(W,Math.ceil(bx1*d))-sx,sh=Math.min(H,Math.ceil(by1*d))-sy;
      if(sw>0&&sh>0){if(!wxBuf)wxBuf=document.createElement('canvas');if(wxBuf.width!==W||wxBuf.height!==H){wxBuf.width=W;wxBuf.height=H;}
        const b=wxBuf.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(sx,sy,sw,sh);b.setTransform(d,0,0,d,0,0);b.globalAlpha=1;for(const [q,X,Y] of near)wxDrawOne(f,b,q,t,rm,X,Y);
        b.globalAlpha=1;b.globalCompositeOperation='destination-out';const rg=b.createRadialGradient(cap[0],cap[1],0,cap[0],cap[1],capR);rg.addColorStop(0,'rgba(0,0,0,.72)');rg.addColorStop(0.55,'rgba(0,0,0,.45)');rg.addColorStop(1,'rgba(0,0,0,0)');
        b.fillStyle=rg;b.fillRect(cap[0]-capR,cap[1]-capR,2*capR,2*capR);b.globalCompositeOperation='source-over';
        g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(wxBuf,sx,sy,sw,sh,sx,sy,sw,sh);g.restore();}
    }
    seaMs.wx=(seaMs.wx||0)+performance.now()-t0;seaMs.wxn=(seaMs.wxn||0)+1;
  }});

/* ───── controls, legend, tips, the side panel and play ───── */
function wxFcHTML(){const I=seaInfo(),S2=seaCrosses()?seaInfo(I.t,-1):null;return `<b>${esc(I.sub)}, ${I.day} ${esc(I.month)}.</b> ${esc(wxForecast())} <span class="wx-next">${esc(seaNextText(I))}${S2?` South of the equator it is ${esc(S2.sub.toLowerCase())}.`:''}</span>`;}
MAP_CONTROLS.push(()=>`<label class="mig-tog mfx-tog wx-tog" title="Weather systems drift across the region with the wind. Storms and blizzards weaken attacks; storms, blizzards, fog and dust hinder expeditions. They count whether shown or not."><input type="checkbox" data-wx${wxShown()?' checked':''}> Weather</label><p class="wx-fc" aria-live="off">${wxFcHTML()}</p>`);
/* the date and forecast under the map move on while the page stays open */
function wxLegendTick(){const els=document.querySelectorAll('.wx-fc');if(!els.length)return;const h=wxFcHTML();els.forEach(e=>{if(e.innerHTML!==h)e.innerHTML=h;});}
setInterval(wxLegendTick,30000);
MAP_LEGEND.push(()=>`<span class="lg"><i class="lg-wx lg-wx-snow"></i>Snow and sea ice</span><span class="lg" title="Attacks into a hex under a storm or blizzard are 15% weaker, and expeditions to it roll 2 lower"><i class="lg-wx lg-wx-storm"></i>Storm or blizzard</span><span class="lg" title="Expeditions to a site under fog or a dust storm roll 1 lower"><i class="lg-wx lg-wx-fog"></i>Fog or dust</span><span class="lg" title="Rain, snow showers and heatwaves are only weather"><i class="lg-wx lg-wx-rain"></i>Rain or snow</span>`);
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||el.dataset.wx==null)return;wxOn=!!el.checked;setMapOpt('wx',wxOn);});
function seaCellNote(cell){
  if(!(cell>=0))return '';const st=seaState(),t=MAP.T[cell];
  if(t>=2&&st.snow[cell]>=(t===4?1:2))return t===4?'Snow-capped':'Under snow';
  if(t===1&&st.ice[cell])return 'Sea ice';return '';
}
function wxTip(cell){
  if(!(cell>=0))return '';const o=wxOver(cell),parts=[],sn=seaCellNote(cell);if(sn)parts.push(sn);
  if(o)parts.push(wxLabel(o.s)+', clearing '+wxAbout(wxClears(cell,o.s.type)));
  return parts.join(' · ');
}
MAP_TIP.push(c=>(c.kind==='main'||c.kind==='visit')&&c.cell>=0?wxTip(c.cell):null);
function wxPanel(cell,site){
  const I=seaInfo(),o=wxOver(cell),sn=seaCellNote(cell),T=WX_TYPES;let txt;
  if(o){const ty=T[o.s.type],cl=wxClears(cell,o.s.type),fx=[];if(ty.att<1)fx.push('attacks into it are 15% weaker');if(ty.exp<0)fx.push(`expeditions here roll ${Math.abs(ty.exp)} lower`);
    txt=`${cap1(wxPhrase(o.s))} over this hex, clearing ${wxAbout(cl)}${fx.length?': '+list(fx):''}.`;}
  else{const c=wxComing(cell);txt=c?`Fair for now; ${wxPhrase(c.o.s)} arrives ${wxAbout(c.ms)}.`:'Fair weather.';}
  return `<p class="mp-note wx-note"><b>${esc(I.sub)}.</b> ${esc(txt)}${sn?' '+esc(sn)+'.':''}</p>`;
}
MAP_PANEL.push(ctx=>{if(!S.nation||cellOf(S.nation.loc)<0)return '';const site=S.mapSite!=null&&SITES[S.mapSite]?SITES[S.mapSite].c:null,cell=site!=null&&ctx.cell==null?site:ctx.cell;return cell!=null&&cell>=0?wxPanel(cell,site):'';});
BATTLE_MODS.push((T,cell)=>{const o=wxOver(cell);if(!o||WX_TYPES[o.s.type].att>=1)return null;return {att:WX_TYPES[o.s.type].att,note:`${cap1(wxPhrase(o.s))} over the hex: your attack is 15% weaker.`};});
EXP_MODS.push((n,si)=>{const st=SITES[si];if(!st)return [];const o=wxOver(st.c);if(!o||WX_TYPES[o.s.type].exp>=0)return [];return [[(o.s.type==='storm'?'a storm':wxPhrase(o.s))+' over the site',WX_TYPES[o.s.type].exp]];});
function wxSiteNote(si){const st=SITES[si];if(!st)return '';const o=wxOver(st.c);return o&&WX_TYPES[o.s.type].exp<0?` · ${o.s.type==='storm'?'a storm':wxPhrase(o.s)} over the site, −${Math.abs(WX_TYPES[o.s.type].exp)}`:'';}

/* ───── the Daily Dispatch's weather box: the season and the systems over the region's lands, from the same model ───── */
const WX_DSP={rain:['rain spreading {d}','showers moving {d}','a band of rain heading {d}','rain, then more rain'],storm:['{n} rolling {d}','gales and thunder as {n} passes','{n}, umbrellas inside out','{n}: batten down the ministries'],
  fog:['thick fog','fog banks lingering','fog, visibility one civil servant','a sea fret rolling in'],snow:['snow showers drifting {d}','light snow, heavy opinions','snow settling on the statues'],
  blizzard:['a blizzard, roads closed','heavy snow and drifts','blizzards: stay in and legislate'],heat:['a heatwave','sweltering','sunshine, relentless','dry heat, tempers warmer'],dust:['a dust storm blowing {d}','dust, and plenty of it','a sandstorm by noon'],
  cold:['clear and frosty','bright and bitter','ice on the ministry steps'],cool:['bright spells between meetings','grey, then greyer','brisk winds','low cloud'],mild:['sunny intervals','mild and agreeable','a pleasant breeze','cloud, briefly'],warm:['hot','sunshine, relentless','dry heat','humid']};
function wxDispatch(no,old){
  try{
    const now=seaNow(),live=no>=dspNoOf(Date.now()),t=live?Math.floor(now/60000)*60000:dspStartOf(no+1)-60000,I=seaInfo(t),r=rng(dspH(no,'wx10')),pick=a=>a[Math.floor(r()*a.length)];
    const L=wxSys(t).filter(q=>q.e>0.3).sort((a,b)=>WX_TYPES[b.s.type].rank-WX_TYPES[a.s.type].rank||b.e-a.e||(a.s.id<b.s.id?-1:1)),used=new Set(),out=[];
    const animals=NPC_NATIONS.map(x=>x.animal).filter(Boolean),tail=()=>DSP_WX_TAIL[Math.floor(r()*DSP_WX_TAIL.length)].replace('{As}',plural(animals.length?animals[Math.floor(r()*animals.length)]:'otter'));
    const tempAt=(k,dt)=>{const C=MAP.comps[k],c=C.cells[Math.floor(C.cells.length/2)];return Math.round(seaTemp(c,I.p)+dt+(r()-0.5)*3);};
    for(const q of L){if(out.length>=3)break;const w=wxWhere(q);if(w.k<0||used.has(w.k))continue;used.add(w.k);
      const c=pick(WX_DSP[q.s.type]).replace('{d}',wxDir(q.s)).replace('{n}',q.s.name||'a storm'),dt={storm:-2,rain:-1,fog:-1,snow:-1,blizzard:-3,heat:5,dust:2}[q.s.type];
      out.push({p:dspClean(MAP.comps[w.k].name,40),c:(w.sea?c+' offshore':c)+', '+tail(),d:tempAt(w.k,dt)});}
    for(let k=0;k<MAP.comps.length&&out.length<3;k++){const C=MAP.comps[k];if(!C.name||C.size<30||used.has(k))continue;used.add(k);
      const d=tempAt(k,0),band=d<3?'cold':d<11?'cool':d<19?'mild':'warm',cold=c=>MAP.T[c]===4&&seaTemp(c,I.p)-14<=-0.25,peaks=C.cells.some(cold);
      out.push({p:dspClean(C.name,40),c:pick(WX_DSP[band])+(peaks&&r()<0.6?', snow on the high passes'+mrSnowOf(C.cells,cold):', '+tail()),d});}
    if(!out.length)return old;out.season=I.sub;return out;
  }catch(e){return old;}
}

HELP_EXT.push({k:'seasons',t:'Seasons and weather',body:()=>`<p>The map follows the <b>real calendar</b>, the same for every player: the date in its corner is today’s date in UTC, so it turns at midnight UTC, and the seasons go with it. Winter runs from December to February, spring from March to May, summer from June to August and autumn from September to November, so a season lasts about <b>three months</b>. ${seaHelpNow()} Nations and leaders still grow a year older every two real days, and day and night on the map keep a quicker clock of their own, about eight minutes from one dawn to the next.</p>
<p>${seaHelpHemi()} In winter snow settles on the mountains wherever it is cold enough, and on the high peaks of the far north it never melts. Hills far north whiten in deep winter, the flat land of the far north lies under snow, and cold shallow coasts freeze into sea ice. Forests come into fresh leaf in spring, darken in summer, turn gold and russet in autumn and stand bare in winter; fields go green, gold, brown and pale. Snow and ice are scenery: they change no yields and no borders.</p>
<p>Weather systems drift across the region with the prevailing wind: westerlies in the middle latitudes, easterlies in the tropics and the far north. Three to seven are about at any time and each lasts from about one and a half to seven hours. Wet regions see more rain and storms, cold ones snow and blizzards, dry ones dust storms and summer heatwaves. Every player sees the same sky.</p>
<ul><li><b>Storms and blizzards:</b> an attack into a hex under one is <b>15% weaker</b>, and an expedition sent to a site under one rolls <b>2 lower</b>.</li><li><b>Fog and dust storms:</b> an expedition sent to a site under one rolls <b>1 lower</b>.</li><li><b>Rain, snow showers and heatwaves</b> are only weather.</li></ul>
<p>The weather that counts is the weather when you attack or when the expedition sets out. Hover over a hex or select it to see what is overhead and when it should clear, and read the forecast under the map. The Weather switch hides the clouds; it does not stop the weather. The Daily Dispatch’s weather box reports the same systems.</p>`});

/* test hook: move the clock (ms since the epoch) or release it with null */
function seaDebug(o){if(o&&'t' in o){seaClock=o.t;wxWh.clear();redrawMaps();wxLegendTick();}return {clock:seaClock,info:seaInfo(),ms:{...seaMs},bmpKey:seaBmpK,sys:wxSys().map(q=>({id:q.s.id,type:q.s.type,x:+q.x.toFixed(2),y:+q.y.toFixed(2),e:+q.e.toFixed(3),a:q.s.a,b:q.s.bb,name:q.s.name}))};}

/* ───────── Round 10 (B): trade routes you can see ─────────
   Every active trade deal in the region is drawn as a route between the two capitals: a road over land, a
   sea lane from port to port, or a road to the port, a lane and a road on. Caravans, trains and ships move
   along it in the animated overlay, both ways, as many as the goods each side sends.
   Paths run over the hex grid on whole-number costs: flat land 10, hills 22, mountains 60, sea 5, plus a port
   charge where a route goes on board or ashore (6 at a harbour city of either partner, 24 on either partner's
   coast, 90 on anyone else's). Partners on one landmass travel by road, along a shortest-path tree grown from
   the busier partner (see trTree); others by A* (its estimate weighted by 1.4, for speed). Every tie is broken
   by a fixed rule and then by cell number, so every viewer finds the same path. Paths are cached by the
   capitals, the coasts and harbours the two partners hold, and the reclaimed land.
   Blockades: a sea lane is blockaded when a nation at war with either partner has a navy (the navalFleet
   law) and holds coast within TR_BLK_R hexes of a sea hex of the lane. economy() then delivers half of the
   deal both ways, or three quarters when either partner has a navy of its own to escort the convoys. It is
   worked out from the shared records alone, so both partners (and every other viewer) agree.
   Sabotage: a successful covert “sabotage a trade deal” (Round 9) stalls the convoys of the deal it hit for
   12 hours, with a spark on the route. That effect itself is unchanged (the target loses a shipment). */
const TR_BLK_R=3,TR_BLK_CUT=0.5,TR_ESC_CUT=0.75,TR_SAB_MS=12*3600e3,TR_LC=[0,0,10,22,60],TR_SEA=5,TR_RAIL=0.12;
const TR_V={land:HEX_W/2.4,rail:HEX_W/1.3,sea:HEX_W/1.5};
function trOn(){return mapOpt('trade',true)!==false;}

/* ── paths ── */
let trBuf=null;
function trBufs(){
  const N=MAP.N;
  if(!trBuf||trBuf.N!==N){
    const AQ=new Int32Array(N),AR=new Int32Array(N);
    for(let i=0;i<N;i++){const r=Math.floor(i/MAP.COLS),c=i%MAP.COLS;AQ[i]=c-(r-(r&1))/2;AR[i]=r;}
    /* heap keys are priority*CM+cell: CM, a power of two above every cell number (once a fixed 65536, which most maps
       outgrow: their southern cells came out as other cells, so routes there failed) */
    trBuf={N,CM:2**Math.max(16,Math.ceil(Math.log2(N+1))),AQ,AR,g:new Int32Array(N),st:new Int32Array(N),cl:new Int32Array(N),par:new Int32Array(N),gen:0,hp:new Float64Array(8192)};
  }
  return trBuf;
}
/* A* from src to dst; land: roads only. pc(c) is the charge for boarding or landing at land cell c. */
function trSearch(src,dst,land,pc){
  const B=trBufs(),{AQ,AR,g,st,cl,par,CM}=B,gen=++B.gen,nbr=MAP.nbr,TT=MAP.T,hw=land?10:TR_SEA*1.4;
  const qd=AQ[dst],rd=AR[dst],x0=MAP.cx[src],y0=MAP.cy[src],dx=wrapDx(MAP.cx[dst]-x0),dy=MAP.cy[dst]-y0,nl=(Math.abs(dx)+Math.abs(dy))||1,QC=MAP.COLS;
  const hd=(a,b)=>(Math.abs(a)+Math.abs(b)+Math.abs(a+b))/2,H=i=>{const a=AQ[i]-qd,b=AR[i]-rd;return hw*Math.min(hd(a,b),hd(a-QC,b),hd(a+QC,b));};
  const D=i=>Math.min(1023,Math.floor(Math.abs(wrapDx(MAP.cx[i]-x0)*dy-(MAP.cy[i]-y0)*dx)/nl/2.5));
  let hp=B.hp,n=0;
  const push=k=>{if(n>=hp.length){const b=new Float64Array(hp.length*2);b.set(hp);hp=B.hp=b;}let i=n++;while(i>0){const p=(i-1)>>1;if(hp[p]<=k)break;hp[i]=hp[p];i=p;}hp[i]=k;};
  const pop=()=>{const top=hp[0],last=hp[--n];if(n>0){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hp[c+1]<hp[c])c++;if(hp[c]>=last)break;hp[i]=hp[c];i=c;}hp[i]=last;}return top;};
  g[src]=0;st[src]=gen;par[src]=-1;push((H(src)*1024+D(src))*CM+src);
  let found=false;
  while(n){
    const k=pop(),c=k%CM;
    if(cl[c]===gen)continue;cl[c]=gen;
    if(c===dst){found=true;break;}
    const gc=g[c],wc=TT[c]<2;
    for(let e=0;e<6;e++){
      const j=nbr[c*6+e];if(j<0||cl[j]===gen)continue;
      const tj=TT[j],wj=tj<2;if(land&&wj)continue;
      let ng=gc+(wj?TR_SEA:TR_LC[tj]);
      if(wj!==wc)ng+=pc(wc?j:c);
      if(st[j]!==gen||ng<g[j]){st[j]=gen;g[j]=ng;par[j]=c;push(((ng+H(j))*1024+D(j))*CM+j);}
    }
  }
  if(!found)return null;
  const out=[];for(let c=dst;c>=0;c=par[c])out.push(c);
  return {cells:out.reverse(),cost:g[dst]};
}
let trCoastK=null,trCoastV=[];
function trCoast(){if(trCoastK!==RECL.sig){trCoastK=RECL.sig;trCoastV=[];for(let i=0;i<MAP.N;i++)if(MAP.T[i]>=2&&isCoastal(i))trCoastV.push(i);}return trCoastV;}
/* per territory: a signature of each nation's coast and harbours (what its routes depend on) */
const trPortMemo=new WeakMap();
function trPorts(T){
  let v=trPortMemo.get(T);if(v&&v.k===RECL.sig)return v;
  const L=T.list.length,sig=new Uint32Array(L),harb=new Set(),hk=b=>b==='harbour'||(b&&b.k==='harbour');
  T.list.forEach((x,i)=>{
    const cs=x.npc?npcCities(x.id).filter(c=>!(typeof npcGone==='function'&&npcGone(x.id,c))):cityList(x.n);
    for(const c of cs)if((c.b||[]).some(hk)&&T.owner[c.c]===i&&isCoastal(c.c)){harb.add(c.c);sig[i]=Math.imul(sig[i]^(c.c+65536),16777619)>>>0;}
  });
  const cnt=new Int32Array(L);for(const c of trCoast()){const o=T.owner[c];if(o>=0){sig[o]=Math.imul(sig[o]^c,16777619)>>>0;cnt[o]++;}}
  v={k:RECL.sig,sig,harb,cnt};trPortMemo.set(T,v);return v;
}
/* Roads on one landmass come from a shortest-path tree grown from the hub of the pair (the partner with more
   deals, then the lower id). Ties go to the cell nearer one of the six straight lines out of the hub, so roads
   leave a capital along a few trunks and branch off them, instead of running side by side. */
const trTrees=new Map();
function trTree(src){
  const key=RECL.sig+'|'+src;let t=trTrees.get(key);if(t)return t;
  const B=trBufs(),{AQ,AR,g,st,cl,par,CM}=B,gen=++B.gen,nbr=MAP.nbr,TT=MAP.T,q0=AQ[src],r0=AR[src];
  const D=i=>{const a=Math.abs(AQ[i]-q0),b=Math.abs(AR[i]-r0),c=Math.abs(AQ[i]-q0+AR[i]-r0);return Math.min(1023,a<b?(a<c?a:c):(b<c?b:c));};
  let hp=B.hp,n=0;
  const push=k=>{if(n>=hp.length){const b=new Float64Array(hp.length*2);b.set(hp);hp=B.hp=b;}let i=n++;while(i>0){const p=(i-1)>>1;if(hp[p]<=k)break;hp[i]=hp[p];i=p;}hp[i]=k;};
  const pop=()=>{const top=hp[0],last=hp[--n];if(n>0){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hp[c+1]<hp[c])c++;if(hp[c]>=last)break;hp[i]=hp[c];i=c;}hp[i]=last;}return top;};
  g[src]=0;st[src]=gen;par[src]=-1;push(src);
  while(n){
    const k=pop(),c=k%CM;if(cl[c]===gen)continue;cl[c]=gen;const gc=g[c];
    for(let e=0;e<6;e++){const j=nbr[c*6+e];if(j<0||cl[j]===gen||TT[j]<2)continue;const ng=gc+TR_LC[TT[j]];
      if(st[j]!==gen||ng<g[j]){st[j]=gen;g[j]=ng;par[j]=c;push((ng*1024+D(j))*CM+j);}}
  }
  const P2=new Int32Array(MAP.N).fill(-2),G2=new Int32Array(MAP.N);
  for(let i=0;i<MAP.N;i++)if(cl[i]===gen){P2[i]=par[i];G2[i]=g[i];}
  t={par:P2,g:G2};
  if(trTrees.size>24)trTrees.delete(trTrees.keys().next().value);
  trTrees.set(key,t);return t;
}
function trTreePath(src,dst){const t=trTree(src);if(t.par[dst]===-2)return null;const out=[];for(let c=dst;c>=0;c=t.par[c])out.push(c);return {cells:out.reverse(),cost:t.g[dst]};}
/* deals per nation (suspended ones aside), which picks each pair's hub */
const trDegMemo=new WeakMap();
function trDeg(active){let m=trDegMemo.get(active);if(m)return m;m=new Map();for(const d of active||[]){if(d.sus)continue;m.set(d.a,(m.get(d.a)||0)+1);m.set(d.b,(m.get(d.b)||0)+1);}trDegMemo.set(active,m);return m;}
const trPaths=new Map();let trPathMs=0,trPathMax=0,trPathMaxK='';
function trPath(T,ai,bi,deg){
  {const da=(deg&&deg.get(T.list[ai].id))||0,db=(deg&&deg.get(T.list[bi].id))||0;if(db>da||(db===da&&T.list[bi].id<T.list[ai].id)){const q=ai;ai=bi;bi=q;}}
  const A=T.list[ai],B=T.list[bi],ps=trPorts(T),key=REG.id+'|'+RECL.sig+'|'+A.cap+'|'+B.cap+'|'+ps.sig[ai]+'|'+ps.sig[bi];
  let P=trPaths.get(key);if(P)return P;
  const t0=performance.now(),pc=c=>{const o=T.owner[c];return o===ai||o===bi?(ps.harb.has(c)?6:24):90;};
  let r=null;
  if(MAP.comp[A.cap]>=0&&MAP.comp[A.cap]===MAP.comp[B.cap]){
    r=trTreePath(A.cap,B.cap);
    /* a road far longer than the crow flies: ships along the coast may be quicker */
    if(r&&r.cells.length>2*hexDist(A.cap,B.cap)+12){const m=trSearch(A.cap,B.cap,false,pc);if(m&&m.cost<r.cost)r=m;}
  }
  if(!r)r=trSearch(A.cap,B.cap,false,pc);
  P=trGeo(r?r.cells:[A.cap,B.cap]);P.key=key;P.a=A.id;P.b=B.id;
  {const dt=performance.now()-t0;trPathMs+=dt;if(dt>trPathMax){trPathMax=dt;trPathMaxK=key+'|'+P.nr+'|'+P.ns;}}
  if(trPaths.size>240)trPaths.delete(trPaths.keys().next().value);
  trPaths.set(key,P);return P;
}
function trSees(a,b){
  const ax=MAP.cx[a],ay=MAP.cy[a],dx=wrapDx(MAP.cx[b]-ax),dy=MAP.cy[b]-ay,n=Math.ceil(Math.hypot(dx,dy)/(HEX_R*0.5));
  for(let k=1;k<n;k++){const c=cellAt(ax+dx*k/n,ay+dy*k/n);if(c===a||c===b)continue;if(c<0||MAP.T[c]>=2)return false;}
  return true;
}
/* a sea lane runs straight wherever the water allows: pull the string between the cells */
function trPull(cells){
  const n=cells.length,out=[cells[0]];let i=0;
  while(i<n-1){let j=i+1;while(j+1<n&&trSees(cells[i],cells[j+1]))j++;out.push(cells[j]);i=j;}
  return out.map(c=>[MAP.cx[c],MAP.cy[c]]);
}
function trChaikin(p,it){for(let k=0;k<it&&p.length>2;k++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);}q.push(p[p.length-1]);p=q;}return p;}
/* the drawn parts (smoothed, map units, with the length along each) and one polyline for the convoys
   (SEA[k]: the stretch k-1 → k is at sea) */
function trGeo(cells){
  const TT=MAP.T,segs=[];let k=0;
  while(k<cells.length){const w=TT[cells[k]]<2;let j=k;while(j<cells.length&&(TT[cells[j]]<2)===w)j++;const run=cells.slice(k,j);if(w){if(k>0)run.unshift(cells[k-1]);if(j<cells.length)run.push(cells[j]);}segs.push({sea:w,cells:run});k=j;}
  const parts=[],X=[],Y=[],SEA=[],ports=[];let nr=0,ns=0;
  let ref=MAP.cx[cells[0]];
  for(const sg of segs){
    if(sg.cells.length<2)continue;
    const raw=sg.sea?trPull(sg.cells):sg.cells.map(c=>[MAP.cx[c],MAP.cy[c]]);for(const q of raw){q[0]=wrapNear(q[0],ref);ref=q[0];}
    const p=trChaikin(raw,sg.sea?3:2),n=p.length;
    const pt={sea:sg.sea,X:new Float32Array(n),Y:new Float32Array(n),C:new Float32Array(n)};
    for(let i=0;i<n;i++){pt.X[i]=p[i][0];pt.Y[i]=p[i][1];if(i)pt.C[i]=pt.C[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);}
    parts.push(pt);
    if(sg.sea){ns+=sg.cells.length-2;ports.push(sg.cells[0],sg.cells[sg.cells.length-1]);}else nr+=sg.cells.length-1;
    for(let i=X.length?1:0;i<n;i++){X.push(p[i][0]);Y.push(p[i][1]);SEA.push(sg.sea?1:0);}
  }
  if(!X.length){X.push(MAP.cx[cells[0]]);Y.push(MAP.cy[cells[0]]);SEA.push(0);}
  const CL=new Float32Array(X.length);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<X.length;i++){if(i)CL[i]=CL[i-1]+Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1]);x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);y0=Math.min(y0,Y[i]);y1=Math.max(y1,Y[i]);}
  return {cells,lane:cells.filter(c=>TT[c]<2),ports,parts,nr,ns,X:Float32Array.from(X),Y:Float32Array.from(Y),SEA:Uint8Array.from(SEA),CL,bb:[x0,y0,x1,y1],zone:null};
}
/* coast cells within TR_BLK_R hexes of the lane's sea hexes, in cell order */
function trZone(P){
  if(P.zone)return P.zone;
  const seen=new Set(P.lane),out=[];let front=P.lane.slice();
  for(let d=1;d<=TR_BLK_R;d++){const nx=[];for(const a of front)for(let e=0;e<6;e++){const j=MAP.nbr[a*6+e];if(j<0||seen.has(j))continue;seen.add(j);nx.push(j);if(MAP.T[j]>=2&&isCoastal(j))out.push(j);}front=nx;}
  out.sort((a,b)=>a-b);P.zone=out;return out;
}

/* ── the blockade, inside economy(): returns the share of the deal that gets through ── */
function trFlow(d,T,active){
  d.blk=null;d.bk=1;
  try{
    const ai=T.byId[d.a],bi=T.byId[d.b];if(ai===undefined||bi===undefined)return 1;
    const foes=[];
    T.list.forEach((x,e)=>{if(e===ai||e===bi||!T.count[e]||!pol(x.n).navalFleet)return;const w=atWar(x.id,d.a)||atWar(x.id,d.b);if(w)foes.push([e,w]);});
    if(!foes.length)return 1;
    const ps=trPorts(T);if(!foes.some(([e])=>ps.cnt[e]>0))return 1;
    const P=trPath(T,ai,bi,trDeg(active));if(!P.lane.length)return 1;
    const Z=trZone(P);
    for(const [e,w] of foes){
      let z0=-1;for(const c of Z)if(T.owner[c]===e){z0=c;break;}
      if(z0<0)continue;
      let at=P.lane[0],bd=1e9;for(const c of P.lane)for(const z of Z){if(T.owner[z]!==e)continue;const q=hexDist(c,z);if(q<bd){bd=q;at=c;}}
      const esc=!!(pol(T.list[ai].n).navalFleet||pol(T.list[bi].n).navalFleet);
      d.bk=esc?TR_ESC_CUT:TR_BLK_CUT;
      d.blk={by:T.list[e].id,esc,at,since:Math.max(w.since||0,d.t||0),cut:d.bk};
      return d.bk;
    }
  }catch(err){}
  return 1;
}

/* live sabotage against a deal: deal id → {until, by, t} */
function trSabMap(E,now){
  const out=new Map();let all=[];try{all=cvIndex().all;}catch(e){return out;}
  for(const e of all){
    const op=e.op;if(op.k!=='d'||!e.ok||op.t>now+6e4||now-op.t>=TR_SAB_MS)continue;
    const ds=E.active.filter(d=>!d.sus&&(d.a===op.tg||d.b===op.tg)).sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);if(!ds.length)continue;
    const oth=d=>d.a===op.tg?d.b:d.a,inc=d=>d.a===op.tg?d.bg:d.ag;
    const d=(op.pn&&ds.find(q=>String(nameOf(oth(q))).slice(0,40)===op.pn))||ds.find(q=>inc(q)[0]===op.r)||ds[0];
    if(!out.has(d.id))out.set(d.id,{until:op.t+TR_SAB_MS,by:e.ex?e.bn:'',t:op.t});
  }
  return out;
}
function trRail(n){if(!n)return false;if(pol(n).rapidMobilisation)return true;const b=n.budget||{};let tot=0;for(const [k] of BUDGET)tot+=+b[k]||0;return tot>0&&(+b.transport||0)/tot>=TR_RAIL;}

/* every route in the region: worked out lazily, at most `budget` ms of new paths per call */
let trMemo={E:null,sk:'',v:null};
function trRoutes(E,budget){
  const now=Date.now(),sab=trSabMap(E,now),sk=[...sab.keys()].join(',');
  let v=trMemo.v;
  if(!(v&&trMemo.E===E&&trMemo.sk===sk)){
    const T=E.T,me=myId(),list=[];
    for(const d of E.active){
      /* a deal sent by air sails no lane and takes no road (d.air: trFlow, air routes) */
      if(d.sus||d.air)continue;const ai=T.byId[d.a],bi=T.byId[d.b];if(ai===undefined||bi===undefined||ai===bi||!T.count[ai]||!T.count[bi])continue;
      const ff=Math.min(d.fa==null?1:d.fa,d.fb==null?1:d.fb)*(d.bk||1)*(d.land||1),qa=d.ag[1]*ff,qb=d.bg[1]*ff;
      list.push({id:d.id,d,ai,bi,qa,qb,vol:qa+qb,rail:trRail(T.list[ai].n)&&trRail(T.list[bi].n),blk:d.blk||null,sab:sab.get(d.id)||null,mine:d.a===me||d.b===me,P:null});
    }
    list.sort((x,y)=>(y.mine-x.mine)||(y.vol-x.vol)||(x.id<y.id?-1:1));
    v={list,T,deg:trDeg(E.active),partial:list.length>0};trMemo={E,sk,v};
  }
  if(v.partial){const t0=performance.now();v.partial=false;
    for(const r of v.list){if(r.P)continue;if(performance.now()-t0>budget){v.partial=true;break;}r.P=trPath(v.T,r.ai,r.bi,v.deg);trTimes(r);}}
  return v;
}
/* travel time along the polyline, the blockade's place on it and the spark's */
function trTimes(r){
  const P=r.P,n=P.X.length,CT=new Float32Array(n),vl=r.rail?TR_V.rail:TR_V.land;
  for(let i=1;i<n;i++)CT[i]=CT[i-1]+(P.CL[i]-P.CL[i-1])/(P.SEA[i]?TR_V.sea:vl);
  r.CT=CT;r.fw=P.a===r.d.a;r.tb=-1;
  if(r.blk){const cx=MAP.cx[r.blk.at],cy=MAP.cy[r.blk.at];let bi=0,bd=1e18;for(let i=0;i<n;i++){if(i&&!P.SEA[i])continue;const q=wrapDx(P.X[i]-cx)**2+(P.Y[i]-cy)**2;if(q<bd){bd=q;bi=i;}}r.tb=CT[bi];r.bi=bi;}
  r.mid=CT[n-1]/2;r.len=Math.max(1,P.nr+P.ns);
}
function trAt(r,tau){
  const CT=r.CT,P=r.P,n=CT.length;if(n<2)return [P.X[0],P.Y[0],1,0,0];
  let lo=1,hi=n-1;while(lo<hi){const m=(lo+hi)>>1;if(CT[m]<tau)lo=m+1;else hi=m;}
  const a=lo-1,span=CT[lo]-CT[a]||1,u=Math.max(0,Math.min(1,(tau-CT[a])/span)),dx=P.X[lo]-P.X[a],dy=P.Y[lo]-P.Y[a],L=Math.hypot(dx,dy)||1;
  return [P.X[a]+dx*u,P.Y[a]+dy*u,dx/L,dy/L,P.SEA[lo]];
}

/* ── drawing the routes (map units, the 'over' stage) ── */
const trInBox=(bb,x0,y0,x1,y1,m)=>bb[2]>=x0-m&&bb[0]<=x1+m&&bb[3]>=y0-m&&bb[1]<=y1+m;
function trLevel(s){const hx=s*HEX_W;return hx<9?0:hx<20?1:2;}
/* the stretches of a part inside the box: cb(first, last point) */
function trRunsOf(pt,bx,cb){
  const X=pt.X,Y=pt.Y,n=X.length;let i0=-1;
  for(let i=1;i<n;i++){
    const v=(X[i-1]>X[i]?X[i-1]:X[i])>=bx[0]&&(X[i-1]<X[i]?X[i-1]:X[i])<=bx[2]&&(Y[i-1]>Y[i]?Y[i-1]:Y[i])>=bx[1]&&(Y[i-1]<Y[i]?Y[i-1]:Y[i])<=bx[3];
    if(v){if(i0<0)i0=i-1;}else if(i0>=0){cb(i0,i-1);i0=-1;}
  }
  if(i0>=0)cb(i0,n-1);
}
/* Only what is on screen is stroked. Dashes and dots are stroked run by run with the dash offset at the
   run's distance along the route, so they stay put on the route while the map pans. */
function trDraw(M){
  const {cv,g,s,kind,col}=M;if(M.first!==false)cv._trR=null;
  if(!trOn())return;let E;try{E=economy();}catch(e){return;}
  if(E.T!==M.T)return;
  const R=trRoutes(E,kind==='main'?12:6);
  if(M.first!==false)cv._trR={R,s,ox:M.ox,oy:M.oy};
  if(R.partial)schedule(cv);
  const m=HEX_W,bx=[M.x0-m,M.y0-m,M.x1+m,M.y1+m],runs=[];
  for(const r of R.list){if(!r.P||!trInBox(r.P.bb,bx[0],bx[1],bx[2],bx[3],0))continue;const wc=r.vol<5?0:r.vol<12?1:2;for(const pt of r.P.parts)trRunsOf(pt,bx,(i0,i1)=>runs.push({r,pt,i0,i1,wc,t:pt.sea?(r.blk?'B':'s'):r.rail?'r':'d'}));}
  if(!runs.length)return;
  const lv=trLevel(s),L=px=>px/s,sel=kind==='main'&&S.trSel?S.trSel:null;
  const line=(p,q)=>{const X=q.pt.X,Y=q.pt.Y;p.moveTo(X[q.i0],Y[q.i0]);for(let i=q.i0+1;i<=q.i1;i++)p.lineTo(X[i],Y[i]);};
  const solid=(f,style,a,lw)=>{const p=new Path2D();let any=false;for(const q of runs)if(f(q)){line(p,q);any=true;}if(!any)return;g.globalAlpha=a;g.strokeStyle=style;g.lineWidth=lw;g.stroke(p);};
  const dashed=(f,dash,style,a,lw)=>{g.setLineDash(dash);g.globalAlpha=a;g.strokeStyle=style;for(const q of runs)if(f(q)){g.lineWidth=typeof lw==='function'?lw(q):lw;g.lineDashOffset=q.pt.C[q.i0];g.beginPath();line(g,q);g.stroke();}g.setLineDash([]);g.lineDashOffset=0;};
  g.lineCap='round';g.lineJoin='round';
  if(sel)solid(q=>q.r.id===sel,col.stamp,0.38,L(lv?7:5));
  /* casings first, so a road shared by several deals merges into one */
  for(let wc=0;wc<3;wc++){const f=q=>q.t==='d'&&q.wc===wc;
    if(lv===2)solid(f,col.ink,0.62,L(3.3+0.9*wc));else if(lv===1)solid(f,col.sheet,0.5,L(2.8+0.5*wc));}
  if(lv>0){g.lineCap='butt';dashed(q=>q.t==='r',[L(1.1),L(lv===1?2.9:3.4)],col.ink,0.6,L(lv===1?4:5.2));g.lineCap='round';}
  for(let wc=0;wc<3;wc++){const f=q=>q.t==='d'&&q.wc===wc;
    if(lv===0)solid(f,col.ink,0.5,L(0.75+0.3*wc));else if(lv===2)solid(f,col.sheet,0.94,L(1.5+0.65*wc));
    solid(q=>q.t==='r'&&q.wc===wc,col.ink,lv?0.85:0.55,L(lv===0?0.85+0.3*wc:lv===1?1.2:1.5+0.3*wc));}
  if(lv===1)dashed(q=>q.t==='d',[L(4.4),L(2.6)],col.ink,0.75,q=>L(0.95+0.35*q.wc));
  /* sea lanes: dots at a fixed spacing along the route, filled in one go per colour */
  const gap=L([3.4,4,5][lv]);
  const dots=(f,style,a,rad)=>{const p=new Path2D();let any=false;
    for(const q of runs){if(!f(q))continue;const X=q.pt.X,Y=q.pt.Y,C=q.pt.C,R=rad(q);let i=q.i0+1;
      for(let d=Math.ceil(C[q.i0]/gap)*gap;d<=C[q.i1];d+=gap){while(i<q.i1&&C[i]<d)i++;const u=(d-C[i-1])/((C[i]-C[i-1])||1),x=X[i-1]+(X[i]-X[i-1])*u,y=Y[i-1]+(Y[i]-Y[i-1])*u;
        if(lv===0)p.rect(x-R,y-R,2*R,2*R);else{p.moveTo(x+R,y);p.arc(x,y,R,0,6.2832);}any=true;}}
    if(any){g.globalAlpha=a;g.fillStyle=style;g.fill(p);}};
  dots(q=>q.t==='s',col.ink,lv===0?0.55:0.62,q=>L(([1.05,1.5,1.9][lv]+0.3*q.wc)/2));
  dots(q=>q.t==='B',col.down,0.9,q=>L(([1.2,1.6,2][lv]+0.3*q.wc)/2));
  g.globalAlpha=1;
}
/* blockade and sabotage markers, in CSS pixels (the 'screen' stage) */
function trMarks(M){
  const st=M.cv._trR;if(!st||!trOn())return;
  const {g,s,ox,oy,col}=M,lv=trLevel(s),k=[0.62,0.8,1.05][lv];
  for(const r of st.R.list){
    if(!r.P||!(r.blk||r.sab))continue;
    if(r.blk&&r.tb>=0){const P=r.P,i=r.bi,j=Math.min(P.X.length-1,i+1),a=Math.max(0,i-1),x=P.X[i]*s+ox,y=P.Y[i]*s+oy;if(!M.off(x,y)){
      const dx=P.X[j]-P.X[a],dy=P.Y[j]-P.Y[a],dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl,h=[4.5,6,7.5][lv];
      g.lineCap='round';g.beginPath();g.moveTo(x-nx*h,y-ny*h);g.lineTo(x+nx*h,y+ny*h);g.strokeStyle=col.sheet;g.globalAlpha=0.9;g.lineWidth=lv?5:4;g.stroke();
      g.globalAlpha=1;g.strokeStyle=col.down;g.lineWidth=lv?2.4:2;g.stroke();
      if(lv)trSpriteAt(g,'war',x,y-2*k,dx<0,0,k,M.dpr,col);}}
    if(r.sab){const [mx,my]=trAt(r,r.mid),x=mx*s+ox,y=my*s+oy;if(!M.off(x,y))trSpark(g,x,y,[3.6,5,6.2][lv],col);}
  }
}
function trSpark(g,x,y,R,col){
  g.beginPath();for(let q=0;q<8;q++){const a=q*Math.PI/4,rr=q%2?R*0.55:R;g.moveTo(x+Math.cos(a)*rr*0.3,y+Math.sin(a)*rr*0.3);g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}
  g.lineCap='round';g.globalAlpha=0.9;g.strokeStyle=col.sheet;g.lineWidth=3.6;g.stroke();g.globalAlpha=1;g.strokeStyle=col.down;g.lineWidth=1.6;g.stroke();
  g.beginPath();g.arc(x,y,R*0.22,0,6.2832);g.fillStyle=col.down;g.fill();
}

/* ── little carts, trains and ships, drawn once per colour, size and direction ── */
const trSprites=new Map();
function trGlyph(q,kind,ink,sheet,red){
  const P=new Path2D(),F=new Path2D();q.lineJoin='round';q.lineCap='round';
  if(kind==='ship'){P.moveTo(-4.8,-0.6);P.lineTo(5.2,-0.6);P.lineTo(3.4,2.2);P.lineTo(-3.8,2.2);P.closePath();
    q.fillStyle=ink;q.fill(P);q.beginPath();q.moveTo(0,-0.6);q.lineTo(0,-7.2);q.strokeStyle=ink;q.lineWidth=0.8;q.stroke();
    F.moveTo(0.6,-6.8);F.lineTo(0.6,-1.4);F.lineTo(4.4,-1.4);F.closePath();F.moveTo(-0.6,-6);F.lineTo(-0.6,-1.4);F.lineTo(-3.6,-1.4);F.closePath();q.fillStyle=sheet;q.fill(F);q.lineWidth=0.7;q.stroke(F);}
  else if(kind==='cart'){F.moveTo(-3.9,-1.7);F.bezierCurveTo(-3.9,-6.2,3.1,-6.2,3.1,-1.7);F.closePath();q.fillStyle=sheet;q.fill(F);q.strokeStyle=ink;q.lineWidth=0.8;q.stroke(F);
    q.fillStyle=ink;q.fillRect(-4.4,-2,8,1.7);q.beginPath();q.arc(-2.5,0.6,1.35,0,6.2832);q.arc(1.9,0.6,1.35,0,6.2832);q.fill();q.beginPath();q.moveTo(3.5,-1.1);q.lineTo(6,-0.2);q.lineWidth=0.8;q.stroke();}
  else if(kind==='train'){q.fillStyle=ink;q.fillRect(0.4,-3.4,4.8,3.2);q.fillRect(0.4,-4.9,1.9,1.6);q.fillRect(4,-4.7,0.9,1.4);
    q.fillStyle=sheet;q.strokeStyle=ink;q.lineWidth=0.8;q.fillRect(-5.6,-2.9,5.3,2.7);q.strokeRect(-5.6,-2.9,5.3,2.7);
    q.fillStyle=ink;q.beginPath();for(const x of [-4.4,-1.6,1.6,4])q.arc(x,0.5,0.95,0,6.2832);q.fill();}
  else if(kind==='war'){P.moveTo(-6.4,-0.4);P.lineTo(6.8,-0.4);P.lineTo(5,2.1);P.lineTo(-5.2,2.1);P.closePath();q.fillStyle=ink;q.fill(P);
    q.fillRect(-2.6,-3.1,4.6,2.8);q.fillRect(-1.6,-4.6,2,1.6);q.beginPath();q.moveTo(2,-2.1);q.lineTo(5.4,-2.8);q.moveTo(-0.6,-4.6);q.lineTo(-0.6,-7.6);q.strokeStyle=ink;q.lineWidth=0.9;q.stroke();
    q.beginPath();q.moveTo(-0.6,-7.6);q.lineTo(2.6,-6.8);q.lineTo(-0.6,-6);q.closePath();q.fillStyle=red;q.fill();}
  else{q.beginPath();q.arc(0,0,1.6,0,6.2832);q.fillStyle=sheet;q.fill();q.strokeStyle=ink;q.lineWidth=0.95;q.stroke();}
}
function trSprite(kind,flip,red,k,dpr,col){
  const key=kind+flip+red+k+'|'+dpr+col.ink+col.sheet+col.down;let c=trSprites.get(key);if(c)return c;
  if(trSprites.size>160)trSprites.clear();
  const W=18,H=14,S2=k*dpr;c=document.createElement('canvas');c.width=Math.ceil(W*S2);c.height=Math.ceil(H*S2);
  const q=c.getContext('2d');q.setTransform(S2*(flip?-1:1),0,0,S2,flip?c.width-9*S2:9*S2,9.5*S2);
  const ink=red?col.down:col.ink;
  q.shadowColor=col.sheet;q.shadowBlur=1.6*S2;trGlyph(q,kind,ink,col.sheet,col.down);q.shadowBlur=0;trGlyph(q,kind,ink,col.sheet,col.down);
  c._k=k;trSprites.set(key,c);return c;
}
function trSpriteAt(g,kind,x,y,flip,red,k,dpr,col){const c=trSprite(kind,flip?1:0,red?1:0,k,dpr,col),W=18*k,H=14*k;g.drawImage(c,x-9*k,y-9.5*k,W,H);}

/* the convoys, in the animated overlay */
function trConvoys(f,g,t,rm){
  const lv=trLevel(f.s),k=[0.7,0.72,f.s*HEX_W>=40?1.25:1][lv],off=[0,1.8,2.6][lv],{s,ox,oy,w,h,dpr,col}=f;
  for(const r of f.trv){
    const Tt=r.CT[r.CT.length-1];if(Tt<=0)continue;
    const ph=(hash(r.id)%1000)/1000,stalled=!!r.sab,spr=(kind,x,y,dx,red)=>{if(x<-12||y<-12||x>w+12||y>h+12)return;if(lv===0)trSpriteAt(g,'dot',x,y,0,red,k,dpr,col);else trSpriteAt(g,kind,x,y+(kind==='ship'?-1:-0.5)*k,dx<0,red,k,dpr,col);};
    const place=(tau,dir,red)=>{const [mx,my,tx,ty,sea]=trAt(r,tau),sx=mx*s+ox+(-ty)*off*dir,sy=my*s+oy+tx*off*dir;spr(sea?'ship':r.rail?'train':'cart',sx,sy,tx*dir,red);};
    for(let dir=-1;dir<=1;dir+=2){
      /* dir 1 travels from the path's start to its end; amt is what goes that way */
      const amt=(dir===1)===r.fw?r.qa:r.qb;if(amt<=0.01)continue;
      /* one convoy every few hexes, closer together for bigger deals; a couple of dots when zoomed out */
      let n=Math.max(1,Math.min(lv===0?2:28,Math.round(r.len/(13/(0.45+Math.sqrt(amt)*0.4)))));
      if(stalled)continue;
      for(let j=0;j<n;j++){
        const u=((rm?0:t)/Tt+j/n+ph+(dir<0?0.5/n:0))%1,tau=dir===1?u*Tt:(1-u)*Tt;
        /* at a blockade, ships on the lane beyond the warships do not sail */
        if(r.tb>=0){const beyond=dir===1?tau>r.tb:tau<r.tb;if(beyond&&trSeaRun(r,tau,r.tb))continue;}
        place(tau,dir,0);
      }
      if(r.tb>=0)for(let q=1;q<=2;q++)place(Math.max(0,Math.min(Tt,r.tb-dir*q*(lv===2?1.1:1.6))),dir,1);
    }
    if(stalled)for(const [fr,dir] of [[0.44,1],[0.56,-1]])place(Tt*fr,dir,1);
  }
}
/* true when tau and the blockade lie on the same stretch of sea */
function trSeaRun(r,tau,tb){const lo=Math.min(tau,tb),hi=Math.max(tau,tb),CT=r.CT,S2=r.P.SEA;for(let i=1;i<CT.length;i++){if(CT[i]<=lo)continue;if(CT[i-1]>=hi)break;if(!S2[i])return false;}return true;}

/* ── the hooks ── */
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:trDraw});
MAP_LAYERS.push({stage:'screen',kinds:['main','visit'],draw:trMarks});
MFX_LAYERS.push({
  build(f){f.trv=null;if(!trOn()||(f.kind!=='main'&&f.kind!=='visit'))return;const st=f.cv._trR;if(!st)return;
    const y0=-f.oy/f.s,y1=(f.h-f.oy)/f.s,v=st.R.list.filter(r=>r.P&&r.CT&&mapTurns(f.ox,f.s,f.w).some(o=>trInBox(r.P.bb,-o/f.s,y0,(f.w-o)/f.s,y1,HEX_W)));f.trv=v.length?v:null;},
  busy(f,rm){return !rm&&!!f.trv;},
  draw(f,g,t,rm){if(f.trv)trConvoys(f,g,t,rm);}
});
/* the route under the pointer (CSS pixels on the canvas), or null */
function trHit(cv,x,y){
  const st=cv&&cv._trR;if(!st||!trOn()||!Number.isFinite(x))return null;
  const {s,ox,oy}=st,my=(y-oy)/s,lim=(trLevel(s)?6:4)/s,T=st.R.T;let best=null,bd=lim;
  for(const r of st.R.list){
    const P=r.P;if(!P)continue;let mx=(x-ox)/s;mx=wrapNear(mx,(P.bb[0]+P.bb[2])/2);if(mx<P.bb[0]-lim||mx>P.bb[2]+lim||my<P.bb[1]-lim||my>P.bb[3]+lim)continue;
    let near=false;for(const i of [r.ai,r.bi]){const c=T.list[i].cap;if(Math.hypot(wrapDx(MAP.cx[c]-mx),MAP.cy[c]-my)*s<10)near=true;}if(near)continue;
    for(let i=1;i<P.X.length;i++){const d=segDist(mx,my,[P.X[i-1],P.Y[i-1]],[P.X[i],P.Y[i]]);if(d<bd){bd=d;best=r;}}
  }
  return best;
}
function trKindOf(r){const P=r.P;return !P?'':P.ns&&P.nr?'road and sea lane':P.ns?'sea lane':r.rail?'railway':'road';}
function trSends(r){const d=r.d,nm=id=>nameOf(id);return [[nm(d.a),r.qa,d.ag[0]],[nm(d.b),r.qb,d.bg[0]]];}
function trStatus(r,now){
  const out=[];
  if(r.blk){const by=nameOf(r.blk.by);out.push(r.blk.esc?`Blockaded by ${by}: escorts get three cargoes in four through`:`Blockaded by ${by}: half of every cargo is lost`);}
  if(r.sab&&r.sab.until>now)out.push(`Sabotaged: convoys stalled until ${fmtTime(r.sab.until)}`);
  return out;
}
MAP_TIP.push(ctx=>{
  if(ctx.kind!=='main')return null;const r=b2Above(ctx,2)?null:trHit(ctx.cv,ctx.x,ctx.y);if(!r)return null;
  const [a,b]=trSends(r),len=r.P.nr+r.P.ns,st=trStatus(r,Date.now());
  return {head:`Trade route: ${a[0]} and ${b[0]}`,sub:`${a[0]} sends ${fmtAmt(a[1])} ${resName(a[2])} a day, ${b[0]} ${fmtAmt(b[1])} ${resName(b[2])} · ${cap1(trKindOf(r))}, ${len} ${len===1?'hex':'hexes'}${st.length?' · '+st.join(' · '):''}`};
});
MAP_CLICK.push(ctx=>{
  if(ctx.kind!=='main')return false;const r=b2Above(ctx,2)?null:trHit(ctx.cv,ctx.x,ctx.y);
  if(r){S.trSel=r.id;S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.warMsg='';S.nwsOpen=null;return true;}
  if(S.trSel)S.trSel=null;return false;
});
function trPortName(c){try{const ct=cityState(territory()).byCell.get(c);if(ct)return ct.nm;}catch(e){}return `the ${landName(c)} coast`;}
function trCard(id){
  let E,R;try{E=economy();R=trRoutes(E,50);}catch(e){return '';}
  const r=R.list.find(q=>q.id===id);if(!r||!r.P){S.trSel=null;return '';}
  const d=r.d,now=Date.now(),me=myId(),[a,b]=trSends(r),P=r.P,len=P.nr+P.ns,flag=x=>{const n=findNation(x);return n?`<span class="mflag">${flagSVG(n.n.flag,'Flag of '+n.n.name)}</span>`:'';};
  const via=P.ports.length?` by way of ${esc(list([...new Set(P.ports.map(trPortName))]))}`:'';
  const st=trStatus(r,now),mine=d.a===me||d.b===me;
  let why='';
  if(r.blk){const by=findNation(r.blk.by),bn=by?by.n.name:'An enemy',esc2=r.blk.esc;
    const foe=[d.a,d.b].filter(x=>atWar(r.blk.by,x)).map(nameOf);
    why=`<p class="deal-warn tr-why">${esc(bn)}, at war with ${esc(list(foe))}, has a navy and holds coast within ${TR_BLK_R} hexes of the sea lane. ${esc2?(nv=>nv.length>1?`Escorted by the navies of ${esc(list(nv))}`:`Escorted by ${esc(nv[0])}’s navy`)([d.a,d.b].filter(x=>pol(docOf(x)).navalFleet).map(nameOf))+', the convoys lose a quarter of each cargo instead of half.':'Half of every cargo is lost both ways until the war ends. A navy of either partner’s own would escort the convoys and cut the loss to a quarter.'}</p>`;}
  if(r.sab&&r.sab.until>now)why+=`<p class="deal-warn tr-why">${r.sab.by?esc(r.sab.by)+'’s saboteurs':'Saboteurs'} have stalled this route since ${fmtTime(r.sab.t)}. The convoys move again at ${fmtTime(r.sab.until)}.</p>`;
  return `<section class="tr-card"><p class="eyebrow">Trade route</p><div class="mp-nat">${flag(d.a)}${flag(d.b)}<h2 class="mp-h">${esc(a[0])} and ${esc(b[0])}</h2></div>
    <dl class="mp-dl"><div><dt>${esc(a[0])} sends</dt><dd>${fmtAmt(a[1])} ${resName(a[2])} a day</dd></div><div><dt>${esc(b[0])} sends</dt><dd>${fmtAmt(b[1])} ${resName(b[2])} a day</dd></div><div><dt>Route</dt><dd>${cap1(trKindOf(r))}, ${len} ${len===1?'hex':'hexes'}${via}</dd></div><div><dt>Convoys</dt><dd>${st.length?esc(st.join('. ')):'Moving'}</dd></div><div><dt>Signed</dt><dd>${fmtDate(d.t)}</dd></div></dl>
    ${why}<div class="row" style="margin-top:12px">${mine?'<button class="btn ghost" data-act="go" data-v="trade">Open Trade</button>':''}<button class="btn ghost" data-act="tr-close">Close</button></div></section>`;
}
/* one card at a time: a news story opened after the route (Agent E's S.nwsOpen) replaces it */
MAP_PANEL_TOP.push(()=>{if(!S.trSel)return '';if(S.nwsOpen){S.trSel=null;return '';}return trCard(S.trSel);});
MAP_CONTROLS.push(()=>`<label class="mig-tog mfx-tog tr-tog" title="Roads and sea lanes between trading partners, with their convoys"><input type="checkbox" data-trmap${trOn()?' checked':''}> Trade routes</label>`);
MAP_LEGEND.push(()=>{
  if(!trOn())return '';
  let rail=false,sab=false;try{const v=trMemo.v;if(v)for(const r of v.list){if(r.rail&&r.P&&r.P.nr)rail=true;if(r.sab)sab=true;}}catch(e){}
  const sv=(body,w)=>`<svg class="lg-t" width="${w||24}" height="14" viewBox="0 0 ${w||24} 14" aria-hidden="true">${body}</svg>`;
  return `<span class="lg">${sv('<path d="M2 9 Q8 4 13 7 T22 5" style="fill:none;stroke:var(--ink);stroke-width:3.4;opacity:.62;stroke-linecap:round"/><path d="M2 9 Q8 4 13 7 T22 5" style="fill:none;stroke:var(--sheet);stroke-width:1.5;stroke-linecap:round"/>')}Trade road</span>`
   +(rail?`<span class="lg">${sv('<path d="M2 7 H22" style="stroke:var(--ink);stroke-width:5;stroke-dasharray:1.1 3;opacity:.6"/><path d="M2 7 H22" style="stroke:var(--ink);stroke-width:1.4"/>')}Railway</span>`:'')
   +`<span class="lg">${sv('<path d="M2 9 Q12 2 22 8" style="fill:none;stroke:var(--ink);stroke-width:1.9;stroke-dasharray:.01 4.6;stroke-linecap:round;opacity:.75"/>')}Sea lane</span>`
   +`<span class="lg">${sv('<g transform="translate(6 10) scale(.85)"><path d="M-4.8 -.6H5.2L3.4 2.2H-3.8Z" style="fill:var(--ink)"/><path d="M0 -.6V-7.2" style="stroke:var(--ink);stroke-width:.8"/><path d="M.6 -6.8V-1.4H4.4Z" style="fill:var(--sheet);stroke:var(--ink);stroke-width:.7"/></g><g transform="translate(18 10) scale(.85)"><path d="M-3.9 -1.7C-3.9 -6.2 3.1 -6.2 3.1 -1.7Z" style="fill:var(--sheet);stroke:var(--ink);stroke-width:.8"/><rect x="-4.4" y="-2" width="8" height="1.7" style="fill:var(--ink)"/><circle cx="-2.5" cy=".6" r="1.35" style="fill:var(--ink)"/><circle cx="1.9" cy=".6" r="1.35" style="fill:var(--ink)"/></g>',26)}Convoys, more for bigger deals</span>`
   +`<span class="lg">${sv('<path d="M4 9 Q12 3 20 8" style="fill:none;stroke:var(--down);stroke-width:1.9;stroke-dasharray:.01 4.6;stroke-linecap:round"/><path d="M12 1.5V12.5" style="stroke:var(--down);stroke-width:2.4;stroke-linecap:round"/>')}Blockaded sea lane</span>`
   +(sab?`<span class="lg">${sv('<g transform="translate(12 7)" style="stroke:var(--down);stroke-width:1.5;stroke-linecap:round"><path d="M1.5 0H5M-1.5 0H-5M0 1.5V5M0 -1.5V-5M1 1L3 3M-1 -1L-3 -3M1 -1L3 -3M-1 1L-3 3"/></g>')}Sabotaged route</span>`:'');
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!('trmap' in el.dataset))return;if(!el.checked)S.trSel=null;setMapOpt('trade',!!el.checked);});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="tr-close"]');if(!el)return;S.trSel=null;updateMapPanel();redrawMaps();});

/* ── the Trade page, the newspaper, the bell and How to play ── */
function trDealSt(d,partner,f,st){
  if(!d||d.sus)return st;
  let out=st;const now=Date.now();
  if(d.blk){const pct=Math.round(f*(d.bk||1)*100),by=nameOf(d.blk.by),myNavy=!!pol(S.nation).navalFleet;
    out=`<span class="pill down">Blockaded · ${pct}% delivered</span><span class="deal-warn">${esc(by)}’s navy holds the coast by your sea lane to ${esc(nameOf(partner))}. ${d.blk.esc?`${myNavy?'Your navy':esc(nameOf(partner))+'’s navy'} escorts the convoys, so a quarter of each cargo is lost instead of half.`:'Half of every cargo is lost both ways until the war ends, or until a navy escorts the convoys.'}</span>`;}
  try{const sb=trSabMap(economy(),now).get(d.id);if(sb)out+=`<span class="deal-warn">Saboteurs${sb.by?' from '+esc(sb.by):''} have stalled this route’s convoys until ${fmtTime(sb.until)}.</span>`;}catch(e){}
  return out;
}
const TR_WATER=['strait','sound','channel','sea lane','narrows'];
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[],E=economy();
  for(const d of E.active){
    const b=d.blk;if(!b||d.sus||!(b.since>=ctx.from&&b.since<ctx.to))continue;
    const by=findNation(b.by);if(!by)continue;
    const A=nameOf(d.a),B=nameOf(d.b),D=by.n.demonym||by.n.name,foes=[d.a,d.b].filter(x=>atWar(b.by,x)).map(nameOf),h=hash(d.id+'|'+b.by+'|blk');
    let port='';try{const P=trPath(E.T,E.T.byId[d.a],E.T.byId[d.b],trDeg(E.active));let bp=-1,bd=1e9;for(const c of P.ports){const q=hexDist(c,b.at);if(q<bd){bd=q;bp=c;}}if(bp>=0)port=trPortName(bp);}catch(e){}
    const W=TR_WATER[h%TR_WATER.length],hs=[`Convoys idle off ${port||A} as the ${D} fleet closes the ${W}`,`${D} warships stop the ${A} and ${B} cargo ships`,`Cargoes pile up on the quay${port?' at '+port:''} as ${by.n.name} blockades the ${W}`];
    out.push({t:b.since,sec:'business',h:cap1(hs[(h>>>4)%hs.length]),b:`${by.n.name}, at war with ${list(foes)}, has sent its navy to the ${W} between ${A} and ${B}. ${b.esc?'Escorted by a navy of their own, the convoys still bring three cargoes in four through.':'Half of every cargo is lost both ways until the war ends or a navy escorts the convoys.'}`,who:[b.by,d.a,d.b],w:6,k:'blk:'+d.id+':'+b.by+':'+b.since});
  }
  return out;
});
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.name)return [];const me=myId(),out=[];
  for(const d of economy().active){if(!d.blk||d.sus||(d.a!==me&&d.b!==me))continue;const p=d.a===me?d.b:d.a;
    out.push({t:d.blk.since,k:'blockade',kl:'Board of Trade',txt:`${nameOf(d.blk.by)}’s navy is blockading your sea lane to ${nameOf(p)}: ${d.blk.esc?'a quarter':'half'} of every cargo is lost.`,go:'trade'});}
  return out;
});
HELP_EXT.push({k:'trade-routes',t:'Trade routes, blockades and escorts',body:n=>`<p>Every trade deal in ${esc(REGION)} shows on the world map as a route between the two capitals: a road over land (a railway when both nations spend heavily on public transport or have Rapid Mobilisation), a dotted sea lane between ports when the partners are on different landmasses, or both. Carts, trains and ships move along it both ways, more of them for bigger deals. Point at a route for its figures and select it for the details. The “Trade routes” box in the map key hides them.</p>
  <p><b>Blockades.</b> A sea lane is blockaded when a nation at war with either partner has a navy (the Blue-Water Navy law) and holds coast within ${TR_BLK_R} hexes of the lane. While it lasts, half of the deal is lost both ways, for both partners. The map shows red ships waiting at a warship across the lane, and the Trade page marks the deal. Roads cannot be blockaded.</p>
  <p><b>Escorts.</b> If either partner has a navy of its own, it escorts the convoys and only a quarter is lost. Making peace, or taking the enemy’s coast near the lane, ends the blockade.</p>
  <p><b>Sabotage.</b> A successful covert operation to sabotage a trade deal stalls that route’s convoys for 12 hours, marked with a red spark.</p>`});


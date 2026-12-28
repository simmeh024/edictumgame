/* ───────── research points: science at home, the people, universities and observatories, and samples from the belt ───────── */
/* a point a day for every BT_POP.per million people, BT_POP.max at most (the owner, 28 December 2026) */
const BT_POP={per:5,max:25};
const btPopRp=pop=>clamp(Math.floor((+pop||0)/BT_POP.per+1e-9),0,BT_POP.max);
function btRateParts(n,now){
  now=now||Date.now();const out=[['Science at home',Math.round(((n.s&&n.s.sci)||0))/10],['The expedition’s own scientists',2]],pp=btPopRp(popNow(n,now));let u=0,lib=0,port=0;
  if(pp)out.push(['Your people',pp]);
  for(const c of n.cities||[])for(const b of c.b||[]){if(b.d>now)continue;if(b.k==='university')u++;if(b.k==='library')lib++;if(b.k==='spaceport')port++;}
  if(u)out.push([u===1?'A university':u+' universities',u]);if(lib)out.push(['The Great Library',3]);if(port)out.push(['The Space Port',2]);
  const lc=n.sp&&n.sp.moon?spColony(SPB.moon,n.sp.moon,n.sp.tf):null;if(lc&&lc.blds.some(b=>b.k==='ob'&&b.d<=now))out.push(['The lunar Observatory',3]);
  const rx=n.belt?btFx(n.belt.rd).rpx:1;if(rx>1)out.push(['Research Computers',out.reduce((s,p)=>s+p[1],0)*(rx-1)]);
  return out;
}
const btRate=(n,now)=>btRateParts(n,now).reduce((s,p)=>s+p[1],0);
function btRP(n,now){const b=n&&n.belt;if(!b)return 0;now=now||Date.now();return (b.rp||0)+btRate(n,now)*Math.max(0,now-(b.ra||b.v))/DAY;}
function btResState(b,i,now){if(btHas(b.rd,i))return 'done';const q=(b.rq||[]).find(q=>q[0]===i);if(q)return q[2]<=now?'done':'busy';return BT_RS[i].ri.every(j=>btHas(b.rd,j))?'open':'locked';}
function btResProblem(n,i,now){
  now=now||Date.now();const b=n&&n.belt,R=BT_RS[i];if(!b)return 'Research opens when the Belt Expedition launches.';if(!R)return 'Unknown node.';
  const st=btResState(b,i,now);if(st==='done')return 'Researched.';if(st==='busy')return 'Under way.';
  if(st==='locked')return 'Needs '+list(R.ri.filter(j=>!btHas(b.rd,j)).map(j=>BT_RS[j].n))+'.';
  const fx=btFx(b.rd);if((b.rq||[]).filter(q=>q[2]>now).length>=fx.slots)return fx.slots>1?'Both research slots are busy.':'One node at a time: wait for the current one.';
  const rp=btRP(n,now);if(rp+1e-6<R.rp)return `Needs ${R.rp} research points: you have ${Math.floor(rp)}.`;
  const miss=lacking(R.cost,stockNow(n,now));if(miss.length)return 'You need '+list(miss)+' more at home.';return '';
}
function btResStart(i){
  const n0=S.nation,p=btResProblem(n0,i);if(p){S.btMsg=p;btRefresh();return false;}
  const n=clone(n0),now=Date.now(),R=BT_RS[i],st=stockNow(n0,now);for(const r of RES)st[r]-=R.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  /* research already finished stays in the queue for the save hook below to record (it once went from here unrecorded,
     when another was started before any save had noted it) */
  const b=n.belt;b.rp=btRP(n0,now)-R.rp;b.ra=now;b.rq=(b.rq||[]).concat([[i,now,now+R.h*3600e3]]);S.btMsg='';commit(n);
  toast(`Research begun: ${R.n}. Ready in ${fmtWait(R.h*3600e3)}.`);return true;
}

/* ───────── mining missions ───────── */
const BT_SPEED=0.03;/* AU an hour, before propulsion research */
function btMods(n,x,now){
  const b=n.belt,fx=btFx(b.rd),A=btAst(),ty=A.ty[x],sz=btSz(x),out=[];
  if(fx.roll)out.push(['research',fx.roll,1]);if(fx.metal&&ty===2)out.push(['deep survey',fx.metal,1]);
  if(btMorale(b,myId())>=3)out.push(['crew in high spirits',1,1]);
  const tm=[1,0,-1,1][ty];if(tm)out.push([['soft carbonaceous rock','','hard metallic rock','soft icy rock'][ty],tm,fx.types]);
  if(sz[2])out.push([sz[1]+' rock',sz[2],1]);
  const r=A.rich[x],rm=r>=0.8?1:r<0.2?-1:0;if(rm)out.push([rm>0?'rich ground':'poor ground',rm,fx.rich]);
  return out;
}
/* everything about a mission to rock x launched now: travel, cost, roll, odds, and what stops it */
function btPlan(n,x,now){
  now=now||Date.now();const b=n&&n.belt,W=btWorld(now),me=W.byId[myId()],out={x};if(!b||!(b.st>=0)||!me){out.why='Found your station first.';return out;}
  const fx=btFx(b.rd),s=btStAt(b,now),d=btDist(s,x,now),T=Math.max(20,Math.round((1.5+d/(BT_SPEED*fx.speed))*60)),ta=now+T*BT_MIN,th=ta+BT_MINE_H*3600e3+T*BT_MIN;
  const cost={oil:Math.max(1,Math.round((8+25*d)*fx.fuel)),goods:Math.round(6*fx.hold),food:Math.round(6*fx.hold)},mods=btMods(n,x,now),m=clamp(mods.reduce((a,p)=>a+p[1],0),-9,20);
  const st=btNow(W,me,now),free=fx.miners-st.dr,rush=btInRush(W,x,ta),rb=rush?(fx.rushx?5:3):0;
  Object.assign(out,{d,T,ta,th,cost,mods,m,rb,rush,cd:fx.days,fx,free,out:st.out,
    fl:(fx.sift?'s':'')+(fx.vein?'k':'')+(fx.rushx?'x':'')});
  const own=btOwner(W,x,now),so=btStOn(W,x,now);
  if(x===s)out.why='Your station’s own rock is home, not a mine.';
  else if(so)out.why=`${so.name}’s station sits on this rock.`;
  else if(d>fx.reach)out.why=`Out of reach: ${d.toFixed(2)} AU away, and your ships reach ${fx.reach} AU.${fx.reach<1?' Propulsion research reaches further.':''}`;
  else if(st.out.some(q=>q.x===x))out.why='One of your ships is already on its way there.';
  else if(st.out.length>=fx.crews)out.why=fx.crews===1?'Your crew is out. Automation research adds more crews.':`All ${fx.crews} crews are out.`;
  else if(own&&!own.me&&W.lapse[x]>ta)out.why=`Claimed by ${own.name} until ${fmtWhen(W.lapse[x])}. Your ship would get there before it lapses.`;
  else{const miss=lacking(cost,stockNow(n,now));if(miss.length)out.why='You need '+list(miss)+' more at home.';}
  return out;
}
const fmtWhen=t=>{const d=new Date(t);return fmtDate(t)+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
/* the chances as the player can know them: tk the type is known, pk the platinum veins are */
function btOddsShown(x,m,fl,tk,pk){const A=btAst(),o={r:0,c:0,v:0,p:0},rm=fl.includes('s')?4:6,vm=fl.includes('k')?16:17;
  for(let d=1;d<=20;d++){const E=d+m;if(d===1||E<=rm)o.r+=5;else if(tk&&pk&&A.ty[x]===2&&A.pt[x]&&(d===20||E>=21))o.p+=5;else if(E>=vm)o.v+=5;else o.c+=5;}return o;}
function btSend(x,drone){
  const n0=S.nation,now=Date.now(),P=btPlan(n0,x,now);if(P.why){S.btMsg=P.why;btRefresh();return false;}
  const n=clone(n0),st=stockNow(n0,now);for(const r of RES)st[r]-=P.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const L=(btDecM(n.belt.m)||[]).map(q=>({x:q.x,tm:q.tm,T:q.T,m:q.m,cd:q.cd,fl:q.fl,o:q.o}));
  L.push({x,tm:Math.floor((now-BT_EP)/BT_MIN),T:P.T,m:P.m,cd:P.cd,fl:(drone&&P.free>0?'d':'')+P.fl,o:''});n.belt.m=btEncM(btPrunM(L,now,n.belt.hw||0));S.btMsg='';commit(n);
  toast(`A ship of the ${btShip(n.belt)}’s fleet is on its way to ${btName(x,btWorld())}. Arrives in ${fmtWait(P.T*BT_MIN)}, home ${fmtWait(P.th-now)} from now.`);return true;
}
/* keep the list short: drop credited missions superseded by a later one to the same rock, then the oldest credited */
function btPrunM(L,now,hw){
  if(L.length<=100)return L;const later=new Set(),drop=new Set();for(let k=L.length-1;k>=0;k--){const q=L[k],th=BT_EP+(q.tm+2*q.T)*BT_MIN+BT_MINE_H*3600e3;if(later.has(q.x)&&th<=hw)drop.add(k);later.add(q.x);}
  let out=L.filter((q,k)=>!drop.has(k)||L.length-drop.size>100);if(out.length>100)out=out.slice(out.length-100);return out;
}
/* what a haul brings home (the owner's research at the time it lands) */
function btHaul(x,o,fx){
  const A=btAst(),ty=A.ty[x],k=btSz(x)[3]*(0.5+A.rich[x])*fx.yield*fx.hold*fx.all,h={},add=(r,v)=>{h[r]=(h[r]||0)+v;};let water=0,rp={r:2,o:4,i:4,v:8,p:20,j:2}[o]||0,pres=0;
  const common=(f)=>{if(ty===1){add('iron',22*f);add('goods',8*f);}else if(ty===2){add('iron',32*f);add('goods',4*f);}else if(ty===3){add('oil',16*f);water+=f;}else{add('oil',10*f);add('goods',10*f);add('food',8*f);water+=f;}};
  if(o==='r'){if(ty<=2)add('iron',5);else add('goods',4);}
  else if(o==='o'||o==='i')common(k);
  else if(o==='v')common(k*2*fx.veinx);
  /* platinum grows with the rock and the ship like any haul, but never below the strike's base (80 goods, 30 iron) */
  else if(o==='p'){const pk=Math.max(1,btSz(x)[3]*(0.5+A.rich[x]))*fx.yield*fx.hold*fx.all;add('goods',(80+fx.ptg)*pk);add('iron',30*pk);pres=1+fx.ptp;}
  if(h.iron)h.iron*=fx.iron;if(h.oil)h.oil*=fx.ice;
  for(const r in h)h[r]=Math.round(h[r]);
  return {h,water:Math.round(water*fx.water*10)/10,rp:rp*fx.samples*fx.rpx,pres};
}
/* relocating the station (Station Engines, once) and naming a rock you struck platinum on */
function btMoveProblem(x){const n=S.nation,b=n&&n.belt,now=Date.now();if(!b||!(b.st>=0))return 'Found your station first.';const fx=btFx(b.rd);if(!fx.move)return 'Research Station Engines first.';if(b.mv)return 'Your station has already moved once.';
  const W=btWorld(now),s=btStAt(b,now);if(x===s)return 'Your station is already here.';if(btStOn(W,x,now))return 'Another station sits on this rock.';if(btDist(s,x,now)>fx.reach)return 'Out of reach.';return '';}
function btMove(x){const p=btMoveProblem(x);if(p){S.btMsg=p;btRefresh();return false;}const n=clone(S.nation);n.belt.mv=[Date.now(),x];commit(n);render();toast(`Your station fires its engines and settles on ${btName(x,btWorld())}.`);return true;}
function btCanName(x){const W=btWorld(),me=btMe(W);if(!me||!me.strikes.some(s=>s.x===x))return false;const r=W.names.get(x);return !r||r.by===me.i;}
function btRename(x,nm){if(!btCanName(x))return false;const n=clone(S.nation),b=n.belt,v=String(nm||'').replace(/\s+/g,' ').trim().slice(0,24);b.rn=(b.rn||[]).filter(r=>r[0]!==x);if(v)b.rn.push([x,v]);b.rn=b.rn.slice(-6);commit(n);render();return true;}

/* ───────── every save: research finished, hauls home, the ship's name, the points ledger ───────── */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[],b=n&&n.belt;if(!b)return out;const id=myId();
  /* research */
  /* a node that changes the research rate (Research Computers) counts from the moment it finished, not from the last
     points ledger: the points are settled at the old rate up to then */
  const done=(b.rq||[]).filter(q=>q[2]<=now);if(done.length){done.sort((x,y)=>x[2]-y[2]);for(const q of done){if((BT_RS[q[0]].fx||{}).rpx&&q[2]>(b.ra||b.v)){b.rp=btRP(n,q[2]);b.ra=q[2];}b.rd=btSet(b.rd,q[0]);b.rl=(b.rl||[]).concat([[q[0],q[2]]]).slice(-8);out.push(`Research complete: ${BT_RS[q[0]].n}. ${BT_RS[q[0]].d}`);}b.rq=b.rq.filter(q=>q[2]>now);}
  /* the crew names the ship if no one at home voted */
  if(!b.nm){const e=btEvents(b,id)[0];if(e&&now>=e.end)b.nm=btEvDef(e,id).ch[0][2].nm;}
  /* hauls: every mission home since the last save, as the shared replay saw it */
  if(b.st>=0&&b.m){const L=btDecM(b.m)||[],due=L.map((q,k)=>[q,k]).filter(([q])=>q.th<=now&&q.th>(b.hw||0));
    if(due.length){let W=null;try{W=btWorld(now);}catch(e){}const me=W&&W.byId[id];
      if(me){const fx=btFx(b.rd),st=n.stock||{},tot={},notes=[];let rp=0,water=0,pres=0;const L2=L.map(q=>({x:q.x,tm:q.tm,T:q.T,m:q.m,cd:q.cd,fl:q.fl,o:q.o}));
        for(const [q,k] of due){const mi=me.ms.find(z=>z.tm===q.tm&&z.x===q.x),res=mi&&mi.res;if(!res)continue;const H=btHaul(q.x,res.o,fx);L2[k].o=res.o;
          for(const r in H.h)tot[r]=(tot[r]||0)+H.h[r];rp+=H.rp;water+=H.water;pres+=H.pres;
          if(res.o==='p')notes.push(`Platinum on ${btName(q.x,W)}!`);else if(res.o==='j')notes.push(`${btName(q.x,W)} was claimed before your ship arrived.`);}
        for(const r of RES)if(tot[r])st[r]=stockLimit(n,r,Math.max(st[r]||0,0)+tot[r],st[r]);n.stock=st;
        b.rp=btRP(n,now)+rp;b.ra=now;b.m=btEncM(L2);
        if(water&&n.sp){const c=n.sp.mars||n.sp.moon;if(c)c.e=Math.round(((c.e||0)+water)*1000)/1000;}
        if(pres)applyEffects(n,{culture:pres,tour:pres});
        const got=RES.filter(r=>tot[r]).map(r=>tot[r]+' '+resName(r));
        out.push(`${due.length===1?'A ship is':due.length+' ships are'} home from the belt with ${got.length?list(got):'nothing but rubble'}${rp?`, and samples worth ${Math.round(rp)} research points`:''}${water?`; ${fmt1(water)} expansion points of water for your ${n.sp&&n.sp.mars?'Mars':'lunar'} colony`:''}.${notes.length?' '+notes.join(' '):''}`);}}
    b.hw=now;}
  if(b.ra&&now-b.ra>6*3600e3){b.rp=btRP(n,now);b.ra=now;}
  return out;
});
/* the clock: save when a ship comes home or a node finishes */
function btDue(n,now){const b=n&&n.belt;if(!b)return false;if((b.rq||[]).some(q=>q[2]<=now))return true;if(b.st>=0&&b.m&&(btDecM(b.m)||[]).some(q=>q.th<=now&&q.th>(b.hw||0)))return true;if(!b.nm){const e=btEvents(b,myId())[0];if(e&&now>=e.end)return true;}return false;}
tick=(f=>function(){try{const n=S.nation,now=Date.now();if(n&&n.belt&&btDue(n,now)){commit(clone(n));if(S.view==='space'){render();return;}}}catch(e){}return f.apply(this,arguments);})(tick);
/* robot miners send a trickle home from their rocks; half the Mars colony's exports provision the voyage */
function btTrickle(n,now){
  const o={};if(!n||!n.belt||n!==S.nation)return o;now=now||Date.now();const W=btWorld(now),me=W.byId[myId()];if(!me)return o;const fx=btFx(n.belt.rd),A=btAst();
  for(const y of btNow(W,me,now).cl){if(!W.drone[y])continue;const k=btSz(y)[3]*fx.all,ty=A.ty[y];if(ty===1||ty===2)o.iron=(o.iron||0)+3*k*fx.iron;else if(ty===3)o.oil=(o.oil||0)+3*k*fx.ice;else{o.goods=(o.goods||0)+2*k;o.food=(o.food||0)+k;}}
  return o;
}
stockRates=(f=>function(n){const o=f.apply(this,arguments);try{for(const a of [btTrickle(n),btProvision(n)])for(const r in a)if(r in o)o[r]=Math.max(0,o[r]+a[r]);}catch(e){}return o;})(stockRates);
/* ───────── drawing the belt ─────────
   Seen from above, the Sun in the middle. Three levels of detail: one-pixel dots for the whole belt, dots sized by
   the rock further in, and shaped, engraved rocks close up (only those in view). The static part (stars, orbits,
   rocks, claims, stations, rushes) is cached per view and refreshed every ten seconds; hover, selection, the
   player's missions and labels are drawn over it each frame. */
const BT_MAXZ=90,BT_FITR=3.55,BT_L1=450,BT_L2=2400;
function btPal(){
  const P=spPal(),dk=P.dk;if(BT.pal&&BT.pal.dk===dk&&BT.pal.P===P)return BT.pal;
  return BT.pal={P,dk,space:P.space,tyRgb:BT_TY.map(t=>spRGB(t.col[1])),greyRgb:spRGB(dk?'#8d938f':'#b9bdb6'),ty:BT_TY.map(t=>t.col[1]),tyd:BT_TY.map(t=>t.col[0]),grey:dk?'#8d938f':'#b9bdb6',greyd:'#6d716c',gold:'#f2c14e',sun:'#ffd87a',mars:'#d9825b',ink:'#eef3f1',halo:'#0b1212',accent:dk?P.accent:'#5ec2a9',stamp:dk?P.stamp:'#c4aef7',line:'rgba(214,226,222,'};
}
function btViewOf(cv){const k='belt'+(cv.dataset.mode||'');S.btV=S.btV||{};return S.btV[k]||(S.btV[k]={z:1,cx:0,cy:0});}
const btScale=(cv,v)=>Math.min(cv.clientWidth,cv.clientHeight)/(2*BT_FITR)*v.z;
function btClampV(cv,v){v.z=clamp(v.z,1,BT_MAXZ);const s=btScale(cv,v),hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s,R=BT_FITR;v.cx=hw>=R?0:clamp(v.cx,-R+hw,R-hw);v.cy=hh>=R?0:clamp(v.cy,-R+hh,R-hh);}
/* the display radius of a rock in AU at scale s (sizes are exaggerated a million-fold, as on every good map, and
   twice as much again close up so the rocks show their shape) */
const btRd=(x,s)=>0.00055*Math.sqrt(btAst().km[x])*(s?clamp(s/1200,1,2.2):1);
/* which types the viewer can see: all with Spectroscopy, else the rocks its own ships have worked */
function btKnown(W){const me=btMe(W);if(!me)return {all:false,set:new Set()};if(W._kn&&W._kn.me===me&&W._kn.ver===W.ver&&W._kn.rd===me.bt.rd)return W._kn.v;const all=!!me.fx.types,set=new Set();for(const q of me.ms)if(q.res)set.add(q.x);const v={all,set,rich:!!me.fx.rich,pt:!!me.fx.pt};W._kn={me,v,ver:W.ver,rd:me.bt.rd};return v;}
const BT_DRAW={pend:new Set(),cost:{},last:{}};
function btSched(cv){if(BT_DRAW.pend.has(cv))return;BT_DRAW.pend.add(cv);requestAnimationFrame(()=>{BT_DRAW.pend.delete(cv);if(cv.isConnected)(cv.dataset.mode==='voy'?btDrawVoy:btDraw)(cv);});}
function btRedraw(){document.querySelectorAll('canvas.bt-cv').forEach(btSched);}

function btDraw(cv){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const t0=performance.now(),dpr=Math.min(2,window.devicePixelRatio||1),PW=Math.round(w*dpr),PH=Math.round(h*dpr);
  if(cv.width!==PW||cv.height!==PH){cv.width=PW;cv.height=PH;}
  const g=cv.getContext('2d');if(!g)return;const v=btViewOf(cv);btClampV(cv,v);
  const s=btScale(cv,v),ox=w/2-v.cx*s,oy=h/2-v.cy*s,now=Date.now(),W=btWorld(now),C=btPal(),teaser=cv.dataset.mode==='teaser',lod=s<BT_L1?0:s<BT_L2?1:2;
  /* the rocks move about a pixel in this many seconds at this zoom: the cached layer is refreshed that often */
  const bk=Math.round(clamp(1/(7e-6*s),20,600))*1000,tb=Math.floor(now/bk)*bk;
  /* claims elsewhere in the belt change every few seconds when thousands play: take them in at most every 8 seconds */
  if(!cv._wv||(cv._wv!==W.ver&&now-cv._wt>8000)||cv._wW!==W){cv._wv=W.ver;cv._wt=now;cv._wW=W;}
  const key=[PW,PH,dpr,v.z.toFixed(5),tb,cv._wv,C.dk,teaser,btKnown(W).all].join('|');
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=C.space;g.fillRect(0,0,w,h);spStars(g,w,h,C.P);
  /* the cached layer is drawn with a margin all round, so panning only moves it until the view leaves the margin */
  let B=cv._base;if(!B){B=cv._base={cv:document.createElement('canvas'),key:'',ox:0,oy:0};}
  const mg=Math.round(Math.min(w,h)*0.5),Wb=w+2*mg,Hb=h+2*mg;let bx=B.ox-ox,by=B.oy-oy;
  if(B.key!==key||B.Wb!==Wb||B.Hb!==Hb||bx<0||by<0||bx+w>Wb||by+h>Hb){const t1=performance.now();
    if(B.cv.width!==Math.round(Wb*dpr)||B.cv.height!==Math.round(Hb*dpr)){B.cv.width=Math.round(Wb*dpr);B.cv.height=Math.round(Hb*dpr);}
    B.ox=ox+mg;B.oy=oy+mg;B.Wb=Wb;B.Hb=Hb;const bg=B.cv.getContext('2d');bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,B.cv.width,B.cv.height);btBase(bg,W,C,s,B.ox,B.oy,Wb,Hb,dpr,tb,lod,teaser);B.key=key;bx=mg;by=mg;BT_DRAW.base=performance.now()-t1;BT_DRAW.nb=(BT_DRAW.nb||0)+1;}
  g.setTransform(1,0,0,1,0,0);g.drawImage(B.cv,Math.round(bx*dpr),Math.round(by*dpr),PW,PH,0,0,PW,PH);g.setTransform(dpr,0,0,dpr,0,0);
  if(!teaser)btTop(cv,g,W,C,s,ox,oy,w,h,lod,now);
  btMini(cv,W,v,s);
  cv._bt={s,ox,oy,lod};const ms=performance.now()-t0;BT_DRAW.last={ms,lod,z:v.z};(BT_DRAW.cost[lod]||(BT_DRAW.cost[lod]=[])).push(ms);
}
/* the cached layer */
function btBase(g,W,C,s,ox,oy,w,h,dpr,t,lod,teaser){
  g.setTransform(dpr,0,0,dpr,0,0);
  const X=x=>ox+x*s,Y=y=>oy+y*s,x0=-ox/s,x1=(w-ox)/s,y0=-oy/s,y1=(h-oy)/s,A=btAst(),P=btAll(t),kn=btKnown(W);
  if(teaser)g.globalAlpha=0.55;
  /* the Sun, Mars's orbit, distance rings and the Kirkwood gaps */
  const sx=X(0),sy=Y(0);if(sx>-80&&sx<w+80&&sy>-80&&sy<h+80){const R=Math.max(10,0.12*s),gr=g.createRadialGradient(sx,sy,0,sx,sy,R*2.4);gr.addColorStop(0,'rgba(255,236,170,.95)');gr.addColorStop(0.25,'rgba(255,214,120,.55)');gr.addColorStop(1,'rgba(255,200,100,0)');g.fillStyle=gr;g.beginPath();g.arc(sx,sy,R*2.4,0,6.283);g.fill();g.fillStyle=C.sun;g.beginPath();g.arc(sx,sy,Math.max(3,0.03*s),0,6.283);g.fill();}
  g.lineWidth=1;g.setLineDash([4,5]);g.strokeStyle='rgba(217,130,91,.55)';g.beginPath();btArcV(g,sx,sy,BT_MARS*s,w,h);g.stroke();g.setLineDash([]);
  const [mx,my]=btMarsPos(t);g.fillStyle=C.mars;g.beginPath();g.arc(X(mx),Y(my),Math.max(3,0.02*s),0,6.283);g.fill();
  g.strokeStyle=C.line+'.07)';g.beginPath();for(const r of [2,2.5,3,3.5])btArcV(g,sx,sy,r*s,w,h);g.stroke();
  if(s>=300){g.strokeStyle='rgba(242,193,78,.16)';g.setLineDash([2,6]);g.beginPath();for(const [a] of BT_GAPS)btArcV(g,sx,sy,a*s,w,h);g.stroke();g.setLineDash([]);}
  /* rush zones glow (under the rocks) */
  for(const R of btRushes(W,t)){const [rx,ry]=btPos(R.x,t),cx=X(rx),cy=Y(ry),rr=Math.max(12,BT_RUSH_R*s);if(cx<-rr||cx>w+rr||cy<-rr||cy>h+rr)continue;const left=(R.end-t)/(R.end-R.t);
    const gr=g.createRadialGradient(cx,cy,0,cx,cy,rr*1.25);gr.addColorStop(0,`rgba(242,193,78,${0.42+0.3*left})`);gr.addColorStop(0.55,`rgba(242,170,60,${0.16+0.14*left})`);gr.addColorStop(1,'rgba(242,170,60,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,rr*1.25,0,6.283);g.fill();
    g.strokeStyle='rgba(242,193,78,.55)';g.setLineDash([3,4]);g.lineWidth=1;g.beginPath();g.arc(cx,cy,BT_RUSH_R*s,0,6.283);g.stroke();g.setLineDash([]);}
  /* the rocks */
  const own=W.own,lp=W.lapse,m=1/s,vis=[];for(let i=0;i<BT_N;i++){const x=P.X[i],y=P.Y[i];if(x<x0-0.05||x>x1+0.05||y<y0-0.05||y>y1+0.05)continue;vis.push(i);}
  const col=i=>kn.all||kn.set.has(i)?A.ty[i]:-1,live=i=>own[i]>=0&&lp[i]>t;
  if(lod<2){
    /* dots, claim rings and station rings go into a pixel buffer: 20,000 of them would be slow as paths */
    const Wd=Math.round(w*dpr),Hd=Math.round(h*dpr),B=btPixBuf(Wd,Hd),ty=C.tyRgb,gr=C.greyRgb,ta=teaser?0.55:1,a0=Math.round(255*ta*(lod?0.88:(C.dk?0.66:0.72)));
    /* where most of the belt is claimed, claims are a fine grain of colour rather than blobs */
    let nl=0;if(lod===0)for(const i of vis)if(live(i))nl++;const cr=nl>2500?0.55:0.95;
    for(const i of vis){const px=X(P.X[i])*dpr,py=Y(P.Y[i])*dpr,k=col(i),c=k<0?gr:ty[k];
      if(lod===0){if(live(i))btDisc(B,px,py,cr*dpr,W.nats[own[i]].rgb,Math.round(235*ta));else btDisc(B,px,py,(A.km[i]>40?0.8:0.5)*dpr,c,a0);}
      else{const r=Math.max(0.7,btRd(i,s)*s);btDisc(B,px,py,r*dpr,c,a0);if(live(i))btRing(B,px,py,(r+2.4)*dpr,1.6*dpr,W.nats[own[i]].rgb,Math.round(235*ta));}}
    for(const a of W.nats){const x=btStAt(a.bt,t);if(x<0)continue;const px=X(P.X[x]),py=Y(P.Y[x]);if(px<-20||px>w+20||py<-20||py>h+20)continue;
      if(lod===0){if(a.me)btRing(B,px*dpr,py*dpr,3.6*dpr,1.6*dpr,a.rgb,Math.round(255*ta));else btDisc(B,px*dpr,py*dpr,1.5*dpr,a.rgb,Math.round(255*ta));}else{btRing(B,px*dpr,py*dpr,6.5*dpr,2*dpr,a.rgb,Math.round(255*ta));btRing(B,px*dpr,py*dpr,10*dpr,1*dpr,a.rgb,Math.round(150*ta));}}
    B.g.putImageData(B.im,0,0);g.setTransform(1,0,0,1,0,0);g.drawImage(B.cv,0,0);g.setTransform(dpr,0,0,dpr,0,0);
  }else{
    /* shaped rocks: a hashed outline, lit from the Sun, hatched on the night side, a crater or two on the big ones */
    const fills=[[],[],[],[],[]],hatch=new Path2D(),hi=new Path2D(),out=new Path2D(),crat=new Path2D(),rings=new Map();
    for(const i of vis){const cx=X(P.X[i]),cy=Y(P.Y[i]),r=Math.min(64,btRd(i,s)*s);if(cx<-r-4||cx>w+r+4||cy<-r-4||cy>h+r+4)continue;
      const k=col(i),ns=8,poly=new Path2D(),rot=btHs(i,60)*6.283;for(let q=0;q<ns;q++){const a=rot+q/ns*6.283,rr=r*(0.72+0.28*btHs(i,61+q));q?poly.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr):poly.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}poly.closePath();
      fills[k+1].push(poly);out.addPath(poly);
      const ux=-P.X[i],uy=-P.Y[i],ul=Math.hypot(ux,uy)||1,lx=ux/ul,ly=uy/ul;/* towards the Sun */
      if(r>=3.5){const n=r>=12?5:3;for(let q=1;q<=n;q++){const u=-(q/(n+1))*0.78*r,hl=Math.sqrt(Math.max(0,(0.74*r)**2-u*u));const px=cx+lx*u,py=cy+ly*u;hatch.moveTo(px-ly*hl,py+lx*hl);hatch.lineTo(px+ly*hl,py-lx*hl);}
        hi.moveTo(cx+Math.cos(Math.atan2(ly,lx)-0.9)*r*0.78,cy+Math.sin(Math.atan2(ly,lx)-0.9)*r*0.78);hi.arc(cx,cy,r*0.78,Math.atan2(ly,lx)-0.9,Math.atan2(ly,lx)+0.9);}
      if(r>=9){const nc=1+Math.floor(btHs(i,70)*3);for(let q=0;q<nc;q++){const a=btHs(i,71+q)*6.283,d=btHs(i,74+q)*0.45*r,cr=r*(0.1+0.12*btHs(i,77+q));crat.moveTo(cx+Math.cos(a)*d+cr,cy+Math.sin(a)*d);crat.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,cr,0,6.283);}}
      if(live(i)){const a=own[i];let p=rings.get(a);if(!p)rings.set(a,p=new Path2D());const rr=r+4;p.moveTo(cx+rr,cy);p.arc(cx,cy,rr,0,6.283);}}
    fills.forEach((L,k)=>{g.fillStyle=k?C.tyd[k-1]:C.greyd;for(const p of L)g.fill(p);});
    g.fillStyle='rgba(0,0,0,.18)';g.fill(crat);g.strokeStyle='rgba(0,0,0,.42)';g.lineWidth=1;g.stroke(crat);
    g.strokeStyle='rgba(6,10,10,.5)';g.lineWidth=1.1;g.stroke(hatch);
    g.strokeStyle='rgba(255,246,220,.55)';g.lineWidth=1.4;g.stroke(hi);
    g.strokeStyle='rgba(6,10,10,.75)';g.lineWidth=0.9;g.stroke(out);
    g.lineWidth=2;for(const [a,p] of rings){g.strokeStyle=W.nats[a].col;g.stroke(p);}
  }
  /* stations close up: a ring with spokes in the nation's colour (further out they are rings in the pixel buffer) */
  if(lod===2)for(const a of W.nats){const x=btStAt(a.bt,t);if(x<0)continue;const px=X(P.X[x]),py=Y(P.Y[x]);if(px<-20||px>w+20||py<-20||py>h+20)continue;const r=lod===2?Math.min(64,btRd(x,s)*s)+9:lod?6:3.2;
    g.beginPath();g.arc(px,py,r,0,6.283);g.strokeStyle=a.col;g.lineWidth=lod?2:1.5;g.stroke();if(lod){g.beginPath();for(let q=0;q<4;q++){const an=q*1.5708+0.785;g.moveTo(px+Math.cos(an)*r,py+Math.sin(an)*r);g.lineTo(px+Math.cos(an)*(r+4),py+Math.sin(an)*(r+4));}g.stroke();}}
  g.globalAlpha=1;
}
/* the pixel buffer: discs and rings with a soft edge, the strongest alpha wins where they overlap */
function btPixBuf(Wd,Hd){let P=BT.pix;if(!P||P.Wd!==Wd||P.Hd!==Hd){const cv=document.createElement('canvas');cv.width=Wd;cv.height=Hd;const g=cv.getContext('2d'),im=g.createImageData(Wd,Hd);P=BT.pix={Wd,Hd,cv,g,im,u:new Uint32Array(im.data.buffer)};}else P.u.fill(0);return P;}
const btU32=(c,a)=>((a<<24)|(c[2]<<16)|(c[1]<<8)|c[0])>>>0;
function btDisc(P,px,py,r,c,a){
  const Wd=P.Wd,u=P.u;if(r<0.75){const x=Math.floor(px),y=Math.floor(py);if(x<0||y<0||x>=Wd||y>=P.Hd)return;const i=y*Wd+x;if(a>(u[i]>>>24))u[i]=btU32(c,a);return;}
  const x0=Math.max(0,Math.floor(px-r-0.5)),x1=Math.min(Wd-1,Math.ceil(px+r+0.5)),y0=Math.max(0,Math.floor(py-r-0.5)),y1=Math.min(P.Hd-1,Math.ceil(py+r+0.5));
  for(let y=y0;y<=y1;y++){const dy=y+0.5-py;for(let x=x0;x<=x1;x++){const dx=x+0.5-px,cv=r+0.5-Math.sqrt(dx*dx+dy*dy);if(cv<=0)continue;const al=cv>=1?a:Math.round(a*cv),i=y*Wd+x;if(al>(u[i]>>>24))u[i]=btU32(c,al);}}
}
function btRing(P,px,py,rr,lw,c,a){
  const Wd=P.Wd,u=P.u,R=rr+lw/2+1,x0=Math.max(0,Math.floor(px-R)),x1=Math.min(Wd-1,Math.ceil(px+R)),y0=Math.max(0,Math.floor(py-R)),y1=Math.min(P.Hd-1,Math.ceil(py+R)),hw=lw/2+0.5;
  for(let y=y0;y<=y1;y++){const dy=y+0.5-py;for(let x=x0;x<=x1;x++){const dx=x+0.5-px,cv=hw-Math.abs(Math.sqrt(dx*dx+dy*dy)-rr);if(cv<=0)continue;const al=cv>=1?a:Math.round(a*cv),i=y*Wd+x;if(al>(u[i]>>>24))u[i]=btU32(c,al);}}
}
/* a circle, or only the part of it inside the w × h view (a dashed orbit 50,000 pixels round is slow to draw) */
function btArcV(g,cx,cy,R,w,h){
  const dx=Math.max(0,-cx,cx-w),dy=Math.max(0,-cy,cy-h),dmin=Math.hypot(dx,dy),dmax=Math.max(Math.hypot(cx,cy),Math.hypot(cx-w,cy),Math.hypot(cx,cy-h),Math.hypot(cx-w,cy-h));
  if(R<dmin-2||R>dmax+2)return;if(R<1.5*Math.max(w,h)||(cx>=0&&cx<=w&&cy>=0&&cy<=h)){g.moveTo(cx+R,cy);g.arc(cx,cy,R,0,6.2832);return;}
  const ac=Math.atan2(h/2-cy,w/2-cx);let lo=0,hi=0;for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){let d=Math.atan2(y-cy,x-cx)-ac;d=(d+9.4248)%6.2832-3.1416;if(d<lo)lo=d;if(d>hi)hi=d;}
  g.moveTo(cx+R*Math.cos(ac+lo-0.02),cy+R*Math.sin(ac+lo-0.02));g.arc(cx,cy,R,ac+lo-0.02,ac+hi+0.02);
}
/* the live layer: reach, own claims, missions, the ship, selection, labels */
function btTop(cv,g,W,C,s,ox,oy,w,h,lod,now){
  const X=x=>ox+x*s,Y=y=>oy+y*s,me=btMe(W),P=btAll(now),sel=S.btSel,hv=+(cv.dataset.hover||-1);
  g.lineCap='round';g.lineJoin='round';
  /* the voyage: the spiral and the ship, until the station is founded */
  const nb=S.nation&&S.nation.belt;if(nb&&!(nb.st>=0)){const geo=btVoyGeo(nb.v,nb.d),sh=btShipAt(nb.v,nb.d,now),k=Math.round(sh.f*(geo.pts.length-1));
    g.beginPath();geo.pts.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.setLineDash([3,4]);g.strokeStyle='rgba(242,193,78,.45)';g.lineWidth=1.2;g.stroke();g.setLineDash([]);
    g.beginPath();geo.pts.slice(0,k+1).forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.strokeStyle=C.gold;g.lineWidth=2;g.stroke();btShipGlyph(g,X(sh.x),Y(sh.y),sh.ang||0,C);}
  if(me){const n=btNow(W,me,now),fx=me.fx,st=btStAt(me.bt,now);
    if(st>=0){const sx=X(P.X[st]),sy=Y(P.Y[st]);
      /* reach */
      g.beginPath();btArcV(g,sx,sy,fx.reach*s,w,h);g.setLineDash([6,5]);g.strokeStyle=C.accent;g.globalAlpha=0.7;g.lineWidth=1.3;g.stroke();g.setLineDash([]);g.globalAlpha=1;
      /* own claims: an ink-white ring so you can find them */
      if(lod){g.beginPath();for(const y of n.cl){const r=(lod===2?Math.min(64,btRd(y,s)*s)+4:Math.max(0.7,btRd(y,s)*s)+2.2)+2.4,px=X(P.X[y]),py=Y(P.Y[y]);g.moveTo(px+r,py);g.arc(px,py,r,0,6.283);}g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1;g.stroke();}
      /* missions in flight: out along an arc, a while at the rock, home along another */
      for(const q of n.out){const [ax,ay]=btPos(btStAt(me.bt,q.t0),q.t0),[bx,by]=btPos(q.x,q.ta),[cx,cy]=btPos(btStAt(me.bt,q.th),q.th);
        const leg=now<q.ta?0:now<q.ta+BT_MINE_H*3600e3?1:2,f=leg===0?(now-q.t0)/(q.ta-q.t0):leg===2?(now-q.ta-BT_MINE_H*3600e3)/(q.th-q.ta-BT_MINE_H*3600e3):1;
        const arc=(p0,p1,dash)=>{const [x0,y0]=p0,[x1,y1]=p1,mx=(x0+x1)/2,my=(y0+y1)/2,L=Math.hypot(x1-x0,y1-y0),qx=mx-(y1-y0)*0.18,qy=my+(x1-x0)*0.18;return {x0,y0,x1,y1,qx,qy,L};};
        const A1=arc([ax,ay],[bx,by]),A2=arc([bx,by],[cx,cy]);
        for(const [Q,on] of [[A1,leg===0],[A2,leg===2]]){g.beginPath();g.moveTo(X(Q.x0),Y(Q.y0));g.quadraticCurveTo(X(Q.qx),Y(Q.qy),X(Q.x1),Y(Q.y1));g.setLineDash(on?[4,4]:[2,6]);g.strokeStyle=on?C.stamp:'rgba(196,174,247,.35)';g.lineWidth=on?1.6:1;g.stroke();g.setLineDash([]);}
        const Q=leg===2?A2:A1,u=leg===1?1:clamp(f,0,1),bxp=(1-u)*(1-u)*Q.x0+2*u*(1-u)*Q.qx+u*u*Q.x1,byp=(1-u)*(1-u)*Q.y0+2*u*(1-u)*Q.qy+u*u*Q.y1,tx=2*(1-u)*(Q.qx-Q.x0)+2*u*(Q.x1-Q.qx),ty=2*(1-u)*(Q.qy-Q.y0)+2*u*(Q.y1-Q.qy);
        const tpx=X(P.X[q.x]),tpy=Y(P.Y[q.x]);g.beginPath();g.arc(tpx,tpy,(lod===2?Math.min(64,btRd(q.x,s)*s):3)+6,0,6.283);g.strokeStyle=C.stamp;g.lineWidth=1.4;g.stroke();
        btShipGlyph(g,X(bxp),Y(byp),Math.atan2(ty,tx),C,true);}}}
  /* the struck rock at the heart of each rush: a four-pointed star */
  for(const R of btRushes(W,now)){const px=X(P.X[R.x]),py=Y(P.Y[R.x]);if(px<-20||px>w+20||py<-20||py>h+20)continue;const u=lod===2?Math.min(64,btRd(R.x,s)*s)+9:lod?9:6;
    g.beginPath();for(let q=0;q<8;q++){const an=q*0.7854-1.5708,rr=q%2?u*0.32:u;q?g.lineTo(px+Math.cos(an)*rr,py+Math.sin(an)*rr):g.moveTo(px+Math.cos(an)*rr,py+Math.sin(an)*rr);}g.closePath();g.fillStyle=C.gold;g.fill();g.strokeStyle='rgba(6,10,10,.7)';g.lineWidth=1;g.stroke();}
  /* hover and selection */
  const ring=(x,col,lw,extra)=>{const px=X(P.X[x]),py=Y(P.Y[x]),r=(lod===2?Math.min(64,btRd(x,s)*s):lod?Math.max(1,btRd(x,s)*s):1.5)+(extra||7);g.beginPath();g.arc(px,py,r,0,6.283);g.strokeStyle=col;g.lineWidth=lw;g.stroke();};
  if(hv>=0&&hv!==(sel&&sel.x))ring(hv,'rgba(255,255,255,.85)',1.3,6);
  if(sel&&sel.x>=0){ring(sel.x,C.gold,2.4,8);}
  btLabels(cv,g,W,C,s,ox,oy,w,h,lod,now,P);
}
function btShipGlyph(g,x,y,a,C,small){const u=small?4.2:6.5;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(u*1.4,0);g.lineTo(-u,u*0.8);g.lineTo(-u*0.55,0);g.lineTo(-u,-u*0.8);g.closePath();g.fillStyle=small?C.stamp:C.gold;g.fill();g.strokeStyle='rgba(6,10,10,.8)';g.lineWidth=1;g.stroke();if(!small){g.beginPath();g.arc(0,0,u*2.2,0,6.283);g.strokeStyle='rgba(242,193,78,.35)';g.stroke();}g.restore();}
function btLabels(cv,g,W,C,s,ox,oy,w,h,lod,now,P){
  /* keep clear of the minimap and the zoom buttons */
  const boxes=[],cr=cv.getBoundingClientRect();for(const el of cv.parentElement?cv.parentElement.querySelectorAll('canvas.sp-mini,.map-ctrl'):[]){if(el.classList.contains('sp-mini')&&btViewOf(cv).z<1.4)continue;const r=el.getBoundingClientRect();if(r.width)boxes.push({x:r.left-cr.left-4,y:r.top-cr.top-4,w:r.width+8,h:r.height+8});}
  const X=x=>ox+x*s,Y=y=>oy+y*s,col={ink:C.ink,sheet:C.halo},me=btMe(W);g.textAlign='center';g.textBaseline='middle';
  const lab=(t,x,y,font,a,force)=>{g.font=font;const tw=g.measureText(t).width,fs=+((/([\d.]+)px/.exec(font)||[])[1])||12,b={x:x-tw/2-3,y:y-fs/2-2,w:tw+6,h:fs+4};if(force?(b.x+b.w<0||b.x>w||b.y+b.h<0||b.y>h):(b.x<2||b.x+b.w>w-2||b.y<2||b.y+b.h>h-2))return false;if(!force&&boxes.some(q=>q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h))return false;boxes.push(b);g.globalAlpha=a==null?1:a;mfxLabel(g,t,x,y,col,2.8);g.globalAlpha=1;return true;};
  const F=(wt,px,it)=>(it?'italic ':'')+wt+' '+px+'px '+MAP_FONT;
  /* the ship on its voyage */
  const nb=S.nation&&S.nation.belt;if(nb&&!(nb.st>=0)){const sh=btShipAt(nb.v,nb.d,now);lab(`The ${btShip(nb)}`+(sh.f<1?`, day ${Math.floor((now-nb.v)/DAY)}`:''),X(sh.x),Y(sh.y)-18,F(700,13),1,true);}
  /* stations: yours, then those with the most claims */
  if(!W._ord||W._ordT!==Math.floor(now/BT_MIN)){W._ord=W.nats.filter(a=>btStAt(a.bt,now)>=0).map(a=>[a,btNow(W,a,now).cl.length]).sort((p,q)=>q[1]-p[1]).map(p=>p[0]);W._ordT=Math.floor(now/BT_MIN);}
  const list=me&&btStAt(me.bt,now)>=0?[me].concat(W._ord.filter(a=>a!==me)):W._ord;let k=0,tried=0;
  for(const a of list){if(k>=(lod===0?6:lod===1?40:60)||tried>400)break;const x=btStAt(a.bt,now),px=X(P.X[x]),py=Y(P.Y[x]);if(px<-60||px>w+60||py<-30||py>h+30)continue;tried++;
    const r=lod===2?Math.min(64,btRd(x,s)*s)+16:lod?13:9;if(lab(a.name,px,py-r-4,F(a===me?700:600,a===me?13.5:12),1,a===me))k++;}
  /* rushes */
  for(const R of btRushes(W,now)){const [rx,ry]=btPos(R.x,now),cx=X(rx),cy=Y(ry),rr=Math.max(12,BT_RUSH_R*s),t=`Rush: ${btName(R.x,W)} · ${Math.max(1,Math.ceil((R.end-now)/3600e3))} h left`;
    if(!lab(t,cx,cy+(rr>70?-26:rr+10),F(600,11.5,1),1))lab(t,cx,cy+(rr>70?28:-rr-10),F(600,11.5,1),1);}
  /* Mars and the Sun, the gaps */
  if(lod===0){const [mx,my]=btMarsPos(now);lab('Mars',X(mx),Y(my)-12,F(500,11,1),0.85);lab('Sun',X(0),Y(0)+18,F(500,11,1),0.8);}
  if(s>=300&&s<6000){const cy=Y(0),cx=X(0);for(const [a,,r] of BT_GAPS){const yy=oy+(h/2-oy);const dy=(h/2-cy)/s;if(Math.abs(dy)>=a)continue;const dx=Math.sqrt(a*a-dy*dy),gx=cx+(cv.clientWidth/2>cx?1:-1)*dx*s;lab(`${r} Kirkwood gap`,gx,h/2,F(500,10.5,1),0.6);}}
  /* rock names close up: the selection, your targets, claims and the big ones */
  if(lod===2){const vis=[];const x0=-ox/s,x1=(w-ox)/s,y0=-oy/s,y1=(h-oy)/s;for(let i=0;i<BT_N;i++){const x=P.X[i],y=P.Y[i];if(x<x0||x>x1||y<y0||y>y1)continue;const pr=(S.btSel&&S.btSel.x===i?1e6:0)+(W.own[i]>=0&&W.lapse[i]>now?1e4:0)+btAst().km[i];vis.push([pr,i]);}
    vis.sort((a,b)=>b[0]-a[0]);let n=0;for(const [,i] of vis){if(n>60)break;const r=Math.min(64,btRd(i,s)*s);if(lab(btName(i,W),X(P.X[i]),Y(P.Y[i])+r+11,F(500,11.5,1),0.92))n++;}}
  else if(lod===1){let n=0;for(let i=0;i<60&&n<20;i++){const px=X(P.X[i]),py=Y(P.Y[i]);if(lab(btName(i,W),px,py+11,F(500,10.5,1),0.7))n++;}}
}
/* the minimap: the whole belt, and where you are looking */
function btMini(cv,W,v,s){
  const m=cv.parentElement&&cv.parentElement.querySelector('canvas.sp-mini');if(!m)return;m.style.visibility=v.z<1.4?'hidden':'visible';if(v.z<1.4)return;const mw=m.clientWidth,mh=m.clientHeight;if(!mw||!mh)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);if(m.width!==Math.round(mw*dpr)){m.width=Math.round(mw*dpr);m.height=Math.round(mh*dpr);}
  const g=m.getContext('2d'),C=btPal(),k=Math.min(mw,mh)/(2*BT_FITR),ox=mw/2,oy=mh/2,t=Math.floor(Date.now()/60000)*60000,key=t+'|'+m.width+'|'+C.dk+'|'+W.ver;
  if(!BT.mc||BT.mc.key!==key){const c=BT.mc&&BT.mc.cv||document.createElement('canvas');c.width=m.width;c.height=m.height;const q=c.getContext('2d');q.setTransform(dpr,0,0,dpr,0,0);q.fillStyle=C.space;q.fillRect(0,0,mw,mh);
    const P=btAll(t);q.fillStyle=C.grey;q.globalAlpha=0.55;for(let i=0;i<BT_N;i+=3)q.fillRect(ox+P.X[i]*k,oy+P.Y[i]*k,0.8,0.8);q.globalAlpha=1;q.fillStyle=C.sun;q.beginPath();q.arc(ox,oy,2,0,6.283);q.fill();BT.mc={cv:c,key};}
  g.setTransform(1,0,0,1,0,0);g.drawImage(BT.mc.cv,0,0);g.setTransform(dpr,0,0,dpr,0,0);
  const me=btMe(W),now=Date.now();if(me){const x=btStAt(me.bt,now);if(x>=0){const [a,b]=btPos(x,now);g.beginPath();g.arc(ox+a*k,oy+b*k,3,0,6.283);g.fillStyle=C.stamp;g.fill();g.strokeStyle='#fff';g.lineWidth=1;g.stroke();}}
  const hw=cv.clientWidth/2/s,hh=cv.clientHeight/2/s;g.strokeStyle='#fff';g.lineWidth=1.4;g.strokeRect(ox+(v.cx-hw)*k,oy+(v.cy-hh)*k,2*hw*k,2*hh*k);m._k={k,ox,oy};
}

/* ───────── the long voyage: Mars, the spiral and the ship ───────── */
function btDrawVoy(cv){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const t0=performance.now(),dpr=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  const g=cv.getContext('2d'),C=btPal(),bt=S.nation&&S.nation.belt;if(!g||!bt)return;const now=Date.now(),geo=btVoyGeo(bt.v,bt.d),sh=btShipAt(bt.v,bt.d,now),s=Math.min(w/2,h/2)/3.45,ox=w/2,oy=h/2,X=x=>ox+x*s,Y=y=>oy+y*s;
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=C.space;g.fillRect(0,0,w,h);spStars(g,w,h,C.P);
  /* the belt as a band of dust, one rock in five */
  const P=btAll(Math.floor(now/60000)*60000);g.fillStyle=C.grey;g.globalAlpha=C.dk?0.42:0.5;for(let i=0;i<BT_N;i+=4)g.fillRect(X(P.X[i]),Y(P.Y[i]),1,1);g.globalAlpha=1;
  const gr=g.createRadialGradient(ox,oy,0,ox,oy,26);gr.addColorStop(0,'rgba(255,236,170,.95)');gr.addColorStop(0.3,'rgba(255,214,120,.5)');gr.addColorStop(1,'rgba(255,200,100,0)');g.fillStyle=gr;g.beginPath();g.arc(ox,oy,26,0,6.283);g.fill();g.fillStyle=C.sun;g.beginPath();g.arc(ox,oy,4,0,6.283);g.fill();
  g.setLineDash([4,5]);g.strokeStyle='rgba(217,130,91,.6)';g.lineWidth=1;g.beginPath();g.arc(ox,oy,BT_MARS*s,0,6.283);g.stroke();g.setLineDash([]);
  g.strokeStyle='rgba(242,193,78,.25)';g.setLineDash([2,5]);g.beginPath();g.arc(ox,oy,geo.rD*s,0,6.283);g.stroke();g.setLineDash([]);
  const [lx,ly]=btMarsPos(bt.v),[mx,my]=btMarsPos(now);g.fillStyle=C.mars;g.beginPath();g.arc(X(mx),Y(my),4.5,0,6.283);g.fill();
  g.beginPath();g.arc(X(lx),Y(ly),5,0,6.283);g.strokeStyle=C.mars;g.lineWidth=1.4;g.stroke();
  /* the spiral: travelled in gold, still to come dashed */
  const k=Math.round(sh.f*(geo.pts.length-1));g.lineCap='round';g.lineJoin='round';
  g.beginPath();geo.pts.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.setLineDash([3,5]);g.strokeStyle='rgba(242,193,78,.5)';g.lineWidth=1.2;g.stroke();g.setLineDash([]);
  g.beginPath();geo.pts.slice(0,k+1).forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.strokeStyle=C.gold;g.lineWidth=2.4;g.stroke();
  const [ex,ey]=geo.pts[geo.pts.length-1];g.beginPath();g.arc(X(ex),Y(ey),6,0,6.283);g.strokeStyle=C.gold;g.lineWidth=1.6;g.stroke();g.beginPath();g.arc(X(ex),Y(ey),2,0,6.283);g.fillStyle=C.gold;g.fill();
  btShipGlyph(g,X(sh.x),Y(sh.y),sh.ang||0,C);
  g.textAlign='center';g.textBaseline='middle';const col={ink:C.ink,sheet:C.halo},F=(wt,px,it)=>(it?'italic ':'')+wt+' '+px+'px '+MAP_FONT;
  /* labels pushed outwards from the Sun, so they stay clear of the orbits and of each other */
  const out=(x,y,d)=>{const r=Math.hypot(x,y)||1;return [X(x)+x/r*d,Y(y)+y/r*d];},boxes=[],lab=(t,p,font,a)=>{g.font=font;const w2=g.measureText(t).width/2+3;let [x,y]=p;x=clamp(x,w2+2,w-w2-2);y=clamp(y,10,h-10);for(let k=0;k<6;k++){if(!boxes.some(b=>Math.abs(b[0]-x)<b[2]+w2&&Math.abs(b[1]-y)<14))break;y+=14;}boxes.push([x,y,w2]);g.globalAlpha=a||1;mfxLabel(g,t,x,y,col,2.6);g.globalAlpha=1;};
  lab(`The ${btShip(bt)}`,out(sh.x,sh.y,20),F(700,13));lab('Sun',[ox,oy+20],F(500,11,1));lab(`arrival, ${BT_DEST[bt.d].n}`,out(ex,ey,22),F(500,11,1));lab('Mars today',out(mx,my,-16),F(500,11,1));lab('left Mars here',out(lx,ly,-18),F(500,11,1),0.85);
  BT_DRAW.voy=performance.now()-t0;
}
/* ───────── the Belt tab of the Space page ───────── */
/* G's page draws the Moon and Mars tabs; a third tab, The Belt, is added to its tab bar, and the Belt page is
   drawn here with the same header (G's sp-tab handler sets S.spBody) */
VIEWS_EXT.space=(f=>now=>{
  const n=S.nation;if(S.spBody==='belt'){if(n&&spAccess(n,'moon',now))return btView(now);S.spBody='moon';}
  let h=f(now);const a='<div class="stabs sp-tabs" role="tablist" aria-label="Bodies">',i=h.indexOf(a);if(i>=0){const j=h.indexOf('</div>',i);if(j>0)h=h.slice(0,j)+btTabBtn(false,now)+h.slice(j);}return h;})(VIEWS_EXT.space);
/* the stockpile strip under the Space header, on every body: the agency's teams and missions, landings, colony
   buildings, the Belt's launch and its research all spend it. What the agency's next step costs is marked on it. */
VIEWS_EXT.space=(f=>now=>{const h=f(now),n=S.nation;if(!n||typeof h!=='string')return h;
  const i=h.indexOf('</header>');return i<0?h:h.slice(0,i+9)+c3Strip(n,now,{need:spStripNeed(n,now||Date.now())})+h.slice(i+9);})(VIEWS_EXT.space);
/* the cost of the space agency's next step, on the Moon tab where the agency is drawn (null when there is none) */
function spStripNeed(n,now){
  if(OBS||!n||n.npc||S.spBody==='mars'||S.spBody==='belt'||typeof mcOf!=='function')return null;
  const w=mcOf(n);if(!w||!w.a)return null;try{const nx=mcNextStep(n,now);return nx&&nx.cost||null;}catch(e){return null;}
}
function btTabBtn(on,now){return `<button role="tab" class="stab${on?' on':''}" aria-selected="${on}" data-act="sp-tab" data-b="belt">The Belt${btReady(S.nation,now)?'':' <span class="chip">Locked</span>'}</button>`;}
function btView(now){
  const n=S.nation,mars=spAccess(n,'mars',now),tab=S.btTab==='lab'?'lab':'map';
  /* the Space page's own head, road and tabs (the simpler page's, below): Mars and the Belt are near by now */
  const head=spHeadHTML('belt')+spRoadHTML(n,now),tabs=spBodyTabs('belt',n,now);
  const b=n.belt,res=b?b.rd:0,rq=b?(b.rq||[]).filter(q=>q[2]>now).length:0;
  const sub=`<div class="bt-sub" role="tablist" aria-label="Belt pages"><button role="tab" class="bt-st${tab==='map'?' on':''}" aria-selected="${tab==='map'}" data-act="bt-tab" data-v="map">The belt</button><button role="tab" class="bt-st${tab==='lab'?' on':''}" aria-selected="${tab==='lab'}" data-act="bt-tab" data-v="lab">Mining research <span class="bt-cnt">${btCount(res)} of ${BT_RS.length}${rq?' · 1 under way':''}</span></button></div>`;
  if(tab==='lab')return head+tabs+sub+btLab(now);
  if(!btReady(n,now))return head+tabs+sub+btTeaser(n,now);
  const voy=b&&now<btArr(b)?btVoySec(now):'';
  return head+tabs+sub+voy+`<div class="map-layout sp-layout bt-layout">
    <div class="ml-map">${btBox('')}</div>
    <aside class="map-panel sp-panel bt-panel" id="bt-panel" aria-live="polite">${beltPanel(now)}</aside>
    <div class="ml-legend">${btLegend(now)}</div></div>${btTable(now)}${btNews(now)}`;
}
function btBox(mode){
  const coarse=window.matchMedia&&matchMedia('(pointer: coarse)').matches;
  if(mode==='voy')return `<div class="map-wrap sp-wrap bt-wrap bt-vwrap"><canvas class="bt-cv" data-mode="voy" role="img" aria-label="The voyage from Mars to the belt"></canvas></div>`;
  return `<div class="map-wrap sp-wrap bt-wrap${mode?' sp-'+mode:''}"><canvas class="bt-cv"${mode?` data-mode="${mode}"`:''} data-hover="-1" role="img" aria-label="Map of the asteroid belt"></canvas>
    ${mode==='teaser'?'':`<canvas class="sp-mini" aria-label="The whole belt: select to move the view"></canvas><div class="map-ctrl"><button type="button" class="mc-b" data-act="bt-zoom" data-d="1" aria-label="Zoom in">+</button><button type="button" class="mc-b" data-act="bt-zoom" data-d="-1" aria-label="Zoom out">−</button><button type="button" class="mc-b" data-act="bt-fit" aria-label="Show the whole belt">Fit</button>${S.nation&&S.nation.belt?'<button type="button" class="mc-b" data-act="bt-me" aria-label="Go to my station or ship">Me</button>':''}</div><div class="map-tip" hidden></div><p class="map-hint">${coarse?'Drag to move · pinch to zoom':'Drag to move · Ctrl + scroll to zoom'}</p>`}</div>`;
}
/* before the Olympus Spaceport: the belt, faintly, and the road to it */
function btTeaser(n,now){
  const W=btWorld(now),st=W.nats.filter(a=>btStAt(a.bt,now)>=0),out=W.nats.filter(a=>now<btArr(a.bt)),regs=new Set(W.nats.map(a=>a.reg)).size;
  const col=n.sp&&n.sp.mars?spColony(SPB.mars,n.sp.mars,n.sp.tf):null,os=col&&col.blds.find(b=>b.k==='os');
  const step=(ok,t,body)=>`<li class="${ok?'done':''}"><span class="sp-ck" aria-hidden="true">${ok?'✓':''}</span><span><b>${t}</b>${body?`<span class="hint">${body}</span>`:''}</span></li>`;
  return `<div class="sp-teaser">${btBox('teaser')}<div class="sp-tz"><p class="eyebrow">The belt is waiting</p><h2 class="h2">Twenty thousand rocks and a five-month voyage</h2>
    <ol class="sp-steps">
      ${step(!!col,'Land a colony on Mars',col?'Done.':'Mars opens with a Starport on the Moon.')}
      ${step(!!os&&os.d<=now,'Build the Olympus Spaceport on a Martian volcano',os?(os.d<=now?'Done.':`Under construction: ready in ${fmtDur(os.d-now)}.`):'')}
      ${step(false,'Launch the Belt Expedition',`${esc(costText(BT_LAUNCH))}, and half of your Mars colony’s exports while the ship is out.`)}
      ${step(false,`${BT_VOY_D} days in transit`,'Research better miners on the way.')}
      ${step(false,'Found a station and mine','Claim rocks, strike platinum, start a rush.')}
    </ol>
    <p class="hint">${st.length||out.length?`Out there already: ${st.length===1?'one station':st.length+' stations'}${out.length?`, and ${out.length===1?'one expedition':out.length+' expeditions'} on the way`:''}, from ${regs===1?'one region':regs+' regions'}.`:'No nation has reached the belt yet. The first gets the pick of the rocks.'}</p></div></div>${btTable(now)}`;
}
/* the long voyage */
function btVoySec(now){
  const n=S.nation,b=n.belt,sh=btShipAt(b.v,b.d,now),geo=btVoyGeo(b.v,b.d),day=Math.floor((now-b.v)/DAY),left=btArr(b)-now,mor=btMorale(b,myId());
  const evs=btEvents(b,myId()).filter(e=>e.t<=now);
  return `<section class="bt-voy"><div class="bt-vmap">${btBox('voy')}</div><div class="bt-vside"><p class="eyebrow">The long voyage</p><h2 class="h2">The ${esc(btShip(b))}, ${b2Days(day)} out</h2>
    <dl class="sp-stats bt-vstats"><div><dt>Day</dt><dd>${day} of ${BT_VOY_D}</dd></div><div><dt>Days left</dt><dd data-live="bt-left">${Math.ceil(left/DAY)}</dd></div>
      <div><dt>Covered</dt><dd>${btKmTxt(sh.km)} <span class="hint">of ${btKmTxt(geo.len*BT_KM)}</span></dd></div><div><dt>Arrives</dt><dd>${fmtDate(btArr(b))}</dd></div>
      <div><dt>Bound for</dt><dd>${esc(cap1(BT_DEST[b.d].n))}</dd></div><div><dt>Crew morale</dt><dd>${mor} <span class="hint">${mor>=3?'· +1 on every roll':`· 3 for +1 on every roll`}</span></dd></div></dl>
    <span class="bar sp-bar bt-vbar"><i data-live="bt-voybar" data-s="${b.v}" data-d="${btArr(b)}" style="width:${(sh.f*100).toFixed(2)}%"></i></span>
    <div class="bt-cta"><p><b>Research now, mine on arrival.</b> Everything you research on the way is on board when the ship arrives.</p><button class="btn" data-act="bt-tab" data-v="lab">Open mining research</button></div>
    ${evs.length?`<h3 class="lbl-h">The ship’s log</h3><ol class="bt-log">${evs.slice().reverse().map(e=>btEvHtml(e,now)).join('')}</ol>`:`<p class="hint">The first news from the ship comes in about two weeks.</p>`}</div></section>`;
}
const btKmTxt=km=>km>=1e9?(km/1e9).toFixed(2)+' billion km':Math.round(km/1e6)+' million km';
function btEvHtml(e,now){
  const D=btEvDef(e,myId()),day=Math.floor((e.t-S.nation.belt.v)/DAY);
  if(e.c==null&&now<e.end)return `<li class="bt-ev open"><p class="bt-evh"><span class="hint num">Day ${day}</span> <b>${esc(D.t)}</b></p><p>${esc(D.d)}</p><div class="bt-evc">${D.ch.map((c,k)=>{const lack=c[2].st?btEvLack(S.nation,c[2].st,now):'';return `<button class="btn${k?'':' ghost'} small-btn" data-act="bt-ev" data-j="${e.i}" data-c="${k}"${lack?` aria-disabled="true" title="Needs ${esc(costText(c[2].st))}; you have ${esc(lack)}"`:''}>${esc(c[0])}${lack?` <span class="hint">(needs ${esc(costText(c[2].st))})</span>`:''}</button>`;}).join('')}</div><p class="hint">If no one answers before the next news, the crew chooses “${esc(D.ch[0][0])}”.</p></li>`;
  const c=D.ch[e.eff]||D.ch[0];return `<li class="bt-ev"><p class="bt-evh"><span class="hint num">Day ${day}</span> <b>${esc(D.t)}</b></p><p class="hint">${esc(D.d)} ${e.c==null?'The crew decided:':'You chose:'} ${esc(c[0])}. ${esc(c[1])}</p></li>`;
}
/* the side panel. Named beltPanel, not btPanel: the bug desk's ticket thread (0590) is btPanel, and in one script the
   later declaration of a name replaces the earlier one for every caller, so the belt drew a ticket button (14 Dec) */
function beltPanel(now){
  now=now||Date.now();const n=S.nation,b=n.belt,W=btWorld(now),me=btMe(W),msg=S.btMsg?`<p class="err">${esc(S.btMsg)}</p>`:'',sel=S.btSel&&S.btSel.x>=0?S.btSel.x:-1;
  if(!b){const d=S.btDest==null?1:S.btDest;
    return `<p class="eyebrow">The Belt Expedition</p><h3 class="sp-ph">Launch from Mars</h3><p class="hint">Your Olympus Spaceport can send one great ship to the asteroid belt. The voyage takes ${BT_VOY_D} days, and every nation, from every region, will be able to watch it.</p>
      <fieldset class="bt-dest"><legend class="lbl">Destination</legend>${BT_DEST.map((x,k)=>`<label class="bt-do${k===d?' on':''}"><input type="radio" name="bt-dest" value="${k}" data-act="bt-dest"${k===d?' checked':''}><span><b>${esc(cap1(x.n))}</b> <span class="hint">${x.a} AU</span><span class="hint">${esc(x.d)}</span></span></label>`).join('')}</fieldset>
      <p class="hint">It costs ${esc(costText(BT_LAUNCH))} from your stockpile, and half of your Mars colony’s exports until the ship arrives.</p>
      ${(p=>p?`<p class="err">${esc(p)}</p>`:`<button class="btn" data-act="bt-launch">Launch the Belt Expedition</button>`)(btLaunchProblem(n,now))}${msg}${sel>=0?btRockInfo(sel,W,now):''}`;}
  if(now<btArr(b))return `<p class="eyebrow">In transit</p><h3 class="sp-ph">The ${esc(btShip(b))}</h3><p class="hint">Arrives ${fmtDate(btArr(b))} in ${esc(BT_DEST[b.d].n)}. Until then, look around the belt: select a rock to see what is known about it.</p>${msg}${sel>=0?btRockInfo(sel,W,now):''}`;
  if(!(b.st>=0)){const cs=btCands(b,now),kn=btKnown(W);
    return `<p class="eyebrow">Arrived</p><h3 class="sp-ph">Choose a home rock</h3><p class="hint">The ${esc(btShip(b))} is parked in ${esc(BT_DEST[b.d].n)}. Your station will travel with the rock you choose. A big rock is a fine landmark; what matters for mining is what lies within reach of it.</p>
      <ul class="bt-cands">${cs.map(c=>`<li class="${sel===c.x?'on':''}"><button class="linkish" data-act="bt-pick" data-x="${c.x}">${esc(btName(c.x,W))}</button> <span class="hint">${esc(btRockShort(c.x,kn))} · ${c.d.toFixed(3)} AU away</span></li>`).join('')}</ul>
      ${sel>=0&&cs.some(c=>c.x===sel)?`<button class="btn" data-act="bt-found">Found the station on ${esc(btName(sel,W))}</button>`:'<p class="hint">Select a rock in the list or on the map.</p>'}${msg}`;}
  /* the station */
  const fx=me.fx,st=btNow(W,me,now),sx=btStAt(b,now),soon=st.cl.filter(y=>W.lapse[y]-now<DAY);
  const top=`<p class="eyebrow">Your belt station</p><h3 class="sp-ph">${esc(btName(sx,W))}</h3><p class="hint">Founded ${fmtDate(b.sa)}${b.mv?`, moved ${fmtDate(b.mv[0])}`:''}, ${btAst().a[sx].toFixed(2)} AU from the Sun.</p>
    <dl class="sp-stats"><div><dt>Claims</dt><dd>${st.cl.length} of ${fx.cap}</dd></div><div><dt>Ships out</dt><dd>${st.out.length} of ${fx.crews}</dd></div>
      <div><dt>Reach</dt><dd>${fx.reach} AU</dd></div><div><dt>Robot miners</dt><dd>${fx.miners?`${st.dr} of ${fx.miners} at work`:'None yet'}</dd></div></dl>
    ${soon.length?`<p class="hint bt-warn">${soon.length===1?'One claim lapses':soon.length+' claims lapse'} within a day: ${esc(list(soon.slice(0,3).map(y=>btName(y,W))))}. Work ${soon.length===1?'it':'them'} again to keep ${soon.length===1?'it':'them'}.</p>`:''}${msg}`;
  const rock=sel>=0?`<div class="sp-tile">${btRockInfo(sel,W,now)}${btRockActions(sel,W,now)}</div>`:`<p class="hint sp-pick">Select a rock inside the dashed circle to send a ship.</p>`;
  const outs=st.out.length?`<h4 class="lbl-h">Ships out</h4><ul class="sp-prog">${st.out.map(q=>{const leg=now<q.ta?`arrives in ${fmtWait(q.ta-now)}`:now<q.ta+BT_MINE_H*3600e3?'mining now':`home in ${fmtWait(q.th-now)}`;return `<li><span>${esc(btName(q.x,W))}</span><span class="hint">${leg}</span><span class="bar"><i data-live="sp-bar" data-s="${q.t0}" data-d="${q.th}" style="width:${clamp((now-q.t0)/(q.th-q.t0)*100,0,100).toFixed(1)}%"></i></span></li>`;}).join('')}</ul>`:'';
  const recent=me.ms.filter(q=>q.th<=now&&q.res).slice(-5).reverse();
  const rec=recent.length?`<h4 class="lbl-h">Recent hauls</h4><ul class="bt-rec">${recent.map(q=>`<li><span class="bt-o o-${q.res.o}">${q.res.j?'Beaten to it':esc(cap1(BT_OUT[q.res.o]))}</span> ${esc(btName(q.x,W))} <span class="hint">· ${q.res.j?'another nation’s claim':`rolled ${q.res.d20}${(q.m+(q.res.rb||0)>=0?' + ':' − ')+Math.abs(q.m+(q.res.rb||0))}`}</span></li>`).join('')}</ul>`:'';
  const cls=st.cl.length?`<h4 class="lbl-h">Claims, soonest to lapse</h4><ul class="bt-cls">${st.cl.slice(0,8).map(y=>`<li><button class="linkish" data-act="bt-goto" data-x="${y}">${esc(btName(y,W))}</button>${W.drone[y]?' <span class="chip">Miner</span>':''} <span class="hint">until ${fmtWhen(W.lapse[y])}</span></li>`).join('')}</ul>${st.cl.length>8?`<p class="hint">and ${st.cl.length-8} more.</p>`:''}`:'';
  const mv=fx.move&&!b.mv?`<p class="hint">Station Engines are ready: select a rock within reach and move your station there, once.</p>`:'';
  return top+rock+outs+rec+cls+mv;
}
function btRockShort(x,kn){const A=btAst(),sz=btSz(x);return `${kn.all||kn.set.has(x)?BT_TY[A.ty[x]].n:'Unknown type'}, ${sz[1]} (${Math.round(A.km[x])} km)`;}
function btRockInfo(x,W,now){
  const A=btAst(),kn=btKnown(W),o=btOwner(W,x,now),so=btStOn(W,x,now),R=btInRush(W,x,now),fam=A.fam[x]>=0?btFams()[A.fam[x]]:null,nm=W.names.get(x);
  const known=kn.all||kn.set.has(x),notes=[];
  if(known)notes.push(BT_TY[A.ty[x]].d);if(kn.rich||kn.set.has(x))notes.push(`richness ${Math.round(A.rich[x]*100)}% (hauls ×${(0.5+A.rich[x]).toFixed(2)})`);
  if(A.ty[x]===2&&(kn.pt||W.strikes.some(s=>s.x===x)))notes.push(A.pt[x]?'platinum-group veins':'no platinum veins');
  if(fam)notes.push(`the ${fam.nm} family`);
  return `<p class="sp-tn"><b>${esc(btName(x,W))}</b> <span class="hint">${esc(btRockShort(x,kn))}</span></p>
    <p class="hint">${A.a[x].toFixed(3)} AU from the Sun, once round in ${Math.round(btPer(A.a[x]))} days${notes.length?' · '+esc(notes.join(', ')):''}</p>
    ${nm?`<p class="hint">Named by ${esc(W.nats[nm.by].name)} after a platinum strike; once ${esc(btAst().nm[x])}.</p>`:''}
    <p class="hint">${so?`${so.me?'Your':esc(so.name)+'’s'} station`:o?`Claimed by ${o.me?'you':esc(o.name)+(o.reg!==REG.id?' ('+esc((REG_BY_ID[o.reg]||{}).name||'')+')':'')} until ${fmtWhen(W.lapse[x])}${W.drone[x]?', a robot miner at work':''}`:'Unclaimed'}${R?` · <b class="bt-rushw">in a rush</b> started by ${esc(W.nats[R.a].name)}, ${Math.ceil((R.end-now)/3600e3)} h left`:''}</p>`;
}
function btRockActions(x,W,now){
  const n=S.nation,P=btPlan(n,x,now);if(P.why&&/home, not a mine|station sits/.test(P.why))return `<p class="hint">${esc(P.why)}</p>`;
  const st=stockNow(n,now),ct=RES.filter(r=>P.cost&&P.cost[r]).map(r=>`<span class="cost${st[r]+1e-6<P.cost[r]?' short':''}">${P.cost[r]} ${resName(r)}</span>`).join('');
  /* only what the player knows: the type and richness of a rock stay hidden until researched or worked */
  const kn=btKnown(W),seen=kn.set.has(x),vis=P.mods?P.mods.filter(p=>p[2]||seen):[],hidden=P.mods&&vis.length<P.mods.length,mk=vis.reduce((a,p)=>a+p[1],0)+(P.rb||0);
  const parts=vis.map(p=>`${p[1]>0?'+':'−'}${Math.abs(p[1])} ${p[0]}`).concat(P.rb?[`+${P.rb} rush`]:[]);
  const tk=kn.all||seen,ty=btAst().ty[x],ptKnown=kn.pt||W.strikes.some(s=>s.x===x),od=P.mods?btOddsShown(x,mk,P.fl,tk,ptKnown):null;
  const oddsRow=od?`<div class="bt-odds" aria-label="Chances">${[['r','Rubble'],['c',tk?(ty===0||ty===3?'Ice':'Ore'):'Ore or ice'],['v','Rich vein'],['p','Platinum']].map(([k,l])=>od[k]?`<span class="bt-ob o-${k==='c'?(tk&&(ty===0||ty===3)?'i':'o'):k}" style="flex:${Math.max(od[k],4)}"><b>${od[k]}%</b> ${l}</span>`:'').join('')}</div>`:'';
  const mv=btFx(n.belt.rd).move&&!n.belt.mv&&!btMoveProblem(x)?`<button class="btn ghost small-btn" data-act="bt-move">Move the station here</button>`:'';
  const nameIt=btCanName(x)?`<form class="sp-ren bt-ren" data-x="${x}"><input maxlength="24" placeholder="Name this rock" aria-label="New name" value="${esc((W.names.get(x)||{}).nm||'')}"><button class="btn" type="submit">Name it</button></form><p class="hint">You struck platinum here: the rock is yours to name.</p>`:'';
  if(!P.d&&P.d!==0)return `<p class="hint">${esc(P.why||'')}</p>`;
  return `<h4 class="lbl-h">Send a ship</h4><p class="hint">${P.d.toFixed(3)} AU away now: ${fmtWait(P.T*BT_MIN)} each way, an hour at the rock, home ${fmtWhen(P.th)}.</p>
    <p class="bt-roll">d20 ${mk>=0?'+':'−'} ${Math.abs(mk)}${hidden?' ± ?':''}${parts.length||hidden?` <span class="hint">(${esc(parts.concat(hidden?['the rock’s type and richness, unknown until prospected']:[]).join(', '))})</span>`:''}</p>${oddsRow}
    ${tk&&ty===2&&!ptKnown?'<p class="hint">If this metallic rock has platinum-group veins, 21 or more (or a natural 20) strikes platinum. Platinum Assay shows which rocks have them.</p>':''}
    <p class="hint">A worked rock is yours for ${P.cd} days${P.fx.miners?`, or ${P.cd*3} with a robot miner left on it`:''}.</p>
    <div class="sp-bf"><span class="opt-c">${ct}</span>${P.why?'':`<span class="bt-send">${P.fx.miners?`<label class="bt-dr"><input type="checkbox" id="bt-drone"${P.free>0?(S.btDrone===false?'':' checked'):' disabled'}> Leave a robot miner${P.free>0?'':' (all at work)'}</label>`:''}<button class="btn" data-act="bt-send">Send a ship</button></span>`}</div>
    ${P.why?`<p class="opt-why">${esc(P.why)}</p>`:''}${mv}${nameIt}`;
}
function btLegend(now){
  const C=btPal();return `<div class="map-legend sp-legend bt-legend">${BT_TY.map(t=>`<span class="lg"><i class="sp-sw" style="background:${t.col[1]}"></i>${esc(t.n)}</span>`).join('')}<span class="lg"><i class="sp-sw" style="background:${C.grey}"></i>Type unknown (Spectroscopy shows it)</span>
    <span class="lg"><i class="bt-lg-cl"></i>Claimed, in the nation’s colour</span><span class="lg"><i class="bt-lg-st"></i>A station</span><span class="lg"><i class="bt-lg-reach"></i>Your ships’ reach</span><span class="lg"><i class="bt-lg-ms"></i>Your ships out</span><span class="lg"><i class="bt-lg-rush"></i>A platinum rush, for ${BT_RUSH_H} hours</span><span class="lg"><i class="bt-lg-gap"></i>Kirkwood gaps, cleared by Jupiter</span></div>`;
}
/* every station and expedition, from every region */
function btTable(now){
  const W=btWorld(now),me=btMe(W),st=W.nats.filter(a=>btStAt(a.bt,now)>=0).map(a=>[a,btNow(W,a,now)]),out=W.nats.filter(a=>now<btArr(a.bt));if(!st.length&&!out.length)return '';
  st.sort((p,q)=>q[1].cl.length-p[1].cl.length||p[0].bt.sa-q[0].bt.sa);let rows=st.slice(0,20);const mine=st.find(p=>p[0]===me);if(mine&&!rows.includes(mine))rows.push(mine);
  const regs=new Set(W.nats.map(a=>a.reg)).size,nm=a=>`<span class="nm"><span class="sp-fl">${(a.fl&&a.fl.length?a.fl:[a.col]).map(c=>`<i style="background:${safeColor(c,'#888888')}"></i>`).join('')}</span>${a.me?`<b>${esc(a.name)}</b>`:a.reg===REG.id?nationLink(a.id,a.name,false):esc(a.name)}</span>`;
  return `<section class="section"><h2 class="h2">Stations in the belt</h2><p class="hint" style="margin-bottom:12px">${st.length?(st.length===1?'One station':st.length+' stations')+(out.length?` and ${out.length===1?'one expedition':out.length+' expeditions'} on the way`:''):`No stations yet; ${out.length===1?'one expedition':out.length+' expeditions'} on the way`}, from ${regs===1?'one region':regs+' regions'}.</p>
    ${st.length?`<div class="tbl-wrap"><table class="tbl sp-tbl bt-tbl"><thead><tr><th>Nation</th><th>Home</th><th>Station</th><th class="c-pop">Claims</th><th class="c-pop">Ships out</th><th>Founded</th><th></th></tr></thead><tbody>
    ${rows.map(([a,s])=>{const R=REG_BY_ID[a.reg];return `<tr class="${a.me?'me':''}"><td>${nm(a)}<span class="hint sp-cn">The ${esc(btShip(a.bt))}</span></td><td class="c-cat">${esc(R?R.name:'')}</td><td class="c-cat">${esc(btName(btStAt(a.bt,now),W))}</td><td class="c-pop">${s.cl.length}</td><td class="c-pop">${s.out.length}</td><td class="c-cat">${fmtDate(a.bt.sa)}</td><td><button class="btn ghost small-btn" data-act="bt-goto" data-x="${btStAt(a.bt,now)}">Show</button></td></tr>`;}).join('')}</tbody></table></div>`:''}
    ${out.length?`<h3 class="lbl-h">On the way</h3><ul class="bt-onway">${out.sort((p,q)=>p.bt.v-q.bt.v).slice(0,12).map(a=>{const d=Math.floor((now-a.bt.v)/DAY);return `<li>${nm(a)} <span class="hint">The ${esc(btShip(a.bt))} is ${b2Days(d)} out, bound for ${esc(BT_DEST[a.bt.d].n)}, ${b2Days(Math.ceil((btArr(a.bt)-now)/DAY))} to go</span></li>`;}).join('')}</ul>`:''}</section>`;
}
/* news from the belt: launches, arrivals, stations, strikes and rushes, from every region */
function btEvents2(W,now,since){
  const out=[];for(const a of W.nats){const R=REG_BY_ID[a.reg],who=esc(a.name)+(R?` <span class="hint">(${esc(R.name)})</span>`:''),b=a.bt;
    if(b.v>=since&&b.v<=now)out.push({t:b.v,h:`${who} launched the Belt Expedition from Mars, bound for ${esc(BT_DEST[b.d].n)}.`});
    if(btArr(b)>=since&&btArr(b)<=now)out.push({t:btArr(b),h:`The ${esc(btShip(b))} of ${who} reached the belt after ${BT_VOY_D} days.`});
    if(b.sa>=since&&b.sa<=now)out.push({t:b.sa,h:`${who} founded a station on ${esc(btName(b.st,W))}.`});}
  for(const s of W.strikes){if(s.t<since||s.t>now)continue;const a=W.nats[s.a],R=REG_BY_ID[a.reg];out.push({t:s.t,h:`Platinum! The ${esc(s.ship)} of ${esc(a.name)}${R?` <span class="hint">(${esc(R.name)})</span>`:''} struck it rich on ${esc(btName(s.x,W))}.`});}
  for(const R of W.rushes){if(R.end<since||R.t>now)continue;const n=W.nats.filter(a=>a.ms.some(q=>q.ta>=R.t&&q.ta<R.end&&btDist(q.x,R.x,q.ta)<BT_RUSH_R)).length;if(n>1)out.push({t:Math.min(now,R.end),h:`The rush around ${esc(btName(R.x,W))} drew ships from ${n} nations.`});}
  return out.sort((a,b)=>b.t-a.t);
}
function btNews(now){const ev=btEvents2(btWorld(now),now,now-60*DAY).slice(0,12);if(!ev.length)return '';
  return `<section class="section"><h2 class="h2">The Prospector’s Gazette</h2><ul class="sp-news">${ev.map(e=>`<li><span class="hint num">${fmtDate(e.t)}</span><span>${e.h}</span></li>`).join('')}</ul></section>`;}

/* ───────── the research tree ───────── */
const BT_ROMAN=['I','II','III','IV','V','VI'];
function btLab(now){
  const n=S.nation,b=n.belt,open=!!b,fx=btFx(b?b.rd:0),rp=b?btRP(n,now):0,parts=btRateParts(n,now),rate=parts.reduce((s,p)=>s+p[1],0),q=b?(b.rq||[]).filter(q=>q[2]>now):[];
  const voy=b&&now<btArr(b);
  const head=`<div class="bt-labh"><div><p class="eyebrow">Mining research</p><h2 class="h2">Better space miners</h2>
      <p class="hint">${open?(voy?'<b>Research now, mine on arrival.</b> Everything finished on the way is on board when the ship reaches the belt. ':'')+`One node at a time${fx.slots>1?' (two with Research Computers)':''}. Each costs research points and some resources, and takes hours to days.`:'Research opens when the Belt Expedition launches. Here is what your miners could become.'}</p></div>
    ${open?`<dl class="sp-stats bt-rstats"><div><dt>Research points</dt><dd data-live="bt-rp">${Math.floor(rp)}</dd></div><div><dt>A day</dt><dd>${fmt1(rate)} <span class="hint">+ samples</span></dd></div><div><dt>Researched</dt><dd>${btCount(b.rd)} of ${BT_RS.length}</dd></div><div><dt>Slots</dt><dd>${q.length} of ${fx.slots} busy</dd></div></dl>`:''}</div>
    ${open?`<p class="hint bt-rparts">${esc(parts.map(p=>p[0]+' '+fmt1(p[1])).join(' · '))} a day. Ships bring samples home too: 2 to 20 points a haul.</p>`:''}
    ${q.length?q.map(([i,s,e])=>`<div class="bt-rnow"><span><b>${esc(BT_RS[i].n)}</b> <span class="hint">${esc(BT_BR[BT_RS[i].b][1])} · ready in ${fmtWait(e-now)}</span></span><span class="bar"><i data-live="sp-bar" data-s="${s}" data-d="${e}" style="width:${clamp((now-s)/(e-s)*100,0,100).toFixed(1)}%"></i></span></div>`).join(''):''}
    ${S.btMsg&&S.btTab==='lab'?`<p class="err">${esc(S.btMsg)}</p>`:''}
    <p class="bt-sum"><b>Your miners now:</b> ${esc(btFxText(fx))}</p>`;
  const card=R=>{const st=b?btResState(b,R.i,now):'locked',p=b&&st==='open'?btResProblem(n,R.i,now):'',qq=b&&(b.rq||[]).find(x=>x[0]===R.i),xb=R.ri.filter(j=>BT_RS[j].b!==R.b);
    return `<div class="bt-node st-${st}${p?' cant':''}${R.t?'':' bt-t0'}" data-i="${R.i}" style="grid-column:${R.b+1};grid-row:${R.t+2}"><p class="bt-nh"><b>${esc(R.n)}</b><span class="bt-tier">${BT_ROMAN[R.t]}</span></p><p class="bt-nd">${esc(R.d)}</p>
      ${xb.length?`<p class="bt-nx">Also needs ${esc(list(xb.map(j=>BT_RS[j].n+' ('+BT_BR[BT_RS[j].b][1]+')')))}</p>`:''}
      ${st==='done'?'<p class="bt-ns">✓ Researched</p>':st==='busy'&&qq?`<p class="bt-ns">Under way · ${fmtWait(qq[2]-now)}</p><span class="bar"><i data-live="sp-bar" data-s="${qq[1]}" data-d="${qq[2]}" style="width:${clamp((now-qq[1])/(qq[2]-qq[1])*100,0,100).toFixed(1)}%"></i></span>`:
        `<p class="bt-nc">${R.rp} points · ${esc(costText(R.cost))} · ${R.h<24?R.h+' h':fmtWait(R.h*3600e3)}</p>${st==='open'?`<button class="btn small-btn${p?' ghost':''}" data-act="bt-res" data-i="${R.i}"${p?` disabled title="${esc(p)}"`:''}>Research</button>${p&&!/slot|One node/.test(p)?`<p class="opt-why">${esc(p.replace(/^Needs (\d+) research points: you have \d+\./,'Needs $1 points.'))}</p>`:''}`:''}`}</div>`;};
  return head+`<div class="bt-treew"><div class="bt-tree" id="bt-tree">${BT_BR.map(([k,nm,d],bi)=>`<div class="bt-bh" style="grid-column:${bi+1};grid-row:1"><b>${esc(nm)}</b><span class="hint">${esc(d)}</span><span class="bt-bp">${b?BT_RS.filter(R=>R.b===bi&&btHas(b.rd,R.i)).length:0} of 6</span></div>`+BT_RS.filter(R=>R.b===bi).map(card).join('')).join('')}<svg class="bt-lines" aria-hidden="true"></svg></div></div>`;
}
function btFxText(fx){return [`roll ${fx.roll>=0?'+':''}${fx.roll}${fx.metal?` (+${fx.roll+fx.metal} at metallic rocks)`:''}`,`hauls ×${(fx.yield*fx.hold*fx.all).toFixed(2)}`,`rubble on ${fx.sift?4:6} or less`,`rich veins on ${fx.vein?16:17}+`,`${fx.crews} ${fx.crews===1?'ship':'ships'} at once`,`speed ×${fx.speed.toFixed(2)}`,`reach ${fx.reach} AU`,`claims last ${fx.days} days`,`up to ${fx.cap} claims`].concat(fx.miners?[`${fx.miners} robot ${fx.miners===1?'miner':'miners'}`]:[]).concat(fx.types?['types visible']:[]).concat(fx.pt?['platinum veins visible']:[]).join(' · ');}
/* the lines between nodes, measured after layout (prerequisites in the same branch, and across branches) */
function btTreeLines(){
  const T=document.getElementById('bt-tree');if(!T)return;const svg=T.querySelector('svg.bt-lines'),r0=T.getBoundingClientRect();if(!svg||!r0.width)return;
  svg.setAttribute('width',r0.width);svg.setAttribute('height',r0.height);svg.setAttribute('viewBox',`0 0 ${r0.width} ${r0.height}`);
  const stacked=getComputedStyle(T).display!=='grid'||getComputedStyle(T).gridTemplateColumns.split(' ').length<6,b=S.nation&&S.nation.belt;let out='';
  for(const R of BT_RS)for(const j of R.ri){const A=T.querySelector(`.bt-node[data-i="${j}"]`),B=T.querySelector(`.bt-node[data-i="${R.i}"]`);if(!A||!B)continue;const same=BT_RS[j].b===R.b;if(stacked&&!same)continue;
    const a=A.getBoundingClientRect(),c=B.getBoundingClientRect(),x1=a.left+a.width/2-r0.left,y1=a.bottom-r0.top,x2=c.left+c.width/2-r0.left,y2=c.top-r0.top,done=b&&btHas(b.rd,j);
    out+=same?`<path d="M${x1} ${y1}V${y2}" class="${done?'on':''}"/>`:`<path d="M${x1} ${y1}C${x1} ${(y1+y2)/2} ${x2} ${(y1+y2)/2} ${x2} ${y2}" class="x${done?' on':''}" data-f="${j}" data-t="${R.i}"/>`;}
  svg.innerHTML=out;
  if(!T._hl){T._hl=1;const hl=i=>{T.querySelectorAll('.bt-lines path.x').forEach(p=>p.classList.toggle('hl',i!=null&&(p.dataset.f===i||p.dataset.t===i)));T.querySelectorAll('.bt-node').forEach(c=>c.classList.toggle('pre',i!=null&&BT_RS[+i]&&BT_RS[+i].ri.includes(+c.dataset.i)&&BT_RS[+c.dataset.i].b!==BT_RS[+i].b));};
    T.addEventListener('pointerover',e=>{const c=e.target.closest('.bt-node');hl(c?c.dataset.i:null);});T.addEventListener('pointerleave',()=>hl(null));T.addEventListener('focusin',e=>{const c=e.target.closest('.bt-node');hl(c?c.dataset.i:null);});}
}

/* ───────── the canvases and the clicks ───────── */
let btRO=null;
function btInit(){
  const cvs=document.querySelectorAll('canvas.bt-cv');if(cvs.length){if(!btRO&&window.ResizeObserver)btRO=new ResizeObserver(es=>es.forEach(e=>btSched(e.target)));
    cvs.forEach(cv=>{if(!cv._btb){cv._btb=1;if(cv.dataset.mode!=='voy'&&cv.dataset.mode!=='teaser')btBind(cv);if(btRO)btRO.observe(cv);}(cv.dataset.mode==='voy'?btDrawVoy:btDraw)(cv);});}
  if(document.getElementById('bt-tree')){btTreeLines();if(!BT.treeRO&&window.ResizeObserver){BT.treeRO=new ResizeObserver(()=>btTreeLines());}const T=document.getElementById('bt-tree');if(BT.treeRO&&T&&!T._ro){T._ro=1;BT.treeRO.observe(T);}}
}
initMaps=(f=>function(){const r=f.apply(this,arguments);try{btInit();}catch(e){}return r;})(initMaps);
function btPosOf(cv,e){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
/* the rock under the pointer: the nearest within its drawn size (or 7 px) */
function btHit(cv,px,py){const v=btViewOf(cv),s=btScale(cv,v),wx=v.cx+(px-cv.clientWidth/2)/s,wy=v.cy+(py-cv.clientHeight/2)/s,P=btAll(Date.now()),lod=s<BT_L1?0:s<BT_L2?1:2;let best=-1,bd=1e9;
  const tol=7/s;for(let i=0;i<BT_N;i++){const dx=P.X[i]-wx,dy=P.Y[i]-wy;if(Math.abs(dx)>0.05+tol||Math.abs(dy)>0.05+tol)continue;const d=Math.hypot(dx,dy),r=lod===2?Math.min(64/s,btRd(i,s)):lod?btRd(i,s):0;if(d<=r+tol&&d-r<bd){bd=d-r;best=i;}}return best;}
function btZoomAt(cv,x,y,f){const v=btViewOf(cv),s=btScale(cv,v),w=cv.clientWidth,h=cv.clientHeight,wx=v.cx+(x-w/2)/s,wy=v.cy+(y-h/2)/s;v.z=clamp(v.z*f,1,BT_MAXZ);const s2=btScale(cv,v);v.cx=wx-(x-w/2)/s2;v.cy=wy-(y-h/2)/s2;btSched(cv);}
function btBind(cv){
  const tip=cv.parentElement.querySelector('.map-tip'),pts=new Map();let moved=0,pinch=0,hvT=0;
  const spread=()=>{const a=[...pts.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);};
  cv.addEventListener('pointerdown',e=>{const hn=cv.parentElement.querySelector('.map-hint');if(hn)hn.remove();try{cv.setPointerCapture(e.pointerId);}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(pts.size===2)pinch=spread();cv.classList.add('dragging');});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);
    if(!p){const t=performance.now();if(t-hvT<30)return;hvT=t;const [x,y]=btPosOf(cv,e),c=btHit(cv,x,y);if(+cv.dataset.hover!==c){cv.dataset.hover=String(c);btSched(cv);}btTip(cv,c,e,tip);return;}
    const v=btViewOf(cv);if(pts.size===1){const s=btScale(cv,v),dx=e.clientX-p.x,dy=e.clientY-p.y;moved+=Math.abs(dx)+Math.abs(dy);v.cx-=dx/s;v.cy-=dy/s;p.x=e.clientX;p.y=e.clientY;if(tip&&moved>4)tip.hidden=true;btSched(cv);}
    else if(pts.size===2){p.x=e.clientX;p.y=e.clientY;const d=spread(),a=[...pts.values()];if(pinch>0){const r=cv.getBoundingClientRect();btZoomAt(cv,(a[0].x+a[1].x)/2-r.left,(a[0].y+a[1].y)/2-r.top,d/pinch);}pinch=d;moved+=10;}});
  const end=e=>{const had=pts.delete(e.pointerId);if(pts.size<2)pinch=0;if(!pts.size)cv.classList.remove('dragging');if(e.pointerType!=='mouse'){if(tip)tip.hidden=true;cv.dataset.hover='-1';}
    if(had&&e.type==='pointerup'&&moved<6){const [x,y]=btPosOf(cv,e);btSelect(btHit(cv,x,y));}};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('pointerleave',()=>{if(pts.size)return;cv.dataset.hover='-1';if(tip)tip.hidden=true;btSched(cv);});
  cv.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const [x,y]=btPosOf(cv,e);btZoomAt(cv,x,y,Math.exp(-e.deltaY*0.005));},{passive:false});
  const mini=cv.parentElement.querySelector('canvas.sp-mini');
  if(mini){let down=false;const mv=e=>{const k=mini._k;if(!k)return;const r=mini.getBoundingClientRect(),v=btViewOf(cv);v.cx=(e.clientX-r.left-k.ox)/k.k;v.cy=(e.clientY-r.top-k.oy)/k.k;btSched(cv);};
    mini.addEventListener('pointerdown',e=>{down=true;try{mini.setPointerCapture(e.pointerId);}catch(_){}mv(e);e.stopPropagation();});mini.addEventListener('pointermove',e=>{if(down)mv(e);});mini.addEventListener('pointerup',()=>{down=false;});mini.addEventListener('pointercancel',()=>{down=false;});}
}
function btTip(cv,x,e,tip){
  if(!tip)return;if(x<0){tip.hidden=true;return;}const now=Date.now(),W=btWorld(now),kn=btKnown(W),o=btOwner(W,x,now),so=btStOn(W,x,now),R=btInRush(W,x,now),me=btMe(W),b=S.nation&&S.nation.belt;
  const bits=[btRockShort(x,kn),so?(so.me?'Your station':so.name+'’s station'):o?(o.me?'Your claim':'Claimed by '+o.name)+' until '+fmtWhen(W.lapse[x]):null,R?'In a rush':null];
  if(me&&b&&b.st>=0&&!so){const s=btStAt(b,now),d=btDist(s,x,now),fx=me.fx;bits.push(`${d.toFixed(2)} AU from your station${d>fx.reach?', out of reach':`, ${fmtWait(Math.max(20,Math.round((1.5+d/(BT_SPEED*fx.speed))*60))*BT_MIN)} each way`}`);}
  mapShowTip(cv,e,tip,btName(x,W),bits.filter(Boolean).join(' · '));
}
function btSelect(x){S.btSel=x>=0?{x}:null;S.btMsg='';btRefresh();btRedraw();
  if(window.innerWidth<=1100&&x>=0){const pn=document.getElementById('bt-panel');if(pn){const r=pn.getBoundingClientRect();if(r.top>window.innerHeight*0.72)window.scrollBy({top:r.top-window.innerHeight*0.45,behavior:'smooth'});}}}
function btRefresh(){const p=document.getElementById('bt-panel');if(p)p.innerHTML=beltPanel(Date.now());else if(S.view==='space'&&S.spBody==='belt')render();}
function btGoto(x,z){const now=Date.now(),[a,b]=btPos(x,now);S.btV=S.btV||{};S.btV.belt={z:z||40,cx:a,cy:b};}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^bt-/.test(a))return;const cv=document.querySelector('canvas.bt-cv:not([data-mode])');
  if(a==='bt-tab'){S.btTab=el.dataset.v==='lab'?'lab':'map';S.btMsg='';S.spBody='belt';if(S.view!=='space'){go('space');return;}render();if(S.btTab==='lab')window.scrollTo({top:0});return;}
  if(a==='bt-zoom'&&cv){btZoomAt(cv,cv.clientWidth/2,cv.clientHeight/2,+el.dataset.d>0?1.8:1/1.8);return;}
  if(a==='bt-fit'&&cv){const v=btViewOf(cv);v.z=1;v.cx=0;v.cy=0;btSched(cv);return;}
  if(a==='bt-me'){const b=S.nation&&S.nation.belt,now=Date.now();if(b&&cv){const x=btStAt(b,now);if(x>=0)btGoto(x,30);else{const s=btShipAt(b.v,b.d,now);S.btV=S.btV||{};S.btV.belt={z:12,cx:s.x,cy:s.y};}btSched(cv);}return;}
  if(a==='bt-goto'){const x=+el.dataset.x;if(x>=0){btGoto(x,40);S.btSel={x};S.btTab='map';if(cv){btSched(cv);btRefresh();cv.scrollIntoView({block:'nearest',behavior:'smooth'});}else{S.spBody='belt';go('space');}}return;}
  if(a==='bt-dest'){S.btDest=+el.value||0;return;}
  if(a==='bt-launch'){const r=document.querySelector('input[name="bt-dest"]:checked');btLaunch(r?+r.value:S.btDest==null?1:S.btDest);return;}
  if(a==='bt-ev'){if(btEvChoose(+el.dataset.j,+el.dataset.c))render();return;}
  if(a==='bt-pick'){const x=+el.dataset.x;S.btSel={x};btGoto(x,30);btRefresh();btRedraw();return;}
  if(a==='bt-found'&&S.btSel){btFound(S.btSel.x);return;}
  if(a==='bt-send'&&S.btSel){const d=document.getElementById('bt-drone');S.btDrone=d?d.checked:S.btDrone;if(btSend(S.btSel.x,!!(d&&d.checked)))render();return;}
  if(a==='bt-res'){if(btResStart(+el.dataset.i))render();return;}
  if(a==='bt-move'&&S.btSel){btMove(S.btSel.x);return;}
});
document.addEventListener('submit',e=>{const f=e.target.closest('form.bt-ren');if(!f)return;e.preventDefault();const i=f.querySelector('input');btRename(+f.dataset.x,i?i.value:'');});
/* the page keeps itself fresh: live numbers every two seconds, the map every ten, a new snapshot re-renders */
setInterval(()=>{if(S.view!=='space'||S.spBody!=='belt'||document.hidden)return;const now=Date.now();
  if(BT.wa!==S.worldAll){const first=BT.wa===undefined;BT.wa=S.worldAll;if(!first){const ae=document.activeElement;if(!(ae&&ae.closest&&ae.closest('form,.bt-ren'))){render();return;}}}
  const n=S.nation;if(n&&n.belt){document.querySelectorAll('[data-live="bt-rp"]').forEach(el=>{el.textContent=Math.floor(btRP(n,now));});document.querySelectorAll('[data-live="bt-left"]').forEach(el=>{el.textContent=Math.ceil((btArr(n.belt)-now)/DAY);});}
  document.querySelectorAll('[data-live="bt-voybar"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.style.width=clamp((now-a)/(b-a)*100,0,100).toFixed(2)+'%';});
  if(now-(BT.lastRd||0)>10000){BT.lastRd=now;btRedraw();}
},2000);
/* ───────── the bell, the Region page, the Dispatch, How to play, the Nation and visit pages, honours ───────── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||!n.belt)return [];const b=n.belt,id=myId(),since=now-14*DAY,out=[],ship=`the ${btShip(b)}`,E=(t,txt)=>{if(t>=since&&t<=now)out.push({t,k:'belt',kl:'Belt',txt,go:'space'});};
  E(b.v,`The Belt Expedition has left Mars for ${BT_DEST[b.d].n}: ${BT_VOY_D} days to go. Research now, mine on arrival.`);
  for(const d of [1/3,2/3,14/15].map(f=>Math.round(BT_VOY_D*f)))E(b.v+d*DAY,`${cap1(ship)} is ${d} days out: ${BT_VOY_D-d} to go.`);
  for(const e of btEvents(b,id)){const D=btEvDef(e,id);E(e.t,e.c==null&&now<e.end?`News from ${ship}: ${D.t.toLowerCase()}. Choose what the crew does.`:`News from ${ship}: ${D.t.toLowerCase()}.`);}
  if(!(b.st>=0))E(btArr(b),`${cap1(ship)} has reached the belt after ${BT_VOY_D} days. Choose a rock for your station.`);
  else E(b.sa,`Your belt station is founded on ${btName(b.st)}.`);
  for(const [i,t] of b.rl||[])E(t,`Research complete: ${BT_RS[i].n}.`);
  let W=null;try{W=btWorld(now);}catch(e){}const me=W&&W.byId[id];
  if(me){const fx=me.fx;for(const q of me.ms.filter(q=>q.res&&q.th<=now&&q.th>=since).slice(-8)){const H=btHaul(q.x,q.res.o,fx),got=RES.filter(r=>H.h[r]).map(r=>H.h[r]+' '+resName(r));
      E(q.th,q.res.o==='j'?`Your ship found ${btName(q.x,W)} already claimed, and came home with a few samples.`:`Home from ${btName(q.x,W)}: ${BT_OUT[q.res.o]}${got.length?', '+list(got):''}.`);}
    const st=btNow(W,me,now);for(const y of st.cl){const l=W.lapse[y];if(l-now<DAY)E(Math.max(l-DAY,now-1),`Your claim on ${btName(y,W)} lapses ${fmtWhen(l)} unless a ship works it again.`);}
    const sx=btStAt(b,now);for(const R of W.rushes){const mine=R.a===me.i,near=sx>=0&&btDist(sx,R.x,R.t)<fx.reach+BT_RUSH_R;if(!mine&&!fx.rushx&&!near)continue;
      E(R.t,mine?`Platinum! ${cap1(ship)} struck it rich on ${btName(R.x,W)}. A rush is on: rocks nearby roll +3 for ${BT_RUSH_H} hours, for everyone.`:`A platinum rush has started around ${btName(R.x,W)}, struck by ${W.nats[R.a].name}. Rocks nearby roll +${fx.rushx?5:3} for ${BT_RUSH_H} hours.`);}}
  return out.sort((a,c)=>a.t-c.t).slice(-14);
});
/* bell entries about the belt open the Belt tab */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="space"]');if(!el)return;const k=el.querySelector('.nt-k');if(k&&/^Belt/.test(k.textContent)){S.spBody='belt';S.btTab='map';}},true);
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!n.belt)return [];const b=n.belt,nm=nationLink(x.id,n.name,x.me),since=now-30*DAY,out=[],E=(t,txt)=>{if(t>=since&&t<=now)out.push({t,txt});};
  E(b.v,`${nm} launched the Belt Expedition from Mars: ${BT_VOY_D} days to the asteroids.`);E(btArr(b),`The ${esc(btShip(b))} of ${nm} reached the asteroid belt.`);
  try{const W=btWorld(now),a=W.byId[x.me?myId():x.id];if(a){if(b.sa)E(b.sa,`${nm} founded a belt station on ${esc(btName(b.st,W))}.`);for(const s of a.strikes)E(s.t,`${nm} struck platinum on ${esc(btName(s.x,W))}.`);}}catch(e){}
  return out;});
const BT_HL={launch:['{P} launches the Belt Expedition','Five months to the asteroids, says {P}','{P} sends a great ship to the belt','Next stop, the asteroids: {P} leaves Mars'],
  arrive:['After {D} days, the {S} reaches the belt','The {S} arrives among the asteroids','Land ho, more or less: the {S} reaches the belt'],
  strike:['Platinum fever as the {S} strikes it rich on {X}','The {S} hits platinum on {X}','Rush on: platinum found on {X}','{P} strikes platinum in the belt'],
  rush:['Ships from {N} nations race for the rocks round {X}','The great {X} rush'],
  signal:['Mystery signal from the belt solved: it was {J}','Crew of the {S} decodes a strange signal'],name:['Crew names their ship the {S}','The {S} gets its name, painted by hand']};
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id))return [];const from=+ctx.from||0,to=+ctx.to||0,out=[];let W;try{W=btWorld(to);}catch(e){return [];}
  const pick=(k,key,m)=>{const a=BT_HL[k];let h=a[hash(key)%a.length];for(const [q,v] of Object.entries(m))h=h.split('{'+q+'}').join(v);return cap1(h);},inR=t=>t>=from&&t<=to;
  for(const a of W.nats){const b=a.bt,loc=a.reg===REG.id,S0=btShip(b),m={P:a.name,S:S0,D:BT_VOY_D};
    if(loc&&inR(b.v)){const k='bt:launch:'+a.id+':'+b.v;out.push({t:b.v,sec:'world',h:pick('launch',k,m),b:`${a.name} has launched the Belt Expedition from its Olympus Spaceport on Mars, bound for ${BT_DEST[b.d].n}. The voyage takes ${BT_VOY_D} days; the crew has packed a great deal of tea.`,who:[a.id],w:6,k});}
    if(loc&&inR(btArr(b))){const k='bt:arrive:'+a.id+':'+b.v;out.push({t:btArr(b),sec:'world',h:pick('arrive',k,m),b:`${a.name}’s expedition has reached ${BT_DEST[b.d].n} after five months. It will found a station on a rock of its choosing and start mining.`,who:[a.id],w:6,k});}
    if(loc)for(const e of btEvents(b,a.id)){if(!inR(e.t))continue;const D=btEvDef(e,a.id);
      if(e.k==='signal'&&e.c===1){const k='bt:signal:'+a.id+':'+e.t,J=/It is (.*?)\. Research/.exec(D.ch[1][1]);out.push({t:e.t,sec:'society',h:pick('signal',k,{...m,J:J?J[1]:'nothing at all'}),b:`On day ${Math.floor((e.t-b.v)/DAY)} of the voyage, the crew of the ${S0} picked up a repeating signal from the outer belt and decoded it. ${D.ch[1][1].split('. Research')[0]}.`,who:[a.id],w:3,k});}
      if(e.k==='name'&&b.nm){const k='bt:name:'+a.id+':'+b.v;out.push({t:e.t,sec:'society',h:pick('name',k,m),b:`The crew of ${a.name}’s Belt Expedition voted on the ship’s name. The ${S0} won.`,who:[a.id],w:2,k});}}}
  for(const s of W.strikes){if(!inR(s.t))continue;const a=W.nats[s.a],loc=a.reg===REG.id,k='bt:strike:'+a.id+':'+s.t+':'+s.x,R=REG_BY_ID[a.reg];
    out.push({t:s.t,sec:'business',h:pick('strike',k,{P:a.name,S:s.ship,X:btName(s.x,W)}),b:`The ${s.ship}, of ${a.name}${loc?'':' in '+(R?R.name:'another region')}, has struck platinum-group metals on ${btName(s.x,W)}. For ${BT_RUSH_H} hours the rocks nearby are better odds for anyone who can reach them.`,who:[a.id],w:loc?8:5,k});}
  for(const R of W.rushes){if(!inR(R.end))continue;const ns=new Set();for(const a of W.nats)for(const q of a.ms)if(q.ta>=R.t&&q.ta<R.end&&btDist(q.x,R.x,q.ta)<BT_RUSH_R)ns.add(a.i);if(ns.size<2)continue;const k='bt:rush:'+R.x+':'+R.t;
    out.push({t:R.end,sec:'business',h:pick('rush',k,{N:String(ns.size),X:btName(R.x,W)}),b:`${ns.size} nations sent ships into the rush round ${btName(R.x,W)} before it cooled: ${list([...ns].slice(0,4).map(i=>W.nats[i].name))}.`,who:[...ns].slice(0,6).map(i=>W.nats[i].id),w:6,k});}
  return out;
});
HELP_EXT.push({k:'belt',t:'The asteroid belt',body:n=>{const T=BT_TIER;return `<p>The belt is shared by every nation of every region: ${fmt0(BT_N)} named asteroids between ${BT_A0} and ${BT_A1} AU from the Sun, each on its own orbit (once round in about ${Math.round(btPer(2.3))} days in the inner belt and ${Math.round(btPer(3.1))} in the outer), so the belt slowly turns and the rocks near you change. Each is carbonaceous (water and organics), silicate (iron and stone), metallic (iron and nickel, now and then platinum-group veins) or icy, and has a hidden richness.</p>
  <p><b>Getting there.</b> A finished Olympus Spaceport on Mars can launch the Belt Expedition, once. It costs ${esc(costText(BT_LAUNCH))}, and half of the Mars colony’s exports until the ship arrives. The voyage takes ${BT_VOY_D} days, spiralling out from Mars to the inner (${BT_DEST[0].a} AU), middle (${BT_DEST[1].a}) or outer belt (${BT_DEST[2].a}). Every two to three weeks the crew sends news and a small choice; morale of 3 or more gives +1 on every roll. On arrival, found your station on one of the rocks near the ship: it travels with that rock.</p>
  <p><b>Mining.</b> Send a ship to a rock within reach (${btFx(0).reach} AU at first). It flies at ${BT_SPEED} AU an hour plus an hour and a half of manoeuvring each way, and spends an hour at the rock. A mission costs fuel (8 oil plus 25 an AU) and supplies (6 goods, 6 food). On arrival it rolls a d20 plus research, the rock’s type (carbonaceous and icy +1, metallic −1) and size (tiny −1, large +1, huge +2), and its richness. A natural 1 or 6 or less is rubble; then ore (silicate, metallic) or ice (carbonaceous, icy); 17 or more is a rich vein (×2); a metallic rock with platinum-group veins strikes platinum on 21 or more, or a natural 20.</p>
  <p><b>Hauls.</b> Ore brings iron and goods, ice brings oil (refined into fuel) and water for your Mars colony (an expansion point each), carbonaceous rocks add goods and food, every haul brings samples (2 to 20 research points), and platinum brings at least ${80} goods, ${30} iron, and Culture and Tourism at home. Size (×0.5 to ×1.7), richness (×0.5 to ×1.5) and your ships scale every haul; a platinum strike never falls below its base.</p>
  <p><b>Claims.</b> A rock you work is yours for ${btFx(0).days} days, and lapses unless you work it again; then anyone may. The first ship to arrive wins. You may hold ${btFx(0).cap} claims at first. A robot miner left on a rock keeps the claim three times as long and sends a trickle home every day.</p>
  <p><b>Rushes.</b> A platinum strike starts a rush: for ${BT_RUSH_H} hours, rocks within ${BT_RUSH_R} AU of the strike roll +3 for everyone (+5 with Rush Detection). It glows on the map and makes the Daily Dispatch.</p>
  <p><b>Research.</b> Six branches of six nodes: Prospecting, Extraction, Propulsion, Automation, Refining and Logistics. Nodes cost ${T.map(t=>t.rp).join(', ')} research points by tier, plus resources, and take ${T.map(t=>t.h<48?t.h+' hours':t.h/24+' days').join(', ')}; Second Crew costs ${BT_RS[BT_RI.a1].rp}, and Spectroscopy and Platinum Assay, which only show you more, cost ${BT_RS[BT_RI.p1].rp} and ${BT_RS[BT_RI.p4].rp}. One at a time. Points come from Science at home (a tenth of it a day), 1 a day for every ${BT_POP.per} million people (${BT_POP.max} at most), 1 per university, 3 for the Great Library, 2 for the Space Port, 3 for the lunar Observatory, 2 for the expedition’s own scientists, and samples; Research Computers adds a quarter to all of it. The whole tree takes half a year or more; research during the voyage, and the crew arrives better equipped.</p>`;}});
function btLine(x,now){
  const n=x&&x.n;if(!n||n.npc)return '';const b=n.belt,id=x.me?myId():x.id;
  if(!b){if(x.me&&btPort(n,now))return `<p class="sp-line"><span class="chip">The belt</span> <span>Your Olympus Spaceport can launch the Belt Expedition.</span> <button class="linkish small" data-act="bt-tab" data-v="map">See the belt</button></p>`;return '';}
  if(now<btArr(b)){const d=Math.floor((now-b.v)/DAY);return `<p class="sp-line"><span class="chip">Belt Expedition</span> The ${esc(btShip(b))} is ${b2Days(d)} out, bound for ${esc(BT_DEST[b.d].n)}: ${b2Days(Math.ceil((btArr(b)-now)/DAY))} to go.${x.me?' <button class="linkish small" data-act="bt-tab" data-v="lab">Research meanwhile</button>':''}</p>`;}
  if(!(b.st>=0))return `<p class="sp-line"><span class="chip">The belt</span> The ${esc(btShip(b))} has arrived and is choosing a home rock.${x.me?' <button class="linkish small" data-act="bt-tab" data-v="map">Choose one</button>':''}</p>`;
  let W=null;try{W=btWorld(now);}catch(e){}const a=W&&W.byId[id];const st=a?btNow(W,a,now):{cl:[],out:[],dr:0},sx=btStAt(b,now);
  return `<p class="sp-line"><span class="chip">Belt station</span> on ${esc(btName(sx,W))} · ${st.cl.length===1?'1 claim':st.cl.length+' claims'} · ${st.out.length===1?'1 ship':st.out.length+' ships'} out${st.dr?` · ${st.dr} robot ${st.dr===1?'miner':'miners'}`:''} · ${btCount(b.rd)} of ${BT_RS.length} researched${a&&a.strikes.length?` · ${a.strikes.length===1?'one platinum strike':a.strikes.length+' platinum strikes'}`:''} <button class="linkish small" data-act="bt-goto" data-x="${sx}">Show on the map</button></p>`;
}
NATION_SECTIONS.push(nvTag('land',(x,now)=>{const L=btLine(x,now);return L?`<section class="section sp-sec bt-sec"><h2 class="h2">In the belt</h2>${L}</section>`:'';}));
vsAdd('sp',(x,now)=>{if(!x||x.npc||!x.n||!x.n.belt)return '';const L=btLine(x,now);return L?`<section class="sp-visit bt-visit"><p class="eyebrow">In the belt</p>${L}</section>`:'';});
/* honours */
const btWho=x=>{try{const W=btWorld(x.now);return W.byId[x.me?myId():x.id]||null;}catch(e){return null;}};
achDef('exp','bt-arrive','g','Three Months Out','Reach the asteroid belt.',1,x=>achYes(!x.npc&&x.n.belt&&x.now>=btArr(x.n.belt)),{fm:'bool'});
achDef('exp','bt-first','p','First in the Belt','Found the first station in the belt, before every nation of every region.',1,x=>{if(x.npc||!x.n.belt||!(x.n.belt.st>=0))return 0;const a=btWho(x);if(!a)return 0;const W=btWorld(x.now);return achYes(W.nats.every(o=>o===a||!(o.bt.st>=0)||o.bt.sa>a.bt.sa||(o.bt.sa===a.bt.sa&&o.id>a.id)));},{fm:'bool'});
achDef('exp','bt-plat','p','Platinum Fever','Strike platinum in the asteroid belt.',1,x=>{if(x.npc||!x.n.belt)return 0;const a=btWho(x);return achYes(a&&a.strikes.length);},{fm:'bool'});
achDef('exp','bt-branch','s','Master of One Trade','Finish a whole branch of mining research.',1,x=>achYes(!x.npc&&x.n.belt&&[0,1,2,3,4,5].some(b=>BT_RS.filter(R=>R.b===b).every(R=>btHas(x.n.belt.rd,R.i)))),{fm:'bool'});


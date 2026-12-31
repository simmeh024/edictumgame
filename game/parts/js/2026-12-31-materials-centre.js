/*@eager: the building joins BUILDINGS and BTIER, and the stockpile, the gold and the Research Credits are worked out with it, from the first page drawn*/
/* ───────── the Materials Laboratory (31 December 2026, the owner's word; docs/materials-centre.md) ─────────
   One per nation, in the gold Wealth group, from 100 million people, with a University and an open research laboratory. It
   turns materials into Research Credits: Materials Laboratory, Materials Institute (tier II), National Materials Centre
   (tier III). It is the first building whose own price has gold on it (BUILDINGS gold and ugg: bGold, cxUpGoldList).
   What it does (MTC below):
     price   what one credit costs in each material (rate), times the tier's k; a line at tier II makes its materials
             (MTC.lines) a quarter cheaper, and tier III keeps the line it came from (b.l2)
     limit   credits a day at most: the tier's cap and up for each upgrade; tier III's Perpetual Works adds perp
     fuel    a gold bar for every fuel credits
     order   the player's standing order, n.mtc.o {material: credits a day}, and n.mtc.k {material: the least kept in store}
     run     what it costs a day to run, MTC.wear more for each upgrade (mtcNeed): from the first order on, straight from the
             stockpile, before the order and below its least kept, and with an empty order too; nothing while it is off
     short   while the store cannot pay all of that (n.mtc.w: since when) it works at MTC.half of its speed, until a day of
             it is in store or comes in by itself; after MTC.slow it turns itself off (n.mtc.off, and n.mtc.au 1)
     long    each full week (MTC.wk) without a stop raises the limit by MTC.gain, MTC.gmax times at most (n.mtc.s: since when)
     switch  off at once; on again after MTC.on (n.mtc.off when it was put off, n.mtc.on when it runs again)
     x       tier III's Grand Experiment: once a week, 100 credits at once for 10 bars and the materials, in the order's mix
   The credits are flat: no boost raises them and the laboratory's running costs do not cut them.
   n.mtc = {o, k, a (1: the order is the whole limit, and grows with it), off, on, au, s, w, x (the last Grand Experiment),
   f (credits made and not yet counted, under a hundredth), t (made in all)}. It is in the shared half of the record: the
   server reads x, s, the switch and the building.
   How it runs: mtcRun follows the stockpile from the last save (n.stockAt) to now, piece by piece, between the moments
   anything changes (a material down to its least or up to the storage limit, the gold gone, an upgrade finished, a week
   gone by, the running costs unpaid, the restart), and says what was made and used. stockNow, goldNow and rsBal show it as it goes; the commit hook writes it into the
   record. The server holds the credits to the daily limit and to one Grand Experiment a week (functions/research-rules.js),
   as it does not count materials. Tests: test/materials-centre.test.mjs. */
const MTC_K='matlab',MTC={
  rate:{timber:400,food:300,iron:200,goods:150,oil:100},
  tier:{1:{k:1,cap:3,up:0.6},2:{k:0.8,cap:8,up:1.2},3:{k:0.6,cap:18,up:2.4}},
  lines:{bulk:['timber','food'],fine:['iron','oil','goods']},cheap:0.75,perp:10,fuel:20,on:3*DAY,
  xrc:100,xgold:10,xms:7*DAY,
  run:{1:{goods:60,oil:40},2:{goods:150,oil:100,food:150},3:{goods:400,oil:300,food:300}},wear:0.1,half:0.5,slow:2*DAY,warn:3*DAY,wk:7*DAY,gain:0.02,gmax:5};
/* what one credit costs at tier l, on tier II line l2; the credits a day at most at tier l with u upgrades on line ln, after w
   weeks without a stop; and what it costs a day to run */
function mtcPrice(l,l2){const T=MTC.tier[l]||MTC.tier[1],L=l>=2&&MTC.lines[l2]||[],o={};for(const r of RES)o[r]=Math.round(MTC.rate[r]*T.k*(L.includes(r)?MTC.cheap:1)*100)/100;return o;}
function mtcCap(l,u,ln,w){const T=MTC.tier[l]||MTC.tier[1],c=T.cap+T.up*clamp(u|0,0,CX_UG_MAX)+(l>=3&&ln==='perpetual'?MTC.perp:0);return Math.floor(c*(1+MTC.gain*clamp(w|0,0,MTC.gmax))*100+1e-6)/100;}
function mtcNeed(l,u){const R=MTC.run[l]||MTC.run[1],o={};for(const r in R)o[r]=Math.round(R[r]*(1+MTC.wear*clamp(u|0,0,CX_UG_MAX)));return o;}
const mtcCost=q=>list(['goods','oil','food'].filter(r=>q[r]>0).map(r=>`${fmt0(q[r])} ${r}`));
const mtcNum=v=>String(Math.round(v*100)/100),mtcRc=v=>`${mtcNum(v)} Research ${mtcNum(v)==='1'?'Credit':'Credits'}`;
{
  const mtcRunText=l=>`${mtcCost(mtcNeed(l,0))} a day, ${Math.round(MTC.wear*100)}% more with each upgrade`;
  const cost=(l,l2)=>{const p=mtcPrice(l,l2);return ['timber','food','iron','goods','oil'].map(r=>`${mtcNum(p[r])} ${r}`).join(', ');};
  Object.assign(BUILDINGS,{
    /* the owner's prices: 1,000 timber, 600 iron, 400 oil and 600 goods, after the 20% that bMaterialCost adds to timber and oil */
    matlab:{n:'Materials Laboratory',c:'wealth',one:1,ugx:1,icon:'matlab',needB:['university'],gold:10,ugg:[2,4,6,8,10],
      d:`Turns materials into Research Credits, up to ${mtcCap(1,0)} a day and ${mtcCap(1,5)} with all five upgrades. You set how many credits it makes from which material. One credit takes ${cost(1).replace(/, ([^,]*)$/,' or $1')}, and every ${MTC.fuel} credits a gold bar. Boosts to research do not change them. Running it takes ${mtcRunText(1)}, as long as it is on. Turned off, it takes 3 days to start again. Its price and its upgrades take gold from the start. One per nation. Retooled to the Materials Institute, then the National Materials Centre.`,
      q:'Nobody in the building can say what a ton of timber knows, only that it knows rather less afterwards.',cost:{timber:833,iron:600,oil:333,goods:600},h:24}
  });
  BTIER.matlab={
    2:{n:'Materials Institute',cost:{food:2500,iron:1500,oil:1000,goods:1500},fix:1,gold:20,h:36,ug:1.5,uh:1.5,ugg:[5,8,12,16,20],lines:{
      bulk:{n:'Bulk Works',full:'Materials Institute: Bulk Works',s:`${mtcCap(2,0)} Research Credits a day, ${mtcCap(2,5)} at gold II, every material 20% cheaper than at tier I, and timber and food a quarter cheaper still`,
        d:`Turns materials into up to ${mtcCap(2,0)} Research Credits a day, ${mtcCap(2,5)} with all five upgrades. One credit takes ${cost(2,'bulk').replace(/, ([^,]*)$/,' or $1')}, and every ${MTC.fuel} credits a gold bar. Running it takes ${mtcRunText(2)}. Turned off, it takes 3 days to start again.`},
      fine:{n:'Fine Works',full:'Materials Institute: Fine Works',s:`${mtcCap(2,0)} Research Credits a day, ${mtcCap(2,5)} at gold II, every material 20% cheaper than at tier I, and iron, oil and goods a quarter cheaper still`,
        d:`Turns materials into up to ${mtcCap(2,0)} Research Credits a day, ${mtcCap(2,5)} with all five upgrades. One credit takes ${cost(2,'fine').replace(/, ([^,]*)$/,' or $1')}, and every ${MTC.fuel} credits a gold bar. Running it takes ${mtcRunText(2)}. Turned off, it takes 3 days to start again.`}}},
    3:{n:'National Materials Centre',cost:{food:4000,iron:2500,oil:2000,goods:3000},fix:1,gold:40,h:48,ug:2,uh:2,ugg:[10,16,24,36,50],lines:{
      perpetual:{n:'Perpetual Works',full:'National Materials Centre: Perpetual Works',s:`${mtcCap(3,0,'perpetual')} Research Credits a day, ${mtcCap(3,5,'perpetual')} at gold III, every material 40% cheaper than at tier I`,
        d:`Works day and night: up to ${mtcCap(3,0,'perpetual')} Research Credits a day, ${mtcCap(3,5,'perpetual')} with all five upgrades. Materials cost 40% less than at tier I, and those of its tier II line a quarter less still. Every ${MTC.fuel} credits take a gold bar. Running it takes ${mtcRunText(3)}. Turned off, it takes 3 days to start again.`},
      grand:{n:'Grand Experiment',full:'National Materials Centre: Grand Experiment',s:`${mtcCap(3,0)} Research Credits a day, ${mtcCap(3,5)} at gold III, every material 40% cheaper than at tier I, and once a week ${MTC.xrc} credits at once for ${MTC.xgold} gold bars and their materials`,
        d:`Turns materials into up to ${mtcCap(3,0)} Research Credits a day, ${mtcCap(3,5)} with all five upgrades. Materials cost 40% less than at tier I, and those of its tier II line a quarter less still. Every ${MTC.fuel} credits take a gold bar. Once a week a Grand Experiment makes ${MTC.xrc} credits at once, for ${MTC.xgold} gold bars and their materials. Running it takes ${mtcRunText(3)}. Turned off, it takes 3 days to start again.`}}}};
  const m=MILESTONES.find(m=>m.p===100);if(m)m.b=(m.b||[]).concat(MTC_K);
}
/* no plans for it without a laboratory at work: there would be nobody to give the credits to */
bldProblemX=(f=>function(n,ct,key){
  const r=f.apply(this,arguments);if(r||key!==MTC_K||ct.done.includes(key)||ct.prog.some(b=>b.k===key))return r;
  return rsActive(n)?r:{k:'need',b:[],t:'Needs your National Research Laboratory first, open and at work.'};
})(bldProblemX);

/* ── the building, and the player's order ── */
/* its tier, line, tier II line and upgrades at a moment */
function mtcSpec(b,at){
  const t=cxTier(b,at),l=clamp(t.t,1,3),ln=l>=2?bTierLineKey(MTC_K,l,t.ln):'';
  return {l,ln,l2:l>=3?(b.tr>=3?b.l2:b.ln)||'':ln,u:clamp(cxUps(b,at)|0,0,CX_UG_MAX)};
}
/* the nation's own: {c the city, b the building, no: '' | 'build' (going up) | 'lost' (its city in other hands)}, the best if a
   captured city brought another; or null */
function mtcOf(n,now){
  if(!n||n.npc||!Array.isArray(n.cities))return null;let best=null,G=null;
  for(const c of n.cities)for(const b of (c&&c.b)||[]){
    if(!b||b.k!==MTC_K)continue;G=G||gdTerr(n);
    const no=!(b.d<=now)?'build':G.T&&(G.mi===undefined||G.T.owner[c.c]!==G.mi)?'lost':'',s=mtcSpec(b,now),v=(no?0:1000)+s.l*10+s.u;
    if(!best||v>best.v)best={c,b,no,v};
  }
  return best;
}
/* on, off, or wait (starting again) */
function mtcSwitch(m,now){return !m||!m.off?'on':m.on?(m.on<=now?'on':'wait'):'off';}
const mtcSum=o=>Object.values(o||{}).reduce((s,v)=>s+(+v||0),0);
/* the full weeks it has run without a stop at a moment, MTC.gmax at most; and its daily limit then */
function mtcWeeks(b,m,at){const s=m&&(m.off?m.on:m.s);return s>0&&at>s?clamp(Math.floor((at-Math.max(s,b.d))/regMs(MTC.wk)+1e-9),0,MTC.gmax):0;}
function mtcLim(b,m,at){const s=mtcSpec(b,at);return mtcCap(s.l,s.u,s.ln,mtcWeeks(b,m,at));}
/* the order as it is carried out: at most cap credits a day, every material cut alike; one for the whole limit (a) grows with it */
function mtcOrder(m,cap){const o=(m&&m.o)||{},s=mtcSum(o),k=s>cap||(s>0&&m.a)?cap/s:1,out={};for(const r of RES)if(o[r]>0)out[r]=o[r]*k;return out;}

/* ── the run ── */
const mtcGold0=goldNow;
let mtcMemo={n:null,a:0,z:0,v:null};
/* what it made and used from t0 to t1: {c credits, g gold bars, use {material: less in store than without it}, rc {material:
   credits a day now}, day {material: used a day now}, pay {material: of that, the running costs}, rate credits a day now, gd gold
   a day now, w (since when it cannot pay its running costs, 0: it can) and lk (what it is short of), off (when it turned itself
   off), why (why nothing is made now)} */
function mtcRun(n,t0,t1){
  t1=Math.max(t0,wrFzAt(n,t1)); /* a fallen nation stands still from its fall on */
  if(mtcMemo.n===n&&mtcMemo.a===t0&&mtcMemo.z===t1&&mtcMemo.m===n.mtc)return mtcMemo.v;
  const v=mtcWork(n,t0,t1);mtcMemo={n,a:t0,z:t1,m:n.mtc,v};return v;
}
function mtcWork(n,t0,t1){
  const out={c:0,g:0,use:{},rc:{},day:{},pay:{},rate:0,gd:0,w:0,lk:[],off:0,why:''},m=n&&n.mtc,W=mtcOf(n,t1);
  if(!W||W.no){out.why=W?W.no:'none';return out;}
  let lab=false;try{lab=rsActive(n);}catch(e){}if(!lab){out.why='lab';return out;}
  const sw=mtcSwitch(m,t1),sum=mtcSum(m&&m.o);if(sw!=='on'){out.why=sw;return out;}
  if(!(sum>0||m&&m.s)){out.why='order';return out;}
  t0=Math.min(t0||t1,t1);const from=Math.min(t1,Math.max(t0,W.b.d,rsOf(n).i||0,m.off&&m.on||0)),st=n.stock||START_STOCK,rt=stockRates(n),cap=stockCap(n,t1),eps=1e-6,lim=regMs(MTC.slow);
  const grow=(s,i,d)=>s<cap?Math.min(cap,s+i*d):s,X=RES.map(r=>{const i=Math.max(0,num0(rt[r])),s=grow(num0(st[r]),i,(from-t0)/DAY);return {r,i,s,b:s,k:Math.max(0,num0(m.k&&m.k[r])),w:0,p:1,o:0,c:0,n:0,q:0};});
  /* the gold less what the uncounted part of a credit (f) still has to burn */
  const g0=mtcGold0(n,from);let G=Math.max(0,g0-num0(m.f)/MTC.fuel),w=m.off?0:num0(m.w),end=0;const y=t1>from?Math.max(0,(mtcGold0(n,t1)-g0)/((t1-from)/DAY)):goldRate(n,t1);
  const inc=x=>x.s>cap+eps?0:x.i,poor=x=>x.n>0&&x.i<x.n-eps&&x.s<x.n-eps;
  /* the running costs come first: all of them while there is any in store, else what comes in. Out of one that does not come
     in fast enough, it is short; it is over that once a day's worth is there, so a handful of goods does not start the days over */
  const health=t=>{
    if(!w){if(X.some(x=>x.n>0&&x.s<=eps&&x.i<x.n-eps))w=t;}else if(!X.some(poor))w=0;
    out.lk=w?X.filter(poor).map(x=>x.r):[];for(const x of X)x.q=x.s>eps?x.n:Math.min(x.n,inc(x));};
  /* what each material gives the order a day, with the works running at share f of it: none under its least, only what comes
     in at it; and the gold that takes */
  const flow=f=>{let g=0;for(const x of X){const v=x.w*f*(w?MTC.half:1);x.c=x.s<x.k-eps?0:x.s<=x.k+eps?Math.min(v,Math.max(0,inc(x)-x.q)):v;g+=x.c/x.p/MTC.fuel;}return g;};
  const steer=()=>{let g=flow(1);if(G>1e-9||g<=y+1e-12)return g;let a=0,z=1;for(let j=0;j<40;j++){const h=(a+z)/2;if(flow(h)>y)z=h;else a=h;}return flow(a);};
  const setTo=at=>{const s=mtcSpec(W.b,at),p=mtcPrice(s.l,s.l2),o=mtcOrder(m,mtcLim(W.b,m,at)),q=mtcNeed(s.l,s.u);for(const x of X){x.p=p[x.r];x.o=o[x.r]||0;x.w=x.o*x.p;x.n=q[x.r]||0;}};
  const e=cxBldExtras(W.b,true),cuts=[from,t1],mark=v=>{if(v>from&&v<t1)cuts.push(v);};for(const q of [e.uu,e.tu,...(e.uq||[])])if(q)mark(q.d);
  const s0=Math.max(W.b.d,num0(m.off?m.on:m.s));for(let j=1;j<=MTC.gmax;j++)mark(s0+regMs(MTC.wk)*j);cuts.sort((a,b)=>a-b);
  run:for(let j=0;j+1<cuts.length;j++){
    let t=cuts[j];const z=cuts[j+1];if(!(z>t))continue;setTo((t+z)/2);
    for(let guard=0;t<z&&guard<300;guard++){
      health(t);if(w&&t>=w+lim-1){end=t;break run;}
      const g=steer();let d=(z-t)/DAY;const soon=v=>{if(v>1e-9&&v<d)d=v;};if(w)soon((w+lim-t)/DAY);
      for(const x of X){const a=x.c+x.q;x.net=x.s>cap+eps?-a:x.s>=cap-eps?Math.min(0,x.i-a):x.i-a;
        if(x.net<0){if(x.s>x.k+eps)soon((x.s-x.k)/-x.net);else if(x.s>eps)soon(x.s/-x.net);if(x.s>cap+eps)soon((x.s-cap)/-x.net);}
        else if(x.net>0){if(x.s<x.k-eps)soon((x.k-x.s)/x.net);if(x.s<cap-eps)soon((cap-x.s)/x.net);}}
      if(g>y&&G>1e-9)soon(G/(g-y));
      for(const x of X){x.s=Math.max(0,x.s+x.net*d);x.b=grow(x.b,x.i,d);if(x.s<eps)x.s=0;if(Math.abs(x.s-x.k)<eps)x.s=x.k;if(Math.abs(x.s-cap)<eps)x.s=cap;out.c+=x.c/x.p*d;}
      G=Math.max(0,G+(y-g)*d);if(G<1e-9)G=0;out.g+=g*d;t=(z-t)/DAY-d<1e-9?z:t+d*DAY;
    }
  }
  if(end||w&&t1>=w+lim){
    /* it has turned itself off: from then on everything stays in store */
    out.off=end||t1;out.why='off';const d=(t1-out.off)/DAY;for(const x of X)out.use[x.r]=Math.max(0,grow(x.b,x.i,d)-grow(x.s,x.i,d));return out;
  }
  setTo(t1);health(t1);out.w=w;out.gd=steer();for(const x of X){out.use[x.r]=Math.max(0,x.b-x.s);out.day[x.r]=x.c+x.q;out.pay[x.r]=x.q;out.rc[x.r]=x.c/x.p;out.rate+=x.c/x.p;}
  if(w)out.why='short';else if(!(sum>0))out.why='order';else if(out.rate<0.005)out.why=G<=1e-9&&y<=0?'gold':'store';else if(G<=1e-9&&flow(1)>y+1e-9)out.why='slow';
  return out;
}
/* is there anything to work out for this record */
const mtcOn=n=>!!(n&&!n.npc&&n.mtc&&(n.mtc.s||n.mtc.o&&mtcSum(n.mtc.o)>0)&&mtcSwitch(n.mtc,Date.now()+DAY*400)==='on');
/* the run from the last save to now */
function mtcSince(n,now){const t=now||Date.now();return mtcRun(n,Math.min(num0(n.stockAt)||t,t),t);}
/* on, off or wait at this moment, counting that it may have turned itself off since the last save */
function mtcNow(n,now){const w=mtcSwitch(n&&n.mtc,now);return w==='on'&&mtcOn(n)&&mtcSince(n,now).off?'off':w;}
/* what is to come if nothing changes: {low: when it can no longer pay its running costs, off: when it turns itself off then}, 0
   for not within a month. Worked out from the record as it was saved, so the times stay the same until the next save */
let mtcFwd={n:null,h:0,v:null};
function mtcAhead(n,now){
  if(!mtcOn(n))return {low:0,off:0};const h=Math.floor(now/DAY)+31;if(mtcFwd.n===n&&mtcFwd.m===n.mtc&&mtcFwd.h===h)return mtcFwd.v;
  const v={low:0,off:0};try{const a=Math.min(num0(n.stockAt)||now,now),R=mtcWork(n,a,Math.max(a,wrFzAt(n,h*DAY))),lim=regMs(MTC.slow);if(R.off){v.off=R.off;v.low=R.off-lim;}else if(R.w){v.low=R.w;v.off=R.w+lim;}}catch(e){console.warn('materials',e);}
  mtcFwd={n,m:n.mtc,h,v};return v;
}
/* the materials and the gold as they go */
stockNow=(f=>function(n,now){
  const o=f.apply(this,arguments);if(!mtcOn(n))return o;
  try{const R=mtcSince(n,now);for(const r of RES)if(R.use[r]>0)o[r]=Math.max(0,o[r]-R.use[r]);}catch(e){console.warn('materials',e);}
  return o;
})(stockNow);
goldNow=(f=>function(n,now){const v=f.apply(this,arguments);if(!mtcOn(n))return v;try{return Math.max(0,v-mtcSince(n,now).g);}catch(e){return v;}})(goldNow);
RARE_FN.gold.now=goldNow;
/* what a material gains a day once the building has had its share (it can be less than nothing), for the stockpile's figures */
function stockFlow(n,now){const o=stockRates(n);if(!mtcOn(n))return o;try{const d=mtcSince(n,now).day,q={...o};for(const r of RES)if(d[r]>0)q[r]-=d[r];return q;}catch(e){return o;}}
/* what its running costs take of a material a day now */
function mtcPays(n,r){try{return mtcOn(n)?num0(mtcSince(n).pay[r]):0;}catch(e){return 0;}}
/* the credits it makes a day now */
function mtcDay(n,now){if(!mtcOn(n))return 0;try{return Math.round(mtcSince(n,now).rate*100)/100;}catch(e){return 0;}}

/* ── the credits ── */
/* made since the last save and not yet in the record, to the hundredth. _mtc: those rsAccrue has put in it already,
   before the save that writes them */
function mtcDue(n,now){if(!mtcOn(n)||!rsOf(n))return 0;try{return Math.max(0,Math.floor((mtcSince(n,now).c+num0(n.mtc.f)-num0(n._mtc))*100+1e-6)/100);}catch(e){return 0;}}
rsBal=(f=>function(n,now){const v=f.apply(this,arguments);const p=mtcOn(n)&&rsOf(n);return p&&p.i?v+mtcDue(n,now):v;})(rsBal);
rsAccrue=(f=>function(n,now){
  const v=f.apply(this,arguments),k=mtcDue(n,now);if(!(k>0))return v;
  n.nrp.re=Math.round((n.nrp.re+k)*100)/100;n._mtc=num0(n._mtc)+k;return v+k;
})(rsAccrue);
/* every save: what it made since the last one is counted, from the record as it was (its order, its tier, its stockpile)
   to the time the stockpile is saved at. Before every other hook: the gold it burned goes with this save (rareAdd), and
   research is accounted for after it. The switch's restart, once its time has come, is written away */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc)return [];const had=num0(n._mtc);delete n._mtc;const m=n.mtc,q=old&&old.mtc,notes=[];
  const again=m&&m.off&&m.on&&m.on<=now;if(again){m.s=m.on;delete m.off;delete m.on;delete m.au;}
  let R=null;
  if(q&&m&&mtcOn(old)&&rsOf(n)&&n.stockAt>old.stockAt){
    R=mtcRun(old,old.stockAt,n.stockAt);const all=R.c+num0(q.f),k=Math.floor(all*100+1e-6)/100;
    if(all>0){m.f=Math.round(Math.max(0,all-k)*1e6)/1e6;if(!m.f)delete m.f;
      if(k>0){n.nrp.re=Math.round((n.nrp.re+k-had)*100)/100;m.t=Math.round((num0(q.t)+k)*100)/100;rareAdd(n,'gold',-k/MTC.fuel);}}
    if(R.w)m.w=Math.round(R.w);else delete m.w;
    if(R.off){if(!m.off){m.off=Math.round(R.off);notes.push(`The ${mtcName(n,now)} has turned itself off: it could not pay its running costs.`);}if(m.off<=R.off+1)m.au=1;}
  }
  if(m&&m.off)delete m.w;if(again&&!(R&&R.off))notes.push(`The ${mtcName(n,now)} is running again.`);
  return notes;
});
/* the record's field, as it is loaded */
function mtcClean(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return null;const t=v=>typeof v==='number'&&isFinite(v)&&v>0&&v<9e15?v:0,o={},g=(v,max,k)=>{const q={};if(v&&typeof v==='object')for(const r of RES){const x=Number(v[r]);if(isFinite(x)&&x>0)q[r]=Math.min(max,Math.round(x*k)/k);}return q;};
  const a=g(d.o,100,100),b=g(d.k,1e7,1);if(Object.keys(a).length)o.o=a;if(Object.keys(b).length)o.k=b;
  if(o.o&&d.a)o.a=1;if(t(d.s))o.s=d.s;if(t(d.off)){o.off=d.off;if(t(d.on))o.on=d.on;if(d.au)o.au=1;}else if(t(d.w))o.w=d.w;if(t(d.x))o.x=d.x;if(t(d.f)&&d.f<1)o.f=d.f;if(t(d.t))o.t=Math.round(d.t*100)/100;
  return Object.keys(o).length?o:null;
}
NORM_HOOKS.push((n,d)=>{const m=mtcClean(d&&d.mtc);if(m)n.mtc=m;});

/* ── what the player does ── */
/* a length of time: whole days once it is two or more ("3 days", "2 days 5 h"), else as everywhere */
function mtcFor(ms){if(ms<2*DAY)return fmtDur(ms);const h=Math.ceil(ms/36e5-1/60),d=Math.floor(h/24),r=h%24;return `${d} days${r?` ${r} h`:''}`;}
/* the name it goes by now: its tier's */
function mtcName(n,now){const W=mtcOf(n,now||Date.now()),l=W?mtcSpec(W.b,now||Date.now()).l:1;return l>=2?bTier(MTC_K,l).n:BUILDINGS[MTC_K].n;}
/* MTU: the order being written ({o, k} of words, null: the one on record), and whether "turn it off" is being asked */
const MTU={o:null,k:null,ask:false,err:''};
function mtcMine(){const n=S.nation;return n&&!OBS&&!PV&&mtcOf(n,Date.now())&&n;}
function mtcPut(change){const n0=mtcMine();if(!n0)return null;const n=clone(n0);n.mtc=n.mtc||{};change(n.mtc,n);commit(n);return n;}
function mtcDraft(n){const m=n.mtc||{},w=(d,k)=>Object.fromEntries(RES.map(r=>[r,d?d[r]:m[k]&&m[k][r]>0?String(m[k][r]):'']));const D={o:w(MTU.o,'o'),k:w(MTU.k,'k')};
  if(m.a&&!MTU.o){const W=mtcOf(n,Date.now()),q=W?mtcOrder(m,mtcLim(W.b,m,Date.now())):{};for(const r of RES)if(q[r]>0)D.o[r]=mtcNum(q[r]);}return D;}
const mtcVal=(v,max)=>{const x=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(x)&&x>0?Math.min(max,x):0;};
function mtcSave(){
  const n0=mtcMine();if(!n0)return;const now=Date.now(),W=mtcOf(n0,now),cap=mtcLim(W.b,n0.mtc,now),D=mtcDraft(n0),o={},k={};
  for(const r of RES){const a=Math.round(mtcVal(D.o[r],100)*100)/100,b=Math.round(mtcVal(D.k[r],1e7));if(a)o[r]=a;if(b)k[r]=b;}
  if(mtcSum(o)>cap+1e-6){MTU.err=`That is ${mtcRc(mtcSum(o))} a day. The ${mtcName(n0,now)} makes ${mtcNum(cap)} at most.`;render();return;}
  /* the first order starts the running costs and the long run; one for the whole limit grows with it */
  mtcPut(m=>{if(Object.keys(o).length){m.o=o;if(!m.s)m.s=now;}else delete m.o;if(mtcSum(o)>=cap-0.05)m.a=1;else delete m.a;if(Object.keys(k).length)m.k=k;else delete m.k;});
  MTU.o=MTU.k=null;MTU.err='';render();
  toast(mtcSum(o)>0?`The order is set: ${mtcRc(mtcSum(o))} a day.`:'The order is cleared: nothing is made until you set another. The running costs go on until you turn it off.');
}
/* the order's mix, raised or cut to the whole limit; with no order, an equal share from every material */
function mtcFill(){
  const n0=mtcMine();if(!n0)return;const now=Date.now(),W=mtcOf(n0,now),cap=mtcLim(W.b,n0.mtc,now),D=mtcDraft(n0),v=RES.map(r=>mtcVal(D.o[r],100)),sum=v.reduce((a,b)=>a+b,0);
  const w=v.map(x=>Math.floor((sum>0?x/sum:1/RES.length)*cap*100+1e-6));let left=Math.round(cap*100)-w.reduce((a,b)=>a+b,0);
  for(let i=0;left>0&&i<50;i++){const j=i%RES.length;if(sum>0&&!v[j])continue;w[j]++;left--;}
  MTU.o=Object.fromEntries(RES.map((r,j)=>[r,w[j]?String(w[j]/100):'']));MTU.k=D.k;MTU.err='';render();
}
function mtcTurn(v){
  const n0=mtcMine();if(!n0)return;const now=Date.now(),sw=mtcNow(n0,now),nm=mtcName(n0,now);MTU.ask=false;
  if(v==='off'&&sw==='on'){mtcPut(m=>{m.off=now;delete m.on;delete m.au;});toast(`The ${nm} is off. Starting it again takes ${mtcFor(regMs(MTC.on))}.`);}
  else if(v==='on'&&sw==='off'){const at=mtcSince(n0,now).off;mtcPut(m=>{if(at)m.off=Math.round(at);m.on=now+regMs(MTC.on);});toast(`The ${nm} is starting up again: it runs in ${mtcFor(regMs(MTC.on))}.`);}
  else if(v==='stop'&&sw==='wait'){mtcPut(m=>{delete m.on;});toast(`The ${nm} stays off.`);}
  render();
}
/* what it is short of, in words; and a moment: "3 Jan 2027 at 14:00" */
const mtcLack=R=>list((R.lk||[]).map(r=>resName(r)))||'materials',mtcAt=t=>`${fmtDate(t)} at ${fmtTime(t)}`;
/* the Grand Experiment: why not now ('' when it can go ahead), and what it takes */
function mtcGrandCost(n,now){
  const W=mtcOf(n,now),s=W&&!W.no?mtcSpec(W.b,now):null;if(!s||s.l<3||s.ln!=='grand')return null;
  const o=(n.mtc&&n.mtc.o)||{},sum=mtcSum(o),p=mtcPrice(s.l,s.l2),c={};if(sum>0)for(const r of RES)if(o[r]>0)c[r]=Math.ceil(MTC.xrc*o[r]/sum*p[r]-1e-6);
  return {c,next:n.mtc&&n.mtc.x?n.mtc.x+regMs(MTC.xms):0};
}
function mtcGrandWhy(n,now){
  const Q=mtcGrandCost(n,now);if(!Q)return 'Only a National Materials Centre with the Grand Experiment line can do this.';
  if(!rsActive(n))return rsIdleWhy(n)||'The laboratory is not at work.';if(mtcNow(n,now)!=='on')return `The ${mtcName(n,now)} is off.`;
  {const R=mtcSince(n,now);if(R.w)return `It cannot pay its running costs. It needs ${mtcLack(R)} first.`;}
  if(Q.next>now)return `The next one can begin in ${mtcFor(Q.next-now)}.`;if(!Object.keys(Q.c).length)return 'Set an order first: the experiment uses the same mix of materials.';
  const st=stockNow(n,now),keep=(n.mtc&&n.mtc.k)||{},av={};for(const r of RES)av[r]=Math.max(0,st[r]-num0(keep[r]));
  const miss=lacking(Q.c,av),g=tierGoldShort(n,MTC.xgold,now);if(g)miss.push(g+' gold');
  return miss.length?`You need ${list(miss)} more${RES.some(r=>Q.c[r]&&keep[r]>0)?', above the least you keep':''}.`:'';
}
function mtcGrand(){
  const n0=mtcMine();if(!n0)return;const now=Date.now(),why=mtcGrandWhy(n0,now);if(why){toast(why);render();return;}
  const Q=mtcGrandCost(n0,now),n=clone(n0),st=stockNow(n0,now);rsAccrue(n,now);
  cxPay(n,st,Q.c,now);rareAdd(n,'gold',-MTC.xgold);n.mtc.x=now;n.nrp.re=Math.round((n.nrp.re+MTC.xrc)*100)/100;rsLog(n,'mx',0,MTC.xrc,rsNow());
  commit(n);toast(`The Grand Experiment is a success: ${MTC.xrc} Research Credits.`);render();
}
rsRecWords=(f=>function(n,e){return e&&e[1]==='mx'?['Grand Experiment',`The National Materials Centre made ${e[3]} Research Credits at once.`]:f.apply(this,arguments);})(rsRecWords);
RS_REC_K.b.push('mx');

/* ── how it looks ── */
const MTC_WHY={build:'It is still being built.',lost:'Its city is in other hands. It works again once the city is yours.',lab:'It waits for your laboratory, which is not at work.',
  order:'No order yet, so it makes nothing. Fill in how many credits a day you want from each material.',none:'The order is empty: it makes nothing, and its running costs go on. Give it an order, or turn it off.',off:'It is off: it makes nothing and uses nothing.',gold:'It is out of gold, and waits for your next bar.',
  store:'It has nothing to work with: every material in the order is down to the least you keep.',slow:'It is short of gold, so it works as fast as your gold comes in.'};
/* the state it is in, when there is something to say */
function mtcState(n,now,R,sw){
  const m=n.mtc||{},off=R.off||(m.off&&m.au?m.off:0);
  if(sw==='wait')return `It is starting up again: it runs in ${mtcFor(m.on-now)}.`;
  if(sw==='off')return off?`It turned itself off on ${mtcAt(off)}, as it could not pay its running costs. It makes nothing and uses nothing.`:MTC_WHY.off;
  if(R.w)return `It cannot pay all of its running costs: it is short of ${mtcLack(R)}. It works at half speed and turns itself off on ${mtcAt(R.w+regMs(MTC.slow))}, unless there is a day of them in store by then.`;
  return R.why==='order'&&m.s?MTC_WHY.none:R.why?MTC_WHY[R.why]||'':'';
}
/* its running costs, and the long run */
function mtcRunHTML(n,now,W,s,R,sw){
  const m=n.mtc||{},A=mtcAhead(n,now),wk=mtcWeeks(W.b,m,now),pc=v=>Math.round(v*MTC.gain*100)+'%',st=Math.max(num0(m.off?m.on:m.s),W.b.d),next=st+regMs(MTC.wk)*(wk+1)-now;
  const pay=sw==='off'?'Nothing to pay while it is off.':!m.s&&!(mtcSum(m.o)>0)?'They start with your first order, and go on when the order is empty. Only turning it off stops them.'
    :R.w?'':A.low?`Your stockpile covers them until ${mtcAt(A.low)}${A.low-now<=regMs(MTC.warn)?`: put ${list(Object.keys(mtcNeed(s.l,s.u)).map(r=>resName(r)))} in store before then, or it goes to half speed`:''}.`:'Your income and your stockpile cover them for the coming month.';
  const run=sw!=='on'||!(m.s>0)?`Each full week it runs without a stop raises its daily limit by ${pc(1)}, up to ${pc(MTC.gmax)}.`:wk>=MTC.gmax?`It has run for ${MTC.gmax} weeks or more without a stop, which raises its daily limit by ${pc(wk)}, the most there is.`
    :wk?`It has run for ${wk} full ${wk===1?'week':'weeks'} without a stop, which raises its daily limit by ${pc(wk)}. Another ${pc(1)} comes in ${mtcFor(next)}.`:`Each full week it runs without a stop raises its daily limit by ${pc(1)}, up to ${pc(MTC.gmax)}. The first comes in ${mtcFor(next)}.`;
  return `<div class="mtc-x mtc-run"><h3 class="lbl-h">Running costs</h3><p><b>${esc(mtcCost(mtcNeed(s.l,s.u)))}</b> a day, and ${Math.round(MTC.wear*100)}% more with each upgrade. They leave your stockpile before the order takes its share, also below what you always keep.</p>${pay?`<p class="${A.low&&!R.w&&A.low-now<=regMs(MTC.warn)?'mtc-st mtc-slow':'hint'}">${esc(pay)}</p>`:''}<p class="hint">${esc(run)}</p></div>`;
}
/* the section on the Research page, under what is available now */
function mtcHTML(n,now){
  const W=mtcOf(n,now);if(!W)return '';const s=mtcSpec(W.b,now),nm=mtcName(n,now),city=cityLabel(n,W.c);
  if(W.no)return `<section class="section rs-box" id="rs-mtc"><h2 class="h2">${esc(nm)}</h2><p class="hint">In ${esc(city)}. ${esc(MTC_WHY[W.no])}${W.no==='build'?` Ready in ${mtcFor(W.b.d-now)}.`:''}</p></section>`;
  const m=n.mtc||{},R=mtcSince(n,now),wk=mtcWeeks(W.b,m,now),cap=mtcLim(W.b,m,now),p=mtcPrice(s.l,s.l2),D=mtcDraft(n),st=stockNow(n,now),sw=mtcNow(n,now),own=!OBS&&!PV,sum=RES.reduce((a,r)=>a+mtcVal(D.o[r],100),0);
  const state=mtcState(n,now,R,sw);
  const row=r=>{const v=mtcVal(D.o[r],100);return `<li class="mtc-row"><span class="mtc-r">${resIco(r,'s')}<span><b>${esc(RES_INFO[r][0])}</b><span class="hint">${mtcNum(p[r])} for a credit</span></span></span>
      <label class="mtc-f"><span class="hint">Credits a day</span><input class="input" type="number" inputmode="decimal" min="0" max="${cap}" step="0.1" placeholder="0" value="${esc(D.o[r])}" data-mtc="o" data-r="${r}"${own?'':' disabled'}></label>
      <label class="mtc-f"><span class="hint">Always keep</span><input class="input" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${esc(D.k[r])}" data-mtc="k" data-r="${r}"${own?'':' disabled'}></label>
      <span class="mtc-u"><span class="hint">Uses a day</span><b class="num" data-mtc-u="${r}">${fmt0(v*p[r])}</b><span class="hint">of ${fmtStock(st[r])} in store</span></span></li>`;};
  const Q=mtcGrandCost(n,now),why=Q?mtcGrandWhy(n,now):'';
  const swh=!own||!m.s&&!(mtcSum(m.o)>0)&&sw==='on'?'':sw==='on'?MTU.ask?`<p><b>Turn it off?</b> It stops at once. Starting it again takes ${mtcFor(regMs(MTC.on))}${wk?`, and its long run starts over: the daily limit loses its ${Math.round(wk*MTC.gain*100)}%`:''}.</p><div class="row"><button type="button" class="btn danger sm" data-act="mtc-sw" data-v="off">Turn it off</button><button type="button" class="btn ghost sm" data-act="mtc-sw" data-v="keep">Keep it running</button></div>`
      :`<button type="button" class="btn ghost sm" data-act="mtc-sw" data-v="ask">Turn it off…</button>`
    :sw==='off'?`<div class="row"><button type="button" class="btn sm" data-act="mtc-sw" data-v="on">Turn it on</button><span class="hint">It runs ${mtcFor(regMs(MTC.on))} later.</span></div>`:`<button type="button" class="btn ghost sm" data-act="mtc-sw" data-v="stop">Leave it off</button>`;
  return `<section class="section rs-box mtc" id="rs-mtc"><h2 class="h2">${esc(nm)}</h2>
    <p class="hint">Turns materials into Research Credits, in ${esc(city)}. <button type="button" class="linkish small" data-act="mtc-city" data-id="${esc(W.c.id)}">Open the city</button></p>
    <dl class="mtc-figs"><div><dt>Making now</dt><dd class="num">${mtcNum(R.rate)} <span>a day</span></dd></div><div><dt>Daily limit</dt><dd class="num">${mtcNum(cap)}${sw==='on'&&wk?` <span>+${Math.round(wk*MTC.gain*100)}%</span>`:''}</dd></div><div><dt>Gold it burns</dt><dd class="num">${(Math.round(R.gd*100)/100)} <span>a day</span></dd></div><div><dt>Made in all</dt><dd class="num">${fmt0(num0(m.t))}</dd></div></dl>
    ${state?`<p class="mtc-st mtc-${sw==='on'?R.why==='slow'||R.why==='short'?'slow':'stop':sw}">${esc(state)}</p>`:''}
    <ul class="mtc-l">${RES.map(row).join('')}</ul>
    <p class="hint" data-mtc-sum>${mtcSumText(sum,cap)}</p>${MTU.err?`<p class="err" role="alert">${esc(MTU.err)}</p>`:''}
    ${own?`<div class="row"><button type="button" class="btn sm" data-act="mtc-save">Set the order</button><button type="button" class="btn ghost sm" data-act="mtc-fill">Use the whole limit</button>${MTU.o||MTU.k?'<button type="button" class="linkish small" data-act="mtc-undo">Undo changes</button>':''}</div>`:''}
    ${mtcRunHTML(n,now,W,s,R,sw)}
    ${Q?`<div class="mtc-x"><h3 class="lbl-h">Grand Experiment</h3><p>${MTC.xrc} Research Credits at once, once a week, for ${MTC.xgold} gold bars${Object.keys(Q.c).length?` and ${esc(costText(Q.c))}, in the mix of your order`:' and the materials of your order'}.</p>${own?`<button type="button" class="btn sm" data-act="mtc-grand"${why?' disabled':''}>Begin the experiment</button>`:''}${why?`<p class="hint">${esc(why)}</p>`:''}</div>`:''}
    ${swh?`<div class="mtc-sw">${swh}</div>`:''}</section>`;
}
function mtcSumText(sum,cap){return sum>cap+1e-6?`${mtcNum(sum)} credits a day is over the limit of ${mtcNum(cap)}.`:`${mtcNum(sum)} of ${mtcNum(cap)} credits a day, and ${Math.round(sum/MTC.fuel*100)/100} gold a day.${sum>=cap-0.05?' An order for the whole limit grows with it.':''}`;}
/* on the building in its city: what it makes, and the way to its order */
bldRowNote=(f=>function(ct,k){
  const h=f.apply(this,arguments);if(k!==MTC_K)return h;
  try{const x=ct.tT?ct.tT.list[ct.hi]:territory().list[ct.hi];if(!x||!x.me)return h;const n=S.nation,now=Date.now(),R=mtcSince(n,now),m=n.mtc,sw=mtcNow(n,now);
    return h+`<b class="mtc-note">${esc(sw==='wait'?`Starting up: it runs in ${mtcFor(m.on-now)}.`:sw==='off'?R.off||m.au?'It turned itself off: it could not pay its running costs.':'Turned off.':(R.rate>=0.005?`Making ${mtcRc(R.rate)} a day.`:R.why==='order'?m&&m.s?'The order is empty, so it makes nothing.':'No order yet, so it makes nothing.':'Making nothing now.')+(R.w?` Short of ${mtcLack(R)}: half speed.`:''))}</b> <button type="button" class="linkish small" data-act="mtc-open">${R.why==='order'?'Give it an order':'Manage'}</button> `;}catch(e){return h;}
})(bldRowNote);
/* what the next upgrade brings, at the tier the nation's one stands at */
nbUgLine=(f=>function(k,g,pol){
  if(k!==MTC_K)return f.apply(this,arguments);let s={l:1,ln:''};try{const W=mtcOf(S.nation,Date.now());if(W)s=mtcSpec(W.b,Date.now());}catch(e){}
  return `up to ${mtcRc(mtcCap(s.l,g,s.ln))} a day`;
})(nbUgLine);
tierHelp=(f=>function(){
  const h=f.apply(this,arguments);
  try{const B=BUILDINGS[MTC_K],T2=bTier(MTC_K,2),T3=bTier(MTC_K,3),L=Object.values(T3.lines),g=B.gold+[B,T2,T3].reduce((s,x)=>s+x.ugg.reduce((a,v)=>a+v,0),0)+T2.gold+T3.gold;
    return h+` The ${B.n} takes gold from the start: ${B.gold} bars to build, ${T2.gold} for tier II and ${T3.gold} for tier III, the ${T3.n}, which has two lines of its own: ${L.map(x=>`${tierA(x.n)} (${x.s})`).join(' or ')}. With every upgrade that is ${g} gold bars. It has running costs as long as it is on: ${[1,2,3].map(l=>mtcCost(mtcNeed(l,0))).join('; ')} a day at tier I, II and III, and ${Math.round(MTC.wear*100)}% more with each upgrade. When they cannot be paid it works at half speed for two days, then turns itself off.`;}catch(e){return h;}
})(tierHelp);
/* ── the warnings: with three days of running costs left, once they cannot be paid, and when it has turned itself off ──
   In the bell, and in the Almanac, which reminds the player by push when the game is closed (functions/almanac.js) */
NOTIF_K.mtc='Research Lab';
notifItems=(f=>function(now){
  const r=f.apply(this,arguments);
  try{const n=S.nation,t=now||Date.now();if(!n||OBS||!mtcOn(n))return r;const R=mtcSince(n,t),nm=mtcName(n,t);
    if(R.w)r.pin.push({k:'mtc',txt:`The ${nm} is short of ${mtcLack(R)} for its running costs. It works at half speed and turns itself off on ${mtcAt(R.w+regMs(MTC.slow))}.`,go:'research'});
    else if(!R.off&&mtcSwitch(n.mtc,t)==='on'){const A=mtcAhead(n,t);if(A.low>t&&A.low-t<=regMs(MTC.warn))r.pin.push({k:'mtc',txt:`The ${nm} can pay its running costs until ${mtcAt(A.low)}. Put ${list(Object.keys(mtcNeed(...mtcLU(n,t))).map(x=>resName(x)))} in store before then.`,go:'research'});}
  }catch(e){}return r;
})(notifItems);
const mtcLU=(n,t)=>{const s=mtcSpec(mtcOf(n,t).b,t);return [s.l,s.u];};
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||!n.mtc)return [];const m=n.mtc,t=m.off?m.au?m.off:0:mtcOn(n)?mtcSince(n,now).off:0;
  return t>0&&t<=now&&now-t<14*DAY?[{t,k:'mtc',go:'research',txt:`The ${mtcName(n,now)} turned itself off: it could not pay its running costs. Starting it again takes ${mtcFor(regMs(MTC.on))}.`}]:[];
});
ALM_KINDS.push(['run','A building short of its running costs','nation',1]);
ALM_SOURCES.push((n,now)=>{
  const out=[],m=n.mtc;if(!m||n.npc)return out;const nm=mtcName(n,now),A=mtcAhead(n,now);
  /* a time told already keeps its place while it moves by less than a day: every save works it out afresh */
  const add=(k,at,t,l,o)=>{at=Math.floor(at/36e5)*36e5;const f=ALM.fired.find(x=>x.k===k&&Math.abs(x.a-at)<DAY);if(f)at=f.a;if(at>now)out.push(almE(k,at,'nation','research',t,l,Object.assign({ic:'research'},o)));};
  if(m.off&&m.on>now)add('mtc:on',m.on,`The ${nm} is running again`,'',{kd:'works'});
  if(A.low){const u=A.low-now<=regMs(MTC.warn)?1:0,q=list(Object.keys(mtcNeed(...mtcLU(n,now))).map(r=>resName(r)));
    add('mtc:warn',A.low-regMs(MTC.warn),`The ${nm} has running costs for 3 more days`,`Put ${q} in store before they run out`,{kd:'run'});
    add('mtc:low',A.low,`The ${nm} cannot pay its running costs`,`It goes to half speed, and turns itself off after ${mtcFor(regMs(MTC.slow))}`,{kd:'run',u});
    add('mtc:off',A.off,`The ${nm} turns itself off`,`Put ${q} in store before then`,{kd:'run',u});}
  return out;
});
document.addEventListener('input',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-mtc]');if(!el||!S.nation)return;const n=S.nation,D=mtcDraft(n);MTU.o=D.o;MTU.k=D.k;MTU[el.dataset.mtc][el.dataset.r]=el.value;MTU.err='';
  const at=Date.now(),W=mtcOf(n,at);if(!W)return;const s=mtcSpec(W.b,at),p=mtcPrice(s.l,s.l2),box=el.closest('#rs-mtc');if(!box)return;
  for(const r of RES){const u=box.querySelector(`[data-mtc-u="${r}"]`);if(u)u.textContent=fmt0(mtcVal(MTU.o[r],100)*p[r]);}
  const q=box.querySelector('[data-mtc-sum]');if(q)q.textContent=mtcSumText(RES.reduce((a,r)=>a+mtcVal(MTU.o[r],100),0),mtcLim(W.b,n.mtc,at));
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="mtc-"]');if(!el)return;const a=el.dataset.act,v=el.dataset.v;
  if(a==='mtc-save'){mtcSave();return;}
  if(a==='mtc-fill'){mtcFill();return;}
  if(a==='mtc-undo'){MTU.o=MTU.k=null;MTU.err='';render();return;}
  if(a==='mtc-grand'){mtcGrand();return;}
  if(a==='mtc-sw'){if(v==='ask'||v==='keep'){MTU.ask=v==='ask';render();}else mtcTurn(v);return;}
  if(a==='mtc-city'){S.cxv='city';S.cxSel=el.dataset.id;S.cxTab='b';S.cityOpen=null;S.cxBp=el.dataset.id+':'+MTC_K;go('cities');return;}
  if(a==='mtc-open'){S.cxBp=null;S.cityOpen=null;RSU.tab='overview';go('research');requestAnimationFrame(()=>{const b=document.getElementById('rs-mtc');if(b)b.scrollIntoView({block:'start',behavior:'auto'});});}
});

/* its drawing for the city view, and its icon: a hall with a tall chimney, and a flask */
DC_GLYPH.matlab={w:6,h:5.2,f:(q,x)=>{q.rect('back',x+4.7,-4.8,0.7,4.8,{ol:1});q.box('face',x,4.4,2.4,{win:1});dcRoof(q,{x,w:4.4,h:2.4,roof:'saw'});q.box('face',x+4.1,1.7,1.7,{flat:1});q.rect('cut',x+4.7,-1.1,0.5,1.1);q.smoke(x+5,-4.9);}};
BLD_ICO.matlab='<path d="M9.5 3.5h5M10.5 3.5v5.2L5.4 17.6A2 2 0 0 0 7.1 20.5h9.8a2 2 0 0 0 1.7-2.9L13.5 8.7V3.5"/><path d="M7.6 14h8.8"/><rect x="10.2" y="15.8" width="3.6" height="2.6" rx=".4"/>';
/* the test probe: what test/materials-centre-page.mjs reads */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.MTC=()=>({MTC,MTC_K,MTU,mtcFor,mtcPrice,mtcCap,mtcNeed,mtcWeeks,mtcLim,mtcNow,mtcAhead,mtcWork,notifItems:t=>notifItems(t),almEvents:(n,t)=>ALM_SOURCES[ALM_SOURCES.length-1](n,t),mtcOf,mtcSpec,mtcRun,mtcSince,mtcHTML,mtcDay,mtcSwitch,mtcSave,mtcFill,mtcTurn,mtcGrand,mtcGrandCost,mtcGrandWhy,stockNow:(n,t)=>stockNow(n,t),stockFlow,goldNow:(n,t)=>goldNow(n,t),rsBal:(n,t)=>rsBal(n,t),rsAccrue:(n,t)=>rsAccrue(n,t),bGold,buildProblem:(...a)=>buildProblem(...a),startBuild,cancelBuild,commit,territory,myId,BUILDINGS,BTIER,S});}catch(e){}

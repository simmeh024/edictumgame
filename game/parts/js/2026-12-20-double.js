/*@eager: the Double changes every gain from the first page on (stock, land, growth, gold), and its strip is drawn at start-up*/
/* ───────── The Double (2026-12-20) ─────────
   For 48 hours from the moment Edictum reaches 1,000 nations (functions/m1000.js, milestoneTick), everything a nation gains
   is doubled; an admin can also start one from the portal (Statistics › Recruiting, op 'double'). The windows are public:
   worldEvents/double {w: [{s, e, m: 2, k}]}, the last DBL_KEEP of them, kept after they end, because every game reckons
   every nation's stock and land from its record, over whatever time has passed since it was saved (an absent nation's
   stock is still doubled for the hours of a window it slept through). Read by a quiet listener (event.dbl), and kept in
   this browser (DBL_LS) so the first page has it before the listener answers.

   What is doubled, each in one place, inside every window and only there:
   - materials: whAccrue, split at each window's start and end, the rates twice over in between (so production, trade,
     buildings, research yields, fleeting finds, everything stockRates counts; the storage limit still holds);
   - population growth: the rate a save snapshots (growthSnap: n.pr) twice over, never above RATE_TOP, so the server's
     ×1.35 a day and the audit's RATE_MAX hold (a nation already growing at the top grows no faster);
   - land credits: whatever landEarned counts beyond what the population itself earns (achievements, provinces, desk,
     expeditions, edicts, deeds, digs, ranks…), earned during the window, counted once more: n.dbl {w, l, c, p}, public,
     w the window's start, l that count at the nation's first save in it, c the most it has risen since (at most
     DBL_LAND_MAX), p what earlier windows gave. The population's own credits double through its doubled growth;
   - gold from mines and gold towns (gdDug, gdTownDug: the dig inside a window counted twice);
   - an expedition that comes home inside a window: the materials and gold it brings, twice (resolveExp);
   - the daily desk's rewards (ddRates, which they are reckoned from), drawn inside a window.
   Not doubled: research credits (the server bounds their rate, functions/research-rules.js), one-off gifts and prizes,
   and transfers between nations (supplies, the market, land deals), which would make materials out of nothing. */
const DBL_DOC='double',DBL_LS='ed-dbl',DBL_KEEP=10,DBL_MAXH=96,DBL_LAND_MAX=200,DBL_P_MAX=2000;
const DBL={w:[],sig:'',on:null};
/* the windows as the server wrote them: each {s, e, m: 2} at most DBL_MAXH long, oldest first */
function dblRead(d){
  const w=d&&Array.isArray(d.w)?d.w:[],out=[];
  for(const x of w.slice(-DBL_KEEP))if(x&&x.m===2&&Number.isFinite(x.s)&&Number.isFinite(x.e)&&x.s>0&&x.e>x.s&&x.e-x.s<=DBL_MAXH*36e5)
    out.push({s:Math.floor(x.s),e:Math.floor(x.e),m:2,k:typeof x.k==='string'?x.k.slice(0,20):''});
  return out.sort((a,b)=>a.s-b.s);
}
function dblInstall(raw,keep){
  const w=dblRead(raw),sig=JSON.stringify(w);if(sig===DBL.sig)return false;DBL.w=w;DBL.sig=sig;DBL.on=null;
  if(keep!==false)try{localStorage.setItem(DBL_LS,JSON.stringify({w}));}catch(e){}
  try{passForget();}catch(e){}return true;
}
try{const v=JSON.parse(localStorage.getItem(DBL_LS)||'null');if(v)dblInstall(v,false);}catch(e){}
/* the window running at t (now if not given), if any */
function dblWin(t){t=t==null?Date.now():t;for(const w of DBL.w)if(t>=w.s&&t<w.e)return w;return null;}
const dblOn=t=>!!dblWin(t);
/* what a quantity that grows with time gains over [a,b) once more, for each window's part of it: f(from, to) */
function dblExtra(a,b,f){let v=0;if(!(b>a))return 0;for(const w of DBL.w){const s=Math.max(a,w.s),e=Math.min(b,w.e);if(e>s)v+=(w.m-1)*f(s,e);}return v;}

/* materials: the accrual split at the windows' edges, the rates doubled inside them (a falling rate is left as it is) */
whAccrue=(f=>function(n,st,at,now,rt){
  if(!DBL.w.length||!n||n.npc||!(now>at)||!rt)return f.apply(this,arguments);
  const cuts=new Set([now]);let hit=false;
  for(const w of DBL.w){if(w.e<=at||w.s>=now)continue;hit=true;for(const t of [w.s,w.e])if(t>at&&t<now)cuts.add(t);}
  if(!hit)return f.apply(this,arguments);
  const r2={...rt};for(const r of RES){const v=num0(rt[r]);if(v>0)r2[r]=v*2;}
  let out=st,start=at;
  for(const end of [...cuts].sort((a,b)=>a-b)){if(end>start)out=f.call(this,n,out,start,end,dblOn((start+end)/2)?r2:rt);start=end;}
  return out;
})(whAccrue);

/* population growth: the rate a save keeps, twice over inside a window, never above the top */
growthSnap=(f=>function(n){const r=f.apply(this,arguments);
  if(n&&!n.npc&&n.pr>0&&dblOn())n.pr=Math.round(Math.min(RATE_TOP,n.pr*2)*1e5)/1e5;return r;})(growthSnap);

/* land credits: what the population earns by itself (its budget, population marks and milestones) is left out, since
   the doubled growth doubles it; the rest, earned inside the window, once more */
let DBL_LE=null;
function dblPopLand(n){const p=popNow(n);return Math.max(0,budgetOf(p)-CORE_HEXES)+(n.npc?0:popMarkCredits(p))+mileOf(n).bonus;}
function dblBase(n){return DBL_LE(n)-dblPopLand(n);}
function dblLandOf(n){
  const d=n&&!n.npc&&n.dbl;if(!d)return 0;let c=d.c;const w=dblWin();
  if(w&&d.w===w.s)try{c=Math.max(c,Math.round(dblBase(n)-d.l));}catch(e){}
  return Math.max(0,Math.min(DBL_LAND_MAX,c))+d.p;
}
landEarned=(f=>{DBL_LE=f;return function(n){const v=f.apply(this,arguments);return n&&n.dbl?v+dblLandOf(n):v;};})(landEarned);
earnedAt=(f=>function(n,p){const v=f.apply(this,arguments);return n&&n.dbl?v+dblLandOf(n):v;})(earnedAt);
NORM_HOOKS.push((n,d)=>{const x=d&&d.dbl;
  if(x&&typeof x==='object'&&Number.isFinite(x.w)&&x.w>0&&Number.isFinite(x.l))n.dbl={w:Math.floor(x.w),l:Math.round(x.l),c:clamp(Math.round(num0(x.c)),0,DBL_LAND_MAX),p:clamp(Math.round(num0(x.p)),0,DBL_P_MAX)};
  else delete n.dbl;});
/* each save inside a window: the count at the first, then the most it has risen since; a new window keeps the last's */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!DBL_LE)return [];const w=dblWin(now);if(!w)return [];
  let b;try{b=Math.round(dblBase(n));}catch(e){return [];}if(!Number.isFinite(b))return [];
  const d=n.dbl;
  if(!d||d.w!==w.s)n.dbl={w:w.s,l:b,c:0,p:d?Math.min(DBL_P_MAX,d.p+d.c):0};
  else n.dbl={w:d.w,l:d.l,c:Math.min(DBL_LAND_MAX,Math.max(d.c,b-d.l,0)),p:d.p};
  return [];
});

/* gold: the dig inside a window counted once more */
gdDug=(f=>function(n,t0,t1,T,mi){const v=f.apply(this,arguments);if(!DBL.w.length||!n||n.npc||!(t1>t0))return v;
  return v+dblExtra(t0,t1,(a,b)=>f.call(this,n,a,b,T,mi));})(gdDug);
gdTownDug=(f=>function(n,t0,t1,T,mi){const v=f.apply(this,arguments);if(!DBL.w.length||!n||n.npc||!(t1>t0))return v;
  return v+dblExtra(t0,t1,(a,b)=>f.call(this,n,a,b,T,mi));})(gdTownDug);

/* an expedition home inside a window: what it brought, materials and gold, once more (its land credits are the land's) */
resolveExp=(f=>function(n,e,now){
  const t=e&&Number.isFinite(e.t1)?e.t1:now;if(!n||n.npc||!dblOn(t))return f.apply(this,arguments);
  let s0=null,g0=0;try{s0=stockNow(n,now);g0=rareNow(n,'gold',now);}catch(err){}
  const rep=f.apply(this,arguments);
  try{if(s0){const s1=stockNow(n,now),add={};let any=false;for(const r of RES){const d=num0(s1[r])-num0(s0[r]);if(d>0){add[r]=d;any=true;}}
      if(any){const sk={...s1};for(const r of RES)if(add[r])sk[r]=stockLimit(n,r,sk[r]+add[r],sk[r]);n.stock=roundStock(sk);n.stockAt=now;n._stockSet=true;}
      const g=rareNow(n,'gold',now)-g0;if(g>0)rareAdd(n,'gold',g);
      if((any||g>0)&&rep&&Array.isArray(rep.notes))rep.notes.push('The Double: everything the expedition brought home came twice over.');}
  }catch(err){}
  return rep;
})(resolveExp);

/* the daily desk: its rewards are a share of the day's income, reckoned twice over inside a window */
ddRates=(f=>function(n){const o=f.apply(this,arguments);if(!dblOn()||!o)return o;const x={...o};for(const r of RES){const v=num0(x[r]);if(v>0)x[r]=v*2;}return x;})(ddRates);

/* the strip over every page while a window runs */
function dblLeft(ms){const m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60);return h?`${h} h ${m%60} min`:`${m} min`;}
function dblStrip(){
  const now=Date.now(),w=dblWin(now);if(!w||OBS||typeof S.view==='string'&&S.view.startsWith('admin'))return '';
  return `<section class="dbl-strip" aria-label="The Double"><span class="dbl-x" aria-hidden="true">×2</span><p><b>The Double</b>${w.k==='n1000'?' · Edictum has 1,000 nations':''}. Everything your nation gains is doubled: materials, land credits, population growth, gold, expedition finds and the desk’s rewards. <span class="dbl-left">${esc(dblLeft(w.e-now))} left.</span></p></section>`;
}
renCard=(f=>function(){return dblStrip()+f.apply(this,arguments);})(renCard);
/* when a window starts or ends while the page is open: forget what was reckoned and draw the page again */
setInterval(()=>{try{const on=dblOn();if(DBL.on===null){DBL.on=on;return;}if(on!==DBL.on){DBL.on=on;passForget();quietRender();}}catch(e){}},15000);
connect=(f=>async function(){const r=await f.apply(this,arguments);
  try{if(S.db&&typeof S.db.doc==='function'&&S.mode==='world')quietListen(S.db.doc('worldEvents/'+DBL_DOC).as('event.dbl'),s=>{if(dblInstall(s&&s.exists?s.data():null))quietRender();},()=>{});}catch(e){}
  return r;
})(connect);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.DBLP=()=>({DBL,dblRead,dblInstall,dblWin,dblOn,dblExtra,dblLandOf,dblBase,dblStrip,landEarned:n=>landEarned(n),stockNow:(n,t)=>stockNow(n,t),goldNow:(n,t)=>goldNow(n,t),growthSnap:n=>growthSnap(n),ddRates:n=>ddRates(n)});}catch(e){}

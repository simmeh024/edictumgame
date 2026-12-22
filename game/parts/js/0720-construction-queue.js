/* ───────── the construction queue: one ledger for the nation (30 November 2026) ─────────
   Loose Rock asked in the player survey to plan a nation's works ahead instead of coming back for each one. Every city
   keeps its three crews, each on one work at a time as before: the builders (new buildings, c.b), the upgrade crew (a
   building's coloured upgrades, uu, or its retool, tu) and the masons (walls, wu). A work ordered while its crew is busy
   waits in the nation's one queue, the Chancery's construction ledger: up to BQ_BASE (5) works for everyone and BQ_CLUB
   (8) while the Chancery Club covers the moment, new buildings, upgrades and wall levels alike. Works under way do not
   count. Nothing about the works themselves changes with the Club: the same times, prices, crews and limits.
   A waiting work is paid for when it is ordered (its materials are reserved: they leave the stockpile and the price is
   kept with the work, p) and is timed then (s, d): it starts when its crew is next free, after the works ahead of it in
   the same crew and, for an upgrade, once its building is up and its block below is fitted. Nothing has to run when it
   starts, so the queue goes on while the player is away, and other players read the same record. Every change times the
   city's crews again (bqChain). Taking a waiting work out returns all it cost; stopping one under way still saves half.
   Records: waiting new buildings stay in c.b as they always did (s later than now; q: 1 marks one ordered through the
   queue, until it is counted done); a building's waiting upgrades are b.uq [{u,s,d,p}] after uu, in the order of u; a
   city's waiting wall levels c.wq [{l,s,d,p}] after wu. cxBldExtras and cxCityExtras fold them by the clock (the one
   under way reads as uu or wu, those finished count in ug or wl), and the save after one finishes writes it in
   (COMMIT_HOOKS). A waiting work that can no longer go ahead (its city lost, occupied or abandoned, its building gone) is
   taken out with all its materials returned, and one notice tells of all of them (the sweep below). The server holds a
   save to the ledger's room and the works' times (functions/build-rules.js). n.bqs counts works added (a), done (d),
   taken out (c) and stopped by events (i), the most waiting at once (m) and the room the last time (k), for the admin
   portal's statistics; n.bqn keeps the queue's notices for the bell. docs/construction-queue.md has the whole design. */
const BQ_BASE=5,BQ_CLUB=8,BQ_NOTE_MAX=6,BQ_NOTE_AGE=14*DAY;
const BQS={told:false,drag:null};
/* the ledger's room at a moment: eight while the Chancery Club covers it (its months, as the edict desk reads them), else five */
function bqClub(t){try{return VIP_RUNS.some(r=>r[0]<=t&&t<r[1]);}catch(e){return false;}}
function bqCap(t){return bqClub(t)?BQ_CLUB:BQ_BASE;}
/* a building's upgrades and a city's wall levels in the record, under way or waiting, as cleaned copies */
function bqUpRaw(b){const e=cxBldExtras(b,true);return (e.uu?[e.uu]:[]).concat(e.uq||[]);}
function bqWallRaw(c){const e=cxCityExtras(c,true);return (e.wu?[e.wu]:[]).concat(e.wq||[]);}
function bqWallPut(c,e){delete c.wl;delete c.wu;delete c.wq;if(e.wl)c.wl=e.wl;if(e.wu)c.wu=e.wu;if(e.wq&&e.wq.length)c.wq=e.wq;}
/* the upgrades still waiting in a record, cleaned (bqUqClean), and the record's upgrades folded at a moment */
function bqUqClean(b,o,tr){
  const out=[];let last=o.uu?o.uu.u:(o.ug||0),end=o.uu?o.uu.d:0;
  for(const q of b.uq.slice(0,5)){
    if(!q||typeof q!=='object'||q.u!==last+1||q.u>5||!Number.isFinite(q.s)||!Number.isFinite(q.d)||!(q.d>q.s)||q.d-q.s>7*DAY||q.s<end-1000)break;
    const e={u:q.u,s:q.s,d:q.d};try{const p=paidClean(q.p,cxUpList(b.k,q.u,0,tr));if(p)e.p=p;}catch(x){}if(q.q===1)e.q=1;
    out.push(e);last=q.u;end=q.d;}
  return out;
}
function bqFoldUp(o,q,now){
  const all=(o.uu?[o.uu]:[]).concat(q),wait=[];let cur=null,fin=null;
  for(const e of all){if(e.d<=now)fin=e;else if(e.s<=now&&!cur)cur=e;else wait.push(e);}
  const top=cur||fin;if(top){o.uu=top;if(top.u>1)o.ug=top.u-1;else delete o.ug;}
  if(wait.length)o.uq=wait;
}
function bqWqClean(c,o){
  const out=[];let last=o.wu?o.wu.l:(o.wl||0),end=o.wu?o.wu.d:0;
  for(const q of c.wq.slice(0,3)){
    if(!q||typeof q!=='object'||q.l!==last+1||q.l>3||!Number.isFinite(q.s)||!Number.isFinite(q.d)||!(q.d>q.s)||q.d-q.s>3*DAY||q.s<end-1000)break;
    const e={l:q.l,s:q.s,d:q.d};try{const p=paidClean(q.p,cxWallList(q.l));if(p)e.p=p;}catch(x){}if(q.q===1)e.q=1;
    out.push(e);last=q.l;end=q.d;}
  return out;
}
function bqFoldWall(o,q,now){
  const all=(o.wu?[o.wu]:[]).concat(q),wait=[];let cur=null,fin=null;
  for(const e of all){if(e.d<=now)fin=e;else if(e.s<=now&&!cur)cur=e;else wait.push(e);}
  const top=cur||fin;if(top){o.wu=top;if(top.l>1)o.wl=top.l-1;else delete o.wl;}
  if(wait.length)o.wq=wait;
}
/* every work of a nation's cities not finished by now, under way or waiting:
   {w: b a building, u an upgrade, w the walls; cid, c (the city record), b, k, u or l, s, d, p (paid), id, wait} */
function bqWorks(n,now,all){
  const out=[];if(all)now=-Infinity;
  for(const c of cityList(n)){
    for(const b of c.b||[]){if(!b||!BUILDINGS[b.k])continue;
      if(b.d>now)out.push({w:'b',cid:c.id,c,b,k:b.k,s:b.s,d:b.d,p:bPaid(n,b),id:c.id+':'+b.k,wait:b.s>now});
      if(b.uu||b.uq||b.lu)for(const q of bqUpRaw(b))if(q.d>now)out.push({w:'u',cid:c.id,c,b,k:b.k,u:q.u,s:q.s,d:q.d,p:q.p||bqUpList(b,q.u),id:c.id+':'+b.k+':'+q.u,wait:q.s>now});}
    if(c.wu||c.wq)for(const q of bqWallRaw(c))if(q.d>now)out.push({w:'w',cid:c.id,c,k:'',l:q.l,s:q.s,d:q.d,p:q.p||cxWallList(q.l)||{},id:c.id+':w'+q.l,wait:q.s>now});
  }
  return out;
}
function bqUpList(b,u){try{return cxUpList(b.k,u,0,cxBldExtras(b,true).tr||1)||{};}catch(e){return {};}}
function bqWaiting(n,now){return bqWorks(n,now).filter(x=>x.wait);}
/* a work in words: "the Library", "the blue upgrade of the Sawmill", "level 2 of the walls" */
function bqWhat(x){const B=x.k&&BUILDINGS[x.k];return x.w==='w'?`level ${x.l} of the walls`:x.w==='u'?`the ${CX_UG[x.u-1].c} upgrade of the ${B.n}`:`${B.w?'the ':'a '}${B.n}`;}
function bqCrew(w){return w==='b'?'Builders':w==='u'?'Upgrade crew':'Masons';}
/* the works that cannot go ahead without this one: a building's upgrades, an upgrade's blocks above, the walls above */
function bqDeps(x,W){return x.w==='b'?W.filter(y=>y.w==='u'&&y.cid===x.cid&&y.k===x.k):x.w==='u'?W.filter(y=>y.w==='u'&&y.cid===x.cid&&y.k===x.k&&y.u>x.u):x.w==='w'?W.filter(y=>y.w==='w'&&y.cid===x.cid&&y.l>x.l):[];}
/* what a waiting work waits for besides its crew */
function bqNeeds(x,W){
  if(x.w==='u'){const bits=[];if(W.some(y=>y.w==='b'&&y.cid===x.cid&&y.k===x.k))bits.push(`the ${BUILDINGS[x.k].n} to be built`);
    const below=W.find(y=>y.w==='u'&&y.cid===x.cid&&y.k===x.k&&y.u===x.u-1);if(below)bits.push(`its ${CX_UG[below.u-1].c} upgrade`);return bits.length?'Waits for '+list(bits):'';}
  if(x.w==='w'){const below=W.find(y=>y.w==='w'&&y.cid===x.cid&&y.l===x.l-1);return below?`Waits for level ${below.l} of the walls`:'';}
  return '';
}
function bqCostAdd(a,p){for(const r in p||{})if(p[r]>0)a[r]=(a[r]||0)+p[r];return a;}
/* what of a refund the stockpile could not take: refunds keep to its limit, as every refund does */
function bqSpill(n,back,now){const st=stockNow(n,now),cap=stockCap(n),o={};for(const r of RES){const v=back[r]||0;if(v&&st[r]+v>cap+1e-6)o[r]=Math.ceil(Math.min(v,st[r]+v-Math.max(cap,st[r])));}return o;}
function bqRefund(n,back,now){
  const st=stockNow(S.nation,now),lost={};
  for(const r of RES){const v=back[r]||0;if(!v)continue;const to=stockLimit(n,r,st[r]+v,st[r]);if(to<st[r]+v-1e-6)lost[r]=Math.ceil(st[r]+v-to);st[r]=to;}
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;return lost;
}
function bqBackText(back,lost){
  const got={};for(const r in back){const v=back[r]-((lost&&lost[r])||0);if(v>0)got[r]=v;}const g=costText(got);
  return lost&&Object.keys(lost).length?`Your stockpile is full, so it took back only ${g||'nothing'}.`:g?`All the materials came back: ${g}.`:'';
}
function bqStat(n,k,v){if(!v)return;const s=Object.assign({},n.bqs||{});s[k]=Math.min(1e6,(s[k]||0)+v);n.bqs=s;}
function bqPeak(n,now){const w=bqWaiting(n,now).length,s=Object.assign({},n.bqs||{});s.k=bqCap(now);if(w>(s.m||0))s.m=w;n.bqs=s;}
function bqNote(n,o){n.bqn=[o].concat(Array.isArray(n.bqn)?n.bqn:[]).filter(x=>x&&o.t-x.t<BQ_NOTE_AGE).slice(0,BQ_NOTE_MAX);}
/* the room left, or why a work cannot join; told to a player who tried (tell), the Club's eight once a session, never as a pop-up */
function bqRoomWhy(n,now,add,tell){
  if(!(add>0))return '';const w=bqWaiting(n,now).length,cap=bqCap(now);
  if(w+add<=cap)return '';
  const left=Math.max(0,cap-w);
  let t=w>=cap?`The Chancery’s construction ledger is full: ${w} of ${cap} works are waiting.`:`The construction ledger has room for ${left} more ${left===1?'work':'works'}, not ${add}.`;
  t+=' Works under way do not count, and a waiting work starts on its own when its crew is free.';
  if(w>cap)t+=` The ${w} you queued as a member of the Chancery Club all go ahead; you can add again once fewer than ${cap} wait.`;
  else if(tell&&!bqClub(now)&&!BQS.told){BQS.told=true;t+=' Chancery Club members may schedule up to eight works ahead.';}
  return t;
}
/* the city's crews timed again from now: each waiting work starts when its crew is free (an upgrade no sooner than its
   building is up), in the order of their starts, and keeps how long it takes. only: the crews to time (b builders, u the
   upgrade crew, w the masons; all three if not said): stopping an upgrade leaves the builders' plans alone */
function bqChain(c,now,only){
  only=only||'buw';
  if(only.includes('b'))c3Chain(c,now);
  if(only.includes('u')){
  let t=now;const W=[];
  for(const b of c.b||[]){if(!b||!BUILDINGS[b.k])continue;const e=cxBldExtras(b,true);
    if(e.tu&&e.tu.s<=now&&e.tu.d>now)t=Math.max(t,e.tu.d);
    if(!e.uu&&!e.uq)continue;
    for(const q of (e.uu?[e.uu]:[]).concat(e.uq||[])){if(q.s<=now&&q.d>now)t=Math.max(t,q.d);else if(q.s>now)W.push([b,q,e]);}}
  for(const w of W)w[3]=w[1].d-w[1].s;
  /* a building's blocks keep their order whatever the starts say: its blocks take its starts in the order of u */
  const byB=new Map();for(const w of W){if(!byB.has(w[0]))byB.set(w[0],[]);byB.get(w[0]).push(w);}
  for(const L of byB.values()){if(L.length<2)continue;const st=L.map(w=>w[1].s).sort((a,b)=>a-b);L.slice().sort((x,y)=>x[1].u-y[1].u).forEach((w,i)=>{w[1].s=st[i];});}
  W.sort((x,y)=>x[1].s-y[1].s||x[1].u-y[1].u);
  for(const [b,q,,ms] of W){const s=Math.max(t,b.d||0);q.s=s;q.d=s+ms;t=q.d;}
  for(const [b,e] of new Map(W.map(w=>[w[0],w[2]])))cxUgPut(b,{ug:e.ug,uu:e.uu,uq:e.uq});
  }
  if(!only.includes('w'))return;
  const we=cxCityExtras(c,true);
  if(we.wu||we.wq){let t2=now;for(const q of (we.wu?[we.wu]:[]).concat(we.wq||[]))if(q.s<=now&&q.d>now)t2=Math.max(t2,q.d);
    for(const q of (we.wq||[]).filter(q=>q.s>now).sort((a,b)=>a.l-b.l)){const ms=q.d-q.s;q.s=t2;q.d=t2+ms;t2=q.d;}
    bqWallPut(c,we);}
}
/* take works out of a nation's record (a copy) */
function bqTake(n,gone){
  const ids=new Set(gone.map(x=>x.id));
  for(const c of n.cities||[]){
    if(!gone.some(x=>x.cid===c.id))continue;
    c.b=(c.b||[]).filter(b=>!(gone.some(x=>x.w==='b'&&x.id===c.id+':'+b.k)));
    for(const b of c.b){if(!gone.some(x=>x.w==='u'&&x.cid===c.id&&x.k===b.k))continue;const e=cxBldExtras(b,true),keep=q=>!ids.has(c.id+':'+b.k+':'+q.u);cxUgPut(b,{ug:e.ug,uu:e.uu&&keep(e.uu)?e.uu:null,uq:(e.uq||[]).filter(keep)});}
    if(gone.some(x=>x.w==='w'&&x.cid===c.id)){const e=cxCityExtras(c,true),keep=q=>!ids.has(c.id+':w'+q.l);bqWallPut(c,{wl:e.wl,wu:e.wu&&keep(e.wu)?e.wu:null,wq:(e.wq||[]).filter(keep)});}
  }
}
/* the ids of the player's cities that the player holds now (an occupied or lost city's waiting works cannot go ahead) */
function bqHeldIds(){const {T,mine}=myCityStates();return new Set(mine.filter(ct=>ct.active&&!(ct.hi>=0&&T.list[ct.hi]&&T.list[ct.hi].id!==myId())).map(ct=>ct.id));}
/* whether the map can say yet who holds a city: in a region, once it knows the falls (wrHeard: its nations and the war
   records are in) and the free cities. Until the war records are read, a captured capital still stands under its old
   nation's capital (the capital moves: wrRewrite moves that nation's record to its new capital only then), so the city
   reads as not yours; until the free cities are, a city that joined from one does (fcApplyT). 4 December 2026: a
   player's queue in a captured capital (Aquila, then Aventine) came out "as the city is not in your hands", in the
   moment after the page loaded. */
function bqMapReady(){if(S.mode!=='world')return true;try{return wrHeard()&&!!FC.ready;}catch(e){return false;}}
/* a city seen out of the nation's hands, by its id: since when, on this page. Its waiting works come out only once every
   look for BQ_OUT_MS has found it so, so a passing moment of the map (a record read late) takes nothing out. The tick
   (bqDue) and the sweep below both look through here. */
const BQ_OUT_MS=2*60e3,BQ_OUT=new Map();
function bqStranded(W,now){
  let held=null;try{held=bqMapReady()?bqHeldIds():null;}catch(e){held=null;}
  if(!held)return [];
  const out=new Set(W.filter(w=>w.wait&&!held.has(w.cid)).map(w=>w.cid));
  for(const k of [...BQ_OUT.keys()])if(!out.has(k))BQ_OUT.delete(k);
  for(const k of out)if(!BQ_OUT.has(k))BQ_OUT.set(k,now);
  return W.filter(w=>w.wait&&out.has(w.cid)&&now-BQ_OUT.get(w.cid)>=BQ_OUT_MS);
}

/* ── ordering upgrades and walls into the queue ── */
/* the end of everything the upgrade crew of a city has been given */
function bqUpEnd(rec,now){let t=now;for(const b of (rec&&rec.b)||[]){if(!b||!BUILDINGS[b.k])continue;const e=cxBldExtras(b,true);if(e.tu&&e.tu.d>t)t=e.tu.d;for(const q of (e.uu?[e.uu]:[]).concat(e.uq||[]))if(q.d>t)t=q.d;}return t;}
/* what ordering the next count upgrades of a building means: their blocks, starts, ends and prices, and why not */
function bqUpPlan(n,ct,rec,k,now,count,tell){
  const out={why:'',blocks:[],cost:{},wait:0,top:0};
  if(!cxUpgradable(k)){out.why='This building cannot be upgraded.';return out;}
  const b=rec&&(rec.b||[]).find(x=>x.k===k);if(!b){out.why='Order the building first.';return out;}
  const e=cxBldExtras(b,true);if(e.tu&&e.tu.d>now){out.why=`The ${BUILDINGS[k].n} is being retooled: queue its upgrades once that is done.`;return out;}
  const L=(e.uu?[e.uu]:[]).concat(e.uq||[]),top=L.length?L[L.length-1].u:(e.ug||0);out.top=top;
  if(top>=CX_UG_MAX){out.why='All five upgrades are done or ordered.';return out;}
  count=clamp(Math.floor(count||1),1,CX_UG_MAX-top);
  const tier=cxTier(b,now).t;let t=Math.max(now,bqUpEnd(rec,now),b.d||0);
  /* a block with gold on its price (tier III, 13 December 2026) is ordered alone, and only when the crew is free: gold
     never waits in the queue, so no waiting work has bars to give back */
  const gold=typeof cxUpGoldList==='function'&&cxUpGoldList(k,top+1,tier)>0;if(gold)count=1;out.gold=0;
  for(let i=0;i<count;i++){const u=top+1+i,q=cxUpQuote(n,ct,k,u,tier),ms=regMs(q.hours*3600e3);out.blocks.push({u,s:t,d:t+ms,p:q.cost,h:q.hours,g:q.gold||0});if(t>now)out.wait++;t+=ms;bqCostAdd(out.cost,q.cost);out.gold+=q.gold||0;}
  if(gold&&out.wait){out.why=`Tier ${TIER_ROMAN[tier]} upgrades take gold bars, so they do not wait in the construction queue: order this one when the upgrade crew is free, in ${fmtDur(out.blocks[0].s-now)}.`;out.later=1;return out;}
  const room=bqRoomWhy(n,now,out.wait,tell);if(room){out.why=room;out.full=1;return out;}
  const miss=lacking(out.cost,stockNow(n,now)),gs=out.gold>0?tierGoldShort(n,out.gold,now):0;if(gs)miss.push(gs+' gold');if(miss.length){out.why='You need '+list(miss)+' more.';out.short=1;}
  return out;
}
function bqUpQueue(cid,k,count){
  const ct=cxHeld(cid);if(!ct){S.cityMsg='The city is not yours to build in just now.';render();return;}
  const now=Date.now(),n0=S.nation,st=stockNow(n0,now),n=ensureCities(clone(n0)),c=n.cities.find(x=>x.id===cid),b=c&&c.b.find(x=>x.k===k);if(!b)return;
  tierSettle(b,now);
  const P=bqUpPlan(n0,ct,c,k,now,count,true);if(P.why){S.cityMsg=P.why;render();return;}
  cxPay(n,st,P.cost,now);if(P.gold>0)rareAdd(n,'gold',-P.gold);
  const e=cxBldExtras(b,true),uq=(e.uq||[]).slice();let uu=e.uu||null;
  for(const x of P.blocks){const q={u:x.u,s:x.s,d:x.d,p:x.p};if(x.g>0)q.g=x.g;if(x.s>now)q.q=1;if(x.s<=now&&!uu)uu=q;else uq.push(q);}
  cxUgPut(b,{ug:e.ug,uu,uq});
  bqStat(n,'a',P.wait);bqPeak(n,now);
  commit(n);S.cityMsg='';render();
  const f=P.blocks[0],l=P.blocks[P.blocks.length-1],B=BUILDINGS[k],cols=P.blocks.map(x=>CX_UG[x.u-1].c);
  toast(`${P.blocks.length===1?`The ${cols[0]} upgrade`:`The ${list(cols)} upgrades`} of the ${B.n} in ${ct.nm} ${P.wait?(P.wait===P.blocks.length?(P.blocks.length===1?'joins':'join')+' the construction queue':'begin now, the rest wait in the construction queue'):'begin now'}: ${f.s>now?`work starts ${c3When(f.s)}, `:''}ready ${c3When(l.d)}. ${costText(P.cost)}${P.gold>0?` and ${P.gold} gold`:''} reserved.`);
}
function bqWallPlan(n,ct,rec,now,count,tell){
  const out={why:'',levels:[],cost:{},wait:0,top:0},e=cxCityExtras(rec,true),L=(e.wu?[e.wu]:[]).concat(e.wq||[]),top=L.length?L[L.length-1].l:(e.wl||0);out.top=top;
  if(top>=3){out.why='The walls are as high as they go, or will be once the masons finish.';return out;}
  count=clamp(Math.floor(count||1),1,3-top);
  let t=Math.max(now,L.length?L[L.length-1].d:now);
  for(let i=0;i<count;i++){const l=top+1+i,q=cxWallQuote(n,ct,l),ms=regMs(q.hours*3600e3);out.levels.push({l,s:t,d:t+ms,p:q.cost,h:q.hours});if(t>now)out.wait++;t+=ms;bqCostAdd(out.cost,q.cost);}
  const room=bqRoomWhy(n,now,out.wait,tell);if(room){out.why=room;out.full=1;return out;}
  const miss=lacking(out.cost,stockNow(n,now));if(miss.length){out.why='You need '+list(miss)+' more.';out.short=1;}
  return out;
}
function bqWallQueue(cid,count){
  const ct=cxHeld(cid);if(!ct){S.cityMsg='The city is not yours to build in just now.';render();return;}
  const now=Date.now(),n0=S.nation,st=stockNow(n0,now),n=ensureCities(clone(n0)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  const P=bqWallPlan(n0,ct,c,now,count,true);if(P.why){S.cityMsg=P.why;render();return;}
  cxPay(n,st,P.cost,now);
  const e=cxCityExtras(c,true),wq=(e.wq||[]).slice();let wu=e.wu||null;
  for(const x of P.levels){const q={l:x.l,s:x.s,d:x.d,p:x.p};if(x.s>now)q.q=1;if(x.s<=now&&!wu)wu=q;else wq.push(q);}
  bqWallPut(c,{wl:e.wl,wu,wq});
  bqStat(n,'a',P.wait);bqPeak(n,now);
  commit(n);S.cityMsg='';render();
  const f=P.levels[0],l=P.levels[P.levels.length-1];
  toast(`${P.levels.length===1?`Level ${f.l} of the walls`:`Levels ${f.l} to ${l.l} of the walls`} of ${ct.nm} ${P.wait?'joins the construction queue':'begins now'}: ${f.s>now?`the masons start ${c3When(f.s)}, `:''}ready ${c3When(l.d)}. ${costText(P.cost)} reserved.`);
}

/* ── the player's hand on the queue: take a work out, clear it, reorder a crew ── */
function bqDrop(id,yes){
  const now=Date.now(),n0=S.nation,W=bqWorks(n0,now),x=W.find(w=>w.id===id);if(!x||!x.wait){S.bqAsk=null;render();return;}
  const deps=bqDeps(x,W),gone=[x,...deps],back=gone.reduce((a,w)=>bqCostAdd(a,w.p),{}),spill=bqSpill(n0,back,now);
  if(!yes&&(deps.length||Object.keys(spill).length)){S.bqAsk=id;render();bqFocus('[data-act="bq-drop-yes"]');return;}
  const n=ensureCities(clone(n0));bqTake(n,gone);const lost=bqRefund(n,back,now);
  for(const c of n.cities)if(gone.some(w=>w.cid===c.id))bqChain(c,now,bqCrews(gone.filter(w=>w.cid===c.id)));
  bqStat(n,'c',gone.length);n._bqGone=gone.map(w=>w.id);
  commit(n);S.bqAsk=null;S.cityMsg='';render();
  toast(`${cap1(bqWhat(x))} in ${cityLabel(n0,x.c)}${deps.length?` and ${deps.length===1?'the work':'the '+deps.length+' works'} waiting on it`:''} came out of the construction queue. ${bqBackText(back,lost)}`);
}
function bqClear(yes){
  const now=Date.now(),n0=S.nation,W=bqWaiting(n0,now);if(!W.length){S.bqAsk=null;render();return;}
  if(!yes){S.bqAsk='*';render();bqFocus('[data-act="bq-clear-yes"]');return;}
  const back=W.reduce((a,w)=>bqCostAdd(a,w.p),{}),n=ensureCities(clone(n0));bqTake(n,W);const lost=bqRefund(n,back,now);
  for(const c of n.cities)if(W.some(w=>w.cid===c.id))bqChain(c,now,bqCrews(W.filter(w=>w.cid===c.id)));
  bqStat(n,'c',W.length);n._bqGone=W.map(w=>w.id);
  commit(n);S.bqAsk=null;render();
  toast(`The construction queue is clear: ${W.length} ${W.length===1?'work':'works'} taken out. ${bqBackText(back,lost)} Works under way carry on.`);
}
/* the crews to time again after these works change: theirs, and the upgrade crew after the builders (upgrades wait on
   their buildings) */
function bqCrews(L){const s=new Set(L.map(w=>w.w==='t'?'u':w.w));if(s.has('b'))s.add('u');return [...s].join('');}
/* a crew's waiting works in their order */
function bqLane(W,x){return W.filter(y=>y.wait&&y.cid===x.cid&&y.w===x.w).sort((a,b)=>a.s-b.s||(a.u||a.l||0)-(b.u||b.l||0));}
/* the same building's upgrades, and a city's wall levels, keep their order */
function bqInOrder(L){const seen={};for(const y of L){const key=y.w==='u'?y.k:y.w==='w'?'~w':'';if(!key)continue;const v=y.u||y.l;if(seen[key]!=null&&v<seen[key])return false;seen[key]=v;}return true;}
function bqMoveTo(id,to){
  const now=Date.now(),n0=S.nation,W=bqWorks(n0,now),x=W.find(w=>w.id===id);if(!x||!x.wait)return;
  const L=bqLane(W,x),i=L.indexOf(x);to=clamp(to,0,L.length-1);if(i<0||to===i)return;
  const M=L.slice();M.splice(i,1);M.splice(to,0,x);
  if(!bqInOrder(M)){toast(x.w==='u'?`The ${BUILDINGS[x.k].n}’s upgrades are fitted one after another, grey to gold.`:'The walls go up one level after another.');return;}
  const n=ensureCities(clone(n0)),c=n.cities.find(q=>q.id===x.cid);if(!c)return;
  const order=new Map(M.map((y,j)=>[y.id,j])),at=key=>now+1+order.get(key)*1000;
  /* new starts in the new order, a second apart; bqChain then times them properly */
  for(const b of c.b||[]){
    const id0=c.id+':'+b.k;if(x.w==='b'&&order.has(id0)&&b.s>now){const ms=b.d-b.s;b.s=at(id0);b.d=b.s+ms;}
    if(x.w==='u'&&b.uq){const e=cxBldExtras(b,true);let ch=false;for(const q of e.uq||[]){const qi=id0+':'+q.u;if(order.has(qi)&&q.s>now){const ms=q.d-q.s;q.s=at(qi);q.d=q.s+ms;ch=true;}}if(ch)cxUgPut(b,{ug:e.ug,uu:e.uu,uq:e.uq});}
  }
  bqChain(c,now,bqCrews([x]));commit(n);render();bqFocus(`[data-bq-id="${CSS.escape(id)}"] [data-act="${to<i?'bq-up':'bq-down'}"]`,`[data-bq-id="${CSS.escape(id)}"] [data-act="bq-drop"]`);
}
function bqFocus(sel,alt){const f=()=>{const el=document.querySelector(sel+':not([disabled])')||(alt&&document.querySelector(alt));if(el)try{el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});}catch(e){}};setTimeout(f,0);}

/* ── what finishes and what cannot go ahead ── */
/* the sweep, after every other hook: a waiting work that left the record without the player taking it out (its city
   razed or handed over, its building gone) or that stands in a city the nation has not held for a while (bqStranded:
   only once the map knows) comes out, and all it cost comes back; one notice says so for all of them */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!old||old.npc||!Array.isArray(n.cities))return [];
  const skip=new Set(Array.isArray(n._bqGone)?n._bqGone:[]);delete n._bqGone;
  const W1=bqWorks(n,now),have=new Set(W1.map(w=>w.id));
  const gone=bqWorks(old,now).filter(w=>w.wait&&!have.has(w.id)&&!skip.has(w.id));
  /* only once the map knows the falls and the free cities (bqMapReady, wrHeard: before, a city taken in a nation's
     fall reads as not held), and after two minutes of looks that find the city out of hand */
  let strand=[];try{strand=bqStranded(W1,now);}catch(e){strand=[];}
  if(!gone.length&&!strand.length)return [];
  if(strand.length){bqTake(n,strand);}
  const all=gone.concat(strand),back=all.reduce((a,w)=>bqCostAdd(a,w.p),{}),lost={};
  n.stock=Object.assign({},n.stock);
  for(const r of RES){const v=back[r]||0;if(!v)continue;const cur=num0(n.stock[r]),to=stockLimit(n,r,cur+v,cur);if(to<cur+v-1e-6)lost[r]=Math.ceil(cur+v-to);n.stock[r]=to;}
  n.stock=roundStock(n.stock);
  bqStat(n,'i',all.length);
  const names=all.map(w=>`${bqWhat(w)} in ${cityLabel(old,w.c)}`);
  bqNote(n,{t:now,k:'x',n:all.length,x:names.slice(0,6),p:back,l:lost});
  return [{m:`${all.length===1?'A work in the construction queue':all.length+' works in the construction queue'} could not go ahead: ${list(names.slice(0,3))}${all.length>3?` and ${all.length-3} more`:''}${strand.length?', as the city is not in your hands':''}. ${bqBackText(back,lost)}`,go:{v:'cities',l:'Open Cities'}}];
});
/* queued works finished: a building ordered through the queue (q) is counted done once, and the last of the queue
   finishing says so in the bell */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!Array.isArray(n.cities))return [];let k=0,last=0;
  for(const c of n.cities)for(const b of c.b||[])if(b&&b.q===1&&b.d<=now){k++;last=Math.max(last,b.d);delete b.q;}
  k+=(n._bqDone||0);last=Math.max(last,n._bqDoneAt||0);delete n._bqDone;delete n._bqDoneAt;
  if(!k)return [];
  bqStat(n,'d',k);
  if(!bqWaiting(n,now).length)bqNote(n,{t:last||now,k:'e',n:k});
  return [];
});
/* the queue's notices for the bell, and their record */
NOTIF_SOURCES.push((n,now)=>(Array.isArray(n.bqn)?n.bqn:[]).filter(x=>now-x.t<BQ_NOTE_AGE).map(x=>({t:x.t,k:'bq',kl:'Ministry of Works',go:'cities',
  txt:x.k==='e'?`Every work in the construction queue is done${x.n>1?`: the last of ${x.n} finished`:''}. The crews are free for new orders.`
    :`${x.n===1?'A work in the construction queue':x.n+' works in the construction queue'} could not go ahead (${list((x.x||[]).slice(0,3))}${x.n>3?` and ${x.n-3} more`:''}). ${bqBackText(x.p||{},x.l||{})}`})));
NORM_HOOKS.push((n,d)=>{
  const s=d&&d.bqs;if(s&&typeof s==='object'){const o={};for(const k of ['a','d','c','i','m','k'])if(Number.isFinite(s[k])&&s[k]>0)o[k]=Math.min(1e6,Math.floor(s[k]));if(Object.keys(o).length)n.bqs=o;}
  const a=d&&Array.isArray(d.bqn)?d.bqn:null;if(a){const o=[];for(const x of a.slice(0,BQ_NOTE_MAX)){if(!x||!Number.isFinite(x.t)||(x.k!=='x'&&x.k!=='e'))continue;const e={t:x.t,k:x.k,n:clamp(Math.floor(num0(x.n))||1,1,999)};
    if(x.k==='x'){e.x=(Array.isArray(x.x)?x.x:[]).filter(s=>typeof s==='string').slice(0,6).map(s=>s.slice(0,120));const p=bqCleanCost(x.p),l=bqCleanCost(x.l);if(p)e.p=p;if(l)e.l=l;}o.push(e);}if(o.length)n.bqn=o;}
});
function bqCleanCost(p){if(!p||typeof p!=='object')return null;const o={};for(const r of RES)if(Number.isFinite(p[r])&&p[r]>0)o[r]=Math.min(1e7,Math.round(p[r]));return Object.keys(o).length?o:null;}
/* the save the server corrected (functions/build-rules.js): what it took out comes out here too, with its materials,
   and a work it retimed takes the server's start and end. Works are found by id whatever the page thinks of them now
   (finished or not), and nothing is saved again unless something changed, so a correction cannot start a loop */
window.addEventListener('edictum:saved',e=>{
  const det=e&&e.detail&&typeof e.detail==='object'?e.detail:null,k=det&&det.bq&&typeof det.bq==='object'?det.bq:null;if(!k||k.ok!==false)return;
  const n0=S.nation;if(!n0)return;const now=Date.now(),W=bqWorks(n0,now,true),x=Array.isArray(k.x)?k.x.filter(id=>typeof id==='string'):[],f=Array.isArray(k.f)?k.f:[];
  const gone=W.filter(w=>x.includes(w.id));
  const n=ensureCities(clone(n0));let changed=false;
  if(gone.length){bqTake(n,gone);bqRefund(n,gone.reduce((a,w)=>bqCostAdd(a,w.p),{}),now);n._bqGone=gone.map(w=>w.id);changed=true;}
  for(const t of f){if(!t||typeof t.id!=='string'||!Number.isFinite(t.s)||!Number.isFinite(t.d))continue;const w=bqWorks(n,now,true).find(y=>y.id===t.id);if(!w||w.s===t.s&&w.d===t.d)continue;const c=n.cities.find(q=>q.id===w.cid);if(!c)continue;changed=true;
    if(w.w==='b'){const b=c.b.find(q=>q.k===w.k);if(b){b.s=t.s;b.d=t.d;}}
    else if(w.w==='u'){const b=c.b.find(q=>q.k===w.k),e=b&&cxBldExtras(b,true);if(e){for(const q of (e.uu?[e.uu]:[]).concat(e.uq||[]))if(q.u===w.u){q.s=t.s;q.d=t.d;}cxUgPut(b,{ug:e.ug,uu:e.uu,uq:e.uq});}}
    else{const e=cxCityExtras(c,true);for(const q of (e.wu?[e.wu]:[]).concat(e.wq||[]))if(q.l===w.l){q.s=t.s;q.d=t.d;}bqWallPut(c,e);}}
  if(!changed)return;
  commit(n);render();
  setTimeout(()=>toast(gone.length?`The Chancery’s clerks could not enter ${gone.length===1?'one work':gone.length+' works'} in the construction ledger (${list(gone.slice(0,3).map(bqWhat))}): ${gone.length===1?'it is':'they are'} out of the queue, with the materials back.`:'The Chancery’s clerks set the construction ledger’s times by the server’s clock.'),0);
});
/* the tick: a queued work finished, or one stranded in a city out of the player's hands, makes a save */
function bqDue(n,now){
  if(!n||n.npc||!Array.isArray(n.cities))return false;
  for(const c of n.cities){for(const b of c.b||[]){if(b&&b.q===1&&b.d<=now)return true;if(b&&b.uq&&(cxBldExtras(b,true).uq||[]).some(q=>q.d<=now))return true;}
    if(c.wq&&(cxCityExtras(c,true).wq||[]).some(q=>q.d<=now))return true;}
  /* (once the map knows, bqStranded: before, this saved at once and the sweep took the work out) */
  try{if(bqStranded(bqWorks(n,now),now).length)return true;}catch(e){}
  return false;
}

/* ── the panel on the Cities page ── */
function bqActiveOf(n,now){
  const out=[];
  for(const w of bqWorks(n,now))if(!w.wait&&w.s<=now)out.push(w);
  for(const c of cityList(n))for(const b of c.b||[]){if(!b||!BUILDINGS[b.k])continue;const e=cxBldExtras(b,true);if(e.tu&&e.tu.s<=now&&e.tu.d>now)out.push({w:'t',cid:c.id,c,b,k:b.k,l:e.tu.l,s:e.tu.s,d:e.tu.d,id:c.id+':'+b.k+':t'});}
  return out;
}
function bqRowName(x){const B=x.k&&BUILDINGS[x.k];return x.w==='w'?'Walls':B?B.n:'';}
function bqKind(x){
  if(x.w==='b')return BUILDINGS[x.k].w?'Wonder':'New building';
  if(x.w==='u')return `<i class="ugb-dot ugb-${CX_UG[x.u-1].c}" aria-hidden="true"></i>${cap1(CX_UG[x.u-1].c)} upgrade · ${x.u-1} → ${x.u}`;
  if(x.w==='t')return `Retool to tier ${TIER_ROMAN[x.l]}`;
  return `Level ${x.l-1} → ${x.l}`;
}
function bqIco(x){return x.w==='w'?'<span class="bq-ico bq-ico-w" aria-hidden="true"></span>':bldIco(x.k,'b-ic-s');}
function bqWhen(t,now){return t<=now?'now':c3When(t);}
function bqRow(x,W,pos,lane,i,ask){
  const now=Date.now(),need=bqNeeds(x,W),deps=bqDeps(x,W),hrs=Math.max(0.1,Math.round((x.d-x.s)/3600e3*10)/10),nm=bqRowName(x);
  const up=i>0&&bqInOrder((()=>{const M=lane.slice();M.splice(i,1);M.splice(i-1,0,x);return M;})()),down=i<lane.length-1&&bqInOrder((()=>{const M=lane.slice();M.splice(i,1);M.splice(i+1,0,x);return M;})());
  const confirm=ask===x.id?`<div class="bq-ask" role="group" aria-label="Take it out of the queue?"><p>${deps.length?`${cap1(list(deps.map(bqWhat)))} ${deps.length===1?'needs':'need'} it, so ${deps.length===1?'it comes':'they come'} out too. `:''}${(()=>{const g=[x,...deps],back=g.reduce((a,w)=>bqCostAdd(a,w.p),{}),sp=bqSpill(S.nation,back,now);return Object.keys(sp).length?`Your stockpile is nearly full: ${esc(costText(sp))} of the ${esc(costText(back))} would not fit.`:`All ${esc(costText(back))} comes back.`;})()}</p><div class="row"><button type="button" class="btn danger small-btn" data-act="bq-drop-yes" data-id="${esc(x.id)}">Take ${deps.length?'them':'it'} out</button><button type="button" class="linkish small" data-act="bq-ask-no">Keep</button></div></div>`:'';
  return `<li class="bq-row" data-bq-id="${esc(x.id)}" draggable="true"><span class="bq-pos" title="Starts ${pos===1?'first':'number '+pos} of the waiting works">#${pos}</span>${bqIco(x)}<span class="bq-main"><span class="bq-nm"><b>${esc(nm)}</b><span class="bq-kind">${bqKind(x)}</span></span><span class="bq-meta">${esc(costText(x.p))} reserved · ${hrs} h · starts ${esc(bqWhen(x.s,now))}, ready ${esc(c3When(x.d))}</span>${need?`<span class="bq-dep">${esc(need)}</span>`:''}${deps.length?`<span class="bq-dep bq-dep-o">${esc(cap1(list(deps.map(bqWhat))))} ${deps.length===1?'waits':'wait'} on it</span>`:''}</span><span class="bq-acts"><button type="button" class="bq-btn" data-act="bq-up" data-id="${esc(x.id)}" aria-label="Move ${esc(bqWhat(x))} earlier"${up?'':' disabled'}>↑</button><button type="button" class="bq-btn" data-act="bq-down" data-id="${esc(x.id)}" aria-label="Move ${esc(bqWhat(x))} later"${down?'':' disabled'}>↓</button><button type="button" class="linkish small" data-act="bq-drop" data-id="${esc(x.id)}" aria-label="Take ${esc(bqWhat(x))} out of the queue">Remove</button></span>${confirm}</li>`;
}
/* the timeline: each city's crews over the coming hours, works as bars (idea 24) */
function bqTimeline(cities,now){
  const all=cities.flatMap(g=>g.works);if(!all.length)return '';
  const end=Math.min(now+7*DAY,Math.max(now+6*3600e3,...all.map(w=>w.d))),span=end-now,pct=t=>clamp((t-now)/span*100,0,100);
  const marks=[0,0.25,0.5,0.75,1].map(f=>now+span*f);
  const lane=(ws,w)=>{const L=ws.filter(x=>(x.w==='t'?'u':x.w)===w);if(!L.length)return '';return `<div class="bq-tl-l"><span class="bq-tl-k">${w==='u'?'Upgrades':bqCrew(w)}</span><span class="bq-tl-t">${L.map(x=>{const a=pct(Math.max(x.s,now)),b=pct(x.d);return `<i class="bq-tl-b bq-tl-${x.w}${x.wait?' wait':''}${x.w==='u'?' ugb-'+CX_UG[x.u-1].c:''}" style="left:${a.toFixed(2)}%;width:${Math.max(0.8,b-a).toFixed(2)}%" title="${esc(bqRowName(x)+(x.w==='u'?', '+CX_UG[x.u-1].c+' upgrade':x.w==='w'?', level '+x.l:'')+': '+bqWhen(x.s,now)+' to '+c3When(x.d))}"></i>`;}).join('')}</span></div>`;};
  return `<div class="bq-tl" role="img" aria-label="Timeline of the works under way and waiting, until ${esc(c3When(end))}"><div class="bq-tl-ax" aria-hidden="true">${marks.map((t,i)=>`<span style="left:${(i*25)}%">${i===0?'Now':esc(span>36*3600e3?fmtDate(t)+' '+fmtTime(t):fmtTime(t))}</span>`).join('')}</div>${cities.map(g=>`<div class="bq-tl-c"><p class="bq-tl-cn">${esc(g.nm)}</p>${['b','u','w'].map(w=>lane(g.works,w)).join('')}</div>`).join('')}</div>`;
}
function bqTlShown(){try{return localStorage.getItem('edictum.bqTl')!=='0';}catch(e){return true;}}
function bqPanel(n,now){
  if(!n||cellOf(n.loc)<0)return '';
  const W=bqWorks(n,now),act=bqActiveOf(n,now),wait=W.filter(w=>w.wait).sort((a,b)=>a.s-b.s),cap=bqCap(now),club=bqClub(now),ask=S.bqAsk;
  const pos=new Map(wait.map((w,i)=>[w.id,i+1])),res=wait.reduce((a,w)=>bqCostAdd(a,w.p),{});
  const head=`<div class="bq-top"><h3 class="bq-h" id="bq-h">Construction Queue · <span class="bq-n${wait.length>=cap?' full':''}">${wait.length} / ${cap}</span></h3>${wait.length?`<span class="bq-res">Reserved: ${esc(costText(res))}</span>`:''}${wait.length?`<span class="bq-tools">${act.length+wait.length?`<button type="button" class="linkish small" data-act="bq-tl" aria-pressed="${bqTlShown()}">${bqTlShown()?'Hide the timeline':'Show the timeline'}</button>`:''}<button type="button" class="linkish small" data-act="bq-clear" aria-expanded="${ask==='*'}">Clear the queue…</button></span>`:''}</div>`;
  if(!W.length&&!act.length)return `<section class="bq bq-empty" id="bq" aria-labelledby="bq-h">${head}<p class="hint">Order a building, an upgrade or a level of walls while that city’s crew is busy and it waits here, paid for, and starts on its own when the crew is free, even while you are away. Up to ${cap} works can wait${club?', a Chancery Club privilege':''}; works under way do not count.</p></section>`;
  let note='';
  if(wait.length>cap)note=`<p class="hint bq-note">You queued ${wait.length} works as a member of the Chancery Club. They all go ahead as planned; you can add again once fewer than ${cap} wait, or take any of them out.</p>`;
  else if(wait.length>=cap&&!club)note=`<p class="hint bq-note">The Chancery’s construction ledger is full. Chancery Club members may schedule up to eight tasks ahead. <button type="button" class="linkish small" data-act="go" data-v="shop">About the Chancery Club</button></p>`;
  else if(wait.length>=cap)note=`<p class="hint bq-note">The ledger is full: ${cap} works wait. The next to start makes room.</p>`;
  const clear=ask==='*'?`<div class="bq-ask" role="group" aria-label="Clear the queue?"><p>Take all ${wait.length} waiting ${wait.length===1?'work':'works'} out of the queue? ${(()=>{const sp=bqSpill(n,res,now);return Object.keys(sp).length?`Your stockpile is nearly full: ${esc(costText(sp))} of the ${esc(costText(res))} would not fit.`:`All ${esc(costText(res))} comes back.`;})()} Works under way carry on.</p><div class="row"><button type="button" class="btn danger small-btn" data-act="bq-clear-yes">Clear the queue</button><button type="button" class="linkish small" data-act="bq-ask-no">Keep it</button></div></div>`:'';
  /* by city: what each crew works on now, then what waits for it */
  const ids=[...new Set(act.concat(wait).map(w=>w.cid))],groups=ids.map(id=>{const c=cityList(n).find(x=>x.id===id);return {id,c,nm:c?cityLabel(n,c):'',works:act.concat(wait).filter(w=>w.cid===id)};});
  const tl=bqTlShown()?bqTimeline(groups,now):'';
  const city=g=>{
    const crews=['b','u','w'].map(w=>{const A=act.filter(x=>x.cid===g.id&&(x.w===w||w==='u'&&x.w==='t')),L=wait.filter(x=>x.cid===g.id&&x.w===w);if(!A.length&&!L.length)return '';
      const now1=A.map(x=>`<p class="bq-now">${bqIco(x)}<span><b>${esc(bqRowName(x))}</b> <span class="bq-kind">${bqKind(x)}</span> <span class="bq-meta">under way · <span data-live="build" data-d="${x.d}">${fmtDur(x.d-now)}</span> left</span></span></p>`).join('')||`<p class="bq-now bq-idle">${L.some(x=>bqNeeds(x,W))?'Waiting for a building to go up':'Free'}</p>`;
      return `<div class="bq-crew"><p class="bq-crew-h">${bqCrew(w)}</p>${now1}${L.length?`<ol class="bq-lane" data-cid="${esc(g.id)}" data-w="${w}" aria-label="${esc(bqCrew(w))} of ${esc(g.nm)}, waiting">${L.map((x,i)=>bqRow(x,W,pos.get(x.id),L,i,ask)).join('')}</ol>`:''}</div>`;}).join('');
    return `<div class="bq-city"><p class="bq-cn"><button type="button" class="linkish" data-act="cx-sel" data-id="${esc(g.id)}">${esc(g.nm)}</button></p>${crews}</div>`;};
  return `<section class="bq" id="bq" aria-labelledby="bq-h">${head}${note}${clear}${tl}<div class="bq-cities">${groups.map(city).join('')}</div>${wait.length?`<p class="hint bq-foot">Each city’s builders, upgrade crew and masons do one work at a time. A waiting work was paid for when ordered and starts on its own; taking it out returns all of it. Drag a work, or use ↑ and ↓, to change the order within its crew.</p>`:''}</section>`;
}
/* a building's upgrades in its row: those waiting, and the offer to queue the next */
function bqUpBits(ct,k,b,now){
  const n=S.nation,W=bqWorks(n,now).filter(w=>w.w==='u'&&w.cid===ct.id&&w.k===k),wait=W.filter(w=>w.wait);
  const P=bqUpPlan(n,ct,ct.rec,k,now,1),busy=!!cxUpBusy(ct.rec,now)||wait.length>0||b.d>now;
  const rows=wait.map(w=>`<span class="cx-lv-q"><i class="ugb-dot ugb-${CX_UG[w.u-1].c}" aria-hidden="true"></i>${cap1(CX_UG[w.u-1].c)} queued: starts ${esc(c3When(w.s))} · <button type="button" class="linkish small" data-act="bq-drop" data-id="${esc(w.id)}">Remove</button></span>`).join('');
  if(P.top>=CX_UG_MAX||P.why==='This building cannot be upgraded.')return rows?`<span class="cx-lv cx-lv-qs">${rows}</span>`:'';
  /* a tier III block takes gold bars and never waits in the queue, so there is no planning the rest up to gold */
  const nx=CX_UG[P.top],left=CX_UG_MAX-P.top,all=left>1&&!(P.gold>0)?bqUpPlan(n,ct,ct.rec,k,now,left):null;
  const off=!!P.why,lab=busy?`Add the ${nx.c} upgrade to the queue`:`Upgrade to ${nx.c}`;
  const offer=busy?`<span class="cx-lv cx-lv-add"><button type="button" class="linkish small" data-act="bq-up-add" data-id="${esc(ct.id)}" data-k="${k}" data-n="1"${off?' disabled':''}><i class="ugb-dot ugb-${nx.c}" aria-hidden="true"></i>${lab}</button> <span class="cx-lv-c">${P.top+1} of ${CX_UG_MAX} · ${esc(costText(P.blocks[0]?P.blocks[0].p:{}))}${P.gold>0?` · ${P.gold} gold`:''} · ${P.blocks[0]?P.blocks[0].h:0} h${P.why&&!P.short?' · '+esc(P.why.split('. ')[0])+'.':''}</span>${all&&!all.why?` <button type="button" class="linkish small" data-act="bq-up-add" data-id="${esc(ct.id)}" data-k="${k}" data-n="${left}">Queue up to gold (${left})</button> <span class="cx-lv-c">${esc(costText(all.cost))}</span>`:''}</span>`
    :all&&!all.why?`<span class="cx-lv cx-lv-add"><button type="button" class="linkish small" data-act="bq-up-add" data-id="${esc(ct.id)}" data-k="${k}" data-n="${left}">Plan all ${left} up to gold</button> <span class="cx-lv-c">the first starts now, the rest wait in the construction queue · ${esc(costText(all.cost))}</span></span>`:'';
  return (rows?`<span class="cx-lv cx-lv-qs">${rows}</span>`:'')+offer;
}
/* the walls in the Defence tab: levels waiting, and the offer to queue the next */
function bqWallBits(ct,now,ok){
  if(!ok)return '';const n=S.nation,W=bqWorks(n,now).filter(w=>w.w==='w'&&w.cid===ct.id),wait=W.filter(w=>w.wait),P=bqWallPlan(n,ct,ct.rec,now,1),act=W.some(w=>!w.wait);
  const rows=wait.map(w=>`<li>Level ${w.l} queued: starts ${esc(c3When(w.s))}, ready ${esc(c3When(w.d))} · <button type="button" class="linkish small" data-act="bq-drop" data-id="${esc(w.id)}">Remove</button></li>`).join('');
  const offer=(act||wait.length)&&P.top<3?`<div class="row cx-wall-b"><button type="button" class="btn ghost" data-act="bq-wall-add" data-id="${esc(ct.id)}"${P.why?' disabled':''}>Add level ${P.top+1} to the queue</button><span class="hint">${esc(costText(P.levels[0]?P.levels[0].p:{}))} · ${P.levels[0]?P.levels[0].h:0} h${P.why&&!P.short?' · '+esc(P.why.split('. ')[0])+'.':''}</span></div>`:'';
  return (rows?`<ul class="cx-parts bq-wq">${rows}</ul>`:'')+offer;
}
/* what stopping a work under way also takes out of the queue, for the question before it */
function bqStopNote(q){
  try{const now=Date.now(),W=bqWorks(S.nation,now);let x=null;
    if(q.a==='ct-cancel')x=W.find(w=>w.w==='b'&&w.cid===q.id&&w.k===q.k);
    else if(q.a==='cx-up-no')x=W.find(w=>w.w==='u'&&w.cid===q.id&&w.k===q.k&&!w.wait);
    else if(q.a==='cx-wall-no')x=W.find(w=>w.w==='w'&&w.cid===q.id&&!w.wait);
    if(!x)return '';const d=bqDeps(x,W);if(!d.length)return '';
    return ` ${cap1(list(d.map(bqWhat)))} ${d.length===1?'waits':'wait'} on it and ${d.length===1?'comes':'come'} out of the queue too, with all ${d.length===1?'its':'their'} materials back (${costText(d.reduce((a,w)=>bqCostAdd(a,w.p),{}))}).`;}catch(e){return '';}
}
/* the works an action stops along with its own: a building's upgrades, an upgrade's blocks above, the walls above */
function bqDepsOf(n,w,cid,k,now){try{const W=bqWorks(n,now),x=W.find(y=>y.w===w&&y.cid===cid&&(w==='w'||y.k===k)&&(w==='b'||!y.wait));return x?bqDeps(x,W):[];}catch(e){return [];}}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="bq-"]');if(!el||!S.nation)return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='bq-drop'){bqDrop(id,false);return;}
  if(a==='bq-drop-yes'){bqDrop(id,true);return;}
  if(a==='bq-ask-no'){S.bqAsk=null;render();return;}
  if(a==='bq-clear'){bqClear(false);return;}
  if(a==='bq-clear-yes'){bqClear(true);return;}
  if(a==='bq-up'||a==='bq-down'){const now=Date.now(),W=bqWorks(S.nation,now),x=W.find(w=>w.id===id);if(!x)return;const L=bqLane(W,x);bqMoveTo(id,L.indexOf(x)+(a==='bq-up'?-1:1));return;}
  if(a==='bq-up-add'){bqUpQueue(id,el.dataset.k,+el.dataset.n||1);return;}
  if(a==='bq-wall-add'){bqWallQueue(id,1);return;}
  if(a==='bq-tl'){try{localStorage.setItem('edictum.bqTl',bqTlShown()?'0':'1');}catch(x){}render();bqFocus('[data-act="bq-tl"]');return;}
});
/* dragging a waiting work within its crew (a mouse; ↑ and ↓ do the same everywhere) */
document.addEventListener('dragstart',e=>{const li=e.target.closest&&e.target.closest('.bq-row[data-bq-id]');if(!li)return;BQS.drag=li.dataset.bqId;li.classList.add('drag');try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',BQS.drag);}catch(x){}});
document.addEventListener('dragend',e=>{const li=e.target.closest&&e.target.closest('.bq-row');if(li)li.classList.remove('drag');BQS.drag=null;document.querySelectorAll('.bq-row.over').forEach(x=>x.classList.remove('over'));});
document.addEventListener('dragover',e=>{if(!BQS.drag)return;const li=e.target.closest&&e.target.closest('.bq-row[data-bq-id]'),from=document.querySelector(`.bq-row[data-bq-id="${CSS.escape(BQS.drag)}"]`);if(!li||!from||li.parentNode!==from.parentNode)return;e.preventDefault();document.querySelectorAll('.bq-row.over').forEach(x=>x!==li&&x.classList.remove('over'));li.classList.add('over');});
document.addEventListener('drop',e=>{if(!BQS.drag)return;const li=e.target.closest&&e.target.closest('.bq-row[data-bq-id]'),id=BQS.drag;BQS.drag=null;if(!li)return;const from=document.querySelector(`.bq-row[data-bq-id="${CSS.escape(id)}"]`);if(!from||li.parentNode!==from.parentNode)return;e.preventDefault();
  const rows=[...li.parentNode.querySelectorAll('.bq-row[data-bq-id]')];bqMoveTo(id,rows.indexOf(li));});
for(const [k,v] of Object.entries({'Construction Queue':'File des travaux','Construction Queue ·':'File des travaux ·','Upgrades':'Améliorations','Take it out':'La retirer','Take them out':'Les retirer','Builders':'Bâtisseurs','Upgrade crew':'Équipe des améliorations','Masons':'Maçons','Free':'Libre','Remove':'Retirer','Clear the queue…':'Vider la file…','Clear the queue':'Vider la file','Keep it':'La garder','Keep':'Garder','Hide the timeline':'Masquer la frise','Show the timeline':'Afficher la frise','Add to queue':'Ajouter à la file','Build now':'Construire','New building':'Nouveau bâtiment','Wonder':'Merveille','About the Chancery Club':'À propos du Club de la Chancellerie','Waiting for a building to go up':'En attente d’un bâtiment','Now':'Maintenant'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.BQ=()=>({BQ_BASE,BQ_CLUB,BQS,bqCap,bqClub,bqWorks,bqWaiting,bqChain,bqDeps,bqNeeds,bqRoomWhy,bqUpPlan,bqUpQueue,bqWallPlan,bqWallQueue,bqDrop,bqClear,bqMoveTo,bqLane,bqInOrder,bqTake,bqPanel,bqDue,bqHeldIds,bqMapReady,bqStranded,BQ_OUT,BQ_OUT_MS,bqStopNote,bqDepsOf,bqUpBits,bqWallBits,bqTimeline,cxBldExtras,cxCityExtras,cxUps,cxWallLv,cxUgPut,bqWallPut});}catch(e){}

/* the page */
const cxOk=(ct,T)=>ct.active&&!(ct.hi>=0&&T.list[ct.hi]&&T.list[ct.hi].id!==myId());
/* five small blocks: filled ones in their colour, the one being fitted striped, the rest empty */
function cxUgBar(g,wip){
  const lab=`${g} of ${CX_UG_MAX} upgrades${g?', '+cxUgWord(g):''}${wip?`; the ${CX_UG[wip-1].c} one is being fitted`:''}`;
  return `<span class="ugb" role="img" aria-label="${lab}" title="${lab}">${CX_UG.map((u,i)=>`<i class="ugb-${u.c}${i<g?' on':i+1===wip?' wip':''}"></i>`).join('')}</span>`;
}
/* the city's claim reach: base from buildings plus the average-upgrade bonus */
function cxReachLine(ct,n){const c=(n&&Array.isArray(n.cities)?n.cities:[]).find(x=>x&&x.id===ct.id);if(!c||!(c.c>=0))return '';
  const tb=reachTierBonus(c),all=cityReach(c);
  return `<p class="hint cx-reach">Claim reach: <b>${all} hexes</b> from ${esc(ct.nm||'this city')}${tb?` (${all-tb} from its buildings, +${tb} for their average upgrade colour)`:''}. Upgrading every building toward gold adds up to 15 more.</p>`;}
function cxUgLegend(){return `<p class="hint cx-ugl">Upgrades: ${CX_UG.map(u=>`<i class="ugb-dot ugb-${u.c}" aria-hidden="true"></i>${u.c}`).join(' ')}. Each adds a little more of what the building does (+${Math.round(CX_UG[0].fx*100)}% for grey, up to +${Math.round(CX_UG[CX_UG_MAX-1].fx*100)}% for gold, so double in all) and costs more than the last. One at a time in each city. A Factory with all five can be retooled to tier II, and then its five upgrades start again.${cityGoldOpen(S.nation)?'':' Your first gold upgrade opens one more city.'} After its gold upgrade a Market Hall or a Central Bank, and a Stock Exchange from the start, can be raised economy level after level, with no top: +${Math.round(EL_FX*100)}% economy each.</p>`;}
function cxLvChip(ct,k){
  if(ct.npc||!ct.rec||!cxUpgradable(k))return '';
  const now=Date.now(),b=(ct.rec.b||[]).find(x=>x.k===k);if(!b||b.d>now)return '';
  const e=cxBldExtras(b,now),tq=cxTier(b,now);return ' '+(tq.t>=2?tierBadge(k,tq):'')+cxUgBar(cxUps(b,now),e.uu&&e.uu.d>now?e.uu.u:0);
}
function cxLvBits(ct,k,mine,now){
  if(!mine||!cxUpgradable(k)||!ct.rec)return '';
  const b=ct.rec.b.find(x=>x.k===k);if(!b||b.d>now)return '';
  const e=cxBldExtras(b,now),qb=typeof bqUpBits==='function'?bqUpBits(ct,k,b,now):'';
  if(e.uu&&e.uu.d>now)return `<span class="cx-lv">Fitting the ${CX_UG[e.uu.u-1].c} upgrade, ${e.uu.u} of ${CX_UG_MAX}: <span data-live="build" data-d="${e.uu.d}">${fmtDur(e.uu.d-now)}</span> left. <button class="linkish small" data-act="cx-up-no" data-id="${esc(ct.id)}" data-k="${k}">Stop</button></span>${qb}`;
  const tb=tierBits(ct,k,b,e,now);if(tb)return tb;
  if(qb&&(cxUpBusy(ct.rec,now)||e.uq&&e.uq.length)&&cxUps(b,now)<CX_UG_MAX)return qb;
  const g=cxUps(b,now);if(g>=CX_UG_MAX)return `<span class="cx-lv">All five upgrades done: ${k==='granary'?'no food spoils at all':nbUgLine(k,g,S.nation.policies)||'it works at double strength'}${k==='housing'?(typeof ct2HsWords==='function'?ct2HsWords(ct,b,now):', and its high-rise flats give the city one more block'):''}.</span>`;
  const U=CX_UG[g],st=stockNow(S.nation,now),q=cxUpQuote(S.nation,ct,k,g+1,cxTier(b,now).t),p=cxUpProblem(S.nation,ct,k,st,now);
  return `<span class="cx-lv"><button class="linkish small" data-act="cx-up" data-id="${esc(ct.id)}" data-k="${k}"${p?' disabled':''}><i class="ugb-dot ugb-${U.c}" aria-hidden="true"></i>Upgrade to ${U.c}</button> <span class="cx-lv-c">${g+1} of ${CX_UG_MAX}, ${U.r} · ${esc(costText(q.cost))}${q.gold>0?' · '+xu3GoldTag(q.gold):''} · ${q.hours} h · ${k==='granary'?esc(granaryLine(g+1).replace(/ instead of .*/,'')):nbUgLine(k,g+1)?esc(nbUgLine(k,g+1,S.nation.policies)):`+${Math.round(U.fx*100)}% of its base effect`}${k==='housing'&&g+1===CX_UG_MAX&&(cxTier(b,now).t<2||(typeof ct2LineOf==='function'&&ct2LineOf(ct,'housing')==='tower'))?' and one more building block':''}${p&&!/^You need/.test(p)?' · '+esc(p):''}</span></span>${p?'':qb}`;
}
function cxCatBar(n,ct){
  const cur=S.cxCat||'all';
  return `<div class="cx-cats">${cxMiniStock(n)}<div class="cx-chips" role="group" aria-label="Filter the building plans">${[['all','All']].concat(BLD_CATS).map(([k,l])=>`<button class="chip-btn${cur===k?' on':''}" data-act="cx-cat" data-k="${k}" aria-pressed="${cur===k}">${l}</button>`).join('')}</div></div><label class="cx-afford"><input type="checkbox" data-act="cx-afford"${S.cxAfford?' checked':''}> Only what I can build now</label>`;
}
function cxStock(n,now){
  const st=stockNow(n,now),rt=stockRates(n),cap=stockCap(n);
  return `<section class="cx-stock" aria-label="Stockpile">${RES.map(r=>`<button type="button" class="cx-stk stk-${r}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="See where it comes from"><span class="cx-stk-l">${resIco(r,'s')}<span class="cx-stk-n">${RES_INFO[r][0]}</span></span><span class="cx-stk-v"><span data-live="stock" data-r="${r}">${fmtStock(st[r])}</span><small> / ${cap}</small></span><span class="bar"><i data-live="stockbar" data-r="${r}" style="width:${Math.min(100,st[r]/cap*100).toFixed(1)}%"></i></span><span class="cx-stk-r">${st[r]>=cap?'Full':rt[r]>0.05?stkGain(rt[r]):'Not growing'}</span></button>`).join('')}</section>`;
}
/* what needs the player in their cities, as [text, tab, city id, kind, the city, the matter / the empty blocks / the
   cities without a mayor]: the Cities page lists it, and the bell (section CA) tells it */
function cxTodoList(T,mine,now,canFound){
  const it=[];
  for(const ct of mine){if(!cxOk(ct,T))continue;for(const w of cxEvWait(ct,now))it.push([`${ct.nm}: ${cxFill(w.ev.t,ct)}`,'ppl',ct.id,'ev',ct,w.ev]);}
  for(const ct of mine){if(!cxOk(ct,T))continue;const b=blkOf(ct,T),u=blkUsed(ct);if(!ct.prog.length&&u<b.n)it.push([`${ct.nm}: ${b.n-u===1?'an empty block':(b.n-u)+' empty blocks'} and idle builders`,'build',ct.id,'blk',ct,b.n-u]);}
  const noMy=mine.filter(c=>cxOk(c,T)&&c.rec&&!cxCityExtras(c.rec).my);if(noMy.length)it.push([noMy.length===1?`${noMy[0].nm} has no mayor`:`${noMy.length} cities have no mayor`,'ppl',noMy[0].id,'my',noMy[0],noMy]);
  if(canFound)it.push(['You can found a new city','new','new','new']);
  return it;
}
function cxTodo(T,mine,now,canFound){
  const it=cxTodoList(T,mine,now,canFound).filter(x=>x[3]!=='ev');
  if(!it.length)return '';
  return `<section class="cx-todo" aria-labelledby="cx-todo-h"><p class="lbl-h" id="cx-todo-h">Needs your attention</p><div class="cx-todo-l">${it.slice(0,6).map(([t,tab,id,k])=>`<button class="chip-btn" data-act="cx-go" data-id="${esc(id)}" data-tab="${tab}" data-k="${k||''}">${esc(t)} →</button>`).join('')}${it.length>6?`<span class="hint">and ${it.length-6} more</span>`:''}</div></section>`;
}
/* The city hex supplies its land terrain; a coast is an independent attribute, so both can be shown. */
function cxTerrain(ct){
  const c=ct&&ct.c,t=Number.isInteger(c)&&c>=0&&c<MAP.T.length?MAP.T[c]:-1;
  if(t<2||t>4)return [];
  const out=[],bi=BIOME[c];if(bi===2)out.push('Forest');else if(bi===4)out.push('Desert');
  if(isCoastal(c))out.push('Coastal');
  out.push(t===4?'Mountain':t===3?'Hills':'Plains');return out.slice(0,2);
}
function cxTerrainHTML(ct){
  const icons={Coastal:'<path d="M2 8c2-2 3 2 5 0s3 2 5 0M2 12c2-2 3 2 5 0s3 2 5 0"/>',Mountain:'<path d="M1 13 5.5 4l2.3 4L10 4l5 9H1Z"/>',Hills:'<path d="M1 13 5 7l3 4 2-3 5 5H1Z"/>',Plains:'<path d="M1 8c3-2 5-2 7 0s4 2 7 0M1 12h14"/>'};
  icons.Forest='<path d="M8 1 3 9h3l-2 3h8l-2-3h3L8 1ZM8 12v3"/>';icons.Desert='<circle cx="12" cy="4" r="2"/><path d="M1 12c3-3 5-3 8 0s4 2 6 0M2 14h12"/>';
  const colors={Forest:'#387d52',Desert:'#b88642',Coastal:'#3b8992',Mountain:'#7b758a',Hills:'#8a8057',Plains:'#77965b'};
  const labels=cxTerrain(ct),a=colors[labels[0]],b=colors[labels[1]||labels[0]];
  if(!labels.length)return '';
  const icon=labels.length===1?icons[labels[0]]:`<g transform="translate(0 2) scale(.66)">${icons[labels[0]]}</g><g transform="translate(6 4) scale(.62)">${icons[labels[1]]}</g>`;
  return `<span class="cx-terrain" style="--terrain-a:color-mix(in srgb,${a} 48%,var(--sheet));--terrain-b:color-mix(in srgb,${b} 48%,var(--sheet))"><svg class="cx-terrain-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>${labels.map(label=>`<span class="cx-terrain-tag">${label}</span>`).join('')}</span>`;
}
function cxItem(ct,T,now,on){
  const b=blkOf(ct,T),u=blkUsed(ct),cur=ct.prog.find(x=>x.s<=now)||ct.prog[0],band=ct.mood!=null&&ct.active?cxBand(ct.mood):null,ev=cxEvDue(ct,now);
  const occ=!ct.active||!cxOk(ct,T)&&ct.fid===myId(),idle=!occ&&ct.fid===myId()&&!ct.prog.length&&u<b.n;
  const up=!occ&&ct.fid===myId()?cxUpNow(ct,now):null;
  const st=occ?'Occupied':cur?`${BUILDINGS[cur.k].n} · ${fmtDur(cur.d-now)}`:ct.fid!==myId()?'Captured':u<b.n?(b.n-u===1?'One empty block':(b.n-u)+' empty blocks'):up?'':'Every block in use';
  /* its blocks in their upgrade colours, and a bar for the building under way (or else for the upgrade) */
  const run=!occ&&cur&&cur.s<=now&&cur.d>now,pct=run?clamp((now-cur.s)/Math.max(1,cur.d-cur.s)*100,0,100):0;
  const blks=cxBlks(ct,b.n,up),upBar=!run&&up?`<span class="bar cx-it-bar cx-it-ubar ugb-${up.c}"><i data-live="buildbar" data-s="${up.s}" data-d="${up.d}" style="width:${clamp((now-up.s)/Math.max(1,up.d-up.s)*100,0,100).toFixed(1)}%"></i></span>`:'';
  return `<button class="cx-item${on?' on':''}${idle?' idle':''}${ct.rec?blkTiCls(ct.rec):''}" data-act="cx-sel" data-id="${esc(ct.id)}" aria-current="${on?'true':'false'}"><span class="cx-it-h">${ct.rec&&ct.fn?ccSVG(ct,'cc-s'):''}<b>${esc(ct.nm)}</b>${ct.rec&&blkTi(ct.rec)?`<span class="u-sr">, ${esc(BLK_TI[blkTi(ct.rec)-1].n)}</span>`:''}${ct.cap?'<span class="chip">Capital</span>':''}${ct.rec&&ct.rec.cq?`<span class="chip" title="Taken from ${esc(ct.rec.cq)}; it does not count against your cities">Captured</span>`:''}${ct.strike?'<span class="chip war">On strike</span>':''}${ev?'<span class="cx-dot" title="A matter waits for you" aria-label="A matter waits for you">!</span>':''}${cxTerrainHTML(ct)}</span><span class="cx-it-s">${ct.active?cpFmt(b.pop)+' people · ':''}${u}/${b.n} blocks${band?` · <span class="cx-mood-t ${band[3]}">${band[1]}</span>`:''}</span>${b.n&&ct.active?`<span class="cx-blks" aria-hidden="true">${blks}</span>`:''}${st||idle?`<span class="cx-it-b">${cur&&!occ?bldIco(cur.k,'b-ic-xs'):''}${st?`<span class="cx-it-st">${esc(st)}</span>`:''}${idle?'<span class="cx-it-idle">Builders idle</span>':''}</span>`:''}${up?`<span class="cx-it-b cx-it-up">${cxUpLine(up,now,true)}</span>`:''}${run?`<span class="bar cx-it-bar"><i data-live="buildbar" data-s="${cur.s}" data-d="${cur.d}" style="width:${pct.toFixed(1)}%"></i></span>`:upBar}</button>`;
}
/* the upgrade, retool or economy level under way in one of the player's cities (each city works on one at a time),
   for the list of cities and the table: its building, start, end, the colour being fitted and its words */
function cxUpNow(ct,now){
  if(!ct||ct.npc||!ct.rec)return null;
  const b=cxUpBusy(ct.rec,now);
  if(b){const e=cxBldExtras(b);if(e.tu&&e.tu.d>now)return {k:b.k,s:e.tu.s,d:e.tu.d,c:'gold',w:'retool to tier '+TIER_ROMAN[e.tu.l]};
    if(e.uu)return {k:b.k,s:e.uu.s,d:e.uu.d,c:CX_UG[e.uu.u-1].c,w:CX_UG[e.uu.u-1].c+' upgrade'};}
  const m=elBusy(ct.rec,now);if(m){const e=elExtras(m);if(e.eu)return {k:m.k,s:e.eu.s,d:e.eu.d,c:'gold',w:'economy level '+e.eu.l};}
  return null;
}
function cxUpLine(up,now,live){
  const left=fmtDur(Math.max(0,up.d-now));
  return `${bldIco(up.k,'b-ic-xs')}<span class="cx-it-st">${esc(BUILDINGS[up.k].n)} · <i class="ugb-dot ugb-${up.c}" aria-hidden="true"></i>${esc(up.w)} · ${live?`<span data-live="build" data-d="${up.d}">${left}</span>`:left}</span>`;
}
/* a city's blocks in their upgrade colours: a striped one for a building under way, and the building being upgraded
   filled in the colour being fitted, with an arrow up */
function cxBlks(ct,n,up){
  let h='',hit=false;
  for(let i=0;i<n;i++){const k=ct.done[i],g=k?(ct.tr&&ct.tr[k]?5:ct.ug?ct.ug[k]|0:0):0,u=!!k&&!!up&&!hit&&up.k===k;if(u)hit=true;
    h+=k?`<i class="on${g?' ug ugb-'+CX_UG[g-1].c:''}${u?' upg':''}">${u?`<b class="ugb-${up.c}"></b>`:''}</i>`:i<ct.done.length+ct.prog.length?'<i class="wip"></i>':'<i></i>';}
  return h;
}
function cxPage(T,CS,mine,held,a,n,st,now){
  cxvInit();
  const mi=T.byId[myId()],lim=maxCities(T,mi),have=cityList(n).filter(c=>!c.cq).length,room=have<lim&&have<MAX_CITIES,canFound=room&&nvxCitySite(T,mi);
  const own=cxJoinSorted(mine),cap=cpSorted(held,T),all=own.concat(cap);
  let sel=S.cityOpen||S.cxSel;if(sel!=='new'&&!all.some(c=>c.id===sel))sel=all[0]?all[0].id:'new';S.cxSel=sel;S.cxTab=cxvTab(S.cxTab);
  let v=S.cxv==='up'||S.cxv==='city'?S.cxv:'all';if(S.cityOpen||S.cxBp)v='city';if(v==='all'&&all.length<2)v='city';S.cxvNow=v;
  const stock=cxStockSlim(n,now),ql=cxQLine(n,now);
  if(v==='up')return `${stock}${ql}${cxUpPage(T,all,n,st,now)}`;
  if(v==='city'){
    const cur=all.find(c=>c.id===sel);
    const detail=sel==='new'||!cur?`<section class="city cx-new" id="cx-new"><p class="eyebrow">Ministry of Works</p><h3 class="city-n">Found a new city</h3>${foundCityForm(T,st)}</section>`:cityCard(cur,T,n,st,now);
    const head=all.length>1?`<div class="cx-rh"><button type="button" class="linkish small" data-act="cx-view" data-v="all">← All cities</button><span class="hint">${all.length} cities</span></div>`:'';
    const listHtml=`${head}${own.map(ct=>cxItem(ct,T,now,ct.id===sel)).join('')}${cap.length?`<p class="lbl-h cx-list-h">Captured</p>${cap.map(ct=>cxItem(ct,T,now,ct.id===sel)).join('')}`:''}<button class="cx-item cx-add${sel==='new'?' on':''}" data-act="cx-sel" data-id="new" aria-current="${sel==='new'?'true':'false'}"><span class="cx-it-h"><b>+ Found a city</b></span><span class="cx-it-s">${canFound?`${lim-have} more allowed`:have>=MAX_CITIES?'Every city founded':room?'No free site: grow your land':cityBonusHint(n)?'After your first building':nextCityWhen(n,myArea(T,mi),true)?`Next at ${nextCityWhen(n,myArea(T,mi),true)}`:'No room for another'}</span></button>`;
    return `${all.length<2?cxInbox(T,mine,n,st,now):''}${stock}${ql}<div class="cx-wrap cx-v-city"><nav class="cx-list" aria-label="Your cities">${listHtml}</nav><div class="cx-main" id="cx-main">${detail}</div></div>${all.length<2?cxTotHTML(T,all,own,n,now,a,lim):''}`;
  }
  return `${cxNeedsLine(T,mine,n,now,canFound,true)}${stock}${ql}${cxInbox(T,mine,n,st,now)}${cxOverviewPage(T,all,own,n,st,now,a,lim,have,canFound,room,mine)}`;
}
function cxPeople(ct,T,n,st,now,ok){
  const m=cxMood(ct,now),band=cxBand(m.v),W=ok?cxEvWait(ct,now):[],my=cxCityExtras(ct.rec).my;
  const mood=`<section class="cx-sec cx-mood"><h4 class="lbl-h">Mood</h4><div class="cx-mood-g">${cxGauge(m.v)}<div><p class="cx-mood-v"><b>${m.v}</b> of 100 ${ct.strike?'<span class="pill down">On strike</span>':`<span class="pill ${band[3]}">${band[1]}</span>`}</p><p class="hint">${ct.strike?`The city has stopped work over the war: its buildings produce nothing until its mood climbs back to ${STRIKE_AT}.`:band[4]}</p></div></div>
    <ul class="cx-parts cx-mparts"><li><span class="cx-mp-t">Every city starts at</span><span class="cx-mp-bar" aria-hidden="true"></span><b>55</b></li>${cxMoodParts(m.parts)}</ul>${cxFxLine(ct,now)}${cxForecast(ct,now,m.v)}</section>`;
  const matter=!ok?'':W.length?W.map((w,i)=>cxEvCard(ct,w,st,now,{id:i?'':'cx-matter'})).join(''):`<section class="cx-sec"><h4 class="lbl-h">Matters</h4><p class="hint">${esc(ct.nm)} brings you a matter ${cxPaceAt(cxPaceOf(ct.fn),now)>1?`about every ${Math.round(2*cxPaceAt(cxPaceOf(ct.fn),now))} days, slower with ${cityList(ct.fn).length} cities`:'about every two days'}. One left for two days is decided by the city council. The next one comes ${c3When(cxEvNext(ct,now))}.</p></section>`;
  let mayor;
  if(my){const fire=S.cxFire===ct.id,L=CX_LETTERS[my.tr],lead=({Thriving:'The city is in fine spirits.',Content:'The city is calm.',Uneasy:'There is grumbling in the market.',Restless:'I will be frank: the people are unhappy.'})[band[1]];
    const wk=Math.floor(now/(7*DAY));
    mayor=`<section class="cx-sec" id="cx-mayor"><h4 class="lbl-h">Mayor</h4><div class="cx-mayor"><div class="cx-my">${cxMayorMed(ct,my,'cx-my-med')}<div class="cx-my-id"><p><b>${esc(my.nm)}</b> <span class="chip">${esc(CX_TRAITS[my.tr][0])}</span></p><p class="hint">${esc(CX_TRAITS[my.tr][1])} In office since ${fmtDate(my.t)}.</p>${ok&&/^[\w-]{1,40}$/.test(ct.id)?`<button type="button" class="linkish small pt-edit-my" id="pt-edit-my-${esc(ct.id)}" data-act="pt-edit" data-v="my-${esc(ct.id)}">Edit portrait</button> <button type="button" class="linkish small" id="cx-ren-${esc(ct.id)}" data-act="ren" data-k="my" data-id="${esc(ct.id)}">Rename</button>`:''}${ok&&S.renK==='my:'+ct.id?renForm('my',ct.id,my.nm,'the mayor'):''}</div></div>
      <figure class="cx-lt"><figcaption class="cx-lt-h">${ct.rec&&ct.fn?ccSVG(ct,'cc-s'):''}<span>The Mayor’s office, ${esc(ct.nm)}</span><span class="cx-lt-d">${fmtDate(Math.max(wk*7*DAY,my.t||0))}</span></figcaption><blockquote class="cx-letter"><p>${esc(lead)} ${esc(L[hash(ct.id+':'+wk)%L.length])}</p><footer>${esc(my.nm)}, Mayor of ${esc(ct.nm)}</footer></blockquote></figure>
      ${ok?(fire?`<div class="row"><span class="hint">Dismiss ${esc(my.nm)}? A new mayor costs ${esc(costText(CX_MAYOR_COST))}.</span><button class="btn danger small-btn" data-act="cx-fire" data-id="${esc(ct.id)}">Dismiss</button><button class="linkish small" data-act="cx-fire-no">Keep</button></div>`:`<button class="linkish small" data-act="cx-fire-ask" data-id="${esc(ct.id)}">Dismiss the mayor…</button>`):''}</div></section>`;}
  else mayor=`<section class="cx-sec" id="cx-mayor"><h4 class="lbl-h">Mayor</h4><p class="hint">${esc(ct.nm)} has no mayor. Appointing one costs ${esc(costText(CX_MAYOR_COST))}, lifts the city’s mood by 3 and brings one trait. New candidates come forward every week.</p>${ok?`<ul class="cx-cands">${cxCands(ct,now).map((c,i)=>`<li class="opt cx-cand">${cxMayorMed(ct,c,'cx-cand-med')}<div class="opt-h"><b>${esc(c.nm)}</b></div><p class="opt-d"><span class="chip">${esc(CX_TRAITS[c.tr][0])}</span> ${esc(CX_TRAITS[c.tr][1])}</p><button class="btn" data-act="cx-mayor" data-id="${esc(ct.id)}" data-i="${i}"${lacking(CX_MAYOR_COST,st).length?' disabled':''}>Appoint</button></li>`).join('')}</ul>`:''}</section>`;
  return matter+mood+mayor+cxChron(ct,now,true);
}
function cxDefence(ct,T,n,st,now,ok){
  const a=cityState(T).agg[ct.hi],e=cxCityExtras(ct.rec,now),lv=cxWallLv(ct.rec,now),my=e.my,parts=['Being a city: +20%'];
  if(a&&a.forts.some(f=>hexDist(f,ct.c)<=3))parts.push('A fortress within three hexes: +30%');
  if(a&&a.wall)parts.push('The Great Wall: +12%');
  if(lv)parts.push(`Walls at level ${lv}: +${Math.round(CX_WALL_CITY*lv*100)}%, and +${Math.round(CX_WALL_NEAR*lv*100)}% for the hexes next to it`);
  if(my&&my.tr==='marshal')parts.push('An old soldier as mayor: +15%');
  if(ct.mood<30)parts.push('A restless city: −10%');
  let wall;
  if(e.wu&&e.wu.d>now)wall=`<p>Building level ${e.wu.l}: <span data-live="build" data-d="${e.wu.d}">${fmtDur(e.wu.d-now)}</span> left. ${ok?`<button class="linkish small" data-act="cx-wall-no" data-id="${esc(ct.id)}">Stop</button>`:''}</p>`;
  else if(lv>=3)wall='<p class="hint">The walls are as high as they go.</p>';
  else{const q=cxWallQuote(n,ct,lv+1),p=cxWallProblem(n,ct,st,now);wall=ok?`<div class="row cx-wall-b"><button class="btn${p?' ghost':''}" data-act="cx-wall" data-id="${esc(ct.id)}"${p?' disabled':''}>${lv?'Raise the walls to level '+(lv+1):'Build walls'}</button><span class="hint">${esc(costText(q.cost))} · ${q.hours} h · +${Math.round(CX_WALL_CITY*100)}% for the city${p&&!/^You need/.test(p)?' · '+esc(p):''}</span>${p&&/^You need/.test(p)?dlShortHTML(q.cost,st):''}</div>`:'';}
  wall+=typeof bqWallBits==='function'?bqWallBits(ct,now,ok):'';
  const tot=Math.round((cxDefTotal(ct,T)-1)*100);
  return `<section class="cx-sec cx-def"><div class="cx-def-g">${cxRings(lv,e.wu&&e.wu.d>now?e.wu.l:0)}<div class="cx-def-w"><h4 class="lbl-h">Walls</h4><p>${lv?`Level ${lv} of 3.`:'No walls yet.'} Each level makes the city 15% harder to take, and the hexes next to it 5%. Walls work for whoever holds the city.</p>${wall}</div></div></section>
  <section class="cx-sec"><h4 class="lbl-h">How hard ${esc(ct.nm)} is to take</h4><p class="cx-def-t"><b>${tot<0?'−':'+'}${Math.abs(tot)}%</b> in all, from the city and its works</p><ul class="cx-parts">${parts.map(t=>`<li><span>${esc(t)}</span></li>`).join('')}</ul><p class="hint">These multiply together. In a battle, the terrain, your laws, your army and your allies count on top.</p></section>
  ${cxProtectCard(ct,'cyberDef',st,ok,now)}${cxProtectCard(ct,'econDef',st,ok,now)}
  ${cxRoads(ct,T,n,st,ok)}`;
}
function cxRoads(ct,T,n,st,ok){
  const hi=T.byId[myId()],CS=cityState(T),routes=(n.infra||[]).filter(r=>r&&(r.a===ct.c||r.b===ct.c||(r.k!=='sea'&&Array.isArray(r.path)&&r.path.includes(ct.c))));
  const rows=routes.map(r=>{const o=CS.byCell.get(r.a===ct.c?r.b:r.a),s=mpRouteStatus(r,T,hi,CS.byCell);const via=r.a!==ct.c&&r.b!==ct.c,nmOf=c=>{const q=CS.byCell.get(c);return q?q.nm:terrName(c);};return `<li><span>${esc((MP_TYPES[r.k]&&MP_TYPES[r.k].n)||'Connection')} ${via?`${esc(nmOf(r.a))} → ${esc(nmOf(r.b))}, passing through`:`to ${esc(o?o.nm:terrName(r.a===ct.c?r.b:r.a))}`}${s==='Under construction'?(t=>t?`<span class="hint cx-soon">${esc(t)}</span>`:'')(mpSoonText(T,hi,CS,r)):''}</span><b class="${s==='Active'?'up':s==='Under construction'?'':'down'}">${esc(s)}${s==='Under construction'?' · '+fmtDur(r.d-Date.now())+' left':''}</b></li>`;}).join('');
  const linked=new Set(routes.map(r=>r.a===ct.c?r.b:r.a));
  const can=pgAvailable(n,'map'),held=CS.all.filter(o=>o!==ct&&o.active&&o.hi===hi),others=held.filter(o=>!linked.has(o.c));
  const offers=!ok?'':!can?'<p class="hint">Roads open once your nation holds three claimed hexes.</p>':mpNetFull(n)?`<p class="err">${esc(MP_FULL_TXT)}</p>`:others.length?`<ul class="cx-roads">${others.map(o=>{const p=mpRoutePreview(T,'road',ct.c,o.c),miss=p.why?[]:lacking(p.cost,st);return `<li><span><b>To ${esc(o.nm)}</b> <span class="hint">${p.why?esc(p.why):`${p.steps} ${p.steps===1?'hex':'hexes'} · ${esc(costText(p.cost))} · ${fmtDur(p.ms)}`}</span>${miss.length?dlShortHTML(p.cost,st):''}</span>${p.why?'':`<button class="btn small-btn${miss.length?' ghost':''}" data-act="cx-road" data-a="${ct.c}" data-b="${o.c}"${miss.length?` disabled title="You need ${esc(list(miss))} more"`:''}>Build road</button>`}</li>`;}).join('')}</ul>`:held.length?'<p class="hint">Every other city you hold is already connected to this one.</p>':`<p class="hint">${esc(ct.nm)} is your only city for now. Once you hold a second one, you can build a road to it from here.</p>`;
  return `<section class="cx-sec" id="cx-roads"><h4 class="lbl-h">Roads</h4><p class="hint">A city on a finished road, at either end or anywhere along it, builds 10% faster, its people are happier (+5 mood), and its land produces more. Routes that share a hex join into one network, and a city on your capital's network is linked to it: +${MP_NET.mood} mood more. Road hexes that no city works yield 10% more. If part of a road is lost, the stretches still joined to an end keep working. Railways and sea lanes are built on the map, under Transport networks.</p>${mpLinkHTML(ct,T)}${rows?`<ul class="cx-parts">${rows}</ul>`:''}${offers}</section>${cxCrossing(ct,T,n,st,ok)}${cxBridges(ct,T,n,st,ok,held)}${cxTunnels(ct,T,n,st,ok,held)}`;
}
/* bridges to the cities across the water, at most MP_BRIDGE hexes away (mpReach: more with a Bridgewrights’ Hall) */
function cxBridges(ct,T,n,st,ok,held){
  if(!ok||!pgAvailable(n,'map')||mpNetFull(n))return '';const hi=T.byId[myId()],R=mpReach(n,'bridge');
  const has=new Set((n.infra||[]).filter(r=>r&&r.k==='bridge'&&(r.a===ct.c||r.b===ct.c)).map(r=>r.a===ct.c?r.b:r.a));
  const near=held.filter(o=>!has.has(o.c)&&hexDist(ct.c,o.c)<=R).map(o=>[o,mpRoutePreview(T,'bridge',ct.c,o.c)]).filter(([,p])=>!p.why);
  const t=MP_TYPES.bridge;
  return `<section class="cx-sec cx-bridges"><h4 class="lbl-h">Bridges</h4><p class="hint">A bridge spans water to another of your cities at most ${R} hexes away. It is costly (${esc(costText(t.cost))} for every hex it spans) and slow to build (${t.mins/60} hours a hex), but both cities gain +${Math.round(t.bonus*100)}% on their land and count as on a road. A bridge works only while you hold both cities and every land hex it touches.</p>${near.length?`<ul class="cx-roads">${near.map(([o,p])=>{const miss=lacking(p.cost,st);return `<li><span><b>To ${esc(o.nm)}</b> <span class="hint">${p.steps} ${p.steps===1?'hex':'hexes'} · ${esc(costText(p.cost))} · ${fmtDur(p.ms)}</span>${miss.length?dlShortHTML(p.cost,st):''}</span><button class="btn small-btn${miss.length?' ghost':''}" data-act="cx-road" data-k="bridge" data-a="${ct.c}" data-b="${o.c}"${miss.length?` disabled title="You need ${esc(list(miss))} more"`:''}>Build bridge</button></li>`;}).join('')}</ul>`:`<p class="hint">No city of yours lies across the water within ${R} hexes${has.size?' that is not bridged already':''}.</p>`}</section>`;
}
/* sea tunnels to the cities across the water, under at most MP_TUNNEL hexes of it (mpReach: more with a Tunnelling Works) */
function cxTunnels(ct,T,n,st,ok,held){
  if(!ok||!pgAvailable(n,'map')||!mpWetBy(ct.c)||mpNetFull(n))return '';const R=mpReach(n,'tunnel');
  const has=new Set((n.infra||[]).filter(r=>r&&r.k==='tunnel'&&(r.a===ct.c||r.b===ct.c)).map(r=>r.a===ct.c?r.b:r.a));
  const near=held.filter(o=>!has.has(o.c)&&hexDist(ct.c,o.c)<=R+1).map(o=>[o,mpRoutePreview(T,'tunnel',ct.c,o.c)]).filter(([,p])=>!p.why);
  const t=MP_TYPES.tunnel;
  return `<section class="cx-sec cx-tunnels"><h4 class="lbl-h">Sea tunnels</h4><p class="hint">A sea tunnel runs under at most ${R} hexes of water to another of your cities, or to any hex of your own shore: no city is needed at the far end. It is very costly (${esc(costText(t.cost))} for every hex it runs) and slow to bore (${t.mins/60} hours a hex), but a city at either end gains +${Math.round(t.bonus*100)}% on its land, the best of any connection, and counts as on a road. It works while you hold the land at both ends, and joins the land it comes from to the land it reaches. A longer one, under up to ${JV_RULES.tunnel} hexes, can be built with another nation as a joint venture, on the Diplomacy page.</p>${near.length?`<ul class="cx-roads">${near.map(([o,p])=>{const miss=lacking(p.cost,st);return `<li><span><b>To ${esc(o.nm)}</b> <span class="hint">${p.steps-1} ${p.steps===2?'hex':'hexes'} under water · ${esc(costText(p.cost))} · ${fmtDur(p.ms)}</span>${miss.length?dlShortHTML(p.cost,st):''}</span><button class="btn small-btn${miss.length?' ghost':''}" data-act="cx-road" data-k="tunnel" data-a="${ct.c}" data-b="${o.c}"${miss.length?` disabled title="You need ${esc(list(miss))} more"`:''}>Bore sea tunnel</button></li>`;}).join('')}</ul>`:`<p class="hint">No city of yours lies across the water within ${R} hexes of it${has.size?' that is not joined by a tunnel already':''}. A tunnel can end on any hex of your shore too: bore one on the Map, under Transport.</p>`}</section>`;
}
function cityCard(ct,T,n,st,now){
  const mine=ct.fid===myId(),holder=ct.hi>=0?T.list[ct.hi]:null,taken=mine&&!!holder&&holder.id!==myId(),occupied=mine&&(!ct.active||taken),ok=mine&&ct.active&&!taken;
  const tabs=[['b','Buildings']].concat(ok?[['ppl','People'],['def','Defence']]:[]).concat([['more','More']]);
  let tab=cxvTab(S.cxTab);if(!tabs.some(t=>t[0]===tab))tab='b';
  const slots=slotsOf(ct),used=ct.done.length+ct.prog.length,band=ct.mood!=null&&ct.active?cxBand(ct.mood):null,my=ct.rec&&cxCityExtras(ct.rec).my,ev=ok&&cxEvDue(ct,now);
  const all=cxOrder(),i=all.findIndex(c=>c.id===ct.id&&c.fid===ct.fid),nb=d=>all[((i<0?0:i)+d+all.length)%all.length];
  const tabBtn=([k,l],j)=>`<button class="stab${tab===k?' on':''}" role="tab" aria-selected="${tab===k}" data-act="cx-tab" data-k="${k}">${l}${k==='ppl'&&ev?' <span class="cx-dot" aria-label="A matter waits">!</span>':''}<span class="cx-k" aria-hidden="true">${j+1}</span></button>`;
  const sw=all.length>1?`<div class="cx-sw"><button type="button" class="cx-pg" data-act="cx-step" data-d="-1" aria-label="The city before: ${esc(nb(-1).nm)}" title="The city before ([)">‹</button><label class="u-sr" for="cx-sw-s">Open a city</label><select class="input cx-sw-s" id="cx-sw-s" data-act="cx-sw">${all.map(c=>`<option value="${esc(c.id)}"${c.id===ct.id?' selected':''}>${esc(c.nm)}${c.fid===myId()&&cxEvDue(c,now)?' •':''}</option>`).join('')}</select><button type="button" class="cx-pg" data-act="cx-step" data-d="1" aria-label="The city after: ${esc(nb(1).nm)}" title="The city after (])">›</button></div>`:'';
  const bar=`<div class="cx-bar"><div class="city-h"><div class="cc-head">${ct.rec&&ct.fn?ccSVG(ct,'cc-h'):''}<div><p class="eyebrow">${ct.cap?'Capital':'City'} · ${esc(cap1(placePhrase(ct.c).replace(/^in the |^on /,'')))}</p><div class="cx-terrain-title"><h3 class="city-n">${esc(ct.nm)}</h3>${cxTerrainHTML(ct)}</div>${cpCardPop(ct,T)}<p class="cx-bar-s">${ct.active&&cpPop(ct,T)>0?`<span><b>${cpFmt(cpPop(ct,T))}</b> people</span>`:''}${band?`<span class="cx-mood-t ${band[3]}" title="Mood ${ct.mood} of 100">${band[1]} · ${ct.mood}</span>`:''}${my?`<span>Mayor ${esc(my.nm)}</span>`:''}${cxPrvChip(ct)}${!mine?`<span>From ${esc(ct.fn.name)}</span>`:''}</p></div></div>${sw}</div><div class="cx-tabrow"><div class="stabs cx-tabs" role="tablist" aria-label="${esc(ct.nm)}">${tabs.map(tabBtn).join('')}</div>${ok?`<button type="button" class="btn small-btn" id="cx-build-b" data-act="ct-open" data-id="${esc(ct.id)}" aria-haspopup="dialog" aria-expanded="${S.cityOpen===ct.id}" title="Build in ${esc(ct.nm)} (B)">Build…</button>`:''}</div></div>`;
  let body;
  if(tab==='ppl')body=cxPeople(ct,T,n,st,now,ok);
  else if(tab==='def')body=cxDefence(ct,T,n,st,now,ok);
  else if(tab==='more')body=cxMoreTab(ct,T,n,now,ok,mine);
  else{
    const end=ct.prog.reduce((m,b)=>Math.max(m,b.d),0),asList=S.cxBv==='list',free=Math.max(0,slots-used);
    const can=ok?cxUpRows(n,now).filter(r=>r.kind==='up'&&r.ct.id===ct.id&&!r.why).length:0;
    const tools=`<div class="cx-btools"><span class="hint">${ct.done.length} ${ct.done.length===1?'building':'buildings'}${ct.prog.length?` · ${ct.prog.length} going up or queued`:''}${ok&&ct.done.some(cxUpgradable)?' '+cxTipBtn('ug','About upgrades'):''}</span><span class="cx-seg" role="group" aria-label="Show the buildings as">${[['tiles','Tiles'],['list','List']].map(([k,l])=>`<button type="button" data-act="cx-bv" data-v="${k}" aria-pressed="${(asList?'list':'tiles')===k}">${l}</button>`).join('')}</span>${ok?`<button type="button" class="btn ghost small-btn" data-act="cx-qnext" data-id="${esc(ct.id)}"${can?'':' disabled'}>Queue next upgrades${can?` (${can})`:''}</button>`:''}</div>${cxTipOn('ug')?cxUgLegend():''}`;
    const empty=ct.active?Array.from({length:Math.min(free,CXV_EMPTY_MAX)},()=>ok?`<li class="cx-tile cx-tile-e"><button type="button" class="cx-tl" data-act="cx-pick" data-id="${esc(ct.id)}" aria-haspopup="dialog"><span class="cx-plus" aria-hidden="true">+</span>Build</button></li>`:'<li class="cx-tile cx-tile-e"><span class="cx-tl">Empty block</span></li>').join('')+(free>CXV_EMPTY_MAX?`<li class="cx-tile cx-tile-e">${ok?`<button type="button" class="cx-tl" data-act="cx-pick" data-id="${esc(ct.id)}" aria-haspopup="dialog">and ${free-CXV_EMPTY_MAX} more empty</button>`:`<span class="cx-tl">and ${free-CXV_EMPTY_MAX} more empty</span>`}</li>`:''):'';
    const blds=asList?`<ul class="blds">${ct.done.map(k=>bldRow(ct,k,ok,now)).join('')}${ct.prog.map(b=>bldRow(ct,b,ok,now)).join('')}${ct.active?blkFreeRow(free):''}</ul>`
      :`<ul class="cx-tiles">${ct.done.map(k=>cxTile(ct,k,null,ok,now,st,T)).join('')}${ct.prog.map(b=>cxTile(ct,b.k,b,ok,now,st,T)).join('')}${empty}</ul>`;
    body=`${tools}${blds}${cxLately(ct,now)}${end>now?`<p class="hint cx-qend">The builders are busy until ${c3Until(end)}${ct.prog.length>1?`, with ${ct.prog.length-1} more waiting in the queue`:''}.</p>`:''}<details class="cx-blkd"><summary>Blocks: ${used} of ${slots} in use, and where more come from</summary>${blkCard(ct,T,used,slots)}</details><div class="row cx-foot"><button class="btn ghost small-btn" data-act="ct-map" data-c="${ct.c}">Show on the map</button></div>`;
  }
  const drw=ok&&S.cityOpen===ct.id?cxPickHTML(ct,n,st,T):S.cxBp?cxBpHTML(ct,T,ok,now):'';
  return `<article class="city cx-detail" id="city-${esc(ct.id)}">${cxSkyHTML(ct)}${bar}
    ${occupied?`<p class="err">Occupied by ${esc(holder?holder.n.name:'an enemy')}. Its buildings now work for them. Win it back to restore them.</p>`:''}
    ${!mine&&ct.active?`<p class="muted">Captured from ${esc(ct.fn.name)}. Its buildings work for you, but only its founder can build here.</p>`:''}
    ${cxGlance(ct,T,ok,now)}
    <div class="cx-body">${body}</div>${drw}
  </article>`;
}
/* ── city crests: each city's own small coat of arms (record field cr: {s,d,t,c,ct}). Without one, a city shows its
   nation's arms with another free charge, picked by the city's id. Charges and Shop shields count only while the
   nation holds them, so every player draws the same crest. ── */
function ccDef(fn,c){
  const a=cz(fn).a||czDefaultArms(fn),h=hash(String(c&&c.id)+':crest'),ch=Object.keys(UNLOCKS).filter(id=>UNLOCKS[id].k==='charge'&&UNLOCKS[id].src==='free'&&id!==a.c);
  return {s:CZ_SH_SHOP[a.s]?'heater':a.s,d:a.d,t:a.t.slice(),c:ch.length?ch[h%ch.length]:a.c,ct:a.ct};
}
function ccShopOk(fn,s){const k=CZ_SH_SHOP[s];if(!k)return true;return fn===S.nation?czMine().has(k):!!(fn&&fn.cz&&Array.isArray(fn.cz.u)&&fn.cz.u.includes(k));}
function ccOf(fn,rec){
  const e=rec&&cxCityExtras(rec).cr;if(!e)return ccDef(fn,rec);
  const a=czTnKeep({s:e.s,d:e.d,t:e.t.slice(),c:e.c,ct:e.ct},id=>czHolds(fn,id,fn&&fn.cz));
  if(a.c&&!czHolds(fn,a.c,fn&&fn.cz))a.c='';
  if(!ccShopOk(fn,a.s))a.s='heater';
  return a;
}
function ccHas(rec){return !!(rec&&cxCityExtras(rec).cr);}
function ccSVG(ct,cls){return `<span class="cc-crest${cls?' '+cls:''}">${czArmsSVG(ccOf(ct.fn,ct.rec),{label:'Crest of '+ct.nm})}</span>`;}
/* the map draws a city's crest beside its name once it has one of its own: SVG to an image, cached by design */
const CC_IMG=new Map();
function ccImg(ct){
  const a=ccOf(ct.fn,ct.rec),k=JSON.stringify(a);let im=CC_IMG.get(k);
  if(!im){if(CC_IMG.size>200)CC_IMG.clear();im=new Image();im.onload=()=>{try{redrawMaps();}catch(e){}};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(czArmsSVG(a,{}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="106" height="126" '));CC_IMG.set(k,im);}
  return im.complete&&im.naturalWidth?im:null;
}
function cxCrest(ct,ok){
  const f=ccOf(ct.fn,ct.rec),own=ccHas(ct.rec),id=esc(ct.id),n=ct.fn,mine=n===S.nation?czMine():new Set(),has=k=>{const u=czU(k);return !!u&&(u.src==='free'||mine.has(k));};
  if(!ok)return `<section class="cx-sec cc-wrap"><figure class="cc-fig">${ccSVG(ct,'cc-big')}<figcaption class="cz-blazon">${esc(czBlazon(f))}</figcaption></figure></section>`;
  const B=(fl,v,inner,label,on)=>`<button type="button" class="prv-t${on?' on':''}" id="cc-${fl}-${esc(String(v||'none').replace(/[^\w-]/g,'_'))}" data-act="cx-cr" data-id="${id}" data-f="${fl}" data-v="${esc(v)}" aria-pressed="${on}" title="${esc(label)}"><span class="prv-tv" aria-hidden="true">${inner}</span><span class="u-sr">${esc(label)}</span></button>`;
  const TI=(fl,cur,lab)=>`<div class="prv-sw" role="group" aria-label="${esc(lab)}">${Object.keys(CZ_TINCT).filter(t=>t===cur||czTnOk(t)).map(t=>`<button type="button" class="sw${cur===t?' on':''}${t==='gilt'?' gilt':t==='pgreen'?' pgreen':t==='nacre'?' nacre':''}" style="--sw:${czTnBg(t)}" id="cc-${fl}-${t}" data-act="cx-cr" data-id="${id}" data-f="${fl}" data-v="${t}" aria-pressed="${cur===t}" aria-label="${esc(lab)}: ${CZ_TINCT[t][0]}" title="${CZ_TINCT[t][0]}"></button>`).join('')}</div>`;
  const ch=Object.keys(UNLOCKS).filter(k=>UNLOCKS[k].k==='charge'&&has(k));
  return `<section class="cx-sec cc-wrap"><figure class="cc-fig">${ccSVG(ct,'cc-big')}<figcaption><span class="lbl">Blazon</span> <span class="cz-blazon">${esc(czBlazon(f))}</span></figcaption>
    <div class="row cc-acts"><button type="button" class="btn ghost small-btn" id="cc-nat" data-act="cx-cr" data-id="${id}" data-f="nat" data-v="1">Copy the nation’s arms</button>${own?`<button type="button" class="btn ghost small-btn" id="cc-reset" data-act="cx-cr" data-id="${id}" data-f="reset" data-v="1">Back to the default</button>`:''}</div></figure>
    <div class="cc-ctl"><p class="hint">${own?`${esc(ct.nm)} flies a crest of its own. It shows on this page, in the city list, and beside the city’s name on the map.`:`${esc(ct.nm)} shows your nation’s arms with a charge of its own. Change anything below to give it a crest of its own, shown beside its name on the map too.`} Free to change.</p>
      <p class="sw-l">Shield</p><div class="prv-tiles prv-ta">${Object.keys(CZ_SHIELDS).filter(s=>s===f.s||(CZ_SH_SHOP[s]?ccShopOk(n,s):czShOk(n,s))).map(s=>B('s',s,czArmsSVG({...f,s,c:''}),CZ_SHIELDS[s],f.s===s)).join('')}</div>
      <p class="sw-l">Division</p><div class="prv-tiles prv-ta">${Object.keys(CZ_DIVS).map(d=>B('d',d,czArmsSVG({...f,d,c:''}),CZ_DIVS[d],f.d===d)).join('')}</div>
      <p class="sw-l">Field</p>${TI('t0',f.t[0],'Field')}${f.d==='plain'?'':`<p class="sw-l">Second tincture</p>${TI('t1',f.t[1],'Second tincture')}`}
      <p class="sw-l">Charge</p><div class="prv-tiles prv-ta">${B('c','','<span class="cz-none">None</span>','No charge',!f.c)}${ch.map(c=>B('c',c,czArmsSVG({...f,d:'plain',c}),UNLOCKS[c].n,f.c===c)).join('')}</div>
      ${f.c?`<p class="sw-l">Tincture of the charge</p>${TI('ct',f.ct,'Tincture of the charge')}`:''}
      <p class="hint">More shields, charges and tinctures are earned in Customise › Arms.</p></div></section>`;
}
function cxCrestEdit(cid,f,v){
  const ct=cxHeld(cid);if(!ct||OBS)return;const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===cid);if(!c)return;
  if(f==='reset'){if(!c.cr)return;delete c.cr;commit(n);render();toast(`${ct.nm} shows the default crest again.`);return;}
  const cur=f==='nat'?(()=>{const a=cz(S.nation).a||czDefaultArms(S.nation);return {s:a.s,d:a.d,t:a.t.slice(),c:a.c,ct:a.ct};})():ccOf(S.nation,c);
  if(f==='s'){if(!czHas(CZ_SHIELDS,v)||!(cur.s===v||(CZ_SH_SHOP[v]?ccShopOk(S.nation,v):czShOk(S.nation,v))))return;cur.s=v;}
  else if(f==='d'&&czHas(CZ_DIVS,v))cur.d=v;else if((f==='t0'||f==='t1'||f==='ct')&&czHas(CZ_TINCT,v)&&!czTnOk(v)&&(f==='ct'?cur.ct:cur.t[+f[1]])!==v){toast('Locked. '+unlockHow(CZ_TN_U[v]));return;}
  else if((f==='t0'||f==='t1')&&czHas(CZ_TINCT,v))cur.t[+f[1]]=v;else if(f==='ct'&&czHas(CZ_TINCT,v))cur.ct=v;
  else if(f==='c'){if(v&&(!czU(v)||UNLOCKS[v].k!=='charge'||czLocked(v))){toast('Locked. '+unlockHow(v));return;}cur.c=v||'';}
  else if(f!=='nat')return;
  const a=czCleanArms(cur,null);if(!a)return;c.cr={s:a.s,d:a.d,t:a.t,c:a.c,ct:a.ct};
  commit(n);render();
}
/* a "Needs your attention" chip lands on the matter itself: the event card, the mayor, the building plans */
const CX_GO_AT={ev:'#cx-matter',my:'#cx-mayor',blk:'.cat-wrap'};
function cxShow(at){if(!at&&!mapxNarrow())return;requestAnimationFrame(()=>{const m=(at&&document.querySelector('#cx-main '+at))||document.getElementById('cx-main');if(!m)return;m.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});if(at&&m.id!=='cx-main'){if(!m.hasAttribute('tabindex'))m.setAttribute('tabindex','-1');try{m.focus({preventScroll:true});}catch{}}});}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
  if(a==='cx-sel'){const was=S.cxvNow;S.cxSel=id;S.cityOpen=null;S.cxTab=cxvTab(S.cxTab);S.cxv='city';S.cxBp=null;S.cxRailC=1;S.cityMsg='';S.confirmDemo=null;S.c3Ren=null;S.c3Ab=null;cxvSave();render();if(was!=='city')cxvTop();else cxShow();cxRailCenter();return;}
  if(a==='cx-go'){S.cxSel=id;S.cityMsg='';S.cxv='city';S.cxBp=null;S.cxRailC=1;S.cityOpen=el.dataset.tab==='build'?id:null;S.cxTab=el.dataset.tab==='build'||el.dataset.tab==='new'?'b':cxvTab(el.dataset.tab);cxvSave();render();cxShow(CX_GO_AT[el.dataset.k]);cxRailCenter();return;}
  if(a==='cx-tab'){S.cxTab=cxvTab(el.dataset.k);S.cityOpen=null;S.cxBp=null;S.cityMsg='';cxvSave();render();return;}
  if(a==='cx-cat'){S.cxCat=el.dataset.k;render();return;}
  if(a==='cx-afford'){S.cxAfford=!!el.checked;render();return;}
  if(a==='cx-up'){cxUpgrade(id,el.dataset.k);return;}
  if(a==='tier-pick'){const key=id+':'+el.dataset.k;S.tierPick=S.tierPick===key?null:key;S.cityMsg='';render();if(S.tierPick)tierFocus(id,el.dataset.k);return;}
  if(a==='tier-go'){tierStart(id,el.dataset.k,el.dataset.ln);return;}
  if(a==='tier-stop'){tierStop(id,el.dataset.k);return;}
  if(a==='cx-up-no'){cxUpCancel(id,el.dataset.k);return;}
  if(a==='cx-protect'){cxProtect(id,el.dataset.k);return;}
  if(a==='cx-wall'){cxWall(id);return;}
  if(a==='cx-wall-no'){cxWallCancel(id);return;}
  if(a==='cx-mayor'){cxAppoint(id,+el.dataset.i);return;}
  if(a==='cx-fire-ask'){S.cxFire=id;render();return;}
  if(a==='cx-fire-no'){S.cxFire=null;render();return;}
  if(a==='cx-fire'){cxDismiss(id);return;}
  if(a==='cx-ev'){cxAnswer(id,+el.dataset.a,+el.dataset.i,el.dataset.k);return;}
  if(a==='cx-nw'){cxNwAnswer(+el.dataset.a,+el.dataset.i,el.dataset.k);return;}
  if(a==='cx-road'){cxBuildRoad(+el.dataset.a,+el.dataset.b,MP_HEXEND(el.dataset.k)?el.dataset.k:'road');return;}
  if(a==='cx-qup'){cxQueueUp(id,el.dataset.k);return;}
  if(a==='cx-cr'){cxCrestEdit(id,el.dataset.f,el.dataset.v);return;}
});


/* ───────── The Moon, round two (20 December 2026): a colony that moves, crates, levels, the build queue, the Colony tab ─────────
   Moving. A colony (or the outpost) packs up and travels to a free site: SP_MV_HEX minutes a tile, SP_MV_OIL oil a tile
   of fuel (halved by a finished Mass Driver or Olympus Spaceport; an outpost moves for nothing), once every SP_MV_CD.
   The record keeps its time (t), so its buildings and claims still count from it, and notes the move in mv
   (spNormMv: left, arrives, from, the trip's start, moves so far, the longest). On leaving:
   - the land is given up (k=''), so every point spent on it comes back (points = earned − tiles claimed);
   - the buildings are packed into crates (cr, with their levels) and unpacked on arrival, free, in SP_UNPACK minutes
     each (a b entry that short: spUnpk); a crate that fits nowhere waits in the hold;
   - the people stand still (spRun): no growth, no points, nothing sent home until the convoy arrives;
   - the new site is the colony's from the moment it left (spLandT): the shared replay lands it there at mv.t. A site
     taken by a record that arrived late sends it to the nearest free tile instead (spDetour), and its owner's next save
     writes that down (the commit hook in 0290).
   A convoy may turn back: the way home takes as long as the way out so far, and burns nothing.
   Levels. A building rises to level II and III (SP_LV_MAX): each level adds half its first effect again (spLvM), for
   SP_UPF times its price, and takes as long as building it. Upgrades sit in u, apart from b, so a page from before
   reads b as it always did. A building keeps working while it is raised.
   Demolishing (1 January 2027): at once, with up to a quarter of the price back in the first two days (spDemolish).
   The queue. SP_SLOTS building crews: an order placed while both are busy starts when one is free (spSlotAt), up to
   SP_QUEUE orders in hand; one that has not started can be called off, for its price back.
   The Colony tab (Space › Colony) shows all of it in one place; on a phone the map's panel splits into tabs. */

const spRom=L=>['','I','II','III'][L]||String(L);
/* the trip from a to b: tiles, game minutes, real ms, oil */
function spMvTrip(B,col,a,b,free){
  const d=spDist(B,a,b),min=d*SP_MV_HEX,half=!free&&!!col&&spShip(B,col).half;
  return {d,min,ms:regMs(min*60e3),oil:free?0:Math.ceil(d*SP_MV_OIL*(half?0.5:1)),half};
}
/* how long until the next move (the trip's start + SP_MV_CD) */
const spMvWait=(m,now)=>m&&m.s?Math.max(0,m.s+regMs(SP_MV_CD)-now):0;
/* where a convoy is: f of the way from a to b, rounded to a tile */
function spMvPos(B,a,b,f){
  f=clamp(f,0,1);const [aq,ar]=spAx(B,a),[bq,br]=spAx(B,b),q=aq+(bq-aq)*f,r=ar+(br-ar)*f,s=-q-r;
  let rq=Math.round(q),rr=Math.round(r);const rs=Math.round(s),dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);
  if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;const c=spOfAx(B,rq,rr);return c>=0?c:a;
}
/* can a colony (index i in the replay, or -2) set down on c: as a landing, on nobody else's land, no other colony near */
function spMvSiteProblem(B,W,c,i){
  if(!(c>=0&&c<B.N))return 'Choose a site on the map.';
  const t=spT(B,c);if(spNoLand(B,t))return B.id==='moon'?(t===3?'A crater rim is no place to set down.':'The mountains are too steep for the convoy.'):'The convoy can’t set down on that ground.';
  const o=W.own[c];if(o>=0)return o===i?'Choose a tile beyond your own land.':`That tile belongs to the ${W.cols[o].op?'outpost':'colony'} of ${W.cols[o].name}.`;
  for(const x of spRing(B,c,SP_GAP)){const k=W.own[x];if(k>=0&&k!==i)return `That is too close to the ${W.cols[k].op?'outpost':'colony'} of ${W.cols[k].name}. Settle more than ${SP_GAP} tiles from any other colony.`;}
  return '';
}
function spMvProblem(B,dest,now){
  now=now||Date.now();const n=S.nation,col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];
  if(!col||!C||!C.ok)return 'Land a colony first.';
  if(spMoving(col,now))return 'Your colony is already on the move.';
  const w=spMvWait(col.mv,now);if(w>0)return `Your colony moved lately: it can pack up again in ${fmtDur(w)}.`;
  if(col.blds.some(b=>b.d>now||(b.u&&b.u.some(x=>x.d>now))))return 'Building work is under way. Let it finish, or call off what has not started, before you pack up.';
  const p=spMvSiteProblem(B,W,dest,C.i);if(p)return p;
  const tr=spMvTrip(B,col,col.c,dest),miss=lacking({oil:tr.oil},stockNow(n,now));if(miss.length)return `The convoy burns ${fmt0(tr.oil)} oil: you need ${list(miss)} more at home.`;
  return '';
}
function spMove(B,dest){
  const now=Date.now(),p=spMvProblem(B,dest,now);if(p){S.spMsg=p;spRefreshPanel();return false;}
  const col=spMyCol(B),C=spWorld(B).byId[myId()],tr=spMvTrip(B,col,col.c,dest);let eb=0;try{eb=spNbBonus(B,C);}catch(e){}
  const r=spRun(col,now,eb),back=col.cells.length-1,n=clone(S.nation),st=stockNow(S.nation,now);st.oil-=tr.oil;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const o=n.sp[B.id],pm=o.mv||{},cr=col.cr.concat(col.blds.map(b=>({k:b.k,l:b.u?spLvAt(b,now):1})));
  o.p=Math.round(r.P*1e12)/1e12;o.e=Math.round(r.E*1000)/1000;o.pa=now;o.c=dest;o.k='';o.b='';delete o.u;if(cr.length)o.cr=spEncCr(cr);else delete o.cr;
  o.mv={t:now,a:now+tr.ms,f:col.c,s:now,n:Math.min(1e4,(pm.n||0)+1),x:Math.max(pm.x||0,tr.d)};
  S.spMsg='';S.spSel={b:B.id,c:dest};commit(n);render();
  toast(`Your colony is packed up and on its way: ${tr.d} tiles, arriving in ${fmtDur(tr.ms)}.${cr.length?` ${cr.length===1?'One building travels':cr.length+' buildings travel'} in crates.`:''}${back>0?` ${back===1?'One expansion point':back+' expansion points'} came back for the land you left.`:''}`);return true;
}
/* turning back: home (the tile it left) takes as long again as the road so far, and burns nothing */
function spMvBackRec(B,o,now){
  const m=o.mv,el=Math.max(0,now-m.t),here=spMvPos(B,m.f,o.c,el/Math.max(1,m.a-m.t));
  o.mv={t:now,a:now+el,f:here,s:m.s,n:m.n,x:m.x,r:1};o.c=m.f;if('k' in o)o.k='';return el;
}
function spMvBack(B){
  const now=Date.now(),n=clone(S.nation);let o=null,op=false;
  if(B.id==='moon'&&n.sp&&n.sp.op&&!n.sp.moon){o=n.sp.op;op=true;}else o=n.sp&&n.sp[B.id];
  if(!o||!o.mv||o.mv.a<=now){S.spMsg='Nothing of yours is on the move.';spRefreshPanel();return false;}
  if(o.mv.r){S.spMsg='The convoy is already on its way back.';spRefreshPanel();return false;}
  const el=spMvBackRec(B,o,now);if(op)spOpReseat(B,o,o.mv.a);
  S.spMsg='';S.spSel={b:B.id,c:o.c};commit(n);render();toast(`The convoy turned back. It is home in ${fmtDur(el)}.`);return true;
}

/* ── the outpost moves too, for nothing: its building goes in a crate and is unpacked on arrival ── */
function spOpReseat(B,op,at){
  if(!op.b)return;const bl=spDecB(B,op.t,op.b)||[];if(!bl.length){op.b='';return;}
  op.b=spEncB([{k:bl[0].k,c:op.c,sm:spMinAt(op,at),dm:SP_UNPACK}]);
}
function spOpMvProblem(n,dest,now){
  now=now||Date.now();const B=SPB.moon,op=n&&n.sp&&n.sp.op;if(!op||(n.sp&&n.sp.moon))return 'You have no outpost.';
  if(op.mv&&op.mv.a>now)return 'Your outpost is already on the move.';
  const w=spMvWait(op.mv,now);if(w>0)return `Your outpost moved lately: it can pack up again in ${fmtDur(w)}.`;
  const b=spOpBld(n);if(b&&b.d>now)return 'Its building is not finished yet.';
  const W=spWorld(B),C=W.byId[myId()],p=spMvSiteProblem(B,W,dest,C&&C.ok?C.i:-2);if(p)return p;
  const t=spT(B,dest),ok=k=>{const D=SP_BLDS.moon[k];return !(D.on&&!D.on.includes(t))&&!(D.no&&D.no.includes(t));};
  if(b?!ok(b.k):!SP_OP_K.some(ok))return b?`Your ${SP_BLDS.moon[b.k].n} can’t work that ground.`:'An outpost needs ground a smelter or an extractor can work.';
  return '';
}
function spOpMove(dest){
  const now=Date.now(),n0=S.nation,p=spOpMvProblem(n0,dest,now);if(p){S.spMsg=p;spRefreshPanel();return false;}
  const B=SPB.moon,n=clone(n0),op=n.sp.op,pm=op.mv||{},tr=spMvTrip(B,null,op.c,dest,true);
  op.mv={t:now,a:now+tr.ms,f:op.c,s:now,n:Math.min(1e4,(pm.n||0)+1),x:Math.max(pm.x||0,tr.d)};op.c=dest;spOpReseat(B,op,op.mv.a);
  S.spMsg='';S.spSel={b:'moon',c:dest};commit(n);render();toast(`Your outpost is packed up and on its way: ${tr.d} tiles, arriving in ${fmtDur(tr.ms)}.`);return true;
}

/* ── crates ── */
function spFitProblem(B,c,k,col,W,C,taken){
  const D=SP_BLDS[B.id][k];if(!D)return 'Unknown building.';if(D.nw)return 'It unpacks once this page has loaded the new version of Edictum.';
  if(W.own[c]!==C.i)return 'Unpack on a tile your colony holds.';
  if(col.blds.some(b=>b.c===c)||(taken&&taken.has(c)))return 'This tile already has a building.';
  const t=spT(B,c),T=B.id==='moon'?SP_MOON_T:SP_MARS_T;
  if(D.on&&!D.on.includes(t))return 'Needs '+list(D.on.map(x=>T[x].toLowerCase()))+'.';if(D.no&&D.no.includes(t))return 'Not on '+T[t].toLowerCase()+'.';
  return '';
}
/* crates onto tiles, the pickiest first: [{i (the crate), c}] */
function spUnpackPlan(B,col,W,C,tiles){
  tiles=tiles||C.held;const taken=new Set(),plan=[],fits=x=>tiles.filter(c=>!spFitProblem(B,c,x.k,col,W,C)).length;
  for(const {x,i} of col.cr.map((x,i)=>({x,i,f:fits(x)})).sort((a,b)=>a.f-b.f||a.i-b.i))
    for(const c of tiles)if(!spFitProblem(B,c,x.k,col,W,C,taken)){plan.push({i,c});taken.add(c);break;}
  return plan;
}
function spUnpackRec(B,o,plan,now){
  const bl=(spDecB(B,o.t,o.b||'')||[]).map(b=>({k:b.k,c:b.c,sm:b.sm,dm:b.dm})),ul=((o.u&&spDecU(B,o.t,o.u))||[]).map(x=>({c:x.c,sm:x.sm,dm:x.dm})),cr=spDecCr(B,o.cr||'')||[],sm=spMinAt(o,now),gone=new Set();
  for(const {i,c} of plan){const x=cr[i];if(!x||gone.has(i))continue;bl.push({k:x.k,c,sm,dm:SP_UNPACK});for(let L=2;L<=x.l;L++)ul.push({c,sm,dm:SP_UNPACK});gone.add(i);}
  o.b=spEncB(bl);if(ul.length)o.u=spEncU(ul);else delete o.u;const left=cr.filter((x,i)=>!gone.has(i));if(left.length)o.cr=spEncCr(left);else delete o.cr;return gone.size;
}
function spUnpack(B,plan){
  const now=Date.now(),col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];if(!col||!C||!C.ok||spMoving(col,now)){S.spMsg='Unpack when your colony has arrived.';spRefreshPanel();return false;}
  plan=plan.filter(p=>col.cr[p.i]&&!spFitProblem(B,p.c,col.cr[p.i].k,col,W,C));if(!plan.length){S.spMsg='No crate fits a free tile of your colony. Claim more land, then unpack.';spRefreshPanel();return false;}
  const n=clone(S.nation),k=spUnpackRec(B,n.sp[B.id],plan,now);S.spMsg='';commit(n);render();
  toast(`${k===1?'One crate is':k+' crates are'} being unpacked on ${B.nm}: ready in ${fmtDur(regMs(SP_UNPACK*60e3))}.`);return true;
}

/* ── levels ── */
function spUpProblem(B,c,col,now){
  now=now||Date.now();if(!col)return 'Land a colony first.';const b=col.blds.find(x=>x.c===c);if(!b)return 'There is no building on this tile.';
  const D=SP_BLDS[B.id][b.k];if(D.nu)return `The ${D.n} has no levels.`;
  if(spMoving(col,now))return 'Your colony is on the move.';
  if(b.d>now)return 'It is not finished yet.';
  if(b.u&&b.u.some(x=>x.d>now))return 'It is already being raised a level.';
  const L=b.u?spLvAt(b,Infinity):1;if(L>=SP_LV_MAX)return 'It is at the highest level.';
  if(spJobs(col,now).length>=SP_QUEUE)return `${SP_QUEUE} jobs are ordered already. Wait for one to finish.`;
  const miss=lacking(spCost(B,b.k,col,L+1),stockNow(S.nation,now));if(miss.length)return 'You need '+list(miss)+' more at home.';
  return '';
}
function spUpgrade(B,c){
  const now=Date.now(),col=spMyCol(B),p=spUpProblem(B,c,col,now);if(p){S.spMsg=p;spRefreshPanel();return false;}
  const b=col.blds.find(x=>x.c===c),L=(b.u?spLvAt(b,Infinity):1)+1,cost=spCost(B,b.k,col,L),hrs=spHours(B,b.k,col),n=clone(S.nation),st=stockNow(S.nation,now);
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const o=n.sp[B.id],ul=((o.u&&spDecU(B,o.t,o.u))||[]).map(x=>({c:x.c,sm:x.sm,dm:x.dm})),s0=spSlotAt(col,now);ul.push({c,sm:spMinAt(o,s0),dm:Math.max(SP_UNPACK+1,Math.ceil(hrs*60))});o.u=spEncU(ul);
  S.spMsg='';commit(n);render();toast(`${SP_BLDS[B.id][b.k].n} to level ${spRom(L)}: ${s0>now+SP_MIN?`it starts in ${fmtDur(s0-now)} and takes`:'ready in'} ${fmtDur(regMs(hrs*3600e3))}.`);return true;
}
/* what a building does at level L, in a few words */
function spLvTxt(B,k,L,tt){
  const D=SP_BLDS[B.id][k],m=spLvM(L),bits=[];
  if(D.cap)bits.push(`room for ${fmt1(((D.capT&&D.capT[tt])||D.cap)*m)} million`);if(D.gr)bits.push(`growth +${(D.gr*m).toFixed(2)} a day`);
  if(D.ep)bits.push(`+${(((D.epT&&D.epT[tt])||D.ep)*m).toFixed(2)} points a day`);if(D.inc)for(const r in D.inc)bits.push(`${resName(r)} +${fmt1(D.inc[r]*m)} a day`);
  return bits.join(', ');
}

/* the orders still waiting (rest: spJobs without the work that went), in their turn, onto the crews again: their new starts
   are written into the lists of buildings (bl) and upgrades (ul) */
function spRequeue(o,rest,bl,ul,now){
  const placed=rest.filter(x=>x.s<=now).map(x=>({d:x.d}));
  for(const x of rest.filter(x=>x.s>now)){const s0=spSlotAt(null,now,placed),sm=Math.min(x.sm,spMinAt(o,s0));placed.push({d:o.t+regMs((sm+x.dm)*SP_MIN)});const e=(x.u?ul:bl).find(y=>y.c===x.c&&y.sm===x.sm&&y.dm===x.dm);if(e)e.sm=sm;}
}
/* ── the queue: calling off an order that has not started gives its price back, and the orders after it move up ── */
function spCancelJob(B,c,up){
  const now=Date.now(),col=spMyCol(B);if(!col)return false;const jobs=spJobs(col,now),j=jobs.find(x=>x.c===c&&!!x.u===!!up&&x.s>now);
  if(!j){S.spMsg='That work has started: it can no longer be called off.';spRefreshPanel();return false;}
  if(SP_BLDS[B.id][j.k].nw){S.spMsg='This building is newer than this page. Call it off once the page has loaded the new version of Edictum.';spRefreshPanel();return false;}
  const b=col.blds.find(x=>x.c===c),cost=spCost(B,j.k,col,up?(b.u?spLvAt(b,Infinity):2):1),n=clone(S.nation),st=stockNow(S.nation,now);
  let lost=false;for(const r of RES)if(cost[r]){const v=stockLimit(n,r,(st[r]||0)+cost[r],st[r]);if(v<(st[r]||0)+cost[r]-1e-6)lost=true;st[r]=v;}n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const o=n.sp[B.id];let bl=(spDecB(B,o.t,o.b||'')||[]).map(x=>({k:x.k,c:x.c,sm:x.sm,dm:x.dm})),ul=((o.u&&spDecU(B,o.t,o.u))||[]).map(x=>({c:x.c,sm:x.sm,dm:x.dm}));
  const same=x=>x.c===j.c&&x.sm===j.sm&&x.dm===j.dm;if(up){const i=ul.findIndex(same);if(i>=0)ul.splice(i,1);}else bl=bl.filter(x=>!same(x));
  spRequeue(o,jobs.filter(x=>x!==j),bl,ul,now);
  o.b=spEncB(bl);if(ul.length)o.u=spEncU(ul);else delete o.u;
  S.spMsg='';commit(n);render();toast(`Called off: ${up?'raising the '+SP_BLDS[B.id][j.k].n:'the '+SP_BLDS[B.id][j.k].n}. Its price is back in your stockpile${lost?', as much as your stores could hold':''}.`);return true;
}

/* ── demolishing (1 January 2027, the owner's rule) ──
   A building on the Moon comes down at once, the outpost's too. Its price comes back by its age: SP_DM_BACK of it the minute
   it is finished (and while it is being built), less by the hour, nothing from SP_DM_H hours on. Each level has its own
   price and its own age. A level ordered but not begun gives its whole price back, as Call off does. What came out of a
   crate brings nothing: the crate does not say how old it was, so an old building would be new again after a move. Prices
   are today's, as with Call off. Mars is left out: the warmth of the planet is counted from its engines. */
const SP_DM_BACK=0.25,SP_DM_H=48;
const spDmShare=(d,now)=>SP_DM_BACK*clamp(1-Math.max(0,now-d)/regMs(SP_DM_H*3600e3),0,1);
/* the colony without the building on tile c: what its price is worked out from (a Mass Driver never halved its own) */
const spDmRest=(col,c)=>Object.assign({},col,{blds:col.blds.filter(x=>x.c!==c)});
/* what demolishing building b gives back at time now: {resource: amount} */
function spDmBack(B,b,col,now){
  const rest=spDmRest(col,b.c),part={},whole={},back={};
  const add=(x,L)=>{const w=x.s>now,f=w?1:x.dm<=SP_UNPACK?0:spDmShare(x.d,now);if(!f)return;const c=spCost(B,b.k,rest,L),o=w?whole:part;for(const r of RES)if(c[r])o[r]=(o[r]||0)+c[r]*f;};
  add(b,1);(b.u||[]).forEach((x,i)=>add(x,i+2));
  for(const r of RES){const v=Math.floor((part[r]||0)+1e-6)+(whole[r]||0);if(v>0)back[r]=v;}
  return back;
}
function spDmProblem(B,c,col,now){
  if(B.id!=='moon')return 'Only buildings on the Moon can be demolished.';if(!col)return 'Land a colony first.';
  if(spMoving(col,now))return `Your ${col.op?'outpost':'colony'} is on the move.`;
  const b=col.blds.find(x=>x.c===c);if(!b)return 'There is no building on this tile.';
  if(SP_BLDS.moon[b.k].nw)return 'This building is newer than this page. Demolish it once the page has loaded the new version of Edictum.';
  if(b.s>now)return 'Work on it has not started: call it off for its whole price.';
  return '';
}
/* the colony's buildings on the Moon, or the outpost's one */
const spDmCol=n=>n&&n.sp&&n.sp.op&&!n.sp.moon?spColony(SPB.moon,spOpCol(n.sp.op)):spMyCol(SPB.moon);
function spDemolish(c){
  const B=SPB.moon,now=Date.now(),n0=S.nation,col=spDmCol(n0),p=spDmProblem(B,c,col,now);S.spDm=null;if(p){S.spMsg=p;S.mcMsg=p;render();return false;}
  const b=col.blds.find(x=>x.c===c),back=spDmBack(B,b,col,now),n=clone(n0),st=stockNow(n0,now);let lost=false;
  for(const r in back){const to=(st[r]||0)+back[r],v=stockLimit(n,r,to,st[r]);if(v<to-1e-6)lost=true;st[r]=v;}n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  if(col.op)n.sp.op.b='';
  else{const o=n.sp.moon;let eb=0;try{eb=spNbBonus(B,spWorld(B).byId[myId()]);}catch(e){}
    /* the people and the points as they are now: what the building did until this minute is theirs */
    const r=spRun(col,now,eb);o.p=Math.round(r.P*1e12)/1e12;o.e=Math.round(r.E*1000)/1000;o.pa=now;
    const bl=(spDecB(B,o.t,o.b||'')||[]).filter(x=>x.c!==c).map(x=>({k:x.k,c:x.c,sm:x.sm,dm:x.dm})),ul=((o.u&&spDecU(B,o.t,o.u))||[]).filter(x=>x.c!==c).map(x=>({c:x.c,sm:x.sm,dm:x.dm}));
    spRequeue(o,spJobs(col,now).filter(x=>x.c!==c),bl,ul,now);o.b=spEncB(bl);if(ul.length)o.u=spEncU(ul);else delete o.u;}
  const got=costText(back);S.spMsg='';S.mcMsg='';commit(n);render();
  toast(`The ${SP_BLDS.moon[b.k].n} on the Moon has been demolished. ${got?`Back in your stockpile: ${got}${lost?', as much as your stores could hold':''}.`:'No materials came back.'}`);return true;
}
/* Demolish under a building, and the question it asks first: what comes back now, and what goes with the building */
function spDmBox(B,b,col,now){
  if(spDmProblem(B,b.c,col,now))return '';
  if(S.spDm!==b.c)return `<p class="sp-dmq"><button type="button" class="linkish small" data-act="sp-dm" data-c="${b.c}">Demolish</button></p>`;
  const D=SP_BLDS.moon[b.k],got=costText(spDmBack(B,b,col,now)),age=now-b.d,end=regMs(SP_DM_H*3600e3),more=[];
  const why=got?b.d>now?`It is not finished, so ${SP_DM_BACK*100}% of its price comes back: ${got}.`
      :b.u?`You get back ${got}: each level by its own age, less by the hour and nothing after ${SP_DM_H} hours.${b.u.some(x=>x.s>now)?' The level that has not started gives its whole price back.':''}`
      :`You get back ${got}. That shrinks by the hour, and is nothing in ${fmtDur(end-age)}.`
    :spUnpk(b)?'No materials come back: it travelled here in a crate.':`No materials come back: it is more than ${SP_DM_H} hours old.`;
  if(!col.op){const K=spState(spDmRest(col,b.c),now).K,P=spPop(col,now);if(P>K&&spState(col,now).K>K+1e-9)more.push(`Your colony will have room for ${fmtPop(K)} and has ${spPeople(P)}: the rest will leave, slowly.`);}
  if(b.k==='sp'&&!(S.nation.sp&&S.nation.sp.mars))more.push('Without a Starport, Mars is closed to you again.');
  return `<div class="sp-dm" role="group" aria-label="Demolish the ${esc(D.n)}"><p><b>Demolish the ${esc(D.n)}?</b> It comes down at once. ${esc(why)}</p>${more.map(x=>`<p class="hint">${esc(x)}</p>`).join('')}<div class="row"><button type="button" class="btn danger small-btn" data-act="sp-dm-go" data-c="${b.c}">Demolish</button><button type="button" class="linkish small" data-act="sp-dm-no">Keep</button></div></div>`;
}

/* ── the site finder: the best free ground near the colony for Helium-3, growth or room ── */
const SP_SF={moon:[['he','Helium-3'],['grow','Growth'],['room','Room']],mars:[['iron','Iron'],['grow','Growth'],['room','Room']]};
function spSiteVal(B,t,kind){
  if(kind==='room')return SP_CAP[B.id][t]||0.1;
  if(B.id==='moon'){if(kind==='he')return t===1?1:t===5?0.8:0;if(kind==='grow')return t===6?2:t===1||t===5?0.4:0;}
  else{if(kind==='iron')return t===2||t===3?1:0;if(kind==='grow')return t===7?2:t===0||t===1||t===6||t===9?0.4:0;}
  return 0;
}
/* the ground within three tiles of c that the colony could claim (free, or its own now) */
function spGround(B,W,c,i){const out=[];for(const x of spRing(B,c,3)){const o=W.own[x];if(o<0||o===i)out.push(x);}return out;}
/* the best site within reach, or -1 (none free) or -2 (none better than where the colony stands) */
function spSuggest(B,kind){
  const col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];if(!col||!C||!C.ok)return -1;
  const [q0,r0]=spAx(B,col.c),R=kind==='grow'?220:150,val=c=>{let v=0;for(const x of spGround(B,W,c,C.i))v+=spSiteVal(B,spT(B,x),kind);return v;},here=val(col.c);let best=-1,bv=-Infinity;
  for(let dr=-R;dr<=R;dr+=3)for(let dq=-R;dq<=R;dq+=3){if(Math.abs(dq+dr)>R)continue;const c=spOfAx(B,q0+dq,r0+dr);if(c<0||W.own[c]>=0||spNoLand(B,spT(B,c)))continue;
    const v=val(c)-0.01*spDist(B,col.c,c);if(v>bv&&!spMvSiteProblem(B,W,c,C.i)){bv=v;best=c;}}
  return best>=0&&bv<=here*1.1+0.5?-2:best;
}
/* how many of the colony's buildings would find a tile among these */
function spCratesFit(B,W,C,col,tiles,all){
  const taken=new Set();let k=0;
  for(const x of all.map(x=>({x,f:tiles.filter(c=>{const D=SP_BLDS[B.id][x.k],t=spT(B,c);return !(D.on&&!D.on.includes(t))&&!(D.no&&D.no.includes(t));}).length})).sort((a,b)=>a.f-b.f))
    for(const c of tiles){if(taken.has(c))continue;const D=SP_BLDS[B.id][x.x.k],t=spT(B,c);if(D.on&&!D.on.includes(t)||D.no&&D.no.includes(t))continue;taken.add(c);k++;break;}
  return k;
}
/* the move, seen from a selected free tile: route, arrival, fuel, the ground around, what fits */
function spMvBox(B,c,W,C,col,now,open){
  const tr=spMvTrip(B,col,col.c,c),g=spGround(B,W,c,C.i),T=B.id==='moon'?SP_MOON_T:SP_MARS_T,cnt={};let room=0;
  for(const x of g){const t=spT(B,x);cnt[t]=(cnt[t]||0)+1;room+=SP_CAP[B.id][t]||0.1;}
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([t,k])=>`${k} ${T[t].toLowerCase()}`);
  const all=col.cr.concat(col.blds.map(b=>({k:b.k,l:b.u?spLvAt(b,now):1}))),fit=all.length?spCratesFit(B,W,C,col,g,all):0,back=col.cells.length-1,p=spMvProblem(B,c,now);
  return `<details class="sp-mv" id="sp-mv"${open||S.spMvOpen?' open':''}><summary>Move your colony here</summary>
    <dl class="sp-mvd"><div><dt>Route</dt><dd>${tr.d} tiles · ${fmtDur(tr.ms)}, arriving ${fmtTime(now+tr.ms)}</dd></div><div><dt>Fuel</dt><dd>${fmt0(tr.oil)} oil${tr.half?' (halved by your '+(B.id==='moon'?'Mass Driver':'Olympus Spaceport')+')':''}</dd></div>
    <div><dt>Ground within 3 tiles</dt><dd>${esc(list(top))}: room for ${fmt1(room)} million</dd></div><div><dt>Crates</dt><dd>${all.length?`${fit} of ${all.length} building${all.length===1?'':'s'} fit nearby`:'nothing to carry'}</dd></div></dl>
    <p class="hint">Your land is given up${back>0?` and its ${back===1?'point comes':back+' points come'} back`:''}; the buildings travel in crates and are unpacked free on arrival, ${SP_UNPACK} minutes each. On the road your people neither grow nor earn points, and nothing is sent home. One move every ${SP_MV_CD/DAY} days.</p>
    ${p?`<p class="err">${esc(p)}</p>`:`<button type="button" class="btn" data-act="sp-mv-go" data-c="${c}">Move the colony here · ${fmt0(tr.oil)} oil</button>`}</details>`;
}
function spOpMvBox(c,now){
  const n=S.nation,op=n.sp.op,B=SPB.moon,tr=spMvTrip(B,null,op.c,c,true),p=spOpMvProblem(n,c,now);
  return `<details class="sp-mv" id="sp-mv" open><summary>Move your outpost here</summary><p class="hint">${tr.d} tiles · ${fmtDur(tr.ms)}, arriving ${fmtTime(now+tr.ms)}. No fuel: the outpost travels light. Its building is unpacked on arrival, ${SP_UNPACK} minutes. One move every ${SP_MV_CD/DAY} days.</p>
    ${p?`<p class="err">${esc(p)}</p>`:`<button type="button" class="btn" data-act="sp-op-mv" data-c="${c}">Move the outpost here</button>`}</details>`;
}
/* the move under way, or when the next may start */
function spMvStatus(B,col,now){
  const m=col.mv;if(!m)return '';
  if(m.a>now){const f=clamp((now-m.t)/Math.max(1,m.a-m.t),0,1);return `<div class="sp-mvs"><p><b>${m.r?'Turning back':'On the move'}</b> <span class="hint">· ${spDist(B,m.f,col.c)} tiles, to a site ${esc(spWhere(B,col.c))}; arriving in <span data-live="sp-left" data-d="${m.a}">${fmtDur(m.a-now)}</span></span></p>
    <span class="bar sp-bar"><i data-live="sp-bar" data-s="${m.t}" data-d="${m.a}" style="width:${(f*100).toFixed(1)}%"></i></span>${m.r?'':'<div class="row sp-row"><button type="button" class="btn ghost small-btn" data-act="sp-mv-back">Turn back</button></div>'}</div>`;}
  const w=spMvWait(m,now);return w>0?`<p class="hint">Your colony can move again in ${fmtDur(w)}.</p>`:'';
}

/* ── a building on its tile: level, what it does, Raise ── */
function spBldInfo(B,b,col,now){
  const D=SP_BLDS[B.id][b.k],L=b.u?spLvAt(b,now):1,La=b.u?spLvAt(b,Infinity):1,tt=spT(B,b.c),p=spUpProblem(B,b.c,col,now);
  let h=`<p><b>${esc(D.n)}</b>${D.nu?'':` <span class="sp-lv" title="Level ${L}">${spRom(L)}</span>`} <span class="hint">· ${b.d<=now?(spUnpk(b)?'unpacked ':'since ')+fmtDate(b.d):b.s>now?'ordered: starts in '+fmtDur(b.s-now)+', when a building crew is free':(spUnpk(b)?'unpacking, ready in ':'ready in ')+fmtDur(b.d-now)}</span></p><p class="hint">${esc(D.d)}</p>`;
  if(D.nu||b.d>now)return h;const now1=spLvTxt(B,b.k,L,tt);if(now1)h+=`<p class="hint">Now: ${esc(now1)}.</p>`;
  if(La>L){const x=b.u.find(y=>y.d>now);h+=`<p class="hint">Rising to level ${spRom(La)}: ${x&&x.s>now?'starts in '+fmtDur(x.s-now):'ready in '+fmtDur((x?x.d:now)-now)}.</p>`;return h;}
  if(L>=SP_LV_MAX)return h+'<p class="hint">At the highest level.</p>';
  const cost=spCost(B,b.k,col,L+1),st=stockNow(S.nation,now),ct=RES.filter(r=>cost[r]).map(r=>`<span class="cost${st[r]+1e-6<cost[r]?' short':''}">${cost[r]} ${resName(r)}</span>`).join('');
  return h+`<div class="sp-up"><p class="opt-d">Level ${spRom(L+1)}: ${esc(spLvTxt(B,b.k,L+1,tt))}. ${spHours(B,b.k,col)} h; it keeps working meanwhile.</p><div class="sp-bf"><span class="opt-c">${ct}</span><button type="button" class="btn small-btn${p?' ghost':''}" data-act="sp-up" data-c="${b.c}"${p?' disabled':''}>Raise to ${spRom(L+1)}</button></div>${p&&!/^You need/.test(p)?`<p class="opt-why">${esc(p)}</p>`:''}</div>`;
}
/* an empty tile of the colony with crates in the hold: which ones it takes */
function spCrateFor(B,c,col,W,C,now){
  if(!col.cr.length||spMoving(col,now))return '';const ok=[],seen=new Set();
  col.cr.forEach((x,i)=>{const key=x.k+x.l;if(seen.has(key)||spFitProblem(B,c,x.k,col,W,C))return;seen.add(key);ok.push(`<li><b>${esc(SP_BLDS[B.id][x.k].n)}</b>${SP_BLDS[B.id][x.k].nu?'':' '+spRom(x.l)}<button type="button" class="btn small-btn" data-act="sp-unpack" data-i="${i}">Unpack here</button></li>`);});
  return `<h4 class="lbl-h">Crates</h4>${ok.length?`<ul class="sp-crl">${ok.join('')}</ul><p class="hint">Free, and ready in ${fmtDur(regMs(SP_UNPACK*60e3))}.</p>`:'<p class="hint">None of your crates fits this ground.</p>'}`;
}
/* the building work in hand, with Call off for what has not started */
function spQueueHTML(B,col,now,short){
  const jobs=spJobs(col,now),un=col.blds.filter(b=>spUnpk(b)&&b.d>now);if(!jobs.length&&!un.length)return '';
  const row=(nm,s,d,act)=>`<li${act?' class="sp-jw"':''}><span>${nm}</span><span class="hint">${s>now?'starts in '+fmtDur(s-now):fmtDur(d-now)}</span><span class="bar"><i data-live="sp-bar" data-s="${s}" data-d="${d}" style="width:${clamp((now-s)/(d-s)*100,0,100).toFixed(1)}%"></i></span>${act}</li>`;
  const li=jobs.map(j=>{const D=SP_BLDS[B.id][j.k],b=col.blds.find(x=>x.c===j.c),L=j.u&&b&&b.u?1+b.u.filter(x=>x.d<=j.d).length:0;
    return row(esc(D.n)+(j.u?' → '+spRom(L):''),j.s,j.d,j.s>now?`<button type="button" class="linkish small" data-act="sp-cancel" data-c="${j.c}" data-u="${j.u}">Call off</button>`:'');}).concat(un.map(b=>row('Unpacking: '+esc(SP_BLDS[B.id][b.k].n),b.s,b.d,'')));
  return `<h4 class="lbl-h">Under way</h4><ul class="sp-prog sp-jobs">${li.join('')}</ul>${short?'':`<p class="hint">${SP_SLOTS} building crews work at once; further orders wait their turn, up to ${SP_QUEUE} in all. An order that has not started can be called off for its price back.</p>`}`;
}
function spCrateHTML(B,col,W,C,now,short){
  if(!col.cr.length)return '';const k={};for(const x of col.cr){const key=x.k+x.l;k[key]=(k[key]||0)+1;}
  const names=Object.entries(k).map(([key,v])=>`${esc(SP_BLDS[B.id][key.slice(0,2)].n)}${SP_BLDS[B.id][key.slice(0,2)].nu?'':' '+spRom(+key[2])}${v>1?' × '+v:''}`).join(' · ');
  if(spMoving(col,now))return `<h4 class="lbl-h">In the crates</h4><p class="sp-bl">${names}</p>`;
  const plan=spUnpackPlan(B,col,W,C);
  return `<h4 class="lbl-h">In the crates</h4><p class="sp-bl">${names}</p>${plan.length?`<div class="row sp-row"><button type="button" class="btn small-btn" data-act="sp-unpack-all">Unpack ${plan.length===col.cr.length?(plan.length===1?'it':'all '+plan.length):plan.length+' that fit'}</button></div>`:''}<p class="hint">${plan.length<col.cr.length?`${col.cr.length-plan.length===1?'One crate finds':col.cr.length-plan.length+' crates find'} no free tile that suits ${col.cr.length-plan.length===1?'it':'them'}: claim more land, and ${col.cr.length-plan.length===1?'it waits':'they wait'} in the hold till then. `:''}${short?'':'Unpacking is free and takes '+fmtDur(regMs(SP_UNPACK*60e3))+'.'}</p>`;
}

/* ── the panel on a phone: Tile · Build · Colony ── */
function spPtabs(B,sel,msg,top,tile,build,rest){
  const cur=S.spPt||(sel>=0?'tile':'col'),sec=(k,h)=>`<div class="sp-pt${cur===k?' on':''}" data-spt="${k}">${h}</div>`;
  const bar=`<div class="sp-ptabs" role="tablist" aria-label="The panel">${[['tile','Tile'],['build','Build'],['col','Colony']].map(([k,l])=>`<button type="button" role="tab" class="sp-ptab${cur===k?' on':''}" aria-selected="${cur===k}" data-act="sp-pt" data-t="${k}">${l}</button>`).join('')}</div>`;
  return bar+msg+sec('col',top)+sec('tile',tile)+sec('build',build)+sec('col',rest);
}

/* ── Space › Colony ── */
function spColTab(B,now){
  now=now||Date.now();const n=S.nation,col=spMyCol(B),W=spWorld(B),C=W.byId[myId()],msg=S.spMsg?`<p class="err">${esc(S.spMsg)}</p>`:'';
  if(!col||!C||!C.ok){
    if(B.id==='moon'&&n.sp&&n.sp.op&&!n.sp.moon){const m=n.sp.op.mv;return `<div class="sp-col">${msg}<h3 class="sp-ph">Your outpost</h3>${spOpBody(n,now)}${m&&m.a>now?'':'<p class="hint">To move it, select a free tile on the map and choose Move your outpost here: it travels for nothing.</p>'}</div>`;}
    return `<div class="sp-col"><p class="hint">You have no colony on ${esc(B.nm)} yet. <button type="button" class="linkish" data-act="sp-sub" data-s="map">Open the map</button></p></div>`;}
  const r=spRun(col,now,spNbBonus(B,C)),st=spState(col,now),pts=Math.max(0,Math.floor(r.E+1e-9)-(col.cells.length-1)),mv=spMoving(col,now);
  const rows=col.blds.slice().sort((a,b)=>SP_CODES[B.id].indexOf(a.k)-SP_CODES[B.id].indexOf(b.k)||a.c-b.c).map(b=>{const D=SP_BLDS[B.id][b.k],L=b.u?spLvAt(b,now):1,La=b.u?spLvAt(b,Infinity):1,p=spUpProblem(B,b.c,col,now),tt=spT(B,b.c);
    const dm=spDmBox(B,b,col,now),ask=S.spDm===b.c&&!!dm,act=D.nu||b.d>now?'':La>L?`<span class="hint">rising to ${spRom(La)} →</span>`:L>=SP_LV_MAX?'<span class="hint">highest</span>':`<button type="button" class="btn small-btn${p?' ghost':''}" data-act="sp-up" data-c="${b.c}"${p?` disabled title="${esc(p)}"`:''}>Raise to ${spRom(L+1)} · ${esc(costText(spCost(B,b.k,col,L+1)))}</button>`;
    return `<tr><td><b>${esc(D.n)}</b></td><td>${D.nu?'—':spRom(L)}</td><td><button type="button" class="linkish small" data-act="sp-colgo" data-c="${b.c}">${esc(spTName(B,b.c))}</button></td><td class="hint">${b.d>now?(spUnpk(b)?'unpacking, ':'')+'ready in '+fmtDur(b.d-now):esc(spLvTxt(B,b.k,L,tt)||D.d)}</td><td>${act}${ask?'':dm}</td></tr>${ask?`<tr class="sp-dmr"><td colspan="5">${dm}</td></tr>`:''}`;}).join('');
  const sf=SP_SF[B.id].map(([k,l])=>`<button type="button" class="btn ghost small-btn" data-act="sp-sf" data-k="${k}"${mv||spMvWait(col.mv,now)>0?' disabled':''}>${l}</button>`).join('');
  return `<div class="sp-col">${msg}
    <div class="sp-colh"><h3 class="sp-ph">${esc(col.nm||'Unnamed colony')}</h3><p class="hint">${esc(spWhere(B,col.c))} · ${col.cells.length} of ${SP_TILES} tiles · ${spPeople(r.P)}, room for ${fmtPop(st.K)} · ${pts} expansion point${pts===1?'':'s'} to spend</p>${spMvStatus(B,col,now)}</div>
    ${spQueueHTML(B,col,now,false)||'<h4 class="lbl-h">Under way</h4><p class="hint">Nothing is being built. Select an empty tile of your colony on the map to build there.</p>'}
    ${spCrateHTML(B,col,W,C,now,false)}
    <h4 class="lbl-h">Buildings</h4>${rows?`<div class="tbl-wrap"><table class="sp-ctbl"><thead><tr><th>Building</th><th>Level</th><th>Tile</th><th>Does</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><p class="hint">Each level adds half a building’s first effect again: level II does 150%, level III 200%. Raising it costs ${SP_UPF[2]}× and ${SP_UPF[3]}× its price and takes as long as building it; it keeps working meanwhile.</p>`:'<p class="hint">No buildings yet.</p>'}
    <h4 class="lbl-h">Move the colony</h4><p class="hint">Pack everything up and settle somewhere better: ${SP_MV_HEX} minutes and ${SP_MV_OIL} oil a tile${spShip(B,col).half?' (the oil halved by your '+(B.id==='moon'?'Mass Driver':'Olympus Spaceport')+')':''}, once every ${SP_MV_CD/DAY} days. Select any free tile on the map to see the route, the fuel and the ground there, or let your surveyors suggest a site:</p>
    <div class="row sp-row sp-sf">${sf}</div>
    <p class="hint"><button type="button" class="linkish small" data-act="sp-sub" data-s="map">Open the map</button></p></div>`;
}

/* ── the map: the road a convoy takes and where it is on it; levels as dots under a building ── */
function spPips(g,x,y,u,L,P){if(L<2)return;g.fillStyle=P.stamp;for(let k=0;k<L;k++){g.beginPath();g.arc(x+(k-(L-1)/2)*u*0.34,y+u*0.98,u*0.12,0,Math.PI*2);g.fill();}}
function spMvMarks(g,B,W,P,s,x0,y0,x1,y1){
  const now=Date.now();
  for(const C of W.cols){const m=C.colony&&C.colony.mv;if(!C.ok||!m||m.a<=now)continue;const to=C.held[0];if(!(to>=0))continue;
    const ax=spX(B,m.f),ay=spY(B,m.f),bx=spX(B,to),by=spY(B,to);if(Math.max(ax,bx)<x0-40||Math.min(ax,bx)>x1+40||Math.max(ay,by)<y0-40||Math.min(ay,by)>y1+40)continue;
    const f=clamp((now-m.t)/Math.max(1,m.a-m.t),0,1),cx=ax+(bx-ax)*f,cy=ay+(by-ay)*f;
    g.save();g.setLineDash([6/s,5/s]);g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.strokeStyle=C.me?P.stamp:P.ink;g.globalAlpha=0.75;g.lineWidth=1.8/s;g.stroke();g.restore();
    const u=Math.max(HEX_R*0.9,7/s);g.globalAlpha=1;g.beginPath();g.arc(cx,cy,u*0.8,0,Math.PI*2);g.fillStyle=P.sheet;g.fill();g.lineWidth=1.4/s;g.strokeStyle=C.me?P.stamp:P.ink;g.stroke();
    spIcon(g,'crate',cx,cy,u*0.9);g.lineWidth=1.1/s;g.stroke();}
}

/* ── the bell: an expansion point ready to spend (the moment the latest came in) ── */
function spPointBell(n,now,since){
  const out=[];if(!n||!n.sp)return out;
  for(const id of ['moon','mars']){const B=SPB[id],col=spColony(B,n.sp[id],n.sp.tf);if(!col||spMoving(col,now)||col.cells.length>=SP_TILES)continue;
    const st=spState(col,now),r=spRun(col,now),pts=Math.floor(r.E+1e-9)-(col.cells.length-1);if(pts<1)continue;
    const rate=st.ep+SP_EPP*Math.log2(1+r.P/0.01),t=Math.floor((now-(r.E-Math.floor(r.E))/Math.max(0.01,rate)*DAY)/60e3)*60e3;
    if(t>=since&&t<=now)out.push({t,k:'space',kl:'Space',txt:`${pts===1?'An expansion point is':pts+' expansion points are'} ready on ${B.nm}: claim the land around your colony.`,go:'space'});}
  return out;
}
/* the countdown to a convoy's arrival */
setInterval(()=>{if(S.view!=='space'||document.hidden)return;const now=Date.now();document.querySelectorAll('[data-live="sp-left"]').forEach(el=>{el.textContent=fmtDur(Math.max(0,+el.dataset.d-now));});},5000);

/* ── honours ── */
achDef('exp','sp-moon-move','b','Nomads of the Moon','Pack up your colony or your outpost and move it to a new site on the Moon.',1,x=>{if(x.npc)return 0;const sp=x.n.sp;return achYes(!!sp&&!!((sp.moon&&sp.moon.mv)||(sp.op&&sp.op.mv)));},{fm:'bool'});
achDef('exp','sp-moon-haul','s','The Long Haul','Move a colony or an outpost 300 tiles or more in one go.',1,x=>{if(x.npc)return 0;const sp=x.n.sp;return achYes(!!sp&&['moon','mars','op'].some(k=>sp[k]&&sp[k].mv&&sp[k].mv.x>=300));},{fm:'bool'});

window.addEventListener('edictum:saved',e=>{const v=e&&e.detail&&e.detail.sp;if(v)try{spTakeBack(v);}catch(x){console.error('colony',x);}});

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(!/^sp-/.test(a))return;let B;try{B=spBodyNow();}catch(_){return;}
  if(a==='sp-mv-go'){spMove(B,+el.dataset.c);return;}
  if(a==='sp-op-mv'){spOpMove(+el.dataset.c);return;}
  if(a==='sp-mv-back'){spMvBack(B);return;}
  if(a==='sp-up'){spUpgrade(B,+el.dataset.c);return;}
  if(a==='sp-cancel'){spCancelJob(B,+el.dataset.c,el.dataset.u==='1');return;}
  if(a==='sp-dm'||a==='sp-dm-no'){S.spDm=a==='sp-dm'?+el.dataset.c:null;S.spMsg='';render();return;}
  if(a==='sp-dm-go'){spDemolish(+el.dataset.c);return;}
  if(a==='sp-unpack'&&S.spSel){spUnpack(B,[{i:+el.dataset.i,c:S.spSel.c}]);return;}
  if(a==='sp-unpack-all'){const col=spMyCol(B),W=spWorld(B),C=W.byId[myId()];if(col&&C&&C.ok)spUnpack(B,spUnpackPlan(B,col,W,C));return;}
  if(a==='sp-pt'){S.spPt=el.dataset.t;spRefreshPanel();return;}
  if(a==='sp-sb-go'&&el.dataset.pt){S.spPt=el.dataset.pt;spRefreshPanel();const p=document.getElementById('sp-panel');if(p)requestAnimationFrame(()=>p.scrollIntoView({block:'start'}));return;}
  if(a==='sp-colgo'){const c=+el.dataset.c;S.spSel={b:B.id,c};S.spPt='tile';spSubSet(B.id,'map');if(B.id==='moon')try{spLayerSet('cols');}catch(_){}spGoto(B,c,12);render();return;}
  if(a==='sp-sf'){el.disabled=true;el.textContent='Searching…';const k=el.dataset.k;setTimeout(()=>{const c=spSuggest(B,k);
    if(c<0){S.spMsg=c===-2?`Your colony already stands on the best ground for that within reach.`:'Your surveyors found no free site within reach. Try another kind.';render();return;}
    S.spSel={b:B.id,c};S.spPt='tile';S.spMvOpen=1;S.spMsg='';spSubSet(B.id,'map');if(B.id==='moon')try{spLayerSet('cols');}catch(_){}spGoto(B,c,10);render();S.spMvOpen=0;
    requestAnimationFrame(()=>{const x=document.getElementById('sp-mv');if(x)x.scrollIntoView({block:'nearest'});});},30);return;}
});

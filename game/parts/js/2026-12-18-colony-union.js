/* ───────── colonies joined to the homeland: Dominions and incorporation (18 December 2026) ─────────
   Asked by the owner on 18 December 2026, after a player (valoria, Mistral Sea) could not join colonies on the same
   continent to the homeland. A colony claims only within LND_RULES.colReach of where it landed and round its cities, so
   the last hexes between the two lands lay out of every reach and the colony stayed a colony however near it grew; and
   merging the provinces changed nothing, as divisions only divide the land up. The owner's picks (docs/colony-union.md):

   - A ladder (6): Colony → Dominion → part of the homeland. A colony with a city of its own may become a Dominion, once,
     for LND_UNION.dm days of its upkeep: it governs itself, keeps its type's bonus, and costs LND_UNION.dmUp of its
     upkeep to keep.
   - Incorporation (5; after LND_UNION.wait, four days a Dominion, where fourteen were first suggested): a Dominion on the
     same land as the capital, or within SEA_LINK hexes of water of the homeland's land (the strait a province merge
     allows), becomes part of the homeland for LND_UNION.inc days of its upkeep. Its upkeep and its type's bonus end, its
     colony slot is free, an attack from it counts as from home, and its Overseas Territory takes a homeland name
     (lndProvinceHome, lndHomeAt). Two ways (7): a referendum (a day's vote, its odds from approval and the land; after a
     No, LND_UNION.again before the next) or a decree (at once, LND_UNION.md mandate and LND_UNION.decFx). The last step
     is called "part of the homeland" (incorporated), not "province": the provinces are the nation's divisions already.
   - The edict (7): The Question of {COLONY}, once, when the first Dominion may join: a referendum, a decree, or not yet.
   - A link (8): a finished bridge or sea tunnel of the nation's own between a colony's land and the homeland's joins
     them as land does (lnuLinks). Roads and railways run over the nation's own land only (mpLandPath), so a road
     between the two means the land is joined already.
   - The union (10): once for each colony that stood apart (C.ap, marked by the tick), when it becomes part of the
     homeland by any way: a history line, the Dispatch, the One Nation achievement, and LND_UNION.gift land credits for
     the first LND_UNION.giftMax.
   - Merging (12): a division's panel says, for each colony in it, that merging divisions does not join it to the
     homeland, and opens the step the colony is ready for.
   A colony joined to the homeland (any way, by land too) still opens its city (lndCityCols); since this build one with
   a city of its own also still counts towards the colony slots (lndSlots), so joining it frees its slot. ── */
const LND_UNION={dm:5,dmUp:0.5,wait:4*DAY,inc:3,vote:DAY,again:4*DAY,md:4,decFx:{civil:-1},odds:{base:30,ap:0.5,land:10,min:20,max:90},gift:5,giftMax:6,min:10};
const LNU_HOW={land:'by land',link:'by a bridge or sea tunnel',inc:'by incorporation'},LNU_ED='lnd-union';
/* how long a Dominion of this nation waits before it may join the homeland: LND_UNION.wait, less what its research takes off */
function lnuWait(n){return Math.max(0,LND_UNION.wait-(rsFxN(n).ld||0)*HOUR_MS);}
/* a decree's price in mandate, kept out of the Government page's list (as the space agency's and the press office's are) */
Object.defineProperty(MD_COST,'union',{value:LND_UNION.md,enumerable:false,writable:true,configurable:true});
const LNU={busy:false};

/* ── the colony's record: dm, a Dominion since; inc, part of the homeland since, ih how ('ref' a referendum, 'dec' a
   decree, 'ed' the edict); rf, a referendum under way since, rp its odds (per cent, fixed when it began); rfx, when the
   last referendum said No; ap, it once stood apart from the homeland; un, its union celebrated then, uh how ('land',
   'link' or 'inc') ── */
lndCleanC=(f=>function(e){
  const o=f.apply(this,arguments);if(!o||!e)return o;
  const at=v=>Number.isFinite(v)&&v>=o.t;
  if(at(e.dm))o.dm=e.dm;
  if(at(e.inc)){o.inc=e.inc;if(['ref','dec','ed'].includes(e.ih))o.ih=e.ih;}
  else if(at(e.rf)){o.rf=e.rf;o.rp=clamp(Math.round(+e.rp)||0,0,100);}
  if(at(e.rfx))o.rfx=e.rfx;
  if(e.ap===1)o.ap=1;
  if(at(e.un)){o.un=e.un;if(LNU_HOW[e.uh])o.uh=e.uh;}
  return o;
})(lndCleanC);

/* ── what joins a colony to the homeland besides land ── */
/* the nation's finished bridges and sea tunnels in this region with both ends held (and a bridge's span not across
   another nation's land): [a, b, id] */
function lnuLinks(T,i,n,now){
  const out=[];
  for(const r of Array.isArray(n&&n.infra)?n.infra:[]){
    if(!r||(r.k!=='bridge'&&r.k!=='tunnel')||!(r.d<=now)||!Array.isArray(r.path))continue;
    if(typeof REG!=='undefined'&&REG&&r.reg&&r.reg!==REG.id)continue;
    if(T.owner[r.a]!==i||T.owner[r.b]!==i)continue;
    if(r.k==='bridge'&&r.path.some((c,j)=>j>0&&j<r.path.length-1&&MAP.T[c]>=2&&T.owner[c]!==i))continue;
    out.push([r.a,r.b,r.id]);
  }
  return out;
}
/* the homeland's patches (hp): the capital's, an incorporated colony's, and any linked to one of those by a bridge or a
   sea tunnel. A colony whose land lies in one is joined (how 'inc' or 'link'); its hexes are the homeland's (byCell
   drops them, so the war counts an attack from them as from home). Each joined colony keeps a city of its own for the
   slots: its own, or (joined by land) one founded since it landed within its reach of the landing hex */
function lnuGeo(T,i,v,L,n){
  const P=v.P,home=v.home;if(!P||home===undefined)return v;
  const lp=K=>T.owner[K.col.c]===i?P.get(K.col.c):undefined;
  const pats=K=>{const s=new Set(),p0=lp(K);if(p0!==undefined)s.add(p0);for(const c of K.cells){const p=P.get(c);if(p!==undefined)s.add(p);}return s;};
  const hp=new Set([home]);
  for(const K of v.cols)if(K.col.inc&&!K.joined&&!K.lost)for(const p of pats(K))hp.add(p);
  for(let grew=true;grew;){grew=false;for(const [a,b] of L){const pa=P.get(a),pb=P.get(b);if(pa===undefined||pb===undefined||hp.has(pa)===hp.has(pb))continue;hp.add(hp.has(pa)?pb:pa);grew=true;}}
  const byCell=new Map(v.byCell),cities=cityList(n).filter(ct=>ct&&lndCell(ct.c)&&T.owner[ct.c]===i);
  const near=C=>cities.find(ct=>hexDist(ct.c,C.c)<=lndReachOf(n)&&!(ct.t<C.t))||null;
  const cols=v.cols.map(K=>{
    if(K.joined)return {...K,how:'land',city:K.city||near(K.col)};
    if(K.lost)return K;
    const p0=lp(K),inH=p0!==undefined?hp.has(p0):[...pats(K)].some(p=>hp.has(p));
    if(!inH)return K;
    for(const c of K.cells)if(byCell.get(c)===K.k)byCell.delete(c);
    return {...K,cells:[],joined:true,how:K.col.inc?'inc':'link',city:K.city||near(K.col)};
  });
  return {...v,cols,byCell,hp};
}
const LNU_MEMO=new WeakMap();
lndGeo=(f=>function(T,i){
  const v=f.apply(this,arguments);if(!v)return v;
  try{
    const x=T.list[i],n=x&&x.n,L=x&&!x.npc?lnuLinks(T,i,n,Date.now()):[];
    const key=lndCols(n).map(C=>C.id+(C.inc?'+':'')).join(',')+'|'+L.map(l=>l[2]).join(',');
    const hit=LNU_MEMO.get(v);if(hit&&hit.key===key)return hit.out;
    const out=lnuGeo(T,i,v,L,n);LNU_MEMO.set(v,{key,out});return out;
  }catch(e){return v;}
})(lndGeo);
/* is hex c part of the homeland: 'land' (the capital's own land), 'inc' or 'link' (a colony joined that way), or '' */
function lndHomeAt(T,mi,c){
  try{const G=lndGeo(T,mi);if(!G||!G.P||!G.hp)return '';const p=G.P.get(c);if(p===undefined||!G.hp.has(p))return '';if(p===G.home)return 'land';
    const K=G.cols.find(K=>K.joined&&K.how&&K.how!=='land'&&G.P.get(K.col.c)===p);return K?K.how:'link';}catch(e){return '';}
}
/* the slots: one, and one more for each colony held with a city of its own, joined to the homeland or not, up to six */
lndSlots=(f=>function(G){return G&&Array.isArray(G.cols)?Math.min(LND_RULES.slots,1+G.cols.filter(K=>!K.lost&&K.city).length):f.apply(this,arguments);})(lndSlots);
/* a Dominion's upkeep; lnuUpFull, a colony's in full, prices the steps */
const lnuUpFull=lndUpkeepOf;
lndUpkeepOf=(f=>function(K,n){const o=f.apply(this,arguments);if(K&&K.col&&K.col.dm)for(const r in o)o[r]*=LND_UNION.dmUp;return o;})(lndUpkeepOf);
function lnuCost(K,days){const o={};for(const [r,v] of Object.entries(lnuUpFull(K)))o[r]=Math.max(LND_UNION.min,Math.ceil(v*days));return o;}

/* ── when a colony may take each step ── */
const lnuNm=K=>(K&&K.col&&K.col.nm)||'The colony';
const lnuDays=ms=>{const d=Math.round(ms/DAY);return d===1?'a day':d+' days';};
/* where colony K lies from the homeland: 'land' (the capital's landmass), 'sea' (a strait of up to SEA_LINK hexes of
   water from the homeland's land, as two divisions may be merged across), or '' (too far across the sea) */
function lnuWhere(T,i,K){
  const x=T.list[i];if(!x||!K)return '';
  const k1=MAP.comp[K.col.c],k0=MAP.comp[x.cap];if(k1>=0&&k1===k0)return 'land';
  try{const G=lndGeo(T,i),L=seaLinks(T,i);if(!G||!G.P)return '';const hp=G.hp||new Set([G.home]);
    for(const c of K.cells){const s=L.get(c);if(s)for(const w of s)if(hp.has(G.P.get(w)))return 'sea';}}catch(e){}
  return '';
}
function lnuDmWhy(K){
  if(!K||K.joined||K.lost)return 'That colony is no longer a colony.';
  if(K.col.dm)return `${lnuNm(K)} is a Dominion already.`;
  if(!K.city)return `${lnuNm(K)} needs a city of its own first. Found one there, and it can govern itself as a Dominion.`;
  return '';
}
function lnuIncWhy(T,i,K,now){
  if(!K||K.joined||K.lost)return 'That colony is no longer a colony.';
  const nm=lnuNm(K),C=K.col;
  if(!C.dm)return `${nm} must be a Dominion first.`;
  const wt=lnuWait(T.list[i]&&T.list[i].n),at=C.dm+wt;
  if(at>now)return `${nm} became a Dominion at ${fmtTime(C.dm)}${dayTail(C.dm,now)}. After ${lnuDays(wt)} as a Dominion it may join the homeland: from ${fmtTime(at)}${dayTail(at,now)}.`;
  if(C.rf){const e=C.rf+LND_UNION.vote;return `The colonists of ${nm} are voting on it now. The result comes at ${fmtTime(e)}${dayTail(e,now)}.`;}
  if(!lnuWhere(T,i,K))return `${nm} lies too far across the sea. Only a Dominion on the same land as your capital, or within ${SEA_LINK} hexes of water of your homeland, can join it, so ${nm} stays a Dominion.`;
  return '';
}
function lnuVoteWhy(T,i,K,now){
  const w=lnuIncWhy(T,i,K,now);if(w)return w;const C=K.col;
  if(C.rfx&&C.rfx+LND_UNION.again>now){const at=C.rfx+LND_UNION.again;return `The colonists of ${lnuNm(K)} voted No at ${fmtTime(C.rfx)}${dayTail(C.rfx,now)}. Another referendum may be held from ${fmtTime(at)}${dayTail(at,now)}; a decree needs no vote.`;}
  return '';
}
/* a referendum's odds of a Yes, in per cent: from the government's approval, more on the capital's own land */
function lnuOdds(n,T,i,K){const O=LND_UNION.odds;let a=50;try{a=govApproval(n.s);}catch(e){a=50;}if(!Number.isFinite(a))a=50;return clamp(Math.round(O.base+O.ap*a+(lnuWhere(T,i,K)==='land'?O.land:0)),O.min,O.max);}
/* the colonists' answer, fixed when the vote began: no second roll from a reload */
const lnuYes=C=>!!C&&C.rf>0&&hash('lnu:'+C.id+':'+C.rf)%100<(C.rp|0);

/* ── the steps, on the record n ── */
function lnuPay(n,cost,now,st){for(const r of RES)st[r]=num0(st[r])-(cost[r]||0);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}
const lnuCr=k=>k===1?'One land credit comes with it.':k+' land credits come with it.';
/* the union, once for each colony: the history, the tally, and land credits for the first few */
function lnuUnionInto(n,c,uh,now){
  if(!c||c.un)return 0;c.un=now;c.uh=LNU_HOW[uh]?uh:'land';
  n.log=Array.isArray(n.log)?n.log:[];
  n.log.unshift({t:now,k:'lndun',a:lndStr(c.nm||'',30),b:c.uh==='inc'?(c.ih||'dec'):c.uh,fx:landName(c.c),c:c.c});n.log=n.log.slice(0,60);
  let got=0;if(tallyOf(n,'lnd:un')<LND_UNION.giftMax){try{got=addBonusCredits(n,LND_UNION.gift)||0;}catch(e){got=0;}}
  lndBump(n,'lnd:un');return got;
}
function lnuIncInto(n,c,ih,now){c.inc=now;c.ih=ih;delete c.rf;delete c.rp;return lnuUnionInto(n,c,'inc',now);}
/* the colony of id as the land holds it now */
function lnuFind(id){const T=territory(),mi=T.byId[myId()];if(mi===undefined)return {T};const G=lndGeo(T,mi);return {T,mi,G,K:G&&G.cols.find(K=>K.col.id===id)};}
function lnuStop(msg){S.lndMsg=msg;updateMapPanel();toast(msg);return false;}
function lnuDominion(id){
  if(!S.nation||OBS||(typeof PV!=='undefined'&&PV))return false;
  const now=Date.now(),{T,mi,K}=lnuFind(id),why=lnuDmWhy(K);if(why)return lnuStop(why);
  const nm=lnuNm(K),cost=lnuCost(K,LND_UNION.dm),st=stockNow(S.nation,now),miss=lacking(cost,st);
  if(miss.length)return lnuStop(`Making ${nm} a Dominion costs ${costText(cost)}. You need ${list(miss)} more.`);
  const n=clone(S.nation);lnuPay(n,cost,now,st);
  n.cln=lndCols(n).map(x=>x.id===id?{...x,dm:now}:x);
  n.log.unshift({t:now,k:'lnddm',a:lndStr(nm,30),fx:landName(K.col.c),c:K.col.c});n.log=n.log.slice(0,60);lndBump(n,'lnd:dm');
  S.lndMsg='';commit(n);render();
  toast(`${nm} is a Dominion now: it governs itself, keeps its ${LND_TY[K.col.ty]}’s bonus and costs half as much to keep. ${lnuWhere(T,mi,K)?`After ${lnuDays(lnuWait(S.nation))} it may join your homeland.`:'It lies too far across the sea to join your homeland.'}`);
  return true;
}
function lnuVote(id){
  if(!S.nation||OBS||(typeof PV!=='undefined'&&PV))return false;
  const now=Date.now(),{T,mi,K}=lnuFind(id),why=K?lnuVoteWhy(T,mi,K,now):'That colony is no longer a colony.';if(why)return lnuStop(why);
  const nm=lnuNm(K),cost=lnuCost(K,LND_UNION.inc),st=stockNow(S.nation,now),miss=lacking(cost,st);
  if(miss.length)return lnuStop(`A referendum in ${nm} costs ${costText(cost)}. You need ${list(miss)} more.`);
  const p=lnuOdds(S.nation,T,mi,K),n=clone(S.nation);lnuPay(n,cost,now,st);
  n.cln=lndCols(n).map(x=>{if(x.id!==id)return x;const y={...x,rf:now,rp:p};delete y.rfx;return y;});
  n.log.unshift({t:now,k:'lndrf',a:lndStr(nm,30),b:String(p),fx:landName(K.col.c),c:K.col.c});n.log=n.log.slice(0,60);
  S.lndMsg='';commit(n);render();
  const e=now+LND_UNION.vote;toast(`The colonists of ${nm} are voting on joining the homeland, about ${p}% likely Yes. The result comes at ${fmtTime(e)}${dayTail(e,now)}.`);
  return true;
}
function lnuDecree(id){
  if(!S.nation||OBS||(typeof PV!=='undefined'&&PV))return false;
  const now=Date.now(),{T,mi,K}=lnuFind(id),why=K?lnuIncWhy(T,mi,K,now):'That colony is no longer a colony.';if(why)return lnuStop(why);
  if(!mdOk(S.nation,'union',now))return lnuStop(mdShort(S.nation,'union',now));
  const nm=lnuNm(K),cost=lnuCost(K,LND_UNION.inc),st=stockNow(S.nation,now),miss=lacking(cost,st);
  if(miss.length)return lnuStop(`Incorporating ${nm} costs ${costText(cost)}. You need ${list(miss)} more.`);
  const n=clone(S.nation);lnuPay(n,cost,now,st);gvDecree(n);mdSpend(n,'union',now);applyEffects(n,LND_UNION.decFx);
  const got=lnuIncInto(n,lndCols(n).find(x=>x.id===id),'dec',now);
  S.lndMsg='';commit(n);render();
  toast(`${nm} is part of the homeland now, by decree.${got?' '+lnuCr(got):''}`);
  return true;
}

/* ── each tick: a referendum's result, colonies marked as apart, and the union ── */
function lnuTick(now){
  const n0=S.nation;if(!n0||OBS||!lndCols(n0).length)return false;
  try{if(landWait())return false;}catch(e){}
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return false;const G=lndGeo(T,mi);if(!G)return false;
  /* a referendum whose day is over: Yes, part of the homeland; No, a Dominion still; a colony lost or joined meanwhile,
     the vote lapses */
  const R=lndCols(n0).find(C=>C.rf>0&&!C.inc&&C.rf+LND_UNION.vote<=now);
  if(R){
    const K=G.cols.find(K=>K.col.id===R.id),n=clone(n0),c=lndCols(n).find(x=>x.id===R.id),nm=c.nm||'The colony',open=!!K&&!K.joined&&!K.lost&&!!lnuWhere(T,mi,K);
    if(open&&lnuYes(R)){const got=lnuIncInto(n,c,'ref',now);commit(n);render();toast(`The colonists of ${nm} voted Yes: ${nm} is part of the homeland now.${got?' '+lnuCr(got):''}`);return true;}
    delete c.rf;delete c.rp;
    if(open){c.rfx=now;n.log.unshift({t:now,k:'lndrn',a:lndStr(nm,30),fx:landName(c.c),c:c.c});n.log=n.log.slice(0,60);commit(n);render();
      toast(`The colonists of ${nm} voted No: it stays a Dominion. Another referendum may be held in ${lnuDays(LND_UNION.again)}, or a decree makes it part of the homeland.`);}
    else commit(n);
    return true;
  }
  /* colonies apart from the homeland, marked once (only a colony that stood apart is celebrated when it joins) */
  const A=G.cols.filter(K=>!K.joined&&!K.lost&&K.cells.length&&!K.col.ap);
  if(A.length){const n=clone(n0),ids=new Set(A.map(K=>K.col.id));for(const c of lndCols(n))if(ids.has(c.id))c.ap=1;commit(n);return true;}
  /* the union: a colony that stood apart, joined to the homeland now by land, a bridge or a tunnel (incorporation is
     celebrated as it is done) */
  const U=G.cols.find(K=>K.joined&&!K.lost&&K.col.ap&&!K.col.un);
  if(U){const n=clone(n0),c=lndCols(n).find(x=>x.id===U.col.id),nm=c.nm||'The colony',how=U.how||'land',got=lnuUnionInto(n,c,how,now);
    commit(n);render();toast(`${nm} is part of the homeland now, joined ${LNU_HOW[how]}.${got?' '+lnuCr(got):''}`);return true;}
  return false;
}
lndTick=(f=>async function(now){
  const r=await f.apply(this,arguments);if(r||LNU.busy)return r;
  LNU.busy=true;try{return lnuTick(now||Date.now());}catch(e){return false;}finally{LNU.busy=false;}
})(lndTick);

/* ── where it shows: a button beside "Change its type" in the three places a colony is listed, and its form in the
   Landing parties tool (lndPanelHTML) ── */
function lnuBtn(K){
  if(!K||K.joined||K.lost||OBS)return '';const C=K.col;
  return `<button type="button" class="linkish lnu-b" data-act="lnu-open" data-id="${esc(C.id)}">${C.dm?(C.rf?'The referendum…':'Incorporate it…'):'Make it a Dominion…'}</button> `;
}
cleBtn=(f=>function(K){return lnuBtn(K)+f.apply(this,arguments);})(cleBtn);
const lnuUpT=o=>Object.entries(o).filter(([,v])=>v>=0.05).map(([r,v])=>fmt1(v)+' '+r).join(', ');
function lnuForm(G,now){
  const K=G&&G.cols.find(x=>x.col.id===S.lnuId);if(!K||K.lost){S.lnuId=null;return '';}
  let T,mi;try{T=territory();mi=T.byId[myId()];}catch(e){return '';}if(mi===undefined)return '';
  const n=S.nation,C=K.col,cn=esc(lnuNm(K)),step=K.joined?2:C.dm?1:0,close=`<div class="row"><button type="button" class="linkish" data-act="lnu-x">Close</button></div>`;
  const ladder=`<ol class="lnu-steps">${['Colony','Dominion','Part of the homeland'].map((t,j)=>`<li class="${j<step?'done':j===step?'on':''}"${j===step?' aria-current="step"':''}>${t}</li>`).join('')}</ol>`;
  const li=F=>`<ul class="lnd-facts">${F.map(t=>`<li>${t}</li>`).join('')}</ul>`;
  let head,body;
  if(K.joined){
    head=`<p><b>${cn}</b> is ${esc(lndJoinWord(K))}${C.inc?`, since ${esc(fmtTime(C.inc)+dayTail(C.inc,now))}`:''}.</p>`;
    body=li(['It costs nothing to keep, and your army attacks from its land as from home.','It still opens its city for your nation, and with a city of its own it still counts towards your colony slots, so a new landing party may sail.'])+close;
  }else if(!C.dm){
    head=`<p><b>${cn}</b>, a ${esc(LND_TY[C.ty])} of ${K.cells.length} ${K.cells.length===1?'hex':'hexes'}, ${C.d} hexes across the sea: a colony.</p>`;
    const why=lnuDmWhy(K);
    if(why)body=`<p class="err">${esc(why)}</p>`+close;
    else{const cost=lnuCost(K,LND_UNION.dm),then=lndUpkeepOf({...K,col:{...C,dm:1}}),far=!lnuWhere(T,mi,K);
      body=`<p class="lnu-way"><b>Make it a Dominion.</b> ${cn} governs itself, in your nation’s name.</p>`+li([`Costs ${esc(costText(cost))}, once: ${LND_UNION.dm} days of its upkeep.`,`Keeping it then costs ${esc(lnuUpT(then))} a day, half of ${esc(lnuUpT(lndUpkeepOf(K)))} now.`,`It stays a ${esc(LND_TY[C.ty])}: ${esc(LND_TY_D[C.ty])}.`,far?`It lies too far across the sea to join your homeland later, so it would stay a Dominion: only one on your capital’s land, or within ${SEA_LINK} hexes of water of your homeland, may join it.`:`After ${lnuDays(lnuWait(S.nation))} as a Dominion it may join your homeland.`])
        +`<div class="row"><button type="button" class="btn" data-act="lnu-dm" data-id="${esc(C.id)}">Make ${cn} a Dominion</button><button type="button" class="linkish" data-act="lnu-x">Not now</button></div>`;}
  }else{
    head=`<p><b>${cn}</b>, a ${esc(LND_TY[C.ty])} of ${K.cells.length} ${K.cells.length===1?'hex':'hexes'}: a Dominion since ${esc(fmtTime(C.dm)+dayTail(C.dm,now))}.</p>`;
    if(C.rf){const e=C.rf+LND_UNION.vote;body=`<p>The colonists of ${cn} are voting on joining the homeland, about ${C.rp|0}% likely Yes. The result comes at ${esc(fmtTime(e)+dayTail(e,now))}.</p>`+close;}
    else{const why=lnuIncWhy(T,mi,K,now);
      if(why)body=`<p class="err">${esc(why)}</p>`+close;
      else{const cost=lnuCost(K,LND_UNION.inc),odds=lnuOdds(n,T,mi,K),vw=lnuVoteWhy(T,mi,K,now),md=mdCost(n,'union'),mdOkNow=mdOk(n,'union',now),land=lnuWhere(T,mi,K)==='land',gift=tallyOf(n,'lnd:un')<LND_UNION.giftMax;
        body=`<p class="lnu-way"><b>Make it part of the homeland.</b></p>`+li([`Its upkeep ends, and so does its ${esc(LND_TY[C.ty])}’s bonus.`,'Your army attacks from its land as from home, at full strength.','Its colony slot is free for a new landing party; the city it opened stays yours.','Its Overseas Territory, if it has one, takes a homeland name.',gift?`${LND_UNION.gift} land credits come with it.`:'',`It costs ${esc(costText(cost))} either way: ${LND_UNION.inc} days of its upkeep.`].filter(Boolean))
          +`<div class="lnu-opt"><p><b>Hold a referendum.</b> The colonists vote for a day: about ${odds}% likely Yes, from your government’s approval${land?' and the land it shares with your capital':''}. After a No, another may be held in ${lnuDays(LND_UNION.again)}.</p>${vw?`<p class="hint">${esc(vw)}</p>`:`<div class="row"><button type="button" class="btn" data-act="lnu-vote" data-id="${esc(C.id)}">Hold a referendum</button></div>`}</div>`
          +`<div class="lnu-opt"><p><b>Pass it by decree.</b> At once, for ${md} mandate; civil rights −${Math.abs(LND_UNION.decFx.civil)}.</p>${mdOkNow?`<div class="row"><button type="button" class="btn" data-act="lnu-dec" data-id="${esc(C.id)}">Incorporate ${cn} by decree</button></div>`:`<p class="hint">${esc(mdShort(n,'union',now))}</p>`}</div>`+close;}}
  }
  return `<div class="lnd-plan lnu-form" id="lnu-form"><p class="eyebrow">Colony, Dominion, homeland</p>${head}${ladder}${body}</div>`;
}
/* open the form: the Map, its Landing parties tool, the colony in view; one form at a time */
function lnuOpen(id){
  const C=lndCols(S.nation).find(x=>x.id===id);if(!C)return;
  S.lnuId=id;S.lndRt=null;S.cleId=null;S.lndSel=null;S.lndMsg='';S.mapTarget=null;S.mpMode='land';S.mprView='';S.mprTab='hex';
  try{mprSet('mode','land');mprSet('view','');}catch(e){}
  try{centerMain(C.c,NEAR_Z);}catch(e){}
  if(S.view==='map')render();else go('map');
  try{mapxSheet(true);}catch(e){}
  try{requestAnimationFrame(()=>{const el=document.getElementById('lnu-form');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});});}catch(e){}
}
lndRtOpen=(f=>function(){S.lnuId=null;return f.apply(this,arguments);})(lndRtOpen);
cleOpen=(f=>function(){S.lnuId=null;return f.apply(this,arguments);})(cleOpen);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;if(!a||a.slice(0,4)!=='lnu-')return;
  if(a==='lnu-open'){e.preventDefault();lnuOpen(b.dataset.id);return;}
  if(a==='lnu-x'){S.lnuId=null;S.lndMsg='';updateMapPanel();return;}
  if(LNU.busy)return;LNU.busy=true;
  try{if(a==='lnu-dm')lnuDominion(b.dataset.id);else if(a==='lnu-vote')lnuVote(b.dataset.id);else if(a==='lnu-dec')lnuDecree(b.dataset.id);}finally{LNU.busy=false;}
});

/* ── merging divisions (12): the selected division's panel says what merging does not do for a colony in it ── */
function lnuPrvNote(n,p,T){
  const mi=T&&T.byId[myId()];if(mi===undefined||!p||!Array.isArray(p.cells))return '';
  const G=lndGeo(T,mi);if(!G)return '';const set=new Set(p.cells);
  const Ks=G.cols.filter(K=>!K.joined&&!K.lost&&(set.has(K.col.c)||K.cells.some(c=>set.has(c))));if(!Ks.length)return '';
  const t2=prvLow(prvT2(n)),st=K=>K.col.dm?(K.col.rf?'a Dominion, voting on joining the homeland':'a Dominion'):'a colony';
  return `<div class="lnu-prv" id="lnu-prv"><h3 class="prv-h3">Colonies here</h3><p class="hint">Merging ${esc(t2)} does not make a colony part of your homeland: ${esc(t2)} only divide your land up. A colony joins the homeland when its land touches the homeland’s, when a bridge or sea tunnel of yours links the two, or when you incorporate it: a colony with a city of its own becomes a Dominion, and after ${lnuDays(lnuWait(S.nation))} a Dominion on your capital’s land, or within ${SEA_LINK} hexes of water of your homeland, may join it.</p>
    <ul class="lnu-prv-l">${Ks.map(K=>`<li><b>${esc(lnuNm(K))}</b>, ${st(K)}. ${lnuBtn(K)}</li>`).join('')}</ul></div>`;
}
prvSide=(f=>function(n,N,p,now,T){
  const h=f.apply(this,arguments);
  try{const note=lnuPrvNote(n,p,T);if(!note)return h;
    let at=-1;const b=h.indexOf('id="prv-mrg-b"');if(b>0){at=h.indexOf('</p>',b);if(at>0)at+=4;}
    if(at<0)at=h.indexOf('<h3 class="prv-h3">Old seats');if(at<0)at=h.lastIndexOf('</section>');if(at<0)return h+note;
    return h.slice(0,at)+note+h.slice(at);}catch(e){return h;}
})(prvSide);

/* ── the edict (7): once, when the first Dominion may join the homeland ── */
const LNU_ISSUES=[
{id:LNU_ED,c:'gov',lnd:'union',t:'The Question of {COLONY}',q:'{COLONY} has governed itself as a Dominion of {N} for some days now, and its assembly has sent a petition across the sea, signed by most of the colony: they ask to be part of the homeland, with the same laws, the same post and the same holidays. The cabinet is divided on how to answer.',o:[
 {t:'“Put it to the colonists,” says Culture Minister {CUL}. “A day of voting, and whatever they decide, they decided it themselves.”',h:'put the union with its Dominion to a referendum',e:{civil:2,happy:1,lndInc:'ref'},fx:'{N} let {COLONY} vote on joining the homeland, and the queue outside the polling station went twice round the harbour'},
 {t:'“Sign it today,” says Interior Minister {INT}. “They asked, we agree. Why hold a vote on a yes?”',h:'made its Dominion part of the homeland by decree',e:{pol:1,civil:-1,lndInc:'dec'},fx:'{N} made {COLONY} part of the homeland by decree, and the new road signs went up before the ink was dry'},
 {t:'“Not yet,” says Finance Minister {FIN}. “A Dominion pays its way and keeps its trade. Let it stay one a while longer.”',h:'kept its Dominion a Dominion for now',e:{econ:1,lndInc:'stay'},fx:'{N} asked {COLONY} to stay a Dominion for now, and the colonists sent back a very polite letter'}]}];
for(const is of LNU_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
/* the Dominion it speaks of: the one longest a Dominion that may join the homeland now */
function lnuEdictK(now){
  try{const T=territory(),mi=T.byId[myId()];if(mi===undefined)return null;const G=lndGeo(T,mi);if(!G)return null;
    return G.cols.filter(K=>K.col.dm&&!lnuIncWhy(T,mi,K,now)).sort((a,b)=>a.col.dm-b.col.dm)[0]||null;}catch(e){return null;}
}
lndColFor=(f=>function(n,k){
  if(k==='union'){const K=lnuEdictK(Date.now()),cs=lndCols(n),C=K&&cs.find(x=>x.id===K.col.id);if(C)return C;const D=cs.filter(x=>x.dm&&!x.inc);if(D.length)return D[0];}
  return f.apply(this,arguments);
})(lndColFor);
/* due: never seen, not on the desk, the player's own nation; dated when that Dominion's wait ended (a stable time).
   The colonies' own syncInbox wrapper (1060) asks it: the desk's memo must wrap every other (nation-speed.test.mjs) */
function lnuDue(n,now){
  if(!n||n.npc||OBS||!Array.isArray(n.inbox)||!(n.founded>0)||!S.nation||n.founded!==S.nation.founded)return [];
  if(!lndCols(n).some(C=>C.dm&&!C.inc))return [];
  if(n.inbox.some(x=>x.id===LNU_ED)||issLast(n).has(LNU_ED))return [];
  const K=lnuEdictK(now);if(!K)return [];
  return [{id:LNU_ED,at:Math.max(n.founded,K.col.dm+lnuWait(n))}];
}
/* the edict's answer, on the record being answered: a referendum begins, or the Dominion is part of the homeland */
function lnuEdict(n,k,now){
  if(k!=='ref'&&k!=='dec')return false;
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return false;
  const K=lnuEdictK(now),c=K&&lndCols(n).find(x=>x.id===K.col.id);if(!c)return false;
  if(k==='dec'){lnuIncInto(n,c,'ed',now);return true;}
  c.rf=now;c.rp=lnuOdds(n,T,mi,K);delete c.rfx;
  n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:'lndrf',a:lndStr(c.nm||'',30),b:String(c.rp),fx:landName(c.c),c:c.c});n.log=n.log.slice(0,60);
  return true;
}
applyEffects=(f=>function(n,e){
  if(e&&e.lndInc){const k=e.lndInc;e=Object.assign({},e);delete e.lndInc;if(n&&!n.npc)try{lnuEdict(n,k,Date.now());}catch(err){}}
  return f.call(this,n,e);
})(applyEffects);

/* ── the record: log lines, the history, the bell, the Dispatch, the achievement, How to play ── */
logLine=(f=>function(l){
  if(l&&(l.k==='lnddm'||l.k==='lndrf'||l.k==='lndrn'||l.k==='lndun')){const a=esc(l.a||'A colony');
    if(l.k==='lnddm')return `${a} became a Dominion: it governs itself, and costs half as much to keep.`;
    if(l.k==='lndrf')return `The colonists of ${a} began voting on joining the homeland.`;
    if(l.k==='lndrn')return `The colonists of ${a} voted to stay a Dominion.`;
    switch(l.b){case 'ref':return `The colonists of ${a} voted to join the homeland: it is part of it now.`;
      case 'dec':case 'ed':return `${a} was made part of the homeland by decree.`;
      case 'link':return `${a} is joined to the homeland by a bridge or sea tunnel, and is part of it now.`;
      default:return `${a} grew into the homeland, and is part of it now.`;}}
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{lndun:['land','Made {a} part of the homeland'],lnddm:['land','Made {a} a Dominion']});
Object.assign(NOTIF_K,{lnddm:'Colonies',lndrf:'Colonies',lndrn:'Colonies',lndun:'Colonies'});
DSP_LOG.lndun={sec:'world',w:6,kick:'Colonies',go:'map',h:['{A1} joins {N}','{N} welcomes {A1} home','One nation: {A1} is part of {N} now'],b:'The colony of {A1}, on {FX}, is part of the homeland of {N} now. The customs post on the old border has been turned into a tea room.'};
DSP_LOG.lnddm={sec:'world',w:4,kick:'Colonies',go:'map',h:['{A1} becomes a Dominion of {N}','{N} lets {A1} govern itself'],b:'{N} has let its colony of {A1}, on {FX}, govern itself as a Dominion. Its first act was to choose a motto; its second was to argue about it.'};
DSP_LOG.lndrn={sec:'world',w:5,kick:'Colonies',go:'map',h:['{A1} votes to stay apart','Colonists of {A1} say no to {N}, for now'],b:'The colonists of {A1}, on {FX}, have voted against joining the homeland of {N}, for now. Turnout was high, and the losing side has asked for a recount.'};
achDef('land','lnd-union','s','One Nation','Make a colony that stood apart part of your homeland: by land, by a bridge or sea tunnel, or by incorporating it.',1,x=>aT(x,'lnd:un'));
{const H=HELP_EXT.find(h=>h&&h.k==='landing');if(H&&typeof H.body==='function'){const f=H.body;H.body=n=>{let t2='provinces';try{t2=prvLow(prvT2(n))||t2;}catch(e){}return f(n)+`<p><b>Dominions and the homeland.</b> A colony becomes part of your homeland when its land touches the homeland’s, when a finished bridge or sea tunnel of yours links the two, or when you incorporate it; merging ${esc(t2)} does not do it. To incorporate one, first make it a <b>Dominion</b> (<b>Make it a Dominion…</b>, beside <b>Change its type</b>): it needs a city of its own and costs ${LND_UNION.dm} days of its upkeep, once; a Dominion keeps its type’s bonus and costs half as much to keep. After ${lnuDays(lnuWait(S.nation))} as a Dominion, one on your capital’s land or within ${SEA_LINK} hexes of water of your homeland may join it, for ${LND_UNION.inc} days of its upkeep: by a referendum (a day’s vote, likelier with a popular government; after a No, another in ${lnuDays(LND_UNION.again)}) or by decree (at once, for ${LND_UNION.md} mandate and a point of civil rights). Part of the homeland, it costs nothing to keep and loses its type’s bonus, your army attacks from it as from home, and its colony slot is free; it still opens its city. The first ${LND_UNION.giftMax} colonies that join your homeland, any way, bring ${LND_UNION.gift} land credits each.</p>`;};}}

/* the browser tests' window into colonies joined (EDICTUM_PROBE.lnu) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.lnu={RULES:LND_UNION,geo:(T,i)=>lndGeo(T,i),links:(T,i,n)=>lnuLinks(T,i,n,Date.now()),where:(T,i,K)=>lnuWhere(T,i,K),homeAt:(T,i,c)=>lndHomeAt(T,i,c),slots:G=>lndSlots(G),cost:(K,d)=>lnuCost(K,d),
  dmWhy:K=>lnuDmWhy(K),incWhy:(T,i,K,now)=>lnuIncWhy(T,i,K,now||Date.now()),voteWhy:(T,i,K,now)=>lnuVoteWhy(T,i,K,now||Date.now()),odds:(n,T,i,K)=>lnuOdds(n,T,i,K),yes:C=>lnuYes(C),
  dominion:id=>lnuDominion(id),vote:id=>lnuVote(id),decree:id=>lnuDecree(id),tick:now=>lnuTick(now||Date.now()),open:id=>lnuOpen(id),due:(n,now)=>lnuDue(n,now||Date.now()),edictK:now=>lnuEdictK(now||Date.now()),prvNote:(n,p,T)=>lnuPrvNote(n,p,T),line:l=>logLine(l)};}catch(e){}

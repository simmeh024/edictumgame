/* ───────── giving up a colony (11 December 2026) ─────────
   Asked by the owner on 11 December 2026: ways to dispose of colonies, "eg give the land back" (docs/colony-end.md).
   Until then a colony could not be given up at all: the hex where it landed holds its land (colonyLandings), so that hex
   could be neither released, swapped nor dealt, and a colony short of food or goods only shrank to it and stayed, paying
   its upkeep and filling a colony slot for good. This is the first part of the owner's picks (1, 3, 24 and 25):

   - The colony's future (a button beside "Change its type" in the Landing parties tool, on the colony's hex and on the
     Map's My nation tab) opens a form in the Landing parties tool: what giving the colony up does, and a button to do it.
   - Give it back (1): a colony that holds land taken from a nation still in the region (a hostile landing's beachhead,
     a landing on an abandoned coast, a conquest) hands that land back to it (n.bx, as a peace that returns land does),
     with goodwill towards each nation it goes back to (CLE_RULES.gw). Land the colony claimed of its own is let go.
   - Let the land go (3): any other colony lets every hex go, the hex where it landed too: free land again.
   Either way a claim made in the last day returns its land credit, as a release does, and an older one does not: its
   credit is kept off what the nation has earned (n.mvl, as the credits a move costs are), so the credits stay as they
   were. Land taken from a nation no longer in the region is let go (the conquest is dropped). A city there is abandoned
   as any city can be (c3AbandonInto). Roads, railways and links that touch the colony's land are taken up, half of what
   an unfinished one cost coming back (25). The colonists sail home with a quarter of what their landing cost
   (CLE_RULES.back). The colony's record goes (n.cln), and with it its slot, the city it opened and its upkeep; a city
   founded meanwhile stands (24).
   Not while the landing that took it is still ashore, not while a team sent out needs its land (xpHeld), and in wartime
   only given back, and only without a city (a city is not abandoned in wartime). ── */
const CLE_RULES={back:0.25,gw:8};
const cleHrs=()=>{const h=Math.round(RELEASE_MS/3600e3);return h===1?"hour":h+" hours";};
let CLE={busy:false};
/* the colony's land, hex by hex: to, taken from a nation still in the region (back to it); free, claimed (let go);
   drop, taken from a nation no longer here (the conquest dropped, so it falls free); keep, anything else (it stays) */
function cleSplit(T,mi,n,K){
  const to=new Map(),free=[],drop=[],keep=[],cl=new Set((Array.isArray(n&&n.claims)?n.claims:[]).filter(e=>e&&Number.isInteger(e.c)).map(e=>e.c));
  for(const c of K.cells){
    if(T.owner[c]!==mi)continue;
    if(T.occ&&T.occ[c]){
      const o=T.orig?T.orig[c]:-1,x=o>=0&&o!==mi?T.list[o]:null;
      if(x&&x.id){let g=to.get(x.id);if(!g)to.set(x.id,g={id:x.id,nm:(x.n&&x.n.name)||'another nation',cells:[]});g.cells.push(c);continue;}
      (cl.has(c)?free:drop).push(c);continue;
    }
    (cl.has(c)?free:keep).push(c);
  }
  return {to:[...to.values()],free,drop,keep};
}
/* of the hexes whose claims are let go: back, those whose land credit comes back (every claim of the hex made in the last
   RELEASE_MS, none of them a swap's, as recentClaims allows a release); spent, the older ones. A claim paid for when
   claiming began (n.lcgT) costs no credit, so it counts as neither */
function cleCredits(n,cells,now){
  const set=new Set(cells),by=new Map();let back=0,spent=0;
  for(const e of Array.isArray(n&&n.claims)?n.claims:[]){if(!e||!set.has(e.c))continue;let L=by.get(e.c);if(!L)by.set(e.c,L=[]);L.push(e);}
  for(const L of by.values()){
    if(n.lcgT&&L.some(e=>e.t<=n.lcgT))continue;
    if(L.every(e=>now-e.t<RELEASE_MS&&!(n.lswT&&e.t===n.lswT)))back++;else spent++;
  }
  return {back,spent};
}
/* why colony K cannot be given up now, or '' */
function cleWhy(n,K,kind,cities,free){
  if(!K||K.joined||K.lost)return 'That colony is no longer a colony.';
  const C=K.col,nm=C.nm||'The colony';
  if(lndList(n).some(v=>v.id===C.id&&v.st==='sea'))return `The landing that took ${nm} is still ashore. Wait until its day on the beaches is over.`;
  let war=false;try{war=enemies().length>0;}catch(e){war=false;}
  if(war&&kind!=='back')return `In wartime a colony can only be given back to a nation whose land it holds. Make peace first, then let ${nm} go.`;
  if(war&&cities.length)return `A city cannot be abandoned in wartime, so ${nm}, with ${cities.length===1?'the city of '+cities[0].nm:cities.length+' cities'}, cannot be given up until there is peace.`;
  try{const H=xpHeld(n);if(free.some(c=>H.has(c)))return `A team you sent out needed land of ${nm} to reach its site. Wait until it is home.`;}catch(e){}
  return '';
}
/* what giving up colony K (of nation mi in T; n the player's record) does */
function clePlan(T,mi,n,K,now){
  const C=K.col,sp=cleSplit(T,mi,n,K),cr=cleCredits(n,sp.free,now),set=new Set(K.cells),capC=cellOf(n.loc);
  const cities=cityList(n).filter(ct=>ct&&set.has(ct.c)&&ct.c!==capC).map(ct=>{let P=null;try{P=c3AbandonPlan(ct.id,now);}catch(e){P=null;}return {id:ct.id,c:ct.c,nm:cityLabel(n,ct),P};});
  const routes=[],routeBack={};
  for(const r of Array.isArray(n.infra)?n.infra:[]){
    if(!r||!Array.isArray(r.path))continue;
    if(!(set.has(r.a)||set.has(r.b)||(r.k!=='sea'&&r.path.some(c=>set.has(c)))))continue;
    const ty=MP_TYPES[r.k],back={};
    if(ty&&r.d>now){const steps=Math.max(1,r.path.length-1);for(const [res,v] of Object.entries(ty.cost||{})){const b=Math.floor(v*steps/2);if(b>0){back[res]=b;routeBack[res]=(routeBack[res]||0)+b;}}}
    routes.push({id:r.id,k:r.k,nm:(ty&&ty.n)||'Connection',done:!(r.d>now),back});
  }
  /* what the landing cost: its voyage's record, kept 30 days, or else what a landing that far costs today */
  const v=lndList(n).find(x=>x.id===C.id),stores={};let p=v&&v.p;
  if(!p&&typeof lndCost==='function')try{p=lndCost(C.d,C.hs?'h':'p',C.ty);}catch(e){p=null;}
  if(p)for(const r of RES){const b=Math.floor((p[r]||0)*CLE_RULES.back);if(b>0)stores[r]=b;}
  const kind=sp.to.length?'back':'go';
  return {C,cells:K.cells.slice(),kind,...sp,credits:cr.back,spent:cr.spent,cities,routes,routeBack,stores,upkeep:lndUpkeepOf(K),why:cleWhy(n,K,kind,cities,sp.free)};
}
/* the record after giving up colony P.C: n, a copy of the player's record (its cities there abandoned already), st the
   stockpile now. The land claimed is let go, the land taken goes back (or falls free), the connections are taken up, the
   stores come home, the colony's record goes and the record says so */
function cleApply(n,P,now,me,st){
  const C=P.C,free=new Set(P.free),drop=new Set(P.drop);
  if(free.size){n.claims=(n.claims||[]).filter(e=>!free.has(e.c));
    if(P.spent>0)n.mvl=(n.mvl||0)+P.spent;
    if(P.credits>0&&n.tly&&n.tly.claim)n.tly.claim=Math.max(0,n.tly.claim-P.credits);}
  if(drop.size)n.conq=(n.conq||[]).filter(e=>!(e&&!e.n&&drop.has(e.c)));
  let k=0;
  for(const g of P.to){n.bx=(Array.isArray(n.bx)?n.bx:[]).concat(g.cells.map(c=>({c,t:now+(k++),to:g.id,fr:me})));
    n.gw={...(n.gw||{}),[g.id]:clamp(((n.gw||{})[g.id]||0)+CLE_RULES.gw,-GW_MAX,GW_MAX)};}
  if(P.routes.length){const ids=new Set(P.routes.map(r=>r.id));n.infra=(n.infra||[]).filter(r=>!(r&&ids.has(r.id)));if(!n.infra.length)delete n.infra;}
  const add={};for(const o of [P.routeBack,P.stores])for(const r in o)add[r]=(add[r]||0)+o[r];
  if(Object.keys(add).length&&st){const s={...st};for(const r of RES)if(add[r])s[r]=stockLimit(n,r,num0(s[r])+add[r],num0(s[r]));n.stock=roundStock(s);n.stockAt=now;n._stockSet=true;}
  n.cln=lndCols(n).filter(x=>x.id!==C.id);
  n.log=Array.isArray(n.log)?n.log:[];
  if(P.kind==='back')for(const g of P.to)n.log.unshift({t:now,k:'lndbk',a:g.id,b:lndStr(C.nm||'',30),fx:landName(C.c),c:C.c});
  else n.log.unshift({t:now,k:'lndgo',a:lndStr(C.nm||'',30),b:String(P.free.length+P.drop.length),fx:landName(C.c),c:C.c});
  n.log=n.log.slice(0,60);
  return n;
}
function cleToast(P,gone){
  const nm=P.C.nm||'The colony',out=[],let_=P.free.length+P.drop.length;
  if(P.kind==='back'){const h=P.to.reduce((s,g)=>s+g.cells.length,0);
    out.push(`${nm} is given back: ${h===1?'its hex goes':h+' hexes go'} back to ${list(P.to.map(g=>g.nm))}${let_?`, and ${let_===1?'one more is':let_+' more are'} free land again`:''}.`);}
  else out.push(`${nm} is let go: ${let_===1?'its hex is':'its '+let_+' hexes are'} free land again.`);
  if(gone.length)out.push(`${list(gone.map(g=>g.nm))} ${gone.length===1?'was':'were'} abandoned.`);
  const s=costText(P.stores);if(s)out.push(`The colonists sailed home with ${s}.`);
  if(P.credits)out.push(`${P.credits===1?'One land credit is':P.credits+' land credits are'} free to spend again.`);
  return out.join(' ');
}
/* give up colony id: its cities abandoned and the rest, in one save */
function cleDo(id){
  if(!S.nation||OBS||(typeof PV!=='undefined'&&PV))return false;
  const now=Date.now(),T=territory(),mi=T.byId[myId()];if(mi===undefined)return false;
  const G=lndGeo(T,mi),K=G&&G.cols.find(x=>x.col.id===id);
  if(!K){S.cleId=null;S.lndMsg='That colony is no longer yours.';updateMapPanel();return false;}
  const P=clePlan(T,mi,S.nation,K,now);
  if(P.why){S.lndMsg=P.why;updateMapPanel();toast(P.why);return false;}
  const n0=S.nation,n=ensureCities(clone(n0)),gone=[];
  for(const ct of P.cities){const r=c3AbandonInto(n,n0,ct.id,now);if(r)gone.push(r);}
  const st=n.stockAt===now&&n._stockSet?{...n.stock}:stockNow(n0,now);
  cleApply(n,P,now,myId(),st);
  commit(n);S.cleId=null;S.lndMsg='';if(gone.some(g=>g.c&&S.cityOpen===g.c.id))S.cityOpen=null;render();
  toast(cleToast(P,gone));
  return true;
}

/* ── where it shows: a button beside "Change its type", and the form in the Landing parties tool ── */
function cleBtn(K){return K&&!K.joined&&!K.lost&&!OBS?`<button type="button" class="linkish cle-b" data-act="cle-open" data-id="${esc(K.col.id)}">The colony’s future…</button>`:'';}
function cleForm(G,now){
  const K=G&&G.cols.find(x=>x.col.id===S.cleId);if(!K||K.joined||K.lost){S.cleId=null;return '';}
  let P;try{const T=territory(),mi=T.byId[myId()];P=clePlan(T,mi,S.nation,K,now);}catch(e){return '';}
  const C=K.col,cn=esc(C.nm||'This colony'),h=K.cells.length,hx=k=>k===1?'1 hex':k+' hexes',upT=o=>Object.entries(o).filter(([,v])=>v>=0.05).map(([r,v])=>fmt1(v)+' '+r).join(', ');
  const up=upT(P.upkeep),let_=P.free.length+P.drop.length,F=[];
  const head=`<p><b>${cn}</b>, a ${esc(LND_TY[C.ty]||'colony')} of ${hx(h)}, ${C.d} hexes across the sea${up?`, costs ${esc(up)} a day to keep`:''}.</p>`;
  let way;
  if(P.kind==='back'){
    const who=esc(list(P.to.map(g=>g.nm)));
    way=`<p class="cle-way"><b>Give it back to ${who}.</b> ${cn} holds land taken from ${P.to.length===1?who:'each of them'}: that land goes back, and your goodwill with ${P.to.length===1?'them':'each'} grows, as when a peace gives land back.</p>`;
    for(const g of P.to)F.push(`${hx(g.cells.length)} ${g.cells.length===1?'goes':'go'} back to ${esc(g.nm)}.`);
    if(let_)F.push(`${hx(let_)} it claimed of its own ${let_===1?'is':'are'} let go: free land again, for anyone to claim.`);
  }else{
    way=`<p class="cle-way"><b>Let the land go.</b> Every hex of ${cn}, the one where it landed too, is free land again, for anyone to claim.</p>`;
    F.push(`${hx(let_)} ${let_===1?'is':'are'} let go.`);
  }
  if(P.keep.length)F.push(`${hx(P.keep.length)} ${P.keep.length===1?'stays':'stay'} yours as ordinary land.`);
  if(P.credits)F.push(`${P.credits===1?'One land credit comes':P.credits+' land credits come'} back, for land claimed in the last ${cleHrs()}.`);
  if(P.spent)F.push(`The land ${P.spent===1?'credit':'credits'} of ${hx(P.spent)} claimed before then ${P.spent===1?'is':'are'} spent, and ${P.spent===1?'does':'do'} not come back.`);
  for(const ct of P.cities){const Q=ct.P;let t=`The city of ${esc(ct.nm)} is abandoned`;
    if(Q){t+=Q.lost.length?`: ${Q.lost.length===1?'its building':'its '+Q.lost.length+' buildings'} (${esc(list(Q.lost))}) ${Q.lost.length===1?'is':'are'} lost`:': it has no buildings yet';const b=[costText(Q.back),Q.gold?Q.gold+' gold bars':''].filter(Boolean).join(' and ');if(b)t+=`, and ${esc(b)} come back from work under way or waiting`;}
    F.push(t+'.');}
  if(P.routes.length){const b=costText(P.routeBack);F.push(`${P.routes.length===1?`The ${esc(P.routes[0].nm.toLowerCase())} that touches its land is`:P.routes.length+' roads, railways and links that touch its land are'} taken up${b?`, and half of what the unfinished work cost comes back: ${esc(b)}`:''}.`);}
  const s=costText(P.stores);if(s)F.push(`The colonists sail home with ${esc(s)}, a quarter of what the landing cost.`);
  F.push('Its upkeep ends, and its colony slot is free for a new landing party. It no longer opens a city for you to found; the cities you hold stay.');
  const body=P.why?`<p class="err">${esc(P.why)}</p><div class="row"><button type="button" class="linkish" data-act="cle-x">Close</button></div>`
    :`<ul class="lnd-facts">${F.map(t=>`<li>${t}</li>`).join('')}</ul><p class="hint">This cannot be undone.</p><div class="row"><button type="button" class="btn danger solid" data-act="cle-go" data-id="${esc(C.id)}"${CLE.busy?' disabled':''}>${P.kind==='back'?`Give ${cn} back`:`Let ${cn} go`}</button><button type="button" class="linkish" data-act="cle-x">Keep it</button></div>`;
  return `<div class="lnd-plan cle-form" id="cle-form"><p class="eyebrow">The colony’s future</p>${head}${way}${body}</div>`;
}
/* open the form: the Map, its Landing parties tool, the colony in view (as lndRtOpen does for a change of type) */
function cleOpen(id){
  const C=lndCols(S.nation).find(x=>x.id===id);if(!C)return;
  S.cleId=id;S.lndRt=null;S.lndSel=null;S.lndMsg='';S.mapTarget=null;S.mpMode='land';S.mprView='';S.mprTab='hex';
  try{mprSet('mode','land');mprSet('view','');}catch(e){}
  try{centerMain(C.c,NEAR_Z);}catch(e){}
  if(S.view==='map')render();else go('map');
  try{mapxSheet(true);}catch(e){}
  try{requestAnimationFrame(()=>{const el=document.getElementById('cle-form');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});});}catch(e){}
}
/* one form at a time: a change of type closes this one */
lndRtOpen=(f=>function(){S.cleId=null;return f.apply(this,arguments);})(lndRtOpen);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='cle-open'){e.preventDefault();cleOpen(b.dataset.id);return;}
  if(a==='cle-x'){S.cleId=null;S.lndMsg='';updateMapPanel();return;}
  if(a==='cle-go'){if(CLE.busy)return;CLE.busy=true;try{cleDo(b.dataset.id);}finally{CLE.busy=false;}}
});

/* ── the record: log lines, the history's words, the bell of the nation the land went back to, How to play ── */
logLine=(f=>function(l){
  if(l&&(l.k==='lndbk'||l.k==='lndgo')){const fx=esc(l.fx||'the far coast');
    if(l.k==='lndbk')return `${esc(l.b||'A colony')}, on ${fx}, was given back to ${esc(nameOf(l.a)||'the nation it was taken from')}.`;
    return `${esc(l.a||'A colony')}, on ${fx}, was let go: ${l.b==='1'?'its hex is':'its '+esc(l.b||'')+' hexes are'} free land again.`;}
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{lndbk:['land','Gave back the colony of {b}'],lndgo:['land','Let the colony of {a} go']});
Object.assign(NOTIF_K,{lndbk:'Colonies',lndgo:'Colonies'});
/* land given back to this nation by another's colony, in the last fortnight */
function cleBackTo(me,now){
  const out=[];
  for(const x of allNations()){if(!x||x.me||x.npc||!x.n||!Array.isArray(x.n.log))continue;
    for(const l of x.n.log)if(l&&l.k==='lndbk'&&l.a===me&&l.t>now-14*DAY&&l.t<=now+60000)out.push({t:l.t,k:'lndbk',kl:'Colonies',go:'map',txt:`${x.n.name} gave back the land its colony${l.b?' '+l.b:''} held on ${l.fx||'your coast'}. It is yours again.`});}
  return out;
}
NOTIF_SOURCES.push((n,now)=>{if(!n||n.npc)return [];try{return cleBackTo(myId(),now).filter(x=>x.t>=(n.founded||0));}catch(e){return [];}});
{const H=HELP_EXT.find(h=>h&&h.k==='landing');if(H&&typeof H.body==='function'){const f=H.body;H.body=n=>f(n)+`<p><b>Giving up a colony.</b> <b>The colony’s future</b>, beside <b>Change its type</b>, gives a colony up for good. One that holds land taken from another nation gives that land back to it, and your goodwill with that nation grows; any other lets its land go, the hex where it landed too. Land it claimed in the last ${cleHrs()} returns its land credits, and older claims do not. A city there is abandoned, the roads, railways and links on its land are taken up (half of what unfinished work cost comes back), and the colonists sail home with a quarter of what the landing cost. Its upkeep ends and its colony slot is free again. In wartime a colony can only be given back, and only one without a city.</p>`;}}

/* the browser tests' window into giving up a colony (EDICTUM_PROBE.cle) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cle={RULES:CLE_RULES,MP:MP_TYPES,plan:id=>{const T=territory(),mi=T.byId[myId()],G=lndGeo(T,mi),K=G&&G.cols.find(x=>x.col.id===id);return K?clePlan(T,mi,S.nation,K,Date.now()):null;},open:id=>cleOpen(id),go:id=>cleDo(id),backTo:now=>cleBackTo(myId(),now||Date.now()),line:l=>logLine(l)};}catch(e){}

/* ───────── the World Assembly Council (functions/council.js; 2026-11-27) ─────────
   Every region's Delegate of the Regional Assembly holds that region's seat. The seat belongs to the region, so when
   endorsements make another nation Delegate, the seat (with its ballot and its votes) passes to it at once. The Council
   page is in the menu only while the player is their region's Delegate (wacSeated, the Assembly's own reading).
   Its public record, council/state, is read by every game (wacPubLoad, every ten minutes): the seats, the Chair of the
   Council, the counts once closed, the chair's address, the passed resolutions and edict ideas. The Dispatch, the World
   and Region pages, the chat's mark for the chair, the Nation page and the bell read it. A seat reads the rest through
   the civic function (op wacState): the ballot of the vote now open (secret until the close), the agenda and the motions.
   The vote for the chair of a month: the last WAC_VOTE_DAYS days of the month before, closing at 00:00 UTC on the 1st,
   when the new chair takes office (since 5 Dec 2026; the first vote, December's, was closed early at WAC_CUT), one
   ballot a seat, for another region with a seat. The chair is the Delegate of the region at the head of the count; a region without a Delegate
   passes it down the count. Motions pass once more than half of the seats, and at least two, vote For; a passed edict idea
   goes to the Edictum team (admin portal › World Assembly Council). The record a nation keeps of its own service is n.wac
   {s: when it first held a seat, r: the region, c: ['YYYY-MM', …] the terms it held the chair in}. */
const WAC_FIRST='2026-12',WAC_CUT=Date.UTC(2026,11,5,14),WAC_VOTE_DAYS=5,WAC_PAGE=60000,WAC_AWAY=600000,WAC_PINS=3;
const WAC_TABS=[['chamber','Chamber'],['vote','Election'],['agenda','Agenda'],['motions','Motions'],['wonders','Wonders'],['records','Records']];
const WAC_CAT={gov:'Government',rights:'Rights',world:'Foreign affairs',econ:'Economy',tech:'Science',society:'Home affairs',welfare:'Health and welfare',nature:'Environment',culture:'Arts and leisure',weird:'Curiosities'};
const WAC_RX=[['up','👍','Agree'],['down','👎','Disagree'],['think','🤔','Thinking about it']];
const WAC_IDEA_ST={waiting:'With the Edictum team',accepted:'Accepted: the team will write it',declined:'Declined',built:'In the game now'};
const WAC={pub:null,pubAt:0,pubBusy:false,pubSig:'',st:null,at:0,busy:false,err:'',act:'',tab:'chamber',f:{mk:'',o:2},sel:''};
function wacGavelSVG(w){return `<svg viewBox="0 0 24 24" width="${w||16}" height="${w||16}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m14.2 3.2 6.6 6.6M11.4 6l6.6 6.6M12.8 4.6l-4.2 4.2 6.6 6.6 4.2-4.2"/><path d="M11.7 11.9 3.6 20"/><path d="M13 21h8"/></svg>`;}
/* ── the calendar, as the server keeps it (functions/council.js) ── */
const wacPad=n=>String(n).padStart(2,'0');
function wacMonthOf(t){const d=new Date(t);return d.getUTCFullYear()+'-'+wacPad(d.getUTCMonth()+1);}
function wacYM(m){const a=String(m).split('-').map(Number);return [a[0],a[1]-1];}
function wacCloseAt(m){if(m===WAC_FIRST)return WAC_CUT;const [y,mo]=wacYM(m);return Date.UTC(y,mo,1);}
function wacOpenAt(m){return m===WAC_FIRST?Date.UTC(2026,11,1):wacCloseAt(m)-WAC_VOTE_DAYS*864e5;}
function wacNextM(m){const [y,mo]=wacYM(m);return mo===11?(y+1)+'-01':y+'-'+wacPad(mo+2);}
function wacWin(now){let m=wacMonthOf(now);if(now>=wacCloseAt(m))m=wacNextM(m);if(m<WAC_FIRST)m=WAC_FIRST;const open=wacOpenAt(m),close=wacCloseAt(m);return {m,open,close,on:now>=open&&now<close};}
function wacMonthName(m){const [y,mo]=wacYM(m);try{return new Date(Date.UTC(y,mo,15)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});}catch(e){return m;}}
function wacUTC(t){try{const d=new Date(t);return d.toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'})+' at '+wacPad(d.getUTCHours())+':'+wacPad(d.getUTCMinutes())+' UTC';}catch(e){return fmtDate(t);}}
/* ── who sits ── */
function wacSeated(){try{return S.mode==='world'&&!OBS&&!PV&&!!S.nation&&!!S.uid&&(delegate(S.nation)||wacEnvoy());}catch(e){return false;}}
/* the region's Envoy, as the Assembly has it (the Delegate's cabinet, S.civic.cab): speaks at the Council, never votes */
function wacEnvoy(){try{return !!S.civic&&S.civic.reg===REG.id&&!!S.civic.cab&&S.civic.cab.e===myId()&&!!S.civic.D&&S.civic.D.id!==myId();}catch(e){return false;}}
function wacEnvoyReg(id){const me=id||myId();if(!me||me==='me')return '';for(const [r,x] of Object.entries(wacSeats()))if(x&&x.env&&x.env.id===me)return r;return '';}
/* an admin has the Council in the game as well, seat or not (observing a region too, never in a role preview): to read it
   as the Delegates see it, without a ballot or a vote unless they hold a seat themselves */
function wacAdmin(){try{return !!S.isOwner&&!PV&&!!S.uid&&S.mode!=='local';}catch(e){return false;}}
const wacSeats=()=>(WAC.pub&&WAC.pub.seats&&typeof WAC.pub.seats==='object')?WAC.pub.seats:{};
/* the region whose seat this account holds in the public record ('' when none): what the Council chat's rule reads */
function wacSeatReg(id){const me=id||myId();if(!me||me==='me')return '';for(const [r,x] of Object.entries(wacSeats()))if(x&&x.id===me)return r;return '';}
function wacHolds(id){return !!wacSeatReg(id);}
function wacChairReg(){const c=WAC.pub&&WAC.pub.ch;return c&&c.reg&&wacSeats()[c.reg]?c.reg:'';}
function wacChairId(){const r=wacChairReg();return r?wacSeats()[r].id:'';}
function wacIsChair(id){const c=wacChairId();return !!c&&c===(id||myId());}
function wacTyping(){const a=document.activeElement;return !!(a&&a.closest&&a.closest('[data-wacf]'))&&S.view==='council';}
/* the public record: every game reads it now and then, a seat at once after an action */
function wacPubLoad(force){
  if(!S.db||S.mode!=='world'||WAC.pubBusy||typeof S.db.doc!=='function')return;
  const now=Date.now();if(!force&&WAC.pub&&now-WAC.pubAt<WAC_AWAY)return;
  WAC.pubBusy=true;WAC.pubAt=now;
  Promise.resolve().then(()=>S.db.doc('council/state').get()).then(s=>{wacPubSet(s&&s.exists?s.data():{});},()=>{WAC.pubAt=Date.now()-WAC_AWAY+60000;})
    .then(()=>{WAC.pubBusy=false;});
}
function wacPubSet(p){
  if(!p||typeof p!=='object')p={};
  const sig=JSON.stringify([p.seats,p.ch,p.msg,p.term,(p.hist||[]).length,(p.sh||[]).length,(p.res||[]).length,p.ideas]);
  WAC.pub=p;const moved=sig!==WAC.pubSig;WAC.pubSig=sig;wacSelf();
  if(moved&&['council','world','region','nation','visit'].includes(S.view)&&!wacTyping())try{render();}catch(e){}
}
/* a seat's fuller view of the Council */
async function wacLoad(){
  if(WAC.busy||!S.uid||S.mode==='local'||!(wacSeated()||wacAdmin()))return;WAC.busy=true;
  try{civicApi=civicApi||await window.claude.use('civic');const st=await civicApi.request({op:'wacState'});
    WAC.st=st;WAC.err='';
    wacPubSet(Object.assign({},WAC.pub||{},{seats:Object.fromEntries((st.seats||[]).map(x=>[x.reg,Object.assign({id:x.id,nm:x.nm,t:x.t,k:x.k},x.env&&x.env.id?{env:{id:x.env.id,nm:x.env.nm}}:{})])),ch:st.ch,term:st.term,rank:st.rank,msg:st.msg,hist:st.hist,chairs:st.chairs,sh:st.sh,res:st.res,ideas:st.ideas}));}
  catch(e){WAC.err=e&&e.message||'The Council could not be reached.';}
  finally{WAC.at=Date.now();WAC.busy=false;if(S.view==='council'&&!wacTyping())render();}
}
async function wacDo(data,ok){
  if(WAC.act)return null;WAC.act=data.op+(data.id||data.v||'');render();
  try{civicApi=civicApi||await window.claude.use('civic');const r=await civicApi.request(data);if(ok)toast(ok);WAC.busy=false;await wacLoad();return r||{};}
  catch(e){toast(e&&e.message||'That could not be done.');return null;}
  finally{WAC.act='';render();}
}
/* the nation's own record of its service, kept with its save */
function wacSelf(){
  const n=S.nation;if(!n||n.npc||OBS||PV||S.mode!=='world')return;
  const reg=wacSeatReg(),P=WAC.pub||{},chair=wacIsChair(),w=Object.assign({},n.wac||{});let ch=false;
  if(reg){if(!w.s){w.s=Date.now();ch=true;}if(w.r!==reg){w.r=reg;ch=true;}}
  if(chair&&P.term&&!(w.c||[]).includes(P.term)){w.c=(w.c||[]).concat(P.term).slice(-60);ch=true;}
  if(ch){const m=clone(n);m.wac=w;commit(m);saveSoon();}
}
setInterval(()=>{if(document.visibilityState!=='visible')return;wacPubLoad(false);
  if((wacSeated()||wacAdmin()&&S.view==='council')&&Date.now()-WAC.at>(S.view==='council'?WAC_PAGE:WAC_AWAY))wacLoad();},20000);
setTimeout(()=>{wacPubLoad(true);},4000);

/* ── the menu: Council, under Abroad after the Assembly, only for a sitting Delegate ── */
EXT_PAGES.push('council');NAV_LABELS.council='Council';
NAV_WORDS.council='world assembly council wac delegates chair vote election ballot motions resolutions agenda edict ideas';
NAV_ICONS.council=NAV_SVG('<path d="m14.2 3.2 6.6 6.6M11.4 6l6.6 6.6M12.8 4.6l-4.2 4.2 6.6 6.6 4.2-4.2"/><path d="M11.7 11.9 3.6 20"/><path d="M13 21h8"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('council'))g.v.splice((g.v.indexOf('assembly')+1)||g.v.length,0,'council');})();
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(NAVP.raw||wacSeated()||wacAdmin()||S.view==='council')return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='council')})).filter(x=>x.items.length);};}
VIEWS_EXT.council=now=>wacView(now||Date.now());

/* ── the page ── */
function wacFlag(x,name){try{return x&&x.fl?`<span class="wac-flag">${flagSVG(x.fl,'Flag of '+(name||''))}</span>`:`<span class="wac-flag wac-noflag" style="--rc:${wacCol(x&&x.reg)}" aria-hidden="true"></span>`;}catch(e){return '';}}
function wacCol(reg){return (typeof CHAT_DEL_COLORS==='object'&&CHAT_DEL_COLORS[reg])||'#7a8a86';}
function wacRegName(reg){const R=REG_BY_ID[reg];return R?R.name:'a distant region';}
function wacSeatsList(st){return (st&&st.seats||[]).slice().sort((a,b)=>wacRegName(a.reg).localeCompare(wacRegName(b.reg)));}
function wacNeed(n){return Math.max(2,Math.floor(n/2)+1);}
function wacGuide(){return `<details class="section wac-box wac-more"><summary>How the Council works</summary>
  <p>The Council brings the regions together. Delegates discuss shared concerns, publish statements and suggest ideas for future edicts.</p>
  <p><b>Delegate:</b> Represent your region, raise matters, propose motions and vote. Delegates are encouraged to consider their region’s interests, listen to other regions and explain important votes.</p>
  <p><b>Envoy:</b> Speak for your region in statements, matters, replies and Council chat, and keep your Delegate informed. Only the Delegate votes or proposes motions.</p>
  <p><b>Chair:</b> Pin up to ${WAC_PINS} priorities, close matters and publish an address. Chairs are encouraged to welcome different views and help discussions move forward.</p>
  <p><b>Getting started:</b> Meet the Delegates in the Chamber, discuss a matter on the Agenda, vote on a Motion, then visit Records to see what happened.</p>
  <p><b>Discussion:</b> Raising a matter invites replies; it does not start a vote. <b>Resolution:</b> If passed, a public statement appears in every region’s Daily Dispatch. <b>Edict idea:</b> If passed, it goes to the Edictum team for review; it is not automatically added to the game.</p>
  <p>The seat belongs to the region. When a new Delegate takes office, the seat and its existing ballots and motion votes pass to them.</p></details>`;}
/*@lazy-page pages*/
function wacView(now){
  const st=WAC.st,seated=wacSeated();
  if(!seated&&!wacAdmin()&&!(st&&st.me&&st.me.staff))return `<header class="vh"><p class="eyebrow">World Assembly Council</p><h1>The World Assembly Council</h1><p>Every region’s Delegate holds a seat at the Council, where the regions talk over the matters between them.</p></header>
    <section class="section wac-box"><p>Only a sitting Delegate has a seat, and its Envoy speaks beside it. ${wacSeats()[REG.id]?`Your region is represented by ${esc(wacSeats()[REG.id].nm)}.`:'Your region has no Delegate recorded at the Council yet.'} Visit the <button class="linkish" data-act="go" data-v="assembly">Regional Assembly</button> to learn about endorsements and becoming Delegate.</p></section>${wacGuide()}`;
  if(!st){if(!WAC.busy&&!WAC.err)setTimeout(wacLoad,0);
    return `<header class="vh"><p class="eyebrow">World Assembly Council</p><h1>The World Assembly Council</h1></header>${WAC.err?`<p class="err" role="alert">${esc(WAC.err)}</p><p><button class="btn ghost small" data-act="wac-reload">Try again</button></p>`:'<p class="hint">Taking your seat…</p>'}`;}
  if(!WAC_TABS.some(t=>t[0]===WAC.tab))WAC.tab='chamber';
  const S2=wacSeatsList(st),n=S2.length,me=st.me||{},ch=st.ch&&S2.find(x=>x.reg===st.ch.reg)?st.ch:null;
  const openMo=(st.motions||[]).filter(m=>m.st==='open'&&m.u>now),myVoteDue=openMo.filter(m=>me.reg&&!(m.v&&m.v[me.reg])).length;
  const badge={vote:st.vote&&st.vote.on&&me.seat&&!st.vote.mine?'<span class="rgn-tab-n">1</span>':'',motions:myVoteDue?`<span class="rgn-tab-n">${myVoteDue}</span>`:'',agenda:''};
  const tabs=WAC_TABS.map(([k,l])=>`<button type="button" role="tab" class="gv-tab${WAC.tab===k?' on':''}" id="wac-tab-${k}" data-act="wac-tab" data-v="${k}" aria-selected="${WAC.tab===k}" tabindex="${WAC.tab===k?0:-1}">${l}${badge[k]||''}</button>`).join('');
  let body='';
  try{body=WAC.tab==='vote'?wacVoteHTML(st,now):WAC.tab==='agenda'?wacAgendaHTML(st,now):WAC.tab==='motions'?wacMotionsHTML(st,now):WAC.tab==='wonders'?wacWondersHTML():WAC.tab==='records'?wacRecordsHTML(st,now):wacChamberHTML(st,now);}
  catch(e){console.warn('council',e);body='<p class="hint">This part of the Council could not be drawn.</p>';}
  return `<header class="vh"><p class="eyebrow">World Assembly Council</p><h1>The World Assembly Council</h1>
    <p>The Council brings the regions together to discuss shared concerns, publish statements and suggest edict ideas. ${n===1?'One seat is':n+' of '+wacSeatTotal()+' seats are'} filled.${me.seat?` You are the Delegate for ${esc(wacRegName(me.reg))}${me.chair?', and you chair the Council':''}: you can speak, propose motions and vote for your region.`:me.envoy?` You are ${esc(wacRegName(me.reg))}’s Envoy: you speak for the region in statements, matters, replies and the Council chat; its Delegate proposes motions and votes.`:me.staff?' You are reading as the Edictum team: you have no seat, so no ballot and no vote.':''}${S.isOwner&&!PV?' <button class="linkish" data-act="go" data-v="admin-council">Open it in the admin portal</button>':''}</p></header>
    ${WAC.err?`<p class="err" role="alert">${esc(WAC.err)}</p>`:''}
    ${wacGuide()}
    <div class="wac" id="wac"><div class="gv-tabs" role="tablist" aria-label="World Assembly Council">${tabs}</div><div class="wac-pane" role="tabpanel" aria-labelledby="wac-tab-${WAC.tab}">${body}</div></div>`;
}
/* ── the chamber, drawn as a hall (27 Nov, round two). Every region has a desk facing the rostrum, nine in each of three
   wedges (three rows of three) between two stairs, from the far north on the left to the south on the right (the middle of
   each region's latitudes, R.geo.lat; Terra last). 27 banners hang on the curved back wall, lit when their seat is filled.
   The hall grew on 3 Dec 2026: a fourth row at the back, four desks to a wedge, and twelve more banners on the wall, kept
   for regions still to come. They stood bare (no region, no colour, nothing to choose) until the twelve regions of
   19 Dec 2026 (the Cedar Shore to the Austral Ice) took them, north to south, left to right, each with its banner; the
   first 27 kept their desks (wacOrder). The six regions of 1 Jan 2027 (the Birchlands to the Fernlands) sit between them:
   the back row has six desks to a wedge, and nobody left their place in it. A desk or banner past the regions there are
   still stands bare.
   The rostrum carries the Council's seal and, with a chair, the chair's flag; while the vote is open a ballot box fills on
   it and the seats that have voted are ticked (never what they chose). After a close, "How they voted" draws a line from
   each seat to the region it chose. A seat opens a card (WAC_CH.sel, kept across redraws) and lights its Delegate in the
   list below; a Delegate in the list finds its seat. The seats light up one by one the first time the chamber is drawn. ── */
const WAC_CH={sel:'',pin:false,press:'',mode:'seats',seen:false};
const WAC_ROWS=[66,88,110],WAC_BACK=132,WAC_WEDGES=[[8,58],[65,115],[122,172]];
/* the back row's six desks to a wedge, the 2nd and the 5th those of the six regions of 1 Jan 2027 (WAC_BACK_NEW) and the
   other four the twelve's; on the wall the banners over them: 15 to a wedge, six of them the back row's (WAC_BAN_FUT), so
   the first 27 regions' banners still hang over their own column of desks */
const WAC_BACK_N=6,WAC_BACK_NEW=[1,4],WAC_BAN_N=15,WAC_BAN_FUT=[1,3,6,8,11,13];
/* the back row's places, left to right, in the order the regions take them: the twelve's first, then the six between them */
function wacBackSort(L){const nw=i=>WAC_BACK_NEW.includes(i%WAC_BACK_N);return L.filter((x,i)=>!nw(i)).concat(L.filter((x,i)=>nw(i)));}
function wacLat(R){const L=R&&R.geo&&Array.isArray(R.geo.lat)?R.geo.lat:null;return L?(+L[0]+ +L[1])/2:R&&R.id==='terra'?-99:45;}
/* the desks in order: the first 27 regions, north to south, in the three rows they have had since 27 Nov 2026, then
   the twelve of 19 Dec 2026 north to south in the back row, then the regions after those (the six of 1 Jan 2027, last in
   REGIONS) north to south between them, so a new region never moves an old one from its desk */
function wacOrder(){const by=(a,b)=>wacLat(b)-wacLat(a)||a.name.localeCompare(b.name);return REGIONS.slice(0,27).sort(by).concat(REGIONS.slice(27,39).sort(by),REGIONS.slice(39).sort(by));}
function wacPt(r,d){const a=d*Math.PI/180;return [+(r*Math.cos(a)).toFixed(2),+(-r*Math.sin(a)).toFixed(2)];}
/* the 45 desks: the 27 of the first three rows, left to right, front row first within a column; then the back row's 18,
   in the order of wacBackSort */
function wacSeatXY(){
  const out=[];for(const [a0,a1] of WAC_WEDGES)for(let i=0;i<3;i++){const deg=a0+(i+.5)*(a1-a0)/3;for(const r of WAC_ROWS)out.push({deg,r});}
  out.sort((p,q)=>q.deg-p.deg||p.r-q.r);
  const back=[];for(const [a0,a1] of WAC_WEDGES)for(let i=0;i<WAC_BACK_N;i++)back.push({deg:a0+(i+.5)*(a1-a0)/WAC_BACK_N,r:WAC_BACK});
  back.sort((p,q)=>q.deg-p.deg);
  return out.concat(wacBackSort(back)).map(p=>{const [x,y]=wacPt(p.r,p.deg);return {x,y,rot:+(90-p.deg).toFixed(2),deg:p.deg,r:p.r};});
}
/* an annular sector, angles in degrees anticlockwise from the right */
function wacArc(r0,r1,d0,d1){const [a,b]=wacPt(r1,d0),[c,d]=wacPt(r1,d1),[e,f]=wacPt(r0,d1),[g,h]=wacPt(r0,d0);
  return `M${a} ${b}A${r1} ${r1} 0 0 0 ${c} ${d}L${e} ${f}A${r0} ${r0} 0 0 1 ${g} ${h}Z`;}
/* every desk in the hall, the bare ones too: what the count of seats is out of */
function wacSeatTotal(){return Math.max(REGIONS.length,wacSeatXY().length);}
function wacSeatMap(st){const order=wacOrder(),xy=wacSeatXY(),pos={};order.forEach((R,i)=>{if(xy[i])pos[R.id]=Object.assign({i},xy[i]);});return {order,pos,fut:xy.slice(order.length)};}
function wacHall(st,{order,pos,fut}){
  const by=Object.fromEntries((st.seats||[]).map(x=>[x.reg,x])),me=st.me||{},chReg=st.ch&&by[st.ch.reg]?st.ch.reg:'',C=chReg?by[chReg]:null;
  const V=st.vote||{},who=new Set(V.on&&Array.isArray(V.who)?V.who:[]),n=(st.seats||[]).length,mode=WAC_CH.mode==='last'&&wacLast(st)?'last':'seats';
  const H=mode==='last'?wacLast(st):null;
  /* the hall: the glow of the dome, the curved back wall, its pilasters and lanterns, the cornice */
  let g=`<defs><radialGradient id="wacg-dome" cx="0" cy="-80" r="195" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--wac-glow);stop-opacity:.5"/><stop offset=".65" style="stop-color:var(--wac-glow);stop-opacity:.08"/><stop offset="1" style="stop-color:var(--wac-glow);stop-opacity:0"/></radialGradient>
    <linearGradient id="wacg-wall" x1="0" y1="-186" x2="0" y2="-140" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--wac-wall-2)"/><stop offset="1" style="stop-color:var(--wac-wall)"/></linearGradient>
    <radialGradient id="wacg-lamp"><stop offset="0" style="stop-color:#ffd98a;stop-opacity:.95"/><stop offset=".35" style="stop-color:#ffb94a;stop-opacity:.45"/><stop offset="1" style="stop-color:#ffb94a;stop-opacity:0"/></radialGradient></defs>
    <rect class="wac-h-bg" x="-182" y="-190" width="364" height="236"/><rect x="-182" y="-190" width="364" height="236" fill="url(#wacg-dome)"/>
    <path class="wac-h-wall" d="${wacArc(144,184,0,180)}" fill="url(#wacg-wall)"/>`;
  for(const d of [2,61.5,118.5,178]){const [x,y]=wacPt(164,d),[lx,ly]=wacPt(177,d);
    g+=`<g transform="translate(${x} ${y}) rotate(${(90-d).toFixed(2)})"><rect class="wac-h-col" x="-3.6" y="-20" width="7.2" height="40" rx="1"/><rect class="wac-h-cap" x="-5.4" y="-21.5" width="10.8" height="3.4" rx=".8"/><rect class="wac-h-cap" x="-5.4" y="17.6" width="10.8" height="3" rx=".8"/></g>
      <circle class="wac-h-lamp" cx="${lx}" cy="${ly}" r="9" fill="url(#wacg-lamp)"/>`;}
  g+=`<path class="wac-h-corn" d="M${wacPt(183,0).join(' ')}A183 183 0 0 0 ${wacPt(183,180).join(' ')}" fill="none"/>`;
  /* the banners, in the seats' order, lit when the seat is filled; the bare ones wait for the regions to come */
  const ban=[],banFut=[];for(const [a0,a1] of WAC_WEDGES)for(let i=0;i<WAC_BAN_N;i++)(WAC_BAN_FUT.includes(i)?banFut:ban).push(a0+(i+.5)*(a1-a0)/WAC_BAN_N);
  ban.sort((a,b)=>b-a);banFut.sort((a,b)=>b-a);const banAll=ban.concat(wacBackSort(banFut));
  const banG=(d,cls,rc,tl)=>{const [x,y]=wacPt(162,d);return `<g class="wac-ban${cls}"${rc?` style="--rc:${rc}"`:''} transform="translate(${x} ${y}) rotate(${(90-d).toFixed(2)})"><line x1="-4.2" y1="-10.4" x2="4.2" y2="-10.4" class="wac-ban-rod"/><path d="M-3.5 -10H3.5V6.6L0 4-3.5 6.6Z"/>${cls===' on'?'<path class="wac-ban-hi" d="M-3.5 -10H-2.4V5.8L-3.5 6.6Z"/>':''}<title>${esc(tl)}</title></g>`;};
  order.forEach((R,i)=>{const d=banAll[i];if(d!=null)g+=banG(d,by[R.id]?' on':'',wacCol(R.id),R.name);});
  banAll.slice(order.length).forEach(d=>{g+=banG(d,' fut','','A banner for a region still to come');});
  /* the floor: the pit, three tiers, two stairs, the carpet to the door */
  g+=`<path class="wac-h-pit" d="${wacArc(0.01,54,0,180)}"/>`;
  WAC_ROWS.concat(WAC_BACK).forEach((r,k)=>{g+=`<path class="wac-h-tier t${k}" d="${wacArc(r-12,r+11,0,180)}"/>`;});
  for(const [d0,d1] of [[58,65],[115,122]]){g+=`<path class="wac-h-stair" d="${wacArc(54,143,d0,d1)}"/>`;
    for(let r=58;r<143;r+=5.6){const [a,b]=wacPt(r,d0+.4),[c,d]=wacPt(r,d1-.4);g+=`<line class="wac-h-step" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;}}
  g+=`<rect class="wac-h-front" x="-182" y="0" width="364" height="46"/><rect class="wac-h-ledge" x="-144" y="-.8" width="288" height="2.4" rx=".6"/><rect class="wac-h-carpet" x="-8" y="8" width="16" height="40"/><line class="wac-h-trim" x1="-6.6" y1="8" x2="-6.6" y2="48"/><line class="wac-h-trim" x1="6.6" y1="8" x2="6.6" y2="48"/>`;
  /* the seats */
  g+='<g class="wac-seats">'+order.map(R=>{const p=pos[R.id];if(!p)return '';const s=by[R.id],chair=R.id===chReg,mine=me.reg===R.id,voted=who.has(R.id);
    const lab=`${R.name}: ${s?`${s.nm}${chair?', Chair of the Council':''}${mine?', your seat':''}${voted?', has voted':''}`:regDisabled(R.id)?'not open yet, the seat is empty':'no Delegate, the seat is empty'}`;
    return `<g class="wac-seat${s?'':' empty'}${chair?' chair':''}${mine?' mine':''}${voted?' voted':''}${WAC_CH.sel===R.id?' sel':''}" data-wac-seat="${R.id}" tabindex="0" role="button" aria-label="${esc(lab)}" style="--rc:${wacCol(R.id)};--i:${p.i}" transform="translate(${p.x} ${p.y})">
      <g transform="rotate(${p.rot})">${chair?'<rect class="wac-ring" x="-9.8" y="-11" width="19.6" height="16.6" rx="3.2"/>':''}${mine?'<rect class="wac-youring" x="-9" y="-10.2" width="18" height="15" rx="2.8"/>':''}
        <rect class="wac-chairbk" x="-4.6" y="-8.6" width="9.2" height="4.4" rx="2.1"/><rect class="wac-desk" x="-7" y="-4.2" width="14" height="7.8" rx="1.6"/><rect class="wac-plate" x="-4.4" y="1" width="8.8" height="1.7" rx=".6"/>
      </g>${voted?(()=>{const a=p.rot*Math.PI/180,c=Math.cos(a),n=Math.sin(a);return `<g class="wac-tick" transform="translate(${(6.4*c+4.6*n).toFixed(2)} ${(6.4*n-4.6*c).toFixed(2)})"><circle r="2.9"/><path d="M-1.4 0l1 1.1 1.9-2.1"/></g>`;})():''}</g>`;}).join('')+'</g>';
  /* the desks kept for the regions to come: no region, no card, nothing to choose */
  if(fut&&fut.length)g+='<g class="wac-futs" aria-hidden="true">'+fut.map(p=>`<g class="wac-fut" transform="translate(${p.x} ${p.y}) rotate(${p.rot})"><title>A seat for a region still to come</title><rect class="wac-chairbk" x="-4.6" y="-8.6" width="9.2" height="4.4" rx="2.1"/><rect class="wac-desk" x="-7" y="-4.2" width="14" height="7.8" rx="1.6"/></g>`).join('')+'</g>';
  /* your seat: a tag just behind it, in the gap before the next row */
  const mp=me.reg&&pos[me.reg];
  if(mp){const [x,y]=wacPt(mp.r+13.5,mp.deg);g+=`<g class="wac-youtag" transform="translate(${x} ${y})" aria-hidden="true"><rect x="-7.4" y="-3.1" width="14.8" height="6.2" rx="3.1"/><text y="1.6" text-anchor="middle">YOU</text></g>`;}
  /* how they voted: a line from each seat to the region it chose, and each region's count on its desk */
  if(H){const got={};
    for(const [f,t] of Object.entries(H.b||{})){const a=pos[f],b=pos[t];if(!a||!b)continue;got[t]=(got[t]||0)+1;
      const cx=(a.x+b.x)/2*.42,cy=(a.y+b.y)/2*.42-6,dx=b.x-cx,dy=b.y-cy,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,ex=b.x-ux*7,ey=b.y-uy*7;
      g+=`<g class="wac-vline" style="--rc:${wacCol(f)}"><path d="M${a.x} ${a.y}Q${cx.toFixed(2)} ${cy.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}"/><path class="wac-vhead" d="M${ex.toFixed(2)} ${ey.toFixed(2)}l${(-ux*4-uy*2.2).toFixed(2)} ${(-uy*4+ux*2.2).toFixed(2)}l${(uy*4.4).toFixed(2)} ${(-ux*4.4).toFixed(2)}Z"/></g>`;}
    for(const [t,k] of Object.entries(got)){const p=pos[t];g+=`<g class="wac-vcount" transform="translate(${p.x} ${p.y})"><circle r="4.6"/><text y="1.7" text-anchor="middle">${k}</text></g>`;}}
  /* the rostrum: the platform, the lectern with the seal, the chair's flag or a plaque, the gavel, the ballot box */
  g+=`<ellipse class="wac-h-plat" cx="0" cy="6" rx="30" ry="9.5"/><ellipse class="wac-h-plat2" cx="0" cy="3.5" rx="24" ry="7"/>
    <path class="wac-h-lect" d="M-11 -24H11L9 3H-9Z"/><rect class="wac-h-lectop" x="-13.5" y="-27.4" width="27" height="4.2" rx="1.2"/>`;
  if(C){const fl=C.fl?flagSVG(C.fl,'Flag of '+C.nm).replace(/^<svg /,'<svg x="-8.4" y="-22.4" width="16.8" height="11.6" '):'';
    g+=fl?`<rect class="wac-h-cloth" x="-8.9" y="-22.9" width="17.8" height="12.6" rx=".6"/>${fl}`:`<rect class="wac-h-cloth on" x="-8.4" y="-22.4" width="16.8" height="11.6" style="--rc:${wacCol(chReg)}"/>`;
    g+=`<line class="wac-h-fringe" x1="-8.4" y1="-10.2" x2="8.4" y2="-10.2"/>${wacSealSVG(0,-3.6,4.6)}<g class="wac-h-gavel" transform="translate(5.6 -29.4) rotate(-10) scale(.85)"><rect x="-4" y="-1.4" width="6.2" height="2.8" rx=".7"/><rect x="2" y="-.5" width="6" height="1" rx=".5"/></g>`;}
  else g+=`${wacSealSVG(0,-14.5,6.2)}<rect class="wac-h-plaque" x="-9.4" y="-5.6" width="18.8" height="5.6" rx=".8"/><text class="wac-h-plaquet" x="0" y="-1.6" text-anchor="middle">VACANT</text>`;
  if(V.on&&n&&!H){const k=Math.min(n,who.size||V.cast||0),h=8*k/n;
    g+=`<g class="wac-h-box" transform="translate(23 -6)"><title>${k} of ${n} seats have voted</title><rect class="wac-h-boxb" x="-6" y="-7" width="12" height="10" rx="1"/><rect class="wac-h-boxfill" x="-5" y="${(2-h).toFixed(2)}" width="10" height="${h.toFixed(2)}"/><rect class="wac-h-slot" x="-3.6" y="-7.6" width="7.2" height="1.2" rx=".5"/><text x="0" y="9.6" text-anchor="middle">${k}/${n}</text></g>`;}
  /* the count of seats, over the rostrum */
  if(!H)g+=`<text class="wac-h-num" x="0" y="-45" text-anchor="middle">${n}<tspan class="wac-h-of" dx="1.5">/ ${wacSeatTotal()}</tspan></text><text class="wac-h-lbl" x="0" y="-38.5" text-anchor="middle">SEATS FILLED</text>`;
  return g;
}
/* the Council's seal: a globe in a gold ring */
function wacSealSVG(x,y,r){return `<g class="wac-h-seal" transform="translate(${x} ${y})"><circle r="${r}"/><circle class="wac-h-sealin" r="${(r*.62).toFixed(2)}"/><ellipse class="wac-h-sealin" rx="${(r*.28).toFixed(2)}" ry="${(r*.62).toFixed(2)}"/><line class="wac-h-sealin" x1="${(-r*.62).toFixed(2)}" x2="${(r*.62).toFixed(2)}"/></g>`;}
/* the last count with ballots, for "How they voted" */
function wacLast(st){const h=(st.hist||[])[0];return h&&h.b&&Object.keys(h.b).length?h:null;}
function wacHemi(st){
  const M=wacSeatMap(st),anim=!WAC_CH.seen;WAC_CH.seen=true;const by=Object.fromEntries((st.seats||[]).map(x=>[x.reg,x])),chReg=st.ch&&by[st.ch.reg]?st.ch.reg:'';
  const V=st.vote||{},L=wacLast(st),mode=WAC_CH.mode==='last'&&L?'last':'seats';if(mode!=='last')WAC_CH.mode='seats';
  const seg=L?`<div class="seg wac-chmode" role="group" aria-label="What the chamber shows"><button type="button" class="${mode==='seats'?'on':''}" data-act="wac-chmode" data-v="seats" aria-pressed="${mode==='seats'}">The seats</button><button type="button" class="${mode==='last'?'on':''}" data-act="wac-chmode" data-v="last" aria-pressed="${mode==='last'}">How they voted in ${esc(wacMonthName(L.m))}</button></div>`:'';
  const C=chReg?by[chReg]:null,n=(st.seats||[]).length;
  const nf=M.fut.length,label=`The Council chamber: ${n} of ${wacSeatTotal()} seats filled${C?`, ${C.nm} of ${wacRegName(chReg)} in the chair`:', the chair empty'}${V.on?`, ${(V.who||[]).length||V.cast||0} seats have voted`:''}. Seats run from the far north on the left to the south on the right.${nf?` ${nf===1?'One seat':nf+' seats'} in the back row ${nf===1?'is':'are'} kept for regions still to come.`:''}`;
  const mini=(cls,extra)=>`<svg viewBox="-9 -10 18 16" width="20" height="17" aria-hidden="true"><g class="wac-seat ${cls}" style="--rc:#7a8aa0">${extra||''}<rect class="wac-chairbk" x="-4.6" y="-8.6" width="9.2" height="4.4" rx="2.1"/><rect class="wac-desk" x="-7" y="-4.2" width="14" height="7.8" rx="1.6"/><rect class="wac-plate" x="-4.4" y="1" width="8.8" height="1.7" rx=".6"/></g></svg>`;
  const legend=`<ul class="wac-legend"><li>${mini('')}A Delegate in the seat</li><li>${mini('empty')}No Delegate</li>${C?`<li>${mini('chair','<rect class="wac-ring" x="-8.6" y="-9.6" width="17.2" height="14.8" rx="3"/>')}The chair</li>`:''}${(st.me||{}).seat?`<li>${mini('mine','<rect class="wac-youring" x="-8.4" y="-9.4" width="16.8" height="14.4" rx="2.8"/>')}Your seat</li>`:''}${V.on?`<li><svg viewBox="-4 -4 8 8" width="14" height="14" aria-hidden="true"><g class="wac-tick"><circle r="3.4"/><path d="M-1.5 0l1 1.1 1.9-2.1"/></g></svg>Has voted (the choice stays secret)</li>`:''}${mode==='last'?'<li><svg viewBox="0 0 20 8" width="22" height="9" aria-hidden="true"><path d="M1 6Q10 0 17 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>A ballot, to the region it chose</li>':''}${nf?'<li><svg viewBox="-9 -10 18 16" width="20" height="17" aria-hidden="true"><g class="wac-fut"><rect class="wac-chairbk" x="-4.6" y="-8.6" width="9.2" height="4.4" rx="2.1"/><rect class="wac-desk" x="-7" y="-4.2" width="14" height="7.8" rx="1.6"/></g></svg>Kept for a region still to come</li>':''}</ul>`;
  if(WAC_CH.sel)setTimeout(()=>wacChShow(WAC_CH.sel,WAC_CH.pin),0);
  return `<div class="wac-hemi-wrap">${seg}<figure class="wac-hemi${anim?' anim':''}${mode==='last'?' last':''}" id="wac-hemi"><svg viewBox="-182 -190 364 236" role="group" aria-label="${esc(label)}">${wacHall(st,M)}</svg>
    <div class="wac-seatcard" id="wac-seatcard" hidden></div></figure>${legend}<p class="hint wac-hemi-note">Seats run from the far north of the world on the left to the south on the right. Choose a seat to see who holds it.</p></div>`;
}
/* the card of one seat, over the chamber, and its Delegate lit in the list below */
function wacChCard(reg){
  const st=WAC.st;if(!st)return '';const R=REG_BY_ID[reg];if(!R)return '';const s=(st.seats||[]).find(x=>x.reg===reg),me=st.me||{},chair=st.ch&&st.ch.reg===reg&&!!s,V=st.vote||{},voted=V.on&&(V.who||[]).includes(reg);
  if(!s)return `<p class="wac-sc-r"><span class="wac-dot" style="--rc:${wacCol(reg)}"></span><b>${esc(R.name)}</b></p><p class="hint">${regDisabled(reg)?`${esc(cap1(R.the||R.name))} is not open yet. Its seat waits for its first players, and then for a Delegate endorsed in its Assembly.`:`No Delegate: the seat is empty until a player of ${esc(R.the||R.name)} is endorsed as Delegate in its Assembly.`}</p>`;
  return `<p class="wac-sc-r"><span class="wac-dot" style="--rc:${wacCol(reg)}"></span>${esc(R.name)}</p><p class="wac-sc-n">${wacFlag(s,s.nm)}<b>${esc(s.nm)}</b></p>
    <p class="wac-sc-chips">${chair?`<span class="chip wac-chip">${wacGavelSVG(11)} Chair</span>`:''}${me.reg===reg?'<span class="chip you">You</span>':''}${voted?'<span class="chip ok">Has voted</span>':''}</p>
    <p class="hint">In the seat since ${esc(fmtDate(s.t))} · ${s.k} ${s.k===1?'endorsement':'endorsements'}</p>`;
}
function wacChShow(reg,pin){
  const fig=document.getElementById('wac-hemi'),card=document.getElementById('wac-seatcard');if(!fig||!card)return;
  if(!reg){card.hidden=true;for(const el of document.querySelectorAll('.wac-seat.sel,.wac-del.sel'))el.classList.remove('sel');WAC_CH.sel='';WAC_CH.pin=false;return;}
  const seat=fig.querySelector(`[data-wac-seat="${reg}"]`);if(!seat)return;
  WAC_CH.sel=reg;WAC_CH.pin=!!pin;
  for(const el of document.querySelectorAll('.wac-seat.sel,.wac-del.sel'))el.classList.remove('sel');
  seat.classList.add('sel');const li=document.querySelector(`.wac-del[data-wac-reg="${reg}"]`);if(li)li.classList.add('sel');
  card.innerHTML=wacChCard(reg);card.hidden=false;card.classList.toggle('peek',!pin);
  /* on a phone the card sits under the chamber (static); elsewhere over the seat, above it when there is room */
  if(getComputedStyle(card).position==='static'){card.style.left=card.style.top='';return;}
  const f=fig.getBoundingClientRect(),r=seat.getBoundingClientRect(),cw=card.offsetWidth,ch=card.offsetHeight;
  let x=r.left+r.width/2-f.left-cw/2,y=r.top-f.top-ch-8;if(y<4)y=r.bottom-f.top+8;
  x=Math.max(6,Math.min(f.width-cw-6,x));card.style.left=x+'px';card.style.top=Math.max(4,Math.min(f.height-ch-4,y))+'px';
}
document.addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.wac-hemi .wac-seat[data-wac-seat]');if(s&&!WAC_CH.pin)wacChShow(s.dataset.wacSeat,false);});
document.addEventListener('mouseout',e=>{const f=e.target.closest&&e.target.closest('.wac-hemi');if(f&&!WAC_CH.pin&&!(e.relatedTarget&&f.contains(e.relatedTarget)))wacChShow('');});
document.addEventListener('focusin',e=>{const s=e.target.closest&&e.target.closest('.wac-hemi .wac-seat[data-wac-seat]');if(s)wacChShow(s.dataset.wacSeat,WAC_CH.pin);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&WAC_CH.sel&&document.getElementById('wac-hemi')){wacChShow('');return;}
  const s=e.target.closest&&e.target.closest('.wac-hemi .wac-seat[data-wac-seat],.wac-del[data-wac-reg]');if(!s||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();s.click();});
/* a press focuses its seat (focusin), which moves a pinned card to it before the click: the click asks which seat was
   pinned when the press began, so choosing another seat opens its card and choosing the same one again closes it (a
   keyboard's Enter, with no press, asks the card as it is) */
document.addEventListener('pointerdown',()=>{WAC_CH.press=WAC_CH.pin?WAC_CH.sel:'';},true);
document.addEventListener('click',e=>{
  const s=e.target.closest&&e.target.closest('.wac-hemi .wac-seat[data-wac-seat]');
  if(s){const reg=s.dataset.wacSeat,was=e.detail?WAC_CH.press:WAC_CH.pin?WAC_CH.sel:'';if(was===reg){wacChShow('');return;}wacChShow(reg,true);
    const li=document.querySelector(`.wac-del[data-wac-reg="${reg}"]`);if(li){li.classList.remove('flash');void li.offsetWidth;li.classList.add('flash');}return;}
  const li=e.target.closest&&e.target.closest('.wac-del[data-wac-reg]');
  if(li&&!e.target.closest('button,a')){const fig=document.getElementById('wac-hemi');if(fig){const r=fig.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)fig.scrollIntoView({block:'center',behavior:'smooth'});}
    setTimeout(()=>wacChShow(li.dataset.wacReg,true),fig&&fig.getBoundingClientRect().top<0?380:0);return;}
  if(WAC_CH.pin&&!(e.target.closest&&e.target.closest('#wac-seatcard'))&&document.getElementById('wac-hemi'))wacChShow('');
});
function wacChairBox(st,now){
  const me=st.me||{},by=Object.fromEntries((st.seats||[]).map(x=>[x.reg,x])),C=st.ch&&by[st.ch.reg]?by[st.ch.reg]:null,W=st.win||wacWin(now);
  const empty=!st.term?`The first vote for the chair opens on ${esc(wacUTC(wacOpenAt(st.first||WAC_FIRST)))}. Until then the chair stands empty.`:'No region at the head of the count has a Delegate, so the chair stands empty until one does or the next vote.';
  const msg=st.msg&&st.msg.x?`<blockquote class="wac-msg"><span class="lbl">From the chair</span> “${esc(st.msg.x)}” <span class="hint">${esc(st.msg.nm||'')} · ${esc(rel(st.msg.t))}</span></blockquote>`:'';
  const form=me.chair?`<form class="wac-form" data-wacf="addr" data-act-form="wac-addr"><label class="lbl" for="wac-addr">The chair’s address, on this page and the World page</label>
    <textarea class="input" id="wac-addr" name="x" maxlength="300" rows="2" placeholder="A word to every region from the chair">${esc(WAC.f.addr!=null?WAC.f.addr:(st.msg&&st.msg.id===S.uid?st.msg.x:''))}</textarea>
    <div class="row"><button class="btn small" data-act="wac-addr"${WAC.act?' disabled':''}>Save the address</button>${st.msg?`<button class="btn ghost small" data-act="wac-addr" data-v="clear"${WAC.act?' disabled':''}>Take it down</button>`:''}<span class="hint">Once an hour, 300 characters.</span></div></form>`:'';
  return `<section class="wac-chair${C?'':' none'}"><span class="wac-seal" aria-hidden="true">${wacGavelSVG(18)} Chair</span>
    <p class="eyebrow">Chair of the Council${st.term?' · '+esc(wacMonthName(st.term))+' term':''}</p>
    ${C?`<h2 class="wac-chair-n">${wacFlag(C,C.nm)}${esc(C.nm)}</h2><p>Delegate of ${esc(wacRegName(C.reg))}, in the chair since ${esc(fmtDate(st.ch.t))}. The chair belongs to ${esc(wacRegName(C.reg))}: if another nation becomes its Delegate, it takes the chair with the seat.</p>`:`<h2 class="wac-chair-n">The chair stands empty</h2><p>${empty}</p>`}
    <p class="hint">${W.on?`The vote for the chair is open until ${esc(wacUTC(W.close))}.`:`The next vote for the chair opens on ${esc(wacUTC(W.open))} and closes on ${esc(wacUTC(W.close))}, when the new chair takes office.`}</p>${msg}${form}</section>`;
}
function wacChamberHTML(st,now){
  const S2=wacSeatsList(st),me=st.me||{},chReg=st.ch&&S2.some(x=>x.reg===st.ch.reg)?st.ch.reg:'',filled=new Set(S2.map(x=>x.reg));
  const priorities=(st.agenda||[]).filter(x=>x.pin&&!x.cl&&!x.mo);
  const empty=REGIONS.filter(R=>!filled.has(R.id)).map(R=>R.name).sort();
  const rows=S2.map(x=>`<li class="wac-del${x.reg===me.reg?' me':''}${x.reg===chReg?' chair':''}${WAC_CH.sel===x.reg?' sel':''}" data-wac-reg="${esc(x.reg)}" tabindex="0" title="Find ${esc(x.nm)}’s seat in the chamber"><span class="wac-dot" style="--rc:${wacCol(x.reg)}" aria-hidden="true"></span>${wacFlag(x,x.nm)}
    <span class="wac-del-n"><span class="wac-del-h"><b>${esc(x.nm)}</b>${x.reg===chReg?`<span class="chip wac-chip">${wacGavelSVG(12)} Chair</span>`:''}${x.reg===me.reg?'<span class="chip you">You</span>':''}</span><span class="wac-del-s">${esc(wacRegName(x.reg))} · in the seat since ${esc(fmtDate(x.t))} · ${x.k} ${x.k===1?'endorsement':'endorsements'}</span></span></li>`).join('');
  return `${wacChairBox(st,now)}<section class="section wac-box"><h2 class="h2">The chair’s priorities</h2>${priorities.length?`<ul>${priorities.map(x=>`<li>${esc(x.ti)}</li>`).join('')}</ul>`:'<p class="hint">No matters are pinned yet. The Chair can pin up to three matters on the Agenda.</p>'}<p class="hint">${me.chair?'Welcome discussion, pin the matters needing attention and use your address to keep the regions informed. ':''}<button class="linkish" data-act="wac-tab" data-v="agenda">See the agenda</button></p></section><section class="section"><h2 class="h2">The chamber</h2>${wacHemi(st)}</section>
    <section class="section"><h2 class="h2">The Delegates</h2>${S2.length?`<ul class="wac-dels">${rows}</ul>`:'<p class="hint">No region has a Delegate yet.</p>'}
    ${empty.length?`<details class="wac-more"><summary>${empty.length===1?'One region has':empty.length+' regions have'} no Delegate, so ${empty.length===1?'its seat is':'their seats are'} empty</summary><p class="hint">${esc(list(empty))}.</p></details>`:''}
    <p class="hint">Talk with the other Delegates in the chat’s Council tab. <button class="linkish" data-act="wac-chat">Open the Council chat</button></p></section>`;
}
/* the election: the ballot, the statements, the last counts */
function wacVoteHTML(st,now){
  const V=st.vote||{},W=st.win||wacWin(now),me=st.me||{},S2=wacSeatsList(st),mine=V.mine&&V.mine.v,stm=V.st||{};
  const cands=S2.filter(x=>x.reg!==me.reg),sel=WAC.sel||mine||'';
  const status=W.on?`<p class="wac-status on"><b>The vote is open</b> until ${esc(wacUTC(W.close))}, ${esc(fmtWait(Math.max(0,W.close-now)))} from now. ${V.cast===1?'One seat has':V.cast+' seats have'} voted so far; the ballots stay secret until the close.</p>`
    :`<p class="wac-status"><b>The next vote opens on ${esc(wacUTC(W.open))}</b> and runs for the last ${WAC_VOTE_DAYS} days of the month, to ${esc(wacUTC(W.close))}. Every seat may vote for another region; the region with the most ballots takes the chair on the 1st and holds it until the next close.</p>`;
  const opts=cands.map(x=>`<li><label class="wac-cand${sel===x.reg?' on':''}"><input type="radio" name="wac-v" value="${esc(x.reg)}" data-wacf="v"${sel===x.reg?' checked':''}${W.on&&me.seat?'':' disabled'}>
    <span class="wac-dot" style="--rc:${wacCol(x.reg)}" aria-hidden="true"></span><span><b>${esc(wacRegName(x.reg))}</b> <span class="hint">${esc(x.nm)}</span>${stm[x.reg]?`<span class="wac-stm">“${esc(stm[x.reg].x)}”</span>`:''}</span></label></li>`).join('');
  const ballot=me.seat?`<section class="section wac-box"><h2 class="h2">${esc(wacRegName(me.reg))}’s ballot</h2>
    ${mine?`<p>Your seat has voted for <b>${esc(wacRegName(mine))}</b>${V.mine.t?' ('+esc(rel(V.mine.t))+')':''}. You can change it until the close.</p>`:W.on?'<p>Your seat has not voted yet. Choose a region other than your own.</p>':''}
    ${cands.length?`<form data-wacf="ballot"><ul class="wac-cands">${opts}</ul>${W.on?`<div class="row"><button class="btn small" data-act="wac-vote"${WAC.act||!sel?' disabled':''}>${mine?'Change the ballot':'Cast the ballot'}</button>${mine?`<button class="btn ghost small" data-act="wac-vote" data-v="clear"${WAC.act?' disabled':''}>Take it back</button>`:''}</div>`:''}</form>`:'<p class="hint">No other region has a Delegate yet, so there is nobody to vote for.</p>'}</section>
    <section class="section wac-box"><h2 class="h2">Your statement</h2><p class="hint">One line beside ${esc(wacRegName(me.reg))} on every ballot of the ${esc(wacMonthName(V.m||W.m))} vote: why the chair should be yours.</p>
    <form class="wac-form" data-wacf="st"><label class="u-sr" for="wac-st">Your statement</label><input class="input" id="wac-st" maxlength="200" value="${esc(WAC.f.st!=null?WAC.f.st:(stm[me.reg]?stm[me.reg].x:''))}" placeholder="Up to 200 characters">
    <div class="row"><button class="btn small" data-act="wac-st"${WAC.act?' disabled':''}>Save the statement</button></div></form></section>`
    :`<section class="section wac-box"><h2 class="h2">The candidates</h2>${cands.length?`<ul class="wac-cands">${opts}</ul>`:'<p class="hint">No region has a Delegate yet.</p>'}</section>`;
  return `${status}<p class="hint">Each region has one ballot, for another region with a Delegate. Voting runs for the last ${WAC_VOTE_DAYS} days of each month and closes at 00:00 UTC on the first. Ballots are secret until the close.</p>${ballot}<section class="section"><h2 class="h2">Past counts</h2>${wacHistHTML(st.hist||[])}</section>`;
}
function wacHistHTML(H){
  if(!H.length)return '<p class="hint">No vote has closed yet.</p>';
  return H.map((h,i)=>{const rows=(h.rank||[]).filter(r=>h.n&&h.n[r]).map(r=>`<li><span class="wac-dot" style="--rc:${wacCol(r)}" aria-hidden="true"></span>${esc(wacRegName(r))} <b>${h.n[r]}</b></li>`).join('');
    const bal=Object.entries(h.b||{}).sort((a,b)=>wacRegName(a[0]).localeCompare(wacRegName(b[0]))).map(([f,t])=>`<li>${esc(wacRegName(f))} → ${esc(wacRegName(t))}</li>`).join('');
    const head=`${esc(wacMonthName(h.m))}: ${h.rank&&h.rank[0]?(rows?`${esc(wacRegName(h.rank[0]))} heads the count`:`no ballots, ${esc(wacRegName(h.rank[0]))} keeps the chair`):'no ballots'}`;
    return `<details class="wac-hist"${i===0?' open':''}><summary>${head}</summary>${rows?`<ol class="wac-count">${rows}</ol>`:''}${bal?`<p class="lbl">How each seat voted</p><ul class="wac-bal">${bal}</ul>`:''}</details>`;}).join('');
}
/* the agenda */
function wacReplyHTML(r,it,st){
  return `<li class="wac-r${r.cl?' cut':''}"><p class="wac-r-h"><span class="wac-dot" style="--rc:${wacCol(r.ar)}" aria-hidden="true"></span><b>${esc(r.an||'A nation')}</b>${r.ae?' <span class="chip">Envoy</span>':''} <span class="hint">${esc(wacRegName(r.ar))} · ${esc(rel(r.t))}</span></p>${r.cl?'<p class="hint">Removed by a moderator.</p>':`<p>${esc(r.x).replace(/\n/g,'<br>')}</p>`}</li>`;
}
function wacItemHTML(it,st,now){
  const me=st.me||{},chair=!!me.chair,mine=it.a===S.uid,rx=it.rx||{},myRx=rx[S.uid]||'',cnt=k=>Object.values(rx).filter(v=>v===k).length,R=it.r||[];
  const tools=me.seat||me.envoy?`<div class="row wac-tools">${WAC_RX.map(([k,e,l])=>`<button type="button" class="btn ghost small wac-rx${myRx===k?' on':''}" data-act="wac-react" data-id="${esc(it.id)}" data-v="${k}" aria-pressed="${myRx===k}" title="${l}" aria-label="${l}: ${cnt(k)}">${e} ${cnt(k)}</button>`).join('')}
    ${chair&&!it.cl?`<button type="button" class="btn ghost small" data-act="wac-pin" data-id="${esc(it.id)}" data-v="${it.pin?'off':'on'}">${it.pin?'Unpin':'Pin'}</button>`:''}
    ${(chair||mine)&&!it.cl?`<button type="button" class="btn ghost small" data-act="wac-close" data-id="${esc(it.id)}" data-v="on">Close</button>`:''}${chair&&it.cl&&!it.mo?`<button type="button" class="btn ghost small" data-act="wac-close" data-id="${esc(it.id)}" data-v="off">Open again</button>`:''}</div>`
    :`<p class="hint">${WAC_RX.map(([k,e])=>`${e} ${cnt(k)}`).join(' · ')}</p>`;
  const more=R.length>4?`<details class="wac-more"><summary>${R.length-3} earlier replies</summary><ul class="wac-rs">${R.slice(0,-3).map(r=>wacReplyHTML(r,it,st)).join('')}</ul></details>`:'';
  const shown=R.length>4?R.slice(-3):R;
  const reply=(me.seat||me.envoy)&&!it.cl?`<form class="wac-form wac-reply" data-wacf="r-${esc(it.id)}"><label class="u-sr" for="wac-r-${esc(it.id)}">Reply</label><textarea class="input" id="wac-r-${esc(it.id)}" rows="2" maxlength="600" placeholder="Reply for ${esc(wacRegName(me.reg))}">${esc(WAC.f['r-'+it.id]||'')}</textarea><div class="row"><button class="btn small" data-act="wac-reply" data-id="${esc(it.id)}"${WAC.act?' disabled':''}>Reply</button></div></form>`:'';
  return `<article class="wac-item${it.pin?' pin':''}${it.cl?' shut':''}" id="wac-a-${esc(it.id)}"><header><p class="wac-item-k">${it.pin?'<span class="chip ok">Pinned by the chair</span> ':''}${it.cl?'<span class="chip">Closed</span> ':''}</p>
    <h3 class="wac-item-t">${esc(it.ti)}</h3><p class="hint"><span class="wac-dot" style="--rc:${wacCol(it.ar)}" aria-hidden="true"></span> ${esc(it.an||'A nation')}${it.ae?', Envoy':''} of ${esc(wacRegName(it.ar))} · ${esc(rel(it.t))}${R.length?` · ${R.length} ${R.length===1?'reply':'replies'}`:''}</p></header>
    ${it.mo?'<p class="hint">Removed by a moderator.</p>':`<p class="wac-item-x">${esc(it.x).replace(/\n/g,'<br>')}</p>`}${tools}${R.length?`${more}<ul class="wac-rs">${shown.map(r=>wacReplyHTML(r,it,st)).join('')}</ul>`:''}${reply}</article>`;
}
function wacAgendaHTML(st,now){
  const me=st.me||{},L=(st.agenda||[]).slice().sort((a,b)=>(b.pin-a.pin)||(a.cl-b.cl)||b.la-a.la);
  const form=me.seat||me.envoy?`<section class="section wac-box"><h2 class="h2">Raise a matter</h2><p class="hint">A matter between the regions: a border, a war, a trade rule, a festival. Every seat can read and reply. This starts a discussion, not a vote. The chair pins up to ${WAC_PINS}.</p>
    <form class="wac-form" data-wacf="ag"><label class="lbl" for="wac-ag-ti">Title</label><input class="input" id="wac-ag-ti" maxlength="80" value="${esc(WAC.f.agTi||'')}">
    <label class="lbl" for="wac-ag-x">The matter</label><textarea class="input" id="wac-ag-x" rows="4" maxlength="1000">${esc(WAC.f.agX||'')}</textarea>
    <div class="row"><button class="btn small" data-act="wac-post"${WAC.act?' disabled':''}>Put it on the agenda</button><span class="hint">Four a day for each seat.</span></div></form></section>`:'';
  return `${form}<section class="section"><h2 class="h2">On the agenda</h2>${L.length?L.map(it=>wacItemHTML(it,st,now)).join(''):'<p class="hint">Nothing is on the agenda yet.</p>'}</section>`;
}
/* the motions: council resolutions and edict ideas */
function wacTallyOf(v){const L=Object.values(v||{});return {y:L.filter(x=>x&&x.v===1).length,n:L.filter(x=>x&&x.v===-1).length,a:L.filter(x=>x&&x.v===0).length};}
function wacMotionHTML(m,st,now){
  const me=st.me||{},open=m.st==='open'&&m.u>now,T=wacTallyOf(m.v),need=wacNeed((st.seats||[]).length),mv=me.reg&&m.v&&m.v[me.reg]?m.v[me.reg].v:null;
  const kind=m.k==='edict'?'<span class="chip wac-chip-ed">Edict idea</span>':m.k==='lane'?'<span class="chip">Air lane</span>':'<span class="chip">Resolution</span>';
  const stc=open?`<span class="chip ok">Open</span>`:m.st==='passed'?'<span class="chip ok">Passed</span>':m.st==='withdrawn'?'<span class="chip">Withdrawn</span>':'<span class="chip">Failed</span>';
  const opts=m.k==='edict'&&(m.o||[]).length?`<ol class="wac-opts">${m.o.map(o=>`<li>${esc(o.t)}${o.fx?`<span class="hint"> What it should do: ${esc(o.fx)}</span>`:''}</li>`).join('')}</ol>`:'';
  const who=Object.entries(m.v||{}).sort((a,b)=>wacRegName(a[0]).localeCompare(wacRegName(b[0]))).map(([r,x])=>`<li>${esc(wacRegName(r))}: <b>${x.v===1?'For':x.v===-1?'Against':'Abstains'}</b></li>`).join('');
  const vb=(v,l)=>`<button type="button" class="btn small ${mv===v?'':'ghost'}" data-act="wac-mv" data-id="${esc(m.id)}" data-v="${v}" aria-pressed="${mv===v}"${WAC.act?' disabled':''}>${l}</button>`;
  const ad=m.k==='edict'&&m.st==='passed'?`<p class="wac-ad ${esc((m.ad&&m.ad.st)||'waiting')}"><b>${esc(WAC_IDEA_ST[(m.ad&&m.ad.st)||'waiting']||'With the Edictum team')}</b>${m.ad&&m.ad.note?': '+esc(m.ad.note):''}</p>`:'';
  return `<article class="wac-mo${open?' open':''}" id="wac-m-${esc(m.id)}"><p class="wac-item-k">${kind} ${stc}${m.k==='edict'&&m.cat?` <span class="hint">${esc(WAC_CAT[m.cat]||'')}</span>`:''}</p>
    <h3 class="wac-item-t">${esc(m.ti)}</h3><p class="hint">Tabled by ${esc(m.bn||'a nation')} of ${esc(wacRegName(m.reg))} · ${esc(fmtDate(m.t))}${open?` · closes ${esc(fmtDate(m.u))}, ${esc(fmtTime(m.u))}`:m.f?' · decided '+esc(fmtDate(m.f)):''}</p>
    ${m.cl?'<p class="hint">Removed by a moderator.</p>':`<p class="wac-item-x">${esc(m.x).replace(/\n/g,'<br>')}</p>${opts}`}
    <p class="wac-tally"><b>${T.y}</b> for · <b>${T.n}</b> against · <b>${T.a}</b> abstaining${open?` · <span class="hint">needs ${need} for to pass</span>`:''}</p>${open?`<p class="hint">If passed: ${m.k==='edict'?'Sent to the Edictum team for review; it is not automatically added to the game.':m.k==='lane'?(m.cl?'No links start between the two regions for two weeks, and those there are rest.':'The lane is open again at once.'):'Published as a statement in every region’s Daily Dispatch.'}</p>`:''}${me.seat?`<p class="hint">Your region’s vote: ${mv===1?'For':mv===-1?'Against':mv===0?'Abstain':'Not yet cast'}.</p>`:''}${ad}
    ${open&&me.seat?`<div class="row" role="group" aria-label="${esc(wacRegName(me.reg))}’s vote">${vb(1,'For')}${vb(-1,'Against')}${vb(0,'Abstain')}${m.reg===me.reg?`<button type="button" class="btn ghost small" data-act="wac-withdraw" data-id="${esc(m.id)}"${WAC.act?' disabled':''}>Withdraw</button>`:''}</div>`:''}
    ${who?`<details class="wac-more"><summary>How the seats voted</summary><ul class="wac-bal">${who}</ul></details>`:''}</article>`;
}
function wacMotionFormHTML(st){
  const k=WAC.f.mk;if(!k)return `<div class="row"><button class="btn small" data-act="wac-mk" data-v="res">Table a resolution</button><button class="btn small" data-act="wac-mk" data-v="edict">Propose an edict</button><button class="btn small" data-act="wac-mk" data-v="lane">Close or open an air lane</button></div>`;
  if(k==='lane'){const R=REGIONS.filter(r=>WORLD_AT[r.id]&&!regDisabled(r.id)),sel=(id,l,d)=>`<label class="lbl" for="wac-${id}">${l}</label><select class="input" id="wac-${id}">${R.map(r=>`<option value="${esc(r.id)}"${(WAC.f[id]||d)===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select>`;
    return `<form class="wac-form" data-wacf="mo"><h3 class="h3">An air lane between two regions</h3><p class="hint">While a lane is closed nothing new starts between the two regions, and their flights, trades and world airlines rest. It opens by itself after two weeks, or sooner if the Council says so. Twin cities, consulates and aid flights go on.</p>
      ${sel('la','From',(st.me||{}).reg)}${sel('lb','To',(R.find(r=>r.id!==(st.me||{}).reg)||{}).id)}
      <label class="lbl" for="wac-lc">What the Council does</label><select class="input" id="wac-lc"><option value="1">Close the lane</option><option value="0"${WAC.f.lc==='0'?' selected':''}>Open it again</option></select>
      <label class="lbl" for="wac-mo-x">Why (20 characters or more)</label><textarea class="input" id="wac-mo-x" rows="3" maxlength="1000">${esc(WAC.f.moX||'')}</textarea>
      <div class="row"><button class="btn small" data-act="wac-motion" data-v="lane"${WAC.act?' disabled':''}>Put it to the Council</button><button type="button" class="btn ghost small" data-act="wac-mk" data-v="">Cancel</button></div></form>`;}
  if(k==='res')return `<form class="wac-form" data-wacf="mo"><h3 class="h3">A council resolution</h3><p class="hint">A statement to the world from the Council, printed in every region’s Daily Dispatch if it passes.</p>
    <label class="lbl" for="wac-mo-ti">Title</label><input class="input" id="wac-mo-ti" maxlength="80" value="${esc(WAC.f.moTi||'')}">
    <label class="lbl" for="wac-mo-x">The resolution</label><textarea class="input" id="wac-mo-x" rows="5" maxlength="1000">${esc(WAC.f.moX||'')}</textarea>
    <div class="row"><button class="btn small" data-act="wac-motion" data-v="res"${WAC.act?' disabled':''}>Table it</button><button type="button" class="btn ghost small" data-act="wac-mk" data-v="">Cancel</button></div></form>`;
  const o=Math.max(2,Math.min(4,WAC.f.o|0||2));
  return `<form class="wac-form" data-wacf="mo"><h3 class="h3">An idea for an edict</h3><p class="hint">Write the edict as a nation would meet it: the situation, then two to four answers, each said by an adviser. If the Council passes it, it goes to the Edictum team, who may write it into the game.</p>
    <label class="lbl" for="wac-mo-ti">Title</label><input class="input" id="wac-mo-ti" maxlength="80" value="${esc(WAC.f.moTi||'')}" placeholder="The Lost Lighthouse Keeper">
    <label class="lbl" for="wac-mo-cat">About</label><select class="input" id="wac-mo-cat">${Object.entries(WAC_CAT).map(([c,l])=>`<option value="${c}"${(WAC.f.cat||'gov')===c?' selected':''}>${l}</option>`).join('')}</select>
    <label class="lbl" for="wac-mo-x">The situation</label><textarea class="input" id="wac-mo-x" rows="4" maxlength="700" placeholder="What has happened, and what the government must decide">${esc(WAC.f.moX||'')}</textarea>
    ${[...Array(o)].map((_,i)=>`<fieldset class="wac-opt"><legend>Option ${i+1}</legend><label class="lbl" for="wac-o${i}">What the adviser says</label><textarea class="input" id="wac-o${i}" rows="2" maxlength="240">${esc((WAC.f['o'+i])||'')}</textarea>
      <label class="lbl" for="wac-f${i}">What it should do (optional)</label><input class="input" id="wac-f${i}" maxlength="140" value="${esc((WAC.f['f'+i])||'')}" placeholder="More tourism, less safety"></fieldset>`).join('')}
    <div class="row">${o<4?'<button type="button" class="btn ghost small" data-act="wac-opt" data-v="1">Add an option</button>':''}${o>2?'<button type="button" class="btn ghost small" data-act="wac-opt" data-v="-1">Remove the last option</button>':''}</div>
    <div class="row"><button class="btn small" data-act="wac-motion" data-v="edict"${WAC.act?' disabled':''}>Put it to the Council</button><button type="button" class="btn ghost small" data-act="wac-mk" data-v="">Cancel</button></div></form>`;
}
function wacMotionsHTML(st,now){
  const me=st.me||{},M=st.motions||[],open=M.filter(m=>m.st==='open'&&m.u>now).sort((a,b)=>a.u-b.u),done=M.filter(m=>!(m.st==='open'&&m.u>now)).sort((a,b)=>(b.f||b.t)-(a.f||a.t));
  const need=wacNeed((st.seats||[]).length);
  return `<section class="section wac-box"><h2 class="h2">Put a motion</h2><p>A resolution is a public statement for every region’s Daily Dispatch. An edict idea is sent to the Edictum team for review if it passes; it is not automatically added to the game. An air lane between two regions can be closed, or opened again (World Gateway).</p><p>A motion passes the moment more than half of the filled seats, and at least two, vote For: with ${(st.seats||[]).length} ${(st.seats||[]).length===1?'seat':'seats'} filled, that is ${need}. It fails if that has not happened in three days. The seat that tables it votes For at once. Each seat may have one resolution, one edict idea and one air lane open at a time.</p>
    ${me.seat?wacMotionFormHTML(st):''}</section>
    <section class="section"><h2 class="h2">Before the Council</h2>${open.length?open.map(m=>wacMotionHTML(m,st,now)).join(''):'<p class="hint">No motion is open.</p>'}</section>
    <section class="section"><h2 class="h2">Decided</h2>${done.length?done.map(m=>wacMotionHTML(m,st,now)).join(''):'<p class="hint">Nothing has been decided yet.</p>'}</section>`;
}
/* Read other regions only when this tab is opened; retain the comparison for ten minutes. */
const WAC_WONDERS={rows:null,at:0,busy:false,err:''};
function wacWonderRows(records){
  const by=Object.fromEntries(REGIONS.map(R=>[R.id,[]]));
  for(const x of records){const r=x&&x.n&&x.n.reg;if(by[r])by[r].push(x);}
  return REGIONS.map(R=>{const L=by[R.id],statue=wndState(L,R.id),light=lthState(L,R.id),dam=damState(L,R.id),hall=halTally(L.filter(x=>x.n&&x.n.hal&&x.n.hal.r===R.id));
    const plan=gwsPlanOf(L.filter(x=>x.n&&x.n.gws&&x.n.gws.r===R.id),hall.done>=HAL_N?hall.at:0,Date.now(),R.id);
    const later=GWS_IDS.map(id=>({name:gwsShort(id),state:plan.T[id]||{done:0,frac:0,hands:0},total:GWS_N,open:!!plan.T[id],hands:GWS_HANDS,locked:hall.done>=HAL_N?'Awaiting selection or an earlier wonder':'Locked until the Hall of Edicts is complete'}));
    return {reg:R.id,projects:[{name:'Great Statue',state:statue,total:WND_N,open:true},{name:'Great Lighthouse',state:light,total:LTH_N,open:statue.done>=WND_N||light.who.length>0,hands:LTH_HANDS},{name:'Great Dam',state:dam,total:DAM_N,open:light.done>=LTH_N||dam.who.length>0,hands:DAM_HANDS},{name:'Hall of Edicts',state:hall,total:HAL_N,open:dam.done>=DAM_N||hall.who.length>0,hands:HAL_HANDS},...later]};});
}
async function wacWondersLoad(force){
  const X=WAC_WONDERS;if(X.busy||!S.db||S.mode!=='world'||!force&&X.at&&Date.now()-X.at<WAC_AWAY)return;
  X.busy=true;X.err='';if(S.view==='council'&&WAC.tab==='wonders')render();
  try{const qs=await S.db.collection('nations').get(),L=[];
    if(qs.fromCache)throw new Error('Waiting for a connection.');
    for(const d of qs.docs){const raw=d.data();if(!raw||typeof raw!=='object'||!REG_BY_ID[raw.reg])throw new Error('A nation could not be read.');
      if(!raw.wnd&&!raw.lth&&!raw.dam&&!raw.hal&&!raw.gws&&!raw.mof&&!raw.rno)continue;if(S.mod&&S.mod[d.id]&&S.mod[d.id].hidden&&d.id!==S.uid)continue;
      const n=normalize(raw);if(!n)throw new Error('A nation could not be read.');FADE_ID.set(n,d.id);if(isDormant(n))continue;L.push({id:d.id,n,me:d.id===S.uid});}
    X.rows=wacWonderRows(L);X.at=Date.now();
  }catch(e){X.err='The wonder progress could not be loaded. Try again.';}
  finally{X.busy=false;if(S.view==='council'&&WAC.tab==='wonders')render();}
}
function wacWondersHTML(){
  const X=WAC_WONDERS;if(!X.busy&&!X.err&&(!X.at||Date.now()-X.at>=WAC_AWAY))setTimeout(()=>wacWondersLoad(false),0);
  const cards=(X.rows||[]).map(row=>`<article class="wac-wonder-region"><h3 class="h3">${esc(wacRegName(row.reg))}${row.reg===REG.id?' <span class="chip you">Your region</span>':''}</h3><ul>${row.projects.map(p=>{
    const s=p.state,done=Math.max(0,Math.min(p.total,s.done)),pct=Math.max(0,Math.min(100,Math.floor(s.frac*100)));
    const status=!p.open?(p.locked||'Locked until the previous wonder is complete'):done>=p.total?'Complete':`${done} of ${p.total} phases complete · phase ${done+1}: ${pct}% supplied${p.hands&&s.hands<p.hands?` · ${s.hands} of ${p.hands} contributors needed`:''}`;
    return `<li><b>${esc(p.name)}</b><span class="hint">${esc(status)}</span>${p.open&&done<p.total?`<progress max="100" value="${pct}" aria-label="${esc(p.name)} current phase: ${pct}% supplied"></progress>`:''}</li>`;}).join('')}</ul></article>`).join('');
  return `<section class="section"><h2 class="h2">Wonders across the world</h2><p>Compare each region’s shared wonders. The percentage shows resources supplied to the current phase; later wonders open in the order chosen by each region.</p>${X.at&&X.rows?`<p class="hint">Last checked ${esc(rel(X.at))}. <button type="button" class="linkish" data-act="wac-wonders-refresh">Refresh</button></p>`:''}${X.busy?'<p class="hint" role="status">Gathering wonder progress across the regions…</p>':''}${X.err?`<p class="err" role="alert">${esc(X.err)} <button type="button" class="linkish" data-act="wac-wonders-refresh">Try again</button></p>`:''}${!S.db&&!X.rows?'<p class="hint">Wonder progress needs an online connection.</p>':''}${cards?`<div class="wac-wonders">${cards}</div>`:''}</section>`;
}
function wacRecordsHTML(st,now){
  const C=st.chairs||[],SH=st.sh||[],R=st.res||[];
  const roll=C.length?`<table class="wac-roll"><thead><tr><th scope="col">Term</th><th scope="col">Region in the chair</th><th scope="col">Held by</th></tr></thead><tbody>${C.map(c=>`<tr><td>${esc(wacMonthName(c.m))}</td><td>${c.reg?esc(wacRegName(c.reg)):'<span class="hint">empty</span>'}</td><td>${(c.h||[]).map(h=>esc(h.nm)+(h.reg!==c.reg?` <span class="hint">(${esc(wacRegName(h.reg))})</span>`:'')).join(', ')||'<span class="hint">nobody</span>'}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">No term has begun yet.</p>';
  const seats=SH.length?`<ul class="wac-sh">${SH.map(e=>`<li><span class="hint">${esc(fmtDate(e.t))}</span> ${e.id?`<b>${esc(e.nm)}</b> took ${esc(wacRegName(e.reg))}’s seat${e.p?` from ${esc(e.pn)}`:''}.`:`${esc(e.pn||'Its Delegate')} left ${esc(wacRegName(e.reg))}’s seat, which stands empty.`}</li>`).join('')}</ul>`:'<p class="hint">No seat has changed hands yet.</p>';
  const res=R.length?R.map(r=>`<article class="wac-mo"><h3 class="wac-item-t">${esc(r.ti)}</h3><p class="hint">Passed ${esc(fmtDate(r.t))}, ${r.y} to ${r.n}, on a motion by ${esc(r.bn)} of ${esc(wacRegName(r.reg))}</p><p class="wac-item-x">${esc(r.x||'').replace(/\n/g,'<br>')}</p></article>`).join(''):'<p class="hint">The Council has passed no resolution yet.</p>';
  return `<section class="section"><h2 class="h2">The roll of chairs</h2>${roll}</section><section class="section"><h2 class="h2">Resolutions of the Council</h2>${res}</section><section class="section"><h2 class="h2">Seats changing hands</h2>${seats}</section>`;
}

/* ── the page's controls ── */
function wacVal(id){const el=document.getElementById(id);return el?el.value:'';}
function wacShow(t){if(!WAC_TABS.some(x=>x[0]===t))return;WAC.tab=t;render();try{const h='#council'+(t==='chamber'?'':'/'+t);if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
uxHashView=(f=>function(h){if(h==='council'){WAC.tab='chamber';return 'council';}const m=/^council\/(\w+)$/.exec(h||'');if(m&&WAC_TABS.some(t=>t[0]===m[1])){WAC.tab=m[1];return 'council';}return f.apply(this,arguments);})(uxHashView);
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.id||!el.closest||!el.closest('.wac'))return;
  const k={'wac-addr':'addr','wac-st':'st','wac-ag-ti':'agTi','wac-ag-x':'agX','wac-mo-ti':'moTi','wac-mo-x':'moX','wac-mo-cat':'cat'}[el.id]||(/^wac-r-/.test(el.id)?'r-'+el.id.slice(6):/^wac-[of]\d$/.test(el.id)?el.id.slice(4):'');
  if(k)WAC.f[k]=el.value;});
document.addEventListener('change',e=>{const el=e.target;if(el&&el.name==='wac-v'){WAC.sel=el.value;const b=document.querySelector('[data-act="wac-vote"]:not([data-v])');if(b)b.disabled=!!WAC.act||!el.value;}
  if(el&&el.id==='wac-mo-cat')WAC.f.cat=el.value;const l=el&&/^wac-(l[abc])$/.exec(el.id||'');if(l)WAC.f[l[1]]=el.value;});
document.addEventListener('submit',e=>{if(e.target&&e.target.closest&&e.target.closest('.wac'))e.preventDefault();});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('gv-tab')||!t.closest('.wac'))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=WAC_TABS.findIndex(x=>x[0]===t.dataset.v),L=WAC_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;wacShow(WAC_TABS[j][0]);const b=document.getElementById('wac-tab-'+WAC_TABS[j][0]);if(b)b.focus();});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="wac-"]');if(!el)return;const a=el.dataset.act,v=el.dataset.v,id=el.dataset.id;
  if(el.tagName==='BUTTON'&&el.form)e.preventDefault();
  if(a==='wac-tab'){wacShow(v);return;}
  if(a==='wac-wonders-refresh'){wacWondersLoad(true);return;}
  if(a==='wac-chmode'){WAC_CH.mode=v==='last'?'last':'seats';WAC_CH.sel='';WAC_CH.pin=false;render();return;}
  if(a==='wac-reload'){WAC.err='';wacLoad();render();return;}
  if(a==='wac-chat'){try{RGC.tab='wac';rgcLS('edictum.rgc.tab','wac');rgcOpen(true);}catch(err){}return;}
  if(a==='wac-vote'){const pick=v==='clear'?'':WAC.sel||(document.querySelector('input[name="wac-v"]:checked')||{}).value||'';if(v!=='clear'&&!pick)return;
    wacDo({op:'wacVote',v:pick},pick?`Your seat votes for ${wacRegName(pick)}.`:'Your ballot is taken back.').then(r=>{if(r)WAC.sel='';});return;}
  if(a==='wac-st'){wacDo({op:'wacStatement',x:wacVal('wac-st')},'Your statement is saved.').then(r=>{if(r)delete WAC.f.st;});return;}
  if(a==='wac-addr'){wacDo({op:'wacAddress',x:v==='clear'?'':wacVal('wac-addr')},v==='clear'?'The address is taken down.':'The address is out.').then(r=>{if(r){delete WAC.f.addr;wacPubLoad(true);}});return;}
  if(a==='wac-post'){const ti=wacVal('wac-ag-ti'),x=wacVal('wac-ag-x');wacDo({op:'wacPost',ti,x},'The matter is on the agenda.').then(r=>{if(r){delete WAC.f.agTi;delete WAC.f.agX;}});return;}
  if(a==='wac-reply'){const k='r-'+id;wacDo({op:'wacReply',id,x:wacVal('wac-r-'+id)},'').then(r=>{if(r)delete WAC.f[k];});return;}
  if(a==='wac-react'){wacDo({op:'wacReact',id,k:v},'');return;}
  if(a==='wac-pin'){wacDo({op:'wacPin',id,on:v==='on'},v==='on'?'Pinned.':'Unpinned.');return;}
  if(a==='wac-close'){wacDo({op:'wacClose',id,on:v==='on'},v==='on'?'The matter is closed.':'The matter is open again.');return;}
  if(a==='wac-mk'){WAC.f.mk=v||'';render();const f=document.getElementById(v==='lane'?'wac-la':'wac-mo-ti');if(f)f.focus();return;}
  if(a==='wac-opt'){WAC.f.o=Math.max(2,Math.min(4,(WAC.f.o|0||2)+(+v||0)));render();return;}
  if(a==='wac-motion'){const k=v==='edict'||v==='lane'?v:'res',d={op:'wacMotion',k,ti:wacVal('wac-mo-ti'),x:wacVal('wac-mo-x')};
    if(k==='lane'){delete d.ti;d.ra=wacVal('wac-la');d.rb=wacVal('wac-lb');d.cl=wacVal('wac-lc')!=='0';}
    if(k==='edict'){d.cat=wacVal('wac-mo-cat')||'gov';const o=Math.max(2,Math.min(4,WAC.f.o|0||2));d.o=[...Array(o)].map((_,i)=>({t:wacVal('wac-o'+i),fx:wacVal('wac-f'+i)}));}
    wacDo(d,k==='edict'?'Your edict idea is before the Council.':k==='lane'?'The lane is before the Council.':'Your resolution is before the Council.').then(r=>{if(r){for(const x of ['moTi','moX','cat','o0','o1','o2','o3','f0','f1','f2','f3','la','lb','lc'])delete WAC.f[x];WAC.f.mk='';WAC.f.o=2;if(r.st==='passed')toast('It passed at once: more than half of the seats are for it.');}});return;}
  if(a==='wac-mv'){wacDo({op:'wacMotionVote',id,v:+v},'').then(r=>{if(r&&r.st==='passed')toast('The motion passes: more than half of the seats are for it.');});return;}
  if(a==='wac-withdraw'){wacDo({op:'wacWithdraw',id},'The motion is withdrawn.');return;}
});

/* ── the chat's mark: the Chair of the Council wears a gavel, every other seat the Delegate's seat ── */
chatDelegateMark=(f=>function(id){const h=f.apply(this,arguments);if(!h)return h;
  const entry=CHAT_DEL.cache.get(id),reg=entry&&entry.until>Date.now()?entry.reg:'',R=REG_BY_ID[reg];
  if(!R||!reg||reg!==wacChairReg())return h;
  const label='WAC Chair · '+R.name;
  return `<span class="chat-delegate wac-chair-mark" role="img" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 16 4.8v4.6c0 3.3-2.2 5.8-6 7.4-3.8-1.6-6-4.1-6-7.4V4.8Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.15"/><path d="m10.9 5.6 3.3 3.3M9.5 7l3.3 3.3M10.2 6.3 8.1 8.4l3.3 3.3 2.1-2.1M9.6 10.4l-3.4 3.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></span>`;})(chatDelegateMark);

/* ── the bell: what a seat must do, and what became of the Council's decisions ── */
{const g=['wac','World Assembly Council',['wac']];if(!NTF_GROUPS.some(x=>x[0]==='wac'))NTF_GROUPS.push(g);}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{
  const t=now||Date.now(),st=WAC.st;
  if(wacSeated()&&st&&st.me&&st.me.seat&&!ntfMuted('wac')){
    const W=wacWin(t);
    if(W.on&&!(st.vote&&st.vote.mine)&&(st.seats||[]).length>1)r.pin.push({k:'wac',kl:'World Assembly Council',txt:`The vote for the Chair of the Council is open until ${wacUTC(W.close)}. Cast ${wacRegName(st.me.reg)}’s ballot.`,go:'council'});
    const due=(st.motions||[]).filter(m=>m.st==='open'&&m.u>t&&!(m.v&&m.v[st.me.reg])).length;
    if(due)r.pin.push({k:'wac',kl:'World Assembly Council',txt:`${due===1?'A motion waits':due+' motions wait'} for ${wacRegName(st.me.reg)}’s vote at the Council.`,go:'council'});
  }}catch(e){}return r;})(notifItems);
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation||!WAC.pub)return [];const out=[],me=myId(),P=WAC.pub,since=(n.founded||0),seat=wacSeatReg();
  const kl='World Assembly Council';
  for(const e of (P.sh||[]).slice(0,30)){if(e.t<since)continue;
    if(e.id===me)out.push({t:e.t,k:'wac',kl,go:'council',txt:`${n.name} took ${wacRegName(e.reg)}’s seat at the World Assembly Council.`});
    else if(e.p===me)out.push({t:e.t,k:'wac',kl,go:'assembly',txt:`${n.name} no longer holds ${wacRegName(e.reg)}’s seat at the World Assembly Council: ${e.id?e.nm+' has it now':'it stands empty'}.`});}
  if(seat)for(const h of (P.hist||[]).slice(0,3))if(h.t>=since&&h.rank&&h.rank[0])out.push({t:h.t,k:'wac',kl,go:'council',txt:`${wacRegName(h.rank[0])} heads the count for the Chair of the Council, ${wacMonthName(h.m)}.`});
  for(const x of (P.ideas||[]))if(x.by===me&&x.tt&&x.st!=='waiting')out.push({t:x.tt,k:'wac',kl,go:wacSeated()?'council':'nation',txt:x.st==='declined'?`The Edictum team declined your edict idea “${x.ti}”${x.note?': '+x.note:'.'}`:x.st==='built'?`Your edict idea “${x.ti}” is in the game now.`:`The Edictum team accepted your edict idea “${x.ti}” and will write it.`});
  for(const x of (P.ideas||[]).concat(P.res||[]))if(x.by===me&&x.t>=since)out.push({t:x.t,k:'wac',kl,go:wacSeated()?'council':'nation',txt:`The Council passed your ${x.x!==undefined?'resolution':'edict idea'} “${x.ti}”, ${x.y} to ${x.n}.`});
  return out;});

/* ── the Dispatch: the chair, the seats and the Council's resolutions, in every region ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||!WAC.pub)return [];const from=+ctx.from||0,to=+ctx.to||0,P=WAC.pub,out=[],here=REG.name;
  const pid=id=>allNations().some(x=>!x.npc&&x.id===id)?[id]:[];
  for(const h of P.hist||[]){if(!(h.t>=from&&h.t<=to)||!h.rank||!h.rank[0])continue;const top=h.rank[0],k='wac:chair:'+h.m,cast=Object.keys(h.b||{}).length,second=h.rank[1];
    const C=(P.chairs||[]).find(c=>c.m===h.m),hold=C&&C.h&&C.h[0];
    out.push({t:h.t+60000,sec:'world',k,w:top===REG.id?9:6,who:hold?pid(hold.id):[],h:top===REG.id?`${here} takes the Chair of the World Assembly Council`:`${wacRegName(top)} to chair the World Assembly Council`,
      b:cast?`The Delegates of the World Assembly Council have voted ${wacRegName(top)} into the chair for ${wacMonthName(h.m)}, with ${h.n&&h.n[top]||0} of ${cast} ${cast===1?'ballot':'ballots'}.${hold?` Its Delegate, ${hold.nm}, takes the gavel.`:' It has no Delegate, so the chair passes down the count.'}${second&&h.n&&h.n[second]?` ${wacRegName(second)} came second with ${h.n[second]}.`:''}`
        :`No Delegate cast a ballot this month, so ${wacRegName(top)} keeps the chair of the World Assembly Council for ${wacMonthName(h.m)}.`});}
  let seats=0;for(const e of P.sh||[]){if(!(e.t>=from&&e.t<=to)||seats>=6)continue;seats++;const k='wac:seat:'+e.reg+':'+e.t;
    out.push({t:e.t,sec:'world',k,w:e.reg===REG.id?6:2,who:e.id?pid(e.id):[],h:e.id?`${e.nm} takes ${wacRegName(e.reg)}’s seat at the Council`:`${wacRegName(e.reg)}’s Council seat falls empty`,
      b:e.id?`${e.nm}, the new Delegate of ${wacRegName(e.reg)}, now sits for it at the World Assembly Council${e.p?`, in place of ${e.pn}`:''}.${e.reg===wacChairReg()?' The seat holds the chair this month, so it chairs the Council too.':''}`:`${wacRegName(e.reg)} has no Delegate for now, so its seat at the World Assembly Council is empty.`});}
  for(const r of P.res||[]){if(!(r.t>=from&&r.t<=to))continue;
    out.push({t:r.t,sec:'world',k:'wac:res:'+r.id,w:7,who:pid(r.by),h:`The World Assembly Council resolves: “${r.ti}”`,b:`${String(r.x||'').slice(0,600)}${String(r.x||'').length>600?'…':''} Passed by ${r.y} ${r.y===1?'seat':'seats'} to ${r.n}, on a motion by ${r.bn} of ${wacRegName(r.reg)}.`});}
  for(const x of P.ideas||[]){if(x.st!=='built'||!(x.tt>=from&&x.tt<=to))continue;
    out.push({t:x.tt,sec:'world',k:'wac:idea:'+x.id,w:5,who:pid(x.by),h:`An edict from the Council: “${x.ti}”`,b:`An edict the World Assembly Council proposed, on a motion by ${x.bn} of ${wacRegName(x.reg)}, has been written into the laws every government may face.`});}
  if(P.msg&&P.msg.x&&P.msg.t>=from&&P.msg.t<=to)out.push({t:P.msg.t,sec:'world',k:'wac:msg:'+P.msg.t,w:3,who:pid(P.msg.id),h:`The Chair of the Council speaks`,b:`${P.msg.nm}, Delegate of ${wacRegName(P.msg.reg)} and Chair of the World Assembly Council, addresses every region: “${P.msg.x}”`});
  return out;
});

/* ── the World page: the chair's address at the top, and the Seat of the Council on the chair's region ── */
function wacAddressHTML(){
  const P=WAC.pub,reg=wacChairReg();if(!P||!reg)return '';const C=wacSeats()[reg],M=P.msg&&P.msg.x&&P.msg.reg===reg?P.msg:null;
  return `<section class="wac-world"><p class="eyebrow">${wacGavelSVG(14)} World Assembly Council</p><p><b>${esc(C.nm)}</b> of ${esc(wacRegName(reg))} chairs the Council${P.term?' for '+esc(wacMonthName(P.term)):''}.</p>${M?`<blockquote class="wac-msg">“${esc(M.x)}”<span class="hint"> · ${esc(rel(M.t))}</span></blockquote>`:''}</section>`;
}
{const base=VIEWS_EXT.world;VIEWS_EXT.world=function(now){const h=base.apply(this,arguments);if(typeof h!=='string')return h;const w=wacAddressHTML();if(!w)return h;const i=h.indexOf('</header>');return i<0?h:h.slice(0,i+9)+w+h.slice(i+9);};}
worldCard=(f=>function(R){const h=f.apply(this,arguments);if(!R||R.id!==wacChairReg())return h;return h.replace('<span class="wr-s">',`<span class="wac-wr">${wacGavelSVG(12)} Seat of the Council</span><span class="wr-s">`);})(worldCard);
/* the Region page of the region in the chair */
regionView=(f=>function(){const h=f.apply(this,arguments);try{if(typeof h!=='string'||wacChairReg()!==REG.id)return h;const C=wacSeats()[REG.id],P=WAC.pub,M=P.msg&&P.msg.x&&P.msg.reg===REG.id?P.msg:null;
  const ban=`<section class="wac-banner"><span class="wac-seal" aria-hidden="true">${wacGavelSVG(16)} Seat of the Council</span><p class="eyebrow">World Assembly Council</p><p>${esc(REG.the?cap1(REG.the):REG.name)} holds the Chair of the World Assembly Council${P.term?' for '+esc(wacMonthName(P.term)):''}. Its Delegate, <b>${esc(C.nm)}</b>, chairs the Council.</p>${M?`<blockquote class="wac-msg">“${esc(M.x)}”</blockquote>`:''}</section>`;
  const i=h.indexOf('</header>');return i<0?ban+h:h.slice(0,i+9)+ban+h.slice(i+9);}catch(e){return h;}})(regionView);

/* ── the Nation page: a seat and the terms in the chair ── */
function wacTerms(n){return (n&&n.wac&&Array.isArray(n.wac.c)?n.wac.c:[]).filter(m=>typeof m==='string');}
NATION_SECTIONS.push(nvTag('laws',(x,now)=>{
  if(!x||!x.n||x.n.npc)return '';const reg=wacSeatReg(x.id||(x.me?myId():'')),chair=reg&&reg===wacChairReg(),terms=wacTerms(x.n),w=x.n.wac||{};
  if(!reg&&!w.s)return '';
  const line=reg?`Holds ${esc(wacRegName(reg))}’s seat at the World Assembly Council${chair?', and chairs it':''}.`:`Has sat at the World Assembly Council${w.r?' for '+esc(wacRegName(w.r)):''}.`;
  const hon=terms.length?`Chair of the Council for ${terms.length===1?'one term':terms.length+' terms'}: ${esc(list(terms.map(wacMonthName)))}.`:w.s?`First took a seat on ${esc(fmtDate(w.s))}.`:'';
  return `<section class="asm-nsec wac-nsec${chair?' del':''}">${chair?`<span class="asm-seal sm wac-sealc" aria-hidden="true">Chair</span>`:''}<p class="eyebrow">World Assembly Council</p><p class="asm-line">${line}</p>${hon?`<p class="hint">${hon}</p>`:''}${x.me&&reg?'<button class="linkish small" data-act="go" data-v="council">Open the Council</button>':''}</section>`;
}));

/* ── the passport's Observations page: the seat and the terms in the chair, as an official endorsement ── */
ppObsSVG=(f=>function(n,d){const h=f.apply(this,arguments);try{
  const w=n&&n.wac;if(typeof h!=='string'||!w||!w.s)return h;const terms=wacTerms(n),dark=d&&d.g&&d.g.tint==='pt-night',txt=dark?'#d6dbea':'#4d4a40';
  const L=[`Delegate to the World Assembly Council for ${w.r?wacRegName(w.r):'its region'},`,`from ${fmtDate(w.s)}.`];
  if(terms.length)L.push(terms.length<=2?`Chair of the Council: ${terms.map(wacMonthName).join(' and ')}.`:`Chair of the Council for ${terms.length} terms, the last ${wacMonthName(terms[terms.length-1])}.`);
  const out=L.map((x,i)=>`<text x="26" y="${128+18*i}" font-family="'Public Sans',sans-serif" font-size="8.4" fill="${txt}">${esc(x.slice(0,60))}</text>`).join('');
  const i=h.lastIndexOf('</svg>');return i<0?h:h.slice(0,i)+out+h.slice(i);}catch(e){return h;}})(ppObsSVG);

/* ── honours ── */
achDef('dip','wac-seat','s','A Seat at the Council','Hold your region’s seat at the World Assembly Council.',1,x=>achYes(!!(x.n&&x.n.wac&&x.n.wac.s)),{fm:'bool'});
achDef('dip','wac-chair','g','Chair of the Council','Chair the World Assembly Council.',1,x=>wacTerms(x.n).length);
achDef('dip','wac-chair3','p','The Gavel, Thrice','Chair the World Assembly Council for three terms.',3,x=>wacTerms(x.n).length);

/* ── help ── */
HELP_EXT.push({k:'council',t:'The World Assembly Council',body:n=>`<p>Every region’s Delegate of the Regional Assembly holds that region’s seat at the World Assembly Council, where the regions talk over the matters between them. The seat belongs to the region: when endorsements make another nation Delegate, it takes the seat at once, with the seat’s ballot and votes. A Delegate may appoint an Envoy to speak at the Council; only the Delegate proposes motions and votes. The Council page is in the menu for Delegates and Envoys.</p>
  <p><b>The Chair of the Council.</b> The vote runs the last ${WAC_VOTE_DAYS} days of every month and closes at 00:00 UTC on the 1st, when the new chair takes office. Each seat votes for another region with a seat, never its own, and may change its ballot until the close; ballots stay secret until then. The region with the most ballots holds the chair until the next close. A tie goes to the region already in the chair, then to the one that reached its count first. The chair is whoever is that region’s Delegate, and wears a gavel in the chat. A region with no Delegate passes the chair down the count.</p>
  <p><b>Motions.</b> A seat may table a council resolution, a statement to the world printed in every region’s Daily Dispatch, or an idea for an edict. A motion passes the moment more than half of the seats, and at least two, vote For, and fails if that has not happened in three days. A passed edict idea goes to the Edictum team, who may write it into the game.</p>
  <p><b>The agenda and the chat.</b> Delegates and Envoys can raise matters and reply on the agenda; a matter starts a discussion, not a vote. The chair pins up to ${WAC_PINS} and closes them. The chat’s Council tab is for Delegates, Envoys and the Edictum team.</p>`});

/* ── the Council's edicts: for a nation with a seat, and for the chair (they come after every other edict in ISSUES,
   test/edict-order.test.mjs) ── */
function wacSeatN(n){try{return !!(n&&!n.npc&&b1Mine(n)&&wacSeatReg());}catch(e){return false;}}
function wacChairN(n){try{return wacSeatN(n)&&wacIsChair();}catch(e){return false;}}
const WAC_ISSUES=[
{id:'wac-translators',c:'world',req:n=>wacSeatN(n),t:'Lost in Translation',q:'At {N}’s first sitting of the World Assembly Council, the interpreters rendered a {D} joke about fishing quotas as a declaration of war on three regions. It was put right by lunch, but the Council now wants each seat to bring its own interpreters, and the {D} delegation has none.',o:[
 {t:'“Hire the best, whatever they cost,” says Foreign Minister {FOR}. “A seat at the Council is worth nothing if the other regions hear us wrong.”',e:{pol:1,econ:-2,edu:1},fx:'{N} keeps a corps of interpreters at the World Assembly Council, the best money can buy'},
 {t:'“Teach our Delegate their languages,” says linguist Dr. Imogen Achterberg-Lowe. “Four hours a night. It is only twenty-six regions.”',e:{edu:2,happy:-1,culture:1},fx:'the {D} Delegate studies a new language every night, and has started dreaming in three of them'},
 {t:'“Stop making jokes,” says protocol officer Gareth Quist. “No jokes, no misunderstandings. Speak slowly and say only numbers.”',e:{culture:-2,safety:1,weird:1},fx:'the {D} delegation at the World Assembly Council speaks only in numbers, slowly'}]},
{id:'wac-seating',c:'gov',req:n=>wacSeatN(n),t:'The Seat Behind the Pillar',q:'{N}’s seat in the World Assembly Council chamber stands directly behind a marble pillar. The {D} Delegate cannot see the chair, the chair cannot see {N}, and twice now a motion has passed while the {D} delegation was waving for attention.',o:[
 {t:'“Demand a better seat,” says Foreign Minister {FOR}. “File a formal protest with the chair. A seat behind a pillar is an insult to {N}.”',e:{pol:1,happy:1,corrupt:1},fx:'{N} protested its seat behind the pillar to the Chair of the World Assembly Council, and got a cushion'},
 {t:'“Bring a periscope,” says naval attaché Captain Hollis Varga. “We had several in the navy, and nobody has asked for them back.”',e:{weird:3,mil:1,tour:1},fx:'the {D} Delegate follows every sitting of the Council through a navy periscope'},
 {t:'“Pay for the pillar to be moved,” says architect Solveig Mbatha-Rhys. “We fix the chamber for everyone, and every region remembers who paid.”',e:{econ:-2,pol:2,culture:1},fx:'{N} paid to move a marble pillar in the World Assembly Council chamber, and a brass plaque says so'}]},
{id:'wac-lunch',c:'culture',req:n=>wacSeatN(n),t:'The Council Lunch',q:'It is {N}’s turn to host the World Assembly Council’s monthly lunch. Every region will taste {D} food, and the last host served a soup so famous that its region’s tourism rose by a tenth. The {D} kitchens are nervous.',o:[
 {t:'“Serve our national dish, nothing else,” says the head chef of {CAP}, Augustin Fairweather-Nkemelu. “If they do not like it, they do not like {N}.”',e:{culture:3,tour:2,happy:1},fx:'{N} served its national dish to the whole World Assembly Council, and two regions asked for the recipe'},
 {t:'“Hire a caterer who cooks a little of everything,” says protocol officer Gareth Quist. “Something from every region. Nobody can be offended.”',e:{econ:-2,pol:1,culture:-1},fx:'{N} served a buffet with one dish from every region at the Council lunch, and offended nobody, and impressed nobody'},
 {t:'“Sandwiches,” says the Treasury. “They are diplomats. They will eat anything if they are hungry enough.”',e:{econ:1,culture:-2,weird:1},fx:'{N} served sandwiches at the World Assembly Council lunch, and the Dispatch ran a photograph of them'}]},
{id:'wac-leak',c:'world',req:n=>wacSeatN(n),t:'The Leaked Minutes',q:'Someone has sent the private minutes of the Council chat to the Daily Dispatch. In them, the {D} Delegate calls another region’s Delegate “a well-meaning potato”. The region in question wants an apology, and the potato growers of {N} want one too.',o:[
 {t:'“Apologise to the Delegate, warmly and in public,” says Foreign Minister {FOR}. “Then find out who leaked it.”',e:{pol:1,safety:1,happy:-1},fx:'the {D} Delegate apologised for the potato remark at the World Assembly Council and found the leak'},
 {t:'“Stand by it,” says political adviser Ruth Okonkwo-Bell. “Potatoes are reliable, humble and good for you. It was a compliment.”',e:{happy:2,weird:2,pol:-1},fx:'{N} insisted that “a well-meaning potato” is the highest compliment in its language, and the phrase caught on'},
 {t:'“Apologise to the potato growers instead,” says Agriculture Minister Pieter van der Stam. “They vote. The other region does not.”',e:{wealth:1,pol:-2,happy:1},fx:'{N} apologised to its potato growers, and not to the other Delegate'}]},
{id:'wac-border-mediation',c:'world',req:n=>wacSeatN(n),t:'A Quarrel Brought to the Council',q:'Two regions have brought a quarrel over a shared river to the World Assembly Council and asked {N} to mediate. Whoever mediates well will be trusted by both. Whoever mediates badly will be blamed by both, and the river will still be there.',o:[
 {t:'“Mediate, and take our time,” says career diplomat Anneliese Okwuosa. “Six weeks of meetings. Patience is the only thing that works.”',e:{pol:2,econ:-1,happy:-1},fx:'{N} mediated a river quarrel between two regions at the World Assembly Council for six weeks, and both thanked it'},
 {t:'“Split the river down the middle,” says Interior Minister {INT}. “Each gets one bank. Done by Friday.”',e:{safety:1,env:-2,pol:-1},fx:'{N} settled a river quarrel at the Council by giving each region one bank, and the fish are confused'},
 {t:'“Decline politely,” says Foreign Minister {FOR}. “It is not our river. It is not our quarrel. We have our own rivers.”',e:{pol:-1,safety:1},fx:'{N} declined to mediate a river quarrel at the World Assembly Council'}]},
{id:'wac-statement',c:'gov',req:n=>wacSeatN(n),t:'A Line for the Ballot',q:'The vote for the Chair of the World Assembly Council is coming, and every seat may put one line beside its region on the ballot. The {D} cabinet has spent three meetings arguing about what {N}’s line should say.',o:[
 {t:'“Promise to work,” says the Delegate’s chief of staff, Rafaela Moncrieff. “Short sittings, clear minutes, every motion heard.”',e:{pol:1,econ:1},fx:'{N}’s line on the Council ballot promises short sittings and clear minutes'},
 {t:'“Promise a party,” says events organiser Barnaby Wagstaff. “A festival in {CAP} for every Delegate if we win.”',e:{happy:2,tour:2,econ:-1},fx:'{N} promised every Delegate a festival in {CAP} if it wins the chair'},
 {t:'“Write nothing,” says political adviser Ruth Okonkwo-Bell. “A blank line looks confident. Let them wonder.”',e:{weird:2,pol:-1},fx:'{N} left its line on the Council ballot blank, on purpose'}]},
{id:'wac-staff',c:'gov',req:n=>wacSeatN(n),t:'A Delegation of One',q:'Other regions bring whole delegations to the World Assembly Council: secretaries, economists, a man whose only job is to hold the umbrella. The {D} Delegate comes alone, with a notebook. The cabinet wonders whether that looks humble or poor.',o:[
 {t:'“Send a proper delegation,” says Foreign Minister {FOR}. “Twelve people, matching coats. {N} is not a small country.”',e:{econ:-2,pol:1,mil:1},fx:'{N} sends a delegation of twelve to the World Assembly Council, in matching coats'},
 {t:'“Keep it to one,” says the Treasury. “The notebook is paid for, and it has never once leaked.”',e:{econ:1,corrupt:-1},fx:'the {D} Delegate still goes to the Council alone, with a notebook'},
 {t:'“Hire the umbrella man from the other region,” says political adviser Ruth Okonkwo-Bell. “Then they have one fewer, and we have one.”',e:{weird:2,corrupt:1,econ:-1},fx:'{N} hired another region’s umbrella man away from the World Assembly Council'}]},
{id:'wac-lost-seat',c:'gov',req:n=>wacSeatN(n),t:'The Council Pass',q:'Every Delegate of the World Assembly Council carries a brass pass that opens the chamber at any hour. The {D} Delegate has lost theirs, and the porter at the Council’s door is not known for kindness.',o:[
 {t:'“Apply for a new one through the proper channels,” says protocol officer Gareth Quist. “Forms, in triplicate. It will take a month.”',e:{safety:1,happy:-1,corrupt:-1},fx:'the {D} Delegate waited a month for a new Council pass, and sat in the public gallery meanwhile'},
 {t:'“Bribe the porter,” says a senior official who asked not to be named. “He likes chocolates.”',e:{corrupt:2,happy:1},fx:'the porter of the World Assembly Council now receives chocolates from {N} every month'},
 {t:'“Have the old one copied,” says Industry Minister Jarrah Nwosu. “We still have the drawings from when we made the door handles.”',e:{sci:1,econ:1,safety:-1},fx:'{N} made its own copy of a World Assembly Council pass, and it works rather too well'}]},
{id:'wac-gavel',c:'gov',req:n=>wacChairN(n),t:'The Gavel of the Council',q:'As Chair of the World Assembly Council, {N} holds its gavel. The old one, a gift from the first Delegates, is cracked down the middle and makes a sad, flat noise. The Council’s clerks have asked whether {N} would like to replace it.',o:[
 {t:'“Have a new one made from {D} oak,” says the Delegate’s chief of staff, Rafaela Moncrieff. “Every region will hear {N} at every sitting.”',e:{culture:2,pol:1,econ:-1},fx:'the World Assembly Council’s gavel is made of {D} oak, and every region hears it'},
 {t:'“Keep the cracked one,” says historian Philippa Marchbanks-Oduya. “It has heard every vote. A crack is history.”',e:{culture:1,happy:1,weird:1},fx:'{N} keeps the cracked gavel of the World Assembly Council, and its flat noise has become a tradition'},
 {t:'“No gavel,” says political adviser Ruth Okonkwo-Bell. “We chair by consensus. A gavel is for people who cannot be heard.”',e:{pol:2,safety:-1},fx:'{N} chairs the World Assembly Council without a gavel, by consensus and occasionally by shouting'}]},
{id:'wac-agenda-flood',c:'gov',req:n=>wacChairN(n),t:'An Agenda Without End',q:'Since {N} took the chair, the World Assembly Council’s agenda has grown to forty matters, including a motion about the colour of the chamber’s curtains, which has had sixty replies. The Delegates want the chair to do something.',o:[
 {t:'“Pin three matters and close the rest,” says the Council’s clerk, Ottoline Ferreira-Haig. “The important ones first. The curtains can wait.”',e:{pol:1,safety:1,happy:-1},fx:'the Chair of the Council pinned three matters, closed the rest, and the curtains are still beige'},
 {t:'“Hold a sitting that lasts until everything is decided,” says the Delegate’s chief of staff, Rafaela Moncrieff. “Bring blankets.”',e:{happy:-2,pol:2,econ:-1},fx:'{N} held a World Assembly Council sitting that lasted thirty-one hours and decided everything'},
 {t:'“Decide the curtains first,” says events organiser Barnaby Wagstaff. “Once the curtains are done, everyone will be too tired to argue about anything else.”',e:{weird:2,culture:1,pol:-1},hue:{pic:'curtain',q:'Which colour should the curtains be?',d:['grass']},fx:'{N} settled the World Assembly Council curtains first: they are now {HUE}'}]},
{id:'wac-host',c:'culture',req:n=>wacChairN(n),t:'The Council Comes to {CAP}',q:'By tradition, the Chair of the World Assembly Council may hold one sitting in its own capital. Hotels in {CAP} are delighted. The police are not. Twenty-seven delegations and their umbrella men are expected next month.',o:[
 {t:'“Welcome them all with a parade,” says the Mayor of {CAP}. “Flags of every region on every lamp post.”',e:{tour:4,happy:2,econ:-2,safety:-1},fx:'{N} held a sitting of the World Assembly Council in {CAP}, with the flag of every region on every lamp post'},
 {t:'“Hold it in a quiet castle outside the city,” says Interior Minister {INT}. “Safer, cheaper, and the Delegates can admire the view.”',e:{safety:2,tour:1,culture:1},fx:'{N} held the World Assembly Council’s sitting in a quiet castle, and the view was admired'},
 {t:'“Hold it online,” says Finance Minister {FIN}. “No hotels, no police, no umbrellas.”',e:{sci:2,econ:1,tour:-2,happy:-1},fx:'{N} held its sitting of the World Assembly Council by video, and three Delegates forgot to unmute'}]},
{id:'wac-casting',c:'gov',req:n=>wacChairN(n),t:'The Casting Vote',q:'A motion at the World Assembly Council stands exactly tied, and an old rule nobody remembers writing says the chair breaks a tie. The motion would have every region print its laws in plain words. {N}’s own laws are not in plain words.',o:[
 {t:'“Vote for plain words, and rewrite our own laws first,” says Justice Minister Abena Osei-Lindqvist. “The chair leads by example.”',e:{civil:2,edu:1,corrupt:-2,econ:-1},fx:'the Chair of the Council broke a tie for plain-worded laws, and {N} rewrote its own first'},
 {t:'“Vote against,” says a senior judge of {CAP}. “Laws are hard because life is hard. Plain words would be a lie.”',e:{corrupt:1,pol:-1,safety:1},fx:'the Chair of the Council broke a tie against plain-worded laws'},
 {t:'“Abstain, and say the old rule is not in the rulebook,” says the Council’s clerk, Ottoline Ferreira-Haig. “It isn’t, by the way. I looked.”',e:{pol:1,weird:1},fx:'the Chair of the Council declined to break a tie, on a technicality the clerk found'}]}];
for(const is of WAC_ISSUES){is.fo=1;ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}

/* the browser tests' window into the Council (EDICTUM_PROBE.wac) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.wac={WAC,win:wacWin,seated:wacSeated,seatReg:wacSeatReg,chairReg:wacChairReg,pubSet:wacPubSet,view:wacView,ISSUES:WAC_ISSUES,
  set:(st)=>{WAC.st=st;WAC.at=Date.now();WAC.err='';},load:wacLoad,reg:()=>REG.id,obs:n=>ppObsSVG(n,ppDesign(n)),order:()=>wacOrder().map(R=>R.id),CH:WAC_CH,wonderRows:wacWonderRows,wonders:WAC_WONDERS};}catch(e){}


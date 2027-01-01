/* ───────── air routes: the menu, the words and the notices (28 December 2026; docs/air-routes.md) ─────────
   What the rules and the output do not need at the first page: the Air routes page's place in the menu and its address,
   the "By air" mark and buttons on a trade deal, the range on the Cities page, the stockpile's breakdown, the notices of
   a new range and of a route opened to you, and How to play. The page itself is game/lazy/airroutes.js. Since 29 December
   2026 (part 3) also a shared airline's stations (airLineSite) and what a call on the venture board opens (airFromCall);
   the layer on the World map and the aircraft's drawing are in 2026-12-29-air-map.js. */

/* ── the page ── */
const airMine=(n=S.nation)=>!!n&&!n.npc&&(cityList(n).some(c=>(c.b||[]).some(b=>b&&b.k==='airport'))||(n.air||[]).length>0);
HELP_FOR.airroutes='airroutes';HELP_T.airroutes='Airports and air routes';
EXT_PAGES.push('airroutes');NAV_LABELS.airroutes='Air routes';
NAV_WORDS.airroutes='airport airports air route routes flight flights plane planes passengers freight cargo departures gates range international intercontinental terminal airline livery long-haul hub storm delay';
NAV_ICONS.airroutes=NAV_SVG('<path d="M12 3c.8 0 1.3.7 1.3 1.6v4.9l7.2 4.2v1.8l-7.2-2.2v4.5l2.2 1.7V21L12 20l-3.5 1v-1.5l2.2-1.7v-4.5l-7.2 2.2v-1.8l7.2-4.2V4.6C10.7 3.7 11.2 3 12 3Z"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(!g||g.v.includes('airroutes'))return;const i=g.v.indexOf('trade');g.v.splice(i>=0?i+1:g.v.length,0,'airroutes');})();
/* in the menu once the nation has an Airport, finished or not; its address and the links on other pages always open it */
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(airMine())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='airroutes')})).filter(x=>x.items.length);};}
/* what the page shows chosen: v the map's view (reach, all), fr the Airport a new route starts from, once the player chose
   one (else the page does), to the one it flies to (their hexes), tab the list beside the map (own, out; '' as it comes),
   cam where the map was dragged or zoomed to, d the deal it was opened for,
   m what the last action said, end a route asked to be closed; al the shared airline being put together (hub, its
   stations st, its name nm), far the region rg and nation to of a long-haul flight, busy while the server is asked about
   a name */
const AIRP={v:'reach',sort:'near',fr:null,to:null,tab:'',cam:null,d:'',m:'',end:'',al:{hub:null,st:[],nm:''},far:{rg:'',to:''},busy:false,
  /* part 4: first the first flight was opened on this page just now, firstOff its card is hidden, shut the nation chosen to close the airspace to */
  first:0,firstOff:0,shut:'',
  /* 1 January 2027: pg the page's tab (fly, new, ports, line); on its board: side (out, in), q and kind what is looked for, by
     the order, og the cities opened or folded, more how often more was asked for, on the flight shown on the map, pick the
     flights chosen to be closed together (or null), sure that was asked once */
  pg:'fly',side:'out',q:'',kind:'',by:'city',og:{},more:0,on:'',pick:null,sure:0};
/* the Ventures tab, where a joint air route is answered, raised and ended */
function airVentures(){AL.tab='ventures';go('diplomacy');}
/* from the Air routes page to the World map, its Air routes layer on */
function airToMap(){setMapOpt('mp-air',true);go('map');}
/* a shared airline from the Airport on hex hub to those on the hexes st, one of each nation: {m (its members), c (their
   stations, the hub first), path, cr, d (each flight's hexes), oil (every member's share a day)}, or {why}. Only Airports
   in cities of their holder's own: the server reads the saved records */
function airLineSite(T,hub,st){
  const P=airPorts(T).at,H=P.get(hub),me=T.byId[myId()],L=[...new Set(st||[])].map(c=>P.get(c));
  if(!H||H.hi!==me||H.fi!==H.hi)return {why:'A shared airline has its hub at a finished Airport of yours.'};
  if(L.some(B=>!B||B.hi===me||B.fi!==B.hi))return {why:'An Airport you chose is gone. Take it off the list.'};
  if(new Set(L.map(B=>B.hi)).size!==L.length)return {why:'Choose one Airport of each nation.'};
  const far=L.find(B=>hexDist(hub,B.c)>airReach(H,B));if(far)return {why:`${T.list[far.hi].n.name} is out of reach of your hub in ${H.nm}.`};
  const d=L.map(B=>hexDist(hub,B.c)),c=[hub,...L.map(B=>B.c)];
  return {m:[myId(),...L.map(B=>T.list[B.hi].id)],c,path:c.slice(),cr:[],d,oil:d.reduce((a,q)=>a+airOil(q,H),0)/c.length};
}
/* a nation that answered this one's call for partners by air: its Airport nearest the call's city, chosen on the Air routes
   page, or added to the shared airline being put together there */
function airFromCall(C,uid){
  const T=territory(),L=(airPorts(T).of.get(T.byId[uid])||[]).filter(B=>B.fi===B.hi).sort((p,q)=>hexDist(p.c,C.c)-hexDist(q.c,C.c)),B=L[0];
  JV.msg='';AIRP.m=B?'':`${nameOf(uid)} has no finished Airport now.`;
  if(B&&C.k==='lair'){const al=AIRP.al;if(al.hub!==C.c){al.hub=C.c;al.st=[];}if(!al.st.includes(B.c)&&al.st.length<JV_RULES.line.max-1)al.st=al.st.concat(B.c);}
  else if(B){AIRP.fr=null;AIRP.to=B.c;AIRP.tab='';}
  AIRP.pg='new';
  go('airroutes');
}
/* the Diplomacy page with its form on open skies, for the Air routes page */
function airToTreaty(){TY.k='skies';AL.tab='treaties';go('diplomacy');}
LZ_API.airroutes=()=>({S,scrPlate,AIRP,AIR_RULES,TY_RULES,airPrice,airSkies,airShutTo,airShutPair,airRound,airDest,airWeekNo,airWeekAt,airToDest,airToll,airCrowd,airPaxOf,airCityMakes,airShare,airOilDays,airLowSay,airRank,cityState,tyList,tyLive,tyA,toTreaty:airToTreaty,toTrade:()=>go('trade'),economy,airCargo,airTourOf,airTick,stockLimit,BTIER,CX_UG,CX_UG_MAX,TIER_ROMAN,MAP,REG,HEX_W,HEX_R,MAP_PW,RES,GW_MAX,JV,JV_RULES,OBS,OPP:()=>OBS||PV||tabPassive,
  airPorts,airList,airJoint,airIncoming,airPax,airOil,airRange,airDeals,airByDeal,airReach,airIs,airNewIn,airSay,airVentures,airToMap,wrapDx,hexPath,hexDist,clamp,hash,num0,esc,list,cap1,fmtAmt,fmt0,fmtDur,fmtPopShort,
  render,clone,commit,saveSoon,toast,myId,territory,findNation,nameOf,nationLink,flagSVG,resName,stockNow,roundStock,lacking,costText,atWar,sxEmb,cxBldExtras,cityList,cityLabel,popNow,
  bldUnlockAt,REGIONS,REG_BY_ID,airStorm,airClears,airLate,airFar,airFarD,airFarOpen,airLineSite,airlineOf,airLogo,airNameOk,flightNo:alFlightNo,art:()=>lzMod('airlogo'),field:alField,airPlaneAt,regnOf,wxAbout,wxPhrase,jvLineWhyNot,jvIsLine,jvNowLine,jvcOpen,myCall:()=>JV.calls.get(myId()),
  jvList,jvLive,jvWaiting,jvState,jvName,jvGives,jvGivesV,jvStatusLine,jvOther,jvSite,jvWhyNot,jvPropose,jvCostHTML,jvHeld,obsWord,
  mpNets,cxHeld,bqUpPlan,bqUpQueue,bqWaiting,elBusy,BUILDINGS,cxUgBar,cxCostIco,xu3GoldTag,c3When,still:()=>mfxRM()||document.hidden});
VIEWS_EXT.airroutes=now=>{const u=lzMod('airroutes');return u?u.view(now||Date.now()):`<header class="vh"><p class="eyebrow">Abroad</p><h1>Air routes</h1></header>${lzWait('airroutes','the Air routes page')}`;};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-air]');if(!el)return;const a=el.dataset.air;
  /* from the Trade page: this deal, on the Air routes page */
  if(a==='deal'){const D=economy().active.find(d=>d.id===el.dataset.id);AIRP.d=el.dataset.id;AIRP.m='';AIRP.fr=AIRP.to=null;AIRP.tab='';AIRP.pg='new';
    if(D){const T=territory(),j=T.byId[D.a===myId()?D.b:D.a],L=(airPorts(T).of.get(j)||[]).slice(),mine=airPorts(T).of.get(T.byId[myId()])||[];
      const far=B=>Math.min(1e9,...mine.map(A=>hexDist(A.c,B.c)-airReach(A,B)));L.sort((p,q)=>far(p)-far(q));if(L.length)AIRP.to=L[0].c;}
    go('airroutes');return;}
  /* an order by air to this nation, on the Trade page */
  if(a==='order'){S.trade={...S.trade,w:el.dataset.id,air:'1',counter:'',touched:true};S.tradeMsg='';TRV.want='floor';go('trade');return;}
  if(S.view!=='airroutes')return;const u=lzMod('airroutes');if(u)u.on(e,el);
});
/* the page's fields: a name as it is typed, a choice as it is made */
for(const ev of ['input','change'])document.addEventListener(ev,e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.airf||S.view!=='airroutes')return;const u=lzMod('airroutes');if(u)u.field(el,ev);});

/* ── a trade deal on the Trade page: how it travels ── */
function airDealNote(d){
  if(d&&!d.air&&d.land)return `<span class="pill down">No flight</span><span class="deal-warn">${esc(`An order this large needs an aircraft. While none flies it, ${Math.round(d.land*100)}% of it goes by land and sea.`)}</span>`;
  if(!d||!d.air)return '';const me=d.air.by===myId();
  return `<span class="pill up">By air</span><span class="deal-warn" style="color:var(--ink-2)">${esc(`${me?'You fly it':nameOf(d.air.by)+' flies it'}, past any blockade${d.air.k?`, and ${d.air.ln||'a Freight Terminal'} delivers ${Math.round(d.air.k*100)}% more`:''}.${me?` It burns ${fmtAmt(d.air.oil+d.air.cargo)} oil a day, ${fmtAmt(d.air.cargo)} of it for the cargo.`:''}`)}</span>`;
}
/* an offer that goes by air, for both sides; p is a pending deal */
function airOfferNote(p){
  const me=p.from===myId(),x=me?S.nation:S.world&&S.world[p.from],r=x&&Array.isArray(x.air)?x.air.find(r=>r&&r.k==='deal'&&r.d===p.id):null,big=Math.max(p.g[1],p.r[1])>AIR_RULES.land;
  if(!r&&!big)return '';
  return `<span class="deal-warn" style="color:var(--ink-2)">${esc(r?me?`By air: your flight waits for the answer. A no gives you ${costText(r.h?airHalf():AIR_RULES.fee)} back.`:`By air: ${nameOf(p.from)} flies it and pays the oil.`:`No flight carries it yet, so at most ${AIR_RULES.land} a day of each would go by land and sea.`)}</span>`;
}
/* the form: by land and sea, or by air */
function airDealField(t){
  const L=fmt0(AIR_RULES.land),O=fmt0(AIR_RULES.order),on=!!t.air;
  if(!airMine()&&!on)return `<p class="hint tr-by0">By land and sea a deal carries up to ${L} a day of each. An Airport can fly orders of up to ${O}.</p>`;
  const why=t.w?airFor(t.w).why||'':'';
  const o=(v,h,d)=>`<label class="tr-by-o${on===!!v?' on':''}"><input type="radio" name="tr-by" value="${v}" data-bind="tr.air"${on===!!v?' checked':''}${v&&why&&!on?' disabled':''}><span><b>${h}</b><small>${d}</small></span></label>`;
  return `<div class="field tr-by" role="radiogroup" aria-labelledby="tr-by-h"><b id="tr-by-h">How it travels</b><div class="tr-by-g">${o('','By land and sea',`Up to ${L} a day of each. Costs nothing.`)}${o('1','By air',`Up to ${O} a day of each. Burns oil by its cargo.`)}</div>${why&&!on?`<p class="hint">${esc('By air: '+why)}</p>`:''}</div>`;
}
/* what an order of u units by air costs (dealPreview): f as airFor gives it, i this nation's place in the economy */
function airOrderText(f,u,E,i){
  const a=airOil(f.d+num0(f.rd),f.A),b=airCargo(u,f.A),sp=i===undefined?0:E.sup.oil[i]-E.dem.oil[i];
  return `<p class="tr-fly"><b>${fmtAmt(a+b)} oil a day</b> ${esc(`with full aircraft: ${fmtAmt(b)} for the cargo and ${fmtAmt(a)} for the distance. It flies from ${f.A.nm} to ${f.B.nm}, ${fmt0(f.d)} ${f.d===1?'hex':'hexes'}${f.rd?` and ${fmt0(f.rd)} more round closed airspace`:''}, past any blockade. ${sp>=a+b?`You have ${fmtAmt(sp)} oil a day to spare.`:sp>=0.05?`You have ${fmtAmt(sp)} oil a day to spare; the rest comes out of your stockpile.`:'You have no oil to spare, so it comes out of your stockpile.'} Opening the flight takes a gate and ${costText(airPrice(S.trade&&S.trade.w))}.`)}</p>`;
}

/* ── kept in step: the Tourism of the passengers, and the flights of deals that are over ── */
/* now: at once, after a change on the Air routes page; otherwise the same answer twice, so that a region whose records are
   still coming in changes nothing. Only from a record the server has given. The Tourism that came or went */
const AIR_IN={want:null,low:0};
function airTick(now){
  const n0=S.nation;if(!n0||n0.npc||OBS||PV||tabPassive||S.moving||S.dissolving||regBlocked()||S.mode==='world'&&(!S.ownIn||!S.worldAll||!Object.keys(S.worldAll).length))return 0;
  const t=Date.now(),T=territory(),hi=T.byId[myId()];if(hi===undefined||!n0.airt&&!(n0.air||[]).length&&!airPorts(T,t).of.has(hi))return 0;
  const L=now?null:airTidy(n0,t),want=airTourOf(T,hi,t),same=now||AIR_IN.want===want,n=clone(n0);AIR_IN.want=want;let ch=false;
  /* the oil warning (airLowTurn) */
  if(!now){const w=airLowTurn(n0,t);if(w&&AIR_IN.low===w){ch=true;if(w>0)n.airlo=t;else delete n.airlo;AIR_IN.low=0;}else AIR_IN.low=w;}
  if(L){ch=true;n.air=L.L;if(!n.air.length)delete n.air;
    if(L.back){const st=stockNow(n,t);for(const r in AIR_RULES.fee)st[r]=stockLimit(n,r,st[r]+AIR_RULES.fee[r]*L.back,st[r]);n.stock=roundStock(st);n.stockAt=t;n._stockSet=true;}}
  const had=num0(n.airt);if(same&&airTourSync(n,want))ch=true;if(!ch)return 0;
  commit(n);saveSoon();if(!now)quietRender();
  if(L){const w=r=>nameOf(r.to),no=L.shut.filter(r=>r.w),end=L.shut.filter(r=>!r.w);
    if(L.on.length)toastNews(`${list([...new Set(L.on.map(w))])} accepted: your order flies now.`);
    if(no.length)toastNews(`Your offer to ${list([...new Set(no.map(w))])} is off: the gate is free, and you have ${costText(Object.fromEntries(Object.entries(AIR_RULES.fee).map(([r,v])=>[r,v*L.back])))} back.`);
    if(end.length)toastNews(`Your deal with ${list([...new Set(end.map(w))])} is over: its flight has stopped, and the gate is free.`);}
  return Math.round((num0(n.airt)-had)*100)/100;
}
setInterval(()=>{if(document.hidden)return;try{airTick(false);}catch(e){console.warn('air',e);}},8000);
function airDealBtn(d){
  if(!d||OBS||!airMine())return '';const id=esc(d.id);
  if(d.air)return d.air.by===myId()?`<button type="button" class="linkish small" data-air="deal" data-id="${id}">Air route</button> `:'';
  return `<button type="button" class="linkish small" data-air="deal" data-id="${id}">Send by air</button> `;
}

/* ── the Cities page: how far its flights reach, and how many routes may start there ── */
const airReachTxt=r=>r===Infinity?'every nation of the region':`${fmt0(r)} hexes`;
function airSay(t,ln,u,x){const g=airGates(t,x);return `flights reach ${airReachTxt(airRange(t,ln,u))}, on up to ${g} ${g===1?'route':'routes'}`;}
bldGain=(f=>function(ct,k,T){const g=f.apply(this,arguments);if(!g||g.dorm||k!=='airport')return g;
  try{const built=ct.done.includes(k),q=built&&ct.tr&&ct.tr[k]||{t:1,ln:''},u=built&&ct.ug?ct.ug[k]|0:0,r=built&&ct.rec&&(ct.rec.b||[]).find(b=>b&&b.k===k);
    g.x.push({t:airSay(q.t,q.t===2?bTierLineKey(k,2,q.ln):'',u,r?r.gx:0)});
    if(built&&q.t<3&&u<CX_UG_MAX)g.x.push({t:`the next upgrade adds ${AIR_RULES.step[q.t]} hexes`});}catch(e){}return g;})(bldGain);
rgvCityLine=(f=>function(ct){const h=f.apply(this,arguments);if(!ct||!ct.airK)return h;
  return h+`<p class="hint rgv-cl">${esc(`An air route of your own ends here: +${Math.round(ct.airK*100)}% output while it flies.`)}</p>`;})(rgvCityLine);
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{const T=bTier('airport',3);if(!h||!T)return h;
  return h+` An International Airport at gold II can be retooled to tier III, the ${T.n}, for ${costText(T.cost)}, ${T.gold} gold bars and ${T.h} hours’ work. Its flights reach every nation of the region, and other regions, and it does the work of all three tier II lines, in one of two specialisations: ${Object.values(T.lines).map(L=>`${tierA(L.n)} (${L.s})`).join(', or ')}. Its upgrades take gold bars too (${T.ugg.join(', ')}).`;}catch(e){return h;}})(tierHelp);

/* ── the stockpile's breakdown ── */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{if(!P||r!=='oil'&&r!=='goods')return P;const E=economy(),i=E.byDoc.get(n),v=i===undefined?null:cityState(E.T).agg[i].air;if(!v)return P;
    if(r==='oil'&&v.oil>=0.05)P.used.push(['Air routes',-v.oil]);
    if(r==='goods'&&v.goods>=0.05){const o=P.made.find(x=>x[0]==='Other sources');if(o){o[1]-=v.goods;if(Math.abs(o[1])<0.05)P.made.splice(P.made.indexOf(o),1);}P.made.push(['Passengers on your air routes',v.goods]);}
  }catch(e){}
  return P;
})(rbdParts);

/* ── notices: a new range and whom it reaches, and a passenger route opened to you ── */
/* the nations whose Airports come within reach of the Airport on hex c when its range grows from r0 to r1, nearest first */
function airNewIn(T,hi,c,r0,r1){
  const P=airPorts(T),out=new Map(),mine=P.of.get(hi)||[];
  for(const B of P.at.values()){if(B.hi===hi)continue;const d=hexDist(c,B.c);if(d>r1||d<=Math.max(r0,B.range)||mine.some(A=>A.c!==c&&hexDist(A.c,B.c)<=airReach(A,B)))continue;
    if(!out.has(B.hi)||out.get(B.hi)>d)out.set(B.hi,d);}
  return [...out].sort((a,b)=>a[1]-b[1]).map(([j])=>T.list[j].n.name);
}
const airNames=L=>list(L.length>3?L.slice(0,3).concat(`${L.length-3} more`):L);
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||n!==S.nation)return [];const out=[],ev=[],seen=new Set();
  for(const c of cityList(n))for(const b of c.b||[]){if(!b||b.k!=='airport'||!(b.d<=now))continue;const q=cxTier(b,now);
    if(now-b.d<WD_AGE)ev.push({t:b.d,c,w:'new',r0:0,r1:airRange(1,'',0)});
    /* an upgrade is told by its tier: those before the last retool belong to the tier before */
    const L=wdLive(n,now).concat(Array.isArray(n.wd)?n.wd:[]).filter(x=>x&&x.k==='airport'&&x.c===c.id&&x.t<=now&&now-x.t<WD_AGE),re=L.filter(x=>x.w==='tier').sort((x,y)=>x.t-y.t);
    for(const x of L){const key=x.w+x.t+x.l;if(seen.has(c.id+key))continue;seen.add(c.id+key);
      if(x.w==='tier'){const r1=airRange(x.l,x.ln,0);ev.push({t:x.t,c,w:'tier',l:x.l,ln:x.ln,r0:airRange(x.l-1,'',CX_UG_MAX),r1});}
      else if(x.w==='up'){const nx=re.find(y=>y.t>x.t),pv=re.filter(y=>y.t<=x.t).pop(),t=nx?nx.l-1:pv?pv.l:q.t,ln=t===2?(pv&&pv.ln||q.ln||''):'';if(t<3)ev.push({t:x.t,c,w:'up',l:x.l,r0:airRange(t,ln,x.l-1),r1:airRange(t,ln,x.l)});}}}
  if(ev.length){const last=ev.reduce((a,b)=>b.t>a.t?b:a);let T=null,hi;try{T=territory();hi=T.byId[myId()];}catch(e){}
    for(const e of ev){const city=cityLabel(n,e.c),D=e.w==='tier'?bTierLine('airport',e.l,e.ln):null;
      let txt=e.w==='new'?`The Airport in ${city} is open. Its flights reach ${airReachTxt(e.r1)}, further with every upgrade.`:e.w==='tier'?`The Airport in ${city} is ${tierA(D?D.n:'tier '+TIER_ROMAN[e.l])} now, and its flights reach ${airReachTxt(e.r1)}.`:`The Airport in ${city} has its ${CX_UG[e.l-1].c} upgrade: its flights reach ${airReachTxt(e.r1)} now, not ${fmt0(e.r0)}.`;
      if(e===last&&T&&hi!==undefined){const L=airNewIn(T,hi,e.c.c,e.r0,e.r1);if(L.length)txt+=` Within reach now: ${airNames(L)}.`;}
      out.push({t:e.t,k:'air',kl:'Air Traffic Control',txt,go:'airroutes'});}}
  /* the routes others opened to you: from their own records */
  const me=myId();for(const id of S.mode==='local'?[]:Object.keys(S.world||{})){const x=id!==me&&S.world[id];if(!x||!Array.isArray(x.air))continue;
    for(const r of x.air)if(r&&r.to===me&&r.k!=='own'&&r.reg===REG.id&&r.t<=now&&now-r.t<WD_AGE)
      out.push({t:r.t,k:'air',kl:'Air Traffic Control',txt:r.k==='pax'?`${x.name} opened a passenger route to your Airport. While it flies, its visitors spend goods with you every day and bring Tourism +${AIR_RULES.tour.in}.`:r.w?`${x.name} offers you an order by air. It flies the cargo and pays the oil.`:`${x.name} sends your trade deal by air now, past any blockade. It pays for the oil.`,go:'airroutes'});}
  return out;
});
{const g=typeof NTF_GROUPS!=='undefined'&&NTF_GROUPS.find(x=>x[0]==='build');if(g&&!g[2].includes('air'))g[2].push('air');}

/* ── How to play ── */
HELP_EXT.push({k:'airroutes',t:'Airports and air routes',body:()=>`<p>An <b>Airport</b> opens at ${fmtPopShort(bldUnlockAt('airport'))} people and flies to other Airports within its range: ${AIR_RULES.range[1]} hexes, and ${AIR_RULES.step[1]} more with every upgrade. The longer range of the two Airports counts, so a nation with a small Airport can be reached from a large one. Every computer nation has an Airport in its capital. On the Air routes page the card of each of your Airports orders its next upgrade, or all that are left up to gold.</p>
  <ul><li><b>Tier II, the International Airport</b>, reaches ${AIR_RULES.range[2]} hexes, ${AIR_RULES.step[2]} more with every upgrade, in one of three lines: ${Object.values(BTIER.airport[2].lines).map(L=>`the <b>${esc(L.n)}</b> (${esc(L.s)})`).join('; ')}.</li><li><b>Tier III, the ${esc(BTIER.airport[3].n)}</b>, reaches every nation of the region and does the work of all three, in one of two specialisations: ${Object.values(BTIER.airport[3].lines).map(L=>`the <b>${esc(L.n)}</b> (${esc(L.s)})`).join('; ')}.</li></ul>
  <p>A route takes one of the <b>gates</b> of the Airport it starts from: ${AIR_RULES.gates[1]} at tier I, ${AIR_RULES.gates[2]} at tier II, ${AIR_RULES.gates[3]} at tier III and ${AIR_RULES.gates[4]} at tier IV, the <b>${esc(BTIER.airport[4].n)}</b>, which links you with nations of other regions; and a nation keeps at most ${AIR_RULES.max}. Some edicts give one of your Airports a gate or two more, up to ${AIR_RULES.more} beside those of its tier, and it keeps them through every upgrade. Opening one costs ${esc(costText(AIR_RULES.fee))}, and flying it burns oil every day: ${AIR_RULES.oil[0]}, and 1 more for every ${AIR_RULES.oil[1]} hexes. On the <b>Air routes</b> page you choose the city a route starts from and then where it flies: landing takes no gate. You can open:</p>
  <ul><li><b>A route of your own</b>, between Airports in two of your cities, over sea and foreign land: +${Math.round(AIR_RULES.own*100)}% output in both, and a city linked by air to the capital is happier, as one linked by road is. Land cut off from the capital still costs what it did.</li>
  <li><b>A passenger route</b> to another nation. No trade deal is needed: you earn ${fmtAmt(AIR_RULES.pax[0])} to ${fmtAmt(AIR_RULES.pax[0]+100/AIR_RULES.pax[1])} goods a day by their Tourism, they earn half of that by yours, and you gain ${AIR_RULES.gw} goodwill with them. Visitors bring <b>Tourism</b> while they fly: +${AIR_RULES.tour.out} for you (+${AIR_RULES.tour.top} from a Passenger Terminal or a tier III Airport) and +${AIR_RULES.tour.in} for them, at most +${AIR_RULES.tour.max} for a nation’s passenger and long-haul routes together.</li>
  <li><b>Trade by air</b>, freight on another level. By land and sea a deal carries at most ${AIR_RULES.land} a day of each side and costs nothing to send. By air an order carries up to ${fmt0(AIR_RULES.order)} a day of each, no navy can blockade it, and the nation that flies it burns 1 oil a day for every ${AIR_RULES.unit} units on board, both ways together (half from a Freight Terminal, an Engineering Base or a tier III Airport). Choose <b>By air</b> as you propose the deal on the Trade page; a deal you already have can be sent by air later. An order over ${AIR_RULES.land} that no aircraft carries drops to ${AIR_RULES.land} a day until one flies again.</li>
  <li><b>A joint air route</b>, a joint venture that needs no shared border: each nation pays half, and it gives ${esc(jvGives('air'))}. You take part in at most ${JV_RULES.airMax}, beside your other joint ventures. It takes no gate, and the two share its oil.</li>
  <li><b>A shared airline</b>, a joint venture of ${JV_RULES.line.min} to ${JV_RULES.line.max} nations with one name and one hub, which every member’s Airport flies to. Every member pays the half of a joint air route, and it gives ${esc(jvGives('air',1,4))} (with four members). It is one of your ${JV_RULES.airMax} joint air routes, takes no gate, and all members share its oil. Any member but the hub may leave with notice.</li>
  <li><b>A long-haul flight</b> from a tier III Airport to a nation of another region: ${esc(costText(AIR_RULES.far.fee))} to open, and visitors who come for your own Tourism, worth ${AIR_RULES.far.x} times a passenger route’s. At most ${AIR_RULES.far.max}, each to another region. Trade with players of other regions, and what else links you with them, goes by a World Gateway.</li></ul>
  <p><b>Your flights.</b> The page lists them by the city they start from, with what each brings a day and what is left after its oil. A city gets its ${Math.round(AIR_RULES.own*100)}% once, however many of your own routes meet in it: one that reaches no new city adds nothing, unless it alone links a city to the capital. Choose a flight to see it on the map, or <b>Close several</b> to close more than one at once.</p>
  <p><b>Weather.</b> A storm, a blizzard, fog or a dust storm within ${AIR_RULES.wx.near} hexes of either Airport delays a route until it clears. Its passengers pay only for the flights that flew: a passenger route earns less by the share of the past day it was delayed. Trade deals and output wait for the weather, and lose nothing.</p>
  <p><b>Your airline.</b> It has a name, a logo and aircraft of its own. Others see them on their own board, on your nation page and on the World map, where the <b>Air routes</b> layer shows every flight of the region.</p>
  <p>A route is grounded while its two nations are at war or under an embargo, or when an Airport at either end is gone. It keeps its gate, costs nothing meanwhile, and flies again by itself when that is over.</p>`});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.air=()=>({AIR,AIRP,AIR_RULES,airClean,airRange,airGates,airPorts,airPairOk,airJvSite,airOil,airList,airByDeal,airJoint,airPax,airIncoming,airLinked,airSlots,airNewIn,airDealNote,airDealBtn,airOfferNote,airDealField,airOrderText,airFor,airShare,airCargo,airTidy,airTourOf,airTourSync,airTick,airMine,airStorm,airLate,airWxDay,airFar,airFarD,airFarOpen,airTerm,airLineSite,airlineOf,airlineClean,airFromCall,airMapRoutes,airMapHit,AIR_PAINT,AIR_LIV,jvLineWhyNot,wxSys,wxOver,territory,cityState,economy,maxDeals,mod:()=>lzMod('airroutes')});}catch(e){}

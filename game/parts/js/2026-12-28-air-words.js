/* ───────── air routes: the menu, the words and the notices (28 December 2026; docs/air-routes.md) ─────────
   What the rules and the output do not need at the first page: the Air routes page's place in the menu and its address,
   the "By air" mark and buttons on a trade deal, the range on the Cities page, the stockpile's breakdown, the notices of
   a new range and of a route opened to you, and How to play. The page itself is game/lazy/airroutes.js. */

/* ── the page ── */
const airMine=(n=S.nation)=>!!n&&!n.npc&&(cityList(n).some(c=>(c.b||[]).some(b=>b&&b.k==='airport'))||(n.air||[]).length>0);
HELP_FOR.airroutes='airroutes';HELP_T.airroutes='Airports and air routes';
EXT_PAGES.push('airroutes');NAV_LABELS.airroutes='Air routes';
NAV_WORDS.airroutes='airport airports air route routes flight flights plane planes passengers freight cargo departures gates range international intercontinental terminal';
NAV_ICONS.airroutes=NAV_SVG('<path d="M12 3c.8 0 1.3.7 1.3 1.6v4.9l7.2 4.2v1.8l-7.2-2.2v4.5l2.2 1.7V21L12 20l-3.5 1v-1.5l2.2-1.7v-4.5l-7.2 2.2v-1.8l7.2-4.2V4.6C10.7 3.7 11.2 3 12 3Z"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(!g||g.v.includes('airroutes'))return;const i=g.v.indexOf('trade');g.v.splice(i>=0?i+1:g.v.length,0,'airroutes');})();
/* in the menu once the nation has an Airport, finished or not; its address and the links on other pages always open it */
{const base=navGroups;navGroups=function(){const g=base.apply(this,arguments);if(airMine())return g;return g.map(x=>({...x,items:x.items.filter(([v])=>v!=='airroutes')})).filter(x=>x.items.length);};}
/* what the page shows chosen: v the map's view (reach, all), to the Airport tapped (its hex), d the deal it was opened for,
   m what the last action said, end a route asked to be closed */
const AIRP={v:'reach',to:null,d:'',m:'',end:''};
/* the Ventures tab, where a joint air route is answered, raised and ended */
function airVentures(){AL.tab='ventures';go('diplomacy');}
LZ_API.airroutes=()=>({S,AIRP,AIR_RULES,BTIER,CX_UG,CX_UG_MAX,TIER_ROMAN,MAP,REG,HEX_W,HEX_R,MAP_PW,RES,GW_MAX,JV,JV_RULES,OBS,OPP:()=>OBS||PV||tabPassive,
  airPorts,airList,airJoint,airIncoming,airPax,airOil,airRange,airDeals,airByDeal,airReach,airIs,airNewIn,airSay,airVentures,wrapDx,hexPath,hexDist,clamp,hash,num0,esc,list,cap1,fmtAmt,fmt0,fmtDur,fmtPopShort,
  render,clone,commit,saveSoon,toast,myId,territory,findNation,nameOf,nationLink,flagSVG,resName,stockNow,roundStock,lacking,costText,atWar,sxEmb,cxBldExtras,cityList,cityLabel,popNow,
  bldUnlockAt,jvList,jvLive,jvWaiting,jvState,jvName,jvGives,jvGivesV,jvStatusLine,jvOther,jvSite,jvWhyNot,jvPropose,jvCostHTML,jvHeld,obsWord,still:()=>mfxRM()||document.hidden});
VIEWS_EXT.airroutes=now=>{const u=lzMod('airroutes');return u?u.view(now||Date.now()):`<header class="vh"><p class="eyebrow">Abroad</p><h1>Air routes</h1></header>${lzWait('airroutes','the Air routes page')}`;};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-air]');if(!el)return;const a=el.dataset.air;
  /* from the Trade page: this deal, on the Air routes page */
  if(a==='deal'){const D=economy().active.find(d=>d.id===el.dataset.id);AIRP.d=el.dataset.id;AIRP.m='';AIRP.to=null;
    if(D){const T=territory(),j=T.byId[D.a===myId()?D.b:D.a],L=(airPorts(T).of.get(j)||[]).slice(),mine=airPorts(T).of.get(T.byId[myId()])||[];
      const far=B=>Math.min(1e9,...mine.map(A=>hexDist(A.c,B.c)-airReach(A,B)));L.sort((p,q)=>far(p)-far(q));if(L.length)AIRP.to=L[0].c;}
    go('airroutes');return;}
  if(S.view!=='airroutes')return;const u=lzMod('airroutes');if(u)u.on(e,el);
});

/* ── a trade deal on the Trade page: how it travels ── */
function airDealNote(d){
  if(!d||!d.air)return '';const me=d.air.by===myId();
  return `<span class="pill up">By air</span><span class="deal-warn" style="color:var(--ink-2)">${esc(`${me?'You fly it':nameOf(d.air.by)+' flies it'}, past any blockade${d.air.k?`, and a Freight Terminal delivers ${Math.round(d.air.k*100)}% more`:''}.${me?` It burns ${fmtAmt(d.air.oil)} oil a day.`:''}`)}</span>`;
}
function airDealBtn(d){
  if(!d||OBS||!airMine())return '';const id=esc(d.id);
  if(d.air)return d.air.by===myId()?`<button type="button" class="linkish small" data-air="deal" data-id="${id}">Air route</button> `:'';
  return `<button type="button" class="linkish small" data-air="deal" data-id="${id}">Send by air</button> `;
}

/* ── the Cities page: how far its flights reach, and how many routes may start there ── */
const airFar=r=>r===Infinity?'every nation of the region':`${fmt0(r)} hexes`;
function airSay(t,ln,u){return `flights reach ${airFar(airRange(t,ln,u))}, on up to ${airGates(t)} ${airGates(t)===1?'route':'routes'}`;}
bldGain=(f=>function(ct,k,T){const g=f.apply(this,arguments);if(!g||g.dorm||k!=='airport')return g;
  try{const built=ct.done.includes(k),q=built&&ct.tr&&ct.tr[k]||{t:1,ln:''},u=built&&ct.ug?ct.ug[k]|0:0;
    g.x.push({t:airSay(q.t,q.t===2?bTierLineKey(k,2,q.ln):'',u)});
    if(built&&q.t<3&&u<CX_UG_MAX)g.x.push({t:`the next upgrade adds ${AIR_RULES.step[q.t]} hexes`});}catch(e){}return g;})(bldGain);
rgvCityLine=(f=>function(ct){const h=f.apply(this,arguments);if(!ct||!ct.airK)return h;
  return h+`<p class="hint rgv-cl">${esc(`An air route of your own ends here: +${Math.round(ct.airK*100)}% output while it flies.`)}</p>`;})(rgvCityLine);
tierHelp=(f=>function(){const h=f.apply(this,arguments);try{const T=bTier('airport',3);if(!h||!T)return h;
  return h+` An International Airport at gold II can be retooled to tier III, the ${T.n}, for ${costText(T.cost)}, ${T.gold} gold bars and ${T.h} hours’ work: ${T.lines.world.s}. Its upgrades take gold bars too (${T.ugg.join(', ')}).`;}catch(e){return h;}})(tierHelp);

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
      let txt=e.w==='new'?`The Airport in ${city} is open. Its flights reach ${airFar(e.r1)}, further with every upgrade.`:e.w==='tier'?`The Airport in ${city} is ${tierA(D?D.n:'tier '+TIER_ROMAN[e.l])} now, and its flights reach ${airFar(e.r1)}.`:`The Airport in ${city} has its ${CX_UG[e.l-1].c} upgrade: its flights reach ${airFar(e.r1)} now, not ${fmt0(e.r0)}.`;
      if(e===last&&T&&hi!==undefined){const L=airNewIn(T,hi,e.c.c,e.r0,e.r1);if(L.length)txt+=` Within reach now: ${airNames(L)}.`;}
      out.push({t:e.t,k:'air',kl:'Air Traffic Control',txt,go:'airroutes'});}}
  /* the routes others opened to you: from their own records */
  const me=myId();for(const id of S.mode==='local'?[]:Object.keys(S.world||{})){const x=id!==me&&S.world[id];if(!x||!Array.isArray(x.air))continue;
    for(const r of x.air)if(r&&r.to===me&&r.k!=='own'&&r.reg===REG.id&&r.t<=now&&now-r.t<WD_AGE)
      out.push({t:r.t,k:'air',kl:'Air Traffic Control',txt:r.k==='pax'?`${x.name} opened a passenger route to your Airport. Its visitors spend goods with you every day the flights run.`:`${x.name} sends your trade deal by air now, past any blockade. It pays for the oil.`,go:'airroutes'});}
  return out;
});
{const g=typeof NTF_GROUPS!=='undefined'&&NTF_GROUPS.find(x=>x[0]==='build');if(g&&!g[2].includes('air'))g[2].push('air');}

/* ── How to play ── */
HELP_EXT.push({k:'airroutes',t:'Airports and air routes',body:()=>`<p>An <b>Airport</b> opens at ${fmtPopShort(bldUnlockAt('airport'))} people and flies to other Airports within its range: ${AIR_RULES.range[1]} hexes, and ${AIR_RULES.step[1]} more with every upgrade. The longer range of the two Airports counts, so a nation with a small Airport can be reached from a large one. Every computer nation has an Airport in its capital.</p>
  <ul><li><b>Tier II, the International Airport</b>, reaches ${AIR_RULES.range[2]} hexes, ${AIR_RULES.step[2]} more with every upgrade, in one of three lines: ${Object.values(BTIER.airport[2].lines).map(L=>`the <b>${esc(L.n)}</b> (${esc(L.s)})`).join('; ')}.</li><li><b>Tier III, the ${esc(BTIER.airport[3].n)}</b>, reaches every nation of the region and does the work of all three.</li></ul>
  <p>A route takes one of the <b>gates</b> of the Airport it starts from: ${AIR_RULES.gates[1]} at tier I, ${AIR_RULES.gates[2]} at tier II and ${AIR_RULES.gates[3]} at tier III, and a nation keeps at most ${AIR_RULES.max}. Opening one costs ${esc(costText(AIR_RULES.fee))}, and flying it burns oil every day: ${fmtAmt(AIR_RULES.oil[0])}, and 1 more for every ${AIR_RULES.oil[1]} hexes. On the <b>Air routes</b> page you open:</p>
  <ul><li><b>A route of your own</b>, between Airports in two of your cities, over sea and foreign land: +${Math.round(AIR_RULES.own*100)}% output in both, and a city linked by air to the capital is happier, as one linked by road is. Land cut off from the capital still costs what it did.</li>
  <li><b>A passenger route</b> to another nation. No trade deal is needed: you earn ${fmtAmt(AIR_RULES.pax[0])} to ${fmtAmt(AIR_RULES.pax[0]+100/AIR_RULES.pax[1])} goods a day by their Tourism, they earn half of that by yours, and you gain ${AIR_RULES.gw} goodwill with them.</li>
  <li><b>Trade by air</b>: one of your trade deals flies instead of sailing, and no navy can blockade it.</li>
  <li><b>A joint air route</b>, a joint venture that needs no shared border: each nation pays half, and it gives ${esc(jvGives('air'))}. You take part in at most ${JV_RULES.airMax}, beside your other joint ventures. It takes no gate, and the two share its oil.</li></ul>
  <p>A route is grounded while its two nations are at war or under an embargo, or when an Airport at either end is gone. It keeps its gate, costs nothing meanwhile, and flies again by itself when that is over.</p>`});

if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.air=()=>({AIR,AIRP,AIR_RULES,airClean,airRange,airGates,airPorts,airPairOk,airJvSite,airOil,airList,airByDeal,airJoint,airPax,airIncoming,airLinked,airSlots,airNewIn,airDealNote,airDealBtn,airMine,territory,cityState,economy,maxDeals,mod:()=>lzMod('airroutes')});}catch(e){}

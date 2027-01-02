/* ───────── notifications ───────── */
function notifItems(now){
  const n=S.nation,me=myId(),pin=[],ev=[];if(!n)return {pin,ev};
  const cr=landCredits(n);
  if(expBack(n,now))pin.push({k:'exp',txt:'Your expedition is back with news. Hear the report.',go:'explore'});
  if(cellOf(n.loc)<0)pin.push({k:'land',txt:`${n.name} is not on the map yet. Choose where it begins.`,go:'map'});
  if(cr)pin.push({k:'land',txt:`You have ${cr} land ${cr===1?'credit':'credits'} to spend. Choose where ${n.name} grows next.`,go:'map'});
  const inc=economy().pending.filter(p=>p.to===me&&!p.declined&&!(n.dealNo||[]).includes(p.id));
  if(inc.length)pin.push({k:'trade',txt:`${list([...new Set(inc.map(p=>nameOf(p.from)))])} ${inc.length===1?'offers you a trade deal':'offer you trade deals'}.`,go:'trade'});
  const P=politics();for(const A of P.al.values())if(!A.npc&&A.invited.includes(me)&&!A.members.includes(me))pin.push({k:'alli',txt:`${A.name} has invited you to join.`,go:'diplomacy'});
  const mine=alMine();if(mine&&alMay(mine,me,'gate')&&mine.pending.length)pin.push({k:'alli',txt:`${list(mine.pending.map(nameOf))} ${mine.pending.length===1?'wants':'want'} to join ${mine.name}.`,go:'diplomacy'});
  for(const x of enemies()){const w=warWith(x.id);if(w.direct&&w.theyOffered&&!w.iOffered)pin.push({k:'war',dl:'peace:'+x.id,txt:`${x.n.name} has offered peace.${w.ends?` Unless you answer first, it takes effect by itself at ${fmtTime(w.ends)} on ${fmtDate(w.ends)}.`:''}`,go:'map'});}
  const MY={resign:l=>`${l.b} resigned as ${l.a}. ${l.fx} takes over.`,npcwar:l=>`${l.b} declared war on ${n.name}.`,retire:l=>l.b?`${l.b} retired as ${l.a}. ${l.fx} takes over.`:`Your ${l.a} retired. ${l.fx} takes over.`,npcleft:l=>`${l.b} left ${l.fx}: its values have drifted too far from yours.`,autoland:l=>`${l.a==='1'?'A land credit was':l.a+' land credits were'} spent automatically, around ${l.fx}.`,lost:l=>`${l.b} seized a hex of ${l.fx} from you.`,games:l=>`The results of ${l.a} are in. See how your team did.`,gres:l=>`The results of ${l.a} are in. See how your team did.`,host:l=>`You hosted ${l.a}.`,hostwin:l=>`You will host ${l.a}.`,mile:l=>`${n.name} passed ${l.a} people${l.b?' and is now a '+l.b:''}. Unlocked: ${l.fx}.`,mile0:l=>`Growth milestones have arrived. ${n.name} has already passed ${l.a} of them, with bonus land credits to spend.`};
  const GO={resign:'government',npcwar:'map',retire:'government',npcleft:'diplomacy',autoland:'map',lost:'map',games:'games',gres:'games',host:'games',hostwin:'games',mile:'nation',mile0:'nation'};
  for(const l of n.log)if(MY[l.k])ev.push({t:l.t,k:l.k,txt:MY[l.k](l),go:GO[l.k],dl:dlHexOf(l)});
  const THEY={war:(x,l)=>`${x.n.name} declared war on you.`,peace:(x,l)=>`${x.n.name} made peace with you${l.fx==='return'?' and withdrew from your land':''}.`,aljoin:(x,l)=>`${x.n.name} joined ${l.b}.`,alleave:(x,l)=>`${x.n.name} left ${l.b}.`,alremove:(x,l)=>`${x.n.name} removed you from ${l.fx}.`,tradeno:(x,l)=>`${x.n.name} declined your trade offer.`,reply:(x,l)=>`${x.n.name} answered the matter you raised${l.fx?': '+l.fx:''}.`,conq:(x,l)=>`${x.n.name} seized a hex of ${l.fx} from you.`,trade:(x,l)=>`${x.n.name} signed a trade deal with you.`,tradeend:(x,l)=>`${x.n.name} ended a trade deal with you.`,aladmit:(x,l)=>`${x.n.name} admitted you to ${l.fx||'its alliance'}.`,caught:(x,l)=>`A spy from ${x.n.name} was caught in ${n.name}.`,cede:(x,l)=>`${x.n.name} ceded a border hex on ${l.fx} to you.`,hand:(x,l)=>`${x.n.name} handed you a hex on ${l.fx} that it took in war.`,shared:(x,l)=>`${x.n.name} has raised a matter with you. It is waiting on your desk.`,incident:(x,l)=>`Explorers from ${x.n.name} went tramping across ${l.fx}, on your land.`};
  const TGO={aljoin:'diplomacy',alleave:'diplomacy',alremove:'diplomacy',tradeno:'trade',reply:'diplomacy',war:'map',peace:'map',conq:'map',trade:'trade',tradeend:'trade',aladmit:'diplomacy',caught:'diplomacy',cede:'map',hand:'map',shared:'issues',incident:'explore'};
  for(const x of allNations()){if(x.npc||x.me)continue;for(const l of x.n.log||[])if(l.a===me&&THEY[l.k]&&l.t>=(n.founded||0))ev.push({t:l.t,k:l.k,txt:THEY[l.k](x,l),go:TGO[l.k],dl:dlHexOf(l,x)});
    /* a peace that came by itself: an offer left unanswered for PEACE_AUTO_MS (pairWar); nobody logs it, so it is told here */
    if((n.wars&&n.wars[x.id])||(x.n.wars&&x.n.wars[me])){const d=pairWar(me,x.id),hrsW=ms=>ms/3600000===1?'an hour':ms/3600000+' hours',cool=` Neither of you may declare war again for ${truceWord(x.id)}.`;
      /* the wait was the stage the answering side had faded to, so it is told as it stood (pairWar: wait) */
      const inW=d.wait?` within ${hrsW(d.wait)}`:'';
      if(!d.war&&d.auto&&d.peaceAt<=now&&now-d.peaceAt<14*DAY&&d.peaceAt>=(n.founded||0))ev.push({t:d.peaceAt,k:'peace',go:'map',txt:d.auto===me
        ?`${x.n.name} did not answer your peace offer${inW}, so the peace took effect.${cool}`
        :`You did not answer ${x.n.name}’s peace offer${inW}, so the peace took effect${(x.n.pterm||{})[me]==='return'?' and its troops withdrew from your land':''}.${cool}`});}}
  ev.push(...allianceEvents(n,me));
  ev.push(...runHooks(NOTIF_SOURCES,n,now));
  for(const c of n.cities||[])for(const b of c.b)if(b.d<=now&&now-b.d<14*DAY&&BUILDINGS[b.k])ev.push({t:b.d,k:'build',txt:`${BUILDINGS[b.k].w?'The ':''}${BUILDINGS[b.k].n} in ${cityLabel(n,c)} is complete.`,go:'cities',dl:'bld:'+c.id+':'+b.k});
  const sd=n.seenDm||{};for(const [peer,a] of dmThreads(now))if(!dmMuted(peer))for(const m of a)if(!m.mine)ev.push({t:m.t,k:'msg',txt:`${dmIsGroup(peer)?nameOf(m.from)+' in '+nameOf(peer):nameOf(peer)}${isStaff(m.from)?' (Edictum staff)':''}: “${m.x?(m.x.length>90?m.x.slice(0,88)+'…':m.x):'Image attached'}”`,go:'messages',peer,read:m.t<=(sd[peer]||0)});
  ev.sort((a,b)=>b.t-a.t);
  return {pin,ev:ev.slice(0,40)};
}
function notifCount(now){const n=S.nation;if(!n)return 0;const {pin,ev}=notifItems(now),seen=n.seen||0;return pinNew(n,pin).length+ev.filter(x=>x.t>seen&&!x.read).length;}
const NOTIF_K={land:'Land office',trade:'Board of Trade',alli:'Foreign office',war:'War office',lost:'War office',games:'Games',gres:'Games',host:'Games',hostwin:'Games',mile:'Milestone',mile0:'Milestone',peace:'War office',conq:'War office',tradeend:'Board of Trade',aladmit:'Foreign office',caught:'Intelligence',build:'Ministry of Works',msg:'Message',cede:'Foreign office',hand:'War office',shared:'Foreign office',exp:'Society of Explorers',incident:'Foreign office',aljoin:'Foreign office',alleave:'Foreign office',aldisband:'Foreign office',alremove:'Foreign office',alwar:'War office',tradeno:'Board of Trade',reply:'Foreign office',autoland:'Land office',npcwar:'War office',retire:'Cabinet',npcleft:'Foreign office'};
const BELL_SVG='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.5A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6Zm0 18a2.6 2.6 0 0 0 2.5-2h-5a2.6 2.6 0 0 0 2.5 2Z" fill="currentColor"/></svg>';
function bellButton(now){const c=notifCount(now);return `<button class="bell${S.notifOpen?' on':''}" data-act="notif" aria-expanded="${!!S.notifOpen}" aria-label="Notifications${c?', '+c+' new':''}">${BELL_SVG}<span class="bell-n"${c?'':' hidden'}>${c>99?'99+':c}</span></button>`;}
/* The bell's number comes a moment after the first page of a load (2026-11-23). Working it out (notifItems) reads every
   nation's news, the trade offers, the alliances and the cities' works, about a fifth of a second on a phone, and the
   first page waited for it. That first page shows the bell without its number, and refreshBell puts the number in, in
   place, once the page is up (unless a page drawn meanwhile already has it); every later page works it out as before. */
var BELL1=BELL1||{early:true,full:false};  /* var: render() may run before this point of the script has */
function bellFirst(now){
  if(!BELL1)BELL1={early:true,full:false};
  if(!BELL1.early||S.notifOpen){BELL1.early=false;BELL1.full=true;return bellButton(now);}BELL1.early=false;
  const later=()=>{if(!BELL1.full)try{refreshBell(Date.now());}catch(e){}};
  if(window.requestIdleCallback)requestIdleCallback(later,{timeout:1000});else setTimeout(later,200);
  return `<button class="bell" data-act="notif" aria-expanded="false" aria-label="Notifications">${BELL_SVG}<span class="bell-n" hidden></span></button>`;
}
function notifPanel(now){
  if(!S.notifOpen)return '';
  const {pin,ev}=notifItems(now),prev=S.notifPrev||0;
  const row=(x,pinned)=>`<li class="nt-item${pinned?' pin':''}${(pinned?!!(S.notifPin&&S.notifPin.has(pinSig(x))):x.t>prev&&!x.read)?' new':''}"><button class="nt" data-act="nt-go" data-v="${x.go}" data-peer="${esc(x.peer||'')}"${x.dl?` data-dl="${esc(x.dl)}"`:''}${x.cb?` data-cb="${esc(x.cb)}"`:''}${x.rc?` data-rc="${esc(x.rc)}"`:''}${x.fk?` data-fk="${esc(x.fk)}"`:''}${x.nw?` data-nw="${esc(x.nw)}"`:''}${x.cx?` data-cx="${esc(x.cx)}" data-cxt="${esc(x.tab||'')}" data-cxa="${esc(x.at||'')}"`:''}><span class="nt-k">${NOTIF_K[x.k]||x.kl||'Notice'}${pinned?'':' · '+rel(x.t)}</span><span class="nt-x">${esc(x.txt)}</span></button>${rewardLinksHTML(x.links)}</li>`;
  return `<div class="notif-pop" role="dialog" aria-label="Notifications"><div class="np-h"><b>Notifications</b><button class="linkish small" data-act="notif">Close</button></div>${asmStrip('bell',now)}
    ${pin.length?`<ul class="nts">${pin.map(x=>row(x,true)).join('')}</ul>`:''}
    ${ev.length?`<ul class="nts">${ev.map(x=>row(x,false)).join('')}</ul>`:(pin.length?'':'<p class="hint np-empty">Nothing yet. Wars, trade, messages, matters in your cities, milestones and finished buildings will appear here.</p>')}
  </div>`;
}
function openNotifs(){
  if(S.notifOpen){S.notifOpen=false;render();return;}
  S.notifOpen=true;S.notifPrev=(S.nation&&S.nation.seen)||0;
  const now=Date.now(),{ev,pin}=notifItems(now),fresh=pinNew(S.nation,pin);S.notifPin=new Set(fresh.map(pinSig));
  if(ev.some(x=>x.t>S.notifPrev&&!x.read)||fresh.length){const n=clone(S.nation);n.seen=now;n.bellSeen=pin.map(pinSig).slice(-20);commit(n);
    const later=notifItems(Date.now()).ev.filter(x=>x.t>now&&x.t<=Date.now()&&!x.read);if(later.length){const m=clone(S.nation);m.seen=Math.max(...later.map(x=>x.t));commit(m);}}
  render();
}
function refreshBell(now){
  const b=document.querySelector('.bell-n');if(!b)return;const c=notifCount(now),t=c>99?'99+':String(c),l='Notifications'+(c?', '+c+' new':'');
  /* written only when it changed: an unchanged write still replaces the text and wakes the page's observers every tick */
  if(b.textContent!==t)b.textContent=t;if(b.hidden!==!c)b.hidden=!c;
  const bt=b.closest('.bell');if(bt&&bt.getAttribute('aria-label')!==l)bt.setAttribute('aria-label',l);
}

function nextCityAt(n){const p=popNow(n);return CITY_POP_AT.find(at=>p<at-1e-9)??null;}
/* what unlocks the next city: "300 million people or 4 million km² of land", just one of them once the other is used up
   or '' when neither is; short is for the city list's button */
function nextCityWhen(n,km2,short){const p=nextCityAt(n),a=nextAreaCity(km2),ps=p!=null?fmtPopShort(p)+' people':'',as=a?(a/1e6)+' million km²'+(short?'':' of land'):'';return short?(ps||as):[ps,as].filter(Boolean).join(' or ');}
/* ───────── national statistics ───────── */
/* Hundreds of derived figures for role play. Everything is worked out from a nation's census scores,
   policies, budget, land, cities, trade, cabinet and history, so the numbers move with every decision
   and every nation (computer-run ones too) has a full almanac. */
const STAT_TABS=[['overview','Overview'],['people','People'],['migration','Migration'],['economy','Economy'],['government','Government'],['society','Society'],['environment','Environment'],['military','Military'],['culture','Culture & daily life'],['factbook','Factbook'],['timeline','Timeline']];
const LORE=[['history','History','How the nation came to be, its great moments and its old grudges.'],['geography','Geography & climate','Coasts, mountains, rivers, cities and the weather everyone complains about.'],['people','People & customs','What citizens eat, believe, celebrate and argue about.'],['government','Government & politics','How power works, who holds it and who would like to.'],['military','Armed forces','Traditions, famous regiments, victories and embarrassing defeats.'],['foreign','Foreign relations','Friends, rivals, treaties and the neighbour everyone avoids.']];
const YEAR_MS=2*DAY;
const fmt0=v=>Math.round(v).toLocaleString('en-US');
const fmt1=v=>numFmt(Math.round(v*10)/10,'en-US',1,1);
const pctS=v=>fmt1(v)+'%';
const fmtCount=v=>v>=999.95e6?fmt1(v/1e9)+' billion':v>=999.95e3?fmt1(v/1e6)+' million':fmt0(v);
const seedPick=(n,k,a)=>a[hash(String(n.seed||n.name)+':'+k)%a.length];
function bpOf(n,k){const tot=BUDGET.reduce((a,[q])=>a+(n.budget[q]||0),0)||1;return (n.budget[k]||0)/tot*100;}
function industries(n){
  const s=n.s,p=n.policies||{};
  return [
    ['Arms Manufacturing',s.mil*1.2+s.econ*0.4],['Tourism',s.tour*1.3+s.culture*0.2],['Information Technology',s.sci+s.edu*0.4+s.econ*0.2],
    ['Book Publishing',s.culture*0.8+s.edu*0.6],['Retail',s.econ*0.7+s.wealth*0.6],['Woodchip Exports',(100-s.env)*1.1+s.econ*0.3],
    ['Basket Weaving',(100-s.econ)*0.9+(100-s.sci)*0.4],['Gambling',s.econ*0.4+(100-s.cons)*0.4+s.tour*0.4+(p.gambling?40:0)],
    ['Insurance',s.econ*0.6+(100-s.equal)*0.6],['Pizza Delivery',s.weird*1.1+s.happy*0.3],['Trout Farming',s.env*0.9+(100-s.wealth)*0.3],
    ['Cheese Exports',s.happy*0.5+s.env*0.4+s.cons*0.3],['Uranium Mining',s.mil*0.5+s.sci*0.5+(100-s.env)*0.4],
    ['Beef-Based Agriculture',s.cons*0.6+(100-s.sci)*0.3+s.env*0.2],['Furniture Restoration',71]
  ].sort((a,b)=>b[1]-a[1]);
}
function climateOf(cell){
  if(cell<0)return null;
  const row=Math.floor(cell/MAP.COLS),lat=regLat(row),coast=MAP.coast[cell],T=MAP.T[cell];
  /* colder away from the equator either way: by the latitude's size (south of the equator it once grew hotter, 49 °C at 33° S,
     which made Terra's southern polar land dry steppe); seasons and water temperatures use the same rule */
  const temp=26-(Math.abs(lat)-22)*0.42-(T===4?5:T===3?2:0)+(coast<=1?1:0);
  const rain=Math.round(450+Math.max(0,4-coast)*120+(T>=3?180:0)+hash('rain:'+cellKey(cell))%220);
  const kind=temp<3?'Subarctic':temp<8?(coast<=2?'Cool maritime':'Continental'):temp<15?(coast<=2?'Temperate maritime':'Temperate continental'):temp<19?(rain<750?'Mediterranean':'Warm temperate'):'Subtropical';
  return {temp,rain,kind,lat};
}
/* figures the Statistics page and the currency job (jobs/fx/engine.mjs) share; test/fx.test.mjs checks they agree */
function inflOf(s,p){return clamp(1.2+Math.abs(s.econ-55)*0.05+s.corrupt*0.03-(p.priceCaps?0.6:0)+(p.cashless?-0.3:0),0.2,25);}
function debtOf(n,s,p){return clamp(25+s.tax*0.35-s.wealth*0.25+s.corrupt*0.4-(p.oilFund?15:0)+bpOf(n,'welfare')*0.8+(typeof txDebt==='function'?txDebt(n,Date.now()):0),2,240);}
function creditOf(debt,s){return ['AAA','AA','A','BBB','BB','B','CCC'][clamp(Math.floor((debt*0.5+s.corrupt*0.6+(100-s.econ)*0.2)/22),0,6)];}
function unempOf(s,p){return clamp(2+(100-s.econ)*0.06+(100-s.wealth)*0.05+(p.minimumWage?0.8:0)-(s.tax>70?1:0),1,30);}
function lawOf(s){return clamp((100-s.corrupt)*0.6+s.safety*0.25+s.pol*0.15,0,100);}
/* every derived figure for one nation */
function almanac(x){
  const n=x.n,s=flStatsOf(x.id,n),p=pol(n),now=Date.now(),pop=popNow(n,now),people=pop*1e6,T=territory(),i=T.byId[x.id];
  const hexes=i===undefined?0:T.count[i],area=hexes*AREA_PER_HEX,CS=cityState(T),agg=i===undefined?null:CS.agg[i];
  const cities=agg?Math.max(1,agg.cities):1,E=economy(),ei=E.T.byId[x.id],eff=ei===undefined?{prosper:1,army:1,growth:1}:E.eff[ei];
  const cap=i===undefined?-1:T.list[i].cap,cl=climateOf(cap);
  const urban=clamp(30+cities*5+s.wealth*0.25+s.sci*0.1-(p.rewilding?3:0),15,96);
  const medAge=clamp(19+s.health*0.16+s.wealth*0.1+s.edu*0.05-s.relig*0.04-(p.babyBonus?2:0),17,52);
  const kids=clamp(42-(medAge-17)*0.8,11,45),old=clamp(3+(medAge-17)*0.55,2,30),work=100-kids-old;
  const life=clamp(48+s.health*0.3+s.wealth*0.08+s.safety*0.04+s.env*0.03-(p.smokingBan?0:1.2)+(p.universalHealth?1.5:0),42,94);
  const devout=clamp(s.relig*0.75,1,90),occ=clamp((100-Math.abs(s.relig-50)*1.2)*0.35,4,40),secular=Math.max(0,100-devout-occ);
  const capShare=cpCapShare(x.id,clamp(0.05+urban/100*0.2/(1+0.25*(cities-1)),0.03,0.4));
  const income0=avgIncome(n,x.id),g=gdp(n,now,x.id),perCap=people>0?g/people:0;
  const unemp=unempOf(s,p);
  const infl=inflOf(s,p);
  let gov=clamp(s.tax*0.85,0,80),stateInd=clamp((100-s.econ)*0.3,0,45),black=clamp(s.crime*0.07+s.corrupt*0.1+s.tax*0.04-3,0.3,25);
  if(gov+stateInd+black>97){const k=97/(gov+stateInd+black);gov*=k;stateInd*=k;black*=k;}
  const priv=100-gov-stateInd-black;
  const debt=debtOf(n,s,p);
  const credit=creditOf(debt,s);
  const ind=industries(n).slice(0,5),indTot=ind.reduce((a,c)=>a+c[1],0)||1;
  const weekHours=p.fourDay?32:p.sevenDay?58:clamp(40+(s.econ-50)*0.08-(s.happy-50)*0.04,32,52);
  const approval=govApproval(s);
  const crimeRate=clamp(250+s.crime*55,200,7000);
  const cb={violent:10+s.crime*0.1+(100-s.safety)*0.05,property:40+(100-s.wealth)*0.1,white:8+s.corrupt*0.2+s.econ*0.05,cyber:4+s.sci*0.12,smuggling:3+(p.importTariffs?5:0)+black*0.3};
  const cbt=Object.values(cb).reduce((a,b)=>a+b,0);
  const brig=brigades(n),pers=brig*2400+(p.conscription?people*0.004*ecConscripts(n):0);
  const renew=clamp(5+s.env*0.6+s.sci*0.1-(p.oilDrilling?8:0)+(p.fossilPhaseOut?15:0),2,96),nuclear=clamp(s.sci>60?(s.sci-60)*0.6:0,0,30)*(p.fossilPhaseOut?1.2:1),fossil=Math.max(0,100-renew-nuclear);
  const parties=partiesOf(n);
  return {x,n,s,p,now,pop,people,hexes,area,cities,cl,urban,medAge,kids,old,work,life,devout,occ,secular,capShare,income0,g,perCap,unemp,infl,gov,stateInd,black,priv,debt,credit,ind,indTot,weekHours,approval,crimeRate,cb,cbt,brig,pers,renew,nuclear,fossil,parties,agg,eff,ei,E};
}
/* partiesOf(n): see the Government page (GV), which draws the same parliament */
/* the rows of every table, as [label, value, rankKey?] */
function statRows(A){
  const n=A.n,s=A.s,p=A.p,cur=curPl(n),cityList=A.agg?cityState(territory()).all.filter(c=>c.active&&c.hi===territory().byId[A.x.id]):[];
  const cityPops=cityPopsOf(A);
  const people=A.people,money=v=>fmtBig(v)+' '+esc(cur);
  return {
    people:[
      ['Population',fmtPop(A.pop),'pop'],...vitalRows(A),
      ['Land area',A.area?A.area.toLocaleString('en-US')+' km²':'Not yet settled','area'],['Population density',A.area?fmt1(people/A.area)+' per km²':'—','density'],
      ['Living in towns and cities',pctS(A.urban),'urban'],['Median age',fmt1(A.medAge)+' years','medage'],
      ['Life expectancy',fmt1(A.life)+' years','life'],
     ['Average household',fmt1(clamp(1.9+s.relig*0.012+s.cons*0.01+(100-s.wealth)*0.008,1.8,5.2))+' people'],
      ['Average height',fmt0(160+s.health*0.18+s.wealth*0.05)+' cm'],['Literacy',pctS(clamp(48+s.edu*0.52,35,99.9)),'literacy'],
      ['National language',esc(n.lang||n.demonym)],['Main religion',esc(n.faith||'Not stated')],
      ['Most popular names this year',esc(list([0,1,2].map(k=>MIN_FIRST[hash(String(n.seed||n.name)+':nm:'+edOf(A.now)+':'+k)%MIN_FIRST.length])))],
      ['Most common surname',esc(seedPick(n,'sur',MIN_LAST))]
    ],
    cities:cityPops.map(([nm,v])=>[esc(nm),fmtCount(v)]),
    economy:[
      ['Economic output',money(A.g)+' a year','gdp'],['Output per person',fmt0(A.perCap)+' '+esc(cur),'gdppc'],
      ['Economic growth',econGrowthText(A),'ecogrowth'],['Productivity',gcProdText(n,A.now)],...(wbOf(n)>0?[['Prosperity beyond 100','+'+fmt1(wbOf(n))]]:[]),['Average income',fmt0(A.income0)+' '+esc(cur),'income'],
      ['Poorest 10% earn',fmt0(A.income0*incBand(s,0,0.1))+' '+esc(cur)],['Richest 10% earn',fmt0(A.income0*incBand(s,0.9,1))+' '+esc(cur)],
      ['Gini coefficient',giniOf(s).toFixed(2),'gini'],['Unemployment',pctS(A.unemp),'unemp'],
      ['Inflation',pctS(A.infl),'infl'],['Public debt',pctS(A.debt)+' of output','debt'],['Credit rating',A.credit],
      ['Tax revenue',money(A.g*s.tax/100)+' a year'],...cuStatRows(A),
      ['Working week',fmt0(A.weekHours)+' hours'],['Paid holiday',fmt0(p.holidayEntitlement?30:clamp(10+s.happy*0.1,5,28))+' days a year'],
      ['Minimum wage',p.minimumWage?fmt1(A.income0*0.45/2000)+' '+esc(cur)+' an hour':'None'],
      ['Cars per 1,000 people',fmt0(clamp(80+s.wealth*5-(p.carFree?120:0)-(p.freeTransit?60:0)-s.env*1.2,20,750)),'cars']
    ],
    government:[
      ['Type of state',esc(n.pretitle)],['Classification',esc(classify(s))],['Head of government',esc(n.leader)+(n.ruler?' '+esc(n.ruler):'')],
      ['Government approval',pctS(A.approval),'approval'],['Voter turnout',p.noElections?'No elections held':pctS(p.compulsoryVoting?96:clamp(25+s.pol*0.5+s.edu*0.1,10,92)),'turnout'],
      ['Press freedom',fmt0(clamp(s.civil*0.5+s.pol*0.4-(p.censorship?30:0)-(p.surveillance?10:0)+10,0,100))+' out of 100','press'],
      ['Rule of law',fmt0(lawOf(s))+' out of 100','law'],
      ['Corruption',fmt0(s.corrupt)+' out of 100','corrupt'],['Civil servants per 1,000 people',fmt0(clamp((10+bpOf(n,'admin')*2)*fundOf(s)+s.tax*0.6,1,140))],
      ['Laws passed',n.npc?'Centuries of them, and one more each day':fmt0(decisions(n))],['Policies in force',fmt0(Object.keys(n.policies||{}).length)],
      ['Alliance',esc(allianceName(A.x.id))]
    ],
    law:[
      ['Crimes per 100,000 people',fmt0(A.crimeRate),'crime'],['Murders per 100,000 people',fmt1(clamp(0.3+s.crime*0.06+(p.gunControl?-0.6:0.4)-s.safety*0.01,0.1,30)),'murder'],
      ['Police officers per 100,000',fmt0(clamp((120+bpOf(n,'law')*25+(100-s.civil)*1.5)*(0.2+0.8*fundOf(s)),20,900)),'police'],
      ['Prisoners per 100,000',fmt0(clamp(40+s.cons*1.8+bpOf(n,'law')*12+(p.privatePrisons?60:0)+(p.deathPenalty?30:0)-s.civil*0.8,20,900)),'prison'],
      ['Executions a year',p.deathPenalty?fmt0(A.pop*0.6*(s.crime/50)):'None, capital punishment is not used']
    ],
    health:[
      ['Life expectancy',fmt1(A.life)+' years'],['Infant deaths per 1,000 births',fmt1(clamp(60-s.health*0.5-s.wealth*0.15,1.5,70))],
      ['Doctors per 1,000 people',fmt1(clamp(0.4+s.health*0.045+bpOf(n,'health')*0.05*fundOf(s),0.2,7)),'doctors'],['Hospital beds per 1,000',fmt1(clamp(1+s.health*0.07,0.5,12))],
      ['Public health spending',pubSpend(A,'health')>=0.05?pctS(pubSpend(A,'health'))+' of output':'None, patients pay for everything'],['Obesity',pctS(clamp(8+s.wealth*0.22-s.health*0.1-(p.sugarBan?6:0)-(p.junkFoodTax?3:0),3,45)),'obesity'],
      ['Adults who smoke',pctS(p.smokingBan?clamp(14-s.health*0.08,4,20):clamp(32-s.health*0.15,8,45)),'smoking'],
      ['Alcohol per adult',fmt1(clamp(4+s.happy*0.06+(100-s.relig)*0.05-(p.highDrinkingAge?1.5:0),0.3,15))+' litres a year'],
      ['Children vaccinated',pctS(p.vaccineMandate?98:clamp(55+s.health*0.4+s.edu*0.05,40,97))],['Happiness',fmt1(s.happy/10)+' out of 10','happy']
    ],
    edu:[
      ['School enrolment',pctS(clamp(60+s.edu*0.4,40,100))],['University graduates',pctS(clamp(5+s.edu*0.45+(p.freeUniversity?8:0),3,70)),'grads'],
      ['Pupils per teacher',fmt0(clamp(40-s.edu*0.25-bpOf(n,'edu')*0.3*fundOf(s),9,45))],['Research spending',pctS(clamp(0.2+s.sci*0.045,0.1,6))+' of output','rnd'],
      ['Patents a year',fmt0(A.pop*s.sci*3),'patents'],['Universities',fmt0(2+Math.floor(A.pop/8)+(A.agg?cityState(territory()).all.filter(c=>c.active&&c.done.includes('university')&&c.hi===territory().byId[A.x.id]).length*3:0))],
      ['Internet users',pctS(clamp(20+s.sci*0.5+s.wealth*0.3,10,99)),'internet'],['Mobile phones per 100 people',fmt0(clamp(40+s.wealth*0.9+s.sci*0.3,30,160))],
      ['Average download speed',fmt0(4+Math.pow(s.sci,1.5)*0.12)+' Mbps']
    ],
    environment:[
      ...geoRows(A),['Climate',A.cl?esc(A.cl.kind):'Unknown until settled'],['Average temperature',A.cl?fmt1(A.cl.temp)+' °C':'—'],['Rainfall',A.cl?fmt0(A.cl.rain)+' mm a year':'—'],
      ['Carbon emissions per person',fmt1(clamp(2+s.wealth*0.12+(100-s.env)*0.1-(p.emissions?2:0)-(p.fossilPhaseOut?2:0)+(p.oilDrilling?1.5:0),0.5,25))+' tonnes a year','co2'],
      ['Forest cover',pctS(forestCover(A)),'forest'],
      ['Protected land',pctS(clamp(s.env*0.3+(p.wildlife?5:0)+(p.rewilding?6:0),1,45))],
      ['Air quality index',fmt0(clamp(160-s.env*1.3-(p.emissions?15:0)-(p.carFree?10:0),8,300))+' (lower is cleaner)','aqi'],
      ['Recycling rate',pctS(clamp(5+s.env*0.6,3,85))],['Endangered species',fmt0(Math.max(0,40-s.env*0.35+A.area/100000*2))],
      [`Wild ${esc(plural(n.animal))}`,fmtCount(Math.round(A.pop*1000*(s.env/50)*(p.wildlife?2:1)))]
    ],
    military:[
      ['Army',brig(n),'army'],['Active personnel',fmtCount(A.pers),'personnel'],['Reservists',fmtCount(A.pers*(p.reservists?1.5:0.3))],
      ['Defence share of the budget',pctS(bpOf(n,'defence')),'defshare'],['Defence spending',spendText(A,'defence','None, the army is unpaid')],
      ['Tanks',fmt0(A.brig*14*(p.obsoleteEquipment?1.3:1))],['Combat aircraft',fmt0(A.brig*4*(s.sci/50))],['Combat drones',p.drones?fmt0(A.brig*12):'None'],
      ['Warships',warships(A)],['Nuclear warheads',p.nuclearArsenal?fmt0(20+s.mil*2):'None'],
      ['Joint military training',esc(drWords(econOf(n))||'None')],
      ['Conscription',p.conscription?'Yes':'No'],['At war with',esc(list(allNations().filter(y=>y.id!==A.x.id&&pairWarOf(A.x.id,y.id)).map(y=>y.n.name))||'Nobody')]
    ],
    culture:[
      ['Tourist arrivals',fmtCount((A.people*(s.tour/100)*1.2+s.tour*2000)*(typeof fxArrivals==='function'?fxArrivals(A.x):1))+' a year','tourists'],['Museums and galleries',fmt0(5+s.culture*0.8*(1+A.cities*0.3)),'museums'],
      ['Books published',fmt0(A.pop*s.culture*12)+' a year'],['Films made',fmt0(A.pop*s.culture*0.15+5)+' a year'],
      ['National sport',esc(cap1(n.sport||'football'))],['Plays the national sport',pctS(clamp(10+s.health*0.3+s.happy*0.1,5,70))],
      ['National dish',esc(cap1(n.dish||'fish stew'))],[`Servings of ${esc(n.dish||'fish stew')} a day`,fmtCount(A.people*0.05*(s.culture/50+0.3))],
      ['Meridian Games medals',n.games&&gamesMedals(n)?esc(medalWords(n.games.med)):'None yet'],['Cinema visits per person',fmt1(clamp(0.5+s.culture*0.04+s.wealth*0.02,0.2,6))+' a year']
    ],
    daily:[
      ['Average commute',fmt0(clamp(15+A.urban*0.25-(p.freeTransit?5:0)-(p.carFree?3:0)+(100-s.wealth)*0.05,8,75))+' minutes'],
      ['Rent as a share of income',pctS(clamp(15+A.urban*0.2-(p.rentControl?8:0),10,60))],
      ['Average age at marriage',fmt1(22+A.medAge*0.2+(100-s.cons)*0.05)+' years'],
      ['Divorce rate',p.sevenYearMarriage?'Marriages expire after seven years':pctS(clamp(5+(100-s.cons)*0.4-s.relig*0.15,2,60))],
      ['Cups of coffee a day',fmt1(clamp(0.6+s.wealth*0.02+s.econ*0.01,0.3,4.5))],['Daily screen time',fmt1(clamp(2+s.sci*0.04+s.weird*0.01,1,9))+' hours'],
      ['Households with a dog',pctS(clamp(20+s.happy*0.15-(p.dogLicence?6:0),5,60))],['Households with a cat',pctS(clamp(18+s.weird*0.12-(p.catCurfew?5:0),5,55))],
      ['Rudeness',fmt0(clamp(100-s.happy*0.6-s.cons*0.2+s.weird*0.2,0,100))+' out of 100'],
      ['Clocks',p.decimalTime?'Decimal, ten hours a day':'Twenty-four hours, like everyone else'],['Hats',p.hats?'Compulsory':'Optional'],
      ['Beaches',p.nudity?'Clothing optional':'Swimwear expected'],['Most-read newspaper',esc(`The ${n.capital} ${seedPick(n,'paper',['Herald','Gazette','Courier','Clarion','Chronicle','Observer','Tribune'])}`)],
      ['National drink',esc(seedPick(n,'drink',['Tea','Coffee','Cider','Beer','Kvass','Mint lemonade','Hot chocolate','Buttermilk','Plum brandy','Sparkling water']))],
      ['Founding Day',n.npc?'Lost to history':fmtDate(n.founded).replace(/ \d{4}$/,'')],['Motto',n.motto?'<span class="fmu-no">“'+esc(n.motto)+'”</span>':'None'],['Anthem',n.anthem?'“'+esc(n.anthem)+'”':'Untitled']
    ]
  };
}
function pairWarOf(a,b){try{return !!atWar(a,b);}catch(e){return false;}}
/* raw numbers for ranking against the region */
const RANKED={pop:A=>A.pop,area:A=>A.area,density:A=>A.area?A.people/A.area:0,urban:A=>A.urban,life:A=>A.life,gdp:A=>A.g,gdppc:A=>A.perCap,income:A=>A.income0,unemp:A=>A.unemp,approval:A=>A.approval,crime:A=>A.crimeRate,army:A=>A.brig,happy:A=>A.s.happy,tourists:A=>A.s.tour,co2:A=>A.s.wealth*0.12+(100-A.s.env)*0.1,debt:A=>A.debt,literacy:A=>A.s.edu,internet:A=>A.s.sci+A.s.wealth*0.6};
let almMemo={k:'',v:null};
function allAlmanacs(){
  const k=allNations().map(x=>x.id+':'+(x.n.updatedAt||0)).join('|')+'|'+Math.floor(Date.now()/60000);
  if(almMemo.k===k)return almMemo.v;
  const v=new Map(allNations().map(x=>[x.id,almanac(x)]));almMemo={k,v};return v;
}
/* history: a snapshot every few hours, kept in the nation's own record */
function recordHistory(n,now){
  const h=Array.isArray(n.hist)?n.hist:[];const last=h[h.length-1];
  if(last&&now-last.t<3*3600e3)return;
  const hq=Math.round(prodOf(n,now)*1000)/1000,hw=Math.round(wbOf(n)*10)/10,he={t:now,p:Math.round(popNow(n,now)*1000)/1000,s:STAT_KEYS.map(k=>Math.round(n.s[k]*10)/10),e:Math.round(prosperOf(n,myId())*1000)/1000};
  if(hq>1)he.q=hq;if(hw>0)he.w=hw;
  n.hist=h.concat(he).slice(-90);
}
function hbars(rows,unit){
  const max=Math.max(...rows.map(r=>r[1]),1e-9);
  return `<ul class="hb">${rows.map(([l,v,t,on])=>`<li${on?' class="on"':''} tabindex="0" data-tip="${esc(l+': '+(t||fmt1(v)+(unit||'')))}"><span class="hb-l">${esc(l)}</span><span class="hb-t"><i style="width:${(v/max*100).toFixed(1)}%"></i></span><span class="hb-v">${esc(t||fmt1(v)+(unit||''))}</span></li>`).join('')}</ul>`;
}
function stack(parts){
  const tot=parts.reduce((a,q)=>a+q[1],0)||1;
  return `<div class="stk-bar" role="img" aria-label="${esc(parts.map(q=>q[0]+' '+fmt1(q[1]/tot*100)+'%').join(', '))}">${parts.map((q,k)=>`<span class="stk-seg s${k+1}" style="flex-grow:${(q[1]/tot*1000).toFixed(0)}" tabindex="0" data-tip="${esc(q[0]+': '+fmt1(q[1]/tot*100)+'%')}"></span>`).join('')}</div>
    <ul class="stk-leg">${parts.map((q,k)=>`<li><i class="sw-k s${k+1}"></i>${esc(q[0])} <b>${fmt1(q[1]/tot*100)}%</b></li>`).join('')}</ul>`;
}
function stTable(rows){
  return `<table class="st-table"><tbody>${rows.map(([l,v,rk])=>{const r=rk&&rankIn(rk,S.statsFor||myId());return `<tr><th scope="row">${l}</th><td>${v}</td><td class="st-rk">${rkCell(r)}</td></tr>`;}).join('')}</tbody></table>`;
}
function stCard(title,body,wide){return `<section class="st-card${wide?' wide':''}"><h3 class="st-h">${title}</h3>${body}</section>`;}
function timelineOf(n,id){
  const ev=[],yr=t=>Math.max(1,Math.floor((t-(n.founded||t))/YEAR_MS)+1);
  if(!n.npc)ev.push({t:n.founded,txt:`${n.name} was founded.`});
  for(const a of n.answered||[])if(a.o>=0&&a.fx)ev.push({t:a.t,txt:`Following new legislation, ${a.fx}.`});
  const skip=new Set(['issue','found']);
  for(const l of n.log||[]){if(skip.has(l.k))continue;const txt=logLine(l,n,id);if(txt)ev.push({t:l.t,txt});}
  ev.sort((a,b)=>b.t-a.t);
  const seen=new Set(),out=[];for(const e of ev){const k=e.t+e.txt;if(seen.has(k))continue;seen.add(k);out.push(e);}
  return {ev:out,yr};
}
function logLine(l,n,id){
  const tg=()=>{const t=findNation(l.a);return t?t.n.name:(l.b||'a former nation');};
  switch(l.k){
    case 'settle':return `${n.name} settled on ${l.a}.`;case 'cat':return `${n.name} was reclassified from ${l.a} to ${l.b}.`;case 'flag':return `A new national flag was adopted.`;
    case 'war':return `War was declared on ${tg()}.`;case 'peace':return `Peace was made with ${tg()}.`;case 'conq':return `A hex of ${l.fx} was taken from ${tg()}.`;case 'lost':return `${tg()} seized a hex of ${l.fx}.`;
    case 'alfound':return `The alliance ${l.b} was founded.`;case 'aljoin':return `${n.name} joined ${l.b}.`;case 'alleave':return `${n.name} left ${l.b}.`;
    case 'trade':return `A trade deal was signed with ${tg()}.`;case 'tradeend':return `A trade deal with ${tg()} ended.`;
    case 'natren':return `${l.b} changed its name to ${l.a}.`;
    case 'capmove':return `The government moved from ${l.a} to ${l.b}, the new capital.`;
    case 'cityren':return `The city of ${l.b} was renamed ${l.a}.`;case 'rvren':return l.b?`${cap1(l.b)} was renamed ${l.a}.`:`A river was named ${l.a}.`;case 'wtren':return l.b?`${cap1(l.b)} was renamed ${l.a}.`:l.fx==='s'?`The sea off its coast was named ${l.a}.`:`A lake was named ${l.a}.`;case 'mrren':return l.b?`${cap1(l.b)} was renamed ${l.a}.`:`A mountain range was named ${l.a}.`;case 'cityab':return `The city of ${l.a} on ${l.fx} was abandoned.`;case 'bidoff':return `The bid to host ${l.a} was withdrawn.`;
    case 'city':return `The city of ${l.a} was founded on ${l.fx}.`;case 'wonder':return `The ${l.b} was completed in ${l.a}.`;
    case 'sack':return `The ${l.a}, ${l.b}, was sacked.`;case 'leader':return `${l.a} ${l.b} took office as leader.`;
    case 'games':return `The national team won ${l.fx} at ${l.a}.`;case 'host':return `${n.name} hosted ${l.a}.`;case 'hostwin':return `${n.name} won the right to host ${l.a}.`;
    case 'mile':return `The population passed ${l.a}${l.b?`, and ${n.name} became a ${l.b}`:''}.`;
    case 'rec':return l.a==='1'?`A hex of new land off ${l.fx} was reclaimed from the sea.`:`${l.a} hexes of new land off ${l.fx} were reclaimed from the sea.`;
    case 'disc':return `The nation’s explorers discovered ${siteName(+l.a)}.`;case 'incident':return `An expedition strayed onto ${poss(tg())} land.`;
    case 'cede':return `A border hex on ${l.fx} was ceded to ${tg()}.`;case 'hand':return `A hex on ${l.fx} taken in war was handed to ${tg()}.`;case 'lswap':return `A hex on ${l.a} was given up for free land on ${l.fx}.`;case 'take':return `A border hex on ${l.fx} was annexed from ${tg()}.`;case 'shared':return `${n.name} raised a matter with ${tg()}.`;
    case 'sym':return `${n.name} can now choose ${symWhat(String(l.a||'').split(',').filter(k=>SYM_AT[k]),n)}.`;
    case 'ptyren':return `${cap1(ptyThe(l.b))} became ${ptyThe(l.a)}.`;case 'ptyset':return `${l.b==='1'?'A party was':'The parties were'} renamed in the ${String(l.a).toLowerCase()} style.`;case 'ptydef':return `The parties went back to their old names.`;
    case 'cur':return `${n.name} renamed its national currency from the ${l.a} to the ${l.b}.`;case 'fxm':return cuMileText(id,l.a,l.b,l.fx||cuOf(n).nm,REG.name);
    default:return '';
  }
}
function loreDraft(n,k,A){
  const D=n.demonym,cl=A.cl,place=A.hexes?placePhrase(territory().list[territory().byId[A.x.id]].cap):'somewhere in the Meridian Reach';
  const T={
    history:`${n.name} was founded ${n.npc?'long ago':'on '+fmtDate(n.founded)}, ${place}. Its people still argue about who arrived first and who brought the sandwiches.`,
    geography:`${n.name} covers ${A.area?A.area.toLocaleString('en-US')+' km²':'a modest stretch of land'} ${place}.${cl?` The climate is ${cl.kind.toLowerCase()}, averaging ${fmt1(cl.temp)} °C, with ${fmt0(cl.rain)} mm of rain a year.`:''} The capital, ${n.capital}, is home to about ${fmtCount(A.people*A.capShare)} people.`,
    people:`Most ${plural(D)} speak ${n.lang||D}${n.faith?` and follow ${n.faith}`:''}. Life expectancy is ${fmt1(A.life)} years, the national dish is ${n.dish||'fish stew'} and the national sport is ${n.sport||'football'}.`,
    government:`${fullName(n)}, which the Bureau classifies as ${classify(n.s)}, is led by its ${n.leader}${n.ruler?' '+n.ruler:''}. The government enjoys ${fmt0(A.approval)}% approval, and the largest party is ${/^the /i.test(A.parties[0].nm)?'':'the '}${A.parties[0].nm}.`,
    military:`The armed forces field ${brig(n)} and ${fmtCount(A.pers)} active personnel${A.p.conscription?', filled by conscription':''}.`,
    foreign:`${n.name} belongs to ${allianceName(A.x.id)==='None'?'no alliance, and prefers to keep its options open':allianceName(A.x.id)}.`
  };
  return T[k];
}
function statsView(){
  const id=S.statsFor&&findNation(S.statsFor)?S.statsFor:myId(),x=findNation(id);
  if(!x)return '';S.statsFor=id;
  const A=allAlmanacs().get(id)||almanac(x),n=x.n,R=statRows(A),tab=S.statsTab||'overview',mine=x.me;
  const yr=n.npc?null:Math.max(1,Math.floor((Date.now()-n.founded)/YEAR_MS)+1);
  const pick=allNations().sort((a,b)=>(b.me?1:0)-(a.me?1:0)||a.n.name.localeCompare(b.n.name));
  /* a classified topic of another nation (the nation page, n.vl): its tab and figures are blacked out until your agents read them */
  const cn=Date.now(),hid=k=>(!mine||LOOK)&&clsHide(x,k,cn),CLS_TAB={economy:'eco',budget:'eco',military:'mil',timeline:'leg',...(LOOK?{forecast:'eco'}:{})},eh=hid('eco');
  const tiles=[['Population',fmtPop(A.pop),'pop'],['Output per person',eh?CLS_BAR:fmt0(A.perCap)+' '+esc(curPl(n)),eh?'':'gdppc'],['Life expectancy',fmt1(A.life)+' years','life'],['Unemployment',pctS(A.unemp),'unemp'],['Government approval',pctS(A.approval),'approval'],['Crimes per 100,000',fmt0(A.crimeRate),'crime']];
  let body='';
  if(tab==='overview'){
    const h=histOf(n,A);
    body=`<div class="st-tiles">${tiles.map(([l,v,rk])=>{const r=rk?rankIn(rk,id):null;return `<div class="fig"><span class="lbl">${l}</span><span class="fig-v st-v">${v}</span><span class="fig-s">${r?rkTile(r):''}</span></div>`;}).join('')}</div>
      ${`<h3 class="st-h">History</h3><p class="hint" style="margin-bottom:12px">${n.npc?`A record is kept each day, when ${esc(n.name)} passes its law.`:`A snapshot is taken every few hours while ${esc(n.name)} is played.`}</p><div class="lcs">${HIST_SERIES.filter(q=>!(eh&&q[0]==='Average income')).map(([t,f,fv,sc])=>lineChart(t,h.map(q=>[q.t,f(q)]),fv,sc)).join('')}</div>`}
      ${eh?clsPane(x,'eco'):`<div class="st-grid">${stCard('Where the money comes from',stack([['Private sector',A.priv],['Government',A.gov],['State-owned industry',A.stateInd],['Black market',A.black]]))}${stCard('Largest industries',hbars(A.ind.map(c=>[c[0],c[1]/A.indTot*100,pctS(c[1]/A.indTot*100)])))}</div>`}`;
  }else if(tab==='people'){
    body=`<div class="st-grid">${stCard('Population',stTable(R.people),true)}${stCard('Age',stack([['Children',A.kids],['Working age',A.work],['Retired',A.old]]))}${stCard('Belief',stack([['Devout',A.devout],['Occasional',A.occ],['Not religious',A.secular]]))}${stCard('Largest cities',stTable(R.cities))}</div>`;
  }else if(tab==='economy'){
    const inc=['Poorest fifth','Second fifth','Middle fifth','Fourth fifth','Richest fifth'].map((l,k)=>[l,A.income0*incBand(n.s,k/5,(k+1)/5)]);
    const T=territory(),ti=T.byId[id],E=A.E,ei=A.ei;
    const trade=ei===undefined?'':stCard('Trade a day',`<table class="st-table st-cols"><thead><tr><th scope="col">Resource</th><th scope="col">Made</th><th scope="col">Sold</th><th scope="col">Bought</th></tr></thead><tbody>${RES.map(r=>`<tr><th scope="row">${resIco(r,'s')}${esc(RES_INFO[r][0])}</th><td>${fmtAmt(E.prod[r][ei])}</td><td>${fmtAmt(E.exp[r][ei])}</td><td>${fmtAmt(E.imp[r][ei])}</td></tr>`).join('')}</tbody></table>`);
    body=`<div class="st-grid">${stCard('The economy',stTable(R.economy),true)}${stCard('Average income by fifth of earners',hbars(inc.map(([l,v])=>[l,v,fmt0(v)+' '+curPl(n)])))}${stCard('Where the money comes from',stack([['Private sector',A.priv],['Government',A.gov],['State-owned industry',A.stateInd],['Black market',A.black]]))}${stCard('Largest industries',hbars(A.ind.map(c=>[c[0],c[1]/A.indTot*100,pctS(c[1]/A.indTot*100)])))}${trade}</div>`;
  }else if(tab==='government'){
    const b=budgetSorted(n);
    body=`<div class="st-grid">${stCard('The state',stTable(R.government),true)}${stCard(n.policies.noElections?'Parliament (elections suspended)':`Parliament: ${fmt0(A.parties.reduce((a,q)=>a+q.seats,0))} seats`,hbars(A.parties.map(q=>[q.nm,q.v,q.seats+(q.seats===1?' seat · ':' seats · ')+pctS(q.v)])))}${stCard('Spending by department',hbars(b.map(q=>[q.name,q.pct,pctS(q.pct)])))}</div>`;
  }else if(tab==='society'){
    body=`<div class="st-grid">${stCard('Law and order',stTable(R.law))}${stCard('Crimes by type',hbars([['Theft and burglary',A.cb.property],['Violent crime',A.cb.violent],['Fraud and bribery',A.cb.white],['Cybercrime',A.cb.cyber],['Smuggling',A.cb.smuggling]].map(([l,v])=>[l,v/A.cbt*100,pctS(v/A.cbt*100)])))}${stCard('Health',stTable(R.health))}${stCard('Education and science',stTable(R.edu))}</div>`;
  }else if(tab==='environment'){
    body=`<div class="st-grid">${stCard('Land, air and wildlife',stTable(R.environment),true)}${stCard('Where electricity comes from',stack([['Renewables',A.renew],['Fossil fuels',A.fossil],['Nuclear',A.nuclear]]))}${landCard(A)}</div>`;
  }else if(tab==='migration'){
    body=migrationTab(A,id);
  }else if(tab==='military'){
    /* a nation that classifies its armed forces is listed last, without its figure */
    const hA=B=>B.x&&!B.x.me&&clsHide(B.x,'mil',cn)?1:0,armies=[...allAlmanacs().values()].sort((a,b)=>hA(a)-hA(b)||(hA(a)?0:b.brig-a.brig)||a.n.name.localeCompare(b.n.name));
    body=`<div class="st-grid">${stCard('Armed forces',stTable(R.military),true)}${stCard('Armies of the '+REGION,hbars(armies.map(B=>hA(B)?[B.n.name,0,'Classified',B.x.id===id]:[B.n.name,B.brig,fmt0(B.brig)+(B.brig===1?' brigade':' brigades'),B.x.id===id])))}</div>`;
  }else if(tab==='culture'){
    body=`<div class="st-grid">${stCard('Culture and leisure',stTable(R.culture))}${stCard('Daily life',stTable(R.daily))}</div>`;
  }else if(tab==='factbook'){
    const lore=n.lore||{},edit=mine&&S.loreEdit;
    body=edit?`<form id="lore-form" class="lore-form" novalidate><p class="hint">Write your nation’s story. Other players read it on your Statistics page. Up to 2,000 characters a section.</p>
      ${LORE.map(([k,t,h])=>`<div class="field"><label for="lore-${k}">${t}</label><textarea class="input" id="lore-${k}" data-bind="lore.${k}" maxlength="2000" rows="5" placeholder="${esc(h)}">${esc((S.loreDraft||{})[k]??lore[k]??'')}</textarea><div class="row lore-tools"><button type="button" class="linkish small" data-act="lore-suggest" data-k="${k}">Start me off from the statistics</button><span class="hint" id="lore-n-${k}">${(((S.loreDraft||{})[k]??lore[k]??'')).length} / 2,000</span></div></div>`).join('')}
      <div class="row"><button class="btn" type="submit">Save the factbook</button><button class="btn ghost" type="button" data-act="lore-cancel">Cancel</button></div></form>`
      :`${mine?`<div class="row" style="margin-bottom:16px"><button class="btn" data-act="lore-edit">Write your factbook</button></div>`:''}
      ${LORE.some(([k])=>lore[k])?`<div class="lore">${LORE.filter(([k])=>lore[k]).map(([k,t])=>`<section class="lore-s"><h3 class="st-h">${t}</h3>${String(lore[k]).split(/\n{2,}/).map(par=>`<p>${esc(par)}</p>`).join('')}</section>`).join('')}</div>`:mine?`<div class="empty"><p class="empty-h">No factbook yet</p><p>Tell the world who you are: your history, your land, your customs and your grudges. Until you do, other nations see the Bureau’s own dry summary.</p></div>`
        :`<div class="lore"><p class="hint lore-src">${esc(n.name)} has not written its own story, so the Bureau of Statistics compiled this entry from public records.</p>${LORE.map(([k,t])=>`<section class="lore-s"><h3 class="st-h">${t}</h3><p>${esc(loreDraft(n,k,A))}</p></section>`).join('')}</div>`}`;
  }else if(tab==='timeline'){
    const {ev,yr:Y}=timelineOf(n,id);
    body=n.npc?`<div class="empty"><p class="empty-h">Before records began</p><p>${esc(n.name)} is older than the archives.</p></div>`:`<ol class="tl">${ev.slice(0,120).map(e=>`<li><span class="tl-y">Year ${Y(e.t)}</span><span class="tl-d">${fmtDate(e.t)}</span><span class="tl-x">${esc(e.txt)}</span></li>`).join('')}</ol>`;
  }
  body=fpStats(tab,body,x,A);
  if(CLS_TAB[tab]&&hid(CLS_TAB[tab]))body=clsPane(x,CLS_TAB[tab]);
  return `<header class="vh"><p class="eyebrow">Bureau of Statistics</p><h1>${esc(n.name)} in figures</h1><p>${esc(fullName(n))}${yr?`, in its ${ordinal(yr)} year`:''}. Every figure here follows from the nation’s laws, budget, land and people${n.npc?'. Its government passes one law a day, and each law moves them':', so each decision moves them'}. A year passes every two days.</p></header>
    <div class="st-top"><label class="lbl" for="st-for">Nation</label><select class="input" id="st-for" data-bind="stfor">${pick.map(y=>`<option value="${esc(y.id)}"${y.id===id?' selected':''}>${esc(y.n.name)}${y.me?' (you)':y.npc?' (computer)':''}</option>`).join('')}</select></div>
    ${stTabsHTML(tab,k=>!!(CLS_TAB[k]&&hid(CLS_TAB[k])))}
    <div class="st-body">${body}</div>`;
}
/* tooltips for bars, segments and line charts */
function vtip(){let t=document.getElementById('vtip');if(!t){t=document.createElement('div');t.id='vtip';t.className='vtip';t.setAttribute('role','tooltip');t.hidden=true;document.body.appendChild(t);}return t;}
function showTip(text,x,y){const t=vtip();t.textContent=text;t.hidden=false;const w=t.offsetWidth,h=t.offsetHeight;t.style.left=Math.max(6,Math.min(window.innerWidth-w-6,x-w/2))+'px';t.style.top=Math.max(6,y-h-12)+'px';}
function hideTip(){const t=document.getElementById('vtip');if(t)t.hidden=true;document.querySelectorAll('.lc-x').forEach(l=>l.setAttribute('hidden',''));}
document.addEventListener('pointerover',e=>{const m=e.target.closest&&e.target.closest('[data-tip]');if(m){const r=m.getBoundingClientRect();showTip(m.dataset.tip,r.left+r.width/2,r.top);}});
document.addEventListener('pointerout',e=>{if(e.target.closest&&e.target.closest('[data-tip]'))hideTip();});
document.addEventListener('focusin',e=>{const m=e.target.closest&&e.target.closest('[data-tip]');if(m){const r=m.getBoundingClientRect();showTip(m.dataset.tip,r.left+r.width/2,r.top);}});
document.addEventListener('focusout',e=>{if(e.target.closest&&(e.target.closest('[data-tip]')||e.target.closest('.lc-svg')))hideTip();});
document.addEventListener('pointermove',e=>{
  const sv=e.target.closest&&e.target.closest('.lc-svg');if(!sv)return;
  const pts=JSON.parse(sv.dataset.lc),x0=+sv.dataset.x0,x1=+sv.dataset.x1,r=sv.getBoundingClientRect(),vb=sv.viewBox.baseVal,pl=+sv.dataset.pl,pr=+sv.dataset.pr;
  const fx=(e.clientX-r.left)/r.width*vb.width,t=x0+(fx-pl)/(vb.width-pl-pr)*(x1-x0);
  let best=0;pts.forEach((q,k)=>{if(Math.abs(q[0]-t)<Math.abs(pts[best][0]-t))best=k;});
  const px=pl+(pts[best][0]-x0)/(x1-x0||1)*(vb.width-pl-pr),ln=sv.querySelector('.lc-x');ln.setAttribute('x1',px);ln.setAttribute('x2',px);ln.removeAttribute('hidden');
  showTip(`${pts[best][1]} · ${fmtDate(pts[best][0])}`,r.left+px/vb.width*r.width,r.top);
});
document.addEventListener('pointerleave',e=>{if(e.target.classList&&e.target.classList.contains('lc-svg'))hideTip();},true);

/* ───────── land types, neighbours, follow-up chains and land from the sea ───────── */
/* Every land hex has a land type, derived once from height, climate and smooth noise. Issues ask
   for land types through geo(n,tag), which reads a snapshot (n.geo) taken at each commit, so the
   issue a player is dealt never changes under them as the shared map moves. */
const BIOME_KEY=['','farmland','forest','marsh','arid','hills','mountain','polder'];
const BIOME_NAME=['','Farmland','Forest','Marsh','Dry steppe','Hills','Mountains','Reclaimed land'];
const MAP_T0=MAP.T.slice();
/* ── lakes ──
   Water shut in by land: a body of at most LAKE_MAX hexes of water that never reaches the open sea (the top or
   bottom edge of the map, which every ocean touches). Lake hexes are claimed like land, a credit a hex, and drawn
   under a paler wash of their holder's colour (LAKE_A of the usual), so the water shows through. They yield
   nothing, carry no city, road or province seat, are never taken in war, and the core never grows over them.
   Worked out once, on first use, from the map as it was made (MAP_T0), so a reclaimed hex leaves its lake whole. */
const LAKE_MAX=40,LAKE_A=0.42;
let LAKE=null;
function lakeMap(){
  if(LAKE)return LAKE;
  const N=MAP.N,T=MAP_T0,nb=MAP.nbr,out=new Uint8Array(N),seen=new Uint8Array(N);
  for(let i=0;i<N;i++){if(T[i]>=2||seen[i])continue;const cells=[i];seen[i]=1;let open=false;
    for(let q=0;q<cells.length;q++){const a=cells[q];for(let d=0;d<6;d++){const j=nb[a*6+d];if(j<0){open=true;continue;}if(T[j]<2&&!seen[j]){seen[j]=1;cells.push(j);}}}
    if(!open&&cells.length<=LAKE_MAX)for(const c of cells)out[c]=1;}
  return LAKE=out;
}
/* a hex of a lake (still water: a reclaimed one is land again), and a hex a claim may take: land or lake */
const isLake=c=>c>=0&&MAP.T[c]<2&&(LAKE||lakeMap())[c]===1;
const claimLand=c=>c>=0&&(MAP.T[c]>=2||isLake(c))&&!(typeof fcFreeAt==='function'&&fcFreeAt(c))&&!(typeof tribeHeld==='function'&&tribeHeld(c));
/* the land a lake lies in: the landmass of the nearest shore */
function lakeShore(c){
  const seen=new Set([c]),q=[c];
  for(let h=0;h<q.length&&h<LAKE_MAX+2;h++){const a=q[h];for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j<0||seen.has(j))continue;if(MAP.T[j]>=2&&MAP.comp[j]>=0)return landName(j);seen.add(j);q.push(j);}}
  return landName(c);
}
const BIOME=bakedTab('b',MAP)||(()=>{
  const N=MAP.N,b=new Uint8Array(N),h=(x,y,s)=>hash(s+':'+x+':'+y)/4294967296,sm=t=>t*t*(3-2*t);
  const vn=(x,y,s)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=sm(x-ix),fy=sm(y-iy),a=h(ix,iy,s),c1=h(ix+1,iy,s),c2=h(ix,iy+1,s),d=h(ix+1,iy+1,s);return a+(c1-a)*fx+(c2-a)*fy+(a-c1-c2+d)*fx*fy;};
  const fn=(x,y,s)=>0.65*vn(x,y,s)+0.35*vn(x*2.1+5,y*2.1+3,s+'b');
  for(let i=0;i<N;i++){
    const t=MAP.T[i];if(t<2)continue;if(t===4){b[i]=6;continue;}
    const c=i%MAP.COLS-BIO.ox,r=((i/MAP.COLS)|0)-BIO.oy,f=fn(c/7,r/5,'bf'+BIO.s);
    if(t===3){b[i]=f>BIO.fh?2:5;continue;}
    const w=fn(c/6,r/4.5,'bw'+BIO.s),d=fn(c/9,r/6,'bd'+BIO.s),cl=climateOf(i);
    b[i]=(MAP.coast[i]<=1&&w>BIO.wc)||w>BIO.wa?3:cl.temp>=BIO.dt&&MAP.coast[i]>=2&&d>BIO.dd?4:f>BIO.fo?2:1;
  }
  return b;
})();
function terrName(c){return c>=0&&MAP.T[c]>=2?BIOME_NAME[BIOME[c]]||TERRAIN[MAP.T[c]]:TERRAIN[MAP.T[c]]||'';}
/* paint classes for the map: 1 shallow sea, 2 farmland, 3 hills, 4 mountains, 5 forest, 6 marsh, 7 steppe, 8 polder */
const PAINT_OF=[0,2,5,6,7,3,4,8];
function paintOf(i){const t=MAP.T[i];return t<2?t:PAINT_OF[BIOME[i]]||t;}
const PAINT_COL=[null,'sea2','land','hill','mount','forest','marsh','arid','polder'];
/* a wood without its trees on the map: felled under a nation's clear-felling law (mpForestGlyphVisible). The trees and what the
   season lays on them (seaSigns) both ask here */
function treeFelled(T,i,kind){const o=T?.owner[i],n=o>=0?T.list[o].n:null;return !!n&&(kind==='main'||kind==='visit')&&mapOpt('mp-landscape',true)&&!lensOn(kind)&&!mpForestGlyphVisible(n,i);}
function biomeGlyphs(g,byP,col,s,T,kind){
  g.strokeStyle=col.coast;g.fillStyle=col.coast;g.lineWidth=1/s;
  g.beginPath();for(const i of byP[5]){if(treeFelled(T,i,kind))continue;const x=MAP.cx[i],y=MAP.cy[i];for(const [dx,dy] of [[-2.4,-0.4],[2.2,1.2]]){g.moveTo(x+dx+1.6,y+dy-1.6);g.arc(x+dx,y+dy-1.6,1.6,0,Math.PI*2);g.moveTo(x+dx,y+dy);g.lineTo(x+dx,y+dy+1.8);}}g.stroke();
  g.beginPath();for(const i of byP[6]){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x-3.6,y+1.8);g.lineTo(x-0.6,y+1.8);g.moveTo(x+0.6,y-0.4);g.lineTo(x+3.6,y-0.4);g.moveTo(x-2.1,y+1.8);g.lineTo(x-2.7,y-0.6);g.moveTo(x-2.1,y+1.8);g.lineTo(x-1.3,y-0.4);g.moveTo(x+2.1,y-0.4);g.lineTo(x+2.1,y-2.8);}g.stroke();
  g.beginPath();for(const i of byP[7]){const x=MAP.cx[i],y=MAP.cy[i];for(const [dx,dy] of [[-2.6,-1],[0.4,1.6],[2.8,-0.8],[-0.8,-2.6]]){g.moveTo(x+dx+0.6,y+dy);g.arc(x+dx,y+dy,0.6,0,Math.PI*2);}}g.fill();
  g.beginPath();for(const i of byP[8]){const x=MAP.cx[i],y=MAP.cy[i];for(const dy of [-2.4,0,2.4]){g.moveTo(x-4,y+dy);g.lineTo(x+4,y+dy);}}g.strokeStyle=col.ink;g.globalAlpha=0.32;g.lineWidth=1.2/s;g.stroke();g.globalAlpha=1;
}

/* Land from the sea: each nation lists the shallow-sea hexes it reclaimed (n.rec), and the hexes of its artificial
   islands, shallow or deep (n.isl, with i the island's edict: "artificial islands", near the end). Replayed in time
   order, the first claim on a hex wins; the hex becomes lowland held by that nation. RECL.isl: an island's hexes. */
let RECL={sig:'',owner:new Map(),time:new Map(),isl:new Map(),isb:new Map()};
function reclaimCell(c){MAP.T[c]=2;BIOME[c]=7;CELL_RES.food[c]=3.4*FOOD_LAND;CELL_RES.timber[c]=0.6;MAP.coast[c]=0;let k=-1;for(let d=0;d<6&&k<0;d++){const j=MAP.nbr[c*6+d];if(j>=0&&MAP.comp[j]>=0)k=MAP.comp[j];}MAP.comp[c]=k;}
function unreclaimCell(c){MAP.T[c]=MAP_T0[c];BIOME[c]=0;CELL_RES.food[c]=0;CELL_RES.timber[c]=0;MAP.coast[c]=-1;MAP.comp[c]=-1;}
let reclSt=null;
function syncReclaims(){
  if(sameStamp(reclSt,recStamp(RECL)))return RECL;
  const r=readReclaims();reclSt=recStamp(r);return r;
}
function readReclaims(){
  const ev=[],add=(id,n)=>{if(!n)return;if(Array.isArray(n.rec))for(const e of n.rec)ev.push({c:e.c,t:e.t,id,i:0});
    if(Array.isArray(n.isl))for(const e of n.isl)if(e&&[1,2,3].includes(e.i))ev.push({c:e.c,t:e.t,id,i:e.i});
    if(Array.isArray(n.isx))for(const e of n.isx)if(e&&[1,2,3].includes(e.i)&&(e.k==='b'||e.k==='g'))ev.push({c:e.c,t:e.t,id,i:e.i,x:e.k});};
  if(S.nation)add(myId(),S.nation);
  if(S.mode!=='local')for(const id of Object.keys(S.world||{}))if(id!==S.uid)add(id,S.world[id]);
  ev.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:a.id>b.id?1:0)||a.c-b.c);
  const sig=ev.map(e=>e.id+':'+e.c+(e.i?'i'+e.i:'')+(e.x||'')).join(',');
  if(sig===RECL.sig)return RECL;
  const own=new Map(),tm=new Map(),isl=new Map(),isb=new Map();
  for(const e of ev){if(!(e.c>=0&&e.c<MAP.N)||(e.i?MAP_T0[e.c]>=2||(LAKE||lakeMap())[e.c]:MAP_T0[e.c]!==1)||own.has(e.c))continue;own.set(e.c,e.id);tm.set(e.c,e.t);if(e.x==='b')isb.set(e.c,e.i);else if(e.i)isl.set(e.c,e.i);}
  for(const c of RECL.owner.keys())if(!own.has(c))unreclaimCell(c);
  for(const c of own.keys())if(!RECL.owner.has(c))reclaimCell(c);
  RECL={sig,owner:own,time:tm,isl,isb};terrCache.clear();if(atlasCache)atlasCache.clear();
  return RECL;
}
/* REC_MAX: the most an edict's dykes and polders reclaim in all. RECW_MAX: what the nation's own engineers may add on
   top (growth without a ceiling, below: engineered entries carry w:1). REC_KEEP: the most the record keeps. */
const REC_MAX=24,RECW_MAX=300,REC_KEEP=REC_MAX+RECW_MAX;
function shoreName(c){for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&MAP.T[j]>=2&&MAP.comp[j]>=0)return landName(j);}return landName(c);}
function reclaimCandidates(T,i,k){
  const out=[];
  for(let c=0;c<MAP.N;c++){
    if(MAP.T[c]!==1||MAP_T0[c]!==1||RECL.owner.has(c))continue;
    let mine=0,land=0;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||MAP.T[j]<2)continue;land++;if(T.owner[j]===i)mine++;}
    if(mine&&land===mine)out.push([c,mine*10+hash('rec:'+c)%10]);
  }
  return out.sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,k).map(x=>x[0]);
}
/* Land from the sea by the nation's own engineers (growth without a ceiling, 2026-11-15): when the free land runs out,
   round the nation (fewer than RECW_NEAR free land hexes on its claim frontier) or in the region (less than RECW_FREE of
   its land left unclaimed), a coastal nation may pay to reclaim shallow sea, one hex at a time, where the water touches
   only its own land: the same reclaimed land the edicts make, the richest there is. Each hex costs RECW_COST, more
   for every hex the engineers have already won (RECW_STEP of the price each), up to RECW_MAX hexes. */
const RECW_COST={timber:30,iron:20,goods:20},RECW_STEP=0.1,RECW_NEAR=7,RECW_FREE=0.1;
let recwMemo={T:null,v:0};
function regionFreeShare(T){
  if(recwMemo.T===T)return recwMemo.v;let land=0,free=0;
  for(let c=0;c<MAP.N;c++){if(MAP.T[c]<2)continue;land++;if(T.owner[c]===-1&&!T.isCap[c])free++;}
  recwMemo={T,v:land?free/land:0};return recwMemo.v;
}
function recwCount(n){return ((n&&n.rec)||[]).filter(e=>e&&e.w===1).length;}
function recwCost(n){const k=recwCount(n),m=1+RECW_STEP*k,f=cabFx(n).cost,o={};for(const r in RECW_COST)o[r]=Math.max(1,Math.ceil(RECW_COST[r]*m*f));return o;}
/* why the engineers may not start, or null: no land yet, free land still to claim, a full allowance, the most land a
   nation may hold (HEX_MAX), no shallows */
function recwWhy(n,T){
  T=T||territory();const i=T.byId[myId()];if(i===undefined||n!==S.nation)return 'Settle on the map first.';
  if(recwCount(n)>=RECW_MAX)return `${n.name} has reclaimed all the sea its engineers will allow.`;
  if(T.count&&T.count[i]>=HEX_MAX)return `A nation may hold at most ${HEX_MAX.toLocaleString('en-US')} hexes, and ${n.name} holds ${T.count[i].toLocaleString('en-US')}: the engineers reclaim no more.`;
  const near=[...claimFrontier(T)].filter(c=>MAP.T[c]>=2).length,share=regionFreeShare(T);
  if(near>=RECW_NEAR&&share>=RECW_FREE)return `While there is free land to claim (${near} hexes on your border, ${Math.round(share*100)}% of ${REGION} unclaimed), the engineers wait. They start when fewer than ${RECW_NEAR} free hexes border your land, or less than ${Math.round(RECW_FREE*100)}% of the region is left.`;
  if(!reclaimCandidates(T,i,1).length)return 'There is no shallow sea that touches only your coast.';
  return null;
}
function recwGo(){
  const now=Date.now(),T=territory(),i=T.byId[myId()],why=recwWhy(S.nation,T);if(why){toast(why);return;}
  const cost=recwCost(S.nation),st=stockNow(S.nation,now),miss=lacking(cost,st);if(miss.length){toast('You need '+list(miss)+' more.');return;}
  const c=reclaimCandidates(T,i,1)[0];if(c==null)return;
  const n=clone(S.nation);cxPay(n,st,cost,now);n.rec=(n.rec||[]).concat({c,t:now,w:1});
  const sh=shoreName(c);n.log.unshift({t:now,k:'rec',a:'1',fx:sh});n.log=n.log.slice(0,60);
  commit(n);render();toast(`A hex of new land has been reclaimed from the sea off ${sh}.`);
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act="recw"]');if(el)recwGo();});
/* the Territory section's part: what the engineers can do, and for how much */
function recwBlock(n){
  if(n!==S.nation)return '';const T=territory(),i=T.byId[myId()];if(i===undefined)return '';
  const why=recwWhy(n,T),done=recwCount(n),all=((n.rec)||[]).length;
  if(why&&!all&&/shallow sea/.test(why))return '';
  const cost=recwCost(n),miss=why?[]:lacking(cost,stockNow(n,Date.now()));
  return `<div class="recw"><h3 class="h3">Land from the sea</h3>
    <p>${all?`${esc(n.name)} has reclaimed ${all} ${all===1?'hex':'hexes'} from the sea${done?`, ${done} of them by its own engineers`:''}. `:''}${why?esc(why):`The engineers can turn a hex of shallow sea on your coast into reclaimed land, the richest farmland there is, for ${esc(costText(cost))}. Each hex costs a little more than the last.`}</p>
    ${why?'':`<button class="btn ghost" data-act="recw"${miss.length?' disabled':''}>Reclaim a hex</button>${miss.length?` <span class="hint">You need ${esc(list(miss))} more.</span>`:''}`}
  </div>`;
}

/* the land a nation holds, by type, with its coast and neighbours. Nations sit far apart, so a
   neighbour is any of the three nearest nations within NB_RANGE hexes, over land or sea; e counts
   the edges where the two actually touch. */
const NB_RANGE=45,NB_MAX=3;
let geoMemo={T:null,m:new Map()};
function geoProfile(id){
  const T=territory(),i=T.byId[id];if(i===undefined)return null;
  if(geoMemo.T!==T)geoMemo={T,m:new Map()};
  const hit=geoMemo.m.get(id);if(hit)return hit;
  const N=MAP.N,cnt=new Array(BIOME_KEY.length).fill(0),edge=new Map(),dist=new Int16Array(N).fill(-1),q=[];let tot=0,coast=0;
  for(let c=0;c<N;c++){
    if(T.owner[c]!==i)continue;tot++;cnt[BIOME[c]]++;dist[c]=0;q.push(c);let co=false;
    for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||MAP.T[j]<2){co=true;continue;}const o=T.owner[j];if(o>=0&&o!==i)edge.set(o,(edge.get(o)||0)+1);}
    if(co)coast++;
  }
  const near=new Map();
  for(let h=0;h<q.length;h++){
    const a=q[h],da=dist[a],o=T.owner[a];if(o>=0&&o!==i&&!near.has(o))near.set(o,da);
    if(da>=NB_RANGE)continue;
    for(let d=0;d<6;d++){const j=MAP.nbr[a*6+d];if(j>=0&&dist[j]<0){dist[j]=da+1;q.push(j);}}
  }
  const cap=T.list[i].cap,k=MAP.comp[cap];
  for(const o of [...near.keys()])if(T.list[o].hid)near.delete(o);/* a hidden nation is nobody's neighbour in an edict */
  const nb=[...near].sort((a,b)=>a[1]-b[1]||(edge.get(b[0])||0)-(edge.get(a[0])||0)||(T.list[a[0]].id<T.list[b[0]].id?-1:1)).slice(0,NB_MAX).map(([o,dd])=>({id:T.list[o].id,d:dd,e:edge.get(o)||0}));
  const P={tot,cnt,coast,isl:k>=0&&MAP.comps[k].size<=150,nb};
  geoMemo.m.set(id,P);return P;
}
function geoSnap(n){
  const P=n&&cellOf(n.loc)>=0?geoProfile(myId()):null;
  if(!P){delete n.geo;return;}
  n.geo={h:P.tot,b:P.cnt.slice(1),co:P.coast,is:P.isl?1:0,nb:P.nb.slice(0,6).map(x=>x.id)};
}
/* used by issue req functions */
function geo(n,tag){
  const g=n&&n.geo;if(!g||!g.h)return false;
  const v=k=>g.b[BIOME_KEY.indexOf(k)-1]||0;
  switch(tag){
    case 'coast':return g.co>=2;case 'island':return !!g.is;case 'landlocked':return g.co===0;case 'large':return g.h>=40;case 'polder':return v('polder')>=1;
    default:{const x=v(tag);return BIOME_KEY.includes(tag)&&x>=2&&x/g.h>=0.1;}
  }
}
function hasNb(n){return !!(n&&n.geo&&Array.isArray(n.geo.nb)&&n.geo.nb.length);}
/* an edict's condition as written, for the checks below that read which helpers it calls: the build keeps this text
   (reqSrc, see scripts/split-content.mjs), since minifying renames geo, hasNb and the rest inside the function itself */
function reqText(is){return is.reqSrc||(is.req?String(is.req):'');}

/* issues that need a neighbour, and the follow-ups that only arrive through a chain */
const NB_RE=/\{NB(D|L|CAP)?\}/;
/* read from the text, so again once the edicts' text is in (0005-late-texts.js): on a placeholder NB_RE finds nothing */
{const nbx=is=>!is.mx&&!!(is.req&&/hasNb\(/.test(reqText(is)))||NB_RE.test(is.q+is.t)||is.o.some(o=>NB_RE.test(o.t+o.fx)||o.nr||(o.e&&('nb' in o.e||'cede' in o.e||'take' in o.e)));
  const all=ISSUES.slice(),set=()=>all.forEach(is=>{is.nbx=nbx(is);});set();if(typeof lteAfter==='function')lteAfter('main',set);}
/* issues about the nation's own land or neighbours, and the openers of chains, come up more often
   than the general pool so that a nation's geography is felt */
ISSUES.forEach(is=>{if(is.w!=null||is.fo)return;if(is.req&&/geo\(|hasNb\(/.test(reqText(is)))is.w=3;else if(is.o.some(o=>o.nx))is.w=2.5;});
const ISSUES_RANDOM=ISSUES.filter(i=>!i.fo);
function pickNb(m){
  const ids=((m.geo&&m.geo.nb)||[]).filter(id=>findNation(id));
  if(!ids.length)return null;
  const id=ids[hash(m.seed+':nb:'+m.issueSeq)%ids.length],x=findNation(id);
  return {id,name:x.n.name};
}
function safeReq(is,n){try{return !is.req||!!is.req(n);}catch(e){return false;}}
function nextEntry(m){
  const at=m.issueClock,due=(m.chain||[]).filter(c=>c.at<=at).sort((a,b)=>a.at-b.at);
  for(const c of due){
    m.chain=m.chain.filter(x=>x!==c);
    /* a follow-up comes up only where its edict may (regionIssueOk: an edict of the update only where its part and lever are on) */
    const is=ISSUE_BY_ID[c.id];if(!is||m.inbox.some(x=>x.id===c.id)||!regionIssueOk(is)||!safeReq(is,m))continue;
    const e={id:c.id,at,ch:1};if(c.nb){e.nb=c.nb;e.nbn=c.nbn||'';}if(c.si!=null)e.si=c.si;if(c.pv!=null)e.pv=c.pv;const prior=edictPriorNorm(c.prior);if(prior)e.prior=prior;return e;
  }
  const id=pickIssue(m),e={id,at},is=ISSUE_BY_ID[id];
  if(is&&is.mx){const id=m.mig&&(is.mx==='in'?m.mig.src:m.mig.dst),x=id&&findNation(id);if(x){e.nb=id;e.nbn=x.n.name;}}
  else if(is&&is.nbx){const nb=pickNb(m);if(nb){e.nb=nb.id;e.nbn=nb.name;}}
  return e;
}
/* issues other players sent to this nation through a shared neighbour story */
function incomingShared(n){
  if(!n||S.mode==='local'||!S.world)return [];
  const me=myId(),done=new Set(n.shDone||[]),out=[];
  for(const id of Object.keys(S.world)){
    if(id===S.uid)continue;const d=S.world[id];if(!d||!Array.isArray(d.sent))continue;
    for(const e of d.sent){
      /* the sender's list is their page's to write: an edict that may not come up here is not taken from it */
      if(e.to!==me||!(e.t>(n.founded||0))||!ISSUE_BY_ID[e.id]||!regionIssueOk(ISSUE_BY_ID[e.id]))continue;
      const k=id+':'+e.t;if(done.has(k)||n.inbox.some(x=>x.sh===k))continue;
      out.push({id:e.id,at:e.t,nb:id,nbn:d.name,sh:k});
    }
  }
  return out.sort((a,b)=>a.at-b.at);
}
function sharedInto(m,now){for(const x of incomingShared(m)){if(deskN(m.inbox)>=edictCapAt(now))break;if(m.inbox.some(y=>y.id===x.id))continue;m.inbox.push(x);}}

/* neighbour placeholders, resolved from the issue's own context */
function nbFill(k,x){
  const f=x&&x.nb?findNation(x.nb):null,o=f&&f.n;
  if(k==='NB')return o?o.name:(x&&x.nbn)||'the neighbours';
  if(k==='NBD')return o?o.demonym:'neighbouring';
  if(k==='NBL')return o?o.leader:'leader';
  return o?o.capital:'their capital';
}
function landOf(n){const c=cellOf(n&&n.loc);return c>=0?landName(c):'the mainland';}

/* goodwill between neighbours: what this nation's choices have done to the relationship */
const GW_MAX=40;
/* how many nations' goodwill a record keeps. Forty until 28 December 2026: a region has more nations than that, and every
   page load threw away what came after the fortieth, the newest ties of the players who know the most nations */
const GW_KEEP=1000;
/* land handed over (n.bx), as a record keeps it. Each entry decides who holds a hex and says how many people went with it
   (pp): until 28 December 2026 every page dropped pp as it read a record, so the giver lost the people and nobody
   received them; and only the last 400 entries were kept, so a nation's 401st would have undone its first. Over BX_KEEP,
   what a later hand-over of the same hex replaced goes first */
const BX_KEEP=2500;
function bxKept(L){
  if(L.length>BX_KEEP){const last=new Map();for(const e of L){const p=last.get(e.c);if(!p||e.t>=p.t)last.set(e.c,e);}L=L.filter(e=>last.get(e.c)===e).slice(-BX_KEEP);}
  return L.map(e=>({c:e.c,t:e.t,to:e.to,fr:e.fr,...(e.wr===1?{wr:1}:e.ci===1?{ci:1}:{}),...(e.pp>0&&e.pp<=1e9?{pp:Math.round(e.pp*1e4)/1e4}:{})}));
}
function gwWord(v){return v>=25?'Firm friends':v>=10?'Warm':v>=3?'Cordial':v>-3?'Neutral':v>-10?'Cool':v>-25?'Frosty':'Hostile';}
function gwOf(n,id){return Math.round(clamp(((n&&n.gw)||{})[id]||0,-GW_MAX,GW_MAX));}

/* border hexes for cessions and annexations: never a capital or a city */
function borderHex(T,from,to,salt){
  const cs=cityState(T),city=new Set();for(const c of cs.all||[])city.add(c.c);
  let best=-1,bs=-1;
  for(let c=0;c<MAP.N;c++){
    if(T.owner[c]!==from||T.isCap[c]||city.has(c))continue;
    let touch=0;for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&T.owner[j]===to)touch++;}
    if(!touch)continue;const sc=touch*1000+hash(salt+':'+c)%1000;if(sc>bs){bs=sc;best=c;}
  }
  return best;
}

/* the parts of an answer that reach beyond the nation's own stats */
function geoAfter(n,opt,ent,now,prior){
  const e=opt.e||{},notes=[],nb=ent&&ent.nb,nx=nb?findNation(nb):null,nbName=nx?nx.n.name:(ent&&ent.nbn)||'the neighbours',npc=!!(nx&&nx.npc);
  const T=territory(),i=T.byId[myId()];
  if(e.rec&&i!==undefined){
    n.rec=(n.rec||[]).slice();const room=Math.max(0,REC_MAX-n.rec.filter(x=>!x.w).length),cells=reclaimCandidates(T,i,Math.min(e.rec,room));
    cells.forEach((c,j)=>n.rec.push({c,t:now+j}));
    if(cells.length){const sh=shoreName(cells[0]);n.log.unshift({t:now,k:'rec',a:String(cells.length),fx:sh});notes.push(['Land',`${cells.length===1?'A hex':cells.length+' hexes'} of new land reclaimed from the sea off ${sh}.`]);}
    else notes.push(['Land',room?'The engineers found no shallow water left to reclaim along your coast.':`${n.name} has reclaimed all the sea its engineers will allow.`]);
  }
  if(e.blk)notes.push(...blkNotes(n,e.blk,ent,now));if(e.land){const add=addBonusCredits(n,e.land);notes.push(['Land office',add?`${add===1?'A bonus land credit':add+' bonus land credits'} to spend on the map.`:'No bonus land credit: you already hold the most bonus credits allowed.']);}
  if(nb&&e.nb){n.gw={...(n.gw||{})};n.gw[nb]=clamp((n.gw[nb]||0)+e.nb,-GW_MAX,GW_MAX);notes.push(['Relations',`${nbName}: ${gwWord(n.gw[nb]).toLowerCase()} (${e.nb>0?'+':'−'}${Math.abs(e.nb)} goodwill)`]);}
  if(nb&&e.cede&&i!==undefined){
    const j=T.byId[nb],c=j===undefined?-1:borderHex(T,i,j,n.seed+':cede:'+now);
    if(c>=0){n.bx=(n.bx||[]).concat({c,t:now,to:nb,fr:myId()});n.log.unshift({t:now,k:'cede',a:nb,b:nbName,fx:landName(c),c});notes.push(['Border',`A border hex on ${landName(c)} now belongs to ${nbName}.`]);}
    else{addBonusCredits(n,-1);notes.push(['Land office',`With no shared border to redraw, ${n.name} renounced a land claim in ${nbName}’s favour (one land credit fewer).`]);}
  }
  if(nb&&e.take&&i!==undefined){
    const j=T.byId[nb],c=npc&&j!==undefined?borderHex(T,j,i,n.seed+':take:'+now):-1;
    if(c>=0){n.bx=(n.bx||[]).concat({c,t:now,to:myId(),fr:nb});n.log.unshift({t:now,k:'take',a:nb,b:nbName,fx:landName(c),c});notes.push(['Border',`${n.name} annexed a border hex on ${landName(c)} from ${nbName}.`]);}
    else{addBonusCredits(n,1);notes.push(['Arbitration',`The Meridian Court of Arbitration left ${nbName}’s land alone and awarded ${n.name} a land credit instead.`]);}
  }
  if(opt.nx&&ISSUE_BY_ID[opt.nx]){
    n.chain=(n.chain||[]).filter(c=>c.id!==opt.nx);const h=opt.nxh||4,c={id:opt.nx,at:now+h*3600e3};if(nb){c.nb=nb;c.nbn=nbName;}if(ent&&ent.si!=null)c.si=ent.si;const prev=edictPriorNorm(prior);if(prev)c.prior=prev;n.chain.push(c);
    notes.push(['To be continued','This story is not over. Expect developments in '+(h<=1?'about an hour':'about '+h+' hours')+'.']);
  }
  if(opt.nr&&nb&&nx&&!npc&&ISSUE_BY_ID[opt.nr]){
    n.sent=(n.sent||[]).concat({to:nb,id:opt.nr,t:now}).slice(-30);n.log.unshift({t:now,k:'shared',a:nb,b:nbName});
    notes.push(['Shared',`${nbName} will find this matter on its own desk.`]);
  }
  if(ent&&ent.sh)n.shDone=(n.shDone||[]).concat(ent.sh).slice(-60);
  if(ent&&ent.sh&&nb){let fx='';try{fx=fill(opt.fx,n,ent);}catch(err){}n.log.unshift({t:now,k:'reply',a:nb,b:nbName,fx});}
  n.log=n.log.slice(0,60);
  return notes;
}

function normalizeGeo(d){
  const n=normalizeBase(d);if(!n)return n;
  const now=Date.now(),num=(v,f)=>typeof v==='number'&&isFinite(v)?v:f,str=(v,m)=>typeof v==='string'?v.slice(0,m):'',idOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
  const sameMap=d.cv===undefined||d.cv===MAP_VER,cellOk=c=>Number.isInteger(c)&&c>=0&&c<MAP.N;
  n.inbox=Array.isArray(d.inbox)?d.inbox.filter(x=>x&&ISSUE_BY_ID[x.id]&&x.cr!==1).slice(0,DESK_KEEP).concat(d.inbox.filter(x=>x&&x.cr===1&&ISSUE_BY_ID[x.id]&&ISSUE_BY_ID[x.id].crs).slice(0,CRS_KEEP)).map(x=>{const o={id:x.id,at:num(x.at,now)};if(x.cr===1)o.cr=1;if(idOk(x.nb)){o.nb=x.nb;o.nbn=str(x.nbn,40);}if(x.read===1)o.read=1;if(x.pin===1)o.pin=1;if(Number.isInteger(x.no)&&x.no>=-1&&x.no<12)o.no=x.no;if(x.ch){o.ch=1;const prior=edictPriorNorm(x.prior);if(prior)o.prior=prior;}if(typeof x.sh==='string'&&x.sh.length<=80)o.sh=x.sh;if(typeof x.pk==='string'&&/^[a-z]{2,4}$/.test(x.pk))o.pk=x.pk;if(typeof x.pn==='string'&&x.pn.length<=40)o.pn=x.pn;if(typeof x.jv==='string'&&x.jv.length>0&&x.jv.length<=160)o.jv=x.jv;if(Number.isInteger(x.pv)&&x.pv>0&&x.pv<1e6)o.pv=x.pv;return o;}):[];
  n.chain=Array.isArray(d.chain)?d.chain.filter(c=>c&&ISSUE_BY_ID[c.id]).slice(-12).map(c=>{const o={id:c.id,at:num(c.at,now)};if(idOk(c.nb)){o.nb=c.nb;o.nbn=str(c.nbn,40);}if(Number.isInteger(c.pv)&&c.pv>0&&c.pv<1e6)o.pv=c.pv;const prior=edictPriorNorm(c.prior);if(prior)o.prior=prior;return o;}):[];
  const g=d.geo;
  if(g&&typeof g==='object'&&Array.isArray(g.b)&&Array.isArray(g.nb))n.geo={h:clamp(Math.round(num(g.h,0)),0,MAP.N),b:BIOME_KEY.slice(1).map((k,j)=>clamp(Math.round(num(g.b[j],0)),0,MAP.N)),co:clamp(Math.round(num(g.co,0)),0,MAP.N),is:g.is?1:0,nb:g.nb.filter(idOk).slice(0,6)};
  n.gw={};if(d.gw&&typeof d.gw==='object')for(const k of Object.keys(d.gw).slice(0,GW_KEEP))if(idOk(k))n.gw[k]=clamp(Math.round(num(d.gw[k],0)),-GW_MAX,GW_MAX);
  n.rec=sameMap&&Array.isArray(d.rec)?d.rec.filter(e=>e&&cellOk(e.c)&&MAP_T0[e.c]===1&&typeof e.t==='number'&&isFinite(e.t)).slice(0,REC_KEEP).map(e=>e.w===1?{c:e.c,t:e.t,w:1}:{c:e.c,t:e.t}):[];
  n.bx=sameMap&&Array.isArray(d.bx)?bxKept(d.bx.filter(e=>e&&cellOk(e.c)&&typeof e.t==='number'&&isFinite(e.t)&&idOk(e.to)&&idOk(e.fr))):[];
  n.lcb=clamp(Math.round(num(d.lcb,0)),-6,whCreditCap(d));
  n.sent=Array.isArray(d.sent)?d.sent.filter(e=>e&&idOk(e.to)&&ISSUE_BY_ID[e.id]&&typeof e.t==='number'&&isFinite(e.t)).slice(-30).map(e=>({to:e.to,id:e.id,t:e.t})):[];
  n.shDone=Array.isArray(d.shDone)?d.shDone.filter(k=>typeof k==='string'&&k.length<=80).slice(-60):[];
  return n;
}

/* Diplomacy: the nations next door */
function neighboursSection(){
  const n=S.nation;if(!n)return '';
  const P=cellOf(n.loc)>=0?geoProfile(myId()):null;
  const head=`<section class="section"><h2 class="h2">Neighbours</h2>`;
  if(!P)return head+`<p class="muted">Settle on the map to meet your neighbours.</p></section>`;
  if(!P.nb.length)return head+`<p class="muted">No other nation lies within ${NB_RANGE} hexes of ${esc(n.name)}. Once one does, border disputes, trade quarrels and shared edicts with the nation next door start to arrive.</p></section>`;
  const rows=P.nb.map(({id,e,d})=>{
    const x=findNation(id);if(!x)return '';const mine=gwOf(n,id),theirs=x.npc?null:gwOf(x.n,myId());
    const rel=x.npc?`${esc(x.n.name)} regards you: <b>${gwWord(mine)}</b> (${mine>0?'+':''}${mine})`:`Your record: <b>${gwWord(mine)}</b> (${mine>0?'+':''}${mine}) · Theirs: <b>${gwWord(theirs)}</b> (${theirs>0?'+':''}${theirs})`;
    return `<li class="mem"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><span class="mem-n">${nationLink(x.id,x.n.name,x.me)}${x.npc?'<span class="chip">Computer</span>':''}</span><span class="mem-v">${e?'Shares a border':d+(d===1?' hex away':' hexes away')}</span><span class="nb-rel">${rel}</span></li>`;
  }).join('');
  return head+`<p class="muted">The nearest nations to ${esc(n.name)}. Goodwill rises and falls with the edicts you decide, and computer nations weigh it when you ask them to join an alliance.</p><ul class="mems">${rows}</ul></section>`;
}

/* Statistics: the land itself */
function geoRows(A){
  const P=geoProfile(A.x.id);if(!P||!P.tot)return [];
  const main=P.cnt.slice(1).reduce((b,v,j,a)=>v>a[b]?j:b,0)+1,rec=P.cnt[7]||0;
  const nbs=P.nb.map(x=>{const f=findNation(x.id);return f?esc(f.n.name):'';}).filter(Boolean);
  return [['Main land type',BIOME_NAME[main]],['Coastline',P.coast?fmt0(P.coast)+(P.coast===1?' coastal hex':' coastal hexes'):'None, the nation is landlocked','coast'],...(rec?[['Reclaimed from the sea',fmt0(rec)+(rec===1?' hex':' hexes')]]:[]),['Neighbours',nbs.length?list(nbs):'None yet']];
}
function landCard(A){
  const P=geoProfile(A.x.id);if(!P||!P.tot)return '';
  const rows=P.cnt.map((v,j)=>[BIOME_NAME[j],v/P.tot*100]).filter((r,j)=>j>0&&r[1]>0).sort((a,b)=>b[1]-a[1]);
  return stCard('Land by type',hbars(rows.map(([l,v])=>[l,v,pctS(v)])));
}
RANKED.coast=A=>{const P=geoProfile(A.x.id);return P?P.coast:0;};
function forestCover(A){
  const s=A.s,p=A.p,P=geoProfile(A.x.id),base=P&&P.tot?P.cnt[2]/P.tot*80+6:10+s.env*0.45;
  return clamp(base+(s.env-50)*0.15-(p.clearFelling?8:0)+(p.forestProtection?6:0)+(p.rewilding?4:0),1,90);
}
RANKED.forest=forestCover;


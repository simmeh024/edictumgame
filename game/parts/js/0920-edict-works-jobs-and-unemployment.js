/* ───────── edict works, jobs and unemployment (14 November 2026) ─────────
   Edicts whose outcome builds something (a shipyard, a factory, a port, a mine, a resort) put it in one of the nation's
   cities. It opens a week after the edict; the Ministry of Public Works writes when it does and sends a first delivery,
   and from then on it adds to that city's output and gives people work. Unemployment is a real figure: the census
   estimate (unempOf, which the daily currency job shares, so it stays as it is), the laws that put people to work, the
   works that employ them and the edicts that hire or lay off (a nudge that fades over about two months). It moves
   Happiness a little each day and makes a nation more or less attractive to migrants. After an edict, the adviser who
   proposed the answer says what to expect, in numbers.
   Shared record (every player's economy counts the works):
     ew [{k,nm,c,t,d,p}]  k 'issue:option' (EDW_OPTS), nm its name, c the city's cell (one no longer held means the
                          capital), t when decided, d when it opens, p 1 once the opening's delivery is paid
     jb {v,t}            the edicts' hiring nudge in points of unemployment (minus: fewer out of work), as it stood at t
     unh                 when Happiness last felt unemployment */
const EDW_OPEN=7*DAY,EDW_MAX=30,EDW_FADE=0.98,UN_REF=6,EDW_LABOUR=0.5;
/* what each kind of works makes once open, the people it employs (points of unemployment), its first delivery, and the
   Ministry's words for the opening */
const EDW_KINDS={
  yard:{n:'Shipyard',res:{goods:3},jobs:0.5,gift:{goods:15},open:'The first hull slid down the slipway this morning',at:'the yard'},
  plant:{n:'Factory',res:{goods:3},jobs:0.5,gift:{goods:15},open:'The first crates left the loading bay this morning',at:'the works'},
  port:{n:'Port',res:{goods:2},prosper:0.01,jobs:0.4,gift:{goods:10},open:'The first cargo came ashore this morning',at:'the quays'},
  mine:{n:'Mine',res:{iron:2},jobs:0.4,gift:{iron:12},open:'The first ore train left the pithead this morning',at:'the pits'},
  rig:{n:'Oil field',res:{oil:1.5},jobs:0.3,gift:{oil:8},open:'The first barrels came up this morning',at:'the rigs'},
  power:{n:'Power works',res:{goods:1,oil:1},jobs:0.3,gift:{oil:8},open:'The switch was thrown this morning, and the lights stayed on',at:'the plant'},
  farm:{n:'Farm works',res:{food:3},jobs:0.3,gift:{food:15},open:'The first harvest went to market this morning',at:'the farm'},
  leisure:{n:'Resort',prosper:0.015,jobs:0.4,gift:{goods:10},open:'The gates opened to the public this morning',at:'the resort'},
  lab:{n:'Research works',res:{goods:1},prosper:0.01,jobs:0.2,gift:{goods:10},open:'The first team moved in this morning',at:'the labs'}
};
/* the answers that build one: [kind, name ({A} {DISH} {CAP} {D} filled when decided), 'coast' for a coastal city, people
   employed if not the kind's] */
const EDW_OPTS={
  'n03-free-port:2':['yard','Puddingstone Shipyard','coast'],'w2-navy:0':['yard','Naval Dockyard','coast'],
  'g1-naval-isle:0':['yard','Island Naval Base','coast'],'w2-second-carrier:0':['yard','Carrier Yard','coast'],
  'ch-ferry-2:0':['yard','Skerrimore Ferry Yard','coast'],
  'n03-buy-local:1':['plant','{A} Toy Factory'],'n03-last-factory:0':['plant','Brackenford Bell Works'],
  'n03-pot-guild:1':['plant','National Pottery Works'],'dish-name:2':['plant','{DISH} Cannery'],
  'fertiliser-cutoff:1':['plant','State Fertiliser Plant'],'fake-souvenirs:2':['plant','Souvenir Factory'],
  'demob-jobs:2':['plant','Old Munitions Tractor Works'],'f2-games-mascot:0':['plant','Champ Toy Factory'],
  'g5-sock-tariff:3':['plant','National Sock Works'],'g5-commute-r:2':['plant','New Brackenford Factory'],
  'x1-meteor-2:2':['plant','Element Works'],'rob-dark-factory:0':['plant','Wexmoor Dark Factory','',0.1],
  'rob-dark-factory:1':['plant','Wexmoor Factory','',0.2],'soc-viral-animal:2':['plant','Plush {A} Factory'],
  'trd-final-screw:0':['plant','Bicycle Factories'],'tbx-spec-zone:0':['plant','Grindwell Factories'],
  'tbx-spec-zone:1':['plant','Grindwell Factories'],'tbx-spec-zone:2':['plant','Grindwell Bicycle Works'],
  'net-chip-fab:0':['plant','Microchip Fab'],'ch-typer-2:0':['plant','State Typewriter Factory'],
  'ch-bread-1:2':['plant','National Bread Factory'],'ch-fog-5:1':['plant','Brinewick Fog Net Factory'],
  'nrg-leakage:1':['plant','Dunmore Steelworks'],'nrg-leakage:3':['plant','Dunmore Steelworks'],
  'n03-free-port:0':['port','Puddingstone Free Port','coast'],'cruise:1':['port','{CAP} Cruise Port','coast'],
  'g1-pilot-guild:2':['port','Port Ardley Quay','coast'],'g4-canal-1:0':['port','Grand Canal'],
  'g4-canal-1:1':['port','Canal Zone'],'g4-canal-2:0':['port','Widened Grand Canal'],
  'trd-megaport:0':['port','Megaport','coast'],'tbx-port-1:2':['port','Gullhaven Deep Harbour','coast'],
  'trd-duty-free:1':['port','{CAP} Airport Free Zone'],'dem-shrinking-city:2':['port','Graybridge Free Zone'],
  'w2-carrier-port:0':['port','{CAP} Deep-Water Harbour','coast'],
  'n03-iron-hills:2':['mine','Sallow Hills Deep Mine'],'g2-quarry-lake:2':['mine','Carrow Hill Quarry'],
  'g7-slide-3:0':['mine','Wending Hill Iron Mine'],'trd-fund-1:1':['mine','Open-Cast Mines'],
  'n16-sanctions:3':['mine','Open-Cast Iron Mines'],'net-lithium:0':['mine','Saltmere Lithium Mine'],
  'net-lithium:1':['mine','Saltmere Lithium Workings'],
  'g1-energy-isle:2':['rig','Offshore Drilling Rigs','coast'],
  'nuke:0':['power','Nuclear Power Stations'],'nrg-smr:0':['power','Small Reactor Works'],'eco-solar-sheep:2':['power','Solar Farm'],
  'vertical-farm:3':['farm','Vertical Farm'],'pirate-village:2':['farm','Port Skerrow Fish Market','coast'],
  'mammoth:2':['leisure','Prehistoric Theme Park'],'old-airport:3':['leisure','Airport World'],
  'mountain-cheese:2':['leisure','Summit Barracks Resort'],'g6-isle-1:2':['leisure','Pike Holm Resort','coast'],
  'rx-sun-sutures:0':['leisure','Azure Mend Resort','coast'],'vice-casino-ship:0':['leisure','Lady Luck Casino Ship','coast'],
  'ski-resort:2':['leisure','Indoor Ski Slope'],'theme-park:0':['leisure','{D}land'],
  'park-boundary:2':['leisure','Varrow Hills Golf Course'],'g3-fairytale:0':['leisure','Enchanted Forest of Gretchenwald'],
  'rx-sanatorium:1':['leisure','Highrest Ski Hotel'],'mnr-sacred-peak:2':['leisure','Mount Tarrow Chairlifts'],
  'casino:0':['leisure','{CAP} Casinos'],
  'ai-data-centre:0':['lab','National Data Centre'],'spc-launch-site:0':['lab','Gullhaven Launch Pad','coast']
};
/* answers that hire (minus) or lay off (plus) at once, in points of unemployment; the nudge fades by 2% a day */
const EDW_JOBS={
  'job-guarantee:0':-1.2,'job-guarantee:1':-0.4,'job-guarantee:2':-0.5,'yth-experience:0':-0.8,'yth-experience:1':-0.5,
  'yth-experience:3':-0.5,'n03-free-port:0':-0.3,'n03-free-port:2':-0.4,'n03-iron-hills:2':-0.3,'n03-dock-strike:0':-0.2,
  'tbx-spec-zone:0':-0.4,'tbx-spec-zone:1':-0.3,'tbx-spec-zone:2':-0.4,'theme-park:0':-0.4,'casino:0':-0.3,
  'street-food:0':-0.3,'g3-charcoal:0':-0.2,'g3-fairytale:0':-0.2,'rx-sanatorium:1':-0.2,'park-boundary:2':-0.2,
  'ghost-battalion:2':-0.2,'eternal-intern:2':-0.2,'txa-hiring-freeze:2':-0.2,'epi-cough-1:1':-0.2,
  'ter-security-lobby:1':-0.2,'net-lithium:0':-0.2,'net-lithium:1':-0.3,'her-carpark:1':-0.2,'mnr-sacred-peak:2':-0.2,
  'blk-mall:0':-0.3,'nrg-leakage:1':-0.3,'nrg-leakage:3':-0.3,'g5-commute-r:2':-0.3,
  'n03-dock-strike:1':0.4,'call-centre-ai:1':0.5,'robots:1':0.5,'rob-tax:1':0.2,'wrk-mill-buyout:1':0.3,
  'net-chip-fab:1':0.2,'soc-moderators:2':0.2,'txa-hiring-freeze:0':0.2
};
/* laws that put people to work, for as long as they stand (points of unemployment). The People’s Bank (13 Dec 2026, a
   player's question as an economist): people with an account can be paid, hired and set up on their own, so it helps a little */
const EDW_LAW_JOBS={industrialStrategy:-0.4,youthGuarantee:-0.6,conscription:-0.3,peoplesBank:-0.2};

function edwKind(w){const o=w&&EDW_OPTS[w.k];return o?EDW_KINDS[o[0]]:null;}
function edwJobs(w){const o=w&&EDW_OPTS[w.k];return o?(o[3]!=null?o[3]:EDW_KINDS[o[0]].jobs):0;}
function edwList(n){return n&&!n.npc&&Array.isArray(n.ew)?n.ew.filter(w=>w&&EDW_OPTS[w.k]&&Number.isFinite(w.d)):[];}
function edwOpenList(n,now){return edwList(n).filter(w=>w.d<=now);}
function jbNow(n,now){const j=n&&!n.npc&&n.jb;if(!j||!Number.isFinite(j.v)||!Number.isFinite(j.t))return 0;return j.v*Math.pow(EDW_FADE,Math.max(0,now-j.t)/DAY);}
/* unemployment in percent: the census estimate, laws, open works and the edicts' fading nudge (s: the stats to read,
   so the Statistics page can pass the faded ones it shows) */
function unempNow(n,now,s){
  if(!n||!n.s)return 0;now=now||Date.now();const p=pol(n);let u=unempOf(s||n.s,p);
  for(const k in EDW_LAW_JOBS)if(p[k])u+=EDW_LAW_JOBS[k];
  u+=jbNow(n,now);for(const w of edwOpenList(n,now))u-=edwJobs(w);
  return clamp(u,0.8,30);
}
/* Happiness a day from unemployment: up below 6%, down above it; a larger welfare budget softens the fall */
function unHappyRate(n,u){const d=(UN_REF-u)*0.012,c=d<0?1-clamp((bpOf(n,'welfare')-5)/30,0,0.5):1;return clamp(d*c,-0.06,0.06);}
const edwPct=v=>+(v*100).toFixed(1)+'%';
function edwOutText(K){
  const a=Object.entries(K.res||{}).map(([r,v])=>`${RES_INFO[r][0].toLowerCase()} +${v}`),parts=[];
  if(a.length)parts.push(list(a)+' a day');if(K.prosper)parts.push(`your economy +${edwPct(K.prosper)}`);return list(parts);
}
/* the same in a sentence: "3 goods a day and 1.5% to your economy" */
function edwAddText(K){
  const a=Object.entries(K.res||{}).map(([r,v])=>`${v} ${RES_INFO[r][0].toLowerCase()}`),parts=[];
  if(a.length)parts.push(list(a)+' a day');if(K.prosper)parts.push(`${edwPct(K.prosper)} to your economy`);return list(parts);
}
function edwGiftText(K){return list(Object.entries(K.gift||{}).map(([r,v])=>`${v} ${RES_INFO[r][0].toLowerCase()}`));}
/* the people a works employs: its points of the labour force (about half the population) */
function edwPeople(n,pts){
  const v=Math.max(0,popNow(n)*1e6*EDW_LABOUR*pts/100);if(v<50)return 'a few dozen people';
  const m=Math.pow(10,Math.max(0,Math.floor(Math.log10(v))-1));return 'about '+fmt0(Math.round(v/m)*m)+' people';
}
/* where a new works goes: the capital if it suits (a coastal one for a yard or a port), else the first city that does */
function edwCity(n,need){
  const cs=cityList(n);if(!cs.length)return -1;const cap=cellOf(n.loc),ok=c=>need!=='coast'||isCoastal(c.c);
  const capC=cs.find(c=>c.c===cap);if(capC&&ok(capC))return capC.c;
  const alt=cs.find(ok);return alt?alt.c:(capC?capC.c:cs[0].c);
}
function edwCityName(n,c){const ct=cityList(n).find(x=>x.c===c);return ct?cityLabel(n,ct):(n.capital||'the capital');}
/* the works of one city: those placed there, and at the capital those whose city the nation no longer has */
function edwOfCity(ct,L){
  if(!ct||ct.npc||!ct.fn||!L.length)return [];const cells=new Set(cityList(ct.fn).map(c=>c.c));
  return L.filter(w=>w.c===ct.c||(ct.cap&&!cells.has(w.c)));
}
cxCityAgg=(f=>function(a,ct){
  f.apply(this,arguments);
  try{const L=edwOfCity(ct,edwOpenList(ct&&ct.fn,Date.now()));if(!L.length)return;const out={};
    for(const w of L){const K=edwKind(w);for(const r in K.res||{}){a.add[r]+=K.res[r];out[r]=(out[r]||0)+K.res[r];}if(K.prosper)a.prosper+=K.prosper;}
    ct.edw=out;}catch(e){}
})(cxCityAgg);
/* the stockpile's breakdown names each works on a line of its own, out of its city's buildings */
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{if(!P)return P;const E=economy(),i=E.byDoc.get(n);if(i===undefined)return P;const now=Date.now();
    for(const ct of cityState(E.T).all){if(!ct.active||ct.hi!==i||!ct.edw||!ct.edw[r])continue;
      const row=P.made.find(m=>m[0]===`${ct.nm}${ct.cap?' (capital)':''}: buildings`);
      if(row){row[1]-=ct.edw[r];if(Math.abs(row[1])<0.05)P.made.splice(P.made.indexOf(row),1);}
      for(const w of edwOfCity(ct,edwOpenList(ct.fn,now))){const K=edwKind(w);if(K.res&&K.res[r])P.made.push([`${w.nm}, ${ct.nm} (from an edict)`,K.res[r],1]);}}
  }catch(e){}
  return P;
})(rbdParts);
/* the edict decided: an answer that builds puts its works on the list; one that hires or lays off moves the nudge */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[];
  try{const is=prior&&ISSUE_BY_ID[prior.id],o=is?is.o.indexOf(opt):-1;if(o<0||!n||n.npc)return notes;const k=prior.id+':'+o,W=EDW_OPTS[k];
    if(W){const L=Array.isArray(n.ew)?n.ew.slice():[];if(L.length<EDW_MAX){const c=edwCity(n,W[2]),nm=String(fill(W[1],n,ent)).slice(0,60);
      L.push({k,nm,c,t:now,d:now+regMs(EDW_OPEN)});n.ew=L;notes.push(['Works',`${nm} opens near ${edwCityName(n,c)} on ${fmtDate(now+EDW_OPEN)}`]);}}
    const j=EDW_JOBS[k];if(j)n.jb={v:Math.round((jbNow(n,now)+j)*1000)/1000,t:now};
  }catch(e){}
  return notes;
})(geoAfter);
/* the result page keeps unemployment before and after, the works begun and who proposed the answer. The game draws the
   page inside answer, so these are filled in when it is first drawn (edwFinal), from what answer noted (EDW_ANS). A
   commit that also moved Happiness for unemployment (UNH_LAST) leaves that out of the edict's own change. */
let UNH_LAST=null,EDW_ANS=null;
function edwFinal(){
  const A=EDW_ANS,R=S.result,n=S.nation;if(!A||!R||R.id!==A.id||R.jobs||!n||n===A.n0)return;
  const now=R.t||Date.now();
  if(UNH_LAST&&UNH_LAST.n===n&&R.before&&Number.isFinite(R.before.happy))R.before.happy+=UNH_LAST.d;
  const w=edwList(n).find(x=>!A.had.has(x.k)&&x.t>=A.t0);
  R.jobs={a:A.u0,b:unempNow(n,now)};
  if(w){const o=EDW_OPTS[w.k];R.edw={k:w.k,nm:w.nm,city:edwCityName(n,w.c),d:w.d,kd:o[0],jobs:edwJobs(w)};R.jobs.c=unempNow(n,w.d);}
}
answer=(f=>function(id){
  const n0=S.nation,t0=Date.now();EDW_ANS=null;UNH_LAST=null;
  try{if(n0)EDW_ANS={id,n0,t0,u0:unempNow(n0,t0),had:new Set(edwList(n0).map(w=>w.k))};}catch(e){}
  try{return f.apply(this,arguments);}
  finally{try{edwFinal();}catch(e){}EDW_ANS=null;UNH_LAST=null;}
})(answer);
/* who speaks an answer: the words after its quotation (“…,” says Harbourmaster Agnes Moreau. “…”), the name when a
   comma sets it apart (the town’s oldest resident, Winifred Pask), else what comes before the comma */
const EDW_VERBS='says|asks|urges|insists|suggests|warns|argues|proposes|demands|admits|declares|growls|smiles|replies|counters|snaps|adds|explains|notes|pleads|offers|agrees|shrugs|fumes|beams|sighs|laughs|shouts|whispers|writes|recommends|cries|grumbles|muses|announces|retorts|concedes|claims|maintains|cautions|reckons|vows|boasts|protests|objects|predicts|answers|thunders|sniffs|grins|scoffs|mutters|booms|chirps|declaims|confides|begs|calls|points out|chimes in';
const EDW_WHO=new RegExp('”\\s*,?\\s*(?:'+EDW_VERBS+')\\s+([^“]+?)(?:[.!?]\\s*“|,\\s*“|\\s+“|[.!?]\\s*$)');
function optWho(t){
  const m=EDW_WHO.exec(String(t||''));if(!m)return '';let w=m[1].trim().replace(/[.,;:]+$/,'');
  if(w.includes(', ')){const parts=w.split(', '),last=parts[parts.length-1];w=/^[A-Z]/.test(last)&&!/^(?:The|A|An|In|On|At|With|From)\b/.test(last)?last:parts[0];}
  return w.length>2&&w.length<90?w:'';
}
/* what the adviser expects: output, the yield of a law, the works and when it opens, unemployment and what it does to
   Happiness, and a tax rise easing back */
function edwForecast(R,n){
  const is=ISSUE_BY_ID[R.id],opt=is&&is.o[R.o];if(!opt)return '';const L=[];
  const op=R.out?(R.out.b/R.out.a-1)*100:0;
  if(Math.abs(op)>=0.05)L.push(op>0?`Output a year rises ${op.toFixed(1)}% now, and stays up: Prosperity sets what each person earns.`:`Output a year falls ${Math.abs(op).toFixed(1)}% now, and stays down until Prosperity recovers.`);
  const yieldOf=p=>list(Object.entries(RES_POL[p]).map(([r,m])=>`${RES_INFO[r][0].toLowerCase()} ${m>1?'+':'−'}${Math.round(Math.abs(m-1)*100)}%`));
  for(const p of R.enacted||[])if(RES_POL[p]&&POLICIES[p])L.push(`${POLICIES[p][0]}: ${yieldOf(p)} from today.`);
  for(const p of R.repealed||[])if(RES_POL[p]&&POLICIES[p])L.push(`${POLICIES[p][0]} ends: its ${yieldOf(p)} goes with it.`);
  for(const p of R.repealed||[]){const by=lawEndedBy(p,R.enacted);if(by&&POLICIES[p])L.push(`${POLICIES[p][0]} ends, because it cannot stand beside ${POLICIES[by][0]}.`);}
  const W=R.edw,K=W&&EDW_KINDS[W.kd];
  if(K)L.push(`${W.nm} opens near ${W.city} on ${fmtDate(W.d)}: ${edwOutText(K)}, and work for ${edwPeople(n,W.jobs)}. The Ministry of Public Works will write.`);
  const J=R.jobs;
  if(J&&(Math.abs(J.b-J.a)>=0.05||K)){
    L.push(`Unemployment ${pctS(J.a)} → ${pctS(J.b)} now${K&&Number.isFinite(J.c)?`, and about ${pctS(J.c)} once ${W.nm} opens`:''}.`);
    const hr=unHappyRate(n,Number.isFinite(J.c)&&K?J.c:J.b)*30;if(Math.abs(hr)>=0.1)L.push(`At that level, unemployment ${hr>0?'lifts':'lowers'} Happiness by about ${Math.abs(hr).toFixed(1)} a month.`);
  }
  if(R.after&&R.before&&R.after.tax-R.before.tax>=0.5)L.push(`Income tax eases back toward ${DRIFT_TO.tax}% over the coming weeks.`);
  if(R.tx){const tc=R.tx;if(tc.f>=0.05)L.push(`Funded without new taxes: income tax stayed where it was instead of rising ${fmt1(tc.f)} points, and public debt rose instead.`);
    if(tc.t>=0.05)L.push(`Your Treasury kept ${fmt1(tc.t)} points of this tax rise out.`);if(tc.c>=0.05)L.push(`Your tax ceiling kept ${fmt1(tc.c)} points of it out.`);}
  if(!L.length)return '';
  const who=optWho(fill(opt.t,n,R.ctx));
  return `<section class="edw-fc" aria-label="What to expect"><p class="edw-fc-h">${who?`<b>${esc(cap1(who))}</b> expects:`:'Your advisers expect:'}</p><ul>${L.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></section>`;
}
resultView=(f=>function(){
  try{edwFinal();}catch(e){}
  let h=f.apply(this,arguments);
  try{const R=S.result,n=S.nation;if(!R||!n)return h;const J=R.jobs;
    const r1=v=>Math.round(v*10)/10;
    if(J&&Math.abs(r1(J.b)-r1(J.a))>=0.05){const i=h.indexOf('<ul class="deltas">');if(i>=0){const j=h.indexOf('</ul>',i),d=r1(J.b)-r1(J.a),c=d<0?'up':'down';
      h=h.slice(0,j)+`<li class="d-${c} edw-un"><span class="d-name">Unemployment</span><span class="d-vals">${pctS(J.a)} → ${pctS(J.b)}</span><span class="d-chg ${c}">${d>0?'▲':'▼'} ${Math.abs(d).toFixed(1)}</span></li>`+h.slice(j);}}
    const fc=edwForecast(R,n);if(fc)h=h.replace('<h2 class="lbl-h">Census changes</h2>',fc+'<h2 class="lbl-h">Census changes</h2>');
  }catch(e){}
  return h;
})(resultView);
/* the city card's Buildings tab lists the works there: building (opens on a day, with a bar) or open (what it adds) */
function edwRows(ct,now){
  return edwOfCity(ct,edwList(ct&&ct.fn)).map(w=>{const K=edwKind(w);
    if(w.d>now){const p=clamp((now-w.t)/Math.max(1,w.d-w.t)*100,0,100);
      return `<li class="bld prog edw-row">${bldIco('edw')}<div class="bld-m"><p class="bld-h"><span class="bld-n">${esc(w.nm)}</span><span class="bld-cat bld-tag cat-prod">${esc(K.n)}</span></p><p class="bld-e">Opens on ${esc(fmtDate(w.d))}, then ${esc(edwOutText(K))}.</p><span class="bar bld-bar"><i style="width:${p.toFixed(1)}%"></i></span></div></li>`;}
    return `<li class="bld edw-row">${bldIco('edw')}<div class="bld-m"><p class="bld-h"><span class="bld-n">${esc(w.nm)}</span><span class="bld-cat bld-tag cat-prod">${esc(K.n)}</span></p><p class="bld-e">${esc(cap1(edwOutText(K)))}, and work for ${esc(edwPeople(ct.fn,edwJobs(w)))}. Open since ${esc(fmtDate(w.d))}.</p></div></li>`;}).join('');
}
cityCard=(f=>function(ct,T,n,st,now){
  const h=f.apply(this,arguments);
  try{if(/class="stab on"/.test(h)&&!/class="stab on"[^>]*data-k="b"/.test(h))return h;const rows=edwRows(ct,now||Date.now());if(!rows)return h;
    return h.replace('<div class="row cx-foot">',`<div class="edw-city"><p class="lbl-h">From your edicts</p><ul class="blds">${rows}</ul></div><div class="row cx-foot">`);}catch(e){return h;}
})(cityCard);
/* the Statistics page, its rankings and every other reader of the almanac show the full figure */
almanac=(f=>function(x){const A=f.apply(this,arguments);try{if(A&&x&&x.n)A.unemp=unempNow(x.n,A.now,A.s);}catch(e){}return A;})(almanac);
/* a ratings downgrade (covert kind r) shows: the credit rating a notch lower for the day */
almanac=(f=>function(x){const A=f.apply(this,arguments);try{if(A&&x&&x.n&&A.credit&&cuDowngrade(x.id||myId(),x.n,Date.now())){const CR=['AAA','AA','A','BBB','BB','B','CCC'],i=CR.indexOf(A.credit);if(i>=0)A.credit=CR[Math.min(CR.length-1,i+1)];A.dg=1;}}catch(e){}return A;})(almanac);
/* migrants weigh the chance of work: 0.35 of appeal for each point of unemployment either side of 6% */
migAppeal=(f=>function(x){const a=f.apply(this,arguments);try{return a-0.35*(unempNow(x.n,Date.now())-UN_REF);}catch(e){return a;}})(migAppeal);
/* on a save: Happiness feels unemployment (at most 14 days at a time, and only after an hour, so a quick run of edicts
   is not nudged), and a works that has opened sends its first delivery */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||!n.name||n.npc||!n.s)return [];
  if(!Number.isFinite(n.unh)||n.unh>now){n.unh=now;return [];}
  const dt=(now-n.unh)/DAY;if(dt<1/24)return [];n.unh=now;
  const r=unHappyRate(n,unempNow(n,now)),h=n.s.happy;if(!Number.isFinite(h)||!r)return [];
  const v=r>0?(h<90?Math.min(90,h+r*Math.min(dt,14)):h):(h>10?Math.max(10,h+r*Math.min(dt,14)):h);
  if(v!==h){n.s.happy=v;UNH_LAST={n,d:v-h};}
  return [];
});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||!n.name||n.npc||!Array.isArray(n.ew))return [];
  const due=n.ew.filter(w=>w&&!w.p&&EDW_OPTS[w.k]&&Number.isFinite(w.d)&&w.d<=now);if(!due.length)return [];
  n.ew=n.ew.map(w=>due.includes(w)?Object.assign({},w,{p:1}):w);
  let st=null;const out=[];
  for(const w of due){const K=edwKind(w);
    if(K.gift){st=st||stockNow(n,now);for(const r in K.gift)st[r]=stockLimit(n,r,num0(st[r])+K.gift[r],st[r]);}
    out.push(`${w.nm} has opened near ${edwCityName(n,w.c)}: ${edwOutText(K)}. The Ministry of Public Works has written.`);}
  if(st){n.stock=roundStock(st);n.stockAt=now;}
  return out;
});
NORM_HOOKS.push((n,d)=>{
  if(!d)return;
  const L=[].concat(d.ew||[]).filter(w=>w&&typeof w==='object'&&typeof w.k==='string'&&w.k.length<=80&&Number.isFinite(w.t)&&Number.isFinite(w.d)&&w.d>=w.t)
    .slice(-EDW_MAX).map(w=>{const o={k:w.k,nm:String(w.nm||'').slice(0,60),c:Number.isInteger(w.c)?w.c:-1,t:w.t,d:w.d};if(w.p)o.p=1;return o;});
  if(L.length)n.ew=L;
  const j=d.jb;if(j&&typeof j==='object'&&Number.isFinite(j.v)&&Number.isFinite(j.t)&&Math.abs(j.v)<=10)n.jb={v:j.v,t:j.t};
  if(Number.isFinite(d.unh))n.unh=d.unh;
});
/* the Ministry of Public Works writes on the day a works opens */
OFFICES['office-works']={name:'The Ministry of Public Works',go:['cities','Open Cities'],about:'Writes when a works from one of your edicts opens.',
  seal:dmSeal('#ece4d6','#5b4426','<path d="M3 20h18M5 20v-8l7-5 7 5v8M10 20v-5h4v5"/>')};
function edwLetter(n,w){
  const K=edwKind(w),is=ISSUE_BY_ID[String(w.k).split(':')[0]],cab=cabOf(n),m=cab&&cab.wrk;
  return `To the government of ${n.name},

${w.nm} opened today near ${edwCityName(n,w.c)}. ${K.open}, and ${edwPeople(n,edwJobs(w))} now work at ${K.at}.

From today it adds ${edwAddText(K)}. As a first delivery it has sent ${edwGiftText(K)} to your stockpile, and unemployment is down ${edwJobs(w).toFixed(1)} points.${is?`

It came of your edict “${fill(is.t,n,null)}”, decided on ${fmtDate(w.t)}.`:''}

${m&&m.nm?m.nm+', ':''}Minister of Public Works`;
}
DM_SOURCES.push((n,now)=>edwList(n).filter(w=>w.d<=now).slice(-EDW_MAX).map(w=>({peer:'office-works',t:w.d,x:edwLetter(n,w)})));
/* Help › Works, jobs and unemployment: how it works, with the player's own figures */
HELP_EXT.push({k:'works',t:'Works, jobs and unemployment',body:n=>{
  const now=Date.now(),L=n?edwList(n):[],p=n?pol(n):{},laws=Object.keys(EDW_LAW_JOBS).filter(k=>p[k]&&POLICIES[k]);
  const mine=n&&n.s?`<p>For ${esc(n.name)} now: unemployment <b>${pctS(unempNow(n,now))}</b>. From the census ${pctS(unempOf(n.s,p))}${laws.length?`, laws ${list(laws.map(k=>POLICIES[k][0]+' −'+Math.abs(EDW_LAW_JOBS[k]).toFixed(1)))}`:''}${Math.abs(jbNow(n,now))>=0.05?`, recent edicts ${jbNow(n,now)>0?'+':'−'}${Math.abs(jbNow(n,now)).toFixed(1)}`:''}${L.some(w=>w.d<=now)?`, works −${L.filter(w=>w.d<=now).reduce((a,w)=>a+edwJobs(w),0).toFixed(1)}`:''}.</p>${L.length?`<ul>${L.map(w=>`<li><b>${esc(w.nm)}</b>, near ${esc(edwCityName(n,w.c))}: ${w.d>now?'opens on '+esc(fmtDate(w.d)):esc(edwOutText(edwKind(w)))}.</li>`).join('')}</ul>`:''}`:'';
  return `<p>Some edicts build something: a shipyard, a factory, a port, a mine, a power station or a resort. The works goes to one of your cities (a coastal one for yards and ports) and opens a week after the edict. The Ministry of Public Works writes on the day, with a first delivery for your stockpile. From then on it adds to that city’s output, which the stockpile’s breakdown lists on a line of its own, and gives people work.</p>
<p><b>Unemployment</b> starts from the census: more Prosperity and Economic Freedom mean fewer out of work, and a minimum wage a few more. Industrial Strategy, the Youth Guarantee and conscription put people to work for as long as they stand, and the People’s Bank helps a little: people with a bank account are easier to hire and pay. Each open works employs some (about 0.2 to 0.5 points). Edicts that hire or lay off move it at once, and that nudge fades by 2% a day.</p>
<p>Below 6%, unemployment lifts Happiness a little each day; above it, it lowers it, by up to 1.8 a month, less with a larger welfare budget. Migrants weigh it too: high unemployment sends people abroad. After each edict, the adviser who proposed your answer says what to expect.</p>${mine}`;}});
/* ───────── laws an answer would end, said before and after (14 November 2026) ─────────
   Some laws cannot stand beside each other (POLICY_CONFLICTS): enacting one ends the other. A player chose the People's
   Bank and lost the Independent Central Bank with no word beforehand and only a bare "Repealed" after. Now an answer that
   would end a law the nation holds says so under its speech on the desk ("Ends a law you have"), and the result page and
   the adviser's forecast say why a law went. The People's Bank and an independent central bank may now stand together. */
/* the laws held now that an answer's effects would end: {k, by} with by the law it enacts that k cannot stand beside
   ('' when the answer repeals k itself) */
function lawsEnded(n,e){
  const held=(n&&n.policies)||{},out=[];if(!e)return out;
  const p=e.p||{},add=(k,by)=>{if(POLICIES[k]&&!out.some(o=>o.k===k))out.push({k,by});};
  for(const k of Object.keys(p)){
    if(!POLICIES[k])continue;
    if(!p[k]){if(held[k])add(k,'');continue;}
    if(held[k])continue;
    for(const c of conflictsOf(k))if(held[c]&&!p[c])add(c,k);
  }
  if(e.pre&&MONARCH_PRE.includes(e.pre)&&!held.monarchy&&!('monarchy' in p))for(const c of conflictsOf('monarchy'))if(held[c])add(c,'monarchy');
  return out;
}
/* the law enacted alongside that a repealed law could not stand beside */
function lawEndedBy(k,enacted){return (enacted||[]).find(x=>POLICIES[x]&&conflictsOf(x).includes(k))||'';}
function lawEndsNote(L){
  const by=[...new Set(L.map(o=>o.by))],t=by.map(b=>{const k=list(L.filter(o=>o.by===b).map(o=>POLICIES[o.k][0]));return b&&POLICIES[b]?`${k}, which cannot stand beside ${POLICIES[b][0]}`:k;});
  return `<p class="opt-ends"><b>Ends ${L.length>1?'laws':'a law'} you have:</b> ${esc(t.join('; '))}.</p>`;
}
/* on the desk: under the speech, beside a gamble's odds */
gmbOdds=(f=>function(o,n,x){
  const h=f.apply(this,arguments);
  try{const L=lawsEnded(n,o&&o.e);if(L.length)return h+lawEndsNote(L);}catch(e){}
  return h;
})(gmbOdds);
/* on the result page: a law that went because of another says which */
resultView=(f=>function(){
  let h=f.apply(this,arguments);
  try{const R=S.result;if(!R||!Array.isArray(R.repealed))return h;
    for(const k of R.repealed){const by=lawEndedBy(k,R.enacted);if(!by||!POLICIES[k])continue;
      const chip=`<span><b>Repealed</b> · ${esc(POLICIES[k][0])}</span>`;
      h=h.replace(chip,`<span><b>Repealed</b> · ${esc(POLICIES[k][0])}, which cannot stand beside ${esc(POLICIES[by][0])}</span>`);}
  }catch(e){}
  return h;
})(resultView);
/* ───────── portraits of state: the faces of the government, as the player wants them (13 November 2026) ─────────
   The Government page's medallions (cvMed) stay what they were: a bust in profile in one ink, cut with paper-coloured
   lines, inside a guilloche ring. A saved look only overrides what the sitter's name draws (ptBust; an empty look is
   the same face as before): skin (engraved in the one ink, or a skin colour), hair (twenty-six kinds), nose, chin and
   brow, facing, grey hair, facial hair, headwear, dress and one detail. The head of government also chooses an ink, a ring and an earned nickname.
   A piece is open to all, earned in play (PT_LOCK) or sold in a Shop pack (PT_SHOP: twelve in the Mayan Pack, two in
   each other pack; tried on by anyone, saved once held, shown in the lists only while held or on sale).
   Customise › Portraits edits them (and "Edit portrait" on every cabinet card opens it there). The record:
     n.rpt  the head of government {s: the seed the face was first drawn from, pinned when the leader is renamed so
            the face stays; l: look; i: ink (PT_INKS); r: ring (PT_RING_N); k: nickname (PT_NICKS); f: the portfolio
            they held before taking office; b: where they were born}
     n.cpt  the ministers' own looks {pf: {n: the minister's name, l: look}}, dropped when someone else takes the post
     n.cdc  the cabinet's dress code (PT_CODES): every minister and candidate wears it, under their own choices
     n.ptu  pieces earned in play (PT_LOCK), private
     n.ptz  the current leader's term: the tallies when it began and the nicknames earned since, private
     n.cuS  each past leader also keeps p, their portrait on their last day in office, for the Museum
   A look's keys (PT_ROWS): s skin (PT_SKIN; 0 is the engraving in one ink), h hair, n nose, c chin, b brow, f facing, g grey hair, e facial hair, w headwear, d dress,
   x detail. h and d default to what the name draws; the others to 0. */
const PT_ROWS=[
  ['s','Skin',['Engraved','Pale','Fair','Light','Golden','Olive','Tan','Brown','Deep brown']],
  ['h','Hair',['Neat','Bun','Long','Full','Cropped','Swept','Powdered wig','Tied queue','Topknot','Braided','Bald','Curly','Ponytail','Bob','Pompadour','Receding','Locs','Long waves','Cornrows','Long plait','Tied crest','Jade-bound hair','Afro','Side part','Chignon','Mohawk']],
  ['n','Nose',['As drawn','Small','Straight','Bold','Roman']],
  ['c','Chin',['As drawn','Soft','Even','Firm']],
  ['b','Brow',['As drawn','Flat','Even','Heavy']],
  ['f','Facing',['Right','Left']],
  ['g','Grey hair',['With age','Early','Always','Never']],
  ['e','Facial hair',['None','Full beard','Chin beard','Moustache','Waxed moustache','Mutton chops','Goatee','Van Dyke','Long beard','Stubble']],
  ['w','Headwear',['None','Laurel wreath','Crown','Bicorne','Top hat','Military cap','Turban','Beret','Plumed hat','Liberty cap','Mortarboard','Quetzal headdress','Jaguar headdress','Jade headband','Nightcap','Legionary helmet','Tricorne','Burgher’s hat','Fez','Bowler','Fedora','Pith helmet','Fur hat','Head wrap','Tiara','Gele']],
  ['d','Dress',['Suit','High collar','Plain','Military','Ruff','Cravat','Toga','Ermine robe','Chain of office','Sash of state','White tie','Mandarin collar','Wrap robe','Breastplate','Jade collar','Jaguar cape','Feather mantle','Captain’s coat','Waistcoat and watch chain','Embroidered court coat','Turtleneck','Fur-collared coat','Cloak and brooch','Double-breasted coat','Gown and pearls','Beaded collar']],
  ['x','Detail',['None','Monocle','Spectacles','Earring','Scar','Order star','Medal','Jade ear spools','Nose bead','Founder’s rosette','Price tag','Tulip buttonhole','Pencil behind the ear','Flag lapel pin','Eyepatch','Pipe','Pocket square','Ribbon bar','Freckles']]];
const PT_ROW_BY=Object.fromEntries(PT_ROWS.map(r=>[r[0],r]));
/* skin colours: [the skin, the engraver's lines on it]. The same in both themes, as skin is */
const PT_SKIN=[null,['#f3dccb','#a3705a'],['#eac4a4','#94603f'],['#deae88','#87543a'],['#d29b6a','#7a4824'],['#bf9a6b','#6a4f2e'],['#a77349','#5a3519'],['#87532f','#2c1406'],['#5c3722','#120602']];
/* tall headwear shrinks the bust a little, so the hat stays inside the ring */
const PT_HAT_S=[1,1,.92,.9,.82,.96,.92,1,.88,.92,.95,.8,.9,1,.92,.86,.92,.84,.92,.96,.95,.9,.9,.9,1,.84];
const PT_RING_N=['Guilloche','Fine guilloche','Laurel','Beaded','Plain','Stepped fret','Keystone','Microprint','Acanthus','Compass','Benin bronze'];
const PT_INKS=[['gold','Gold','var(--cv-lead)'],['claret','Claret','var(--pti-claret)'],['navy','Navy','var(--pti-navy)'],['forest','Forest','var(--pti-forest)'],['violet','Violet','var(--pti-violet)'],['slate','Slate','var(--pti-slate)'],['copper','Copper','var(--pti-copper)'],['jade','Jade','var(--pti-jade)'],['tyrian','Tyrian purple','var(--pti-tyrian)'],['holo','Hologram','var(--pti-holo)'],['flag','From the flag','']];
/* pieces sold in the Shop's packs: the piece (row key and number, r a ring, i an ink) and the Shop's own id for it, whose
   UNLOCKS entry names the pack (src). The Mayan Pack has twelve; every other pack two (14 November 2026). Held as the Shop
   holds anything (czHolds: the server's word for this account, the finery list for anyone else), so another player's
   portrait shows one only while their finery has it */
const PT_SHOP={h20:'rp-crest',h21:'rp-jadetail',w11:'rp-quetzal',w12:'rp-jaguar',w13:'rp-headband',d14:'rp-collar',d15:'rp-cape',d16:'rp-mantle',x7:'rp-spools',x8:'rp-nosebead',r5:'rp-fretring',ijade:'rp-jade',
  r6:'rp-keystone',x9:'rp-rosette',r7:'rp-microprint',iholo:'rp-holo',w14:'rp-nightcap',x10:'rp-pricetag',w15:'rp-galea',ityrian:'rp-tyrian',w16:'rp-tricorne',d17:'rp-captain',
  r8:'rp-acanthus',d18:'rp-waistcoat',w17:'rp-burgher',x11:'rp-tulip',r9:'rp-compass',x12:'rp-pencil',d19:'rp-courtcoat',x13:'rp-lapelpin',
  w25:'rp-gele',d25:'rp-beadcollar',r10:'rp-plaque'};
const PT_SHOP_BY=Object.fromEntries(Object.entries(PT_SHOP).map(([k,v])=>[v,k]));
/* the pack a Shop piece comes in, its name, and whether it is on sale now (the Identity Card Pack's pieces also come with
   the Founder's Package; the Black Friday Pack and the Founder's Package sell until their dates) */
const PT_PACK_N={signpack:'Signature Set',glasspack:'Stained Glass Pack',banqpack:'State Banquet Pack',floatpack:'Floating World Pack',medpack:'Medieval Pack',retropack:'Retro Pack',sagapack:'Saga Pack',winterpack:'Winter Pack',founder:'Founder’s Package',idpack:'Identity Card Pack',bfpack:'Black Friday Pack',orpack:'Old Republic Pack',sailpack:'Age of Sail Pack',cbpack:'Central Bank Pack',tulippack:'Tulip Mania Pack',cartopack:'Cartographer’s Pack',embpack:'Embassy Stationery',mayapack:'Mayan Pack',afripack:'African Kingdoms Pack',sparpack:'Spartan Pack',valpack:'Valentine’s Pack'};
const ptPackOf=id=>{const u=PT_SHOP[id]&&UNLOCKS[PT_SHOP[id]];return (u&&u.src)||'';};
const ptPackFrom=p=>(typeof SHOP_FROM==='object'&&SHOP_FROM[p])||('the '+(PT_PACK_N[p]||'Shop'));
function ptPackSells(p){if(typeof shopSells!=='function'||!p)return false;if(p==='bfpack')return shopSells(p)&&shopNow()<shopBfUntil();if(p==='founder')return shopSells(p)&&shopNow()<shopUntil();
  return shopSells(p)||(p==='idpack'&&shopSells('founder')&&shopNow()<shopUntil());}
/* pieces earned in play: [what earns it, the test]. Earned once, kept for good (n.ptu) */
const ptDays=n=>{const t=typeof n.lt==='number'&&n.lt>0?n.lt:(n.founded||Date.now());return (Date.now()-t)/DAY;};
const ptGolds=n=>(n&&n.games&&n.games.med&&n.games.med.g)||0;
const PT_LOCK={
  w1:['Win a gold medal at the Meridian Games',n=>ptGolds(n)>0],
  w2:['Keep one leader in office for 30 days',n=>ptDays(n)>=30],
  w3:['Take land from an enemy in a war',n=>!!(n.ach&&n.ach['war-conq1'])],
  w9:['Raise Civil Rights to 80',n=>!!n.s&&n.s.civil>=80],
  w10:['Raise Education to 80',n=>!!n.s&&n.s.edu>=80],
  d6:['Complete a wonder',n=>Object.keys(n.ach||{}).some(k=>k.startsWith('bld-w-'))],
  d7:['Keep one leader in office for 60 days',n=>ptDays(n)>=60],
  d8:['Have 10 cities, counting the capital',n=>cityCount(n)>=10],
  x5:['Earn 100 achievements',n=>Object.keys(n.ach||{}).length>=100],
  x6:['Win any medal at the Meridian Games',n=>gamesMedals(n)>0],
  r2:['Sit for the court painter in the manner of the old emperors',()=>false]};
const ptPieceName=id=>{const k=id[0],i=+id.slice(1);if(k==='i'){const v=PT_INKS.find(x=>x[0]===id.slice(1));return v?v[1]+' ink':id;}return k==='r'?PT_RING_N[i]+' ring':(PT_ROW_BY[k]?PT_ROW_BY[k][2][i]:id);};
const ptHas=(n,id)=>PT_SHOP[id]?!!n&&typeof czHolds==='function'&&czHolds(n,PT_SHOP[id],n.cz):!PT_LOCK[id]||(Array.isArray(n&&n.ptu)&&n.ptu.includes(id));
/* a piece is in the lists while it is held, or while its pack is on sale (else it is left out, as if it were not there) */
const ptOffered=(n,id)=>!PT_SHOP[id]||ptHas(n,id)||ptPackSells(ptPackOf(id));
/* what another player's record may show: Shop pieces only while held (the look without them, otherwise) */
function ptKeep(n,L){if(!L||typeof L!=='object')return L;let o=null;for(const k of Object.keys(L)){const id=k+L[k];if(PT_SHOP[id]&&!ptHas(n,id)){o=o||Object.assign({},L);delete o[k];}}return o||L;}
const ptRingOk=(n,r)=>!!r&&(!PT_SHOP['r'+r]||ptHas(n,'r'+r));
/* the cabinet's dress codes: [id, name, the look every minister wears under their own choices, words] */
const PT_CODES=[['court','Court',{h:6,d:5},'Powdered wigs and lace at the throat.'],['military','Military',{d:3,w:5},'High collars, epaulettes and peaked caps.'],
  ['republican','Republican',{d:0},'Plain suits and bare heads.'],['revolutionary','Revolutionary',{d:2,w:9},'Open collars and the liberty cap.'],
  ['victorian','Victorian',{d:1,w:4},'Stiff collars and top hats.'],['renaissance','Renaissance',{d:4,w:7},'Ruffs and berets.'],
  ['classical','Classical',{d:6,w:1},'Togas and laurel wreaths.'],['academic','Academic',{d:1,w:10,x:2},'Mortarboards and spectacles.']];
const ptCodeOf=n=>{const c=n&&n.cdc;return c?PT_CODES.find(x=>x[0]===c)||null:null;};
const ptCodeLocks=(n,set)=>Object.keys(set).map(k=>k+set[k]).filter(id=>!ptHas(n,id));
/* nicknames, earned by the leader in office: [id, words, what earns it, the test (n, the term's start ptz, days)] */
const PT_NICKS=[
  ['builder','the Builder','Finish 25 buildings in office',(n,z)=>tallyOf(n,'build')-z.b>=25],
  ['wise','the Wise','Decide 100 edicts in office',n=>gvLdr(n).e>=100],
  ['peacemaker','the Peacemaker','Make peace 3 times in office',(n,z)=>tallyOf(n,'log:peace')-z.p>=3],
  ['bold','the Bold','Take land in a war while in office',(n,z)=>tallyOf(n,'conq')-z.c>=1],
  ['navigator','the Navigator','Send 5 expeditions in office',(n,z)=>tallyOf(n,'exp')-z.x>=5],
  ['golden','the Golden','Win a gold medal at the Games in office',(n,z)=>ptGolds(n)-z.g>=1],
  ['patient','the Patient','Rule for 60 days without declaring war',(n,z,d)=>d>=60&&tallyOf(n,'log:war')-z.w<=0],
  ['great','the Great','Reach 10 million people',n=>popNow(n)>=1e7],
  ['unready','the Unready','Sack 5 ministers in office',(n,z)=>tallyOf(n,'log:sack')-z.s>=5],
  ['elder','the Elder','Still in office at 75',n=>leaderAge(n)>=75]];
const PT_NICK_BY=Object.fromEntries(PT_NICKS.map(x=>[x[0],x]));

/* ── a look, checked: only known keys and values. A 0 is kept: under a dress code it is a choice (no hat, say) */
function ptLookNorm(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={};
  for(const [k,,names] of PT_ROWS){const x=v[k];if(Number.isInteger(x)&&x>=0&&x<names.length)o[k]=x;}
  return Object.keys(o).length?o:null;
}
const ptOld=(L,age)=>{const g=(L&&L.g)||0;return g===2?true:g===3?false:age>=(g===1?50:62);};
/* what the name draws: the same draws, in the same order, as cvBust */
function ptBase(seed){const r=rng(hash('cvbust:'+String(seed))),j=a=>(r()*2-1)*a;
  const hair=Math.floor(r()*6),col=Math.floor(r()*3),nose=j(1.1),chin=j(.9),brow=j(.6),nk=j(1),bk=j(1);return {hair,col,nose,chin,brow,nk,bk};}

/* ── drawing: paths in the bust's 100 × 100 box ── */
const ptR2=v=>Math.round(v*100)/100;
const ptC=(cx,cy,r)=>`M${cvF(cx-r)} ${cvF(cy)}a${r} ${r} 0 1 0 ${cvF(2*r)} 0a${r} ${r} 0 1 0 ${cvF(-2*r)} 0Z`;
const ptK=d=>`<path class="k" d="${d}"/>`,ptG=d=>`<path class="g" d="${d}"/>`;
const ptL=(d,w,a)=>`<path class="l" d="${d}" stroke-width="${w}" stroke-opacity="${a==null?.62:a}"/>`;
/* points along a quadratic curve, with the direction at each */
function ptQ(p0,c,p2,n){const out=[];for(let i=0;i<n;i++){const t=n===1?.5:i/(n-1),u=1-t;
  const x=u*u*p0[0]+2*u*t*c[0]+t*t*p2[0],y=u*u*p0[1]+2*u*t*c[1]+t*t*p2[1],dx=2*u*(c[0]-p0[0])+2*t*(p2[0]-c[0]),dy=2*u*(c[1]-p0[1])+2*t*(p2[1]-c[1]),l=Math.hypot(dx,dy)||1;
  out.push({x,y,tx:dx/l,ty:dy/l,a:Math.atan2(dy,dx)*180/Math.PI});}return out;}
const ptLeaf=(x,y,ang,len,wd)=>{const r=ang*Math.PI/180,c=Math.cos(r),s=Math.sin(r),P=(u,v)=>`${cvF(x+u*c-v*s)} ${cvF(y+u*s+v*c)}`;
  return `M${P(0,0)}Q${P(len*.45,-wd)} ${P(len,0)}Q${P(len*.45,wd)} ${P(0,0)}Z`;};
/* an engraver's cut: a tapered stroke along a quadratic curve; o.root starts blunt and tapers to the tip */
function ptTp(x0,y0,cx,cy,x1,y1,w,o){const n=12,L=[],R=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=u*u*x0+2*u*t*cx+t*t*x1,y=u*u*y0+2*u*t*cy+t*t*y1;
    let dx=2*u*(cx-x0)+2*t*(x1-cx),dy=2*u*(cy-y0)+2*t*(y1-cy);const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    const h=w*(o&&o.root?Math.pow(1-t,.8)*Math.min(1,.3+t*5):Math.pow(Math.sin(Math.PI*t),.7));
    L.push(ptR2(x-dy*h)+' '+ptR2(y+dx*h));R.push(ptR2(x+dy*h)+' '+ptR2(y-dx*h));}
  return 'M'+L.join('L')+'L'+R.reverse().join('L')+'Z';}
const ptCuts=(list,w,o)=>list.map(a=>ptTp(a[0],a[1],a[2],a[3],a[4],a[5],a[6]||w,o)).join('');
const ptCut=(list,w,op,o)=>`<path class="f" d="${ptCuts(list,w,o)}"${op?` fill-opacity="${op}"`:''}/>`;
const PT_RT={root:1};
const PT_BUSTS=new Map();
/* the pieces drawn in a lazy page (game/lazy/ptmore.js, 19 December 2026): ptBust calls it at each layer (h the hair,
   e the facial hair, d the dress, x the details, w the headwear) with what it knows of the bust, once it has arrived */
let ptHook=null;
/* a stretch of cvSmooth's outline, from point i0 to point i1 (going round), drawn exactly as the whole outline draws it */
function ptSeg(P,i0,i1){const n=P.length,q=i=>P[((i%n)+n)%n];let s='';
  for(let i=i0,k=0;((i%n)+n)%n!==i1&&k<n;i++,k++){const a=q(i-1),b=q(i),c=q(i+1),e=q(i+2);
    s+=`C${cvF(b[0]+(c[0]-a[0])/6)} ${cvF(b[1]+(c[1]-a[1])/6)} ${cvF(c[0]-(e[0]-b[0])/6)} ${cvF(c[1]-(e[1]-b[1])/6)} ${cvF(c[0])} ${cvF(c[1])}`;}
  return s;}
const ptPt=p=>cvF(p[0])+' '+cvF(p[1]);
/* lines in the skin's own darker tone, and lines in the ink (metal on the skin) */
const ptM=(d,c,w,a)=>`<path class="m" d="${d}" stroke="${c}" stroke-width="${w}" stroke-opacity="${a==null?.8:a}"/>`;
const ptN=(d,w,a)=>`<path class="n" d="${d}" stroke-width="${w}" stroke-opacity="${a==null?.9:a}"/>`;
/* the curls of curly hair, where the hair is (not over the face or the ear) */
const PT_CURLS=(()=>{const o=[];for(let r=0,y=19.4;y<56;y+=2.5,r++)for(let x=29.6+(r%2)*1.4;x<63;x+=2.8){
  const dd=Math.hypot(x-46.6,y-33.6),back=x<41&&y>=36&&y<=55&&x>=32.6+(y-40)*.12;
  if(!(dd<14.2||back)||x>54.2&&y>26.2||y>38.4&&x>43.6-(y-44)*.3||y>36&&x>51)continue;const j=o.length*2.399;o.push([cvF(x-.6+Math.sin(j)*.55),cvF(y+Math.cos(j*1.7)*.5),o.length%3===1]);}return o;})();
/* a braid: lobes tilted one way and the other along a curve (points from ptQ), w(t) its half-width */
function ptBraid(Q,w){let d='';Q.forEach((p,i)=>{const t=i/(Q.length-1),ww=w(t),sd=i%2?1:-1,a=p.a+sd*38,r=a*Math.PI/180,c=Math.cos(r),sn=Math.sin(r),rx=ww*.92,ry=ww*.44;
  const x=p.x-p.ty*sd*ww*.4,y=p.y+p.tx*sd*ww*.4;d+=`M${cvF(x-rx*c)} ${cvF(y-rx*sn)}A${cvF(rx)} ${cvF(ry)} ${cvF(a)} 1 0 ${cvF(x+rx*c)} ${cvF(y+rx*sn)}A${cvF(rx)} ${cvF(ry)} ${cvF(a)} 1 0 ${cvF(x-rx*c)} ${cvF(y-rx*sn)}Z`;});return d;}
/* whether a point is inside a polygon of [x, y] points (an afro's coils, a stubble's dots) */
const ptInP=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
/* the ten newer kinds of hair (10 to 19): the crown and back of the outline, the hair's own outline, and cover: the hair
   hides the ear */
function ptHairNew(hair,bk,nk){
  const SB=[[24.4,75.4],[37.4+nk*.3,69.6],[39+nk*.3,62.2],[35.6+bk,55],[33.4+bk,45]],SH=[[38.8,61],[35.6+bk,55],[33.4+bk,45]];
  const HL=[[60,31.2],[57.4,33.6],[55.4,37.6],[54.6,43.4],[52.8,42.4],[50.2,40.2],[47.2,40.4],[45.6,43.6],[45.2,49],[43.4,54.8],[40.8,59.8]];
  const sleek=[[35.6+bk,34.8],[40.6,27.8],[48.5,24.4],[56.4,25.9],[61.2,30.8]],tight=[[35.6+bk,35],[40.8,28.4],[48.5,25.3],[56,27.2],[61,31.6]],full=[[33.4+bk,33.6],[39,25.4],[48.5,21.8],[57.6,23.6],[61.8,29.6]];
  if(hair===10){const crown=[[35.8+bk,35.4],[40.4,28.8],[48.2,25.6],[55.8,26.8],[60.6,31.2]];
    return {crown,back:SB,hp:[...SH,[34.2+bk,39.4],[38.4,38],[43,39],[46.8,40.4],[45.6,43.6],[45.2,49],[43.4,54.8],[40.8,59.8]]};}
  if(hair===11){const c=[];for(let i=0;i<=12;i++){const a=(165+i*170/12)*Math.PI/180,r=15.8+(i%2?-.8:.5);c.push([46.6+r*Math.cos(a),33.6+r*Math.sin(a)]);}c.push([62.4,31.4]);
    const back=[[24.4,75.4],[37.4+nk*.3,69.6],[39+nk*.3,62.2],[34.4+bk,56.6],[31.2+bk*.6,48.4]];
    return {crown:c,back,hp:[[38.6,61.4],[34.4+bk,56.6],[31.2+bk*.6,48.4],...c,[61.6,31.8],[58.6,33.6],[56.4,37.6],[55.6,43],[53,42.6],[50.4,40.4],[47.2,40.6],[45.4,43.6],[45,49],[43.2,55],[40.6,60.2]]};}
  if(hair===12||hair===19||hair===21)return {crown:sleek,back:SB,hp:[...SH,...sleek,...HL]};
  /* the Mayan Pack's tied crest: the hair drawn up to the crown, tied, and falling forward over the brow */
  if(hair===20){const crown=[[35.6+bk,34.8],[40.2,28.4],[44.2,24.6],[46.2,19.8],[50.4,15.8],[56.8,15.2],[62,18.2],[64.6,23],[63.2,26.4],[60.8,28.2],[61.2,30.8]];
    return {crown,back:SB,hp:[...SH,...crown,...HL]};}
  if(hair===13){const crown=[[33.4+bk,34.4],[38.6,25.8],[48.5,21.8],[57.8,23.4],[62.6,28.6],[63.8,33.6]];
    const back=[[24.4,75.4],[37.4+nk*.3,69.6],[39.6+nk*.3,63.4],[39.4,60.4],[32.8+bk*.6,59.4],[31+bk*.8,48]];
    return {crown,back,cover:1,hp:[[32.8+bk*.6,59.4],[31+bk*.8,48],...crown,[63.2,34.8],[60.4,35],[57.6,35.8],[56.2,38.8],[55.6,43.4],[55.2,48.4],[54.6,53.4],[53.4,58.4],[47,60],[40,60.4]]};}
  if(hair===14){const crown=[[35.6+bk,34.6],[39.8,27.4],[46.6,22.6],[54.4,18.6],[61.4,17.8],[65.2,21.2],[64.4,26],[61.2,30.4]];return {crown,back:SB,hp:[...SH,...crown,...HL]};}
  if(hair===15)return {crown:tight,back:SB,hp:[...SH,tight[0],tight[1],[47.6,25.5],[52,26.1],[51,30],[51.2,34],[53.4,38.4],[54.6,43.4],...HL.slice(4)]};
  if(hair===16){const back=[[22.6,77.2],[30.2,73.4],[29.4,64.4],[30.4,55.2],[32+bk*.6,45.4]];
    return {crown:full,back,hp:[[30.2,73.4],[29.4,64.4],[30.4,55.2],[32+bk*.6,45.4],...full,...HL.slice(0,8),[45,49.6],[43,56],[40.2,62.6],[37,69],[33.4,73.4]]};}
  if(hair===17){const crown=[[33+bk,33.4],[38.6,25],[48.5,21.4],[57.8,23.2],[62,29.4]],back=[[20.6,79.6],[27.4,77.6],[25.6,68.4],[28.8,60.6],[27.6,52.6],[31.6+bk*.6,44.6]];
    return {crown,back,cover:1,hp:[[27.4,77.6],[25.6,68.4],[28.8,60.6],[27.6,52.6],[31.6+bk*.6,44.6],...crown,[60,31.2],[57,34],[55,38.6],[54.4,44],[52.6,49.6],[50.6,55.4],[48.6,60.6],[45.2,65.6],[42.8,71.4],[38,76.2],[31.6,79]]};}
  /* the hair of 15 November 2026: an afro (a broad round crown, the ear showing), a side part, a chignon (sleek hair to a
     bun at the nape, which ptBust adds) and a mohawk (the bald head, the crest drawn by ptBust) */
  if(hair===22){const c=[];for(let i=0;i<=16;i++){const a=(150+i*190/16)*Math.PI/180,r=1+(i%2?-.022:.02);c.push([45.2+18.4*r*Math.cos(a),35.4+17.8*r*Math.sin(a)]);}c.push([62.6,31.6]);
    const back=[[24.4,75.4],[37.4+nk*.3,69.6],[39+nk*.3,62.2],[34+bk*.5,57.4],[30.4+bk*.5,50.6]];
    return {crown:c,back,hp:[[38.6,61.4],[34+bk*.5,57.4],[30.4+bk*.5,50.6],...c,[61.8,32],[58.8,34],[56.6,37.6],[55.8,43],[53,42.6],[50.4,40.4],[47.2,40.6],[45.4,43.6],[45,49],[43.2,55],[40.6,60.2]]};}
  if(hair===23){const crown=[[35.4+bk,34.6],[40.4,27.6],[48.4,24],[56.4,25.6],[61.2,30.6]];return {crown,back:SB,hp:[...SH,...crown,...HL]};}
  if(hair===24)return {crown:sleek,back:SB,hp:[...SH,...sleek,...HL]};
  if(hair===25){const crown=[[35.8+bk,35.4],[40.4,28.8],[48.2,25.6],[55.8,26.8],[60.6,31.2]];
    return {crown,back:SB,hp:[[38.4,31.8],[42.4,27.6],[48.2,25.2],[54.6,25.8],[59.4,28.8],[58.2,30.4],[54,28.4],[48.2,28],[43.4,29.8],[39.8,33.2]]};}
  return {crown:tight,back:SB,hp:[...SH,...tight,...HL]};
}
/* the bust as layers in drawing order: class k ink, g silver hair, l paper lines, f paper cuts, F paper.
   old: grey hair (the caller decides it from the age and the look's g). Returns {lay, s: the hat's scale, f: facing,
   d: the silhouette, h: the hair} */
function ptBust(seed,look,old){
  const L=look||{},key=String(seed)+'|'+JSON.stringify(L)+'|'+(old?1:0);if(PT_BUSTS.has(key))return PT_BUSTS.get(key);
  const B=ptBase(seed),bk=B.bk,nk=B.nk,hair=L.h!=null?L.h:B.hair,D=L.d!=null?L.d:B.col,H=L.w||0,X=L.x||0,E=L.e||0,SK=L.s?PT_SKIN[L.s]:null;
  let nose=B.nose,chin=B.chin,brow=B.brow,bridge=0,tipY=0;
  if(L.n){nose=[0,-1.5,0,1.6,1.3][L.n];if(L.n===4){bridge=1.6;tipY=.8;}}
  if(L.c)chin=[0,-1.3,0,1.5][L.c];
  if(L.b)brow=[0,-.9,0,1.2][L.b];
  const NH=hair>=10?ptHairNew(hair,bk,nk):null,ch=NH?-1:[0,1,2,3,4,5,3,0,4,0][hair];
  const crown=NH?NH.crown:{
    0:[[35.5+bk,34.5],[40.5,27.5],[48.5,24],[56.5,25.6],[61.3,30.6]],
    1:[[35.2+bk,34.8],[40.5,27.6],[48.5,24.2],[56.5,25.8],[61.3,30.6]],
    2:[[34.4+bk,34],[40,27],[48.5,23.6],[56.8,25.3],[61.4,30.4]],
    3:[[33.4+bk,33.6],[39,25.4],[48.5,21.8],[57.6,23.6],[61.8,29.6]],
    4:[[35.6+bk,35],[40.8,28.4],[48.5,25.3],[56,27.2],[61,31.6]],
    5:[[35.3+bk,34.6],[40.4,27.3],[48.8,23.4],[57.8,23.4],[62.4,28.8]]}[ch];
  const back=NH?NH.back:ch===2?[[23,76.4],[31,72.6],[30.6,64.5],[31.4,55.5],[32.6+bk*.6,45.5]]:[[24.4,75.4],[37.4+nk*.3,69.6],[39+nk*.3,62.2],[35.6+bk,55],[33.4+bk,45]];
  const face=[[63.6+brow,37],[62.9+bridge,40.2],[67.4+nose,45.5+tipY],[64.2,47.6],[64.9,49.7],[63.9,51],[64.5,52.5],[62.8,54.3],[63.6+chin,57.2],[60.2,60],[56.6+nk*.3,61],[56.4+nk*.3,66.5],[60,71.6],[72.6,77],[90,85.6],[98,101],[2,101],[8,85.4]];
  const PP=[...back,...crown,...face];let d=cvSmooth(PP);
  const bun=`M${cvF(35.2+bk-5.2)} 32.4A5.2 5.2 0 1 1 ${cvF(35.2+bk+5.2)} 32.4A5.2 5.2 0 1 1 ${cvF(35.2+bk-5.2)} 32.4Z`;
  if(hair===1)d+=bun;
  /* the chignon: a bun at the nape */
  const chig=hair===24?(()=>{const x=32.6+bk*.8,y=51.4;return `M${cvF(x-4.6)} ${y}A4.6 4 0 1 1 ${cvF(x+4.6)} ${y}A4.6 4 0 1 1 ${cvF(x-4.6)} ${y}Z`;})():'';
  if(chig)d+=chig;
  if(NH&&NH.add)d+=NH.add;
  const hl=ch===2?[[60,31.2],[57.2,34],[55.2,38.6],[54.2,44],[53.2,50],[51,56.2],[46.6,63],[40.6,68.6],[34.6,71.2]]:[[60,31.2],[57.4,33.6],[55.4,37.6],[54.6,43.4],[52.8,42.4],[50.2,40.2],[47.2,40.4],[45.6,43.6],[45.2,49],[43.4,54.8],[40.8,59.8]];
  const hp=NH?NH.hp:ch===4?[[36.2+bk,38.6],[33.4+bk,45],[35.6+bk,55],[39,61],[40.8,57.4],[39.2,50],[38.8,43.4]]:[...(ch===2?[[30.8,72],[30.6,64.5],[31.4,55.5],[32.6+bk*.6,45.5]]:[[38.8,61],[35.6+bk,55],[33.4+bk,45]]),...crown,...hl];
  let h=cvSmooth(hp);if(hair===1)h+=bun;if(chig)h+=chig;if(NH&&NH.add)h+=NH.add;
  const wig=hair===6,grey=!!old||wig,HR=grey?ptG:ptK,lay=[ptK(d)],earOn=NH?!NH.cover:ch!==2&&!wig;
  const px=ptHook?{lay,L,bk,nk,hair,D,H,X,E,SK,grey,HR,PP,crown,back,d,h,earOn,nose,chin,brow,tipY}:null;
  if(SK){
    /* a skin colour: the bust in the skin, outlined in the ink; the face's features in the skin's darker tone; then
       the clothes (the outline below the neckline, drawn exactly as the bust draws it) and the hair in the ink */
    /* a turtleneck rises to the throat; a gown's neckline is low */
    const fi=back.length+crown.length,fr=D===2||D===12||D===24?fi+13:D===20?fi+10:fi+11,end=ptPt(PP[fr]);
    const neck=D===2?`Q52 86 ${end}`:D===12?`Q46 73 62 79.6L${end}`:D===24?`Q50 89 ${end}`:D===20?`L${cvF(38.6+nk*.3)} 63.2Q48 65.2 ${end}`:`Q47 72.8 ${end}`;
    const ink=SK[1],br=brow*.4;
    lay.push(`<path class="s" d="${d}" fill="${SK[0]}"/>`,
      ptM(`M57.8 38.9Q60.2 37.5 ${cvF(62.6+br)} 38.4`,ink,.8,.9),
      `<path d="M59.1 41.5Q60.5 40.4 61.9 41.2Q60.6 42.3 59.1 41.5Z" fill="#f7f0e6" fill-opacity=".92"/><path d="${ptC(61,41.35,.52)}" fill="${ink}"/>`,
      ptM('M58.9 41.5Q60.5 40.2 62 41.1',ink,.62,.95),ptM('M59.3 42Q60.5 42.6 61.7 41.8',ink,.35,.5),ptM('M63.1 46.3Q63.8 47.3 64.9 46.7',ink,.45,.75),ptM('M61.3 51.5Q62.6 51.7 63.9 51.1',ink,.55,.85),
      ptM('M47.4 51.8Q51.4 57.6 57.6 60.5',ink,.45,.35),ptM('M44.8 56.8Q46.4 62 46.2 67.6',ink,.4,.3),
      /* the jade collar is worn on the bare chest */
      D===14?'':`<path class="c" d="M${end}${ptSeg(PP,fr,1)}${neck}Z"/>`);
    /* cropped hair is only the back in silver; in the skin colour it covers the crown */
    const hs=ch===4?cvSmooth([[38.8,61],[35.6+bk,55],[33.4+bk,45],...crown,[60,31.2],[57.4,33.6],[55.4,37.6],[54.6,43.4],[52.8,42.4],[50.2,40.2],[47.2,40.4],[45.6,43.6],[45.2,49],[43.4,54.8],[40.8,59.8]]):h;
    lay.push(grey?ptG(hs):`<path class="c" d="${hs}"/>`);
  }
  else if(grey)lay.push(ptG(h));
  /* the ear, unless the hair covers it */
  if(earOn)lay.push(SK?ptM('M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2',SK[1],.85,.85)+ptM('M48.7 44.4c1.1-.1 1.5.8 1.3 1.7',SK[1],.45,.6):ptL('M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2',.9));
  /* hair: the powdered wig's side curls and combing, a tied queue, a topknot, a braid over the crown */
  if(wig){
    const spi=(x,y)=>`M${x} ${y}m-1.5 0a1.5 1.5 0 1 1 1.5 1.5a.9.9 0 1 1 .2-1.2`;
    lay.push(ptG('M43.6 40.6h9.8a2.4 2.4 0 0 1 0 4.8h-9.8a2.4 2.4 0 0 1 0-4.8Z'),ptG('M43 46h9.8a2.4 2.4 0 0 1 0 4.8H43a2.4 2.4 0 0 1 0-4.8Z'),
      ptCut([[42.8,45.2,48.4,45.8,54.4,45.1],[42.2,50.6,47.8,51.2,53.8,50.5]],.42,.7),ptL(spi(53.4,43)+spi(52.8,48.4),.45,.85),
      ptCut([[58.6,27.4,50,21.8,40.4,26.4],[59,31,48,26.4,38,31.8],[56.4,34.6,45.4,31.8,36.6,38.6]],.34,.6));
  }
  if(wig||hair===7){
    const bx=cvF(34.4+bk*.8),by=52.6;
    lay.push(HR(`M${bx} ${by}C${cvF(bx-.6)} ${by+6} ${cvF(bx+.4)} ${by+11} ${cvF(bx+2.8)} ${by+15}L${cvF(bx+5)} ${by+14}C${cvF(bx+3)} ${by+10} ${cvF(bx+2.4)} ${by+6} ${cvF(bx+2.6)} ${by}Z`),
      ptL(`M${bx} ${by}C${cvF(bx-.6)} ${by+6} ${cvF(bx+.4)} ${by+11} ${cvF(bx+2.8)} ${by+15}`,.5,.7));
    const x1=cvF(bx+1),bow=`M${x1} ${by}C${cvF(bx-2.6)} ${cvF(by-3.6)} ${cvF(bx-6.4)} ${cvF(by-3.4)} ${cvF(bx-6)} ${cvF(by-.6)}C${cvF(bx-5.6)} ${cvF(by+1.8)} ${cvF(bx-2.6)} ${cvF(by+1.6)} ${x1} ${by}ZM${x1} ${by}C${cvF(bx-2.4)} ${cvF(by+1.8)} ${cvF(bx-5.4)} ${by+5} ${cvF(bx-4.2)} ${cvF(by+6.6)}C${cvF(bx-3)} ${cvF(by+7.8)} ${cvF(bx-.6)} ${cvF(by+4.4)} ${x1} ${by}Z`;
    lay.push(ptK(bow),ptL(bow,.5,.85),ptK(ptC(+x1,by,1.4)),ptL(ptC(+x1,by,1.4),.45,.85));
  }
  if(hair===8)lay.push(HR(ptC(48,20.8,3.9)),ptL('M44.4 23Q48 24.4 51.6 22.8',.75,.9),ptL('M45.6 19.4Q48 17.6 50.6 18.8',.4,.5));
  if(hair===9){
    const P=ptQ([37.4+bk*.5,38.4],[46.6,28.6],[59.4,30.6],15);let e1='',e2='',pl='';
    P.forEach((p,i)=>{const nx=-p.ty,ny=p.tx;e1+=(i?'L':'M')+cvF(p.x+nx*1.35)+' '+cvF(p.y+ny*1.35);e2+=(i?'L':'M')+cvF(p.x-nx*1.35)+' '+cvF(p.y-ny*1.35);
      if(i<P.length-1){const sd=i%2?1:-1;pl+=ptLeaf(p.x-p.ty*sd*.55-p.tx*1.5,p.y+p.tx*sd*.55-p.ty*1.5,p.a+sd*38,3.6,1.25);}});
    lay.push(ptL(e1+e2,.35,.45),ptL(pl,.55,.9));
  }
  /* the newer hair: a bald pate's shine, curls, a ponytail, a bob's strands, a pompadour's sweep, a receding hairline, locs,
     waves, cornrows and a long plait */
  if(hair===10){lay.push(ptL('M41.4 30.8Q47 27.4 53.8 28.6',.8,.3));if(!SK&&!grey)lay.push(ptL(`M${cvF(34.4+bk)} 39.6Q40 36.6 46.6 40.4`,.4,.35));}
  if(hair===11){let cu='';for(const [x,y,t] of PT_CURLS)cu+=t?`M${x} ${y}a1.05 1.05 0 1 0 1.4 -.8`:`M${x} ${y}a1.1 1.1 0 1 1 1.5 .9`;lay.push(ptL(cu,.42,.55));}
  if(hair===12){const b=bk*.8,X=x=>cvF(x+b);
    lay.push(HR(`M${X(37.8)} 31.2C${X(31.2)} 31.2 ${X(26.6)} 36.6 ${X(25.8)} 44.4C${X(25.2)} 50.8 ${X(26.8)} 56.8 ${X(29.8)} 61.2C${X(30.2)} 55.8 ${X(30.8)} 50.4 ${X(32.6)} 45.4C${X(33.8)} 41.8 ${X(35.8)} 38.8 ${X(38.2)} 36.6Z`),
      ptCut([[36.2+b,32.8,29.6+b,36.4,27.8+b,45],[36.6+b,34.6,30.8+b,39.6,28.8+b,51],[37+b,36,31.6+b,43,29.8+b,57]],.42,.85,PT_RT),
      ptL(`M${X(37)} 30.8Q${X(38.8)} 33.6 ${X(38.2)} 36.8`,1.2,.9),ptCut([[58.4,28.8,49,24.8,39.4,31.4],[57.6,32.6,48,28.6,39,34.6]],.3,.5));}
  if(hair===13)lay.push(ptCut([[36.4,29.4,33.8,42,35,57],[41.6,25.6,39.2,40,40,57.8],[47.4,23.6,45.8,40,46.4,58.2],[52.8,24.4,51,40,51.4,58]],.4,.55),
    ptCut([[60.8,25.6,62.6,29.8,62.8,33.8],[57.8,24.4,59.4,29.6,59.6,34.6],[54.6,24.2,55.6,30,55.6,35.6]],.32,.7));
  if(hair===14)lay.push(ptCut([[38.8,33.2,46.4,25.4,58.8,20.2],[40.8,35.8,49.4,28.6,62.2,23.2],[44.4,37.8,52.4,31.6,61.8,27.6]],.34,.6),ptCut([[57.4,19.6,63.6,18.8,64.4,23.6]],.3,.8));
  if(hair===15&&!SK&&!grey)lay.push(ptL('M52 26.2Q50.8 30.2 51.2 34Q51.8 36.8 53.4 38.6',.45,.4));
  if(hair===16){
    const ropes=[[34.6+bk*.6,46,27.2,58,25.6,70.6],[36.6+bk*.6,38.4,28.6,52,26.8,76.2],[38.8,41,31.6,55,30,79.6],[41.4,43.6,35.4,58,34,81.2],[43.8,47.6,39.2,61,38.2,81.8],[45.6,52.6,42.4,64,42.2,78.6],[37,33.4,30.6,44,30.2,63.4]];
    let body='',tw='',ed='';
    for(const [x0,y0,cx,cy,x1,y1] of ropes){const Q=ptQ([x0,y0],[cx,cy],[x1,y1],19),A=[],Z=[];
      Q.forEach((p,i)=>{const t=i/(Q.length-1),w=1.12*Math.min(1,.35+t*5.5)*(t>.84?Math.sqrt(Math.max(.12,(1-t)/.16)):1),nx=-p.ty,ny=p.tx;
        A.push(ptR2(p.x+nx*w)+' '+ptR2(p.y+ny*w));Z.push(ptR2(p.x-nx*w)+' '+ptR2(p.y-ny*w));
        if(i>2&&i<Q.length-2)tw+=`M${cvF(p.x+nx*w*.92)} ${cvF(p.y+ny*w*.92)}Q${cvF(p.x+p.tx*.45)} ${cvF(p.y+p.ty*.45)} ${cvF(p.x-nx*w*.92+p.tx*1.15)} ${cvF(p.y-ny*w*.92+p.ty*1.15)}`;});
      body+='M'+A.join('L')+'L'+Z.slice().reverse().join('L')+'Z';ed+='M'+A.slice(3).join('L')+'M'+Z.slice(3).join('L');}
    lay.push(HR(body),ptL(ed,.3,.45),ptL(tw,.32,.55));
  }
  if(hair===17)lay.push(ptL('M41 25.6C33.6 34 35.4 44 31.4 51.6C28.4 57.6 31.6 63 30.2 70M47 23.6C40.2 32.6 41.2 43 37.4 50.6C34.8 56.6 38.2 63.4 36.4 72.4M53.2 24C47.4 33 47.6 42.4 44.6 50C42.6 55.4 45 61.2 43.2 67.4M36.4 30C31.4 37.6 31.8 44.6 29.6 50.4',.5,.55));
  if(hair===18){
    const rows=[[[58.4,30.2],[48.4,21.6],[36.6+bk,36.4]],[[56.6,33.2],[47,25.6],[35.4+bk,43.6]],[[54.8,37.2],[45.8,30.4],[36.4+bk,50.6]]];let pl='';
    for(const [a,c,b] of rows)pl+=ptBraid(ptQ(a,c,b,15),()=>1.05);
    lay.push(ptL(pl,.4,.8),ptL(`M59.2 31.9Q48 23.2 ${cvF(35+bk)} 40M57.1 35.4Q46.6 28 ${cvF(35.2+bk)} 47.2`,.35,.45));
  }
  if(hair===19){
    const wf=t=>2.35-.85*t,Q=ptQ([36.8+bk*.6,42],[26.8,58],[29,80],24),A=[],Z=[];
    Q.forEach((p,i)=>{const w=wf(i/(Q.length-1)),nx=-p.ty,ny=p.tx;A.push(ptR2(p.x+nx*w)+' '+ptR2(p.y+ny*w));Z.push(ptR2(p.x-nx*w)+' '+ptR2(p.y-ny*w));});
    const e=Q[Q.length-1],tuft=ptCuts([[e.x,e.y,e.x-.6,e.y+2.2,e.x-1.8,e.y+4.6],[e.x,e.y,e.x+.2,e.y+2.4,e.x+.4,e.y+5],[e.x,e.y,e.x+1,e.y+2,e.x+2.4,e.y+4.2]],.75,PT_RT);
    const pl='M'+A.join('L')+'L'+Z.slice().reverse().join('L')+'Z';
    lay.push(HR(pl+tuft),ptL(pl,.4,.7),ptL(ptBraid(Q.slice(0,-1),t=>wf(t*.96)),.42,.85),ptL(`M${A[A.length-1]}L${Z[Z.length-1]}`,1.1,.9));
  }
  /* the Mayan Pack's hair: the tied crest (strands falling forward from the tie), and long hair bound in jade tubes */
  if(hair===20)lay.push(ptCut([[47.4,20.6,53.4,14.8,61.4,18.6],[48,22.4,55,17.6,63,21.8],[48.6,24.2,56,20.6,62.4,25.4],[47,19,50.6,16.2,55.6,15.8,.3]],.42,.8,PT_RT),
    ptCut([[56.4,26.4,49.4,25.8,41.6,30],[58.4,29.6,49,29.4,39.6,34.2]],.3,.5),'<path class="F" d="M44.2 25.6L46.6 19.2L49.2 20.2L46.8 26.6Z"/>',ptN('M45.4 26.1L47.8 19.7',.3,.7));
  if(hair===21){
    const wf=t=>2.7-.6*t,Q=ptQ([37.2+bk*.6,41.4],[28.8,57],[30,79],22),A=[],Z=[];
    Q.forEach((p,i)=>{const w=wf(i/(Q.length-1)),nx=-p.ty,ny=p.tx;A.push(ptR2(p.x+nx*w)+' '+ptR2(p.y+ny*w));Z.push(ptR2(p.x-nx*w)+' '+ptR2(p.y-ny*w));});
    const e=Q[Q.length-1],tuft=ptCuts([[e.x,e.y,e.x-.8,e.y+2.4,e.x-2.2,e.y+5],[e.x,e.y,e.x+.1,e.y+2.6,e.x+.2,e.y+5.6],[e.x,e.y,e.x+1.1,e.y+2.2,e.x+2.6,e.y+4.6]],.8,PT_RT);
    const pl='M'+A.join('L')+'L'+Z.slice().reverse().join('L')+'Z';let tb='',gr='';
    for(const t of [.3,.56,.82]){const i=Math.round(t*(Q.length-1)),p=Q[i],w=wf(t)+.55,nx=-p.ty,ny=p.tx,h=1.7,C=(a,b)=>ptR2(p.x+p.tx*a+nx*b)+' '+ptR2(p.y+p.ty*a+ny*b);
      tb+=`M${C(-h,w)}L${C(h,w)}L${C(h,-w)}L${C(-h,-w)}Z`;gr+=`M${C(-h*.4,w)}L${C(-h*.4,-w)}M${C(h*.4,w)}L${C(h*.4,-w)}`;}
    lay.push(HR(pl+tuft),ptL('M'+A.join('L'),.35,.5),ptL(Q.slice(1,-1).map((p,i)=>(i?'L':'M')+cvF(p.x+.5*-p.ty)+' '+cvF(p.y+.5*p.tx)).join(''),.32,.45),`<path class="F" d="${tb}"/>`,ptN(tb,.4,.9),ptN(gr,.3,.7));
  }
  /* the hair of 15 November 2026: an afro's coils and the light on its rim, a side part and the hair combed from it, a
     chignon's twists, and a mohawk's crest of spikes swept back along the bald head */
  if(hair===22){const R=rng(hash('afro')),A=NH.hp;let cu='',row=0;
    for(let y=19.4;y<59;y+=2.1,row++)for(let x=27.6+(row%2)*1.2;x<63;x+=2.4){const jx=x+(R()-.5)*.9,jy=y+(R()-.5)*.8;
      if(!ptInP(A,jx,jy)||!ptInP(A,jx+1.4,jy-.9)||!ptInP(A,jx+.7,jy+1))continue;cu+=R()<.5?`M${cvF(jx)} ${cvF(jy)}a.95 .95 0 1 0 1.3 -.7`:`M${cvF(jx)} ${cvF(jy)}a1 1 0 1 1 1.35 .8`;}
    lay.push(ptL(cu,.4,.5),ptCut([[33,30.4,37,23,45.4,20.2]],.32,.35));}
  if(hair===23)lay.push(ptL('M58.8 28.6Q50.4 26.4 41.6 29',.7,.85),ptCut([[59.4,26.8,52,23.8,43.8,25.6]],.32,.55),
    ptCut([[57.4,31.4,48,29.6,38.8,34.8],[56.2,34.8,47.2,33.2,37.8,40.8],[55,38,47.4,37.2,38.8,47.4]],.36,.5));
  if(hair===24){const x=32.6+bk*.8,y=51.4,P=(u,v)=>cvF(x+u)+' '+cvF(y+v);
    lay.push(ptCut([[58.4,28.8,47,25.8,36.4,33.4],[57.4,32.4,46.6,30.4,36.8,41.6],[55.6,36.4,46.4,35.4,36.6,47]],.3,.5),
      ptL(`M${P(-3,-1.6)}Q${P(0,-4.2)} ${P(3.4,-1)}M${P(-3.8,.8)}Q${P(-.4,-2.2)} ${P(3.9,1.2)}M${P(-2.8,2.8)}Q${P(.6,.4)} ${P(3,3)}`,.45,.75),ptL(chig,.4,.6));}
  if(hair===25){const Q=ptQ([37.6,32.8],[47.6,21.2],[59.6,29.2],10),inn=[],cuts=[];let sp='';
    Q.forEach((p,i)=>{const nx=p.ty,ny=-p.tx;inn.push(ptR2(p.x-nx*1.3)+' '+ptR2(p.y-ny*1.3));sp+=(i?'L':'M')+ptR2(p.x)+' '+ptR2(p.y);
      if(i<Q.length-1){const q=Q[i+1],t=(i+.5)/(Q.length-1),mx=(p.x+q.x)/2,my=(p.y+q.y)/2,hh=1.6+4.2*Math.pow(Math.sin(Math.PI*t),.6),tx=mx+nx*hh-p.tx*1.4,ty=my+ny*hh-p.ty*1.4;
        sp+=`L${ptR2(tx)} ${ptR2(ty)}`;cuts.push([mx-nx*.6,my-ny*.6,mx+nx*hh*.5-p.tx*.5,my+ny*hh*.5-p.ty*.5,tx,ty]);}});
    lay.push(HR(sp+'L'+inn.slice().reverse().join('L')+'Z'),ptCut(cuts,.3,.6,PT_RT),ptL('M'+inn.join('L'),.3,.4));}
  if(px)ptHook('h',px);
  /* facial hair: a shaped mass with a lobed edge, and tapered strands cut into it */
  const mous='M60.6 48.2C62.4 47 65.6 46.9 67.4 48.4C68.2 49.6 67.8 51.2 66.8 52.2C65.8 51 64.2 50.6 62.4 50.8C61.4 50.6 60.8 49.6 60.6 48.2Z';
  if(E===1)lay.push(HR('M52 40C53 44.4 55.6 48.4 59.4 50.2L61.4 51.2C62.8 51.8 64.2 52 65.2 52.6C66.8 53.4 67.6 55.4 67.2 57.4C67.8 59 67.4 61 66.2 62.2C66.2 64 64.6 65.8 62.6 66.4C61.2 67.8 59 68.2 57.6 67.4C56.4 66.6 55.8 65.2 55.6 63.8C53.6 62.4 52 59.6 51.4 56.4C50.8 53 50.8 49.6 51 46.4C51.2 44 51.4 42 52 40Z'),
    ptCut([[52.7,43.4,52.3,48.8,53.6,54.6],[55,48.2,54.4,54,56.2,60.2],[57.8,51.2,57.2,57.2,59,63.8],[60.9,53.2,60.5,59.2,61.6,65.6],[63.5,54.6,64.1,59.6,63.8,64],[65.5,56.2,66.3,58.8,65.5,61.4,.36]],.44,0,PT_RT),
    ptCut([[53.8,55.4,53.9,57.8,55,60.2],[56.6,60,57,62.4,58.2,65],[59.6,61.8,60.1,64.2,60.6,66.6],[62.4,61,63,63,62.8,65.4],[64.6,58.6,65.3,60.4,64.8,62.4]],.3,.8,PT_RT),ptCut([[52.2,40.8,53.6,45.8,58.8,49.9]],.22,.45));
  if(E===2)lay.push(HR('M51.2 50.4C53.6 54 57.8 55.8 62.4 55.4C63.4 55.2 64.2 54.8 64.6 54.6C66 55.6 66.6 57.6 66.2 59.4C66.2 61.6 65.2 63.4 63.4 64.4C62 65.6 59.6 66 57.6 65.2C56.4 64.6 56 63.4 55.8 62.4C53.8 61.2 52.2 59 51.4 56.4C50.9 54.4 50.9 52.4 51.2 50.4Z'),
    ptCut([[53.2,53.4,53.6,57.6,55.4,60.8],[56.4,55.4,57,60,59,63.4],[59.8,56,60.6,60.4,61.8,64],[63,55.8,64.4,58.8,64.2,62.4,.38]],.46,0,PT_RT),ptCut([[51.4,50.9,56,55.5,62.8,55.7]],.24,.55));
  if(E===5){const mc='M52 40C53 43.6 54.8 46.6 57.4 48.6C58.8 49.6 60.2 49.6 61 49C61.4 51.2 60.4 52.8 59 54C57.8 55.6 58 58.2 59.6 60.4C57.2 62 54 62.2 51.8 60.4C50.8 56 50.8 47.6 51.2 44C51.4 42.4 51.6 41.2 52 40Z';
    lay.push(HR(mc),ptCut([[52.8,43.4,52.6,50,54,56.8],[55.2,47.6,55,53.4,56.4,59.8],[57.8,50.4,57.2,54,57.6,58.2,.36]],.46,0,PT_RT),ptCut([[61,49.6,58.6,54.4,59.4,60.2]],.3,.8),ptCut([[52.2,40.8,53.6,45,57.4,48.2]],.22,.45));}
  /* the facial hair of 15 November 2026: a goatee (a rounded tuft on the chin, joined to the moustache), a Van Dyke (a
     pointed beard under a waxed moustache) and stubble (dots over the jaw and the upper lip). The long beard is drawn
     after the dress, which it falls over */
  const cn=chin;
  if(E===6)lay.push(HR(`M61 52.4C62.4 52.8 63.6 53 64.4 53.6C65.4 54.6 ${cvF(65.4+cn)} 56.4 ${cvF(65.2+cn)} 58.2C${cvF(65+cn)} 60.2 63.8 61.8 62 62.4C60.6 62.8 59.2 62.2 58.8 61C58.4 59.2 59.2 57.4 59.6 55.8C59.9 54.4 60.3 53.2 61 52.4ZM60.4 49.4C60 50.6 60.2 51.8 61 52.8L61.8 52.4C61.4 51.4 61.4 50.4 61.6 49.6Z`),
    ptCut([[61.2,54,60.8,57.4,60.4,60.6],[62.6,54.2,62.6,57.6,62.2,61.4],[64,55,64.4,58,63.8,60.8,.36]],.42,0,PT_RT),ptCut([[59.6,57,60.2,59.8,61.8,61.6],[63,57.6,63.4,59.8,62.8,61.6]],.26,.75,PT_RT));
  if(E===7)lay.push(HR(`M61 52.6C62.4 53 63.6 53.2 64.4 53.8C65.4 55 ${cvF(65.8+cn)} 57 ${cvF(65.6+cn)} 59C${cvF(65.4+cn)} 61.6 64.8 64.4 64.4 67.6C62.8 65.6 61.2 63.6 60 61.8C59.2 60.4 59.4 58.4 59.8 56.6C60.1 55 60.4 53.6 61 52.6Z`),
    ptCut([[61,54.4,61.4,59.6,63.6,66.2],[62.6,54.4,63.2,59.6,64.1,65.8],[64.2,55.2,64.8,59.6,64.3,64.6,.36]],.42,0,PT_RT),ptCut([[60.4,57.4,61.2,60.6,63.4,64.4]],.24,.75,PT_RT));
  if(E===9){const R=rng(hash('stubble')),SP=[[51.6,40.4],[53.4,45.2],[56.8,48.4],[60.4,48.6],[64,47.9],[66.2,48.8],[66.4,49.8],[63.6,50.6],[61.8,51.2],[62.6,53.2],[64.2,54],[65.2+cn,57.2],[63.6,60],[60.2,61.2],[56.4,60.6],[53.2,58],[51.2,53.6],[50.6,46.6]];
    let dt='',row=0;for(let y=40.6;y<61.4;y+=1.05,row++)for(let x=50.6+(row%2)*.55;x<66.6;x+=1.1){const jx=x+(R()-.5)*.6,jy=y+(R()-.5)*.6;
      if(!ptInP(SP,jx,jy)||!ptInP(PP,jx-.5,jy)||!ptInP(PP,jx+.5,jy)||!ptInP(PP,jx,jy+.5))continue;dt+=ptC(jx,jy,.26);}
    lay.push(SK?`<path class="${grey?'g':'k'}" d="${dt}" fill-opacity=".7"/>`:`<path class="${grey?'g':'f'}" d="${dt}" fill-opacity=".55"/>`);}
  if(E===1||E===3||E===5||E===6)lay.push(HR(mous),ptCut([[62.2,48.2,62.9,49.4,63.4,50.4],[64.2,47.8,65,49.2,65.3,50.5],[66.1,48.2,66.9,49.5,66.7,51]],.32,0,PT_RT),ptCut([[60.8,48.1,62.4,47.3,64.3,47.5]],.2,.5));
  if(E===1)lay.push(ptCut([[61.6,51.5,63.6,51.7,65.9,52.5]],.26,.85));
  if(E===4||E===7)lay.push(HR('M61 48C63.4 47.5 65.6 47.9 66.4 48.9C67.8 48.5 69 47.2 69.3 45.2C70.3 47.2 69.8 49.6 67.9 50.6C66.4 51.3 64.6 50.9 63 50.5Z'),
    ptCut([[62.4,48.3,63.4,49.3,63.9,50.3],[64.6,48.3,65.5,49.2,66.2,49.8]],.28,0,PT_RT),ptCut([[67.4,49.7,69,48.8,69.3,46.4]],.16,.8),ptCut([[61.2,48.1,63.4,47.5,65.6,47.9]],.2,.5));
  if(px)ptHook('e',px);
  /* dress: the three collars the name draws (with the engraved contours on the shoulders), then the rest */
  const contours=ptL('M18 87Q30 78.5 44 77.6M17 92Q31 83 46 82.4M19 97Q33 88.2 49 87.6',.55,.2);
  if(D===0||D===8||D===9)lay.push('<path class="f" d="M56.6 65.6L61.6 72.2 58 73.6 54.8 67Z"/>',ptL('M58.4 73.8Q62.6 79 64 86',.9));
  if(D===1)lay.push(ptL('M37.6 68.4Q47 72.8 57.2 66.4',2.2));
  if(D===2)lay.push(SK?ptL('M37.8 71.4Q52 87.8 72 78.6',.9,.7):ptL('M30 76.2Q45 84.4 63.4 73.8',1.2));
  lay.push(contours);
  if(D===3){
    lay.push(ptK('M38.6 63.4Q48 62.6 58.4 61.2L58.8 67.6Q48 69.6 38.2 70.6Z'),ptL('M38.6 63.4Q48 62.6 58.4 61.2',.8,.9),ptL('M38.2 70.6Q48 69.6 58.8 67.6',1,.9),ptL('M38.5 66.9Q48 65.9 58.6 64.3',.45,.6),
      ptL('M58.8 67.6Q60.6 72.4 62.2 78Q63 81 63.4 84',.8,.8),`<path class="F" d="${ptC(60.2,71.2,.8)+ptC(61.2,74.8,.8)+ptC(62,78.4,.8)}"/>`);
    const ep='M33 74.6C35.4 71.8 43.6 71 48.6 72.4C49.6 73.6 48.4 75.4 46.8 76C42 77 36.4 77 33 74.6Z';
    lay.push(ptK(ep),ptL(ep,.7,.9),ptCut([0,1,2,3,4,5].map(i=>{const x=35+i*2.2;return [x,76.4+(i===0||i===5?0:.5),x+.2,78.8,x+.1,81.4];}),.48,.9,PT_RT),ptL('M47 75.6Q52.6 80.2 59.4 74.6M47.4 74.4Q52.8 77.8 59 72.6',.5,.85));
  }
  if(D===4){
    const cx=47.6,cy=64.2,rot=-.1,RX=15.4,RY=6.4,P=(x,y)=>[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)];
    let rf='',in2='';const N=104,LB=13;
    for(let i=0;i<=N;i++){const t=i/N*Math.PI*2,k=1+.085*Math.abs(Math.sin(t*LB)),[x,y]=P(RX*k*Math.cos(t),RY*k*Math.sin(t));rf+=(i?'L':'M')+ptR2(x)+' '+ptR2(y);
      const k2=.74+.06*Math.abs(Math.sin(t*LB+.8)),[x2,y2]=P(RX*k2*Math.cos(t),RY*k2*Math.sin(t));in2+=(i?'L':'M')+ptR2(x2)+' '+ptR2(y2);}
    const pl=[];for(let j=0;j<LB*2;j++){const t=j/(LB*2)*Math.PI*2,[a,b]=P(RX*.5*Math.cos(t),RY*.5*Math.sin(t)),[c,dd]=P(RX*.8*Math.cos(t+.05),RY*.8*Math.sin(t+.05)),[e,f]=P(RX*1.02*Math.cos(t),RY*1.02*Math.sin(t));pl.push([a,b,c,dd,e,f]);}
    lay.push(ptK(rf+'Z'),ptL(rf+'Z',.55,.85),ptL(in2+'Z',.4,.55),ptCut(pl,.34,.75));
  }
  if(D===5){
    const jb='M55.8 63.4C59.6 63 62.6 64.4 62 66.6C64.8 67.2 65.8 69.6 64.2 71C66.8 71.8 67.4 74.6 65.2 75.8C62.6 77 59.8 75.6 58.6 73.2C57.4 70.2 56.4 66.8 55.8 63.4Z';
    lay.push(ptL('M38 66.8Q47 68.8 56.8 64.4',1.4,.62),ptK(jb),ptL(jb,.6,.85),ptCut([[56.6,65.4,59.6,65,61.6,66.8],[57.4,68.8,61,68.4,63.8,70.6],[58.4,72.2,61.8,72,64.6,74.6]],.44,.85),ptCut([[58,64.4,58.6,66.6,58.2,68.4],[59.2,69.6,59.8,71.4,59.6,73]],.24,.6));
  }
  if(D===6)lay.push(ptL('M38.8 68.8Q48 70.4 57 66.8',.8,.8),ptCut([[33.4,73,46,75.8,58.8,69.6],[30.6,77.6,46,81.8,61.2,74.8],[30.4,82.2,46,86.4,62.8,79.8],[40,70.6,44.6,75.4,44.4,82.6,.4]],.62,.8),`<path class="f" d="${ptC(36.8,74.4,1.8)}"/>`,ptK(ptC(36.8,74.4,.8)));
  if(D===7){
    let sp='';[[34.8,78.6],[41,75.2],[47.4,78],[53.6,74.6],[59.8,77.2],[39.6,81.6],[52.4,81.6],[65.4,78.6],[46.4,73.4]].forEach(([x,y])=>{sp+=`M${x} ${y}c.7 1 .8 2.4.1 3.4c-.7-.6-.9-2-.1-3.4Z`+ptC(x-.9,y-.5,.42)+ptC(x+.1,y-1.1,.42)+ptC(x+1,y-.5,.42);});
    lay.push('<path class="F" d="M37.4 69.2Q47 72.2 57.4 67L60.6 71.8Q66.8 74.6 70.6 77.8Q60 82.8 46 83.8Q36 84 28 82Q30 76.2 37.4 69.2Z"/>',ptK(sp));
  }
  if(D===8){
    const P=ptQ([38.6,69.8],[44,81],[58.6,79.6],12);let lk='';
    P.forEach((p,i)=>{const a=p.a+(i%2?90:0),r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),rx=i%2?.55:1.1,ry=i%2?1.1:.6;
      lk+=`M${cvF(p.x-rx*c)} ${cvF(p.y-rx*s)}A${rx} ${ry} ${cvF(a)} 1 0 ${cvF(p.x+rx*c)} ${cvF(p.y+rx*s)}A${rx} ${ry} ${cvF(a)} 1 0 ${cvF(p.x-rx*c)} ${cvF(p.y-rx*s)}Z`;});
    lay.push(ptL(lk,.6,.9),`<path class="F" d="${ptC(58.4,81.4,2.5)}"/>`,ptK(ptC(58.4,81.4,1.5)),`<path class="F" d="${ptC(58.4,81.4,.55)}"/>`);
  }
  /* the newer dress: a sash of state, white tie, a mandarin collar, a wrap robe, a breastplate */
  if(D===9){const sb='M53.4 70.6Q40 74.2 24.8 80.2L27.4 86Q42.6 79.6 59.2 73.6Z';
    let st='';for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,r=i%2?1.2:3;st+=(i?'L':'M')+cvF(43.4+r*Math.cos(a))+' '+cvF(77.6+r*Math.sin(a));}
    lay.push(`<path class="F" d="${sb}"/>`,`<path class="k" d="${ptTp(56.8,72,41.4,76.8,25.4,83.6,.6)}"/>`,ptL(sb,.45,.7),
      `<path class="k" d="${st}Z"/>`,ptL(st+'Z',.4,.85),`<path class="F" d="${ptC(43.4,77.6,.8)}"/>`);}
  if(D===10){const col='M38.2 66.8Q47.6 71.2 57 65.6L57.8 68.6Q48 74.4 37.8 70ZM56.8 65.6L60.8 67L57.8 68.8Z',shirt='M57.8 68.8Q59.6 71.4 61.2 72.4Q66 75.4 70.8 77.8Q66.4 80.4 63 86Q58.6 78 57.8 68.8Z';
    const bow='M59.4 69.2C60.6 66.4 64 65.4 65.2 66.8C65.2 68.8 62 69.8 59.4 69.2ZM59.4 69.2C61.4 70.6 63.6 73 63.2 74.4C61.4 74.4 59.6 71.8 59.4 69.2Z';
    lay.push(`<path class="F" d="${col}${shirt}"/>`,ptL('M57.8 68.8Q58.6 78 63 86',.8,.9),ptK(bow),ptL(bow,.45,.8),ptK(ptC(59.6,69.4,1)),`<path class="F" d="${ptC(62.4,78.6,.55)+ptC(63.6,82.4,.55)}"/>`);}
  if(D===11){const band='M38.8 64.4Q48 64.2 56.4 62.4Q58.6 62.8 58.8 65L58.8 67.8Q48 70.4 38.4 70.8Z';
    lay.push(ptK(band),ptL('M39 65.6Q48 65.4 56.6 63.6Q57.8 63.8 57.9 65.2L57.9 67.2',.45,.85),ptL('M38.4 70.8Q48 70.4 58.8 67.8',.9,.9),ptL('M58.8 67.8Q58 76 52.6 81.4Q47.6 86 40.4 88.4',.8,.85));
    let fk='';[[57.6,72.6,-70],[55,78,-48],[50,83,-30]].forEach(([x,y,a])=>{fk+=ptLeaf(x-1.8*Math.cos(a*Math.PI/180+1.4),y-1.8*Math.sin(a*Math.PI/180+1.4),a+80,3.6,.75)+ptC(x,y,.65);});
    lay.push(`<path class="F" d="${fk}"/>`);}
  if(D===12){const bd='M37.4 69.6Q46 73 62 79.6L72.6 77L74.6 80.2L62.8 83.8Q45 76.8 36.4 73.4Z';
    lay.push(`<path class="f" d="${bd}"/>`,ptL('M36.9 71.5Q45.6 74.9 62.4 81.7L73.6 78.6',.45,.7),ptL('M36.4 73.4Q45 76.8 62.8 83.8L74.6 80.2',.7,.9));}
  if(D===13){const gg='M38.6 64.6Q48 66.2 57.4 63.2L59.8 69.2Q48 73.6 37.8 71.6Z';
    lay.push(ptK(gg),ptL('M38.6 64.6Q48 66.2 57.4 63.2',.7,.9),ptL('M37.8 71.6Q48 73.6 59.8 69.2',.9,.95),ptL('M38.2 68.2Q48 70 58.6 66.2',.4,.6),
      ptL('M23.6 79.4Q33 72.6 45.4 73.8M22.2 84.6Q33 77.6 47.2 78.8M21.4 89.8Q33.4 82.6 48.8 83.8',.8,.85),ptCut([[61.4,74.4,68.6,80.6,73.4,93]],.75,.75),ptCut([[64.2,76.6,69.6,82.2,71.8,90]],.3,.5));
    let rv='';[[40.6,70.4],[46,71.6],[51.6,71],[56.8,69],[28.4,76.6],[35,74.6],[41.6,74.4],[27.4,81.8],[34.6,79.6],[42,79.4]].forEach(([x,y])=>{rv+=ptC(x,y,.55);});lay.push(`<path class="F" d="${rv}"/>`);}
  /* the Mayan Pack's dress: a broad collar of jade beads with a pectoral, a jaguar pelt cape, a mantle of feathers. What is
     strewn over the chest stays on the bust (inB: inside its outline, a margin m in from the edge) */
  const inB=(x,y,m)=>{const at=(px,py)=>{let c=false;for(let i=0,j=PP.length-1;i<PP.length;j=i++){const [xi,yi]=PP[i],[xj,yj]=PP[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)c=!c;}return c;};
    return at(x,y)&&(!m||at(x-m,y)&&at(x+m,y)&&at(x,y-m)&&at(x,y+m));};
  if(D===14){let bd='',tb='';
    /* two rows of round beads, then a row of tubular beads lying outward, as the old broad collars were strung */
    for(const [cx,cy,rx,ry,rot,r,tube] of [[47.6,64.6,10.2,3.6,.3,.82,0],[47.2,65.8,12.4,5,.34,.9,0],[46.8,68,15.6,7.2,.38,1,1]]){const N=Math.round(rx*(tube?1.2:1.05));
      for(let i=0;i<=N;i++){const t=i/N*Math.PI,ct=Math.cos(t),st=Math.sin(t),x=cx+rx*ct*Math.cos(rot)-ry*st*Math.sin(rot),y=cy+rx*ct*Math.sin(rot)+ry*st*Math.cos(rot);
        if(!inB(x,y,tube?1.6:r*.6))continue;
        if(!tube){bd+=ptC(x,y,r);continue;}
        /* the outward direction: the ellipse's normal */
        let nx=ry*ct*Math.cos(rot)-rx*st*Math.sin(rot),ny=ry*ct*Math.sin(rot)+rx*st*Math.cos(rot);const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
        tb+=`M${cvF(x-nx*.9)} ${cvF(y-ny*.9)}L${cvF(x+nx*.9)} ${cvF(y+ny*.9)}`;}}
    const pc=ptC(61.2,78,2.8);
    lay.push(ptN(tb,1.75,SK?.85:.45),ptL(tb,1.15,1),`<path class="F" d="${bd}"/>`,ptN(bd,.3,SK?.75:.45),ptN('M60.6 72.8L61 75.2',.55,.85),`<path class="F" d="${pc}"/>`,ptK(ptC(61.2,78,1.8)),`<path class="F" d="${ptC(61.2,78,.75)}"/>`,ptN(pc,.35,SK?.85:.5));}
  if(D===15){const ex=y=>y<86?57.6+(y-67.4)*.312:63.4+(y-86)*.3,ros=(x,y,r,k)=>{let s='';for(let j=0;j<4;j++){const a=j*1.5708+k,b=a+1.05;s+=`M${cvF(x+r*Math.cos(a))} ${cvF(y+r*Math.sin(a))}A${r} ${r} 0 0 1 ${cvF(x+r*Math.cos(b))} ${cvF(y+r*Math.sin(b))}`;}return s;};
    let rs='',dt='';const R=rng(hash('jaguar-cape'));
    for(let y=66.6,row=0;y<96;y+=4.3,row++)for(let x=14+(row%2)*2.4;x<74;x+=4.8){const jx=x+(R()-.5)*1.4,jy=y+(R()-.5)*1.2,r=1.25+R()*.35;
      if(jx>ex(jy)-r-1||jx>43&&jy<70.4||!inB(jx,jy,r+.6))continue;rs+=ros(jx,jy,r,R()*1.5);dt+=ptC(jx,jy,.36);}
    lay.push(ptL(rs,.55,.85),`<path class="F" d="${dt}"/>`,ptL('M57.6 67.4Q59.4 76 63.4 86Q64.6 90 65.2 98',.9,.95),`<path class="F" d="${ptC(58.4,69,1.35)}"/>`,ptK(ptC(58.4,69,.55)),ptL('M58.9 70.2Q60.6 73 60 75.6M58.2 70.3Q58 73.4 56.6 75.2',.55,.85));}
  if(D===16){let sc='',qu='',fl='';
    [[[31,73.4],[44,66.2],[57.6,68.4]],[[25,78.2],[42,70.4],[60.8,73.4]],[[20.6,83.2],[40,75.2],[66,78.8]],[[18.4,88.2],[40,80],[72,84.2]],[[17,93.4],[40,85],[78,89.6]]].forEach(([a,c,b],row)=>{
      const Q=ptQ(a,c,b,Math.max(4,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3)));
      for(let i=0;i<Q.length-1;i++){const p=Q[i],q=Q[i+1],mx=(p.x+q.x)/2,my=(p.y+q.y)/2;let nx=-(q.y-p.y),ny=q.x-p.x;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;if(ny<0){nx=-nx;ny=-ny;}
        if(!inB(mx+nx*1.3,my+ny*1.3,1.2))continue;const s=`M${cvF(p.x)} ${cvF(p.y)}Q${cvF(mx+nx*3)} ${cvF(my+ny*3)} ${cvF(q.x)} ${cvF(q.y)}`;sc+=s;if(row%2===0)fl+=s+'Z';
        qu+=`M${cvF(mx+nx*.3)} ${cvF(my+ny*.3)}L${cvF(mx+nx*1.9)} ${cvF(my+ny*1.9)}`;}});
    lay.push(`<path class="f" d="${fl}" fill-opacity=".22"/>`,ptL(sc,.6,.9),ptL(qu,.35,.55));}
  /* the other packs' dress: a captain's coat (a white stock and waistcoat, gold-laced lapels with a row of buttons, a
     fringed epaulette), a waistcoat with a watch chain across it, a court coat embroidered with oak leaves */
  if(D===17){
    const vest='M57.8 68.8Q59.6 71.4 61.2 72.4Q66 75.4 70.8 77.8Q66.4 80.4 63 86Q58.6 78 57.8 68.8Z',stock='M38.6 64.6Q48 66.6 56.8 63.8L57.8 67.6Q48 70.6 38.2 68.6Z';
    const lap='M57.8 68.8Q58.6 78 63 86M56.4 67.4Q54.8 70.6 56.6 72.8Q56.4 79.4 59.4 86';
    lay.push(`<path class="F" d="${vest}"/>`,`<path class="F" d="${stock}"/>`,ptL('M38.4 66.8Q48 68.8 57.2 65.8',.3,.5),ptL(lap,.75,.95),ptL('M57 68.2Q55.8 70.8 57.4 72.8Q57.4 79 60.6 86',.3,.75),
      `<path class="F" d="${ptC(57.9,74.6,.62)+ptC(58.7,78.2,.62)+ptC(60,81.6,.62)}"/>`,ptK(ptC(62.6,76.2,.48)+ptC(63.6,79.4,.48)+ptC(64.8,82.4,.48)),
      ptL('M37.4 68.4Q47 72.8 56.6 67.4',.7,.9),ptL('M36.8 71.2Q47 75.8 56.4 70.2',.4,.7));
    const ep='M32.4 74.4C35 71.2 44 70.4 49.2 72C50.4 73.4 49 75.6 47.2 76.2C42 77.4 35.8 77.2 32.4 74.4Z';
    lay.push(ptK(ep),ptL(ep,.7,.9),ptL('M35 74.2Q41 72.6 47.4 73.6',.35,.6),ptCut([0,1,2,3,4,5,6].map(i=>{const x=34.2+i*2.1;return [x,76.4+(i===0||i===6?0:.5),x+.25,79.6,x+.1,82.6];}),.55,.95,PT_RT));}
  if(D===18){
    const shirt='M56.8 65.8L60 66.6L61.4 72.4L59.2 73.4Q57.6 69.8 56.8 65.8Z',tie='M58.1 66.4L59.5 66.6L60.5 70.4L59.6 72.4L58.8 70.4Z';
    const C=ptQ([61.2,74.8],[63.4,80.6],[66.2,75.8],11);let lk='';
    C.forEach((p,i)=>{if(!i||i===C.length-1)return;const a=p.a+(i%2?90:0),r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),rx=i%2?.32:.62,ry=i%2?.62:.36;
      lk+=`M${cvF(p.x-rx*c)} ${cvF(p.y-rx*s)}A${rx} ${ry} ${cvF(a)} 1 0 ${cvF(p.x+rx*c)} ${cvF(p.y+rx*s)}A${rx} ${ry} ${cvF(a)} 1 0 ${cvF(p.x-rx*c)} ${cvF(p.y-rx*s)}Z`;});
    const lo=C[Math.floor(C.length/2)],vest='M56.6 66.2Q56.8 76 58.4 86L63 86Q66.4 80.4 70.8 77.8Q66 75.4 61.2 72.4Q59.6 71.4 58.6 68.6Z';
    lay.push(`<path class="f" d="${vest}" fill-opacity=".42"/>`,`<path class="F" d="${shirt}"/>`,ptK(tie),ptL('M56.4 66.2Q56.6 76 58.2 86',.8,.95),
      ptK(ptC(61.2,74.8,.55)+ptC(61.9,78.4,.55)+ptC(62.4,82,.55)),ptN('M64.6 76.6L67.8 75.6',.55,.95),ptN(lk,.42,.95),
      ptN(`M${cvF(lo.x)} ${cvF(lo.y+.4)}L${cvF(lo.x)} ${cvF(lo.y+1.2)}`,.38,.95),`<path class="F" d="${ptC(lo.x,lo.y+2,.9)}"/>`,ptN(ptC(lo.x,lo.y+2,.9),.32,.95),ptK(ptC(lo.x,lo.y+2,.42)));}
  if(D===19){
    const band='M38.6 63.6Q48 63.2 56.6 61.2Q58.8 61.6 59 64L59.2 68.6Q48 71.6 38.2 71.6Z';
    let lv='',ac='';
    ptQ([39.4,67.6],[48,67.8],[58.2,65.4],8).forEach((p,i)=>{if(i===7)return;const sd=i%2?1:-1;lv+=ptLeaf(p.x,p.y,p.a+sd*40,3.5,1.2);});
    ptQ([59.6,69.6],[60.8,77.4],[63.6,85],7).forEach((p,i)=>{const sd=i%2?1:-1;if(i%3===2){const x=p.x-p.ty*sd*1.6,y=p.y+p.tx*sd*1.6;ac+=`M${cvF(x-.7)} ${cvF(y)}A.7 1 0 1 0 ${cvF(x+.7)} ${cvF(y)}A.7 1 0 1 0 ${cvF(x-.7)} ${cvF(y)}Z`;}
      else lv+=ptLeaf(p.x,p.y,p.a+sd*46,4,1.3);});
    lay.push(ptK(band),ptL('M38.6 63.6Q48 63.2 56.6 61.2Q58.6 61.6 58.8 63.8',.55,.9),ptL('M38.2 71.6Q48 71.6 59.2 68.6',.85,.95),ptL('M59.2 68.6Q60.4 77.4 63.4 86',.75,.9),
      `<path class="F" d="${lv}"/>`,`<path class="F" d="${ac}"/>`,ptL('M39.4 67.6Q48 67.8 58.2 65.4M59.4 69.4Q60.6 77.4 63.4 85',.3,.6),`<path class="F" d="${ptC(57.4,73.6,.6)+ptC(58.2,77.6,.6)+ptC(59.4,81.6,.6)}"/>`);}
  /* the dress of 15 November 2026: a turtleneck (rolled up the neck, ribbed), a coat with a fur collar round the
     shoulders, a cloak with a high back and a round brooch at the collarbone, a double-breasted coat (broad lapels, two
     rows of buttons) and an evening gown with a string of pearls */
  if(D===20){const a=ptQ([39.4+nk*.3,66],[48,68],[56.6,64.8],8),b=ptQ([38.4,69],[47.6,71.2],[57.6,67.8],8);
    lay.push(ptL(`M${cvF(38.6+nk*.3)} 63.2Q48 65.2 ${cvF(56.6+nk*.3)} 61`,.75,.9),ptL(`M${cvF(39.4+nk*.3)} 66Q48 68 56.6 64.8`,.45,.7),ptL('M38.4 69Q47.6 71.2 57.6 67.8',.8,.9),
      ptL(a.slice(1,-1).map((p,i)=>`M${cvF(p.x)} ${cvF(p.y+.5)}L${cvF(b[i+1].x)} ${cvF(b[i+1].y-.5)}`).join(''),.3,.45));}
  if(D===21){const inn=ptQ([37.6,68.2],[47.4,73.2],[57.8,66.8],10),out=ptQ([64.6,77.6],[46,85.6],[25,77.6],24);let fd='M'+inn.map(p=>cvF(p.x)+' '+cvF(p.y)).join('L');
    out.forEach((p,i)=>{const b=.35+.75*Math.abs(Math.sin(i*1.9)),nx=p.ty,ny=-p.tx;fd+='L'+cvF(p.x+nx*b)+' '+cvF(p.y+ny*b);});fd+='Z';
    const R=rng(hash('fur-collar'));let tf='';
    for(let i=0;i<46;i++){const t=R(),u=.15+R()*.75,a=inn[Math.round(t*(inn.length-1))],o=out[out.length-1-Math.round(t*(out.length-1))],x=a.x+(o.x-a.x)*u,y=a.y+(o.y-a.y)*u,l=Math.hypot(o.x-a.x,o.y-a.y)||1,dx=(o.x-a.x)/l,dy=(o.y-a.y)/l;
      tf+=ptTp(x,y,x+dx*.9+.3,y+dy*.9,x+dx*1.8+(R()-.5)*.6,y+dy*1.8,.28);}
    lay.push(`<path class="F" d="${fd}"/>`,`<path class="k" d="${tf}" fill-opacity=".8"/>`,ptL('M63.6 79.6Q65.4 86 66.6 96',.8,.9),`<path class="F" d="${ptC(64.6,84.4,.7)+ptC(65.6,89.4,.7)}"/>`);}
  if(D===22){const bx=58.6,by=73.4;
    lay.push(ptK('M38.6 71C35.4 69 33.8 65.4 34.2 61.4C36 62.2 37.6 63.4 39 64.8Z'),ptL('M38.6 71C35.4 69 33.8 65.4 34.2 61.4',.5,.85),
      ptL('M38 69.8Q47.4 74 57.2 70.2',.85,.9),ptCut([[56.6,75.2,48,83,40.6,98],[55.6,73.6,44,79,30.4,93],[57.8,76.8,53.4,87,51,99],[54,71.8,40.4,75.6,22.4,86.4]],.75,.6),
      ptL(`M${bx+1.4} ${by+2}Q64 84 66.4 97`,.85,.9),
      `<path class="F" d="${ptC(bx,by,2.7)}"/>`,ptK(ptC(bx,by,1.9)),`<path class="F" d="${ptC(bx,by,.95)}"/>`,ptN(ptC(bx,by,2.7),.3,SK?.85:.5),ptN(`M${bx-3.6} ${by+1.8}L${bx+3.4} ${by-1.6}`,.45,.95));}
  if(D===23){const shirt='M56.4 65.8L60.4 66.8L62.2 72.6L60.2 75.6Q57.6 70.8 56.4 65.8Z',tie='M57.9 66.6L59.5 66.8L60.4 70.6L59.5 74.4L58.6 70.6Z';
    const lap='M55.4 66.8Q55.4 71.4 57.4 74.2L54.6 75.4L58.4 76.6L60.2 75.6M60.4 66.8Q63.2 70.4 63.6 73.4L66 72.4L64.4 75.4L60.2 75.6';
    lay.push(`<path class="F" d="${shirt}"/>`,ptK(tie),`<path class="f" d="M55.4 66.8Q55.4 71.4 57.4 74.2L54.6 75.4L58.4 76.6L60.2 75.6L56.4 65.8ZM60.4 66.8Q63.2 70.4 63.6 73.4L66 72.4L64.4 75.4L60.2 75.6L62.2 72.6Z" fill-opacity=".32"/>`,
      ptL(lap,.8,.95),ptL('M60.2 75.6Q61.6 80 62.6 86',.55,.7),`<path class="F" d="${ptC(57.2,78.6,.72)+ptC(57.8,81.8,.72)+ptC(61.8,77.8,.72)+ptC(62.3,81,.72)}"/>`);}
  if(D===24){const P=ptQ([39.8,67.2],[46.6,80],[58.4,68.8],14);let pr='';P.forEach((p,i)=>{if(i&&i<P.length-1)pr+=ptC(p.x,p.y,.8);});
    const drop='M58 70.2C58.9 71.2 59.2 72.4 58.6 73.2C58 73.8 57.2 73.6 57 72.8C56.8 72 57.2 71 58 70.2Z';
    if(!SK)lay.push(ptL(`M${cvF(37.6+nk*.3)} 70.6Q50 89 72.2 77.4`,1.1,.85));
    lay.push(`<path class="F" d="${pr+drop}"/>`,ptN(pr+drop,.28,SK?.8:.4));}
  /* the African Kingdoms Pack's beaded collar: rings of beads lying flat round the neck, every other ring dark */
  if(D===25){let a='',b='';
    for(const [cx,cy,rx,ry,r,dk] of [[47.6,64.4,9.4,3.2,.7,0],[47.4,65.4,11.2,4.3,.75,1],[47.2,66.6,13,5.5,.8,0],[47,67.9,14.8,6.7,.85,1],[46.8,69.2,16.6,7.9,.9,0]]){const N=Math.round(rx*1.7),rot=.34;
      for(let i=0;i<=N;i++){const t=i/N*Math.PI,ct=Math.cos(t),st=Math.sin(t),x=cx+rx*ct*Math.cos(rot)-ry*st*Math.sin(rot),y=cy+rx*ct*Math.sin(rot)+ry*st*Math.cos(rot);
        if(!inB(x,y,r*.7))continue;if(dk)b+=ptC(x,y,r);else a+=ptC(x,y,r);}}
    lay.push(`<path class="F" d="${a}"/>`,ptN(a,.28,SK?.75:.45),ptK(b),ptN(b,.25,.6));}
  if(px)ptHook('d',px);
  /* the long beard, over the dress, its moustache with it */
  if(E===8)lay.push(HR('M52 40C53 44.4 55.6 48.4 59.4 50.2L61.4 51.2C62.8 51.8 64.2 52 65.2 52.6C66.8 53.4 67.6 55.4 67.2 57.4C67.8 59.4 67.6 61.4 67 63.6C67.6 66.8 66.8 70.2 65.4 73.2C64.6 76.6 62.8 79.8 60 82.2C58.6 79.4 57.2 76.6 55.4 74.2C53.6 71.4 52.6 68 52 64.6C51 61 50.8 57 51 53C51 48.6 51.2 44 52 40Z'),
    ptCut([[52.7,43.4,52.3,48.8,53.6,54.6],[55,48.2,54.4,56,56.4,64],[57.8,51.2,56.8,60,58.6,70],[60.9,53.2,59.8,62,60.8,74],[63.5,54.6,63.4,63,62.6,72.6],[65.5,56.2,66.2,62,64.4,69,.36]],.46,0,PT_RT),
    ptCut([[54.6,60,55.4,66,57.6,71.4],[57.4,66,58.4,72.4,59.6,78.6],[61.2,70.4,61.8,75,60.8,79.2],[63.8,66.4,64.4,70.4,63.4,74.8]],.3,.8,PT_RT),ptCut([[52.2,40.8,53.6,45.8,58.8,49.9]],.22,.45),
    HR(mous),ptCut([[62.2,48.2,62.9,49.4,63.4,50.4],[64.2,47.8,65,49.2,65.3,50.5],[66.1,48.2,66.9,49.5,66.7,51]],.32,0,PT_RT),ptCut([[60.8,48.1,62.4,47.3,64.3,47.5]],.2,.5),ptCut([[61.6,51.5,63.6,51.7,65.9,52.5]],.26,.85));
  /* details */
  if(X===1){if(SK)lay.push(ptN(ptC(60.3,40.9,2.5),.75),ptN('M59.4 43.3Q55 52 57.4 62',.35,.75));else lay.push(ptL(ptC(60.3,40.9,2.5),.8,.95),ptCut([[58.5,40.4,58.7,39.1,59.8,38.7]],.32,.9),ptL('M59.4 43.3Q55 52 57.4 62',.4,.7));}
  if(X===2){if(SK)lay.push(ptN('M61.4 39.1a1.5 2.1 0 1 0 .01 0Z',.65),ptN('M60 40.6L50.6 42.2',.5));else lay.push('<path class="l" d="M61.4 39.1a1.5 2.1 0 1 0 .01 0Z" stroke-width=".7" stroke-opacity=".95"/>',ptL('M60 40.6L50.6 42.2',.55,.9));}
  if(X===3&&earOn){if(SK)lay.push(ptN(ptC(48.4,50.4,.8),.5),`<path class="c" d="${ptC(48.4,52.6,1.15)}"/>`);else lay.push(ptL(ptC(48.4,50.4,.8),.5,.95),`<path class="F" d="${ptC(48.4,52.6,1.15)}"/>`);}
  if(X===4){if(SK)lay.push(ptM('M55.4 42.6L59.6 48.8',SK[1],.7,.95),ptM('M56.2 44.8l1.5-1M57.2 46.3l1.5-1M58.2 47.8l1.5-1',SK[1],.4,.85));else lay.push(ptL('M55.4 42.6L59.6 48.8',.7,.95),ptL('M56.2 44.8l1.5-1M57.2 46.3l1.5-1M58.2 47.8l1.5-1',.4,.85));}
  if(X===5){let s='';for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,r=i%2?1.4:3.6;s+=(i?'L':'M')+cvF(50.4+r*Math.cos(a))+' '+cvF(75.8+r*Math.sin(a));}
    lay.push(`<path class="F" d="${s}Z"/>`,ptK(ptC(50.4,75.8,.9)));}
  if(X===6)lay.push('<path class="F" d="M53.6 70.8h3.2l-.2 4.2h-2.8Z"/>',ptK('M54.7 70.8h1v4.2h-1Z'),`<path class="F" d="${ptC(55.2,77,1.9)}"/>`,ptK(ptC(55.2,77,1)));
  /* the Mayan Pack's details: a jade spool in the ear (hidden, like an earring, under hair that covers the ear) and a jade
     bead below the nose */
  if(X===7&&earOn)lay.push(`<path class="F" d="${ptC(48.7,47.6,2.35)}"/>`,ptN(ptC(48.7,47.6,2.35),.35,SK?.85:.4),ptN(ptC(48.7,47.6,1.5),.35,.75),ptK(ptC(48.7,47.6,.75)),
    ptN('M48.5 49.95L48.3 51.1',.35,.8),`<path class="F" d="${ptC(48.2,52,.8)}"/>`,ptN(ptC(48.2,52,.8),.3,.7));
  if(X===8){const tx=63.8+nose*.35,ty=47.2+tipY*.5;lay.push(ptN(`M${cvF(tx)} ${cvF(ty)}Q${cvF(tx+.9)} ${cvF(ty+.2)} ${cvF(tx+1.2)} ${cvF(ty+1)}`,.4,.85),`<path class="F" d="${ptC(tx+1.35,ty+1.95,1.08)}"/>`,ptN(ptC(tx+1.35,ty+1.95,1.08),.32,.8));}
  /* the other packs' details: the Founder's rosette (a pleated ribbon cockade with two tails), a price tag on a string, a
     flamed tulip in the buttonhole, a pencil tucked behind the ear, and a lapel pin in the nation's own flag (ptMedHTML
     prints the flag over it where it knows the nation) */
  if(X===9){const cx=51.6,cy=74.6,W=(x,y)=>cvF(x)+' '+cvF(y);let ro='',pl='';
    for(let i=0;i<=56;i++){const t=i/56*Math.PI*2,r=3.3+.34*Math.cos(t*14);ro+=(i?'L':'M')+W(cx+r*Math.cos(t),cy+r*Math.sin(t));}
    for(let i=0;i<14;i++){const t=(i+.5)/14*Math.PI*2;pl+=`M${W(cx+1.75*Math.cos(t),cy+1.75*Math.sin(t))}L${W(cx+3.05*Math.cos(t),cy+3.05*Math.sin(t))}`;}
    const tails=`M${W(cx-1.5,cy+2.2)}L${W(cx-3.1,cy+7.6)}L${W(cx-2,cy+6.9)}L${W(cx-1.3,cy+8)}L${W(cx+.1,cy+2.6)}ZM${W(cx+.5,cy+2.6)}L${W(cx+1.5,cy+8.1)}L${W(cx+2.3,cy+7.1)}L${W(cx+3.5,cy+7.6)}L${W(cx+2,cy+2)}Z`;
    lay.push(`<path class="F" d="${tails}"/>`,ptN(tails,.3,.85),ptN(`M${W(cx-.7,cy+2.6)}L${W(cx-1.9,cy+7)}M${W(cx+1.2,cy+2.4)}L${W(cx+2.3,cy+7.3)}`,.3,.6),
      `<path class="F" d="${ro}Z"/>`,ptN(ro+'Z',.3,.9),ptN(pl,.24,.7),ptK(ptC(cx,cy,1.55)),`<path class="F" d="${ptC(cx,cy,.62)}"/>`);}
  if(X===10){const hx=60.2,hy=72.4,a=74*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),P=(u,v)=>cvF(hx+u*ca-v*sa)+' '+cvF(hy+u*sa+v*ca);
    const tag='M'+[[-1.1,-1.3],[.3,-2.8],[8,-2.8],[8,2.8],[.3,2.8],[-1.1,1.3]].map(([u,v])=>P(u,v)).join('L')+'Z',mx=hx+4.4*ca,my=hy+4.4*sa;
    lay.push(ptN(`M58.4 68.6Q57.8 70.8 ${P(-.1,0)}`,.35,.9),`<path class="F" d="${tag}"/>`,ptN(tag,.36,.95),ptN(ptC(hx,hy,.52),.32,.9),
      ptN(`M${cvF(mx-1.05)} ${cvF(my+1.4)}L${cvF(mx+1.05)} ${cvF(my-1.4)}`,.48,.95),ptN(ptC(mx-.88,my-.95,.45)+ptC(mx+.88,my+.95,.45),.38,.95));}
  if(X===11){const fx=54.8,fy=72.4,k=1.35,W=(x,y)=>cvF(fx+x*k)+' '+cvF(fy+y*k);
    const cup=`M${W(-2,-2.5)}C${W(-2.7,-.3)} ${W(-1.8,1.7)} ${W(0,2)}C${W(1.8,1.7)} ${W(2.7,-.3)} ${W(2,-2.5)}L${W(1,-1.3)}L${W(.05,-3.3)}L${W(-.95,-1.3)}Z`;
    const leaf=ptLeaf(fx,fy+3.2*k,-134,4.8*k,1.2*k);
    lay.push(ptN(`M${W(0,1.9)}Q${W(-.4,4.4)} ${W(.3,6.6)}`,.55,.9),`<path class="F" d="${leaf}"/>`,ptN(leaf,.3,.85),`<path class="F" d="${cup}"/>`,ptN(cup,.36,.95),
      ptN(`M${W(-.9,1.2)}Q${W(-1.4,-.4)} ${W(-1.2,-1.7)}M${W(0,1.5)}Q${W(.2,-.6)} ${W(.05,-2.6)}M${W(.9,1.2)}Q${W(1.4,-.4)} ${W(1.2,-1.7)}`,.34,.75));}
  if(X===12){const a=29*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),x0=40.6,y0=37.9,P=(u,v)=>cvF(x0+u*ca-v*sa)+' '+cvF(y0+u*sa+v*ca),R=(u0,u1,w)=>'M'+[[u0,-w],[u1,-w],[u1,w],[u0,w]].map(([u,v])=>P(u,v)).join('L')+'Z';
    lay.push(ptK(R(0,1.8,1)),`<path class="F" d="${R(1.8,3.3,1)+R(3.3,12.6,.98)}"/>`,ptN(R(1.8,12.6,.98),.3,.95),ptN(`M${P(2.3,-1)}L${P(2.3,1)}M${P(2.85,-1)}L${P(2.85,1)}M${P(3.3,-.33)}L${P(12.6,-.33)}M${P(3.3,.33)}L${P(12.6,.33)}`,.22,.7),
      `<path class="F" d="M${P(12.6,-.98)}L${P(14.6,-.3)}L${P(14.6,.3)}L${P(12.6,.98)}Z"/>`,ptN(`M${P(12.6,-.98)}L${P(14.6,-.3)}M${P(12.6,.98)}L${P(14.6,.3)}`,.26,.9),ptK(`M${P(14.6,-.32)}L${P(15.7,0)}L${P(14.6,.32)}Z`));
    /* behind the ear: the ear's rim over the pencil */
    if(earOn){const ear='M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2Z';lay.push(SK?`<path d="${ear}" fill="${SK[0]}"/>`+ptM('M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2',SK[1],.85,.85)+ptM('M48.7 44.4c1.1-.1 1.5.8 1.3 1.7',SK[1],.45,.6):ptK(ear)+ptL('M47.6 42.6c2.6-1 3.6 1 3.4 3.4-.2 2.2-1.6 3-3 3.2',.9));}}
  if(X===13){const pin='M52.4 70.6h5.4v3.6h-5.4Z';
    lay.push(`<path class="F" d="${pin}"/>`,ptN('M52.4 71.8h5.4M52.4 73h5.4',.28,.45),ptN(pin,.34,.95));}
  /* the details of 15 November 2026: an eyepatch on its strap, a bent pipe with a wisp of smoke, a pocket square, a bar of
     medal ribbons and freckles */
  if(X===14){const pa='M59.2 39.6C60.8 38.8 62.6 39.2 63 40.8C63.4 42.6 62.4 44 60.9 44.2C59.6 44.2 58.6 43 58.6 41.6C58.6 40.8 58.8 40.1 59.2 39.6Z',st='M59.4 39.8Q53.4 36.4 46.8 36.2Q40.4 36 34.6 39.6';
    if(SK)lay.push(ptN(st,.8,.95),ptL(st,.22,.55),ptK(pa),ptL('M59.6 40.4Q61.2 39.8 62.4 40.6',.3,.6));else lay.push(ptL(st,.65,.9),ptL(pa,.55,.95));}
  if(X===15){const bowl='M66.8 54.2L71.6 53.6L71.4 58.4C71.2 60.6 69.8 61.6 68.4 61.4C67.2 61.2 66.6 60 66.7 58.4Z';
    lay.push(`<path class="k" d="${ptTp(67.6,55.2,65.4,52.6,63.2,51.2,.7,PT_RT)}"/>`,ptK(bowl),ptL('M67.4 55.4L67.5 58.6',.35,.6),ptL('M66.9 54.3L71.5 53.7',.4,.8),
      ptN('M69.4 52.6Q67.6 50.2 69.6 48Q71.4 45.8 69.8 43.2',.4,.3));}
  if(X===16){const sq='M51.8 79.4L52.6 76.4L53.8 78.2L55.2 75.6L56.2 77.8L57.4 76.2L57.8 78.8Z';
    lay.push(`<path class="F" d="${sq}"/>`,ptN(sq,.3,SK?.85:.45),ptL('M51.2 79.6L58.4 78.6',.7,.9));}
  if(X===17){let rb='',st='';for(let r=0;r<2;r++)for(let c=0;c<3;c++){const x=49.8+c*2.5-r*.3,y=73.4+r*2,w=2.3,h=1.7,k=(r*3+c)%3;rb+=`M${cvF(x)} ${cvF(y)}h${w}v${h}h-${w}Z`;
      st+=k===0?`M${cvF(x+w/2)} ${cvF(y)}v${h}`:k===1?`M${cvF(x+.6)} ${cvF(y)}v${h}M${cvF(x+w-.6)} ${cvF(y)}v${h}`:`M${cvF(x+.45)} ${cvF(y)}v${h}M${cvF(x+w/2)} ${cvF(y)}v${h}M${cvF(x+w-.45)} ${cvF(y)}v${h}`;}
    lay.push(`<path class="F" d="${rb}"/>`,ptN(st,.42,.85),ptN(rb,.24,SK?.85:.5));}
  if(X===18){let fk='';for(const [x,y,r] of [[57.4,44.6,.34],[58.6,45.8,.3],[59.8,44.4,.32],[60.6,46.2,.28],[57.8,46.8,.26],[59.2,47.4,.3],[61.6,45,.26],[62.6,43.4,.28],[63.4,44.6,.26],[56.6,45.6,.24],[61,47.8,.24],[58.2,43.4,.22]])fk+=ptC(x,y,r);
    lay.push(SK?`<path d="${fk}" fill="${SK[1]}" fill-opacity=".6"/>`:`<path class="f" d="${fk}" fill-opacity=".7"/>`);}
  if(px)ptHook('x',px);
  /* headwear, over everything */
  const hat=(sil,lines)=>lay.push(ptK(sil),...lines);
  if(H===1){
    const P=ptQ([35.2+bk*.6,39.2],[46.6,29.6],[61.8,31.6],8),b6=cvF(bk*.6);let lv='';
    P.forEach((p,i)=>{if(i<P.length-1)lv+=ptLeaf(p.x,p.y,p.a-38,5.6,1.15)+ptLeaf(p.x,p.y,p.a+30,5.4,1.1);});
    lv+=ptLeaf(61.4,31.6,-28,4.6,1)+ptLeaf(61.2,31.8,6,4.6,1);
    const rb=`M${cvF(36+bk*.6)} 39.4C${cvF(32.6+bk*.6)} 43 32.8 47.4 30.4 52.4C31.4 52.8 32.2 53 33 52.8C34.2 48.8 35 45 ${cvF(37.4+bk*.6)} 40.4ZM${cvF(36.2+bk*.6)} 39.8C35.6 44.6 36.6 49.6 35.4 55.6C36.4 55.8 37.2 55.6 37.8 55.2C38.4 50 37.8 45 ${cvF(37.8+bk*.6)} 40Z`;
    lay.push(ptK(rb),ptL(rb,.5,.85),ptK(lv),ptL(lv,.5,.9),ptL(`M${cvF(P[0].x)} ${cvF(P[0].y)}Q46.6 29.6 61.8 31.6`,.45,.7));void b6;
  }
  if(H===2)hat('M35 38.6Q48 35.4 61.4 32.2L61.8 27.4L59.2 19.8L55 26L48.4 17.2L42.4 27.4L37.4 22.6L36 33.4Z'+ptC(59.1,18.6,1.15)+ptC(48.4,16,1.2)+ptC(37.3,21.4,1.15),
    [ptL('M36 33.4Q48.5 30.2 61.8 27.4',.75,.9),ptL('M35 38.6Q48 35.4 61.4 32.2',.95,.95),`<path class="f" d="${ptC(42.6,33.4,.9)+ptC(48.9,32,1)+ptC(55.3,30.5,.9)}"/>`]);
  if(H===3)hat('M27.4 37.6C31 24 41 13.6 49 13.2C57 13.6 66 23 70.6 33.6C63 30.6 55 29.6 48.8 29.8C41 30 34 32.6 27.4 37.6Z',
    [ptL('M30.4 35.4C36 31.6 42 29.6 48.8 29.4C55 29.3 62 30.2 67.8 32.4',.8,.9),ptL('M31.6 33.2C35.2 23.6 42 16.6 49 16.2C56 16.6 62.6 23 66.6 30.6',.5,.7),ptL(ptC(57.4,24.4,2.6),.7,.9),`<path class="f" d="${ptC(57.4,24.4,1)}"/>`]);
  if(H===4)hat('M38.2 31.6L37.2 8.6Q48 6.2 59.6 7.4L58.2 30ZM31.6 33.6Q34 30.6 40 30.6L57.2 29.2Q64 28.4 66.4 30.6Q64 32.8 57.6 32.4L40 33.6Q34.6 34.2 31.6 33.6Z',
    [ptCut([[55,9.6,55.8,18.6,55.2,26.8]],.75,.42),ptCut([[40.2,10.4,39.8,17,40.2,24]],.3,.3),ptL('M37.9 25.2L58.6 23.6',.6,.8),ptL('M38.1 29.4L58.3 28',.6,.8),ptL('M31.6 33.6Q34.6 34.2 40 33.6L57.6 32.4Q64 32.8 66.4 30.6',.85,.95),ptL('M57.2 29.2Q64 28.4 66.4 30.6',.45,.6)]);
  if(H===5){
    let st='';for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,r=i%2?.8:2;st+=(i?'L':'M')+cvF(56.2+r*Math.cos(a))+' '+cvF(26.2+r*Math.sin(a));}
    hat('M35.4 37.4L36.2 26.8Q48 21.6 61 20.4L61.8 31.6Q66.6 32.2 70.4 35Q65 35.6 60.8 34.4Q48 35 35.4 37.4Z',[ptCut([[62.8,32.6,66.2,33.4,69.4,34.8]],.35,.6),ptCut([[45,23.4,52,21.6,58.6,21.2]],.4,.4),
      ptL('M35.8 33.2Q48 29.6 61.6 28',.7,.85),ptL('M35.4 37.4Q48 35 60.8 34.4',.9,.95),ptL('M61.8 31.6Q66 32.4 70.4 35',.6,.85),`<path class="f" d="${st}Z"/>`]);
  }
  if(H===6)hat('M33.4 41C31.6 30 37 19.6 48 17.8C57.6 16.6 64.4 23 64.2 33.4C59 33.6 54.4 35.6 50 38.8C44.6 40.4 38 41.8 33.4 41ZM60.2 26.4C59.6 21 61.4 17.4 64.6 14.6C64.4 19 63 23.4 61.4 26.6Z',
    [ptCut([[36,38,41.6,24.6,61,24.6],[34.8,32.6,40.6,21.4,58.4,20.6],[40.6,39.4,47.4,29.4,63.4,29]],.6,.8),ptL('M33.4 41C38 41.8 44.6 40.4 50 38.8C54.4 35.6 59 33.6 64.2 33.4',.85,.95),`<path class="f" d="${ptC(60.6,27.6,1.5)}"/>`,ptK(ptC(60.6,27.6,.6)),ptL('M60.8 26.2Q62 20.6 64.4 15.2',.35,.7)]);
  if(H===7)hat('M35.6 35.4C33 28 40 21.2 50 20.6C58.6 20.2 66.4 24.2 66.8 28.6C66 31 62.4 31.4 60.6 31.2C52 31.4 42.8 33.2 35.6 35.4ZM48.8 21L49 18.2Q49.6 17.6 50.2 18.2L50.2 20.8Z',
    [ptL('M35.6 35.4C42.8 33.2 52 31.4 60.6 31.2',.9,.95),ptL('M36.4 33Q46 30 58 29.4',.4,.55)]);
  if(H===8){
    /* an ostrich plume: a fluffy edge outside, a quill down the middle, barbs cut from it */
    const P=ptQ([57,27.8],[41,7.4],[24.6,31.4],26),out=[],inn=[],barbs=[];
    P.forEach((p,i)=>{const t=i/(P.length-1),nx=-p.ty,ny=p.tx,hh=4.4*Math.pow(Math.sin(Math.PI*Math.min(1,t*1.08)),.55)+.3,ho=hh*(1+.16*Math.abs(Math.sin(t*Math.PI*11))),hi=hh*.5;
      out.push(ptR2(p.x+nx*ho)+' '+ptR2(p.y+ny*ho));inn.push(ptR2(p.x-nx*hi)+' '+ptR2(p.y-ny*hi));
      if(i>2&&i<24&&i%2===0)barbs.push([p.x+nx*.4,p.y+ny*.4,p.x+nx*hh*.5-p.tx*.6,p.y+ny*hh*.5-p.ty*.6,p.x+nx*hh*.95-p.tx*1.8,p.y+ny*hh*.95-p.ty*1.8]);});
    lay.push(ptK('M'+out.join('L')+'L'+inn.reverse().join('L')+'Z'),ptCut([[57,27.8,41,7.4,24.6,31.4]],.32,.85),ptCut(barbs,.22,.75));
    hat('M25.4 35.8Q28 31.4 36 31.2L60 28.4Q68 27.4 73 29.6Q69 32.2 60.4 32L36.4 34.4Q29 35.6 25.4 35.8ZM38.8 31.6Q38 20 47.6 18.6Q57.4 18 58.4 29Z',
      [ptL('M38.8 29Q48 27.4 58.4 26.6',.7,.85),ptL('M25.4 35.8Q29 35.6 36.4 34.4L60.4 32Q69 32.2 73 29.6',.85,.95),ptL('M38.8 31.6Q39 30.6 39 29.4',.6,.8)]);
  }
  if(H===9)hat('M35.6 37.6C34.2 28 36.8 19.6 43.6 15.6C49.6 12.4 57.8 13.4 62.6 18.2C66.4 22 68.4 27.6 67.4 33.4C65.8 30.8 63.6 29.8 61.6 30.6L61.8 32.6Q48 34.8 35.6 37.6Z',
    [ptL('M35.8 34.4Q48 31.6 61.4 29.6',.7,.85),ptL('M35.6 37.6Q48 34.6 61.6 32.4',.9,.95),ptL('M56.4 16.2C61.6 18.6 64.8 23.4 65.6 29.6',.55,.75),ptL(ptC(41,31.4,1.9),.6,.9),`<path class="f" d="${ptC(41,31.4,.7)}"/>`]);
  if(H===10){
    hat('M36.4 35.8C35.6 29.2 38 25.2 41.4 24L59 22.4C61 24.6 61.6 28.6 61.2 32Q48 33.4 36.4 35.8ZM33 23.2L48.6 19.4L67 21.2L51.6 25.6Z',[ptL('M36.4 35.8Q48 33.4 61.2 32',.9,.95),ptL('M33 23.2L51.6 25.6L67 21.2',.6,.85)]);
    lay.push(`<path class="k" d="${ptTp(51,22.2,59.6,22.4,63.6,23.8,.38)+ptTp(63.7,23.4,63.8,27.4,63.6,31,.36)}"/>`,ptK('M62.4 30.6h2.4l.4 3.6h-3.2Z'));
  }
  /* the Mayan Pack's headwear. A quetzal headdress: long tail plumes sweeping up and back from a jade-studded band, a
     jade disc at the brow; a jaguar headdress: the pelt over the head and down the back, the jaguar's own head looking
     out above the brow; a jade headband: the royal band, a jade jewel at the front, knotted behind */
  if(H===11){
    const plumes=[[45.6,30.6,40,4,17,8,2.5],[44.8,31,33,9,11.4,21,2.4],[44,31.6,29,18,10.4,34,2.2],[42.8,32.6,27,27,14.6,46,2],[47,30,47.4,3.6,29,.6,2.3],[48.6,29.6,57,5,45,-1.4,2.1],[50.4,29.4,63.4,13,61,2.6,1.7]];
    let bodies='',qs=[],barbs=[];
    for(const [x0,y0,cx,cy,x1,y1,w] of plumes){bodies+=ptTp(x0,y0,cx,cy,x1,y1,w);qs.push([x0,y0,cx,cy,x1,y1]);
      const P=ptQ([x0,y0],[cx,cy],[x1,y1],20);P.forEach((p,i)=>{if(i<3||i>17||i%2)return;const t=i/19,hh=w*Math.pow(Math.sin(Math.PI*t),.7),nx=-p.ty,ny=p.tx;
        for(const sd of [1,-1])barbs.push([p.x+nx*sd*.3,p.y+ny*sd*.3,p.x+nx*sd*hh*.5-p.tx*.7,p.y+ny*sd*hh*.5-p.ty*.7,p.x+nx*sd*hh*.92-p.tx*1.6,p.y+ny*sd*hh*.92-p.ty*1.6]);});}
    let cov='';for(let i=0;i<6;i++){const a=-158+i*19;cov+=ptLeaf(45.4+i*.9,31.4-i*.3,a,7.2-Math.abs(i-2.5)*.5,1.9);}
    lay.push(ptK(bodies),ptCut(qs,.3,.85),ptCut(barbs,.2,.7),ptK(cov),ptL(cov,.45,.85));
    const band='M35.2 38.8Q48 35.6 61.6 32.4L61.8 28.2Q48 31.4 35.6 34.6Z',bq=ptQ([35.6,36.7],[48,33.5],[61.4,30.3],8);let bead='';bq.forEach((p,i)=>{if(i&&i<7)bead+=ptC(p.x,p.y,.78);});
    hat(band,[ptL('M35.6 34.6Q48 31.4 61.8 28.2',.7,.9),ptL('M35.2 38.8Q48 35.6 61.6 32.4',.9,.95),`<path class="F" d="${bead}"/>`]);
    lay.push(ptK(ptC(62.6,28.6,2.9)),`<path class="F" d="${ptC(62.6,28.6,2)}"/>`,ptK(ptC(62.6,28.6,1)),ptL(ptC(62.6,28.6,2.9),.4,.8));
  }
  if(H===12){
    const sil='M31.4 55.4C29.2 48.2 29 40.2 31 33.6C33.4 24.8 40.4 18.6 49.2 17.4C55.4 16.8 60.8 18.6 64.6 21.8C69 22.2 72.8 24.4 74.2 27.4C74.8 29 74.2 30.6 72.6 31.2L70.4 32C68.6 32.6 66.6 33.2 65 33.8C63.6 34.2 62.6 34.8 61.8 35.6Q48 37 36.6 40.4C35.4 45 34.6 50.2 34.8 55.4Z';
    hat(sil+ptC(46,18.8,2.7),[ptL('M62 34.6Q48 36 36.2 39.4',.5,.6),ptL('M31.4 55.4C29.2 48.2 29 40.2 31 33.6',.4,.4),ptL('M44.2 18Q46 16.2 47.8 17.8',.55,.85),
      `<path class="F" d="M61 24.6Q63.4 22 66.4 23.8Q63.8 26.2 61 24.6Z"/>`,ptK(ptC(63.9,24.1,.7)),ptL('M59.4 22.2Q63.2 20 67.6 22',.6,.9),`<path class="F" d="${ptC(73,27.4,.7)+ptC(69.8,28.8,.32)+ptC(71,29.4,.32)+ptC(69.6,30.1,.32)}"/>`,
      ptL('M72.6 31.2Q68.6 31.6 65 33.4',.55,.9),'<path class="F" d="M68.6 31.6L69.4 34.4L70.3 31.4ZM64.8 33.2L65.4 35.6L66.3 32.9Z"/>']);
    const R=rng(hash('jaguar-hood'));let rs='',dt='';
    for(const [x,y] of [[40,26.4],[46.6,23.4],[53.2,22.2],[59,23.6],[36,32.6],[42.6,30.8],[49.4,29.2],[55.8,28.4],[33.4,40.4],[38.8,36.6],[32.6,48.6],[31.8,44.2]]){const r=1.3+R()*.3,k=R()*1.5;
      for(let j=0;j<4;j++){const a=j*1.5708+k,b=a+1.05;rs+=`M${cvF(x+r*Math.cos(a))} ${cvF(y+r*Math.sin(a))}A${r} ${r} 0 0 1 ${cvF(x+r*Math.cos(b))} ${cvF(y+r*Math.sin(b))}`;}dt+=ptC(x,y,.34);}
    lay.push(ptL(rs,.5,.85),`<path class="F" d="${dt}"/>`);
  }
  if(H===13){
    const band='M35.6 38.4Q48 35.2 61.6 32.2L61.7 29.4Q48 32.4 35.9 35.6Z',bq=ptQ([35.8,37],[48,33.8],[61.6,30.8],9);let bead='';bq.forEach((p,i)=>{if(i&&i<8&&i%2)bead+=ptC(p.x,p.y,.55);});
    const jw='M59.6 30.8C59.2 27.6 60.2 25 61.9 24.4C63.6 25 64.6 27.6 64 30.6Z';
    hat(band+jw+ptC(35.6,37,1.5),[ptL('M35.9 35.6Q48 32.4 61.7 29.4',.55,.85),ptL('M35.6 38.4Q48 35.2 61.6 32.2',.75,.95),`<path class="F" d="${bead}"/>`,
      `<path class="F" d="M60.8 29.6C60.6 27.6 61.2 26.2 61.9 25.8C62.6 26.2 63.2 27.6 62.9 29.6Z"/>`,ptK(ptC(61.85,28,.5)),ptL(jw,.4,.85)]);
    lay.push(`<path class="k" d="${ptTp(35.2,38,30.6,42.4,28.6,51.6,.95,PT_RT)+ptTp(35.9,38.4,32.8,44.6,32.4,53.4,.9,PT_RT)}"/>`,ptL(ptC(35.6,37,1.5),.4,.8));
  }
  /* the other packs' headwear. A nightcap: striped, a turned-up cuff, the long end flopping down the back to a tassel; a
     legionary helmet: the bowl with a brow guard, a cheek guard and a neck guard, a crest of horsehair across the top; a
     tricorne: the brim turned up on three sides, laced, a cockade at the front corner; a burgher's hat: the tall crown and
     broad brim of the old Dutch portraits, with a band and buckle */
  if(H===14){
    const cap='M35.2 39C33.6 33 34.6 26.8 38.6 22.6C42.6 18.4 49 16.8 54.6 18.2C59.6 19.4 62.4 24.6 62 31.6L61.6 32.4Q48 35.6 35.2 39Z';
    const tail='M40.2 21.4C34.4 18.6 28.6 20.6 26.2 26.8C25.2 29.8 25.2 32.8 25.8 35.6L28 35C27.8 31.6 28.8 28.2 31.6 26.4C34.4 24.6 37.2 24.8 39.4 26.2Z';
    hat(cap+tail,[ptCut([[36.4,34.2,48,30.4,61.4,27.6],[37.4,29.6,48,25.6,60.6,23.4],[40.6,24.8,48.6,21.2,58.4,20.4]],.62,.75),ptCut([[37.8,21.6,33.6,22.6,31.6,26.6],[32.8,20.8,29,23,27.4,29.4]],.5,.75),
      ptL('M35.6 35.4Q48 32.2 61.9 29.2',.6,.9),ptL('M35.2 39Q48 35.6 61.6 32.4',.9,.95)]);
    const tq=ptCuts([[26.9,35.6,25,38.4,23.6,41.8],[26.9,35.6,26.5,38.8,26.3,42.6],[26.9,35.6,28.2,38.6,29.6,41.8],[26.9,35.6,25.8,38.6,24.9,42.4],[26.9,35.6,27.4,38.8,28,42.4]],.62,PT_RT);
    lay.push(ptK(tq+ptC(26.9,35.8,2)),ptL(ptC(26.9,35.8,2),.45,.85),ptCut([[25.7,38.2,24.6,40,24.2,41.6],[28,38.2,28.8,39.8,29,41.4]],.2,.6));
  }
  if(H===15){
    const crest='M37.4 26.2C37.2 18.2 42.4 12.2 49.2 11.8C56 11.6 61 16.6 61 23.6L56.6 22.4Q48 21.4 40.8 27Z';
    const bowl='M32.4 44.8C30.8 32.2 37.4 21.2 48.6 20.2C58.8 19.4 65 26.4 65 34L67.4 35.4L66.8 37L59.4 37.2L59.6 46C59.6 51.6 57.8 55.2 54.8 55.6C52.8 52 52.6 44 53.4 38Q44 39.8 36.6 45Z';
    const neck='M36.8 42.6L24.2 47L25.4 50.6L38.2 46.4Z';
    let br='';for(let i=0;i<=18;i++){const a=(-170+i*152/18)*Math.PI/180,x0=49+9.8*Math.cos(a),y0=27.4+5.4*Math.sin(a),x1=49.2+15.2*Math.cos(a),y1=25.8+13.6*Math.sin(a);br+=`M${cvF(x0)} ${cvF(y0)}L${cvF(x1)} ${cvF(y1)}`;}
    hat(crest+bowl+neck,[ptL(br,.34,.65),ptL('M38.6 25.8Q48 20.6 59.6 23',.7,.9),ptL('M32.4 44.8C30.8 32.2 37.4 21.2 48.6 20.2C58.8 19.4 65 26.4 65 34',.45,.75),
      ptL('M36.4 37.4Q48 32.6 65 33.6',1,.95),ptL('M36.8 39.6Q48 35 64.8 35.8',.35,.6),ptL('M55.4 29.4Q59.8 26.6 63.8 30',.55,.85),ptL('M53.4 38Q44 39.8 36.6 45',.85,.95),
      ptL('M59.4 37.2L59.6 46C59.6 51.6 57.8 55.2 54.8 55.6C52.8 52 52.6 44 53.4 38',.65,.95),ptL('M36.8 42.6L24.2 47M25.4 50.6L38.2 46.4',.55,.9),ptL('M35.6 44.4L25 48.6',.3,.6),
      `<path class="f" d="${ptC(56.4,40.8,.6)+ptC(56.4,51.4,.6)+ptC(41,35.6,.62)+ptC(48.6,33.6,.62)+ptC(57.4,33.4,.62)+ptC(29.6,47.8,.5)+ptC(33.6,46.4,.5)}"/>`]);
  }
  if(H===16){
    hat('M37 31.4C37.6 23.6 42.6 19.4 49.2 19.2C55.6 19.2 59 23.2 59.4 29ZM25.4 26.8Q37.6 33.6 48.4 31.6Q59.4 29.6 71 24L67 32.6Q56 35.4 48 36.4Q38.6 37.6 31.4 37.4Z',
      [ptL('M27.2 28.6Q37.8 34.8 48.4 32.8Q59.2 30.8 69.4 25.8',.75,.95),ptL('M31.4 37.4Q38.6 37.6 48 36.4Q56 35.4 66.8 32.6',.95,.95),ptCut([[40.6,24.6,46,21.2,54.6,22.4],[39,28.4,46,25,57,26.4]],.42,.55),
        ptCut([[33.8,34.2,40,35.6,47.4,34.4],[51,33.6,57,32.4,63.6,30.6]],.35,.45),`<path class="f" d="${ptC(63.4,30.4,2.15)}"/>`,ptK(ptC(63.4,30.4,1.25)),`<path class="f" d="${ptC(63.4,30.4,.5)}"/>`]);
  }
  if(H===17){
    hat('M38.6 32L40.2 13.6Q48.6 10.8 57.2 13.2L58.8 30.4ZM25.2 35.6Q30.2 31.6 40 31.2L57.8 29.6Q68.4 28.6 74 31.6Q69 34.6 58.2 33.4L40.2 34.6Q30.8 36 25.2 35.6Z',
      [ptCut([[55.2,15,56.2,22,56.6,28]],.75,.4),ptCut([[42.2,15.4,41.6,21,41.8,27]],.3,.3),ptL('M39 27.6L58.5 26.2',.6,.85),ptL('M38.8 30.2L58.7 28.8',.6,.85),
        `<path class="f" d="M50.4 26.6h3.8l.1 3h-3.8Z"/>`,ptK('M51.4 27.4h1.8v1.4h-1.8Z'),ptL('M40.2 13.6Q48.6 10.8 57.2 13.2',.4,.6),
        ptL('M25.2 35.6Q30.8 36 40.2 34.6L58.2 33.4Q69 34.6 74 31.6',.85,.95),ptL('M30 33.4Q35 32 40 32.2L57.8 30.8Q66 30.2 70.6 31.6',.35,.55)]);
  }
  /* the headwear of 15 November 2026: a fez with its tassel, a bowler, a fedora (creased, pinched, the brim snapped down
     in front), a pith helmet, a tall fur hat, a head wrap knotted at the front, and a tiara of pearl-tipped points */
  if(H===18){
    hat('M36.4 37.8L41.2 18.4Q49.6 15.6 58 16.4L61 33.6Q48.6 34.8 36.4 37.8Z',[ptL('M36.4 37.8Q48.6 34.8 61 33.6',.9,.95),ptL('M41.2 18.4Q49.6 15.6 58 16.4',.4,.55),ptCut([[56,19.4,57.4,26,58.4,31.6]],.6,.4),ptCut([[42,22,40.6,28,39.4,33.6]],.3,.3),ptL('M49.8 16.6Q44.6 16.4 41.4 18.6',.5,.9)]);
    lay.push(ptN('M41.2 18.8Q37.6 20.4 36 24',.55,.95),`<path class="k" d="${ptCuts([[36,23.8,34.8,26.6,33.6,30],[36,23.8,35.6,26.8,35.2,30.6],[36,23.8,36.6,26.8,37,30.2]],.75,PT_RT)}"/>`,ptK(ptC(36,24,.95)),ptCut([[35.7,25.6,35.3,27.6,35.2,29.6]],.18,.6));
  }
  if(H===19)hat('M38.6 33.4C37.8 25.8 42.2 20 49.2 19.6C56.2 19.4 60.8 24.6 60.4 31.8ZM31.2 34.6C32.4 35.8 35 36.4 38.2 35.8L60.4 32.8C63.6 32.4 66 31.8 67.2 30.2C67.6 32.2 65.4 34.2 61 35L38.4 38C34.4 38.4 31.6 37 31.2 34.6Z',
    [ptL('M38.5 31.4Q49 29.6 60.4 29.8',.75,.85),ptL('M38.5 33.2Q49 31.6 60.4 31.4',.3,.5),ptCut([[55.8,22.4,58.6,26.2,59,29.4]],.65,.4),ptCut([[42.4,23.4,40.2,26.6,39.6,29.6]],.3,.3),ptL('M31.2 34.6C31.6 37 34.4 38.4 38.4 38L61 35C65.4 34.2 67.6 32.2 67.2 30.2',.85,.95)]);
  if(H===20)hat('M38.8 32.6C38.4 27 39.6 22.4 42.6 21C45 19.8 47.4 21.4 49.6 21.2C52.6 20.8 56 20.2 57.8 22.2C59.4 24 59.8 27.8 59.4 31.2ZM28.6 32.4Q33 33.4 38.4 32.6L59.4 30.8Q65.8 30.2 71.2 33.4Q66.2 35.4 59.8 34.4L38.8 35.8Q32.6 36.2 28.6 32.4Z',
    [ptL('M38.7 29.4Q49 27.6 59.6 28',.45,.65),ptL('M38.8 31.6Q49 29.8 59.5 30.2',.3,.5),ptL('M42.6 21.4Q46.4 24 50.6 22.8',.4,.55),ptCut([[56.2,22.4,55.2,24.8,55.6,27.2]],.45,.6),ptCut([[44,22.6,41.4,25.4,40.8,28.6]],.3,.3),ptL('M28.6 32.4Q32.6 36.2 38.8 35.8L59.8 34.4Q66.2 35.4 71.2 33.4',.85,.95)]);
  if(H===21)hat('M37.6 34C36.6 24.4 42 17.8 49.4 17.4C57 17.2 62.2 23.4 61.4 32.6ZM27.4 40.8C30.8 37.6 35.4 35.6 40 34.8Q49 33.4 58 32.4C63.2 32 68 33.4 71.4 36.2C67.8 36.6 63.2 35.4 58.4 35.8Q49 36.6 40.4 38C36 38.8 31.4 40 27.4 40.8Z'+ptC(49.4,16.4,1.5),
    [ptL('M37.7 31.6Q49 29.6 61.5 30.2',.85,.8),ptL('M37.6 29.6Q49 27.6 61.6 28.2',.35,.6),ptL('M49.4 17.8Q54.8 21.8 56.8 28.6M49.4 17.8Q44 21.8 42.4 29.8',.32,.45),ptCut([[57.2,21.6,59.6,25.4,60,28.6]],.6,.4),ptL(ptC(49.4,16.4,1.5),.35,.8),
      ptL('M27.4 40.8C31.4 40 36 38.8 40.4 38Q49 36.6 58.4 35.8C63.2 35.4 67.8 36.6 71.4 36.2',.85,.95)]);
  if(H===22){const C4=[[37.4,20.2],[49,16],[60.6,17.6],[61.8,33.8],[48.6,36],[35.6,38.4]],E4=[[[37.4,20.2],[49,15.6],[60.6,17.6]],[[60.6,17.6],[61.3,25.7],[61.8,33.8]],[[61.8,33.8],[48.6,35.4],[35.6,38.4]],[[35.6,38.4],[36.4,29.3],[37.4,20.2]]];let fz='';
    E4.forEach(([a,c,b],e)=>{ptQ(a,c,b,e%2?9:13).forEach((p,i)=>{if(e&&!i)return;const off=(e===2?.25:.45)+.55*Math.abs(Math.sin((i+e*7)*2.1)),nx=p.ty,ny=-p.tx;fz+=(fz?'L':'M')+cvF(p.x+nx*off)+' '+cvF(p.y+ny*off);});});
    /* astrakhan: tight curls all over */
    const R=rng(hash('fur-hat'));let cu='';for(let y=19.2,row=0;y<37;y+=1.9,row++)for(let x=37.4+(row%2)*1.1;x<61.6;x+=2.2){const jx=x+(R()-.5)*.8,jy=y+(R()-.5)*.6;
      if(!ptInP(C4,jx,jy)||!ptInP(C4,jx+1.2,jy-.7)||!ptInP(C4,jx+.6,jy+.9))continue;cu+=R()<.5?`M${cvF(jx)} ${cvF(jy)}a.85 .85 0 1 0 1.2 -.65`:`M${cvF(jx)} ${cvF(jy)}a.9 .9 0 1 1 1.25 .7`;}
    hat(fz+'Z',[ptL(cu,.42,.62),ptL('M35.6 38.4Q48.6 35.4 61.8 33.8',.8,.9),ptCut([[58.4,20.4,59.8,26,60,31.6]],.5,.3)]);
  }
  if(H===23){const lp='M56.6 20.4C55 15.8 57.8 12.8 61.2 14.6C62 17.4 60.4 19.8 58.4 21ZM59.6 21.2C63 18.6 66.6 19.4 66.8 22.6C65 24.6 62.4 24 60.2 22.6Z';
    hat('M33.4 44.2C31.2 34.4 33.4 24.8 41.2 20.2C47.8 16.6 55.8 17.2 60.6 21.6C62.8 23.8 63.6 27.6 62.8 31.8C58.8 32.4 54.6 33.8 50.8 35.8C45.8 38.6 40.2 42 33.4 44.2Z'+lp+ptC(59.2,21.6,2.1),
      [ptCut([[34.6,41.2,40.8,30,57,22.6],[37.8,40.6,45.4,31.6,61.6,27.6],[34,33.6,39.2,24,53,19.4]],.55,.7),ptCut([[58,24.6,47.6,27.6,36.4,37.8]],.4,.5),
       ptL(lp,.4,.85),ptL(ptC(59.2,21.6,2.1),.45,.9),ptL('M57.6 19.8Q58.4 16.4 60.4 15.4M61 22Q63.8 20.6 65.8 22.2',.3,.6),ptL('M33.4 44.2C40.2 42 45.8 38.6 50.8 35.8C54.6 33.8 58.8 32.4 62.8 31.8',.8,.95)]);
  }
  /* the tiara rides on the hair: raised as far as a tall crown of hair (an afro, curls) rises above the plain one */
  if(H===24){const c51=(()=>{for(let i=0;i<crown.length-1;i++){const [x0,y0]=crown[i],[x1,y1]=crown[i+1];if(x0<=51&&x1>=51)return y0+(y1-y0)*(51-x0)/((x1-x0)||1);}return 24.3;})(),up=Math.min(0,c51-24.3);
    const P=ptQ([43.2,28.8+up*.6],[51.2,21.4+up],[60.6,29.4+up*.6],11),hs=[1.6,2.6,1.8,3.6,5.2,3.6,1.8,2.6,1.6];
    const bd='M'+P.map(p=>cvF(p.x+p.ty*.55)+' '+cvF(p.y-p.tx*.55)).join('L')+'L'+P.slice().reverse().map(p=>cvF(p.x-p.ty*.55)+' '+cvF(p.y+p.tx*.55)).join('L')+'Z';
    let pk='',pe='',gm='';P.forEach((p,i)=>{if(i&&i<P.length-1)gm+=ptC(p.x,p.y,.34);if(!i||i===P.length-1)return;const h=hs[i-1],a=Math.atan2(-p.tx,p.ty)*180/Math.PI,x=p.x+p.ty*.4,y=p.y-p.tx*.4;
      pk+=ptLeaf(x,y,a,h,.5+h*.12);pe+=ptC(x+p.ty*h,y-p.tx*h,.42+h*.06);});
    lay.push(ptK(pk),ptL(pk,.3,.8),ptK(bd),ptL(bd,.3,.85),`<path class="F" d="${gm+pe}"/>`);
  }
  /* the African Kingdoms Pack's gele: a tall headtie, the cloth folded up and fanned in pleats above the crown */
  if(H===25){
    hat('M33.2 44C30.6 34 32 24 38.6 18.4C42 12 47.6 6.6 55 5.4C60.6 4.6 64.4 7.4 64 11.6C67.8 12.2 69.4 15.6 67.6 18.8C65.6 22.4 63.6 26.6 63 31.6C58.6 32.4 54.4 34 50.4 36C45.6 38.6 40 42 33.2 44Z',
      [ptCut([[36,40.6,39.6,24,52,8.4],[40.4,38.6,46,22,58.6,7.2],[45.4,36.6,52.4,22,63.2,11.4],[50.4,35.4,57.4,24.6,66.4,17]],.55,.7),ptCut([[35,34,38.6,22.6,47,13]],.4,.5),
       ptL('M55 5.4C60.6 4.6 64.4 7.4 64 11.6M64 11.6C67.8 12.2 69.4 15.6 67.6 18.8',.45,.85),ptL('M33.2 44C40 42 45.6 38.6 50.4 36C54.4 34 58.6 32.4 63 31.6',.8,.95)]);
  }
  if(px)ptHook('w',px);
  const o={lay:lay.join(''),s:PT_HAT_S[H]||1,f:L.f===1?1:0,d,h,list:lay};
  if(PT_BUSTS.size>600)PT_BUSTS.clear();
  PT_BUSTS.set(key,o);return o;
}

/* ── the medallion: cvMed with a look (o.look), and the head of government's ring (o.ring) and ink (o.ink) ── */
/* what a medallion knows of its nation beyond the look: o.fl its flag (the flag lapel pin), o.mp its name (the Microprint
   ring). Hologram ink is a gradient (each medallion its own, as ids must be), drifting unless motion is reduced */
let ptSeq=0;
const ptMotion=()=>{try{return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function ptPinFlag(f,mir){let s='';try{s=flagSVG(f,'');}catch(e){return '';}if(!s)return '';
  s=s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
  const g=`<image x="52.4" y="70.6" width="5.4" height="3.6" preserveAspectRatio="none" href="data:image/svg+xml,${encodeURIComponent(s)}"/><path class="n" d="M52.4 70.6h5.4v3.6h-5.4Z" stroke-width=".34" stroke-opacity=".95" fill="none"/>`;
  return mir?`<g transform="matrix(-1 0 0 1 110.2 0)">${g}</g>`:g;}
function ptMicro(name){const id='ptm'+(++ptSeq),w=String(name||'').replace(/\s+/g,' ').trim().toUpperCase().slice(0,40)||'EDICTUM';let s='';while(s.length<118)s+=w+' · ';
  return `<svg class="pt-mp" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><path id="${id}" d="M50 8.5a41.5 41.5 0 1 1 -.01 0"/></defs><text font-size="3.2" font-family="Inter,system-ui,sans-serif" font-weight="600"><textPath href="#${id}" textLength="259" lengthAdjust="spacingAndGlyphs">${esc(s)}</textPath></text></svg>`;}
function ptMedHTML(o){
  cvMasks();ptMasks();
  const b=ptBust(o.seed,o.look,!!o.old),L=o.look||{},lay=b.lay+(L.x===13&&o.fl?ptPinFlag(o.fl,b.f):''),body=b.s!==1?`<g transform="translate(50 92) scale(${b.s}) translate(-50 -92)">${lay}</g>`:lay;
  const holo=typeof o.ink==='string'&&o.ink.includes('--pti-holo');let defs='',sty='';
  if(holo){const id='pth'+(++ptSeq);sty=` style="--hg:url(#${id})"`;
    defs=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="18" y1="18" x2="82" y2="86" spreadMethod="reflect">${['1','2','3','4','1'].map((v,i)=>`<stop offset="${i/4}" style="stop-color:var(--pth${v})"/>`).join('')}${ptMotion()?'<animateTransform attributeName="gradientTransform" type="translate" values="0 0;32 34;0 0" dur="10s" repeatCount="indefinite"/>':''}</linearGradient></defs>`;}
  return `<span class="cv-med${o.cls?' '+o.cls:''}${o.ring?' cv-rg'+o.ring:''}${holo?' pt-holo':''}"${o.ink?` style="--pc:${o.ink};color:${o.ink}"`:''} aria-hidden="true"><span class="cv-bw"><svg viewBox="13.6 13.6 72.8 72.8" focusable="false"${sty}>${defs}${b.f?'<g transform="matrix(-1 0 0 1 100 0)">':''}<g transform="matrix(1.08 0 0 1.08 -4 -4.64)">${body}</g>${b.f?'</g>':''}</svg></span>${o.ring===7?ptMicro(o.mp):''}${o.plot?CV_SEAL:''}</span>`;
}
cvMed=(f=>function(o){return o&&!o.vac&&o.look?ptMedHTML(o):f.apply(this,arguments);})(cvMed);
function ptWave(m,R,a,N){let d='';for(const ph of [0,2.0944,4.1888]){for(let i=0;i<=N;i++){const t=i/N*6.28319,r=R+a*Math.sin(m*t+ph);d+=(i?'L':'M')+cvF(50+r*Math.cos(t))+' '+cvF(50+r*Math.sin(t));}d+='Z';}return d;}
/* the rings a head of government may choose, as mask images like cvMasks' own */
let ptMasksOn=false;
function ptMasks(){
  if(ptMasksOn&&document.getElementById('pt-masks'))return;ptMasksOn=true;
  if(typeof document==='undefined'||!document.head||document.getElementById('pt-masks'))return;
  const url=svg=>`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+svg+'</svg>')}")`;
  const C=(r,w,x)=>`<circle cx="50" cy="50" r="${r}" fill="none" stroke="#000" stroke-width="${w}"${x||''}/>`;
  let lv='';for(const side of [-1,1])for(let i=0;i<12;i++){const t=(90-side*(10+i*13.2))*Math.PI/180,x=50+43*Math.cos(t),y=50+43*Math.sin(t),tx=side>0?Math.sin(t):-Math.sin(t),ty=side>0?-Math.cos(t):Math.cos(t),ang=Math.atan2(ty,tx)*180/Math.PI;lv+=ptLeaf(x,y,ang-32,5.4,1.55)+ptLeaf(x,y,ang+32,5.4,1.55);}
  let bd='';for(let i=0;i<48;i++){const t=i/48*6.28319;bd+=ptC(50+43.4*Math.cos(t),50+43.4*Math.sin(t),1.55);}
  const R={1:C(48.7,1.3)+`<path d="${ptWave(24,42.9,3.9,192)}" fill="none" stroke="#000" stroke-width=".6" stroke-linejoin="round"/>`+C(38.4,.84)+C(36.4,1.2),
    2:C(48.7,1.2)+C(43,.6)+`<path d="${lv}" fill="#000"/><path d="M46.6 92.6Q50 90.6 53.4 92.6M50 91.2l-2.4 5M50 91.2l2.4 5" fill="none" stroke="#000" stroke-width="1"/>`+C(38.4,1.2)+C(36.4,1.2),
    3:C(48.7,1.5)+`<path d="${bd}" fill="#000"/>`+C(39.2,.6)+C(37.6,.6)+C(36.4,1.2),
    4:C(48.7,1.5)+C(46.6,.5)+C(40.4,.5)+C(38.4,1.6)+C(36.4,1.2),
    /* the Mayan Pack's: a band of stepped frets, each a flight of steps and a hook, on a base line */
    5:C(48.7,1.4)+C(47.3,.5)+`<path d="${(()=>{let d='';const N=16,sp=6.28319/N;for(let i=0;i<N;i++){const P=(u,v)=>{const a=i*sp+u*sp,r=39.6+v*6.6;return cvF(50+r*Math.cos(a))+' '+cvF(50+r*Math.sin(a));};
      d+='M'+[[0,0],[0,.3],[.18,.3],[.18,.6],[.36,.6],[.36,.96],[.95,.96],[.95,.14],[.56,.14],[.56,.64],[.76,.64]].map(([u,v])=>P(u,v)).join('L');}return d;})()}" fill="none" stroke="#000" stroke-width="1.05"/>`+C(39.6,.9)+C(36.4,1.2),
    /* the other packs' rings. Keystone (the Founder's Package): an arch of dressed stones round the portrait, a keystone at
       the top; Microprint (the Identity Card Pack): fine rules for the nation's name in tiny letters (ptMicro, per
       medallion); Acanthus (the Central Bank Pack): a scroll of acanthus leaves, as on a banknote's border; Compass (the
       Cartographer's Pack): a compass card's ticks, with the north point at the top */
    6:C(48.7,1.3)+C(46.9,.7)+C(40.4,.7)+`<path d="${(()=>{const P=(a,r)=>cvF(50+r*Math.cos(a*Math.PI/180))+' '+cvF(50+r*Math.sin(a*Math.PI/180));let d='';
      for(let i=0;i<24;i++){const a=-82.5+i*15;if(i===0||a>=262)continue;d+=`M${P(a,40.4)}L${P(a,46.9)}`;}return d;})()}" fill="none" stroke="#000" stroke-width=".75"/>`
      +`<path d="${(()=>{const P=(a,r)=>cvF(50+r*Math.cos(a*Math.PI/180))+' '+cvF(50+r*Math.sin(a*Math.PI/180));return `M${P(-99.5,49.6)}L${P(-80.5,49.6)}L${P(-83.4,38.6)}L${P(-96.6,38.6)}ZM${P(-96.8,48.2)}L${P(-95,39.8)}L${P(-85,39.8)}L${P(-83.2,48.2)}ZM${P(-90,46.4)}L${P(-92.2,44)}L${P(-90,41.6)}L${P(-87.8,44)}Z`;})()}" fill="#000" fill-rule="evenodd"/>`+C(38.4,.6)+C(36.4,1.2),
    7:C(48.7,1.3)+C(46.4,.45)+C(39.8,.45)+C(38.4,.9)+C(36.4,1.2),
    8:C(48.7,1.2)+C(47.4,.45)+`<path d="${(()=>{const N=12;let d='';for(let i=0;i<=N*20;i++){const t=i/(N*20)*6.28319,r=43+2.1*Math.sin(N*t);d+=(i?'L':'M')+cvF(50+r*Math.cos(t))+' '+cvF(50+r*Math.sin(t));}return d+'Z';})()}" fill="none" stroke="#000" stroke-width=".8"/>`
      +`<path d="${(()=>{const N=12;let d='';for(let k=0;k<2*N;k++){const t=(Math.PI/2+k*Math.PI)/N,out=k%2===0,r=43+(out?2.1:-2.1),x=50+r*Math.cos(t),y=50+r*Math.sin(t),tg=t*180/Math.PI+90,tilt=out?28:-28;
        d+=ptLeaf(x,y,tg+tilt,6.4,1.95)+ptLeaf(x,y,tg+tilt*2.2,4.3,1.35)+ptLeaf(x,y,tg-180-tilt*.6,3.3,1.1)+`M${cvF(x)} ${cvF(y)}m-1.05 0a1.05 1.05 0 1 0 2.1 0a1.05 1.05 0 1 0 -2.1 0Z`;}return d;})()}" fill="#000"/>`+C(38.6,.45)+C(36.4,1.2),
    9:C(48.7,1.4)+C(46.8,.45)+C(40.6,.45)+`<path d="${(()=>{let d='';for(let i=0;i<64;i++){if(i%16===0)continue;const a=i/64*6.28319,r0=i%8===0?42.2:i%4===0?43.6:45;d+=`M${cvF(50+r0*Math.cos(a))} ${cvF(50+r0*Math.sin(a))}L${cvF(50+46.8*Math.cos(a))} ${cvF(50+46.8*Math.sin(a))}`;}return d;})()}" fill="none" stroke="#000" stroke-width=".42"/>`
      +`<path d="${(()=>{const P=(a,r)=>cvF(50+r*Math.cos(a*Math.PI/180))+' '+cvF(50+r*Math.sin(a*Math.PI/180));let d='';for(const [a,tip,w] of [[-90,49.8,5],[0,47.8,3.8],[90,47.8,3.8],[180,47.8,3.8]]){const base=a===-90?39:40;d+=`M${P(a,tip)}L${P(a-w,43.4)}L${P(a,base)}Z`;}return d;})()}" fill="#000"/>`
      +`<path d="${(()=>{const P=(a,r)=>cvF(50+r*Math.cos(a*Math.PI/180))+' '+cvF(50+r*Math.sin(a*Math.PI/180));let d='';for(const [a,tip,w] of [[-90,49.8,5],[0,47.8,3.8],[90,47.8,3.8],[180,47.8,3.8]]){const base=a===-90?39:40;d+=`M${P(a,tip)}L${P(a+w,43.4)}L${P(a,base)}Z`;}return d;})()}" fill="none" stroke="#000" stroke-width=".5" stroke-linejoin="round"/>`+C(38.4,1.1)+C(36.4,1.2),
    /* the African Kingdoms Pack's: a band of rosettes, four-petalled as on the Benin plaques, between two rules */
    10:C(48.7,1.4)+C(47.2,.45)+`<path d="${(()=>{let d='';for(let i=0;i<20;i++){const a=i/20*6.28319,x=50+43.4*Math.cos(a),y=50+43.4*Math.sin(a);for(let j=0;j<4;j++){const b=a+j*1.5708,px=x+1.55*Math.cos(b),py=y+1.55*Math.sin(b);d+=`M${cvF(px-1.05)} ${cvF(py)}a1.05 1.05 0 1 0 2.1 0a1.05 1.05 0 1 0 -2.1 0Z`;}}return d;})()}" fill="#000"/>`+C(39.6,.45)+C(38.2,1.1)+C(36.4,1.2)};
  const mk=(sel,u)=>`${sel}{-webkit-mask:${u} center/100% 100% no-repeat;mask:${u} center/100% 100% no-repeat}`;
  document.head.insertAdjacentHTML('beforeend',`<style id="pt-masks">${Object.keys(R).map(k=>mk('.cv-med.cv-rg'+k+'::after',url(R[k]))).join('')}</style>`);
}

/* ── whose face: the head of government and the ministers, as cvMed options ── */
function ptLeadSeed(n){const r=n&&n.rpt;return r&&typeof r.s==='string'&&r.s?r.s:(n&&n.ruler?'ruler:'+n.ruler:'leader:'+((n&&(n.seed||n.name))||''));}
function ptFlagInk(n){let c=[];try{c=ppFlagCols(n);}catch(e){}const pick=c.find(h=>{const l=cuLum(h);return l>.03&&l<.6;})||c[0]||'#7c5e20';return `color-mix(in srgb,${pick} 72%,var(--ink))`;}
/* the nation's flag and name, for a flag lapel pin and the Microprint ring */
function ptNat(n){return n&&typeof n==='object'?{fl:n.flag||null,mp:n.name||''}:{};}
/* try: the editor's draft, where a Shop ink not yet held may be tried on */
function ptInk(n,i,tryOn){i=i===undefined?n&&n.rpt&&n.rpt.i:i;if(!i||i==='gold')return null;if(i==='flag')return ptFlagInk(n);if(!tryOn&&PT_SHOP['i'+i]&&!ptHas(n,'i'+i))return null;const v=PT_INKS.find(x=>x[0]===i);return v?v[2]:null;}
/* o: cvMed's own options; o.big shows the leader's chosen ring (the small medallions keep their small ring) */
function ptLead(n,o){
  o=o||{};const r=(n&&n.rpt)||{},L=ptKeep(n,r.l||{});let age=50;try{if(n&&!n.npc)age=leaderAge(n);}catch(e){}
  const x=Object.assign({seed:ptLeadSeed(n),look:L,old:ptOld(L,age)},ptNat(n),o),ink=ptInk(n);if(ink&&!o.ink)x.ink=ink;if(o.big&&ptRingOk(n,r.r))x.ring=r.r;delete x.big;return x;
}
function ptMinLook(n,pf,m){const c=n&&n.cpt&&n.cpt[pf],own=c&&m&&c.n===m.nm?c.l:null,code=ptCodeOf(n);return ptKeep(n,Object.assign({},code?code[2]:{},own||{}));}
function ptMin(n,pf,m,now,o){const L=ptMinLook(n,pf,m);let age=45;try{age=cvMinAge(m,now||Date.now());}catch(e){}return Object.assign({seed:m.nm,look:L,old:ptOld(L,age)},ptNat(n),o||{});}
/* a candidate for a post wears the dress code */
function ptCand(n,x,age,o){const code=ptCodeOf(n),L=code?Object.assign({},code[2]):{};return Object.assign({seed:x.nm,look:L,old:ptOld(L,age)},ptNat(n),o||{});}
const ptNick=n=>{const k=n&&!n.npc&&n.rpt&&n.rpt.k;return k&&PT_NICK_BY[k]?PT_NICK_BY[k][1]:'';};
/* where someone was born: one of the nation's towns, picked by their face's seed (kept once the leader sits) */
function ptBorn(n,seed){const c=[n&&n.capital].concat(((n&&n.cities)||[]).map(c=>c&&c.nm)).filter(Boolean);return c.length?c[hash(String(seed)+':born')%c.length]:'';}
/* the line under the leader's name, from the records */
function ptCaption(n){
  if(!n||n.npc)return '';const r=n.rpt||{},parts=[];
  if(r.f&&PF[r.f])parts.push('Formerly '+PF[r.f][2]);
  const b=r.b||ptBorn(n,ptLeadSeed(n));if(b)parts.push((parts.length?'born in ':'Born in ')+b);
  const t=typeof n.lt==='number'&&n.lt>0?n.lt:0;if(t)parts.push('in office since '+fmtDate(t));
  return cap1(parts.join(' · '));
}
/* a past leader's portrait on their last day, for n.cuS (and its check) */
function ptSnap(n){const r=(n&&n.rpt)||{},o={s:ptLeadSeed(n)};let age=50;try{age=leaderAge(n);}catch(e){}
  const l=ptLookNorm(r.l);if(l)o.l=l;if(r.i)o.i=r.i;if(r.r)o.r=r.r;if(r.k)o.k=r.k;if(ptOld(r.l,age))o.o=1;return o;}
function ptSnapNorm(p){
  if(!p||typeof p!=='object'||typeof p.s!=='string'||!p.s||p.s.length>90)return null;const o={s:p.s},l=ptLookNorm(p.l);if(l)o.l=l;
  if(PT_INKS.some(x=>x[0]===p.i)&&p.i!=='gold')o.i=p.i;if(Number.isInteger(p.r)&&p.r>0&&p.r<PT_RING_N.length)o.r=p.r;if(PT_NICK_BY[p.k])o.k=p.k;if(p.o===1)o.o=1;return o;
}

/* the Museum's former leaders (n.cuS): each as they looked on their last day in office, else as their name draws them */
function ptFormerHTML(x){
  const n=x&&x.n,past=n&&!n.npc&&Array.isArray(n.cuS)?n.cuS:[];if(!past.length)return '';
  return `<section class="section"><h2 class="h2">Former leaders</h2><p class="hint">As they looked on their last day in office.</p><div class="pt-former">${past.slice().reverse().map(e=>{
    const p=ptSnapNorm(e.p),nk=p&&p.k&&PT_NICK_BY[p.k]?PT_NICK_BY[p.k][1]:'',ink=p?ptInk(n,p.i):null,o={seed:p?p.s:e.r?'ruler:'+e.r:'leader:'+(n.seed||n.name),look:ptKeep(n,(p&&p.l)||{}),old:!!(p&&p.o),cls:'cv-med-l',...ptNat(n)};
    if(ink)o.ink=ink;if(p&&ptRingOk(n,p.r))o.ring=p.r;
    return `<figure style="--pc:${ink||'var(--cv-lead)'}">${cvMed(o)}<figcaption><b>${esc([e.l,e.r].filter(Boolean).join(' ')||'A leader whose name is not on record')}${nk?` <i>${esc(nk)}</i>`:''}</b>${muDateS(e.a)} – ${muDateS(e.b)}</figcaption></figure>`;}).join('')}</div></section>`;
}
/* for the tests (EDICTUM_PROBE's PT) */
function ptProbe(){return {toasts:()=>[TOASTQ.cur].concat(TOASTQ.q).filter(Boolean).map(x=>x.m),ptIsMy,ptMyOf,ptMyList,cxMayorMed,cxCityExtras,cvBust,cvMed,succeed,cabOf,cuOf,cuNoteSVG,leaderAge,PT,PT_ROWS,PT_LOCK,PT_CODES,PT_NICKS,PT_ISSUES,ptBust,ptBase,ptLead,ptMin,ptMinLook,ptCand,ptCaption,ptCommit,ptLookNorm,ptSnap,ptSnapNorm,ptLeadSeed,ptHas,ptInk,ptSilhouette,ptBustArt,ptFormerHTML,ptCzSec,ptOld};}

/* ── the banknote's engraving of a sitter with a look: the bust hatched, the silver hair crossed lightly, the cuts
   printed as ink lines (like cuBustArt's), paper-coloured pieces (ermine, a star) left unprinted ── */
function ptBustArt(id,b,ink,cx,top,s,m,grey){
  const inner=b.s!==1?[`<g transform="translate(50 92) scale(${b.s}) translate(-50 -92)">`,'</g>']:['',''];
  const body=(b.list||[]).map(x=>/^<path class="[kg]"/.test(x)?x.replace(/class="[kg]"/,'fill="#fff"'):/^<path class="F"/.test(x)?x.replace('class="F"','fill="#000"'):'').join('');
  const hair=`<path d="${b.h}" fill="#fff"/>`+(b.list||[]).slice(1).map(x=>/^<path class="k"/.test(x)?x.replace('class="k"','fill="#000"'):/^<path class="g"/.test(x)?x.replace('class="g"','fill="#fff"'):/^<path class="F"/.test(x)?x.replace('class="F"','fill="#000"'):'').join('');
  const lines=(b.list||[]).map(x=>/^<path class="l"/.test(x)?x.replace('class="l"',`fill="none" stroke="${ink}" stroke-linecap="round"`):/^<path class="f"/.test(x)?x.replace(/ fill-opacity="[^"]*"/,'').replace('class="f"',`fill="${ink}" fill-opacity=".45"`):'').join('');
  const edge=(b.list||[]).filter(x=>/^<path class="k"/.test(x)).map(x=>x.replace('class="k"',`fill="none" stroke="${ink}" stroke-width=".55" stroke-opacity=".8" stroke-linejoin="round"`)).join('');
  return `<g transform="translate(${cuR2(cx)} ${cuR2(top)}) scale(${cuR2(m*s)} ${cuR2(s)}) translate(-48 -21)">`
    +cuEngrave(id+'b',inner[0]+body+inner[1],ink,[0,0,100,104],{ang:-28,gap:1.2,w:.46,lit:'r',fade:.22,tint:.12})
    +cuEngrave(id+'h',inner[0]+hair+inner[1],ink,[0,0,100,104],grey?{ang:58,gap:1.8,w:.34,tint:.04,lit:'r',fade:.5}:{ang:58,gap:1,w:.5,tint:.3,cross:1,lit:'r',fade:.55})
    +`${inner[0]}${edge}${lines}${inner[1]}</g>`;
}
/* what a note prints: the look without its skin colour, as a note is engraved in one ink (null when nothing is left) */
function ptPrint(look){const L=ptLookNorm(look);if(!L||L.s==null)return L;const o=Object.assign({},L);delete o.s;return Object.keys(o).length?o:null;}
cuBustArt=(f=>function(id,seed,ink,cx,top,s,m,old,look){
  const L=ptPrint(look);if(!L)return f.call(this,id,seed,ink,cx,top,s,m,old);
  const b=ptBust(seed,L,!!old);return ptBustArt(id,b,ink,cx,top,s,m,!!old||L.h===6);
})(cuBustArt);
/* the plain silhouette (a thumbnail note, the watermark): the bust's ink and silver shapes in one colour */
function ptSilhouette(sub,fill,op){
  const L=ptPrint(sub&&sub.look);if(!L)return `<path d="${cvBust(sub.seed).d}" fill="${fill}"${op?` opacity="${op}"`:''}/>`;
  const b=ptBust(sub.seed,L,!!sub.old),sh=b.list.filter(x=>/^<path class="[kg]"/.test(x)).map(x=>x.replace(/class="[kg]"/,`fill="${fill}"`)).join('');
  return `<g${op?` opacity="${op}"`:''}>${b.s!==1?`<g transform="translate(50 92) scale(${b.s}) translate(-50 -92)">${sh}</g>`:sh}</g>`;
}

/* ── the record: checked at every load ── */
NORM_HOOKS.push((n,d)=>{
  delete n.rpt;delete n.cpt;delete n.cdc;delete n.ptu;delete n.ptz;
  const r=d&&d.rpt;
  if(r&&typeof r==='object'&&!Array.isArray(r)){
    const o={};if(typeof r.s==='string'&&r.s&&r.s.length<=90)o.s=r.s;const l=ptLookNorm(r.l);if(l)o.l=l;
    if(PT_INKS.some(x=>x[0]===r.i)&&r.i!=='gold')o.i=r.i;if(Number.isInteger(r.r)&&r.r>0&&r.r<PT_RING_N.length)o.r=r.r;
    if(PT_NICK_BY[r.k])o.k=r.k;if(PF_KEYS.includes(r.f))o.f=r.f;if(typeof r.b==='string'&&r.b.trim()&&r.b.length<=40)o.b=r.b.trim();
    if(Object.keys(o).length)n.rpt=o;
  }
  const c=d&&d.cpt;
  if(c&&typeof c==='object'&&!Array.isArray(c)){const o={};for(const pf of PF_KEYS){const v=c[pf],l=v&&ptLookNorm(v.l);if(l&&typeof v.n==='string'&&v.n&&v.n.length<=40)o[pf]={n:v.n,l};}if(Object.keys(o).length)n.cpt=o;}
  if(d&&PT_CODES.some(x=>x[0]===d.cdc))n.cdc=d.cdc;
  if(d&&Array.isArray(d.ptu)){const a=[...new Set(d.ptu.filter(k=>typeof k==='string'&&Object.hasOwn(PT_LOCK,k)))];if(a.length)n.ptu=a;}
  const z=d&&d.ptz;
  if(z&&typeof z==='object'&&Number.isFinite(z.t)){const q={t:z.t,k:Array.isArray(z.k)?[...new Set(z.k.filter(k=>PT_NICK_BY[k]))]:[]};for(const k of ['b','c','p','s','x','w','g'])q[k]=Number.isFinite(z[k])?Math.max(0,z[k]):0;n.ptz=q;}
});

/* ── at every commit: a renamed leader keeps the face; a new one starts afresh (a minister who takes over keeps
   theirs), and the one who left keeps their portrait in the Museum; looks of ministers who left are dropped; pieces
   and nicknames are earned ── */
function ptTermStart(n){return typeof n.lt==='number'&&n.lt>0?n.lt:(n.founded||0);}
function ptCommit(n,old,now){
  const out=[];if(!old||!n||n.npc||!n.name)return out;
  const renamed=(old.ruler||'')!==(n.ruler||''),fresh=renamed&&typeof n.lt==='number'&&n.lt!==old.lt;
  if(fresh){
    /* the Museum keeps the one who left (the banknotes' hook has just filed them in n.cuS) */
    const S2=n.cuS,e=Array.isArray(S2)&&S2[S2.length-1];if(e&&e.b===n.lt&&!e.p){n.cuS=S2.slice(0,-1).concat(Object.assign({},e,{p:ptSnap(old)}));}
    const oc=cabOf(old),pf=PF_KEYS.find(p=>oc[p]&&oc[p].nm===n.ruler),r={};
    if(pf){r.s=oc[pf].nm;r.f=pf;const l=ptLookNorm(ptMinLook(old,pf,oc[pf]));if(l)r.l=l;}
    r.b=ptBorn(n,r.s||ptLeadSeed(n));n.rpt=r;
  }
  else if(renamed&&!(n.rpt&&n.rpt.s))n.rpt=Object.assign({},n.rpt||{},{s:ptLeadSeed(old)});
  /* a minister's own look goes with them */
  if(n.cpt){const cab=cabOf(n),c={};for(const pf of Object.keys(n.cpt))if(cab[pf]&&cab[pf].nm===n.cpt[pf].n)c[pf]=n.cpt[pf];
    if(Object.keys(c).length!==Object.keys(n.cpt).length){if(Object.keys(c).length)n.cpt=c;else delete n.cpt;}}
  /* pieces earned in play */
  const got=Object.keys(PT_LOCK).filter(id=>!ptHas(n,id)&&(()=>{try{return PT_LOCK[id][1](n);}catch(e){return false;}})());
  if(got.length){n.ptu=[...new Set([...(n.ptu||[]),...got])];
    out.push({m:`New for your portraits: ${list(got.map(ptPieceName).map(s=>'the '+s))}. ${got.length===1?'It is':'They are'} ready to wear in Customise › Portraits.`,links:got.slice(0,3).map(id=>({kind:'portrait',id}))});}
  /* the leader's term, and the nicknames it has earned */
  const t=ptTermStart(n);let z=n.ptz;
  if(!z||z.t!==t)z={t,b:tallyOf(n,'build'),c:tallyOf(n,'conq'),p:tallyOf(n,'log:peace'),s:tallyOf(n,'log:sack'),x:tallyOf(n,'exp'),w:tallyOf(n,'log:war'),g:ptGolds(n),k:[]};
  const days=Math.max(0,(now-t)/DAY),newK=PT_NICKS.filter(([k,,,ok])=>!z.k.includes(k)&&(()=>{try{return ok(n,z,days);}catch(e){return false;}})()).map(x=>x[0]);
  if(newK.length)z=Object.assign({},z,{k:z.k.concat(newK)});
  if(z!==n.ptz)n.ptz=z;
  if(newK.length&&n.ruler)out.push({m:`${n.leader||'Leader'} ${n.ruler} has earned ${newK.length===1?'a nickname':'nicknames'}: ${list(newK.map(k=>'“'+PT_NICK_BY[k][1]+'”'))}. Wear ${newK.length===1?'it':'one'} in Customise › Portraits.`,links:[{kind:'portrait',id:'nick'}]});
  return out;
}
COMMIT_HOOKS.push((n,old,now)=>{try{return ptCommit(n,old,now);}catch(e){console.warn('portraits',e);return [];}});
rewardInfo=(f=>function(kind,id){
  if(kind==='portrait')return {kind,id,label:id==='nick'?'Choose a nickname':cap1(ptPieceName(String(id))),page:'customise',href:'#customise/portraits'};
  return f.apply(this,arguments);})(rewardInfo);
/* a portrait piece in toasts and the bell: words for it (the way to it in Customise › Portraits, its row or its ink, is unlockTarget's) */
achUnlockWords=(f=>u=>{const U=UNLOCKS[u];return U&&U.k==='portrait'?`the ${U.n} for your portraits`:f(u);})(achUnlockWords);

/* ── the court painter's edict (PT_ISSUES): what each answer does to the portraits ── */
geoAfter=(f=>function(n,opt,ent,now,prior){
  const notes=f.apply(this,arguments)||[],v=opt&&opt.e&&opt.e.pt;
  if(!n||n.npc||![1,2,3].includes(v))return notes;
  try{
    if(v===2){const r=Object.assign({},n.rpt||{});r.l=Object.assign({},r.l||{},{w:1,d:7});r.r=2;n.rpt=r;n.ptu=[...new Set([...(n.ptu||[]),'w1','d7','r2'])];
      notes.push(['Portrait','The official portrait wears a laurel wreath and an ermine robe, in a laurel frame. All three are yours to wear from now on, in Customise › Portraits.']);}
    else if(v===1)notes.push(['Portrait',`The official portrait shows the ${n.leader||'leader'} as they are. Change it any time in Customise › Portraits.`]);
    else notes.push(['Portrait','The cabinet’s group portrait hangs in the National Gallery.']);
    n.log=n.log||[];n.log.unshift({t:now,k:v===3?'portraitc':'portrait',a:v===2?'emperor':''});n.log=n.log.slice(0,60);
  }catch(e){console.warn('portrait edict',e);}
  return notes;
})(geoAfter);
logLine=(f=>function(l,n,id){
  if(l&&l.k==='portrait')return `A new official portrait of the ${(n&&n.leader)||'leader'} was unveiled${l.a==='emperor'?', in a laurel wreath and an ermine robe':''}.`;
  if(l&&l.k==='portraitc')return 'The cabinet sat for a group portrait.';
  return f.apply(this,arguments);})(logLine);
DSP_LOG.portrait={sec:'culture',w:4,kick:'Arts',go:'nation',h:['New official portrait of the {L} of {N}','{CAP} unveils the {L}’s portrait','The {L} of {N} sits for posterity'],b:'The National Gallery in {CAP} has hung a new official portrait of the {L}. Critics praised the brushwork and the jawline, in that order.'};
DSP_LOG.portraitc={sec:'culture',w:3,kick:'Arts',go:'nation',h:['The cabinet of {N} sits for a group portrait','{N}’s ministers, framed'],b:'Every minister in {N} sat for the same painting this week. Gallery staff in {CAP} confirm that two of them asked to stand at the front.'};

/* ── Customise › Portraits: who, the medallion at its sizes, a stepper for each part, the head of government's ink,
   ring and nickname, and the cabinet's dress code. Changes are a draft (PT.dr, by sitter) until saved ── */
const PT={who:'lead',dr:{}};
function ptSaved(n,who){
  if(who==='lead'){const r=n.rpt||{};return {l:Object.assign({},r.l||{}),i:r.i||'gold',r:r.r||0,k:r.k||''};}
  if(ptIsMy(who)){const q=ptMyOf(n,who);return {l:Object.assign({},q&&q.my.l||{})};}
  const m=cabOf(n)[who],c=n.cpt&&n.cpt[who];return {l:Object.assign({},m&&c&&c.n===m.nm?c.l:{})};
}
/* mayors sit for the editor too, by city: who is 'my-' and the city's id. The look lives on the mayor's own record
   (c.my.l), so it leaves office with them; the age is the one the city's page has always drawn them at */
const ptIsMy=who=>typeof who==='string'&&who.startsWith('my-');
function ptMyOf(n,who){if(!ptIsMy(who)||!n)return null;const id=who.slice(3),c=(Array.isArray(n.cities)?n.cities:[]).find(x=>x&&x.id===id),my=c&&cxCityExtras(c).my;return my?{c,my}:null;}
const ptMyAge=(c,my)=>38+hash(c.id+':'+my.nm)%30;
function ptMyList(n){return (Array.isArray(n&&n.cities)?n.cities:[]).filter(c=>c&&typeof c.id==='string'&&/^[\w-]{1,40}$/.test(c.id)&&cxCityExtras(c).my).map(c=>'my-'+c.id);}
const ptCur=(n,who)=>PT.dr[who]||ptSaved(n,who);
function ptSitter(n,who){if(ptIsMy(who)){const q=ptMyOf(n,who);if(q)return {seed:q.my.nm,age:ptMyAge(q.c,q.my),my:q.my,c:q.c};}const m=who==='lead'||ptIsMy(who)?null:cabOf(n)[who];return m?{seed:m.nm,age:cvMinAge(m,Date.now()),m}:{seed:ptLeadSeed(n),age:(()=>{try{return leaderAge(n);}catch(e){return 50;}})()};}
/* the look as shown: the dress code under a minister's own choices */
function ptShown(n,who,cur){if(who==='lead')return cur.l;const code=ptCodeOf(n);return Object.assign({},code?code[2]:{},cur.l);}
function ptLockedIn(n,who,cur){const L=ptShown(n,who,cur),ids=Object.keys(L).map(k=>k+L[k]).filter(id=>(PT_LOCK[id]||PT_SHOP[id])&&!ptHas(n,id));if(who==='lead'&&cur.r&&!ptHas(n,'r'+cur.r))ids.push('r'+cur.r);
  if(who==='lead'&&cur.i&&PT_SHOP['i'+cur.i]&&!ptHas(n,'i'+cur.i))ids.push('i'+cur.i);
  /* what the dress code brings is the code's business, not the minister's */
  if(who!=='lead'){const code=ptCodeOf(n);if(code)return ids.filter(id=>cur.l[id[0]]!=null&&cur.l[id[0]]===+id.slice(1));}return ids;}
function ptMed(n,who,cur,cls,big){
  const s=ptSitter(n,who),L=ptShown(n,who,cur),o={seed:s.seed,look:L,old:ptOld(L,s.age),cls,...ptNat(n)};
  if(who==='lead'){const ink=ptInk(n,cur.i,1);if(ink)o.ink=ink;if(big&&cur.r)o.ring=cur.r;}
  else if(ptIsMy(who))o.ink='var(--accent)';
  return cvMed(o);
}
/* the hair that covers the ear (and so an earring): long, the powdered wig, the bob, long waves */
const PT_EAR_HID=[2,6,13,17];
function ptLockWords(id){const l=PT_LOCK[id];return l?l[0]:PT_SHOP[id]?'Part of '+ptPackFrom(ptPackOf(id))+' in the Shop':'';}
/* Shop pieces being tried on, by pack: "the Tricorne (from the Age of Sail Pack)" and a button to each pack */
function ptShopWarn(ids){const by=new Map();for(const id of ids){const p=ptPackOf(id);if(!by.has(p))by.set(p,[]);by.get(p).push(id);}
  const one=by.size===1,[p0]=by.keys(),what=list([...by].map(([p,a])=>list(a.map(id=>'the '+ptPieceName(id)))+(one?'':' (from '+ptPackFrom(p)+')')));
  return `<p class="pt-warn pt-warn-s">${one?'From '+esc(ptPackFrom(p0))+' in the Shop':'From the Shop'}: ${esc(what)}. You are trying ${ids.length===1?'it':'them'} on; saving needs ${one?'the pack':'the packs'}. ${[...by.keys()].map((p,i)=>`<button type="button" class="linkish small"${i?'':' id="pt-shop"'} data-act="pt-shop" data-p="${p}">See ${esc(ptPackFrom(p))}</button>`).join(' ')}</p>`;}
/* the next piece in a row the player is offered, going d (1 or -1) from v */
function ptStepTo(n,k,v,d){const m=k==='r'?PT_RING_N.length:PT_ROW_BY[k][2].length;let x=v;for(let i=0;i<m;i++){x=(x+d+m)%m;if(ptOffered(n,k+x))return x;}return v;}
const ptLc=s=>s.charAt(0).toLowerCase()+s.slice(1);
function ptCzSec(n){
  if(CZ.sec!=='r')return czShell('r','pt-czsec','VI','Portraits');
  const cab=cabOf(n),who=PT.who=PT.who==='lead'||(!ptIsMy(PT.who)&&cab[PT.who])||ptMyOf(n,PT.who)?PT.who:'lead',cur=ptCur(n,who),s=ptSitter(n,who),L=ptShown(n,who,cur),base=ptBase(s.seed),code=ptCodeOf(n),dirty=!!PT.dr[who];
  const people=[['lead',n.leader||'Leader']].concat(PF_KEYS.map(pf=>[pf,cvDept(pf)]));
  const whoRow=`<div class="pt-who" role="group" aria-label="Whose portrait">${people.map(([k,l])=>{const m=k==='lead'?null:cab[k];if(k!=='lead'&&!m)return `<button type="button" class="pt-p" disabled style="--pc:var(--cv-${k})">${cvMed({cls:'cv-med-s',vac:1})}<span>${esc(l)}</span><small>Vacant</small></button>`;
    const c=ptCur(n,k);return `<button type="button" class="pt-p${k===who?' on':''}" id="pt-p-${k}" data-act="pt-who" data-v="${k}" aria-pressed="${k===who}" style="--pc:${k==='lead'?ptInk(n,c.i)||'var(--cv-lead)':'var(--cv-'+k+')'}">${ptMed(n,k,c,'cv-med-s')}<span>${esc(l)}</span>${PT.dr[k]?'<small class="pt-dot">Unsaved</small>':''}</button>`;}).join('')}</div>`;
  const my=ptIsMy(who)?s.my:null,mys=ptMyList(n);
  const myRow=mys.length?`<div class="pt-who pt-who-my" role="group" aria-label="Mayors"><span class="pt-who-h">Mayors</span>${mys.map(k=>{const q=ptMyOf(n,k),c=ptCur(n,k);
    return `<button type="button" class="pt-p${k===who?' on':''}" id="pt-p-${k}" data-act="pt-who" data-v="${k}" aria-pressed="${k===who}" style="--pc:var(--accent)">${ptMed(n,k,c,'cv-med-s')}<span>${esc(cityLabel(n,q.c))}</span>${PT.dr[k]?'<small class="pt-dot">Unsaved</small>':''}</button>`;}).join('')}</div>`
    :`<p class="hint pt-my-none">Your cities’ mayors sit here too, once a city has one. Appoint them on a city’s People tab.</p>`;
  const nm=who==='lead'?`${esc(n.leader||'Leader')}${n.ruler?' '+esc(n.ruler):''}`:esc((my||s.m).nm),nick=who==='lead'&&cur.k&&PT_NICK_BY[cur.k]?PT_NICK_BY[cur.k][1]:'';
  const pc=who==='lead'?ptInk(n,cur.i,1)||'var(--cv-lead)':my?'var(--accent)':'var(--cv-'+who+')',locked=ptLockedIn(n,who,cur),lkE=locked.filter(id=>!PT_SHOP[id]),lkS=locked.filter(id=>PT_SHOP[id]);
  const prev=`<div class="pt-prev" style="--pc:${pc}">${ptMed(n,who,cur,who==='lead'?'cv-med-l pt-big':'pt-big',1)}
    <p class="pt-pf">${who==='lead'?'Head of government':my?'Mayor of '+esc(cityLabel(n,s.c)):esc(PF[who][2])}</p><p class="pt-nm">${nm}${nick?` <em class="pt-nk">${esc(nick)}</em>`:''}</p>
    <p class="pt-cp">${who==='lead'?esc(ptCaption(n)):my?`Age ${s.age} · ${esc(CX_TRAITS[my.tr][0])} · in office since ${esc(cvDay(my.t))}`:`Age ${s.age}${s.m.t?' · in office since '+esc(cvDay(s.m.t)):''}`}</p>
    <div class="pt-sizes" aria-hidden="true">${ptMed(n,who,cur,'cv-med-m')}${ptMed(n,who,cur,'cv-med-s')}</div>
    ${lkE.length?`<p class="pt-warn">Not yet earned: ${esc(list(lkE.map(id=>'the '+ptPieceName(id)+' ('+ptLc(ptLockWords(id))+')')))}. You can try ${lkE.length===1?'it':'them'} on, and save once earned.</p>`:''}
    ${lkS.length?ptShopWarn(lkS):''}
    <div class="pt-acts"><button type="button" class="btn ghost small-btn" id="pt-rand" data-act="pt-rand">Draw again</button><button type="button" class="btn ghost small-btn" id="pt-reset" data-act="pt-reset">Back to original</button></div>
    <div class="pt-acts"><button type="button" class="btn" id="pt-save" data-act="pt-save"${!dirty||locked.length?' disabled':''}>Save portrait</button>${dirty?'<button type="button" class="linkish small" id="pt-undo" data-act="pt-undo">Discard changes</button>':''}</div></div>`;
  const rows=PT_ROWS.map(([k,label,names])=>{
    if(k==='s'){const v=L.s||0;
      return `<div class="pt-row"><span class="pt-rl" id="pt-l-s">${esc(label)}</span><div class="pt-sw" role="group" aria-labelledby="pt-l-s">${names.map((nm,i)=>`<button type="button" class="pt-ink pt-skin${i?'':' pt-eng'}" id="pt-s-${i}" data-act="pt-skin" data-v="${i}" aria-pressed="${v===i}" title="${esc(nm)}" aria-label="${esc(nm)}" style="--sw:${i?PT_SKIN[i][0]:pc}"></button>`).join('')}</div><p class="pt-note">${esc(names[v])}${v?'. Banknotes stay engraved in one ink.':': in one ink, like an engraving.'}</p></div>`;}
    const own=cur.l[k]!=null,byCode=!own&&who!=='lead'&&code&&code[2][k]!=null,v=L[k]!=null?L[k]:k==='h'?base.hair:k==='d'?base.col:0,drawn=!own&&!byCode&&(k==='h'||k==='d');
    const id=k+v,lock=PT_LOCK[id]&&!ptHas(n,id),shop=PT_SHOP[id]&&!ptHas(n,id);
    let note=lock?'Earned: '+ptLockWords(id)+'.':shop?ptLockWords(id)+': try it on here.':'';
    if(k==='g'){const on=[s.age>=62,s.age>=50,true,false][v];note=(note?note+' ':'')+`Age ${s.age}: ${on?'grey':'not grey'} with this setting.`;}
    if(k==='x'&&(v===3||v===7)){const hh=L.h!=null?L.h:base.hair;if(PT_EAR_HID.includes(hh))note='Hidden: the hair covers the ear.';}
    const shown=names.map((nm,i)=>i).filter(i=>i===v||ptOffered(n,k+i));
    const opts=shown.map(i=>`<option value="${i}"${i===v?' selected':''}>${esc(names[i])}${PT_LOCK[k+i]&&!ptHas(n,k+i)?' (earned in play)':PT_SHOP[k+i]&&!ptHas(n,k+i)?' ('+(PT_PACK_N[ptPackOf(k+i)]||'Shop')+')':''}</option>`).join('');
    return `<div class="pt-row"><span class="pt-rl" id="pt-l-${k}">${esc(label)}</span><div class="pt-step"><button type="button" class="pt-arw" id="pt-${k}-p" data-act="pt-step" data-k="${k}" data-d="-1" aria-label="Previous: ${esc(label.toLowerCase())}">‹</button><span class="pt-o"><output aria-labelledby="pt-l-${k}" aria-live="polite">${esc(names[v])}${drawn?'<span class="pt-tag">as drawn</span>':byCode?'<span class="pt-tag">dress code</span>':''}${lock?'<span class="pt-tag pt-earn">Earned</span>':shop?'<span class="pt-tag pt-earn">Shop</span>':''}</output><select class="pt-sel" id="pt-${k}-s" data-k="${k}" aria-label="${esc(label)}: all ${shown.length}">${opts}</select></span><button type="button" class="pt-arw" id="pt-${k}-n" data-act="pt-step" data-k="${k}" data-d="1" aria-label="Next: ${esc(label.toLowerCase())}">›</button></div>${note?`<p class="pt-note">${esc(note)}</p>`:''}</div>`;}).join('');
  let lead='';
  if(who==='lead'){
    const inkN=(PT_INKS.find(x=>x[0]===cur.i)||PT_INKS[0])[1],inkS=PT_SHOP['i'+cur.i]&&!ptHas(n,'i'+cur.i),rl=PT_LOCK['r'+cur.r]&&!ptHas(n,'r'+cur.r),rs=PT_SHOP['r'+cur.r]&&!ptHas(n,'r'+cur.r),z=n.ptz||{k:[]},earned=PT_NICKS.filter(x=>z.k.includes(x[0])),todo=PT_NICKS.filter(x=>!z.k.includes(x[0]));
    lead=`<div class="pt-row"><span class="pt-rl">Ink</span><div class="pt-sw" role="group" aria-label="Ink">${PT_INKS.filter(([k])=>k===cur.i||ptOffered(n,'i'+k)).map(([k,l,c])=>{const sl=PT_SHOP['i'+k]&&!ptHas(n,'i'+k),t=sl?l+', from '+ptPackFrom(ptPackOf('i'+k))+' in the Shop: try it on':l;return `<button type="button" class="pt-ink${k==='flag'?' pt-flag':''}${sl?' pt-ink-s':''}" id="pt-i-${k}" data-act="pt-ink" data-v="${k}" aria-pressed="${cur.i===k}" title="${esc(t)}" aria-label="${esc(t)}" style="--sw:${k==='flag'?ptFlagInk(n):c}"></button>`;}).join('')}</div><p class="pt-note">${esc(inkN)}${inkS?', from '+esc(ptPackFrom(ptPackOf('i'+cur.i)))+' in the Shop':''}. Ministers keep their department colours, which tell you the department.</p></div>
      <div class="pt-row"><span class="pt-rl" id="pt-l-r">Ring</span><div class="pt-step"><button type="button" class="pt-arw" id="pt-r-p" data-act="pt-ring" data-d="-1" aria-label="Previous ring">‹</button><output aria-labelledby="pt-l-r" aria-live="polite">${esc(PT_RING_N[cur.r])}${rl?'<span class="pt-tag pt-earn">Earned</span>':rs?'<span class="pt-tag pt-earn">Shop</span>':''}</output><button type="button" class="pt-arw" id="pt-r-n" data-act="pt-ring" data-d="1" aria-label="Next ring">›</button></div>${rl?`<p class="pt-note">Earned: ${esc(ptLockWords('r'+cur.r))}.</p>`:rs?`<p class="pt-note">${esc(ptLockWords('r'+cur.r))}: try it on here.</p>`:''}</div>
      <div class="pt-row pt-nicks"><span class="pt-rl">Nickname</span><div class="pt-nk-l" role="group" aria-label="Nickname"><button type="button" class="pt-nkb" id="pt-k-" data-act="pt-nick" data-v="" aria-pressed="${!cur.k}">None</button>${earned.map(([k,w])=>`<button type="button" class="pt-nkb" id="pt-k-${k}" data-act="pt-nick" data-v="${k}" aria-pressed="${cur.k===k}">${esc(w)}</button>`).join('')}</div>
        <p class="pt-note">${earned.length?'Earned by this leader in office.':'This leader has not earned a nickname yet.'}</p>${todo.length?`<details class="pt-note pt-todo"><summary>How nicknames are earned (${todo.length} still to earn)</summary><ul>${todo.map(([k,w,how])=>`<li><i>${esc(w)}</i>: ${esc(how.charAt(0).toLowerCase()+how.slice(1))}</li>`).join('')}</ul></details>`:''}</div>`;
  }
  const codes=`<div class="pt-code"><h3 class="pt-h3">Cabinet dress code</h3><p class="hint">One choice dresses every minister and mayor, and new ones arrive dressed to it. Their own choices still win. The head of government dresses apart.</p>
    <div class="pt-codes" role="group" aria-label="Dress code"><button type="button" class="pt-cd" id="pt-c-none" data-act="pt-code" data-v="" aria-pressed="${!code}">As drawn</button>${PT_CODES.map(([k,l,set])=>{const lk=ptCodeLocks(n,set);return `<button type="button" class="pt-cd" id="pt-c-${k}" data-act="pt-code" data-v="${k}" aria-pressed="${code&&code[0]===k}"${lk.length?` disabled aria-describedby="pt-c-${k}-w"`:''}>${esc(l)}</button>`;}).join('')}</div>
    <p class="pt-note">${code?esc(code[3]):'Every minister keeps the look drawn from their name.'}</p>
    ${PT_CODES.map(([k,l,set])=>{const lk=ptCodeLocks(n,set);return lk.length?`<p class="pt-note pt-cl" id="pt-c-${k}-w">${esc(l)} needs ${esc(list(lk.map(id=>'the '+ptPieceName(id)+' ('+ptLc(ptLockWords(id))+')')))}.</p>`:'';}).join('')}</div>`;
  return `<section class="cz-sec pt-czsec" id="cz-sec-r"><h2 class="fs-l"><span class="fs-n">VI</span>Portraits</h2>
    <p class="hint fs-hint">The faces of your government, as they hang on the Government page, in the Museum and on your banknotes, and your cities’ mayors, as they appear on each city’s page; visitors see them too. Everything stays in the engraved style, in one ink or with a skin colour; some pieces are earned in play. Click a part’s name to pick from the whole list.</p>
    ${whoRow}${myRow}<div class="pt-sheet">${prev}<div class="pt-rows">${rows}${lead}</div></div>${codes}</section>`;
}
CZ_SECS.push(['r','Portraits','portraits portrait face faces skin colour color hair hairstyle beard moustache hat crown wig dress leader minister cabinet mayor mayors city dress code nickname ink ring']);CZ_TABS.find(t=>t[0]==='id')[2].push('r');
CZ_SLUG.r='portraits';CZ_SEC_SUB.r='Faces of the leader, cabinet and mayors';
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{const h=base(now);if(!S.nation||typeof h!=='string'||h.includes('id="cz-sec-r"')||!h.includes('id="cz-dock"'))return h;
  const sec=ptCzSec(S.nation),j=h.indexOf('<section class="cz-sec" id="cz-sec-b"');return j>=0?h.slice(0,j)+sec+h.slice(j):h+sec;};}
/* the charter's "Customise your leader" opens the section on the head of government */
tutGo=(f=>function(v,b,to){if(to==='cz-sec-r')PT.who='lead';return f.apply(this,arguments);})(tutGo);
UX_SETTINGS.push({v:'focus:cz-sec-r',l:'Portraits of the government',g:'Design',words:'portrait face skin colour hair hairstyle beard moustache hat crown wig dress leader minister cabinet mayor dress code nickname ink ring',view:'customise',target:'#cz-sec-r'});
function ptDraft(n,who){if(!PT.dr[who]){const c=ptSaved(n,who);PT.dr[who]={l:Object.assign({},c.l),i:c.i,r:c.r,k:c.k};}return PT.dr[who];}
/* a draft back to what is saved is no longer a draft */
function ptTidy(n,who){const d=PT.dr[who];if(d&&JSON.stringify(ptLookNorm(d.l)||{})===JSON.stringify(ptLookNorm(ptSaved(n,who).l)||{})&&(who!=='lead'||(d.i===ptSaved(n,who).i&&d.r===ptSaved(n,who).r&&d.k===ptSaved(n,who).k)))delete PT.dr[who];}
function ptSave(){
  const n0=S.nation,who=PT.who,d=PT.dr[who];if(!n0||!d)return;
  if(ptLockedIn(n0,who,d).length){toast('Some of these pieces are not yet earned.');return;}
  const n=clone(n0);
  if(who==='lead'){const r=Object.assign({},n.rpt||{}),l=ptLookNorm(d.l);if(l)r.l=l;else delete r.l;
    if(d.i&&d.i!=='gold')r.i=d.i;else delete r.i;if(d.r)r.r=d.r;else delete r.r;if(d.k)r.k=d.k;else delete r.k;if(!r.b)r.b=ptBorn(n,ptLeadSeed(n));
    if(Object.keys(r).length)n.rpt=r;else delete n.rpt;}
  else if(ptIsMy(who)){const q=ptMyOf(n,who);if(!q||!q.c.my)return;const l=ptLookNorm(d.l);if(l)q.c.my.l=l;else delete q.c.my.l;}
  else{const m=cabOf(n)[who];if(!m)return;const c=Object.assign({},n.cpt||{}),l=ptLookNorm(d.l);if(l)c[who]={n:m.nm,l};else delete c[who];if(Object.keys(c).length)n.cpt=c;else delete n.cpt;}
  const myQ=ptMyOf(n,who);delete PT.dr[who];commit(n);render();
  toast(who==='lead'?`The portrait of the ${n.leader||'leader'} is saved. It shows on the Government page, in the Museum and on your banknotes.`:myQ?`${myQ.my.nm}’s portrait is saved. It shows on ${cityLabel(n,myQ.c)}’s page.`:`${cabOf(n)[who].nm}’s portrait is saved.`);
}
/* whether a save changed a portrait, for the desk's Studio task (stuSaved): the leader's, a minister's or a mayor's look, or
   the dress code. A face that came with someone else in the post is not one, nor is what the court painter's edict drew */
function ptDesigned(n,old){
  const J=l=>JSON.stringify(ptLookNorm(l)),lead=m=>{const r=m.rpt||{};return [J(r.l),r.i||'gold',r.r||0,r.k||''].join('|');},a=n.cpt||{},b=old.cpt||{};
  if((n.cdc||'')!==(old.cdc||''))return true;
  if((n.ruler||'')===(old.ruler||'')&&tallyOf(n,'log:portrait')===tallyOf(old,'log:portrait')&&lead(n)!==lead(old))return true;
  /* a minister's own look: only the editor writes one; one that is gone was put back, unless the minister went too */
  if(PF_KEYS.some(pf=>a[pf]?!b[pf]||a[pf].n!==b[pf].n||J(a[pf].l)!==J(b[pf].l):!!b[pf]&&(cabOf(n)[pf]||{}).nm===b[pf].n))return true;
  const was=new Map((old.cities||[]).map(c=>[c.id,c.my]));
  return (n.cities||[]).some(c=>{const m=c.my,o=was.get(c.id);return !!m&&!!o&&m.nm===o.nm&&m.t===o.t&&J(m.l)!==J(o.l);});
}
function ptSetPart(n,who,k,v){
  const row=PT_ROW_BY[k];if(!row||!Number.isInteger(v)||v<0||v>=row[2].length)return;
  const d=ptDraft(n,who),base=ptBase(ptSitter(n,who).seed);d.l[k]=v;
  if(who==='lead'&&!d.l[k]&&k!=='h'&&k!=='d')delete d.l[k];
  if(who==='lead'&&(k==='h'&&d.l.h===base.hair||k==='d'&&d.l.d===base.col))delete d.l[k];
  /* no dress code sets the skin, so "Engraved" is simply no choice */
  if(k==='s'&&!v)delete d.l.s;
  ptTidy(n,who);render();
}
function ptRandom(n,who){
  const r=Math.random,pick=k=>{const ok=PT_ROW_BY[k][2].map((_,i)=>i).filter(i=>ptHas(n,k+i));return ok[Math.floor(r()*ok.length)];};
  const L={h:pick('h'),d:pick('d')};if(r()<.5)L.n=1+Math.floor(r()*4);if(r()<.4)L.c=1+Math.floor(r()*3);if(r()<.3)L.b=1+Math.floor(r()*3);if(r()<.2)L.f=1;
  if(r()<.45)L.e=pick('e')||0;if(r()<.5)L.w=pick('w')||0;if(r()<.35)L.x=pick('x')||0;
  for(const k of Object.keys(L))if(!L[k]&&k!=='h'&&k!=='d')delete L[k];return L;
}
/* a change in the editor keeps what was pressed where it was on the screen. render() holds the scroll still, yet on
   the owner's screen (15 Nov 2026) every change slid the page down by 107 px, which no test browser repeated. So the
   control (or the section, when the control is gone or rides in the sticky preview column, which scrolling does not
   move) is put back where it was once the change is drawn, and again while late layout settles, until the reader
   scrolls or types */
function ptStay(el){
  const pinned=e=>{for(let p=e;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p).position;if(s==='sticky'||s==='fixed')return true;}return false;};
  const at=[];for(const e of [el.id?el:el.closest('[id]'),document.getElementById('cz-sec-r')])if(e&&e.id&&!pinned(e))at.push([e.id,e.getBoundingClientRect().top]);
  if(!at.length)return;
  const tk={},EV=['wheel','touchmove','keydown'],off=()=>{if(PT.keep===tk)PT.keep=null;for(const t of EV)removeEventListener(t,off,true);};
  PT.keep=tk;for(const t of EV)addEventListener(t,off,{capture:true,passive:true});
  const fix=()=>{if(PT.keep!==tk)return;for(const [id,t0] of at){const e=document.getElementById(id);if(!e)continue;const d=e.getBoundingClientRect().top-t0;
    if(Math.abs(d)>1){window.scrollBy({top:d,left:0,behavior:'instant'});if(Math.abs(e.getBoundingClientRect().top-t0-d)<1)off();}return;}};
  queueMicrotask(fix);requestAnimationFrame(fix);setTimeout(fix,150);setTimeout(fix,400);setTimeout(()=>{fix();off();},900);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="pt-"]');if(!el||!S.nation||el.disabled)return;const a=el.dataset.act,n=S.nation,who=PT.who;
  if(a!=='pt-edit'&&a!=='pt-shop')ptStay(el);
  if(a==='pt-edit'){PT.who=el.dataset.v||'lead';czSecSet('r');if(S.view==='customise'){render();czSecTop();}else go('customise');return;}
  if(a==='pt-who'){PT.who=el.dataset.v;render();return;}
  if(a==='pt-step'){const k=el.dataset.k,row=PT_ROW_BY[k];if(!row)return;const s=ptSitter(n,who),base=ptBase(s.seed),L=ptShown(n,who,ptCur(n,who));
    const v=L[k]!=null?L[k]:k==='h'?base.hair:k==='d'?base.col:0;ptSetPart(n,who,k,ptStepTo(n,k,v,+el.dataset.d));return;}
  if(a==='pt-skin'){ptSetPart(n,who,'s',+el.dataset.v);return;}
  if(a==='pt-ink'){ptDraft(n,who).i=el.dataset.v;ptTidy(n,who);render();return;}
  if(a==='pt-ring'){const d=ptDraft(n,who);d.r=ptStepTo(n,'r',d.r,+el.dataset.d);ptTidy(n,who);render();return;}
  if(a==='pt-shop'){e.preventDefault();SHOP.dr=PT_PACK_N[el.dataset.p]?el.dataset.p:'mayapack';SHOP.drNew=true;go('shop');return;}
  if(a==='pt-nick'){ptDraft(n,who).k=el.dataset.v;ptTidy(n,who);render();return;}
  if(a==='pt-rand'){const d=ptDraft(n,who),sk=d.l.s;d.l=ptRandom(n,who);if(sk)d.l.s=sk;ptTidy(n,who);render();return;}
  if(a==='pt-reset'){ptDraft(n,who).l={};ptTidy(n,who);render();return;}
  if(a==='pt-undo'){delete PT.dr[who];render();return;}
  if(a==='pt-save'){ptSave();return;}
  if(a==='pt-code'){const v=el.dataset.v,c=v?PT_CODES.find(x=>x[0]===v):null;if(c&&ptCodeLocks(n,c[2]).length)return;const x=clone(n);if(c)x.cdc=v;else delete x.cdc;commit(x);render();
    toast(c?`The cabinet now dresses ${c[1].toLowerCase()} style.`:'Every minister is back to the look drawn from their name.');return;}
});
document.addEventListener('change',e=>{
  const el=e.target;if(!el||!el.classList||!el.classList.contains('pt-sel')||!S.nation)return;
  ptStay(el);ptSetPart(S.nation,PT.who,el.dataset.k,+el.value);
});
/* the help page's word on the Shop's portrait pieces: the packs on sale or held, and what each adds */
function ptHelpShop(){
  const by={};for(const [pc,id] of Object.entries(PT_SHOP)){const p=ptPackOf(pc);if(p)(by[p]=by[p]||[]).push(UNLOCKS[id].n);}
  const ps=Object.keys(PT_PACK_N).filter(p=>by[p]&&(ptPackSells(p)||shopOwns(p)||(p==='idpack'&&shopOwns('founder'))));if(!ps.length)return '';
  const maya=ps.includes('mayapack'),rest=ps.filter(p=>p!=='mayapack');
  return `<p>Packs in the Shop add pieces too.${maya?' The <b>Mayan Pack</b> adds three headdresses, two hairstyles, three kinds of dress, jade ear spools, a nose bead, a stepped-fret ring and a jade ink.':''}${rest.length?' '+(maya?'The others add a few. ':'')+rest.map(p=>`<b>${esc(PT_PACK_N[p])}</b>: ${esc(list(by[p]))}`).join('; ')+'.':''} You can try them on here; saving needs the pack. Other players see them on your portraits once the pack is yours.</p>`;}
HELP_EXT.push({k:'portraits',t:'Portraits of the government',body:n=>`<p>The head of government and every minister has a portrait: a bust in profile, engraved in one ink. It is drawn from their name, and you can change it in <b>Customise › Portraits</b>, or with <b>Edit portrait</b> on a cabinet card: a skin colour (or the one ink of an engraving), twenty-four kinds of hair, nose, chin and brow, which way they face, grey hair, a beard, moustache or stubble, a hat, nineteen kinds of dress and one detail. Pick a part with the arrows, or click its name for the whole list, and save. Banknotes stay engraved in one ink.</p>
<p>The head of government also has an ink, a ring and a nickname. Nicknames are earned in office, such as “the Builder” for 25 buildings finished or “the Wise” for 100 edicts decided. A new leader starts without one. A leader who is renamed keeps their face, and a minister who takes over brings theirs.</p>
<p>The <b>cabinet dress code</b> dresses every minister at once, and new ministers arrive dressed to it. A few pieces are earned in play: the crown and the ermine robe by keeping a leader in office, the laurel wreath with a gold medal at the Meridian Games, the bicorne by taking land in a war, and more. You can try any of them on before you have them.</p>
${ptHelpShop()}
<p>Portraits show on the Government page, in the Museum (where past leaders hang as they looked on their last day), on visits and on your banknotes.</p>`});


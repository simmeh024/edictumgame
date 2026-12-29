/* ───────── wider ventures: levels, regional lines and right of way (17 December 2026) ─────────
   Part 2 of the regional ventures (docs/region-ventures.md), the owner's ideas 12, 1 and 2. The server keeps them
   (functions/ventures.js: jvGrant, jvUp, jvUpAnswer, jvRound beside the four it had; venture-rules.js the data's shape),
   and "joint ventures" (0860) reads them: a line's members and stations (jvNowLine), its level (jvLevel), the nations
   that grant it right of way (jvWays), and what all of it gives (jvCityFx, jvFlow). This part holds what is new: a
   regional line's route found leg by leg (jvLineSite) and its stations (jvNextStations), the words for a right of way
   asked or granted, each venture's next level and building round a cut one (jvMoreHTML), and the newspaper's items.
   Computer nations may be stations, answering at once by affinity, but are never crossed. */

/* what a venture gives now, at its level and with its stations */
function jvGivesV(V,now){now=now||Date.now();return jvGives(V.k,jvLevel(V,now),jvIsLine(V)?jvNowLine(V,now).m.length:0);}
/* a right of way's toll a day, at a level, in words ("5 goods", "8 goods and 3 iron") */
function jvTollText(k,lv){const W=JV_RULES.wayToll[k]||{},x=JV_RULES.lv.fx[lv||1]||1;return list(Object.entries(W).map(([r,v])=>`${Math.round(v*x*10)/10} ${resName(r)}`));}
function jvWayToll(V,now){return jvTollText(V.k,jvLevel(V,now));}
/* the next level's name: a pair's ("the express line"), or a line's level */
function jvLvName(V,lv){return jvIsLine(V)?`level ${['','I','II','III'][lv]} of the ${jvLineWord(V)}`:'the '+JV_LV_K[V.k][lv-1].toLowerCase();}

/* the right of way this nation is asked for, and the ones it grants (a notice to withdraw running counts until it ends) */
function jvWayAsks(now){const me=myId(),out=[];for(const V of JV.docs.values())if((V.w||[]).includes(me)&&!(V.wg||[]).includes(me)&&jvWaiting(V,now)&&!jvVoid(V))out.push(V);return out;}
function jvWayList(now){const me=myId(),out=[];for(const V of JV.docs.values())if(jvLive(V,now)&&jvWays(V,now).includes(me)&&!jvVoid(V))out.push(V);return out;}

/* the end cities' names, and the words for an offer, a right of way asked, and what is still awaited */
function jvEndNames(V,now){let all=[];try{all=cityState(territory()).all;}catch(e){}const L=jvNowLine(V,now),nm=c=>{const o=all.find(x=>x.c===c);return o?o.nm:cap1(terrName(c)||'border');};return [nm(L.c[0]),nm(L.c[L.c.length-1])];}
function jvWideLine(V,now){
  const me=myId(),ok=V.ok||[V.a],m=jvMembers(V),cr=V.w||[];
  const st=jvIsLine(V)?`${V.k==='air'?'Its hub, then its stations':'Stations'}: ${list(m.map(id=>`${nameOf(id)}${id===me?' (you)':ok.includes(id)?' (paid)':''}`))}.`:'They have paid their half.';
  return cr.length?`${st} It crosses ${list(cr.map(nameOf))} by right of way, if ${cr.length>1?'they agree':'it agrees'}.`:st;
}
function jvAskTitle(V,now){return `${list(jvMembers(V).map(nameOf))} ask for right of way`;}
function jvAskLine(V,T,now){
  const [A,B]=jvEndNames(V,now),i=T.byId[myId()],n=V.path.filter(c=>T.owner[c]===i).length,K=jvIsLine(V)?JV_LINE_K[V.k][0]:JV_K[V.k][0];
  return `A ${K.toLowerCase()} from ${A} to ${B}, across ${n?`${n} ${n===1?'hex':'hexes'} of `:''}your land. You pay nothing, and earn ${jvTollText(V.k,1)} a day while it is open. Answer by ${fmtDate(V.x)}.`;
}
function jvWaitLine(V,now){
  const ok=V.ok||[V.a],wg=V.wg||[],pay=jvMembers(V).filter(id=>!ok.includes(id)),way=(V.w||[]).filter(id=>!wg.includes(id)),L=[];
  if(pay.length)L.push(`${list(pay.map(nameOf))} to accept`);if(way.length)L.push(`${list(way.map(nameOf))} to grant right of way`);
  return L.length?'Waiting for '+L.join(', and for '):'Waiting';
}
/* one request waiting for this nation, for the bell and the Diplomacy page: who it is from, the rest of the sentence,
   when it was made and when it lapses */
function jvAsk(V,now){
  const me=myId();
  if((V.w||[]).includes(me)&&jvWaiting(V,now))return {from:V.a,rest:`asks for right of way across your land for ${jvName(V,now)}.`,t:V.t,x:V.x};
  if(jvLive(V,now)&&jvUpWaiting(V,now))return {from:V.up.by,rest:`proposes ${jvLvName(V,V.up.lv)} for ${jvName(V,now)}. Your part is waiting.`,t:V.up.t,x:V.up.x};
  return {from:V.a,rest:`proposes ${jvName(V,now)}, built together.`,t:V.t,x:V.x};
}
/* leaving, for a station at either end of a line, or any of a shared airline's but its hub (the rest goes on, two at the
   least); ending, for any other */
function jvRole(V,me,now){
  if(!jvIsLine(V))return 'end';const L=jvNowLine(V,now),out=V.out||{},going=L.m.filter(x=>out[x]>now).length;
  return L.m.length-going-1>=2&&(V.k==='air'?L.m[0]!==me:L.m[0]===me||L.m[L.m.length-1]===me)?'leave':'end';
}

/* ── a regional line: its stations and its route ── */
const JV_BORD=new WeakMap();
function jvBorders(T,i){let m=JV_BORD.get(T);if(!m)JV_BORD.set(T,m=new Map());if(!m.has(i))m.set(i,bordersOf(T,i));return m.get(i);}
/* the nations that may be the next station after nation i: its neighbours, and those across a player nation that may
   grant right of way, at peace with this nation; skip lists those already chosen. [{x, via (the nation between)}] */
function jvNextStations(T,i,skip){
  const me=myId(),out=new Map(),peace=id=>{try{return !atWar(me,id);}catch(e){return true;}};
  for(const j of jvBorders(T,i)){const x=T.list[j];if(x&&!skip.includes(x.id)&&peace(x.id)&&!out.has(x.id))out.set(x.id,{x,via:''});}
  for(const j of jvBorders(T,i)){const y=T.list[j];if(!y||y.npc||y.hid||!peace(y.id))continue;
    for(const q of jvBorders(T,j)){const x=T.list[q];if(!x||q===i||skip.includes(x.id)||out.has(x.id)||!peace(x.id))continue;out.set(x.id,{x,via:y.n.name});}}
  return [...out.values()].sort((a,b)=>a.x.n.name.localeCompare(b.x.n.name));
}
/* the route of a line through the nations ids in order (this nation first): each leg from the last station to the nearest
   city of the next, through the two lands or across nations that may grant right of way (at most JV_RULES.way in all),
   never over a hex twice. {c (the stations), path, legs (each one's hexes), cr (the nations crossed)} or {why} */
function jvLineSite(T,k,ids){
  const ix=ids.map(id=>T.byId[id]);if(ix.some(i=>i===undefined))return {why:'Choose every station.'};
  if(ids.length<JV_RULES.line.min)return {why:`A regional line has ${numWord(JV_RULES.line.min)} stations at the least.`};
  let from=cityState(T).all.filter(c=>c.active&&c.hi===ix[0]&&!c.npc&&(k!=='rail'||c.done.includes('rail'))).map(c=>c.c);
  if(!from.length)return {why:k==='rail'?'A regional railway starts at one of your cities with a completed Railway Station.':'A regional road starts at one of your cities.'};
  const block=new Set(),c=[],path=[],legs=[],cr=new Set(),X=jvCrossable(T,ids);
  for(let s=0;s+1<ids.length;s++){
    const L=jvLeg(T,k,ix[s],ix[s+1],from,null,block)||jvLeg(T,k,ix[s],ix[s+1],from,X,block);
    if(!L)return {why:`No city of ${T.list[ix[s+1]].n.name}${k==='rail'?' with a Railway Station':''} is within ${JV_RULES.path} hexes of ${s?`the station in ${T.list[ix[s]].n.name}`:'one of your cities'}${k==='rail'&&!s?' with a Railway Station':''}, through their two lands or across another player nation.`};
    if(!s){c.push(L.ca);path.push(L.ca);}
    for(const x of L.path.slice(1))path.push(x);c.push(L.cb);legs.push(L.path.length-1);for(const x of L.cr)cr.add(x);
    for(const x of L.path)block.add(x);from=[L.cb];
  }
  if(cr.size>JV_RULES.way)return {why:`The line would cross ${cr.size} nations by right of way, and may cross ${numWord(JV_RULES.way)} at the most. Choose other stations.`};
  return {c,path,legs,cr:[...cr]};
}
/* why this nation cannot propose a line through ids now, or '' */
function jvLineWhyNot(ids,k,T,now,site){
  const n=S.nation,me=myId();
  if(OBS)return obsWord()+': nothing can be changed.';
  if(S.mode!=='world')return 'Joint ventures need the online game.';
  if(PV||tabPassive)return 'Nothing can be proposed from this tab.';
  if(k==='air'&&site&&site.why)return site.why;
  if(ids.length<JV_RULES.line.min){const more=JV_RULES.line.min-ids.length;return `Choose ${numWord(more)} more ${more===1?'station':'stations'}: a ${k==='air'?'shared airline':'regional line'} joins ${numWord(JV_RULES.line.min)} to ${numWord(JV_RULES.line.max)} nations.`;}
  {const w=jvFullWhy(me,k,now);if(w)return w+' End one, or withdraw an offer, first.';}
  if(k==='air'){const nm=String((JV.al||{}).nm||'').trim(),[a,b]=JV_RULES.line.nm;if(nm.length<a||nm.length>b)return `Give the airline a name of ${a} to ${b} characters.`;}
  if(jvEntries(n).some(e=>e.w==='a'&&e.m&&!e.f))return 'A line you proposed is on its way: it goes as soon as your nation is saved.';
  for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++){let w=false;try{w=atWar(ids[a],ids[b]);}catch(e){}if(w)return `${nameOf(ids[a])} and ${nameOf(ids[b])} are at war. A ${k==='air'?'shared airline':'regional line'} needs every station at peace.`;}
  if(site&&site.why)return site.why;
  const miss=lacking(JV_RULES.cost[k],stockNow(n,now));if(miss.length)return 'Your half needs '+list(miss)+' more.';
  for(const id of ids.slice(1)){const x=findNation(id);if(x&&x.npc){const af=affinity(x.n,n);if(af<JV_RULES.npcMin)return `${x.n.name} would decline: its affinity with you is ${af}, and a joint venture needs ${JV_RULES.npcMin}.`;}}
  return '';
}

/* ── the next level, and building round ── */
/* why this nation cannot propose the next level of V now, or '' (pay: paying its part of one proposed) */
function jvUpWhyNot(V,T,now,pay){
  const n=S.nation,lv=jvLevel(V,now),nx=pay&&V.up?V.up.lv:lv+1;
  if(OBS)return obsWord()+': nothing can be changed.';
  if(S.mode!=='world'||PV||tabPassive)return 'Nothing can be proposed from this tab.';
  if(!pay){if(lv>=JV_RULES.lv.max)return 'It is at its highest level.';
    if(jvUpWaiting(V,now))return 'An upgrade is already waiting for its parts.';
    if(V.up&&V.up.st==='active'&&now<V.up.d)return 'It is being upgraded.';
    if(V.st==='ending')return 'It is ending.';
    const at=jvLevelSince(V,now)+JV_RULES.lv.age[nx];if(now<at)return `Level ${['','I','II','III'][nx]} can be proposed from ${fmtDate(at)}, once it has been open ${JV_RULES.lv.age[nx]/DAY} days at level ${['','I','II','III'][lv]}.`;
    if(jvEntries(n).some(e=>e.w==='u'&&e.v===V.id&&!e.f))return 'Your part is on its way: it goes as soon as your nation is saved.';}
  const s=jvState(V,T,now);if(s!=='open')return s==='paused'?'It can be upgraded at peace.':s==='building'?'It is still being built.':'It can be upgraded once it is open again.';
  const miss=lacking(jvCostAt(V.k,nx),stockNow(n,now));if(miss.length)return 'Your part needs '+list(miss)+' more.';
  return '';
}
/* proposing the next level, or paying a part of one proposed: the part is packed, saved, then filed */
async function jvUpGo(vid,pay){
  const n=S.nation,V=JV.docs.get(vid),now=Date.now();if(!n||!V||JV.busy||JV.tick)return;
  const why=jvUpWhyNot(V,territory(),now,pay);if(why){JV.msg=why;render();return;}
  const id=pay?V.up.id:(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(-12),lv=pay?V.up.lv:jvLevel(V,now)+1;
  if(!jvEntries(n).some(e=>e.w==='u'&&e.v===vid&&e.id===id)){const m=clone(n);m._jv={v:vid,w:'u',id,k:V.k,lv,...(pay?{}:{o:1})};commit(m);}
  const e=jvEntries(S.nation).find(q=>q.w==='u'&&q.v===vid&&q.id===id);if(!e){JV.msg='Your part could not be taken from your stockpile.';render();return;}
  JV.busy=pay?'jvUpAnswer':'jvUp';JV.msg='';render();
  try{try{saveSoon();await flushNow();}catch(err){}
    const r=await jvFile(e);if(r==='wait')toast('It goes as soon as your nation is saved.');else jvToast(e,r);}
  finally{JV.busy='';render();}
}
function jvUpPropose(vid){return jvUpGo(vid,false);}
function jvUpPay(vid){return jvUpGo(vid,true);}
/* a cut road's or railway's new route between the same stations, through the members' lands and the nations that still
   grant it right of way: {path, cr, n (hexes)} or {why} */
function jvRoundSite(V,T,now){
  if(!JV_RULES.land.includes(V.k))return {why:'Only a road or a railway can be built round.'};
  const L=jvNowLine(V,now),ix=L.m.map(id=>T.byId[id]);if(ix.some(i=>i===undefined))return {why:'A nation of it is gone.'};
  if(L.c.some((c,s)=>T.owner[c]!==ix[s]))return {why:'A station city has changed hands: it opens again when the city is back.'};
  const ways=new Set(jvWays(V,now).map(id=>T.byId[id]).filter(i=>i!==undefined)),block=new Set(),path=[L.c[0]],cr=new Set();
  for(let s=0;s+1<L.m.length;s++){const goal=new Set([L.c[s+1]]),from=[L.c[s]];
    const G=jvLeg(T,V.k,ix[s],ix[s+1],from,null,block,goal)||(ways.size?jvLeg(T,V.k,ix[s],ix[s+1],from,ways,block,goal):null);
    if(!G)return {why:`No way round within ${JV_RULES.path} hexes ${L.m.length>2?`between ${nameOf(L.m[s])} and ${nameOf(L.m[s+1])}`:''} through land that is theirs, or of a nation that still grants it right of way.`.replace(/ {2}/g,' ')};
    for(const x of G.path.slice(1))path.push(x);for(const x of G.path)block.add(x);for(const x of G.cr)cr.add(x);}
  return {path,cr:[...cr],n:path.length-1};
}
function jvRoundGo(vid){
  const V=JV.docs.get(vid);if(!V)return;const R=jvRoundSite(V,territory(),Date.now());if(R.why){JV.msg=R.why;render();return;}
  jvAct('jvRound',{vid,path:R.path,cr:R.cr},r=>{if(r&&r.rd)toast(`Work on the new route has begun: it will be ready ${fmtDate(r.rd)} ${fmtTime(r.rd)}.`);});
}
/* under a venture of this nation's on the Ventures tab: what is next (a level, building round), and who is leaving */
function jvMoreHTML(V,T,now){
  const me=myId(),lv=jvLevel(V,now),L=[],busy=JV.busy||JV.tick?' disabled':'',st=jvState(V,T,now);
  for(const [id,t] of Object.entries(V.out||{}))if(t>now)L.push(`${esc(id===me?'You are':nameOf(id)+' is')} leaving: ${id===me?'your':'its'} station closes on ${esc(fmtDate(t))}.`);
  for(const [id,t] of Object.entries(V.wo||{}))if(t>now)L.push(`${esc(nameOf(id))} is withdrawing its right of way: it is cut from ${esc(fmtDate(t))} until it is built round.`);
  if(V.up&&V.up.st==='active'&&now<V.up.d)L.push(`${esc(cap1(jvLvName(V,V.up.lv)))} is being built: ready ${esc(fmtDate(V.up.d))} ${esc(fmtTime(V.up.d))}. It stays open meanwhile.`);
  else if(lv<JV_RULES.lv.max&&!jvUpWaiting(V,now)&&V.st!=='ending'){const nx=lv+1,why=jvUpWhyNot(V,T,now,false),legs=jvNowLine(V,now).m.length-1,more=jvNowLine(V,now).m.filter(x=>x!==me);
    L.push(`<span class="jv-next">Next, ${esc(jvLvName(V,nx))}: ${esc(jvGives(V.k,nx,jvIsLine(V)?legs+1:0))}. Each ${jvIsLine(V)?'member':'side'} pays <span class="jv-cost">${jvCostHTML(V.k,nx)}</span>. Built in ${jvBuildHours(V.k,legs,nx)} hours${more.some(x=>!(findNation(x)||{}).npc)?`; ${esc(list(more.filter(x=>!(findNation(x)||{}).npc).map(nameOf)))} ${more.filter(x=>!(findNation(x)||{}).npc).length>1?'have':'has'} ${JV_RULES.answerWide/DAY} days to pay ${more.length>1?'their parts':'its part'}`:''}.${why?` <span class="jv-why">${esc(why)}</span>`:''}</span>${why?'':`<button type="button" class="btn sm" data-act="jv-up" data-id="${esc(V.id)}"${busy}>Propose ${esc(jvLvName(V,nx))} and pay my part</button>`}`);}
  if(st==='cut'&&JV_RULES.land.includes(V.k)){const R=jvRoundSite(V,T,now);
    L.push(R.why?esc(R.why):`It can be built round: a new route of ${R.n} hexes${R.cr.length?`, across ${esc(list(R.cr.map(nameOf)))} by right of way`:''}, ready in ${fmtDur(JV_RULES.hours[V.k]*3600e3)}. <button type="button" class="btn sm" data-act="jv-round" data-id="${esc(V.id)}"${busy}>Build it round</button>`);}
  return L.length?' '+L.map(x=>`<span class="jv-more">${x}</span>`).join(''):'';
}

/* ── in the region's newspaper: a regional line that opened that day, and a venture that reached a new level ── */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!JV.docs.size)return [];const out=[];
  for(const V of JV.docs.values()){if(jvVoid(V)||!(V.st==='active'||V.st==='ending'))continue;
    if(jvIsLine(V)&&V.d>=ctx.from&&V.d<ctx.to){const m=jvNowLine(V,V.d).m;
      out.push({t:V.d,sec:'business',h:`${list(m.map(nameOf))} open ${jvName(V,V.d)}`,b:V.k==='rail'?`The first train called at ${numWord(m.length)} stations and was cheered at every one. Each nation says its station has the best clock; the timetable says otherwise.`:V.k==='air'?`Its first aircraft carried ${numWord(m.length)} ministers and one paying passenger. Every member says the crew’s hats were its own idea.`:`Travellers set off from both ends at dawn and met in the middle, where nobody agrees whose middle it is.`,who:m.slice(0,4),w:6,k:'jvl:'+V.id});}
    const U=V.up;if(U&&U.st==='active'&&U.d>=ctx.from&&U.d<ctx.to){const m=jvNowLine(V,U.d).m;
      out.push({t:U.d,sec:'business',h:`${cap1(jvName(V,U.d))} opens at level ${['','I','II','III'][U.lv]}`,b:U.lv===3?`${list(m.map(nameOf))} cut the ribbon on the last upgrade there is. The engineers have asked what is next, and been told to rest.`:`${list(m.map(nameOf))} doubled what they built together. The old works were kept open throughout, to the surprise of everyone who used them.`,who:m.slice(0,4),w:4,k:'jvu:'+V.id+':'+U.id});}}
  return out;
});

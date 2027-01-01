/* ───────── the rules at work ───────── */
/* how many different keys under a prefix the nation has, e.g. trade deals with distinct nations */
function colPre(n,X,pre){
  if(!X.pre){X.pre=new Map();const T=(n&&n.tly)||{};for(const k of Object.keys(T)){if(!(T[k]>0))continue;const i=k.indexOf(':');if(i<0)continue;const p=k.slice(0,i+1);X.pre.set(p,(X.pre.get(p)||0)+1);}}
  return X.pre.get(pre)||0;
}
function colRange(n,k){if(!n||!n.s||typeof n.s[k]!=='number')return {min:50,max:50};return tallyRange(n,k);}
function colGeoB(n,j){const g=n&&n.geo;return g&&Array.isArray(g.b)?(g.b[j]||0):0;}
/* chance finds: the first count at which a seeded draw succeeds, so the outcome depends only on the
   nation's seed and how often the thing has happened. After cap tries it always turns up. */
const colHitMemo=new Map();
function colHit(n,key,p,cap){
  const seed=String((n&&n.seed)||'1'),mk=seed+'|'+key;let v=colHitMemo.get(mk);
  if(v===undefined){v=cap;for(let k=1;k<cap;k++){if(rng(hash(seed+':col:'+key+':'+k))()<p){v=k;break;}}colHitMemo.set(mk,v);}
  return v;
}
function colCtx(n,now){return {now:now||Date.now(),pre:null};}
function colRule(a,n,X){try{return !!a.q.f(n,X);}catch(e){return false;}}
function colProgress(a,n,X){if(!a.q.p)return null;try{const [c,t]=a.q.p(n,X);return [Math.max(0,Math.min(c,t)),t];}catch(e){return null;}}
/* text with the nation's own words in it */
function colFill(t,n){
  n=n||{};
  const m={N:n.name||'the nation',C:n.currency||'crown',Cs:plural(n.currency||'crown'),A:n.animal||'otter',As:plural(n.animal||'otter'),D:n.demonym||'national',L:n.leader||'Leader',DISH:n.dish||'fish stew'};
  return String(t).replace(/\{(N|Cs|C|As|A|D|L|DISH)\}/g,(x,k)=>m[k]);
}
const colName=(a,n)=>colFill(a.n,n);
const colIn=(a,n)=>colName(a,n).replace(/^(The|A|An) /,w=>w.toLowerCase());
const colSetThe=s=>/^The /.test(s.n)?s.n.replace(/^The /,'the '):'the '+s.n;
function colOwned(n){return (n&&n.coll&&typeof n.coll==='object')?n.coll:{};}
function colSetDone(n,s){const c=colOwned(n),t=n&&n.colS&&+n.colS[s.id]||0;return s.items.every(a=>c[a.id]||(t>0&&a.q&&a.q.nw>t));}
function collCount(n){const c=colOwned(n);let k=0;for(const id in c)if(COL_BY_ID[id])k++;return k;}
function collSetsDone(n){let k=0;for(const s of COL_SETS)if(colSetDone(n,s))k++;return k;}
function collTotal(){return COL_ITEMS.length;}
const COL_STAT_NM={culture:'Culture',tour:'Tourism',happy:'Happiness',safety:'Safety',edu:'Education',wealth:'Prosperity',pol:'Political Freedom',sci:'Science',corrupt:'Corruption',env:'Eco-friendliness',health:'Public Health',weird:'Weirdness'};
function colFxWords(fx){return Object.keys(fx||{}).map(k=>`${COL_STAT_NM[k]||k} ${fx[k]>0?'+':'−'}${Math.abs(fx[k])}`);}
function colUnlockWords(ids){return ids.filter(id=>UNLOCKS[id]).map(id=>{const u=UNLOCKS[id],k={title:'title',frame:'flag frame',pattern:'banner pattern',charge:'charge for the arms',emblem:'flag emblem',accent:'accent colour',stamp:'decision stamp',fpat:'flag pattern'}[u.k]||u.k;return u.k==='title'?`the title ‘${u.n}’`:`the ${u.n} ${k}`;});}
function colRewardWords(s){return list([...colUnlockWords(s.u),...colFxWords(s.fx)]);}

/* the commit hook: look for new finds, complete sets, and say so once */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const back=!n.coll||typeof n.coll!=='object'||Array.isArray(n.coll);
  if(back){n.coll={};n.colB=now;}
  const X=colCtx(n,now),fresh=[];
  for(const a of COL_ITEMS){if(n.coll[a.id])continue;if(colRule(a,n,X)){n.coll[a.id]=now;fresh.push(a);}}
  if(!n.colS||typeof n.colS!=='object')n.colS={};
  const done=[],had=Object.keys(n.colS).filter(k=>COL_SET_BY_ID[k]&&colSetDone(n,COL_SET_BY_ID[k])).length;
  for(const s of COL_SETS){if(n.colS[s.id]||!colSetDone(n,s))continue;n.colS[s.id]=now;if(s.fx)applyEffects(n,s.fx);done.push(s);}
  if(!fresh.length&&!done.length)return [];
  const out=[],k=fresh.length,newNation=now-(n.founded||0)<120000;
  if(back&&!newNation){
    out.push(`The Museum of Progress has opened its doors. Its curators combed the records of ${n.name} and put ${k===1?'one artefact':k+' artefacts'} on display${done.length?`, completing ${done.length===1?'a set':done.length+' sets'}`:''}. Visit it from the Museum page.`);
    return out.map(m=>({m,links:rewardRefs('artefact',fresh).concat(rewardRefs('set',done))}));
  }
  if(k){const best=fresh.slice().sort((a,b)=>COL_RAR[b.r][1]-COL_RAR[a.r][1]);
    if(k===1)out.push(`New in the Museum of Progress: ${colIn(fresh[0],n)} (${COL_SET_BY_ID[fresh[0].set].n}).${fresh[0].r==='l'?' A legendary find.':''}`);
    else{const nm=best.slice(0,3).map(a=>colIn(a,n));out.push(`${k} new artefacts for the Museum of Progress: ${k<=3?list(nm):nm.join(', ')+' and '+(k-3)+' more'}.`);}}
  if(done.length){const ttl=COL_TITLES.filter(([,need])=>had<need&&had+done.length>=need).map(([t])=>UNLOCKS[t]?UNLOCKS[t].n:t);
    out.push(`${done.length===1?'Set complete':'Sets complete'}: ${list(done.map(s=>s.n))}. ${done.length===1?'Reward':'Rewards'}: ${list(done.map(colRewardWords))}.${ttl.length?` With ${had+done.length} sets complete, you may now style the nation ‘${ttl[ttl.length-1]}’.`:''}`);}
  return out.map(m=>({m,links:rewardRefs('artefact',fresh).concat(rewardRefs('set',done))}));
});
/* a nation from before the museum opened gets its collection the first time it is shown */
let colBackQ=0;
function colBackfill(){
  if(colBackQ>1||!S.nation||S.nation.coll)return;colBackQ=2;
  setTimeout(()=>{if(S.nation&&!S.nation.coll){commit(clone(S.nation));render();}},0);
}
/* saved fields, checked: other players' records are not to be trusted */
function colClean(v){return String(v==null?'':v).replace(/[\u0000-\u001f]/g,' ').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,60);}
NORM_HOOKS.push((n,d)=>{
  const lim=Date.now()+3600e3,tm=v=>typeof v==='number'&&isFinite(v)&&v>0;
  if(d.coll&&typeof d.coll==='object'&&!Array.isArray(d.coll)){n.coll={};for(const k of Object.keys(d.coll).slice(0,400))if(COL_BY_ID[k]&&tm(d.coll[k]))n.coll[k]=Math.min(d.coll[k],lim);}
  if(d.colS&&typeof d.colS==='object'&&!Array.isArray(d.colS)){n.colS={};for(const k of Object.keys(d.colS).slice(0,40))if(COL_SET_BY_ID[k]&&tm(d.colS[k]))n.colS[k]=Math.min(d.colS[k],lim);}
  if(tm(d.colB))n.colB=Math.min(d.colB,lim);
  if(Array.isArray(d.colPin)){const own=n.coll||{},a=[...new Set(d.colPin.filter(k=>typeof k==='string'&&COL_BY_ID[k]&&own[k]))].slice(0,3);if(a.length)n.colPin=a;}
  if(typeof d.colNm==='string'){const v=colClean(d.colNm);if(v.length>=2)n.colNm=v;}
});
/* recent finds and completed sets, grouped by the moment they arrived */
function colRecent(n,since){
  const c=colOwned(n),groups=new Map();
  for(const id in c){const a=COL_BY_ID[id],t=c[id];if(!a||t<since)continue;if(!groups.has(t))groups.set(t,[]);groups.get(t).push(a);}
  return groups;
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.coll)return [];
  const out=[],since=now-14*DAY;
  for(const [t,a] of colRecent(n,since)){
    if(n.colB&&t===n.colB){const sets=COL_SETS.filter(s=>n.colS?.[s.id]===t&&colSetDone(n,s));out.push({t,k:'museum',kl:'Museum',txt:`The Museum of Progress has opened, with ${a.length===1?'one artefact':a.length+' artefacts'} from the nation’s past on display.`,go:'museum',links:rewardRefs('artefact',a).concat(rewardRefs('set',sets))});continue;}
    const best=a.slice().sort((x,y)=>COL_RAR[y.r][1]-COL_RAR[x.r][1])[0];
    out.push({t,k:'museum',kl:'Museum',txt:a.length===1?`New in the museum: ${colName(best,n)} (${COL_SET_BY_ID[best.set].n}).`:`${a.length} new artefacts in the museum, among them ${colIn(best,n)}.`,go:'museum',links:rewardRefs('artefact',a)});
  }
  for(const id of Object.keys(n.colS||{})){const s=COL_SET_BY_ID[id],t=n.colS[id];if(!s||t<since||t===n.colB||!colSetDone(n,s))continue;out.push({t:t+1,k:'museum',kl:'Museum',txt:`You completed ${colSetThe(s)} collection. Reward: ${colRewardWords(s)}.`,go:'museum',links:rewardRefs('set',[s])});}
  return out.slice(0,12);
});
/* Region happenings: legendary finds, completed sets, and a museum opening */
HAP_SOURCES.push((x,now)=>{
  const n=x&&x.n;if(!n||!n.coll)return [];
  const out=[],since=now-30*DAY,nm=nationLink(x.id,n.name,x.me);
  if(n.colB&&n.colB>=since){const k=Object.values(n.coll).filter(t=>t===n.colB).length;if(k)out.push({t:n.colB,txt:`${nm} opened its Museum of Progress, with ${k===1?'one artefact':k+' artefacts'} on display.`});}
  for(const id in n.coll){const a=COL_BY_ID[id],t=n.coll[id];if(!a||a.r!=='l'||t<since||t===n.colB)continue;out.push({t,txt:`${nm} added a legendary artefact to its Museum of Progress: ${esc(colIn(a,n))}.`});}
  for(const id of Object.keys(n.colS||{})){const s=COL_SET_BY_ID[id],t=n.colS[id];if(!s||t<since||t===n.colB||!colSetDone(n,s))continue;out.push({t,txt:`${nm} completed ${esc(colSetThe(s))} collection in its Museum of Progress.`});}
  return out;
});
/* cosmetics for the customisation page */
UNLOCK_SOURCES.push({
  earned:n=>{const out=[];if(!n||!n.coll)return out;let k=0;for(const s of COL_SETS)if(colSetDone(n,s)){k++;out.push(...s.u);}for(const [t,need] of COL_TITLES)if(k>=need)out.push(t);return out;},
  how:id=>{const s=COL_SETS.find(s=>s.u.includes(id));if(s)return `Complete ${colSetThe(s)} collection in the Museum of Progress.`;const t=COL_TITLES.find(x=>x[0]===id);if(t)return t[1]>=COL_SETS.length?'Complete every collection set in the Museum of Progress.':`Complete ${t[1]} collection sets in the Museum of Progress.`;return null;}
});
/* ───────── the Museum of Progress ───────── */
const MU_HALLS=[['entrance','Entrance'],['founding','Founding'],['growth','Growth'],['laws','Laws'],['land','Land'],['explore','Exploration'],['arms','Arms & Treaties'],['games','Champions'],['leaders','Leaders'],['collection','Collection']];
const MU_HALL_NM={entrance:'The Entrance Hall',founding:'The Hall of Founding',growth:'The Hall of Growth',laws:'The Hall of Laws',land:'The Hall of the Land',explore:'The Hall of Exploration',arms:'The Hall of Arms and Treaties',games:'The Hall of Champions',leaders:'The Gallery of Leaders',collection:'The Collection'};
function muDefaultName(n){return n&&n.npc?'The State Museum of '+n.name:'The '+n.name+' Museum of Progress';}
function muName(n){return (n&&!n.npc&&n.colNm)||muDefaultName(n);}
function muTarget(){
  const vis=S.museumFor&&S.museumFor!==myId();
  if(!vis)return S.nation?{id:myId(),n:S.nation,me:true}:null;
  return findNation(S.museumFor)||null;
}
/* visitors a year: people, tourism, culture and the size of the collection all draw a crowd */
function muVisitors(n,now){
  const pop=popNow(n,now),s=n.s||{},own=collCount(n);
  return Math.round(pop*1e6*0.0016*(0.4+(s.tour||50)/80)*(0.6+(s.culture||50)/100)*(1+own/60)/100)*100;
}
function muFig(k,v,sub){return `<div class="mu-fig"><p class="lbl">${k}</p><p class="mu-fig-v">${v}</p>${sub?`<p class="hint">${sub}</p>`:''}</div>`;}
function muFigs(rows){return `<div class="mu-figs">${rows.map(r=>muFig(...r)).join('')}</div>`;}
const muDate=t=>t?esc(fmtDate(t)):'before records began';
/* the Hall of Founding: the charter, the flag and the leaders on record */
const MU_PF_TITLES=new Set(PORTFOLIOS.map(p=>p[2]));
function muLeaderLog(n){return (n.log||[]).filter(l=>l.k==='leader'||(l.k==='retire'&&!MU_PF_TITLES.has(l.a))).sort((a,b)=>b.t-a.t);}
function muFounding(x,now){
  const n=x.n,settle=(n.log||[]).find(l=>l.k==='settle'),flags=tallyOf(n,'log:flag'),lastFlag=(n.log||[]).find(l=>l.k==='flag');
  const rows=[['Capital',esc(n.capital)],['Demonym',esc(n.demonym)],['Currency',esc(n.currency)],['National animal',esc(n.animal)],...[['lang','Language'],['faith','Faith'],['sport','National sport'],['dish','National dish']].filter(([k])=>n[k]).map(([k,l])=>[l,esc(n[k])]),...(n.anthem?[['Anthem','“'+esc(n.anthem)+'”']]:[])];
  const L=muLeaderLog(n);
  const leaders=`<ul class="mu-list mu-tl">
    <li><span class="mu-when">Today</span><span><b>${esc(muWho(n).txt)}</b>${!n.npc?`, aged ${leaderAge(n)}${n.lt?', in office since '+muDate(n.lt):''}`:''}</span></li>
    ${L.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>${l.k==='leader'?`${esc(l.a)} ${esc(l.b)} took office.`:`${esc(l.a)}${l.b?' '+esc(l.b):''} retired, and ${esc(l.fx)} took over.`}</span></li>`).join('')}
    ${n.npc?'':`<li><span class="mu-when">${muDate(n.founded)}</span><span>${esc(n.name)} was founded under its first ${esc(n.leader)}.</span></li>`}
  </ul>${L.length?'':`<p class="hint mu-note">${n.npc?'The state archive keeps no record of earlier rulers.':'No change of leader is on record yet. The archive keeps the last sixty events of state.'}</p>`}`;
  return `<div class="mu-two">
    <article class="mu-charter"><p class="eyebrow">Charter of the nation</p><h2 class="mu-ch-h">${esc(fullName(n))}</h2>
      <p class="mu-ch-p">${n.npc?`Established before the first records of ${REGION}.`:`Founded on ${muDate(n.founded)}${settle?`, on ${esc(settle.a)}`:''}, by the free decision of its first ${esc(plural(n.demonym))}.`}</p>
      ${n.motto?`<blockquote class="mu-motto">“${esc(n.motto)}”</blockquote>`:''}
      <dl class="mp-dl">${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <p class="mu-ch-sig"><span>Witnessed and sealed</span>${!n.npc?colGlyph({id:'_seal',g:'seal',c:'#8E1B2F'},false,40):''}</p></article>
    <figure class="mu-flag"><div class="flag-frame mu-flagf">${flagSVG(n.flag,'The flag of '+n.name)}</div><figcaption><b>The national flag</b>${n.npc?'':flags?`. ${flags+1} flags have flown over ${esc(n.name)}${lastFlag?`; this one since ${muDate(lastFlag.t)}`:''}.`:`, flown since the founding.`}</figcaption></figure>
  </div>
  <section class="section"><h2 class="h2">Leaders on record</h2>${leaders}</section>
  ${n.about?`<section class="section"><h2 class="h2">In its own words</h2><p class="mu-about">${esc(n.about)}</p></section>`:''}`;
}

/* the Hall of the Land: area, land types, a silhouette of the territory, and the cities */
function muSilhouette(id,col){
  const T=territory(),i=T.byId[id];if(i===undefined)return '';
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const cells=[];
  for(let c=0;c<MAP.N;c++)if(T.owner[c]===i){cells.push(c);const x=MAP.cx[c],y=MAP.cy[c];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(!cells.length)return '';
  const pad=HEX_R*1.2,w=x1-x0+pad*2,h=y1-y0+pad*2,pts=k=>Array.from({length:6},(_,j)=>(MAP.cx[k]-x0+pad+HCX[j]*HEX_R).toFixed(1)+','+(MAP.cy[k]-y0+pad+HCY[j]*HEX_R).toFixed(1)).join(' ');
  const cap=T.list[i].cap;
  return `<svg class="mu-terr" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" role="img" aria-label="The shape of the territory, ${cells.length} hexes"><g fill="${col}" stroke="${col}" stroke-width="1.2">${cells.map(c=>`<polygon points="${pts(c)}"/>`).join('')}</g>${cap>=0&&T.owner[cap]===i?`<circle cx="${(MAP.cx[cap]-x0+pad).toFixed(1)}" cy="${(MAP.cy[cap]-y0+pad).toFixed(1)}" r="${(HEX_R*0.45).toFixed(1)}" class="mu-cap"/>`:''}</svg>`;
}
function muLand(x,now){
  const n=x.n,P=geoProfile(x.id),cnt=P?P.cnt.slice(1):((n.geo&&n.geo.b)||[]),tot=P?P.tot:(n.geo?n.geo.h:0),coast=P?P.coast:(n.geo?n.geo.co:0);
  const mx=Math.max(1,...cnt);
  const cities=(n.cities||[]).slice().sort((a,b)=>(a.t||0)-(b.t||0));
  const sil=muSilhouette(x.id,nationColor(n));
  return `${muFigs([['Land area',areaText(x.id)],['Hexes',String(tot)],['Coastal hexes',String(coast)],['Cities',String(citiesHeld(x.id))]])}
  <div class="mu-two">
    <figure class="mu-terr-f">${sil||muEmpty('Not yet on the map','The territory appears here once the nation settles.')}${sil?`<figcaption>The territory of ${esc(n.name)} today, with its capital marked.</figcaption>`:''}</figure>
    <section><h2 class="h2">Kinds of land</h2>${tot?`<ul class="mu-bars">${BIOME_NAME.slice(1).map((nm,j)=>`<li><span>${esc(nm)}</span><span class="bar"><i style="width:${((cnt[j]||0)/mx*100).toFixed(1)}%"></i></span><b>${cnt[j]||0}</b></li>`).join('')}</ul>`:'<p class="hint">No land is held yet.</p>'}
    ${n.tly?`<dl class="mp-dl"><div><dt>Land claimed on the map</dt><dd>${tallyOf(n,'claim')} hexes</dd></div><div><dt>Reclaimed from the sea</dt><dd>${tallyOf(n,'rec')} hexes</dd></div><div><dt>Won in war</dt><dd>${tallyOf(n,'conq')} hexes</dd></div><div><dt>Lost in war</dt><dd>${tallyOf(n,'lostc')} hexes</dd></div></dl>`:''}</section>
  </div>
  <section class="section"><h2 class="h2">Cities</h2>${cities.length?`<ul class="mu-list">${cities.map(c=>{const w=(c.b||[]).filter(b=>b.d<=now&&BUILDINGS[b.k]);return `<li><span class="mu-when">${c.t?muDate(c.t):'Founding'}</span><span><b>${esc(cityLabel(n,c))}</b>${c.c===cellOf(n.loc)?' <span class="mu-tag">Capital</span>':''}${w.length?`<span class="hint mu-sub">${esc(list(w.map(b=>BUILDINGS[b.k].n)))}</span>`:''}</span></li>`;}).join('')}</ul>`:muEmpty('No cities on record',n.npc?'The cities of computer nations are shown on the map.':'The capital appears here once the nation is on the map.')}</section>`;
}

/* the Hall of Champions: medals by event, and the Games hosted */
function muGames(x,now){
  const n=x.n;
  if(n.npc)return muEmpty('The trophy room is private',`${esc(n.name)} competes in every Meridian Games${NPC_SPORT[x.id]?`, and is particularly proud of its ${esc(NPC_SPORT[x.id])}`:''}, but keeps its medals to itself.`);
  const evs=Object.keys(GAME_EVENTS),row=ev=>['g','s','b'].map(c=>tallyOf(n,'medal:'+ev+':'+c));
  const md=(n.games&&n.games.med)||{g:0,s:0,b:0},host=(n.log||[]).filter(l=>l.k==='host'||l.k==='hostwin');
  const any=evs.some(ev=>row(ev).some(v=>v));
  if(!any&&!host.length&&!md.g&&!md.s&&!md.b&&!tallyOf(n,'games'))return muEmpty('No medals yet',x.me?'Your team enters the Meridian Games every week. The medals it brings home are shown here, event by event, with any Games you host.':`${esc(n.name)} has not yet brought a medal home from the Meridian Games.`,{g:'medal',go:x.me?[['games','Go to the Games']]:null});
  return `${muFigs([['Gold',String(md.g)],['Silver',String(md.s)],['Bronze',String(md.b)],['Games with results',String(tallyOf(n,'games'))],['Games hosted',String(tallyOf(n,'log:host'))]])}
  <section class="section"><h2 class="h2">Medals by event</h2>${any?`<div class="tbl-wrap"><table class="tbl mu-tbl"><thead><tr><th>Event</th><th class="c-pop"><span class="medal m0" aria-label="Gold">1</span></th><th class="c-pop"><span class="medal m1" aria-label="Silver">2</span></th><th class="c-pop"><span class="medal m2" aria-label="Bronze">3</span></th></tr></thead><tbody>${evs.map(ev=>{const r=row(ev);return r.some(v=>v)?`<tr><td>${ev==='national'?'The host’s national sport':esc(GAME_EVENTS[ev].n)}</td>${r.map(v=>`<td class="c-pop">${v||'·'}</td>`).join('')}</tr>`:'';}).join('')}</tbody></table></div>`:muEmpty('No medals yet','Your team enters the Meridian Games every week. The medals it brings home are shown here, event by event.')}</section>
  ${host.length?`<section class="section"><h2 class="h2">Hosting</h2><ul class="mu-list">${host.map(l=>`<li><span class="mu-when">${muDate(l.t)}</span><span>${l.k==='host'?`Hosted ${esc(l.a)}.`:`Won the right to host ${esc(l.a)}.`}</span></li>`).join('')}</ul></section>`:''}`;
}

/* ───────── the Collection: vitrines per set ───────── */
const colRarChip=a=>`<span class="col-rar r-${a.r}">${colPips(a.r)}<span class="col-rar-w">${COL_RAR[a.r][0]}</span></span>`;
function colShown(a,own){return own||a.r==='c'||a.r==='u';}
/* the detail view: a case opened */
function colDetailHTML(x,now,vis){
  const a=S.colDetail&&COL_BY_ID[S.colDetail];if(!a||!x)return '';
  const n=x.n,own=colOwned(n)[a.id],s=COL_SET_BY_ID[a.set],shown=colShown(a,own),X=colCtx(n,now);
  const pr=!own&&!vis&&(a.r==='c'||a.r==='u')?colProgress(a,n,X):null;
  const pins=(n.colPin||[]),pinned=pins.includes(a.id);
  const no=`${COL_SETS.indexOf(s)+1}.${s.items.indexOf(a)+1}`;
  return `<div class="col-modal" role="dialog" aria-modal="true" aria-labelledby="col-d-h"><button class="col-scrim" data-act="col-close" aria-label="Close" tabindex="-1"></button>
   <div class="col-sheet r-${a.r}${own?' own':''}">
    <button class="col-x linkish small" data-act="col-close">Close</button>
    <div class="col-d-glass">${colGlyph(a,!own,132)}</div>
    <p class="eyebrow">${esc(s.n)} · No. ${no}</p>
    <h2 class="col-d-h" id="col-d-h">${shown?esc(colName(a,n)):(a.r==='l'?'A legendary artefact':'A rare artefact')}</h2>
    <p class="col-d-meta">${colRarChip(a)}${own?`<span class="hint">${own===n.colB?'On display since the museum opened, '+muDate(own):'Acquired '+muDate(own)}</span>`:`<span class="hint">${vis?'Not in this collection':'Not yet in the collection'}</span>`}</p>
    ${own?`<blockquote class="col-label">${esc(colFill(a.l,n))}</blockquote>`:`<div class="col-hint"><p class="lbl">${a.r==='l'?'A whisper among collectors':a.r==='r'?'A clue from the archive':'How to earn it'}</p><p>${esc(colFill(a.h,n))}</p>${pr?`<p class="col-pr"><span class="bar"><i style="width:${(pr[0]/pr[1]*100).toFixed(1)}%"></i></span><span class="hint">${pr[0]} of ${pr[1]}</span></p>`:''}${a.q.ch?'<p class="hint">Chance plays a part in this one, but the archive never forgets a try.</p>':''}</div>`}
    ${own&&!vis?`<div class="row col-d-act"><button class="btn${pinned?' ghost':''}" data-act="col-pin" data-id="${a.id}">${pinned?'Unpin from the Nation page':'Pin to the Nation page'}</button><span class="hint">${pinned?'Shown on your Nation page.':pins.length>=3?'Three are pinned already. Unpin one first.':`${3-pins.length} of 3 pins free.`}</span></div>`:''}
   </div></div>`;
}

/* ───────── showcases on the Nation page and on visits ───────── */
function colShowcase(x,vis){
  const n=x.n,own=colOwned(n),pins=(n.colPin||[]).filter(id=>own[id]&&COL_BY_ID[id]).map(id=>COL_BY_ID[id]);
  return pins.length?`<div class="mu-cases mu-cases-sc">${pins.map(a=>`<div class="col-case own r-${a.r} col-static"><span class="col-glass">${colGlyph(a,false)}</span><span class="col-plq"><span class="col-nm">${esc(colName(a,n))}</span>${colRarChip(a)}</span><span class="col-sc-l">${esc(colFill(a.l,n))}</span></div>`).join('')}</div>`:'';
}
NATION_SECTIONS.push(nvTag('honours',(x,now)=>{
  const n=x.n;if(!n)return '';colBackfill();
  const k=collCount(n),sc=colShowcase(x,false);
  return `<section class="section mu-sc"><div class="mu-sc-h"><h2 class="h2">From the museum</h2><button class="btn ghost" data-act="go" data-v="museum">Visit the Museum of Progress</button></div>
    ${sc||`<p class="hint">${k?`${esc(muName(n))} holds ${k} of ${collTotal()} artefacts. Open one in the Collection and pin it to show it here.`:'The Museum of Progress collects artefacts as the nation makes history. Pin up to three to show them here.'}</p>`}</section>`;
}));
vsAdd('mu',(x,now)=>{
  const n=x&&x.n;if(!n)return '';
  const k=collCount(n),sc=x.npc?'':colShowcase(x,true);
  return `<section class="mu-visit"><div class="mu-sc-h"><div><p class="eyebrow">Museum</p><p class="mu-visit-n">${esc(muName(n))}</p><p class="hint">${x.npc?'The state collection and archive.':`${k} of ${collTotal()} artefacts · ${collSetsDone(n)===1?'one set':collSetsDone(n)+' sets'} complete`}</p></div><button class="btn ghost" data-act="mu-visit" data-id="${esc(x.id)}">Visit the museum of ${esc(n.name)}</button></div>${sc}</section>`;
});
VIEWS_EXT.museum=now=>museumView(now);
/* ───────── museum actions ───────── */
function colPinToggle(id){
  const n0=S.nation;if(!n0||!colOwned(n0)[id]||!COL_BY_ID[id])return;
  const n=clone(n0),was=(n.colPin||[]).filter(k=>colOwned(n0)[k]),p=was.filter(k=>k!==id);
  if(p.length===was.length){if(p.length>=3){toast('Three artefacts are pinned already. Unpin one first.');return;}p.push(id);}
  if(p.length)n.colPin=p;else delete n.colPin;
  commit(n);render();
  toast(p.includes(id)?`${cap1(colIn(COL_BY_ID[id],n))} is now on show on your Nation page.`:`${cap1(colIn(COL_BY_ID[id],n))} is back in its case.`);
}
function muRename(v){
  if(!S.nation)return;
  const c=colClean(v),n=clone(S.nation);
  if(c.length<2){S.muRenErr='Give the museum a name of at least two characters.';render();const i=document.getElementById('mu-name');if(i)i.focus();return;}
  if(c===muDefaultName(n))delete n.colNm;else n.colNm=c;
  S.muRen=false;S.muRenVal=null;S.muRenErr='';commit(n);render();toast(`The museum is now called ${c}.`);
}
function colFocus(sel){const el=document.querySelector(sel);if(el)try{el.focus({preventScroll:true});}catch(e){}}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act;
  if((a==='go'||a==='nt-go')&&el.dataset.v==='museum'){S.museumFor=null;S.colDetail=null;S.muRen=false;if(a==='nt-go')S.muHall='collection';return;}
  if(a==='mu-hall'){S.muHall=el.dataset.h;S.colDetail=null;render();muNavAfter(el);return;}
  if(a==='mu-visit'){const id=el.dataset.id;S.museumFor=id===myId()?null:id;S.muHall='entrance';S.colDetail=null;S.muRen=false;go('museum');return;}
  if(a==='col-open'){S.colDetail=el.dataset.id;render();colFocus('.col-sheet .col-x');return;}
  if(a==='col-close'){const id=S.colDetail;S.colDetail=null;render();colFocus(`.col-case[data-id="${id}"]`);return;}
  if(a==='col-pin'){colPinToggle(el.dataset.id);colFocus('.col-sheet .col-d-act .btn');return;}
  if(a==='col-f'){S.colF=Object.assign({own:'all',rar:'',set:''},S.colF||{});S.colF[el.dataset.k]=el.dataset.v;render();colFocus(`.col-filters [data-k="${el.dataset.k}"][data-v="${el.dataset.v}"]`);return;}
  if(a==='mu-ren'){S.muRen=true;S.muRenVal=null;S.muRenErr='';render();colFocus('#mu-name');return;}
  if(a==='mu-ren-cancel'){S.muRen=false;S.muRenVal=null;S.muRenErr='';render();colFocus('.mu-ren-btn');return;}
  if(a==='mu-ren-reset'){S.muRenVal=muDefaultName(S.nation);muRename(S.muRenVal);return;}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mu-name'){S.muRenVal=e.target.value;S.muRenErr='';}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cen-cmp'){S.censusCmp=e.target.value||null;render();const c=document.getElementById('cen-cmp');if(c)try{c.focus();}catch(_){}}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='col-fset'){S.colF=Object.assign({own:'all',rar:'',set:''},S.colF||{});S.colF.set=e.target.value;render();colFocus('#col-fset');}});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='mu-ren-form'){e.preventDefault();const i=document.getElementById('mu-name');muRename(i?i.value:'');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.colDetail&&S.view==='museum'){const id=S.colDetail;S.colDetail=null;render();colFocus(`.col-case[data-id="${id}"]`);}});

/* ───────── achievements: the honours register, prestige and its rewards (Round 4, A) ───────── */
/* A catalogue of achievements, each with a progress function that reads the nation's record (the
   tally, the census, the log and the rest) and a goal. They are checked in commit() through
   COMMIT_HOOKS and the first time each was met is kept in n.ach ({id: time}). Points from earned
   achievements make prestige, which climbs a ladder of ranks and unlocks cosmetics for the
   Customise page. A record that has never been checked is caught up quietly, with one toast. */
const ACH_TIER={b:{n:'Bronze',p:10},s:{n:'Silver',p:25},g:{n:'Gold',p:50},p:{n:'Platinum',p:100},x:{n:'Prismatic',p:200},o:{n:'Obsidian',p:500}};
const ACH_CATS=[['found','Founding & growth'],['law','Lawmaking'],['soc','Society'],['gov','Freedoms & government'],['eco','Economy & trade'],['land','Land & cities'],['bld','Buildings & wonders'],['exp','Exploration'],['war','War'],['dip','Peace & diplomacy'],['spy','Intelligence'],['games','The Meridian Games'],['cab','Cabinet & succession'],['mus','Museum & collections'],['press','The press'],['odd','Odd and secret']];
const ACH_CAT=Object.fromEntries(ACH_CATS);
/* each rank also brings a border for the nation card (ID_BD, in the same order) */
const ACH_RANKS=[[0,'Unregistered','Not yet in any ledger, though one clerk has heard of you.'],
  [50,'Form in Triplicate','Your paperwork exists, three times over.'],
  [100,'Duly Stamped','Approved, in principle, by somebody.'],
  [150,'Junior Clerk','Allowed to sharpen the pencils of more important nations.'],
  [200,'Signatory','Your name appears at the bottom of things now.'],
  [250,'Under-Secretary','Under it, admittedly, but a secretary all the same.'],
  [325,'Attaché','Sent to meetings, and occasionally listened to.'],
  [400,'Envoy','Given a flag for the car and told not to lose it.'],
  [500,'Footnote','Mentioned, briefly, in other nations’ histories.'],
  [625,'Name in the Minutes','Recorded as present, and spelled correctly at the second attempt.'],
  [750,'Minor Dignitary','Invited to the second reception, if not yet the first.'],
  [875,'Plus-One','Attends the gala as somebody’s guest, and eats well.'],
  [1000,'Mentioned in Dispatches','Turns up in other governments’ dispatches, usually near the end.'],
  [1250,'Person of Note','Ambassadors have started to remember your name.'],
  [1500,'Talk of the Embassies','Discussed over canapés in at least three languages.'],
  [1750,'Guest of Honour','Seated at the top table, facing the right way.'],
  [2000,'Grandee','Your portrait hangs in at least one foreign ministry.'],
  [2250,'Toast of the Capital','Toasted at dinners you were not invited to.'],
  [2500,'Luminary','Foreign newspapers have learned to spell your name.'],
  [2750,'Standing Invitation','The first reception sends your card without being asked.'],
  [3000,'Elder Statesman','Consulted by younger governments, then politely ignored.'],
  [3250,'Asked for an Opinion','Younger ministries write to ask what you would do, and keep the reply.'],
  [3500,'Eminence','Rivals check what you have done before deciding what to do.'],
  [3750,'Precedent','Clerks across the Reach settle arguments by looking up what you did.'],
  [4000,'Kingmaker','Two coronations checked with you first.'],
  [4250,'Quorum of One','Meetings wait until you arrive, and the minutes call it procedure.'],
  [4500,'Venerable','Spoken of with respect, and occasionally with alarm.'],
  [4750,'Safe Pair of Hands','Given the difficult file, because somebody has to be.'],
  [5000,'Colossus','Neighbours check which way your shadow falls before planning a picnic.'],
  [5250,'Benchmark','Other governments measure their year against yours, and sigh.'],
  [5500,'Paragon','Held up as an example, and now and then as a warning.'],
  [5750,'Head of the Table','No treaty is signed before somebody has asked where you are sitting.'],
  [6000,'Household Name','Mentioned over breakfast in nations you have never visited.'],
  [6375,'Authorised Biography','A life of you exists in three volumes, two of them accurate.'],
  [6750,'Living Legend','Schoolchildren across the Reach are examined on you.'],
  [7125,'Cast in Bronze','A bust of you stands in a hall where people queue for other reasons.'],
  [7500,'Monument','A square in four capitals bears your name, and a fountain in a fifth.'],
  [7875,'Named After You','A bridge, a soup and a variety of pear now carry your name.'],
  [8250,'Byword','Your name is now an adjective in four languages.'],
  [8625,'In the Dictionary','The lexicographers let you in, with two senses and a note on usage.'],
  [9000,'Folk Hero','Sung about in taverns across the Reach, inaccurately and at length.'],
  [9375,'Ballad in Nine Verses','Nine verses, a chorus, and a dance nobody manages sober.'],
  [9750,'Immortal of the Reach','Statues of you outnumber the pigeons that sit on them.'],
  [10125,'Public Holiday','A day off in your honour, and most of the Reach has forgotten why.'],
  [10500,'Celestial','A constellation now bears your name, though nobody agrees which one.'],
  [10875,'Carved in the Cliffs','Your profile was cut into a cliff face, slightly flattered.'],
  [11250,'Founding Myth','Historians argue about whether you existed at all.'],
  [11625,'Creation Story','Three nations teach that the Reach began with you, and argue about the weather.'],
  [12000,'Eternal','Nothing is left to prove, though you will try anyway.'],
  [12600,'Patron Saint of the Reach','Invoked by travellers, sailors and people looking for their keys.'],
  [13200,'Weather System','Other nations plan around you, like the seasons.'],
  [13800,'The Whole Atlas','Every map of the Reach is, in some sense, a map of you.'],
  [14400,'Standard Time','Clocks across the Reach are set by your noon.'],
  [15000,'Common Knowledge','Schoolchildren learn your borders before their own.'],
  [15600,'The Reach Itself','When people say “the Reach”, they increasingly mean you.'],
  [16200,'Fixed Star','Navigators steer by you, and arrive roughly where they meant to.'],
  [16800,'Law of Nature','Gravity was consulted, and agreed with you.'],
  [17400,'First Cause','Philosophers trace every argument in the Reach back to you, eventually.'],
  [18000,'The Edict Itself','Every decree ever signed was, in some sense, yours.'],
  [18600,'Prime Mover','Nothing in the Reach moves until you have moved first.'],
  [19200,'The Long Now','Historians have stopped dividing time into before and after you. It is all you.'],
  [19800,'Prismatic Throne','Light itself bends a little on its way past your capital.'],
  [20400,'Edictum Incarnate','The game, it turns out, was about you all along.'],
  [21000,'Beyond the Atlas','The maps ran out. You did not.'],
  [21600,'The Obsidian Crown','Forged in a volcano nobody else could find.'],
  [22200,'The Last Word','After you, nothing more needs to be said.'],
  [22800,'Postscript','It turned out there was one more thing to say.'],
  [23400,'The Blank Page','What comes next has not been written. You are holding the pen.'],
  [24000,'The First Line','You have written the first line of what comes next. Scholars already disagree about the comma.'],
  [24600,'Second Edition','Revised, enlarged and reprinted, with a new foreword by you about you.'],
  [25200,'Required Reading','Set for examination in every school of the Reach, and read by some of the pupils.'],
  [25800,'The Canon','Whatever else the Reach argues about, it no longer argues about you.'],
  [26400,'Illuminated Manuscript','Copied out by hand in gold leaf, by monks who asked to do it.'],
  [27000,'The Library of Everything','Every book in the Reach has a chapter about you, and the index is mostly you.'],
  [27600,'Read Aloud','Read aloud at bedtime in every nursery of the Reach, with all the voices.'],
  [28200,'Translated into Everything','Translated into every language of the Reach, and two that were invented to read you.'],
  [28800,'Quoted Out of Context','Quoted everywhere, mostly for things you never quite said.'],
  [29400,'Proverbial','Grandparents across the Reach have a saying about you for every occasion.'],
  [30000,'Mother Tongue','Children across the Reach learn to talk in your turns of phrase.'],
  [30600,'The Alphabet','The letters were put in a new order, so that your name comes first.'],
  [31200,'Written in the Stars','Astronomers found your name spelled out across the night sky, and checked it twice.'],
  [31800,'Once Upon a Time','Every story in the Reach now begins with you, and most of them end with you too.'],
  [32400,'Told and Retold','Every storyteller in the Reach tells your tale, and each one adds a dragon.'],
  [33000,'The Moral of the Story','Fables across the Reach end with a lesson drawn from your reign, usually about filing.'],
  [33600,'Legend Has It','Nobody agrees on what exactly you did, but everyone knows how it ended.'],
  [34200,'Happily Ever After','The storybooks of the Reach agree that you lived happily ever after, and so did your paperwork.'],
  [34800,'Back to Page One','The last page turned, and the whole Reach went straight back to the first to read it again.'],
  [35400,'The Second Reading','The Reach turned back to page one and found new jokes in it.'],
  [36000,'Dog-Eared','Every copy in the Reach falls open at your best chapter.'],
  [36600,'Marginalia','Readers have filled the margins with arguments about you.'],
  [37200,'The Annotated Edition','Your reign comes with footnotes now, and the footnotes have footnotes.'],
  [37800,'Set to Music','An opera in four acts, with a tenor who cannot quite reach your proclamation.'],
  [38400,'The Festival','A week of it every year, bunting in nine colours, and a pie named after your capital.'],
  [39000,'Played by an Actor','A touring company performs your life nightly, with one law cut for time.'],
  [39600,'Learned by Heart','Children across the Reach can recite you, mumbling the difficult parts.'],
  [40200,'The Anniversary','Clerks take the day off, and nobody has worked out how to stop them.'],
  [40800,'The Centenary','A hundred years of you, celebrated by people who were not there.'],
  [41400,'Beyond Living Memory','Nobody alive remembers the Reach without you, and they have stopped trying.'],
  [42000,'The Old Country','Nations founded since speak of you the way people speak of home.'],
  [42600,'The Source','Every history of the Reach opens by explaining that it opens with you.'],
  [43200,'Where It All Began','Visitors queue to see the room where you signed the first thing.'],
  [43800,'The Pen Passed On','You handed the pen to somebody else, and they signed your name by accident.'],
  [44400,'The Open Book','Nothing is hidden, nothing is finished, and the next page is already turning.'],
  [45000,'Volume Two','The first volume was full. The printers asked for a longer shelf, and then for a longer wall.'],
  [46000,'The Collected Works','Everything you ever signed, in forty volumes, with a ribbon in each to keep the reader’s place.'],
  [47000,'The Long Version','Told in full it takes a week. People bring sandwiches.'],
  [48000,'The Critical Edition','Nine scholars spent their careers on your commas and reached two conclusions.'],
  [49000,'A Wing of Your Own','The Grand Library built a wing for you, and then a corridor to reach the wing.'],
  [50000,'Fifty Thousand Footnotes','One for every point of prestige, and each of them is cited somewhere.'],
  [51000,'A Chair at Every University','Every university in the Reach has a chair in your name. None of them is comfortable.'],
  [52000,'The Unit of Measurement','Greatness is measured in you now. Most nations come to about a twelfth.'],
  [53000,'The Extra Month','The calendar ran out of days to celebrate you on, so a month was added.'],
  [54000,'A Continent of Your Own','Geographers found a gap on the globe and knew at once what to call it.'],
  [55000,'The Second Moon','Astronomers named a moon after you. The tides have been more punctual since.'],
  [56000,'North of Every Compass','Every compass in the Reach points at your capital, and the sailors have got used to it.'],
  [57000,'The Speed of Paperwork','Physicists have shown that nothing travels faster than your signature.'],
  [58000,'The Unwritten Constitution','No nation has written you into its laws. All of them behave as if they had.'],
  [59000,'The Standing Ovation','It began some years ago, and nobody has wanted to be the first to sit down.'],
  [60000,'The Keeper of the Keys','Every door in the Reach opens for you, and two of the walls have offered.'],
  [62000,'The Final Stamp','The ink pad ran dry on your file, and the stamp was retired with full honours.'],
  [64000,'The First Clerk','The one clerk who had heard of you at the start has written a memoir. It is mostly about you.'],
  [66000,'Filed Under Everything','There is a drawer for you in every cabinet, and in the last cabinet there is nothing else.'],
  [68000,'The Ledger Itself','You began in no ledger at all. Now there is only the one, and it is you.'],
  [69000,'The Light Left On','Somebody left a light on in your office years ago. Ships steer by it now.'],
  [70000,'Reflected Glory','Other nations polish their brass for the sake of what it shows of you.'],
  [71000,'Visible from the Moon','The astronauts were asked what they could see from up there. They said your name.'],
  [72000,'The Daylight Saved','The clocks went forward for you once, and nobody has dared to put them back.'],
  [73000,'The Northern Lights, Signed','The sky does this every winter now. Scholars have found your signature in the corner.'],
  [74000,'The Eclipse Postponed','An eclipse was due on your anniversary. It has applied for a later date.'],
  [75000,'Brilliance, Certified','It was measured, stamped and entered. The instrument has not worked since.'],
  [76000,'A Star by Appointment','A star asked to be named after you. There is a waiting list, and it is on it.'],
  [77000,'The Sun Asks First','It still rises every morning, but it sends the form round the evening before.'],
  [78000,'Light, in Triplicate','Let there be light, you wrote, and there was: a white copy, a yellow copy and a pink one.']];
const ACH_PRESTIGE={'a-gold':500,'f-stars':1000,'t-venerable':1500,'t-legendary':2500,'t-mythic':5000,'t-eternal':5500,...Object.fromEntries(ID_BD.slice(1).map(([id],i)=>[id,ACH_RANKS[i+1][0]]))};
const ACH=[],ACH_BY_ID={},ACH_BY_U={};
function achDef(c,id,t,n,d,g,f,o){const a=Object.assign({c,id,t,n,d,g,f},o||{});ACH.push(a);ACH_BY_ID[id]=a;if(a.u){ACH_BY_U[a.u]=a;const tw=achTwin(a.u);if(tw)ACH_BY_U[tw]=a;}for(const u of a.us||[])ACH_BY_U[u]=a;return a;}
/* an achievement's unlocks: u, and since 2026-12-05 any more it gives (us) */
function achUs(a){return a?(a.u?[a.u]:[]).concat(Array.isArray(a.us)?a.us:[]):[];}
/* an unlock that comes with a twin: the charge and the same icon as a flag emblem, both from one achievement */
function achTwin(u){const U=UNLOCKS[u];return U&&U.tw&&UNLOCKS[U.tw]?U.tw:'';}

/* what a progress function sees: the record, its id and a memo for costly figures */
function achCtx(n,id,now,me){return {n:n||{},id,now:now||Date.now(),me:!!me,npc:!!(n&&n.npc),m:{}};}
const achM=(x,k,f)=>k in x.m?x.m[k]:(x.m[k]=f());
const aT=(x,k)=>tallyOf(x.n,k);
const aHi=(x,k)=>{const r=tallyRange(x.n,k);return Math.max(r.max||0,(x.n.s&&x.n.s[k])||0);};
const aLo=(x,k)=>{const r=tallyRange(x.n,k);return Math.min(r.min==null?100:r.min,x.n.s&&typeof x.n.s[k]==='number'?x.n.s[k]:100);};
const aPol=(x,k)=>!!(x.n.policies&&x.n.policies[k]);
const aPolN=x=>Object.keys(x.n.policies||{}).length;
const aKeys=(x,pre)=>achM(x,'k:'+pre,()=>{const T=x.n.tly||{};return Object.keys(T).filter(k=>k.startsWith(pre)&&T[k]>0).length;});
const aLog=(x,f)=>(x.n.log||[]).some(l=>{try{return f(l);}catch(e){return false;}})?1:0;
const aDec=x=>x.npc?0:Math.max(aT(x,'iss'),decisions(x.n)||0);
const aCen=k=>(STATS[k]&&STATS[k].n)||k,aCls=x=>x.n.s?classify(x.n.s):'';
function aPeak(x){return achM(x,'peak',()=>x.npc?0:Math.max(aT(x,'peak'),x.n.peak||0,x.n.pop?popNow(x.n,x.now):0));}
function aHexes(x){return achM(x,'hex',()=>{try{const T=territory(),i=T.byId[x.id];return i===undefined?0:T.count[i];}catch(e){return 0;}});}
function aComps(x){return achM(x,'comps',()=>{try{const T=territory(),i=T.byId[x.id];if(i===undefined)return 0;const s=new Set();for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&MAP.comp[c]>=0)s.add(MAP.comp[c]);return s.size;}catch(e){return 0;}});}
function aStanding(x){return achM(x,'bld',()=>{const o={};for(const c of x.n.cities||[])for(const b of c.b||[])if(b.d<=x.now)o[b.k]=(o[b.k]||0)+1;return o;});}
const aBuilt=(x,k)=>Math.max(aT(x,'build:'+k),aStanding(x)[k]||0);
function aArmy(x){return achM(x,'army',()=>{if(x.npc)return 0;try{let p=armyPower(x.n);if(x.me&&!econOf(x.n)){const e=econOf(S.nation);if(e&&e.army)p*=e.army*(1+(e.drill||0));}return Math.max(1,Math.round(p*10));}catch(e){return 0;}});}
function aGdp(x){return achM(x,'gdp',()=>{if(x.npc)return 0;try{return gdp(x.n,x.now,x.id)||0;}catch(e){return 0;}});}
function aIncome(x){return achM(x,'inc',()=>{if(x.npc)return 0;try{return avgIncome(x.n,x.id)||0;}catch(e){return 0;}});}
function aDeals(x){return achM(x,'deals',()=>{try{return dealsOf(x.id).filter(d=>!d.sus).length;}catch(e){return 0;}});}
function aAlly(x){return achM(x,'ally',()=>{try{return Math.max(0,...alliancesOf(x.id).map(A=>A.members.length));}catch(e){return 0;}});}
function aFronts(x){return achM(x,'fronts',()=>{try{return allNations().filter(y=>y.id!==x.id&&pairWar(x.id,y.id).war).length;}catch(e){return 0;}});}
function aStock(x){return achM(x,'stock',()=>{if(x.npc)return 0;try{const st=x.n.stock?(x.me&&x.n!==S.nation?x.n.stock:stockNow(x.n,x.now)):null;return st?Math.min(...RES.map(r=>st[r]||0)):0;}catch(e){return 0;}});}
function aFriends(x){return Object.values(x.n.gw||{}).filter(v=>v>=25).length;}
function aMedals(x){const m=(x.n.games&&x.n.games.med)||{};return Math.max((m.g||0)+(m.s||0)+(m.b||0),aT(x,'medal:g')+aT(x,'medal:s')+aT(x,'medal:b'));}
function aGolds(x){const m=(x.n.games&&x.n.games.med)||{};return Math.max(m.g||0,aT(x,'medal:g'));}
function aClasses(x){return achM(x,'cls',()=>{const s=new Set([aCls(x)].filter(Boolean));for(const c of Array.isArray(x.n.gcs)?x.n.gcs:[])s.add(c);for(const h of x.n.hist||[]){try{s.add(classify(sOfH(h)));}catch(e){}}for(const l of x.n.log||[])if(l.k==='cat'){if(l.a)s.add(l.a);if(l.b)s.add(l.b);}return s.size;});}
function aBusy(x){const t=(x.n.answered||[]).filter(a=>a.o>=0&&a.t>0).map(a=>a.t).sort((a,b)=>a-b);let best=0,j=0;for(let i=0;i<t.length;i++){while(t[i]-t[j]>DAY)j++;best=Math.max(best,i-j+1);}return best;}
function aGoldWeek(x){let best=0;for(const l of x.n.log||[])if(l.k==='games'){const m=/(\d+) gold/.exec(l.fx||'');if(m)best=Math.max(best,+m[1]);}return best;}
function aDq(x){const g=x.n.games;if(!g||!Array.isArray(g.en))return 0;return g.en.some(e=>e.es&&(g.cl||[]).includes(e.e)&&dqOf(x.id,e.e))?1:0;}
function aCab(x){return achM(x,'cab',()=>{try{const c=cabOf(x.n);return PF_KEYS.map(p=>c[p]).filter(Boolean);}catch(e){return [];}});}
const aColl=f=>{try{const fn={count:typeof collCount==='function'?collCount:null,sets:typeof collSetsDone==='function'?collSetsDone:null,total:typeof collTotal==='function'?collTotal:null}[f];return fn;}catch(e){return null;}};
function achMuseum(){return !!aColl('count');}
const achYes=v=>v?1:0;
function achMoney(x){x=x||0;if(x>=999.5e12)return +(x/1e15).toFixed(x>=1e16?1:2)+' quadrillion';if(x>=999.5e9)return +(x/1e12).toFixed(x>=1e13?1:2)+' trillion';if(x>=1e9)return Math.round(x/1e9)+' billion';if(x>=1e6)return Math.round(x/1e6)+' million';return fmt0(x);}

/* a checklist of conditions: each part is [label, met] */
const achP=(lbl,ok)=>[lbl,!!ok];
const achPC=(x,k,min)=>achP(`${aCen(k)} ${min} or more (now ${Math.floor((x.n.s&&x.n.s[k])||0)})`,((x.n.s&&x.n.s[k])||0)>=min);
const achPP=(x,k)=>achP(`${POLICIES[k][0]} in force`,aPol(x,k));
function achParts(c,id,t,n,d,parts,o){return achDef(c,id,t,n,d,0,null,Object.assign({p:parts},o||{}));}

/* ── Founding & growth ── */
achDef('found','found-year0','b','Year Zero','Found a nation. The paperwork starts here.',1,x=>achYes(!x.npc&&x.n.founded&&x.n.name),{fm:'bool'});
achDef('found','found-settle','b','A Place on the Map','Settle your nation somewhere on the map of the Reach.',1,x=>achYes(cellOf(x.n.loc)>=0),{fm:'bool'});
achDef('found','found-ruler','b','A Name on the Door','Give your head of government a name in Settings.',1,x=>achYes(x.n.ruler),{fm:'bool'});
achDef('found','found-furnish','b','Fully Furnished','Choose a language, faith, national sport, national dish and anthem in Settings.',5,x=>['lang','faith','sport','dish','anthem'].filter(k=>x.n[k]).length);
achDef('found','found-lore','b','Founding Myths','Write three chapters of your national lore on the Statistics page.',3,x=>Object.keys(x.n.lore||{}).length);
achDef('found','found-lore6','s','Official Historian','Write all six chapters of your national lore. Embellishment is traditional.',6,x=>Object.keys(x.n.lore||{}).length);
[['pop-10','b','Standing Room',10,'Reach 10 million people.'],['pop-35','s','Great Power',35,'Reach 35 million people.'],['pop-100','g','Superpower',100,'Reach 100 million people.'],['pop-200','p','Two Hundred Million Opinions',200,'Reach 200 million people, every one of them with views on the bins.','t-great']]
  .forEach(([id,t,n,g,d,u])=>achDef('found',id,t,n,d,g,aPeak,{fm:'pop',u}));
[['age-1','b','First Birthday',1,'Keep your nation going for a year (two real days).'],['age-10','s','A Decade of Paperwork',10,'Reach ten years of age.'],['age-50','g','Golden Jubilee',50,'Reach fifty years of age. There will be bunting.'],['age-100','p','Centenary',100,'Reach a hundred years of age: two hundred real days in office.']]
  .forEach(([id,t,n,g,d])=>achDef('found',id,t,n,d,g,x=>x.npc||!x.n.founded?0:Math.floor(Math.max(0,x.now-x.n.founded)/YEAR_MS),{fm:'yr'}));

/* ── Lawmaking ── */
[['law-1','b','First Signature',1,'Make your first decision on an edict.'],['law-25','b','Rubber Stamp',25,'Make 25 decisions. The ink pad is holding up.'],['law-100','s','Order Paper',100,'Make 100 decisions, most of them on purpose.'],['law-300','g','The Lawgiver',300,'Make 300 decisions. The pen is mightier, and very tired.','t-lawgiver'],['law-750','p','Paper Mountain',750,'Make 750 decisions. The archive has asked for a second building.','s-gold']]
  .forEach(([id,t,n,g,d,u])=>achDef('law',id,t,n,d,g,aDec,{u}));
const ACH_TOPIC_N={econ:'Dismal Scientist',society:'Agony Aunt',rights:'Learned Friend',gov:'Constitutional Tinkerer',welfare:'Bedside Manner',nature:'Green Fingers',tech:'Early Adopter',culture:'Patron of the Arts',world:'Realpolitik',weird:'Curiouser and Curiouser'};
for(const [k,l] of ISSUE_TOPICS)achDef('law','law-t-'+k,'b',ACH_TOPIC_N[k]||l,`Decide 20 edicts on ${l.charAt(0).toLowerCase()+l.slice(1)}.`,20,x=>aT(x,'iss:'+k));
achDef('law','law-poly','s','Polymath','Decide at least five edicts in every one of the ten topics.',5,x=>Math.min(...ISSUE_TOPICS.map(([k])=>aT(x,'iss:'+k))));
achDef('law','law-every','g','Encyclopaedic','Decide at least twenty edicts in every topic.',20,x=>Math.min(...ISSUE_TOPICS.map(([k])=>aT(x,'iss:'+k))),{u:'a-violet'});
[['law-chain1','b','To Be Continued',1,'Decide a follow-up to an earlier decision.'],['law-chain10','s','Long-Running Saga',10,'Decide 10 follow-ups. The plot thickens, then thickens again.'],['law-chain30','g','Soap Opera',30,'Decide 30 follow-ups.']]
  .forEach(([id,t,n,g,d])=>achDef('law',id,t,n,d,g,x=>aT(x,'iss:chain')));
achDef('law','law-nb1','b','Over the Fence','Decide an edict involving one of your neighbours.',1,x=>aT(x,'iss:nb'));
achDef('law','law-nb10','s','Good Neighbour','Decide 10 edicts involving your neighbours.',10,x=>aT(x,'iss:nb'));
achDef('law','law-dismiss','b','Not My Department','Veto an edict without a vote.',1,x=>aT(x,'dismiss'));
achDef('law','law-dismiss25','s','In-Tray, Out-Tray','Veto 25 edicts.',25,x=>aT(x,'dismiss'),{sec:'Some problems solve themselves, if ignored with enough conviction.'});
achDef('law','law-busy','s','Midnight Oil','Make 20 decisions within 24 hours. Sleep is for the opposition.',20,aBusy);
achDef('law','law-zones','s','Keeper of the Hours','Settle the time-zone question in ‘Dawn, Eventually’. Unlocks the time-zone map overlay.',1,x=>achYes((x.n.answered||[]).some(a=>a.id==='g4-time-zones'&&a.o>=0)),{fm:'bool'});
achDef('law','law-night','b','Night Shift','Make a decision between two and five in the morning.',1,x=>achYes((x.n.answered||[]).some(a=>{if(a.o<0||!a.t)return false;const h=new Date(a.t).getHours();return h>=2&&h<5;})),{fm:'bool',sec:'The ministry never sleeps. Neither, it seems, do you.'});

/* ── Society: the census at its extremes ── */
[['happy','s','Cheerful to a Fault','Smiling is not yet compulsory.'],['health','s','Rude Health','The doctors are starting to worry about their own jobs.'],['edu','s','Brain Trust','Pub quizzes have become unwinnable.'],['safety','s','Nothing to See Here','The police have taken up knitting.'],['env','s','Breath of Fresh Air','The air is now worth bottling, and someone is.'],['wealth','s','Moneyed Classes','Even the pigeons have savings accounts.'],['equal','s','Fair Shares','Nobody can afford a bigger yacht than anyone else.'],['culture','s','High Culture','Opera tickets are now harder to get than visas.'],['tour','s','Wish You Were Here','The locals have started charging for directions.'],['sci','s','Rocket Science','The toasters are cleverer than some ministers.'],['weird','s','Delightfully Odd','Normality is now a niche interest.'],['relig','b','Halo Effect','The collection plates are getting heavier.'],['cons','b','Strait-Laced','Hemlines are under review.'],['mil','b','Boots on the Ground','The marching bands outnumber the orchestras.']]
  .forEach(([k,t,n,q])=>achDef('soc','soc-hi-'+k,t,n,`Raise ${aCen(k)} to 90. ${q}`,90,x=>aHi(x,k),{fm:'cen'}));
[['crime','s','Unlocked Doors',5,'Burglars have retrained as locksmiths.'],['corrupt','s','Clean Hands',5,'Brown envelopes are used only for letters.'],['relig','b','Godless and Proud',10,'Sunday is for lie-ins.'],['cons','b','Anything Goes',10,'And, by and large, it does.'],['mil','b','Swords to Ploughshares',10,'The tanks are now planters.']]
  .forEach(([k,t,n,g,q])=>achDef('soc','soc-lo-'+k,t,n,`Bring ${aCen(k)} down to ${g}. ${q}`,100-g,x=>100-aLo(x,k),{fm:'low'}));
[['crime','Wild West',90,'Somewhere, a pickpocket is having the year of their life.'],['corrupt','Brown Envelopes',90,'Everything is for sale here, including this hint.']]
  .forEach(([k,n,g,h])=>achDef('soc','soc-hi-'+k,'b',n,`Let ${aCen(k)} reach ${g}.`,g,x=>aHi(x,k),{fm:'cen',sec:h}));
[['env','Pea Souper',10,'The view from the capital is now largely theoretical.'],['happy','Grey Skies',10,'Even the national animal looks glum.']]
  .forEach(([k,n,g,h])=>achDef('soc','soc-lo-'+k,'b',n,`Let ${aCen(k)} fall to ${g}.`,100-g,x=>100-aLo(x,k),{fm:'low',sec:h}));
achParts('soc','soc-serene','g','Most Serene','Have Happiness and Safety both at 90 or more at the same time.',x=>[achPC(x,'happy',90),achPC(x,'safety',90)],{u:'t-serene'});
achParts('soc','soc-wise','g','Philosopher Kings','Have Education and Science & Technology both at 90 or more at the same time.',x=>[achPC(x,'edu',90),achPC(x,'sci',90)],{u:'t-wise'});
achParts('soc','soc-pious','g','Bells and Smells','Have Religiousness at 90 or more with a state religion in force.',x=>[achPC(x,'relig',90),achPP(x,'stateReligion')],{u:'t-pious'});
achParts('soc','soc-green','g','Green and Pleasant','Have Eco-Friendliness at 90 or more with at least 50 million people.',x=>[achPC(x,'env',90),achP(`50 million people (now ${x.n.pop?fmtPop(popNow(x.n,x.now)):'none'})`,x.n.pop&&popNow(x.n,x.now)>=50)],{u:'t-green'});
achDef('soc','soc-average','s','Perfectly Average','Have every census figure between 30 and 70 at the same time.',STAT_KEYS.length,x=>STAT_KEYS.filter(k=>x.n.s&&x.n.s[k]>=30&&x.n.s[k]<=70).length);
achDef('soc','soc-extreme','g','All or Nothing','Have five census figures at 95 or more, or 5 or less, at the same time.',5,x=>STAT_KEYS.filter(k=>x.n.s&&(x.n.s[k]>=95||x.n.s[k]<=5)).length);
const aOff=x=>STAT_KEYS.filter(k=>aHi(x,k)>=90||aLo(x,k)<=10).length;
[['soc-off1','b','Off the Scale',1],['soc-off5','s','Outlier',5],['soc-off10','g','Statistical Anomaly',10],['soc-off16','p','Bell Curve Breaker',16]]
  .forEach(([id,t,n,g])=>achDef('soc',id,t,n,`Push ${g===1?'a census figure':g+' different census figures'} to 90 or above, or 10 or below, at some point.`,g,aOff));
achDef('soc','soc-swing','s','Mood Swings','See one census figure both below 20 and above 80, at different times.',1,x=>achYes(STAT_KEYS.some(k=>aLo(x,k)<20&&aHi(x,k)>80)),{fm:'bool'});

/* ── Freedoms & government ── */
[['pol-5','b','On the Statute Book',5],['pol-15','s','Busy Parliament',15],['pol-30','g','Nanny State',30],['pol-50','p','The Rulebook',50]]
  .forEach(([id,t,n,g])=>achDef('gov',id,t,n,`Have ${g} policies in force at the same time.`,g,aPolN));
achDef('gov','gov-crown','s','Crowned','Adopt a monarchy. Someone will need a bigger hat.',1,x=>achYes(aPol(x,'monarchy')),{fm:'bool',u:'c-crown'});
achParts('gov','gov-assent','g','Royal Assent','Keep a monarchy and 25 policies in force at the same time.',x=>[achPP(x,'monarchy'),achP(`25 policies in force (now ${aPolN(x)})`,aPolN(x)>=25)],{u:'s-royal'});
achDef('gov','gov-uncrown','s','Off With Their Crowns','Repeal the monarchy by decree.',1,x=>aLog(x,l=>l.k==='repeal'&&l.a==='monarchy'),{fm:'bool',sec:'Heavy is the head that wears the crown, until it isn’t.'});
achDef('gov','gov-decree','b','By Decree','Repeal a policy by decree.',1,x=>aT(x,'log:repeal'));
achDef('gov','gov-decree10','s','Decree Absolute','Repeal 10 policies by decree.',10,x=>aT(x,'log:repeal'));
achParts('gov','gov-free','g','Land of the Free','Have Civil Rights, Economic Freedom and Political Freedom all at 85 or more at once.',x=>[achPC(x,'civil',85),achPC(x,'econ',85),achPC(x,'pol',85)],{u:'t-free'});
achDef('gov','gov-cat1','b','Reclassified','Change your classification.',1,x=>aT(x,'log:cat'));
achDef('gov','gov-cat10','s','Identity Crisis','Change your classification 10 times.',10,x=>aT(x,'log:cat'));
achDef('gov','gov-cats','g','Many Hats','Be classified as 8 different kinds of state over the years.',8,aClasses);
[['gov-scandi','s','Quietly Smug','Scandinavian Liberal Paradise'],['gov-utopia','b','A Cooperative for Everything','Left-wing Utopia'],['gov-capital','b','Low Taxes, Big Profits','Capitalist Paradise']]
  .forEach(([id,t,n,c])=>achDef('gov',id,t,n,`Become a ${c}.`,1,x=>achYes(aCls(x)===c||aLog(x,l=>l.k==='cat'&&l.b===c)),{fm:'bool'}));
[['gov-anarchy','Nobody in Charge','Anarchy','Nobody is in charge of this achievement.'],['gov-psycho','Free to Agree','Psychotic Dictatorship','Citizens are free to agree that this is a hint.']]
  .forEach(([id,n,c,h])=>achDef('gov',id,'s',n,`Become ${c==='Anarchy'?'an':'a'} ${c}.`,1,x=>achYes(aCls(x)===c||aLog(x,l=>l.k==='cat'&&l.b===c)),{fm:'bool',sec:h}));
achParts('gov','gov-silicon','g','Silicon Reach','Have Science & Technology at 90 or more with an AI Civil Service in force.',x=>[achPC(x,'sci',90),achPP(x,'aiCivilService')],{u:'p-circuit'});
achParts('gov','gov-turnout','s','Turnout Guaranteed','Have Compulsory Voting, Votes at Sixteen and Proportional Representation in force at once.',x=>[achPP(x,'compulsoryVoting'),achPP(x,'votesAt16'),achPP(x,'proportionalRep')]);
achDef('gov','gov-noelect','b','Date to Be Confirmed','Suspend elections indefinitely.',1,x=>achYes(aPol(x,'noElections')),{fm:'bool',sec:'The next election will be held at a time to be announced.'});

/* ── Economy & trade ── */
[['eco-trade1','b','Open for Business',1,'Sign a trade deal. Somebody, somewhere, wants your turnips.'],['eco-trade8','s','Trading Floor',8,'Sign 8 trade deals.'],['eco-trade25','g','The Merchant',25,'Sign 25 trade deals.','t-merchant']]
  .forEach(([id,t,n,g,d,u])=>achDef('eco',id,t,n,d,g,x=>aT(x,'log:trade'),{u}));
achDef('eco','eco-partners','s','Many Friends, Few Tariffs','Sign trade deals with 5 different nations.',5,x=>aKeys(x,'trade:'));
achDef('eco','eco-active4','s','Busy Docks','Have 4 trade deals running at once.',4,aDeals);
achDef('eco','eco-active8','g','Full Order Book','Have 8 trade deals running at once.',8,aDeals);
achDef('eco','eco-accept','b','Countersigned','Accept a trade offer from another player.',1,x=>aT(x,'dealok'),{mp:1});
[['eco-gdp1','b','Half a Trillion',5e11],['eco-gdp2','s','Two Trillion and Counting',2e12],['eco-gdp5','g','Gilded Age',5e12,'f-gilt'],['eco-gdp15','p','Bottomless Treasury',15e12]]
  .forEach(([id,t,n,g,u])=>achDef('eco',id,t,n,`Reach an economic output of ${achMoney(g)} a year.`,g,aGdp,{fm:'money',u}));
achDef('eco','eco-income','s','Comfortably Off','Raise average income to 50,000.',50000,aIncome,{fm:'inc'});
achDef('eco','eco-hoard','g','Strategic Hoard','Hold 400 of every resource, all at once.',STOCK_CAP,aStock,{u:'a-amber'});
achDef('eco','eco-haven','b','Tax Haven','Bring Income Tax down to 5%.',95,x=>100-aLo(x,'tax'),{fm:'low'});
achDef('eco','eco-taxing','b','Taxing Times','Raise Income Tax to 80%.',80,x=>aHi(x,'tax'),{fm:'cen'});

/* ── Land & cities ── */
const aClaims=x=>Math.max(aT(x,'claim'),(x.n.claims||[]).length);
[['land-claim1','b','Staking a Claim',1,'Spend a land credit on the map. Bring your own flag.'],['land-claim15','s','Manifest Paperwork',15,'Claim 15 hexes with land credits.'],['land-claim40','g','Surveyor General',40,'Claim 40 hexes with land credits.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aClaims));
[['land-hex30','b','Elbow Room',30],['land-hex60','s','Broad Acres',60],['land-hex100','g','Cartographer’s Delight',100,'t-cartographer'],['land-hex150','p','Wall-to-Wall',150],['land-hex300','p','Continental',300],['land-hex800','p','Half the Atlas',800]]
  .forEach(([id,t,n,g,u])=>achDef('land',id,t,n,`Hold ${g} hexes of land at once (${fmtArea(g)}).`,g,aHexes,{u}));
[['land-city2','b','Second City',2],['land-city4','s','Urban Sprawl',4],['land-city6','g','Conurbation',6],['land-city8','p','Metropolitan',8],['land-city12','g','Megalopolis',12],['land-city20','p','A Nation of Cities',20]]
  .forEach(([id,t,n,g])=>achDef('land',id,t,n,`Have ${g} cities, counting the capital.`,g,x=>(x.n.cities||[]).length));
const aRec=x=>Math.max(aT(x,'rec'),(x.n.rec||[]).length);
[['land-rec1','b','Land from the Sea',1,'Reclaim a hex from the sea.'],['land-rec5','s','Polder Geist',5,'Reclaim 5 hexes from the sea.'],['land-rec12','g','Neptune’s Landlord',12,'Reclaim 12 hexes from the sea.']]
  .forEach(([id,t,n,g,d])=>achDef('land',id,t,n,d,g,aRec));
achDef('land','land-cede','b','Good Fences','Cede a border hex to a neighbour, graciously or otherwise.',1,x=>aT(x,'log:cede'));
achDef('land','land-take','b','Border Adjustment','Annex a border hex from a neighbour.',1,x=>aT(x,'log:take'));
achDef('land','land-isles','s','Island Hopper','Hold land on 3 different landmasses.',3,aComps);

/* ── Buildings & wonders ── */
[['bld-1','b','Ribbon Cutting',1,'Complete a building. The scissors are ceremonial, the building mostly not.'],['bld-10','s','Scaffolding Season',10,'Complete 10 buildings.'],['bld-25','g','The Builder',25,'Complete 25 buildings.','t-builder']]
  .forEach(([id,t,n,g,d,u])=>achDef('bld',id,t,n,d,g,x=>Math.max(aT(x,'build'),Object.values(aStanding(x)).reduce((a,b)=>a+b,0)),{u}));
const ACH_PLAIN=Object.keys(BUILDINGS).filter(k=>!BUILDINGS[k].w),ACH_WONDERS=Object.keys(BUILDINGS).filter(k=>BUILDINGS[k].w);
achDef('bld','bld-all','p','The Full Set',`Complete every one of the ${ACH_PLAIN.length} ordinary building types at least once.`,ACH_PLAIN.length,x=>ACH_PLAIN.filter(k=>aBuilt(x,k)>0).length,{u:'c-hammer'});
[['cathedral','Cathedral Thinking'],['library','Shelf Life','c-book'],['colossus','Big in Bronze'],['wall','Good Walls'],['spaceport','Launch Window']]
  .forEach(([k,n,u])=>achDef('bld','bld-w-'+k,'g',n,`Complete the ${BUILDINGS[k].n}.`,1,x=>achYes(aBuilt(x,k)>0),{fm:'bool',u}));
achDef('bld','bld-wonders','p','Wonders of the Reach','Complete all five wonders.',ACH_WONDERS.length,x=>ACH_WONDERS.filter(k=>aBuilt(x,k)>0).length);
achDef('bld','bld-factory','g','Dark Satanic Mills','Have a Factory standing in 4 cities.',4,x=>aStanding(x).factory||0,{u:'e-gear'});
/* iron deposits, harbours and the stockpile (goods and iron balance) */
function aDeps(x){return achM(x,'deps',()=>{try{const T=territory(),i=T.byId[x.id];if(i===undefined)return 0;let k=0;for(let c=0;c<MAP.N;c++)if(IRON_DEP[c]&&T.owner[c]===i)k++;return k;}catch(e){return 0;}});}
function aLode(x){return achM(x,'lode',()=>{try{const T=territory(),i=T.byId[x.id];if(i===undefined)return 0;return cityState(T).all.some(ct=>ct.hi===i&&ct.active&&ct.done.includes('mine')&&ct.dist.some(c=>IRON_DEP[c]))?1:0;}catch(e){return 0;}});}
/* the stockpile's day comes from the economy, which knows the live record (S.nation) and not commit()'s copy of it: read
   from the copy it was 0, so the page showed these achievements as done and the next decision never recorded them */
const aRate=(x,r)=>{try{if(x.n.npc)return 0;const n=x.me&&S.nation&&x.n!==S.nation?S.nation:x.n;return Math.floor(stockRates(n)[r]||0);}catch(e){return 0;}};
const aHave=(x,r)=>{try{return x.n.npc?0:Math.floor(stockNow(x.n,x.now)[r]||0);}catch(e){return 0;}};
achDef('land','land-ore1','b','Strike It Rich','Hold a hex with a large iron deposit.',1,aDeps);
achDef('land','land-ore5','s','Seams of Iron','Hold 5 large iron deposits at once.',5,aDeps);
achDef('land','land-ore12','g','Iron Baron','Hold 12 large iron deposits at once.',12,aDeps);
achDef('bld','bld-lode','s','Mother Lode','Have an Iron Mine working a large iron deposit near its city.',1,aLode,{fm:'bool'});
achDef('bld','bld-orepit','b','Pits and Pieces','Complete Ore Pits in a city with no hills nearby.',1,x=>achYes(aBuilt(x,'orepit')>0),{fm:'bool'});
achDef('bld','bld-harb3','s','Port of Call','Have a Harbour standing in 3 cities.',3,x=>aStanding(x).harbour||0);
/* the four earned tinctures for the arms (CZ_TN_U), one achievement each: a lime green, a turquoise, a night blue and a shining gold */
achDef('bld','bld-lime','b','Lime Groves','Have Farm Estates standing in 3 cities.',3,x=>aStanding(x).farm||0,{u:'tn-lime'});
function aCoast(x){return achM(x,'coast',()=>{try{const T=territory(),i=T.byId[x.id];if(i===undefined)return 0;let k=0;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&MAP.T[c]>=2&&isCoastal(c))k++;return k;}catch(e){return 0;}});}
achDef('land','land-turq','s','Turquoise Coast','Hold 25 hexes on the water’s edge at once, by the sea or a lake.',25,aCoast,{u:'tn-turq'});
achDef('eco','eco-iron10','s','Ironworks of the Realm','Have your stockpile gain 10 iron a day.',10,x=>aRate(x,'iron'));
achDef('eco','eco-goods25','g','Workshop of the World','Have your stockpile gain 25 goods a day.',25,x=>aRate(x,'goods'));
achDef('eco','eco-iron300','s','Iron Reserve','Hold 300 iron in your stockpile at once.',300,x=>aHave(x,'iron'));
achDef('bld','bld-fortress','g','Fortress Nation','Have a Fortress standing in 4 cities.',4,x=>aStanding(x).fortress||0,{u:'f-iron'});
achDef('bld','bld-uni','s','Ivory Towers','Have a University standing in 3 cities.',3,x=>aStanding(x).university||0);
achParts('bld','bld-capital','s','No Vacancies','Put a finished building on every block of your capital.',blkAchParts);

/* ── Exploration ── */
[['exp-1','b','Pith Helmet',1,'Send an expedition and hear its report, however long it takes them.'],['exp-10','s','Seasoned Traveller',10,'Send 10 expeditions.'],['exp-25','g','The Explorer',25,'Send 25 expeditions.','t-explorer']]
  .forEach(([id,t,n,g,d,u])=>achDef('exp',id,t,n,d,g,x=>Math.max(aT(x,'exp'),(x.n.disc||[]).length),{u}));
const aFirst=x=>Math.max(aT(x,'first'),(x.n.disc||[]).filter(e=>e.f).length);
[['exp-first1','b','First Footprints',1,'Be the first nation to discover a site.'],['exp-first4','s','Name on the Map',4,'Make 4 first discoveries.'],['exp-first10','g','Here Be Us',10,'Make 10 first discoveries.']]
  .forEach(([id,t,n,g,d])=>achDef('exp',id,t,n,d,g,aFirst));
achDef('exp','exp-great','s','Remarkable!','Bring back a remarkable discovery.',1,x=>aT(x,'exp:great'));
const SITE_KS=Object.keys(SITE_KINDS).filter(k=>!SITE_KINDS[k].lost&&!SITE_KINDS[k].tribe),aKinds=x=>SITE_KS.filter(k=>aT(x,'site:'+k)>0).length;
achDef('exp','exp-kinds5','s','Field Guide','Find 5 different kinds of site.',5,aKinds);
achDef('exp','exp-kinds','p','Every Kind of Wonder',`Find all ${SITE_KS.length} kinds of site, from waterfalls to cliff monasteries.`,SITE_KS.length,aKinds,{u:'p-compass'});
achDef('exp','exp-colony','b','Long-Lost Cousins','Find a lost colony of your national animal.',1,x=>aT(x,'site:colony'));
achDef('exp','exp-wreck','b','Finders Keepers','Find a treasure wreck.',1,x=>aT(x,'site:wreck'));
achDef('exp','exp-peak','s','Summit Fever','Reach the only unclimbed peak in the Reach.',1,x=>aT(x,'site:peak'));
achDef('exp','exp-traces','b','Warmer, Warmer','Come home with traces of something three times.',3,x=>aT(x,'exp:traces'));
achDef('exp','exp-named','b','Christened','Give a name to a site you discovered first.',1,x=>achYes((x.n.disc||[]).some(e=>e.f&&e.nm)),{fm:'bool'});
achDef('exp','exp-lost5','b','Mislaid Again','Lose 5 expeditions.',5,x=>aT(x,'exp:lost'),{sec:'Somewhere out there, a search party is looking for the search party.'});
achDef('exp','exp-incident','b','Trespassers','Let your explorers stray onto another player’s land.',1,x=>aT(x,'log:incident'),{mp:1,sec:'Your explorers held the map upside down, and somebody noticed.'});

/* ── War ── */
achDef('war','war-declare','b','Casus Belli','Declare war on another nation. The reasons can be written up later.',1,x=>aT(x,'log:war'));
[['war-conq1','b','Map Revision',1,'Take a hex from an enemy.'],['war-conq10','s','Expansionist',10,'Take 10 hexes in war.'],['war-conq30','g','The Conqueror',30,'Take 30 hexes in war.','t-conqueror'],['war-conq75','p','The Mapmakers Can’t Keep Up',75,'Take 75 hexes in war.']]
  .forEach(([id,t,n,g,d,u])=>achDef('war',id,t,n,d,g,x=>aT(x,'conq'),{u}));
achDef('war','war-unbowed','g','The Unbowed','Have war declared on you by computer nations twice, and still be here.',2,x=>aT(x,'log:npcwar'),{u:'t-unbowed'});
[['war-army50','b','Standing Army',50],['war-army150','s','Parade Ground',150],['war-army400','g','Grand Army',400,'e-eagle']]
  .forEach(([id,t,n,g,u])=>achDef('war',id,t,n,`Field an army of ${g} brigades.`,g,aArmy,{u}));
achDef('war','war-fronts','s','Two-Front War','Be at war with two nations at once.',2,aFronts);
achDef('war','war-foes','s','Enemies List','Fight wars against 3 different nations.',3,x=>achM(x,'foes',()=>{const s=new Set();for(const k of Object.keys(x.n.tly||{}))if(/^(war|npcwar):/.test(k))s.add(k.split(':').slice(1).join(':'));for(const k of Object.keys(x.n.wars||{}))s.add(k);return s.size;}));
achDef('war','war-nuke','b','Mutually Assured','Keep a nuclear deterrent.',1,x=>achYes(aPol(x,'nuclearArsenal')),{fm:'bool'});
achDef('war','war-lost','b','Strategic Withdrawal','Lose a hex in war.',1,x=>aT(x,'lostc'),{sec:'The map has been redrawn, and not in your favour.'});

/* ── Peace & diplomacy ── */
[['dip-peace1','b','Olive Branch',1,'Make peace, and mean most of it.'],['dip-peace3','s','Shuttle Diplomacy',3,'Make peace 3 times.'],['dip-peace5','g','The Peacemaker',5,'Make peace 5 times. Some would say you keep starting them.','t-peacemaker']]
  .forEach(([id,t,n,g,d,u])=>achDef('dip',id,t,n,d,g,x=>aT(x,'log:peace'),{u}));
/* peace made, not offered: the terms of an offer (n.pterm) count only once the war with that nation is over (the other
   side accepted later); an offer that ends a war at once is in the log */
achDef('dip','dip-return','s','Magnanimous','Make peace and hand back the land you took.',1,x=>achYes(aLog(x,l=>l.k==='peace'&&l.fx==='return')||Object.entries(x.n.pterm||{}).some(([id,t])=>{if(t!=='return')return false;try{return !pairWar(x.id,id).war;}catch(e){return false;}})),{fm:'bool'});
achDef('dip','dip-alfound','b','Founding Member','Found an alliance.',1,x=>Math.max(aT(x,'log:alfound'),x.n.alli?1:0));
/* each nation once (the tally's aladmit:<id>): one let in again, or a computer nation removed and invited back, is no new member */
achDef('dip','dip-admit','s','Open Doors','Admit 3 members to your alliance.',3,x=>aKeys(x,'aladmit:'));
achDef('dip','dip-coalition','g','Grand Coalition','Belong to an alliance of 4 or more nations.',4,aAlly,{u:'c-sword'});
achDef('dip','dip-join','b','Joiner','Join another player’s alliance.',1,x=>aT(x,'log:aljoin'),{mp:1});
achDef('dip','dip-friend','b','Firm Friends','Build goodwill of 25 or more with another nation.',1,aFriends);
achDef('dip','dip-friends3','g','The Diplomat','Be firm friends with 3 nations at once.',3,aFriends,{u:'t-diplomat'});
achDef('dip','dip-dm1','b','Dear Sir or Madam','Send a letter to another nation.',1,x=>aT(x,'dm'),{u:'c-letter'});
achDef('dip','dip-dm30','s','Pen Pal','Send 30 letters.',30,x=>aT(x,'dm'));
achDef('dip','dip-dm6','s','Address Book','Write to 6 different nations.',6,x=>aKeys(x,'dm:'));
achDef('dip','dip-shared','b','A Word in Your Ear','Raise a matter with a neighbouring player.',1,x=>aT(x,'log:shared'),{mp:1});
achDef('dip','dip-reply','b','Reply All','Answer a matter a neighbouring player raised with you.',1,x=>aT(x,'log:reply'),{mp:1});

/* ── Intelligence ── */
[['spy-1','b','Cloak and Dagger',1,'Send a spy. Sunglasses are provided.'],['spy-20','s','Station Chief',20,'Send 20 spies.'],['spy-75','g','Old Spook',75,'Send 75 spies.']]
  .forEach(([id,t,n,g,d])=>achDef('spy',id,t,n,d,g,x=>aT(x,'spy')));
achDef('spy','spy-master','g','Masterstroke','Pull off a masterstroke with a spy.',1,x=>aT(x,'spy:master'),{u:'c-key'});
achDef('spy','spy-informant','s','Mole','Plant an informant in a rival’s high command.',1,x=>aT(x,'spy:informant'));
achDef('spy','spy-sabotage','s','Spanner in the Works','Carry out 3 acts of sabotage.',3,x=>aT(x,'spy:sabotage'));
achDef('spy','spy-theft','b','Borrowed Blueprints','Steal blueprints 3 times.',3,x=>aT(x,'spy:theft'));
achDef('spy','spy-nothing','b','Nothing to Report','Have 10 missions find nothing of interest.',10,x=>aT(x,'spy:nothing'));
achDef('spy','spy-all','p','The Spymaster',`Get every one of the ${Object.keys(INTEL).length} possible results from your spies, capture included.`,Object.keys(INTEL).length,x=>Object.keys(INTEL).filter(k=>aT(x,'spy:'+k)>0).length,{u:'t-spymaster'});
achParts('spy','spy-agencies','s','Spy versus Spy','Run a Foreign Intelligence Service and a Counter-Intelligence Bureau at once.',x=>[achPP(x,'spyAgency'),achPP(x,'counterIntel')]);
achDef('spy','spy-burned','b','Burned','Have 5 agents captured.',5,x=>aT(x,'spy:caught'),{sec:'Your agents have been asked, very firmly, to leave.'});

/* ── The Meridian Games ── */
[['games-1','b','Taking Part',1,'Compete in a Meridian Games. It is the taking part that counts, apparently.'],['games-5','s','Regulars',5,'Compete in 5 Games.'],['games-15','g','Old Campaigners',15,'Compete in 15 Games.']]
  .forEach(([id,t,n,g,d])=>achDef('games',id,t,n,d,g,x=>Math.max(aT(x,'games'),((x.n.games&&x.n.games.cl)||[]).length)));
[['games-m1','b','On the Podium',1,'Win a medal of any colour.'],['games-m10','s','Medal Haul',10,'Win 10 medals.'],['games-m25','g','Laurels',25,'Win 25 medals.','f-laurel'],['games-m60','p','Trophy Cabinet',60,'Win 60 medals. The cabinet will need a cabinet.']]
  .forEach(([id,t,n,g,d,u])=>achDef('games',id,t,n,d,g,aMedals,{u}));
achDef('games','games-g1','s','Top of the Podium','Win a gold medal.',1,aGolds);
achDef('games','games-g10','g','The Champion','Win 10 gold medals.',10,aGolds,{u:'t-champion'});
achDef('games','games-golden','g','Golden Week','Win 3 gold medals at a single Games.',3,aGoldWeek);
const GEV_KS=Object.keys(GAME_EVENTS);
achDef('games','games-every','p','All-Rounders',`Win a medal in every one of the ${GEV_KS.length} events.`,GEV_KS.length,x=>GEV_KS.filter(k=>aT(x,'medal:'+k+':g')+aT(x,'medal:'+k+':s')+aT(x,'medal:'+k+':b')>0).length);
[['chess','g','Grandmaster','c-owl'],['song','s','Key Change'],['regatta','s','Rule the Waves'],['tattoo','s','Pipes and Drums']]
  .forEach(([k,t,n,u])=>achDef('games','games-ev-'+k,t,n,`Win gold in the ${GAME_EVENTS[k].n}.`,1,x=>aT(x,'medal:'+k+':g'),{u}));
achDef('games','games-bid','b','Put In a Bid','Bid to host the Games.',1,x=>Math.max(aT(x,'log:bid'),((x.n.games&&x.n.games.bids)||[]).length?1:0));
achDef('games','games-host','s','Host City','Host the Meridian Games.',1,x=>aT(x,'log:host'));
achDef('games','games-host3','g','Permanent Venue','Host the Games 3 times.',3,x=>aT(x,'log:host'),{u:'c-bell'});
achDef('games','games-dq','s','Asterisk','Have your team disqualified for doping.',1,aDq,{fm:'bool',sec:'Your athletes were faster than physics allows.'});

/* ── Cabinet & succession ── */
[['cab-sack1','b','Clear Your Desk',1,'Sack a minister. Their potted plant may stay.'],['cab-sack5','s','Revolving Door',5,'Sack 5 ministers.'],['cab-sack15','g','Reshuffle Addict',15,'Sack 15 ministers.']]
  .forEach(([id,t,n,g,d])=>achDef('cab',id,t,n,d,g,x=>aT(x,'log:sack')));
achDef('cab','cab-retire1','b','Carriage Clock','See a minister or leader retire.',1,x=>aT(x,'log:retire'));
achDef('cab','cab-retire5','s','Long Service','See 5 retirements.',5,x=>aT(x,'log:retire'));
achDef('cab','cab-leader','s','The Torch Passes','Hand power to a new leader in a succession.',1,x=>aT(x,'log:leader'));
achDef('cab','cab-dynasty','g','Dynasty','Hand power to a new leader twice.',2,x=>aT(x,'log:leader'),{u:'e-crown'});
achDef('cab','cab-elder','b','Grey Eminence','Have a head of government aged 75 or more.',75,x=>x.npc?0:leaderAge(x.n),{fm:'age'});
achDef('cab','cab-talent','g','Cabinet of All the Talents','Have every minister at skill 4 or better.',PF_KEYS.length,x=>aCab(x).filter(m=>m.sk>=4).length);
achDef('cab','cab-loyal','s','Happy Families','Have every minister’s loyalty at 70 or more at once.',PF_KEYS.length,x=>aCab(x).filter(m=>m.lo>=70).length);
achDef('cab','cab-genius','b','Resident Genius','Have a genius in the cabinet.',1,x=>achYes(aCab(x).some(m=>(m.tr||[]).includes('genius'))),{fm:'bool'});
achDef('cab','cab-resign','b','Nobody Listens','Have a minister resign in protest.',1,x=>aT(x,'log:resign'),{sec:'Someone has handed in their notice, their keys and the office stapler.'});
achDef('cab','cab-plot','b','Et Tu?','Let a minister’s loyalty fall below 20.',1,x=>achYes(!x.npc&&aCab(x).some(m=>m.lo<20)),{fm:'bool',sec:'Somebody in the cabinet has started sharpening a letter opener.'});
achParts('cab','cab-rogues','s','Rogues’ Gallery','Have a corrupt, a gaffe-prone and an eccentric minister at the same time.',x=>['corrupt','gaffe','eccentric'].map(t=>achP(TRAITS[t][0]+' minister',aCab(x).some(m=>(m.tr||[]).includes(t)))),{sec:'Your cabinet photograph is being studied closely by satirists.'});

/* ── Museum & collections (built on the Museum's own functions, when present) ── */
const aCollN=(f,n)=>{const fn=aColl(f);if(!fn)return 0;try{return +fn(n)||0;}catch(e){return 0;}};
const aCollTotal=()=>Math.max(1,aCollN('total'));
[['mus-1','b','First Exhibit',1,'Add an artefact to the Museum of Progress.'],['mus-15','s','Glass Cases',15,'Collect 15 artefacts.'],['mus-50','g','Overflowing Storerooms',50,'Collect 50 artefacts. The overflow is in a corridor.']]
  .forEach(([id,t,n,g,d])=>achDef('mus',id,t,n,d,()=>Math.min(g,aCollTotal()),x=>x.npc?0:aCollN('count',x.n),{need:achMuseum}));
achDef('mus','mus-most','p','The Long Gallery','Collect three quarters of all the artefacts in the Reach.',()=>Math.ceil(aCollTotal()*0.75),x=>x.npc?0:aCollN('count',x.n),{need:achMuseum});
achDef('mus','mus-set1','s','Complete Set','Complete a collection set.',1,x=>x.npc?0:aCollN('sets',x.n),{need:achMuseum});
achDef('mus','mus-set5','g','Curatorial Rigour','Complete 5 collection sets.',5,x=>x.npc?0:aCollN('sets',x.n),{need:achMuseum,u:'c-harp'});

/* ── Odd and secret ── */
achParts('odd','odd-eccentric','g','Full Eccentric','Have Decimal Time, National Headwear and Legal Duelling in force at once.',x=>[achPP(x,'decimalTime'),achPP(x,'hats'),achPP(x,'legalDuelling')],{u:'t-eccentric'});
achParts('odd','odd-stars','g','Ad Astra','Complete the Space Port and keep a base on the Moon.',x=>[achP('Space Port completed',aBuilt(x,'spaceport')>0),achP(`${POLICIES.moonBase[0]} in force, or a colony on the Moon`,aPol(x,'moonBase')||!!(x.n.sp&&x.n.sp.moon))],{u:'p-stars'});
achDef('odd','odd-flag','b','Vexillologist','Redesign your national flag.',1,x=>aT(x,'log:flag'));
achDef('odd','odd-flag10','s','Vexillomaniac','Redesign your flag 10 times. The flagmakers send their thanks.',10,x=>aT(x,'log:flag'));
/* ── round two (2026-11-04): the newer parts of the game, longer careers and achievements about achievements ── */
const aNum=v=>Number.isFinite(+v)?+v:0;
/* building upgrades: per city, the blocks each finished building has (literals: the cities section defines CX_UG later) */
function aCxUps(x){return achM(x,'cxups',()=>{const o=[];for(const c of x.n.cities||[]){const r=[];for(const b of c.b||[]){try{if(b.d<=x.now&&cxUpgradable(b.k)){const t=b.tu&&b.tu.d<=x.now?b.tu.l:(b.tr|0);r.push((t>=2?(t-1)*5:0)+cxUps(b,x.now));}}catch(e){}}o.push(r);}return o;});}
const aCxLv=(x,min)=>aCxUps(x).flat().filter(v=>v>=min).length;
const aCxBlocks=x=>aCxUps(x).flat().reduce((s,v)=>s+v,0);
const aGifts=x=>achM(x,'wnd',()=>{const c=(x.n.wnd&&x.n.wnd.c)||{};return Object.values(c).reduce((s,v)=>s+Math.max(0,aNum(v)),0);});
const aAchN=x=>Object.keys(x.n.ach||{}).filter(id=>ACH_BY_ID[id]).length;
[['found-stk7','b','Creature of Habit',7,'Keep up a presence streak of 7 days.'],['found-stk30','s','Regular as Clockwork',30,'Keep up a presence streak of 30 days.'],['found-stk100','g','Part of the Furniture',100,'Keep up a presence streak of 100 days. The building staff have started saying good morning.']]
  .forEach(([id,t,n,g,d])=>achDef('found',id,t,n,d,g,x=>stkDays(x.n)));
[['found-desk1','b','In-Tray Zero',1,'Clear your daily desk.'],['found-desk25','s','Desk Jockey',25,'Clear your daily desk 25 times.'],['found-desk100','g','Permanent Secretary',100,'Clear your daily desk 100 times.']]
  .forEach(([id,t,n,g,d])=>achDef('found',id,t,n,d,g,x=>aNum(x.n.ddc)));
achDef('found','found-tut','g','Graduate of the Charter','Finish every part of the tutorial that pays a bonus: the main path, Build your future, your region and the ledger of ambitions.',1,x=>{try{return achYes(x.me&&tutBon().every(L=>tutChOf(x.n).includes(L.c)));}catch(e){return 0;}},{fm:'bool'});
[['bld-statue1','b','Chip Off the Old Block',1,'Give resources towards your region’s Great Statue.'],['bld-statue250','s','Patron of the Plinth',250,'Give 250 resources towards the Great Statue.'],['bld-statue1000','g','Bronze Benefactor',1000,'Give 1,000 resources towards the Great Statue.']]
  .forEach(([id,t,n,g,d])=>achDef('bld',id,t,n,d,g,aGifts));
achDef('soc','soc-ws1','b','Dear Mara','Answer the first letter from Willow Street.',1,x=>wsAnsN(x.n),{fm:'bool'});
achDef('soc','soc-ws8','g','Willow Street Regular','Answer eight letters from Willow Street.',8,x=>wsAnsN(x.n));
achDef('soc','soc-ws16','g','The Willow Street Papers','Answer the sixteenth and last letter from Willow Street, from Ada Bell.',1,x=>{const m=x.n&&x.n.wsm;return Number.isInteger(m)&&m>=2**15?1:0;},{fm:'bool'});
achDef('soc','soc-wsall','p','Every Letter Answered','Answer all sixteen letters from Willow Street, and file none unanswered.',16,x=>wsAnsN(x.n));
achDef('land','land-cxlv2','b','Extension Approved','Upgrade a building: its first block, the grey one.',1,x=>aCxLv(x,1),{fm:'bool'});
achDef('land','land-cxlv3','s','Top of the Range','Give a building all five upgrades, up to the gold block.',1,x=>aCxLv(x,5),{fm:'bool'});
achDef('land','land-cxlv10','g','Planning Permission','Have 10 buildings with the gold block.',10,x=>aCxLv(x,5));
achDef('land','land-gilt','g','All That Glitters','Have 15 buildings with the gold block. They catch the light from the next province.',15,x=>aCxLv(x,5),{u:'tn-gilt'});
/* building upgrades, round two (2026-11-06): one per colour, blocks in total, a rainbow, a gilded city */
[['bld-ug2','b','A Lick of Paint',2,'Give a building its green upgrade block, the second.'],['bld-ug3','b','Blue Ribbon',3,'Give a building its blue upgrade block, the third.'],['bld-ug4','s','Born to the Purple',4,'Give a building its purple upgrade block, the fourth.']]
  .forEach(([id,t,n,g,d])=>achDef('bld',id,t,n,d,1,x=>aCxLv(x,g),{fm:'bool'}));
[['bld-ugb10','b','Under Renovation',10,'Make 10 building upgrades, counting every coloured block.'],['bld-ugb50','s','Grand Refurbishment',50,'Make 50 building upgrades, counting every coloured block.'],['bld-ugb150','g','Gilt-Edged',150,'Make 150 building upgrades, counting every coloured block. The builders have bought a second van.']]
  .forEach(([id,t,n,g,d])=>achDef('bld',id,t,n,d,g,aCxBlocks));
achParts('bld','bld-ug-rainbow','s','Full Spectrum','Have a building at every colour at once: one with one upgrade (grey), one with two (green), three (blue), four (purple) and five (gold).',
  x=>{const f=new Set(aCxUps(x).flat());return ['grey','green','blue','purple','gold'].map((c,i)=>achP(`A building at ${c}, ${i+1} ${i?'upgrades':'upgrade'}`,f.has(i+1)));});
achDef('bld','bld-ug-city','g','Gilded City','Give every building in one city all five upgrades, with at least five buildings there that can be upgraded.',1,x=>achYes(aCxUps(x).some(r=>r.length>=5&&r.every(v=>v>=5))),{fm:'bool'});
achDef('bld','bld-ug-gold25','p','Midas Touch','Have 25 buildings with the gold block.',25,x=>aCxLv(x,5));
/* building tiers (2026-11-16): the first retool past gold, five of them, and a tier II building at gold again */
const aTiers=x=>achM(x,'tiers',()=>{const o=[];for(const c of x.n.cities||[])for(const b of c.b||[]){try{if(b.d<=x.now&&BUILDINGS[b.k]){const t=cxTier(b,x.now);if(t.t>=2)o.push(cxUps(b,x.now));}}catch(e){}}return o;});
achDef('bld','bld-tier2','s','Second Shift','Retool a building with all five upgrades to tier II.',1,x=>aTiers(x).length,{fm:'bool'});
achDef('bld','bld-tier5','g','Smokestack Skyline','Have five buildings at tier II.',5,x=>aTiers(x).length);
achDef('bld','bld-tier-gold','p','Gold on Gold','Give a tier II building all five of its new upgrades.',1,x=>achYes(aTiers(x).some(u=>u>=5)),{fm:'bool'});
achDef('law','law-1500','p','Statute Book of Babel','Make 1,500 decisions. Nobody has read all of them, including you.',1500,aDec);
achDef('law','law-dismiss100','g','Wastepaper Basket','Veto 100 edicts.',100,x=>aT(x,'dismiss'));
[['odd-ach50','s','Decorated',50,'Earn 50 achievements.'],['odd-ach150','g','Medal Rack',150,'Earn 150 achievements. Your jacket now clinks.'],['odd-ach250','p','Full Dress Uniform',250,'Earn 250 achievements.']]
  .forEach(([id,t,n,g,d])=>achDef('odd',id,t,n,d,g,aAchN));
achParts('odd','odd-pets','b','Pet Project','Have a Cat Curfew and Dog Licences in force at once.',x=>[achPP(x,'catCurfew'),achPP(x,'dogLicence')]);
achDef('odd','odd-wildlife','b','Protected Species','Protect your national animal by law.',1,x=>achYes(aPol(x,'wildlife')),{fm:'bool'});
achParts('odd','odd-weather','s','Weather Permitting','Run Weather Control and a Planetary Defence Force at once, and keep an eye on the sky.',x=>[achPP(x,'weatherControl'),achPP(x,'planetaryDefence')]);
achDef('odd','odd-rename','b','What’s in a Name?','Rename a city.',1,x=>aT(x,'log:cityren'));
achDef('odd','odd-here','g','I Was Here','Be one of the nations in Edictum when it reached 50 players, and open the gift.',1,x=>achYes(x.n.m50===1),{fm:'bool'});
achDef('odd','odd-here200','p','I Was Here at 200','Be one of the nations in Edictum when it reached 200 nations, and open one of its gifts.',1,x=>achYes(m200Bits(x.n)>0),{fm:'bool'});
achDef('odd','odd-here300','x','I Was Here at 300','Be one of the nations in Edictum when it reached 300 nations, and open one of its gifts.',1,x=>achYes(m300Bits(x.n)>0),{fm:'bool'});
achDef('odd','odd-here400','s','I Was Here at 400','Be one of the nations in Edictum when it reached 400 nations, and open the gift with this achievement in it.',1,x=>achYes((m400Bits(x.n)&2)===2),{fm:'bool'});
achDef('odd','odd-cz83','o','8.3 Billion, I Was Here','Be in Edictum when its nations passed 8.3 billion simulated citizens between them, and open the gift.',1,x=>achYes(cz83Got(x.n)),{fm:'bool',sec:'Some moments come only once. The honours office will not say which until it has passed.'});
achDef('odd','odd-here1000','o','One of the Thousand','Be one of the first 1,000 nations of Edictum, and open the gift with this achievement in it.',1,x=>achYes((m1000Bits(x.n)&16)===16),{fm:'bool',sec:'A thousand nations, and only one first thousand. The honours office counts them as they come.'});
achDef('odd','odd-ghost','b','Ghost Town','Abandon a city.',1,x=>aT(x,'log:cityab'),{sec:'The last one out turned off the lights.'});
achParts('odd','odd-siesta','b','Long Weekend','Have a Protected Siesta and a Four-Day Week at once.',x=>[achPP(x,'siesta'),achPP(x,'fourDay')],{sec:'Productivity is a state of mind, mostly asleep.'});
achParts('odd','odd-killjoy','b','Killjoy','Have Sugar Prohibition and a Junk Food Tax at once.',x=>[achPP(x,'sugarBan'),achPP(x,'junkFoodTax')],{sec:'Pudding is now a matter for the police.'});
achDef('odd','odd-motto','s','Strength Through Paperwork','Make 100 decisions under the motto you were born with: Strength Through Paperwork.',100,x=>x.n.motto==='Strength Through Paperwork'?aDec(x):0,{sec:'Some mottos are less a slogan than a prophecy.'});
achDef('odd','odd-pamphlet','s','The Pamphlet','Have no policies in force at all after 50 decisions.',1,x=>achYes(aDec(x)>=50&&aPolN(x)===0),{fm:'bool',sec:'The statute book is, at present, a leaflet.'});


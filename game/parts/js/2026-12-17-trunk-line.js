/* ───────── the region's ventures, part 3: the trunk line and the venture board (17 December 2026) ─────────
   docs/region-ventures.md, part 3.
   The trunk line (idea 3): the Assembly charters a railway between the capitals of two nations of the region, at least
   JV_TRUNK.min hexes apart (ASM_CATS.regtrunk, regionIdentity tl; the form checks the distance, the server has no map).
   The nations along it build it themselves, with railway ventures (a pair's or a regional line's legs) and sea tunnels,
   each nation's stations carried across it by its own railways (a computer nation's cities count as joined). While it
   runs from end to end every station city works JV_TRUNK.city more, inside the +30% a city may gain from ventures
   (jvCityFx), and every deal within the region flows JV_TRUNK.flow more (jvFlow). The region page shows its stretches,
   the map a gold band, the newspaper its opening; its builders earn The Iron Road and a postmark.
   The venture board (idea 6): a nation posts a call for partners (jvcalls/{uid}, functions/ventures.js jvCall): what it
   would build, from which of its cities, toward anyone, a direction or one nation, with a note. Others count themselves
   in; the caller proposes to one of them from the call (the record entry's cl), and the venture's agreement marks the
   call built. ───────── */

/* ── the trunk line ── */
const TL_RAILK=new Set(['rail','tunnel','bridge']),TL_KINDS=new Set(['rail','tunnel']);
const TL_MEMO={k:'',v:null,busy:false},TL_RAIL=new WeakMap(),TL_STATE=new WeakMap(),TL_COR=new WeakMap();
/* the charter, as the Assembly passed it ({a, b, na, nb, ti, c, by, bn, t}), or null. City output asks while cityState
   is still working the cities out: a call from inside the Assembly's own reading gets the last answer */
function tlDef(now=Date.now()){
  const k=REG.id+':'+Math.floor(now/60000)+':'+(ASM_IDENT.at||0);if(TL_MEMO.k===k||TL_MEMO.busy)return TL_MEMO.v;
  TL_MEMO.busy=true;let v=null;
  try{const o=asmIdent(now).tl;if(o&&typeof o.a==='string'&&typeof o.b==='string'&&o.a&&o.b&&o.a!==o.b)v=o;}catch(e){v=null;}
  finally{TL_MEMO.busy=false;}
  TL_MEMO.k=k;TL_MEMO.v=v;return v;
}
function tlForget(){TL_MEMO.k='';}
function tlName(def){return (def&&def.ti)||`The ${REG.name} Trunk Line`;}
/* nation hi's own railways: its finished rail, sea tunnel and bridge routes on the hexes still joined to an end
   (mpLiveCells), joined wherever two share a hex, as mpNets joins all its routes */
function tlRailNet(T,hi,now){
  let m=TL_RAIL.get(T);if(!m)TL_RAIL.set(T,m=new Map());const k=Math.floor(now/60000),hit=m.get(hi);if(hit&&hit.k===k)return hit.v;
  const x=T.list[hi],par=new Map(),find=c=>{let r=c;while(par.get(r)!==r)r=par.get(r);while(c!==r){const n=par.get(c);par.set(c,r);c=n;}return r;};
  const put=c=>{if(!par.has(c))par.set(c,c);},join=(a,b)=>{put(a);put(b);const p=find(a),q=find(b);if(p!==q)par.set(p,q);};
  for(const raw of (x&&!x.npc&&Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX)){
    const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.d<=now)||!TL_RAILK.has(r.k))continue;const live=mpLiveCells(r,T,hi);if(!live.length)continue;
    if(MP_WET(r.k)){if(live.length===2)join(live[0],live[1]);continue;}
    const L=new Set(live);let prev=-1;for(const c of r.path){if(L.has(c)){put(c);if(prev>=0)join(prev,c);prev=c;}else prev=-1;}
  }
  const v={same:(a,b)=>a===b||par.has(a)&&par.has(b)&&find(a)===find(b),root:c=>par.has(c)?find(c):null};
  m.set(hi,{k,v});return v;
}
/* where a station of nation hi stands on the line: its railways' network, or the city alone; a computer nation's one */
function tlHub(T,hi,c,now){const x=T.list[hi];if(!x)return null;if(x.npc)return hi+'#';const r=tlRailNet(T,hi,now).root(c);return hi+'#'+(r===null?'c'+c:r);}
/* the legs the line may run on: each leg of a railway venture (a pair's one, a regional line's between two stations)
   or a sea tunnel; open ones, or (built) every one built and not ended, open or not */
function tlLegs(T,now,built){
  const out=[];
  for(const V of JV.docs.values()){if(!TL_KINDS.has(V.k))continue;
    let ok=false;try{ok=built?!jvVoid(V)&&jvLive(V,now)&&now>=V.d&&now>=(V.rd||0):jvOpenAt(V,T,now);}catch(e){ok=false;}if(!ok)continue;
    const L=jvNowLine(V,now);
    for(let s=0;s+1<L.m.length;s++){const i=T.byId[L.m[s]],j=T.byId[L.m[s+1]];if(i===undefined||j===undefined)continue;out.push({V,s,i,j,ca:L.c[s],cb:L.c[s+1]});}
  }
  return out;
}
/* the fewest legs from one capital to the other ([leg], in order from a), or null */
function tlChain(T,def,now,built){
  const ia=T.byId[def.a],ib=T.byId[def.b];if(ia===undefined||ib===undefined||ia===ib)return null;
  const A=tlHub(T,ia,T.list[ia].cap,now),B=tlHub(T,ib,T.list[ib].cap,now),adj=new Map(),add=(h,e)=>{if(!adj.has(h))adj.set(h,[]);adj.get(h).push(e);};
  for(const g of tlLegs(T,now,built)){const p=tlHub(T,g.i,g.ca,now),q=tlHub(T,g.j,g.cb,now);if(!p||!q||p===q)continue;add(p,{to:q,g});add(q,{to:p,g});}
  const prev=new Map([[A,null]]),Q=[A];
  for(let k=0;k<Q.length&&!prev.has(B);k++)for(const e of adj.get(Q[k])||[])if(!prev.has(e.to)){prev.set(e.to,{h:Q[k],g:e.g});Q.push(e.to);}
  if(!prev.has(B))return null;
  const out=[];for(let h=B;prev.get(h);h=prev.get(h).h)out.unshift(prev.get(h).g);
  return out;
}
/* the line now: {def, st 'open' (it runs from end to end), 'paused' (every leg built, one closed or cut) or 'building',
   chain, stations [[cell, nation index]], builders [ids], ia, ib}; null with no charter or an end off the map */
function tlNow(T,now=Date.now()){
  const def=tlDef(now);if(!def||!T)return null;
  const k=JV.rev+':'+REG.id+':'+Math.floor(now/60000)+':'+def.c+':'+def.a+':'+def.b,hit=TL_STATE.get(T);if(hit&&hit.k===k)return hit.v;
  const ia=T.byId[def.a],ib=T.byId[def.b];let v=null;
  if(ia!==undefined&&ib!==undefined&&ia!==ib){
    let chain=JV.docs.size?tlChain(T,def,now,false):null,st='open';if(!chain){chain=JV.docs.size?tlChain(T,def,now,true):null;st=chain?'paused':'building';}
    const stations=[],seen=new Set(),put=(c,hi)=>{const q=hi+':'+c;if(!seen.has(q)){seen.add(q);stations.push([c,hi]);}};
    if(chain){put(T.list[ia].cap,ia);for(const g of chain){put(g.ca,g.i);put(g.cb,g.j);}put(T.list[ib].cap,ib);}
    v={def,st,chain,stations,builders:chain?[...new Set(chain.flatMap(g=>[T.list[g.i].id,T.list[g.j].id]))]:[],ia,ib};
  }
  TL_STATE.set(T,{k,v});return v;
}
/* the corridor: the cheapest way over the map from capital to capital, a hex of land 1 and of water JV_TRUNK.water
   (Dial's buckets), and the nations on it in order, each once ({path, seq}) */
function tlCorridor(T,ia,ib){
  let m=TL_COR.get(T);if(!m)TL_COR.set(T,m=new Map());const key=ia+':'+ib;if(m.has(key))return m.get(key);
  const s=T.list[ia].cap,t=T.list[ib].cap,N=MAP.T.length,W=JV_TRUNK.water,dist=new Int32Array(N).fill(-1),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),B=[[s]];
  dist[s]=0;let found=false;
  for(let d=0;d<B.length&&!found;d++){const b=B[d];if(!b)continue;
    for(let q=0;q<b.length;q++){const c=b[q];if(done[c]||dist[c]!==d)continue;done[c]=1;if(c===t){found=true;break;}
      for(let e=0;e<6;e++){const n=MAP.nbr[c*6+e];if(n<0||done[n])continue;const nd=d+(MAP.T[n]>=2?1:W);if(dist[n]<0||nd<dist[n]){dist[n]=nd;from[n]=c;(B[nd]||(B[nd]=[])).push(n);}}}}
  const path=[];if(found)for(let c=t;;c=from[c]){path.unshift(c);if(c===s||c<0)break;}
  const seq=[];for(const c of path){const o=T.owner[c];if(MAP.T[c]<2||!(o>=0)||seq[seq.length-1]===o)continue;const at=seq.indexOf(o);if(at>=0)seq.length=at+1;else seq.push(o);}
  const v={path,seq};m.set(key,v);return v;
}
/* a city's name on the line: the record's, a computer nation's, or the place */
function tlCityName(T,hi,c){
  const x=T.list[hi];if(!x)return terrName(c);
  if(x.npc){const o=npcCities(x.id).find(q=>q.c===c);return o&&o.nm?o.nm:terrName(c);}
  const o=cityList(x.n).find(q=>q&&q.c===c);return o?cityLabel(x.n,o):terrName(c);
}
/* the corridor's stretches: from each nation on it to the next, the best of their railway ventures and sea tunnels
   (open, being built, closed, offered) or none yet; and across each nation, whether its own railways join the station
   where the line comes in to the one where it goes out (at the ends, the capital) */
function tlStretches(T,now,tl){
  const C=tlCorridor(T,tl.ia,tl.ib),rank={open:4,building:3,paused:2,cut:2,offered:1},rows=[],across=[];
  const best=(p,q)=>{let b=null;
    for(const V of JV.docs.values()){if(!TL_KINDS.has(V.k))continue;let L;try{L=jvNowLine(V,now);}catch(e){continue;}
      for(let s=0;s+1<L.m.length;s++){const x=T.byId[L.m[s]],y=T.byId[L.m[s+1]];if(!(x===p&&y===q||x===q&&y===p))continue;
        let st='';try{st=jvOpenAt(V,T,now)?'open':jvState(V,T,now,false);}catch(e){st='';}if(st==='open'&&!jvOpenAt(V,T,now))st='cut';
        const r=rank[st]||0;if(r&&(!b||r>b.r))b={V,r,st,at:{[x]:L.c[s],[y]:L.c[s+1]}};}}
    return b;};
  for(let i=0;i+1<C.seq.length;i++){const p=C.seq[i],q=C.seq[i+1];rows.push({p,q,b:best(p,q)});}
  for(let i=0;i<C.seq.length;i++){const h=C.seq[i],x=T.list[h];if(!x||x.npc)continue;
    const inn=i?rows[i-1].b:null,out=i<rows.length?rows[i].b:null,built=b=>b&&b.r>=2;
    const c1=i===0?x.cap:built(inn)?inn.at[h]:null,c2=i===C.seq.length-1?x.cap:built(out)?out.at[h]:null;
    if(c1==null||c2==null||c1===c2)continue;
    if(!tlRailNet(T,h,now).same(c1,c2))across.push({h,c1,c2});}
  return {C,rows,across,open:rows.filter(r=>r.b&&r.b.st==='open').length};
}
/* what the line adds: a deal within the region flows more, and each station city works more (0860's hooks) */
jvTrunkFlow=function(a,b,T,now){if(!JV.docs.size||a===b||!T)return 0;const tl=tlNow(T,now||Date.now());return tl&&tl.st==='open'&&T.byId[a]!==undefined&&T.byId[b]!==undefined?JV_TRUNK.flow:0;};
jvTrunkCities=function(T,now){const tl=tlNow(T,now||Date.now());return tl&&tl.st==='open'?tl.stations:null;};
rgvCityLine=(f=>function(ct){const h=f.apply(this,arguments);if(!ct||!ct.jvtl)return h;
  return h+`<p class="hint rgv-cl tl-cl">${esc(`A station of ${tlName(tlDef())}: +${Math.round(JV_TRUNK.city*100)}% output while it runs from end to end${ct.jvcap?', inside the same limit':''}.`)}</p>`;})(rgvCityLine);

/* the Assembly's form (0200, 0210): the two ends, any two nations of the region, players or computer nations */
function tlEndName(id){if(!id)return '';const x=asmNpcOf(id);if(x)return x.name;const r=asmRecs().find(q=>q.id===id);return r?r.n.name:'';}
function tlDraftEnds(d){return {ta:d.ta||'',tb:d.tb||'',tan:tlEndName(d.ta),tbn:tlEndName(d.tb)};}
/* why the draft cannot go to the vote yet, or '' */
function tlDraftWhy(ta,tb,now=Date.now()){
  if(!ta||!tb)return 'Choose the two nations at the trunk line’s ends.';
  if(ta===tb)return 'Choose two different nations for the trunk line’s ends.';
  const T=territory(),ia=T.byId[ta],ib=T.byId[tb];
  for(const [id,i] of [[ta,ia],[tb,ib]])if(i===undefined)return `${tlEndName(id)||'That nation'} has no capital on the map.`;
  const d=hexDist(T.list[ia].cap,T.list[ib].cap);
  if(d<JV_TRUNK.min)return `Their capitals lie ${d} hexes apart. A trunk line joins two capitals at least ${JV_TRUNK.min} hexes apart.`;
  const tl=tlNow(T,now);if(tl&&tl.st!=='open')return `${tlName(tl.def)} does not run from end to end yet. The region charters its next trunk line once it does.`;
  return '';
}
/* the effect, and for a draft how far apart the capitals lie and which nations the corridor crosses */
function tlFxText(L){
  let s=`Once it runs from end to end, every station city on it works ${Math.round(JV_TRUNK.city*100)}% more, and every deal within the region flows ${Math.round(JV_TRUNK.flow*100)}% more. The nations along it build it with railway ventures and sea tunnels, each carried across a nation by that nation’s own railways.`;
  if(L&&L.c===undefined&&L.ta&&L.tb&&L.ta!==L.tb)try{const T=territory(),ia=T.byId[L.ta],ib=T.byId[L.tb];
    if(ia!==undefined&&ib!==undefined){const C=tlCorridor(T,ia,ib),mid=C.seq.slice(1,-1).map(h=>T.list[h].n.name);
      s+=` Their capitals lie ${hexDist(T.list[ia].cap,T.list[ib].cap)} hexes apart${mid.length?`, and its corridor runs through ${list(mid)}`:', with no nation between them'}.`;}}catch(e){}
  return s;
}
function tlFieldsHTML(d,ed){
  const st=asmState(Date.now()),pl=st.recs.slice().sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name))),np=npcsUp(null).slice().sort((a,b)=>a.name.localeCompare(b.name));
  const sel=(f,lab)=>{const v=d[f]||'',o=(id,nm)=>`<option value="${esc(id)}"${id===v?' selected':''}>${esc(nm)}</option>`;
    return `<div class="field"><label for="asm-${f}">${lab}</label><select class="input" id="asm-${f}" data-asm="${f}"${ed?' disabled':''}><option value="">Choose a nation…</option>${pl.length?`<optgroup label="Players">${pl.map(r=>o(r.id,r.n.name+(r.me?' (you)':''))).join('')}</optgroup>`:''}${np.length?`<optgroup label="Computer nations">${np.map(x=>o(x.id,x.name)).join('')}</optgroup>`:''}</select></div>`;};
  return `<div class="tl-ends">${sel('ta','One end: its capital')}${sel('tb','The other end: its capital')}</div><p class="hint">A trunk line joins two capitals at least ${JV_TRUNK.min} hexes apart. The region has one at a time.</p>`;
}
/* ready-made proposals ({R} the region, {A} and {B} the two ends) */
const TL_IDEAS=[['The {R} Trunk Line','One railway across the whole region, from {A} to {B}. Each nation along it builds its own stretch, and every station city on it prospers. Let us stop arguing about timetables and start laying track.'],
  ['The Iron Road','A trunk line from {A} to {B}, built stretch by stretch by the nations it passes. Goods move faster, deals flow better, and our grandchildren will complain about the same delays we do.'],
  ['The {A} and {B} Railway','Let the region charter a railway from the capital of {A} to the capital of {B}. Its builders will be remembered on a plaque, and its passengers on the platforms.']];
function tlIdea(d){
  if(!d||!d.ta||!d.tb||d.ta===d.tb)return null;const E=tlDraftEnds(d),R=TL_IDEAS[Math.floor(Math.random()*TL_IDEAS.length)];
  const fill=s=>s.replace(/\{R\}/g,REG.name).replace(/\{A\}/g,E.tan||'one end').replace(/\{B\}/g,E.tbn||'the other');
  return [fill(R[0]),fill(R[1])];
}

/* the region page: the line, its stretches and builders */
const TL_ST={open:['Open','ok'],building:['Being built',''],paused:['Closed by war','war'],cut:['Cut','war'],offered:['Offered','']};
function tlCardHTML(now=Date.now()){
  const T=territory(),tl=tlNow(T,now);if(!tl)return '';
  const def=tl.def,A=T.list[tl.ia],B=T.list[tl.ib],me=myId(),play=!!S.nation&&!OBS&&S.mode==='world';
  const ca=tlCityName(T,tl.ia,A.cap),cb=tlCityName(T,tl.ib,B.cap),pc=v=>Math.round(v*100);
  let body='';
  if(tl.st==='open'){
    body=`<p class="tl-big"><b>Open</b> <span class="hint">${tl.stations.length} stations, from ${esc(ca)} to ${esc(cb)}</span></p>
      <p>Every station city on it works ${pc(JV_TRUNK.city)}% more, and every deal within the region flows ${pc(JV_TRUNK.flow)}% more.</p>
      <p class="tl-plaque"><span>Built by</span> ${esc(list(tl.builders.map(nameOf)))}</p>`;
  }else{
    const R=tlStretches(T,now,tl),nm=h=>T.list[h].n.name;
    const rows=R.rows.map(r=>{const b=r.b,st=b?TL_ST[b.st]:['Planned',''],mine=play&&(T.list[r.p].id===me||T.list[r.q].id===me),other=T.list[r.p].id===me?T.list[r.q]:T.list[r.p];
      const when=b&&b.st==='building'?` until ${fmtDate(Math.max(b.V.d,b.V.rd||0))}`:'';
      const go=mine&&(!b||b.r<=1)&&!other.hid?`<button type="button" class="linkish small" data-act="tl-go" data-id="${esc(other.id)}">${b?'See it':'Propose it'}</button>`:'';
      return `<li class="tl-r${b?' tl-'+b.st:''}"><span>${esc(nm(r.p))} to ${esc(nm(r.q))}${b?` <span class="hint">${esc(jvName(b.V,now))}</span>`:''}</span><span><span class="chip ${st[1]}">${esc(st[0]+when)}</span>${go}</span></li>`;}).join('');
    const gaps=R.across.map(g=>`<li class="tl-r tl-gap"><span>Across ${esc(nm(g.h))}</span><span class="hint">needs its own railway from ${esc(tlCityName(T,g.h,g.c1))} to ${esc(tlCityName(T,g.h,g.c2))}</span></li>`).join('');
    body=`<p class="tl-big"><b>${R.open} of ${R.rows.length}</b> <span class="hint">${R.rows.length===1?'stretch':'stretches'} open, from ${esc(ca)} to ${esc(cb)}</span></p>
      ${tl.st==='paused'?`<p class="hint">Every leg of it is built, but one is closed or cut: it runs again once that one opens.</p>`:''}
      ${rows||gaps?`<ul class="tl-rows">${rows}${gaps}</ul>`:''}
      <p class="hint">Railway ventures and sea tunnels between the nations along it build it; any route that joins the two capitals counts, along the corridor or not. Once it runs from end to end, every station city works ${pc(JV_TRUNK.city)}% more and every deal within the region flows ${pc(JV_TRUNK.flow)}% more.</p>`;
  }
  return `<section class="rgn-card tl-card" aria-labelledby="tl-h"><p class="eyebrow">The region’s trunk line</p><h2 class="h3" id="tl-h">${esc(tlName(def))}</h2>
    <p class="hint">From ${esc(A.n.name)} to ${esc(B.n.name)}, chartered by the Assembly on ${esc(fmtDate(def.t||now))}${def.bn?` on the proposal of ${esc(def.bn)}`:''}.</p>${body}</section>`;
}
rgnOverview=(f=>function(){
  const h=f.apply(this,arguments);
  try{const c=tlCardHTML(Date.now())+jvcRegionHTML(Date.now());if(c&&typeof h==='string'){const at=h.lastIndexOf('</div>');return at>0?h.slice(0,at)+c+h.slice(at):h+c;}}catch(e){}
  return h;
})(rgnOverview);

/* the map: a gold band under the line's legs (built ones while it is not open), a dotted corridor until it opens */
function tlLegPath(g,now){const P=jvNowLine(g.V,now).path,a=P.indexOf(g.ca),b=P.indexOf(g.cb);return a<0||b<0?P:P.slice(Math.min(a,b),Math.max(a,b)+1);}
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  if(!mapOpt('mp-networks',true))return;const {g,T,s}=M,now=Date.now();let tl=null;try{tl=tlNow(T,now);}catch(e){return;}if(!tl)return;
  const line=P=>{g.beginPath();P.forEach((c,i)=>i?g.lineTo(MAP.cx[c],MAP.cy[c]):g.moveTo(MAP.cx[c],MAP.cy[c]));g.stroke();};
  g.save();g.lineCap='round';g.lineJoin='round';
  if(tl.chain){g.strokeStyle=tl.st==='open'?'rgba(201,162,39,.55)':'rgba(201,162,39,.3)';g.lineWidth=HEX_R*0.9;for(const leg of tl.chain)line(tlLegPath(leg,now));}
  if(tl.st!=='open'){let C=null;try{C=tlCorridor(T,tl.ia,tl.ib);}catch(e){C=null;}
    if(C&&C.path.length>1){g.setLineDash([HEX_R*0.25,HEX_R*0.45]);g.strokeStyle='rgba(160,124,20,.85)';g.lineWidth=Math.max(0.8,1.6/s);line(C.path);}}
  g.restore();
}});

/* the newspaper: the day it first ran from end to end (the last of its legs built, or the charter if later) */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||!JV.docs.size)return [];let T,tl=null;try{T=territory();tl=tlNow(T,Date.now());}catch(e){return [];}
  if(!tl||tl.st!=='open'||!tl.chain.length)return [];
  const t=Math.max(tl.def.t||0,...tl.chain.map(g=>Math.max(g.V.d||0,g.V.rd||0)));if(t<ctx.from||t>=ctx.to)return [];
  const A=T.list[tl.ia],B=T.list[tl.ib],ca=tlCityName(T,tl.ia,A.cap),cb=tlCityName(T,tl.ib,B.cap);
  return [{t,sec:'business',h:`${A.n.name} to ${B.n.name}, by rail`,b:`${tlName(tl.def)} ran from end to end for the first time today: ${tl.stations.length} stations from ${ca} to ${cb}, built by ${list(tl.builders.map(nameOf))}. The first through train arrived eleven minutes late, which the stationmasters called a triumph of punctuality.`,
    who:tl.builders.slice(0,6),w:6,k:'jvtl:'+(tl.def.c||0)}];
});

/* the honour and its postmark: a builder of the line the day it runs from end to end (tallied at a commit, as jvx) */
achDef('dip','dip-jvtl','g','The Iron Road','Help build your region’s trunk line: take part in one of its ventures on the day it first runs from end to end.',1,x=>aT(x,'jvtl'),{mp:1});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||OBS||S.mode!=='world'||!JV.docs.size||tallyOf(n,'jvtl'))return [];
  try{const tl=tlNow(territory(),now||Date.now());if(tl&&tl.st==='open'&&tl.builders.includes(myId()))gbBump(n,'jvtl',1,now||Date.now());}catch(e){}
  return [];
});
UNLOCKS['lm-trunk']={k:'postmark',n:'Trunk Line',src:'jvtl'};
UNLOCK_SOURCES.push({earned:n=>n&&!n.npc&&tallyOf(n,'jvtl')?['lm-trunk']:[],how:id=>id==='lm-trunk'?'Help build your region’s trunk line (Diplomacy › Ventures).':null});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='jvtl'?{label:'Open Ventures',view:'diplomacy',target:'#dp-p-ventures',setup:()=>{AL.tab='ventures';}}:f.apply(this,arguments);})(uxUnlockInfo);
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-trunk')return f.apply(this,arguments);
  return f.call(this,n,'lm-avion',t).replace('dm-pm lm-avion','dm-pm lm-trunk').replace('PAR AVION<small>BY AIR MAIL</small>','BY TRUNK LINE<small>PAR CHEMIN DE FER</small>');})(dmStampN);

/* ── the venture board ── */
const JVC_DIR={n:'the north',e:'the east',s:'the south',w:'the west'},JVC_KIND={road:'a border road',rail:'a border railway',bridge:'a toll bridge',tunnel:'a sea tunnel',lroad:'a regional road',lrail:'a regional railway',air:'a joint air route',lair:'a shared airline'},jvcAir=k=>k==='air'||k==='lair';
function jvcNorm(id,d){
  const R=JV_RULES.call;if(!d||typeof d.a!=='string'||d.a!==id||typeof d.reg!=='string'||!R.kinds.includes(d.k)||!Number.isInteger(d.c))return null;
  const ans=(Array.isArray(d.ans)?d.ans:[]).filter(x=>x&&typeof x.u==='string'&&x.u).slice(0,R.answers).map(x=>({u:x.u,nm:String(x.nm||'A nation').slice(0,80),t:Number(x.t)||0}));
  return {id,a:d.a,reg:d.reg,nm:String(d.nm||'A nation').slice(0,80),k:d.k,c:d.c,cn:String(d.cn||'its capital').slice(0,40),to:typeof d.to==='string'?d.to:'',tn:String(d.tn||'').slice(0,80),
    dir:R.dirs.includes(d.dir)?d.dir:'',x:String(d.x||'').slice(0,R.note),t:Number(d.t)||0,ex:Number(d.ex)||0,ans,st:d.st==='built'?'built':'open',bt:Number(d.bt)||0,bv:typeof d.bv==='string'?d.bv:''};
}
function jvcOpen(C,now){return !!C&&C.st==='open'&&C.ex>now;}
function jvcShown(C,now){return jvcOpen(C,now)||!!C&&C.st==='built'&&now-C.bt<JV_RULES.call.built;}
function jvcWhat(C){return `${JVC_KIND[C.k]} from ${C.cn}`;}
function jvcToward(C){return C.to?(C.tn||nameOf(C.to)):C.dir?'anyone to '+JVC_DIR[C.dir]:'anyone';}
/* whether a capital lies that way from the city: within 67.5° of it */
function jvcThatWay(c,cap,dir){
  const dx=MAP.cx[cap]-MAP.cx[c],dy=MAP.cy[cap]-MAP.cy[c],len=Math.hypot(dx,dy);if(!len)return false;
  const v={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]}[dir];return !v||(dx*v[0]+dy*v[1])/len>=0.38;
}
/* the region's calls, as the server keeps them */
function jvcConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;
  const reg=REG.id;if(JV.creg===reg&&JV.cunsub)return;
  if(JV.cunsub)try{JV.cunsub();}catch(e){}
  JV.creg=reg;JV.calls=new Map();
  try{JV.cunsub=S.db.collection('jvcalls').where('reg','==',reg).as('frontier.calls').onSnapshot(qs=>{
    const m=new Map();for(const d of qs.docs){try{const C=jvcNorm(d.id,d.data()||{});if(C)m.set(d.id,C);}catch(e){}}
    JV.calls=m;JV.crev=(JV.crev||0)+1;
    if(['diplomacy','region'].includes(S.view)&&!alTyping())quietRender();
  },()=>{});}catch(e){}
}
jvConnect=(f=>function(){const r=f.apply(this,arguments);try{jvcConnect();}catch(e){}return r;})(jvConnect);
const JVC_WHY=new Map();
/* why this nation cannot count itself in for a call, or '' */
function jvcWhyNot(C,T,now){
  const me=myId();
  if(C.to&&C.to!==me)return `A call for ${C.tn||nameOf(C.to)}.`;
  if(C.ans.length>=JV_RULES.call.answers&&!C.ans.some(a=>a.u===me))return 'It has all the answers it can take.';
  const i=T.byId[me],j=T.byId[C.a];if(i===undefined||j===undefined)return 'Not on the map.';
  if(C.dir&&!jvcThatWay(C.c,T.list[i].cap,C.dir))return `You do not lie to ${JVC_DIR[C.dir]} of ${C.cn}.`;
  /* a shared airline: a finished Airport of this nation, within reach of the one the call starts from (29 Dec 2026) */
  if(C.k==='lair'){const P=airPorts(T,now),H=P.at.get(C.c),mine=P.of.get(i)||[];
    if(!mine.length)return 'A shared airline needs a finished Airport of yours.';return !H||mine.some(B=>hexDist(H.c,B.c)<=airReach(H,B))?'':`None of your Airports is within reach of ${C.cn}.`;}
  if(C.k[0]==='l')return '';
  const key=C.id+':'+C.t+':'+JV.rev+':'+Math.floor(now/60000),hit=JVC_WHY.get(key);if(hit!==undefined)return hit;
  let why='';try{const site=jvSite(T,C.k,i,j);if(site&&site.why)why=site.why;}catch(e){why='';}
  if(JVC_WHY.size>200)JVC_WHY.clear();JVC_WHY.set(key,why);return why;
}
/* the Ventures tab: the board above the proposal form */
function jvcBoardHTML(T,now,busy){
  if(S.mode!=='world')return '';
  const me=myId(),mine=JV.calls.get(me),staff=typeof rgcMod==='function'&&rgcMod();
  const btn=(act,id,t,cls,dis)=>`<button type="button" class="btn ${cls||''} sm" data-act="${act}" data-id="${esc(id)}"${busy}${dis?' disabled':''}>${t}</button>`;
  const who=id=>{const x=findNation(id);return x?`${alFlag(x)}${nationLink(id,x.n.name,false)}${x.npc?'<span class="chip">Computer</span>':''}`:esc(nameOf(id));};
  const row=(C,acts,extra)=>`<li class="dpt-i jv-i jvc-i${JV.see===C.id?' flash':''}" id="jvc-${esc(C.id)}"><span class="dpt-n">${who(C.a)}</span><span class="dpt-k"><b>${esc(cap1(jvcWhat(C)))}</b> <span class="chip">${C.st==='built'?'Answered':'Partners wanted'}</span><span class="hint jv-x">${extra}</span></span><span class="dpt-a">${acts}</span></li>`;
  const calls=[...JV.calls.values()].filter(C=>C.a!==me&&jvcShown(C,now)&&!dmBlocked(C.a)).sort((a,b)=>b.t-a.t);
  const others=calls.map(C=>{
    const on=C.ans.some(a=>a.u===me),n=C.ans.length,why=C.st==='open'&&!on?jvcWhyNot(C,T,now):'';
    const rm=staff?(JV.crm===C.id?btn('jvc-rm',C.id,'Take it off the board','danger')+btn('jvc-rm-no',C.id,'Keep it','ghost'):btn('jvc-rm-ask',C.id,'Remove','ghost')):'';
    const acts=C.st==='built'?'':on?btn('jvc-no',C.id,'Withdraw my answer','ghost'):why?`<span class="hint">${esc(why)}</span>`:btn('jvc-yes',C.id,'Count me in');
    const V=C.st==='built'&&C.bv?JV.docs.get(C.bv):null;
    const extra=`${C.x?`“${esc(C.x)}” `:''}Toward ${esc(jvcToward(C))}. `+(C.st==='built'?`Agreed${V?`: ${esc(jvName(V,now))}`:''}.`:`${n?(n===1?'One nation counts itself in.':`${cap1(numWord(n))} nations count themselves in.`):'No answers yet.'} Open until ${esc(fmtDate(C.ex))}.`);
    return row(C,acts+rm,extra);}).join('');
  let own='';
  if(mine&&jvcShown(mine,now)){const C=mine,line=C.k[0]==='l';
    const ans=C.st==='open'&&C.ans.length?`<ul class="dpt-l">${C.ans.map(a=>`<li class="dpt-i jv-i"><span class="dpt-n">${who(a.u)}</span><span class="dpt-k">Counts itself in <span class="hint jv-x">${esc(fmtDate(a.t))}</span></span><span class="dpt-a">${findNation(a.u)?btn('jvc-propose',a.u,line?'Add as a station':'Propose to them'):''}</span></li>`).join('')}</ul>`:'';
    const V=C.st==='built'&&C.bv?JV.docs.get(C.bv):null;
    own=`<section class="section jvc-mine"><h2 class="h2">Your call for partners</h2><p><b>${esc(cap1(jvcWhat(C)))}</b>, toward ${esc(jvcToward(C))}.${C.x?` “${esc(C.x)}”`:''}</p>
      ${C.st==='built'?`<p class="hint">Answered: ${V?esc(jvName(V,now)):'a joint venture'} was agreed on ${esc(fmtDate(C.bt))}. You may post another call.</p>`
        :`${ans||'<p class="hint">No nation counts itself in yet.</p>'}<p class="hint">Open until ${esc(fmtDate(C.ex))}. Propose to one of them, and the call closes once the venture is agreed.</p><p>${btn('jvc-close','','Close the call','ghost')}</p>`}</section>`;}
  const can=!mine||!jvcOpen(mine,now),F=JV.cf||{};
  let form='';
  if(can&&!OBS){
    if(!F.on)form=`<p>${btn('jvc-form','','Ask the region for partners','ghost')} <span class="hint">Post a call on the board: free, open for ${JV_RULES.call.days} days, and announced in the region chat.</span></p>`;
    else{const air=jvcAir(F.k),all=cityList(S.nation),cities=air?all.filter(o=>airBld(o,now)):all,nats=T.list.filter(x=>x.id!==me&&!x.hid).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name)));
      const k=JV_RULES.call.kinds.includes(F.k)?F.k:'rail',c=cities.some(o=>o.c===+F.c)?+F.c:(cities[0]||{}).c,to=F.to||'';
      form=`<div class="dpt-form jvc-form"><label class="field"><span class="cz-flab">What to build</span><select class="input" id="jvc-k" data-jvc="k">${JV_RULES.call.kinds.map(q=>`<option value="${q}"${q===k?' selected':''}>${esc(cap1(JVC_KIND[q]))}</option>`).join('')}</select></label>
        <label class="field"><span class="cz-flab">From</span><select class="input" id="jvc-c" data-jvc="c">${cities.map(o=>`<option value="${o.c}"${o.c===c?' selected':''}>${esc(cityLabel(S.nation,o))}</option>`).join('')}</select></label>
        ${air&&!cities.length?'<p class="hint">You have no finished Airport to start from yet.</p>':''}<label class="field"><span class="cz-flab">Toward</span><select class="input" id="jvc-to" data-jvc="to"><option value="">Anyone</option><optgroup label="A direction">${Object.entries(JVC_DIR).map(([d,w])=>`<option value="d:${d}"${to==='d:'+d?' selected':''}>Anyone to ${w}</option>`).join('')}</optgroup>${nats.length?`<optgroup label="One nation">${nats.map(x=>`<option value="${esc(x.id)}"${to===x.id?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</optgroup>`:''}</select></label>
        <label class="field"><span class="cz-flab">A note <span class="hint">(up to ${JV_RULES.call.note} characters)</span></span><input class="input" id="jvc-x" data-jvc="x" maxlength="${JV_RULES.call.note}" value="${esc(F.x||'')}" placeholder="Steel ready, partners wanted for the coast line"></label>
        <div class="row">${btn('jvc-post','','Post the call','',!cities.length)}${btn('jvc-form-no','','Cancel','ghost')}<span class="hint">One call at a time. Answers bind no one: you choose whom to propose to.</span></div></div>`;}}
  if(!others&&!own&&!form)return '';
  return `${own}<section class="section jvc-board"><h2 class="h2">The venture board</h2>${others?`<ul class="dpt-l">${others}</ul>`:'<p class="muted">No other nation of the region is calling for partners just now.</p>'}${form}</section>`;
}
jvFormHTML=(f=>function(T,now,busy){let b='';try{b=jvcBoardHTML(T,now,busy);}catch(e){b='';}return b+f.apply(this,arguments);})(jvFormHTML);
/* the region page: the open calls */
function jvcRegionHTML(now){
  if(!JV.calls||!JV.calls.size)return '';const L=[...JV.calls.values()].filter(C=>jvcOpen(C,now)&&!dmBlocked(C.a)).sort((a,b)=>b.t-a.t);if(!L.length)return '';
  return `<section class="rgn-card jvc-card" aria-labelledby="jvc-h"><p class="eyebrow">Joint ventures</p><h2 class="h3" id="jvc-h">Partners wanted</h2><ul class="jvc-rl">${L.slice(0,6).map(C=>`<li><b>${esc(C.nm)}</b>: ${esc(jvcWhat(C))}, toward ${esc(jvcToward(C))}. <span class="hint">${C.ans.length?`${C.ans.length} counted in`:'No answers yet'}</span></li>`).join('')}</ul>
    ${S.nation&&!OBS&&S.mode==='world'?`<p><button type="button" class="linkish small" data-act="jvc-see" data-id="">The venture board ›</button></p>`:''}</section>`;
}
/* the call's announcement in the region chat (sys 'jvcall', functions/ventures.js), drawn as a card */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{if(!w&&o&&!o.sys&&(d.data()||{}).sys==='jvcall')o.sys='jvcall';}catch(e){}return o;})(rgcLineOf);
function jvcChatLine(m,by,me,mod){
  const i=esc(m.id),x=by&&by.get?by.get(m.a):null,mine=m.a===me,nm=x?x.n.name:m.nm,when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`,C=JV.calls.get(m.a),live=jvcOpen(C,Date.now())&&Math.abs(C.t-m.t)<120000;
  const who=x&&!x.npc&&!mine?`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(m.a)}">${esc(nm)}</button>`:`<b class="rgc-nm">${esc(nm)}</b>`;
  const items=(!mine&&!OBS?`<button type="button" role="menuitem" data-rgc="report" data-id="${i}">Report to the moderators</button>`:'')+(mine||mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">${mine?'Delete':'Remove the line'}</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${RGC.menu===m.id}" aria-haspopup="menu" aria-label="Options for the call of ${esc(nm)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${RGC.menu===m.id?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  return `<li class="rgc-l rgc-sys jvc-chat${mine?' me':''}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>Venture board · Partners wanted</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm${x?'':' rgc-nofl'}">${x?rgcFlagSVG(x.n.flag,'Flag of '+nm):''}</span><p class="rgc-x rgc-sx">${who}: ${esc(String(m.x||'').replace(/^Partners wanted: /,''))}</p>${menu}</div>`
    +(live&&!OBS&&S.mode==='world'&&S.nation?`<div class="rgc-sb"><button type="button" class="btn ghost small" data-act="jvc-see" data-id="${esc(m.a)}">${mine?'See your call':'See the call'}</button></div>`:'')
    +`${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,nm,mine):''}</li>`;
}
rgcLine=(f=>function(m,run,by,me,mod){if(m&&m.sys==='jvcall')return jvcChatLine(m,by,me,mod);return f.apply(this,arguments);})(rgcLine);
/* answers to this nation's call, and calls naming it, in the bell */
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation||!JV.calls||!JV.calls.size)return [];const me=myId(),out=[],C=JV.calls.get(me);
  if(jvcOpen(C,now))for(const a of C.ans.slice(-3))out.push({t:a.t,k:'venture',kl:'Joint ventures',txt:`${a.nm} counts itself in for your call: ${jvcWhat(C)}. Propose to it on the Ventures tab.`,go:'diplomacy'});
  for(const D of JV.calls.values())if(D.to===me&&jvcOpen(D,now)&&!D.ans.some(a=>a.u===me)&&!dmBlocked(D.a))out.push({t:D.t,k:'venture',kl:'Joint ventures',txt:`${D.nm} calls on you to build ${jvcWhat(D)}. Answer on the Ventures tab by ${fmtDate(D.ex)}.`,go:'diplomacy'});
  return out.slice(0,4);});
/* proposing from one's own call: the form filled in for that partner; the proposal carries cl, so the call closes when
   the venture is agreed */
function jvcPropose(uid){
  const C=JV.calls.get(myId());if(!C||!jvcOpen(C,Date.now()))return;
  /* an air route or a shared airline is proposed on the Air routes page, where the Airports are chosen */
  if(jvcAir(C.k)){airFromCall(C,uid);return;}
  JV.call=true;JV.msg='';
  if(C.k[0]==='l'){JV.k=C.k;JV.st=[uid,''];}else{JV.k=C.k;JV.to=uid;try{if(jvKindFor(territory(),uid)==='tunnel')JV.k='tunnel';}catch(e){}}
  AL.tab='ventures';render();setTimeout(()=>{const el=document.querySelector('.dpt-new');if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'});},0);
}
/* from the chat's card, the region page or the board's own link: the call on the Ventures tab, lit once. The chat's
   drawer closes: it would lie over the call's button */
function jvcSee(id){
  JV.see=id||'';AL.tab='ventures';if(RGC.open)try{rgcOpen(false,true);}catch(e){}
  if(S.view!=='diplomacy')go('diplomacy');else render();
  setTimeout(()=>{const el=document.getElementById(id?'jvc-'+id:'')||document.querySelector('.jvc-board,.jvc-mine');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center'});JV.see='';},60);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="jvc-"],[data-act="tl-go"]');if(!el||!S.nation)return;
  const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='tl-go'){JV.to=id;JV.k='rail';JV.call=false;JV.msg='';try{if(jvKindFor(territory(),id)==='tunnel')JV.k='tunnel';}catch(err){}AL.tab='ventures';if(S.view!=='diplomacy')go('diplomacy');else render();return;}
  if(a==='jvc-see')return jvcSee(id);
  if(a==='jvc-form'){JV.cf=Object.assign({},JV.cf,{on:true});render();return;}
  if(a==='jvc-form-no'){JV.cf={};render();return;}
  if(a==='jvc-post'){const F=JV.cf||{},cities=cityList(S.nation).filter(o=>!jvcAir(F.k)||airBld(o,Date.now())),c=cities.some(o=>o.c===+F.c)?+F.c:(cities[0]||{}).c,to=String(F.to||'');
    if(!Number.isInteger(c)){JV.msg='Choose the city the venture starts from.';render();return;}
    return jvAct('jvCall',{k:JV_RULES.call.kinds.includes(F.k)?F.k:'rail',c,to:to.startsWith('d:')?'':to,dir:to.startsWith('d:')?to.slice(2):'',x:String(F.x||'').trim().slice(0,JV_RULES.call.note)},
      r=>{if(r&&r.ok){JV.cf={};toast('Your call is on the board, and announced in the region chat.');}});}
  if(a==='jvc-yes'||a==='jvc-no')return jvAct('jvCallAnswer',{id,on:a==='jvc-yes'},r=>{if(r&&r.ok&&a==='jvc-yes')toast('You count yourself in. The caller chooses whom to propose to.');});
  if(a==='jvc-close')return jvAct('jvCallClose',{},()=>toast('Your call is off the board.'));
  if(a==='jvc-rm-ask'){JV.crm=id;render();return;}
  if(a==='jvc-rm-no'){JV.crm='';render();return;}
  if(a==='jvc-rm'){JV.crm='';return jvAct('jvCallClose',{id,reason:'Taken off the venture board by the moderators'},()=>toast('The call is off the board.'));}
  if(a==='jvc-propose')return jvcPropose(id);
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.id==='jv-to')JV.call=false;
  const f=t.dataset&&t.dataset.jvc;if(f&&f!=='x')JV.cf=Object.assign({},JV.cf,{[f]:t.value});
},true);
document.addEventListener('input',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.jvc==='x')JV.cf=Object.assign({},JV.cf,{x:t.value.slice(0,JV_RULES.call.note)});});

HELP_EXT.push({k:'jv-trunk',t:'The trunk line and the venture board',body:()=>`<p><b>The trunk line.</b> The Assembly may charter a railway between the capitals of two nations of the region, at least ${JV_TRUNK.min} hexes apart, one at a time. The nations along it build it themselves: railway ventures, regional railways and sea tunnels join one nation to the next, and each nation’s own railways carry the line from where it comes in to where it goes out (a computer nation’s cities count as joined).</p>
  <ul><li><b>While it runs from end to end:</b> every station city on it works ${Math.round(JV_TRUNK.city*100)}% more, inside the +${Math.round(JV_NET.cityMax*100)}% a city may gain from joint ventures, and every deal within the region flows ${Math.round(JV_TRUNK.flow*100)}% more.</li>
  <li><b>The region page</b> shows each stretch, open, being built, offered or planned, and where a nation still needs its own railway across. The map draws it in gold.</li>
  <li><b>Its builders</b> are named on its plaque, and earn the honour The Iron Road and the Trunk Line postmark.</li></ul>
  <p><b>The venture board.</b> On the Ventures tab, ask the region for partners: what you would build, from which city, toward anyone, a direction or one nation, with a short note. It is free, open for ${JV_RULES.call.days} days, and announced in the region chat. Other nations count themselves in; you choose whom to propose to, and the call closes once that venture is agreed. A call for a joint air route or a shared airline starts from a city with a finished Airport.</p>`});

jvProbe=(f=>function(){return Object.assign(f.apply(this,arguments),{JV_TRUNK,tlDef,tlForget,tlNow,tlChain,tlLegs,tlRailNet,tlCorridor,tlStretches,tlCardHTML,tlDraftWhy,tlFxText,tlIdea,tlDraftEnds,tlFieldsHTML,
  tlReload:()=>{asmIdentLoad(true);tlForget();},jvTrunkFlow,jvTrunkCities,jvFlow,jvcNorm,jvcOpen,jvcShown,jvcWhyNot,jvcBoardHTML,jvcRegionHTML,jvcChatLine,jvcThatWay,jvcPropose});})(jvProbe);

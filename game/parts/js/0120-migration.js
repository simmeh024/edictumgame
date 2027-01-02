/* ───────── migration ───────── */
/* People move toward nations that are richer, happier, freer, safer and healthier, within reach of
   their capital. Flows are worked out from everyone's records; a nation snapshots its own arrivals
   and departures at each commit (n.mig) and its population grows by the difference. Arrivals and
   departures are each capped at half of natural growth, so migration bends growth but never rules it. */
const MIG_RANGE=70;
let migMemo={T:null,k:'',v:null};
function migAppeal(x,T,i){
  const s=x.n.s;let a=0.3*s.wealth+0.18*s.happy+0.14*s.civil+0.1*(100-s.crime)+0.1*s.health+0.1*s.edu+0.08*s.pol;
  if(enemiesOf(x.id))a-=12;if(T.lost&&T.lost[i]>0)a-=8;if(!x.npc&&x.n.pk)a-=25*Math.max(0,popNow(x.n)/x.n.pk-0.85);a-=0.15*Math.max(0,s.tax-45);return a;
}
function enemiesOf(id){try{return allNations().some(y=>y.id!==id&&pairWar(id,y.id).war);}catch(e){return false;}}
function migration(){
  const T=territory();politics();const k=polMemo.k+'|'+Math.floor(Date.now()/60000);
  if(migMemo.T===T&&migMemo.k===k&&migMemo.v)return migMemo.v;
  const L=T.list.length,A=new Float64Array(L),pop=new Float64Array(L),war=new Uint8Array(L),now=Date.now();
  T.list.forEach((x,i)=>{pop[i]=popNow(x.n,now);A[i]=migAppeal(x,T,i);war[i]=enemiesOf(x.id)&&T.lost[i]>0?1:0;});
  const raw=[],rin=new Float64Array(L),rout=new Float64Array(L);
  let mb=null;try{const cs=cityState(T);mb=T.list.map((x,i)=>{const a=cs.agg&&cs.agg[i];return a&&a.mig||0;});}catch(e){mb=null;}
  for(let i=0;i<L;i++){if(!T.count[i])continue;const pi=pol(T.list[i].n),exit=pi.sealedBorders?0:pi.exitTax?0.5:pi.freeMovement?1.25:1;if(!exit)continue;
    for(let j=0;j<L;j++){if(i===j||!T.count[j])continue;const d=hexDist(T.list[i].cap,T.list[j].cap);if(d>MIG_RANGE||((war[i]||war[j])&&pairWar(T.list[i].id,T.list[j].id).war))continue;
      const gap=A[j]-A[i]-4;if(gap<=0&&!war[i])continue;const pj=pol(T.list[j].n);if(pj.sealedBorders)continue;const entry=Math.max(0.15,1+(pj.openBorders?0.8:0)+(pj.freeMovement?1.6:0)-(pj.borderWall?0.45:0))*(1+(mb?mb[j]:0));
      let f=0.0004*pop[i]*Math.max(gap,0)*Math.exp(-d/35)*entry*exit;if(war[i]&&!war[j])f=f*2.5+0.0006*pop[i]*Math.exp(-d/35)*entry;
      if(f<=1e-6)continue;raw.push({a:i,b:j,f,ref:!!war[i]});rin[j]+=f;rout[i]+=f;}}
  const cap=i=>{const x=T.list[i];return x.npc?0.5*Math.max(npcRate(x.n,now),0.002*pop[i]):0.5*Math.max(growth(x.n),0.004*pop[i]);};
  const fin=new Float64Array(L),fout=new Float64Array(L);for(let i=0;i<L;i++){fin[i]=rin[i]>0?Math.min(1,cap(i)*(1+(mb?mb[i]:0))/rin[i]):1;fout[i]=rout[i]>0?Math.min(1,cap(i)/rout[i]):1;}
  const flows=[],per=T.list.map(x=>({id:x.id,i:0,o:0,r:0,si:0,so:0,from:new Map(),to:new Map(),A:0}));
  for(const e of raw){const f=e.f*Math.min(fout[e.a],fin[e.b]);if(f<1e-6)continue;
    const sk=clamp(T.list[e.a].n.s.edu/100,0.1,0.9)*(pol(T.list[e.b].n).skilledVisas?1.5:1),sf=Math.min(0.95,sk*0.35)*f;
    flows.push({a:e.a,b:e.b,f,ref:e.ref});const A2=per[e.a],B2=per[e.b];A2.o+=f;A2.so+=sf;B2.i+=f;B2.si+=sf;if(e.ref)B2.r+=f;
    A2.to.set(B2.id,(A2.to.get(B2.id)||0)+f);B2.from.set(A2.id,(B2.from.get(A2.id)||0)+f);}
  per.forEach((p,i)=>{p.A=A[i];p.pop=pop[i];});
  const v={T,flows,per,byId:new Map(per.map(p=>[p.id,p]))};migMemo={T,k,v};return v;
}
function migSnap(n){
  if(!n||cellOf(n.loc)<0){delete n.mig;return;}
  const p=migration().byId.get(myId());if(!p){delete n.mig;return;}
  const top=m=>[...m].sort((a,b)=>b[1]-a[1])[0];const s=top(p.from),d=top(p.to),r=v=>Math.round(v*1e5)/1e5;
  n.mig={i:r(p.i),o:r(p.o),r:r(p.r),si:r(p.si),so:r(p.so),src:s?s[0]:'',dst:d?d[0]:''};
}
function migAccrue(n,now){
  const m=n.mig,at=n.mgAt||now,dt=Math.max(0,now-at)/DAY;
  if(m&&dt>0){n.mgc={i:Math.round(((n.mgc&&n.mgc.i)||0)*1e4+m.i*dt*1e4)/1e4,o:Math.round(((n.mgc&&n.mgc.o)||0)*1e4+m.o*dt*1e4)/1e4};}
  n.mgAt=now;
}
function migNet(n){if(n&&n.npc)return npcMig(n.id);const m=n&&n.mig;return m?(m.i||0)-(m.o||0):0;}
/* used by issue req functions */
function mig(n,tag){
  const m=n&&n.mig;if(!m)return false;const p=Math.max(0.1,n.pop||1);
  switch(tag){case 'in':return m.i>=0.004*p&&m.i>=0.4*m.o&&!!m.src;case 'out':return m.o>=0.003*p&&m.o>=0.4*m.i&&!!m.dst;case 'refugees':return m.r>=0.0015*p;case 'braindrain':return m.so-m.si>=0.0012*p;case 'braingain':return m.si-m.so>=0.0012*p;default:return false;}
}
const fmtPeople=m=>{const v=m*1e6;return v>=999.5e6?popAmt(m):v>=999.5e3?(v/1e6).toFixed(2)+' million':v>=1e4?Math.round(v/1e3).toLocaleString('en-US')+' thousand':Math.round(v).toLocaleString('en-US');};
function migrationTab(A,id){
  const M=migration(),p=M.byId.get(id),n=A.n,po=pol(n);
  if(!p)return `<div class="empty"><p class="empty-h">Not on the map yet</p><p>Migration starts once ${esc(n.name)} is settled.</p></div>`;
  const net=p.i-p.o,rk=[...M.per].filter(q=>M.T.count[M.T.byId[q.id]]).sort((a,b)=>b.A-a.A),rank=rk.findIndex(q=>q.id===id)+1;
  const tiles=[['Arriving a day',fmtPeople(p.i)],['Leaving a day',fmtPeople(p.o)],['Net migration a day',(net>=0?'+':'−')+fmtPeople(Math.abs(net))],['Refugees arriving a day',p.r>0?fmtPeople(p.r):'None'],['Skilled share of arrivals',p.i?pctS(p.si/p.i*100):'None arriving'],['Appeal to migrants',`#${rank} of ${rk.length}`]];
  const bars=(m,label)=>{const rows=[...m].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([q,f])=>{const x=findNation(q);return [x?x.n.name:'Elsewhere',f,fmtPeople(f)+' a day'];});return rows.length?stCard(label,hbars(rows)):stCard(label,'<p class="muted">Nobody, for now.</p>');};
  const mc=n.mgc||{i:0,o:0},border=po.sealedBorders?'Sealed: nobody leaves or arrives':po.freeMovement?'Free movement':po.openBorders?'Open borders':po.borderWall?'A walled border':'Ordinary controls';
  const rows=[['Born abroad, arrived since founding',n.npc?'—':fmtPeople(mc.i||0)],['Emigrated since founding',n.npc?'—':fmtPeople(mc.o||0)],['Skilled share of departures',p.o?pctS(p.so/p.o*100):'—'],['Border policy',border+(po.skilledVisas?', skilled worker visas':'')+(po.exitTax?', exit tax':'')]];
  if(typeof fxMigRow==='function')try{const fr=fxMigRow(id,n);if(fr)rows.push(fr);}catch(e){}
  const reg=[...M.per].filter(q=>M.T.count[M.T.byId[q.id]]).sort((a,b)=>(b.i-b.o)-(a.i-a.o));
  const regRows=reg.map(q=>{const x=findNation(q.id),nt=q.i-q.o;return `<tr${q.id===id?' class="on"':''}><th scope="row">${esc(x?x.n.name:q.id)}</th><td>${fmtPeople(q.i)}</td><td>${fmtPeople(q.o)}</td><td>${nt>=0?'+':'−'}${fmtPeople(Math.abs(nt))}</td></tr>`;}).join('');
  return `<div class="st-tiles">${tiles.map(([l,v])=>`<div class="fig"><span class="lbl">${l}</span><span class="fig-v st-v">${v}</span></div>`).join('')}</div>
    <div class="st-grid">${bars(p.from,'Where newcomers come from')}${bars(p.to,'Where emigrants go')}${stCard('People on the move',stTable(rows))}${stCard('Migration across the region',`<table class="st-table st-cols"><thead><tr><th scope="col">Nation</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Net</th></tr></thead><tbody>${regRows}</tbody></table><p class="hint" style="margin-top:8px">A day, at the current rate.</p>`)}</div>`;
}

/* ───────── the atlas: the region at any moment of its history ───────── */
/* Every border change is timestamped (founding, claims, conquests, cessions, reclaimed land,
   cities), so territory() can be replayed as of any time with TERR_AT set. */
var TERR_AT=null,atlasCache=new Map();
function territoryAt(at){TERR_AT=at;try{return territory();}finally{TERR_AT=null;}}
let atlasMemo={k:'',v:null};
function atlasData(){
  const docs=tradeDocs(),k=docs.map(([id,d])=>id+':'+(d.updatedAt||0)).join('|');
  if(atlasMemo.k===k&&atlasMemo.v)return atlasMemo.v;
  const key=new Set(),ev=[],nm=id=>{const x=findNation(id);return x?x.n.name:'a former nation';};
  for(const [id,d] of docs){
    if(!d||cellOf(d.loc)<0)continue;const N=d.name;
    if(d.founded){key.add(d.founded);ev.push({t:d.founded,txt:`${N} was founded on ${landName(capHome(d))}.`});}
    const cl=new Map();for(const e of d.claims||[]){key.add(e.t);const b=Math.floor(e.t/3600e3);cl.set(b,(cl.get(b)||{t:e.t,k:0}));const o=cl.get(b);o.k++;o.t=Math.max(o.t,e.t);}
    for(const o of cl.values())ev.push({t:o.t,txt:`${N} expanded by ${o.k} ${o.k===1?'hex':'hexes'}.`});
    for(const e of d.conq||[]){key.add(e.t);ev.push({t:e.t,txt:e.n?`${nm(e.n)} took a hex on ${landName(e.c)} from ${N}.`:`${N} took a hex on ${landName(e.c)} by force.`});}
    for(const e of d.bx||[]){key.add(e.t);ev.push({t:e.t,txt:e.fr===id?(e.wr===1?`${N} handed ${nm(e.to)} a hex on ${landName(e.c)} taken in war.`:e.ci===1?`${N} handed ${nm(e.to)} a city on ${landName(e.c)}, as it demanded.`:`${N} ceded a hex on ${landName(e.c)} to ${nm(e.to)}.`):`${N} annexed a hex on ${landName(e.c)} from ${nm(e.fr)}.`});}
    const rc=new Map();for(const e of d.rec||[]){key.add(e.t);const b=Math.floor(e.t/60000);const o=rc.get(b)||{t:e.t,k:0,c:e.c};o.k++;rc.set(b,o);}
    for(const o of rc.values())ev.push({t:o.t,txt:`${N} reclaimed ${o.k===1?'a hex':o.k+' hexes'} from the sea off ${shoreName(o.c)}.`});
    const ir=new Map();for(const e of Array.isArray(d.isl)?d.isl:[]){if(!e||ir.has(e.i))continue;key.add(e.t);ir.set(e.i,e.t);}
    for(const [k,t] of ir)ev.push({t,txt:`${N} raised ${typeof islClean==='function'&&islClean(d.isn&&d.isn[k])||'an artificial island'} from the sea.`});
    {const X=Array.isArray(d.isx)?d.isx.filter(e=>e&&typeof e.t==='number'):[],nmI=k=>typeof islClean==='function'&&islClean(d.isn&&d.isn[k])||'an artificial island';
      for(const kind of ['b','g']){const a=X.filter(e=>e.k===kind);if(!a.length)continue;const t=Math.min(...a.map(e=>e.t));key.add(t);
        ev.push({t,txt:kind==='b'?`${N} joined ${nmI(a[0].i)} to the mainland with ${typeof islClean==='function'&&islClean(d.isw&&d.isw.bn)||'a land bridge'}.`:`${N} added ${a.length===1?'a hex':a.length+' hexes'} of land to ${nmI(a[0].i)}.`});}}
    for(const c of d.cities||[])if(c.t&&c.c!==capHome(d)){key.add(c.t);ev.push({t:c.t,txt:`${N} founded the city of ${c.nm||c.c===cellOf(d.loc)&&d.capital||'a new city'}.`});}
    capMoves(d).forEach((m,i,L)=>{const to=i+1<L.length?L[i+1].c:cellOf(d.loc),q=(d.cities||[]).find(c=>c&&c.c===to);key.add(m.t);ev.push({t:m.t,txt:`${N} moved its capital to ${q&&cityLabel(d,q)||landName(to)}.`});});
    for(const e of d.disc||[])if(e.f)ev.push({t:e.t,txt:`${N} discovered ${e.nm||siteDefault(e.s)}.`});
  }
  const keys=[...key].filter(t=>t>0).sort((a,b)=>a-b),now=Date.now();
  const start=keys.length?keys[0]:now;
  ev.sort((a,b)=>a.t-b.t);
  const v={keys,ev,start,end:now};atlasMemo={k,v};return v;
}
function atlasKey(t){const K=atlasData().keys;let lo=0,hi=K.length-1,r=K.length?K[0]:t;while(lo<=hi){const m=(lo+hi)>>1;if(K[m]<=t){r=K[m];lo=m+1;}else hi=m-1;}return r;}
function atlasTerr(){const D=atlasData(),t=S.atlasT==null?D.end:S.atlasT;return t>=D.end-1000?territory():territoryAt(atlasKey(t));}
function atlasYear(t){const D=atlasData();return Math.max(1,Math.floor((t-D.start)/YEAR_MS)+1);}
function atlasCaption(){const D=atlasData(),t=S.atlasT==null?D.end:S.atlasT;return `Year ${atlasYear(t)} · ${fmtDate(t)}, ${fmtTime(t)}${atlasEvAt(t)}`;}
function atlasSide(){
  const D=atlasData(),t=S.atlasT==null?D.end:S.atlasT,T=atlasTerr(),Tn=territory();
  const past=D.ev.filter(e=>e.t<=t).slice(-10).reverse();
  const chron=past.length?`<ol class="tl">${past.map(e=>`<li${e.t===t?' class="tl-now"':''}><span class="tl-y">Year ${atlasYear(e.t)}</span><span class="tl-d">${fmtDate(e.t)}</span><span class="tl-x">${esc(e.txt)}</span></li>`).join('')}</ol>`:'<p class="muted">Before records began, the computer nations already held their land.</p>';
  const rows=Tn.list.map((x,i)=>{const j=T.byId[x.id],then=j===undefined?0:T.count[j],now2=Tn.count[i];return {x,then,now2};}).filter(r=>r.then||r.now2).sort((a,b)=>b.now2-a.now2);
  const tbl=`<table class="st-table st-cols atlas-tbl"><thead><tr><th scope="col">Nation</th><th scope="col">Then</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>${rows.map(r=>{const dd=r.now2-r.then;return `<tr${r.x.me?' class="on"':''}><th scope="row">${esc(r.x.n.name)}</th><td>${r.then||'—'}</td><td>${r.now2}</td><td>${dd>0?'+'+dd:dd<0?'−'+Math.abs(dd):'0'}</td></tr>`;}).join('')}</tbody></table>`;
  return `<section class="st-card"><h3 class="st-h">Chronicle to this moment</h3>${chron}</section><section class="st-card"><h3 class="st-h">Then and now, in hexes</h3>${tbl}</section>`;
}
function atlasView(){
  const D=atlasData(),t=S.atlasT==null?D.end:S.atlasT,span=Math.max(1,D.end-D.start),val=Math.round((t-D.start)/span*1000);
  return `<header class="vh"><p class="eyebrow">Cartographer’s office</p><h1>Atlas through time</h1><p>Every border change in ${REGION} is on record. Drag the slider or press play to watch the region take shape, from the first player’s founding to today.</p></header>${mapTabs('atlas')}
    <div class="atlas-ctl"><button class="btn" data-act="atlas-play" aria-pressed="${!!S.atlasPlay}">${S.atlasPlay?'Pause':'Play'}</button><button class="btn ghost" data-act="atlas-step" data-d="-1" aria-label="Previous event">←</button><button class="btn ghost" data-act="atlas-step" data-d="1" aria-label="Next event">→</button>
      <input type="range" class="atlas-r" id="atlas-t" min="0" max="1000" step="1" value="${clamp(val,0,1000)}" data-bind="atlas" aria-label="Moment in history"><span class="atlas-cap" id="atlas-cap" aria-live="polite">${esc(atlasCaption())}</span></div>
    <div class="atlas-lay"><div>${mapBox('atlas')}</div><div class="atlas-side" id="atlas-side">${atlasSide()}</div></div>`;
}
function atlasRefresh(){const c=document.getElementById('atlas-cap');if(c)c.textContent=atlasCaption();const sd=document.getElementById('atlas-side');if(sd)sd.innerHTML=atlasSide();const D=atlasData(),r=document.getElementById('atlas-t');if(r&&S.atlasT!=null)r.value=String(Math.round((S.atlasT-D.start)/Math.max(1,D.end-D.start)*1000));redrawMaps();}
let atlasRaf=0,atlasLast=0;
function atlasLoop(ts){
  if(!S.atlasPlay||S.view!=='atlas'){atlasRaf=0;return;}
  const D=atlasData(),dt=atlasLast?Math.min(100,ts-atlasLast):16;atlasLast=ts;
  const prevKey=atlasKey(S.atlasT);S.atlasT=Math.min(D.end,(S.atlasT==null?D.start:S.atlasT)+(D.end-D.start)*dt/20000);
  if(S.atlasT>=D.end){S.atlasT=D.end;S.atlasPlay=false;atlasRaf=0;render();return;}
  const c=document.getElementById('atlas-cap');if(c)c.textContent=atlasCaption();const r=document.getElementById('atlas-t');if(r)r.value=String(Math.round((S.atlasT-D.start)/Math.max(1,D.end-D.start)*1000));
  if(atlasKey(S.atlasT)!==prevKey){const sd=document.getElementById('atlas-side');if(sd)sd.innerHTML=atlasSide();redrawMaps();}
  atlasRaf=requestAnimationFrame(atlasLoop);
}
function drawAtlasCities(g,T,scr,off,col){
  const at=atlasKey(S.atlasT==null?Date.now():S.atlasT);
  T.list.forEach(x=>{if(x.npc||!Array.isArray(x.n.cities))return;for(const c of x.n.cities){if(c.c===x.cap||(c.t||0)>at)continue;const [px,py]=scr(c.c);if(off(px,py))continue;g.beginPath();g.rect(px-3.4,py-3.4,6.8,6.8);g.fillStyle=col.ink;g.fill();g.lineWidth=1.5;g.strokeStyle=col.sheet;g.stroke();}});
}

/* the map page's own tabs: the world map, the Great Map (2027-01-02-great-map.js), expeditions and the atlas */
function mapTabs(on){return `<div class="stabs map-tabs" role="tablist" aria-label="Cartographer’s office">${[['map','World map'],['greatmap','The Great Map'],['explore','Expeditions'],['atlas','Atlas']].map(([k,l])=>`<button role="tab" class="stab${k===on?' on':''}" aria-selected="${k===on}" data-act="go" data-v="${k}">${l}${k==='explore'&&expBack(S.nation)?' <span class="badge" aria-label="An expedition is back">1</span>':''}</button>`).join('')}</div>`;}

function normalizeWorld(d){
  const n=normalizeGeo(d);if(!n)return n;
  const now=Date.now(),num=(v,f)=>typeof v==='number'&&isFinite(v)?v:f,siOk=v=>Number.isInteger(v)&&v>=0&&v<SITES.length;
  const ib=Array.isArray(d.inbox)?d.inbox.filter(x=>x&&ISSUE_BY_ID[x.id]&&x.cr!==1).slice(0,DESK_KEEP).concat(d.inbox.filter(x=>x&&x.cr===1&&ISSUE_BY_ID[x.id]&&ISSUE_BY_ID[x.id].crs).slice(0,CRS_KEEP)):[];n.inbox.forEach((x,i)=>{if(ib[i]&&siOk(ib[i].si))x.si=ib[i].si;});
  const ch=Array.isArray(d.chain)?d.chain.filter(c=>c&&ISSUE_BY_ID[c.id]).slice(-12):[];n.chain.forEach((x,i)=>{if(ch[i]&&siOk(ch[i].si))x.si=ch[i].si;});
  const ex=e=>e&&siOk(e.s)&&typeof e.t0==='number'&&typeof e.t1==='number'?{s:e.s,t0:e.t0,t1:e.t1,r:clamp(Math.round(num(e.r,10)),1,20),m:clamp(Math.round(num(e.m,0)),-10,20),dc:clamp(Math.round(num(e.dc,10)),1,30),f:typeof e.f==='string'?e.f.slice(0,60):'',...(e.g===5?{g:5}:{}),...(Number.isInteger(e.al)&&e.al>0&&e.al<=5?{al:e.al}:{}),...(e.c&&typeof e.c==='object'?{c:{food:clamp(Math.round(num(e.c.food,0)),0,999),oil:clamp(Math.round(num(e.c.oil,0)),0,999)}}:{})}:null;
  n.exp=ex(d.exp);n.exp2=ex(d.exp2);if(!n.exp2)delete n.exp2;n.exp3=ex(d.exp3);if(!n.exp3)delete n.exp3;
  n.disc=Array.isArray(d.disc)?d.disc.filter(x=>x&&siOk(x.s)&&typeof x.t==='number'&&['lost','traces','found','great'].includes(x.o)).slice(0,200).map(x=>{const o={s:x.s,t:x.t,o:x.o,nm:cleanName(x.nm)};if(x.f)o.f=1;return o;}):[];
  const m=d.mig;if(m&&typeof m==='object'){const nn=v=>clamp(num(v,0),0,1e6);n.mig={i:nn(m.i),o:nn(m.o),r:nn(m.r),si:nn(m.si),so:nn(m.so),src:typeof m.src==='string'?m.src.slice(0,60):'',dst:typeof m.dst==='string'?m.dst.slice(0,60):''};}else delete n.mig;
  n.mgc=d.mgc&&typeof d.mgc==='object'?{i:clamp(num(d.mgc.i,0),0,1e6),o:clamp(num(d.mgc.o,0),0,1e6)}:{i:0,o:0};
  n.mgAt=num(d.mgAt,0)||undefined;if(n.mgAt===undefined)delete n.mgAt;
  return n;
}
let futCache={t:undefined,cut:Infinity};
function atlasCut(){if(futCache.t!==S.atlasT){const D=atlasData();futCache={t:S.atlasT,cut:S.atlasT==null||S.atlasT>=D.end-1000?Infinity:atlasKey(S.atlasT)};}return futCache.cut;}
function migToggle(){if(S.mapMig==null)S.mapMig=migPref();return `<label class="mig-tog"><input type="checkbox" data-bind="migmap"${S.mapMig?' checked':''}> Show migration routes</label><div id="mig-key" aria-live="polite">${migKey()}</div>`;}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  /* Close on a discovery shown with the land office's offer for its hex closes the offer too (VIT-VAF17) */
  if(a==='map-desel'||a==='map-select'||a==='map-me'){if(a==='map-desel'&&S.mapSite!=null&&S.mapClaim&&SITES[S.mapSite]&&S.mapClaim.c===SITES[S.mapSite].c)S.mapClaim=null;S.mapSite=null;return;}
  if(a==='exp-send'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}sendExpedition(+el.dataset.s);return;}
  if(a==='exp-report'){hearReport(+el.dataset.t||0);return;}
  if(a==='site-sug'){S.siteName=el.dataset.v;const i=document.getElementById('site-name');if(i){i.value=el.dataset.v;i.focus();}return;}
  if(a==='site-rename'){S.siteEdit=+el.dataset.s;S.siteName=siteName(+el.dataset.s);render();const i=document.getElementById('site-name');if(i)i.focus();return;}
  if(a==='site-map'){const si=+el.dataset.s;if(!SITES[si])return;centerMain(SITES[si].c,NEAR_Z+1);S.mapSite=si;S.mapSel=null;S.mapCell=null;S.mapTarget=null;go('map');return;}
  /* the Expeditions page: the list's filters, its folds, the phone's tabs, the register, the report and the postcard */
  if(a==='xp-f'){S.xpF=el.dataset.v;S.xpTab='next';render();redrawMaps();return;}
  if(a==='xp-near'){S.xpNear=!S.xpNear;render();redrawMaps();return;}
  if(a==='xp-more'){S.xpMore=!S.xpMore;render();return;}
  if(a==='xp-far'){S.xpFar=!S.xpFar;render();return;}
  if(a==='xp-tab'){S.xpTab=el.dataset.v;render();if(S.xpTab==='next')redrawMaps();return;}
  if(a==='xp-reg'){S.xpReg=el.dataset.v;render();return;}
  if(a==='xp-regall'){S.xpRegAll=true;render();return;}
  if(a==='xp-close'){S.expShow=null;S.siteEdit=null;S.siteName='';render();redrawMaps();return;}
  if(a==='xp-card'){xpPostcard(+el.dataset.s);return;}
  if(a==='xp-outfit'){S.xuOpen=true;S.xpTab='next';render();requestAnimationFrame(()=>{const x=document.getElementById('xu');if(x){x.open=true;x.scrollIntoView({block:'start',behavior:mfxRM()?'auto':'smooth'});}});return;}
  if(a==='atlas-play'){const D=atlasData();S.atlasPlay=!S.atlasPlay;if(S.atlasPlay){if(S.atlasT==null||S.atlasT>=D.end-1000)S.atlasT=D.start;atlasLast=0;if(!atlasRaf)atlasRaf=requestAnimationFrame(atlasLoop);}el.textContent=S.atlasPlay?'Pause':'Play';el.setAttribute('aria-pressed',String(S.atlasPlay));atlasRefresh();return;}
  if(a==='atlas-step'){const D=atlasData(),t=S.atlasT==null?D.end:S.atlasT,dir=+el.dataset.d,K=atlasStops(D);let nt=t;if(dir>0){nt=K.find(k=>k>t+1)||D.end;}else{for(let i=K.length-1;i>=0;i--)if(K[i]<t-1){nt=K[i];break;}if(nt===t)nt=D.start;}S.atlasT=nt;S.atlasPlay=false;const pb=document.querySelector('[data-act="atlas-play"]');if(pb){pb.textContent='Play';pb.setAttribute('aria-pressed','false');}atlasRefresh();return;}
});
document.addEventListener('input',e=>{
  const el=e.target,b=el.dataset&&el.dataset.bind;if(!b)return;
  if(b==='sitename'){S.siteName=el.value;return;}
  if(b==='migmap'){S.mapMig=el.checked;migSave(el.checked);redrawMaps();return;}
  if(b==='atlas'){const D=atlasData();S.atlasT=D.start+(+el.value)/1000*(D.end-D.start);if(+el.value>=1000)S.atlasT=D.end;S.atlasPlay=false;const pb=document.querySelector('[data-act="atlas-play"]');if(pb){pb.textContent='Play';pb.setAttribute('aria-pressed','false');}const c=document.getElementById('atlas-cap');if(c)c.textContent=atlasCaption();const sd=document.getElementById('atlas-side');if(sd)sd.innerHTML=atlasSide();redrawMaps();return;}
});
document.addEventListener('submit',e=>{if(e.target.id==='site-form'){e.preventDefault();const i=document.getElementById('site-name');nameSite(+e.target.dataset.s,i?i.value:S.siteName);}});
function expTick(now){
  document.querySelectorAll('[data-live="exp"]').forEach(el=>{el.textContent=fmtDur(+el.dataset.t-now);});
  document.querySelectorAll('[data-live="expbar"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.style.width=clamp((now-a)/(b-a)*100,0,100).toFixed(1)+'%';});
  /* the expedition's route on its card, and the hexes travelled */
  document.querySelectorAll('[data-live="xproute"]').forEach(sv=>{const a=+sv.dataset.s,b=+sv.dataset.d,r=xpRoute((now-a)/Math.max(1,b-a)),q=c=>sv.querySelector(c);
    const dn=q('.xp-r-done'),rs=q('.xp-r-rest');if(dn)dn.setAttribute('points',r.done);if(rs)rs.setAttribute('points',r.rest);
    for(const c of ['.xp-r-halo','.xp-r-m','.xp-r-dot']){const e=q(c);if(e){e.setAttribute('cx',r.x);e.setAttribute('cy',r.y);}}});
  document.querySelectorAll('[data-live="xphx"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.textContent=xpHexes((now-a)/Math.max(1,b-a),+el.dataset.hx);});
}

/* ───────── the growth clock ───────── */
/* Population follows a logistic curve towards a carrying capacity: the people the nation's land can
   support (by land type), plus its cities and buildings, scaled by science and health and cut by
   food shortages. The curve is solved for elapsed time, so how often a nation saves no longer
   matters. A player snapshots capacity (pk) and rate (pr) at each commit, so every viewer computes
   the same population from the same record. Computer nations grow slowly from NPC_EPOCH. */
const LAND_CAP=[0,4,2.2,1.6,1.2,2.6,0.8,4.5];
const NPC_EPOCH=Date.UTC(2026,9,25),FIX_EPOCH=Date.UTC(2026,9,25);
const NPC_ROOM={'npc-karvesk':1.35,'npc-vellmark':1.4,'npc-tarrow':1.5,'npc-brennoch':1.45,'npc-lucanto':1.6,'npc-oskaloo':1.7,'npc-marrowmere':1.55,'npc-ilsund':1.8};
/* growth by size (balance pass, 2026-11-07): a young nation booms, twice as fast at 5 million and back to normal by
   15 million, so the first milestone comes in the first day or so; above 100 million growth slows, to half its pace near
   1.8 billion and a quarter at a trillion, so the late game is a climb and the biggest nations do not run away. Like the
   rest of the rate it is taken from the population at each save (growthSnap). jobs/fx/engine.mjs keeps a copy.
   RATE_TOP: a boosted rate stays under ln 1.35 = 0.300, the most firestore.rules (grows) and the population-for-age
   check let a nation grow in a day, and under RATE_MAX, however long it goes unsaved. Without the boom the rate tops
   out near 0.158 (every stat at 100, growth ×1.6), so the cap only ever trims the boom.
   A new nation (2026-11-23): growth 5% faster for the first 3 days after n.founded, on top of the boom and inside the
   cap. Like the rest of the rate it is taken at each save, so a nation that last saved inside the 3 days keeps the
   bonus until its next save. Computer nations (founded 0) never get it. */
const GROW_BOOM=2,BOOM_FROM=5,BOOM_TO=15,GROW_DAMP=0.8,DAMP_FROM=100,RATE_TOP=0.29,NEW_BOOST=1.05,NEW_DAYS=3;
function sizeRate(p){p=Math.max(0.1,+p||0);return (1+(GROW_BOOM-1)*Math.min(1,Math.max(0,(BOOM_TO-p)/(BOOM_TO-BOOM_FROM))))/(1+GROW_DAMP*Math.max(0,Math.log10(p/DAMP_FROM)));}
function newRate(n,now){const f=+(n&&n.founded)||0;return f>0&&(now||Date.now())-f<NEW_DAYS*864e5?NEW_BOOST:1;}
function newNote(n,now){now=now||Date.now();if(newRate(n,now)===1)return '';const h=Math.max(1,Math.ceil((+n.founded+NEW_DAYS*864e5-now)/36e5));return `<p class="hint">A new nation: growing ${Math.round((NEW_BOOST-1)*100)}% faster for ${h} more hour${h===1?'':'s'}.</p>`;}
function sizeNote(p){const f=sizeRate(p);return f>1.005?`<p class="hint">A young nation: growing ${fmt1(f)}× as fast until ${fmtPopShort(BOOM_TO)} people.</p>`:f<0.995?`<p class="hint">At this size, growth runs at ${Math.round(f*100)}% of its usual pace.</p>`:'';}
function rateOf(n,now){const s=n.s;return Math.min(RATE_TOP,0.06*(0.55+s.health/250+s.safety/400+s.happy/400+s.wealth/500)*(n.gm||1)*(1-Math.max(0,s.tax-50-(typeof ct2TaxFree==='function'?ct2TaxFree(n,now):0))/150)*sizeRate(n.pop)*newRate(n,now));}
function npcPop(n,now){const P0=n.pop,K=P0*(NPC_ROOM[n.id]||1.5),t=Math.max(0,(now||Date.now())-NPC_EPOCH)/DAY;return K/(1+(K-P0)/P0*Math.exp(-0.012*t));}
function logistic(P0,K,r,dt){return P0<=K?K/(1+(K-P0)/P0*Math.exp(-r*dt)):K+(P0-K)*Math.exp(-0.02*dt);}
function popNow(n,now){
  now=now||Date.now();if(n.npc)return npcPop(n,now);
  const P0=Math.max(0.1,n.pop),dt=Math.max(0,now-n.popAt)/DAY,K=n.pk||Math.max(50,P0*1.5),r=n.pr||rateOf(n);
  /* pwl: the share of its people a nation at war loses a day (war, round two: wrPopFx), counted for 30 days at most */
  return Math.max(0.1,logistic(P0,K,r,dt)*warLoss(n,dt)+migNet(n)*dt);
}
function warLoss(n,dt){const w=+n.pwl;return w>0?Math.exp(-Math.min(w,0.2)*Math.min(dt,30)):1;}
/* natural change in millions a day, migration excluded */
function growth(n){
  const now=Date.now();
  if(n.npc)return npcRate(n,now)-npcMig(n.id);
  const P=popNow(n,now)-migNet(n)*Math.max(0,now-n.popAt)/DAY,K=n.pk||Math.max(50,P*1.5),r=n.pr||rateOf(n),wl=+n.pwl>0?Math.min(+n.pwl,0.2)*P:0;
  return (P<=K?r*P*(1-P/K):-0.02*(P-K))-wl;
}
function totalGrowth(n){return growth(n)+migNet(n);}
function growthText(n){const d=totalGrowth(n);if(Math.abs(d)<0.00005)return 'Stable';return (d>0?'+':'−')+popAmt(d)+' a day';}
function capacityOf(id,n){
  const T=territory(),i=T.byId[id];if(i===undefined)return Math.max(50,(n.pop||5)*1.5);
  const P=geoProfile(id);let k=0;if(P)P.cnt.forEach((v,b)=>{k+=v*(LAND_CAP[b]||1);});
  const q={phi:0,stores:0};let cities=0,blds=0;try{for(const ct of cityState(T).all){if(!ct.active||ct.hi!==i)continue;cities++;blds+=ct.done.length+bldRoom(ct,T);if(ct.tr&&typeof ct2Cap==='function')ct2Cap(ct,q);}}catch(e){}
  const s=n.s,tech=0.8+s.sci/250+s.health/500*(1+q.phi);
  let food=1;try{const E=economy(),j=E.T.byId[id];if(j!==undefined)food=Math.min(1,E.ratio.food[j]);}catch(e){}
  return Math.round(Math.max(10,(k+cities*6+blds)*tech*(q.stores?1-q.stores+q.stores*food:0.5+0.5*food)*densOf(n,Date.now()))*100)/100;
}
function growthSnap(n){if(!n||n.npc)return;gcAdvance(n,Date.now());try{const e=econOf(n);if(e)n.gm=Math.round(e.growth*1000)/1000;}catch(err){}n.pk=cellOf(n.loc)>=0?capacityOf(myId(),n):Math.max(50,n.pop*1.5);n.pr=Math.round(rateOf(n)*1e5)/1e5;n.peak=Math.max(n.peak||0,n.pop||0);}

/* ───────── growth without a ceiling ───────── */
/* Output is income per head × the prosperity multiplier × the population, and income stopped at Prosperity 100, so a
   nation whose figures reached the top found its output no longer grew and its edicts no longer moved it (a player's
   report, 2026-11-15). Three things now keep it climbing, and one more keeps the population from stopping:
   - Productivity (n.pd, kept as its natural log): a multiplier on output per person with no top. It grows a little every
     day from Education, Science and Economic Freedom (PD_DAY a day when their average is 100, nothing at PD_FROM or
     below), slowing as it grows: d pd/dt = a/(1+PD_DAMP·pd), solved for elapsed time like the population, so how often a
     nation saves does not matter.
   - Edicts add to it: the part of a rise in a good figure (or a fall in Crime or Corruption) that the easing near the
     top, or the end of the scale, swallows goes into Productivity (PD_OVER for each point lost), and a few options
     raise it outright (an option's pd effect: +v%).
   - Prosperity beyond 100 (n.wb): at the top a rise in Prosperity carries on past the bar, and income follows the same
     curve beyond it (incomeW); a fall takes from what lies beyond first, and only then lowers the figure.
   - Density (n.dn, a log): capacity creeps up with Science and Health (DN_DAY a day at 100), so a nation that has
     filled its land still grows a little.
   pd and dn share one clock, gcAt (GC_EPOCH for a record from before them). gcAdvance brings both up to now at the
   figures as they stood, before anything changes those figures, so every viewer works out the same values from the
   same record. Computer nations follow the same daily rates from GC_EPOCH at their own figures, so the Census still
   compares like with like. jobs/fx/engine.mjs reads pd, dn, wb and the history's q and w the same way. */
const PD_DAY=0.01,PD_FROM=40,PD_DAMP=1,PD_OVER=0.00015,DN_DAY=0.005,DN_FROM=40,DN_DAMP=2,GC_EPOCH=Date.UTC(2026,10,15);
function gcRate(v,from,top){return top*clamp((v-from)/(100-from),0,1);}
function pdRateOf(s){return s?gcRate(((+s.edu||0)+(+s.sci||0)+(+s.econ||0))/3,PD_FROM,PD_DAY):0;}
function dnRateOf(s){return s?gcRate(((+s.sci||0)+(+s.health||0))/2,DN_FROM,DN_DAY):0;}
/* x after dt days at rate a, slowing by 1/(1+b·x): x + b·x²/2 grows by a·dt */
function gcStep(x,a,b,dt){x=Math.max(0,+x||0);if(!(a>0)||!(dt>0))return x;return (Math.sqrt((1+b*x)*(1+b*x)+2*b*a*dt)-1)/b;}
function gcFrom(n){return n&&+n.gcAt>0?+n.gcAt:Math.max(GC_EPOCH,(n&&+n.founded)||0);}
/* the days of its region's own time a nation has grown through: four of them for each real day in the Forbidden
   Reach (part 0, PR 9b; regNow). A computer nation grows with the world, whose age is real. */
function gcDays(n,now){const t=now||Date.now();if(n&&n.npc)return Math.max(0,(t-GC_EPOCH)/DAY);const f=gcFrom(n);return Math.max(0,(regNow(t)-regNow(f))/DAY);}
function pdNow(n,now){if(!n)return 0;return gcStep(n.npc?0:n.pd,pdRateOf(n.s),PD_DAMP,gcDays(n,now));}
function dnNow(n,now){if(!n||n.npc)return 0;return gcStep(n.dn,dnRateOf(n.s),DN_DAMP,gcDays(n,now));}
function prodOf(n,now){return Math.exp(pdNow(n,now));}
function densOf(n,now){return Math.exp(dnNow(n,now));}
function wbOf(n){return n&&!n.npc&&+n.wb>0?+n.wb:0;}
/* Prosperity with what lies beyond 100: what income follows */
function wealthW(n){return ((n&&n.s&&+n.s.wealth)||0)+wbOf(n);}
function gcAdvance(n,now){
  if(!n||n.npc||!n.s)return;now=now||Date.now();const dt=gcDays(n,now);
  if(dt>0){n.pd=Math.round(gcStep(n.pd,pdRateOf(n.s),PD_DAMP,dt)*1e6)/1e6;n.dn=Math.round(gcStep(n.dn,dnRateOf(n.s),DN_DAMP,dt)*1e6)/1e6;}
  if(now>=gcFrom(n))n.gcAt=now;
}
/* a rise in Productivity of dx log points, slowing as it grows; an option's pd effect is +v% outright (pdBoost) */
function pdAdd(n,dx){if(!n||n.npc||!(dx>0))return;const x=Math.max(0,+n.pd||0);n.pd=Math.round((x+dx/(1+PD_DAMP*x))*1e6)/1e6;}
function pdBoost(n,v){if(!n||n.npc||!(v>0))return;n.pd=Math.round((Math.max(0,+n.pd||0)+Math.log(1+v/100))*1e6)/1e6;}
/* income at a history snapshot: Prosperity and what lay beyond it (w), the prosperity multiplier (e) and Productivity (q) */
function histIncome(h,e){const s=sOfH(h);return incomeW((+s.wealth||0)+(+h.w>0?+h.w:0))*(+h.e>0?+h.e:(e||1))*(+h.q>0?+h.q:1);}
/* Productivity as the Statistics page shows it: the multiplier and how fast it grows a day now */
function gcProdText(n,now){const r=pdRateOf(n&&n.s)/(1+PD_DAMP*pdNow(n,now));return fmtProd(n)+(r>=0.00005?' (+'+(r*100).toFixed(2)+'% a day)':'');}
const fmtProd=n=>'×'+prodOf(n).toFixed(prodOf(n)<10?2:1);
NORM_HOOKS.push((n,d)=>{
  if(!d)return;const fin=v=>typeof v==='number'&&isFinite(v);
  if(fin(d.pd)&&d.pd>0)n.pd=clamp(d.pd,0,40);if(fin(d.dn)&&d.dn>0)n.dn=clamp(d.dn,0,20);if(fin(d.wb)&&d.wb>0)n.wb=clamp(d.wb,0,1e4);
  if(fin(d.gcAt)&&d.gcAt>0)n.gcAt=Math.min(d.gcAt,Date.now()+DAY);
});

/* ───────── history that lasts ───────── */
function seenIds(n){const s=new Set();for(const no of n.iseen||[]){const is=ISSUES[no-1];if(is)s.add(is.id);}for(const a of n.answered||[])s.add(a.id);return s;}
function markSeen(n,id){const is=ISSUE_BY_ID[id];if(!is)return;issSeenAt(n,is.no,Date.now());}
function decisions(n){return n.dec!=null?n.dec:((n&&n.answered)||[]).filter(a=>a.o>=0).length;}

/* ───────── wars on record ───────── */
/* A conquest counts only if a war between the two (or with the ally the attack was justified by)
   covered that moment: the current war in both records, or a past war kept in n.wh. A nation asleep has a record too: what
   was won in a war with it, or for an ally that sleeps now, was won (30 December 2026). */
function warCovers(a,b,t){
  if(!a||!b||a===b)return false;
  const A=docOf(a)||hidDoc(a)||dormRec(a),B=docOf(b)||hidDoc(b)||dormRec(b);if(!A||!B)return false;
  const na=NPC_SET.has(a),nb=NPC_SET.has(b);
  let dA=(!na&&A.wars&&A.wars[b]&&A.wars[b].t)||0,dB=(!nb&&B.wars&&B.wars[a]&&B.wars[a].t)||0;
  const decl=Math.max(dA,dB);
  if(decl&&decl<=t+1000){let pA=(!na&&A.peace&&A.peace[b])||0,pB=(!nb&&B.peace&&B.peace[a])||0;if(na)pA=pB;if(nb)pB=pA;let end=pA>decl&&pB>decl?Math.max(pA,pB):Infinity;
    const sv=Math.max((!na&&A.surr&&A.surr[b])||0,(!nb&&B.surr&&B.surr[a])||0);if(sv>decl)end=Math.min(end,sv);if(t<=end+1000)return true;}
  for(const [X,o] of [[A,b],[B,a]])for(const w of (X&&X.wh)||[])if(w.w===o&&w.a<=t+1000&&t<=w.b+1000)return true;
  return false;
}
function protectedNow(id){const x=findNation(id);return !!x&&!x.npc&&!canFeature(x.n,'war');}

/* ───────── fair trade ───────── */
function spareOf(E,id,res){const j=E.T.byId[id];return j===undefined?0:Math.max(0,E.sup[res][j]-E.dem[res][j]);}

/* ───────── land credits: when the next one comes ───────── */
/* the credits earned at population p: everything landEarned counts at today's population, rank and province credits
   included (and the dig credits below), so the next credit's population is reckoned from the same total. Province credits
   were once left out here, and a nation with 25 provinces was told its next credit came at 286 million instead of 35. So
   were the population marks (popMarkCredits, two more every 25 million people), until 31 December 2026: a nation of 1.17
   billion was told 2,207.72 trillion instead of 1.18 billion (VIT-52A0C). */
function earnedAt(n,p){const r=milesReached(p);return Math.max(0,budgetOf(p)-CORE_HEXES)+r.reduce((s,m,i)=>s+mileCredit(n,i),0)+(n&&n.npc?0:popMarkCredits(p))+(n.lcb||0)+prvCredits(n)+rdCredits(n)+achRankCredits(n)+achTierCredits(n)+xuCredits(n)+buCredits(n)-(n.mvl||0)-rsLandGiven(n)-rsLandGivenCap(n);}
function nextCreditPop(n){
  const T=territory(),i=T.byId[myId()],used=i===undefined?0:claimsUsed(n,T,i),need=used+1,p0=popNow(n);
  if(earnedAt(n,p0)>=need)return p0;let lo=p0,hi=p0;
  for(let k=0;k<40&&earnedAt(n,hi)<need;k++)hi*=1.5;
  if(earnedAt(n,hi)<need)return null;
  for(let k=0;k<50;k++){const m=(lo+hi)/2;if(earnedAt(n,m)>=need)hi=m;else lo=m;}
  return hi;
}
function addBonusCredits(n,k){const before=n.lcb||0;n.lcb=clamp(before+k,-6,whCreditCap(n));return n.lcb-before;}

function normalizeFix1(d){
  const n=normalizeWorld(d);if(!n)return n;
  const num=(v,f)=>typeof v==='number'&&isFinite(v)?v:f,idOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
  const answeredDec=n.answered.filter(a=>a.o>=0).length;
  n.dec=Math.max(answeredDec,Math.floor(num(d.dec,answeredDec)));
  n.iseen=Array.isArray(d.iseen)?[...new Set(d.iseen.filter(v=>Number.isInteger(v)&&v>0&&v<=ISSUES.length+500))].slice(-2500):n.answered.map(a=>ISSUE_BY_ID[a.id]&&ISSUE_BY_ID[a.id].no).filter(Boolean);
  n.bonce=Array.isArray(d.bonce)?d.bonce.filter(k=>typeof k==='string'&&k.length<=40).slice(-200):[];
  n.wh=Array.isArray(d.wh)?d.wh.filter(w=>w&&idOk(w.w)&&typeof w.a==='number'&&typeof w.b==='number').slice(-40).map(w=>({w:w.w,a:w.a,b:w.b})):[];
  const pk=num(d.pk,0),pr=num(d.pr,0);if(pk>0)n.pk=clamp(pk,1,1e10);else delete n.pk;if(pr>0)n.pr=clamp(pr,0.0001,0.5);else delete n.pr;
  n.peak=Math.max(n.pop,num(d.peak,0));
  for(const k of ['alLeft','alJoin']){const v=num(d[k],0);if(v>0)n[k]=v;else delete n[k];}
  return n;
}

/* ───────── the living region: computer nations ───────── */
/* Each computer nation passes one law a day, at an hour of its own, choosing the option that best
   fits its founding character, then drifts 12% of the way back to that character. Everything
   follows from the day number, so every viewer sees the same laws and the same figures. */
const NPC_CULTURE={
  'npc-vellmark':{dish:'boar sausage with black bread',faith:'the Old Vellish Church',lang:'Vellish'},
  'npc-oskaloo':{dish:'beans on toast',faith:'the Church of the Coin Toss',lang:'Oskaloon'},
  'npc-brennoch':{dish:'blessed lamb with barley',faith:'the Holy Brennochian Church',lang:'Brennochian'},
  'npc-karvesk':{dish:'cabbage soup',faith:'state atheism',lang:'Karveskan'},
  'npc-lucanto':{dish:'squid-ink risotto',faith:'the Lucantine Rite',lang:'Lucantine'},
  'npc-tarrow':{dish:'the drive-through burger',faith:'the Prosperity Gospel',lang:'Tarrowan'},
  'npc-marrowmere':{dish:'steak and ale pie',faith:'the Church of Marrowmere',lang:'Marrowmerian'},
  'npc-ilsund':{dish:'pickled herring',faith:'the Sea Mothers',lang:'Ilsundic'}
};
NPC_NATIONS.forEach(n=>{Object.assign(n,NPC_CULTURE[n.id]||{});if(NPC_SPORT[n.id])n.sport=NPC_SPORT[n.id];});
const NPC_BASE=Object.fromEntries(NPC_NATIONS.map(n=>[n.id,{s:{...n.s},pol:Object.keys(n.policies),fx:n.answered.map(a=>a.fx)}]));
/* issues whose conditions read the map, the world or the clock are left to players */
const NPC_SKIP_RX=/geo\(|hasNb|mig\(|explored|discovered|makes\(|trades\(|cab[A-Z]|leaderAge|traitHolder|cities|landCredits|territory|areaOf|S\.|Date\.now|warWith|atWar|alliance|enemies|\.gw\b|\.rec\b|\.disc\b|\.exp\b/;
const NPC_FX_RX=/\{(NB|NBD|NBL|NBCAP|SITE|LAND|FIN|DEF|FOR|INT|WRK|HEA|CUL|GP|OPP|RB[PNL]|TN?:)/;
let npcPool=null,npcRev=0,npcNext=0,npcBusy=false;
/* NPCK: what the page knows of the laws kept between visits (2026-12-12-npc-laws-kept.js): first, whether npcLive has
   yet to run (its first call takes up what was kept); seen, each nation's record as the page made it (npcSeedOf);
   pool, the ids of a kept pool; took, how many nations took up kept days */
const NPCK={first:true,seen:new WeakMap(),pool:null,took:0,json:null};
/* the edicts computer nations choose from: those that name one of the region's computer nations are left out, by the
   nations the region starts with (NPCS), so a nation that joins later (the Free Haalesh exile, heInstall) never changes
   the pool, whenever it is made. Kept between visits with the laws (npcPoolKept). A Pax edict (pax:'<switch>', #931) is
   never in it, in any region and whatever the switches say: the laws are replayed from NPC_EPOCH, so a pool that changed
   when a switch did would rewrite every computer nation's history, and pools kept before it would differ from new ones */
function npcPoolGet(){
  if(npcPool)return npcPool;
  /* made from the edicts' text (who, NPC_FX_RX): kept only once it is in (0005-late-texts.js) */
  const p=npcPoolKept()||npcPoolMake();if(typeof lteReady!=='function'||lteReady('main'))npcPool=p;
  return p;
}
function npcPoolMake(){
  const who=new RegExp('\\b('+NPCS.flatMap(x=>[x.name,x.demonym,x.capital]).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','i');
  return ISSUES_RANDOM.filter(i=>!i.pax&&!i.ca&&regionIssueOk(i)&&!i.nb&&!i.mx&&!i.site&&!i.nr&&!who.test(i.q||'')&&i.o.every(o=>!NPC_FX_RX.test(o.fx||'')&&!who.test(o.fx||''))&&!(i.req&&NPC_SKIP_RX.test(reqText(i)))&&i.o.some(o=>o.e&&Object.keys(o.e).length));
}
function npcLawAt(id,d){return NPC_EPOCH+d*DAY+(2+hash(id+':lawh:'+d)%20)*3600e3+hash(id+':lawm:'+d)%3600e3;}
function npcScore(id,e,r){
  const B=NPC_BASE[id];let sc=0;
  for(const k of Object.keys(e)){const v=e[k];if(typeof v==='number'&&k in B.s){const w=(B.s[k]-50)/50;sc+=v*(k==='tax'?w*0.5:w);}}
  if(e.p)for(const pk of Object.keys(e.p)){const base=B.pol.includes(pk);if(base&&!e.p[pk])sc-=8;else if(base)sc+=2;if(e.p[pk]&&conflictsOf(pk).some(c=>B.pol.includes(c)))sc-=8;}
  return sc+r()*4;
}
function npcApply(x,e,d){
  const B=NPC_BASE[x.id];
  for(const k of Object.keys(e)){
    const v=e[k];
    if(k==='p'){for(const pk of Object.keys(v)){
      if(!POLICIES[pk]||B.pol.includes(pk))continue;
      if(v[pk]){if(conflictsOf(pk).some(c=>B.pol.includes(c)))continue;for(const c of conflictsOf(pk)){delete x.policies[c];delete x.extra[c];}x.policies[pk]=true;x.extra[pk]=d+10;}
      else{delete x.policies[pk];delete x.extra[pk];}
    }continue;}
    if(typeof v==='number'&&k in x.s){const cur=x.s[k],room=v>0?100-cur:cur;x.s[k]=clamp(cur+v*0.7*Math.min(1.3,room/45),0,100);}
  }
}
function npcStep(x,d){
  const B=NPC_BASE[x.id],r=rng(hash(x.id+':law:'+d)),pool=npcPoolGet(),recent=new Set((x.laws||[]).map(l=>l.id));
  x.extra=x.extra||{};
  for(const pk of Object.keys(x.extra))if(x.extra[pk]<=d){delete x.policies[pk];delete x.extra[pk];}
  let is=null;
  for(let k=0;k<40&&!is;k++){const c=pool[Math.floor(r()*pool.length)];if(c&&!recent.has(c.id)&&b1NpcReq(c,x,d))is=c;}
  if(is){
    let best=-1,bs=-Infinity;is.o.forEach((o,j)=>{if(!o.e)return;const sc=npcScore(x.id,o.e,r);if(sc>bs){bs=sc;best=j;}});
    if(best>=0){
      const o=is.o[best];npcApply(x,o.e,d);
      let fx='';try{fx=fill(o.fx,x,null);}catch(e){}
      if(fx)x.laws=(x.laws||[]).concat({d,t:npcLawAt(x.id,d),id:is.id,o:best,fx}).slice(-12);
    }
  }
  for(const k of Object.keys(B.s))x.s[k]=Math.round((x.s[k]+(B.s[k]-x.s[k])*0.12)*100)/100;
  x.budget=npcBudget(x.s);
  x.answered=B.fx.map(fx=>({id:'npc',o:0,t:0,fx})).concat((x.laws||[]).map(l=>({id:l.id,o:l.o,t:l.t,fx:l.fx})));
  (x._hist=x._hist||[]).push({t:npcLawAt(x.id,d),s:{...x.s}});
}
/* x stepped on a day at a time until its next law lies after now: [that law's time (Infinity if 4000 steps did not
   reach it), the days stepped] */
function npcRun(x,now){
  if(x._ld==null)x._ld=-1;let n=0;
  for(let g=0;g<4000;g++){const d=x._ld+1,at=npcLawAt(x.id,d);if(at>now)return [at,n];npcStep(x,d);x._ld=d;n++;}
  return [Infinity,n];
}
function npcLive(now){
  /* a law's text is filled in from the nation (fill) and the pool chosen by the text: not before the edicts' text is in.
     Until then the nations stand as they began; the first call after it steps them */
  if(typeof lteReady==='function'&&!lteReady('main'))return;
  now=now||Date.now();if(now<npcNext||npcBusy)return;npcBusy=true;
  try{
  /* the page's first call takes up the days an earlier visit worked out, where they are this page's (npcKeptTake), and
     keeps what it worked out itself for the next (npcKeepSoon). A nation that took up kept days counts as moved: a
     replay from day 0 would have stepped it */
  const first=NPCK.first;NPCK.first=false;
  let next=Infinity,moved=first&&npcKeptTake(now),steps=0;
  for(const x of NPC_NATIONS){npcSeedOf(x);const [at,n]=npcRun(x,now);next=Math.min(next,at);steps+=n;}
  if(steps)moved=true;
  npcNext=next;if(moved)npcRev++;
  if(first&&steps)npcKeepSoon();
  }finally{npcBusy=false;}
}
/* text that arrives after the game runs (0005-late-texts.js) starts their first steps, whatever the page shows: a front
   page draws nothing again that would ask for them */
if(typeof lteReady==='function'&&!lteReady('main'))lteAfter('main',()=>{try{npcLive();}catch(e){console.error(e);}});
/* a computer nation as it stood at time t (for results that must not change afterwards) */
function npcAt(id,t){
  const x=NPC_BY_ID[id];if(!x)return null;npcLive();
  const H=x._hist||[];if(!H.length||t>=H[H.length-1].t)return x;
  let s=NPC_BASE[id].s;for(const h of H){if(h.t>t)break;s=h.s;}
  return {...x,s};
}
function npcRate(n,now){const P=npcPop(n,now||Date.now()),K=n.pop*(NPC_ROOM[n.id]||1.5);return 0.012*P*(1-P/K);}
let migBusy=false;
function npcMig(id){if(migBusy)return 0;migBusy=true;try{const p=migration().byId.get(id);return p?p.i-p.o:0;}catch(e){return 0;}finally{migBusy=false;}}

/* ───────── laws that cannot stand together ───────── */
const POLICY_CONFLICTS=[['stateReligion','secularism'],['blasphemy','secularism'],['surveillance','dataPrivacy'],['fourDay','sevenDay'],['noElections','directDemocracy'],['noElections','compulsoryVoting'],['noElections','proportionalRep'],['noElections','votesAt16'],['noElections','termLimits'],['noElections','sortition'],['openBorders','borderWall'],['sealedBorders','openBorders'],['sealedBorders','freeMovement'],['sealedBorders','exitTax'],['sealedBorders','skilledVisas'],['freeMovement','borderWall'],['freeMovement','exitTax'],['freeMovement','openBorders'],['pacifistConstitution','conscription'],['pacifistConstitution','nuclearArsenal'],['pacifistConstitution','mercenaries'],['oilDrilling','fossilPhaseOut'],['clearFelling','forestProtection'],['openCastMining','miningMoratorium'],['monarchy','termLimits'],['censorship','whistleblowerProtection'],['openScience','classifiedResearch'],['researchTenure','scienceAusterity'],['peerReview','fastTrackScience']].filter(([a,b])=>POLICIES[a]&&POLICIES[b]);
function conflictsOf(pk){const out=[];for(const [a,b] of POLICY_CONFLICTS){if(a===pk)out.push(b);else if(b===pk)out.push(a);}return out;}

/* ───────── crowns ───────── */
const MONARCH_PRE=['Kingdom','Queendom','Empire','Holy Empire','Grand Duchy','Principality','Sultanate','Duchy','Tsardom','Emirate'];
const REPUBLIC_PRE=['Republic','Democratic Republic','People’s Republic','Most Serene Republic','Federation','Commonwealth','United States','Free Land','Confederacy'];
const MONARCH_LEADER=/^(King|Queen|Monarch|Emperor|Empress|Most Holy Emperor|Grand Duke|Grand Duchess|Duke|Duchess|Prince|Princess|Sultan|Sultana|Tsar|Tsarina|Emir|Shah|Kaiser|Pharaoh)$/i;
/* the base type of a state named by its player (“High Pride”), n.ptb: chosen in Settings › Your nation, beside the name.
   The council, the decrees, the seal and the leadership groups follow it, as they follow a type from the list. A type
   from the list is its own base; a name without a chosen base stands for itself, as before the choice (22 Dec 2026) */
const STATE_BASES=PRETITLES.concat(MONARCH_PRE.filter(p=>!PRETITLES.includes(p)));
function stateBase(n){const pt=String((n&&n.pretitle)||''),b=n&&n.ptb;return !PRETITLES.includes(pt)&&STATE_BASES.includes(b)?b:pt;}
/* a revolution moves the chosen base of a named state, and leaves its name alone */
function setBase(n,b){if(n.ptb&&stateBase(n)===n.ptb)n.ptb=b;}
function setMonarchy(n,on){
  if(on!==MONARCH_PRE.includes(stateBase(n)))setBase(n,on?'Kingdom':'Republic');
  if(on){if(!MONARCH_PRE.includes(n.pretitle)&&PRETITLES.includes(n.pretitle))n.pretitle='Kingdom';if(!MONARCH_LEADER.test(n.leader||''))n.leader='Monarch';}
  else{if(MONARCH_PRE.includes(n.pretitle))n.pretitle='Republic';if(MONARCH_LEADER.test(n.leader||''))n.leader='President';}
}

/* ───────── budgets keep a shape ───────── */
/* no department may take more than 45% of the budget */
function normBudget(b){
  let tot=0,mk=null;for(const k of Object.keys(b)){tot+=b[k]||0;if(mk===null||(b[k]||0)>(b[mk]||0))mk=k;}
  const rest=tot-(b[mk]||0);if(mk!==null&&rest>0&&b[mk]>rest*0.82)b[mk]=Math.round(rest*0.82*10)/10;
}
function budgetChanges(a,b){
  const pa=Object.fromEntries(a.map(x=>[x.k,x.pct]));
  return b.map(x=>({k:x.k,name:x.name,a:pa[x.k]||0,b:x.pct})).filter(x=>Math.abs(x.b-x.a)>=0.3).sort((p,q)=>Math.abs(q.b-q.a)-Math.abs(p.b-p.a)).slice(0,6);
}

/* ───────── time passes in office ───────── */
/* tax, weirdness and corruption ease back toward the middle by 1.5% of the gap a day */
const DRIFT_TO={tax:35,weird:30,corrupt:35};
function driftTick(n,now){
  const at=typeof n.drAt==='number'?n.drAt:now,dt=Math.max(0,now-at)/DAY;n.drAt=now;if(!(dt>0))return;
  const f=1-Math.pow(0.985,dt);for(const k of Object.keys(DRIFT_TO))if(typeof n.s[k]==='number')n.s[k]=k==='tax'&&typeof txDriftAt==='function'?txDriftAt(n,n.s[k],dt):n.s[k]+(DRIFT_TO[k]-n.s[k])*f;
}
const RETIRE_MIN=78,RETIRE_LEADER=80;
function retireTick(n,now){
  const out=[];if(!n.name||n.npc)return out;out.push(...resignTick(n,now));
  const cab=cabOf(n);
  for(const pf of PF_KEYS){
    const m=cab[pf];if(!m)continue;const age=m.ag+Math.floor(Math.max(0,now-(m.t||now))/AGE_MS);if(age<RETIRE_MIN)continue;
    if(!n.cab)n.cab=clone(cabOf(n));
    const rep=nextMinister(n,now);appointMinister(n,pf,rep,now);
    n.log.unshift({t:now,k:'retire',a:PF[pf][2],b:m.nm,fx:rep.nm});out.push(`${m.nm} has retired as ${PF[pf][2]} at ${age}. ${rep.nm} takes over.`);
  }
  const la=leaderAge(n);
  if(la>=RETIRE_LEADER){const old=n.ruler||'';succeed(n,'elect');if(n.log[0]&&n.log[0].k==='leader')n.log.shift();n.log.unshift({t:now,k:'retire',a:n.leader,b:old,fx:n.ruler});out.push(`${old?n.leader+' '+old:'Your '+n.leader} has retired at ${la}. ${n.ruler} now leads ${n.name}.`);}
  n.log=n.log.slice(0,60);
  return out;
}
/* computer members leave a player's alliance when their values drift too far apart */
function allyTick(n,now){
  const A=allianceOf(myId()),cur=A&&!A.npc?A.members.filter(m=>NPC_SET.has(m)):[],prev=n.alNpc;
  if(prev&&A&&!A.npc&&prev.a===A.id)for(const id of prev.m)if(!cur.includes(id)&&!npcFell(id,null))n.log.unshift({t:now,k:'npcleft',a:id,b:nameOf(id),fx:A.name});
  if(A&&!A.npc)n.alNpc={a:A.id,m:cur};else delete n.alNpc;
}

/* ───────── computer nations go to war ───────── */
/* Every six hours a hawkish computer nation that shares a border with a player it dislikes may
   declare war on it, and one at war strikes at a border hex. The player's own record holds both
   (wars[npc] with by:1, and conquests marked n:npc), written when the player next acts. */
const NPC_HAWK={'npc-vellmark':0.5,'npc-karvesk':0.35,'npc-brennoch':0.25,'npc-tarrow':0.15,'npc-marrowmere':0.1,'npc-lucanto':0.05,'npc-oskaloo':0.03,'npc-ilsund':0.03};
const WAR_SLOT=6*3600e3,NPC_GRACE=2*DAY,NPC_COOL=3*DAY;
function warIn(n,id){const w=n.wars&&n.wars[id];return !!(w&&w.t&&!(((n.peace&&n.peace[id])||0)>w.t));}
function npcPeaceWait(id){return DAY*(1+2*(NPC_HAWK[id]||0));}
/* the chance that computer nation x declares war on n in the roll at ts (0: it may not): one roll of npcWarTick, and
   what an embassy reads ahead of time (emWarCast) */
function npcWarP(n,x,ts,borders,holds){
  const id=x.id;
  if(!borders.has(id)||!canFeature(n,'war')||ts<(n.founded||0)+NPC_GRACE||wrShielded(n,ts))return 0;
  if(((n.peace&&n.peace[id])||0)+NPC_COOL>ts)return 0;
  const gw=gwOf(n,id),af=affinity(x,n);
  const h=clamp((-gw-5)/25,0,1)*0.7+(af<30?0.3:0)+(holds.has(id)?0.4:0);if(h<=0)return 0;
  const ratio=armyPower(x)/Math.max(0.1,armyPower(n));return (NPC_HAWK[id]||0)*Math.min(1,h)*clamp(ratio,0.3,1.5)/1.5*0.3;
}
function npcWarTick(n,now){
  const out=[];if(!n||n.npc||cellOf(n.loc)<0||S.mode==='readonly')return out;
  /* online, the region's treaties first: a computer nation under a non-aggression pact never attacks (the roll waits) */
  if(S.mode==='world'&&!TY.ready)return out;
  const cur=Math.floor(now/WAR_SLOT);
  if(!Number.isInteger(n.wck)||n.wck>cur){n.wck=cur;return out;}
  if(n.wck===cur)return out;
  const T=territory(),mi=T.byId[myId()];if(mi===undefined){n.wck=cur;return out;}
  const P=geoProfile(myId()),borders=new Set(((P&&P.nb)||[]).filter(b=>b.e).map(b=>b.id));
  const holds=new Set();for(let c=0;c<MAP.N;c++)if(T.occ[c]&&T.owner[c]===mi&&T.orig[c]>=0)holds.add(T.list[T.orig[c]].id);
  const taken=new Set();
  for(let k=Math.max(n.wck+1,cur-7);k<=cur;k++){
    const ts=k*WAR_SLOT+hash(n.seed+':slot:'+k)%WAR_SLOT;if(ts>now)break;n.wck=k;
    /* the region's wars are paused (Citadel Ares, #846): no computer nation strikes or declares war */
    if(caPzOn(ts))continue;
    for(const x of NPC_NATIONS){
      const id=x.id,ni=T.byId[id];if(ni===undefined||sameAlliance(myId(),id)||tyPeace(myId(),id))continue;
      const roll=rng(hash(n.seed+':'+id+':'+k))();
      if(warIn(n,id)){
        /* war, round two: nothing is taken from a nation in its grace, or in the days after it rose again */
        if(wrShielded(n,ts))continue;
        const ct=npcCounter(T,ni,ts);if(!ct||taken.has(ct.cell))continue;
        const long=ts-n.wars[id].t>=npcPeaceWait(id);
        if(roll<ct.p*(long?0.35:0.7)){taken.add(ct.cell);n.conq=(n.conq||[]).concat({c:ct.cell,t:ts,n:id});n.log.unshift({t:ts,k:'lost',a:id,b:x.name,fx:landName(ct.cell),c:ct.cell});out.push(`${x.name} struck across the border and took a hex ${placePhrase(ct.cell)}.`);}
        continue;
      }
      const p=npcWarP(n,x,ts,borders,holds);
      if(p>0&&roll<p){
        if(n.wars&&n.wars[id]&&n.wars[id].t)n.wh=(n.wh||[]).concat({w:id,a:n.wars[id].t,b:(n.peace&&n.peace[id])||ts}).slice(-40);
        n.wars={...(n.wars||{}),[id]:{t:ts,by:1}};if(n.peace&&n.peace[id]){n.peace={...n.peace};delete n.peace[id];}
        n.log.unshift({t:ts,k:'npcwar',a:id,b:x.name});out.push(`${x.name} has declared war on ${n.name}.`);
      }
    }
  }
  if(out.length){n.conq=dedupeConq(n.conq||[]);n.log.sort((a,b)=>b.t-a.t);n.log=n.log.slice(0,60);}
  return out;
}

/* ───────── land spent automatically ───────── */
function autoLog(n,cells,now){
  const l=n.log[0];
  if(l&&l.k==='autoland'&&now-l.t<6*3600e3){l.a=String((+l.a||0)+cells.length);l.t=now;l.fx=landName(cells[0]);}
  else n.log.unshift({t:now,k:'autoland',a:String(cells.length),fx:landName(cells[0])});
  n.log=n.log.slice(0,60);
}
/* succession issues come up more often the older the leader gets */
const SUCC_IDS=new Set(ISSUES.filter(i=>i.req&&/leaderAge/.test(reqText(i))).map(i=>i.id));
function succW(n){const a=leaderAge(n);return a>=SUCCESSION_AGE?4+(a-SUCCESSION_AGE):1;}

/* ───────── peace ───────── */
function hexWord(k){return k===1?'one hex':k+' hexes';}
/* hexes nation index a took in war from nation index b and still holds */
function occupiedFrom(T,a,b){const out=[];if(a===undefined||b===undefined)return out;for(let c=0;c<MAP.N;c++)if(T.occ[c]&&T.owner[c]===a&&T.orig[c]===b)out.push(c);return out;}
/* ───────── handing over land taken in war ─────────
   A hex your army took can go to another nation: as it falls (the attack panel's "If it falls") or later (the panel of
   your own hex). It is a border change in your own record (n.bx, marked wr), like the land a peace hands back, and
   territory() keeps it land taken in war: the nation it was taken from still counts it lost, and the new holder may hand
   it on or give it back in its turn. It can go to a nation whose land touches it, on the map and not hidden, and open to
   war: a nation too small for war could never be made to give it back. */
function wgTakers(T,c,skip){
  const mi=T.byId[myId()],seen=new Set();
  for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0)continue;const o=T.owner[nb];if(o<0||o===mi||o===skip)continue;seen.add(o);}
  return [...seen].map(i=>T.list[i]).filter(x=>x&&!x.me&&!x.hid&&!protectedNow(x.id)).sort((a,b)=>a.n.name.localeCompare(b.n.name));
}
/* the attack panel's choice, while the hex is still the defender's (bi) */
function wgForField(T,c,bi){
  const to=wgTakers(T,c,bi);if(!to.length||!S.nation)return '';
  const cur=S.wgFor&&S.wgFor.c===c?S.wgFor.to:'';
  return `<div class="field" style="margin-top:12px"><label class="lbl" for="wg-for">If it falls</label><select class="input" id="wg-for" data-c="${c}"><option value="">${esc(S.nation.name)} keeps it</option>${to.map(x=>`<option value="${esc(x.id)}"${x.id===cur?' selected':''}>Hand it to ${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select></div>`;
}
function wgForPick(T,c,bi){const f=S.wgFor;if(!f||f.c!==c||!f.to)return null;return wgTakers(T,c,bi).find(x=>x.id===f.to)||null;}
/* under your own hex, when your army took it (or it was handed to you after a war) */
function warGiveHex(c,T){
  const mi=T.byId[myId()];if(OBS||mi===undefined||!T.occ||!T.occ[c]||T.owner[c]!==mi||T.isCap[c])return '';
  const o=T.orig[c],from=o>=0&&T.list[o]?T.list[o].n.name:'another nation',to=wgTakers(T,c);
  if(!to.length)return `<p class="hint" style="margin-top:12px">This hex was taken from ${esc(from)} in war. No other nation’s land touches it, so there is nobody to hand it over to.</p>`;
  const ask=S.wgAsk&&S.wgAsk.c===c?to.find(x=>x.id===S.wgAsk.to):null;
  if(ask)return `<div class="wg-ask" role="group" aria-label="Hand this hex over" style="margin-top:14px"><p>Hand this hex to <b>${esc(ask.n.name)}</b>? It becomes theirs at once, and only they can give it back.</p><div class="row" style="margin-top:10px"><button class="btn" data-act="wg-give" data-c="${c}" data-to="${esc(ask.id)}">Hand it over</button><button class="btn ghost" data-act="wg-cancel" data-c="${c}">Cancel</button></div></div>`;
  const sel=S.wgPick&&S.wgPick.c===c&&to.some(x=>x.id===S.wgPick.to)?S.wgPick.to:to[0].id;
  return `<div style="margin-top:14px"><label class="lbl" for="wg-to">Hand this hex over</label><div class="name-row" style="margin-top:6px"><select class="input" id="wg-to" data-c="${c}">${to.map(x=>`<option value="${esc(x.id)}"${x.id===sel?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}${o>=0&&T.list[o]&&x.id===T.list[o].id?' (it was theirs)':''}</option>`).join('')}</select><button class="btn ghost" type="button" data-act="wg-ask" data-c="${c}">Hand over…</button></div><p class="hint" style="margin-top:6px">This hex was taken from ${esc(from)} in war. You can give it to a nation whose land touches it. It still counts as land taken in war.</p></div>`;
}
function warGive(c,to){
  if(OBS){toast(obsWord()+': nothing can be changed.');return;}
  S.wgAsk=null;S.wgPick=null;
  const T=territory(),mi=T.byId[myId()],x=wgTakers(T,c).find(y=>y.id===to);
  if(mi===undefined||!T.occ[c]||T.owner[c]!==mi||T.isCap[c]||!x){toast('That hex can no longer be handed over.');updateMapPanel();redrawMaps();return;}
  /* after everything that has happened to the hex, by the server's clock too: a hand-over dated before the conquest it
     follows (a clock running slow) would find the hex not yet yours, and count for nothing */
  const now=Date.now(),last=collectConquests(null).list.reduce((m,e)=>e.c===c&&e.t>m?e.t:m,0),n=clone(S.nation);
  n.bx=(n.bx||[]).concat({c,t:Math.max(now,last+1),to:x.id,fr:myId(),wr:1});
  n.log.unshift({t:now,k:'hand',a:x.id,b:x.n.name,fx:landName(c),c});n.log=n.log.slice(0,60);
  commit(n);
  S.mapCell=null;updateMapPanel();redrawMaps();toast(`${n.name} handed a hex ${placePhrase(c)} to ${x.n.name}.`);
}
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.dataset)return;
  if(t.id==='wg-for'){const c=+t.dataset.c;S.wgFor=t.value&&c>=0?{c,to:t.value}:null;}
  else if(t.id==='wg-to'){const c=+t.dataset.c;if(c>=0)S.wgPick={c,to:t.value};}
});
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='wg-ask'){const s=document.getElementById('wg-to'),c=+b.dataset.c;if(!(c>=0)||!s||!s.value)return;S.wgAsk={c,to:s.value};S.wgPick={c,to:s.value};updateMapPanel();const f=document.querySelector('#map-panel [data-act="wg-give"]');if(f)f.focus();return;}
  if(a==='wg-cancel'){S.wgAsk=null;updateMapPanel();const f=document.getElementById('wg-to');if(f)f.focus();return;}
  if(a==='wg-give')warGive(+b.dataset.c,b.dataset.to);
});
function peaceButtons(x,ws,small){
  const T=territory(),me=myId(),mine=occupiedFrom(T,T.byId[me],T.byId[x.id]).length,id=esc(x.id),acc=ws.theyOffered&&!ws.iOffered;
  if(ws.iOffered)return `<button class="btn ghost" data-act="peace-withdraw" data-id="${id}">Withdraw the offer</button>`;
  const keep=acc?'Accept peace':mine?(x.npc?'Make peace on current lines':'Offer peace on current lines'):(x.npc?'Make peace':'Offer peace');
  return `<button class="btn${acc?'':' ghost'}" data-act="peace" data-id="${id}" data-terms="keep">${keep}</button>${mine?`<button class="btn ghost" data-act="peace" data-id="${id}" data-terms="return">${small?'Withdraw':'Withdraw from '+hexWord(mine)}${acc?' and accept':x.npc?' and make peace':' and offer peace'}</button>`:''}`;
}
function withdrawPeace(id){
  const ws=warWith(id);if(!ws.war||!ws.iOffered)return;
  const n=clone(S.nation);if(n.peace){n.peace={...n.peace};delete n.peace[id];}if(n.pterm){n.pterm={...n.pterm};delete n.pterm[id];}
  commit(n);S.warMsg='You withdrew your peace offer. Your army may attack again.';S.relMsg={id,txt:S.warMsg};toast('Peace offer withdrawn.');
  if(S.view==='map'){updateMapPanel();redrawMaps();}else render();
}


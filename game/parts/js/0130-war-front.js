/* ───────── the war front ───────── */
function warFront(){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined){go('map');return;}
  const cap=T.list[mi].cap;let best=-1,bd=1e9;
  for(const c of frontier(T).keys()){const d=hexDist(cap,c);if(d<bd){bd=d;best=c;}}
  if(best<0)for(let c=0;c<MAP.N;c++)if(T.occ[c]&&T.orig[c]===mi){const d=hexDist(cap,c);if(d<bd){bd=d;best=c;}}
  if(best<0){const en=enemies()[0];if(en)openMapAt(en.id);else go('map');return;}
  centerMain(best,NEAR_Z);const o=T.owner[best];S.mapSel=o>=0&&!T.list[o].me?T.list[o].id:null;S.mapTarget=null;go('map');
}

/* ───────── relations, on another nation's page ───────── */
function relationCard(x){
  if(OBS||!S.nation||x.me)return '';
  const me=myId(),n=S.nation,ws=warWith(x.id),now=Date.now(),nm=esc(x.n.name),chips=[],rows=[];
  if(ws.war)chips.push(`<span class="chip war">${ws.direct?'At war with you':'Alliance war'}</span>`);
  else if(sameAlliance(me,x.id))chips.push('<span class="chip ok">Your ally</span>');
  else if(ws.truceUntil&&ws.truceUntil>now)chips.push(`<span class="chip">Truce until ${fmtTime(ws.truceUntil)}</span>`);
  else chips.push('<span class="chip">At peace</span>');
  const mine=gwOf(n,x.id);rows.push([x.npc?`How ${nm} regards you`:'Your record with them',`${gwWord(mine)} (${mine>0?'+':''}${mine})`]);
  if(!x.npc){const th=gwOf(x.n,me);rows.push(['Their record with you',`${gwWord(th)} (${th>0?'+':''}${th})`]);}
  if(x.npc){const af=affinity(x.n,n),bloc=NPC_BLOCS.find(b=>b.members.includes(x.id));rows.push(['Affinity',`${af} of 100${bloc?'':` · ${af>=ALLY_MIN?'would join your alliance':'an alliance needs '+ALLY_MIN}`}`]);}
  rows.push(['Alliances',alStripHTML(x.id)]);
  {const tl=TY_RULES.kinds.filter(k=>tyOf(me,x.id,k)).map(k=>TY_K[k][0]);rows.push(['Treaties with you',tl.length?esc(list(tl)):'None']);
    const bk=tyList(x.id).filter(T=>T.st==='broken'&&T.by===x.id&&now-T.bt<TY_RULES.record);
    if(bk.length)rows.push(['Treaties broken',esc(list(bk.map(T=>`${tyA(T.k)} with ${nameOf(T.p[0]===x.id?T.p[1]:T.p[0])} on ${fmtDate(T.bt)}`)))]);}
  /* a training partner knows the other's army as a spy's dossier would: strength, readiness, spending, war policies */
  if(tyOf(me,x.id,'drill')){const d=dossierOf(x);rows.push(['<span aria-hidden="true">⚔️</span> Their army, from joint training',esc(`${brig(x.n)} · readiness ${d.rd==null?'full':d.rd+' of '+d.mx} · defence ${d.dp}% of the budget${d.wp.length?' · '+list(d.wp):''}`)]);}
  {const D=drBroken(me,x.id,now);if(D){const pc=Math.round(TY_RULES.fx.drill.edge*100),u=fmtDate(D.bt+TY_RULES.record);
    rows.push(['Joint training broken',esc(D.by===x.id?`They broke it on ${fmtDate(D.bt)}: your armies fight theirs ${pc}% the stronger until ${u}.`:`You broke it on ${fmtDate(D.bt)}: their armies fight yours ${pc}% the stronger until ${u}.`)]);}}
  let deals=0,held=0;try{for(const d of economy().active)if((d.a===me&&d.b===x.id)||(d.b===me&&d.a===x.id)){if(d.sus)held++;else deals++;}}catch(e){}
  rows.push(['Trade deals with you',deals||held?`${deals} active${held?`, ${held} on hold`:''}`:'None']);
  const past=(n.wh||[]).filter(w=>w.w===x.id).length+(ws.war&&ws.direct?1:0)+(!ws.war&&ws.peaceAt?1:0);
  if(past)rows.push(['Wars between you',String(past)]);
  const acts=[];
  const A=allianceOf(me);
  if(A&&!A.npc&&alMay(A,me,'gate')&&!alFull(A)&&!allianceOf(x.id)&&!ws.war&&!A.invited.includes(x.id)&&!A.pending.includes(x.id))acts.push(`<button class="btn ghost" data-act="al-invite" data-id="${esc(x.id)}">Invite to ${esc(A.name)}</button>`);
  const msg=S.relMsg&&S.relMsg.id===x.id&&S.relMsg.txt?`<p class="war-msg">${esc(S.relMsg.txt)}</p>`:'';
  return `<section class="rel-card"><div class="rel-h"><p class="eyebrow">${esc(n.name)} and ${nm}</p><div class="rel-chips">${chips.join('')}</div></div>
    <dl class="mp-dl rel-dl">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${msg}
    ${warControls(x)}${acts.length?`<div class="row" style="margin-top:12px">${acts.join('')}</div>`:''}</section>`;
}
function warPicker(){
  const n=S.nation;if(!n||cellOf(n.loc)<0||pol(n).pacifistConstitution||!canFeature(n,'war'))return '';
  const now=Date.now(),c=allNations().filter(x=>{if(x.me||sameAlliance(myId(),x.id))return false;const w=warWith(x.id);if(w.war||(w.truceUntil||0)>now)return false;return x.npc||canFeature(x.n,'war');});
  if(!c.length)return '';
  return `<div class="field" style="margin-top:20px"><label class="lbl-h" for="war-pick">Declare war</label><div class="name-row"><select class="input" id="war-pick">${c.map(x=>`<option value="${esc(x.id)}">${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select><button class="btn danger" data-act="war-pick">Review…</button></div><p class="hint">Opens the nation on the map, where you see its army and allies before you confirm.</p>${accountActionHint('war')}</div>`;
}

/* ───────── notifications from other players' records ───────── */
function allianceEvents(n,me){
  const ev=[],al=new Set(alliesOf(me)),since=n.founded||0;
  for(const x of allNations()){
    if(x.npc||x.me)continue;
    for(const l of x.n.log||[]){
      if(l.t<since)continue;
      if(l.k==='war'&&l.a!==me&&al.has(l.a))ev.push({t:l.t,k:'alwar',txt:`${x.n.name} declared war on your ally ${nameOf(l.a)}.`,go:'diplomacy'});
      else if(l.k==='npcwar'&&al.has(x.id))ev.push({t:l.t,k:'alwar',txt:`${l.b} declared war on your ally ${x.n.name}.`,go:'diplomacy'});
      else if(l.k==='aldisband'&&n.allyOf===x.id)ev.push({t:l.t,k:'aldisband',txt:`${x.n.name} dissolved ${l.b}. You are no longer in an alliance.`,go:'diplomacy'});
    }
  }
  return ev;
}

function normalizeR2(d){
  const n=normalizeFix1(d);if(!n)return n;
  const num=(v,f)=>typeof v==='number'&&isFinite(v)?v:f,idOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
  if(Number.isInteger(d.wck))n.wck=d.wck;
  if(num(d.drAt,0)>0)n.drAt=d.drAt;
  const pt={};if(d.pterm&&typeof d.pterm==='object')for(const k of Object.keys(d.pterm).slice(0,40))if(idOk(k)&&(d.pterm[k]==='keep'||d.pterm[k]==='return'))pt[k]=d.pterm[k];if(Object.keys(pt).length)n.pterm=pt;
  if(d.alNpc&&idOk(d.alNpc.a)&&Array.isArray(d.alNpc.m))n.alNpc={a:d.alNpc.a,m:d.alNpc.m.filter(id=>NPC_SET.has(id)).slice(0,8)};
  for(const [a,b] of POLICY_CONFLICTS)if(n.policies[a]&&n.policies[b])delete n.policies[b];
  for(const h of NORM_HOOKS){try{h(n,d);}catch(e){}}
  return n;
}

/* ───────── numbers that agree (Round 3, A) ───────── */
/* One income figure, one way to write a possessive and an amount of people, ranks that say which
   way is good, and figures on the Statistics page that follow from the real growth, coast and tax. */
function poss(name){name=String(name==null?'':name);return /s$/i.test(name)?name+'’':name+'’s';}
/* how much a nation's trade, buildings and cabinet lift its income (1 = no effect) */
function prosperOf(n,id){try{const E=economy();let i=E.byDoc.get(n);if(i===undefined&&id==null&&n&&n===S.nation)id=myId();if(i===undefined&&id!=null)i=E.T.byId[id];return i===undefined?1:E.eff[i].prosper;}catch(e){return 1;}}
/* average income in the nation's own currency: the Census, the factbook and Statistics all show this */
function avgIncome(n,id){return incomeW(wealthW(n))*prosperOf(n,id)*prodOf(n);}
/* an amount of people, given in millions, in the unit that suits its size */
function popUnit(v){v=Math.abs(v);return v<0.0095?{q:1e5,f:x=>fmt0(x*1e6)}:v<0.9995?{q:1e3,f:x=>fmt0(x*1e3)+' thousand'}:v<9.995?{q:100,f:x=>x.toFixed(2)+' million'}:v<999.95?{q:10,f:x=>fmt1(x)+' million'}:v<9999.5?{q:0.1,f:x=>(x/1000).toFixed(2)+' billion'}:v<99995?{q:0.01,f:x=>(x/1000).toFixed(1)+' billion'}:v<999500?{q:0.001,f:x=>Math.round(x/1000)+' billion'}:{q:1e-4,f:x=>(x/1e6).toFixed(2)+' trillion'};}
function popAmt(v){return popUnit(v).f(Math.abs(v));}
const axNum=v=>String(+(+v).toFixed(2));
/* the share of output the state spends on one department: tax revenue times its budget share */
function pubSpend(A,k){return A.s.tax*bpOf(A.n,k)/100;}
/* how well the state can pay for its services: 1 from a 20% tax rate up */
function fundOf(s){return clamp(s.tax/20,0,1);}

/* births, deaths and migration: births minus deaths is the real natural change (growth), and
   natural change plus migration is the growth every other page shows. Rounded in one unit so
   the rows add up. */
function vitalRows(A){
  const n=A.n,P=A.pop,yr=YEAR_MS/DAY,nat=growth(n),tot=totalGrowth(n);
  /* the echo of war: births follow this year's wars, booms and parents (ecVital); deaths are what is left of the natural change */
  const d0=Math.max(P*clamp(4+A.medAge*0.15+(100-A.s.health)*0.05,3,20)/1000/yr,P*4/1000/yr-nat),EV=ecVital(A.x||{id:'',n},P,d0,nat,Date.now()),deaths=EV.deaths,births=EV.births;
  const u=popUnit(Math.max(births,Math.abs(tot))),r=v=>Math.round(v*u.q)/u.q,dR=r(deaths),nR=r(nat),tR=r(tot),mR=tR-nR;
  const sg=v=>Math.abs(v)<0.5/u.q?'None':(v>0?'+':'−')+u.f(Math.abs(v));
  return [['Population growth',Math.abs(tR)<0.5/u.q?'Stable':sg(tR)+' a day','growth'],['Births a day',u.f(dR+nR)],['Deaths a day',u.f(dR)],['Natural change a day',sg(nR)],['Net migration a day',sg(mR)]];
}
/* economic growth: output now against output a year ago, from the nation's own history */
function sOfH(h){return Array.isArray(h.s)?Object.fromEntries(STAT_KEYS.map((k,j)=>[k,h.s[j]])):h.s;}
function econGrowth(A){
  const n=A.n,now=A.now,yr=YEAR_MS;let t0,g0;
  if(n.npc){t0=Math.max(NPC_EPOCH,now-yr);if(now-t0<DAY/2)return null;const o=npcAt(A.x.id,t0)||n;g0=income(o.s)*A.eff.prosper*prodOf(n,t0)*npcPop(n,t0);}
  else{let b=null;for(const h of n.hist||[]){if(!h||now-h.t<DAY/2)continue;if(!b||Math.abs(now-yr-h.t)<Math.abs(now-yr-b.t))b=h;}if(!b)return null;t0=b.t;g0=histIncome(b,A.eff.prosper)*b.p;}
  const g1=A.g/1e6;if(!(g0>0&&g1>0))return null;
  return clamp((Math.pow(g1/g0,yr/(now-t0))-1)*100,-99,999);
}
function econGrowthText(A){const v=econGrowth(A);if(v==null)return 'Too early to tell';const r=Math.round(v*10)/10;return (r>0?'+':r<0?'−':'')+fmt1(Math.abs(r))+'% a year';}

/* incomes follow a lognormal spread whose Gini is the nation's: every group's mean comes from
   one Lorenz curve, so the poorest tenth earn less than the poorest fifth, and the fifths
   average out to the national figure */
function giniOf(s){return clamp(0.2+(100-s.equal)*0.0045,0.18,0.68);}
function nCdf(x){const t=1/(1+0.3275911*Math.abs(x)/Math.SQRT2),y=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x/2);return x>=0?(1+y)/2:(1-y)/2;}
function nInv(p){let a=-9,b=9;for(let k=0;k<60;k++){const m=(a+b)/2;if(nCdf(m)<p)a=m;else b=m;}return (a+b)/2;}
function incBand(s,p0,p1){const sig=Math.SQRT2*nInv((giniOf(s)+1)/2),L=p=>p<=0?0:p>=1?1:nCdf(nInv(p)-sig);return (L(p1)-L(p0))/(p1-p0);}

/* the cities of a nation by size: the capital keeps its share and the rest follow a rank-size
   rule, older and better-built cities first, so a new city never outgrows the capital */
function cityPopsOf(A){{const cp=cpAlmanac(A);if(cp)return cp;}
  const T=territory(),hi=T.byId[A.x.id],n=A.n,capPop=A.people*A.capShare,head=[n.capital+' (capital)',capPop];
  if(hi===undefined)return [head];
  const now=A.now,list=cityState(T).all.filter(c=>c.active&&c.hi===hi&&!(c.cap&&c.fid===A.x.id));
  const age=c=>{if(c.npc)return 4;const r=(c.fn&&Array.isArray(c.fn.cities)?c.fn.cities:[]).find(q=>q.id===c.id);return r&&r.t?Math.max(0,now-r.t)/YEAR_MS:1;};
  const ws=list.map(c=>({c,w:(1+c.done.length*0.35+Math.min(4,age(c))*0.25)*(0.75+(hash(String(c.nm))%40)/100)})).sort((a,b)=>b.w-a.w);
  let out=ws.map((q,k)=>[q.c.nm,capPop/(k+2)*clamp(0.45+0.2*q.w,0.55,0.98)]);
  const rest=Math.max(0,A.people*A.urban/100-capPop),sum=out.reduce((a,q)=>a+q[1],0);
  if(sum>rest&&sum>0)out=out.map(([nm,v])=>[nm,v*rest/sum]);
  return [head].concat(out).sort((a,b)=>b[1]-a[1]);
}
/* warships need a coast: the fleet scales with the share of the land that touches the sea, up to
   double for an island nation, and with how militaristic the nation is; a landlocked nation keeps at most a few boats on its lakes */
function warships(A){
  const P=geoProfile(A.x.id),co=P?P.coast:0,nf=!!A.p.navalFleet;
  if(!co)return nf?fmt0(2+hash(A.x.id+':lake')%4)+' patrol boats on its lakes':P?'None, the nation is landlocked':'None';
  const f=clamp(co/Math.max(8,P.tot*0.3),0.1,2),v=Math.round((nf?4+A.brig*0.6:A.brig*0.15)*f*clamp(0.2+A.s.mil/62.5,0.2,1.8));
  return v?fmt0(v):'None';
}
function spendText(A,k,none){const v=pubSpend(A,k),m=A.g*v/100;return m>=1?fmtBig(m)+' '+esc(curPl(A.n))+' a year':none;}

/* ranks: #1 is the highest value. Where lower is better the rank says so in words, and a
   nation with no value (no land yet) gets a dash instead of a rank */
const LOWER_BETTER=new Set(['crime','corrupt','unemp','infl','debt','co2','murder','aqi']);
const NEEDS_LAND=new Set(['area','density','coast']);
function rankWords(r,of,low){if(!r)return '—';if(!low)return `#${r} of ${of}`;return r===1?'Highest':r===of?'Lowest':ordinal(r)+' highest';}
function rankIn(key,id){
  const f=RANKED[key];if(!f)return null;const every=[...allAlmanacs().values()],me=every.find(A=>A.x.id===id);if(!me)return null;
  const all=every.filter(A=>!(NEEDS_LAND.has(key)&&!A.hexes));if(!all.includes(me))return {r:0,of:all.length,k:key};
  const v=f(me);return {r:1+all.filter(A=>f(A)>v+1e-9).length,of:all.length,k:key};
}
function rkCell(r){if(!r)return '';if(!r.r)return '—';return LOWER_BETTER.has(r.k)?`${rankWords(r.r,r.of,true)}<span class="rk-of"> of ${r.of}</span>`:`#${r.r}<span> of ${r.of}</span>`;}
function rkTile(r){if(!r)return '';if(!r.r)return 'No rank until settled';return (LOWER_BETTER.has(r.k)?rankWords(r.r,r.of,true)+' of '+r.of:`#${r.r} of ${r.of}`)+' in '+REGION;}
/* the Census: the wealth scale shows money, so it keeps the money name there */
function cenName(k){return k==='wealth'?'Average Income':STATS[k].n;}
/* a nation without land has no area or buildings to rank, and one that hosts no foreign mission no place among the hosts */
function cenHas(k,x){return k==='host'?emHostOf(x.id).c>0:!((k==='area'||k==='dev')&&areaOf(x.id)<=0);}
function cenRankOf(k,y,all,now){if(!cenHas(k,y))return 0;const v=statVal(k,y,now);return 1+all.filter(x=>cenHas(k,x)&&statVal(k,x,now)>v+1e-9).length;}
function cenRankText(k,y,all,now){return rankWords(cenRankOf(k,y,all,now),all.filter(x=>cenHas(k,x)).length,STATS[k].g<0);}

/* history for the charts: a player's snapshots, or a computer nation's record of one law a day */
function histOf(n,A){
  const cur={t:A.now,p:A.pop,s:STAT_KEYS.map(k=>n.s[k]),e:A.eff.prosper,q:prodOf(n,A.now),w:wbOf(n)};
  const H=n.npc?(n._hist||[]).filter(q=>q.t<A.now).slice(-89).map(q=>({t:q.t,p:npcPop(n,q.t),s:STAT_KEYS.map(k=>q.s[k]),q:prodOf(n,q.t)})):(n.hist||[]).slice();
  return H.map(q=>q.e?q:{...q,e:A.eff.prosper}).concat(cur);
}
const HIST_SERIES=[
  ['Population',h=>h.p,v=>fmtPop(v),{ax:v=>v?(v>=1000?axNum(v/1000)+'B':axNum(v)+'M'):'0'}],
  ['Average income',h=>histIncome(h),v=>fmt0(v),{ax:v=>v>=1000?axNum(v/1000)+'K':fmt0(v)}],
  ['Happiness',h=>h.s[STAT_KEYS.indexOf('happy')],v=>fmt1(v),{fixed:[0,100]}],
  ['Crime',h=>h.s[STAT_KEYS.indexOf('crime')],v=>fmt1(v),{fixed:[0,100]}],
  ['Militarism',h=>h.s[STAT_KEYS.indexOf('mil')],v=>fmt1(v),{fixed:[0,100]}],
  ['Eco-friendliness',h=>h.s[STAT_KEYS.indexOf('env')],v=>fmt1(v),{fixed:[0,100]}]
];
/* a line chart with a labelled y-axis: 0 to 100 for the census scales, from zero for the rest */
function niceStep(x){const p=Math.pow(10,Math.floor(Math.log10(x))),m=x/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p;}
function lineChart(title,pts,fv,sc){
  sc=sc||{};const W=320,H=124,pad={l:30,r:10,t:8,b:18};
  if(pts.length<2)return `<figure class="lc"><figcaption>${esc(title)}</figcaption><p class="hint lc-empty">${pts.length?`Now ${esc(fv(pts[0][1]))}. A line appears once there are two snapshots.`:'No history yet.'}</p></figure>`;
  const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs);
  let y0=0,y1,ticks;
  if(sc.fixed){[y0,y1]=sc.fixed;ticks=[y0,(y0+y1)/2,y1];}
  else{const hi=Math.max(...ys,0),st=niceStep(Math.max(hi,1e-6)/3),k=Math.max(1,Math.ceil(hi/st-1e-9));y1=k*st;ticks=Array.from({length:k+1},(_,j)=>j*st);}
  const ax=sc.ax||(v=>fmt0(v)),X=t=>pad.l+(t-x0)/(x1-x0||1)*(W-pad.l-pad.r),Y=v=>pad.t+(1-(clamp(v,y0,y1)-y0)/(y1-y0||1))*(H-pad.t-pad.b);
  const d=pts.map((q,k)=>(k?'L':'M')+X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(''),last=pts[pts.length-1];
  const area=d+`L${X(last[0]).toFixed(1)},${(H-pad.b)}L${X(pts[0][0]).toFixed(1)},${H-pad.b}Z`;
  const grid=ticks.map(v=>{const y=Y(v).toFixed(1);return `<line x1="${pad.l}" x2="${W-pad.r}" y1="${y}" y2="${y}" class="${v===y0?'lc-base':'lc-grid'}"/><text x="${pad.l-5}" y="${(+y+3).toFixed(1)}" class="lc-t lc-yt" text-anchor="end">${esc(ax(v))}</text>`;}).join('');
  const data=JSON.stringify(pts.map(q=>[q[0],fv(q[1])]));
  return `<figure class="lc"><figcaption>${esc(title)} <b>${esc(fv(last[1]))}</b></figcaption>
    <svg viewBox="0 0 ${W} ${H}" class="lc-svg" role="img" aria-label="${esc(title)}: ${esc(fv(pts[0][1]))} to ${esc(fv(last[1]))}, on a scale from ${esc(ax(y0))} to ${esc(ax(y1))}" data-lc='${esc(data)}' data-x0="${x0}" data-x1="${x1}" data-pl="${pad.l}" data-pr="${pad.r}" tabindex="0">
      ${grid}
      <path d="${area}" class="lc-area"/><path d="${d}" class="lc-line"/>
      <circle cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="4" class="lc-dot"/>
      <line class="lc-x" x1="0" x2="0" y1="${pad.t}" y2="${H-pad.b}" hidden/>
      <text x="${pad.l}" y="${H-4}" class="lc-t">${esc(fmtDate(x0))}</text><text x="${W-pad.r}" y="${H-4}" class="lc-t" text-anchor="end">${esc(rel(x1))}</text>
    </svg></figure>`;
}
/* keep the prosperity factor stored with each history snapshot, with Productivity (q) and Prosperity beyond 100 (w)
   (growth without a ceiling) */
NORM_HOOKS.push((n,d)=>{
  if(!Array.isArray(n.hist)||!Array.isArray(d.hist))return;
  const e=new Map(),fin=v=>typeof v==='number'&&isFinite(v);
  for(const h of d.hist)if(h&&typeof h.t==='number'){const o={};if(fin(h.e))o.e=clamp(h.e,0.3,3);if(fin(h.q)&&h.q>1)o.q=clamp(h.q,1,1e17);if(fin(h.w)&&h.w>0)o.w=clamp(h.w,0,1e4);if(Object.keys(o).length)e.set(h.t,o);}
  if(e.size)n.hist=n.hist.map(h=>e.has(h.t)?{...h,...e.get(h.t)}:h);
});
/* ───────── Round 3: the map and the land ───────── */

/* The opening view: the first time the world map is drawn in a session it centres on your nation,
   close enough for land types and their markings to show. Fit still shows the whole region. */
function homeView(cv){
  const n=S.nation;if(!n||cellOf(n.loc)<0||!cv||!cv.clientWidth||!cv.clientHeight)return null;
  const T=territory(),i=T.byId[myId()];if(i===undefined)return null;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(let c=0;c<MAP.N;c++)if(T.owner[c]===i){const x=MAP.cx[c],y=MAP.cy[c];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x0>x1)return null;
  const w=cv.clientWidth,h=cv.clientHeight,base=Math.min(w/MAP.W,h/MAP.H),fit=Math.min(w/(x1-x0+10*HEX_W),h/(y1-y0+10*HEX_R))/base;
  return {z:clamp(Math.min(15/(HEX_W*base),fit),1.5,MAX_Z),cx:(x0+x1)/2,cy:(y0+y1)/2};
}

/* One vocabulary for land: the land types of the map key, in tooltips, panels, cities and toasts. */
const PLACE_IN=['','in the farmlands of','in the forests of','in the marshes of','in the dry steppes of','in the hills of','in the mountains of','on reclaimed land off'];
function placeIn(i){return (MAP.T[i]>=2&&PLACE_IN[BIOME[i]])||TERRAIN_IN[MAP.T[i]]||'';}
function terrCount(cells){
  const k=new Array(BIOME_NAME.length).fill(0);let lk=0;for(const c of cells){if(MAP.T[c]>=2)k[BIOME[c]]++;else if(isLake(c))lk++;}
  const out=k.map((v,b)=>[v,b]).filter(([v,b])=>v&&b).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(([v,b])=>`${BIOME_NAME[b].toLowerCase()} (${v})`);
  if(lk)out.push(`lake (${lk})`);return out;
}
/* the map key: each land type with the colour and marking it has on the map */
const TERR_GLYPH={
  forest:'<circle cx="-2.4" cy="-2" r="1.6"/><path d="M-2.4-.4v1.8"/><circle cx="2.2" cy="-.4" r="1.6"/><path d="M2.2 1.2v1.8"/>',
  marsh:'<path d="M-3.6 1.8h3M.6-.4h3M-2.1 1.8l-.6-2.4M-2.1 1.8l.8-2.2M2.1-.4v-2.4"/>',
  arid:'<g style="fill:var(--coast);stroke:none"><circle cx="-2.6" cy="-1" r=".7"/><circle cx=".4" cy="1.6" r=".7"/><circle cx="2.8" cy="-.8" r=".7"/><circle cx="-.8" cy="-2.6" r=".7"/></g>',
  hill:'<path d="M-4.6 2Q-2.3-2 0 2M-.6 1Q1.8-2.8 4.2 1"/>',
  mount:'<path d="M-4.2 2.6L0-3.2l4.2 5.8"/>',
  polder:'<path style="stroke:var(--ink);opacity:.4" d="M-4-2.4h8M-4 0h8M-4 2.4h8"/>'
};
function terrLegend(){
  return [['land','Farmland'],['forest','Forest'],['marsh','Marsh'],['arid','Dry steppe'],['hill','Hills'],['mount','Mountains'],['polder','Reclaimed land'],['sea-2','Shallow sea'],['sea','Ocean']].map(([v,l])=>`<span class="lg"><svg class="lg-t" width="20" height="15" viewBox="-10 -7.5 20 15" aria-hidden="true"><rect x="-9.5" y="-7" width="19" height="14" rx="2" style="fill:var(--${v});stroke:var(--rule-2)"/>${TERR_GLYPH[v]?`<g transform="scale(1.35)" style="fill:none;stroke:var(--coast);stroke-width:.85">${TERR_GLYPH[v]}</g>`:''}</svg>${l}</span>`).join('');
}
/* hills get a marking of their own, like the other land types */
function hillGlyphs(g,cells,col,s){
  if(!cells||!cells.length)return;g.beginPath();
  for(const i of cells){const x=MAP.cx[i],y=MAP.cy[i];g.moveTo(x-4.6,y+2);g.quadraticCurveTo(x-2.3,y-2,x,y+2);g.moveTo(x-0.6,y+1);g.quadraticCurveTo(x+1.8,y-2.8,x+4.2,y+1);}
  g.strokeStyle=col.coast;g.lineWidth=1/s;g.stroke();
}

/* Settling: a capital needs an island big enough for the core it starts with. On a smaller islet the
   core spread over the sea to other islands and coasts, leaving a nation in scattered pieces. */
function isletProblem(cell,T){
  const k=MAP.comp[cell];if(k<0)return '';
  let free=0;for(let c=0;c<MAP.N&&free<CORE_HEXES;c++)if(MAP.comp[c]===k&&MAP.T[c]>=2&&T.owner[c]<0)free++;
  if(free>=CORE_HEXES)return '';
  const C=MAP.comps[k],nm=C.name?cap1(C.name):'This islet',all=free===C.size;
  return `${nm} has only ${free} ${all?'':'free '}${free===1?'hex':'hexes'} of land, too few for the ${CORE_HEXES} a new nation starts with, so your land would be scattered across the sea. Choose an island with at least ${CORE_HEXES} free hexes.`;
}

/* where a hex lies from your capital */
function compass(a,b){const dx=MAP.cx[b]-MAP.cx[a],dy=MAP.cy[a]-MAP.cy[b];return ['east','north-east','north','north-west','west','south-west','south','south-east'][((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8];}
function fromCap(c,T){
  const mi=T.byId[myId()];if(mi===undefined)return '';const cap=T.list[mi].cap,d=hexDist(cap,c);
  return d?`${d} ${d===1?'hex':'hexes'} ${compass(cap,c)} of ${S.nation.capital}`:`${S.nation.capital} itself`;
}
/* a suggested city site: where it lies, the land it would work, and what its first buildings would add there */
function siteCard(c,T,mi){
  const sc=siteCity(c,T),d=sc?sc.dist:[],L=siteLand(d),g=siteGains(d,S.nation);
  const f=[fromCap(c,T),isCoastal(c)?'on the coast':'inland',d.length+' '+(d.length===1?'hex':'hexes')+' of land to work'+(L.hills?`, ${L.hills} of them hills or mountains`:'')];
  if(L.oil)f.push(L.oil===1?'an oil deposit':L.oil+' oil deposits');
  {const sea=siteSea(c);if(sea)f.push(sea);}
  return {facts:f.join(' · '),gain:g.length?siteGainText(g)+' a day':''};
}
function hexFromCap(c,T){const t=fromCap(c,T);return t&&!T.isCap[c]?`<div><dt>From the capital</dt><dd>${esc(t.replace(/ of [^]*$/,''))}</dd></div>`:'';}

/* ───────── claiming land without a pointer, and taking a claim back ───────── */
/* Every block you can claim is listed with a button, so the land office works from the keyboard as
   well as on the map. A claim made in the last 24 hours can be released while no city stands on it:
   the claim is deleted from your record, so the credit comes back and the Atlas no longer shows it,
   as if it had never been made. Older claims are history and stay. */
const RELEASE_MS=DAY;
/* Claims a trip needed (n.xph, [{c,t}]: the claim's hex and time). A trip's reach is measured only when it sets out
   (expPlan, flPlan), and a recent claim gives its credit back when released, so a nation could claim toward a site,
   send its explorers and release the land for its credits (asked in region chat, 27 Nov 2026). Now, when a team
   reaches its site only thanks to land claimed in the last 24 hours, the recent claims within its reach of the site
   are held as it sets out: they stay yours and can no longer be released (releaseClaims). A hold ends with its
   claim's 24 hours, and a hex claimed again later is a new claim, free of it. */
const XPH_MAX=400;
/* the recent claims a trip to cell needs, [{c,t}]: none when the land held before them reaches it anyway. dist(T2)
   measures the trip on a territory without the recent claims, the way its plan measures it (−1: out of reach) */
function xpHoldFor(T,cell,rg,dist){
  const R=recentClaims(T);if(!R.length)return [];
  const owner=T.owner.slice();for(const e of R)owner[e.c]=-1;
  const d=dist({...T,owner});if(d>=0&&d<=rg)return [];
  const near=R.filter(e=>hexDist(e.c,cell)<=rg);
  return (near.length?near:R).map(e=>({c:e.c,t:e.t}));
}
/* the holds kept: those still within their claim's 24 hours, the newest XPH_MAX */
function xphKeep(L,now){const seen=new Set(),out=[];for(const h of L||[]){if(!h||!Number.isInteger(h.c)||h.c<0||h.c>=MAP.N||typeof h.t!=='number'||!isFinite(h.t)||now-h.t>=RELEASE_MS)continue;const k=h.c+'|'+h.t;if(!seen.has(k)){seen.add(k);out.push({c:h.c,t:h.t});}}return out.slice(-XPH_MAX);}
/* a trip sets out: its holds join the nation's (n: the record being saved) */
function xphAdd(n,hold,now){if(!hold.length)return;const v=xphKeep((n.xph||[]).concat(hold),now);if(v.length)n.xph=v;else delete n.xph;}
NORM_HOOKS.push((n,d)=>{const v=xphKeep(d&&Array.isArray(d.xph)?d.xph:[],Date.now());if(v.length)n.xph=v;});
function claimList(T,n){
  if(landCredits(n)<1)return '';
  const mi=T.byId[myId()];if(mi===undefined)return '';
  const cap=T.list[mi].cap,rows=[];
  for(const b of claimableBlocks(T)){const plan=blockPlan(T,b);if(plan.length)rows.push({b,c:plan[0],k:plan.length,plan,d:hexDist(cap,plan[0])});}
  if(!rows.length)return '';
  rows.sort((a,b)=>a.d-b.d||b.k-a.k||a.b-b.b);
  return `<details class="lc-list" data-keep="lcOpen"${S.lcOpen?' open':''}><summary>Choose from a list (${rows.length} ${rows.length===1?'block':'blocks'})</summary><ul class="lc-rows">${rows.slice(0,40).map(r=>`<li><button type="button" class="linkish" data-act="lc-pick" data-b="${r.b}">${esc(cap1(landName(r.c)))}, ${r.d} ${r.d===1?'hex':'hexes'} ${compass(cap,r.c)}</button><span class="hint">${r.k} free: ${esc(list(terrCount(r.plan)))}</span></li>`).join('')}</ul></details>`;
}
/* the hexes where the nation's colonies landed (n.cln, landing parties). Each stays, as a city's hex does: before a
   colony has a city all its land is recent claims, apart from home, so releasing any one of them left the rest "cut
   off" and the whole colony went (The Wandering Isles, 28 November 2026). The landing hex holds the colony instead,
   as the capital holds the homeland */
function colonyLandings(n){return new Set((Array.isArray(n&&n.cln)?n.cln:[]).map(C=>C&&C.c).filter(Number.isInteger));}
/* the claims that can still be released. Not the hex a swap took (its claim made at the swap, n.lswT): a swap costs
   no credit, so releasing what it took would turn any old hex into a credit, and a hex a trip needed into one too */
function recentClaims(T){
  const n=S.nation,mi=T.byId[myId()];if(!n||mi===undefined||!Array.isArray(n.claims))return [];
  const now=Date.now(),city=new Set((n.cities||[]).map(c=>c.c)),col=colonyLandings(n),old=new Set();
  for(const e of n.claims)if(now-e.t>=RELEASE_MS)old.add(e.c);
  return n.claims.filter(e=>now-e.t<RELEASE_MS&&!(n.lcgT&&e.t<=n.lcgT)&&!(n.lswT&&e.t===n.lswT)&&!old.has(e.c)&&!city.has(e.c)&&!col.has(e.c)&&T.owner[e.c]===mi&&!T.occ[e.c]&&!T.isCap[e.c]);
}
function claimBatches(R){
  const out=[];let cur=null;
  for(const e of [...R].sort((a,b)=>a.t-b.t)){if(cur&&e.t-cur.last<=2000){if(!cur.cells.includes(e.c))cur.cells.push(e.c);cur.last=e.t;}else out.push(cur={t:e.t,last:e.t,cells:[e.c]});}
  return out.reverse();
}
function releaseBox(T){
  const B=claimBatches(recentClaims(T));if(!B.length)return '';
  const H=xpHeld(S.nation);
  return `<details class="lc-list" data-keep="relOpen"${S.relOpen?' open':''}><summary>Release recent claims</summary><p class="hint">Land claimed in the last 24 hours can be given up again. Each hex returns its land credit; hexes with a city on them stay yours, as does the hex where a colony landed, and so does land a team you sent out needed to reach its site.</p><ul class="lc-rows">${B.slice(0,8).map(b=>`<li><span>${b.cells.length===1?'A hex':b.cells.length+' hexes'} ${esc(placePhrase(b.cells[0]))}, claimed ${rel(b.t)}</span>${b.cells.some(c=>H.has(c))?`<span class="hint">Held: a team you sent out needed ${b.cells.length===1?'it':'this land'}</span>`:`<button type="button" class="btn ghost small-btn" data-act="lc-release" data-t="${b.t}">Release ${b.cells.length===1?'it':'them'}</button>`}</li>`).join('')}</ul></details>`;
}
function releaseHex(c,T){
  if(!recentClaims(T).some(e=>e.c===c)){
    const n=S.nation,now=Date.now();
    return n&&colonyLandings(n).has(c)&&(n.claims||[]).some(e=>e.c===c&&now-e.t<RELEASE_MS)&&T.owner[c]===T.byId[myId()]?`<p class="hint" style="margin-top:12px">You claimed this hex in the last 24 hours, but your colony landed here and its land is held from this hex, so it stays yours.</p>`:'';
  }
  if(xpHeld(S.nation).has(c))return `<p class="hint" style="margin-top:12px">You claimed this hex in the last 24 hours, but a team you sent out needed it to reach its site, so it stays yours.</p>`;
  return `<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="lc-release" data-c="${c}">Release this claim (1 credit back)</button></div><p class="hint" style="margin-top:6px">You claimed this hex in the last 24 hours, so you can still give it up.</p>`;
}
/* the patches of a nation's land in T: cell → patch number, for the hexes nation j owns, joined edge to edge */
function landPatches(T,j){
  const own=new Set(),id=new Map();if(j===undefined)return id;
  for(const c of ownCells(T,j))own.add(c);
  let k=0;for(const c of own){if(id.has(c))continue;const st=[c];id.set(c,k);while(st.length){const x=st.pop();for(let d=0;d<6;d++){const y=MAP.nbr[x*6+d];if(y>=0&&own.has(y)&&!id.has(y)){id.set(y,k);st.push(y);}}}k++;}
  return id;
}
/* the hexes nation i holds in T, in the map's own order: every nation's are listed in one pass over the map and kept with
   T (a change of land makes a new T), so a page that asks for many nations, or often, does not walk the map each time.
   The list is shared: a caller that changes it takes a copy */
const OWN_CELLS=new WeakMap();
function ownCells(T,i){
  let m=OWN_CELLS.get(T);if(!m){m=[];for(let c=0;c<MAP.N;c++){const o=T.owner[c];if(o>=0)(m[o]||(m[o]=[])).push(c);}OWN_CELLS.set(T,m);}
  return i>=0&&m[i]||[];
}
/* the hexes held for a trip (n.xph), for the claims still on record as they were when it set out */
function xpHeld(n){const on=new Set(((n&&n.claims)||[]).map(e=>e&&e.c+'|'+e.t));return new Set(((n&&n.xph)||[]).filter(h=>h&&on.has(h.c+'|'+h.t)).map(h=>h.c));}
function releaseClaims(cells){
  const T=territory(),ok=new Set(recentClaims(T).map(e=>e.c));cells=[...new Set(cells)].filter(c=>ok.has(c));
  if(!cells.length){toast('That land can no longer be released.');updateMapPanel();redrawMaps();return;}
  const asked=new Set(cells);
  const without=drop=>{const n=clone(S.nation),d=new Set(drop);n.claims=n.claims.filter(e=>!d.has(e.c));return n;};
  const patchesOf=n=>{const prev=S.nation;S.nation=n;try{const T2=territory();return landPatches(T2,T2.byId[myId()]);}finally{S.nation=prev;}};
  /* recent claims the release would cut off go with it: claimed next to the land given up, they would stay behind as
     an outpost to claim onward from, past the rule that land is claimed next to your borders. A patch of recent claims
     that was apart already (an island shore reached from a harbour) stays, as does any patch holding older land, a
     city, the capital or a colony's landing hex, which the rest of the land does not depend on */
  const P0=landPatches(T,T.byId[myId()]),size0=new Map();for(const k of P0.values())size0.set(k,(size0.get(k)||0)+1);
  for(let i=0;i<8;i++){
    const P1=patchesOf(without(cells)),groups=new Map(),drop=new Set(cells),add=[];
    for(const [c,k] of P1)(groups.get(k)||groups.set(k,[]).get(k)).push(c);
    for(const p of groups.values()){
      if(p.some(c=>!ok.has(c)||drop.has(c)))continue;
      const k0=P0.get(p[0]);if(size0.get(k0)===p.length&&p.every(c=>P0.get(c)===k0))continue;
      add.push(...p);
    }
    if(!add.length)break;
    cells=cells.concat(add);
  }
  /* a hex your own core would take back is not freed by releasing it, so it is kept as a claim */
  const kept=n=>{const prev=S.nation;S.nation=n;try{const T2=territory(),j=T2.byId[myId()];return cells.filter(c=>j!==undefined&&T2.owner[c]===j);}finally{S.nation=prev;}};
  let stay=kept(without(cells));if(stay.length){cells=cells.filter(c=>!stay.includes(c));if(cells.length&&kept(without(cells)).length)cells=[];}
  if(!cells.length){toast('Your core land would grow straight back over that hex, so it stays a claim.');return;}
  /* land a trip needed to reach its site stays, and so does the claim that would cut it off */
  {const H=xpHeld(S.nation),held=cells.filter(c=>H.has(c));
    if(held.length){toast(held.some(c=>asked.has(c))?`A team you sent out needed ${asked.size===1?'this hex':'that land'} to reach its site, so it stays yours.`:'Releasing that would cut off land a team you sent out needed to reach its site, so it stays yours.');return;}}
  const n=without(cells),auto=!!n.autoLand,cut=cells.filter(c=>!asked.has(c)).length;if(auto)n.autoLand=false;
  /* the lifetime count of land claimed gives back what is released: claiming the same hex again counts it once */
  const gone=(S.nation.claims||[]).filter(e=>cells.includes(e.c)).length;if(n.tly&&n.tly.claim)n.tly.claim=Math.max(0,n.tly.claim-gone);
  commit(n);S.mapCell=null;S.mapClaim=null;render();
  toast(`${n.name} released ${cells.length===1?'a hex':cells.length+' hexes'}${cut?`, ${cut===1?'one of them':cut+' of them'} because ${cut===1?'it':'they'} would have been cut off from the rest of your land`:''}: ${cells.length===1?'one land credit is':cells.length+' land credits are'} free to spend again.${auto?' Automatic spending is now off, so they wait for you.':''}`);
}

/* ───────── how to get more land, reclaimed land and a navy ───────── */
function landHelp(n){
  const coast=geo(n,'coast'),navy=!!pol(n).navalFleet,rc=(n.rec||[]).length;
  return `<details class="lc-list lc-help" data-keep="lhOpen"${S.lhOpen?' open':''}><summary>More land, reclaimed land and a navy</summary>
    <p><b>Land credits.</b> Your nation is founded with ${FOUND_CREDITS}, every city you found earns ${CITY_CREDITS}, your population earns more as it grows, and each milestone adds a few. Finishing the charter list earns 3, a daily desk cleared in your first week earns 2 instead of 1, and coming back on a second and a third day earns 2 each. Some discoveries and decisions give bonus credits. Each credit claims one free hex next to your borders, or a free shore that a completed coastal Harbour reaches across up to ${mpHarbourReach(n)} hexes of water: another island, or the far side of a bay on your own coast. Turn on <b>Harbour reach</b> in the map key to see how far your harbours reach.</p>
    <p><b>Lakes.</b> A lake, water shut in by land and joined to no sea, is claimed like land: a credit a hex, from land or lake of yours next to it. Your colour lies paler over it, so the water shows through. A lake yields nothing and holds no city or road, but it closes the gap in your borders and joins you to its far shore. Spending credits for you takes land only.</p>
    <p><b>Staying small.</b> A nation that would rather keep its borders can pause land credit gains in Settings › Land. Credits earned meanwhile are stored, and all of them can be spent once gains are back on. ${lhLink('Land settings')}</p>
    <p><b>Science instead of land.</b> Once the National Research Laboratory is at work, its land office will take credits you would rather not spend on the map: ${RS_RULES.lcPer} land credits for one Research Credit, on the Research page's Overview. The land you already hold stays yours.</p>
    <p><b>The most land a nation may hold</b> is ${HEX_MAX.toLocaleString('en-US')} hexes. A nation that holds them can claim no more, and the land office pays more for the credits it has left: ${RS_RULES.lzPer} for one Research Credit instead of ${RS_RULES.lcPer}.</p>
    <p><b>Swapping land.</b> Once a day you may give up a hex you claimed and take a free one instead, at no cost: select the hex on the map and choose <b>Swap this hex</b>. Hexes with a city, a road or railway, the hex where a colony landed, your starting core and land taken in war cannot be swapped, and nothing may be cut off from the rest of your land.</p>
    <p><b>Reclaimed land</b> comes from decisions and, once free land runs short, from your own engineers. Nations with a coast are now and then asked about dykes, polders, artificial islands, floating homes or a runway in the bay. Choosing to build turns one to three hexes of shallow sea into land, wherever the water touches only your own coast, up to ${REC_MAX} hexes in all. When fewer than ${RECW_NEAR} free hexes border your land, or less than ${Math.round(RECW_FREE*100)}% of the region is unclaimed, the Territory section on the Nation page lets you pay for more, one hex at a time, up to ${RECW_MAX}. ${rc?`${esc(n.name)} has reclaimed ${rc} ${rc===1?'hex':'hexes'} so far.`:coast?'Your coast qualifies.':`${esc(n.name)} has too little coast for these decisions to come up.`}</p>
    <p><b>A navy</b> (the Blue-Water Navy law) also comes from decisions: coastal nations are asked from time to time whether to build a fleet, a naval base or convoy escorts. With it, expeditions travel 15 hexes further and roll +3 on islets, your troops cross the sea without losing strength, and your harbours reach ${MP_NAVY_REACH} hexes across water instead of ${MP_CLAIM_REACH} to claim land. No building gives you one. ${navy?`${esc(n.name)} has a navy.`:`${esc(n.name)} has no navy yet.`}</p>
  </details>`;
}
function landExtras(n){const T=territory();return claimList(T,n)+releaseBox(T)+landHelp(n);}

function navyReach(n){return pol(n).navalFleet?'Claim land toward the empty corners of the map to bring more of it within reach.':'Claim land toward the empty corners of the map, or get a navy: the Blue-Water Navy law, which comes from decisions about a fleet offered to coastal nations, lets your explorers travel 15 hexes further.';}

/* ───────── migration routes: a key with numbers, and the figures on hover ───────── */
const MIG_PREF='statehood.migmap',MIG_NUM=10;
const migHits=[];
function migPref(){try{return localStorage.getItem(MIG_PREF)==='1';}catch(e){return false;}}
function migSave(on){try{if(on)localStorage.setItem(MIG_PREF,'1');else localStorage.removeItem(MIG_PREF);}catch(e){}const k=document.getElementById('mig-key');if(k)k.innerHTML=migKey();}
function migRoutes(T){const M=migration();return M.T!==T?[]:M.flows.filter(f=>f.f>0.002).sort((a,b)=>b.f-a.f).slice(0,24);}
const migWidth=(f,mx)=>1.2+3.2*Math.sqrt(f/mx);
function migKey(){
  if(!S.mapMig)return '';
  const T=territory(),fl=migRoutes(T);
  if(!fl.length)return '<p class="hint mig-none">Nobody is moving between nations at the moment.</p>';
  const mx=fl[0].f,mn=fl[fl.length-1].f,nm=i=>esc(T.list[i].n.name),sw=(w,v)=>`<svg width="30" height="12" aria-hidden="true"><line x1="3" y1="6" x2="27" y2="6" style="stroke:var(${v});stroke-width:${w.toFixed(1)}px;stroke-linecap:round;opacity:.8"/></svg>`;
  const rows=fl.slice(0,MIG_NUM).map((f,k)=>`<li><span class="mig-n${f.ref?' ref':''}">${k+1}</span><span class="mig-r">${nm(f.a)} → ${nm(f.b)}${f.ref?' (refugees)':''}</span><span class="mig-f">${fmtPeople(f.f)} a day</span></li>`).join('');
  return `<div class="mig-key"><div class="mig-scale"><span class="mig-lbl">People a day</span>${fl.length>1?`<span class="lg">${sw(migWidth(mn,mx),'--accent')}${fmtPeople(mn)}</span>`:''}<span class="lg">${sw(migWidth(mx,mx),'--accent')}${fmtPeople(mx)}</span>${fl.some(f=>f.ref)?`<span class="lg">${sw(2.6,'--down')}Refugees fleeing war</span>`:''}</div>
    <ol class="mig-list">${rows}</ol><p class="hint">${fl.length>MIG_NUM?`The ${MIG_NUM} largest of ${fl.length} routes, numbered on the map. `:'Numbered on the map. '}Point at a route to see its figures.</p></div>`;
}
function drawMigration(g,T,scr,col,s){
  migHits.length=0;const fl=migRoutes(T);if(!fl.length)return;
  const mx=fl[0].f,badges=[];g.lineCap='round';
  fl.forEach((f,k)=>{
    const [x1,y1]=scr(T.list[f.a].cap),[x2r,y2]=scr(T.list[f.b].cap),x2=x1+wrapDx((x2r-x1)/s)*s,dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);if(L<20)return;
    const cx=(x1+x2)/2-dy*0.18,cy=(y1+y2)/2+dx*0.18,w=migWidth(f.f,mx),c=f.ref?col.down:col.accent;
    const ex=x2-dx/L*8,ey=y2-dy/L*8;g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo(cx,cy,ex,ey);g.strokeStyle=c;g.globalAlpha=0.8;g.lineWidth=w;g.stroke();
    const ax=ex-cx,ay=ey-cy,al=Math.hypot(ax,ay)||1,ux=ax/al,uy=ay/al,h=5+w*1.6;g.beginPath();g.moveTo(ex+ux*h*0.6,ey+uy*h*0.6);g.lineTo(ex-ux*h*0.6-uy*h*0.55,ey-uy*h*0.6+ux*h*0.55);g.lineTo(ex-ux*h*0.6+uy*h*0.55,ey-uy*h*0.6-ux*h*0.55);g.closePath();g.fillStyle=c;g.fill();
    const pts=[];for(let j=0;j<=20;j++){const u=j/20,v=1-u;pts.push([v*v*x1+2*v*u*cx+u*u*ex,v*v*y1+2*v*u*cy+u*u*ey]);}
    migHits.push({k:k+1,a:T.list[f.a].n.name,b:T.list[f.b].n.name,f:f.f,ref:f.ref,pts,w});if(k<MIG_NUM)badges.push([pts[10][0],pts[10][1],k+1,c]);
  });
  g.globalAlpha=1;g.font='700 10px '+MAP_FONT;g.textAlign='center';g.textBaseline='middle';
  for(const [x,y,k,c] of badges){g.beginPath();g.arc(x,y,7.5,0,Math.PI*2);g.fillStyle=col.sheet;g.fill();g.lineWidth=1.6;g.strokeStyle=c;g.stroke();g.fillStyle=col.ink;g.fillText(String(k),x,y+0.5);}
  g.textBaseline='alphabetic';
}
function segDist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,u=L?clamp(((x-a[0])*dx+(y-a[1])*dy)/L,0,1):0;return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy);}
function migTip(cv,e,tip){
  if(!migHits.length)return false;
  const [x,y]=mapPos(cv,e);let best=null,bd=1e9;
  for(const h of migHits){const lim=h.w/2+5;for(let j=1;j<h.pts.length;j++){const d=segDist(x,y,h.pts[j-1],h.pts[j]);if(d<lim&&d<bd){bd=d;best=h;}}}
  if(!best)return false;
  mapShowTip(cv,e,tip,`${best.k<=MIG_NUM?best.k+'. ':''}${best.a} → ${best.b}`,`${fmtPeople(best.f)} ${best.ref?'refugees':'people'} a day`);return true;
}

/* ───────── the atlas steps from one event in the chronicle to the next ───────── */
function atlasStops(D){const s=new Set();for(const e of D.ev)if(e.t>=D.start&&e.t<D.end-1000)s.add(e.t);return [...s].sort((a,b)=>a-b).concat(D.end);}
function atlasEvAt(t){const e=atlasData().ev.filter(x=>x.t===t);return e.length?' · '+e.map(x=>x.txt).join(' '):'';}

/* ───────── new actions ───────── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='lc-pick'){
    const b=+el.dataset.b,T=territory();if(!claimableBlocks(T).has(b)){updateMapPanel();return;}
    const plan=blockPlan(T,b);if(!plan.length)return;
    S.mapClaim={b,c:plan[0]};S.mapSel=null;S.mapCell=null;S.mapTarget=null;S.mapSite=null;S.lcBack=b;
    const v=S.mapViews&&S.mapViews.main;if(v){v.cx=MAP.cx[plan[0]];v.cy=MAP.cy[plan[0]];v.z=Math.max(v.z,4.2);}
    updateMapPanel();redrawMaps();const f=document.querySelector('#map-panel [data-act="lc-block"]');if(f)f.focus();return;
  }
  if(a==='lc-release'){const T=territory();releaseClaims(el.dataset.c!=null?[+el.dataset.c]:claimBatches(recentClaims(T)).filter(b=>b.t===+el.dataset.t).flatMap(b=>b.cells));return;}
  if((a==='lc-cancel'||a==='lc-block'||a==='lc-one')&&S.lcBack!=null){const b=S.lcBack;S.lcBack=null;setTimeout(()=>{const x=document.querySelector(`[data-act="lc-pick"][data-b="${b}"]`)||document.querySelector('[data-act="lc-pick"]')||document.querySelector('.lc-list[data-keep="lcOpen"] summary')||document.querySelector('[data-act="map-me"]');if(x)try{x.focus({preventScroll:true});}catch(e){}},0);}
});
document.addEventListener('toggle',e=>{const d=e.target,k=d&&d.dataset&&d.dataset.keep;if(k==='lcOpen'||k==='relOpen'||k==='lhOpen'||k==='blkMx')S[k]=d.open;},true);

/* ───────── Round 3 (C): city management, build queue, Games bids, spy reports, stockpile strip ───────── */
/* Cities can be renamed, and any city but the capital abandoned. Buildings ordered while the builders
   are busy join a queue: each queued building is stored like any other building, with a start time
   set to the moment the one before it finishes, so it starts on its own even while you are away.
   Materials are paid when you queue, and come back in full if you take it out before work starts.
   Hosting bids can be raised (more materials, more strength) or withdrawn for three quarters of the
   stake. A computer nation freezes a trade deal while it regards you as Hostile. */
const C3_QMAX=3,C3_RAISE={timber:30,goods:25,iron:10},C3_RAISE_PTS=12,C3_RAISE_MAX=3,C3_WD=0.75,C3_HOSTILE=-25;
function c3CleanName(v,max){return String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim().slice(0,max);}
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(n.cities))for(const c of n.cities)c.nm=c3CleanName(c.nm,30);
  const db=d&&d.games&&Array.isArray(d.games.bids)?d.games.bids:[];
  if(n.games&&Array.isArray(n.games.bids))for(const b of n.games.bids){const o=db.find(x=>x&&x.e===b.e);if(o&&Number.isInteger(o.r)&&o.r>0)b.r=Math.min(o.r,C3_RAISE_MAX);}
});

/* renaming and abandoning */
function c3Held(cid){const {T,mine}=myCityStates(),ct=mine.find(c=>c.id===cid);return ct&&ct.active&&!(ct.hi>=0&&T.list[ct.hi].id!==myId())?ct:null;}
function c3NameProblem(n,c,nm){
  if(nm.length<2||!/\p{L}/u.test(nm))return 'Give the city a name of at least two characters, with a letter in it.';
  if(cityList(n).some(o=>o.id!==c.id&&cityLabel(n,o).toLowerCase()===nm.toLowerCase()))return 'You already have a city called '+nm+'.';
  return '';
}
function c3Rename(cid,raw){
  const n0=S.nation,c0=cityList(n0).find(c=>c.id===cid);if(!c0)return;
  if(!c3Held(cid)){S.c3RenErr='You can only rename a city you hold.';render();return;}
  const cap=c0.c===cellOf(n0.loc),nm=c3CleanName(raw,cap?40:30),old=cityLabel(n0,c0);
  if(nm===old){S.c3Ren=null;S.c3RenErr='';render();return;}
  const why=c3NameProblem(n0,c0,nm);if(why){S.c3RenVal=nm;S.c3RenErr=why;render();return;}
  const n=ensureCities(clone(n0)),c=n.cities.find(x=>x.id===cid),now=Date.now();if(!c)return;
  if(cap){n.capital=nm;c.nm='';}else c.nm=nm;
  /* a quick run of renames is one entry in the region’s happenings, not a stream of them */
  const l=n.log[0];
  if(l&&l.k==='cityren'&&l.a===old&&now-l.t<6*3600e3){if(l.b===nm)n.log.shift();else{l.a=nm;l.t=now;}}
  else{n.log.unshift({t:now,k:'cityren',a:nm,b:old});n.log=n.log.slice(0,60);}
  commit(n);S.c3Ren=null;S.c3RenVal='';S.c3RenErr='';S.cityMsg='';render();
  toast(`${old} is now called ${nm}. Every player in ${REGION} sees the new name.`);
}
/* what abandoning would do: the materials that come back, where the city’s hex would go, and how many cities the nation
   would then have founded (have) of those it may (lim, from the land it would hold) */
function c3AbandonPlan(cid,now){
  const n=S.nation,c=(n.cities||[]).find(x=>x.id===cid);if(!c)return null;
  const back={},lost=[],stop=[],queue=[];let gold=0;
  for(const b of c.b||[]){const B=BUILDINGS[b.k];if(!B)continue;if(b.d<=now){lost.push(B.n);continue;}const cost=bPaid(n,b),q=b.s>now;(q?queue:stop).push(B.n);gold+=b.g|0;for(const r of RES){const v=q?(cost[r]||0):Math.floor((cost[r]||0)/2);if(v)back[r]=(back[r]||0)+v;}}
  /* upgrades and walls waiting in the construction queue: all of what they cost */
  if(typeof bqWorks==='function')for(const w of bqWorks(n,now).filter(w=>w.cid===cid&&w.wait&&w.w!=='b')){queue.push(w.w==='u'?`${CX_UG[w.u-1].c} upgrade of the ${BUILDINGS[w.k].n}`:`walls, level ${w.l}`);for(const r in w.p||{})back[r]=(back[r]||0)+w.p[r];}
  let hex=null,found=null;
  try{const T=territory(),mi=T.byId[myId()],sim=Object.assign({},n,{cities:n.cities.filter(x=>x.id!==cid)});let T2;const save=S.nation;try{S.nation=sim;T2=territory();}finally{S.nation=save;}
    const i2=T2.byId[myId()],o2=T2.owner[c.c];hex={keep:o2===i2&&i2!==undefined,to:o2>=0&&o2!==i2?T2.list[o2].n.name:'',before:mi===undefined?0:T.count[mi],after:i2===undefined?0:T2.count[i2]};
    if(i2!==undefined)found={have:cityList(sim).filter(x=>!x.cq).length,lim:maxCities(T2,i2),next:nextCityWhen(n,myArea(T2,i2))};}catch(e){hex=null;}
  return {c,back,gold,lost,stop,queue,hex,found};
}
/* whether another city may be founded once this one is gone: said before it goes (a player gave up a new city to found it
   elsewhere, and their limit had just fallen) */
function c3AgainNote(P){
  const F=P.found;if(P.c.cq)return 'It is a captured city, and those do not count towards the cities you may found: abandoning it makes no room for a new one.';
  if(!F)return '';const k=F.lim-F.have,of=`${F.have} of the ${F.lim} ${F.lim===1?'city':'cities'} your nation may found`;
  if(k>0)return `You will have ${of}, so you can found ${k===1?'one more':k+' more'}.`;
  return `<b>You will not be able to found another city in its place:</b> ${F.have===F.lim?`you will still have ${of}`:`your nation may found ${F.lim} now, and you will still have ${F.have}`}.${F.have===F.lim&&F.next?` The next one unlocks at ${esc(F.next)}.`:''}`;
}
/* city cid of the player's record n0 abandoned in n, a copy of it about to be saved: what its work under way and its
   queue cost comes back, its one-off bonuses are marked, its queue goes, the city goes and the record says so. The plan
   back, with the city's name. Its own function since 11 December 2026: a colony given up (cleDo) abandons its cities in
   the same save, one after another, so the stockpile carries on from the last (stockAt now) */
function c3AbandonInto(n,n0,cid,now){
  const c0=(n0.cities||[]).find(x=>x.id===cid);if(!c0)return null;
  const nm=cityLabel(n0,c0),P=c3AbandonPlan(cid,now),st=n.stockAt===now&&n._stockSet?{...n.stock}:stockNow(n0,now);
  for(const r of RES)st[r]=stockLimit(n,r,st[r]+(P.back[r]||0),st[r]);
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;if(P.gold>0)rareAdd(n,'gold',P.gold);
  /* one-off bonuses already paid stay paid; a marker stops the same building paying them again in a new city */
  n.bonce=(n.bonce||[]).map(k=>{const p=k.split(':');return p.length===2&&p[0]===cid&&BUILDINGS[p[1]]&&!BUILDINGS[p[1]].w?'x:'+k:k;});
  if(typeof bqWorks==='function'){const g=bqWorks(n0,now).filter(w=>w.cid===cid&&w.wait);if(g.length){n._bqGone=(Array.isArray(n._bqGone)?n._bqGone:[]).concat(g.map(w=>w.id));bqStat(n,'c',g.length);}}
  n.cities=n.cities.filter(x=>x.id!==cid);
  n.log.unshift({t:now,k:'cityab',a:nm,fx:landName(c0.c)});n.log=n.log.slice(0,60);
  return {...P,nm};
}
function c3Abandon(cid){
  const n0=S.nation,now=Date.now(),c0=(n0.cities||[]).find(x=>x.id===cid);if(!c0)return;
  const nm=cityLabel(n0,c0);
  if(c0.c===cellOf(n0.loc)){S.cityMsg='The capital cannot be abandoned.';S.c3Ab=null;render();return;}
  if(!c3Held(cid)){S.cityMsg=nm+' is occupied. Win it back before deciding its fate.';S.c3Ab=null;render();return;}
  if(enemies().length){S.cityMsg='Cities cannot be abandoned in wartime.';S.c3Ab=null;render();return;}
  const n=ensureCities(clone(n0)),P=c3AbandonInto(n,n0,cid,now);if(!P)return;
  commit(n);S.c3Ab=null;if(S.cityOpen===cid)S.cityOpen=null;S.confirmDemo=null;S.cityMsg='';render();
  const got=[costText(P.back),P.gold?P.gold+' gold bars':''].filter(Boolean).join(' and ');toast(`${nm} has been abandoned.${got?' '+cap1(got)+' came back to your stockpile.':''}`);
}
/* a building that completes in a new city takes up a marker left by an abandoned one instead of paying its bonus again */
function c3UseMarker(n,k,key){const i=(n.bonce||[]).findIndex(x=>x.slice(0,2)==='x:'&&x.endsWith(':'+k));if(i<0)return false;n.bonce=n.bonce.slice();n.bonce[i]=key;return true;}
function c3Tools(ct,ok){
  if(!ok)return '';
  return `<button class="linkish small" data-act="c3-ren" data-id="${esc(ct.id)}" aria-expanded="${S.c3Ren===ct.id}">Rename</button>${ct.cap?'':`<button class="linkish small" data-act="c3-ab" data-id="${esc(ct.id)}" aria-expanded="${S.c3Ab===ct.id}">Abandon…</button>`}`;
}
function c3Panel(ct,ok){
  if(!ok)return '';
  if(S.c3Ren===ct.id){
    const cap=ct.cap,val=S.c3RenVal!=null&&S.c3RenVal!==''?S.c3RenVal:ct.nm;
    return `<form id="c3-ren-form" class="c3-ren" data-id="${esc(ct.id)}" novalidate><label class="lbl-h" for="c3-ren">New name for ${esc(ct.nm)}</label><div class="name-row"><input class="input" id="c3-ren" maxlength="${cap?40:30}" value="${esc(val)}" autocomplete="off"><button class="btn" type="submit">Rename</button></div>
      ${S.c3RenErr?`<p class="err" style="margin-top:6px">${esc(S.c3RenErr)}</p>`:''}<p class="hint" style="margin-top:6px">${cap?`This is also the name of your capital in Settings. `:''}Every player in ${REGION} sees the new name, and the change is noted in the region’s happenings. <button type="button" class="linkish small" data-act="c3-ren-no">Cancel</button></p></form>`;
  }
  if(S.c3Ab===ct.id&&!ct.cap){
    if(enemies().length)return `<div class="war-box calm"><p>Cities cannot be abandoned in wartime. Make peace first.</p><div class="row"><button class="btn ghost" data-act="c3-ab-no">Close</button></div></div>`;
    const P=c3AbandonPlan(ct.id,Date.now());if(!P)return '';
    const h=P.hex,pts=[];
    pts.push(P.lost.length?`Its ${P.lost.length===1?'building':P.lost.length+' buildings'} (${esc(list(P.lost))}) will be lost. One-off bonuses already received stay, but building the same again in another city will not pay them twice.`:'It has no buildings yet.');
    if(P.stop.length||P.queue.length){const the=a=>esc(list(a.map(x=>'the '+x))),bits=[];if(P.stop.length)bits.push(`work on ${the(P.stop)} stops`);if(P.queue.length)bits.push(`${the(P.queue)} ${P.queue.length===1?'leaves':'leave'} the queue`);
      pts.push(`${cap1(bits.join(' and '))}. You get back ${esc(costText(P.back))}: ${P.stop.length&&P.queue.length?'half the materials for the work under way and all of them for the queue':P.stop.length?'half the materials for the work under way':'all the materials, as work had not started'}${P.gold?`, and the ${P.gold} gold bars in the price`:''}.`);}
    if(h)pts.push(h.keep?`Its hex stays yours as ordinary land.${h.after!==h.before?` Your borders shift slightly: ${h.after} hexes instead of ${h.before}.`:''}`:`Its hex is no longer held for you${h.to?` and passes to ${esc(h.to)}`:' and falls empty'}. You would hold ${h.after} hexes instead of ${h.before}.`);
    {const again=c3AgainNote(P);if(again)pts.push(again);}
    pts.push(`The cost of founding it (${costText(CITY_COST)}) is not returned, and the city disappears from the Atlas’s record of the past.`);
    return `<div class="war-box"><p class="war-k">Abandon ${esc(ct.nm)}?</p><ul class="c3-ab">${pts.map(t=>`<li>${t}</li>`).join('')}</ul><div class="row"><button class="btn danger solid" data-act="c3-ab-yes" data-id="${esc(ct.id)}">Abandon ${esc(ct.nm)}</button><button class="btn ghost" data-act="c3-ab-no">Keep it</button></div></div>`;
  }
  return '';
}

/* the build queue */
function c3Chain(c,now){
  let t=now;for(const b of c.b)if(b.s<=now&&b.d>now)t=Math.max(t,b.d);
  for(const b of c.b.filter(x=>x.s>now).sort((a,b)=>a.s-b.s)){const ms=b.d-b.s;b.s=t;b.d=t+ms;t=b.d;}
}
function c3Queue(ct,key){
  const B=BUILDINGS[key];
  if(ct.done.length+ct.prog.length>=slotsOf(ct)){S.cityMsg=blkFullText(ct,true);render();return;}
  {const why=typeof bqRoomWhy==='function'?bqRoomWhy(S.nation,Date.now(),1):'';if(why){S.cityMsg=why;render();return;}}
  const now=Date.now(),st=stockNow(S.nation,now),p=buildProblem(S.nation,ct,key,st);
  if(p){S.cityMsg=p.t;render();return;}
  const n=ensureCities(clone(S.nation)),c=n.cities.find(x=>x.id===ct.id);if(!c)return;
  const cost=bCost(S.nation,key),quick=qbMs(S.nation,key),nth=qbNth(S.nation),ms=quick||cxHours(S.nation,ct,key)*3600e3,s=c.b.reduce((m,b)=>Math.max(m,b.d||0),now);
  for(const r of RES)st[r]-=cost[r]||0;
  n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  c.b.push({k:key,s,d:s+regMs(ms),p:cost});c.b[c.b.length-1].q=1;if(quick)n.qb=nth-1;
  if(typeof bqStat==='function'){bqStat(n,'a',1);bqPeak(n,now);}
  commit(n);S.cityMsg='';render();
  toast(`${B.w?'The ':'A '}${B.n} joins the construction queue in ${ct.nm}. Work starts in ${fmtDur(s-now)} and takes ${fmtDur(ms)}. ${costText(cost)} reserved.${ddQueueNote(n,key,now)}`);
}
function c3When(t){return (fmtDate(t)===fmtDate(Date.now())?'':'on '+fmtDate(t)+' ')+'at '+fmtTime(t);}
/* the same moment after "until": "until 09:43", or "until 16 Nov, 09:43" on another day */
function c3Until(t){return (fmtDate(t)===fmtDate(Date.now())?'':fmtDate(t)+', ')+fmtTime(t);}
function c3QRow(ct,b,mine,now){
  const B=BUILDINGS[b.k];
  return `<li class="bld prog bld-q" data-c3q="${b.s}">${bldIco(b.k)}<div class="bld-m"><p class="bld-h"><span class="bld-n">${esc(B.n)}</span>${bldTag(b.k,'Queued')}</p><p class="bld-e">Starts in <span data-live="build" data-d="${b.s}">${fmtDur(b.s-now)}</span>, ready ${c3When(b.d)}</p><span class="bar bld-bar"><i style="width:0%"></i></span></div>${mine?`<div class="bld-a cx-qa">${cxCanUp(ct,b,now)?`<button class="linkish small" data-act="cx-qup" data-id="${esc(ct.id)}" data-k="${b.k}">Move up</button>`:''}<button class="linkish small" data-act="ct-cancel" data-id="${esc(ct.id)}" data-k="${b.k}">Remove</button></div>`:''}</li>`;
}
function c3BusyHint(ct,qfull){
  const cur=ct.prog.find(b=>b.s<=Date.now())||ct.prog[0],end=ct.prog.reduce((m,b)=>Math.max(m,b.d),0),B=cur&&BUILDINGS[cur.k];
  const now=Date.now(),w=typeof bqWaiting==='function'?bqWaiting(S.nation,now).length:0,cap=typeof bqCap==='function'?bqCap(now):5;
  if(qfull)return `<p class="hint">The builders are busy until ${c3Until(end)}, and the Chancery’s construction ledger is full: ${w} of ${cap} works are waiting across your cities. A waiting work starts on its own when its crew is free.</p>`;
  const k=ct.prog.length-1;
  return `<p class="hint">The builders are working on ${B?'the '+esc(B.n):'a project'}${k?`, and ${k===1?'one more building waits':k+' more wait'} for them`:''}. Anything you order now joins the construction queue (${w} of ${cap} works waiting across your cities) and starts on its own when they are free, ${c3When(end)}, even while you are away. You pay when you order, and get it all back if you take it out before work starts.</p>`;
}

/* Games bids: raising and withdrawing */
function c3Stake(b){const o={};for(const r of RES){const v=(BID_COST[r]||0)+((b&&b.r)||0)*(C3_RAISE[r]||0);if(v)o[r]=v;}return o;}
function c3Back(b){const s=c3Stake(b),o={};for(const r in s){const v=Math.floor(s[r]*C3_WD);if(v)o[r]=v;}return o;}
function c3Raised(n,b){const r0=(b&&b.r)||0;return clamp(Math.max(b.s-r0*C3_RAISE_PTS,bidStrength(n))+(r0+1)*C3_RAISE_PTS,0,gmBidCap(b.e));}
function c3MyBid(n,e){return ((n&&n.games&&n.games.bids)||[]).find(b=>b.e===e);}
function c3Raise(){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation,b0=c3MyBid(n0,e);if(!b0)return;
  if((b0.r||0)>=C3_RAISE_MAX){S.gamesMsg=`A bid can be raised ${C3_RAISE_MAX} times at most.`;render();return;}
  const st=stockNow(n0,now),miss=lacking(C3_RAISE,st);
  if(miss.length){S.gamesMsg='Raising the bid costs '+costText(C3_RAISE)+'. You need '+list(miss)+' more.';render();return;}
  const n=clone(n0);gamesEnter(n,now);
  for(const r of RES)st[r]-=C3_RAISE[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const b=c3MyBid(n,e);b.s=c3Raised(n,b);b.r=(b.r||0)+1;
  commit(n);S.gamesMsg='';S.c3Wd=false;render();toast(`Your bid to host ${edName(e)} now has strength ${b.s}.`);
}
function c3Withdraw(){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation,b0=c3MyBid(n0,e);if(!b0)return;
  const back=c3Back(b0),st=stockNow(n0,now),got={};let lost=false;
  for(const r of RES){const v=back[r]||0,g=Math.max(0,Math.min(v,Math.floor(stockCap(n0)-st[r])));if(g<v)lost=true;if(g)got[r]=g;st[r]=stockLimit(n0,r,st[r]+v,st[r]);}
  const n=clone(n0);n.games.bids=n.games.bids.filter(b=>b.e!==e);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.log.unshift({t:now,k:'bidoff',a:edName(e)});n.log=n.log.slice(0,60);
  commit(n);S.c3Wd=false;S.gamesMsg='';render();
  const gt=costText(got);toast(`You withdrew your bid to host ${edName(e)}. The committee kept a quarter of your stake${lost?`, and your stockpile could only take ${gt||'nothing more'} of the rest`:` and returned ${gt}`}.`);
}
function c3BidTools(n,b,st){
  const more=(b.r||0)<C3_RAISE_MAX,miss=lacking(C3_RAISE,st);
  return `<span class="pill">You bid with strength ${b.s}</span>${more?`<button class="btn ghost" data-act="c3-raise"${miss.length?' disabled':''}>Raise the bid to ${c3Raised(n,b)}</button>`:''}<button class="linkish small" data-act="c3-wd-ask" aria-expanded="${!!S.c3Wd}">Withdraw…</button>`;
}
function c3BidNote(n,b,st){
  const more=(b.r||0)<C3_RAISE_MAX,miss=lacking(C3_RAISE,st);
  const note=`<p class="hint" style="margin-top:8px">You have staked ${esc(costText(c3Stake(b)))}. All of it comes back if another bid wins. ${more?`Raising the bid costs ${esc(costText(C3_RAISE))} more and adds ${C3_RAISE_PTS} strength, on top of anything your nation has gained since you bid${miss.length?`: you need ${esc(list(miss))} more`:''}.`:`You have raised it the most times allowed.`}</p>`;
  if(!S.c3Wd)return note;
  return note+`<div class="war-box calm"><p><b>Withdraw your bid?</b> You get back three quarters of your stake: ${esc(costText(c3Back(b)))}. The committee keeps the other quarter. The bid can be made again while the week lasts, at the full price.</p><div class="row"><button class="btn danger" data-act="c3-wd">Withdraw the bid</button><button class="btn ghost" data-act="c3-wd-no">Keep it</button></div></div>`;
}

/* spy reports that open again */
function c3Reports(n,now){
  return (n.intel||[]).map((r,i)=>{const id=r.t+':'+i,on=S.c3Rep===id;
    return `<li class="rep rep-x${on?' on':''}"><button class="rep-btn" data-act="c3-rep" data-id="${esc(id)}" aria-expanded="${on}"><span class="rep-t">${rel(r.t)}</span><span><b>${esc(INTEL[r.k])}</b> · ${esc(r.tn)} · rolled ${r.r}${r.m?` ${r.m>0?'+':'−'} ${Math.abs(r.m)}`:''}</span>${r.u&&r.u>now?`<span class="chip">Active until ${fmtTime(r.u)}</span>`:''}<span class="rep-more">${on?'Close':'Read'}</span></button>${on?`<div class="rep-full">${reportHTML(r)}</div>`:''}</li>`;}).join('');
}

/* the stockpile, in brief, on every page that spends it (Trade, Games, Explore, Map, Space, Intelligence, Dispatch,
   the Museum's digs, the region's wonder, the alliance treasury; Cities has its own, larger one). o: h, a heading
   other than "Stockpile"; compact, five narrow columns for a side panel (as on a phone: "+0" for "Not growing"), without
   the Cities link; need, the cost of the
   page's action, whose resources the player is short of are marked with what it needs */
/* small line icons for the five resources: wheat, log, ingot, drop, crate */
const STK_ICON=(()=>{const sv=b=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;return {
  food:sv('<path d="M12 21V8"/><path d="M12 12c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 12c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 16.5c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4zM12 16.5c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4zM12 8c-1-1-1-3 0-5 1 2 1 4 0 5z"/>'),
  timber:sv('<ellipse cx="17" cy="12" rx="3" ry="5"/><path d="M17 7H6c-1.7 0-3 2.2-3 5s1.3 5 3 5h11"/><path d="M17 10.5c.6 0 1 .7 1 1.5s-.4 1.5-1 1.5"/>'),
  iron:sv('<path d="M3 17l3-7h12l3 7z"/><path d="M6 10l2-3h8l2 3"/><path d="M3 17h18"/>'),
  oil:sv('<path d="M12 3c3 4.2 5.5 7.3 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 10.3 9 7.2 12 3z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),
  goods:sv('<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/><path d="M7.5 6l9 4"/>')};})();
/* a resource's icon in its colour, for any list of resources (sz: small, as in chips and tables) */
function resIco(r,sz){return STK_ICON[r]?`<span class="r-ic stk-${r}${sz?' r-ic-'+sz:''}" aria-hidden="true">${STK_ICON[r]}</span>`:'';}
/* a resource's daily gain as Settings › Display asks (CZ.disp.rate): 'h' an hour, 'd' a day, or 'b' both, the default.
   s: the stockpile strip, whose "/day" goes where columns are narrow while "/h" stays; otherwise Cities' stockpile, which
   says "a day" and "an hour", or "/day" and "/h" on a phone. Both figures share a line with a thin divider between
   them, each kept whole, and the hour wraps below where the column is too narrow (the divider, then at the start
   of a line, falls outside the box and is clipped). stkHr: an hour's share, to two figures below one so a small
   trickle doesn't read as nothing */
function stkRate(){const v=typeof CZ!=='undefined'&&CZ.disp?CZ.disp.rate:'';return v==='d'||v==='h'?v:'b';}
const stkHr=d=>{const h=d/24;return h>=1?fmtAmt(h):String(+h.toPrecision(2));};
function stkGain(d,s){
  const m=stkRate(),u=(l,sh,c)=>s?`<span class="${c}">${sh}</span>`:`<span class="cx-ul">${l}</span><span class="cx-us">${sh}</span>`;
  const day=`+${fmtAmt(d)}${u(' a day','/day','stk-ad')}`,hr=`+${stkHr(d)}${u(' an hour','/h','stk-ah')}`;
  if(s)return m==='d'?day:m==='h'?hr:`<span class="stk-rb"><span>${day}</span><span class="stk-rh">${hr}</span></span>`;
  return (m==='h'?[hr]:m==='d'?[day]:[day,hr]).map(x=>`<span class="cx-g">${x}</span>`).join('');
}
function c3Strip(n,now,o){
  if(!n||cellOf(n.loc)<0)return '';
  o=o||{};now=now||Date.now();const st=stockNow(n,now),rt=stockFlow(n,now),cap=stockCap(n),need=o.need||{},h=o.h||'Stockpile';
  return `<div class="stk-strip${o.compact?' stk-c':''}" role="group" aria-label="${esc(h)}"><div class="stk-top"><span class="stk-strip-h">${esc(h)}</span>${o.compact?'':'<button class="linkish small stk-go" data-act="go" data-v="cities">Open Cities</button>'}</div><div class="stk-row">${RES.map(r=>{const sh=need[r]>0&&st[r]+1e-6<need[r],full=st[r]>=cap,over=st[r]>=cap+1,grow=rt[r]>0.05,pc=cap>0?Math.min(100,st[r]/cap*100):0;
    return `<button type="button" class="stk-i stk-${r}${sh?' stk-short':''}${full?' stk-full':''}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="See where it comes from"><span class="stk-ic" aria-hidden="true">${STK_ICON[r]}</span><span class="stk-tx"><span class="stk-l">${RES_INFO[r][0]}</span><b data-live="stk3" data-r="${r}">${fmtStock(st[r])}</b><span class="stk-rt${grow&&!sh&&!full?' up':''}"${over&&!sh?` title="Over the storage limit of ${cap}: nothing more comes in until you use some, or a Warehouse makes room"`:''}>${sh?`Need ${need[r]}`:over?'Over storage':full?'Full':grow?stkGain(rt[r],1):rt[r]<-0.05?`<span>−${fmtAmt(-rt[r])} a day</span>`:'<span class="stk-nl">Not growing</span><span class="stk-ns">+0</span>'}</span></span><span class="stk-fill" title="${Math.round(pc)}% of storage"><i data-live="stk3f" data-r="${r}" style="width:${pc.toFixed(1)}%"></i></span></button>`;}).join('')}</div></div>`;
}

/* computer nations freeze deals while they regard you as Hostile */
function c3Frozen(d,T){if(!d.npc)return false;const i=T.byId[d.a];return i!==undefined&&gwOf(T.list[i].n,d.b)<=C3_HOSTILE;}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act;
  if(a==='go'){S.c3Ren=null;S.c3Ab=null;S.c3Wd=false;S.c3RenErr='';return;}
  if(a==='ct-open'){S.c3Ren=null;S.c3Ab=null;return;}
  if(a==='c3-ren'){S.c3Ren=S.c3Ren===el.dataset.id?null:el.dataset.id;S.c3Ab=null;S.c3RenVal='';S.c3RenErr='';S.cityMsg='';render();const i=document.getElementById('c3-ren');if(i){i.focus();i.select();}return;}
  if(a==='c3-ren-no'){S.c3Ren=null;S.c3RenVal='';S.c3RenErr='';render();return;}
  if(a==='c3-ab'){S.c3Ab=S.c3Ab===el.dataset.id?null:el.dataset.id;S.c3Ren=null;S.cityMsg='';render();return;}
  if(a==='c3-ab-no'){S.c3Ab=null;render();return;}
  if(a==='c3-ab-yes'){c3Abandon(el.dataset.id);return;}
  if(a==='c3-raise'){c3Raise();return;}
  if(a==='c3-wd-ask'){S.c3Wd=!S.c3Wd;render();return;}
  if(a==='c3-wd-no'){S.c3Wd=false;render();return;}
  if(a==='c3-wd'){c3Withdraw();return;}
  if(a==='c3-rep'){S.c3Rep=S.c3Rep===el.dataset.id?null:el.dataset.id;render();return;}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='c3-ren'){S.c3RenVal=e.target.value;S.c3RenErr='';}});
document.addEventListener('submit',e=>{if(e.target.id==='c3-ren-form'){e.preventDefault();const i=document.getElementById('c3-ren');c3Rename(e.target.dataset.id,i?i.value:S.c3RenVal);}});
/* keep the strip current, and redraw Cities when a queued building starts; in one pass, as the stores ask for the land and the wars several times over */
setInterval(()=>passRun(()=>{
  if(!S.nation||document.hidden)return;const now=Date.now(),els=document.querySelectorAll('[data-live="stk3"]');
  if(els.length){const st=stockNow(S.nation,now),cap=stockCap(S.nation);els.forEach(el=>{el.textContent=fmtStock(st[el.dataset.r]);});document.querySelectorAll('[data-live="stk3f"]').forEach(el=>{el.style.width=(cap>0?Math.min(100,st[el.dataset.r]/cap*100):0).toFixed(1)+'%';});}
  if(S.view==='cities'&&[...document.querySelectorAll('[data-c3q]')].some(el=>+el.dataset.c3q<=now))render();
},null,[]),10000);


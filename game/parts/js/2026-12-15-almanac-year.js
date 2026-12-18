/* ───────── The Almanac, round two, part 3: Founding Day, holidays by edict, the nation's own months, the Past view (15 December 2026; docs/almanac.md › Round two) ─────────
   Ideas 5, 6, 8 and 10 of the owner's picks.
   - Founding Day (5): every year on the day the nation was founded (UTC; 28 February for one founded on the 29th), from its
     first birthday on, and only yearly (the owner's choice). The day is a holiday: every city the nation founded and still
     holds has its mood up FD_MOOD for the whole UTC day (cxMood below, worked out from n.founded and the date, so every
     page reckons it alike and nothing is stored). The Almanac shows it under the nation; the nations on its borders (and
     its nearest three over sea, as the edicts count neighbours) see it under the region, "Velavel turns 1", and on the
     day may send greetings: civic op fdGreet (functions/almanac-events.js), kept in almGreet/{uid}, which only the nation
     greeted reads. The game reads it around its own Founding Day and tells of each greeting in the bell.
   - Holidays by edict (6): six edicts (ALY_ISSUES below), each offering a holiday on a fixed day of the year: Paperwork
     Day, Kite Day, Midsummer Day, Bridge Day, Harvest Day and Lantern Night. One is a law (n.policies, listed under Laws)
     and gives every city HL_MOOD of mood on its day, at most HL_MOOD_MAX with the Founding Day on top. The Almanac shows
     the nation's own holidays, its own national holiday from Customise (a date only, no effect), and under the region
     the holidays the region's other nations keep.
   - The nation's own months (8): a calendar-reform edict (aly-cal) brings the Roman names (Ianuarius …), the farmers'
     months (Frostmonth …) or names of the nation's own (typed into the Almanac's Holidays card, kept in cz.sy.mn); the
     Almanac writes them beside its dates. A second edict (aly-cal-back) may take the nation back to the usual names.
   - The Past view (10): the last 30 days, day by day, beside Agenda and Month: edicts and crises decided, buildings and
     works finished, the Assembly's outcomes and the player's own vote in them, the log's events, the holidays. Most of it
     is read from the record as it is; the edicts and crises decided each day are kept from now on in n.ald (the private
     half: src/shim.js NX_KEYS), as [[day, edicts, crises]] for the last 31 days. */
const FD_MOOD=5,HL_MOOD=3,HL_MOOD_MAX=8,ALY_LS='statehood.almy.',ALY_DAYS=30,ALD_MAX=31;
const HOLIDAYS=[{k:'holPaper',n:'Paperwork Day',m:2,d:2},{k:'holKite',n:'Kite Day',m:3,d:15},{k:'holMidsummer',n:'Midsummer Day',m:5,d:21},
  {k:'holBridge',n:'Bridge Day',m:7,d:12},{k:'holHarvest',n:'Harvest Day',m:8,d:23},{k:'holLantern',n:'Lantern Night',m:11,d:21}];
const CAL_SETS={calFasti:['The Roman calendar',['Ianuarius','Februarius','Martius','Aprilis','Maius','Iunius','Iulius','Augustus','September','October','November','December']],
  calFarm:['The farmers’ calendar',['Frostmonth','Thawmonth','Lambing','Seedtime','Blossom','Haymonth','Sunmonth','Harvest','Fruitfall','Vintage','Fogmonth','Hearthmonth']],
  calOwn:['A calendar of its own',null]};
for(const H of HOLIDAYS)POLICIES[H.k]=[H.n,`A national holiday on ${H.d} ${ALM_MONL[H.m]}: the mood of every city is up ${HL_MOOD} for the whole day (UTC).`];
POLICIES.calFasti=['The Roman calendar','The months carry their Roman names, Ianuarius to December, beside the usual ones.'];
POLICIES.calFarm=['The farmers’ calendar','The months are named for what happens in them, Frostmonth to Hearthmonth, beside the usual names.'];
POLICIES.calOwn=['A calendar of its own','Twelve month names chosen by the government, written beside the usual ones (the Almanac’s Holidays card).'];
for(const [a,b] of [['calFasti','calFarm'],['calFasti','calOwn'],['calFarm','calOwn']])POLICY_CONFLICTS.push([a,b]);

/* ── the days ── */
const alyLeap=y=>(y%4===0&&y%100!==0)||y%400===0;
/* the Founding Day in year y: as functions/almanac-core.js fdAt */
function fdAt(founded,y){const d=new Date(founded),m=d.getUTCMonth(),day=d.getUTCDate();return Date.UTC(y,m,m===1&&day===29&&!alyLeap(y)?28:day);}
/* the next Founding Day, today's included: {at, y: the years it marks, yr}, or null for a nation with no founding date */
function fdNext(founded,now){const f=+founded;if(!(f>0))return null;const y0=new Date(f).getUTCFullYear(),y1=new Date(now).getUTCFullYear();
  for(let yr=Math.max(y0+1,y1);yr<=Math.max(y0+1,y1)+1;yr++){const at=fdAt(f,yr);if(at+DAY>now)return {at,y:yr-y0,yr};}return null;}
/* the Founding Day around now, with the server's half a day of grace either side (functions/almanac-core.js fdNear) */
function fdNear(founded,now){const f=+founded;if(!(f>0))return null;const y0=new Date(f).getUTCFullYear(),y1=new Date(now).getUTCFullYear();
  for(const yr of [y1-1,y1,y1+1]){const at=fdAt(f,yr);if(yr-y0>=1&&now>=at-DAY/2&&now<at+DAY+DAY/2)return {at,y:yr-y0,yr};}return null;}
/* a holiday's next day (UTC), today's included */
function hlNext(H,now){const y=new Date(now).getUTCFullYear();let at=Date.UTC(y,H.m,H.d);if(at+DAY<=now)at=Date.UTC(y+1,H.m,H.d);return at;}
/* the national holiday set in Customise (cz.sy.hd, "MM-DD"): its next day (UTC), today's included */
function nhNext(hd,now){const m=/^(\d\d)-(\d\d)$/.exec(hd||'');if(!m)return 0;const mo=+m[1]-1,d=+m[2],y=new Date(now).getUTCFullYear();
  const at=yr=>Date.UTC(yr,mo,mo===1&&d===29&&!alyLeap(yr)?28:d);return at(y)+DAY>now?at(y):at(y+1);}
/* the holidays a nation keeps today: {v: city mood, w: their names}, or null. Kept for the day, for each record */
const HL_MEMO=new WeakMap();
function hlToday(n,now){
  if(!n||n.npc||typeof n!=='object')return null;const day=Math.floor(now/DAY),hit=HL_MEMO.get(n);if(hit&&hit.day===day)return hit.r;
  const d=new Date(now),m=d.getUTCMonth(),dd=d.getUTCDate(),w=[];let v=0;
  const f=+n.founded;if(f>0){const yr=d.getUTCFullYear(),at=fdAt(f,yr);if(yr>new Date(f).getUTCFullYear()&&now>=at&&now<at+DAY){v+=FD_MOOD;w.push('Founding Day');}}
  const P=n.policies||{};for(const H of HOLIDAYS)if(P[H.k]&&H.m===m&&H.d===dd){v+=HL_MOOD;w.push(H.n);}
  const r=v?{v:Math.min(v,HL_MOOD_MAX),w:list(w)}:null;HL_MEMO.set(n,{day,r});return r;
}
/* the holiday's mood in every city the nation founded and still holds (as the parade's: an occupied city does not cheer) */
cxMood=(f=>function(ct,now){
  const m=f.apply(this,arguments);let H=null;
  try{const T=ct.tT,hi=T?T.owner[ct.c]:-1,x=hi>=0?T.list[hi]:null;if(x&&!x.npc&&(ct.npc||T.byId[ct.fid]===hi))H=hlToday(x.n,now||Date.now());}catch(e){H=null;}
  if(!H)return m;
  let v=55;for(const [q] of m.parts)v+=q;v+=H.v;m.parts.push([H.v,H.w]);
  m.v=clamp(Math.round(v),0,100);return m;
})(cxMood);

/* ── the nation's own months ── */
function calOf(n){const P=(n&&n.policies)||{};return Object.keys(CAL_SETS).find(k=>P[k])||'';}
const calClean=a=>Array.isArray(a)&&a.length===12?a.map(v=>typeof v==='string'?v.replace(/[\u0000-\u001f<>]+/g,'').replace(/\s+/g,' ').trim().slice(0,16):''):null;
function calNames(n){const k=calOf(n);if(!k)return null;if(k!=='calOwn')return CAL_SETS[k][1];
  const own=calClean(((n.cz||{}).sy||{}).mn)||[];return CAL_SETS.calFasti[1].map((r,i)=>own[i]||r);}
/* kept with the national symbols (cz.sy.mn), past the symbols' own form in Customise */
czCleanSym=(f=>function(s){const o=f.apply(this,arguments);const mn=s&&calClean(s.mn);if(!mn||!mn.some(Boolean))return o;return Object.assign(o||{},{mn});})(czCleanSym);
czSymDraft=(f=>function(){const o=f.apply(this,arguments);try{const y=cz(S.nation).sy||{};if(Array.isArray(y.mn))o.mn=y.mn.slice();}catch(e){}return o;})(czSymDraft);
almMonOwn=(f=>function(t,month){let N=null;try{N=calNames(S.nation);}catch(e){N=null;}if(!N)return f.apply(this,arguments);const d=new Date(t);
  return `<span class="alm-omo" title="${esc(CAL_SETS[calOf(S.nation)][0])}">${month?'':d.getDate()+' '}${esc(N[d.getMonth()])}</span>`;})(almMonOwn);

/* ── the rows ── */
ALM_KINDS.push(['hol','Holidays and your Founding Day','nation',1]);
Object.assign(ALM,{fdG:null,fdAt:0,fdBusy:''});
function alyLoad(){let d={};try{d=JSON.parse(localStorage.getItem(ALY_LS+(myId()||'local'))||'{}')||{};}catch(e){d={};}return {g:Array.isArray(d.g)?d.g.filter(x=>typeof x==='string').slice(-60):[]};}
function alySave(o){try{localStorage.setItem(ALY_LS+(myId()||'local'),JSON.stringify(o));}catch(e){}}
/* the nations on its borders, and its nearest three over sea (as the edicts count neighbours): players only */
function fdNeighbours(me){
  const ids=new Set();try{const T=territory(),i=T.byId[me];if(i!==undefined)for(const o of bordersOf(T,i))if(!T.list[o].hid)ids.add(T.list[o].id);}catch(e){}
  try{for(const x of geoProfile(me).nb||[])ids.add(x.id);}catch(e){}
  return [...ids].filter(id=>id&&id!==me);
}
ALM_SOURCES.push((n,now,me)=>{
  const out=[];if(!n||n.npc)return out;
  const F=fdNext(n.founded,now);
  if(F){const t=`Founding Day: ${n.name} turns ${F.y}`,on=now>=F.at;
    out.push(almE('fd:'+F.yr,F.at,'nation','nation',t,`A holiday: city mood +${FD_MOOD} in every city for the whole day (UTC)`,{kd:'hol',ic:'nation',fd:F}));
    if(on)out.push({span:true,k:'fdspan:'+F.yr,a:F.at,b:F.at+DAY,sc:'nation',go:'nation',t,l:'city mood +'+FD_MOOD});}
  for(const H of HOLIDAYS)if(pol(n)[H.k]){const at=hlNext(H,now);
    out.push(almE('hl:'+H.k+':'+at,at,'nation','government',H.n,`A holiday by edict: city mood +${HL_MOOD} for the whole day (UTC)`,{kd:'hol',tab:'GV:laws',ic:'government'}));
    if(now>=at)out.push({span:true,k:'hlspan:'+H.k+':'+at,a:at,b:at+DAY,sc:'nation',go:'government',tab:'GV:laws',t:H.n,l:'city mood +'+HL_MOOD});}
  try{const y=cz(n).sy||{},at=nhNext(y.hd,now);if(at)out.push(almE('nh:'+at,at,'nation','nation','National holiday'+(y.hol?': '+y.hol:''),'Your own, set in Customise',{kd:'hol',ic:'nation'}));}catch(e){}
  return out;
});
ALM_SOURCES.push((n,now,me)=>{
  const out=[];if(!n||n.npc||!me)return out;const sent=alyLoad().g;
  for(const id of fdNeighbours(me)){const x=findNation(id);if(!x||x.npc||!x.n||!x.n.name)continue;const F=fdNext(x.n.founded,now);if(!F||F.at-now>ALY_DAYS*DAY)continue;
    const near=!!fdNear(x.n.founded,now);
    out.push(almE('fdn:'+id+':'+F.yr,F.at,'region','nation',`${x.n.name} turns ${F.y}`,'Founding Day of a neighbour',{ic:'region',ev:1,fdn:{id,yr:F.yr,can:near&&S.mode==='world',sent:sent.includes(id+'@'+F.yr)}}));}
  for(const H of HOLIDAYS){const who=[];for(const x of allNations())if(x&&!x.me&&x.id!==me&&!x.npc&&x.n&&pol(x.n)[H.k])who.push(x.n.name);
    if(!who.length)continue;const at=hlNext(H,now);if(at-now>ALY_DAYS*DAY)continue;
    out.push(almE('hlr:'+H.k+':'+at,at,'region','region',`${H.n} in ${who.length<=3?list(who):who.slice(0,2).join(', ')+` and ${who.length-2} more`}`,'A holiday by edict in your region',{ic:'region',ev:1}));}
  return out;
});
almLinks=(f=>function(x,past){
  if(x.fdn){const F=x.fdn;const g=F.sent?'<span class="alm-rsc">✓ Greetings sent</span>':F.can&&!past?`<button type="button" class="linkish alm-greet" data-act="alm-greet" data-id="${esc(F.id)}" data-yr="${F.yr}"${ALM.fdBusy?' disabled':''}>Send greetings</button>`:'';
    return [g,`<button type="button" class="linkish" data-act="visit" data-id="${esc(F.id)}">Their nation ›</button>`].filter(Boolean).join(' · ');}
  const base=f.apply(this,arguments);
  if(x.fd){const G=ALM.fdG&&ALM.fdG.yr===x.fd.yr?ALM.fdG.g:[];if(G.length){const nm=G.slice(0,12).map(g=>g.nm);
    return `<span class="alm-rsc" title="${esc(nm.join(', ')+(G.length>12?` and ${G.length-12} more`:''))}">${G.length} ${G.length===1?'greeting':'greetings'}</span> · `+base;}}
  return base;})(almLinks);

/* ── greetings: sent from a neighbour's row, read around one's own Founding Day ── */
async function fdGreet(id,yr){
  if(ALM.fdBusy||!id)return;ALM.fdBusy=id;render();
  try{await rgcCivic({op:'fdGreet',to:id});const o=alyLoad();o.g=o.g.concat(id+'@'+yr).slice(-60);alySave(o);ALM.cache=null;toast(`Your greetings are on their way to ${nameOf(id)}.`);}
  catch(err){toast(alErrText(err));}
  finally{ALM.fdBusy='';render();}
}
/* from half a day before one's own Founding Day to three days after it */
function fdWin(founded,now){const f=+founded;if(!(f>0))return null;const y0=new Date(f).getUTCFullYear(),y1=new Date(now).getUTCFullYear();
  for(const yr of [y1-1,y1,y1+1]){const at=fdAt(f,yr);if(yr>y0&&now>=at-DAY/2&&now<at+3*DAY)return {at,yr};}return null;}
function fdGreetGet(now,force){
  const n=S.nation;if(!n||!almEvOnline())return;const W=fdWin(n.founded,now);if(!W)return;
  if(!force&&ALM.fdAt&&(now-ALM.fdAt<5*60000||S.view!=='almanac'))return;ALM.fdAt=now;
  Promise.resolve(S.db.doc('almGreet/'+myId()).get()).then(s=>{const d=s&&s.exists?s.data()||{}:{};
    const g=d.y===W.yr&&Array.isArray(d.g)?d.g.filter(x=>x&&typeof x.u==='string'&&Number.isFinite(Number(x.t))).slice(0,200).map(x=>({u:x.u,nm:typeof x.nm==='string'?x.nm.slice(0,80):'A neighbour',t:Number(x.t)})):[];
    ALM.fdG={yr:W.yr,g};ALM.cache=null;render();},()=>{});
}
connect=(f=>async function(){const r=await f.apply(this,arguments);setTimeout(()=>{try{fdGreetGet(Date.now(),true);}catch(e){}},30000);return r;})(connect);
ALM_SOURCES.push((n,now)=>{try{fdGreetGet(now);}catch(e){}return [];});
NOTIF_SOURCES.push((n,now)=>{const G=ALM.fdG;if(!n||n!==S.nation||!G)return [];
  return G.g.filter(x=>now-x.t<4*DAY).map(x=>({t:x.t,k:'fdg',kl:'Founding Day',txt:`${x.nm} sends greetings on your Founding Day.`,go:'almanac'}));});
{const g=NTF_GROUPS.find(x=>x[0]==='alm');if(g&&!g[2].includes('fdg'))g[2].push('fdg');}

/* ── the side column: the nation's holidays and calendar ── */
const alyDate=(m,d)=>`${d} ${ALM_MONL[m]}`;
function alyCard(n,now){
  const rows=[],F=fdNext(n.founded,now),P=pol(n);
  if(F){const f=new Date(+n.founded);rows.push(['Founding Day',`${alyDate(f.getUTCMonth(),f.getUTCDate())}${F.y===1?`, from ${F.yr}`:''}`,`City mood +${FD_MOOD}`]);}
  for(const H of HOLIDAYS)if(P[H.k])rows.push([H.n,alyDate(H.m,H.d),`City mood +${HL_MOOD}`]);
  try{const y=cz(n).sy||{},m=/^(\d\d)-(\d\d)$/.exec(y.hd||'');if(m)rows.push([y.hol||'National holiday',alyDate(+m[1]-1,+m[2]),'Set in Customise']);}catch(e){}
  const k=calOf(n),N=calNames(n),cur=new Date(now).getMonth();
  const cal=k?`<p class="alm-sub">${esc(CAL_SETS[k][0])}</p><ol class="alm-cal">${N.map((x,i)=>`<li${i===cur?' class="on"':''}><span>${esc(x)}</span><small>${ALM_MON[i]}</small></li>`).join('')}</ol>`+
    (k==='calOwn'?`<form class="alm-calf" data-alm-form="mn"><p class="hint">Name the twelve months. An empty box keeps the Roman name.</p><div class="alm-calg">${ALM_MONL.map((m,i)=>`<label><span>${m}</span><input class="input" id="alm-mn-${i}" maxlength="16" value="${esc((calClean(((n.cz||{}).sy||{}).mn)||[])[i]||'')}" placeholder="${esc(CAL_SETS.calFasti[1][i])}"></label>`).join('')}</div><button class="btn small" type="submit">Keep these names</button></form>`:'')
    :'<p class="hint">Your months have their usual names. A calendar-reform edict may come to your desk.</p>';
  return `<section class="alm-card alm-hol" aria-labelledby="alm-hol-h"><h2 id="alm-hol-h" class="alm-h2">Holidays</h2>
    ${rows.length?`<ul class="alm-holl">${rows.map(([a,b,c])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span><small>${esc(c)}</small></li>`).join('')}</ul>`:''}
    ${HOLIDAYS.some(H=>P[H.k])?'':'<p class="hint">Edicts may declare holidays of their own.</p>'}
    <p class="alm-sub">Calendar</p>${cal}</section>`;
}
almSide=(f=>function(n,now){const h=f.apply(this,arguments);let c='';try{if(n&&!n.npc)c=alyCard(n,now);}catch(e){c='';}return c+h;})(almSide);
function alySaveMonths(){
  const n=S.nation;if(!n||calOf(n)!=='calOwn')return;const mn=ALM_MONL.map((m,i)=>{const el=document.getElementById('alm-mn-'+i);return el?el.value:'';});
  const c=calClean(mn);czSave(o=>{o.sy=Object.assign({},o.sy||{});if(c&&c.some(Boolean))o.sy.mn=c;else delete o.sy.mn;},'the names of the months');toast('Your months have their new names.');
}

/* ── the Past view: the last 30 days ── */
/* the edicts and crises decided, counted on the day each save makes them (the local day, as the Agenda groups days) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!old||old.npc)return [];
  const e=Math.max(0,decisions(n)-decisions(old)),c=Math.max(0,(n.crd|0)-(old.crd|0));if(!e&&!c)return [];
  const k=almDk(now),L=(Array.isArray(n.ald)?n.ald:[]).filter(x=>Array.isArray(x)&&x[0]!==k),was=(Array.isArray(n.ald)?n.ald:[]).find(x=>Array.isArray(x)&&x[0]===k)||[k,0,0];
  n.ald=[[k,(was[1]|0)+e,(was[2]|0)+c]].concat(L).slice(0,ALD_MAX);return [];
});
NORM_HOOKS.push((n,d)=>{const a=d&&Array.isArray(d.ald)?d.ald:null;if(!a)return;
  const o=a.filter(x=>Array.isArray(x)&&x.length===3&&x.every(v=>Number.isInteger(v)&&v>=0)&&x[0]>=20260000&&x[0]<21000000&&x[1]<=10000&&x[2]<=10000).slice(0,ALD_MAX);if(o.length)n.ald=o;});
function alyTitle(n,id){const is=ISSUE_BY_ID[id];if(!is)return '';try{return fill(is.t,n,{});}catch(e){return String(is.t||'').replace(/\{[A-Z]+\}/g,'…');}}
/* more for the Past view from other parts: each f(n, from, now) gives [time, icon, words] (the region's network, 17 Dec) */
const ALY_PAST_MORE=[];
function alyPast(n,now){
  const t0=new Date(almDay(now));t0.setDate(t0.getDate()-(ALY_DAYS-1));const from=t0.getTime(),day={},add=(t,ic,txt)=>{if(!(t>=from&&t<=now)||!txt)return;const k=almDk(t);(day[k]=day[k]||[]).push({t,ic,txt});};
  /* edicts: the diary's counts, or (before it began) the answers the record still holds */
  const D=new Map((Array.isArray(n.ald)?n.ald:[]).map(x=>[x[0],x])),ans={};
  for(const a of Array.isArray(n.answered)?n.answered:[])if(a&&a.o>=0&&a.t>=from&&a.t<=now){const k=almDk(a.t);(ans[k]=ans[k]||[]).push(a);}
  let ed=0,cr=0,built=0;
  for(let i=0;i<ALY_DAYS;i++){const d=new Date(from);d.setDate(d.getDate()+i);const k=almDk(d.getTime()),x=D.get(k),A=ans[k]||[],e=x?x[1]:A.length,c=x?x[2]:0;ed+=e;cr+=c;
    if(e){const T=A.slice().sort((p,q)=>q.t-p.t).map(a=>alyTitle(n,a.id)).filter(Boolean);
      add(A.length?Math.max(...A.map(a=>a.t)):Math.min(now,d.getTime()+43200e3),'issues',`${e} ${e===1?'edict':'edicts'} decided${c?`, ${c===1?'one of them a crisis':c+' of them crises'}`:''}${T.length?`: ${T.slice(0,3).join('; ')}${T.length>3?` and ${T.length-3} more`:''}`:''}.`);}}
  /* buildings finished, and the works the builders finished (n.wd, 14 days) */
  try{for(const c of cityList(n))for(const b of c.b||[])if(b&&BUILDINGS[b.k]&&b.d>=from&&b.d<=now){built++;add(b.d,'cities',`The ${BUILDINGS[b.k].n} in ${cityLabel(n,c)} is finished.`);}}catch(e){}
  try{const C=new Map(cityList(n).map(c=>[c.id,c]));for(const x of Array.isArray(n.wd)?n.wd:[]){const c=C.get(x.c);if(!c)continue;let txt='';try{txt=wdText(n,c,x);}catch(e){}if(txt&&x.t>=from){built++;add(x.t,'cities',txt);}}}catch(e){}
  /* the Assembly's outcomes, and the player's own vote */
  let won=0,voted=0;
  try{const a=n.asm;for(const h of (a&&Array.isArray(a.h)?a.h:[])){if(!h||!(h.f>=from&&h.f<=now))continue;const mv=[1,-1,0].includes(h.mv)?h.mv:null,w=mv===1&&h.ok||mv===-1&&!h.ok;
    if(mv===1||mv===-1){voted++;if(w)won++;}
    add(h.f,'assembly',`The Assembly ${h.ok?'passed':'rejected'} “${h.ti||'a resolution'}”.${mv===1?` You voted for it: ${w?'your side won':'your side lost'}.`:mv===-1?` You voted against it: ${w?'your side won':'your side lost'}.`:mv===0?' You abstained.':''}`);}}catch(e){}
  /* the nation's log, as the Nation page tells it */
  for(const l of Array.isArray(n.log)?n.log:[]){if(!l||l.k==='issue'||l.k==='found'||!(l.t>=from))continue;let txt='';try{txt=logLine(l,n,myId())||'';}catch(e){txt='';}add(l.t,'nation',txt);}
  /* the holidays that fell in these days */
  const y1=new Date(now).getUTCFullYear(),f=+n.founded;
  for(const yr of [y1-1,y1]){if(f>0&&yr>new Date(f).getUTCFullYear()){const at=fdAt(f,yr);add(at,'nation',`Founding Day: ${n.name} turned ${yr-new Date(f).getUTCFullYear()}.`);}
    for(const H of HOLIDAYS)if(pol(n)[H.k])add(Date.UTC(yr,H.m,H.d),'government',`${H.n}, a holiday by edict.`);}
  for(const f of ALY_PAST_MORE)try{for(const x of f(n,from,now)||[])add(x[0],x[1],x[2]);}catch(e){}
  /* the diary's first day (today, before its first save); the note under the days goes once it covers all of them */
  const keys=Object.keys(day).map(Number).sort((a,b)=>b-a),yest=almDk(almDay(now)-DAY+3600e3),d0=Math.min(almDk(now),...D.keys());
  const head=k=>{const it=day[k][0].t;return k===almDk(now)?'Today':k===yest?'Yesterday':ALM_DAYN[new Date(it).getDay()];};
  const fig=(l,v,s)=>`<div class="fig"><span class="lbl">${l}</span><span class="fig-v">${v}</span>${s?`<span class="fig-s">${s}</span>`:''}</div>`;
  return `<section class="alm-pst" aria-label="The last ${ALY_DAYS} days">
    <div class="figs alm-pfig">${fig('Edicts decided',fmt0(ed),cr?`${cr} of them ${cr===1?'a crisis':'crises'}`:'')}${fig('Built',fmt0(built),'buildings and works finished')}${fig('Assembly votes won',voted?`${won} of ${voted}`:'–',voted?'where you voted for or against':'None of your votes closed in these 30 days')}</div>
    ${keys.length?keys.map(k=>`<div class="alm-dh"><span class="alm-dn">${head(k)}</span><span class="alm-dd">${almDayTag(day[k][0].t)}</span>${almMonOwn(day[k][0].t)}</div><ul class="alm-list alm-plist">${day[k].sort((a,b)=>b.t-a.t).map(x=>`<li><span class="alm-ic" aria-hidden="true">${almIcon({ic:x.ic},16)}</span><span>${esc(x.txt)}</span></li>`).join('')}</ul>`).join('')
      :'<p class="empty">Nothing in the last 30 days yet.</p>'}
    ${d0>almDk(from)?`<p class="hint alm-phint">The Almanac counts the edicts and crises you decide each day from ${d0%100} ${ALM_MONL[Math.floor(d0/100)%100]}. Before that, it shows the answers your record still holds.</p>`:''}</section>`;
}
almPast=(f=>function(n,now){try{return n&&!n.npc?alyPast(n,now):f.apply(this,arguments);}catch(e){return f.apply(this,arguments);}})(almPast);

/* ── the buttons ── */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="alm-greet"]');if(!el||!S.nation)return;fdGreet(el.dataset.id,+el.dataset.yr||0);});
document.addEventListener('submit',e=>{const fm=e.target;if(!fm||!fm.dataset||fm.dataset.almForm!=='mn'||!S.nation)return;e.preventDefault();alySaveMonths();});
if(typeof window.EDICTUM_PROBE==='function'&&window.EDICTUM_PROBE.ALM)try{Object.assign(window.EDICTUM_PROBE.ALM,{year:{fdAt,fdNext,fdNear,fdWin,hlNext,alyPast,hlToday,calNames,HOLIDAYS,greets:g=>{ALM.fdG=g;ALM.cache=null;}}});}catch(e){}
for(const [k,v] of Object.entries({'Past':'Passé','Holidays':'Jours fériés','Calendar':'Calendrier','Send greetings':'Envoyer ses vœux','✓ Greetings sent':'✓ Vœux envoyés','Their nation ›':'Leur nation ›','Edicts decided':'Édits tranchés','Built':'Construit','Assembly votes won':'Votes gagnés à l’Assemblée','Keep these names':'Garder ces noms','Holidays and your Founding Day':'Les jours fériés et votre fête de fondation'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;

/* ───────── eight edicts: six holidays and the calendar (15 December 2026) ─────────
   Each holiday edict offers its holiday on a fixed day of the year, in two ways, or not at all; either way of having it
   is the same law (HOLIDAYS above), and the edict comes no more once the law is in force. The calendar edict brings the
   Roman names, the farmers' months or names of the nation's own (CAL_SETS above), and aly-cal-back may take the nation
   back to the usual ones. Drawn at random, pushed after every other edict so no number moves, and kept out of the
   computer nations' replays (nr), as the money stories are. */
const ALY_ISSUES=[
{id:'aly-paper',c:'gov',t:'A Day for the Forms',req:n=>!n.policies.holPaper,q:'The Union of Clerks and Copyists has a modest request. Once a year, it says, {N} should stop and thank the people who keep its paperwork moving: the registrars, the stampers, the quiet men and women who know which form follows which. It proposes 2 March, the day the first census of {N} was filed, as Paperwork Day.',o:[
 {t:'“Make it a holiday, with a parade of filing cabinets down the main street of {CAP},” says union secretary Ottilie Brandwick-Ames. “Every clerk gets the day off, and every form waits until the third.”',e:{happy:1,pol:1,econ:-1,p:{holPaper:1}},fx:'2 March is Paperwork Day in {N}, when the clerks have the day off and the filing cabinets march down the main street of {CAP}'},
 {t:'“A holiday, yes, but a working one,” says Interior Minister {INT}. “Every office stays open, and every citizen may bring one old form to be stamped, framed and kept.”',e:{civil:1,corrupt:-1,culture:1,p:{holPaper:1}},fx:'on Paperwork Day, 2 March, the offices of {N} stay open to stamp and frame any old form a citizen brings in'},
 {t:'“A day off for paperwork is a day of more paperwork,” says Finance Minister {FIN}. “Thank them with a biscuit.”',e:{econ:1,happy:-1},fx:'the clerks of {N} were thanked with a biscuit, and asked to file the receipt'}]},
{id:'aly-kite',c:'culture',t:'A Sky Full of Kites',req:n=>!n.policies.holKite,q:'Every spring the children of the hill towns fly kites on the first windy day after the thaw, and every spring the arguments start about which day that is. The Kite Fliers’ Guild asks {CAP} to settle it: 15 April, the same day everywhere, with the skies kept clear of everything else.',o:[
 {t:'“Fix the day, and close the skies over {CAP} to everything but kites,” says guild master Bertil Ashgrove-Lane. “Even the pigeons have been asked.”',e:{happy:2,tour:1,econ:-1,p:{holKite:1}},fx:'15 April is Kite Day in {N}, and the skies over {CAP} are closed to everything but kites'},
 {t:'“Make it Kite Day, and let the schools teach the children to build their own,” says schools inspector Maude Penrose-Fitch.',e:{edu:1,happy:1,culture:1,p:{holKite:1}},fx:'on Kite Day, 15 April, every child in {N} flies a kite it built at school, some of them twice'},
 {t:'“The wind does not take orders from {CAP},” says weather forecaster Ivo Stelling-Marsh. “Let the children fly them when it blows.”',e:{civil:1,cons:1},fx:'the children of {N} fly their kites whenever the wind blows, and the government keeps out of it'}]},
{id:'aly-midsummer',c:'culture',t:'The Longest Day',req:n=>!n.policies.holMidsummer,q:'On the longest day of the year the villages of the north light bonfires and stay up to watch the sun not quite set. The city people have started coming too, in their thousands, and the villages want to know whether {CAP} means to make it official, or to make it stop.',o:[
 {t:'“Make Midsummer a holiday for the whole nation,” says folk singer Annick Vollrath-Dene. “Light a fire in every square, and let nobody be told to go to bed.”',e:{happy:2,culture:1,safety:-1,p:{holMidsummer:1}},fx:'21 June is Midsummer Day in {N}, with a fire in every square and nobody told to go to bed'},
 {t:'“A holiday, with the fires in safe places and the trains running all night,” says Interior Minister {INT}.',e:{happy:1,safety:1,tour:1,p:{holMidsummer:1}},fx:'on Midsummer Day, 21 June, the bonfires of {N} burn in marked places and the trains run all night'},
 {t:'“The sun sets whether we have a holiday or not,” says Finance Minister {FIN}.',e:{econ:1,culture:-1},fx:'the longest day is an ordinary working day in {N}, though the north stays up anyway'}]},
{id:'aly-bridge',c:'society',t:'Walk Across It',req:n=>!n.policies.holBridge,q:'The engineers who built the great bridge at {CAP} would like the nation to see what they do. They propose 12 August, the anniversary of the bridge’s opening, as Bridge Day: every bridge, tunnel and viaduct in {N} open to walkers for a day, with the engineers on hand to answer questions.',o:[
 {t:'“Close the bridges to traffic and open them to people,” says chief engineer Halvard Rennick-Moore. “Let them stand in the middle and feel it sway, a little.”',e:{happy:1,tour:2,econ:-1,p:{holBridge:1}},fx:'12 August is Bridge Day in {N}, when every bridge is closed to traffic and open to walkers who want to feel it sway, a little'},
 {t:'“A holiday, and an inspection,” says Works Minister {WRK}. “While the walkers walk, the engineers check every bolt.”',e:{safety:2,sci:1,p:{holBridge:1}},fx:'on Bridge Day, 12 August, walkers cross every bridge in {N} while the engineers check every bolt underneath'},
 {t:'“A bridge is for crossing, not visiting,” says haulier Gustav Bleeker-Hayle. “Every hour it is closed costs my lorries money.”',e:{econ:2,happy:-1},fx:'the bridges of {N} stay open to lorries every day of the year'}]},
{id:'aly-harvest',c:'nature',t:'Bringing It In',req:n=>!n.policies.holHarvest,q:'The farmers of {N} have brought in another harvest, and the Farmers’ Union asks for a day to mark it: 23 September, when the last carts come in from the fields. The union would like the towns to come out to the country for once, instead of the other way round.',o:[
 {t:'“A national Harvest Day, with a market in every village and a loaf for every visitor,” says union chair Margit Hollendorf-Tay.',e:{happy:1,equal:1,econ:1,p:{holHarvest:1}},fx:'23 September is Harvest Day in {N}, with a market in every village and a loaf for every visitor from town'},
 {t:'“Make it Harvest Day, and give the first sheaf to the food banks,” says welfare campaigner Odette Lindqvist-Brae.',e:{equal:2,health:1,econ:-1,p:{holHarvest:1}},fx:'on Harvest Day, 23 September, the first sheaf from every field in {N} goes to the food banks'},
 {t:'“Farmers do not take days off in September,” says agronomist Corwin Atterby-Vale. “Thank them by paying a fair price.”',e:{econ:1,wealth:1,happy:-1},fx:'{N} marks the harvest by paying its farmers a fair price, which the farmers say is the best holiday there is'}]},
{id:'aly-lantern',c:'culture',t:'Light in the Longest Night',req:n=>!n.policies.holLantern,q:'On the longest night of the year, the old quarter of {CAP} hangs a paper lantern in every window, a custom so old that nobody remembers who started it. The Lantern Makers’ Guild asks for the night to be a national holiday, so the rest of {N} can light the dark too.',o:[
 {t:'“A lantern in every window in {N},” says guild elder Sefa Morrow-Quillan. “And the street lights off for one night, so the lanterns can be seen.”',e:{happy:2,culture:1,env:1,safety:-1,p:{holLantern:1}},fx:'21 December is Lantern Night in {N}, when the street lights go off and a paper lantern burns in every window'},
 {t:'“Make it a holiday, and send the lanterns down the river at midnight,” says tourism officer Pell Varga-Hune.',e:{tour:2,happy:1,env:-1,p:{holLantern:1}},fx:'on Lantern Night, 21 December, the lanterns of {N} float down its rivers at midnight, and the fish are not consulted'},
 {t:'“Paper lanterns and candles in December,” says fire chief Rowena Strand-Halley. “I would rather not.”',e:{safety:1,happy:-1,culture:-1},fx:'the fire chief of {N} has talked the nation out of paper lanterns, and the old quarter of {CAP} lights its windows quietly anyway'}]},
{id:'aly-cal',c:'culture',t:'What Shall We Call the Months?',req:n=>!n.policies.calFasti&&!n.policies.calFarm&&!n.policies.calOwn,q:'The Society of Almanac Makers has written to {CAP}. The names of the months, it says, were borrowed long ago from somebody else’s calendar, and {N} has never had a say in them. It offers three new calendars, and will print whichever the government chooses on next year’s almanacs.',o:[
 {t:'“The old Roman names, as they were carved on the Fasti,” says Society president Aurelio Venn-Castellan. “Ianuarius, Februarius, Martius. A calendar should sound as if it were made of stone.”',e:{culture:1,edu:1,cons:1,p:{calFasti:1}},fx:'{N} keeps the Roman calendar: its almanacs say Ianuarius, Februarius and Martius, and look as if they were carved in stone'},
 {t:'“Name them for what happens in them,” says smallholder Bryony Tallis-Webb. “Frostmonth, Lambing, Haymonth, Harvest. Then everybody knows where they are.”',e:{culture:1,env:1,happy:1,p:{calFarm:1}},fx:'{N} counts the year in farmers’ months, from Frostmonth to Hearthmonth, and everybody knows where they are'},
 {t:'“Let the government name them itself,” says Culture Minister {CUL}. “Twelve new names, chosen in {CAP}, for twelve old months.”',e:{culture:2,pol:1,weird:1,p:{calOwn:1}},fx:'{N} has a calendar of its own, with twelve month names chosen in {CAP}'},
 {t:'“January is fine,” says Finance Minister {FIN}. “Reprinting every form with a date on it is not.”',e:{econ:1},fx:'the months of {N} keep their old names, and its forms keep their old dates'}]},
{id:'aly-cal-back',c:'culture',w:.6,t:'Which Month Is It?',req:n=>!!(n.policies.calFasti||n.policies.calFarm||n.policies.calOwn),q:'Since the calendar reform, half of {N} writes the new month names and half writes the old ones, and the post office has started returning letters dated in both. The Chamber of Commerce asks the government to pick one calendar and keep it.',o:[
 {t:'“Go back to the old names,” says Chamber president Lionel Hartfield-Grey. “The rest of the world uses them, and the rest of the world is who we sell to.”',e:{econ:1,culture:-1,p:{calFasti:0,calFarm:0,calOwn:0}},fx:'{N} has gone back to the usual names of the months, and its letters are delivered again'},
 {t:'“Keep the new names, and print both on every form,” says almanac maker Aurelio Venn-Castellan. “People learn.”',e:{culture:1,edu:1,econ:-1},fx:'the forms of {N} carry both names for every month, the new one first'}]}
];
for(const is of ALY_ISSUES){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;is.nr=true;if(!is.fo)ISSUES_RANDOM.push(is);}

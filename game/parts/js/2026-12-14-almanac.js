/* ───────── The Almanac (14 December 2026; docs/almanac.md) ─────────
   One page, under News and people right after the Dispatch, with everything in the game that has a date on it: what the
   player's nation is waiting for (a crisis's deadline, a build, a study, an embassy stage, a truce, a deal), what its
   region votes on and plays for (the Assembly, the Games, the famine relief, the riddle), its alliances' votes and
   festival, what the whole world counts down to (the Certamen, the Council, the Colloquium, the World Ranking), and the
   seasons and the shop's windows. Each row opens the page it comes from.
   - ALM_SOURCES: (n, now, me) => [event]. An event is {k, at, sc, go, t, l, kd?, u?, tab?, ic?}: a key that stays the
     same while it is the same thing (the bells follow it), when, its scope (nation, region, alliance, world, season),
     the page and tab it opens, its words, its kind for "always remind me" (ALM_KINDS), and u for a deadline that needs
     the player. {span: true, a, b, …} is something under way (the page's bars). Every source runs on its own: one that
     fails draws nothing and leaves the others be.
   - Reminders: a bell on a row, or a kind always (the Reminders card), at a lead the player picks. While the game is
     open it says so in the bell and a toast (almCheck); the list goes to the server (accounts op letters, step alm;
     functions/almanac.js), which sends a push notification when the game is closed and, if chosen, a letter by post.
     Choices are kept on this device (localStorage statehood.alm.<uid>); the server keeps what it needs to send.
   - The calendar link: accounts op letters, step cal; the feed is /cal/<key>.ics, the next weeks' events as the game
     last wrote them (almSync).
   - Elsewhere: the menu's badge (urgent dates not seen on the page yet), a "Coming up" card on the Nation page, and a strip at
     the top of any page with something dated coming up on it (almStrip), with the same bells. */
const ALM_V=1,ALM_LS='statehood.alm.',ALM_LEADS=[[15,'15 minutes before'],[60,'1 hour before'],[180,'3 hours before'],[1440,'The day before']];
const ALM_SCOPES=['nation','region','alliance','world','season'];
const ALM_KINDS=[['crisis','Crises and their deadlines','nation',1],['works','Builds, studies and embassies finishing','nation',1],['asm','Assembly votes closing','region',1],
  ['games','Games results','region',0],['ally','Alliance votes, loans and festivals','alliance',1],['cert','Certamen entries closing','world',0],['shop','Shop items leaving','season',0]];
const ALM_SOURCES=[];
const ALM={v:'agenda',off:[],only:false,sel:0,mon:0,r:[],no:[],ld:60,ch:{b:1,p:1,m:0},kinds:null,strip:1,cal:'',fired:[],seen:0,sk:[],
  load:'',sent:'',evSent:'',evAt:0,busy:false,calBusy:false,got:false,cache:null};
const almScName=k=>k==='nation'?'Your nation':k==='region'?(typeof REGION==='string'&&REGION?REGION:'Your region'):k==='alliance'?((()=>{try{const L=alMineAll();return L.length===1?L[0].name:'Your alliances';}catch(e){return 'Your alliances';}})()):k==='world'?'The world':'Seasons and shop';
const almKey=()=>{try{return ALM_LS+(myId()||'local');}catch(e){return ALM_LS+'local';}};
function almLoad(){
  const k=almKey();if(ALM.load===k)return;ALM.load=k;let d={};
  try{d=JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(e){d={};}
  const arr=(v,n)=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(-n):[];
  ALM.v=d.v==='month'||d.v==='past'?d.v:'agenda';ALM.off=arr(d.off,5).filter(x=>ALM_SCOPES.includes(x));ALM.only=d.only===1;ALM.r=arr(d.r,120);ALM.no=arr(d.no,120);
  ALM.ld=ALM_LEADS.some(x=>x[0]===d.ld)?d.ld:60;ALM.ch={b:d.ch&&d.ch.b===0?0:1,p:d.ch&&d.ch.p===0?0:1,m:d.ch&&d.ch.m===1?1:0};
  ALM.kinds=Object.fromEntries(ALM_KINDS.map(([k,,,on])=>[k,d.kinds&&typeof d.kinds[k]==='number'?(d.kinds[k]?1:0):on]));
  ALM.strip=d.strip===0?0:1;ALM.cal=typeof d.cal==='string'?d.cal:'';ALM.seen=Number(d.seen)||0;ALM.sk=arr(d.sk,80);
  const at=Date.now();ALM.fired=Array.isArray(d.fired)?d.fired.filter(x=>x&&typeof x.k==='string'&&Number(x.t)>at-3*DAY).slice(-40):[];
}
function almSave(){try{localStorage.setItem(almKey(),JSON.stringify({v:ALM.v,off:ALM.off,only:ALM.only?1:0,r:ALM.r,no:ALM.no,ld:ALM.ld,ch:ALM.ch,kinds:ALM.kinds,strip:ALM.strip,cal:ALM.cal,seen:ALM.seen,sk:ALM.sk,fired:ALM.fired}));}catch(e){}}

/* ── the sources ── */
const almE=(k,at,sc,go,t,l,o)=>Object.assign({k,at,sc,go,t,l:l||''},o||{});
const almNum=v=>typeof v==='number'?v:v&&typeof v.toMillis==='function'?v.toMillis():Number(v)||0;
/* your nation */
ALM_SOURCES.push((n,now)=>{
  const out=[],v=syncInbox(n,now);
  for(const x of (v.inbox||[]).filter(x=>x&&x.cr)){const at=crsDeadline(v,x),I=ISSUE_BY_ID[x.id];
    if(at>now)out.push(almE('crs:'+x.id+':'+x.at,at,'nation','issues','Decide the crisis: '+(I?fill(I.t,v,x):'a crisis'),'Its 12-hour clock runs out',{kd:'crisis',u:1,ic:'issues'}));}
  if(!awayOn(n,now)&&deskN(v.inbox||[])<edictCapAt(now)&&n.freq>0&&v.issueClock>0){const at=awayAdd(v,v.issueClock,regMs(n.freq*60000));
    if(at>now&&at-now<2*DAY)out.push(almE('edict:'+at,at,'nation','issues','The next edict reaches your desk',n.freq<60?`One every ${n.freq} minutes`:n.freq<1440?`One every ${n.freq/60===1?'hour':n.freq/60+' hours'}`:'One a day',{ic:'issues',ev:1}));}
  return out;
});
ALM_SOURCES.push((n,now)=>bqWorks(n,now).filter(x=>x&&x.d>now).map(x=>{let c='';try{c=cityLabel(n,x.c);}catch(e){}
  return almE('bq:'+x.cid+':'+(x.k||'')+':'+x.d,x.d,'nation','cities',cap1(bqWhat(x))+(c?' in '+c:'')+' is finished',x.s>now?'Waiting in the building queue':'Building',{kd:'works',ic:'cities'});}));
ALM_SOURCES.push((n,now)=>{
  const out=[],p=rsOf(n);if(!p)return out;
  for(const e of Array.isArray(p.q)?p.q:[])if(Array.isArray(e)&&e[2]>now&&RS[e[0]])out.push(almE('rs:'+e[0]+':'+e[2],e[2],'nation','research','Study finished: '+RS[e[0]].n,'Research Lab',{kd:'works',ic:'research'}));
  if(p.su>now)out.push(almE('rsl:'+p.su,p.su,'nation','research','The Research Lab’s works are finished',RS_LAB&&RS_LAB[p.st]?RS_LAB[p.st][0]:'',{kd:'works',ic:'research'}));
  if(p.xu>now)out.push(almE('rsx:'+p.xu,p.xu,'nation','research','The Research Lab’s new wing is finished','',{kd:'works',ic:'research'}));
  return out;
});
ALM_SOURCES.push((n,now)=>Object.entries(n.ems||{}).map(([id,m])=>{if(!m||!(m.u>now))return null;const B=emStage(m),L=EM_LV[B.L];
  return almE('em:'+id+':'+m.u,m.u,'nation','diplomacy',`Your mission in ${nameOf(id)}: ${B.nm||'this stage'} is done`,L?L.n:'Embassy',{kd:'works',tab:'AL:embassies',ic:'diplomacy'});}).filter(Boolean));
ALM_SOURCES.push((n,now)=>{
  const out=[];
  if(n.buw&&n.buw.d>now)out.push(almE('bu:'+n.buw.d,n.buw.d,'nation','intel','Training finished: '+buJobName(n.buw,n),'Bureau of Intelligence',{kd:'works'}));
  const pw=pdWait(n,now);if(pw>0)out.push(almE('pd:'+(n.pdk||0),now+pw,'nation','government','You can order a parade again','Once every 7 days',{tab:'GV:actions'}));
  const up=gvTaxWait(n,now,1),dn=gvTaxWait(n,now,-1);
  if(up>0)out.push(almE('txr:'+Math.round((now+up)/60000),now+up,'nation','government','You can raise taxes again','Taxes go up at most once a week',{tab:'GV:budget'}));
  if(dn>0)out.push(almE('txc:'+Math.round((now+dn)/60000),now+dn,'nation','government','You can cut taxes again','A cut every 3 days',{tab:'GV:budget'}));
  const L=ddLegOn(n,now);if(L&&L.e>now)out.push(almE('ddl:'+L.a,L.e,'nation','issues','The legendary task ends: '+(DD_TASKS[L.k]?DD_TASKS[L.k].t(L.g):'this week’s task'),'Open for 7 days'));
  return out;
});
ALM_SOURCES.push((n,now,me)=>{
  const out=[];
  for(const x of allNations()){if(!x||x.me||x.id===me)continue;const w=warWith(x.id);
    if(w&&w.truceUntil>now)out.push(almE('truce:'+x.id+':'+w.truceUntil,w.truceUntil,'nation','diplomacy',`Your truce with ${x.n.name} ends`,'',{tab:'AL:wars',kd:'works'}));
    if(w&&w.war&&w.ends>now)out.push(almE('peace:'+x.id+':'+w.ends,w.ends,'nation','diplomacy',`Peace with ${x.n.name} takes effect`,'An offer of peace nobody answered',{tab:'AL:wars'}));}
  for(const s of wrSiegesOn(me,now)){const r=wrSiegeReady(s);if(r>now)out.push(almE('sgin:'+s.a+':'+s.t,r,'nation','map',`${nameOf(s.a)} can make its final assault on your capital`,'Surrender, or hold out and fight',{u:1,kd:'crisis'}));}
  for(const e of enemies()){const s=wrSiege(me,e.id,now);if(s&&s.t){const r=wrSiegeReady(s);if(r>now)out.push(almE('sgout:'+e.id+':'+s.t,r,'nation','map',`Your siege of ${e.n.name}: the final assault is possible`,'',{kd:'works'}));}}
  const safe=wrSafeUntil(n,now);if(safe>now)out.push(almE('safe:'+safe,safe,'nation','diplomacy','Your protection after the fall ends','Nobody may attack you until then',{tab:'AL:wars'}));
  for(const {x,v} of lndThreats(now))if(v&&v.a>now)out.push(almE('lndin:'+x.id+':'+v.a,v.a,'nation','map',`${x.n.name}’s landing party reaches your coast`,'Dig in on the beaches before it lands',{u:1,kd:'crisis'}));
  for(const v of lndAtSea(n))if(v&&v.a>now)out.push(almE('lndout:'+v.a,v.a,'nation','map','Your landing party reaches '+(v.wn||'the far coast'),'',{kd:'works'}));
  return out;
});
ALM_SOURCES.push((n,now,me)=>{
  const out=[];
  for(const d of (economy().active||[]))if(d&&(d.a===me||d.b===me)&&d.e>now){const w=nameOf(d.a===me?d.b:d.a);out.push(almE('deal:'+(d.id||w)+':'+d.e,d.e,'nation','trade',`Your deal with ${w} ends`,'',{tab:'TRV:deals'}));}
  if(typeof MK!=='undefined'&&MK.docs)for(const o of MK.docs.values?MK.docs.values():Object.values(MK.docs)){const x=almNum(o&&o.expiresAt);
    if(o&&o.owner===me&&x>now&&x-now<8*DAY)out.push(almE('mk:'+(o.id||x),x,'nation','trade','Your market order lapses',qtyName(o.giveAmount,o.giveResource)+' offered',{tab:'TRV:market'}));}
  if(typeof LD!=='undefined'&&LD.docs)for(const D of LD.docs.values?LD.docs.values():Object.values(LD.docs)){
    if(D&&D.k==='auction'&&ldSt(D,now)==='open'&&D.end>now&&(D.a===me||(D.bids||[]).some(b=>b.by===me)))out.push(almE('auc:'+(D.id||D.end),D.end,'nation','diplomacy','A land auction ends',D.a===me?'Your auction':'You have bid on it',{tab:'AL:land'}));}
  for(const T of tyList(me))if(T&&T.st==='ending'&&T.end>now){const o=T.p.find(i=>i!==me);out.push(almE('ty:'+T.k+':'+o+':'+T.end,T.end,'nation','diplomacy',`The ${(TY_K[T.k]||['treaty'])[0].replace(/^./,c=>c.toLowerCase())} with ${nameOf(o)} ends`,'The 3 days’ notice runs out',{tab:'AL:treaties',kd:'ally'}));}
  return out;
});
ALM_SOURCES.push((n,now)=>(mcDesk(n,now)||[]).filter(m=>m&&m.d>now).map(m=>almE('mc:'+m.k+':'+m.d,m.d,'nation','space',`Space mission finished: ${(mcDef(m.k)||{n:'a mission'}).n}`,'',{kd:'works'})));
/* your region */
ALM_SOURCES.push((n,now,me)=>{
  const out=[],st=asmState(now,me);if(!st)return out;
  if(st.cur){const voted=!!asmOwnVote(asmA(n),st.cur,st.c,now);
    out.push(almE('asm:'+st.c,st.t1,'region','assembly','Assembly vote closes: '+st.cur.ti,voted?'You have voted':'You haven’t voted yet',{kd:'asm',u:voted?0:1,ic:'assembly'}));
    out.push({span:true,k:'asmspan:'+st.c,a:st.t0,b:st.t1,sc:'region',go:'assembly',t:'Assembly vote: '+st.cur.ti,l:voted?'you have voted':'you haven’t voted yet',ic:'assembly'});}
  for(let i=1;i<=3;i++){const t=asmT0(st.c+i);if(t-now<10*DAY)out.push(almE('asmopen:'+(st.c+i),t,'region','assembly',i===1?'A new Assembly vote opens':'An Assembly vote opens','Every 3 days',{ic:'assembly'}));}
  if(st.E&&st.E.et1>now)out.push(almE('asmE:'+st.E.et1,st.E.et1,'region','assembly','The emergency session closes: '+(st.E.ti||'a resolution'),'',{kd:'asm',ic:'assembly'}));
  for(const x of asmMarks(st.L,now)||[])if(x&&x.b>now){const w=x.tn||nameOf(x.tg);
    out.push(almE('mark:'+x.m+':'+x.tg+':'+x.b,x.b,'region','assembly',x.m==='s'?`The Assembly’s sanctions on ${w} are lifted`:x.m==='c'?`The Assembly’s commendation of ${w} lapses`:`The Assembly’s condemnation of ${w} lapses`,x.ti||'',{ic:'assembly'}));}
  return out;
});
ALM_SOURCES.push((n,now)=>{
  const out=[],e=edOf(now),a=edStart(e),b=edStart(e+1),h=gamesHost(e),hn=gmHostNm(h),inn=!!entryOf(n,e);
  out.push(almE('gm:'+e,b,'region','games','Results of '+edName(e),inn?'Your team is entered':'Your team is not entered',{kd:'games',ic:'games'}));
  out.push(almE('gmn:'+(e+1),b,'region','games',cap1(edName(e+1))+' begin','Bids to host and the vote on the novelty event close',{ic:'games'}));
  out.push({span:true,k:'gmspan:'+e,a,b,sc:'region',go:'games',t:cap1(edName(e)),l:hn?'hosted by '+hn:'',ic:'games'});
  return out;
});
ALM_SOURCES.push((n,now)=>{
  const out=[],w=weekStart(now)+7*DAY;
  out.push(almE('week:'+w,w,'region','region','A new riddle of the week and new weekly goals','Last week’s riddle answer is revealed'));
  const F=famAt(now);
  if(F&&F.on&&F.end>now){out.push(almE('fam:'+F.start,F.end,'region','region','The famine relief drive ends',`For ${nameOf(F.id)}`));out.push({span:true,k:'famspan:'+F.start,a:F.start,b:F.end,sc:'region',go:'region',t:'Famine relief for '+nameOf(F.id),l:''});}
  if(F){const nx=F.start>now?F.start:F.start+FAM.wk;if(nx>now&&nx-now<8*DAY)out.push(almE('famopen:'+nx,nx,'region','region','The famine relief drive opens','3 days, at the time the region set'));}
  const P=gwsPlan(now);if(P&&P.mode==='vote'&&Array.isArray(P.votes)&&P.votes.length){const V=P.votes[P.votes.length-1];if(V&&V.close>now)out.push(almE('gws:'+V.close,V.close,'region','wonder','The wonder vote closes','',{kd:'asm'}));}
  const d=new Date(now),m1=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
  out.push(almE('notm:'+m1,m1,'region','customise','The Note of the Month vote closes','One vote for each nation, every month'));
  return out;
});
/* your alliances */
ALM_SOURCES.push((n,now,me)=>{
  const out=[];
  for(const A of alMineAll()){if(!A||!A.doc)continue;const D=A.doc,nm=A.name||'your alliance',tab='AL:alliance:'+A.ty;
    if(A.ty==='culture'){const F=alFest(A,now);
      if(F.on&&F.end>now){out.push(almE('fest:'+A.id+':'+F.start,F.end,'alliance','diplomacy',`${nm}’s festival ends`,F.host?'Hosted by '+nameOf(F.host):'',{kd:'ally',tab:tab+':festival'}));
        out.push({span:true,k:'festspan:'+A.id+':'+F.start,a:F.start,b:F.end,sc:'alliance',go:'diplomacy',tab:tab+':festival',t:`${nm}’s festival`,l:F.host?'hosted by '+nameOf(F.host):''});}
      else if(F.nextAt>now&&F.nextAt-now<40*DAY)out.push(almE('fest:'+A.id+':'+F.nextAt,F.nextAt,'alliance','diplomacy',`${nm}’s festival begins`,F.next?'Hosted by '+nameOf(F.next)+' this time':'The first 7 days of the month',{kd:'ally',tab:tab+':festival'}));}
    if(D.tv&&D.tv.end>now)out.push(almE('altv:'+A.id+':'+D.tv.end,D.tv.end,'alliance','diplomacy',`${nm}’s vote on its type closes`,D.tv.y&&D.tv.y[me]||D.tv.n&&D.tv.n[me]?'You have voted':'You haven’t voted yet',{kd:'ally',tab:tab+':members'}));
    if(D.mg&&D.mg.st==='vote'&&D.mg.end>now)out.push(almE('almg:'+A.id+':'+D.mg.end,D.mg.end,'alliance','diplomacy',`${nm}’s vote on the merger closes`,'',{kd:'ally',tab:tab+':members'}));
    const ln=D.ln&&D.ln[me];if(ln&&ln.o>0&&ln.due>now)out.push(almE('alln:'+A.id+':'+ln.due,ln.due,'alliance','diplomacy','Your loan from '+nm+' is due back',ln.q?String(ln.q):'',{kd:'ally',tab:tab+':treasury'}));
    if(D.sd&&D.sd.end>now){const S0=AL_STUDY_UI[D.sd.k];out.push(almE('alsd:'+A.id+':'+D.sd.end,D.sd.end,'alliance','diplomacy',`${nm}’s joint study ends`,S0?S0[0]:'',{tab:tab+':studies'}));}}
  for(const c of alClashes()||[])if(c&&c.until>now)out.push(almE('alcl:'+(c.ty||'')+':'+c.until,c.until,'alliance','diplomacy','Your rival alliances’ clash ends','',{tab:'AL:alliance'}));
  return out;
});
/* the world */
ALM_SOURCES.push((n,now)=>{
  const out=[],e=ctCur(),x=ctTimes(e),t=ctNow(),ph=ctPhaseOf(e,t,CT.sum&&CT.sum[e]&&CT.sum[e].st),inf=ctInfo(e),cat=inf&&CT_CAT[inf.c]?CT_CAT[inf.c].l:'';
  const nm=cat?'Certamen: '+cat:'The Certamen',ent=(n.cte||[]).some(k=>String(k).startsWith(e+':')),vo=(n.ctv||[]).includes(e);
  if(ph==='entries'){out.push(almE('cte:'+e,x.close,'world','certamen',`Certamen entries close${cat?': '+cat:''}`,ent?'You have entered':'Voting runs for three days after',{kd:'cert',ic:'certamen'}));
    out.push({span:true,k:'ctspan:'+e,a:x.open,b:x.close,sc:'world',go:'certamen',t:nm,l:'entries are open',ic:'certamen'});}
  if(ph==='entries'||ph==='voting'){out.push(almE('ctr:'+e,x.end,'world','certamen',`Certamen results${cat?': '+cat:''}`,vo?'You have voted':'The world votes until then',{ic:'certamen'}));
    if(ph==='voting')out.push({span:true,k:'ctvspan:'+e,a:x.close,b:x.end,sc:'world',go:'certamen',t:nm,l:vo?'you have voted':'voting is open',ic:'certamen'});}
  if(x.next>now){const i2=ctInfo(e+1),c2=i2&&CT_CAT[i2.c]?CT_CAT[i2.c].l:'';out.push(almE('cto:'+(e+1),x.next,'world','certamen','Certamen entries open'+(c2?': '+c2:''),'A new category every week',{ic:'certamen'}));}
  return out;
});
ALM_SOURCES.push((n,now)=>{
  const out=[];
  if(wacSeated()){const W=wacWin(now);if(W&&!W.on&&W.open>now)out.push(almE('wac:'+W.open,W.open,'world','council','The World Assembly Council chair election opens','Delegates vote for 5 days'));
    else if(W&&W.on&&W.close>now)out.push(almE('wacc:'+W.close,W.close,'world','council','The World Assembly Council chair election closes','',{kd:'asm'}));}
  try{ccListen();}catch(e){}
  const c=typeof CC!=='undefined'&&CC.now;if(c){const ph=ccPhase(c,now);
    if(ph==='ann'&&c.op>now)out.push(almE('cco:'+c.n,c.op,'world','colloquium',ccName(c.n)+' opens','The developer answers questions'));
    if(ph==='open'&&c.cl>now){out.push(almE('ccc:'+c.n,c.cl,'world','colloquium',ccName(c.n)+' closes','Ask your question before then'));out.push({span:true,k:'ccspan:'+c.n,a:c.op,b:c.cl,sc:'world',go:'colloquium',t:ccName(c.n),l:'open for questions'});}}
  const r=wrlNext(now);if(r>now)out.push(almE('wrl:'+r,r,'world','ranking','The World Ranking is counted','Every Monday at 00:00 UTC'));
  return out;
});
/* seasons and the shop */
ALM_SOURCES.push((n,now)=>{
  const out=[],t=xmNow();
  if(t>=XM_EV.pre&&t<XM_EV.close){const got=xmArrived(t);
    if(got<XM_EV.days){out.push(almE('xm:'+(got+1),xmAt(got+1),'season','christmas',`Letter ${got+1} of the Twenty-Five Lights`,'A letter every day until 25 December'));
      out.push({span:true,k:'xmspan',a:XM_EV.start,b:xmAt(XM_EV.days),sc:'season',go:'christmas',t:'The Twenty-Five Lights',l:`${got} of ${XM_EV.days} letters`});}
    out.push(almE('xmc',XM_EV.close,'season','christmas','The Christmas page closes','Answers to its letters close with it'));}
  if(NY27_FROM>now&&NY27_FROM-now<40*DAY)out.push(almE('ny27',NY27_FROM,'season','nation','The New Year gift','Five boxes, opened at 00:01 on 1 January'));
  const c=shopCat(),P=c&&c.products||{};
  for(const [p,x] of Object.entries(P)){if(!x||p==='founder')continue;const f=Date.parse(x.from),u=Date.parse(x.until),nm=x.name||p;
    if(isFinite(f)&&f>now&&f-now<40*DAY)out.push(almE('shopf:'+p,f,'season','shop',nm+' comes to the shop','',{kd:'shop'}));
    else if(isFinite(u)&&u>now&&u-now<70*DAY&&shopWin(p,now)){let own=false;try{own=shopOwns(p);}catch(e){}
      if(!own){out.push(almE('shopu:'+p+':'+u,u,'season','shop',nm+' leaves the shop',x.price?String(x.price):'',{kd:'shop'}));out.push({span:true,k:'shopspan:'+p,a:isFinite(f)?f:now,b:u,sc:'season',go:'shop',t:nm,l:'in the shop'});}}}
  const fu=shopUntil();let fo=false;try{fo=shopOwns('founder');}catch(e){}
  if(fu>now&&fu-now<70*DAY&&!fo)out.push(almE('shopu:founder:'+fu,fu,'season','shop','The Founder’s Package leaves the shop','',{kd:'shop'}));
  if(c&&c.sale&&Date.parse(c.sale.until)>now&&Date.parse(c.sale.from)<=now)out.push(almE('sale:'+c.sale.until,Date.parse(c.sale.until),'season','shop',`The sale ends (${c.sale.pct}% off)`,'',{kd:'shop'}));
  const dr=clubDrops().find(d=>d&&d.from>now);if(dr&&dr.from-now<40*DAY)out.push(almE('club:'+dr.from,dr.from,'season','shop','New Chancery Club pieces','On the 1st of every month'));
  return out;
});

/* everything, soonest first; drawn again at most every 15 seconds for the same nation */
function almAll(n,now){
  const C=ALM.cache;if(C&&C.n===n&&now-C.t<15000&&now>=C.t)return C.r;
  const me=(()=>{try{return myId();}catch(e){return '';}})(),ev=[],sp=[],seen=new Set();
  for(const f of ALM_SOURCES){let got=[];try{got=f(n,now,me)||[];}catch(e){got=[];}
    for(const x of got){if(!x||seen.has(x.k))continue;seen.add(x.k);if(x.span){if(x.b>now)sp.push(x);}else if(x.at>now-DAY&&isFinite(x.at))ev.push(x);}}
  ev.sort((a,b)=>a.at-b.at||String(a.k).localeCompare(String(b.k)));sp.sort((a,b)=>a.b-b.b);
  const r={ev,sp};ALM.cache={n,t:now,r};return r;
}
/* a reminder: rung on this row, or its kind always unless silenced here */
function almOn(x){if(!x||x.span)return false;if(ALM.r.includes(x.k))return true;if(ALM.no.includes(x.k))return false;return !!(x.kd&&ALM.kinds&&ALM.kinds[x.kd]);}
const almVis=x=>!ALM.off.includes(x.sc)&&(!ALM.only||almOn(x));
function almBell(k){
  const x=(ALM.cache&&ALM.cache.r.ev||[]).find(e=>e.k===k);if(!x)return;
  const on=almOn(x);ALM.r=ALM.r.filter(v=>v!==k);ALM.no=ALM.no.filter(v=>v!==k);
  if(on){if(x.kd&&ALM.kinds[x.kd])ALM.no.push(k);}else if(!(x.kd&&ALM.kinds[x.kd]))ALM.r.push(k);
  almSave();almSyncSoon(1500);render();
}

/* ── the clock's words ── */
const ALM_DAYN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],ALM_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  ALM_MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const almDay=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();};
const almDk=t=>{const d=new Date(t);return d.getFullYear()*10000+d.getMonth()*100+d.getDate();};
function almIn(t,now){let m=Math.round((t-now)/60000);if(m<1)return 'now';if(m<60)return `in ${m} min`;const h=Math.floor(m/60);m%=60;
  if(h<24)return `in ${h} h${m?' '+m+' min':''}`;const d=Math.floor(h/24),hh=h%24;return `in ${d} day${d>1?'s':''}${hh&&d<4?' '+hh+' h':''}`;}
const almUtc=t=>new Date(t).toISOString().slice(11,16)+' UTC';
function almZone(){try{const z=Intl.DateTimeFormat().resolvedOptions().timeZone||'';const o=-new Date().getTimezoneOffset(),s=o<0?'−':'+',h=Math.floor(Math.abs(o)/60),m=Math.abs(o)%60;
  return {z,txt:`${z?z.replace(/_/g,' ').split('/').pop()+', ':''}UTC${o?s+h+(m?':'+String(m).padStart(2,'0'):''):''}`};}catch(e){return {z:'',txt:'your device’s time'};}}
const almDayHead=(t,now)=>{const k=almDk(t),d=new Date(t);return k===almDk(now)?'Today':k===almDk(almDay(now)+DAY+3600e3)?'Tomorrow':ALM_DAYN[d.getDay()];};
const almDayTag=t=>{const d=new Date(t);return `${ALM_DAYN[d.getDay()].slice(0,3)} ${d.getDate()} ${ALM_MON[d.getMonth()]}`;};

/* ── the page ── */
const almIcon=(x,w)=>{const ic=NAV_ICONS[x.ic||x.go]||NAV_ICONS.almanac;return w?ic.replace(/width="22" height="22"/,`width="${w}" height="${w}"`):ic;};
const almSc=x=>`alm-${x.sc}`;
const almGo=x=>`data-act="alm-go" data-v="${esc(x.go)}"${x.tab?` data-tab="${esc(x.tab)}"`:''}`;
const ALM_PAGE={issues:'Edicts',cities:'Cities',research:'Research',diplomacy:'Diplomacy',intel:'Intelligence',government:'Government',map:'Map',trade:'Trade',space:'Space',assembly:'Assembly',games:'Games',region:'Region',wonder:'Wonder',customise:'Note Studio',certamen:'Certamen',council:'Council',colloquium:'Colloquium',ranking:'World Ranking',christmas:'Christmas',shop:'Shop',nation:'Nation'};
function almBellBtn(x){const on=almOn(x);return `<button type="button" class="alm-bell" data-act="alm-bell" data-k="${esc(x.k)}" aria-pressed="${on}" title="${on?'You will be reminded. Press to stop':'Remind me'}" aria-label="${on?'Stop the reminder':'Remind me'}: ${esc(x.t)}">${on?ALM_BELL_ON:ALM_BELL}</button>`;}
const ALM_BELL='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
const ALM_BELL_ON='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke-width="1.7" stroke-linecap="round"/></svg>';
function almRow(x,now,dateCol){const past=x.at<=now;
  return `<li class="alm-ev ${almSc(x)}${x.u&&!past?' alm-u':''}${past?' alm-past':''}">
    <time datetime="${new Date(x.at).toISOString()}" title="${almUtc(x.at)}">${dateCol?`${new Date(x.at).getDate()} ${ALM_MON[new Date(x.at).getMonth()]}`:fmtTime(x.at)}<small>${esc(almScName(x.sc))}</small></time>
    <span class="alm-ic" aria-hidden="true">${almIcon(x,18)}</span>
    <span class="alm-m"><b>${esc(x.t)}</b><span>${[x.l?esc(x.l):'',almLinks(x,past)].filter(Boolean).join(' · ')}</span></span>
    <span class="alm-cd">${past?'earlier':almIn(x.at,now)}</span>
    ${past?'<span></span>':almBellBtn(x)}</li>`;}
/* the links under a row's words (round two adds Edit and Share: 2026-12-15-almanac-plus.js) */
function almLinks(x,past){return `<button type="button" class="linkish" ${almGo(x)}>${esc(ALM_PAGE[x.go]||cap1(x.go))} ›</button>`;}
/* what else the page shows: a button in the tool bar, something above the list, the side column */
function almAddBtn(){return '';}
/* round two, part 3 (2026-12-15-almanac-year.js): the Past view, and the nation's own name for a day's month */
function almPast(n,now){return '';}
function almMonOwn(t,month){return '';}
function almTop(now){return '';}
function almSide(n,now){return almRemCard()+almDaily(n,now);}
function almNext4(ev,now){const up=ev.filter(x=>x.at>now&&almVis(x)&&!x.ev);const pick=up.filter(x=>x.u||almOn(x)).slice(0,4);for(const x of up){if(pick.length>=4)break;if(!pick.includes(x))pick.push(x);}
  return pick.sort((a,b)=>a.at-b.at);}
/*@lazy-page pages*/
function almView(now){
  const n=S.nation;almLoad();almHello();const {ev,sp}=almAll(n,now),zone=almZone();
  if(ALM.seen<now-3600e3){ALM.seen=now;almSave();}
  const nu=almUrgent(ev,now).filter(x=>!ALM.sk.includes(x.k));if(nu.length){ALM.sk=ALM.sk.concat(nu.map(x=>x.k)).slice(-80);almSave();}
  const vis=ev.filter(almVis),cnt=k=>ev.filter(x=>x.sc===k&&x.at>now).length;
  const next=almNext4(ev,now);
  const head=`<header class="vh"><p class="eyebrow">${esc(REGION)} · News and people</p><h1>The Almanac</h1><p>Everything in Edictum that has a date on it, in one place: what your nation is waiting for, what ${esc(REGION)} is voting on, and what the whole world is counting down to. Ring the bell on anything and the game reminds you before it happens.</p></header>`;
  const nx=next.length?`<section class="alm-next" aria-label="Next up">${next.map(x=>`<button type="button" class="alm-nx ${almSc(x)}${x.u?' alm-u':''}" ${almGo(x)}><span class="alm-nk">${esc(almScName(x.sc))} · ${esc(ALM_PAGE[x.go]||cap1(x.go))}</span><span class="alm-nt">${esc(x.t)}</span><span class="alm-nc">${esc(almIn(x.at,now).replace(/^in /,''))}</span><span class="alm-nw">${almDayTag(x.at)}, ${fmtTime(x.at)}</span></button>`).join('')}</section>`:'';
  const bar=`<div class="alm-bar" role="toolbar" aria-label="What to show"><span class="alm-scs">${ALM_SCOPES.map(k=>`<button type="button" class="alm-sc alm-${k}" data-act="alm-sc" data-s="${k}" aria-pressed="${!ALM.off.includes(k)}"><i aria-hidden="true"></i>${esc(almScName(k))} <span class="alm-n">${cnt(k)}</span></button>`).join(' ')}</span>
    ${almAddBtn()}<span class="alm-seg" role="group" aria-label="View"><button type="button" data-act="alm-view" data-v="agenda" aria-pressed="${ALM.v==='agenda'}">Agenda</button><button type="button" data-act="alm-view" data-v="month" aria-pressed="${ALM.v==='month'}">Month</button><button type="button" data-act="alm-view" data-v="past" aria-pressed="${ALM.v==='past'}">Past</button></span></div>
    <p class="alm-tz hint">Times are in your own time (${esc(zone.txt)}); hover over one to see it in UTC. · <label class="alm-only"><input type="checkbox" data-act="alm-only"${ALM.only?' checked':''}> Only what I’m reminded of</label></p>`;
  const spv=sp.filter(x=>!ALM.off.includes(x.sc));
  const under=spv.length?`<section class="alm-card alm-uw" aria-labelledby="alm-uw-h"><h2 id="alm-uw-h" class="alm-h2">Under way</h2><ul>${spv.map(x=>{const p=Math.max(2,Math.min(100,Math.round(100*(now-x.a)/Math.max(1,x.b-x.a))));
    return `<li class="${almSc(x)}"><span class="alm-ic" aria-hidden="true">${almIcon(x,18)}</span><button type="button" class="alm-ut linkish" ${almGo(x)}>${esc(x.t)}${x.l?`<small>${esc(x.l)}</small>`:''}</button><span class="alm-ue">${almIn(x.b,now).replace(/^in /,'')} left</span><span class="alm-pb" role="img" aria-label="${p}% of the way"><b style="width:${p}%"></b></span></li>`;}).join('')}</ul></section>`:'';
  const body=ALM.v==='month'?almMonth(vis,sp,now):ALM.v==='past'?almPast(n,now):almAgenda(vis,now);
  return `<div class="alm">${head}${nx}${bar}<div class="alm-cols"><div class="alm-main">${almTop(now)}${under}${body}</div><aside class="alm-side">${almSide(n,now)}</aside></div></div>`;
}
function almAgenda(vis,now){
  const up=vis.filter(x=>x.at>almDay(now)),later=almDay(now)+8*DAY;let html='',cur=null,inLater=false;
  for(const x of up){if(x.at>=later&&!inLater){inLater=true;html+=`${cur!=null?'</ul>':''}<div class="alm-dh"><span class="alm-dn">Later</span><span class="alm-dd">from ${almDayTag(later)}</span></div><ul class="alm-list">`;cur='later';}
    else if(!inLater&&almDk(x.at)!==cur){html+=`${cur!=null?'</ul>':''}<div class="alm-dh"><span class="alm-dn">${almDayHead(x.at,now)}</span><span class="alm-dd">${almDayTag(x.at)}</span>${almMonOwn(x.at)}${almDk(x.at)===almDk(now)?`<span class="chip alm-now">Now ${fmtTime(now)}</span>`:''}</div><ul class="alm-list">`;cur=almDk(x.at);}
    html+=almRow(x,now,inLater);}
  if(cur!=null)html+='</ul>';
  return `<section class="alm-agenda" aria-label="Agenda">${html||'<p class="empty">Nothing to show. Turn on more of the coloured buttons above.</p>'}</section>`;
}
function almMonth(vis,sp,now){
  const base=new Date(now),M=new Date(base.getFullYear(),base.getMonth()+ALM.mon,1),y=M.getFullYear(),mo=M.getMonth();
  const start=new Date(y,mo,1-((M.getDay()+6)%7)),weeks=Math.ceil(((M.getDay()+6)%7+new Date(y,mo+1,0).getDate())/7);
  const sel=ALM.sel||almDk(now);let cells='';
  for(let i=0;i<weeks*7;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),t0=d.getTime(),t1=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime(),k=almDk(t0),out=d.getMonth()!==mo;
    const evs=vis.filter(x=>x.at>=t0&&x.at<t1),bars=sp.filter(x=>!ALM.off.includes(x.sc)&&x.a<t1&&x.b>t0&&x.b-x.a<10*DAY);
    cells+=`<button type="button" class="alm-cell${out?' alm-out':''}${k===almDk(now)?' alm-today':''}${k===sel?' alm-sel':''}" data-act="alm-day" data-k="${k}" aria-label="${d.getDate()} ${ALM_MONL[d.getMonth()]}: ${evs.length} ${evs.length===1?'thing':'things'}"><span class="alm-cn">${d.getDate()}${bars.length?`<span class="alm-bars">${bars.map(x=>`<i class="${almSc(x)}" title="${esc(x.t)}"></i>`).join('')}</span>`:''}</span>${evs.slice(0,4).map(x=>`<span class="alm-tag ${almSc(x)}">${esc(x.t)}</span>`).join('')}${evs.length>4?`<span class="alm-pl">+${evs.length-4} more</span>`:''}<span class="alm-dots">${evs.slice(0,8).map(x=>`<i class="${almSc(x)}"></i>`).join('')}</span></button>`;}
  const sy=Math.floor(sel/10000),sm=Math.floor(sel/100)%100,sd=sel%100,s0=new Date(sy,sm,sd).getTime(),s1=new Date(sy,sm,sd+1).getTime(),list=vis.filter(x=>x.at>=s0&&x.at<s1);
  return `<section class="alm-month" aria-label="Month"><div class="alm-mh"><button type="button" class="btn ghost small" data-act="alm-mon" data-d="-1" aria-label="The month before"${ALM.mon<=0?' disabled':''}>‹</button><span class="alm-mn">${ALM_MONL[mo]} ${y}</span>${almMonOwn(new Date(y,mo,15).getTime(),true)}<button type="button" class="btn ghost small" data-act="alm-mon" data-d="1" aria-label="The month after"${ALM.mon>=2?' disabled':''}>›</button><span class="hint">Pick a day to see it below</span></div>
    <div class="alm-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>`<span class="alm-wd">${w}</span>`).join('')}${cells}</div>
    <p class="alm-legend hint">${ALM_SCOPES.map(k=>`<span class="alm-${k}"><i></i>${esc(almScName(k))}</span>`).join('')}<span>Thin bars at the top of a day: things that run for days</span></p>
    <div class="alm-dh"><span class="alm-dn">${almDayHead(s0+3600e3,now)}</span><span class="alm-dd">${almDayTag(s0+3600e3)}</span></div><ul class="alm-list">${list.map(x=>almRow(x,now)).join('')||'<li class="hint alm-none">Nothing on this day.</li>'}</ul></section>`;
}
function almRemCard(){
  const pushSt=typeof PUSH!=='undefined'?PUSH.st:'';if(typeof pushCheck==='function'&&pushSt===''){PUSH.st='…';pushCheck();}
  const push=ALM.ch.p&&pushSt&&pushSt!=='on'&&pushSt!=='…'?(pushSt==='unsupported'?'<span class="hint">This browser cannot show notifications.</span>':pushSt==='denied'?'<span class="hint">This browser has blocked notifications from Edictum.</span>':pushSt==='offline'||pushSt==='unset'?'':`<button type="button" class="btn small" data-act="sl-push-on">Turn on notifications on this device</button>`):'';
  const cal=ALM.cal?`<input class="input alm-calurl" readonly value="${esc(location.origin+'/cal/'+ALM.cal+'.ics')}" aria-label="Your calendar link" data-act="alm-calsel"><span class="alm-calb"><button type="button" class="btn small" data-act="alm-calcopy">Copy</button><button type="button" class="btn ghost small" data-act="alm-calnew"${ALM.calBusy?' disabled':''}>New link</button><button type="button" class="btn ghost small" data-act="alm-caloff"${ALM.calBusy?' disabled':''}>Turn off</button></span><span class="hint">Anyone with the link sees your nation’s dates. Make a new link to shut out the old one.</span>`
    :`<button type="button" class="btn small alm-wide" data-act="alm-calon"${ALM.calBusy||S.mode!=='world'?' disabled':''}>${ALM.calBusy?'Making your link…':'Make my calendar link (.ics)'}</button><span class="hint">Add the Almanac to Google, Apple or Outlook calendar. It updates itself.</span>`;
  return `<section class="alm-card alm-rem" aria-labelledby="alm-rem-h"><h2 id="alm-rem-h" class="alm-h2">Reminders</h2>
    <p class="hint">Ring the bell on any row. These choices apply to every reminder.</p>
    <label class="alm-sub" for="alm-ld">How early</label><select id="alm-ld" class="input" data-act="alm-ld">${ALM_LEADS.map(([v,l])=>`<option value="${v}"${ALM.ld===v?' selected':''}>${l}</option>`).join('')}</select>
    <p class="alm-sub">How</p>
    <label class="tog"><input type="checkbox" data-act="alm-ch" data-c="b"${ALM.ch.b?' checked':''}> In the game’s bell</label>
    <label class="tog"><input type="checkbox" data-act="alm-ch" data-c="p"${ALM.ch.p?' checked':''}> Push notification when the game is closed</label>${push}
    <label class="tog"><input type="checkbox" data-act="alm-ch" data-c="m"${ALM.ch.m?' checked':''}> By post, with my letters</label>${ALM.ch.m?'<span class="hint">Needs an address in Settings › Notifications › Letters by post. The Herald writes when something you are reminded of comes up within a day.</span>':''}
    <p class="alm-sub">Always remind me of</p>
    ${ALM_KINDS.map(([k,l,sc])=>`<label class="tog alm-${sc}"><input type="checkbox" data-act="alm-kind" data-k="${k}"${ALM.kinds[k]?' checked':''}><i class="alm-dot"></i> ${esc(l)}</label>`).join('')}
    <p class="alm-sub">Elsewhere in the game</p>
    <label class="tog"><input type="checkbox" data-act="alm-strip"${ALM.strip?' checked':''}> Show what is coming up at the top of other pages</label>
    <p class="alm-sub">Outside the game</p>${cal}
  </section>`;
}
function almDaily(n,now){
  const rows=[];const nx=t=>`${fmtTime(t)}`;
  try{rows.push(['A new edition of the Dispatch',nx(dspStartOf(dspNoOf(now)+1))]);}catch(e){}
  rows.push(['New exchange rates at the Bureau','about '+fmtTime(Math.ceil((now+1)/DAY)*DAY+17*60000)]);
  try{rows.push(['Three new desk tasks',nx(ddNextAt(now,n.dd))]);}catch(e){}
  if(n.freq>0)rows.push([n.freq<60?`A new edict every ${n.freq} minutes`:n.freq<1440?`A new edict every ${n.freq/60===1?'hour':n.freq/60+' hours'}`:'A new edict every day','']);
  try{const t=xmNow();if(t>=XM_EV.start&&xmArrived(t)<XM_EV.days)rows.push(['A Twenty-Five Lights letter',nx(xmAt(xmArrived(t)+1))]);}catch(e){}
  return `<section class="alm-card alm-daily" aria-labelledby="alm-dy-h"><h2 id="alm-dy-h" class="alm-h2">Every day</h2><ul>${rows.map(([a,b])=>`<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}</ul></section>`;
}

/* ── elsewhere: the strip at the top of a page, the Nation page's card, the menu's badge ── */
function almStrip(view,now){
  if(!ALM.strip||!S.nation||['almanac','nation','issues','settings','help'].includes(view))return '';
  let ev=[];try{ev=almAll(S.nation,now).ev.filter(x=>x.go===view&&x.at>now&&x.at-now<3*DAY&&!x.ev).slice(0,2);}catch(e){return '';}
  if(!ev.length)return '';
  return `<aside class="alm-strip" aria-label="Coming up, from your Almanac">${ev.map(x=>`<span class="alm-si ${almSc(x)}"><span class="alm-sk">Almanac</span><span class="alm-st">${esc(x.t)}</span><span class="alm-sw">${almDayTag(x.at)}, ${fmtTime(x.at)} · ${almIn(x.at,now)}</span>${almBellBtn(x)}</span>`).join('')}</aside>`;
}
function almComing(now){
  if(!S.nation)return '';almLoad();let ev=[];try{ev=almAll(S.nation,now).ev.filter(x=>x.at>now&&!x.ev).slice(0,3);}catch(e){return '';}
  if(!ev.length)return '';
  return `<section class="card alm-coming" aria-labelledby="alm-co-h"><p class="eyebrow" id="alm-co-h">Coming up</p><ul>${ev.map(x=>`<li class="${almSc(x)}"><i aria-hidden="true"></i><button type="button" class="linkish" ${almGo(x)}>${esc(x.t)}</button><span>${almDk(x.at)===almDk(now)?fmtTime(x.at):almDayTag(x.at)}</span></li>`).join('')}</ul><button type="button" class="linkish alm-all" data-act="go" data-v="almanac">The whole Almanac ›</button></section>`;
}
/* the badge counts only what needs the player (a crisis's deadline, an Assembly vote not voted in, an enemy landing, a final
   assault on the capital) in the scopes shown, and only until the player has seen it on the page (ALM.sk, its keys) */
function almUrgent(ev,now){return ev.filter(x=>x.u&&x.at>now&&!ALM.off.includes(x.sc));}
function almUnseen(now){if(!S.nation||S.view==='almanac')return 0;try{almLoad();return almUrgent(almAll(S.nation,now).ev,now).filter(x=>!ALM.sk.includes(x.k)).length;}catch(e){return 0;}}

/* ── reminders while the game is open, and the list the server keeps ── */
function almCheck(){
  const n=S.nation;if(!n||OBS||PV)return;almLoad();const now=Date.now();let ev=[];try{ev=almAll(n,now).ev;}catch(e){return;}
  const lead=ALM.ld*60000,had=new Set(ALM.fired.map(x=>x.k+'@'+x.a));let fresh=[];
  for(const x of ev){if(!almOn(x))continue;const f=x.at-lead;if(f>now||x.at<now-60000||had.has(x.k+'@'+x.at))continue;
    ALM.fired.push({k:x.k,a:x.at,t:f>now-6*3600e3?f:now,txt:`${x.t}: ${almDayTag(x.at)} at ${fmtTime(x.at)}.${x.l?' '+x.l+'.':''}`,go:x.go,tab:x.tab||''});fresh.push(x);}
  if(fresh.length){ALM.fired=ALM.fired.filter(x=>x.t>now-3*DAY).slice(-40);almSave();
    if(ALM.ch.b)toast({m:fresh.length===1?`Reminder: ${fresh[0].t}, ${almIn(fresh[0].at,now)}.`:`${fresh.length} reminders: ${fresh.slice(0,2).map(x=>x.t).join('; ')}${fresh.length>2?'…':''}`,k:'alm'});
    render();}
  almSyncSoon(4000);
}
NOTIF_SOURCES.push((n,now)=>{if(!ALM.ch.b)return [];almLoad();return ALM.fired.filter(x=>x.t<=now).map(x=>({t:x.t,k:'alm',kl:'Almanac',go:x.go||'almanac',txt:'Reminder: '+x.txt}));});
/* more for the server (round two: the player's own dates), and what it kept of that */
function almSyncMore(){return {};}
function almHelloMore(d){return false;}
let almSyncT=null;
function almSyncSoon(ms){clearTimeout(almSyncT);almSyncT=setTimeout(almSync,ms||4000);}
async function almSync(){
  const n=S.nation;if(!n||S.mode!=='world'||OBS||PV)return;const now=Date.now();let all;try{all=almAll(n,now);}catch(e){return;}
  const r=all.ev.filter(x=>x.at>now&&almOn(x)).slice(0,60).map(x=>({k:x.k,a:x.at,t:x.t,l:x.l,p:x.go}));
  const zone=almZone().z,body={r,ld:ALM.ld,ch:{p:ALM.ch.p,m:ALM.ch.m},tz:zone,nm:n.name,...almSyncMore()};
  const sig=JSON.stringify(body);let evSig='';
  if(ALM.cal){const ev=all.ev.filter(x=>x.at>now&&x.at<now+45*DAY&&!x.ev).slice(0,80).map(x=>{const s=all.sp.find(z=>z.go===x.go&&Math.abs(z.b-x.at)<60000);return {k:x.k,a:s?Math.max(s.a,now-DAY):x.at,e:s?x.at:undefined,t:x.t,l:x.l,p:x.go};});
    evSig=JSON.stringify(ev);if(evSig!==ALM.evSent&&(now-ALM.evAt>30*60000||!ALM.evSent))body.ev=ev;}
  if(sig===ALM.sent&&!body.ev)return;
  if(ALM.busy){almSyncSoon(5000);return;}ALM.busy=true;
  try{const api=await ltApi();if(!api||typeof api.push!=='function')return;await api.push('alm',body);ALM.sent=sig;if(body.ev){ALM.evSent=evSig;ALM.evAt=now;}}
  catch(e){}finally{ALM.busy=false;}
}
/* what the server kept (another device's bells, the calendar link), once a session */
async function almHello(){
  if(ALM.got||!S.nation||S.mode!=='world'||OBS||PV)return;ALM.got=true;
  try{const api=await ltApi();if(!api||typeof api.push!=='function')return;const d=await api.push('alm',{get:true});if(!d)return;
    let ch=false;if(ALM_LEADS.some(x=>x[0]===d.ld)&&d.ld!==ALM.ld){ALM.ld=d.ld;ch=true;}
    if(d.ch){const p=d.ch.p?1:0,m=d.ch.m?1:0;if(p!==ALM.ch.p||m!==ALM.ch.m){ALM.ch.p=p;ALM.ch.m=m;ch=true;}}
    if(typeof d.cal==='string'&&d.cal!==ALM.cal){ALM.cal=d.cal;ch=true;}
    if(almHelloMore(d))ch=true;
    const now=Date.now(),ev=almAll(S.nation,now).ev;
    for(const x of Array.isArray(d.r)?d.r:[]){const e=ev.find(y=>y.k===x.k);if(e&&!almOn(e)&&!ALM.no.includes(x.k)&&!ALM.r.includes(x.k)){ALM.r.push(x.k);ch=true;}}
    if(ch){almSave();render();}}
  catch(e){ALM.got=false;}
}
async function almCal(on){
  if(ALM.calBusy)return;ALM.calBusy=true;render();
  try{const api=await ltApi();if(!api||typeof api.push!=='function')throw new Error('offline');const d=await api.push('cal',{on});ALM.cal=d&&typeof d.key==='string'?d.key:'';ALM.evSent='';almSave();
    toast(on?'Your calendar link is ready. Copy it into your calendar app.':'Your calendar link is turned off.');almSyncSoon(500);}
  catch(e){toast('The calendar link could not be changed just now. Try again in a moment.');}
  finally{ALM.calBusy=false;render();}
}

/* ── the buttons ── */
function almGoTo(v,tab){
  if(tab){const [o,a,b,c]=String(tab).split(':');try{
    if(o==='AL'&&typeof AL!=='undefined'){AL.tab=a;if(b)AL.ty=b;if(c)AL.sub=c;}
    else if(o==='GV'&&typeof GV!=='undefined')GV.tab=a;
    else if(o==='TRV'&&typeof TRV!=='undefined')TRV.tab=a;}catch(e){}}
  go(v);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="alm-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='alm-go'){almGoTo(el.dataset.v,el.dataset.tab);return;}
  if(a==='alm-bell'){almBell(el.dataset.k);return;}
  if(a==='alm-sc'){const s=el.dataset.s;ALM.off=ALM.off.includes(s)?ALM.off.filter(x=>x!==s):ALM.off.concat(s);almSave();render();return;}
  if(a==='alm-view'){const v=el.dataset.v;ALM.v=v==='month'||v==='past'?v:'agenda';almSave();render();return;}
  if(a==='alm-day'){ALM.sel=+el.dataset.k||0;render();return;}
  if(a==='alm-mon'){ALM.mon=Math.max(0,Math.min(2,ALM.mon+(+el.dataset.d||0)));ALM.sel=0;render();return;}
  if(a==='alm-calon'||a==='alm-calnew'){almCal(true);return;}
  if(a==='alm-caloff'){almCal(false);return;}
  if(a==='alm-calcopy'){const v=location.origin+'/cal/'+ALM.cal+'.ics';try{navigator.clipboard.writeText(v).then(()=>toast('Calendar link copied.'),()=>toast('Select the link and copy it.'));}catch(err){toast('Select the link and copy it.');}return;}
  if(a==='alm-calsel'&&el.select)el.select();
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!S.nation)return;const a=el.dataset.act;if(!a||!a.startsWith('alm-'))return;
  if(a==='alm-only')ALM.only=!!el.checked;
  else if(a==='alm-ld'){const v=+el.value;if(ALM_LEADS.some(x=>x[0]===v))ALM.ld=v;}
  else if(a==='alm-ch'){const c=el.dataset.c;if(c in ALM.ch)ALM.ch[c]=el.checked?1:0;}
  else if(a==='alm-kind'){const k=el.dataset.k;if(k in ALM.kinds)ALM.kinds[k]=el.checked?1:0;}
  else if(a==='alm-strip')ALM.strip=el.checked?1:0;
  else return;
  almSave();almSyncSoon(1500);render();
});

/* ── the menu: under News and people, right after the Dispatch, with a calendar's icon ── */
EXT_PAGES.push('almanac');NAV_LABELS.almanac='Almanac';
NAV_WORDS.almanac='almanac calendar agenda schedule dates deadlines reminders upcoming coming up countdown timetable when month week ics';
NAV_ICONS.almanac=NAV_SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="m12 11.6 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3Z"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='news');if(g&&!g.v.includes('almanac'))g.v.splice((g.v.indexOf('dispatch')+1)||g.v.length,0,'almanac');})();
VIEWS_EXT.almanac=now=>almView(now||Date.now());
/* the badge: urgent dates the player hasn't seen on the page yet; "New" until the player has opened it (to 4 January 2027) */
const ALM_NEW_UNTIL=Date.UTC(2027,0,4);
navBadges=(f=>function(){const b=f.apply(this,arguments);try{const now=Date.now(),c=almUnseen(now);
  if(c)(b.almanac=b.almanac||[]).push({h:`<span class="badge" aria-hidden="true">${c}</span>`,t:`${c} urgent ${c===1?'date':'dates'} you haven’t seen yet`});
  else if(now<ALM_NEW_UNTIL&&!ALM.seen&&S.view!=='almanac')(b.almanac=b.almanac||[]).push({h:'<span class="badge alm-newb" aria-hidden="true">New</span>',t:'a new page'});}catch(e){}return b;})(navBadges);
navSigOf=(f=>function(){const s=f.apply(this,arguments);let x='';try{x=almUnseen(Date.now())+':'+(ALM.seen?1:0);}catch(e){}return s+'|alm'+x;})(navSigOf);
/* the strip at the top of other pages, and the Nation page's card */
mainView=(f=>function(v,now){const h=f.apply(this,arguments);let s='';try{s=almStrip(S.view,now||Date.now());}catch(e){s='';}return s+h;})(mainView);
NATION_SECTIONS.push(nvTag('overview',(x,now)=>almComing(now||Date.now()),'coming'));
/* the bell: reminders are a kind of their own (Settings › Notifications), and they count as needing you */
NTF_GROUPS.push(['alm','Almanac reminders',['alm']]);BELL_ACT.add('alm');
try{const d=JSON.parse(localStorage.getItem(NTF_KEY)||'{}');if(d&&Array.isArray(d.mute)&&d.mute.includes('alm')&&!NTF.mute.includes('alm'))NTF.mute.push('alm');}catch(e){}
/* the clock: reminders due while the game is open, and the server's copy kept fresh */
setInterval(()=>{try{passRun(almCheck,null,[]);}catch(e){}},30000);
connect=(f=>async function(){const r=await f.apply(this,arguments);setTimeout(()=>{try{almLoad();almHello();almCheck();}catch(e){}},2500);return r;})(connect);
for(const [k,v] of Object.entries({'Almanac':'Almanach','The Almanac':'L’Almanach','Agenda':'Agenda','Month':'Mois','Under way':'En cours','Reminders':'Rappels','Every day':'Chaque jour','How early':'Combien de temps avant',
  'Always remind me of':'Me rappeler toujours','Outside the game':'Hors du jeu','Elsewhere in the game':'Ailleurs dans le jeu','Coming up':'À venir','The whole Almanac ›':'Tout l’Almanach ›','Today':'Aujourd’hui','Tomorrow':'Demain','Later':'Plus tard',
  'Only what I’m reminded of':'Seulement mes rappels','Make my calendar link (.ics)':'Créer mon lien de calendrier (.ics)','Almanac reminders':'Rappels de l’Almanach'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ALM={all:()=>S.nation?almAll(S.nation,Date.now()):null,state:()=>ALM,on:almOn,check:almCheck,sync:almSync,ALM_SOURCES};}catch(e){}

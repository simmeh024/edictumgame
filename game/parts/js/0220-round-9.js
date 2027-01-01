/* ───────── Round 9 (C): covert operations and scandals ───────── */
/* A covert layer on top of military spying. An operation is stored in the launching nation's own
   record (n.cov: {id,k,tg,tn,t,rg,p,x,…}) with the odds it was launched at; whether it succeeded and
   whether it was exposed follow from a seeded roll of its id, time, target and kind (cvRoll), so every
   viewer agrees. The target's own page finds operations aimed at it in other players' records and
   applies their effects once (n.cvIn holds short keys of those already applied): a scandal issue on
   the desk, a minister's loyalty, a lost shipment. Kinds: s scandal, b blueprints, d sabotage, m bribe.
   Computer-run nations can be targets; currency counterfeiting also affects their new quotes and daily credibility. */
const CV_KINDS={
  s:{n:'Plant a scandal',d:'An awkward scandal lands on their desk as an edict, and every answer costs them something.',v:'planting a scandal on',base:60,xb:0,cost:{goods:16,timber:6},cw:'printing, photographers and a long lunch'},
  b:{n:'Steal blueprints',d:'Science +1.5, and the plans for one of their buildings you have not unlocked: build it once within 7 days.',v:'stealing blueprints from',base:50,xb:-5,cost:{goods:12,iron:6},cw:'a camera hidden in a sandwich'},
  d:{n:'Sabotage a trade deal',d:'One of their deals delivers nothing for 12 hours, and a few crates find their way to you.',v:'sabotaging the trade of',base:50,xb:5,cost:{goods:10,oil:8},cw:'fuel for the getaway lorry'},
  c:{n:'Counterfeit currency',d:'Flood their markets with forged notes for 24 hours. New import quotes carry a 4% verification premium, halved by Counter-Intelligence and halved again by a Central Bank. Incidents do not stack; signed deals and stockpiles stay intact. The next daily rating also reflects the temporary loss of monetary credibility.',v:'counterfeiting the currency of',base:45,xb:10,cost:{goods:22,timber:10},cw:'engraving plates and a suspicious printing press'},
  r:{n:'Downgrade their credit rating',d:'A damaging report in the financial press drops their credit rating a notch for 24 hours: new import quotes cost them 3% more (halved by Counter-Intelligence), and the next daily rating counts their monetary credibility lower. Incidents do not stack.',v:'spreading a ratings scare about',base:50,xb:5,cost:{goods:18,food:8},cw:'an anonymous source and a long lunch with a financial columnist'},
  m:{n:'Bribe a minister',d:'One of their ministers loses 12 loyalty, and you get cabinet gossip and a look at their stockpile.',v:'bribing a minister of',base:55,xb:0,cost:{goods:20,food:10},cw:'the fruit basket'},
  g:{n:'Gather intelligence',d:'A quiet look around: their army, stockpile, trade, cabinet, building sites and their vote in the Assembly go into your file on them. Nothing happens to them.',v:'spying on',base:70,xb:-15,cost:{goods:8,food:4},cw:'binoculars and a good hat'},
  y:{n:'Cyberattack',d:'An attempted intrusion into government networks.',v:'attempting a cyberattack on',base:0,xb:0,cost:{},cw:'network equipment'},
  v:{n:'Sway an Assembly vote',d:'Your agents lean on up to two computer nations that have not voted yet on the resolution at the vote, so that they vote your way. The Assembly’s clerks roll for it; if it is exposed, every nation here thinks a little less of you.',v:'leaning on',base:45,xb:10,cost:{goods:25,food:10},cw:'envelopes, and a quiet corner of the cloakroom'}
};
const CV_KEYS=['s','b','d','m','c','r','g'];
const CV_GAP=8*3600e3,CV_SAME=DAY,CV_NEW=3*DAY,CV_LIVE=72*3600e3,CV_RV=48*3600e3,CV_BP=7*DAY,CV_BP_MAX=12*DAY,CV_KEEP=16,CV_MAX=20,CV_LOY=12,CV_DISMISS=2;
/* n.cvIn, the incidents already applied: at least the last CV_IN_MIN, and every one still within CV_LIVE, up to CV_IN_MAX */
const CV_IN_MIN=60,CV_IN_MAX=1000;
const CV_SCN=['scn-nap','scn-chat','scn-portrait','scn-double','scn-moat','scn-karaoke','scn-memoir','scn-shed','scn-diploma','scn-speech','scn-wedding','scn-homework'];
const CV_SCN_SET=new Set(CV_SCN);
/* rumour headlines for each scandal: {TN} the nation, {TCAP} its capital */
const CV_SCN_NEWS={
  'scn-nap':['Minister and national animal photographed asleep together in {TN}','A front-bench nap during the budget debate has {TCAP} talking.'],
  'scn-chat':['Leaked voice notes rank {TN} cabinet “by siege survival”','Somebody called Bunny has been asked to stop sending soup.'],
  'scn-portrait':['{TN} defence chief’s horseback portrait “paid for by tanks”','Two tanks have stopped working. The horse in the painting looks fine.'],
  'scn-double':['Is that really the {TN} leader cutting the ribbon?','A retired bus driver from {TCAP} is said to be very good at scissors.'],
  'scn-moat':['A moat, a drawbridge and one ornamental swan: {TN} expenses row','The minister calls it a flood defence with ambition.'],
  'scn-karaoke':['{TN} foreign minister karaoke video “definitely a deepfake”, says ministry','Three experts disagree, and add that the minister was flat.'],
  'scn-memoir':['Ghostwriter’s memoir about {TN} minister’s memoir tops the charts','The minister has reportedly not read either book.'],
  'scn-shed':['{TN} finance minister’s garden shed has a helipad','It was funded as a border observation post. The border is three hours away.'],
  'scn-diploma':['{TN} minister’s doctorate traced to a post box above a launderette','The thesis is eleven pages long. Four are the title page.'],
  'scn-speech':['{TN} leader’s address to the nation “borrowed from a talent show”','And the winner is… all of us, apparently.'],
  'scn-wedding':['{TN} trade banquet turns out to be a minister’s wedding','The trade delegates were cousins. The cake had a working flag.'],
  'scn-homework':['{TN} Treasury did minister’s son’s maths homework, say sources','The national budget is three weeks late.']
};
/* cabinet gossip a bribed minister passes on */
const CV_GOSSIP=[
  'Finance Minister {FIN} keeps a second calculator “for good news only.”',
  'Defence Minister {DEF} practises victory speeches in the bath, with sound effects.',
  'Interior Minister {INT} believes the office pot plant is listening, and has started being polite to it.',
  'Minister of Public Works {WRK} tests every new bridge by walking across it with a full teacup.',
  'Minister of Health and Education {HEA} sends every cabinet memo back with the spelling corrected in green ink.',
  'Minister of Culture and Sport {CUL} has been trying out for the national {SPORT} team in a false moustache.',
  'Cabinet meetings run long because nobody will tell the {L} the biscuits are stale.',
  '{FIN} and {DEF} have not spoken since an argument about a parking space.',
  'The {L}’s diary for next week includes the entry “find out what a budget is.”',
  'Foreign Minister {FOR} keeps a private league table of foreign leaders’ handshakes.',
  '{INT} keeps a cardboard cut-out of the {L} for practising difficult conversations.',
  'The cabinet group chat is mostly photographs of {CUL}’s cat in small hats.',
  '{HEA} keeps a locked drawer of emergency {DISH}.',
  '{WRK} has named every pothole in {TCAP} and visits the favourites.'
];
const CV_HEAD={
  s:['{D} agent caught planting gossip in the {TN} press','{D} spies caught feeding a scandal to {TN} newspapers','Scandal in {TN} “made in {N}”, investigators say'],
  b:['{D} agent caught photocopying {TN} blueprints','Spy with a camera in a sandwich arrested in {TCAP}','{D} agent found in {TN} archive with a torch and the plans'],
  d:['{D} saboteurs caught diverting {TN} {R} shipments','Missing {R} lorry traced to {D} agents','{TN} customs stop {D} agents “borrowing” a cargo of {R}'],
  c:['{D} counterfeiters caught printing the currency of {TN}','Forged banknotes in {TCAP} traced to {D} agents','{TN} mint identifies {D} forgery ring'],
  r:['{D} agents caught leaking a false report on {TN}’s finances','Ratings scare in {TCAP} traced to {D} agents','{TN} treasury: damaging report “was written in {N}”'],
  m:['{D} agent caught bribing a {TN} minister with a fruit basket','{TN} minister handed a fruit basket by a {D} spy, keeps the pears','{D} envoy’s hamper “contained more than biscuits”, says {TN}'],
  g:['{D} agent caught taking notes outside {TN} ministries','{D} “birdwatcher” in {TCAP} had binoculars on the defence ministry','{TN} sends home {D} agent with a notebook full of its lorries'],
  y:['{TN} blocks cyberattack traced to {N}','{D} cyberattack on {TN} fails, investigators say','{TN} network defenders identify {D} intrusion attempt'],
  v:['{D} envelopes found in the Assembly cloakroom','{D} agents caught leaning on computer delegates','Assembly vote “bought”, say clerks, and {D} agents are named']
};
const CV_RUMOUR={
  c:['Forged notes circulate in {TN}', 'Currency dealers in {TCAP} introduce temporary checks on banknotes.'],
  r:['{TN}’s credit rating cut on a mysterious report','Bond dealers in {TCAP} ask a higher price for its paper, and nobody can say who wrote the report.'],
  m:['Who sent the fruit basket? {TN} minister seen leaving with pears','A large hamper was delivered to a ministry in {TCAP}. Nobody will say who from.'],
  d:['{R} shipments to {TN} vanish overnight','Lorries left on time and arrived empty. Officials are “looking into it”.'],
  b:['Plans missing from {TN} ministry; officials blame the photocopier','The photocopier has declined to comment.']
};

/* the roll: deterministic from the operation itself, so every viewer agrees */
function cvRoll(op){if(op.k==='v')return {ok:op.ok===1,ex:op.ex===1};const r=rng(hash('cov|'+op.id+'|'+op.t+'|'+op.tg+'|'+op.k)),a=r(),b=r();return {ok:a<op.p,ex:b<op.x};}
function cvKey(by,op){return hash(by+'|'+op.id+'|'+op.t).toString(36);}
function cvAn(w){return /^[aeiou]/i.test(String(w||''))?'an':'a';}
function cvSub(t,o){return cap1(String(t).replace(/\b([Aa]) \{D\}/g,(m,a)=>{const w=cvAn(o.D);return (a==='A'?cap1(w):w)+' {D}';}).replace(/\{(TN|TCAP|N|D|R)\}/g,(m,k)=>o[k]==null?'':o[k]));}
function cvVerb(k){return (CV_KINDS[k]||CV_KINDS.s).v;}
/* “caught bribing one of your ministers” when the target is the reader */
function cvVerbYou(k){return {s:'planting a scandal on you',b:'stealing blueprints from you',d:'sabotaging your trade',m:'bribing one of your ministers',c:'counterfeiting your currency',r:'spreading a ratings scare about you',g:'spying on you',y:'attempting a cyberattack on you'}[k]||'spying on you';}
function cvOpCost(k,rv){const c=(CV_KINDS[k]||CV_KINDS.s).cost,o={};for(const r of RES)if(c[r])o[r]=rv?Math.ceil(c[r]/2):c[r];return o;}

/* every operation in this region, from every record we can read, memoised by the records' save times */
let cvMemo={k:'',v:null};
function cvDocs(){const o=[];if(S.nation)o.push([myId(),S.nation]);if(S.mode!=='local'&&S.world)for(const id of Object.keys(S.world))if(id!==S.uid&&S.world[id])o.push([id,S.world[id]]);return o;}
function cvIndex(){
  const docs=cvDocs(),k=REG.id+'#'+docs.map(([id,d])=>id+':'+(d.updatedAt||0)+':'+((d.cov||[]).length)+':'+(((d.cov||[])[0]||{}).id||'')).join('|');
  if(cvMemo.k===k&&cvMemo.v)return cvMemo.v;
  const all=[];
  for(const [id,d] of docs)for(const op of d.cov||[]){
    if(op.rg!==REG.id||op.t<(d.mvAt||0))continue;
    const r=cvRoll(op);all.push({by:id,bn:d.name||'a nation',bd:d.demonym||'foreign',op,ok:r.ok,ex:r.ex,key:cvKey(id,op)});
  }
  all.sort((a,b)=>b.op.t-a.op.t);
  cvMemo={k,v:{all,k}};return cvMemo.v;
}
/* operations by others against my nation */
function cvAgainst(n,days){
  const me=myId(),now=Date.now(),lim=(days||14)*DAY;if(!n)return [];
  return cvIndex().all.filter(e=>e.by!==me&&e.op.tg===me&&now-e.op.t<lim&&e.op.t>(n.founded||0)&&e.op.t>=(n.mvAt||0));
}
/* what still has to land on my record */
function cvPending(n,now){
  if(!n||!n.name||S.mode==='local')return [];
  const done=new Set(n.cvIn||[]);
  return cvAgainst(n,3).filter(e=>e.ok&&!['b','g','v'].includes(e.op.k)&&!done.has(e.key)&&now-e.op.t<CV_LIVE&&e.op.t<=now+6e4);
}
function cvNameOfK(k){return (CV_KINDS[k]||{}).n||'Covert operation';}

/* ── launching ── */
function cvLastOp(n){let t=0;for(const o of (n&&n.cov)||[])if(o.t>t)t=o.t;return t;}
/* when the service can run its next covert operation: a full wait after the last (Sleeper Cells at gold III, the bureau's
   tier III, let a second one wait ready) */
function cvNextAt(n,now){return cvLastOp(n)+buGap(n);}
/* what a launched operation adds (n the record being saved, n0 the one before, op not yet in n.cov): the bureau's tier III
   marks it and returns words for the toast. Nothing before tier III */
function cvOpExtra(n,n0,op,R,x,now,nm){return '';}
function cvRetal(id,n,now){
  if(!n)return null;const me=myId(),tr=new Map(((n.mh)||[]).filter(h=>h.ok&&h.by===id).map(h=>[h.k,h.t]));
  const e=cvIndex().all.find(e=>e.by===id&&e.op.tg===me&&e.op.t>=(n.mvAt||0)&&e.op.t>(n.founded||0)&&((e.ex&&now-e.op.t<CV_RV)||(tr.has(e.key)&&now-tr.get(e.key)<CV_RV)));
  if(!e)return null;const rt=e.ex&&now-e.op.t<CV_RV?e.op.t:tr.get(e.key);
  if((n.cov||[]).some(o=>o.tg===id&&o.t>rt&&o.rg===REG.id))return null;
  return Object.assign({},e,{rt});
}
function cvProtected(x,now){return !x.npc&&(x.n.founded||0)>now-CV_NEW;}
function cvBlock(n,x,k,now){
  if(!n||!n.name)return 'Found your nation first.';
  if(k==='c'&&!pgAvailable(n,'finance',now))return 'Counterfeiting opens after your first signed trade or seven days.';
  if(k==='r'&&!pgAvailable(n,'finance',now))return 'A ratings downgrade opens after your first signed trade or seven days.';
  if((n.founded||0)>now-CV_NEW)return `Your intelligence service is still being set up. Covert operations open 3 days after founding, on ${fmtDate((n.founded||0)+CV_NEW)}.`;
  if(!x||x.me)return 'Choose a target.';
  if(cvProtected(x,now))return `${x.n.name} was founded less than 3 days ago and is protected from covert operations until ${fmtDate((x.n.founded||0)+CV_NEW)}.`;
  const rv=cvRetal(x.id,n,now);
  if(!rv){
    const nx=cvNextAt(n,now);if(now<nx)return `Your service can run one covert operation every ${buGapWords(n)}. The next is possible in ${fmtDur(nx-now)}.`;
    const ht=heatOf(n,x.id,now);if(ht>=HEAT_MAX)return `Too hot: your heat with ${x.n.name} is ${ht}. It cools over the next few days; your service will touch them again below ${HEAT_MAX}.`;
  }
  const ag=agents(n,now);if(ag.r<1)return ag.next?`No agent is ready. The next one is free in ${fmtDur(ag.next)}.`:'Every agent is on home duty. Call one back on the roster.';
  const miss=lacking(cvOpCost(k,!!rv),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
function cvOdds(me,x,k,rv,o){
  o=o||{};const now=o.now||Date.now(),t=x.n,sm=me.s||{},st=t.s||{},P=pol(me),Q=pol(t),K=CV_KINDS[k]||CV_KINDS.s,ps=[],px=[];
  const add=(a,l,v)=>{v=Math.round(v);if(v)a.push([l,v]);};
  const v=(o,key,d)=>typeof o[key]==='number'?o[key]:d;
  add(ps,'Foreign Intelligence Service',P.spyAgency?12:0);
  add(ps,'your science',(v(sm,'sci',50)-50)/5);
  add(ps,'your corruption',(v(sm,'corrupt',35)-40)/10);
  add(ps,'their corruption',(v(st,'corrupt',35)-40)/(k==='m'?2.5:5));
  add(ps,'their Counter-Intelligence Bureau',Q.counterIntel?-15:0);
  add(ps,'their mass surveillance',Q.surveillance?-5:0);add(ps,'their Secret Police',bldSpy(x.id,0));
  add(ps,'their safety',-(v(st,'safety',50)-50)/5);
  if(rv)add(ps,'retaliation',15);
  const ag=o.ag,jn=o.jn;
  if(ag){if(ag.lv>1)add(ps,`${ag.nm}’s experience`,2*(ag.lv-1));if(agFits(ag,k))add(ps,`${ag.nm}, a ${AG_SP[ag.sp][0].toLowerCase()}`,6);if(ag.lv>=3)add(ps,'the masterclass',bb(me,'school','master'));}
  if(k==='s'||k==='c')add(ps,'your forgery lab',2*buLv(me,'forge',now));
  if(k==='s'||k==='c')add(ps,'your master engravers',bb(me,'forge','engr'));if(k==='b'||k==='d')add(ps,'your copy room',bb(me,'forge','copy'));
  let gd=0;if(!x.npc){gd=agRoster(t).filter(g=>g.h).slice(0,3).reduce((s,g)=>s+(g.lv>=3?4:3),0);add(ps,'their agents on home duty',-gd);if(ibMoles(me,x.id,now).length)add(ps,'your double agent in their service',10);}
  if(jn){if(jn.c)add(ps,`help from ${jn.nm}`,8);else add(ps,`${jn.nm}’s agent ${jn.a.nm}`,12+2*(jn.a.lv-1));}
  add(px,'their Counter-Intelligence Bureau',Q.counterIntel?15:0);
  add(px,'their mass surveillance',Q.surveillance?5:0);add(px,'their free press',bldSpy(x.id,1));
  add(px,'their safety',(v(st,'safety',50)-50)/6);
  add(px,'your corruption',(v(sm,'corrupt',35)-40)/5);
  add(px,'Foreign Intelligence Service',P.spyAgency?-8:0);
  add(px,'your science',-(v(sm,'sci',50)-50)/8);
  if(rv)add(px,'retaliation',-10);
  if(!x.npc){add(px,'their agents on home duty',gd);const L=buLv(t,'listen',now);if(L>1)add(px,'their listening post',3*(L-1));add(px,'their codebreakers',bb(t,'listen','code'));}
  if(ag&&ag.lv>1)add(px,`${ag.nm}’s experience`,-(ag.lv-1));
  if((k==='s'||k==='c')&&buLv(me,'forge',now)>=5)add(px,'your forgery lab',-5);
  add(px,'diplomatic cover',-2*buLv(me,'cover',now));add(px,'your attachés',-bb(me,'cover','att'));
  if(jn&&!jn.c)add(px,'a joint operation',-5);
  add(px,'your heat with them',Math.min(20,heatOf(me,x.id,now)/5));
  let p=K.base,xp=30+K.xb;for(const a of ps)p+=a[1];for(const a of px)xp+=a[1];
  return {p:clamp(p,10,90),x:clamp(xp,5,80),ps,px};
}
function cvCabOf(x){return x.npc?defaultCabinet(x.id,0):cabOf(x.n);}
function cvFillCab(t,x,cab){
  const n=x.n;
  return String(t).replace(/\{(FIN|DEF|FOR|INT|WRK|HEA|CUL|L|SPORT|DISH|TCAP)\}/g,(m,k)=>{
    if(k==='L')return n.leader||'leader';if(k==='SPORT')return n.sport||'football';if(k==='DISH')return n.dish||'fish stew';if(k==='TCAP')return n.capital||'the capital';
    const mm=cab[k.toLowerCase()];return mm?mm.nm:'the minister';});
}
function cvPickScandal(x,seed){
  const n=x.n,inb=new Set((n.inbox||[]).map(e=>e.id));let seen=new Set();if(!x.npc)try{seen=seenIds(n);}catch(e){}
  let pool=CV_SCN.filter(id=>!inb.has(id)&&!seen.has(id)&&ISSUE_BY_ID[id]);
  if(!pool.length)pool=CV_SCN.filter(id=>!inb.has(id)&&ISSUE_BY_ID[id]);
  if(!pool.length)pool=CV_SCN.filter(id=>ISSUE_BY_ID[id]);
  return pool.length?pool[hash(seed+':s')%pool.length]:'';
}
function cvTheirBuildings(x,now){
  const o=[];
  if(x.npc){try{for(const c of npcCities(x.id))for(const k of c.b||[])o.push(k);}catch(e){}return o;}
  for(const c of cityList(x.n))for(const b of c.b||[])if(!(b.d>now))o.push(b.k);
  return o;
}
function cvPickBlue(me,x,seed,now){
  const lack=k=>BUILDINGS[k]&&bldStealable(k)&&!bldUnlocked(me,k)&&!nationHas(me,k);
  let c=[...new Set(cvTheirBuildings(x,now))].filter(lack);
  if(!c.length&&x.npc)c=Object.keys(BUILDINGS).filter(k=>lack(k)&&!BUILDINGS[k].w);
  c.sort();return c.length?c[hash(seed+':b')%c.length]:'';
}
function cvPickDeal(x,seed){
  if(x.npc)return {r:RES[hash(seed+':r')%4],a:6,pn:''};
  const me=myId();let ds=[];try{ds=dealsOf(x.id).filter(d=>!d.sus&&d.a!==me&&d.b!==me);}catch(e){}
  if(ds.length){const d=ds[hash(seed+':d')%ds.length],inc=d.a===x.id?d.bg:d.ag;return {r:inc[0],a:clamp(Math.round(inc[1])/2,1,20),pn:String(nameOf(d.a===x.id?d.b:d.a)).slice(0,40)};}
  let rt={};try{rt=stockRates(x.n);}catch(e){}
  const r=RES.slice().sort((a,b)=>(rt[b]||0)-(rt[a]||0))[0];
  return {r,a:clamp(Math.round(rt[r]||0)/2,2,15),pn:''};
}
function cvPickBribe(x,seed,now){
  const cab=cvCabOf(x),m=PF_KEYS[hash(seed+':m')%PF_KEYS.length],gs=cvFillCab(CV_GOSSIP[hash(seed+':g')%CV_GOSSIP.length],x,cab).slice(0,200);
  let st=null;
  if(x.npc){try{const E=economy(),i=E.T.byId[x.id];if(i!==undefined)st=RES.map(r=>Math.max(0,Math.round(E.sup[r][i]-E.dem[r][i])));}catch(e){}}
  else{try{const s=stockNow(x.n,now);st=RES.map(r=>Math.floor(s[r]||0));}catch(e){}}
  const o={m,mn:cab[m]?String(cab[m].nm).slice(0,40):'',gs};if(st)o.st=st;if(x.npc)o.sd=1;return o;
}
/* the record keeps 16 operations, plus unspent stolen plans; gossip and stockpiles older than 72 hours are dropped */
function cvTrim(list,now){
  const keep=list.slice(0,CV_KEEP);
  for(const o of list.slice(CV_KEEP))if(o.k==='b'&&o.b&&!o.u&&now-o.t<CV_BP_MAX&&keep.length<CV_MAX)keep.push(o);
  return keep.map(o=>now-o.t>CV_LIVE&&(o.gs||o.st)?(({gs,st,...r})=>r)(o):o);
}
function cvBump(n,k,now){if(!n.tly||typeof n.tly!=='object')return;n.tlf=n.tlf||{};if(Object.keys(n.tly).length>=TALLY_MAX&&!(k in n.tly))return;n.tly[k]=(n.tly[k]||0)+1;if(!n.tlf[k])n.tlf[k]=now;}
function cvLaunch(){
  const now=Date.now(),n0=S.nation,k=CV_KINDS[S.cvK]&&S.cvK!=='v'?S.cvK:'s',x=S.cvTg?findNation(S.cvTg):null;
  const why=cvBlock(n0,x,k,now);if(why){S.cvMsg=why;render();return;}
  const n=clone(n0),ag=agPick(n,k,now);if(!ag){S.cvMsg='No agent is ready.';render();return;}
  const jn=ibJoint(n0,x,k,now),rv=cvRetal(x.id,n0,now),od=cvOdds(n0,x,k,!!rv,{ag,jn,now}),cost=cvOpCost(k,!!rv),st=stockNow(n0,now);
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  const id=(now.toString(36)+(hash((n.seed||'1')+':cv:'+now)%1296).toString(36)).slice(0,14),seed=id+':'+x.id;
  const op={id,k,tg:x.id,tn:String(x.n.name||'').slice(0,40),t:now,rg:REG.id,p:od.p/100,x:od.x/100,ai:ag.i};if(ag.g)op.ag=ag.g;
  if(rv)op.rv=1;
  if(jn){op.jn=jn.id;if(jn.c)op.jc=1;else{op.ja=jn.a.i;if(jn.a.g)op.jg=jn.a.g;}}
  if(k==='s')op.is=cvPickScandal(x,seed);
  if(k==='b')op.b=cvPickBlue(n0,x,seed,now);
  if(k==='d')Object.assign(op,cvPickDeal(x,seed));
  if(k==='m')Object.assign(op,cvPickBribe(x,seed,now));
  /* a double agent: the target knew it was coming. The operation fails, and the agent defects */
  const bt=ibTurned(ag,x.id,now);
  if(bt){op.dbl=1;op.p=0.1;op.x=0.8;for(let i=0;i<60&&cvRoll(op).ok;i++)op.id=(id.slice(0,12)+i.toString(36)).slice(0,14);}
  const R=cvRoll(op),nm=ag.nm;
  if(bt)agReplace(n,ag,now);else{ag.r=now+agRestMs(n);agGain(n,ag,R.ok);agPut(n,ag,now);}
  if(R.ok&&k==='b'){applyEffects(n,{sci:1.5});if(!op.b)n.stock.goods=stockLimit(n,'goods',(n.stock.goods||0)+12);}
  if(R.ok&&k==='d'){const g=Math.max(1,Math.floor(op.a/2));n.stock[op.r]=stockLimit(n,op.r,(n.stock[op.r]||0)+g);op.gn=g;}
  if(R.ok&&k==='g')ibGather(n,x,now);
  /* a success reads the target's classified topics that go with the operation (the nation page, n.vl) */
  let clsW='';if(R.ok&&CLS_OPS[k]){const hit=clsOf(x.n).filter(q=>CLS_OPS[k].includes(q));clsRead(n,x.id,hit,now);if(hit.length)clsW=` Your agents read their classified ${list(hit.map(q=>CLS_BY[q].n.toLowerCase()))}: open to you for 7 days.`;}
  if(R.ok&&k==='m')ibFileSet(n,x.id,{...(op.st?{s:{v:op.st.slice(),t:now,...(op.sd?{sd:1}:{})}}:{}),c:Object.assign({},ibFile(n,x.id).c||{},{gs:op.gs||'',mn:op.mn||'',pm:op.m,gt:now,t:now})},now);
  if(R.ex){
    const al=sameAlliance(myId(),x.id),gw={...(n.gw||{})};op.gw=Math.round((k==='g'?3:jn?5:al?12:8)*buGwK(n));
    gw[x.id]=clamp((gw[x.id]||0)-op.gw,-GW_MAX,GW_MAX);
    if(k!=='g')for(const y of allNations())if(!y.me&&y.id!==x.id)gw[y.id]=clamp((gw[y.id]||0)-1,-GW_MAX,GW_MAX);
    n.gw=gw;applyEffects(n,{happy:-1});n.cvEx=(n.cvEx||[]).concat(now).slice(-30);
  }
  const xw=bt?'':cvOpExtra(n,n0,op,R,x,now,nm);
  n.cov=cvTrim([op].concat(n.cov||[]),now);
  cvBump(n,'cov',now);cvBump(n,'cov:'+k,now);if(jn)cvBump(n,'cov:joint',now);if(R.ex)cvBump(n,'cov:ex',now);else if(R.ok){cvBump(n,'cov:clean',now);if(k==='c')cvBump(n,'cov:cclean',now);}
  commit(n);S.cvShow=op.id;S.ibFresh=op.id;S.cvOpen=null;S.cvMsg='';render();setTimeout(()=>{if(S.ibFresh===op.id)S.ibFresh=null;},1500);
  toast(bt?`${cvNameOfK(k)} against ${x.n.name}: betrayed. ${nm} was working for them.`:`${cvNameOfK(k)} against ${x.n.name}: ${R.ok?'success':'it failed'}${R.ex?`, and ${nm} was recognised`:', and nobody knows it was you'}.${clsW}${ag.up?` ${nm} reached level ${ag.up}.`:''}${xw}`);
  const r=document.getElementById('cv-result');if(r&&r.scrollIntoView)try{r.scrollIntoView({block:'nearest'});}catch(e){}
}

/* ── the target's side: effects land once, recorded in its own record ── */
function cvApply(n,old,now){
  const out=[];if(!n||n.npc||!n.name)return out;
  if((old&&old.reg&&n.reg&&n.reg!==old.reg)||(n.reg&&n.reg!==REG.id))return out;
  const pend=cvPending(n,now);if(!pend.length)return out;
  n.cvIn=(n.cvIn||[]).slice();
  for(const e of pend){
    const op=e.op,who=e.ex?e.bn:'';
    if(op.k==='s'&&CV_SCN_SET.has(op.is)&&ISSUE_BY_ID[op.is]){
      const v=syncInbox(n,now);if(v!==n){n.inbox=v.inbox.slice();n.issueClock=v.issueClock;n.issueSeq=v.issueSeq;n.chain=v.chain;}
      n.inbox=(n.inbox||[]).slice();
      let placed=n.inbox.some(x=>x.id===op.is);
      if(!placed){
        /* a full desk gives up an ordinary edict for it; one holding more than it has room for (a membership that
           ended) still gives up only one, so nothing else is lost */
        if(deskN(n.inbox)<edictCapAt(now)){n.inbox.push({id:op.is,at:now});placed=true;}
        else{const i=n.inbox.findIndex(x=>!x.ch&&!x.sh&&!x.ws&&!x.nu&&!x.mc&&x.id!=='mc-pre'&&!/^rs[lx-]/.test(x.id)&&!CV_SCN_SET.has(x.id));if(i>=0){n.inbox.splice(i,1);n.inbox.push({id:op.is,at:now});placed=true;}}
      }
      const tt=ISSUE_BY_ID[op.is].t;
      if(placed)out.push(who?`Agents of ${who} have planted a scandal, “${tt}”. It is on your desk.`:`An anonymous source has leaked a scandal, “${tt}”. It is on your desk.`);
    }else if(op.k==='m'&&PF[op.m]){
      n.cab=n.cab||clone(cabOf(n));const m=n.cab[op.m];
      if(m){const b=m.lo;setLoyalty(m,m.lo-CV_LOY);out.push(`${who?`${cap1(cvAn(e.bd))} ${e.bd} agent`:'Someone'} has been sending fruit baskets to ${PF[op.m][2]} ${m.nm}. Their loyalty fell from ${b} to ${m.lo}.`);}
    }else if(op.k==='r'){
      if(now-op.t<DAY)out.push(`${who?`Agents of ${who}`:'Someone'} leaked a damaging report on your finances: your credit rating is a notch lower until ${awayWhen(op.t+DAY)}, and new import quotes cost you ${cuDgPct(n)}% more. Counter-Intelligence halves it; incidents do not stack.`);
    }else if(op.k==='c'){
      if(now-op.t<DAY)out.push(`${who?`Counterfeiters from ${who}`:'Unknown counterfeiters'} circulated forged notes. New import quotes carry a ${cuCfPct(n)}% verification premium until ${awayWhen(op.t+DAY)}. Counter-Intelligence and a Central Bank each halve the effect; incidents do not stack.`);
    }else if(op.k==='d'&&RES.includes(op.r)&&n.stock){
      const have=num0(n.stock[op.r]),lose=Math.min(have,clamp(num0(op.a),0,30));
      n.stock={...n.stock,[op.r]:Math.round((have-lose)*100)/100};n.stockAt=now;
      out.push(`${who?`Saboteurs from ${who}`:'Persons unknown'} diverted your ${resName(op.r)} shipments${op.pn?` from ${op.pn}`:''} for 12 hours: ${fmtAmt(lose)} ${resName(op.r)} lost.`);
    }
    n.cvIn.push(e.key);
  }
  n.cvIn=cvInTrim(n.cvIn,now);
  return out;
}
/* the applied incidents worth remembering: the last CV_IN_MIN, and every one whose operation could still be applied
   (CV_LIVE, with a day to spare for clocks). Only the last 60 were once kept, so past 60 incidents in three days the
   older ones counted as new again, and landed again at every commit */
function cvInTrim(keys,now){
  const me=myId(),live=new Set();
  try{for(const e of cvIndex().all)if(e.op.tg===me&&now-e.op.t<CV_LIVE+DAY)live.add(e.key);}catch(e){}
  return keys.filter((k,i)=>i>=keys.length-CV_IN_MIN||live.has(k)).slice(-CV_IN_MAX);
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const out=cvApply(n,old,now);
  /* a scandal dismissed unanswered is reported as “No comment” */
  if(old&&Array.isArray(old.answered)){
    const was=new Set(old.answered.map(a=>a.t+'|'+a.id));
    for(const a of n.answered||[])if(a.o===-1&&CV_SCN_SET.has(a.id)&&!was.has(a.t+'|'+a.id)&&now-a.t<6e4){applyEffects(n,{happy:-CV_DISMISS});out.push('“No comment” is on every front page. Dismissing the scandal cost a little happiness.');}
  }
  /* agents captured on military missions count towards a nation's spying record */
  if(old&&Array.isArray(n.intel)){
    const was=new Set((old.intel||[]).map(r=>r.t+'|'+r.tg));
    for(const r of n.intel)if(r.k==='caught'&&!was.has(r.t+'|'+r.tg))n.cvEx=(n.cvEx||[]).concat(r.t).slice(-30);
  }
  /* a stolen blueprint is spent once the building is started (twice, with the Plan Room at gold III) */
  if(Array.isArray(n.cov)&&n.cov.some(o=>o.k==='b'&&o.b&&!o.u)){
    const uses=cvBpUses(n);
    n.cov=n.cov.map(o=>o.k==='b'&&o.b&&!o.u&&cvBpBuilt(n,o)>=uses&&cvRoll(o).ok?{...o,u:1}:o);
  }
  return out;
});
/* how long stolen plans stay usable, and how many buildings each makes: 7 days and one, more with the Plan Room (the
   bureau's tier III) */
function cvBpMs(n){return CV_BP;}
function cvBpUses(n){return 1;}
/* the buildings of a stolen plan's kind started since it was stolen */
function cvBpBuilt(n,o){let c=0;for(const cc of cityList(n))for(const b of cc.b||[])if(b.k===o.b&&(b.s||0)>=o.t)c++;return c;}
/* building plans stolen within the last 7 days count as unlocked, once */
function cvBlueOk(n,key){
  if(!n||!Array.isArray(n.cov))return false;const now=Date.now(),bp=cvBpMs(n);
  return n.cov.some(o=>o.k==='b'&&o.b===key&&!o.u&&o.rg===REG.id&&now-o.t<bp&&o.t>=(n.mvAt||0)&&cvRoll(o).ok);
}
function cvBlueprints(n,now){const bp=cvBpMs(n);return ((n&&n.cov)||[]).filter(o=>o.k==='b'&&o.b&&BUILDINGS[o.b]&&!o.u&&o.rg===REG.id&&now-o.t<bp&&o.t>=(n.mvAt||0)&&cvRoll(o).ok);}

/* saved fields: n.cov (own operations), n.cvIn (incidents already applied), n.cvEx (times caught) */
NORM_HOOKS.push((n,d)=>{
  const num=v=>typeof v==='number'&&isFinite(v),str=(v,m)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').slice(0,m):'',idOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
  if(Array.isArray(d.cov)){
    const out=[];
    for(const o of d.cov.slice(0,CV_MAX)){
      if(!o||typeof o!=='object'||!CV_KINDS[o.k]||typeof o.id!=='string'||!/^[a-z0-9]{1,16}$/.test(o.id)||!idOk(o.tg)||!num(o.t)||typeof o.rg!=='string'||!REG_BY_ID[o.rg]||!num(o.p)||!num(o.x))continue;
      const r={id:o.id,k:o.k,tg:o.tg,tn:str(o.tn,40),t:o.t,rg:o.rg,p:clamp(o.p,0.1,0.9),x:clamp(o.x,0.05,0.8)};
      if(o.rv===1)r.rv=1;if(o.u===1)r.u=1;if(num(o.gw))r.gw=clamp(Math.round(o.gw),0,20);
      if(Number.isInteger(o.ai)&&o.ai>=0&&o.ai<12)r.ai=o.ai;if(Number.isInteger(o.ag)&&o.ag>0)r.ag=Math.min(o.ag,9999);
      if(idOk(o.jn)){r.jn=o.jn;if(o.jc===1)r.jc=1;else if(Number.isInteger(o.ja)&&o.ja>=0&&o.ja<12){r.ja=o.ja;if(Number.isInteger(o.jg)&&o.jg>0)r.jg=Math.min(o.jg,9999);}}
      if(o.dbl===1){r.dbl=1;r.p=0.1;r.x=0.8;}
      if(num(o.rs)&&o.rs>=o.t)r.rs=o.rs;
      /* the bureau's tier III: im an exposed agent sent straight home (Diplomatic Immunity), au a gold bar skimmed
         (Gilders), fr an operation paid for by the Front Companies */
      if(o.im===1)r.im=1;if(o.au===1)r.au=1;if(o.fr===1)r.fr=1;
      if(o.k==='v'){r.ok=o.ok===1?1:0;r.ex=o.ex===1?1:0;r.sd=o.sd===-1?-1:1;r.np=Array.isArray(o.np)?o.np.filter(idOk).slice(0,3):[];r.rt=str(o.rt,60);}
      if(o.k==='s'&&CV_SCN_SET.has(o.is))r.is=o.is;
      if(o.k==='b')r.b=typeof o.b==='string'&&BUILDINGS[o.b]?o.b:'';
      if(o.k==='d'&&RES.includes(o.r)){r.r=o.r;r.a=clamp(num(o.a)?o.a:0,0,30);r.pn=str(o.pn,40);if(num(o.gn))r.gn=clamp(Math.round(o.gn),0,15);}
      if(o.k==='m'&&PF[o.m]){r.m=o.m;r.mn=str(o.mn,40);r.gs=str(o.gs,200);if(Array.isArray(o.st)&&o.st.length===RES.length&&o.st.every(num))r.st=o.st.map(v=>clamp(Math.round(v),0,1e4));if(o.sd===1)r.sd=1;}
      out.push(r);
    }
    if(out.length)n.cov=out;
  }
  if(Array.isArray(d.cvIn)){const a=d.cvIn.filter(k=>typeof k==='string'&&/^[a-z0-9]{1,12}$/.test(k)).slice(-CV_IN_MAX);if(a.length)n.cvIn=a;}
  if(Array.isArray(d.cvEx)){const a=d.cvEx.filter(t=>num(t)&&t>0).slice(-30);if(a.length)n.cvEx=a;}
});

/* ── reports and descriptions ── */
function cvReport(op,mine){
  const r=cvRoll(op),K=CV_KINDS[op.k]||CV_KINDS.s,tn=esc(op.tn),x=op.k==='v'?null:findNation(op.tg),npc=NPC_SET.has(op.tg),me=S.nation;
  const anm=Number.isInteger(op.ai)?agNameAt(me,op.ai,op.ag|0):'';
  let body='';
  if(op.dbl)body=`<p class="ib-betray">${tn} knew you were coming. ${anm?`Agent ${esc(anm)}`:'Your agent'} had been working for them since they caught ${anm?'the agent':'it'} on an earlier operation, and walked your service into a trap. ${anm?esc(anm):'The agent'} has defected; a new recruit takes the desk.</p>`;
  else if(op.k==='s'){const is=ISSUE_BY_ID[op.is];
    body=r.ok?`<p>Your agents leaked a story to the newspapers in ${esc(x?x.n.capital:'their capital')}: <b>“${esc(is?is.t:'a scandal')}”</b>.${npc?' Computer-run nations shrug off scandals, but the newspapers do not, and the Dispatch will run it.':` It is now on ${tn}’s desk as an edict, and every answer costs them something.`}</p>`
      :`<p>No newspaper in ${esc(x?x.n.capital:'their capital')} would print the story. Your agent left the photographs on a bus.</p>`;}
  else if(op.k==='b'){const B=BUILDINGS[op.b];
    body=r.ok?(B?`<p>Your agent photographed the plans for the ${esc(B.n)}. Science rose by 1.5, and you may build one ${esc(B.n)} within 7 days of the theft, even though it is still locked for you.${op.u?' You have used the plans.':''}</p>`:`<p>Your agent photographed everything in ${tn}’s archive and found nothing you do not already have. The photocopies sold for 12 goods, and science rose by 1.5.</p>`)
      :`<p>Your agent reached the archive and photocopied a canteen menu by mistake.</p>`;}
  else if(op.k==='d'){const rn=resName(op.r||'goods');
    body=r.ok?(npc?`<p>Your agents diverted a cargo of ${rn} bound for ${tn}. ${op.gn||0} ${rn} ended up in your warehouses.</p>`:`<p>Your agents diverted ${tn}’s ${rn} shipments${op.pn?` from ${esc(op.pn)}`:''} for 12 hours: they lose ${fmtAmt(op.a||0)} ${rn}, and ${op.gn||0} ${rn} ended up in your warehouses.</p>`)
      :`<p>The lorry your agents tried to divert turned out to be full of customs officers.</p>`;}
  else if(op.k==='r')body=r.ok?`<p>A report from your agents ran in the financial press: ${tn}’s credit rating is a notch lower until ${esc(awayWhen(op.t+DAY))}. Their new import quotes cost ${x?cuDgPct(x.n):3}% more, and the next daily rating counts their monetary credibility lower. Other incidents cannot deepen it.</p>`
      :`<p>The financial columnist your agents lunched with turned out to work for ${tn}’s treasury.</p>`;
  else if(op.k==='c'){const active=x&&cuCounterfeit(x.id,x.n,Date.now());
    body=r.ok?`<p>Your agents circulated forged ${esc(x?cuOf(x.n).pl:'banknotes')} in ${tn}. Until ${esc(awayWhen(op.t+DAY))}, new import quotes carry a verification premium of ${active?Math.round(active.risk*1000)/10:x?cuCfPct(x.n):4}%. Counter-Intelligence and a Central Bank each halve the premium, and daily monetary credibility loses at most 8 points (less with those defences) while the incident is active. Other incidents cannot increase the penalty. Signed deals and stockpiles are unaffected.${Date.now()>=op.t+DAY?' This incident has expired.':''}</p>`:`<p>Your agents printed the wrong watermark. The forged notes never entered circulation.</p>`;}
  else if(op.k==='g')body=r.ok?`<p>Your agent spent a quiet day in ${esc(x?x.n.capital:'their capital')} with a notebook. Their army, stockpile, trade, cabinet and building sites are in your file on ${tn}.</p>${mine?`<p><button type="button" class="linkish small" data-act="ib-file" data-id="${esc(op.tg)}">Open the file</button></p>`:''}`
      :`<p>Your agent spent the day watching the wrong ministry. It turned out to be a launderette.</p>`;
  else if(op.k==='v'){const nm=(op.np||[]).map(id=>nameOf(id));
    body=r.ok&&nm.length?`<p>Envelopes changed hands in the cloakroom. ${esc(list(nm))} will vote ${op.sd>0?'for':'against'} “${esc(op.rt||'the resolution')}”.</p>`:`<p>The computer delegates took the envelopes, said thank you, and will vote exactly as they always meant to.</p>`;}
  else{const cab=PF[op.m];
    body=r.ok?`<p>${esc(op.mn||'A minister')}, ${esc(cab?cab[2]:'a minister')} of ${tn}, accepted a fruit basket and talked.${npc?'':` Their loyalty has fallen by ${CV_LOY}.`}</p>${op.gs?`<p class="cv-gossip">“${esc(op.gs)}”</p>`:''}${op.st?`<p class="lbl" style="margin-top:12px">${op.sd?'Their spare output, a day':'Their stockpile'}, on ${fmtDate(op.t)}</p><dl class="mp-dl">${RES.map((q,i)=>`<div><dt>${RES_INFO[q][0]}</dt><dd>${op.st[i]}</dd></div>`).join('')}</dl>`:''}`
      :`<p>${esc(op.mn||'The minister')} returned the fruit basket with a polite note and a pear missing.</p>`;}
  const held=mine&&anm&&!op.dbl&&r.ex?` ${esc(anm)} is held there for now.`:'';
  const exp=r.ex?`<p class="hint" style="margin-top:10px">${mine?(op.k==='v'?`Your agents were seen. Every nation here thinks a little less of you: 3 goodwill each.${held}`:`Your agent was recognised. ${tn} knows who did it, the story is public, and it cost you ${op.gw||8} goodwill with ${tn}${op.k==='g'?'':' and 1 with every other nation here'}.${npc?'':` ${tn} may retaliate within 48 hours.`}${held}`):'The agent was recognised, and the story is public.'}</p>`:(mine?'<p class="hint" style="margin-top:10px">Nobody knows it was you.</p>':'');
  let by='';
  if(mine&&anm){const sp=agSpAt(me,op.ai,op.ag|0);by=`<p class="ib-by sp-${sp}">${agIcon(sp)}<span>Agent <b>${esc(anm)}</b>, ${esc(AG_SP[sp][0].toLowerCase())}${op.jn?(op.jc?`, with help from ${esc(nameOf(op.jn))}`:`, with ${esc(nameOf(op.jn))}’s agent ${esc(agNameAt(ibRec(op.jn),op.ja|0,op.jg|0))}`):''}</span></p>`;}
  const stamp=op.dbl?'Betrayed':r.ok?(r.ex?'Exposed':'Clean'):(r.ex?'Burned':'Failed'),tone=op.dbl||(!r.ok&&r.ex)?'bad':r.ex?'warn':r.ok?'good':'meh';
  const head=op.dbl?'Betrayed':r.ok?(r.ex?'Success, but exposed':'Success'):(r.ex?'Failed and exposed':'Failed quietly');
  const flag=x&&x.n&&x.n.flag?`<span class="ib-clip" aria-hidden="true">${flagSVG(x.n.flag,'')}</span>`:'';
  return `<div class="report ib-case ib-t-${tone} ${r.ex?'k-caught':r.ok?'k-master':''}${mine&&S.ibFresh===op.id?' ib-new':''}">${flag}<p class="ib-stamp" aria-hidden="true"><b>${stamp}</b><span>Bureau of Intelligence</span></p><p class="report-roll">${esc(K.n)} · ${tn} · ${Math.round(op.p*100)}% to succeed · ${Math.round(op.x*100)}% to be exposed${op.rv?' · retaliation':''}${op.jn?' · joint':''}</p><h3 class="report-h">${head}</h3>${by}${body}${exp}</div>`;
}
function cvChips(r){return `<span class="chip ${r.ok?'ok':''}">${r.ok?'Success':'Failed'}</span><span class="chip ${r.ex?'war':''}">${r.ex?'Exposed':'Undetected'}</span>`;}
function cvIncidentText(e){
  const op=e.op,who=e.ex?e.bn:'',rn=resName(op.r||'goods');
  if(op.k==='y')return `Your network defenders blocked a cyberattack from ${who||'an unknown source'}. No systems were compromised.`;
  if(op.k==='s'){const is=ISSUE_BY_ID[op.is],tt=is?is.t:'a scandal';return e.ok?(who?`Agents of ${who} planted a scandal, “${tt}”, on your desk.`:`An anonymous source leaked a scandal, “${tt}”, to your press.`):`Agents of ${who} tried to plant a scandal in your press and were caught.`;}
  if(op.k==='b')return e.ok?(who?`${who} stole the plans for your ${BUILDINGS[op.b]?BUILDINGS[op.b].n:'newest buildings'}.`:`Someone photographed the plans in your archive.`):`Agents of ${who} were caught in your archive with a camera.`;
  if(op.k==='c')return e.ok?`${who?`Counterfeiters from ${who}`:'Unknown counterfeiters'} circulated forged notes. Import verification checks last until ${awayWhen(op.t+DAY)}; Counter-Intelligence halves their effect.`:`Agents of ${who} were caught with counterfeit printing plates.`;
  if(op.k==='r')return e.ok?`${who?`Agents of ${who}`:'Someone'} leaked a damaging report on your finances: your credit rating is a notch lower until ${awayWhen(op.t+DAY)}.`:`Agents of ${who} were caught writing a false report on your finances.`;
  if(op.k==='g')return who?`${cap1(cvAn(e.bd))} ${e.bd} agent was caught taking notes outside your ministries.`:'Someone has been asking questions about you.';
  if(op.k==='d')return e.ok?(who?`Saboteurs from ${who} diverted your ${rn} shipments for 12 hours.`:`Your ${rn} shipments went missing for 12 hours.`):`Saboteurs from ${who} were caught trying to divert your ${rn} shipments.`;
  return e.ok?(who?`${cap1(cvAn(e.bd))} ${e.bd} agent bribed ${PF[op.m]?PF[op.m][2]:'a minister'} ${op.mn||''} with a fruit basket.`:`Someone sent ${PF[op.m]?PF[op.m][2]:'a minister'} ${op.mn||''} a fruit basket, and they talked.`):`${cap1(cvAn(e.bd))} ${e.bd} agent was caught offering ${PF[op.m]?PF[op.m][2]:'a minister'} ${op.mn||''} a fruit basket.`;
}
/* a nation's spying record: captures and exposures in the last 30 days */
function cvCaught(n,now){
  if(!n)return 0;const lim=now-30*DAY;
  const a=(n.cvEx||[]).filter(t=>t>lim).length,b=(n.log||[]).filter(l=>l.k==='caught'&&l.t>lim).length;
  return Math.max(a,b);
}

/* ── the Intelligence page ── */
function cvTargetsOf(now){
  const xs=allNations().filter(x=>!x.me);
  return xs.filter(x=>!x.npc).sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name))).concat(xs.filter(x=>x.npc));
}
function cvMineSection(now){
  const ops=(S.nation.cov||[]).slice(0,12);if(!ops.length)return '';
  return `<section class="dip-sec"><h2 class="h2">Your operations</h2><ul class="reps">${ops.map(o=>{const r=cvRoll(o),on=S.cvOpen===o.id;
    return `<li class="rep rep-x${on?' on':''}"><button class="rep-btn" data-act="cv-rep" data-id="${esc(o.id)}" aria-expanded="${on}"><span class="rep-t">${rel(o.t)}</span><span><b>${esc(cvNameOfK(o.k))}</b> · ${esc(o.tn)}</span>${cvChips(r)}<span class="rep-more">${on?'Close':'Read'}</span></button>${on?`<div class="rep-full">${cvReport(o,true)}</div>`:''}</li>`;}).join('')}</ul></section>`;
}
function cvRegionSection(now){
  const ex=cvIndex().all.filter(e=>e.ex&&now-e.op.t<7*DAY).slice(0,6);if(!ex.length)return '';
  const me=myId();
  return `<section class="dip-sec"><h2 class="h2">Caught in the act</h2><ul class="reps">${ex.map(e=>`<li class="rep"><span class="rep-t">${rel(e.op.t)}</span><span class="cv-inc-x">${nationLink(e.by,e.bn,e.by===me)} was caught ${e.op.tg===me?esc(cvVerbYou(e.op.k)):esc(cvVerb(e.op.k))+' '+(e.op.tg==='@asm'?esc(e.op.tn):nationLink(e.op.tg,findNation(e.op.tg)?findNation(e.op.tg).n.name:e.op.tn,false))}${e.ok?'':', and failed'}.</span></li>`).join('')}</ul></section>`;
}
/*@lazy-page pages*/
function cvView(now){
  const n=S.nation;now=now||Date.now();
  if(!n)return `<header class="vh"><p class="eyebrow">Bureau of Intelligence</p><h1>Intelligence</h1><p>Found a nation first.</p></header>`;
  const bp=cvBlueprints(n,now),t=IB_TABS.some(x=>x[0]===S.ibTab)?S.ibTab:'ops',def=ibCaptives(n,now).filter(c=>c.open).length+ibChatter(n,now).length;
  const body=t==='files'?ibFilesTab(n,now):t==='def'?ibDefTab(n,now):t==='rec'?ibRecTab(n,now):ibOpsTab(n,now);
  return `<header class="vh"><p class="eyebrow">Bureau of Intelligence</p><h1>Intelligence</h1><p>Your agents read rivals’ armies, make trouble and keep files. Every operation can succeed or fail, and can be exposed either way; heat builds with each one against the same nation.</p></header>
  ${c3Strip(n,now)}${bp.length?`<div class="info cv-bp" style="margin-bottom:22px">Stolen plans: you may build ${list(bp.map(o=>{const l=Math.max(1,cvBpUses(n)-cvBpBuilt(n,o));return (l===1?'one ':'two ')+esc(BUILDINGS[o.b].n)+' until '+fmtDate(o.t+cvBpMs(n));}))}, even though ${bp.length===1?'it is':'they are'} still locked. <button class="linkish small" data-act="go" data-v="cities">Open Cities</button></div>`:''}
  ${ibRosterHTML(n,now)}${ibBureauHTML(n,now)}${ibTabsHTML(t,{def})}<div class="ib-panel" id="ib-panel" role="tabpanel" aria-labelledby="ib-tab-${t}">${body}</div>`;
}
VIEWS_EXT.intel=now=>cvView(now);

/* the issue desk: scandals are labelled, and dismissing one has a small price */
function cvIssueTag(x){
  if(!x||!CV_SCN_SET.has(x.id))return '';
  let e=null;try{e=cvAgainst(S.nation,4).find(e=>e.op.k==='s'&&e.op.is===x.id&&e.ok);}catch(err){}
  return ' · Scandal'+(e?(e.ex?' planted by '+esc(e.bn):' · source unknown'):'');
}
function cvDismissHint(id){return CV_SCN_SET.has(id)?`A veto on a scandal is reported as “No comment”: happiness falls by ${CV_DISMISS}.`:'A veto leaves your nation unchanged.';}

/* ── bell, happenings, nation pages, the Dispatch ── */
NOTIF_SOURCES.push((n,now)=>{
  const out=[],me=myId(),lim=now-14*DAY;
  for(const o of n.cov||[]){if(o.t<lim)continue;const r=cvRoll(o);out.push({t:o.t,k:'cov',kl:'Intelligence',txt:`${cvNameOfK(o.k)} against ${o.tn}: ${r.ok?'success':'failed'}${r.ex?', and your agent was exposed':', undetected'}.`,go:'intel'});}
  for(const e of cvAgainst(n,14))if((e.ok&&e.op.k!=='g')||e.ex)out.push({t:e.op.t,k:'cov',kl:'Intelligence',txt:cvIncidentText(e),go:'intel'});
  for(const e of cvIndex().all)if(e.ex&&e.by!==me&&e.op.tg!==me&&now-e.op.t<3*DAY&&e.op.t>(n.founded||0))out.push({t:e.op.t,k:'cov',kl:'Intelligence',txt:`${e.bn} was caught ${cvVerb(e.op.k)} ${e.op.tn}.`,go:'intel'});
  return out;
});
HAP_SOURCES.push((x,now)=>{
  const out=[];
  for(const o of x.n.cov||[]){if(o.rg!==REG.id)continue;const r=cvRoll(o);if(!r.ex)continue;const y=findNation(o.tg);
    out.push({t:o.t,txt:`${nationLink(x.id,x.n.name,x.me)} was caught ${esc(cvVerb(o.k))} ${y?nationLink(y.id,y.n.name,y.me):esc(o.tn)}${r.ok?'':', and failed'}.`});}
  return out;
});
vsAdd('cv',(x,now)=>{
  if(!x||!x.n||x.me)return '';const n=S.nation;
  const pr=cvProtected(x,now),rv=n?cvRetal(x.id,n,now):null,c=x.npc?cvIndex().all.filter(e=>e.by===x.id&&e.ex&&now-e.op.t<30*DAY).length:cvCaught(x.n,now);
  const btn=(n&&!pr?`<button class="btn ghost" data-act="cv-go" data-id="${esc(x.id)}">${rv?'Retaliate…':'Plan a covert operation'}</button>`:'')+(n&&n.ifl&&n.ifl[x.id]?`<button class="btn ghost" data-act="ib-file" data-id="${esc(x.id)}">Open your file</button>`:'');
  const sub=x.npc&&c?`${esc(x.n.name)} has been caught spying ${c} ${c===1?'time':'times'} in the last 30 days.`:x.npc?'Computer-run nations do not usually run covert operations, but their scandals still make the papers.':pr?`New nations are protected from covert operations for 3 days, until ${fmtDate((x.n.founded||0)+CV_NEW)}.`:rv?`${esc(x.n.name)} was caught ${esc(cvVerbYou(rv.op.k))}: you have a right to retaliate until ${fmtTime(rv.rt+CV_RV)}.`:'Covert operations: scandals, blueprints, sabotage and bribes.';
  return `<section class="mu-visit cv-visit"><div class="mu-sc-h"><div><p class="eyebrow">Intelligence file</p>${x.npc&&!c?'':`<p class="mu-visit-n">Caught spying: ${c} ${c===1?'time':'times'} in the last 30 days</p>`}<p class="hint">${sub}</p></div>${btn}</div></section>`;
});
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[];
  for(const e of cvIndex().all){
    const op=e.op;if(op.t<ctx.from||op.t>=ctx.to)continue;
    const y=findNation(op.tg),tn=y?y.n.name:op.tn,tcap=y?y.n.capital:'the capital',h=hash(op.id+'|news');
    const v={TN:tn,TCAP:tcap,N:e.bn,D:e.bd,R:resName(op.r||'goods')};
    if(e.ex){
      const hs=CV_HEAD[op.k],hd=cvSub(hs[h%hs.length],v);
      const res=e.ok?{s:'The story ran anyway.',b:'The plans were already on their way home.',d:'The shipments were lost all the same.',m:'The minister, it emerges, had already talked.',c:'Forged notes had already reached the markets; temporary verification checks are in place.',r:'The report had already moved the markets, and the rating stays cut for a day.',g:'Nothing was taken, says the ministry, except notes.',v:'Two computer delegates have already voted the way the envelopes asked.'}[op.k]:'The operation failed.';
      out.push({t:op.t,sec:op.k==='s'||op.k==='m'?'politics':'crime',h:hd,b:`${e.bn} has been caught ${cvVerb(op.k)} ${tn}. ${res} ${tn} is said to be considering its response.`,who:[e.by,op.tg],w:e.ok?7:6,k:'cov:'+e.key});
    }else if(e.ok){
      if(op.k==='s'&&CV_SCN_NEWS[op.is]){const sn=CV_SCN_NEWS[op.is];out.push({t:op.t,sec:'politics',h:cvSub(sn[0],v),b:cvSub(sn[1],v)+` The source of the story is unknown.`,who:[op.tg],w:5,k:'cov:'+e.key});}
      else if(CV_RUMOUR[op.k]){const rm=CV_RUMOUR[op.k];out.push({t:op.t,sec:op.k==='m'?'politics':'crime',h:cvSub(rm[0],v),b:cvSub(rm[1],v),who:[op.tg],w:3,k:'cov:'+e.key});}
    }
  }
  return out;
});
HELP_EXT.push({k:'covert',t:'Covert operations',body:n=>`<p>The Intelligence page runs covert operations against any nation in ${REGION}, player or computer. There are six: <b>downgrade their credit rating</b> (a planted report drops it a notch for 24 hours: new import quotes cost them 3% more, halved by Counter-Intelligence, and the next daily rating counts their monetary credibility lower), <b>counterfeit currency</b> (new import quotes carry a 4% verification premium for 24 hours, halved by Counter-Intelligence and again by a Central Bank; the next daily monetary credibility factor loses 8 points, or 4 with that defence, while active; incidents do not stack), <b>plant a scandal</b> (an awkward edict lands on their desk, with no cheap answer), <b>steal blueprints</b> (science +1.5 and the plans for one of their buildings you have not unlocked, which you may build once within 7 days), <b>sabotage a trade deal</b> (one of their deals delivers nothing for 12 hours and you keep a few crates) and <b>bribe a minister</b> (the minister loses ${CV_LOY} loyalty and you get cabinet gossip and a look at their stockpile).</p>
  <p>Each costs goods and one other resource, and uses one of your agents, the same agents as military missions. You can run one operation every 8 hours (less with safe houses at the bureau), and heat builds with every operation against the same nation: at 100 you must wait for it to cool. Nations founded in the last 3 days can neither run nor suffer them.</p>
  <p>Success starts at 45 to 60% and rises with a Foreign Intelligence Service (+12), your science and the target’s corruption, and falls with their Counter-Intelligence Bureau (−15), mass surveillance and safety. Exposure is rolled separately, starting at 30%. When an operation is exposed, the target learns who did it, the region hears of it, you lose 8 goodwill with the target (12 with an ally) and 1 with everyone else, and for 48 hours the target’s first operation against you costs half, is 15 points likelier to succeed and ignores the waiting times. Unexposed, the target only sees what happened.</p>
  <p>Counterfeiting affects computer-run nations’ currency quotes and daily credibility too. Other operations against them apply only your own gains and the newspaper story. A scandal dismissed without an answer is reported as “No comment” and costs ${CV_DISMISS} happiness. Effects reach an absent player when they next log in, if they are less than 72 hours old.</p>`});
achDef('spy','cov-1','b','Dirty Tricks','Carry out a covert operation.',1,x=>aT(x,'cov'));
achDef('spy','cov-clean','s','Plausible Deniability','Pull off 5 covert operations without being exposed.',5,x=>aT(x,'cov:clean'));
achDef('spy','cov-burned','b','The Fruit Basket Affair','Have a covert operation exposed.',1,x=>aT(x,'cov:ex'),{sec:'Somebody, somewhere, has kept the receipt.'});

/* clicks and the target picker */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='cv-k'){S.cvK=el.dataset.k;S.cvMsg='';render();const b=document.querySelector(`[data-act="cv-k"][data-k="${el.dataset.k}"]`);if(b)b.focus();}
  else if(a==='cv-launch')cvLaunch();
  else if(a==='cv-go'){S.cvTg=el.dataset.id;if(S.cvK==='v')S.cvK='s';S.cvMsg='';S.cvShow=null;S.ibTab='ops';go('intel');}
  else if(a==='cv-rv'){S.cvTg=el.dataset.id;if(S.cvK==='v')S.cvK='s';S.cvMsg='';S.cvShow=null;S.ibTab='ops';render();const s=document.getElementById('cv-tg');if(s){s.focus();if(s.scrollIntoView)try{s.scrollIntoView({block:'center'});}catch(err){}}}
  else if(a==='cv-rep'){S.cvOpen=S.cvOpen===el.dataset.id?null:el.dataset.id;render();const b=document.querySelector(`[data-act="cv-rep"][data-id="${el.dataset.id}"]`);if(b)b.focus();}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cv-tg'){S.cvTg=e.target.value;if(S.cvTg==='@asm')S.cvK='v';else if(S.cvK==='v')S.cvK='s';S.cvMsg='';S.cvShow=null;render();const s=document.getElementById('cv-tg');if(s)s.focus();}});
/* incoming operations land within a few seconds, and the page follows other players' saves */
let cvSig='';
/* a convoy home is saved by the clock, so it waits while the tab is in the background (quiet tabs) */
setInterval(()=>{try{
  if(!S.nation||!S.nation.name||S.moving||S.mode==='local'||document.hidden)return;
  const now=Date.now();
  if(cvPending(S.nation,now).length){commit(clone(S.nation));if(['issues','intel'].includes(S.view)&&!S.spyRolling)render();return;}
  if(S.view==='intel'&&!S.spyRolling){const k=cvIndex().k;if(cvSig&&k!==cvSig&&!(document.activeElement&&['cv-tg','ib-jn'].includes(document.activeElement.id))){cvSig=k;render();}else cvSig=k;}
}catch(e){}},5000);

/* ───────── The Bureau: named agents, heat, departments, joint operations, defence, files, the Most Wanted board ─────────
   Agents: n.ag, the roster by slot ({i, g generation, x experience, r resting until, h home duty, l lent to allies}); the
   codename and specialty follow from the seed, slot and generation, so they are not saved. A new recruit takes a slot
   when its agent defects (g+1). An agent caught abroad is held: AG_HOLD after a covert operation (the target may expel it
   sooner, ask a ransom and hold it up to AG_RANSOM, or turn it), AG_HOLD_MIL after a military mission. Heat (heatOf):
   every operation against a nation in the last 4 days, fading; it makes exposure likelier, and at HEAT_MAX stops further
   operations against them until it cools. Departments (n.bu, n.buw, n.bul): six upgrades of five blocks, opened by city
   buildings, like the outfitters. Joint operations: an ally's lent agent (op.jn, ja, jg) or a computer ally's help
   (op.jn, jc). On the target's side: decisions on captured agents (n.cvC, shared, so the agent's service can read them),
   mole hunts (n.mh), joint operations already credited (n.cvJ) and files on other nations (n.ifl). ── */
const AG_NAMES=['Magpie','Heron','Badger','Kestrel','Otter','Lynx','Sparrow','Fox','Raven','Weasel','Marten','Owl','Wren','Hare','Stoat','Falcon','Moth','Viper','Jackdaw','Ferret','Nightjar','Gannet','Swift','Pike','Linnet','Bittern','Curlew','Plover','Dormouse','Hedgehog','Adder','Merlin','Rook','Starling','Shrike','Tern','Lapwing','Puffin','Vole','Kingfisher'];
const AG_SP={f:['Forger','scandals and counterfeiting',['s','c']],b:['Burglar','blueprints and sabotage',['b','d']],c:['Charmer','bribes and the Assembly',['m','v']],s:['Scout','military missions and gathering intelligence',['w','g']]};
const AG_SPK=['f','b','c','s'],AG_XP=[0,3,8,15,25,40,60],AG_HOLD=12*3600e3,AG_HOLD_MIL=4*3600e3,AG_RANSOM=48*3600e3,AG_RANSOM_G=25,AG_LEND=8*3600e3,AG_TURN=14*DAY;
const AG_IC={f:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',b:'M15 7a4 4 0 1 1-3.5 6L5 19v2H3v-2l6-6A4 4 0 0 1 15 7z',c:'M12 20s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.7 12 20 12 20z',s:'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'};
function agIcon(sp){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${AG_IC[sp]||AG_IC.s}"/></svg>`;}
/* an agent's level from its experience: up to agTopLv, 5 (levels 6 and 7, at AG_XP's last two marks, are Legends', the
   bureau's tier III) */
function agTopLv(n){return 5;}
function agLv(x,n){let L=1;for(let i=1;i<AG_XP.length;i++)if((x|0)>=AG_XP[i])L=i+1;return Math.min(L,agTopLv(n));}
/* five codenames a slot, so no two agents share one */
function agNameAt(n,i,g){return AG_NAMES[(i%8)*5+hash(((n&&n.seed)||'1')+':ag:'+i+':'+(g|0))%5];}
/* the first four agents cover the four specialties; later recruits are drawn */
function agSpAt(n,i,g){const s=(n&&n.seed)||'1';return AG_SPK[(hash(s+':sp')+i+((g|0)?hash(s+':sp:'+i+':'+g):0))%4];}
function agRoster(n){
  const max=agentsMax(n||{}),by=new Map(),out=[];
  for(const a of Array.isArray(n&&n.ag)?n.ag:[])if(a&&Number.isInteger(a.i))by.set(a.i,a);
  /* Headhunters (tier II): every agent has at least the line's blocks in experience */
  const hx=bb(n,'recruit','head');
  for(let i=0;i<max;i++){const s=by.get(i)||{},a={i,g:Number.isInteger(s.g)?s.g:0,x:Math.max(Number.isInteger(s.x)?s.x:0,hx),r:Number.isFinite(s.r)?s.r:0,h:s.h===1?1:0,l:s.l===1?1:0};
    a.nm=agNameAt(n,i,a.g);a.sp=agSpAt(n,i,a.g);a.lv=agLv(a.x,n);out.push(a);}
  return out;
}
const agFits=(a,k)=>!!(a&&AG_SP[a.sp]&&AG_SP[a.sp][2].includes(k));
function agRestMs(n){return Math.round(AGENT_MS*(1-0.1*buLv(n,'school')-0.04*bb(n,'school','instr')));}
/* experience: 1 a mission, 1 more for a success, and the training school's blue and gold blocks 1 each (agXpPlus: more
   from Legends, the bureau's tier III) */
function agXpPlus(n){return 0;}
function agGain(n,a,ok){const L=buLv(n,'school'),was=a.lv;a.x=Math.min(999,(a.x|0)+1+(ok?1:0)+(L>=3?1:0)+(L>=5?1:0)+agXpPlus(n));a.lv=agLv(a.x,n);if(a.lv>was)a.up=a.lv;}
/* writes one agent back into n.ag, keeping only what differs from a fresh recruit */
function agPut(n,a,now){
  now=now||Date.now();const o={i:a.i};if(a.g)o.g=a.g;if(a.x)o.x=Math.min(a.x,999);if(a.r>now)o.r=a.r;if(a.h)o.h=1;if(a.l)o.l=1;
  const L=(Array.isArray(n.ag)?n.ag:[]).filter(e=>e&&e.i!==a.i&&e.i<12);if(Object.keys(o).length>1)L.push(o);L.sort((p,q)=>p.i-q.i);
  if(L.length)n.ag=L;else delete n.ag;
}
/* an agent lost for good (a double agent unmasked, or one that defected): a new recruit takes the slot */
function agReplace(n,a,now){a.g=(a.g|0)+1;a.x=0;a.lv=1;a.h=0;a.l=0;a.r=now+2*agRestMs(n);a.nm=agNameAt(n,a.i,a.g);a.sp=agSpAt(n,a.i,a.g);agPut(n,a,now);}
function ibRec(id){if(!id)return null;if(S.nation&&id===myId())return S.nation;const x=findNation(id);return x?x.n:null;}
function ibDecision(tg,key){const t=ibRec(tg);return t&&Array.isArray(t.cvC)?t.cvC.find(d=>d&&d.k===key)||null:null;}
/* when an agent caught on this covert operation comes home: after AG_HOLD (less with a recruitment office), at once if
   the target expels it, after AG_RANSOM if it asks a ransom, unless the ransom is paid first */
function agHeldUntil(n,op,who){
  /* Diplomatic Immunity (the bureau's tier III): an agent the operation marks im is sent straight home */
  if(op.im)return op.t;
  const base=op.t+AG_HOLD*buHoldK(n);if(op.k==='v'||NPC_SET.has(op.tg))return base;
  const d=ibDecision(op.tg,cvKey(who,op));if(!d)return base;
  if(d.d==='x')return Math.max(op.t,Math.min(base,d.t));
  if(d.d==='r')return op.rs?Math.max(op.t,Math.min(op.rs,op.t+AG_RANSOM)):op.t+AG_RANSOM;
  return base;
}
/* the operation an agent is still held for: {op, u until, mil}, or null */
function agCaught(n,a,now,who){
  let best=null;
  for(const o of (n&&n.cov)||[]){if(o.ai!==a.i||(o.ag|0)!==a.g||o.dbl||o.rg!==REG.id||now-o.t>AG_RANSOM+DAY||!cvRoll(o).ex)continue;const u=agHeldUntil(n,o,who);if(u>now&&(!best||u>best.u))best={op:o,u};}
  for(const r of (n&&n.intel)||[]){if(r.k!=='caught'||r.ai!==a.i||(r.ag|0)!==a.g)continue;const u=r.t+AG_HOLD_MIL*buHoldK(n);if(u>now&&(!best||u>best.u))best={op:r,u,mil:1};}
  return best;
}
/* a lent agent is busy for AG_LEND after an ally's joint operation uses it */
function agLentUntil(who,a,now){let u=0;for(const e of cvIndex().all){const o=e.op;if(o.jn!==who||o.jc||o.ja!==a.i||(o.jg|0)!==a.g||e.by===who||o.t>now+6e4)continue;u=Math.max(u,o.t+AG_LEND);}return u;}
function agFreeAt(n,a,now,who){const c=agCaught(n,a,now,who);return Math.max(a.r||0,c?c.u:0,a.l?agLentUntil(who,a,now):0);}
function agStatus(n,a,now){
  const who=myId();if(a.h)return {k:'home',txt:'On home duty'};
  const c=agCaught(n,a,now,who);if(c)return {k:'held',c,txt:`Held in ${c.op.tn||'a foreign country'} until ${fmtTime(c.u)}${dayTail(c.u,now)}`};
  if(a.r>now)return {k:'rest',txt:`Resting, ready in ${fmtDur(a.r-now)}`};
  const lu=a.l?agLentUntil(who,a,now):0;if(lu>now)return {k:'ally',txt:`On an ally’s operation until ${fmtTime(lu)}`};
  return {k:'ready',txt:a.l?'Ready, and on loan to allies':'Ready'};
}
/* the agent for an operation of kind k: the one chosen on the planner if it is free, otherwise the best free one
   (its specialty first, then its level) */
function agPick(n,k,now,slot){
  const who=myId(),free=agRoster(n).filter(a=>!a.h&&agFreeAt(n,a,now,who)<=now),want=slot!=null?slot:S.ibAg;
  if(want!=null&&want!==''){const a=free.find(a=>a.i===+want);if(a)return a;}
  free.sort((a,b)=>(agFits(b,k)-agFits(a,k))||(b.lv-a.lv)||(a.i-b.i));return free[0]||null;
}

/* heat: what n's operations against tg in the last 4 days add up to, fading as they age: 25 each (10 for gathering
   intelligence), 25 more if exposed. keep(op, roll) filters the operations counted */
const HEAT_MS=4*DAY,HEAT_MAX=100;
function heatOf(rec,tg,now,keep){let h=0;for(const o of (rec&&rec.cov)||[]){if(o.tg!==tg||o.rg!==REG.id)continue;const a=now-o.t;if(a<0||a>=HEAT_MS)continue;const R=cvRoll(o);if(keep&&!keep(o,R))continue;h+=((o.k==='g'?10:25)+(R.ex?25:0))*(1-a/HEAT_MS);}return Math.round(h*buHeatK(rec));}

/* double agents. ibTurned: tg's decision that it turned this agent of mine, in the last 14 days. ibMoles: the agents of
   nation id that n turned and that are still in its service (same slot, same generation) */
function ibTurned(a,tg,now){if(!a||!tg||NPC_SET.has(tg))return null;const t=ibRec(tg),me=myId();return t&&Array.isArray(t.cvC)?t.cvC.find(d=>d&&d.d==='t'&&d.by===me&&d.ai===a.i&&(d.ag|0)===(a.g|0)&&now-d.t<AG_TURN)||null:null;}
function ibMoles(n,id,now){const L=ibRec(id);if(!L||!n||!Array.isArray(n.cvC))return [];const R=agRoster(L);return n.cvC.filter(d=>d&&d.d==='t'&&d.by===id&&now-d.t<AG_TURN&&R.some(a=>a.i===d.ai&&a.g===(d.ag|0)));}

/* ── the bureau's departments: six upgrades of five blocks (grey to gold), one in training at a time, the first open to
   everyone (the recruitment office's needs Barracks) and the rest opened by buildings, as at the outfitters ── */
const BU={
  safe:{n:'Safe houses',base:{timber:40,goods:20},ic:'M3 11l9-7 9 7v10H3zM9 21v-6h6v6',
    req:[null,{k:['housing']},{k:['rail']},{k:['court','secpol']},{k:['housing'],ug:3}]},
  school:{n:'Training school',base:{goods:35,food:25},ic:'M2 9l10-5 10 5-10 5zM6 11v5c0 2 3 3 6 3s6-1 6-3v-5',
    req:[null,{k:['university']},{k:['university'],ug:2},{k:['barracks']},{k:['university'],ug:4}]},
  forge:{n:'Forgery lab',base:{goods:40,iron:15},ic:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3M3 4h7',
    req:[null,{k:['factory']},{k:['market']},{k:['cbank']},{k:['cbank'],ug:3}]},
  listen:{n:'Listening post',base:{iron:25,goods:30},ic:'M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.5 14.5a5 5 0 0 1 0-7M15.5 7.5a5 5 0 0 1 0 7M5.6 17.4a9 9 0 0 1 0-12.8M18.4 4.6a9 9 0 0 1 0 12.8',
    req:[null,{k:['harbour','airport']},{k:['observ']},{k:['dsts','mctrl']},{k:['observ'],ug:3}]},
  recruit:{n:'Recruitment office',base:{food:30,goods:30},ic:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M18 8v6M15 11h6',
    req:[{k:['barracks']},{k:['housing']},{k:['fortress']},{k:['court']},{k:['barracks'],ug:4}]},
  cover:{n:'Diplomatic cover',base:{goods:45,food:15},ic:'M4 7h16v12H4zM9 7V5h6v2M4 12h16',
    req:[null,{k:['diplo']},{k:['parliament','palace','court']},{k:['diplo'],ug:2},{k:['diplo'],ug:4}]}
};
const BU_KEYS=Object.keys(BU),BU_TOTAL=BU_KEYS.length*5,SAFE_H=[8,7.5,7,6.5,6,5];
function buLv(n,k,now){if(!n||!BU[k])return 0;let L=(n.bu&&n.bu[k])|0;const w=n.buw;if(w&&w.k===k&&!w.x&&w.d<=(now||Date.now()))L=Math.max(L,w.u|0);return clamp(L,0,5);}
function buAll(n,now){return BU_KEYS.reduce((a,k)=>a+buLv(n,k,now),0);}
function buCost(k,i){const m=XU_MUL[i],o={};for(const r in BU[k].base)o[r]=Math.max(1,Math.round(BU[k].base[r]*m));return o;}
function buGap(n){return SAFE_H[buLv(n,'safe')]*3600e3-10*60000*bb(n,'safe','bolt');}
function buRecruits(n){return [0,1,1,2,2,3][buLv(n,'recruit')];}
function buHoldK(n){const L=buLv(n,'recruit');return (L>=4?0.5:L>=2?0.75:1)-0.05*bb(n,'recruit','reserve');}
function buLvText(k,i){
  switch(k){
    case 'safe':return `one covert operation every ${SAFE_H[i+1]} hours`;
    case 'school':return ['agents rest 10% less','agents rest 20% less','agents rest 30% less, and +1 experience a mission','agents rest 40% less','agents rest half as long, and +1 more experience a mission'][i];
    case 'forge':return i<4?`+${2*(i+1)} on scandals and counterfeiting`:'+10 on scandals and counterfeiting, and 5 less likely to be exposed';
    case 'listen':return i===0?'chatter names the service behind it':`foreign operations against you ${3*i} likelier to be exposed`;
    case 'recruit':return ['+1 agent','captured agents come home 25% sooner','+1 more agent','captured agents come home in half the time','+1 more agent'][i];
    case 'cover':return `your covert operations ${2*(i+1)} less likely to be exposed`;
  }
  return '';
}
function buNowText(n,k,L){
  if(!L)return 'Nothing yet.';
  switch(k){
    case 'safe':return `One covert operation every ${SAFE_H[L]} hours.`;
    case 'school':return `Agents rest ${10*L}% less${L>=3?`, +${L>=5?2:1} experience a mission`:''}.`;
    case 'forge':return `+${2*L} on scandals and counterfeiting${L>=5?', 5 less likely to be exposed':''}.`;
    case 'listen':return `Chatter names the service behind it${L>1?`; foreign operations ${3*(L-1)} likelier to be exposed`:''}.`;
    case 'recruit':{const a=[0,1,1,2,2,3][L];return `+${a} ${a===1?'agent':'agents'}${L>=4?', captured agents home in half the time':L>=2?', captured agents home 25% sooner':''}.`;}
    case 'cover':return `Your covert operations ${2*L} less likely to be exposed.`;
  }
  return '';
}
function buWhy(n,k,now){
  now=now||Date.now();const L=buLv(n,k,now);if(L>=5)return 'Every block is fitted.';
  if(n.buw&&n.buw.d>now)return n.buw.k===k?'This one is in training.':`The bureau is busy with ${buJobName(n.buw,n)} for ${fmtDur(n.buw.d-now)}.`;
  const q=BU[k].req[L];if(q&&!xuHave(n,q,now))return `Needs ${xuReqText(q)} in one of your cities.`;
  const miss=lacking(buCost(k,L),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
function buStart(k){
  const n0=S.nation,now=Date.now();if(!n0||!BU[k])return;const why=buWhy(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),L=buLv(n0,k,now),cost=buCost(k,L),st=stockNow(n0,now),h=XU_H[L];
  buSettle(n,now);
  for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.buw={k,u:L+1,s:now,d:now+regMs(h*3600e3),p:cost};commit(n);render();
  toast(`The bureau has started on ${BU[k].n}, ${XU_COL[L]}. Ready in ${fmtDur(h*3600e3)}.`);
}
function buCancel(){
  const n0=S.nation,now=Date.now();if(!n0||!n0.buw||n0.buw.d<=now)return;const n=clone(n0),w=n.buw,st=stockNow(n0,now),p=paidClean(w.p,buJobCost(w))||buJobCost(w);
  for(const r of RES)if(p[r])st[r]=stockLimit(n,r,st[r]+p[r],st[r]);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  /* a tier III job gives its gold bars back too */
  const g=w.x===3?bu3PaidGold(w):0;if(g>0)rareAdd(n,'gold',g);
  delete n.buw;commit(n);render();
  toast(g>0?`${cap1(buJobName(w,n0))} is called off. Its materials are back in the stockpile, and its ${g} gold ${g===1?'bar is':'bars are'} back too.`:`${cap1(buJobName(w,n0))} is called off, and its materials are back in the stockpile.`);
}
COMMIT_HOOKS.push((n,old,now)=>{buSettle(n,now||Date.now());return [];});
/* the buildings that open a department's blocks, for the Cities page */
function buByB(){const o={};for(const k of BU_KEYS)BU[k].req.forEach((q,i)=>{if(!q)return;for(const b of q.k)(o[b]=o[b]||[]).push([k,i,q]);});return o;}
function ibBldNote(key){const L=buByB()[key];if(!L||!L.length)return '';return `For spies: opens ${list(L.map(([k,i,q])=>`${BU[k].n} ${XU_COL[i]}${q.ug?` (upgraded to ${XU_COL[q.ug-1]})`:''}`))} at the bureau.`;}
function buDeskOk(n){const now=Date.now();if(!n||(n.buw&&n.buw.d>now))return false;return BU_KEYS.some(k=>{const L=buLv(n,k,now);if(L>=5)return false;const q=BU[k].req[L];return !q||!!xuHave(n,q,now);});}
/* ── the bureau, tier II (23 November 2026): as at the outfitters (XU2), a department with all five blocks can be refitted
   as one of two lines, for good, and five more blocks follow, each adding a little. Here everything costs BU2_UG (4) times
   as much: a tier II block four times its tier I block, the refit four times the gold block; the blocks take half as long
   again (the refit BU2_REFIT_H hours). No building is needed for them. Record: n.bln {department: line}, n.bu2
   {department: 1-5}; the training job n.buw carries x 2 (u 0 and ln for the refit), n.bul likewise. Every purple and gold
   block, tier I and tier II, is worth a land credit (buCredits, beside the other land credits); n.bcr counts the ones the
   nation has been told of. The record is shared, so other nations' pages read a target's Codebreakers. Since tier III
   (2026-12-16, game/parts/js/2026-12-16-bureau-tier-three.js) its purple and gold blocks pay too: BU_CR_MAX 36. ── */
const BU2_UG=4,BU2_UH=1.5,BU2_REFIT_H=12,BU_CR_MAX=36;
const BU2={
  safe:{n:'Safe House Network',lines:{
    bolt:{n:'Bolt-holes',s:'Your next covert operation comes 10 minutes sooner for each block, 50 minutes at gold II.'},
    drops:{n:'Dead Drops',s:'Each of your operations builds 5% less heat with its target for each block, a quarter less at gold II.'}}},
  school:{n:'Spy Academy',lines:{
    instr:{n:'Field Instructors',s:'Agents rest 4% less for each block, 70% less in all at gold II.'},
    master:{n:'Masterclass',s:'Agents at level 3 or above get +1 on the success roll for each block, +5 at gold II.'}}},
  forge:{n:'Engraving Works',lines:{
    engr:{n:'Master Engravers',s:'+1 on scandals and counterfeiting for each block, +15 in all at gold II.'},
    copy:{n:'Copy Room',s:'+1 on stealing blueprints and sabotaging trade for each block, +5 at gold II.'}}},
  listen:{n:'Signals Station',lines:{
    code:{n:'Codebreakers',s:'Foreign operations against you 1 likelier to be exposed for each block, 5 at gold II.'},
    mole:{n:'Mole Hunters',s:'+2 on mole hunts and on turning captured agents for each block, +10 at gold II.'}}},
  recruit:{n:'Recruitment Bureau',lines:{
    reserve:{n:'Reserve List',s:'Captured agents come home 5% sooner for each block, in a quarter of the time at gold II.'},
    head:{n:'Headhunters',s:'Every agent has at least 1 experience for each block: from blue II a new recruit starts at level 2.'}}},
  cover:{n:'Embassy Network',lines:{
    att:{n:'Attachés',s:'Your operations 1 less likely to be exposed for each block, 15 less in all at gold II.'},
    deny:{n:'Plausible Deniability',s:'An exposed operation costs 10% less goodwill for each block, half at gold II.'}}}
};
const BU2_KEYS=Object.keys(BU2);
/* the line a department was refitted as ('' for none), counting a refit whose time is up before the save that writes it */
function buLine(n,k,now){
  if(!n||!BU2[k])return '';const w=n.buw;
  if(w&&w.k===k&&w.x===2&&!w.u&&typeof w.ln==='string'&&Object.hasOwn(BU2[k].lines,w.ln)&&w.d<=(now||Date.now()))return w.ln;
  const l=n.bln&&n.bln[k];return typeof l==='string'&&Object.hasOwn(BU2[k].lines,l)?l:'';
}
/* tier II blocks fitted, 0 to 5 */
function bu2Lv(n,k,now){
  if(!buLine(n,k,now))return 0;let b=(n.bu2&&n.bu2[k])|0;const w=n.buw;
  if(w&&w.k===k&&w.x===2&&w.u>0&&w.d<=(now||Date.now()))b=Math.max(b,w.u|0);return clamp(b,0,5);
}
/* the blocks of one line: 0 when the department was refitted as the other, or not at all */
function bb(n,k,ln){return n&&(n.bln||n.buw&&n.buw.x===2)?(buLine(n,k)===ln?bu2Lv(n,k):0):0;}
function bu2All(n,now){return BU2_KEYS.reduce((a,k)=>a+bu2Lv(n,k,now),0);}
/* a tier II job's price and hours: i a block (0-4), or -1 for the refit (four times the gold block) */
function bu2Cost(k,i){const c=buCost(k,i<0?4:i),o={};for(const r in c)o[r]=c[r]*BU2_UG;return o;}
function bu2Hours(k,i){return i<0?BU2_REFIT_H:Math.round(XU_H[i]*BU2_UH*10)/10;}
function buJobCost(w){return w&&w.x===3?bu3JobCost(w):w&&w.x===2?bu2Cost(w.k,w.u>0?w.u-1:-1):buCost(w.k,w.u-1);}
function buJobName(w,n){
  if(w&&w.x===3)return bu3JobName(w,n);
  if(!w||!BU[w.k])return 'a department';if(w.x!==2)return `${BU[w.k].n}, ${XU_COL[w.u-1]}`;
  if(!w.u){const L=BU2[w.k]&&BU2[w.k].lines[w.ln];return `the refit of ${BU[w.k].n}${L?' as '+L.n:''}`;}
  const ln=n?buLine(n,w.k):'',L=ln&&BU2[w.k].lines[ln];return `${L?L.n:BU2[w.k].n}, ${XU_COL[w.u-1]} II`;
}
/* a finished job written into the record (the save's COMMIT_HOOKS, and before a new one starts) */
function buSettle(n,now){
  const w=n&&n.buw;if(!w||!(w.d<=now))return;
  /* tier III (x 3), the Station Chief (k chief) among it: the bureau's tier III part */
  if(w.x===3){bu3Settle(n,w,now);delete n.buw;return;}
  if(!BU[w.k])return;
  if(w.x===2){const k=w.k;if(BU2[k]){
    if(!w.u){if(Object.hasOwn(BU2[k].lines,w.ln)){n.bln=Object.assign({},n.bln||{},{[k]:w.ln});n.bul={k,u:0,t:w.d,x:2,ln:w.ln};}}
    else if(buLine(n,k,now)){n.bu2=Object.assign({},n.bu2||{});n.bu2[k]=Math.max(n.bu2[k]|0,clamp(w.u|0,1,5));n.bul={k,u:n.bu2[k],t:w.d,x:2};}}}
  else{n.bu=Object.assign({},n.bu||{});n.bu[w.k]=Math.max(n.bu[w.k]|0,clamp(w.u|0,1,5));n.bul={k:w.k,u:n.bu[w.k],t:w.d};}
  delete n.buw;
}
/* what tier II block i of a line adds, and what the line does with b blocks */
function bu2LvText(k,ln,i){
  const b=i+1;
  switch(ln){
    case 'bolt':return `the next operation ${10*b} minutes sooner`;
    case 'drops':return `${5*b}% less heat from each operation`;
    case 'instr':return `agents rest ${50+4*b}% less in all`;
    case 'master':return `+${b} on the roll for agents at level 3 or above`;
    case 'engr':return `+${10+b} on scandals and counterfeiting in all`;
    case 'copy':return `+${b} on blueprints and sabotage`;
    case 'code':return `foreign operations ${b} likelier to be exposed`;
    case 'mole':return `+${2*b} on mole hunts and turning captured agents`;
    case 'reserve':return `captured agents home ${50+5*b}% sooner in all`;
    case 'head':return `every agent has at least ${b} experience`;
    case 'att':return `your operations ${10+b} less likely to be exposed in all`;
    case 'deny':return `${10*b}% less goodwill lost when exposed`;
  }
  return '';
}
function bu2NowText(k,ln,b){return b?cap1(bu2LvText(k,ln,b-1))+'.':'No tier II blocks yet.';}
/* the bell's words for a finished job, with the land credit a purple or gold block brings */
function buDoneText(n,w){
  if(w.x===3)return bu3DoneText(n,w);
  if(w.x===2){const L=BU2[w.k]&&(w.ln?BU2[w.k].lines[w.ln]:BU2[w.k].lines[buLine(n,w.k)]);if(!L)return `The bureau has finished work on ${BU[w.k].n}.`;
    if(!w.u)return `The bureau has refitted ${BU[w.k].n} as ${L.n}. Its five tier II blocks can begin.`;
    return `The bureau has finished ${L.n}, ${XU_COL[w.u-1]} II: ${bu2LvText(w.k,w.ln||buLine(n,w.k),w.u-1)}.${w.u>=4?' And a land credit for the map.':''}`;}
  return `The bureau has finished ${BU[w.k].n}, ${XU_COL[w.u-1]}: ${buLvText(w.k,w.u-1)}.${w.u>=4?' And a land credit for the map.':''}`;
}
/* why a department's next tier II job (the refit, or its next block) cannot start now, or '' */
function bu2Why(n,k,now){
  now=now||Date.now();if(!BU2[k])return 'This department has no tier II.';if(buLv(n,k,now)<5)return 'Fit all five blocks first.';
  const ln=buLine(n,k,now),b=bu2Lv(n,k,now);if(ln&&b>=5)return 'Every block is fitted, tier II too.';
  const w=n.buw&&n.buw.d>now?n.buw:null;if(w)return w.k===k?'This one is in training.':`The bureau is busy with ${buJobName(w,n)} for ${fmtDur(w.d-now)}.`;
  const miss=lacking(bu2Cost(k,ln?b:-1),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
/* the refit as a line (ln), or the next tier II block (no ln) */
function bu2Start(k,ln){
  const n0=S.nation,now=Date.now();if(!n0||!BU2[k])return;const cur=buLine(n0,k,now);
  if(ln?(cur||!Object.hasOwn(BU2[k].lines,ln)):!cur)return;
  const why=bu2Why(n0,k,now);if(why){toast(why);return;}
  const n=clone(n0),b=bu2Lv(n0,k,now),i=ln?-1:b,cost=bu2Cost(k,i),h=bu2Hours(k,i),st=stockNow(n0,now);
  buSettle(n,now);for(const r of RES)st[r]-=cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  n.buw={k,u:ln?0:b+1,s:now,d:now+regMs(h*3600e3),p:cost,x:2};if(ln)n.buw.ln=ln;S.ibPick=null;commit(n);render();
  toast(ln?`The bureau has started refitting ${BU[k].n} as ${BU2[k].lines[ln].n}. Ready in ${fmtDur(h*3600e3)}.`:`The bureau has started on ${BU2[k].lines[cur].n}, ${XU_COL[b]} II. Ready in ${fmtDur(h*3600e3)}.`);
}
/* the effects the rest of the Bureau asks for */
function buGapWords(n){const m=Math.round(buGap(n)/60000);if(!(m%60))return `${m/60} hours`;if(m%60===30&&!bb(n,'safe','bolt'))return `${Math.floor(m/60)}.5 hours`;return `${Math.floor(m/60)} hours ${m%60} minutes`;}
const buHeatK=n=>1-0.05*bb(n,'safe','drops');
const buGwK=n=>1-0.1*bb(n,'cover','deny');
/* the daily desk may ask for a tier II job too */
buDeskOk=(f=>function(n){if(f.apply(this,arguments))return true;try{const now=Date.now();if(!n||(n.buw&&n.buw.d>now))return false;return BU2_KEYS.some(k=>buLv(n,k,now)>=5&&!(buLine(n,k,now)&&bu2Lv(n,k,now)>=5));}catch(e){return false;}})(buDeskOk);

/* ── joint operations: an ally's agent on loan (a player ally lends it on the roster), or a computer ally's help, once a
   day each ── */
function ibPartners(n,x,now){
  if(!n||!x||x.me)return [];const me=myId(),out=[];
  for(const id of alliesOf(me)){if(id===x.id)continue;const y=findNation(id);if(!y)continue;
    if(y.npc){let last=0;for(const o of n.cov||[])if(o.jn===id&&o.jc&&o.t>last)last=o.t;out.push({id,c:1,nm:y.n.name,ok:now-last>=DAY,next:last+DAY});continue;}
    if(S.mode==='local')continue;
    for(const a of agRoster(y.n)){if(!a.l||a.h)continue;const f=agFreeAt(y.n,a,now,id);out.push({id,a,nm:y.n.name,ok:f<=now,next:f});}}
  return out;
}
const ibJnKey=p=>p.c?'c:'+p.id:'p:'+p.id+':'+p.a.i;
function ibJoint(n,x,k,now){if(!S.ibJn||!x||k==='w')return null;return ibPartners(n,x,now).find(p=>p.ok&&ibJnKey(p)===S.ibJn)||null;}
/* the lender's side: its agent's share of an ally's joint operation lands once, on its own record (n.cvJ) */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||!n.name||S.mode==='local')return out;const me=myId(),done=new Set(n.cvJ||[]);let ch=false;
  for(const e of cvIndex().all){const o=e.op;if(o.jn!==me||o.jc||e.by===me||now-o.t>3*DAY||o.t<=(n.founded||0)||o.t<(n.mvAt||0)||done.has(e.key))continue;
    done.add(e.key);ch=true;const a=agRoster(n).find(a=>a.i===o.ja&&a.g===(o.jg|0));
    if(a){agGain(n,a,e.ok);a.r=Math.max(a.r||0,o.t+AG_LEND);agPut(n,a,now);}
    let gain='';
    if(e.ok&&o.k==='d'&&RES.includes(o.r)&&o.gn&&n.stock){const g=Math.max(1,Math.floor(o.gn/2));n.stock={...n.stock,[o.r]:stockLimit(n,o.r,num0(n.stock[o.r])+g)};n.stockAt=now;gain=`, and ${g} ${resName(o.r)} came your way`;}
    if(e.ok&&o.k==='b'){applyEffects(n,{sci:0.75});gain=', and your scientists saw the plans: science +0.75';}
    if(e.ok&&o.k==='m'&&Array.isArray(o.st)){ibFileSet(n,o.tg,{s:{v:o.st.slice(),t:o.t,...(o.sd?{sd:1}:{})},c:Object.assign({},ibFile(n,o.tg).c||{},{gs:o.gs||'',mn:o.mn||'',pm:o.m,gt:o.t,t:o.t})},now);gain=', and what the minister said is in your file';}
    if(e.ex){const gw={...(n.gw||{})};gw[o.tg]=clamp((gw[o.tg]||0)-4,-GW_MAX,GW_MAX);n.gw=gw;}
    cvBump(n,'cov:joint',now);
    out.push(`${a?`Your agent ${a.nm}`:'Your service'} took part in ${e.bn}’s operation against ${o.tn} (${cvNameOfK(o.k).toLowerCase()}): ${e.ok?'success':'it failed'}${e.ex?', and both services were named':''}${gain}.`);
  }
  if(ch)n.cvJ=[...done].slice(-60);
  return out;
});

/* ── captured agents: a player's agent exposed on an operation against you is in your cells until it is sent home. Decide
   within the hold: expel it (happiness +1), ask a ransom (held up to two days unless its service pays), or turn it
   (a roll: its next operation against you is betrayed, and yours against its service are 10 likelier for two weeks) ── */
function ibCaptives(n,now){
  if(!n||S.mode==='local')return [];const C=Array.isArray(n.cvC)?n.cvC:[];
  return cvAgainst(n,3).filter(e=>e.ex&&e.op.k!=='v'&&!e.op.im&&!NPC_SET.has(e.by)&&Number.isInteger(e.op.ai)&&now-e.op.t<AG_RANSOM).map(e=>{const L=ibRec(e.by),until=e.op.t+AG_HOLD*buHoldK(L||{}),d=C.find(d=>d.k===e.key)||null;return {e,d,until,open:!d&&now<until};});
}
/* the bureau's tier III: whether the service by's agents cannot be turned (Diplomatic Immunity at gold III), and what a
   turned agent adds (Defectors' Desk at gold III: it joins the captor's roster for a while) */
function ibUnturnable(by){return false;}
function ibTurnExtra(n,e,now){return '';}
function ibTurnChance(n){return clamp(50+(pol(n).counterIntel?15:0)+5*agRoster(n).filter(a=>a.h).length+3*buLv(n,'listen')+2*bb(n,'listen','mole'),10,90);}
function ibDecide(key,dk){
  const n0=S.nation,now=Date.now(),c=ibCaptives(n0,now).find(c=>c.e.key===key);if(!c||!['x','r','t'].includes(dk))return;
  if(!c.open){toast(c.d?'You have already decided.':'The agent has already been sent home.');render();return;}
  if(dk==='t'&&ibUnturnable(c.e.by)){toast(`${c.e.bn}’s agent has diplomatic immunity and cannot be turned. Expel them or ask a ransom.`);return;}
  const e=c.e,n=clone(n0),dd={k:key,by:e.by,ai:e.op.ai|0,t:now,d:dk};if(e.op.ag)dd.ag=e.op.ag;let msg='';
  if(dk==='x'){applyEffects(n,{happy:1});cvBump(n,'cv:expel',now);msg=`${e.bn}’s agent has been expelled, to applause. Happiness +1.`;}
  else if(dk==='r'){cvBump(n,'cv:ransom',now);msg=`You have asked ${e.bn} for ${AG_RANSOM_G} goods. Their agent stays in your cells for up to two days, or until they pay.`;}
  else if(Math.random()*100<ibTurnChance(n0)){cvBump(n,'cv:turn',now);msg=`${e.bn}’s agent has agreed to work for you, and goes home as if nothing had happened. Their next operation against you will fail, and yours against them are 10 points likelier to succeed for two weeks.`+ibTurnExtra(n,e,now);}
  else{dd.d='x';dd.f=1;cvBump(n,'cv:expel',now);msg=`${e.bn}’s agent refused to be turned, and has been expelled.`;}
  n.cvC=(n.cvC||[]).concat(dd).slice(-30);commit(n);render();toast(msg);
}
/* a ransom paid by the agent's service lands once on the captor's record */
COMMIT_HOOKS.push((n,old,now)=>{
  const out=[];if(!n||n.npc||!Array.isArray(n.cvC)||!n.cvC.some(d=>d&&d.d==='r'&&!d.pd)||S.mode==='local')return out;let ch=false;
  const C=n.cvC.map(d=>{if(!d||d.d!=='r'||d.pd)return d;const e=cvIndex().all.find(e=>e.key===d.k&&e.by===d.by);if(!e||!e.op.rs||!n.stock)return d;ch=true;
    n.stock={...n.stock,goods:stockLimit(n,'goods',num0(n.stock.goods)+AG_RANSOM_G)};n.stockAt=now;out.push(`${e.bn} paid ${AG_RANSOM_G} goods to get their agent back. The agent is on the next train home.`);return {...d,pd:1};});
  if(ch)n.cvC=C;return out;
});
function ibPayRansom(id){
  const n0=S.nation,now=Date.now(),op=((n0&&n0.cov)||[]).find(o=>o.id===id);if(!op||op.rs)return;
  const d=ibDecision(op.tg,cvKey(myId(),op));if(!d||d.d!=='r'){toast('Nobody is asking a ransom for this agent.');return;}
  const st=stockNow(n0,now);if((st.goods||0)<AG_RANSOM_G){toast(`You need ${AG_RANSOM_G} goods.`);return;}
  const n=clone(n0);st.goods-=AG_RANSOM_G;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;n.cov=n.cov.map(o=>o.id===id?{...o,rs:now}:o);
  commit(n);render();toast(`You paid ${AG_RANSOM_G} goods. Your agent is on the next train home.`);
}
function ibToggle(i,f){
  const n0=S.nation,now=Date.now();if(!n0)return;const n=clone(n0),a=agRoster(n).find(a=>a.i===i);if(!a)return;
  if(f==='h'){if(!a.h&&agCaught(n,a,now,myId())){toast(`${a.nm} is held abroad.`);return;}a.h=a.h?0:1;if(a.h)a.l=0;}
  else if(a.df){toast(`${a.nm} is a defector and works only for you.`);return;}else a.l=a.l?0:1;
  agPut(n,a,now);commit(n);render();
  toast(f==='h'?(a.h?`${a.nm} is on home duty: foreign operations against you are less likely to succeed, and likelier to be exposed.`:`${a.nm} is back on the roster.`)
    :(a.l?`${a.nm} is on loan to your allies. When one of them takes ${a.nm} on a joint operation, you share the gains and the blame.`:`${a.nm} is no longer on loan.`));
}

/* ── mole hunts: trace an anonymous operation against you (its source, and the right to retaliate for 48 hours), or
   search your own service for a double agent. One every 12 hours; it uses an agent for two hours ── */
const MH_GAP=12*3600e3,MH_COST={goods:15};
function mhChance(n,a){return clamp(35+(pol(n).counterIntel?15:0)+5*agRoster(n).filter(x=>x.h).length+3*buLv(n,'listen')+2*bb(n,'listen','mole')+(a?3*(a.lv-1):0),10,85);}
function mhTargets(n,now){const done=new Set(((n&&n.mh)||[]).map(h=>h.k));return cvAgainst(n,7).filter(e=>e.ok&&!e.ex&&!done.has(e.key));}
function mhTraced(n,key){return ((n&&n.mh)||[]).find(h=>h.k===key&&h.ok&&h.by)||null;}
function mhWhy(n,now){
  if(!n||!n.name)return 'Found your nation first.';if(S.mode==='local')return 'Mole hunts need other players about.';
  const last=Math.max(0,...((n.mh||[]).map(h=>h.t)));if(now-last<MH_GAP)return `One hunt every 12 hours. The next in ${fmtDur(last+MH_GAP-now)}.`;
  if(!agPick(n,'g',now))return 'No agent is ready.';
  const miss=lacking(MH_COST,stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
function mhRun(key){
  const n0=S.nation,now=Date.now(),why=mhWhy(n0,now);if(why){toast(why);return;}
  const n=clone(n0),a=agPick(n,'g',now),ok=Math.random()*100<mhChance(n0,a),st=stockNow(n0,now);
  for(const r of RES)st[r]-=MH_COST[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  let h,msg;
  if(key==='home'){
    let found=null;
    if(ok)for(const b of agRoster(n0)){for(const x of allNations()){if(x.me||x.npc)continue;if(ibTurned(b,x.id,now)){found={b,x};break;}}if(found)break;}
    h={k:'home',t:now,ok:found?1:0};
    if(found){h.by=found.x.id;h.bn=String(found.x.n.name).slice(0,40);const b=agRoster(n).find(q=>q.i===found.b.i);if(b)agReplace(n,b,now);cvBump(n,'cv:mole',now);
      msg=`Your hunters found it: ${found.b.nm} had been working for ${found.x.n.name}. ${found.b.nm} is gone, and a new recruit takes the desk.`;}
    else msg='Your hunters went through your own service and found nothing.';
  }else{
    const e=mhTargets(n0,now).find(e=>e.key===key);if(!e){toast('That trail has already been followed.');return;}
    h={k:key,t:now,ok:ok?1:0};
    if(ok){h.by=e.by;h.bn=String(e.bn).slice(0,40);cvBump(n,'cv:mole',now);msg=`Your hunters traced it: the ${cvNameOfK(e.op.k).toLowerCase()} came from ${e.bn}. You may retaliate for 48 hours.`;}
    else msg='The trail went cold. This one cannot be traced again.';
  }
  const b=a&&agRoster(n).find(q=>q.i===a.i&&q.g===a.g);if(b){b.r=now+4*agRestMs(n);agGain(n,b,!!h.ok);agPut(n,b,now);}
  n.mh=(n.mh||[]).concat(h).slice(-30);commit(n);render();toast(msg);
}

/* ── chatter: a rival player's operations against you that you know nothing about (not exposed, not traced) add up to
   heat 40 or more. A listening post names it ── */
function ibChatter(n,now){
  if(!n||!n.name||S.mode==='local')return [];const me=myId(),tr=new Set(((n.mh)||[]).filter(h=>h.ok).map(h=>h.k)),out=[];
  for(const x of allNations()){if(x.me||x.npc)continue;const keep=(o,R)=>!R.ex&&o.t>(n.founded||0)&&o.t>=(n.mvAt||0)&&!tr.has(cvKey(x.id,o));
    const h=heatOf(x.n,me,now,keep);if(h<40)continue;let t=0;for(const o of x.n.cov||[])if(o.tg===me&&o.t>t&&keep(o,cvRoll(o)))t=o.t;out.push({id:x.id,nm:x.n.name,h,t});}
  return out.sort((a,b)=>b.h-a.h);
}

/* ── files (n.ifl): what you have learned about each nation, section by section, each with its date. Military dossiers,
   bribed ministers and gathered intelligence write to it; at most IFL_MAX nations, the oldest dropped ── */
const IFL_MAX=24;
function ibFile(n,id){return (n&&n.ifl&&n.ifl[id])||{};}
function ibFileSet(n,id,part,now){
  if(!n||!id)return;const f=Object.assign({},ibFile(n,id)),x=findNation(id);if(x)f.nm=String(x.n.name||'').slice(0,40);
  Object.assign(f,part);f.t=now;const o=Object.assign({},n.ifl||{},{[id]:f}),ks=Object.keys(o);
  if(ks.length>IFL_MAX){ks.sort((a,b)=>(o[a].t||0)-(o[b].t||0));for(const k of ks.slice(0,ks.length-IFL_MAX))delete o[k];}
  n.ifl=o;
}
function ibGather(n,x,now){
  const part={},t=now;
  try{const d=dossierOf(x);part.a={b:d.b,rd:d.rd,mx:d.mx,dp:d.dp,al:String(d.al||'').slice(0,40),w:d.w,t};}catch(e){}
  try{if(x.npc){const E=economy(),i=E.T.byId[x.id];if(i!==undefined)part.s={v:RES.map(r=>Math.max(0,Math.round(E.sup[r][i]-E.dem[r][i]))),sd:1,t};}
    else{const s=stockNow(x.n,now);part.s={v:RES.map(r=>Math.floor(s[r]||0)),t};}}catch(e){}
  try{const ds=dealsOf(x.id).filter(d=>!d.sus);part.d={n:ds.length,p:[...new Set(ds.map(d=>String(nameOf(d.a===x.id?d.b:d.a)).slice(0,40)))].slice(0,5),t};}catch(e){}
  try{if(!x.npc){const L=[];for(const c of cityList(x.n))for(const b of c.b||[])if(b.d>now&&BUILDINGS[b.k])L.push([b.k,String(cityLabel(x.n,c)).slice(0,40),b.d]);part.u={l:L.slice(0,4),t};}}catch(e){}
  try{const cab=cvCabOf(x);part.c=Object.assign({},ibFile(n,x.id).c||{},{m:PF_KEYS.filter(k=>cab[k]).map(k=>[k,String(cab[k].nm).slice(0,40),x.npc||!Number.isFinite(cab[k].lo)?null:Math.round(cab[k].lo)]),t});}catch(e){}
  try{const st=asmState(now);if(st&&st.cur){let v=null;if(x.npc){const y=NPC_NATIONS.find(q=>q.id===x.id);if(y)v=asmNpcVote(y,st.cur,st.c).v;}else{const row=st.V&&st.V.rows.find(r=>r.id===x.id);v=row&&row.t?row.v:null;}part.v={x:v,ti:String(st.cur.ti||'').slice(0,60),c:st.c,t};}}catch(e){}
  ibFileSet(n,x.id,part,now);
}
function iflClean(f){
  if(!f||typeof f!=='object')return null;const num=v=>typeof v==='number'&&isFinite(v),str=(v,m)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').slice(0,m):'';
  if(!num(f.t))return null;const o={t:f.t,nm:str(f.nm,40)};
  const a=f.a;if(a&&num(a.t))o.a={b:num(a.b)?Math.max(0,Math.round(a.b)):null,rd:num(a.rd)?a.rd:null,mx:num(a.mx)?a.mx:6,dp:num(a.dp)?a.dp:0,al:str(a.al,40),w:num(a.w)?a.w:0,t:a.t};
  const s=f.s;if(s&&num(s.t)&&Array.isArray(s.v)&&s.v.length===RES.length&&s.v.every(num)){o.s={v:s.v.map(v=>clamp(Math.round(v),0,1e7)),t:s.t};if(s.sd===1)o.s.sd=1;}
  const c=f.c;if(c&&num(c.t)){o.c={t:c.t};if(Array.isArray(c.m))o.c.m=c.m.filter(x=>Array.isArray(x)&&PF[x[0]]).slice(0,10).map(x=>[x[0],str(x[1],40),num(x[2])?clamp(Math.round(x[2]),0,100):null]);
    if(c.gs)o.c.gs=str(c.gs,200);if(c.mn)o.c.mn=str(c.mn,40);if(PF[c.pm])o.c.pm=c.pm;if(num(c.gt))o.c.gt=c.gt;}
  const d=f.d;if(d&&num(d.t))o.d={n:num(d.n)?clamp(Math.round(d.n),0,99):0,p:Array.isArray(d.p)?d.p.filter(x=>typeof x==='string').slice(0,5).map(x=>str(x,40)):[],t:d.t};
  const u=f.u;if(u&&num(u.t))o.u={l:Array.isArray(u.l)?u.l.filter(x=>Array.isArray(x)&&BUILDINGS[x[0]]&&num(x[2])).slice(0,4).map(x=>[x[0],str(x[1],40),x[2]]):[],t:u.t};
  const v=f.v;if(v&&num(v.t))o.v={x:[1,0,-1].includes(v.x)?v.x:null,ti:str(v.ti,60),c:num(v.c)?v.c:0,t:v.t};
  /* r: the nation's classified topics your agents read, each with when (the nation page) */
  const r=f.r;if(r&&typeof r==='object'&&!Array.isArray(r)){const q={};for(const [k,t] of Object.entries(r).slice(0,16))if(/^[a-z]{2,4}$/.test(k)&&num(t))q[k]=t;if(Object.keys(q).length)o.r=q;}
  return o;
}

/* ── the Most Wanted board: who was caught most often in this region in the last 7 days, on covert operations and
   military missions ── */
function ibWanted(now){
  const lim=now-7*DAY,m=new Map(),add=(id,nm,t,tg)=>{const o=m.get(id)||{id,nm,c:0,t:0,tg:''};o.c++;if(t>o.t){o.t=t;o.tg=tg||'';}m.set(id,o);};
  for(const e of cvIndex().all)if(e.ex&&e.op.t>=lim)add(e.by,e.bn,e.op.t,e.op.tn);
  for(const [id,d] of cvDocs())for(const l of d.log||[])if(l&&l.k==='caught'&&l.t>=lim)add(id,d.name,l.t,l.b);
  return [...m.values()].sort((a,b)=>b.c-a.c||b.t-a.t).slice(0,5);
}

/* ── swaying a vote: an Assembly member's agents lean on up to two computer nations that have not voted yet on the
   resolution at the vote. The Assembly's server rolls for it and keeps the result in the member's record (asm.w), which
   the count reads; the operation is written into n.cov (k 'v', with the server's result) for the reports ── */
function cvSwayOk(n,now){
  if(!n||!n.name||S.mode==='local'||OBS)return {why:'local'};
  let st=null;try{st=asmState(now);}catch(e){}
  if(!st||!st.cur)return {why:'local'};
  if(!(S.civic&&S.civic.reg===REG.id&&S.civic.account.eligible)||!asmMemberAt(n,now))return {why:'Only members of the Assembly can lean on its votes.',st};
  if((n.founded||0)>now-CV_NEW)return {why:`Your intelligence service is still being set up. Covert operations open 3 days after founding, on ${fmtDate((n.founded||0)+CV_NEW)}.`,st};
  const w=n.asm&&n.asm.w;if(w&&w.c===st.c&&w.k===st.cur.k)return {why:'Your agents have already leaned on this vote.',st};
  return {st,why:''};
}
function cvSwayOdds(n,a){const b=Math.min(14,a?2*(a.lv-1)+(agFits(a,'v')?6:0):0),cv=Math.min(10,2*buLv(n,'cover'))+bb(n,'cover','att');return {b,cv,p:45+b,x:40-cv};}
function cvSwayWhy(n,now,sw){
  if(sw.why)return sw.why;
  const nx=cvNextAt(n,now);if(now<nx)return `Your service can run one covert operation every ${buGapWords(n)}. The next is possible in ${fmtDur(nx-now)}.`;
  if(!agPick(n,'v',now))return 'No agent is ready.';
  const miss=lacking(cvOpCost('v',false),stockNow(n,now));if(miss.length)return `You need ${list(miss)} more.`;
  return '';
}
async function cvSway(v){
  const n0=S.nation,now=Date.now(),sw=cvSwayOk(n0,now),why=cvSwayWhy(n0,now,sw);if(why||S.ibBusy||![1,-1].includes(v)){if(why){S.cvMsg=why;render();}return;}
  const st=sw.st,ag=agPick(n0,'v',now),od=cvSwayOdds(n0,ag),cost=cvOpCost('v',false);S.ibBusy=1;S.cvMsg='';render();
  let done=false;try{done=await civicAction({op:'sway',cycle:st.c,key:st.cur.k,vote:v,bonus:od.b,cover:od.cv});}finally{S.ibBusy=0;}
  const n1=S.nation,w=n1&&n1.asm&&n1.asm.w;
  if(!done||!w||w.c!==st.c||w.k!==st.cur.k){S.cvMsg=S.asmMsg||'The Assembly could not be reached.';render();return;}
  const t=Date.now(),n=clone(n1),s2=stockNow(n1,t);for(const r of RES)s2[r]-=cost[r]||0;n.stock=roundStock(s2);n.stockAt=t;n._stockSet=true;
  const a=agRoster(n).find(q=>q.i===ag.i)||agRoster(n)[0];
  const id=(t.toString(36)+(hash((n.seed||'1')+':cv:'+t)%1296).toString(36)).slice(0,14);
  const op={id,k:'v',tg:'@asm',tn:'the Regional Assembly',t,rg:REG.id,p:od.p/100,x:od.x/100,ai:a.i,ok:w.ok?1:0,ex:w.ex?1:0,sd:v,np:(Array.isArray(w.np)?w.np:[]).slice(0,3),rt:String(st.cur.ti||'').slice(0,60)};if(a.g)op.ag=a.g;
  a.r=t+agRestMs(n);agGain(n,a,!!w.ok);agPut(n,a,t);
  if(w.ex){const sg=Math.round(3*buGwK(n)),gw={...(n.gw||{})};for(const y of allNations())if(!y.me)gw[y.id]=clamp((gw[y.id]||0)-sg,-GW_MAX,GW_MAX);n.gw=gw;applyEffects(n,{happy:-1});n.cvEx=(n.cvEx||[]).concat(t).slice(-30);op.gw=sg;}
  const xw=cvOpExtra(n,n1,op,{ok:!!w.ok,ex:!!w.ex},null,t,a.nm);
  n.cov=cvTrim([op].concat(n.cov||[]),t);
  cvBump(n,'cov',t);cvBump(n,'cov:v',t);if(w.ex)cvBump(n,'cov:ex',t);else if(w.ok)cvBump(n,'cov:clean',t);if(w.ok)cvBump(n,'cov:sway',t);
  commit(n);S.cvShow=id;S.ibFresh=id;render();setTimeout(()=>{if(S.ibFresh===id)S.ibFresh=null;},1500);
  toast((w.ok?`Your agents leaned on ${list(op.np.map(nameOf))}: they will vote ${v>0?'for':'against'}${w.ex?', but your agents were seen':''}.`:`The computer delegates took the envelopes and will vote as they always meant to${w.ex?', and your agents were seen':''}.`)+xw);
}

/* the desk: whether today may ask for a covert operation, a military mission or a bureau upgrade */
function cvDeskOk(n){const now=Date.now();if(!n||!n.name||(n.founded||0)>now-CV_NEW)return false;return allNations().some(x=>!x.me&&!cvProtected(x,now));}
function ibMilOk(n){return !!(n&&n.name)&&allNations().some(x=>!x.me);}

/* ── saved fields ── */
NORM_HOOKS.push((n,d)=>{
  if(!d)return;const num=v=>typeof v==='number'&&isFinite(v),idOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
  if(Array.isArray(d.ag)){const out=[],seen=new Set();for(const a of d.ag.slice(0,12)){if(!a||!Number.isInteger(a.i)||a.i<0||a.i>11||seen.has(a.i))continue;seen.add(a.i);const o={i:a.i};
    if(Number.isInteger(a.g)&&a.g>0)o.g=Math.min(a.g,9999);if(Number.isInteger(a.x)&&a.x>0)o.x=Math.min(a.x,999);if(num(a.r)&&a.r>0)o.r=a.r;if(a.h===1)o.h=1;if(a.l===1)o.l=1;if(Object.keys(o).length>1)out.push(o);}
    if(out.length)n.ag=out;}
  if(d.bu&&typeof d.bu==='object'&&!Array.isArray(d.bu)){const o={};for(const k of BU_KEYS){const v=d.bu[k];if(Number.isInteger(v)&&v>0)o[k]=Math.min(v,5);}if(Object.keys(o).length)n.bu=o;}
  const w=d.buw;if(w&&(BU[w.k]||w.k==='chief')&&num(w.s)&&num(w.d)&&w.d>w.s&&w.d-w.s<=2*DAY){
    /* tier III (x 3, the Station Chief k chief among it): the bureau's tier III part reads it */
    if(w.x===3){const o=bu3NormJob(w);if(o)n.buw=o;}
    else if(!BU[w.k]){}
    /* tier II (x 2): a block u 1-5 of the department's line, or the refit itself (u 0, ln the line chosen) */
    else if(w.x===2){if(BU2[w.k]&&Number.isInteger(w.u)&&w.u>=0&&w.u<=5&&(w.u>0||Object.hasOwn(BU2[w.k].lines,w.ln))){const o={k:w.k,u:w.u,s:w.s,d:w.d,x:2};if(!w.u)o.ln=w.ln;const p=paidClean(w.p,buJobCost(o));if(p)o.p=p;n.buw=o;}}
    else if(Number.isInteger(w.u)&&w.u>=1&&w.u<=5){const o={k:w.k,u:w.u,s:w.s,d:w.d};const p=paidClean(w.p,buCost(w.k,w.u-1));if(p)o.p=p;n.buw=o;}}
  const l=d.bul;if(l&&l.x===3&&(BU[l.k]||l.k==='chief')&&Number.isInteger(l.u)&&num(l.t)){n.bul={k:l.k,u:clamp(l.u,0,5),t:l.t,x:3};if(!l.u&&typeof l.ln==='string'&&/^[a-z]{2,8}$/.test(l.ln))n.bul.ln=l.ln;}
  else if(l&&BU[l.k]&&Number.isInteger(l.u)&&num(l.t)){if(l.x===2&&BU2[l.k]){n.bul={k:l.k,u:clamp(l.u,0,5),t:l.t,x:2};if(!l.u&&Object.hasOwn(BU2[l.k].lines,l.ln))n.bul.ln=l.ln;}else n.bul={k:l.k,u:clamp(l.u,1,5),t:l.t};}
  /* the lines chosen and their tier II blocks, and the land credits told */
  if(d.bln&&typeof d.bln==='object'&&!Array.isArray(d.bln)){const o={},b={};for(const k of BU2_KEYS){const ln=d.bln[k];if(typeof ln!=='string'||!Object.hasOwn(BU2[k].lines,ln))continue;o[k]=ln;const v=d.bu2&&d.bu2[k];if(Number.isInteger(v)&&v>0)b[k]=Math.min(v,5);}
    if(Object.keys(o).length)n.bln=o;if(Object.keys(b).length)n.bu2=b;}
  if(Number.isInteger(d.bcr)&&d.bcr>0)n.bcr=Math.min(d.bcr,BU_CR_MAX);
  /* tier III: its lines and blocks (n.bl3, n.bu3), the Station Chief (n.bch) and the defectors (n.agd) */
  buT3Norm(n,d);
  if(Array.isArray(d.cvC)){const a=d.cvC.filter(x=>x&&typeof x.k==='string'&&/^[a-z0-9]{1,12}$/.test(x.k)&&idOk(x.by)&&['x','r','t'].includes(x.d)&&num(x.t)).slice(-30).map(x=>{const o={k:x.k,by:x.by,ai:Number.isInteger(x.ai)&&x.ai>=0&&x.ai<12?x.ai:0,d:x.d,t:x.t};if(Number.isInteger(x.ag)&&x.ag>0)o.ag=Math.min(x.ag,9999);if(x.pd===1)o.pd=1;if(x.f===1)o.f=1;return o;});if(a.length)n.cvC=a;}
  if(Array.isArray(d.cvJ)){const a=d.cvJ.filter(k=>typeof k==='string'&&/^[a-z0-9]{1,12}$/.test(k)).slice(-60);if(a.length)n.cvJ=a;}
  if(Array.isArray(d.mh)){const a=d.mh.filter(h=>h&&typeof h.k==='string'&&h.k.length>0&&h.k.length<=12&&num(h.t)).slice(-30).map(h=>{const o={k:h.k,t:h.t,ok:h.ok===1?1:0};if(idOk(h.by))o.by=h.by;if(typeof h.bn==='string')o.bn=h.bn.slice(0,40);return o;});if(a.length)n.mh=a;}
  if(d.ifl&&typeof d.ifl==='object'&&!Array.isArray(d.ifl)){const o={};for(const [id,f] of Object.entries(d.ifl).slice(0,IFL_MAX)){if(!idOk(id))continue;const c=iflClean(f);if(c)o[id]=c;}if(Object.keys(o).length)n.ifl=o;}
});

/* ── the page: the roster, the bureau's departments, and four tabs ── */
function ibRosterHTML(n,now){
  const R=agRoster(n),me=myId(),pl=alliesOf(me).some(id=>{const y=findNation(id);return y&&!y.npc;}),wait=Math.max(0,cvNextAt(n,now)-now),young=(n.founded||0)>now-CV_NEW,ch=ibChatter(n,now),L=buLv(n,'listen',now),top=agTopLv(n);
  const cards=R.map(a=>{
    const s=agStatus(n,a,now),pct=a.lv>=top?100:Math.round(clamp((a.x-AG_XP[a.lv-1])/(AG_XP[a.lv]-AG_XP[a.lv-1]),0,1)*100);let btns='';
    if(s.k==='held'&&s.c&&!s.c.mil){const d=ibDecision(s.c.op.tg,cvKey(me,s.c.op));if(d&&d.d==='r'&&!s.c.op.rs)btns+=`<button type="button" class="btn ghost sm" data-act="ib-ransom" data-id="${esc(s.c.op.id)}">Pay ${AG_RANSOM_G} goods ransom</button>`;}
    if(s.k!=='held')btns+=`<button type="button" class="linkish small" data-act="ib-home" data-i="${a.i}" aria-pressed="${!!a.h}">${a.h?'Back to the roster':'Home duty'}</button>`;
    if(pl&&s.k!=='held'&&!a.h&&!a.df)btns+=`<button type="button" class="linkish small" data-act="ib-lend" data-i="${a.i}" aria-pressed="${!!a.l}">${a.l?'Stop lending':'Lend to allies'}</button>`;
    btns+=agCardBtns(n,a,now,s);
    return `<li class="ib-ag is-${s.k}"><span class="ib-ag-ic sp-${a.sp}">${agIcon(a.sp)}</span><div class="ib-ag-b"><p class="ib-ag-n"><b>${esc(a.nm)}</b><span class="ib-lv">Level ${a.lv}</span></p><p class="ib-ag-sp" title="${esc(AG_SP[a.sp][0]+': better at '+AG_SP[a.sp][1])}">${esc(AG_SP[a.sp][0])}</p>${agCardTags(n,a,now)}
      <span class="ib-xp" role="img" aria-label="${esc(a.lv>=top?'Top level':`${a.x} experience; level ${a.lv+1} at ${AG_XP[a.lv]}`)}"><i style="width:${pct}%"></i></span><p class="ib-ag-st">${esc(s.txt)}</p>${btns?`<div class="ib-ag-a">${btns}</div>`:''}</div></li>`;}).join('');
  const chat=ch.length?`<button type="button" class="ib-pill warn" data-act="ib-tab" data-t="def">${esc(L?`Chatter: ${ch[0].nm}`:'Chatter: a foreign service')}</button>`:'';
  return `<section class="ib-roster" aria-labelledby="ib-roster-h"><div class="ib-rh"><h2 class="lbl-h" id="ib-roster-h">Your agents</h2><span class="ib-next">Next covert operation: <b>${young?`from ${esc(fmtDate((n.founded||0)+CV_NEW))}`:wait?`in ${esc(fmtDur(wait))}`:esc(cvReadyWords(n,now))}</b></span>${chat}</div><ul class="ib-ags">${cards}</ul></section>`;
}
/* the bureau's tier III on the roster: tags on an agent's card (a defector, the Station Chief), its buttons, and the
   words for an operation that is ready (Sleeper Cells: a second one banked). Nothing before tier III */
function agCardTags(n,a,now){return '';}
function agCardBtns(n,a,now,s){return '';}
function cvReadyWords(n,now){return 'ready';}
/* the bureau's tier III, which game/parts/js/2026-12-16-bureau-tier-three.js fills in: the saved fields it keeps, a
   department's row once its tier II is complete ('' for the tier II row), words for the panel's count, its intro and the
   pills, and the Station Chief's row below the departments */
function buT3Norm(n,d){}
function buT3Row(n,k,now,w,ic){return '';}
function buT3Count(n,now){return '';}
function buT3Intro(n,now){return '';}
function buT3Pills(n,now){return [];}
function buT3Foot(n,now,w){return '';}
/* lines for 'Your defences' (the Cipher Room, the Field Network) */
function buT3Def(n,now){return [];}
function ibBureauHTML(n,now){
  const w=n.buw&&n.buw.d>now?n.buw:null,have=buAll(n,now),have2=bu2All(n,now),open=S.ibBuOpen!=null?S.ibBuOpen:false,cr=buCredits(n);
  const sum=BU_KEYS.map(k=>[k,buLv(n,k,now)]).filter(([,L])=>L).map(([k,L])=>`${BU[k].n}: ${buNowText(n,k,L).replace(/\.$/,'')}`);
  for(const k of BU2_KEYS){const ln=buLine(n,k,now),b=bu2Lv(n,k,now);if(ln)sum.push(`${BU2[k].lines[ln].n}${b?`, ${b} of 5 tier II`:''}`);}
  sum.push(...buT3Pills(n,now));
  const crTag=i=>i>=3?' · +1 land credit':'';
  const rows=BU_KEYS.map(k=>{
    const U=BU[k],L=buLv(n,k,now),wip=w&&w.k===k,T2=BU2[k]&&L>=5,ln=T2?buLine(n,k,now):'',b=ln?bu2Lv(n,k,now):0,refit=wip&&w.x===2&&!w.u;
    const ic=`<span class="xu-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${U.ic}"/></svg></span>`;
    if(ln&&b>=5){const r3=buT3Row(n,k,now,w,ic);if(r3)return r3;}
    if(!T2){
      const nx=L<5?L:-1,q=nx>=0?U.req[nx]:null,hv=q?xuHave(n,q,now):{},why=nx>=0?buWhy(n,k,now):'';
      const blocks=Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<L?' on':wip&&i===L?' wip':''}"></i>`).join('');
      let need='';
      if(nx>=0)need=!q?'<span class="xu-need ok">Open to everyone</span>':hv?`<span class="xu-need ok">Needs ${esc(xuReqText(q))}: ${esc(cityLabel(n,hv.c))} has one</span>`
        :`<span class="xu-need no">Needs ${esc(xuReqText(q))}${q.k.every(b=>!bldUnlocked(n,b))?`, which opens at ${esc(fmtPopShort(Math.min(...q.k.map(bldUnlockAt))))} people`:''}. ${dlReqBtn(n,q)}</span>`;
      const btn=nx<0?'':wip?'<span class="xp-pill sm">In training</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="ib-up" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
      return `<li class="xu-row${L>=5?' done':''}" data-k="${k}">${ic}<div class="xu-b">
      <div class="xu-t"><b>${esc(U.n)}</b><span class="ugb xu-blk" role="img" aria-label="${L} of 5 blocks">${blocks}</span></div>
      ${L?`<p class="xu-now">${esc(buNowText(n,k,L))}</p>`:''}
      ${nx>=0?`<p class="xu-next">${esc(cap1(XU_COL[nx]))}: ${esc(buLvText(k,nx))} · ${esc(costText(buCost(k,nx)))} · ${XU_H[nx]} h${crTag(nx)}</p><div class="xu-f">${need}${btn}</div>${/^You need/.test(why)?dlShortHTML(buCost(k,nx),stockNow(n,now)):''}`:'<p class="xu-next">Every block fitted.</p>'}</div></li>`;}
    /* tier II: the refit's two lines, then the line's five blocks */
    const T=BU2[k],LN=ln?T.lines[ln]:null,why=bu2Why(n,k,now),short=/^You need/.test(why);
    const blocks=ln?Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]}${i<b?' on':wip&&w.x===2&&w.u===i+1?' wip':''}"></i>`).join(''):Array.from({length:5},(_,i)=>`<i class="ugb-${XU_COL[i]} on"></i>`).join('');
    const head=`<div class="xu-t"><b>${esc(ln?LN.n:U.n)}${ln?` <span class="tier-b" role="img" aria-label="Tier II" title="Tier II: ${esc(U.n)} refitted as ${esc(LN.n)}">II</span>`:''}</b><span class="ugb xu-blk" role="img" aria-label="${ln?`${b} of 5 tier II blocks`:'5 of 5 blocks'}">${blocks}</span></div>`;
    const now1=`<p class="xu-now">${esc(buNowText(n,k,L))}${ln&&b?' '+esc(bu2NowText(k,ln,b)):''}</p>`;
    let body='';
    if(refit)body=`<p class="xu-next">Refitting as ${esc(T.lines[w.ln].n)}, tier II.</p><div class="xu-f"><span class="xu-need ok">${esc(T.n)}: its five blocks start when the refit is done</span><span class="xp-pill sm">In training</span></div>`;
    else if(!ln){const pk=S.ibPick===k,c=bu2Cost(k,-1);
      body=`<p class="xu-next">Tier II: ${esc(T.n)} · ${esc(costText(c))} · ${BU2_REFIT_H} h · five more blocks follow</p><div class="xu-f"><span class="xu-need ok">All five blocks fitted</span><button type="button" class="btn xu-btn${why&&!short?' ghost':''}" data-act="ib-refit" data-k="${k}" aria-expanded="${pk}">${pk?'Not now':'Refit to tier II'}</button></div>`
        +(pk?`<div class="tier-pick xu-pick" id="ib-pick-${k}" role="group" aria-label="What ${esc(U.n)} becomes"><p class="hint">Choose one of two lines; the choice is for good. Its five tier II blocks then follow, each costing four times its tier I block and taking half as long again, and the department keeps everything it does now.${why&&!short?' '+esc(why):''}</p><ul class="tier-l">${Object.entries(T.lines).map(([lk,L])=>`<li><b>${esc(L.n)}</b><span class="hint">${esc(L.s)}</span><button type="button" class="btn small-btn" data-act="ib-fit" data-k="${k}" data-ln="${lk}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Refit as ${esc(L.n)}</button></li>`).join('')}</ul>${short?dlShortHTML(c,stockNow(n,now)):''}</div>`:'');}
    else if(b<5){const c=bu2Cost(k,b),bw=wip&&w.x===2&&w.u===b+1;
      const btn=bw?'<span class="xp-pill sm">In training</span>':`<button type="button" class="btn${why?' ghost':''} xu-btn" data-act="ib-up2" data-k="${k}"${why?` aria-disabled="true" title="${esc(why)}"`:''}>Upgrade</button>`;
      body=`<p class="xu-next">${esc(cap1(XU_COL[b]))} II: ${esc(bu2LvText(k,ln,b))} · ${esc(costText(c))} · ${bu2Hours(k,b)} h${crTag(b)}</p><div class="xu-f"><span class="xu-need ok">Tier II needs no building</span>${btn}</div>${short?dlShortHTML(c,stockNow(n,now)):''}`;}
    else body='<p class="xu-next">Every block fitted, tier II too.</p>';
    return `<li class="xu-row${ln?' xu-t2':''}${b>=5?' done':''}" data-k="${k}">${ic}<div class="xu-b">${head}${now1}${body}</div></li>`;}).join('');
  const ws=w?`<div class="xu-ws"><div class="xu-ws-t"><span><b>In training:</b> ${esc(buJobName(w,n))}</span><b>${esc(fmtDur(w.d-now))}</b></div><span class="bar exp-bar"><i style="width:${clamp((now-w.s)/(w.d-w.s)*100,0,100).toFixed(1)}%"></i></span><div class="xu-ws-f"><span class="hint">One department at a time.</span><button type="button" class="linkish small" data-act="ib-upc">Cancel</button></div></div>`:'';
  return `<details class="xu ib-bu" id="ib-bu"${open?' open':''}><summary><span class="eyebrow">The bureau’s departments</span><span class="xp-ot">${have} of ${BU_TOTAL} blocks${have2?` · ${have2} tier II`:''}${buT3Count(n,now)}${w?' · one in training':''}</span></summary>
    <p class="xu-intro">Six departments of five blocks. The first block is open to everyone; better ones need the right buildings in your cities. Every purple and gold block is worth a land credit${cr?` (${cr} so far)`:''}, and a department with all five can be refitted to tier II.${buT3Intro(n,now)}</p>
    ${sum.length?`<div class="xp-pills">${sum.map(t=>xpPill(esc(t),'rew')).join('')}</div>`:''}${ws}<ul class="xu-list">${rows}</ul>${buT3Foot(n,now,w)}</details>`;
}
const IB_TABS=[['ops','Operations'],['files','Files'],['def','Defence'],['rec','Record']];
function ibTabsHTML(t,badge){return `<div class="ib-tabs" role="tablist" aria-label="Intelligence">${IB_TABS.map(([k,l])=>`<button type="button" role="tab" class="ib-tab" id="ib-tab-${k}" data-act="ib-tab" data-t="${k}" aria-selected="${t===k}" aria-controls="ib-panel"${t===k?'':' tabindex="-1"'}>${l}${badge[k]?`<span class="ib-badge" aria-label="${badge[k]} to look at">${badge[k]}</span>`:''}</button>`).join('')}</div>`;}
function ibOddsDL(p,x,cost){return `<dl class="mp-dl cv-odds"><div><dt>Chance of success</dt><dd><span class="ib-ob" aria-hidden="true"><i style="width:${p}%"></i></span>${p}%</dd></div><div><dt>Chance of being exposed</dt><dd><span class="ib-ob x" aria-hidden="true"><i style="width:${x}%"></i></span>${x}%</dd></div><div><dt>Cost</dt><dd>${esc(costText(cost)||cvFreeWords())}, and an agent</dd></div></dl>`;}
/* the words for an operation that costs no materials (Front Companies at gold III, the bureau's tier III) */
function cvFreeWords(){return 'No materials';}
function ibOpsTab(n,now){
  const ts=cvTargetsOf(now),sw=cvSwayOk(n,now),asmOn=sw.why!=='local',asm=S.cvTg==='@asm'&&asmOn,me=myId();
  let sel=null;if(!asm){sel=ts.find(x=>x.id===S.cvTg&&!cvProtected(x,now))||ts.find(x=>cvRetal(x.id,n,now))||ts.find(x=>!cvProtected(x,now))||null;if(sel)S.cvTg=sel.id;}
  const kinds=asm?['v']:CV_KEYS.filter(q=>(q!=='c'&&q!=='r')||pgAvailable(n,'finance',now)).concat('w'),k=kinds.includes(S.cvK)?S.cvK:kinds[0];
  const R=agRoster(n).filter(a=>!a.h);if(S.ibAg!=null&&S.ibAg!==''&&!R.some(a=>a.i===+S.ibAg&&agFreeAt(n,a,now,me)<=now))S.ibAg='';
  const ag=agPick(n,k,now),rv=sel?cvRetal(sel.id,n,now):null,rvs=ts.map(x=>({x,e:cvRetal(x.id,n,now)})).filter(o=>o.e);
  const parts=a=>a.length?a.map(([l,v])=>`${v>0?'+':'−'}${Math.abs(v)} ${l}`).join(', '):'no modifiers';
  const rvH=rvs.map(o=>`<div class="cv-rv"><p><b>Retaliation:</b> ${esc(o.x.n.name)} was ${o.e.ex?'caught':'traced'} ${esc(cvVerbYou(o.e.op.k))}. Until ${fmtTime(o.e.rt+CV_RV)}${dayTail(o.e.rt+CV_RV,now)}, your first operation against them costs half, is 15 points likelier to succeed and 10 less likely to be exposed, and ignores the waiting time and heat.</p>${S.cvTg===o.x.id?'':`<button class="btn ghost" data-act="cv-rv" data-id="${esc(o.x.id)}">Target ${esc(o.x.n.name)}</button>`}</div>`).join('');
  const opts=(asmOn?`<option value="@asm"${asm?' selected':''}>The Regional Assembly (sway a vote)</option>`:'')+ts.map(x=>{const pr=cvProtected(x,now),h=heatOf(n,x.id,now);return `<option value="${esc(x.id)}"${sel&&x.id===sel.id?' selected':''}${pr?' disabled':''}>${esc(x.n.name)}${x.npc?' (computer)':' (player)'}${pr?', protected while new':''}${cvRetal(x.id,n,now)?', retaliation':''}${h?`, heat ${h}`:''}</option>`;}).join('');
  const tgH=ts.length||asmOn?`<div class="field cv-field"><label class="lbl-h" for="cv-tg">Target</label><select class="input" id="cv-tg">${opts}</select></div>`:'<p class="muted">There is nobody else in the region to spy on.</p>';
  const ht=sel?heatOf(n,sel.id,now):0;
  const heatH=sel?`<div class="ib-heat"><span>Heat with ${esc(sel.n.name)}</span><span class="ib-hbar" role="img" aria-label="Heat ${ht} of ${HEAT_MAX}"><i class="${ht>=HEAT_MAX?'hot':ht>=60?'warm':''}" style="width:${Math.min(100,ht)}%"></i></span><b>${ht}</b></div>`:'';
  const kn=q=>q==='w'?'Military mission':CV_KINDS[q].n,kc=q=>q==='w'?'A d20, no cost':costText(cvOpCost(q,q!=='v'&&!!rv))||cvFreeWords();
  const kindsH=`<p class="lbl-h" id="cv-k-l" style="margin-top:16px">Operation</p><div class="cv-kinds" role="group" aria-labelledby="cv-k-l">${kinds.map(q=>`<button type="button" class="cv-k" data-act="cv-k" data-k="${q}" aria-pressed="${q===k}"><b>${esc(kn(q))}</b><span>${esc(kc(q))}</span></button>`).join('')}</div>`;
  const auto=S.ibAg==null||S.ibAg==='';
  const chips=`<p class="lbl-h" style="margin-top:16px">Agent</p><div class="ib-chips" role="group" aria-label="Agent"><button type="button" class="ib-chip" data-act="ib-ag" data-i="" aria-pressed="${auto}">Best for the job${auto&&ag?`: ${esc(ag.nm)}`:''}</button>${R.map(a=>{const f=agFreeAt(n,a,now,me)<=now,fit=agFits(a,k);return `<button type="button" class="ib-chip sp-${a.sp}${fit?' fit':''}" data-act="ib-ag" data-i="${a.i}" aria-pressed="${!auto&&+S.ibAg===a.i}"${f?'':' disabled'} title="${esc(AG_SP[a.sp][0]+', level '+a.lv+(fit?', suited to this':'')+(f?'':', not ready'))}">${agIcon(a.sp)}<span>${esc(a.nm)}</span><small>${a.lv}${fit?' ★':''}</small></button>`;}).join('')}</div>`;
  const P=sel&&k!=='w'?ibPartners(n,sel,now):[];if(S.ibJn&&!P.some(p=>p.ok&&ibJnKey(p)===S.ibJn))S.ibJn='';const jn=S.ibJn?P.find(p=>ibJnKey(p)===S.ibJn):null;
  const jH=P.length?`<div class="field ib-jf"><label class="lbl-h" for="ib-jn">Joint operation</label><select class="input" id="ib-jn"><option value="">On your own</option>${P.map(p=>`<option value="${esc(ibJnKey(p))}"${S.ibJn===ibJnKey(p)?' selected':''}${p.ok?'':' disabled'}>${esc(p.c?`With help from ${p.nm}, a computer ally${p.ok?'':`, again in ${fmtDur(p.next-now)}`}`:`With ${p.nm}’s agent ${p.a.nm}, level ${p.a.lv}${p.ok?'':`, busy for ${fmtDur(p.next-now)}`}`)}</option>`).join('')}</select><p class="hint">An ally’s lent agent adds 12 and its experience, and makes exposure 5 less likely; a computer ally adds 8. If it is exposed, both are named and the blame is shared.</p></div>`:'';
  const fx=k==='w'?'A spy reads their army. Your agent rolls a twenty-sided die: the higher the roll, the more it brings home, from their files to a weak spot in their defences for your next attack.':asm?CV_KINDS.v.d:(sel&&sel.npc&&!['c','g'].includes(k)?`${CV_KINDS[k].d} Against a computer-run nation only your own gains and the newspaper story apply.`:CV_KINDS[k].d);
  let odds='',launch='',why='';
  if(k==='w'){
    const sp=sel?spyParts(n,sel.n,ag):[],mod=sp.reduce((s,p)=>s+p[1],0),sh=S.spyRolling?null:S.spyShow,dv=S.spyRolling?'…':sh?sh.r:null,dc=S.spyRolling?'rolling':sh?(sh.r===20?'crit-hi':sh.r===1?'crit-lo':''):'',a2=agents(n,now);
    why=!sel?'Choose a target.':!ag?(a2.next?`No agent is ready. The next one is free in ${fmtDur(a2.next)}.`:'Every agent is on home duty. Call one back on the roster.'):typeof cspBlock==='function'?cspBlock(n,sel,'w',now):'';
    odds=`<div class="ib-die">${dieHTML(dv,dc)}<p class="hint">Your agent rolls a d20${mod?` ${mod>0?'+':'−'} ${Math.abs(mod)}`:''}${sp.length?`: ${esc(sp.map(p=>`${p[1]>0?'+':'−'}${Math.abs(p[1])} ${p[0]}`).join(', '))}`:''}. A natural 1 is always caught and a natural 20 always succeeds. It costs nothing but the agent’s time.</p></div><ol class="odds">${INTEL_TABLE.map(([r,l,q])=>`<li class="${sh&&sh.k===q?'hit':''}"><b>${r}</b><span>${l}</span></li>`).join('')}</ol>`;
    launch=`<button class="btn" data-act="ib-mil"${why||S.spyRolling?' disabled':''}>Roll the die</button>`;
  }else if(asm){
    const o=cvSwayOdds(n,ag);why=cvSwayWhy(n,now,sw);
    odds=`<p class="ib-res">At the vote: <b>“${esc((sw.st&&sw.st.cur&&sw.st.cur.ti)||'')}”</b></p>${ibOddsDL(o.p,o.x,cvOpCost('v',false))}<details class="ib-why"><summary>Why these odds</summary><p class="hint cv-parts">Success: 45% base${o.b?`, +${o.b} your agent`:''}. Exposure: 40% base${o.cv?`, −${o.cv} diplomatic cover`:''}. The Assembly’s clerks roll for it, and only computer nations that have not voted yet can be swayed, two at most.</p></details>`;
    const off=why||S.ibBusy?' disabled':'';launch=`<button class="btn" data-act="ib-sway" data-v="1"${off}>Sway it: for</button><button class="btn ghost" data-act="ib-sway" data-v="-1"${off}>Sway it: against</button>`;
  }else if(sel){
    const od=cvOdds(n,sel,k,!!rv,{ag,jn:jn&&jn.ok?jn:null,now}),cost=cvOpCost(k,!!rv);why=cvBlock(n,sel,k,now);
    odds=`${ibOddsDL(od.p,od.x,cost)}<details class="ib-why"><summary>Why these odds</summary><p class="hint cv-parts">Success: ${esc(CV_KINDS[k].base+'% base, '+parts(od.ps))}. Exposure: ${esc((30+CV_KINDS[k].xb)+'% base, '+parts(od.px))}. Exposure is rolled separately: an operation can succeed and still be exposed.</p></details>`;
    launch=`<button class="btn" data-act="cv-launch"${why?' disabled':''}>Launch the operation</button>`;
  }else{why=cvBlock(n,null,k,now);launch='<button class="btn" data-act="cv-launch" disabled>Launch the operation</button>';}
  const shown=(n.cov||[]).find(o=>o.id===S.cvShow);
  const res=k==='w'?(S.spyRolling?'<p class="muted">Your agent slips across the border…</p>':S.spyShow?reportHTML(S.spyShow):''):(shown?cvReport(shown,true):'');
  const plan=`<section class="dip-sec"><h2 class="h2">Plan an operation</h2><div class="spy-card cv-card ib-plan">${rvH}${tgH}${heatH}${kindsH}${chips}${jH}<p class="cv-fx">${esc(fx)}</p>${sel&&typeof cspLine==='function'?cspLine(n,sel,k,now):''}${odds}
    ${S.cvMsg?`<p class="war-msg" style="margin-top:12px">${esc(S.cvMsg)}</p>`:''}<div class="row ib-go" style="margin-top:14px">${launch}</div>${why&&!S.cvMsg?`<p class="hint" style="margin-top:8px">${esc(why)}</p>`:''}
    <div id="cv-result" aria-live="polite" style="margin-top:16px">${res}</div></div></section>`;
  const board=ibBoard(n,now,sel);
  return `<div class="ib-grid"><div class="ib-col">${plan}${cvMineSection(now)}</div><div class="ib-col">${board?`<section class="dip-sec"><h2 class="h2">The region board</h2>${board}</section>`:''}</div></div>`;
}
/* the region board: every nation pinned where its capital lies on the map; red string between a nation caught spying
   and its target in the last 14 days, and a ring for your heat with each.
   - The nations are the map's own (territory()): a nation whose last capital fell has left the map, and the board with
     it, as has one whose capital waits on another nation's earlier claim. Until 16 Dec 2026 the board pinned every
     record with a capital, so fallen nations stood where their capitals had been (VIT-EQGBQ).
   - A click picks the pin nearest it (ibNear), so a crowded corner needs no aim, and the pin it would pick is ringed
     and named while the pointer is over the board. Names never catch the pointer, and only yours and your target's
     may cover another pin or name (ibLabels): any other is left to its ring and the pointer. */
function ibBoard(n,now,sel){
  const me=myId(),T=territory(),xs=allNations().map(x=>{const i=T.byId[x.id];return {x,c:i===undefined?-1:T.list[i].cap};}).filter(o=>o.c>=0);if(xs.length<2)return '';
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const o of xs){const cx=MAP.cx[o.c],cy=MAP.cy[o.c];if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;}
  const W=420,H=270,pad=26,s=Math.min((W-2*pad)/Math.max(1,x1-x0),(H-2*pad)/Math.max(1,y1-y0)),ox=(W-(x1-x0)*s)/2,oy=(H-(y1-y0)*s)/2,f=v=>v.toFixed(1);
  const P=new Map(xs.map(o=>[o.x.id,{x:ox+(MAP.cx[o.c]-x0)*s,y:oy+(MAP.cy[o.c]-y0)*s,o:o.x}]));
  const seen=new Set();let str='';
  for(const e of cvIndex().all){if(!e.ex||now-e.op.t>14*DAY)continue;const a=P.get(e.by),b=P.get(e.op.tg);if(!a||!b||a===b)continue;const key=e.by+'>'+e.op.tg;if(seen.has(key))continue;seen.add(key);
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2+Math.min(36,Math.hypot(b.x-a.x,b.y-a.y)/5);
    str+=`<path class="ib-str" d="M${f(a.x)} ${f(a.y)}Q${f(mx)} ${f(my)} ${f(b.x)} ${f(b.y)}"><title>${esc(`${e.bn} was caught ${cvVerb(e.op.k)} ${e.op.tn}`)}</title></path>`;}
  let rings='',pins='';const H2=new Map();
  for(const [id,p] of P){if(id===me)continue;const h=heatOf(n,id,now);H2.set(id,h);if(h>0)rings+=`<circle class="ib-ring${h>=HEAT_MAX?' hot':''}" cx="${f(p.x)}" cy="${f(p.y)}" r="${f(10+Math.min(HEAT_MAX,h)/5)}"/>`;}
  const labs=ibLabels(P,me,sel,H2,W,H);
  for(const [id,p] of P){const x=p.o,isMe=id===me,on=!!(sel&&sel.id===id),prot=!isMe&&cvProtected(x,now),h=H2.get(id)||0,cls='ib-pin'+(isMe?' me':x.npc?' npc':' pl')+(on?' on':'')+(prot?' prot':'');
    const t=`${x.n.name}${isMe?' (you)':x.npc?' (computer)':' (player)'}${h?`, heat ${h}`:''}${prot?', protected while new':''}`;
    pins+=isMe||prot?`<g class="${cls}"><circle cx="${f(p.x)}" cy="${f(p.y)}" r="6"/><title>${esc(t)}</title></g>`
      :`<g class="${cls}" role="button" tabindex="0" data-act="ib-pick" data-id="${esc(id)}" data-nm="${esc(x.n.name)}"${labs.has(id)?' data-lab="1"':''} aria-label="${esc('Target '+t)}"><circle cx="${f(p.x)}" cy="${f(p.y)}" r="${on?8:6}"/><title>${esc(t)}</title></g>`;}
  const names=[...labs].map(([id,b])=>`<text class="ib-lab" x="${f(b.x)}" y="${f(b.y)}" text-anchor="middle">${esc(P.get(id).o.n.name)}</text>`).join('');
  return `<div class="ib-board"><svg viewBox="0 0 ${W} ${H}" role="group" data-act="ib-board" aria-label="The region’s nations, pinned where their capitals lie">${str}${rings}${pins}<g class="ib-labs" aria-hidden="true">${names}<text class="ib-lab ib-hov" text-anchor="middle"></text></g></svg><p class="ib-board-k"><span><i class="k-me"></i>You</span><span><i class="k-pl"></i>Players</span><span><i class="k-npc"></i>Computer nations</span><span><i class="k-str"></i>Caught spying, 14 days</span><span><i class="k-ring"></i>Your heat</span></p></div>`;
}
/* a name on the board: above its pin, or below it, kept inside the board. The names are in the board's monospaced face,
   11 units high, so a character is about IB_CH units wide */
const IB_CH=6.6;
function ibLabelBox(p,nm,W,below){const w=String(nm).length*IB_CH+4,x=Math.min(W-w/2,Math.max(w/2,p.x)),y=below?p.y+19:p.y-11;return {x,y,x0:x-w/2,x1:x+w/2,y0:y-9,y1:y+3};}
/* which pins are named, and where: yours and your target's always, then each nation you have heat with, the hottest
   first, only where its name covers no other name and no other nation's pin (id → ibLabelBox) */
function ibLabels(P,me,sel,H2,W,H){
  const must=id=>id===me||!!(sel&&sel.id===id),rank=id=>id===me?0:must(id)?1:2;
  const ids=[...P.keys()].filter(id=>must(id)||(H2.get(id)||0)>0).sort((a,b)=>rank(a)-rank(b)||(H2.get(b)||0)-(H2.get(a)||0));
  const out=new Map(),over=(b,q)=>b.x0<q.x1&&q.x0<b.x1&&b.y0<q.y1&&q.y0<b.y1;
  for(const id of ids){const p=P.get(id),nm=p.o.n.name;let pick=null;
    for(const below of [false,true]){const b=ibLabelBox(p,nm,W,below);if(b.y0<0||b.y1>H)continue;
      if([...out.values()].some(q=>over(b,q)))continue;
      if(!must(id)&&[...P].some(([j,q])=>j!==id&&q.x+5>b.x0&&q.x-5<b.x1&&q.y+5>b.y0&&q.y-5<b.y1))continue;
      pick=b;break;}
    if(!pick&&must(id))pick=ibLabelBox(p,nm,W,p.y-20<0);
    if(pick)out.set(id,pick);}
  return out;
}
/* the pickable pin nearest a point on the board (client coordinates), within IB_NEAR board units: {g, x, y} or null.
   The pins' places are read once for each drawing of the board */
const IB_NEAR=22,IB_PTS=new WeakMap();
function ibNear(svg,X,Y){
  const m=svg&&svg.getScreenCTM&&svg.getScreenCTM();if(!m)return null;
  const q=new DOMPoint(X,Y).matrixTransform(m.inverse());
  let L=IB_PTS.get(svg);if(!L){L=[...svg.querySelectorAll('g[data-act="ib-pick"]')].map(g=>{const c=g.querySelector('circle');return {g,x:+c.getAttribute('cx'),y:+c.getAttribute('cy')};});IB_PTS.set(svg,L);}
  let best=null,bd=IB_NEAR*IB_NEAR;for(const o of L){const d=(o.x-q.x)**2+(o.y-q.y)**2;if(d<bd){bd=d;best=o;}}
  return best;
}
/* the pointer over the board: the pin a click would pick is ringed (.near) and, unless its name is already shown, named.
   Over your own pin or a protected one, nothing is */
let IB_HOV=null;
function ibHover(svg,e){
  let o=null;if(svg){const p=e.target.closest('.ib-pin');if(!p||p.matches('[data-act="ib-pick"]'))o=ibNear(svg,e.clientX,e.clientY);}
  const g=o&&o.g;if(IB_HOV&&IB_HOV.g===g)return;
  if(IB_HOV){IB_HOV.g.classList.remove('near');IB_HOV.svg.classList.remove('near');const t=IB_HOV.svg.querySelector('.ib-hov');if(t)t.classList.remove('on');}
  IB_HOV=null;if(!g)return;
  g.classList.add('near');svg.classList.add('near');IB_HOV={svg,g};
  const t=svg.querySelector('.ib-hov');if(!t||g.dataset.lab)return;
  const b=ibLabelBox(o,g.dataset.nm||'',svg.viewBox.baseVal.width,o.y-20<0);
  t.textContent=g.dataset.nm||'';t.setAttribute('x',b.x.toFixed(1));t.setAttribute('y',b.y.toFixed(1));t.classList.add('on');
}
document.addEventListener('pointermove',e=>{const svg=e.target&&e.target.closest?e.target.closest('.ib-board svg'):null;if(svg||IB_HOV)ibHover(svg,e);},{passive:true});
function ibFilesTab(n,now){
  const F=n.ifl||{},ids=Object.keys(F).sort((a,b)=>(F[b].t||0)-(F[a].t||0)),open=S.ibFile&&F[S.ibFile]?S.ibFile:ids[0];
  if(!ids.length)return `<section class="dip-sec"><h2 class="h2">Files</h2><div class="spy-card ib-empty"><p>No files yet. Gather intelligence on a nation, bribe one of its ministers or read its army on a military mission, and what you learn is kept here, with the date you learned it.</p><div class="row" style="margin-top:12px"><button class="btn ghost" data-act="ib-gather" data-id="${esc(S.cvTg&&S.cvTg!=='@asm'?S.cvTg:'')}">Gather intelligence</button></div></div></section>`;
  const list_=ids.map(id=>{const f=F[id],x=findNation(id),nm=x?x.n.name:f.nm||'A nation',h=heatOf(n,id,now);return `<li><button type="button" class="ib-fl${id===open?' on':''}" data-act="ib-file" data-id="${esc(id)}" aria-pressed="${id===open}"><span class="ib-fl-f">${x&&x.n.flag?flagSVG(x.n.flag,''):''}</span><span class="ib-fl-n"><b>${esc(nm)}</b><small>Updated ${esc(rel(f.t))}${h?` · heat ${h}`:''}</small></span></button></li>`;}).join('');
  return `<div class="ib-files"><section class="dip-sec ib-fls"><h2 class="h2">Files</h2><ul class="ib-fll">${list_}</ul></section><section class="dip-sec ib-fd" aria-live="polite">${ibFileDetail(n,open,now)}</section></div>`;
}
function ibFileDetail(n,id,now){
  const f=ibFile(n,id),x=findNation(id),nm=x?x.n.name:f.nm||'A nation',none='<p class="muted">Nothing on file.</p>';
  const sec=(h,t,body)=>`<div class="ib-fs"><h3 class="lbl-h">${h}${t?`<span class="ib-age">${esc(rel(t))}</span>`:''}</h3>${body}</div>`;
  const a=f.a?`<dl class="mp-dl">${f.a.b!=null?`<div><dt>Army</dt><dd>${f.a.b.toLocaleString('en-US')} ${f.a.b===1?'brigade':'brigades'}</dd></div>`:''}${f.a.rd!=null?`<div><dt>Readiness</dt><dd>${f.a.rd} of ${f.a.mx}</dd></div>`:''}<div><dt>Defence spending</dt><dd>${f.a.dp}% of the budget</dd></div><div><dt>Alliance</dt><dd>${esc(f.a.al||'None')}</dd></div><div><dt>Wars</dt><dd>${f.a.w}</dd></div></dl>`:none;
  const s=f.s?`<dl class="mp-dl">${RES.map((q,i)=>`<div><dt>${RES_INFO[q][0]}</dt><dd>${(f.s.v[i]||0).toLocaleString('en-US')}</dd></div>`).join('')}</dl>${f.s.sd?'<p class="hint">Their spare output a day: computer nations keep no stockpile.</p>':''}`:none;
  const c=f.c&&(f.c.m||f.c.gs)?`${f.c.m?`<ul class="ib-cab">${f.c.m.map(([k,mn,lo])=>`<li><span>${esc(PF[k]?cap1(PF[k][2]):k)}</span><b>${esc(mn)}</b>${lo!=null?`<span class="ib-lo${lo<40?' low':''}">loyalty ${lo}</span>`:''}</li>`).join('')}</ul>`:''}${f.c.gs?`<p class="cv-gossip">“${esc(f.c.gs)}”</p><p class="hint">From ${esc(f.c.mn||'a minister')}, ${esc(rel(f.c.gt||f.c.t))}.</p>`:''}`:none;
  const d=f.d?(f.d.n?`<p>${f.d.n} ${f.d.n===1?'trade deal':'trade deals'}${f.d.p.length?`, with ${esc(list(f.d.p))}`:''}.</p>`:'<p>No trade deals.</p>'):none;
  const u=f.u?(f.u.l.length?`<ul class="ib-bl">${f.u.l.map(([k,cn,dt])=>`<li><b>${esc(BUILDINGS[k].n)}</b> in ${esc(cn)}, ${dt>now?`ready ${esc(fmtDate(dt))}`:'finished since'}</li>`).join('')}</ul>`:'<p>Nothing under construction.</p>'):(x&&x.npc?'<p class="muted">Computer nations’ building sites are not on file.</p>':none);
  const v=f.v?`<p>On “${esc(f.v.ti)}”: <b>${f.v.x===1?'for':f.v.x===-1?'against':f.v.x===0?'abstaining':'not voted yet'}</b>${x&&x.npc&&f.v.x!=null?', as they mean to vote':''}.</p>`:none;
  const ops=(n.cov||[]).filter(o=>o.tg===id),inc=cvAgainst(n,14).filter(e=>e.by===id&&(e.ok||e.ex)),mo=ibMoles(n,id,now).length,h=heatOf(n,id,now);
  const hist=`<p>${ops.length?`${ops.length} of your recent operations were against them, ${ops.filter(o=>cvRoll(o).ok).length} successful.`:'None of your recent operations were against them.'}${inc.length?` They ran ${inc.length} known ${inc.length===1?'operation':'operations'} against you in the last 14 days.`:''}${mo?' You have a double agent in their service.':''}</p>`;
  return `<div class="ib-fh"><span class="ib-fl-f lg">${x&&x.n.flag?flagSVG(x.n.flag,'Flag of '+nm):''}</span><div class="ib-fh-t"><p class="eyebrow">File</p><h2 class="h2">${x?nationLink(x.id,nm,x.me):esc(nm)}</h2><p class="hint">Heat ${h} · updated ${esc(rel(f.t||now))}</p></div>${x&&!x.me?`<button class="btn ghost sm" data-act="ib-gather" data-id="${esc(id)}">Gather intelligence</button>`:''}</div>
    ${sec('Army',f.a&&f.a.t,a)}${sec(f.s&&f.s.sd?'Spare output':'Stockpile',f.s&&f.s.t,s)}${sec('Cabinet',f.c&&f.c.t,c)}${sec('Trade',f.d&&f.d.t,d)}${sec('Building sites',f.u&&f.u.t,u)}${sec('In the Assembly',f.v&&f.v.t,v)}${sec('Between you',0,hist)}`;
}
function ibDefTab(n,now){
  const me=myId(),G=agRoster(n).filter(a=>a.h),gs=G.slice(0,3).reduce((s,g)=>s+(g.lv>=3?4:3),0),P=pol(n),L=buLv(n,'listen',now),def=[];
  if(P.counterIntel)def.push(['Counter-Intelligence Bureau','−15 success, +15 exposure']);if(P.surveillance)def.push(['Mass surveillance','−5 success, +5 exposure']);
  const s0=bldSpy(me,0),s1=bldSpy(me,1);if(s0)def.push(['Secret Police Headquarters',`−${Math.abs(s0)} success`]);if(s1)def.push(['Free Press Tower',`+${Math.abs(s1)} exposure`]);
  if(gs)def.push([`${G.length} ${G.length===1?'agent':'agents'} on home duty`,`−${gs} success, +${gs} exposure`]);if(L>1)def.push(['Listening post',`+${3*(L-1)} exposure`]);
  def.push(...buT3Def(n,now));
  const defH=`<section class="dip-sec"><h2 class="h2">Your defences</h2><div class="spy-card"><p class="hint">What a foreign operation against you is up against, besides your safety.</p>${def.length?`<dl class="mp-dl">${def.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`:'<p class="muted" style="margin-top:8px">Nothing yet. Put agents on home duty on the roster above, pass a Counter-Intelligence Bureau, or build a listening post at the bureau.</p>'}</div></section>`;
  const C=ibCaptives(n,now);
  const capH=C.length?`<section class="dip-sec"><h2 class="h2">Captured agents</h2><ul class="ib-caps">${C.map(c=>{const e=c.e,L2=ibRec(e.by),nm=L2?agNameAt(L2,e.op.ai|0,e.op.ag|0):'An agent';
      const st=c.d?(c.d.d==='x'?(c.d.f?'Refused to be turned, and was expelled.':'Expelled.'):c.d.d==='r'?(c.d.pd?`Ransom paid: ${AG_RANSOM_G} goods.`:`Held for a ransom of ${AG_RANSOM_G} goods until ${fmtTime(e.op.t+AG_RANSOM)}${dayTail(e.op.t+AG_RANSOM,now)}.`):'Turned, and sent home as if nothing had happened.'):c.open?`In your cells until ${fmtTime(c.until)}${dayTail(c.until,now)}. Decide before then.`:'Sent home.';
      const act=c.open?`<div class="ib-cap-a"><button class="btn ghost sm" data-act="ib-cap" data-k="${esc(e.key)}" data-d="x">Expel</button><button class="btn ghost sm" data-act="ib-cap" data-k="${esc(e.key)}" data-d="r">Ask a ransom</button>${ibUnturnable(e.by)?'<button class="btn sm" disabled title="Their agents have diplomatic immunity">Cannot be turned</button>':`<button class="btn sm" data-act="ib-cap" data-k="${esc(e.key)}" data-d="t">Try to turn them, ${ibTurnChance(n)}%</button>`}</div>`:'';
      return `<li class="ib-cap${c.open?' open':''}"><p><b>${esc(nm)}</b>, ${esc(cvAn(e.bd))} ${esc(e.bd)} agent, caught ${esc(cvVerbYou(e.op.k))} ${esc(rel(e.op.t))}.</p><p class="hint">${esc(st)}</p>${act}</li>`;}).join('')}</ul>
    <p class="hint">Expel: they go home now, and your people cheer (happiness +1). Ransom: they stay up to two days unless their service pays ${AG_RANSOM_G} goods, which come to you. Turn: if they agree, they go home as a double agent; their next operation against you fails, and yours against their service are 10 points likelier for two weeks. If they refuse, they are expelled.</p></section>`:'';
  const ch=ibChatter(n,now);
  const chH=`<section class="dip-sec"><h2 class="h2">Chatter</h2>${ch.length?`<ul class="ib-chat">${ch.map(c=>`<li><span class="ib-hbar" role="img" aria-label="Heat ${c.h}"><i class="${c.h>=HEAT_MAX?'hot':'warm'}" style="width:${Math.min(100,c.h)}%"></i></span><span>${L?`<b>${esc(c.nm)}</b>’s service has been busy around you`:'A foreign service has been busy around you'}, heat ${c.h}.</span></li>`).join('')}</ul>`:'<p class="muted">Quiet. Nobody seems to be taking an interest in you, or nobody careless.</p>'}${L?'':'<p class="hint" style="margin-top:8px">A listening post at the bureau would name the service behind any chatter.</p>'}</section>`;
  const T=mhTargets(n,now),w=mhWhy(n,now),ma=agPick(n,'g',now),mc=mhChance(n,ma),log=(n.mh||[]).slice(-4).reverse();
  const mhH=`<section class="dip-sec"><h2 class="h2">Mole hunt</h2><div class="spy-card ib-mh"><p>Put an agent on a trail for a few hours: ${mc}% to find what you are looking for. It costs ${esc(costText(MH_COST))}, and you can run one every 12 hours.</p>
    <ul class="ib-mhl">${T.map(e=>`<li><span>${esc(cvIncidentText(e))} <small>${esc(rel(e.op.t))}</small></span><button class="btn ghost sm" data-act="ib-mole" data-k="${esc(e.key)}"${w?' disabled':''}>Trace it</button></li>`).join('')}<li><span>Search your own service for a double agent.</span><button class="btn ghost sm" data-act="ib-mole" data-k="home"${w?' disabled':''}>Search</button></li></ul>
    ${w?`<p class="hint">${esc(w)}</p>`:''}${log.length?`<p class="lbl-h" style="margin-top:14px">Past hunts</p><ul class="ib-mhlog">${log.map(h=>`<li><span>${esc(rel(h.t))}</span>${esc(h.k==='home'?(h.ok?`Unmasked a double agent working for ${h.bn||'a rival'}.`:'Searched your own service: nothing found.'):(h.ok?`Traced an operation to ${h.bn||'a rival'}.`:'A trail that went cold.'))}</li>`).join('')}</ul>`:''}</div></section>`;
  return `<div class="ib-grid"><div class="ib-col">${capH}${defH}${chH}</div><div class="ib-col">${mhH}${ibIncidents(n,now)}</div></div>`;
}
function ibIncidents(n,now){
  const inc=cvAgainst(n,14).filter(e=>e.ok||e.ex).slice(0,10),rvShown=new Set(),caught=cvCaught(n,now);
  return `<section class="dip-sec"><h2 class="h2">Incidents</h2>
    ${inc.length?`<ul class="reps">${inc.map(e=>{const tr=!e.ex&&mhTraced(n,e.key),e2=tr?{...e,ex:true}:e,rv=(e.ex||tr)&&!rvShown.has(e.by)?cvRetal(e.by,n,now):null;if(rv)rvShown.add(e.by);
      return `<li class="rep cv-inc"><span class="rep-t">${rel(e.op.t)}</span><span class="cv-inc-x">${esc(cvIncidentText(e2))}</span>${e.ex?'<span class="chip war">Exposed</span>':tr?'<span class="chip">Traced</span>':'<span class="chip">Source unknown</span>'}${rv?`<button class="btn ghost" data-act="cv-rv" data-id="${esc(e.by)}">Retaliate</button>`:''}</li>`;}).join('')}</ul>`:'<p class="muted">No foreign operations against you in the last 14 days, or none that anyone noticed.</p>'}
    <p class="hint" style="margin-top:12px">Your own record: caught spying ${caught} ${caught===1?'time':'times'} in the last 30 days.</p></section>`;
}
function ibRecTab(n,now){
  const W=ibWanted(now),me=myId(),tl=k=>tallyOf(n,k);
  const wH=`<section class="dip-sec"><h2 class="h2">Most Wanted</h2>${W.length?`<ol class="ib-wanted">${W.map((w,i)=>{const x=findNation(w.id);return `<li class="ib-wp${w.id===me?' me':''}"><span class="ib-wp-r">No. ${i+1}</span><span class="ib-wp-f">${x&&x.n.flag?flagSVG(x.n.flag,''):''}</span><span class="ib-wp-b"><b class="ib-wp-n">${x?nationLink(w.id,x.n.name,w.id===me):esc(w.nm)}</b><span class="ib-wp-c">Caught ${w.c} ${w.c===1?'time':'times'} this week</span><span class="ib-wp-l">Last seen ${esc(w.tg?'near '+w.tg:'abroad')}, ${esc(rel(w.t))}</span></span></li>`;}).join('')}</ol>`:'<p class="muted">Nobody has been caught this week. Either everyone is very good, or nobody is trying.</p>'}</section>`;
  const recH=`<section class="dip-sec"><h2 class="h2">Your record</h2><dl class="mp-dl"><div><dt>Covert operations</dt><dd>${tl('cov')}</dd></div><div><dt>Successes nobody traced</dt><dd>${tl('cov:clean')}</dd></div><div><dt>Exposed</dt><dd>${tl('cov:ex')}</dd></div><div><dt>Joint operations</dt><dd>${tl('cov:joint')}</dd></div><div><dt>Military missions</dt><dd>${tl('spy')}</dd></div><div><dt>Caught, last 30 days</dt><dd>${cvCaught(n,now)}</dd></div></dl></section>`;
  const reps=c3Reports(n,now),milH=reps?`<section class="dip-sec"><h2 class="h2">Military reports</h2><ul class="reps">${reps}</ul></section>`:'';
  return `<div class="ib-grid"><div class="ib-col">${wH}${recH}</div><div class="ib-col">${cvRegionSection(now)||'<section class="dip-sec"><h2 class="h2">Caught in the act</h2><p class="muted">Nobody in the region has been caught in the last 7 days.</p></section>'}${milH}</div></div>`;
}

/* the bell: a department finished, an agent in your cells, a ransom asked for one of yours, chatter */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||!n.name)return [];const out=[],me=myId(),w=n.buw,l=n.bul;
  if(w&&w.d<=now&&now-w.d<3*DAY&&(BU[w.k]||w.x===3))out.push({t:w.d,k:'cov',kl:'Intelligence',txt:buDoneText(n,w),go:'intel'});
  else if(l&&(BU[l.k]||l.x===3)&&now-l.t<3*DAY&&now>=l.t)out.push({t:l.t,k:'cov',kl:'Intelligence',txt:buDoneText(n,l),go:'intel'});
  for(const c of ibCaptives(n,now))if(c.open)out.push({t:c.e.op.t,k:'cov',kl:'Intelligence',txt:`${cap1(cvAn(c.e.bd))} ${c.e.bd} agent is in your cells. Expel them, ask a ransom or try to turn them, by ${fmtTime(c.until)}.`,go:'intel'});
  for(const a of agRoster(n)){const c=agCaught(n,a,now,me);if(!c||c.mil)continue;const d=ibDecision(c.op.tg,cvKey(me,c.op));if(d&&d.d==='r'&&!c.op.rs)out.push({t:d.t,k:'cov',kl:'Intelligence',txt:`${c.op.tn} asks ${AG_RANSOM_G} goods for ${a.nm}. Pay it on the Intelligence page, or they hold your agent until ${fmtTime(c.u)}.`,go:'intel'});}
  const L=buLv(n,'listen',now);for(const c of ibChatter(n,now))out.push({t:c.t,k:'cov',kl:'Intelligence',txt:L?`Chatter: ${c.nm}’s service has been busy around you.`:'Chatter: a foreign service has been busy around you.',go:'intel'});
  return out;
});

/* the land credits the bureau pays, told once each (the first time: the back pay for blocks fitted before) */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||typeof buCredits!=='function')return [];const c=buCredits(n),t=n.bcr|0;if(c<=t)return [];n.bcr=Math.min(c,BU_CR_MAX);const add=c-t;
  return [t?`${add===1?'A land credit':add+' land credits'} from the bureau, for a purple or gold block. Spend ${add===1?'it':'them'} on the map.`
    :`The Land Office pays ${add===1?'a land credit':add+' land credits'} for the bureau’s purple and gold blocks, one for each. Spend ${add===1?'it':'them'} on the map.`];
});
/* How to play */
HELP_EXT.push({k:'bureau',t:'The Bureau of Intelligence',body:n=>`<p><b>Agents.</b> Your service has three named agents, one more with a Foreign Intelligence Service and up to three more from the recruitment office. Each is a forger (better at scandals and counterfeiting), a burglar (blueprints and sabotage), a charmer (bribes and the Assembly) or a scout (military missions and gathering intelligence): +6 on the operations it is suited to. Agents gain experience on every mission, more for a success, and each level up to 5 adds 2 to their chance of success and takes 1 off their chance of exposure. After a mission an agent rests for ${Math.round(AGENT_MS/60000)} minutes. One caught on a covert operation is held for 12 hours, one caught on a military mission for 4.</p>
  <p><b>Heat.</b> Every operation against a nation adds heat: 25 (10 for gathering intelligence), and 25 more if it is exposed, fading over four days. Each 5 heat makes exposure 1 point likelier, up to 20, and at ${HEAT_MAX} your service will not touch that nation again until it cools. Retaliation ignores heat.</p>
  <p><b>The bureau’s departments.</b> Six upgrades of five blocks, like the outfitters: ${esc(list(BU_KEYS.map(k=>BU[k].n.toLowerCase())))}. One is in training at a time; the first block is open to everyone (the recruitment office’s needs Barracks), and better blocks need buildings in your cities, which say so on the Cities page.</p>
  <p><b>New operations.</b> Gathering intelligence is quiet (70% to succeed, 15% to be exposed) and fills your file on a nation: army, stockpile, trade, cabinet, building sites and its vote in the Assembly. Assembly members can sway a vote: up to two computer nations that have not voted yet vote your way; the Assembly’s clerks roll for it, and if it is exposed every nation here thinks a little less of you.</p>
  <p><b>Joint operations.</b> Lend an agent to your alliance on the roster, and allies can take it on their operations (+12 and its experience, 5 less likely to be exposed); the lender gets a share of the gains and of the blame. A computer ally helps once a day (+8).</p>
  <p><b>Defence.</b> Agents on home duty make foreign operations less likely to succeed and likelier to be exposed. A foreign agent exposed against you is yours to decide on: expel, ask a ransom of ${AG_RANSOM_G} goods, or try to turn them into a double agent. A mole hunt traces an anonymous operation (and gives you the right to retaliate) or searches your own service for a double agent. Chatter warns when a rival’s unnoticed operations against you add up; a listening post names them.</p>
  <p><b>Files and the Most Wanted board.</b> Military dossiers, bribed ministers and gathered intelligence go into a file on each nation, with the date. The Record tab shows the region’s most-caught spymasters this week.</p>
  <p><b>Tier II.</b> A department with all five blocks can be refitted to tier II as one of two lines; the choice is for good. The refit costs four times its gold block and takes ${BU2_REFIT_H} hours, and five more blocks follow (grey II to gold II), each four times its tier I block and half as long again, with no building needed. Each adds a little: ${esc(BU2_KEYS.map(k=>BU[k].n+' becomes '+BU2[k].n+' ('+Object.values(BU2[k].lines).map(L=>L.n).join(' or ')+')').join('; '))}.</p>
  <p><b>Land credits.</b> Every purple and gold block of the bureau, tier I and tier II, is worth a land credit: two for each department at gold, four at gold II, six at gold III, ${BU_CR_MAX} in all. Blocks fitted before this rule were paid at once.</p>`});

/* achievements */
UNLOCKS['t-handler']={k:'title',n:'the Handler',src:'ach'};
achDef('spy','cov-10','s','Case Officer','Carry out 10 covert operations.',10,x=>aT(x,'cov'));
achDef('spy','cov-40','g','Head of Station','Carry out 40 covert operations.',40,x=>aT(x,'cov'));
achDef('spy','ag-lv5','g','Old Hand','Train an agent to level 5.',1,x=>achYes(agRoster(x.n).some(a=>a.lv>=5)),{fm:'bool',u:'t-handler'});
achDef('spy','ag-night','s','Night Work','Train an agent to level 3. The best work is done after dark.',1,x=>achYes(agRoster(x.n).some(a=>a.lv>=3)),{fm:'bool',u:'tn-nuit'});
achDef('spy','ag-set','b','A Full Set','Have a forger, a burglar, a charmer and a scout in your service at once.',4,x=>new Set(agRoster(x.n).map(a=>a.sp)).size);
achDef('spy','bu-1','b','Opening the Bureau','Finish your first upgrade at the bureau.',1,x=>achYes(buAll(x.n)>=1),{fm:'bool'});
achDef('spy','bu-gold','g','Gold Clearance','Take one of the bureau’s departments to its gold block.',1,x=>achYes(BU_KEYS.some(k=>buLv(x.n,k)>=5)),{fm:'bool'});
achDef('spy','bu-all','p','The Whole Bureau',`Fit every block in every department of the bureau, all ${BU_TOTAL} of them.`,BU_TOTAL,x=>buAll(x.n));
achDef('spy','ifl-10','s','Thick Files','Keep files on 10 nations.',10,x=>Object.keys(x.n.ifl||{}).length);
achDef('spy','cov-joint','s','Partners in Crime','Take part in a joint operation with an ally.',1,x=>aT(x,'cov:joint'));
achDef('spy','cov-sway','s','The Cloakroom','Sway a vote in the Assembly.',1,x=>aT(x,'cov:sway'),{sec:'Nobody saw the envelopes. Nobody ever sees the envelopes.'});
achDef('spy','cv-mole','s','Mole Hunter','Trace an operation, or unmask a double agent, with a mole hunt.',1,x=>aT(x,'cv:mole'));
achDef('spy','cv-turn','g','Double Cross','Turn a captured agent into a double agent.',1,x=>aT(x,'cv:turn'));
achDef('spy','cv-expel','b','Persona Non Grata','Expel a captured agent.',1,x=>aT(x,'cv:expel'));
achDef('spy','cov-ex5','s','Usual Suspects','Be caught on 5 covert operations.',5,x=>aT(x,'cov:ex'),{sec:'The police have stopped asking for your name.'});

/* clicks: the tabs, the roster, the planner, the board, captives, mole hunts, files and the departments */
document.addEventListener('click',e=>{
  const el=e.target&&e.target.closest&&e.target.closest('[data-act^="ib-"]');if(!el)return;const a=el.dataset.act,d=el.dataset;
  if(a==='ib-tab'){S.ibTab=d.t;render();const b=document.getElementById('ib-tab-'+d.t);if(b)try{b.focus({preventScroll:true});}catch(err){}return;}
  if(a==='ib-ag'){S.ibAg=d.i===''?'':+d.i;render();return;}
  /* the board: a click picks the pin nearest it (ibNear), a key the focused pin; a click on your own pin or a protected
     one picks nothing */
  if(a==='ib-pick'||a==='ib-board'){let id=a==='ib-pick'?d.id:'';
    if(e.detail>0){const p=e.target.closest('.ib-pin');if(p&&!p.matches('[data-act="ib-pick"]'))return;const o=ibNear(el.closest('svg'),e.clientX,e.clientY);if(o)id=o.g.dataset.id;}
    if(!id)return;S.cvTg=id;if(S.cvK==='v')S.cvK='s';S.cvMsg='';S.cvShow=null;S.ibTab='ops';render();const s=document.getElementById('cv-tg');if(s)try{s.focus({preventScroll:true});}catch(err){}return;}
  if(a==='ib-mil'){const x=findNation(S.cvTg);if(x&&!x.me){S.spyShow=null;sendSpy(x.id);}return;}
  if(a==='ib-sway'){cvSway(+d.v);return;}
  if(a==='ib-home'){ibToggle(+d.i,'h');return;}
  if(a==='ib-lend'){ibToggle(+d.i,'l');return;}
  if(a==='ib-ransom'){ibPayRansom(d.id);return;}
  if(a==='ib-cap'){ibDecide(d.k,d.d);return;}
  if(a==='ib-mole'){mhRun(d.k);return;}
  if(a==='ib-file'){S.ibFile=d.id;S.ibTab='files';if(S.view!=='intel')go('intel');else render();return;}
  if(a==='ib-gather'){if(d.id&&findNation(d.id))S.cvTg=d.id;S.cvK='g';S.ibTab='ops';S.cvMsg='';S.cvShow=null;render();return;}
  if(a==='ib-up'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}buStart(d.k);return;}
  if(a==='ib-upc'){buCancel();return;}
  /* tier II: open the lines (ib-refit), refit as one (ib-fit), the next block (ib-up2) */
  if(a==='ib-refit'){S.ibPick=S.ibPick===d.k?null:d.k;render();if(S.ibPick)setTimeout(()=>{const b=document.querySelector(`[data-act="ib-fit"][data-k="${CSS.escape(d.k)}"]`);if(b)try{b.focus({preventScroll:false});}catch(err){}},0);return;}
  if(a==='ib-fit'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}bu2Start(d.k,d.ln);return;}
  if(a==='ib-up2'){if(el.getAttribute('aria-disabled')==='true'){toast(el.title);return;}bu2Start(d.k);return;}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='ib-jn'){S.ibJn=e.target.value;render();const s=document.getElementById('ib-jn');if(s)s.focus();}});
document.addEventListener('keydown',e=>{
  const el=e.target;if(!el||!el.matches)return;
  if((e.key==='Enter'||e.key===' ')&&el.matches('g[data-act="ib-pick"]')){e.preventDefault();el.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;}
  if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&el.matches('.ib-tab')){const L=[...document.querySelectorAll('.ib-tab')],i=L.indexOf(el),nx=L[(i+(e.key==='ArrowRight'?1:-1)+L.length)%L.length];if(nx){e.preventDefault();nx.click();}}
});
document.addEventListener('toggle',e=>{const el=e.target;if(el&&el.id==='ib-bu')S.ibBuOpen=el.open;},true);


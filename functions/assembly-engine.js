// Generated from the trusted Assembly engine in game/edictum.html; regenerate with tools/build-civic.mjs.
import DATA from './civic-data.json' with {type:'json'};
import {assemblyNPCs} from './exile-npc.js';
function hash(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function assemblyEngine(region,records,protectedLocks=[],haalesh=null,OPTS={}){
const DAY=86400000,GAMES_EPOCH=Date.UTC(2026,0,5),REG={id:region},NPC_NATIONS=assemblyNPCs(region,haalesh).map(x=>({...x,npc:true,policies:Object.fromEntries(x.pol.map(p=>[p,1]))}))||[],NPC_BASE=Object.fromEntries(NPC_NATIONS.map(x=>[x.id,x])),npcAt=(id,t)=>{const n=NPC_NATIONS.find(x=>x.id===id);return n&&region==='cloudspine'&&haalesh?.v===1&&Number.isFinite(haalesh.t)&&t>=haalesh.t&&DATA.dhaluun?.id===id?{...n,s:{...n.s,...DATA.dhaluun.s}}:n;},npcRev=0;
const S={mode:'server',uid:'',nation:null,world:Object.fromEntries(records.map(r=>[r.id,r.n]))},myId=()=>'',clone=x=>structuredClone(x),conflictsOf=k=>DATA.conflicts.flatMap(([a,b])=>a===k?[b]:b===k?[a]:[]);
const affinity=(a,b)=>Math.round(Math.max(0,Math.min(100,100-(['civil','econ','pol'].reduce((v,k)=>v+Math.abs((a.s[k]??50)-(b.s[k]??50)),0)/3)+(b.civicAffinity||0)+Math.max(-20,Math.min(20,Number(b.gw?.[a.id])||0)))));
const ASM_EPOCH=GAMES_EPOCH,ASM_P=3*DAY,ASM_NPC_W=1/3,ASM_AFF=78,ASM_REJOIN=3*DAY,ASM_LAPSE=3,ASM_BACK=6,ASM_TOMB=4*DAY,ASM_REEND=DAY,ASM_MSG_GAP=3600e3,ASM_REDRAFT=6*3600e3,ASM_HMAX=10,ASM_HTX=4,ASM_EMAX=24,ASM_SMAX=12,ASM_TI=60,ASM_TX=280,ASM_MSG=100,ASM_OX=100,ASM_ABSENT=14*DAY,ASM_DCAP=4,ASM_BOOK=5,ASM_WHY=100;
const asmCyc=t=>Math.floor((t-ASM_EPOCH)/ASM_P),asmT0=c=>ASM_EPOCH+c*ASM_P,asmNo=c=>c+1;
/* the Delegate's powers (29 Nov 2026): the chair changes hands only on a lead of ASM_DGAP endorsements; a veto once in
   ASM_VETO cycles; an emergency session of ASM_EM_LEN once in ASM_EM_GAP, closing before the cycle does; a Delegate
   unseen for ASM_AWAY lets the Vice-Delegate stand in */
const ASM_DGAP=2,ASM_VETO=4,ASM_EM_LEN=DAY,ASM_EM_GAP=7*DAY,ASM_AWAY=3*DAY;
/* sixteen kinds of resolution; m: mild, s: strong (p: a law the strong version makes, unless a member's own laws contradict it) */
const ASM_CATS={
  env:{n:'Environmental standards',m:{env:2,econ:-1},s:{env:4,econ:-2,health:1,b:{env:1}},p:'plasticBagBan'},
  trade:{n:'Free trade',m:{econ:2,wealth:1,equal:-1},s:{econ:3,wealth:2,equal:-2,b:{commerce:1}}},
  rights:{n:'Human rights',m:{civil:2,pol:1},s:{civil:3,pol:2,safety:-1},p:'whistleblowerProtection'},
  tax:{n:'A regional tax floor',m:{tax:2,equal:1,wealth:-1},s:{tax:3,equal:2,econ:-2,b:{welfare:1}},p:'wealthTax'},
  sci:{n:'Science funding',m:{sci:2,tax:1},s:{sci:4,edu:2,tax:1,b:{edu:1}}},
  decency:{n:'Moral decency',m:{cons:2,weird:-1,civil:-1},s:{cons:3,weird:-2,civil:-2,relig:1},p:'sundayClosing'},
  borders:{n:'Open borders',m:{civil:1,econ:1,cons:-1},s:{civil:2,econ:2,cons:-2,safety:-1},p:'openBorders'},
  arms:{n:'Arms limits',m:{mil:-2,happy:1},s:{mil:-4,safety:1,happy:1,b:{defence:-1,aid:1}}},
  animals:{n:'Animal welfare',m:{env:1,happy:1},s:{env:2,happy:1,econ:-1},p:'freeRange'},
  digital:{n:'Digital rights',m:{civil:1,sci:1},s:{civil:2,sci:1,safety:-1},p:'dataPrivacy'},
  ai:{n:'AI safety',m:{safety:1,sci:-1},s:{safety:2,sci:-2,weird:-1,b:{admin:1}}},
  social:{n:'Social media rules',m:{happy:1,civil:-1},s:{happy:2,edu:1,civil:-1},p:'socialMediaAge'},
  culture:{n:'A culture fund',m:{culture:2,tax:1},s:{culture:3,tour:2,tax:1},p:'artsCouncil'},
  holiday:{n:'A public holiday',m:{happy:2,econ:-1},s:{happy:3,culture:1,econ:-2},p:'holidayEntitlement'},
  metric:{n:'Metric everything',m:{sci:1,weird:-1},s:{sci:2,edu:1,weird:2,cons:-1},p:'decimalTime'},
  health:{n:'Public health',m:{health:2,happy:-1},s:{health:3,happy:-1,tax:1,b:{health:1}},p:'junkFoodTax'},
  /* the scientific conventions of the National Research Programme: proposed only by a nation that has researched their
     technology (rsAsmOk, near the end); passed strong, each makes its law */
  healthcoop:{n:'International health cooperation',m:{health:1},s:{health:2,happy:1},p:'healthCoop'},
  sciex:{n:'Scientific exchange',m:{sci:1,edu:1},s:{sci:2,edu:1},p:'sciExchange'},
  standards:{n:'Trade standardisation',m:{econ:1},s:{econ:2,wealth:1},p:'tradeStandards'},
  natcon:{n:'Environmental protection',m:{env:2},s:{env:3,econ:-1},p:'natureConvention'},
  resfund:{n:'International research funding',m:{sci:1,tax:1},s:{sci:2,tax:1},p:'researchFund'},
  nuclear:{n:'Nuclear safety',m:{safety:1},s:{safety:2,env:1},p:'nuclearSafety'},
  armsctl:{n:'Arms control',m:{mil:-1,safety:1},s:{mil:-2,safety:1,happy:1},p:'armsControl'},
  /* two that name one nation of the region instead (tg: c commends it, x condemns it): no effect on the members, never
     in the rulebook; a passed one marks the nation named for a week (asmMarks) */
  commend:{n:'A commendation',m:{},s:{},tg:'c'},
  condemn:{n:'A condemnation',m:{},s:{},tg:'x'},
  sanction:{n:'Sanctions',m:{},s:{},tg:'s'},
  exilepetition:{n:'Recognition of a government in exile',m:{},s:{},story:1},
  /* three decisions for the region itself (rd; Assembly round three, 29 Nov 2026): its motto (the title is the motto),
     its banner (bf: the nation of the region whose flag it flies) and its day (dy: {m, d}). Like a commendation, no effect
     on the members and never in the rulebook; a passed one sets the region's identity (functions/civic.js,
     regionIdentity/<region>) */
  regmotto:{n:'A region motto',m:{},s:{},rd:'mo'},
  regbanner:{n:'A region banner',m:{},s:{},rd:'fl'},
  regday:{n:'A region day',m:{},s:{},rd:'dy'},
  /* the region's script (31 Dec 2026, docs/script-studio.md): bf is the nation of the region whose signs it writes in;
     passed, they are kept as they were (regionIdentity/<region> sc) */
  regscript:{n:'A region script',m:{},s:{},rd:'sc'},
  /* the region's trunk line (17 Dec 2026, docs/region-ventures.md part 3): ta and tb, the two nations at its ends
     (tan, tbn their names); passed, it is charted (regionIdentity/<region> tl) and built stretch by stretch */
  regtrunk:{n:'A regional trunk line',m:{},s:{},rd:'tl'},
  /* the region's own World Gateway (30 Dec 2026, docs/world-gateway.md): the title is its name; passed, every nation may
     give materials for it (regionIdentity/<region> gw, functions/gateway.js gwFund) */
  reggate:{n:'A Regional Gateway',m:{},s:{},rd:'gw'}
};
const asmRd=cat=>{const C=ASM_CATS[cat];return C&&C.rd||'';};
/* a decision for the region that names one of its nations: the banner is its flag, the script its signs */
const asmRdBf=rd=>rd==='fl'||rd==='sc';
/* a region day as words: 12 April */
const ASM_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const asmDyOk=dy=>!!(dy&&Number.isInteger(dy.m)&&Number.isInteger(dy.d)&&dy.m>=1&&dy.m<=12&&dy.d>=1&&new Date(Date.UTC(2027,dy.m-1,dy.d)).getUTCMonth()===dy.m-1);
const asmDyWords=dy=>asmDyOk(dy)?dy.d+' '+ASM_MONTHS[dy.m-1]:'';
/* what a computer nation tables when no member has proposed anything */
const ASM_RES=[
  {c:'env',g:0,ti:'The Polite Chimney Accord',tx:'Factory chimneys across the region may emit only clean, well-mannered smoke, and must apologise when the wind changes.'},
  {c:'env',g:1,ti:'The Great Plastic Bag Amnesty',tx:'Every plastic bag hidden under every sink in the region is to be handed in, no questions asked, to a regional museum of regret. No new ones may be sold.'},
  {c:'env',g:0,ti:'Lights Out for the Stars',tx:'Street lamps dim at midnight so the region can see the stars again. Burglars are asked to bring their own torches.'},
  {c:'trade',g:0,ti:'On the Free Movement of Cheese',tx:'Cheese may cross any border in the region without papers, inspection or questions about its age.'},
  {c:'trade',g:1,ti:'The Open Markets Act',tx:'Tariffs between member nations fall to nothing, and customs officers are retrained as greeters.'},
  {c:'rights',g:0,ti:'The Right to a Second Opinion',tx:'Every citizen may appeal any government decision once, in writing, in crayon if necessary.'},
  {c:'rights',g:1,ti:'The Charter of Inconvenient Truths',tx:'Members protect whistleblowers and the free press, and citizens may say what they like about their ministers, preferably within earshot.'},
  {c:'tax',g:0,ti:'The Minimum Effort Tax Floor',tx:'No member may tax its citizens at less than the price of a decent sandwich.'},
  {c:'tax',g:1,ti:'The Yacht Registration Act',tx:'Tax havens are abolished across the region. Large fortunes pay a yearly levy, and yachts must now be registered somewhere damp.'},
  {c:'sci',g:0,ti:'Explosions on Tuesdays',tx:'Laboratories receive a small regional grant and permission to blow things up on Tuesdays, under supervision.'},
  {c:'sci',g:1,ti:'The Very Large Telescope Fund',tx:'Members pool their money for a telescope big enough to see what the neighbours are doing on the Moon.'},
  {c:'decency',g:0,ti:'Trousers in Parliament',tx:'Legislators must wear trousers, or a dignified equivalent, during all debates and most votes.'},
  {c:'decency',g:1,ti:'The Sunday Best Act',tx:'Shops close on Sundays, swearing in public earns a stern look, and topiary must be modest.'},
  {c:'borders',g:0,ti:'The Visa-Free Picnic Zone',tx:'Citizens may cross any border in the region for a picnic, provided they take their crumbs home.'},
  {c:'borders',g:1,ti:'The Open Borders Compact',tx:'Anyone with a job offer may move to any member nation. Border guards will be offered new jobs, abroad.'},
  {c:'arms',g:0,ti:'No Tanks on Sundays',tx:'Tanks may not be driven on Sundays, except to church, and then only slowly.'},
  {c:'arms',g:0,ti:'The Ceremonial Cannon Register',tx:'Every cannon in the region must be registered, named and given one day off a week.'},
  {c:'arms',g:1,ti:'Swords into Ploughshares',tx:'Members cut military spending, give more in aid, and melt down one ceremonial cannon each for garden furniture.'},
  {c:'animals',g:0,ti:'A Bill of Rights for Ducks',tx:'Ducks may cross any road in the region with right of way and, on request, a police escort.'},
  {c:'animals',g:1,ti:'The Happy Hen Convention',tx:'Cages are banned, hens may roam free, and every farm must keep a quiet room for nervous geese.'},
  {c:'digital',g:0,ti:'The Cookie Disclosure Act',tx:'Websites must say exactly what their cookies are made of, and whether they contain nuts.'},
  {c:'digital',g:1,ti:'The Right to Be Forgotten, Mostly',tx:'Citizens own their personal data, and governments must stop asking for their mother’s maiden name.'},
  {c:'ai',g:0,ti:'Please and Thank You',tx:'Every chatbot in the region must say please and thank you, and may not claim to have feelings before lunch.'},
  {c:'ai',g:1,ti:'The Big Red Button Accord',tx:'Every artificial intelligence must have a large red off switch, clearly labelled and well out of its own reach.'},
  {c:'social',g:0,ti:'The Like Limit',tx:'Citizens may give no more than a hundred likes a day, to protect the value of the like.'},
  {c:'social',g:1,ti:'Go and Play Outside',tx:'Nobody under sixteen may hold a social media account. Teenagers will be issued with a ball.'},
  {c:'culture',g:0,ti:'Poetry on the Buses',tx:'Every bus must display a poem, which drivers may read aloud at red lights.'},
  {c:'culture',g:1,ti:'The Regional Culture Fund',tx:'Members set up arts councils to pay for orchestras, theatres and at least one deeply confusing sculpture each.'},
  {c:'holiday',g:0,ti:'Assembly Day',tx:'A new public holiday celebrates the Assembly itself, with fireworks, bunting and a reading of the minutes.'},
  {c:'holiday',g:1,ti:'The Long Weekend Treaty',tx:'Workers across the region get generous paid holidays by law, and Mondays are to be approached gently.'},
  {c:'metric',g:0,ti:'Metric Pints',tx:'Beer is to be served in half litres, and nobody may complain about it in imperial units.'},
  {c:'metric',g:1,ti:'Metric Everything',tx:'Clocks go decimal: ten hours a day and a hundred minutes an hour. Lunch is at five point oh.'},
  {c:'health',g:0,ti:'An Apple a Day',tx:'Every school serves fruit at break, and canteen chips are reduced to a garnish.'},
  {c:'health',g:1,ti:'The Doughnut Levy',tx:'Sugary, salty and fatty snacks carry a regional health levy. Doughnuts may be sold only with a leaflet.'}
].filter(r=>ASM_CATS[r.c]);

/* ── small helpers ── */
const asmClean=(v,max)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const asmKeyOk=k=>typeof k==='string'&&k.length>=3&&k.length<=100&&!/[\s<>"'&]/.test(k);
const asmIdOk=v=>typeof v==='string'&&v.length>0&&v.length<=60;
const asmCmp=(a,b)=>a<b?-1:a>b?1:0;
const asmPKey=(id,p)=>String(id)+'~'+Math.round(p.t).toString(36);
const asmA=n=>n&&n.asm&&n.asm.r===REG.id?n.asm:null;
const asmArr=n=>Math.max((n&&n.founded)||0,(n&&n.mvAt)||0);
const asmW=v=>{const r=Math.round(v*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1);};
const asmVotes=v=>asmW(v)+(Math.abs(v-1)<1e-9?' vote':' votes');
const asmG=g=>g?'Strong':'Mild';
/* absent at T: a player nation not saved for ASM_ABSENT (lastSave, the server's time of its last save) */
const asmAbsentAt=(n,T)=>!!(n&&n.lastSave>0&&T-n.lastSave>=ASM_ABSENT);
/* the weight of the Delegate's vote: 1 plus its endorsements, up to ASM_DCAP of them */
const asmDW=k=>1+Math.min(Math.max(0,k||0),ASM_DCAP);
function asmPerm(L,seed){const r=rng(seed),a=[...Array(L).keys()];for(let i=L-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* a member at time T: arrived by then, and not resigned (or back after resigning) */
function asmMemberAt(n,T){
  if(!n||n.npc||!n.civicAt||T<n.civicAt)return false;
  const a=asmA(n);if(!a||!a.o)return true;
  if(T<a.o)return true;return !!(a.j&&a.j>a.o&&T>=a.j);
}
/* the effects of a resolution, as data and in plain words */
function asmFx(cat,g){const C=ASM_CATS[cat];return C?(g?C.s:C.m):{};}
function asmFxItems(cat,g){
  const C=ASM_CATS[cat];if(!C)return [];const e=asmFx(cat,g),out=[];
  for(const k of Object.keys(e)){if(k==='b'||!STATS[k])continue;out.push({t:`${STATS[k].n} ${e[k]>0?'+':'−'}${Math.abs(e[k])}`,up:e[k]>0});}
  if(e.b)for(const bk of Object.keys(e.b)){const B=BUDGET.find(x=>x[0]===bk);if(B)out.push({t:`${e.b[bk]>0?'more':'less'} spent on ${B[2]}`,up:e.b[bk]>0,b:1});}
  if(g&&C.p)out.push({t:`${POLICIES[C.p][0]} becomes law`,law:1});
  return out;
}
const asmFxWords=(cat,g)=>asmFxItems(cat,g).map(x=>x.t).join(', ');
/* apply a passed resolution to a member's own nation; returns a note on the law it carries */
function asmApply(n,cat,g){
  const C=ASM_CATS[cat];if(!C)return '';const e=clone(asmFx(cat,g));let note='';
  if(g&&C.p){if(n.policies[C.p])note='had';else{const cf=conflictsOf(C.p).find(q=>n.policies[q]);if(cf)note='x:'+cf;else{e.p={[C.p]:1};note='law';}}}
  applyEffects(n,e);return note;
}
function asmLawNote(cat,pn){const C=ASM_CATS[cat];if(!C||!C.p||!pn)return '';const L=POLICIES[C.p][0];
  if(pn==='law')return `${L} is now law.`;if(pn==='had')return `${L} was already law.`;
  if(pn.startsWith('x:')){const q=POLICIES[pn.slice(2)];return `${L} did not pass into law: your ${q?q[0]:'own laws'} stands in its way.`;}return '';}

/* ── commendations and condemnations: a resolution that names one nation of the region (tg on the proposal and its
   lock, tn its name then). A passed one marks that nation for ASM_MARK from the close of its count: a laurel or a
   censure. Its effects (city mood, computer nations' terms of trade) are the game's, worked out from the finished locks
   every player of the region receives (asmMarks), so every viewer sees the same. A condemnation needs two votes for
   every one against, and may not name a nation in its first fortnight or one not seen for a fortnight (ASM_MK_NEW);
   no nation can be named again for what it already wears. Computer nations vote by how much they like the nation
   named, and now and then one tables a commendation of the member it admires most (asmNpcLaud) */
const ASM_MARK=7*DAY,ASM_MK_NEW=14*DAY,ASM_NPC_LAUD=6;
/* sanctions (s, 1 December 2026) last a fortnight; a laurel and a censure a week */
const ASM_SANC=14*DAY,asmMarkLen=m=>m==='s'?ASM_SANC:ASM_MARK;
const asmTg=cat=>{const C=ASM_CATS[cat];return C&&C.tg||'';};
const asmNpcOf=id=>NPC_NATIONS.find(x=>x.id===id)||null;
/* the computer nations of the region that fell (functions/npc-falls.js): [{d, t, a, an, dn, cd}], oldest first; a took its
   capital at t, and cd are the others that condemned it. The server's engine has the list (tools/build-civic.mjs), the
   game's reads the region's sieges (set below). One that fell has no seat from that moment: it backs nobody, tables
   nothing, and is not counted in a vote that had not closed */
const asmFalls=()=>Array.isArray(OPTS.falls)?OPTS.falls:[];
/* the computer nations with a seat at T: settled by the start of its cycle, and standing */
function asmNpcs(T){const F=asmFalls(),t0=asmT0(asmCyc(T));return NPC_NATIONS.filter(x=>!(x.founded&&x.founded>t0)&&!F.some(f=>f.d===x.id&&f.t<=T));}
/* the marks in force at T, from the finished counts */
function asmMarks(L,T){
  const out=[];
  for(const x of L.values()){const m=x&&x.f&&x.ok&&x.tg?asmTg(x.cat):'';if(!m)continue;const a=asmT0(x.c+1),b=a+asmMarkLen(m);
    if(T>=a&&T<b)out.push({k:x.k,c:x.c,m,tg:x.tg,tn:x.tn||'',ti:x.ti,by:x.by,bn:x.bn||'',a,b});}
  return out.sort((p,q)=>p.a-q.a||asmCmp(p.k,q.k));
}
/* the nation named, as a record: a computer nation of the region, or a player nation in it */
function asmTgRec(id,recs,T){const x=asmNpcOf(id);if(x)return T&&asmFalls().some(f=>f.d===id&&f.t<=T)?null:{id,n:x,npc:true};return recs.find(r=>r.id===id)||null;}
/* why a resolution may not name nation id for mark m at time T (by: its proposer); '' when it may */
function asmTgWhy(id,m,recs,T,by,L){
  if(!asmIdOk(id))return 'Choose the nation the resolution names.';
  if(id===by)return 'A resolution cannot name the nation that proposes it.';
  const r=asmTgRec(id,recs,T);if(!r||r.hidden)return 'That nation is not in the region.';
  const nm=r.n.name||'That nation';
  if((m==='x'||m==='s')&&!r.npc){
    if(T-(r.n.founded||0)<ASM_MK_NEW)return `${nm} is in its first fortnight, so it cannot be ${m==='s'?'sanctioned':'condemned'} yet.`;
    if(asmAbsentAt(r.n,T))return `${nm} has not been seen for a fortnight, so it could not answer ${m==='s'?'sanctions':'a condemnation'}.`;
  }
  if(asmMarks(L,T).some(x=>x.tg===id&&x.m===m))return m==='c'?`${nm} already wears the Assembly’s laurel.`:m==='s'?`${nm} is already under the Assembly’s sanctions.`:`${nm} is already under the Assembly’s censure.`;
  return '';
}
/* a computer nation's commendation of the player member it likes best, in about one cycle in ASM_NPC_LAUD that no
   member has proposed anything for: the nation and the member with the highest affinity (at least ASM_AFF) */
const ASM_LAUD=[
  ['In Praise of {N}','{B} moves that the Assembly thank {N} for being a good neighbour, a fair trader and an excellent host at receptions.'],
  ['A Vote of Thanks to {N}','{B} asks the chamber to recognise {N}’s steady conduct, and to send it a modest wreath and a strongly worded compliment.'],
  ['Laurels for {N}','{B} proposes that {N} be crowned with the Assembly’s laurel, on the grounds that nobody has complained about it all month.']
];
function asmNpcLaud(c,recs){
  const t0=asmT0(c),np=asmNpcs(t0);if(!recs||!np.length||hash(REG.id+':asmlaud:'+c)%ASM_NPC_LAUD)return null;
  const mem=recs.filter(r=>!r.hidden&&asmMemberAt(r.n,t0)&&!asmAbsentAt(r.n,t0));if(!mem.length)return null;
  const L=asmLocks(recs);let best=null;
  for(const x of np){const b=asmNpcBacks(x,mem,c);if(!b.r||asmTgWhy(b.r.id,'c',recs,t0,x.id,L))continue;
    if(!best||b.a>best.a||(b.a===best.a&&asmCmp(x.id,best.x.id)<0))best=b;}
  if(!best)return null;
  const T=ASM_LAUD[hash(REG.id+':laudt:'+c)%ASM_LAUD.length],N=best.r.n.name,put=s=>s.split('{N}').join(N).split('{B}').join(best.x.name);
  return {c,k:'npc~'+REG.id+'~'+c,ti:asmClean(put(T[0]),ASM_TI),tx:asmClean(put(T[1]),ASM_TX),cat:'commend',g:0,by:best.x.id,bn:best.x.name,w:'n',lt:0,tg:best.r.id,tn:asmClean(N,40)};
}

/* A motion to condemn the nation that ended a computer nation, from those of the others that rolled to condemn it (31
   December 2026): the first of them still standing proposes it, the rest support it, and all of them vote for it
   (asmNpcVote). It waits for the vote among the members' proposals, and lapses as they do. T: when it is looked for */
const ASM_FALL_RES=[
  ['For the Fall of {D}','{B} moves that the Assembly condemn {N}, whose army stormed the capital of {D} and took a whole nation off the map.'],
  ['An Empty Seat in the Chamber','{D} sat among us, voted among us and was late with its papers among us. {B} asks the Assembly to condemn {N}, which ended it.'],
  ['Who Is Next?','{B} would like it noted that {D} had a flag, an anthem and a table booked for spring, and moves that {N} be condemned for taking all three.']
];
const asmFallKey=F=>'npcx~'+F.d+'~'+F.t.toString(36);
const asmFallOf=k=>typeof k==='string'&&k.startsWith('npcx~')&&asmFalls().find(F=>asmFallKey(F)===k)||null;
function asmFallMotions(recs,T){
  const out=[];
  for(const F of asmFalls()){
    if(!(F.t<T)||!F.cd||!F.cd.length)continue;const up=asmNpcs(T).filter(x=>F.cd.includes(x.id));if(!up.length)continue;
    const k=asmFallKey(F),r=recs.find(x=>x.id===F.a),N=(r&&r.n.name)||F.an||'a nation',R=ASM_FALL_RES[hash(k)%ASM_FALL_RES.length],put=s=>s.split('{N}').join(N).split('{B}').join(up[0].name).split('{D}').join(F.dn||'a neighbour');
    out.push({r:{id:up[0].id,n:up[0]},p:{t:F.t,ti:asmClean(put(R[0]),ASM_TI),tx:asmClean(put(R[1]),ASM_TX),c:'condemn',g:0,tg:F.a,tn:asmClean(N,40)},k,np:up.slice(1).map(x=>x.id)});
  }
  return out;
}

/* ── the records of the region ── */
function asmRecs(me){
  const my=me===undefined?S.nation:me,out=[];
  if(my&&!my.npc&&my.name&&(my.reg||REG.id)===REG.id)out.push({id:myId(),n:my,me:true});
  if(S.mode!=='local'&&S.world)for(const id of Object.keys(S.world)){if(id===S.uid)continue;const n=S.world[id];if(n&&n.name&&!n.npc&&(n.reg||'meridian')===REG.id)out.push({id,n});}
  return out;
}
/* each computer nation backs the player member it likes best, if it likes them enough */
function asmNpcBacks(x,mem,c){
  const src=npcAt(x.id,asmT0(c))||x;let best=null,ba=-1;
  for(const r of mem){let a=0;try{a=affinity(src,r.n);}catch(e){a=0;}if(a>ba||(a===ba&&best&&asmCmp(r.id,best.id)<0)){ba=a;best=r;}}
  return {x,r:best&&ba>=ASM_AFF?best:null,a:ba,best};
}
/* the Delegate at time T: the player member with the most endorsements; a tie goes to whoever reached
   that count first (computer nations' backing counts from the start of the cycle), then the older nation.
   An absent member (asmAbsentAt) is listed with the endorsements it holds (ab), but its own endorsements do
   not count, no computer nation backs it, and it cannot hold the chair: the next in line takes it.
   A Guest Nation's seat (n.gu, functions/civic.js civicRecord) votes and endorses like any other, but the chair needs a
   linked sign-in: no computer nation backs a guest, and a guest never holds the chair */
function asmDelegateAt(recs,T){
  const c=asmCyc(T),mem=recs.filter(r=>asmMemberAt(r.n,T)),here=mem.filter(r=>!asmAbsentAt(r.n,T));
  const info=new Map(mem.map(r=>[r.id,{r,k:0,by:[],np:[],reach:0,ab:asmAbsentAt(r.n,T)}]));
  for(const r of here){const a=asmA(r.n);if(!a||!a.e)continue;const seen=new Set();
    for(const e of a.e){if(e.i===r.id||seen.has(e.i)||!info.has(e.i)||e.t>T||(e.w&&e.w<=T))continue;seen.add(e.i);const o=info.get(e.i);o.k++;o.by.push(r.id);o.reach=Math.max(o.reach,e.t);}}
  const npc=asmNpcs(T).map(x=>asmNpcBacks(x,here.filter(r=>!r.n.gu),c));
  for(const b of npc)if(b.r){const o=info.get(b.r.id);o.k++;o.np.push(b.x.id);o.reach=Math.max(o.reach,asmT0(c));}
  for(const o of info.values()){o.by.sort(asmCmp);o.np.sort(asmCmp);}
  let best=null;
  for(const o of info.values()){if(!o.k||o.ab||o.r.n.gu)continue;if(!best||o.k>best.k||(o.k===best.k&&(o.reach<best.reach||(o.reach===best.reach&&((o.r.n.founded||0)<(best.r.n.founded||0)||((o.r.n.founded||0)===(best.r.n.founded||0)&&asmCmp(o.r.id,best.r.id)<0))))))best=o;}
  /* the sitting Delegate keeps the chair on a tie or a lead of one: another member takes it with ASM_DGAP endorsements
     more. Sitting: the last Delegate the region's list had noted by T (asmIncAt) */
  const inc=asmIncAt(T),io=inc?info.get(inc):null;
  if(best&&io&&io!==best&&io.k>0&&!io.ab&&!io.r.n.gu&&best.k<io.k+ASM_DGAP)best=io;
  return {D:best?{id:best.r.id,r:best.r,k:best.k,by:best.by,np:best.np,...(io&&best===io?{inc:1}:{})}:null,info,npc};
}
/* the region's Delegates one after another (dh: [{u, t}], functions/civic.js delegateNext); the server's engine has the
   list (tools/build-civic.mjs), the game's reads the Assembly's answer (S.civic.dh, set below) */
const asmDh=()=>Array.isArray(OPTS.dh)?OPTS.dh:[];
function asmIncAt(T){let u='';try{for(const x of asmDh()||[])if(x&&typeof x.u==='string'&&x.t<=T)u=x.u;}catch(e){u='';}return u;}
const asmDel=(recs,T)=>asmDelegateAt(recs,T).D;
/* support for a proposal at time T, from members other than its author */
function asmSupAt(recs,k,author,T){
  const by=[];for(const r of recs){if(r.id===author||!asmMemberAt(r.n,T))continue;const a=asmA(r.n);if(a&&a.s&&a.s.some(x=>x.k===k&&x.t<T&&(!x.w||x.w>=T)))by.push(r.id);}
  return by;
}
/* the computer nations' ready-made resolution for a cycle, tabled by the nation it suits best */
function asmNpcScore(x,R,c){
  const cat=R.cat||R.c,C=ASM_CATS[cat];if(!C)return 0;const e=asmFx(cat,R.g),src=npcAt(x.id,asmT0(c))||x,B=NPC_BASE[x.id];let sc=0;
  if(cat==='exilepetition'){if(['npc-cloudspine-dhaluun','npc-cloudspine-haalesh','npc-cloudspine-kethavaar'].includes(x.id))return -9;return src.s.civil>=70?2:0;}
  /* a resolution naming a nation: by how much this one likes it (the nation named defends itself). Most like their
     neighbours well enough (affinity about 75), so a commendation of one leans for and a condemnation against */
  if(C.tg){if(R.tg===x.id)return C.tg==='c'?9:-9;const t=asmNpcOf(R.tg)||(S.world&&S.world[R.tg]);if(!t||!t.s)return 0;
    let a=70;try{a=affinity(src,t);}catch(err){a=70;}return C.tg==='c'?(a-70)/8:(62-a)/8;}
  /* a decision for the region: by how much this one likes the nation behind it (the banner's nation, or the proposer) */
  if(C.rd){if(C.rd==='tl'&&(R.ta===x.id||R.tb===x.id))return 9;const id=asmRdBf(C.rd)?R.bf:R.by;if(id===x.id)return 9;const t=asmNpcOf(id)||(S.world&&S.world[id]);if(!t||!t.s)return 0;
    let a=70;try{a=affinity(src,t);}catch(err){a=70;}return (a-66)/8;}
  for(const k of Object.keys(e)){if(k==='b'||!(k in src.s))continue;const w=(src.s[k]-50)/50;sc+=e[k]*(k==='tax'?w*0.5:w);}
  if(R.g&&C.p){const pl=B?B.pol:Object.keys(x.policies||{});if(pl.includes(C.p))sc+=1.5;else if(conflictsOf(C.p).some(q=>pl.includes(q)))sc-=2.5;}
  /* a repeal takes away what its resolution gave: a nation that liked the one dislikes the other */
  return R.rp?-sc:sc;
}
/* now and then (one cycle in ASM_NPC_RD) a computer nation tables a decision for the region instead: a motto or a day */
const ASM_NPC_RD=9;
/* names for a Regional Gateway to borrow: kept apart, as the computer nations draw their own proposals from the list below */
const ASM_RD_GW=[['Gateway of the Four Winds','One great airport for all of us, so that no nation has to build its own to see the rest of the world.'],['The Long Runway','It will be the longest runway in the region, and nobody will be allowed to park on it.'],['Commonwealth International','Every nation gives a little, every nation gets a gate, and the coffee will cost the same for everyone.'],['Lanternfield','The lamps along the runway will be lit by schoolchildren, once, and by electricity after that.']].map(([ti,tx])=>({c:'reggate',ti,tx}));
const ASM_RD_RES=[
  {c:'regmotto',ti:'Steady as the Hills',tx:'A motto for the whole region, to be carved over every town hall door and quietly ignored by every committee.'},
  {c:'regmotto',ti:'Many Flags, One Weather',tx:'Whatever divides us, it rains on all of us equally. Let the motto say so.'},
  {c:'regmotto',ti:'We Meet Halfway',tx:'A motto for a region that argues about everything and agrees, eventually, over soup.'},
  {c:'regmotto',ti:'Neighbours First',tx:'Before treaties, before tariffs, before the Games: the people next door.'},
  {c:'regmotto',ti:'Patience, Then Progress',tx:'The Assembly takes three days over everything. The motto should be honest about it.'},
  {c:'regday',ti:'Founders’ Day',dy:{m:3,d:21},tx:'One day a year when every nation of the region remembers the surveyors who first drew its borders, and forgives them.'},
  {c:'regday',ti:'The Day of Open Doors',dy:{m:6,d:14},tx:'Embassies, town halls and the better kitchens open to every neighbour for a day.'},
  {c:'regday',ti:'Harvest Accord Day',dy:{m:9,d:23},tx:'A shared holiday at the end of the harvest, with a regional pie contest the Assembly will regret.'},
  {c:'regday',ti:'Lantern Night',dy:{m:12,d:1},tx:'On the first night of December every member lights a lantern in its capital, and the region looks lovely from the moon.'}
];
function asmNpcRd(c){
  const pool=asmNpcs(asmT0(c));if(!pool.length||hash(REG.id+':asmrd:'+c)%ASM_NPC_RD)return null;
  const R=ASM_RD_RES[hash(REG.id+':asmrdk:'+c)%ASM_RD_RES.length];
  const by=pool[hash(REG.id+':asmrdby:'+c)%pool.length];
  return Object.assign({c,k:'npc~'+REG.id+'~'+c,ti:R.ti,tx:R.tx,cat:R.c,g:0,by:by.id,bn:by.name,w:'n',lt:0},R.dy?{dy:{m:R.dy.m,d:R.dy.d}}:{});
}
function asmNpcRes(c,recs){
  const L=ASM_RES.length,np=asmNpcs(asmT0(c));if(!L||!np.length)return null;
  const lau=asmNpcLaud(c,recs);if(lau)return lau;
  const rd=asmNpcRd(c);if(rd)return rd;
  const b=Math.floor(c/L),R=ASM_RES[asmPerm(L,hash(REG.id+':asmres:'+b))[c-b*L]];
  let by=np[0],bs=-Infinity;for(const x of np){const s=asmNpcScore(x,R,c);if(s>bs){bs=s;by=x;}}
  return {c,k:'npc~'+REG.id+'~'+c,ti:R.ti,tx:R.tx,cat:R.c,g:R.g,by:by.id,bn:by.name,w:'n',lt:0};
}
/* the resolution that goes to the vote in cycle c, computed from the records as they stood at its start */
function asmPickRaw(c,recs,ex){
  const t0=asmT0(c),cands=[],emk=asmEmKeys(recs);let bk=null;
  for(const r of recs){const a=asmA(r.n),p=a&&a.p;if(!p||p.t>=t0)continue;const cp=asmCyc(p.t);if(cp<c-ASM_LAPSE||cp>=c||!asmMemberAt(r.n,t0))continue;
    const k=asmPKey(r.id,p);if(ex.has(k)||emk.has(k))continue;
    /* a repeal whose resolution has already left the rulebook has nothing left to do */
    if(p.rp){if(!bk)bk=asmBookAt(c,asmLocks(recs));if(!bk.some(e=>e.k===p.rp))continue;}
    /* nor one naming a nation it may no longer name: gone from the region, or already wearing that mark */
    if(asmTg(p.c)&&asmTgWhy(p.tg,asmTg(p.c),recs,t0,r.id,asmLocks(recs)))continue;
    cands.push({r,p,k});}
  for(const x of asmFallMotions(recs,t0)){const cp=asmCyc(x.p.t);if(cp<c-ASM_LAPSE||cp>=c||ex.has(x.k)||emk.has(x.k)||asmTgWhy(x.p.tg,'x',recs,t0,x.r.id,asmLocks(recs)))continue;cands.push(x);}
  const res=(x,w)=>Object.assign({c,k:x.k,ti:x.p.ti,tx:x.p.tx,cat:x.p.c,g:x.p.g,by:x.r.id,bn:x.r.n.name,w,lt:0},x.p.rp?{rp:x.p.rp,rt:x.p.rt||''}:{},x.p.tg?{tg:x.p.tg,tn:x.p.tn||''}:{},
    x.p.bf&&asmRdBf(asmRd(x.p.c))?{bf:x.p.bf,bfn:x.p.bfn||''}:{},asmRd(x.p.c)==='dy'&&asmDyOk(x.p.dy)?{dy:{m:x.p.dy.m,d:x.p.dy.d}}:{},
    x.p.ta&&x.p.tb&&asmRd(x.p.c)==='tl'?{ta:x.p.ta,tb:x.p.tb,tan:x.p.tan||'',tbn:x.p.tbn||''}:{});
  if(!cands.length)return asmNpcRes(c,recs);
  const D=asmDel(recs,t0),ag=D&&asmA(D.r.n)&&asmA(D.r.n).a;
  if(ag&&ag.c===c&&ag.t<t0){const hit=cands.find(x=>x.k===ag.k);if(hit)return res(hit,'d');}
  for(const x of cands)x.sup=x.np?x.np.length:asmSupAt(recs,x.k,x.r.id,t0).length;
  cands.sort((a,b)=>b.sup-a.sup||a.p.t-b.p.t||asmCmp(a.r.id,b.r.id));
  return res(cands[0],'s');
}
/* locks (n.asm.cur) and recorded outcomes (n.asm.h): per cycle, the earliest wins */
function asmLocks(){return new Map(protectedLocks.map(x=>[x.c,x]));}
function asmPickFor(c,recs,L){
  if(L.has(c))return L.get(c);
  const ex=new Set();for(const [cc,x] of L)if(cc<c)ex.add(x.k);
  for(const cc of [c-2,c-1])if(!L.has(cc)){const p=asmPickRaw(cc,recs,ex);if(p)ex.add(p.k);}
  return asmPickRaw(c,recs,ex);
}
/* the count. Players vote with 1, the Delegate with 1 + endorsements (up to ASM_DCAP), computer nations with a third each */
function asmNpcVote(x,L,c){
  /* an emergency session (et0 to et1) is voted on within its own day */
  const a0=L.et0>0?L.et0:asmT0(c),span=L.et0>0&&L.et1>L.et0?L.et1-L.et0:ASM_P;
  const r=rng(hash(x.id+':asmv:'+L.k)),at=a0+3600e3+Math.floor(r()*span*0.8);
  if(L.by===x.id)return {v:1,t:a0+600e3,sc:9};
  {const F=asmFallOf(L.k);if(F&&F.cd.includes(x.id))return {v:1,t:a0+600e3,sc:9};}
  if(L.tg===x.id&&asmTg(L.cat)){const v=asmTg(L.cat)==='c'?1:-1;return {v,t:a0+600e3,sc:9*v};}
  const sc=asmNpcScore(x,L,c)+(r()*2-1)*0.8;
  return {v:sc>=0.6?1:sc<=-0.6?-1:0,t:at,sc};
}
/* sways: members' agents leaning on computer nations (asm.w, kept by the server). The earliest successful sway of each
   computer nation that had not voted yet decides its vote (two a sway, three with Honorary Consuls at gold III, the
   bureau's tier III) */
function asmSways(recs,L,c){const m=new Map();for(const r of recs){const w=r.n&&r.n.asm&&r.n.asm.w;if(!w||w.c!==c||w.k!==L.k||!w.ok||![1,-1].includes(w.v)||!Array.isArray(w.np))continue;
  for(const id of w.np.slice(0,3)){const o=m.get(id);if(!o||w.t<o.t)m.set(id,{v:w.v,t:w.t,by:r.id,ex:!!w.ex});}}return m;}
/* the computer nations a sway at time T can reach: up to k (two, or three with Honorary Consuls at gold III) that have
   not voted yet and would not vote that way, those nearest to it first */
function asmSwayPick(L,c,T,v,k){
  return asmNpcs(T).filter(x=>x.id!==L.by).map(x=>({x,nv:asmNpcVote(x,L,c)})).filter(o=>o.nv.t>T&&o.nv.v!==v)
    .sort((a,b)=>v*(b.nv.sc-a.nv.sc)||(a.x.id<b.x.id?-1:1)).slice(0,k===3?3:2).map(o=>o.x.id);
}
/* ── a seat that votes without its member (Assembly round three, 29 Nov 2026) ──
   A member's own vote always wins. Failing that, a member that lends its vote (asm.px {u, t}) votes as the member it
   follows voted (that member's own vote, else its standing instruction; never further along, so lending cannot go round
   in a circle); failing that, its own standing instruction on the subject (asm.si {cat: 1|0|-1}, set at asm.sit; a
   repeal turns it round: for a subject is against its repeal); failing that, a member on holiday (n.away) abstains.
   vb on a row: 'p' lent, 's' standing instruction, 'h' holiday; pf: the member followed. Kept by the server like votes
   (functions/civic.js, standing and proxy), so every viewer counts the same */
const ASM_SI_KEYS=()=>Object.keys(ASM_CATS).filter(k=>!ASM_CATS[k].story);
function asmSiOf(a,L){const si=a&&a.si;if(!si||typeof si!=='object'||!L)return null;const C=ASM_CATS[L.cat];if(!C||C.story)return null;const v=si[L.cat];if(![1,0,-1].includes(v))return null;return L.rp?(v?-v:0):v;}
function asmOwnVote(a,L,c,T){const t0=asmT0(c),t1=asmT0(c+1);return a&&Array.isArray(a.v)?a.v.find(x=>x.c===c&&x.k===L.k&&x.t>=t0&&x.t<t1&&x.t<=T)||null:null;}
function asmSiVote(a,L,c,T){const v=asmSiOf(a,L);if(v===null)return null;const t=Math.max(asmT0(c),Number(a.sit)||0);return t<=T&&t<asmT0(c+1)?{v,t}:null;}
const asmAwayAt=(n,T)=>{const w=n&&n.away;return !!(w&&typeof w.a==='number'&&typeof w.b==='number'&&T>=w.a&&T<w.b);};
function asmSeatVote(r,L,c,recs,T){
  const a=asmA(r.n),t0=asmT0(c),t1=asmT0(c+1),Tm=Math.min(T,t1-1),own=asmOwnVote(a,L,c,T);
  if(own)return {v:own.v,t:own.t,x:own.x,vb:''};
  const px=a&&a.px;
  if(px&&typeof px.u==='string'&&px.u!==r.id){const f=recs.find(x=>x.id===px.u);
    if(f&&asmMemberAt(f.n,Tm)){const fa=asmA(f.n),fv=asmOwnVote(fa,L,c,T)||asmSiVote(fa,L,c,T);
      if(fv){const t=Math.max(fv.t,Number(px.t)||0);if(t<=T&&t<t1)return {v:fv.v,t,vb:'p',pf:f.id};}}}
  const sv=asmSiVote(a,L,c,T);if(sv)return {v:sv.v,t:sv.t,vb:'s'};
  if(asmAwayAt(r.n,Tm))return {v:0,t:Math.max(t0,r.n.away.a),vb:'h'};
  return null;
}
function asmTally(L,c,recs,T,D){
  const t0=asmT0(c),t1=asmT0(c+1),Tm=Math.min(T,t1-1),rows=[],sw=asmSways(recs,L,c);let y=0,no=0,shown=0;
  for(const r of recs){if(!asmMemberAt(r.n,Tm))continue;const v=asmSeatVote(r,L,c,recs,T);
    const del=!!(D&&D.id===r.id),w=del?asmDW(D.k):1,row={id:r.id,n:r.n,me:!!r.me,v:v?v.v:0,t:v?v.t:0,w,del};if(v&&v.x)row.x=asmClean(v.x,ASM_WHY);
    if(v&&v.vb){row.vb=v.vb;if(v.pf)row.pf=v.pf;}
    rows.push(row);if(v){if(v.v>0)y+=w;else if(v.v<0)no+=w;}}
  for(const x of asmNpcs(Tm)){let nv=asmNpcVote(x,L,c);const s=sw.get(x.id);if(s&&s.t<nv.t)nv={...nv,v:s.v};const on=nv.t<=T;if(on)shown++;rows.push({id:x.id,n:x,npc:true,v:on?nv.v:null,t:nv.t,w:ASM_NPC_W,...(s&&s.ex&&s.t<nv.t?{sw:s.by}:{})});if(on){if(nv.v>0)y+=ASM_NPC_W;else if(nv.v<0)no+=ASM_NPC_W;}}
  y=Math.round(y*100)/100;no=Math.round(no*100)/100;
  /* a condemnation, and a resolution the Delegate has vetoed, needs two votes for every one against. On a tie the
     Delegate's vote decides: For carries it (the casting vote) */
  const vt=asmVetoOf(recs,L,c),two=asmTg(L.cat)==='x'||asmTg(L.cat)==='s'||!!vt,dr=D?rows.find(r=>r.id===D.id):null;
  const cast=!two&&y>0&&Math.abs(y-no)<1e-9&&!!(dr&&dr.t&&dr.v>0);
  return {rows,y,n:no,ok:two?y>no&&y>=2*no:y>no||cast,shown,...(vt?{vt:vt.by}:{}),...(cast?{cv:D.id}:{})};
}
/* the Delegate's veto of the resolution L at the vote (asm.vt {c, k, t} on its record, kept by the server, which lets only
   the Delegate cast one, once in ASM_VETO cycles) */
function asmVetoOf(recs,L,c){for(const r of recs||[]){const a=asmA(r.n),v=a&&a.vt;if(v&&v.c===c&&v.k===L.k)return {by:r.id,t:v.t};}return null;}
/* ── emergency sessions: once in ASM_EM_GAP the Delegate puts a queued proposal to a vote of ASM_EM_LEN beside the
   cycle's own (asm.em on its record, kept by the server, which makes it close before the cycle does). It is counted like
   any other vote; what it passes enters the rulebook when the cycle closes, just before the cycle's own resolution
   (asmBookStep reads the finished one from L.em) ── */
function asmEmOf(c,recs){
  let best=null,by='';
  for(const r of recs||[]){const a=asmA(r.n),e=a&&a.em;if(!e||e.c!==c||!asmKeyOk(e.k)||!(e.t1>e.t0)||!ASM_CATS[e.cat])continue;
    if(best&&(e.t0>best.et0||(e.t0===best.et0&&asmCmp(r.id,by)>0)))continue;by=r.id;
    best=Object.assign({c,k:e.k,ti:asmClean(e.ti,ASM_TI),tx:asmClean(e.tx,ASM_TX),cat:e.cat,g:e.g?1:0,by:e.by,bn:asmClean(e.bn,40),w:'e',lt:e.t0,et0:e.t0,et1:e.t1,cd:r.id},e.rp?{rp:e.rp,rt:asmClean(e.rt,ASM_TI)}:{});}
  return best;
}
function asmEmTally(E,c,recs,T,D){return asmTally(E,c,recs,Math.min(T,E.et1-1),D);}
/* the keys put to an emergency vote, which the cycle's own pick passes over */
function asmEmKeys(recs){const s=new Set();for(const r of recs||[]){const a=asmA(r.n),e=a&&a.em;if(e&&asmKeyOk(e.k))s.add(e.k);}return s;}
/* ── the Delegate's order of the day: once a cycle, one boost for every member (asm.od {c, o, t} on the record of the
   Delegate or the Vice-Delegate standing in; the earliest of a cycle stands) ── */
/* the orders of the day: what each gives every member for the rest of the cycle (game: asmOrderEcon, asmOrderMood,
   asmOrderTrade below the engine) */
const ASM_ORDERS={
  markets:{n:'Open the markets',d:'Income +3% for every member',prosper:0.03},
  harvest:{n:'Bring in the harvest',d:'Population growth +2% for every member',growth:0.02},
  festival:{n:'A regional holiday',d:'City mood +3 in every member’s cities',mood:3},
  envoys:{n:'Trade envoys abroad',d:'Computer nations trade on 5% better terms with every member',trade:0.95},
  muster:{n:'Stand to arms',d:'Army strength +3% for every member',army:0.03}
};
function asmOrderAt(recs,T){
  const c=asmCyc(T);let best=null;
  for(const r of recs||[]){const a=asmA(r.n),o=a&&a.od;if(!o||o.c!==c||typeof o.o!=='string'||!(o.t<=T))continue;if(!best||o.t<best.t||(o.t===best.t&&asmCmp(r.id,best.by)<0))best={c,o:o.o,t:o.t,by:r.id};}
  return best;
}
/* ── the regional cabinet: the posts the Delegate fills (asm.cb {v, e, h} on its record): Vice-Delegate, Envoy and
   Herald. A post holds while its holder is a member present, and lapses with the Delegate who filled it ── */
const ASM_POSTS={v:'Vice-Delegate',e:'Envoy',h:'Herald'};
function asmCabinetAt(recs,T,D){
  const out={v:'',e:'',h:''};if(!D)return out;const a=asmA(D.r.n),cb=a&&a.cb;if(!cb||typeof cb!=='object')return out;const used=new Set([D.id]);
  for(const p of Object.keys(ASM_POSTS)){const id=cb[p];if(typeof id!=='string'||used.has(id))continue;const r=(recs||[]).find(x=>x.id===id);if(!r||!asmMemberAt(r.n,T)||asmAbsentAt(r.n,T)||r.n.gu)continue;out[p]=id;used.add(id);}
  return out;
}
/* away: a Delegate the server has not seen save for ASM_AWAY; the Vice-Delegate then uses its powers at home */
const asmDelAway=(D,T)=>!!(D&&D.r&&D.r.n&&D.r.n.lastSave>0&&T-D.r.n.lastSave>=ASM_AWAY);
/* how many resolutions the rulebook holds when cycle c closes: ASM_BOOK, and one more in a region whose Hall of Edicts had
   opened by then (asmBookPlus, set by the hall; tools/build-civic.mjs gives the server's engine its own, from the hall's records) */
/* hall-core */
const HAL_PH=[
  ['The competition','Forty architects send in designs. The jury chooses the one with the most columns, after a long argument about whether there can be too many.',{food:300,timber:100,goods:500}],
  ['Clearing the square','The market stalls across the square from the Great Statue move one street over, grumbling, and the square is paved for the crowds to come.',{food:400,timber:300,oil:50,goods:150}],
  ['The quarry road','A road to the marble quarry in the hills, straight where it can be and patient where it cannot.',{food:400,timber:300,iron:200,oil:100,goods:100}],
  ['The masons’ yard','Sheds, saw benches and a canteen for the masons, who arrive with their own tools and their own opinions.',{food:450,timber:400,iron:100,oil:50,goods:150}],
  ['The foundations','A great slab poured deep into the square, for a building meant to outlast every law it will keep.',{food:400,timber:250,iron:300,oil:100,goods:200}],
  ['The vaults','Fireproof vaults under the square, where the original of every resolution will sleep in a dry, cool, numbered drawer.',{food:350,timber:300,iron:300,oil:100,goods:250}],
  ['The great steps','Forty steps up to the doors, wide enough for a procession and shallow enough for a minister in a hurry.',{food:350,timber:200,iron:200,oil:100,goods:500}],
  ['The podium','The stone platform the hall stands on, a full storey above the square, so that nobody arrives at the law by accident.',{food:350,timber:250,iron:250,oil:100,goods:450}],
  ['The column drums','Each column is carved in drums, stacked and pinned with iron, and every drum is measured three times by people who enjoy measuring.',{food:300,timber:200,iron:300,oil:150,goods:500}],
  ['The colonnade','The columns stand across the front, fluted and crowned, and the square already looks more important.',{food:300,timber:300,iron:350,oil:100,goods:400}],
  ['The archive walls','Thick walls behind the colonnade, with no windows on the north side, because paper prefers the dark.',{food:300,timber:300,iron:300,oil:100,goods:500}],
  ['The reading room','A long room under tall windows, with green lamps, long tables and a sign asking for silence in three languages.',{food:300,timber:400,iron:200,oil:100,goods:500}],
  ['The roof','Timber trusses and lead sheets over the whole hall, tested at once by the wettest week anyone can remember.',{food:250,timber:500,iron:300,oil:100,goods:250}],
  ['The pediment','The triangle over the columns, carved with every nation of the region, each of them sure it was given the smaller figure.',{food:250,timber:200,iron:200,oil:150,goods:700}],
  ['The drum of the dome','A ring of stone and iron above the roof to carry the dome, with a gallery round it for the brave.',{food:250,timber:200,iron:400,oil:150,goods:400}],
  ['The dome','A copper dome on an iron frame: green in ten years if the weather is kind, and in five if it is not.',{food:250,timber:300,iron:500,oil:200,goods:300}],
  ['The lantern','A small glass lantern on top of the dome, lit whenever the Assembly is counting votes.',{food:200,timber:150,iron:350,oil:200,goods:600}],
  ['The bronze doors','Two bronze doors cast with the first resolution the region ever passed, misspelt only once.',{food:200,timber:100,iron:550,oil:250,goods:350}],
  ['The Assembly chamber','A horseshoe of seats under its own dome in the west wing, one for every nation of the region and a few spare, in hope.',{food:300,timber:400,iron:200,oil:150,goods:450}],
  ['The shelves','Eleven kilometres of oak shelving for the archive, with ladders on rails and a librarian for each ladder.',{food:250,timber:550,iron:250,oil:100,goods:350}],
  ['The printing house','Presses in the east wing that print every resolution on the day it passes, in a typeface made for the hall alone.',{food:250,timber:200,iron:350,oil:400,goods:450}],
  ['The great clock','A clock in the pediment that keeps the Assembly’s three-day count, with a bell that rings when a count closes.',{food:250,timber:150,iron:350,oil:300,goods:450}],
  ['The lawgivers','Statues of the region’s great lawgivers along the roof, chosen by a committee that took longer than the dome.',{food:300,timber:100,iron:250,oil:200,goods:700}],
  ['Lamps and gardens','Lamps on the steps, clipped hedges round the square, and benches for reading, arguing and pigeons.',{food:350,timber:250,iron:150,oil:400,goods:350}],
  ['The first reading','The doors open, the archivist reads the region’s first resolution aloud from the top step, and the square cheers in the right places.',{food:700,timber:100,iron:150,oil:350,goods:450}]];
const HAL_RES=['food','timber','iron','oil','goods'],HAL_N=HAL_PH.length,HAL_CAP=0.3,HAL_HANDS=4;
const halAmt=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?Math.min(x,50000):0;},halTm=v=>typeof v==='number'&&isFinite(v)&&v>0?v:0;
const halTot=d=>HAL_RES.reduce((s,r)=>s+(HAL_PH[d][2][r]||0),0);
const halGave=(w,d)=>{const o=w&&w.p&&typeof w.p==='object'?w.p[d]:null;return o&&typeof o==='object'?HAL_RES.reduce((s,r)=>s+halAmt(o[r]),0):0;};
/* the hall of a region from its player nations' records L ([{id, n: {name, hal}, me}], every n.hal of that region): phases
   done (ph is a floor, so a finished phase never undoes), what the current phase still needs, the givers biggest first,
   ft: when each phase was first seen finished, and at: when the hall opened (0 while it is being built) */
function halTally(L){
  const P=Array.from({length:HAL_N},()=>({})),H=Array.from({length:HAL_N},()=>0),ft=Array.from({length:HAL_N},()=>0),who=[];let floor=0,start=0,end=0;
  for(const x of L){const w=x&&x.n&&x.n.hal;if(!w||typeof w!=='object')continue;
    floor=Math.max(floor,Number.isInteger(w.ph)?Math.max(0,Math.min(HAL_N,w.ph)):0);let sum=0;const c={};
    for(let i=0;i<HAL_N;i++){const o=w.p&&typeof w.p==='object'?w.p[i]:null;
      if(o&&typeof o==='object'){let s=0;for(const r of HAL_RES){const v=halAmt(o[r]);if(v>0){P[i][r]=(P[i][r]||0)+v;c[r]=(c[r]||0)+v;s+=v;}}if(s>0){H[i]++;sum+=s;}}
      const f=w.fx&&typeof w.fx==='object'?halTm(w.fx[i]):0;if(f>0&&(!ft[i]||f<ft[i]))ft[i]=f;}
    if(sum>0){const t0=halTm(w.t0)||halTm(w.t);who.push({id:x.id,name:x.n.name,me:!!x.me,sum,c,t0});if(t0>0&&(!start||t0<start))start=t0;end=Math.max(end,halTm(w.t));}}
  const full=d=>H[d]>=HAL_HANDS&&HAL_RES.every(r=>(P[d][r]||0)+1e-6>=(HAL_PH[d][2][r]||0));
  let done=Math.min(HAL_N,floor);while(done<HAL_N&&full(done))done++;
  const need={},cur=done<HAL_N?HAL_PH[done][2]:{};let want=0,have=0;
  for(const r of HAL_RES){const q=cur[r]||0;if(!q)continue;const got=Math.min(q,P[done][r]||0);need[r]=Math.round((q-got)*10)/10;want+=q;have+=got;}
  who.sort((a,b)=>b.sum-a.sum||a.t0-b.t0||(a.id<b.id?-1:a.id>b.id?1:0));
  /* a phase finished without a recorded finishing gift (a record that left) is dated at the latest gift */
  for(let i=0;i<done;i++)if(!ft[i])ft[i]=end||start;
  return {done,need,frac:want?have/want:1,hands:done<HAL_N?H[done]:0,who,start,end:done>=HAL_N?end:0,ft,at:done>=HAL_N?ft[HAL_N-1]||end||start||1:0};
}
const HALL_AT=(()=>{try{return halTally(records.filter(r=>r&&r.n&&r.n.hal&&typeof r.n.hal==='object'&&r.n.hal.r===region)).at||0;}catch(e){return 0;}})();
const asmBookPlus=c=>HALL_AT>0&&HALL_AT<asmT0(c+1);
function asmBookMax(c){let p=false;try{p=!!asmBookPlus(c);}catch(e){p=false;}return ASM_BOOK+(p?1:0);}
/* the rulebook: the resolutions in force, at most ASM_BOOK and one a category. A passed resolution enters it, and
   pushes out one of the same category (s, superseded) and then, past ASM_BOOK, the oldest (o, retired); a passed repeal
   takes its resolution out (r). A finished cycle's lock keeps the book as it left it (bk) and what went (bx). */
function asmBookStep(bk,L){
  let b=Array.isArray(bk)?bk.slice():[];const bx=[];
  if(!L||!L.f)return {bk:b,bx};
  /* what the cycle's emergency session passed goes in first (L.em, kept on the lock when the cycle closes) */
  for(const E of Array.isArray(L.em)?L.em:[])b=asmBookOne(b,E,L.c,bx);
  return {bk:asmBookOne(b,L,L.c,bx),bx};
}
function asmBookOne(b,L,c,bx){
  if(!L||!L.ok||!L.k||asmTg(L.cat)||asmRd(L.cat)||ASM_CATS[L.cat]?.story)return b;
  if(L.rp){const i=b.findIndex(e=>e.k===L.rp);if(i>=0){bx.push({k:b[i].k,ti:b[i].ti,w:'r'});b.splice(i,1);}return b;}
  for(const e of b)if(e.cat===L.cat)bx.push({k:e.k,ti:e.ti,w:'s'});
  b=b.filter(e=>e.cat!==L.cat);
  b.push({k:L.k,c,ti:L.ti,tx:L.tx||'',cat:L.cat,g:L.g?1:0,by:L.by,bn:L.bn||''});
  while(b.length>asmBookMax(c)){const e=b.shift();bx.push({k:e.k,ti:e.ti,w:'o'});}
  return b;
}
/* the book in force during cycle c (as cycle c-1 left it): the latest finished lock that keeps one, and the cycles
   finished after it folded in. Before any lock kept one, the book starts from the outcomes the locks still hold. */
function asmBookAt(c,L){
  const F=[...L.values()].filter(x=>x&&x.f&&x.c<c).sort((a,b)=>a.c-b.c);
  let i=F.length-1;while(i>=0&&!Array.isArray(F[i].bk))i--;
  let bk=i>=0?F[i].bk.slice():[];
  for(let j=i+1;j<F.length;j++)bk=asmBookStep(bk,F[j]).bk;
  return bk;
}
/* the outcome of a finished cycle: the earliest recorded one, or the count from the records */
function asmFinal(c){return protectedLocks.find(x=>x.c===c&&x.f)||null;}
/* everything the pages need, memoised by the records and the minute */
let asmMemo={k:'',v:null},asmDrawn='';
function asmState(now,me){
  now=now||Date.now();const mine=me===undefined||me===S.nation;if(me===undefined)me=S.nation;
  const c=asmCyc(now),recs=asmRecs(me);
  const base=mine?[REG.id,c,npcRev,S.mode,S.uid||'',...recs.map(r=>r.id+':'+(r.n.updatedAt||0))].join('|'):'';
  const k=base+'|'+Math.floor(now/60000);
  if(mine&&asmMemo.k===k)return asmMemo.v;
  const L=asmLocks(recs),cur=asmPickFor(c,recs,L),DD=asmDelegateAt(recs,now),D=DD.D,V=cur?asmTally(cur,c,recs,now,D):null;
  const E=asmEmOf(c,recs),EV=E?asmEmTally(E,c,recs,now,now<E.et1?D:asmDel(recs,E.et1-1)):null;
  const v={c,t0:asmT0(c),t1:asmT0(c+1),now,recs,L,cur,locked:L.has(c),D,DD,V,E,EV,od:asmOrderAt(recs,now),cab:asmCabinetAt(recs,now,D),away:asmDelAway(D,now),sig:hash(base)+':'+(V?V.shown:0)+':'+(EV?EV.shown:0)};
  if(mine)asmMemo={k,v};
  return v;
}

return {state:now=>asmState(now),pick:(c,exclude)=>asmPickRaw(c,records,exclude),tally:asmTally,swayPick:asmSwayPick,delegate:asmDelegateAt,key:asmPKey,cycle:asmCyc,t0:asmT0,cats:ASM_CATS,book:c=>asmBookAt(c,asmLocks()),bookStep:asmBookStep,absent:asmAbsentAt,weight:asmDW,marks:T=>asmMarks(asmLocks(),T),named:(id,m,T,by)=>asmTgWhy(id,m,records,T,by,asmLocks()),target:id=>asmTgRec(id,records),mark:asmTg,emergency:c=>asmEmOf(c,records),emTally:asmEmTally,emKeys:()=>asmEmKeys(records),order:T=>asmOrderAt(records,T),cabinet:(T,D)=>asmCabinetAt(records,T,D),away:asmDelAway,posts:ASM_POSTS,orders:ASM_ORDERS,veto:(L,c)=>asmVetoOf(records,L,c)};
}

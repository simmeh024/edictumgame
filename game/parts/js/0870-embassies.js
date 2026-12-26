/* ───────── embassies (28 November 2026) ─────────
   A mission in another nation of the region, raised through three levels the way the Research Lab's laboratory is
   built: each level in stages, each stage paid for in materials from the stock (in parts, as they come), then built
   in hours that run by themselves. Outpost (3 stages), Foreign Office (4) and Embassy (5, dear). Each level adds
   goodwill a day up to a cap, warns earlier of a computer nation's war (its six-hourly rolls are known in advance,
   npcWarP), watches a player's record with you and its army, makes gifts to the host count more, and unlocks
   stationery and finery, kept for good once reached.
   The record (the shared half, so the host and every viewer can read it):
     n.ems = {<host id>: {l: levels finished 0–3, s: stages finished of the next level, g: materials given to the
              stage in progress, u: when its works end, us: when they began, o: opened, dt: goodwill counted to,
              ap/apt: the host's army and when it was noted (Foreign Office and up), f: when the last works ended
              (a stage done, or a level opened: the bell says so), h: 1 once this stage's builders were hurried,
              v: when the server first saw the mission (functions/embassy-rules.js, its own)}}
     n.emh: the highest level any mission of this nation has reached (kept when a mission closes)
     n.em3: the most Embassies it has kept open at once (the Corps Diplomatique)
     n.emx = {<opener id>: when}: the missions this nation has expelled (players only)
   and in the player's own half (src/shim.js, OWN_KEYS): n.emq = {o: [host ids], the order "Send to all" gives in, s: {<host
   id>: 1 or 0}, whether it gives there where that is not the rule's own answer (emSends)}
   The record says it, and every game reads it, like goodwill and gifts. The server checks one thing, since a mission with a
   player brings that player goods and a rank (EM_HOST): that it is no further than its age by the server's clock allows. */
/* ── em: the rules ── */
/* the places for missions: one at any size, one more for every 5 million people, fifteen at most (23 December 2026; five
   until then). Each mission kept costs a tenth more in materials than the one opened before it (EM_STEP) */
const EM_MAX=15,EM_SEATS=Array.from({length:EM_MAX},(_,i)=>i*5),EM_STEP=0.1,EM_EXPEL_GW=5;
const EM_LV=[null,
  {n:'Outpost',who:'Envoy',gw:1,cap:8,warn:1,cool:-15,mob:0,gift:0,
   st:[['Lease and letters of credence','A lease on a narrow house two streets from their ministry, and a letter presenting your envoy.',{goods:20,food:15},2],
       ['A house with a flagpole','New locks, a brass plate by the door and the tallest flagpole the street allows.',{timber:35,goods:15},4],
       ['A clerk, a cook and a cipher book','The staff arrive with one typewriter, one kettle and a codebook kept under the cook’s mattress.',{food:30,goods:25},4]]},
  {n:'Foreign Office',who:'Chargé d’affaires',gw:2,cap:16,warn:2,cool:-8,mob:0.25,gift:1,
   st:[['A proper building','Three storeys of stone on a good street, bought from a bank that had grown too grand for it.',{timber:70,iron:25,goods:25},6],
       ['Chancery and archives','Desks, filing cabinets and a strongroom for the treaties, the visas and the seating plans.',{timber:35,goods:70},8],
       ['Cipher room and telegraph','A windowless room, a teleprinter and two cipher clerks who may not say what they do.',{iron:50,goods:45,oil:10},10],
       ['Attachés arrive','A trade attaché, a cultural attaché, and a military attaché who insists on being called a cultural attaché.',{food:70,goods:50},6]]},
  {n:'Embassy',who:'Ambassador',gw:3,cap:24,warn:4,cool:-3,mob:0.1,gift:2,
   st:[['Grounds, gates and railings','A walled garden on the best avenue in their capital, wrought-iron gates, and a gatehouse guard who never blinks.',{timber:120,iron:60,goods:40},10],
       ['The residence','A staircase for photographs, a dining room for forty and a kitchen for sixty.',{timber:140,goods:110,food:40},12],
       ['Chancery wing and secure rooms','Offices for every department, a room with no windows and a basement nobody mentions.',{iron:120,goods:120,oil:30},14],
       ['Ballroom, gardens and a cellar','A ballroom for the national day, gardens for the summer party, and a cellar that is a matter of national honour.',{goods:160,food:110,oil:20},14],
       ['Credentials presented','Your ambassador rides to their palace in a borrowed carriage and presents a letter of credence on a velvet cushion.',{food:140,goods:100},10]]}];
const EM_NAMES=['Aurelio Fenwick-Asante','Mireille Okonkwo-Lund','Casimir Achterberg','Yasmin Delacroix-Hale','Tobias Mwangi-Strand','Ottoline Vasquez','Ignatius Harrow','Leonie Sato-Bramwell',
  'Rafferty Oyelaran','Clementine Novak','Benedikt Ashworth-Mensah','Soraya Lindqvist','Florian Adeyemi-Clarke','Henrietta Castellanos','Matthias Okafor','Anouk Pemberton-Raj'];
/* what each level unlocks, kept for good: [id, kind, name, level]; level 4 is three Embassies open at once */
const EM_UNL=[['lp-em-outpost','paper','Outpost Notepaper',1],['ls-em-outpost','seal','Outpost Wax',1],['t-envoy','title','the Envoy',1],
  ['lp-em-minute','paper','Foreign Office Minute',2],['ls-em-office','seal','Foreign Office Seal',2],['lg-em-order','sign','By Order of the Minister',2],['s-em-noted','stamp','Noted by the Foreign Office',2],
  ['lp-em-residence','paper','Ambassador’s Letterhead',3],['ls-em-crest','seal','Embassy Crest',3],['lg-em-compliments','sign','The Ambassador’s Compliments',3],['lm-em-pouch','postmark','Diplomatic Pouch',3],
  ['cd-em-row','card','Embassy Row',3],['t-ambassador','title','the Ambassador',3],
  ['lp-em-corps','paper','Corps Diplomatique',4],['t-doyen','title','the Doyen',4]];
function emOf(n){const e=n&&n.ems;return e&&typeof e==='object'&&!Array.isArray(e)?e:{};}
function emMission(n,id){const m=emOf(n)[id];return m&&typeof m==='object'&&!Array.isArray(m)?m:null;}
function emLv(m){return m?clamp(m.l|0,0,3):0;}
/* the missions kept, in the order they were opened */
function emIds(n){const e=emOf(n);return Object.keys(e).filter(id=>emMission(n,id)).sort((a,b)=>(num0(e[a].o)-num0(e[b].o))||(a<b?-1:1));}
/* a mission's place in that order, from 0 (one not opened yet comes after them all), and what its materials cost for it,
   as a multiple of the first one's. Nothing is stored: when a mission closes, those opened after it move up and get cheaper */
function emOrd(n,id){const L=emIds(n),k=L.indexOf(id);return k<0?L.length:k;}
function emMul(k){return Math.pow(1+EM_STEP,clamp(k|0,0,EM_MAX-1));}
/* the record's embassy fields as loading reads them (NORM_HOOKS, in "em: acting"). Until 4 December 2026 loading never
   read them, so normalize kept them as a newer build's unknown fields (n._fk) and the next save put them in the private
   half (src/shim.js, splitNation): no host saw the missions kept with it, no mission saw its expulsion, and a mission
   kept in return added no goodwill. Read here, they stay in the shared half, as the section's notes say. */
function emNorm(n,d){
  const ok=v=>!!v&&typeof v==='object'&&!Array.isArray(v),tm=v=>typeof v==='number'&&isFinite(v)&&v>0,idOk=k=>k.length>0&&k.length<=128;
  if(ok(d.ems)){const E={};
    for(const [id,m] of Object.entries(d.ems).slice(0,EM_MAX)){if(!idOk(id)||!ok(m))continue;const o={l:clamp(m.l|0,0,3),s:Math.max(0,m.s|0)};
      for(const k of ['o','u','us','dt','apt','f'])if(tm(m[k]))o[k]=m[k];if(typeof m.ap==='number'&&isFinite(m.ap))o.ap=m.ap;
      if(tm(m.v))o.v=m.v;if(m.h===1&&o.u)o.h=1;
      if(ok(m.g)){const g={};for(const r of RES)if(tm(m.g[r]))g[r]=m.g[r];if(Object.keys(g).length)o.g=g;}E[id]=o;}
    if(Object.keys(E).length)n.ems=E;}
  if(ok(d.emq)){const o=Array.isArray(d.emq.o)?[...new Set(d.emq.o.filter(id=>typeof id==='string'&&idOk(id)))].slice(0,EM_MAX):[],s={};
    if(ok(d.emq.s))for(const [id,v] of Object.entries(d.emq.s).slice(0,EM_MAX))if(idOk(id)&&(v===0||v===1))s[id]=v;
    if(o.length||Object.keys(s).length)n.emq={o,s};}
  if(Number.isInteger(d.emh)&&d.emh>0)n.emh=clamp(d.emh,1,3);
  if(Number.isInteger(d.em3)&&d.em3>0)n.em3=Math.min(d.em3,EM_MAX);
  if(ok(d.emx)){const X={};for(const [id,t] of Object.entries(d.emx).slice(0,200))if(idOk(id)&&tm(t))X[id]=t;if(Object.keys(X).length)n.emx=X;}
}
/* the places for missions: by people, and what the nation's research adds (sooner, never past the fifteen) */
function emSeatsFor(pop,n){return Math.min(EM_MAX,EM_SEATS.filter(p=>(pop||0)>=p-1e-6).length+(n?rsFxN(n).es|0:0));}
/* the people at which the next place opens (0: every place is open); with the nation, counting what its research adds */
function emNextSeat(pop,n){return emSeatsFor(pop,n)>=EM_MAX?0:EM_SEATS.find(p=>p>(pop||0)+1e-6)||0;}
/* the highest level reached, now or before; the most Embassies at once */
function emHi(n){let h=clamp((n&&n.emh)|0,0,3);for(const id of emIds(n))h=Math.max(h,emLv(emMission(n,id)));return h;}
function emCorps(n){return Math.max((n&&n.em3)|0,emIds(n).filter(id=>emLv(emMission(n,id))>=3).length);}
/* who is posted to a mission: by the nation and the host; if a mission opened before it has that name, the next free one */
function emEnvoy(n,id){
  const N=EM_NAMES.length,ids=emIds(n),i=ids.indexOf(id),used=new Set();let k=0;
  for(const x of [...(i<0?ids:ids.slice(0,i)),id]){k=hash(String((n&&(n.seed||n.name))||'')+':em:'+x)%N;while(used.has(k)&&used.size<N)k=(k+1)%N;used.add(k);}
  return EM_NAMES[k];
}
/* the stage being built: stage s of the next level, or null once the Embassy stands; k: the mission's place in the order
   of opening (emOrd), for what its materials cost */
function emStage(m,k){
  if(!m)return null;const L=emLv(m)+1;if(L>3)return null;
  const S0=EM_LV[L].st,j=clamp(m.s|0,0,S0.length-1),[nm,d,mt0,h0]=S0[j],{m:mt,h}=emStageCut(mt0,h0,k);
  return {L,j,N:S0.length,nm,d,m:mt,h,g:m.g&&typeof m.g==='object'?m.g:{},u:Number(m.u)||0};
}
/* what a stage's materials and hours come to: a tenth more in materials for each mission opened before (k), and what
   research leaves of both, and what it adds to a level's ceiling of goodwill and to how far
   ahead it sees a war (in slots of six hours): the player's own, as nobody else's missions are worked here */
function emStageCut(m,h,k){const F=rsFxN(S.nation),x=emMul(k)*(1-(F.ec||0));if(x===1&&!F.eh)return {m,h};const o={};for(const r in m)o[r]=Math.max(1,Math.round(m[r]*x));return {m:o,h:Math.round(h*(1-(F.eh||0))*10)/10};}
const emCapOf=L=>EM_LV[L].cap+rsFxN(S.nation).gw,emWarnOf=L=>EM_LV[L].warn+rsFxN(S.nation).ew/6;
/* a level in all, for the mission at place k: its materials and its hours */
function emTotals(L,k){const m={};let h=0;for(const [,,mt0,h0] of EM_LV[L].st){const {m:mt,h:hh}=emStageCut(mt0,h0,k);h=Math.round((h+hh)*10)/10;for(const [r,v] of Object.entries(mt))m[r]=(m[r]||0)+v;}return {m,h};}
function emNeed(m,g){const o={};for(const r of RES){const v=Math.max(0,(m[r]||0)-num0(g[r]));if(v>1e-6)o[r]=Math.round(v*10)/10;}return o;}
/* works whose time is up: the stage is done, and after the last stage the level; returns what was finished */
function emAdvance(m,now){
  const B=emStage(m);if(!B||!B.u||B.u>now)return null;
  m.s=(m.s|0)+1;m.f=B.u;delete m.u;delete m.us;delete m.g;delete m.h;
  if(m.s>=B.N){m.l=B.L;m.s=0;return {stage:B,level:B.L};}
  return {stage:B,level:0};
}
/* goodwill counted for the whole days since it was last counted: the level's rate (one more while the host keeps a
   mission of its own with you), never past the level's cap and never lowering what is there */
function emDrift(m,cur,L,recip,now){
  if(!m.dt){m.dt=now;return 0;}
  const days=Math.floor((now-m.dt)/DAY);if(days<1)return 0;m.dt+=days*DAY;
  const V=EM_LV[L],cap=emCapOf(L),rate=V.gw+(recip?1:0);if(cur>=cap)return 0;
  return Math.min(rate*days,cap-cur);
}
/* gifts to the host: one or two more goodwill, up to a higher ceiling (the base: the gift rules' own answer) */
function emGiftGw(base,v,L){
  const V=EM_LV[L];if(!V||!V.gift)return base;v=v||0;
  const top=GF_GW_TOP+3*V.gift;if(v>=top)return Math.max(base,v);
  return Math.max(base,Math.min(top,v+GF_GW+V.gift));
}
/* a computer nation's war, read ahead: its next rolls on this nation (the slots npcWarTick will come to), the first
   that would declare war as things stand, and the highest chance on the way */
function emWarCast(n,x,slots,now,ctx){
  if(x&&x.npc&&x.n)x=x.n;/* a row of allNations: the computer nation itself */
  if(!n||!x||!ctx||ctx.mi===undefined)return null;const id=x.id;
  if(sameAlliance(myId(),id)||tyPeace(myId(),id)||warIn(n,id))return {hit:null,p:0,calm:true};
  const cur=Math.floor(now/WAR_SLOT),from=Number.isInteger(n.wck)&&n.wck<=cur?n.wck+1:cur+1,end=now+slots*WAR_SLOT;let hit=null,pmax=0;
  for(let k=Math.max(from,cur-7);k<=cur+Math.ceil(slots);k++){
    const ts=k*WAR_SLOT+hash(n.seed+':slot:'+k)%WAR_SLOT;if(ts>end)break;
    const p=npcWarP(n,x,ts,ctx.borders,ctx.holds);if(p>pmax)pmax=p;
    if(p>0){const r=rng(hash(n.seed+':'+id+':'+k))();if(r<p){hit={ts,p,k,r};break;}}
  }
  return {hit,p:pmax,border:ctx.borders.has(id)};
}
function emWarCtx(n){
  const T=territory(),mi=T.byId[myId()];if(mi===undefined)return {mi};
  const P=geoProfile(myId()),borders=new Set(((P&&P.nb)||[]).filter(b=>b.e).map(b=>b.id)),holds=new Set();
  for(let c=0;c<MAP.N;c++)if(T.occ[c]&&T.owner[c]===mi&&T.orig[c]>=0)holds.add(T.list[T.orig[c]].id);
  return {T,mi,borders,holds};
}
/* whether a host that is not among the nations has really left: the region's own list is in and came from the server, and
   none of it is left out for a newer map (mapPeerAhead). Until then every player's host is missing, as a page saves
   before it has read the region, or plays without a connection. Those saves took each host for gone and started its days
   again, so a player who looks in once a day could get no goodwill at all from missions with players (26 December 2026) */
function emAllIn(){return S.mode==='world'&&worldHeardAt>0&&regionHeardAt>0&&!mapPeerAhead;}
/* how a mission stands: none, gone (the host left the region), war, expelled, building (no level yet) or open */
function emStatusOf(n,id){
  const m=emMission(n,id);if(!m)return 'none';const x=findNation(id);if(!x||x.me)return 'gone';
  let w=false;try{w=!!warWith(id).war;}catch(e){}if(w)return 'war';
  if(!x.npc&&x.n&&x.n.emx&&typeof x.n.emx==='object'&&x.n.emx[myId()])return 'expelled';
  return emLv(m)>=1?'open':'building';
}
/* the missions whose builders wait for materials (the nav and the tab count them, as something waiting for you): a
   stage to give to, its works not begun, in a level under way (the outpost being set up, a stage of the next level
   done or given to). An open mission whose next level is not begun waits on no one: going up is the player's choice */
function emWaiting(n,now){if(!n||n.npc)return [];const out=[];
  for(const id of Object.keys(emOf(n))){const m=emMission(n,id),st=emStatusOf(n,id);if(st!=='open'&&st!=='building')continue;
    const B=emStage(m,emOrd(n,id));if(!B||B.u||!Object.keys(emNeed(B.m,B.g)).length)continue;
    if(emLv(m)===0||(m.s|0)>0||Object.keys(B.g).length)out.push(id);}
  return out;}
/* a stage whose materials are all there without a last delivery: the price fell (an earlier mission closed, or its owner
   took the Delegate's chair) below what was given already. Its works begin with the next save */
function emPaid(n,id){const m=emMission(n,id);if(!m||!m.g)return null;const B=emStage(m,emOrd(n,id));if(!B||B.u||!Object.keys(B.g).length||Object.keys(emNeed(B.m,B.g)).length)return null;const st=emStatusOf(n,id);return st==='open'||st==='building'?B:null;}
/* how a mission stands for the page's filters and for sending: shut (war, expelled, its host gone), done (the Embassy
   stands), work (builders busy), wait (they wait for materials), idle (open, its next level not begun) */
function emKind(n,id){const st=emStatusOf(n,id);if(st!=='open'&&st!=='building')return 'shut';const m=emMission(n,id),B=emStage(m,emOrd(n,id));
  return !B?'done':B.u?'work':emLv(m)===0||(m.s|0)>0||Object.keys(B.g).length?'wait':'idle';}
/* ── sending to all (24 December 2026): one press gives every mission's stage what the stock can, the first in the player's
   order before the next. A mission whose next level is not begun gets nothing until the player says so (going up is
   their choice), and the player may leave any other out */
function emQOf(n){const q=n&&n.emq,ok=q&&typeof q==='object'&&!Array.isArray(q);return {o:ok&&Array.isArray(q.o)?q.o:[],s:ok&&q.s&&typeof q.s==='object'?q.s:{}};}
function emOrder(n){const L=emIds(n),o=[...new Set(emQOf(n).o)].filter(id=>L.includes(id));return [...o,...L.filter(id=>!o.includes(id))];}
function emSends(n,id,k){const s=emQOf(n).s;return s[id]===1||s[id]===0?s[id]===1:k==='wait';}
/* what a stage gets from a stock: g given, short what it still wants after; the stock st is taken down */
function emShare(B,st){const need=emNeed(B.m,B.g),g={},short={};
  for(const r in need){const v=Math.floor(Math.min(need[r],num0(st[r]))*10+1e-6)/10,left=Math.round((need[r]-Math.max(0,v))*10)/10;
    if(v>=0.1){g[r]=v;st[r]=Math.max(0,num0(st[r])-v);}if(left>0)short[r]=left;}
  return {need,g,short,full:!Object.keys(short).length};}
/* every mission with something left to build, in the order of sending: its kind, whether it is sent to, and what it gets */
function emPlan(n,stock){const st={...stock},out=[];
  for(const id of emOrder(n)){const k=emKind(n,id);if(k==='shut'||k==='done')continue;
    const B=emStage(emMission(n,id),emOrd(n,id));if(k==='work'){out.push({id,k,B,on:false,need:{},g:{},short:{},full:false});continue;}
    const on=emSends(n,id,k);out.push({id,k,B,on,...(on?emShare(B,st):{need:emNeed(B.m,B.g),g:{},short:emNeed(B.m,B.g),full:false})});}
  return out;}
/* give a stage what emShare said (n: the copy that will be saved); the last of it sets the builders to work. Whether it did */
function emPut(n,id,g,now){const m=n.ems[id],B=emStage(m,emOrd(n,id));m.g=Object.assign({},m.g);
  for(const r in g)m.g[r]=Math.round((num0(m.g[r])+g[r])*10)/10;
  const done=!Object.keys(emNeed(B.m,m.g)).length;if(done){m.u=now+B.h*3600e3;m.us=now;delete m.h;}return done;}
/* a mission moved in that order: up, down or to the top, past the others the list shows (L: their ids, in order) */
function emMove(n,id,how,L){const o=emOrder(n),i=L.indexOf(id),to=how==='top'?0:how==='up'?i-1:i+1;if(i<0||to<0||to>=L.length||to===i)return o;
  const rest=o.filter(x=>x!==id),at=rest.indexOf(L[to]);rest.splice(how==='down'?at+1:at,0,id);return rest;}
/* the order put another way: 'near' the least still to give first, 'high' the highest level first, 'old' as they were opened */
function emSorted(n,how){const L=emIds(n);if(how==='old')return L;
  const v=id=>{const m=emMission(n,id),B=emStage(m,emOrd(n,id));if(how==='high')return -(emLv(m)*10+(m.s|0));return !B?1e9:B.u?0:Object.values(emNeed(B.m,B.g)).reduce((a,b)=>a+b,0);};
  const V=new Map(L.map(id=>[id,v(id)]));return L.slice().sort((a,b)=>V.get(a)-V.get(b));}
/* ── hurrying (24 December 2026): mandate halves what is left of the works, once for each stage, as at the laboratory ── */
const EM_SPEED=2;
function emHurried(m,now){if(!m||!m.u||m.u<=now||m.h)return false;m.u=Math.ceil(now+(m.u-now)/2);m.h=1;return true;}
/* ── what a host gets (24 December 2026): its foreign staffs rent, dine and shop. Goods a day for each open mission another
   player keeps with it, by level, and no more than cap in all. A mission at war with its host, or expelled, brings
   nothing, nor counts in the Census (STATS.host: how many a nation hosts, the higher levels first among equals) ── */
const EM_HOST={gd:[0,0.3,0.6,1],cap:6};
let emHM={};
function emAtWork(x,h){if(h.n&&h.n.emx&&typeof h.n.emx==='object'&&h.n.emx[x.id])return false;try{return !atWar(x.id,h.id);}catch(e){return true;}}
/* every nation of the region with foreign missions: {c how many, l their levels added up, g goods a day, by {opener id: level}} */
function emHosts(){
  const t=Math.floor(Date.now()/60000);if(emHM.v&&emHM.t===t&&emHM.n===S.nation&&emHM.w===S.world&&emHM.m===S.mode)return emHM.v;
  const all=allNations(),at=new Map(all.map(x=>[x.id,x])),v=new Map();
  for(const x of all){if(x.npc)continue;for(const id of emIds(x.n).slice(0,EM_MAX)){const h=at.get(id),L=emLv(emMission(x.n,id));if(!h||h===x||!L||!emAtWork(x,h))continue;
    const e=v.get(id)||{c:0,l:0,g:0,by:{}};e.c++;e.l+=L;e.g=Math.min(EM_HOST.cap,Math.round((e.g+EM_HOST.gd[L])*10)/10);e.by[x.id]=L;v.set(id,e);}}
  emHM={v,t,n:S.nation,w:S.world,m:S.mode};return v;
}
const EM_NOHOST={c:0,l:0,g:0,by:{}};
function emHostOf(id){try{return emHosts().get(id)||EM_NOHOST;}catch(e){return EM_NOHOST;}}
/* the last works ended at a mission (m.f), as the bell says it: a level open, or a stage of the next done */
function emDone(n,id){const m=emMission(n,id);if(!m||!m.f)return null;const x=findNation(id),nm=x?x.n.name:'abroad',L=emLv(m),s=m.s|0;
  if(!s&&L>=1)return {t:m.f,txt:L===1?`Your outpost in ${nm} is open.`:`Your ${EM_LV[L].n} in ${nm} is open.`};
  const V=EM_LV[L+1];if(!V||!V.st[s-1])return null;
  return {t:m.f,txt:`${V.st[s-1][0]} is finished at your mission in ${nm} (${s} of ${V.st.length}). The next stage waits for materials.`};}
/* the host keeps an open mission of its own with this nation */
function emRecip(id){const x=findNation(id);if(!x||x.npc||x.me)return false;const m=emMission(x.n,myId());return emLv(m)>=1&&!(S.nation&&S.nation.emx&&S.nation.emx[id]);}
/* ── em: the page ── */
const EMU={to:'',msg:'',close:'',at:'',f:''};
const EM_ICO='<svg class="em-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 14V7h10v7M1.5 14h13M5.5 14v-4.5M8 14v-4.5M10.5 14v-4.5M2 7l6-3 6 3M8 4V1.2h3.6v1.9H8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
/* how the places grow, in words; what the mission at place k costs over the first one, in whole per cent */
const emSeatWords=()=>`one at any size and one more for every ${fmtPopShort(EM_SEATS[1])} people, up to ${EM_MAX} at ${fmtPopShort(EM_SEATS[EM_MAX-1])}`,emPct=k=>Math.round((emMul(k)-1)*100);
const emWord=L=>L?EM_LV[L].n:'Outpost being set up';
const emSg=v=>v>0?'+'+v:v<0?'−'+Math.abs(v):'0';
function emCost(m){return RES.filter(r=>m[r]).map(r=>`${resIco(r)}${fmt0(m[r])} ${esc(resName(r))}`).join(', ');}
function emBenefits(L,npc){
  const V=EM_LV[L],h=Math.round(emWarnOf(L)*6),out=[`Goodwill +${V.gw} a day, up to +${emCapOf(L)}, and one more a day while a player you are posted to keeps a mission with you`];
  out.push(`A computer nation’s declaration of war seen ${h} hours ahead`);
  out.push(`A warning when a player’s record with you falls to ${emSg(V.cool)} or lower`);
  if(V.mob)out.push(`Their army measured against yours, and a warning when it grows by ${Math.round(V.mob*100)}%`);
  if(V.gift)out.push(`Gifts to them add ${GF_GW+V.gift} goodwill instead of ${GF_GW}, up to +${GF_GW_TOP+3*V.gift}`);
  out.push(`Unlocks ${list(EM_UNL.filter(u=>u[3]===L).map(u=>u[2]))}`);
  return out;
}
function emPips(m){const L=emLv(m),B=emStage(m),w=B&&(B.j>0||B.u||Object.keys(B.g).length)?B.L:0;
  return `<span class="em-pips" role="img" aria-label="${esc(emWord(L))}">${[1,2,3].map(i=>`<i class="${i<=L?'on':i===w?'wip':''}"></i>`).join('')}</span>`;}
/* the cables: what the open missions report now */
function emCables(n,now){
  const out=[];if(!n||n.npc)return out;const me=myId();let ctx=null;
  for(const id of emIds(n)){
    if(emStatusOf(n,id)!=='open')continue;
    const m=emMission(n,id),L=emLv(m),V=EM_LV[L],x=findNation(id),nm=esc(x.n.name),lv=esc(V.n.toLowerCase()),gift=`<button type="button" class="btn ghost sm" data-act="dp-gift" data-id="${esc(id)}">Send a gift</button>`;
    if(x.npc){
      if(!ctx)ctx=emWarCtx(n);let f=null;try{f=emWarCast(n,x,emWarnOf(L),now,ctx);}catch(e){}
      if(f&&f.hit){
        const g=gwOf(n,id);let calm=false;try{const n2={...n,gw:{...(n.gw||{}),[id]:Math.max(g,-5)}};calm=npcWarP(n2,x.n,f.hit.ts,ctx.borders,ctx.holds)<=f.hit.r;}catch(e){}
        const when=f.hit.ts<=now?'at any moment':`at about ${esc(fmtTime(f.hit.ts))}${esc(dayTail(f.hit.ts,now))}`;
        out.push({id,k:'war',t:Math.max(m.o||0,f.hit.ts-emWarnOf(L)*WAR_SLOT),bell:1,
          txt:`<b>War warning.</b> Your ${lv} in ${nm} reports that ${nm} is set to declare war on you ${when}. ${calm?`Its goodwill toward you is ${emSg(g)}: at −5 or better it lets the grudge go, and a non-aggression pact stops it outright.`:'Goodwill alone will not turn it now: a non-aggression pact stops it outright.'}`,
          act:`${calm?gift:''}<button type="button" class="btn ghost sm" data-act="dp-ty-go" data-id="${esc(id)}">Propose a pact</button>`});
      }
    }else{
      const th=gwOf(x.n,me);
      if(th<=V.cool)out.push({id,k:'cool',txt:`Your ${lv} in ${nm} reports a cooling: ${nm}’s record with you stands at ${emSg(th)} (${esc(gwWord(th).toLowerCase())}).`,act:gift});
      for(const [wid,w] of Object.entries(x.n.wars||{})){
        if(!w||!w.t||w.by||wid===me||now-w.t>2*DAY||((x.n.peace&&x.n.peace[wid])||0)>w.t)continue;
        const y=findNation(wid);out.push({id,k:'decl',t:w.t,bell:1,txt:`Your ${lv} in ${nm} reports that ${nm} declared war on ${esc(y?y.n.name:nameOf(wid))} on ${esc(fmtDate(w.t))}.`});
      }
    }
    if(V.mob&&m.ap>0){let ap=0;try{ap=armyPower(x.n);}catch(e){}const gr=ap/m.ap-1;
      if(gr>=V.mob-1e-9){let mine=1;try{mine=Math.max(0.1,armyPower(n));}catch(e){}
        out.push({id,k:'mob',txt:`Your ${lv} in ${nm} reports that ${nm}’s army has grown ${Math.round(gr*100)}% since ${esc(fmtDate(m.apt))}: it is now ${(ap/mine).toFixed(1)} times the size of yours.`});}}
  }
  const ord={war:0,decl:1,mob:2,cool:3};return out.sort((a,b)=>ord[a.k]-ord[b.k]);
}
/* the mission drawn, in a street of its host's capital (emFig, js/2026-12-23-embassy-art.js; the drawing itself is
   game/lazy/embart.js): what emFig needs to know of it. The level being built once its first stage has been given to,
   else the level standing; f, how far the stage in progress is: three fifths its materials, two fifths its works */
function emPicOf(n,id,m,now){
  const L0=emLv(m),B=emStage(m,emOrd(n,id)),up=!!B&&(!L0||B.j>0||!!B.u||Object.keys(B.g).length>0),o={L:up?B.L:L0,done:!up,st:up?B.j:0,f:0,N:up?B.N:0};
  if(up){const tot=RES.reduce((s,r)=>s+(B.m[r]||0),0),got=RES.reduce((s,r)=>s+Math.min(B.m[r]||0,num0(B.g[r])),0);
    o.mat=B.u?1:tot?got/tot:0;o.wk=B.u?clamp((now-(m.us||B.u-B.h*3600e3))/Math.max(1,B.u-(m.us||B.u-B.h*3600e3)),0,1):0;o.f=clamp(0.6*o.mat+0.4*o.wk,0,1);}
  return o;
}
/* the page's view, kept on this device: full cards or compact ('' until chosen: compact from the fourth mission), and the
   order the missions are shown in. The filter is for now only (EMU.f) */
const EMV_KEY='statehood.embassies',EM_SORT=[['old','Order of opening'],['send','Order of sending'],['soon','Builders done soonest'],['high','Highest level'],['cold','Lowest goodwill'],['name','Name']],
  EM_KINDS=[['wait','Wait for materials'],['work','Builders at work'],['idle','Next level not begun'],['done','Finished'],['shut','Closed']];
let EMV=null;
function emView(){if(!EMV){let d=null;try{d=JSON.parse(localStorage.getItem(EMV_KEY));}catch(e){}d=d&&typeof d==='object'?d:{};EMV={v:d.v==='full'||d.v==='small'?d.v:'',s:EM_SORT.some(q=>q[0]===d.s)?d.s:'old'};}return EMV;}
function emSetView(o){EMV={...emView(),...o};if(o.v)EMU.at='';try{localStorage.setItem(EMV_KEY,JSON.stringify(EMV));}catch(e){}render();}
/* what is shown, and how: list the missions in order, open(id) whether a card is drawn, fold(id) whether it may be folded to
   its plot: every one in the compact view, only a finished Embassy with full cards. A single mission is always a card */
function emDesk(n,ids){
  const V=emView(),kind=new Map(ids.map(id=>[id,emKind(n,id)])),small=ids.length>1&&(V.v?V.v==='small':ids.length>3),f=ids.length>1&&[...kind.values()].includes(EMU.f)?EMU.f:'';
  const nm=id=>{const x=findNation(id);return x?x.n.name:'';},by={send:null,soon:id=>{const m=emMission(n,id);return m.u||(kind.get(id)==='wait'?1e15:2e15);},high:id=>-(emLv(emMission(n,id))*10+(emMission(n,id).s|0)),cold:id=>gwOf(n,id)}[V.s];
  let list=V.s==='send'?emOrder(n):ids.slice();if(V.s==='name')list.sort((a,b)=>nm(a).localeCompare(nm(b)));else if(by){const v=new Map(list.map(id=>[id,by(id)]));list.sort((a,b)=>v.get(a)-v.get(b));}
  if(f)list=list.filter(id=>kind.get(id)===f);
  const fold=id=>ids.length>1&&(small||kind.get(id)==='done');
  return {kind,small,f,s:V.s,list,fold,open:id=>!fold(id)||EMU.at===id};
}
/* a row for each material the stage asks for: how much of it has come, and the buttons to send more (as the laboratory's) */
function emGiveRow(id,m,g){
  const need=emNeed(m,g),st=stockNow(S.nation,Date.now());
  return `<div class="la-mats">${RES.filter(r=>m[r]>0).map(r=>{const left=need[r]||0,have=Math.floor(st[r]),b=(k,l)=>{const v=Math.min(k,left,have);return `<button type="button" class="btn ${k===Infinity?'':'ghost '}sm" data-act="em-give" data-id="${esc(id)}" data-r="${r}" data-v="${k===Infinity?'max':k}"${v<0.1?' disabled':''}>${l}</button>`;};
    return `<div class="wd-give rs-give la-mat${left?'':' done'}">${resIco(r)}<span class="la-mw"><span class="la-mt"><b>${esc(cap1(resName(r)))}</b><span class="hint num">${left?`${fmtAmt(m[r]-left)} of ${fmtAmt(m[r])}`:fmtAmt(m[r])}</span></span><span class="la-mb" aria-hidden="true"><i style="width:${((1-left/m[r])*100).toFixed(1)}%"></i></span>${left?`<span class="hint">${fmtAmt(left)} still needed · you have ${have}</span>`:'<span class="la-mok">All delivered</span>'}</span>${left?`<span class="wd-gb">${b(10,'Give 10')}${b(50,'Give 50')}${b(Infinity,'Give what I can')}</span>`:''}</div>`;}).join('')}</div>`;
}
/* the stages of the level under way, as a bar: built, in progress, to come */
function emSteps(B,P){return `<span class="lab-steps" role="img" aria-label="${B.j} of ${B.N} stages built${P.f>0?`, the next ${Math.round(P.f*100)}% done`:''}">${Array.from({length:B.N},(_,j)=>{const c=j<B.j?' done':j===B.j&&P.f>0?' now':'';return `<span class="lab-step${c}"><span class="lab-seg${c}"><i style="width:${j<B.j?100:j===B.j?Math.round(P.f*100):0}%"></i></span>${roman(j+1)}</span>`;}).join('')}</span>`;}
function emStageHTML(n,id,m,B,st,now){
  const k=emOrd(n,id),tot=emTotals(B.L,k),P=emPicOf(n,id,m,now),fresh=B.j===0&&!B.u&&!Object.keys(B.g).length,an=B.L===3?'an':'a',V=EM_LV[B.L];
  const head=`<p class="lbl">${B.L===1?'Setting up the outpost':`Raising it to ${an} ${esc(V.n)}`} · stage ${B.j+1} of ${B.N}</p>${emSteps(B,P)}<p class="em-st"><b>${esc(B.nm)}.</b> ${esc(B.d)}</p>`;
  let body;
  if(B.u)body=`<p class="em-works">${EM_CLOCK}<span>${B.u<=now?'The works are finished. The next stage opens in a moment.':`The builders finish in <b>${esc(fmtDur(B.u-now))}</b>, at ${esc(fmtTime(B.u))}${esc(dayTail(B.u,now))}.${m.h?' They work double shifts.':''}`}</span></p>${B.u>now&&!m.h&&(st==='open'||st==='building')?`<p class="em-hurry"><button type="button" class="btn ghost sm" data-act="em-hurry" data-id="${esc(id)}">Hurry the builders · ${mdCost(n,'emSpeed')} mandate</button><span class="hint">Halves the time left, once a stage. You have ${mdFmt(mdNow(n,now))} mandate.</span></p>`:''}`;
  else if(st!=='open'&&st!=='building')body=`<p class="hint">No materials can be sent until the mission may work again.</p>`;
  else body=emGiveRow(id,B.m,B.g)+(Object.keys(emNeed(B.m,B.g)).length>1?`<p class="em-hurry"><button type="button" class="btn sm" data-act="em-send" data-id="${esc(id)}">Give what I can of everything</button></p>`:'')+`<p class="hint">Once everything is delivered, the works take ${esc(fmtDur(B.h*3600e3))}.</p>`;
  const dear=k>0?` As your ${rdOrd(k+1)} mission it costs ${emPct(k)}% more in materials than the first.`:'';
  const next=fresh?`<p class="hint">${B.L===1?'The outpost':`${cap1(an)} ${esc(V.n)}`} in all: ${emCost(tot.m)}, and ${tot.h} hours of works over ${B.N} stages.${dear}</p>${B.L>1?`<details class="em-more"><summary>What ${an} ${esc(V.n)} adds</summary><ul class="em-ben">${emBenefits(B.L).map(t=>`<li>${t}</li>`).join('')}</ul></details>`:''}`:'';
  return `<div class="em-stage">${head}${body}${next}</div>`;
}
const EM_CLOCK='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.4V8l2.6 1.6"/></svg>';
/* a record between two nations on a scale from the worst to the best, its middle marked; cap: how far this mission takes it */
function emGauge(label,v,cap,note,wide){
  const at=x=>((clamp(x,-GW_MAX,GW_MAX)+GW_MAX)/(2*GW_MAX)*100).toFixed(1),a=Math.min(0,v),b=Math.max(0,v);
  return `<div class="em-g${wide?' em-wide':''}"><span class="em-g-l">${label}</span><span class="em-g-v ${v<0?'neg':v>0?'pos':''}"><b class="num">${emSg(v)}</b> ${esc(gwWord(v))}</span><span class="em-gt" aria-hidden="true"><i class="em-gf ${v<0?'neg':'pos'}" style="left:${at(a)}%;width:${(at(b)-at(a)).toFixed(1)}%"></i>${cap==null?'':`<i class="em-gc" style="left:${at(cap)}%"></i>`}<i class="em-gm" style="left:${at(v)}%"></i></span><span class="hint">${note}</span></div>`;
}
function emIntelHTML(n,x,m,L,now){
  const me=myId(),id=x.id,V=EM_LV[L],g=gwOf(n,id),cap=emCapOf(L),G=[],rows=[];
  G.push(emGauge(x.npc?'Its goodwill toward you':'Your record with them',g,cap,g<cap?`Rising ${V.gw+(emRecip(id)?1:0)} a day to +${cap}`:'As high as this mission takes it',x.npc));
  if(!x.npc)G.push(emGauge('Their record with you',gwOf(x.n,me),null,emRecip(id)?'They keep a mission with you too':'They keep no mission with you'));
  if(L>=2){let r=0;try{r=armyPower(x.n)/Math.max(0.1,armyPower(n));}catch(e){}
    G.push(`<div class="em-g em-wide"><span class="em-g-l">Their army</span><span class="em-g-v"><b class="num">${r.toFixed(1)}</b> times the size of yours</span><span class="em-at" aria-hidden="true"><i class="us" style="flex:1"></i><i class="them" style="flex:${clamp(r,0.04,25).toFixed(2)}"></i></span><span class="hint em-ak"><span>Yours</span><span>Theirs${m.apt?`, last measured ${esc(rel(m.apt))}`:''}</span></span></div>`);}
  if(x.npc){let f=null;try{f=emWarCast(n,x,emWarnOf(L),now,emWarCtx(n));}catch(e){}
    const h=Math.round(emWarnOf(L)*6);
    if(f&&f.calm)rows.push(`<li>It will not declare war on you as things stand: ${tyPeace(myId(),id)?'a non-aggression pact binds it':'you are allies'}.</li>`);
    else if(f&&!f.border)rows.push(`<li>It shares no border with you, so it will not declare war on you.</li>`);
    else if(f&&!f.hit)rows.push(`<li>No declaration of war expected in the next ${h} hours.${L>=2?` Its temper: <b>${f.p<=0?'at ease':f.p<0.01?'watchful':f.p<0.04?'restless':'spoiling for a fight'}</b>.`:''}</li>`);
    else if(f&&f.hit)rows.push(`<li class="em-alarm">It is set to declare war on you ${f.hit.ts<=now?'at any moment':`at about ${esc(fmtTime(f.hit.ts))}${esc(dayTail(f.hit.ts,now))}`}.</li>`);}
  return `<div class="em-intel"><p class="lbl">The ${esc(V.n.toLowerCase())} reports</p><div class="em-gs">${G.join('')}</div>${rows.length?`<ul class="em-out">${rows.join('')}</ul>`:''}</div>`;
}
function emCloseBtns(id){
  return EMU.close===id?`<span class="em-confirm">Close this mission? What was built is lost.</span><button type="button" class="btn danger sm" data-act="em-close" data-id="${esc(id)}">Close it</button><button type="button" class="btn ghost sm" data-act="em-close-no">Keep it</button>`
    :`<button type="button" class="btn ghost sm" data-act="em-close-ask" data-id="${esc(id)}">Close the mission…</button>`;
}
/* the envoy, with a portrait drawn from the name */
function emEnvoyHTML(n,id,m,L,x){
  const nm=emEnvoy(n,id);let med='';try{med=cvMed(ptCand(n,{nm},40+hash(nm)%25,{cls:'em-med',small:1,ink:'var(--accent)'}));}catch(e){}
  return `<div class="em-env">${med}<p><b>${esc(nm)}</b><span class="hint">${esc(EM_LV[Math.max(1,L)].who)}${m.o?` · opened ${esc(fmtDate(m.o))}`:''}${x.npc?' · a computer nation':''}</span></p></div>`;
}
const EM_CHIP={open:'<span class="chip ok">Open</span>',building:'<span class="chip">Being set up</span>',war:'<span class="chip war">Closed by the war</span>',expelled:'<span class="chip warn">Expelled</span>'};
function emCard(n,id,now,fold){
  const x=findNation(id),m=emMission(n,id),k=emOrd(n,id),L=emLv(m),st=emStatusOf(n,id),B=emStage(m,k);
  if(!x)return `<article class="em-card shut" id="em-${esc(id)}" tabindex="-1"><div class="em-b"><div class="em-card-h"><h3 class="h3">A mission in a nation that has gone</h3></div><p class="hint">That nation is no longer in the region. Close the mission to free its place.</p></div><div class="row em-card-a">${emCloseBtns(id)}</div></article>`;
  const nm=esc(x.n.name);
  const why={war:`You are at war with ${nm}: your staff have come home, and the mission does nothing until there is peace.`,expelled:`${nm} has expelled your mission. It does nothing until they let it return; you may close it to free its place.`}[st];
  return `<article class="em-card${st==='war'||st==='expelled'?' shut':''}" id="em-${esc(id)}" tabindex="-1">
    ${emFig('m:'+id,emPicOf(n,id,m,now),st,n,x,`${emWord(L)} in ${x.n.name}`,`<span class="em-no" title="Your ${rdOrd(k+1)} mission">${k+1}</span>${EM_CHIP[st]||''}`)}
    <div class="em-b"><div class="em-card-h">${alFlag(x)}<h3 class="h3">${esc(L?EM_LV[L].n:'Outpost')} in ${nationLink(id,x.n.name,false)}</h3>${emPips(m)}</div>
    ${emEnvoyHTML(n,id,m,L,x)}${why?`<p class="war-msg">${why}</p>`:''}
    ${st==='open'?emIntelHTML(n,x,m,L,now):''}${L?`<details class="em-more"><summary>What the ${esc(EM_LV[L].n.toLowerCase())} does</summary><ul class="em-ben">${emBenefits(L).map(t=>`<li>${t}</li>`).join('')}</ul></details>`:''}
    ${B?emStageHTML(n,id,m,B,st,now):'<p class="em-stage em-full">The Embassy is complete: there is nothing more to build.</p>'}</div>
    <div class="row em-card-a">${fold?`<button type="button" class="btn ghost sm" data-act="em-fold" data-id="${esc(id)}">Fold to its tile</button>`:''}${emCloseBtns(id)}</div></article>`;
}
/* Embassy Row: a plot for each mission shown (D: what emDesk made of the filter, the order and the folding), and with every
   mission shown, for each place still free (with what a mission there costs) and for the next place to come. A mission's
   plot opens its card, or folds it; a free one goes to the form. all: how many missions are kept */
function emRow(n,D,all,seats,pop,now){
  const nx=emNextSeat(pop,n),rest=EM_MAX-seats-1,out=[];
  for(const id of D.list){const x=findNation(id),m=emMission(n,id),st=emStatusOf(n,id),L=emLv(m),k=D.kind.get(id),nm=x?x.n.name:'A nation that has gone',P=emPicOf(n,id,m,now),B=emStage(m,emOrd(n,id));
    const say=!x?'Gone':st==='war'?'Closed by the war':st==='expelled'?'Expelled':k==='done'||k==='idle'?EM_LV[L].n:k==='work'?'Builders at work':'Waits for materials';
    const more=k==='done'||k==='idle'?`${emSg(gwOf(n,id))} goodwill`:k==='work'?(B.u>now?fmtDur(B.u-now)+' left':'finished'):k==='wait'?`stage ${B.j+1} of ${B.N}`:'';
    const fo=D.fold(id),on=D.open(id);
    out.push(`<li><button type="button" class="em-plot${k==='shut'?' shut':k==='wait'?' wait':k==='work'?' wip':k==='done'?' done':''}${fo&&on?' sel':''}" data-act="em-pick" data-id="${esc(id)}"${fo?` aria-expanded="${on}"`:''}>${x?emFig('m:'+id,P,st,n,x,''):'<span class="em-fig"></span>'}<span class="em-pn" data-no-tr="">${esc(nm)}</span><span class="em-ps">${esc(say)}</span>${x?`<span class="em-pf">${emPips(m)}<span class="num">${esc(more)}</span></span>`:''}</button></li>`);}
  if(D.f)return `<ol class="em-row" aria-label="Embassy Row">${out.join('')}</ol>`;
  /* many free plots are shown as the first three and one for the rest */
  const free=seats-all,to=free>4?all+3:seats;
  for(let k=all;k<to;k++)out.push(`<li><button type="button" class="em-plot free" data-act="em-new"><span class="em-fig">${EM_PLOT}</span><span class="em-pn">${k===all?'Open a mission':'Free plot'}</span><span class="em-ps">${k?`Materials +${emPct(k)}%`:'The first, at the usual price'}</span></button></li>`);
  if(to<seats)out.push(`<li><button type="button" class="em-plot free" data-act="em-new"><span class="em-fig">${EM_PLOT}</span><span class="em-pn">${seats-to} more free plots</span><span class="em-ps">Materials up to +${emPct(seats-1)}%</span></button></li>`);
  if(nx)out.push(`<li><span class="em-plot lock"><span class="em-fig">${EM_LOCK}</span><span class="em-pn">${rest>0?`${rest+1} more plots`:'The last plot'}</span><span class="em-ps">The next at ${esc(fmtPopShort(nx))} people</span></span></li>`);
  return `<ol class="em-row" aria-label="Embassy Row">${out.join('')}</ol>`;
}
const EM_PLOT='<svg viewBox="0 0 160 90" aria-hidden="true"><path d="M52 74V40L80 24l28 16v34M80 24V10h16v9H80" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3.4" stroke-linejoin="round"/><path d="M14 74.5h132" stroke="currentColor" stroke-width="1.4"/><path d="M80 47v16M72 55h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  EM_LOCK='<svg viewBox="0 0 160 90" aria-hidden="true"><path d="M14 74.5h132" stroke="currentColor" stroke-width="1.4"/><rect x="66" y="42" width="28" height="22" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M71 42v-6a9 9 0 0 1 18 0v6M80 51v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
function emCanOpen(n,x){if(!x||x.me)return false;if(emMission(n,x.id))return false;let w=false;try{w=!!warWith(x.id).war;}catch(e){}if(w)return false;return x.npc||!(x.n.emx&&x.n.emx[myId()]);}
function emOpenForm(n,now){
  const ids=emIds(n),k=ids.length,pop=popNow(n,now),seats=emSeatsFor(pop,n),nx=emNextSeat(pop,n),tot=emTotals(1,k);
  let known=[];try{known=dpRelSet().ids;}catch(e){}
  const pick=allNations().filter(x=>emCanOpen(n,x)).sort((a,b)=>(known.includes(b.id)-known.includes(a.id))||a.n.name.localeCompare(b.n.name));
  const to=pick.some(x=>x.id===EMU.to)?EMU.to:'',full=k>=seats,X=to?findNation(to):null;
  const form=full?`<p class="hint">All ${seats} ${seats===1?'place is':'places are'} taken.${nx?` Another opens at ${esc(fmtPopShort(nx))} people.`:` ${EM_MAX} missions are the most a nation may keep.`} Close a mission to open another.</p>`
    :pick.length?`<div class="row em-new-f"><label class="field"><span class="cz-flab">In</span><select class="input" id="em-to"><option value="">Choose a nation…</option>${pick.map(x=>`<option value="${esc(x.id)}"${x.id===to?' selected':''}>${esc(x.n.name)}${x.npc?' (computer)':''}</option>`).join('')}</select></label><button type="button" class="btn" data-act="em-open"${to&&!OBS&&!PV?'':' disabled'}>Open an outpost</button></div>`
    :`<p class="hint">There is no other nation at peace with you where you could open one just now.</p>`;
  const price=k>=EM_MAX?'':`<div class="em-price"><p class="lbl">${k?`Your ${rdOrd(k+1)} mission`:'Your first mission'}${k?` <span class="em-up">+${emPct(k)}%</span>`:''}</p><p class="em-pm">${RES.filter(r=>tot.m[r]).map(r=>`<span>${resIco(r)}<b class="num">${fmt0(tot.m[r])}</b> ${esc(resName(r))}</span>`).join('')}<span>${EM_CLOCK}<b class="num">${tot.h}</b> hours</span></p><p class="hint">Each mission costs ${Math.round(EM_STEP*100)}% more in materials than the one you opened before it, at every level.</p></div>`;
  return `<section class="section em-new" id="em-new">${emFig('new',{L:1,done:true,st:0,f:0},'open',n,X,'An outpost in a street abroad')}<div class="em-new-b"><h2 class="h2">Open a mission</h2><p class="muted">An outpost comes first, in ${EM_LV[1].st.length} stages. Raise it to a Foreign Office, then to an Embassy, for more goodwill, earlier warnings and new letter paper, seals and finery.</p>${price}${form}</div></section>`;
}
function emHostedHTML(n){
  if(S.mode!=='world')return '';
  const me=myId(),now=Date.now(),ex=n.emx&&typeof n.emx==='object'?n.emx:{},H=allNations().filter(x=>!x.me&&!x.npc&&emMission(x.n,me)),home={id:me,n};
  const E=emHostOf(me);
  const rows=H.map(x=>{const m=emMission(x.n,me),L=emLv(m),out=!!ex[x.id],at=E.by[x.id]||0;let war=false;try{war=!!warWith(x.id).war;}catch(e){}
    return `<li>${emFig('h:'+x.id,L?{L,done:true,st:0,f:0}:{L:1,done:false,st:clamp(m.s|0,0,2),f:0.4},out?'expelled':war?'war':'open',x.n,home,'',null,x.id)}<span class="em-host-h">${alFlag(x)}<span class="em-host-n">${nationLink(x.id,x.n.name,false)} <span class="hint">${esc(emWord(L))}${out?' · expelled on '+esc(fmtDate(ex[x.id])):war?' · closed by the war':at?` · +${fmtAmt(EM_HOST.gd[at])} goods a day`:''}</span></span></span><span class="row">${out?`<button type="button" class="btn ghost sm" data-act="em-readmit" data-id="${esc(x.id)}">Let it return</button>`:`<button type="button" class="btn ghost sm" data-act="em-expel" data-id="${esc(x.id)}">Expel</button>`}</span></li>`;}).join('');
  /* how the region stands: the nation that hosts the most, and this one's place among those that host any */
  const all=allNations(),V=all.map(x=>[x,statVal('host',x,now)]).filter(q=>q[1]>0),top=Math.max(0,...V.map(q=>q[1])),T=V.filter(q=>q[1]>=top-1e-9).map(q=>q[0]),rank=cenRankOf('host',{id:me,n,me:true},all,now),many=k=>`${k} foreign ${k===1?'mission':'missions'}`;
  const cap=T.length?`<p>${T.length===1?`<b>${T[0].me?esc(n.name):nationLink(T[0].id,T[0].n.name,false)}</b> is the diplomatic capital of ${esc(REGION)}, with ${many(emHostOf(T[0].id).c)}.`:`${T.length} nations share the title of diplomatic capital of ${esc(REGION)}, with ${many(emHostOf(T[0].id).c)} each.`}</p>`:`<p>No nation of ${esc(REGION)} hosts a player’s mission yet: the first to do so is its diplomatic capital.</p>`;
  const fig=(v,l)=>`<div><dt>${l}</dt><dd class="num">${v}</dd></div>`;
  return `<section class="section em-hosted"><div class="em-hd"><h2 class="h2">Foreign missions in ${esc(n.name)}</h2><dl class="em-figs">${fig(E.c,'Open here')}${fig('+'+fmtAmt(E.g),'Goods a day')}${fig(rank?'#'+rank:'—','In the region')}</dl></div><div class="em-cap">${cap}<button type="button" class="btn ghost sm" data-act="em-census">See the ranking</button></div>${rows?`<ul class="em-host">${rows}</ul>`:`<p class="muted">No other player keeps a mission in ${esc(n.name)} yet. When one does, it is listed here, and you may expel it.</p>`}<p class="hint">A foreign staff rents, dines and shops here: an Outpost brings you ${EM_HOST.gd[1]} goods a day, a Foreign Office ${EM_HOST.gd[2]} and an Embassy ${EM_HOST.gd[3]}, up to ${EM_HOST.cap} a day in all. ${rows?`Expelling a mission costs ${EM_EXPEL_GW} goodwill in your record with that nation, and stops everything it does here until you let it return. Keeping a mission of your own in a nation that keeps one with you adds a goodwill a day to both.`:''}</p></section>`;
}
function emHowHTML(n,small){
  const cards=[1,2,3].map(L=>{const t=emTotals(L),V=EM_LV[L];return `<li>${emFig('how'+L,{L,done:true,st:0,f:0},'open',n,null,'')}<div class="em-lb"><h4>${esc(V.n)}</h4><p class="hint">${V.st.length} stages, ${t.h} hours of works<br>${emCost(t.m)}</p><ul class="em-ben">
      <li>Goodwill +${V.gw} a day, up to +${emCapOf(L)}</li><li>A computer nation’s war seen ${Math.round(emWarnOf(L)*6)} hours ahead</li>${V.mob?'<li>Their army watched</li>':''}${V.gift?`<li>Gifts add ${V.gift} goodwill more</li>`:''}</ul><p class="hint em-un"><b>Unlocks</b> ${esc(list(EM_UNL.filter(u=>u[3]===L).map(u=>u[2])))}</p></div></li>`;}).join('');
  /* in the compact view it is folded away: its reader keeps four missions already */
  const [a,b]=small?['<details class="em-more"><summary>How embassies work</summary>','</details>']:['<h3 class="lbl-h">How embassies work</h3>',''];
  return `<section class="section em-how">${a}
    <ol class="em-lv">${cards}</ol>
    <p class="hint">These are the prices of your first mission. Each mission you keep costs ${Math.round(EM_STEP*100)}% more in materials than the one opened before it, at every level: the second ${Math.round(EM_STEP*100)}% more than the first, the ${rdOrd(EM_MAX)} ${emMul(EM_MAX-1).toFixed(1)} times as much. The hours stay the same. When a mission closes, those opened after it get cheaper.</p>
    <p class="hint">Your people decide how many missions you may keep: ${emSeatWords()}. A mission is built like the Research Lab: each stage needs its materials, which you send from your stock as you have them, and then the builders need hours that pass on their own. A finished level starts working at once, and the mission keeps working while the next one rises. A war with the host closes the mission until peace, and a player may expel yours.</p>
    <p class="hint">${mdCost(n,'emSpeed')} mandate halves the time a stage’s builders have left, once a stage. A mission with another player helps its host too: up to ${EM_HOST.cap} goods a day, and a place in the Census among the region’s diplomatic capitals.</p>
    <p class="hint">Keep three Embassies open at once and the Corps Diplomatique letter paper and the epithet “the Doyen” are yours as well. What a level unlocks stays yours if the mission closes.</p>${b}</section>`;
}
function emTab(now){
  const n=S.nation;if(!n)return '';
  const ids=emIds(n),pop=popNow(n,now),seats=emSeatsFor(pop,n),nx=emNextSeat(pop,n),cab=emCables(n,now),open=ids.filter(id=>emStatusOf(n,id)==='open');
  const msg=EMU.msg?`<p class="war-msg">${esc(EMU.msg)}</p>`:'';
  const cables=cab.length?`<section class="section em-cables"><h2 class="h2">Cables from your missions <span class="chip">${cab.length}</span></h2><ul class="em-cl">${cab.map(c=>`<li class="em-c k-${c.k}"><span class="em-c-t">${c.txt}</span>${c.act?`<span class="row">${c.act}</span>`:''}</li>`).join('')}</ul></section>`:'';
  /* the goodwill the open missions add in a day, as things stand */
  const day=open.reduce((s,id)=>{const L=emLv(emMission(n,id)),g=gwOf(n,id);return s+Math.max(0,Math.min(EM_LV[L].gw+(emRecip(id)?1:0),emCapOf(L)-g));},0),emb=open.filter(id=>emLv(emMission(n,id))>=3).length;
  const fig=(v,l)=>`<div><dt>${l}</dt><dd class="num">${v}</dd></div>`,D=emDesk(n,ids),shown=D.list.filter(D.open);
  const head=`<section class="section em-head"><div class="em-hd"><div><h2 class="h2">Missions abroad</h2><p class="muted">${ids.length} of ${seats} ${seats===1?'place':'places'} in use${nx?` · another opens at ${esc(fmtPopShort(nx))} people`:''}.</p></div>${ids.length?`<dl class="em-figs">${fig(open.length,'Open')}${fig(emb,emb===1?'Embassy':'Embassies')}${fig('+'+day,'Goodwill a day')}</dl>`:''}</div>${ids.length>1?emBar(D):''}${emRow(n,D,ids.length,seats,pop,now)}${D.list.length>1&&!shown.length?'<p class="hint em-tip">Press a mission to open it here.</p>':''}</section>`;
  return `${msg}${cables}${head}${shown.length?`<div class="em-cards">${shown.map(id=>emCard(n,id,now,D.fold(id))).join('')}</div>`:''}${ids.length>1?emAllHTML(n,now):''}${emOpenForm(n,now)}${emHostedHTML(n)}${emHowHTML(n,D.small)}`;
}
/* ── em: acting ── */
function emOpen(id){
  const n0=S.nation;if(!n0||OBS||PV)return;const now=Date.now(),x=findNation(id);
  if(!emCanOpen(n0,x)){toast('A mission cannot be opened there.');return;}
  if(emIds(n0).length>=emSeatsFor(popNow(n0,now),n0)){toast('Every place for a mission is taken.');return;}
  const n=clone(n0);n.ems={...emOf(n),[id]:{l:0,s:0,o:now}};commit(n);EMU.to='';EMU.msg='';
  toast(`${emEnvoy(n0,id)} leaves for ${x.n.name}. Send the first materials and the outpost can begin.`);render();
}
function emGive(id,r,amt){
  const n0=S.nation;if(!n0||OBS||PV||!RES.includes(r))return;const now=Date.now(),m0=emMission(n0,id),st=emStatusOf(n0,id);
  if(!m0){toast('There is no mission there.');return;}
  if(st!=='open'&&st!=='building'){toast('That mission cannot work just now.');return;}
  const B=emStage(m0,emOrd(n0,id));if(!B){toast('The Embassy is complete.');return;}if(B.u){toast('The builders are at work on this stage already.');return;}
  const left=emNeed(B.m,B.g)[r]||0;if(left<=0){toast(`This stage needs no more ${resName(r)}.`);return;}
  const stk=stockNow(n0,now),give=Math.floor(Math.min(amt,left,num0(stk[r]))*10)/10;if(give<0.1){toast(`You have no ${resName(r)} to spare.`);return;}
  const n=clone(n0);stk[r]-=give;emPaidFrom(n,stk,now);const done=emPut(n,id,{[r]:give},now);
  commit(n);toast(done?`Everything is delivered. The works take ${fmtDur(B.h*3600e3)}.`:`${n.name} sent ${fmtAmt(give)} ${resName(r)} to the builders in ${findNation(id).n.name}.`);render();
}
function emPaidFrom(n,stk,now){n.stock=roundStock(stk);n.stockAt=now;n._stockSet=true;}
/* everything the stock can give at once: to one mission (id), or to all of them in the player's order */
function emSend(id){
  const n0=S.nation;if(!n0||OBS||PV)return;const now=Date.now(),stk=stockNow(n0,now);let P;
  if(id){const k=emKind(n0,id),B=emStage(emMission(n0,id),emOrd(n0,id));if(k!=='wait'&&k!=='idle'){toast(k==='work'?'The builders are at work on this stage already.':'That mission takes no materials just now.');return;}P=[{id,B,...emShare(B,{...stk})}];}
  else P=emPlan(n0,stk);
  P=P.filter(p=>Object.keys(p.g).length);if(!P.length){toast(id?'You have none of what this stage needs.':'You have none of what your missions need.');return;}
  const n=clone(n0),sum={},done=[];for(const p of P){for(const r in p.g){stk[r]-=p.g[r];sum[r]=Math.round(((sum[r]||0)+p.g[r])*10)/10;}if(emPut(n,p.id,p.g,now))done.push(p);}
  emPaidFrom(n,stk,now);commit(n);
  const what=list(RES.filter(r=>sum[r]).map(r=>`${fmtAmt(sum[r])} ${resName(r)}`)),nm=q=>findNation(q.id).n.name;
  toast(P.length===1?`Sent ${what} to ${nm(P[0])}.${done.length?` The builders start: ${fmtDur(P[0].B.h*3600e3)}.`:''}`:`Sent ${what} to ${P.length} missions.${done.length?` The builders start in ${list(done.map(nm))}.`:''}`);render();
}
/* the order of sending, and who is sent to, as the player sets them */
function emSetQ(f){const n0=S.nation;if(!n0||OBS||PV)return;const n=clone(n0),q=emQOf(n),L=emIds(n);n.emq={o:q.o.slice(),s:{...q.s}};f(n);
  n.emq.o=n.emq.o.filter(id=>L.includes(id));for(const id in n.emq.s)if(!L.includes(id))delete n.emq.s[id];commit(n);render();}
function emHurry(id){
  const n0=S.nation;if(!n0||OBS||PV)return;const now=Date.now(),m0=emMission(n0,id),x=findNation(id);
  if(!m0||!m0.u||m0.u<=now||emKind(n0,id)!=='work'){toast('There are no works to hurry there.');return;}
  if(m0.h){toast('Those builders work double shifts already.');return;}
  if(!mdOk(n0,'emSpeed',now)){toast(mdShort(n0,'emSpeed',now));return;}
  const n=clone(n0);if(!emHurried(n.ems[id],now))return;mdSpend(n,'emSpeed',now);commit(n);
  toast(`The builders in ${x.n.name} work double shifts: they finish in ${fmtDur(n.ems[id].u-now)}.`);render();
}
function emClose(id){
  const n0=S.nation;if(!n0||OBS||PV||!emMission(n0,id))return;const x=findNation(id);
  const n=clone(n0);n.ems={...emOf(n)};delete n.ems[id];commit(n);EMU.close='';
  toast(`The flag comes down${x?' in '+x.n.name:''}. The mission is closed.`);render();
}
function emExpel(id){
  const n0=S.nation,x=findNation(id);if(!n0||OBS||PV||!x||x.npc)return;const now=Date.now();
  const n=clone(n0);n.emx={...(n.emx&&typeof n.emx==='object'?n.emx:{}),[id]:now};
  n.gw={...(n.gw||{}),[id]:clamp(gwOf(n,id)-EM_EXPEL_GW,-GW_MAX,GW_MAX)};n._emw={[id]:'You expelled their mission'};commit(n);
  toast(`${x.n.name}’s mission is expelled. Its staff have a day to pack.`);render();
}
function emReadmit(id){
  const n0=S.nation,x=findNation(id);if(!n0||OBS||PV)return;
  const n=clone(n0);n.emx={...(n.emx||{})};delete n.emx[id];if(!Object.keys(n.emx).length)delete n.emx;commit(n);
  toast(`${x?x.n.name+'’s':'The'} mission may return.`);render();
}
NORM_HOOKS.push(emNorm);
/* the hurry spends from the mandate; the Government page lists it under the decrees, as the laboratory's are */
Object.defineProperty(MD_COST,'emSpeed',{value:EM_SPEED,enumerable:false,writable:true,configurable:true});
mdCard=(f=>function(n,now){const h=f.apply(this,arguments);if(!emIds(n).length)return h;
  return h.replace(/(<ul class="gv-md-c">[\s\S]*?<\/ul>)/,m=>`${m}<p class="hint gv-md-sp">Your missions abroad can spend from the same mandate:</p><ul class="gv-md-c em-md-list"><li><span>Hurry the builders at a mission</span><button type="button" class="linkish small" data-act="em-tab">Embassies</button><b>${mdCost(n,'emSpeed')}</b></li></ul>`);
})(mdCard);
/* every save, first of all (unshift: before the honours are counted, so a level that opens earns its honour in the
   same save): works whose time is up, and those that can begin */
COMMIT_HOOKS.unshift((n,old,now)=>{
  if(!n||n.npc)return [];now=now||Date.now();const out=[];
  try{
    for(const id of emIds(n)){const B=emPaid(n,id);if(B)n.ems={...n.ems,[id]:{...n.ems[id],u:now+B.h*3600e3,us:now}};}
    const E=emOf(n);if(!Object.values(E).some(m=>m&&m.u&&m.u<=now))return out;n.ems={...E};
    for(const id of Object.keys(n.ems)){
      const m0=n.ems[id];if(!m0||typeof m0!=='object'||Array.isArray(m0)||!(m0.u&&m0.u<=now))continue;
      const m=n.ems[id]={...m0},x=findNation(id),nm=x?x.n.name:'abroad';
      for(let i=0;i<12;i++){const a=emAdvance(m,now);if(!a)break;
        if(a.level){n.emh=Math.max(n.emh|0,a.level);
          out.push({m:a.level===1?`Your outpost in ${nm} is open, and ${emEnvoy(n,id)} has presented letters of credence.`:`Your ${EM_LV[a.level].n} in ${nm} is open. ${EM_UNL.filter(u=>u[3]===a.level).length} new pieces of stationery and finery are yours to use.`,go:{v:'diplomacy',l:'See your embassies'}});}
        else out.push(`${a.stage.nm} is finished at your mission in ${nm} (${a.stage.j+1} of ${a.stage.N}).`);}
    }
    const c3=emIds(n).filter(id=>emLv(emMission(n,id))>=3).length;if(c3>(n.em3|0))n.em3=c3;
  }catch(e){console.warn('embassies',e);}
  return out;
});
/* every save, after the goodwill reasons are noted: the day's goodwill, the host's army noted */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];delete n._emw;now=now||Date.now();const out=[];
  try{
    const E=emOf(n);if(!Object.keys(E).length)return out;n.ems={...E};
    for(const id of Object.keys(n.ems)){
      const m0=n.ems[id];if(!m0||typeof m0!=='object'||Array.isArray(m0)){delete n.ems[id];continue;}
      const m=n.ems[id]={...m0},x=findNation(id),nm=x?x.n.name:'abroad';
      const st=emStatusOf(n,id),L=emLv(m);
      if(st==='open'&&x){
        const cur=gwOf(n,id),add=emDrift(m,cur,L,emRecip(id),now);
        if(add>0){n.gw={...(n.gw||{}),[id]:cur+add};n.gwl=(Array.isArray(n.gwl)?n.gwl:[]).concat({i:id,d:add,t:now,w:`Your ${EM_LV[L].n.toLowerCase()} in ${nm}`}).slice(-80);}
        if(L>=2&&(!m.apt||now-m.apt>=2*DAY)){try{m.ap=Math.round(armyPower(x.n)*1000)/1000;m.apt=now;}catch(e){}}
      }else if(m.dt&&(x||emAllIn()))delete m.dt;
    }
    const c3=emIds(n).filter(id=>emLv(emMission(n,id))>=3).length;if(c3>(n.em3|0))n.em3=c3;
  }catch(e){console.warn('embassies',e);}
  return out;
});
alGwWhy=(f=>function(n,old,id,d){return n&&n._emw&&n._emw[id]?n._emw[id]:f.apply(this,arguments);})(alGwWhy);
alGiftGw=(f=>function(v,to){const b=f.apply(this,arguments);try{const st=emStatusOf(S.nation,to);if(st!=='open')return b;return emGiftGw(b,v,emLv(emMission(S.nation,to)));}catch(e){return b;}})(alGiftGw);
/* works finish by themselves, as the laboratory's do */
setInterval(()=>{const n=S.nation;if(!n||OBS||PV||tabPassive||S.mode==='readonly')return;const now=Date.now();
  if(Object.values(emOf(n)).some(m=>m&&m.u&&m.u<=now)){commit(clone(n));render();}},5000);
/* the Diplomacy page: an Embassies tab after Treaties, a card on the Overview, a chip and a button on Relations, the
   war warnings in Waiting for you and on the bell */
DP_TABS.splice(DP_TABS.findIndex(t=>t[0]==='treaties')+1,0,['embassies','Embassies']);
DP_BADGES.push(now=>({embassies:emCables(S.nation,now).length+emWaiting(S.nation,now).length}));
dpView=(f=>function(now){
  const h=f.apply(this,arguments);now=now||Date.now();let pane='',k=0;
  try{pane=emTab(now);}catch(e){pane=`<div class="empty"><p class="empty-h">This part could not be drawn</p><p>${esc(e.message)}</p></div>`;}
  return h.replace(/<\/div>\s*$/,`<section class="dp-pane" id="dp-p-embassies" role="tabpanel" aria-labelledby="dp-tab-embassies" data-dp="embassies">${pane}</section></div>`);
})(dpView);
dpOverview=(f=>function(now){
  const h=f.apply(this,arguments);try{const n=S.nation;now=now||Date.now();const ids=emIds(n),seats=emSeatsFor(popNow(n,now),n),c=emCables(n,now),open=ids.filter(id=>emLv(emMission(n,id))>=1).length;
    const card=`<div class="dp-card"><p class="eyebrow">Embassies</p><p class="dp-big">${ids.length} of ${seats} ${seats===1?'mission':'missions'}</p><p class="hint">${ids.length?`${open} open${c.length?`, ${c.length} ${c.length===1?'cable':'cables'} waiting`:''}.`:'An outpost abroad adds goodwill every day and warns you of war.'}</p><div class="row dp-card-a"><button type="button" class="btn ghost sm" data-act="dp-tab" data-v="embassies">Embassies</button></div></div>`;
    return h.replace('data-v="gifts">Send a gift</button></div></div>',m=>m+card);}catch(e){return h;}
})(dpOverview);
dpRelations=(f=>function(){return f.apply(this,arguments).replace(/(<button type="button" class="btn ghost sm" data-act="spy-go" data-id="([^"]+)">Spy<\/button>)/g,(m,a,id)=>`<button type="button" class="btn ghost sm" data-act="em-go" data-id="${id}">Embassy</button>${a}`);})(dpRelations);
tyChips=(f=>function(id){const h=f.apply(this,arguments);try{const m=emMission(S.nation,id);return m?h+`<span class="chip em-chip" title="Your mission there">${EM_ICO}${esc(emWord(emLv(m)))}</span>`:h;}catch(e){return h;}})(tyChips);
dpWaiting=(f=>function(now){const items=f.apply(this,arguments);try{now=now||Date.now();for(const c of emCables(S.nation,now))if(c.k==='war')items.push({k:'emb',h:`<span>${c.txt}</span>`,b:c.act||''});
  const w=emWaiting(S.nation,now);if(w.length){const x=findNation(w[0]);items.push({k:'emw',h:`<span>${w.length===1?`The builders at your mission in <span data-no-tr="">${esc(x?x.n.name:'abroad')}</span> wait for materials.`:`The builders at ${w.length} of your missions wait for materials.`}</span>`,b:w.length===1?`<button type="button" class="btn sm" data-act="em-go" data-id="${esc(w[0])}">Send materials</button>`:'<button type="button" class="btn sm" data-act="em-tab" data-v="all">Send to all</button>'});}}catch(e){}return items;})(dpWaiting);
NOTIF_SOURCES.push((n,now)=>{try{return emCables(n,now).filter(c=>c.bell).map(c=>({t:c.t,k:'emb',kl:'Embassies',txt:c.txt.replace(/<[^>]+>/g,''),go:'diplomacy'}));}catch(e){return [];}});
/* works ended at a mission, in the two weeks past: the bell has it (and the nav its dot) */
NOTIF_SOURCES.push((n,now)=>{try{if(!n||n.npc)return [];const out=[];for(const id of Object.keys(emOf(n))){const d=emDone(n,id);if(d&&d.t<=now&&now-d.t<14*DAY)out.push({t:d.t,k:'emb',kl:'Embassies',txt:d.txt,go:'diplomacy'});}return out;}catch(e){return [];}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-v="diplomacy"]');if(!el)return;const k=el.querySelector('.nt-k');if(k&&/^Embassies/.test(k.textContent))AL.tab='embassies';},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='em-to'){EMU.to=t.value;render();}else if(t&&t.id==='em-sort')emSetView({s:t.value});});
function emShow(id){const c=document.getElementById('em-'+id);if(c){c.scrollIntoView({block:'start'});c.focus({preventScroll:true});}}
/* a card folded: back to its plot in the row */
function emFold(){const id=EMU.at;EMU.at='';render();const p=[...document.querySelectorAll('.em-plot[data-id]')].find(b=>b.dataset.id===id);if(p){p.scrollIntoView({block:'nearest'});p.focus({preventScroll:true});}}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="em-"]');if(!el)return;const a=el.dataset.act,id=el.dataset.id||'';
  if(a==='em-open')emOpen(EMU.to);
  else if(a==='em-give')emGive(id,el.dataset.r,el.dataset.v==='max'?Infinity:+el.dataset.v);
  else if(a==='em-send')emSend(id);
  else if(a==='em-hurry')emHurry(id);
  else if(a==='em-tab'){AL.tab='embassies';if(S.view!=='diplomacy')go('diplomacy');else render();if(el.dataset.v==='all')setTimeout(()=>{const c=document.getElementById('em-all');if(c)c.scrollIntoView({block:'start'});},60);}
  else if(a==='em-close-ask'){EMU.close=id;render();}
  else if(a==='em-close-no'){EMU.close='';render();}
  else if(a==='em-close')emClose(id);
  else if(a==='em-expel')emExpel(id);
  else if(a==='em-readmit')emReadmit(id);
  else if(a==='em-pick'){if(!emDesk(S.nation,emIds(S.nation)).fold(id))emShow(id);else if(EMU.at===id)emFold();else{EMU.at=id;render();emShow(id);}}
  else if(a==='em-fold')emFold();
  else if(a==='em-view')emSetView({v:el.dataset.v});
  else if(a==='em-filter'){EMU.f=el.dataset.v;render();}
  else if(a==='em-q-on')emSetQ(n=>{const k=emKind(n,id),on=!emSends(n,id,k);if(on===(k==='wait'))delete n.emq.s[id];else n.emq.s[id]=on?1:0;});
  else if(a==='em-q-by')emSetQ(n=>{n.emq.o=emSorted(n,el.dataset.v);});
  else if(a==='em-q-mv')emSetQ(n=>{n.emq.o=emMove(n,id,el.dataset.v,emPlan(n,{}).map(p=>p.id));});
  else if(a==='em-census'){S.result=null;S.censusKey='host';go('census');}
  else if(a==='em-go'){if(!emMission(S.nation,id))EMU.to=id;else{EMU.at=id;if(EMU.f&&emKind(S.nation,id)!==EMU.f)EMU.f='';}AL.tab='embassies';if(S.view!=='diplomacy')go('diplomacy');else{render();if(emMission(S.nation,id))emShow(id);else{const c=document.getElementById('em-to');if(c)c.scrollIntoView({block:'center'});}}}
  else if(a==='em-new'){const c=document.getElementById('em-new'),s=document.getElementById('em-to');if(c)c.scrollIntoView({block:'center'});if(s)s.focus({preventScroll:true});}
});
/* stationery and finery, kept for good: papers (LP_X, with their own stylesheet: the papers' was written already),
   seals and the card in CSS, two signatures, a postage stamp and a decree stamp */
Object.assign(LP_X,{
  'lp-em-outpost':{n:'Outpost Notepaper',bg:'#f4efe2',ink:'#2b2418',bd:'#c8b994',acc:'#7a5a2a',g:'⚑',pat:LP_LINES('rgba(122,90,42,.12)')},
  'lp-em-minute':{n:'Foreign Office Minute',bg:'#eef2ee',ink:'#16271f',bd:'#8fa89a',acc:'#1f5f4e',g:'F.O.',ff:'"IBM Plex Mono","Courier New",monospace',pat:'linear-gradient(90deg,transparent 0 30px,rgba(31,95,78,.3) 30px 31px,transparent 31px),'+LP_LINES('rgba(31,95,78,.08)'),pl:'40px'},
  'lp-em-residence':{n:'Ambassador’s Letterhead',bg:'#fbf7ec',ink:'#1e1a12',bd:'#b8963c',acc:'#8a6a1c',g:'❂',bw:'2px',ff:'"Bodoni Moda",Georgia,serif',sh:'inset 0 0 0 3px #fbf7ec,inset 0 0 0 4px #b8963c'},
  'lp-em-corps':{n:'Corps Diplomatique',bg:'#10263a',ink:'#eef1f4',bd:'#7f9cb5',acc:'#d8c27a',g:'CD',bw:'2px',ff:'Cinzel,Georgia,serif',sh:'inset 0 0 0 3px #10263a,inset 0 0 0 4px rgba(216,194,122,.6)',pat:'repeating-linear-gradient(135deg,transparent 0 10px,rgba(216,194,122,.06) 10px 11px)'}});
{const ids=['lp-em-outpost','lp-em-minute','lp-em-residence','lp-em-corps'];
  const css=ids.map(id=>{const v=LP_X[id];return `.${id}{--lp-bg:${v.bg};--lp-ink:${v.ink};--lp-bd:${v.bd};--lp-acc:${v.acc}${v.pat?`;--lp-pat:${v.pat}`:''}${v.bw?`;--lp-bw:${v.bw}`:''}${v.sh?`;--lp-sh:${v.sh}`:''}${v.pl?`;--lp-pl:${v.pl}`:''}${v.ff?`;--lp-ff:${v.ff}`:''}}`;}).join('\n');
  try{const el=document.createElement('style');el.id='lp-papers-em';el.textContent=css;document.head.appendChild(el);}catch(e){}}
Object.assign(UNLOCKS,Object.fromEntries(EM_UNL.map(([id,k,n])=>[id,{k,n,src:'em'}])));
UNLOCK_SOURCES.push({earned:n=>{if(!n||n.npc)return [];const h=emHi(n),c=emCorps(n);return EM_UNL.filter(u=>u[3]<=3?h>=u[3]:c>=3).map(u=>u[0]);},
  how:id=>{const u=EM_UNL.find(q=>q[0]===id);if(!u)return null;return u[3]===1?'Open an outpost in another nation (Diplomacy › Embassies).':u[3]<=3?`Raise a mission abroad to ${u[3]===3?'an Embassy':'a Foreign Office'} (Diplomacy › Embassies).`:'Keep three Embassies open at once (Diplomacy › Embassies).';}});
uxUnlockInfo=(f=>function(id){return UNLOCKS[id]&&UNLOCKS[id].src==='em'?{label:'Open Embassies',view:'diplomacy',target:'#dp-p-embassies',setup:()=>{AL.tab='embassies';}}:f.apply(this,arguments);})(uxUnlockInfo);
dmSignN=(f=>function(n,lg){
  if(!n||(lg!=='lg-em-order'&&lg!=='lg-em-compliments'))return f.apply(this,arguments);
  const ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`);
  return lg==='lg-em-order'?`<span class="dm-sig hc em-order"><span class="dm-sig-c">For the Minister, by order:</span>${who}</span>`
    :`<span class="dm-sig hc em-comp"><span class="dm-sig-c">The Embassy of ${esc(n.name)} presents its compliments, and has the honour to remain, with every consideration,</span>${who}</span>`;})(dmSignN);
dmStampN=(f=>function(n,lm,t){
  if(lm!=='lm-em-pouch')return f.apply(this,arguments);
  return f.call(this,n,'lm-avion',t).replace('dm-pm lm-avion','dm-pm lm-em-pouch').replace('PAR AVION<small>BY AIR MAIL</small>','DIPLOMATIC POUCH<small>VALISE DIPLOMATIQUE</small>');})(dmStampN);
/* Customise's card picker lists the Shop's cards: Embassy Row joins them, as the Christmas card does */
shopFineryHTML=(f=>function(n){
  let h=f.apply(this,arguments);
  try{const at=h.indexOf('<div class="cz-grid cz-g-cd">');if(at<0)return h;const end=czElEnd(h,at);if(end<0)return h;
    const art=()=>{try{return shopArt('cd-em-row',n);}catch(e){return '';}};
    h=h.slice(0,end-6)+czPart(CZ_SEC_OF.card,()=>czTile('cd','cd-em-row',cz(n).cd,czMine().has('cd-em-row'),false,art,UNLOCKS['cd-em-row'].n))+h.slice(end-6);}catch(e){}
  return h;})(shopFineryHTML);
czStampArt=(f=>function(s){return s==='s-em-noted'?'<span class="cz-enx cz-enx-emn">Noted · F.O.</span>':f.apply(this,arguments);})(czStampArt);
/* honours */
achDef('dip','dip-emb1','b','A Flag Abroad','Open an outpost in another nation.',1,x=>emHi(x.n)>=1?1:0);
achDef('dip','dip-emb2','s','Chancery Hours','Raise a mission abroad to a Foreign Office.',1,x=>emHi(x.n)>=2?1:0);
achDef('dip','dip-emb3','g','Credentials Presented','Build an Embassy abroad.',1,x=>emHi(x.n)>=3?1:0);
achDef('dip','dip-emb-corps','p','Corps Diplomatique','Keep three Embassies open at once.',3,x=>emCorps(x.n));
HELP_EXT.push({k:'embassies',t:'Embassies',body:()=>`<p>On the Diplomacy page’s Embassies tab you can open a mission in another nation of the region, player or computer, as long as you are at peace with it. Every mission starts as an <b>Outpost</b> and can be raised to a <b>Foreign Office</b> and then an <b>Embassy</b>, each level built in stages like the Research Lab: send each stage its materials from your stock, then the builders need some hours.</p>
  <p>An open mission raises your goodwill with its host every day, up to a ceiling that grows with the level. It warns you of a computer nation’s declaration of war before it comes (6, 12 or 24 hours ahead), and of a player’s record with you turning cold. From a Foreign Office it measures their army against yours, warns when it grows, and makes your gifts to them count more. Each level unlocks letter paper, seals, signatures and finery for good. Your people decide how many missions you may keep: ${emSeatWords()}. Each mission costs ${Math.round(EM_STEP*100)}% more in materials than the one you opened before it.</p>
  <p>A war with the host closes the mission until peace. A player may expel a mission from their country (it costs them ${EM_EXPEL_GW} goodwill with you), and let it return later.</p>`});
/* the browser tests' window (EDICTUM_PROBE, EMX) */
function emProbe(){return {EM_MAX,emIds,emOrd,emMul,emNextSeat,emWaiting,emDone,emKind,emPlan,emOrder,emSends,emMove,emSorted,emHosts,emHostOf,emHostGoods,emSend,emHurry,emView,emDesk,EM_HOST,EM_SPEED,EM_LV,EM_SEATS,EM_UNL,EMU,emOf,emMission,emStage,emTotals,emAdvance,emDrift,emGiftGw,emWarCast,emWarCtx,emCables,emStatusOf,emHi,emCorps,emSeatsFor,emOpen,emGive,emClose,emExpel,emReadmit,emTab,npcWarP};}

/* ───────── the riddle of the week (17 November 2026) ─────────
   Every Monday at 08:00 UTC (weekStart) the riddle job (jobs/fx/riddle.mjs) sets each region a riddle: a few lines that
   point at one hex of the map, counted from the capital of one of its computer nations. It is riddles/{region}_{yyyymmdd}
   (functions/riddle-rules.js; RD_RULES is its copy, test/riddle.test.mjs keeps them in step). The answer stays on the
   server (riddleKeys/, which no player reads) until the week is over, when the job writes it into the riddle (a).
   The Dispatch prints the riddle in its features column, with the first to find it and last week's answer. On the map,
   the panel of any land hex offers "This is the riddle's answer…": a guess goes to the server (civic op rdGuess), which
   says right or wrong; RD_RULES.tries a week, the same hex twice counts once. The player's own guesses come back from
   riddles/{id}/guesses/{uid} and are marked on the map. A right answer is counted once per riddle (n.rdo, the ids solved)
   in the tally: rdl solved, rdlt among the first ten, rdl1 the very first. Among the first ten earns "the Sharp-Eyed". */
const RD_RULES={tries:3,top:10,week:7*86400000,lc:5,goods:50};
const RD_ID=/^[a-z0-9-]{1,40}_\d{8}$/;
const RD={id:'',cur:null,prev:null,mine:null,un:[],busy:false,ask:-1,drawn:''};
function rdIdAt(t){const d=new Date(weekStart(t));return REG.id+'_'+d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');}
function rdNorm(id,d){
  if(!d||!RD_ID.test(id))return null;const n=v=>typeof v==='number'&&isFinite(v)?v:0,s=(v,m)=>typeof v==='string'?v.slice(0,m):'';
  const q=Array.isArray(d.q)?d.q.filter(l=>typeof l==='string').slice(0,8).map(l=>l.slice(0,240)):[];
  const top=Array.isArray(d.top)?d.top.filter(x=>x&&typeof x==='object').slice(0,RD_RULES.top).map(x=>({u:s(x.u,128),nm:s(x.nm,80)||'A nation',t:n(x.t)})):[];
  return {id,reg:s(d.reg,40),t:n(d.t),x:n(d.x),q,n:n(d.n),top,cap:s(d.cap,128),a:Number.isInteger(d.a)?d.a:-1};
}
function rdStop(){for(const u of RD.un)try{u();}catch(e){}RD.un=[];}
/* a change redraws only the Dispatch's riddle box, in place (another nation solving it changes the count, and a whole
   page drawn again mid-read would jump); the page is drawn again only the first time a riddle has a box to fill */
function rdPaint(){try{
  if(S.view==='dispatch'){const el=document.getElementById('dsp-p-riddle');let h='';try{h=rdBox(Date.now());}catch(e){}
    if(el&&h){const hd=el.querySelector('.dsp-sh');el.innerHTML=(hd?hd.outerHTML:'')+h;}
    else if(h&&!el&&RD.drawn!==RD.id&&!alTyping()){RD.drawn=RD.id;quietRender();}}
  else if(S.view==='map'){updateMapPanel();redrawMaps();}
}catch(e){}}
/* this week's riddle and last week's, and this nation's guesses at this week's */
function rdConnect(){if(hmQuiet())return;
  if(!S.db||S.mode!=='world'&&!(OBS&&S.obsOn))return;const now=Date.now(),id=rdIdAt(now);if(RD.id===id&&RD.un.length)return;
  rdStop();RD.id=id;RD.cur=null;RD.prev=null;RD.mine=null;RD.ask=-1;const prev=rdIdAt(weekStart(now)-1);
  try{RD.un.push(S.db.doc('riddles/'+id).as('riddle.current').onSnapshot(s=>{RD.cur=s.exists?rdNorm(id,s.data()):null;rdPaint();},()=>{}));}catch(e){}
  try{RD.un.push(S.db.doc('riddles/'+prev).as('riddle.previous').onSnapshot(s=>{RD.prev=s.exists?rdNorm(prev,s.data()):null;rdPaint();},()=>{}));}catch(e){}
  if(S.uid&&!OBS)try{RD.un.push(S.db.doc('riddles/'+id+'/guesses/'+S.uid).as('riddle.guess').onSnapshot(s=>{const d=s.exists?s.data():null;
    RD.mine=d?{g:Array.isArray(d.g)?d.g.filter(Number.isInteger).slice(0,RD_RULES.tries):[],ok:Number(d.ok)||0,r:Number(d.r)||0}:null;rdPaid(id,RD.mine);rdPaint();},()=>{}));}catch(e){}
}
/* a guess the server counted right that this nation was not paid for: one the riddle job counted later (a key set before
   the frontier, moved by jobs/fx/riddle.mjs, whose right hex was judged wrong meanwhile). Paid once, as a right answer is
   (n._rdw, the commit hook below); the guesses document is the server's alone to write. */
function rdPaid(id,M){
  if(!M||!M.ok||!S.nation||OBS||S.nation.npc||(S.nation.rdo||[]).includes(id))return;
  const n=clone(S.nation);n._rdw={id,rank:M.r};commit(n);
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{rdConnect();}catch(e){}return r;})(connect);
/* a new week brings a new riddle */
setInterval(()=>{try{if(RD.id&&rdIdAt(Date.now())!==RD.id){RD.id='';rdConnect();}}catch(e){}},60000);
function rdOpen(now){now=now||Date.now();const R=RD.cur;return !!R&&R.reg===REG.id&&now>=R.t&&now<R.x;}
function rdLeft(){const M=RD.mine;return M&&M.ok?0:RD_RULES.tries-(M?M.g.length:0);}
const rdOrd=k=>k+(k%100>=11&&k%100<=13?'th':['th','st','nd','rd'][k%10]||'th');
async function rdGuessAt(c){
  const R=RD.cur;if(!R||RD.busy||!rdOpen())return;if(OBS){toast(obsWord()+': nothing can be changed.');return;}
  RD.busy=true;updateMapPanel();
  try{const r=(await alReq({op:'rdGuess',rid:R.id,c}))||{};
    if(r.right){if(!r.again){const n=clone(S.nation);n._rdw={id:R.id,rank:r.rank};commit(n);setTimeout(()=>{try{if(S.nation&&!OBS)commit(clone(S.nation));}catch(e){}},60);}
      toast(`You found it! You are the ${rdOrd(r.rank)} to solve this week’s riddle${r.rank<=RD_RULES.top?`, so ${REGION} will remember you`:''}. +${RD_RULES.lc} land credits and +${RD_RULES.goods} goods.`);}
    else toast(r.same?'You already guessed that hex.':r.left>0?`Not this hex. ${r.left} ${r.left===1?'guess':'guesses'} left this week.`:'Not this hex, and that was your last guess this week. The answer comes out on Monday.');
  }catch(e){toast(alErrText(e));}
  finally{RD.busy=false;RD.ask=-1;updateMapPanel();redrawMaps();}
}
/* a right answer counts once per riddle: n.rdo keeps the ids solved (each worth RD_RULES.lc land credits: rdCredits,
   beside landEarned), n.rdh the solves with their time and place for the region's happenings, and n.rdp the ids whose
   RD_RULES.goods were paid, so a riddle solved before the reward existed is paid at the next commit */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return [];const w=n._rdw;delete n._rdw;now=now||Date.now();
  if(w&&typeof w.id==='string'&&RD_ID.test(w.id)&&!(n.rdo||[]).includes(w.id)){
    n.rdo=(n.rdo||[]).concat(w.id).slice(-30);gbBump(n,'rdl',1,now);if(w.rank>0&&w.rank<=RD_RULES.top)gbBump(n,'rdlt',1,now);if(w.rank===1)gbBump(n,'rdl1',1,now);
    n.rdh=(n.rdh||[]).concat({i:w.id,t:now,r:Number.isInteger(w.rank)&&w.rank>0?w.rank:0}).slice(-12);}
  const due=(n.rdo||[]).filter(id=>!(n.rdp||[]).includes(id));
  if(due.length){const st=stockNow(n,now);st.goods=stockLimit(n,'goods',num0(st.goods)+RD_RULES.goods*due.length,st.goods);n.stock=roundStock(st);n.stockAt=now;n.rdp=(n.rdp||[]).concat(due).slice(-30);}
  return [];
});
NORM_HOOKS.push((n,d)=>{
  const ids=k=>{if(d&&Array.isArray(d[k])){const a=[...new Set(d[k].filter(v=>typeof v==='string'&&RD_ID.test(v)))].slice(-30);if(a.length)n[k]=a;else delete n[k];}else delete n[k];};
  ids('rdo');ids('rdp');
  if(d&&Array.isArray(d.rdh)){const a=d.rdh.filter(e=>e&&typeof e.i==='string'&&RD_ID.test(e.i)&&typeof e.t==='number'&&isFinite(e.t)&&e.t>0).slice(-12).map(e=>({i:e.i,t:e.t,r:Number.isInteger(e.r)&&e.r>0?e.r:0}));if(a.length)n.rdh=a;else delete n.rdh;}else delete n.rdh;
});
/* in the region's happenings (Region › Happenings and the region chat's): who solved the riddle, and how soon */
HAP_SOURCES.push((x,now)=>{const n=x&&x.n;if(!n||n.npc||!Array.isArray(n.rdh))return [];const nm=nationLink(x.id,n.name,x.me);
  return n.rdh.filter(e=>e.t<=now).map(e=>({t:e.t,txt:`${nm} solved the <button type="button" class="linkish" data-act="go" data-v="dispatch">riddle of the week</button>${e.r>0&&e.r<=RD_RULES.top?`, the ${rdOrd(e.r)} in ${esc(REGION)} to find it`:''}.`}));});

/* the Dispatch's box: the riddle, how this nation stands, the first to find it, and last week's answer */
function rdBox(now){
  const R=RD.cur&&RD.cur.reg===REG.id?RD.cur:null,P=RD.prev&&RD.prev.reg===REG.id&&RD.prev.a>=0?RD.prev:null;if(!R&&!P)return '';
  const M=RD.mine,left=rdLeft(),open=rdOpen(now);
  const st=!R?'':M&&M.ok?`<b>You found it</b>: the ${rdOrd(M.r)} in ${esc(REGION)}.`:!open?'This riddle is closed.':left<=0?`You have used your ${RD_RULES.tries} guesses. The answer comes out on Monday.`
    :`You have ${left} of ${RD_RULES.tries} guesses. Find the hex on the map, open it, and choose <b>This is the riddle’s answer</b>. Finding it pays ${RD_RULES.lc} land credits and ${RD_RULES.goods} goods, and the first ${RD_RULES.top} to find it are named here.`;
  const who=L=>L.map(x=>`<b>${esc(x.nm)}</b>`).join(', ');
  return `${R?`<div class="rd-now"><p class="dsp-vh">Where am I?</p><ol class="rd-q">${R.q.map(l=>`<li>${esc(l)}</li>`).join('')}</ol>
      <p class="rd-st">${st}</p>
      <p class="rd-acts"><button type="button" class="btn sm" data-act="rd-map">Look on the map</button></p>
      <p class="dsp-small">${R.n?`Found so far by ${R.n} ${R.n===1?'nation':'nations'}${R.top.length?`; first ${who(R.top.slice(0,5))}${R.top.length>5?` and ${R.top.length-5} more of the first ten`:''}`:''}.`:'Nobody has found it yet.'} Closes ${esc(fmtDate(R.x))}, ${esc(fmtTime(R.x))}.</p></div>`:''}
    ${P?`<div class="rd-last"><p class="dsp-vh">Last week’s answer</p><p>${esc(cap1(placePhrase(P.a)))}. <button type="button" class="linkish" data-act="rd-show" data-c="${P.a}">Show it on the map</button></p>
      <p class="dsp-small">${P.n?`Found by ${P.n} ${P.n===1?'nation':'nations'}${P.top[0]?`, first of all ${who([P.top[0]])}`:''}.`:'Nobody found it.'}</p></div>`:''}`;
}
/* the map's panel: answer with this hex, or what this nation guessed here */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||c<0||!S.nation||S.mode!=='world'||OBS||!rdOpen()||MAP.T[c]<2)return '';
  const M=RD.mine,left=rdLeft();if(M&&M.ok)return '';
  if(M&&M.g.includes(c))return '<section class="rd-here"><p class="hint">You guessed this hex for the riddle of the week. It was not the one.</p></section>';
  if(left<=0)return '';
  const g=`${left} ${left===1?'guess':'guesses'} left this week`;
  if(RD.ask===c)return `<section class="rd-here"><p><b>Answer the riddle of the week with this hex?</b> <span class="hint">${g}.</span></p><div class="row"><button type="button" class="btn sm" data-act="rd-guess" data-c="${c}"${RD.busy?' disabled':''}>Yes, this is it</button><button type="button" class="btn ghost sm" data-act="rd-ask-no">Not yet</button></div></section>`;
  return `<section class="rd-here"><button type="button" class="btn ghost sm" data-act="rd-ask" data-c="${c}">This is the riddle’s answer…</button> <span class="hint">${g}</span></section>`;
});
/* on the map: a cross on each hex this nation guessed wrong this week, and a ring round last week's answer */
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{
  const {g,s}=M,P=RD.prev&&RD.prev.reg===REG.id&&RD.prev.a>=0?RD.prev.a:-1,G=RD.mine&&!RD.mine.ok&&rdOpen()?RD.mine.g:[];
  if(P<0&&!G.length)return;
  g.save();g.lineCap='round';
  for(const c of G){if(c<0||c>=MAP.N)continue;const x=MAP.cx[c],y=MAP.cy[c],r=2.6;g.beginPath();g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r);g.strokeStyle=M.col.down;g.lineWidth=Math.max(0.8,1.8/s);g.stroke();}
  if(P>=0&&P<MAP.N){const x=MAP.cx[P],y=MAP.cy[P];g.beginPath();g.arc(x,y,HEX_R*0.95,0,Math.PI*2);g.strokeStyle=M.col.stamp;g.lineWidth=Math.max(1,2.2/s);g.setLineDash([3/s,2/s]);g.stroke();g.setLineDash([]);
    if(s*HEX_W>=14){g.font=`700 ${Math.max(8,11/s)}px ${MAP_FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=M.col.stamp;g.fillText('?',x,y-HEX_R*1.35);}}
  g.restore();
}});
/* in the bell: a new riddle each week */
NOTIF_SOURCES.push((n,now)=>{if(!S.nation||n!==S.nation)return [];const R=RD.cur;if(!R||!rdOpen(now)||(RD.mine&&RD.mine.ok))return [];
  return [{t:R.t,k:'riddle',kl:'Riddle of the week',txt:`This week’s riddle is in the Dispatch: ${R.q[0]||'find the hex it points at.'}`,go:'dispatch'}];});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="rd-"]');if(!el)return;const a=el.dataset.act,c=+el.dataset.c;
  if(a==='rd-ask'&&Number.isInteger(c)){RD.ask=c;updateMapPanel();return;}
  if(a==='rd-ask-no'){RD.ask=-1;updateMapPanel();return;}
  if(a==='rd-guess'&&Number.isInteger(c)){rdGuessAt(c);return;}
  if(a==='rd-map'){let cc=-1;try{const T=territory(),i=RD.cur&&RD.cur.cap?T.byId[RD.cur.cap]:undefined;if(i!==undefined)cc=T.list[i].cap;}catch(e){}if(cc>=0){centerMain(cc,NEAR_Z);S.mapCell=null;}S.mapSel=null;S.mapTarget=null;go('map');return;}
  if(a==='rd-show'&&Number.isInteger(c)&&c>=0&&c<MAP.N){centerMain(c,NEAR_Z+1.5);S.mapSel=null;S.mapTarget=null;S.mapCell=c;go('map');return;}
});

achDef('press','rdl-1','b','Riddle Solved','Find the hex the riddle of the week points at.',1,x=>aT(x,'rdl'),{mp:1});
achDef('press','rdl-5','s','Puzzle Master','Solve five riddles of the week.',5,x=>aT(x,'rdl'),{mp:1});
achDef('press','rdl-20','g','Sphinx of the Region','Solve twenty riddles of the week.',20,x=>aT(x,'rdl'),{mp:1});
achDef('press','rdl-top','s','Sharp-Eyed','Be among the first ten in your region to solve a riddle of the week.',1,x=>aT(x,'rdlt'),{mp:1,u:'t-sharp'});
achDef('press','rdl-first','g','First to the Answer','Be the first in your region to solve a riddle of the week.',1,x=>aT(x,'rdl1'),{mp:1});

HELP_EXT.push({k:'riddle',t:'Riddle of the week',body:()=>`<p>Every Monday at 08:00 UTC each region gets a riddle in the Dispatch, in its features column. Its lines point at one hex of your region’s map: they count hexes from the capital of one of the computer nations, name a direction and the ground, and add what is needed until only one hex fits.</p>
  <p>Find it on the map and open the hex. Its panel offers <b>This is the riddle’s answer…</b>. You have ${RD_RULES.tries} guesses a week; a wrong guess is marked with a cross on your map. Finding it pays ${RD_RULES.lc} land credits and ${RD_RULES.goods} goods, and the region’s Happenings tell everyone you did. The first ten nations to find it are named in the Dispatch, and earn the title “the Sharp-Eyed”.</p>
  <p>When the week is over, the Dispatch shows last week’s answer, and the map rings it. Directions are as on the map, north at the top, and “3 hexes” means three steps from the capital’s own hex.</p>`});

/* the browser tests' window (EDICTUM_PROBE, RD) */
function rdProbe(){return {RD,RD_RULES,rdIdAt,rdBox,rdGuessAt,rdLeft,rdOpen,rdCredits,landEarned,stockNow,
  task:()=>{const L=TUT_LISTS.find(l=>l.k==='ambitions'),t=L&&L.tasks.find(t=>t.k==='rdl');return t?!!t.f(S.nation,'',false):null;}};}

/* ───────── cities that need you, in the bell (CA) ─────────
   What the Cities page lists under "Needs your attention" also goes in the bell as pinned notices: a matter waiting for an
   answer (one notice for each city, or one for them all past three), empty blocks with idle builders, cities without a
   mayor and room for a new city. Each counts in the bell's number until the bell is opened, and a click opens that city
   on the right tab with the matter, the candidates for mayor or the plans in view, lit up for a moment. Matters always
   show and count; the other reminders can be left out in Settings › Notifications, and wait until the first guided steps
   are done. The Cities entry in the menu counts the matters waiting, besides a city to found. */
const CA={memo:null};
const caNames=a=>list(a.length>3?a.slice(0,3).map(c=>c.nm).concat([`${a.length-3} more`]):a.map(c=>c.nm));
function caCompute(n,now){
  const {T,mine}=myCityStates(),mi=T.byId[myId()],out=[];if(mi===undefined)return out;
  const lim=Math.min(maxCities(T,mi),MAX_CITIES),free=lim-cityList(n).filter(c=>!c.cq).length;
  const it=cxTodoList(T,mine,now,free>0&&nvxCitySite(T,mi)),ev=it.filter(x=>x[3]==='ev'),blk=it.filter(x=>x[3]==='blk'),my=it.find(x=>x[3]==='my');
  for(const w of cxNwWait(n,now))out.push({k:'cxev',kl:n.name||'Your nation',txt:`${cxNwFill(w.ev.t,n)}. A matter for the whole nation waits for your answer.`,cx:(mine[0]&&mine[0].id)||'new',tab:'b',at:'nw',c:1});
  if(ev.length<=3)for(const x of ev)out.push({k:'cxev',kl:x[4].nm,txt:`${cxFill(x[5].t,x[4])}. A matter waits for your answer.`,cx:x[2],tab:'ppl',at:'ev',c:1});
  else{const cs=[...new Set(ev.map(x=>x[4]))];out.push({k:'cxev',kl:'Your cities',txt:cs.length===ev.length?`${ev.length} cities have matters waiting for your answer: ${caNames(cs)}.`:`${ev.length} matters wait for your answer in ${caNames(cs)}.`,cx:ev[0][2],tab:'ppl',at:'ev',c:ev.length});}
  if(blk.length===1)out.push({k:'cxtodo',kl:'Ministry of Works',txt:`${blk[0][4].nm} has ${blk[0][5]===1?'an empty block':blk[0][5]+' empty blocks'} and idle builders. Choose what to build.`,cx:blk[0][2],tab:'build'});
  else if(blk.length)out.push({k:'cxtodo',kl:'Ministry of Works',txt:`${caNames(blk.map(x=>x[4]))} have empty blocks and idle builders.`,cx:blk[0][2],tab:'build'});
  if(my)out.push({k:'cxtodo',kl:'Ministry of Works',txt:my[5].length===1?`${my[4].nm} has no mayor. Candidates are waiting to be appointed.`:`${my[5].length} cities have no mayor: ${caNames(my[5])}.`,cx:my[2],tab:'ppl',at:'mayor'});
  if(it.some(x=>x[3]==='new'))out.push({k:'cxtodo',kl:'Ministry of Works',txt:free===1?`You can found a new city. A site is free on your land.`:`You can found ${free} new cities. Sites are free on your land.`,cx:'new',tab:'new'});
  return out;
}
function caItems(n,now){
  if(!n||n.npc||OBS||n!==S.nation||cellOf(n.loc)<0)return [];
  const m=CA.memo;if(m&&m.n===n&&now>=m.at&&now-m.at<3000)return m.v;
  /* during the first guided steps the tutorial already points at building; only matters are told then */
  let v=[];try{v=caCompute(n,now);if(pgGuided(n))v=v.filter(x=>x.k==='cxev');}catch(e){v=[];}
  CA.memo={n,at:now,v};return v;
}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const t=now||Date.now();r.pin.push(...caItems(S.nation,t).filter(x=>!ntfMuted(x.k)).map(x=>({...x,go:'cities'})));}catch(e){}return r;})(notifItems);
/* where a notice lands: the matter, the candidates for mayor, the new-city form, or the city with its Build tab open */
function caTarget(id,tab,at){return at==='nw'?'#cx-nw':id==='new'?'#cx-new':at==='ev'?'#cx-matter':at==='mayor'?'#cx-mayor':'#city-'+CSS.escape(id);}
/* runs before the bell's own click (which closes it and opens the Cities page), so the page opens on that city */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-cx]');if(!el)return;
  const id=el.dataset.cx,tab=el.dataset.cxt||'b',target=caTarget(id,tab,el.dataset.cxa);
  UXP.pending={view:'cities',target,setup:()=>{S.cxSel=id;S.cityMsg='';S.confirmDemo=null;S.cityOpen=tab==='build'?id:null;S.cxTab=tab==='build'||tab==='new'?'b':tab;S.caFlash=target;if(target==='#cx-nw')S.cxInboxOpen=true;}};},true);
render=(f=>function(){const r=f.apply(this,arguments);if(S.caFlash&&S.view==='cities'){const sel=S.caFlash;S.caFlash=null;try{const el=document.querySelector(sel);if(el)el.classList.add('ca-flash');}catch(e){}}return r;})(render);
/* the menu: matters waiting count on Cities, as a city to found does */
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const k=caItems(n,now).filter(x=>x.k==='cxev').reduce((s,x)=>s+(x.c||1),0);
  if(k){const x=out.cities||(out.cities={k:0,w:[],at:[],e:0,d:0});x.k+=k;x.w.unshift(k===1?'a matter to answer':k+' matters to answer');}}catch(e){}return out;})(nvxCompute);


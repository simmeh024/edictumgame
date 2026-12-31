/* ───────── the Games, settled once by the server (owner's pick 18 of 31 Dec 2026; docs/games.md) ─────────
   Until GAMES_V5 every page works out each week's host and podiums again from the nations' records, every time it shows
   them: a nation that leaves, or a rule that changes, could move a result that players had already seen. From GAMES_V5 (the
   week of Mon 11 Jan 2027) the server settles each region's week once (functions/games-settle.js), with this same game, and
   keeps it in gamesWk/<region>_<week>, which every page reads and nobody can write:
   - o, once the week begins: who hosts (with whom), the events, the host's swap and the novelty event;
   - r, once the week is over: every team, its place in every event, who stayed away, the tricks and the Underdog medal.
   Both are texts packed by gwkPackOpen and gwkPackRes below and read by gwkHost and gwkResults, so the format lives here
   alone. A page asks for a week when it shows it or has something to claim from it. While a week's results are still to come
   (the server starts two minutes after the week ends), nothing is claimed and the page says the judges are at work; if the
   server has not answered GWK_WAIT later, the page works the week out itself, as it always did. The week under way, weeks
   before GAMES_V5, a game without the server and the Forbidden Reach work as before. */
const GAMES_V5=53;
const GWK_WAIT=24*3600e3,GWK_ASK=30e3,GWK_KEEP=12;
/* m: week -> {o, r}; at: week -> when to ask again; rev: goes up with every week that arrives. var: a page may draw the
   Games before this point of the script has run */
var GWK={reg:'',m:new Map(),at:new Map(),out:new Map(),rev:0,draw:0};
const gwkRev=()=>GWK?GWK.rev:0;
/* whether the server settles week e for this page */
function gwkLive(e){return !!GWK&&e>=GAMES_V5&&S.mode==='world'&&!!S.db&&typeof S.db.doc==='function'&&!FR_IN;}
function gwkOf(e){
  if(!GWK||!(e>=GAMES_V5))return null;
  if(GWK.reg!==REG.id){GWK.reg=REG.id;GWK.m.clear();GWK.at.clear();GWK.out.clear();GWK.rev++;}
  return GWK.m.get(e)||null;
}
/* a week as the server keeps it, taken in; false when it cannot be read */
function gwkPut(e,d){
  const p=t=>{try{const v=typeof t==='string'?JSON.parse(t):null;return v&&typeof v==='object'?v:null;}catch(x){return null;}},W=gwkOf(e)||{};
  const o=p(d&&d.o)||W.o,r=p(d&&d.r);
  if(!o||!Array.isArray(o.h)||typeof o.h[0]!=='string'||!Array.isArray(o.ev)||!o.ev.length||!o.ev.every(gmEvOk))return false;
  GWK.m.set(e,{o,r:r&&Array.isArray(r.p)&&r.ev&&typeof r.ev==='object'?r:null});GWK.rev++;return true;
}
/* asks the server for week e when the page lacks what should be there by now: every minute in the first hours, when the
   server is at it, then every ten minutes, and after a day every hour. Never while a computer nation's past is replayed */
function gwkAsk(e,now){
  if(!gwkLive(e)||B1_AT!=null)return;const cur=edOf(now),W=gwkOf(e);
  if(e>cur||e<cur-GWK_KEEP||W&&(e===cur||W.r))return;
  if(now<(GWK.at.get(e)||0))return;
  const past=now-edStart(e<cur?e+1:e);GWK.at.set(e,now+(past<3*3600e3?60e3:past<GWK_WAIT?600e3:3600e3));
  /* out: when a week was first asked for, 0 once there is an answer (none kept, or no connection, is one too) */
  const reg=REG.id,said=f=>{if(GWK.reg!==reg)return;const first=GWK.out.get(e);GWK.out.set(e,0);if(f||first)gwkSeen();};if(!GWK.out.has(e))GWK.out.set(e,now);
  Promise.resolve().then(()=>S.db.doc('gamesWk/'+reg+'_'+e).get()).then(s=>said(GWK.reg===reg&&s&&s.exists&&gwkPut(e,s.data()||{})),()=>said(false));
}
/* the Games page is drawn again with what came in, unless the player is choosing something on it */
function gwkSeen(){
  clearTimeout(GWK.draw);GWK.draw=setTimeout(()=>{
    if(S.view!=='games'||S.spyRolling)return;const a=document.activeElement;
    if(a&&/^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)||document.querySelector('dialog[open]'))return;quietRender();},60);
}
/* week e's host (w 'o') or results ('r') are still to come from the server: wait for them, a day at most */
function gwkWait(e,w,now){
  if(!gwkLive(e))return false;gwkAsk(e,now);const W=gwkOf(e);if(W&&(w==='o'||W.r))return false;
  /* after a day the page may work the week out itself, but not before it has heard whether it was settled (half a minute at most) */
  const q=GWK.out.get(e);return now<edStart(w==='o'?e:e+1)+GWK_WAIT||!!q&&now<q+GWK_ASK;
}

/* ── reading a settled week: the same shapes gamesHost and gamesResults work out ── */
/* a nation of a settled week: as it is today, or the name it had then once it is gone */
function gwkNat(id,nm,cap,sport,M){
  const X=M?M.get(id):findNation(id);if(X&&X.n)return X.n;
  return {name:HIDN.w[id]?'A hidden nation':String(nm||'A former nation').slice(0,60),capital:HIDN.w[id]?'its capital':String(cap||'its capital').slice(0,60),sport:HIDN.w[id]?'':String(sport||'').slice(0,40),s:{},gone:true};
}
function gwkHost(e){
  if(!GWK||!(e>=GAMES_V5))return null;gwkAsk(e,Date.now());const W=gwkOf(e);if(!W)return null;
  const [id,nm,cap,sport]=W.o.h,c=W.o.c;
  return {id,n:!W.o.pl&&NPC_BY_ID[id]||gwkNat(id,nm,cap,sport),player:!!W.o.pl,co:Array.isArray(c)?{id:c[0],n:gwkNat(c[0],c[1])}:null};
}
/* the settled swap ([out, in] or null) and novelty event; undefined and '' where nothing is settled */
function gwkSwap(e){const W=gwkOf(e);return W?(Array.isArray(W.o.sw)?W.o.sw:null):undefined;}
function gwkNov(e){const W=gwkOf(e),k=W&&W.o.nv;return k&&g4Own(G4_NV,k)?k:'';}
edEvents=(f=>function(e){const W=gwkOf(e);return W?W.o.ev.slice():f.apply(this,arguments);})(edEvents);
function gwkResults(e){
  if(!GWK||!(e>=GAMES_V5))return null;gwkAsk(e,Date.now());const W=gwkOf(e),r=W&&W.r;if(!r)return null;
  /* the nations' objects stay the same while nothing in the region changed */
  const k=[S.world,HIDN.w,S.nation,S.uid,GWK.rev],m=W.memo;if(m&&m.k.every((x,i)=>x===k[i]))return m.v;
  const M=new Map(allNations().map(x=>[x.id,x])),me=S.nation&&!OBS?myId():'',num=v=>Number.isFinite(v)?v:0;
  const parts=r.p.map(([id,nm,fl,t,tac,dt])=>({id,n:fl&1&&NPC_BY_ID[id]||gwkNat(id,nm,'','',M),npc:!!(fl&1),me:id===me,dq:!!(fl&2),sc:{},f:'',m:tac||null,tr:null,en:fl&1?null:{e,t:num(t),dt:dt||undefined}}));
  const X=new Map(),res={},row=q=>parts[q[0]];
  for(const ev of W.o.ev)res[ev]=(r.ev[ev]||[]).filter(row).map(q=>{const p=row(q),x=q[4]||null;if(x){if(!X.has(p.id))X.set(p.id,{});X.get(p.id)[ev]=x;}return {p,v:num(q[1]),b:num(q[2]),d:num(q[3]),x};});
  const nk=gwkNov(e),nov=nk&&Array.isArray(r.nov)?{k:nk,n:G4_NV[nk].n,rows:r.nov.filter(row).map(q=>({p:row(q),v:num(q[1]),sk:num(q[2])}))}:null;
  const ud=r.ud&&Array.isArray(r.ud.r)?g5UdRead(num(r.ud.n),r.ud.r.filter(row).map(q=>({p:row(q),size:num(q[1]),avg:num(q[2])}))):null;
  const v={e,host:gwkHost(e),evs:W.o.ev.slice(),parts,res,boy:(r.boy||[]).map(([id,nm,bo,bt])=>({id,n:gwkNat(id,nm,'','',M),me:id===me,bo,bt})),X,nov,ud,settled:true};
  W.memo={k,v};return v;
}

/* ── settling a week: what the server keeps (functions/games-settle.js runs these through the probe) ── */
const gwkNm=n=>String(n&&n.name||'').slice(0,60);
function gwkPackOpen(e){
  const h=gamesHost(e),n=h.n||{};
  return JSON.stringify({h:[h.id,gwkNm(n),String(n.capital||'').slice(0,60),h.player?String(n.sport||'').slice(0,40):''],pl:h.player?1:0,c:h.co?[h.co.id,gwkNm(h.co.n)]:0,ev:edEvents(e),sw:gmSwapOf(e)||0,nv:g4Novelty(e)||''});
}
function gwkPackRes(e){
  const R=gamesResults(e),at=new Map(R.parts.map((p,i)=>[p.id,i])),ev={};
  for(const k of R.evs)ev[k]=R.res[k].map(r=>{const q=[at.get(r.p.id),r.v,r.b,r.d];if(r.x&&(r.x.v||r.x.sk||r.x.ch||r.x.dt||r.x.cg))q.push(r.x);return q;});
  return JSON.stringify({p:R.parts.map(p=>{const q=[p.id,gwkNm(p.n),(p.npc?1:0)|(p.dq?2:0)];if(!p.npc){const dt=g4DtClean(p.en&&p.en.dt);q.push(p.en&&p.en.t||0,p.m||0);if(dt)q.push(dt);}return q;}),ev,
    boy:R.boy.map(b=>[b.id,gwkNm(b.n),b.bo,b.bt||0]),nov:R.nov?R.nov.rows.map(r=>[at.get(r.p.id),r.v,r.sk||0]):0,ud:R.ud?{n:R.ud.n,r:R.ud.rows.map(r=>[at.get(r.p.id),r.size,r.avg])}:0});
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GS={GAMES_V5,GWK_WAIT,edOf,edStart,open:gwkPackOpen,results:gwkPackRes,put:gwkPut,wait:gwkWait,live:gwkLive,state:()=>GWK};}catch(e){}

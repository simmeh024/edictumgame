/* ───────── state & storage ───────── */
const LS_KEY='statehood.nation.v1'+LS_SUF;
const S={edictTopic:'all',edictState:'all',statsTab:'overview',statsFor:null,statsKeep:false,loreEdit:false,loreDraft:null,notifOpen:false,notifPrev:0,msgPeer:null,msgDraft:'',msgErr:'',mapClaim:null,cabPick:null,cabMsg:'',gamesMsg:'',cityMsg:'',cityOpen:null,cityName:'',citySite:null,confirmDemo:null,mapCell:null,nation:null,view:'nation',openIssue:null,result:null,visit:null,censusKey:'happy',draft:null,settings:null,confirmDissolve:false,rmbDraft:'',foundErr:'',
  db:null,uid:null,isOwner:false,mode:'local',world:{},rmb:{},lastCount:-1,mapViews:{},mapSel:null,mapPick:null,mapMsg:'',mapTarget:null,confirmWar:null,warMsg:'',spyTarget:null,spyShow:null,spyRolling:false,alName:'',alMsg:'',confirmLeave:false,tradeMsg:'',trade:{w:'',gr:'food',ga:'5',rr:'iron',ra:'4'}};

function newDraft(){
  /* in the Forbidden Reach, the test nation's name is proposed from the player's own (functions/forbidden.js frEnter) */
  const nm=FR_IN&&frDraftName()||nameIdea('');
  return {name:nm,pretitle:'Republic',motto:'Strength Through Paperwork',capital:'Port Alder',leader:'President',currency:'crown',animal:'otter',demonym:demonymOf(nm),demonymTouched:false,nmAuto:true,flag:clone(DEF_FLAG),answers:QUESTIONS.map(()=>1),loc:null,fa:'',fs:0,fx:{},fxd:{}};
}
/* S.draft, the founding form's draft. A returning player's start (draftLater) makes it the first time anything reads it,
   not at once: its suggested name (nameIdea) reads every nation in the region, about 0.3 s of a phone's first page,
   and a player with a nation rarely needs a draft (load speed, idea 1, 12 Dec 2026). Reading it then gives a new
   draft, as start() made before; setting it works as it always did. */
let draftV=null,draftDue=false;
Object.defineProperty(S,'draft',{configurable:true,enumerable:true,get(){if(draftDue){draftDue=false;draftV=newDraft();}return draftV;},set(v){draftDue=false;draftV=v;}});
function draftLater(){draftV=null;draftDue=true;}
function normGames(d){
  const g=d.games&&typeof d.games==='object'?d.games:{},nm=(v,def)=>typeof v==='number'&&isFinite(v)?v:def,ints=a=>Array.isArray(a)?a.filter(Number.isInteger).slice(-20):[];
  const en=Array.isArray(g.en)?g.en.filter(x=>x&&Number.isInteger(x.e)&&x.sc&&typeof x.sc==='object').slice(-12).map(x=>{const sc={};for(const k of Object.keys(GAME_EVENTS))sc[k]=clamp(nm(x.sc[k],0),0,250);const o={e:x.e,t:nm(x.t,0),f:GAME_EVENTS[x.f]?x.f:'',sc,es:x.es?1:0};
    const tr=gmTrClean(x.tr),m=gmTacClean(x.m);if(tr)o.tr=tr;if(m)o.m=m;if(x.bo===1||x.bo===2){o.bo=x.bo;o.bt=nm(x.bt,0);}if(x.bg)o.bg=1;if(typeof g4EnClean==='function')g4EnClean(x,o);return o;}):[];
  const bids=Array.isArray(g.bids)?g.bids.filter(b=>b&&Number.isInteger(b.e)).slice(-6).map(b=>{const o={e:b.e,t:nm(b.t,0),s:clamp(Math.round(nm(b.s,0)),0,gmBidCap(b.e))};
    if(gmSwapParse(b.sw)){o.sw=b.sw;o.st=nm(b.st,0);}if(gmMsOk(b.ms))o.ms=b.ms;if(typeof b.mn==='string'&&GM_NAMES.includes(b.mn))o.mn=b.mn;if(typeof g5BidClean==='function')g5BidClean(b,o);return o;}):[];
  const md=g.med||{},cnt=v=>Math.max(0,Math.floor(nm(v,0)));
  const out={en,bids,ref:ints(g.ref),cl:ints(g.cl),hc:ints(g.hc),med:{g:cnt(md.g),s:cnt(md.s),b:cnt(md.b)}};
  /* the Games, round four: wooden spoons, Novelty Cups and votes (2026-12-11-games-fun.js) */
  if(typeof g4GamesClean==='function')g4GamesClean(g,out);
  /* personal bests and Underdog medals (2027-01-05-games-together.js) */
  if(typeof g5GamesClean==='function')g5GamesClean(g,out);
  return out;
}
/* a city's name: 30 characters as the player types it, and up to 40 for one that was the capital (cmvInto) */
function normCities(d){
  if(d.cv!==undefined&&d.cv!==MAP_VER)return [];
  const cap=cellOf(d.loc);if(cap<0)return [];
  const nm=(v,def)=>typeof v==='number'&&isFinite(v)?v:def,seen=new Set(),ids=new Set(),out=[];
  for(const c of Array.isArray(d.cities)?d.cities:[]){
    if(!c||!Number.isInteger(c.c)||c.c<0||c.c>=MAP.N||(MAP.T[c.c]<2&&MAP_T0[c.c]!==1&&!isdHexOf(d,c.c))||seen.has(c.c))continue;
    const id=typeof c.id==='string'&&c.id?c.id.slice(0,16):'c'+out.length;if(ids.has(id))continue;
    seen.add(c.c);ids.add(id);
    /* a city's 25 blocks, and five military buildings that stand at a base but are kept here (#808) */
    const bs=[],bk=new Set();
    for(const b of Array.isArray(c.b)?c.b:[]){if(!b||!BUILDINGS[b.k]||bk.has(b.k))continue;bk.add(b.k);const o={k:b.k,s:nm(b.s,0),d:nm(b.d,0)};if(b.a)o.a=1;if(b.q===1)o.q=1;if(o.d>Date.now()){const p=paidClean(b.p,bCost(null,b.k)),g=bGold(b.k);if(p)o.p=p;if(g&&Number.isInteger(b.g)&&b.g>0)o.g=Math.min(b.g,g);}Object.assign(o,whExtras(b),cxBldExtras(b,true),elExtras(b));bs.push(o);if(bs.length>=30)break;}
    const cq=typeof c.cq==='string'&&c.cq.trim()?c.cq.trim().slice(0,40):'';
    /* a captured city (the capital taken, cq: the nation it was taken from) counts for nothing against MAX_CITIES; cut at
       CQ_HARD, not at what the nation may hold now (cqCap), so one that lost its Hall of Keys keeps the cities it has */
    if(cq?out.filter(x=>x.cq).length>=CQ_HARD:out.filter(x=>!x.cq).length>=MAX_CITIES)continue;
    out.push(Object.assign({id,c:c.c,nm:typeof c.nm==='string'?c.nm.trim().slice(0,40):'',t:nm(c.t,0),b:bs},cxCityExtras(c,true),cq?{cq,...ccFrom(c)}:{}));
  }
  const ci=out.findIndex(c=>c.c===cap);
  if(ci<0)out.unshift({id:'cap',c:cap,nm:'',t:nm(d.founded,0),b:[]});else if(ci>0)out.unshift(out.splice(ci,1)[0]);
  return out.slice(0,MAX_CITIES+CQ_HARD);
}
function normalizeBase(d){
  if(!d||typeof d!=='object'||typeof d.name!=='string'||!d.name.trim())return null;
  const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
  const num=(v,def)=>typeof v==='number'&&isFinite(v)?v:def;
  const now=Date.now();
  const s={};for(const k of STAT_KEYS)s[k]=clamp(num(d.s&&d.s[k],50),0,100);
  const budget={};for(const [k] of BUDGET)budget[k]=clamp(num(d.budget&&d.budget[k],5),0,60);
  const policies={};if(d.policies&&typeof d.policies==='object')for(const k of Object.keys(d.policies))if(POLICIES[k]&&d.policies[k])policies[k]=true;
  const answered=Array.isArray(d.answered)?d.answered.filter(a=>a&&typeof a.id==='string').slice(-80).map(a=>{const r={id:a.id.slice(0,40),o:num(a.o,-1),t:num(a.t,0),fx:str(a.fx,Number.isInteger(a.o2)?600:240)};if(a.g===0||a.g===1)r.g=a.g;if(a.c===1)r.c=1;if(Array.isArray(a.k)){const k=a.k.slice(0,2).map(c=>safeColor(c,'')).filter(Boolean);if(k.length)r.k=k;}if(Number.isInteger(a.o2)&&a.o2>=0&&a.o2<12)r.o2=a.o2;return r;}):[];
  const inbox=Array.isArray(d.inbox)?d.inbox.filter(x=>x&&ISSUE_BY_ID[x.id]&&x.cr!==1).slice(0,DESK_KEEP).concat(d.inbox.filter(x=>x&&x.cr===1&&ISSUE_BY_ID[x.id]&&ISSUE_BY_ID[x.id].crs).slice(0,CRS_KEEP)).map(x=>x.cr===1?{id:x.id,at:num(x.at,now),cr:1}:{id:x.id,at:num(x.at,now)}):[];
  const log=Array.isArray(d.log)?d.log.filter(x=>x&&typeof x.k==='string').slice(0,60).map(x=>{const o={t:num(x.t,0),k:str(x.k,10),fx:str(x.fx,240),a:str(x.a,60),b:str(x.b,60)};const dd=trLogAmts(x.d);if(dd){o.d=dd;if(Number.isFinite(x.s))o.s=x.s;}if(Number.isInteger(x.c)&&x.c>=0&&x.c<1e6)o.c=x.c;return o;}):[];
  const fl=d.flag||{};
  const flag={p:PATTERNS[fl.p]?fl.p:DEF_FLAG.p,c:[0,1,2].map(i=>safeColor(fl.c&&fl.c[i],DEF_FLAG.c[i])),e:EMBLEMS[fl.e]?fl.e:'none',ec:safeColor(fl.ec,'#F2C230')};
  const name=str(d.name,40).trim();
  const wars={};if(d.wars&&typeof d.wars==='object')for(const k of Object.keys(d.wars).slice(0,40)){const t=num(d.wars[k]&&d.wars[k].t,0);if(t&&k.length<=60){wars[k]=d.wars[k].by===1&&NPC_SET.has(k)?{t,by:1}:WAR_GOALS[d.wars[k].g]?{t,g:d.wars[k].g}:{t};if(d.wars[k].nd===1)wars[k].nd=1;if(typeof d.wars[k].al==='string'&&/^[\w-]{1,128}$/.test(d.wars[k].al))wars[k].al=d.wars[k].al;}}
  const peace={};if(d.peace&&typeof d.peace==='object')for(const k of Object.keys(d.peace).slice(0,40)){const t=num(d.peace[k],0);if(t&&k.length<=60)peace[k]=t;}
  const conq=d.cv===MAP_VER&&Array.isArray(d.conq)?d.conq.filter(e=>e&&Number.isInteger(e.c)&&e.c>=0&&e.c<MAP.N&&typeof e.t==='number'&&isFinite(e.t)).map(e=>{if(typeof e.n==='string'&&NPC_SET.has(e.n))return e.pp>0&&e.pp<=1e9?{c:e.c,t:e.t,n:e.n,pp:Math.round(e.pp*1e4)/1e4}:{c:e.c,t:e.t,n:e.n};const o=typeof e.w==='string'&&e.w.length<=60?{c:e.c,t:e.t,w:e.w}:{c:e.c,t:e.t};if(typeof e.s==='string'&&e.s.length<=100&&!(refV2(e)&&typeof e.s2==='string'&&e.s2.length<=100))o.s=e.s;if(typeof e.s2==='string'&&e.s2.length<=100)o.s2=e.s2;if(typeof e.d==='string'&&e.d.length<=128)o.d=e.d;if(e.pp>0&&e.pp<=1e9)o.pp=Math.round(e.pp*1e4)/1e4;if(typeof e.s3==='string'&&e.s3.length<=200)o.s3=e.s3;if(e.ok===1)o.ok=1;return o;}):[];
  const alli=d.alli&&typeof d.alli==='object'&&typeof d.alli.name==='string'&&d.alli.name.trim()?{name:d.alli.name.trim().slice(0,40),t:num(d.alli.t,0),inv:Array.isArray(d.alli.inv)?d.alli.inv.filter(e=>e&&typeof e.id==='string'&&e.id.length<=60).slice(-30).map(e=>({id:e.id,t:num(e.t,0)})):[]}:null;
  const spy=d.spy&&Number.isInteger(d.spy.n)?{n:clamp(d.spy.n,0,4),at:num(d.spy.at,now)}:null;
  const intel=Array.isArray(d.intel)?d.intel.filter(r=>r&&typeof r.tg==='string'&&INTEL[r.k]).slice(0,12).map(r=>{const o={t:num(r.t,0),tg:r.tg.slice(0,60),tn:str(r.tn,40),r:clamp(Math.round(num(r.r,1)),1,20),m:clamp(Math.round(num(r.m,0)),-9,9),k:r.k};if(typeof r.u==='number'&&isFinite(r.u))o.u=r.u;if(Number.isInteger(r.c)&&r.c>=-1&&r.c<MAP.N)o.c=r.c;if(r.dim===1)o.dim=1;if(r.rp===1||r.rp===0||r.rp===-1)o.rp=r.rp;if(Number.isInteger(r.ai)&&r.ai>=0&&r.ai<12)o.ai=r.ai;if(Number.isInteger(r.ag)&&r.ag>0)o.ag=Math.min(r.ag,9999);if(typeof r.gw==='number'&&isFinite(r.gw))o.gw=clamp(Math.round(r.gw),-20,0);if(r.d&&typeof r.d==='object')o.d={b:typeof r.d.b==='number'&&isFinite(r.d.b)?r.d.b:null,rd:typeof r.d.rd==='number'?r.d.rd:null,mx:num(r.d.mx,6),dp:num(r.d.dp,0),al:str(r.d.al,40),wp:Array.isArray(r.d.wp)?r.d.wp.filter(x=>typeof x==='string').slice(0,20).map(x=>x.slice(0,40)):[],w:num(r.d.w,0)};return o;}):[];
  const deals=Array.isArray(d.deals)?d.deals.filter(x=>x&&typeof x.id==='string'&&typeof x.w==='string'&&Array.isArray(x.g)&&Array.isArray(x.r)&&RES.includes(x.g[0])&&RES.includes(x.r[0])).slice(0,TR_STORE).map(x=>{const o={id:x.id.slice(0,16),w:x.w.slice(0,60),g:[x.g[0],clamp(Math.round(num(x.g[1],1)*2)/2,0.5,AIR_RULES.order)],r:[x.r[0],clamp(Math.round(num(x.r[1],1)*2)/2,0.5,AIR_RULES.order)],t:num(x.t,0)};if(x.a)o.a=1;if(Number.isFinite(x.e)&&x.e>0)o.e=x.e;
    /* when the offer was made (an acceptance's s) and when a reminder went (an offer's nu): without them the other side
       never saw "usually answers within" nor "sent a reminder" (gap audit 28 Nov 2026) */
    if(Number.isFinite(x.s)&&x.s>0)o.s=x.s;if(Number.isFinite(x.nu)&&x.nu>0)o.nu=x.nu;if(x.o===1)o.o=1;return o;}):[];
  const trFav=Array.isArray(d.trFav)?d.trFav.filter(x=>typeof x==='string'&&x.length<=60).slice(0,8):[],trX=Array.isArray(d.trX)?d.trX.filter(x=>Number.isFinite(x)&&x>now-TR_DAY).slice(-TR_X_MAX):[];
  const topics={};if(d.topics&&typeof d.topics==='object')for(const [k] of ISSUE_TOPICS){const v=d.topics[k];if(v===1||v===-1)topics[k]=v;}
  const dealNo=Array.isArray(d.dealNo)?d.dealNo.filter(x=>typeof x==='string').slice(-20).map(x=>x.slice(0,16)):[];
  return {v:1,_rev:Number.isSafeInteger(d._rev)&&d._rev>=0?d._rev:0,_dirty:!!d._dirty,name,pretitle:str(d.pretitle,40)||'Republic',ptb:!PRETITLES.includes(d.pretitle)&&STATE_BASES.includes(d.ptb)?d.ptb:undefined,motto:str(d.motto,80),capital:str(d.capital,40)||'the capital',leader:str(d.leader,40)||'Leader',
    currency:str(d.currency,30)||'crown',animal:str(d.animal,30)||'otter',demonym:str(d.demonym,40)||demonymOf(name),flag,founded:num(d.founded,now),capAt:num(d.capAt,0)||undefined,
    s,budget,policies,pop:clamp(num(d.pop,5),0.1,1e9),popAt:num(d.popAt,now),answered,inbox,issueClock:num(d.issueClock,now),issueSeq:num(d.issueSeq,0),
    freq:FREQS.some(x=>x[0]===d.freq)?d.freq:FREQ_DEF,log,seed:str(d.seed,40)||'1',updatedAt:num(d.updatedAt,0),loc:validLoc(d.loc),wars,peace,conq,cv:MAP_VER,bv:SAVE_BV,ready:Number.isInteger(d.ready)?clamp(d.ready,0,MAX_READY):READY_BASE,readyAt:num(d.readyAt,now),alli,allyOf:str(d.allyOf,60),spy,intel,deals,dealNo,trFav,trX,gm:clamp(num(d.gm,1),0.5,GM_MAX),cities:normCities(d),cab:normCab(d,str(d.seed,40)||'1',num(d.founded,now)),cabSeq:Math.max(7,Math.floor(num(d.cabSeq,7))),cabAt:num(d.cabAt,0),la:clamp(num(d.la,45+hash((str(d.seed,40)||'1')+':la')%14),20,110),lt:num(d.lt,num(d.founded,now)),games:normGames(d),lore:d.lore&&typeof d.lore==='object'?Object.fromEntries(LORE.map(([k])=>[k,typeof d.lore[k]==='string'?d.lore[k].slice(0,2000):'']).filter(([,v])=>v.trim())):{},hist:Array.isArray(d.hist)?d.hist.filter(h=>h&&typeof h.t==='number'&&typeof h.p==='number'&&Array.isArray(h.s)&&h.s.length===STAT_KEYS.length).slice(-90).map(h=>({t:h.t,p:h.p,s:h.s.map(v=>clamp(num(v,50),0,100))})):[],claims:Array.isArray(d.claims)?(d.cv===undefined||d.cv===MAP_VER?d.claims.filter(e=>e&&Number.isInteger(e.c)&&e.c>=0&&e.c<MAP.N&&typeof e.t==='number'&&isFinite(e.t)).slice(-CLAIM_MAX).map(e=>typeof e.lp==='string'&&e.lp&&e.lp.length<=128?{c:e.c,t:e.t,lp:e.lp}:{c:e.c,t:e.t}):[]):undefined,autoLand:!!d.autoLand,mileAck:Number.isInteger(d.mileAck)?clamp(d.mileAck,0,MILESTONES.length):undefined,seen:num(d.seen,0),dm:Array.isArray(d.dm)?d.dm.filter(m=>m&&typeof m.w==='string'&&typeof m.x==='string'&&(m.x.trim()||dmImageOK(m.img))).slice(-400).map(dmNorm):[],seenDm:d.seenDm&&typeof d.seenDm==='object'?Object.fromEntries(Object.entries(d.seenDm).filter(([k,v])=>k.length<=90&&typeof v==='number'&&isFinite(v)).slice(-300)):{},stock:Object.fromEntries(RES.map(r=>[r,clamp(num(d.stock&&d.stock[r],START_STOCK[r]),0,whLoadCap(d)+xsOf(d))])),stockAt:num(d.stockAt,now),
    ruler:str(d.ruler,40).trim(),lang:str(d.lang,30).trim(),faith:str(d.faith,50).trim(),beliefOutlook:beliefValue(BELIEF_OUTLOOK,d.beliefOutlook),beliefGov:beliefValue(BELIEF_GOV,d.beliefGov),beliefWords:str(d.beliefWords,160).trim(),beliefOccasion:str(d.beliefOccasion,60).trim(),sport:str(d.sport,30).trim(),dish:str(d.dish,40).trim(),anthem:str(d.anthem,60).trim(),about:str(d.about,280).trim(),mapc:safeColor(d.mapc,''),topics};
}
/* observing another region (OBS), this browser's copy is neither read (its cells belong to another map) nor written */
/* a copy a newer map's page left in this browser (a tab of the new build played here since) is not read: mapStaleStop */
/* this browser's copy was saved by a page of an older map than this one (its cv or loc.m): what it holds unsaved was played
   on a map that left out the nations the new build had saved (mapAhead), and is not sent from here (connect, the first
   read: localOld). A copy an older build's page saved keeps that page's number (buildOf) until the region's record has
   been read: it may lack what that page did not know, and the server takes it only over a record no newer build saved */
let localOld=false;
const mapOlder=d=>!!d&&typeof d==='object'&&(typeof d.cv==='number'&&d.cv<MAP_VER||!!d.loc&&typeof d.loc==='object'&&typeof d.loc.m==='number'&&d.loc.m<MAP_VER);
function loadLocal(){if(OBS||PV)return null;try{const raw=spillIn?spillIn.n:localStorage.getItem(LS_KEY),d=raw?JSON.parse(raw):null;if(mapAhead(d)){mapStaleStop();return null;}localOld=mapOlder(d);const n=raw?normalize(d):null;if(n)n.bv=buildOf(d);return n;}catch(e){return null;}}
/* the list of the changes no save has carried goes with the copy (actsPut); with the browser's storage full, the nation
   comes before its list, and what does not fit goes to the browser's database (spill) */
function saveLocal(n){if(OBS||PV||tabPassive)return;
  let j='';copyIn=true;
  try{if(!n)localStorage.removeItem(LS_KEY);else{j=JSON.stringify(n);try{localStorage.setItem(LS_KEY,j);}catch(e){localStorage.removeItem(ACTS_KEY);localStorage.setItem(LS_KEY,j);}}}catch(e){copyIn=!n;}
  if(copyIn&&actsPut(n))spillEnd();else if(n)spill(n,j);}

/* Saves reach the region at most once every SAVE_GAP (this browser's copy is saved at once): the first
   after loading straight away, a pending one as soon as the tab is hidden or closed, and one within
   SAVE_MIN when the player does something another player is waiting for (saveSoon: a message, an offer,
   a declaration). Every save is read by every other player in the region, so the gap is what most of
   the database bill depends on (docs/cost-test.md). */
const SAVE_GAP=Math.max(1500,Number(window.EDICTUM_SAVE_GAP)||60000),SAVE_MIN=1500;
/* No save has been sent in this page yet. performance.now() starts near zero, so a zero last-save
   time would incorrectly make the first write wait the entire background-save interval. */
let remoteBusy=false,remoteDirty=false,remoteTimer=0,remoteLast=-SAVE_GAP,remoteSoon=false,commitNo=0;
let ownSyncBusy=false,ownLatest=null,conflictPending=false,ownRevSet=0;
/* carried: this page's copy holds changes from an earlier visit that no save has carried yet, which rebaseActs cannot
   replay (their list was not kept with it, or did not fit it: actsTake); conflictCopy: the time of the copy keepUnsaved set aside for the conflict being
   settled; goneFounded: the founding time of a nation dissolved here, whose record a read may still return; copyUsed: the
   time of the copy put back whose save has not landed yet (useUnsaved) */
let carried=false,conflictCopy=0,goneFounded=0,copyUsed=0;
let saveChecked=false,saveFailed=false,saveError='',saveConflicts=0;
/* A save that has not finished within SAVE_LIMIT counts as failed (a stalled connection otherwise leaves every later
   save waiting behind it). Failed saves are tried again after SAVE_RETRY steps rather than the next SAVE_GAP, and
   the player hears about it only from the third failure in a row. A commit the player made (an action, read in
   actRecord, within a few seconds of a tap or key) reaches the region within SAVE_ACT. */
const SAVE_LIMIT=Math.max(2000,Number(window.EDICTUM_SAVE_LIMIT)||45000);
const SAVE_RETRY=Array.isArray(window.EDICTUM_SAVE_RETRY)?window.EDICTUM_SAVE_RETRY:[5000,15000,30000,60000];
const SAVE_ACT=Math.max(1500,Number(window.EDICTUM_SAVE_ACT)||8000);
/* saveBusy: the last save met a rate limit (quota_exceeded, HTTP 429). Only then does saveSoon wait for the retry
   step too; a passing refusal (the rules' one save a second, often met just after founding) is tried again within SAVE_MIN */
let saveStreak=0,remoteDue=0,lastInput=-1e9,saveBusy=false;
for(const t of ['pointerdown','keydown'])window.addEventListener(t,()=>{lastInput=performance.now();},{capture:true,passive:true});
/* One tab plays at a time. Every tab in this browser shares one copy of the nation (saveLocal) and one account, so two
   playing tabs would overwrite each other's copy and race each other's saves. The newest tab plays (tabClaim, at start);
   an older one stops (tabYield: no clock, commits or saves) and offers to play there instead, which reloads it from the
   copy the other tab left. An observing tab keeps no copy, so it neither claims nor yields. tabPassive is a var: the
   save functions above read it, and a let would not exist yet should one of them run before this line. */
const TAB_KEY='edictum.tab',TAB_ID=Math.random().toString(36).slice(2)+Date.now().toString(36);
var tabPassive=false,tabAt=0;
function tabClaim(){if(OBS||PV)return;tabAt=Date.now();try{localStorage.setItem(TAB_KEY,JSON.stringify({id:TAB_ID,at:tabAt}));}catch(e){}}
/* only a newer claim than this tab's own: two tabs loading at once (a browser restoring its session) each see the other's,
   and the older one alone stops. Before its own claim a tab takes no notice: it claims next, and so is the newer. */
const tabNewer=v=>!!v&&v.id!==TAB_ID&&tabAt>0&&(v.at>tabAt||v.at===tabAt&&String(v.id)>TAB_ID);
function tabYield(){
  if(tabPassive||OBS)return;
  tabPassive=true;clearTimeout(remoteTimer);remoteTimer=0;remoteDirty=false;
  const d=document.createElement('div');d.className='tab-yield';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','tab-yield-h');d.setAttribute('aria-describedby','tab-yield-p');
  d.innerHTML='<div class="tab-yield-card"><h2 class="h2" id="tab-yield-h">Edictum is open in another tab</h2><p id="tab-yield-p">Your nation plays in one tab at a time, so two tabs can’t overwrite each other’s progress. Carry on in the other tab, or play here instead.</p><button class="btn" type="button">Play here</button></div>';
  d.querySelector('button').addEventListener('click',()=>location.reload());
  document.body.appendChild(d);document.documentElement.classList.add('tab-yielded');
  try{d.querySelector('button').focus({preventScroll:true});}catch(e){}
  publishSync();
}
window.addEventListener('storage',e=>{if(e.key!==TAB_KEY||!e.newValue||OBS||PV)return;let v=null;try{v=JSON.parse(e.newValue);}catch(err){}if(tabNewer(v))tabYield();});
/* This nation's record, from the server or this browser, saved on a newer map than this page's (mapAhead). The page
   stops playing for good, as a tab that yielded does (tabPassive: no clock, commits or saves, this browser's copy left as
   it is). Nothing waiting to go is sent: it is this page's map's, and would land on the newer record. src/shim.js
   (newerMap) then reloads for the new build, or, while the player is writing, says so and reloads once they are done;
   the page reloads straight from the newer save, with this browser's copy as the new build reads it. Called before
   the adapter is there (this browser's copy, read at start), the adapter takes it up when it starts (E.mapStale). A tab
   that already let another play (tabYield) saves nothing and stays as it is: reloading, it would take the nation back
   from the tab in use; its Play here button loads the new build. */
var mapStale=false;
function mapStaleStop(){
  if(mapStale||OBS||PV||tabPassive)return;
  mapStale=true;tabPassive=true;clearTimeout(remoteTimer);remoteTimer=0;remoteDirty=false;publishSync();
  const E=window.__edictum;
  if(!E){setTimeout(()=>toast('Your nation was saved by a newer version of Edictum. Reload the page to play it.'),0);return;}
  E.mapStale=true;if(typeof E.newerMap==='function')E.newerMap();
}
const saveWithin=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Object.assign(new Error('The save took too long.'),{code:'unavailable'})),ms);p.then(v=>{clearTimeout(t);res(v);},e=>{clearTimeout(t);rej(e);});});
/* Player changes since the last confirmed save. A save refused because another device saved first (save_conflict)
   replays them onto that save (rebaseActs) instead of discarding them. Each entry is what one action changed, read at
   the start of commit() before the background work: paths set or removed, arrays of objects matched by id, other
   arrays as sets, and resources as what the action spent or gained beyond what accrued. Background work (growth,
   buildings finishing, milestones) is not replayed: the other device's save already holds it. */
const ACT_SKIP=new Set(['pop','popAt','stock','stockAt','updatedAt','gm','apw','_rev','_dirty','_stockSet','_fk','bv']);
/* What an action asks of the commit that carries it (n._ctg pays a prize, n._rare moves gold, n._jv sets a venture's half
   aside, n._ld a land deal's payment): a key with _ in front, which a commit hook carries out and takes away. It is kept
   apart from what the action changed (q), since no saved nation ever holds one, and asked again when the action is
   replayed (syncOwnNation, one commit for each action). Until 28 December 2026 it was one change among the others, and the
   replay cleaned it off with the rest of what a load does not know: the prize then stood as collected and the vault as
   emptied, while nothing had been paid, and a venture's or a deal's half was never set aside. */
const actAsk=op=>typeof op.p[0]==='string'&&op.p[0][0]==='_';
function actEntry(c,ops,ds,q){return Object.assign({c,ops,ds},q&&Object.keys(q).length?{q}:{});}
/* an entry of a list an older build kept, with its request among the changes */
function actRow(x,c){const q=Object.assign({},actPlain(x.q)?x.q:{});for(const op of x.ops)if(actAsk(op)&&op.p.length===1&&op.v!==undefined)q[op.p[0]]=op.v;return actEntry(c,x.ops.filter(op=>!actAsk(op)),x.ds||null,q);}
const ACT_MAX=1000,actMax=()=>Math.max(1,Number(globalThis.EDICTUM_ACT_MAX)||ACT_MAX);
let ownActs=[],ownActsBroken=0,sentLog=[];
/* The same list, kept in this browser beside its copy of the nation (saveLocal, and as a save goes: writeRemote), so that
   a visit that ended before its changes were saved, or before it heard that they were, is replayed by the next one like
   the changes of an open page. Until 26 Dec 2026 it went with the page: a change made offline before another device
   played, or just after a reload while the save before it was still on its way, was set aside as a copy for the player
   to repeat, though nothing touched it. The list names the copy it belongs to (region, map, founding, time, revision);
   one that does not fit it (an older build's page saved the copy since) is not used, and carried says so, as before.
   Longer than ACTS_ROOM it is left out and counts as not read (ownActsBroken); the saves sent stay in it. */
const ACTS_KEY='edictum.acts'+LS_SUF,ACTS_ROOM=600000,actText=new WeakMap();
function actsText(n,bare){
  let a='',b=ownActsBroken;
  if(!bare)for(const x of ownActs){let s=actText.get(x);if(s===undefined)actText.set(x,s=JSON.stringify(x));a+=(a?',':'')+s;if(a.length>ACTS_ROOM){bare=true;break;}}
  if(bare&&ownActs.length){a='';b=Math.max(b||-1e9,ownActs[ownActs.length-1].c);}
  return `{"v":1,"g":${JSON.stringify(REG.id)},"m":${MAP_VER},"f":${+n.founded||0},"t":${+n.updatedAt||0},"r":${saveRev(n)},"k":${carried?1:0},"b":${b},"s":${JSON.stringify(sentLog)},"a":[${a}]}`;
}
/* false when the browser's storage has no room for the list (what is left of it there then counts as not read) */
function actsPut(n){
  try{if(!n||!n._dirty)localStorage.removeItem(ACTS_KEY);else localStorage.setItem(ACTS_KEY,actsText(n));return true;}catch(e){}
  try{localStorage.removeItem(ACTS_KEY);if(ownActs.length)localStorage.setItem(ACTS_KEY,actsText(n,true));}catch(e){}
  return false;
}
function actsKeep(n){
  if(OBS||PV||tabPassive)return;
  if(!n)actsPut(n);else if(spillOn||!actsPut(n))spill(n);
}
/* A browser whose storage is full. localStorage holds 5 to 10 MB for the whole site (Safari: 2.5 million characters), and
   a large nation, the copies conflicts set aside (keepUnsaved, three of them) and the list fill it. The write then failed
   and nothing said so: with no save getting through either, whatever the player did was gone at the next reload, while
   the page said it was kept in this browser (until 27 Dec 2026). What does not fit now goes, copy and list together, to
   the browser's database (IndexedDB, rlfDB), which may take a good part of the disk. SPILL_KEY in localStorage says
   whether something is there (1; 2 when it is still to be deleted; else 0), so only such a visit waits for it before it
   starts (start, spillRead). It is there from the first visit on (spillSlot): in a storage full to its last character,
   0 can still become 1. The copy left in
   localStorage is then the older of the two: src/shim.js asks heldNation first. The next copy that fits ends it.
   unkept: neither would take the copy. The page then says so while its changes are not saved (src/shim.js, E.unkept),
   and asks before it closes; so it does while a change is on its way to the database (spillDue: later than spillAt, the
   copy there), a moment as a rule. */
const SPILL_KEY='edictum.spill'+LS_SUF,SPILL_ROW='own'+LS_SUF,SPILL_WAIT=8000;
let spillOn=false,spillIn=null,spillNext=null,spillBusy=false,spillDue=false,spillAt=0,spillOff=false,spillLost=false,copyIn=true,unkept=false,asking=false;
const spillMark=v=>{try{localStorage.setItem(SPILL_KEY,v);return true;}catch(e){return false;}};
const spillSlot=()=>{try{const v=OBS||PV?'':localStorage.getItem(SPILL_KEY);if(v===null)spillMark('0');else if(v==='2'){spillNext={};spillGo();}}catch(e){}};
const spillUid=()=>{try{return localStorage.getItem('edictum.uid'+LS_SUF)||'';}catch(e){return '';}};
/* one step in the database; once more on a new connection, should the browser have closed the last one */
function spillDo(f){
  const go=()=>saveWithin(rlfDB().then(db=>new Promise((ok,no)=>{const t=db.transaction('kv','readwrite'),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error);})),SPILL_WAIT);
  return go().catch(()=>{rlfDB.p=null;return go();});
}
function spill(n,j){
  if(spillOff)return;
  spillNext={u:spillUid(),g:REG.id,f:+n.founded||0,t:+n.updatedAt||0,r:saveRev(n),n:j||JSON.stringify(n),a:actsText(n),in:copyIn};
  if(!spillOn)spillOn=spillMark('1');
  spillDue=!copyIn&&spillNext.t!==spillAt;askSet();
  spillGo();
}
/* one write at a time, the newest copy only */
async function spillGo(){
  if(spillBusy)return;spillBusy=true;
  while(spillNext){const v=spillNext;spillNext=null;let ok=false;
    try{await spillDo(s=>v.n?s.put(v,SPILL_ROW):s.delete(SPILL_ROW));ok=true;spillAt=v.t||0;}catch(e){}
    if(ok&&!v.n&&!spillOn)spillMark('0');
    if(!spillNext){spillDue=false;unkeptSet(!!v.n&&!v.in&&!(ok&&spillOn));askSet();}}
  spillBusy=false;
}
function spillEnd(){
  if(!spillOn&&!unkept)return;
  spillMark('2');
  spillOn=false;spillDue=false;unkeptSet(false);askSet();spillNext={};spillGo();
}
/* the account is deleted (src/shim.js): its copy goes from the database at once, and this page puts none there any more */
async function spillForget(){spillOff=true;spillOn=false;spillNext=null;spillMark('2');await spillDo(s=>s.delete(SPILL_ROW));spillMark('0');}
const spillLeft=()=>{try{return !OBS&&!PV&&!spillOn&&localStorage.getItem(SPILL_KEY)==='1';}catch(e){return false;}};
/* before the game starts: the copy in the database, if it is this account's, of the same nation, and no older than the
   one in localStorage (a page of an older build may have saved that one since). loadLocal and actsTake read it. When the
   database does not give it, the visit starts from the older copy and the player is told (spillLost, start). */
async function spillRead(){
  spillOn=true;let v=null,d=null;
  try{v=await spillDo(s=>s.get(SPILL_ROW));}catch(e){spillLost=true;return;}
  try{d=JSON.parse(localStorage.getItem(LS_KEY)||'null');}catch(e){}
  const u=spillUid(),fits=v&&typeof v.n==='string'&&v.u===u&&v.g===REG.id&&(d?(+d.founded||0)===v.f&&(saveRev(d)<v.r||saveRev(d)===v.r&&(+d.updatedAt||0)<=v.t):!!u);
  if(fits){spillIn=v;spillAt=v.t;}else spillEnd();
}
function unkeptSet(v){if(unkept===v)return;unkept=v;publishSync();}
const unsavedNow=()=>!tabPassive&&!!S.nation&&(!!S.nation._dirty||remoteDirty||remoteBusy),unkeptNow=()=>unkept&&unsavedNow();
/* listened for only while there is something to ask: a page that listens is not kept for the Back button */
function askSet(){const on=unkept||spillDue;if(on===asking)return;asking=on;window[on?'addEventListener':'removeEventListener']('beforeunload',unkeptAsk);}
function unkeptAsk(e){const E=window.__edictum;if(!(unkept||spillDue)||!unsavedNow()||E&&E.leaves&&E.leaves())return;e.preventDefault();e.returnValue='';}
/* the list for the copy as loaded (start): true when every unsaved change of it is in the list. Its numbers go below
   those of this page (commitNo starts at 0), in the same order. */
function actsTake(n){
  let o=null;try{o=JSON.parse((spillIn?spillIn.a:localStorage.getItem(ACTS_KEY))||'null');}catch(e){}
  if(!n||!o||o.v!==1||o.g!==REG.id||o.m!==MAP_VER||o.f!==(+n.founded||0)||o.t!==(+n.updatedAt||0)||o.r!==saveRev(n)||!Array.isArray(o.a)||!Array.isArray(o.s))return false;
  const a=o.a.filter(x=>x&&Number.isInteger(x.c)&&Array.isArray(x.ops)&&x.ops.every(op=>op&&Array.isArray(op.p))),s=o.s.filter(x=>x&&Number.isInteger(x.c)&&x.t>0),b=Number.isInteger(o.b)?o.b:0;
  if(a.length!==o.a.length)return false;
  const top=1+[...a,...s].reduce((m,x)=>Math.max(m,x.c),Math.max(0,b));
  ownActs=a.map(x=>actRow(x,x.c-top));sentLog=s.map(x=>({t:x.t,c:x.c-top,...(x.no===1?{no:1}:{})}));ownActsBroken=b?b-top:0;
  return !o.k;
}
const actClone=v=>v===undefined?undefined:clone(v);
const actKey=v=>JSON.stringify(v);
const actPlain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const actById=a=>a.length>0&&a.every(x=>actPlain(x)&&(typeof x.id==='string'||typeof x.id==='number'))&&new Set(a.map(x=>x.id)).size===a.length;
function actDiff(a,b,path,out,depth){
  if(out.length>400)return;
  if(a===b||depth&&actKey(a)===actKey(b))return;
  if(actPlain(a)&&actPlain(b)&&depth<7){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
      if(!depth&&ACT_SKIP.has(k))continue;
      if(!(k in b))out.push({p:[...path,k],d:1,o:actClone(a[k])});else if(!(k in a))out.push({p:[...path,k],v:actClone(b[k])});else actDiff(a[k],b[k],[...path,k],out,depth+1);}
    return;}
  if(Array.isArray(a)&&Array.isArray(b)&&depth<7){
    if((actById(a)||!a.length)&&(actById(b)||!b.length)){
      const ia=new Map(a.map(x=>[x.id,x])),ib=new Map(b.map(x=>[x.id,x]));
      for(const id of ia.keys())if(!ib.has(id))out.push({p:path,del:{id}});
      for(const [id,x] of ib){if(!ia.has(id))out.push({p:path,add:actClone(x),id:1});else actDiff(ia.get(id),x,[...path,{id}],out,depth+1);}
      return;}
    const ka=new Set(a.map(actKey)),kb=new Set(b.map(actKey));
    for(const x of b)if(!ka.has(actKey(x)))out.push({p:path,add:actClone(x)});
    for(const k of ka)if(!kb.has(k))out.push({p:path,del:{k}});
    return;}
  out.push({p:path,v:actClone(b),o:actClone(a)});
}
function actAt(root,path){let o=root;for(const seg of path){if(o==null||typeof o!=='object')return undefined;o=actPlain(seg)?(Array.isArray(o)?o.find(x=>x&&x.id===seg.id):undefined):o[seg];}return o;}
/* the same entry, as made and as read back from a save: loading fills in what was left empty (a log entry's fx, b) */
const actNil=v=>v===undefined||v===null||v===''||v===0||v===false;
const actSame=(x,y)=>actKey(x)===actKey(y)||actPlain(x)&&actPlain(y)&&[...new Set([...Object.keys(x),...Object.keys(y)])].every(k=>actNil(x[k])&&actNil(y[k])||actKey(x[k])===actKey(y[k]));
/* the records that keep their last so many entries, the log newest first: an entry goes in at its own time, and one that
   had to make room for it may have gone already */
const ACT_LAST={log:60,answered:80};
function actList(n,op){
  const k=op.p[0],arr=Array.isArray(n[k])?n[k]:(n[k]=[]);
  if(op.del){const i=op.del.id!==undefined?arr.findIndex(x=>x&&x.id===op.del.id):arr.findIndex(x=>actKey(x)===op.del.k);if(i>=0)arr.splice(i,1);return true;}
  if(arr.some(x=>actSame(x,op.add)))return true;
  const x=actClone(op.add),t=num0(x.t);
  if(k==='log'){const i=arr.findIndex(y=>num0(y&&y.t)<=t);arr.splice(i<0?arr.length:i,0,x);if(arr.length>ACT_LAST[k])arr.length=ACT_LAST[k];}
  else{let i=arr.length;while(i>0&&num0(arr[i-1]&&arr[i-1].t)>t)i--;arr.splice(i,0,x);if(arr.length>ACT_LAST[k])arr.splice(0,arr.length-ACT_LAST[k]);}
  return true;
}
const actStarts=op=>op.o===undefined&&Array.isArray(op.v)&&op.v.length>0;
/* one change of an action applied to n; false when it no longer fits there (a clash): the other save changed the same
   value, already holds what this adds, no longer holds what this removes or edits, or lacks where it goes */
function actApply(n,op){
  if(op.p.length===1&&ACT_LAST[op.p[0]]&&(op.add!==undefined||op.del))return actList(n,op);
  if(op.add!==undefined||op.del){
    let arr=actAt(n,op.p);
    if(!Array.isArray(arr)){
      const last=op.p[op.p.length-1],par=actAt(n,op.p.slice(0,-1));
      if(op.add===undefined||!actPlain(par)||actPlain(last)||arr!==undefined)return false;
      arr=par[last]=[];}
    if(op.del){const i=op.del.id!==undefined?arr.findIndex(x=>x&&x.id===op.del.id):arr.findIndex(x=>actKey(x)===op.del.k);if(i<0)return false;arr.splice(i,1);return true;}
    if(op.id?arr.some(x=>x&&x.id===op.add.id):arr.some(x=>actSame(x,op.add)))return false;
    arr.push(actClone(op.add));return true;}
  const last=op.p[op.p.length-1],par=actAt(n,op.p.slice(0,-1));
  if(par==null||typeof par!=='object')return false;
  /* a list this started and the other save has as well: its entries join the others, unless one is there already */
  if(actStarts(op)&&!actPlain(last)&&Array.isArray(par[last])){if(op.v.some(x=>par[last].some(y=>actSame(x,y))))return false;par[last].push(...actClone(op.v));return true;}
  if(actKey(actAt(n,op.p))!==actKey(op.o))return false;
  if(actPlain(last)){if(!Array.isArray(par))return false;const i=par.findIndex(x=>x&&x.id===last.id);if(i<0)return false;if(op.d)par.splice(i,1);else par[i]=actClone(op.v);return true;}
  if(op.d)delete par[last];else par[last]=actClone(op.v);
  return true;
}
/* whether n already holds what an action did: everything it added is there (its log entry, its building), or, for one that
   added nothing, every value it set. A save of this page's that landed unheard, with another device's save on top, holds
   the actions it carried; two devices can also have made the same change. Neither is done again, paid again or a clash. */
function actHas(n,op){
  const v=actAt(n,op.p);
  if(op.add!==undefined)return Array.isArray(v)&&(op.id&&!ACT_LAST[op.p[0]]?v.some(x=>x&&x.id===op.add.id):v.some(x=>actSame(x,op.add)));
  if(op.del)return Array.isArray(v)&&!(op.del.id!==undefined?v.some(x=>x&&x.id===op.del.id):v.some(x=>actKey(x)===op.del.k));
  if(actStarts(op)&&Array.isArray(v))return op.v.every(x=>v.some(y=>actSame(x,y)));
  return op.d?v===undefined:actKey(v)===actKey(op.v);
}
function actIn(n,a){const e=actEdict(a);if(e)return (n.answered||[]).some(x=>x&&x.id===e.id&&x.t===e.t);
  const adds=a.ops.filter(op=>op.add!==undefined||actStarts(op)),l=adds.length?adds:a.ops;return l.length>0&&l.every(op=>actHas(n,op));}
/* whether that proves nothing: the action was paid for, yet left numbers alone (an exchange on the nation market: the day's
   total and its tallies), and the other device can have reached the same ones by another action of its own, at its own
   price. An entry added or taken away, or a time to the millisecond, is the action's own. Such a one is not done again,
   for it may be in, and counts as a clash, so that the copy is kept and the player told. */
const actNum=(v,own)=>typeof v==='number'?!own||v>1e12&&v%60000!==0:!!v&&typeof v==='object'&&Object.values(v).some(x=>actNum(x,own));
const actTwin=a=>!!a.ds&&a.ops.some(op=>actNum(op.v))&&!a.ops.some(op=>op.add!==undefined||op.del||op.d||actStarts(op)||actNum(op.v,true));
/* An answered edict (or a vetoed one) touches what every other one does: the count of decisions, the nation's figures, the
   lists of edicts seen. Held to the values it left, one answered here was a clash with any answered on the other device,
   and lost. It is replayed as it was answered: the desk is brought up to that moment (syncInbox draws what would have come),
   and an edict no longer on it was answered on the other device, whose answer stands. What it did to a figure is added
   to the figure as it is now; a clock keeps its later time; anything else must fit, as in any action. */
const ACT_ADD={s:[0,100],budget:[0,60],gw:[-40,40],lcb:[-6,1e6],dec:[0,1e9],crd:[0,1e9],gmb:[0,1e9]},ACT_LATER=new Set(['drAt','gcAt','pd','dn']),ACT_DESK=new Set(['issueClock','issueSeq','iqv','iseen','isd']);
function actEdict(a){const e=a.ops.find(op=>op.add&&op.p.length===1&&op.p[0]==='answered');return e&&a.ops.some(op=>op.p.length===1&&op.p[0]==='inbox'&&op.del&&op.del.id===e.add.id)?e.add:null;}
function actAdd(o,k,was,v,b){
  if(typeof v==='number'){if(!actNil(was)&&typeof was!=='number'||!actNil(o[k])&&typeof o[k]!=='number')return false;o[k]=Math.min(b[1],Math.max(b[0],num0(o[k])+v-num0(was)));return true;}
  if(!actPlain(v)||was!==undefined)return false;
  if(o[k]===undefined)o[k]={};
  return actPlain(o[k])&&Object.keys(v).every(q=>actAdd(o[k],q,undefined,v[q],b));
}
function edictReplay(cur,a,e){
  let n=cur;try{if(typeof syncInbox==='function')n=syncInbox(cur,e.t);}catch(x){}
  n=clone(n);
  const i=(n.inbox||[]).findIndex(x=>x&&x.id===e.id);if(i<0)return null;
  /* a full desk's clock starts again when an edict leaves it (answer) */
  try{if(deskN(n.inbox)>=edictCapAt(e.t))n.issueClock=Math.max(num0(n.issueClock),e.t);}catch(x){}
  n.inbox.splice(i,1);
  for(const op of a.ops){
    const k=op.p[0];
    if(ACT_DESK.has(k)||k==='inbox'&&(op.add||op.del&&op.del.id===e.id))continue;
    if(ACT_LATER.has(k)&&op.p.length===1&&typeof op.v==='number'){n[k]=Math.max(num0(n[k]),op.v);continue;}
    const b=ACT_ADD[k]||(k==='cab'&&op.p.length===3&&op.p[2]==='lo'?[0,100]:null),par=b&&!op.d&&op.v!==undefined?actAt(n,op.p.slice(0,-1)):null;
    if(par&&actPlain(par)?!actAdd(par,op.p[op.p.length-1],op.o,op.v,b):!(actHas(n,op)||actApply(n,op)))return null;}
  try{if(a.ops.some(op=>op.p[0]==='budget'))normBudget(n.budget);const is=ISSUE_BY_ID[e.id];if(is)issSeenAt(n,is.no,e.t);}catch(x){}
  return n;
}
/* read at the start of commit(n): what this action changed. An action that edits S.nation in place cannot be
   read, and until a save carries it no refused save is replayed. True when the action changed anything. */
function actRecord(n){try{return actRead(n);}catch(e){console.warn('actRecord',e);ownActsBroken=commitNo+1;return true;}}
function actRead(n){
  if(OBS||PV)return false;
  /* a founding: no save of another device's can take what follows without it */
  if(!S.nation){ownActsBroken=commitNo+1;return false;}
  if(n===S.nation){ownActsBroken=commitNo+1;return true;}
  const all=[],q={};actDiff(S.nation,n,[],all,0);
  for(const op of all)if(actAsk(op)&&op.p[0] in n)q[op.p[0]]=actClone(n[op.p[0]]);
  const ops=all.filter(op=>!actAsk(op));let ds=null;
  if(n._stockSet&&n.stock){const acc=stockNow(S.nation,n.stockAt||Date.now());for(const r of RES){const d=num0(n.stock[r])-num0(acc[r]);if(Math.abs(d)>0.005)(ds=ds||{})[r]=d;}}
  if(!ops.length&&!ds&&!Object.keys(q).length)return false;
  /* up to ACT_MAX actions wait for a replay (raised from 300 on 18 Nov: longer stretches without a connection still merge by
     themselves; each replayed action works on a copy of the nation, so not without end on a phone) */
  if(ops.length>400||ownActs.length>=actMax()){ownActsBroken=commitNo+1;return true;}
  ownActs.push(actEntry(commitNo+1,ops,ds,q));return true;
}
/* another device's save (remote) with this page's unsaved actions replayed onto it, or null when they cannot be:
   an action that was not read, or resources this page spent that the other save no longer holds.
   remote can be this page's own save (mine), one that landed though this page never heard so (its answer lost on the
   way back, or past SAVE_LIMIT), so that the next save was refused as a conflict with it. It carries all this page had
   then, as an acknowledged save does (landed in writeRemote): the actions before it, and what carried stood for (an
   earlier visit's changes, or a founding made before connect's first read). Only the actions after it are replayed.
   Until 21 Nov 2026 carried was left set, so the page gave up and loaded that save instead: on CI (flag-designs2, 19 and
   21 Nov) a nation founded before the first read, whose first save's answer was lost, lost its capital and was asked
   to settle again, with "Please repeat your unsaved changes". */
function rebaseActs(remote){
  const mine=sentLog.find(x=>x.t===remote.updatedAt);
  if(mine){ownActs=ownActs.filter(a=>a.c>mine.c);if(ownActsBroken&&ownActsBroken<=mine.c)ownActsBroken=0;carried=false;}
  if(ownActsBroken||carried)return null;
  if(!ownActs.length)return {n:remote,acts:0,mine:!!mine};
  const m=clone(remote),now=Date.now(),done=[],asks=[];let st=null,clash=0;
  /* each action applies whole or not at all, its cost included: tried on a copy, it is left out when any of its
     changes clashes or its resources would run short; a later action built on one left out then clashes too */
  let cur=m;
  try{
    for(const a of ownActs){
      if(actIn(cur,a)){if(actTwin(a))clash++;continue;}
      /* resources alone, or a request alone, sent in a save that may have landed: nothing tells whether they are in. One the
         server refused outright (no: writeRemote) did not land */
      if(!a.ops.length&&sentLog.some(x=>x.c>=a.c&&!x.no)){clash++;continue;}
      const e=actEdict(a),t=e?edictReplay(cur,a,e):clone(cur);let ok=e?!!t:a.ops.every(op=>actApply(t,op));
      let st2=st;
      if(ok&&a.ds){st2={...(st||stockNow(remote,now))};for(const r in a.ds)st2[r]=num0(st2[r])+a.ds[r];if(RES.some(r=>num0(st2[r])<-0.01))ok=false;}
      if(!ok){clash++;continue;}
      cur=t;st=st2;done.push(a);if(a.q)asks.push(a.q);}
    /* cleaned as a copy of the nation is when it loads: an earlier visit's changes were read back from this browser, and
       lists have grown on two devices */
    if(done.length){cur=normalize(cur);if(!cur)return null;}
  }catch(e){return null;}
  const m2=cur;
  if(st){m2.stock=roundStock(st);m2.stockAt=now;m2._stockSet=true;}
  else if(!done.length||!asks.length&&actKey(m2)===actKey(remote))return clash?null:{n:remote,acts:0,mine:!!mine};
  return {n:m2,acts:done.length,done,asks,mine:!!mine,clash};
}
/* The account control lives in the Firebase adapter. Publish actual save state, including the queue,
   so a connected browser never says Synced while its latest changes are still waiting to be sent. */
function publishSync(){
  const status=navigator.onLine===false||S.mode!=='world'||saveFailed||regBlocked()?'offline'
    :!saveChecked||remoteBusy||remoteDirty||conflictPending||!!(S.nation&&S.nation._dirty)?'saving':'synced';
  if(window.__edictum){window.__edictum.syncStatus=status;window.__edictum.saveHealth={error:saveError,conflicts:saveConflicts};window.__edictum.unkept=unkeptNow();}
  window.dispatchEvent(new CustomEvent('edictum:sync',{detail:status}));
}
/* the nation as this page has it, while the browser's storage has only an older copy (spill) */
if(window.__edictum){window.__edictum.heldNation=()=>spillOn&&S.nation&&!OBS&&!PV&&!tabPassive?clone(S.nation):null;window.__edictum.heldEnd=spillForget;}
const saveRev=n=>n&&Number.isSafeInteger(n._rev)?n._rev:0;
const savedAfter=(a,b)=>!!a&&(!b||saveRev(a)>saveRev(b)||(saveRev(a)===0&&saveRev(b)===0&&a.updatedAt>b.updatedAt));
/* Copies of this device's changes that a save conflict set aside (the account menu downloads them), newest first,
   UNSAVED_KEEP of them: a later conflict adds its copy rather than replacing one the player may not have looked at.
   Stored as {at, nation, prev: [older copies]}. keepUnsaved returns the new copy's time (0 when none could be kept),
   which unsavedDrop takes away again once the conflict settled without needing it. */
const UNSAVED_KEEP=3,unsavedKey=()=>'edictum.unsaved.'+S.uid;
function unsavedCopies(){try{const o=JSON.parse(localStorage.getItem(unsavedKey())||'null');if(!o||!o.nation)return [];return [{at:o.at,nation:o.nation}].concat(Array.isArray(o.prev)?o.prev.filter(c=>c&&c.nation):[]);}catch(e){return [];}}
function unsavedWrite(list){try{if(!list.length)localStorage.removeItem(unsavedKey());else localStorage.setItem(unsavedKey(),JSON.stringify(Object.assign({at:list[0].at,nation:list[0].nation},list.length>1?{prev:list.slice(1)}:{})));return true;}catch(e){return false;}}
function keepUnsaved(n){
  if(OBS||PV||!n)return 0;
  const at=Date.now(),j=JSON.stringify(n),list=[{at,nation:n},...unsavedCopies().filter(c=>JSON.stringify(c.nation)!==j)];
  /* with the browser's storage full, fewer copies: the newest first */
  for(let k=Math.min(UNSAVED_KEEP,list.length);k>0;k--)if(unsavedWrite(list.slice(0,k)))return at;
  return 0;
}
function unsavedDrop(at){if(at)unsavedWrite(unsavedCopies().filter(c=>c.at!==at));}
function useSavedNation(n){
  if(OBS||PV)return;
  copyUsed=0;
  if(n.reg&&n.reg!==REG.id&&REG_BY_ID[n.reg]){regionReload(n);return;}
  ownActs=[];ownActsBroken=0;S.nation=n;S.openIssue=null;S.result=null;S.settings=null;saveLocal(n);render();publishSync();
}
/* The first read (connect) found a newer save than the one this browser's unsaved changes were made on, and their list came
   along (actsTake): they are replayed onto it as after a refused save, once the region's nations and the edicts' text are
   in (edictReplay draws the desk from them), or after REPLAY_WAIT without them. Until then the page shows its own copy. */
const REPLAY_WAIT=6000;let replayBy=0;
const replayReady=()=>performance.now()>=replayBy||!!worldHeardAt&&lteReady('main');
function replaySoon(){
  conflictPending=true;replayBy=performance.now()+REPLAY_WAIT;publishSync();
  const t=setInterval(()=>{if(conflictPending&&!replayReady())return;clearInterval(t);if(conflictPending)syncOwnNation(true);},300);
}
/* Retry a snapshot missed while saving, and fetch a coherent full record rather than replacing the
   nation's private half with defaults from the region's shared record. Revisions ignore device clocks. */
async function syncOwnNation(force=false){
  if(OBS||PV||tabPassive||ownSyncBusy||remoteBusy||remoteDirty||!S.db||!S.uid||S.mode!=='world')return;
  if(!force&&!conflictPending&&!savedAfter(ownLatest,S.nation))return;
  if(!force&&conflictPending&&!replayReady())return;
  /* a region closed for maintenance takes no replay (commit): it waits until the region is open (regionControls) */
  if(regBlocked()&&(conflictPending||S.nation&&S.nation._dirty))return;
  ownSyncBusy=true;const before=commitNo;
  try{const snap=await S.db.doc('nations/'+S.uid).get(),raw=snap.exists?snap.data():null;
    if(mapAhead(raw)){mapStaleStop();return;}
    const n=raw?normalize(raw):null;
    saveChecked=true;saveFailed=false;
    /* refused as another device's save, yet this account holds no nation (ownGone) */
    if(!n){if(conflictPending)await ownGone();return;}
    /* the record of a nation dissolved here, read before its deletion reached the server, is not taken up again */
    if(S.dissolving||goneFounded&&n.founded===goneFounded)return;
    ownLatest=n;
    if(!conflictPending&&(remoteBusy||remoteDirty||before!==commitNo))return;
    if(conflictPending||savedAfter(n,S.nation)){
      /* changes here that no save carries (refused, or not yet sent: an earlier visit's, after a first read that
         failed) are replayed onto the newer save, or kept as a copy and the player told: never dropped unseen */
      if(conflictPending||S.nation&&S.nation._dirty){conflictPending=false;
        const r=n.reg&&n.reg!==REG.id?null:rebaseActs(n);
        if(r){if(!r.clash)unsavedDrop(conflictCopy);const aside=r.clash?conflictCopy||keepUnsaved(S.nation):0;conflictCopy=0;if(r.mine)copyLanded();copyUsed=0;
          ownActs=[];ownActsBroken=0;S.nation=n;saveLocal(n);
          if(r.acts){
            /* what each action asked is asked again, one commit for each: two of them may ask the same thing */
            const asks=r.asks.map(q=>clone(q));commit(Object.assign(r.n,asks.shift()));
            for(const q of asks)if(S.nation!==n)commit(Object.assign(clone(S.nation),q));
            /* still one by one, should this save be refused as well: read back as one action (commit) they would stand or fall together */
            if(S.nation!==n&&!ownActsBroken){ownActs=r.done.map(a=>actEntry(commitNo,a.ops,a.ds,a.q));actsKeep(S.nation);}
            remoteLast=Math.max(remoteLast,performance.now());saveSoon();if(!r.mine)toast('Your nation was also saved on another device. Your changes here were added to that save.'+(r.clash?' Where both devices changed the same thing, the other device’s choice was kept'+(aside?'; a copy of this device’s version is in your account menu.':'.'):''));}
          else render();
          return;}
        const kept=conflictCopy||keepUnsaved(S.nation);conflictCopy=0;carried=false;
        toast('Another device saved your nation. The latest save has been loaded. Please repeat your unsaved changes.'+(kept?' A copy of them is in your account menu, where “Keep this copy instead” puts it back.':''));}
      useSavedNation(n);
    }
  }catch(e){saveFailed=true;/* keep the local copy and try again on focus, reconnect, or the next snapshot */}
  finally{ownSyncBusy=false;publishSync();}
}
/* A save was refused and the server holds no record for this account: the nation was dissolved on another device (or
   a moderator removed it). This page follows, with its copy in the account menu, instead of saying Saving for good
   and refusing to sign out. A copy that belongs to another account goes to that account (src/shim.js, strayCopy);
   while that is not known yet, nothing changes, and the next save or return to the tab asks again. */
async function ownGone(){
  let r='none';try{const sc=window.__edictum&&window.__edictum.strayCopy;if(typeof sc==='function')r=String(await sc()||'');}catch(e){r='';}
  if(r!=='none'||!conflictPending)return;
  conflictPending=false;remoteDirty=false;clearTimeout(remoteTimer);remoteTimer=0;
  ownActs=[];ownActsBroken=0;carried=false;ownLatest=null;
  const n=S.nation,m=S.mod&&S.mod[S.uid];
  if(!n){conflictCopy=0;publishSync();return;}
  goneFounded=n.founded||0;
  if(m&&m.removed&&(n.founded||0)<m.removed&&!modMoved(m,n)){conflictCopy=0;modRemoved(m);publishSync();return;}
  const kept=conflictCopy||keepUnsaved(n);conflictCopy=0;
  S.nation=null;saveLocal(null);S.view='nation';S.draft=newDraft();S.openIssue=null;S.result=null;S.settings=null;
  render();publishSync();
  toastFirst(`${n.name} is no longer saved: it was dissolved on another device. You can found a new nation.${kept?' A copy of the old one is in your account menu.':''}`);
}
function commit(n){passForget();if(OBS||PV||tabPassive||regBlocked())return;const act=actRecord(n),now=Date.now();migAccrue(n,now);n.pop=popNow(n,now);n.popAt=now;
  if(n.name&&!n.npc&&Array.isArray(n.log)){driftTick(n,now);const tk=[...retireTick(n,now),...npcWarTick(n,now)];allyTick(n,now);if(tk.length)setTimeout(()=>toastNews(tk.join(' ')),0);}
  if(n._stockSet)delete n._stockSet;else if(S.nation&&cellOf(S.nation.loc)>=0){n.stock=roundStock(stockNow(S.nation,now));n.stockAt=now;}else n.stockAt=now;
  ensureCities(n);syncBuildings(n,now);const warehouseNotes=whSync(n,now);if(warehouseNotes.length)setTimeout(()=>warehouseNotes.forEach(t=>toastNews(t)),0);
  const gn=gamesSure(now)?claimGames(n,now):[];gamesEnter(n,now);if(gn.length)setTimeout(()=>toastNews(gn.join(' ')),0);
  if(cellOf(n.loc)>=0&&!Array.isArray(n.claims)){n.claims=legacyClaims(n,now);setTimeout(()=>toast('Your borders no longer grow on their own. As your population grows you earn land credits: spend them on the map to choose where you expand. Your land so far is kept.'),0);}
  if(!n.lcfx&&cellOf(n.loc)>=0){const k=coreRepair(n);n.lcfx=1;if(k)setTimeout(()=>{const c=landCredits(S.nation);toast(`The land you held when land credits arrived is now paid for: all ${k} ${k===1?'hex stays':'hexes stay'} yours and no longer count against your credits. You have ${c} land ${c===1?'credit':'credits'} to spend.`);},0);}
  recordHistory(n,now);
  const fresh=ackMilestones(n,now);if(fresh.length)setTimeout(()=>toastNews(fresh.length===1?`Milestone: ${fmtPopShort(fresh[0].p)} people${fresh[0].t?', '+fresh[0].t:''}. Unlocked: ${list(mileUnlocks(fresh[0],n))}.`:`${fresh.length} milestones reached, up to ${fmtPopShort(fresh[fresh.length-1].p)} people. Open the bell to see what they unlocked.`),gn.length?5400:0);
  if(n.name&&!n.npc){tallyScan(n,S.nation,now);const tm=tallyMark(n,now),hk=runHooks(COMMIT_HOOKS,n,S.nation,now).map(t=>lcPauseMsg(n,t));tallyLate(n,tm,now);unlockQueue(unlockFresh(n,S.nation));if(hk.length)setTimeout(()=>hk.forEach(t=>toastNews(t)),0);}
  n.updatedAt=now;n._dirty=true;S.nation=n;const e=econOf(n);n.gm=e?Math.round(e.growth*1000)/1000:1;try{n.apw=Math.round(armyPower(n)*1000)/1000;}catch(err){}geoSnap(n);migSnap(n);growthSnap(n);saveLocal(n);commitNo++;recRev++;queueRemote(act&&performance.now()-lastInput<5000);}
function queueRemote(player){
  if(OBS||PV||tabPassive)return;
  if(regBlocked()||S.db&&!RCTRL.ready){remoteDirty=true;publishSync();return;}
  if(S.mode!=='world'||!S.db||!S.uid){publishSync();return;}
  remoteDirty=true;
  publishSync();
  if(remoteBusy)return;
  const gap=saveStreak?SAVE_RETRY[Math.min(saveStreak,SAVE_RETRY.length)-1]:player?Math.min(SAVE_ACT,SAVE_GAP):SAVE_GAP,due=remoteLast+gap;
  if(remoteTimer&&remoteDue<=due)return;
  clearTimeout(remoteTimer);remoteDue=due;remoteTimer=setTimeout(flushRemote,Math.max(0,due-performance.now()));
}
async function flushRemote(){
  clearTimeout(remoteTimer);remoteTimer=0;
  if(OBS||PV||tabPassive)return;
  if(regBlocked()||!RCTRL.ready){publishSync();return;}
  if(remoteBusy||!remoteDirty||S.mode!=='world')return;
  if(conflictPending){remoteDirty=false;syncOwnNation(true);return;}
  /* a save that would carry a text not downloaded yet (a placeholder: 0005-late-texts.js) goes once the text is in */
  if(lteHold(S.nation)){publishSync();return;}
  /* offline, nothing is sent: the online event (resumeNation) sends the pending save */
  if(navigator.onLine===false){publishSync();return;}
  /* a name the server refused (nameClash): nothing is sent until the nation has another, so no save is refused again */
  if(S.nameClash&&S.nation&&nameFold(S.nation.name)===nameFold(S.nameClash.name)){publishSync();return;}
  /* a busy region (saveBusy) is not asked again before the retry step, whoever asks: a timer set before it said so, or
     the tab coming back into focus (resumeNation). The online event clears saveBusy first, so it still sends at once */
  if(saveBusy&&saveStreak){const at=remoteLast+SAVE_RETRY[Math.min(saveStreak,SAVE_RETRY.length)-1];
    if(performance.now()<at-5){remoteDue=at;remoteTimer=setTimeout(flushRemote,at-performance.now());publishSync();return;}}
  remoteBusy=true;remoteDirty=false;remoteSoon=false;remoteLast=performance.now();
  publishSync();
  try{await writeRemote();}finally{remoteBusy=false;publishSync();}
  if(remoteDirty){if(remoteSoon)saveSoon();else queueRemote(performance.now()-lastInput<5000);}
  else syncOwnNation();
}
/* something another player is waiting for: save within SAVE_MIN instead of at the next gap */
function saveSoon(){
  if(OBS||PV||tabPassive)return;
  if(S.mode!=='world'||!S.db||!S.uid){publishSync();return;}remoteDirty=true;remoteSoon=true;publishSync();if(remoteBusy)return;
  /* a busy region (saveBusy) is not asked again before the retry step */
  clearTimeout(remoteTimer);remoteDue=remoteLast+(saveBusy&&saveStreak?SAVE_RETRY[Math.min(saveStreak,SAVE_RETRY.length)-1]:SAVE_MIN);remoteTimer=setTimeout(flushRemote,Math.max(0,remoteDue-performance.now()));
}
/* send a pending save now (leaving the page, moving region), at the rules' pace of one a second */
async function flushNow(){
  if(OBS||PV||tabPassive)return;
  if(regBlocked()||!RCTRL.ready)return;
  if(S.mode!=='world'||!S.db||!S.uid)return;
  while(remoteBusy)await sleep(100);
  if(!remoteDirty)return;
  const w=remoteLast+SAVE_MIN-performance.now();if(w>0)await sleep(w);
  await flushRemote();
  /* the queued save can start during that wait, and flushRemote then leaves it alone: let it finish, so callers
     such as sign-out see its outcome instead of a save still in flight */
  while(remoteBusy)await sleep(100);
}
/* Sign-out waits for the latest changes to be saved. Where no save can go (view-only access, a region closed for
   maintenance, an observing tab, another tab playing) waiting would refuse it for good: the copy keepUnsaved sets aside
   goes with this account instead, offered in the account menu at its next sign-in, and src/shim.js says so ('kept'). */
if(window.__edictum)window.__edictum.beforeSignOut=async()=>{await flushNow();if(S.nation&&(S.nation._dirty||remoteDirty||remoteBusy||saveFailed)){const kept=keepUnsaved(S.nation);if(!remoteBusy&&(OBS||PV||tabPassive||S.mode==='readonly'||regBlocked()))return kept?'kept':'';throw new Error('Your latest changes are not yet synced. Keep this session open and try signing out again once the status says Synced.');}};
/* src/shim.js doSwitch: a sign-in failed after the guest's region copy was taken away. rev is the revision the region
   holds now: 1 when the copy was put back, 0 when it could not be, so that the next save starts the record again */
/* Account menu › "Keep this copy instead": the newest copy a save conflict set aside becomes this device's nation
   again, saved over the region's record as its next revision (the other device's changes since are replaced). For
   a long session played while saves could not get through (a VPN dropping them for hours), replaying it action by
   action is past rebaseActs, and repeating it by hand is not a fair ask.
   Until 26 Dec 2026 it could not work for a player whose saves the server had refused for hours, who needs it most:
   the page was view-only from the third refusal on, where it said no at once, and otherwise the server refused the copy,
   whose population had grown further than the older save allows (popRoom). Now it also puts a page that only refused
   saves had made view-only back in play, and the copy starts with as many people as the server takes.
   The copy stays in the menu until its save has landed (copyUsed, copyLanded), and the version it replaces is kept
   behind it, as the dialog says. Answers false when it cannot be, else {pop}: the population it was held to, or 0. */
function copyLanded(){if(copyUsed)unsavedDrop(copyUsed);copyUsed=0;}
/* view-only because the server refused this page's saves (handleWriteError), not because the player may not save */
const refusedOnly=()=>S.mode==='readonly'&&!S.banned&&(saveError==='not_granted'||saveError==='invalid_argument');
/* The most people the server takes in the next save over the record raw, as read (src/shim.js, decode: _pop, _ts, _pf):
   functions/civic.js, grown and countsFrom, on the region's own clock. No bound for a record without those figures. */
function popRoom(raw,now){
  const p=raw?raw._pop:null,ts=raw?+raw._ts:0,pf=raw?+raw._pf:0;
  if(typeof p!=='number'||!(ts>0))return Infinity;
  const at=pf>0&&pf<ts?Math.max(pf,ts-3*DAY):ts,d=Math.max(0,(regNow(now)-regNow(at))/DAY);
  return p*Math.pow(1.35,d)+3*d;
}
if(window.__edictum)window.__edictum.useUnsaved=async()=>{
  const may=()=>!(OBS||PV||tabPassive||!S.db||!S.uid||S.mode!=='world'&&!refusedOnly());
  if(!may())return false;
  /* a save on its way, or sent while the record is read, carries the version now replaced: it is waited for and the
     record read again, or the copy's own save would meet it */
  let raw=null,last;
  do{while(remoteBusy)await sleep(100);last=remoteLast;const snap=await S.db.doc('nations/'+S.uid).get();raw=snap.exists?snap.data():null;}while(remoteBusy||remoteLast!==last);
  const c=unsavedCopies()[0];if(!c||!c.nation||!may())return false;
  if(mapAhead(raw)||mapAhead(c.nation)){mapStaleStop();return false;}
  /* a copy an older build's page left lacks what that page did not know: never put over a newer build's save */
  if(buildOf(c.nation)<buildOf(raw))return false;
  const cur=raw?normalize(raw):null,n=normalize(clone(c.nation));if(!n||cur&&cur.founded&&n.founded&&cur.founded!==n.founded)return false;
  const now=Date.now(),room=popRoom(raw,now),was=S.nation;
  n.pop=popNow(n,now);n.popAt=now;
  const held=n.pop>room;if(held)n.pop=Math.floor(room*1e4)/1e4;
  n._rev=cur?saveRev(cur):0;n._dirty=true;n.updatedAt=now;
  /* carried: what the copy holds is no list of actions, so should another device save first, it is set aside once more
     and the player told, rather than dropped for having nothing to replay (rebaseActs) */
  ownActs=[];ownActsBroken=0;conflictPending=false;carried=true;ownLatest=cur;
  if(was&&JSON.stringify(was)!==JSON.stringify(c.nation))unsavedWrite([c,{at:now,nation:was},...unsavedCopies().slice(1)].slice(0,UNSAVED_KEEP));
  copyUsed=c.at;
  if(S.mode!=='world'){S.mode='world';saveStreak=0;saveFailed=false;saveError='';}
  S.nation=n;S.openIssue=null;S.result=null;saveLocal(n);render();queueRemote(true);publishSync();
  return {pop:held?n.pop:0};
};
if(window.__edictum)window.__edictum.reviseOwn=rev=>{if(OBS||PV||tabPassive||!S.nation||!Number.isSafeInteger(rev)||rev<0)return;ownRevSet++;S.nation._rev=rev;S.nation._dirty=true;ownActs=[];ownActsBroken=0;conflictPending=false;carried=false;saveLocal(S.nation);queueRemote(true);};
/* a reload for a newer build (src/shim.js, versionCheck) first sends the latest changes, and leaves alone a page that
   holds something the player is writing that lives only here: a message, a resolution, a notice, a post, a history */
/* a tab that let another play (tabYield) is never reloaded by itself: that would take the nation back from the tab in use */
/* drafts: those alone, which the reload for a newer map's record (src/shim.js, newerMap) waits for, as for typing */
const pageDrafts=()=>!!(S.msgDraft||S.asmDraft||S.asmMsgDraft||S.dspDraft||S.flkDraft||S.rmbDraft||S.loreEdit);
if(window.__edictum){window.__edictum.flushSaves=flushNow;window.__edictum.drafts=pageDrafts;window.__edictum.keepPage=()=>tabPassive||!S.nation||pageDrafts();}
/* the page a new nation's player leaves from (n.lpv, private: src/shim.js NX_KEYS), for the admins' onboarding funnel
   (functions/stats.js, "Where they were when they left"): set as the tab is put away or closed, before the save sent
   then (flushNow, just below), and only in the nation's first week, when the page changed */
function lpvKey(){const v=String(S.view||'');return (v==='issues'?(S.result?'issues:result':S.openIssue?'issues:edict':'issues'):v).slice(0,32);}
function lpvKeep(){
  const n=S.nation;if(OBS||PV||tabPassive||!n||n.npc||S.mode!=='world'||!n.name||!(+n.founded)||Date.now()-n.founded>7*DAY)return;
  const k=lpvKey();if(!k||n.lpv===k)return;n.lpv=k;n._dirty=true;remoteDirty=true;
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')try{lpvKeep();}catch(e){}});
window.addEventListener('pagehide',()=>{try{lpvKeep();}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow();});
window.addEventListener('pagehide',()=>{flushNow();});
function resumeNation(e){
  if(S.mode!=='world'){publishSync();return;}
  /* offline, neither a save nor a read can reach the server: the online event comes back here */
  if(navigator.onLine===false){publishSync();return;}
  if(e&&e.type==='online'){saveChecked=false;saveFailed=false;saveStreak=0;saveBusy=false;publishSync();}
  if(remoteDirty){clearTimeout(remoteTimer);remoteTimer=0;flushRemote();}else syncOwnNation(true);
}
window.addEventListener('offline',publishSync);
window.addEventListener('online',resumeNation);
window.addEventListener('focus',resumeNation);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeNation();});
/* A save that goes out well after the action it carries (a phone asleep or offline in between, its page frozen) brings
   the population up to the moment it is sent. The rules count growth from the server's time of the last save, so a
   record that arrived with a population from long before held the next save's headline below its record until the
   allowance caught up, and every game's fair-play check (auditNation) listed an honest player as suspicious (13 Nov: a
   decision made at 18:51 was saved at 19:34). Only the population: the action keeps its own time (updatedAt), and the
   local copy is left as it is (the same curve, from an earlier point on it). */
const POP_FRESH=60000;
function popFresh(n,now){
  if(n&&!n.npc&&typeof n.pop==='number'&&n.popAt>0&&now-n.popAt>POP_FRESH){n.pop=popNow(n,now);n.popAt=now;}
  return n;
}
/* The army a save declares (apw), which the referee holds every attack to (functions/index.js, battle). commit works it
   out, but a nation as loaded has none (FWD_NEVER), so a save that went out before the first commit declared an army of 0:
   changes an earlier visit left unsent (connect), a tab put away (lpvKeep), a copy put back (useUnsaved). The referee then
   gave its attacks no chance at all, whatever this page showed, until a later save (VIT-T9J6H, 25 Dec 2026). Worked out
   for S.nation itself, whose economy is known, rather than for the copy that is sent. */
function apwSet(n){
  if(!n||n.npc||n.apw>0)return;
  try{const v=Math.round(armyPower(n)*1000)/1000;if(v>0)n.apw=v;}catch(e){}
}
async function writeRemote(){
  if(OBS||PV||tabPassive||!S.nation)return;
  apwSet(S.nation);
  const ref=S.db.doc('nations/'+S.uid),sent=clone(S.nation),sentC=commitNo,sentRev=ownRevSet;
  /* the revision this save was made from was set anew while it was on its way (reviseOwn: a switch that failed after
     the guest's region copy went). Its answer says nothing about the nation, and it is never sent again: the record it
     was made from is gone, so the server takes it for another device's save (save_conflict), and the game for a nation
     dissolved elsewhere (ownGone). The nation goes again from the new revision (signin-e2e 14: a save the switch held
     until the sign-in had failed, CI 11 Dec 2026) */
  const stale=()=>{if(ownRevSet===sentRev)return false;saveFailed=false;saveError='';saveStreak=0;saveBusy=false;remoteDirty=true;publishSync();return true;};
  const logged={t:sent.updatedAt,c:sentC};sentLog.push(logged);if(sentLog.length>20)sentLog.shift();
  /* known to the next visit too, should this one end before the answer */
  actsKeep(S.nation);
  /* a save past SAVE_LIMIT is given up on here, yet may still land: its revision is then taken up as below, and a
     later save it races is refused and replayed onto it (rebaseActs, sentLog) */
  const landed=result=>{ownActs=ownActs.filter(a=>a.c>sentC);if(ownActsBroken&&ownActsBroken<=sentC)ownActsBroken=0;carried=false;copyLanded();
    if(result&&Number.isSafeInteger(result.rev)&&S.nation&&saveRev(S.nation)===saveRev(sent)){S.nation._rev=result.rev;S.nation.bv=SAVE_BV;S.nation._dirty=remoteDirty;saveLocal(S.nation);}
    /* a new nation's chat, refused until its first save was in, asks again at once (rgcLanded, chat load speed) */
    try{rgcLanded();}catch(e){}};
  /* each time it goes, the population of that moment: the first try may have ended with the computer asleep, hours ago */
  const send=async()=>{const p=ref.set(popFresh(sent,Date.now()));p.then(landed,()=>{});
    const result=await saveWithin(p,SAVE_LIMIT);saveChecked=true;saveFailed=false;saveError='';saveStreak=0;saveBusy=false;
    /* Actions made while this write was in flight are based on it too. Advance their revision without
       replacing those actions with the older object just sent. */
    if(result&&Number.isSafeInteger(result.rev)&&S.nation&&saveRev(S.nation)===saveRev(sent)){S.nation._rev=result.rev;S.nation._dirty=remoteDirty;saveLocal(S.nation);}};
  try{await send();}
  catch(e){
    if(stale())return;
    saveFailed=true;saveError=String(e&&e.code||'unknown').slice(0,64);saveBusy=!!e&&e.code==='quota_exceeded';publishSync();
    if(e&&e.code==='region_disabled'){remoteDirty=true;regionControls();return;}
    /* the server found the name taken in the region (functions/civic.js, nameFree): kept here until the player renames */
    if(e&&e.code==='name_taken'){remoteDirty=true;nameClash(e.message);return;}
    /* a war it declares may not start (#839, the server's rules): taken back out, and the save goes again without it */
    if(e&&typeof cpwRefused==='function'&&cpwRefused(e)){saveFailed=false;saveError='';remoteDirty=true;publishSync();return;}
    /* refused at the first try: it is not in (no). After a try without an answer, that one may have landed */
    if(e&&e.code==='save_conflict')logged.no=1;
    if(e&&e.code==='unavailable'){await sleep(1500+Math.random()*900);if(stale())return;try{await send();return;}catch(e2){if(stale())return;e=e2;saveBusy=!!e&&e.code==='quota_exceeded';}}
    /* a move to another region the server refuses, sent again after the page moved on: its record is what holds (#851) */
    if(e&&(e.code==='save_conflict'||/^ca_move_/.test(e.code))){saveConflicts++;saveFailed=false;conflictCopy=keepUnsaved(S.nation);conflictPending=true;remoteDirty=false;return;}
    saveFailed=true;
    const code=e&&e.code;
    /* a refusal from the rules can be passing (paced: one save a second, so a retry or a replayed save just after
       another device's; a permit that expired on the way): tried again like any failure, view-only from the third in a row */
    if(code==='not_granted'||code==='invalid_argument'){saveStreak++;if(saveStreak>=3)handleWriteError(e);else publishSync();}
    else if(code==='revoked')handleWriteError(e);
    /* quota_exceeded: a rate limit (resource-exhausted, HTTP 429), so the region is busy: tried again at the SAVE_RETRY steps
       like any failure. too_large (src/shim.js, encode) is said at once, and tried again at those steps too */
    else{saveStreak++;if(saveStreak===(code==='too_large'?1:3))handleWriteError(e);else publishSync();}
    if(S.mode==='world')remoteDirty=true;
  }
}
const NO_ROOM=' This browser has no room left to keep your changes, so leave this page open.';
function handleWriteError(e){
  const code=e&&e.code;
  if(code==='region_disabled'){saveFailed=true;regionControls();publishSync();return;}
  if(code==='invalid_argument'||code==='not_granted'||code==='revoked'){S.mode='readonly';toast(unkept?'You have view-only access here, so your nation is not shared with the region. This browser has no room left to keep it either: your latest changes last until this page closes.':'You have view-only access here, so your nation is saved in this browser and not shared with the region.');render();}
  else if(code==='quota_exceeded')toast('The region is busy just now. '+(unkept?'Your latest changes are sent again shortly.'+NO_ROOM:'Your latest changes are kept in this browser and sent again shortly.'));
  /* which half of the nation, and its largest fields (src/shim.js, nationFits), go with the player's report */
  else if(code==='too_large'){try{bgErr(e.message,'save');}catch(x){}toast('Your nation has grown too large to save to the region'+(unkept?'.'+NO_ROOM:', so this change is kept in this browser only.')+' Please report it as a bug.');}
  else toast('That change could not reach the region.'+(unkept?NO_ROOM:' It is saved in this browser.'));
  publishSync();
}

/* ───────── national currencies and the Foreign Exchange Bureau ───────── */
/* Every nation has a currency: its everyday name (n.currency, the word edicts and statistics use) and, in n.cur,
   its official name, plural, code, symbol, subunit, number format, motto, banknote and coin. n.cur holds only
   what the player changed from the suggestion cuDefault() makes, so a new, an old and a computer-run nation all
   have one without any migration, and a suggestion keeps following the nation's demonym until it is changed.
   The code is only what players read: every record of a currency is kept by the nation's id.
   What a currency is worth and how far it is trusted (Currency Prestige, 0 to 100) are not worked out here.
   The currency job (jobs/fx) does that once a day, from the region's records, and publishes fx/<region>, which
   this page reads once a session (this browser keeps the copy until the next day's); a currency's history
   (fxh/<id>) is read only when a chart shows it. Rates between two currencies are derived, V(A)/V(B), never
   stored. Nothing a player designs here touches either number. */

/* ── currency: pure helpers (test/fx.test.mjs evaluates this block on its own, with clamp and plural) ── */
const CU_TIERS=['Fragile','Vulnerable','Established','Trusted','Highly Trusted'];
const CU_TIER_MEAN=['Severe instability and very low confidence','Limited confidence and significant economic uncertainty','A functional currency with moderate reliability','Relatively stable and economically credible','Strong stability and international confidence'];
const cuTier=p=>clamp(Math.floor(clamp(+p||0,0,100)/20),0,4);
const CU_SYM={dollar:'$',pound:'£',lira:'₤',mark:'₥',crown:'Cr',krona:'kr',krone:'kr',ruble:'₽',rouble:'₽',shilling:'Sh',franc:'₣',peso:'₱',florin:'ƒ',guilder:'ƒ',ducat:'Đ',yen:'¥',yuan:'¥',euro:'€',rupee:'₹',won:'₩',dinar:'DA',real:'R$',penny:'d',tithe:'†'};
const CU_SUB={pound:'penny',shilling:'penny',ruble:'kopek',rouble:'kopek',krona:'öre',krone:'øre',mark:'pfennig',lira:'centesimo',franc:'centime',peso:'centavo',real:'centavo',yen:'sen',dinar:'fils',rupee:'paisa'};
const CU_NF={en:[',','.','1,234.56'],eu:['.',',','1.234,56'],ch:['’','.','1’234.56'],sp:['\u202f',',','1 234,56']};
const CU_SNS=[1,10,100,1000],CU_DENOMS=[1,2,5,10,20,50,100,200,500,1000],CU_COINS=[1,2,5,10,20,50];
const CU_PATS={guilloche:'Guilloche rosette',seeded:'Your own guilloché',waves:'Engraved waves',lattice:'Lattice',laurel:'Laurel',sunburst:'Sunburst',banner:'Your banner’s pattern',moire:'Moiré',basket:'Basketweave',mosaic:'Mosaic',stars:'Constellation',filigree:'Filigree',deco:'Art Deco',acanthus:'Acanthus',tulip:'Tulips',numerals:'Dots and Bars',manuscript:'Timbuktu Manuscript',cowrie:'Cowrie Shells'};
const CU_EMBS={arms:'Coat of arms',flag:'Flag emblem',seal:'Seal of state',cameo:'Second portrait',none:'None'};
/* Note Studio, round three: the second portrait (note.p2), a clear window (win), value inks (ink), the see-through
   mark (reg), serials (ser, pre), note sizes by value (ds), extra signatures (sg) and layer effects (fx) */
const CU_P2={leader:'The leader',fin:'The Finance Minister',animal:'The national animal',capital:'The capital'},CU_WINS={oval:'Oval',leaf:'Leaf',star:'Star',drop:'Drop'};
const CU_INKS={gold:'Gold',silver:'Silver',shift:'Colour-shifting',raised:'Raised'},CU_REGS={star:'Star',flag:'Flag emblem'},CU_SERS={plain:'Even',two:'Two serials'};
const CU_DSS={same:'All one size',steep:'Much larger'};
/* layer effects (note.fx): relief, light, metals and inks; uv shows only under UV light, heat fades under a fingertip */
const CU_FXS={emboss:'Embossed',press:'Letterpress',shadow:'Shadow',foil:'Gold foil',silver:'Silver',bronze:'Bronze',copper:'Copper',holo:'Holographic',glitter:'Glitter',neon:'Neon edge',halftone:'Halftone',tint:'Hand-tinted',uv:'Only under UV',heat:'Heat-sensitive'};
const CU_UVP={arms:'The arms',star:'A star',value:'The value'};
/* coin, round three: privy marks */
const CU_PRIVY={star:'Star',crown:'Crown',anchor:'Anchor',leaf:'Leaf',heart:'Heart'};
const CU_POR={leader:'The leader',capital:'The capital',animal:'The national animal',arms:'The arms',harbour:'The harbour',mountains:'The mountains',parliament:'The parliament',lighthouse:'The lighthouse',bird:'A bird in flight',cat:'A cat'};
const CU_FLS={l:'Left',r:'Right',n:'None'};
/* the note design system: a layout places the parts, an era sets the inks, paper and type (eras after Engraved and
   Antique are opened by the nation's growth, see cuEraOpen); presets set several choices at once */
const CU_LAYS={classic:'Classic',modern:'Modern',minimal:'Minimal',ornate:'Ornate'};
const CU_ERAS={classic:'Engraved',antique:'Antique',deco:'Art Deco',polymer:'Polymer',future:'Futurist'};
const CU_LAYERS=['paper','security','frame','vignette','emblem','text'];
/* the back of a banknote (note.bk its picture, bkp its engraving, bkg its ground, bkt its caption, bkf 0 to leave out the
   national symbols) */
const CU_BKS={map:'A map of your land',capital:'The capital',arms:'The arms',animal:'The national animal',harbour:'The harbour',mountains:'The mountains',parliament:'The parliament',lighthouse:'The lighthouse',bird:'A bird in flight'};
/* Note Studio: corner ornaments and border bands */
const CU_ROS=['rosette','star','compass','laurel','knot'],CU_BANDS=['plain','wave','rope','key'];
const CU_FLAV={
  northern:{nm:'Northern',c1:'#2D3E6B',c2:'#7FA7C9',pat:'waves',lay:'minimal',era:'classic'},
  desert:{nm:'Desert',c1:'#B5793A',c2:'#6B3A1F',pat:'sunburst',lay:'ornate',era:'antique'},
  island:{nm:'Island',c1:'#1D7A7A',c2:'#E2A33B',pat:'seeded',lay:'modern',era:'classic'},
  imperial:{nm:'Imperial',c1:'#5B2A6B',c2:'#C9961A',pat:'acanthus',lay:'ornate',era:'classic'},
  republic:{nm:'Republic',c1:'#1D6A5C',c2:'#7A2E2E',pat:'guilloche',lay:'classic',era:'classic'},
  frontier:{nm:'Frontier',c1:'#6B5B3A',c2:'#2D4A2B',pat:'lattice',lay:'classic',era:'antique'}};
/* contrast ratio of two colours (WCAG): 1 to 21 */
function cuContrast(a,b){const L=h=>{const c=cuHex(h)||'#808080',v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(u=>u<=0.03928?u/12.92:Math.pow((u+0.055)/1.055,2.4));return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
/* a note's ground and the ink printed on it, so the value reads on a phone: the ink with more contrast, and the
   ground nudged away from it until the two are at least 4.5 : 1 apart */
function cuLegible(c1){
  const D='#16201E',P='#F6F1E2';let g=cuHex(c1)||'#1D6A5C';const ink=cuContrast(g,D)>=cuContrast(g,P)?D:P,to=ink===D?'#FFFFFF':'#000000';
  const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('').toUpperCase();};
  let k=0;while(cuContrast(g,ink)<4.5&&k<16){g=mix(g,to,.08);k++;}
  return {c1:g,ink,dark:ink===P,moved:k>0};
}
/* how a value is told apart without colour: the tactile marks (shape and count) a note of den carries */
function cuDenTier(den){const i=CU_DENOMS.indexOf(den);if(i<0)return {sh:'dot',k:1};return {sh:['dot','dot','bar','bar','tri','tri','sq','sq','dia','star'][i]||'dot',k:i%2+1};}
const CU_METALS={gold:['Gold','#E3B341','#8A6410'],silver:['Silver','#D3DADC','#6F7B80'],copper:['Copper','#C9804F','#7A3F1D'],bi:['Bimetallic','#E3B341','#D3DADC'],
  rose:['Rose gold','#E2A98E','#7E4330'],platinum:['Platinum','#E7E8EA','#5D646B'],black:['Black nickel','#3E444A','#D8DDE2'],
  patina:['Patina','#7FAF97','#1F4236']};
const CU_SHAPES={poly:'Many-sided',flower:'Spanish flower',round:'Round',hept:'Seven-sided',dodec:'Twelve-sided',scallop:'Scalloped',square:'Rounded square',octo:'Eight-sided',holed:'Holed',sqhole:'Square-holed'};
/* a thread that is a picture of its own: 5 the Nation Identity Card Pack's (idcThread), 6 the Stained Glass Pack's (vtThread) */
function cuThread(k,n,id,x,w,h,mini,up){return k===6?vtThread(x,w,h,mini):idcThread(n,id,x,w,h,mini,up);}
const CU_STRIPS={1:'Shown',0:'None',2:'Holographic',3:'Gold foil',4:'Clear window',5:'Hologram Thread',6:'Glass Thread'};
/* designs earned with the currency achievements and the National Mint set, or sold in the Central Bank Pack (UNLOCKS),
   by field and choice */
const CU_LOCK={emb:{},pat:{moire:'cn-moire',basket:'cn-basket',mosaic:'cn-mosaic',stars:'cn-stars',filigree:'cn-filigree',deco:'cn-deco',acanthus:'cn-acanthus',tulip:'cn-tulip',numerals:'cn-numerals',manuscript:'cn-manuscript',cowrie:'cn-cowrie'},met:{rose:'cm-rose',platinum:'cm-platinum',black:'cm-black',patina:'cm-patina'},
  shape:{octo:'cs-octo',holed:'cs-holed',sqhole:'cs-sqhole'},strip:{2:'cx-holo',3:'cx-gold',4:'cx-window',5:'cx-thread',6:'cx-glassthread'},
  /* the cat that the forgers put in place of the leader (the edict “Funny Money”) */
  por:{cat:'cv-cat'}};
/* whether nation n holds unlock id (set outside this block; everything is allowed without it) */
let CU_HOLDS=null;
/* CU_FACE: the faces of the coin a later part draws, each given the device's colour, the field's and the deep one (Par
   Pari's roaring lion, 2026-12-26-par-pari-rankups.js); CU_LOCK.emb says which piece each needs */
const CU_FACE=Object.create(null);
const CU_CEMB={arms:'Coat of arms',portrait:'Leader’s profile',flag:'Flag emblem',star:'Star of state',wreath:'Laurel wreath'};
/* the coin designer: finish, rim, edge, field and the other side */
/* eight classic banknote inks, offered in every colour picker beside the flag's colours */
const CU_SWATCH={'#3B5F3A':'Banknote green','#5B3A6B':'Royal purple','#B5832E':'Ochre','#2F5D8A':'Steel blue','#7A5A3C':'Sepia','#B5546B':'Rose','#1F7A7A':'Teal','#C8642B':'Burnt orange'};
const CU_FINS={bright:'Bright',proof:'Proof',matte:'Matte',antique:'Antique'},CU_RIMS={beaded:'Beaded',thin:'Thin',wide:'Wide',double:'Double'};
const CU_EDGES={reed:'Reeded',beads:'Beaded',letter:'Lettered',groove:'Security groove'},CU_FIELDS={guil:'Guilloché',plain:'Plain',rays:'Sunrays',waves:'Waves',grid:'Lattice',rings:'Rings'};
const CU_REVS={value:'The value',wreath:'Value in a wreath',star:'Star of state',arms:'The arms',animal:'The national animal'};
const cuHas=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
/* text a player typed: no control or layout characters, no markup, single spaces, at most max characters */
const cuStr=(v,max)=>typeof v==='string'?[...v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>"`\\{}]/g,'').replace(/\s+/g,' ').trim()].slice(0,max).join('').trim():'';
/* a name: letters, spaces, apostrophes, hyphens and full stops, starting with a letter */
function cuName(v,max){const s=cuStr(v,max).replace(/[^\p{L}\p{M} '’.\-]/gu,'').replace(/\s+/g,' ').trim();return /^\p{L}/u.test(s)?s:'';}
/* a symbol: one to three characters, no spaces, digits or separators (they would read as part of the amount) */
function cuSymClean(v){return [...cuStr(v,12).replace(/[\s\d.,'’+\-]/g,'')].slice(0,3).join('');}
const cuHex=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v.toUpperCase():'';
/* the currency's own sign, drawn by hand (note.sgn, 29 November 2026): the Script Studio's code for a drawn sign on its
   10 × 14 box, pen strokes ("@", s or c, a brush, a width, points in half units) and dots (":", a size, a point) */
const CU_SGN_MAX={len:480,st:10,dt:6};
function cuSgnOk(v){
  if(typeof v!=='string'||!v||v.length>CU_SGN_MAX.len)return false;let st=0,dt=0;
  for(const q of v.split(',')){if(/^:[1-3][0-9a-k][0-9a-s]$/.test(q))dt++;else if(/^@[sc][0-5][1-3](?:[0-9a-k][0-9a-s]){2,21}$/.test(q))st++;else return false;}
  return st<=CU_SGN_MAX.st&&dt<=CU_SGN_MAX.dt&&st+dt>0;
}
/* a secret only UV light shows (note.sct its words, note.scs its picture) */
const CU_SCTS={eye:'An eye',key:'A key',star:'A star',moon:'A crescent moon',fish:'A fish',crown:'A crown'};
function cuNoteClean(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;const o={};
  for(const k of ['c1','c2']){const c=cuHex(r[k]);if(c)o[k]=c;}
  if(cuHas(CU_PATS,r.pat))o.pat=r.pat;if(cuHas(CU_EMBS,r.emb))o.emb=r.emb;if(cuHas(CU_FLS,r.fl))o.fl=r.fl;if(cuHas(CU_POR,r.por))o.por=r.por;
  if(CU_DENOMS.includes(r.den))o.den=r.den;if([0,1,2,3,4,5,6].includes(r.strip))o.strip=r.strip;
  if(cuHas(CU_LAYS,r.lay))o.lay=r.lay;if(cuHas(CU_ERAS,r.era))o.era=r.era;
  /* Note Studio: where each part sits ([dx, dy, scale] for the vignette v, emblem e, flag f and value t), each
     layer's opacity, the nation's own guilloché ([petals, depth, lines, weight]), the corner ornament and border
     band, the type (pair, spacing, case, value face), microtext, watermark, colours of single values, and whose
     note it was remixed from */
  const cl=(v,a,b)=>Math.round(Math.min(b,Math.max(a,+v))*100)/100,obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(obj(r.pos)){const q={};for(const k of ['v','e','f','t']){const a=r.pos[k];if(Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(+x))){const b=[cl(a[0],-80,80),cl(a[1],-50,50),cl(a[2],.5,1.8)];if(b[0]||b[1]||b[2]!==1)q[k]=b;}}if(Object.keys(q).length)o.pos=q;}
  if(obj(r.lop)){const q={};for(const k of CU_LAYERS)if(Number.isFinite(+r.lop[k])&&r.lop[k]!==null&&r.lop[k]!==''){const v=cl(r.lop[k],0,1);if(v<1)q[k]=v;}if(Object.keys(q).length)o.lop=q;}
  if(Array.isArray(r.gp)&&r.gp.length===4&&r.gp.every(x=>Number.isFinite(+x)))o.gp=[Math.round(cl(r.gp[0],3,15)),cl(r.gp[1],.1,1),Math.round(cl(r.gp[2],1,8)),cl(r.gp[3],.1,1.2)];
  if(CU_ROS.includes(r.ros))o.ros=r.ros;if(CU_BANDS.includes(r.bd)){o.bd=r.bd;if(Number.isFinite(+r.bdn))o.bdn=Math.round(cl(r.bdn,8,40));if(Number.isFinite(+r.bdw))o.bdw=cl(r.bdw,.3,3);}
  if([1,2].includes(r.tp))o.tp=r.tp;if(Number.isFinite(+r.ls)&&+r.ls&&r.ls!==null&&r.ls!=='')o.ls=cl(r.ls,-.5,3);if(r.cs==='t'||r.cs==='s')o.cs=r.cs;if(r.vf==='t'||r.vf==='m')o.vf=r.vf;
  const mt=cuStr(r.mt,48);if(mt)o.mt=mt;if(['arms','cap','none'].includes(r.wm))o.wm=r.wm;
  /* a value's own colours, and (the series sheet) its own subject on the front (por) and picture on the back (bk) */
  if(obj(r.ov)){const q={};for(const d of CU_DENOMS){const x=r.ov[d];if(obj(x)){const y={};for(const k of ['c1','c2']){const c=cuHex(x[k]);if(c)y[k]=c;}if(cuHas(CU_POR,x.por))y.por=x.por;if(cuHas(CU_BKS,x.bk))y.bk=x.bk;if(Object.keys(y).length)q[d]=y;}}if(Object.keys(q).length)o.ov=q;}
  const rx=cuName(r.rx,40);if(rx)o.rx=rx;if(r.or==='v')o.or='v';
  if(cuHas(CU_BKS,r.bk)&&r.bk!=='map')o.bk=r.bk;if(cuHas(CU_PATS,r.bkp)&&r.bkp!=='seeded'&&r.bkp!=='banner'&&r.bkp!=='waves')o.bkp=r.bkp;if(r.bkg==='c2')o.bkg='c2';if(r.bkf===0)o.bkf=0;const bkt=cuStr(r.bkt,40);if(bkt)o.bkt=bkt;
  /* more of the back: its layout (bkly), the picture's frame (bkfr) and size (bks), its own ground colour (bkc), the
     value's size (bkvs), the motto shown (bkm) and the value in words left out (bkw 0) */
  if(r.bkly==='flip'||r.bkly==='wide')o.bkly=r.bkly;if(['oval','arch','none'].includes(r.bkfr))o.bkfr=r.bkfr;
  if(r.bks!==null&&r.bks!==''&&Number.isFinite(+r.bks)&&+r.bks!==1)o.bks=Math.round(Math.min(1.3,Math.max(.7,+r.bks))*100)/100;
  const bkc=cuHex(r.bkc);if(bkc)o.bkc=bkc;if(r.bkvs==='s'||r.bkvs==='l')o.bkvs=r.bkvs;if(r.bkm===1)o.bkm=1;if(r.bkw===0)o.bkw=0;
  if(cuHas(CU_P2,r.p2))o.p2=r.p2;if(cuHas(CU_WINS,r.win))o.win=r.win;if(cuHas(CU_INKS,r.ink))o.ink=r.ink;if(r.rb===1)o.rb=1;if(cuHas(CU_REGS,r.reg))o.reg=r.reg;
  if(cuHas(CU_SERS,r.ser))o.ser=r.ser;const pre=typeof r.pre==='string'?r.pre.toUpperCase().replace(/[^A-Z]/g,'').slice(0,2):'';if(pre.length===2)o.pre=pre;if(cuHas(CU_DSS,r.ds))o.ds=r.ds;
  if(Array.isArray(r.sg)){const g=[...new Set(r.sg.filter(k=>typeof k==='string'&&/^[a-z]{3}$/.test(k)))].slice(0,2);if(g.length)o.sg=g;}
  if(obj(r.fx)){const q={};for(const k of CU_LAYERS)if(cuHas(CU_FXS,r.fx[k]))q[k]=r.fx[k];if(Object.keys(q).length)o.fx=q;}
  /* whole-note effects: an iridescent stripe, pearlescent paper, a picture only UV light shows, and age (0 new, 1 well used) */
  if(r.irs===1)o.irs=1;if(r.prl===1)o.prl=1;if(cuHas(CU_UVP,r.uvp))o.uvp=r.uvp;if(r.age!==null&&r.age!==''&&Number.isFinite(+r.age)&&+r.age>0)o.age=Math.round(Math.min(1,+r.age)*20)/20;
  /* the drawn sign (sgn), the secret (sct, scs), and the bank's other paper: the cheque's style (pcs 'm' modern), the
     bond's coupons (pbc 4 or 8; 6 unless chosen) and the lottery ticket's face (ptk 'n' numbers; a scratch panel unless chosen) */
  if(cuSgnOk(r.sgn))o.sgn=r.sgn;const sct=cuStr(r.sct,40);if(sct)o.sct=sct;if(cuHas(CU_SCTS,r.scs))o.scs=r.scs;
  if(r.pcs==='m')o.pcs='m';if(r.pbc===4||r.pbc===8)o.pbc=r.pbc;if(r.ptk==='n')o.ptk='n';
  return Object.keys(o).length?o:null;
}
function cuCoinClean(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;const o={};
  if(cuHas(CU_METALS,r.met))o.met=r.met;if(cuHas(CU_SHAPES,r.shape))o.shape=r.shape;if(cuHas(CU_CEMB,r.emb))o.emb=r.emb;
  if(CU_COINS.includes(r.den))o.den=r.den;if(r.dk==='s'||r.dk==='u')o.dk=r.dk;
  const ins=cuStr(r.ins,28);if(ins)o.ins=ins;if(r.yr===0||r.yr===1)o.yr=r.yr;
  if(cuHas(CU_FINS,r.fin))o.fin=r.fin;if(cuHas(CU_RIMS,r.rim))o.rim=r.rim;if(cuHas(CU_EDGES,r.edge))o.edge=r.edge;if(cuHas(CU_FIELDS,r.fld))o.fld=r.fld;if(cuHas(CU_REVS,r.rev))o.rev=r.rev;
  if(r.dsz!==null&&r.dsz!==''&&Number.isFinite(+r.dsz)&&+r.dsz!==1)o.dsz=Math.round(Math.min(1.4,Math.max(.6,+r.dsz))*100)/100;if(Number.isFinite(+r.dy)&&+r.dy)o.dy=Math.round(Math.min(12,Math.max(-12,+r.dy))*2)/2;
  const lo=cuStr(r.lo,28);if(lo)o.lo=lo;
  for(const k of ['ring','core'])if(cuHas(CU_METALS,r[k])&&r[k]!=='bi')o[k]=r[k];
  if(Number.isFinite(+r.sides)&&r.sides!==null&&r.sides!=='')o.sides=Math.round(Math.min(15,Math.max(7,+r.sides)));
  if(r.enm==='flag'||r.enm==='arms')o.enm=r.enm;
  /* coin effects: patina in the recesses, rainbow toning, wear on the high points (0 to 1), a frosted device */
  if(r.ptn===1)o.ptn=1;if(r.ton===1)o.ton=1;if(r.frost===1)o.frost=1;if(r.wear!==null&&r.wear!==''&&Number.isFinite(+r.wear)&&+r.wear>0)o.wear=Math.round(Math.min(1,+r.wear)*20)/20;if(cuHas(CU_PRIVY,r.pv))o.pv=r.pv;const mm=cuName(r.mm,30);if(mm)o.mm=mm;
  /* the coin set (st 1, 29 November 2026): each value struck in the metal its place gives it (lm the three small values,
     hm the larger, the largest bimetallic unless tb is 0), sizes stepping up (ss 's' steeper), and any value a shape of its
     own (cv {den: shape}) */
  if(r.st===1)o.st=1;for(const k of ['lm','hm'])if(cuHas(CU_METALS,r[k])&&r[k]!=='bi')o[k]=r[k];if(r.tb===0)o.tb=0;if(r.ss==='s')o.ss='s';
  if(r.cv&&typeof r.cv==='object'&&!Array.isArray(r.cv)){const q={};for(const d of CU_COINS)if(cuHas(CU_SHAPES,r.cv[d]))q[d]=r.cv[d];if(Object.keys(q).length)o.cv=q;}
  return Object.keys(o).length?o:null;
}
/* a value of the coin set as it is struck: its metal, and its own shape if it has one (coin.st) */
function cuCoinAt(c,den){
  const K=c&&c.coin;if(!K||K.st!==1)return c;const i=Math.max(0,CU_COINS.indexOf(den)),top=i===CU_COINS.length-1,k=Object.assign({},K,{den});
  if(top&&K.tb!==0){k.met='bi';k.ring=K.ring||'gold';k.core=K.core||K.hm||'silver';}
  else{k.met=i<3?K.lm||'copper':K.hm||'silver';delete k.ring;delete k.core;}
  if(K.cv&&cuHas(CU_SHAPES,K.cv[den]))k.shape=K.cv[den];
  return Object.assign({},c,{coin:k});
}
/* how large a value of the coin prints beside the others: from 0.84 of the middle up, or steeper (coin.ss) */
const cuCoinScale=(K,den)=>{const i=Math.max(0,CU_COINS.indexOf(den));return K&&K.ss==='s'?.72+.11*i:.84+.064*i;};
/* the picture on the back of a value: its own (the series sheet, note.ov[den].bk; 'map' is the map), else the series' */
const cuBkAt=(N,den)=>{const x=N&&N.ov&&N.ov[den];return x&&cuHas(CU_BKS,x.bk)?(x.bk==='map'?undefined:x.bk):N&&N.bk;};
/* a stored n.cur: only known fields, each valid, or nothing */
function cuClean(r){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;const o={};
  const nm=cuName(r.nm,30),pl=cuName(r.pl,34),su=cuName(r.su,16);if(nm)o.nm=nm;if(pl)o.pl=pl;if(su)o.su=su;
  const cd=typeof r.cd==='string'?r.cd.toUpperCase().replace(/[^A-Z]/g,''):'';if(cd.length>=3&&cd.length<=5)o.cd=cd;
  const sy=cuSymClean(r.sy);if(sy)o.sy=sy;
  if(CU_SNS.includes(r.sn))o.sn=r.sn;if(r.sp==='a'||r.sp==='b')o.sp=r.sp;if(cuHas(CU_NF,r.nf))o.nf=r.nf;
  const mo=cuStr(r.mo,48);if(mo)o.mo=mo;
  const note=cuNoteClean(r.note);if(note)o.note=note;const coin=cuCoinClean(r.coin);if(coin)o.coin=coin;
  return Object.keys(o).length?o:null;
}
/* the suggested code: the nation's first letter, its next consonant, and the unit's first letter (Eternia, mark: ETM) */
function cuCodeOf(name,unit){
  const L=w=>String(w||'').normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase(),a=L(name).replace(/^THE(?=.)/,''),u=L(unit);
  const rest=a.slice(1),k=rest.search(/[^AEIOUY]/);
  return ((a.charAt(0)||'X')+(k>=0?rest.charAt(k):rest.charAt(0)||'X')+(u.charAt(0)||'X')).slice(0,3);
}
const cuCapW=w=>String(w).replace(/(^|[\s\-])(\p{Ll})/gu,(m,a,b)=>a+b.toUpperCase());
/* what a nation's currency is unless its player says otherwise */
function cuDefault(n){
  n=n||{};const unit=cuStr(n.currency,30)||'crown',last=unit.split(' ').pop().toLowerCase(),f=(n.flag&&Array.isArray(n.flag.c))?n.flag.c:[];
  const nm=cuName(cuCapW((cuStr(n.demonym,40)||cuStr(n.name,40)||'National')+' '+unit),30)||'National Crown';
  const sy=CU_SYM[last]||cuSymClean(unit.charAt(0).toUpperCase()+unit.slice(1,2))||'¤';
  const yr=n.founded>0?new Date(n.founded).getUTCFullYear():0;
  return {nm,pl:'',cd:cuCodeOf(n.name,unit),sy,su:CU_SUB[last]||'cent',sn:100,sp:'b',nf:'en',mo:'',
    note:{c1:cuHex(f[0])||'#1D6A5C',c2:cuHex(f[1])||'#6A3DB3',pat:'guilloche',emb:'arms',fl:'l',den:100,strip:1,por:'leader',lay:'classic',era:'classic'},
    coin:{met:'bi',shape:'round',emb:'arms',den:1,dk:'u',ins:'',yr:1},year:yr};
}
/* a nation's currency, whole: the suggestion with the player's choices over it */
function cuOf(n){
  const d=cuDefault(n),c=cuClean(n&&n.cur)||{},o=Object.assign({},d,c,{note:Object.assign({},d.note,c.note),coin:Object.assign({},d.coin,c.coin)});
  if(!o.pl)o.pl=o.nm.replace(/(\S+)$/,w=>plural(w));
  if(o.sn===1)o.coin.dk='u';
  /* an earned design the nation does not hold (any more) falls back to the suggestion */
  if(CU_HOLDS)for(const [g,f,k] of [['note','bkp','pat'],['note','pat','pat'],['coin','met','met'],['coin','ring','met'],['coin','core','met'],['coin','shape','shape'],['coin','emb','emb'],['note','strip','strip'],['note','por','por']]){const id=CU_LOCK[k][o[g][f]];if(id&&!CU_HOLDS(n,id))o[g][f]=d[g][f];}
  /* the same for a single value's subject, and the coin set's metals and shapes */
  if(CU_HOLDS){const no=(k,v)=>{const id=CU_LOCK[k][v];return !!id&&!CU_HOLDS(n,id);};
    if(o.note.ov)for(const den of Object.keys(o.note.ov)){const x=o.note.ov[den];if(x&&x.por&&no('por',x.por)){o.note.ov=Object.assign({},o.note.ov,{[den]:Object.assign({},x)});delete o.note.ov[den].por;}}
    for(const f of ['lm','hm'])if(o.coin[f]&&no('met',o.coin[f]))delete o.coin[f];
    if(o.coin.cv){const q={};for(const [den,v] of Object.entries(o.coin.cv))if(!no('shape',v))q[den]=v;o.coin.cv=q;}}
  return o;
}
/* a number in a currency's own format; beyond a quadrillion in powers of ten */
function cuNum(x,nf,dec){
  if(typeof x!=='number'||!isFinite(x))return '—';
  /* separators the player chose for every number go before the currency's own (the page puts them in: fmuText) */
  if(typeof FMUX!=='undefined'&&FMUX.on&&FMUX.sep!=='us')nf='en';
  const [g,d]=CU_NF[nf]||CU_NF.en,neg=x<0;x=Math.abs(x);
  if(x>=1e15){const e=Math.floor(Math.log10(x)),m=x/Math.pow(10,e),sup='⁰¹²³⁴⁵⁶⁷⁸⁹';return (neg?'−':'')+m.toFixed(2).replace('.',d)+' × 10'+String(e).split('').map(c=>sup[+c]).join('');}
  const [i,f]=x.toFixed(clamp(dec==null?2:dec,0,12)).split('.');
  return (neg&&+x.toFixed(clamp(dec==null?2:dec,0,12))?'−':'')+i.replace(/\B(?=(\d{3})+(?!\d))/g,g)+(f?d+f:'');
}
/* decimals for a rate or an amount: two from 1 up, else four significant figures */
const cuDec=x=>{x=Math.abs(+x);return !(x>0)||x>=1?2:Math.min(12,Math.max(2,3-Math.floor(Math.log10(x))));};
/* a rate: four significant figures below one, two decimals above, trailing zeros past the second dropped */
function cuFig(x,nf){const s=cuNum(x,nf,cuDec(x)),d=(CU_NF[nf]||CU_NF.en)[1],k=s.indexOf(d);if(k<0||/×/.test(s))return s;let e=s.length;while(e>k+3&&s.charAt(e-1)==='0')e--;return s.slice(0,e);}
/* an amount of money with the currency's symbol, where it goes */
function cuAmt(x,c,dec){
  const v=cuNum(x,c.nf,dec==null?(Math.abs(x)>=1||x===0?2:cuDec(x)):dec),neg=v.charAt(0)==='−',a=neg?v.slice(1):v,sy=c.sy||'';
  if(c.sp==='a')return v+'\u00a0'+sy;
  return (neg?'−':'')+sy+(/\p{L}$/u.test(sy)?'\u00a0':'')+a;
}
/* parse an amount a player typed, in either format: with both marks the last is the decimal one; commas alone
   in groups of three are thousands, otherwise a decimal comma */
function cuParseAmt(s){
  s=String(s||'').replace(/[\s\u00a0\u202f’']/g,'');if(!s)return NaN;
  const lc=s.lastIndexOf(','),ld=s.lastIndexOf('.');
  if(lc>=0&&ld>=0)s=lc>ld?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(lc>=0)s=/^-?\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,''):s.replace(',','.');
  else if(/^-?\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,'');
  const v=Number(s);return s&&isFinite(v)?v:NaN;
}
const cuRate=(vA,vB)=>vA>0&&vB>0&&isFinite(vA/vB)?vA/vB:null;
/* a denomination's own colour: each note of the series turns round the colour wheel from the one designed (base),
   36° a step along the denominations, keeping its saturation and lightness, so greys stay grey */
function cuDenInk(hex,den,base){
  const h=cuHex(hex);if(!h)return '';const i=CU_DENOMS.indexOf(den),j=CU_DENOMS.indexOf(base);if(i<0||j<0||i===j)return h;
  const [r,g,b]=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(!d)return h;
  const s=d/(1-Math.abs(2*l-1));let hu=60*(mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4);hu=((hu+(i-j)*36)%360+360)%360;
  const C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs((hu/60)%2-1)),m=l-C/2,q=[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][Math.floor(hu/60)%6];
  return '#'+q.map(v=>Math.round(clamp((v+m)*255,0,255)).toString(16).padStart(2,'0')).join('').toUpperCase();
}
/* how wide a denomination prints, from the smallest note (0.86 of the largest) up */
const cuDenScale=(den,ds)=>{const i=CU_DENOMS.indexOf(den);if(i<0||ds==='same')return 1;return ds==='steep'?0.7+0.3*i/(CU_DENOMS.length-1):0.86+0.14*i/(CU_DENOMS.length-1);};
/* ── currency: end of pure helpers ── */

const CU={pub:null,at:0,busy:false,tried:0,hist:new Map(),hbusy:new Set(),d:null,saved:'',
  ui:{from:'',to:'',amt:'100',sort:'rank',dir:1,range:'30',mode:'rate',all:false}};
const CU_LS='edictum.fx.v1',CU_FRESH=3600e3;
const cuToday=()=>new Date().toISOString().slice(0,10);
/* the region's published currencies: {reg, day, t, u, n: {id: entry}, ev: [[day, id, code, arg]]} */
function cuParse(c){
  let j=null;try{j=JSON.parse(c.j);}catch(e){return null;}
  if(!j||typeof j!=='object'||!j.n||typeof j.n!=='object')return null;
  const n={};for(const id of Object.keys(j.n)){const e=j.n[id];if(e&&typeof e==='object'&&e.v>0&&isFinite(e.v)&&isFinite(e.p))n[id]=e;}
  return {reg:c.reg,day:String(c.day||''),t:+c.t||0,u:String(j.u||REG.name).slice(0,40),n,ev:Array.isArray(j.ev)?j.ev.filter(Array.isArray):[]};
}
function cuFresh(){return !!CU.pub&&CU.pub.reg===REG.id&&(CU.pub.day===cuToday()||Date.now()-CU.at<CU_FRESH);}
function cuLoad(){
  if(cuFresh())return;
  if(!CU.pub){try{const c=JSON.parse(localStorage.getItem(CU_LS)||'null');if(c&&c.reg===REG.id&&typeof c.j==='string'){const p=cuParse(c);if(p){CU.pub=p;CU.at=+c.at||0;}}}catch(e){}if(cuFresh())return;}
  if(CU.busy||!S.db||S.mode==='local'||Date.now()-CU.tried<60000)return;
  CU.busy=true;CU.tried=Date.now();
  Promise.resolve(S.db.doc('fx/'+REG.id).get()).then(s=>{
    const d=s&&s.exists?s.data():null;CU.at=Date.now();
    if(d&&typeof d.j==='string'){const p=cuParse({reg:REG.id,day:d.day,t:d.t,j:d.j});if(p){CU.pub=p;try{localStorage.setItem(CU_LS,JSON.stringify({reg:REG.id,day:d.day,t:d.t,j:d.j,at:CU.at}));}catch(e){}}}
  },()=>{}).then(()=>{CU.busy=false;cuMilestones();if(['exchange','trade','nation','visit','stats','census','customise'].includes(S.view))render();});
}
const cuE=id=>{const u=typeof cuIssuerOf==='function'?cuIssuerOf(id):'',e=CU.pub&&CU.pub.n[u||id]||null;return e&&u?Object.assign({},e,{un:u}):e;};
/* the Bureau redraws when nations arrive in or leave the region, not at every save */
function cuWorldMoved(){const k=Object.keys(S.world||{}).sort().join('|');if(k===CU.wk)return false;CU.wk=k;return true;}
const cuUnit=()=>(CU.pub&&CU.pub.u||REG.name)+' standard unit';
/* a currency's history: [{d: 'YYYY-MM-DD', v, p}], oldest first; read once a session, when a chart needs it */
function cuHist(id){
  if(CU.hist.has(id))return CU.hist.get(id);
  if(!CU.hbusy.has(id)&&S.db&&S.mode!=='local'){CU.hbusy.add(id);
    Promise.resolve(S.db.doc('fxh/'+id).get()).then(s=>{const d=s&&s.exists?s.data():null,h=d&&d.d&&typeof d.d==='object'?d.d:{};
      CU.hist.set(id,Object.keys(h).filter(k=>/^\d{4}-\d\d-\d\d$/.test(k)&&Array.isArray(h[k])&&h[k][0]>0).sort().map(k=>({d:k,v:+h[k][0],p:+h[k][1]})));
    },()=>{CU.hist.set(id,[]);}).then(()=>{CU.hbusy.delete(id);if(S.view==='exchange')render();});}
  return null;
}
/* the currencies of the region, as the Bureau lists them: every nation this browser shows, with its entry */
function cuList(){
  const me=myId();
  return allNations().map(x=>({x,c:cuOf(x.n),e:cuE(x.me?me:x.id)})).filter(r=>!r.e||!r.e.hd||r.x.me);
}
const cuMine=()=>S.nation?cuOf(S.nation):null;
const cuPct=v=>v==null||!isFinite(v)?'—':(v>0?'+':v<0?'−':'±')+fmt1(Math.abs(v)).replace(/\.0$/,'.0')+'%';
const cuPts=v=>v==null||!isFinite(v)?'—':(v>0?'+':v<0?'−':'±')+fmt1(Math.abs(v));
const cuCls=v=>v>0.004?'up':v<-0.004?'down':'';
const cuOrd=k=>k+(k%100>=11&&k%100<=13?'th':['th','st','nd','rd'][k%10]||'th');
function cuBadge(p,o){
  if(p==null||!isFinite(p))return `<span class="cu-pb none">Not yet rated</span>`;
  const t=cuTier(p);return `<span class="cu-pb t${t}${o&&o.big?' big':''}" title="${esc(CU_TIER_MEAN[t])}"><b>${Math.round(p)}</b><span class="cu-pb-t">${CU_TIERS[t]}</span></span>`;
}
const cuFlag=(n,lbl)=>`<span class="mflag">${flagSVG(n.flag,lbl==null?'Flag of '+n.name:lbl)}</span>`;

/* ── why: the job's factor scores, in words ── */
const CU_VF={prod:'productivity',gro:'economic growth',stab:'government stability and confidence',trade:'trade',dev:'development'};
const CU_VW={prod:30,gro:20,stab:20,trade:20,dev:10};
const CU_PF={econ:'economic stability',gov:'stable government',vol:'a steady exchange rate',trade:'trade participation',prod:'productivity',mon:'monetary credibility'};
const CU_PW={econ:25,gov:20,vol:20,trade:15,prod:10,mon:10};
const CU_PFW={econ:'economic volatility',gov:'political instability',vol:'an unsteady exchange rate',trade:'thin trade activity',prod:'low productivity',mon:'weak monetary credibility'};
const cuF=e=>Object.fromEntries(['prod','gro','stab','trade','dev'].map((k,i)=>[k,e&&e.f?+e.f[i]:NaN]));
const cuG=e=>Object.fromEntries(['econ','gov','vol','trade','prod','mon'].map((k,i)=>[k,e&&e.g?+e.g[i]:NaN]));
/* why the value moved since yesterday */
function cuWhyValue(c,e){
  if(!e||e.d1==null)return `The ${esc(c.nm)} has its first official rate. Its movements are explained here from tomorrow.`;
  const d=e.d1,up=(e.why||[]).filter(w=>w[1]>0).map(w=>CU_VF[w[0]]).filter(Boolean),dn=(e.why||[]).filter(w=>w[1]<0).map(w=>CU_VF[w[0]]).filter(Boolean);
  if(Math.abs(d)<0.005)return `The ${esc(c.nm)} held steady against the ${esc(cuUnit())}${up.length||dn.length?`: changes in ${esc(list(up.concat(dn)))} balanced out`:''}.`;
  const verb=d>0?'strengthened':'weakened',amt=fmt1(Math.abs(d))==='0.0'?Math.abs(d).toFixed(2)+'%':fmt1(Math.abs(d))+'%';
  if(d>0&&up.length)return `The ${esc(c.nm)} ${verb} ${amt} following improvements in ${esc(list(up))}${dn.length?`, despite weaker ${esc(list(dn))}`:''}.`;
  if(d<0&&dn.length)return `The ${esc(c.nm)} ${verb} ${amt} following declines in ${esc(list(dn))}${up.length?`, despite better ${esc(list(up))}`:''}.`;
  return `The ${esc(c.nm)} ${verb} ${amt} as earlier ${d>0?'gains':'losses'} in its economy worked through to the rate.`;
}
/* why the prestige is what it is, and where it is heading */
function cuWhyPrestige(c,e,n){
  if(!e)return '';
  const g=cuG(e),ks=Object.keys(g).filter(k=>isFinite(g[k])),t=cuTier(e.p);
  const strong=ks.filter(k=>g[k]>=65).sort((a,b)=>g[b]-g[a]).slice(0,2),weak=ks.filter(k=>g[k]<50).sort((a,b)=>g[a]-g[b]).slice(0,2);
  let s=`The ${esc(c.nm)} is ${t>=3?'':'considered '}${esc(CU_TIERS[t].toLowerCase())}`;
  s+=strong.length?`, on the strength of ${esc(list(strong.map(k=>CU_PF[k])))}`:'';
  s+=weak.length?`${strong.length?'; ':' due to '}${strong.length?esc(list(weak.map(k=>CU_PFW[k])))+(weak.length>1?' hold it back':' holds it back'):esc(list(weak.map(k=>CU_PFW[k])))}`:'';
  s+='.';
  if(e.pt!=null&&e.pt>e.p+0.5)s+=` Confidence is building: its rating is rising towards ${Math.round(e.pt)}.`;
  else if(e.pt!=null&&e.pt<e.p-0.5)s+=` Confidence is easing: its rating is drifting towards ${Math.round(e.pt)}.`;
  if(!e.npc&&e.cap<100&&e.pt>=e.cap-0.05)s+=` As a young currency it has no long track record yet, so its prestige can rise no higher than ${Math.round(e.cap)} for now; the limit lifts as ${esc(n?n.name:'the nation')} reaches 180 days.`;
  return s;
}
/* prestige against nominal value: a high rate is not high trust */
function cuVersus(a,b,ea,eb){
  if(!ea||!eb)return '';const r=cuRate(ea.v,eb.v);if(!r)return '';
  if(r>1.5&&ea.p<eb.p-3)return `Despite its high nominal exchange value, the ${esc(a.nm)} remains less trusted than the ${esc(b.nm)}.`;
  if(r<0.67&&ea.p>eb.p+3)return `Although one ${esc(a.nm)} buys only ${esc(cuFig(r,a.nf))} ${esc(b.cd)}, the ${esc(a.nm)} is the more trusted currency.`;
  if(Math.abs(ea.p-eb.p)<=3)return `The two currencies are about equally trusted.`;
  return `The ${esc(ea.p>eb.p?a.nm:b.nm)} is the more trusted of the two.`;
}

/* ── art: banknotes and coins, drawn from the nation's own flag, arms and colours ── */
let cuSeq=0;
const CU_WORDS={1:'One',2:'Two',5:'Five',10:'Ten',20:'Twenty',50:'Fifty',100:'One Hundred',200:'Two Hundred',500:'Five Hundred',1000:'One Thousand'};
function cuNest(svg,x,y,w,h){return String(svg).replace(/^<svg\b([^>]*)>/,(m,a)=>'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'+a.replace(/\s(class|role|aria-label|aria-hidden)="[^"]*"/g,'')+' aria-hidden="true">');}
function cuLum(h){const c=cuHex(h)||'#808080',v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(u=>u<=0.03928?u/12.92:Math.pow((u+0.055)/1.055,2.4));return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];}
function cuMix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt((cuHex(h)||'#808080').slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function cuArmsOf(n){try{const c=cz(n);return c.a||czDefaultArms(n);}catch(e){return null;}}
function cuPattern(pat,id,ink,n){
  const P=(w,h,b)=>`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${b}</pattern>`;
  switch(pat){
    case 'waves':return P(24,8,`<path d="M0 4 Q6 0 12 4 T24 4" fill="none" stroke="${ink}" stroke-width=".5"/>`);
    case 'lattice':return P(12,12,`<path d="M0 6 6 0 12 6 6 12Z" fill="none" stroke="${ink}" stroke-width=".45"/>`);
    case 'laurel':return P(18,12,`<path d="M3 9 Q9 1 15 9 M6 7 q-2-3 1-4 M10 4.5 q0-3 3-2.5 M12 7 q2-3 3-1" fill="none" stroke="${ink}" stroke-width=".5"/>`);
    case 'moire':{let b='';for(let i=1;i<=26;i++)b+=`<circle cx="120" cy="70" r="${i*7}" fill="none" stroke="${ink}" stroke-width=".35"/><circle cx="205" cy="92" r="${i*7}" fill="none" stroke="${ink}" stroke-width=".35"/>`;return `<g id="${id}">${b}</g>`;}
    case 'basket':return P(16,16,`<path d="M1 4h6M1 6h6M9 12h6M9 14h6M4 9v6M6 9v6M12 1v6M14 1v6" stroke="${ink}" stroke-width=".55"/>`);
    case 'mosaic':return P(14,14,`<path d="M1 1h5v5H1zM8 1h5v5H8zM1 8h5v5H1zM8 8h5v5H8z" fill="none" stroke="${ink}" stroke-width=".45" transform="rotate(8 7 7)"/>`);
    case 'stars':{const r=rng(hash(String(n.name||'')+':cu-stars'));let b='';for(let i=0;i<70;i++){const x=(r()*320).toFixed(1),y=(r()*160).toFixed(1),k=(0.8+r()*1.8).toFixed(2);b+=`<path d="M${x} ${y}m0 -${k*2}l${k*.5} ${k*1.5} ${k*1.5} ${k*.5} -${k*1.5} ${k*.5} -${k*.5} ${k*1.5} -${k*.5} -${k*1.5} -${k*1.5} -${k*.5} ${k*1.5} -${k*.5}z" fill="${ink}"/>`;}
      for(let i=0;i<12;i++)b+=`<line x1="${(r()*320).toFixed(1)}" y1="${(r()*160).toFixed(1)}" x2="${(r()*320).toFixed(1)}" y2="${(r()*160).toFixed(1)}" stroke="${ink}" stroke-width=".25" stroke-dasharray="1 2"/>`;return `<g id="${id}">${b}</g>`;}
    case 'filigree':return P(28,20,`<path d="M2 10c4-8 10-8 12 0s8 8 12 0M14 10c-2-4 0-7 3-6M14 10c2 4 0 7-3 6M2 10c-1 3 1 5 3 4M26 10c1-3-1-5-3-4" fill="none" stroke="${ink}" stroke-width=".5"/>`);
    case 'sunburst':{let b='';for(let i=0;i<48;i++)b+=`<line x1="160" y1="80" x2="${(160+300*Math.cos(i*Math.PI/24)).toFixed(1)}" y2="${(80+300*Math.sin(i*Math.PI/24)).toFixed(1)}" stroke="${ink}" stroke-width=".4"/>`;return `<g id="${id}">${b}</g>`;}
    /* the Central Bank Pack's: the fans of a 1930s banking hall along both edges, and scrolling acanthus leaves */
    case 'deco':{let b='';for(const [y,s] of [[160,-1],[0,1]])for(let x=y?0:40;x<=320;x+=80){
        for(const r of [14,24,34,44,54])b+=`<path d="M${x-r} ${y}A${r} ${r} 0 0 ${s<0?1:0} ${x+r} ${y}" fill="none" stroke="${ink}" stroke-width=".42"/>`;
        for(let k=1;k<12;k++){const a=k*Math.PI/12;b+=`<line x1="${x}" y1="${y}" x2="${cuR2(x+54*Math.cos(a))}" y2="${cuR2(y+s*54*Math.sin(a))}" stroke="${ink}" stroke-width=".3"/>`;}}
      return `<g id="${id}">${b}</g>`;}
    case 'acanthus':return P(40,24,`<path d="M0 12C6 2 14 2 20 12S34 22 40 12" fill="none" stroke="${ink}" stroke-width=".55"/><path d="M7 6q-1-5 4-5.5q-2 2.5 0 5M13 6q2-5 6-3.5q-3 .8-3.4 4.4M27 18q1 5-4 5.5q2-2.5 0-5M33 18q-2 5-6 3.5q3-.8 3.4-4.4M20 12c-2.5-1.5-1.5-4.5.8-4.2c1.6.3 1.6 2.4.2 2.6M20 12c2.5 1.5 1.5 4.5-.8 4.2c-1.6-.3-1.6-2.4-.2-2.6" fill="none" stroke="${ink}" stroke-width=".45"/>`);
    /* the Tulip Mania Pack's: rows of tulips, each row set half a step on from the last */
    case 'tulip':{const t=(x,y)=>`M${x-3.5} ${y-9}C${x-4} ${y-4} ${x-2} ${y-1} ${x} ${y-1}C${x+2} ${y-1} ${x+4} ${y-4} ${x+3.5} ${y-9}L${x+1.6} ${y-6.5}L${x} ${y-10}L${x-1.6} ${y-6.5}ZM${x} ${y-1}V${y+5}M${x} ${y+3}Q${x-3} ${y} ${x-4.5} ${y+1}M${x} ${y+2}Q${x+3} ${y-1} ${x+4.5} ${y}`;
      return P(28,32,`<path d="${t(7,12)}${t(21,28)}" fill="none" stroke="${ink}" stroke-width=".5"/>`);}
    /* the African Kingdoms Pack's: lines of a Timbuktu manuscript (flowing script, a dot here and there, a lozenge in the
       margin), and rows of cowrie shells, the old money of the Niger, each with its toothed slit */
    case 'manuscript':{const w=(y,o)=>`M${2+o} ${y}q2 -3 4 0t4 0t4 0t4 0M${22+o} ${y}q1.5 -2.5 3 0t3 0t3 0`;
      return P(48,28,`<path d="${w(6,0)}${w(14,4)}${w(22,0)}" fill="none" stroke="${ink}" stroke-width=".45"/><circle cx="44" cy="4" r=".55" fill="${ink}"/><circle cx="19" cy="18" r=".55" fill="${ink}"/><path d="M40 14l3 -3l3 3l-3 3Z" fill="none" stroke="${ink}" stroke-width=".4"/>`);}
    case 'cowrie':{const c=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4.2" ry="6" fill="none" stroke="${ink}" stroke-width=".5"/><path d="M${x} ${y-4.6}Q${x+.8} ${y} ${x} ${y+4.6}" fill="none" stroke="${ink}" stroke-width=".4"/><path d="M${x-.4} ${y-3}h-1M${x-.2} ${y-1}h-1.2M${x-.2} ${y+1}h-1.2M${x-.4} ${y+3}h-1M${x+.6} ${y-2}h1M${x+.7} ${y}h1.2M${x+.6} ${y+2}h1" stroke="${ink}" stroke-width=".3"/>`;
      return P(24,28,c(6,7)+c(18,21));}
    /* the Mayan Pack's: numbers as the old Maya wrote them, in carved blocks (a dot is one, a bar five, a shell nought) */
    case 'numerals':{const L=(d,w)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
      const blk=(bx,by,v)=>{let b=`<rect x="${bx}" y="${by}" width="16" height="16" rx="3.6" fill="none" stroke="${ink}" stroke-width=".5"/><rect x="${bx+1.3}" y="${by+1.3}" width="13.4" height="13.4" rx="2.6" fill="none" stroke="${ink}" stroke-width=".25"/>`;
        if(!v)return b+L(`M${bx+3.4} ${by+8.6}Q${bx+8} ${by+3.6} ${bx+12.6} ${by+8.6}Q${bx+8} ${by+12.4} ${bx+3.4} ${by+8.6}ZM${bx+5.2} ${by+8.4}Q${bx+8} ${by+6.4} ${bx+10.8} ${by+8.4}M${bx+6.2} ${by+10}Q${bx+8} ${by+8.8} ${bx+9.8} ${by+10}`,.45);
        const bars=Math.floor(v/5),dots=v%5;let y=by+12.2;
        for(let i=0;i<bars;i++){b+=`<rect x="${bx+3}" y="${cuR2(y-1.5)}" width="10" height="1.5" rx=".6" fill="none" stroke="${ink}" stroke-width=".45"/>`;y-=2.7;}
        for(let i=0;i<dots;i++)b+=`<circle cx="${cuR2(bx+8+(i-(dots-1)/2)*2.5)}" cy="${cuR2(y-.6)}" r=".85" fill="${ink}"/>`;return b;};
      return P(40,40,blk(2,2,7)+blk(22,2,13)+blk(2,22,0)+blk(22,22,19));}
    /* the nation's own: curves from its seed (cuGuilloche) */
    case 'seeded':return `<g id="${id}">${cuGuilloche(String(n.seed||n.name||''),160,80,150,ink,4,.35)}</g>`;
    case 'banner':{try{const p=cz(n).p;if(p&&p!=='p-plain')return `<g id="${id}" transform="scale(.32 .5)" fill="none" stroke="${ink}" stroke-width="1.2">${czPatSVG(p,hash(n.name||'')%9973,1).replace(/<svg\b[^>]*>|<\/svg>/g,'')}</g>`;}catch(e){}}
    /* falls through: a banner with no pattern gets the rosette */
    default:{let b='';for(let i=0;i<30;i++)b+=`<ellipse cx="160" cy="80" rx="118" ry="38" transform="rotate(${i*6} 160 80)" fill="none" stroke="${ink}" stroke-width=".35"/>`;for(let i=0;i<24;i++)b+=`<ellipse cx="160" cy="80" rx="54" ry="20" transform="rotate(${i*7.5} 160 80)" fill="none" stroke="${ink}" stroke-width=".35"/>`;return `<g id="${id}">${b}</g>`;}
  }
}
/* ── the engraver ──
   A note's pictures are printed as engravings: fine lines in one dark ink over a pale ground, thinning out toward
   the light, so a portrait, an animal, a skyline or a map all print alike and in the note's own colours. */
const cuR2=v=>Math.round(v*100)/100;
/* parallel lines at an angle: gap and weight in the units of the space they fill */
function cuHatch(id,ink,ang,gap,w){return `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${ang})"><rect width="${gap}" height="${cuR2(w)}" fill="${ink}"/></pattern>`;}
/* white shapes (mask) printed as an engraving in the box b: a tint, then lines that fade toward the lit side
   (o.lit 'l' or 'r'); o.cross lays a second set across them, for hair and deep shadow */
function cuEngrave(id,mask,ink,b,o){
  o=o||{};const R=`x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"`,ang=o.ang==null?-32:o.ang,gap=o.gap||1.1,w=o.w||.4,l=o.lit==='l';
  return `<defs><mask id="${id}m" maskUnits="userSpaceOnUse" ${R}>${mask}</mask>${cuHatch(id+'a',ink,ang,gap,w)}${o.cross?cuHatch(id+'b',ink,ang+74,gap,w*.8):''}<linearGradient id="${id}l" x1="${l?1:0}" y1="0" x2="${l?0:1}" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${o.fade==null?.3:o.fade}"/></linearGradient><mask id="${id}f" maskUnits="userSpaceOnUse" ${R}><rect ${R} fill="url(#${id}l)"/></mask></defs>`
    +`<g mask="url(#${id}m)"><rect ${R} fill="${ink}" opacity="${o.tint==null?.14:o.tint}"/><g mask="url(#${id}f)"><rect ${R} fill="url(#${id}a)"/>${o.cross?`<rect ${R} fill="url(#${id}b)" opacity=".75"/>`:''}</g></g>`;
}
/* a person in profile, engraved: the Government page's medallion bust for the same seed, so the leader on the
   note is the one in the cabinet. (cx, top) is where the crown of the head goes; m -1 turns it to face left */
function cuBustArt(id,seed,ink,cx,top,s,m,old){
  const b=cvBust(seed),x=b.x.replace(/class="l"/g,`fill="none" stroke="${ink}" stroke-linecap="round"`).replace(/class="f"/g,`fill="${ink}" fill-opacity=".45"`);
  return `<g transform="translate(${cuR2(cx)} ${cuR2(top)}) scale(${cuR2(m*s)} ${cuR2(s)}) translate(-48 -21)">`
    +cuEngrave(id+'b',`<path d="${b.d}" fill="#fff"/>`,ink,[0,0,100,104],{ang:-28,gap:1.2,w:.46,lit:'r',fade:.22,tint:.12})
    +cuEngrave(id+'h',`<path d="${b.h}" fill="#fff"/>`,ink,[0,0,100,104],old?{ang:58,gap:1.8,w:.34,tint:.04,lit:'r',fade:.5}:{ang:58,gap:1,w:.5,tint:.3,cross:1,lit:'r',fade:.55})
    +`<path d="${b.d}" fill="none" stroke="${ink}" stroke-width=".7" stroke-opacity=".9" stroke-linejoin="round"/>${x}</g>`;
}
/* animals the arms have no charge for, as outlines in a 100 box facing right (cvSmooth rounds them off);
   x: details drawn in ink, e: the eye */
const CU_BEASTS={
  bird:{p:[[87,37],[78,33],[72,27],[64,27],[56,33],[46,42],[30,53],[14,62],[11,68],[17,69],[31,64],[42,65],[55,67],[67,60],[74,50],[78,41]],x:'M47 66l-3 8M56 67l1 7M12 75Q50 71 92 73',e:[73,33,1.3]},
  swan:{p:[[85,26],[77,20],[71,22],[69,30],[66,42],[61,52],[47,51],[31,53],[14,50],[20,61],[34,71],[62,71],[72,63],[71,53],[73,41],[76,31],[79,28]],x:'M8 76Q30 72 52 76T96 76M14 81Q38 78 60 81',e:[76,23,1.1]},
  otter:{p:[[93,57],[91,53],[86,50],[82,46.5],[79,48],[73,48],[62,45],[48,44],[36,46],[28,50],[20,54],[10,58],[2,63],[8,65],[20,62],[27,62],[29,68],[37,68],[38,62],[52,63],[62,63],[64,69],[72,69],[71,62],[78,61],[86,61],[91,60]],x:'M90 57.5l6-2M90 58.5l6 1M2 71H98',e:[85.5,52.5,1]},
  wolf:{p:[[93,41],[81,33],[77,22],[72,30],[64,36],[46,38],[28,40],[17,48],[7,60],[15,60],[25,51],[27,64],[28,82],[34,82],[37,63],[52,59],[61,61],[63,82],[69,82],[71,58],[75,50],[81,45]],x:'M4 85H96',e:[80,37,1.2]},
  bear:{p:[[91,49],[84,41],[78,34],[72,38],[60,30],[40,31],[22,38],[15,52],[17,76],[30,78],[33,63],[50,65],[59,63],[60,78],[74,78],[75,60],[80,56],[86,54]],x:'M4 81H96',e:[80,44,1.3]},
  horse:{p:[[95,33],[93,28],[87,20],[84.5,12],[81,18],[78,18],[73,22],[67,30],[61,36],[50,38],[38,38],[29,38],[24,40],[18,44],[13,54],[11,66],[15,67],[19,56],[23,48],[24,56],[27,66],[29,76],[27,87],[33,87],[34,76],[35,64],[42,60],[52,60],[59,60],[61,70],[60,87],[66,87],[66,72],[68,60],[70,52],[73,44],[77,38],[83,36],[89,38],[94,38]],x:'M78 21q-6 6-9 13M74 24q-5 6-8 11M2 89H98',e:[85,26,1]},
  lizard:{p:[[93,52],[85,47],[77,49],[60,47],[40,49],[22,53],[3,62],[22,60],[33,58],[31,68],[41,67],[44,58],[60,58],[64,68],[74,67],[73,57],[80,56],[87,56]],x:'M4 72H96',e:[86,50,1]},
  bull:{p:[[94,46],[91,38],[86,34],[80,33],[74,30],[66,27],[50,30],[34,31],[24,34],[20,38],[17,50],[15,62],[19,62],[21,50],[22,44],[23,58],[25,80],[32,80],[34,62],[48,64],[60,63],[62,80],[69,80],[70,62],[76,58],[82,54],[88,52],[93,50]],x:'M85 34.5q3-9 10-9.5M81 33q-5-7-1-13M2 83H98',e:[87,40,1.1]},
  whale:{p:[[92,51],[86,42],[72,37],[52,38],[36,44],[22,50],[11,38],[9,44],[15,52],[7,62],[13,63],[23,56],[42,63],[66,64],[83,61],[91,57]],x:'M60 60q2 9-8 13M4 70Q28 66 52 70T96 70',e:[80,50,1]}};
/* which picture a national animal gets: a charge of the arms (lion, eagle, owl, stag, fish, bee), one of the
   outlines above, or else its initial in a wreath */
const CU_BEAST_OF=[['owl','owl'],['eagle|hawk|falcon|kite|buzzard|condor|vulture|osprey|harrier|kestrel|griffon|merlin','eagle'],
  ['swan|duck|goose|geese|eider|teal|grebe|pelican|loon|merganser|shelduck|mallard','swan'],
  ['\\w*bird|robin|sparrow|finch|thrush|wren|swallow|martin|lark|dove|pigeon|crow|raven|rook|magpie|jay|parrot|macaw|kingfisher|woodpecker|turnstone|grouse|partridge|pheasant|quail|nightingale|starling|warbler|\\w*gull|tern|puffin|heron|egret|stork|crane|ibis|spoonbill|flamingo|peacock|ostrich|emu|kiwi|penguin|cuckoo|hoopoe|bustard|curlew|plover|sandpiper|oriole|canary|toucan|hornbill|sandgrouse','bird'],
  ['lion|lioness|tiger|leopard|lynx|panther|jaguar|cheetah|puma|cougar|cat|ocelot|caracal|serval|wildcat','lion'],['wolf|wolves|dog|fox|jackal|coyote|\\w*hound|hyena|dingo|husky|terrier','wolf'],
  ['bear|panda','bear'],['horse|pony|donkey|zebra|mule|stallion|mare|camel|llama|alpaca','horse'],['whale|dolphin|porpoise|orca|narwhal|manatee|dugong','whale'],
  ['\\w*fish|salmon|trout|carp|pike|cod|herring|eel|perch|sturgeon|tuna|marlin|shark|ray|seahorse|koi|mackerel|haddock|sardine','fish'],
  ['otter|weasel|stoat|ermine|mink|marten|sable|ferret|badger|wolverine|polecat|mongoose|meerkat|beaver|seal|walrus|hyrax|squirrel|hare|rabbit|hedgehog|mole|vole|mouse|mice|rat|hamster|marmot|lemming|raccoon|skunk|chipmunk','otter'],
  ['lizard|gecko|iguana|chameleon|crocodile|alligator|caiman|monitor|komodo|newt|salamander|frog|toad|tortoise|turtle|snake|serpent|viper|adder|python|cobra|skink','lizard'],
  ['bull|cow|cattle|ox|oxen|yak|bison|buffalo|goat|ibex|sheep|ram|chamois|aurochs|zebu','bull'],['stag|deer|elk|moose|reindeer|caribou|antelope|gazelle|oryx|impala|kudu|springbok|saiga','stag'],
  ['\\w*bee|wasp|beetle|butterfly|moth|dragonfly|cricket|grasshopper|ladybird|ladybug|ant','bee']].map(([w,k])=>[new RegExp('^(?:'+w+')(?:e?s)?$'),k]);
/* whole words only, the last first: a tiger shark is a shark and a woolly mammoth no moth */
function cuBeastKey(a){const ws=String(a||'').toLowerCase().split(/[^a-z]+/).filter(Boolean).reverse();for(const w of ws)for(const [re,k] of CU_BEAST_OF)if(re.test(w))return k;return 'beast';}
/* the national animal, engraved, its middle at (cx, cy) and sz across */
function cuBeastArt(id,animal,ink,paper,cx,cy,sz,m,flat){
  const k=cuBeastKey(animal),B=CU_BEASTS[k];let mask,det;
  if(B){const d=cvSmooth(B.p);mask=`<path d="${d}" fill="#fff"/>`;det=`<path d="${d}" fill="none" stroke="${ink}" stroke-width=".9" stroke-opacity=".85" stroke-linejoin="round"/><path d="${B.x}" fill="none" stroke="${ink}" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><circle cx="${B.e[0]}" cy="${B.e[1]}" r="${B.e[2]}" fill="${ink}"/>`;}
  /* an animal with no picture here: its initial, engraved, in a laurel wreath */
  else if(k==='beast'){const L=(String(animal||'').replace(/^the\s+/i,'').trim().charAt(0)||'A').toUpperCase();
    mask=`<text x="50" y="66" text-anchor="middle" font-family="${CU_F.d}" font-style="italic" font-weight="700" font-size="48" fill="#fff">${esc(L)}</text>`;
    /* the wreath round the initial: centred on the 100 box (its own middle is x 60), its line as fine as the
       engraving's. Called with no place or size it drew translate(60 undefined) across the letter, and the console's
       error failed the smoke test whenever a nation's animal had no picture (4 Dec 2026) */
    det=`<g transform="translate(-10 0)">${cuWreath(ink,50,1.9,.8)}</g>`;}
  else{mask=czCharge(k,'#fff','#fff',1);det=czCharge(k,'none',ink,1);}
  const s=sz/100,T=`<g transform="translate(${cuR2(cx)} ${cuR2(cy)}) scale(${cuR2(m*s)} ${cuR2(s)}) translate(-50 -50)">`;
  if(flat)return T+mask.replace(/#fff/g,ink)+(k==='beast'?det:'')+'</g>';
  return `${T}${cuEngrave(id,mask,ink,[0,0,100,100],{ang:-30,gap:1.7,w:.6,lit:'r',fade:.3,tint:.2})}${det}</g>`;
}
/* the capital's skyline, the same for the same name: houses and towers round one landmark, a dome or a spire,
   in a 100 × 80 box standing on y 78; w, the windows, are cut out of the engraving */
function cuSkyline(name){
  const r=rng(hash('cusky:'+name)),f=cuR2,mid=34+r()*28,dome=r()<.5;let x=3,d='',w='',lm=false;
  const win=(x0,y0,bw)=>{for(let y=y0+3;y<74;y+=5)for(let k=x0+1.6;k<x0+bw-2.2;k+=3.2)w+=`M${f(k)} ${f(y)}h1.3v2.2h-1.3Z`;};
  while(x<95){
    if(!lm&&x+12>mid){lm=true;const bw=15,t=30-r()*6;d+=`M${f(x)} 78V${f(t)}H${f(x+bw)}V78Z`;
      d+=dome?`M${f(x+1)} ${f(t)}A${f(bw/2-1)} ${f(bw/2-1)} 0 0 1 ${f(x+bw-1)} ${f(t)}ZM${f(x+bw/2-.7)} ${f(t-bw/2+1.5)}v-7h1.4v7Z`:`M${f(x+1)} ${f(t)}L${f(x+bw/2)} ${f(t-22)}L${f(x+bw-1)} ${f(t)}Z`;
      win(x,t,bw);x+=bw+1;continue;}
    const bw=Math.min(97-x,5+r()*8),top=78-(10+r()*20),k=r();
    d+=`M${f(x)} 78V${f(top)}H${f(x+bw)}V78Z`;
    if(k<.35)d+=`M${f(x-.4)} ${f(top)}L${f(x+bw/2)} ${f(top-bw*.5)}L${f(x+bw+.4)} ${f(top)}Z`;
    else if(k<.5)d+=`M${f(x+bw*.3)} ${f(top)}V${f(top-6)}H${f(x+bw*.7)}V${f(top)}Z`;
    win(x,top,bw);x+=bw+(r()<.3?1.2:.2);
  }
  return {d,w};
}
/* what the vignette shows on a note of value den: the Face Value edict decides the 50 once it has been answered
   (n.cuF), else the design's own choice; o.who is a past series' leader */
function cuSubject(n,c,den,o){
  if(o.who){const p=ptSnapNorm(o.who.p);return {k:'bust',seed:p?p.s:o.who.r?'ruler:'+o.who.r:'leader:'+(n.seed||n.name),look:p&&ptKeep(n,p.l),old:!!(p&&p.o),cap:[o.who.l||n.leader,o.who.r].filter(Boolean).join(' ')};}
  const ov=c.note.ov&&c.note.ov[den],f=den===50&&n.cuF?n.cuF.o:-1,por=ov&&cuHas(CU_POR,ov.por)?ov.por:c.note.por;
  const lead=()=>{const p=ptLead(n);return {k:'bust',seed:p.seed,look:p.look,old:p.old,cap:(n.leader||'Leader')+(n.ruler?' '+n.ruler:'')};};
  if(f===0)return lead();
  if(f===1)return {k:'bust',seed:'face:Marta Kovač',cap:'Dr Marta Kovač'};
  if(f===3)return {k:'bust',seed:'face:voice:'+(n.sport||n.name),cap:'The Voice of 1994'};
  if(f===2||f<0&&por==='animal')return {k:'beast',cap:'The '+(n.animal||'otter')};
  if(por==='capital')return {k:'city',cap:n.capital||''};
  const sc=cuScene(por);if(sc)return {k:'city',sk:sc,cap:CU_POR[por].replace(/^The /,'').replace(/^A /,'')};
  if(por==='arms'&&cuArmsOf(n))return {k:'arms',cap:'The arms of '+(n.name||'')};
  return lead();
}
/* text that would run wider than max is squeezed to fit (k: the typeface's width per point and letter) */
const cuFit=(s,size,k,max)=>[...String(s)].length*size*k>max?` textLength="${max}" lengthAdjust="spacingAndGlyphs"`:'';
/* the leader's signature and the Finance Minister's, as on any note worth having */
function cuSigs(n,o,cx,y,ink){
  const who=o.who,lead=who?(who.r||who.l||n.leader):(n.ruler||n.leader||'Leader'),title=(who?who.l:n.leader)||'Leader';
  let fin='';if(!who&&!n.npc)try{const m=cabOf(n).fin;if(m&&m.nm)fin=m.nm;}catch(e){}
  const one=(nm,t,x)=>{const s=String(nm).slice(0,30),T=String(t).toUpperCase().slice(0,32);
    return `<text x="${x}" y="${y}" text-anchor="middle" font-family="${CU_F.s}" font-size="9.5" fill="${ink}" transform="rotate(-5 ${x} ${y})"${cuFit(s,9.5,.4,40)}>${esc(s)}</text><path d="M${x-19} ${y+2.6}h38" stroke="${ink}" stroke-width=".3" opacity=".6"/><text x="${x}" y="${y+6.8}" text-anchor="middle" font-family="${CU_F.t}" font-size="3.1" letter-spacing=".35" fill="${ink}" opacity=".85"${cuFit(T,3.1,.82,40)}>${esc(T)}</text>`;};
  /* the designer may sign with other ministers too (note.sg: up to two portfolios beside the leader) */
  const sg=Array.isArray(o.sg)?o.sg:null;
  if(sg&&!who&&!n.npc){const P=[[lead,title]];try{const C=cabOf(n);for(const k of sg){const m=C[k],t=(PORTFOLIOS.find(p=>p[0]===k)||[])[2];if(m&&m.nm&&t)P.push([m.nm,t]);}}catch(e){}
    const w=P.length===3?36:46;return P.map((q,i)=>{const x=cx+(i-(P.length-1)/2)*w,g=one(q[0],q[1],x);return P.length===3?`<g transform="translate(${x} ${y}) scale(.74) translate(${-x} ${-y})">${g}</g>`:g;}).join('');}
  return fin?one(lead,title,cx-23)+one(fin,'Minister of Finance',cx+23):one(lead,title,cx);
}
/* the serial number: two letters in red, then digits that grow, as on notes that are hard to copy */
function cuSerial(n,den,x,y,anchor,ink,red,N){N=N||{};
  const L=N.pre||String.fromCharCode(65+hash(n.name+':s1')%26)+String.fromCharCode(65+hash(n.name+':s2:'+den)%26),D=String(1000000+hash(n.name+':'+den)%8999999);
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${CU_F.m}" font-weight="500" fill="${ink}"><tspan fill="${red}" font-size="5.6">${L} </tspan>${[...D].map((ch,i)=>`<tspan font-size="${N.ser==='plain'?5:cuR2(4.4+i*.5)}">${ch}</tspan>`).join('')}</text>`;
}
/* the inner border, written in microtext: the bank's name, over and over, too small to copy */
function cuMicro(id,txt,ink,V){
  const s=Array(Math.ceil(900/(txt.length*1.7+4))).fill(txt).join(' · ');
  return `<path id="${id}" d="${V?'M14 11H146A3 3 0 0 1 149 14V306A3 3 0 0 1 146 309H14A3 3 0 0 1 11 306V14A3 3 0 0 1 14 11Z':'M14 11H306A3 3 0 0 1 309 14V146A3 3 0 0 1 306 149H14A3 3 0 0 1 11 146V14A3 3 0 0 1 14 11Z'}" fill="none"/><text font-family="${CU_F.t}" font-size="2.2" letter-spacing=".15" fill="${ink}" opacity=".7" dy=".75"><textPath href="#${id}">${esc(s)}</textPath></text>`;
}
/* a guilloche rosette, the medallion that carries the emblem */
function cuRosette(cx,cy,r,ink,k){
  let b='';for(let i=0;i<k;i++)b+=`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${cuR2(r*.4)}" transform="rotate(${cuR2(i*180/k)} ${cx} ${cy})"/>`;
  return `<g fill="none" stroke="${ink}" stroke-width=".26" opacity=".7">${b}<circle cx="${cx}" cy="${cy}" r="${r+1.6}" stroke-width=".5"/><circle cx="${cx}" cy="${cy}" r="${r+2.8}" stroke-dasharray=".6 .9"/></g>`;
}
/* the flag, printed in the note's inks (a duotone: dark for dark parts, paper for pale ones) on a foil patch */
function cuFlagPatch(id,n,x,y,w,h,dk,lt,edge){
  const ch=(hx,i)=>(parseInt(hx.slice(1+i*2,3+i*2),16)/255).toFixed(3),fn=i=>`tableValues="${ch(dk,i)} ${ch(lt,i)}"`;
  return `<defs><filter id="${id}d" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" ${fn(0)}/><feFuncG type="table" ${fn(1)}/><feFuncB type="table" ${fn(2)}/></feComponentTransfer></filter><clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4"/></clipPath><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff" stop-opacity=".4"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
    +`<g clip-path="url(#${id}c)"><g filter="url(#${id}d)">${cuNest(flagSVG(n.flag,''),x,y,w,h)}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}s)"/></g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="none" stroke="${edge}" stroke-width=".9"/>`;
}
/* ── the note design system ──
   Every note is built from the same parts: tokens (inks, paper, type) from the era and the series, a layout that
   places the parts, and named layers, each drawn by a piece of the kit (CU_KIT) that coins and other prints reuse. */
const CU_TYPE={
  classic:{t:'Cinzel,Georgia,serif',d:'Bodoni Moda,Georgia,serif',s:'Great Vibes,cursive',m:'IBM Plex Mono,monospace'},
  antique:{t:'Bodoni Moda,Georgia,serif',d:'Bodoni Moda,Georgia,serif',s:'Great Vibes,cursive',m:'Georgia,serif'},
  deco:{t:'Cinzel,Georgia,serif',d:'Cinzel,Georgia,serif',s:'Great Vibes,cursive',m:'IBM Plex Mono,monospace'},
  polymer:{t:'Inter,Segoe UI,Arial,sans-serif',d:'Inter,Segoe UI,Arial,sans-serif',s:'Great Vibes,cursive',m:'IBM Plex Mono,monospace'},
  future:{t:'IBM Plex Mono,monospace',d:'IBM Plex Mono,monospace',s:'IBM Plex Mono,monospace',m:'IBM Plex Mono,monospace'}};
let CU_F=CU_TYPE.classic;
/* the other typeface pairs of each era a designer may pick (note.tp 1 or 2; 0 is the era's own) */
const CU_PAIRS={classic:[null,{t:'Bodoni Moda,Georgia,serif',d:'Bodoni Moda,Georgia,serif'},{t:'Cinzel,Georgia,serif',d:'Cinzel,Georgia,serif'}],
  antique:[null,{t:'Cinzel,Georgia,serif',d:'Bodoni Moda,Georgia,serif'},{t:'Georgia,serif',d:'Georgia,serif'}],
  deco:[null,{t:'Cinzel,Georgia,serif',d:'Inter,Segoe UI,Arial,sans-serif'},{t:'Inter,Segoe UI,Arial,sans-serif',d:'Cinzel,Georgia,serif'}],
  polymer:[null,{t:'Inter,Segoe UI,Arial,sans-serif',d:'Bodoni Moda,Georgia,serif'},{t:'IBM Plex Mono,monospace',d:'Inter,Segoe UI,Arial,sans-serif'}],
  future:[null,{t:'Inter,Segoe UI,Arial,sans-serif',d:'IBM Plex Mono,monospace'},{t:'IBM Plex Mono,monospace',d:'Inter,Segoe UI,Arial,sans-serif'}]};
const cuFonts=(era,tp)=>{const b=CU_TYPE[era]||CU_TYPE.classic,x=CU_PAIRS[era]&&CU_PAIRS[era][tp];return x?Object.assign({},b,x):b;};
const cuPairName=f=>f.t.split(',')[0]+' + '+f.d.split(',')[0];
/* which eras a nation has opened: Engraved and Antique from the start, Art Deco with three cities, Polymer with six
   (or a fortnight old), Futurist once it holds the Moon */
const CU_ERA_HOW={deco:'Found three cities.',polymer:'Found six cities, or keep the nation two weeks.',future:'Reach the Moon.'};
function cuEraOpen(n,e){n=n||{};const nc=Array.isArray(n.cities)?n.cities.length:0;
  if(e==='deco')return nc>=3;if(e==='polymer')return nc>=6||(n.founded>0&&Date.now()-n.founded>14*DAY);if(e==='future')return !!(n.sp&&n.sp.moon);return cuHas(CU_ERAS,e);}
const cuEraOf=(n,e)=>cuHas(CU_ERAS,e)&&cuEraOpen(n,e)?e:'classic';
/* the tokens of one note: its era, layout, inks and type, the ground kept legible (cuLegible) */
function cuTok(n,c,den,base){
  const N=c.note,era=cuEraOf(n,N.era),lay=cuHas(CU_LAYS,N.lay)?N.lay:'classic';
  let c1=cuDenInk(cuHex(N.c1)||'#1D6A5C',den,base),c2=cuDenInk(cuHex(N.c2)||'#6A3DB3',den,base);
  /* a value the designer coloured on its own keeps its own colours */
  const ov=N.ov&&N.ov[den];if(ov){if(cuHex(ov.c1))c1=ov.c1;if(cuHex(ov.c2))c2=ov.c2;}
  if(era==='antique'){c1=cuMix(c1,'#C8A26A',.38);c2=cuMix(c2,'#5A3A22',.35);}
  if(era==='future'){c1=cuMix(c1,'#0A1024',.5);c2=cuMix(c2,'#39E6FF',.35);}
  const G=cuLegible(c1);c1=G.c1;const dark=G.dark,ink=G.ink,soft=dark?'rgba(246,241,226,.55)':'rgba(22,32,30,.5)';
  let rule=dark?cuMix(c2,'#FFFFFF',.2):cuMix(c2,'#000000',.15);if(era==='deco')rule='#C9961A';if(era==='future')rule='#39E6FF';
  return {era,lay,c1,c2,dark,ink,soft,vc:cuMix(c1,'#FFFFFF',era==='antique'?.7:.82),pin:cuMix(c1,'#0B1312',dark?.42:.64),rule,red:dark?'#FF9C8F':'#B3261E',F:cuFonts(era,N.tp),moved:G.moved};
}
/* a guilloché drawn from the nation's own seed: hypotrochoid curves, the same for the same nation and nobody else's */
function cuGuilloche(seed,cx,cy,R,ink,k,w,sy){sy=sy||.5;
  const r=rng(hash('cug:'+seed)),out=[];k=k||3;
  for(let j=0;j<k;j++){const q=5+Math.floor(r()*9),p=2+Math.floor(r()*(q-3)),rr=R*p/q,d=rr*(.55+r()*.7),N=Math.min(900,q*60);let a='';
    for(let i=0;i<=N;i++){const t=i/N*2*Math.PI*p,x=cx+(R-rr)*Math.cos(t)+d*Math.cos((R-rr)/rr*t),y=cy+((R-rr)*Math.sin(t)-d*Math.sin((R-rr)/rr*t))*sy;a+=(i?'L':'M')+cuR2(x)+' '+cuR2(y);}
    out.push(`<path d="${a}" fill="none" stroke="${ink}" stroke-width="${w||.3}" opacity="${cuR2(.9-j*.2)}"/>`);R*=.72;}
  return out.join('');
}
/* the designer's own guilloché (note.gp): petals, depth, lines and weight, turned a little by the nation's seed */
function cuGuillocheP(seed,cx,cy,R,ink,g){
  const pt=Math.round(+g[0])||7,dp=+g[1]||.6,ln=Math.round(+g[2])||3,wt=+g[3]||.3,ph=(hash('cug:'+seed)%628)/100;let out='';
  for(let j=0;j<ln;j++){const Rj=R*(1-j*.09),rr=Rj/pt,d=dp*(Rj-rr),a0=ph+j*2*Math.PI/pt/ln,N=Math.min(1400,pt*90);let a='';
    for(let i=0;i<=N;i++){const t=i/N*2*Math.PI,x=cx+(Rj-rr)*Math.cos(t+a0)+d*Math.cos((pt-1)*t-a0*(pt-1)),y=cy+((Rj-rr)*Math.sin(t+a0)-d*Math.sin((pt-1)*t-a0*(pt-1)))*.5;a+=(i?'L':'M')+cuR2(x)+' '+cuR2(y);}
    out+=`<path d="${a}" fill="none" stroke="${ink}" stroke-width="${wt}" opacity="${cuR2(.9-j*.08)}"/>`;}
  return out;
}
/* a corner ornament (note.ros) */
function cuCorner(k,x,y,r,ink,lite){
  if(k==='star')return `<path d="${czStarPts(x,y,8,r,r*.42,-90)}" fill="none" stroke="${ink}" stroke-width=".5" opacity=".8"/><circle cx="${x}" cy="${y}" r="${cuR2(r*.25)}" fill="${ink}" opacity=".6"/>`;
  if(k==='compass')return `<g fill="none" stroke="${ink}" stroke-width=".45" opacity=".8"><circle cx="${x}" cy="${y}" r="${r}"/><path d="${czStarPts(x,y,4,r*.95,r*.22,-90)}"/><path d="${czStarPts(x,y,4,r*.6,r*.18,-45)}"/></g>`;
  if(k==='laurel'){let b='';for(let i=0;i<7;i++){const a=(200+i*20)*Math.PI/180,px=x+Math.cos(a)*r*.75,py=y+Math.sin(a)*r*.75;b+=`<ellipse cx="${cuR2(px)}" cy="${cuR2(py)}" rx="${cuR2(r*.3)}" ry="${cuR2(r*.12)}" transform="rotate(${cuR2(i*20+290)} ${cuR2(px)} ${cuR2(py)})"/><ellipse cx="${cuR2(2*x-px)}" cy="${cuR2(py)}" rx="${cuR2(r*.3)}" ry="${cuR2(r*.12)}" transform="rotate(${cuR2(-(i*20+290))} ${cuR2(2*x-px)} ${cuR2(py)})"/>`;}return `<g fill="${ink}" opacity=".7">${b}</g>`;}
  if(k==='knot')return `<g fill="none" stroke="${ink}" stroke-width=".5" opacity=".8">${[[1,0],[0,1],[-1,0],[0,-1]].map(([a,b])=>`<circle cx="${cuR2(x+a*r*.42)}" cy="${cuR2(y+b*r*.42)}" r="${cuR2(r*.5)}"/>`).join('')}</g>`;
  return cuRosette(x,y,r,ink,lite?6:12);
}
/* a border band (note.bd) round the note's edge, k repeats along the long side, w thick */
function cuBand(kind,k,w,ink,V){const W=V?160:320,H=V?320:160;
  const strip=len=>{const n=Math.max(2,Math.round(k*len/312)),st=len/n,A=1.3*w;let d='';
    if(kind==='plain')return `M0 ${-A}H${len}M0 ${A}H${len}`;
    if(kind==='wave'){for(let i=0;i<n;i++){const x=i*st;d+=(i?'':`M0 0`)+`Q${cuR2(x+st/4)} ${-A*1.6} ${cuR2(x+st/2)} 0T${cuR2(x+st)} 0`;}return d;}
    if(kind==='rope'){for(let i=0;i<n*2;i++){const x=i*st/2;d+=`M${cuR2(x)} ${A}L${cuR2(x+st*.45)} ${-A}`;}return d+`M0 ${A}H${len}M0 ${-A}H${len}`;}
    for(let i=0;i<n;i++){const x=i*st,u=st/4;d+=(i?'':`M0 ${A}`)+`H${cuR2(x+u)}V${-A}H${cuR2(x+3*u)}V${cuR2(A*.2)}H${cuR2(x+2*u)}V${A}H${cuR2(x+st)}`;}return d;};
  const sw=cuR2(.35*w+.15),t=strip(W-8),l=strip(H-8);
  return `<g fill="none" stroke="${ink}" stroke-width="${sw}" opacity=".8"><path d="${t}" transform="translate(4 4.2)"/><path d="${t}" transform="translate(4 ${H-4.2})"/><path d="${l}" transform="translate(4.2 4) rotate(90)"/><path d="${l}" transform="translate(${W-4.2} 4) rotate(90)"/></g>`;
}
/* engraved scenes for the vignette (note.por), drawn in a 100 × 80 box like the capital's skyline: d the shapes,
   w the pale details */
function cuScene(k){
  if(k==='harbour')return {d:'M0 64Q8 60 16 64T32 64T48 64T64 64T80 64T100 64V80H0ZM74 62L76 22H82L84 62ZM73 22H85L79 14ZM18 56H56L52 62H22ZM36 56V26L50 52ZM34 56V30L24 52Z',w:'M77.5 26H80.5V31H77.5ZM26 59a1 1 0 1 0 2 0a1 1 0 1 0-2 0M34 59a1 1 0 1 0 2 0a1 1 0 1 0-2 0M42 59a1 1 0 1 0 2 0a1 1 0 1 0-2 0'};
  if(k==='mountains')return {d:'M0 80V52L20 26L32 40L54 12L72 38L84 28L100 46V80ZM80 8a7 7 0 1 0 0.01 0Z',w:'M48 20L54 12L60 20L57 18L54 21L51 18ZM16 31L20 26L24 31L22 30L20 32L18 30ZM81 32L84 28L87 32L84 31Z'};
  if(k==='parliament')return {d:'M8 80V74H92V80ZM14 74V70H86V74ZM18 70V46H82V70ZM14 46L50 34L86 46ZM34 34A16 16 0 0 1 66 34ZM47 18H53V24H47ZM49.5 10H50.5V18H49.5Z',w:'M24 50H28V68H24ZM34 50H38V68H34ZM44 50H48V68H44ZM52 50H56V68H52ZM62 50H66V68H62ZM72 50H76V68H72Z'};
  if(k==='lighthouse')return {d:'M0 80V66Q18 58 38 64L62 62Q82 58 100 66V80ZM42 64L46 20H54L58 64ZM43 16H57V20H43ZM45 8H55V16H45ZM48 3H52L50 0Z',w:'M46.5 10H53.5V14H46.5ZM44.6 34H55.4L55.7 38H44.3ZM43.6 50H56.4L56.8 54H43.2Z'};
  if(k==='bird')return {d:'M8 50Q28 30 48 44Q58 18 92 14Q72 32 66 46Q80 50 94 62Q66 58 52 56Q40 68 20 62Q30 56 8 50ZM10 74Q50 66 90 74V76Q50 70 10 76Z',w:'M80 20a1.4 1.4 0 1 0 0.01 0'};
  /* the forgers' cat, in place of the leader (the edict “Funny Money”): a bust on a plinth, ears up, in a bow tie */
  if(k==='cat')return {d:'M14 80V75H86V80ZM30 75C30 56 38 46 50 46C62 46 70 56 70 75ZM32 31a18 16 0 1 0 36 0a18 16 0 1 0-36 0ZM34 25L36 5L48 17ZM52 17L64 5L66 25Z',
    w:'M38.5 19.5L39.6 10L45.6 16.6ZM54.4 16.6L60.4 10L61.5 19.5ZM40.5 29a3.6 2.6 0 1 0 7.2 0a3.6 2.6 0 1 0-7.2 0ZM52.3 29a3.6 2.6 0 1 0 7.2 0a3.6 2.6 0 1 0-7.2 0ZM48 35H52L50 37.6ZM27 36.6L41 37.4V38.2L27 38ZM28 41L41 39.6V40.4L28.4 42ZM73 36.6L59 37.4V38.2L73 38ZM72 41L59 39.6V40.4L71.6 42ZM42 50L50 53.6L58 50V58L50 54.4L42 58ZM48.6 52.6H51.4V55.4H48.6Z'};
  return null;
}
/* the shape of a clear window (note.win), centred on (x, y) */
function cuWinPath(k,x,y){
  if(k==='leaf')return `M${x} ${y-21}Q${x+17} ${y} ${x} ${y+21}Q${x-17} ${y} ${x} ${y-21}Z`;
  if(k==='star')return czStarPts(x,y,5,21,9.5,-90);
  if(k==='drop')return `M${x} ${y-21}C${x+15} ${y-3} ${x+15} ${y+18} ${x} ${y+18}C${x-15} ${y+18} ${x-15} ${y-3} ${x} ${y-21}Z`;
  return `M${x-15} ${y}a15 19 0 1 0 30 0a15 19 0 1 0-30 0Z`;
}
/* the mask that cuts the window out of the note, and its silver edge with the value in it */
function cuWinCut(id,k,x,y,W,H){return `<mask id="${id}k2" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><path d="${cuWinPath(k,x,y)}" fill="#000"/></mask>`;}
function cuWinEdge(k,x,y,denS){return `<path d="${cuWinPath(k,x,y)}" fill="rgba(200,220,230,.18)" stroke="#B9C6CF" stroke-width="1.1"/><text x="${x}" y="${y+3}" text-anchor="middle" font-family="${CU_F.d}" font-weight="700" font-size="${denS.length>3?7:9}" fill="#B9C6CF" opacity=".85">${denS}</text>`;}
/* the second portrait in the emblem's medallion (note.emb 'cameo', note.p2) */
function cuCameo(n,k,x,y,ink,paper){
  let a='';
  if(k==='animal')a=cuBeastArt('cuk'+(++cuSeq),n.animal,ink,paper,x,y+1,22,1,1);
  else if(k==='capital')a=`<g transform="translate(${x-11} ${y-9}) scale(.22)"><path d="${cuSkyline(n.capital||n.name||'').d}" fill="${ink}"/></g>`;
  else{let seed='leader:'+(n.seed||n.name),look=null,old=false;
    if(k==='fin'){let nm='';try{nm=(cabOf(n).fin||{}).nm||'';}catch(e){}seed='fin:'+nm;}else{try{const p=ptLead(n);seed=p.seed;look=p.look;old=p.old;}catch(e){}}
    a=`<g transform="translate(${x} ${y-10}) scale(.26) translate(-48 -21)">${ptSilhouette({seed,look,old},ink,'.9')}</g>`;}
  const cid='cuq'+(++cuSeq);return `<defs><clipPath id="${cid}"><circle cx="${x}" cy="${y}" r="11"/></clipPath></defs><circle cx="${x}" cy="${y}" r="11" fill="${paper}"/><g clip-path="url(#${cid})">${a}</g><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${ink}" stroke-width=".6"/>`;
}
/* value inks (note.ink) and layer effects (note.fx): their defs, and what a value's fill or a layer's filter is */
function cuFxDefs(id){return `<linearGradient id="${id}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E3A1"/><stop offset=".5" stop-color="#C9961A"/><stop offset="1" stop-color="#F2D27A"/></linearGradient><linearGradient id="${id}sv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F6F7"/><stop offset=".5" stop-color="#9AA6AD"/><stop offset="1" stop-color="#E3E8EA"/></linearGradient>
<filter id="${id}fe" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="-.35" dy="-.35" stdDeviation=".15" flood-color="#fff" flood-opacity=".55"/><feDropShadow dx=".4" dy=".4" stdDeviation=".2" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="${id}fs" x="-5%" y="-5%" width="115%" height="120%"><feDropShadow dx=".9" dy="1.3" stdDeviation=".9" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="${id}ff" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="table" tableValues=".55 1"/><feFuncG type="table" tableValues=".4 .92"/><feFuncB type="table" tableValues=".12 .55"/></feComponentTransfer></filter>
${[['fv','.45 .96','.48 .97','.52 1'],['fb','.42 .86','.28 .62','.14 .36'],['fc','.5 .97','.24 .62','.14 .46']].map(([k,r,g,b])=>`<filter id="${id}${k}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer></filter>`).join('')}
<filter id="${id}fp" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="-.35" dy="-.35" stdDeviation=".15" flood-color="#000" flood-opacity=".45"/><feDropShadow dx=".35" dy=".35" stdDeviation=".15" flood-color="#fff" flood-opacity=".5"/></filter>
<filter id="${id}fh" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="2.4"/><feColorMatrix type="hueRotate" values="0"><animate attributeName="values" values="0;360" dur="9s" repeatCount="indefinite"/></feColorMatrix></filter>
<filter id="${id}fg" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="3" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 9 -6.3" result="sp"/><feComposite in="sp" in2="SourceAlpha" operator="in" result="s2"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter>
<filter id="${id}fn" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius=".6" result="d"/><feFlood flood-color="#39E6FF"/><feComposite in2="d" operator="in"/><feGaussianBlur stdDeviation="1.2" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="${id}ft" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="5" result="t"/><feColorMatrix in="t" type="matrix" values=".34 0 0 0 .68 0 .26 0 0 .7 0 0 .34 0 .66 0 0 0 0 1" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="w"/><feBlend in="SourceGraphic" in2="w" mode="multiply"/></filter>
<pattern id="${id}hp" width="1.8" height="1.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx=".9" cy=".9" r=".62" fill="#fff"/></pattern><mask id="${id}ht" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="320"><rect width="320" height="320" fill="url(#${id}hp)"/></mask>
<linearGradient id="${id}ir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6C7DF"/><stop offset=".3" stop-color="#C7F2E3"/><stop offset=".6" stop-color="#D9C9F6"/><stop offset="1" stop-color="#F6E7B8"/></linearGradient>
<radialGradient id="${id}pl" cx=".3" cy=".25" r=".9"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset=".35" stop-color="#F7DDEB" stop-opacity=".6"/><stop offset=".65" stop-color="#D8F2EC" stop-opacity=".5"/><stop offset="1" stop-color="#E4DCF7" stop-opacity=".6"/></radialGradient>
<radialGradient id="${id}ag" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#5A3D1A" stop-opacity="0"/><stop offset="1" stop-color="#5A3D1A" stop-opacity=".7"/></radialGradient>
<filter id="${id}uvf" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .04 0 0 0 0 .16 0 0 0 0 .07 0 0 0 1 0"/></filter>`;}
/* the whole-note effects: the iridescent stripe (in the security layer), pearlescent paper, the UV picture, age */
function cuStripe(id,V,M){return V?`<rect x="0" y="118" width="160" height="10" fill="url(#${id}ir)" opacity=".6"/>`:`<rect x="${M(124)}" y="0" width="10" height="160" fill="url(#${id}ir)" opacity=".6"/>`;}
function cuUvMark(n,N,id,W,H,denS,F){const x=W/2,y=H/2;if(!N.uvp)return '';
  const b=N.uvp==='star'?`<path d="${czStarPts(x,y,5,H>W?40:36,H>W?16:14.5,-90)}" fill="#0A2A12"/>`:N.uvp==='value'?`<text x="${x}" y="${y+18}" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="${H>W?44:56}" fill="#0A2A12">${denS}</text>`:`<g filter="url(#${id}uvf)">${cuNest(czArmsSVG(cuArmsOf(n)),x-26,y-31,52,62)}</g>`;
  return `<g class="cu-uvm">${b}</g>`;}
function cuAge(id,N,W,H){const a=+N.age||0;if(!(a>0))return '';return `<rect width="${W}" height="${H}" fill="#B8924A" opacity="${cuR2(a*.38)}" style="mix-blend-mode:multiply"/><rect width="${W}" height="${H}" fill="url(#${id}ag)" opacity="${a}"/>`;}
const cuInkFill=(N,id,ink,shift,mini)=>mini?ink:N.ink==='gold'?`url(#${id}gd)`:N.ink==='silver'?`url(#${id}sv)`:N.ink==='shift'||(!N.ink&&shift)?`url(#${id}cs)`:ink;
const cuInkAttr=(N,id,mini)=>!mini&&N.ink==='raised'?` filter="url(#${id}fe)"`:'';
const CU_FXF={emboss:'fe',press:'fp',shadow:'fs',foil:'ff',silver:'fv',bronze:'fb',copper:'fc',holo:'fh',glitter:'fg',neon:'fn',tint:'ft'};
const cuFxAttr=(N,id,k)=>{const f=N.fx&&N.fx[k];if(!f)return '';if(f==='halftone')return ` mask="url(#${id}ht)"`;if(f==='uv')return ' class="cu-uvl"';if(f==='heat')return ' class="cu-heat"';return CU_FXF[f]?` filter="url(#${id}${CU_FXF[f]})"`:'';};
/* a commemorative overprint across the note (o.comm: the event) */
function cuComm(o,W,H,c2,ink,F){if(!o.comm)return '';const t=('Commemorative issue · '+o.comm.ev+(o.comm.y?' · '+o.comm.y:'')).toUpperCase().slice(0,70),V=H>W;
  return `<g transform="rotate(${V?-62:-8} ${W/2} ${H/2})"><rect x="${-W}" y="${H/2+(V?-8:14)}" width="${3*W}" height="12" fill="${c2}" opacity=".88"/><text x="${W/2}" y="${H/2+(V?.4:22.4)}" text-anchor="middle" font-family="${F.t}" font-size="5.4" letter-spacing="1.2" fill="${ink}">${esc(t)}</text></g>`;}
/* coloured fibres in the paper, seeded */
function cuFibres(seed,cols){const r=rng(hash('cuf:'+seed));let b='';for(let i=0;i<34;i++){const x=r()*320,y=r()*160,a=r()*6.283,l=2+r()*3.5;b+=`<path d="M${cuR2(x)} ${cuR2(y)}q${cuR2(Math.cos(a)*l/2+1)} ${cuR2(Math.sin(a)*l/2-1)} ${cuR2(Math.cos(a)*l)} ${cuR2(Math.sin(a)*l)}" stroke="${cols[i%cols.length]}" stroke-width=".35" fill="none" opacity=".55"/>`;}return `<g>${b}</g>`;}
/* raised marks a fingertip can read, by value (cuDenTier), in a column from (x, y) */
function cuTactile(den,x,y,ink){const T=cuDenTier(den);let b='';for(let i=0;i<T.k;i++){const cy=y+i*7.5;
  b+=T.sh==='dot'?`<circle cx="${x}" cy="${cy}" r="2"/>`:T.sh==='bar'?`<rect x="${x-3}" y="${cy-1.2}" width="6" height="2.4" rx="1"/>`:T.sh==='tri'?`<path d="M${x} ${cy-2.6}L${x+2.8} ${cy+2}H${x-2.8}Z"/>`:T.sh==='sq'?`<rect x="${x-2.2}" y="${cy-2.2}" width="4.4" height="4.4"/>`:T.sh==='dia'?`<path d="M${x} ${cy-3}L${x+3} ${cy}L${x} ${cy+3}L${x-3} ${cy}Z"/>`:`<path d="${czStarPts(x,cy,5,3.2,1.4,-90)}"/>`;}
  return `<g fill="none" stroke="${ink}" stroke-width=".7" opacity=".7">${b}</g>`;}
/* the see-through register: the left half of the symbol on the front, the right half on the back, whole only
   against the light */
function cuRegister(id,x,y,sy,ink,left,art){return `<g><clipPath id="${id}"><rect x="${left?x-7:x}" y="${y-7}" width="7" height="14"/></clipPath><g clip-path="url(#${id})">${art?`<g opacity=".8">${art}</g>`:`<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${ink}" stroke-width=".5" opacity=".8"/><text x="${x}" y="${y+2.2}" text-anchor="middle" font-family="${CU_F.d}" font-weight="700" font-size="6.4" fill="${ink}" opacity=".8">${esc(sy)}</text>`}</g></g>`;}
/* the see-through mark the designer chose (note.reg) */
function cuRegArt(n,N,x,y,ink){if(N.reg==='star')return `<path d="${czStarPts(x,y,5,5.4,2.2,-90)}" fill="${ink}"/>`;if(N.reg==='flag'){const e=n.flag&&n.flag.e&&n.flag.e!=='none'?n.flag.e:'star';return cuNest(flagSVG({p:'plain',c:['#0000','#0000','#0000'],e,ec:ink},''),x-7,y-5,14,10);}return '';}
/* any picture as an engraving: its dark parts become fine lines in the ink, its pale parts paper */
function cuEngraveAny(id,inner,ink,b,o){
  return `<defs><filter id="${id}L" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -.15 -.5 -.05 1 0"/></filter></defs>`
    +cuEngrave(id,`<g filter="url(#${id}L)">${inner}</g>`,ink,b,Object.assign({ang:-32,gap:1.1,w:.42,tint:.3,lit:'r',fade:.35},o||{}));}
/* the kit, one set of parts for every printed thing in the game */
const CU_KIT={guillocheP:cuGuillocheP,corner:cuCorner,band:cuBand,tok:cuTok,hatch:(...a)=>cuHatch(...a),engrave:(...a)=>cuEngrave(...a),engraveAny:cuEngraveAny,guilloche:cuGuilloche,fibres:cuFibres,tactile:cuTactile,register:cuRegister,rosette:(...a)=>cuRosette(...a),micro:(...a)=>cuMicro(...a),legible:cuLegible,tier:cuDenTier};
/* drawn notes are kept: the same nation, design and options draw the same note. At most 80 */
const CU_MEMO=new Map();
function cuMemoKey(n,c,o,back){let x='';try{x=JSON.stringify([ptLead(n),cuArmsOf(n),n.npc?0:(cabOf(n).fin||{}).nm]);}catch(e){}
  return JSON.stringify([back?1:0,n.scr||0,n.name,n.seed,n.leader,n.ruler,n.capital,n.animal,n.motto,n.flag,n.cuF,n.lt,n.founded,Array.isArray(n.cuS)?n.cuS.length:0,Array.isArray(n.cities)?n.cities.length:0,!!(n.sp&&n.sp.moon),n.npc,c,o])+x;}
function cuMemo(key,f){if(CU_MEMO.has(key)){const v=CU_MEMO.get(key);CU_MEMO.delete(key);CU_MEMO.set(key,v);return v;}const v=f();CU_MEMO.set(key,v);if(CU_MEMO.size>80)CU_MEMO.delete(CU_MEMO.keys().next().value);return v;}
function cuWith(n,c,f){const was=CU_F;CU_F=cuFonts(cuEraOf(n,c.note.era),c.note.tp);try{return f();}finally{CU_F=was;}}
function cuNoteSVG(n,c,o){o=o||{};const run=()=>cuWith(n,c,()=>(c.note.or==='v'&&!o.hz?cuNoteVSVG0:cuNoteSVG0)(n,c,o));return o.nocache?run():cuMemo(cuMemoKey(n,c,o,0),run);}
function cuNoteBackSVG(n,c,o){o=o||{};const L=cuLand(n);return cuMemo(cuMemoKey(n,c,o,1)+'|'+(L?L.cells+':'+L.rings.length+':'+L.cities.length:'-'),()=>cuWith(n,c,()=>(c.note.or==='v'&&!o.hz?cuNoteBackVSVG0:cuNoteBackSVG0)(n,c,o)));}
/* the front of a banknote: 320 × 160. o: cls and label; den, another note of the series (in its own colours);
   who, a past series' leader ({r name, l title, a and b its years}) with series, its number; lite, a small copy
   without the finest work (microtext, signatures, half the rosette); mini, a thumbnail (the designer's series),
   with plain silhouettes and no engraving, pattern or watermark, a fifth of the markup */
function cuNoteSVG0(n,c,o){
  o=o||{};const id='cun'+(++cuSeq),N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,den=CU_DENOMS.includes(o.den)?o.den:base,mini=!!o.mini,lite=mini||!!o.lite;
  const T=cuTok(n,c,den,base),{c1,c2,dark,ink,soft,vc,pin,rule,lay,era}=T,F=T.F;
  const flR=N.fl==='r',M=x=>flR?320-x:x,MW=(x,w)=>flR?320-x-w:x,S=a=>flR?(a==='start'?'end':'start'):a;
  const denS=den.toLocaleString('en-US'),name=String(n.name||''),code=c.cd,motto=c.mo||n.motto||'';
  /* a layer is drawn unless o.only names others (the admin design guide peels a note layer by layer) */
  const Y=(k,b)=>{if(o.only&&!o.only.includes(k))return '';const op=N.lop&&N.lop[k]!=null?+N.lop[k]:1;return op<=0?'':`<g data-layer="${k}"${op<1?` opacity="${op}"`:''}${mini?'':cuFxAttr(N,id,k)}>${b}</g>`;};
  /* a part the designer moved or resized in the Note Studio (note.pos): about its own centre */
  const PT=(k,cx,cy,b)=>{const q=N.pos&&N.pos[k];if(!q)return `<g data-part="${k}">${b}</g>`;return `<g data-part="${k}" transform="translate(${cuR2(cx+q[0])} ${cuR2(cy+q[1])}) scale(${q[2]}) translate(${cuR2(-cx)} ${cuR2(-cy)})">${b}</g>`;};
  const CS=x=>N.cs==='t'||N.cs==='s'?cuCapW(String(x).toLowerCase()):String(x).toUpperCase(),SC=N.cs==='s'?' font-variant="small-caps"':'',LS=+N.ls||0,VF=N.vf==='t'?F.t:N.vf==='m'?F.m:F.d;
  const pat=mini||lay==='minimal'?'':N.pat==='seeded'&&Array.isArray(N.gp)?`<g id="${id}p">${cuGuillocheP(String(n.seed||n.name||''),160,80,150,soft,N.gp)}</g>`:cuPattern(N.pat,id+'p',soft,n),pOp=lay==='ornate'?.75:.55,patUse=!pat?'':/^<pattern/.test(pat)?`<rect width="320" height="160" fill="url(#${id}p)" opacity="${pOp}"/>`:`<use href="#${id}p" opacity="${pOp+.05}"/>`;
  /* the vignette, facing into the note, and its ghost in the watermark window; Modern frames it square */
  const sub=cuSubject(n,c,den,o),px=M(251),py=72,rx=33,ry=41,m=flR?1:-1,wx=M(46),wy=113,sq=lay==='modern';
  const V=(dx,a)=>sq?`<rect x="${px-rx+dx}" y="${py-ry+dx}" width="${2*(rx-dx)}" height="${2*(ry-dx)}" rx="${Math.max(1,6-dx)}" ${a}/>`:`<ellipse cx="${px}" cy="${py}" rx="${rx-dx}" ry="${ry-dx}" ${a}/>`;
  let art='',ghost='';
  if(sub.k==='saint')[art,ghost]=vtPatron(id,[px,py,rx,ry],[wx,wy],vc,pin,m,mini);
  else if(mini){const sil=sub.k==='bust'?`<g transform="translate(${px} ${py-32}) scale(${.9*m} .9) translate(-48 -21)">${ptSilhouette(sub,pin,'.85')}</g>`
      :sub.k==='beast'?cuBeastArt(id+'v',n.animal,pin,vc,px,py-4,62,m,1):sub.k==='city'?`<g transform="translate(${px-33} ${py-30}) scale(.66)"><path d="${cuSkyline(n.capital||name).d}" fill="${pin}" opacity=".85"/></g>`:'';
    art=sil||(sub.sk?`<g transform="translate(${px-33} ${py-30}) scale(.66)"><path d="${sub.sk.d}" fill="${pin}" opacity=".85"/></g>`:cuNest(czArmsSVG(cuArmsOf(n)),px-21,py-27,42,50));}
  else if(sub.k==='bust'){art=cuBustArt(id+'v',sub.seed,pin,px,py-32,.9,m,sub.old,sub.look);ghost=`<g transform="translate(${wx} ${wy-17}) scale(${.48*m} .48) translate(-48 -21)">${ptSilhouette(sub,pin)}</g>`;}
  else if(sub.k==='beast'){art=cuBeastArt(id+'v',n.animal,pin,vc,px,py-4,62,m);ghost=`<g opacity=".9">${cuBeastArt(id+'w',n.animal,pin,vc,wx,wy,36,m)}</g>`;}
  else if(sub.k==='city'){const sk=sub.sk||cuSkyline(n.capital||name);
    art=`<g transform="translate(${px-33} ${py-30}) scale(.66)">${cuEngrave(id+'v',`<path d="${sk.d}" fill="#fff"/>`,pin,[0,0,100,80],{ang:-35,gap:1.6,w:.55,lit:flR?'l':'r',tint:.22})}<path d="${sk.d}" fill="none" stroke="${pin}" stroke-width=".7"/><path d="${sk.w}" fill="${vc}" opacity=".85"/><path d="M0 78.4H100" stroke="${pin}" stroke-width="1.1"/></g>`;
    ghost=`<g transform="translate(${wx-18} ${wy-17}) scale(.36)"><path d="${sk.d}" fill="${pin}"/></g>`;}
  else{const A=czArmsSVG(cuArmsOf(n));
    /* the arms print in colour on a polymer or futurist note, engraved in the note's ink on the others */
    art=era==='polymer'||era==='future'?cuNest(A,px-21,py-27,42,50):cuEngraveAny(id+'v',cuNest(A,px-21,py-27,42,50),pin,[px-rx,py-ry,2*rx,2*ry],{lit:flR?'l':'r'});ghost=cuNest(A,wx-11,wy-13,22,26);}
  /* the watermark the designer chose, if not the vignette's own subject */
  if(!mini&&N.wm==='none')ghost='';else if(!mini&&N.wm==='arms')ghost=cuNest(czArmsSVG(cuArmsOf(n)),wx-11,wy-13,22,26);else if(!mini&&N.wm==='cap')ghost=`<g transform="translate(${wx-18} ${wy-17}) scale(.36)"><path d="${cuSkyline(n.capital||name).d}" fill="${pin}"/></g>`;
  const cap=String(sub.cap||'').toUpperCase().slice(0,40);
  const vig=`<defs><clipPath id="${id}o">${V(0,'')}</clipPath>${cuHatch(id+'g',pin,0,1.5,.22)}</defs>
${V(0,`fill="${vc}" opacity=".94"`)}<g clip-path="url(#${id}o)">${mini||lay==='minimal'?'':`<rect x="${px-rx}" y="${py-ry}" width="${2*rx}" height="${2*ry}" fill="url(#${id}g)" opacity=".28"/>`}${art}</g>
${V(0,`fill="none" stroke="${rule}" stroke-width="1.4"`)}${V(2.4,`fill="none" stroke="${pin}" stroke-width=".35" stroke-dasharray=".7 1.1" opacity=".75"`)}
<path d="M${px-40} 106H${px+40}L${px+36} 111.5L${px+40} 117H${px-40}L${px-36} 111.5Z" fill="${vc}" stroke="${rule}" stroke-width=".6"/><text x="${px}" y="113" text-anchor="middle" font-family="${F.t}" font-size="4.2" letter-spacing=".5" fill="${pin}"${cuFit(cap,4.2,.82,66)}>${esc(cap)}</text>`;
  /* the middle: the bank, the currency, the motto; the rosette and its emblem; signatures; the value in words */
  const X=M(159),ey=78,arms=cuArmsOf(n),bank=CS('Bank of '+name).slice(0,34),words=CS(CU_WORDS[den]+' '+(den===1?c.nm:c.pl)).slice(0,44);
  let emb='';
  if(N.emb==='arms'&&arms)emb=cuNest(czArmsSVG(arms),X-8.5,ey-10.5,17,21);
  else if(N.emb==='flag'){const e=n.flag&&n.flag.e&&n.flag.e!=='none'?n.flag.e:'star';emb=`<circle cx="${X}" cy="${ey}" r="9" fill="${c2}"/>`+cuNest(flagSVG({p:'plain',c:[c2,c2,c2],e,ec:ink},''),X-11,ey-7.5,22,15);}
  else if(N.emb==='cameo')emb=cuCameo(n,N.p2||'leader',X,ey,pin,vc);
  else if(N.emb==='seal')emb=`<circle cx="${X}" cy="${ey}" r="9" fill="none" stroke="${ink}" stroke-width=".7"/><circle cx="${X}" cy="${ey}" r="7" fill="none" stroke="${ink}" stroke-width=".35" stroke-dasharray=".8 .9"/><text x="${X}" y="${ey+1.8}" text-anchor="middle" font-family="${F.t}" font-size="5" fill="${ink}">${esc(code)}</text>`;
  else emb=`<text x="${X}" y="${ey+5.5}" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="${den>=1000?10:den>=100?13:16}" fill="none" stroke="${ink}" stroke-width=".5">${denS}</text>`;
  const sNo=o.who?o.series:((Array.isArray(n.cuS)?n.cuS.length:0)+1),sAt=o.who?o.who.a:Math.max(typeof n.lt==='number'?n.lt:n.founded||0,+n.cuI||0),series=`SERIES ${roman(sNo||1)}${sAt>0?' · '+new Date(sAt).getUTCFullYear():''}`;
  const sx=MW(98,N.strip>1?9:7),sf=N.strip===2?`url(#${id}h)`:N.strip===3?`url(#${id}au)`:c2,strip=N.strip>4?cuThread(N.strip,n,id,MW(95.5,13),13,160,mini):N.strip&&N.strip!==4?`<g><rect x="${sx}" y="0" width="${N.strip>1?9:7}" height="160" fill="${sf}" opacity="${N.strip>1?.92:.6}"/><rect x="${sx}" y="0" width="${N.strip>1?9:7}" height="160" fill="url(#${id}s)"/></g>`:'';
  const foil=N.strip===3?'#C9961A':N.strip===2||N.strip===5?'#A6D8F4':N.strip===6?'#E3B34A':N.strip===4?'#B9C6CF':rule;
  const flag=!(N.fl==='l'||flR)||lay==='minimal'?'':mini?`<rect x="${MW(20,52)}" y="46" width="52" height="34" rx="2.4" fill="${vc}" opacity=".75" stroke="${foil}" stroke-width=".9"/>`:cuFlagPatch(id+'f',n,MW(20,52),46,52,34,cuMix(c1,'#0B1312',.55),cuMix(c1,'#FFFFFF',.86),foil);
  const wm=mini||N.win?'':`<defs><radialGradient id="${id}w"><stop offset=".55" stop-color="${vc}" stop-opacity=".38"/><stop offset="1" stop-color="${vc}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${wx}" cy="${wy}" rx="23" ry="26" fill="url(#${id}w)"/><g opacity=".16">${ghost}</g>`;
  const label=o.label||`A ${denS} ${c.nm} banknote of ${name}${sub.cap?', showing '+sub.cap:''}`;
  const win=N.strip===4,wX=MW(90,22);
  /* security: fibres in the paper, the marks a fingertip reads, the see-through register, and on Polymer and
     Futurist notes (or a holographic or gold strip) a value that shifts colour */
  const shift=era==='polymer'||era==='future'||N.strip===2||N.strip===3||N.strip>4;
  const sec=strip+(N.irs&&!mini?cuStripe(id,0,M):'')+(lite?'':cuFibres(name,[c2,'#C0392B','#2E86C1',rule])+cuRegister(id+'r',M(80),146,c.sy||'¤',ink,!flR,cuRegArt(n,N,M(80),146,ink)))+(mini?'':cuTactile(den,M(299),66,ink));
  /* the frame: Ornate doubles it with corner rosettes, Minimal keeps one thin rule */
  const corners=(lay==='ornate'||N.ros)&&lay!=='minimal'&&!mini?[[22,22],[298,22],[22,138],[298,138]].map(([x,y])=>cuCorner(N.ros||'rosette',x,y,8,rule,lite)).join(''):'';
  const band=N.bd&&lay!=='minimal'&&!mini?cuBand(N.bd,N.bdn||20,N.bdw||1,rule):'';
  const frame=lay==='minimal'?`<rect x="8" y="8" width="304" height="144" rx="4" fill="none" stroke="${rule}" stroke-width=".8"/>`
    :`<rect x="7" y="7" width="306" height="146" rx="4" fill="none" stroke="${rule}" stroke-width="1.6"/>${lay==='ornate'?`<rect x="3.5" y="3.5" width="313" height="153" rx="6" fill="none" stroke="${rule}" stroke-width=".7" stroke-dasharray="2 1.2"/>`:''}${lite?`<rect x="11" y="11" width="298" height="138" rx="3" fill="none" stroke="${ink}" stroke-width=".5" stroke-dasharray="1 1.4" opacity=".6"/>`:cuMicro(id+'m',N.mt?N.mt.toUpperCase():bank,ink)}${band}${corners}`;
  /* Modern sets the value huge and faint behind the middle */
  const big=lay==='modern'?`<text x="${M(24)}" y="128" text-anchor="${S('start')}" font-family="${F.d}" font-weight="700" font-size="${den>=1000?50:den>=100?62:80}" fill="${ink}" opacity=".1">${denS}</text>`:'';
  const text=`${big}<text x="${X}" y="26" text-anchor="middle" font-family="${F.t}" font-size="7.4" letter-spacing="${cuR2((era==='deco'?2:1.2)+LS)}" fill="${ink}"${SC}${cuFit(bank,7.4,era==='deco'?1.05:.9,90)}>${esc(bank)}</text>
<text x="${X}" y="40" text-anchor="middle" font-family="${F.d}"${era==='classic'||era==='antique'?' font-style="italic"':''} font-size="12" fill="${ink}"${cuFit(c.nm,12,era==='future'?.62:.5,92)}>${esc(c.nm)}</text>
${motto?scrNoteMotto(n,motto.slice(0,48),X,51,5.6,92,ink)||`<text x="${X}" y="49.5" text-anchor="middle" font-family="${F.d}" font-style="italic" font-size="5.4" fill="${ink}" opacity=".85"${cuFit('“'+motto+'”',5.4,.45,92)}>“${esc(motto.slice(0,48))}”</text>`:''}
<text x="${M(20)}" y="36" text-anchor="${S('start')}" font-family="${VF}" font-weight="700" font-size="${den>=1000?16:den>=100?19:23}" fill="${cuInkFill(N,id,ink,false,mini)}"${cuInkAttr(N,id,mini)}>${denS}</text>
${PT('t',flR?M(304)+22:M(304)-22,140,`<text x="${M(304)}" y="147" text-anchor="${S('end')}" font-family="${VF}" font-weight="700" font-size="${den>=1000?18:den>=100?22:26}" fill="${cuInkFill(N,id,ink,shift,mini)}"${cuInkAttr(N,id,mini)}>${denS}</text>`)}
${cuSerial(n,den,M(304),24,S('end'),ink,T.red,N)}${N.ser==='two'&&!mini?cuSerial(n,den+1,M(20),130,S('start'),T.red,ink,N):''}
${mini?'':scrNoteVal(n,denS,M(20),140.6,8,S('start')==='end',ink)}<text x="${M(20)}" y="146" text-anchor="${S('start')}" font-family="${F.m}" font-size="5.6" fill="${ink}" opacity=".85">${esc(code)} ${denS}</text>
${lite?'':cuSigs(n,Object.assign({sg:N.sg},o),X,106,ink)}
<text x="${X}" y="128" text-anchor="middle" font-family="${F.t}" font-size="5" letter-spacing="${cuR2(.6+LS*.5)}" fill="${ink}"${SC}${cuFit(words,5,.8,92)}>${esc(words)}</text>
<text x="${X}" y="136" text-anchor="middle" font-family="${F.t}" font-size="3.2" letter-spacing=".5" fill="${ink}" opacity=".8">${esc(series)}</text>`;
  const g0a=era==='future'?cuMix(c1,'#39E6FF',.12):cuMix(c1,'#FFFFFF',dark?0.12:era==='polymer'?.2:0.35),g0b=cuMix(c1,'#000000',era==='polymer'?.08:0.18);
  return `<svg class="cu-note${o.cls?' '+o.cls:''}" viewBox="0 0 320 160" role="img" aria-label="${esc(label)}" data-era="${era}" data-lay="${lay}"><defs><linearGradient id="${id}g0" x1="0" y1="0" x2="1" y2="${N.rb?0:1}"><stop offset="0" stop-color="${g0a}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${N.rb?cuMix(c1,c2,.45):g0b}"/></linearGradient>
<pattern id="${id}s" width="7" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="4" fill="${ink}" opacity=".25"/></pattern>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4a6c9"/><stop offset=".2" stop-color="#a6d8f4"/><stop offset=".4" stop-color="#b9f4c4"/><stop offset=".6" stop-color="#f4eda6"/><stop offset=".8" stop-color="#c9a6f4"/><stop offset="1" stop-color="#a6f0f4"/></linearGradient>
<linearGradient id="${id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3a1"/><stop offset=".5" stop-color="#c9961a"/><stop offset="1" stop-color="#f2d27a"/></linearGradient>
<linearGradient id="${id}cs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cuMix(c2,ink,.3)}"/><stop offset=".5" stop-color="${era==='future'?'#39E6FF':'#C9961A'}"/><stop offset="1" stop-color="${cuMix(c2,'#2E8B57',.5)}"/></linearGradient>
${/^<pattern/.test(pat)?pat:''}${mini?'':cuFxDefs(id)}<clipPath id="${id}c"><rect width="320" height="160" rx="7"/></clipPath>${win?cuWinMask(id,wX):''}${N.win&&!mini?cuWinCut(id,N.win,wx,wy,320,160):''}</defs>
<g clip-path="url(#${id}c)"${win?` mask="url(#${id}k)"`:''}><g${N.win&&!mini?` mask="url(#${id}k2)"`:''}>${Y('paper',`<rect width="320" height="160" fill="url(#${id}g0)"/>${N.prl&&!mini?`<rect width="320" height="160" fill="url(#${id}pl)" opacity=".45"/>`:''}${pat&&!/^<pattern/.test(pat)?`<defs>${pat}</defs>`:''}${patUse}${wm}`)}
${Y('security',sec)}${Y('vignette',(flag?PT('f',MW(20,52)+26,63,flag):'')+PT('v',px,74,vig))}
${Y('emblem',PT('e',X,ey,`<circle cx="${X}" cy="${ey}" r="13" fill="${c1}" opacity=".8"/>${cuRosette(X,ey,18,ink,mini?6:lite?10:20)}${emb}`))}
${Y('frame',frame)}
${Y('text',text)}
${mini?'':cuUvMark(n,N,id,320,160,denS,F)+cuAge(id,N,320,160)}</g>${cuComm(o,320,160,c2,ink,F)}</g>${N.win&&!mini?cuWinEdge(N.win,wx,wy,denS):''}${win?cuWindow(id,wX,den,denS,mini?null:arms,rule):''}</svg>`;
}
/* a vertical note (note.or 'v'), 160 × 320 and read upright, the way some modern series are printed: the vignette
   at the top, the bank and the currency under it, the emblem and the strip across the middle, the value at the foot */
const CU_PARTS_V={v:[38,38,84,124],e:[60,204,40,40],f:[112,212,36,24],t:[98,282,48,26]};
const CU_ROT='translate(-80 80) rotate(90 160 80)';
function cuNoteVSVG0(n,c,o){
  o=o||{};const id='cuv'+(++cuSeq),N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,den=CU_DENOMS.includes(o.den)?o.den:base,mini=!!o.mini,lite=mini||!!o.lite;
  const T=cuTok(n,c,den,base),{c1,c2,ink,soft,vc,pin,rule,lay,era}=T,F=T.F,flR=N.fl==='r';
  const denS=den.toLocaleString('en-US'),name=String(n.name||''),code=c.cd,motto=c.mo||n.motto||'';
  const Y=(k,b)=>{if(o.only&&!o.only.includes(k))return '';const op=N.lop&&N.lop[k]!=null?+N.lop[k]:1;return op<=0?'':`<g data-layer="${k}"${op<1?` opacity="${op}"`:''}${mini?'':cuFxAttr(N,id,k)}>${b}</g>`;};
  const PT=(k,cx,cy,b)=>{const q=N.pos&&N.pos[k];if(!q)return `<g data-part="${k}">${b}</g>`;return `<g data-part="${k}" transform="translate(${cuR2(cx+q[0])} ${cuR2(cy+q[1])}) scale(${q[2]}) translate(${cuR2(-cx)} ${cuR2(-cy)})">${b}</g>`;};
  const CS=x=>N.cs==='t'||N.cs==='s'?cuCapW(String(x).toLowerCase()):String(x).toUpperCase(),SC=N.cs==='s'?' font-variant="small-caps"':'',LS=+N.ls||0,VF=N.vf==='t'?F.t:N.vf==='m'?F.m:F.d;
  const pat=mini||lay==='minimal'?'':N.pat==='seeded'&&Array.isArray(N.gp)?`<g id="${id}p">${cuGuillocheP(String(n.seed||n.name||''),160,80,150,soft,N.gp)}</g>`:cuPattern(N.pat,id+'p',soft,n),pOp=lay==='ornate'?.75:.55;
  const patUse=!pat?'':/^<pattern/.test(pat)?`<rect width="160" height="320" fill="url(#${id}p)" opacity="${pOp}"/>`:`<use href="#${id}p" opacity="${pOp+.05}" transform="${CU_ROT}"/>`;
  /* the vignette: an upright oval (Modern frames it square), its caption on a ribbon under it */
  const sub=cuSubject(n,c,den,o),px=80,py=96,rx=40,ry=52,sq=lay==='modern',wx=flR?130:30,wy=236;
  const V=(dx,a)=>sq?`<rect x="${px-rx+dx}" y="${py-ry+dx}" width="${2*(rx-dx)}" height="${2*(ry-dx)}" rx="${Math.max(1,6-dx)}" ${a}/>`:`<ellipse cx="${px}" cy="${py}" rx="${rx-dx}" ry="${ry-dx}" ${a}/>`;
  let art='',ghost='';
  if(sub.k==='saint')[art,ghost]=vtPatron(id,[px,py,rx,ry],[wx,wy],vc,pin,1,mini);
  else if(mini){art=sub.k==='bust'?`<g transform="translate(${px} ${py-41}) scale(1.15) translate(-48 -21)">${ptSilhouette(sub,pin,'.85')}</g>`:sub.sk?`<g transform="translate(${px-40} ${py-34}) scale(.8)"><path d="${sub.sk.d}" fill="${pin}" opacity=".85"/></g>`:cuNest(czArmsSVG(cuArmsOf(n)),px-26,py-33,52,62);}
  else if(sub.k==='bust'){art=cuBustArt(id+'v',sub.seed,pin,px,py-41,1.15,1,sub.old,sub.look);ghost=`<g transform="translate(${wx} ${wy-17}) scale(.4) translate(-48 -21)">${ptSilhouette(sub,pin)}</g>`;}
  else if(sub.k==='beast'){art=cuBeastArt(id+'v',n.animal,pin,vc,px,py-4,78,1);ghost=`<g opacity=".9">${cuBeastArt(id+'w',n.animal,pin,vc,wx,wy,30,1)}</g>`;}
  else if(sub.k==='city'){const sk=sub.sk||cuSkyline(n.capital||name);
    art=`<g transform="translate(${px-40} ${py-34}) scale(.8)">${cuEngrave(id+'v',`<path d="${sk.d}" fill="#fff"/>`,pin,[0,0,100,80],{ang:-35,gap:1.6,w:.55,lit:'r',tint:.22})}<path d="${sk.d}" fill="none" stroke="${pin}" stroke-width=".7"/><path d="${sk.w}" fill="${vc}" opacity=".85"/><path d="M0 78.4H100" stroke="${pin}" stroke-width="1.1"/></g>`;
    ghost=`<g transform="translate(${wx-15} ${wy-14}) scale(.3)"><path d="${sk.d}" fill="${pin}"/></g>`;}
  else{const A=czArmsSVG(cuArmsOf(n));art=era==='polymer'||era==='future'?cuNest(A,px-26,py-33,52,62):cuEngraveAny(id+'v',cuNest(A,px-26,py-33,52,62),pin,[px-rx,py-ry,2*rx,2*ry],{lit:'r'});ghost=cuNest(A,wx-9,wy-11,18,22);}
  if(!mini&&N.wm==='none')ghost='';else if(!mini&&N.wm==='arms')ghost=cuNest(czArmsSVG(cuArmsOf(n)),wx-9,wy-11,18,22);else if(!mini&&N.wm==='cap')ghost=`<g transform="translate(${wx-15} ${wy-14}) scale(.3)"><path d="${cuSkyline(n.capital||name).d}" fill="${pin}"/></g>`;
  const cap=String(sub.cap||'').toUpperCase().slice(0,34);
  const vig=`<defs><clipPath id="${id}o">${V(0,'')}</clipPath>${cuHatch(id+'g',pin,0,1.5,.22)}</defs>
${V(0,`fill="${vc}" opacity=".94"`)}<g clip-path="url(#${id}o)">${mini||lay==='minimal'?'':`<rect x="${px-rx}" y="${py-ry}" width="${2*rx}" height="${2*ry}" fill="url(#${id}g)" opacity=".28"/>`}${art}</g>
${V(0,`fill="none" stroke="${rule}" stroke-width="1.4"`)}${V(2.4,`fill="none" stroke="${pin}" stroke-width=".35" stroke-dasharray=".7 1.1" opacity=".75"`)}
<path d="M${px-44} 150H${px+44}L${px+40} 155.5L${px+44} 161H${px-44}L${px-40} 155.5Z" fill="${vc}" stroke="${rule}" stroke-width=".6"/><text x="${px}" y="157" text-anchor="middle" font-family="${F.t}" font-size="4.2" letter-spacing=".5" fill="${pin}"${cuFit(cap,4.2,.82,74)}>${esc(cap)}</text>`;
  const X=80,ey=224,arms=cuArmsOf(n),bank=CS('Bank of '+name).slice(0,34),words=CS(CU_WORDS[den]+' '+(den===1?c.nm:c.pl)).slice(0,44);
  let emb='';
  if(N.emb==='arms'&&arms)emb=cuNest(czArmsSVG(arms),X-8.5,ey-10.5,17,21);
  else if(N.emb==='flag'){const e=n.flag&&n.flag.e&&n.flag.e!=='none'?n.flag.e:'star';emb=`<circle cx="${X}" cy="${ey}" r="9" fill="${c2}"/>`+cuNest(flagSVG({p:'plain',c:[c2,c2,c2],e,ec:ink},''),X-11,ey-7.5,22,15);}
  else if(N.emb==='cameo')emb=cuCameo(n,N.p2||'leader',X,ey,pin,vc);
  else if(N.emb==='seal')emb=`<circle cx="${X}" cy="${ey}" r="9" fill="none" stroke="${ink}" stroke-width=".7"/><text x="${X}" y="${ey+1.8}" text-anchor="middle" font-family="${F.t}" font-size="5" fill="${ink}">${esc(code)}</text>`;
  else emb=`<text x="${X}" y="${ey+5}" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="${den>=1000?9:den>=100?12:15}" fill="none" stroke="${ink}" stroke-width=".5">${denS}</text>`;
  const sNo=o.who?o.series:((Array.isArray(n.cuS)?n.cuS.length:0)+1),sAt=o.who?o.who.a:Math.max(typeof n.lt==='number'?n.lt:n.founded||0,+n.cuI||0),series=`SERIES ${roman(sNo||1)}${sAt>0?' · '+new Date(sAt).getUTCFullYear():''}`;
  const sh=N.strip>1?9:7,sf=N.strip===2?`url(#${id}h)`:N.strip===3?`url(#${id}au)`:N.strip===4?vc:c2,strip=N.strip>4?`<g transform="translate(0 203) rotate(-90)">${cuThread(N.strip,n,id,0,13,160,mini,1)}</g>`:N.strip?`<rect x="0" y="192" width="160" height="${sh}" fill="${sf}" opacity="${N.strip===4?.45:N.strip>1?.92:.6}"${N.strip===4?` stroke="#B9C6CF" stroke-width=".8"`:''}/>`:'';
  const foil=N.strip===3?'#C9961A':N.strip===2||N.strip===5?'#A6D8F4':N.strip===6?'#E3B34A':N.strip===4?'#B9C6CF':rule,fx=flR?12:112;
  const flag=N.fl==='n'||lay==='minimal'?'':mini?`<rect x="${fx}" y="212" width="36" height="24" rx="2" fill="${vc}" opacity=".75" stroke="${foil}" stroke-width=".9"/>`:cuFlagPatch(id+'f',n,fx,212,36,24,cuMix(c1,'#0B1312',.55),cuMix(c1,'#FFFFFF',.86),foil);
  const wm=mini||N.win?'':`<defs><radialGradient id="${id}w"><stop offset=".55" stop-color="${vc}" stop-opacity=".38"/><stop offset="1" stop-color="${vc}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${wx}" cy="${wy}" rx="18" ry="22" fill="url(#${id}w)"/><g opacity=".16">${ghost}</g>`;
  const shift=era==='polymer'||era==='future'||N.strip===2||N.strip===3||N.strip>4;
  const sec=strip+(N.irs&&!mini?cuStripe(id,1):'')+(lite?'':`<g transform="${CU_ROT}">${cuFibres(name,[c2,'#C0392B','#2E86C1',rule])}</g>`+cuRegister(id+'r',80,288,c.sy||'¤',ink,true,cuRegArt(n,N,80,288,ink)))+(mini?'':cuTactile(den,148,56,ink));
  const corners=(lay==='ornate'||N.ros)&&lay!=='minimal'&&!mini?[[22,22],[138,22],[22,298],[138,298]].map(([x,y])=>cuCorner(N.ros||'rosette',x,y,8,rule,lite)).join(''):'';
  const band=N.bd&&lay!=='minimal'&&!mini?cuBand(N.bd,N.bdn||20,N.bdw||1,rule,1):'';
  const frame=lay==='minimal'?`<rect x="8" y="8" width="144" height="304" rx="4" fill="none" stroke="${rule}" stroke-width=".8"/>`
    :`<rect x="7" y="7" width="146" height="306" rx="4" fill="none" stroke="${rule}" stroke-width="1.6"/>${lay==='ornate'?`<rect x="3.5" y="3.5" width="153" height="313" rx="6" fill="none" stroke="${rule}" stroke-width=".7" stroke-dasharray="2 1.2"/>`:''}${lite?`<rect x="11" y="11" width="138" height="298" rx="3" fill="none" stroke="${ink}" stroke-width=".5" stroke-dasharray="1 1.4" opacity=".6"/>`:cuMicro(id+'m',N.mt?N.mt.toUpperCase():bank,ink,1)}${band}${corners}`;
  const big=lay==='modern'?`<text x="80" y="300" text-anchor="middle" font-family="${F.d}" font-weight="700" font-size="${den>=1000?40:den>=100?52:70}" fill="${ink}" opacity=".1">${denS}</text>`:'';
  const label=o.label||`A vertical ${denS} ${c.nm} banknote of ${name}${sub.cap?', showing '+sub.cap:''}`;
  const text=`${big}<text x="80" y="24" text-anchor="middle" font-family="${F.t}" font-size="6.4" letter-spacing="${cuR2((era==='deco'?1.6:1)+LS)}" fill="${ink}"${SC}${cuFit(bank,6.4,era==='deco'?1.05:.9,132)}>${esc(bank)}</text>
<text x="80" y="177" text-anchor="middle" font-family="${F.d}"${era==='classic'||era==='antique'?' font-style="italic"':''} font-size="12" fill="${ink}"${cuFit(c.nm,12,era==='future'?.62:.5,136)}>${esc(c.nm)}</text>
${motto?scrNoteMotto(n,motto.slice(0,48),80,188.5,5.2,136,ink)||`<text x="80" y="187" text-anchor="middle" font-family="${F.d}" font-style="italic" font-size="5" fill="${ink}" opacity=".85"${cuFit('“'+motto+'”',5,.45,136)}>“${esc(motto.slice(0,48))}”</text>`:''}
<text x="${flR?146:14}" y="40" text-anchor="${flR?'end':'start'}" font-family="${VF}" font-weight="700" font-size="${den>=1000?11:13}" fill="${cuInkFill(N,id,ink,false,mini)}"${cuInkAttr(N,id,mini)}>${denS}</text>
${cuSerial(n,den,flR?14:146,40,flR?'start':'end',ink,T.red,N)}${N.ser==='two'&&!mini?cuSerial(n,den+1,12,296,'start',T.red,ink,N):''}
${PT('t',122,295,`<text x="146" y="306" text-anchor="end" font-family="${VF}" font-weight="700" font-size="${den>=1000?20:den>=100?24:28}" fill="${cuInkFill(N,id,ink,shift,mini)}"${cuInkAttr(N,id,mini)}>${denS}</text>`)}
${mini?'':scrNoteVal(n,denS,12,300.4,8,false,ink)}<text x="12" y="306" font-family="${F.m}" font-size="5" fill="${ink}" opacity=".85">${esc(code)}</text>
${lite?'':cuSigs(n,Object.assign({sg:N.sg},o),80,254,ink)}
<text x="80" y="272" text-anchor="middle" font-family="${F.t}" font-size="4.4" letter-spacing="${cuR2(.5+LS*.5)}" fill="${ink}"${SC}${cuFit(words,4.4,.8,136)}>${esc(words)}</text>
<text x="80" y="279" text-anchor="middle" font-family="${F.t}" font-size="3" letter-spacing=".5" fill="${ink}" opacity=".8">${esc(series)}</text>`;
  const g0a=era==='future'?cuMix(c1,'#39E6FF',.12):cuMix(c1,'#FFFFFF',T.dark?0.12:era==='polymer'?.2:0.35),g0b=cuMix(c1,'#000000',era==='polymer'?.08:0.18);
  return `<svg class="cu-note cu-note-v${o.cls?' '+o.cls:''}" viewBox="0 0 160 320" role="img" aria-label="${esc(label)}" data-era="${era}" data-lay="${lay}" data-or="v"><defs><linearGradient id="${id}g0" x1="0" y1="0" x2="${N.rb?0:1}" y2="1"><stop offset="0" stop-color="${g0a}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${N.rb?cuMix(c1,c2,.45):g0b}"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4a6c9"/><stop offset=".25" stop-color="#a6d8f4"/><stop offset=".5" stop-color="#b9f4c4"/><stop offset=".75" stop-color="#f4eda6"/><stop offset="1" stop-color="#c9a6f4"/></linearGradient>
<linearGradient id="${id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3a1"/><stop offset=".5" stop-color="#c9961a"/><stop offset="1" stop-color="#f2d27a"/></linearGradient>
<linearGradient id="${id}cs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cuMix(c2,ink,.3)}"/><stop offset=".5" stop-color="${era==='future'?'#39E6FF':'#C9961A'}"/><stop offset="1" stop-color="${cuMix(c2,'#2E8B57',.5)}"/></linearGradient>
${/^<pattern/.test(pat)?pat:''}${mini?'':cuFxDefs(id)}<clipPath id="${id}c"><rect width="160" height="320" rx="7"/></clipPath>${N.win&&!mini?cuWinCut(id,N.win,wx,wy,160,320):''}</defs>
<g clip-path="url(#${id}c)"><g${N.win&&!mini?` mask="url(#${id}k2)"`:''}>${Y('paper',`<rect width="160" height="320" fill="url(#${id}g0)"/>${N.prl&&!mini?`<rect width="160" height="320" fill="url(#${id}pl)" opacity=".45"/>`:''}${pat&&!/^<pattern/.test(pat)?`<defs>${pat}</defs>`:''}${patUse}${wm}`)}
${Y('security',sec)}${Y('vignette',(flag?PT('f',fx+18,224,flag):'')+PT('v',px,100,vig))}
${Y('emblem',PT('e',X,ey,`<circle cx="${X}" cy="${ey}" r="13" fill="${c1}" opacity=".8"/>${cuRosette(X,ey,18,ink,mini?6:lite?10:20)}${emb}`))}
${Y('frame',frame)}
${Y('text',text)}
${mini?'':cuUvMark(n,N,id,160,320,denS,F)+cuAge(id,N,160,320)}</g>${cuComm(o,160,320,c2,ink,F)}</g>${N.win&&!mini?cuWinEdge(N.win,wx,wy,denS):''}</svg>`;
}
/* the back of a vertical note: the territory at the top, the value and the national symbols under it */
function cuNoteBackVSVG0(n,c,o){
  o=o||{};const id='cuw'+(++cuSeq),N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,den=CU_DENOMS.includes(o.den)?o.den:base;
  const T=cuTok(n,c,den,base),{c1,c2,dark,ink,vc,pin,rule}=cuBackTok(T,N),soft=dark?'rgba(246,241,226,.45)':'rgba(22,32,30,.4)',flR=N.fl==='r';
  const denS=den.toLocaleString('en-US'),name=String(n.name||''),pat=cuPattern(N.bkp||'waves',id+'p',soft,n),bank=('Bank of '+name).toUpperCase().slice(0,34),words=(CU_WORDS[den]+' '+(den===1?c.nm:c.pl)).toUpperCase().slice(0,44);
  const fx=14,fy=34,fw=132,fh=140,L=cuLand(n);let map='';
  if(L){const bw=fw-16,bh=fh-30,s=Math.min(bw/L.w,bh/L.h),ox=fx+8+(bw-L.w*s)/2,oy=fy+16+(bh-L.h*s)/2,P=([x,y])=>`${cuR2(ox+(x-L.x0)*s)} ${cuR2(oy+(y-L.y0)*s)}`;
    const d=L.rings.map(r=>'M'+r.map(P).join('L')+'Z').join('');
    map=cuEngrave(id+'l',`<path d="${d}" fill="#fff" fill-rule="evenodd"/>`,pin,[fx,fy,fw,fh],{ang:-38,gap:1.15,w:.42,tint:.24,lit:'r',fade:.4})
      +`<path d="${d}" fill="none" stroke="${pin}" stroke-width=".7" stroke-linejoin="round"/>`
      +L.cities.map(p=>{const [x,y]=P(p).split(' ').map(Number);return `<circle cx="${x}" cy="${y}" r="1.3" fill="${vc}" stroke="${pin}" stroke-width=".5"/>`;}).join('')
      +(L.cap?(([x,y])=>`<path d="${czStarPts(x,y,5,4.4,1.9,-90)}" fill="${pin}" stroke="${vc}" stroke-width=".5"/>`)(P(L.cap).split(' ').map(Number)):'');}
  else{const sk=cuSkyline(n.capital||name),s=1.2,ox=fx+fw/2-50*s,oy=fy+fh-12-78*s;map=`<g transform="translate(${cuR2(ox)} ${cuR2(oy)}) scale(${s})">${cuEngrave(id+'v',`<path d="${sk.d}" fill="#fff"/>`,pin,[0,0,100,80],{ang:-35,gap:1.4,w:.5,tint:.22})}<path d="${sk.d}" fill="none" stroke="${pin}" stroke-width=".6"/><path d="${sk.w}" fill="${vc}" opacity=".85"/></g>`;}
  const BA=cuBackArt(id,n,cuBkAt(N,den),fx,fy,fw,fh,pin,vc);if(BA)map=BA.art;
  const ttl=(N.bkt||(BA?BA.ttl:L?'The territory of '+name:n.capital||name)).toUpperCase().slice(0,36),area=L&&!BA?fmtArea(L.cells):'';
  const facts=[['Capital',n.capital]].concat(n.founded>0?[['Founded',String(new Date(n.founded).getUTCFullYear())]]:[]);try{const y=cz(n).sy||{};for(const [k,l] of [['bird','National bird'],['flower','National flower'],['tree','National tree']])if(y[k]&&symOpen(n,k))facts.push([l,y[k]]);}catch(e){}
  const sh=N.strip>1?9:7,sf=N.strip===2?`url(#${id}h)`:N.strip===3?`url(#${id}au)`:N.strip===4?vc:c2,strip=N.strip>4?`<g transform="translate(0 203) rotate(-90)">${cuThread(N.strip,n,id,0,13,160,0,1)}</g>`:N.strip?`<rect x="0" y="192" width="160" height="${sh}" fill="${sf}" opacity="${N.strip===4?.45:N.strip>1?.92:.6}"/>`:'';
  const wx=flR?30:130,wy=236;
  return `<svg class="cu-note cu-note-b cu-note-v${o.cls?' '+o.cls:''}" viewBox="0 0 160 320" role="img" aria-label="${esc(o.label||`The back of a vertical ${denS} ${c.nm} banknote of ${name}`)}" data-or="v"><defs><linearGradient id="${id}g0" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cuMix(c1,'#FFFFFF',dark?0.12:0.35)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${cuMix(c1,'#000000',0.18)}"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a6f0f4"/><stop offset=".5" stop-color="#f4eda6"/><stop offset="1" stop-color="#f4a6c9"/></linearGradient><linearGradient id="${id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d27a"/><stop offset=".5" stop-color="#c9961a"/><stop offset="1" stop-color="#f7e3a1"/></linearGradient>
${o.lite?'':cuFxDefs(id)}${pat}${cuHatch(id+'q',pin,0,1.6,.2)}<radialGradient id="${id}w"><stop offset=".55" stop-color="${vc}" stop-opacity=".38"/><stop offset="1" stop-color="${vc}" stop-opacity="0"/></radialGradient><clipPath id="${id}c"><rect width="160" height="320" rx="7"/></clipPath>${N.win&&!o.lite?cuWinCut(id,N.win,wx,wy,160,320):''}</defs>
<g clip-path="url(#${id}c)"><g${N.win&&!o.lite?` mask="url(#${id}k2)"`:''}><rect width="160" height="320" fill="url(#${id}g0)"/><rect width="160" height="320" fill="url(#${id}p)" opacity=".5"/>${N.prl&&!o.lite?`<rect width="160" height="320" fill="url(#${id}pl)" opacity=".45"/>`:''}${strip}<ellipse cx="${wx}" cy="${wy}" rx="18" ry="22" fill="url(#${id}w)"/>
${cuBackFrame(id,N,fx,fy,fw,fh,vc,rule,pin,map,0)}
<text x="${fx+fw/2}" y="${fy+11}" text-anchor="middle" font-family="${CU_F.t}" font-size="4.4" letter-spacing=".8" fill="${pin}"${cuFit(ttl,4.4,.85,fw-16)}>${esc(ttl)}</text>
${area?`<text x="${fx+fw-5}" y="${fy+fh-5}" text-anchor="end" font-family="${CU_F.m}" font-size="3.8" fill="${pin}" opacity=".85">${esc(area)}</text>`:''}
<rect x="7" y="7" width="146" height="306" rx="4" fill="none" stroke="${rule}" stroke-width="1.6"/>${o.lite?'':cuMicro(id+'m',N.mt?N.mt.toUpperCase():bank,ink,1)}${N.bd&&!o.lite?cuBand(N.bd,N.bdn||20,N.bdw||1,rule,1):''}
<text x="80" y="24" text-anchor="middle" font-family="${CU_F.t}" font-size="5.4" letter-spacing=".8" fill="${ink}"${cuFit(bank,5.4,.9,132)}>${esc(bank)}</text>${N.bkm===1&&(c.mo||n.motto)?`<text x="80" y="31" text-anchor="middle" font-family="${CU_F.d}" font-style="italic" font-size="3.8" fill="${ink}" opacity=".85"${cuFit('“'+(c.mo||n.motto)+'”',3.8,.45,132)}>“${esc(String(c.mo||n.motto).slice(0,48))}”</text>`:''}
<text x="80" y="236" text-anchor="middle" font-family="${CU_F.d}" font-weight="700" font-size="${cuR2((den>=1000?26:32)*(N.bkvs==='s'?.75:N.bkvs==='l'?1.25:1))}" fill="${ink}">${denS}</text>
${N.bkw===0?'':`<text x="80" y="248" text-anchor="middle" font-family="${CU_F.t}" font-size="4" letter-spacing=".5" fill="${ink}"${cuFit(words,4,.8,132)}>${esc(words)}</text>`}
${(N.bkf===0?[]:facts).slice(0,3).map(([l,v],i)=>`<text x="80" y="${260+i*6.4}" text-anchor="middle" font-family="${CU_F.t}" font-size="3.3" letter-spacing=".4" fill="${ink}" opacity=".9"${cuFit(l+' · '+v,3.3,.82,132)}>${esc((l+' · '+v).toUpperCase().slice(0,44))}</text>`).join('')}
${o.lite?'':cuRegister(id+'r',80,288,c.sy||'¤',ink,false,cuRegArt(n,N,80,288,ink))+cuTactile(den,12,56,ink)}<text x="80" y="304" text-anchor="middle" font-family="${CU_F.t}" font-size="3.2" letter-spacing=".6" fill="${ink}" opacity=".85">${esc(('Legal tender in '+name).toUpperCase().slice(0,44))}</text>
${o.lite?'':cuAge(id,N,160,320)}</g></g>${N.win&&!o.lite?cuWinEdge(N.win,wx,wy,denS):''}</svg>`;
}
/* the back's own tokens: on the second colour (note.bkg 'c2') the ground and inks follow that colour, kept legible */
function cuBackTok(T,N){const own=cuHex(N.bkc);if(N.bkg!=='c2'&&!own)return T;const G=cuLegible(own||T.c2),dark=G.dark;
  return Object.assign({},T,{c1:G.c1,c2:T.c1,dark,ink:G.ink,vc:cuMix(G.c1,'#FFFFFF',.82),pin:cuMix(G.c1,'#0B1312',dark?.42:.64),rule:dark?cuMix(T.c1,'#FFFFFF',.2):cuMix(T.c1,'#000000',.15)});}
/* the back's picture in its frame (note.bkfr: rectangle, oval, arch or none), scaled about its centre (note.bks) */
function cuBackFrame(id,N,fx,fy,fw,fh,vc,rule,pin,art,inner){
  const k=N.bkfr||'rect',cx=cuR2(fx+fw/2),cy=cuR2(fy+fh/2),sc=+N.bks||1,ry=cuR2(Math.min(fw/2,fh*.45));
  const shp=a=>k==='oval'?`<ellipse cx="${cx}" cy="${cy}" rx="${cuR2(fw/2)}" ry="${cuR2(fh/2)}" ${a}/>`:k==='arch'?`<path d="M${fx} ${fy+fh}V${cuR2(fy+ry)}A${cuR2(fw/2)} ${ry} 0 0 1 ${fx+fw} ${cuR2(fy+ry)}V${fy+fh}Z" ${a}/>`:`<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="3" ${a}/>`;
  const a2=sc!==1?`<g transform="translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})">${art}</g>`:art;
  if(k==='none')return a2;
  return `<defs><clipPath id="${id}fc">${shp('')}</clipPath></defs>${shp(`fill="${vc}" opacity=".92"`)}${shp(`fill="url(#${id}q)" opacity=".3"`)}<g clip-path="url(#${id}fc)">${a2}</g>${shp(`fill="none" stroke="${rule}" stroke-width="1.2"`)}${k==='rect'&&inner?`<rect x="${fx+2.2}" y="${fy+2.2}" width="${fw-4.4}" height="${fh-4.4}" rx="2" fill="none" stroke="${pin}" stroke-width=".3" stroke-dasharray=".7 1" opacity=".7"/>`:''}`;
}
/* the national symbols on one line, for the wide back */
function cuFactLine(f,x,y,ink){if(!f.length)return '';const t=f.map(([l,v])=>l+' · '+v).join('   ').toUpperCase().slice(0,110);return `<text x="${x}" y="${y}" font-family="${CU_F.t}" font-size="3.2" letter-spacing=".4" fill="${ink}" opacity=".9"${cuFit(t,3.2,.82,200)}>${esc(t)}</text>`;}
/* the picture the designer chose for the back, in its frame (fx, fy, fw, fh); null keeps the map */
function cuBackArt(id,n,k,fx,fy,fw,fh,pin,vc){
  if(!k||k==='map')return null;const name=String(n.name||''),cx=fx+fw/2,cy=fy+fh/2+5;
  if(k==='arms'){const A=cuArmsOf(n),h=(fh-30)*.9,w=h/1.2;return {art:A?cuEngraveAny(id+'k',cuNest(czArmsSVG(A),cx-w/2,cy-h/2,w,h),pin,[fx,fy,fw,fh],{lit:'r'}):'',ttl:'The arms of '+name};}
  if(k==='animal')return {art:cuBeastArt(id+'k',n.animal,pin,vc,cx,cy,Math.min(fw,fh)*.62,1),ttl:'The '+(n.animal||'national animal')};
  const sk=k==='capital'?cuSkyline(n.capital||name):cuScene(k);if(!sk)return null;
  const s=Math.min((fw-20)/100,(fh-30)/80),ox=cx-50*s,oy=fy+fh-10-78*s;
  return {art:`<g transform="translate(${cuR2(ox)} ${cuR2(oy)}) scale(${cuR2(s)})">${cuEngrave(id+'k',`<path d="${sk.d}" fill="#fff"/>`,pin,[0,0,100,80],{ang:-35,gap:1.4,w:.5,tint:.22})}<path d="${sk.d}" fill="none" stroke="${pin}" stroke-width=".6"/>${sk.w?`<path d="${sk.w}" fill="${vc}" opacity=".85"/>`:''}</g>`,ttl:k==='capital'?(n.capital||name):CU_BKS[k].replace(/^(The|A) /,'')};
}
/* the outline of a nation's land on the map, for the back of its notes: the edges its hexes share with no other
   hex of its own, joined into rings (map units), with its capital and cities */
const cuLandMemo=new WeakMap();
function cuLand(n){
  let T;try{T=territory();}catch(e){return null;}
  if(!T||!T.list||!T.owner)return null;
  const i=T.list.findIndex(x=>x.n===n||!!n&&!!x.n&&!x.npc&&x.n.seed!=null&&x.n.seed===n.seed&&x.n.name===n.name);if(i<0)return null;
  let memo=cuLandMemo.get(T);if(!memo)cuLandMemo.set(T,memo=new Map());if(memo.has(i))return memo.get(i);
  const own=T.owner,R=HEX_R,seg=new Map(),K=(x,y)=>Math.round(x*4)+','+Math.round(y*4);let cells=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let c=0;c<MAP.N;c++){if(own[c]!==i)continue;cells++;const cx=MAP.cx[c],cy=MAP.cy[c];
    x0=Math.min(x0,cx-R);y0=Math.min(y0,cy-R);x1=Math.max(x1,cx+R);y1=Math.max(y1,cy+R);
    for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j>=0&&own[j]===i)continue;const e=(d+1)%6,a=[cx+HCX[d]*R,cy+HCY[d]*R,cx+HCX[e]*R,cy+HCY[e]*R],k=K(a[0],a[1]);(seg.get(k)||seg.set(k,[]).get(k)).push(a);}}
  let out=null;
  if(cells){const rings=[];
    for(const list of seg.values())while(list.length){const s=list.pop(),ring=[[s[0],s[1]]],k0=K(s[0],s[1]);let cur=s;
      for(let g=0;g<200000;g++){ring.push([cur[2],cur[3]]);const k=K(cur[2],cur[3]);if(k===k0)break;const nx=seg.get(k);if(!nx||!nx.length)break;cur=nx.pop();}
      rings.push(ring);}
    const at=c=>c>=0&&c<MAP.N?[MAP.cx[c],MAP.cy[c]]:null,cap=at(cellOf(n.loc));
    out={rings,cells,x0,y0,w:x1-x0,h:y1-y0,cap,cities:(Array.isArray(n.cities)?n.cities:[]).map(t=>t&&at(t.c)).filter(Boolean)};}
  memo.set(i,out);return out;
}
/* the back of a banknote: the nation's land as an engraved map, the value, the bank and the national symbols. It
   mirrors the front: the strip and the watermark window are where they show through */
function cuNoteBackSVG0(n,c,o){
  o=o||{};const id='cub'+(++cuSeq),N=c.note,base=CU_DENOMS.includes(N.den)?N.den:100,den=CU_DENOMS.includes(o.den)?o.den:base;
  const T=cuTok(n,c,den,base),B=cuBackTok(T,N),{c1,c2,dark,ink}=B,soft=dark?'rgba(246,241,226,.45)':'rgba(22,32,30,.4)';
  const flR=N.fl==='r',M=x=>flR?320-x:x,MW=(x,w)=>flR?320-x-w:x,S=a=>flR?(a==='start'?'end':'start'):a;
  /* the layout (note.bkly): mirrored swaps the picture and the text; wide spreads the picture over the top. The strip,
     window and see-through mark stay where the front puts them */
  const WIDE=N.bkly==='wide',fl2=N.bkly==='flip'?!flR:flR,ML=x=>fl2?320-x:x,MWL=(x,w)=>fl2?320-x-w:x,SL=a=>fl2?(a==='start'?'end':'start'):a;
  const denS=den.toLocaleString('en-US'),name=String(n.name||''),{vc,pin,rule}=B;
  const pat=cuPattern(N.bkp||'waves',id+'p',soft,n),bank=('Bank of '+name).toUpperCase().slice(0,34),words=(CU_WORDS[den]+' '+(den===1?c.nm:c.pl)).toUpperCase().slice(0,44);
  /* the map: the land engraved on a pale sea of fine lines, the capital a star, the cities dots */
  const fx=WIDE?20:MWL(20,184),fy=WIDE?18:20,fw=WIDE?280:184,fh=WIDE?84:118,L=cuLand(n);let map='';
  if(L){const bw=fw-20,bh=fh-34,s=Math.min(bw/L.w,bh/L.h),ox=fx+10+(bw-L.w*s)/2,oy=fy+16+(bh-L.h*s)/2,P=([x,y])=>`${cuR2(ox+(x-L.x0)*s)} ${cuR2(oy+(y-L.y0)*s)}`;
    const d=L.rings.map(r=>'M'+r.map(P).join('L')+'Z').join('');
    map=cuEngrave(id+'l',`<path d="${d}" fill="#fff" fill-rule="evenodd"/>`,pin,[fx,fy,fw,fh],{ang:-38,gap:1.15,w:.42,tint:.24,lit:'r',fade:.4})
      +`<path d="${d}" fill="none" stroke="${pin}" stroke-width=".7" stroke-linejoin="round"/>`
      +L.cities.map(p=>{const [x,y]=P(p).split(' ').map(Number);return `<circle cx="${x}" cy="${y}" r="1.3" fill="${vc}" stroke="${pin}" stroke-width=".5"/>`;}).join('')
      +(L.cap?(([x,y])=>`<path d="${czStarPts(x,y,5,4.4,1.9,-90)}" fill="${pin}" stroke="${vc}" stroke-width=".5"/>`)(P(L.cap).split(' ').map(Number)):'');}
  else{const sk=cuSkyline(n.capital||name),s=1.3,ox=fx+fw/2-50*s,oy=fy+fh-14-78*s;map=`<g transform="translate(${cuR2(ox)} ${cuR2(oy)}) scale(${s})">${cuEngrave(id+'v',`<path d="${sk.d}" fill="#fff"/>`,pin,[0,0,100,80],{ang:-35,gap:1.4,w:.5,tint:.22})}<path d="${sk.d}" fill="none" stroke="${pin}" stroke-width=".6"/><path d="${sk.w}" fill="${vc}" opacity=".85"/><path d="M0 78.4H100" stroke="${pin}"/></g>`;}
  const BA=cuBackArt(id,n,cuBkAt(N,den),fx,fy,fw,fh,pin,vc);if(BA)map=BA.art;
  const ttl=(N.bkt||(BA?BA.ttl:L?'The territory of '+name:n.capital||name)).toUpperCase().slice(0,40),area=L&&!BA?fmtArea(L.cells):'';
  /* the national symbols the nation has named, under its capital */
  const facts=[['Capital',n.capital]].concat(n.founded>0?[['Founded',String(new Date(n.founded).getUTCFullYear())]]:[]);try{const y=cz(n).sy||{};for(const [k,l] of [['bird','National bird'],['flower','National flower'],['tree','National tree']])if(y[k]&&symOpen(n,k))facts.push([l,y[k]]);}catch(e){}
  const rx=ML(304),wx=M(274),wy=118,motto=N.bkm===1?String(c.mo||n.motto||''):'',VS=N.bkvs==='s'?.75:N.bkvs==='l'?1.25:1;
  const TX=WIDE?24:rx,TA=WIDE?'start':SL('end'),BY=WIDE?113:30,WY=WIDE?(motto?127:121):76,FY=WIDE?WY+7:86,VX=WIDE?(N.win?252:300):rx,VA=WIDE?'end':SL('end'),VY=WIDE?134:66;
  const sx=MW(215,N.strip>1?9:7),sf=N.strip===2?`url(#${id}h)`:N.strip===3?`url(#${id}au)`:c2,strip=N.strip>4?cuThread(N.strip,n,id,MW(212.5,13),13,160,0):N.strip&&N.strip!==4?`<rect x="${sx}" y="0" width="${N.strip>1?9:7}" height="160" fill="${sf}" opacity="${N.strip>1?.92:.6}"/>`:'';
  /* the clear window shows through from the front, so on the back it stands where the front's would be in a mirror */
  const win=N.strip===4,wX=MW(206,22);
  return `<svg class="cu-note cu-note-b${o.cls?' '+o.cls:''}" viewBox="0 0 320 160" role="img" aria-label="${esc(o.label||`The back of a ${denS} ${c.nm} banknote of ${name}: ${L?'a map of its territory':'its capital'}`)}"><defs><linearGradient id="${id}g0" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cuMix(c1,'#FFFFFF',dark?0.12:0.35)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${cuMix(c1,'#000000',0.18)}"/></linearGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6f0f4"/><stop offset=".25" stop-color="#c9a6f4"/><stop offset=".5" stop-color="#f4eda6"/><stop offset=".75" stop-color="#a6d8f4"/><stop offset="1" stop-color="#f4a6c9"/></linearGradient>
<linearGradient id="${id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d27a"/><stop offset=".5" stop-color="#c9961a"/><stop offset="1" stop-color="#f7e3a1"/></linearGradient>
${N.win&&!o.lite?cuWinCut(id,N.win,M(274),113,320,160):''}${o.lite?'':cuFxDefs(id)}${pat}${cuHatch(id+'q',pin,0,1.6,.2)}<radialGradient id="${id}w"><stop offset=".55" stop-color="${vc}" stop-opacity=".38"/><stop offset="1" stop-color="${vc}" stop-opacity="0"/></radialGradient><clipPath id="${id}c"><rect width="320" height="160" rx="7"/></clipPath>${win?cuWinMask(id,wX):''}</defs>
<g clip-path="url(#${id}c)"${win?` mask="url(#${id}k)"`:''}><g${N.win&&!o.lite?` mask="url(#${id}k2)"`:''}><rect width="320" height="160" fill="url(#${id}g0)"/><rect width="320" height="160" fill="url(#${id}p)" opacity=".5"/>${N.prl&&!o.lite?`<rect width="320" height="160" fill="url(#${id}pl)" opacity=".45"/>`:''}${strip}${N.win?'':`<ellipse cx="${wx}" cy="${wy}" rx="23" ry="26" fill="url(#${id}w)"/>`}
${cuBackFrame(id,N,fx,fy,fw,fh,vc,rule,pin,map,1)}
<text x="${fx+fw/2}" y="${fy+11}" text-anchor="middle" font-family="${CU_F.t}" font-size="4.6" letter-spacing=".8" fill="${pin}"${cuFit(ttl,4.6,.85,fw-24)}>${esc(ttl)}</text>
${area?`<text x="${fx+fw-6}" y="${fy+fh-5}" text-anchor="end" font-family="${CU_F.m}" font-size="4" fill="${pin}" opacity=".85">${esc(area)}</text>`:''}
<rect x="7" y="7" width="306" height="146" rx="4" fill="none" stroke="${rule}" stroke-width="1.6"/>${o.lite?'':cuMicro(id+'m',N.mt?N.mt.toUpperCase():bank,ink)}${N.bd&&!o.lite?cuBand(N.bd,N.bdn||20,N.bdw||1,rule):''}
<text x="${TX}" y="${BY}" text-anchor="${TA}" font-family="${CU_F.t}" font-size="4.8" letter-spacing=".8" fill="${ink}"${cuFit(bank,4.8,.9,WIDE?160:74)}>${esc(bank)}</text>${motto?`<text x="${TX}" y="${BY+7}" text-anchor="${TA}" font-family="${CU_F.d}" font-style="italic" font-size="4" fill="${ink}" opacity=".85"${cuFit('“'+motto+'”',4,.45,WIDE?160:74)}>“${esc(motto.slice(0,48))}”</text>`:''}
<text x="${VX}" y="${VY}" text-anchor="${VA}" font-family="${CU_F.d}" font-weight="700" font-size="${cuR2((den>=1000?26:den>=100?32:38)*VS*(WIDE?.85:1))}" fill="${ink}">${denS}</text>
${N.bkw===0?'':`<text x="${TX}" y="${WY}" text-anchor="${TA}" font-family="${CU_F.t}" font-size="3.8" letter-spacing=".5" fill="${ink}"${cuFit(words,3.8,.8,WIDE?160:74)}>${esc(words)}</text>`}
${WIDE?cuFactLine(N.bkf===0?[]:facts,TX,FY,ink):(N.bkf===0?[]:facts).slice(0,4).map(([l,v],i)=>`<text x="${TX}" y="${FY+i*6.4}" text-anchor="${TA}" font-family="${CU_F.t}" font-size="3.3" letter-spacing=".4" fill="${ink}" opacity=".9"${cuFit(l+' · '+v,3.3,.82,74)}>${esc((l+' · '+v).toUpperCase().slice(0,44))}</text>`).join('')}
${o.lite?'':cuRegister(id+'r',M(240),146,c.sy||'¤',ink,flR,cuRegArt(n,N,M(240),146,ink))+cuTactile(den,M(228),116,ink)}<text x="${WIDE?160:fx+fw/2}" y="${WIDE?151:145}" text-anchor="middle" font-family="${CU_F.t}" font-size="3.4" letter-spacing=".6" fill="${ink}" opacity=".85">${esc(('Legal tender in '+name).toUpperCase().slice(0,48))}</text>
<text x="${WIDE?300:rx}" y="${WIDE?151:146}" text-anchor="${WIDE?'end':SL('end')}" font-family="${CU_F.m}" font-size="${WIDE?4.4:5.6}" fill="${ink}" opacity=".85">${esc(c.cd)} ${denS}</text>
${o.lite?'':cuAge(id,N,320,160)}</g></g>${N.win&&!o.lite?cuWinEdge(N.win,M(274),113,denS):''}${win?cuWindow(id,wX,den,denS,null,rule):''}</svg>`;
}
/* the Central Bank Pack's clear window: a polymer note's see-through panel, 22 wide and 124 tall from x, cut out of
   the note (the mask, in its defs) so the page shows through, with the arms and the value in silver foil */
function cuWinMask(id,x){return `<mask id="${id}k" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="160"><rect width="320" height="160" fill="#fff"/><rect x="${x}" y="18" width="22" height="124" rx="4" fill="#000"/></mask>`;}
function cuWindow(id,x,den,denS,arms,rule){
  const y=18,w=22,h=124,cx=x+w/2,ty=arms?y+h/2+16:y+h/2;
  return `<g aria-hidden="true"><defs><linearGradient id="${id}wf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1F5F7"/><stop offset=".45" stop-color="#9EAFBA"/><stop offset=".7" stop-color="#E4EBEF"/><stop offset="1" stop-color="#8B9CA8"/></linearGradient>
<filter id="${id}wg" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".42"/><feFuncG type="linear" slope=".55" intercept=".45"/><feFuncB type="linear" slope=".55" intercept=".48"/></feComponentTransfer></filter></defs>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#DDEBF2" fill-opacity=".16" stroke="${rule}" stroke-width=".9"/>
<rect x="${x+1.8}" y="${y+1.8}" width="${w-3.6}" height="${h-3.6}" rx="2.8" fill="none" stroke="url(#${id}wf)" stroke-width=".5" stroke-dasharray="1 .9"/>
${arms?`<g filter="url(#${id}wg)" opacity=".85">${cuNest(czArmsSVG(arms),x+4,y+12,w-8,(w-8)*1.24)}</g>`:''}
<text x="${cx}" y="${ty}" transform="rotate(-90 ${cx} ${ty})" text-anchor="middle" dominant-baseline="central" font-family="${CU_F.d}" font-weight="700" font-size="${den>=1000?11:13}" fill="url(#${id}wf)" stroke="#5D6B74" stroke-width=".3">${denS}</text></g>`;
}
/* the face of a coin: 120 × 120 */
function cuShapePath(sh,k){
  const poly=(k,r,rot)=>Array.from({length:k},(_,i)=>{const a=rot+i*2*Math.PI/k;return (i?'L':'M')+(60+r*Math.cos(a)).toFixed(2)+' '+(60+r*Math.sin(a)).toFixed(2);}).join('')+'Z';
  if(sh==='poly')return poly(Math.round(+k)||11,56,-Math.PI/2);
  if(sh==='flower'){let d='';for(let i=0;i<=240;i++){const a=i/240*2*Math.PI,r=56-4.2*Math.pow(Math.abs(Math.sin(4*a)),.6);d+=(i?'L':'M')+(60+r*Math.cos(a)).toFixed(2)+' '+(60+r*Math.sin(a)).toFixed(2);}return d+'Z';}
  if(sh==='hept')return poly(7,56,-Math.PI/2);
  if(sh==='octo')return poly(8,56,-Math.PI/2+Math.PI/8);
  if(sh==='holed')return 'M60 4a56 56 0 1 1 0 112a56 56 0 1 1 0-112ZM60 49a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z';
  if(sh==='sqhole')return 'M60 4a56 56 0 1 1 0 112a56 56 0 1 1 0-112ZM50 50h20v20H50Z';
  if(sh==='dodec')return poly(12,56,-Math.PI/2);
  if(sh==='square')return 'M26 6h68a20 20 0 0 1 20 20v68a20 20 0 0 1-20 20H26a20 20 0 0 1-20-20V26A20 20 0 0 1 26 6Z';
  if(sh==='scallop'){let d='';const k=16;for(let i=0;i<k;i++){const a0=i*2*Math.PI/k,a1=(i+1)*2*Math.PI/k,x0=60+52*Math.cos(a0),y0=60+52*Math.sin(a0),x1=60+52*Math.cos(a1),y1=60+52*Math.sin(a1);d+=(i?'':'M'+x0.toFixed(2)+' '+y0.toFixed(2))+'A10.4 10.4 0 0 1 '+x1.toFixed(2)+' '+y1.toFixed(2);}return d+'Z';}
  return 'M60 4a56 56 0 1 1 0 112a56 56 0 1 1 0-112Z';
}
function cuCoinSVG(n,c,o){return cuWith(n,c,()=>cuCoinSVG0(n,c,o));}
/* the coin shares the note's kit: its era's type, and the nation's own guilloché faint in the field */
/* the coin's blank, shared by both faces: metal and finish (coin.fin), shape, rim (coin.rim), edge (coin.edge) */
function cuCoinBase(id,n,c,o){
  const K=c.coin,M=CU_METALS[K.met]||CU_METALS.bi,bi=K.met==='bi',fin=cuHas(CU_FINS,K.fin)?K.fin:'bright';
  let outer=M[1],inner=bi?M[2]:M[1],deep=bi?'#6F6A55':M[2];
  /* a bimetallic coin of the designer's own two metals: the ring and the core */
  if(bi){if(CU_METALS[K.ring])outer=CU_METALS[K.ring][1];if(CU_METALS[K.core])inner=CU_METALS[K.core][1];if(K.ring||K.core)deep=cuMix(cuMix(outer,inner,.5),'#000000',.55);}
  if(fin==='antique'){outer=cuMix(outer,'#3A2E22',.3);inner=cuMix(inner,'#3A2E22',.3);deep=cuMix(deep,'#000000',.35);}
  const hi={bright:.45,proof:.6,matte:.12,antique:.16}[fin],lo={bright:.35,proof:.4,matte:.14,antique:.5}[fin];
  const hole=K.shape==='holed'||K.shape==='sqhole',sp=cuShapePath(K.shape,K.sides),dk=cuMix(outer,'#000000',.45),dev=fin==='proof'?cuMix(inner,'#FFFFFF',.5):deep;
  const defs=`<radialGradient id="${id}o" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${cuMix(outer,'#FFFFFF',hi)}"/><stop offset=".6" stop-color="${outer}"/><stop offset="1" stop-color="${cuMix(outer,'#000000',lo)}"/></radialGradient>
<radialGradient id="${id}i" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${cuMix(inner,'#FFFFFF',hi+.05)}"/><stop offset=".7" stop-color="${inner}"/><stop offset="1" stop-color="${cuMix(inner,'#000000',lo-.1)}"/></radialGradient>`;
  const rim=K.rim||'beaded',R=bi?38:47;
  const rims=rim==='thin'?`<circle cx="60" cy="60" r="${R}" fill="none" stroke="${dk}" stroke-width=".7"/>`
    :rim==='wide'?`<circle cx="60" cy="60" r="${R-2}" fill="none" stroke="${cuMix(bi?inner:outer,'#FFFFFF',.25)}" stroke-width="3.6"/><circle cx="60" cy="60" r="${R-4.2}" fill="none" stroke="${dk}" stroke-width=".6"/>`
    :rim==='double'?`<circle cx="60" cy="60" r="${R}" fill="none" stroke="${dk}" stroke-width=".8"/><circle cx="60" cy="60" r="${R-3.5}" fill="none" stroke="${dk}" stroke-width=".8"/>`
    :`<circle cx="60" cy="60" r="${R}" fill="none" stroke="${dk}" stroke-width=".7"/><circle cx="60" cy="60" r="${R-3}" fill="none" stroke="${dk}" stroke-width="1.6" stroke-dasharray=".1 3.2" stroke-linecap="round"/>`;
  const e=K.edge,edge=e==='reed'?`<path d="${sp}" fill="none" fill-rule="evenodd" stroke="${cuMix(outer,'#000000',.5)}" stroke-width="2.4" stroke-dasharray=".45 .75"/>`
    :e==='beads'?`<path d="${sp}" fill="none" stroke="${cuMix(outer,'#FFFFFF',.35)}" stroke-width="2" stroke-dasharray=".01 2.6" stroke-linecap="round"/>`
    :e==='groove'?`<path d="${sp}" fill="none" stroke="${cuMix(outer,'#000000',.6)}" stroke-width=".6" transform="translate(60 60) scale(.96) translate(-60 -60)"/><path d="${sp}" fill="none" stroke="${cuMix(outer,'#FFFFFF',.4)}" stroke-width=".4" transform="translate(60 60) scale(.95) translate(-60 -60)"/>`
    :e==='letter'&&!o.mini?`<path id="${id}e" d="M60 11.6a48.4 48.4 0 1 1-.01 0" fill="none"/><text font-family="${CU_F.m}" font-size="2.7" letter-spacing=".7" fill="${cuMix(outer,'#000000',.55)}"><textPath href="#${id}e">${esc(Array(4).fill(String(n.name||'').toUpperCase().slice(0,16)+' ✦').join(' '))}</textPath></text>`:'';
  const disc=`<path d="${sp}" fill="url(#${id}o)" fill-rule="evenodd" stroke="${dk}" stroke-width="1.2"/>${edge}
${bi?`<path d="M60 22a38 38 0 1 1 0 76a38 38 0 1 1 0-76Z${K.shape==='holed'?'M60 49a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z':K.shape==='sqhole'?'M50 50h20v20H50Z':''}" fill-rule="evenodd" fill="url(#${id}i)" stroke="${cuMix(inner,'#000000',.35)}" stroke-width=".8"/>`:''}${rims}
${fin==='proof'?`<circle cx="60" cy="60" r="${bi?35:42}" fill="#000" opacity=".16"/>`:''}`;
  /* coin effects over both faces: patina in the recesses, rainbow toning, wear on the high points; the frosted
     device is a filter (frost) the faces put on their device */
  const wr=+K.wear||0,ed=`<defs><radialGradient id="${id}pt"><stop offset=".25" stop-color="#4F9A84" stop-opacity=".12"/><stop offset=".8" stop-color="#3F8A74" stop-opacity=".42"/><stop offset="1" stop-color="#2F6A5A" stop-opacity=".6"/></radialGradient>
<radialGradient id="${id}tn"><stop offset=".5" stop-color="#3E6FD8" stop-opacity="0"/><stop offset=".7" stop-color="#3E6FD8" stop-opacity=".42"/><stop offset=".84" stop-color="#D8B23E" stop-opacity=".45"/><stop offset="1" stop-color="#8A3ED8" stop-opacity=".5"/></radialGradient>
<radialGradient id="${id}wr" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity=".12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
<filter id="${id}fr"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="2" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .4 0" result="w"/><feComposite in="w" in2="SourceAlpha" operator="in" result="f"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="f"/></feMerge></filter></defs>`;
  const over=(K.ptn?`<path d="${sp}" fill-rule="evenodd" fill="url(#${id}pt)" style="mix-blend-mode:multiply"/>`:'')+(K.ton?`<path d="${sp}" fill-rule="evenodd" fill="url(#${id}tn)" style="mix-blend-mode:color"/>`:'')
    +(wr>0?`<path d="${sp}" fill-rule="evenodd" fill="url(#${id}wr)" opacity="${wr}"/><path d="${sp}" fill="none" stroke="#FFFFFF" stroke-opacity="${cuR2(wr*.55)}" stroke-width="2.6" transform="translate(60 60) scale(.97) translate(-60 -60)"/>`:'');
  const devA=(K.frost?` filter="url(#${id}fr)"`:'')+(wr>0?` opacity="${cuR2(1-wr*.35)}"`:'');
  return {defs,disc:ed+disc,deep,dev,inner,outer,hole,fin,over,devA};
}
/* a privy mark (coin.pv), about 5 across */
function cuPrivy(k,x,y,ink){
  if(k==='crown')return `<path d="M${x-3} ${y+1.6}L${x-3.4} ${y-2}L${x-1.4} ${y-.4}L${x} ${y-2.6}L${x+1.4} ${y-.4}L${x+3.4} ${y-2}L${x+3} ${y+1.6}Z" fill="${ink}"/>`;
  if(k==='anchor')return `<g fill="none" stroke="${ink}" stroke-width=".6"><circle cx="${x}" cy="${y-2.4}" r=".8"/><path d="M${x} ${y-1.6}V${y+2.4}M${x-2.6} ${y+.6}Q${x-2} ${y+2.6} ${x} ${y+2.4}Q${x+2} ${y+2.6} ${x+2.6} ${y+.6}M${x-1.4} ${y-.6}H${x+1.4}"/></g>`;
  if(k==='leaf')return `<path d="M${x-2.6} ${y+2.4}Q${x-2.6} ${y-2.6} ${x+2.6} ${y-2.6}Q${x+2.6} ${y+2.4} ${x-2.6} ${y+2.4}Z" fill="${ink}"/>`;
  if(k==='heart')return `<path d="M${x} ${y+2.4}L${x-2.6} ${y-.2}A1.4 1.4 0 0 1 ${x} ${y-1.8}A1.4 1.4 0 0 1 ${x+2.6} ${y-.2}Z" fill="${ink}"/>`;
  return `<path d="${czStarPts(x,y,5,2.8,1.15,-90)}" fill="${ink}"/>`;
}
/* the field behind the device (coin.fld) */
function cuCoinField(k,seed,ink,mini){
  if(mini||k==='plain')return '';
  if(k==='rays'){let d='';for(let i=0;i<48;i++){const a=i*Math.PI/24;d+=`M${cuR2(60+Math.cos(a)*14)} ${cuR2(60+Math.sin(a)*14)}L${cuR2(60+Math.cos(a)*36)} ${cuR2(60+Math.sin(a)*36)}`;}return `<path d="${d}" stroke="${ink}" stroke-width=".35" opacity=".3"/>`;}
  if(k==='waves'){let b='';for(let j=0;j<5;j++){const r0=16+j*4.4;let d='';for(let i=0;i<=120;i++){const a=i/120*2*Math.PI,r=r0+1.1*Math.sin(a*12+j);d+=(i?'L':'M')+cuR2(60+Math.cos(a)*r)+' '+cuR2(60+Math.sin(a)*r);}b+=`<path d="${d}" fill="none" stroke="${ink}" stroke-width=".35"/>`;}return `<g opacity=".3">${b}</g>`;}
  if(k==='grid'){let d='';for(let i=-36;i<=36;i+=4.5){const h=Math.sqrt(Math.max(0,36*36-i*i));d+=`M${cuR2(60+i)} ${cuR2(60-h)}V${cuR2(60+h)}M${cuR2(60-h)} ${cuR2(60+i)}H${cuR2(60+h)}`;}return `<path d="${d}" stroke="${ink}" stroke-width=".3" opacity=".25" transform="rotate(45 60 60)"/>`;}
  if(k==='rings'){let b='';for(let r=12;r<=37;r+=2.6)b+=`<circle cx="60" cy="60" r="${cuR2(r)}"/>`;return `<g fill="none" stroke="${ink}" stroke-width=".3" opacity=".3">${b}</g>`;}
  return `<g opacity=".28">${CU_KIT.guilloche(seed,60,60,30,ink,2,.35,1)}</g>`;
}
const cuWreath=(ink,cy,s,w)=>`<g fill="none" stroke="${ink}" stroke-width="${w||1.4}" opacity=".8" transform="translate(60 ${cy}) scale(${s}) translate(-60 -47)"><path d="M44 62c-6-12-2-24 8-30M76 62c6-12 2-24-8-30"/>${[0,1,2,3].map(i=>`<ellipse cx="${46-i*0.6}" cy="${56-i*7}" rx="2.4" ry="4.4" transform="rotate(${-30+i*12} ${46-i*0.6} ${56-i*7})"/><ellipse cx="${74+i*0.6}" cy="${56-i*7}" rx="2.4" ry="4.4" transform="rotate(${30-i*12} ${74+i*0.6} ${56-i*7})"/>`).join('')}</g>`;
function cuCoinWords(n,c){const K=c.coin,sub=K.dk==='s'&&c.sn>1,den=K.den||1;return {den,unit:sub?(den===1?c.su:plural(c.su)):(den===1?c.nm.split(' ').pop():c.pl.split(' ').pop()),yr:K.yr&&c.year?String(c.year):''};}
/* the coin's face (obverse): the device, the inscription round the top, the value, the legend round the foot */
function cuCoinSVG0(n,c,o){
  o=o||{};const id='cuc'+(++cuSeq),K=c.coin,B=cuCoinBase(id,n,c,o),{deep,dev,hole}=B,{den,unit,yr}=cuCoinWords(n,c);
  const ins=(K.ins||n.name||'').toUpperCase().slice(0,28),arms=cuArmsOf(n);
  let emb='';
  /* a holed coin has no device, and its value sits lower, clear of the hole */
  if(hole)emb='';
  else if(K.emb==='arms'&&arms)emb=cuNest(czArmsSVG(arms),45,30,30,36);
  else if(K.emb==='flag'){const e=n.flag&&n.flag.e&&n.flag.e!=='none'?n.flag.e:'star';emb=cuNest(flagSVG({p:'plain',c:[B.inner,B.inner,B.inner],e,ec:dev},''),36,30,48,32);}
  else if(K.emb==='portrait'){const s=cuSubject(n,Object.assign({},c,{note:Object.assign({},c.note,{por:'leader'})}),100,{});emb=s.k==='bust'?`<g transform="translate(60 25) scale(.4) translate(-48 -21)">${ptSilhouette(s,dev,'.9')}</g>`:'';}
  else if(K.emb==='wreath')emb=cuWreath(dev,47,1);
  else if(CU_FACE[K.emb])emb=CU_FACE[K.emb](dev,B.inner,deep);
  else emb=`<path d="M60 30l5.5 12.5 13.5.9-10.4 8.7 3.4 13.2L60 58.1l-12 7.2 3.4-13.2-10.4-8.7 13.5-.9z" fill="${dev}" opacity=".75"/>`;
  /* the 50 can carry an enamel inlay in full colour: the flag or the arms */
  if(!hole&&den===50&&K.enm){const q='cun'+(++cuSeq);emb=`<defs><clipPath id="${q}"><circle cx="60" cy="47" r="15"/></clipPath></defs><circle cx="60" cy="47" r="16.4" fill="${B.outer}" stroke="${deep}" stroke-width=".6"/><g clip-path="url(#${q})">${K.enm==='flag'?cuNest(flagSVG(n.flag,''),37,32,46,30):`<rect x="44" y="31" width="32" height="32" fill="#F6F1E2"/>${arms?cuNest(czArmsSVG(arms),48,33,24,29):''}`}</g><circle cx="60" cy="47" r="15" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>`;}
  const sz=+K.dsz||1,dy=+K.dy||0;if(emb&&(sz!==1||dy))emb=`<g transform="translate(60 ${cuR2(48+dy)}) scale(${sz}) translate(-60 -48)">${emb}</g>`;
  /* the privy mark and the mint's letter, small, either side of the value */
  const pv=K.pv&&!o.mini?cuPrivy(K.pv,87,77,deep):'',mm=K.mm&&!o.mini?`<text x="33" y="79" text-anchor="middle" font-family="${CU_F.m}" font-size="5" fill="${deep}">${esc(K.mm.charAt(0).toUpperCase())}</text>`:'';
  const cm=o.comm?(o.comm.ev||'').toUpperCase().slice(0,22):'';
  const leg=cm?cm+(yr?' · '+yr:''):K.lo?K.lo.toUpperCase()+(yr?' · '+yr:''):yr;
  /* the nation's name in its own script round the foot, with the year split either side of it, as dates often are on coins;
     a commemorative coin keeps its words */
  const own=!cm&&!o.mini?cuCoinScript(n,yr,deep,K.met==='bi'?44:39.6):'';
  return `<svg class="cu-coin${o.cls?' '+o.cls:''}" viewBox="0 0 120 120" role="img" aria-label="${esc(o.label||`A ${den} ${unit} coin of ${n.name}, ${CU_METALS[K.met]?CU_METALS[K.met][0].toLowerCase():'bimetallic'}`)}"><defs>${B.defs}
<path id="${id}a" d="M24 60a36 36 0 0 1 72 0"/><path id="${id}b" d="M20 62a40 40 0 0 0 80 0"/></defs>
${B.disc}${cuCoinField(K.fld,String(n.seed||n.name||''),deep,o.mini)}${emb&&B.devA?`<g${B.devA}>${emb}</g>`:emb}${pv}${mm}<text font-family="${CU_F.t}" font-size="${ins.length>16?6.2:7.4}" letter-spacing="1" fill="${deep}"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${esc(ins)}</textPath></text>
<text x="60" y="${hole?85:82}" text-anchor="middle" font-family="${CU_F.d}" font-weight="700" font-size="${hole?14:17}" fill="${deep}">${den}</text>
<text x="60" y="${hole?93:91}" text-anchor="middle" font-family="${CU_F.t}" font-size="5.6" letter-spacing=".6" fill="${deep}">${esc(String(unit).toUpperCase().slice(0,16))}</text>
${own||(leg?`<text font-family="${CU_F.m}" font-size="${leg.length>20?4.6:6}" fill="${deep}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${esc(leg)}</textPath></text>`:'')}
${o.mini?'':B.over}</svg>`;
}
/* R: the middle of the band it stands in, inside the rim, or on the ring of a coin of two metals */
function cuCoinScript(n,yr,ink,R){
  const sp=scrFor(n,'coin');if(!sp)return '';const at=a=>[60+R*Math.cos(a*Math.PI/180),60+R*Math.sin(a*Math.PI/180)],y=String(yr||''),half=y.length===4?[y.slice(0,2),y.slice(2)]:null,q=(t,a)=>{const [x,v]=at(a);return `<text x="${cuR2(x)}" y="${cuR2(v)}" dy="1.7" text-anchor="middle" transform="rotate(${a-90} ${cuR2(x)} ${cuR2(v)})" font-family="${CU_F.m}" font-size="5" fill="${ink}">${t}</text>`;};
  const art=scrCurve({...sp,fx:''},n.name,u=>at(half?146-112*u:158-136*u),R>42?6.6:5.5,R*(half?1.75:2.2),ink);return art?`<g><title>${esc(n.name)}</title>${art}${half?q(half[0],156)+q(half[1],24):''}</g>`:'';
}
/* the coin's other face (reverse, coin.rev): the value large, in a wreath, under the star of state, the arms or the
   national animal, with the currency's name round the top */
function cuCoinBackSVG(n,c,o){return cuWith(n,c,()=>cuCoinBackSVG0(n,c,o||{}));}
function cuCoinBackSVG0(n,c,o){
  const id='cur'+(++cuSeq),K=c.coin,B=cuCoinBase(id,n,c,o),{deep,dev,hole}=B,{den,unit,yr}=cuCoinWords(n,c),rev=cuHas(CU_REVS,K.rev)?K.rev:'value',nm=c.nm.toUpperCase().slice(0,26);
  let mid='';const vy=hole?88:rev==='value'?72:rev==='wreath'?67:82,fs=hole?14:rev==='value'?32:rev==='wreath'?22:17;
  if(!hole){if(rev==='wreath')mid=cuWreath(dev,58,1.25);else if(rev==='star')mid=`<path d="${czStarPts(60,46,5,15,6.4,-90)}" fill="${dev}" opacity=".8"/>`;else if(rev==='arms'&&cuArmsOf(n))mid=cuNest(czArmsSVG(cuArmsOf(n)),45,26,30,36);else if(rev==='animal')mid=cuBeastArt(id+'b',n.animal,dev,B.inner,60,46,40,1,1);}
  return `<svg class="cu-coin cu-coin-b${o.cls?' '+o.cls:''}" viewBox="0 0 120 120" role="img" aria-label="${esc(o.label||`The other side of the ${den} ${unit} coin of ${n.name}`)}"><defs>${B.defs}<path id="${id}a" d="M24 60a36 36 0 0 1 72 0"/><path id="${id}b" d="M20 62a40 40 0 0 0 80 0"/></defs>
${B.disc}${cuCoinField(K.fld,String(n.seed||n.name||'')+':r',deep,o.mini)}${mid&&B.devA?`<g${B.devA}>${mid}</g>`:mid}<text font-family="${CU_F.t}" font-size="${nm.length>16?6:7}" letter-spacing="1" fill="${deep}"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${esc(nm)}</textPath></text>
<text x="60" y="${vy}" text-anchor="middle" font-family="${CU_F.d}" font-weight="700" font-size="${fs}" fill="${deep}">${den}</text>
<text x="60" y="${vy+9}" text-anchor="middle" font-family="${CU_F.t}" font-size="5.4" letter-spacing=".6" fill="${deep}">${esc(String(unit).toUpperCase().slice(0,16))}</text>
${yr?`<text font-family="${CU_F.m}" font-size="6" fill="${deep}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${yr}</textPath></text>`:''}
${o.mini?'':B.over}</svg>`;
}

/* ── the Bureau ── */
/* the Bureau's coin, in the corner of the title (redrawn 13 December 2026): a struck gold piece with a reeded edge,
   FOREIGN EXCHANGE BUREAU and the region's name round the rim, and two arrows of exchange round the currency sign,
   engraved (a dark cut over a light edge) on a sunray field; a glint crosses it when the title is pointed at */
function cuSeal(){
  const rg=String(REGION||'').toUpperCase(),fs=clamp(104/Math.max(8,rg.length)/0.82,4.6,6.4).toFixed(2);
  const emb='<circle cx="60" cy="60" r="7"/><path d="M64.95 55.05 67.78 52.22M55.05 55.05 52.22 52.22M55.05 64.95 52.22 67.78M64.95 64.95 67.78 67.78M41.2 53.2A20 20 0 0 1 77.3 50M71.8 47.4 77.3 50 77.8 43.9M78.8 66.8A20 20 0 0 1 42.7 70M48.2 72.6 42.7 70 42.2 76.1"/>';
  const star=x=>`<path d="M${x} 56.4l1.05 2.45 2.6.22-1.98 1.7.6 2.55-2.27-1.38-2.27 1.38.6-2.55-1.98-1.7 2.6-.22z"/>`;
  const cut=`<circle cx="60" cy="60" r="37.2" fill="none" stroke-width=".9"/><circle cx="60" cy="60" r="34.6" fill="none" stroke-width=".7" stroke-dasharray=".6 1.7"/>
    <g fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${emb}</g>
    <g stroke="none"><text font-size="6.2" letter-spacing="1.05"><textPath href="#cus-t" startOffset="50%" text-anchor="middle">FOREIGN EXCHANGE BUREAU</textPath></text><text font-size="${fs}" letter-spacing="1"><textPath href="#cus-b" startOffset="50%" text-anchor="middle">${esc(rg)}</textPath></text>${star(15.4)}${star(104.6)}</g>`;
  return `<svg class="cu-seal" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="cus-rim" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff7cf"/><stop offset=".28" stop-color="#f1cf62"/><stop offset=".66" stop-color="#c3902a"/><stop offset="1" stop-color="#6f4b0e"/></radialGradient>
    <radialGradient id="cus-fld" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f9e59a"/><stop offset=".5" stop-color="#e0b44b"/><stop offset="1" stop-color="#a87a22"/></radialGradient>
    <radialGradient id="cus-sh"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="cus-gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="cus-clip"><circle cx="60" cy="60" r="58"/></clipPath>
    <path id="cus-t" d="M18 60A42 42 0 0 1 102 60"/><path id="cus-b" d="M13.5 60A46.5 46.5 0 0 0 106.5 60"/></defs>
    <circle cx="60" cy="60" r="58" fill="url(#cus-rim)"/>
    <circle cx="60" cy="60" r="56.4" fill="none" stroke="#6a480c" stroke-opacity=".5" stroke-width="2.6" stroke-dasharray="1.05 1.45"/>
    <circle cx="60" cy="60" r="52.6" fill="#7a5512"/><circle cx="60" cy="60" r="51.6" fill="url(#cus-fld)" stroke="#fff3c2" stroke-opacity=".6" stroke-width=".7"/>
    <circle cx="60" cy="60" r="21.5" fill="none" stroke="#7a5512" stroke-opacity=".16" stroke-width="23" stroke-dasharray=".4 1.85"/>
    <g class="cus-eng" style="font-family:var(--f-roman,Georgia,serif);font-weight:700">
      <g fill="#fff4c9" stroke="#fff4c9" opacity=".8" transform="translate(.5 .6)">${cut}</g>
      <g fill="#5a3b07" stroke="#5a3b07">${cut}</g></g>
    <ellipse cx="42" cy="34" rx="34" ry="15" transform="rotate(-35 42 34)" fill="url(#cus-sh)"/>
    <g clip-path="url(#cus-clip)"><g transform="rotate(25 60 60)"><rect class="cus-glint" x="-70" y="-30" width="36" height="180" fill="url(#cus-gl)"/></g></g></svg>`;
}
function cuMeter(v,lbl){const w=clamp(+v||0,0,100);return `<span class="cu-meter" role="img" aria-label="${esc(lbl+': '+Math.round(w)+' out of 100')}"><i style="width:${w.toFixed(1)}%"></i></span>`;}
function cuSorted(rows){
  const k=CU.ui.sort,d=CU.ui.dir,val=r=>{const e=r.e;if(k==='name')return r.c.nm.toLowerCase();if(!e)return null;
    return k==='move'?e.d7:k==='prestige'?e.p:k==='stab'?e.sd:k==='rank'?e.r:e.p;};
  return rows.slice().sort((a,b)=>{const x=val(a),y=val(b);if(x==null&&y==null)return a.c.nm<b.c.nm?-1:1;if(x==null)return 1;if(y==null)return -1;
    if(typeof x==='string')return d*(x<y?-1:x>y?1:0);return d*(x-y)||(a.c.nm<b.c.nm?-1:1);});
}
/*@lazy-page pages*/
function cuView(now){
  const n=S.nation;if(!n)return '';cuLoad();tutMark('x');
  const P=CU.pub,me=myId(),mc=cuOf(n),me0=cuE(me),rows=cuList(),rated=rows.filter(r=>r.e),fin=pgAvailable(n,'finance',now);
  /* with finance open, the date and the next publication are in the strip under the title (fxbTicker) */
  const head=`<header class="vh cu-head"><div class="cu-head-t"><p class="eyebrow">Ministry of Finance</p><h1>Foreign Exchange Bureau</h1><p>The official exchange rates of the currencies of ${esc(REGION)}, and how far each one is trusted. Every rate is quoted in the ${esc(cuUnit())}, the region’s common accounting unit, and published once a day from the nations’ own economies.</p>
    ${P&&!fin?`<p class="hint">Rates of ${esc(fmtDate(Date.parse(P.day+'T12:00:00Z')))} · ${rated.length} currencies · the next publication follows midnight UTC</p>`:''}</div>${cuSeal()}</header>`;
  if(!P){
    const off=S.mode==='local'||!S.db;
    /* the vault, travel and union work without a rate: their cards stay (fxbLevers) */
    return head+cuConnections(n,null,now)+(fin&&typeof fxbLevers==='function'?fxbLevers(n,null,now):'')+`<div class="paper cu-empty"><p class="cu-empty-h">${off?'The Bureau needs a connection to the region':CU.busy||Date.now()-CU.tried<4000?'Fetching today’s rates…':'No rates have been published yet'}</p><p>${off?'Exchange rates are published by the region, once a day. They appear here when the game is connected.':'The Bureau publishes the region’s rates once a day, shortly after midnight UTC. Your currency is already registered; its first rate arrives with the next publication.'}</p>
      <p><button class="btn ghost" data-act="go" data-v="customise">Design your currency</button></p></div>`;
  }
  const u=CU.ui,top=rated.slice().sort((a,b)=>a.e.r-b.e.r).map(r=>r.x.me?me:r.x.id);
  if(!u.from||!rows.some(r=>(r.x.me?me:r.x.id)===u.from))u.from=me0?me:top[0]||me;
  if(!u.to||u.to===u.from||!rows.some(r=>(r.x.me?me:r.x.id)===u.to)){const t=rated.filter(r=>(r.x.me?me:r.x.id)!==u.from).sort((a,b)=>a.e.r-b.e.r)[0];u.to=t?(t.x.me?me:t.x.id):'';}
  if(!fin)return head+pgBasicCurrency(n,mc,me0)+cuConverter(rows);
  /* the page in three tabs, with the strip, the cards and the side panel (game/parts/js/2026-12-13-fx-bureau-redesign.js) */
  return head+fxbPage(n,mc,me0,rows,rated,now);
}
function cuOpt(r,sel){const id=r.x.me?myId():r.x.id;return `<option value="${esc(id)}"${id===sel?' selected':''}${r.e?'':' disabled'}>${esc(r.c.cd)} · ${esc(r.c.nm)}${r.x.me?' (yours)':''}${r.e?'':' (rated from tomorrow)'}</option>`;}
function cuConvOut(){
  const u=CU.ui,rows=cuList(),find=id=>rows.find(r=>(r.x.me?myId():r.x.id)===id),A=find(u.from),B=find(u.to);
  if(!A||!B||!A.e||!B.e)return `<p class="hint">Choose two rated currencies.</p>`;
  const amt=cuParseAmt(u.amt),r=cuRate(A.e.v,B.e.v);
  if(!isFinite(amt)||amt<0)return `<p class="cu-res">Enter an amount of ${esc(A.c.pl)}.</p>`;
  const out=amt*r,ok=isFinite(out);
  return `<p class="cu-res"><span class="cu-res-a">${cuAmtH(amt,A.c)} <span class="cu-res-n">${esc(amt===1?A.c.nm:A.c.pl)}</span></span><span class="cu-res-eq" aria-hidden="true">=</span><span class="cu-res-b">${ok?cuAmtH(out,B.c):'too large to count'} <span class="cu-res-n">${esc(Math.abs(out-1)<1e-12?B.c.nm:B.c.pl)}</span></span></p>
  <p class="cu-rates">1 ${esc(A.c.cd)} = ${esc(cuFig(r,A.c.nf))} ${esc(B.c.cd)} · 1 ${esc(B.c.cd)} = ${esc(cuFig(1/r,B.c.nf))} ${esc(A.c.cd)}</p>
  <div class="cu-vs"><span>${cuFlag(A.x.n,'')} ${esc(A.c.cd)} ${cuBadge(A.e.p)}</span><span>${cuFlag(B.x.n,'')} ${esc(B.c.cd)} ${cuBadge(B.e.p)}</span></div>
  <p class="cu-why">${cuVersus(A.c,B.c,A.e,B.e)}</p>`;
}
/* the converter on its own (the early page) and, in the Bureau's Markets tab, beside the chart (fxbPair) */
function cuConverter(rows){return `<section class="section cu-conv paper"><h2 class="h2">Currency converter</h2>${cuConvForm(rows)}</section>`;}
function cuConvForm(rows){
  const u=CU.ui,find=id=>rows.find(r=>(r.x.me?myId():r.x.id)===id),A=find(u.from),B=find(u.to),srt=rows.slice().sort((a,b)=>a.c.cd<b.c.cd?-1:1);
  return `<div class="cu-conv-g">
    <div class="field"><label for="cu-amt">Amount</label><input class="input" id="cu-amt" inputmode="decimal" autocomplete="off" value="${esc(u.amt)}" aria-describedby="cu-out"></div>
    <div class="field"><label for="cu-from">From</label><div class="cu-sel">${A?cuFlag(A.x.n,''):''}<select class="input" id="cu-from" data-cu-sel="from">${srt.map(r=>cuOpt(r,u.from)).join('')}</select></div></div>
    <button type="button" class="btn ghost cu-swap" data-act="cu-swap" aria-label="Swap the two currencies"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg></button>
    <div class="field"><label for="cu-to">To</label><div class="cu-sel">${B?cuFlag(B.x.n,''):''}<select class="input" id="cu-to" data-cu-sel="to">${srt.map(r=>cuOpt(r,u.to)).join('')}</select></div></div>
  </div><div id="cu-out" class="cu-out" aria-live="polite">${cuConvOut()}</div>`;
}
/* every currency of the region in one table, most trusted first (it was a ranking and a directory of the same rows):
   the top ten, or all; a currency's name opens its side panel (fxbPanel) */
function cuDirectory(rows,mc,me0){
  const th=(k,l,cls)=>`<th class="${cls||''}" aria-sort="${CU.ui.sort===k?(CU.ui.dir>0?'ascending':'descending'):'none'}"><button type="button" class="cu-th" data-act="cu-sort" data-k="${k}">${l}${CU.ui.sort===k?(CU.ui.dir>0?' ▲':' ▼'):''}</button></th>`;
  const me=myId(),all=cuSorted(rows),show=CU.ui.all?all:all.slice(0,10),body=show.map(r=>{const e=r.e,mine=r.x.me,id=mine?me:r.x.id,rt=e&&me0?cuRate(e.v,me0.v):null;
    return `<tr class="${mine?'me':''}"><td class="c-num cu-rk${e&&e.r===1?' top':''}">${e?e.r:''}</td><td><span class="nm">${cuFlag(r.x.n)}<span class="cu-dn"><button type="button" class="linkish" data-act="fxb-panel" data-id="${esc(id)}" aria-haspopup="dialog">${mine?`<b>${esc(r.c.nm)}</b>`:esc(r.c.nm)}</button><span class="hint">${esc(r.c.cd)} · ${esc(r.c.sy)} · ${esc(r.x.n.name)}${mine?' · yours':r.x.npc?' · computer-run':''}</span></span></span></td>
      <td class="c-num">${e?(mine?'—':rt?`1 ${esc(r.c.cd)} = ${esc(cuFig(rt,mc.nf))} ${esc(mc.cd)}`:'—'):'<span class="hint">From tomorrow</span>'}</td>
      <td class="c-num ${e?cuCls(e.d1):''}">${e?cuPct(e.d1):''}</td><td class="c-num cu-hide-s ${e?cuCls(e.d7):''}">${e?cuPct(e.d7):''}</td>
      <td class="cu-hide-s">${e?cuMeter(e.s,'Economic strength of the '+r.c.nm):''}</td><td class="cu-hide-s c-num">${e&&e.sd!=null?fmt1(e.sd)+'%':'—'}</td>
      <td>${e?cuBadge(e.p):''}</td></tr>`;}).join('');
  return `<section class="section paper fxb-card fxb-table" id="fxb-table"><h2 class="h2">Currencies of ${esc(REGION)}</h2>
  <p class="hint cu-sub">Ranked by Currency Prestige, never by exchange value: a currency worth many units of another is not, for that, more trusted. Rates are against ${me0?'your '+esc(mc.nm):'the '+esc(cuUnit())}; stability is the typical day-to-day swing of the rate, and lower is steadier. Choose a currency for its details.</p>
  <div class="tbl-wrap"><table class="tbl cu-tbl"><caption class="cz-sr">Currencies of ${esc(REGION)}</caption><thead><tr>${th('rank','Rank','c-num')}${th('name','Currency')}<th class="c-num">${me0?'Against yours':'Rate'}</th><th class="c-num">24 h</th>${th('move','7 days','c-num cu-hide-s')}<th class="cu-hide-s">Strength</th>${th('stab','Stability','c-num cu-hide-s')}${th('prestige','Prestige')}</tr></thead><tbody>${body}</tbody></table></div>
  ${all.length>10?`<p class="more-row"><button type="button" class="linkish small" data-act="cu-all">${CU.ui.all?'Show the top ten':'Show all '+all.length}</button></p>`:''}</section>`;
}
const CU_RANGES=[['7','7 days'],['30','30 days'],['90','90 days'],['365','One year'],['all','All']];
function cuSeries(){
  const u=CU.ui,rate=u.mode==='rate',ha=cuHist(u.from),hb=rate?cuHist(u.to):[];
  if(!ha||!hb)return null;
  let pts;
  if(rate){const m=new Map(hb.map(h=>[h.d,h.v]));pts=ha.filter(h=>m.has(h.d)).map(h=>({d:h.d,y:h.v/m.get(h.d)}));}
  else pts=ha.filter(h=>isFinite(h.p)).map(h=>({d:h.d,y:h.p}));
  if(u.range!=='all'){const from=new Date(Date.now()-(+u.range)*DAY).toISOString().slice(0,10);pts=pts.filter(p=>p.d>=from);}
  return pts;
}
/* the converter's pair charted: the inside of the chart's half of the Markets tab's first card (fxbPair) */
function cuHistBody(rows){
  const u=CU.ui,find=id=>rows.find(r=>(r.x.me?myId():r.x.id)===id),A=find(u.from),B=find(u.to);
  if(!A||!B)return '';
  const pts=cuSeries(),rate=u.mode==='rate',fmtY=y=>rate?cuFig(y,A.c.nf):fmt1(y);
  const title=rate?`1 ${A.c.cd} in ${B.c.pl}`:`Currency Prestige of the ${A.c.nm}`;
  let chart;
  if(!pts)chart=`<p class="hint cu-chart-msg">Reading the Bureau’s records…</p>`;
  else if(pts.length<2)chart=`<p class="hint cu-chart-msg">${pts.length?'One day':'No day'} of history in this range. The Bureau keeps a record from the first day it rated ${rate?'both currencies':'a currency'}, and shows nothing it does not have.</p>`;
  else{
    const ys=pts.map(p=>p.y);let lo=Math.min(...ys),hi=Math.max(...ys);
    if(!rate){lo=Math.max(0,Math.floor((lo-5)/10)*10);hi=Math.min(100,Math.ceil((hi+5)/10)*10);}
    else{const pad=(hi-lo)*0.12||hi*0.01||1;lo-=pad;hi+=pad;if(lo<0)lo=0;}
    const X=i=>(i/(pts.length-1)*600).toFixed(2),Y=y=>(200-(y-lo)/(hi-lo||1)*200).toFixed(2),line=pts.map((p,i)=>(i?'L':'M')+X(i)+' '+Y(p.y)).join('');
    const bands=rate?'':[20,40,60,80].filter(b=>b>lo&&b<hi).map(b=>`<line x1="0" x2="600" y1="${Y(b)}" y2="${Y(b)}" class="cu-band"/>`).join('');
    const first=pts[0],last=pts[pts.length-1],ch=rate?(last.y/first.y-1)*100:last.y-first.y;
    CU.chart={pts,lab:pts.map(p=>fmtDate(Date.parse(p.d+'T12:00:00Z'))+': '+(rate?`1 ${A.c.cd} = ${fmtY(p.y)} ${B.c.cd}`:fmtY(p.y)+' out of 100, '+CU_TIERS[cuTier(p.y)]))};
    chart=`<div class="cu-chart ${rate?'rate':'pres'}" data-cu-chart="1"><span class="cu-yl top">${esc(fmtY(hi))}</span><span class="cu-yl bot">${esc(fmtY(lo))}</span>
      <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">${bands}<path d="${line}" class="cu-line" vector-effect="non-scaling-stroke"/></svg>
      <span class="cu-dot" style="left:100%;top:${(Y(last.y)/2).toFixed(1)}%"></span><span class="cu-x" hidden></span><span class="cu-tip" hidden></span></div>
      <div class="cu-xl"><span>${esc(fmtDate(Date.parse(first.d+'T12:00:00Z')))}</span><span>${esc(fmtDate(Date.parse(last.d+'T12:00:00Z')))}</span></div>
      <p class="cu-chart-sum">${esc(pts.length)} days. ${rate?`From ${esc(fmtY(first.y))} to ${esc(fmtY(last.y))} ${esc(B.c.cd)}, <span class="${cuCls(ch)}">${cuPct(ch)}</span>.`:`From ${esc(fmtY(first.y))} to ${esc(fmtY(last.y))}, <span class="${cuCls(ch)}">${cuPts(ch)} points</span>.`}</p>
      <table class="cz-sr"><caption>${esc(title)}</caption><tbody>${pts.slice(-60).map(p=>`<tr><th>${esc(p.d)}</th><td>${esc(fmtY(p.y))}</td></tr>`).join('')}</tbody></table>`;
  }
  return `<div class="cu-hist-h"><h3 class="lbl-h">History</h3>
    <div class="seg" role="group" aria-label="What to chart">${[['rate','Exchange rate'],['pres','Currency prestige']].map(([k,l])=>`<button type="button" class="seg-b${u.mode===k?' on':''}" data-act="cu-mode" data-v="${k}" aria-pressed="${u.mode===k}">${l}</button>`).join('')}</div></div>
    <p class="cu-chart-t">${esc(title)}</p>
    <div class="seg cu-ranges" role="group" aria-label="Period">${CU_RANGES.map(([k,l])=>`<button type="button" class="seg-b${u.range===k?' on':''}" data-act="cu-range" data-v="${k}" aria-pressed="${u.range===k}">${l}</button>`).join('')}</div>
    ${chart}`;
}
/* milestones: what the Bureau recorded, newest first */
/* plain text: escape it where it goes into a page */
function cuMileText(id,code,arg,nm,regName){
  const t=CU_TIERS[clamp(+arg||0,0,4)];
  switch(code){
    case 'tu':return `The ${nm} has entered the ${t} currency classification.`;
    case 'td':return `The ${nm} has fallen into the ${t} classification${+arg<=1?' following prolonged economic instability':' as confidence eased'}.`;
    case 'top':return `The ${nm} has become the most trusted currency in ${regName}.`;
    case 't5':return `The ${nm} has become one of the five most trusted currencies in ${regName}.`;
    case 'hi':return `The ${nm} reached its highest value in ninety days.`;
    case 'lo':return `The ${nm} fell to its lowest value in ninety days.`;
    default:return '';
  }
}
function cuMiles(){
  const ev=(CU.pub&&CU.pub.ev||[]).slice().reverse().slice(0,12),me=myId();
  const nm=id=>{const x=id===me?{n:S.nation}:findNation(id);return x?cuOf(x.n).nm:'';};
  const li=ev.map(([d,id,code,arg])=>{const t=cuMileText(id,code,arg,nm(id),REG.name);return t&&nm(id)?`<li><span class="tl-y">${esc(fmtDate(d*DAY))}</span><span>${esc(t)}</span></li>`:'';}).join('');
  return `<section class="section paper fxb-card" id="fxb-miles"><h2 class="h2">Recorded milestones</h2>${li?`<ul class="cu-miles">${li}</ul>`:'<p class="hint">Nothing recorded yet. The Bureau records a currency entering or leaving a classification, joining the five most trusted or reaching the top, and its highest or lowest value in ninety days.</p>'}</section>`;
}
function cuHow(){
  const tr=CU_TIERS.map((t,i)=>`<tr><td>${i*20}–${i===4?100:i*20+19}</td><td>${cuBadge(i*20+10)}</td><td>${esc(CU_TIER_MEAN[i])}</td></tr>`).join('');
  return `<section class="section" id="fxb-how"><details class="cu-how paper"><summary><span class="h2">How the Bureau sets rates and prestige</span></summary>
  <p><b>Exchange value.</b> Each day the Bureau works out a currency’s economic strength from its nation’s real figures: productivity, the output per person the Statistics page shows (${CU_VW.prod}%), economic growth (${CU_VW.gro}%), government stability and confidence, which includes stable prices and peace (${CU_VW.stab}%), trade in live deals (${CU_VW.trade}%) and development and diversification (${CU_VW.dev}%). Strength sets how far the currency stands above or below its nominal denomination, which the Bureau fixed when the currency was registered. One unit of A buys V(A) ÷ V(B) units of B, so every rate, inverse and cross rate agrees. Strength moves a little each day, and a value never moves more than 3% in a day; with a Central Bank, half as far.</p>
  <p><b>Currency Prestige</b> is separate: how stable and credible the currency is, from economic stability and resilience (${CU_PW.econ}%), stable government and institutions (${CU_PW.gov}%), the currency’s own day-to-day steadiness (${CU_PW.vol}%), trade participation (${CU_PW.trade}%), productivity and development (${CU_PW.prod}%) and monetary and fiscal credibility: inflation, public debt, the credit rating, the central bank’s independence and the gold in its vault (${CU_PW.mon}%). It never looks at the exchange value. It moves at most 1.5 points up or 2 down a day (more in a real crisis, such as a new war), and a young currency is trusted only so far until its nation is 180 days old.</p>
  <p>Names, symbols and designs change nothing; nor does any purchase. New resource quotes use relative economic strength, with an adjustment of up to 8%: a stronger currency buys imports with fewer exports, while a weaker currency makes its exports cheaper to foreign buyers. The Board of Trade suggests these terms to players and computer-run nations use them when deciding whether to accept. Signed quantities stay fixed. Counterfeit notes add a temporary 4% verification premium to new import quotes, halved by Counter-Intelligence and halved again by a Central Bank; incidents never stack. While active, they also reduce the monetary credibility factor by 8 points at the daily publication, cut by the same defences. Changing the design never improves security or the rate.</p>
  <div class="tbl-wrap"><table class="tbl cu-tiers"><thead><tr><th>Score</th><th>Classification</th><th>Meaning</th></tr></thead><tbody>${tr}</tbody></table></div></details></section>`;
}

/* ── currencies in trade, policy and national identity ── */
/* Quotations use economic strength, never the arbitrary size of a currency unit. Both sides use the
   same ratio; the signed resource quantities remain the contract. Missing daily ratings are neutral. */
function cuQuoteFactor(a,b,ar=0,br=0){
  const strength=e=>e&&Number.isFinite(e.s)?clamp(e.s,0,100):50;
  return Math.exp(clamp((strength(b)-strength(a))*0.001,-Math.log(1.08),Math.log(1.08)))*(1+ar)/(1+br);
}
function cuCounterfeit(id,n,now){
  if(!n)return null;
  const hits=cvIndex().all.filter(e=>e.by!==id&&e.ok&&e.op.k==='c'&&e.op.tg===id&&e.op.t<=now&&now-e.op.t<DAY&&e.op.t>(n.founded||0)&&e.op.t>=(n.mvAt||0));
  if(!hits.length)return null;
  return {until:Math.max(...hits.map(e=>e.op.t+DAY)),risk:n.policies.counterIntel?0.02:0.04,penalty:n.policies.counterIntel?4:8};
}
/* a planted report (covert kind r) within the day: the credit rating a notch lower, and a premium on new import quotes */
function cuDowngrade(id,n,now){
  if(!n||!n.policies)return null;let hits=[];try{hits=cvIndex().all.filter(e=>e.by!==id&&e.ok&&e.op.k==='r'&&e.op.tg===id&&e.op.t<=now&&now-e.op.t<DAY&&e.op.t>(n.founded||0)&&e.op.t>=(n.mvAt||0));}catch(e){hits=[];}
  if(!hits.length)return null;return {until:Math.max(...hits.map(e=>e.op.t+DAY)),risk:n.policies.counterIntel?0.015:0.03};
}
function cuDgPct(n){return n&&n.policies&&n.policies.counterIntel?1.5:3;}
function cuTradeQuote(a,b,now=Date.now()){
  const A=findNation(a),B=findNation(b),ca=cuCounterfeit(a,A&&A.n,now),cb=cuCounterfeit(b,B&&B.n,now),da=cuDowngrade(a,A&&A.n,now),db=cuDowngrade(b,B&&B.n,now);
  return {factor:cuQuoteFactor(cuE(a),cuE(b),(ca?ca.risk:0)+(da?da.risk:0),(cb?cb.risk:0)+(db?db.risk:0)),ca,cb,da,db,rated:!!(cuE(a)&&cuE(b))};
}
function cuTradeText(id){
  const q=cuTradeQuote(myId(),id),pct=(q.factor-1)*100;
  return `Currency-adjusted reference: ${Math.abs(pct)<0.05?'world-price terms':Math.abs(pct).toFixed(1)+'% '+(pct<0?'fewer':'more')+' exports for the same imports'}.${q.rated?'':' Unrated currencies use neutral strength until publication.'}${q.ca?' Your currency is undergoing temporary counterfeit checks.':''}${q.cb?' Your partner’s currency is undergoing temporary counterfeit checks.':''} These terms are fixed when signed; player nations may negotiate.`;
}
/* The same monetary factor as the daily job. Keep parity covered in test/fx.test.mjs. This is a
   policy signal, not a prediction of the full prestige score (age, trade and history also matter). */
function cuPolicySignal(n){
  const s=n.s,p=n.policies||{},infl=inflOf(s,p),debt=debtOf(n,s,p),credit=creditOf(debt,s),scores={AAA:100,AA:85,A:70,BBB:55,BB:38,B:20,CCC:0};
  const mon=clamp(0.35*clamp(100-(infl-2)*8,0,100)+0.30*clamp(100-(debt-30)*0.6,0,100)+0.35*scores[credit]+(p.centralBankIndependence?12:0)-(p.peoplesBank?3:0)+(p.oilFund?5:0)+(typeof cuVaultPts==='function'?cuVaultPts(n,Date.now()):0),0,100);
  return {infl,debt,credit,mon,income:income(s),jobs:unempOf(s,p)};
}
function cuPolicyChange(old,n){
  const a=cuPolicySignal(old),b=cuPolicySignal(n),parts=[];
  const delta=(label,v,unit)=>{if(Math.abs(v)>=0.05)parts.push(label+' '+(v>0?'+':'−')+Math.abs(v).toFixed(1)+unit);};
  const op=old.policies||{},np=n.policies||{};
  for(const k of ['centralBankIndependence','peoplesBank','oilFund','importTariffs','priceCaps','cashless'])if(!!op[k]!==!!np[k])parts.push(POLICIES[k][0]+(np[k]?' enacted':' repealed'));
  delta('monetary credibility',b.mon-a.mon,' points');delta('inflation',b.infl-a.infl,' percentage points');delta('debt/GDP',b.debt-a.debt,' percentage points');
  if(a.credit!==b.credit)parts.push('credit rating '+a.credit+' → '+b.credit);
  delta('income per person',(b.income/a.income-1)*100,'%');delta('unemployment',b.jobs-a.jobs,' percentage points');
  return parts.length?cap1(parts.join('; '))+'.':'';
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!old||!n||n.npc||old.reg!==n.reg)return [];
  const prev=(old.answered||[]).slice(-1)[0],last=(n.answered||[]).slice(-1)[0],edict=last&&last.o>=0&&(!prev||last.t!==prev.t||last.id!==prev.id);
  const policy=JSON.stringify(old.policies)!==JSON.stringify(n.policies),budget=JSON.stringify(old.budget)!==JSON.stringify(n.budget);
  if(!edict&&!policy&&!budget)return [];
  const text=cuPolicyChange(old,n);if(!text)return [];
  const title=edict&&ISSUE_BY_ID[last.id]?fill(ISSUE_BY_ID[last.id].t,n):budget?'Budget decision':'Government policy';
  n.cuJournal=(old.cuJournal||[]).concat({t:edict?last.t:now,title:String(title).slice(0,180),text}).slice(-8);
  return [];
});
NORM_HOOKS.push((n,d)=>{
  if(Array.isArray(d.cuJournal))n.cuJournal=d.cuJournal.filter(x=>x&&Number.isFinite(x.t)&&typeof x.title==='string'&&typeof x.text==='string').slice(-8).map(x=>({t:x.t,title:x.title.slice(0,180),text:x.text.slice(0,1200)}));
});
/* the six monetary laws and what each does to the currency (the Bureau lists them all, in force or not) */
const CU_LAWS=[['centralBankIndependence','Adds 12 to monetary credibility.'],['peoplesBank','Subtracts 3 from monetary credibility.'],['oilFund','Cuts debt/GDP by 15 percentage points and adds 5 to monetary credibility.'],['priceCaps','Cuts modelled inflation by 0.6 percentage points.'],['cashless','Cuts modelled inflation by 0.3 percentage points.'],['importTariffs','Subtracts 8 from the trade strength factor and cuts usable imports by 20%.']];
/* one change in a policy signal ("inflation +0.4 percentage points"), green when it helps the currency, red when it
   hurts, plain when it is neither */
function cuSigChip(s){
  const m=/^(.*?) ([+−])\d/.exec(s),cr=/credit rating (\w+) → (\w+)/i.exec(s),o=['CCC','B','BB','BBB','A','AA','AAA'];let k='';
  if(cr)k=o.indexOf(cr[2])>o.indexOf(cr[1])?'up':'down';
  else if(m){const g=/monetary credibility|income per person/i.test(m[1])?m[2]==='+':/inflation|debt\/GDP|unemployment/i.test(m[1])?m[2]==='−':null;k=g==null?'':g?'up':'down';}
  return `<li class="cu-sg ${k}">${esc(s)}</li>`;
}
/* The X at work: today's strength, the four figures behind monetary credibility with where to change each, the
   monetary laws as a checklist and the policy signals as a timeline (the reasoning sits in a fold below the figures) */
function cuConnections(n,e,now){
  const a=cuPolicySignal(n),c=cuOf(n),cf=cuCounterfeit(myId(),n,now),mon=clamp(a.mon-(cf?cf.penalty:0),0,100),pol=n.policies||{};
  const go=(t,l)=>`<button type="button" class="linkish small" data-act="go" data-v="government" data-gv-tab="${t}">${l}</button>`;
  const tile=(l,v,s,lk)=>`<li class="cu-tile"><span class="cu-tile-l">${l}</span><span class="cu-tile-v">${v}</span><span class="cu-tile-s">${s}</span>${lk}</li>`;
  const tiles=tile('Monetary credibility',`${mon.toFixed(1)}<small>/100</small>`,`${cf?'After counterfeit checks. ':''}10% of the prestige target`,go('laws','Change it in Laws'))
    +tile('Inflation',`${a.infl.toFixed(1)}%`,'Price caps and cashless payments lower it',go('laws','Change it in Laws'))
    +tile('Public debt',`${a.debt.toFixed(1)}%<small> of GDP</small>`,'Welfare spending, tax and prosperity move it',go('budget','Change it in the Budget'))
    +tile('Credit rating',esc(a.credit),'Follows debt, prosperity and corruption',go('budget','Change it in the Budget'));
  const laws=CU_LAWS.map(([k,t])=>{const on=!!pol[k];return `<li class="${on?'on':''}"><span class="cu-law-m" aria-hidden="true">${on?'✓':''}</span><span><b>${esc(POLICIES[k]?POLICIES[k][0]:k)}</b> <span class="cu-law-st">${on?'In force':'Not in force'}</span><br><span class="hint">${esc(t)}</span></span></li>`;}).join('');
  const reports=(n.cuJournal||[]).slice().reverse();
  return `<section class="section paper fxb-card cu-connections" id="fxb-work"><h2 class="h2">The ${esc(c.nm)} at work</h2>
    <p>Today’s published economic strength: <b>${e?Math.round(e.s)+'/100':'awaiting its first rating'}</b>. It sets the terms of new resource quotes, up to 8% either way.</p>
    <p class="cu-work-acts"><button class="btn ghost" data-act="go" data-v="trade" data-t="floor">Negotiate resource trade</button> <button class="btn ghost" data-act="go" data-v="intel">Open Intelligence</button></p>
    ${cf?`<p class="war-msg"><b>Counterfeit alert.</b> Verification adds ${Math.round(cf.risk*1000)/10}% to new import quotes until ${esc(awayWhen(cf.until))}. Monetary credibility is temporarily reduced by ${cf.penalty} points. ${pol.counterIntel?'Counter-Intelligence is halving both effects.':'Counter-Intelligence halves both effects and makes agents easier to expose.'}${nbCfNote(n)} Multiple incidents cannot increase the penalty.</p>`:''}
    <h3 class="lbl-h">Policy and confidence</h3>
    <ul class="cu-tiles">${tiles}</ul>
    <details class="cu-more"><summary>How the policy signal works</summary>
      <p>Current policy signal: <b>${mon.toFixed(1)}/100 monetary credibility</b>${cf?' after counterfeit checks':''}. Inflation ${a.infl.toFixed(1)}%; public debt ${a.debt.toFixed(1)}% of GDP; credit rating ${esc(a.credit)}. This factor contributes 10% of the prestige target. The daily publication also weighs institutions, growth, trade and your track record, and changes gradually.</p>
      <p>New resource quotes use the difference between your strength and your partner’s, up to 8% either way. A stronger currency buys imports with fewer exports; a weaker one makes exports cheaper for foreign buyers. Signed daily quantities stay fixed.</p>
      <p class="hint">Welfare spending enters the debt calculation; tax, prosperity and corruption affect debt and credit. Edicts change these figures and the laws below. Note artwork and currency names give no economic or security bonus.</p></details>
    <h3 class="lbl-h">Monetary laws</h3>
    <ul class="cu-laws">${laws}</ul>
    <p>${go('laws','Open the laws')}</p>
    <h3 class="lbl-h">Recent policy signals</h3>
    ${reports.length?`<ol class="cu-tl">${reports.map(r=>{const t=String(r.text).replace(/\.$/,''),parts=t.indexOf('; ')>0?t.split('; '):[t];return `<li><span class="tl-y">${esc(fmtDate(r.t))}</span><div><b>${esc(r.title)}</b><ul class="cu-sgs">${parts.map(cuSigChip).join('')}</ul></div></li>`;}).join('')}</ol>`:'<p class="hint">Decisions that change monetary credibility, prices, debt, income or employment will appear here.</p>'}
  </section>`;
}
/* Stable prose selected from the nation's identity, then grounded in its actual policy, industry,
   note design and published rating. No invented history, and no new random choice on each redraw. */
function cuOverview(n){
  const c=cuOf(n),p=n.policies||{},signal=cuPolicySignal(n),seed=hash(String(n.seed||n.name)+'|currency-story'),pick=(xs,shift=0)=>xs[(seed>>>shift)%xs.length];
  const division=c.sn===1?`The ${c.nm} has no smaller subunit.`:`One ${c.nm} is divided into ${c.sn} ${plural(c.su)}.`;
  const opening=pick([`${n.name} conducts its daily business in ${c.pl}. ${division}`,`${c.pl} change hands in the markets of ${n.capital}. ${division}`, `The ${c.nm} (${c.cd}) is ${n.name}’s unit of account, from shop counters to ministerial budgets.`]);
  const institution=p.centralBankIndependence?`An independent central bank lends the ${c.nm} institutional weight.`:p.peoplesBank?`The People’s Bank puts public lending ahead of the monetary orthodoxy favoured by foreign currency dealers.`:p.oilFund?`The oil fund gives the Treasury a cushion against debt, tying confidence in the ${c.nm} to prudent stewardship of its reserves.`:signal.debt>65?`Public debt of ${signal.debt.toFixed(1)}% of GDP keeps the Treasury’s promises under scrutiny.`:n.s.corrupt>60?`Corruption makes confidence in the ${c.nm} harder to earn than its official stationery suggests.`:`The fortunes of the ${c.nm} are closely tied to ${n.name}’s ${industry(n).toLowerCase()} economy.`;
  const portrait={leader:`the national leader`,capital:`${n.capital}`,animal:`the ${n.animal}`,arms:`the national arms`}[c.note.por]||String(CU_POR[c.note.por]||'the national arms').replace(/^The /,'the ').replace(/^A /,'a ');
  const detail=c.mo?`Its banknotes carry the motto “${c.mo}”.`:`Its banknotes feature ${portrait}, ${pick(['giving the currency a recognisably national face','a small statement of what the nation chooses to celebrate','carrying a piece of national identity into everyday transactions'],8)}.`;
  const x=allNations().find(x=>x.n===n||x.n.name===n.name&&x.n.seed===n.seed),e=x&&cuE(x.me?myId():x.id);
  const outlook=e?(e.s>=60?`At the Exchange Bureau, its economic strength gives importers more purchasing power.`:e.s<40?`Its modest economic strength makes exports cheaper to foreign buyers, while imports demand more in return.`:`Its middling economic strength leaves resource traders negotiating close to world-price terms.`):`The Exchange Bureau will judge its strength and credibility from the nation’s economic record.`;
  return [opening,institution,detail,outlook].map(esc).join(' ');
}


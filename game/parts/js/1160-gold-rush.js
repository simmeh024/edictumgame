/* ───────── The gold rush: one edict when a nation founds its first gold town (7 December 2026) ─────────
   Gold towns (their section is further down, after gold) idea 17: founding the first town brings an edict on who may
   dig. Its choice, n.gtr {k, t}, lasts for good and works through the towns (gtMult, gtEcon):
     Open claims         its towns dig half as much again; happiness and safety fall by 2 when it is decided
     Chartered company   100 goods at once (never below nothing, as the dam's edicts), the economy +1% while the
                         nation has a gold town
     Licence fees        its towns dig a quarter less, and goods +3 a day while it has a gold town
   Delivery (gruDue, a syncInbox wrapper inside the desk's memo, which sits just after this section): dated when the
   first town was founded; like a story edict it lands whatever the desk holds and takes none of its room (deskN). A veto
   puts it off for GRU_VETO, then it comes back. A commit hook keeps n.gtr up with the answer on record. The edict
   (GRU_ISSUES) is pushed after every other edict, at the very end of the script, so no number moves. */
const GRU_ID='gru-rush',GRU_VETO=3*DAY,GRU_CHARTER_G=100,GRU_KEYS=['open','charter','licence'];
const GRU_ISSUES=[
{id:GRU_ID,c:'econ',t:'The Gold Rush',q:'Word has got out. Since prospectors pitched their tents at {GTN}, the roads out of {CAP} have filled with wagons, mules and people carrying shovels they bought that morning. The banks report a run on pans. A man in a borrowed hat says he has found a nugget the size of a pear, and nobody has asked to see it. Before the first fight breaks out over a puddle, the cabinet must decide who may dig.',o:[
 {t:'“Let anyone dig who can hold a shovel,” says Finance Minister {FIN}. “Every claim staked is a citizen with a stake. There will be brawls, and saloons, and a great deal of shouting, but there will be gold.”',e:{happy:-2,safety:-2,gtr:1},fx:'anyone may stake a claim around the gold towns of {N}, which dig half as much again amid the brawls, the saloons and the shouting'},
 {t:'“Give it to one company under a charter,” says Works Minister {WRK}. “Proper shafts, proper ledgers, proper hats. Setting it up costs a hundred crates of goods, and it pays the economy back for as long as we dig.”',e:{gtr:2},fx:'the Chartered Gold Company of {N} works every gold town under licence from the state, with proper shafts, proper ledgers and proper hats'},
 {t:'“Charge for every shovel,” says Interior Minister {INT}. “A licence to dig, a licence to pan, a licence to wear that hat. Fewer will dig, but every one of them will pay, and the treasury needs the goods.”',e:{gtr:3},fx:'a licence is needed to dig for gold, to pan for it and, in {GTN}, to wear a prospector’s hat'}]}];
/* {GTN}: the name of the nation's first gold town */
fill=(f=>function(s,n,x){
  if(typeof s==='string'&&s.indexOf('{GTN}')>=0)try{const m=n||S.nation,L=typeof gtList==='function'?gtList(m):[];s=s.split('{GTN}').join(L.length?L[0].nm:'the gold town');}catch(e){}
  return f.apply(this,[s,...[].slice.call(arguments,1)]);
})(fill);
function gruDue(n,now){
  if(OBS||!n||n.npc||!Array.isArray(n.inbox)||n.gtr||typeof gtList!=='function')return null;
  const L=gtList(n);if(!L.length||n.inbox.some(x=>x&&x.id===GRU_ID))return null;
  const A=Array.isArray(n.answered)?n.answered:[];if(A.some(a=>a&&a.id===GRU_ID&&a.o>=0))return null;
  let at=Math.min(...L.map(t=>t.f));for(const a of A)if(a&&a.id===GRU_ID&&a.o<0)at=Math.max(at,(+a.t||0)+GRU_VETO);
  if(!(at<=now))return null;return {id:GRU_ID,at};
}
syncInbox=(f=>function(n,now){
  const m=f.apply(this,arguments);let due=null;
  try{if(m&&Array.isArray(m.inbox)&&!(typeof awayOn==='function'&&awayOn(m,now)))due=gruDue(m,now);}catch(e){console.warn('gold rush',e);}
  if(!due)return m;const out=clone(m);out.inbox.push(due);return out;
})(syncInbox);
deskN=(f=>function(list){let k=f.apply(this,arguments);for(const x of list||[])if(x&&!x.cr&&x.id===GRU_ID)k--;return Math.max(0,k);})(deskN);
edictTopicBadge=(f=>function(is){return f.apply(this,arguments)+(is&&is.gru?'<span class="edict-gru">Gold rush</span>':'');})(edictTopicBadge);
/* the choice (e.gtr: 1 open, 2 charter, 3 licence): kept on the record; the charter's goods paid at once */
applyEffects=(f=>function(n,e){
  if(!(e&&typeof e==='object'&&'gtr' in e))return f.apply(this,arguments);
  const k=GRU_KEYS[(e.gtr|0)-1],rest=Object.assign({},e);delete rest.gtr;
  if(k==='charter'&&n&&!n.npc)try{const now=Date.now(),st=stockNow(n,now);st.goods=Math.max(0,num0(st.goods)-GRU_CHARTER_G);n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;}catch(err){}
  const r=f.call(this,n,rest);
  try{if(n&&!n.npc&&k)n.gtr={k,t:Date.now()};}catch(err){}
  return r;
})(applyEffects);
COMMIT_HOOKS.push(n=>{
  if(!n||n.npc||n.gtr||!Array.isArray(n.answered))return [];
  const a=n.answered.find(x=>x&&x.id===GRU_ID&&x.o>=0&&x.o<GRU_KEYS.length);if(a)n.gtr={k:GRU_KEYS[a.o],t:+a.t||Date.now()};return [];
});
/* city sieges (7 December 2026; the section is at the end of the page): a siege's edict still on the desk when its siege is
   ready, or taken, is struck off unanswered (csgStale). Here, as every desk wrapper must sit inside the desk's memo below */
syncInbox=(f=>function(n,now){
  const v=f.apply(this,arguments);
  try{if(typeof csgStale==='function'&&v&&Array.isArray(v.inbox)){const t=typeof now==='number'&&isFinite(now)?now:Date.now();
    if(v.inbox.some(x=>csgStale(x,t))){const o=v===n?clone(v):v;o.inbox=o.inbox.filter(x=>!csgStale(x,t));return o;}}}catch(e){}
  return v;
})(syncInbox);
/* ───────── the desk, caught up once (Nation page speed, 30 Nov 2026) ─────────
   syncInbox brings the desk up to now: it copies the nation and draws each edict due since its clock, asking every
   edict in the game whether it may come. Nothing kept the answer, so a page asked for it three times as it was drawn
   (the page, the crisis notice, the menu's counts) and the 10-second clock once more: on a nation with ten edicts
   waiting that was two thirds of a click on Nation, and much of the pause every 10 seconds. The answer is kept for each
   record while nothing that decides it moves: the record itself (the same object, clock, draws, desk, answers and
   chain), the region's records, the Assembly's, the hidden nations, the alliances, treaties and ventures, the computer
   nations, the edict slot, the paid months and the minute (so what the wrappers add at their own times comes at most a
   minute late). A desk that ran full restarts its clock at the moment asked, as it did.
   What is kept is only what catching up changed (the desk, its clock and draw count, and whatever else a wrapper set),
   found by comparing the answer with the record; every answer after the first is the record as it is now with those
   laid over it. The record also changes in place: a save that lands stamps its revision on it (_rev, _dirty), and the
   Assembly keeps its local copy there. A whole answer kept from before carried the old revision, so the next save went
   out against it, was refused, and what it held was lost (CI, 30 Nov 2026). This wraps every other wrapper, so it sits
   here at the end. */
const SI_KEEP=new WeakMap(),SI_GONE={};
/* what catching up changed: each top-level field that differs from the record's ({k: value}, SI_GONE: taken out) */
function siDelta(n,v){
  const d={};
  for(const k of new Set([...Object.keys(n),...Object.keys(v)])){
    const a=n[k],b=v[k];if(a===b)continue;
    if(!(k in v)){d[k]=SI_GONE;continue;}
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b))continue;
    d[k]=b&&typeof b==='object'?clone(b):b;
  }
  return d;
}
/* the kept answer for the record as it is now: the record itself when nothing came, else a copy with the changes */
function siApply(n,m,now){
  if(m.same)return n;
  const r=Object.assign({},n);
  for(const k of Object.keys(m.d)){const x=m.d[k];if(x===SI_GONE)delete r[k];else r[k]=x&&typeof x==='object'?clone(x):x;}
  if(m.full)r.issueClock=now;
  return r;
}
function siSig(n,now){
  const f=n.freq*60000,k=f>0?Math.floor((now-n.issueClock-awayIn(n,n.issueClock,now))/f):0;
  return Math.floor(now/60000)+'|'+k+'|'+n.issueClock+'|'+n.issueSeq+'|'+n.inbox.length+'|'+(Array.isArray(n.answered)?n.answered.length:0)+'|'+(Array.isArray(n.chain)?n.chain.length:0)+'|'+n.freq+'|'+(awayOn(n,now)?1:0)+'|'+(n.updatedAt||0)+'|'+VIP_RUNS.length+'|'+S.mode+'|'+AL.rev+'|'+TY.rev+'|'+JV.rev+'|'+npcRev;
}
syncInbox=(f=>function(n,now){
  if(!n||typeof n!=='object'||!Array.isArray(n.inbox)||typeof now!=='number'||!isFinite(now))return f.apply(this,arguments);
  /* before its fourth edict a new nation's next slots are not the clock's even ones (edictHead): asked afresh */
  if((n.issueSeq|0)<3&&now-(+n.founded||0)<DAY)return f.apply(this,arguments);
  let sig;try{sig=siSig(n,now);}catch(e){return f.apply(this,arguments);}
  const w=S.world,c=S.civic,h=passHid(),m=SI_KEEP.get(n);
  if(m&&m.sig===sig&&m.w===w&&m.c===c&&m.h===h)return siApply(n,m,now);
  const v=f.call(this,n,now);
  if(v&&typeof v==='object')try{const same=v===n;SI_KEEP.set(n,{sig,w,c,h,same,d:same?null:siDelta(n,v),full:!same&&v.issueClock===now});}catch(e){SI_KEEP.delete(n);}
  return v;
})(syncInbox);
/* the 10-second clock in one pass (as a page's drawing is): its checks ask the same questions (the territory, who is at
   war with whom, the economy) over and over, and outside a pass nothing was kept between them */
tick=(f=>function(){return passRun(f,this,arguments);})(tick);

/* ── the Nation page's tabs at work (see NV_TABS) ── */
function nvHash(){if(S.view!=='nation')return;const h='#nation'+(NV.tab==='overview'?'':'/'+NV.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
/* the tab whose sections hold what sel finds (the open tab first), built aside, or null */
function nvTabOf(sel){
  const n=S.nation;if(!n||typeof sel!=='string'||!sel)return null;const now=Date.now();let v=n;try{v=syncInbox(n,now);}catch(e){}
  const x={id:S.uid||'me',n,me:true},keys=nvTabs(x).map(t=>t[0]).sort((a,b)=>(b===NV.tab)-(a===NV.tab));
  for(const k of keys){let h='';try{h=nvBody(k,v,now);}catch(e){continue;}if(!h)continue;
    const t=document.createElement('template');t.innerHTML=h;let hit=null;try{hit=t.content.querySelector(sel);}catch(e){return null;}if(hit)return k;}
  return null;
}
/* the Nation page open on another tab when what sel finds is there; true when the tab changed */
function nvFind(sel){
  if(S.view!=='nation'||!S.nation||!document.getElementById('nv-tabs'))return false;
  try{if(document.querySelector(sel))return false;}catch(e){return false;}
  const k=nvTabOf(sel);if(!k||k===NV.tab)return false;NV.tab=k;render();nvHash();return true;
}
function nvSetTab(t,focus){
  if(!S.nation||S.view!=='nation'||!NV_TABS.some(x=>x[0]===t))return;
  const w0=document.getElementById('nv-tabs');if(w0&&!w0.querySelector(`.nv-tab[data-v="${t}"]`))return;
  if(t!==NV.tab){NV.tab=t;render();nvHash();}
  const w=document.getElementById('nv-tabs');
  if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});
    const b=document.getElementById('nv-tab-'+t);if(b&&w.scrollWidth>w.clientWidth+1)w.scrollLeft=Math.max(0,b.offsetLeft-(w.clientWidth-b.offsetWidth)/2);}
  if(focus){const b=document.getElementById('nv-tab-'+t);if(b)try{b.focus({preventScroll:true});}catch(e){}}
}
VIEW_HASH_FN.nation=()=>'nation'+(NV.tab==='overview'?'':'/'+NV.tab);
/* #nation/land and the like open that tab; plain #nation the Overview */
uxHashView=(f=>function(h){if(h==='nation')NV.tab='overview';const m=/^nation\/(\w+)$/.exec(h||'');if(m&&NV_TABS.some(t=>t[0]===m[1])){NV.tab=m[1];return 'nation';}return f.apply(this,arguments);})(uxHashView);
/* a jump to something on another tab (the bell, What's next, a link) opens that tab first */
uxJump=(f=>function(target){if(typeof target==='string')try{nvFind(target);}catch(e){}return f.apply(this,arguments);})(uxJump);
/* a tutorial step that points at a section of the Nation page opens its tab */
tutGo=(f=>function(v,b,to){if(v==='nation'&&to&&S.nation&&!document.getElementById(to)){let k=null;try{k=nvTabOf('#'+(window.CSS&&CSS.escape?CSS.escape(to):to));}catch(e){}if(k)NV.tab=k;}return f.apply(this,arguments);})(tutGo);
/* the tabs are the page's index: no "Jump to section" above them */
uxPrimarySections=(f=>function(rows,view){return view==='nation'&&document.getElementById('nv-tabs')?[]:f.apply(this,arguments);})(uxPrimarySections);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nv-tab"]');if(!el||!S.nation)return;nvSetTab(el.dataset.v,true);});
/* the arrow keys, Home and End along the tabs (before the Government page's keys, which share the tabs' looks) */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('nv-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();e.stopImmediatePropagation();
  const L=[...document.querySelectorAll('#nv-tabs .nv-tab')].map(b=>b.dataset.v),i=L.indexOf(t.dataset.v),j=e.key==='Home'?0:e.key==='End'?L.length-1:(i+d+L.length)%L.length;nvSetTab(L[j],true);
},true);
for(const [k,v] of Object.entries({'Laws':'Lois','War':'Guerre',', something is waiting':', quelque chose vous attend',', at war':', en guerre'}))if(!(k in FR_UI))FR_UI[k]=v;

/* ── the Trade page's tabs at work (see TR_TABS) ── */
function trvHash(){if(S.view!=='trade')return;const h='#trade'+(TRV.tab==='floor'?'':'/'+TRV.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
/* where a jump to Trade lands: the tab the link asked for, else Deals when an offer waits on an answer */
function trvLand(){
  const w=TRV.want;TRV.want='';
  if(TR_TABS.some(([k])=>k===w)){TRV.tab=w;return;}
  let inc=0;try{if(S.nation)inc=trvInPend(trvCtx()).length;}catch(e){}
  TRV.tab=inc?'deals':'floor';
}
go=(f=>function(v){if(v==='trade')trvLand();return f.apply(this,arguments);})(go);
/* a link may name its tab: data-t="deals" on any go-to-trade button */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="go"][data-v="trade"]');if(el)TRV.want=el.dataset.t||'';},true);
function trvSetTab(t,focus){
  if(!S.nation||S.view!=='trade'||!TR_TABS.some(x=>x[0]===t))return;
  if(t!==TRV.tab){TRV.tab=t;render();trvHash();}
  const w=document.getElementById('trv-tabs');
  if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});
    const b=document.getElementById('trv-tab-'+t);if(b&&w.scrollWidth>w.clientWidth+1)w.scrollLeft=Math.max(0,b.offsetLeft-(w.clientWidth-b.offsetWidth)/2);}
  if(focus){const b=document.getElementById('trv-tab-'+t);if(b)try{b.focus({preventScroll:true});}catch(e){}}
}
/* the tab whose body holds what sel finds (the open one first), built aside, or null */
function trvTabOf(sel){
  if(!S.nation||typeof sel!=='string'||!sel)return null;
  let C=null;try{C=trvCtx();}catch(e){return null;}
  const keys=TR_TABS.map(t=>t[0]).sort((a,b)=>(b===TRV.tab)-(a===TRV.tab));
  for(const k of keys){let h='';try{h=trvBody(k,C,true);}catch(e){continue;}if(!h)continue;
    const t=document.createElement('template');t.innerHTML=h;let hit=null;try{hit=t.content.querySelector(sel);}catch(e){return null;}if(hit)return k;}
  return null;
}
/* the Trade page opens on another tab when what sel finds is there; true when the tab changed */
function trvFind(sel){
  if(S.view!=='trade'||!S.nation||!document.getElementById('trv-tabs'))return false;
  try{if(document.querySelector(sel))return false;}catch(e){return false;}
  const k=trvTabOf(sel);if(!k||k===TRV.tab)return false;TRV.tab=k;render();trvHash();return true;
}
/* a jump to something on another tab (the bell, a deep link, What's next) opens that tab first */
uxJump=(f=>function(target){if(typeof target==='string')try{trvFind(target);}catch(e){}return f.apply(this,arguments);})(uxJump);
VIEW_HASH_FN.trade=()=>'trade'+(TRV.tab==='floor'?'':'/'+TRV.tab);
/* #trade/market and the like open that tab; plain #trade the Floor */
uxHashView=(f=>function(h){if(h==='trade')TRV.want='floor';const m=/^trade\/(\w+)$/.exec(h||'');if(m&&TR_TABS.some(t=>t[0]===m[1])){TRV.tab=m[1];TRV.want=m[1];return 'trade';}return f.apply(this,arguments);})(uxHashView);
/* the tabs are the page's index: no "Jump to section" above them */
uxPrimarySections=(f=>function(rows,view){return view==='trade'&&document.getElementById('trv-tabs')?[]:f.apply(this,arguments);})(uxPrimarySections);
/* the Bureau's market is on the Market tab, with the other exchange that needs no standing deal: every link to it,
   from the shortage chips to the expeditions' "Buy at the market", goes through gb-market and lands there */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="gb-market"]');if(el)TRV.want='market';},true);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="trv-tab"]');if(!el||!S.nation)return;trvSetTab(el.dataset.v,true);});
/* the arrow keys, Home and End along the tabs */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('trv-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();e.stopImmediatePropagation();
  const L=[...document.querySelectorAll('#trv-tabs .trv-tab')].map(b=>b.dataset.v),i=L.indexOf(t.dataset.v),j=e.key==='Home'?0:e.key==='End'?L.length-1:(i+d+L.length)%L.length;trvSetTab(L[j],true);
},true);
for(const [k,v] of Object.entries({'Floor':'Comptoir','Deals':'Accords','Market':'Marché','Ledger':'Registre','Your resources':'Vos ressources','At a glance':'En bref','Best matches':'Meilleurs partis','Standing offers':'Offres permanentes','One-time exchanges':'Échanges ponctuels'}))if(!(k in FR_UI))FR_UI[k]=v;

/* ── a drawing drawn the same again keeps its markup (Nation page speed, 30 Nov 2026) ──
   A drawing's ids carry serial numbers (they tie its gradients, masks and clips together), so every draw of the page
   made the card's seal and foil, the fingerprint and the passport's cover "different", and the page's patch threw them
   away and put new copies in (repainted, the shine started again) whenever anything else on the page had changed.
   Compared without those numbers, a drawing that came out the same as last time now comes back as last time's very
   markup, which the patch keeps. Only inside a page's drawing (a pass), and each slot once per drawing: a second copy in
   the same pass keeps its own numbers, so no id is on the page twice. */
const SAME_DRAW=new Map(),SAME_RE=/\b(ids|idf|fp|cz[afps]|crt|shl|wd|pp[a-z]{1,2}|cu[bcn]|fg[a-z]|cm|ptm|pth)\d+/g;
function sameDraw(slot,h){
  if(typeof h!=='string'||!h||!PASS.m)return h;
  const used=passGet('sameDraw','',()=>new Set());if(used.has(slot))return h;used.add(slot);
  const k=h.replace(SAME_RE,'$1'),m=SAME_DRAW.get(slot);if(m&&m.k===k)return m.h;
  SAME_DRAW.delete(slot);SAME_DRAW.set(slot,{k,h});if(SAME_DRAW.size>120)SAME_DRAW.delete(SAME_DRAW.keys().next().value);
  return h;
}
const sameNm=n=>String((n&&(n.name||n.seed))||'');
idFoil=(f=>function(n){return sameDraw('foil|'+sameNm(n),f.apply(this,arguments));})(idFoil);
fingerprintSVG=(f=>function(n,o){o=o||{};return sameDraw('fp|'+sameNm(n)+'|'+(o.size||160)+'|'+(o.labels?1:0)+(o.tips===false?0:1)+(o.from?'a':''),f.apply(this,arguments));})(fingerprintSVG);
ppCoverSVG=(f=>function(n,d,o){let k='';try{k=JSON.stringify([d,o||null]);}catch(e){return f.apply(this,arguments);}return sameDraw('ppc|'+sameNm(n)+'|'+k,f.apply(this,arguments));})(ppCoverSVG);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.NSP={SI_KEEP,siSig,polFast,polSame,cityEpochKey:t=>cityEpochKey(t),NV,NV_TABS,nvBody,nvTabs,nvTabOf,nvFind,nvSetTab,sameDraw,SAME_DRAW};}catch(e){}

/* ═════════ Colloquium Conditorum: the developer's AMA (30 November 2026) ═════════
   A recurring Ask Me Anything in which every ruler, whatever their wealth, rank or purse, puts questions to the
   creator of Edictum (functions/colloquium.js, docs/colloquium.md). Its own page under News and people: #colloquium
   (the current session), #colloquium/<n> (a session), #colloquium/<n>/<question> (a question's thread) and
   #colloquium/<n>/<question>/response (its official response), #colloquium/archive. In the menu it is marked AMA OPEN
   while a session is open, SOON once one is announced, and with a dot for official responses published since the
   player last looked.
   Its questions are the Community Board's board cb/colloquium, so a question's thread is the board's own topic
   machinery (cbOpenTopic, cbArticle, the reply form, follows, reactions, reports, staff controls) drawn on this page,
   with the support (votes) and the developer's RESPONSUM OFFICIALE beside it.
   The whole world hears of each step of a session twice: a proclamation from the SYSTEM in every region's chat, the
   world chat and the French chat (written by the server under the event's id; drawn here as a card in the reader's own
   time zone), and a notice pinned in the bell from colloquiumMeta/now, which every game listens to, until the player has
   read it (their nation's ccs). Nothing is written per player for that. Answers to a player's own question come to
   their bell as notices (mentions/, k cca and ccc), under their own switch in Settings › Notifications. */
const CC_ID=/^[A-Za-z0-9]{20}$/,CC_Q_MAX=10,CC_TITLE=120,CC_TEXT=4000,CC_ANS=8000,CC_CLAR=2000,CC_CLARS=10,CC_INTRO=6000,CC_CE=4000;
const CC_HOUR=3600e3,CC_REMIND=24*CC_HOUR,CC_REMIND_MIN=36*CC_HOUR,CC_DUR=72*CC_HOUR;
const CC_ST={draft:['Draft','Draft'],ann:['Nuntiatum','Announced'],open:['Apertum','Open'],closed:['Conclusum','Concluded'],arch:['Archivum','Archived']};
const CC_QS={await:'Awaiting response',answered:'Answered',consider:'Under consideration',declined:'Declined'};
const CC_SORTS=[['top','Most supported'],['new','Newest'],['old','Oldest'],['open','Unanswered'],['done','Answered']];
const CC={now:null,nowOn:false,admOn:false,adm:null,list:null,listBusy:false,listAt:0,listErr:'',qs:{},mine:{},vb:{},sel:0,q:'',resp:false,arcJump:false,
  sort:'top',find:'',arcFind:'',arcAll:null,arcBusy:false,form:false,f:{ti:'',x:''},busy:'',an:{},cf:{},nudged:{},introOpen:{},tracked:null,stat:{}};
const ccNum=v=>Number.isInteger(v)&&v>0&&v<10000?v:typeof v==='string'&&/^[1-9]\d{0,3}$/.test(v)?+v:0;
const ccMs=v=>Number.isFinite(+v)?+v:0;
/* a session as the page uses it (colloquium/<n>), or the brief every game listens to (colloquiumMeta/now) */
function ccSess(d){
  if(!d||!ccNum(d.n))return null;const ev={};
  if(d.ev&&typeof d.ev==='object')for(const [k,e] of Object.entries(d.ev))if(e&&typeof e==='object'&&/^(ann|open|remind|close|ext\d{1,2})$/.test(k))ev[k]={t:ccMs(e.t),id:String(e.id||'').slice(0,20),op:ccMs(e.op),cl:ccMs(e.cl),ok:e.ok===true,w:ccMs(e.w),d:ccMs(e.d)};
  return {n:ccNum(d.n),st:['draft','ann','open','closed','arch'].includes(d.st)?d.st:'draft',pub:d.pub===true,ti:String(d.ti||'').slice(0,CC_TITLE),intro:String(d.intro||'').slice(0,CC_INTRO),th:String(d.th||'').slice(0,CC_TITLE),
    op:ccMs(d.op),cl:ccMs(d.cl),dur:ccMs(d.dur)||CC_DUR,q:ccMs(d.q),a:ccMs(d.a),r:ccMs(d.r),v:ccMs(d.v),p:ccMs(d.p),la:ccMs(d.la),lq:ccMs(d.lq),ce:String(d.ce||'').slice(0,CC_CE),ev,ex:ccMs(d.ex),
    oa:ccMs(d.oa),ca:ccMs(d.ca),aa:ccMs(d.aa),t:ccMs(d.t)};
}
function ccBriefOf(d){
  const s=ccSess(d);if(!s)return null;
  const e=d.ev&&typeof d.ev==='object'&&typeof d.ev.k==='string'&&/^(ann|open|remind|close|ext\d{1,2})$/.test(d.ev.k)?{k:d.ev.k,id:String(d.ev.id||'').slice(0,20),t:ccMs(d.ev.t)}:null;
  return {...s,last:e,ut:ccMs(d.ut)};
}
/* where a session stands, from its status and times, as the server works it out (functions/colloquium.js ccPhase) */
function ccPhase(s,now){
  now=now||Date.now();const st=s&&s.st;
  if(!st||st==='draft')return 'draft';if(st==='arch'||st==='closed')return st;
  if(st==='ann'&&now<s.op)return 'ann';return now<s.cl?'open':'closed';
}
const ccRemindAt=s=>s&&s.cl-s.op>=CC_REMIND_MIN?s.cl-CC_REMIND:0;
const ccName=n=>'Colloquium Conditorum '+roman(n);
const CC_ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const ccOrd=n=>CC_ORD[n]||(n+(n%10===1&&n%100!==11?'st':n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th'));
/* a moment in the reader's own time zone, and a span in words */
function ccWhen(t){if(!t)return '';try{return new Date(t).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+', '+fmtTime(t);}catch(e){return fmtDate(t)+', '+fmtTime(t);}}
function ccShort(t){if(!t)return '';try{return new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+', '+fmtTime(t);}catch(e){return fmtDate(t);}}
function ccIn(ms){
  ms=Math.max(0,ms);const m=Math.floor(ms/60e3),h=Math.floor(m/60),d=Math.floor(h/24),pl=(v,w)=>v+' '+w+(v===1?'':'s');
  if(d>=1)return pl(d,'day')+(h%24?' '+pl(h%24,'hour'):'');if(h>=1)return pl(h,'hour')+(m%60?' '+pl(m%60,'minute'):'');return m<1?'less than a minute':pl(m,'minute');
}
const ccTz=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){return '';}};

/* ── the seal: a laurel wreath in gold around the session's numeral ── */
function ccLaurel(cx,cy,r,col){
  let o='';
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const th=(22+i*19)*Math.PI/180,x=cx+side*r*Math.sin(th),y=cy+r*Math.cos(th),ang=Math.atan2(-Math.sin(th),side*Math.cos(th))*180/Math.PI,off=i%2?1.6:-1.6;
    const ox=x+side*Math.sin(th)*off*.6,oy=y+Math.cos(th)*off*.6;
    o+=`<ellipse cx="${ox.toFixed(2)}" cy="${oy.toFixed(2)}" rx="${(r*.2).toFixed(2)}" ry="${(r*.085).toFixed(2)}" transform="rotate(${(ang+(i%2?28:-28)*side).toFixed(1)} ${ox.toFixed(2)} ${oy.toFixed(2)})" fill="${col}"/>`;}
  return o+`<path d="M${cx-r*Math.sin(22*Math.PI/180)} ${cy+r*Math.cos(22*Math.PI/180)}A${r} ${r} 0 0 1 ${cx-r*Math.sin(155*Math.PI/180)} ${cy+r*Math.cos(155*Math.PI/180)}M${cx+r*Math.sin(22*Math.PI/180)} ${cy+r*Math.cos(22*Math.PI/180)}A${r} ${r} 0 0 0 ${cx+r*Math.sin(155*Math.PI/180)} ${cy+r*Math.cos(155*Math.PI/180)}" fill="none" stroke="${col}" stroke-width="${(r*.045).toFixed(2)}" stroke-linecap="round"/>`;
}
function ccSeal(n,cls){
  const num=n?roman(n):'',fs=num.length>4?11:num.length>2?14:18;
  return `<svg class="cc-seal${cls?' '+cls:''}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="30" class="cc-seal-bg"/><circle cx="32" cy="32" r="27.5" fill="none" class="cc-seal-ring"/>${ccLaurel(32,33,21,'currentColor')}${num?`<text x="32" y="${33+fs*.36}" text-anchor="middle" class="cc-seal-n" font-size="${fs}">${num}</text>`:'<path d="M27.5 27.5a4.5 4.5 0 0 1 8.8 1.2c0 3-4.3 3.4-4.3 6.3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="40" r="1.6" fill="currentColor"/>'}</svg>`;
}

/* ── the proclamation: one card for every event of a session (the chat, the bell's preview, the admin's preview) ──
   k: ann, open, remind, close, ext…; I: {n, op, cl, ti}; o: {from: chat | page | preview, t: the event's time} */
function ccProcWords(k,I){
  const N=roman(I.n);
  if(k==='ann')return {h:'Praeconium Publicum',s:'Forum Mox Aperietur',p:['The Chancery announces that the Forum shall soon open its doors.','All rulers are invited to prepare their questions for the forthcoming dialogue with the creator of Edictum.',`The proceedings shall commence on ${ccWhen(I.op)}.`],w:'',b:'View the Colloquium',bl:''};
  if(k==='open')return {h:'Praeconium Publicum',s:'Forum Apertum',p:['Hear ye, rulers of Edictum.',`By proclamation of the Chancery, the ${I.n===1?'first Colloquium Conditorum':ccOrd(I.n)+' Colloquium Conditorum'} is hereby opened.`,'All sovereigns, regardless of wealth, rank, allegiance or standing, are invited to present their questions before the creator of our world.','Let questions be raised, ideas exchanged and the future of Edictum discussed.','The floor belongs to the people.'],w:`The Forum remains open until ${ccWhen(I.cl)}.`,b:'Enter the Forum',bl:'In Forum'};
  if(k==='remind')return {h:'Ultima Vocatio',s:'The Final Call',p:['The proceedings of the Colloquium Conditorum draw towards their conclusion.','Rulers who have yet to present their questions are invited to do so before the Forum closes.'],w:`The Forum closes on ${ccWhen(I.cl)}.`,b:'Submit a Question',bl:''};
  if(k==='close')return {h:'Colloquium Conclusum',s:'The Forum has closed',p:['The Forum has closed its doors.','The Chancery extends its gratitude to all rulers who contributed their questions, thoughts and ambitions.','The proceedings shall remain available to all and preserved within the archives of Edictum.','Outstanding questions may still receive official responses.'],w:'',b:'Read the Proceedings',bl:''};
  return {h:'Praeconium Publicum',s:'Tempus Prorogatum',p:[`By order of the Chancery, the proceedings of Colloquium Conditorum ${N} are extended.`,'Rulers have more time to present their questions and to join the discussion.'],w:`The Forum now remains open until ${ccWhen(I.cl)}.`,b:'Enter the Forum',bl:'In Forum'};
}
function ccProcHTML(k,I,o){
  o=o||{};const W=ccProcWords(k,I),N=roman(I.n),from=o.from||'page',t=o.t||0;
  const tag=from==='chat'?'div':'article',href=`#colloquium/${I.n}`;
  return `<${tag} class="cc-proc cc-k-${esc(k.replace(/\d+$/,''))}${from==='chat'?' cc-proc-chat':''}" role="${from==='chat'?'group':'article'}" aria-label="${esc(`Proclamation from the system: ${W.h}, Colloquium Conditorum ${N}`)}">
    <p class="cc-proc-top"><span class="cc-sys">SYSTEM</span><span class="cc-proc-by">The Chancery of Edictum</span>${t?`<time datetime="${new Date(t).toISOString()}">${esc(ccShort(t))}</time>`:''}</p>
    <div class="cc-proc-hd">${ccSeal(I.n,'cc-proc-seal')}<div><p class="cc-proc-h">${esc(W.h)}</p><p class="cc-proc-n">Colloquium Conditorum · ${N}</p><p class="cc-proc-s" lang="${W.s==='The Final Call'||W.s==='The Forum has closed'?'en':'la'}">${esc(W.s)}</p></div></div>
    <div class="cc-proc-x">${W.p.map(x=>`<p>${esc(x)}</p>`).join('')}</div>
    ${W.w?`<p class="cc-proc-w"><b>${esc(W.w)}</b>${from!=='preview'?` <span class="cc-tz">Your time${ccTz()?', '+esc(ccTz().replace(/_/g,' ')):''}</span>`:''}</p>`:''}
    <p class="cc-proc-act"><a class="btn small cc-proc-b" href="${href}" data-act="cc-go" data-n="${I.n}" data-from="${esc(from)}" data-k="${esc(k)}">${esc(W.b)}${W.bl?` <span class="cc-proc-la" lang="la">— ${esc(W.bl)}</span>`:''}</a></p>
  </${tag}>`;
}

/* ── listening: colloquiumMeta/now for everyone; every session for an admin ── */
function ccListen(){
  if(!S.db)return;
  if(!CC.nowOn){CC.nowOn=true;
    try{S.db.doc('colloquiumMeta/now').as('colloquium.now').onSnapshot(s=>{
      const was=CC.now;CC.now=s.exists?ccBriefOf(s.data()||{}):null;
      if(CC.now&&(!was||was.ut!==CC.now.ut||was.n!==CC.now.n)){CC.listAt=0;if(S.view==='colloquium'){ccLoadList(true);}}
      ccNudgeLater();
      if(!was||!CC.now||was.st!==CC.now.st||was.cl!==CC.now.cl||was.op!==CC.now.op||was.la!==CC.now.la||(was.last&&was.last.id)!==(CC.now.last&&CC.now.last.id))quietRender();
    },()=>{CC.nowOn=false;});}catch(e){CC.nowOn=false;}}
  if(S.isOwner&&!CC.admOn&&!OBS){CC.admOn=true;
    try{S.db.collection('colloquium').orderBy('n','desc').limit(60).as('colloquium.admin').onSnapshot(qs=>{CC.adm=qs.docs.map(d=>ccSess(d.data()||{})).filter(Boolean);if(S.view==='admin-colloquium'||S.view==='colloquium')quietRender();else refreshBell(Date.now());},()=>{CC.admOn=false;});}catch(e){CC.admOn=false;}}
}
/* a session's time passed and the schedule has not caught up yet: one game asks the server to move it on (it decides
   by its own clock; asking twice does nothing). Spread over a minute so not every open game asks at once */
function ccNudgeLater(){
  const s=CC.now;if(!s||!S.db||OBS||S.mode!=='world')return;const now=Date.now();
  const due=(s.st==='ann'&&now>=s.op)||(s.st==='open'&&now>=s.cl);if(!due)return;
  const key=s.n+':'+s.st;if(CC.nudged[key]&&now-CC.nudged[key]<120e3)return;CC.nudged[key]=now;
  setTimeout(()=>{const c=CC.now;if(!c||c.n!==s.n||c.st!==s.st)return;cbCall({op:'ccNudge',n:s.n}).catch(()=>{});},5e3+Math.random()*55e3);
}
setInterval(()=>{try{ccNudgeLater();if(S.view==='colloquium')ccCountdowns();}catch(e){}},30e3);
/* a reading, an impression or a visit, counted by the server once a player a session (colloquiumStat, staff only) */
function ccTrack(n,k){
  n=ccNum(n);if(!n||!S.db||!S.uid||OBS||PV||S.mode!=='world'||!['rd','imp','chat','bell','nav'].includes(k))return;
  const key='edictum.ccTrack.'+S.uid;
  if(!CC.tracked){CC.tracked=new Set();try{const a=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(a))a.slice(-200).forEach(x=>CC.tracked.add(String(x)));}catch(e){}}
  const id=n+':'+k;if(CC.tracked.has(id))return;CC.tracked.add(id);
  try{localStorage.setItem(key,JSON.stringify([...CC.tracked].slice(-200)));}catch(e){}
  cbCall({op:'ccSeen',n,k}).catch(()=>{CC.tracked.delete(id);});
}

/* ── reading ── */
function ccLoadList(force){
  if(!S.db||CC.listBusy)return;if(!force&&CC.list&&Date.now()-CC.listAt<60e3)return;
  CC.listBusy=true;
  S.db.collection('colloquium').where('pub','==',true).get().then(qs=>{
    CC.list=qs.docs.map(d=>ccSess(d.data()||{})).filter(Boolean).sort((a,b)=>b.n-a.n);CC.listErr='';CC.listAt=Date.now();
  },()=>{CC.listErr='The Colloquium could not be loaded. It tries again in a moment.';CC.listAt=Date.now()-50e3;}).finally(()=>{CC.listBusy=false;if(S.view==='colloquium')quietRender();});
}
/* a session's questions: live while it is open and on screen, read once otherwise */
function ccQLoad(n,live){
  const Q=CC.qs[n];if(Q&&(Q.off||!live&&Q.list&&Date.now()-Q.at<120e3)||!S.db)return;
  const Z=CC.qs[n]=Q||{list:null,err:'',off:null,at:0};
  /* the session's own counts (participants) follow the questions, read again at most every 20 seconds */
  const set=qs=>{Z.list=qs.docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);Z.err='';Z.at=Date.now();if(live)ccListSoon();if(S.view==='colloquium'||S.view==='admin-colloquium')quietRender();};
  const fail=()=>{Z.err='The questions could not be loaded.';Z.off=null;if(S.view==='colloquium')quietRender();};
  const q=S.db.collection('cb/colloquium/posts').where('cs','==',n).limit(500);
  if(live)Z.off=q.as('colloquium.posts').onSnapshot(set,fail);else q.get().then(set,fail);
}
/* the sessions read again 20 seconds after the last reading at the earliest, once for any number of changes meanwhile */
function ccListSoon(){if(CC.listT)return;CC.listT=setTimeout(()=>{CC.listT=0;if(S.view==='colloquium'||S.view==='admin-colloquium')ccLoadList(true);},Math.max(0,CC.listAt+20e3-Date.now()));}
function ccQDrop(){for(const Z of Object.values(CC.qs))if(Z.off){try{Z.off();}catch(e){}Z.off=null;Z.at=0;}}
/* the player's own votes in a session (ccVotes/<question>~<uid>, which only they read) */
function ccMineLoad(n){
  if(!S.db||!S.uid||CC.mine[n])return;CC.mine[n]=new Set();CC.mine[n].busy=true;
  S.db.collection('ccVotes').where('u','==',S.uid).where('cs','==',n).get().then(qs=>{const s=new Set(qs.docs.map(d=>String((d.data()||{}).q||'')));CC.mine[n]=s;if(S.view==='colloquium')quietRender();},()=>{CC.mine[n].busy=false;});
}
/* the session the page shows: the one asked for, else the newest public one */
function ccCurN(){return CC.now?CC.now.n:CC.list&&CC.list[0]?CC.list[0].n:0;}
function ccSessOf(n){if(!n)return null;const L=(CC.list||[]).find(s=>s.n===n)||(S.isOwner&&CC.adm||[]).find(s=>s.n===n);if(L){if(CC.now&&CC.now.n===n)return {...L,st:CC.now.st,op:CC.now.op,cl:CC.now.cl,la:Math.max(L.la,CC.now.la),ti:CC.now.ti||L.ti,th:CC.now.th};return L;}return CC.now&&CC.now.n===n?CC.now:null;}
/* a question carries its session, votes, status and official response beside a topic's fields */
cbPost=(f=>function(id,d){const p=f.apply(this,arguments);if(p&&d&&ccNum(d.cs)){
  const an=d.an&&typeof d.an==='object'&&typeof d.an.x==='string'?{x:d.an.x.slice(0,CC_ANS),t:ccMs(d.an.t),nm:String(d.an.nm||'Edictum team').slice(0,80),rl:String(d.an.rl||'').slice(0,60),ed:ccMs(d.an.ed),
    c:Array.isArray(d.an.c)?d.an.c.filter(c=>c&&typeof c.x==='string').slice(0,CC_CLARS).map(c=>({x:c.x.slice(0,CC_CLAR),t:ccMs(c.t)})):[]}:null;
  Object.assign(p,{cs:ccNum(d.cs),vc:Math.max(0,ccMs(d.vc)),qs:CC_QS[d.qs]?d.qs:'await',an});}return p;})(cbPost);
/* the Colloquium is a board a player may open a thread of, wherever they live */
cbBoardOk=(f=>function(reg){return reg==='colloquium'||f.apply(this,arguments);})(cbBoardOk);
cbPostAch=(f=>function(x,reg){if(reg==='colloquium')return;return f.apply(this,arguments);})(cbPostAch);
CB_SAY.push('cc_closed','cc_silenced','cc_q_max','cc_own','cc_missing','cc_state','cc_time','cc_busy','cc_order','cc_title','cc_ext_max','cc_no_answer','cc_clar_max');

/* ── the page ── */
function ccHead(){
  return `<header class="vh cc-vh"><p class="eyebrow">Official developer AMA</p><h1>Colloquium Conditorum</h1><p class="cc-sub"><i>An open dialogue between the rulers of Edictum and its creator.</i></p>
    <p>Every ruler has a voice. The Colloquium Conditorum offers an opportunity to speak directly with the creator of Edictum, ask questions and discuss the future of our world.</p></header>`;
}
function ccView(){
  const head=ccHead();
  if(!S.db)return head+'<div class="info">The Colloquium needs a connection. It appears here when the game is connected.</div>';
  ccListen();ccLoadList(false);
  if(CC.q)return ccThreadView(head);
  if(CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();
  if(CC.list==null&&!CC.now)return head+(CC.listErr?`<p class="err">${esc(CC.listErr)}</p>`:'<p class="hint">Opening the Forum…</p>');
  const n=CC.sel||ccCurN(),s=ccSessOf(n);
  setTimeout(()=>{ccVisited(s);if(CC.arcJump){CC.arcJump=false;uxJump('#cc-arc-h');}},0);
  if(!s)return head+`<section class="cc-sess cc-none">${ccSeal(0)}<div><p class="cc-proc-h">No session yet</p><p>The first Colloquium Conditorum has not been announced. When it is, every ruler hears of it here, in the bell and in every region’s chat.</p></div></section>`+ccArchive(0);
  const ph=ccPhase(s),live=ph==='open'||ph==='ann';
  ccQLoad(s.n,live);if(S.uid)ccMineLoad(s.n);
  return head+(CC.sel&&CC.sel!==ccCurN()?`<p class="cb-back"><a href="#colloquium" data-act="cc-home">← The current Colloquium</a></p>`:'')+ccSessCard(s)+ccAskForm(s)+ccTop(s)+ccQuestions(s)+ccArchive(s.n);
}
/* reading the page: the proclamations so far are read (ccs, the pinned bell notice leaves), and the responses seen */
function ccVisited(s){
  const n=S.nation,c=CC.now;
  if(c&&c.last&&n&&!n.npc&&!OBS&&S.mode==='world'&&c.last.t>(Number(n.ccs)||0)){const m=clone(n);m.ccs=c.last.t;commit(m);}
  if(c)ccSeenLaSet(c.la);
  if(s&&s.pub)ccTrack(s.n,'rd');
}
function ccSeenLa(){try{return +localStorage.getItem('edictum.ccLa.'+(S.uid||''))||0;}catch(e){return 0;}}
function ccSeenLaSet(t){if(!t||t<=ccSeenLa())return;try{localStorage.setItem('edictum.ccLa.'+(S.uid||''),String(t));}catch(e){}}
function ccCounts(s){
  const Z=CC.qs[s.n],L=Z&&Z.list?Z.list.filter(p=>!p.hd):null;
  return L?{q:L.length,a:L.filter(p=>p.qs==='answered').length,v:L.reduce((t,p)=>t+(p.vc||0),0),p:s.p}:{q:s.q,a:s.a,v:s.v,p:s.p};
}
function ccStatusChip(ph){const S2=CC_ST[ph]||CC_ST.draft;return `<span class="cc-st cc-st-${ph}">${S2[0]===S2[1]?esc(S2[1]):`<span lang="la">${S2[0]}</span> · ${S2[1]}`}</span>`;}
function ccCountdown(s,ph){
  const now=Date.now();
  if(ph==='ann')return `Opens ${esc(ccWhen(s.op))} · <span class="cc-count" data-at="${s.op}">in ${esc(ccIn(s.op-now))}</span>`;
  if(ph==='open')return `Open until ${esc(ccWhen(s.cl))} · <span class="cc-count" data-at="${s.cl}">closes in ${esc(ccIn(s.cl-now))}</span>`;
  if(ph==='closed'||ph==='arch')return `Held ${esc(fmtDate(s.op))} to ${esc(fmtDate(s.cl))}`;
  return 'Being prepared';
}
function ccCountdowns(){const now=Date.now();document.querySelectorAll('.cc-count[data-at]').forEach(el=>{const t=+el.dataset.at,txt=t>now?(el.textContent.startsWith('closes')?'closes in ':'in ')+ccIn(t-now):'now';if(el.textContent!==txt)el.textContent=txt;});}
function ccSessCard(s){
  const ph=ccPhase(s),C=ccCounts(s),open=ph==='open',intro=s.intro&&s.intro.trim(),io=CC.introOpen[s.n]!==undefined?CC.introOpen[s.n]:(ph==='ann'||ph==='open');
  const act=open?(S.mode==='world'&&S.nation&&!OBS?`<button type="button" class="btn cc-ask-b" data-act="cc-ask" data-n="${s.n}">Submit a Question</button>`:'<span class="hint">Found a nation, or reconnect, to submit a question.</span>')
    :ph==='ann'?'<span class="hint">Prepare your questions: the Forum opens at the time above.</span>':'<span class="hint">The Forum has closed. The proceedings stay here to read, and outstanding questions may still receive official responses.</span>';
  return `<section class="cc-sess cc-ph-${ph}" aria-labelledby="cc-s-h">
    <div class="cc-sess-hd">${ccSeal(s.n)}<div class="cc-sess-t"><p class="cc-proc-n" id="cc-s-h">Colloquium Conditorum · ${roman(s.n)}</p>${s.ti?`<p class="cc-sess-ti"><i>${esc(s.ti)}</i></p>`:''}<p>${ccStatusChip(ph)}${s.th?` <span class="cc-theme">Theme: ${esc(s.th)}</span>`:''}</p></div></div>
    <p class="cc-when">${ccCountdown(s,ph)}</p>
    <dl class="cc-nums"><div><dt>Questions</dt><dd>${fmt0(C.q)}</dd></div><div><dt>Official answers</dt><dd>${fmt0(C.a)}</dd></div><div><dt>Participants</dt><dd>${fmt0(C.p)}</dd></div><div><dt>Support given</dt><dd>${fmt0(C.v)}</dd></div></dl>
    <div class="cc-sess-act">${act}</div>
    ${intro?`<details class="cc-intro"${io?' open':''} data-n="${s.n}"><summary>${ph==='closed'||ph==='arch'?'The opening address':'The Chancery’s address'}</summary><div class="post-x cb-x cc-intro-x">${cbText(s.intro,{})}</div></details>`:''}
    ${s.ce&&(ph==='closed'||ph==='arch')?`<div class="cc-ce"><p class="lbl">The developer’s concluding statement</p><div class="post-x cb-x">${cbText(s.ce,{})}</div></div>`:''}
  </section>`;
}
function ccAskForm(s){
  if(!CC.form||ccPhase(s)!=='open'||!S.nation||OBS)return '';
  const f=CC.f,mine=(CC.qs[s.n]&&CC.qs[s.n].list||[]).filter(p=>p.a===S.uid).length,left=Math.max(0,CC_Q_MAX-mine);
  return `<form class="rmb-form cc-form" id="cc-f" data-n="${s.n}"><h2 class="h3">Submit a Question</h2>
    <p class="hint">Ask about gameplay, development, balance, long-term plans, money, the servers, the community or what it is like to build Edictum alone: no subject is beyond discussion. Every ruler’s question counts the same. ${S.isOwner?'':`You may put ${left} more ${left===1?'question':'questions'} to this session.`}</p>
    <label class="lbl" for="cc-f-ti">Your question, in a line</label><input class="input" id="cc-f-ti" maxlength="${CC_TITLE}" value="${esc(f.ti)}" placeholder="What would you like to ask?">
    <label class="lbl" for="cc-f-x">More about it, as ${esc(fullName(S.nation))}</label>${ccTools('cc-f-x')}<textarea class="input" id="cc-f-x" rows="6" maxlength="${CC_TEXT}" placeholder="Give the context, or what you hope to hear…"${CB.pv['cc-f-x']?' hidden':''}>${esc(f.x)}</textarea>${cbPreview('cc-f-x',f.x)}
    <div class="rmb-bar"><span class="cb-bar-l"><span class="hint" id="cc-f-c">${f.x.length} / ${CC_TEXT}</span>${cbPaceHint('new')}</span><span class="row"><button type="button" class="btn ghost" data-act="cc-ask-no">Cancel</button><button class="btn" type="submit"${CC.busy?' disabled':''}>${CC.busy==='ask'?'Submitting…':'Submit the question'}</button></span></div></form>`;
}
function ccQsChip(p){const k=p.qs||'await';return `<span class="cc-qs cc-qs-${k}">${esc(CC_QS[k])}</span>`;}
function ccVoteBtn(s,p,where){
  const ph=ccPhase(s),mine=CC.mine[s.n],on=!!(mine&&mine.has(p.id)),own=p.a===S.uid,busy=!!CC.vb[p.id];
  const can=ph==='open'&&!own&&!!S.nation&&!OBS&&S.mode==='world'&&!p.hd,why=own?'Your own question':ph!=='open'?'Support is counted while the Forum is open':!S.nation?'Found a nation to support questions':'';
  return `<button type="button" class="cc-vote${on?' on':''}${where==='big'?' big':''}" data-act="cc-vote" data-q="${p.id}" data-n="${s.n}" aria-pressed="${on}" ${can&&!busy?'':'disabled'} title="${esc(why||(on?'You support this question. Press again to take it back.':'Support this question'))}" aria-label="${esc(`${on?'You support this question':'Support this question'}, ${p.vc} ${p.vc===1?'ruler supports':'rulers support'} it`)}"><svg viewBox="0 0 12 10" aria-hidden="true"><path d="M6 1 11 9H1Z" fill="currentColor"/></svg><b>${fmt0(p.vc||0)}</b>${where==='big'?`<span>${on?'Supported':'Support'}</span>`:''}</button>`;
}
function ccRow(s,p){
  if(p.hd&&!cbStaff())return '';
  return `<li class="cc-row${p.pn?' pin':''}${p.hd?' hd':''}${p.an&&p.an.x?' ans':''}">${ccVoteBtn(s,p)}<a class="cc-row-m" href="#colloquium/${s.n}/${p.id}" data-act="cc-q" data-n="${s.n}" data-q="${p.id}">
    <span class="cc-row-t">${p.pn?'<span class="chip cb-pin">Pinned</span> ':''}${p.hd?'<i>Hidden by staff</i>':esc(p.ti)}</span>${p.hd?'':`<span class="cc-row-x">${esc(cbExcerpt(p.x))}</span>`}
    <span class="cc-row-s">${p.of?'':nwFlag(p.fl,p.nm)}<span class="cc-row-au">${esc(p.nm)}${p.fd?' · Founder':''}${p.st==='admin'?' · Edictum staff':p.st==='mod'?' · Moderator':''}</span>${ccQsChip(p)}${p.an&&p.an.x?'<span class="cc-row-r">Responsum officiale</span>':''}<span>${p.rc} ${p.rc===1?'reply':'replies'}</span><span>${esc(rel(p.t))}</span></span></a></li>`;
}
function ccSorted(L,sort){
  const by={top:(a,b)=>b.vc-a.vc||a.t-b.t,new:(a,b)=>b.t-a.t,old:(a,b)=>a.t-b.t,open:(a,b)=>b.vc-a.vc||a.t-b.t,done:(a,b)=>(b.an&&b.an.t||0)-(a.an&&a.an.t||0)}[sort]||((a,b)=>b.vc-a.vc);
  const keep=sort==='open'?L.filter(p=>p.qs!=='answered'&&p.qs!=='declined'):sort==='done'?L.filter(p=>p.qs==='answered'):L;
  return keep.slice().sort((a,b)=>(b.pn?1:0)-(a.pn?1:0)||by(a,b));
}
const ccHit=(p,q)=>{const w=q.toLowerCase();return [p.ti,p.x,p.an&&p.an.x,...(p.an&&p.an.c||[]).map(c=>c.x)].some(t=>t&&String(t).toLowerCase().includes(w));};
function ccTop(s){
  const Z=CC.qs[s.n],L=Z&&Z.list?Z.list.filter(p=>!p.hd&&p.vc>0).sort((a,b)=>b.vc-a.vc||a.t-b.t).slice(0,3):[];
  if(L.length<2)return '';
  return `<section class="cc-topq" aria-labelledby="cc-top-h"><h2 class="h3" id="cc-top-h">Most supported</h2><ol class="cc-topl">${L.map(p=>`<li><a href="#colloquium/${s.n}/${p.id}" data-act="cc-q" data-n="${s.n}" data-q="${p.id}"><b>${esc(p.ti)}</b><span>${fmt0(p.vc)} ${p.vc===1?'ruler':'rulers'} · ${esc(CC_QS[p.qs])}</span></a></li>`).join('')}</ol>
    <p class="hint">Support shows what many rulers want to know. The developer answers as they choose, not in this order.</p></section>`;
}
function ccQuestions(s){
  const Z=CC.qs[s.n],ph=ccPhase(s);
  const bar=`<div class="cc-bar"><div class="seg cc-sort" role="group" aria-label="Sort the questions">${CC_SORTS.map(([k,l])=>`<button type="button" class="seg-b${CC.sort===k?' on':''}" data-act="cc-sort" data-v="${k}" aria-pressed="${CC.sort===k}">${l}</button>`).join('')}</div>
    <span class="cc-find"><label class="u-sr" for="cc-find">Search this session’s questions</label><input class="input" id="cc-find" type="search" placeholder="Search questions and answers" value="${esc(CC.find)}" autocomplete="off"></span></div>`;
  let body;
  if(Z&&Z.err)body=`<p class="err">${esc(Z.err)}</p>`;
  else if(!Z||!Z.list)body='<p class="hint">Fetching the questions…</p>';
  else{const L=ccSorted(Z.list.filter(p=>!p.hd||cbStaff()),CC.sort).filter(p=>!CC.find.trim()||ccHit(p,CC.find.trim()));
    body=L.length?`<ul class="cc-rows">${L.map(p=>ccRow(s,p)).join('')}</ul>`:`<p class="hint">${CC.find.trim()?'No question matches that.':CC.sort==='done'?'No question has been answered yet.':CC.sort==='open'?'Every question has its answer.':ph==='open'?'No questions yet. Be the first to ask.':ph==='ann'?'Questions open with the Forum.':'No questions were put to this session.'}</p>`;}
  return `<section class="section cc-qsec" aria-labelledby="cc-q-h"><h2 class="h2" id="cc-q-h">The questions</h2>${bar}${body}</section>`;
}
/* Archivum Colloquiorum: every concluded session, with search through all the questions and responses */
function ccArchive(curN){
  const past=(CC.list||[]).filter(s=>{const ph=ccPhase(s);return ph==='closed'||ph==='arch';});
  const q=CC.arcFind.trim();let res='';
  if(q){if(!CC.arcAll&&!CC.arcBusy)ccArcLoad();
    const hits=CC.arcAll?CC.arcAll.filter(p=>!p.hd&&ccHit(p,q)).slice(0,60):null;
    res=hits==null?'<p class="hint">Searching the proceedings…</p>':hits.length?`<ul class="cc-rows cc-arc-res">${hits.map(p=>{const s=(CC.list||[]).find(x=>x.n===p.cs)||{n:p.cs,op:0,cl:0,st:'closed'};return ccRow(s,p).replace('<span class="cc-row-s">',`<span class="cc-row-s"><span class="cc-row-n">${roman(p.cs)}</span>`);}).join('')}</ul>`:'<p class="hint">Nothing in the proceedings matches that.</p>';}
  const cards=past.map(s=>{const ph=ccPhase(s);return `<li class="cc-arc-c"><a href="#colloquium/${s.n}" data-act="cc-sess" data-n="${s.n}">${ccSeal(s.n,'cc-arc-seal')}<span class="cc-arc-t"><b>Colloquium Conditorum ${roman(s.n)}</b>${s.ti?`<i>${esc(s.ti)}</i>`:''}<span class="hint">${esc(fmtDate(s.op))} to ${esc(fmtDate(s.cl))}${s.th?' · '+esc(s.th):''}</span>
    <span class="cc-arc-nums">${fmt0(s.q)} ${s.q===1?'question':'questions'} · ${fmt0(s.a)} official ${s.a===1?'answer':'answers'} · ${fmt0(s.p)} ${s.p===1?'participant':'participants'} · ${CC_ST[ph][0]}</span>${s.ce?`<span class="cc-arc-ce">“${esc(cbExcerpt(s.ce))}”</span>`:''}</span></a></li>`;}).join('');
  return `<section class="section cc-arc" aria-labelledby="cc-arc-h"><h2 class="h2" id="cc-arc-h" tabindex="-1"><span lang="la">Archivum Colloquiorum</span></h2><p class="cc-sub2">The Archive of Dialogues</p>
    <p class="hint">Every concluded Colloquium stays here for good: a record of Edictum’s development, its decisions and its ambitions, in its rulers’ questions and its creator’s answers.</p>
    <p class="cc-find cc-arc-find"><label class="lbl" for="cc-arc-find">Search the proceedings</label><input class="input" id="cc-arc-find" type="search" placeholder="Titles, questions and official responses" value="${esc(CC.arcFind)}" autocomplete="off"></p>
    ${res}${q?'':past.length?`<ul class="cc-arc-l">${cards}</ul>`:'<p class="hint">No session has concluded yet. The first proceedings will be kept here.</p>'}</section>`;
}
function ccArcLoad(){
  if(!S.db||CC.arcBusy)return;CC.arcBusy=true;
  S.db.collection('cb/colloquium/posts').orderBy('t','desc').limit(1000).get().then(qs=>{CC.arcAll=qs.docs.map(d=>cbPost(d.id,d.data())).filter(p=>p&&p.cs);},()=>{CC.arcAll=[];}).finally(()=>{CC.arcBusy=false;setTimeout(()=>{CC.arcAll=null;},5*60e3);if(S.view==='colloquium')quietRender();});
}

/* ── a question's thread: the board's topic (CB.topic) on this page ── */
function ccThreadView(head){
  const T=CB.topic;
  if(!T||T.id!==CC.q||T.reg!=='colloquium'){cbOpenTopic('colloquium',CC.q);ccHashSet();}
  const T2=CB.topic;if(!T2)return head+'<p class="err">This question could not be opened.</p>';
  const p=T2.p,n=p&&p.cs||CC.sel||ccCurN(),s=ccSessOf(n)||{n,st:'closed',op:0,cl:0,pub:true},ph=ccPhase(s);
  if(p&&p.cs&&CC.sel!==p.cs){CC.sel=p.cs;ccHashSet();}
  if(S.uid&&n)ccMineLoad(n);
  const back=`<p class="cb-back"><a href="#colloquium/${n}" data-act="cc-sess" data-n="${n}">← Colloquium Conditorum ${roman(n)}</a> · ${ccStatusChip(ph)}</p>`;
  if(T2.err)return head+back+`<p class="err">${esc(T2.err.replace('This topic','This question'))}</p>`;
  if(!p)return head+back+'<p class="hint">Fetching the question…</p>';
  if(p.hd&&!cbStaff())return head+back+'<div class="info">This question was hidden by Edictum staff.</div>';
  if(CC.resp){CC.resp=false;setTimeout(()=>{const el=document.getElementById('cc-resp');if(el)uxJump('#cc-resp');},60);}
  const reps=CB.reps,list=reps&&reps.list?reps.list.filter(x=>!x.hd||cbStaff()):null;
  const art=cbArticle('colloquium',p).replace(/<span class="cb-tag t-[a-z]+">[^<]*<\/span>/,ccQsChip(p));
  const vote=`<div class="cc-vbar">${ccVoteBtn(s,p,'big')}<span class="hint">${p.a===S.uid?'Your question. Other rulers may support it.':ph==='open'?'One vote per ruler, the same for every nation. Press again to take it back.':'Support was counted while the Forum was open.'}</span></div>`;
  const open=ph==='open',staff=cbStaff(),can=S.mode==='world'&&!OBS&&!!S.nation&&(open||staff)&&!(p.lk&&!staff);
  const team=cbReplyAs()==='team',sg=cbaSign();
  const as=S.isOwner?`<fieldset class="nwe-as cb-as"><legend class="lbl">Reply as</legend>
      <label class="nwe-opt" for="cb-r-team"><input type="radio" name="cb-r-as" id="cb-r-team" value="team"${team?' checked':''}><span><b>${esc(sg.nm)}</b>${sg.rl?` (${esc(sg.rl)})`:''} ${STAFF_PILL}</span></label>
      ${S.nation&&S.nation.name?`<label class="nwe-opt" for="cb-r-nat"><input type="radio" name="cb-r-as" id="cb-r-nat" value="nation"${team?'':' checked'}><span class="nwe-opt-n">${nwFlag(JSON.stringify(S.nation.flag||{}),S.nation.name)}<b>${esc(fullName(S.nation))}</b></span></label>`:''}</fieldset>`:'';
  const form=can?`${as}<form class="rmb-form cb-rf" id="cb-rf"><label class="lbl" for="cb-r-x">${S.isOwner?'Your reply':'A follow-up question or a reply, as '+esc(fullName(S.nation))}</label>${cbQuoting(T2)}${cbTools('cb-r-x')}<textarea class="input" id="cb-r-x" rows="4" maxlength="${CB_TEXT}" placeholder="Ask a follow-up question, or join the discussion…"${CB.pv['cb-r-x']?' hidden':''}>${esc(CB.rx)}</textarea>${cbPreview('cb-r-x',CB.rx)}<div class="rmb-bar"><span class="cb-bar-l"><span class="hint" id="cb-r-c">${CB.rx.length} / ${CB_TEXT}</span>${cbPaceHint('reply')}</span><button class="btn" type="submit"${CB.busy?' disabled':''}>${CB.busy==='reply'?'Posting…':'Post reply'}</button></div></form>`
    :`<p class="hint cc-closed-n">${p.lk&&open?'This question is locked: it takes no more replies.':ph==='ann'?'The discussion opens with the Forum.':S.mode!=='world'?'Reconnect to reply.':!S.nation?'Found a nation to join the discussion.':'The Forum has closed: the discussion is preserved as it stands.'}</p>`;
  const nu=list&&T2.since?list.findIndex(x=>x.t>T2.since&&x.a!==S.uid):-1;
  return head+back+art+vote+ccRespHTML(p,s)+ccAdmAnswer(p)+cbFollowBar(T2)+`<h2 class="h3 cb-rh">${p.rc} ${p.rc===1?'reply':'replies'}</h2>`+
    (reps&&reps.err?`<p class="err">${esc(reps.err)}</p>`:list==null?'<p class="hint">Loading the replies…</p>':`<div class="cb-reps">${list.map((x,i)=>(i===nu?'<div class="cb-newl" id="cb-newl"><span>New since you last read</span></div>':'')+cbArticle('colloquium',x,p.id)).join('')}</div>`)+form
    +`<nav class="cb-botnav" aria-label="The Colloquium"><a class="cb-bk" href="#colloquium/${n}" data-act="cc-sess" data-n="${n}">← Back to the questions of Colloquium Conditorum ${roman(n)}</a></nav>`;
}
/* RESPONSUM OFFICIALE: the developer's answer, distinct from every reply, with its clarifications */
function ccRespHTML(p,s){
  const an=p.an,qs=p.qs||'await';
  if(!an||!an.x){
    const w=qs==='consider'?'Under consideration: the developer has seen this question and is weighing it.':qs==='declined'?'Declined.':ccPhase(s)==='open'||ccPhase(s)==='ann'?'Awaiting an official response.':'Awaiting an official response. Outstanding questions may still be answered after the Forum closes.';
    return `<p class="cc-resp-wait cc-qs-${qs}">${esc(w)}</p>`;
  }
  return `<section class="cc-resp${qs==='declined'?' cc-resp-dec':''}" id="cc-resp" aria-labelledby="cc-resp-h" tabindex="-1">
    <div class="cc-resp-hd">${ccSeal(0,'cc-resp-seal')}<div><p class="cc-resp-k" id="cc-resp-h"><span lang="la">Responsum Officiale</span>${qs!=='answered'?` · ${esc(CC_QS[qs])}`:''}</p><p class="cc-resp-s"><i>Official response from the developer of Edictum${qs==='declined'?', on why this question cannot be answered':''}.</i></p></div></div>
    <div class="post-x cb-x cc-resp-x">${cbText(an.x,{})}</div>
    <p class="cc-resp-by"><b>${esc(an.nm)}</b>${an.rl?`<span>${esc(an.rl)}</span>`:''}${STAFF_PILL}<time datetime="${new Date(an.t||Date.now()).toISOString()}">${esc(fmtDate(an.t))}, ${esc(fmtTime(an.t))}</time>${an.ed?`<span class="hint">edited ${esc(rel(an.ed))}</span>`:''}</p>
    ${an.c&&an.c.length?`<ol class="cc-clar">${an.c.map((c,i)=>`<li id="cc-clar-${i+1}"><p class="lbl">Clarification ${an.c.length>1?roman(i+1)+' ':''}· ${esc(fmtDate(c.t))}, ${esc(fmtTime(c.t))}</p><div class="post-x cb-x">${cbText(c.x,{})}</div></li>`).join('')}</ol>`:''}
    <p class="cc-resp-l"><button type="button" class="linkish small" data-act="cc-link" data-n="${p.cs}" data-q="${p.id}">Copy the link to this response</button></p></section>`;
}
/* the developer's own controls under a question: the response and its status, then clarifications */
function ccAdmAnswer(p){
  if(!S.isOwner||OBS)return '';
  const has=!!(p.an&&p.an.x),A=CC.an[p.id]||(CC.an[p.id]={x:has?p.an.x:'',qs:p.qs==='await'?'answered':p.qs}),C=CC.cf[p.id]||(CC.cf[p.id]={x:''}),sg=cbaSign();
  return `<details class="cc-adm"${has?'':' open'}><summary>Developer · ${has?'edit the official response':'publish the official response'}</summary>
    <form class="rmb-form cc-an-f" id="cc-an-f" data-q="${p.id}">
      <label class="lbl" for="cc-an-qs">Status</label><select class="input" id="cc-an-qs">${['answered','consider','declined','await'].map(k=>`<option value="${k}"${A.qs===k?' selected':''}>${CC_QS[k]}</option>`).join('')}</select>
      <label class="lbl" for="cc-an-x">Response ${A.qs==='declined'?'(why it cannot be answered)':A.qs==='answered'?'':'(optional)'}</label>${ccTools('cc-an-x')}<textarea class="input" id="cc-an-x" rows="8" maxlength="${CC_ANS}" placeholder="Your answer. Links to development news (edictumgame.com/#devnews/…), the Help page or any page of the game become links."${CB.pv['cc-an-x']?' hidden':''}>${esc(A.x)}</textarea>${cbPreview('cc-an-x',A.x)}
      <p class="hint">Signed <b>${esc(sg.nm)}</b>${sg.rl?` (${esc(sg.rl)})`:''} with the staff badge: the name and role kept on <button type="button" class="linkish small" data-act="go" data-v="admin-board">Community boards</button> in the admin portal. ${has?'A change is marked edited and tells nobody.':'Publishing tells the asker in their bell.'}</p>
      <div class="rmb-bar"><span class="hint" id="cc-an-c">${A.x.length} / ${CC_ANS}</span><button class="btn" type="submit"${CC.busy?' disabled':''}>${CC.busy==='an'?'Saving…':has?'Save the response':'Publish the response'}</button></div></form>
    ${has?`<form class="rmb-form cc-cf-f" id="cc-cf-f" data-q="${p.id}"><label class="lbl" for="cc-cf-x">Add an important clarification (${p.an.c.length} of ${CC_CLARS})</label><textarea class="input" id="cc-cf-x" rows="3" maxlength="${CC_CLAR}">${esc(C.x)}</textarea>
      <div class="rmb-bar"><span class="hint">It shows under the response, dated, and tells the asker.</span><button class="btn ghost" type="submit"${CC.busy||p.an.c.length>=CC_CLARS?' disabled':''}>${CC.busy==='cf'?'Adding…':'Add the clarification'}</button></div></form>`:''}
    <p class="hint">Pin, lock, hide or delete the question with the staff controls on it above.</p></details>`;
}
function ccHash(){
  const n=CC.sel||0;if(CC.q)return 'colloquium/'+(n||ccCurN()||1)+'/'+CC.q;return n&&n!==ccCurN()?'colloquium/'+n:'colloquium';
}
function ccHashSet(){try{const h='#'+ccHash();if(location.hash!==h)history.replaceState(null,'','#'+ccHash());}catch(e){}}
VIEW_HASH_FN.colloquium=()=>ccHash();
function ccOpenQ(n,q,resp){CC.sel=ccNum(n)||0;CC.q=CC_ID.test(q||'')?q:'';CC.resp=!!resp;CC.form=false;if(S.view==='colloquium'){if(!CC.q&&CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();ccHashSet();render();window.scrollTo(0,0);}else go('colloquium');}

/* ── acting ── */
async function ccVoteAct(q,n){
  const Z=CC.qs[n],p=(Z&&Z.list||[]).find(x=>x.id===q)||(CB.topic&&CB.topic.p&&CB.topic.p.id===q?CB.topic.p:null);if(!p||CC.vb[q])return;
  const mine=CC.mine[n]||(CC.mine[n]=new Set()),was=mine.has(q),on=!was;
  CC.vb[q]=true;if(on)mine.add(q);else mine.delete(q);p.vc=Math.max(0,(p.vc||0)+(on?1:-1));render();
  try{const r=await cbCall({op:'ccVote',q,on});if(r&&typeof r.vc==='number')p.vc=r.vc;if(r&&r.on!==on){if(r.on)mine.add(q);else mine.delete(q);}}
  catch(e){if(was)mine.add(q);else mine.delete(q);p.vc=Math.max(0,(p.vc||0)+(on?-1:1));cbErr(e,'support');}
  delete CC.vb[q];render();
}
async function ccAsk(n){
  const f=CC.f;if(CC.busy)return;
  if(f.ti.trim().length<3){toast('Give your question a line of at least three characters.');return;}
  if(!f.x.trim()){toast('Say a little more about your question first.');return;}
  CC.busy='ask';render();
  try{const r=await cbCall({op:'cbTopic',reg:'colloquium',cs:n,ti:f.ti.trim(),x:f.x.trim(),mn:cbMnIds(f.ti+' '+f.x),...cbRankArg()});
    if(!cbStaff())cbPaceNote(true);CC.f={ti:'',x:''};CC.form=false;CB.pv['cc-f-x']=false;toast('Your question is before the Forum.');
    try{localStorage.removeItem('edictum.ccDraft.'+S.uid);}catch(e){}
    if(r&&r.id){CC.busy='';ccOpenQ(n,r.id);return;}}
  catch(e){cbPaceFrom(e);cbErr(e,'question');}
  CC.busy='';render();
}
async function ccAnswerAct(q){
  const A=CC.an[q];if(!A||CC.busy)return;
  if(A.qs==='answered'&&!A.x.trim()){toast('Write the response first.');return;}
  CC.busy='an';render();const sg=cbaSign();
  try{const r=await cbCall({op:'ccAnswer',q,x:A.x.trim(),qs:A.qs,nm:sg.nm,rl:sg.rl});delete CC.an[q];CB.pv['cc-an-x']=false;toast(r&&r.first?'The official response is published. The asker hears of it in their bell.':'The response is saved.');}
  catch(e){cbErr(e,'response');}
  CC.busy='';render();
}
async function ccClarifyAct(q){
  const C=CC.cf[q];if(!C||!C.x.trim()||CC.busy)return;
  CC.busy='cf';render();
  try{await cbCall({op:'ccClarify',q,x:C.x.trim()});delete CC.cf[q];toast('The clarification is added. The asker hears of it.');}
  catch(e){cbErr(e,'clarification');}
  CC.busy='';render();
}

/* ── the chat: a proclamation from the SYSTEM, drawn as a card (functions/colloquium.js writes {a: 'system', sys: 'cc',
   cc: {n, k, op, cl, ti}}). Only the server writes chat lines, so no player can make one ── */
rgcLineOf=(f=>function(d,w){const m=f.apply(this,arguments);try{const v=d.data()||{};
  if(v.sys==='cc'&&v.a==='system'&&v.cc&&typeof v.cc==='object'&&ccNum(v.cc.n)&&/^(ann|open|remind|close|ext\d{1,2})$/.test(String(v.cc.k||''))){
    m.sys='cc';m.cc={n:ccNum(v.cc.n),k:String(v.cc.k),op:ccMs(v.cc.op),cl:ccMs(v.cc.cl),ti:String(v.cc.ti||'').slice(0,CC_TITLE)};m.nm='SYSTEM';}}catch(e){}return m;})(rgcLineOf);
function ccChatLine(m){
  const c=m.cc,cur=CC.now&&CC.now.n===c.n?CC.now:null,I={n:c.n,op:c.op,cl:(c.k==='open'||/^ext/.test(c.k))&&cur&&cur.cl>c.cl&&ccPhase(cur)==='open'?cur.cl:c.cl,ti:c.ti};
  if(typeof RGC==='object'&&RGC&&RGC.open&&!document.hidden)setTimeout(()=>ccTrack(c.n,'imp'),0);
  return `<li class="rgc-l rgc-sys cc-chat${typeof RGC==='object'&&RGC&&RGC.goto===m.id?' flash':''}" data-id="${esc(m.id)}">${ccProcHTML(c.k,I,{from:'chat',t:m.t})}</li>`;
}
rgcLine=(f=>function(m){return m&&m.sys==='cc'&&m.cc?ccChatLine(m):f.apply(this,arguments);})(rgcLine);

/* ── the bell ──
   For everyone: the newest proclamation, pinned until the player reads the Colloquium (their nation's ccs). A
   concluded session's stays a week; a new nation founded while a session is announced or open finds it there too.
   For the asker: the official response to their question, and each clarification (mentions/, k cca and ccc).
   For the developer: how many new questions have come in since they last looked, as one notice. */
Object.assign(NOTIF_K,{cca:'Colloquium Conditorum',ccc:'Colloquium Conditorum'});
NTF_GROUPS.push(['cc','Colloquium Conditorum: official responses to your questions',['cca','ccc']]);
/* the switch is added after the saved settings were read, so a saved "off" is taken again here */
try{const d=JSON.parse(localStorage.getItem(NTF_KEY)||'{}');if(d&&Array.isArray(d.mute)&&d.mute.includes('cc')&&!NTF.mute.includes('cc'))NTF.mute.push('cc');}catch(e){}
function ccBellPin(n,now){
  const c=CC.now;if(!c||!c.last||!n||n.npc||OBS)return null;
  const ph=ccPhase(c,now),k=c.last.k;if(c.last.t<=(Number(n.ccs)||0))return null;
  if(k==='close'?now-c.last.t>7*DAY:(ph!=='open'&&ph!=='ann'))return null;
  const W=ccProcWords(k,{n:c.n,op:c.op,cl:c.cl,ti:c.ti}),N=roman(c.n);
  const lat={ann:'Nuntiatum',open:'Apertum',remind:'Ultima vocatio',close:'Conclusum'}[k]||'Prorogatum';
  const txt=k==='ann'?`The Forum shall soon open its doors. Prepare your questions for the creator of Edictum: the proceedings commence ${ccShort(c.op)}.`
    :k==='open'?`The floor of the Forum has been opened. All rulers of Edictum are invited to present their questions to its creator. Open until ${ccShort(c.cl)}.`
    :k==='remind'?`The proceedings draw towards their conclusion. Present your questions before the Forum closes, ${ccShort(c.cl)}.`
    :k==='close'?'The Forum has closed its doors. The proceedings stay available to all, and outstanding questions may still receive official responses.'
    :`The Forum stays open longer, until ${ccShort(c.cl)}.`;
  return {k:'ccg',kl:`<span class="cc-nt-k">${ccSeal(c.n,'cc-nt-seal')}Colloquium Conditorum ${N} — <span lang="la">${lat}</span></span>`,txt,go:'colloquium',dl:`cc:${c.n}::${k}`,cta:W.b};
}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const n=S.nation,t=now||Date.now();ccListen();if(n&&!n.npc&&!OBS){
  const g=ccBellPin(n,t);if(g)r.pin.unshift(g);
  /* the developer: new questions in the session announced or open, since they last looked */
  if(S.isOwner&&CC.adm&&CC.now){const s=CC.adm.find(x=>x.n===CC.now.n),seen=ccAdmSeen(CC.now.n);if(s&&s.q>seen&&(ccPhase(s,t)==='open'||ccPhase(s,t)==='closed'&&t-s.cl<7*DAY)){const k=s.q-seen;
    r.pin.push({k:'ccdev',kl:'Colloquium Conditorum · for the developer',txt:`${k===1?'A new question has':k+' new questions have'} come in to Colloquium Conditorum ${roman(s.n)} since you last looked (${s.q} in all, ${Math.max(0,s.q-s.a)} without an official answer).`,go:'admin-colloquium',dl:`cc:${s.n}::dev`,cta:'Open the questions'});}}
  for(const m of (CB.mnAll||[]))if((m.k==='cca'||m.k==='ccc')&&typeof m.t==='number'&&t-m.t<30*DAY&&CC_ID.test(m.tid||'')&&!ntfMuted(m.k))
    r.ev.push({t:m.t,k:m.k,kl:'Colloquium Conditorum',go:'colloquium',dl:`cc:${ccNum(m.cs)||''}:${m.tid}:${m.k}`,cta:m.k==='cca'?'Read the response':'Read the clarification',
      txt:m.k==='cca'?`The developer has published an official response to your question “${String(m.ti||'').slice(0,80)}”.`:`The official response to your question “${String(m.ti||'').slice(0,80)}” has an important clarification.`});
  r.ev.sort((a,b)=>b.t-a.t);}}catch(e){}return r;})(notifItems);
/* the board's mention list leaves the Colloquium's own notices to the code above */
NOTIF_SOURCES.unshift(()=>{try{if(Array.isArray(CB.mns))CB.mns=CB.mns.filter(m=>m.k!=='cca'&&m.k!=='ccc');}catch(e){}return [];});
const ccAdmSeen=n=>{try{return +localStorage.getItem('edictum.ccAdmQ.'+n)||0;}catch(e){return 0;}};
function ccAdmSeenSet(n,q){try{if(q>ccAdmSeen(n))localStorage.setItem('edictum.ccAdmQ.'+n,String(q));}catch(e){}}
/* in the panel: the proclamation's row in gold, with its call to action (named by the notice's kind, in its dl) */
const CC_CTA={ann:'View the Colloquium',open:'Enter the Forum',remind:'Submit a Question',close:'Read the Proceedings',cca:'Read the response',ccc:'Read the clarification',dev:'Open the questions'};
notifPanel=(f=>function(){const h=f.apply(this,arguments);if(!h||h.indexOf('data-dl="cc:')<0)return h;
  try{if(/data-dl="cc:\d+::(?!dev)/.test(h))setTimeout(()=>ccTrack(CC.now&&CC.now.n,'imp'),0);
    return h.replace(/<li class="nt-item([^"]*)"><button class="nt" ([^>]*?)data-dl="(cc:[^"]*)"([^>]*)>([\s\S]*?)<\/button>/g,(m0,cls,a,dl,b,inner)=>{const k=dl.split(':')[3]||'',c=CC_CTA[k]||CC_CTA[/^ext/.test(k)?'open':''];
      return `<li class="nt-item${cls} cc-nt"><button class="nt" ${a}data-dl="${dl}"${b}>${inner}${c?`<span class="cc-nt-cta">${esc(c)} →</span>`:''}</button>`;});}
  catch(e){return h;}})(notifPanel);
/* a Colloquium notice opens its session, question or response (set before the bell's own click goes to the page) */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-dl^="cc:"]');if(!el)return;
  const [,n,q,k]=el.dataset.dl.split(':');CC.sel=ccNum(n)||0;CC.q=CC_ID.test(q||'')?q:'';CC.resp=k==='cca'||k==='ccc';CC.form=false;
  if(k==='dev'){ccAdmSeenSet(+n,(CC.adm||[]).reduce((t,s)=>s.n===+n?s.q:t,0));return;}
  ccTrack(CC.sel||(CC.now&&CC.now.n),'bell');
  if(k==='remind'){const s=ccSessOf(CC.sel);if(s&&ccPhase(s)==='open')CC.form=true;}},true);

/* ── the menu: under News and people, after the Community Board, with its status ── */
EXT_PAGES.push('colloquium');NAV_LABELS.colloquium='Colloquium (AMA)';
NAV_WORDS.colloquium='colloquium conditorum ama ask me anything developer creator questions answers forum dialogue proceedings archive chancery';
NAV_ICONS.colloquium=NAV_SVG('<path d="M7.6 19.4C4.9 18 3.2 15.2 3.2 12c0-2 .6-3.8 1.7-5.3"/><path d="M16.4 19.4c2.7-1.4 4.4-4.2 4.4-7.4 0-2-.6-3.8-1.7-5.3"/><path d="M3.9 9.6c1.3 0 2.3.7 2.7 1.9M3.7 13.6c1.3-.4 2.5 0 3.2 1M5.6 17.2c1-.8 2.3-.8 3.2-.1M20.1 9.6c-1.3 0-2.3.7-2.7 1.9M20.3 13.6c-1.3-.4-2.5 0-3.2 1M18.4 17.2c-1-.8-2.3-.8-3.2-.1"/><path d="M10 9.6a2.1 2.1 0 0 1 4.1.6c0 1.5-2.1 1.8-2.1 3.3"/><circle cx="12" cy="16.4" r=".9" fill="currentColor" stroke="none"/>');
(()=>{const g=NAV_GROUPS.find(x=>x.k==='news');if(g&&!g.v.includes('colloquium'))g.v.splice((g.v.indexOf('community')+1)||g.v.length,0,'colloquium');})();
VIEWS_EXT.colloquium=()=>ccView();
/* the controls in French when the interface is (the Latin headings stay Latin) */
for(const [k,v] of Object.entries({'Submit a Question':'Poser une question','Submit the question':'Poser la question','Submitting…':'Envoi…','Most supported':'Les plus soutenues','Newest':'Les plus récentes','Oldest':'Les plus anciennes','Unanswered':'Sans réponse','Answered':'Répondue',
  'Awaiting response':'En attente de réponse','Under consideration':'À l’étude','Declined':'Refusée','Support':'Soutenir','Supported':'Soutenue','The questions':'Les questions','Official answers':'Réponses officielles','Participants':'Participants','Support given':'Soutiens donnés',
  'Enter the Forum':'Entrer au Forum','View the Colloquium':'Voir le Colloque','Read the Proceedings':'Lire les actes','Open the Colloquium':'Ouvrir le Colloque','Search the proceedings':'Chercher dans les actes','The Archive of Dialogues':'Les archives des dialogues',
  'Copy the link to this response':'Copier le lien de cette réponse','Official developer AMA':'Questions au développeur (AMA)','Colloquium (AMA)':'Colloque (AMA)','Your question, in a line':'Votre question, en une ligne'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;
ADM_ICONS['admin-colloquium']=NAV_ICONS.colloquium;
/* the mark beside it: AMA OPEN (gold) while a session is open, SOON once one is announced, a dot for official
   responses published since the player last looked */
function ccNavState(now){
  const c=CC.now;if(!c)return '';const ph=ccPhase(c,now||Date.now());
  if(ph==='open')return 'open';if(ph==='ann')return 'ann';
  if(c.la&&c.la>ccSeenLa()&&S.view!=='colloquium')return 'new';return '';
}
navBadges=(f=>function(){const b=f.apply(this,arguments);try{ccListen();const st=ccNavState(),c=CC.now;
  if(st==='open')(b.colloquium=b.colloquium||[]).unshift({h:'<span class="badge cc-live" aria-hidden="true">AMA OPEN</span>',t:`the AMA is open until ${ccShort(c.cl)}`});
  else if(st==='ann')(b.colloquium=b.colloquium||[]).unshift({h:'<span class="badge cc-soon" aria-hidden="true">Soon</span>',t:`a session is announced: it opens ${ccShort(c.op)}`});
  if(c&&c.la&&c.la>ccSeenLa()&&S.view!=='colloquium')(b.colloquium=b.colloquium||[]).push({h:'<span class="badge dot" aria-hidden="true"></span>',t:'new official responses'});}catch(e){}return b;})(navBadges);
navSigOf=(f=>function(){const s=f.apply(this,arguments);let x='';try{x=ccNavState()+(CC.now?CC.now.n+':'+CC.now.cl:'');}catch(e){}return s+'|cc'+x;})(navSigOf);
/* the entry says what it is: the official developer AMA */
/* … and while AMA OPEN stands beside it, its name is just Colloquium, so both fit */
const ccNavTitle=h=>typeof h!=='string'?h:h.replace(/data-v="colloquium" id="/g,'data-v="colloquium" title="Colloquium Conditorum: the official developer AMA, open to every ruler" id="')
  .replace(/(<span class="nav-l">)Colloquium \(AMA\)(<\/span><span class="badge cc-live")/g,'$1Colloquium$2');
navHTML=(f=>function(){return ccNavTitle(f.apply(this,arguments));})(navHTML);
navSheet=(f=>function(){return ccNavTitle(f.apply(this,arguments));})(navSheet);
/* the address: #colloquium[/n[/question[/response]]] or #colloquium/archive; a board link to one of its questions too */
uxHashView=(f=>function(hash){
  const m=/^colloquium(?:\/(\d{1,4})(?:\/([A-Za-z0-9]{20})(\/response)?)?|\/(archive))?$/.exec(hash);
  if(m){CC.sel=m[1]?+m[1]:0;CC.q=m[2]||'';CC.resp=!!m[3];CC.arcJump=!!m[4];return 'colloquium';}
  const c=/^community\/colloquium\/([A-Za-z0-9]{20})$/.exec(hash);if(c){CC.sel=0;CC.q=c[1];return 'colloquium';}
  return f.apply(this,arguments);})(uxHashView);
/* a board notice or link to one of its questions (CB.pend) opens it here; leaving the page lets its listeners go */
go=(f=>function(v){
  if(v==='community'&&CB.pend&&CB.pend[0]==='colloquium'){CC.q=CB.pend[1];CC.sel=0;CB.pend=null;v='colloquium';}
  if(v!=='colloquium'&&S.view==='colloquium'){ccQDrop();if(CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();CC.form=false;}
  if(v==='colloquium'&&S.view==='colloquium'&&!CC.q&&CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();
  return f.apply(this,[v].concat([].slice.call(arguments,1)));})(go);
/* the menu's own entry opens the current session; a visit from the menu is counted */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="go"][data-v="colloquium"]');if(!el)return;
  CC.sel=0;CC.q='';CC.resp=false;if(CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();
  if(el.closest('.nav,.tabbar,.more-sheet'))ccTrack(CC.now&&CC.now.n,'nav');},true);
/* the Community Board: the Colloquium as its own section, at the top */
cbView=(f=>function(){const h=f.apply(this,arguments);if(typeof h!=='string'||CB.topic)return h;let card='';
  try{ccListen();const c=CC.now,ph=c?ccPhase(c):'',st=ph?CC_ST[ph]:null;
    card=`<section class="cc-cbcard${ph==='open'?' live':''}" aria-labelledby="cc-cb-h">${ccSeal(c?c.n:0,'cc-cb-seal')}<div class="cc-cb-t"><p class="cc-proc-n" id="cc-cb-h">Colloquium Conditorum${c?' · '+roman(c.n):''}</p><p><i>An open dialogue between the rulers of Edictum and its creator.</i></p>
      <p class="hint">${!c?'The official developer AMA: every ruler may put questions to the creator of Edictum. The first session is coming.':ph==='open'?`<b>AMA open</b> until ${esc(ccShort(c.cl))}. Every ruler may ask.`:ph==='ann'?`Announced: the Forum opens ${esc(ccShort(c.op))}.`:`${esc(st[1])}. The proceedings and the archive stay open to read.`}</p></div>
      <a class="btn${ph==='open'?'':' ghost'} small" href="#colloquium" data-act="go" data-v="colloquium">${ph==='open'?'Enter the Forum':'Open the Colloquium'}</a></section>`;}catch(e){card='';}
  return card?h.replace('</header>',()=>'</header>'+card):h;})(cbView);
/* a question is never moved off the Colloquium: no Move… under it */
cbModBar=(f=>function(reg){const h=f.apply(this,arguments);return reg==='colloquium'&&typeof h==='string'?h.replace(/<button[^>]*data-act="cb-move"[^>]*>[^<]*<\/button>/,''):h;})(cbModBar);
/* the writing boxes of the Colloquium: bold, italic, lists and the preview (no pictures or trade offers) */
const ccTools=id=>cbTools(id).replace(/<div class="cb-tools cb-tools2"[\s\S]*$/,'');

/* ── the page's controls ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,3)!=='cc-')return;
  if(a==='cc-go'){e.preventDefault();const n=ccNum(el.dataset.n),from=el.dataset.from,k=el.dataset.k||'';
    if(from==='preview'){toast('This is a preview of the proclamation.');return;}
    if(from==='chat')ccTrack(n,'chat');
    CC.sel=n===ccCurN()?0:n;CC.q='';CC.form=k==='remind'||k==='open'?(()=>{const s=ccSessOf(n);return !!s&&ccPhase(s)==='open'&&!!S.nation;})():false;
    try{if(from==='chat'&&typeof rgcOpen==='function'&&window.matchMedia('(max-width:959px)').matches)rgcOpen(false);}catch(err){}
    if(S.view==='colloquium'){if(CB.topic&&CB.topic.reg==='colloquium')cbCloseTopic();ccHashSet();render();window.scrollTo(0,0);}else go('colloquium');
    if(CC.form)setTimeout(()=>{const i=document.getElementById('cc-f-ti');if(i)try{i.focus();}catch(err){}},80);return;}
  if(a==='cc-q'){e.preventDefault();ccOpenQ(el.dataset.n,el.dataset.q);return;}
  if(a==='cc-sess'){e.preventDefault();ccOpenQ(el.dataset.n,'');return;}
  if(a==='cc-home'){e.preventDefault();ccOpenQ(0,'');return;}
  if(a==='cc-sort'){CC.sort=el.dataset.v;render();return;}
  if(a==='cc-vote'){ccVoteAct(el.dataset.q,ccNum(el.dataset.n));return;}
  if(a==='cc-ask'){CC.form=true;try{const d=JSON.parse(localStorage.getItem('edictum.ccDraft.'+S.uid)||'null');if(d&&!CC.f.ti&&!CC.f.x)CC.f={ti:String(d.ti||'').slice(0,CC_TITLE),x:String(d.x||'').slice(0,CC_TEXT)};}catch(err){}
    render();const i=document.getElementById(CC.f.ti?'cc-f-x':'cc-f-ti');if(i){try{i.focus();i.scrollIntoView({block:'center'});}catch(err){}}return;}
  if(a==='cc-ask-no'){CC.form=false;render();return;}
  if(a==='cc-link'){const url=location.origin+location.pathname+'#colloquium/'+el.dataset.n+'/'+el.dataset.q+'/response';
    try{navigator.clipboard.writeText(url).then(()=>toast('The link to this response is copied.'),()=>toast(url));}catch(err){toast(url);}return;}
});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('cc-intro'))CC.introOpen[d.dataset.n]=d.open;},true);
document.addEventListener('input',e=>{
  const t=e.target,id=t&&t.id||'';if(id.slice(0,3)!=='cc-')return;
  if(id==='cc-f-ti'||id==='cc-f-x'){if(id==='cc-f-ti')CC.f.ti=t.value.slice(0,CC_TITLE);else{CC.f.x=t.value.slice(0,CC_TEXT);const c=document.getElementById('cc-f-c');if(c)c.textContent=CC.f.x.length+' / '+CC_TEXT;cbMnSuggest(t);}
    try{localStorage.setItem('edictum.ccDraft.'+S.uid,JSON.stringify(CC.f));}catch(err){}return;}
  if(id==='cc-find'){CC.find=t.value.slice(0,80);clearTimeout(ccFindT);ccFindT=setTimeout(()=>{render();const i=document.getElementById('cc-find');if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length);}catch(err){}}},250);return;}
  if(id==='cc-arc-find'){CC.arcFind=t.value.slice(0,80);clearTimeout(ccFindT);ccFindT=setTimeout(()=>{render();const i=document.getElementById('cc-arc-find');if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length);}catch(err){}}},300);return;}
  const f=t.closest&&t.closest('form');const q=f&&f.dataset.q;
  if(id==='cc-an-x'&&q&&CC.an[q]){CC.an[q].x=t.value.slice(0,CC_ANS);const c=document.getElementById('cc-an-c');if(c)c.textContent=CC.an[q].x.length+' / '+CC_ANS;return;}
  if(id==='cc-cf-x'&&q&&CC.cf[q]){CC.cf[q].x=t.value.slice(0,CC_CLAR);return;}
});
let ccFindT=0;
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='cc-an-qs'){const f=t.closest('form'),q=f&&f.dataset.q;if(q&&CC.an[q]&&CC_QS[t.value]){CC.an[q].qs=t.value;render();}}});
document.addEventListener('submit',e=>{const id=e.target&&e.target.id;
  if(id==='cc-f'){e.preventDefault();ccAsk(ccNum(e.target.dataset.n));}
  else if(id==='cc-an-f'){e.preventDefault();ccAnswerAct(e.target.dataset.q);}
  else if(id==='cc-cf-f'){e.preventDefault();ccClarifyAct(e.target.dataset.q);}});


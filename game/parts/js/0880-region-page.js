/* ───────── the Region page: its tabs, the address, jumps, the Nations tab's search and quick look, the welcome
   letter, the board's replies and reactions, and the bell's notice of a reply (regionView) ─────────
   As on Government, switching a tab only flips .rgn[data-tab] (no redraw), so the scroll position stays where it was.
   Kept at the end so these wrappers sit outside every other wrapper of go, uxJump, uxOpen and tutGo. */
function rgnHash(){if(S.view!=='region')return;const h='#region'+(RGN.tab==='overview'?'':'/'+RGN.tab);try{if(location.hash!==h)history.replaceState(history.state,'',h);}catch(e){}}
function rgnShow(t){
  if(!RGN_TABS.some(x=>x[0]===t))return;RGN.tab=t;
  const w=document.getElementById('rgn');
  if(w){w.dataset.tab=t;RENDER_LAST.k=null;for(const b of w.querySelectorAll('.rgn-tab')){const on=b.dataset.v===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    const r=w.querySelector('.rgn-tabs'),b=document.getElementById('rgn-tab-'+t);if(r&&b&&r.scrollWidth>r.clientWidth+1)r.scrollLeft=Math.max(0,b.offsetLeft-(r.clientWidth-b.offsetWidth)/2);}
  rgnHash();
}
function rgnSetTab(t,focus){
  rgnShow(t);
  const w=document.getElementById('rgn');if(w){const y=w.getBoundingClientRect().top+window.scrollY-(navNarrow()?70:24);if(window.scrollY>y)window.scrollTo({top:Math.max(0,y),left:0,behavior:'instant'});}
  if(focus){const b=document.getElementById('rgn-tab-'+t);if(b)b.focus({preventScroll:true});}
}
/* #region/board and the like open that tab; plain #region the Overview */
uxHashView=(f=>function(h){if(h==='region')RGN.tab='overview';const m=/^region\/(\w+)$/.exec(h||'');if(m&&RGN_TABS.some(t=>t[0]===m[1])){RGN.tab=m[1];return 'region';}return f.apply(this,arguments);})(uxHashView);
/* a jump to something in a hidden tab opens that tab first; one asked for from another page picks it before drawing */
uxJump=(f=>function(target){
  if(S.view==='region'){const el=typeof target==='string'?document.querySelector(target):target,p=el&&el.closest&&el.closest('.rgn-pane');if(p)rgnShow(p.dataset.rgn);}
  return f.apply(this,arguments);})(uxJump);
uxOpen=(f=>function(view,setup,target){if(view==='region'&&typeof target==='string'){const t=rgnTabOfSel(target);if(t)RGN.tab=t;}return f.apply(this,arguments);})(uxOpen);
/* the tutorial sends a player to the region to open another nation's page: the Nations tab */
tutGo=(f=>function(v,b,to){if(v==='region')RGN.tab=(to&&rgnTabOfSel(to))||'nations';return f.apply(this,arguments);})(tutGo);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='region')rgnHash();return r;})(go);
/* links that open a particular tab: the daily desk's "visit another nation" (Nations), the bell's reply notice (Board),
   and any [data-rgn-tab] */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="dd-go"][data-k="visit"],[data-act="nt-go"][data-v="region"],[data-rgn-tab]');if(!el)return;
  if(el.dataset.rgnTab){if(RGN_TABS.some(x=>x[0]===el.dataset.rgnTab))RGN.tab=el.dataset.rgnTab;return;}
  if(el.dataset.act==='dd-go'){RGN.tab='nations';return;}
  const k=el.querySelector('.nt-k');if(k&&k.textContent.trim().startsWith(NOTIF_K.rmbre))RGN.tab='board';
},true);
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('rgn-tab'))return;
  const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d&&e.key!=='Home'&&e.key!=='End')return;e.preventDefault();
  const i=RGN_TABS.findIndex(x=>x[0]===t.dataset.v),L=RGN_TABS.length,j=e.key==='Home'?0:e.key==='End'?L-1:(i+d+L)%L;rgnSetTab(RGN_TABS[j][0],true);
});
/* the Nations tab's table, drawn again on its own (a search as it is typed, a quick look, more rows). The page no
   longer matches the last full drawing, so render() must not skip the next one as unchanged (RENDER_LAST): clearing
   a search back to how the page was drawn would otherwise leave the searched table on screen */
function rgnPaintList(){
  const el=document.getElementById('rgn-list');if(!el||S.view!=='region'){render();return;}
  el.innerHTML=rgnListHTML(allNations(),Date.now());RENDER_LAST.k=null;
}
function rgnPeek(id,focus){
  RGN.peek=RGN.peek===id?'':id;rgnPaintList();
  if(focus){const b=document.getElementById('rgn-pkb-'+id);if(b)try{b.focus({preventScroll:true});}catch(e){}}
}
/* a welcome letter to a new nation: the Messages page, the conversation with it open and a greeting begun (the
   player's own half-written letter to it, if there is one, is kept instead) */
function rgnWelcome(id){
  const x=findNation(id);if(!x||!S.nation||OBS||S.mode!=='world')return;
  dmSetPeer(id);
  if(!(S.msgDraft||'').trim())S.msgDraft=`Welcome to ${REG.the||REGION}, ${x.n.name}! ${S.nation.name} is glad to have you as a neighbour. If you would like a hand finding your feet, or a first trade, write back.`;
  go('messages');if(markThreadRead(id))render();
  const ta=document.getElementById('dm-text');if(ta){try{ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);}catch(e){}}
}
/* a reaction on a board message (functions/board.js rmbReact): shown at once, taken back if the server refuses it */
async function rmbReactSend(pid,k){
  if(!S.nation||S.mode!=='world'||OBS||RGN.rxBusy||!RMB_RX.some(r=>r[0]===k))return;
  const o=rmbAll().find(q=>q.p.id===pid);if(!o)return;
  const rv=o.p.rv||{},cur=RGN.rx[pid]!==undefined?RGN.rx[pid]:(rv[S.uid]||'');
  RGN.rx[pid]=cur===k?'':k;RGN.pick='';RGN.rxBusy=pid;render();
  try{const api=await window.claude.use('civic');if(!api||typeof api.request!=='function')throw Object.assign(new Error('Reconnect first.'),{code:'unavailable'});
    const r=await api.request({op:'topicReact',reg:REG.id,post:pid,e:k}),d=r&&r.data&&typeof r.data.e==='string'?r.data:r;
    if(d&&typeof d.e==='string')RGN.rx[pid]=d.e;}
  catch(e){delete RGN.rx[pid];const c=e&&e.code;
    toast(['rmb_missing','rmb_full','moderated','banned','nation_required','region_disabled','paced'].includes(c)&&e.message?e.message:'The reaction could not be saved. Try again in a moment.');}
  finally{RGN.rxBusy='';render();
    if(S.view==='region'){const b=document.querySelector(`[data-act="rmb-rx"][data-p="${pid}"][data-v="${k}"]`)||document.querySelector(`[data-act="rmb-pick"][data-p="${pid}"]`);if(b)try{b.focus({preventScroll:true});}catch(e){}}}
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');
  if(!el){
    /* a click on a row of the Nations table, off its links and buttons (and not the end of selecting its text), opens its quick look */
    const tr=e.target.closest&&e.target.closest('tr.rgn-row');
    if(tr&&S.view==='region'&&!e.target.closest('a,button,input,select,textarea,label')){let sel='';try{sel=String(window.getSelection()||'');}catch(err){}if(!sel)rgnPeek(tr.dataset.id,true);}
    return;
  }
  const a=el.dataset.act;if(!a||!/^(rgn-|rmb-(rx|pick|reply)$)/.test(a))return;
  if(a==='rgn-tab'){rgnSetTab(el.dataset.v,!el.closest('.rgn-pane'));return;}
  if(a==='rgn-peek'){rgnPeek(el.dataset.id,true);return;}
  if(a==='rgn-filter'){
    const v=el.dataset.v,away=RGN.tab!=='nations';RGN.f=rgnFilters().some(o=>o[0]===v)?v:'all';RGN.n=RGN_PAGE;RGN.peek='';
    if(away){RGN.tab='nations';render();rgnSetTab('nations',false);}else render();
    const b=document.querySelector(`[data-act="rgn-filter"][data-v="${RGN.f}"]`);if(b)try{b.focus({preventScroll:!away});}catch(err){}
    return;
  }
  if(a==='rgn-more'){
    const from=RGN.n;RGN.n+=RGN_PAGE;rgnPaintList();
    const b=document.querySelectorAll('#rgn-list .rgn-pk-b')[from];if(b)try{b.focus({preventScroll:true});}catch(err){}
    return;
  }
  if(a==='rgn-clear'){RGN.q='';RGN.f='all';RGN.n=RGN_PAGE;RGN.peek='';render();const q=document.getElementById('rgn-q');if(q)q.focus({preventScroll:true});return;}
  if(a==='rgn-welcome'){rgnWelcome(el.dataset.id);return;}
  if(a==='rmb-reply'){
    const p=el.dataset.p||'',was=RGN.re;RGN.re=p&&RGN.re!==p?p:'';if(RGN.re!==was)RGN.reDraft='';render();
    if(RGN.re){const t=document.getElementById('rmb-re-text');if(t)t.focus();}
    else if(was){const b=document.querySelector(`[data-act="rmb-reply"][data-p="${was}"]`);if(b)try{b.focus({preventScroll:true});}catch(err){}}
    return;
  }
  if(a==='rmb-pick'){RGN.pick=el.dataset.p||'';render();const b=document.querySelector(`[data-act="rmb-rx"][data-p="${RGN.pick}"]`);if(b)try{b.focus({preventScroll:true});}catch(err){}return;}
  if(a==='rmb-rx'){rmbReactSend(el.dataset.p,el.dataset.v);return;}
});
/* the search finds as it is typed, with the table drawn again on its own so the box keeps its focus */
document.addEventListener('input',e=>{if(!e.target||e.target.id!=='rgn-q')return;RGN.q=e.target.value.slice(0,80);RGN.n=RGN_PAGE;RGN.peek='';rgnPaintList();});
/* Escape closes the open picker of reactions or the reply being written */
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||S.view!=='region')return;
  if(RGN.pick){const p=RGN.pick;RGN.pick='';render();const b=document.querySelector(`[data-act="rmb-pick"][data-p="${p}"]`);if(b)b.focus({preventScroll:true});return;}
  if(RGN.re&&e.target&&e.target.id==='rmb-re-text'&&!RGN.reDraft.trim()){const p=RGN.re;RGN.re='';render();const b=document.querySelector(`[data-act="rmb-reply"][data-p="${p}"]`);if(b)b.focus({preventScroll:true});}
});
/* the bell: a reply to one of your messages on the board, in the last week (Settings › Notifications can mute it) */
NOTIF_K.rmbre='Message board';
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||S.mode!=='world'||OBS||!S.uid)return [];
  const me=S.uid,all=rmbAll(),mine=new Set(all.filter(o=>o.aid===me&&!o.p.of).map(o=>o.p.id));if(!mine.size)return [];
  return all.filter(o=>o.p.re&&mine.has(o.p.re)&&o.aid!==me&&now-o.p.t<7*DAY).map(o=>({t:o.p.t,k:'rmbre',kl:NOTIF_K.rmbre,
    txt:`${o.p.of?(o.p.nm||'The Edictum team'):nameOf(o.aid)} replied to your message on the board: “${o.p.x.length>80?o.p.x.slice(0,79)+'…':o.p.x}”`,go:'region'}));
});

/* a reply from the Edictum team to a support ticket, not yet read on the Help page (src/shim.js, supportCheck) */
navBadges=(f=>function(){const b=f.apply(this,arguments),k=S.view==='help'?0:supUnread();if(k)(b.help=b.help||[]).push({h:`<span class="badge" aria-hidden="true">${k}</span>`,t:k===1?'a reply from the team':k+' replies from the team'});return b;})(navBadges);
navSigOf=(f=>function(){return f.apply(this,arguments)+'|sup'+(S.view==='help'?0:supUnread());})(navSigOf);
/* ───────── the newspaper, round two: more of the game in the paper, the press office's mandate, the press
   achievements, the address of an edition and the bar under the masthead. Kept at the end so these wrappers sit
   outside every other wrapper of go, uxHashView and navAfter. ───────── */
for(const [k,v] of [['dspPush',2],['dspBury',3]])Object.defineProperty(MD_COST,k,{value:v,enumerable:false,writable:true,configurable:true});
Object.assign(DSP_GO,{community:'The Community Board',passport:'Your passport',wonder:'The Great Statue',messages:'Messages',shop:'The Shop'});

/* the Community Board's newest topics, read when the paper opens and every ten minutes while it is open (one query);
   a story source reads them as they were last heard */
const DSP_CB={reg:'',at:0,busy:false,list:[]};
function dspCbLoad(){
  if(!S.db||S.mode==='local'||DSP_CB.busy||typeof cbPost!=='function')return;
  if(DSP_CB.reg===REG.id&&Date.now()-DSP_CB.at<10*60000)return;
  const reg=REG.id;DSP_CB.busy=true;
  Promise.resolve().then(()=>S.db.collection('cb/'+reg+'/posts').orderBy('t','desc').limit(25).get()).then(qs=>{
    const list=qs.docs.map(d=>cbPost(d.id,d.data())).filter(p=>p&&!p.hd&&!p.of&&p.ti);
    Object.assign(DSP_CB,{reg,at:Date.now(),busy:false,list});dspXRev++;if(S.view==='dispatch'&&reg===REG.id)render();
  },()=>{Object.assign(DSP_CB,{reg,at:Date.now(),busy:false,list:DSP_CB.reg===reg?DSP_CB.list:[]});});
}
VIEWS_EXT.dispatch=(f=>function(now){dspCbLoad();return f.apply(this,arguments);})(VIEWS_EXT.dispatch);
/* an edition is filed only once the board has been heard, so every filed copy has its stories */
dspCanFreeze=(f=>function(){return f.apply(this,arguments)&&DSP_CB.reg===REG.id&&DSP_CB.at>0;})(dspCanFreeze);
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id||DSP_CB.reg!==REG.id)return [];
  const day=DSP_CB.list.filter(p=>p.t>=ctx.from&&p.t<ctx.to&&p.t<=ctx.now).sort((a,b)=>b.rc-a.rc||a.t-b.t||(a.id<b.id?-1:1)).slice(0,2);
  return day.map(p=>{const nm=dspClean(p.nm,40)||'A nation',ti=dspClean(p.ti,90);
    return {k:'cb:'+p.id,t:p.t,sec:'society',kick:'The Community Board',h:p.rc>=3?`Debate on the board: “${ti}”`:`${nm} asks the region: “${ti}”`,
      b:`${nm} started a topic on the Community Board${p.rc?`, and ${p.rc===1?'one reply has':p.rc+' replies have'} come in so far`:''}. The board’s regulars say they will get to it after lunch.`,
      who:findNation(p.a)?[p.a]:[],w:p.rc>=5?5:3,go:'community'};});
});

/* the Great Statue: work begun, nations joining, each stage finished (the earliest 'wndr' log entry of that stage
   across the region: wndRaise writes one for every nation that gave to it), and the diplomatic gifts sent that day */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,ph=new Map(),joins=[],players=allNations().filter(x=>!x.npc&&x.n&&x.n.name);
  let name='the Great Statue';try{name=wndName();}catch(e){}
  for(const x of players){const n=x.n,mv=n.mvAt||0;
    if(wndMine(n)){for(const l of n.log||[])if(l&&l.k==='wndr'&&inW(l.t)&&l.t>=mv){const i=+l.a;if(!Number.isInteger(i)||i<0||i>=WND_N)continue;const g=ph.get(i)||{t:l.t,who:[]};g.t=Math.min(g.t,l.t);if(!g.who.includes(x.id))g.who.push(x.id);ph.set(i,g);}
      if(inW(n.wnd.t0))joins.push({id:x.id,t:n.wnd.t0,nm:dspClean(n.name,40)});}
    /* gifts: a nation's first of the day */
    const g=(Array.isArray(n.gft)?n.gft:[]).filter(g=>g&&inW(g.t)&&g.t>=mv&&typeof g.to==='string'&&GF_KINDS[g.k]).sort((a,b)=>a.t-b.t)[0];
    if(g){const y=findNation(g.to);if(y){let what=GF_KINDS[g.k][0].toLowerCase();try{what=fill(GF_KINDS[g.k][1],n,null);}catch(e){}
      out.push({k:'gift:'+x.id+':'+g.t,t:g.t,sec:'world',kick:'Diplomacy',h:`${dspClean(n.name,40)} sends ${dspClean(y.n.name,40)} a present`,b:`A parcel from ${dspClean(n.name,40)} has arrived in ${dspClean(y.n.capital,40)||'the capital'}: ${dspClean(what,120)}. Diplomats on both sides are said to be touched, and slightly suspicious.`,who:[x.id,g.to],w:3,go:'diplomacy'});}}
  }
  joins.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
  let start=0;try{start=wndState().start;}catch(e){}
  if(inW(start)&&joins.length&&joins[0].t===start){const j=joins.shift();out.push({k:'wnd:begun',t:j.t,sec:'culture',kick:'The Great Statue',h:`Work begins on ${name}`,b:`${j.nm} has delivered the first loads to the building site in the middle of ${REG.the}. Every nation of the region is asked to help, and the hoarding is already covered in flags.`,who:[j.id],w:6,go:'wonder'});}
  if(joins.length===1)out.push({k:'wnd:join:'+joins[0].id,t:joins[0].t,sec:'culture',kick:'The Great Statue',h:`${joins[0].nm} joins the work on ${name}`,b:`${joins[0].nm} has sent its first gift to the building site. The foreman has added its name to the list on the hoarding.`,who:[joins[0].id],w:3,go:'wonder'});
  else if(joins.length>1)out.push({k:'wnd:joins',t:joins[0].t,sec:'culture',kick:'The Great Statue',h:`${joins.length} nations join the work on ${name}`,b:`New names on the hoarding today: ${list(joins.slice(0,6).map(j=>j.nm))}${joins.length>6?' and more':''}.`,who:joins.slice(0,6).map(j=>j.id),w:4,go:'wonder'});
  for(const [i,g] of ph){const P=WND_PH[i],last=i===WND_N-1;
    out.push({k:'wnd:ph:'+i,t:g.t,sec:last?'front':'culture',kick:'The Great Statue',h:last?`${cap1(name)} is unveiled`:`The Great Statue reaches stage ${i+1} of ${WND_N}: ${P[0].toLowerCase()}`,
      b:`${P[1]} ${g.who.length===1?'One nation':g.who.length+' nations'} gave to this stage.${last?' Next, says the Office of Monuments, the region builds a Great Lighthouse on its coast.':''}`,who:g.who.slice(0,8),w:last?9:5,go:'wonder'});}
  return out;
});

/* the Great Lighthouse: work begun, nations joining, each phase finished (the earliest finishing gift, n.lth.fx, or the
   earliest 'lthr' entry of that phase across the region) and, on the front page, the lighting with its top three */
Object.defineProperty(DSP_GO,'wonder',{get:()=>lthOpen()?'The Great Lighthouse':'The Great Statue',enumerable:true,configurable:true,set(){}});
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const players=allNations().filter(x=>!x.npc&&x.n&&x.n.name&&lthMine(x.n));if(!players.length)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,ph=new Map(),joins=[],name=lthName(),kick='The Great Lighthouse';
  for(const x of players){const w=x.n.lth,mv=x.n.mvAt||0;
    const seen=(i,t)=>{if(!Number.isInteger(i)||i<0||i>=LTH_N||!inW(t)||t<mv)return;const g=ph.get(i);ph.set(i,{t:g?Math.min(g.t,t):t});};
    for(const [k,t] of Object.entries(w.fx||{}))seen(+k,t);
    for(const l of x.n.log||[])if(l&&l.k==='lthr')seen(+l.a,l.t);
    if(inW(w.t0)&&w.t0>=mv)joins.push({id:x.id,t:w.t0,nm:dspClean(x.n.name,40)});}
  joins.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
  let L=null;try{L=lthState();}catch(e){}
  if(L&&inW(L.start)&&joins.length&&joins[0].t===L.start){const j=joins.shift();out.push({k:'lth:begun',t:j.t,sec:'culture',kick,h:`Work begins on ${name}`,b:`${j.nm} has sent the first cartloads down to the shore nearest the Great Statue, where ${name.replace(/^The /,'the ')} is to stand. Every phase needs at least ${LTH_HANDS} nations, so the Office of Monuments is asking everyone.`,who:[j.id],w:6,go:'wonder'});}
  if(joins.length===1)out.push({k:'lth:join:'+joins[0].id,t:joins[0].t,sec:'culture',kick,h:`${joins[0].nm} joins the work on ${name}`,b:`${joins[0].nm} has sent its first gift to the lighthouse. The keeper has written its name in the logbook, under the weather.`,who:[joins[0].id],w:3,go:'wonder'});
  else if(joins.length>1)out.push({k:'lth:joins',t:joins[0].t,sec:'culture',kick,h:`${joins.length} nations join the work on ${name}`,b:`New names in the keeper’s logbook today: ${list(joins.slice(0,6).map(j=>j.nm))}${joins.length>6?' and more':''}.`,who:joins.slice(0,6).map(j=>j.id),w:4,go:'wonder'});
  for(const [i,g] of ph){const P=LTH_PH[i],last=i===LTH_N-1,who=players.filter(x=>lthGave(x.n.lth,i)>0).map(x=>x.id);
    const top=last&&L?L.who.slice(0,3):[];
    out.push({k:'lth:ph:'+i,t:g.t,sec:last?'front':'culture',kick,h:last?`${cap1(name)} is lit`:`The Great Lighthouse reaches phase ${i+1} of ${LTH_N}: ${P[0].toLowerCase()}`,
      b:`${P[1]} ${who.length===1?'One nation':who.length+' nations'} gave to this phase.${top.length?` The plaque names ${list(top.map((x,k)=>`${dspClean(x.name,40)} in ${LTH_MEDAL[k]}`))}.`:''}`,who:(top.length?top.map(x=>x.id):who).slice(0,8),w:last?9:5,go:'wonder'});}
  return out;
});

/* the Great Dam in the Dispatch: work begun, each phase finished, and the opening on the front page with its top five */
Object.defineProperty(DSP_GO,'wonder',{get:()=>damOpen()?'The Great Dam':lthOpen()?'The Great Lighthouse':'The Great Statue',enumerable:true,configurable:true,set(){}});
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const players=allNations().filter(x=>!x.npc&&x.n&&x.n.name&&damMine(x.n));if(!players.length)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,ph=new Map(),name=damName(),kick='The Great Dam';
  for(const x of players){const w=x.n.dam,mv=x.n.mvAt||0;
    for(const [k,t] of Object.entries(w.fx||{})){const i=+k;if(!Number.isInteger(i)||i<0||i>=DAM_N||!inW(t)||t<mv)continue;const g=ph.get(i);ph.set(i,{t:g?Math.min(g.t,t):t});}}
  let L=null;try{L=damState();}catch(e){}
  if(L&&inW(L.start)){const f=players.find(x=>(x.n.dam.t0||0)===L.start);if(f)out.push({k:'dam:begun',t:L.start,sec:'culture',kick,h:`Work begins on ${name}`,b:`${dspClean(f.n.name,40)} has sent the first cartloads up the valley where ${name.replace(/^The /,'the ')} is to stand. It has twenty phases, and the first ones need a great deal of food and timber.`,who:[f.id],w:6,go:'wonder'});}
  for(const [i,g] of ph){const P=DAM_PH[i],last=i===DAM_N-1,who=players.filter(x=>damGave(x.n.dam,i)>0).map(x=>x.id),top=last&&L?L.who.slice(0,5):[];
    out.push({k:'dam:ph:'+i,t:g.t,sec:last?'front':'culture',kick,h:last?`${cap1(name)} is open`:`The Great Dam reaches phase ${i+1} of ${DAM_N}: ${P[0].toLowerCase()}`,
      b:`${P[1]} ${who.length===1?'One nation':who.length+' nations'} gave to this phase.${top.length?` The plaque names ${list(top.map((x,k)=>`${dspClean(x.name,40)} in ${DAM_MEDAL[k]} place`))}.`:''}`,who:(top.length?top.map(x=>x.id):who).slice(0,8),w:last?9:(i+1)%5===0?6:4,go:'wonder'});}
  return out;
});
dspPic=(f=>function(s,size,byId){
  if(!s||!/Great Dam/.test(s.kick||''))return f.apply(this,arguments);
  try{const L=damState(),nm=damName(),d=Math.min(L.done,DAM_N),fig=(cls,plate,cap)=>`<figure class="dsp-pic dsp-pic-${cls}">${plate}<figcaption class="dsp-cap">${cap}</figcaption></figure>`,k=size==='l'?'p':'s';
    return fig(k,dspPlate(k,dspFit(damSVG(L.done,L.frac,{}),...DSP_PLATE[k]),nm),`${esc(nm)}${d>=DAM_N?', open.':`, at phase ${d+1} of ${DAM_N}: ${esc(DAM_PH[d][0].toLowerCase())}.`}`);}catch(e){return '';}
})(dspPic);

/* the new mayors of the day (c.my.t) and the cabinet reshuffles (two or more ministers appointed, n.cab[*].t) */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now;
  for(const x of allNations()){if(x.npc||!x.n||!x.n.name)continue;const n=x.n,mv=n.mvAt||0,N=dspClean(n.name,40);
    for(const c of Array.isArray(n.cities)?n.cities:[]){const my=c&&c.my;if(!my||!inW(my.t)||my.t<mv)continue;const tr=CX_TRAITS[my.tr],nm=dspClean(my.nm,40)||'A new mayor',cn=dspClean(cityLabel(n,c),40);
      out.push({k:'mayor:'+x.id+':'+(c.id||c.c)+':'+my.t,t:my.t,sec:'society',kick:'Cities',h:`${nm} becomes mayor of ${cn}`,b:`${N} has appointed ${nm}${tr?', '+tr[0].toLowerCase()+',':''} to run ${cn}.${tr?' '+tr[1]:''}`,who:[x.id],w:3,go:'cities'});}
    const cab=n.cab&&typeof n.cab==='object'?n.cab:null;if(!cab)continue;
    const got=PF_KEYS.filter(pf=>cab[pf]&&inW(cab[pf].t)&&cab[pf].t>=mv&&cab[pf].t-(n.founded||0)>2*36e5);
    if(got.length>=2)out.push({k:'cab:'+x.id,t:Math.min(...got.map(pf=>cab[pf].t)),sec:'politics',kick:'Government',h:`Reshuffle in ${N}: ${got.length} new ministers`,
      b:`New faces around the cabinet table in ${dspClean(n.capital,40)||'the capital'}: ${list(got.map(pf=>`${dspClean(cab[pf].nm,40)} as ${PF[pf][2]}`))}.`,who:[x.id],w:4,go:'government'});
  }
  return out;
});

/* log entries the paper did not read before: an emergency budget, a tax decree, a restored policy, a recruit, a passport
   endorsement, a building's gold upgrade and a city's walls */
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now,seen=new Set();
  const bud=k=>{try{return gvBudName(k);}catch(e){return String(k||'a department');}};
  for(const x of allNations()){if(x.npc||!x.n||!x.n.name)continue;const n=x.n,mv=n.mvAt||0,N=dspClean(n.name,40),CAP=dspClean(n.capital,40)||'the capital';
    for(const l of n.log||[]){if(!l||!inW(l.t)||l.t<mv)continue;const k='lx:'+x.id+':'+l.t+':'+l.k+':'+(l.a||'');if(seen.has(k))continue;seen.add(k);
      const y=l.a&&findNation(l.a),Y=y?dspClean(y.n.name,40):'';
      if(l.k==='budget')out.push({k,t:l.t,sec:'business',kick:'Budget',h:`Emergency budget in ${N}`,b:`By decree, ${N} has moved ${dspClean(l.fx,6)||'some'} points of its budget from ${bud(l.a)} to ${bud(l.b)}. The finance ministry calls it “a small adjustment”; the losing department calls it something else.`,who:[x.id],w:4,go:'government'});
      else if(l.k==='tax'&&(l.a==='cut'||l.a==='raise')){const cut=l.a==='cut',to=isFinite(+l.b)&&l.b!==''?pctS(+l.b):'',pts=dspClean(l.fx,6)||String(GV_TAX);
        out.push({k,t:l.t,sec:'business',kick:'Taxes',h:cut?`${N} cuts income tax by decree`:`${N} raises income tax by decree`,
          b:cut?`By decree, ${N} has cut income tax by ${pts} points${to?`, to ${to}`:''}. Every department’s budget shrinks by the same part. Business leaders call it “a start”; the department heads have formed a queue at the Treasury.`
            :`By decree, ${N} has raised income tax by ${pts} points${to?`, to ${to}`:''}. Every department’s budget grows by the same part. The finance ministry calls it “a contribution”; taxpayers in ${dspClean(n.capital,40)||'the capital'} are calling it several other things.`,who:[x.id],w:4,go:'government'});}
      else if(l.k==='restore')out.push({k,t:l.t,sec:'politics',kick:'Government',h:`${N} brings back a repealed policy`,b:`${N} has restored ${dspClean(l.b,60)||'a policy it repealed'}, by decree. Opponents point out it was abolished last week; ministers point out that was last week.`,who:[x.id],w:3,go:'government'});
      else if(l.k==='recruit')out.push({k,t:l.t,sec:'society',kick:'New arrivals',h:Y?`${N} recruits ${Y}`:`${N} recruits a new nation`,b:`${Y||'A newly founded nation'} came to ${REG.the} on the word of ${N}, whose recruiting drive has been described as “persistent”.`,who:y?[x.id,l.a]:[x.id],w:3,go:'nation'});
      else if(l.k==='ppend')out.push({k,t:l.t,sec:'world',kick:'Passports',h:Y?`New ink in ${N}’s passport: ${Y}`:`New ink in ${N}’s passport`,b:`The stamp of ${Y||'a neighbour'} in ${N}’s passport now carries a ${dspClean(l.fx,120)||'new endorsement'}. The passport office has asked for a bigger stamp pad.`,who:y?[x.id,l.a]:[x.id],w:3,go:'passport'});
      else if(l.k==='bgold')out.push({k,t:l.t,sec:'business',kick:'Cities',h:`${dspClean(l.b,60)||'A building'} in ${dspClean(l.a,60)||CAP} goes gold`,b:`${N} has fitted the last, gold upgrade to the ${dspClean(l.b,60)||'building'} in ${dspClean(l.a,60)||CAP}, which now works at double strength. A ribbon was cut, then framed.`,who:[x.id],w:4,go:'cities'});
      else if(l.k==='cxm'){const A=dspClean(l.a,60)||CAP,won=l.c===1;out.push({k,t:l.t,sec:'society',kick:'Cities',h:won?`A gamble pays off in ${A}`:`A gamble goes wrong in ${A}`,b:`${dspClean(l.fx,240)}. ${N} chose “${dspClean(l.b,60)}”, and it ${won?'paid off':'went badly'}. The city talks of nothing else.`,who:[x.id],w:2,go:'cities'});}
      else if(l.k==='cxn'){const how=l.b==='1'?' It paid off.':l.b==='0'?' It went badly.':'';out.push({k,t:l.t,sec:'politics',kick:'The nation',h:`${N} decides: “${dspClean(l.a,60)}”`,b:`${dspClean(l.fx,240)}. The government of ${N} chose “${dspClean(l.a,60)}”, and every city will feel it.${how}`,who:[x.id],w:3,go:'cities'});}
      else if(l.k==='gsopen'||l.k==='gs2'){const A=dspClean(l.a,60)||CAP,two=l.k==='gs2',gsCp=k=>typeof gsCapOf==='function'?gsCapOf(k,l.t):28+5*k,gsWh=typeof gsWinH==='function'?gsWinH(l.t):21;out.push({k,t:l.t,sec:'politics',kick:'Defence',h:two?`${N}’s General Staff becomes High Command`:`${N} opens a General Staff in ${A}`,b:two?`The generals in ${A} have moved their maps into bigger rooms: ${N}’s High Command${l.b?`, a ${dspClean(l.b,60)},`:''} lets its army take up to ${gsCp(2)} hexes in any ${gsWh} hours. Its neighbours have been counting the boots.`:`Maps on every wall in ${A}: ${N}’s new General Staff lets its army take up to ${gsCp(1)} hexes in any ${gsWh} hours, where most armies may take ${gsCp(0)}. Its neighbours have noticed.`,who:[x.id],w:4,go:'cities'});}
      else if(l.k==='cwall')out.push({k,t:l.t,sec:'society',kick:'Cities',h:`New walls for ${dspClean(l.a,60)||CAP}`,b:`The walls of ${dspClean(l.a,60)||CAP} in ${N} have reached level ${dspClean(l.b,2)||'1'}. Residents report feeling safer and slightly more enclosed.`,who:[x.id],w:3,go:'cities'});
    }
  }
  return out;
});

/* rank-ups in the honours, worked out from n.ach (each achievement's first time) as the bell does; a jump of three or
   more ranks at one moment is a record catching up, not news */
const DSP_RANK_MIN=8;
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[];
  for(const x of allNations()){if(x.npc||!x.n||!x.n.name||!x.n.ach||typeof x.n.ach!=='object')continue;const n=x.n,mv=n.mvAt||0;
    let mx=0;for(const id in n.ach){const t=n.ach[id];if(typeof t==='number'&&t>mx)mx=t;}if(mx<ctx.from)continue;
    const e=achEarnedIds(n).map(id=>[n.ach[id],ACH_TIER[ACH_BY_ID[id].t].p]).filter(v=>typeof v[0]==='number').sort((a,b)=>a[0]-b[0]);
    let cum=0;
    for(let j=0;j<e.length;){const t=e[j][0];let pts=0;while(j<e.length&&e[j][0]===t){pts+=e[j][1];j++;}const r0=achRankOf(n,cum).i;cum+=pts;if(t>=ctx.to)break;const r1=achRankOf(n,cum).i;
      if(r1>r0&&r1-r0<3&&r1>=DSP_RANK_MIN&&t>=ctx.from&&t<=ctx.now&&t>=mv){const R=ACH_RANKS[r1],N=dspClean(n.name,40);
        out.push({k:'rank:'+x.id+':'+r1,t,sec:'society',kick:'Honours',h:`${N} rises to the rank of ${R[1]}`,b:`${N} now holds the rank of ${R[1]} in the honours of ${REG.the}, with ${fmt0(cum)} points. ${R[2]}`,who:[x.id],w:r1>=20?6:4,go:'achievements'});}}
  }
  return out;
});
/* the letters from Mission Control make the paper under their own titles */
dspIssueTitle=(f=>function(is,n){const m=is&&typeof is.id==='string'&&/^mc-(\d+)$/.exec(is.id);if(m&&MC_TITLES[+m[1]-1])return 'Mission Control: '+MC_TITLES[+m[1]-1];return f.apply(this,arguments);})(dspIssueTitle);

/* the press achievements (tallies dsp:*, kept by the page: dspPost, dspPoAct, dspFrontCheck, dspNameSave; the reading
   streak in n.dsp.rb) */
achDef('press','press-ad','b','Small Print','Place a classified advertisement in the newspaper.',1,x=>aT(x,'dsp:ad'));
achDef('press','press-round','b','Paper Round','Read the newspaper 7 days in a row.',7,x=>(x.n.dsp&&x.n.dsp.rb)||0);
achDef('press','press-subscriber','s','Loyal Subscriber','Read the newspaper 30 days in a row.',30,x=>(x.n.dsp&&x.n.dsp.rb)||0);
achDef('press','press-front','s','Front Page','Be the lead story of an edition of the newspaper.',1,x=>aT(x,'dsp:lead'));
achDef('press','press-fold','g','Above the Fold','Make the front page of the newspaper 10 times.',10,x=>aT(x,'dsp:front'));
achDef('press','press-hold','p','Hold the Front Page','Be the lead story of the newspaper 10 times.',10,x=>aT(x,'dsp:lead'));
achDef('press','press-spin','s','Spin Doctor','Have your press office push a story up the newspaper.',1,x=>aT(x,'dsp:push'));
achDef('press','press-bury','g','Buried on Page Nine','Have your press office bury 5 stories.',5,x=>aT(x,'dsp:bury'));
achDef('press','press-streisand','b','The Story They Tried to Bury','Have the editor print that you asked for a story to be buried.',1,x=>aT(x,'dsp:buryx'),{sec:'Some stories only grow when you sit on them.'});
achDef('press','press-name','g','Paper of Record','As Delegate of the Regional Assembly, give the newspaper a new name.',1,x=>aT(x,'dsp:name'));

/* #dispatch/<edition> opens that edition; plain #dispatch today's; #dispatch/<region>[/<edition>] another region's paper */
uxHashView=(f=>function(h){if(h==='dispatch'){S.dspNo=null;S.dspReg='';return 'dispatch';}const m=/^dispatch\/(?:([a-z][a-z0-9-]{1,40})(?:\/|$))?(\d{1,6})?$/.exec(h||'');
  if(m&&(m[1]?!!REG_BY_ID[m[1]]:!!m[2])){S.dspReg=m[1]&&m[1]!==REG.id?m[1]:'';S.dspNo=m[2]?+m[2]:null;S.dspMineI=0;return 'dispatch';}return f.apply(this,arguments);})(uxHashView);
go=(f=>function(v){const r=f.apply(this,arguments);if(S.view==='dispatch')dspHash();return r;})(go);
/* on a phone the bar under the masthead sticks under the top bar, when that bar sticks */
function dspDom(){
  if(S.view!=='dispatch')return;const m=document.getElementById('main'),sd=document.querySelector('.side');
  if(m)m.style.setProperty('--dsp-top',(navNarrow()&&sd&&getComputedStyle(sd).position==='sticky'?sd.offsetHeight:0)+'px');
}
navAfter=(f=>function(){const r=f.apply(this,arguments);try{dspDom();}catch(e){}return r;})(navAfter);


/* ───────── land credits for deeds: crises, gambles, city titles, gold upgrades and trade deals (13 November 2026) ─────────
   Five kinds of deed pay land credits of their own:
   - a crisis the player decides in time (not one the cabinet signs): DL_CRS, and DL_CRS_BEST more when a gamble
     in the crisis came off (the gamble is also a gamble won, below);
   - a gamble won: DL_GMB, and DL_LONG more when its odds were one in four;
   - a city title (Town, Great City, Metropolis; see "Round 11, K"; and since 11 December 2026 every step of BLK_TI,
     Village to World City): DL_TITLE each;
   - a building upgraded to gold, its fifth upgrade: DL_GOLD each, for up to DL_GOLD_MAX buildings. The Warehouse has
     its own track and its own two credits (whLc), and cxUpgradable leaves it out;
   - trade deals signed: DL_TRADE pays at 10, 50, 100 and 250.
   The counts come from what the record already keeps for life (dlCount): crises from n.crd and the tally's crs,
   gambles won from n.gmb.w and the tally's gmb:w:*, crisis gambles won from gmb:crs, wins at one in four from
   gmb:w:25, signed deals from log:trade; titles from every city's step (blkTi) and gold from cxUps. n.dlc {c,b,g,l,t,u,r}
   keeps the most ever paid of each, so a city lost in war, a building pulled down or a tally that runs out of room
   takes nothing back, and nothing pays twice. A commit hook raises n.dlc and tells of it in one toast; the first time
   it runs on a record (no n.dlc yet), it pays for everything done before this build, as back pay. */
const DL_CRS=1,DL_CRS_BEST=1,DL_GMB=1,DL_LONG=2,DL_TITLE=2,DL_GOLD=2,DL_GOLD_MAX=50,DL_TRADE=[[10,2],[50,3],[100,5],[250,10]];
const DL_KEYS=['c','b','g','l','t','u','r'],DL_TOP={c:100000,b:100000,g:100000,l:100000,t:1000,u:DL_GOLD_MAX,r:DL_TRADE.length};
function dlOf(n){const o=n&&n.dlc&&typeof n.dlc==='object'?n.dlc:{},r={};for(const k of DL_KEYS)r[k]=Number.isInteger(o[k])&&o[k]>0?Math.min(o[k],DL_TOP[k]):0;return r;}
/* what the record shows today, each count clamped like n.dlc */
function dlCount(n,now){
  const T=(n&&n.tly)||{},tl=k=>Number.isFinite(T[k])&&T[k]>0?Math.floor(T[k]):0;
  let gw=0;for(const k of Object.keys(T))if(k.startsWith('gmb:w:'))gw+=tl(k);
  let t=0,u=0;
  for(const c of (n&&n.cities)||[]){t+=blkTi(c);for(const b of c.b||[]){try{if(b.d<=now&&cxUpgradable(b.k)&&(b.tr>=2||cxUps(b,now)>=CX_UG_MAX))u++;}catch(e){}}}
  const tr=tl('log:trade'),o={c:Math.max(n.crd|0,tl('crs')),b:tl('gmb:crs'),g:Math.max((n.gmb&&n.gmb.w)|0,gw),l:tl('gmb:w:25'),t,u,r:DL_TRADE.filter(([at])=>tr>=at).length};
  for(const k of DL_KEYS)o[k]=Math.max(0,Math.min(o[k],DL_TOP[k]));
  return o;
}
function dlValue(o){return DL_CRS*o.c+DL_CRS_BEST*o.b+DL_GMB*o.g+DL_LONG*o.l+DL_TITLE*o.t+DL_GOLD*o.u+DL_TRADE.slice(0,o.r).reduce((s,x)=>s+x[1],0);}
function deedCredits(n){return !n||n.npc?0:dlValue(dlOf(n));}
landEarned=(f=>function(n){return f.apply(this,arguments)+deedCredits(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+deedCredits(n);})(earnedAt);
NORM_HOOKS.push((n,d)=>{const o=d&&d.dlc;if(o&&typeof o==='object'&&!Array.isArray(o)){const r=dlOf({dlc:o});n.dlc={};for(const k of DL_KEYS)if(r[k])n.dlc[k]=r[k];}else delete n.dlc;});
/* the words for what was paid: a crisis settled by a gamble that came off is told once, with its gamble */
function dlWhy(a,b){
  const d={};for(const k of DL_KEYS)d[k]=b[k]-a[k];
  const P=[],cg=Math.max(0,Math.min(d.c,d.b,d.g)),cgl=Math.min(cg,d.l),og=d.g-cg,ol=d.l-cgl,at4=(x,of)=>x<=0?'':x>=of?' at one in four':`, ${x} at one in four`;
  if(d.c-cg>0)P.push(`${d.c-cg===1?'a crisis':(d.c-cg)+' crises'} decided in time`);
  if(cg>0)P.push(`${cg===1?'a crisis':cg+' crises'} decided in time with a gamble that came off${at4(cgl,cg)}`);
  if(d.b-cg>0)P.push(`${d.b-cg===1?'a crisis gamble':(d.b-cg)+' crisis gambles'} that came off`);
  if(og>0)P.push(`${og===1?'a gamble':og+' gambles'} won${at4(ol,og)}`);else if(ol>0)P.push(`${ol===1?'a gamble':ol+' gambles'} won at one in four`);
  if(d.t>0)P.push(d.t===1?'a new city title':d.t+' city titles');
  if(d.u>0)P.push(d.u===1?'a building upgraded to gold':d.u+' buildings upgraded to gold');
  if(d.r>0)P.push(`${DL_TRADE[b.r-1][0]} trade deals signed`);
  return P;
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name)return [];
  const first=!n.dlc||typeof n.dlc!=='object',had=dlOf(n),got=dlCount(n,now),next={};
  for(const k of DL_KEYS)next[k]=Math.max(had[k],got[k]);
  n.dlc={};for(const k of DL_KEYS)if(next[k])n.dlc[k]=next[k];
  const add=dlValue(next)-dlValue(had);if(add<=0)return [];
  const why=list(dlWhy(had,next)),it=add===1?'it':'them',paused=typeof lcPaused==='function'&&lcPaused(n);
  const m=first?`Back pay for deeds done before they earned land: ${add===1?'a land credit':add+' land credits'} for ${why}. Spend ${it} on the map.`
    :`${add===1?'A land credit':add+' land credits'} for ${why}. Spend ${it} on the map.`;
  return [{m,k:'land',go:paused||S.view==='map'?null:{v:'map',l:'Open the map'}}];
});
/* Help: the deeds, beside the other ways to earn land */
function dlHelp(){
  return `<p><b>Deeds.</b> A crisis you decide in time earns ${DL_CRS} land credit, and ${DL_CRS_BEST} more when a gamble in it comes off. A gamble won earns ${DL_GMB}, or ${DL_GMB+DL_LONG} at odds of one in four. Every city title (${list(BLK_TI.map(t=>t.n))}) earns ${DL_TITLE}, and every building upgraded to gold earns ${DL_GOLD}, for up to ${DL_GOLD_MAX} buildings. Signing trade deals earns ${list(DL_TRADE.map(([at,k])=>`${k} at ${at}`))}. A city lost or a building pulled down takes none of these back.</p>`;
}
landHelp=(f=>function(n){const h=f.apply(this,arguments),i=h.indexOf('<p><b>Lakes.</b>');return i<0?h:h.slice(0,i)+dlHelp()+'\n    '+h.slice(i);})(landHelp);


/* ───────── land credits: a toast when one arrives ─────────
   Milestones, cities, ranks and the tutorial tell of the credits they pay, but a credit from population growth used to
   arrive with nothing but the number on Map. tick() now asks lcArrivalCheck: a credit grown while the game is open is
   told by a toast with the way to the map, and credits grown since this device last looked are told once, on the
   first tick of the next visit. What is counted is the growth part of landEarned (budgetOf at today's population, less
   the core), kept per nation in this device's storage (LCT_KEY, the last 8 nations). The toast is of its own kind
   ('land'), so the first hour's quiet for rewards does not hold it back. No toast for an observer, a nation not on the
   map, one that spends new credits automatically (those claims show in the bell), one whose gains are paused, or when
   nothing is left to spend. */
const LCT_KEY='edictum.lct',LCT={sd:null,b:NaN};
function lctGrown(n,now){return Math.max(0,budgetOf(popNow(n,now))-CORE_HEXES);}
function lctLoad(){try{const o=JSON.parse(localStorage.getItem(LCT_KEY)||'null');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}}
function lctSave(sd,b){try{const o=lctLoad();delete o[sd];o[sd]=b;const ks=Object.keys(o);for(const k of ks.slice(0,Math.max(0,ks.length-8)))delete o[k];localStorage.setItem(LCT_KEY,JSON.stringify(o));}catch(e){}}
function lctText(n,k,cr,away,onMap){
  return `${k===1?'A land credit has':k+' land credits have'} arrived${away?' since your last visit':''}. ${n.name} has ${cr} to spend${onMap?': select a highlighted block next to your borders':''}.`;
}
function lcArrivalCheck(n,now){
  if(!n||n.npc||OBS||S.mode==='readonly'||cellOf(n.loc)<0)return 0;
  const sd=String(n.seed),b=lctGrown(n,now),first=LCT.sd!==sd;
  if(first){const v=lctLoad()[sd];LCT.sd=sd;LCT.b=typeof v==='number'&&isFinite(v)?v:NaN;}
  const k=b-LCT.b;
  if(b!==LCT.b){LCT.b=b;lctSave(sd,b);}
  if(!(k>0)||n.autoLand||lcPaused(n))return 0;
  const cr=landCredits(n);if(cr<1)return 0;
  const onMap=S.view==='map';
  toast({m:lctText(n,k,cr,first,onMap),k:'land',go:onMap?null:{v:'map',l:'Open the map'}});
  return k;
}


/* ───────── keeping small: land credit gains paused (Settings › Land, n.lcp) ─────────
   A nation that would rather stay small can pause its land credit gains in Settings › Land. Credits are still earned
   as before (population, milestones, cities, ranks and bonuses all count, as landEarned always has), but none can be
   spent while gains are paused: landCredits reads 0, so the map stops offering land, and the land office, the bell, the
   badges and automatic spending stay quiet. Turning gains back on makes every stored credit available at once.
   n.lcp: when gains were paused (absent while they are on). Kept at the end so these wrappers sit outside every other. */
function lcPaused(n){return !!n&&!n.npc&&typeof n.lcp==='number'&&n.lcp>0;}
const lcRaw=landCredits;
/* the credits waiting: what landCredits would give if gains were on */
function lcStored(n){try{return lcRaw(n);}catch(e){return 0;}}
landCredits=(f=>function(n){return lcPaused(n)?0:f.apply(this,arguments);})(landCredits);
NORM_HOOKS.push((n,d)=>{if(d&&typeof d.lcp==='number'&&isFinite(d.lcp)&&d.lcp>0)n.lcp=d.lcp;});
/* a note that credits were earned tells a paused nation they are stored, not to spend them on the map (commit) */
function lcPauseMsg(n,t){
  if(!lcPaused(n))return t;
  const re=/[:.]? ?[Ss]pend (?:them|it) on the map\./,fix=s=>typeof s==='string'&&re.test(s)?s.replace(re,'. They are stored while land credit gains are paused.'):s;
  return t&&typeof t==='object'&&typeof t.m==='string'?Object.assign({},t,{m:fix(t.m)}):fix(t);
}
function lhLink(l){return `<button type="button" class="linkish small" data-act="go" data-v="settings" data-sg-tab="land">${l}</button>`;}
/* the map's land office, while gains are paused: what is stored, and the way back to Settings */
landBox=(f=>function(n){if(!lcPaused(n))return f.apply(this,arguments);const k=lcStored(n);
  return `<div class="lc-box lc-paused"><div class="lc-top"><span class="lbl">Stored land credits</span><span class="lc-v">${k}</span></div>
    <p>Land credit gains are paused, so ${esc(n.name)} keeps the land it has. Credits earned meanwhile are stored, and every one of them can be spent once gains are back on.</p>
    <p>${lhLink('Land settings')}</p>${landExtras(n)}</div>`;})(landBox);
function lhPauseNote(){return `Land credit gains are paused, so no land can be claimed until you turn them back on. ${lhLink('Land settings')}`;}

/* Settings › Land, after Edicts: pausing gains, and spending new credits automatically (the same switch as the map's) */
SG_TABS.splice(SG_TABS.findIndex(t=>t[0]==='edicts')+1,0,['land','Land']);
sgTabOfId=(f=>function(id){return /^#?(set-land|lh-)/.test(String(id||''))?'land':f.apply(this,arguments);})(sgTabOfId);
sgTabSub=(f=>function(k,n){if(k!=='land')return f.apply(this,arguments);
  if(lcPaused(n)){const s=lcStored(n);return `Gains paused · ${s} stored`;}
  return n.autoLand?'Gains on · spent automatically':'Gains on';})(sgTabSub);
function lhPane(n){
  const p=lcPaused(n),k=p?lcStored(n):landCredits(n),cr=k===1?'credit':'credits';
  return `${sgHead('land','Applies at once',`How ${esc(n.name)} grows across the map. Land credits arrive as your population grows, with milestones, cities and achievement ranks, and each one claims a hex.`)}
    <section class="sg-card" id="set-land"><h3 class="sg-ch">Keep ${esc(n.name)} small</h3>
      <label class="tog"><input type="checkbox" id="lh-pause" data-act="lh-pause"${p?' checked':''}> Pause land credit gains</label>
      <p class="hint">For a nation that wants to stay small. While gains are paused no land credit can be spent: the map stops offering free land, and the land office and the bell stop asking. ${esc(n.name)} still earns credits as it grows, and they are stored. Turn gains back on and every stored credit is yours to spend.</p>
      <p class="lh-state" id="lh-state">${p?`Paused since ${esc(fmtDate(n.lcp))}. <b>${k}</b> land ${cr} stored.`:`Gains are on. You have <b>${k}</b> land ${cr} to spend.`}</p>
      ${p&&n.autoLand&&k?`<p class="hint">Spending new credits automatically is on, so turning gains back on spends the stored ${cr} at once.</p>`:''}
    </section>
    <section class="sg-card" id="set-land-auto"><h3 class="sg-ch">Spending</h3>
      <label class="tog"><input type="checkbox" id="lh-auto" data-act="lh-auto"${n.autoLand?' checked':''}> Spend new credits automatically</label>
      <p class="hint">Credits are then spent on the cheapest free land beside your borders. Otherwise you choose the land yourself. <button type="button" class="linkish small" data-act="go" data-v="map">Open the map</button></p>
    </section>`;
}
settingsView=(f=>function(){const h=f.apply(this,arguments),i=h.indexOf('<div class="sg-pane" id="sg-p-notif"');if(i<0||!S.nation)return h;
  return h.slice(0,i)+`<div class="sg-pane" id="sg-p-land" data-sg="land" role="tabpanel" aria-labelledby="sg-tab-land">${lhPane(S.nation)}</div>`+h.slice(i);})(settingsView);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!S.nation||OBS)return;const a=t.dataset.act;
  if(a==='lh-pause'){const on=t.checked;if(on===lcPaused(S.nation))return;
    sgApply(n=>{if(on)n.lcp=Date.now();else delete n.lcp;});
    const k=on?lcStored(S.nation):landCredits(S.nation),nm=S.nation.name;
    toast(on?`Land credit gains are paused: ${nm} keeps its borders, and new credits are stored.`
      :`Land credit gains are back on.${k?` ${k} stored land ${k===1?'credit is':'credits are'} ${S.nation.autoLand?'now spent automatically':'yours to spend on the map'}.`:''}`);}
  else if(a==='lh-auto'){const on=t.checked;if(on===!!S.nation.autoLand)return;sgApply(n=>{n.autoLand=on;});}
});

/* ───────── the flag competition ─────────
   One competition a month, for every region together, opening on the 12th. A nation designs a flag for the occasion
   (not its national flag, which its neighbours would know) and enters it in the first week; for the five days after,
   the others score the flags blind, one to five stars in five categories; then the podium stands until the next
   competition opens. A competition is named after the month it opens in. All of it is kept by
   the server (functions/flagcomp.js, civic ops fc*): this page only asks, and reads the public summary flagc/{month}
   and, once judging has closed, the hall of every flag. FLC_RULES and the calendar below repeat
   functions/flagcomp-core.js (test/flagcomp.test.mjs holds them together); EARLY lists the months that opened sooner.
   The goods are added here, once, from the public podium (n.fcp: the places taken, 'YYYY-MM/1'); the winner's month of
   the Chancery Club is the server's to give. n.fcs is the last month whose results the bell has announced.
   Judging pays in land: a credit for every JUDGE_PER flags scored, JUDGE_LAND at most over a nation's life (n.fcl, in
   the shared half so every game counts it; the flags scored are the tally fcj). For the achievements: n.fce lists
   the competitions entered, n.fca is the last one whose every flag was scored and n.fcd the last one in which a full
   share was. None is paid for what the stars were, which would bend the scores. */
const FLC_RULES={CATS:['simple','colour','comp','orig','fly'],START_DAY:12,EARLY:{'2026-11':11},LAST:typeof window!=='undefined'&&window.EDICTUM_FC_LIVE?'':'2026-11',ENTER_DAYS:7,JUDGE_DAYS:5,DUTY:10,PRIZES:[300,150,75],CLUB_DAYS:30,JUDGE_PER:5,JUDGE_LAND:10};
const FLC_CAT={simple:['Simplicity','Could you draw it from memory?'],colour:['Colour','Do the colours work together?'],comp:['Composition','Is the layout balanced?'],orig:['Originality','Does it stand apart from other flags?'],fly:['Would you fly it?','The overall impression.']};
const flcOpenAt=(y,m)=>{const d=new Date(Date.UTC(y,m,1)),id=d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0');return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),FLC_RULES.EARLY[id]||FLC_RULES.START_DAY);};
const flcId=t=>{const d=new Date(t),o=d.getTime()<flcOpenAt(d.getUTCFullYear(),d.getUTCMonth())?new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-1,15)):d;return o.getUTCFullYear()+'-'+String(o.getUTCMonth()+1).padStart(2,'0');};
const flcTimes=id=>{const y=+id.slice(0,4),m=+id.slice(5,7)-1,judge=Date.UTC(y,m,FLC_RULES.START_DAY)+FLC_RULES.ENTER_DAYS*DAY;return {open:flcOpenAt(y,m),judge,close:judge+FLC_RULES.JUDGE_DAYS*DAY,end:flcOpenAt(y,m+1)};};
/* 'ended': a month after LAST, when no monthly competition opens any more: from December 2026 the flag is Vexillum, a week of
   Certamen (functions/flagcomp-core.js fcPhase). Its podiums and the Hall of Flags stay. */
const flcPhase=(id,t)=>{if(FLC_RULES.LAST&&id>FLC_RULES.LAST)return 'ended';const x=flcTimes(id);return t<x.open?'soon':t<x.judge?'enter':t<x.close?'judge':'done';};
const flcPrev=id=>flcId(Date.UTC(+id.slice(0,4),+id.slice(5,7)-2,15));
const flcMonth=id=>{try{return new Date(Date.UTC(+id.slice(0,4),+id.slice(5,7)-1,15)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});}catch(e){return id;}};
const flcDay=t=>{try{return new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long'});}catch(e){return '';}};
const flcWhen=t=>{try{return new Date(t).toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
const flcOrd=p=>['first','second','third'][p-1]||'';
const FLC={st:null,at:0,skew:0,busy:'',err:'',draft:null,seed:'',deal:null,stars:{},sum:{},hall:{},off:[],watch:'',tab:'now',asked:{},
  kc:0,kb:false,mine:null,mineBusy:false,mineErr:'',showMine:false,edit:null,rep:null,repWhy:'',repNote:'',reported:{}};
const flcNow=()=>Date.now()+FLC.skew;
/* the menu's marks are remembered for a few seconds: say when the competition's state has changed */
const flcMark=()=>{try{NVX.ver++;}catch(e){}};
const flcCur=()=>flcId(flcNow());
const FLC_SAY=['registration_required','nation_too_young','moderated','banned','nation_required','region_disabled','fc_closed','fc_not_judging','fc_own','fc_gone','fc_reports','permission-denied','invalid-argument'];
function flcErr(e,what){toast(e&&FLC_SAY.includes(e.code)&&e.message?e.message:`${what} did not go through. Try again in a moment.`);}
const flcFlag=fl=>{try{const o=typeof fl==='string'?JSON.parse(fl):fl;return o&&typeof o==='object'?flagNorm(o):null;}catch(e){return null;}};
const flcCanon=f=>{const g=fgCanon(Object.assign({},clone(f)));delete g.mn;return JSON.stringify(g);};
const flcSeenKey=id=>'edictum.flc.seen.'+myId()+'.'+id;
function flcRevealed(id){try{return localStorage.getItem(flcSeenKey(id))==='1';}catch(e){return false;}}
function flcReveal(id){try{localStorage.setItem(flcSeenKey(id),'1');}catch(e){}}
const flcRegName=rg=>{try{const R=REGIONS.find(R=>R.id===rg);return R?R.name:'';}catch(e){return '';}};

/* the public summaries of this month and the two before: the podium for the page, the prizes, the rosette and the bell */
function flcWatch(){if(hmQuiet())return;
  if(!S.db)return;const id=flcCur(),ids=[id,flcPrev(id),flcPrev(flcPrev(id))],want=ids.join();
  if(FLC.watch===want)return;
  for(const f of FLC.off)try{f();}catch(e){}
  FLC.off=[];FLC.watch=want;
  for(const c of ids)try{FLC.off.push(S.db.doc('flagc/'+c).as('flagcomp.month').onSnapshot(s=>{FLC.sum[c]=s&&s.exists?s.data():null;flcMark();flcDue(c);flcClaims();if(S.view==='flagcomp')render();},()=>{}));}catch(e){}
}
/* a month whose judging is over is closed by the first request after it: ask once, a little apart from everyone else */
function flcDue(c){
  const d=FLC.sum[c];if(!d||d.st==='done'||!(d.n>0)||FLC.asked[c]||flcPhase(c,flcNow())!=='done')return;
  FLC.asked[c]=1;setTimeout(()=>flcLoad(true),500+Math.random()*15000);
}
async function flcLoad(force){
  if(!S.db||!S.nation||S.nation.npc||FLC.busy==='load')return;
  if(!force&&FLC.st&&Date.now()-FLC.at<60000)return;
  const was=FLC.busy;FLC.busy='load';
  try{const r=await cbCall({op:'fcState'});FLC.st=r;FLC.at=Date.now();FLC.skew=r.now-Date.now();FLC.err='';if(r.phase!=='judge'){FLC.deal=null;FLC.edit=null;FLC.mine=null;FLC.showMine=false;}flcWatch();try{flcSeen();}catch(e){}}
  catch(e){FLC.at=Date.now();FLC.err=(e&&e.code==='unavailable')?'The competition cannot be reached right now.':'The competition could not be loaded. Try again in a moment.';}
  FLC.busy=was==='load'?'':was;flcMark();if(S.view==='flagcomp')render();
}
connect=(f=>async function(){const r=await f.apply(this,arguments);try{flcWatch();}catch(e){}return r;})(connect);

/* the prizes: the podium is public and the server's, so each nation on it adds its own goods, once */
const FLC_PLACE=/^20\d\d-(0[1-9]|1[0-2])\/[123]$/;
NORM_HOOKS.push((n,d)=>{
  if(d&&Array.isArray(d.fcp)){const seen=new Set(),a=d.fcp.filter(x=>typeof x==='string'&&FLC_PLACE.test(x)&&!seen.has(x.slice(0,7))&&seen.add(x.slice(0,7))).slice(-60);if(a.length)n.fcp=a;else delete n.fcp;}else delete n.fcp;
  if(d&&typeof d.fcs==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(d.fcs))n.fcs=d.fcs;else delete n.fcs;
  if(d&&Number.isInteger(d.fcl)&&d.fcl>0)n.fcl=Math.min(FLC_RULES.JUDGE_LAND,d.fcl);else delete n.fcl;
  if(d&&Array.isArray(d.fce)){const a=[...new Set(d.fce.filter(x=>typeof x==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(x)))].sort().slice(-36);if(a.length)n.fce=a;else delete n.fce;}else delete n.fce;
  if(d&&typeof d.fca==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(d.fca))n.fca=d.fca;else delete n.fca;
  if(d&&typeof d.fcd==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(d.fcd))n.fcd=d.fcd;else delete n.fcd;
});
COMMIT_HOOKS.push(n=>{
  if(!n)return;const g=n._fcg;delete n._fcg;if(!Array.isArray(g))return;const out=[];
  for(const x of g){const id=x&&x[0],pl=x&&x[1],amt=FLC_RULES.PRIZES[pl-1];if(!amt||typeof id!=='string')continue;
    const now=Date.now(),st=stockNow(n,now);st.goods=stockLimit(n,'goods',num0(st.goods)+amt,st.goods);n.stock=roundStock(st);n.stockAt=now;
    out.push(`Your flag took ${flcOrd(pl)} place in the ${flcMonth(id)} flag competition: ${amt} goods${pl===1?', and a month of the Chancery Club':''}.`);}
  return out;
});
/* judging pays in land: a credit for every five flags scored, ten at most (n.fcl), on top of everything else earned */
const flcLand=n=>n&&!n.npc&&Number.isInteger(n.fcl)&&n.fcl>0?Math.min(FLC_RULES.JUDGE_LAND,n.fcl):0;
landEarned=(f=>function(n){return f.apply(this,arguments)+flcLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+flcLand(n);})(earnedAt);
/* the longest run of competitions entered one month after another */
function flcStreak(n){const a=[...new Set((n&&Array.isArray(n.fce)?n.fce:[]).filter(x=>typeof x==='string'&&/^20\d\d-\d\d$/.test(x)))].map(x=>+x.slice(0,4)*12+ +x.slice(5,7)).sort((x,y)=>x-y);
  let best=0,run=0;for(let i=0;i<a.length;i++){run=i&&a[i]===a[i-1]+1?run+1:1;if(run>best)best=run;}return best;}
/* an entry the server holds counts as a month entered, also when another device made it or the record is younger */
function flcSeen(){
  const st=FLC.st,n=S.nation;if(!st||!st.mine||!n||!n.name||n.npc||OBS||PV)return;const id=st.id||flcCur();
  if((n.fce||[]).includes(id))return;const m=clone(n);m.fce=[...(m.fce||[]),id].sort().slice(-36);commit(m);
}
function flcClaims(){
  const n0=S.nation;if(!n0||!n0.name||n0.npc||OBS||PV)return;const me=myId();if(!me)return;
  const have=new Set((n0.fcp||[]).map(x=>x.slice(0,7))),due=[];let news='';
  for(const c of Object.keys(FLC.sum)){const d=FLC.sum[c];if(!d||d.st!=='done'||!d.res||!Array.isArray(d.res.top))continue;
    const i=d.res.top.findIndex(r=>r&&r.u===me);if(i>=0&&i<FLC_RULES.PRIZES.length&&!have.has(c))due.push([c,i+1,+d.res.top[i].s||0]);
    if(d.res.top.length&&(!n0.fcs||c>n0.fcs)&&(d.res.at||0)>(+n0.founded||0)&&c>news)news=c;}
  if(!due.length&&!news)return;
  const m=clone(n0),t=Date.now(),add=[];
  if(due.length){m.fcp=(m.fcp||[]).concat(due.map(x=>x[0]+'/'+x[1]));m._fcg=due;for(const x of due){add.push({t,k:'fcwin',a:x[0],b:String(x[1])});if(x[1]===1&&x[2]>=4.5)gbBump(m,'fcace',1,t);}}
  if(news){m.fcs=news;if(!due.some(x=>x[0]===news))add.push({t,k:'fcres',a:news});}
  m.log=add.concat(m.log||[]).slice(0,60);commit(m);render();
}
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>(l.k==='fcwin'||l.k==='fcres')&&typeof l.a==='string').map(l=>({t:l.t,k:'fc',kl:'Flag competition',
  txt:l.k==='fcwin'?`Your flag took ${flcOrd(+l.b)} place in the ${flcMonth(l.a)} flag competition.`:`The ${flcMonth(l.a)} flag competition has its winners. See the podium.`,go:'flagcomp'})));

/* the reigning champion: the winner of the latest competition to have closed, until the next one closes */
function flcChamp(){const id=flcCur();for(const c of [id,flcPrev(id)]){const d=FLC.sum[c];if(d&&d.st==='done'&&d.res&&d.res.top&&d.res.top[0]&&d.res.top[0].u)return {u:d.res.top[0].u,id:c};}return null;}
const FLC_ROS='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 9.6 3.6 15l2.9-1.5L8 15l1.5-1.5 2.9 1.5-1.6-5.4" fill="currentColor" opacity=".55"/><circle cx="8" cy="6.2" r="5" fill="currentColor"/><circle cx="8" cy="6.2" r="2.4" fill="var(--sheet)"/></svg>';
function flcRosette(id,sm){const tip=`Winner of the ${flcMonth(id)} flag competition`;return `<span class="flc-ros${sm?' sm':''}" title="${esc(tip)}">${FLC_ROS}<span class="${sm?'founder-sr':'flc-ros-l'}">${esc(sm?tip:'Flag champion')}</span></span>`;}
shopBadge=(f=>function(n,sm){const b=f.apply(this,arguments);try{const c=flcChamp();if(c&&n&&typeof n==='object'&&!n.npc&&(shopMine(n)?myId():flIdOf(n))===c.u)return b+flcRosette(c.id,sm);}catch(e){}return b;})(shopBadge);

/* the entry: a draft of its own in the flag designer (scope fc). It is kept on this device ({f, t} in localStorage)
   and, a few seconds after each change, on the server (civic op fcDraft, fcDraft/{uid}), so the player's other devices
   open the same design. Whichever is newest wins when the page opens: this device's, the server's, or the flag entered. */
const flcDraftKey=n=>'edictum.flc.draft.'+String(n.seed);
const FLC_DRAFT_WAIT=4000;
function flcFresh(n){const f={p:'tri-h',c:['#FFFFFF','#C8102E','#152450'],e:'none',ec:'#C8102E'};try{if(flcCanon(f)===flcCanon(n.flag))f.p='bi-v';}catch(e){}return f;}
/* this device's copy: {f, t}, or a bare design (kept before the server held drafts) counted as old */
function flcLocal(n){try{const o=JSON.parse(localStorage.getItem(flcDraftKey(n))||'null');if(!o||typeof o!=='object'||Array.isArray(o))return null;
  if(o.f&&typeof o.f==='object'&&!Array.isArray(o.f))return {f:o.f,t:Number(o.t)||0};return o.p?{f:o,t:0}:null;}catch(e){return null;}}
function flcDraft(){
  const n=S.nation;if(!n)return null;const seed=String(n.seed);
  if(!FLC.draft||FLC.seed!==seed){const st=FLC.st||{},opts=[];
    const l=flcLocal(n);if(l)opts.push(l);
    if(st.draft){const f=flcFlag(st.draft.fl);if(f)opts.push({f,t:Number(st.draft.t)||0,srv:1});}
    if(st.mine){const f=flcFlag(st.mine.fl);if(f)opts.push({f,t:Number(st.mine.t)||0});}
    opts.sort((a,b)=>b.t-a.t);const o=opts[0];
    FLC.draft=flagNorm(o?o.f:flcFresh(n),n);FLC.seed=seed;
    try{FLC.keptCanon=flcCanon(FLC.draft);FLC.srvCanon=o&&o.srv?FLC.keptCanon:'';}catch(e){}}
  return FLC.draft;
}
/* remember a changed design: here at once, on the server a little later (once the drawing pauses) */
function flcKeep(){
  const n=S.nation;if(!n||!FLC.draft)return;let c='';try{c=flcCanon(FLC.draft);}catch(e){return;}
  if(c===FLC.keptCanon)return;FLC.keptCanon=c;
  try{localStorage.setItem(flcDraftKey(n),JSON.stringify({f:FLC.draft,t:flcNow()}));}catch(e){}   /* the server's clock, as the server's copy is timed */
  clearTimeout(FLC.draftT);FLC.draftT=setTimeout(flcDraftPush,FLC_DRAFT_WAIT);
}
function flcDraftPush(){
  clearTimeout(FLC.draftT);FLC.draftT=0;const f=FLC.draft;if(!f||!S.db||!S.nation||S.nation.npc||OBS||PV)return;
  let c='';try{c=flcCanon(f);}catch(e){return;}if(c===FLC.srvCanon)return;
  cbCall({op:'fcDraft',fl:clone(f)}).then(()=>{FLC.srvCanon=c;},()=>{});
}
/* leaving the page, or the tab going to the background, sends a waiting design at once */
const flcDraftFlush=()=>{if(FLC.draftT)flcDraftPush();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)flcDraftFlush();});
FLAG_SCOPES.fc={get:()=>FLC.draft,live:f=>{const el=document.getElementById('fc-prev');if(el)el.innerHTML=flagSVG(f,'Your entry');flcKeep();}};
async function flcEnter(){
  const n=S.nation,f=FLC.draft;if(!n||!f||FLC.busy)return;
  const e=flagNorm(clone(f),n);delete e.mn;
  if(flcCanon(e)!==flcCanon(f)){FLC.draft=e;flcKeep();toast('That design used parts your nation has not unlocked. They have been taken out: have another look, then enter it.');render();return;}
  if(flcCanon(e)===flcCanon(n.flag)){toast('That is your national flag, which your neighbours would know at once. Change the design: the judges must not know whose it is.');return;}
  FLC.busy='enter';render();
  try{const r=await cbCall({op:'fcEnter',fl:e}),first=!(FLC.st&&FLC.st.mine);
    FLC.st=Object.assign({},FLC.st,{mine:{fl:JSON.stringify(e),t:(r&&r.t)||flcNow()},n:((FLC.st&&FLC.st.n)||0)+(first?1:0)});
    toast(first?'Your flag is entered. Good luck.':'Your entry is replaced with this design.');
    {const m=clone(S.nation),t=Date.now();
      if(first){const cur=flcCur();if(!(m.fce||[]).includes(cur)){gbBump(m,'fcin',1,t);m.fce=[...(m.fce||[]),cur].sort().slice(-36);}if(r&&r.first)gbBump(m,'fcfirst',1,t);}else gbBump(m,'fcre',1,t);
      commit(m);}}
  catch(err){flcErr(err,'Your entry');}
  FLC.busy='';render();
}
async function flcWithdraw(){
  if(FLC.busy||!FLC.st||!FLC.st.mine)return;FLC.busy='enter';render();
  try{await cbCall({op:'fcWithdraw'});FLC.st=Object.assign({},FLC.st,{mine:null,n:Math.max(0,(FLC.st.n||1)-1)});toast('Your flag is withdrawn. You may enter another while entries are open.');}
  catch(err){flcErr(err,'Withdrawing');}
  FLC.busy='';render();
}

/* judging: the server deals flags without names; five categories, one to five stars each. A skipped flag goes to the
   back of the judge's queue on the server (fcSkip), so it comes again only once every other flag is scored. A score
   can be changed until judging closes: "Change a score" lists the flags scored (fcMine) and opens one again (FLC.edit).
   The keyboard scores too: 1 to 5 give the marked category its stars and move on, the arrows move the mark, Enter
   submits and S skips (FLC.kc is the marked category). A judge may report a flag to the staff (fcReport). */
/* every flag of a competition scored: the server dealt none left. Kept once a competition (n.fca), which lets the desk's
   judging task go (no flag comes in while judging runs); with five at least it also counts for its achievement */
function flcAllDone(){
  const st=FLC.st,n=S.nation;if(!st||!n||!Array.isArray(FLC.deal)||FLC.deal.length)return;const id=flcCur(),others=Math.max(0,(st.n||0)-(st.mine?1:0));
  if(!(others>0&&st.judged>=others)||n.fca===id)return;const m=clone(n);m.fca=id;if(st.judged>=5)gbBump(m,'fcall',1,Date.now());commit(m);
}
const flcJudgeReset=()=>{FLC.stars={};FLC.kc=0;FLC.rep=null;FLC.repWhy='';FLC.repNote='';};
async function flcDeal(){
  if(FLC.busy)return;FLC.busy='deal';render();
  try{const r=await cbCall({op:'fcNext'});FLC.deal=Array.isArray(r&&r.flags)?r.flags.filter(x=>x&&x.id&&flcFlag(x.fl)):[];flcJudgeReset();if(FLC.st&&r)FLC.st=Object.assign({},FLC.st,{judged:r.judged||0});FLC.dealErr='';flcAllDone();}
  catch(err){FLC.deal=[];FLC.dealErr=err&&FLC_SAY.includes(err.code)&&err.message?err.message:'The flags could not be fetched. Try again in a moment.';}
  FLC.busy='';render();
}
/* the flag on the judging card: one being scored again, or the next one dealt */
const flcCard=()=>FLC.edit||(FLC.deal&&FLC.deal[0])||null;
function flcStarsOk(){return FLC_RULES.CATS.every(c=>FLC.stars[c]>=1&&FLC.stars[c]<=5);}
function flcMarkKc(){
  for(const el of document.querySelectorAll('.flc-cat[data-c]'))el.classList.toggle('kb',FLC.kb&&el.dataset.c===FLC_RULES.CATS[FLC.kc]);
}
function flcStar(c,v){
  if(!FLC_RULES.CATS.includes(c)||!(v>=1&&v<=5))return;FLC.stars[c]=v;
  for(const b of document.querySelectorAll(`.flc-st[data-c="${c}"]`)){const x=+b.dataset.v;b.classList.toggle('on',x<=v);b.setAttribute('aria-pressed',String(x===v));}
  const o=document.getElementById('flc-v-'+c);if(o)o.textContent=v+' of 5';
  const s=document.getElementById('flc-rate');if(s)s.disabled=!flcStarsOk()||!!FLC.busy;
}
async function flcRate(){
  const cur=flcCard();if(!cur||FLC.busy||!flcStarsOk())return;
  const editing=!!FLC.edit,s=FLC_RULES.CATS.map(c=>FLC.stars[c]);
  FLC.busy='rate';render();
  try{const r=await cbCall({op:'fcRate',e:cur.id,s});
    /* a changed score counts for nothing new: only a flag's first score adds to the tally (and so to land and the desk) */
    const first=!(r&&r.first===false);
    if(FLC.mine){const x=FLC.mine.find(x=>x.id===cur.id);if(x)x.s=s;else FLC.mine.unshift({id:cur.id,fl:cur.fl,s});}
    if(editing){FLC.edit=null;flcJudgeReset();FLC.busy='';toast('Your score is changed.');render();flcFocusJudge();return;}
    FLC.deal.shift();flcJudgeReset();if(FLC.st)FLC.st=Object.assign({},FLC.st,{judged:(r&&r.judged)||(FLC.st.judged||0)+(first?1:0)});
    if(first){
      const m=clone(S.nation),t=Date.now(),had=flcLand(m),P=FLC_RULES.JUDGE_PER,M=FLC_RULES.JUDGE_LAND;
      gbBump(m,'fcj',1,t);
      {const st=FLC.st||{},id=st.id||flcCur(),others=Math.max(0,(st.n||0)-(st.mine?1:0)),share=Math.min(st.duty||FLC_RULES.DUTY,others);
        if(flcNow()<flcTimes(id).judge+DAY)gbBump(m,'fcearly',1,t);
        if(share>0&&(st.judged||0)>=share&&m.fcd!==id){m.fcd=id;gbBump(m,'fcduty',1,t);}}
      const due=Math.min(M,Math.floor(tallyOf(m,'fcj')/P));if(due>had)m.fcl=due;
      commit(m);flcMark();
      if(due>had)toast({m:due>=M?`${P*M} flags scored: the last of the ${M} land credits for judging is yours. Your scores count as before.`:`${P} more flags scored: a land credit for your trouble (${due} of ${M}).`,k:'land'});}
    FLC.busy='';if(!FLC.deal.length){FLC.deal=null;await flcDeal();flcFocusJudge();return;}}
  catch(err){FLC.busy='';if(err&&(err.code==='fc_gone'||err.code==='fc_own')){if(editing)FLC.edit=null;else FLC.deal.shift();flcJudgeReset();}flcErr(err,'Your score');}
  render();flcFocusJudge();
}
function flcFocusJudge(){const h=document.getElementById('flc-judge-h');if(h)try{h.focus({preventScroll:true});}catch(e){}}
/* put the flag aside: the server deals it again only once every other flag is scored */
async function flcSkip(){
  if(FLC.edit){FLC.edit=null;flcJudgeReset();render();return;}
  const cur=FLC.deal&&FLC.deal[0];if(!cur||FLC.busy)return;
  FLC.deal.shift();flcJudgeReset();const last=!FLC.deal.length;if(last)FLC.busy='deal';render();
  try{await cbCall({op:'fcSkip',e:cur.id});}catch(e){}
  if(last){FLC.busy='';FLC.deal=null;await flcDeal();}
  flcFocusJudge();
}
async function flcRemove(e){
  if(!S.isOwner||FLC.busy||!e)return;FLC.busy='rate';render();
  try{await cbCall({op:'fcRemove',e});toast('That flag is out of the competition.');if(FLC.deal)FLC.deal=FLC.deal.filter(x=>x.id!==e);if(FLC.edit&&FLC.edit.id===e)FLC.edit=null;}catch(err){flcErr(err,'Removing the flag');}
  FLC.busy='';render();
}
/* the flags this judge has scored, to change one */
async function flcMineLoad(){
  if(FLC.mineBusy)return;FLC.mineBusy=true;FLC.mineErr='';render();
  try{const r=await cbCall({op:'fcMine'});FLC.mine=(Array.isArray(r&&r.flags)?r.flags:[]).filter(x=>x&&x.id&&flcFlag(x.fl)&&Array.isArray(x.s));}
  catch(err){FLC.mineErr=err&&FLC_SAY.includes(err.code)&&err.message?err.message:'Your scores could not be fetched. Try again in a moment.';}
  FLC.mineBusy=false;render();
}
function flcEditOpen(id){
  const x=(FLC.mine||[]).find(x=>x.id===id);if(!x||FLC.busy)return;
  FLC.edit={id:x.id,fl:x.fl};flcJudgeReset();FLC_RULES.CATS.forEach((c,i)=>{const v=+x.s[i];if(v>=1&&v<=5)FLC.stars[c]=v;});
  FLC.showMine=false;render();flcFocusJudge();
}
/* a report to the staff: why, and a few words if wanted */
const FLC_REP=[['hate','A symbol of hate or extremism'],['copy','A copy of another nation’s flag'],['other','Something else the staff should see']];
async function flcReportSend(){
  const cur=flcCard();if(!cur||FLC.busy||!FLC_REP.some(x=>x[0]===FLC.repWhy))return;
  FLC.busy='report';render();
  try{await cbCall({op:'fcReport',e:cur.id,why:FLC.repWhy,note:String(FLC.repNote||'').slice(0,300)});FLC.reported[cur.id]=1;FLC.rep=null;FLC.repWhy='';FLC.repNote='';toast('Thank you. The staff will look at this flag.');}
  catch(err){flcErr(err,'Your report');}
  FLC.busy='';render();
}
/* the flag three ways: up close, as small as it is drawn in lists and on the map, and flying from a pole */
const FLC_STRIPS=18;
function flcPole(f){
  const s=flagSVG(f,'');let h='';
  for(let i=0;i<FLC_STRIPS;i++)h+=`<span class="flc-wv" style="--i:${i}"><span style="width:${FLC_STRIPS*100}%;transform:translateX(-${(i*100/FLC_STRIPS).toFixed(4)}%)">${s}</span></span>`;
  return `<span class="flc-pole" aria-hidden="true"><span class="flc-mast"></span><span class="flc-cloth">${h}</span></span>`;
}
function flcViews(f){
  return `<div class="flc-views" role="group" aria-label="The flag, small and on a pole"><div class="flc-vw"><span class="flc-small"><span class="mflag">${flagSVG(f,'')}</span><span class="mflag flc-tiny">${flagSVG(f,'')}</span></span><span>Small, as in lists and on the map</span></div>
    <div class="flc-vw">${flcPole(f)}<span>On a flagpole</span></div></div>`;
}
/* the keyboard, while a flag is on the judging card */
document.addEventListener('keydown',e=>{
  if(S.view!=='flagcomp'||e.ctrlKey||e.metaKey||e.altKey||!document.getElementById('flc-rate'))return;
  const t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(t&&t.isContentEditable)||document.querySelector('dialog[open]'))return;
  const C=FLC_RULES.CATS,k=e.key;
  if(/^[1-5]$/.test(k)){e.preventDefault();FLC.kb=true;const c=C[FLC.kc]||C[0];flcStar(c,+k);
    const nx=C.findIndex((x,i)=>i>FLC.kc&&!FLC.stars[x]);FLC.kc=nx>=0?nx:Math.min(C.length-1,FLC.kc+1);flcMarkKc();
    if(flcStarsOk()){const b=document.getElementById('flc-rate');if(b&&nx<0&&FLC.kc===C.length-1&&c===C[C.length-1])try{b.focus({preventScroll:true});}catch(err){}}return;}
  if(k==='ArrowDown'||k==='ArrowUp'){if(tag==='BUTTON'&&!t.classList.contains('flc-st'))return;e.preventDefault();FLC.kb=true;FLC.kc=Math.max(0,Math.min(C.length-1,FLC.kc+(k==='ArrowDown'?1:-1)));flcMarkKc();return;}
  if(k==='ArrowRight'||k==='ArrowLeft'){if(!FLC.kb)return;e.preventDefault();const c=C[FLC.kc],v=Math.max(1,Math.min(5,(FLC.stars[c]||(k==='ArrowRight'?0:2))+(k==='ArrowRight'?1:-1)));flcStar(c,v);return;}
  /* Enter on a button presses that button; anywhere else it submits */
  if(k==='Enter'&&(!tag||tag==='BODY'||tag==='H2'||tag==='SECTION'||tag==='DIV')){if(flcStarsOk()){e.preventDefault();flcRate();}return;}
  if(k==='s'||k==='S'){e.preventDefault();flcSkip();}
});

/* the hall of a closed month: every flag with its owner and score */
function flcHall(id){
  if(FLC.hall[id]||!S.db)return;const H=FLC.hall[id]={rows:null,off:null};
  try{H.off=S.db.collection('flagc/'+id+'/hall').as('flagcomp.hall').onSnapshot(qs=>{H.rows=qs.docs.map(d=>Object.assign({e:d.id},d.data())).sort((a,b)=>(a.pl||1e9)-(b.pl||1e9)||(b.s||0)-(a.s||0));if(S.view==='flagcomp')render();},()=>{H.rows=[];if(S.view==='flagcomp')render();});}
  catch(e){H.rows=[];}
}
function flcPast(){
  if(!S.db)return [];let id=flcPrev(flcPrev(flcCur()));const ids=[];
  for(let i=0;i<6;i++){id=flcPrev(id);ids.push(id);if(!(id in FLC.sum)&&!FLC.asked['p'+id]){FLC.asked['p'+id]=1;const c=id;
    try{FLC.pastOff=(FLC.pastOff||[]).concat(S.db.doc('flagc/'+c).as('flagcomp.past').onSnapshot(s=>{FLC.sum[c]=s&&s.exists?s.data():null;flcClaims();if(S.view==='flagcomp')render();},()=>{FLC.sum[c]=null;}));}catch(e){}}}
  return ids;
}
go=(f=>function(v){
  if(v!=='flagcomp'&&S.view==='flagcomp'){flcDraftFlush();for(const k of Object.keys(FLC.hall)){try{if(FLC.hall[k].off)FLC.hall[k].off();}catch(e){}delete FLC.hall[k];}
    for(const o of FLC.pastOff||[])try{o();}catch(e){}FLC.pastOff=[];for(const k of Object.keys(FLC.asked))if(k[0]==='p')delete FLC.asked[k];}
  return f.apply(this,arguments);})(go);

/* ── the page ── */
const flcStarsRow=(c,cur,kb)=>`<div class="flc-cat${kb?' kb':''}" data-c="${c}"><div class="flc-cat-h"><b>${esc(FLC_CAT[c][0])}</b><span class="hint">${esc(FLC_CAT[c][1])}</span></div><div class="flc-stars" role="group" aria-label="${esc(FLC_CAT[c][0])}">${[1,2,3,4,5].map(v=>`<button type="button" class="flc-st${cur&&v<=cur?' on':''}" id="flc-st-${c}-${v}" data-act="flc-star" data-c="${c}" data-v="${v}" aria-pressed="${v===cur}" aria-label="${v} star${v===1?'':'s'}">★</button>`).join('')}<span class="flc-v num" id="flc-v-${c}" aria-live="polite">${cur?cur+' of 5':''}</span></div></div>`;
const flcBars=c=>Array.isArray(c)?`<dl class="flc-bars">${FLC_RULES.CATS.map((k,i)=>`<div><dt>${esc(FLC_CAT[k][0])}</dt><dd><span class="flc-bar" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,(+c[i]||0)*20)).toFixed(0)}%"></i></span><span class="num">${(+c[i]||0).toFixed(1)}</span></dd></div>`).join('')}</dl>`:'';
function flcSteps(id,ph){
  const t=flcTimes(id),rows=[['enter','Entries',flcDay(t.open)+' to '+flcDay(t.judge)],['judge','Judging',flcDay(t.judge)+' to '+flcDay(t.close)],['done','Results','from '+flcDay(t.close)]],ord=['enter','judge','done'];
  return `<ol class="flc-steps" aria-label="The competition’s calendar">${rows.map(([k,l,w])=>`<li class="${k===ph?'on':ph!=='soon'&&ord.indexOf(k)<ord.indexOf(ph)?'past':''}"${k===ph?' aria-current="step"':''}><b>${l}</b><span>${esc(w)}</span></li>`).join('')}</ol>`;
}
function flcLandLine(){
  const n=S.nation,k=flcLand(n),all=tallyOf(n,'fcj'),P=FLC_RULES.JUDGE_PER,M=FLC_RULES.JUDGE_LAND,need=P-all%P;
  return `<p class="hint flc-land">${k>=M?`You have earned all ${M} land credits for judging. Your scores count as before.`:`Every ${P} flags you score earn a land credit, ${M} at most: ${k} earned so far, the next after ${need} more ${need===1?'flag':'flags'}.`}</p>`;
}
const flcNeedsLink=()=>`<p class="info">Only Registered Nations enter and score flags: link a sign-in to your nation first. <button type="button" class="linkish small" data-act="acct-open">Link a sign-in</button></p>`;
function flcEnterBody(st,id,t){
  const n=S.nation,d=flcDraft(),mine=st.mine?flcFlag(st.mine.fl):null,busy=FLC.busy==='enter';flcKeep();
  /* the designer is long: the buttons stand above it and again below (the ids on the first) */
  const bar=top=>`<div class="row flc-act${top?'':' flc-act-b'}"><button type="button" class="btn"${top?' id="flc-enter"':''} data-act="flc-enter"${busy?' disabled':''}>${busy?'Sending…':mine?'Replace my entry with this design':'Enter this flag'}</button>${mine?`<button type="button" class="btn ghost" data-act="flc-withdraw"${busy?' disabled':''}>Withdraw my entry</button>`:''}<button type="button" class="btn ghost" data-act="flc-fresh">Start again</button></div>`;
  return `<section class="flc-box" aria-labelledby="flc-enter-h"><h2 class="h2" id="flc-enter-h">Enter a flag for ${esc(flcMonth(id))}</h2>
    <p>Entries are open until ${esc(flcWhen(t.judge))}. Design a flag for the occasion below: it is the competition’s, and your national flag stays as it is. The judges see the flag and nothing else, so make it one your neighbours would not know for yours.</p>
    ${st.reg?'':flcNeedsLink()}
    ${mine?`<div class="flc-mine"><span class="flc-fl">${flagSVG(mine,'Your entry')}</span><p><b>Your flag is entered.</b> You may replace it with a new design, or withdraw it, until entries close. ${st.n===1?'It is the only flag in so far.':st.n+' flags are in so far.'}</p></div>`:`<p class="hint">${st.n?(st.n===1?'One flag is':st.n+' flags are')+' in so far.':'No flag is in yet: yours could be the first.'}</p>`}
    <h3 class="h3 flc-h3">${mine?'Design another':'Design your flag'}</h3>${bar(true)}
    <div class="flag-preview-row flc-design"><div class="flag-frame" id="fc-prev">${flagSVG(d,'Your entry')}</div>${flagDesignerHTML(d,'fc')}</div>
    ${bar(false)}
    <p class="hint">To stay in the running, score ${FLC_RULES.DUTY} flags yourself once judging opens (or every other flag, if there are fewer).</p></section>`;
}
function flcMineList(){
  if(FLC.mineErr)return `<p class="info">${esc(FLC.mineErr)}</p><div class="row"><button type="button" class="btn ghost small" data-act="flc-mine-retry">Try again</button></div>`;
  if(!FLC.mine)return `<p class="hint">${FLC.mineBusy?'Fetching your scores…':''}</p>`;
  if(!FLC.mine.length)return `<p class="hint">You have not scored a flag yet.</p>`;
  return `<ul class="flc-grid flc-mine-l">${FLC.mine.map(x=>{const f=flcFlag(x.fl),avg=x.s.reduce((a,b)=>a+(+b||0),0)/x.s.length;
    return `<li${FLC.edit&&FLC.edit.id===x.id?' class="me"':''}><span class="flc-fl">${flagSVG(f,'A flag you scored')}</span><span class="num">${avg.toFixed(1)} of 5</span><button type="button" class="btn ghost small" data-act="flc-edit" data-e="${esc(x.id)}"${FLC.busy?' disabled':''}>Change</button></li>`;}).join('')}</ul>`;
}
function flcReportBox(cur,busy){
  if(FLC.reported[cur.id])return `<p class="hint flc-rep-done">You reported this flag to the staff. Thank you.</p>`;
  if(FLC.rep!==cur.id)return `<p class="flc-rep-open"><button type="button" class="linkish small" data-act="flc-rep-open">Report this flag</button></p>`;
  return `<fieldset class="flc-rep"><legend>Report this flag to the staff</legend>
    ${FLC_REP.map(([k,l])=>`<label class="tog"><input type="radio" name="flc-rep" value="${k}" data-act="flc-rep-why"${FLC.repWhy===k?' checked':''}> ${esc(l)}</label>`).join('')}
    <label class="flc-rep-n" for="flc-rep-note">A few words for the staff (optional)</label><textarea id="flc-rep-note" maxlength="300" rows="2">${esc(FLC.repNote||'')}</textarea>
    <div class="row"><button type="button" class="btn small" id="flc-rep-send" data-act="flc-rep-send"${!FLC.repWhy||busy?' disabled':''}>${FLC.busy==='report'?'Sending…':'Send the report'}</button><button type="button" class="btn ghost small" data-act="flc-rep-cancel">Cancel</button></div>
    <p class="hint">The staff see who reported. Reporting does not take the flag out of the running; you may still score it.</p></fieldset>`;
}
function flcJudgeBody(st,id,t){
  const mine=st.mine?flcFlag(st.mine.fl):null,others=Math.max(0,(st.n||0)-(mine?1:0)),cur=flcCard(),busy=!!FLC.busy,ed=!!FLC.edit;
  let body='';
  if(!st.reg)body=flcNeedsLink();
  else if(!others)body=`<div class="empty"><p class="empty-h">No flags to score</p><p>${mine?'Yours is the only flag entered this month.':'No flag was entered this month.'}</p></div>`;
  else if(!ed&&FLC.deal===null){body=`<p class="hint">${FLC.busy==='deal'?'Fetching flags…':''}</p><div class="row"><button type="button" class="btn" data-act="flc-deal"${busy?' disabled':''}>${st.judged?'Score more flags':'Start scoring'}</button></div>`;if(!FLC.busy&&!FLC.dealErr)setTimeout(()=>{if(S.view==='flagcomp'&&FLC.deal===null&&!FLC.busy&&!FLC.edit)flcDeal();},0);}
  else if(!cur)body=FLC.dealErr?`<p class="info">${esc(FLC.dealErr)}</p><div class="row"><button type="button" class="btn ghost" data-act="flc-deal">Try again</button></div>`:`<div class="empty"><p class="empty-h">You have scored every flag</p><p>Thank you. The results are published on ${esc(flcDay(t.close))}. Until then you may change any of your scores below.</p></div>`;
  else{const f=flcFlag(cur.fl);
    body=`<div class="flc-judge${ed?' flc-editing':''}"><div class="flc-big"><div class="flag-frame">${flagSVG(f,'A flag in the competition')}</div><p class="hint">${ed?'<b>Changing your score</b> for this flag':`Flag ${st.judged+1}${FLC.deal.length>1?` · ${FLC.deal.length-1} more in this batch`:''}${cur.sk?' · you skipped it earlier':''}`}</p>${flcViews(f)}</div>
      <div class="flc-form">${FLC_RULES.CATS.map((c,i)=>flcStarsRow(c,FLC.stars[c]||0,FLC.kb&&FLC.kc===i)).join('')}
        <div class="row flc-act"><button type="button" class="btn" id="flc-rate" data-act="flc-rate"${busy||!flcStarsOk()?' disabled':''}>${FLC.busy==='rate'?'Sending…':ed?'Save the new score':'Submit and show the next'}</button><button type="button" class="btn ghost" data-act="flc-skip"${busy?' disabled':''}>${ed?'Cancel':'Skip for now'}</button>${S.isOwner?`<button type="button" class="linkish small" data-act="flc-remove" data-e="${esc(cur.id)}">Remove this flag (staff)</button>`:''}</div>
        <p class="hint flc-keys">${ed?'':'A skipped flag comes back once you have scored the others. '}<span class="flc-k">Keys: <kbd>1</kbd>–<kbd>5</kbd> score the marked category, <kbd>↑</kbd> <kbd>↓</kbd> move the mark, <kbd>Enter</kbd> ${ed?'saves':'submits'}${ed?', <kbd>S</kbd> cancels':', <kbd>S</kbd> skips'}.</span></p>
        ${flcReportBox(cur,busy)}</div></div>`;}
  const need=mine?Math.min(st.duty||0,others):0,left=Math.max(0,need-(st.judged||0));
  const list=st.reg&&(st.judged||0)>0?`<div class="flc-mylist"><button type="button" class="btn ghost small" data-act="flc-mine" aria-expanded="${!!FLC.showMine}">${FLC.showMine?'Hide your scores':`Change a score (${st.judged} ${st.judged===1?'flag':'flags'} scored)`}</button>${FLC.showMine?flcMineList():''}</div>`:'';
  return `<section class="flc-box" aria-labelledby="flc-judge-h"><h2 class="h2" id="flc-judge-h" tabindex="-1">Score the flags</h2>
    <p>Judging is open until ${esc(flcWhen(t.close))}. Each flag is shown without its nation; give it one to five stars in each of five categories. Scores stay sealed until the results, and you may change yours until then.</p>${st.reg?flcLandLine():''}
    ${mine?`<div class="flc-mine"><span class="flc-fl">${flagSVG(mine,'Your entry')}</span><p><b>Your flag is in the running.</b> ${need?left?`Score ${left} more ${left===1?'flag':'flags'} to keep it there (you have scored ${st.judged||0} of ${need}).`:`You have scored ${st.judged} flags: your part is done, and every flag more helps.`:''}</p></div>`:`<p class="hint">You have scored ${st.judged||0} ${st.judged===1?'flag':'flags'} this month.</p>`}
    ${body}${list}</section>`;
}
function flcPodium(d,id,me){
  const top=(d.res&&d.res.top)||[];if(!top.length)return `<div class="empty"><p class="empty-h">No podium this month</p><p>${d.n?'Too few scores came in for any flag to place.':'No flag was entered.'}</p></div>`;
  const step=(r,i)=>{if(!r)return '';const f=flcFlag(r.fl),mine=!!me&&r.u===me,nm=r.nm||'A former nation',rg=flcRegName(r.rg);
    return `<li class="flc-pod flc-pod${i+1}${mine?' me':''}"><span class="flc-pl"><span class="medal m${i}">${i+1}</span></span><span class="flc-fl">${f?flagSVG(f,'Flag by '+nm):''}</span><b class="flc-nm">${esc(nm)}</b>${rg?`<span class="hint">${esc(rg)}</span>`:''}<span class="flc-sc num">${(+r.s||0).toFixed(2)}<small> of 5 · ${r.n} ${r.n===1?'score':'scores'}</small></span>${flcBars(r.c)}<span class="flc-pz">${FLC_RULES.PRIZES[i]} goods${i===0?' · a month of the Chancery Club':''}</span></li>`;};
  return `<ol class="flc-podium">${step(top[1],1)}${step(top[0],0)}${step(top[2],2)}</ol>`;
}
function flcDoneBody(st,id,t){
  const d=FLC.sum[id],me=myId(),next=flcDay(t.end);
  if(!d||d.st!=='done'){const any=d&&d.n>0;if(any)flcDue(id);
    return any?`<section class="flc-box"><h2 class="h2">The scores are being counted</h2><p>The podium will be here in a moment. The next competition opens on ${esc(next)}.</p></section>`
      :`<section class="flc-box flc-wait"><h2 class="h2">The next competition opens on ${esc(next)}</h2><p>From then, entries are open for ${FLC_RULES.ENTER_DAYS} days: design a flag for the occasion and enter it here. The ${FLC_RULES.JUDGE_DAYS} days after are for scoring the flags, and then the podium is announced.</p></section>`;}
  const has=!!(d.res&&d.res.top&&d.res.top.length);
  if(has&&!flcRevealed(id))return `<section class="flc-box flc-seal" aria-labelledby="flc-res-h"><h2 class="h2" id="flc-res-h">The results of ${esc(flcMonth(id))} are in</h2><p>${d.n} ${d.n===1?'flag was':'flags were'} entered, and ${d.res.all} placed. The envelope is sealed until you open it.</p><div class="row"><button type="button" class="btn" id="flc-reveal" data-act="flc-reveal" data-id="${esc(id)}">Open the envelope</button></div></section>`;
  flcHall(id);const H=FLC.hall[id],rows=H&&H.rows,mine=rows?rows.find(r=>r.u===me):null,ord=k=>k+(k%10===1&&k%100!==11?'st':k%10===2&&k%100!==12?'nd':k%10===3&&k%100!==13?'rd':'th');
  const own=mine?`<div class="flc-mine"><span class="flc-fl">${flagSVG(flcFlag(mine.fl),'Your entry')}</span><div><p><b>${mine.pl?`Your flag placed ${ord(mine.pl)} of ${d.res.all}`:'Your flag did not place'}</b>${mine.pl?`, with ${(+mine.s||0).toFixed(2)} of 5 from ${mine.n} ${mine.n===1?'score':'scores'}.`:mine.why==='duty'?`: you scored fewer than the ${d.res.duty} flags an entrant must. It was given ${(+mine.s||0).toFixed(2)} of 5 by ${mine.n} ${mine.n===1?'judge':'judges'}.`:`: it had fewer than the ${d.res.need} scores a flag needs.`}</p>${mine.n?flcBars(mine.c):''}</div></div>`:'';
  const all=rows&&rows.length?`<details class="flc-all"><summary>Every flag entered (${rows.length})</summary><ol class="flc-grid">${rows.map(r=>{const f=flcFlag(r.fl),nm=r.nm||'A former nation';return `<li${r.u===me?' class="me"':''}><span class="flc-fl">${f?flagSVG(f,'Flag by '+nm):''}</span><b>${r.pl?ord(r.pl):'–'}</b><span class="flc-nm">${esc(nm)}</span><span class="num hint">${r.n?(+r.s||0).toFixed(2):'no scores'}</span></li>`;}).join('')}</ol></details>`:'';
  return `<section class="flc-box flc-res" aria-labelledby="flc-res-h"><h2 class="h2" id="flc-res-h" tabindex="-1">The podium of ${esc(flcMonth(id))}</h2>${flcPodium(d,id,me)}${own}${all}
    <p class="hint">${has?'The prizes are paid as each winner opens the game. ':''}The next competition opens on ${esc(next)}.</p></section>`;
}
function flcHallBody(){
  const ids=[flcCur(),flcPrev(flcCur()),flcPrev(flcPrev(flcCur()))].concat(flcPast()),me=myId();
  const done=ids.filter(c=>{const d=FLC.sum[c];return d&&d.st==='done'&&d.res&&d.res.top&&d.res.top.length&&(c!==flcCur()||flcRevealed(c));});
  if(!done.length)return `<section class="flc-box"><h2 class="h2">The Hall of Flags</h2><div class="empty"><p class="empty-h">No winners yet</p><p>Each month’s podium is hung here once its results are in.</p></div></section>`;
  return `<section class="flc-box"><h2 class="h2">The Hall of Flags</h2><p>The podium of every month, the latest first.</p>${done.map(c=>{const d=FLC.sum[c];
    return `<article class="flc-month"><h3 class="h3">${esc(flcMonth(c))}<span class="hint"> · ${d.n} ${d.n===1?'flag':'flags'}</span></h3><ol class="flc-row">${d.res.top.map((r,i)=>{const f=flcFlag(r.fl),nm=r.nm||'A former nation';return `<li${r.u===me?' class="me"':''}><span class="medal m${i}">${i+1}</span><span class="flc-fl">${f?flagSVG(f,'Flag by '+nm):''}</span><span class="flc-nm"><b>${esc(nm)}</b><span class="hint num">${(+r.s||0).toFixed(2)}</span></span></li>`;}).join('')}</ol></article>`;}).join('')}</section>`;
}
/* the monthly competition is gone once its last month (FLC_RULES.LAST, November 2026) has closed: the menu drops it, and
   every way in (a link, a notice, an old #flagcomp address) lands on Certamen instead (VIEW_MOVED). The tests that keep
   it running (window.EDICTUM_FC_LIVE) clear FLC_RULES.LAST, so the page stays theirs. */
const flcGone=()=>!!FLC_RULES.LAST&&flcNow()>=flcTimes(FLC_RULES.LAST).close;
const flcEnded=()=>flcGone()||flcPhase(flcCur(),flcNow())==='ended';
const flcEndedBody=()=>`<section class="flc-box flc-ended"><h2 class="h2">The flag competition is now part of Certamen</h2><p>The monthly competition ended with November 2026. Flags now compete in Vexillum, one week of every Certamen season, beside the seat of power, the shield, the script, the banknote, the portrait and the passport: entered on a Saturday, voted on from the Wednesday, and crowned the Saturday after. Every podium of the monthly competition still hangs in the Hall of Flags.</p><div class="row"><button type="button" class="btn" data-act="go" data-v="certamen">Open Certamen</button><button type="button" class="btn ghost" data-act="flc-tab" data-t="hall">See the Hall of Flags</button></div></section>`;
function flcView(){
  const head=flcEnded()?`<header class="vh"><p class="eyebrow">Office of Heraldry · every region together</p><h1>The Flag Competition</h1><p>From November 2026 the nations of every region met each month in a flag competition. It lives on as Vexillum, a week of every Certamen season; its podiums hang here.</p></header>`
    :`<header class="vh"><p class="eyebrow">Office of Heraldry · every region together</p><h1>The Flag Competition</h1><p>From the ${FLC_RULES.START_DAY}th of each month, nations from every region enter a flag made for the occasion. The others score it blind, one to five stars in five categories, and the best three take the prizes: ${FLC_RULES.PRIZES.join(', ')} goods, and for the winner a month of the Chancery Club.</p></header>`;
  if(!S.nation)return head;
  if(!S.db)return head+`<div class="empty"><p class="empty-h">The competition needs a connection</p><p>Flags are entered and scored on the server. Reconnect to take part.</p></div>`;
  flcWatch();flcLoad(false);
  const st=FLC.st,tabs=`<div class="seg flc-tabs" role="group" aria-label="Flag competition">${[['now','This month'],['hall','Hall of Flags']].map(([k,l])=>`<button type="button" class="seg-b${FLC.tab===k?' on':''}" id="flc-tab-${k}" data-act="flc-tab" data-t="${k}" aria-pressed="${FLC.tab===k}">${l}</button>`).join('')}</div>`;
  if(FLC.tab==='hall')return head+tabs+flcHallBody();
  if(!st)return head+tabs+(FLC.err?`<div class="empty"><p class="empty-h">${esc(FLC.err)}</p><div class="row" style="justify-content:center"><button type="button" class="btn ghost" data-act="flc-retry">Try again</button></div></div>`:`<p class="hint">Opening the competition…</p>`);
  const id=flcCur(),ph=flcPhase(id,flcNow()),t=flcTimes(id);
  if(ph==='ended')return head+tabs+flcEndedBody();
  if(ph==='enter'&&FLC.tab==='now'){const v=flcVisited(id);if(!v||(flcNow()>=t.judge-DAY&&v<t.judge-DAY)){flcVisit(id);flcMark();}}
  if((st.id!==id||st.phase!==ph)&&Date.now()-FLC.at>5000)setTimeout(()=>flcLoad(true),0);
  const body=ph==='enter'?flcEnterBody(st,id,t):ph==='judge'?flcJudgeBody(st,id,t):flcDoneBody(st,id,t);
  const idle=ph==='done'&&!(FLC.sum[id]&&FLC.sum[id].n>0);
  return head+tabs+(idle?flcSteps(flcId(t.end),'soon'):flcSteps(id,ph))+body;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='flc-')return;
  if(a==='flc-star'){const i=FLC_RULES.CATS.indexOf(el.dataset.c);if(i>=0)FLC.kc=i;flcStar(el.dataset.c,+el.dataset.v);flcMarkKc();return;}
  if(a==='flc-mine'){FLC.showMine=!FLC.showMine;if(FLC.showMine&&!FLC.mine)flcMineLoad();else render();return;}
  if(a==='flc-mine-retry'){FLC.mine=null;flcMineLoad();return;}
  if(a==='flc-edit'){flcEditOpen(el.dataset.e);return;}
  if(a==='flc-rep-open'){const c=flcCard();if(c){FLC.rep=c.id;FLC.repWhy='';FLC.repNote='';render();const r=document.querySelector('.flc-rep input');if(r)try{r.focus({preventScroll:true});}catch(err){}}return;}
  if(a==='flc-rep-why'){FLC.repWhy=el.value;const b=document.getElementById('flc-rep-send');if(b)b.disabled=!!FLC.busy;return;}
  if(a==='flc-rep-send'){flcReportSend();return;}
  if(a==='flc-rep-cancel'){FLC.rep=null;FLC.repWhy='';FLC.repNote='';render();return;}
  if(a==='flc-tab'){FLC.tab=el.dataset.t==='hall'?'hall':'now';render();return;}
  if(a==='flc-enter'){flcEnter();return;}
  if(a==='flc-withdraw'){flcWithdraw();return;}
  if(a==='flc-fresh'){if(S.nation){FLC.draft=flagNorm(flcFresh(S.nation),S.nation);flcKeep();render();}return;}
  if(a==='flc-deal'){FLC.deal=null;FLC.dealErr='';flcDeal();return;}
  if(a==='flc-rate'){flcRate();return;}
  if(a==='flc-skip'){flcSkip();return;}
  if(a==='flc-remove'){flcRemove(el.dataset.e);return;}
  if(a==='flc-retry'){FLC.err='';flcLoad(true);render();return;}
  if(a==='flc-reveal'){flcReveal(el.dataset.id);flcMark();render();const h=document.getElementById('flc-res-h');if(h)try{h.focus({preventScroll:true});}catch(err){}return;}
});
document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='flc-rep-note')FLC.repNote=String(t.value||'').slice(0,300);
  if(t.name==='flc-rep'&&t.checked){FLC.repWhy=t.value;const b=document.getElementById('flc-rep-send');if(b)b.disabled=!!FLC.busy;}});
/* the menu shows it while a monthly competition runs. Once the last has closed it is no page at all (as one of
   EXT_PAGES the menu would file it under Other pages): Certamen takes its place, in the menu and for anyone who still
   finds it (VIEW_MOVED) */
if(flcGone())VIEW_MOVED.flagcomp='certamen';else EXT_PAGES.push('flagcomp');
NAV_LABELS.flagcomp='Flag Competition';
(()=>{const g=NAV_GROUPS.find(x=>x.k==='abroad');if(g&&!g.v.includes('flagcomp')&&!flcEnded())g.v.splice(g.v.indexOf('games')+1,0,'flagcomp');})();
NAV_WORDS.flagcomp='flag competition contest design enter score stars judge podium winner prize heraldry hall of flags';
NAV_ICONS.flagcomp=NAV_SVG('<path d="M5 21V3.5"/><path d="M5 4.5h13l-2.6 4 2.6 4H5"/><path d="m11.2 15.2.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3Z"/>');
VIEWS_EXT.flagcomp=()=>flcView();
/* the menu: a mark while there are flags to score, when a podium waits unopened, when entries open (until the page is
   seen) and on the last day of entries (until the page is seen that day), for a Registered Nation that has not entered */
const flcVisKey=id=>'edictum.flc.vis.'+myId()+'.'+id;
function flcVisited(id){try{return Number(localStorage.getItem(flcVisKey(id)))||0;}catch(e){return 0;}}
function flcVisit(id){try{localStorage.setItem(flcVisKey(id),String(flcNow()));}catch(e){}}
const flcEntered=(n,id)=>!!(FLC.st&&FLC.st.id===id&&FLC.st.mine)||!!(n&&(n.fce||[]).includes(id));
const flcReg=()=>FLC.st?!!FLC.st.reg:tutReg();
/* this nation has scored every flag of the competition now judging (flcAllDone): no mark, no desk task */
const flcAllScored=n=>!!n&&n.fca===flcCur();
function flcTodo(){
  const id=flcCur(),now=flcNow(),ph=flcPhase(id,now),d=FLC.sum[id];
  if(ph==='judge'&&d&&d.n>1&&flcReg()){if(flcAllScored(S.nation))return '';const st=FLC.st;if(st&&st.id===id){const others=Math.max(0,(st.n||0)-(st.mine?1:0)),need=st.mine?Math.min(st.duty||0,others):1;if((st.judged||0)<need)return 'flags to score';return '';}return 'flags to score';}
  for(const c of [id,flcPrev(id)]){const x=FLC.sum[c];if(x&&x.st==='done'&&x.res&&x.res.top&&x.res.top.length&&!flcRevealed(c)&&(c===id||flcPhase(id,flcNow())==='enter'))return 'a podium to see';}
  if(ph==='enter'&&flcReg()&&!flcEntered(S.nation,id)){const T=flcTimes(id),seen=flcVisited(id),last=now>=T.judge-DAY;
    if(last&&seen<T.judge-DAY)return 'the last day to enter a flag';if(!seen)return 'entries are open';}
  return '';
}
nvxCompute=(f=>function(n,now){const out=f.apply(this,arguments);try{const w=flcTodo();if(w){const x=out.flagcomp||(out.flagcomp={k:0,w:[],at:[],e:0,d:0});x.k+=1;x.w.push(w);}}catch(e){}return out;})(nvxCompute);
/* the bell: an entrant still short of its share of scoring hears of it while judging is open, and again on its last
   day (two fixed texts, so scoring a flag does not make the notice new again). The competition's state is fetched
   once in the background for an entrant, so the bell knows without the page being opened. */
BELL_ACT.add('fcduty');NOTIF_K.fcduty='Flag competition';
function flcDuty(n,now){
  const id=flcCur();if(!n||n.npc||OBS||PV||!S.db||flcPhase(id,now)!=='judge'||!flcEntered(n,id))return null;
  const st=FLC.st;if(!st||st.id!==id){if(!FLC.asked.bg){FLC.asked.bg=1;setTimeout(()=>flcLoad(false),3000+Math.random()*4000);}return null;}
  if(!st.mine||!st.reg)return null;const others=Math.max(0,(st.n||0)-1),need=Math.min(st.duty||0,others),left=need-(st.judged||0);
  return left>0?{need,left,last:now>=flcTimes(id).close-DAY}:null;
}
notifItems=(f=>function(now){const r=f.apply(this,arguments);try{const t=flcNow(),x=flcDuty(S.nation,t);
  if(x)r.pin.push({k:'fcduty',kl:'Flag competition',txt:x.last?`Last day of judging: your flag leaves the running unless you score ${x.need} ${x.need===1?'flag':'flags'} of the others by tonight.`:`Judging is open: score ${x.need} ${x.need===1?'flag':'flags'} of the others to keep your entry in the running.`,go:'flagcomp'});}catch(e){}return r;})(notifItems);

/* the daily desk: while judging is open, a Registered Nation gets one more task, to score FLC_DESK.g flags (n.dd.f
   {g, c, p}, counted from the tally fcj, which only a flag's first score moves). It pays like a task and stands apart
   from the three: the desk is clear without it. Once a nation has scored every flag (n.fca, flcAllDone) there is
   nothing left to ask: no such task is drawn, and one drawn that day is paid if it took some of the last scores, or
   else is let go. */
const FLC_DESK={g:3,gift:{iron:5,goods:5}};
/* (the competition's clock, flcNow, decides the phase, not the time the desk is drawn for) */
const flcDeskOn=n=>!!n&&!n.npc&&!!n.name&&ddOn()&&flcPhase(flcCur(),flcNow())==='judge'&&flcReg()&&!(FLC.sum[flcCur()]&&!(FLC.sum[flcCur()].n>1))&&!flcAllScored(n);
NORM_HOOKS.push((n,d)=>{const F=d&&d.dd&&d.dd.f;if(n.dd&&F&&d.dd.d===n.dd.d&&Number.isInteger(F.g)&&F.g>=1&&F.g<=10)n.dd.f={g:F.g,c:Number.isInteger(F.c)&&F.c>0?Math.min(F.c,F.g):0,p:F.p===1?1:0};});
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||!n.dd||!ddOn())return;const D=n.dd,out=[];
  if(!D.f&&flcDeskOn(n))D.f={g:FLC_DESK.g,c:0,p:0};
  const F=D.f;if(!F||F.p)return out;
  const base=old&&old.name===n.name&&old.tly&&typeof old.tly==='object'?old:null,dv=base?Math.max(0,tallyOf(n,'fcj')-tallyOf(base,'fcj')):0;
  if(dv)F.c=Math.min(F.g,(F.c||0)+dv);
  const all=F.c<F.g&&flcAllScored(n);
  if(all&&!F.c){delete D.f;return out;}
  if(F.c>=F.g||all){F.p=1;try{gbBump(n,'ddt',1,now);}catch(e){}
    for(const r in FLC_DESK.gift){const st=stockNow(n,now);st[r]=stockLimit(n,r,num0(st[r])+FLC_DESK.gift[r],st[r]);n.stock=roundStock(st);n.stockAt=now;}
    out.push(`Desk task done: ${all?'every flag in the flag competition is scored':`score ${F.g} flags in the flag competition`}. +${FLC_DESK.gift.iron} iron and +${FLC_DESK.gift.goods} goods.`);}
  return out;
});
ddCard=(f=>function(now){const h=f.apply(this,arguments);try{const n=S.nation;if(!h||!n)return h;
  const D=n.dd&&!ddLater(ddDay(now),n.dd.d)?n.dd:null,F=D&&D.f?D.f:flcDeskOn(n)?{g:FLC_DESK.g,c:0,p:0}:null;if(!F||!F.p&&!F.c&&flcAllScored(n)||F.p&&h.includes('class="dd dd-fold"'))return h;
  const done=!!F.p,c=Math.min(F.g,F.c||0);
  const row=`<li class="dd-t dd-fc${done?' done':''}"><span class="dd-i" aria-hidden="true"></span><span class="dd-x"><b><span class="dd-fc-tag">Judging</span> Score ${F.g} flags in the flag competition</b><span class="hint">${done?'Done':`${c} of ${F.g}`} · +${FLC_DESK.gift.iron} iron, +${FLC_DESK.gift.goods} goods</span></span>${done?'':`<button type="button" class="btn ghost small-btn" data-act="go" data-v="flagcomp">Score flags</button>`}</li>`;
  const a=h.indexOf('dd-l-day');if(a<0)return h;const i=h.indexOf('</ol>',a);return i<0?h:h.slice(0,i)+row+h.slice(i);}catch(e){return h;}})(ddCard);
HELP_EXT.push({k:'flagcomp',t:'The Flag Competition',body:n=>`${flcEnded()?`<p><b>The monthly competition ended with November 2026: flags now compete in Vexillum, a week of every ${n?`<button class="linkish" data-act="go" data-v="certamen">Certamen</button>`:'Certamen'} season.</b> What follows is how it ran.</p>`:''}<p>Every month the nations of every region meet in one flag competition, which opens on the ${FLC_RULES.START_DAY}th. For its first ${FLC_RULES.ENTER_DAYS} days you design a flag for the occasion on the Flag Competition page and enter it: it is not your national flag, which stays as it is, and it should not look like it, because the judging is blind.</p>
  <p>For the ${FLC_RULES.JUDGE_DAYS} days after that, every Registered Nation at least a day old may score the flags. Each is shown without a name, and gets one to five stars for ${list(FLC_RULES.CATS.map(c=>FLC_CAT[c][0].replace('?','').toLowerCase()))}. A flag’s score is the average its judges gave it, leaving out the kindest and the harshest once it has five. To stay in the running an entrant scores ${FLC_RULES.DUTY} flags, or every other flag when there are fewer. Judging pays in land as well: every ${FLC_RULES.JUDGE_PER} flags scored earn a land credit, ${FLC_RULES.JUDGE_LAND} at most, and after that a judge may score as many more as they like.</p>
  <p>The best flag wins ${FLC_RULES.PRIZES[0]} goods and a month of the Chancery Club, which begins when any membership its nation already has runs out. Second place wins ${FLC_RULES.PRIZES[1]} goods and third ${FLC_RULES.PRIZES[2]}. The winner wears a rosette beside its flag until the next podium, and every podium hangs in the Hall of Flags.</p>${n?`<p class="help-go">${flcEnded()?`<button class="linkish small" data-act="go" data-v="certamen">Open Certamen →</button>`:`<button class="linkish small" data-act="go" data-v="flagcomp">Open the Flag Competition →</button>`}</p>`:''}`});
/* the competition's achievements, in a category of their own (before Odd and secret, like the others added later) */
ACH_CATS.splice(ACH_CATS.length-1,0,['flag','The Flag Competition']);ACH_CAT.flag='The Flag Competition';
const flcPlaces=x=>Array.isArray(x.n.fcp)?x.n.fcp:[];
achDef('flag','fc-enter','b','Colours to the Mast','Enter a flag in the monthly flag competition.',1,x=>aT(x,'fcin'));
achDef('flag','fc-first','b','First Up the Pole','Be the first nation to enter a flag in a competition.',1,x=>aT(x,'fcfirst'));
achDef('flag','fc-redo','b','Back to the Drawing Board','Replace your entry with a new design before entries close.',1,x=>aT(x,'fcre'));
achDef('flag','fc-enter3','s','Regular at the Flagpole','Enter three competitions in a row.',3,x=>flcStreak(x.n));
achDef('flag','fc-enter12','g','A Flag for Every Season','Enter twelve competitions.',12,x=>aT(x,'fcin'));
achDef('flag','fc-judge10','b','An Eye for a Flag','Score ten flags in the flag competition.',10,x=>aT(x,'fcj'));
achDef('flag','fc-judge50','s','Seasoned Judge','Score fifty flags: by then every land credit for judging is yours.',50,x=>aT(x,'fcj'));
achDef('flag','fc-judge100','g','Chief Vexillologist','Score a hundred flags in the flag competition.',100,x=>aT(x,'fcj'));
achDef('flag','fc-all','s','No Flag Left Unscored','Score every flag in a competition of at least five others.',1,x=>aT(x,'fcall'));
achDef('flag','fc-early','b','Before the Ink Dries','Score a flag on the first day of judging.',1,x=>aT(x,'fcearly'));
achDef('flag','fc-duty3','s','Reliable Juror','Score your full share of flags in three competitions.',3,x=>aT(x,'fcduty'));
achDef('flag','fc-podium','s','A Flag on the Podium','Finish in the first three of a flag competition.',1,x=>achYes(flcPlaces(x).length>0),{fm:'bool'});
achDef('flag','fc-podium3','g','A Habit of Podiums','Finish in the first three of three competitions.',3,x=>flcPlaces(x).length);
achDef('flag','fc-set','g','The Whole Podium','Take first, second and third place, each in some competition.',3,x=>[1,2,3].filter(p=>flcPlaces(x).some(v=>v.endsWith('/'+p))).length);
achDef('flag','fc-win','g','Best in Show','Win the flag competition.',1,x=>achYes(flcPlaces(x).some(p=>/\/1$/.test(p))),{fm:'bool'});
achDef('flag','fc-ace','g','By Acclamation','Win a competition with a score of 4.5 or more.',1,x=>aT(x,'fcace'));
achDef('flag','fc-win3','p','Flag of Flags','Win three flag competitions.',3,x=>flcPlaces(x).filter(p=>/\/1$/.test(p)).length);
/* the patterns of 27 November 2026 that are earned (the owner asked for medium-hard): the Hoist sun for scoring fifty
   flags in the competition, the Bordure compony for starting ten topics on the Community Board */
for(const [a,u] of [['fc-judge50','fp-hsun'],['dip-cbt10','fp-compony']]){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}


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

/* ───────── the flag competition, retired ─────────
   The monthly flag competition, for every region together, ran once, in November 2026, and Certamen took its place
   (the flag competes in Vexillum, one week a season). On 12 December 2026 its page, server ops, mail, daily-desk task,
   bell, menu mark, Hall of Flags, rosette and staff page were removed. What nations earned in it stays:
   - the land credits for judging, one for every five flags scored and ten at most over a nation's life (n.fcl, in the
     shared half so every game counts it), still added by landEarned and earnedAt, so no border loses its credits;
   - its achievements, earned and counted as before. They read the records the competition left: n.fcp the places
     taken ('YYYY-MM/1'), n.fce the months entered, n.fca and n.fcd, and the tallies fcin, fcfirst, fcre, fcj, fcall,
     fcearly, fcduty and fcace. Marked old, they show only to the nations that hold one (achState), and nothing moves
     those records any more.
   Any old way in (a #flagcomp address, a link or a notice) lands on Certamen (VIEW_MOVED). */
const FLC_JUDGE_LAND=10;
VIEW_MOVED.flagcomp='certamen';
const FLC_PLACE=/^20\d\d-(0[1-9]|1[0-2])\/[123]$/;
NORM_HOOKS.push((n,d)=>{
  if(d&&Array.isArray(d.fcp)){const seen=new Set(),a=d.fcp.filter(x=>typeof x==='string'&&FLC_PLACE.test(x)&&!seen.has(x.slice(0,7))&&seen.add(x.slice(0,7))).slice(-60);if(a.length)n.fcp=a;else delete n.fcp;}else delete n.fcp;
  delete n.fcs;
  if(d&&Number.isInteger(d.fcl)&&d.fcl>0)n.fcl=Math.min(FLC_JUDGE_LAND,d.fcl);else delete n.fcl;
  if(d&&Array.isArray(d.fce)){const a=[...new Set(d.fce.filter(x=>typeof x==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(x)))].sort().slice(-36);if(a.length)n.fce=a;else delete n.fce;}else delete n.fce;
  if(d&&typeof d.fca==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(d.fca))n.fca=d.fca;else delete n.fca;
  if(d&&typeof d.fcd==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(d.fcd))n.fcd=d.fcd;else delete n.fcd;
});
/* the land credits judging paid, on top of everything else earned */
const flcLand=n=>n&&!n.npc&&Number.isInteger(n.fcl)&&n.fcl>0?Math.min(FLC_JUDGE_LAND,n.fcl):0;
landEarned=(f=>function(n){return f.apply(this,arguments)+flcLand(n);})(landEarned);
earnedAt=(f=>function(n){return f.apply(this,arguments)+flcLand(n);})(earnedAt);
/* the longest run of competitions entered one month after another */
function flcStreak(n){const a=[...new Set((n&&Array.isArray(n.fce)?n.fce:[]).filter(x=>typeof x==='string'&&/^20\d\d-\d\d$/.test(x)))].map(x=>+x.slice(0,4)*12+ +x.slice(5,7)).sort((x,y)=>x-y);
  let best=0,run=0;for(let i=0;i<a.length;i++){run=i&&a[i]===a[i-1]+1?run+1:1;if(run>best)best=run;}return best;}
/* the competition's achievements, in a category of their own (before Odd and secret, like the others added later) */
ACH_CATS.splice(ACH_CATS.length-1,0,['flag','The Flag Competition']);ACH_CAT.flag='The Flag Competition';
const flcPlaces=x=>Array.isArray(x.n.fcp)?x.n.fcp:[];
achDef('flag','fc-enter','b','Colours to the Mast','Enter a flag in the monthly flag competition.',1,x=>aT(x,'fcin'),{old:1});
achDef('flag','fc-first','b','First Up the Pole','Be the first nation to enter a flag in a competition.',1,x=>aT(x,'fcfirst'),{old:1});
achDef('flag','fc-redo','b','Back to the Drawing Board','Replace your entry with a new design before entries close.',1,x=>aT(x,'fcre'),{old:1});
achDef('flag','fc-enter3','s','Regular at the Flagpole','Enter three competitions in a row.',3,x=>flcStreak(x.n),{old:1});
achDef('flag','fc-enter12','g','A Flag for Every Season','Enter twelve competitions.',12,x=>aT(x,'fcin'),{old:1});
achDef('flag','fc-judge10','b','An Eye for a Flag','Score ten flags in the flag competition.',10,x=>aT(x,'fcj'),{old:1});
achDef('flag','fc-judge50','s','Seasoned Judge','Score fifty flags: by then every land credit for judging is yours.',50,x=>aT(x,'fcj'),{old:1});
achDef('flag','fc-judge100','g','Chief Vexillologist','Score a hundred flags in the flag competition.',100,x=>aT(x,'fcj'),{old:1});
achDef('flag','fc-all','s','No Flag Left Unscored','Score every flag in a competition of at least five others.',1,x=>aT(x,'fcall'),{old:1});
achDef('flag','fc-early','b','Before the Ink Dries','Score a flag on the first day of judging.',1,x=>aT(x,'fcearly'),{old:1});
achDef('flag','fc-duty3','s','Reliable Juror','Score your full share of flags in three competitions.',3,x=>aT(x,'fcduty'),{old:1});
achDef('flag','fc-podium','s','A Flag on the Podium','Finish in the first three of a flag competition.',1,x=>achYes(flcPlaces(x).length>0),{fm:'bool',old:1});
achDef('flag','fc-podium3','g','A Habit of Podiums','Finish in the first three of three competitions.',3,x=>flcPlaces(x).length,{old:1});
achDef('flag','fc-set','g','The Whole Podium','Take first, second and third place, each in some competition.',3,x=>[1,2,3].filter(p=>flcPlaces(x).some(v=>v.endsWith('/'+p))).length,{old:1});
achDef('flag','fc-win','g','Best in Show','Win the flag competition.',1,x=>achYes(flcPlaces(x).some(p=>/\/1$/.test(p))),{fm:'bool',old:1});
achDef('flag','fc-ace','g','By Acclamation','Win a competition with a score of 4.5 or more.',1,x=>aT(x,'fcace'),{old:1});
achDef('flag','fc-win3','p','Flag of Flags','Win three flag competitions.',3,x=>flcPlaces(x).filter(p=>/\/1$/.test(p)).length,{old:1});
/* the patterns of 27 November 2026 that are earned (the owner asked for medium-hard): the Hoist sun for scoring fifty
   flags in the competition, the Bordure compony for starting ten topics on the Community Board */
for(const [a,u] of [['fc-judge50','fp-hsun'],['dip-cbt10','fp-compony']]){const A=ACH_BY_ID[a];if(A&&!A.u){A.u=u;ACH_BY_U[u]=A;}}


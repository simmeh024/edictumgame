/* ───────── The Almanac, round two, part 2: alliance and region events (15 December 2026; docs/almanac.md › Round two) ─────────
   Ideas 2 and 3 of the owner's picks. An alliance's leader, Second and Herald (who pin its orders), and a region's Delegate and cabinet (the
   Vice-Delegate, the Envoy, the Herald), post events from the Almanac's own form (+ Add a date › Who sees it): words, a
   day and a time, a note. The members (or every nation of the region) see them in their Almanacs, under the alliance or
   the region, and answer "I'll be there"; the row counts who is going (their names on hover), and answering rings the
   row's bell. A new event can go to the alliance's channel or the region's chat at once, as the Almanac's card (part 1).
   The server keeps them (functions/almanac-events.js rgEvent, rgEventGo: almRegion/{reg}; functions/alliances.js
   alEvent, alEventGo: alliances/{aid}/priv/events, which only members read); the game reads them once 25 seconds after
   it connects and again when the Almanac is open and its copy is five minutes old, with no listener. */
ALM_KINDS.push(['alev','Your alliances’ events','alliance',1],['rgev','Your region’s events','region',0]);
Object.assign(ALM,{evA:{},evR:null,evAt:0,evBusy:''});
function almEvClean(a){
  return (Array.isArray(a)?a:[]).filter(x=>x&&typeof x.i==='string'&&/^[a-z0-9]{6,12}$/.test(x.i)&&typeof x.t==='string'&&Number.isFinite(Number(x.at))).slice(0,20)
    .map(x=>({i:x.i,t:x.t.slice(0,80),l:typeof x.l==='string'?x.l.slice(0,160):'',at:Number(x.at),by:typeof x.by==='string'?x.by:'',nm:typeof x.nm==='string'?x.nm.slice(0,80):'',p:x.p&&typeof x.p==='object'&&!Array.isArray(x.p)?x.p:{}}));
}
const almEvOnline=()=>S.mode==='world'&&!OBS&&!!S.db&&typeof S.db.doc==='function';
function almMyAls(){try{return alMineAll().filter(A=>A&&A.srv&&A.id);}catch(e){return [];}}
const almMyReg=()=>(S.nation&&typeof S.nation.reg==='string'&&S.nation.reg)||'';
function almEvGet(now,force){
  if(!almEvOnline()||!S.nation)return;
  if(!force&&ALM.evAt&&(now-ALM.evAt<5*60000||S.view!=='almanac'))return;
  ALM.evAt=now;const reg=almMyReg(),A={},jobs=[],read=p=>Promise.resolve(S.db.doc(p).get()).then(s=>almEvClean(s&&s.exists?(s.data()||{}).e:[]));
  if(reg)jobs.push(read('almRegion/'+reg).then(e=>{ALM.evR={reg,e};},()=>{}));
  for(const al of almMyAls())jobs.push(read('alliances/'+al.id+'/priv/events').then(e=>{A[al.id]=e;},()=>{A[al.id]=ALM.evA[al.id]||[];}));
  Promise.all(jobs).then(()=>{ALM.evA=A;ALM.cache=null;if(S.view==='almanac')render();});
}
connect=(f=>async function(){const r=await f.apply(this,arguments);setTimeout(()=>{try{almEvGet(Date.now(),true);}catch(e){}},25000);return r;})(connect);
/* what the server sent back after a change: the whole list, kept at once */
function almEvTake(w,id,r){const e=r&&Array.isArray(r.e)?almEvClean(r.e):null;if(!e)return;if(w==='al')ALM.evA={...ALM.evA,[id]:e};else ALM.evR={reg:id,e};ALM.cache=null;}

/* who may post: an alliance's leader, Second and Herald (the duty pin); the region's Delegate and cabinet as the Assembly has them now */
function almAlOfficer(A){try{return alMay(A,myId(),'pin');}catch(e){return false;}}
function almRegOfficer(){try{const st=asmState(Date.now()),me=myId(),c=(st&&st.cab)||{};return !!(st&&st.D&&me&&(st.D.id===me||['v','e','h'].some(k=>c[k]===me)));}catch(e){return false;}}
function almEvWhere(){
  const out=[];for(const A of almMyAls())if(almAlOfficer(A))out.push(['al:'+A.id,`${A.name||'Your alliance'}: its members`]);
  const reg=almMyReg(),R=REG_BY_ID[reg];if(reg&&almRegOfficer())out.push(['rg:'+reg,`${R&&R.name?R.name:'Your region'}: every nation in it`]);return out;
}
const almEvWho=w=>{const id=w.slice(3);if(w.startsWith('al:')){const A=almMyAls().find(a=>a.id===id);return A&&A.name?A.name:'your alliance';}const R=REG_BY_ID[id];return R&&R.name?R.name:'your region';};

/* the rows */
ALM_SOURCES.push((n,now)=>{almEvGet(now);const out=[],me=(()=>{try{return myId();}catch(e){return '';}})();
  const rs=(w,id,x)=>({w,id,i:x.i,n:Object.keys(x.p).length,me:!!(me&&x.p[me]),who:Object.keys(x.p)});
  const R=ALM.evR,reg=almMyReg();
  if(R&&R.reg===reg){const can=almRegOfficer();
    for(const x of R.e)out.push(almE('rgev:'+reg+':'+x.i,x.at,'region','region',x.t,x.l||(x.nm?'Posted by '+x.nm:'An event of the region'),{kd:'rgev',ic:'almanac',rsvp:rs('rg',reg,x),evEd:can?{w:'rg:'+reg,x}:null}));}
  for(const A of almMyAls()){const L=ALM.evA[A.id];if(!L)continue;const can=almAlOfficer(A);
    for(const x of L)out.push(almE('alev:'+A.id+':'+x.i,x.at,'alliance','diplomacy',x.t,x.l||(x.nm?'Posted by '+x.nm:'An event of '+(A.name||'your alliance')),{kd:'alev',ic:'almanac',tab:'AL:alliance:'+A.ty,rsvp:rs('al',A.id,x),evEd:can?{w:'al:'+A.id,x}:null}));}
  return out;});
almLinks=(f=>function(x,past){const base=f.apply(this,arguments);if(!x.rsvp)return base;const R=x.rsvp;
  const go=past?'':`<button type="button" class="linkish alm-rsvp" data-act="alm-rsvp" data-k="${esc(x.k)}" data-on="${R.me?0:1}" aria-pressed="${R.me}"${ALM.evBusy?' disabled':''}>${R.me?'✓ You’ll be there':'I’ll be there'}</button>`;
  const names=R.who.slice(0,12).map(id=>{const f=findNation(id);return f&&f.n?f.n.name:'';}).filter(Boolean);
  const cnt=`<span class="alm-rsc"${names.length?` title="${esc(names.join(', ')+(R.n>names.length?` and ${R.n-names.length} more`:''))}"`:''}>${R.n} going</span>`;
  const ed=x.evEd&&!past?`<button type="button" class="linkish" data-act="alm-ev-ed" data-k="${esc(x.k)}">Edit</button>`:'';
  return [go,cnt,ed,base].filter(Boolean).join(' · ');})(almLinks);
const almRowOf=k=>(ALM.cache&&ALM.cache.r.ev||[]).find(e=>e.k===k);

/* the form: Who sees it, then the words for an event */
almFormWho=(f=>function(E){
  if(E.i)return E.w?`<p class="alm-ofw alm-ofwho">For ${esc(almEvWho(E.w))}</p>`:f.apply(this,arguments);
  const W=almEvWhere();if(!W.length)return f.apply(this,arguments);
  return `<label class="alm-ofw">Who sees it<select class="input" id="alm-of-w"><option value="">Only me</option>${W.map(([k,l])=>`<option value="${esc(k)}"${E.w===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`+
    (E.w?`<label class="alm-ofw alm-ofc"><input type="checkbox" id="alm-of-post"${E.post!==false?' checked':''}> Also post it in ${E.w.startsWith('al:')?'the alliance’s channel':'the region’s chat'}, as a card</label>`:'');})(almFormWho);
almFormHead=(f=>function(E){return E.w?(E.i?'Change the event':'An event for '+almEvWho(E.w)):f.apply(this,arguments);})(almFormHead);
almFormHint=(f=>function(E){return E.w?`${E.w.startsWith('al:')?'Every member of the alliance':'Every nation in the region'} sees it in their Almanac, in their own time, and can answer “I’ll be there”. It is up to 90 days ahead and does not repeat. Your time here: ${esc(almZone().txt)}.`:f.apply(this,arguments);})(almFormHint);
async function almEvSave(E){
  const t=String(E.t||'').replace(/\s+/g,' ').trim().slice(0,80),l=String(E.l||'').replace(/\s+/g,' ').trim().slice(0,160),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(E.d||''),h=/^(\d{2}):(\d{2})$/.exec(E.h||'');
  const at=m&&h?new Date(+m[1],+m[2]-1,+m[3],+h[1],+h[2]).getTime():NaN,now=Date.now();
  E.err=!t?'Give it a few words.':!(at>0)?'Choose a day and a time.':at<now+5*60000?'Choose a time at least five minutes ahead.':at>now+90*DAY?'Choose a day within the next 90 days.':'';
  if(E.err){render();return;}
  const w=E.w.slice(0,2),id=E.w.slice(3),fresh=!E.i;E.busy=true;render();
  try{
    const d={t,at,...(l?{l}:{}),...(E.i?{i:E.i}:{})},r=await rgcCivic(w==='al'?{op:'alEvent',aid:id,...d}:{op:'rgEvent',...d});
    almEvTake(w,id,r);ALM.ed=null;
    if(fresh&&E.post!==false&&r&&r.i){
      const cd={k:'alm',t,at,ky:(w==='al'?'alev:':'rgev:')+id+':'+r.i,go:w==='al'?'diplomacy':'region',sc:w==='al'?'alliance':'region'};
      try{await almPostCard(w==='al'?'al':'rc',id,cd);}catch(err){toast('The event is posted, but the chat line was not: '+alErrText(err));}
    }
    toast(fresh?`The event is in the Almanac of ${w==='al'?'every member':'every nation in the region'}.`:'The event is changed.');
  }catch(err){E.err=alErrText(err);}
  finally{E.busy=false;render();}
}
async function almEvDel(E){
  if(!E.ask){E.ask=true;E.err='Press Remove it again to remove the event for everyone.';render();return;}
  const w=E.w.slice(0,2),id=E.w.slice(3);E.busy=true;render();
  try{const r=await rgcCivic(w==='al'?{op:'alEvent',aid:id,i:E.i,del:true}:{op:'rgEvent',i:E.i,del:true});almEvTake(w,id,r);ALM.ed=null;toast('The event is removed.');}
  catch(err){E.err=alErrText(err);}finally{E.busy=false;render();}
}
async function almRsvp(k,on){
  const x=almRowOf(k);if(!x||!x.rsvp||ALM.evBusy)return;const R=x.rsvp;ALM.evBusy=k;render();
  try{
    const r=await rgcCivic(R.w==='al'?{op:'alEventGo',aid:R.id,i:R.i,on}:{op:'rgEventGo',i:R.i,on});
    if(on&&!almOn(x))almBell(k);almEvTake(R.w,R.id,r);
    toast(on?'You’ll be there. Your Almanac will remind you.':'You won’t be there.');
  }catch(err){toast(alErrText(err));}
  finally{ALM.evBusy='';ALM.cache=null;render();}
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="alm-"]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='alm-rsvp'){almRsvp(el.dataset.k,el.dataset.on==='1');return;}
  if(a==='alm-ev-ed'){const x=almRowOf(el.dataset.k);if(!x||!x.evEd)return;const o=x.evEd.x,t=new Date(o.at);
    ALM.ed={i:o.i,w:x.evEd.w,t:o.t,d:almIsoDay(t),h:almHm(t),rp:'',l:o.l||'',err:'',post:false};render();setTimeout(()=>{const i=document.getElementById('alm-of-t');if(i)try{i.focus();i.scrollIntoView({block:'center'});}catch(err){}},30);return;}
  if(a==='alm-ev-del'&&ALM.ed&&ALM.ed.w){almEvDel(ALM.ed);return;}
});
document.addEventListener('change',e=>{const el=e.target;if(!ALM.ed||!el)return;
  if(el.id==='alm-of-w'){ALM.ed.w=el.value;ALM.ed.err='';if(ALM.ed.w)ALM.ed.rp='';render();}
  else if(el.id==='alm-of-post')ALM.ed.post=!!el.checked;});
document.addEventListener('submit',e=>{const fm=e.target;if(!fm||!fm.dataset||fm.dataset.almForm!=='own')return;const E=ALM.ed;if(!E||!E.w||!S.nation)return;e.preventDefault();if(!E.busy)almEvSave(E);});
if(typeof window.EDICTUM_PROBE==='function'&&window.EDICTUM_PROBE.ALM)try{Object.assign(window.EDICTUM_PROBE.ALM,{events:(A,R)=>{if(A)ALM.evA=A;if(R)ALM.evR=R;ALM.evAt=Date.now();ALM.cache=null;}});}catch(e){}
for(const [k,v] of Object.entries({'I’ll be there':'J’y serai','✓ You’ll be there':'✓ Vous y serez','Who sees it':'Qui la voit','Only me':'Moi seul','Change the event':'Modifier l’événement','Your alliances’ events':'Les événements de vos alliances','Your region’s events':'Les événements de votre région'}))if(typeof FR_UI==='object'&&!(k in FR_UI))FR_UI[k]=v;

/* ───────── events ───────── */
document.addEventListener('click',e=>{
  if(S.notifOpen&&!e.target.closest('.notif-pop')&&!e.target.closest('.bell')){S.notifOpen=false;render();}
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act;
  if(a==='reward-open'){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();const inToast=!!el.closest('#toast');rewardOpen(el.dataset.kind,el.dataset.id);if(inToast)toastClose();return;}
  if(a==='toast-x'){toastClose();return;}
  if(a==='go'){if(el.closest('#toast'))toastClose();go(el.dataset.v);return;}
  if(a==='open'){edictOpen(el.dataset.id,el.dataset.at);return;}
  if(a==='edict-pin'){edictPin(el.dataset.id,el.dataset.at);return;}
  if(a==='edict-filter'){S.edictState=el.dataset.v;render();document.querySelector(`[data-act="edict-filter"][data-v="${S.edictState}"]`)?.focus({preventScroll:true});return;}
  if(a==='edict-clear'){S.edictTopic='all';S.edictState='all';render();document.getElementById('edict-topic')?.focus({preventScroll:true});return;}
  if(a==='close-issue'){const id=S.openIssue;S.openIssue=null;render();window.scrollTo(0,S.issueY||0);const c=document.querySelector(`.issue-card[data-id="${CSS.escape(String(id))}"]`);if(c)c.focus({preventScroll:true});S.issueY=0;return;}
  if(a==='answer'){answer(el.dataset.id,+el.dataset.o);return;}
  if(a==='dismiss'){dismiss(el.dataset.id);return;}
  if(a==='census'){S.censusKey=el.dataset.k;render();if(window.innerWidth<=900){const b=document.getElementById('board');if(b&&b.getBoundingClientRect().top>window.innerHeight*0.6)b.scrollIntoView({block:'start',behavior:'smooth'});}return;}
  if(a==='census-back'){const r=document.getElementById('cen-'+S.censusKey);if(r){r.scrollIntoView({block:'center',behavior:'smooth'});try{r.focus({preventScroll:true});}catch(e){}}return;}
  if(a==='visit'){S.relMsg=null;S.confirmWar=null;natGo(el.dataset.id,el.dataset.reg);return;}
  if(a==='flag'){fgClick(el);return;}
  if(a==='answer-q'){S.draft.answers[+el.dataset.i]=+el.dataset.j;render();return;}
  if(a==='suggest-name'){S.draft.name=nameIdea(S.draft.name);S.draft.nmAuto=true;if(!S.draft.demonymTouched)S.draft.demonym=demonymOf(S.draft.name);S.foundErr='';render();return;}
  if(a==='reset-settings'){S.settings=settingsFrom(S.nation);render();return;}
  if(a==='mapc'&&S.settings){S.settings.mapc=el.dataset.val;render();return;}
  if(a==='mapc-lock'){const s=TUT_BY[el.dataset.k];if(s)toast(`${s.mapcN} is not yours yet. ${mapcHow(S.nation,s)}`);return;}
  if(a==='topic'){const k=el.dataset.k,v=+el.dataset.v;if(!ISSUE_TOPICS.some(x=>x[0]===k))return;sgApply(n=>{n.topics=Object.assign({},n.topics||{});if(v===1||v===-1)n.topics[k]=v;else delete n.topics[k];});return;}
  if(a==='theme'){setTheme(el.dataset.v);return;}
  if(a==='dissolve-ask'||a==='restart-ask'){S.confirmDissolve=a==='restart-ask'?'restart':'dissolve';S.dzType='';render();const i=document.getElementById('dz-type');if(i)i.focus({preventScroll:true});return;}
  if(a==='dissolve-cancel'){S.confirmDissolve=false;S.dzType='';render();return;}
  if(a==='dissolve-confirm'){if(!sgDzOk()){const i=document.getElementById('dz-type');if(i)i.focus();return;}S.dzType='';dissolve();return;}
  if(a==='restart-confirm'){if(!sgDzOk()){const i=document.getElementById('dz-type');if(i)i.focus();return;}S.dzType='';sgRestart();return;}
  if(a==='acct-delete'){const f=window.__edictum&&window.__edictum.openAccount;if(!(typeof f==='function'&&f('delete'))){const b=document.querySelector('.ed-acct-b');if(b)b.click();else toast('The account panel is not available right now. Reload the page and try again.');}return;}
  if(a==='del-post'){S.rmbAsk=S.rmbAsk===el.dataset.p?null:el.dataset.p;render();return;}
  if(a==='del-post-no'){S.rmbAsk=null;render();return;}
  if(a==='del-post-yes'){S.rmbAsk=null;removePost(el.dataset.a,el.dataset.p);render();return;}
  if(a==='visit-link'){const u=location.origin+location.pathname+'#visit/'+el.dataset.id;
    Promise.resolve(navigator.clipboard&&navigator.clipboard.writeText(u)).then(()=>toast(`The link is copied. Whoever opens it sees this nation: players of ${REGION} straight away, players of other regions on a read-only visit.`),()=>toast('Copy this link: '+u));return;}
  if(a==='reg-sort'){const k=el.dataset.k;S.regDir=(S.regSort||'pop')===k?-(S.regDir||-1):(k==='name'||k==='cat'||k==='al'?1:-1);S.regSort=k;render();const b=document.querySelector(`[data-act="reg-sort"][data-k="${k}"]`);if(b)b.focus({preventScroll:true});return;}
  if(a==='rmb-more'){S.rmbN=(S.rmbN||50)+50;render();return;}
  if(a==='hap-more'){S.hapN=(S.hapN||30)+30;render();return;}
  if(a==='map-zoom'||a==='map-fit'){const cv=document.querySelector('canvas.map-cv[data-map="'+el.dataset.k+'"]');if(!cv)return;const v=viewOf(el.dataset.k,cv);if(a==='map-fit')mapGlide(cv,{z:1,cx:MAP.W/2,cy:MAP.H/2});else mapGlide(cv,{z:clamp(v.z*(el.dataset.d==='1'?1.6:1/1.6),1,MAX_Z),cx:v.cx,cy:v.cy});return;}
  if(a==='map-me'){const T=territory(),i=T.byId[S.uid||'me'];if(i!==undefined){centerMain(T.list[i].cap,NEAR_Z);S.mapSel=null;S.mapCell=null;updateMapPanel();redrawMaps();}return;}
  if(a==='map-select'){const T=territory(),i=T.byId[el.dataset.id];if(i!==undefined){S.mapCell=null;S.mapSel=T.list[i].me?null:el.dataset.id;S.mapTarget=null;S.warMsg='';S.confirmWar=null;const v=S.mapViews.main;if(v){v.cx=MAP.cx[T.list[i].cap];v.cy=MAP.cy[T.list[i].cap];v.z=Math.max(v.z,6.4);}updateMapPanel();redrawMaps();}return;}
  if(a==='map-desel'){S.mapCell=null;S.mapSel=null;S.mapTarget=null;S.warMsg='';S.confirmWar=null;updateMapPanel();redrawMaps();return;}
  if(a==='attack'){attack();return;}
  if(a==='map-untarget'){S.mapTarget=null;S.warMsg='';updateMapPanel();redrawMaps();return;}
  if(a==='war-ask'){S.confirmWar=el.dataset.id;if(S.view==='map')updateMapPanel();else render();return;}
  if(a==='war-cancel'){S.confirmWar=null;if(S.view==='map')updateMapPanel();else render();return;}
  if(a==='war-declare'){declareWar(el.dataset.id);return;}
  if(a==='peace'){offerPeace(el.dataset.id,el.dataset.terms);return;}
  if(a==='peace-withdraw'){withdrawPeace(el.dataset.id);return;}
  if(a==='war-front'){warFront();return;}
  /* a target chosen in the war office: the map opens on it with the attack panel up */
  if(a==='wo-target'){const c=+el.dataset.c;if(!(c>=0))return;try{centerMain(c,NEAR_Z);}catch(e){}S.mapSel=null;S.mapCell=null;go('map');S.mapTarget=c;updateMapPanel();redrawMaps();return;}
  if(a==='war-pick'){const t=document.getElementById('war-pick');if(t&&t.value){const id=t.value;openMapAt(id);S.confirmWar=id;updateMapPanel();}return;}
  if(a==='al-invite'){inviteAlly(el.dataset.id,el.dataset.aid);return;}
  if(a==='al-invite-sel'){const t=document.getElementById('al-cand');if(t)inviteAlly(t.value);return;}
  if(a==='al-withdraw'){withdrawAlly(el.dataset.id);return;}
  if(a==='al-join'){joinAlliance(el.dataset.id);return;}
  if(a==='al-leave-ask'){S.confirmLeave=true;render();return;}
  if(a==='al-leave-cancel'){S.confirmLeave=false;render();return;}
  if(a==='al-leave'){leaveAlliance(el.dataset.aid);return;}
  if(a==='spy-go'){S.spyTarget=el.dataset.id;S.cvTg=el.dataset.id;S.cvK='w';S.ibTab='ops';S.spyShow=null;go('intel');return;}
  if(a==='notif'){openNotifs();return;}
  if(a==='st-open'){S.statsFor=el.dataset.id;S.statsTab=el.dataset.k&&STAT_TABS.some(t=>t[0]===el.dataset.k)?el.dataset.k:'overview';S.statsKeep=true;go('stats');return;}
  if(a==='st-tab'){S.statsTab=el.dataset.k;S.loreEdit=false;stTabKeep(S.statsTab);render();const t=document.querySelector('.st-tabs .stab.on')||document.querySelector('.st-groups .stab.on');if(t)t.focus();return;}
  if(a==='st-grp'){const g=stGroups().find(g=>g.k===el.dataset.g);if(!g)return;const k=g.tabs.some(t=>t[0]===S.statsTab)?S.statsTab:(g.tabs.find(t=>t[0]===STG.last[g.k])||g.tabs[0])[0];S.statsTab=k;S.loreEdit=false;stTabKeep(k);render();const t=document.querySelector('.st-groups .stab.on');if(t)t.focus();return;}
  if(a==='lore-edit'){S.loreEdit=true;S.loreDraft=Object.assign({},S.nation.lore||{});render();return;}
  if(a==='lore-cancel'){S.loreEdit=false;S.loreDraft=null;render();return;}
  if(a==='lore-suggest'){const k=el.dataset.k,A=almanac(findNation(myId())),cur=(S.loreDraft||{})[k]||'';S.loreDraft=Object.assign({},S.loreDraft||{},{[k]:(cur.trim()?cur.trim()+'\n\n':'')+loreDraft(S.nation,k,A)});render();const ta=document.getElementById('lore-'+k);if(ta)ta.focus();return;}
  if(a==='nt-go'){S.notifOpen=false;const peer=el.dataset.peer;if(peer)dmSetPeer(peer);go(el.dataset.v);if(peer&&markThreadRead(peer))render();return;}
  if(a==='lc-block'){claimBlock(false);return;}
  if(a==='lc-one'){claimBlock(true);return;}
  if(a==='lc-cancel'){S.mapClaim=null;updateMapPanel();redrawMaps();return;}
  if(a==='lc-auto'){claimAuto(false);return;}
  if(a==='lc-autotoggle'){const n=clone(S.nation);n.autoLand=!n.autoLand;commit(n);if(n.autoLand&&landCredits(S.nation)>0)claimAuto(false);else{updateMapPanel();redrawMaps();toast(n.autoLand?'New land credits will be spent automatically.':'You will choose where to spend new land credits.');}return;}
  if(a==='dm-open'){const id=el.dataset.id;if(OBS||!dmFind(id)&&!isOffice(id)&&!dmIsGroup(id)){dmOpen(id);return;}dmSetPeer(id);go('messages');if(markThreadRead(id))render();const ta=document.getElementById('dm-text');if(ta)ta.focus();return;}
  if(a==='dm-peer'){dmSetPeer(el.dataset.id);render();if(markThreadRead(el.dataset.id))render();return;}
  if(a==='dm-back'){dmSetPeer(null);render();return;}
  if(a==='cab-pick'){S.cabPick=S.cabPick===el.dataset.pf?null:el.dataset.pf;S.cabMsg='';render();return;}
  if(a==='cab-appoint'){appointFromPicker(el.dataset.pf,+el.dataset.j);return;}
  if(a==='g-focus'){setFocus(el.dataset.ev);return;}
  if(a==='g-cer'){gamesCeremony(+el.dataset.e);render();return;}
  if(a==='g-enter'){commit(clone(S.nation));render();toast('Your team is entered in '+edName(edOf(Date.now()))+'.');return;}
  if(a==='g-bid'){placeBid();return;}
  if(a==='ct-open'){S.cityOpen=S.cityOpen===el.dataset.id?null:el.dataset.id;S.cityMsg='';S.confirmDemo=null;render();return;}
  if(a==='ct-build'){startBuild(el.dataset.id,el.dataset.k);return;}
  if(a==='ct-cancel'){cancelBuild(el.dataset.id,el.dataset.k);return;}
  if(a==='ct-demo-ask'){S.confirmDemo=el.dataset.id+':'+el.dataset.k;render();return;}
  if(a==='ct-demo-no'){S.confirmDemo=null;render();return;}
  if(a==='ct-demolish'){demolish(el.dataset.id,el.dataset.k);return;}
  if(a==='ct-site-map'){const c=+el.dataset.c;if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;S.citySite=c;S.cityName=cityNameIdea(c);S.cityMsg='';centerMain(c,NEAR_Z);S.mapSel=null;S.mapCell=c;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.mapInspect=null;if(S.view==='map'){updateMapPanel();redrawMaps();}else go('map');return;}
  if(a==='ct-site'){S.citySite=+el.dataset.c;S.cityName=cityNameIdea(S.citySite);S.cityMsg='';render();return;}
  if(a==='ct-map'){const c=+el.dataset.c;centerMain(c,NEAR_Z+1.5);S.mapSel=null;S.mapTarget=null;S.mapCell=c;go('map');return;}
  if(a==='ct-goto'){S.cityOpen=el.dataset.id;go('cities');const card=document.getElementById('city-'+el.dataset.id);if(card)card.scrollIntoView({block:'start'});return;}
  if(a==='trade-go'){S.trade.w=el.dataset.id;let m='';try{m=hnFill(el.dataset.id);}catch(e2){m='';}TRV.want='floor';go('trade');if(m){S.tradeMsg=m;render();}return;}
  if(a==='tr-accept'){acceptDeal(el.dataset.id);return;}
  if(a==='tr-decline'){declineDeal(el.dataset.id);return;}
  if(a==='tr-cancel'){cancelDeal(el.dataset.id);return;}
  if(a==='tr-fill'){fillDeal(el.dataset.w,el.dataset.r,parseFloat(el.dataset.a)||1);return;}
  if(a==='tr-fair'){S.trade.ga=String(+el.dataset.v||S.trade.ga);const f=document.getElementById('tr-ga');if(f)f.value=S.trade.ga;const pv=document.getElementById('deal-preview');if(pv)pv.innerHTML=dealPreview();return;}
  if(a==='tr-counter'){const p=economy().pending.find(q=>q.id===el.dataset.id&&q.to===myId());if(!p)return;const len=p.e?p.e-p.t:0;Object.assign(S.trade,{w:p.from,gr:p.r[0],ga:String(p.r[1]),rr:p.g[0],ra:String(p.g[1]),end:String(len?TR_ENDS.filter(e=>e[0]).reduce((b,e)=>Math.abs(e[0]*TR_DAY-len)<Math.abs(b*TR_DAY-len)?e[0]:b,7):0),counter:p.id,touched:true,air:Math.max(p.r[1],p.g[1])>AIR_RULES.land&&!airFor(p.from).why?'1':''});S.tradeMsg='Change the amounts, then propose your counter-offer.';render();const f=document.getElementById('deal-form');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});return;}
  if(a==='tr-counter-x'){S.trade.counter='';render();return;}
  if(a==='tr-rent'){rentSlot();return;}
  if(a==='tr-fav'){trFavToggle(S.trade.w);return;}
  if(a==='tr-bs'){S.trade.bs=el.dataset.v||'';render();return;}
  if(a==='tr-more'){S.trade.tbN=(S.trade.tbN||20)+20;render();return;}
  if(a==='tr-nudge'){trNudge(el.dataset.id);return;}
  if(a==='tr-stale'){S.trade.stale=!S.trade.stale;render();return;}
  if(a==='tr-fav-id'){trFavToggle(el.dataset.id);return;}
  if(a==='found-suggest'){const c=suggestSpot(territory());if(c<0)S.mapMsg='No free land is left. Choose a spot on the map yourself.';else{S.draft.loc=locOf(c);S.mapMsg='';if(!S.mapViews)S.mapViews={};S.mapViews.found={z:4.5,cx:MAP.cx[c],cy:MAP.cy[c]};}updateFoundLoc();redrawMaps();return;}
  if(a==='map-suggest'){const c=suggestSpot(territory());if(c<0)S.mapMsg='No free land is left. Choose a spot on the map yourself.';else{S.mapPick=c;S.mapMsg='';centerMain(c,NEAR_Z);}updateMapPanel();redrawMaps();return;}
  if(a==='map-unpick'){S.mapPick=null;S.mapMsg='';updateMapPanel();redrawMaps();return;}
  if(a==='map-open'){openMapAt(el.dataset.id);return;}
  if(a==='settle'){settle();return;}
  if(a==='found-unpick'){S.draft.loc=null;S.mapMsg='';updateFoundLoc();redrawMaps();return;}
});
document.addEventListener('input',e=>{
  const el=e.target,b=el.dataset&&el.dataset.bind;if(!b)return;
  if(b.startsWith('tr.')){S.trade[b.slice(3)]=el.value;S.trade.touched=true;if(b==='tr.air'&&!el.value)for(const k of ['ga','ra'])if(+S.trade[k]>AIR_RULES.land)S.trade[k]=String(AIR_RULES.land);if(b==='tr.w'||b==='tr.air'){render();const f=b==='tr.air'&&document.querySelector('[data-bind="tr.air"]:checked');if(f)f.focus();return;}const pv=document.getElementById('deal-preview');if(pv)pv.innerHTML=dealPreview();return;}
  if(b==='alname'){S.alName=el.value;return;}
  if(b==='ctname'){S.cityName=el.value;return;}
  if(b==='stfor'){S.statsFor=el.value;S.loreEdit=false;render();return;}
  if(b.startsWith('lore.')){const k=b.slice(5);S.loreDraft=Object.assign({},S.loreDraft||{},{[k]:el.value});const c=document.getElementById('lore-n-'+k);if(c)c.textContent=el.value.length.toLocaleString('en-US')+' / 2,000';return;}
  if(b==='dm'){S.msgDraft=el.value;const c=document.getElementById('dm-count');if(c)c.textContent=el.value.length+' / '+fmt0(DM_MAX);return;}
  if(b==='dmnew'){dmSetPeer(el.value||null);render();if(S.msgPeer&&markThreadRead(S.msgPeer))render();const ta=document.getElementById('dm-text');if(ta)ta.focus();return;}
  if(b==='spyt'){S.spyTarget=el.value;S.spyShow=null;render();return;}
  if(b==='rmb'){S.rmbDraft=el.value;const c=document.getElementById('rmb-count');if(c)c.textContent=el.value.length+' / 400';return;}
  if(b==='rmbre'){RGN.reDraft=el.value;const c=document.getElementById('rmb-re-count');if(c)c.textContent=el.value.length+' / 400';return;}
  const [scope,field]=b.split('.');
  if(scope==='d'){
    S.draft[field]=el.value;
    if(field==='name'){S.foundErr='';S.draft.nmAuto=false;if(!S.draft.demonymTouched){S.draft.demonym=demonymOf(el.value);const dm=document.getElementById('d-demonym');if(dm)dm.value=S.draft.demonym;}}
    if(field==='demonym')S.draft.demonymTouched=true;
    if(field==='pretitle')S.draft.ptAuto=false;
    if(el.tagName==='SELECT')updatePreview();else updatePreviewSoon();
  }else if(scope==='s'&&S.settings){
    if(field==='ptsel'){if(el.value==='__custom'){S.settings.ptCustom=true;if(PRETITLES.includes(S.settings.pretitle)){S.settings.ptb=S.settings.pretitle;S.settings.pretitle='';}render();const c=document.getElementById('s-pretitle');if(c)c.focus();}else{S.settings.ptCustom=false;S.settings.pretitle=el.value;S.settings.ptb='';render();}return;}
    S.settings[field]=el.value;
    if(field==='about'){const c=document.getElementById('s-about-count');if(c)c.textContent=el.value.length+' / 280';}
    markDirty();
  }
});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.flagc)fgChange(e.target);});
document.addEventListener('submit',e=>{
  e.preventDefault();
  const id=e.target.id;
  if(id==='found-form')found();else if(id==='settings-form')saveSettings();else if(id==='rmb-form')postRmb();else if(id==='rmb-re-form')postRmb(true);else if(id==='al-form')foundAlliance();else if(id==='deal-form')proposeDeal();else if(id==='city-form')foundCity(S.citySite,S.cityName);else if(id==='dm-form')sendDm();else if(id==='lore-form'){const n=clone(S.nation),dr=S.loreDraft||{};n.lore={};for(const [k] of LORE){const v=String(dr[k]||'').trim().slice(0,2000);if(v)n.lore[k]=v;}commit(n);S.loreEdit=false;S.loreDraft=null;render();toast('Your factbook has been saved. Other players can read it on your Statistics page.');}else if(id==='mc-form')foundCity(S.mapCell,S.cityName);else if(id==='spy-form'){const t=document.getElementById('spy-target');if(t)sendSpy(t.value);}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.notifOpen){S.notifOpen=false;render();const b=document.querySelector('.bell');if(b)b.focus();}});
let rz=null;
window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(drawAllGuill,150);});
try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{drawAllGuill();redrawMaps();});}catch(e){}
new MutationObserver(()=>{drawAllGuill();redrawMaps();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
/* f once the page's typefaces are in. Always through this function, never document.fonts.ready at the script's own level
   (test/top-level-promises.test.mjs): when the browser has to make a new promise for it, Chrome notes which line of code
   asked, and compiled code comes without line numbers, so V8 reads the function around that line again to find them.
   Around a line at the script's own level that is the whole game, 10 MB: over a second on a phone, on about half of all
   returning visits (docs/load-speed.md, 26 December 2026). Around the line in here it is that one line. */
function fontsIn(f){const F=document.fonts;if(F&&F.ready)F.ready.then(f);}
fontsIn(()=>{drawAllGuill();redrawMaps();});
/* The typefaces the first page used, for the next load (2026-11-23). Beyond the two build.py preloads, a page's faces
   (the figures' IBM Plex Mono, the edicts' Cinzel, a passport's script) were asked for only when the page was first laid
   out, and the whole page was laid out again when they came: about a third of a second on a phone, every load. Noted
   here once the first page has settled (not later: a face only another page used would be fetched for nothing), and
   asked for by src/stub.js at the start of the next load, from the browser's cache. */
setTimeout(()=>{try{if(!S.nation||!document.fonts)return;const out=[];
  for(const f of document.fonts){if(f.status!=='loaded')continue;const fam=String(f.family).replace(/^["']|["']$/g,'').replace(/["\\]/g,'');if(!fam)continue;
    const d=`${f.style==='italic'?'italic ':''}${String(f.weight).split(' ')[0]} 16px "${fam}"`;if(!out.includes(d))out.push(d);}
  localStorage.setItem('edictum.fonts',JSON.stringify(out.slice(0,12)));}catch(e){}},6000);

/* automatic land: the tick ends here only when land was claimed (that commit draws the page). A nation with credits it
   cannot spend (boxed in, no harbour reach, or a full land record) carries on with the rest of the tick, and asks
   again after a minute, or sooner once its credits or claims change */
let autoLandMiss=null;
function autoLandTry(now){
  /* not a miss while the other nations' land is still loading (landWait): it tries again on the next tick */
  if(landWait()||!landSure(true))return false;
  const k=landCredits(S.nation)+'|'+(S.nation.claims||[]).length;
  if(autoLandMiss&&autoLandMiss.k===k&&now-autoLandMiss.t<60000)return false;
  if(claimAuto(true)){autoLandMiss=null;return true;}
  autoLandMiss={k,t:now};return false;
}
/* a player back after half a day or more: what the absence did is worked out at a save (the commit hooks of war weariness
   and of the days without new attacks), and waits for the server's map (landSure). The save is made as soon as that is in */
let returnAskAt=0;
function returnTick(now){
  const n=S.nation,at=+n.gck||+n.popAt||0;
  if(S.mode!=='world'||PV||n.npc||cellOf(n.loc)<0||!at||now-at<GRACE_AWAY||now-returnAskAt<60000||!landSure(true))return false;
  returnAskAt=now;commit(clone(n));render();return true;
}
function tick(){
  if(tabPassive||regBlocked())return;
  if(!S.nation)return;
  /* the stand-in of an observing tab has no clock of its own: only the region's maps move on */
  if(OBS){redrawMaps();return;}
  const now=Date.now(),v=syncInbox(S.nation,now);
  try{lcArrivalCheck(S.nation,now);}catch(e){}
  try{if(crsTick(now,v))return;}catch(e){}
  document.querySelectorAll('[data-live="crs"]').forEach(el=>{el.textContent=fmtDur(Math.max(0,+el.dataset.t-now));});
  if(pgPulse(now))return;
  if(v.inbox.length!==S.lastCount){if(!navSoft(v,now))render();return;}
  if(gamesPending(S.nation,now)&&gamesSure(now,true)){commit(clone(S.nation));render();return;}
  if(cellOf(S.nation.loc)>=0&&!Array.isArray(S.nation.claims)){commit(clone(S.nation));render();return;}
  if(milesReached(popNow(S.nation,now)).length>(S.nation.mileAck||0)){commit(clone(S.nation));render();return;}
  if(returnTick(now))return;
  if(S.nation.autoLand&&(S.view!=='map'||S.mpMode!=='plan'&&!S.mapClaim)&&landCredits(S.nation)>0&&autoLandTry(now))return;
  const navSig=navSigOf(S.nation,now);
  if(navSig!==S.navSig){S.navSig=navSig;if(S.view==='messages'&&S.msgPeer)markThreadRead(S.msgPeer);if(!navSoft(v,now))render();return;}
  refreshBell(now);expTick(now);
  document.querySelectorAll('[data-live="gclose"]').forEach(el=>{el.textContent=fmtWait(+el.dataset.t-now);});
  if(whPending(S.nation,now).length){commit(clone(S.nation));render();return;}
  if(S.nation.xuw&&S.nation.xuw.d<=now){commit(clone(S.nation));render();return;}
  const pc=pendingCompletions(S.nation,now);
  if(pc.length){const names=pc.map(({c,b})=>BUILDINGS[b.k].n+' in '+cityLabel(S.nation,c));commit(clone(S.nation));render();toast('Completed: '+list(names)+'.');return;}
  if(cxProtectDue(S.nation,now)){commit(clone(S.nation));render();return;}
  if(typeof bqDue==='function'&&bqDue(S.nation,now)){commit(clone(S.nation));render();return;}
  if(S.view==='cities'){
    const st=stockNow(S.nation,now);
    document.querySelectorAll('[data-live="stock"]').forEach(el=>{el.textContent=fmtStock(st[el.dataset.r]);});
    document.querySelectorAll('[data-live="stockbar"]').forEach(el=>{el.style.width=Math.min(100,st[el.dataset.r]/stockCap(S.nation)*100).toFixed(1)+'%';});
    document.querySelectorAll('[data-live="build"]').forEach(el=>{el.textContent=fmtDur(+el.dataset.d-now);});
    document.querySelectorAll('[data-live="buildbar"]').forEach(el=>{const a=+el.dataset.s,b=+el.dataset.d;el.style.width=clamp((now-a)/(b-a)*100,0,100).toFixed(1)+'%';});
  }
  document.querySelectorAll('[data-live="pop"]').forEach(el=>{el.textContent=fmtPop(popNow(S.nation,now));});
  const f=regMs(S.nation.freq*60000);
  document.querySelectorAll('[data-live="next"]').forEach(el=>{el.textContent=fmtDur(awayAdd(v,v.issueClock,f)-now);});
  if(S.view==='map'&&S.mpMode&&document.activeElement?.id!=='mp-net-kind'&&document.activeElement?.id!=='mp-net-from'&&document.activeElement?.id!=='mp-net-to')updateMapPanel();
  /* the maps follow the clock (computer nations growing, convoys, the sea, explorers, the time-zone clocks) once a
     minute, not on every tick: a map whose last full picture (cv._min) is from an earlier minute is drawn again. A
     full picture costs a phone about a fifth of a second, and a drag started meanwhile stuttered. Whatever a player
     or a save changes draws the maps at once, as before */
  const mk=Math.floor(now/60000);document.querySelectorAll('canvas.map-cv').forEach(cv=>{if(cv._min!==mk){cv._clk=1;schedule(cv);}});
}

/* ───────── the admin portal ─────────
   For players with the admin claim (tools/admin/set-admin.mjs): live counts of players, per region and
   overall, the largest nations, and a way back to the game. Everything here is public data counted on
   demand (one cheap count per figure), loaded when the page opens and at most once a minute after. */
const ADM={at:0,busy:false,err:'',d:null,act:'',ask:null};
const ADM_PAGES=['admin','admin-regions','admin-reports','admin-hidden','admin-bans'];
const ADM_EXTRA=['admin-players','admin-online','admin-alliances','admin-health','admin-audit'];
const ADM_VIEWS=ADM_PAGES.concat('admin-help','admin-inbox','admin-sus','admin-edicts','admin-stats','admin-shop','admin-triage','admin-balance','admin-ambnotes',ADM_EXTRA);
const REPORT_WHY={name:'Offensive name, motto or flag',content:'Offensive content',harassment:'Harassment or bullying',spam:'Spam or advertising',cheating:'Cheating',other:'Something else'};
/* what a moderator decided about this player: a hidden nation's owner is told once per visit (the nation
   stays theirs to play); a removed nation leaves this browser too */
let modTold=false;
function modNotice(){
  const due=!!renDue();if(due!==REN.on){REN.on=due;quietRender();}
  const m=S.mod&&S.mod[S.uid];if(OBS||!m||!S.nation)return;
  if(m.removed&&(S.nation.founded||0)<m.removed&&!modMoved(m,S.nation)){modRemoved(m);return;}
  if(due&&!renDue().clash){renNotice(m);return;}
  if(!m.hidden||modTold)return;modTold=true;
  toast(`A moderator has hidden ${S.nation.name} from other players${m.note?': '+m.note:''}. If you think this is a mistake, create a support ticket on the Help page or write to ${CONTACT}.`);
}
/* a nation founded with the ticket the mark speaks of (m.rp, a move into or out of the roleplay region) is the new one,
   whatever this device's clock says */
const modMoved=(m,n)=>!!(m.rp&&n.rp&&n.rp.k===m.rp);
function modRemoved(m){
  const nm=S.nation?S.nation.name:'Your nation';
  S.nation=null;saveLocal(null);S.view='nation';S.draft=newDraft();
  /* gone because it moves: the founding page in the other region takes over (rpmResume, 2027-01-13-roleplay-move.js) */
  if(m.rp){S.rpw=m.rp;render();return;}
  setTimeout(()=>toastFirst(`A moderator removed ${nm}${m.note?': '+m.note:''}. ${S.banned?'This account is banned from Edictum.':'You can found a new nation.'} If you think this is a mistake, create a support ticket on the Help page or write to ${CONTACT}.`),0);
  render();
}
let banTold=false;
function banNotice(){if(banTold)return;banTold=true;setTimeout(()=>toast(`This account is banned from Edictum${S.banned&&S.banned.note?': '+S.banned.note:''}. If you think this is a mistake, create a support ticket on the Help page or write to ${CONTACT}.`),0);}
const CONTACT='support@edictumgame.com';
/* The Edictum Discord server (27 Nov 2026): a small pill under the region chat's buttons (rgcDock), a button in the
   Help page's Support box (supportBox) and one in every section's "Still stuck?" panel (helpStuckHTML). Each opens
   the invite in a new tab. The mark is Discord's own, in its blue-violet (.dc-ic); the words keep the game's colours. */
const DISCORD_URL='https://discord.gg/2ganeH3jTx';
const discordIc=s=>`<svg class="dc-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/></svg>`;
const dcBtn=(t,small)=>`<a class="btn ghost${small?' small-btn':''} dc-btn" href="${DISCORD_URL}" target="_blank" rel="noopener noreferrer">${discordIc(small?15:18)}${t} ↗</a>`;
const DC_SUP_HINT='<p class="hint sup-dc">Players and the game’s team talk on the Edictum Discord too. It opens in a new tab.</p>';
for(const [k,v] of Object.entries({'Join our Discord ↗':'Rejoindre notre Discord ↗','Ask on Discord ↗':'Demander sur Discord ↗',
  'Join the Edictum Discord (opens in a new tab)':'Rejoindre le Discord d’Edictum (s’ouvre dans un nouvel onglet)',
  'Players and the game’s team talk on the Edictum Discord too. It opens in a new tab.':'Les joueurs et l’équipe du jeu discutent aussi sur le Discord d’Edictum. Il s’ouvre dans un nouvel onglet.'}))if(!(k in FR_UI))FR_UI[k]=v;
/* A moderator's forced rename (functions/admin.js, 'rename'): the nation is hidden from the other players until it
   is saved under a new name. A card at the top of every page asks for one; once the save is in, functions/civic.js
   ('renamed') checks the saved name and shows the nation again. A new name saved but not yet confirmed (the tab
   closed, the connection dropped) is confirmed on the next visit. */
const REN={on:false,val:'',err:'',busy:false,told:0,asked:0};
const nameFold=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim().toLowerCase();
/* a name already used by another nation in the region, sleepers and computer-run nations included (folded, so case and
   accents do not matter) */
function npcNamesOf(reg){
  if(reg===REG.id)return NPC_NATIONS.map(x=>x.name);if(reg==='meridian')return NPCS_MER.map(x=>x.name);
  const R=REG_BY_ID[reg];return R?regNpcNames(R):[];
}
function nameTaken(v,reg){
  const f=nameFold(v),own=k=>k!==S.uid;
  if(npcNamesOf(reg).some(x=>nameFold(x)===f))return true;
  for(const src of [S.worldAll,DORM.all,S.world,DORM.w])if(src)for(const k of Object.keys(src)){const x=src[k];if(x&&own(k)&&(x.reg||reg)===reg&&nameFold(x.name)===f)return true;}
  return false;
}
function renDue(){const m=S.mod&&S.uid?S.mod[S.uid]:null;if(m&&m.hidden&&m.rename&&S.nation&&S.db&&S.mode==='world')return m;
  const c=S.nameClash;return c&&S.nation&&S.db&&S.mode==='world'&&nameFold(S.nation.name)===nameFold(c.name)?c:null;}
/* a save the server refused because another nation in the region has the name (it chose it first, or the game had not
   heard of it yet): the moderator's rename card, with its own words, until a new name is saved */
function nameClash(msg){
  const name=S.nation&&S.nation.name;if(!name)return;
  if(!S.nameClash||nameFold(S.nameClash.name)!==nameFold(name)){S.nameClash={name,clash:1,t:Date.now()};
    toast(msg||'Another nation in your region already has this name. Choose another.');}
  REN.err='';render();
}
function renNotice(m){
  if(REN.told!==m.t){REN.told=m.t;toast(`A moderator asked you to rename ${S.nation.name}. It is hidden from other players until you choose a new name.`);}
  if(nameFold(S.nation.name)!==nameFold(m.name)&&REN.asked!==m.t){REN.asked=m.t;renFinish();}
}
function renCard(){
  const m=renDue();if(!m||ADM_VIEWS.includes(S.view))return '';
  return `<section class="ren-due" aria-labelledby="ren-h"><p class="notice-k">${m.clash?'Your nation’s name':'Moderation'}</p><h2 id="ren-h">Choose a new name for your nation</h2>
    ${m.clash?`<p>Another nation in ${esc((REG_BY_ID[S.nation.reg]||REG).name)} already has the name ${esc(m.name)}, so your latest changes could not reach the region. They are kept in this browser, and saved as soon as your nation has a name of its own.</p>`:`<p>A moderator asked you to rename ${esc(S.nation.name)}${m.note?`: <i>${esc(m.note)}</i>${/[.!?]$/.test(m.note)?'':'.'}`:'.'} Until you do, your nation is hidden from other players: it is missing from their maps, regions and boards. You can keep playing meanwhile.</p>`}
    <form id="ren-form" novalidate><div class="field"><label for="ren-name">New name</label><div class="name-row"><input class="input" id="ren-name" maxlength="40" value="${esc(REN.val)}" autocomplete="off"${REN.busy?' disabled':''}><button class="btn" type="submit"${REN.busy?' disabled':''}>${REN.busy?'Saving…':'Rename'}</button></div></div>${REN.err?`<p class="err" role="alert">${esc(REN.err)}</p>`:''}</form>
    ${m.clash?'':`<p class="hint">If you think this is a mistake, create a support ticket on the Help page or write to ${CONTACT}.</p>`}</section>`;
}
function renSubmit(raw){
  const m=renDue();if(!m||REN.busy)return;
  const v=String(raw||'').replace(/\s+/g,' ').trim().slice(0,40),fail=t=>{REN.err=t;render();const i=document.getElementById('ren-name');if(i)i.focus();};
  REN.val=v;
  if(v.length<2)return fail('Give your nation a name of at least two characters.');
  if(nameFold(v)===nameFold(m.name))return fail(m.clash?`Choose a name other than ${m.name}.`:'Choose a name other than the one the moderator asked you to change.');
  if(nameTaken(v,S.nation.reg||'meridian'))return fail('Another nation in your region already has this name. Choose another.');
  if(v!==S.nation.name){const n=clone(S.nation);n.name=v;commit(n);}
  renFinish(!!m.clash);
}
async function renFinish(clash){
  if(REN.busy)return;REN.busy=true;REN.err='';render();
  let ok=false;
  /* a name the server refused: done once a save under the new name lands (refused again, nameClash asks once more) */
  if(clash){try{await flushNow();ok=!saveFailed&&!remoteDirty;}catch(e){}
    REN.busy=false;
    if(ok){REN.val='';S.nameClash=null;REN.on=false;toast(`Your nation is now called ${S.nation.name}, and it is saved to the region again.`);}
    else if(!renDue())REN.err='Your new name is kept in this browser, but the region has not confirmed it yet. Check your connection and press Rename again.';
    render();return;}
  for(let i=0;i<3&&!ok;i++){
    try{if(i)await sleep(1500);await flushNow();const api=await window.claude.use('civic'),r=api&&await api.request({op:'renamed'});ok=!!(r&&r.ok);}catch(e){}
  }
  REN.busy=false;
  if(ok){REN.val='';if(S.mod)delete S.mod[S.uid];REN.on=false;toast(`Your nation is now called ${S.nation.name}, and other players can see it again.`);}
  else REN.err='Your new name is saved in this browser, but the region has not confirmed it yet. Check your connection and press Rename again.';
  render();
}
document.addEventListener('submit',e=>{if(e.target.id!=='ren-form')return;e.preventDefault();const i=document.getElementById('ren-name');renSubmit(i?i.value:REN.val);});
document.addEventListener('input',e=>{if(e.target.id==='ren-name')REN.val=e.target.value;});
/*@lazy staff*/
/* the Overview's last figures, kept on this device so the page opens on them: counts alone, never a report, a ban or a
   nation's name */
const ADM_KEPT='edictum.adm.figures',ADM_FIGS=['all','active','week','today','live','space','help'];
function admKept(){
  try{const k=JSON.parse(localStorage.getItem(ADM_KEPT)||'null'),n=v=>Number.isFinite(v)?v:null;if(!k||!(k.at>0)||k.at>Date.now())return null;
    const d={at:k.at,regs:REGIONS.map(R=>{const r=(k.regs||{})[R.id]||[];return {R,active:n(r[0]),today:n(r[1]),posts:n(r[2])};})};
    for(const f of ADM_FIGS)d[f]=n(k[f]);return d;}catch(e){return null;}
}
function admKeep(d){
  try{const k={at:Date.now(),regs:Object.fromEntries(d.regs.map(r=>[r.R.id,[r.active,r.today,r.posts]]))};for(const f of ADM_FIGS)k[f]=d[f];
    localStorage.setItem(ADM_KEPT,JSON.stringify(k));}catch(e){}
}
/* the two figures the portal's menu shows: the reports, and the help queries to answer (the open tickets, less those waiting
   for the player: functions/support.js keeps w only on open ones) */
const admGetHelp=()=>{const c=w=>S.db.count('support',w).catch(()=>null);
  return Promise.all([c([['st','==','open']]),c([['w','==','p']])]).then(([open,waiting])=>open==null?null:Math.max(0,open-(waiting||0)));};
/* an ambassador reads their own region's reports through the console (functions/admin.js, ambReports, 18 Dec 2026) */
const admGetReports=()=>portalRole()==='amb'?adminRequest({op:'ambReports'}).then(d=>d.reports,()=>null)
  :S.db.collection('reports').orderBy('t','desc').limit(100).get().then(qs=>qs.docs.map(d=>{const x=d.data()||{};return Object.assign({},x,{id:d.id,t:x.t&&typeof x.t.toMillis==='function'?x.t.toMillis():Number(x.t)||0});}),()=>null);
const admPut=o=>{ADM.d=Object.assign({regs:REGIONS.map(R=>({R,active:null,today:null,posts:null}))},ADM.d,o);};
const admGetBans=()=>S.db.collection('bans').orderBy('t','desc').limit(200).get().then(qs=>qs.docs.map(d=>Object.assign({id:d.id},d.data())),()=>null);
/* The reports, say, may be asked for again while an earlier question is still out. Each question takes a number, and an
   answer is let go when a later question's is on the page already. True: it was put there. */
const admTake=k=>{const n=ADM.n=(ADM.n||0)+1,got=ADM.got=ADM.got||{};return v=>{if(n<(got[k]||0))return false;got[k]=n;admPut({[k]:v});return true;};};
/* The pages that show a report or a ban are drawn again; any other keeps what is being written there, and only its menu's
   figures change (admNavCounts). */
const ADM_SHOWS=ADM_PAGES.concat('admin-triage','admin-bugs'),admShowNew=()=>{if(ADM_SHOWS.includes(S.view))render();else admNavCounts();};
const ADM_GET={help:admGetHelp,reports:admGetReports,bans:admGetBans};
const admAsk=(...ks)=>{admOpenKept();for(const k of ks){const take=admTake(k);ADM_GET[k]().then(v=>{if(take(v))admShowNew();});}};
const admOpenKept=()=>{if(!ADM.d){const k=admKept();if(k){ADM.d=k;ADM.at=k.at;}}};
/* entering the portal on another page than the Overview asks for those two alone (26 December 2026: it sent all the
   Overview's counts, which the page that opened had to share the connection with). They are drawn when they come: by then
   the page may be Reports, which was drawn with the last visit's list if a full load was under a minute old */
function admMenuLoad(){
  if(!S.db||typeof S.db.count!=='function')return;
  admAsk('help','reports');
}
/* bans come with a full load alone: without them the figures are the kept ones or the menu's two, whatever their time */
function admLoad(force){
  if(!S.db||typeof S.db.count!=='function')return;
  /* a ticket closed or a player banned while the figures are still coming in: what was asked before that does not know it */
  if(ADM.busy){if(force)admAsk('help','reports','bans');return;}
  if(!force&&ADM.d&&'bans' in ADM.d&&Date.now()-ADM.at<6e4)return;
  ADM.busy=true;ADM.err='';
  /* Every figure goes on the page as it comes in (26 December 2026: the page sends some 120 requests, and showed nothing
     until the slowest of them had answered). Until then it shows the last ones this device saw (admKept), or – for one it
     never had. reports and bans are undefined until they have been asked for, null when they could not be read. */
  admOpenKept();
  const now=Date.now(),c=(p,w)=>S.db.count(p,w||[]).catch(()=>null),since=t=>[['t','>',now-t]];
  /* the first ones at once, then at most three times a second: drawing the page takes time from the answers still to come */
  let drawing=0,wait=50;
  const draw=()=>{if(!drawing)drawing=setTimeout(()=>{drawing=0;wait=350;if(ADM.busy&&ADM_PAGES.includes(S.view))render();},wait);};
  const put=o=>{admPut(o);draw();};
  /* one that never answers counts as failed after 25 seconds: it would leave the page refreshing, and Refresh dead, for good */
  const inTime=(p,v)=>Promise.race([p,new Promise(ok=>setTimeout(()=>ok(v),25e3))]),fig=(k,p)=>{const take=admTake(k);return inTime(p,null).then(v=>{if(take(v))draw();});};
  Promise.all([
    fig('all',c('summaries')),fig('week',c('summaries',since(7*DAY))),fig('today',c('summaries',since(DAY))),fig('live',c('summaries',since(15*60000))),fig('space',c('space')),
    fig('help',admGetHelp()),fig('reports',admGetReports()),
    fig('bans',admGetBans()),
    fig('top',S.db.collection('summaries').orderBy('pop','desc').limit(10).get().then(qs=>qs.docs.map(d=>Object.assign({id:d.id},d.data())),()=>null)),
    /* active: the regions' counts, which count a holiday as activity; the plain count when one of them failed */
    Promise.all([inTime(c('summaries',since(DORM_MS)),null),Promise.all(REGIONS.map(R=>Promise.all([sumActive(R.id,now-DORM_MS),c('summaries',[['reg','==',R.id],['t','>',now-DAY]]),c('boards/'+R.id+'/posts')].map(p=>inTime(p,null)))))])
      .then(([active,regs])=>put({active:regs.every(r=>r[0]!=null)?regs.reduce((t,r)=>t+r[0],0):active,regs:REGIONS.map((R,i)=>({R,active:regs[i][0],today:regs[i][1],posts:regs[i][2]}))}))
  ]).then(()=>{
    if(ADM.d.all==null&&ADM.d.active==null)ADM.err='The figures could not be loaded. Try again in a moment.';
    else admKeep(ADM.d);
    ADM.at=Date.now();ADM.busy=false;if(ADM_PAGES.includes(S.view))render();
  },()=>{ADM.busy=false;ADM.err='The figures could not be loaded. Try again in a moment.';if(ADM_PAGES.includes(S.view))render();});
}
/*@lazy-view*/
function adminView(v='admin'){
  /* Count afresh on entering the portal; category changes share the one-minute cache. */
  admLoad(!ADM.seen);ADM.seen=Date.now();
  const d=ADM.d,n=v=>v==null?'–':Number(v).toLocaleString('en-GB');
  const regs=d?d.regs.slice().sort((a,b)=>(b.active||0)-(a.active||0)||(a.R.name<b.R.name?-1:1)):[];
  const fill=r=>{const f=Math.min(1,(r.active||0)/regCap(r.R.id));return `<div class="adm-bar${f>=0.9?' hi':''}" role="img" aria-label="${Math.round(f*100)}% full"><i style="width:${(f*100).toFixed(1)}%"></i></div>`;};
  const title={'admin':'The state of the world','admin-regions':'Regions','admin-reports':'Reports','admin-hidden':'Hidden nations','admin-bans':'Banned players'}[v];
  return admShell(v,`
    <p class="eyebrow">Admin portal</p><h1 class="display">${title}</h1>
    <p class="lede">Counted live from the database when this page opens.</p>
    ${ADM.err?`<p class="err">${esc(ADM.err)}</p>`:''}
    ${!d?`<p class="hint">${ADM.busy||!ADM.err?'Counting the players…':''}</p>`:`
    ${v==='admin'?aoCards(d):''}
    ${v==='admin'||v==='admin-reports'?admReports(d.reports):''}
    ${v==='admin'||v==='admin-hidden'?admHidden():''}
    ${v==='admin'||v==='admin-bans'?admBanned(d.bans):''}
    ${v==='admin-regions'?admFrontPage():''}
    ${v==='admin'||v==='admin-regions'?`<h2 class="h2">${v==='admin-regions'?'Regional capacity':'Regions'}</h2>
    <p class="hint">${REGIONS.length} regions, each with room for ${REGION_CAP} active nations (Terra: ${regCap('terra')}). Newcomers go to the fullest region with room.</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Region</th><th class="num">Players</th><th class="num">Active today</th><th>Room</th><th class="num">Board posts</th><th>Availability</th><th>Region control</th></tr></thead><tbody>
      ${regs.map(r=>`<tr><td>${esc(r.R.name)}</td><td class="num">${n(r.active)}</td><td class="num">${n(r.today)}</td><td>${fill(r)}</td><td class="num">${n(r.posts)}</td><td>${admLab({enabled:'ok',coming_soon:'on'}[regMode(r.R.id)]||'warn',regLabel(r.R.id))}</td><td>${adminRegionControl(r.R.id)}${obsRegionBtn(r.R.id)}</td></tr>`).join('')}
    </tbody></table></div>`:''}
    ${v==='admin'?`<h2 class="h2">Largest nations</h2>
    ${d.top&&d.top.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="num">#</th><th>Nation</th><th>Region</th><th class="num">Population</th><th>Last active</th></tr></thead><tbody>
      ${d.top.map((x,i)=>`<tr><td class="num">${i+1}</td><td>${esc(String(x.name||'').slice(0,40))}</td><td>${esc(regName(x.reg))}</td><td class="num">${fmtPop(Number(x.pop)||0)}</td><td>${x.t?esc(rel(Number(x.t))):'–'}</td></tr>`).join('')}
    </tbody></table></div>`:'<p class="hint">No nations yet.</p>'}
    <p class="hint" style="margin-top:22px">How many players are guests and how many linked a sign-in, how they come back and what they use: <button type="button" class="linkish" data-act="adm-tab" data-v="admin-stats">see Statistics</button>.</p>`:''}`}
  `);
}
/* What a reported thing is called, for the chip above a ticket and the words in its confirmation */
const admRepKind=r=>{const p=r.post||'';return r.kind!=='post'?(r.kind==='letter'?'Letter':'Nation')
  :/^news:/.test(p)?'News comment':/^cb:/.test(p)?'Community Board':/^ad:/.test(p)?'Classified ad':/^flk:/.test(p)?'Flock peep':/^rc:world:/.test(p)?'World chat':/^rc:fr:/.test(p)?'French chat':/^rc:es:/.test(p)?'Spanish chat':/^rc:pp:/.test(p)?'Par Pari chat':/^rc:amb:/.test(p)?'Ambassadors’ chat':/^rc:wac:/.test(p)?'Council chat':/^rc:/.test(p)?'Region chat':'Post';};
const admRepThing=r=>{const p=r.post||'';return /^news:/.test(p)?'news comment':/^cb:/.test(p)?'Community Board message':/^ad:/.test(p)?'classified advertisement':/^flk:/.test(p)?'Flock peep':/^rc:world:/.test(p)?'world chat line':/^rc:fr:/.test(p)?'French chat line':/^rc:es:/.test(p)?'Spanish chat line':/^rc:pp:/.test(p)?'Par Pari chat line':/^rc:/.test(p)?'region chat line':'post';};
/* The report queue, one case per nation. Several players reporting the same nation is one decision, not five, so the
   tickets about it stand together and the nation's actions are taken once; closing the case closes all of them. The
   keys below work the open case (admKeys), and every action still asks first — one stray click used to remove a post
   or hide a nation at once. */
function admReports(list){
  if(list===undefined)return `<h2 class="h2">Report queue</h2>${admSkel(3)}`;/* still being read */
  const n=list?list.length:0,now=Date.now();admRepFlags(list);
  const groups=[],by=new Map();
  for(const r of list||[]){const k=r.target||r.id;let g=by.get(k);if(!g){g={target:k,name:r.name,reg:r.reg,rows:[],old:0};by.set(k,g);groups.push(g);}
    g.rows.push(r);g.old=Math.max(g.old,now-(r.t||now));if(!g.name&&r.name)g.name=r.name;}
  if(ADMR.pick>=groups.length)ADMR.pick=Math.max(0,groups.length-1);
  const ask=(g,r)=>{const q=ADM.ask;if(!q||q.id!==r.id)return '';const nm=`<b>${esc(g.name||'this nation')}</b>`,what=admRepThing(r);
    const more=g.rows.length>1?` Its other ${g.rows.length-1} ${g.rows.length===2?'ticket':'tickets'} stay open.`:'';
    const t={'adm-ban':[`Ban the player of ${nm}? Their nation and posts are deleted and the account can no longer play. A guest can come back by clearing their browser; a linked account cannot.`,'Yes, ban'],
      'adm-remove':[`Remove ${nm} for good? The nation and its posts are deleted; the player may found a new one.`,'Yes, remove'],
      'adm-delpost':[`Remove this ${what} by ${nm}? It is deleted for everyone, and this ticket is closed.${more}`,'Yes, remove the '+what.split(' ').pop()],
      'adm-hide':[`Hide ${nm} from the other players? Its player still plays it and is told why. You can show it again under Hidden nations. This ticket is closed.${more}`,'Yes, hide it'],
      'adm-rename':[`Ask the player of ${nm} for a new name? The nation is hidden from the other players until they choose one. This ticket is closed.${more}`,'Yes, ask for a new name']}[q.a];
    if(!t)return '';
    /* what the action would take with it, the words the player is told, and, for a ban, how long it lasts */
    return `<div class="adm-ask"><p>${t[0]}</p>${admImpactBox(g.target,q.a)}${admWhyBox(q.a,admReportWhy(r))}
      <div class="row"><button class="btn danger small" data-act="${q.a}-yes" data-id="${esc(r.id)}">${t[1]}</button><button class="btn ghost small" data-act="adm-ask-no">Cancel</button></div></div>`;};
  const ticket=(g,r)=>`<div class="adm-rep-t"><p class="adm-rep-h"><span class="chip">${admRepKind(r)}</span> ${esc(REPORT_WHY[r.reason]||r.reason)} · ${esc(rel(r.t))}</p>
    ${admRepDraw(r,g.name)}${r.note?`<p class="hint">The reporter adds: “${esc(r.note)}”</p>`:''}
    <div class="row">${portalRole()==='amb'?`<button class="btn small" data-act="amb-pass-for" data-k="report" data-id="${esc(r.target||'')}" data-rep="${esc(r.id)}" data-x="${esc('About a report ('+(REPORT_WHY[r.reason]||r.reason)+'): ')}">Pass to a moderator…</button>`:r.kind==='post'&&r.post?`<button class="btn small" data-act="adm-delpost" data-id="${esc(r.id)}">${/^flk:/.test(r.post||'')?'Remove the peep':/^rc:/.test(r.post||'')?'Remove the line':'Remove the post'}</button>`:''}${portalRole()==='amb'?'':`<button class="btn ghost small" data-act="adm-close" data-id="${esc(r.id)}">Close ticket</button>`}</div>${ask(g,r)}</div>`;
  const caseOf=(g,i)=>{const hid=!!(S.mod&&S.mod[g.target]&&S.mod[g.target].hidden),first=g.rows[0],only=g.rows.length===1;
    return `<li class="adm-rep${i===ADMR.pick?' cur':''}${g.old>DAY?' old':''}" data-adm-case="${esc(g.target)}">
      <p class="adm-rep-h"><b>${esc(g.name||'A nation')}</b> · ${esc(regName(g.reg))} <span class="adm-tri-age">${only?esc(rel(first.t)):`${g.rows.length} tickets · oldest ${esc(rel(now-g.old))}`}</span></p>
      ${g.rows.map(r=>ticket(g,r)).join('')}
      <div class="row">${(portalRole()!=='admin')?'':`${hid?`<span class="hint">${S.mod[g.target].rename?'Hidden until its player chooses a new name.':'Hidden from other players.'}</span>`:`<button class="btn ghost small" data-act="adm-hide" data-id="${esc(first.id)}">Hide the nation</button>${first.kind==='post'||first.kind==='letter'?'':`<button class="btn ghost small" data-act="adm-rename" data-id="${esc(first.id)}">Ask for a new name</button>`}`}<button class="btn ghost small" data-act="adm-remove" data-id="${esc(first.id)}">Remove the nation</button><button class="btn ghost small adm-danger" data-act="adm-ban" data-id="${esc(first.id)}">Ban the player</button>`}
        ${only||portalRole()!=='admin'?'':`<button class="btn ghost small" data-act="adm-close-all" data-id="${esc(g.target)}">Close all ${g.rows.length}</button>`}<button class="btn ghost small" data-act="admin-inspect" data-id="${esc(g.target)}">Inspect player</button></div></li>`;};
  return `<h2 class="h2">Report queue${n?` <span class="chip">${n}</span>`:''}</h2>
    ${ADM.act?`<p class="hint">${esc(ADM.act)}</p>`:''}
    ${list==null?'<p class="err">The reports could not be loaded.</p>':!n?'<p class="hint" data-none="tray">No open reports. When a player reports a post or a nation, a ticket appears here. Support tickets are under Help queries.</p>':
    `${groups.length<n?`<p class="hint">${n} tickets about ${groups.length} ${groups.length===1?'nation':'nations'}.</p>`:''}${admKeysHint()}
     <ul class="adm-reps">${groups.map(caseOf).join('')}</ul>`}`;
}
function admHidden(){
  const ids=Object.keys(S.mod||{}).filter(id=>S.mod[id].hidden);
  return `<h2 class="h2">Hidden nations</h2>${!ids.length?(S.view==='admin'?'<p class="hint">None. ':'<p class="hint" data-none="glass">No nation is hidden. ')+'A hidden nation disappears from other players’ maps, regions and boards; its owner can still play it and is told why.</p>':
    `<ul class="adm-reps">${ids.map(id=>{const m=S.mod[id];return `<li class="adm-rep"><p class="adm-rep-h"><b>${esc(m.name||id)}</b>${m.t?` · hidden ${esc(rel(m.t))}`:''}${m.rename?' · until its player chooses a new name':''}</p>${m.note?`<p class="hint">${esc(m.note)}</p>`:''}<div class="row"><button class="btn ghost small" data-act="adm-unhide" data-id="${esc(id)}">Unhide</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(id)}">Inspect player</button></div></li>`;}).join('')}</ul>`}`;
}
function admBanned(list){
  return `<h2 class="h2">Banned players</h2>${list===undefined?admSkel(3):list==null?'<p class="err">The bans could not be loaded.</p>':!list.length?(S.view==='admin'?'<p class="hint">None. ':'<p class="hint" data-none="shield">Nobody is banned. ')+'A banned account cannot save a nation, post or report; it is told why.</p>':
    `<ul class="adm-reps">${list.map(b=>`<li class="adm-rep"><p class="adm-rep-h"><b>${esc(b.name||'A player')}</b> · player ID <code>${esc(b.id)}</code>${b.t?` · banned ${esc(rel(Number(b.t)))}`:''}</p>${b.note?`<p class="hint">${esc(b.note)}</p>`:''}<div class="row"><button class="btn ghost small" data-act="adm-unban" data-id="${esc(b.id)}">Unban</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(b.id)}">Inspect player</button></div></li>`).join('')}</ul>`}`;
}
/* removing a nation: its posts everywhere, its records, and word to its owner's browser (mod/<uid>.removed) */
async function admRemove(uid,note,name,ban,days){
  await adminRequest({op:'moderate',action:ban?'ban':'remove',target:uid,reason:note,name,...(ban&&days?{days}:{})});
}
async function admAct(a,id){
  const r=ADM.d&&ADM.d.reports&&ADM.d.reports.find(x=>x.id===id);
  /* what the ticket says, unless the admin wrote or picked something else in the box */
  const why=(ADMR.why.trim()||admReportWhy(r)),days=ADMR.days;
  ADM.ask=null;
  try{
    if((a==='adm-delpost'||a==='adm-hide'||a==='adm-rename')&&r){ADM.ask={a,id};ADM.act='';render();return;}
    else if(a==='adm-delpost-yes'&&r){await adminRequest({op:'moderate',action:'delete_post',target:r.post,reg:r.reg,report:id,reason:why});ADM.act='The post was removed and the ticket closed.';}
    else if(a==='adm-hide-yes'&&r){await adminRequest({op:'moderate',action:'hide',target:r.target,report:id,reason:why,name:r.name});ADM.act=`${r.name||'The nation'} is hidden from other players and the ticket closed.`;}
    else if(a==='adm-rename-yes'&&r){await adminRequest({op:'moderate',action:'rename',target:r.target,report:id,reason:why,name:r.name});ADM.act=`${r.name||'The nation'} is hidden until its player chooses a new name, and the ticket closed.`;}
    else if((a==='adm-remove'||a==='adm-ban')&&r){ADM.ask={a,id};ADM.act='';render();return;}
    else if((a==='adm-remove-yes'||a==='adm-ban-yes')&&r){const ban=a==='adm-ban-yes';await admRemove(r.target,why,String(r.name||'').slice(0,80),ban,days);ADM.act=ban?`The player of ${r.name||'that nation'} is banned${admDaysWord(days)}, the nation removed and its tickets closed.`:`${r.name||'The nation'} was removed and its tickets closed.`;}
    else if(a==='adm-close'&&r){await adminRequest({op:'moderate',action:'close_report',target:id,reason:'Closed moderation report'});ADM.act='The ticket was closed.';}
    else if(a==='adm-unhide'){await adminRequest({op:'moderate',action:'unhide',target:id,reason:'Restored nation visibility'});ADM.act='The nation is visible again.';}
    else if(a==='adm-unban'){await adminRequest({op:'moderate',action:'unban',target:id,reason:'Lifted account ban'});ADM.act='The player is no longer banned.';}
  }catch(e){ADM.act='That did not work: '+((e&&e.code)||'unknown error')+'.';}
  admLoad(true);render();
}
/* ── Suspicious nations: what every game sets aside, for this region as it is and for the others on request ── */
const ADMS={scan:null,at:0,n:0,busy:false,err:'',act:'',ask:null};
/* the land check. Credits follow today's population (its budget and milestones), so a nation whose population falls keeps
   claims its credits no longer cover, which the game allows (landDeficitNote). Only claims beyond what it earned at its
   peak population are something the game could not have produced. The peak is held to the bound auditNation sets for a
   population of the nation's age, so a made-up peak buys no room the population check would not already have flagged. */
const SUS_LAND_SLACK=2;
function popLand(n,p){return Math.max(0,budgetOf(p)-CORE_HEXES)+milesReached(p).reduce((s,m,i)=>s+mileCredit(n,i),0);}
function susLand(n,used,now){
  now=now||Date.now();const earned=landEarned(n);if(!(used>earned+SUS_LAND_SLACK))return '';
  const p=popNow(n,now),age=Math.max(0,((n._ts||now)-(n.founded||now))/DAY),cap=5*Math.pow(1.35,age)+3*age+1;
  const peak=Math.max(p,Math.min(Math.max(num0(n.peak),num0(tallyOf(n,'peak'))),cap)),top=earned+Math.max(0,popLand(n,peak)-popLand(n,p));
  if(used<=top+SUS_LAND_SLACK)return '';
  return `It holds ${used} claimed hexes with ${earned} land credits earned${top>earned?`, and ${top} at its peak of ${fmtPop(peak)} people`:''}.`;
}
function susHere(){
  const out=[];let T=null;try{T=territory();}catch(e){}
  for(const id of Object.keys(S.world||{})){const n=S.world[id];if(!n||n.npc)continue;const a=AUDIT.get(id),why=a?a.why.slice():[];
    try{const i=T&&T.byId[id];if(i!==undefined&&Array.isArray(n.claims)){const w=susLand(n,claimsUsed(n,T,i));if(w)why.push(w);}}catch(e){}
    if(why.length)out.push({id,reg:REG.id,name:n.name,why});}
  return out;
}
async function susScan(){
  if(ADMS.busy||!S.db)return;ADMS.busy=true;ADMS.err='';ADMS.act='';render();
  const out=[],now=Date.now();let k=0;
  try{const key=window.crypto&&crypto.subtle?await refKey():null;
    for(const R of REGIONS){if(R.id===REG.id)continue;
    const qs=await S.db.collection('nations').where('reg','==',R.id).get();
    for(const d of qs.docs){k++;let raw=null,n=null;try{raw=d.data();n=normalize(raw);}catch(e){continue;}
      let why=auditNation(n,raw,d.id,now,false);
      if(key&&Array.isArray(n.conq)){let f=0;for(const e of n.conq)if(e&&!e.n&&typeof refSig(e)==='string'&&!(await refVerify(key,d.id,e,n.reg,n.cv)))f++;if(f)why=why.concat(refWhy(f,true));}
      if(why.length)out.push({id:d.id,reg:R.id,name:(n&&n.name)||'A nation',why});}}
    ADMS.scan=out;ADMS.at=now;ADMS.n=k;
  }catch(e){ADMS.err='The other regions could not be checked: '+((e&&e.code)||'unknown error')+'.';}
  ADMS.busy=false;if(S.view==='admin-sus')render();
}
function susRow(x){
  const hid=S.mod&&S.mod[x.id]&&S.mod[x.id].hidden,ask=ADMS.ask&&ADMS.ask.id===x.id?ADMS.ask.a:'';
  return `<li class="adm-rep"><p class="adm-rep-h"><b>${esc(x.name)}</b> · ${esc((REG_BY_ID[x.reg]||{}).name||x.reg)} · player ID <code>${esc(x.id)}</code>${hid?' '+admLab('warn','Hidden'):''}</p>
    <ul class="sus-why">${x.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>
    ${ask==='hide'?`<div class="row"><span class="hint">Hide ${esc(x.name)} from the other players? Its player still plays it and is told why. You can show it again under Hidden nations.</span><button class="btn danger small" data-act="sus-hide-yes" data-id="${esc(x.id)}">Hide</button><button class="btn ghost small" data-act="sus-no">Cancel</button></div>`
    :ask?`<div class="row"><span class="hint">Ban the player of ${esc(x.name)}? The nation and its posts are removed.</span><button class="btn danger small" data-act="sus-ban-yes" data-id="${esc(x.id)}">Ban</button><button class="btn ghost small" data-act="sus-no">Cancel</button></div>`
    :`<div class="row">${x.reg===REG.id?`<button class="btn ghost small" data-act="visit" data-id="${esc(x.id)}">View nation</button>`:obsVisitBtn(x.reg,x.id)}${hid?'':`<button class="btn ghost small" data-act="sus-hide" data-id="${esc(x.id)}">Hide…</button>`}<button class="btn ghost small" data-act="sus-ban" data-id="${esc(x.id)}">Ban…</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect player</button>${pvBtn(x.reg,x.id)}</div>`}</li>`;
}
function susRows(){return susHere().concat(ADMS.scan||[]);}
/*@lazy-view*/
function adminSusView(){
  const rows=susRows();
  return admShell('admin-sus',`
    <p class="eyebrow">Admin portal</p><h1 class="display">Suspicious nations</h1>
    <p class="lede">Every player’s game checks the other nations’ records and sets aside what the game could not have produced, so a cheat shows only on the cheat’s own screen. These are the nations it caught, and why. ${esc(REGION)} is checked as it is; the other regions when you ask, at one read per nation.</p>
    <div class="row"><button class="btn ghost" data-act="sus-scan"${ADMS.busy?' disabled':''}>${ADMS.busy?'Checking the other regions…':ADMS.scan?'Check the other regions again':'Check the other regions'}</button>${ADMS.scan?`<span class="hint">Checked ${esc(rel(ADMS.at))}: ${ADMS.n.toLocaleString('en-US')} nations in ${REGIONS.length-1} regions.</span>`:''}</div>
    ${ADMS.err?`<p class="err">${esc(ADMS.err)}</p>`:''}${ADMS.act?`<p class="hint" role="status">${esc(ADMS.act)}</p>`:''}
    ${rows.length?`<ul class="adm-reps sus-list">${rows.map(susRow).join('')}</ul>`:`<p class="hint" data-none="lens">Nothing suspicious${ADMS.scan?'':' in '+esc(REGION)}.</p>`}
  `);
}
async function susAct(a,id){
  const x=susRows().find(r=>r.id===id),note=x?('Suspected cheating: '+x.why.join(' ')).slice(0,300):'Suspected cheating.',name=x?String(x.name).slice(0,80):'';
  try{
    if(a==='sus-hide'){ADMS.ask={id,a:'hide'};ADMS.act='';render();return;}
    else if(a==='sus-hide-yes'){ADMS.ask=null;await adminRequest({op:'moderate',action:'hide',target:id,reason:note,name});ADMS.act=`${name||'The nation'} is hidden from other players.`;}
    else if(a==='sus-ban'){ADMS.ask={id,a:'ban'};ADMS.act='';render();return;}
    else if(a==='sus-ban-yes'){ADMS.ask=null;await admRemove(id,note,name,true);if(ADMS.scan)ADMS.scan=ADMS.scan.filter(r=>r.id!==id);ADMS.act=`The player of ${name||'that nation'} is banned and the nation removed.`;}
  }catch(e){ADMS.act='That did not work: '+((e&&e.code)||'unknown error')+'.';}
  render();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='sus-scan'){susScan();return;}if(a==='sus-no'){ADMS.ask=null;render();return;}
  if(a==='sus-hide'||a==='sus-hide-yes'||a==='sus-ban'||a==='sus-ban-yes')susAct(a,el.dataset.id);});

/* ── All edicts: the whole catalog by category, read straight from ISSUES, so it needs no server. A row's
   question and options are drawn only when it is opened; the search hides rows without redrawing. ── */
const ADME={cat:'all',raw:'',q:'',fill:false,open:new Set()};
let ADME_IX=null;
function admeIndex(){
  if(ADME_IX)return ADME_IX;
  const from={},add=(to,id)=>{(from[to]=from[to]||new Set()).add(id);};
  for(const is of ISSUES)for(const o of is.o){if(o.nx)add(o.nx,is.id);if(o.nr)add(o.nr,is.id);if(o.co)for(const k of ['-r','-y','-n'])add(o.co+k,is.id);}
  const text=new Map(ISSUES.map(is=>[is.id,[is.id,is.t,is.q,...is.o.flatMap(o=>[o.t,o.fx])].join(' ').toLowerCase()]));
  return ADME_IX={from,text};
}
function admeText(s){
  if(ADME.fill&&S.nation){try{return esc(fill(s,S.nation,{}));}catch(e){}}
  return esc(s).replace(/\{(\w+(?::\w+)?)\}/g,'<span class="adme-ph">{$1}</span>');
}
const ADME_EXTRA={nb:'Goodwill with the neighbour',rec:'Land reclaimed from the sea',land:'Bonus land credits',cede:'A border hex goes to the neighbour',take:'A border hex taken from the neighbour',blk:'City blocks',prov:'Provinces',cab:'Cabinet',lead:'Leader',ppu:'Passport design',ul:'Designs'};
function admeEffects(o){
  const e=o.e||{},out=[],sign=v=>(v>0?'+':'−')+Math.abs(v);
  for(const [k,v] of Object.entries(e))if(STATS[k]&&typeof v==='number')out.push(`${STATS[k].n} ${sign(v)}`);
  if(e.b)for(const [k,v] of Object.entries(e.b)){const b=BUDGET.find(x=>x[0]===k);out.push(`Budget for ${b?b[2]:k} ${sign(v)}`);}
  if(e.p)for(const [k,v] of Object.entries(e.p))out.push(`${POLICIES[k]?POLICIES[k][0]:k}: ${v?'enacted':'repealed'}`);
  for(const [k,l] of Object.entries(ADME_EXTRA)){const v=e[k];if(v==null)continue;
    out.push(typeof v==='number'&&k!=='cede'&&k!=='take'?`${l} ${sign(v)}`:typeof v==='object'?`${l}: ${JSON.stringify(v)}`:v===1||v===true?l:`${l}: ${v}`);}
  return out;
}
const admeLink=id=>{const is=ISSUE_BY_ID[id];return is?`<a href="#admin-edicts" data-act="adme-go" data-id="${esc(id)}">${admeText(is.t)}</a>`:`<code>${esc(id)}</code>`;};
function admeBody(is){
  const from=[...(admeIndex().from[is.id]||[])];
  return `<p class="adme-q">${admeText(is.q)}</p>
    <ol class="adme-opts">${is.o.map(o=>`<li><p>${admeText(o.t)}</p><p class="adme-fx">${admeText(o.fx)}</p>
      <p class="adme-eff">${admeEffects(o).map(esc).join(' · ')||'No effect on the statistics'}${o.nx?` · Follow-up after ${o.nxh||4} hours: ${admeLink(o.nx)}`:''}${o.nr?` · Sent to the neighbour: ${admeLink(o.nr)}`:''}${o.co?` · Put to the neighbour: ${admeLink(o.co+'-r')}, answered with ${admeLink(o.co+'-y')} or ${admeLink(o.co+'-n')}`:''}</p></li>`).join('')}</ol>
    <dl class="adme-meta"><dt>ID</dt><dd><code>${esc(is.id)}</code></dd><dt>Drawn</dt><dd>${is.fo?'Only as a follow-up':'At random'+(is.w!=null?`, weight ${esc(is.w)}`:'')}</dd>
      ${is.req?`<dt>Only when</dt><dd><code>${esc(reqText(is).replace(/^n\s*=>\s*/,''))}</code></dd>`:''}${from.length?`<dt>Arrives after</dt><dd>${from.map(admeLink).join(', ')}</dd>`:''}</dl>`;
}
function admeRow(is){
  const open=ADME.open.has(is.id),q=ADME.q,hidden=q&&!admeIndex().text.get(is.id).includes(q);
  const chips=[is.fo&&'Follow-up',is.req&&'Condition',is.o.some(o=>o.nx||o.co)&&'Leads on',is.nbx&&'Neighbour'].filter(Boolean).map(c=>`<span class="chip">${c}</span>`).join('');
  return `<details class="adme-row" data-id="${esc(is.id)}"${open?' open':''}${hidden?' hidden':''}><summary><span class="adme-no">No. ${is.no}</span> <b>${admeText(is.t)}</b> ${chips}</summary><div class="adme-body">${open?admeBody(is):''}</div></details>`;
}
/*@lazy-view*/
function adminEdictsView(){
  const by=c=>ISSUES.filter(is=>is.c===c),cats=ISSUE_TOPICS.filter(([k])=>by(k).length);
  const shown=ADME.cat==='all'?cats:cats.filter(([k])=>k===ADME.cat);
  const n=a=>a.length.toLocaleString('en-US');
  const btn=(k,l,c)=>`<button type="button" class="btn ghost small" data-act="adme-cat" data-v="${k}" aria-pressed="${ADME.cat===k}">${esc(l)} <span class="chip">${n(c)}</span></button>`;
  const summary=a=>`${n(a)} ${a.length===1?'edict':'edicts'}: ${n(a.filter(is=>!is.fo))} drawn at random, ${n(a.filter(is=>is.fo))} only as follow-ups, ${n(a.filter(is=>is.req))} with a condition`;
  return admShell('admin-edicts',`
    <p class="eyebrow">Admin portal</p><h1 class="display">All edicts</h1>
    <p class="lede">Every edict in the game, by category. Open one to read its question, its options with their effects, and how it connects to other edicts. Follow-ups arrive only after a ruling in an earlier edict; the rest are drawn at random, some only while their condition holds.</p>
    <div class="adm-kpis"><div class="adm-kpi"><b>${n(ISSUES)}</b><span>Edicts</span></div><div class="adm-kpi"><b>${n(ISSUES.filter(is=>!is.fo))}</b><span>Drawn at random</span></div><div class="adm-kpi"><b>${n(ISSUES.filter(is=>is.fo))}</b><span>Only as follow-ups</span></div><div class="adm-kpi"><b>${n(ISSUES.filter(is=>is.req))}</b><span>With a condition</span></div></div>
    <div class="adme-cats" role="group" aria-label="Category">${btn('all','All',ISSUES)}${cats.map(([k,l])=>btn(k,l,by(k))).join('')}</div>
    <div class="adm-search"><div class="field"><label for="adme-q">Search titles and text</label><input class="input" id="adme-q" type="search" maxlength="80" value="${esc(ADME.raw)}" placeholder="Word, phrase or edict ID"></div>
      ${S.nation?`<label class="adme-fill"><input type="checkbox" id="adme-fill"${ADME.fill?' checked':''}> Fill in names as ${esc(S.nation.name)} would see them</label>`:''}</div>
    <p class="hint" id="adme-count" aria-live="polite"></p>
    ${shown.map(([k,l])=>{const a=by(k);return `<section class="adme-cat" data-cat="${k}"><h2 class="h2">${esc(l)}</h2><p class="hint">${summary(a)}.</p>${a.map(admeRow).join('')}</section>`;}).join('')}
  `);
}
/* hide rows that do not match the search, and the categories left empty, without redrawing the page */
function admeFilter(){
  const t=admeIndex().text,q=ADME.q;let shown=0,all=0;
  document.querySelectorAll('.adme-cat').forEach(sec=>{let k=0;
    sec.querySelectorAll('.adme-row').forEach(r=>{const hit=!q||t.get(r.dataset.id).includes(q);r.hidden=!hit;all++;if(hit){k++;shown++;}});
    sec.hidden=!k;});
  const c=document.getElementById('adme-count');
  if(c)c.textContent=q?`${shown.toLocaleString('en-US')} of ${all.toLocaleString('en-US')} edicts match “${ADME.raw.trim()}”.`:'';
}
render=(f=>function(){const r=f.apply(this,arguments);if(S.view==='admin-edicts'&&S.isOwner)admeFilter();return r;})(render);
document.addEventListener('input',e=>{if(e.target.id!=='adme-q')return;ADME.raw=e.target.value;ADME.q=ADME.raw.trim().toLowerCase();admeFilter();});
document.addEventListener('change',e=>{if(e.target.id!=='adme-fill')return;ADME.fill=e.target.checked;render();});
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('adme-row'))return;const id=d.dataset.id;
  if(!d.open){ADME.open.delete(id);return;}
  ADME.open.add(id);const b=d.querySelector('.adme-body');if(b&&!b.childElementCount&&ISSUE_BY_ID[id])b.innerHTML=admeBody(ISSUE_BY_ID[id]);},true);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='adme-cat'){ADME.cat=el.dataset.v;render();return;}
  if(a==='adme-go'){e.preventDefault();const is=ISSUE_BY_ID[el.dataset.id];if(!is)return;
    if(ADME.cat!=='all')ADME.cat=is.c;ADME.raw=ADME.q='';ADME.open.add(is.id);render();
    const row=document.querySelector(`.adme-row[data-id="${CSS.escape(is.id)}"]`);if(row){row.scrollIntoView({block:'start'});row.querySelector('summary').focus({preventScroll:true});}}});
/*@lazy-end*/

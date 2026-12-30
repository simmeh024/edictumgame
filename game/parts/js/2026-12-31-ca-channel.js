/* ───────── Citadel Ares: the war channel (#847; docs/ca-channel.md; ideas 401, 402, 404, 412, 414 and 446) ─────────
   With a casus belli, or an attack without one, a channel opens between the two nations: what happens in their war, line by
   line, and the deals that stand between them. The server writes each nation its own copy (caForces/{uid}/chn, the channels, and
   chl, their lines; functions/ca-chan-core.js), with only what that nation knows. Nobody writes in it: there is no box to type in.
   Free words between the two come with #889. A deal is answered on its card (#848, 2027-01-03-ca-cards.js), and the nation that is
   attacked can mute the channel: then only its cards count as new.
   It is a tab of the chat drawer, in a category of its own, and a part of the war office's page, until the War Room has its own
   (#861). A channel that is over is read only, and stays among the earlier ones in the war office for 90 days; the drawer keeps
   its tab for a day.
   This part follows the channels (listener ca.channels) and, while one is open, their last lines (ca.channel-lines; the rest of a
   channel is read when it is opened), counts what is new, and puts the tabs into the drawer. What is drawn is a lazy page, cachan.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')): the Forbidden Reach while the switch is off. */
const WCH_HEADS=20,WCH_LINES=60,WCH_ALL=200;
/* heads: this nation's channels, by casus belli; lines: of each, by id; got: those read whole, bad: those that could not be;
   open: the earlier one being read in the drawer; here: the one read in the war office, for a player without the chat */
const WCH={key:'',off:null,loff:null,reads:0,ready:false,heads:new Map(),lines:new Map(),got:new Set(),bad:new Set(),open:'',here:''};
/* the kinds of line that are a deal card while it stands (functions/ca-chan-core.js CHAN_CARDS), and the mute button (2027-01-03-ca-cards.js) */
const WCH_CARDS=['open','offer','cfo','pco'];
let wchMuteBtn=()=>'';
LZ_API.cachan=()=>({S,PCE,CCF,NPC_SET,hexWord,ccfMay,pceOffer,pceAsks,pceEnds,pceStake,pceHexes,pceTerms,sxHas,muteBtn:H=>wchMuteBtn(H),WCH,CCB,CWN,MAP,CWR_ENDS,esc,list,fmtDate,fmtTime,peaceWhen,placePhrase,casName,casLeft,casAll,cwrOf,cwrCas,ccfOn,ccfOffer,findNation,flagSVG,lzMod,rgcDay,rgcDayWords,over:wchOver,ended:wchEnd,unread:wchNew});
const wchHere=()=>caHere('ca1')&&!OBS&&!PV&&!!S.nation&&S.mode==='world';
/* over, for this nation: the war is, or it left one that it had joined; and since when */
const wchOver=H=>H.st==='end'||!!H.lf;
const wchEnd=H=>H.lf||(H.ed&&H.ed.t)||0;
const wchPair=H=>`${casName(H.a,H.an)} ⇄ ${casName(H.d,H.dn)}`;
/* the ones with a tab in the drawer, the newest first: open, over for less than a day, or being read */
const wchShown=now=>[...WCH.heads.values()].filter(H=>!wchOver(H)||now-wchEnd(H)<DAY||H.c===WCH.open).sort((a,b)=>wchOver(a)-wchOver(b)||b.at-a.at);

/* ── what is new ── */
const wchKey=c=>'edictum.rgc.war.'+c;
/* lines not read on this device, of the last day, and not what this nation did itself; of a muted channel its cards alone */
function wchNew(c){const now=Date.now(),L=WCH.lines.get(c);if(!L||!L.size)return 0;const from=Math.max(Number(rgcLS(wchKey(c)))||0,now-DAY),mu=(WCH.heads.get(c)||{}).mu===true;let k=0;for(const l of L.values())if(l.t>from&&l.by!==S.uid&&l.who!==S.uid&&(!mu||WCH_CARDS.includes(l.k)))k++;return k;}
function wchRead(c){const L=WCH.lines.get(c);if(!L)return;let t=0;for(const l of L.values())t=Math.max(t,l.t);if(t>(Number(rgcLS(wchKey(c)))||0))rgcLS(wchKey(c),t);}

/* ── following them ── */
const wchTabId=c=>'war-'+c,wchOfTab=k=>/^war-/.test(k||'')?k.slice(4):'';
/* the drawer and the war office, drawn again with what has changed */
function wchDraw(){
  try{if(RGC.open){const t=rgcTab();if(wchOfTab(t))rgcPaintFor(t);}rgcBadge();}catch(e){}
  if(S.view==='war'||S.view==='visit')quietRender();
}
function wchTake(docs){for(const d of docs){const l=Object.assign({},d.data(),{id:d.id});if(l.reg!==REG.id||typeof l.c!=='string'||typeof l.k!=='string'||!(l.at>0))continue;if(!WCH.lines.has(l.c))WCH.lines.set(l.c,new Map());WCH.lines.get(l.c).set(l.id,l);}}
function wchStop(){for(const k of ['off','loff'])if(WCH[k])try{WCH[k]();}catch(e){}Object.assign(WCH,{key:'',off:null,loff:null,ready:false,heads:new Map(),lines:new Map(),got:new Set(),bad:new Set(),open:'',here:''});}
/* the tab the drawer was left on, on this device: the drawer asks for its tabs before the channels are here, and goes to Region */
function wchBack(){try{const t=rgcLS('edictum.rgc.tab'),c=wchOfTab(t);if(!c||RGC.tab!=='region'||!wchShown(Date.now()).some(H=>H.c===c))return;WCH.open=c;RGC.tab=t;RGC.stick=true;if(RGC.open)rgcPaint();}catch(e){}}
/* the last lines of all of them, only while there is one to hear of */
function wchFollowLines(){
  const on=wchShown(Date.now()).length>0,key=WCH.key;
  if(!on){if(WCH.loff){WCH.loff();WCH.loff=null;}return;}if(WCH.loff)return;
  WCH.loff=S.db.collection('caForces/'+S.uid+'/chl').orderBy('t','desc').limit(WCH_LINES).as('ca.channel-lines').onSnapshot(qs=>{WCH.reads++;if(WCH.key!==key)return;wchTake(qs.docs);wchDraw();},()=>{WCH.loff=null;});
}
function wchFollow(){
  const on=!!(S.db&&S.uid&&REG&&wchHere()),key=on?S.uid+'|'+REG.id:'';if(key===WCH.key)return;
  wchStop();if(!on)return;WCH.key=key;
  WCH.off=S.db.collection('caForces/'+S.uid+'/chn').orderBy('at','desc').limit(WCH_HEADS).as('ca.channels').onSnapshot(qs=>{WCH.reads++;if(WCH.key!==key)return;
    WCH.heads=new Map(qs.docs.map(d=>[d.id,d.data()]).filter(([,H])=>H.reg===REG.id&&(H.s==='a'||H.s==='d')&&H.at>0));const first=!WCH.ready;WCH.ready=true;if(first)wchBack();wchFollowLines();wchDraw();},()=>{});
}
shell=(f=>function(){try{wchFollow();}catch(e){}return f.apply(this,arguments);})(shell);
/* all of one, once, when it is opened. After a read that failed it waits to be asked again (anew): a paint is no reason to */
function wchLoad(c,anew){
  if(anew)WCH.bad.delete(c);if(WCH.got.has(c)||WCH.bad.has(c)||!S.db||!WCH.key)return;const key=WCH.key;WCH.got.add(c);
  S.db.collection('caForces/'+S.uid+'/chl').where('c','==',c).orderBy('t','desc').limit(WCH_ALL).get().then(qs=>{if(WCH.key!==key)return;WCH.reads++;wchTake(qs.docs);wchDraw();},()=>{if(WCH.key!==key)return;WCH.got.delete(c);WCH.bad.add(c);wchDraw();});
}
/* what changes with a casus belli or a war shows in the channel too: its clock, and the deals that stand */
casDraw=(f=>function(){const r=f.apply(this,arguments);try{if(WCH.heads.size)wchDraw();}catch(e){}return r;})(casDraw);
cwrDraw=(f=>function(){const r=f.apply(this,arguments);try{if(WCH.heads.size)wchDraw();}catch(e){}return r;})(cwrDraw);

/* ── opened: in the drawer, or in the war office itself for a player who has turned the chat off ── */
function wchOpen(c,el){
  if(!wchHere()||!WCH.heads.has(c))return;wchLoad(c,true);
  if(!rgcOn()){WCH.here=WCH.here===c?'':c;wchRead(c);if(S.view==='war')render();else go('war');return;}
  WCH.open=c;Object.assign(RGC,{tab:wchTabId(c),menu:'',ask:null,goto:'',stick:true});rgcLS('edictum.rgc.tab',RGC.tab);
  if(RGC.open)rgcPaint();else{RGC.opener=el||null;rgcOpen(true);}
}
/* the drawer steps aside for the page that is opened from it */
function wchAside(){if(!RGC.open)return;if(navNarrow())rgcOpen(false,true);else rgcFull(false);}
function wchMap(c){const at=()=>{S.mapSel=null;S.mapCell=c;S.mapTarget=null;S.mapClaim=null;S.mapSite=null;S.mapInspect=null;};centerMain(c,NEAR_Z);at();if(S.view!=='map'){go('map');at();}updateMapPanel();redrawMaps();}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-wch]');if(!el||!wchHere())return;const a=el.dataset.wch;e.preventDefault();
  if(a==='open')wchOpen(el.dataset.id,el);
  else if(a==='again'){wchLoad(el.dataset.id,true);wchDraw();}
  else if(a==='office'){wchAside();go('war');}
  else if(a==='map'){const c=Number(el.dataset.c);if(!Number.isSafeInteger(c)||c<0||c>=MAP.N)return;wchAside();wchMap(c);}});
/* an older battle than the last few the page follows: its report is read when it is asked for */
crpSee=(f=>function(id,el){
  if(crpOf(id)||!wchHere()||!S.db||!/^[\w-]{1,40}$/.test(id||''))return f.apply(this,arguments);const key=WCH.key;
  S.db.doc('caForces/'+S.uid+'/rep/'+id).get().then(d=>{if(WCH.key!==key)return;const r=d.exists?Object.assign({},d.data(),{id}):null;if(!r||!crpWell(r)){toast('The report of that battle is no longer kept.');return;}CRP.old.set(id,r);f(id,el);},()=>toast('The battle could not be loaded. Check the connection and try again.'));
})(crpSee);

/* ── the chat drawer: a category for war, one tab for each channel ── */
const wchUI=()=>lzMod('cachan');
RGC_CATS.splice(RGC_CATS.findIndex(c=>c[0]==='haps'),0,['war','War']);
rgcTabs=(f=>function(){const t=f.apply(this,arguments);try{if(!wchHere()||!WCH.heads.size)return t;const i=t.findIndex(x=>x[0]==='haps');t.splice(i<0?t.length:i,0,...wchShown(Date.now()).map(H=>[wchTabId(H.c),wchPair(H)]));}catch(e){}return t;})(rgcTabs);
rgcCatOf=(f=>function(k){return wchOfTab(k)?'war':f.apply(this,arguments);})(rgcCatOf);
rgcTabNew=(f=>function(cur){const n=f.apply(this,arguments);try{if(wchHere())for(const H of wchShown(Date.now()))n[wchTabId(H.c)]=cur===wchTabId(H.c)?0:wchNew(H.c);}catch(e){}return n;})(rgcTabNew);
rgcCount=(f=>function(){let k=f.apply(this,arguments);try{if(wchHere())for(const H of wchShown(Date.now()))k+=wchNew(H.c);}catch(e){}return k;})(rgcCount);
/* the tab says the other nation's name; one the player has joined, both */
rgcTabLabel=(f=>function(k,l){const c=wchOfTab(k);if(!c)return f.apply(this,arguments);const H=WCH.heads.get(c),nm=String(l||'').trim()||'War channel',foe=!H?'':H.a===S.uid?casName(H.d,H.dn):H.d===S.uid?casName(H.a,H.an):'';
  return `<span class="wch-tab" data-ca="ca1" aria-hidden="true">⇄</span><span class="rgc-tl wch-tl" data-no-tr="" title="${esc(nm)} · war channel" aria-hidden="true">${esc(foe||nm)}</span><span class="u-sr" data-no-tr="">${esc(nm)}</span><span class="u-sr">, war channel</span>`;})(rgcTabLabel);
rgcSetTab=(f=>function(v){const c=wchOfTab(v);if(c&&WCH.heads.has(c)){WCH.open=c;wchLoad(c,true);}return f.apply(this,arguments);})(rgcSetTab);
function wchPaint(c){
  const d=RGC.dock;if(!d||d.hidden)return;const tab=wchTabId(c),turned=RGC.lastTab!==tab;RGC.lastTab=tab;wchLoad(c);
  const body=d.querySelector('#rgc-body'),list=d.querySelector('#rgc-list');if(!body||!list)return;body.setAttribute('aria-labelledby','rgc-tab-'+tab);
  const u=wchUI(),H=WCH.heads.get(c),y=RGC.stick||turned?0:body.scrollTop,fe=document.activeElement,was=fe&&list.contains(fe)?[fe.closest('.rgc-l')&&fe.closest('.rgc-l').dataset.id,['wch','crp','cas','ccf','pce'].map(k=>fe.dataset[k]?`[data-${k}="${CSS.escape(fe.dataset[k])}"]`:'').join('')]:null;
  rgcListPut(list,u&&H?u.list(H):`<li class="rgc-empty">${lzWait('cachan','the war channel')}</li>`,!!RGC.same);list.classList.remove('rgc-old');
  rgcHead();rgcTabsPaint();if(typeof rgcLook==='function')try{rgcLook();}catch(e){}rgcFoot();
  if(RGC.stick||turned)stickPin(body);else body.scrollTop=y;const j=d.querySelector('.rgc-jump');if(j)j.hidden=RGC.stick;
  /* a button of a line that held the focus holds it again */
  if(was&&was[0]){const b=list.querySelector(`.rgc-l[data-id="${CSS.escape(was[0])}"] ${was[1]||'button'}`);if(b&&b!==document.activeElement)b.focus({preventScroll:true});}
  if(!document.hidden&&RGC.open)wchRead(c);
}
rgcPaint=(f=>function(){let c='';try{c=wchOfTab(rgcTab());}catch(e){}return c?wchPaint(c):f.apply(this,arguments);})(rgcPaint);
rgcHead=(f=>function(){let c='';try{c=wchOfTab(rgcTab());}catch(e){}if(!c)return f.apply(this,arguments);
  const d=RGC.dock;if(!d||d.hidden)return;const H=WCH.heads.get(c),u=wchUI(),e=d.querySelector('.rgc-ht .eyebrow'),h1=d.querySelector('#rgc-h'),sb=d.querySelector('#rgc-sub');
  if(e)e.textContent='War channel';if(h1)h1.textContent=H?wchPair(H):'War channel';if(sb)sb.innerHTML=u&&H?u.status(H):'';})(rgcHead);
/* its foot says who writes here: nobody but the game */
rgcFoot=(f=>function(){let c='';try{c=wchOfTab(rgcTab());}catch(e){}if(!c)return f.apply(this,arguments);
  const ft=RGC.dock&&RGC.dock.querySelector('#rgc-foot');if(!ft)return;if(RGC.open)try{rgcViewportSoon();}catch(e){}ft.hidden=false;
  const H=WCH.heads.get(c),end=!H||wchOver(H),mute=H?wchMuteBtn(H):'',key=['war',c,end,!!mute,!!(H&&H.mu)].join('|');if(RGC.foot===key)return;RGC.foot=key;
  ft.innerHTML=`<p class="rgc-ro" data-ca="ca1">${end?'This channel is read only. You find it again in the war office, for 90 days after its end.':`The game writes this channel. Nobody can type in it.${H.mu&&mute?' It is muted: only offers count as new.':''}`}</p>${mute}<button type="button" class="linkish small wch-of" data-ca="ca1" data-wch="office">Open the war office</button>`;})(rgcFoot);
setInterval(()=>{try{if(RGC.open&&!document.hidden&&wchOfTab(rgcTab()))rgcPaintFor(rgcTab());}catch(e){}},30000);

/* ── the war office, and the war box of the other nation ── */
warOfficeView=(f=>function(){
  const h=f.apply(this,arguments);if(!wchHere()||!WCH.heads.size)return h;
  const u=wchUI(),s=u?u.office():'',i=h.indexOf('<div class="wo-grid">');return !s?h:i<0?h+s:h.slice(0,i)+s+h.slice(i);
})(warOfficeView);
warControls=(f=>function(x){
  const h=f.apply(this,arguments);if(!h||!x||x.me||!wchHere())return h;
  const H=[...WCH.heads.values()].filter(q=>!wchOver(q)&&(q.a===x.id&&q.d===S.uid||q.d===x.id&&q.a===S.uid)).sort((a,b)=>b.at-a.at)[0];if(!H)return h;
  const n=wchNew(H.c),b=`<div class="row wch-row" data-ca="ca1"><button type="button" class="btn ghost small" data-wch="open" data-id="${esc(H.c)}">War channel${n?` <span class="wch-n">${n} new</span>`:''}</button></div>`;
  return /<\/div>\s*$/.test(h)?h.replace(/<\/div>\s*$/,()=>b+'</div>'):h+b;
})(warControls);
/* for the tests (test/ca-channel-e2e.mjs) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.caChannel={WCH,here:wchHere,open:wchOpen,news:wchNew,shown:()=>wchShown(Date.now()).map(H=>H.c),ui:wchUI};}catch(e){}

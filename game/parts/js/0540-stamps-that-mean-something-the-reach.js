/* ───────── stamps that mean something, the reach of your own stamp, and a travel diary ─────────
   A stamp starts as a plain entry stamp. What the two nations then do together is endorsed on it, once and for
   good: a trade visa for a trade deal, an alliance seal, a letters endorsement for writing to them, and a red
   "border crossed" for a war. They are kept as bits in an 11th field of the stamp (e[10], see PPR), so a later
   quarrel never takes a seal away. A 12th field (e[11]) keeps a note of the nation on the day it was stamped:
   people, leader, type of state and capital, so a chosen stamp shows the nation then beside the nation now.
   The passport page also says how many passports in the region carry the player's own stamp, and where that
   ranks, from the short hashes every record shares (pph, see ppCarried). */
const PPR=[{b:1,k:'trade',w:'TRADE VISA',l:'Trade visa',how:'make a trade deal with them',c:'#2f7d4f'},{b:2,k:'ally',w:'ALLIED',l:'Alliance seal',how:'join the same alliance',c:'#2b4f9b'},
  {b:4,k:'dm',w:'CORRESPONDENT',l:'Letters endorsement',how:'write them a letter',c:'#7a5a2b'},{b:8,k:'war',w:'BORDER CROSSED',l:'Border crossed',how:'only war brings this one',c:'#b0262c'}];
function ppRelNow(me,id){
  let b=0;try{if(liveDeals(me).some(d=>d&&d.w===id))b|=1;}catch(e){}try{if(sameAlliance(myId(),id))b|=2;}catch(e){}
  if((me.dm||[]).some(m=>m&&m.w===id&&!m.i))b|=4;try{if(warWith(id).war)b|=8;}catch(e){}return b;
}
function ppNote(x,now){const n=x&&x.n;if(!n)return null;let p=0;try{p=popNow(n,now);}catch(e){p=+n.pop||0;}let c='';try{c=classify(n.s);}catch(e){}
  return [Math.round(p*1000)/1000,czText(((n.leader||'')+' '+(n.ruler||'')).trim(),60),czText(c,40),czText(n.capital||'',40)];}
ppClean=(f=>function(d){
  const o=f.apply(this,arguments);if(!o||!o.v||!d||!d.v)return o;
  for(const id of Object.keys(o.v)){const e=d.v[id];if(!Array.isArray(e))continue;const r=Number.isInteger(e[10])?e[10]&15:0,t=e[11];
    const note=Array.isArray(t)&&t.length===4?[typeof t[0]==='number'&&isFinite(t[0])?Math.max(0,t[0]):0,czText(t[1],60),czText(t[2],40),czText(t[3],40)]:null;
    if(r||note){o.v[id][10]=r;if(note)o.v[id][11]=note;}}
  return o;})(ppClean);
/* the player's own record only: a new stamp gets its note, and every stamp its endorsements */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||OBS||!n.pp||!n.pp.v)return;const ov=(old&&old.pp&&old.pp.v)||{},msgs=[];
  for(const id of Object.keys(n.pp.v)){const e=n.pp.v[id];if(!Array.isArray(e))continue;
    if(!ov[id]&&!e[11]){const note=ppNote(findNation(id),now);if(note){while(e.length<10)e.push('');if(!Number.isInteger(e[10]))e[10]=0;e[11]=note;}}
    const had=Number.isInteger(e[10])?e[10]:0,b=had|ppRelNow(n,id);
    if(b!==had){while(e.length<10)e.push('');e[10]=b;const got=PPR.filter(r=>(b&r.b)&&!(had&r.b));if(got.length){msgs.push(`New in your passport: ${got.map(r=>r.l.toLowerCase()).join(' and ')} on the stamp of ${e[0]}.`);
      /* the stamps themselves are private; the endorsement goes in the record for everyone (the newspaper reports it) */
      n.log=[{t:now,k:'ppend',a:String(id).slice(0,60),fx:got.map(r=>r.l.toLowerCase()).join(' and ').slice(0,120)}].concat(n.log||[]).slice(0,60);}}
  }
  return msgs.length?msgs.slice(0,2):undefined;
});
ppSnap=(f=>function(e){const s=f.apply(this,arguments);s.rel=Number.isInteger(e&&e[10])?e[10]:0;return s;})(ppSnap);
/* the endorsements overprint the stamp's lower edge, two at most */
ppStampBody=(f=>function(s){const h=f.apply(this,arguments);if(!s||!s.rel)return h;
  const on=PPR.filter(r=>s.rel&r.b).slice(-2);
  return h+on.map((r,i)=>{const w=r.w.length*4.3+8,x=118-w-i*6,y=48-i*13;return `<g transform="rotate(-7 ${x+w/2} ${y+5})" opacity=".9"><rect x="${x}" y="${y}" width="${w}" height="11" rx="1.5" fill="none" stroke="${r.c}" stroke-width="1.2"/><text x="${x+w/2}" y="${y+8}" text-anchor="middle" font-family="ui-monospace,monospace" font-weight="700" font-size="6.6" letter-spacing=".6" fill="${r.c}">${r.w}</text></g>`;}).join('');
})(ppStampBody);
/* how many passports carry each stamp, counted at most once a minute from the hashes every record shares */
let PP_REACH={at:0,w:null,c:null};
function ppReach(){
  const now=Date.now();if(PP_REACH.c&&PP_REACH.w===S.world&&now-PP_REACH.at<60000)return PP_REACH.c;const c=new Map();
  for(const w of Object.keys(S.world||{})){const r=S.world[w];const hs=r&&r.pp&&r.pp.v?Object.keys(r.pp.v).map(ppHash):Array.isArray(r&&r.pph)?r.pph:[];for(const h of new Set(hs))c.set(h,(c.get(h)||0)+1);}
  PP_REACH={at:now,w:S.world,c};return c;
}
const ppOrd=k=>k+(k%100>10&&k%100<14?'th':['th','st','nd','rd'][k%10]||'th');
function ppReachLine(){
  if(!S.nation||S.mode==='local'||!S.world)return '';const c=ppReach(),me=myId(),mine=c.get(ppHash(me))||0;
  const all=allNations().filter(x=>!x.npc).map(x=>({x,k:c.get(ppHash(x.id))||0})).filter(o=>o.k>0).sort((a,b)=>b.k-a.k);
  const rank=all.findIndex(o=>o.x.me||o.x.id===me)+1,top=all.slice(0,3).map(o=>`${esc(o.x.n.name)} (${o.k})`).join(', ');
  return `<p class="hint pp-reach"><b>Your stamp is in ${mine===1?'one passport':mine+' passports'}</b>${rank?` · ${ppOrd(rank)} most collected in ${esc(REGION)}`:''}${top?` · most collected: ${top}`:''}</p>`;
}
function ppDiary(e,id){
  const x=findNation(id),now=Date.now(),then=e[11],nowN=x?ppNote(x,now):null,rel=Number.isInteger(e[10])?e[10]:0;
  const row=(l,a,b)=>`<tr><th scope="row">${l}</th><td>${a||'—'}</td><td>${b||'—'}</td></tr>`;
  const endo=`<p class="pp-endo">${PPR.map(r=>rel&r.b?`<span class="pp-endo-on" style="--c:${r.c}">✓ ${r.l}</span>`:r.k==='war'?'':`<span class="pp-endo-off">${r.l}: ${esc(r.how)}</span>`).join('')}</p>`;
  const diary=then?`<table class="pp-diary"><thead><tr><th></th><th scope="col">When you visited</th><th scope="col">Now</th></tr></thead><tbody>${row('People',fmtPop(then[0]),nowN?fmtPop(nowN[0]):'Gone from the map')}${row('Leader',esc(then[1]),nowN?esc(nowN[1]):'')}${row('Type of state',esc(then[2]),nowN?esc(nowN[2]):'')}${row('Capital',esc(then[3]),nowN?esc(nowN[3]):'')}</tbody></table>`:'<p class="hint">Stamped before the passport kept a diary: stamps collected from now on remember the nation as it was.</p>';
  return endo+diary;
}
ppBookHTML=(f=>function(x,st,ctx){
  let h=f.apply(this,arguments);const bk=ppBook(x),e=st&&st.info&&bk.v[st.info];
  if(e&&x.me){const i=h.indexOf('<div class="pp-info" role="status">');if(i>=0){const j=h.indexOf('</p></div>',h.indexOf('<p class="hint">',i));if(j>=0)h=h.slice(0,j+4)+ppDiary(e,st.info)+h.slice(j+4);}}
  if(ctx==='p'&&x.me)h=h.replace(/(<p class="hint pp-count">[\s\S]*?<\/p>)/,'$1'+ppReachLine());
  return h;})(ppBookHTML);

/* the cover's glint runs while the cover is on screen (see .pp-gl): watched once drawn, by the page, the passport
   viewer, and a page turn's last spread */
const PPG={io:null,obs:new Set()};
function ppGlWatch(){
  if(typeof IntersectionObserver!=='function')return;
  if(!PPG.io)PPG.io=new IntersectionObserver(es=>{for(const e of es)e.target.classList.toggle('run',e.isIntersecting);});
  for(const el of PPG.obs)if(!el.isConnected){PPG.io.unobserve(el);PPG.obs.delete(el);}
  for(const el of document.querySelectorAll('svg.pp-gl'))if(!PPG.obs.has(el)){PPG.obs.add(el);PPG.io.observe(el);}
}
render=(f=>function(){const r=f.apply(this,arguments);ppGlWatch();return r;})(render);
ppViewDraw=(f=>function(){const r=f.apply(this,arguments);ppGlWatch();return r;})(ppViewDraw);
document.addEventListener('animationend',e=>{if(/^ppFlip/.test(e.animationName||''))ppGlWatch();});
/* turning by swiping across the pages */
{let sx=null,sy=0;document.addEventListener('pointerdown',e=>{const s=e.target.closest&&e.target.closest('.pp-stage');sx=s?e.clientX:null;sy=e.clientY;},true);
  document.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;const s=e.target.closest&&e.target.closest('.pp-stage');if(!s||Math.abs(dx)<50||Math.abs(dy)>Math.abs(dx))return;
    const ctx=s.dataset.ctx,st=ppState(ctx),d=dx<0?1:-1;st.from=st.at;st.at=ppStep(st.at,d,ppWide());st.turn=d;st.info=null;if(ctx==='m')ppViewDraw();else render();},true);}
go=(f=>function(v){if(v==='passport'&&S.view!=='passport'){PP.sel=null;PP.ask=null;PP.info=null;try{PP.seenAt=+localStorage.getItem('edictum.pp.seen')||0;localStorage.setItem('edictum.pp.seen',String(Date.now()));}catch(e){PP.seenAt=0;}}ppViewClose(true);return f.apply(this,arguments);})(go);

/* ───────── full-screen maps ─────────
   The founding map, the world map (its panel floating beside it), a nation's territory (as an
   interactive 'visit' map centred on it) and the maps of the Moon and Mars (kind 'space'; id: the body, or
   'moonchart' for the agency's own survey) can fill the screen. The state lives in S.mapFs, so the game's redraws keep it; the browser's own full-screen
   mode is asked for the whole page (where it is offered), so a redraw cannot drop it either. Close,
   Esc, leaving the browser's full screen or going to another page ends it. */
function mapFsOn(kind,id){const f=S.mapFs;return !!f&&f.kind===kind&&((kind!=='visit'&&kind!=='space')||f.id===id);}
function mapFsBar(kind,id){
  if(kind==='main'){const I=seaInfo();return `<div class="map-fs-bar"><p class="map-fs-t">Map of ${esc(REGION)}</p><button type="button" class="btn small" data-act="map-fs-close">Close</button><p class="map-fs-loc">${esc(I.sub)} · ${I.day} ${esc(I.month)}</p></div>`;}
  if(kind==='found')return `<div class="map-fs-bar"><p class="map-fs-t">Choose where your capital will stand</p><p class="map-fs-loc" id="found-loc-fs">${foundLocHTML()}</p><button type="button" class="btn small" data-act="map-fs-close">Done</button></div>`;
  if(kind==='space')return `<div class="map-fs-bar"><p class="map-fs-t">${id==='moonchart'?'My survey of the Moon':esc(SPB[id].Nm)}</p><button type="button" class="btn small" data-act="map-fs-close">Close</button></div>`;
  const x=findNation(id),nm=x?fullName(x.n):'This nation';
  return `<div class="map-fs-bar"><p class="map-fs-t">${esc(nm)}</p><button type="button" class="btn ghost small" data-act="map-fs-world" data-id="${esc(id)}">Open in the world map</button><button type="button" class="btn small" data-act="map-fs-close">Close</button></div>`;
}
function mapFsExit(){try{if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});}catch(e){}}
function mapFsOpen(kind,id){
  if(kind==='visit'){const T=territory(),i=T.byId[id],c=i===undefined?-1:T.list[i].cap;if(!S.mapViews)S.mapViews={};S.mapViews.visit={z:5,cx:c>=0?MAP.cx[c]:MAP.W/2,cy:c>=0?MAP.cy[c]:MAP.H/2};}
  S.mapFs={kind,id:id||null};if(kind==='space')spFsFill(id);
  try{const de=document.documentElement;if(de.requestFullscreen&&!document.fullscreenElement)de.requestFullscreen().catch(()=>{});}catch(e){}
  render();
}
function mapFsClose(){if(!S.mapFs)return;S.mapFs=null;mapFsExit();render();}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&S.mapFs){S.mapFs=null;render();}else redrawMaps();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.mapFs&&!(SHOP.dr&&S.view==='map')){e.preventDefault();e.stopPropagation();mapFsClose();}},true);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='map-fs'){e.stopPropagation();if(mapFsOn(el.dataset.k,el.dataset.id||null))mapFsClose();else mapFsOpen(el.dataset.k,el.dataset.id||null);return;}
  if(a==='map-fs-close'){mapFsClose();return;}
  if(a==='map-fs-world'){S.mapFs=null;mapFsExit();openMapAt(el.dataset.id);return;}
});
/* the whole Moon is a narrow band on a phone held upright: seen whole, it opens in full screen filling the screen, on the
   player's own colony, and is whole again after it unless they zoomed */
let SP_FS=null;
function spFsFill(k){
  const id=k==='moonchart'?'moon':k,B=SPB[id],v=(S.spV||(S.spV={}))[k]||(S.spV[k]={z:1,cx:B.W/2,cy:B.H/2}),de=document,big=de.fullscreenEnabled&&window.screen,x=(big?screen.width:innerWidth)/B.W,y=(big?screen.height:innerHeight)/B.H;
  if(v.z>1.01)return;SP_FS={k,was:{...v}};const C=k===id&&spMyCol(B);if(C){v.cx=spX(B,C.c);v.cy=spY(B,C.c);}SP_FS.z=v.z=clamp(Math.max(x,y)/Math.min(x,y),1,SP_MAXZ);
}
/* a button in the panel beside the Moon can lead to another part of the Space page, without the map: full screen ends there */
render=(f=>function(){if(SP_FS&&!mapFsOn('space',SP_FS.k)){const v=S.spV[SP_FS.k];if(v.z===SP_FS.z)Object.assign(v,SP_FS.was);SP_FS=null;}const r=f.apply(this,arguments);if(S.mapFs&&S.mapFs.kind==='space'&&!document.querySelector('.sp-wrap.is-full')){S.mapFs=null;mapFsExit();}document.documentElement.classList.toggle('map-full-open',!!S.mapFs);return r;})(render);
go=(f=>function(v){if(S.mapFs){S.mapFs=null;mapFsExit();}return f.apply(this,arguments);})(go);

/* ───────── saving soon, and other nations' private halves ───────── */
/* The actions another player waits for (a message, an offer, a declaration, a vote, a bid, a claim): what
   they commit reaches the region within SAVE_MIN instead of at the next SAVE_GAP. */
function soon(f){return function(){const c=commitNo,r=f.apply(this,arguments);
  if(r&&typeof r.then==='function')r.then(()=>{if(commitNo!==c)saveSoon();},()=>{});else if(commitNo!==c)saveSoon();return r;};}
sendDm=soon(sendDm);
proposeDeal=soon(proposeDeal);acceptDeal=soon(acceptDeal);declineDeal=soon(declineDeal);cancelDeal=soon(cancelDeal);
declareWar=soon(declareWar);attack=soon(attack);offerPeace=soon(offerPeace);withdrawPeace=soon(withdrawPeace);
foundAlliance=soon(foundAlliance);inviteAllyBase=soon(inviteAllyBase);withdrawAlly=soon(withdrawAlly);joinAlliance=soon(joinAlliance);leaveAlliance=soon(leaveAlliance);
sendSpy=soon(sendSpy);cvLaunch=soon(cvLaunch);
asmEndorse=soon(asmEndorse);asmSupport=soon(asmSupport);asmVote=soon(asmVote);asmSubmit=soon(asmSubmit);asmWithdraw=soon(asmWithdraw);
asmAgenda=soon(asmAgenda);asmSetMsg=soon(asmSetMsg);asmResign=soon(asmResign);asmRejoin=soon(asmRejoin);
placeBid=soon(placeBid);c3Raise=soon(c3Raise);c3Withdraw=soon(c3Withdraw);flSend=soon(flSend);
writeClaims=soon(writeClaims);releaseClaims=soon(releaseClaims);foundCity=soon(foundCity);settle=soon(settle);rvBuildBridge=soon(rvBuildBridge);dspPost=soon(dspPost);

/* The region listens only to the shared half of each record (src/shim.js). The private half of another
   nation (its tallies, lore, intelligence, the stamps in its passport) is read when one of its pages is on
   screen: its page, museum, achievements, statistics or passport. Read again once it saved since, at
   most every NX_FRESH. */
const NX={},NX_FRESH=120000;let reshare=null;
/* The region's records, rebuilt only where they changed (Operation Initium Maxima, idea 5, 11 December 2026). The region's
   listener hands over every nation at every save in the region, and each used to be decoded (JSON.parse), normalised
   and audited again: work that grew with the square of the players online. rcDoc keeps each record's result by its
   version (src/shim.js, verOf: revision, save time, server time) and the nationx half it was joined with; a record
   whose version did not move is not even decoded. The player's own record is only compared with S.nation (ownLatest,
   syncOwnNation reads its own copy), so it is kept too, but a save not yet confirmed has a version of its own. Never
   kept: a record without a version (local play), and nothing longer than RCX_FULL (a full rebuild then, as before). */
const RCX={m:new Map(),sp:new Map(),at:0},RCX_FULL=300000;
function rcBegin(now){if(!(now-RCX.at<RCX_FULL)){RCX.m.clear();RCX.sp.clear();RCX.at=now;}}
function rcDoc(d,hid,make){
  const id=d.id,x=NX[id],xd=x&&x.d||null;let v='';try{v=typeof d.ver==='function'?d.ver():'';}catch(e){}
  if(v){if(hid)v+=':h';const h=RCX.m.get(id);if(h&&h.v===v&&h.xd===xd){RCX.hits++;return h;}}
  const c=make(d.data()||{},xd);c.v=v;c.xd=xd;RCX.made++;
  if(v)RCX.m.set(id,c);else RCX.m.delete(id);return c;
}
function rcSpace(d,make){
  let v='';try{v=typeof d.ver==='function'?d.ver():'';}catch(e){}
  if(v){const h=RCX.sp.get(d.id);if(h&&h.v===v)return h.a;}
  const a=make(d.data());if(v)RCX.sp.set(d.id,{v,a});else RCX.sp.delete(d.id);return a;
}
function rcEnd(seen,spSeen){for(const id of [...RCX.m.keys()])if(!seen.has(id))RCX.m.delete(id);for(const id of [...RCX.sp.keys()])if(!spSeen.has(id))RCX.sp.delete(id);}
/* the same keys holding the same objects */
function rcSame(a,b){if(!a||!b||a===b)return a===b;const ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;for(const k of ka)if(a[k]!==b[k]||!Object.prototype.hasOwnProperty.call(b,k))return false;return true;}
RCX.hits=0;RCX.made=0;
function nxJoin(raw,x){
  if(!raw||typeof raw!=='object'||!x||typeof x!=='object')return raw;const o=Object.assign({},x,raw);
  if(x.pp&&raw.pp&&typeof x.pp==='object'&&typeof raw.pp==='object')o.pp=Object.assign({},x.pp,raw.pp);return o;
}
function nxShown(){return [S.view==='visit'&&S.visit,S.view==='museum'&&S.museumFor,S.view==='achievements'&&S.achFor,S.view==='stats'&&S.statsFor,PPV.id].filter(Boolean);}
function nxWant(id){
  if(!id||S.mode==='local'||!S.db||id===S.uid||!S.world||!S.world[id])return;
  const c=NX[id],t=S.world[id].updatedAt||0;if(c&&(c.busy||c.t>=t||Date.now()-c.at<NX_FRESH))return;
  NX[id]=Object.assign(c||{},{busy:true});
  S.db.doc('nationx/'+id).get().then(s=>{NX[id]={t,at:Date.now(),d:s.exists?s.data():null};if(reshare)reshare();
    if(nxShown().includes(id)){render();if(PPV.id===id)ppViewDraw();}},
    ()=>{NX[id]={t,at:Date.now(),d:c&&c.d||null};});
}
render=(f=>function(){const r=f.apply(this,arguments);for(const id of nxShown())nxWant(id);return r;})(render);
ppViewOpen=(f=>function(id){const r=f.apply(this,arguments);nxWant(id);return r;})(ppViewOpen);

/* ───────── map development: city reach, transport and private expansion plans ───────── */
const MP_CITY_GROW=2,MP_CITY_MAX=3,MP_SEA_REACH=14,MP_PLAN_MAX=48,MP_NET_MAX=320;
/* a full network, and the words for it wherever a connection is offered or refused (Zatra, 4 Dec 2026: at 120 the Cities
   page still offered roads, and a tap said why only at the top of the page, out of sight). The owner raised the cap from
   120 to 320 the same day ("up the road limit to 320"): a city still takes only its best route bonus (since 21 Dec 2026,
   and a quarter of its second best of another kind: mpComboOf in 2026-12-21-infra-reach.js), so more routes
   mostly add their road hexes (MP_HEX_K of the yield of each hex a route works outside a boosted city). */
const mpNetFull=n=>(n&&Array.isArray(n.infra)?n.infra.length:0)>=MP_NET_MAX;
const MP_FULL_TXT=`Your transport network is full: ${MP_NET_MAX} connections, the most a nation can keep. Remove an old one on the Map, under Transport networks, to build another.`;
const MP_TYPES={road:{n:'Road',cost:{timber:2,goods:1},mins:15,bonus:0.04},rail:{n:'Railway',cost:{food:5,timber:6,iron:12,oil:5,goods:2},mins:30,bonus:0.10},sea:{n:'Shipping connection',cost:{timber:3,goods:2,oil:1},mins:20,bonus:0.06},bridge:{n:'Bridge',cost:{iron:18,timber:14,goods:10},mins:180,bonus:0.08},tunnel:{n:'Sea tunnel',cost:{iron:50,goods:30,oil:15,timber:20},mins:360,bonus:0.12},canal:{n:'Canal',cost:{goods:15,timber:12,iron:6,food:40},mins:120,bonus:0.08}};
/* Bridges connect owned land up to MP_BRIDGE steps apart, across land or water. */
const MP_BRIDGE=3,MP_SHIP_REACH=10,MP_WET=k=>k==='sea'||k==='bridge'||k==='tunnel';
/* sea tunnels (29 November 2026, the owner's): bored under at most MP_TUNNEL hexes of water, and nothing but water, between
   two hexes of the nation's own land, at a high price a hex. As with a bridge, neither end needs a city, a city at either
   end counts as on it (mpLiveCells gives its two ends), and it works while the nation holds both ends: what happens on the
   water above does not matter. A longer one, built with another nation, is a joint venture (JV_RULES.tunnel). */
/* a road may start at either end of one of the nation's bridges or sea tunnels, as at a city (mpMouth, 6 December 2026) */
const MP_TUNNEL=6,MP_HEXEND=k=>k==='bridge'||k==='tunnel',mpMouth=(n,c)=>(Array.isArray(n&&n.infra)?n.infra:[]).some(r=>r&&MP_HEXEND(r.k)&&(r.a===c||r.b===c));
const mpWetBy=c=>{for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&MAP.T[v]<2)return true;}return false;};
/* how far a nation's crossings reach (21 December 2026, the infrastructure buildings: 2026-12-21-infra-reach.js wraps the
   hooks below). mpReach(n,k): a bridge's hexes, a sea tunnel's hexes of water, a shipping connection's steps or a canal's
   length, the base (MP_BRIDGE, MP_TUNNEL, MP_SHIP_REACH, MP_CNL.len) plus what its buildings add (mpReachAdd), never past
   MP_RX_MAX. A route planned past the base carries the reach it was planned with (rx), so every viewer's cleaner
   (mpRouteShape) keeps it, and it keeps working when the building that let it be planned is lost. Here every hook does
   nothing, so code cut from this section on its own works as before. */
const MP_RX_MAX={bridge:6,tunnel:10,sea:17,canal:20};
function mpReachAdd(n,k){return 0;}
function mpReachBase(k){return k==='bridge'?MP_BRIDGE:k==='tunnel'?MP_TUNNEL:k==='sea'?MP_SHIP_REACH:k==='canal'?MP_CNL.len:0;}
function mpReach(n,k){const b=mpReachBase(k);let v=0;try{v=Math.max(0,Math.floor(+mpReachAdd(n,k)||0));}catch(e){v=0;}return Math.min(b+v,Math.max(b,MP_RX_MAX[k]||b));}
/* what a city gains from a route of kind k (x its holder, a its nation's city aggregate), and how a city on routes of
   several kinds adds them up ({kind: bonus}): the route's own bonus, and the best of them */
function mpCityBonus(k,ct,a,x){return MP_TYPES[k]?MP_TYPES[k].bonus:0;}
function mpComboOf(kb,x){let b=0;for(const k in kb)b=Math.max(b,kb[k]||0);return b;}
/* the share of MP_RAIL_IRON a hex of railway r takes a day (1: all of it), and what a route's hexes yield (MP_HEX_K) */
function mpTrackK(r,T,hi,byCell,x){return 1;}
function mpHexK(a,x){return MP_HEX_K;}
/* the record fields a route planned with this preview carries: rx past the base reach; pw built under the Public Works Act
   (its time is cut by MP_PW_FAST, which mpBuildMs allows) */
const MP_PW_FAST=0.25,MP_PW_CHEAP=0.1;
const mpRecX=p=>Object.assign({},p&&p.rx?{rx:p.rx}:null,p&&p.pw?{pw:1}:null);
/* railways (2026-11-22, the owner's food, timber and iron sinks): a railway's sleepers cost timber as well as its iron
   rails, an old road can be relaid as a railway for MP_RAIL_UP a hex (its roadbed is already paid for), and every hex
   of working track takes MP_RAIL_IRON iron a day to keep up (building upkeep, shown on a line of its own). Since
   2026-12-26 a hex takes the owner's higher price either way; a new railway pays 2 goods a hex on top of a relaid road */
const MP_RAIL_UP={food:5,timber:6,iron:12,oil:5},MP_RAIL_IRON=0.1;
const mpCell=c=>Number.isInteger(c)&&c>=0&&c<MAP.N;
const mpRadius=p=>p>=MP_CITY_GROW?MP_CITY_MAX:CITY_DISTRICT;
function mpAssignDistricts(all,T,radius){
  const best=new Map();for(const ct of all)ct.dist=[];
  all.forEach((ct,ci)=>{if(!ct.active)return;for(const [c,d] of ringCells(ct.c,radius(ct))){if(T.owner[c]!==ct.hi||MAP.T[c]<2)continue;const b=best.get(c);if(!b||d<b[0])best.set(c,[d,ci]);}});
  for(const [c,[,ci]] of best)all[ci].dist.push(c);
}
/* Population uses the established two-hex catchment, not the extra production ring it unlocks. */
function mpCityPopulations(T,all,now){
  const out=new Map(),groups=new Map();for(const ct of all){if(!ct.active)continue;if(!groups.has(ct.hi))groups.set(ct.hi,[]);groups.get(ct.hi).push(ct);}
  for(const [hi,cs] of groups){const x=T.list[hi],urb=cpUrban(x.n,cs.length,x.id)/100,qs=[];let own=null,sum=0,mx=0;
    for(const ct of cs){const mine=ct.cap&&ct.fid===x.id,q={ct,w:cpW(cpIn(ct,now,mine))*(ct.cap&&!mine?1.3:1)};qs.push(q);if(mine)own=q;else{sum+=q.w;mx=Math.max(mx,q.w);}}
    if(own)own.w=Math.max(1.5*own.w+0.3*sum,1.15*mx);const tot=qs.reduce((s,q)=>s+q.w,0)||1;
    for(const q of qs)out.set(q.ct,urb*q.w/tot*Math.max(0,x.pop||0));
  }return out;
}
/* The people a city's reach is judged by (VIT-V8A95, 2 January 2027): its share of the nation as above, or the people who
   live there now where they are more. The map panel and the city's page show the second (cpPop), which also counts those
   still arriving and the people a city kept when it changed hands, so a city shown well past two million could stay at
   two hexes. People of the place (1090-general-staff.js) fills this in. cityState asks it, so it must not ask cityState. */
function mpReachPeople(T,all,now,pops){return pops;}
const mpAdjacent=(a,b)=>{for(let d=0;d<6;d++)if(MAP.nbr[a*6+d]===b)return true;return false;};
function mpLandPath(T,hi,a,b,max=64){
  if(!mpCell(a)||!mpCell(b)||a===b||T.owner[a]!==hi||T.owner[b]!==hi||MAP.T[a]<2||MAP.T[b]<2)return null;
  const prev=new Map([[a,-1]]),q=[[a,0]];for(let i=0;i<q.length;i++){const [c,dist]=q[i];if(dist>=max)continue;
    for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||prev.has(v)||T.owner[v]!==hi||MAP.T[v]<2)continue;prev.set(v,c);if(v===b){const path=[v];while(path[0]!==a)path.unshift(prev.get(path[0]));return path;}q.push([v,dist+1]);}}
  return null;
}
/* Shortest bridge between owned land hexes, over water or owned land. */
function mpBridgePath(T,hi,a,b,R=MP_BRIDGE){
  if(!mpCell(a)||!mpCell(b)||a===b||hexDist(a,b)>R||MAP.T[a]<2||MAP.T[b]<2||T.owner[a]!==hi||T.owner[b]!==hi)return null;
  const prev=new Map([[a,-1]]),q=[[a,0]];
  for(let i=0;i<q.length;i++){const [c,dist]=q[i];if(dist>=R)continue;
    for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||prev.has(v)||(MAP.T[v]>=2&&T.owner[v]!==hi))continue;prev.set(v,c);
      if(v===b){const path=[v];while(path[0]!==a)path.unshift(prev.get(path[0]));return path;}q.push([v,dist+1]);}}
  return null;
}
/* Shortest sea tunnel between two owned land hexes: under water the whole way, at least one hex of it and MP_TUNNEL at most. */
function mpTunnelPath(T,hi,a,b,W=MP_TUNNEL){
  if(!mpCell(a)||!mpCell(b)||a===b||hexDist(a,b)>W+1||MAP.T[a]<2||MAP.T[b]<2||T.owner[a]!==hi||T.owner[b]!==hi)return null;
  const prev=new Map([[a,-1]]),q=[[a,0]];
  for(let i=0;i<q.length;i++){const [c,wet]=q[i];
    for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||prev.has(v))continue;
      if(v===b){if(!wet)continue;prev.set(v,c);const path=[v];while(path[0]!==a)path.unshift(prev.get(path[0]));return path;}
      if(MAP.T[v]>=2||wet>=W)continue;prev.set(v,c);q.push([v,wet+1]);}}
  return null;
}
/* canals (7 December 2026, the owner's: "allow nations from 30m people to dig canals, max 15 hexes, add 55m a 2nd canal,
   and at 100m a 3rd canal, if a canal stops at a border the other nation gets an edict and can also continue the canal if
   he meets all the requirements"). A canal is dug through the nation's own land, MP_CNL.len hexes at most, end to end. It
   starts from water (a hex beside the sea or a lake, or on a river), from an end of one of the nation's own canals, or
   from its border beside the end of a neighbour's canal it has agreed to dig on (n.cnl.ok, the edict "A Canal at the
   Border", in the canals section further down). How many a nation may keep goes by its people (MP_CNL.tiers: 1 from 30
   million, 2 from 55, 3 from 100); one dug when it was bigger stays. Otherwise it is a route like a road: a city on it
   gains MP_TYPES.canal.bonus, its hexes count as route hexes, it joins networks, and the land along it is watered
   (MP_CNL.irr, further down). The numbers other than the owner's three are mine: tune them freely. */
const MP_CNL={len:15,tiers:[[30,1],[55,2],[100,3]],irr:0.25};
const cnlCap=pop=>{let k=0;for(const [p,c] of MP_CNL.tiers)if(pop>=p)k=c;return k;};
const cnlNext=pop=>MP_CNL.tiers.find(([p])=>pop<p)||null;
const cnlOf=n=>(Array.isArray(n&&n.infra)?n.infra:[]).filter(r=>r&&r.k==='canal');
const cnlPop=n=>{try{return typeof popNow==='function'?popNow(n):Math.max(0,+(n&&n.pop)||0);}catch(e){return Math.max(0,+(n&&n.pop)||0);}};
/* why this nation may not dig another canal now ('' when it may) */
function cnlRoomWhy(n){
  const pop=cnlPop(n),cap=cnlCap(pop),have=cnlOf(n).length,nx=cnlNext(pop),M=v=>Math.round(v)+' million';
  if(!cap)return `Canals open at ${M(MP_CNL.tiers[0][0])} people. ${(n&&n.name)||'Your nation'} has ${typeof fmtPop==='function'?fmtPop(pop):M(pop)}.`;
  if(have>=cap)return `At its size ${(n&&n.name)||'your nation'} may keep ${cap===1?'one canal':cap+' canals'}, and has ${have===1?'it':'them'}.${nx?` A ${nx[1]===2?'second':'third'} opens at ${M(nx[0])} people.`:''} Remove one under Transport to dig another.`;
  return '';
}
/* a hex a canal may start from by water: beside the sea or a lake, or on a river */
function cnlWet(c){if(!mpCell(c)||MAP.T[c]<2)return false;if(mpWetBy(c))return true;try{return typeof riverOf==='function'&&!!riverOf(c);}catch(e){return false;}}
/* the ends of the nation's own canals on land it holds */
function cnlEnds(T,hi,n){const out=new Set();for(const r of cnlOf(n))if(r.reg===REG.id)for(const c of [r.a,r.b])if(mpCell(c)&&T.owner[c]===hi&&MAP.T[c]>=2)out.add(c);return out;}
/* the ends of neighbours' canals this nation has agreed to dig on from (n.cnl.ok), still dug and still theirs: each hex of
   its own land beside one, with whose canal it is */
function cnlJoins(T,hi,n,now=Date.now()){
  const out=new Map(),ok=n&&n.cnl&&Array.isArray(n.cnl.ok)?n.cnl.ok:[];
  for(const q of ok){if(!q||(q.reg&&q.reg!==REG.id))continue;const j=T.byId[q.nb];if(j===undefined||j===hi)continue;const x=T.list[j];if(!x||x.npc)continue;
    const raw=cnlOf(x.n).find(r=>r.id===q.id),r=raw&&mpRouteShape(raw);if(!r||r.reg!==REG.id||!(r.d<=now)||(r.a!==q.e&&r.b!==q.e)||T.owner[q.e]!==j||MAP.T[q.e]<2)continue;
    for(let d=0;d<6;d++){const v=MAP.nbr[q.e*6+d];if(v>=0&&T.owner[v]===hi&&MAP.T[v]>=2&&!out.has(v))out.set(v,{nb:q.nb,nbn:String(x.n.name||''),id:q.id,e:q.e});}}
  return out;
}
/* why a canal may not start at c ('' when it may) */
function cnlOriginWhy(T,hi,n,c){
  if(!mpCell(c)||T.owner[c]!==hi||MAP.T[c]<2)return 'Choose an origin on land you hold.';
  if(cnlWet(c)||cnlEnds(T,hi,n).has(c)||cnlJoins(T,hi,n).has(c))return '';
  return 'A canal starts from water: a hex beside the sea or a lake, or on a river. It may also start at an end of one of your canals, or at your border beside a neighbour’s canal you have agreed to dig on.';
}
/* every hex a canal may start from, joins and canal ends first */
function cnlOrigins(T,hi,n){
  const ends=cnlEnds(T,hi,n),joins=cnlJoins(T,hi,n),out=[...joins.keys(),...[...ends].filter(c=>!joins.has(c))];
  for(let c=0;c<MAP.N;c++)if(T.owner[c]===hi&&!ends.has(c)&&!joins.has(c)&&cnlWet(c))out.push(c);
  return out;
}
function cnlOriginLabel(T,hi,n,c){
  const j=cnlJoins(T,hi,n).get(c);if(j)return `${terrName(c)} (the border, by ${j.nbn||'a neighbour'}’s canal)`;
  if(cnlEnds(T,hi,n).has(c))return `${terrName(c)} (end of one of your canals)`;
  return `${terrName(c)} (${mpWetBy(c)?'beside the water':'on a river'})`;
}
/* the shortest canal through the nation's own land, MP_CNL.len hexes at most */
const cnlPath=(T,hi,a,b,L=MP_CNL.len)=>mpLandPath(T,hi,a,b,L-1);
const MP_SEA_CACHE=new Map();
function mpSeaReach(a,reach=MP_SEA_REACH){
  const key=RECL.sig+'|'+a+'|'+reach,hit=MP_SEA_CACHE.get(key);if(hit)return hit;
  const ends=new Map(),seen=new Set([a]),q=[[a,[a]]];if(!mpCell(a)||MAP.T[a]<2)return ends;
  for(let i=0;i<q.length;i++){const [c,path]=q[i];if(path.length-1>=reach)continue;
    for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||v===a)continue;const next=path.concat(v);
      if(MAP.T[v]>=2){if(path.length>1&&!ends.has(v))ends.set(v,next);continue;}
      if(!seen.has(v)){seen.add(v);q.push([v,next]);}}}
  if(MP_SEA_CACHE.size>120)MP_SEA_CACHE.clear();MP_SEA_CACHE.set(key,ends);return ends;
}
function mpHarbours(T){
  const hi=T.byId[myId()],now=Date.now(),out=[];if(hi===undefined)return out;
  for(const x of T.list)for(const c of x.npc?npcCities(x.id).filter(c=>!(typeof npcGone==='function'&&npcGone(x.id,c))):cityList(x.n)){
    if(T.owner[c.c]!==hi||!(x.id===myId()||T.occ?.[c.c]===1)||!isCoastal(c.c))continue;
    const done=x.npc?(c.b||[]).includes('harbour'):(c.b||[]).some(b=>b.k==='harbour'&&b.d<=now);
    if(done)out.push({c:c.c,id:c.id,nm:cityLabel(x.n,c)});
  }return out;
}
/* how far a harbour reaches across water to claim land: 16 hexes, 20 with a navy (the Blue-Water Navy law), since the
   landing parties (27 November 2026; 14 and 16 before). Shipping routes keep MP_SEA_REACH */
const MP_CLAIM_REACH=16,MP_NAVY_REACH=20;
function mpHarbourReach(n){return pol(n).navalFleet?MP_NAVY_REACH:MP_CLAIM_REACH;}
/* free shores a completed harbour reaches across water: another island, or the far side of a bay on your own coast
   (land that already touches yours is claimed the ordinary way, so it is left out) */
function mpHarbourFrontier(T){
  const out=new Map(),hi=T.byId[myId()],reach=mpHarbourReach(S.nation);
  const touches=c=>{for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v>=0&&T.owner[v]===hi)return true;}return false;};
  for(const ct of mpHarbours(T))for(const [c,path] of mpSeaReach(ct.c,reach)){
    if(out.has(c)&&out.get(c).path.length<=path.length)continue;
    if(!freeCell(T,c)||touches(c))continue;
    out.set(c,{city:ct,path});
  }return out;
}
function mpClaimSequence(T,input){
  const hi=T.byId[myId()],taken=new Set(),cells=[],blocked=[];if(hi===undefined)return {cells,blocked:[{why:'Settle on the map first.'}],cost:0};
  const sea=mpHarbourFrontier(T);
  for(const c of input){if(!mpCell(c)){blocked.push({c,why:'This location no longer exists.'});continue;}if(taken.has(c)||T.owner[c]===hi)continue;
    if(!freeCell(T,c)){blocked.push({c,why:T.owner[c]>=0?'Another nation holds this hex.':'This hex cannot be claimed.'});continue;}
    let joins=sea.has(c);for(let d=0;!joins&&d<6;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&(T.owner[nb]===hi||taken.has(nb)))joins=true;}
    if(!joins){blocked.push({c,why:`Connect this hex to your land, an earlier planned hex, or a harbour within ${mpHarbourReach(S.nation)} hexes across water.`});continue;}
    taken.add(c);cells.push(c);
  }return {cells,blocked,cost:cells.length};
}
function mpRouteShape(r){
  /* rx: the reach a route was planned with past the base (an infrastructure building's), MP_RX_MAX at most */
  const rx=r&&Number.isInteger(r.rx)&&r.rx>mpReachBase(r.k)&&r.rx<=(MP_RX_MAX[r.k]||0)?r.rx:0;
  if(!r||!Object.hasOwn(MP_TYPES,r.k)||typeof r.id!=='string'||r.id.length>60||!mpCell(r.a)||!mpCell(r.b)||r.a===r.b||!Array.isArray(r.path)||r.path.length<2||r.path.length>(r.k==='sea'?Math.max(MP_SEA_REACH,rx)+1:r.k==='bridge'?Math.max(MP_BRIDGE,rx)+1:r.k==='tunnel'?Math.max(MP_TUNNEL,rx)+2:r.k==='canal'?Math.max(MP_CNL.len,rx):65)||(r.k==='tunnel'&&r.path.length<3))return null;
  if(r.path[0]!==r.a||r.path.at(-1)!==r.b||!r.path.every(mpCell)||new Set(r.path).size!==r.path.length||r.path.some((c,i)=>i&&!mpAdjacent(r.path[i-1],c)))return null;
  if(!Number.isFinite(r.t)||r.t<=0||!Number.isFinite(r.d)||r.d<r.t+mpBuildMs(r)||r.d-r.t>7*DAY||!REG_BY_ID[r.reg])return null;
  const o={id:r.id,k:r.k,a:r.a,b:r.b,path:r.path.slice(),t:r.t,d:r.d,reg:r.reg};if(rx)o.rx=rx;if(r.pw===1)o.pw=1;return o;
}
/* the shortest a route of this length takes to build, in real time: its span of the route's own region's time
   (regionMs), as every builder stamps it (d: now + regMs(ms)). The Forbidden Reach builds four times as fast; read
   on the real clock, every route built there since its clock (part 0, PR 9b) was too quick, so each load of the
   record dropped them all (FR-VIT-HWCM, 13 Dec 2026). */
function mpBuildMs(r){
  /* a route built under the Public Works Act (pw) goes up MP_PW_FAST sooner */
  const ms=(r.path.length-1)*MP_TYPES[r.k].mins*60000*(r.pw===1?1-MP_PW_FAST:1);
  return typeof regionMs==='function'?regionMs(r.reg,ms):ms;
}
function mpRouteStatus(r,T,hi,byCell,now=Date.now()){
  if(!r||hi===undefined)return 'Unavailable';const own=T.list[hi],a=byCell.get(r.a);
  /* a computer nation's routes are in the region it is (frNpcRoutes, the Forbidden Reach's) */
  if(r.reg!==REG.id||r.reg!==(own.npc?REG.id:own.n.reg))return 'In another region';
  if(!MP_HEXEND(r.k)&&r.k!=='canal'&&(!a||!a.active||a.hi!==hi)&&!(r.k==='road'&&!a&&mpMouth(own.n,r.a)))return 'Origin city lost';
  if(r.k==='rail'&&!a.done.includes('rail'))return 'Needs its railway station';
  if(r.k==='sea'&&!a.done.includes('harbour'))return 'Needs its harbour';
  if(r.k==='tunnel'){const ok=c=>MAP.T[c]>=2&&T.owner[c]===hi;return !ok(r.a)||!ok(r.b)?'Connection cut':r.d>now?'Under construction':'Active';}
  if(r.k==='bridge'){if(r.path.some((c,i)=>i>0&&i<r.path.length-1?MAP.T[c]>=2&&T.owner[c]!==hi:MAP.T[c]<2||T.owner[c]!==hi))return 'Connection cut';return r.d>now?'Under construction':'Active';}
  if(r.path.some((c,i)=>r.k==='sea'&&i>0&&i<r.path.length-1?MAP.T[c]>=2:MAP.T[c]<2||T.owner[c]!==hi))return r.k!=='sea'&&mpLiveCells(r,T,hi).length>1?(r.d>now?'Under construction':'Partly cut'):'Connection cut';
  return r.d>now?'Under construction':'Active';
}
/* the hexes of a road or railway still joined to one of its ends: walk in from each end until the first hex the nation
   no longer holds (or that is no longer land). A whole route gives every hex; a sea lane is all or nothing. */
function mpLiveCells(r,T,hi){
  const P=r&&Array.isArray(r.path)?r.path:[],ok=c=>MAP.T[c]>=2&&T.owner[c]===hi;
  if(r.k==='bridge')return P.length&&P.every((c,i)=>i===0||i===P.length-1?ok(c):MAP.T[c]<2||T.owner[c]===hi)?[P[0],P[P.length-1]]:[];
  if(r.k==='tunnel')return P.length>2&&ok(P[0])&&ok(P[P.length-1])?[P[0],P[P.length-1]]:[];
  if(r.k==='sea')return P.length&&P.every((c,i)=>i===0||i===P.length-1?ok(c):MAP.T[c]<2)?[P[0],P[P.length-1]]:[];
  let i=0;while(i<P.length&&ok(P[i]))i++;if(i===P.length)return P.slice();
  let j=P.length;while(j>i&&ok(P[j-1]))j--;
  return P.slice(0,i).concat(P.slice(j));
}
/* how much of its own yield a road or railway hex that no city works adds */
const MP_HEX_K=0.1;
function mpNetworkBonuses(T,all,agg,now){
  const byCell=new Map(all.filter(c=>c.active).map(c=>[c.c,c]));for(const ct of all){delete ct.transportBonus;delete ct.tbK;delete ct.roadHexes;}
  T.list.forEach((x,hi)=>{const a=agg[hi],kinds=new Map(),hexes=new Set(),track=new Map();for(const raw of (Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX)){
    const r=mpRouteShape(raw),st=r&&mpRouteStatus(r,T,hi,byCell,now);if(st!=='Active'&&st!=='Partly cut')continue;
    /* every city the route passes through is on it, not only its two ends; it keeps the best of each kind (mpCityBonus) */
    const tk=r.k==='rail'?mpTrackK(r,T,hi,byCell,x):0;
    for(const cell of mpLiveCells(r,T,hi)){if(r.k==='rail'&&!(track.get(cell)>=tk))track.set(cell,tk);const ct=byCell.get(cell);if(ct&&ct.hi===hi){const kb=kinds.get(ct)||{};kb[r.k]=Math.max(kb[r.k]||0,mpCityBonus(r.k,ct,a,x));kinds.set(ct,kb);}else if(!MP_WET(r.k))hexes.add(cell);}}
    const bonuses=new Map([...kinds].map(([ct,kb])=>[ct,mpComboOf(kb,x)]));
    a.transportArmy=Math.min(0.06,bonuses.size*0.02);
    /* working track takes iron to keep up (MP_RAIL_IRON a hex, a hex shared by two lines counted once, at the dearer
       line's share: mpTrackK) */
    if(track.size&&!x.npc&&a.up){let k=0,half=0;for(const v of track.values()){k+=v;if(v<1)half++;}a.railHx=track.size;a.railHalf=half;a.railUp=k*MP_RAIL_IRON;a.up.iron=(a.up.iron||0)+a.railUp;}
    const pol=(res,v)=>{for(const k in RES_POL)if(x.n.policies?.[k]&&RES_POL[k][res])v*=lawRes(x.n,k,res);return v;};
    for(const [ct,bonus] of bonuses){ct.transportBonus=bonus;ct.tbK=kinds.get(ct);for(const res of RES){const Y=CELL_RES[res];const land=pol(res,Y?ct.dist.reduce((s,c)=>s+Y[c],0):0);const local=Math.max(0,land+(ct.buildOutput?.[res]||0));if(local)a.add[res]=(a.add[res]||0)+local*bonus;}}
    /* road and railway hexes outside a boosted city's worked land produce a little more of their own yield */
    const boosted=new Set();for(const ct of bonuses.keys())for(const c of ct.dist||[])boosted.add(c);
    const own=[...hexes].filter(c=>!boosted.has(c));
    const hk=mpHexK(a,x);for(const res of RES){const Y=CELL_RES[res];if(!Y)continue;const v=pol(res,own.reduce((s,c)=>s+Y[c],0))*hk;if(v>0)a.add[res]=(a.add[res]||0)+v;}
    for(const ct of all)if(ct.hi===hi&&!ct.npc)ct.roadHexes=own.length;
  });
}
function mpRoutePreview(T,k,a,b,mouths){
  const hi=T.byId[myId()],ct=cityState(T).byCell.get(a),type=MP_TYPES[k];
  if(!type||hi===undefined)return {why:'Choose a valid connection.'};
  if(mpNetFull(S.nation))return {why:MP_FULL_TXT};
  /* a road may also start at an end of one of the nation's bridges or sea tunnels, or of one being planned (mouths) */
  const mouth=k==='road'&&!(ct&&ct.active&&ct.hi===hi)&&(!!(mouths&&mouths.has(a))||(S.nation.infra||[]).some(r=>r&&MP_HEXEND(r.k)&&(r.a===a||r.b===a)))&&T.owner[a]===hi&&MAP.T[a]>=2;
  if(k==='canal'){const w=cnlRoomWhy(S.nation)||cnlOriginWhy(T,hi,S.nation,a);if(w)return {why:w};}
  else if(MP_HEXEND(k)?( !mpCell(a)||T.owner[a]!==hi||MAP.T[a]<2):(!mouth&&(!ct||!ct.active||ct.hi!==hi)))return {why:MP_HEXEND(k)?'Choose an origin on land you hold.':k==='road'?'Choose one of your cities, or an end of one of your bridges or sea tunnels, as the origin.':'Choose one of your cities as the origin.'};
  if(!mpCell(b)||T.owner[b]!==hi||MAP.T[b]<2)return {why:'Choose a destination on land you hold.'};
  if(k==='rail'&&!ct.done.includes('rail'))return {why:'Complete a Railway Station in the origin city first.'};
  if(k==='sea'&&!ct.done.includes('harbour'))return {why:'Complete a coastal Harbour in the origin city first.'};
  /* how far this nation's crossings reach (mpReach: the base, and its infrastructure buildings) */
  const R=mpReach(S.nation,k);
  if(k==='bridge'&&hexDist(a,b)>R)return {why:`A bridge can reach at most ${R} hexes away.`};
  if(k==='tunnel'&&hexDist(a,b)>R+1)return {why:`A sea tunnel runs under at most ${R} hexes of water, so it reaches at most ${R+1} hexes away.`};
  const path=k==='sea'?mpSeaReach(a,R).get(b):k==='bridge'?mpBridgePath(T,hi,a,b,R):k==='tunnel'?mpTunnelPath(T,hi,a,b,R):k==='canal'?cnlPath(T,hi,a,b,R):mpLandPath(T,hi,a,b);
  if(!path)return {why:k==='canal'?`No canal joins these hexes: it runs through your own land, ${R} hexes at most from end to end.`:k==='tunnel'?`No sea tunnel joins these hexes: it must run under water the whole way, ${R} hexes of it at most.`:k==='bridge'?`No bridge route connects these hexes within ${R} steps.`:k==='sea'?`No water route reaches that coast within ${R} steps.`:'No route through your own land connects these locations (maximum 64 steps).'};
  if((S.nation.infra||[]).some(r=>r.k===k&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a))))return {why:'That connection already exists.'};
  /* the Public Works Act (pw): every route goes up MP_PW_FAST sooner, and a bridge or sea tunnel costs MP_PW_CHEAP less */
  const pw=!!(S.nation.policies&&S.nation.policies.publicWorks),off=pw&&MP_HEXEND(k)?1-MP_PW_CHEAP:1;
  const steps=path.length-1,cost=Object.fromEntries(Object.entries(type.cost).map(([r,v])=>[r,off<1?Math.ceil(v*steps*off):v*steps]));
  const o={path,cost,ms:steps*type.mins*60000*(pw?1-MP_PW_FAST:1),steps,ct,type};if(pw)o.pw=1;
  /* past the base reach, the route carries the reach it was planned with (rx), so mpRouteShape keeps it */
  const lim=k==='sea'?MP_SEA_REACH+1:k==='bridge'?MP_BRIDGE+1:k==='tunnel'?MP_TUNNEL+2:k==='canal'?MP_CNL.len:Infinity;if(path.length>lim)o.rx=R;
  return o;
}
NORM_HOOKS.push((n,d)=>{
  const seen=new Set();if(Array.isArray(d.infra)){n.infra=[];for(const raw of d.infra.slice(0,MP_NET_MAX*2)){const r=mpRouteShape(raw);if(!r||r.reg!==n.reg)continue;const key=r.k+':'+Math.min(r.a,r.b)+':'+Math.max(r.a,r.b);if(seen.has(key))continue;seen.add(key);n.infra.push(r);if(n.infra.length>=MP_NET_MAX)break;}if(!n.infra.length)delete n.infra;}
  const p=d.mapPlan;if(p&&p.reg===n.reg&&REG_BY_ID[p.reg]&&Array.isArray(p.cells)){n.mapPlan={reg:p.reg,cells:[...new Set(p.cells.filter(mpCell))].slice(0,MP_PLAN_MAX)};}
});
function mpDraft(){if(!S.mpDraft||S.mpDraftReg!==REG.id){S.mpDraftReg=REG.id;S.mpDraft=S.nation?.mapPlan?.reg===REG.id?S.nation.mapPlan.cells.slice():[];}return S.mpDraft;}
function mpPlanClick(c){if(!pgAvailable(S.nation,'map'))return;
  const a=mpDraft(),i=a.indexOf(c);S.mpMsg='';if(i>=0){a.splice(i,1);return;}
  if(a.length>=MP_PLAN_MAX){S.mpMsg='A plan can contain up to 48 hexes.';return;}
  const p=mpClaimSequence(territory(),a.concat(c));if(p.blocked.length){S.mpMsg=p.blocked.at(-1).why;return;}if(!p.cells.includes(c)){S.mpMsg='You already hold that hex.';return;}a.push(c);
}
function mpSavePlan(){if(!pgAvailable(S.nation,'map'))return;const n=clone(S.nation);n.mapPlan={reg:REG.id,cells:mpDraft().slice()};commit(n);saveSoon();S.mpMsg='Plan saved. It will follow your nation across devices.';render();}
function mpApplyPlan(){if(!pgAvailable(S.nation,'map'))return;const p=mpClaimSequence(territory(),mpDraft());if(p.blocked.length||!p.cost||p.cost>landCredits(S.nation)){S.mpMsg=p.blocked[0]?.why||'You need enough land credits to claim the whole remaining plan.';render();return;}
  if(writeClaims(p.cells,`${S.nation.name} claimed ${p.cost} planned ${p.cost===1?'hex':'hexes'}.`,false,true)){S.mpDraft=[];S.mpMsg='Expansion complete.';render();}}
function mpBuildRoute(){if(!pgAvailable(S.nation,'map'))return;
  const n=S.nation,T=territory(),k=S.mpKind||'road',p=mpRoutePreview(T,k,S.mpFrom,S.mpTo),now=Date.now();S.mpMsg='';
  const no=t=>{S.mpMsg=t;render();toast(t);};
  if(p.why){no(p.why);return;}if(mpNetFull(n)){no(MP_FULL_TXT);return;}
  const stock=stockNow(n,now),short=lacking(p.cost,stock);if(short.length){no('You need '+list(short)+'.');return;}
  const next=clone(n);for(const r of RES)stock[r]-=p.cost[r]||0;next.stock=roundStock(stock);next.stockAt=now;next._stockSet=true;
  const r={id:'net-'+now.toString(36)+'-'+(n.infra||[]).length,k,a:S.mpFrom,b:S.mpTo,path:p.path,t:now,d:now+regMs(p.ms),reg:REG.id,...mpRecX(p)};next.infra=(next.infra||[]).concat(r);
  commit(next);saveSoon();S.mpFrom=null;S.mpTo=null;S.mpMsg=p.type.n+' construction started.';render();
}
function mpRemoveRoute(id){const n=clone(S.nation);n.infra=(n.infra||[]).filter(r=>r.id!==id);if(!n.infra.length)delete n.infra;commit(n);saveSoon();S.mpMsg='Connection removed. Spent construction materials are not refunded.';render();}
function mpMapToolbar(){if(!pgAvailable(S.nation,'map'))return '';return `<div class="mp-map-toolbar row" aria-label="Map tools"><button class="btn${S.mpMode==='plan'?'':' ghost'}" data-act="mp-mode" data-v="plan" aria-pressed="${S.mpMode==='plan'}">Plan expansion</button><button class="btn${S.mpMode==='transport'?'':' ghost'}" data-act="mp-mode" data-v="transport" aria-pressed="${S.mpMode==='transport'}">Transport networks</button>${S.mpMode?'<button class="btn ghost" data-act="mp-mode" data-v="">Return to normal map</button>':''}</div>`;}
function mpPlanHTML(T){
  const draft=mpDraft(),p=mpClaimSequence(T,draft),cr=landCredits(S.nation),facts=blockFacts(p.cells),owned=draft.length-p.cells.length-p.blocked.length;
  return `<section class="mp-tool"><h2 class="mp-h">Plan your expansion</h2><p>Select connected free hexes on the map in the order you want to claim them. Select a planned hex again to remove it. Saving a plan spends no credits. Automatic land spending on this device pauses while you plan.</p><dl class="mp-dl"><div><dt>Remaining cost</dt><dd>${p.cost} land ${p.cost===1?'credit':'credits'}</dd></div><div><dt>Available</dt><dd>${cr} land ${cr===1?'credit':'credits'}</dd></div><div><dt>Base yield per day</dt><dd>${esc(list(facts.y))||'None yet'}</dd></div>${owned?`<div><dt>Already yours</dt><dd>${owned} hexes, no extra cost</dd></div>`:''}</dl>${p.blocked.length?`<p class="err">${esc(p.blocked[0].why)} Remove blocked steps or adjust the plan.</p>`:''}${p.cost>cr?'<p class="hint">Save this plan for later, or remove steps until it fits your credits.</p>':''}<ol class="mp-steps">${draft.map((c,i)=>`<li><span>${i+1}. ${esc(terrName(c))} · ${esc(landName(c))}${p.blocked.some(b=>b.c===c)?' · blocked':''}</span><button class="linkish small" data-act="mp-drop" data-c="${c}" aria-label="Remove step ${i+1}">Remove</button></li>`).join('')}</ol><div class="row"><button class="btn" data-act="mp-apply"${!p.cost||p.blocked.length||p.cost>cr?' disabled':''}>Claim plan (${p.cost} ${p.cost===1?'credit':'credits'})</button><button class="btn ghost" data-act="mp-save">Save for later</button><button class="linkish" data-act="mp-clear">Clear draft</button><button class="linkish" data-act="mp-load">Load saved plan</button></div><p class="hint">A shore across the water, on an island or the far side of a bay, can start a plan when a completed coastal harbour reaches it across at most ${mpHarbourReach(S.nation)} hexes of water${pol(S.nation).navalFleet?' (16 with your navy)':' (16 with a navy)'}. Each claimed hex still costs one land credit. Production bonuses apply only once land is claimed.</p></section>`;
}
function mpTransportHTML(T){
  const hi=T.byId[myId()],CS=cityState(T),cities=CS.all.filter(c=>c.active&&c.hi===hi),kind=S.mpKind||'road';
  const preview=S.mpFrom!=null&&S.mpTo!=null?mpRoutePreview(T,kind,S.mpFrom,S.mpTo):null,stock=stockNow(S.nation,Date.now());
  const origins=kind==='canal'?cnlOrigins(T,hi,S.nation):MP_HEXEND(kind)?[...T.owner.keys()].filter(c=>T.owner[c]===hi&&MAP.T[c]>=2&&(kind!=='tunnel'||mpWetBy(c))):cities.map(c=>c.c).concat(kind==='road'?mpMouthCells(T,hi,S.nation).filter(c=>!CS.byCell.has(c)):[]);
  const destinations=S.mpFrom==null?[]:[...T.owner.keys()].filter(c=>T.owner[c]===hi&&MAP.T[c]>=2&&c!==S.mpFrom&&(kind!=='tunnel'||(hexDist(S.mpFrom,c)<=mpReach(S.nation,'tunnel')+1&&mpWetBy(c)))&&(kind!=='canal'||hexDist(S.mpFrom,c)<mpReach(S.nation,'canal'))).sort((a,b)=>hexDist(S.mpFrom,a)-hexDist(S.mpFrom,b)||a-b);
  const rows=(S.nation.infra||[]).map(r=>{const status=mpRouteStatus(r,T,hi,CS.byCell),ct=CS.byCell.get(r.a),dest=CS.byCell.get(r.b);return `<li><div><b>${esc(MP_TYPES[r.k]?.n||'Connection')}</b><span>${esc(ct?.nm||(MP_HEXEND(r.k)||r.k==='canal'||mpMouth(S.nation,r.a)?terrName(r.a):'Former city'))} → ${esc(dest?.nm||terrName(r.b))}</span><span class="hint">${esc(status)}${status==='Under construction'?' · '+fmtDur(r.d-Date.now())+' left':''}</span>${status==='Under construction'?(t=>t?`<span class="hint mp-soon">${esc(t)}</span>`:'')(mpSoonText(T,hi,CS,r)):''}${typeof mpRailUpHTML==='function'?mpRailUpHTML(r,status,T,CS,stock):''}</div>${S.mpRemove===r.id?`<span><span class="hint">Remove without refund?</span><button class="btn danger small-btn" data-act="mp-net-remove-confirm" data-id="${esc(r.id)}">Remove connection</button><button class="linkish small" data-act="mp-net-keep">Keep</button></span>`:`<button class="linkish small" data-act="mp-net-remove" data-id="${esc(r.id)}" aria-label="Remove this connection">Remove</button>`}</li>`;}).join('');
  return `<section class="mp-tool"><h2 class="mp-h">Transport networks</h2>${c3Strip(S.nation,Date.now(),{compact:true,need:preview&&!preview.why?preview.cost:null})}<p>Choose an origin and destination on land you hold. Bridges can cross land or water for up to ${mpReach(S.nation,'bridge')} steps, and sea tunnels run under up to ${mpReach(S.nation,'tunnel')} hexes of water: neither needs a city at either end. Railways and shipping start at a city; a road starts at a city or at an end of one of your bridges or sea tunnels. Roads and railways follow your land; shipping crosses water from a harbour.</p><label class="lbl" for="mp-net-kind">Connection</label><select class="input" id="mp-net-kind">${Object.entries(MP_TYPES).map(([k,t])=>`<option value="${k}"${k===kind?' selected':''}>${t.n}</option>`).join('')}</select><label class="lbl" for="mp-net-from">Origin</label><select class="input" id="mp-net-from"><option value="">Select an origin…</option>${origins.map(c=>`<option value="${c}"${c===S.mpFrom?' selected':''}>${esc(CS.byCell.get(c)?.nm||(kind==='canal'?cnlOriginLabel(T,hi,S.nation,c):kind==='road'?terrName(c)+' (end of a bridge or sea tunnel)':terrName(c)))}</option>`).join('')}</select>${S.mpFrom!=null?`<label class="lbl" for="mp-net-to">Destination</label><select class="input" id="mp-net-to"><option value="">Select on the map or choose here…</option>${destinations.map(c=>{const city=CS.byCell.get(c);return `<option value="${c}"${c===S.mpTo?' selected':''}>${esc(city?.nm||terrName(c))} · ${hexDist(S.mpFrom,c)} hexes ${esc(compass(S.mpFrom,c))}</option>`;}).join('')}</select>`:''}<p class="hint">${S.mpFrom==null?kind==='canal'?'Or select the origin on the map: a hex of yours beside the sea or a lake or on a river, an end of one of your canals, or a border hex where you may dig on from a neighbour’s canal.':MP_HEXEND(kind)?'Or select an owned origin hex directly on the map.':kind==='road'?'Or select your origin city, or an end of one of your bridges or sea tunnels, directly on the map.':'Or select your origin city directly on the map.':S.mpTo==null?'Now select an owned destination hex.':'Select a different destination on the map to adjust the route.'}</p>${preview?(preview.why?`<p class="err">${esc(preview.why)}</p>`:`<dl class="mp-dl"><div><dt>Route</dt><dd>${preview.steps} steps</dd></div><div><dt>Materials</dt><dd>${esc(costText(preview.cost))}</dd></div><div><dt>Construction</dt><dd>${fmtDur(preview.ms)}</dd></div><div><dt>Local production</dt><dd>+${Math.round(preview.type.bonus*100)}% once complete</dd></div>${kind==='rail'?`<div><dt>Upkeep</dt><dd>${fmtAmt(MP_RAIL_IRON*preview.path.length)} iron a day</dd></div>`:''}</dl>${mpPlanGainsHTML(T,hi,CS,kind,preview)}${uxCostRequirements(preview.cost,stock)}<button class="btn" data-act="mp-net-build"${lacking(preview.cost,stock).length?' disabled':''}>Build connection</button>${lacking(preview.cost,stock).length?`<p class="err">Need ${esc(list(lacking(preview.cost,stock)))}.</p>`:''}${mpPlanApproachHTML(T,hi,CS,kind,preview,stock)}`):''}<p class="hint">Each connected city's local resource output gains 4% by road, 10% by railway, 6% by ship, 8% by bridge or 12% by sea tunnel, including worked land and completed production buildings. Only its best connection counts. Routes that share a hex form one network, and a city on your capital's network is linked to it: +${MP_NET.mood} mood. Supply adds 2% army strength per connected city, capped at 6%. A railway needs its origin's completed Railway Station, and every hex of working track takes ${fmtAmt(MP_RAIL_IRON)} iron a day to keep up; a road from a city with a station can be relaid as a railway. Shipping needs a completed Harbour and a water route of at most 10 steps. A sea tunnel joins two hexes of your land under at most ${MP_TUNNEL} hexes of water, and costs a great deal for every hex it runs; neither end needs a city, and one to any hex of the land your capital reaches ends the cut-off cost of the land it comes from. Connections stop working if cut or their required building is lost. Removing one gives no material refund.</p><ul class="mp-net-list">${rows||'<li>No connections built yet.</li>'}</ul>${mpNetsListHTML(T,hi,CS)}</section>`;
}
MAP_PANEL_TOP.unshift(()=>{
  if(!S.nation||cellOf(S.nation.loc)<0)return '';const T=territory();
  return `<section class="mp-tools"><p class="eyebrow">Cartographer's tools</p><div class="row"><button class="btn${S.mpMode==='plan'?'':' ghost'}" data-act="mp-mode" data-v="plan" aria-pressed="${S.mpMode==='plan'}">Plan expansion</button><button class="btn${S.mpMode==='transport'?'':' ghost'}" data-act="mp-mode" data-v="transport" aria-pressed="${S.mpMode==='transport'}">Transport</button>${S.mpMode?'<button class="linkish" data-act="mp-mode" data-v="">Finish planning</button>':''}</div>${S.mpMsg?`<div class="mp-alert" role="alert"><p>${esc(S.mpMsg)}</p><button class="linkish" data-act="mp-msg-x" aria-label="Dismiss">×</button></div>`:''}${S.mpMode==='plan'?mpPlanHTML(T):S.mpMode==='transport'?mpTransportHTML(T):''}</section>`;
});
/* where a city's third ring goes: {n: its hexes, own: those the city works, near: those another city of the same holder
   works, off: sea, or land its holder does not hold} */
function mpThirdRing(ct,T){
  const W=new Set(ct.dist),o={n:0,own:0,near:0,off:0};
  for(const [c,d] of ringCells(ct.c,MP_CITY_MAX)){if(d!==MP_CITY_MAX)continue;o.n++;if(W.has(c))o.own++;else if(T.owner[c]===ct.hi&&MAP.T[c]>=2)o.near++;else o.off++;}
  return o;
}
function mpThirdText(ct,T){
  const o=mpThirdRing(ct,T),are=(v,t)=>`${v} ${v===1?'is':'are'} ${t}`,w=[o.near?are(o.near,'worked by a neighbouring city'):'',o.off?are(o.off,`sea or land outside ${ct.hi===T.byId[myId()]?'your':'its'} borders`):''].filter(Boolean);
  return ` Of the ${o.n} hexes in its third ring it works ${o.own===o.n?'all':o.own||'none'}${w.length?'; '+w.join(' and '):''}.`;
}
function mpInfluenceHTML(ct,T){
  const pop=cpPop(ct,T),r=ct.radius||CITY_DISTRICT;
  return `<section class="mp-influence"><h3 class="h2">City production area</h3><p><b>${r}-hex reach</b> · ${ct.dist.length} worked ${ct.dist.length===1?'hex':'hexes'} · ${cpFmt(pop)} residents.</p><p class="hint">${r<MP_CITY_MAX?'At two million city residents, the production area grows to three hexes.':'This city has reached the maximum three-hex production reach.'+mpThirdText(ct,T)} Overlapping areas assign each hex to the nearest city once.${ct.transportBonus?` Its best transport connection adds ${Math.round(ct.transportBonus*100)}% to local resource output.`:''}</p></section>`;
}
MAP_PANEL.push(ctx=>{if(ctx.cell==null)return '';const T=territory(),ct=cityState(T).byCell.get(ctx.cell),o=T.owner[ctx.cell],n=o>=0?T.list[o].n:null;
  const industry=n&&cityState(T).all.some(c=>c.active&&c.hi===o&&c.done.includes('factory')&&c.dist.includes(ctx.cell)),labels=n?mpLandscape(n,ctx.cell,industry):[];return (ct?mpInfluenceHTML(ct,T):'')+(labels.length?`<p class="hint mp-landscape-note">Landscape: ${esc(list(labels))}. These details illustrate existing policies and development; they do not alter terrain yields.</p>`:'');});
/* the roads, railways and sea lanes that run through a hex, and what that hex gets from them */
function mpRoutesHereHTML(cell,T){
  if(!mapOpt('mp-networks',true))return '';const CS=cityState(T),rows=[];
  T.list.forEach((x,hi)=>{if(x.npc)return;for(const raw of (Array.isArray(x.n.infra)?x.n.infra:[]).slice(0,MP_NET_MAX)){const r=mpRouteShape(raw);if(!r||r.reg!==REG.id||!r.path.includes(cell))continue;
    const under=r.k==='tunnel'&&cell!==r.a&&cell!==r.b;if(MP_WET(r.k)&&cell!==r.a&&cell!==r.b&&!under)continue;
    const st=mpRouteStatus(r,T,hi,CS.byCell),live=(st==='Active'||st==='Partly cut')&&mpLiveCells(r,T,hi).includes(cell),A=CS.byCell.get(r.a),B=CS.byCell.get(r.b),end=cell===r.a||cell===r.b;
    const name=c=>{const o=CS.byCell.get(c);return o?o.nm:terrName(c);},ct=CS.byCell.get(cell),mine=x.id===myId();
    const what=under?(st==='Active'?'it runs beneath the water here':st==='Under construction'?'not finished yet':'not working: '+st.toLowerCase()):!live?(st==='Under construction'?'not finished yet':st==='Partly cut'?'cut off from both ends here':'not working: '+st.toLowerCase()):ct&&ct.hi===hi?`${end?'':'passes through, so '}${esc(ct.nm)} counts as on it`:MP_WET(r.k)?'':`this hex yields ${Math.round(MP_HEX_K*100)}% more`;
    rows.push(`<li><b>${esc((MP_TYPES[r.k]&&MP_TYPES[r.k].n)||'Connection')}</b> ${esc(name(r.a))} → ${esc(name(r.b))}${mine?'':` <span class="hint">(${esc(x.n.name||'another nation')})</span>`} · ${esc(st)}${what?` · <span class="hint">${what}</span>`:''}</li>`);}});
  return rows.length?`<section class="mp-routes-here"><h3 class="h2">On this hex</h3><ul class="cx-parts">${rows.join('')}</ul>${rows.length?'<p class="hint">A hex under a connection cannot be released until the connection is removed.</p>':''}</section>`:'';
}
MAP_PANEL.push(ctx=>ctx.cell==null||!mpCell(ctx.cell)?'':mpRoutesHereHTML(ctx.cell,territory()));
MAP_CLICK.unshift(ctx=>{
  if(ctx.kind!=='main'||!S.nation||!S.mpMode||!mpCell(ctx.cell))return false;
  if(S.mpMode==='plan'){mpPlanClick(ctx.cell);return true;}
  if(S.mpMode==='transport'){const T=territory(),hi=T.byId[myId()],ct=cityState(T).byCell.get(ctx.cell);S.mpMsg='';
    if(S.mpFrom==null){const k0=S.mpKind||'road',mouth=k0==='road'&&T.owner[ctx.cell]===hi&&MAP.T[ctx.cell]>=2&&mpMouth(S.nation,ctx.cell);if(k0==='canal'){const w=cnlOriginWhy(T,hi,S.nation,ctx.cell);if(w){S.mpMsg=w;return true;}S.mpFrom=ctx.cell;return true;}if(MP_HEXEND(k0)?(T.owner[ctx.cell]!==hi||MAP.T[ctx.cell]<2):(!mouth&&(!ct||!ct.active||ct.hi!==hi))){S.mpMsg=(MP_HEXEND(k0)?'Select an owned land hex as the origin.':k0==='road'?'Select one of your cities, or an end of one of your bridges or sea tunnels, as the origin.':'Select one of your cities as the origin.');return true;}S.mpFrom=ctx.cell;}else S.mpTo=ctx.cell;return true;}
  return false;
});
/* ───────── time-zone overlay: earned with the Keeper of the Hours achievement ───────── */
const tzHas=()=>!!(S.nation&&S.nation.ach&&S.nation.ach['law-zones']);
const tzOn=()=>tzHas()&&mapOpt('mp-tz',true)!==false;
MAP_CONTROLS.push(()=>tzHas()?`<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="tz"${tzOn()?' checked':''}> Time zones</label>`:'');
MAP_LAYERS.push({stage:'screen',kinds:['main','visit'],draw:M=>{
  if(!tzOn())return;const {g,s,ox,w,h}=M,K=24,bw=MAP.W/K*s,dk=document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
  const now=new Date(),utc=now.getUTCHours()*60+now.getUTCMinutes();g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.textBaseline='top';
  for(let k=0;k<K;k++){const x=ox+k*bw,z=k-K/2;if(x>w||x+bw<0)continue;
    if(k%2){g.fillStyle=dk?'rgba(255,255,255,.05)':'rgba(20,40,90,.06)';g.fillRect(x,0,bw,h);}
    g.strokeStyle=dk?'rgba(255,255,255,.22)':'rgba(20,40,90,.25)';g.setLineDash([4,4]);g.lineWidth=1;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();g.setLineDash([]);
    if(bw>34){const m=((utc+z*60)%1440+1440)%1440,lb=(z?`UTC${z>0?'+':'−'}${Math.abs(z)}`:'UTC')+(bw>70?` · ${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`:'');
      g.fillStyle=dk?'rgba(230,236,255,.75)':'rgba(20,40,90,.7)';g.fillText(lb,x+bw/2,6);}}
}});
MAP_CONTROLS.push(()=>`<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="landscape"${mapOpt('mp-landscape',true)?' checked':''}> Policy landscapes</label>${pgAvailable(S.nation,'map')?`<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="networks"${mapOpt('mp-networks',true)?' checked':''}> Transport networks</label>`:''}<label class="mig-tog mfx-tog"><input type="checkbox" data-mp-opt="influence"${mapOpt('mp-influence',false)?' checked':''}> City production areas</label>`);
MAP_LEGEND.push(()=>pgAvailable(S.nation,'map')?'<span class="lg mp-key">Dotted shores: land your harbours reach ·Numbered hexes: expansion plan · Solid lines: roads · Double lines: rail · Dotted lines: shipping · Faint bands with round ends: sea tunnels · Blue lines between banks: canals · Dashed lines: construction · Red lines: cut connection</span>':'');
function mpForestGlyphVisible(n,c){return !n.policies?.clearFelling||hash('fell:'+c)%4===0;}
function mpLandscape(n,c,industrial=false){
  const p=n.policies||{},out=[];if(BIOME[c]===2||PAINT_COL[paintOf(c)]==='forest'){
    if(p.rewilding||p.forestProtection)out.push('protected groves');else if(p.clearFelling)out.push('cleared woodland');}
  if(MAP.T[c]===2&&p.fossilPhaseOut)out.push('renewable energy transition');
  if((p.industrialStrategy||industrial)&&!p.emissions&&MAP.T[c]>=2)out.push('industrial development');return out;
}
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:M=>{
  if(!mapOpt('mp-landscape',true)||M.s*HEX_W<17||lensOn(M.kind)||(typeof axMapFlat==='function'&&axMapFlat()))return;const g=M.g,industrial=new Set(cityState(M.T).all.filter(c=>c.active&&c.done.includes('factory')).flatMap(c=>c.dist));
  for(const [o,cells] of M.byO){const n=M.T.list[o].n;for(const c of cells){if(hash('landscape:'+c)%4)continue;const a=mpLandscape(n,c,industrial.has(c));if(!a.length)continue;const x=MAP.cx[c],y=MAP.cy[c];g.lineWidth=0.9/M.s;g.globalAlpha=0.72;
    if(a.includes('protected groves')){g.fillStyle=M.col.accent;for(const dx of [-3,2]){g.beginPath();g.moveTo(x+dx,y-3);g.lineTo(x+dx-2,y+1);g.lineTo(x+dx+2,y+1);g.closePath();g.fill();}}
    else if(a.includes('cleared woodland')){g.strokeStyle=M.col.ink;g.beginPath();g.moveTo(x-3,y+1);g.lineTo(x+3,y+1);g.moveTo(x-1,y-1);g.lineTo(x-1,y+1);g.stroke();}
    if(a.includes('renewable energy transition')&&hash('wind:'+c)%3===0){g.strokeStyle=M.col.ink;g.lineWidth=1.4/M.s;g.beginPath();g.moveTo(x,y+4);g.lineTo(x,y-3);g.moveTo(x,y-3);g.lineTo(x+3,y-5);g.moveTo(x,y-3);g.lineTo(x-3,y-5);g.moveTo(x,y-3);g.lineTo(x+1,y);g.stroke();}
    if(a.includes('industrial development')&&hash('industry:'+c)%3===0){g.fillStyle=M.col.ink;g.globalAlpha=0.22;g.beginPath();g.ellipse(x,y-3,4,2,0,0,Math.PI*2);g.fill();}
  }}
}});
/* a finished sea tunnel: a faint band under the water, a dashed bore along it, and a portal at each end */
function mpTunnelDraw(M,P,stroke){const {g,s}=M;g.save();g.globalAlpha=0.45;stroke(P,M.col.ink,[],4.2);g.globalAlpha=1;stroke(P,M.col.sheet,[3,3],1.3);
  for(const c of [P[0],P[P.length-1]]){g.beginPath();g.arc(MAP.cx[c],MAP.cy[c],2.6/s,0,Math.PI*2);g.fillStyle=M.col.ink;g.fill();g.lineWidth=1/s;g.strokeStyle=M.col.sheet;g.stroke();}g.restore();}
MAP_LAYERS.push({stage:'over',kinds:['main','visit'],draw:M=>{
  const {g,T,s}=M,mi=T.byId[myId()],CS=cityState(T),stroke=(path,color,dash,width=1.8)=>{g.beginPath();path.forEach((c,i)=>i?g.lineTo(MAP.cx[c],MAP.cy[c]):g.moveTo(MAP.cx[c],MAP.cy[c]));g.strokeStyle=color;g.lineWidth=width/s;g.setLineDash(dash.map(v=>v/s));g.stroke();g.setLineDash([]);};
  if(mapOpt('mp-networks',true))T.list.forEach((x,hi)=>{for(const raw of (x.n.infra||[]).slice(0,MP_NET_MAX)){const r=mpRouteShape(raw);if(!r||r.reg!==REG.id)continue;const status=mpRouteStatus(r,T,hi,CS.byCell),cut=!['Active','Under construction'].includes(status);const color=cut?M.col.down:status==='Under construction'?M.col.stamp:r.k==='sea'?M.col.accent:M.col.ink;
    if(r.k==='tunnel'&&status==='Active'){mpTunnelDraw(M,r.path,stroke);continue;}
    if(r.k==='canal'&&(status==='Active'||status==='Partly cut')&&typeof cnlDraw==='function'){cnlDraw(M,r,status,T,hi,stroke);continue;}
    stroke(r.path,color,cut||status==='Under construction'?[4,4]:r.k==='sea'?[2,4]:[],r.k==='rail'||r.k==='bridge'?(r.k==='bridge'?4.4:3.6):1.8);if((r.k==='rail'||r.k==='bridge')&&!cut)stroke(r.path,M.col.sheet,r.k==='bridge'?[1,3]:[],r.k==='bridge'?1.6:1);
    /* a partly cut route: the stretches still joined to an end are drawn whole over the dashed red line */
    if(status==='Partly cut'){const live=new Set(mpLiveCells(r,T,hi));let run=[];for(const c of r.path.concat(-1)){if(live.has(c)){run.push(c);continue;}if(run.length>1){stroke(run,M.col.ink,[],r.k==='rail'?3.6:1.8);if(r.k==='rail')stroke(run,M.col.sheet,[],1);}run=[];}}}});
  if(M.kind==='main'&&mi!==undefined){
    if(mapOpt('mp-influence',false))for(const ct of CS.all.filter(c=>c.active&&c.hi===mi)){g.globalAlpha=0.10;g.fillStyle=M.col.accent;g.beginPath();for(const c of ct.dist)hexFill(g,c,HEX_R-0.7);g.fill();g.globalAlpha=0.7;g.strokeStyle=M.col.accent;g.lineWidth=1.1/s;g.beginPath();const set=new Set(ct.dist);edgeList(g,ct.dist,(i,j)=>j<0||!set.has(j));g.stroke();g.globalAlpha=1;}
    if(landCredits(S.nation)>0){g.strokeStyle=M.col.accent;g.lineWidth=2/s;g.setLineDash([1.5/s,3/s]);g.beginPath();for(const c of mpHarbourFrontier(T).keys())if(MAP.cx[c]>=M.x0&&MAP.cx[c]<=M.x1&&MAP.cy[c]>=M.y0&&MAP.cy[c]<=M.y1)hexPath(g,c,HEX_R-1.5);g.stroke();g.setLineDash([]);}
    if(S.mpMode==='plan'){const p=mpClaimSequence(T,mpDraft()),bad=new Set(p.blocked.map(x=>x.c));mpDraft().forEach(c=>{g.globalAlpha=0.34;g.fillStyle=bad.has(c)?M.col.down:M.col.accent;g.beginPath();hexFill(g,c,HEX_R-0.6);g.fill();g.globalAlpha=1;g.strokeStyle=bad.has(c)?M.col.down:M.col.accent;g.lineWidth=2/s;g.stroke();});}
    if(S.mpMode==='transport'&&S.mpFrom!=null&&S.mpTo!=null){const p=mpRoutePreview(T,S.mpKind||'road',S.mpFrom,S.mpTo);if(p.path)stroke(p.path,M.col.stamp,[5,3],3);}
  }
}});
MAP_LAYERS.push({stage:'top',kinds:['main'],draw:M=>{if(S.mpMode!=='plan'||M.s*HEX_W<16)return;M.g.font='700 11px '+MAP_FONT;M.g.textAlign='center';M.g.textBaseline='middle';M.g.fillStyle=M.col.ink;mpDraft().forEach((c,i)=>M.g.fillText(String(i+1),...M.scr(c)));}});
MAP_TIP.unshift(ctx=>{if(ctx.kind!=='main'||!mpCell(ctx.cell))return null;const T=territory(),isle=mpHarbourFrontier(T).get(ctx.cell);if(isle)return 'Harbour annexation from '+cityLabel(S.nation,isle.city)+' · '+(isle.path.length-1)+'-hex water route · 1 land credit';return null;});
/* ───────── why free land is out of reach, and how far your harbours reach ───────── */
const MP_WHY_FAR=26,MP_AREA=new Map();
/* the water hexes a harbour's routes cross on the way to land it can claim */
function mpSeaArea(a,reach){
  const key=RECL.sig+'|'+a+'|'+reach,hit=MP_AREA.get(key);if(hit)return hit;
  const out=[],seen=new Set([a]);let fr=[a];
  for(let s=1;s<reach&&fr.length;s++){const nx=[];for(const c of fr)for(let d=0;d<6;d++){const v=MAP.nbr[c*6+d];if(v<0||seen.has(v)||MAP.T[v]>=2)continue;seen.add(v);nx.push(v);out.push(v);}fr=nx;}
  if(MP_AREA.size>60)MP_AREA.clear();MP_AREA.set(key,out);return out;
}
/* a plain answer to "why can't I claim this?" for free land that is not next to your borders or within harbour reach */
function claimWhy(T,cell){
  const n=S.nation,R=mpHarbourReach(n),navy=!!pol(n).navalFleet,more=navy?'':` (${MP_NAVY_REACH} with the Blue-Water Navy law)`,hs=mpHarbours(T);
  if(isLake(cell))return 'A free lake, but it does not touch your borders. A lake hex is claimed from land or lake of yours next to it, so claim the shore first.';
  if(!isCoastal(cell))return 'Free land, but it does not touch your borders, and it lies inland, so no harbour can reach it. Claim the land in between first: Plan expansion lets you choose the whole path at once.';
  if(!hs.length){
    const mi=T.byId[myId()],coastCity=cityList(n).some(c=>T.owner[c.c]===mi&&isCoastal(c.c));
    return `Free land on the coast, but it does not touch your borders. A completed Harbour in one of your coastal cities reaches free shores up to ${R} hexes across water${more}${coastCity?'':', so found a city on your coast first'}.`;
  }
  let best=null;for(const h of hs){const p=mpSeaReach(h.c,MP_WHY_FAR).get(cell);if(p&&(!best||p.length<best.p.length))best={h,p};}
  if(!best)return `Free land on the coast, but none of your harbours can reach it within ${MP_WHY_FAR} hexes of water. Claim toward it over land, or build a Harbour in a city on a nearer coast.`;
  const d=best.p.length-1;
  if(d<=R)return 'Free land, but it cannot be claimed from your land or harbours just now.';
  return `Free land on the coast, ${d} hexes across water from your harbour at ${best.h.nm}. Your harbours reach ${R}${more}, so it is ${d-R===1?'one hex':(d-R)+' hexes'} too far. Turn on Harbour reach in the map key to see what they do reach.`;
}
MAP_CONTROLS.push(()=>{try{if(!S.nation||cellOf(S.nation.loc)<0||!mpHarbours(territory()).length)return '';return `<label class="mig-tog mfx-tog" title="Shades the water your completed harbours can cross to claim land, and outlines the free shores they reach"><input type="checkbox" data-mp-opt="reach"${mapOpt('mp-reach',false)?' checked':''}> Harbour reach</label>`;}catch(e){return '';}});
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  if(!S.nation||!mapOpt('mp-reach',false))return;const T=M.T,hs=mpHarbours(T);if(!hs.length)return;
  const g=M.g,s=M.s,R=mpHarbourReach(S.nation),water=new Set(),inV=c=>MAP.cx[c]>=M.x0-HEX_W&&MAP.cx[c]<=M.x1+HEX_W&&MAP.cy[c]>=M.y0-HEX_W&&MAP.cy[c]<=M.y1+HEX_W;
  for(const h of hs)for(const c of mpSeaArea(h.c,R))water.add(c);
  g.globalAlpha=0.24;g.fillStyle=M.col.accent;g.beginPath();for(const c of water)if(inV(c))hexFill(g,c,HEX_R-0.4);g.fill();g.globalAlpha=1;
  g.strokeStyle=M.col.accent;g.lineWidth=2/s;g.setLineDash([1.5/s,3/s]);g.beginPath();for(const c of mpHarbourFrontier(T).keys())if(inV(c))hexPath(g,c,HEX_R-1.5);g.stroke();g.setLineDash([]);
}});
/* ───────── swapping a claimed hex for free land ───────── */
/* Once a day a hex you claimed can be given up for a free hex elsewhere, at no cost: the old claim leaves your record
   and the new one is made now, so the credits used stay the same. Not for a hex with a city or a connection on it,
   a colony's landing hex, the starting core, reclaimed land or land won in war, and never where part of your land
   would be cut off. */
const SWAP_MS=DAY;
NORM_HOOKS.push((n,d)=>{if(typeof d.lswT==='number'&&isFinite(d.lswT)&&d.lswT>0)n.lswT=d.lswT;});
function withNation(n,fn){const prev=S.nation;S.nation=n;try{return fn();}finally{S.nation=prev;}}
function swapWait(n,now=Date.now()){return n&&n.lswT?Math.max(0,n.lswT+SWAP_MS-now):0;}
/* why hex c cannot be given up in a swap, or '' */
function swapFromWhy(T,c){
  const n=S.nation,mi=T.byId[myId()];if(!n||mi===undefined||T.owner[c]!==mi)return 'That hex is not yours.';
  if(T.isCap[c])return 'Your capital stays where it is.';
  if(T.occ&&T.occ[c])return 'Land taken in war cannot be swapped.';
  const e=(n.claims||[]).find(q=>q.c===c);if(!e)return 'Only land you claimed can be swapped: your starting core and reclaimed land stay.';
  if(n.lcgT&&e.t<=n.lcgT)return 'This hex came with your land when claiming began, so it cannot be swapped.';
  if((n.cities||[]).some(x=>x.c===c))return 'A city stands on this hex.';
  if(colonyLandings(n).has(c))return 'Your colony landed on this hex, and its land is held from here.';
  if((n.infra||[]).some(r=>Array.isArray(r.path)&&r.path.includes(c)))return 'A road, railway or shipping connection runs through this hex. Remove it first.';
  return '';
}
/* check a swap of from for to; {why} when it cannot be done, else {next}, the record to commit */
function swapCheck(from,to){
  const n=S.nation,T=territory(),mi=T.byId[myId()];
  const why=swapFromWhy(T,from);if(why)return {why};
  {const lw=landWait();if(lw)return {why:landMsg(lw)};}
  const w=swapWait(n);if(w>0)return {why:`You can swap one hex a day. The next swap is possible in ${fmtDur(w)}.`};
  if(to===from||T.owner[to]===mi)return {why:'Choose free land to take instead, not land you already hold.'};
  if(!(to>=0&&to<MAP.N)||!claimLand(to))return {why:'Open sea can’t be claimed. Choose free land or a lake.'};
  if(!freeCell(T,to))return {why:T.owner[to]>=0?`${T.list[T.owner[to]].n.name} holds that hex.`:T.isCap[to]?'That is a capital.':'That hex cannot be claimed: it is too close to another capital or too far from yours.'};
  const without=clone(n);without.claims=(without.claims||[]).filter(e=>e.c!==from);
  const T1=withNation(without,()=>territory()),j=T1.byId[myId()];
  if(j===undefined||T1.owner[from]===j)return {why:'Your starting core would grow straight back over that hex, so it cannot be given up.'};
  const parts=(TT,k)=>new Set(landPatches(TT,k).values()).size;
  if(parts(T1,j)>parts(T,mi))return {why:'Giving up that hex would cut part of your land off from the rest.'};
  if(!withNation(without,()=>claimFrontier(T1).has(to)))return {why:'That hex would not join your land once the old one is given up. Choose free land next to your borders, or a shore your harbours reach.'};
  const now=Date.now(),next=clone(without);next.claims=next.claims.concat({c:to,t:now});next.lswT=now;
  const T2=withNation(next,()=>territory()),k=T2.byId[myId()];
  if(k===undefined||T2.owner[to]!==k||T2.owner[from]===k||T2.count[k]!==T.count[mi])return {why:'That swap would not work out on the map. Try another hex.'};
  return {next};
}
/* the button under your own hex */
function swapHex(c,T){
  const n=S.nation;if(!n||!Array.isArray(n.claims)||!n.claims.some(e=>e.c===c))return '';
  const why=swapFromWhy(T,c);if(why)return /^A road/.test(why)?`<p class="hint" style="margin-top:10px">A road, railway or shipping connection runs through this hex, so it cannot be swapped for other land.</p>`:'';
  const w=swapWait(n);if(w>0)return `<p class="hint" style="margin-top:10px">You swapped land recently. You can swap a hex for other land again in ${fmtDur(w)}.</p>`;
  return `<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="lsw-start" data-c="${c}">Swap this hex for other land</button></div><p class="hint" style="margin-top:6px">Give it up and take a free hex elsewhere instead, at no cost. One swap a day.</p>`;
}
function swapYield(c){const f=blockFacts([c]);return esc(terrName(c))+' on '+esc(landName(c))+(f.y.length?', '+esc(list(f.y))+' a day':'');}
function swapPanel(){
  const L=S.lsw;if(!L||!S.nation)return '';const ok=L.to!=null&&!L.why;
  const pick=L.to==null?`<p>Click free land on the map to take instead: next to your borders, or a shore your harbours reach. Nothing changes until you confirm.</p>`:L.why?`<p class="err">${esc(L.why)}</p><p class="hint">Click another hex to try again.</p>`:'';
  return `<section class="lsw" aria-labelledby="lsw-h"><p class="eyebrow">Land office</p><h2 class="mp-h" id="lsw-h">Swap a hex</h2>
    <dl class="mp-dl"><div><dt>Give up</dt><dd>${swapYield(L.c)}</dd></div>${ok?`<div><dt>Take instead</dt><dd>${swapYield(L.to)}</dd></div>`:''}</dl>${pick}
    <div class="row" style="margin-top:14px">${ok?'<button class="btn" data-act="lsw-go">Swap the hexes</button>':''}<button class="btn ghost" data-act="lsw-cancel">Cancel</button></div>
    <p class="hint" style="margin-top:10px">A swap costs no land credit: the old claim is dropped and the new one made now, and the hex you take cannot be released for a credit. You can swap one hex a day.</p></section>`;
}
function swapGo(){
  const L=S.lsw;if(!L||L.to==null)return;const r=swapCheck(L.c,L.to);if(r.why){L.why=r.why;updateMapPanel();redrawMaps();return;}
  const n=r.next,from=L.c,to=L.to;
  /* the tally of land claimed counts the new hex when it is committed; the hex given up comes off, so a swap adds nothing */
  if(n.tly&&n.tly.claim)n.tly.claim=Math.max(0,n.tly.claim-1);
  if(Array.isArray(n.log)){n.log.unshift({t:n.lswT,k:'lswap',a:landName(from),fx:landName(to)});n.log=n.log.slice(0,60);}
  commit(n);S.lsw=null;S.mapCell=null;S.mapClaim=null;S.mapInspect=null;render();
  toast(`${n.name} gave up a hex ${placePhrase(from)} and claimed one ${placePhrase(to)} instead.`);
}
MAP_PANEL_TOP.push(()=>swapPanel());
mapPanel0=(f=>function(){return S.lsw?'':f.apply(this,arguments);})(mapPanel0);
MAP_CLICK.unshift(ctx=>{
  if(!S.lsw||ctx.kind!=='main'||!S.nation)return false;if(!(ctx.cell>=0))return true;
  if(ctx.cell===S.lsw.c){S.lsw.to=null;S.lsw.why='';return true;}
  S.lsw.to=ctx.cell;S.lsw.why=swapCheck(S.lsw.c,ctx.cell).why||'';return true;
});
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  const L=S.lsw;if(!L)return;const g=M.g,s=M.s;
  g.beginPath();hexPath(g,L.c,HEX_R-1.2);g.setLineDash([4/s,3/s]);g.strokeStyle=M.col.down;g.lineWidth=2.4/s;g.stroke();g.setLineDash([]);
  if(L.to!=null&&!L.why){g.globalAlpha=0.34;g.fillStyle=M.col.accent;g.beginPath();hexFill(g,L.to,HEX_R-0.6);g.fill();g.globalAlpha=1;g.beginPath();hexPath(g,L.to,HEX_R-1.2);g.strokeStyle=M.col.accent;g.lineWidth=2.4/s;g.stroke();}
}});
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='lsw-start'){const c=+b.dataset.c;if(!(c>=0))return;S.lsw={c,to:null,why:''};S.mpMode='';S.mapClaim=null;S.mapTarget=null;S.mapInspect=null;updateMapPanel();redrawMaps();return;}
  if(a==='lsw-cancel'){S.lsw=null;updateMapPanel();redrawMaps();return;}
  if(a==='lsw-go')swapGo();
});
document.addEventListener('change',e=>{
  if(e.target.dataset?.mpOpt){setMapOpt('mp-'+e.target.dataset.mpOpt,e.target.checked);return;}
  if(e.target.id==='mp-net-kind'){S.mpKind=e.target.value;S.mpFrom=null;S.mpTo=null;S.mpMsg='';updateMapPanel();redrawMaps();}
  if(e.target.id==='mp-net-to'){S.mpTo=e.target.value===''?null:+e.target.value;S.mpMsg='';updateMapPanel();redrawMaps();}
  if(e.target.id==='mp-net-from'){S.mpFrom=e.target.value===''?null:+e.target.value;S.mpTo=null;S.mpMsg='';updateMapPanel();redrawMaps();}
});
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='mp-msg-x'){S.mpMsg='';render();return;}
  if(a==='mp-mode'){if(!pgAvailable(S.nation,'map'))return;S.mpMode=S.mpMode===el.dataset.v?'':el.dataset.v;S.mpMsg='';S.mapClaim=null;S.mapTarget=null;S.trSel=null;S.nwsOpen=null;S.mpFrom=null;S.mpTo=null;render();}
  if(a==='mp-drop'){S.mpDraft=mpDraft().filter(c=>c!==+el.dataset.c);S.mpMsg='';updateMapPanel();redrawMaps();}
  if(a==='mp-clear'){S.mpDraft=[];S.mpMsg='Draft cleared. Save to replace the saved plan.';updateMapPanel();redrawMaps();}
  if(a==='mp-load'){S.mpDraft=S.nation.mapPlan?.reg===REG.id?S.nation.mapPlan.cells.slice():[];S.mpMsg='Saved plan loaded.';updateMapPanel();redrawMaps();}
  if(a==='mp-save')mpSavePlan();if(a==='mp-apply')mpApplyPlan();if(a==='mp-net-build')mpBuildRoute();if(a==='mp-net-remove'){S.mpRemove=el.dataset.id;updateMapPanel();}if(a==='mp-net-keep'){S.mpRemove=null;updateMapPanel();}if(a==='mp-net-remove-confirm'){mpRemoveRoute(el.dataset.id);S.mpRemove=null;}
});
HELP_EXT.push({k:'map-development',t:'City influence, transport and island annexation',body:n=>`<p>Cities keep a two-hex production area and grow to three hexes at two million city residents. Each owned hex is worked by its nearest city once, even where areas overlap. City population uses its original catchment so expanding production cannot inflate its own population.</p><p>Use <b>Plan expansion</b> on the Map to select up to 48 connected hexes, preview their base yields and save a private plan across devices without spending credits. <b>Claim plan</b> rechecks ownership, reach and the full remaining credit cost before claiming anything. Harbour annexation requires a completed, held coastal Harbour and a water-only route of at most 16 hexes (20 with the Blue-Water Navy law) to a free shore: on another island, or across a bay or fjord on your own landmass. You claim individual free hexes at one land credit each, then may expand over connected land from there. Shipping connections cross at most 10 hexes. Other nations' territory, protected capital areas and the claim reach limit (68 hexes from the capital, or within reach of a city) remain protected.</p><!--part:rails--><p>Transport connects your cities and resource hexes. Roads cost 2 timber and 1 goods per step and take 15 minutes per step. Railways cost 3 iron and 2 goods per step and take 30 minutes, requiring a completed Railway Station at the origin. Shipping costs 3 timber, 2 goods and 1 oil per step and takes 20 minutes, requiring a Harbour and a water route of at most 10 steps. A sea tunnel costs ${costText(MP_TYPES.tunnel.cost)} per step and takes ${MP_TYPES.tunnel.mins/60} hours a step: it joins two hexes of your land under at most ${MP_TUNNEL} hexes of water, needs no city at either end, and works while you hold both ends; a longer one, under up to ${JV_RULES.tunnel} hexes, can be built with another nation as a joint venture. Land routes have at most 64 steps; a nation keeps at most ${MP_NET_MAX} routes. Active connections add 4%, 10%, 6%, 8% or 12% (road, railway, shipping, bridge, sea tunnel) to each connected city's worked land and completed production output: its best connection, and a quarter of its second best when that is of another kind. Military supply adds 2% per connected city, capped at 6%. A cut route or lost required building suspends those bonuses. Routes are tied to their region; moving regions leaves them behind. Removing a route returns no materials.</p><!--part:map-development--><p>Policy landscapes show protected groves, cleared woodland, renewable-energy markers and industrial development. They illustrate existing policy effects, without changing terrain or granting extra resources. The landscape layer is shown in Political view; you can turn it off in the map legend.</p>`});

HELP_EXT.push({k:'flag-layers',t:'Designing a layered flag',body:()=>'<p>Open the <b>Flag Studio</b> (Customise › Flag, or the Studios row at the top of Customise; the founding page has the basic designer) and add layers over your design: up to '+FGL_MAX+' emblems, stripes, borders, discs, triangles and corners. Each has its own colour, position, size and rotation, and can be turned, flipped, mirrored, repeated, made see-through or locked. The layer list runs from front to back; use Bring forward or Send backward to change the stack.</p><p>Drag a shape directly on the flag, or use its numeric controls, alignment buttons and one-percent movement buttons. A selected canvas also accepts arrow keys, with Shift for five-percent steps. Dragging snaps to a five-percent grid unless you turn snapping off. Dashed outlines mark the selection and the crosshair marks the flag centre. Undo reverses an entire drag or colour adjustment in one step. National flag edits take effect when you Save changes; Discard changes restores your saved design. The same designer is available for province flags, which save as you edit.</p>'});

/* ── warehouse capacity and timed city upgrades ── */
/* WH_UP_K: a tier costs the Warehouse's own cost × 2, 4, 8, 16, and 20% more since building upgrades went dearer (2026-11-16)
   WH_SIZE_BANDS / WH_PER_WH (2026-12-13): upgrades cost more for bigger nations, a band by hexes held ([from, %, name])
   plus 5% for every working Warehouse after the first, at most 30% */
const WH_BONUS=[400,1200,2400,4400,7400],WH_HOURS=[4,8,16,24,36],WH_RECORD_MAX=10000000,WH_UP_K=1.2,WH_SIZE_BANDS=[[5000,15,'Huge'],[2000,10,'Large'],[500,5,'Medium'],[0,0,'Small']],WH_PER_WH=5,WH_PER_WH_MAX=30;
BUILDINGS.warehouse={n:'Warehouse',c:'prod',d:'Adds 400 storage for every resource. One per city, with four timed upgrades available.',cost:{timber:30,iron:20,goods:15},h:WH_HOURS[0]};
Object.assign(POLICIES,{warehouseRacks:['Standardised Warehouse Racking','Adds 200 national storage for every resource while you hold a completed Warehouse.'],warehouseArchive:['Paper Archive Reserve','Reserves 200 storage of every resource for paper archives while you hold a completed Warehouse.']});
function whExtras(b){
  if(b?.k!=='warehouse')return {};const o={wl:Number.isInteger(b.wl)?clamp(b.wl,0,4):0};if(b.wr===1)o.wr=1;
  const u=b.wu;if(u&&typeof u==='object'&&Number.isInteger(u.l)&&u.l===o.wl+1&&u.l<=4&&Number.isFinite(u.s)&&u.s>0&&u.s>=num0(b.d)&&Number.isFinite(u.d)&&u.d>=u.s+60000&&u.d-u.s<=30*DAY){
    const c={};for(const r of RES)if(Number.isFinite(u.c?.[r])&&u.c[r]>0)c[r]=Math.min(10000,Math.round(u.c[r]));
    if(Object.keys(c).length)o.wu={l:u.l,s:u.s,d:u.d,c};
  }return o;
}
function whLevel(b,now){const e=whExtras(b);return e.wu&&e.wu.d<=now?e.wu.l:e.wl||0;}
function whOwnEntries(n){const out=[],seen=new Set();for(const c of cityList(n).slice(0,MAX_CITIES))if(!seen.has(c.c)){seen.add(c.c);const b=(c.b||[]).find(b=>b.k==='warehouse');if(b)out.push({c,b,n});}return out;}
let whReading=false;
function whEntries(n){
  const own=whOwnEntries(n);if(whReading)return own;whReading=true;
  try{
    const T=territory(),mi=b1Mine(n)?T.byId[myId()]:T.list.findIndex(x=>x.n===n||(x.n.seed===n.seed&&x.n.founded===n.founded&&x.n.name===n.name));
    if(mi===undefined||mi<0)return own;const out=[],seen=new Set();
    for(let fi=0;fi<T.list.length;fi++){const x=T.list[fi],dn=fi===mi?n:x.n;if(x.npc)continue;
      for(const e of whOwnEntries(dn)){if(seen.has(e.c.c)||T.owner[e.c.c]!==mi||(mi!==fi&&T.occ[e.c.c]!==1))continue;seen.add(e.c.c);out.push(e);}}
    return out;
  }catch(e){return own;}finally{whReading=false;}
}
function whCapFrom(n,entries,now){const done=entries.filter(e=>num0(e.b.d)<=now);let extra=done.reduce((s,e)=>s+WH_BONUS[whLevel(e.b,now)],0);if(done.length){if(n.policies?.warehouseRacks)extra+=200;if(n.policies?.warehouseArchive)extra-=200;}return Math.max(STOCK_CAP,STOCK_CAP+extra);}
function stockCap(n,now=Date.now()){return whCapFrom(n,whEntries(n),now);}
function whCreditCap(n){return 30+clamp(Math.round(num0(n.whLc)),0,10000);}
function whLoadCap(n){return Math.min(WH_RECORD_MAX,Math.max(STOCK_CAP,whCapFrom(n,whOwnEntries(n),Date.now()),Number.isFinite(n.whPeak)?n.whPeak:0));}
NORM_HOOKS.push((n,d)=>{const p=whLoadCap(d);if(whCreditCap(d)>30)n.whLc=whCreditCap(d)-30;if(p>STOCK_CAP)n.whPeak=p;if(d.whv===1||p>STOCK_CAP)n.whv=1;});
COMMIT_HOOKS.push(n=>{const p=Math.max(stockCap(n),num0(n.whPeak));if(p>STOCK_CAP)n.whPeak=Math.min(WH_RECORD_MAX,p);if(n.whv===1||p>STOCK_CAP||whOwnEntries(n).length)n.whv=1;});
function stockLimit(n,r,value,previous){return Math.max(num0(previous===undefined?n.stock?.[r]:previous),Math.min(stockCap(n),value));}
function whAccrue(n,st,at,now,rt){
  const entries=whEntries(n),cuts=new Set([now]);for(const e of entries){for(const t of [e.b.d,whExtras(e.b).wu?.d])if(Number.isFinite(t)&&t>at&&t<now)cuts.add(t);}
  const out=Object.fromEntries(RES.map(r=>[r,num0(st[r])]));let start=at;
  for(const end of [...cuts].sort((a,b)=>a-b)){const cap=whCapFrom(n,entries,start),dt=Math.max(0,end-start)/DAY;for(const r of RES)if(out[r]<cap)out[r]=Math.min(cap,out[r]+num0(rt[r])*dt);start=end;}
  return out;
}
function whHasOwn(n,now=b1Now()){return whOwnEntries(n).some(e=>e.b.d<=now&&whEntries(n).some(v=>v.c.c===e.c.c));}
function whPending(n,now){return whOwnEntries(n).filter(e=>e.b.d<=now&&((whExtras(e.b).wu?.d||Infinity)<=now||(whLevel(e.b,now)===4&&!e.b.wr)));}
function whSync(n,now){
  const notes=[];for(const {c,b} of whOwnEntries(n)){if(b.d>now)continue;const e=whExtras(b);if(e.wu&&e.wu.d<=now){b.wl=e.wu.l;delete b.wu;notes.push(`Warehouse tier ${b.wl+1} completed in ${cityLabel(n,c)}: +${WH_BONUS[b.wl]} storage per resource.`);n.log.unshift({t:e.wu.d,k:'warehouse',a:cityLabel(n,c),fx:'Warehouse tier '+(b.wl+1)});n.log=n.log.slice(0,60);}
    if(b.wl===4&&!b.wr){b.wr=1;n.whLc=whCreditCap(n)-30+2;n.lcb=num0(n.lcb)+2;notes.push('The final Warehouse upgrade earned two land credits.');}}
  return notes;
}
function whRecord(ct){return cityList(ct.fn).find(c=>c.id===ct.id&&c.c===ct.c)?.b?.find(b=>b.k==='warehouse');}
function whBusy(ct,now=Date.now()){const b=whRecord(ct),u=b&&whExtras(b).wu;return u&&u.d>now?u:null;}
/* the size surcharge on your own Warehouse upgrades: hexes held pick the band; wh counts working Warehouses after the first (captured ones you hold too, as for storage) */
function whSur(n,now=Date.now()){let hx=0,wh=0;try{hx=Math.max(0,hexesHeld()|0);}catch(e){}try{wh=Math.max(0,whEntries(n).filter(e=>num0(e.b.d)<=now).length-1);}catch(e){}const [,bp,band]=WH_SIZE_BANDS.find(b=>hx>=b[0]),wp=Math.min(WH_PER_WH_MAX,wh*WH_PER_WH);return {hx,band,bp,wh,wp,pct:bp+wp};}
/* food the tiers after the first upgrade take as well (the owner's prices, 26 Dec 2026), as the game shows it */
const WH_FOOD=[0,0,200,300,400];
/* cost = the tier's price (base) + the surcharge on it (extra), each resource rounded up; the paid cost is kept in wu.c when the upgrade starts */
function whQuote(n,to,now){const base=bCost(n,'warehouse',true),b=bMaterialCost(Object.fromEntries(Object.entries(base).map(([r,v])=>[r,Math.ceil(v*2**to*WH_UP_K-1e-9)]))),sur=whSur(n,now),extra={},cost={};if(WH_FOOD[to])b.food=Math.max(1,Math.ceil(WH_FOOD[to]*upCut(n)-1e-9));for(const [r,v] of Object.entries(b)){extra[r]=sur.pct>0?Math.ceil(v*sur.pct/100-1e-9):0;cost[r]=v+extra[r];}return {cost,base:b,extra,sur,hours:Math.round(WH_HOURS[to]*cabFx(n).build*10)/10};}
function whSurText(q){const s=q&&q.sur;if(!s||!(s.pct>0))return '';const why=[];if(s.bp)why.push(`${s.band} nation (${fmt0(s.hx)} hexes) +${s.bp}%`);if(s.wp)why.push(`${s.wh} ${s.wh===1?'Warehouse':'Warehouses'} after your first +${s.wp}%`);return `Includes +${s.pct}%: ${why.join(', ')}. That is ${costText(q.extra)} extra.`;}
function whUpgradeProblem(n,ct,st,now=Date.now()){
  if(!ct||ct.fid!==myId()||!ct.active||ct.hi!==territory().byId[myId()])return 'Only the city’s founder can upgrade a warehouse it currently holds.';
  const b=whRecord(ct);if(!b||b.d>now)return 'Complete the Warehouse first.';if(whBusy(ct,now))return 'A warehouse upgrade is already under way.';
  const lv=whLevel(b,now);if(lv>=4)return 'This Warehouse is fully upgraded.';
  const missing=lacking(whQuote(n,lv+1).cost,st);return missing.length?'You need '+list(missing)+' more.':'';
}
function whUpgrade(cid){
  const {mine}=myCityStates(),ct=mine.find(c=>c.id===cid),now=Date.now(),st=stockNow(S.nation,now),why=whUpgradeProblem(S.nation,ct,st,now);
  if(why){S.cityMsg=why;render();return;}const n=ensureCities(clone(S.nation)),c=n.cities.find(c=>c.id===cid),b=c.b.find(b=>b.k==='warehouse');
  const to=whLevel(b,now)+1,q=whQuote(n,to);for(const r of RES)st[r]-=q.cost[r]||0;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  b.wl=to-1;b.wu={l:to,s:now,d:now+regMs(q.hours*3600000),c:q.cost};commit(n);saveSoon();S.cityMsg='';render();toast(`Warehouse upgrade started in ${ct.nm}. Tier ${to+1} takes ${fmtDur(q.hours*3600000)}.`);
}
function whCancel(cid){
  const now=Date.now(),{mine}=myCityStates(),ct=mine.find(c=>c.id===cid);if(!ct||ct.hi!==territory().byId[myId()]||!whBusy(ct,now))return;
  const n=ensureCities(clone(S.nation)),b=n.cities.find(c=>c.id===cid)?.b.find(b=>b.k==='warehouse'),u=whExtras(b).wu,st=stockNow(S.nation,now);
  for(const r of RES)st[r]=stockLimit(n,r,st[r]+Math.floor((u.c[r]||0)/2),st[r]);delete b.wu;n.stock=roundStock(st);n.stockAt=now;n._stockSet=true;
  commit(n);saveSoon();render();toast('Warehouse upgrade cancelled. Its existing capacity is kept; half the upgrade materials were returned.');
}
function whRow(ct,b,mine,now,html){
  const rec=whRecord(ct);if(!rec||rec.d>now)return html;const lv=whLevel(rec,now),u=whBusy(ct,now),q=lv<4?whQuote(S.nation,lv+1):null;
  html=html.replace(esc(BUILDINGS.warehouse.d),`Tier ${lv+1} · +${WH_BONUS[lv]} storage for each resource.`);
  const held=mine&&ct.hi===territory().byId[myId()];let more='';
  if(held&&u)more=`<div class="wh-upgrade"><p>Upgrading to tier ${u.l+1}: <span data-live="build" data-d="${u.d}">${fmtDur(u.d-now)}</span> remaining. Current storage remains available.</p><button type="button" class="linkish small" data-act="wh-cancel" data-id="${esc(ct.id)}">Cancel upgrade · half materials back</button></div>`;
  else if(held&&q){const st=stockNow(S.nation,now),why=whUpgradeProblem(S.nation,ct,st,now),sx=whSurText(q);more=`<div class="wh-upgrade"><p><b>Tier ${lv+2}: +${WH_BONUS[lv+1]} total storage per resource</b> (+${WH_BONUS[lv+1]-WH_BONUS[lv]} more) · ${q.hours} hours${lv===3?' · two land credits on completion':''}.</p>${uxCostRequirements(q.cost,st)}${sx?`<p class="hint wh-sur">${esc(sx)}</p>`:''}${why?`<p class="hint">${esc(why)}</p>`:''}<button type="button" class="btn${why?' ghost':''}" data-act="wh-upgrade" data-id="${esc(ct.id)}"${why?' disabled':''}>Upgrade Warehouse</button></div>`;}
  else if(lv===4)more='<p class="hint wh-upgrade">Fully upgraded. The two land credits are awarded once to the builder when this tier completes.</p>';
  return html.replace(/<\/li>$/,more+'</li>');
}
function whSummary(n,now){const entries=whEntries(n).filter(e=>e.b.d<=now);return `<p class="hint wh-summary">Capacity: <b>${stockCap(n,now)} of every resource</b> · ${STOCK_CAP} base${entries.length?' + '+entries.length+' working '+(entries.length===1?'Warehouse':'Warehouses'):'. Build a Warehouse in each city to expand it.'}${n.policies?.warehouseRacks?' · racking +200':''}${n.policies?.warehouseArchive?' · archive reserve −200':''}. Resources already stored are retained if capacity falls; further production pauses for any resource over its limit.</p>`;}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||!S.nation)return;if(el.dataset.act==='wh-upgrade')whUpgrade(el.dataset.id);if(el.dataset.act==='wh-cancel')whCancel(el.dataset.id);});
HELP_EXT.push({k:'warehouses',t:'Warehouses and resource storage',body:()=>'<p>Your nation starts with room for 400 of each resource. One Warehouse may be built in every city, using one building slot. It adds 400 storage, then four upgrades, to Tier 5, add 800, 1,200, 2,000 and 3,000 more: each warehouse contributes 400, 1,200, 2,400, 4,400 or 7,400 capacity per resource. Warehouses in cities you hold add together.</p><p>Base construction costs 36 timber, 20 iron and 15 goods and takes four hours. The four upgrades cost that base × 2, 4, 8 and 16, plus 20% (87 timber, 48 iron and 36 goods for the first), and the last three take 200, 300 and 400 food as well. Bigger nations pay more for upgrades: +5% from 500 hexes, +10% from 2,000 and +15% from 5,000, plus 5% for every working Warehouse after your first, up to 30%. The upgrade panel shows what you pay extra, and the price is fixed when the upgrade starts. The four upgrade durations are 8, 16, 24 and 36 hours, before cabinet modifiers. Old capacity stays usable during work, and new capacity begins only at completion. Other construction can continue during the upgrade. Cancelling returns half the upgrade materials. Each final-tier completion awards its builder two land credits once.</p><p>Two warehouse edicts become eligible only after you hold a completed warehouse of your own. Standardised racking adds 200 national capacity per resource; reserving room for archives removes 200. Those policy adjustments apply once nationally while you hold a working warehouse. Losing or demolishing storage keeps existing resources; production resumes when the stock falls below its current capacity.</p>'});


/* ── navigation memory, search, long-page sections and actionable requirements ── */
const UXP={scope:'',route:'',entry:'',data:{pages:{},entries:{},folds:{}},snapshot:null,pop:false,pending:null,generation:0,restoring:false,saveTimer:null,resource:null,hold:0,known:new WeakSet()};
const UX_FIELDS={issues:['edictTopic','edictState'],stats:['statsTab','statsFor'],census:['censusKey','censusCmp'],cities:['cityOpen','citySite'],map:['mapViews','mapCell','mapSel'],museum:['muHall','colF','museumFor','colDetail'],achievements:['achCat','achF','achFor'],region:['regSort','rSort'],provinces:['prvSort']};
function uxScope(){if(!S.nation)return '';let uid=S.uid;try{if(!uid)uid=localStorage.getItem('edictum.uid');}catch(e){}return String(uid&&uid!=='-'?uid:'local')+':'+S.nation.seed+':'+S.nation.founded+':'+REG.id;}
function uxKey(){return S.view+(S.view==='visit'?':'+(S.visit||''):S.view==='issues'?':'+(S.result?'result':S.openIssue||'list'):'');}
function uxCleanField(k,v){
  if(k==='mapViews'){const out={};if(v&&typeof v==='object')for(const [kind,m] of Object.entries(v).slice(0,16))if(/^[\w-]{1,20}$/.test(kind)&&m&&[m.cx,m.cy,m.z].every(Number.isFinite)&&m.z>=.05&&m.z<=200&&Math.abs(m.cx)<=10000000&&Math.abs(m.cy)<=10000000)out[kind]={cx:m.cx,cy:m.cy,z:m.z};return out;}
  if(k==='colF'){const out={};for(const p of ['own','rar','set'])if(typeof v?.[p]==='string'&&v[p].length<=80)out[p]=v[p];return out;}
  if(v===null)return null;if(typeof v==='string'&&v.length<=120)return v;
  if(['mapCell','mapSel','citySite'].includes(k)&&Number.isFinite(v))return v;return undefined;
}
function uxCleanData(raw){
  const out={pages:Object.create(null),entries:Object.create(null),folds:Object.create(null)};if(!raw||typeof raw!=='object')return out;
  for(const key of ['pages','entries'])if(raw[key]&&typeof raw[key]==='object')for(const [id,v] of Object.entries(raw[key]).slice(-80)){
    if(id.length>180||!v||typeof v!=='object'||typeof v.view!=='string'||v.view.length>60||typeof v.route!=='string'||v.route.length>160||!Number.isFinite(v.y)||v.y<0||v.y>1000000)continue;
    const fields={};for(const k of Object.hasOwn(UX_FIELDS,v.view)?UX_FIELDS[v.view]:[])if(Object.hasOwn(v.fields||{},k)){const val=uxCleanField(k,v.fields[k]);if(val!==undefined)fields[k]=val;}
    out[key][id]={route:v.route,view:v.view,y:v.y,fields,...(cvHeightsOk(v.h)?{h:v.h.map(p=>[p[0],Math.round(p[1]*100)/100,p[2]])}:{}),...(v.pp&&typeof v.pp==='object'?{pp:{tab:['book','design','arrange'].includes(v.pp.tab)?v.pp.tab:'book',dtab:['c','g','s'].includes(v.pp.dtab)?v.pp.dtab:'c',at:Number.isInteger(v.pp.at)?clamp(v.pp.at,0,19):0}}:{})};
  }
  if(raw.folds&&typeof raw.folds==='object')for(const [k,v] of Object.entries(raw.folds).slice(-300))if(k.length<200&&typeof v==='boolean')out.folds[k]=v;
  return out;
}
function uxInit(){
  const scope=uxScope();if(scope===UXP.scope)return;UXP.scope=scope;UXP.route='';UXP.entry='';UXP.snapshot=null;UXP.resource=null;
  let raw=null;try{raw=JSON.parse(sessionStorage.getItem('edictum.ux:'+scope)||'null');}catch(e){}UXP.data=uxCleanData(raw);
}
function uxPersist(){if(!UXP.scope)return;try{UXP.data=uxCleanData(UXP.data);sessionStorage.setItem('edictum.ux:'+UXP.scope,JSON.stringify(UXP.data));}catch(e){}}
function uxSnapshot(){
  const fields={};for(const k of UX_FIELDS[S.view]||[])if(S[k]!==undefined)try{fields[k]=clone(S[k]);}catch(e){}
  const h=cvMeasure();
  return {route:uxKey(),view:S.view,y:Math.max(0,window.scrollY||0),fields,...(h?{h}:{}),...(S.view==='passport'?{pp:{tab:PP.tab,at:PP.at}}:{})};
}
function uxCapture(){
  if(!S.nation||uxScope()!==UXP.scope||!UXP.route||UXP.restoring)return;
  /* the page is still the one left (its view may have changed already): its place and the shape of its sections now */
  const h=uxKey()===UXP.route?null:cvMeasure(),snap=uxKey()===UXP.route?uxSnapshot():{...UXP.snapshot,y:Math.max(0,window.scrollY||0),...(h?{h}:{})};if(!snap?.route)return;
  UXP.data.pages[snap.route]=snap;if(UXP.entry)UXP.data.entries[UXP.entry]=snap;UXP.snapshot=snap;uxPersist();
}
function uxBeforeNavigation(v){
  uxInit();UXP.intent=null;if(!UXP.pop){uxCapture();const fields={},key=v==='visit'?'visit:'+S.visit:v==='issues'?'issues:list':v,saved=UXP.data.pages[key];
    if(saved)for(const k of UX_FIELDS[v]||[])if(S[k]!==undefined&&JSON.stringify(S[k])!==JSON.stringify(saved.fields[k]))fields[k]=clone(S[k]);
    if(v==='stats'&&S.statsKeep){fields.statsFor=S.statsFor;fields.statsTab=S.statsTab;}UXP.intent={view:v,fields};}
  UXP.navigating=true;if(v!=='trade'&&S.view==='trade')UXP.resource=null;
}
function uxEntry(){
  let id=history.state?.uxEntry;if(typeof id!=='string'||id.length>70){id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{history.replaceState({...history.state,uxEntry:id},'',location.href);}catch(e){}}
  return id;
}
function uxPrepare(rewardJump){
  uxInit();if(!S.nation){navQjClose(false);document.documentElement.classList.remove('ux-has-sections');return null;}const route=uxKey(),changed=route!==UXP.route||UXP.pop||UXP.navigating;UXP.navigating=false;
  UXP.ignoreDetails=true;if(!changed)return null;if(UXP.route&&!UXP.pop)uxCapture();cvHold(null);
  UXP.restoring=false;++UXP.generation;const entry=uxEntry(),saved=rewardJump?null:(UXP.pop&&UXP.data.entries[entry]?.route===route?UXP.data.entries[entry]:UXP.data.pages[route]);UXP.pop=false;
  if(saved){for(const k of UX_FIELDS[S.view]||[])if(Object.hasOwn(saved.fields,k))S[k]=clone(saved.fields[k]);if(S.view==='passport'&&saved.pp)Object.assign(PP,saved.pp);}
  if(UXP.intent?.view===S.view)Object.assign(S,UXP.intent.fields);UXP.intent=null;
  if(S.view==='cities'&&S.cityOpen&&!cityList(S.nation).some(c=>c.id===S.cityOpen))S.cityOpen=null;
  if(S.view==='map'&&S.mapCell!=null&&(!Number.isInteger(S.mapCell)||S.mapCell<0||S.mapCell>=MAP.N))S.mapCell=null;
  const explicit=UXP.pending;if(explicit?.view===S.view){explicit.setup?.();UXP.pending=null;if(S.view==='cities'&&typeof cxvLand==='function')cxvLand(explicit.target);}
  return {route:uxKey(),entry,y:explicit?0:saved?.y||0,explicit,h:explicit?null:saved?.h||null};
}
/* A page put back where the reader had it: a return to it, Back, or a page drawn afresh while scrolled, as under a
   browser's translation (2026-11-23). A long page's sections far from the window are laid out only when they come near
   (content-visibility), and in a page just drawn those above the point to go back to would hold only a placeholder's
   height: the reader would land somewhere else. So each such section's height when the reader left the page (laid out,
   or the placeholder it then had) is kept in the page's snapshot (uxSnapshot's h: [child index, px, its classes]) and put
   back as the sections' placeholders before the scroll (cvHold: a style of its own, which a page drawn again in place
   keeps; a section takes its height only in the same place and with the same classes). The page then has the shape the
   reader left it in, and lays out no more than it would have. A snapshot without heights (from an older build) has every
   section laid out for that one scroll instead (cvFull), the far ones let go again two frames later, their heights then
   remembered by the browser. var: render() may run before this point of the script has. */
/* the sections' heights as the browser last laid them out, kept by a ResizeObserver (no layout asked for). Taken with
   getBoundingClientRect after each scroll, they made the browser lay the page out there and then: 0.3 s each time on
   the Achievements page on a phone (scroll speed, 4 Dec 2026). A section not seen by the observer yet is measured. */
const CVH={ro:null,h:new WeakMap(),on:new Set()};
function cvHeight(s){const h=CVH.h.get(s);return h!=null?h:s.getBoundingClientRect().height;}
function cvObserve(){
  if(!window.ResizeObserver)return;
  if(!CVH.ro)CVH.ro=new ResizeObserver(es=>{for(const e of es){const b=e.borderBoxSize&&e.borderBoxSize[0];CVH.h.set(e.target,b?b.blockSize:e.target.getBoundingClientRect().height);}});
  for(const s of CVH.on)if(!s.isConnected){CVH.ro.unobserve(s);CVH.on.delete(s);CVH.h.delete(s);}
  let w=null;try{w=document.querySelector('#main>.wrap');}catch(e){}if(!w)return;
  for(const s of w.children)if(!CVH.on.has(s)&&s.matches('section.section,.nation-grid')){CVH.on.add(s);CVH.ro.observe(s);}
}
function cvMeasure(){let w=null;try{w=document.querySelector('#main>.wrap');}catch(e){}if(!w)return null;const out=[];let i=0;
  for(const s of w.children){if(s.matches('section.section,.nation-grid'))out.push([i,Math.round(cvHeight(s)*100)/100,[...s.classList].filter(c=>/^[a-z][\w-]*$/i.test(c)&&!/^ux-/.test(c)).join('.')]);i++;}
  return out.length?out:null;}
function cvHeightsOk(h){return Array.isArray(h)&&h.length<=80&&h.every(p=>Array.isArray(p)&&p.length===3&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<400&&Number.isFinite(p[1])&&p[1]>=0&&p[1]<500000&&typeof p[2]==='string'&&/^[a-z][\w.-]{0,160}$/i.test(p[2]));}
function cvHold(h){let st=document.getElementById('cv-hold');
  if(!cvHeightsOk(h)||!h.length){if(st)st.remove();return;}
  if(!st){st=document.createElement('style');st.id='cv-hold';document.head.appendChild(st);}
  st.textContent=h.map(([i,px,c])=>`#main>.wrap>:nth-child(${i+1}).${c}{contain-intrinsic-size:auto ${px}px}`).join('');}
/* and, the page's shape put back exactly, the browser's scroll anchoring held off for the scroll: as the section in view
   is laid out it moved the reader a few pixels each time (html.cv-still) */
var cvStillN=0;
function cvStill(){const R=document.documentElement,n=++cvStillN;R.classList.add('cv-still');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(n===cvStillN)R.classList.remove('cv-still');}));}
var cvFullN=0;
function cvFull(){const R=document.documentElement,n=++cvFullN;R.classList.add('cv-full');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(n===cvFullN)R.classList.remove('cv-full');}));}
function uxAfter(plan,rewardJump,focus){
  if(!S.nation)return;uxInit();uxSections();uxDetails();uxAddUnlocks();uxResourceNotice();setTimeout(()=>{UXP.ignoreDetails=false;},0);
  const route=uxKey();UXP.route=route;UXP.entry=plan?.entry||uxEntry();UXP.snapshot=uxSnapshot();
  if(!plan&&!rewardJump&&focus?.id&&(!document.activeElement||document.activeElement===document.body)){const el=document.getElementById(focus.id);if(el){if(focus.tab!=null)el.setAttribute('tabindex',focus.tab);el.focus({preventScroll:true});}}
  if(!plan||rewardJump||rewardRoute(location.hash))return;const gen=++UXP.generation;UXP.restoring=true;
  requestAnimationFrame(()=>{if(gen!==UXP.generation||uxKey()!==route)return;UXP.restoring=false;
    /* a guide that opened before this frame has the page scrolled to what it points at, and keeps it there. Put back at its
       place and scrolled again in one frame, Chrome dropped the second scroll and the sheet covered it (30 December 2026) */
    if(TUT.g&&TUT.g.el.isConnected){tutPlace(true);uxCapture();return;}
    if(plan.explicit?.target){if(!uxJump(plan.explicit.target)){helpLater(plan.explicit.target);window.scrollTo({top:0,left:0,behavior:'instant'});}}else{if(plan.y>0){if(plan.h){cvHold(plan.h);cvStill();}else cvFull();}window.scrollTo({top:plan.y,left:0,behavior:'instant'});}uxCapture();});
}
function uxHashView(hash){const m=/^visit\/([\w-]{1,60})$/.exec(hash);if(m){S.visit=m[1];return 'visit';}
  const nw=/^devnews\/([A-Za-z0-9]{20})$/.exec(hash);if(nw){NW.focus=nw[1];NW.oneErr='';return 'devnews';}
  const v=HASH_VIEW[hash]||hash,to=VIEW_MOVED[v];if(!to)return v;
  try{history.replaceState(null,'','#'+(VIEW_HASH[to]||to));}catch(e){}return to;}
function uxOpen(view,setup,target){uxCapture();UXP.pending={view,setup,target};go(view);}
function uxVisit(id){if(id===myId()){go('nation');return;}uxCapture();S.visit=id;uxOpen('visit',()=>{S.visit=id;},'.hero');}
/* a nation's page, wherever it lives (2026-12-03, the owner: a name in the chat opens that nation's page, a nation of
   another region's too). One of this region's opens here (uxVisit). One of another region opens that region read-only,
   as the World page's Visit does, straight onto its page (obsEnter); one of the reader's own region, while visiting
   elsewhere, brings the tab home onto it. reg: the nation's region when the caller knows it (a world chat line carries
   it); else summaries/ (public) says. A nation found nowhere opens here, where its page says it no longer exists. */
function natCan(reg){
  if(!reg||!REG_BY_ID[reg])return false;if(reg===REG.id)return true;
  return obsCan()&&!(regDisabled(reg)&&!S.isOwner&&reg!==HOME_REG.id);
}
function natWhy(reg){
  if(!REG_BY_ID[reg])return 'That nation could not be found. It may have been dissolved.';
  if(regDisabled(reg)&&!S.isOwner&&reg!==HOME_REG.id)return `${regName(reg)} is closed to visitors for now.`;
  if(S.banned)return 'A suspended nation cannot visit other regions.';
  if(PV)return 'The player view does not visit other regions.';
  if(S.mode==='local'||!S.db||!S.uid)return 'Nations of other regions open once you are online and signed in.';
  return 'Found a nation first, then you can visit the nations of other regions.';
}
const NAT_REG=new Map();
function natRegOf(id){
  const x=XN.get(id);if(x&&x.reg)return Promise.resolve(x.reg);
  if(NAT_REG.has(id))return NAT_REG.get(id);
  if(!S.db)return Promise.resolve('');
  const p=Promise.resolve().then(()=>S.db.doc('summaries/'+id).get()).then(sn=>{const d=sn.exists?sn.data()||{}:null;return d&&typeof d.reg==='string'?d.reg:'';},()=>'');
  NAT_REG.set(id,p);p.then(r=>{if(!r)NAT_REG.delete(id);});return p;
}
function natGo(id,reg){
  if(!id||typeof id!=='string')return;
  if(id===myId()||findNation(id)||NPC_SET.has(id)||S.mod&&S.mod[id]&&S.mod[id].hidden){uxVisit(id);return;}
  const to=r=>{
    if(!r||r===REG.id||!REG_BY_ID[r]){uxVisit(id);return;}
    if(!natCan(r)){toast(natWhy(r));return;}
    toast(`Opening its page in ${regName(r)}, read-only…`);obsEnter(r,id);
  };
  if(reg&&REG_BY_ID[reg]&&reg!==REG.id)to(reg);else natRegOf(id).then(to);
}
/* a nation of another region, by its summary (XN, as letters keep them), for a page opened by its link */
function natFar(id){
  if(!id||findNation(id))return null;xnLoad(id);const x=XN.get(id);
  return x&&x.reg&&x.reg!==REG.id&&REG_BY_ID[x.reg]?{nm:x.n.name,reg:x.reg}:null;
}
function uxJump(target){
  let el=typeof target==='string'?document.querySelector(target):target;
  /* a card of the Achievements register not drawn yet (it fills in just after the page): the register is drawn first */
  if(!el&&typeof target==='string'&&document.querySelector('#main [data-ach-fill]')){achFillAll();el=document.querySelector(target);}
  if(!el)return false;let nativeChanged=false;
  for(let p=el;p&&p!==document.body;p=p.parentElement){if(p.tagName==='DETAILS'){p.open=true;UXP.data.folds[uxDetailKey(p)]=false;nativeChanged=true;}if(p.classList?.contains('ux-folded'))uxFold(p,false);if(p.classList?.contains('help-sec')&&!p.classList.contains('hs-open'))helpOpenSec(p.dataset.k);}if(nativeChanged)uxPersist();
  /* Entrance animations translate the column and its cards. Scroll to their layout position so
     the target stays below the sticky navigation after those cosmetic translations finish. */
  const dw=el.closest&&el.closest('.cx-drw-b');
  if(dw){const bar=dw.querySelector('.cx-cats'),off=(bar&&!bar.contains(el)?bar.getBoundingClientRect().height:0)+12;dw.scrollTop+=el.getBoundingClientRect().top-dw.getBoundingClientRect().top-off;}
  else{cvOpen(el);const y=uxJumpY(el);window.scrollTo({top:y,left:0,behavior:'instant'});}
  if(!/^(INPUT|SELECT|BUTTON|A)$/.test(el.tagName))el.setAttribute('tabindex','-1');el.focus({preventScroll:true});uxHold(el,typeof target==='string'?target:'');return true;
}
/* A target inside a section not laid out yet (content-visibility: a 600 px placeholder) used to move after the jump:
   the section laid out to its real height under the reader, and the browser's scroll anchoring, holding on to the
   section below it, carried the page on by the difference, which uxHold took for the reader's own scroll (2026-11-23:
   the milestones link left the list 800 px above the window). So the sections around the target are laid out before
   it is measured, and let go two frames later, the browser then remembering their heights; the anchor is then inside
   the target's section, and sections above it that lay out later leave the target where it is. */
function cvOpen(el){
  for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){let cv='';try{cv=getComputedStyle(p).contentVisibility;}catch(e){}
    if(cv!=='auto'||p.style.contentVisibility)continue;p.style.contentVisibility='visible';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{p.style.removeProperty('content-visibility');}));}
}
function uxJumpY(el){let top=0;for(let node=el;node;node=node.offsetParent)top+=node.offsetTop+(node.offsetParent?.clientTop||0);
  const offset=navNarrow()?145:75;return Math.max(0,Number.isFinite(top)?top-offset:el.getBoundingClientRect().top+window.scrollY-offset);}
/* The page can still move under a jump for a moment: a save draws it again, a section gains its fold control, a
   font arrives. Until the reader scrolls, keep the target where the jump put it, and focused. */
function uxHold(el,sel){
  const gen=++UXP.hold,id=el.id;let y=window.scrollY;
  for(const t of [60,160,360,700,1200])setTimeout(()=>{
    if(gen!==UXP.hold||Math.abs(window.scrollY-y)>1)return;
    const cur=el.isConnected?el:(id&&document.getElementById(id))||(sel&&document.querySelector(sel));if(!cur)return;
    const want=uxJumpY(cur);if(Math.abs(want-window.scrollY)>1){window.scrollTo({top:want,left:0,behavior:'instant'});y=window.scrollY;}
    if(cur!==document.activeElement&&(!document.activeElement||document.activeElement===document.body)){if(!/^(INPUT|SELECT|BUTTON|A)$/.test(cur.tagName))cur.setAttribute('tabindex','-1');cur.focus({preventScroll:true});}
  },t);
}
const UX_SETTINGS=[
  {v:'focus:currency',l:'Currency designer',g:'Design',words:'money banknote coin notes currency symbol code',view:'customise',target:'#cz-sec-c'},
  {v:'focus:flag',l:'Flag Studio: layers and design',g:'Design',words:'flag emblem stripes border layers rotate canton studio',view:'customise',target:'#cz-sec-e [data-fst="open"]'},
  {v:'focus:script',l:'Script Studio: your nation’s letters',g:'Design',words:'script alphabet letters writing runes glyphs signs language calligraphy studio numerals ink pen cyrillic greek',view:'customise',target:'#cz-sec-y [data-scs="open"]'},
  {v:'focus:passport',l:'Passport designer',g:'Design',words:'passport cover pages stamp visas',view:'customise',target:'#cz-sec-p'},
  {v:'focus:appearance',l:'Game appearance',g:'Settings',words:'theme accent colour color density font text size motion',view:'settings',target:'#set-appearance'},
  {v:'focus:sound',l:'Sound effects',g:'Settings',words:'sound sounds audio mute quiet silent volume seal stamp dice vibrate buzz',view:'settings',target:'#set-sound'},
  {v:'focus:rates',l:'Resource gains per hour or per day',g:'Settings',words:'stockpile resources food timber iron oil goods gain growth rate hourly daily',view:'settings',target:'#set-rates'},
  {v:'focus:edicts',l:'Edict delivery and topics',g:'Settings',words:'frequency waiting edicts topics pace',view:'settings',target:'#s-freq'}
];
function uxScore(query,label,words=''){const q=query.trim().toLowerCase(),l=label.toLowerCase();if(!q)return -1;if(l.startsWith(q))return .5;if(l.includes(q))return 2;if(q.split(/\s+/).every(w=>(l+' '+words.toLowerCase()).includes(w)))return 4;return -1;}
const uxQjItemsBase=navQjItems;
navQjItems=function(query){
  const out=uxQjItemsBase(query),q=query.trim();if(!q)return out;let i=out.length+100;
  const add=(v,l,g,words)=>{const s=uxScore(q,l,words);if(s>=0)out.push({v,l,g,s,i:i++});};
  for(const x of UX_SETTINGS)if(!x.when||x.when())add(x.v,x.l,x.g,x.words);
  if(q.length>=2){for(const x of allNations())add('nation:'+x.id,x.n.name,'Nations · '+REG.name,x.n.pretitle+' '+x.n.capital);
    for(const c of cityState(territory()).all.filter(c=>c.active))add('city:'+c.c,c.nm,'Cities · '+c.fn.name,c.cap?'capital city':'city');}
  const seen=new Set();return out.sort((a,b)=>a.s-b.s||a.i-b.i).filter(x=>!seen.has(x.v)&&seen.add(x.v)).slice(0,60);
};
const uxQjGoBase=navQjGo;
navQjGo=function(v){
  navQjClose(false);if(v?.startsWith('nation:')){const id=v.slice(7);if(findNation(id))uxVisit(id);return;}
  if(v?.startsWith('city:')){const c=cityState(territory()).byCell.get(+v.slice(5));if(!c)return;
    if(c.fid===myId())uxOpen('cities',()=>{S.cxSel=c.id;S.cityOpen=c.id;S.cxBp=null;},'#'+CSS.escape('city-'+c.id));else uxOpen('map',()=>{centerMain(c.c,NEAR_Z);S.mapCell=c.c;S.mapSel=null;},'[data-map="main"]');return;}
  const item=UX_SETTINGS.find(x=>x.v===v);if(item){uxOpen(item.view,item.setup,item.target);return;}uxQjGoBase(v);
};
function uxSearchButton(){return `<button type="button" class="ux-search-button" data-act="nav-qj-open" aria-label="Search game" title="Search game (Ctrl/Cmd + K)">${NAV_SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',19)}</button>`;}
function uxPrimarySections(rows,view){
  const important={nation:['Overview','Factbook','Territory','Cities','Recent legislation']};
  if(important[view])return important[view].map(title=>rows.find(row=>row.title===title)).filter(Boolean);
  return rows.filter(({host})=>!host.parentElement?.closest('section,fieldset,article,aside')).slice(0,5);
}
function uxFold(host,closed,persist=true){
  host.classList.toggle('ux-folded',closed);const b=host.querySelector(':scope>.ux-section-heading .ux-fold-toggle');if(b){b.setAttribute('aria-expanded',String(!closed));b.textContent=closed?'Expand':'Collapse';}
  if(persist){UXP.data.folds[host.dataset.uxSection]=closed;uxPersist();}
}
/* whether an element is shown (has boxes), as el.getClientRects().length tells it, without laying out a section the
   browser is skipping (content-visibility): checkVisibility() reads only the styles, and is true only where there are
   boxes; where it is false (display none, or in a closed fold, which still has boxes) the boxes are counted as before.
   A heading inside one of the page's own sections (.wrap>section.section, .wrap>.nation-grid: layout.css skips them
   while they are off screen) is shown when its section is and nothing between them hides it: a [hidden] element, or
   the body of a folded section. Asked of the heading itself, checkVisibility() had the browser work out the styles of
   the whole skipped section and lay it out, 40 to 200 ms a section on a slow phone's first page, for sections nothing
   else touches before the first paint (load speed, idea 3, 12 Dec 2026; test/load-speed.mjs checks the same sections
   are found as with every section laid out) */
const UX_HIDES='[hidden],.ux-folded>:not(.ux-section-heading):not(.ux-fold-summary)';
function uxBoxed(el){return !!(el.checkVisibility&&el.checkVisibility())||el.getClientRects().length>0;}
function uxShown(el){const host=el.parentElement&&el.parentElement.closest(CV_HOST);return host?uxBoxed(host)&&!el.closest(UX_HIDES):uxBoxed(el);}
function uxSections(){
  document.documentElement.classList.remove('ux-has-sections');
  const root=document.querySelector('#main>.wrap');if(!root||!['nation','stats','cities','trade','passport','museum'].includes(S.view))return;
  const candidates=[...root.querySelectorAll('h2,fieldset>legend')].filter(h=>!h.closest('dialog,[role="dialog"],.ux-sections,.pg-charter,.pg-first,.account-link-card')&&uxShown(h)),rows=[],seen=new Set();
  for(const h of candidates){const copy=h.cloneNode(true);copy.querySelectorAll('.fs-n,.ux-fold-toggle').forEach(e=>e.remove());const title=copy.textContent.trim();if(!title||title.length>100)continue;const host=h.parentElement;
    if(host===root||host.closest('.city,.bld,.opts,.mu-tiles')||seen.has(host))continue;seen.add(host);rows.push({h,host,title});if(rows.length>=24)break;}
  if(rows.length<3)return;
  rows.forEach(({h,host,title},i)=>{if(!h.id)h.id='ux-sec-'+S.view+'-'+i;const key=S.view+':'+title+':'+i,foldable=host!==root&&!host.parentElement?.closest('fieldset')&&['SECTION','FIELDSET'].includes(host.tagName)&&host.children.length>1;
    if(foldable){host.dataset.uxSection=key;host.classList.add('ux-foldable');h.classList.add('ux-section-heading');
      const b=document.createElement('button');b.type='button';b.className='linkish small ux-fold-toggle';b.dataset.act='ux-section-toggle';b.setAttribute('aria-expanded','true');b.textContent='Collapse';h.appendChild(b);
      const summary=document.createElement('p');summary.className='hint ux-fold-summary';summary.textContent=(host.querySelector('p:not(.ux-fold-summary)')?.textContent||'Expand to view this section.').trim().slice(0,130);h.after(summary);uxFold(host,!!UXP.data.folds[key],false);}});
  const links=uxPrimarySections(rows,S.view);if(links.length<2)return;
  const nav=document.createElement('nav');nav.className='ux-sections';nav.setAttribute('aria-label','Jump to section');
  nav.innerHTML=`<label class="ux-section-select" for="ux-section-select">Jump to section <select id="ux-section-select"><option value="">Choose a section…</option>${links.map(({h,title})=>`<option value="${esc(h.id)}">${esc(title)}</option>`).join('')}</select></label><div class="ux-section-links">${links.map(({h,title})=>`<button type="button" class="linkish small" data-act="ux-section-jump" data-id="${esc(h.id)}">${esc(title)}</button>`).join('')}</div>`;
  const header=root.querySelector(':scope>.vh');if(header)header.after(nav);else root.prepend(nav);document.documentElement.classList.add('ux-has-sections');
}
function uxDetailKey(el){const base=el.dataset.uxk||el.id||el.dataset.fgg||((el.querySelector(':scope>summary')?.textContent||'').trim().slice(0,80)+':'+[...document.querySelectorAll('#main details')].indexOf(el));return 'native:'+S.view+':'+base;}
/* a panel drawn open tells of it with a toggle event a moment later, which is not the player's. The timer that has a redraw's
   own toggles ignored (uxAfter) can end before it, set by a redraw just before: the map's layers then counted as opened by
   the player, and lay over the middle of the map from there on (26 Dec 2026). So a panel's first event counts for nothing
   when it says open, unless the panel was drawn closed (UXP.known); a click is kept at once by its own listener */
function uxDetails(){for(const el of document.querySelectorAll('#main details')){if(!el.open)UXP.known.add(el);const key=uxDetailKey(el),closed=UXP.data.folds[key];if(typeof closed==='boolean'&&el.open===closed){el.dataset.uxSilent='1';el.open=!closed;}}}
function uxUnlockInfo(id){
  const a=ACH_BY_U[id];if(a)return {label:'View achievement',view:'achievements',target:'#'+CSS.escape('ach-'+a.id),setup:()=>{S.achFor=null;S.achCat=a.c;S.achF='all';}};
  const set=Object.values(COL_SET_BY_ID).find(s=>(Array.isArray(s.u)?s.u:[s.u]).includes(id));if(set)return {label:'View collection',view:'museum',target:'#'+CSS.escape('col-'+set.id),setup:()=>{S.museumFor=null;S.muHall='collection';S.colF={own:'all',rar:'',set:set.id};S.colDetail=null;}};
  if(UNLOCKS[id]?.src==='bld')return {label:'View required building',view:'cities',target:'.cat-wrap',setup:()=>{S.cityOpen=cityList(S.nation)[0]?.id||null;}};
  return {label:'View requirements',view:UNLOCKS[id]?.src==='points'?'achievements':'nation',target:'.vh'};
}
function uxAddUnlocks(){
  for(const el of document.querySelectorAll('#main [data-ux-unlock],#main .locked[data-id],#main .locked[data-v]')){
    const id=el.dataset.uxUnlock||el.dataset.id||el.dataset.v;if(!id||!UNLOCKS[id]||!czLocked(id)||el.parentElement?.classList.contains('ux-unlock-wrap')||el.closest('.cz-pk,.cz-col'))continue;/* Customise's picker and Collection say it themselves */
    const info=uxUnlockInfo(id),b=document.createElement('button');b.type='button';b.className='linkish small ux-unlock-link';b.dataset.act='ux-unlock';b.dataset.id=id;b.textContent=info.label;b.setAttribute('aria-label',info.label+' for '+UNLOCKS[id].n);
    if(el.tagName==='BUTTON'||el.getAttribute('role')==='img'){const wrap=document.createElement('span');wrap.className='ux-unlock-wrap';el.before(wrap);wrap.append(el,b);}else if(!el.querySelector('.ux-unlock-link'))el.appendChild(b);
  }
}
function uxCostRequirements(cost,stock,gold,n){
  return `<ul class="ux-requirements" aria-label="Required materials">${RES.filter(r=>cost[r]>0).map(r=>{const met=num0(stock[r])+1e-6>=cost[r],need=Math.max(0,Math.ceil(cost[r]-num0(stock[r])));return `<li class="${met?'met':'missing'}"><span class="ux-req-mark" aria-label="${met?'Available':'Missing'}">${met?'✓':'○'}</span><span>${esc(RES_INFO[r][0])} <b>${fmtStock(stock[r])}/${cost[r]}</b></span>${met?'':`<button type="button" class="linkish small" data-act="ux-resource" data-r="${r}" data-need="${need}">Trade for ${esc(resName(r))}</button>`}</li>`;}).join('')}${gold>0?(s=>`<li class="${s?'missing':'met'}"><span class="ux-req-mark" aria-label="${s?'Missing':'Available'}">${s?'○':'✓'}</span><span>Gold <b>${Math.floor(rareNow(n,'gold',Date.now())+1e-6)}/${gold}</b></span>${s?'<button type="button" class="linkish small" data-act="rare-mk" data-r="gold">Trade for gold</button>':''}</li>`)(tierGoldShort(n,gold)):''}</ul>`;
}
function uxBuildRequirements(ct,B,p,k){
  /* a research building is not waiting on people: send the player to the Research Lab, not to the milestones */
  if(!p)return '';if(p.k==='lock')return RS_BLD[k]?'<button type="button" class="linkish small" data-act="ux-research">View the research it needs</button>':'<button type="button" class="linkish small" data-act="ux-milestones">View population milestones</button>';
  if(p.k==='lead')return '<button type="button" class="linkish small" data-act="ux-government">View government requirements</button>';
  /* waiting for another building: its reason says which, and the terrain has nothing to do with it */
  if(p.k==='need')return p.b?'':`<button type="button" class="linkish small" data-act="ux-map-city" data-cell="${ct.c}">View this city’s terrain</button>`;
  if(p.k==='room')return `<button type="button" class="linkish small" data-act="ux-city-blocks" data-id="${esc(ct.id)}">View city building space</button>`;return '';
}
function uxResourceNotice(){
  if(S.view!=='trade'||!UXP.resource)return;const root=document.querySelector('#main>.wrap');if(!root)return;const {r,need}=UXP.resource;
  const note=document.createElement('aside');note.className='ux-resource-notice';note.setAttribute('role','status');note.innerHTML=`<b>Looking for ${esc(resName(r))}</b><p>Your previous action needed ${need} more. Review the available partners and negotiate a deal here.</p><button type="button" class="linkish small" data-act="ux-material-back">Return to the previous page</button>`;
  root.querySelector(':scope>.vh')?.after(note);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-act],a,summary'))uxCapture();},true);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||!S.nation)return;const a=el.dataset.act;
  if(a==='nav-qj-open'){if(S.moreOpen)navMore(false);navQjOpen();}
  if(a==='ux-section-toggle')uxFold(el.closest('[data-ux-section]'),!el.closest('[data-ux-section]').classList.contains('ux-folded'));
  if(a==='ux-section-jump')uxJump(document.getElementById(el.dataset.id));
  if(a==='ux-unlock'){const info=uxUnlockInfo(el.dataset.id);uxOpen(info.view,info.setup,info.target);}
  if(a==='ux-resource'){const r=el.dataset.r,need=+el.dataset.need;if(RES.includes(r)&&Number.isFinite(need)&&need>0){UXP.resource={r,need,back:S.view};uxOpen('trade',null,'.ux-resource-notice');}}
  if(a==='ux-material-back'){const back=UXP.resource?.back||'cities';UXP.resource=null;go(back);}
  if(a==='ux-milestones')uxOpen('nation',null,'.miles');
  if(a==='ux-research')uxOpen('research',null,'.vh');
  if(a==='ux-government')uxOpen('government',null,'.ldr-gov');
  if(a==='ux-science')uxOpen('stats',()=>{S.statsTab='overview';},'.vh');
  if(a==='ux-map-city'){const c=+el.dataset.cell;if(Number.isInteger(c)&&c>=0&&c<MAP.N)uxOpen('map',()=>{centerMain(c,NEAR_Z);S.mapCell=c;},'[data-map="main"]');}
  if(a==='ux-city-blocks')uxJump(document.getElementById('city-'+el.dataset.id));
});
document.addEventListener('toggle',e=>{const el=e.target;if(el.tagName!=='DETAILS'||!el.closest('#main')||!S.nation)return;const drawn=!UXP.known.has(el);UXP.known.add(el);if(el.dataset.uxSilent){delete el.dataset.uxSilent;return;}if(UXP.ignoreDetails||drawn&&el.open)return;UXP.data.folds[uxDetailKey(el)]=!el.open;uxPersist();},true);
document.addEventListener('change',e=>{if(e.target.id==='ux-section-select'){uxJump(document.getElementById(e.target.value));e.target.value='';}});
/* the place kept as the reader scrolls: at the pause, in an idle moment after it. Read at once, the place (scrollY) had
   the browser lay out there and then what the work held for the pause had just changed (a page drawn again, 0.1-0.35 s
   on a phone), which the next frame lays out anyway. A scroll begun again before then keeps it for its own pause; a
   page left or a tab put away keeps it at once (uxBeforeNavigation, uxPrepare, pagehide, visibilitychange) */
function uxCaptureIdle(){if(!window.requestIdleCallback){uxCapture();return;}requestIdleCallback(()=>{if(!scrollBusy())uxCapture();},{timeout:1000});}
window.addEventListener('scroll',()=>{if(UXP.restoring)return;clearTimeout(UXP.saveTimer);UXP.saveTimer=setTimeout(()=>scrollQuiet(uxCaptureIdle),120);},{passive:true});
window.addEventListener('pagehide',uxCapture);
/* a phone may close a tab it put away without a pagehide: the place is kept as the tab is put away too */
document.addEventListener('visibilitychange',()=>{if(document.hidden)try{uxCapture();}catch(e){}});
window.addEventListener('popstate',()=>{uxCapture();UXP.pop=true;},true);
try{history.scrollRestoration='manual';}catch(e){}
HELP_EXT.push({k:'navigation-polish',t:'Search, page memory and requirements',body:()=>'<p>Use Search game, Ctrl/Cmd + K or / to find a page, a known nation, a city, a building, an achievement, a section of this guide, an edict waiting on your desk, or a specific designer. Searching currency, flag or passport offers direct links to the relevant editor. City results open your own city plans or show other cities on the map; a building opens in a city’s Build tab. On a phone, the search box sits at the top of All pages, with the pages you opened lately.</p><p>An open edict says where it stands on your desk, with the edict before and after it a click (or, on a phone, a swipe) away. Keys: 1, 2 or 3 picks a motion and V the veto, and the same key again (or Enter) decides; ← and → move along your desk, P pins, Esc goes back. Press ? anywhere for every key.</p><p>Once you have opened a page on five visits, its introduction folds to one line; More opens it again.</p><p>Page position, selected filters and tabs, and map zoom are remembered on this device and in the browser’s Back/Forward history. Jump to section helps with long pages; you can collapse major sections and your choice is remembered for this account and region. Direct links to achievements and artefacts still open their exact targets.</p><p>Material checklists show available stock against the amount needed. A missing resource offers a shortcut to Trade, and locked designs link to the achievement, collection or building that unlocks them. Navigation and search do not buy, build or spend resources.</p>'});


/* ── progressive feature reveals for newly founded nations ── */
const PG_KEYS=['charter','map','warehouse','finance'];
function pgNorm(raw){if(!raw||raw.v!==1)return null;return {v:1,u:PG_KEYS.filter(k=>Array.isArray(raw.u)&&raw.u.includes(k))};}
function pgNew(n){return !!n&&!n.npc&&!!pgNorm(n.onb);}
function pgEligible(n,k,now=Date.now()){
  if(!n)return false;
  if(k==='map')return ((n.cities||[]).length>0&&new Set((n.claims||[]).filter(c=>Number.isInteger(c.c)).map(c=>c.c)).size>=3)||!!n.mapPlan||(n.infra||[]).length>0;
  if(k==='warehouse')return RES.some(r=>num0(n.stock?.[r])>=280)||(n.cities||[]).some(c=>(c.b||[]).some(b=>b.k==='warehouse'));
  if(k==='finance')return (Number.isFinite(n.founded)&&now-n.founded>=7*DAY)||(n.log||[]).some(l=>l.k==='trade'||l.k==='tradeend')||(n.deals||[]).some(d=>d.a===1||String(d.w||'').startsWith('npc-'))||(n.cov||[]).some(o=>o.k==='c');
  return false;
}
function pgAvailable(n,k,now=Date.now()){return !!n&&(!PG_KEYS.includes(k)||!pgNew(n)||pgNorm(n.onb).u.includes(k)||pgEligible(n,k,now));}
function pgMerge(n,old,now){
  if(!pgNew(n))return [];const before=pgNorm(old?.onb)?.u||[],earned=pgNorm(n.onb).u;
  n.onb={v:1,u:PG_KEYS.filter(k=>before.includes(k)||earned.includes(k)||pgEligible(n,k,now)||pgNew(old)&&pgEligible(old,k,now))};return n.onb.u.filter(k=>!before.includes(k));
}
NORM_HOOKS.push((n,d)=>{const p=pgNorm(d.onb);if(p)n.onb=p;});
COMMIT_HOOKS.push((n,old,now)=>{const fresh=pgMerge(n,old,now).filter(k=>k!=='charter');if(!pgNew(old)||!fresh.length)return;const names={map:'expansion planning and transport on the Map',warehouse:'Warehouse plans in Cities',finance:'Currency Prestige in the Exchange Bureau and counterfeiting in Intelligence'};return ['New tools available: '+fresh.map(k=>names[k]).join('; ')+'.'];});
function pgPulse(now){
  const n=S.nation;if(!pgNew(n))return false;const u=pgNorm(n.onb).u,add=PG_KEYS.filter(k=>!u.includes(k)&&pgEligible(n,k,now));let st=null;
  if(!u.includes('warehouse')&&!add.includes('warehouse')){st=stockNow(n,now);if(RES.some(r=>st[r]>=280))add.push('warehouse');}
  if(!u.includes('finance')&&!add.includes('finance'))try{if(collectDeals().active.some(d=>d.a===myId()||d.b===myId()))add.push('finance');}catch(e){}
  if(!add.length)return false;const next=clone(n);next.onb.u=PG_KEYS.filter(k=>u.includes(k)||add.includes(k));if(st){next.stock=roundStock(st);next.stockAt=now;next._stockSet=true;}
  commit(next);saveSoon();render();return true;
}
/* while a new nation walks its main path, the card already points at edicts, land and building: the banners that
   say the same wait (they come back as soon as the four steps are done, or the tasks are hidden) */
function pgGuided(n){return pgNew(n)&&!tutHid(n)&&!tutEstDone(n);}
function pgCharterCard(page=false){return `${page?'<header class="vh"><p class="eyebrow">A nation of your own</p><h1>Finish your charter</h1></header>':''}<section class="stp pg-charter" aria-labelledby="pg-charter-h"><p class="eyebrow">First things first</p><h2 class="stp-t" id="pg-charter-h">Your nation starts here</h2><p>Your name, flag and founding principles are saved. Start with an edict, or finish your charter when you are ready to explore the full design tools.</p><div class="row"><button class="btn" data-act="pg-charter">Finish charter</button><button class="btn ghost" data-act="go" data-v="issues">Open edicts</button></div><p class="hint">You can change your particulars in Settings at any time.</p></section>`;}
function pgFinishCharter(){
  if(!S.nation||tutDevGet().includes('c'))return;tutMark('c');TUT.sealAt=Date.now();commit(clone(S.nation));saveSoon();render();
  /* the seal stays stamped on the card for a moment, then the card moves on */
  setTimeout(()=>{if(S.view==='nation')render();},TUT_SEAL_MS+60);
}
const pgCustomiseBase=VIEWS_EXT.customise;
VIEWS_EXT.customise=function(now){return pgAvailable(S.nation,'charter')?pgCustomiseBase(now):pgCharterCard(true);};
const pgNavGroupsBase=navGroups;
navGroups=function(){return pgNavGroupsBase().map(g=>({...g,items:g.items.filter(([v])=>v!=='customise'||pgAvailable(S.nation,'charter'))})).filter(g=>g.items.length);};
const pgSearchBase=navQjItems;
navQjItems=function(q){return pgSearchBase(q).filter(x=>pgAvailable(S.nation,'charter')||!['customise','focus:currency'].includes(x.v)).map(x=>x.v==='focus:flag'&&!pgAvailable(S.nation,'charter')?{...x,l:'Flag design'}:x);};
const pgSearchGoBase=navQjGo;
navQjGo=function(v){if(v==='focus:flag'&&!pgAvailable(S.nation,'charter')){navQjClose(false);uxOpen('customise',null,'.pg-charter');return;}return pgSearchGoBase(v);};

